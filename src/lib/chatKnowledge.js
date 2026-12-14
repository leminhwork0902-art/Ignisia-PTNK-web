/*
 * Kiến thức cho Bé Lửa phía MÁY CHỦ (api/chat.js).
 *
 * Máy chủ tự đọc dữ liệu CÔNG KHAI từ Supabase bằng khóa `anon` (không bao giờ dùng service_role), nên phân quyền RLS
 * có sẵn tự chặn các bảng riêng tư. Hàm ở đây chỉ chọn đúng các cột công khai, rồi dựng đoạn "Dữ liệu tham khảo"
 * ngắn gọn để gửi cho AI:
 *   - Phần nền (luôn có): hôm nay, CLB, tài khoản quỹ, tổng thu chi, chiến dịch đang mở, lịch sắp tới, kênh liên hệ.
 *   - Phần mở rộng (chọn theo từ khóa câu hỏi): nhân sự, các ban, lịch sử, giới thiệu, cách tham gia, hoạt động đã làm,
 *     bài trên bảng tin, chi tiết một chiến dịch được nhắc tên, chiến dịch đã kết thúc.
 *
 * KHÔNG đọc: bình luận Facebook, bảng cá nhân hay nội bộ (profiles, campaign_signups, task_*, proposals, ...), danh sách
 * quản trị, tên người đóng góp trong sao kê.
 *
 * File này phải chạy được cả trong Node (Vercel) lẫn Vite: chỉ import có đuôi .js, không import JSX.
 */
import { CLUB_CONFIG } from '../data/clubConfig.js';
import { INTRO, RECRUIT_DEFAULT } from '../data/introContent.js';
import {
  daysLeftFromEnd,
  formatVnd,
  hasTerm,
  isIsoDate,
  mentionsCampaign,
  normalizeText,
  pickLang,
  redactPhones,
  squeeze,
  vnToday,
} from './chatText.js';

export const MAX_CONTEXT_CHARS = 4500;
export const SNAPSHOT_TTL_MS = 60 * 1000;
export const SNAPSHOT_STALE_MS = 15 * 60 * 1000;
export const SNAPSHOT_TIMEOUT_MS = 3000;
const BASE_BUDGET = 2900;
const LEADER_ROLES = ['President', 'Vice President', 'Head', 'Vice Head'];

const isPlain = (v) => v !== null && typeof v === 'object' && !Array.isArray(v);
const str = (v, max = 200) => (typeof v === 'string' ? squeeze(v, max) : '');
const num = (v) => (Number.isFinite(Number(v)) ? Number(v) : 0);
const httpsUrl = (v) => (typeof v === 'string' && /^https:\/\/[^\s]+$/.test(v.trim()) ? v.trim().slice(0, 300) : '');

/* ------------------------------------------------------------------ đọc dữ liệu công khai */

/**
 * Đọc song song 6 nguồn công khai qua PostgREST. Mỗi nguồn lỗi thì chỉ nguồn đó là null (không làm hỏng cả lượt).
 * Trả về null nếu thiếu URL / khóa anon.
 */
export async function fetchPublicSnapshot({
  url,
  anonKey,
  fetchImpl = globalThis.fetch,
  timeoutMs = SNAPSHOT_TIMEOUT_MS,
  today = vnToday(),
} = {}) {
  const base = String(url || '').trim().replace(/\/+$/, '');
  const key = String(anonKey || '').trim();
  if (!base || !key || typeof fetchImpl !== 'function' || !isIsoDate(today)) return null;
  const headers = { apikey: key, Authorization: `Bearer ${key}`, Accept: 'application/json' };

  const get = async (path) => {
    const res = await fetchImpl(`${base}/rest/v1/${path}`, { headers, signal: AbortSignal.timeout(timeoutMs) });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const data = await res.json();
    if (!Array.isArray(data)) throw new Error('not array');
    return data;
  };
  // Thử lần lượt từng đường dẫn (cột mới có thể chưa tồn tại trên cơ sở dữ liệu cũ).
  const first = async (...paths) => {
    for (const p of paths) {
      try {
        return await get(p);
      } catch {
        // thử đường dẫn kế tiếp
      }
    }
    return null;
  };

  const [campaigns, settings, schedule, transactions, members, posts] = await Promise.all([
    first('campaigns?select=id,title,code,category,location,goal,raised,supporters,days_left,summary,created_at&order=created_at.desc&limit=30'),
    first('club_settings?select=config&id=eq.default&limit=1'),
    first(`club_schedule?select=id,title,date,start_time,end_time,location,department,status,description&date=gte.${today}&order=date.asc&limit=40`),
    first(
      'transactions?select=tx_type,amount,tx_date&order=tx_date.desc&limit=1000',
      'transactions?select=tx_type,amount&order=tx_date.desc&limit=1000'
    ),
    first(
      'org_members?select=id,department,role,secondary_role,full_name,is_public&limit=300',
      'org_members?select=id,department,role,secondary_role,full_name&limit=300'
    ),
    first(
      'social_posts?select=platform,title,content,source_url,posted_at,created_at,image_description&status=eq.published&order=posted_at.desc.nullslast&limit=12',
      'social_posts?select=platform,title,content,source_url,posted_at,created_at&status=eq.published&order=posted_at.desc.nullslast&limit=12'
    ),
  ]);
  return { campaigns, settings, schedule, transactions, members, posts, fetchedAt: Date.now() };
}

/** Nhớ tạm kết quả `load` trong `ttlMs`; lỗi thì dùng tạm bản cũ (tối đa `staleMs`); nhiều yêu cầu cùng lúc chỉ đọc một lần. */
export function createSnapshotCache({ load, ttlMs = SNAPSHOT_TTL_MS, staleMs = SNAPSHOT_STALE_MS, now = Date.now } = {}) {
  let entry = null;
  let inflight = null;
  return async function getSnapshot() {
    const t = now();
    if (entry && t - entry.at < ttlMs) return entry.value;
    if (!inflight) {
      inflight = (async () => {
        try {
          const value = await load();
          if (value) entry = { at: now(), value };
          return value;
        } catch {
          return null;
        } finally {
          inflight = null;
        }
      })();
    }
    const fresh = await inflight;
    if (fresh) return fresh;
    if (entry && t - entry.at < staleMs) return entry.value;
    return null;
  };
}

/* ------------------------------------------------------------------ chuẩn hóa dữ liệu thô */

function pickClub(cfg) {
  const c = isPlain(cfg) ? cfg : {};
  const fa = isPlain(c.fundAccount) ? c.fundAccount : {};
  const so = isPlain(c.socials) ? c.socials : {};
  const B = CLUB_CONFIG;
  const link = (v, fallback) => httpsUrl(v) || fallback;
  return {
    name: str(c.name, 80) || B.name,
    generation: str(c.generation, 20) || B.generation,
    fullName: str(c.fullName, 200) || B.fullName,
    slogan: str(c.slogan, 200) || B.slogan,
    fundAccount: {
      owner: str(fa.owner, 120) || B.fundAccount.owner,
      bank: str(fa.bank, 120) || B.fundAccount.bank,
      accountNumber: str(fa.accountNumber, 60) || B.fundAccount.accountNumber,
      defaultSyntax: str(fa.defaultSyntax, 60) || B.fundAccount.defaultSyntax,
    },
    socials: {
      facebook: link(so.facebook, B.socials.facebook),
      tiktok: link(so.tiktok, B.socials.tiktok),
      instagram: link(so.instagram, B.socials.instagram),
      instagramHandmade: link(so.instagramHandmade, B.socials.instagramHandmade),
      email: /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(String(so.email || '')) ? String(so.email) : B.socials.email,
    },
    // Không đưa số điện thoại cá nhân vào dữ liệu của Bé Lửa (quyết định Câu 7 và 158): chỉ email, Fanpage và form.
    executiveContacts: [],
  };
}

function normCampaign(row, detail, today) {
  const d = isPlain(detail) ? detail : {};
  const endDate = isIsoDate(d.endDate) ? d.endDate : '';
  const eventDate = isIsoDate(d.eventDate) ? d.eventDate : '';
  const stored = Number(row.days_left);
  const daysLeft = endDate ? daysLeftFromEnd(endDate, today) : Number.isFinite(stored) ? Math.max(0, stored) : 0;
  return {
    id: String(row.id ?? ''),
    title: str(row.title, 120),
    code: str(row.code, 40),
    category: str(row.category, 60),
    location: str(row.location, 100),
    goal: num(row.goal),
    raised: num(row.raised),
    supporters: num(row.supporters),
    daysLeft,
    summary: str(row.summary, 240),
    createdAt: str(row.created_at, 40),
    itemType: str(d.itemType, 20) || 'project',
    soldOut: d.soldOut === true || d.ticketPhase === 'sold_out',
    ticketPhase: ['early_bird', 'regular', 'sold_out'].includes(d.ticketPhase) ? d.ticketPhase : '',
    earlyBirdEndDate: isIsoDate(d.earlyBirdEndDate) ? d.earlyBirdEndDate : '',
    statusLabel: str(d.statusLabel, 60),
    endDate,
    eventDate,
    eventTime: str(d.eventTime, 40),
    eventAddress: str(d.eventAddress, 160),
    registrationUrl: httpsUrl(d.registrationUrl),
    recipientOrg: str(d.recipientOrg, 120),
    recipientAddress: str(d.recipientAddress, 160),
    storyTitle: str(d.storyTitle, 120),
    storyContent: str(d.storyContent, 700),
    activities: (Array.isArray(d.activities) ? d.activities : [])
      .slice(0, 8)
      .map((a) => (isPlain(a) ? [str(a.date, 30), str(a.title, 100)].filter(Boolean).join(' ') : ''))
      .filter(Boolean),
    imageDescription: str(d.imageDescription, 300),
    genLabel: str(d.genLabel, 30),
    postReportSummary: isPlain(d.postReport) ? str(d.postReport.summary, 280) : '',
    postReportHighlights:
      isPlain(d.postReport) && Array.isArray(d.postReport.highlights)
        ? d.postReport.highlights.slice(0, 5).map((x) => str(x, 120)).filter(Boolean)
        : [],
    expenseItems: Array.isArray(d.expenseBreakdown)
      ? d.expenseBreakdown
          .slice(0, 6)
          .map((x) => (isPlain(x) && str(x.item, 80) ? `${str(x.item, 80)} (${formatVnd(num(x.amount))})` : ''))
          .filter(Boolean)
      : [],
  };
}

/** Giống web (isCampaignEnded ở CampaignSection.jsx): còn số ngày > 0 thì đang mở. */
function isOpenCampaign(c) {
  return Boolean(c.title) && c.daysLeft > 0;
}

/** Workshop sắp diễn ra (ngày gần nhất lên trước), rồi chiến dịch mới đăng, như thứ tự trên web. */
function sortOpen(list) {
  return list
    .map((c, i) => ({ c, i }))
    .sort((a, b) => {
      const ae = a.c.eventDate;
      const be = b.c.eventDate;
      if (ae && be && ae !== be) return ae < be ? -1 : 1;
      if (ae && !be) return -1;
      if (!ae && be) return 1;
      const at = Date.parse(a.c.createdAt) || 0;
      const bt = Date.parse(b.c.createdAt) || 0;
      if (at !== bt) return bt - at;
      return a.i - b.i;
    })
    .map((x) => x.c);
}

/**
 * Biến dữ liệu thô thành dạng gọn, chỉ giữ các trường công khai. Phần nào không đọc được thì để null
 * (khác với "rỗng": rỗng nghĩa là đọc được nhưng chưa có gì).
 */
export function normalizeSnapshot(raw, today = vnToday()) {
  if (!isPlain(raw)) return null;
  const cfg = Array.isArray(raw.settings) && raw.settings[0] && isPlain(raw.settings[0].config) ? raw.settings[0].config : null;
  const detailsById = cfg && isPlain(cfg.campaignDetailsById) ? cfg.campaignDetailsById : {};
  const addressById = cfg && isPlain(cfg.scheduleAddressById) ? cfg.scheduleAddressById : {};

  const campaigns = Array.isArray(raw.campaigns)
    ? raw.campaigns.filter(isPlain).map((row) => normCampaign(row, detailsById[row.id], today))
    : null;

  const schedule = Array.isArray(raw.schedule)
    ? raw.schedule
        .filter((r) => isPlain(r) && isIsoDate(r.date) && r.date >= today && r.status !== 'completed')
        .slice(0, 12)
        .map((r) => ({
          title: str(r.title, 120),
          date: r.date,
          startTime: str(r.start_time, 10),
          endTime: str(r.end_time, 10),
          location: str(r.location, 100),
          address: str(addressById[r.id], 160),
          department: str(r.department, 40) || 'Toàn CLB',
        }))
    : null;

  let stats = null;
  if (Array.isArray(raw.transactions) && raw.transactions.length) {
    stats = { totalIn: 0, totalOut: 0, inCount: 0, outCount: 0 };
    raw.transactions.forEach((t) => {
      const amt = num(t && t.amount);
      if (t && t.tx_type === 'IN') {
        stats.totalIn += amt;
        stats.inCount += 1;
      } else {
        stats.totalOut += amt;
        stats.outCount += 1;
      }
    });
    stats.balance = stats.totalIn - stats.totalOut;
    const dates = raw.transactions.map((x) => (x && isIsoDate(String(x.tx_date || '').slice(0, 10)) ? String(x.tx_date).slice(0, 10) : '')).filter(Boolean).sort();
    stats.latestDate = dates.length ? dates[dates.length - 1] : '';
  }

  const leaders = Array.isArray(raw.members)
    ? raw.members
        .filter((m) => isPlain(m) && m.is_public !== false && LEADER_ROLES.some((r) => String(m.role || '').includes(r)))
        .slice(0, 18)
        .map((m) => ({
          name: str(m.full_name, 80),
          role: str(m.role, 60),
          secondaryRole: str(m.secondary_role, 60),
          department: str(m.department, 40),
        }))
        .filter((m) => m.name)
    : null;

  const posts = Array.isArray(raw.posts)
    ? raw.posts
        .filter(isPlain)
        .slice(0, 8)
        .map((p) => {
          const ts = Date.parse(p.posted_at || p.created_at || '');
          return {
            platform: str(p.platform, 30),
            title: str(p.title, 100),
            text: str(p.content, 200),
            date: Number.isNaN(ts) ? '' : vnToday(ts),
            url: httpsUrl(p.source_url),
            imageDescription: str(p.image_description, 300),
          };
        })
        .filter((p) => p.title || p.text)
    : null;

  return { today, club: pickClub(cfg), campaigns, schedule, stats, leaders, posts, hasConfig: Boolean(cfg) };
}

/** Dùng dữ liệu máy chủ khi đọc được ít nhất 3 trong 6 nguồn; ít hơn thì quay về dữ liệu do trình duyệt gửi. */
export function snapshotIsUsable(raw) {
  if (!isPlain(raw)) return false;
  const keys = ['campaigns', 'settings', 'schedule', 'transactions', 'members', 'posts'];
  return keys.filter((k) => Array.isArray(raw[k])).length >= 3;
}

/* ------------------------------------------------------------------ dựng ngữ cảnh */

const TYPE_LABEL = { workshop: 'Workshop', project: 'Chiến dịch', publication: 'Ấn phẩm', merch_workshop: 'Workshop / Ấn phẩm' };

/** Tình trạng vé / đơn: hàm thuần cho Node (không import workshopStatus vì tệp đó dùng import không đuôi). */
export function ticketStatusText(c, today) {
  if (!c) return '';
  const label = String(c.statusLabel || '').toLowerCase();
  if (c.soldOut || c.ticketPhase === 'sold_out' || /sold out|hết vé|hết hàng/.test(label)) return 'HẾT VÉ / HẾT HÀNG, không còn nhận đăng ký';
  if (c.endDate && isIsoDate(today) && c.endDate < today) return 'đã đóng';
  if (c.ticketPhase === 'early_bird' || (c.earlyBirdEndDate && isIsoDate(today) && today <= c.earlyBirdEndDate)) {
    return `đang mở Early Bird${c.earlyBirdEndDate ? ` đến ${c.earlyBirdEndDate}` : ''}`;
  }
  if (c.ticketPhase === 'regular') return 'đang mở vé Regular';
  return '';
}

function campaignLine(c, today) {
  const kind = TYPE_LABEL[c.itemType] || 'Chiến dịch';
  const parts = [`${c.title} [${kind}${c.location ? `, ${c.location}` : ''}]`];
  if (c.goal) parts.push(`mục tiêu ${formatVnd(c.goal)}, đã quyên ${formatVnd(c.raised)}`);
  else if (c.raised) parts.push(`đã gây quỹ ${formatVnd(c.raised)}`);
  if (c.eventDate) parts.push(`diễn ra ${c.eventDate}${c.eventTime ? ` ${c.eventTime}` : ''}${c.eventAddress ? ` tại ${c.eventAddress}` : ''}`);
  if (c.endDate) parts.push(`còn ${c.daysLeft} ngày (hạn ${c.endDate})`);
  else if (c.daysLeft) parts.push(`còn khoảng ${c.daysLeft} ngày`);
  const ticket = ticketStatusText(c, today);
  if (ticket) parts.push(`tình trạng vé: ${ticket}`);
  if (c.code) parts.push(`mã ${c.code}`);
  if (c.registrationUrl) parts.push(`đăng ký: ${c.registrationUrl}`);
  let line = `  + ${parts.join('; ')}.`;
  if (c.imageDescription) line += ` Ảnh: ${squeeze(c.imageDescription, 140)}`;
  return squeeze(line, 420);
}

function scheduleLine(s) {
  const time = [s.startTime, s.endTime].filter(Boolean).join(' - ');
  const where = [s.location, s.address].filter(Boolean).join(', ');
  return squeeze(`  + [${s.date}${time ? ` ${time}` : ''}] ${s.title}${where ? `. Địa điểm: ${where}` : ''} (${s.department})`, 260);
}

function baseLines(s, today, lang) {
  const club = s.club;
  const f = club.fundAccount;
  const lines = [`Hôm nay (giờ Việt Nam): ${today}`, `CLB: ${club.fullName}.${club.slogan ? ` ${club.slogan}.` : ''}`];
  lines.push(
    `Tài khoản nhận quỹ: chủ tài khoản ${f.owner}, ${f.bank}, số tài khoản hoặc mã quỹ ${f.accountNumber}. Nội dung chuyển khoản: ${f.defaultSyntax} QUYCHUNG (quỹ chung) hoặc ${f.defaultSyntax} + mã chiến dịch.`
  );
  if (s.stats) {
    lines.push(
      `Sao kê công khai: tổng thu ${formatVnd(s.stats.totalIn)} (${s.stats.inCount} giao dịch), tổng chi ${formatVnd(s.stats.totalOut)} (${s.stats.outCount} giao dịch), số dư ${formatVnd(s.stats.balance)}.${s.stats.latestDate ? ` Giao dịch mới nhất trong sao kê: ngày ${s.stats.latestDate}.` : ''} Cập nhật từ Google Sheets mỗi 15 phút.`
    );
  }
  if (s.campaigns) {
    const open = sortOpen(s.campaigns.filter((c) => isOpenCampaign(c)));
    if (open.length) {
      lines.push(`Chiến dịch và workshop đang mở (${open.length}):`);
      open.slice(0, 6).forEach((c) => lines.push(campaignLine(c, today)));
    } else {
      lines.push('Chiến dịch và workshop đang mở: chưa có (có thể ủng hộ quỹ chung với nội dung IGNISIA UNG HO QUYCHUNG).');
    }
  }
  if (s.schedule) {
    if (s.schedule.length) {
      lines.push('Lịch hoạt động sắp tới:');
      s.schedule.slice(0, 5).forEach((x) => lines.push(scheduleLine(x)));
    } else {
      lines.push('Lịch hoạt động sắp tới: chưa có lịch mới trên website.');
    }
  }
  const so = club.socials;
  const hm = so.instagramHandmade ? `; Instagram Handmade ${so.instagramHandmade}` : '';
  lines.push(`Kênh liên hệ: Facebook ${so.facebook}; TikTok ${so.tiktok}; Instagram ${so.instagram}${hm}; Email ${so.email}.`);
  void lang;
  return lines;
}

/** Tình trạng tuyển thành viên: lấy từ khóa `recruit` của nội dung động (mặc định ĐÓNG cho tới khi Ban Điều hành bật). */
export function recruitLines(recruit, lang, joinBody = '') {
  const r = isPlain(recruit) ? { ...RECRUIT_DEFAULT, ...recruit } : RECRUIT_DEFAULT;
  const lines = ['Cách tham gia CLB:'];
  if (joinBody) lines.push(`  ${joinBody}`);
  if (r.term) lines.push(`  Nhiệm kỳ: ${pickLang(r.term, lang)}`);
  if (r.open === true && httpsUrl(r.formUrl)) {
    lines.push(`  Đơn tuyển thành viên: ĐANG MỞ${r.deadline ? `, hạn nộp ${r.deadline}` : ''}.`);
    lines.push(`  Form đăng ký: ${httpsUrl(r.formUrl)}`);
  } else {
    lines.push(`  Đơn tuyển thành viên: ĐANG ĐÓNG. ${pickLang(r.closedNote, lang)} Không đưa link đăng ký khi đơn đang đóng.`);
  }
  if (httpsUrl(r.jdUrl)) lines.push(`  Mô tả công việc từng ban: ${httpsUrl(r.jdUrl)}`);
  return lines;
}

/** Mỗi mục mở rộng: từ khóa kích hoạt + hàm dựng chữ. Điểm = số từ khóa trúng; chiến dịch được nhắc tên được cộng điểm riêng. */
function extraSections(s, lang, today) {
  const T = (terms, build) => ({ terms, build });
  const intro = (x) => pickLang(x, lang);
  const INTRO_ = s.intro || INTRO; // bản đã ghép với nội dung quản trị viên sửa trên web (nếu có)
  return [
    {
      id: 'leaders',
      ...T(
        ['nhan su', 'ban dieu hanh', 'chu nhiem', 'chu tich', 'truong ban', 'pho ban', 'pho chu', 'leader*', 'president', 'head of', 'vice', 'committee', 'board', 'ai la', 'ai dung', 'ai phu trach', 'ai quan ly', 'who leads', 'who runs', 'in charge', '负责人', '主席', '社长', '部长', '副社长', '理事会'],
        () =>
          s.leaders && s.leaders.length
            ? [
                `Ban Điều Hành và trưởng/phó các ban (công khai, ${(s.club.generation || '').trim()}):`,
                ...s.leaders.map((m) => `  + ${m.name}, ${m.role}${m.secondaryRole ? ` / ${m.secondaryRole}` : ''} (${m.department || 'Ban Điều Hành'})`),
              ]
            : []
      ),
    },
    {
      id: 'departments',
      ...T(
        ['phong ban', 'cac ban', 'may ban', 'bao nhieu ban', '8 ban', 'ban nao', 'department*', 'teams', 'executive', 'web developer', 'photography', 'ban content', 'ban design', 'ban logs', 'ban pr', '部门'],
        () => [intro(INTRO_.departmentsTitle), ...(INTRO_.departments || []).map((d) => `  + ${d.name}: ${intro(d.body)}`)]
      ),
    },
    {
      id: 'generations',
      ...T(
        ['lich su', 'the he', 'benignity', 'doi ten', 'thanh lap', 'ra doi', 'gen 1', 'gen 2', 'gen 3', 'gen 4', 'history', 'generation*', 'founded', 'renamed', 'formerly', '历史', '成立', '改名', '前身'],
        () => [
          intro(INTRO_.generationsTitle),
          ...(INTRO_.generations || []).map((g) => `  + ${g.name} (${intro(g.period)}): ${squeeze(intro(g.body), 190)}`),
        ]
      ),
    },
    {
      id: 'about',
      ...T(
        ['la ai', 'gioi thieu', 'su menh', 'gia tri', 'muc tieu', 'lam gi', 'tam nhin', 'about', 'mission', 'values', 'vision', 'what do you do', 'who are', '是谁', '使命', '介绍', '宗旨'],
        () => [
          'Giới thiệu CLB:',
          `  ${squeeze(intro(INTRO_.lead), 420)}`,
          ...((INTRO_.who && INTRO_.who.paragraphs) || []).slice(0, 2).map((p) => `  ${squeeze(intro(p), 260)}`),
          ...(INTRO_.pillars || []).map((p) => `  + ${intro(p.title)}: ${squeeze(intro(p.body), 160)}`),
        ]
      ),
    },
    {
      id: 'join',
      ...T(
        ['tham gia', 'gia nhap', 'tuyen', 'dang ky', 'ung tuyen', 'join', 'recruit*', 'apply', 'sign up', 'member*', '加入', '招新', '报名'],
        () => recruitLines(s.recruit, lang, intro(INTRO_.join && INTRO_.join.body))
      ),
    },
    {
      id: 'activities',
      ...T(
        ['da lam', 'hoat dong da', 'tu thien', 'chuyen di', 'workshop', 'phan an', 'suat an', 'mai am', 'past', 'activities', 'charity trip', 'trips', '活动', '义卖', '善举'],
        () => [
          'Những việc CLB đã làm:',
          ...(INTRO_.activities || []).slice(0, 7).map((a) => `  + ${intro(a.date) ? `${intro(a.date)}: ` : ''}${intro(a.title)}. ${squeeze(intro(a.body), 150)}`),
        ]
      ),
    },
    {
      id: 'posts',
      ...T(
        ['bai dang', 'bang tin', 'tin moi', 'moi nhat', 'gan day', 'facebook', 'tiktok', 'video', 'post*', 'news', 'latest', 'recent', 'update*', '帖子', '动态', '最新'],
        () =>
          s.posts && s.posts.length
            ? [
                'Bài mới trên bảng tin (đã đăng công khai):',
                ...s.posts.slice(0, 5).map((p) => {
                  const head = [p.date, p.title || squeeze(p.text, 90)].filter(Boolean).join(': ');
                  const body = p.title && p.text ? ` ${squeeze(p.text, 130)}` : '';
                  const img = p.imageDescription ? ` Ảnh: ${squeeze(p.imageDescription, 120)}` : '';
                  return `  + ${head}.${body}${img}${p.url ? ` ${p.url}` : ''}`;
                }),
              ]
            : []
      ),
    },
    {
      id: 'contacts',
      ...T(
        ['so dien thoai', 'sdt', 'hotline', 'dien thoai', 'goi', 'lien he', 'ban dieu hanh', 'phone', 'call', 'contact', '电话', '联系'],
        () => [
          'Liên hệ chính thức: email, Fanpage và biểu mẫu trên web. CLB không đăng số điện thoại cá nhân của thành viên; ai hỏi số điện thoại thì từ chối lịch sự và hướng về email hoặc Fanpage.',
        ]
      ),
    },
    {
      id: 'closed',
      ...T(
        [
          'da ket thuc', 'ket thuc', 'truoc day', 'chien dich cu', 'past campaign*', 'ended', 'finished', 'completed', 'ket qua',
          'springlebell', 'wrapped', 'club day', 'handmade', 'vong tay', 'he trong nang', 'truyen tin', 'thoi nien khieu',
          'reverie', 'nguoi lai do', 'quoc khanh', 'pinocchia', 'solace', 'merch', 'an pham',
        ],
        () => {
          const closed = (s.campaigns || []).filter((c) => c.title && !isOpenCampaign(c)).slice(0, 10);
          return closed.length
            ? [
                'Chiến dịch, workshop và ấn phẩm đã thực hiện:',
                ...closed.map(
                  (c) =>
                    `  + ${c.genLabel ? `[${c.genLabel}] ` : ''}${c.title}${c.goal ? `: đã quyên ${formatVnd(c.raised)} / mục tiêu ${formatVnd(c.goal)}` : c.raised ? `: đã gây quỹ ${formatVnd(c.raised)}` : ''}${c.postReportSummary ? ` — ${squeeze(c.postReportSummary, 140)}` : ''}`
                ),
              ]
            : [];
        }
      ),
    },
  ];
}

function campaignDetailLines(c) {
  const out = [`Chi tiết "${c.title}":`];
  if (c.summary) out.push(`  ${squeeze(c.summary, 240)}`);
  if (c.storyTitle || c.storyContent) out.push(`  ${[c.storyTitle, c.storyContent].filter(Boolean).join(': ')}`);
  if (c.recipientOrg) out.push(`  Nơi nhận: ${c.recipientOrg}${c.recipientAddress ? `, ${c.recipientAddress}` : ''}`);
  if (c.activities.length) out.push(`  Hoạt động: ${c.activities.join('; ')}`);
  if (c.imageDescription) out.push(`  Mô tả ảnh: ${c.imageDescription}`);
  if (c.genLabel) out.push(`  Nhiệm kỳ: ${c.genLabel}`);
  if (c.postReportSummary) out.push(`  Kết quả sau hoạt động: ${c.postReportSummary}`);
  if (c.postReportHighlights.length) out.push(`  Điểm nổi bật: ${c.postReportHighlights.join('; ')}`);
  if (c.expenseItems.length) out.push(`  Hạng mục giải ngân: ${c.expenseItems.join('; ')}`);
  return out;
}

/**
 * Dựng đoạn "Dữ liệu tham khảo" gửi cho AI, dài tối đa `maxChars` ký tự.
 * @param {object} p
 * @param {object} p.snapshot  kết quả normalizeSnapshot
 * @param {string} p.question  câu hỏi mới nhất của người dùng
 * @param {string} [p.previous]  câu hỏi trước đó của người dùng (dùng khi câu hỏi hiện tại quá ngắn, ví dụ "còn bạn kia?")
 * @param {string} [p.lang]  vi | en | zh
 */
export function buildServerContext({ snapshot, question, previous = '', lang = 'vi', maxChars = MAX_CONTEXT_CHARS } = {}) {
  if (!isPlain(snapshot)) return '';
  const today = snapshot.today || vnToday();
  const q0 = normalizeText(question);
  const q = q0.trim().length < 40 && previous ? `${q0}${normalizeText(previous)}` : q0;

  let base = baseLines(snapshot, today, lang).join('\n');
  if (base.length > BASE_BUDGET) base = `${base.slice(0, BASE_BUDGET - 1).trimEnd()}…`;

  const picked = [];
  // Chiến dịch được nhắc tên: điểm cao nhất, kể cả chiến dịch đã đóng.
  (snapshot.campaigns || []).forEach((c) => {
    if (mentionsCampaign(q, c)) picked.push({ score: 100, id: `campaign:${c.id}`, lines: campaignDetailLines(c) });
  });
  extraSections(snapshot, lang, today).forEach((sec, order) => {
    const score = sec.terms.filter((t) => hasTerm(q, t)).length;
    if (score > 0) picked.push({ score, order, id: sec.id, lines: sec.build() });
  });
  picked.sort((a, b) => b.score - a.score || (a.order ?? 0) - (b.order ?? 0));

  const parts = [base];
  let used = base.length;
  for (const p of picked) {
    if (!p.lines.length) continue;
    let text = p.lines.join('\n');
    const room = maxChars - used - 1;
    if (room < 160) break;
    if (text.length > room) text = `${text.slice(0, room - 1).trimEnd()}…`;
    parts.push(text);
    used += text.length + 1;
  }
  // Lưới an toàn cuối cùng: dù bài đăng hay nội dung chiến dịch có chứa số điện thoại cá nhân, Bé Lửa cũng không nhìn thấy (quyết định Câu 7 và 158).
  return redactPhones(parts.join('\n')).slice(0, maxChars);
}