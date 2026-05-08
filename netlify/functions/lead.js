// LR Mobile Welding & Contracting — lead intake function
// When a website lead arrives, emails the owner with full details via Brevo's HTTPS API.
// Subject is tagged "[LEAD]" so Yahoo Mail can filter into a Leads folder + push notify.
//
// Required Netlify environment variables:
//   BREVO_API_KEY    -> xkeysib-... (Brevo API key)
//   BREVO_FROM_EMAIL -> the verified sender (e.g. luke@lrmobileweldingcontracting.com)
//   BREVO_FROM_NAME  -> display name (e.g. LR Leads Bot)
//   OWNER_EMAIL_TO   -> luke@lrmobileweldingcontracting.com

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

  // Send the lead email — subject tagged [LEAD] so Yahoo filter catches it
  const subject = `[LEAD] ${name}${type ? ' — ' + type : ''}${location ? ' (' + location + ')' : ''}`;

  try {
    await sendMail({
      to: process.env.OWNER_EMAIL_TO,
      subject,
      text: emailBody,
    });
  } catch (err) {
    console.error('lead email failed', String(err).slice(0, 300));
    return bad(502, 'Lead capture failed — please call us at (512) 965-6429.');
  }

  console.log('lead email sent', { name, type });
  return ok({ status: 'email_sent' });
};
