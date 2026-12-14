import test from 'node:test';
import assert from 'node:assert/strict';
import { TRANSPARENCY_LABELS, TRANSPARENCY_STEPS, campaignTransparency } from '../src/lib/campaignTransparency';
import { INITIAL_CAMPAIGNS } from '../src/data/campaigns';
import { hasAcceptanceReport } from '../src/lib/campaignState';

const ids = (r) => r.steps.filter((s) => s.done).map((s) => s.id);

test('transparency: dữ liệu rỗng hoặc hỏng không làm văng, không mốc nào đạt', () => {
  for (const bad of [null, undefined, 5, 'x', {}, []]) {
    const r = campaignTransparency(bad, null);
    assert.equal(r.total, 4);
    assert.equal(r.done, 0);
    assert.equal(r.hasProof, false);
    assert.equal(r.complete, false);
  }
});

test('transparency: mốc kế hoạch cần có mô tả, mục tiêu, ngày hoặc bảng chi dự kiến', () => {
  assert.deepEqual(ids(campaignTransparency({ summary: 'Mô tả' })), ['plan']);
  assert.deepEqual(ids(campaignTransparency({ goal: 5000000 })), ['plan']);
  assert.deepEqual(ids(campaignTransparency({ eventDate: '2026-08-26' })), ['plan']);
  assert.deepEqual(ids(campaignTransparency({ expenseBreakdown: [{ label: 'Thuê xe', amount: 300000 }] })), ['plan', 'spent']);
  // bảng chi thiếu tên hoặc số tiền 0 không được tính
  assert.deepEqual(ids(campaignTransparency({ expenseBreakdown: [{ label: '', amount: 5 }, { label: 'A', amount: 0 }] })), []);
});

test('transparency: số đã gây quỹ bằng 0 nghĩa là chưa có số có nguồn, không tính là đã thu', () => {
  assert.equal(ids(campaignTransparency({ id: 'a', raised: 0, goal: 0 })).includes('received'), false);
  assert.equal(ids(campaignTransparency({ id: 'a', raised: 1200000 })).includes('received'), true);
  const tx = [{ type: 'IN', campaign: 'Chiến dịch A', amount: 50000 }];
  assert.equal(ids(campaignTransparency({ id: 'a', title: 'Chiến dịch A' }, tx)).includes('received'), true);
});

test('transparency: mốc chứng từ chỉ đạt khi có hóa đơn https hoặc hồ sơ nghiệm thu', () => {
  const base = { id: 'a', title: 'Chiến dịch A' };
  const outNoReceipt = [{ type: 'OUT', campaign: 'Chiến dịch A', amount: 100000 }];
  const r1 = campaignTransparency(base, outNoReceipt);
  assert.equal(r1.steps.find((s) => s.id === 'spent').done, true);
  assert.equal(r1.hasProof, false);
  const outHttps = [{ type: 'OUT', campaign: 'Chiến dịch A', amount: 100000, receiptUrl: 'https://res.cloudinary.com/x/hoa-don.jpg' }];
  assert.equal(campaignTransparency(base, outHttps).hasProof, true);
  const outHttp = [{ type: 'OUT', campaign: 'Chiến dịch A', amount: 100000, receiptUrl: 'http://khong-an-toan.example/a.jpg' }];
  assert.equal(campaignTransparency(base, outHttp).hasProof, false, 'link http không tính là chứng từ');
  assert.equal(campaignTransparency({ ...base, expenseBreakdown: [{ label: 'Xe', amount: 1, receiptUrl: 'https://res.cloudinary.com/x/a.jpg' }] }).hasProof, true);
  assert.equal(campaignTransparency({ ...base, postReport: { enabled: true, summary: 'Đã trao quà' } }).hasProof, true);
});

test('transparency: đủ bốn mốc thì complete, giao dịch của chiến dịch khác không lẫn vào', () => {
  const camp = { id: 'a', title: 'Chiến dịch A', summary: 'x', raised: 1000000, postReport: { enabled: true, summary: 'Xong' }, expenseBreakdown: [{ label: 'Quà', amount: 500000 }] };
  const r = campaignTransparency(camp, []);
  assert.equal(r.complete, true);
  assert.equal(r.done, 4);
  const other = [{ type: 'OUT', campaign: 'Chiến dịch Khác', amount: 9, receiptUrl: 'https://x.example/a.jpg' }];
  assert.equal(campaignTransparency({ id: 'b', title: 'Chiến dịch B' }, other).hasProof, false);
});

test('transparency: có nhãn ba ngôn ngữ cho đủ bốn mốc', () => {
  for (const id of TRANSPARENCY_STEPS) {
    const l = TRANSPARENCY_LABELS[id];
    assert.ok(l && l.vi && l.en && l.zh, `thiếu nhãn ${id}`);
  }
});

test('transparency: dữ liệu mặc định, khi chưa có sao kê, mốc chứng từ chỉ đạt nếu chiến dịch tự có hồ sơ nghiệm thu hoặc hóa đơn https', () => {
  for (const c of INITIAL_CAMPAIGNS) {
    const r = campaignTransparency(c, []);
    const claimsProof = hasAcceptanceReport(c) || (c.expenseBreakdown || []).some((e) => /^https:\/\//i.test(String(e.receiptUrl || '')));
    assert.equal(r.hasProof, claimsProof, `${c.id}: mốc chứng từ không khớp dữ liệu`);
  }
});
