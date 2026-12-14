import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { INITIAL_CAMPAIGNS } from '../src/data/campaigns.js';
import { CAMPAIGN_PHOTOS } from '../src/data/campaignPhotos.js';
import { isUsableCampaignImage, withCampaignPhotos } from '../src/lib/campaignPhotoLayer.js';

const CLOUDINARY = /^https:\/\/res\.cloudinary\.com\/fmo6pfwj\/image\/upload\/v\d+\/ignisia-ptnk\/social\/fb_[A-Za-z0-9_]+\.jpg$/;

test('mọi chiến dịch trong seed đều có ảnh bìa thật (không còn đường dẫn /images/campaigns/)', () => {
  assert.equal(INITIAL_CAMPAIGNS.length, 18);
  for (const c of INITIAL_CAMPAIGNS) {
    assert.ok(CAMPAIGN_PHOTOS[c.id], `thiếu ảnh cho ${c.id}`);
    assert.match(c.image, CLOUDINARY, `ảnh bìa của ${c.id}`);
    assert.equal(c.image, CAMPAIGN_PHOTOS[c.id].cover, `seed và CAMPAIGN_PHOTOS lệch ở ${c.id}`);
  }
});

test('CAMPAIGN_PHOTOS: id có thật, bộ ảnh tối đa 8, không trùng ảnh, đều là ảnh Cloudinary', () => {
  const ids = new Set(INITIAL_CAMPAIGNS.map((c) => c.id));
  for (const [id, p] of Object.entries(CAMPAIGN_PHOTOS)) {
    assert.ok(ids.has(id), `id lạ: ${id}`);
    assert.ok(p.gallery.length <= 8, id);
    assert.equal(new Set(p.gallery).size, p.gallery.length, `ảnh trùng trong ${id}`);
    for (const u of [p.cover, ...p.gallery]) assert.match(u, CLOUDINARY, id);
    if (p.gallery.length) assert.equal(p.gallery[0], p.cover, `ảnh đầu bộ sưu tập nên là ảnh bìa (${id})`);
  }
});

test('ảnh trong CAMPAIGN_PHOTOS có trong bản sao lưu Cloudinary của repo', (t) => {
  // Tệp này do script sync-fb-cloudinary.mjs sinh ra và bị .gitignore chặn, nên bản tải mới từ GitHub không có: khi đó bỏ qua bài kiểm tra này.
  const cacheUrl = new URL('../.cloudinary-social-cache.json', import.meta.url);
  if (!existsSync(cacheUrl)) {
    t.skip('không có .cloudinary-social-cache.json trên máy này');
    return;
  }
  const cache = readFileSync(cacheUrl, 'utf8');
  for (const p of Object.values(CAMPAIGN_PHOTOS)) {
    for (const u of [p.cover, ...p.gallery]) {
      const file = u.split('/').pop();
      assert.ok(cache.includes(file), `không thấy ${file} trong .cloudinary-social-cache.json`);
    }
  }
});

test('withCampaignPhotos: thay ảnh trống / đường dẫn cũ, giữ ảnh Ban điều hành đã đặt', () => {
  const id = 'ws-solace-2024';
  const p = CAMPAIGN_PHOTOS[id];
  assert.equal(withCampaignPhotos({ id, image: '' }).image, p.cover);
  assert.equal(withCampaignPhotos({ id }).image, p.cover);
  assert.equal(withCampaignPhotos({ id, image: '/images/campaigns/ws-solace-2024.jpg' }).image, p.cover);
  const mine = 'https://res.cloudinary.com/fmo6pfwj/image/upload/v1/mine.jpg';
  assert.equal(withCampaignPhotos({ id, image: mine }).image, mine);
  assert.equal(withCampaignPhotos({ id: 'khong-co', image: '' }).image, '');
  assert.deepEqual(withCampaignPhotos(null), null);
});

test('withCampaignPhotos: chỉ thêm bộ ảnh khi chiến dịch chưa có', () => {
  const id = 'ws-solace-2024';
  assert.deepEqual(withCampaignPhotos({ id, image: '' }).gallery, CAMPAIGN_PHOTOS[id].gallery);
  const own = ['https://res.cloudinary.com/fmo6pfwj/image/upload/v1/a.jpg'];
  assert.deepEqual(withCampaignPhotos({ id, gallery: own }).gallery, own);
  assert.equal(withCampaignPhotos({ id, photos: own }).gallery, undefined);
  assert.equal(withCampaignPhotos({ id: 'camp-gui-mien-trung-2025' }).gallery, undefined);
});

test('isUsableCampaignImage', () => {
  assert.equal(isUsableCampaignImage(''), false);
  assert.equal(isUsableCampaignImage('   '), false);
  assert.equal(isUsableCampaignImage(undefined), false);
  assert.equal(isUsableCampaignImage('/images/campaigns/x.jpg'), false);
  assert.equal(isUsableCampaignImage('/images/banner-ignisia.jpg'), true);
  assert.equal(isUsableCampaignImage('https://res.cloudinary.com/a/b.jpg'), true);
});

test('dot-12.sql đặt đúng ảnh bìa cho 18 chiến dịch và rollback hoàn tác', () => {
  const up = readFileSync(new URL('../supabase/dot-12.sql', import.meta.url), 'utf8');
  const down = readFileSync(new URL('../supabase/dot-12-rollback.sql', import.meta.url), 'utf8');
  for (const [id, p] of Object.entries(CAMPAIGN_PHOTOS)) {
    assert.ok(up.includes(`'${id}', '${p.cover}'`), `dot-12.sql thiếu ${id}`);
    assert.ok(down.includes(`'${id}', '${p.cover}', '/images/campaigns/${id}.jpg'`), `rollback thiếu ${id}`);
  }
});
