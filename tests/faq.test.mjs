import test from 'node:test';
import assert from 'node:assert/strict';
import { FAQ_SEED, FAQ_CATEGORIES } from '../src/data/faqSeed';

const LANGS = ['vi', 'en', 'zh'];
const catIds = new Set(FAQ_CATEGORIES.map((c) => c.id));

test('FAQ seed: đủ số lượng và mọi nhóm đều có câu hỏi', () => {
  assert.ok(FAQ_SEED.length >= 240, `chỉ có ${FAQ_SEED.length} câu`);
  for (const c of FAQ_CATEGORIES) {
    assert.ok(FAQ_SEED.some((e) => e.cat === c.id), `nhóm ${c.id} trống`);
    for (const l of LANGS) assert.ok(c.label[l], `nhóm ${c.id} thiếu nhãn ${l}`);
  }
});

test('FAQ seed: id duy nhất, nhóm hợp lệ, audience hợp lệ', () => {
  const seen = new Set();
  for (const e of FAQ_SEED) {
    assert.match(e.id, /^[a-z0-9-]+$/, `id lạ: ${e.id}`);
    assert.ok(!seen.has(e.id), `trùng id ${e.id}`);
    seen.add(e.id);
    assert.ok(catIds.has(e.cat), `nhóm lạ ở ${e.id}: ${e.cat}`);
    assert.ok(['public', 'member'].includes(e.audience), `audience lạ ở ${e.id}`);
  }
});

test('FAQ seed: mọi câu hỏi và trả lời có đủ vi/en/zh, không rỗng, không còn placeholder', () => {
  for (const e of FAQ_SEED) {
    for (const l of LANGS) {
      for (const part of ['q', 'a']) {
        const v = e[part][l];
        assert.ok(typeof v === 'string' && v.trim().length >= 6, `${e.id}.${part}.${l} rỗng/ngắn`);
        assert.ok(!/TODO|undefined|\[object|lorem|ban này đang được cập nhật|is being updated|XXX/i.test(v), `${e.id}.${part}.${l} có placeholder`);
      }
    }
    // Bản zh phải thật sự có chữ Hán; bản vi/en không được chỉ chứa chữ Hán.
    assert.match(e.q.zh, /[一-鿿]/, `${e.id}.q.zh không có chữ Hán`);
    assert.match(e.a.zh, /[一-鿿]/, `${e.id}.a.zh không có chữ Hán`);
    assert.ok(!/[一-鿿]/.test(e.q.vi + e.a.vi), `${e.id} bản vi lẫn chữ Hán`);
    assert.ok(!/[一-鿿]/.test(e.q.en + e.a.en), `${e.id} bản en lẫn chữ Hán`);
  }
});

test('FAQ seed: câu hỏi không trùng nhau trong cùng một ngôn ngữ', () => {
  for (const l of LANGS) {
    const seen = new Map();
    for (const e of FAQ_SEED) {
      const k = e.q[l].trim().toLowerCase();
      assert.ok(!seen.has(k), `${l}: "${e.q[l]}" trùng giữa ${seen.get(k)} và ${e.id}`);
      seen.set(k, e.id);
    }
  }
});

test('FAQ seed: không chứa thông tin nhạy cảm hay cố định dễ lỗi thời', () => {
  const all = JSON.stringify(FAQ_SEED);
  // Email, số điện thoại, số tài khoản, khóa bí mật.
  assert.ok(!/[\w.+-]+@[\w-]+\.[\w.]+/.test(all), 'có địa chỉ email cứng');
  assert.ok(!/(?<!\d)(?:\+?84|0)\d{9,10}(?!\d)/.test(all), 'có số điện thoại');
  assert.ok(!/PSG\d{6,}/i.test(all), 'có số tài khoản quỹ');
  assert.ok(!/\b\d{9,16}\b/.test(all.replace(/\d{1,3}(?:[.,]\d{3})+/g, '')), 'có dãy số dài giống số tài khoản');
  assert.ok(!/eyJ[A-Za-z0-9_-]{20,}|sk-[A-Za-z0-9]{16,}|gsk_[A-Za-z0-9]{16,}|service_role|api[_-]?key/i.test(all), 'có dấu hiệu khóa bí mật');
  assert.ok(!/NGUYEN THUY THU KHANH/i.test(all), 'có tên chủ tài khoản cứng');
});

test('FAQ seed: các nhóm về ban khớp bộ JD (8 ban)', () => {
  const dept = FAQ_SEED.filter((e) => e.cat === 'departments');
  for (const slug of ['exec', 'web', 'hr', 'logs', 'content', 'design', 'photo', 'pr']) {
    assert.ok(dept.some((e) => e.id === `jd-${slug}-tasks`), `thiếu câu việc của ban ${slug}`);
  }
});

test('FAQ seed: số liệu mốc không tự mâu thuẫn (đổi tên 23/10/2025, nhiệm kỳ 10/2026–10/2027)', () => {
  const byId = Object.fromEntries(FAQ_SEED.map((e) => [e.id, e]));
  assert.match(byId['about-rename-when'].a.vi, /23\/10\/2025/);
  assert.match(byId['rec-term'].a.vi, /10\/2026/);
  assert.match(byId['rec-term'].a.vi, /10\/2027/);
  assert.match(byId['bot-limit'].a.vi, /15/);
  assert.match(byId['bot-limit'].a.vi, /40/);
});
