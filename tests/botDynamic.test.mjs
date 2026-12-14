// Bé Lửa (Lượt 4): ngữ cảnh động (vé, sao kê mới nhất) và quy tắc không đăng số điện thoại cá nhân.
import test from 'node:test';
import assert from 'node:assert/strict';
import { buildServerContext, normalizeSnapshot, ticketStatusText } from '../src/lib/chatKnowledge';
import { matchFaq } from '../src/data/chatbotFaq';
import { CLUB_CONFIG } from '../src/data/clubConfig';

const TODAY = '2026-12-13';
const raw = (details = {}, tx = []) => ({
  campaigns: [
    { id: 'w1', title: 'Workshop Làm Nến', code: 'NEN26', category: 'Workshop', location: 'PTNK', goal: 0, raised: 0, supporters: 0, days_left: 9, summary: '', created_at: '2026-12-01T00:00:00Z' },
  ],
  settings: [{ config: { campaignDetailsById: { w1: { itemType: 'merch_workshop', eventDate: '2026-12-20', endDate: '2026-12-19', ...details } } } }],
  schedule: [],
  transactions: tx,
  members: [],
  posts: [],
});
const ctx = (r) => buildServerContext({ snapshot: normalizeSnapshot(r, TODAY), question: 'xin chào', lang: 'vi' });

test('ngữ cảnh: workshop hết vé được ghi rõ để Bé Lửa không hẹn đăng ký', () => {
  const text = ctx(raw({ soldOut: true }));
  assert.match(text, /HẾT VÉ/);
});

test('ngữ cảnh: Early Bird còn hạn và vé Regular được ghi đúng', () => {
  assert.match(ctx(raw({ ticketPhase: 'early_bird', earlyBirdEndDate: '2026-12-15' })), /Early Bird đến 2026-12-15/);
  assert.match(ctx(raw({ ticketPhase: 'regular' })), /vé Regular/);
  assert.equal(ticketStatusText({ earlyBirdEndDate: '2026-12-10' }, TODAY), '', 'Early Bird quá hạn thì không báo là còn mở');
});

test('ngữ cảnh: ghi ngày giao dịch mới nhất của sao kê, không có ngày thì không bịa', () => {
  const withDate = ctx(raw({}, [
    { tx_type: 'IN', amount: 100000, tx_date: '2026-12-01' },
    { tx_type: 'OUT', amount: 20000, tx_date: '2026-12-09T08:00:00Z' },
  ]));
  assert.match(withDate, /Giao dịch mới nhất trong sao kê: ngày 2026-12-09/);
  const noDate = ctx(raw({}, [{ tx_type: 'IN', amount: 100000 }]));
  assert.ok(!/Giao dịch mới nhất/.test(noDate));
});

test('không đăng số điện thoại cá nhân: cấu hình, ngữ cảnh máy chủ và câu trả lời liên hệ đều sạch', () => {
  assert.deepEqual(CLUB_CONFIG.executiveContacts, []);
  const snap = normalizeSnapshot({ ...raw(), settings: [{ config: { executiveContacts: [{ name: 'A', role: 'Chủ nhiệm', phone: '0912345678' }] } }] }, TODAY);
  assert.deepEqual(snap.club.executiveContacts, []);
  const text = buildServerContext({ snapshot: snap, question: 'cho mình xin số điện thoại liên hệ ban điều hành', lang: 'vi' });
  assert.ok(!/0912345678/.test(text));
  assert.match(text, /không đăng số điện thoại cá nhân/);
  for (const lang of ['vi', 'en', 'zh']) {
    const reply = matchFaq(lang === 'vi' ? 'liên hệ ban điều hành' : lang === 'en' ? 'how to contact the club' : '怎么联系社团', lang, { clubConfig: { ...CLUB_CONFIG, executiveContacts: [{ name: 'A', phone: '0912345678' }] } });
    if (reply) {
      const answer = typeof reply === 'string' ? reply : reply.answer || reply.text || '';
      assert.ok(!/0912345678|09\d{8}/.test(answer), `câu trả lời liên hệ (${lang}) không có số điện thoại`);
    }
  }
});

test('bài đăng hoặc nội dung chiến dịch có số điện thoại cá nhân thì Bé Lửa vẫn không nhìn thấy số đó', () => {
  const r = raw();
  r.posts = [{ platform: 'facebook', title: 'Workshop sắp diễn ra', content: 'Liên hệ bạn Hoa 0912 345 678 hoặc +84 987 654 321 để đăng ký nhé.', source_url: 'https://facebook.com/x', posted_at: '2026-12-10T00:00:00Z' }];
  r.settings = [{ config: { campaignDetailsById: { w1: { storyContent: 'Gọi 0903-111-222 để biết thêm.', itemType: 'workshop' } } } }];
  const text = buildServerContext({ snapshot: normalizeSnapshot(r, TODAY), question: 'bài đăng mới nhất của câu lạc bộ là gì, workshop làm nến', lang: 'vi' });
  assert.ok(!/0912|987 654|0903|\+84/.test(text), text);
  assert.match(text, /số điện thoại đã ẩn/);
  assert.match(text, /Workshop sắp diễn ra/, 'phần còn lại của bài đăng vẫn giữ');
});

test('che SĐT không làm hỏng số tiền, ngày tháng, mã chiến dịch', async () => {
  const { redactPhones } = await import('../src/lib/chatText');
  const s = 'Mục tiêu 20.000.000 VNĐ, đã quyên 1.500.000 VNĐ, hạn 2026-12-19, mã NEN26, tài khoản PSG2624919500000028';
  assert.equal(redactPhones(s), s);
});
