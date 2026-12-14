import test from 'node:test';
import assert from 'node:assert/strict';
import { MAX_RESULTS, cardFileName, displaySender, findMyTransactions, normalizeRef } from '../src/lib/myTransactions';
import { buildCampaignFaq } from '../src/lib/campaignFaq';

const tx = (id, note, extra = {}) => ({ id, date: '2026-11-20', type: 'IN', sender: 'Nguyễn Văn An', note, campaign: 'Quỹ chung', amount: 100000, ...extra });

const ALL = [
  tx('FT26338AB12', 'IGNISIA XMAS26 NGUYEN VAN AN'),
  tx('FT26339CD34', 'IGNISIA XMAS26 TRAN BICH', { date: '2026-11-21', sender: 'Trần Bích' }),
  tx('FT26340EF56', 'IGNISIA UNG HO LE HOA', { date: '2026-11-22', sender: 'Lê Hoa' }),
  tx('OUT1', 'Mua vật liệu', { type: 'OUT' }),
];

test('myTransactions: chuẩn hóa bỏ dấu, khoảng trắng, dấu gạch', () => {
  assert.equal(normalizeRef(' FT 26338-ab12 '), 'ft26338ab12');
  assert.equal(normalizeRef('Nguyễn Đình'), 'nguyendinh');
  assert.equal(normalizeRef(null), '');
});

test('myTransactions: gõ ngắn hơn 6 ký tự thì chưa tìm', () => {
  assert.equal(findMyTransactions(ALL, 'FT263').status, 'short');
  assert.equal(findMyTransactions(ALL, '').status, 'short');
  assert.equal(findMyTransactions(ALL, '  a b ').status, 'short');
});

test('myTransactions: tìm đúng theo số tham chiếu, bất kể hoa thường và dấu cách', () => {
  const r = findMyTransactions(ALL, 'ft 26338 ab12');
  assert.equal(r.status, 'ok');
  assert.deepEqual(r.rows.map((x) => x.id), ['FT26338AB12']);
});

test('myTransactions: tìm theo nội dung có họ tên, không phân biệt dấu', () => {
  const r = findMyTransactions(ALL, 'ignisia xmas26 Trần Bích');
  assert.equal(r.status, 'ok');
  assert.deepEqual(r.rows.map((x) => x.id), ['FT26339CD34']);
});

test('myTransactions: mã chung của chiến dịch không đủ để nhận ra một người', () => {
  const r = findMyTransactions(ALL, 'IGNISIA XMAS26', { genericCodes: ['IGNISIA XMAS26'] });
  assert.equal(r.status, 'generic');
  assert.equal(findMyTransactions(ALL, 'xmas26', { genericCodes: ['IGNISIA XMAS26'] }).status, 'generic', 'mã gõ thiếu phần đầu cũng là mã chung');
});

test('myTransactions: khớp quá nhiều khoản thì yêu cầu gõ dài hơn, không liệt kê hết', () => {
  const many = Array.from({ length: MAX_RESULTS + 2 }, (_, i) => tx(`REF${i}000`, `IGNISIA UNG HO NGUOI ${i}`));
  const r = findMyTransactions(many, 'ignisia ung ho');
  assert.equal(r.status, 'many');
  assert.equal(r.rows.length, 0);
  assert.equal(r.total, MAX_RESULTS + 2);
});

test('myTransactions: khoản chi và giao dịch không khớp không bị trả về', () => {
  assert.equal(findMyTransactions(ALL, 'Mua vật liệu').status, 'none', 'chỉ tìm khoản thu');
  assert.equal(findMyTransactions(ALL, 'khongcogiherrr').status, 'none');
  assert.equal(findMyTransactions(null, 'abcdefg').status, 'none');
});

test('myTransactions: nhiều khoản khớp thì khoản mới nhất đứng trước; số tham chiếu được ưu tiên hơn nội dung', () => {
  const rows = [tx('AAA111', 'IGNISIA LE HOA', { date: '2026-10-01' }), tx('BBB222', 'IGNISIA LE HOA', { date: '2026-12-01' })];
  const r = findMyTransactions(rows, 'ignisia le hoa');
  assert.deepEqual(r.rows.map((x) => x.id), ['BBB222', 'AAA111']);
  const withRef = [tx('ZZZ999', 'khong lien quan'), tx('YYY888', 'ZZZ999 trong noi dung')];
  assert.deepEqual(findMyTransactions(withRef, 'zzz999').rows.map((x) => x.id), ['ZZZ999']);
});

test('myTransactions: tên người chuyển được che, tên đã che sẵn thì giữ nguyên; tên file thiệp an toàn', () => {
  assert.equal(displaySender('Nguyễn Văn An'), 'Nguyễn V** A');
  assert.equal(displaySender('Nguyễn V** A'), 'Nguyễn V** A');
  assert.equal(displaySender(''), 'Ẩn danh');
  assert.equal(cardFileName('2026-11-20'), 'cam-on-ignisia-2026-11-20.png');
  assert.equal(cardFileName('../../x'), 'cam-on-ignisia-ung-ho.png', 'ký tự lạ bị bỏ hết');
  assert.equal(cardFileName(''), 'cam-on-ignisia-ung-ho.png');
});

const trLang = (lang) => (vi, en, zh) => ({ vi, en, zh })[lang];
const base = { code: 'IGNISIA XMAS26', goal: 5000000, daysLeft: 12 };

test('campaignFaq: chiến dịch đang mở có hướng dẫn ủng hộ kèm mã, mục tiêu và nơi xem tiền', () => {
  const items = buildCampaignFaq({ campaign: base, tr: trLang('vi'), isEnded: false, isCompanion: false, hasReport: false });
  const ids = items.map((i) => i.id);
  assert.deepEqual(ids, ['how', 'goal', 'where', 'late', 'card', 'join', 'more']);
  assert.match(items[0].a, /IGNISIA XMAS26/);
  assert.match(items[1].a, /còn 12 ngày/);
  assert.doesNotMatch(items.map((i) => i.a).join(' '), /hồ sơ nghiệm thu/i, 'chưa có hồ sơ thì không nhắc tới');
});

test('campaignFaq: đã kết thúc, đồng hành truyền thông và có hồ sơ nghiệm thu đều khác nhau', () => {
  const ended = buildCampaignFaq({ campaign: base, tr: trLang('vi'), isEnded: true, isCompanion: false, hasReport: true, hasExpenseBreakdown: true });
  assert.match(ended[0].q, /đã kết thúc/);
  assert.match(ended.find((i) => i.id === 'where').a, /hồ sơ nghiệm thu/);
  assert.match(ended.find((i) => i.id === 'where').a, /cơ cấu chi/);
  assert.doesNotMatch(ended.find((i) => i.id === 'goal').a, /còn \d+ ngày/);
  const media = buildCampaignFaq({ campaign: base, tr: trLang('vi'), isEnded: false, isCompanion: true, hasReport: false });
  assert.deepEqual(media.map((i) => i.id), ['how', 'join', 'more']);
  assert.match(media[0].a, /không mở mã QR/);
});

test('campaignFaq: đủ 3 ngôn ngữ, bản en không còn tiếng Việt, bản zh có chữ Hán', () => {
  for (const scenario of [
    { isEnded: false, isCompanion: false, hasReport: false },
    { isEnded: true, isCompanion: false, hasReport: true, hasExpenseBreakdown: true },
    { isEnded: false, isCompanion: true, hasReport: false },
  ]) {
    const vi = buildCampaignFaq({ campaign: base, tr: trLang('vi'), ...scenario });
    const en = buildCampaignFaq({ campaign: base, tr: trLang('en'), ...scenario });
    const zh = buildCampaignFaq({ campaign: base, tr: trLang('zh'), ...scenario });
    assert.equal(vi.length, en.length);
    assert.equal(vi.length, zh.length);
    vi.forEach((v, i) => {
      assert.notEqual(en[i].q, v.q);
      assert.notEqual(en[i].a, v.a);
      assert.doesNotMatch(en[i].q + en[i].a, /[àáảãạăâđêôơưÀÁẢÃẠĂÂĐÊÔƠƯ]/, `${v.id} en còn tiếng Việt`);
      assert.match(zh[i].q + zh[i].a, /[一-鿿]/);
      assert.ok(v.q.length > 5 && v.a.length > 20);
    });
  }
});

test('campaignFaq: không bao giờ nhắc số điện thoại hay hứa điều ngoài dữ liệu', () => {
  const items = buildCampaignFaq({ campaign: base, tr: trLang('vi'), isEnded: false, isCompanion: false, hasReport: true });
  const text = items.map((i) => `${i.q} ${i.a}`).join(' ');
  assert.doesNotMatch(text, /(?:\+?84|0)(?:[\s.\-]?\d){8,10}/);
  assert.match(items.find((i) => i.id === 'more').a, /không công bố số điện thoại|không đăng số điện thoại/);
});
