import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import {
  EMPTY_SPONSOR_FORM,
  SPONSOR_BUDGETS,
  SPONSOR_KINDS,
  buildSponsorPayload,
  inquiriesToCsvRows,
  sponsorErrorKey,
  submitSponsorInquiry,
  validateSponsorForm,
} from '../src/lib/sponsorInquiry.js';
import { buildCsv } from '../src/lib/csv.js';

const ok = { ...EMPTY_SPONSOR_FORM, org: 'Công ty Thử', contactName: 'Lan', email: 'Lan@Example.com', consent: true };

test('nhà tài trợ: đủ tên đơn vị, người liên hệ, một cách liên lạc và đồng ý thì hợp lệ', () => {
  assert.equal(validateSponsorForm(ok).ok, true);
  assert.equal(validateSponsorForm({ ...ok, email: '', phone: '0901 234 567' }).ok, true);
});

test('nhà tài trợ: báo từng lỗi đúng ô', () => {
  const v = validateSponsorForm({ ...EMPTY_SPONSOR_FORM });
  assert.deepEqual(v.errors, { org: 'required', contactName: 'required', contact: 'contact', consent: 'consent' });
  assert.equal(validateSponsorForm({ ...ok, email: 'abc' }).errors.email, 'invalid');
  assert.equal(validateSponsorForm({ ...ok, email: '', phone: '123' }).errors.phone, 'invalid');
  assert.equal(validateSponsorForm({ ...ok, deckUrl: 'http://x.co/a.pdf' }).errors.deckUrl, 'invalid');
  assert.equal(validateSponsorForm({ ...ok, deckUrl: 'https://drive.google.com/file/d/1' }).ok, true);
  assert.equal(validateSponsorForm({ ...ok, consent: false }).errors.consent, 'consent');
  assert.equal(validateSponsorForm(null).ok, false);
});

test('nhà tài trợ: payload gọn, hạ chữ thường email, bỏ hình thức lạ, giới hạn độ dài', () => {
  const p = buildSponsorPayload({ ...ok, kinds: ['cash', 'cash', 'bogus', 'media'], budget: 'zzz', phone: '+84 90-123.4567', note: 'x'.repeat(2000), org: '  Công   ty  Thử  ' }, 'zh');
  assert.equal(p.email, 'lan@example.com');
  assert.deepEqual(p.kinds, ['cash', 'media']);
  assert.equal(p.budget, 'undecided');
  assert.equal(p.phone, '+84901234567');
  assert.equal(p.note.length, 1500);
  assert.equal(p.org, 'Công ty Thử');
  assert.equal(p.lang, 'zh');
  assert.equal(p.consent, true);
  assert.equal(buildSponsorPayload(ok, 'xx').lang, 'vi');
});

test('nhà tài trợ: gửi qua RPC đúng tên và đúng đối số; lỗi máy chủ được đổi sang mã dễ hiểu', async () => {
  const calls = [];
  const client = { rpc: async (name, args) => { calls.push([name, args]); return { error: null }; } };
  const r = await submitSponsorInquiry(client, ok, 'en');
  assert.equal(r.ok, true);
  assert.equal(calls[0][0], 'sponsor_inquiry_submit');
  assert.equal(calls[0][1].p.lang, 'en');
  const bad = await submitSponsorInquiry(client, { ...ok, org: '' });
  assert.equal(bad.ok, false);
  assert.equal(bad.fields.org, 'required');
  assert.equal(calls.length, 1, 'không gọi mạng khi dữ liệu chưa hợp lệ');
  assert.equal((await submitSponsorInquiry({ rpc: async () => ({ error: { message: 'too_many' } }) }, ok)).error, 'too_many');
  assert.equal((await submitSponsorInquiry({ rpc: async () => ({ error: { code: 'PGRST202', message: 'Could not find the function' } }) }, ok)).error, 'missing');
  assert.equal((await submitSponsorInquiry({ rpc: async () => { throw new Error('Failed to fetch'); } }, ok)).error, 'network');
  assert.equal((await submitSponsorInquiry(null, ok)).error, 'missing');
  assert.equal(sponsorErrorKey({ message: 'no_consent' }), 'consent');
  assert.equal(sponsorErrorKey({ message: 'invalid_contact' }), 'contact');
});

test('nhà tài trợ: nhãn hình thức và ngân sách có đủ ba ngôn ngữ', () => {
  for (const item of [...SPONSOR_KINDS, ...SPONSOR_BUDGETS]) {
    assert.equal(item.label.length, 3, item.id);
    assert.ok(item.label.every((s) => s && s.length > 2), item.id);
    assert.ok(/[一-鿿]/.test(item.label[2]), `${item.id} thiếu chữ Hán`);
  }
});

test('nhà tài trợ: CSV xuất cho Ban Điều hành an toàn với công thức Excel', () => {
  const { headers, rows } = inquiriesToCsvRows([
    { created_at: '2026-12-13T08:00:00Z', org: '=HYPERLINK("x")', contact_name: 'Lan', email: 'l@e.co', kinds: ['cash', 'media'], budget: '5_20m', note: '+1', status: 'new' },
  ]);
  const csv = buildCsv(headers, rows);
  assert.match(csv, /'=HYPERLINK/);
  assert.match(csv, /Tài trợ bằng tiền; Đối tác truyền thông/);
  assert.match(csv, /5 đến 20 triệu đồng/);
  assert.match(csv, /"'\+1"/);
  assert.match(csv, /"Mới"/);
});

test('nhà tài trợ: SQL có giới hạn tần suất, bắt buộc đồng ý và chỉ Ban Điều hành đọc được', () => {
  const sql = readFileSync(new URL('../supabase/dot-12b-sponsor.sql', import.meta.url), 'utf8');
  assert.match(sql, /enable row level security/);
  assert.match(sql, /revoke all on public\.sponsor_inquiries from anon, authenticated/);
  assert.match(sql, /sponsor_inquiries_admin_read[\s\S]*is_club_admin\(\)/);
  assert.ok(!/to anon[^;]*select|for select to anon/i.test(sql));
  assert.match(sql, /raise exception 'too_many'/);
  assert.match(sql, /raise exception 'no_consent'/);
  assert.match(sql, /grant execute on function public\.sponsor_inquiry_submit\(jsonb\) to anon, authenticated/);
  const rb = readFileSync(new URL('../supabase/dot-12b-sponsor-rollback.sql', import.meta.url), 'utf8');
  assert.match(rb, /drop table if exists public\.sponsor_inquiries/);
});

test('nhà tài trợ: số liệu tác động giữ nguyên chữ "hơn" của nguồn, đủ 3 ngôn ngữ, không tự thêm số', async () => {
  const { impactItems, IMPACT_IDS } = await import('../src/data/impactFacts.js');
  const { JOURNEY_SEED } = await import('../src/data/journeySeed.js');
  const vi = impactItems('vi');
  const en = impactItems('en');
  const zh = impactItems('zh');
  assert.equal(vi.length, IMPACT_IDS.length);
  const solace = (list) => list.find((x) => x.id === 'solace-2024-12-07');
  assert.deepEqual(solace(vi).figures, ['Hơn 30.000.000 VNĐ']);
  assert.deepEqual(solace(en).figures, ['Over 30,000,000 VND']);
  assert.deepEqual(solace(zh).figures, ['超过 30,000,000 越南盾']);
  assert.deepEqual(vi.find((x) => x.id === 'pinocchia-2025-12').figures, ['Hơn 10.000.000 VNĐ']);
  assert.deepEqual(vi.find((x) => x.id === 'central-2025-11').figures, ['7.000.000 VNĐ'], 'số chính xác thì không thêm "hơn"');
  assert.deepEqual(vi.find((x) => x.id === 'kimchi2-2025-03-29').figures, ['10.000.000 VNĐ']);
  assert.deepEqual(vi.find((x) => x.id === 'meals500-2024-12-29').figures, ['500 phần ăn']);
  // mọi số tiền / phần ăn hiển thị đều phải có trong Hành trình, không có số nào khác
  const money = new Set(JOURNEY_SEED.map((e) => e.amount).filter(Boolean));
  const meals = new Set(JOURNEY_SEED.map((e) => e.meals).filter(Boolean));
  for (const it of vi) {
    for (const fgr of it.figures) {
      const n = Number(fgr.replace(/[^0-9]/g, ''));
      assert.ok(money.has(n) || meals.has(n), `${it.id}: ${fgr} không có trong Hành trình`);
    }
  }
  // mốc ngày chỉ chắc tháng thì chỉ hiện tháng/năm
  assert.equal(vi.find((x) => x.id === 'pinocchia-2025-12').date, '27/12/2025');
  assert.equal(vi.find((x) => x.id === 'central-2025-11').date, '10/2025', 'mốc ước lượng chỉ hiện tháng/năm');
  assert.equal(vi.find((x) => x.id === 'solace-2024-12-07').date, '07/12/2024');
  assert.ok(en.every((x) => !/[ăâđêôơư]/i.test(x.figures.join(' ') + x.title.replace(/[“”]/g, ''))));
  assert.ok(zh.every((x) => /[一-鿿]/.test(x.title)));
});
