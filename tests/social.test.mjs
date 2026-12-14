// Bảng tin mạng xã hội (đọc dữ liệu bookmarklet, link, ảnh, video), ô nhập tiền và form chiến dịch / workshop.
import test from 'node:test';
import assert from 'node:assert/strict';
import {
  BOOKMARKLET_CODE,
  MAX_COMMENTS_BYTES,
  MAX_IMPORT_COMMENTS,
  LONG_TEXT_CHARS,
  MAX_IMPORT_IMAGES,
  MAX_IMPORT_TEXT,
  MAX_IMPORT_TITLE,
  cleanComments,
  commentsCsvRows,
  commentsForStorage,
  describeImport,
  extractImageUrls,
  isTemporaryImageUrl,
  isVeryLongText,
  linkifySegments,
  parseAbsoluteTime,
  parseImportPayload,
  parseRelativeTime,
  resolvePostedAt,
  videoEmbedUrl,
} from '../src/lib/socialImport';
import { commentAgo } from '../src/lib/commentTime';
import { detectPlatform, newUuid, normalizeSourceUrl, socialPostKey, socialTabForPlatform } from '../src/lib/socialUtil';
import { rehostImages } from '../src/lib/socialUpload';
import { MAX_MONEY, formatMoneyInput, moneyHint, parseMoneyInput } from '../src/lib/moneyInput';
import { EMPTY_FORM, buildCampaignPayload, buildFormFromCampaign, validateCampaignForm } from '../src/lib/campaignForm';

/* ------------------------------------------------------------------ bookmarklet */
test('bookmarklet: đúng dạng dấu trang (một dòng, ASCII, không %, không //, không backtick) và đúng cú pháp JavaScript', () => {
  const code = BOOKMARKLET_CODE;
  assert.ok(code.startsWith('javascript:'));
  assert.ok(!code.includes('\n'), 'không xuống dòng');
  assert.ok(!code.includes('%'), 'ký tự % bị trình duyệt giải mã trong địa chỉ javascript:');
  assert.ok(!code.includes('//'), 'chú thích // sẽ cắt cụt mã khi nằm trên một dòng');
  assert.ok(!code.includes('`'), 'không dùng template literal');
  assert.ok(/^[\x20-\x7e]+$/.test(code), 'chỉ ký tự ASCII in được, tránh lỗi mã hóa khi dán');
  assert.doesNotThrow(() => new Function(code.slice('javascript:'.length)), 'mã phải biên dịch được');
  assert.ok(code.length < 9000, `mã dài ${code.length} ký tự, dấu trang một số trình duyệt giới hạn ~ 2000-8000`);
  assert.ok(code.includes(`slice(0,${MAX_IMPORT_IMAGES})`));
});

test('bookmarklet: có đủ các phần lấy chữ bài, ảnh, bình luận và không đọc nhầm bình luận thành chữ bài', () => {
  const code = BOOKMARKLET_CODE;
  assert.ok(code.includes('comment_id='), 'nhận ra bình luận qua link có comment_id');
  assert.ok(code.includes('comments:'), 'dữ liệu trả về có mục bình luận');
  assert.ok(code.includes(`slice(0,${MAX_IMPORT_COMMENTS})`), 'giới hạn số bình luận');
  assert.ok(code.includes('inCm('), 'chữ và ảnh nằm trong bình luận bị loại khỏi nội dung bài');
  assert.ok(code.includes('fbcdn'), 'lấy ảnh đại diện người bình luận (chỉ ảnh từ CDN của Facebook)');
  assert.ok(code.includes('a:av'), 'mỗi bình luận trả về thêm link ảnh đại diện');
  assert.ok(code.includes('created_time') && code.includes('creation_time'), 'đọc giờ Unix Facebook nhúng trong trang (bình luận và bài)');
  assert.ok(code.includes('pt:ptx()') && code.includes('pe:pts()'), 'trả về chữ thời gian trên bài và giờ Unix của bài');
  assert.ok(!code.includes('[role="dialog"] [role="article"]'), 'không lấy khung bài là khung article đầu tiên (có thể là một bình luận)');
});

test('cleanComments: nhận n/x/t hoặc name/text/time, bỏ mục rỗng, gộp xuống dòng trong tên, cắt độ dài và số lượng', () => {
  const NOW = Date.parse('2026-12-07T05:00:00Z');
  const r = cleanComments([
    { n: 'Sally\nNguyen', x: 'tụi em cảm ơn', t: '1y' },
    { name: 'An', text: 'Hay\nhay', time: '2 năm' },
    { n: '', x: '', t: '1y' },
    null,
    'lạ',
    [1, 2],
    { n: 'N'.repeat(500), x: 'X'.repeat(5000), t: 'T'.repeat(200) },
  ], NOW);
  assert.equal(r.length, 3);
  assert.deepEqual(r[0], { name: 'Sally Nguyen', text: 'tụi em cảm ơn', time: '1y', avatar: '', at: new Date(NOW - 365 * 86400000).toISOString() });
  assert.deepEqual(r[1], { name: 'An', text: 'Hay\nhay', time: '2 năm', avatar: '', at: new Date(NOW - 2 * 365 * 86400000).toISOString() });
  assert.equal(r[2].name.length, 120);
  assert.equal(r[2].text.length, 2000);
  assert.equal(r[2].time.length, 40);
  assert.equal(r[2].at, '', 'chữ thời gian không hiểu được thì để trống, không đoán bừa');
  assert.deepEqual(cleanComments(undefined), []);
  assert.deepEqual(cleanComments('x'), []);
  const many = cleanComments(Array.from({ length: MAX_IMPORT_COMMENTS + 50 }, (_, i) => ({ n: `u${i}`, x: 'a', t: '1y' })));
  assert.equal(many.length, MAX_IMPORT_COMMENTS);
});

test('parseImportPayload: có bình luận thì giữ lại; chỉ có bình luận cũng là dữ liệu hợp lệ; chữ thường không có bình luận', () => {
  const raw = JSON.stringify({ v: 3, url: 'https://www.facebook.com/ignisiaptnk/posts/pfbid1', content: 'Bài', images: [], comments: [{ n: 'A', x: 'ok', t: '1y', a: 'https://scontent.fbcdn.net/a.jpg?oh=1&oe=2' }] });
  const r = parseImportPayload(raw);
  assert.equal(r.kind, 'json');
  assert.equal(r.comments.length, 1);
  assert.equal(r.comments[0].name, 'A');
  assert.equal(r.comments[0].text, 'ok');
  assert.equal(r.comments[0].avatar, 'https://scontent.fbcdn.net/a.jpg?oh=1&oe=2');
  assert.ok(r.comments[0].at, 'có thời điểm ước lượng từ "1y"');
  const only = parseImportPayload(JSON.stringify({ comments: [{ n: 'B', x: 'hi' }] }));
  assert.equal(only.kind, 'json');
  assert.equal(only.comments.length, 1);
  assert.deepEqual(parseImportPayload('Chữ thường').comments, []);
  assert.deepEqual(parseImportPayload(JSON.stringify({ content: 'x' })).comments, []);
});

test('describeImport: đếm bình luận; chỉ có bình luận thì không coi là rỗng', () => {
  assert.equal(describeImport({ content: 'abc', images: ['https://a/b.jpg'], comments: [{}, {}] }).comments, 2);
  assert.equal(describeImport({ content: '', images: [], comments: [{ name: 'A', text: 'x' }] }).key, 'no_text');
  assert.equal(describeImport({ content: '', images: [], comments: [] }).key, 'none');
  assert.equal(describeImport({ content: 'a', images: ['https://a/b.jpg'] }).comments, 0);
});

test('cleanComments: ảnh đại diện chỉ nhận https, bỏ link quá dài / lạ; không có link nào dẫn sang trang Facebook của người bình luận', () => {
  const r = cleanComments([
    { n: 'A', x: 'a', a: 'https://scontent.fbcdn.net/v/a.jpg?oh=1&oe=2' },
    { n: 'B', x: 'b', a: 'http://insecure.example/b.jpg' },
    { n: 'C', x: 'c', a: 'javascript:alert(1)' },
    { n: 'D', x: 'd', a: `https://scontent.fbcdn.net/${'x'.repeat(1100)}.jpg` },
    { n: 'E', x: 'e', avatar: 'https://res.cloudinary.com/demo/image/upload/e.jpg' },
    { n: 'F', x: 'f', a: 12345 },
  ]);
  assert.deepEqual(r.map((c) => c.avatar), ['https://scontent.fbcdn.net/v/a.jpg?oh=1&oe=2', '', '', '', 'https://res.cloudinary.com/demo/image/upload/e.jpg', '']);
  r.forEach((c) => assert.deepEqual(Object.keys(c).sort(), ['at', 'avatar', 'name', 'text', 'time']));
});

test('cleanComments: có sẵn "at" thì giữ nguyên (đọc lại từ cơ sở dữ liệu), "at" sai / vô lý thì tính lại từ chữ thời gian', () => {
  const NOW = Date.parse('2026-12-07T05:00:00Z');
  const r = cleanComments([
    { name: 'A', text: 'x', time: '3d', at: '2026-01-02T03:04:05.000Z' },
    { name: 'B', text: 'x', time: '3d', at: 'không phải ngày' },
    { name: 'C', text: 'x', time: '', at: '1999-01-01T00:00:00Z' },
    { name: 'D', text: 'x', time: '', at: '2030-01-01T00:00:00Z' },
  ], NOW);
  assert.equal(r[0].at, '2026-01-02T03:04:05.000Z');
  assert.equal(r[1].at, new Date(NOW - 3 * 86400000).toISOString());
  assert.equal(r[2].at, '');
  assert.equal(r[3].at, '');
});

test('cleanComments: tổng dung lượng bị chặn ở MAX_COMMENTS_BYTES (giữ các bình luận đầu, không cắt cụt giữa chừng)', () => {
  const list = Array.from({ length: 400 }, (_, i) => ({ n: `Người ${i}`, x: 'ê'.repeat(1900), t: '1y' }));
  const r = cleanComments(list);
  assert.ok(r.length > 10 && r.length < 400, `giữ ${r.length}`);
  assert.ok(new TextEncoder().encode(JSON.stringify(r)).length <= MAX_COMMENTS_BYTES);
  assert.equal(r[0].name, 'Người 0');
  assert.equal(r[r.length - 1].name, `Người ${r.length - 1}`);
});

test('commentsForStorage: bỏ khóa rỗng cho gọn và cleanComments đọc lại được đúng nội dung', () => {
  const NOW = Date.parse('2026-12-07T05:00:00Z');
  const src = [
    { n: 'An', x: 'Hay quá', t: '2w', a: 'https://scontent.fbcdn.net/a.jpg?oh=1&oe=2' },
    { n: 'Bình', x: 'Cảm ơn', t: '' },
  ];
  const stored = commentsForStorage(src, NOW);
  assert.deepEqual(Object.keys(stored[1]).sort(), ['name', 'text'], 'không có thời gian / avatar thì không ghi khóa');
  assert.deepEqual(Object.keys(stored[0]).sort(), ['at', 'avatar', 'name', 'text', 'time']);
  assert.equal(stored[0].at, new Date(NOW - 14 * 86400000).toISOString());
  const again = cleanComments(JSON.parse(JSON.stringify(stored)), NOW + 9 * 86400000);
  assert.deepEqual(again.map((c) => [c.name, c.text, c.time, c.avatar, c.at]), [
    ['An', 'Hay quá', '2w', 'https://scontent.fbcdn.net/a.jpg?oh=1&oe=2', stored[0].at],
    ['Bình', 'Cảm ơn', '', '', ''],
  ], 'đọc lại sau vài ngày vẫn giữ đúng thời điểm đã lưu, không tính lại từ chữ "2w"');
  assert.deepEqual(commentsForStorage(null), []);
});

test('parseRelativeTime: hiểu thời gian kiểu Facebook bằng tiếng Anh / Việt / Trung và ngày tháng đầy đủ', () => {
  const NOW = Date.parse('2026-12-07T05:00:00Z');
  const ago = (ms) => new Date(NOW - ms).toISOString();
  const M = 60000, H = 3600000, D = 86400000;
  const cases = [
    ['1y', 365 * D], ['2w', 14 * D], ['3d', 3 * D], ['5h', 5 * H], ['10m', 10 * M],
    ['a year ago', 365 * D], ['2 years ago', 730 * D], ['an hour ago', H], ['3 days ago', 3 * D], ['2 hrs', 2 * H], ['5 mins', 5 * M], ['2 mo', 60 * D],
    ['1 năm', 365 * D], ['2 tuần', 14 * D], ['3 ngày', 3 * D], ['5 giờ', 5 * H], ['10 phút', 10 * M], ['5 giờ trước', 5 * H], ['2 tháng', 60 * D],
    ['1年', 365 * D], ['2周', 14 * D], ['3天前', 3 * D], ['5小时', 5 * H], ['10分钟', 10 * M], ['2个月前', 60 * D],
    ['Just now', 0], ['Vừa xong', 0], ['刚刚', 0], ['Yesterday at 10:15 PM', D], ['Hôm qua lúc 10:15', D], ['昨天', D],
  ];
  cases.forEach(([text, ms]) => assert.equal(parseRelativeTime(text, NOW), ago(ms), text));
  assert.equal(new Date(parseRelativeTime('December 3, 2025', NOW)).getFullYear(), 2025);
  assert.equal(new Date(parseRelativeTime('3 tháng 12, 2025', NOW)).getMonth(), 11);
  assert.equal(new Date(parseRelativeTime('2025年12月3日', NOW)).getDate(), 3);
  const noYear = new Date(parseRelativeTime('Dec 3', NOW));
  assert.equal(noYear.getFullYear(), 2026, 'không ghi năm: lấy năm hiện tại');
  assert.equal(new Date(parseRelativeTime('Dec 30', NOW)).getFullYear(), 2025, 'ngày nằm ở tương lai thì lùi về năm trước');
  ['', 'abc', 'xyz ago', '12345 days', 'x'.repeat(200), null, undefined, '1999'].forEach((v) => assert.equal(parseRelativeTime(v, NOW), '', String(v)));
});

test('commentAgo: nhãn thời gian bình luận theo ngôn ngữ, không hiện ngày cụ thể; không có "at" thì dùng chữ gốc', () => {
  const NOW = Date.parse('2026-12-07T05:00:00Z');
  const tr = (vi, en, zh) => ({ vi, en, zh });
  const at = (ms) => new Date(NOW - ms).toISOString();
  const M = 60000, H = 3600000, D = 86400000;
  const cases = [
    [10000, 'vừa xong', 'just now', '刚刚'],
    [5 * M, '5 phút trước', '5m ago', '5 分钟前'],
    [3 * H, '3 giờ trước', '3h ago', '3 小时前'],
    [3 * D, '3 ngày trước', '3d ago', '3 天前'],
    [14 * D, '2 tuần trước', '2w ago', '2 周前'],
    [60 * D, '2 tháng trước', '2mo ago', '2 个月前'],
    [365 * D, '1 năm trước', '1y ago', '1 年前'],
    [800 * D, '2 năm trước', '2y ago', '2 年前'],
  ];
  cases.forEach(([ms, vi, en, zh]) => {
    const r = commentAgo({ at: at(ms) }, tr, NOW);
    assert.deepEqual(r, { vi, en, zh }, `${ms / D} ngày`);
  });
  assert.equal(commentAgo({ at: new Date(NOW + 5 * D).toISOString() }, (vi) => vi, NOW), 'vừa xong', 'giờ máy lệch: không hiện số âm');
  assert.equal(commentAgo({ time: '1y' }, (vi) => vi, NOW), '1y');
  assert.equal(commentAgo({ at: 'hỏng', time: '2 năm' }, (vi) => vi, NOW), '2 năm');
  assert.equal(commentAgo({}, (vi) => vi, NOW), '');
  assert.equal(commentAgo(null, (vi) => vi, NOW), '');
});

test('parseAbsoluteTime: chỉ nhận ngày tháng đầy đủ, không đoán kiểu "cách đây"; chỉ có ngày thì lấy giữa trưa', () => {
  const NOW = Date.parse('2026-12-07T05:00:00Z');
  const d = (v) => new Date(parseAbsoluteTime(v, NOW));
  assert.equal(d('23 December 2024').getFullYear(), 2024);
  assert.equal(d('23 December 2024').getHours(), 12, 'chỉ có ngày: 12:00 giờ máy');
  assert.equal(d('23 December 2024').getDate(), 23);
  const withClock = d('December 23, 2024 at 8:30 PM');
  assert.deepEqual([withClock.getDate(), withClock.getHours(), withClock.getMinutes()], [23, 20, 30], 'có giờ thì giữ giờ');
  assert.equal(d('23 tháng 12, 2024').getDate(), 23);
  assert.equal(d('2024年12月23日').getMonth(), 11);
  ['1y', '3 days ago', 'Yesterday', 'Just now', '', 'abc', '12345 days', '35 comments', '3 shares'].forEach((v) => assert.equal(parseAbsoluteTime(v, NOW), '', v));
});

test('resolvePostedAt: đối chiếu chữ trên bài với giờ Unix Facebook nhúng; không chắc thì để trống', () => {
  const NOW = Date.parse('2026-12-07T05:00:00Z');
  const EP = 1734960611; // 2024-12-23T13:30:11Z
  const iso = (sec) => new Date(sec * 1000).toISOString();
  // chữ là ngày đầy đủ + giờ Unix khớp: lấy giờ chính xác
  assert.equal(resolvePostedAt({ texts: ['23 December 2024'], epochs: [[EP, 3]] }, NOW), iso(EP));
  // giờ Unix của bài khác (lệch nhiều ngày) bị bỏ qua, dùng ngày hiển thị
  const other = resolvePostedAt({ texts: ['23 December 2024'], epochs: [[EP + 40 * 86400, 5], [EP, 1]] }, NOW);
  assert.equal(other, iso(EP), 'chọn giờ Unix khớp ngày, không chọn cái nhiều lần nhất nhưng sai ngày');
  const textOnly = new Date(resolvePostedAt({ texts: ['23 December 2024'], epochs: [] }, NOW));
  assert.equal(textOnly.getDate(), 23);
  const wrong = new Date(resolvePostedAt({ texts: ['23 December 2024'], epochs: [[EP + 90 * 86400, 9]] }, NOW));
  assert.equal(wrong.getDate(), 23, 'giờ Unix lệch quá xa thì không nhận');
  assert.equal(wrong.getFullYear(), 2024);
  // chữ kiểu "1y": chỉ nhận giờ Unix nằm trong khoảng tuổi tương ứng
  assert.equal(resolvePostedAt({ texts: ['1y'], epochs: [[EP, 3]] }, NOW), iso(EP));
  assert.equal(resolvePostedAt({ texts: ['3d'], epochs: [[EP, 3]] }, NOW), '', '"3d" mà giờ Unix cách 2 năm: không khớp, để trống');
  assert.equal(resolvePostedAt({ texts: ['1y'], epochs: [] }, NOW), '', '"1y" không có giờ Unix: không đoán');
  assert.equal(resolvePostedAt({ texts: ['3d'], epochs: [[Math.floor(NOW / 1000) - 3.5 * 86400, 1]] }, NOW), iso(Math.floor(NOW / 1000) - 3.5 * 86400));
  // đoạn chữ không phải thời gian ("35 comments") đi trước bị bỏ qua
  assert.equal(resolvePostedAt({ texts: ['35 comments', '23 December 2024'], epochs: [[EP, 3]] }, NOW), iso(EP));
  // không có chữ dùng được: chỉ nhận khi chỉ có một giờ, hoặc một giờ trội hẳn
  assert.equal(resolvePostedAt({ texts: [], epochs: [[EP, 1]] }, NOW), iso(EP));
  assert.equal(resolvePostedAt({ texts: ['35 comments'], epochs: [[EP, 3], [EP - 86400, 1]] }, NOW), iso(EP));
  assert.equal(resolvePostedAt({ texts: [], epochs: [[EP, 2], [EP - 86400, 2]] }, NOW), '', 'hai giờ ngang nhau: không chắc');
  assert.equal(resolvePostedAt({ texts: [], epochs: [[EP, 1], [EP - 86400, 1]] }, NOW), '');
  // giờ vô lý bị loại (trước 2004 hoặc ở tương lai)
  assert.equal(resolvePostedAt({ texts: [], epochs: [[1000000000, 5]] }, NOW), '');
  assert.equal(resolvePostedAt({ texts: [], epochs: [[Math.floor(NOW / 1000) + 30 * 86400, 5]] }, NOW), '');
  assert.equal(resolvePostedAt({}, NOW), '');
  assert.equal(resolvePostedAt(null, NOW), '');
  assert.equal(resolvePostedAt({ texts: 'x'.repeat(500), epochs: 'hỏng' }, NOW), '');
});

test('cleanComments: giờ Unix chính xác "e" được ưu tiên hơn "at" đã lưu và hơn chữ "1y"', () => {
  const NOW = Date.parse('2026-12-07T05:00:00Z');
  const r = cleanComments([
    { n: 'A', x: 'x', t: '1y', e: 1734961350 },
    { n: 'B', x: 'x', t: '1y', e: 0 },
    { n: 'C', x: 'x', t: '1y', e: 12 },
    { n: 'D', x: 'x', t: '1y', e: 'hỏng' },
    { n: 'E', x: 'x', t: '', at: '2026-01-02T03:04:05.000Z', e: 1734961350 },
  ], NOW);
  assert.equal(r[0].at, '2024-12-23T13:42:30.000Z');
  assert.equal(r[1].at, new Date(NOW - 365 * 86400000).toISOString(), 'không có giờ Unix: ước lượng từ chữ');
  assert.equal(r[2].at, new Date(NOW - 365 * 86400000).toISOString(), 'giờ Unix vô lý bị bỏ');
  assert.equal(r[3].at, new Date(NOW - 365 * 86400000).toISOString());
  assert.equal(r[4].at, '2024-12-23T13:42:30.000Z');
});

test('parseImportPayload: ngày đăng lấy từ chữ trên bài + giờ Unix; postedAt có sẵn thì ưu tiên; thiếu thì để trống', () => {
  const base = { v: 3, url: 'https://www.facebook.com/ignisiaptnk/posts/pfbid1', content: 'Bài', images: [], comments: [] };
  const a = parseImportPayload(JSON.stringify({ ...base, pt: ['23 December 2024'], pe: [[1734960611, 3]] }));
  assert.equal(a.postedAt, '2024-12-23T13:30:11.000Z');
  const b = parseImportPayload(JSON.stringify({ ...base, postedAt: '2026-12-05T10:00:00Z', pt: ['23 December 2024'], pe: [[1734960611, 3]] }));
  assert.equal(b.postedAt, '2026-12-05T10:00:00Z');
  assert.equal(parseImportPayload(JSON.stringify(base)).postedAt, '');
  assert.equal(parseImportPayload(JSON.stringify({ ...base, pt: ['1y'], pe: [] })).postedAt, '');
  assert.equal(parseImportPayload(JSON.stringify({ ...base, pt: 'rác', pe: 'rác' })).postedAt, '');
  assert.equal(parseImportPayload('Chữ thường').postedAt, '');
});

test('commentsCsvRows: STT, người bình luận, thời gian, nội dung', () => {
  assert.deepEqual(commentsCsvRows([{ name: 'A', text: 'x', time: '1y' }, { name: 'B', text: 'y' }]), [[1, 'A', '1y', 'x'], [2, 'B', '', 'y']]);
  assert.deepEqual(commentsCsvRows(null), []);
});

/* ------------------------------------------------------------------ đọc dữ liệu bookmarklet */
test('parseImportPayload: JSON hợp lệ giữ link đầy đủ, cắt độ dài, bỏ ảnh http / trùng / quá 20', () => {
  const many = Array.from({ length: MAX_IMPORT_IMAGES + 10 }, (_, i) => `https://scontent.xx.fbcdn.net/v/t39/${i}.jpg?oh=a&oe=b`);
  const raw = JSON.stringify({
    v: 2,
    url: 'https://www.facebook.com/permalink.php?story_fbid=10&id=20',
    title: 'T'.repeat(300),
    content: 'N'.repeat(9000),
    images: ['http://insecure.example/a.jpg', 'javascript:alert(1)', many[0], many[0], ...many],
    postedAt: '2026-12-05T10:00:00Z',
  });
  const r = parseImportPayload(`  \n${raw}\n `);
  assert.equal(r.ok, true);
  assert.equal(r.kind, 'json');
  assert.equal(r.url, 'https://www.facebook.com/permalink.php?story_fbid=10&id=20', 'giữ nguyên ?story_fbid=...&id=...');
  assert.equal(r.title.length, MAX_IMPORT_TITLE);
  assert.equal(r.content.length, MAX_IMPORT_TEXT);
  assert.equal(r.images.length, MAX_IMPORT_IMAGES);
  assert.ok(r.images.every((u) => u.startsWith('https://')));
  assert.equal(new Set(r.images).size, r.images.length, 'không trùng');
  assert.equal(r.postedAt, '2026-12-05T10:00:00Z');
});

test('parseImportPayload: dữ liệu bị cắt dở / không phải JSON / chữ thường', () => {
  assert.deepEqual(parseImportPayload(''), { ok: false, error: 'empty' });
  assert.deepEqual(parseImportPayload('   \n '), { ok: false, error: 'empty' });
  assert.equal(parseImportPayload('{"url":"https://facebook.com/x"').error, 'bad_json');
  assert.equal(parseImportPayload('{hỏng').error, 'bad_json');
  assert.equal(parseImportPayload('[1,2,3]').error, 'bad_json');
  assert.equal(parseImportPayload('{"a":1} thêm chữ lạ phía sau').error, 'bad_json');
  const embedded = parseImportPayload('Dữ liệu của bạn: {"v":2,"content":"Nội dung","images":["https://a.example/1.jpg"]} (hết)');
  assert.equal(embedded.kind, 'json', 'JSON lẫn trong chữ thừa vẫn đọc được');
  assert.equal(embedded.content, 'Nội dung');
  assert.deepEqual(embedded.images, ['https://a.example/1.jpg']);
  assert.equal(parseImportPayload('Mẫu {x} không phải dữ liệu').kind, 'text', 'ngoặc nhọn trong chữ thường vẫn là chữ');
  const t = parseImportPayload('Xin chào\r\n\r\n\r\n\r\nCác bạn  ');
  assert.equal(t.ok, true);
  assert.equal(t.kind, 'text');
  assert.equal(t.content, 'Xin chào\n\nCác bạn', 'gộp dòng trống, đổi CRLF');
  assert.deepEqual(t.images, []);
  assert.equal(t.url, '');
});

test('parseImportPayload: trường thiếu hoặc sai kiểu không gây lỗi', () => {
  const r = parseImportPayload('{"url":123,"content":null,"images":"x","postedAt":"không phải ngày"}');
  assert.equal(r.ok, true);
  assert.equal(r.url, '');
  assert.equal(r.content, '');
  assert.deepEqual(r.images, []);
  assert.equal(r.postedAt, '');
});

test('describeImport: báo đúng còn thiếu chữ hay ảnh', () => {
  assert.equal(describeImport({ content: '', images: [] }).key, 'none');
  assert.equal(describeImport({ content: 'a', images: [] }).key, 'no_images');
  assert.equal(describeImport({ content: '', images: ['https://a/b.jpg'] }).key, 'no_text');
  const full = describeImport({ content: 'abc', images: ['https://a/b.jpg', 'https://a/c.jpg'] });
  assert.equal(full.key, 'full');
  assert.equal(full.chars, 3);
  assert.equal(full.images, 2);
});

test('extractImageUrls: lấy link https từ chữ dán, bỏ dấu câu cuối, bỏ link trùng và link http', () => {
  const out = extractImageUrls('https://a.example/1.jpg, rồi (https://a.example/2.png)\nhttp://khong.an.toan/3.jpg\nhttps://a.example/1.jpg');
  assert.deepEqual(out, ['https://a.example/1.jpg', 'https://a.example/2.png']);
  assert.deepEqual(extractImageUrls(''), []);
  assert.deepEqual(extractImageUrls(null), []);
});

test('isTemporaryImageUrl: link Facebook / TikTok sẽ hết hạn thì cần lưu lại, Cloudinary thì không', () => {
  assert.equal(isTemporaryImageUrl('https://scontent.fsgn2-4.fna.fbcdn.net/v/t39/a.jpg?oh=1&oe=2'), true);
  assert.equal(isTemporaryImageUrl('https://external-sin6-1.xx.fbcdn.net/x.jpg'), true);
  assert.equal(isTemporaryImageUrl('https://p16-sign-va.tiktokcdn.com/x.jpeg'), true);
  assert.equal(isTemporaryImageUrl('https://example.com/a.jpg?oe=1&oh=2'), true, 'có chữ ký hết hạn oe + oh');
  assert.equal(isTemporaryImageUrl('https://example.com/a.jpg'), false);
  assert.equal(isTemporaryImageUrl('https://res.cloudinary.com/demo/image/upload/a.jpg'), false);
  assert.equal(isTemporaryImageUrl('http://scontent.fbcdn.net/a.jpg'), false, 'http không dùng được (CSP chỉ cho https)');
  assert.equal(isTemporaryImageUrl(''), false);
});

/* ------------------------------------------------------------------ chữ trong bài */
test('linkifySegments: nối lại đúng chữ gốc, link bấm được, bỏ dấu câu cuối, hashtag tiếng Việt', () => {
  const text = 'Xem tại https://example.com/a?b=1, nhé (http://x.vn/p). #GópLửa #Ignisia2027\nDòng hai';
  const segs = linkifySegments(text);
  assert.equal(segs.map((s) => s.value).join(''), text, 'không mất, không thừa ký tự');
  const links = segs.filter((s) => s.type === 'link');
  assert.deepEqual(links.map((l) => l.value), ['https://example.com/a?b=1', 'http://x.vn/p']);
  assert.deepEqual(links.map((l) => l.href), ['https://example.com/a?b=1', 'http://x.vn/p']);
  assert.deepEqual(segs.filter((s) => s.type === 'tag').map((s) => s.value), ['#GópLửa', '#Ignisia2027']);
  assert.deepEqual(linkifySegments(''), []);
  assert.deepEqual(linkifySegments(null), []);
});

test('linkifySegments: chữ javascript: / data: không bao giờ thành link', () => {
  const segs = linkifySegments('javascript:alert(1) data:text/html,x <a href="javascript:x">');
  assert.ok(segs.every((s) => s.type !== 'link'));
});

test('isVeryLongText: bài thường hiện đủ, chỉ bài rất dài mới thu gọn', () => {
  assert.equal(isVeryLongText('a'.repeat(LONG_TEXT_CHARS)), false);
  assert.equal(isVeryLongText('a'.repeat(LONG_TEXT_CHARS + 1)), true);
  assert.equal(isVeryLongText(Array.from({ length: 28 }, () => 'x').join('\n')), false);
  assert.equal(isVeryLongText(Array.from({ length: 29 }, () => 'x').join('\n')), true);
  assert.equal(isVeryLongText(''), false);
  assert.equal(isVeryLongText(undefined), false);
});

/* ------------------------------------------------------------------ video */
test('videoEmbedUrl: chỉ Facebook / TikTok đã cho phép trong CSP, các trường hợp khác trả rỗng', () => {
  assert.equal(
    videoEmbedUrl('tiktok', 'https://www.tiktok.com/@ignisia.ptnk_/video/7301234567890123456'),
    'https://www.tiktok.com/embed/v2/7301234567890123456'
  );
  assert.equal(videoEmbedUrl('tiktok', 'https://vm.tiktok.com/ZMabc/'), '');
  const fb = 'https://www.facebook.com/watch/?v=123456';
  assert.equal(videoEmbedUrl('facebook_video', fb), `https://www.facebook.com/plugins/video.php?href=${encodeURIComponent(fb)}&show_text=false&t=0`);
  assert.equal(videoEmbedUrl('facebook_video', 'https://fb.watch/abc/').startsWith('https://www.facebook.com/plugins/video.php?href='), true);
  assert.equal(videoEmbedUrl('facebook_video', 'https://evil.example/watch/?v=1'), '');
  assert.equal(videoEmbedUrl('facebook_post', fb), '');
  assert.equal(videoEmbedUrl('tiktok', 'không phải link'), '');
  assert.equal(videoEmbedUrl('tiktok', ''), '');
});

/* ------------------------------------------------------------------ link bài và khóa bài */
test('normalizeSourceUrl: bỏ rác theo dõi nhưng giữ tham số định danh bài (lỗi cũ: cắt mất ?story_fbid=...)', () => {
  assert.equal(normalizeSourceUrl('https://www.facebook.com/ignisiaptnk/posts/123?fbclid=abc&utm_source=x'), 'https://facebook.com/ignisiaptnk/posts/123');
  assert.equal(normalizeSourceUrl('https://m.facebook.com/ignisiaptnk/posts/123/'), 'https://facebook.com/ignisiaptnk/posts/123');
  assert.equal(normalizeSourceUrl('https://m.facebook.com/story.php?story_fbid=1&id=2&ref=x'), 'https://facebook.com/story.php?story_fbid=1&id=2');
  assert.equal(normalizeSourceUrl('https://www.facebook.com/watch/?v=999&t=5'), 'https://facebook.com/watch?v=999');
  assert.equal(normalizeSourceUrl('không phải link'), '');
});

test('socialPostKey: hai bài permalink.php khác story_fbid ra hai khóa khác nhau, cùng bài khác kiểu link ra cùng khóa', () => {
  const a = socialPostKey({ source_url: 'https://www.facebook.com/permalink.php?story_fbid=1&id=2' });
  const b = socialPostKey({ source_url: 'https://www.facebook.com/permalink.php?story_fbid=3&id=2' });
  const a2 = socialPostKey({ source_url: 'https://m.facebook.com/permalink.php?id=2&story_fbid=1&fbclid=zz' });
  assert.notEqual(a, b);
  assert.equal(a, a2);
  assert.match(a, /^u[0-9a-z]+$/);
  assert.equal(socialPostKey({ id: 'abc-123' }), 'abc-123');
  assert.equal(socialPostKey({ source_url: null, id: 'xyz' }), 'xyz', 'bài tự đăng dùng mã dòng');
});

test('detectPlatform và socialTabForPlatform: bài vừa lưu nhảy đúng mục', () => {
  assert.equal(detectPlatform('https://www.facebook.com/ignisiaptnk/posts/1'), 'facebook_post');
  assert.equal(detectPlatform('https://www.facebook.com/watch/?v=1'), 'facebook_video');
  assert.equal(detectPlatform('https://fb.watch/abc'), 'facebook_video');
  assert.equal(detectPlatform('https://www.tiktok.com/@a/video/123'), 'tiktok');
  assert.equal(detectPlatform('https://example.com/x'), null);
  assert.equal(socialTabForPlatform('native'), 'club');
  assert.equal(socialTabForPlatform('facebook_video'), 'fb_videos');
  assert.equal(socialTabForPlatform('tiktok'), 'tiktok');
  assert.equal(socialTabForPlatform('facebook_post'), 'fb_posts');
});

test('newUuid: đúng dạng UUID v4 và không trùng', () => {
  const seen = new Set();
  for (let i = 0; i < 200; i += 1) {
    const id = newUuid();
    assert.match(id, /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/);
    seen.add(id);
  }
  assert.equal(seen.size, 200);
});

/* ------------------------------------------------------------------ lưu lại ảnh Facebook lên Cloudinary */
test('rehostImages: chỉ lưu lại ảnh chưa ở Cloudinary, ảnh lỗi giữ link cũ và được đếm, tối đa N ảnh cùng lúc', async () => {
  const input = [
    'https://scontent.fbcdn.net/a.jpg?oh=1&oe=2',
    'https://res.cloudinary.com/demo/image/upload/keep.jpg',
    'https://scontent.fbcdn.net/b.jpg?oh=1&oe=2',
    'https://scontent.fbcdn.net/c.jpg?oh=1&oe=2',
    'https://scontent.fbcdn.net/d.jpg?oh=1&oe=2',
  ];
  let running = 0;
  let peak = 0;
  const calls = [];
  const progress = [];
  const upload = async (u) => {
    running += 1;
    peak = Math.max(peak, running);
    calls.push(u);
    await new Promise((r) => setTimeout(r, 5));
    running -= 1;
    if (u.includes('/c.jpg')) throw Object.assign(new Error('x'), { code: 'cloudinary' });
    return u.replace('https://scontent.fbcdn.net/', 'https://res.cloudinary.com/demo/image/upload/').replace(/\?.*/, '');
  };
  const r = await rehostImages(input, { concurrency: 2, upload, onProgress: (done, total) => progress.push([done, total]) });
  assert.equal(r.total, 4);
  assert.equal(r.failed, 1);
  assert.equal(r.rehosted, 3);
  assert.equal(r.firstError.code, 'cloudinary');
  assert.equal(r.urls.length, 5);
  assert.equal(r.urls[1], input[1], 'ảnh Cloudinary giữ nguyên');
  assert.equal(r.urls[3], input[3], 'ảnh lỗi giữ link cũ');
  assert.equal(r.urls[0], 'https://res.cloudinary.com/demo/image/upload/a.jpg');
  assert.ok(!calls.includes(input[1]), 'không tải lại ảnh đã ở Cloudinary');
  assert.ok(peak <= 2, `đồng thời tối đa 2, thực tế ${peak}`);
  assert.deepEqual(progress.map((p) => p[0]).sort(), [1, 2, 3, 4]);
  assert.deepEqual(await rehostImages([], { upload }), { urls: [], failed: 0, rehosted: 0, total: 0, firstError: null });
  assert.deepEqual((await rehostImages(null, { upload })).urls, []);
});

/* ------------------------------------------------------------------ ô nhập tiền */
test('parseMoneyInput: nhận các kiểu gõ tiền Việt Nam', () => {
  const ok = (v, n) => assert.equal(parseMoneyInput(v), n, `"${v}"`);
  ok('1500000', 1500000);
  ok('1.500.000', 1500000);
  ok('1,500,000', 1500000);
  ok('1 500 000', 1500000);
  ok('1500000đ', 1500000);
  ok('1.500.000 VNĐ', 1500000);
  ok('1.500.000 vnd', 1500000);
  ok('₫1.500.000', 1500000);
  ok('1.500', 1500);
  ok('12.500', 12500);
  ok('500k', 500000);
  ok('2tr', 2000000);
  ok('1,5tr', 1500000);
  ok('1.5tr', 1500000);
  ok('2 triệu', 2000000);
  ok('1 tỷ', 1000000000);
  ok('2.500.000,50', 2500001);
  ok('0', 0);
  ok(1500000, 1500000);
  ok(1234.6, 1235);
  ok('99999999999999999999', MAX_MONEY);
});

test('parseMoneyInput: rỗng / không hiểu / âm thì trả null', () => {
  [null, undefined, '', '   ', 'abc', '-5', '--', '1.2.x', NaN, -1, Infinity, '12ab34'].forEach((v) => {
    assert.equal(parseMoneyInput(v), null, String(v));
  });
});

test('formatMoneyInput / moneyHint: định dạng 1.500.000 kiểu Việt Nam', () => {
  assert.equal(formatMoneyInput(1500000), '1.500.000');
  assert.equal(formatMoneyInput(0), '0');
  assert.equal(formatMoneyInput(999), '999');
  assert.equal(formatMoneyInput(1234), '1.234');
  assert.equal(formatMoneyInput(''), '');
  assert.equal(formatMoneyInput(null), '');
  assert.equal(formatMoneyInput('abc'), '');
  assert.equal(moneyHint('1,5tr'), '1.500.000 đ');
  assert.equal(moneyHint(''), '');
  assert.equal(moneyHint('abc'), '');
  assert.equal(parseMoneyInput(formatMoneyInput(123456789)), 123456789, 'định dạng rồi đọc lại ra đúng số');
});

/* ------------------------------------------------------------------ form chiến dịch / workshop */
test('buildFormFromCampaign: dữ liệu null / sai kiểu từ cơ sở dữ liệu không làm form lỗi', () => {
  const f = buildFormFromCampaign({
    id: 'c1',
    title: null,
    code: null,
    category: null,
    location: null,
    image: null,
    summary: null,
    goal: null,
    raised: undefined,
    supporters: '12',
    contentBlocks: null,
    activities: [null, { title: 5 }],
    expenseBreakdown: [{ label: null, amount: 250000 }],
    postReport: { impactStats: [{ value: 120, label: null }], gallery: ['https://x.example/y.jpg', null] },
  });
  assert.equal(f.title, '');
  assert.equal(f.location, '');
  assert.equal(f.category, EMPTY_FORM.category);
  assert.equal(f.image, EMPTY_FORM.image, 'ảnh null dùng ảnh bìa mặc định');
  assert.equal(f.goal, '');
  assert.equal(f.raised, '0');
  assert.equal(f.supporters, '12');
  assert.deepEqual(f.contentBlocks, []);
  assert.deepEqual(f.activities, [{ date: '', title: '5', desc: '' }]);
  assert.deepEqual(f.expenseBreakdown, [{ label: '', amount: '250.000', note: '' }]);
  assert.deepEqual(f.postReport.impactStats.map((s) => [s.value, s.label]), [['120', '']]);
  assert.equal(f.postReport.gallery.length, 1);
  assert.equal(f.postReport.gallery[0].url, 'https://x.example/y.jpg');
  assert.doesNotThrow(() => buildFormFromCampaign(null));
  assert.doesNotThrow(() => buildFormFromCampaign(undefined));
  assert.doesNotThrow(() => buildFormFromCampaign('lạ'));
});

test('buildFormFromCampaign: nhận diện workshop, đã diễn ra, định dạng tiền', () => {
  const w = buildFormFromCampaign({ id: 'w', title: 'Workshop nến', category: 'Workshop', daysLeft: 5, goal: 20000000, raised: 1500000 });
  assert.equal(w.itemType, 'merch_workshop');
  assert.equal(w.isCompleted, false);
  assert.equal(w.goal, '20.000.000');
  assert.equal(w.raised, '1.500.000');
  assert.equal(w.daysLeft, '5');
  const ended = buildFormFromCampaign({ id: 'p', title: 'Dự án', daysLeft: 0, endDate: '2026-01-01' });
  assert.equal(ended.isCompleted, true);
  assert.equal(ended.endDate, '', 'dự án đã diễn ra thì bỏ ngày kết thúc');
});

test('validateCampaignForm: thiếu tên báo rõ và chỉ về đúng tab; số tiền, link, cơ cấu chi sai bị báo', () => {
  const base = { ...EMPTY_FORM, title: 'Xuân yêu thương' };
  assert.deepEqual(validateCampaignForm(base), { errors: {}, firstTab: '' });

  const noTitle = validateCampaignForm({ ...base, title: '   ' });
  assert.ok(noTitle.errors.title);
  assert.equal(noTitle.firstTab, 'basic');
  assert.ok(noTitle.errors.title.vi && noTitle.errors.title.en && noTitle.errors.title.zh, 'đủ 3 ngôn ngữ');

  assert.ok(validateCampaignForm({ ...base, goal: 'abc' }).errors.goal);
  assert.ok(validateCampaignForm({ ...base, raised: '12x' }).errors.raised);
  assert.ok(validateCampaignForm({ ...base, supporters: '-3' }).errors.supporters);
  assert.deepEqual(validateCampaignForm({ ...base, goal: '', raised: '', supporters: '' }).errors, {}, 'để trống là hợp lệ (= 0)');
  assert.deepEqual(validateCampaignForm({ ...base, goal: '1,5tr', raised: '1.500.000đ', supporters: '20' }).errors, {});

  assert.ok(validateCampaignForm({ ...base, registrationUrl: 'forms.gle/abc' }).errors.registrationUrl);
  assert.deepEqual(validateCampaignForm({ ...base, registrationUrl: 'https://forms.gle/abc' }).errors, {});
  assert.deepEqual(validateCampaignForm({ ...base, registrationUrl: '' }).errors, {});

  const exp = validateCampaignForm({ ...base, expenseBreakdown: [{ label: 'A', amount: '1.000' }, { label: '', amount: '5' }] });
  assert.equal(exp.errors.expense.tab, 'plan');
  assert.equal(exp.firstTab, 'plan');
  assert.ok(exp.errors.expense.vi.includes('dòng 2'));
  assert.ok(validateCampaignForm({ ...base, expenseBreakdown: [{ label: 'A', amount: 'zzz' }] }).errors.expense);
  assert.deepEqual(validateCampaignForm({ ...base, expenseBreakdown: [{ label: '', amount: '' }] }).errors, {}, 'dòng trống hoàn toàn bị bỏ qua');

  const both = validateCampaignForm({ ...base, title: '', expenseBreakdown: [{ label: '', amount: '5' }] });
  assert.equal(both.firstTab, 'basic', 'tab đầu tiên có lỗi được mở trước');
});

test('buildCampaignPayload: số tiền, mã chuyển khoản, ngày, báo cáo nghiệm thu', () => {
  const form = {
    ...EMPTY_FORM,
    title: '  Xuân Yêu Thương  ',
    code: 'Xuân Yêu 2027!',
    goal: '20.000.000',
    raised: '1,5tr',
    supporters: '45',
    daysLeft: '30',
    eventTime: '09:30',
    expenseBreakdown: [
      { label: ' Quà ', amount: '1.500.000' },
      { label: '', amount: '' },
      { label: 'Không tiền', amount: '0' },
    ],
    activities: [{ date: ' 1/1 ', title: ' Họp ', desc: '' }, { date: '', title: '', desc: '' }],
  };
  const p = buildCampaignPayload(form, { id: 'camp-1' });
  assert.equal(p.id, 'camp-1');
  assert.equal(p.title, 'Xuân Yêu Thương');
  assert.equal(p.code, 'XUANYEU2027');
  assert.equal(p.goal, 20000000);
  assert.equal(p.raised, 1500000);
  assert.equal(p.supporters, 45);
  assert.equal(p.daysLeft, 30);
  assert.equal(p.eventTime, '09:30');
  assert.deepEqual(p.expenseBreakdown, [{ label: 'Quà', amount: 1500000 }]);
  assert.deepEqual(p.activities, [{ date: '1/1', title: 'Họp', desc: '' }]);
  assert.equal(p.postReport, null, 'không có nội dung nghiệm thu thì không lưu');
  assert.equal(p.itemType, 'project');
  assert.equal(p.eventDate, '', 'dự án không có ngày diễn ra');
  assert.equal(buildCampaignPayload({ ...EMPTY_FORM, title: 'x', code: '' }, { id: 'a' }).code, 'IGNISIA', 'bỏ trống mã thì tự tạo');
  assert.equal(buildCampaignPayload({ ...EMPTY_FORM, title: 'x', goal: '' }, { id: 'a' }).goal, 0);
  assert.equal(buildCampaignPayload({ ...EMPTY_FORM, title: 'x', eventTime: '  08:00 - 11:30  ' }, { id: 'a' }).eventTime, '08:00 - 11:30');
  assert.equal(buildCampaignPayload({ ...EMPTY_FORM, title: 'x', image: '   ' }, { id: 'a' }).image, EMPTY_FORM.image);
});

test('buildCampaignPayload: workshop có ngày diễn ra, đã diễn ra thì khóa số ngày, báo cáo nghiệm thu được làm sạch', () => {
  const w = buildCampaignPayload({ ...EMPTY_FORM, title: 'W', itemType: 'merch_workshop', eventDate: '2026-12-20', endDate: '2099-01-01' }, { id: 'w' });
  assert.equal(w.itemType, 'merch_workshop');
  assert.equal(w.eventDate, '2026-12-20');
  assert.equal(w.endDate, '2099-01-01');
  assert.ok(w.daysLeft > 0);

  const done = buildCampaignPayload({ ...EMPTY_FORM, title: 'D', isCompleted: true, endDate: '2099-01-01', daysLeft: '50' }, { id: 'd' });
  assert.equal(done.daysLeft, 0);
  assert.equal(done.endDate, '');

  const withReport = buildCampaignPayload(
    {
      ...EMPTY_FORM,
      title: 'R',
      postReport: {
        ...EMPTY_FORM.postReport,
        summary: '  Đã trao 100 phần quà  ',
        impactStats: [{ id: '', value: ' 100 ', label: ' phần quà ' }, { id: 's2', value: '', label: '' }],
        gallery: [{ id: 'g1', url: ' https://a.example/1.jpg ', caption: ' ảnh ' }, { id: 'g2', url: '  ', caption: 'bỏ' }],
      },
    },
    { id: 'r', now: 7 }
  );
  assert.equal(withReport.postReport.enabled, true);
  assert.equal(withReport.postReport.summary, 'Đã trao 100 phần quà');
  assert.deepEqual(withReport.postReport.impactStats, [{ id: 'stat-7-0', value: '100', label: 'phần quà' }]);
  assert.deepEqual(withReport.postReport.gallery, [{ id: 'g1', url: 'https://a.example/1.jpg', caption: 'ảnh' }]);
  assert.deepEqual(withReport.postReport.acceptancePhotos, withReport.postReport.gallery, 'giữ cả khóa cũ acceptancePhotos cho trang chi tiết');
  assert.deepEqual(withReport.postReport.impactMetrics, withReport.postReport.impactStats);
});

test('vòng đi vòng lại: mở chiến dịch đã lưu rồi lưu lại không làm đổi số liệu', () => {
  const saved = {
    id: 'c9', itemType: 'merch_workshop', title: 'Workshop', code: 'WS2027', category: 'Workshop', location: 'TP. Hồ Chí Minh',
    goal: 12345000, raised: 2000000, supporters: 17, daysLeft: 9, endDate: '2099-03-01', eventDate: '2026-12-20', eventTime: '08:00',
    image: 'https://res.cloudinary.com/demo/image/upload/a.jpg', summary: 'Tóm tắt', storyTitle: 'T', storyContent: 'N',
    expenseBreakdown: [{ label: 'Nến', amount: 750000 }], activities: [{ date: '1/12', title: 'Họp', desc: 'x' }],
  };
  const again = buildCampaignPayload(buildFormFromCampaign(saved), { id: saved.id });
  ['goal', 'raised', 'supporters', 'endDate', 'eventDate', 'eventTime', 'itemType', 'title', 'code', 'image', 'summary', 'expenseBreakdown', 'activities'].forEach((k) => {
    assert.deepEqual(again[k], saved[k], k);
  });
});
