import test from 'node:test';
import assert from 'node:assert/strict';
import { buildPosterModel, posterUrl, posterWhen, posterWhere } from '../src/lib/posterModel.js';

const camp = {
  id: 'ws-springlebell-2026',
  code: 'SPRINGLEBELL26',
  title: 'Workshop Giáng sinh "Springlebell"',
  summary: 'Buổi workshop gây quỹ cho trẻ em có hoàn cảnh khó khăn, có trò chơi, quà tặng và các gian hàng thủ công do học sinh làm.',
  eventDate: '2026-12-20',
  eventTime: 'Ca 1 09:00–11:30 | Ca 2 14:00–16:30',
  eventAddress: 'Hội trường lầu 5, Trường Phổ thông Năng khiếu, 153 Nguyễn Chí Thanh',
  location: 'TP.HCM',
};

test('posterUrl: trỏ đúng trang chiến dịch, luôn dùng tên miền chính thức, đánh dấu nguồn poster', () => {
  assert.equal(posterUrl(camp, 'https://ignisia-ptnk.org'), 'https://ignisia-ptnk.org/chien-dich/springlebell26?utm_source=poster');
  assert.equal(posterUrl(camp, 'http://localhost:5173'), 'https://ignisia-ptnk-web.vercel.app/chien-dich/springlebell26?utm_source=poster');
  assert.equal(posterUrl({ title: 'x' }, ''), 'https://ignisia-ptnk-web.vercel.app/chien-dich?utm_source=poster');
});

test('posterWhen / posterWhere: ưu tiên giờ nhập tay, thêm ngày theo ngôn ngữ, địa chỉ cụ thể trước địa điểm chung', () => {
  assert.match(posterWhen(camp, 'vi'), /Ca 1 09:00.*20\/12\/2026/);
  assert.match(posterWhen(camp, 'en'), /20 Dec 2026/);
  assert.match(posterWhen(camp, 'zh'), /2026年12月20日/);
  assert.equal(posterWhen({ eventDate: '2026-12-20' }, 'vi'), '20/12/2026');
  assert.equal(posterWhen({ eventDate: 'không phải ngày' }, 'vi'), '');
  assert.equal(posterWhen({}, 'vi'), '');
  assert.ok(posterWhere(camp).startsWith('Hội trường lầu 5'));
  assert.equal(posterWhere({ location: 'TP.HCM' }), 'TP.HCM');
});

test('buildPosterModel: có mã QR dạng SVG, tiêu đề và tóm tắt được cắt gọn, không có số điện thoại hay số tiền', () => {
  const m = buildPosterModel(camp, { origin: 'https://ignisia-ptnk.org', lang: 'vi' });
  assert.match(m.qr, /^data:image\/svg\+xml/);
  assert.equal(m.shortUrl, 'ignisia-ptnk.org/chien-dich/springlebell26');
  assert.ok(m.summary.length <= 230);
  assert.equal(m.ended, false);
  const json = JSON.stringify({ ...m, qr: '' });
  assert.ok(!/\b0\d{9,10}\b/.test(json), 'không có số điện thoại');
  assert.ok(!/₫|VND|đồng/.test(json), 'áp phích không in số tiền');
  assert.equal(buildPosterModel(camp, { ended: true }).ended, true);
});

test('buildPosterModel: dữ liệu thiếu không làm hỏng, không bao giờ in "undefined"', () => {
  const m = buildPosterModel({}, {});
  assert.equal(m.title, '');
  assert.ok(!JSON.stringify(m).includes('undefined'));
  assert.match(m.qr, /^data:image\/svg\+xml/);
});
