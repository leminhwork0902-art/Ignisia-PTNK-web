import test from 'node:test';
import assert from 'node:assert/strict';
import { campaignsOfOrg, findCampaignByName, findOrgForSponsor } from '../src/lib/crossLinks';
import { DARK_LOGO_IDS, logoToneOf } from '../src/data/logoTones';
import { getWorkshopMerchStatus } from '../src/lib/workshopStatus';

const CAMPS = [
  { id: 'ws-springlebell-2026', title: 'Workshop Giáng sinh “Springlebell”', code: 'SPRINGLEBELL26', sponsors: ['Công ty Ánh Dương', { name: 'Yola Center' }] },
  { id: 'camp-trian-2925', title: 'Tri ân thầy cô 2-9', code: 'TRIAN2925' },
  { id: 'camp-moc-2023', title: 'Chuyến đi Mộc', code: 'CHUYENDIMOC23' },
  { id: 'ws-solace-2024', title: 'Workshop Giáng sinh “Solace”', code: 'SOLACE24' },
  { id: 'ws-reverie-2025', title: 'Workshop thủ công “Reverie”', code: 'REVERIE25' },
];

test('crossLinks: tên chiến dịch khớp không phân biệt dấu, dấu câu và dấu ngoặc kép', () => {
  assert.equal(findCampaignByName('Workshop Giang sinh Springlebell', CAMPS).id, 'ws-springlebell-2026');
  assert.equal(findCampaignByName('springlebell26', CAMPS).id, 'ws-springlebell-2026', 'khớp theo mã');
  assert.equal(findCampaignByName('Tri an thay co 2-9', CAMPS).id, 'camp-trian-2925');
  assert.equal(findCampaignByName('Chiến dịch không có thật', CAMPS), null);
  assert.equal(findCampaignByName('ab', CAMPS), null, 'quá ngắn thì không đoán');
  assert.equal(findCampaignByName('', null), null);
});

test('crossLinks: tên kiểu "Workshop Solace (12/2024)" khớp chiến dịch có chữ đặc trưng, bỏ ngày trong ngoặc', () => {
  assert.equal(findCampaignByName('Workshop Solace (12/2024)', CAMPS).id, 'ws-solace-2024');
  assert.equal(findCampaignByName('Workshop Reverie (06/2025)', CAMPS).id, 'ws-reverie-2025');
  assert.equal(findCampaignByName('Workshop Pinocchia (12/2025)', CAMPS), null, 'chưa có chiến dịch này trong danh sách thử');
  assert.equal(findCampaignByName('Workshop (12/2025)', CAMPS), null, 'chỉ có từ chung thì không đoán');
});

test('crossLinks: tên ngắn chung chung không bị khớp nhầm vào tên dài', () => {
  assert.equal(findCampaignByName('Workshop', CAMPS), null);
  assert.equal(findCampaignByName('Tri an', CAMPS), null);
});

test('crossLinks: nhà tài trợ khớp tổ chức theo tên hoặc mã', () => {
  const orgs = [{ id: 'yola', name: 'Yola Center', code: 'YOLA' }, { id: 'amst', name: 'American Study', code: 'AMS' }];
  assert.equal(findOrgForSponsor('yola center', orgs).id, 'yola');
  assert.equal(findOrgForSponsor('YOLA', orgs).id, 'yola');
  assert.equal(findOrgForSponsor('American Study Vietnam', orgs).id, 'amst');
  assert.equal(findOrgForSponsor('Công ty lạ', orgs), null);
  assert.equal(findOrgForSponsor('ab', orgs), null);
});

test('crossLinks: chiến dịch của một tổ chức gộp theo tên liệt kê và theo nhà tài trợ, không trùng', () => {
  const org = { id: 'yola', name: 'Yola Center', code: 'YOLA', campaigns: ['Tri an thay co 2-9', 'Tri an thay co 2-9', 'Chiến dịch ma'] };
  const got = campaignsOfOrg(org, CAMPS).map((c) => c.id).sort();
  assert.deepEqual(got, ['camp-trian-2925', 'ws-springlebell-2026']);
  assert.deepEqual(campaignsOfOrg(null, CAMPS), []);
  assert.deepEqual(campaignsOfOrg({ id: 'x', name: 'Không ai biết' }, CAMPS), []);
});

test('logoTones: mặc định nền sáng, chỉ nền tối khi đánh dấu', () => {
  assert.equal(logoToneOf(null), 'light');
  assert.equal(logoToneOf({ id: 'a' }), 'light');
  assert.equal(logoToneOf({ id: 'a', logoTone: 'dark' }), 'dark');
  assert.equal(logoToneOf({ id: 'a', logo_tone: 'DARK' }), 'dark');
  assert.equal(logoToneOf({ id: 'a', logoTone: 'light' }), 'light');
  assert.ok(DARK_LOGO_IDS instanceof Set);
});

test('workshopStatus: Hết vé, Early Bird, Regular và Đã đóng cho workshop', () => {
  const ws = (extra) => getWorkshopMerchStatus({ itemType: 'merch_workshop', title: 'Workshop Xmas', category: 'Workshop', daysLeft: 10, ...extra }, '2026-12-13');
  assert.equal(ws({ soldOut: true }).code, 'sold_out');
  assert.equal(ws({ soldOut: true }).label.vi, 'Hết vé');
  assert.equal(ws({ ticketPhase: 'early_bird' }).code, 'early_bird');
  assert.equal(ws({ earlyBirdEndDate: '2026-12-20' }).code, 'early_bird');
  assert.equal(ws({ earlyBirdEndDate: '2026-12-01' }).code, 'regular');
  assert.equal(ws({ endDate: '2026-12-01', daysLeft: 0 }).code, 'closed');
  assert.equal(ws({ soldOut: true }).canRegister, false);
  assert.equal(ws({ ticketPhase: 'early_bird' }).canRegister, true);
  const merch = getWorkshopMerchStatus({ itemType: 'merch_workshop', title: 'Merch Wrapped in Wonder', category: 'Ấn phẩm & Merch', daysLeft: 5 }, '2026-12-13');
  assert.equal(merch.code, 'open');
  assert.equal(merch.label.vi, 'Đang mở Pre-order');
  const soldMerch = getWorkshopMerchStatus({ itemType: 'merch_workshop', title: 'Merch', category: 'Ấn phẩm & Merch', soldOut: true }, '2026-12-13');
  assert.equal(soldMerch.label.vi, 'Hết hàng');
});
