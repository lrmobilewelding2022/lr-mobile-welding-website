// LR Mobile Welding & Contracting — lead intake function
// When a website lead arrives, texts the owner via AT&T email-to-SMS gateway
// and emails a backup with full details.
//
// Required Netlify environment variables:
//   SMTP_USER       -> lrmobilewelding@yahoo.com (sender)
//   SMTP_PASS       -> Yahoo app password (16 chars, no spaces)
//   OWNER_SMS_TO    -> 5129656429@txt.att.net
//   OWNER_EMAIL_TO  -> lrmobilewelding@yahoo.com
// Optional:
//   SMTP_HOST  (default smtp.mail.yahoo.com)
//   SMTP_PORT  (default 465)

const nodemailer = require('nodemailer');

const HEADERS_CORS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'Content-Type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
};

function bad(status, message) {
  return {
    statusCode: status,
    headers: { ...HEADERS_CORS, 'Content-Type': 'application/json' },
    body: JSON.stringify({ ok: false, error: message }),
  };
}

function ok(payload) {
  return {
    statusCode: 200,
    headers: { ...HEADERS_CORS, 'Content-Type': 'application/json' },
    body: JSON.stringify({ ok: true, ...payload }),
  };
}

function clean(v, max = 1000) {
  return String(v || '').replace(/[\u0000-\u001F\u007F]/g, ' ').trim().slice(0, max);
}

function timestampCT() {
  const now = new Date();
  const fmt = new Intl.DateTimeFormat('en-US', {
    timeZone: 'America/Chicago',
    year: 'numeric', month: '2-digit', day: '2-digit',
    hour: '2-digit', minute: '2-digit', hour12: false,
  });
  const parts = Object.fromEntries(fmt.formatToParts(now).map(p => [p.type, p.value]));
  return `${parts.year}-${parts.month}-${parts.day} ${parts.hour}:${parts.minute} CT`;
}

function makeTransporter() {
  const user = process.env.SMTP_USER;
  const pass = process.env.SMTP_PASS;
  if (!user || !pass) return null;
  const host = process.env.SMTP_HOST || 'smtp.mail.yahoo.com';
  const port = parseInt(process.env.SMTP_PORT || '465', 10);
  return nodemailer.createTransport({
    host,
    port,
    secure: port === 465,
    auth: { user, pass },
  });
}

async function sendMail(transporter, { to, subject, text }) {
  if (!transporter || !to) {
    console.warn('SMTP transporter or recipient missing — skipping');
    return { skipped: true };
  }
  await transporter.sendMail({
    from: `"LR Leads Bot" <${process.env.SMTP_USER}>`,
    to,
    subject,
    text,
  });
  return { ok: true };
}

exports.handler = async (event) => {
  if (event.httpMethod === 'OPTIONS') {
    return { statusCode: 204, headers: HEADERS_CORS, body: '' };
  }
  if (event.httpMethod !== 'POST') {
    return bad(405, 'Method not allowed');
  }

  let data;
  try {
    data = JSON.parse(event.body || '{}');
  } catch {
    return bad(400, 'Invalid JSON');
  }

  // Honeypot — bots usually fill hidden fields
  if (clean(data.website)) {
    return ok({ skipped: 'honeypot' });
  }

  const name     = clean(data.name, 120);
  const phone    = clean(data.phone, 40);
  const email    = clean(data.email, 200);
  const type     = clean(data.type, 120);
  const location = clean(data.location, 200);
  const details  = clean(data.details, 4000);
  const source   = clean(data.source || event.headers.referer || '', 300);

  if (!name || !email) {
    return bad(400, 'Name and email are required.');
  }
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    return bad(400, 'Please provide a valid email.');
  }

  const ts = timestampCT();

  // Build SMS body — keep short. Carriers split long messages, so target ~300 chars.
  const smsLines = [
    'NEW LEAD - LR Welding',
    `${name}` + (phone ? ` | ${phone}` : ''),
    type ? `Job: ${type}` : null,
    location ? `Loc: ${location}` : null,
    email ? `Email: ${email}` : null,
    details ? `"${details.slice(0, 140)}${details.length > 140 ? '…' : ''}"` : null,
  ].filter(Boolean);
  const smsBody = smsLines.join('\n').slice(0, 300);

  const emailBody = [
    `New website lead — ${ts}`,
    '',
    `Name:     ${name}`,
    `Phone:    ${phone}`,
    `Email:    ${email}`,
    `Service:  ${type}`,
    `Location: ${location}`,
    `Source:   ${source}`,
    '',
    'Message:',
    details || '(none)',
    '',
    '—',
    'Reply to this email is NOT seen by the customer. Reply to them at the address above.',
  ].join('\n');

  const transporter = makeTransporter();

  // Run both notifications in parallel; don't fail if one channel fails
  const results = await Promise.allSettled([
    sendMail(transporter, {
      to: process.env.OWNER_SMS_TO,
      subject: '', // SMS gateway will prefix subject; keep blank
      text: smsBody,
    }),
    sendMail(transporter, {
      to: process.env.OWNER_EMAIL_TO,
      subject: `New lead: ${name}${type ? ' — ' + type : ''}${location ? ' (' + location + ')' : ''}`,
      text: emailBody,
    }),
  ]);

  const status = {
    sms:   results[0].status,
    email: results[1].status,
  };
  console.log('lead handler results', status, results.map(r => r.status === 'rejected' ? String(r.reason).slice(0, 200) : 'ok'));

  // If both failed, treat as failure so the form retries
  if (results[0].status === 'rejected' && results[1].status === 'rejected') {
    return bad(502, 'Lead capture failed — please call us at (512) 965-6429.');
  }

  return ok({ status });
};
