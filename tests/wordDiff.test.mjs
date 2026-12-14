import test from 'node:test';
import assert from 'node:assert/strict';
import { MAX_CELLS, diffWords, sidePartsOf, tokenize, windowParts } from '../src/lib/wordDiff';

const side = (segments, which) => sidePartsOf(segments, which).map((p) => p.text).join('');

test('wordDiff: tách từ giữ nguyên chữ có dấu, dấu câu và từng chữ Hán', () => {
  assert.deepEqual(tokenize('Tụi mình, mở bán!'), ['Tụi', ' ', 'mình', ',', ' ', 'mở', ' ', 'bán', '!']);
  assert.deepEqual(tokenize('活动abc举行'), ['活', '动', 'abc', '举', '行']);
  assert.deepEqual(tokenize(null), []);
  assert.deepEqual(tokenize("don't"), ["don't"]);
});

test('wordDiff: giống hệt thì không có thay đổi', () => {
  const d = diffWords('Giống hệt nhau', 'Giống hệt nhau');
  assert.equal(d.changed, false);
  assert.deepEqual(d.segments, [{ type: 'same', text: 'Giống hệt nhau' }]);
});

test('wordDiff: đổi một từ chỉ tô đúng từ đó, phần còn lại giữ nguyên', () => {
  const d = diffWords('Mở bán vé từ ngày 5/12 tại cổng trường.', 'Mở bán vé từ ngày 8/12 tại sân trường nhé.');
  const del = d.segments.filter((s) => s.type === 'del').map((s) => s.text);
  const add = d.segments.filter((s) => s.type === 'add').map((s) => s.text);
  assert.deepEqual(del, ['5', 'cổng']);
  assert.deepEqual(add, ['8', 'sân', ' nhé']);
  assert.equal(d.changed, true);
});

test('wordDiff: chỉ thêm hoặc chỉ xóa', () => {
  assert.deepEqual(diffWords('', 'mới toanh').segments, [{ type: 'add', text: 'mới toanh' }]);
  assert.deepEqual(diffWords('xóa hết', '').segments, [{ type: 'del', text: 'xóa hết' }]);
  const d = diffWords('một hai ba', 'một ba');
  assert.deepEqual(d.segments.filter((s) => s.type === 'del').map((s) => s.text.trim()), ['hai']);
});

test('wordDiff: tiếng Trung so từng chữ', () => {
  const d = diffWords('活动将于周六举行', '活动将于周日举行');
  assert.deepEqual(d.segments, [
    { type: 'same', text: '活动将于周' },
    { type: 'del', text: '六' },
    { type: 'add', text: '日' },
    { type: 'same', text: '举行' },
  ]);
});

test('wordDiff: ghép lại luôn ra đúng bản cũ và bản mới (kiểm tra ngẫu nhiên 300 cặp)', () => {
  let seed = 12345;
  const rnd = () => {
    seed = (seed * 1664525 + 1013904223) % 4294967296;
    return seed / 4294967296;
  };
  const vocab = ['mình', 'bạn', 'vé', 'Early', 'Bird', '5/12', ',', '.', 'Hết', 'ngày', 'sân', 'cổng', '活', '动', '  ', '\n'];
  const make = () => Array.from({ length: Math.floor(rnd() * 14) }, () => vocab[Math.floor(rnd() * vocab.length)]).join(rnd() < 0.5 ? ' ' : '');
  for (let i = 0; i < 300; i += 1) {
    const a = make();
    const b = make();
    const d = diffWords(a, b);
    assert.equal(side(d.segments, 'before'), a, `before #${i}`);
    assert.equal(side(d.segments, 'after'), b, `after #${i}`);
    assert.equal(d.changed, a !== b, `changed #${i}`);
  }
});

test('wordDiff: văn bản rất dài dùng cách thô, không treo và vẫn ghép lại đúng', () => {
  const a = Array.from({ length: 1500 }, (_, i) => `từ${i}`).join(' ');
  const b = Array.from({ length: 1500 }, (_, i) => `chữ${i}`).join(' ');
  assert.ok(2999 * 2999 > MAX_CELLS);
  const t0 = Date.now();
  const d = diffWords(a, b);
  assert.ok(Date.now() - t0 < 500, 'phải nhanh');
  assert.equal(d.coarse, true);
  assert.equal(side(d.segments, 'before'), a);
  assert.equal(side(d.segments, 'after'), b);
});

test('wordDiff: cửa sổ cắt gọn vẫn thấy chỗ khác biệt đầu tiên dù nó nằm xa đầu đoạn', () => {
  const head = 'a'.repeat(500);
  const d = diffWords(`${head} cũ cuối`, `${head} mới cuối`);
  const before = sidePartsOf(d.segments, 'before');
  const w = windowParts(before, 220, 60);
  assert.equal(w.cutStart, true);
  assert.ok(w.parts.some((p) => p.mark && p.text === 'cũ'));
  assert.ok(w.parts.reduce((s, p) => s + p.text.length, 0) <= 220);
  const short = windowParts([{ text: 'ngắn', mark: false }], 220);
  assert.deepEqual([short.cutStart, short.cutEnd], [false, false]);
});
