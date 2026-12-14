/*
 * Phần thuần của tab "Giám sát" (/quan-ly): gom phản hồi 👎 của Bé Lửa, tạo bản nháp ghi chú từ một phản hồi,
 * và xuất CSV câu hỏi gửi cho CLB. Không gọi mạng ở đây để kiểm thử được.
 */
import { redactSensitive } from './chatText.js';

const clip = (v, n) => String(v == null ? '' : v).replace(/\s+/g, ' ').trim().slice(0, n);
const norm = (v) => clip(v, 300).toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/đ/g, 'd').replace(/[^a-z0-9一-鿿]+/g, ' ').trim();

/**
 * Gom các dòng chat_feedback theo câu hỏi (không phân biệt hoa thường, dấu, dấu câu).
 * @param {{id?:any, at?:string, rating:number, question?:string, answer?:string, lang?:string, source?:string}[]} rows
 * @returns {{ key:string, question:string, answer:string, lang:string, source:string, down:number, up:number, last:string, ids:any[] }[]}
 *   Chỉ nhóm có ít nhất một 👎; nhiều 👎 lên trước, bằng nhau thì mới hơn lên trước.
 */
export function groupFeedback(rows) {
  const map = new Map();
  (Array.isArray(rows) ? rows : []).forEach((r) => {
    if (!r || (r.rating !== 1 && r.rating !== -1)) return;
    const q = redactSensitive(clip(r.question, 300));
    const key = norm(q);
    if (!key) return;
    const g = map.get(key) || { key, question: clip(q, 300), answer: '', lang: r.lang || 'vi', source: r.source || 'ai', down: 0, up: 0, last: '', ids: [] };
    if (r.rating === -1) {
      g.down += 1;
      if (!g.last || String(r.at || '') >= g.last) {
        g.last = String(r.at || '');
        g.answer = clip(redactSensitive(clip(r.answer, 600)), 600);
        g.lang = r.lang || g.lang;
        g.source = r.source || g.source;
      }
      g.ids.push(r.id);
    } else {
      g.up += 1;
    }
    map.set(key, g);
  });
  return [...map.values()].filter((g) => g.down > 0).sort((a, b) => b.down - a.down || b.last.localeCompare(a.last));
}

/**
 * Bản nháp ghi chú cho Bé Lửa từ một nhóm phản hồi 👎. Luôn là bản nháp (status 'draft') nên không bao giờ hiện ra
 * cho khách trước khi người của CLB viết câu trả lời đúng và đổi sang "Đã đăng". Câu hỏi được che thông tin nhạy cảm.
 */
export function noteDraftFromFeedback(group) {
  const q = clip(redactSensitive(group && group.question), 300);
  const a = clip(redactSensitive(group && group.answer), 300);
  const title = clip(q || 'Câu hỏi cần bổ sung', 160);
  const body = clip(
    `Câu hỏi người dùng đã chê câu trả lời (${group && group.down ? group.down : 1} lượt 👎): "${q}". ` +
      (a ? `Câu trả lời trước đó của Bé Lửa: "${a}". ` : '') +
      'CẦN VIẾT: câu trả lời đúng của CLB, rồi đổi trạng thái sang "Đã đăng".',
    4000
  );
  return { title, body, audience: 'public', status: 'draft', sort: 0 };
}

/** Hàng CSV của câu hỏi gửi cho CLB. Không xuất cách liên hệ để thông tin cá nhân không đi theo tệp. */
export function questionsToCsvRows(rows) {
  const headers = ['Ngày', 'Trạng thái', 'Ngôn ngữ', 'Câu hỏi', 'Ghi chú'];
  const data = (Array.isArray(rows) ? rows : []).map((r) => [String(r.created_at || '').slice(0, 10), r.status || '', r.lang || '', clip(r.question, 500), clip(r.note, 500)]);
  return { headers, rows: data };
}

export const QUESTION_STATUS_FLOW = ['new', 'answered', 'added_to_faq', 'spam'];
