import test from 'node:test';
import assert from 'node:assert/strict';
import { buildCampaignJsonLd } from '../src/lib/jsonLd.js';

const base = { origin: 'https://ignisia-ptnk.org/', slug: 'ws-slb', title: 'Workshop Spring Lebell', summary: 'Buổi workshop gây quỹ.', image: 'https://res.cloudinary.com/x/y.jpg', location: 'TP.HCM' };

test('jsonLd: chiến dịch không có ngày sự kiện là WebPage, địa chỉ theo tên miền đang mở', () => {
  const d = buildCampaignJsonLd(base, { name: 'IGNISIA PTNK' });
  assert.equal(d['@type'], 'WebPage');
  assert.equal(d.url, 'https://ignisia-ptnk.org/chien-dich/ws-slb');
  assert.equal(d.primaryImageOfPage, base.image);
  assert.equal(d.publisher.name, 'IGNISIA PTNK');
});

test('jsonLd: có ngày sự kiện thì là Event với giờ Việt Nam (+07:00), địa điểm và vé', () => {
  const d = buildCampaignJsonLd({ ...base, eventDate: '2026-12-27', eventTime: '14h00', eventAddress: 'Nhà văn hóa Thanh niên', registrationUrl: 'https://forms.gle/abc' });
  assert.equal(d['@type'], 'Event');
  assert.equal(d.startDate, '2026-12-27T14:00:00+07:00');
  assert.equal(d.location.name, 'Nhà văn hóa Thanh niên');
  assert.equal(d.offers.availability, 'https://schema.org/InStock');
  assert.equal(d.eventStatus, 'https://schema.org/EventScheduled');
  const sold = buildCampaignJsonLd({ ...base, eventDate: '2026-12-27', soldOut: true, registrationUrl: 'https://forms.gle/abc' });
  assert.equal(sold.offers.availability, 'https://schema.org/SoldOut');
  const noTime = buildCampaignJsonLd({ ...base, eventDate: '2026-12-27' });
  assert.equal(noTime.startDate, '2026-12-27');
  assert.equal(noTime.location.name, 'TP.HCM');
});

test('jsonLd: bỏ ngày sai, liên kết không https, giờ sai; thiếu tiêu đề hoặc mã thì không tạo', () => {
  const d = buildCampaignJsonLd({ ...base, eventDate: '2026-02-30', image: 'http://insecure/x.jpg' });
  assert.equal(d['@type'], 'WebPage');
  assert.equal(d.primaryImageOfPage, undefined);
  assert.equal(buildCampaignJsonLd({ ...base, eventDate: '2026-12-27', eventTime: '25h99' }).startDate, '2026-12-27');
  assert.equal(buildCampaignJsonLd({ ...base, title: '  ' }), null);
  assert.equal(buildCampaignJsonLd({ ...base, slug: '' }), null);
  assert.equal(buildCampaignJsonLd(null), null);
  const js = JSON.stringify(buildCampaignJsonLd({ ...base, title: '<script>alert(1)</script>' }));
  assert.doesNotThrow(() => JSON.parse(js));
});
