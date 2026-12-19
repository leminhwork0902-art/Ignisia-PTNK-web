// src/lib/campaignForm.js
/*
 * Dữ liệu và kiểm tra cho form tạo / sửa chiến dịch & workshop. Hàm thuần (không React, không trình duyệt) nên có kiểm thử riêng.
 */
import { CLUB_CONFIG } from '../data/clubConfig';
import { formatMoneyInput, parseMoneyInput } from './moneyInput';
import { getDaysLeftFromEndDate, isValidIsoDate } from './time';
import { cleanImageDescription } from './imageDescription';
import { cleanExpenseExtras } from './receiptMask';
import { cleanCauses } from './campaignCauses';
import { cleanExpenseGroup } from './expenseGroups';
import { IMPACT_COST_MAX, IMPACT_COST_MIN, cleanImpactLabel, validateImpactFields } from './campaignImpact';

export const EMPTY_POST_REPORT = {
  isVerified: false,
  completedDate: '',
  summary: '',
  thankYouLetterUrl: '',
  thankYouLetterCaption: '',
  highlights: [],
  impactStats: [],
  gallery: [],
};

export const EMPTY_FORM = {
  itemType: 'project',
  isCompleted: false,
  gen: '',
  genLabel: '',
  placeSlug: '',
  title: '',
  code: '',
  category: 'Trẻ em & Giáo dục',
  location: '',
  eventAddress: '',
  eventTime: '',
  recipientAddress: '',
  recipientOrg: `Quỹ Thiện nguyện ${CLUB_CONFIG.name}`,
  sponsorsText: '',
  causes: [],
  impactUnitLabel: '',
  impactUnitCost: '',
  registrationUrl: '',
  bookletUrl: '',
  socialUrl: '',
  postUrl: '',
  goal: '',
  raised: '0',
  supporters: '0',
  daysLeft: '30',
  endDate: '',
  eventDate: '',
  image: CLUB_CONFIG.banner,
  imageDescription: '',
  summary: '',
  storyTitle: '',
  storyContent: '',
  contentBlocks: [],
  activities: [],
  expenseBreakdown: [],
  postReport: EMPTY_POST_REPORT,
};

export const str = (v, fallback = '') => (typeof v === 'string' ? v : v === null || v === undefined ? fallback : String(v));
export const isObj = (v) => v !== null && typeof v === 'object' && !Array.isArray(v);

const MAX_SPONSORS = 12;
const foldKey = (s) => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/đ/gi, 'd').toLowerCase();

/** Danh sách nhà tài trợ lưu trong chiến dịch (chuỗi hoặc {name, role}) thành các dòng "Tên | vai trò" để sửa trong một ô chữ. */
export function sponsorsToText(list) {
  return (Array.isArray(list) ? list : [])
    .map((s) => {
      if (typeof s === 'string') return s.trim();
      if (!isObj(s)) return '';
      const name = str(s.name).trim();
      const role = str(s.role).trim();
      return name ? (role ? `${name} | ${role}` : name) : '';
    })
    .filter(Boolean)
    .join('\n');
}

/** Ngược lại: mỗi dòng một đơn vị, "Tên | vai trò" (vai trò có thể bỏ). Bỏ dòng trống và trùng tên, tối đa 12 đơn vị. */
export function parseSponsorsText(text) {
  const seen = new Set();
  const out = [];
  str(text)
    .split(/\r?\n/)
    .forEach((line) => {
      if (out.length >= MAX_SPONSORS) return;
      const clean = line.replace(/^\s*[-•*]+\s*/, '');
      const cut = clean.indexOf('|');
      const name = (cut >= 0 ? clean.slice(0, cut) : clean).replace(/\s+/g, ' ').trim().slice(0, 80);
      const role = cut >= 0 ? clean.slice(cut + 1).replace(/\s+/g, ' ').trim().slice(0, 60) : '';
      const key = foldKey(name);
      if (!name || seen.has(key)) return;
      seen.add(key);
      out.push(role ? { name, role } : name);
    });
  return out;
}

/** Bóc URL trần nếu dữ liệu cũ từng lỡ dán dạng Markdown `[url](url)`. */
export function unwrapLink(value) {
  const raw = str(value).trim();
  const md = /^\[[^\]]*\]\((https?:\/\/[^)\s]+)\)$/i.exec(raw);
  return md ? md[1] : raw;
}

/** Dựng dữ liệu cho form từ một chiến dịch. Mọi trường chữ đều thành chuỗi (cơ sở dữ liệu có thể trả về null) để form không bị lỗi. */
export function buildFormFromCampaign(c) {
  const src = isObj(c) ? c : {};
  const isMW =
    src.itemType === 'merch_workshop' ||
    ['Ấn phẩm gây quỹ', 'Workshop', 'Merch & Workshop', 'Ấn phẩm', 'Ấn phẩm & Merch'].includes(src.category);
  const ended = (Number(src.daysLeft) || 0) <= 0;
  const rawReport = isObj(src.postReport) ? src.postReport : {};
  const highlights = (Array.isArray(rawReport.highlights) ? rawReport.highlights : [])
    .map((h) => str(h).trim())
    .filter(Boolean);
  const stats = (Array.isArray(rawReport.impactStats) ? rawReport.impactStats : Array.isArray(rawReport.impactMetrics) ? rawReport.impactMetrics : [])
    .filter(isObj)
    .map((st, i) => ({ id: str(st.id) || `stat-${i}`, value: str(st.value), label: str(st.label) }));
  const gallery = (Array.isArray(rawReport.gallery) ? rawReport.gallery : Array.isArray(rawReport.acceptancePhotos) ? rawReport.acceptancePhotos : [])
    .map((g) => (typeof g === 'string' ? { url: g } : g))
    .filter(isObj)
    .map((g, i) => ({ id: str(g.id) || `gal-${i}`, url: str(g.url), caption: str(g.caption) }));
  const money = (n) => (Number(n) > 0 ? formatMoneyInput(n) : '');

  const normalizedActivities = (Array.isArray(src.activities) ? src.activities : [])
    .map((a) => (typeof a === 'string' ? { date: '', title: a, desc: '' } : a))
    .filter(isObj)
    .map((a) => ({ date: str(a.date), title: str(a.title), desc: str(a.desc) }))
    .filter((a) => a.title.trim() || a.desc.trim());

  const normalizedExpenses = (Array.isArray(src.expenseBreakdown) ? src.expenseBreakdown : [])
    .filter(isObj)
    .map((e) => ({
      label: str(e.label || e.item),
      amount: Number(e.amount) > 0 ? formatMoneyInput(e.amount) : str(e.amount),
      note: str(e.note),
      ...cleanExpenseExtras(e),
      ...(cleanExpenseGroup(e.group) ? { group: cleanExpenseGroup(e.group) } : {}),
    }));

  return {
    ...EMPTY_FORM,
    itemType: isMW ? 'merch_workshop' : 'project',
    isCompleted: ended,
    gen: str(src.gen),
    genLabel: str(src.genLabel),
    placeSlug: str(src.placeSlug),
    title: str(src.title),
    code: str(src.code),
    category: str(src.category) || EMPTY_FORM.category,
    location: str(src.location),
    eventAddress: str(src.eventAddress),
    eventTime: str(src.eventTime),
    recipientAddress: str(src.recipientAddress),
    recipientOrg: str(src.recipientOrg) || EMPTY_FORM.recipientOrg,
    sponsorsText: sponsorsToText(src.sponsors),
    causes: cleanCauses(src.causes),
    impactUnitLabel: cleanImpactLabel(src.impactUnitLabel),
    impactUnitCost: Number(src.impactUnitCost) > 0 ? formatMoneyInput(src.impactUnitCost) : '',
    registrationUrl: unwrapLink(src.registrationUrl),
    bookletUrl: unwrapLink(src.bookletUrl),
    socialUrl: unwrapLink(src.socialUrl),
    postUrl: unwrapLink(src.postUrl),
    goal: money(src.goal),
    raised: Number(src.raised) > 0 ? formatMoneyInput(src.raised) : '0',
    supporters: String(Math.max(0, Math.round(Number(src.supporters) || 0))),
    daysLeft: ended ? '0' : String(Math.max(0, Math.round(Number(src.daysLeft) || 30))),
    endDate: ended ? '' : isValidIsoDate(src.endDate) ? src.endDate : '',
    eventDate: isValidIsoDate(src.eventDate) ? src.eventDate : '',
    image: str(src.image) || CLUB_CONFIG.banner,
    imageDescription: cleanImageDescription(src.imageDescription),
    summary: str(src.summary),
    storyTitle: str(src.storyTitle),
    storyContent: str(src.storyContent),
    contentBlocks: (Array.isArray(src.contentBlocks) ? src.contentBlocks : [])
      .filter(isObj)
      .map((b, i) => ({ ...b, id: str(b.id) || `blk-${Date.now()}-${i}`, type: str(b.type) || 'paragraph' })),
    activities: normalizedActivities,
    expenseBreakdown: normalizedExpenses,
    postReport: {
      ...EMPTY_POST_REPORT,
      isVerified: Boolean(rawReport.isVerified ?? rawReport.enabled ?? (str(rawReport.summary).trim() || highlights.length > 0)),
      completedDate: str(rawReport.completedDate),
      summary: str(rawReport.summary),
      thankYouLetterUrl: unwrapLink(rawReport.thankYouLetterUrl),
      thankYouLetterCaption: str(rawReport.thankYouLetterCaption) || str(rawReport.thankYouNote),
      highlights,
      impactStats: stats,
      gallery,
    },
  };
}

function isHttpLink(value) {
  try {
    const u = new URL(unwrapLink(value));
    return u.protocol === 'https:' || u.protocol === 'http:';
  } catch {
    return false;
  }
}

/**
 * Kiểm tra form. Trả về { errors: { khóa: { tab, vi, en, zh } }, firstTab }.
 * Thiếu tên: báo rõ dù đang ở tab nào (trước đây bấm Lưu ở tab 2–4 mà thiếu tên thì không có gì xảy ra).
 */
export function validateCampaignForm(form) {
  const errors = {};
  if (!str(form.title).trim()) {
    errors.title = { tab: 'basic', vi: 'Hãy nhập tên chiến dịch / workshop.', en: 'Enter the campaign / workshop name.', zh: '请输入项目 / 工作坊名称。' };
  }
  [
    ['goal', 'Mục tiêu', 'Goal', '目标'],
    ['raised', 'Số tiền đã nhận', 'Amount raised', '已收金额'],
    ['supporters', 'Lượt ủng hộ', 'Supporters', '支持人数'],
  ].forEach(([key, vi, en, zh]) => {
    const v = str(form[key]).trim();
    if (v && parseMoneyInput(v) === null) {
      errors[key] = { tab: 'basic', vi: `${vi}: chưa hiểu số này. Gõ kiểu 1500000, 1.500.000 hoặc 1,5tr.`, en: `${en}: could not read this number. Try 1500000, 1,500,000 or 1.5m.`, zh: `${zh}：无法识别该数字。请输入如 1500000 或 1,500,000。` };
    }
  });
  [
    ['registrationUrl', 'Link form đăng ký', 'Registration link', '报名链接'],
    ['bookletUrl', 'Link booklet / hồ sơ', 'Booklet link', '手册链接'],
    ['socialUrl', 'Link bài đăng mạng xã hội', 'Social post link', '社交帖链接'],
    ['postUrl', 'Link bài viết liên quan', 'Related post link', '相关文章链接'],
  ].forEach(([key, vi, en, zh]) => {
    if (str(form[key]).trim() && !isHttpLink(form[key])) {
      errors[key] = {
        tab: 'basic',
        vi: `${vi} phải bắt đầu bằng https://`,
        en: `${en} must start with https://`,
        zh: `${zh}必须以 https:// 开头。`,
      };
    }
  });
  const impactProblem = validateImpactFields(form.impactUnitLabel, parseMoneyInput(str(form.impactUnitCost).trim()), form.impactUnitCost);
  if (impactProblem) {
    errors.impactUnit = {
      tab: 'basic',
      vi: impactProblem === 'both' ? 'Đơn vị tác động: cần điền cả tên đơn vị và đơn giá, hoặc để trống cả hai.' : `Đơn giá của đơn vị tác động phải từ ${IMPACT_COST_MIN.toLocaleString('vi-VN')} đến ${IMPACT_COST_MAX.toLocaleString('vi-VN')} đồng.`,
      en: impactProblem === 'both' ? 'Impact unit: fill in both the unit name and its price, or leave both empty.' : `The impact unit price must be between ${IMPACT_COST_MIN.toLocaleString('en-US')} and ${IMPACT_COST_MAX.toLocaleString('en-US')} VND.`,
      zh: impactProblem === 'both' ? '影响单位：请同时填写单位名称和单价，或两项都留空。' : `影响单位的单价必须在 ${IMPACT_COST_MIN.toLocaleString('en-US')} 到 ${IMPACT_COST_MAX.toLocaleString('en-US')} 越南盾之间。`,
    };
  }
  const badExpense = (form.expenseBreakdown || []).findIndex((ex) => {
    const label = str(ex.label || ex.item).trim();
    const amount = str(ex.amount).trim();
    return (label && amount && parseMoneyInput(amount) === null) || (!label && amount);
  });
  if (badExpense >= 0) {
    errors.expense = { tab: 'plan', vi: `Cơ cấu chi, dòng ${badExpense + 1}: cần tên hạng mục và số tiền hợp lệ.`, en: `Spending breakdown, row ${badExpense + 1}: needs a name and a valid amount.`, zh: `支出明细第 ${badExpense + 1} 行：需要名称和有效金额。` };
  }
  const order = ['basic', 'story', 'plan', 'report'];
  const firstTab = order.find((t) => Object.values(errors).some((e) => e.tab === t)) || '';
  return { errors, firstTab };
}

/** Biến form đã kiểm tra thành dữ liệu lưu. `id` giữ nguyên mã khi bấm Lưu lại sau lỗi (không tạo bản trùng). */
export function buildCampaignPayload(form, { id, now = Date.now() } = {}) {
  const cleanCode = str(form.code || 'IGNISIA')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-zA-Z0-9]/g, '')
    .toUpperCase();

  const cleanedActivities = (form.activities || [])
    .map((a) => (typeof a === 'string' ? { date: '', title: a, desc: '' } : a))
    .filter((a) => isObj(a) && (str(a.title).trim() || str(a.desc).trim()))
    .map((a) => ({ date: str(a.date).trim(), title: str(a.title).trim(), desc: str(a.desc).trim() }));

  const cleanedExpenses = (form.expenseBreakdown || [])
    .filter(isObj)
    .map((ex) => {
      const label = str(ex.label || ex.item).trim();
      const amount = parseMoneyInput(ex.amount) || 0;
      const note = str(ex.note).trim();
      const group = cleanExpenseGroup(ex.group);
      return { label, amount, ...(note ? { note } : {}), ...cleanExpenseExtras(ex), ...(group ? { group } : {}) };
    })
    .filter((ex) => ex.label && ex.amount > 0);

  const rawRep = isObj(form.postReport) ? form.postReport : EMPTY_POST_REPORT;
  const cleanedHighlights = (Array.isArray(rawRep.highlights) ? rawRep.highlights : [])
    .map((h) => str(h).trim())
    .filter(Boolean);
  const cleanedStats = (rawRep.impactStats || [])
    .filter((st) => isObj(st) && (str(st.value).trim() || str(st.label).trim()))
    .map((st, i) => ({ id: str(st.id) || `stat-${now}-${i}`, value: str(st.value).trim(), label: str(st.label).trim() }));
  const cleanedGallery = (rawRep.gallery || [])
    .filter((g) => isObj(g) && str(g.url).trim())
    .map((g, i) => ({ id: str(g.id) || `gal-${now}-${i}`, url: str(g.url).trim(), caption: str(g.caption).trim() }));
  const hasReportContent =
    Boolean(rawRep.isVerified) ||
    Boolean(str(rawRep.summary).trim()) ||
    Boolean(str(rawRep.thankYouLetterUrl).trim()) ||
    cleanedHighlights.length > 0 ||
    cleanedStats.length > 0 ||
    cleanedGallery.length > 0;
  const cleanedPostReport = hasReportContent
    ? {
        enabled: true,
        isVerified: true,
        completedDate: str(rawRep.completedDate).trim(),
        summary: str(rawRep.summary).trim(),
        thankYouLetterUrl: unwrapLink(rawRep.thankYouLetterUrl),
        thankYouLetterCaption: str(rawRep.thankYouLetterCaption).trim(),
        thankYouNote: str(rawRep.thankYouLetterCaption).trim(),
        highlights: cleanedHighlights,
        impactStats: cleanedStats,
        impactMetrics: cleanedStats,
        gallery: cleanedGallery,
        acceptancePhotos: cleanedGallery,
      }
    : null;

  // Có ngày kết thúc thì số ngày còn lại tính theo giờ Việt Nam. Chiến dịch đã đánh dấu "đã diễn ra" thì bỏ ngày kết thúc.
  const finalEndDate = !form.isCompleted && isValidIsoDate(form.endDate) ? form.endDate : '';
  const finalDaysLeft = form.isCompleted
    ? 0
    : finalEndDate
      ? getDaysLeftFromEndDate(finalEndDate)
      : Math.max(1, Math.round(Number(form.daysLeft)) || 15);

  const cleanEventTime = str(form.eventTime).trim().slice(0, 160);
  const payload = {
    id,
    itemType: form.itemType === 'merch_workshop' ? 'merch_workshop' : 'project',
    title: str(form.title).trim(),
    code: cleanCode || 'IGNISIA',
    category: str(form.category).trim() || 'Cộng đồng',
    location: str(form.location).trim() || 'TP. Hồ Chí Minh',
    eventAddress: str(form.eventAddress).trim(),
    eventTime: cleanEventTime,
    recipientAddress: str(form.recipientAddress).trim(),
    recipientOrg: str(form.recipientOrg).trim() || `Quỹ Thiện nguyện ${CLUB_CONFIG.name}`,
    registrationUrl: unwrapLink(form.registrationUrl),
    goal: parseMoneyInput(form.goal) ?? 0,
    raised: parseMoneyInput(form.raised) ?? 0,
    supporters: parseMoneyInput(form.supporters) ?? 0,
    daysLeft: finalDaysLeft,
    endDate: finalEndDate,
    eventDate: isValidIsoDate(form.eventDate) ? form.eventDate : '',
    image: str(form.image).trim() || CLUB_CONFIG.banner,
    imageDescription: cleanImageDescription(form.imageDescription),
    summary: str(form.summary).trim(),
    storyTitle: str(form.storyTitle).trim(),
    storyContent: str(form.storyContent).trim(),
    contentBlocks: Array.isArray(form.contentBlocks) ? form.contentBlocks : [],
    activities: cleanedActivities,
    expenseBreakdown: cleanedExpenses,
    postReport: cleanedPostReport,
  };

  const sponsors = parseSponsorsText(form.sponsorsText);
  if (sponsors.length) payload.sponsors = sponsors;
  const causes = cleanCauses(form.causes);
  if (causes.length) payload.causes = causes;
  const impactLabel = cleanImpactLabel(form.impactUnitLabel);
  const impactCost = parseMoneyInput(str(form.impactUnitCost).trim());
  if (impactLabel && impactCost !== null && impactCost >= IMPACT_COST_MIN && impactCost <= IMPACT_COST_MAX) {
    payload.impactUnitLabel = impactLabel;
    payload.impactUnitCost = Math.round(impactCost);
  }
  if (str(form.gen).trim()) payload.gen = str(form.gen).trim();
  if (str(form.genLabel).trim()) payload.genLabel = str(form.genLabel).trim();
  if (str(form.placeSlug).trim()) payload.placeSlug = str(form.placeSlug).trim();
  if (unwrapLink(form.bookletUrl)) payload.bookletUrl = unwrapLink(form.bookletUrl);
  if (unwrapLink(form.socialUrl)) payload.socialUrl = unwrapLink(form.socialUrl);
  if (unwrapLink(form.postUrl)) payload.postUrl = unwrapLink(form.postUrl);

  return payload;
}