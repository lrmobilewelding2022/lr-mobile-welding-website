// LR Mobile Welding & Contracting — lead intake function
// Receives a website lead, appends it to the Google Sheet CRM via
// an Apps Script webhook, texts the owner via AT&T email-to-SMS gateway,
// and emails a backup.
//
// Required Netlify environment variables:
//   APPS_SCRIPT_URL    -> Web App URL from Apps Script deploy
//   APPS_SCRIPT_SECRET -> Same random string as SHARED_SECRET in the Apps Script
//   SMTP_USER          -> Gmail address used to send notifications
//   SMTP_PASS          -> Gmail app password (16 chars, no spaces)
//   OWNER_SMS_TO       -> 5129656429@txt.att.net
//   OWNER_EMAIL_TO     -> lrmobilewelding@yahoo.com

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
  // America/Chicago, ISO-ish for sheet sorting
  const now = new Date();
  const fmt = new Intl.DateTimeFormat('en-US', {
    timeZone: 'America/Chicago',
    year: 'numeric', month: '2-digit', day: '2-digit',
    hour: '2-digit', minute: '2-digit', hour12: false,
  });
  const parts = Object.fromEntries(fmt.formatToParts(now).map(p => [p.type, p.value]));
  return `${parts.year}-${parts.month}-${parts.day} ${parts.hour}:${parts.minute} CT`;
}

async function appendToSheet(payload) {
  const url = process.env.APPS_SCRIPT_URL;
  const secret = process.env.APPS_SCRIPT_SECRET;
  if (!url || !secret) {
    console.warn('Apps Script env not configured — skipping sheet write');
    return { skipped: true };
  }
  const res = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ ...payload, secret }),
  });
  const text = await res.text();
  let body;
  try { body = JSON.parse(text); } catch { body = { raw: text }; }
  if (!res.ok || !body.ok) {
    throw new Error('Apps Script error: ' + (body.error || res.status));
  }
  return body;
}

async function sendMail({ to, subject, text }) {
  const user = process.env.SMTP_USER;
  const pass = process.env.SMTP_PASS;
  if (!user || !pass || !to) {
    console.warn('SMTP env or recipient missing — skipping', { to: !!to });
    return { skipped: true };
  }
  const host = process.env.SMTP_HOST || 'smtp.mail.yahoo.com';
  const port = parseInt(process.env.SMTP_PORT || '465', 10);
  const transporter = nodemailer.createTransport({
    host,
    port,
    secure: port === 465,
    auth: { user, pass },
  });
  await transporter.sendMail({
    from: `"LR Leads Bot" <${user}>`,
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

  const sheetPayload = {
    date: ts,
    name, phone, email,
    service: type,
    location,
    message: details,
    source,
    status: 'New',
  };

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
    'Saved to LR Leads CRM (Google Sheet). Reply to this email is NOT seen by the customer.',
  ].join('\n');

  // Run all three in parallel; don't fail the whole request if one channel fails
  const results = await Promise.allSettled([
    appendToSheet(sheetPayload),
    sendMail({
      to: process.env.OWNER_SMS_TO,
      subject: '', // many SMS gateways prefix the subject; keep blank
      text: smsBody,
    }),
    sendMail({
      to: process.env.OWNER_EMAIL_TO,
      subject: `New lead: ${name}${type ? ' — ' + type : ''}${location ? ' (' + location + ')' : ''}`,
      text: emailBody,
    }),
  ]);

  const status = {
    sheet: results[0].status,
    sms:   results[1].status,
    email: results[2].status,
  };
  console.log('lead handler results', status, results.map(r => r.status === 'rejected' ? String(r.reason).slice(0, 200) : 'ok'));

  // If sheet AND email both failed, treat as failure so the form retries
  if (results[0].status === 'rejected' && results[2].status === 'rejected') {
    return bad(502, 'Lead capture failed — please call us at (512) 965-6429.');
  }

  return ok({ status });
};
