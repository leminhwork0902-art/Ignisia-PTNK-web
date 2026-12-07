// Nhắc việc đến hạn, xuất CSV nhật ký làm việc, và bảng tính hạn chót của task.
import test from 'node:test';
import assert from 'node:assert/strict';
import { buildReminders, isAssignedTo } from '../src/lib/taskReminders';
import { deadlineInfo } from '../src/lib/taskProgress';
import { auditCsvFilename, auditCsvHeaders, auditCsvRows, hms, vnStamp } from '../src/lib/taskAuditCsv';
import { buildCsv, csvCell } from '../src/lib/csv';

const TODAY = '2026-12-07';
const me = { email: 'Mem@X.vn', fullName: 'Nguyễn Văn Linh' };
const t = (o) => ({ id: o.id, title: o.id, status: 'todo', assigneeEmail: 'mem@x.vn', assigneeName: 'Nguyễn Văn Linh', dueDate: '', ...o });

test('deadlineInfo: quá hạn, hôm nay, sắp tới (<= 3 ngày), còn xa, đã xong, không hạn', () => {
  assert.deepEqual(deadlineInfo(t({ id: 'a', dueDate: '2026-12-05' }), TODAY), { state: 'overdue', days: -2 });
  assert.deepEqual(deadlineInfo(t({ id: 'a', dueDate: '2026-12-07' }), TODAY), { state: 'today', days: 0 });
  assert.deepEqual(deadlineInfo(t({ id: 'a', dueDate: '2026-12-10' }), TODAY), { state: 'soon', days: 3 });
  assert.deepEqual(deadlineInfo(t({ id: 'a', dueDate: '2026-12-11' }), TODAY), { state: 'ok', days: 4 });
  assert.equal(deadlineInfo(t({ id: 'a', dueDate: '2026-12-01', status: 'done' }), TODAY).state, 'done');
  assert.equal(deadlineInfo(t({ id: 'a', dueDate: '' }), TODAY).state, 'none');
});

test('isAssignedTo: khớp email không phân biệt hoa thường, hoặc tên đầy đủ; tên quá ngắn không khớp', () => {
  assert.equal(isAssignedTo(t({ id: 'a' }), me), true);
  assert.equal(isAssignedTo(t({ id: 'a', assigneeEmail: 'khac@x.vn', assigneeName: 'Nhóm: Nguyễn Văn Linh, Hoa' }), me), true);
  assert.equal(isAssignedTo(t({ id: 'a', assigneeEmail: 'khac@x.vn', assigneeName: 'Bình' }), me), false);
  assert.equal(isAssignedTo(t({ id: 'a', assigneeEmail: 'khac@x.vn', assigneeName: 'An Khang' }), { email: '', fullName: 'An' }), false);
  assert.equal(isAssignedTo(t({ id: 'a' }), null), false);
});

test('buildReminders: chỉ việc của mình, bỏ việc xong / chờ duyệt / còn xa / không hạn, sắp xếp đúng', () => {
  const tasks = [
    t({ id: 'soon3', dueDate: '2026-12-10' }),
    t({ id: 'over1', dueDate: '2026-12-06' }),
    t({ id: 'today', dueDate: '2026-12-07' }),
    t({ id: 'over5', dueDate: '2026-12-02', status: 'in_progress' }),
    t({ id: 'soon1', dueDate: '2026-12-08' }),
    t({ id: 'far', dueDate: '2026-12-20' }),
    t({ id: 'nodue' }),
    t({ id: 'done', dueDate: '2026-12-01', status: 'done' }),
    t({ id: 'review', dueDate: '2026-12-01', status: 'review' }),
    t({ id: 'other', dueDate: '2026-12-01', assigneeEmail: 'binh@x.vn', assigneeName: 'Bình' }),
  ];
  const r = buildReminders(tasks, me, TODAY);
  assert.deepEqual(r.overdue.map((x) => x.task.id), ['over5', 'over1']);
  assert.deepEqual(r.today.map((x) => x.task.id), ['today']);
  assert.deepEqual(r.soon.map((x) => x.task.id), ['soon1', 'soon3']);
  assert.equal(r.total, 5);
  assert.equal(buildReminders([], me, TODAY).total, 0);
  assert.equal(buildReminders(null, me, TODAY).total, 0);
});

test('vnStamp: đổi UTC sang giờ Việt Nam (+7), kể cả qua nửa đêm', () => {
  assert.equal(vnStamp('2026-12-06T02:30:00Z'), '2026-12-06 09:30:00');
  assert.equal(vnStamp('2026-12-06T18:00:05Z'), '2026-12-07 01:00:05');
  assert.equal(vnStamp('không phải ngày'), '');
});

test('hms: giây -> h:mm:ss', () => {
  assert.equal(hms(1800), '0:30:00');
  assert.equal(hms(3725), '1:02:05');
  assert.equal(hms(0), '0:00:00');
  assert.equal(hms(null), '');
  assert.equal(hms(''), '');
});

test('auditCsvFilename: chỉ chữ không dấu, số, gạch ngang; có ngày giờ Việt Nam', () => {
  const now = new Date('2026-12-06T18:00:00Z'); // 7/12 giờ VN
  assert.equal(auditCsvFilename('Viết caption Trung thu', now), 'nhat-ky-viet-caption-trung-thu-20261207.csv');
  assert.equal(auditCsvFilename('Đổi "mã" #QR / Tết!!!', now), 'nhat-ky-doi-ma-qr-tet-20261207.csv');
  assert.equal(auditCsvFilename('', now), 'nhat-ky-task-20261207.csv');
  assert.match(auditCsvFilename('x'.repeat(200), now), /^nhat-ky-x{40}-20261207\.csv$/);
  assert.match(auditCsvFilename('../../etc/passwd', now), /^nhat-ky-etc-passwd-\d{8}\.csv$/);
});

test('auditCsvRows: tăng dần theo thời gian, nhãn đã dịch, giờ VN, thời lượng, ghi chú đổi link', () => {
  const tr = (vi) => vi;
  const label = (ev) => ({ open: 'Mở khung', exit_confirm: 'Xác nhận thoát', doc_change: 'Đổi link' }[ev] || ev);
  const rows = [
    { id: 2, event: 'exit_confirm', userName: 'Linh', createdAt: '2026-12-06T02:30:00Z', durationSeconds: 1800, finished: false, note: 'còn số liệu', docLabel: 'Sheet', sessionId: 's1' },
    { id: 1, event: 'open', userName: '', createdAt: '2026-12-06T02:00:00Z', durationSeconds: null, finished: null, note: '', docLabel: '', sessionId: 's1' },
    { id: 3, event: 'doc_change', userName: 'Hoa', createdAt: '2026-12-06T03:00:00Z', durationSeconds: null, finished: null, note: 'add=2;remove=1', docLabel: '', sessionId: '' },
  ];
  const out = auditCsvRows(rows, tr, label);
  assert.equal(out.length, 3);
  assert.equal(out[0][0], '2026-12-06 09:00:00');
  assert.equal(out[0][1], 'Thành viên');
  assert.deepEqual(out[1], ['2026-12-06 09:30:00', 'Linh', 'Xác nhận thoát', 'Sheet', '0:30:00', 'Chưa', 'còn số liệu', 's1']);
  assert.equal(out[2][6], 'Thêm 2, xoá 1 liên kết');
  assert.equal(auditCsvHeaders(tr).length, out[0].length);
  assert.deepEqual(rows.map((r) => r.id), [2, 1, 3], 'không được đổi thứ tự mảng gốc');
});

test('CSV: chống chèn công thức (= + - @), nhân đôi dấu nháy kép, có BOM', () => {
  assert.equal(csvCell('=SUM(A1)'), `"'=SUM(A1)"`);
  assert.equal(csvCell('+84 912'), `"'+84 912"`);
  assert.equal(csvCell('-1'), `"'-1"`);
  assert.equal(csvCell('@evil'), `"'@evil"`);
  assert.equal(csvCell('Báo cáo "Q4"'), '"Báo cáo ""Q4"""');
  assert.equal(csvCell(15), '15');
  assert.equal(csvCell(null), '""');
  const csv = buildCsv(['a', 'b'], [['x', '=1']]);
  assert.equal(csv.charCodeAt(0), 0xfeff);
  assert.equal(csv.slice(1), '"a","b"\n"x","\'=1"');
});
