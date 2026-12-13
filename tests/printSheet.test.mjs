import test from 'node:test';
import assert from 'node:assert/strict';
import { clip, printOrigin, runSheetPrint, waitForImages, SHEET_CLASS, SHEET_ROOT_ID } from '../src/lib/printSheet.js';

test('printOrigin: tên miền của CLB giữ nguyên, còn lại về tên miền chính thức (QR in ra giấy không được trỏ vào bản xem trước)', () => {
  assert.equal(printOrigin('https://ignisia-ptnk.org'), 'https://ignisia-ptnk.org');
  assert.equal(printOrigin('https://www.ignisia-ptnk.org/'), 'https://www.ignisia-ptnk.org');
  assert.equal(printOrigin('https://ignisia-ptnk-web.vercel.app'), 'https://ignisia-ptnk-web.vercel.app');
  for (const bad of ['http://localhost:5173', 'https://ignisia-ptnk-web-git-dot-12-abc.vercel.app', 'http://ignisia-ptnk.org', 'javascript:alert(1)', '', null, undefined, 'https://evil.com/ignisia-ptnk.org']) {
    assert.equal(printOrigin(bad), 'https://ignisia-ptnk-web.vercel.app', String(bad));
  }
});

test('clip: cắt ở ranh giới từ, thêm … và không cắt chuỗi ngắn', () => {
  assert.equal(clip('Ngắn gọn', 20), 'Ngắn gọn');
  assert.equal(clip('  nhiều   khoảng   trắng  ', 40), 'nhiều khoảng trắng');
  const out = clip('Workshop Giáng sinh Springlebell tại hội trường lầu năm', 30);
  assert.ok(out.endsWith('…'));
  assert.ok(out.length <= 30);
  assert.ok(!/\s…$/.test(out));
  assert.equal(clip(null, 10), '');
  assert.equal(clip(12345, 10), '12345');
});

test('waitForImages: không có ảnh chưa tải thì xong ngay; có ảnh thì chờ load/error; quá hạn thì thôi chờ', async () => {
  assert.equal(await waitForImages(null), undefined);
  const done = { complete: true, addEventListener() { assert.fail('không được gắn sự kiện cho ảnh đã tải'); } };
  await waitForImages({ querySelectorAll: () => [done] });
  const handlers = [];
  const pending = { complete: false, addEventListener: (ev, fn) => handlers.push([ev, fn]) };
  const p = waitForImages({ querySelectorAll: () => [pending] }, 2000);
  assert.deepEqual(handlers.map((h) => h[0]).sort(), ['error', 'load']);
  handlers.find((h) => h[0] === 'load')[1]();
  await p;
  const stuck = { complete: false, addEventListener() {} };
  const t0 = Date.now();
  await waitForImages({ querySelectorAll: () => [stuck] }, 40);
  assert.ok(Date.now() - t0 >= 30 && Date.now() - t0 < 1000);
});

test('runSheetPrint: bật lớp in, gọi print, gỡ lớp khi afterprint; không có trình duyệt thì trả về ngay', async () => {
  const saved = { document: globalThis.document, window: globalThis.window };
  try {
    delete globalThis.document;
    delete globalThis.window;
    assert.equal(await runSheetPrint(), undefined);

    const classes = new Set();
    const listeners = {};
    globalThis.document = { documentElement: { classList: { add: (c) => classes.add(c), remove: (c) => classes.delete(c) } }, getElementById: (id) => (id === SHEET_ROOT_ID ? { querySelectorAll: () => [] } : null) };
    globalThis.window = {
      addEventListener: (ev, fn) => (listeners[ev] = fn),
      removeEventListener: (ev) => delete listeners[ev],
      print: () => {
        assert.ok(classes.has(SHEET_CLASS), 'lớp in phải bật TRƯỚC khi gọi print');
        setTimeout(() => listeners.afterprint && listeners.afterprint(), 5);
      },
    };
    await runSheetPrint({ delay: 1 });
    assert.equal(classes.size, 0, 'lớp in phải được gỡ sau khi in');
    assert.equal(listeners.afterprint, undefined);
  } finally {
    globalThis.document = saved.document;
    globalThis.window = saved.window;
    if (saved.document === undefined) delete globalThis.document;
    if (saved.window === undefined) delete globalThis.window;
  }
});
