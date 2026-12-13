import test from 'node:test';
import assert from 'node:assert/strict';
import { DEFAULT_SECONDS, MAX_SECONDS, MIN_SECONDS, buildSlides, pickCampaigns, slideSeconds, stepIndex } from '../src/lib/slideshowModel.js';

const open = (n, extra = {}) => ({ id: `o${n}`, code: `OPEN${n}`, title: `Chiến dịch mở ${n}`, summary: 'Tóm tắt', daysLeft: 10, goal: 1000000, raised: 250000, image: 'https://res.cloudinary.com/x/a.jpg', ...extra });
const done = (n) => ({ id: `d${n}`, code: `DONE${n}`, title: `Chiến dịch xong ${n}`, daysLeft: 0 });

test('slideSeconds: mặc định 9 giây, kẹp trong 5–30, chữ lạ về mặc định', () => {
  assert.equal(slideSeconds(''), DEFAULT_SECONDS);
  assert.equal(slideSeconds('?s=12'), 12);
  assert.equal(slideSeconds('?s=1'), MIN_SECONDS);
  assert.equal(slideSeconds('?s=999'), MAX_SECONDS);
  assert.equal(slideSeconds('?s=abc'), DEFAULT_SECONDS);
  assert.equal(slideSeconds('?s='), DEFAULT_SECONDS);
  assert.equal(slideSeconds('?s=7.6'), 8);
  assert.equal(slideSeconds(undefined), DEFAULT_SECONDS);
});

test('stepIndex: vòng lại ở hai đầu, danh sách rỗng không ném lỗi', () => {
  assert.equal(stepIndex(0, 5, 1), 1);
  assert.equal(stepIndex(4, 5, 1), 0);
  assert.equal(stepIndex(0, 5, -1), 4);
  assert.equal(stepIndex(2, 0, 1), 0);
  assert.equal(stepIndex(0, 1, -1), 0);
});

test('pickCampaigns: chiến dịch đang mở trước, bù bằng chiến dịch đã xong, tối đa 6, bỏ mục thiếu tên hoặc mã', () => {
  const list = [done(1), open(1), { id: 'x' }, open(2), done(2), { title: 'Không mã' }];
  const out = pickCampaigns(list);
  assert.deepEqual(out.map((c) => c.id), ['o1', 'o2', 'd1', 'd2']);
  const many = Array.from({ length: 10 }, (_, i) => open(i));
  assert.equal(pickCampaigns(many).length, 6);
  assert.deepEqual(pickCampaigns(null), []);
  assert.equal(pickCampaigns([open(1, { soldOut: true })])[0].id, 'o1');
});

test('buildSlides: mở đầu, từng chiến dịch (kèm QR và số liệu có nguồn), kết thúc bằng trang sao kê', () => {
  const s = buildSlides({ campaigns: [open(1), done(1), open(2, { goal: 0, raised: 0 })], origin: 'https://ignisia-ptnk.org', clubName: 'IGNISIA PTNK' });
  assert.deepEqual(s.map((x) => x.kind), ['intro', 'campaign', 'campaign', 'campaign', 'closing']);
  assert.equal(s[0].title, 'IGNISIA PTNK');
  assert.ok(s.every((x) => /^data:image\/svg\+xml/.test(x.qr)));
  assert.equal(s[1].shortUrl, 'ignisia-ptnk.org/chien-dich/open1');
  assert.equal(s[1].fund.mode, 'progress');
  assert.equal(s[1].fund.pct, 25);
  assert.equal(s[1].ended, false);
  const ended = s.find((x) => x.key === 'c-done1');
  assert.equal(ended.ended, true);
  const noFigure = s.find((x) => x.key === 'c-open2');
  assert.equal(noFigure.fund, null, 'chưa có số liệu có nguồn thì không vẽ thanh 0%');
  assert.equal(s[4].shortUrl, 'ignisia-ptnk.org/sao-ke');
  assert.equal(s.length, new Set(s.map((x) => x.key)).size, 'key không trùng');
});

test('buildSlides: không có chiến dịch nào vẫn có 2 slide hợp lệ; QR luôn dùng tên miền của CLB', () => {
  const s = buildSlides({ campaigns: [], origin: 'http://localhost:5173' });
  assert.deepEqual(s.map((x) => x.kind), ['intro', 'closing']);
  assert.ok(s.every((x) => x.shortUrl.startsWith('ignisia-ptnk-web.vercel.app')));
});
