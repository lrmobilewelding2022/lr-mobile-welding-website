// LR Mobile Welding & Contracting — lead intake function
// When a website lead arrives, texts the owner via AT&T email-to-SMS gateway
// and emails a backup with full details — both sent via Brevo's HTTPS API.
//
// Required Netlify environment variables:
//   BREVO_API_KEY    -> xkeysib-... (Brevo API key)
//   BREVO_FROM_EMAIL -> the verified sender (e.g. lrmobilewelding@yahoo.com)
//   BREVO_FROM_NAME  -> display name (e.g. LR Leads Bot)
//   OWNER_SMS_TO     -> 5129656429@txt.att.net
//   OWNER_EMAIL_TO   -> lrmobilewelding@yahoo.com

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

async function sendMail({ to, subject, text }) {
  const apiKey = process.env.BREVO_API_KEY;
  const fromEmail = process.env.BREVO_FROM_EMAIL;
  const fromName = process.env.BREVO_FROM_NAME || 'LR Leads Bot';
  if (!apiKey || !fromEmail || !to) {
    console.warn('Brevo env or recipient missing — skipping', { hasKey: !!apiKey, hasFrom: !!fromEmail, hasTo: !!to });
    return { skipped: true };
  }
  const res = await fetch('https://api.brevo.com/v3/smtp/email', {
    method: 'POST',
    headers: {
      'accept': 'application/json',
      'api-key': apiKey,
      'content-type': 'application/json',
    },
    body: JSON.stringify({
      sender: { name: fromName, email: fromEmail },
      to: [{ email: to }],
      subject: subject || '(no subject)',
      textContent: text,
    }),
  });
  if (!res.ok) {
    const errText = await res.text();
    throw new Error(`Brevo API ${res.status}: ${errText.slice(0, 200)}`);
  }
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

  // Run both notifications in parallel; don't fail if one channel fails
  const results = await Promise.allSettled([
    sendMail({
      to: process.env.OWNER_SMS_TO,
      subject: 'LR Lead', // SMS gateway prefixes subject — keep short
      text: smsBody,
    }),
    sendMail({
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
