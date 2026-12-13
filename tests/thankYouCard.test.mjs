import test from 'node:test';
import assert from 'node:assert/strict';
import { renderThankYou, shareOrDownloadBlob } from '../src/lib/thankYou.js';

/** Canvas giả: ghi lại mọi chữ được vẽ. */
function fakeCanvas(drawn) {
  const ctx = new Proxy(
    { measureText: (t) => ({ width: String(t).length * 18 }), createLinearGradient: () => ({ addColorStop() {} }), fillText: (t) => drawn.push(String(t)) },
    { get: (o, k) => (k in o ? o[k] : () => {}), set: () => true }
  );
  return { width: 0, height: 0, getContext: () => ctx, toBlob: (cb) => cb({ type: 'image/png', size: 1234 }) };
}

function withFakeDom(fn) {
  const drawn = [];
  const prevDoc = globalThis.document;
  const prevImage = globalThis.Image;
  globalThis.document = { createElement: () => fakeCanvas(drawn) };
  globalThis.Image = class {
    set src(_v) {
      setTimeout(() => this.onerror && this.onerror(), 0);
    }
  };
  return fn(drawn).finally(() => {
    globalThis.document = prevDoc;
    globalThis.Image = prevImage;
  });
}

test('thiệp cảm ơn: mặc định không in số tiền, vẫn có tên chiến dịch và số lượt', () =>
  withFakeDom(async (drawn) => {
    const blob = await renderThankYou({ name: 'An', amount: 1250000, count: 3, campaign: 'Solace', date: '2026-12-01', lang: 'vi' });
    assert.ok(blob);
    const all = drawn.join(' | ');
    assert.ok(!/1\.250\.000|1,250,000|1250000|₫/.test(all), all);
    assert.ok(/Solace/.test(all));
    assert.ok(/3 lượt/.test(all));
    assert.ok(/Cảm ơn bạn/.test(all));
  }));

test('thiệp cảm ơn: bật showAmount thì có số tiền', () =>
  withFakeDom(async (drawn) => {
    await renderThankYou({ name: 'An', amount: 1250000, count: 3, campaign: 'Solace', date: '2026-12-01', lang: 'vi', showAmount: true });
    assert.ok(/1\.250\.000/.test(drawn.join(' | ')));
  }));

test('thiệp cảm ơn: ba ngôn ngữ đều không lộ số tiền khi mặc định', () =>
  withFakeDom(async (drawn) => {
    for (const lang of ['vi', 'en', 'zh']) {
      drawn.length = 0;
      await renderThankYou({ name: 'An', amount: 987654, count: 1, campaign: '', date: '', lang });
      assert.ok(!/987\.654|987,654|987654/.test(drawn.join(' ')), lang);
    }
  }));

test('chia sẻ ảnh: dùng menu chia sẻ nếu có, không thì tải về, người dùng đóng menu thì không tải', async () => {
  const blob = { type: 'image/png', size: 10 };
  const prevNav = globalThis.navigator;
  const prevFile = globalThis.File;
  const prevDoc = globalThis.document;
  const prevUrl = globalThis.URL.createObjectURL;
  const prevRev = globalThis.URL.revokeObjectURL;
  const clicks = [];
  globalThis.File = class { constructor(parts, name, opts) { this.name = name; this.type = opts?.type; } };
  globalThis.URL.createObjectURL = () => 'blob:x';
  globalThis.URL.revokeObjectURL = () => {};
  globalThis.document = { createElement: () => ({ click() { clicks.push(this.download); }, remove() {} }), body: { appendChild() {} } };
  try {
    const shared = [];
    Object.defineProperty(globalThis, 'navigator', { configurable: true, value: { canShare: () => true, share: async (d) => shared.push(d.files[0].name) } });
    assert.equal(await shareOrDownloadBlob(blob, 'a.png', { title: 't' }), 'shared');
    assert.deepEqual(shared, ['a.png']);
    assert.equal(clicks.length, 0);

    Object.defineProperty(globalThis, 'navigator', { configurable: true, value: { canShare: () => false } });
    assert.equal(await shareOrDownloadBlob(blob, 'b.png'), 'downloaded');
    assert.deepEqual(clicks, ['b.png']);

    Object.defineProperty(globalThis, 'navigator', { configurable: true, value: { canShare: () => true, share: async () => { const e = new Error('x'); e.name = 'AbortError'; throw e; } } });
    assert.equal(await shareOrDownloadBlob(blob, 'c.png'), 'cancelled');
    assert.deepEqual(clicks, ['b.png']);
  } finally {
    Object.defineProperty(globalThis, 'navigator', { configurable: true, value: prevNav });
    globalThis.File = prevFile;
    globalThis.document = prevDoc;
    globalThis.URL.createObjectURL = prevUrl;
    globalThis.URL.revokeObjectURL = prevRev;
  }
});
