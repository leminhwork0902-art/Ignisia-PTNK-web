import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

import { turnstileAppearance, isTurnstileEnabled } from '../src/lib/turnstile';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const read = (p) => readFileSync(resolve(root, p), 'utf8');

test('turnstileAppearance: chỉ nhận always, execute; còn lại là interaction-only', () => {
  assert.equal(turnstileAppearance('always'), 'always');
  assert.equal(turnstileAppearance('execute'), 'execute');
  assert.equal(turnstileAppearance('interaction-only'), 'interaction-only');
  assert.equal(turnstileAppearance(undefined), 'interaction-only');
  assert.equal(turnstileAppearance(''), 'interaction-only');
  assert.equal(turnstileAppearance('hidden'), 'interaction-only');
  assert.equal(turnstileAppearance(null), 'interaction-only');
});

test('Chưa có VITE_TURNSTILE_SITE_KEY thì Turnstile tắt hẳn (web chạy như cũ)', () => {
  assert.equal(isTurnstileEnabled(), false);
});

test('Hộp thoại đăng nhập hiện ô xác minh, cổng mở web giữ dạng vô hình', () => {
  const slot = read('src/components/CaptchaSlot.jsx');
  assert.match(slot, /visible = true/, 'CaptchaSlot phải mặc định hiện ô xác minh');
  assert.match(slot, /visible \? 'always' : 'interaction-only'/);
  // Cổng mở web (BotGate) không được tự đổi sang dạng luôn hiện: đó là chủ ý để người thật vào nhanh.
  const gate = read('src/components/BotGate.jsx');
  assert.doesNotMatch(gate, /appearance/);
  // Hộp thoại đăng nhập dùng CaptchaSlot mặc định (không tắt visible).
  const auth = read('src/components/AuthModal.jsx');
  assert.match(auth, /<CaptchaSlot ref=\{captchaRef\} action="auth" host=\{captchaHost\} \/>/);
  // Ô xác minh được đặt ngay trên nút gửi của cả ba biểu mẫu (đăng nhập, đăng ký, quên mật khẩu).
  assert.equal((auth.match(/ref=\{setCaptchaHost\}/g) || []).length, 3);
});

test('Chữ mới của ô xác minh có đủ ba ngôn ngữ vi, en, zh', () => {
  const slot = read('src/components/CaptchaSlot.jsx');
  const calls = slot.match(/tr\(\s*'[^']*'\s*,\s*'[^']*'\s*,\s*'[^']*'\s*\)/g) || [];
  assert.ok(calls.length >= 4, `Cần ít nhất 4 lời gọi tr(vi, en, zh), thấy ${calls.length}`);
});
