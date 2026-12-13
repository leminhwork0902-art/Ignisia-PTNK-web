import test from 'node:test';
import assert from 'node:assert/strict';
import { buildCampaignPayload, buildFormFromCampaign } from '../src/lib/campaignForm.js';

const camp = {
  id: 'c1',
  title: 'Mùa hè xanh',
  code: 'MUAHE',
  category: 'Cộng đồng',
  location: 'TP.HCM',
  summary: 'x',
  goal: 1000000,
  raised: 500000,
  supporters: 3,
  daysLeft: 5,
  expenseBreakdown: [
    { label: 'Quà tặng', amount: 300000, date: '2026-12-10', receiptUrl: 'https://res.cloudinary.com/x/hoa-don.jpg' },
    { label: 'Xe', amount: 100000 },
  ],
};

test('nhật ký chi tiêu: mở sửa rồi lưu lại vẫn giữ ngày và ảnh hóa đơn đã che', () => {
  const form = buildFormFromCampaign(camp);
  assert.equal(form.expenseBreakdown[0].date, '2026-12-10');
  assert.equal(form.expenseBreakdown[0].receiptUrl, 'https://res.cloudinary.com/x/hoa-don.jpg');
  assert.equal(form.expenseBreakdown[1].date, undefined);
  const out = buildCampaignPayload(form, { id: 'c1', now: 1700000000000 });
  assert.deepEqual(out.expenseBreakdown[0], { label: 'Quà tặng', amount: 300000, date: '2026-12-10', receiptUrl: 'https://res.cloudinary.com/x/hoa-don.jpg' });
  assert.deepEqual(out.expenseBreakdown[1], { label: 'Xe', amount: 100000 });
});

test('nhật ký chi tiêu: ngày sai và link http bị bỏ khi lưu; khoản chi cũ (không ngày, không ảnh) giữ nguyên dạng', () => {
  const form = buildFormFromCampaign(camp);
  form.expenseBreakdown[0] = { ...form.expenseBreakdown[0], date: '2026-02-31', receiptUrl: 'http://khong-an-toan/a.jpg' };
  const out = buildCampaignPayload(form, { id: 'c1', now: 1700000000000 });
  assert.deepEqual(out.expenseBreakdown[0], { label: 'Quà tặng', amount: 300000 });
  const legacy = buildCampaignPayload(buildFormFromCampaign({ ...camp, expenseBreakdown: [{ label: 'Cũ', amount: 5000, note: 'ghi chú' }] }), { id: 'c1', now: 1 });
  assert.deepEqual(legacy.expenseBreakdown, [{ label: 'Cũ', amount: 5000, note: 'ghi chú' }]);
});
