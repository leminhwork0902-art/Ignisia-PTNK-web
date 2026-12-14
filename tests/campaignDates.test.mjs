import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { INITIAL_CAMPAIGNS } from '../src/data/campaigns';
import { JOURNEY_SEED } from '../src/data/journeySeed';
import { CAMPAIGN_GENS, inferCampaignGen } from '../src/lib/campaignFilter';
import { CANONICAL_PLACES } from '../src/lib/mapPlaces';
import { INTRO } from '../src/data/introContent';
import { FAQ_SEED } from '../src/data/faqSeed';

/*
 * Khóa kết quả đối chiếu 7 tệp JSON Facebook và 3 booklet (docs/DOI_CHIEU_SO_LIEU_CHIEN_DICH.md).
 * Mốc đổi nhiệm kỳ theo lịch tuyển thành viên: Gen 2 đóng đơn 15/09/2024, Gen 3 đóng đơn 15/09/2025, Gen 4 tuyển 17/09 – 10/10/2026.
 */

const byId = Object.fromEntries(INITIAL_CAMPAIGNS.map((c) => [c.id, c]));
const read = (p) => readFileSync(new URL(p, import.meta.url), 'utf8').replace(/\r\n/g, '\n');

test('ngày đã đối chiếu với bài đăng: MỘC 08/08/2023, tri ân lao công 13/11/2023', () => {
  assert.equal(byId['camp-moc-2023'].eventDate, '2023-08-08');
  assert.equal(byId['camp-tri-an-lao-cong-2023'].eventDate, '2023-11-13');
  const moc = JOURNEY_SEED.find((j) => j.id === 'moc-2023-08');
  assert.equal(moc.happenedOn, '2023-08-08');
  assert.equal(moc.approx, false);
  assert.equal(JOURNEY_SEED.find((j) => j.id === 'laocong-2023-11-16').happenedOn, '2023-11-13');
});

test('nhiệm kỳ của từng chiến dịch theo quy tắc lịch tuyển thành viên', () => {
  const expected = {
    'camp-moc-2023': 'gen1',
    'camp-tri-an-lao-cong-2023': 'gen1',
    'ws-solace-2024': 'gen2',
    'camp-500-phan-an-2025': 'gen2',
    'merch-set-qua-8-3-vo-2025': 'gen2',
    'camp-trao-em-chu-gau-nho-2025': 'gen2',
    'ws-reverie-2025': 'gen2',
    'camp-tri-an-2-9-2025': 'gen2',
    'camp-gui-mien-trung-2025': 'gen3',
    'camp-nguoi-lai-do-2025': 'gen3',
    'ws-pinocchia-2025': 'gen3',
    'camp-goi-gon-yeu-thuong-2026': 'gen3',
    'camp-he-trong-nang-2026': 'gen3',
    'merch-vong-tay-handmade-2026': 'gen3',
    'merch-club-day-2026': 'gen3',
    'camp-thoi-nien-khieu-2026': 'gen4',
    'merch-wrapped-in-wonder-2026': 'gen4',
    'ws-springlebell-2026': 'gen4',
  };
  for (const [id, gen] of Object.entries(expected)) {
    assert.ok(byId[id], `thiếu chiến dịch ${id}`);
    assert.equal(byId[id].gen, gen, `${id} phải thuộc ${gen}`);
    assert.equal(byId[id].genLabel, `Gen ${gen.slice(3)}.0`, `${id} nhãn Gen`);
  }
});

test('ngày của chiến dịch khớp ngày suy ra nhiệm kỳ (không có chiến dịch nào lệch mốc đổi Gen)', () => {
  for (const c of INITIAL_CAMPAIGNS) {
    const viaDate = inferCampaignGen({ eventDate: c.eventDate });
    assert.equal(viaDate, c.gen, `${c.id}: ngày ${c.eventDate} suy ra ${viaDate} nhưng khai báo ${c.gen}`);
  }
});

test('mốc Hành trình khớp chiến dịch: cùng ngày (trừ mốc ước lượng) và cùng nhiệm kỳ', () => {
  for (const j of JOURNEY_SEED) {
    if (!j.campaignId) continue;
    const c = byId[j.campaignId];
    assert.ok(c, `${j.id}: không có chiến dịch ${j.campaignId} (nút "Xem chiến dịch" sẽ dẫn tới trang không tồn tại)`);
    assert.equal(j.gen, c.gen, `${j.id} lệch nhiệm kỳ với ${c.id}`);
    assert.equal(inferCampaignGen({ happenedOn: j.happenedOn }), j.gen, `${j.id}: ngày ${j.happenedOn} không thuộc ${j.gen}`);
    if (!j.approx) assert.equal(j.happenedOn, c.eventDate, `${j.id} lệch ngày với ${c.id}`);
  }
});

test('bản đồ: các chuyến có campaignId khớp ngày và nhiệm kỳ của chiến dịch', () => {
  let checked = 0;
  for (const place of CANONICAL_PLACES) {
    for (const t of place.trips || []) {
      if (!t.campaignId) continue;
      const c = byId[t.campaignId];
      assert.ok(c, `${place.slug}: không có chiến dịch ${t.campaignId}`);
      assert.equal(t.date, c.eventDate, `${place.slug}/${t.campaignId}: lệch ngày`);
      assert.equal(t.gen, c.gen, `${place.slug}/${t.campaignId}: lệch nhiệm kỳ`);
      checked += 1;
    }
    // mọi chuyến phải nằm trong danh sách Gen của địa điểm và ngày phải thuộc đúng Gen đã ghi
    for (const t of place.trips || []) {
      assert.ok(place.gens.includes(t.gen), `${place.slug}: chuyến ${t.date} ghi ${t.gen} nhưng địa điểm không có Gen này`);
      assert.equal(inferCampaignGen({ date: t.date }), t.gen, `${place.slug}: ngày ${t.date} không thuộc ${t.gen}`);
    }
  }
  assert.ok(checked >= 5);
});

test('Club Day 2026 và Thời Niên Khiếu trên bản đồ đúng ngày bài đăng', () => {
  const dh = CANONICAL_PLACES.find((p) => p.slug === 'ptnk-dong-hoa');
  assert.ok(dh.trips.some((t) => t.date === '2026-08-26' && t.gen === 'gen3'));
  assert.ok(dh.trips.some((t) => t.date === '2026-11-10' && t.gen === 'gen4'));
  assert.ok(!dh.trips.some((t) => t.date === '2026-09-12' || t.date === '2026-03-21'));
});

test('giai đoạn của từng Gen liền mạch, không chồng lấn và Gen 4 bắt đầu 10/2026', () => {
  const p = Object.fromEntries(CAMPAIGN_GENS.map((g) => [g.id, g.period]));
  assert.equal(p.gen1, '08/2023 – 09/2024');
  assert.equal(p.gen2, '09/2024 – 09/2025');
  assert.equal(p.gen3, '09/2025 – 09/2026');
  assert.equal(p.gen4, '10/2026 – nay');
  assert.equal(inferCampaignGen({ eventDate: '2025-09-15' }), 'gen2');
  assert.equal(inferCampaignGen({ eventDate: '2025-09-16' }), 'gen3');
  assert.equal(inferCampaignGen({ eventDate: '2026-09-30' }), 'gen3');
  assert.equal(inferCampaignGen({ eventDate: '2026-10-01' }), 'gen4');
});

test('trang Giới thiệu: bốn thế hệ đúng thứ tự, đủ 3 ngôn ngữ, đổi tên thuộc Gen 3.0', () => {
  const gens = INTRO.generations;
  assert.deepEqual(gens.map((g) => g.name), ['Gen 1.0', 'Gen 2.0', 'Gen 3.0', 'Gen 4.0']);
  for (const g of gens) {
    for (const l of ['vi', 'en', 'zh']) {
      assert.ok(g.period[l] && g.body[l], `${g.name}.${l}`);
    }
  }
  assert.match(gens[0].body.vi, /8\/8\/2023/);
  assert.match(gens[1].body.vi, /Solace/);
  assert.match(gens[1].body.vi, /02\/09\/2025/);
  assert.match(gens[2].body.vi, /Ignisia/);
  assert.match(gens[2].body.vi, /Pinocchia/);
  assert.doesNotMatch(gens[3].body.vi, /đổi tên|Pinocchia/i, 'Gen 4.0 không nhận hoạt động của Gen 3.0');
  const act = Object.fromEntries(INTRO.activities.map((a) => [a.title.vi, a]));
  assert.equal(act['Chuyến từ thiện “Mộc”'].date.vi, '08/08/2023');
  assert.equal(act['Workshop Pinocchia'].date.vi, '27/12/2025');
});

test('câu hỏi thường gặp: đổi tên thuộc Gen 3.0 và chuyến Mộc ngày 08/08/2023', () => {
  const byFaq = Object.fromEntries(FAQ_SEED.map((e) => [e.id, e]));
  assert.match(byFaq['about-rename-when'].a.vi, /23\/10\/2025/);
  assert.match(byFaq['about-rename-when'].a.vi, /Gen 3\.0/);
  assert.doesNotMatch(byFaq['about-rename-when'].a.vi, /mở đầu nhiệm kỳ Gen 4/);
  assert.match(byFaq['about-first-trip'].a.vi, /08\/08\/2023/);
  assert.match(byFaq['about-first-trip'].a.en, /8 August 2023/);
  assert.match(byFaq['about-first-trip'].a.zh, /2023 年 8 月 8 日/);
  assert.match(byFaq['hist-he-trong-nang-2026'].a.vi, /Gen 3\.0/);
  // mọi câu về Gen đều có đủ 3 ngôn ngữ
  for (const id of ['about-rename-when', 'about-generations', 'about-first-trip', 'hist-he-trong-nang-2026']) {
    for (const l of ['vi', 'en', 'zh']) assert.ok(byFaq[id].a[l], `${id}.${l}`);
  }
});

test('không còn ngày cũ sai trong mã nguồn (MỘC 15/08/2023, lao công 16/11/2023)', () => {
  const files = [
    '../src/data/campaigns.js',
    '../src/data/journeySeed.js',
    '../src/data/botNotesSeed.js',
    '../src/data/introContent.js',
    '../src/data/faq/about.js',
    '../src/data/faq/history.js',
  ];
  for (const f of files) {
    const t = read(f);
    assert.ok(!/15\/08\/2023|2023-08-15|giữa tháng 8|mid-August|8 月中旬/i.test(t), `${f}: còn ngày MỘC cũ`);
    assert.ok(!/16\/11\/2023|'2023-11-16'/.test(t.replace(/id: 'laocong-2023-11-16'/g, '')), `${f}: còn ngày lao công cũ`);
  }
});

test('dot-13: SQL chỉ sửa có điều kiện, có hoàn tác, không chứa dữ liệu cá nhân', () => {
  const up = read('../supabase/dot-13-doi-chieu-du-lieu.sql');
  const down = read('../supabase/dot-13-rollback.sql');
  assert.ok(!/^\s*(drop|delete|truncate)\b/im.test(up), 'dot-13 không được xóa dữ liệu');
  assert.match(up, /^begin;/m);
  assert.match(up, /^commit;/m);
  // mọi lệnh update phải có điều kiện trên giá trị cũ (tách theo từ khóa vì chuỗi chữ có thể chứa dấu chấm phẩy)
  const chunks = up.split(/\n\s*update public\./).slice(1);
  assert.ok(chunks.length >= 10);
  for (const u of chunks) {
    const stmt = u.split(/\n\s*(?:update public\.|end if;)/)[0];
    assert.match(stmt, /\bwhere\b/i, stmt.slice(0, 80));
  }
  for (const must of ['2023-08-08', '2023-11-13', 'gen2', 'gen3', 'camp-tri-an-2-9-2025', 'merch-club-day-2026', 'camp-he-trong-nang-2026', 'moc-2023-08']) {
    assert.ok(up.includes(must), `dot-13 thiếu ${must}`);
  }
  for (const must of ['2023-08-15', '2023-11-16']) assert.ok(down.includes(must), `rollback thiếu ${must}`);
  assert.ok(!/[\w.+-]+@[\w-]+\.[\w.]+|(?<!\d)(?:\+?84|0)\d{9,10}(?!\d)|eyJ[A-Za-z0-9_-]{20,}/.test(up + down), 'có dấu hiệu dữ liệu cá nhân hoặc khóa');
});
