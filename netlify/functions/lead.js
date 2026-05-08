// LR Mobile Welding & Contracting — lead intake function
// Receives a website lead, appends it to the Google Sheet CRM,
// texts the owner via AT&T email-to-SMS gateway, and emails a backup.
//
// Required Netlify environment variables:
//   GOOGLE_SHEET_ID            -> the spreadsheet ID
//   GOOGLE_SERVICE_ACCOUNT_KEY -> full JSON of a Google Cloud service account (one line, escaped)
//   SMTP_USER                  -> Gmail address used to send notifications
//   SMTP_PASS                  -> Gmail app password (16 chars, no spaces)
//   OWNER_SMS_TO               -> 5129656429@txt.att.net
//   OWNER_EMAIL_TO             -> lrmobilewelding@yahoo.com

const { google } = require('googleapis');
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

async function appendToSheet(row) {
  const keyRaw = process.env.GOOGLE_SERVICE_ACCOUNT_KEY;
  const sheetId = process.env.GOOGLE_SHEET_ID;
  if (!keyRaw || !sheetId) {
    console.warn('Sheets env not configured — skipping sheet write');
    return { skipped: true };
  }
  const credentials = JSON.parse(keyRaw);
  const auth = new google.auth.JWT(
    credentials.client_email,
    null,
    credentials.private_key,
    ['https://www.googleapis.com/auth/spreadsheets']
  );
  const sheets = google.sheets({ version: 'v4', auth });
  await sheets.spreadsheets.values.append({
    spreadsheetId: sheetId,
    range: 'Leads!A:M',
    valueInputOption: 'USER_ENTERED',
    requestBody: { values: [row] },
  });
  return { ok: true };
}

async function sendMail({ to, subject, text }) {
  const user = process.env.SMTP_USER;
  const pass = process.env.SMTP_PASS;
  if (!user || !pass || !to) {
    console.warn('SMTP env or recipient missing — skipping', { to: !!to });
    return { skipped: true };
  }
  const transporter = nodemailer.createTransport({
    host: 'smtp.gmail.com',
    port: 465,
    secure: true,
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

  // Sheet columns:
  // A Date | B Name | C Phone | D Email | E Service | F Location | G Message | H Source | I Status | J Notes | K Last Contact | L Quote $ | M Close Date
  const row = [ts, name, phone, email, type, location, details, source, 'New', '', '', '', ''];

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
    appendToSheet(row),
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
