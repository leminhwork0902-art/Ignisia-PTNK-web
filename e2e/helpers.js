// Dùng chung cho các kịch bản E2E. Không gọi mạng ra ngoài: ảnh/phông ngoài miền bị chặn để chạy nhanh và ổn định.
export const LANGS = ['vi', 'en', 'zh'];
export const LANG_KEY = 'ignisia_ptnk_lang_v1';

/** Mở trang với ngôn ngữ chọn sẵn, chặn tài nguyên ngoài miền, thu lỗi console/pageerror. */
export async function openPage(page, path, { lang = 'vi' } = {}) {
  const errors = [];
  page.on('pageerror', (e) => errors.push(`pageerror: ${e.message}`));
  page.on('console', (m) => {
    if (m.type() !== 'error') return;
    const t = m.text();
    if (/Failed to load resource|net::ERR_|fetchpriority|favicon/i.test(t)) return; // lỗi mạng/ảnh ngoài không phải lỗi mã
    errors.push(`console: ${t}`);
  });
  await page.addInitScript(([k, l]) => {
    try {
      localStorage.setItem(k, l);
      localStorage.setItem('ignisia_bot_ok', String(Date.now())); // bỏ qua cổng chống robot (nếu bật) trong thử nghiệm
    } catch {
      /* bỏ qua */
    }
  }, [LANG_KEY, lang]);
  await page.route(/^https?:\/\/(?!127\.0\.0\.1|localhost)/, (route) => {
    const u = route.request().url();
    if (process.env.E2E_BASE_URL && u.startsWith(process.env.E2E_BASE_URL)) return route.continue();
    return route.abort();
  });
  await page.goto(path);
  return { errors };
}

export async function horizontalOverflow(page) {
  return page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
}

export const VIET = /[ăâđêôơưàáạảãèéẹẻẽìíịỉĩòóọỏõùúụủũỳýỵỷỹ]/i;
export const HAN = /[一-鿿]/;
