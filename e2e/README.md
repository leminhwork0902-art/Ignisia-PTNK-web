# Kiểm tra E2E (Playwright)

5 kịch bản chạy web thật trên trình duyệt Chromium:

1. `01-trang-chu` — trang chủ ở 3 ngôn ngữ: không lỗi console, không tràn ngang, không ảnh vỡ.
2. `02-chien-dich` — mở chi tiết chiến dịch, đổi 4 tab, tải lại đường dẫn riêng; đường dẫn lạ ra trang 404.
3. `03-sao-ke` — tra cứu "Giao dịch của tôi" (quá ngắn, không tìm thấy).
4. `04-be-lua` — Bé Lửa trả lời gợi ý ngay không gọi AI; có nút gửi câu hỏi cho CLB.
5. `05-dien-thoai` — 360px: 8 trang chính không tràn ngang, thanh Ủng hộ dính đáy.

Các kịch bản không ghi gì vào Supabase, không đăng nhập, không dùng bí mật nào.

## Cài một lần (trên máy bạn, cần mạng)

```
npm i -D @playwright/test eslint @eslint/js prettier
npx playwright install chromium
```

Sau đó commit `package.json` và `package-lock.json` (CI dùng `npm ci` nên hai tệp này phải khớp nhau).

## Chạy

```
npm run e2e                                   # tự build rồi mở bản xem thử cổng 4173
E2E_BASE_URL=https://ban-preview.vercel.app npm run e2e   # chạy trên một địa chỉ có sẵn
```

Lỗi thì xem vết ghi lại bằng `npx playwright show-trace test-results/<thư mục>/trace.zip`.
