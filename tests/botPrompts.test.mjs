// Bé Lửa (Lượt 4): gợi ý nhanh theo tình hình, dòng hạn mức, nhận biết "chưa trả lời được", và gửi câu hỏi cho CLB.
import test from 'node:test';
import assert from 'node:assert/strict';
import { FAQ_SEED } from '../src/data/faqSeed';
import { matchFaq } from '../src/data/chatbotFaq';
import { createFaqEngine, visibleFaq } from '../src/lib/faqEngine';
import { CLUB_CONFIG } from '../src/data/clubConfig';
import { RECRUIT_DEFAULT } from '../src/data/introContent';
import { PROMPT_IDS, QUICK_PROMPT_COUNT, buildQuickPrompts, looksUnanswered, pickPromptIds, promptLabel, promptText, quotaLine } from '../src/lib/botPrompts';
import { buildClubQuestionPayload, clubQuestionErrorKey, normalizeContact, submitClubQuestion, validateClubQuestion } from '../src/lib/clubQuestion';

const TODAY = '2026-12-13';
const workshop = (over = {}) => ({ id: 'w1', title: 'Workshop Springlebell', category: 'Workshop', itemType: 'merch_workshop', endDate: '2026-12-19', eventDate: '2026-12-20', daysLeft: 6, ...over });
const SCENARIOS = {
  'không có chiến dịch nào': { campaigns: [], recruit: RECRUIT_DEFAULT },
  'workshop đang mở': { campaigns: [workshop()], recruit: RECRUIT_DEFAULT },
  'workshop hết vé': { campaigns: [workshop({ soldOut: true })], recruit: RECRUIT_DEFAULT },
  'workshop đã đóng': { campaigns: [workshop({ endDate: '2026-12-01', eventDate: '2026-12-05', daysLeft: 0 })], recruit: RECRUIT_DEFAULT },
  'chiến dịch thường đang mở': { campaigns: [{ id: 'p1', title: 'Mùa Đông Ấm', category: 'Chiến dịch', itemType: 'project', endDate: '2026-12-30', daysLeft: 17 }], recruit: RECRUIT_DEFAULT },
  'đang tuyển thành viên': { campaigns: [workshop()], recruit: { ...RECRUIT_DEFAULT, open: true, formUrl: 'https://forms.example.com/x' } },
};
const engine = createFaqEngine(visibleFaq(FAQ_SEED, { member: false }));

test('luôn đúng 6 gợi ý, không trùng, mọi tình huống', () => {
  assert.equal(QUICK_PROMPT_COUNT, 6);
  for (const [name, ctx] of Object.entries(SCENARIOS)) {
    const ids = pickPromptIds({ ...ctx, today: TODAY });
    assert.equal(ids.length, 6, name);
    assert.equal(new Set(ids).size, 6, name);
    assert.ok(ids.every((id) => PROMPT_IDS.includes(id)), name);
    assert.ok(ids.includes('donate') && ids.includes('balance'), `${name}: luôn có cách ủng hộ và số dư`);
  }
});

test('gợi ý đổi theo tình hình: workshop mở thì có đăng ký + thêm lịch; hết vé hoặc đã đóng thì không', () => {
  const ids = (n) => pickPromptIds({ ...SCENARIOS[n], today: TODAY });
  assert.ok(ids('workshop đang mở').includes('workshopJoin') && ids('workshop đang mở').includes('calendar'));
  assert.ok(!ids('workshop hết vé').includes('workshopJoin'), 'hết vé không mời đăng ký');
  assert.ok(!ids('workshop đã đóng').includes('workshopJoin'));
  assert.ok(ids('chiến dịch thường đang mở').includes('openCampaigns'));
  assert.ok(ids('đang tuyển thành viên').includes('recruitHow'));
  assert.ok(ids('không có chiến dịch nào').includes('recruitOpen'), 'chưa tuyển thì hỏi "đang tuyển không"');
});

test('mọi gợi ý, mọi tình huống, cả 3 ngôn ngữ đều có đáp án ngay (không tốn lượt AI)', () => {
  const ctxFor = (c) => ({ clubConfig: CLUB_CONFIG, stats: { totalIn: 1, totalOut: 1, balance: 0 }, campaigns: c.campaigns, recruit: c.recruit });
  const bad = [];
  for (const lang of ['vi', 'en', 'zh']) {
    for (const [name, c] of Object.entries(SCENARIOS)) {
      for (const p of buildQuickPrompts(lang, { ...c, today: TODAY })) {
        assert.ok(p.label.length > 1 && p.label.length <= 24, `nhãn quá dài hoặc trống: ${p.label}`);
        const quick = matchFaq(p.text, lang, ctxFor(c));
        const d = engine.decide(p.text);
        const direct = d.kind === 'direct';
        if (!quick && !direct) bad.push(`${lang} | ${name} | ${p.id}: ${p.text}`);
      }
    }
  }
  assert.deepEqual(bad, []);
});

test('nhãn gợi ý đủ 3 ngôn ngữ: tiếng Anh không dấu tiếng Việt, tiếng Trung có chữ Hán', () => {
  const VI = /[ăâđêôơưàáạảãèéẹẻẽìíịỉĩòóọỏõùúụủũỳýỵỷỹ]/i;
  for (const id of PROMPT_IDS) {
    assert.ok(!VI.test(promptLabel(id, 'en')) && !VI.test(promptText(id, 'en')), id);
    assert.ok(/[一-鿿]/.test(promptLabel(id, 'zh')) && /[一-鿿]/.test(promptText(id, 'zh')), id);
    assert.notEqual(promptLabel(id, 'vi'), promptLabel(id, 'en'));
  }
});

const tr = (vi, en, zh) => ({ vi, en, zh });
test('dòng hạn mức: có số thật thì nói còn bao nhiêu, chưa biết thì nói mức mặc định (15 khách, 40 thành viên)', () => {
  const t = (lang) => (vi, en, zh) => ({ vi, en, zh })[lang];
  assert.equal(quotaLine({ used: 3, limit: 15 }, t('vi')), 'Còn 12/15 lượt hỏi AI hôm nay');
  assert.equal(quotaLine({ used: 20, limit: 15 }, t('vi')), 'Còn 0/15 lượt hỏi AI hôm nay', 'không bao giờ âm');
  assert.equal(quotaLine({ used: 1, limit: 40 }, t('en')), '39/40 AI questions left today');
  assert.match(quotaLine({ used: 1, limit: 40 }, t('zh')), /39\/40/);
  assert.match(quotaLine(null, t('vi')), /15 lượt.*40 lượt/);
  assert.match(quotaLine(null, t('en')), /15.*40/);
  assert.match(quotaLine(null, t('zh')), /15.*40/);
  void tr;
});

test('looksUnanswered: nhận ra câu "chưa có thông tin" ở 3 ngôn ngữ, không nhầm câu trả lời bình thường', () => {
  assert.ok(looksUnanswered('Mình chưa có thông tin về việc này.'));
  assert.ok(looksUnanswered("I don't have information about that yet."));
  assert.ok(looksUnanswered('我暂时没有这方面的信息。'));
  assert.ok(!looksUnanswered('Workshop diễn ra ngày 20/12/2026 tại Hội trường lầu 5.'));
  assert.ok(!looksUnanswered('The workshop takes place on 20 December.'));
  assert.ok(!looksUnanswered(''));
});

/* ------------------------------------------------------------------ gửi câu hỏi cho CLB */

test('câu hỏi gửi CLB: chuẩn hóa liên hệ, bắt buộc đồng ý khi có liên hệ, không bắt buộc liên hệ', () => {
  assert.equal(normalizeContact(' Abc@Example.COM '), 'abc@example.com');
  assert.equal(normalizeContact('0912 345-678'), '0912345678');
  assert.equal(normalizeContact(''), '');
  assert.equal(validateClubQuestion({ question: 'ab' }).errors.question, 'required');
  assert.ok(validateClubQuestion({ question: 'Khi nào mở đơn tuyển?' }).ok, 'không có liên hệ vẫn gửi được');
  assert.equal(validateClubQuestion({ question: 'Khi nào mở đơn tuyển?', contact: 'a@b.co' }).errors.consent, 'consent');
  assert.ok(validateClubQuestion({ question: 'Khi nào mở đơn tuyển?', contact: 'a@b.co', consent: true }).ok);
  assert.equal(validateClubQuestion({ question: 'Khi nào mở đơn tuyển?', contact: '12', consent: true }).errors.contact, 'contact');
  assert.equal(validateClubQuestion({ question: 'Khi nào mở đơn tuyển?', contact: 'khong-phai-email@', consent: true }).errors.contact, 'contact');
});

test('câu hỏi gửi CLB: che số điện thoại, email lạ và mật khẩu trong câu hỏi; chỉ gửi liên hệ khi có đồng ý', () => {
  const p = buildClubQuestionPayload({ question: 'Mình là 0912 345 678, email x@gmail.com, mật khẩu của mình là Abc12345. Khi nào tuyển?', contact: '', consent: true }, 'en', ['ignisia@ptnk.edu.vn']);
  assert.ok(!/0912|x@gmail|Abc12345/.test(p.question), p.question);
  assert.equal(p.lang, 'en');
  assert.ok(!('contact' in p) && !('consent' in p), 'không có liên hệ thì không gửi consent');
  const q = buildClubQuestionPayload({ question: 'Hỏi gì đó', contact: 'A@B.co', consent: false });
  assert.equal(q.contact, 'a@b.co');
  assert.equal(q.consent, false, 'không đồng ý thì gửi false (máy chủ sẽ từ chối)');
  assert.equal(buildClubQuestionPayload({ question: 'x'.repeat(900) }).question.length, 500);
});

test('submitClubQuestion: gọi đúng hàm, báo lỗi theo mã, không gọi khi dữ liệu sai', async () => {
  const calls = [];
  const ok = { rpc: async (n, a) => { calls.push([n, a]); return { error: null }; } };
  assert.deepEqual(await submitClubQuestion(ok, { question: 'Khi nào mở đơn tuyển?' }, 'vi'), { ok: true });
  assert.equal(calls.length, 1);
  assert.equal(calls[0][0], 'club_question_submit');
  assert.equal(calls[0][1].p.lang, 'vi');
  const bad = await submitClubQuestion(ok, { question: '' }, 'vi');
  assert.equal(bad.ok, false);
  assert.equal(bad.error, 'invalid');
  assert.equal(calls.length, 1, 'dữ liệu sai thì không gọi máy chủ');
  const tooMany = { rpc: async () => ({ error: { message: 'too_many' } }) };
  assert.equal((await submitClubQuestion(tooMany, { question: 'Câu hỏi hợp lệ' })).error, 'too_many');
  const missing = { rpc: async () => ({ error: { code: 'PGRST202', message: 'Could not find the function' } }) };
  assert.equal((await submitClubQuestion(missing, { question: 'Câu hỏi hợp lệ' })).error, 'missing');
  const net = { rpc: async () => { throw new Error('Failed to fetch'); } };
  assert.equal((await submitClubQuestion(net, { question: 'Câu hỏi hợp lệ' })).error, 'network');
  assert.equal((await submitClubQuestion(null, { question: 'Câu hỏi hợp lệ' })).error, 'missing');
  assert.equal(clubQuestionErrorKey({ message: 'no_consent' }), 'consent');
  assert.equal(clubQuestionErrorKey({ message: 'invalid_contact' }), 'contact');
});
