import test from 'node:test';
import assert from 'node:assert/strict';
import { collectSponsors, findSponsor, parseSponsorPath, sponsorPath, sponsorSlug } from '../src/lib/sponsorPages.js';

test('sponsorSlug: bỏ dấu, đ → d, gom ký tự lạ thành một gạch, không để gạch ở đầu cuối', () => {
  assert.equal(sponsorSlug('Công ty Cổ phần Ánh Sáng'), 'cong-ty-co-phan-anh-sang');
  assert.equal(sponsorSlug('  Đồng Hành & Chia Sẻ!! '), 'dong-hanh-chia-se');
  assert.equal(sponsorSlug('***'), '');
  assert.equal(sponsorSlug(''), '');
  assert.equal(sponsorSlug(null), '');
  assert.ok(sponsorSlug('a'.repeat(200)).length <= 60);
  assert.equal(sponsorPath('Quán Cà Phê Nắng'), '/nha-tai-tro/quan-ca-phe-nang');
});

test('parseSponsorPath: chỉ nhận dạng chữ thường, số, gạch; chặn đường dẫn lạ', () => {
  assert.equal(parseSponsorPath('/nha-tai-tro/anh-sang/'), 'anh-sang');
  assert.equal(parseSponsorPath('/NHA-TAI-TRO/Anh-Sang'), 'anh-sang');
  for (const bad of ['/nha-tai-tro', '/nha-tai-tro/', '/nha-tai-tro/../x', '/nha-tai-tro/a b', '/nha-tai-tro/%E0%A4%A', '/nha-tai-tro/<script>', '/khac/anh-sang', '', null]) {
    assert.equal(parseSponsorPath(bad), null, String(bad));
  }
});

const camps = [
  { id: 'c1', title: 'Một', sponsors: ['Quán Nắng', { name: 'Công ty Ánh Sáng', role: 'Tài trợ quà' }, '  '] },
  { id: 'c2', title: 'Hai', sponsors: [{ name: 'Công ty Ánh Sáng', role: 'Tài trợ địa điểm' }, { name: 'công ty ánh sáng', role: 'Tài trợ quà' }] },
  { id: 'c3', title: 'Ba', sponsors: [{ role: 'không tên' }, 123, null] },
  { id: 'c4', title: 'Bốn' },
];

test('collectSponsors: gộp theo đơn vị, gộp vai trò không trùng, nhiều chiến dịch nhất lên đầu', () => {
  const list = collectSponsors(camps);
  assert.deepEqual(list.map((s) => s.slug), ['cong-ty-anh-sang', 'quan-nang']);
  const a = list[0];
  assert.deepEqual(a.roles, ['Tài trợ quà', 'Tài trợ địa điểm']);
  assert.deepEqual(a.campaigns.map((c) => c.id), ['c1', 'c2']);
  assert.equal(a.name, 'Công ty Ánh Sáng', 'giữ cách viết có dấu đầy đủ, trùng độ dài thì giữ bản đầu');
  assert.deepEqual(collectSponsors(null), []);
});

test('findSponsor: tìm theo slug, không thấy thì null', () => {
  const list = collectSponsors(camps);
  assert.equal(findSponsor(list, 'quan-nang').name, 'Quán Nắng');
  assert.equal(findSponsor(list, 'khong-co'), null);
  assert.equal(findSponsor(null, 'x'), null);
});
