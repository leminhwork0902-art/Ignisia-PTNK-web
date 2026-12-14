// Xuất CSV an toàn cho Excel / Google Sheets.
// Ô văn bản bắt đầu bằng = + - @ (hoặc tab/xuống dòng) có thể bị hiểu là công thức,
// nên được thêm dấu nháy đơn ở đầu để luôn hiển thị như chữ thường.
const FORMULA_START = /^[=+\-@\t\r]/;

export function csvCell(value) {
  if (typeof value === 'number' && Number.isFinite(value)) return String(value);
  let text = String(value ?? '');
  if (FORMULA_START.test(text)) text = `'${text}`;
  return `"${text.replace(/"/g, '""')}"`;
}

export function buildCsv(headers, rows) {
  const lines = [headers.map(csvCell).join(','), ...rows.map((r) => r.map(csvCell).join(','))];
  // BOM để Excel đọc đúng tiếng Việt
  return `\uFEFF${lines.join('\n')}`;
}

export function downloadCsv(filename, headers, rows) {
  const blob = new Blob([buildCsv(headers, rows)], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.setAttribute('download', filename);
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  // Chờ một nhịp rồi mới thu hồi, để trình duyệt kịp bắt đầu tải
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

const LABELS = {
  vi: {
    id: 'Mã GD', date: 'Ngày', time: 'Thời gian', type: 'Loại', typeFull: 'Loại GD',
    sender: 'Người gửi / Đơn vị', note: 'Nội dung', noteFull: 'Nội dung giao dịch',
    campaign: 'Chiến dịch', amount: 'Số tiền (VND)', receipt: 'Link chứng từ',
    income: 'Thu vào', expense: 'Chi ra', file: 'Sao-ke',
  },
  en: {
    id: 'Transaction ID', date: 'Date', time: 'Time', type: 'Type', typeFull: 'Transaction type',
    sender: 'Sender / Organization', note: 'Note', noteFull: 'Transaction note',
    campaign: 'Campaign', amount: 'Amount (VND)', receipt: 'Receipt link',
    income: 'Income', expense: 'Expense', file: 'Statement',
  },
  zh: {
    id: '交易编号', date: '日期', time: '时间', type: '类型', typeFull: '交易类型',
    sender: '付款人 / 单位', note: '备注', noteFull: '交易备注',
    campaign: '项目', amount: '金额 (VND)', receipt: '凭证链接',
    income: '收入', expense: '支出', file: '收支明细',
  },
};

export function csvLabels(lang) {
  return LABELS[lang] || LABELS.vi;
}
