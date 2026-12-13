import { expect, test } from '@playwright/test';
import { horizontalOverflow, openPage } from './helpers.js';

// Kịch bản 5: điện thoại nhỏ (360px) — các trang chính không tràn ngang; chi tiết chiến dịch có thanh Ủng hộ dính đáy.
const ROUTES = ['/', '/chien-dich', '/sao-ke', '/thoi-khoa-bieu', '/gioi-thieu', '/hoi-dap', '/nha-tai-tro', '/ban-do-thien-nguyen'];

test.use({ viewport: { width: 360, height: 740 } });

for (const route of ROUTES) {
  test(`điện thoại 360px: ${route} không tràn ngang, không lỗi`, async ({ page }) => {
    const { errors } = await openPage(page, route);
    await page.waitForTimeout(800);
    expect(await horizontalOverflow(page)).toBeLessThanOrEqual(1);
    expect(errors, errors.join('\n')).toEqual([]);
  });
}

test('điện thoại 360px: chi tiết chiến dịch có thanh Ủng hộ dính đáy và không tràn ngang', async ({ page }) => {
  await openPage(page, '/chien-dich');
  await page.locator('article').first().locator('h3').first().click();
  await expect(page.locator('#campaign-tabs')).toBeVisible();
  await expect(page.locator('[data-testid="sticky-donate-bar"]')).toBeVisible();
  expect(await horizontalOverflow(page)).toBeLessThanOrEqual(1);
});
