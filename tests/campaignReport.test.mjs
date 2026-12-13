import test from 'node:test';
import assert from 'node:assert/strict';
import { buildCampaignReportModel } from '../src/lib/campaignReport.js';

const camp = {
  id: 'c1',
  code: 'MUAHE',
  title: 'Mùa hè xanh',
  goal: 10000000,
  raised: 8000000,
  supporters: 0,
  recipientOrg: 'Mái ấm Hoa Hồng',
  summary: 'Tóm tắt ngắn của chiến dịch.',
  expenseBreakdown: [
    { label: 'Quà tặng', amount: 3000000, receiptUrl: 'https://res.cloudinary.com/x/a.jpg' },
    { label: 'Vận chuyển', amount: 500000 },
  ],
  postReport: {
    completedDate: '2026-08-15',
    summary: 'Đã trao quà cho 40 em.',
    impactMetrics: [{ value: '40', label: 'em nhỏ nhận quà' }, { value: '', label: '' }, { value: '3', label: 'chuyến đi' }],
    highlights: ['Một', 'Hai', 'Ba', 'Bốn'],
    acceptancePhotos: [{ url: 'https://res.cloudinary.com/x/1.jpg', caption: 'Trao quà' }, { url: 'http://khong-an-toan/2.jpg' }, { url: 'https://res.cloudinary.com/x/3.jpg' }],
  },
};
const tx = [
  { type: 'IN', amount: 500000, sender: 'Nguyễn V** A', campaign: 'MUAHE' },
  { type: 'IN', amount: 300000, sender: 'Trần T** B', campaign: 'MUAHE' },
  { type: 'OUT', amount: 3000000, note: 'Mua quà', campaign: 'MUAHE', receiptUrl: 'https://x/y.jpg' },
  { type: 'OUT', amount: 1000000, note: 'Thuê xe', campaign: 'MUAHE' },
  { type: 'IN', amount: 999999, sender: 'Người lạ', campaign: 'KHAC' },
];

test('báo cáo: số liệu có nguồn, chi theo sao kê, số lượt ủng hộ đếm từ sao kê', () => {
  const m = buildCampaignReportModel({ campaign: camp, transactions: tx });
  assert.equal(m.fundMode, 'progress');
  assert.equal(m.raised, 8000000);
  assert.equal(m.pct, 80);
  assert.equal(m.supporters, 2);
  assert.equal(m.spentSource, 'ledger');
  assert.equal(m.spent, 4000000);
  assert.equal(m.left, 4000000);
  assert.equal(m.receiptPct, 75);
  assert.equal(m.recipient, 'Mái ấm Hoa Hồng');
});

test('báo cáo: dòng chi lấy từ bảng kê khai (có tên hạng mục), đánh dấu hạng mục có chứng từ', () => {
  const m = buildCampaignReportModel({ campaign: camp, transactions: tx });
  assert.deepEqual(m.lines.map((l) => [l.label, l.hasReceipt]), [['Quà tặng', true], ['Vận chuyển', false]]);
});

test('báo cáo: giới hạn số dòng, chỉ số, ảnh; chỉ nhận ảnh https; bỏ chỉ số trống', () => {
  const many = { ...camp, expenseBreakdown: Array.from({ length: 9 }, (_, i) => ({ label: `Mục ${i + 1}`, amount: 1000 + i })) };
  const m = buildCampaignReportModel({ campaign: many, transactions: [] });
  assert.equal(m.lines.length, 6);
  assert.equal(m.hiddenLines, 3);
  assert.equal(m.spentSource, 'plan');
  const r = buildCampaignReportModel({ campaign: camp, transactions: tx });
  assert.deepEqual(r.metrics.map((x) => x.value), ['40', '3']);
  assert.equal(r.photos.length, 2);
  assert.ok(r.photos.every((p) => p.url.startsWith('https://')));
  assert.equal(r.highlights.length, 3);
});

test('báo cáo: không lộ tên người ủng hộ và chiến dịch chưa có số liệu thì ghi "pending", không bịa số 0', () => {
  const m = buildCampaignReportModel({ campaign: camp, transactions: tx });
  const json = JSON.stringify(m);
  assert.ok(!json.includes('Nguyễn V') && !json.includes('Trần T') && !json.includes('Người lạ'));
  const empty = buildCampaignReportModel({ campaign: { id: 'x', title: 'Chưa có số', goal: 0, raised: 0 }, transactions: [] });
  assert.equal(empty.fundMode, 'pending');
  assert.equal(empty.spentSource, 'none');
  assert.equal(empty.left, null);
  assert.equal(empty.receiptPct, null);
  assert.ok(!JSON.stringify(empty).includes('undefined'));
  assert.doesNotThrow(() => buildCampaignReportModel({}));
});
