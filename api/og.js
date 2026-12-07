import { createClient } from '@supabase/supabase-js';

const SITE_ORIGIN = 'https://ignisia-ptnk-web.vercel.app';
const DEFAULT_IMAGE = `${SITE_ORIGIN}/images/banner-ignisia.jpg`;
const XMAS_IMAGE = `${SITE_ORIGIN}/images/xmas/og-xmas.jpg`;

// Mùa Noel: từ 1/12 đến hết 24/1 năm sau, theo giờ Việt Nam. Đổi ngày thì đổi cả src/lib/season.js và public/theme-boot.js.
function isNoelSeasonVn(now = new Date()) {
  const vn = new Date(now.getTime() + 7 * 3600 * 1000);
  const m = vn.getUTCMonth() + 1;
  const d = vn.getUTCDate();
  return m === 12 || (m === 1 && d <= 24);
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
      'Bản đồ Google Maps các điểm tiếp nhận quyên góp và nơi triển khai chiến dịch của IGNISIA PTNK.',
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
  let imageUrl = isNoelSeasonVn() ? XMAS_IMAGE : DEFAULT_IMAGE;
  const canonicalUrl = `${SITE_ORIGIN}${cleanPath}`;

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