// Playwright: 5 kịch bản kiểm tra web chạy thật trên trình duyệt (xem e2e/README.md).
// Mặc định tự build rồi mở bản xem thử ở cổng 4173. Muốn thử trên một địa chỉ có sẵn (Vercel Preview chẳng hạn):
//   E2E_BASE_URL=https://ten-ban-preview.vercel.app npm run e2e
import { defineConfig, devices } from '@playwright/test';

const external = process.env.E2E_BASE_URL;

export default defineConfig({
  testDir: './e2e',
  timeout: 45_000,
  expect: { timeout: 8_000 },
  fullyParallel: true,
  retries: process.env.CI ? 1 : 0,
  reporter: [['list']],
  use: {
    baseURL: external || 'http://127.0.0.1:4173',
    locale: 'vi-VN',
    timezoneId: 'Asia/Ho_Chi_Minh',
    trace: 'retain-on-failure',
  },
  projects: [{ name: 'chromium', use: { ...devices['Desktop Chrome'] } }],
  webServer: external
    ? undefined
    : {
        command: 'npm run build && npm run preview -- --host 127.0.0.1 --port 4173 --strictPort',
        url: 'http://127.0.0.1:4173',
        reuseExistingServer: !process.env.CI,
        timeout: 180_000,
      },
});
