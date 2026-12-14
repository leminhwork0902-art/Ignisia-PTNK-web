// Sơ đồ trang động: các trang công khai + mỗi chiến dịch một địa chỉ /chien-dich/<mã>.
// Địa chỉ gốc theo đúng tên miền đang được truy cập (ignisia-ptnk.org hoặc ignisia-ptnk-web.vercel.app).
// Chỉ đọc danh sách chiến dịch công khai bằng khóa anon (RLS), không dùng service_role.
// Nếu Supabase lỗi thì vẫn trả về các trang tĩnh để công cụ tìm kiếm không nhận lỗi.
import { buildSitemapXml, originFromHeaders } from '../src/lib/seoFeeds.js';

export default async function handler(req, res) {
  if (req.method !== 'GET' && req.method !== 'HEAD') {
    res.setHeader('Allow', 'GET, HEAD');
    return res.status(405).send('Method Not Allowed');
  }
  const url = (process.env.SUPABASE_URL || process.env.VITE_SUPABASE_URL || '').trim().replace(/\/+$/, '');
  const anon = (process.env.SUPABASE_ANON_KEY || process.env.VITE_SUPABASE_ANON_KEY || '').trim();
  let campaigns = [];
  if (url && anon) {
    try {
      const r = await fetch(`${url}/rest/v1/campaigns?select=id,code&limit=200`, {
        headers: { apikey: anon, Authorization: `Bearer ${anon}`, Accept: 'application/json' },
        signal: AbortSignal.timeout(5000),
      });
      if (r.ok) {
        const data = await r.json();
        if (Array.isArray(data)) campaigns = data;
      }
    } catch {
      // giữ danh sách rỗng: vẫn trả các trang tĩnh
    }
  }
  res.setHeader('Content-Type', 'application/xml; charset=utf-8');
  res.setHeader('Cache-Control', 'public, s-maxage=3600, stale-while-revalidate=86400');
  res.setHeader('X-Content-Type-Options', 'nosniff');
  return res.status(200).send(buildSitemapXml(originFromHeaders(req.headers), campaigns));
}
