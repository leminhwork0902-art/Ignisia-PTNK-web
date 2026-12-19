# Thứ tự chạy SQL trên Supabase

Tất cả tệp nằm trong `supabase/`. Chạy bằng **Supabase, SQL Editor, New query**, dán nguyên nội dung tệp rồi bấm Run. Mọi tệp cài đặt đều chạy lại nhiều lần vẫn an toàn. Hầu hết có tệp hoàn tác đi kèm, riêng vài tệp thì không (cột "Hoàn tác" ghi rõ).

## Trước khi chạy bất cứ thứ gì

1. Vào **Database, Backups** và tạo bản sao lưu, hoặc chạy `node --env-file=.env.local scripts/backup-csv.mjs` (xem `docs/SAO_LUU_HANG_TUAN.md`). Gói Free không khôi phục được theo thời điểm, nên bản sao lưu này là lối thoát duy nhất.
2. Nếu có thể, thử trên **một dự án Supabase riêng** trước. Riêng `security.sql` ghi rõ trong đầu tệp rằng nó là bản mẫu, chưa được chạy thử trên cơ sở dữ liệu thật của CLB.
3. Không dán email thật vào tệp SQL rồi commit. Email quản trị và email người được phép đổi quỹ chỉ nhập trực tiếp trong SQL Editor.

## Bạn đang ở đâu?

| Tình trạng cơ sở dữ liệu | Việc cần làm |
| --- | --- |
| Đã chạy đến Đợt 11, chưa chạy Đợt 12 | Làm **Phần B** từ bước 1. Đây là trường hợp thường gặp nhất. |
| Dự án Supabase mới, chưa có gì | Làm **Phần A** rồi **Phần B**. |
| Không chắc đã chạy đến đâu | Chạy các câu kiểm tra ở cuối tài liệu, rồi làm tiếp từ tệp đầu tiên chưa có kết quả. |

## Phần A. Nền tảng (chỉ khi dựng mới)

| Thứ tự | Tệp | Làm gì | Hoàn tác |
| --- | --- | --- | --- |
| 1 | `security.sql` | Phân quyền cấp hàng (RLS) cho các bảng gốc. Tạo sẵn một dòng quản trị mang email giả `ADMIN_EMAIL_1@example.com`, bạn đổi thành email thật ngay trong SQL Editor. | Không có |
| 2 | `social-v2.sql` | Bình luận, thả tim, bài mạng xã hội, hồ sơ cá nhân, theo dõi | Không có |
| 3 | `dot-1.sql` | Bình luận lấy tên và ảnh từ hồ sơ, lưu riêng ảnh đại diện | Không có |
| 4 | `dot-3.sql`, rồi câu lệnh "BƯỚC 2" ở cuối tệp (chạy trong query mới) | Điểm đóng góp, lịch hoạt động, bảng xếp hạng | Không có |
| 5 | `dot-3-don-email-giu-cho.sql` | Xóa email quản trị giữ chỗ khỏi cơ sở dữ liệu | Không có |
| 6 | `dot-5.sql` | Quản trị viên đăng bài thẳng trên web (mục "Tin từ CLB") | Không có |
| 7 | `dot-6.sql` | Phân quyền 5 cấp, đề xuất chờ duyệt, Nội bộ có bảng riêng, đăng ký hỗ trợ chiến dịch | `dot-6-rollback.sql` |
| 8 | `dot-7.sql` | Nhật ký làm việc của task | `dot-7-rollback.sql` |
| 9 | `dot-8.sql` | Bình luận Facebook lưu cùng bài | `dot-8-rollback.sql` |
| 10 | `dot-9.sql` | Mô tả ảnh cho bài bảng tin | `dot-9-rollback.sql` |
| 11 | `dot-10.sql` | Web động, quyền theo ban, Bé Lửa hai tầng, thông báo, hành trình, tổ chức tin tưởng | `dot-10-rollback.sql` |
| 12 | `dot-10-seed.sql` | Nạp câu hỏi thường gặp và ghi chú Bé Lửa. Tệp này do `scripts/gen-faq-sql.mjs` sinh ra, đừng sửa tay. **Bắt buộc** trước `dot-11.sql`. | Nằm trong `dot-10-rollback.sql` |
| 13 | `dot-10b.sql` | Theo dõi chiến dịch, thông báo riêng, hỏi đáp công khai, nhật ký hành trình | `dot-10b-rollback.sql` |
| 14 | `dot-10c.sql` | Đăng ký nhận bản tin | `dot-10c-rollback.sql` |
| 15 | `dot-11.sql` | Đồng bộ bốn thế hệ chiến dịch, workshop và ấn phẩm | `dot-11-rollback.sql` (xóa các chiến dịch do Đợt 11 thêm, đọc kỹ trước khi chạy) |
| 16 | `dot-11-proposals-content.sql` | Mở loại đề xuất nội dung trang, thông báo chuông cho Ban Điều hành | Không có |
| 17 | `dot-11-bot-knowledge.sql` | Ba ghi chú Bé Lửa của Đợt 11 | Nằm trong `dot-11-rollback.sql` |

**Xác thực hai yếu tố cho quản trị viên** (`dot-2-aal2-check.sql`, `dot-2-aal2.sql`) là bước riêng, chỉ làm khi mọi quản trị viên đã bật mã TOTP và đăng nhập thử thành công. Chạy `dot-2-aal2-check.sql` trước, và chỉ khi cột `has_totp` của **tất cả** các dòng là `true` mới chạy `dot-2-aal2.sql`. Cần gỡ khẩn cấp thì chạy `dot-2-aal2-rollback.sql`. Nếu bạn chạy `dot-2-aal2.sql` sau khi đã có `dot-10.sql`, chạy lại `dot-10.sql` một lần.

## Phần B. Đợt 12 (chạy đúng thứ tự này)

| Thứ tự | Tệp | Làm gì | Hoàn tác |
| --- | --- | --- | --- |
| 1 | `dot-12a-schema-sync.sql` | Thêm cột `sponsors` cho bảng chiến dịch, cột `tier_badge` và `campaigns` cho bảng tổ chức tin tưởng | Không có (chỉ thêm cột, để nguyên không ảnh hưởng gì) |
| 2 | `dot-12.sql` | Sáu mục: số liệu gây quỹ không nguồn, giờ vào cửa Springlebell, che tên thành viên chưa công khai, ban thứ hai, số tiền Hành trình, ảnh bìa chiến dịch | `dot-12-rollback.sql` |
| 3 | `dot-12a-bot-knowledge.sql` | Ba ghi chú mới cho Bé Lửa (nhà tài trợ, Springlebell, Thời Niên Khiếu) | `dot-12a-rollback.sql` |
| 4 | `dot-12b-sponsor.sql` | Biểu mẫu "Đồng hành cùng chúng mình" của trang Nhà tài trợ | `dot-12b-sponsor-rollback.sql` (**xóa bảng lời nhắn**) |
| 5 | `dot-12c-bot-questions.sql` | Bé Lửa gửi câu hỏi về cho CLB, xem hạn mức hỏi AI | `dot-12c-bot-questions-rollback.sql` (**xóa bảng câu hỏi**) |
| 6 | `dot-12d-fund-lock.sql` | Khóa tài khoản quỹ và ảnh mã QR ở tầng cơ sở dữ liệu, bắt buộc OTP mới | `dot-12d-fund-lock-rollback.sql` |
| 7 | `dot-12e-rate-limit.sql` | Giới hạn tốc độ dùng chung cho `api/chat.js` và `api/translate.js` | `dot-12e-rate-limit-rollback.sql` |
| 8 | `dot-13-doi-chieu-du-lieu.sql` | Sửa ngày và nhiệm kỳ (Gen) của chiến dịch, hành trình, câu hỏi thường gặp, ghi chú Bé Lửa cho khớp bài đăng Facebook và booklet (xem `docs/DOI_CHIEU_SO_LIEU_CHIEN_DICH.md`) | `dot-13-rollback.sql` |
| 9 | `dot-14-thu-quyen-ghi-anon.sql` | Thu hồi quyền ghi (INSERT, UPDATE, DELETE, TRUNCATE...) của khách chưa đăng nhập ở 11 bảng; quyền đọc giữ nguyên | `dot-14-rollback.sql` |
| 10 | `dot-14b-go-policy-cu.sql` | Gỡ 9 chính sách ghi cũ không kiểm tra TOTP ở 5 bảng (chỉ khi chính sách chuẩn `is_club_admin()` còn đó) | `dot-14b-rollback.sql` |
| 11 | `dot-14c-an-bai-trung.sql` | Ẩn (không xóa) 59 bài Facebook bị nhập hai lần trên bảng tin; giữ bản có link thật | `dot-14c-rollback.sql` (đưa đúng 59 bài về hiện lại) |
| 12 | `dot-15-dong-hanh.sql` | Trang đồng hành gây quỹ của từng người (mã `DHxxxxxx`, Ban Điều hành duyệt ở `/quan-ly`) và đếm lượt quan tâm sự kiện. Chỉ đọc bảng sao kê, không thêm trigger. Chưa được chạy thử trên PostgreSQL thật, nên thử trên dự án Supabase riêng trước | `dot-15-rollback.sql` (**xóa cả hai bảng**) |

Tệp `supabase/dot-12a-bot-knowledge` (không có đuôi `.sql`) là bản cũ còn sót, khác nội dung với bản đúng. Hãy xóa nó, đừng dán vào SQL Editor.

Tệp `supabase/dot-11-fb-social-sync.sql` (nếu có trên máy bạn) do `node scripts/sync-fb-cloudinary.mjs` sinh ra để nhập bài Facebook vào bảng tin. Nó không phải bước cài đặt, chứa nội dung bài và bình luận nên không được đưa lên Git (đã nằm trong `.gitignore`). Kiểm tra bằng `git ls-files supabase/dot-11-fb-social-sync.sql`: nếu lệnh in ra tên tệp nghĩa là tệp từng bị commit, hãy chạy `git rm --cached supabase/dot-11-fb-social-sync.sql`.

Tệp `supabase/giam-sat-7-ngay.sql` **không phải bước cài đặt**. Nó chỉ gồm các câu đọc để theo dõi bảy ngày đầu (lỗi, Bé Lửa, link mời). Xem `docs/SO_TAY_BAN_GIAO.md`.

### Riêng `dot-12.sql`

Tệp chỉ cập nhật dòng còn **nguyên số seed cũ** (bảng chiến dịch, hành trình, giờ Springlebell) và chỉ điền ô đang trống (ban thứ hai). Dòng bạn đã sửa tay thì giữ nguyên. Hai mục nên đọc lại trước khi chạy: mục 4 (đúng hai bạn giữ hai chức chưa?) và mục 6 (ảnh bìa đúng chiến dịch chưa?).

### Riêng `dot-12d-fund-lock.sql` (khóa nơi nhận tiền)

- Sau khi chạy, chỉ **năm người** đổi được tài khoản quỹ và ảnh mã QR: Chủ nhiệm, hai Phó Chủ nhiệm, Trưởng ban và Phó ban của ban Web Developer. Hệ thống xét theo thẻ nhân sự (`org_members`) khớp email đang đăng nhập, nên **kiểm tra thẻ của năm người này đã đúng email chưa** trước khi chạy.
- Cần thêm người tạm thời thì chèn email vào bảng `fund_editor_emails` ngay trong SQL Editor, không ghi vào tệp.
- Mọi lần đổi phải đi qua hàm `set_fund_config()` kèm mã OTP gửi về email còn mới (mặc định 10 phút). Bước này đọc mục `amr` trong JWT của Supabase. **Thử trên bản Preview trước**: đăng nhập, vào cài đặt quỹ, đổi thử một ký tự rồi đổi lại. Nếu không qua được bước OTP, tạm tắt riêng bước này bằng `update public.fund_lock_config set require_fresh_otp = false;` (quy tắc năm người vẫn giữ), rồi báo lại cho mình.
- Chưa chạy tệp này thì web quay về cách lưu cũ, không hỏng.
- SQL Editor và khóa service role không bị chặn, dùng cho bảo trì.

### Riêng `dot-13-doi-chieu-du-lieu.sql`

Mỗi câu lệnh chỉ đổi dòng còn **nguyên như bản seed cũ**, nên chạy lại nhiều lần vẫn an toàn và dòng bạn đã sửa tay trên web được giữ nguyên (từng trường được xét riêng). Nếu sau này bạn dán lại `dot-11.sql` hoặc `dot-11-bot-knowledge.sql` thì chạy lại tệp này một lần để đưa ngày và nhiệm kỳ về đúng.

### Riêng `dot-14-thu-quyen-ghi-anon.sql`

Chỉ thu hồi quyền **ghi** của vai trò `anon` ở 11 bảng (`campaigns`, `club_access_config`, `club_internal_data`, `club_schedule`, `club_settings`, `comments`, `follows`, `org_members`, `reactions`, `social_posts`, `transactions`). Quyền đọc và ba bảng cố ý cho khách gửi dữ liệu (`chat_feedback`, `client_errors`, `push_subscriptions`) giữ nguyên, nên web trông và chạy y như cũ. Lý do: ở các bảng này RLS đang là lớp chặn duy nhất, mà `TRUNCATE` thì RLS không kiểm soát. Chạy xong, dùng câu kiểm tra ở cuối tệp này: kết quả phải chỉ còn ba bảng nói trên, mỗi bảng chỉ có `INSERT`.

### Riêng `dot-14b-go-policy-cu.sql`

Trên dự án thật còn các chính sách ghi từ trước khi có TOTP (`Admin manage ...`, `Managers write ...`, gọi `is_ignisia_admin()` và `is_ignisia_manager()`), không nằm trong `supabase/*.sql`. Hai hàm đó chỉ so email nên một tài khoản chưa nhập mã TOTP vẫn ghi được `campaigns`, `club_settings`, `club_schedule`, `org_members` và `club_access_config`. Tệp này gỡ chúng, chỉ khi chính sách chuẩn của từng bảng vẫn còn (thiếu thì dừng, không gỡ gì). Chạy sau khi mọi quản trị viên đã có tài khoản đều bật TOTP (`dot-2-aal2-check.sql`). Hai hàm cũ vẫn giữ vì `is_ignisia_member()` còn dùng.

### Riêng `dot-14c-an-bai-trung.sql`

Cùng một bài Facebook từng được nhập hai lần: một bản có link thật (`.../posts/pfbid...`) và một bản từ tệp JSON có link giả dạng `https://www.facebook.com/ignisiaptnk#fb_<mã>` (bấm vào chỉ ra trang Fanpage). Tệp này chỉ chuyển `status` của bản trùng sang `hidden`, không xóa dòng nào, không đụng TikTok, bài "Tin từ CLB", tim và bình luận trên web. Quy tắc nhận diện nằm ở đầu tệp và giống hệt `src/lib/socialDedupe.js`. Đã chạy trên dự án thật ngày 14/12/2026 (59 bài); chạy lại không làm gì thêm. Bình luận Facebook của bản bị ẩn **không** được gộp sang bản giữ lại vì hai nguồn viết tên người bình luận khác nhau, gộp sẽ lặp.

Hoàn tác `dot-14c-rollback.sql` đưa đúng 59 bài về `published`, có tạm tắt trigger "bài mới" để chuông thông báo không nhận 59 dòng "Bài mới".

### Riêng `dot-12e-rate-limit.sql`

Máy chủ gọi bằng khóa anon, không dùng khóa service role. Hoàn tác chỉ xóa bảng đếm tốc độ (không có dữ liệu cần giữ), web tự quay về bộ đếm trong bộ nhớ.

## Câu kiểm tra: tệp nào đã chạy?

Dán từng câu vào SQL Editor. Cột kết quả có giá trị (không phải `null`, `0` hay không có dòng) nghĩa là tệp tương ứng đã chạy.

```sql
-- dot-12a-schema-sync.sql: có dòng "sponsors" là đã chạy
select column_name from information_schema.columns
where table_schema = 'public' and table_name = 'campaigns' and column_name = 'sponsors';

-- dot-12.sql: có dòng org_members_masked là đã chạy
select proname from pg_proc where proname = 'org_members_masked';

-- dot-12a-bot-knowledge.sql: so_ghi_chu = 1 là đã chạy
select count(*) as so_ghi_chu from public.bot_notes
where id = md5('dot12a-sponsors-partners-verified')::uuid;

-- dot-12b-sponsor.sql, dot-12c-bot-questions.sql: cột nào null là chưa chạy
select to_regclass('public.sponsor_inquiries') as lien_he_nha_tai_tro,
       to_regclass('public.club_questions')    as cau_hoi_gui_clb,
       to_regproc('public.chat_quota_peek')    as xem_han_muc;

-- dot-12d-fund-lock.sql
select to_regproc('public.set_fund_config')      as khoa_quy,
       to_regclass('public.fund_editor_emails')  as nguoi_duoc_doi;

-- dot-12e-rate-limit.sql
select to_regproc('public.rate_limit_hit') as gioi_han;

-- dot-14-thu-quyen-ghi-anon.sql: chỉ được còn chat_feedback, client_errors, push_subscriptions, mỗi bảng chỉ INSERT
select table_name, string_agg(privilege_type, ', ' order by privilege_type) as anon_ghi
from information_schema.role_table_grants
where table_schema = 'public' and grantee = 'anon'
  and privilege_type in ('INSERT', 'UPDATE', 'DELETE', 'TRUNCATE', 'REFERENCES', 'TRIGGER')
group by table_name order by table_name;

-- dot-14b-go-policy-cu.sql: không còn dòng nào (không còn chính sách ghi cũ gọi hai hàm is_ignisia_*), trừ chính sách của club_internal_data
select tablename, policyname
from pg_policies
where schemaname = 'public' and cmd in ('ALL', 'INSERT', 'UPDATE', 'DELETE')
  and (coalesce(qual, '') ~ 'is_ignisia_(admin|manager)' or coalesce(with_check, '') ~ 'is_ignisia_(admin|manager)')
  and tablename <> 'club_internal_data';

-- dot-14c-an-bai-trung.sql: không còn nhóm bài Facebook đang hiển thị mà trùng nội dung (kết quả phải là 0 dòng)
select left(regexp_replace(lower(content), '[^[:alnum:]]+', '', 'g'), 45) as dau_van_tay, count(*) as so_ban
from public.social_posts
where platform in ('facebook_post', 'facebook_video') and status = 'published'
  and length(regexp_replace(lower(coalesce(content, '')), '[^[:alnum:]]+', '', 'g')) >= 20
group by 1 having count(*) > 1;
```

```sql
-- dot-15-dong-hanh.sql: cột nào null là chưa chạy
select to_regclass('public.companions')          as trang_dong_hanh,
       to_regclass('public.event_interests')     as quan_tam_su_kien,
       to_regproc('public.companion_list')       as danh_sach_dong_hanh;
```

## Nếu có sự cố

1. Dừng ở tệp vừa chạy, đừng chạy tiếp.
2. Chạy tệp hoàn tác của chính tệp đó (cột "Hoàn tác"). Nếu phải hoàn tác nhiều tệp Đợt 12, đi theo thứ tự ngược: 12e, 12d, 12c, 12b, 12a-rollback, 12.
3. **Trước khi hoàn tác `dot-12b` hoặc `dot-12c`, xuất dữ liệu ra CSV**, vì hai tệp hoàn tác này xóa luôn bảng lời nhắn và bảng câu hỏi: `node --env-file=.env.local scripts/backup-csv.mjs --with-private --tables sponsor_inquiries,club_questions`.
4. Báo lại nguyên văn thông báo lỗi của SQL Editor. Thông báo thường nói rõ dòng nào sai.
