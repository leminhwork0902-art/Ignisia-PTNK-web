// Các tính năng bổ sung: phân trang, tìm khoản ủng hộ, lĩnh vực, nhóm chi, danh sách sự kiện, đồng hành gây quỹ.
import test from 'node:test';
import assert from 'node:assert/strict';
import { pageButtons, paginate } from '../src/lib/pager.js';
import { daysAgo, filterDonations, recentDonations } from '../src/lib/donations.js';
import { CAMPAIGN_CAUSES, campaignCauses, cleanCauses, countCauses, relatedCampaigns } from '../src/lib/campaignCauses.js';
import { EXPENSE_GROUPS, summarizeExpenseGroups } from '../src/lib/expenseGroups.js';
import { buildEventList, filterEvents, readSavedEvents, toggleSavedEvent } from '../src/lib/eventList.js';
import { MESSAGE_MAX, companionCampaigns, companionLink, companionPost, companionPreset } from '../src/lib/companion.js';
import { buildCampaignPayload, buildFormFromCampaign } from '../src/lib/campaignForm.js';
import { INITIAL_CAMPAIGNS as SEED } from '../src/data/campaigns.js';

test('pager: cắt trang, kéo trang lạ về phạm vi, dữ liệu rỗng không vỡ', () => {
  const list = Array.from({ length: 23 }, (_, i) => i + 1);
  assert.deepEqual(paginate(list, 3, 10), { rows: [21, 22, 23], page: 3, pages: 3, total: 23, from: 21, to: 23 });
  assert.equal(paginate(list, 99, 10).page, 3);
  assert.equal(paginate(list, 'x', 10).page, 1);
  assert.deepEqual(paginate(null, 1, 10), { rows: [], page: 1, pages: 1, total: 0, from: 0, to: 0 });
});

test('pager: nút số trang có đầu, cuối, quanh trang hiện tại và chỗ bỏ qua', () => {
  assert.deepEqual(pageButtons(1, 4), [1, 2, 3, 4]);
  assert.deepEqual(pageButtons(1, 10), [1, 2, 'gap', 10]);
  assert.deepEqual(pageButtons(5, 10), [1, 'gap', 4, 5, 6, 'gap', 10]);
  assert.deepEqual(pageButtons(4, 10), [1, 2, 3, 4, 5, 'gap', 10]);
});

const TX = [
  { id: 'a', type: 'IN', sender: 'NGUYEN VAN AN', note: 'ung ho mai am', date: '2026-12-01', amount: 50000, campaign: 'A' },
  { id: 'b', type: 'IN', sender: 'Trần Thị Đào', note: null, date: '2026-12-10', amount: 1500000, campaign: null },
  { id: 'c', type: 'OUT', sender: 'CLB', note: 'mua sua', date: '2026-12-12', amount: 90000 },
  { id: 'd', type: 'IN', sender: 'X', note: '', date: '', amount: 10000 },
];

test('ủng hộ: tìm bỏ dấu, theo số tiền có hoặc không dấu chấm, theo ngày', () => {
  const ids = (q) => filterDonations(TX, q).map((t) => t.id);
  assert.deepEqual(ids('tran thi dao'), ['b']);
  assert.deepEqual(ids('50.000'), ['a']);
  assert.deepEqual(ids('1500000'), ['b']);
  assert.deepEqual(ids('2026-12-01'), ['a']);
  assert.equal(ids('  ').length, 4);
  assert.deepEqual(filterDonations(undefined, 'a'), []);
});

test('ủng hộ gần đây: chỉ khoản thu có ngày, mới nhất trước, không lộ tên đầy đủ', () => {
  const rows = recentDonations(TX, 6);
  assert.deepEqual(rows.map((r) => r.key), ['b', 'a']);
  assert.ok(!JSON.stringify(rows).includes('NGUYEN VAN AN'));
  assert.ok(!JSON.stringify(rows).includes('Trần Thị Đào'));
  assert.equal(rows[0].campaign, '');
  assert.deepEqual(recentDonations(null), []);
  assert.equal(daysAgo('2026-12-18', '2026-12-19'), 1);
  assert.equal(daysAgo('2026-12-20', '2026-12-19'), null);
});

test('lĩnh vực: chọn tay thắng suy ra, không khớp thì để trống, không vỡ với null', () => {
  assert.deepEqual(cleanCauses(['relief', 'relief', 'la']), ['relief']);
  assert.deepEqual(campaignCauses({ title: 'Mái ấm Kim Chi', causes: ['relief'] }), ['relief']);
  assert.deepEqual(campaignCauses({ title: 'Mái ấm Kim Chi', summary: null }), ['children']);
  assert.deepEqual(campaignCauses({ title: 'Workshop làm nến' }), []);
  assert.deepEqual(campaignCauses(null), []);
  for (const c of CAMPAIGN_CAUSES) assert.ok(c.label.vi && c.label.en && c.label.zh);
  const counts = countCauses(SEED);
  assert.ok(counts.children >= 2 && counts.relief >= 1 && counts.gratitude >= 1);
});

test('chiến dịch khác: bỏ chính nó, đang mở trước rồi cùng lĩnh vực', () => {
  const list = [
    { id: '1', title: 'Mái ấm A', ended: true },
    { id: '2', title: 'Workshop', ended: true },
    { id: '3', title: 'Áo', ended: false },
    { id: '4', title: 'Mái ấm B', ended: true },
  ];
  assert.deepEqual(relatedCampaigns(list[0], list, { limit: 2, isEnded: (c) => c.ended }).map((c) => c.id), ['3', '4']);
  assert.deepEqual(relatedCampaigns(list[0], null), []);
});

test('nhóm chi: chưa phân nhóm dòng nào thì không hiện; có thì cộng đúng và giữ phần chưa phân nhóm', () => {
  assert.deepEqual(summarizeExpenseGroups([{ label: 'x', amount: 5 }]), []);
  const out = summarizeExpenseGroups([{ amount: 300, group: 'goods' }, { amount: 100, group: 'la' }, null]);
  assert.deepEqual(out.map((g) => [g.id, g.amount, g.pct]), [['goods', 300, 75], ['', 100, 25]]);
  for (const g of EXPENSE_GROUPS) assert.ok(g.label.vi && g.label.en && g.label.zh);
});

test('form chiến dịch: lĩnh vực và nhóm chi đi trọn vòng mở, lưu; bản nháp cũ thiếu trường vẫn lưu được', () => {
  const src = { ...SEED[0], causes: ['children', 'la'], expenseBreakdown: [{ label: 'Sữa', amount: 1000, group: 'goods' }, { label: 'Xe', amount: 2000, group: 'la' }] };
  const form = buildFormFromCampaign(src);
  assert.deepEqual(form.causes, ['children']);
  const payload = buildCampaignPayload(form, { id: 'x', now: 1 });
  assert.deepEqual(payload.causes, ['children']);
  assert.equal(payload.expenseBreakdown[0].group, 'goods');
  assert.ok(!('group' in payload.expenseBreakdown[1]));
  delete form.causes;
  assert.ok(!('causes' in buildCampaignPayload(form, { id: 'x', now: 1 })));
});

test('sự kiện: gộp lịch và chiến dịch, không trùng, chia đúng đang / sắp / đã diễn ra', () => {
  const evs = buildEventList({
    todayIso: '2026-12-19',
    scheduleItems: [
      { id: 1, title: 'Họp CLB', date: '2026-12-25', startTime: '08:00' },
      { id: 2, title: 'Workshop Nến', date: '2026-12-13' },
      { id: 3, title: 'Đã xong sớm', date: '2026-12-30', status: 'completed' },
      { id: 4, title: 'Ngày sai', date: 'abc' },
    ],
    campaigns: [
      { id: 'w', title: 'Workshop nến', eventDate: '2026-12-13', location: null },
      { id: 'r', title: 'Nhiều ngày', eventDate: '2026-12-18', endDate: '2026-12-20' },
      null,
    ],
  });
  assert.deepEqual(evs.map((e) => [e.key, e.phase]), [['c-w', 'past'], ['c-r', 'now'], ['s-1', 'next'], ['s-3', 'past']]);
  assert.deepEqual(filterEvents(evs, { tab: 'upcoming' }).map((e) => e.key), ['c-r', 's-1']);
  assert.deepEqual(filterEvents(evs, { tab: 'past', q: 'nen' }).map((e) => e.key), ['c-w']);
  assert.deepEqual(filterEvents(evs, { tab: 'saved', saved: ['c-w', 's-1'] }).map((e) => e.key), ['s-1', 'c-w']);
});

test('quan tâm: lưu trên trình duyệt, dữ liệu hỏng hoặc bị chặn lưu vẫn chạy', () => {
  const mem = {};
  const storage = { getItem: (k) => mem[k] ?? null, setItem: (k, v) => { mem[k] = v; } };
  const on = toggleSavedEvent(storage, [], 'c-1');
  assert.deepEqual(readSavedEvents(storage), ['c-1']);
  assert.deepEqual(toggleSavedEvent(storage, on, 'c-1'), []);
  assert.deepEqual(readSavedEvents({ getItem: () => '{hỏng' }), []);
  assert.deepEqual(readSavedEvents(null), []);
  assert.deepEqual(toggleSavedEvent(null, [], 'c-1'), ['c-1']);
});

test('đồng hành: link chỉ có mã chiến dịch và mã mời, không mang lời kêu gọi', () => {
  const camp = { id: 'camp-1', code: 'HETRONGNANG', title: 'Hè', daysLeft: 10 };
  const base = 'https://ignisia-ptnk.org';
  assert.equal(companionLink(camp, '', base), `${base}/chien-dich/hetrongnang`);
  assert.equal(companionLink(camp, 'minh.le', base), `${base}/chien-dich/hetrongnang?ref=minh.le`);
  assert.equal(companionLink(null, '<script>', base), `${base}/tai-khoan-thien-nguyen`);
  assert.equal(companionPost({ message: ' a ', goalLine: '', link: 'L' }), 'a\n\nL');
  assert.equal(companionPost({ message: 'x'.repeat(900), link: '' }).length, MESSAGE_MAX);
  const list = [camp, { id: 'z', code: 'OLD', title: 'Cũ', daysLeft: 0 }];
  assert.deepEqual(companionCampaigns(list).map((c) => c.id), ['camp-1']);
  assert.equal(companionPreset('?cd=HeTrongNang', list), 'camp-1');
  assert.equal(companionPreset('?cd=old', list), '');
  assert.equal(companionPreset('', list), '');
});

/* ------------------------------------------------ Đợt 15: trang đồng hành, quan tâm sự kiện, gần tôi, thành tựu */
import { readFileSync } from 'node:fs';
import { cleanCompanionCode, companionCodeFromSearch, companionPageLink, listCompanions, normalizeCompanion, saveCompanion, setCompanionStatus } from '../src/lib/companionApi.js';
import { loadEventInterest, setEventInterest } from '../src/lib/eventInterest.js';
import { distanceKm, formatKm, sortByDistance } from '../src/lib/nearMe.js';
import { clubImpact, reportedCampaigns } from '../src/lib/clubImpact.js';
import { sortDonations } from '../src/lib/donations.js';

const rpcClient = (fn) => ({ rpc: async (name, args) => fn(name, args) });

test('trang đồng hành: chỉ nhận mã đúng dạng, link chỉ mang mã', () => {
  assert.equal(cleanCompanionCode(' dh1a2b3c '), 'DH1A2B3C');
  for (const bad of ['', null, 'DH12345', 'DH1234567', 'IGN1A2B3C', 'DHZZZZZZ', '<b>DH1A2B3C']) assert.equal(cleanCompanionCode(bad), '');
  assert.equal(companionCodeFromSearch('?ma=dh1a2b3c&x=1'), 'DH1A2B3C');
  assert.equal(companionPageLink('DH1A2B3C', 'https://a.vn'), 'https://a.vn/dong-hanh?ma=DH1A2B3C');
});

test('trang đồng hành: phần trăm không vượt 100, không có mục tiêu thì không có phần trăm, dữ liệu lạ không làm văng', () => {
  assert.equal(normalizeCompanion({ code: 'DH1A2B3C', goal: 100000, raised: '99999' }).pct, 99);
  assert.equal(normalizeCompanion({ code: 'DH1A2B3C', goal: 100000, raised: 500000 }).pct, 100);
  const r = normalizeCompanion({ code: 'DH1A2B3C', goal: null, raised: null, gifts: 'x', message: null, owner_name: null, status: 'lạ' });
  assert.deepEqual([r.pct, r.raised, r.gifts, r.message, r.name, r.status], [null, 0, 0, '', '', 'pending']);
  assert.equal(normalizeCompanion(null), null);
});

test('trang đồng hành: chưa chạy SQL thì ẩn, lỗi mạng thì báo lỗi chứ không nói là chưa có', async () => {
  const missing = await listCompanions(rpcClient(() => ({ data: null, error: { code: 'PGRST202', message: 'Could not find the function in the schema cache' } })));
  assert.deepEqual([missing.available, missing.failed], [false, false]);
  const down = await listCompanions({ rpc: async () => { throw new Error('Failed to fetch'); } });
  assert.deepEqual([down.available, down.failed], [false, true]);
  const fine = await listCompanions(rpcClient(() => ({ data: [{ code: 'DH1A2B3C' }, { code: 'hỏng' }], error: null })));
  assert.deepEqual([fine.available, fine.rows.length], [true, 1]);
});

test('trang đồng hành: lưu kiểm tra lời kêu gọi trước, 0 dòng khi duyệt nghĩa là bị chặn', async () => {
  let called = 0;
  const c = rpcClient((name, args) => { called += 1; return { data: { code: 'DH1A2B3C' }, error: null, name, args }; });
  assert.equal((await saveCompanion(c, { message: 'ngắn' })).error, 'message');
  assert.equal(called, 0);
  assert.equal((await saveCompanion(c, { message: 'Cùng mình góp nhé các bạn' })).code, 'DH1A2B3C');
  const denied = { from: () => ({ update: () => ({ eq: () => ({ select: async () => ({ data: [], error: null }) }) }) }) };
  assert.deepEqual(await setCompanionStatus(denied, 'x', 'published'), { ok: false, error: 'denied' });
});

test('quan tâm sự kiện: chưa có SQL thì không hiện số; lệch trạng thái thì đưa về đúng ý người bấm', async () => {
  assert.equal((await loadEventInterest(rpcClient(() => ({ data: null, error: { code: 'PGRST202' } })))).available, false);
  const st = await loadEventInterest(rpcClient(() => ({ data: [{ event_key: 'c-1', total: 3, mine: true }, { event_key: 's-2', total: 0 }], error: null })));
  assert.deepEqual([st.totals, st.mine], [{ 'c-1': 3 }, ['c-1']]);
  let on = true; // máy khác đã bấm quan tâm
  const toggling = rpcClient(() => { on = !on; return { data: on, error: null }; });
  assert.equal(await setEventInterest(toggling, 'c-1', true), true);
  assert.equal(on, true);
  assert.equal(await setEventInterest(rpcClient(() => ({ data: null, error: { message: 'x' } })), 'c-1', true), false);
});

test('gần tôi: xếp theo khoảng cách, điểm thiếu tọa độ xuống cuối, chưa có vị trí thì giữ nguyên', () => {
  const me = { lat: 10.7769, lng: 106.7009 };
  const items = [{ id: 'hn', lat: 21.0285, lng: 105.8542 }, { id: 'x' }, { id: 'q5', lat: 10.7574, lng: 106.6626 }];
  assert.deepEqual(sortByDistance(items, me).map((i) => i.id), ['q5', 'hn', 'x']);
  assert.equal(sortByDistance(items, null), items);
  const hanoi = distanceKm(me, items[0]);
  assert.ok(hanoi > 1100 && hanoi < 1200, String(hanoi));
  assert.equal(formatKm(4.64, 'vi'), '4,6 km');
  assert.equal(formatKm(null), '');
});

test('thành tựu: số 0 không hiện, chỉ liệt kê chiến dịch có báo cáo', () => {
  assert.deepEqual(clubImpact([], { inCount: 0, totalOut: 0 }), []);
  const camps = [{ id: 'a', daysLeft: 0, postReport: { summary: 'Xong' } }, { id: 'b', daysLeft: 5, postReport: null }, null];
  assert.deepEqual(reportedCampaigns(camps).map((c) => c.id), ['a']);
  assert.ok(!clubImpact(camps, { inCount: 2 }).some((i) => i.id === 'spent'));
});

test('danh sách ủng hộ: xếp theo số tiền không làm đổi mảng gốc', () => {
  const rows = [{ amount: 1 }, { amount: '30' }, { amount: null }];
  assert.deepEqual(sortDonations(rows, 'big').map((r) => r.amount), ['30', 1, null]);
  assert.equal(sortDonations(rows, 'new'), rows);
  assert.equal(rows[0].amount, 1);
});

test('SQL đợt 15: không đụng transactions ngoài việc đọc, hoàn tác gỡ đủ bảng và hàm', () => {
  const sql = readFileSync('supabase/dot-15-dong-hanh.sql', 'utf8').replace(/--.*$/gm, '');
  assert.ok(!/(update|insert into|delete from|alter table|on)\s+public\.transactions/i.test(sql));
  const back = readFileSync('supabase/dot-15-rollback.sql', 'utf8');
  for (const [, kind, name] of sql.matchAll(/create (?:or replace )?(table if not exists|function) public\.(\w+)/g)) {
    assert.ok(new RegExp(`drop ${kind.startsWith('table') ? 'table' : 'function'} if exists public\\.${name}\\b`).test(back), `thiếu hoàn tác ${name}`);
  }
});
