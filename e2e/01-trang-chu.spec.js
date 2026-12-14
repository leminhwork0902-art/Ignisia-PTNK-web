import { expect, test } from '@playwright/test';
import { HAN, LANGS, VIET, horizontalOverflow, openPage } from './helpers.js';

// Kịch bản 1: trang chủ mở được ở cả ba ngôn ngữ, không lỗi console, không tràn ngang, chữ đúng ngôn ngữ.
for (const lang of LANGS) {
  test(`trang chủ (${lang}): mở được, không lỗi, đúng ngôn ngữ`, async ({ page }) => {
    const { errors } = await openPage(page, '/', { lang });
    await expect(page.locator('h1').first()).toBeVisible();
    await expect(page.locator('nav').first()).toBeVisible();
    const nav = await page.locator('nav').first().innerText();
    if (lang === 'en') expect(nav).not.toMatch(VIET);
    if (lang === 'zh') expect(nav).toMatch(HAN);
    expect(await horizontalOverflow(page)).toBeLessThanOrEqual(1);
    expect(errors, errors.join('\n')).toEqual([]);
  });
}

test('trang chủ: ảnh nào lỗi thì có ảnh thay thế, không còn ảnh vỡ trong màn hình đầu', async ({ page }) => {
  await openPage(page, '/');
  await page.waitForLoadState('networkidle').catch(() => {});
  const broken = await page.evaluate(() =>
    [...document.images].filter((i) => i.complete && i.naturalWidth === 0 && i.getBoundingClientRect().top < window.innerHeight && i.offsetParent !== null).map((i) => i.currentSrc || i.src)
  );
  // ảnh ngoài miền bị chặn trong thử nghiệm nên chỉ xét ảnh của chính web
  expect(broken.filter((s) => s.startsWith('http://127.0.0.1') || s.startsWith('/')), broken.join('\n')).toEqual([]);
});
