// tests/campaignForm.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import { INITIAL_CAMPAIGNS } from '../src/data/campaigns.js';
import { buildCampaignPayload, buildFormFromCampaign, unwrapLink, validateCampaignForm } from '../src/lib/campaignForm.js';

test('INITIAL_CAMPAIGNS: đủ 18 chiến dịch 4 thế hệ, id/code duy nhất, không có link Markdown hỏng', () => {
  assert.equal(INITIAL_CAMPAIGNS.length, 18);
  const ids = new Set();
  for (const c of INITIAL_CAMPAIGNS) {
    assert.ok(c.id && !ids.has(c.id), `trùng id ${c.id}`);
    ids.add(c.id);
    assert.ok(c.title && c.code);
    for (const k of ['registrationUrl', 'bookletUrl', 'socialUrl', 'postUrl']) {
      if (c[k]) {
        assert.match(c[k], /^https?:\/\//, `${c.id}.${k}`);
        assert.ok(!c[k].includes(']('), `${c.id}.${k} dính cú pháp Markdown`);
      }
    }
  }
  assert.equal(INITIAL_CAMPAIGNS.find((c) => c.id === 'ws-solace-2024').eventDate, '2024-12-07');
});

test('unwrapLink: bóc URL sạch từ chuỗi Markdown cũ', () => {
  assert.equal(unwrapLink('[https://tinyurl.com/3wnwv4ej](https://tinyurl.com/3wnwv4ej)'), 'https://tinyurl.com/3wnwv4ej');
  assert.equal(unwrapLink('https://forms.gle/abc'), 'https://forms.gle/abc');
});

test('buildFormFromCampaign + buildCampaignPayload: giữ nguyên dữ liệu Đợt 11 khi mở sửa và lưu lại', () => {
  const legacy = {
    id: 'ws-pinocchia-2025',
    itemType: 'merch_workshop',
    gen: 'gen3',
    genLabel: 'Gen 3.0',
    placeSlug: 'pne-building-q10',
    title: 'Workshop Pinocchia',
    code: 'PINOCCHIA25',
    category: 'Workshop',
    daysLeft: 0,
    eventDate: '2025-12-27',
    eventTime: 'Ca 1: 09:00–11:30 | Ca 2: 14:00–16:30',
    bookletUrl: '[https://tinyurl.com/3wnwv4ej](https://tinyurl.com/3wnwv4ej)',
    activities: ['Làm đèn Noel mica', 'Làm chocobomb'],
    expenseBreakdown: [{ item: 'Mica làm đèn', amount: 470000, note: '2 đợt' }],
    postReport: { summary: 'Gây quỹ hơn 10 triệu', highlights: ['100+ khách'] },
  };

  const form = buildFormFromCampaign(legacy);
  assert.equal(form.bookletUrl, 'https://tinyurl.com/3wnwv4ej');
  assert.equal(form.activities.length, 2);
  assert.equal(form.expenseBreakdown[0].label, 'Mica làm đèn');
  assert.equal(form.expenseBreakdown[0].note, '2 đợt');
  assert.equal(form.eventTime, 'Ca 1: 09:00–11:30 | Ca 2: 14:00–16:30');

  const { errors } = validateCampaignForm(form);
  assert.deepEqual(errors, {});

  const out = buildCampaignPayload(form, { id: legacy.id, now: 1700000000000 });
  assert.equal(out.gen, 'gen3');
  assert.equal(out.placeSlug, 'pne-building-q10');
  assert.equal(out.bookletUrl, 'https://tinyurl.com/3wnwv4ej');
  assert.equal(out.eventTime, 'Ca 1: 09:00–11:30 | Ca 2: 14:00–16:30');
  assert.equal(out.expenseBreakdown[0].label, 'Mica làm đèn');
  assert.equal(out.expenseBreakdown[0].amount, 470000);
  assert.deepEqual(out.postReport.highlights, ['100+ khách']);
});