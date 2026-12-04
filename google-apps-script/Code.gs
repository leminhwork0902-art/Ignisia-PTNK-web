/**
 * Google Apps Script xuất dữ liệu JSON cho bảng sao kê thu chi của IGNISIA PTNK
 * Sheet name: "SaoKe"
 * Columns (Row 1): id | date | type | amount | sender | note | campaign
 */

function doGet(e) {
  try {
    var ss = SpreadsheetApp.getActiveSpreadsheet();
    var sheet = ss.getSheetByName('SaoKe') || ss.getSheets()[0];
    var data = sheet.getDataRange().getValues();

    if (data.length <= 1) {
      return createJsonResponse({ status: 'ok', updatedAt: new Date().toISOString(), transactions: [] });
    }

    var headers = data[0].map(function (h) {
      return String(h).trim().toLowerCase();
    });

    var transactions = [];
    for (var i = 1; i < data.length; i++) {
      var row = data[i];
      if (!row[0] && !row[3]) continue; // Bỏ qua dòng trống

      var obj = {};
      headers.forEach(function (key, idx) {
        obj[key] = row[idx];
      });

      var rawDate = obj.date instanceof Date
        ? Utilities.formatDate(obj.date, 'Asia/Ho_Chi_Minh', 'yyyy-MM-dd HH:mm')
        : String(obj.date || '');

      transactions.push({
        id: String(obj.id || 'TX' + (1000 + i)),
        date: rawDate,
        type: String(obj.type || 'IN').toUpperCase() === 'OUT' ? 'OUT' : 'IN',
        amount: Number(String(obj.amount || 0).replace(/[^0-9.-]+/g, '')) || 0,
        sender: String(obj.sender || 'Nhà hảo tâm ẩn danh'),
        note: String(obj.note || ''),
        campaign: String(obj.campaign || 'Quỹ chung IGNISIA')
      });
    }

    // Sắp xếp mới nhất lên đầu
    transactions.sort(function (a, b) {
      return b.date.localeCompare(a.date);
    });

    return createJsonResponse({
      status: 'ok',
      updatedAt: new Date().toISOString(),
      total: transactions.length,
      transactions: transactions
    });
  } catch (err) {
    return createJsonResponse({ status: 'error', message: err.toString() });
  }
}

function createJsonResponse(payload) {
  return ContentService.createTextOutput(JSON.stringify(payload))
    .setMimeType(ContentService.MimeType.JSON);
}
