import test from 'node:test';
import assert from 'node:assert/strict';
import { buildCertificateModel, isoDateVn, referenceCode } from '../src/lib/certificate.js';

const rows = [
  { campaign_id: 'b', campaign_title: 'Trung thu cho em', confirmed_at: '2026-09-20T03:00:00Z' },
  { campaign_id: 'a', campaign_title: 'Mùa hè xanh', confirmed_at: '2026-07-10T00:00:00Z' },
];

test('isoDateVn: đổi mốc UTC sang ngày giờ Việt Nam (UTC+7) đúng ở giáp nửa đêm', () => {
  assert.equal(isoDateVn('2026-12-12T16:59:59Z'), '2026-12-12');
  assert.equal(isoDateVn('2026-12-12T17:00:00Z'), '2026-12-13');
  assert.equal(isoDateVn('không phải ngày'), '');
  assert.equal(isoDateVn(null), '');
});

test('buildCertificateModel: sắp theo ngày, đếm đủ, mã tham chiếu ổn định', () => {
  const m = buildCertificateModel({ name: 'Nguyễn Văn An', rows, issuedAt: '2026-12-13' });
  assert.deepEqual(m.rows.map((r) => r.campaignId), ['a', 'b']);
  assert.equal(m.count, 2);
  assert.equal(m.firstDate, '2026-07-10');
  assert.equal(m.lastDate, '2026-09-20');
  assert.match(m.code, /^IGN-202612-[0-9A-F]{8}$/);
  assert.equal(buildCertificateModel({ name: 'Nguyễn Văn An', rows: [...rows].reverse(), issuedAt: '2026-12-13' }).code, m.code, 'thứ tự đầu vào không đổi mã');
});

test('mã tham chiếu đổi khi thêm hoạt động hoặc đổi tên; không đổi theo hoa thường', () => {
  const base = buildCertificateModel({ name: 'Nguyễn Văn An', rows, issuedAt: '2026-12-13' }).code;
  const more = buildCertificateModel({ name: 'Nguyễn Văn An', rows: [...rows, { campaign_id: 'c', confirmed_at: '2026-10-01T00:00:00Z' }], issuedAt: '2026-12-13' }).code;
  const other = buildCertificateModel({ name: 'Trần Thị Bích', rows, issuedAt: '2026-12-13' }).code;
  assert.notEqual(base, more);
  assert.notEqual(base, other);
  assert.equal(buildCertificateModel({ name: 'NGUYỄN VĂN AN', rows, issuedAt: '2026-12-13' }).code, base);
  assert.equal(referenceCode('a', [], '2026-12-13').slice(0, 11), 'IGN-202612-');
});

test('buildCertificateModel: bỏ dòng thiếu mã hoặc ngày, giới hạn 12 dòng và báo số còn lại, không in "undefined"', () => {
  const lots = Array.from({ length: 15 }, (_, i) => ({ campaign_id: `c${i}`, campaign_title: `Hoạt động ${i}`, confirmed_at: `2026-0${(i % 9) + 1}-15T00:00:00Z` }));
  const m = buildCertificateModel({ name: 'An', rows: [...lots, { campaign_id: '', confirmed_at: '2026-01-01T00:00:00Z' }, { campaign_id: 'x', confirmed_at: 'sai' }, null], issuedAt: '2026-12-13' });
  assert.equal(m.count, 15);
  assert.equal(m.rows.length, 12);
  assert.equal(m.hidden, 3);
  assert.ok(!JSON.stringify(m).includes('undefined'));
  const none = buildCertificateModel({ name: 'An', rows: [], issuedAt: '2026-12-13' });
  assert.equal(none.count, 0);
  assert.equal(none.firstDate, '');
  assert.doesNotThrow(() => buildCertificateModel({}));
});
