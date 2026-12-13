import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const html = readFileSync(new URL('../docs/mau-ban-tin-thang.html', import.meta.url), 'utf8');

test('mẫu bản tin: có đường hủy (cả Brevo lẫn trang web), xem trên trình duyệt và chào theo tên có giá trị mặc định', () => {
  assert.ok(html.includes('{{ unsubscribe }}'));
  assert.ok(html.includes('{{ contact.HUY_LINK }}'));
  assert.ok(html.includes('{{ mirror }}'));
  assert.ok(html.includes('{{ contact.FIRSTNAME | default:"bạn" }}'));
});

test('mẫu bản tin: an toàn cho hộp thư (không script, không biểu mẫu, không iframe, không link http, không mã sự kiện)', () => {
  assert.ok(!/<script|<form|<iframe|<object|<embed|<link\b/i.test(html));
  assert.ok(!/\son[a-z]+\s*=/i.test(html));
  assert.ok(!/http:\/\//i.test(html));
  assert.ok(!/javascript:/i.test(html));
});

test('mẫu bản tin: bảng rộng 600, mọi ảnh có alt, có charset, dưới giới hạn cắt thư của Gmail (102 KB)', () => {
  assert.match(html, /<meta charset="utf-8">/);
  assert.match(html, /width="600"/);
  const imgs = html.match(/<img\b[^>]*>/gi) || [];
  assert.ok(imgs.length >= 1);
  imgs.forEach((t) => assert.match(t, /\balt="[^"]+"/));
  assert.ok(Buffer.byteLength(html, 'utf8') < 100 * 1024);
});

test('mẫu bản tin: không chứa số điện thoại, email cá nhân; chỗ cần điền đều ghi trong ngoặc vuông', () => {
  assert.ok(!/\b0\d{9,10}\b/.test(html));
  assert.ok(!/[\w.+-]+@[\w-]+\.[\w.]+/.test(html));
  assert.ok((html.match(/\[[^\]]+\]/g) || []).length >= 8);
});
