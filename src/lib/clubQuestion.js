/*
 * "Gửi câu hỏi cho CLB" (supabase/dot-12c-bot-questions.sql).
 * Khi Bé Lửa chưa trả lời được, người dùng có thể gửi câu hỏi cho Ban Điều hành. Kiểm tra ở đây chỉ để báo lỗi sớm;
 * kiểm tra thật nằm trong hàm club_question_submit ở máy chủ. Câu hỏi được che email / số điện thoại / mật khẩu trước khi gửi.
 * Cách liên hệ (email hoặc số điện thoại) là tùy chọn và chỉ được lưu khi người gửi đồng ý.
 */
import { redactSensitive } from './chatText';

const EMAIL_RE = /^[a-z0-9._%+-]+@[a-z0-9-]+(\.[a-z0-9-]+)*\.[a-z]{2,}$/;

export const EMPTY_CLUB_QUESTION = { question: '', contact: '', consent: false, website: '' };

const cleanText = (v, n) => String(v == null ? '' : v).replace(/\s+/g, ' ').trim().slice(0, n);

/** Chuẩn hóa cách liên hệ: email viết thường, hoặc số điện thoại chỉ còn chữ số và dấu +. Trả '' nếu không có. */
export function normalizeContact(raw) {
  const v = cleanText(raw, 254).toLowerCase();
  if (!v) return '';
  return v.includes('@') ? v : v.replace(/[^0-9+]/g, '');
}

/** @returns {{ ok: boolean, errors: Record<string,string> }}  mã lỗi: required | contact | consent */
export function validateClubQuestion(form) {
  const f = form || {};
  const errors = {};
  if (cleanText(f.question, 600).length < 3) errors.question = 'required';
  const contact = normalizeContact(f.contact);
  if (contact) {
    const okEmail = contact.includes('@') && contact.length <= 254 && EMAIL_RE.test(contact);
    const okPhone = !contact.includes('@') && contact.replace(/\D/g, '').length >= 8 && contact.length <= 15;
    if (!okEmail && !okPhone) errors.contact = 'contact';
    else if (!f.consent) errors.consent = 'consent';
  }
  return { ok: Object.keys(errors).length === 0, errors };
}

/** Dữ liệu gửi lên. Câu hỏi đã che thông tin nhạy cảm (kể cả khi người dùng tự dán số điện thoại vào câu hỏi). */
export function buildClubQuestionPayload(form, lang = 'vi', clubEmails = []) {
  const f = form || {};
  const contact = normalizeContact(f.contact);
  const payload = {
    question: redactSensitive(cleanText(f.question, 500), clubEmails).slice(0, 500),
    lang: ['vi', 'en', 'zh'].includes(lang) ? lang : 'vi',
    website: cleanText(f.website, 100),
  };
  if (contact) {
    payload.contact = contact;
    payload.consent = f.consent === true;
  }
  return payload;
}

export function clubQuestionErrorKey(error) {
  const msg = String((error && error.message) || error || '').toLowerCase();
  const code = String((error && error.code) || '');
  if (code === 'PGRST202' || msg.includes('could not find the function')) return 'missing';
  if (msg.includes('too_many')) return 'too_many';
  if (msg.includes('no_consent')) return 'consent';
  if (msg.includes('invalid_contact')) return 'contact';
  if (msg.includes('invalid_input')) return 'invalid';
  if (msg.includes('network') || msg.includes('fetch')) return 'network';
  return 'other';
}

/** @returns {Promise<{ok:true}|{ok:false,error:string,fields?:Record<string,string>}>} */
export async function submitClubQuestion(client, form, lang = 'vi', clubEmails = []) {
  if (!client || typeof client.rpc !== 'function') return { ok: false, error: 'missing' };
  const v = validateClubQuestion(form);
  if (!v.ok) return { ok: false, error: 'invalid', fields: v.errors };
  try {
    const { error } = await client.rpc('club_question_submit', { p: buildClubQuestionPayload(form, lang, clubEmails) });
    return error ? { ok: false, error: clubQuestionErrorKey(error) } : { ok: true };
  } catch (e) {
    return { ok: false, error: clubQuestionErrorKey(e) };
  }
}

const STATUS_LABEL = { new: 'Mới', answered: 'Đã trả lời', added_to_faq: 'Đã thêm vào Hỏi đáp', spam: 'Rác' };
export const CLUB_QUESTION_STATUSES = Object.keys(STATUS_LABEL);
export const clubQuestionStatusLabel = (s) => STATUS_LABEL[s] || s || '';
