import { expect, test } from '@playwright/test';
import { openPage } from './helpers.js';

const OPEN = { vi: /Hỏi Bé Lửa AI/, en: /Ask Bé Lửa AI/, zh: /问小火苗 AI/ };

// Kịch bản 4: Bé Lửa trả lời câu thường gặp ngay trên trình duyệt (không gọi AI), có hạn mức, có nút gửi câu hỏi cho CLB khi AI chưa biết.
for (const lang of ['vi', 'en', 'zh']) {
  test(`Bé Lửa (${lang}): mở khung chat, bấm gợi ý được trả lời ngay không gọi AI`, async ({ page }) => {
    let aiCalls = 0;
    await page.route('**/api/chat', async (route) => {
      const body = JSON.parse(route.request().postData() || '{}');
      if (body.action === 'quota') return route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ ok: true, quota: { used: 0, limit: 15, member: false } }) });
      aiCalls += 1;
      return route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ ok: true, reply: 'ok', quota: { used: 1, limit: 15, member: false } }) });
    });
    const { errors } = await openPage(page, '/', { lang });
    await page.getByRole('button', { name: OPEN[lang] }).first().click();
    const chips = page.locator('[data-testid="chat-chips"] > button');
    await expect(chips).toHaveCount(6);
    await chips.first().click();
    await page.waitForTimeout(1200);
    expect(aiCalls).toBe(0);
    expect(errors, errors.join('\n')).toEqual([]);
  });
}

test('Bé Lửa (vi): AI nói chưa có thông tin thì hiện nút "Gửi câu hỏi cho CLB"', async ({ page }) => {
  await page.route('**/api/chat', async (route) => {
    const body = JSON.parse(route.request().postData() || '{}');
    if (body.action === 'quota') return route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ ok: true, quota: { used: 0, limit: 15, member: false } }) });
    return route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ ok: true, reply: 'Mình chưa có thông tin về việc này.', quota: { used: 1, limit: 15, member: false } }) });
  });
  await openPage(page, '/');
  await page.getByRole('button', { name: OPEN.vi }).first().click();
  const input = page.locator('input[type="text"]').last();
  await input.fill('Hôm nay CLB có ăn trưa chung không bạn');
  await input.press('Enter');
  await expect(page.getByRole('button', { name: /Gửi câu hỏi cho CLB/ })).toBeVisible({ timeout: 10_000 });
});
