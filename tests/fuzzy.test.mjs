import test from 'node:test';
import assert from 'node:assert/strict';
import { normalizeSearch, tokenize, tokenMatch, buildIndex, scoreAt, rankItems } from '../src/lib/fuzzy';

test('normalizeSearch: bỏ dấu tiếng Việt, đ -> d, giữ chữ Hán, bỏ dấu câu', () => {
  assert.equal(normalizeSearch('  Quyên góp, Ủng hộ!  '), 'quyen gop ung ho');
  assert.equal(normalizeSearch('Đường Đức'), 'duong duc');
  assert.equal(normalizeSearch('捐款 VietQR？'), '捐款 vietqr');
  assert.equal(normalizeSearch(null), '');
});

test('tokenize: chữ Hán tách từng chữ, chữ Latin theo từ', () => {
  assert.deepEqual(tokenize('Cách ủng hộ'), ['cach', 'ung', 'ho']);
  assert.deepEqual(tokenize('如何捐款'), ['如', '何', '捐', '款']);
  assert.deepEqual(tokenize('VietQR捐款'), ['vietqr', '捐', '款']);
});

test('tokenMatch: giống hệt, đầu từ, gõ sai một chữ, không khớp', () => {
  const doc = ['sao', 'ke', 'minh', 'bach'];
  assert.equal(tokenMatch('sao', doc), 1);
  assert.equal(tokenMatch('min', doc), 0.85);
  assert.equal(tokenMatch('back', doc), 0.7);
  assert.equal(tokenMatch('zzzz', doc), 0);
  assert.equal(tokenMatch('捐', ['捐', '款']), 1);
});

const DOCS = [
  'Làm sao để ủng hộ qua VietQR? quyên góp chuyển khoản',
  'Xem sao kê thu chi công khai ở đâu?',
  'Câu lạc bộ có những ban nào?',
  'Cách tham gia câu lạc bộ, đăng ký thành viên',
  'How do I donate via VietQR?',
  '如何通过 VietQR 捐款？',
];

test('rankItems: gõ không dấu, sai chính tả nhẹ vẫn ra đúng mục và có % ≥ 60', () => {
  const r1 = rankItems('ung ho vietqr', DOCS, (d) => d);
  assert.equal(r1[0].item, DOCS[0]);
  assert.ok(r1[0].percent >= 60 && r1[0].percent <= 100);
  const r2 = rankItems('sao ke', DOCS, (d) => d);
  assert.equal(r2[0].item, DOCS[1]);
  const r3 = rankItems('donat vietqr', DOCS, (d) => d);
  assert.equal(r3[0].item, DOCS[4]);
  const r4 = rankItems('捐款', DOCS, (d) => d);
  assert.equal(r4[0].item, DOCS[5]);
  const r5 = rankItems('nhung ban nao', DOCS, (d) => d);
  assert.equal(r5[0].item, DOCS[2]);
  // chỉ trùng một từ chung chung ("ban") thì chưa đủ ngưỡng 60%
  assert.deepEqual(rankItems('cac ban', DOCS, (d) => d), []);
});

test('rankItems: truy vấn không liên quan thì không có kết quả (ngưỡng 60%)', () => {
  assert.deepEqual(rankItems('thời tiết hôm nay', DOCS, (d) => d), []);
  assert.deepEqual(rankItems('', DOCS, (d) => d), []);
  assert.deepEqual(rankItems('   ', DOCS, (d) => d), []);
});

test('rankItems: một chữ quá ngắn không đủ để coi là giống', () => {
  assert.deepEqual(rankItems('a', DOCS, (d) => d), []);
});

test('rankItems: sắp xếp điểm cao trước và tôn trọng limit', () => {
  const items = ['sao ke thu chi', 'sao ke', 'thu chi', 'khong lien quan'];
  const r = rankItems('sao ke', items, (d) => d, { limit: 2, threshold: 0.5 });
  assert.equal(r.length, 2);
  assert.ok(r[0].score >= r[1].score);
});

test('scoreAt: cụm nằm trọn trong mục được ≥ 0.9', () => {
  const idx = buildIndex(['Xem sao kê thu chi công khai ở đâu?']);
  assert.ok(scoreAt(idx, 0, 'sao kê thu chi') >= 0.9);
});

test('rankItems: từ hiếm nặng hơn từ phổ biến (VietQR quyết định mục nào được chọn)', () => {
  const items = ['la gi vietqr', 'la gi sao ke', 'la gi ban nao', 'la gi chien dich'];
  const r = rankItems('vietqr la gi', items, (d) => d, { threshold: 0.3 });
  assert.equal(r[0].item, items[0]);
});
