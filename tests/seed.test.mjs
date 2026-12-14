import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { BOT_NOTES_SEED } from '../src/data/botNotesSeed';
import { JOURNEY_SEED } from '../src/data/journeySeed';
import { TRUSTED_ORGS_SEED, TRUSTED_ORGS_SOURCE } from '../src/data/trustedOrgsSeed';
import { FAQ_SEED } from '../src/data/faqSeed';
import { build } from '../scripts/gen-faq-sql.mjs';

const PII = /[\w.+-]+@[\w-]+\.[\w.]+|(?<!\d)(?:\+?84|0)\d{9,10}(?!\d)|PSG\d{6,}|\b\d{10,16}\b/;

test('ghi chú Bé Lửa: độ dài hợp lệ, không trùng tiêu đề, không có thông tin cá nhân', () => {
  const titles = new Set();
  for (const n of BOT_NOTES_SEED) {
    assert.ok(n.title.length >= 4 && n.title.length <= 160, n.key);
    assert.ok(n.body.length >= 40 && n.body.length <= 4000, `${n.key}: ${n.body.length}`);
    assert.ok(['public', 'member'].includes(n.audience));
    assert.ok(!titles.has(n.title), `trùng tiêu đề ${n.title}`);
    titles.add(n.title);
    assert.ok(!PII.test(`${n.title} ${n.body}`), `${n.key} có thông tin cá nhân`);
  }
  assert.ok(BOT_NOTES_SEED.some((n) => n.audience === 'member'), 'cần có ghi chú nội bộ');
  assert.ok(BOT_NOTES_SEED.some((n) => n.audience === 'public'));
});

test('ghi chú nội bộ không nêu tên doanh nghiệp tài trợ cụ thể', () => {
  const t = BOT_NOTES_SEED.find((n) => n.key === 'sponsor-benefits').body;
  for (const brand of ['Wall Street', 'ZIM', 'ILA', 'KoiCha', 'Kumon', 'Vietop', 'Hải Hà']) assert.ok(!t.includes(brand), brand);
});

test('hành trình: mỗi mục đủ vi/en/zh, ngày hợp lệ, kiểu hợp lệ, số không âm, id duy nhất', () => {
  const kinds = ['workshop', 'meals', 'visit', 'support', 'publication', 'milestone', 'other'];
  const ids = new Set();
  for (const j of JOURNEY_SEED) {
    assert.ok(!ids.has(j.id));
    ids.add(j.id);
    assert.match(j.happenedOn, /^\d{4}-\d{2}-\d{2}$/);
    assert.ok(!Number.isNaN(Date.parse(j.happenedOn)));
    assert.ok(kinds.includes(j.kind));
    assert.ok(j.amount >= 0 && j.meals >= 0);
    for (const l of ['vi', 'en', 'zh']) {
      assert.ok(j.title[l], `${j.id}.title.${l}`);
      assert.ok(j.note[l], `${j.id}.note.${l}`);
      if (j.gifts) assert.ok(j.gifts[l], `${j.id}.gifts.${l}`);
    }
  }
  // các mốc có ngày chính xác trong booklet không bị đánh dấu ước lượng
  assert.equal(JOURNEY_SEED.find((j) => j.id === 'solace-2024-12-07').approx, false);
  assert.equal(JOURNEY_SEED.find((j) => j.id === 'kimchi2-2025-03-29').approx, false);
  // các mốc có ngày ghi rõ trong bài đăng chính thức (MỘC 08/08/2023, Pinocchia 27/12/2025) cũng không còn là ước lượng
  for (const id of ['moc-2023-08', 'pinocchia-2025-12']) assert.equal(JOURNEY_SEED.find((j) => j.id === id).approx, false, id);
  // các mốc chưa có ngày trong booklet hay bài đăng phải đánh dấu ước lượng
  for (const id of ['central-2025-11', 'meals300-2026-02']) assert.equal(JOURNEY_SEED.find((j) => j.id === id).approx, true, id);
});

test('tổ chức tin tưởng: 20 CLB, đúng nguồn, không có chính IGNISIA, liên kết https', () => {
  assert.equal(TRUSTED_ORGS_SEED.length, 20);
  assert.equal(TRUSTED_ORGS_SOURCE.name, 'ScholarBridge ClubList');
  const names = new Set();
  for (const c of TRUSTED_ORGS_SEED) {
    assert.ok(c.name && !/ignisia/i.test(c.name));
    assert.ok(!names.has(c.name));
    names.add(c.name);
    assert.match(c.href, /^https:\/\/clublist\.scholarbridge\.tech\/ptnk\//);
    assert.match(c.logo, /^https:\/\//);
  }
});

test('SQL seed: khớp dữ liệu hiện tại, chạy lại an toàn (on conflict / where not exists), đủ số dòng', () => {
  const sql = build();
  const onDisk = readFileSync(new URL('../supabase/dot-10-seed.sql', import.meta.url), 'utf8').replace(/\r\n/g, '\n');
  assert.equal(onDisk, sql, 'chạy: node scripts/gen-faq-sql.mjs');
  assert.equal((sql.match(/\n {2}\('[a-z0-9-]+', '[a-z]+', '\{/g) || []).length, FAQ_SEED.length);
  assert.ok(!/^\s*(drop|delete|truncate|update)\b/im.test(sql), 'seed chỉ được thêm, không xóa/sửa');
  const inserts = (sql.match(/^insert into/gm) || []).length;
  const guarded = (sql.match(/on conflict \([a-z_]+\) do nothing;|where not exists/g) || []).length;
  assert.equal(guarded, inserts, 'mọi câu insert đều phải có bảo vệ chạy lại');
  assert.ok(!PII.test(sql.replace(/https:\/\/[^\s'"]+/g, '').replace(/\d{1,3}(?:[.,]\d{3})+/g, '')), 'seed không chứa thông tin cá nhân');
});