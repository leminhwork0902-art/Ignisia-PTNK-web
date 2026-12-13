// Gắn ảnh thật cho chiến dịch khi dữ liệu chưa có ảnh dùng được.
// - Bảng campaigns cũ trỏ vào /images/campaigns/*.jpg (thư mục này không tồn tại) hoặc để trống: dùng ảnh bìa trong CAMPAIGN_PHOTOS.
// - Chiến dịch chưa có bộ ảnh (gallery / photos): dùng bộ ảnh trong CAMPAIGN_PHOTOS.
// Ảnh Ban điều hành đã tự đặt (đường dẫn khác) luôn được giữ nguyên.
import { CAMPAIGN_PHOTOS } from '../data/campaignPhotos';

const LEGACY_IMAGE_PATH = /^\/images\/campaigns\//;

export function isUsableCampaignImage(url) {
  return typeof url === 'string' && url.trim() !== '' && !LEGACY_IMAGE_PATH.test(url.trim());
}

export function withCampaignPhotos(camp, photos = CAMPAIGN_PHOTOS) {
  if (!camp || typeof camp !== 'object') return camp;
  const p = photos[camp.id];
  if (!p) return camp;
  const next = { ...camp };
  if (!isUsableCampaignImage(camp.image) && p.cover) next.image = p.cover;
  const hasGallery =
    (Array.isArray(camp.gallery) && camp.gallery.length > 0) ||
    (Array.isArray(camp.photos) && camp.photos.length > 0);
  if (!hasGallery && Array.isArray(p.gallery) && p.gallery.length > 0) next.gallery = p.gallery;
  return next;
}
