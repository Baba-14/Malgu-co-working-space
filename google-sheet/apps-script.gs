/**
 * Malgu registrations → Google Sheet
 * Paste this into Extensions → Apps Script on the registrations sheet, then deploy it
 * as a web app (see SETUP.md). The website posts each registration here.
 */
const SHEET_NAME = 'Registrations';
const COLUMNS = ['Name', 'Email', 'Phone', 'I am a', 'How often', 'Package', 'Biggest challenge', 'Malgu updates'];

function doPost(e) {
  const lock = LockService.getScriptLock();
  lock.waitLock(10000);
  try {
    const ss = SpreadsheetApp.getActiveSpreadsheet();
    const sheet = ss.getSheetByName(SHEET_NAME) || ss.insertSheet(SHEET_NAME);
    if (sheet.getLastRow() === 0) {
      sheet.appendRow(['Date'].concat(COLUMNS));
      sheet.setFrozenRows(1);
      sheet.getRange(1, 1, 1, COLUMNS.length + 1).setFontWeight('bold');
    }
    const p = e.parameter || {};
    // Leading ' keeps values like phone numbers or "=..." as plain text
    const clean = (v) => (v ? "'" + String(v).slice(0, 500) : '');
    sheet.appendRow([new Date()].concat(COLUMNS.map((c) => clean(p[c]))));
    return ContentService.createTextOutput('ok');
  } finally {
    lock.releaseLock();
  }
}
