/*
 * Kiểm toán đa ngôn ngữ cho cả mã nguồn (CLAUDE.md quy tắc 2: mọi chữ mới phải có đủ vi / en / zh).
 * Chạy trong `npm test`, nên thêm chữ thiếu bản dịch là báo ngay.
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { CONTENT_SECTIONS, CONTENT_GROUPS } from '../src/data/contentRegistry.js';
import { collectTriples } from '../src/lib/contentCore.js';
import { MANAGE_TABS } from '../src/lib/manageCore.js';

const ROOT = fileURLToPath(new URL('../', import.meta.url));
const walk = (d) => readdirSync(d).flatMap((f) => { const p = join(d, f); return statSync(p).isDirectory() ? walk(p) : [p]; });
const letters = (x) => (String(x).match(/\p{L}/gu) || []).length;
const HAN = /[一-鿿]/;
const VN_MARK = /[ăâêôơưđàáảãạằắẳẵặầấẩẫậèéẻẽẹềếểễệìíỉĩịòóỏõọồốổỗộờớởỡợùúủũụừứửữựỳýỷỹỵ]/i;
// "Bé Lửa" là tên riêng nên có dấu tiếng Việt trong cả bản en / zh; tên sản phẩm Google giống nhau ở mọi ngôn ngữ.
const stripNames = (s) => String(s).replace(/Bé Lửa/g, 'Be Lua');

const q = "(?:'((?:[^'\\\\\\n]|\\\\.)*)'|\"((?:[^\"\\\\\\n]|\\\\.)*)\"|`((?:[^`\\\\]|\\\\.)*)`)";
const TR_RE = new RegExp(`\\btr\\(\\s*${q}\\s*,\\s*${q}\\s*,\\s*${q}\\s*[,)]`, 'g');
const pick = (m, i) => m[i] ?? m[i + 1] ?? m[i + 2];

test('i18n: mọi lời gọi tr(vi, en, zh) trong src/ đủ ba ngôn ngữ, đúng chữ viết', () => {
  const files = walk(join(ROOT, 'src')).filter((f) => /\.(jsx?|mjs)$/.test(f));
  const problems = [];
  let total = 0;
  for (const f of files) {
    const s = readFileSync(f, 'utf8');
    let m;
    TR_RE.lastIndex = 0;
    while ((m = TR_RE.exec(s))) {
      total += 1;
      const [vi, en, zh] = [pick(m, 1), pick(m, 4), pick(m, 7)];
      const where = `${f.replace(ROOT, '')}:${s.slice(0, m.index).split('\n').length}`;
      const empties = [vi, en, zh].filter((x) => !String(x).trim()).length;
      if (empties === 3) continue; // tr('', '', '') là chủ ý (không hiện gì)
      if (empties) { problems.push(`${where} có bản dịch rỗng`); continue; }
      if (letters(vi) >= 6 && vi === en && !/^Google /.test(vi)) problems.push(`${where} en giống hệt vi: ${vi.slice(0, 40)}`);
      if (letters(vi) >= 6 && vi === zh) problems.push(`${where} zh giống hệt vi: ${vi.slice(0, 40)}`);
      if (letters(zh) >= 4 && !HAN.test(zh)) problems.push(`${where} zh không có chữ Hán: ${zh.slice(0, 40)}`);
      if (HAN.test(en) || HAN.test(vi)) problems.push(`${where} lẫn chữ Hán vào vi/en: ${(HAN.test(en) ? en : vi).slice(0, 40)}`);
      if (VN_MARK.test(stripNames(en))) problems.push(`${where} en còn dấu tiếng Việt: ${en.slice(0, 40)}`);
    }
  }
  assert.ok(total > 1000, `chỉ quét được ${total} lời gọi tr(); biểu thức đọc có thể đã hỏng`);
  assert.deepEqual(problems, []);
});

test('i18n: cùng kiểm tra cho mảng ba phần tử [vi, en, zh] trong các cấu hình quản lý', () => {
  const s = readFileSync(join(ROOT, 'src/components/manage/configs.js'), 'utf8') + readFileSync(join(ROOT, 'src/components/manage/Tabs.jsx'), 'utf8');
  const re = new RegExp(`\\[\\s*${q}\\s*,\\s*${q}\\s*,\\s*${q}\\s*\\]`, 'g');
  let m;
  let n = 0;
  const problems = [];
  while ((m = re.exec(s))) {
    const [vi, en, zh] = [pick(m, 1), pick(m, 4), pick(m, 7)];
    if (letters(vi) < 3 || /^[a-z_]+$/.test(vi)) continue; // [k, k, k] hay ['title', 'body', ...] là danh sách tên trường, không phải câu chữ
    n += 1;
    if (!en.trim() || !zh.trim()) problems.push(`rỗng: ${vi}`);
    else if (!HAN.test(zh)) problems.push(`zh không có chữ Hán: ${vi}`);
    else if (VN_MARK.test(stripNames(en))) problems.push(`en còn dấu tiếng Việt: ${en}`);
  }
  assert.ok(n >= 40, `chỉ đọc được ${n} bộ ba`);
  assert.deepEqual(problems, []);
});

test('i18n: nhãn của khu nội dung và các tab quản lý có đủ vi/en/zh (menu đã nằm trong phép quét tr() ở trên)', () => {
  const need = (t, what) => ['vi', 'en', 'zh'].forEach((l) => assert.ok(String(t[l] || '').trim(), `${what} thiếu ${l}`));
  CONTENT_GROUPS.forEach((g) => need(g.label, `nhóm ${g.id}`));
  CONTENT_SECTIONS.forEach((s) => {
    need(s.label, `phần ${s.key}`);
    if (s.hint) need(s.hint, `gợi ý của ${s.key}`);
  });
  MANAGE_TABS.forEach((t) => assert.ok(t.label.length === 3 && t.label.every((x) => String(x).trim()), `tab ${t.id} thiếu nhãn`));
});

test('i18n: nội dung gốc của các phần chỉnh sửa được không thiếu bản dịch (trừ các ô chủ ý để trống)', () => {
  // Các ô này mặc định để trống theo thiết kế (ghi chú tùy chọn, email mới của CLB, mã nhúng...).
  const OPTIONAL = [/^home\.manual\.note$/, /^site\.contact\.note$/];
  const problems = [];
  CONTENT_SECTIONS.forEach((s) => {
    collectTriples(s.base, [s.key]).forEach((t) => {
      const path = t.path.join('.');
      if (OPTIONAL.some((r) => r.test(path))) return;
      if (!String(t.vi || '').trim()) return; // ô trống hoàn toàn là mẫu để điền
      if (!String(t.en || '').trim()) problems.push(`${path} thiếu en`);
      if (!String(t.zh || '').trim()) problems.push(`${path} thiếu zh`);
    });
  });
  assert.deepEqual(problems, []);
});
