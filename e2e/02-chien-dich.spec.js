import { expect, test } from '@playwright/test';
import { openPage } from './helpers.js';

// Kịch bản 2: danh sách chiến dịch -> mở chi tiết -> 4 tab -> đường dẫn riêng mở lại đúng chiến dịch.
test('chiến dịch: mở chi tiết, chuyển 4 tab, tải lại đường dẫn riêng vẫn mở đúng', async ({ page }) => {
  const { errors } = await openPage(page, '/chien-dich');
  const cards = page.locator('article');
  await expect(cards.first()).toBeVisible();
  expect(await cards.count()).toBeGreaterThan(1);

  await cards.first().locator('h3').first().click();
  await expect(page).toHaveURL(/\/chien-dich\/[^/]+$/);
  const url = page.url();

  const tabs = page.locator('#campaign-tabs [role="tab"]');
  await expect(tabs).toHaveCount(4);
  for (const id of ['updates', 'statement', 'faq', 'story']) {
    await page.locator(`[data-testid="tab-${id}"]`).click();
    await expect(page.locator(`[data-testid="tab-${id}"]`)).toHaveAttribute('aria-selected', 'true');
  }
  await page.locator('[data-testid="tab-faq"]').click();
  await expect(page.locator('[data-testid="campaign-faq"]')).toBeVisible();

  await page.reload();
  await expect(page).toHaveURL(url);
  await expect(page.locator('#campaign-tabs')).toBeVisible();
  expect(errors, errors.join('\n')).toEqual([]);
});

test('chiến dịch: đường dẫn không có thật thì hiện trang 404 thân thiện, không trắng trang', async ({ page }) => {
  await openPage(page, '/khong-co-trang-nay');
  await expect(page.locator('h1, h2').first()).toBeVisible();
  const text = await page.locator('main, body').first().innerText();
  expect(text.length).toBeGreaterThan(20);
});
