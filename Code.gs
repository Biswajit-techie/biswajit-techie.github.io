/**
 * EgPay — Google Sheets Backend (Code.gs)
 * Deployment ID: AKfycbzTNpbp4Uaiga-mtSgQC44UZPAD3RhYSULlLe5-SpH6MLxG0j6J3Zu7Pdjn-hBJLMzjMA
 * Deploy as: Extensions -> Apps Script -> Deploy -> New deployment -> Web app
 * Execute as: Me | Who has access: Anyone
 */

function doPost(e) {
  const lock = LockService.getScriptLock();
  lock.waitLock(10000);
  try {
    const data = JSON.parse(e.postData.contents || '{}');
    const action = data.action;
    const ss = SpreadsheetApp.getActiveSpreadsheet();

    if (action === 'register') {
      const sh = getOrCreateSheet(ss, 'Users', [
        'userId', 'name', 'business', 'phone', 'upi', 'passwordHash', 'createdAt'
      ]);
      const rows = sh.getDataRange().getValues();
      for (let i = 1; i < rows.length; i++) {
        if (String(rows[i][3]).trim() === String(data.phone).trim()) {
          return jsonOut({ ok: false, error: 'Phone number already registered.' });
        }
      }
      sh.appendRow([
        data.userId || ('USR_' + Date.now()),
        data.name || '',
        data.business || '',
        String(data.phone || '').trim(),
        String(data.upi || '').trim(),
        data.passwordHash || '',
        new Date().toISOString()
      ]);
      return jsonOut({ ok: true });
    }

    if (action === 'login') {
      const sh = getOrCreateSheet(ss, 'Users', [
        'userId', 'name', 'business', 'phone', 'upi', 'passwordHash', 'createdAt'
      ]);
      const rows = sh.getDataRange().getValues();
      for (let i = 1; i < rows.length; i++) {
        if (
          String(rows[i][3]).trim() === String(data.phone || '').trim() &&
          String(rows[i][5]) === String(data.passwordHash || '')
        ) {
          return jsonOut({
            ok: true,
            user: {
              userId: rows[i][0],
              name: rows[i][1],
              business: rows[i][2],
              phone: rows[i][3],
              upi: rows[i][4]
            }
          });
        }
      }
      return jsonOut({ ok: false, error: 'Invalid phone number or password.' });
    }

    if (action === 'createLink') {
      const sh = getOrCreateSheet(ss, 'Links', [
        'code', 'userId', 'business', 'upi', 'amount', 'description',
        'reference', 'customerName', 'customerPhone', 'encPayload',
        'status', 'createdAt', 'updatedAt'
      ]);
      const now = new Date().toISOString();
      sh.appendRow([
        data.code || '',
        data.userId || '',
        data.business || '',
        data.upi || '',
        Number(data.amount || 0),
        data.description || '',
        data.reference || '',
        data.customerName || '',
        data.customerPhone || '',
        data.encPayload || '',
        data.status || 'Pending',
        data.createdAt || now,
        now
      ]);
      return jsonOut({ ok: true, code: data.code });
    }

    if (action === 'updateStatus') {
      const sh = getOrCreateSheet(ss, 'Links', [
        'code', 'userId', 'business', 'upi', 'amount', 'description',
        'reference', 'customerName', 'customerPhone', 'encPayload',
        'status', 'createdAt', 'updatedAt'
      ]);
      const rows = sh.getDataRange().getValues();
      for (let i = 1; i < rows.length; i++) {
        if (String(rows[i][0]) === String(data.code)) {
          sh.getRange(i + 1, 11).setValue(data.status || 'Pending');
          sh.getRange(i + 1, 13).setValue(new Date().toISOString());
          return jsonOut({ ok: true });
        }
      }
      return jsonOut({ ok: false, error: 'Payment link not found.' });
    }

    return jsonOut({ ok: false, error: 'Unknown action: ' + action });
  } catch (err) {
    return jsonOut({ ok: false, error: String(err) });
  } finally {
    lock.releaseLock();
  }
}

function doGet(e) {
  const action = (e && e.parameter && e.parameter.action) || '';
  const ss = SpreadsheetApp.getActiveSpreadsheet();

  if (action === 'ping') {
    return jsonOut({ ok: true, message: 'EgPay Sheets API is live' });
  }

  if (action === 'getLink') {
    const code = e.parameter.code || '';
    const sh = getOrCreateSheet(ss, 'Links', [
      'code', 'userId', 'business', 'upi', 'amount', 'description',
      'reference', 'customerName', 'customerPhone', 'encPayload',
      'status', 'createdAt', 'updatedAt'
    ]);
    const rows = sh.getDataRange().getValues();
    for (let i = 1; i < rows.length; i++) {
      if (String(rows[i][0]) === String(code)) {
        return jsonOut({ ok: true, link: rowToLink(rows[i]) });
      }
    }
    return jsonOut({ ok: false, error: 'Link not found.' });
  }

  if (action === 'getLinks') {
    const userId = e.parameter.userId || '';
    const sh = getOrCreateSheet(ss, 'Links', [
      'code', 'userId', 'business', 'upi', 'amount', 'description',
      'reference', 'customerName', 'customerPhone', 'encPayload',
      'status', 'createdAt', 'updatedAt'
    ]);
    const rows = sh.getDataRange().getValues();
    const list = [];
    for (let i = 1; i < rows.length; i++) {
      if (!userId || String(rows[i][1]) === String(userId)) {
        list.push(rowToLink(rows[i]));
      }
    }
    return jsonOut({ ok: true, links: list.reverse() });
  }

  return jsonOut({ ok: true, status: 'EgPay API running' });
}

function rowToLink(r) {
  return {
    code: r[0],
    userId: r[1],
    business: r[2],
    upi: r[3],
    amount: r[4],
    description: r[5],
    reference: r[6],
    customerName: r[7],
    customerPhone: r[8],
    encPayload: r[9],
    status: r[10],
    createdAt: r[11],
    updatedAt: r[12] || ''
  };
}

function getOrCreateSheet(ss, name, headers) {
  let sh = ss.getSheetByName(name);
  if (!sh) {
    sh = ss.insertSheet(name);
    sh.appendRow(headers);
  }
  return sh;
}

function jsonOut(obj) {
  return ContentService
    .createTextOutput(JSON.stringify(obj))
    .setMimeType(ContentService.MimeType.JSON);
}
