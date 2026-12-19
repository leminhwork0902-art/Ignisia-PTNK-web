import { createClient } from '@supabase/supabase-js';
import { collectSponsors, findSponsor, parseSponsorPath } from '../src/lib/sponsorPages.js';

const SITE_ORIGIN = 'https://ignisia-ptnk-web.vercel.app';
// Hai tên miền cùng trỏ về một bản triển khai: link chia sẻ và canonical dùng đúng tên miền người xem đang mở.
const KNOWN_HOSTS = new Set(['ignisia-ptnk.org', 'www.ignisia-ptnk.org', 'ignisia-ptnk-web.vercel.app']);

function originOf(req) {
  const raw = String(req?.headers?.['x-forwarded-host'] || req?.headers?.host || '');
  const host = raw.split(',')[0].trim().toLowerCase();
  return KNOWN_HOSTS.has(host) ? `https://${host}` : SITE_ORIGIN;
}

// Ngày mùa lễ theo giờ Việt Nam. Bảng này phải GIỐNG HỆT bảng trong src/data/seasons.js và public/theme-boot.js
// (hướng dẫn đổi ngày ở đầu src/data/seasons.js; `npm test` báo nếu ba nơi bị lệch nhau).
// SEASONS-TABLE-BEGIN
const SEASONS = [
  { id: 'xmas', from: [12, 1], to: [1, 24] },
  { id: 'tet', from: [2027, 1, 25], to: [2027, 2, 21] },
  { id: 'tet', from: [2028, 1, 25], to: [2028, 2, 10] },
];
// SEASONS-TABLE-END

// Ảnh xem trước khi chia sẻ link theo mùa. Mùa nào không có dòng ở đây dùng ảnh banner thường.
const SEASON_IMAGE_PATHS = { xmas: '/images/xmas/og-xmas.jpg' };

function inSeason(s, y, m, d) {
  const f = s.from;
  const t = s.to;
  if (f.length === 3) {
    const k = y * 10000 + m * 100 + d;
    return k >= f[0] * 10000 + f[1] * 100 + f[2] && k <= t[0] * 10000 + t[1] * 100 + t[2];
  }
  const md = m * 100 + d;
  const a = f[0] * 100 + f[1];
  const b = t[0] * 100 + t[1];
  return a <= b ? md >= a && md <= b : md >= a || md <= b;
}

function seasonIdVn(now = new Date()) {
  const vn = new Date(now.getTime() + 7 * 3600 * 1000);
  const y = vn.getUTCFullYear();
  const m = vn.getUTCMonth() + 1;
  const d = vn.getUTCDate();
  for (let i = 0; i < SEASONS.length; i += 1) {
    if (inSeason(SEASONS[i], y, m, d)) return SEASONS[i].id;
  }
  return '';
}

const STATIC_ROUTE_META = {
  '/': {
    title: 'IGNISIA PTNK | Thiện nguyện và sao kê thu chi công khai',
    description:
      'Câu lạc bộ thiện nguyện của học sinh Trường Phổ thông Năng khiếu, ĐHQG-HCM. Nhận đóng góp qua VietQR, cập nhật thu chi từ Google Sheets và công khai biên bản bàn giao sau mỗi chuyến đi.',
  },
  '/chien-dich': {
    title: 'Chiến dịch gây quỹ | IGNISIA PTNK',
    description:
      'Các chiến dịch thiện nguyện của IGNISIA PTNK: mục tiêu, tiến độ quyên góp và hồ sơ nghiệm thu.',
  },
  '/thoi-khoa-bieu': {
    title: 'Thời khóa biểu và lịch hoạt động | IGNISIA PTNK',
    description:
      'Lịch sinh hoạt, sự kiện gây quỹ và hoạt động thiện nguyện định kỳ của câu lạc bộ IGNISIA PTNK.',
  },
  '/ban-do-thien-nguyen': {
    title: 'Bản đồ thiện nguyện | IGNISIA PTNK',
    description:
      'Bản đồ các điểm tiếp nhận quyên góp và nơi triển khai chiến dịch của IGNISIA PTNK.',
  },
  '/sao-ke': {
    title: 'Sao kê thu chi | IGNISIA PTNK',
    description:
      'Tra cứu từng giao dịch thu chi, số dư quỹ và chứng từ giải ngân của IGNISIA PTNK.',
  },
  '/mang-xa-hoi': {
    title: 'Bảng tin và hoạt động | IGNISIA PTNK',
    description:
      'Ảnh, bài viết Fanpage và video từ các chuyến đi thiện nguyện của học sinh Trường Phổ thông Năng khiếu.',
  },
  '/ve-ignisia': {
    title: 'Tổ chức và nhân sự | IGNISIA PTNK',
    description:
      'Sứ mệnh, các ban và Ban Điều Hành của câu lạc bộ thiện nguyện IGNISIA PTNK.',
  },
  '/gioi-thieu': {
    title: 'Giới thiệu | IGNISIA PTNK',
    description:
      'Ngôi trường PTNK, đời sống câu lạc bộ học sinh, câu chuyện từ Benignity đến Ignisia và các ban của câu lạc bộ thiện nguyện IGNISIA PTNK.',
  },
  '/bang-xep-hang': {
    title: 'Bảng xếp hạng | IGNISIA PTNK',
    description: 'Bảng xếp hạng điểm đóng góp của các chiến sĩ IGNISIA PTNK.',
    noindex: true,
  },
  '/hoi-dap': {
    title: 'Hỏi đáp thường gặp | IGNISIA PTNK',
    description:
      'Giải đáp nhanh về ủng hộ, sao kê minh bạch, chiến dịch, tuyển thành viên và cách dùng website của câu lạc bộ thiện nguyện IGNISIA PTNK.',
  },
  '/nha-tai-tro': {
    title: 'Dành cho nhà tài trợ | IGNISIA PTNK',
    description:
      'Các hình thức đồng hành cùng IGNISIA PTNK: tài trợ chiến dịch, hiện vật, truyền thông. Mọi khoản đều được công khai trên trang sao kê.',
  },
  '/dong-hanh': {
    title: 'Đồng hành gây quỹ | IGNISIA PTNK',
    description:
      'Chọn một chiến dịch của IGNISIA PTNK, viết lời kêu gọi của bạn rồi chia sẻ link và mã QR. Tiền ủng hộ vào thẳng tài khoản quỹ của câu lạc bộ.',
  },
  '/to-chuc-tin-tuong': {
    title: 'Tổ chức tin tưởng | IGNISIA PTNK',
    description: 'Các câu lạc bộ cùng trường Phổ thông Năng khiếu đồng hành và tin tưởng IGNISIA PTNK.',
  },
  '/tai-khoan-thien-nguyen': {
    title: 'Tài khoản thiện nguyện | IGNISIA PTNK',
    description:
      'Thông tin tài khoản quỹ công khai của IGNISIA PTNK, tổng thu chi, cách tự kiểm chứng và bảng vinh danh người ủng hộ.',
  },
  '/trinh-chieu': {
    title: 'Trình chiếu sự kiện | IGNISIA PTNK',
    description: 'Màn hình trình chiếu dùng tại sự kiện của câu lạc bộ.',
    noindex: true,
  },
  '/quan-ly': {
    title: 'Quản lý nội dung | IGNISIA PTNK',
    description: 'Khu vực quản trị nội dung dành cho Ban Điều hành và Ban Dev.',
    noindex: true,
  },
  '/noi-bo': {
    title: 'Không gian nội bộ | IGNISIA PTNK',
    description: 'Khu vực điều phối công việc dành cho thành viên IGNISIA PTNK.',
    noindex: true,
  },
};

function escapeHtml(str) {
  return String(str || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

// Đọc công khai bằng khóa anon (chịu ràng buộc RLS), giống api/calendar.js. Lỗi hay hết giờ thì trả null.
async function readPublic(baseUrl, anon, path) {
  try {
    const r = await fetch(`${baseUrl}/rest/v1/${path}`, {
      headers: { apikey: anon, Authorization: `Bearer ${anon}`, Accept: 'application/json' },
      signal: AbortSignal.timeout(4000),
    });
    if (!r.ok) return null;
    const d = await r.json();
    return Array.isArray(d) ? d : null;
  } catch {
    return null;
  }
}

/**
 * Thẻ chia sẻ cho /nha-tai-tro/<tên đơn vị>. Danh sách đơn vị lấy từ mục "sponsors" mà Ban Điều hành nhập công khai
 * trong từng chiến dịch (club_settings.config.campaignDetailsById), nên chỉ nói lại điều đã công khai và không có số tiền.
 * Không tìm thấy hoặc lỗi mạng thì trả null để dùng thẻ chung của trang Nhà tài trợ.
 */
async function sponsorMeta(slug, env = process.env) {
  const baseUrl = (env.SUPABASE_URL || env.VITE_SUPABASE_URL || '').trim().replace(/\/+$/, '');
  const anon = (env.SUPABASE_ANON_KEY || env.VITE_SUPABASE_ANON_KEY || '').trim();
  if (!baseUrl || !anon || !slug) return null;
  const rows = await readPublic(baseUrl, anon, 'club_settings?select=config&id=eq.default&limit=1');
  const cfg = rows && rows[0] && rows[0].config && typeof rows[0].config === 'object' ? rows[0].config : null;
  const details = cfg && cfg.campaignDetailsById && typeof cfg.campaignDetailsById === 'object' ? cfg.campaignDetailsById : null;
  if (!details) return null;
  const campaigns = Object.entries(details).map(([id, d]) => ({ id, sponsors: d && d.sponsors }));
  const sponsor = findSponsor(collectSponsors(campaigns), slug);
  if (!sponsor) return null;
  const n = sponsor.campaigns.length;
  const role = sponsor.roles.length ? ` (${sponsor.roles.slice(0, 2).join(', ')})` : '';
  return {
    title: `${sponsor.name} đồng hành cùng IGNISIA PTNK`,
    description: `${sponsor.name}${role} đã đồng hành cùng ${n} chiến dịch của câu lạc bộ thiện nguyện IGNISIA PTNK. Mọi khoản đều được công khai trên trang chiến dịch và sao kê.`,
  };
}

function toSlug(val) {
  return String(val || '')
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9-_]+/g, '-');
}

export default async function handler(req, res) {
  const rawPath = String(req.query?.path || '/');
  const cleanPath =
    rawPath.length > 1 ? `/${rawPath.replace(/^\/+|\/+$/g, '')}` : '/';
  const lowerPath = cleanPath.toLowerCase();

  let meta = STATIC_ROUTE_META[lowerPath] || STATIC_ROUTE_META['/'];
  const origin = originOf(req);
  let imageUrl = `${origin}${SEASON_IMAGE_PATHS[seasonIdVn()] || '/images/banner-ignisia.jpg'}`;
  const canonicalUrl = `${origin}${cleanPath}`;

  if (lowerPath.startsWith('/chien-dich/')) {
    const slug = decodeURIComponent(lowerPath.slice('/chien-dich/'.length)).trim();
    const supabaseUrl = (
      process.env.SUPABASE_URL || process.env.VITE_SUPABASE_URL
    )?.trim();
    // Chỉ đọc thông tin công khai của chiến dịch nên dùng khóa anon (chịu ràng buộc RLS),
    // không dùng service role ở đây.
    const supabaseKey = (
      process.env.SUPABASE_ANON_KEY || process.env.VITE_SUPABASE_ANON_KEY
    )?.trim();

    if (supabaseUrl && supabaseKey && slug) {
      try {
        const sb = createClient(supabaseUrl, supabaseKey, {
          auth: { persistSession: false },
        });
        const { data: rows } = await sb
          .from('campaigns')
          .select('id, code, title, summary, image, location')
          .limit(100);

        const matched = (rows || []).find(
          (r) =>
            toSlug(r.code) === slug ||
            toSlug(r.id) === slug ||
            String(r.id).toLowerCase() === slug
        );

        if (matched) {
          const locSuffix = matched.location ? ` (${matched.location})` : '';
          meta = {
            title: `${matched.title}${locSuffix} | Chiến dịch IGNISIA PTNK`,
            description:
              matched.summary ||
              `Chiến dịch thiện nguyện ${matched.title} của IGNISIA PTNK. Thu chi của chiến dịch được công khai trên trang sao kê.`,
          };
          if (matched.image && /^https?:\/\//i.test(matched.image)) {
            imageUrl = matched.image;
          }
        }
      } catch {
        // Giữ metadata mặc định nếu truy vấn lỗi
      }
    }
  }

  if (lowerPath.startsWith('/nha-tai-tro/')) {
    meta = STATIC_ROUTE_META['/nha-tai-tro'];
    const slug = parseSponsorPath(lowerPath);
    const found = slug ? await sponsorMeta(slug) : null;
    if (found) meta = found;
  }

  const safeTitle = escapeHtml(meta.title);
  const safeDesc = escapeHtml(meta.description);
  const safeUrl = escapeHtml(canonicalUrl);
  const safeImage = escapeHtml(imageUrl);
  const robotsRule = meta.noindex ? 'noindex, nofollow' : 'index, follow';

  res.setHeader('Content-Type', 'text/html; charset=utf-8');
  res.setHeader('Cache-Control', 'public, s-maxage=300, stale-while-revalidate=600');

  return res.status(200).send(`<!doctype html>
<html lang="vi">
<head>
  <meta charset="utf-8" />
  <title>${safeTitle}</title>
  <meta name="description" content="${safeDesc}" />
  <meta name="robots" content="${robotsRule}" />
  <link rel="canonical" href="${safeUrl}" />
  <meta property="og:type" content="website" />
  <meta property="og:site_name" content="IGNISIA PTNK" />
  <meta property="og:locale" content="vi_VN" />
  <meta property="og:url" content="${safeUrl}" />
  <meta property="og:title" content="${safeTitle}" />
  <meta property="og:description" content="${safeDesc}" />
  <meta property="og:image" content="${safeImage}" />
  <meta name="twitter:card" content="summary_large_image" />
  <meta name="twitter:title" content="${safeTitle}" />
  <meta name="twitter:description" content="${safeDesc}" />
  <meta name="twitter:image" content="${safeImage}" />
</head>
<body>
  <h1>${safeTitle}</h1>
  <p>${safeDesc}</p>
  <a href="${safeUrl}">Mở cổng thông tin IGNISIA PTNK</a>
</body>
</html>`);
}