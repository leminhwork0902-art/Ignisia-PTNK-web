import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { INITIAL_CAMPAIGNS } from '../src/data/campaigns.js';
import { JOURNEY_SEED } from '../src/data/journeySeed.js';
import { campaignFigures, progressPct } from '../src/lib/campaignFacts.js';
import { formatInt, formatVnd } from '../src/lib/format.js';

test('campaignFigures: chưa có số liệu → pending, không có 0%', () => {
  const f = campaignFigures({ goal: 0, raised: 0, supporters: 0 });
  assert.equal(f.mode, 'pending');
  assert.equal(f.pct, 0);
  assert.equal(campaignFigures({}).mode, 'pending');
  assert.equal(campaignFigures(null).mode, 'pending');
});

test('campaignFigures: có mục tiêu → progress, giới hạn 0–100, chịu được NaN / chuỗi / số âm', () => {
  assert.deepEqual(campaignFigures({ goal: 10, raised: 5 }), { mode: 'progress', goal: 10, raised: 5, supporters: 0, pct: 50 });
  assert.equal(campaignFigures({ goal: 10, raised: 50 }).pct, 100);
  assert.equal(campaignFigures({ goal: '1000', raised: '250' }).pct, 25);
  assert.equal(campaignFigures({ goal: 100, raised: -5 }).pct, 0);
  assert.equal(campaignFigures({ goal: NaN, raised: 'abc' }).mode, 'pending');
  assert.equal(progressPct({ goal: 4, raised: 1 }), 25);
  assert.equal(progressPct({ goal: 0, raised: 99 }), 0);
});

test('campaignFigures: chỉ có số đã gây quỹ → amount (không thanh tiến độ)', () => {
  const f = campaignFigures({ goal: 0, raised: 7000000, supporters: 3.7 });
  assert.equal(f.mode, 'amount');
  assert.equal(f.raised, 7000000);
  assert.equal(f.supporters, 3);
  assert.equal(f.pct, 0);
});

test('dữ liệu chiến dịch: không có số tiền nào không có nguồn', () => {
  const bad = [];
  for (const c of INITIAL_CAMPAIGNS) {
    const hasMoney = Number(c.goal) > 0 || Number(c.raised) > 0 || Number(c.supporters) > 0;
    if (hasMoney && !String(c.figuresSource || '').trim()) bad.push(c.id);
    if (Number(c.goal) > 0 && Number(c.goal) === Number(c.raised)) bad.push(`${c.id}: goal = raised (nhìn như số bịa)`);
  }
  assert.deepEqual(bad, []);
});

test('dữ liệu chiến dịch: daysLeft cứng bằng 0, ngày còn lại tính từ endDate', () => {
  for (const c of INITIAL_CAMPAIGNS) assert.equal(Number(c.daysLeft) || 0, 0, `${c.id} còn daysLeft cứng`);
});

test('hành trình: cột tiền chỉ có ở mốc có nguồn', () => {
  const withMoney = JOURNEY_SEED.filter((e) => Number(e.amount) > 0).map((e) => e.id).sort();
  assert.deepEqual(withMoney, ['central-2025-11', 'kimchi2-2025-03-29', 'pinocchia-2025-12', 'solace-2024-12-07']);
});

test('SQL Đợt 12: khớp số seed mới trong campaigns.js và có bản hoàn tác', () => {
  const sql = readFileSync(new URL('../supabase/dot-12.sql', import.meta.url), 'utf8');
  const rb = readFileSync(new URL('../supabase/dot-12-rollback.sql', import.meta.url), 'utf8');
  // Chỉ xét mục 1 (số liệu); các mục sau (ảnh bìa, ...) cũng nhắc tới id chiến dịch.
  const sec1 = sql.slice(sql.indexOf('-- 1.'), sql.indexOf('-- 2.'));
  assert.ok(sec1.length > 100, 'không tách được mục 1 của dot-12.sql');
  for (const c of INITIAL_CAMPAIGNS) {
    if (!sec1.includes(`'${c.id}'`)) continue;
    const m = sec1.match(new RegExp(`'${c.id}', \\d+, \\d+, \\d+, (\\d+), (\\d+), (\\d+)`));
    assert.ok(m, `${c.id} thiếu dòng cập nhật`);
    assert.deepEqual([Number(m[1]), Number(m[2]), Number(m[3])], [Number(c.goal), Number(c.raised), Number(c.supporters)], c.id);
    assert.ok(rb.includes(`'${c.id}'`), `${c.id} thiếu trong bản hoàn tác`);
  }
  assert.ok(/c\.goal = f\.old_goal/.test(sql), 'phải chỉ đổi dòng còn nguyên số cũ');
  assert.ok(!/\bdelete\b|\btruncate\b|\bdrop\b/i.test(sql.replace(/--.*$/gm, '')), 'không được xóa dữ liệu');
});

test('format: tiền và số luôn là chữ hợp lệ, không bao giờ NaN / undefined', () => {
  const norm = (s) => s.replace(/\u00a0/g, ' ');
  assert.equal(norm(formatVnd(1500000)), '1.500.000 ₫');
  assert.equal(norm(formatVnd('250000')), '250.000 ₫');
  for (const bad of [undefined, null, NaN, 'abc', Infinity, {}, []]) {
    assert.equal(norm(formatVnd(bad)), '0 ₫', String(bad));
    assert.equal(formatInt(bad), '0');
  }
  assert.equal(formatInt(1234567.6), '1.234.568');
});
