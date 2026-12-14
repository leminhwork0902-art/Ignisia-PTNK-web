import test from 'node:test';
import assert from 'node:assert/strict';
import { buildCampaignPayload, buildFormFromCampaign, parseSponsorsText, sponsorsToText } from '../src/lib/campaignForm.js';

test('sponsorsToText: chuỗi và đối tượng thành các dòng, bỏ mục rỗng', () => {
  assert.equal(sponsorsToText(['Quán Nắng', { name: 'Công ty Ánh Sáng', role: 'Tài trợ quà' }, { role: 'không tên' }, '  ', null, 7]), 'Quán Nắng\nCông ty Ánh Sáng | Tài trợ quà');
  assert.equal(sponsorsToText(undefined), '');
});

test('parseSponsorsText: bỏ dòng trống, gạch đầu dòng, trùng tên (không phân biệt hoa thường, dấu)', () => {
  const out = parseSponsorsText('- Quán Nắng\n\nCông ty Ánh Sáng | Tài trợ quà\nquan nang\n• Nhà sách Mới |  Sách  \r\n|chỉ có vai trò');
  assert.deepEqual(out, ['Quán Nắng', { name: 'Công ty Ánh Sáng', role: 'Tài trợ quà' }, { name: 'Nhà sách Mới', role: 'Sách' }]);
});

test('parseSponsorsText: tối đa 12 đơn vị, tên tối đa 80 ký tự, vai trò tối đa 60', () => {
  const many = Array.from({ length: 20 }, (_, i) => `Đơn vị ${i + 1}`).join('\n');
  assert.equal(parseSponsorsText(many).length, 12);
  const long = parseSponsorsText(`${'a'.repeat(200)} | ${'b'.repeat(200)}`);
  assert.equal(long[0].name.length, 80);
  assert.equal(long[0].role.length, 60);
  assert.deepEqual(parseSponsorsText(null), []);
  assert.deepEqual(parseSponsorsText(123), ['123']);
});

test('đi và về: biểu mẫu → dữ liệu → biểu mẫu giữ nguyên danh sách', () => {
  const camp = { id: 'c1', title: 'Một', code: 'MOT', category: 'Cộng đồng', location: 'HCM', goal: 1000000, daysLeft: 5, sponsors: ['Quán Nắng', { name: 'Công ty Ánh Sáng', role: 'Tài trợ quà' }] };
  const form = buildFormFromCampaign(camp);
  assert.equal(form.sponsorsText, 'Quán Nắng\nCông ty Ánh Sáng | Tài trợ quà');
  const payload = buildCampaignPayload(form, { id: 'c1' });
  assert.deepEqual(payload.sponsors, camp.sponsors);
});

test('xóa hết dòng thì payload không còn khóa sponsors', () => {
  const form = buildFormFromCampaign({ id: 'c1', title: 'Một', code: 'MOT', sponsors: ['A'] });
  form.sponsorsText = '  \n ';
  assert.equal('sponsors' in buildCampaignPayload(form, { id: 'c1' }), false);
});
