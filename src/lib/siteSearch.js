/*
 * Tìm kiếm toàn website (Ctrl+K, phím "/", thanh tìm kiếm trên menu).
 * Tìm theo TỪ có % tương đồng (xem fuzzy.js), không phân biệt dấu tiếng Việt, hiểu cả chữ Hán; chỉ hiện kết quả từ 60% trở lên.
 * Nguồn: các trang, chiến dịch, lịch, nhân sự, pháp lý, câu hỏi thường gặp, các mục trang Giới thiệu và mô tả công việc,
 * bài trên bảng tin, giao dịch (chỉ nội dung chuyển khoản và chiến dịch, KHÔNG tên người chuyển), tổ chức tin tưởng, hành trình.
 */
import { DEPARTMENT_LABELS } from '../data/orgMembers';
import { buildIndex, normalizeSearch, scoreAt } from './fuzzy';

export const SEARCH_THRESHOLD = 0.6;

/** Gom mọi chữ (cả 3 ngôn ngữ) trong một giá trị lồng nhau thành một chuỗi để tìm. */
export function flattenText(value, depth = 0) {
  if (value == null || depth > 6) return '';
  if (typeof value === 'string') return value;
  if (typeof value === 'number') return String(value);
  if (Array.isArray(value)) return value.map((v) => flattenText(v, depth + 1)).join(' ');
  if (typeof value === 'object') {
    return Object.entries(value)
      .filter(([k]) => !/^(id|image|images|img|logo|url|href|link|formUrl|jdUrl)$/i.test(k))
      .map(([, v]) => flattenText(v, depth + 1))
      .join(' ');
  }
  return '';
}

const pick = (o, lang) => (!o ? '' : typeof o === 'string' ? o : o[lang] || o.vi || o.en || o.zh || '');

/** Neo (id phần tử) của từng mục trang Giới thiệu, để "Đi tới" cuộn đúng chỗ. */
export const INTRO_ANCHORS = {
  school: 'intro-school',
  clubs: 'intro-clubs',
  bridge: 'intro-bridge',
  who: 'intro-who',
  transition: 'intro-transition',
  how: 'intro-how',
  activities: 'intro-activities',
  pillars: 'intro-pillars',
  departments: 'intro-departments',
  generations: 'intro-generations',
  jd: 'mo-ta-cong-viec',
  join: 'intro-join',
};
const INTRO_TITLES = {
  school: ['Ngôi trường PTNK', 'The PTNK school', 'PTNK 学校'],
  clubs: ['Các câu lạc bộ trong trường', 'Clubs at our school', '校内社团'],
  bridge: ['Cầu nối', 'The bridge', '桥梁'],
  who: ['IGNISIA là ai', 'Who is IGNISIA', 'IGNISIA 是谁'],
  transition: ['Lịch sử và chuyển giao thế hệ', 'History and generations handover', '历史与代际交接'],
  how: ['Chúng mình làm việc thế nào', 'How we work', '我们如何工作'],
  activities: ['Hoạt động', 'Activities', '活动'],
  pillars: ['Giá trị cốt lõi', 'Core values', '核心价值'],
  departments: ['Các ban', 'Departments', '各部门'],
  generations: ['Các thế hệ', 'Generations', '历代'],
  jd: ['Mô tả công việc các ban', 'Job descriptions by department', '各部门工作说明'],
  join: ['Tham gia câu lạc bộ', 'Join the club', '加入社团'],
};

function introTitle(key, section, lang, tr) {
  const own = section && !Array.isArray(section) && (section.title || section.eyebrow);
  const fixed = INTRO_TITLES[key];
  return pick(own, lang) || (fixed ? tr(...fixed) : key);
}

/**
 * @param {object} o
 * @returns {Array<{id:string,type:string,title:string,subtitle:string,extra:string,action:object}>}
 */
export function buildSearchIndex({
  navGroups = [],
  legalLinks = [],
  campaigns = [],
  scheduleItems = [],
  members = [],
  faq = [],
  intro = null,
  jd = null,
  posts = [],
  transactions = [],
  orgs = [],
  journey = [],
  tr,
}) {
  const lang = tr.lang || 'vi';
  const items = [];
  const push = (it) => items.push({ subtitle: '', extra: '', ...it });

  push({
    id: 'page-home',
    type: 'page',
    title: tr('Tổng quan', 'Overview', '总览'),
    subtitle: tr('Trang chủ', 'Home page', '首页'),
    extra: 'tong quan trang chu home overview',
    action: { kind: 'page', page: 'home' },
  });
  navGroups.forEach((g) => {
    g.items.forEach((it) => {
      if (it.action) {
        push({ id: `act-${it.id}`, type: 'page', title: it.label, subtitle: it.desc, action: { kind: 'action', name: it.action } });
      } else {
        push({ id: `page-${it.id}`, type: 'page', title: it.label, subtitle: it.desc, action: { kind: 'page', page: it.page, subTab: it.subTab } });
      }
    });
  });
  legalLinks.forEach((l) => {
    push({
      id: `legal-${l.tab}`,
      type: 'legal',
      title: l.label,
      subtitle: tr('Pháp lý & quyền dữ liệu', 'Legal & data rights', '法律与数据权利'),
      action: { kind: 'legal', tab: l.tab },
    });
  });
  campaigns.forEach((c) => {
    push({
      id: `camp-${c.id}`,
      type: 'campaign',
      title: c.title || '',
      subtitle: [c.category, c.location].filter(Boolean).join(' • '),
      extra: `${c.summary || ''} ${c.recipientOrg || ''} ${c.code || ''}`,
      action: { kind: 'campaign', id: c.id },
    });
  });
  scheduleItems.forEach((s) => {
    push({
      id: `sch-${s.id}`,
      type: 'schedule',
      title: s.title || '',
      subtitle: [s.date, s.startTime, s.location].filter(Boolean).join(' • '),
      extra: `${s.description || ''} ${s.department || ''}`,
      action: { kind: 'schedule', id: s.id },
    });
  });
  members.forEach((m) => {
    if (!m.fullName) return;
    push({
      id: `mem-${m.id}`,
      type: 'member',
      title: m.fullName,
      subtitle: `${DEPARTMENT_LABELS[m.department] || m.department || ''}${m.role ? ` • ${m.role}` : ''}`,
      action: { kind: 'member', id: m.id },
    });
  });

  // Câu hỏi thường gặp: tiêu đề theo ngôn ngữ đang dùng, nhưng tìm được cả bằng hai ngôn ngữ còn lại.
  faq.forEach((f) => {
    push({
      id: `faq-${f.id}`,
      type: 'faq',
      title: pick(f.q, lang),
      subtitle: tr('Hỏi đáp', 'FAQ', '常见问题'),
      extra: `${flattenText(f.q)} ${flattenText(f.a)} ${flattenText(f.kw)}`,
      action: { kind: 'faq', id: f.id },
    });
  });

  // Các mục trang Giới thiệu (và mô tả công việc): đi tới đúng mục.
  if (intro) {
    Object.keys(INTRO_ANCHORS).forEach((key) => {
      const section = key === 'jd' ? jd || intro.jd : intro[key];
      if (!section) return;
      push({
        id: `intro-${key}`,
        type: 'intro',
        title: introTitle(key, section, lang, tr),
        subtitle: tr('Giới thiệu', 'About', '关于'),
        extra: flattenText(section),
        action: { kind: 'anchor', page: 'intro', anchor: INTRO_ANCHORS[key] },
      });
    });
  }

  posts.forEach((p) => {
    const text = `${p.title || ''} ${p.content || ''}`.trim();
    if (!text) return;
    push({
      id: `post-${p.id}`,
      type: 'post',
      title: (p.title || p.content || '').replace(/\s+/g, ' ').slice(0, 90),
      subtitle: tr('Bảng tin', 'News feed', '动态'),
      extra: text.slice(0, 600),
      action: { kind: 'post', id: p.id },
    });
  });

  // Giao dịch: chỉ nội dung chuyển khoản và tên chiến dịch (không đưa tên người chuyển vào chỉ mục).
  transactions.slice(0, 400).forEach((t) => {
    const text = `${t.note || ''} ${t.campaign || ''}`.trim();
    if (!text) return;
    push({
      id: `tx-${t.id}`,
      type: 'transaction',
      title: (t.note || t.campaign || '').replace(/\s+/g, ' ').slice(0, 90),
      subtitle: [t.date, t.campaign].filter(Boolean).join(' • '),
      extra: text,
      action: { kind: 'statement', q: (t.note || t.campaign || '').slice(0, 60) },
    });
  });

  orgs.forEach((o) => {
    push({
      id: `org-${o.id}`,
      type: 'org',
      title: o.name,
      subtitle: [o.field, tr('Tổ chức tin tưởng', 'Trusted organisations', '信任的组织')].filter(Boolean).join(' • '),
      extra: o.desc || '',
      action: { kind: 'orgs' },
    });
  });

  journey.forEach((j) => {
    push({
      id: `journey-${j.id}`,
      type: 'journey',
      title: pick(j.title, lang),
      subtitle: `${j.approx ? tr('khoảng ', 'about ', '约 ') : ''}${j.happenedOn.slice(0, 7)} • ${tr('Hành trình', 'Journey', '历程')}`,
      extra: `${flattenText(j.note)} ${flattenText(j.gifts)}`,
      action: { kind: 'anchor', page: 'intro', anchor: 'hanh-trinh' },
    });
  });
  return items;
}

const cache = new WeakMap();
function indexesFor(items) {
  let hit = cache.get(items);
  if (!hit) {
    hit = {
      title: buildIndex(items.map((it) => it.title)),
      full: buildIndex(items.map((it) => `${it.title} ${it.subtitle} ${it.extra}`)),
    };
    cache.set(items, hit);
  }
  return hit;
}

const TYPE_ORDER = { page: 0, campaign: 1, schedule: 2, faq: 3, intro: 4, post: 5, member: 6, org: 7, journey: 8, transaction: 9, legal: 10 };

/**
 * @returns {Array<item & {percent:number}>} từ 60% trở lên, điểm cao trước (hòa thì theo loại).
 */
export function searchIndex(items, query, limit = 14, threshold = SEARCH_THRESHOLD) {
  if (!normalizeSearch(query)) return [];
  const { title, full } = indexesFor(items);
  const out = [];
  for (let i = 0; i < items.length; i += 1) {
    const st = scoreAt(title, i, query);
    // Khớp trong tiêu đề được ưu tiên hơn khớp trong phần mô tả dài.
    const sf = Math.min(1, scoreAt(full, i, query) * 0.96);
    const score = Math.max(st, sf);
    if (score >= threshold) out.push({ ...items[i], score, percent: Math.round(score * 100) });
  }
  out.sort((a, b) => b.score - a.score || (TYPE_ORDER[a.type] ?? 99) - (TYPE_ORDER[b.type] ?? 99));
  return out.slice(0, limit);
}
