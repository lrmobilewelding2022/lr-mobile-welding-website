// LR Leads CRM — Google Apps Script webhook
// Paste this into your Sheet's Apps Script editor (Extensions → Apps Script).
// Then deploy as a Web App. The deploy URL becomes your webhook.
//
// What it does:
//   1. Receives POST from the website (via Netlify function).
//   2. On first run, auto-creates the "Leads" tab + header row + Status dropdown
//      + bold/freeze + nice column widths. You don't have to set anything up by hand.
//   3. Appends each lead as a new row.
//
// You only need to set ONE secret below (SHARED_SECRET) — pick any random string,
// then put the same string into Netlify as APPS_SCRIPT_SECRET. This stops anyone
// else from spamming your sheet.

// ====== CONFIG ======
const SHARED_SECRET = 'QgShzXqK219Bj0C_MSf_1hJiRaLqZnSK';
const TAB_NAME = 'Leads';
const HEADERS = [
  'Date', 'Name', 'Phone', 'Email', 'Service', 'Location', 'Message',
  'Source', 'Status', 'Notes', 'Last Contact', 'Quote $', 'Close Date'
];
const STATUS_OPTIONS = ['New', 'Contacted', 'Site Visit', 'Quoted', 'Negotiating', 'Won', 'Lost'];
// =====================

function ensureSheet_() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  let sh = ss.getSheetByName(TAB_NAME);
  if (!sh) {
    sh = ss.insertSheet(TAB_NAME);
    // If a default "Sheet1" exists and is empty, remove it
    const def = ss.getSheetByName('Sheet1');
    if (def && def.getLastRow() === 0 && ss.getSheets().length > 1) ss.deleteSheet(def);
  }
  // Header row
  const firstRow = sh.getRange(1, 1, 1, HEADERS.length).getValues()[0];
  const needsHeader = HEADERS.some((h, i) => firstRow[i] !== h);
  if (needsHeader) {
    sh.getRange(1, 1, 1, HEADERS.length).setValues([HEADERS]).setFontWeight('bold');
    sh.setFrozenRows(1);
    sh.setColumnWidth(7, 320);   // Message
    sh.setColumnWidth(10, 260);  // Notes
    // Status dropdown on column I (index 9), rows 2..1000
    const rule = SpreadsheetApp.newDataValidation()
      .requireValueInList(STATUS_OPTIONS, true).setAllowInvalid(false).build();
    sh.getRange(2, 9, 999, 1).setDataValidation(rule);
  }
  return sh;
}

function doPost(e) {
  try {
    const body = JSON.parse(e.postData.contents || '{}');
    if (body.secret !== SHARED_SECRET) {
      return ContentService.createTextOutput(JSON.stringify({ ok: false, error: 'unauthorized' }))
        .setMimeType(ContentService.MimeType.JSON);
    }
    const sh = ensureSheet_();
    const row = [
      body.date     || new Date(),
      body.name     || '',
      body.phone    || '',
      body.email    || '',
      body.service  || '',
      body.location || '',
      body.message  || '',
      body.source   || '',
      body.status   || 'New',
      '', '', '', ''
    ];
    sh.appendRow(row);
    return ContentService.createTextOutput(JSON.stringify({ ok: true, row: sh.getLastRow() }))
      .setMimeType(ContentService.MimeType.JSON);
  } catch (err) {
    return ContentService.createTextOutput(JSON.stringify({ ok: false, error: String(err) }))
      .setMimeType(ContentService.MimeType.JSON);
  }
}

// Optional: simple GET so you can test the URL in a browser
function doGet() {
  return ContentService.createTextOutput(JSON.stringify({
    ok: true, msg: 'LR Leads webhook is live. POST JSON to log a lead.'
  })).setMimeType(ContentService.MimeType.JSON);
}

// Run this manually once from the editor to provision the sheet immediately
function setupSheetNow() {
  const sh = ensureSheet_();
  sh.appendRow([new Date(), 'Test Lead', '512-555-0000', 'test@example.com',
                'Custom metal building', 'Canyon Lake, TX',
                'This is a test row — delete me.', 'manual setup', 'New', '', '', '', '']);
  Logger.log('Sheet provisioned. Test row added at row ' + sh.getLastRow());
}
