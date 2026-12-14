/*
 * Biểu mẫu "Đồng hành cùng chúng mình" (supabase/dot-12b-sponsor.sql).
 * Web chỉ LƯU lời nhắn để Ban Điều hành liên hệ lại. Kiểm tra ở đây chỉ để báo lỗi sớm cho người dùng;
 * kiểm tra thật nằm trong hàm sponsor_inquiry_submit ở máy chủ.
 */
export const SPONSOR_KINDS = [
  { id: 'cash', label: ['Tài trợ bằng tiền', 'Cash support', '资金赞助'] },
  { id: 'in_kind', label: ['Tài trợ hiện vật', 'In-kind gifts', '实物赞助'] },
  { id: 'venue', label: ['Cho mượn địa điểm', 'Venue', '提供场地'] },
  { id: 'media', label: ['Đối tác truyền thông', 'Media partner', '媒体合作'] },
  { id: 'expertise', label: ['Chia sẻ chuyên môn, hướng dẫn workshop', 'Expertise or workshop mentoring', '专业分享或工作坊指导'] },
  { id: 'other', label: ['Hình thức khác', 'Something else', '其他方式'] },
];

export const SPONSOR_BUDGETS = [
  { id: 'undecided', label: ['Chưa quyết định', 'Not decided yet', '尚未决定'] },
  { id: 'under_5m', label: ['Dưới 5 triệu đồng', 'Under 5 million VND', '500 万越南盾以下'] },
  { id: '5_20m', label: ['5 đến 20 triệu đồng', '5 to 20 million VND', '500 万到 2000 万越南盾'] },
  { id: '20_50m', label: ['20 đến 50 triệu đồng', '20 to 50 million VND', '2000 万到 5000 万越南盾'] },
  { id: 'over_50m', label: ['Trên 50 triệu đồng', 'Over 50 million VND', '5000 万越南盾以上'] },
];

const EMAIL_RE = /^[a-z0-9._%+-]+@[a-z0-9-]+(\.[a-z0-9-]+)*\.[a-z]{2,}$/;
const KIND_IDS = new Set(SPONSOR_KINDS.map((k) => k.id));
const BUDGET_IDS = new Set(SPONSOR_BUDGETS.map((b) => b.id));

export const EMPTY_SPONSOR_FORM = {
  org: '',
  contactName: '',
  email: '',
  phone: '',
  kinds: [],
  budget: 'undecided',
  interest: '',
  timeframe: '',
  benefits: '',
  deckUrl: '',
  note: '',
  consent: false,
};

const clean = (v, n) => String(v == null ? '' : v).replace(/\s+/g, ' ').trim().slice(0, n);

export function cleanPhone(v) {
  return String(v == null ? '' : v).replace(/[^0-9+]/g, '').slice(0, 20);
}

/** @returns {{ ok: boolean, errors: Record<string,string> }}  mã lỗi: required | invalid | contact | consent */
export function validateSponsorForm(form) {
  const f = form || {};
  const errors = {};
  if (clean(f.org, 200).length < 2) errors.org = 'required';
  if (clean(f.contactName, 200).length < 2) errors.contactName = 'required';
  const email = clean(f.email, 300).toLowerCase();
  const phone = cleanPhone(f.phone);
  if (email && !(email.length >= 5 && email.length <= 254 && EMAIL_RE.test(email))) errors.email = 'invalid';
  if (phone && (phone.length < 8 || phone.length > 20)) errors.phone = 'invalid';
  if (!email && !phone) errors.contact = 'contact';
  const deck = clean(f.deckUrl, 400);
  if (deck && !(/^https:\/\//i.test(deck) && deck.length <= 300)) errors.deckUrl = 'invalid';
  if (!f.consent) errors.consent = 'consent';
  return { ok: Object.keys(errors).length === 0, errors };
}

export function buildSponsorPayload(form, lang = 'vi') {
  const f = form || {};
  const kinds = [...new Set((Array.isArray(f.kinds) ? f.kinds : []).filter((k) => KIND_IDS.has(k)))];
  return {
    org: clean(f.org, 120),
    contact_name: clean(f.contactName, 80),
    email: clean(f.email, 254).toLowerCase(),
    phone: cleanPhone(f.phone),
    kinds,
    budget: BUDGET_IDS.has(f.budget) ? f.budget : 'undecided',
    interest: clean(f.interest, 200),
    timeframe: clean(f.timeframe, 120),
    benefits: clean(f.benefits, 500),
    deck_url: clean(f.deckUrl, 300),
    note: String(f.note == null ? '' : f.note).trim().slice(0, 1500),
    lang: ['vi', 'en', 'zh'].includes(lang) ? lang : 'vi',
    consent: f.consent === true,
  };
}

export function sponsorErrorKey(error) {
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
export async function submitSponsorInquiry(client, form, lang = 'vi') {
  if (!client || typeof client.rpc !== 'function') return { ok: false, error: 'missing' };
  const v = validateSponsorForm(form);
  if (!v.ok) return { ok: false, error: 'invalid', fields: v.errors };
  try {
    const { error } = await client.rpc('sponsor_inquiry_submit', { p: buildSponsorPayload(form, lang) });
    return error ? { ok: false, error: sponsorErrorKey(error) } : { ok: true };
  } catch (e) {
    return { ok: false, error: sponsorErrorKey(e) };
  }
}

const STATUS_LABEL = { new: 'Mới', contacted: 'Đã liên hệ', done: 'Xong', spam: 'Rác' };

/** Xuất CSV cho Ban Điều hành (an toàn công thức nhờ csvCell ở lib/csv). */
export function inquiriesToCsvRows(rows) {
  const headers = ['Ngày gửi', 'Đơn vị', 'Người liên hệ', 'Email', 'SĐT', 'Hình thức', 'Ngân sách dự kiến', 'Sự kiện quan tâm', 'Thời gian', 'Quyền lợi mong muốn', 'Hồ sơ', 'Ghi chú', 'Trạng thái'];
  const kindName = (id) => (SPONSOR_KINDS.find((k) => k.id === id) || { label: [id] }).label[0];
  const budgetName = (id) => (SPONSOR_BUDGETS.find((b) => b.id === id) || { label: [id] }).label[0];
  const body = (rows || []).map((r) => [
    String(r.created_at || '').slice(0, 10),
    r.org || '',
    r.contact_name || '',
    r.email || '',
    r.phone || '',
    (r.kinds || []).map(kindName).join('; '),
    budgetName(r.budget),
    r.interest || '',
    r.timeframe || '',
    r.benefits || '',
    r.deck_url || '',
    r.note || '',
    STATUS_LABEL[r.status] || r.status || '',
  ]);
  return { headers, rows: body };
}
