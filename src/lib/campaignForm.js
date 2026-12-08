/*
 * Dữ liệu và kiểm tra cho form tạo / sửa chiến dịch & workshop. Hàm thuần (không React, không trình duyệt) nên có kiểm thử riêng.
 */
import { CLUB_CONFIG } from '../data/clubConfig';
import { formatMoneyInput, parseMoneyInput } from './moneyInput';
import { getDaysLeftFromEndDate, isValidIsoDate } from './time';
import { cleanImageDescription } from './imageDescription';

export const EMPTY_POST_REPORT = {
  isVerified: false,
  completedDate: '',
  summary: '',
  thankYouLetterUrl: '',
  thankYouLetterCaption: '',
  impactStats: [],
  gallery: [],
};

export const EMPTY_FORM = {
  itemType: 'project',
  isCompleted: false,
  title: '',
  code: '',
  category: 'Trẻ em & Giáo dục',
  location: '',
  eventAddress: '',
  eventTime: '',
  recipientAddress: '',
  recipientOrg: `Quỹ Thiện nguyện ${CLUB_CONFIG.name}`,
  registrationUrl: '',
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

/** Dựng dữ liệu cho form từ một chiến dịch. Mọi trường chữ đều thành chuỗi (cơ sở dữ liệu có thể trả về null) để form không bị lỗi. */
export function buildFormFromCampaign(c) {
  const src = isObj(c) ? c : {};
  const isMW =
    src.itemType === 'merch_workshop' ||
    ['Ấn phẩm gây quỹ', 'Workshop', 'Merch & Workshop', 'Ấn phẩm'].includes(src.category);
  const ended = (Number(src.daysLeft) || 0) <= 0;
  const rawReport = isObj(src.postReport) ? src.postReport : {};
  const stats = (Array.isArray(rawReport.impactStats) ? rawReport.impactStats : Array.isArray(rawReport.impactMetrics) ? rawReport.impactMetrics : [])
    .filter(isObj)
    .map((st, i) => ({ id: str(st.id) || `stat-${i}`, value: str(st.value), label: str(st.label) }));
  const gallery = (Array.isArray(rawReport.gallery) ? rawReport.gallery : Array.isArray(rawReport.acceptancePhotos) ? rawReport.acceptancePhotos : [])
    .map((g) => (typeof g === 'string' ? { url: g } : g))
    .filter(isObj)
    .map((g, i) => ({ id: str(g.id) || `gal-${i}`, url: str(g.url), caption: str(g.caption) }));
  const money = (n) => (Number(n) > 0 ? formatMoneyInput(n) : '');
  return {
    ...EMPTY_FORM,
    itemType: isMW ? 'merch_workshop' : 'project',
    isCompleted: ended,
    title: str(src.title),
    code: str(src.code),
    category: str(src.category) || EMPTY_FORM.category,
    location: str(src.location),
    eventAddress: str(src.eventAddress),
    eventTime: str(src.eventTime),
    recipientAddress: str(src.recipientAddress),
    recipientOrg: str(src.recipientOrg) || EMPTY_FORM.recipientOrg,
    registrationUrl: str(src.registrationUrl),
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
    activities: (Array.isArray(src.activities) ? src.activities : [])
      .filter(isObj)
      .map((a) => ({ date: str(a.date), title: str(a.title), desc: str(a.desc) })),
    expenseBreakdown: (Array.isArray(src.expenseBreakdown) ? src.expenseBreakdown : [])
      .filter(isObj)
      .map((e) => ({ label: str(e.label), amount: Number(e.amount) > 0 ? formatMoneyInput(e.amount) : str(e.amount) })),
    postReport: {
      ...EMPTY_POST_REPORT,
      isVerified: Boolean(rawReport.isVerified ?? rawReport.enabled),
      completedDate: str(rawReport.completedDate),
      summary: str(rawReport.summary),
      thankYouLetterUrl: str(rawReport.thankYouLetterUrl),
      thankYouLetterCaption: str(rawReport.thankYouLetterCaption) || str(rawReport.thankYouNote),
      impactStats: stats,
      gallery,
    },
  };
}

function isHttpLink(value) {
  try {
    const u = new URL(String(value).trim());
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
  if (str(form.registrationUrl).trim() && !isHttpLink(form.registrationUrl)) {
    errors.registrationUrl = { tab: 'basic', vi: 'Link form đăng ký phải bắt đầu bằng https://', en: 'The registration link must start with https://', zh: '报名链接必须以 https:// 开头。' };
  }
  const badExpense = (form.expenseBreakdown || []).findIndex((ex) => {
    const label = str(ex.label).trim();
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

/** Biến form đã kiểm tra thành dữ liệu lưu. `fixedId` giữ nguyên mã khi bấm Lưu lại sau lỗi (không tạo bản trùng). */
export function buildCampaignPayload(form, { id, now = Date.now() } = {}) {
  const cleanCode = str(form.code || 'IGNISIA')
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/[^a-zA-Z0-9]/g, '')
    .toUpperCase();

  const cleanedActivities = (form.activities || [])
    .filter((a) => str(a.title).trim() || str(a.desc).trim())
    .map((a) => ({ date: str(a.date).trim(), title: str(a.title).trim(), desc: str(a.desc).trim() }));

  const cleanedExpenses = (form.expenseBreakdown || [])
    .map((ex) => ({ label: str(ex.label).trim(), amount: parseMoneyInput(ex.amount) || 0 }))
    .filter((ex) => ex.label && ex.amount > 0);

  const rawRep = isObj(form.postReport) ? form.postReport : EMPTY_POST_REPORT;
  const cleanedStats = (rawRep.impactStats || [])
    .filter((st) => str(st.value).trim() || str(st.label).trim())
    .map((st, i) => ({ id: str(st.id) || `stat-${now}-${i}`, value: str(st.value).trim(), label: str(st.label).trim() }));
  const cleanedGallery = (rawRep.gallery || [])
    .filter((g) => str(g.url).trim())
    .map((g, i) => ({ id: str(g.id) || `gal-${now}-${i}`, url: str(g.url).trim(), caption: str(g.caption).trim() }));
  const hasReportContent =
    Boolean(rawRep.isVerified) ||
    Boolean(str(rawRep.summary).trim()) ||
    Boolean(str(rawRep.thankYouLetterUrl).trim()) ||
    cleanedStats.length > 0 ||
    cleanedGallery.length > 0;
  const cleanedPostReport = hasReportContent
    ? {
        enabled: true,
        isVerified: true,
        completedDate: str(rawRep.completedDate).trim(),
        summary: str(rawRep.summary).trim(),
        thankYouLetterUrl: str(rawRep.thankYouLetterUrl).trim(),
        thankYouLetterCaption: str(rawRep.thankYouLetterCaption).trim(),
        thankYouNote: str(rawRep.thankYouLetterCaption).trim(),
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

  return {
    id,
    itemType: form.itemType === 'merch_workshop' ? 'merch_workshop' : 'project',
    title: str(form.title).trim(),
    code: cleanCode || 'IGNISIA',
    category: str(form.category).trim() || 'Cộng đồng',
    location: str(form.location).trim() || 'TP. Hồ Chí Minh',
    eventAddress: str(form.eventAddress).trim(),
    eventTime: /^\d{2}:\d{2}$/.test(str(form.eventTime)) ? form.eventTime : '',
    recipientAddress: str(form.recipientAddress).trim(),
    recipientOrg: str(form.recipientOrg).trim() || `Quỹ Thiện nguyện ${CLUB_CONFIG.name}`,
    registrationUrl: str(form.registrationUrl).trim(),
    goal: parseMoneyInput(form.goal) ?? 0,
    raised: parseMoneyInput(form.raised) ?? 0,
    supporters: parseMoneyInput(form.supporters) ?? 0,
    daysLeft: finalDaysLeft,
    endDate: finalEndDate,
    eventDate: form.itemType === 'merch_workshop' && isValidIsoDate(form.eventDate) ? form.eventDate : '',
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
}
