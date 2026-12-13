/*
 * Số liệu "tụi mình đã làm được" cho trang Nhà tài trợ.
 * KHÔNG nhập số riêng ở đây: mọi con số lấy thẳng từ Hành trình (journeySeed.js), nơi đã đối chiếu với ấn phẩm và bài tổng kết
 * trên Fanpage. Sửa một chỗ thì cả Hành trình lẫn trang này cùng đổi.
 */
import { JOURNEY_SEED } from './journeySeed.js';

/** Các mốc có số liệu rõ ràng, theo thứ tự hiển thị (mới trước). */
export const IMPACT_IDS = ['pinocchia-2025-12', 'central-2025-11', 'kimchi2-2025-03-29', 'meals500-2024-12-29', 'solace-2024-12-07'];

const pick = (o, lang) => (o ? o[lang] || o.vi || '' : '');

/** "27/12/2025" khi ngày chắc chắn, "12/2025" khi chỉ chắc tháng. */
export function formatImpactDate(entry) {
  const [y, m, d] = String(entry.happenedOn || '').split('-');
  if (!y || !m) return '';
  return entry.approx || !d ? `${m}/${y}` : `${d}/${m}/${y}`;
}

const nf = (n, lang) => new Intl.NumberFormat(lang === 'vi' ? 'vi-VN' : 'en-US').format(n);

const OVER = { vi: ['hơn', 'Hơn '], en: ['over', 'Over '], zh: ['超过|逾|多于', '超过 '] };

/** Nguồn ghi "hơn 30.000.000" thì ô số liệu cũng phải ghi "Hơn 30.000.000", không được rút gọn thành con số tròn. */
function qualifier(numText, sources, lang) {
  const [pattern, prefix] = OVER[lang] || OVER.vi;
  const esc = numText.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const re = new RegExp(`(?:${pattern})\\s*${esc}`, 'i');
  return sources.some((s) => re.test(String(s || ''))) ? prefix : '';
}

/** Danh sách thẻ tác động cho ngôn ngữ `lang`. Mục nào không tìm thấy trong Hành trình thì bỏ qua. */
export function impactItems(lang = 'vi', seed = JOURNEY_SEED) {
  const byId = new Map(seed.map((e) => [e.id, e]));
  return IMPACT_IDS.map((id) => byId.get(id))
    .filter(Boolean)
    .map((e) => {
      const figures = [];
      const note = pick(e.note, lang);
      const gifts = pick(e.gifts, lang);
      if (e.amount > 0) {
        const n = nf(e.amount, lang);
        const q = qualifier(n, [note, gifts], lang);
        figures.push(lang === 'vi' ? `${q}${n} VNĐ` : lang === 'zh' ? `${q}${n} 越南盾` : `${q}${n} VND`);
      }
      if (e.meals > 0) figures.push(lang === 'vi' ? `${nf(e.meals, lang)} phần ăn` : lang === 'zh' ? `${nf(e.meals, lang)} 份餐` : `${nf(e.meals, lang)} meals`);
      return {
        id: e.id,
        date: formatImpactDate(e),
        title: pick(e.title, lang),
        note,
        gifts,
        figures,
        campaignId: e.campaignId || '',
        approx: Boolean(e.approx),
      };
    });
}
