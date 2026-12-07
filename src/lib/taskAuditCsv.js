// Xuất nhật ký làm việc của một task ra CSV (mở được bằng Excel / Google Sheets).
// File này không nhập thư viện nào, nhận mọi thứ cần dịch qua tham số để dễ kiểm thử.

/** Giờ Việt Nam dạng "2026-12-07 13:45:12" (rỗng nếu ngày không hợp lệ). */
export function vnStamp(iso) {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '';
  const p = {};
  new Intl.DateTimeFormat('en-GB', {
    timeZone: 'Asia/Ho_Chi_Minh',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hourCycle: 'h23',
  })
    .formatToParts(d)
    .forEach((x) => {
      if (x.type !== 'literal') p[x.type] = x.value;
    });
  return `${p.year}-${p.month}-${p.day} ${p.hour}:${p.minute}:${p.second}`;
}

/** Số giây -> "h:mm:ss" (rỗng nếu không có số). */
export function hms(seconds) {
  if (seconds == null || seconds === '' || !Number.isFinite(Number(seconds))) return '';
  const s = Math.max(0, Math.round(Number(seconds)));
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  const sec = s % 60;
  const pad = (n) => String(n).padStart(2, '0');
  return `${h}:${pad(m)}:${pad(sec)}`;
}

export function auditCsvHeaders(tr) {
  return [
    tr('Thời gian (giờ VN)', 'Time (Vietnam time)', '时间（越南时间）'),
    tr('Người thực hiện', 'Member', '成员'),
    tr('Sự kiện', 'Event', '事件'),
    tr('Tài liệu', 'Document', '文档'),
    tr('Thời gian làm (h:mm:ss)', 'Time worked (h:mm:ss)', '工作时长 (h:mm:ss)'),
    tr('Đã xong?', 'Finished?', '是否完成'),
    tr('Ghi chú', 'Note', '备注'),
    tr('Mã phiên', 'Session', '会话'),
  ];
}

/**
 * @param rows        các hàng nhật ký đã qua mapAuditRow (taskAuditApi.js)
 * @param tr          hàm dịch (vi, en, zh)
 * @param eventLabel  hàm (event, tr) => nhãn sự kiện
 * Đi theo thứ tự thời gian tăng dần để dễ đọc như một bản ghi lần lượt.
 */
export function auditCsvRows(rows, tr, eventLabel) {
  const sorted = [...(rows || [])].sort((a, b) => String(a.createdAt).localeCompare(String(b.createdAt)));
  return sorted.map((r) => {
    let note = r.note || '';
    if (r.event === 'doc_change') {
      const m = note.match(/^add=(\d+);remove=(\d+)$/);
      if (m) note = tr(`Thêm ${m[1]}, xoá ${m[2]} liên kết`, `Added ${m[1]}, removed ${m[2]} link(s)`, `新增 ${m[1]} 个，删除 ${m[2]} 个链接`);
    }
    return [
      vnStamp(r.createdAt),
      r.userName || tr('Thành viên', 'Member', '成员'),
      eventLabel(r.event, tr),
      r.docLabel || '',
      hms(r.durationSeconds),
      r.finished == null ? '' : r.finished ? tr('Có', 'Yes', '是') : tr('Chưa', 'No', '否'),
      note,
      r.sessionId || '',
    ];
  });
}

/** Tên file chỉ gồm chữ không dấu, số và dấu gạch ngang: nhat-ky-viet-caption-trung-thu-20261207.csv */
export function auditCsvFilename(taskTitle, now = new Date()) {
  const slug = String(taskTitle || 'task')
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/đ/g, 'd')
    .replace(/Đ/g, 'D')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 40)
    .replace(/-+$/g, '');
  const day = vnStamp(now.toISOString()).slice(0, 10).replace(/-/g, '');
  return `nhat-ky-${slug || 'task'}-${day}.csv`;
}
