import test from 'node:test';
import assert from 'node:assert/strict';
import { IMPACT_COST_MAX, IMPACT_COST_MIN, cleanImpactLabel, impactCount, impactForDonation, impactRaised, impactUnit, validateImpactFields } from '../src/lib/campaignImpact';
import { EMPTY_FORM, buildCampaignPayload, buildFormFromCampaign, validateCampaignForm } from '../src/lib/campaignForm';

const camp = { impactUnitLabel: 'suất ăn', impactUnitCost: 25000 };

test('impact: chỉ có đơn vị khi khai đủ nhãn và đơn giá hợp lệ', () => {
  assert.deepEqual(impactUnit(camp), { label: 'suất ăn', cost: 25000 });
  for (const bad of [null, undefined, {}, { impactUnitLabel: 'suất ăn' }, { impactUnitCost: 25000 }, { impactUnitLabel: '  ', impactUnitCost: 25000 }, { impactUnitLabel: 'x', impactUnitCost: 0 }, { impactUnitLabel: 'x', impactUnitCost: 999 }, { impactUnitLabel: 'x', impactUnitCost: IMPACT_COST_MAX + 1 }, { impactUnitLabel: 'x', impactUnitCost: 'abc' }]) {
    assert.equal(impactUnit(bad), null);
  }
});

test('impact: làm tròn xuống, chưa đủ một đơn vị thì không nói gì, không âm', () => {
  assert.equal(impactCount(camp, 100000), 4);
  assert.equal(impactCount(camp, 24999), 0);
  assert.equal(impactCount(camp, 50000), 2);
  assert.equal(impactCount(camp, -5), 0);
  assert.equal(impactCount(camp, NaN), 0);
  assert.equal(impactCount({}, 100000), 0);
  assert.deepEqual(impactForDonation(camp, 75000), { count: 3, label: 'suất ăn', cost: 25000 });
  assert.equal(impactForDonation(camp, 1000), null);
  assert.equal(impactForDonation(null, 100000), null);
});

test('impact: số đã gây quỹ bằng 0 thì không hiện (không suy ra từ mục tiêu)', () => {
  assert.equal(impactRaised({ ...camp, goal: 10000000 }, 0), null);
  assert.deepEqual(impactRaised(camp, 1000000), { count: 40, label: 'suất ăn', cost: 25000 });
});

test('impact: nhãn gọn khoảng trắng và cắt còn 40 ký tự', () => {
  assert.equal(cleanImpactLabel('  suất   ăn  '), 'suất ăn');
  assert.equal(cleanImpactLabel('a'.repeat(80)).length, 40);
  assert.equal(cleanImpactLabel(null), '');
});

test('impact: kiểm tra hai ô nhập', () => {
  assert.equal(validateImpactFields('', null, ''), null, 'để trống cả hai là được');
  assert.equal(validateImpactFields('suất ăn', null, ''), 'both');
  assert.equal(validateImpactFields('', 25000, '25.000'), 'both');
  assert.equal(validateImpactFields('suất ăn', null, 'abc'), 'cost');
  assert.equal(validateImpactFields('suất ăn', IMPACT_COST_MIN - 1, '999'), 'cost');
  assert.equal(validateImpactFields('suất ăn', 25000, '25.000'), null);
});

test('impact trong form chiến dịch: nạp, kiểm tra và lưu đúng', () => {
  assert.equal(EMPTY_FORM.impactUnitLabel, '');
  const form = buildFormFromCampaign({ id: 'a', title: 'A', ...camp });
  assert.equal(form.impactUnitLabel, 'suất ăn');
  assert.equal(form.impactUnitCost, '25.000');
  const ok = buildCampaignPayload(form, { id: 'a' });
  assert.equal(ok.impactUnitLabel, 'suất ăn');
  assert.equal(ok.impactUnitCost, 25000);
  // để trống thì payload không có hai trường này
  const none = buildCampaignPayload({ ...form, impactUnitLabel: '', impactUnitCost: '' }, { id: 'a' });
  assert.ok(!('impactUnitLabel' in none) && !('impactUnitCost' in none));
  // thiếu một nửa thì báo lỗi ở tab cơ bản và KHÔNG lưu nửa vời
  const half = { ...form, impactUnitCost: '' };
  const v = validateCampaignForm(half);
  assert.equal(v.errors.impactUnit.tab, 'basic');
  assert.ok(v.errors.impactUnit.vi && v.errors.impactUnit.en && v.errors.impactUnit.zh);
  assert.ok(!('impactUnitLabel' in buildCampaignPayload(half, { id: 'a' })));
  assert.equal(validateCampaignForm(form).errors.impactUnit, undefined);
});
