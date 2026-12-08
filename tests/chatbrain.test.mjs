import test from 'node:test';
import assert from 'node:assert/strict';
import { takeQuota, fetchBotKnowledge, buildKnowledgeContext, attachDynamicContent, mergedIntro, GUEST_DAILY_LIMIT, MEMBER_DAILY_LIMIT } from '../src/lib/chatBrain';
import { FAQ_SEED } from '../src/data/faqSeed';
import { redactSensitive } from '../src/lib/chatText';
import { buildServerContext, normalizeSnapshot, recruitLines } from '../src/lib/chatKnowledge';

const okJson = (body) => async () => ({ ok: true, json: async () => body });

test('hạn mức mặc định khớp lời hứa với người dùng: 15 khách, 40 thành viên', () => {
  assert.equal(GUEST_DAILY_LIMIT, 15);
  assert.equal(MEMBER_DAILY_LIMIT, 40);
});

test('takeQuota: gọi đúng hàm RPC, gửi token người dùng, trả kết quả chuẩn hóa', async () => {
  let seen;
  const fetchImpl = async (url, init) => {
    seen = { url, init };
    return { ok: true, json: async () => ({ allowed: true, used: 3, limit: 40, member: true }) };
  };
  const r = await takeQuota({ url: 'https://x.supabase.co/', anonKey: 'ANON', token: 'USERJWT', guestKey: 'abc', fetchImpl });
  assert.deepEqual(r, { allowed: true, used: 3, limit: 40, member: true });
  assert.equal(seen.url, 'https://x.supabase.co/rest/v1/rpc/chat_quota_take');
  assert.equal(seen.init.headers.Authorization, 'Bearer USERJWT');
  assert.equal(seen.init.headers.apikey, 'ANON');
  assert.deepEqual(JSON.parse(seen.init.body), { p_guest_key: 'abc', p_guest_limit: 15, p_member_limit: 40 });
});

test('takeQuota: khách không có token dùng khóa anon; lỗi / sai dạng trả null (không chặn người dùng)', async () => {
  let auth;
  await takeQuota({ url: 'https://x.co', anonKey: 'ANON', fetchImpl: async (u, i) => { auth = i.headers.Authorization; return { ok: true, json: async () => ({ allowed: false, used: 15, limit: 15, member: false }) }; } });
  assert.equal(auth, 'Bearer ANON');
  assert.equal(await takeQuota({ url: 'https://x.co', anonKey: 'A', fetchImpl: async () => ({ ok: false, status: 404 }) }), null);
  assert.equal(await takeQuota({ url: 'https://x.co', anonKey: 'A', fetchImpl: okJson({ foo: 1 }) }), null);
  assert.equal(await takeQuota({ url: 'https://x.co', anonKey: 'A', fetchImpl: async () => { throw new Error('net'); } }), null);
  assert.equal(await takeQuota({ url: '', anonKey: 'A' }), null);
});

test('fetchBotKnowledge: chỉ đọc mục đã xuất bản; mỗi nguồn lỗi chỉ làm nguồn đó null', async () => {
  const urls = [];
  const fetchImpl = async (u) => {
    urls.push(u);
    if (u.includes('/bot_notes')) return { ok: false, status: 404 };
    if (u.includes('/faq')) return { ok: true, json: async () => [{ id: 'x' }] };
    return { ok: true, json: async () => [{ key: 'recruit', value: { open: true } }] };
  };
  const k = await fetchBotKnowledge({ url: 'https://x.co', anonKey: 'A', fetchImpl });
  assert.equal(k.notes, null);
  assert.equal(k.faq.length, 1);
  assert.equal(k.content.length, 1);
  assert.ok(urls.every((u) => u.includes('status=eq.published') || u.includes('site_content')), 'faq và bot_notes phải lọc status=published');
});

test('buildKnowledgeContext: đưa câu FAQ liên quan vào ngữ cảnh, theo ngôn ngữ người hỏi', () => {
  const lines = buildKnowledgeContext({ knowledge: null, seedFaq: FAQ_SEED, question: 'Mỗi tuần phải dành bao nhiêu thời gian cho câu lạc bộ?', lang: 'vi' });
  const text = lines.join('\n');
  assert.match(text, /Câu hỏi thường gặp liên quan/);
  assert.match(text, /3 đến 4 tiếng/);
  const en = buildKnowledgeContext({ knowledge: null, seedFaq: FAQ_SEED, question: 'how many hours per week do I need to give the club', lang: 'en' }).join('\n');
  assert.match(en, /3 to 4 hours/);
});

test('buildKnowledgeContext: mục "chỉ thành viên" và ghi chú nháp không lộ cho khách', () => {
  const knowledge = {
    faq: [
      { id: 'm1', category: 'x', q: { vi: 'Quy trình duyệt bài nội bộ là gì' }, a: { vi: 'BÍ MẬT NỘI BỘ' }, kw: '', audience: 'member', status: 'published' },
      { id: 'p1', category: 'x', q: { vi: 'Quy trình công khai là gì' }, a: { vi: 'công khai' }, kw: '', audience: 'public', status: 'published' },
    ],
    notes: [{ id: 'n1', title: 'Quy trình duyệt bài nội bộ', body: 'NỘI DUNG RIÊNG', audience: 'member' }],
  };
  const guest = buildKnowledgeContext({ knowledge, question: 'Quy trình duyệt bài nội bộ là gì', member: false }).join('\n');
  assert.ok(!guest.includes('BÍ MẬT') && !guest.includes('NỘI DUNG RIÊNG'));
  const mem = buildKnowledgeContext({ knowledge, question: 'Quy trình duyệt bài nội bộ là gì', member: true }).join('\n');
  assert.match(mem, /BÍ MẬT NỘI BỘ/);
  assert.match(mem, /NỘI DUNG RIÊNG/);
});

test('tình trạng tuyển: mặc định ĐÓNG và không đưa link; mở thì có link và hạn', () => {
  const closed = recruitLines(undefined, 'vi').join('\n');
  assert.match(closed, /ĐANG ĐÓNG/);
  assert.ok(!/me-qr\.com\/9ih18ya5/.test(closed), 'không đưa link đăng ký khi đơn đóng');
  const open = recruitLines({ open: true, formUrl: 'https://example.com/form', deadline: '2026-12-31' }, 'vi').join('\n');
  assert.match(open, /ĐANG MỞ/);
  assert.match(open, /https:\/\/example\.com\/form/);
  const bad = recruitLines({ open: true, formUrl: 'javascript:alert(1)' }, 'vi').join('\n');
  assert.ok(!/javascript:/.test(bad));
});

test('nội dung động: bản sửa hợp lệ ghi đè INTRO, sai kiểu bị bỏ qua', () => {
  const base = mergedIntro([]);
  assert.deepEqual(base.lead, mergedIntro(null).lead);
  const edited = mergedIntro([{ key: 'intro.lead', value: { vi: 'Lời mới', en: 'New', zh: '新' } }]);
  assert.equal(edited.lead.vi, 'Lời mới');
  const broken = mergedIntro([{ key: 'intro.lead', value: 123 }]);
  assert.equal(broken.lead.vi, base.lead.vi);
});

test('attachDynamicContent đưa INTRO đã sửa và tình trạng tuyển vào snapshot', () => {
  const snap = normalizeSnapshot({ campaigns: [], settings: [], schedule: [], transactions: [], members: [], posts: [] });
  const out = attachDynamicContent(snap, { content: [{ key: 'recruit', value: { open: true, formUrl: 'https://a.co/f' } }, { key: 'intro.lead', value: { vi: 'XIN CHÀO MỚI', en: 'x', zh: 'y' } }] });
  assert.equal(out.recruit.open, true);
  assert.equal(out.intro.lead.vi, 'XIN CHÀO MỚI');
  const ctx = buildServerContext({ snapshot: out, question: 'làm sao để tham gia câu lạc bộ', lang: 'vi' });
  assert.match(ctx, /ĐANG MỞ/);
});

test('redactSensitive: che email, SĐT, dãy số dài, mật khẩu/OTP; giữ email CLB và số tiền', () => {
  assert.equal(redactSensitive('mail a.b@gmail.com'), 'mail [email đã ẩn]');
  assert.equal(redactSensitive('ignisia@x.vn', ['ignisia@x.vn']), 'ignisia@x.vn');
  assert.match(redactSensitive('gọi 0912 345 678 nhé'), /\[số điện thoại đã ẩn\]/);
  assert.match(redactSensitive('stk 1234567890123'), /\[dãy số đã ẩn\]/);
  assert.match(redactSensitive('mật khẩu của tôi là abc12345'), /\[đã ẩn\]/);
  assert.match(redactSensitive('OTP: 123456'), /\[đã ẩn\]/);
  assert.equal(redactSensitive('ủng hộ 500.000đ mã IGN12345'), 'ủng hộ 500.000đ mã IGN12345');
});
