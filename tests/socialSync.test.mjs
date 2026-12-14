import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import { resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

import handler, {
  __resetForTests,
  configuredSources,
  detectPlatform as apiDetectPlatform,
  mapGraphPost,
  normalizeSourceUrl as apiNormalize,
  parseFeedXml,
  runSync,
  tiktokIdToIso as apiTiktokIdToIso,
  isAllowedOrigin,
} from '../api/sync-social.js';
import { detectPlatform, normalizeSourceUrl } from '../src/lib/socialUtil.js';
import { rowsSignature, sortTimelineDesc, tiktokIdToIso, tiktokVideoId, withDerivedTime } from '../src/lib/socialTimeline.js';
import { SYNC_OFF_KEY, requestSocialSync } from '../src/lib/socialSyncClient.js';
import { SOCIAL_PROFILES, SOCIAL_STATS, TIKTOK_VIDEOS } from '../src/data/socialLinks.js';
import { formatAsOf } from '../src/lib/socialStats.js';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');

/* ------------------------------------------------------------------ dữ liệu trang chính thức */

test('hồ sơ Facebook và TikTok trỏ đúng trang chủ, ảnh đại diện mùa đông có đủ bản -160 và -320', () => {
  assert.equal(SOCIAL_PROFILES.facebook.url, 'https://www.facebook.com/ignisiaptnk');
  assert.equal(SOCIAL_PROFILES.tiktok.url, 'https://www.tiktok.com/@ignisia.ptnk_');
  for (const p of Object.values(SOCIAL_PROFILES)) {
    assert.match(p.avatarBase, /^\/images\/xmas\/logo-xmas$/);
    assert.ok(existsSync(resolve(root, 'public', `${p.avatarBase.slice(1)}-160.jpg`)), 'thiếu bản -160');
    assert.ok(existsSync(resolve(root, 'public', `${p.avatarBase.slice(1)}-320.jpg`)), 'thiếu bản -320');
    assert.ok(existsSync(resolve(root, 'public', p.avatar.slice(1))), 'thiếu ảnh avatar');
  }
});

test('số liệu mạng xã hội khớp ảnh chụp và có ngày cập nhật hợp lệ', () => {
  assert.equal(SOCIAL_STATS.facebook.followers, 5400);
  assert.equal(SOCIAL_STATS.tiktok.followers, 1175);
  assert.equal(SOCIAL_STATS.tiktok.likes, 26800);
  assert.match(SOCIAL_STATS.asOf, /^\d{4}-\d{2}-\d{2}$/);
  assert.equal(formatAsOf('2026-12-07', 'vi'), '07/12/2026');
  assert.equal(formatAsOf('2026-12-07', 'en'), 'Dec 7, 2026');
  assert.equal(formatAsOf('2026-12-07', 'zh'), '2026年12月7日');
  assert.equal(formatAsOf('bậy', 'vi'), '');
});

/* ------------------------------------------------------------------ thời gian của video TikTok */

test('mã video TikTok cho ra đúng thời điểm đăng', () => {
  assert.equal(tiktokIdToIso('https://www.tiktok.com/@ignisia.ptnk_/video/7713570709364051208'), '2026-11-29T12:33:53.000Z');
  assert.equal(tiktokIdToIso('https://www.tiktok.com/@ignisia.ptnk_/video/7427029905835101456'), '2024-10-18T08:29:13.000Z');
  assert.equal(tiktokVideoId('https://www.tiktok.com/@a.b_/video/7427029905835101456?lang=vi'), '7427029905835101456');
  assert.equal(tiktokIdToIso('https://www.facebook.com/ignisiaptnk/posts/pfbid02abc'), '');
  assert.equal(tiktokIdToIso('https://www.tiktok.com/@a/video/123'), '');
  assert.equal(tiktokIdToIso(''), '');
  // máy chủ và trình duyệt phải ra cùng một kết quả
  for (const u of TIKTOK_VIDEOS) assert.equal(apiTiktokIdToIso(u), tiktokIdToIso(u));
});

test('danh sách TikTok có sẵn xếp từ mới tới cũ theo mã video', () => {
  const times = TIKTOK_VIDEOS.map((u) => Date.parse(tiktokIdToIso(u)));
  assert.ok(times.every(Number.isFinite));
  for (let i = 1; i < times.length; i += 1) assert.ok(times[i] <= times[i - 1], `video ${i} mới hơn video trước nó`);
});

/* ------------------------------------------------------------------ dòng thời gian */

test('sortTimelineDesc: mới nhất lên trước, TikTok cũ xen đúng chỗ, bài chưa biết ngày xếp cuối giữ thứ tự', () => {
  const fbOldA = { key: 'a', platform: 'facebook_post', url: 'https://www.facebook.com/ignisiaptnk/posts/pfbid1' };
  const fbOldB = { key: 'b', platform: 'facebook_post', url: 'https://www.facebook.com/ignisiaptnk/posts/pfbid2' };
  const ttLegacy = withDerivedTime({ key: 't1', platform: 'tiktok', url: 'https://www.tiktok.com/@ignisia.ptnk_/video/7713570709364051208' }); // 29/11/2026
  const dbNew = { key: 'n', platform: 'facebook_post', url: 'x', postedAt: '2026-12-05T01:00:00Z', createdAt: '2026-12-06T00:00:00Z' };
  const dbOld = { key: 'o', platform: 'facebook_video', url: 'y', postedAt: '2026-01-02T01:00:00Z' };
  const dbNoDate = { key: 'c', platform: 'facebook_post', url: 'z', createdAt: '2026-12-01T00:00:00Z' };
  const input = [fbOldA, dbOld, ttLegacy, fbOldB, dbNew, dbNoDate];
  const copy = input.slice();
  const out = sortTimelineDesc(input).map((p) => p.key);
  assert.deepEqual(out, ['n', 'c', 't1', 'o', 'a', 'b']);
  assert.deepEqual(input, copy, 'không được đổi mảng gốc');
});

test('withDerivedTime không ghi đè ngày có sẵn và chỉ áp cho TikTok', () => {
  const given = { platform: 'tiktok', url: 'https://www.tiktok.com/@a/video/7713570709364051208', postedAt: '2020-01-01T00:00:00Z' };
  assert.equal(withDerivedTime(given), given);
  const derived = withDerivedTime({ platform: 'tiktok', url: given.url });
  assert.equal(derived.postedAt, '2026-11-29T12:33:53.000Z');
  const fb = { platform: 'facebook_post', url: 'https://www.facebook.com/x/posts/1' };
  assert.equal(withDerivedTime(fb), fb);
});

test('rowsSignature đổi khi có bài mới hoặc bài được sửa', () => {
  const a = [{ id: '1', updated_at: 't1', status: 'published' }];
  const b = [{ id: '2', updated_at: 't2', status: 'published' }, ...a];
  const c = [{ id: '1', updated_at: 't9', status: 'published' }];
  assert.notEqual(rowsSignature(a), rowsSignature(b));
  assert.notEqual(rowsSignature(a), rowsSignature(c));
  assert.equal(rowsSignature(a), rowsSignature([{ ...a[0] }]));
});

/* ------------------------------------------------------------------ máy chủ dùng cùng quy tắc với trình duyệt */

test('máy chủ chuẩn hóa link và nhận diện nền tảng giống hệt trình duyệt', () => {
  const urls = [
    'https://www.facebook.com/ignisiaptnk/posts/pfbid0abc?fbclid=xyz',
    'https://m.facebook.com/story.php?story_fbid=123&id=456&utm_source=a',
    'https://fb.com/ignisiaptnk/videos/999/',
    'https://fb.watch/abcd/',
    'https://www.tiktok.com/@ignisia.ptnk_/video/7713570709364051208?lang=vi',
    'https://web.facebook.com/photo/?fbid=77&set=a.88',
    'javascript:alert(1)',
    'không phải link',
  ];
  for (const u of urls) {
    assert.equal(apiNormalize(u), normalizeSourceUrl(u), u);
    assert.equal(apiDetectPlatform(u), detectPlatform(u), u);
  }
});

/* ------------------------------------------------------------------ Facebook Graph */

test('mapGraphPost: ảnh, video, bài không có nội dung', () => {
  const photo = mapGraphPost({
    id: '1_2',
    message: 'Chiến dịch mùa đông',
    created_time: '2026-12-05T03:00:00+0000',
    permalink_url: 'https://www.facebook.com/ignisiaptnk/posts/pfbid0abc',
    full_picture: 'https://scontent.fbcdn.net/full.jpg',
    status_type: 'added_photos',
    attachments: {
      data: [
        {
          media_type: 'album',
          subattachments: {
            data: [
              { media: { image: { src: 'https://scontent.fbcdn.net/a.jpg' } } },
              { media: { image: { src: 'https://scontent.fbcdn.net/b.jpg' } } },
              { media: { image: { src: 'http://insecure.example/c.jpg' } } },
            ],
          },
        },
      ],
    },
  });
  assert.equal(photo.platform, 'facebook_post');
  assert.equal(photo.url, 'https://www.facebook.com/ignisiaptnk/posts/pfbid0abc');
  assert.equal(photo.content, 'Chiến dịch mùa đông');
  assert.deepEqual(photo.images, ['https://scontent.fbcdn.net/a.jpg', 'https://scontent.fbcdn.net/b.jpg', 'https://scontent.fbcdn.net/full.jpg']);
  assert.equal(photo.postedAt, '2026-12-05T03:00:00.000Z');

  const video = mapGraphPost({
    id: '1_3',
    message: 'Video',
    created_time: '2026-12-06T03:00:00+0000',
    permalink_url: 'https://www.facebook.com/ignisiaptnk/videos/123/',
    status_type: 'added_video',
    attachments: { data: [{ media_type: 'video', media: { image: { src: 'https://scontent.fbcdn.net/v.jpg' } } }] },
  });
  assert.equal(video.platform, 'facebook_video');
  assert.deepEqual(video.images, ['https://scontent.fbcdn.net/v.jpg']);

  assert.equal(mapGraphPost({ id: '1_4', created_time: '2026-12-01T00:00:00+0000', permalink_url: 'https://www.facebook.com/x/posts/1', status_type: 'cover_photo' }), null);
  assert.equal(mapGraphPost({ message: 'không có link' }), null);
  assert.equal(mapGraphPost(null), null);
  const noPerma = mapGraphPost({ id: '111_222', message: 'chỉ có id', created_time: '2026-12-01T00:00:00+0000' });
  assert.equal(noPerma.url, 'https://www.facebook.com/111_222');
});

/* ------------------------------------------------------------------ RSS / Atom */

const RSS = `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0" xmlns:media="http://search.yahoo.com/mrss/" xmlns:content="http://purl.org/rss/1.0/modules/content/" xmlns:atom="http://www.w3.org/2005/Atom">
 <channel><title>IGNISIA PTNK</title><link>https://www.tiktok.com/@ignisia.ptnk_</link>
  <atom:link href="https://rss.example/feed" rel="self"/>
  <item>
    <title><![CDATA[Giáng sinh ấm áp #ignisia]]></title>
    <link>https://www.tiktok.com/@ignisia.ptnk_/video/7713570709364051208</link>
    <description><![CDATA[<p>Giáng sinh ấm áp &amp; vui<br/>Cùng IGNISIA</p><img src="https://p16.tiktokcdn.com/thumb.jpeg?x=1&amp;y=2"/>]]></description>
  </item>
  <item>
    <title>Video của người khác</title>
    <link>https://www.tiktok.com/@nguoi.khac/video/7713570709364051209</link>
    <pubDate>Sat, 28 Nov 2026 10:00:00 GMT</pubDate>
  </item>
  <item>
    <title>Bài có ngày</title>
    <link>https://www.tiktok.com/@ignisia.ptnk_/video/7712457348857466164</link>
    <pubDate>Fri, 27 Nov 2026 10:00:00 GMT</pubDate>
    <description>&lt;p&gt;Mô tả bị mã hóa&lt;/p&gt;</description>
    <media:thumbnail url="https://p16.tiktokcdn.com/cover.jpeg"/>
  </item>
  <item><title>Không có link</title></item>
 </channel></rss>`;

const ATOM = `<?xml version="1.0"?>
<feed xmlns="http://www.w3.org/2005/Atom">
  <entry>
    <title>Bài Facebook</title>
    <link rel="alternate" href="https://www.facebook.com/ignisiaptnk/posts/pfbid0xyz"/>
    <link rel="self" href="https://rss.example/entry/1"/>
    <published>2026-12-04T05:00:00Z</published>
    <content type="html">&lt;p&gt;Nội dung &amp;amp; ảnh&lt;/p&gt;&lt;img src="https://scontent.fbcdn.net/z.jpg"&gt;</content>
  </entry>
</feed>`;

test('parseFeedXml: RSS TikTok chỉ giữ video của đúng kênh, đọc chữ, ảnh và ngày', () => {
  const items = parseFeedXml(RSS, (platform, url) => platform === 'tiktok' && url.includes('/@ignisia.ptnk_/video/'));
  assert.equal(items.length, 2);
  const [a, b] = items;
  assert.equal(a.platform, 'tiktok');
  assert.equal(a.content, 'Giáng sinh ấm áp & vui\nCùng IGNISIA');
  assert.deepEqual(a.images, ['https://p16.tiktokcdn.com/thumb.jpeg?x=1&y=2']);
  assert.equal(a.postedAt, '2026-11-29T12:33:53.000Z', 'không có pubDate thì suy ra từ mã video');
  assert.equal(b.content, 'Mô tả bị mã hóa');
  assert.equal(b.postedAt, '2026-11-27T10:00:00.000Z');
  assert.deepEqual(b.images, ['https://p16.tiktokcdn.com/cover.jpeg']);
});

test('parseFeedXml: Atom, link rel=alternate, nội dung HTML mã hóa', () => {
  const items = parseFeedXml(ATOM);
  assert.equal(items.length, 1);
  assert.equal(items[0].platform, 'facebook_post');
  assert.equal(items[0].url, 'https://www.facebook.com/ignisiaptnk/posts/pfbid0xyz');
  assert.equal(items[0].content, 'Nội dung & ảnh');
  assert.deepEqual(items[0].images, ['https://scontent.fbcdn.net/z.jpg']);
  assert.equal(items[0].postedAt, '2026-12-04T05:00:00.000Z');
});

test('parseFeedXml chịu được dữ liệu rác', () => {
  assert.deepEqual(parseFeedXml(''), []);
  assert.deepEqual(parseFeedXml('<html>không phải rss</html>'), []);
  assert.deepEqual(parseFeedXml(null), []);
  assert.deepEqual(parseFeedXml('<rss><item><title>x</title><link>javascript:alert(1)</link></item></rss>'), []);
});

/* ------------------------------------------------------------------ luồng đồng bộ (giả lập mạng và cơ sở dữ liệu) */

function makeEnv(extra = {}) {
  return {
    SUPABASE_URL: 'https://proj.supabase.co',
    SUPABASE_SERVICE_ROLE_KEY: 'service-role-TEST-KEY',
    ...extra,
  };
}

function makeFetch({ graph, existing = [], stored = [], storedStatus = 200, dbWriteStatus = 201, rss = {}, cloud = true } = {}) {
  const calls = [];
  const fetchImpl = async (url, init = {}) => {
    const u = String(url);
    calls.push({ url: u, init });
    const reply = (status, body, isText = false) => ({
      ok: status >= 200 && status < 300,
      status,
      text: async () => (isText ? body : JSON.stringify(body)),
    });
    if (u.startsWith('https://graph.facebook.com/')) return graph ? graph(u) : reply(500, {});
    if (u.startsWith('https://api.cloudinary.com/')) {
      if (!cloud) return reply(400, { error: { message: 'bad' } });
      const file = new URLSearchParams(init.body).get('file');
      return reply(200, { secure_url: `https://res.cloudinary.com/demo/image/upload/${encodeURIComponent(file).slice(-12)}.jpg` });
    }
    if (u.includes('/rest/v1/social_posts') && (init.method || 'GET') === 'GET') {
      const params = new URL(u).searchParams;
      // Truy vấn đọc bài Facebook đã có để so trùng nội dung (không lọc theo source_url)
      if (!params.has('source_url')) return reply(storedStatus, storedStatus < 300 ? stored : { message: 'boom' });
      const inList = params.get('source_url') || '';
      return reply(
        200,
        existing.filter((s) => inList.includes(`"${s}"`)).map((s) => ({ source_url: s }))
      );
    }
    if (u.includes('/rest/v1/social_posts') && init.method === 'POST') {
      return reply(dbWriteStatus, dbWriteStatus < 300 ? JSON.parse(init.body).map((_, i) => ({ id: `new-${i}` })) : { message: 'boom' });
    }
    if (rss[u] !== undefined) return reply(200, rss[u], true);
    return reply(404, {});
  };
  return { fetchImpl, calls };
}

const GRAPH_OK = () => ({
  ok: true,
  status: 200,
  text: async () =>
    JSON.stringify({
      data: [
        { id: '1_a', message: 'Bài mới nhất', created_time: '2026-12-06T10:00:00+0000', permalink_url: 'https://www.facebook.com/ignisiaptnk/posts/pfbidNEW1', full_picture: 'https://scontent.fbcdn.net/new1.jpg' },
        { id: '1_b', message: 'Bài đã có sẵn', created_time: '2026-12-05T10:00:00+0000', permalink_url: 'https://www.facebook.com/ignisiaptnk/posts/pfbidOLD' },
        { id: '1_c', message: 'Video mới', created_time: '2026-12-04T10:00:00+0000', permalink_url: 'https://www.facebook.com/ignisiaptnk/videos/555/', status_type: 'added_video' },
      ],
    }),
});

test('chưa cấu hình nguồn nào thì trả configured:false và không gọi mạng', async () => {
  __resetForTests();
  const { fetchImpl, calls } = makeFetch();
  const r = await runSync({ env: makeEnv(), fetchImpl });
  assert.deepEqual(r, { ok: true, configured: false, inserted: 0 });
  assert.equal(calls.length, 0);
  assert.deepEqual(configuredSources(makeEnv()), []);
  assert.deepEqual(configuredSources(makeEnv({ FB_PAGE_ID: '1', FB_PAGE_TOKEN: 't', TIKTOK_RSS_URL: 'https://x' })), ['facebook_graph', 'tiktok_rss']);
});

test('thiếu khóa Supabase thì báo lỗi rõ, không ghi gì', async () => {
  __resetForTests();
  const { fetchImpl, calls } = makeFetch();
  const r = await runSync({ env: { FB_PAGE_ID: '1', FB_PAGE_TOKEN: 't' }, fetchImpl });
  assert.equal(r.ok, false);
  assert.equal(r.error, 'missing_supabase_env');
  assert.equal(calls.length, 0);
});

test('Facebook Graph: chỉ thêm bài mới, chép ảnh sang Cloudinary, không ghi đè bài có sẵn, không lộ khóa', async () => {
  __resetForTests();
  const { fetchImpl, calls } = makeFetch({ graph: GRAPH_OK, existing: ['https://facebook.com/ignisiaptnk/posts/pfbidOLD'] });
  const env = makeEnv({ FB_PAGE_ID: '123', FB_PAGE_TOKEN: 'PAGE-TOKEN-SECRET', VITE_CLOUDINARY_CLOUD_NAME: 'demo', VITE_CLOUDINARY_UPLOAD_PRESET: 'unsigned' });
  const r = await runSync({ env, fetchImpl });
  assert.equal(r.ok, true);
  assert.equal(r.inserted, 2);
  assert.equal(r.checked, 3);
  assert.equal(r.sources.facebook_graph, 'ok');
  const serialized = JSON.stringify(r);
  assert.ok(!serialized.includes('PAGE-TOKEN-SECRET') && !serialized.includes('service-role-TEST-KEY'), 'phản hồi không được chứa khóa');

  const graphCall = calls.find((c) => c.url.startsWith('https://graph.facebook.com/'));
  assert.match(graphCall.url, /\/123\/published_posts\?/);
  const post = calls.find((c) => c.init.method === 'POST' && c.url.includes('/rest/v1/social_posts'));
  assert.match(post.url, /on_conflict=source_url/);
  assert.match(post.init.headers.Prefer, /ignore-duplicates/);
  assert.equal(post.init.headers.apikey, 'service-role-TEST-KEY');
  const rows = JSON.parse(post.init.body);
  assert.equal(rows.length, 2);
  assert.deepEqual(rows.map((x) => x.source_url), ['https://facebook.com/ignisiaptnk/posts/pfbidNEW1', 'https://facebook.com/ignisiaptnk/videos/555']);
  assert.equal(rows[0].platform, 'facebook_post');
  assert.equal(rows[1].platform, 'facebook_video');
  assert.equal(rows[0].posted_at, '2026-12-06T10:00:00.000Z');
  assert.equal(rows[0].content, 'Bài mới nhất');
  assert.match(rows[0].images[0], /^https:\/\/res\.cloudinary\.com\/demo\//);
  assert.equal(rows[0].thumbnail_url, rows[0].images[0]);
  assert.equal(rows[0].author_name, 'Ignisia PTNK');
  assert.ok(!('status' in rows[0]), 'không gửi cột status để chạy được cả khi chưa chạy dot-5.sql');
});

test('Cloudinary lỗi thì giữ link ảnh gốc, bài vẫn được thêm', async () => {
  __resetForTests();
  const { fetchImpl, calls } = makeFetch({ graph: GRAPH_OK, cloud: false });
  const env = makeEnv({ FB_PAGE_ID: '123', FB_PAGE_TOKEN: 't', VITE_CLOUDINARY_CLOUD_NAME: 'demo', VITE_CLOUDINARY_UPLOAD_PRESET: 'unsigned' });
  const r = await runSync({ env, fetchImpl });
  assert.equal(r.inserted, 3);
  const rows = JSON.parse(calls.find((c) => c.init.method === 'POST' && c.url.includes('/rest/v1/')).init.body);
  assert.deepEqual(rows[0].images, ['https://scontent.fbcdn.net/new1.jpg']);
});

test('token Facebook hết hạn: báo mã lỗi, không ném lỗi và không ghi gì', async () => {
  __resetForTests();
  const { fetchImpl, calls } = makeFetch({
    graph: () => ({ ok: false, status: 400, text: async () => JSON.stringify({ error: { code: 190, message: 'Error validating access token' } }) }),
  });
  const r = await runSync({ env: makeEnv({ FB_PAGE_ID: '123', FB_PAGE_TOKEN: 'expired' }), fetchImpl });
  assert.equal(r.ok, true);
  assert.equal(r.inserted, 0);
  assert.equal(r.sources.facebook_graph, 'graph_error_190');
  assert.ok(!calls.some((c) => c.init.method === 'POST'));
});

test('TikTok qua RSS: chỉ nhận video của đúng kênh', async () => {
  __resetForTests();
  const feed = 'https://rss.example/tiktok.xml';
  const { fetchImpl, calls } = makeFetch({ rss: { [feed]: RSS } });
  const r = await runSync({ env: makeEnv({ TIKTOK_RSS_URL: feed }), fetchImpl });
  assert.equal(r.inserted, 2);
  const rows = JSON.parse(calls.find((c) => c.init.method === 'POST' && c.url.includes('/rest/v1/')).init.body);
  assert.deepEqual(rows.map((x) => x.platform), ['tiktok', 'tiktok']);
  assert.ok(rows.every((x) => x.source_url.includes('/@ignisia.ptnk_/video/')));
  assert.equal(rows[0].posted_at, '2026-11-29T12:33:53.000Z', 'xếp mới nhất lên trước');
});

test('ghi cơ sở dữ liệu lỗi thì báo ok:false kèm mã, không báo đã thêm', async () => {
  __resetForTests();
  const { fetchImpl } = makeFetch({ graph: GRAPH_OK, dbWriteStatus: 500 });
  const r = await runSync({ env: makeEnv({ FB_PAGE_ID: '123', FB_PAGE_TOKEN: 't' }), fetchImpl });
  assert.equal(r.ok, false);
  assert.equal(r.inserted, 0);
  assert.equal(r.error, 'db_write_500');
});

test('giới hạn tần suất: lần gọi thứ hai trong 5 phút không chạy lại; CRON_SECRET được chạy lại sau 30 giây', async () => {
  __resetForTests();
  const { fetchImpl, calls } = makeFetch({ graph: GRAPH_OK });
  const env = makeEnv({ FB_PAGE_ID: '123', FB_PAGE_TOKEN: 't' });
  const first = await runSync({ env, fetchImpl, now: 1_000_000 });
  assert.equal(first.inserted, 3);
  const n = calls.length;
  const second = await runSync({ env, fetchImpl, now: 1_000_000 + 60_000 });
  assert.equal(second.skipped, 'throttled');
  assert.equal(second.inserted, 0);
  assert.equal(calls.length, n, 'không được gọi mạng khi đang bị giới hạn');
  const forced = await runSync({ env, fetchImpl, now: 1_000_000 + 60_000, force: true });
  assert.equal(forced.skipped, undefined);
  assert.ok(calls.length > n);
});

test('nhiều lời gọi cùng lúc dùng chung một lượt chạy', async () => {
  __resetForTests();
  const { fetchImpl, calls } = makeFetch({ graph: GRAPH_OK });
  const env = makeEnv({ FB_PAGE_ID: '123', FB_PAGE_TOKEN: 't' });
  const [a, b, c] = await Promise.all([runSync({ env, fetchImpl }), runSync({ env, fetchImpl }), runSync({ env, fetchImpl })]);
  assert.equal(a.inserted, 3);
  assert.equal(b.inserted, 3);
  assert.equal(c.inserted, 3);
  assert.equal(calls.filter((x) => x.url.startsWith('https://graph.facebook.com/')).length, 1);
});

test('handler: chỉ nhận GET/POST, trả JSON không cache', async () => {
  __resetForTests();
  const headers = {};
  let code = 0;
  let body = null;
  const res = {
    setHeader: (k, v) => {
      headers[k] = v;
    },
    status(c) {
      code = c;
      return this;
    },
    json(b) {
      body = b;
      return this;
    },
  };
  await handler({ method: 'DELETE', headers: {} }, res);
  assert.equal(code, 405);
  await handler({ method: 'POST', headers: { host: 'ignisia.example', origin: 'https://ignisia.example' } }, res);
  assert.equal(code, 200);
  assert.equal(headers['Cache-Control'], 'no-store');
  assert.equal(typeof body.inserted, 'number');
});

test('handler: người lạ không có Origin hợp lệ bị chặn, cron có CRON_SECRET thì được qua', async () => {
  __resetForTests();
  const savedSecret = process.env.CRON_SECRET;
  const savedExtra = process.env.ALLOWED_ORIGINS;
  process.env.CRON_SECRET = 'bi-mat-thu-nghiem-0123456789';
  delete process.env.ALLOWED_ORIGINS;
  const make = () => {
    const out = { code: 0, body: null };
    return {
      out,
      res: {
        setHeader() {},
        status(c) { out.code = c; return this; },
        json(b) { out.body = b; return this; },
      },
    };
  };
  try {
    // không Origin, không Referer, không bí mật
    let r = make();
    await handler({ method: 'POST', headers: { host: 'ignisia.example' } }, r.res);
    assert.equal(r.out.code, 403);
    // Origin của trang khác
    r = make();
    await handler({ method: 'POST', headers: { host: 'ignisia.example', origin: 'https://ke-xau.example' } }, r.res);
    assert.equal(r.out.code, 403);
    // bí mật sai
    r = make();
    await handler({ method: 'GET', headers: { host: 'ignisia.example', authorization: 'Bearer sai-bi-mat' } }, r.res);
    assert.equal(r.out.code, 403);
    // bí mật đúng (cron) đi qua dù không có Origin
    __resetForTests();
    r = make();
    await handler({ method: 'GET', headers: { host: 'ignisia.example', authorization: 'Bearer bi-mat-thu-nghiem-0123456789' } }, r.res);
    assert.equal(r.out.code, 200);
    // chính trang web (Origin cùng host)
    __resetForTests();
    r = make();
    await handler({ method: 'POST', headers: { host: 'ignisia.example', origin: 'https://ignisia.example' } }, r.res);
    assert.equal(r.out.code, 200);
  } finally {
    if (savedSecret === undefined) delete process.env.CRON_SECRET;
    else process.env.CRON_SECRET = savedSecret;
    if (savedExtra !== undefined) process.env.ALLOWED_ORIGINS = savedExtra;
  }
});

test('isAllowedOrigin: cùng host, Referer thay Origin, tên miền khai thêm; thiếu cả hai thì chặn', () => {
  const h = { host: 'a.example' };
  assert.equal(isAllowedOrigin({ headers: { ...h, origin: 'https://a.example' } }, {}), true);
  assert.equal(isAllowedOrigin({ headers: { ...h, referer: 'https://a.example/bang-tin?x=1' } }, {}), true);
  assert.equal(isAllowedOrigin({ headers: { ...h, origin: 'https://b.example' } }, {}), false);
  assert.equal(isAllowedOrigin({ headers: { ...h, origin: 'https://b.example' } }, { ALLOWED_ORIGINS: 'https://b.example, https://c.example' }), true);
  assert.equal(isAllowedOrigin({ headers: h }, {}), false);
  assert.equal(isAllowedOrigin({ headers: { ...h, origin: 'khong-phai-url' } }, {}), false);
});

test('mapGraphPost: một bài chỉ giữ tối đa 20 ảnh', () => {
  const many = Array.from({ length: 35 }, (_, i) => ({ media: { image: { src: `https://scontent.fbcdn.net/${i}.jpg` } } }));
  const post = mapGraphPost({
    id: '9_9',
    message: 'Album dài',
    created_time: '2026-12-05T03:00:00+0000',
    permalink_url: 'https://www.facebook.com/ignisiaptnk/posts/pfbidlong',
    attachments: { data: [{ media_type: 'album', subattachments: { data: many } }] },
  });
  assert.equal(post.images.length, 20);
});

/* ------------------------------------------------------------------ phía trình duyệt */

function fakeSession() {
  const store = new Map();
  globalThis.sessionStorage = {
    getItem: (k) => (store.has(k) ? store.get(k) : null),
    setItem: (k, v) => store.set(k, String(v)),
    removeItem: (k) => store.delete(k),
  };
  return store;
}
const resp = (status, body) => ({ status, ok: status < 300, json: async () => (body === undefined ? Promise.reject(new Error('no json')) : body) });

test('requestSocialSync: true khi có bài mới; tự ngừng gọi khi máy chủ chưa cấu hình hoặc không có /api', async () => {
  let store = fakeSession();
  assert.equal(await requestSocialSync(async () => resp(200, { ok: true, configured: true, inserted: 2 })), true);
  assert.equal(await requestSocialSync(async () => resp(200, { ok: true, configured: true, inserted: 0 })), false);
  assert.equal(store.get(SYNC_OFF_KEY), undefined, 'cấu hình đúng thì không tắt');

  assert.equal(await requestSocialSync(async () => resp(200, { ok: true, configured: false, inserted: 0 })), false);
  assert.equal(store.get(SYNC_OFF_KEY), '1');
  let called = 0;
  assert.equal(
    await requestSocialSync(async () => {
      called += 1;
      return resp(200, { inserted: 5 });
    }),
    false
  );
  assert.equal(called, 0, 'đã tắt thì không gọi nữa');

  store = fakeSession();
  assert.equal(await requestSocialSync(async () => resp(404, {})), false);
  assert.equal(store.get(SYNC_OFF_KEY), '1');

  store = fakeSession();
  assert.equal(await requestSocialSync(async () => resp(200)), false, 'trả về không phải JSON (vite dev trả index.html)');
  assert.equal(store.get(SYNC_OFF_KEY), '1');

  store = fakeSession();
  assert.equal(
    await requestSocialSync(async () => {
      throw new Error('network down');
    }),
    false
  );
  assert.equal(store.get(SYNC_OFF_KEY), undefined, 'lỗi mạng thoáng qua thì lần sau thử lại');
  delete globalThis.sessionStorage;
});

test('Facebook Graph: bài trùng NỘI DUNG với bài đã có (link giả #fb_) thì không thêm lần nữa', async () => {
  __resetForTests();
  const graph = () => ({
    ok: true,
    status: 200,
    text: async () =>
      JSON.stringify({
        data: [
          { id: '1_a', message: 'Giáng sinh yêu thương cùng IGNISIA tặng quà cho các em nhỏ', created_time: '2025-12-20T10:00:00+0000', permalink_url: 'https://www.facebook.com/ignisiaptnk/posts/pfbidDUP1' },
          { id: '1_b', message: 'Bài thật sự mới về workshop mùa hè xanh của câu lạc bộ', created_time: '2026-12-06T10:00:00+0000', permalink_url: 'https://www.facebook.com/ignisiaptnk/posts/pfbidNEW2' },
        ],
      }),
  });
  const stored = [
    { platform: 'facebook_post', source_url: 'https://facebook.com/ignisiaptnk#fb_1a2b3c', posted_at: '2026-01-15T08:00:00Z', images: [], content: 'Giáng sinh yêu thương cùng IGNISIA tặng quà cho các em nhỏ' },
  ];
  const { fetchImpl, calls } = makeFetch({ graph, stored });
  const r = await runSync({ env: makeEnv({ FB_PAGE_ID: '1', FB_PAGE_TOKEN: 't' }), fetchImpl });
  assert.equal(r.ok, true);
  assert.equal(r.inserted, 1);
  const rows = JSON.parse(calls.find((c) => c.init.method === 'POST').init.body);
  assert.deepEqual(rows.map((x) => x.source_url), ['https://facebook.com/ignisiaptnk/posts/pfbidNEW2']);
});

test('Facebook Graph: đọc danh sách bài đã có bị lỗi thì vẫn thêm bài mới (không chặn cả đợt)', async () => {
  __resetForTests();
  const { fetchImpl } = makeFetch({ graph: GRAPH_OK, storedStatus: 500 });
  const r = await runSync({ env: makeEnv({ FB_PAGE_ID: '1', FB_PAGE_TOKEN: 't' }), fetchImpl });
  assert.equal(r.ok, true);
  assert.equal(r.inserted, 3);
});
