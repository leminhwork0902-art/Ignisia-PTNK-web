import { expect, test } from '@playwright/test';
import { openPage } from './helpers.js';

// Kịch bản 3: tra cứu "Giao dịch của tôi" trong tab Sao kê của một chiến dịch (không cần đăng nhập).
test('sao kê: tra cứu giao dịch báo đúng khi nhập quá ngắn và khi không tìm thấy', async ({ page }) => {
  const { errors } = await openPage(page, '/chien-dich');
  await page.locator('article').first().locator('h3').first().click();
  await page.locator('[data-testid="tab-statement"]').click();

  const box = page.locator('[data-testid="my-tx-lookup"]');
  await expect(box).toBeVisible();

  await page.locator('[data-testid="my-tx-input"]').fill('ab');
  await page.locator('[data-testid="my-tx-search"]').click();
  await expect(page.locator('[data-testid="my-tx-short"]')).toBeVisible();

  await page.locator('[data-testid="my-tx-input"]').fill('KHONGCOGIAODICHNAYDAU987');
  await page.locator('[data-testid="my-tx-search"]').click();
  await expect(page.locator('[data-testid="my-tx-none"]')).toBeVisible();
  expect(errors, errors.join('\n')).toEqual([]);
});

test('sao kê: trang /sao-ke mở được và có ô tìm kiếm', async ({ page }) => {
  const { errors } = await openPage(page, '/sao-ke');
  await expect(page.locator('input[type="search"], input[type="text"]').first()).toBeVisible();
  expect(errors, errors.join('\n')).toEqual([]);
});
