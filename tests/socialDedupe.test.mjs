import test from 'node:test';
import assert from 'node:assert/strict';
import {
  contentFingerprint,
  dedupePosts,
  duplicatesExisting,
  isSyntheticUrl,
  looksSamePost,
} from '../src/lib/socialDedupe.js';
import { normalizeSourceUrl, socialPostKey } from '../src/lib/socialUtil.js';
import { normalizeSourceUrl as apiNormalize } from '../api/sync-social.js';

const TEXT = '🎄 Giáng sinh yêu thương cùng IGNISIA: chương trình tặng quà cho các em nhỏ vùng cao';
const real = (extra = {}) => ({
  id: 'r1',
  platform: 'facebook_post',
  url: 'https://facebook.com/ignisiaptnk/posts/pfbid0abc',
  content: TEXT,
  images: ['a', 'b', 'c'],
  postedAt: '2025-12-20T08:00:00Z',
  createdAt: '2026-12-04T01:00:00Z',
  ...extra,
});
const fake = (extra = {}) => ({
  id: 'f1',
  platform: 'facebook_post',
  url: 'https://www.facebook.com/ignisiaptnk#fb_1a2b3c',
  content: TEXT,
  images: ['a'],
  postedAt: '2026-01-15T08:00:00Z',
  createdAt: '2026-12-14T01:00:00Z',
  ...extra,
});

test('contentFingerprint: bỏ emoji, dấu câu, khoảng trắng, không phân biệt hoa thường', () => {
  assert.equal(contentFingerprint('Xin  CHÀO!!! 🎉 các bạn'), contentFingerprint('xin chào các bạn'));
  assert.equal(contentFingerprint(null), '');
  assert.ok(contentFingerprint(TEXT).length <= 45);
});

test('isSyntheticUrl: chỉ link giả #fb_<mã>', () => {
  assert.equal(isSyntheticUrl('https://www.facebook.com/ignisiaptnk#fb_1a2b3c'), true);
  assert.equal(isSyntheticUrl('https://facebook.com/ignisiaptnk/posts/pfbid0abc'), false);
  assert.equal(isSyntheticUrl(undefined), false);
});

test('dedupePosts: hai bản của một bài thì giữ bản link thật (nhiều ảnh), ẩn bản link giả', () => {
  const a = real();
  const b = fake();
  const { kept, dropped } = dedupePosts([b, a]);
  assert.deepEqual(kept, [a]);
  assert.equal(dropped.length, 1);
  assert.equal(dropped[0].post, b);
  assert.equal(dropped[0].keeper, a);
});

test('dedupePosts: giữ nguyên thứ tự của các bài còn lại và không sửa dữ liệu đầu vào', () => {
  const other = real({ id: 'x', url: 'https://facebook.com/ignisiaptnk/posts/pfbid0zzz', content: 'Một bài hoàn toàn khác về chiến dịch mùa hè xanh', postedAt: '2025-07-01T00:00:00Z' });
  const list = [other, fake(), real()];
  const copy = JSON.stringify(list);
  const { kept } = dedupePosts(list);
  assert.equal(kept.length, 2);
  assert.equal(kept[0], other);
  assert.equal(JSON.stringify(list), copy);
});

test('dedupePosts: không coi là trùng khi ngày cách nhau hơn 60 ngày, nội dung ngắn, hay chênh độ dài', () => {
  assert.equal(dedupePosts([real(), fake({ postedAt: '2026-03-30T00:00:00Z' })]).dropped.length, 0);
  assert.equal(dedupePosts([real({ content: 'Cảm ơn mọi người' }), fake({ content: 'Cảm ơn mọi người' })]).dropped.length, 0);
  assert.equal(dedupePosts([real(), fake({ content: TEXT + ' ' + 'thêm rất nhiều chữ nữa '.repeat(5) })]).dropped.length, 0);
});

test('dedupePosts: thiếu ngày đăng thì không dám kết luận trùng; TikTok và bài web không bao giờ bị lọc', () => {
  assert.equal(dedupePosts([real(), fake({ postedAt: null })]).dropped.length, 0);
  const t1 = { id: 't1', platform: 'tiktok', url: 'https://www.tiktok.com/@a/video/1', content: TEXT, postedAt: '2026-01-01T00:00:00Z' };
  const t2 = { ...t1, id: 't2', url: 'https://www.tiktok.com/@a/video/2' };
  const n1 = { id: 'n1', platform: 'native', url: '', content: TEXT, postedAt: '2026-01-01T00:00:00Z' };
  assert.equal(dedupePosts([t1, t2, n1, { ...n1, id: 'n2' }]).dropped.length, 0);
  assert.deepEqual(dedupePosts(null).kept, []);
});

test('dedupePosts: hai bản link giả thì giữ bản nhập sớm hơn; kết quả không phụ thuộc thứ tự đầu vào', () => {
  const f1 = fake({ id: 'f1', createdAt: '2026-12-10T00:00:00Z' });
  const f2 = fake({ id: 'f2', url: 'https://www.facebook.com/ignisiaptnk#fb_ffff00', createdAt: '2026-12-14T00:00:00Z' });
  assert.equal(dedupePosts([f2, f1]).kept[0], f1);
  assert.equal(dedupePosts([f1, f2]).kept[0], f1);
});

test('looksSamePost và duplicatesExisting: bài sắp nhập từ Graph trùng bài đã có dưới dạng link giả', () => {
  const stored = [{ platform: 'facebook_post', content: TEXT, posted_at: '2026-01-15T08:00:00Z', source_url: 'https://www.facebook.com/ignisiaptnk#fb_1a2b3c' }];
  const candidate = { platform: 'facebook_post', content: TEXT, postedAt: '2025-12-20T08:00:00Z', url: 'https://facebook.com/ignisiaptnk/posts/pfbid0new' };
  assert.equal(looksSamePost(candidate, stored[0]), true);
  assert.equal(duplicatesExisting(candidate, stored), true);
  assert.equal(duplicatesExisting({ ...candidate, content: 'Nội dung khác hẳn, nói về buổi workshop tháng sáu' }, stored), false);
  assert.equal(duplicatesExisting(candidate, []), false);
  assert.equal(duplicatesExisting(candidate, undefined), false);
});

test('normalizeSourceUrl: link giả #fb_<mã> giữ phần mã nên mỗi bài có khóa tim/bình luận riêng (lỗi cũ: tất cả chung một khóa)', () => {
  const a = 'https://www.facebook.com/ignisiaptnk#fb_1a2b3c';
  const b = 'https://www.facebook.com/ignisiaptnk#fb_ffff00';
  assert.equal(normalizeSourceUrl(a), 'https://facebook.com/ignisiaptnk#fb_1a2b3c');
  assert.notEqual(socialPostKey({ source_url: a }), socialPostKey({ source_url: b }));
  // Chữ hoa trong mã vẫn về chữ thường; mọi dạng # khác vẫn bị bỏ như trước
  assert.equal(normalizeSourceUrl('https://facebook.com/ignisiaptnk#FB_ABC123'), 'https://facebook.com/ignisiaptnk#fb_abc123');
  assert.equal(normalizeSourceUrl('https://facebook.com/ignisiaptnk/posts/pfbid0abc#comments'), 'https://facebook.com/ignisiaptnk/posts/pfbid0abc');
  assert.equal(apiNormalize(a), normalizeSourceUrl(a));
  assert.equal(apiNormalize('https://facebook.com/ignisiaptnk#FB_ABC123'), normalizeSourceUrl('https://facebook.com/ignisiaptnk#FB_ABC123'));
});

test('facebookVideoId: một video, hai kiểu link, cùng một mã', async () => {
  const { facebookVideoId } = await import('../src/lib/socialUtil.js');
  assert.equal(facebookVideoId('https://www.facebook.com/ignisiaptnk/videos/2847613575441374/'), '2847613575441374');
  assert.equal(facebookVideoId('https://www.facebook.com/reel/2847613575441374'), '2847613575441374');
  assert.equal(facebookVideoId('https://www.facebook.com/watch?v=2847613575441374'), '2847613575441374');
  assert.equal(facebookVideoId('https://www.facebook.com/ignisiaptnk/posts/pfbid02abc'), '');
  assert.equal(facebookVideoId(''), '');
  assert.equal(facebookVideoId('https://www.tiktok.com/@ignisia.ptnk_/video/7300000000000000000'), '');
});
