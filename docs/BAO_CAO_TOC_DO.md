# Báo cáo tốc độ tải trang (đợt 12)

Mục tiêu: người vào web bằng điện thoại, mạng 4G yếu, thấy trang chủ nhanh hơn. Cách làm là không bắt trình duyệt tải những phần ở dưới màn hình đầu ngay từ đầu, và không tải hộp thoại chính sách khi chưa ai mở.

## Số đo

Đo bằng esbuild, chỉ tính mã của riêng web (React, Recharts, Lucide, Supabase để ngoài ở cả hai bản). Số này là xấp xỉ, không phải số của Vite.

| | Trước | Sau | Chênh |
|---|---|---|---|
| Tệp JS nạp ngay khi mở trang chủ | 50 | 48 | -2 |
| Dung lượng JS nạp ngay | 836 KB | 515 KB | -38% |
| Dung lượng JS nạp ngay, nén gzip | 263 KB | 171 KB | -35% |
| Tệp `main.js` | 327 KB | 242 KB | -26% |

## Đã đổi những gì

- `CharityMapSection`, `TrustedOrgsStrip`, `CampaignSection`, `ClubScheduleSection` giờ chỉ tải khi cuộn tới, mỗi phần có khung chờ cùng chiều cao để trang không nhảy.
- `PolicyDialog` (điều khoản, quyền riêng tư) chỉ tải khi bấm mở ở chân trang hoặc thanh bên.
- Các hàm trạng thái chiến dịch tách ra `src/lib/campaignState.js`, để `FeaturedCampaigns`, `ProfileForms` và `CampaignDetailModal` không kéo cả `CampaignSection` vào bản nạp ngay.
- `AuthModal` chỉ lấy hằng số phiên bản điều khoản, không kéo cả bộ chữ pháp lý của ba ngôn ngữ.
- Recharts vốn đã nằm trong phần tải sau (`CampaignDetailModal`, `StatementSection`); `ContentSectionEditor` cũng vậy. Không cần đổi.

## Còn lại và vì sao chưa cắt thêm

Những khối lớn còn trong bản nạp ngay đều là nội dung trang chủ cần ngay: danh sách chiến dịch mẫu (37 KB), ảnh chiến dịch (17 KB), nội dung trang Giới thiệu (44 KB, do trình quản lý nội dung kéo vào), danh sách thành viên (28 KB), nội dung tuyển thành viên (20 KB). Muốn giảm tiếp thì phải đưa chúng sang bảng Supabase và tải theo yêu cầu, tức là đổi cách lưu dữ liệu; chưa nên làm trong đợt này.

## Cách đo lại

1. Trên máy: `npm run build`, rồi xem bảng dung lượng Vite in ra cuối lệnh. Cột `gzip` của tệp `index-*.js` cộng các chunk được `index.html` gọi bằng `modulepreload` là số nạp ngay thật.
2. Trên Vercel: mở bản Preview bằng Chrome, DevTools, tab Network, bật Disable cache, chọn Slow 4G, tải lại; xem tổng `JS` ở dòng cuối.
3. Lighthouse (DevTools, Lighthouse, Mobile) cho điểm LCP. Mốc đề nghị để theo dõi: tổng JS nạp ngay dưới 200 KB gzip, LCP trang chủ dưới 2,5 giây trên Slow 4G.

## Lưu ý khi so số

- Số trong bảng là của mã web. Thư viện React, Recharts, Lucide, Supabase được tính riêng ở cả hai bản và không đổi.
- Số của Vite sẽ lệch vài phần trăm vì cách chia chunk khác esbuild. Thứ tự lớn nhỏ vẫn giữ.
- Mình chưa chạy Lighthouse thật vì môi trường làm việc không có Vite và không ra ngoài mạng. Đây là việc cần làm trên bản Preview trước khi gộp vào `main`.
