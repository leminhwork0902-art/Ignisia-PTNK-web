/* Hàm thuần cho khối "Thành tích mạng xã hội" (tách riêng để kiểm thử được mà không cần giao diện). */

/** "2026-12-07" -> "07/12/2026" (vi), "Dec 7, 2026" (en), "2026年12月7日" (zh). Sai định dạng thì trả ''. */
export function formatAsOf(iso, lang) {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(iso || ''));
  if (!m) return '';
  const [, y, mo, d] = m;
  if (lang === 'zh') return `${y}年${Number(mo)}月${Number(d)}日`;
  if (lang === 'en') {
    const names = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
    return `${names[Number(mo) - 1] || mo} ${Number(d)}, ${y}`;
  }
  return `${d}/${mo}/${y}`;
}
