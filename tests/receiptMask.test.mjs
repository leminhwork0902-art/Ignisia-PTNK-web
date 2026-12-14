import test from 'node:test';
import assert from 'node:assert/strict';
import { MAX_FILE_BYTES, MAX_SIDE, canUploadMasked, cleanExpenseExtras, coveredPercent, fitSize, maskPlan, normalizeRect, scaleRects, validateReceiptFile } from '../src/lib/receiptMask.js';

test('validateReceiptFile: chỉ ảnh JPG/PNG/WebP không quá 12 MB', () => {
  assert.equal(validateReceiptFile(null), 'no_file');
  assert.equal(validateReceiptFile({ type: 'application/pdf', size: 10 }), 'not_image');
  assert.equal(validateReceiptFile({ type: 'image/gif', size: 10 }), 'not_image');
  assert.equal(validateReceiptFile({ type: 'image/jpeg', size: MAX_FILE_BYTES + 1 }), 'too_large');
  assert.equal(validateReceiptFile({ type: 'IMAGE/PNG', size: 1000 }), '');
  assert.equal(validateReceiptFile({ type: 'image/webp', size: MAX_FILE_BYTES }), '');
});

test('fitSize: chỉ thu nhỏ, không phóng to, giữ tỉ lệ', () => {
  assert.deepEqual(fitSize(4000, 2000), { w: MAX_SIDE, h: 800, scale: 0.4 });
  assert.deepEqual(fitSize(800, 600), { w: 800, h: 600, scale: 1 });
  assert.equal(fitSize(0, 0).w, 1);
  assert.equal(fitSize('x', null).h, 1);
});

test('normalizeRect: kéo ngược vẫn đúng, cắt trong ảnh, bấm nhầm (quá nhỏ) thì bỏ', () => {
  const b = { w: 600, h: 400 };
  assert.deepEqual(normalizeRect({ x: 200, y: 150 }, { x: 100, y: 50 }, b), { x: 100, y: 50, w: 100, h: 100 });
  assert.deepEqual(normalizeRect({ x: -50, y: -50 }, { x: 700, y: 500 }, b), { x: 0, y: 0, w: 600, h: 400 });
  assert.equal(normalizeRect({ x: 10, y: 10 }, { x: 14, y: 300 }, b), null);
  assert.equal(normalizeRect({ x: 10, y: 10 }, { x: 10, y: 10 }, b), null);
  assert.equal(normalizeRect(null, { x: 1, y: 1 }, b), null);
  assert.deepEqual(normalizeRect({ x: 10, y: 10 }, { x: 12, y: 12 }, b, 1), { x: 10, y: 10, w: 2, h: 2 });
});

test('scaleRects: làm tròn RA NGOÀI nên ô đen luôn phủ kín vùng đã chọn, không tràn ra ngoài ảnh', () => {
  const from = { w: 620, h: 400 };
  const to = { w: 1600, h: 1032 };
  const r = { x: 101.3, y: 50.7, w: 100.2, h: 33.3 };
  const [o] = scaleRects([r], from, to);
  const sx = to.w / from.w;
  const sy = to.h / from.h;
  assert.ok(o.x <= r.x * sx && o.y <= r.y * sy);
  assert.ok(o.x + o.w >= (r.x + r.w) * sx && o.y + o.h >= (r.y + r.h) * sy);
  const [edge] = scaleRects([{ x: 500, y: 300, w: 120, h: 100 }], from, to);
  assert.ok(edge.x + edge.w <= to.w && edge.y + edge.h <= to.h);
  assert.deepEqual(scaleRects(null, from, to), []);
});

test('maskPlan: ảnh lớn thu về tối đa 1600 px, ô che đổi theo; ảnh nhỏ giữ nguyên kích thước', () => {
  const big = maskPlan({ natural: { w: 4000, h: 3000 }, display: { w: 620, h: 465 }, rects: [{ x: 0, y: 0, w: 620, h: 465 }] });
  assert.deepEqual(big.out, { w: 1600, h: 1200 });
  assert.deepEqual(big.rects, [{ x: 0, y: 0, w: 1600, h: 1200 }]);
  const small = maskPlan({ natural: { w: 500, h: 300 }, display: { w: 500, h: 300 }, rects: [{ x: 10, y: 20, w: 30, h: 40 }] });
  assert.deepEqual(small.out, { w: 500, h: 300 });
  assert.deepEqual(small.rects, [{ x: 10, y: 20, w: 30, h: 40 }]);
});

test('coveredPercent: không tính hai lần phần chồng nhau', () => {
  const size = { w: 200, h: 100 };
  assert.equal(coveredPercent([], size), 0);
  assert.equal(coveredPercent([{ x: 0, y: 0, w: 200, h: 100 }], size), 100);
  const one = coveredPercent([{ x: 0, y: 0, w: 100, h: 100 }], size);
  assert.equal(one, 50);
  assert.equal(coveredPercent([{ x: 0, y: 0, w: 100, h: 100 }, { x: 0, y: 0, w: 100, h: 100 }], size), 50);
});

test('canUploadMasked: phải có ảnh và người che xác nhận; đang tải lên thì khóa', () => {
  assert.deepEqual(canUploadMasked({ hasImage: false, confirmed: true }), { ok: false, reason: 'no_image' });
  assert.deepEqual(canUploadMasked({ hasImage: true, confirmed: false }), { ok: false, reason: 'not_confirmed' });
  assert.deepEqual(canUploadMasked({ hasImage: true, confirmed: true, busy: true }), { ok: false, reason: 'busy' });
  assert.deepEqual(canUploadMasked({ hasImage: true, confirmed: true }), { ok: true, reason: '' });
});

test('cleanExpenseExtras: giữ ngày có thật và ảnh https; bỏ ngày không có trên lịch, link http, link quá dài', () => {
  assert.deepEqual(cleanExpenseExtras({ date: '2026-12-13', receiptUrl: 'https://res.cloudinary.com/x/a.jpg' }), { date: '2026-12-13', receiptUrl: 'https://res.cloudinary.com/x/a.jpg' });
  assert.deepEqual(cleanExpenseExtras({ date: '2026-02-30', receiptUrl: 'http://x/a.jpg' }), {});
  assert.deepEqual(cleanExpenseExtras({ date: '13/12/2026' }), {});
  assert.deepEqual(cleanExpenseExtras({ receiptUrl: `https://x/${'a'.repeat(700)}` }), {});
  assert.deepEqual(cleanExpenseExtras(null), {});
  assert.deepEqual(cleanExpenseExtras({ date: ' 2026-12-13 ' }), { date: '2026-12-13' });
});
