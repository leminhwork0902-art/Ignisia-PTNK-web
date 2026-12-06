// Tìm kiếm toàn website (Ctrl+K). Không phân biệt hoa thường và dấu tiếng Việt.
import { foldText } from './searchText';
import { DEPARTMENT_LABELS } from '../data/orgMembers';

/**
 * @returns {Array<{id:string,type:string,title:string,subtitle:string,hay:string,action:object}>}
 */
export function buildSearchIndex({ navGroups = [], legalLinks = [], campaigns = [], scheduleItems = [], members = [], tr }) {
  const items = [];
  const push = (it) => items.push({ ...it, hay: foldText(`${it.title} ${it.subtitle || ''} ${it.extra || ''}`) });

  items.push({
    id: 'page-home',
    type: 'page',
    title: tr('Tổng quan', 'Overview', '总览'),
    subtitle: tr('Trang chủ', 'Home page', '首页'),
    hay: foldText('tong quan trang chu home overview'),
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
  return items;
}

const TYPE_ORDER = { page: 0, campaign: 1, schedule: 2, member: 3, legal: 4 };

export function searchIndex(index, query, limit = 14) {
  const q = foldText(query);
  if (!q) return [];
  const tokens = q.split(/\s+/).filter(Boolean);
  const scored = [];
  index.forEach((it) => {
    if (!tokens.every((t) => it.hay.includes(t))) return;
    const title = foldText(it.title);
    let score = 0;
    if (title === q) score += 100;
    else if (title.startsWith(q)) score += 60;
    else if (title.includes(q)) score += 40;
    tokens.forEach((t) => {
      if (title.includes(t)) score += 10;
    });
    scored.push({ it, score: score - (TYPE_ORDER[it.type] || 0) });
  });
  scored.sort((a, b) => b.score - a.score);
  return scored.slice(0, limit).map((s) => s.it);
}
