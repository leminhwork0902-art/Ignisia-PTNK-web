-- =====================================================================
-- IGNISIA PTNK - Đợt 14c: ẩn các bài Facebook bị TRÙNG trên bảng tin
-- Chạy lại nhiều lần an toàn (lần sau không còn nhóm trùng nào đang hiển thị nên không làm gì).
-- Không xóa dòng nào: bản trùng chỉ chuyển status sang 'hidden' (người xem không thấy, quản trị vẫn thấy và đưa lại được).
-- Đã chạy trên dự án thật lúc 14/12/2026: ẩn 59 bài.
--
-- Vì sao trùng: cùng một bài được nhập hai lần, một lần có link thật (.../posts/pfbid...) và một lần từ tệp JSON với link giả
-- dạng https://www.facebook.com/ignisiaptnk#fb_<mã>. Link giả bấm vào chỉ ra trang Fanpage chứ không ra đúng bài.
--
-- Nhận diện trùng (cả ba điều kiện cùng đúng):
--   1. 45 ký tự chữ-số đầu của nội dung giống hệt nhau (đã bỏ dấu câu, emoji, khoảng trắng, không phân biệt hoa thường), tối thiểu 20 ký tự;
--   2. độ dài nội dung chênh nhau không quá 12 ký tự;
--   3. ngày đăng chênh nhau không quá 60 ngày (ngày trong tệp JSON thường là ngày sửa cuối nên có thể lệch vài tuần).
-- Giữ lại bản tốt nhất: ưu tiên link thật hơn link giả, rồi bản nhiều ảnh hơn, rồi bản nhập sớm hơn.
-- KHÔNG gộp bình luận Facebook: hai nguồn có cấu trúc khác nhau (bản link thật có ngày giờ và ảnh đại diện, bản JSON thì không, tên
-- viết khác nhau), trộn lại sẽ lặp bình luận. Bản bị ẩn vẫn giữ nguyên bình luận của nó.
-- Không đụng tới: bài TikTok, bài "Tin từ CLB" (native), bài đang chờ duyệt hay đã ẩn từ trước, tim và bình luận trên web.
-- Hoàn tác: supabase/dot-14c-rollback.sql (đưa đúng 59 bài đã ẩn về published)
-- =====================================================================
with b as (
  select id, source_url, posted_at, created_at,
         length(coalesce(content, '')) as len,
         case when jsonb_typeof(images) = 'array' then jsonb_array_length(images) else 0 end as n_img,
         left(regexp_replace(lower(coalesce(content, '')), '[^[:alnum:]]+', '', 'g'), 45) as fp,
         (coalesce(source_url, '') ~ '#fb_[0-9a-f]+$') as is_hash
  from public.social_posts
  where platform in ('facebook_post', 'facebook_video') and status = 'published'
), grp as (
  select fp
  from b
  where length(fp) >= 20
  group by fp
  having count(*) > 1
     and max(posted_at)::date - min(posted_at)::date <= 60
     and max(len) - min(len) <= 12
), ranked as (
  select b.id, row_number() over (partition by b.fp order by b.is_hash, b.n_img desc, b.created_at, b.id) as rn
  from b join grp using (fp)
), hidden as (
  update public.social_posts s
  set status = 'hidden', updated_at = now()
  from ranked r
  where s.id = r.id and r.rn > 1
  returning s.id
)
select count(*) as so_bai_da_an, jsonb_agg(id order by id) as ds_id_da_an from hidden;
