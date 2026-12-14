/*
 * Nội dung áp phích A4 của một chiến dịch: tiêu đề, thời gian, địa điểm và mã QR trỏ về trang chiến dịch.
 * Chỉ dùng thông tin vốn đã công khai trên trang chiến dịch. Không in số tiền (giấy in không cập nhật được) và không in số điện thoại cá nhân.
 */
import { qrDataUri } from './qr.js';
import { formatDateIso } from './format.js';
import { clip, printOrigin } from './printSheet.js';
import { campaignSlug } from './seoFeeds.js';

const ISO = /^\d{4}-\d{2}-\d{2}$/;

/** Đường dẫn trang chiến dịch dùng trong mã QR (có `utm_source=poster` để biết lượt quét từ áp phích). */
export function posterUrl(campaign, origin) {
  const slug = campaignSlug(campaign);
  return slug ? `${printOrigin(origin)}/chien-dich/${slug}?utm_source=poster` : `${printOrigin(origin)}/chien-dich?utm_source=poster`;
}

/** Dòng "Thời gian": ưu tiên giờ giấc đã nhập tay, sau đó mới tới ngày diễn ra. */
export function posterWhen(campaign, lang = 'vi') {
  const t = String((campaign && campaign.eventTime) || '').trim();
  const d = campaign && ISO.test(String(campaign.eventDate || '')) ? formatDateIso(campaign.eventDate, lang) : '';
  if (t && d && !t.includes(d)) return clip(`${t} · ${d}`, 90);
  return clip(t || d, 90);
}

export function posterWhere(campaign) {
  return clip((campaign && (campaign.eventAddress || campaign.location)) || '', 110);
}

/**
 * @returns {{title:string, summary:string, when:string, where:string, url:string, shortUrl:string, qr:string, ended:boolean, code:string}}
 */
export function buildPosterModel(campaign, { origin = '', lang = 'vi', ended = false } = {}) {
  const url = posterUrl(campaign, origin);
  return {
    title: clip(campaign && campaign.title, 90),
    summary: clip(campaign && campaign.summary, 230),
    when: posterWhen(campaign, lang),
    where: posterWhere(campaign),
    url,
    shortUrl: url.replace(/^https:\/\//, '').replace(/\?.*$/, ''),
    qr: qrDataUri(url, { border: 0 }),
    ended: Boolean(ended),
    code: String((campaign && campaign.code) || '').trim().slice(0, 24),
  };
}
