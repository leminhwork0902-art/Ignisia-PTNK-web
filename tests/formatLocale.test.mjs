import test from 'node:test';
import assert from 'node:assert/strict';
import { formatDateIso, formatInt, formatVnd } from '../src/lib/format.js';

const nb = (s) => s.replace(/\u00A0/g, ' ');

test('tiền: đúng thói quen từng ngôn ngữ, mặc định là tiếng Việt như cũ', () => {
  assert.equal(nb(formatVnd(1500000)), '1.500.000 ₫');
  assert.equal(nb(formatVnd(1500000, 'vi')), '1.500.000 ₫');
  assert.equal(formatVnd(1500000, 'en'), '1,500,000 VND');
  assert.equal(formatVnd(1500000, 'zh'), '1,500,000 越南盾');
  assert.equal(formatInt(1234567), '1.234.567');
  assert.equal(formatInt(1234567, 'en'), '1,234,567');
  assert.equal(formatInt(1234567, 'zh'), '1,234,567');
});

test('tiền: làm tròn, chịu được null, chuỗi, NaN và ngôn ngữ lạ', () => {
  for (const bad of [null, undefined, '', 'abc', NaN, Infinity]) {
    for (const lang of ['vi', 'en', 'zh']) {
      const out = formatVnd(bad, lang);
      assert.doesNotMatch(out, /NaN|undefined|Infinity/);
      assert.match(out, /^0/);
    }
  }
  assert.equal(formatVnd(1999.6, 'en'), '2,000 VND');
  assert.equal(nb(formatVnd(5, 'xx')), '5 ₫', 'ngôn ngữ lạ dùng tiếng Việt');
});

test('ngày: vi dd/mm/yyyy, en "13 Dec 2026", zh "2026年12月13日"; ngày sai thì rỗng', () => {
  assert.equal(formatDateIso('2026-12-13'), '13/12/2026');
  assert.equal(formatDateIso('2026-12-03', 'vi'), '03/12/2026');
  assert.equal(formatDateIso('2026-12-03', 'en'), '3 Dec 2026');
  assert.equal(formatDateIso('2026-12-03', 'zh'), '2026年12月3日');
  for (const bad of ['', null, undefined, '2026-02-30', '2026-13-01', '13/12/2026', 'abc', '2026-1-1']) {
    assert.equal(formatDateIso(bad, 'en'), '', String(bad));
  }
});

test('tiền và ngày: bản en không có chữ Việt, bản zh có chữ Hán', () => {
  assert.doesNotMatch(formatVnd(100000, 'en') + formatDateIso('2026-12-13', 'en'), /[ăâêôơưđ₫]/i);
  assert.match(formatVnd(100000, 'zh'), /\p{Script=Han}/u);
  assert.match(formatDateIso('2026-12-13', 'zh'), /\p{Script=Han}/u);
});
