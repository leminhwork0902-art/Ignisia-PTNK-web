-- =====================================================================
-- IGNISIA PTNK: ĐỢT 3, điểm đóng góp, lịch hoạt động, bảng xếp hạng
--
-- CÁCH CHẠY
--  1. Mở Supabase > SQL Editor > New query, dán toàn bộ file này rồi bấm Run.
--  2. File chạy lại nhiều lần vẫn an toàn. Không xóa, không sửa dữ liệu cũ.
--  3. Cần đã chạy supabase/security.sql và supabase/social-v2.sql trước đó
--     (file này dùng bảng profiles và hàm public.is_club_admin()).
--  4. Sau khi chạy xong, chạy THÊM MỘT LẦN câu lệnh ở cuối file (mục "BƯỚC 2")
--     để cộng điểm cho các khoản ủng hộ đã có sẵn trong sao kê.
--
-- QUY TẮC TÍNH ĐIỂM
--   - Đăng nhập: 1 điểm mỗi ngày (tính theo giờ Việt Nam, UTC+7).
--   - Ủng hộ: 1 điểm cho mỗi 10.000 đồng (tối đa 100 điểm mỗi khoản), CHỈ khi nội dung chuyển khoản có
--     mã ủng hộ cá nhân (dạng IGN + 6 ký tự, xem ở mục "Ủng hộ của tôi").
--     Khoản ủng hộ không có mã thì Quản trị viên cộng thủ công.
--   - Thủ công: Quản trị viên cộng hoặc trừ điểm kèm ghi chú (từ -1000 đến 1000).
--
-- QUYỀN RIÊNG TƯ
--   - Bảng điểm đóng khóa: trình duyệt không đọc/ghi trực tiếp, chỉ đi qua các hàm bên dưới.
--   - Tên và ảnh chỉ hiện trên bảng xếp hạng khi chính người đó bật "Công khai điểm".
--     Mặc định tắt: người khác chỉ thấy hạng và số điểm, không thấy là ai.
--
-- AN TOÀN CHO LUỒNG SAO KÊ
--   Hàm tự cộng điểm khi có giao dịch mới được bao bọc để nếu có lỗi gì thì chỉ bỏ qua
--   việc cộng điểm, KHÔNG BAO GIỜ làm hỏng việc đồng bộ sao kê (/api/sync-statement).
-- =====================================================================


-- ---------------------------------------------------------------------
-- 1. Bảng điểm (đóng khóa, chỉ đi qua hàm)
-- ---------------------------------------------------------------------
create table if not exists public.contribution_points (
  id         uuid primary key default gen_random_uuid(),
  user_id    uuid not null references auth.users(id) on delete cascade,
  day        date not null,
  kind       text not null check (kind in ('login', 'donation', 'manual')),
  points     integer not null check (points between -100000 and 100000 and points <> 0),
  ref        text,
  note       text,
  created_by uuid,
  created_at timestamptz not null default now()
);

-- Mỗi người chỉ nhận điểm đăng nhập một lần mỗi ngày.
create unique index if not exists contribution_points_login_once
  on public.contribution_points (user_id, day) where kind = 'login';
-- Mỗi giao dịch sao kê chỉ được cộng điểm một lần.
create unique index if not exists contribution_points_donation_once
  on public.contribution_points (ref) where kind = 'donation';
create index if not exists contribution_points_user_day on public.contribution_points (user_id, day);
create index if not exists contribution_points_day on public.contribution_points (day);

alter table public.contribution_points enable row level security;
revoke all on public.contribution_points from anon, authenticated;

-- Người dùng tự chọn công khai điểm (tên + ảnh trên bảng xếp hạng, lịch hoạt động trên trang cá nhân).
alter table public.profiles add column if not exists points_public boolean not null default false;


-- ---------------------------------------------------------------------
-- 2. Hàm nội bộ (không cho trình duyệt gọi trực tiếp)
-- ---------------------------------------------------------------------

-- Ngày hiện tại theo giờ Việt Nam.
create or replace function public._vn_today()
returns date
language sql
stable
as $$
  select (now() at time zone 'Asia/Ho_Chi_Minh')::date
$$;

-- Ngày của một giao dịch sao kê. Hiểu YYYY-MM-DD và DD/MM/YYYY; không hiểu thì dùng ngày
-- giao dịch được đồng bộ vào hệ thống (theo giờ Việt Nam). Không bao giờ vượt quá hôm nay.
create or replace function public._tx_day(p_date text, p_created timestamptz)
returns date
language plpgsql
stable
set search_path = public
as $$
declare
  d date;
  t text := btrim(coalesce(p_date, ''));
begin
  begin
    if t ~ '^\d{4}-\d{1,2}-\d{1,2}' then
      d := to_date(substring(t from '^\d{4}-\d{1,2}-\d{1,2}'), 'YYYY-MM-DD');
    elsif t ~ '^\d{1,2}/\d{1,2}/\d{4}' then
      d := to_date(substring(t from '^\d{1,2}/\d{1,2}/\d{4}'), 'DD/MM/YYYY');
    end if;
  exception when others then
    d := null;
  end;
  if d is null then
    d := (coalesce(p_created, now()) at time zone 'Asia/Ho_Chi_Minh')::date;
  end if;
  return least(d, public._vn_today());
end;
$$;

-- Thống kê điểm của một người: tổng, tuần này, tháng này, chuỗi ngày, lịch 53 tuần.
-- Tuần bắt đầu từ thứ Hai. Một ngày chỉ tính là "có hoạt động" khi tổng điểm ngày đó dương.
create or replace function public._points_json(p_uid uuid, p_full boolean)
returns jsonb
language plpgsql
stable
security definer
set search_path = public
as $$
declare
  today   date := public._vn_today();
  wk      date := date_trunc('week', today::timestamp)::date;
  mo      date := date_trunc('month', today::timestamp)::date;
  v_total int := 0;
  v_week  int := 0;
  v_month int := 0;
  v_today int := 0;
  v_best  int := 0;
  v_cur   int := 0;
  v_act   int := 0;
  v_days  jsonb;
  v_kinds jsonb;
begin
  select greatest(coalesce(sum(points), 0), 0),
         greatest(coalesce(sum(points) filter (where day >= wk), 0), 0),
         greatest(coalesce(sum(points) filter (where day >= mo), 0), 0),
         greatest(coalesce(sum(points) filter (where day = today), 0), 0)
    into v_total, v_week, v_month, v_today
    from public.contribution_points
   where user_id = p_uid;

  with d as (
         select day from public.contribution_points
          where user_id = p_uid
          group by day having sum(points) > 0
       ),
       g as (
         select day, day - (row_number() over (order by day))::int as grp from d
       ),
       r as (
         select max(day) as e, count(*)::int as n from g group by grp
       )
  select coalesce(max(n), 0),
         coalesce(max(n) filter (where e >= today - 1), 0),
         (select count(*)::int from d)
    into v_best, v_cur, v_act
    from r;

  select coalesce(jsonb_agg(jsonb_build_object('d', x.day, 'p', x.pts) order by x.day), '[]'::jsonb)
    into v_days
    from (
      select day, greatest(sum(points), 0)::int as pts
        from public.contribution_points
       where user_id = p_uid and day > today - 371
       group by day having sum(points) > 0
    ) x;

  select coalesce(jsonb_object_agg(k.kind, k.pts), '{}'::jsonb)
    into v_kinds
    from (
      select kind, sum(points)::int as pts
        from public.contribution_points
       where user_id = p_uid
       group by kind
    ) k;

  return jsonb_build_object(
           'total', v_total, 'week', v_week, 'month', v_month, 'today', v_today,
           'streak', v_cur, 'best_streak', v_best, 'active_days', v_act,
           'today_date', today, 'days', v_days
         )
         || case when p_full then jsonb_build_object('by_kind', v_kinds) else '{}'::jsonb end;
end;
$$;

-- Xếp hạng theo khoảng thời gian (p_from = null nghĩa là tất cả). Hạng bằng nhau khi điểm bằng nhau.
create or replace function public._lb_base(p_from date)
returns table (user_id uuid, pts integer, rk bigint)
language sql
stable
security definer
set search_path = public
as $$
  select s.user_id, s.pts, rank() over (order by s.pts desc)
    from (
      select cp.user_id, sum(cp.points)::int as pts
        from public.contribution_points cp
       where p_from is null or cp.day >= p_from
       group by cp.user_id
      having sum(cp.points) > 0
    ) s
$$;

-- Tìm mã ủng hộ IGNxxxxxx trong nội dung chuyển khoản và cộng điểm cho chủ mã.
-- Trả về số điểm vừa cộng (0 nếu không có mã, mã không tồn tại, dưới 10.000đ hoặc đã cộng rồi).
create or replace function public._award_donation(
  p_tx_id text,
  p_note text,
  p_amount numeric,
  p_date text,
  p_created timestamptz
)
returns integer
language plpgsql
security definer
set search_path = public
as $$
declare
  max_pts constant int := 100; -- trần điểm cho MỘT khoản ủng hộ
  pts   int;
  glued text;
  code  text;
  uid   uuid;
  n     int;
begin
  pts := least(floor(coalesce(p_amount, 0) / 10000), max_pts)::int;
  if pts < 1 or coalesce(btrim(p_tx_id), '') = '' then
    return 0;
  end if;
  -- Ngân hàng hay chèn hoặc bỏ dấu cách: dán liền, viết hoa rồi mới tìm mã.
  glued := upper(regexp_replace(coalesce(p_note, ''), '[^A-Za-z0-9]', '', 'g'));
  -- Nếu nội dung có nhiều mã, lấy mã xuất hiện đầu tiên mà có chủ (mỗi giao dịch chỉ cộng cho một người).
  for code in
    select (regexp_matches(glued, 'IGN[0-9A-F]{6}', 'g'))[1]
  loop
    uid := null;
    select user_id into uid from public.profiles where donor_code = code;
    if uid is not null then
      insert into public.contribution_points (user_id, day, kind, points, ref, note)
      values (uid, public._tx_day(p_date, p_created), 'donation', pts, p_tx_id, code)
      on conflict (ref) where kind = 'donation' do nothing;
      get diagnostics n = row_count;
      return case when n > 0 then pts else 0 end;
    end if;
  end loop;
  return 0;
end;
$$;

-- Quét toàn bộ sao kê một lần (cộng điểm cho khoản ủng hộ cũ). Chạy lại nhiều lần vẫn an toàn:
-- khoản nào đã cộng rồi thì bỏ qua. Trả về số khoản vừa được cộng điểm.
create or replace function public._rescan_donations()
returns integer
language plpgsql
security definer
set search_path = public
as $$
declare
  r     record;
  got   int;
  total int := 0;
begin
  for r in
    select to_jsonb(t) as j
      from public.transactions t
     where upper(coalesce(t.tx_type, '')) = 'IN'
  loop
    got := public._award_donation(
      r.j ->> 'transaction_id',
      r.j ->> 'note',
      nullif(r.j ->> 'amount', '')::numeric,
      r.j ->> 'tx_date',
      nullif(r.j ->> 'created_at', '')::timestamptz
    );
    if got > 0 then
      total := total + 1;
    end if;
  end loop;
  return total;
end;
$$;

-- Tự cộng điểm khi /api/sync-statement thêm giao dịch mới. Mọi lỗi đều bị bỏ qua (chỉ ghi cảnh báo)
-- để không bao giờ làm hỏng việc đồng bộ sao kê.
create or replace function public._tx_points_trg()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  j jsonb := to_jsonb(new);
begin
  begin
    if upper(coalesce(j ->> 'tx_type', '')) = 'IN' then
      perform public._award_donation(
        j ->> 'transaction_id',
        j ->> 'note',
        nullif(j ->> 'amount', '')::numeric,
        j ->> 'tx_date',
        nullif(j ->> 'created_at', '')::timestamptz
      );
    end if;
  exception when others then
    raise warning '[diem-dong-gop] bo qua giao dich %: %', j ->> 'transaction_id', sqlerrm;
  end;
  return new;
end;
$$;

drop trigger if exists transactions_points_trg on public.transactions;
create trigger transactions_points_trg
  after insert on public.transactions
  for each row execute function public._tx_points_trg();


-- ---------------------------------------------------------------------
-- 3. Hàm cho người dùng
-- ---------------------------------------------------------------------

-- Điểm danh đăng nhập: gọi bao nhiêu lần trong ngày cũng chỉ được 1 điểm.
create or replace function public.record_daily_login()
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  uid uuid := auth.uid();
  d   date := public._vn_today();
  n   int;
begin
  if uid is null then
    raise exception 'not_authenticated';
  end if;
  insert into public.contribution_points (user_id, day, kind, points)
  values (uid, d, 'login', 1)
  on conflict (user_id, day) where kind = 'login' do nothing;
  get diagnostics n = row_count;
  return jsonb_build_object('awarded', n > 0, 'day', d);
end;
$$;

-- Điểm của chính mình (kèm mã ủng hộ và trạng thái công khai).
create or replace function public.my_points()
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  uid  uuid := auth.uid();
  pub  boolean;
  code text;
begin
  if uid is null then
    raise exception 'not_authenticated';
  end if;
  perform public.ensure_my_profile();
  select points_public, donor_code into pub, code from public.profiles where user_id = uid;
  return public._points_json(uid, true)
         || jsonb_build_object('points_public', coalesce(pub, false), 'donor_code', code);
end;
$$;

-- Điểm của người khác: chỉ khi người đó đã bật công khai.
create or replace function public.public_points(p_user uuid)
returns jsonb
language plpgsql
stable
security definer
set search_path = public
as $$
declare
  pub boolean;
begin
  select points_public into pub from public.profiles where user_id = p_user;
  if not found or not coalesce(pub, false) then
    return jsonb_build_object('hidden', true);
  end if;
  return public._points_json(p_user, false) || jsonb_build_object('hidden', false);
end;
$$;

-- Bật / tắt công khai điểm của mình.
create or replace function public.set_points_public(p_public boolean)
returns boolean
language plpgsql
security definer
set search_path = public
as $$
declare
  uid uuid := auth.uid();
  v   boolean := coalesce(p_public, false);
begin
  if uid is null then
    raise exception 'not_authenticated';
  end if;
  perform public.ensure_my_profile();
  update public.profiles set points_public = v, updated_at = now() where user_id = uid;
  return v;
end;
$$;

-- Bảng xếp hạng. p_period: 'week' (thứ Hai đến nay), 'month' (từ ngày 1), 'all'.
-- Người chưa bật công khai chỉ hiện hạng và điểm, không có tên, ảnh, tên người dùng.
-- Dòng của chính người đang xem luôn hiện đủ thông tin của họ.
create or replace function public.leaderboard(p_period text default 'week', p_limit integer default 50)
returns jsonb
language plpgsql
stable
security definer
set search_path = public
as $$
declare
  today    date := public._vn_today();
  per      text := lower(coalesce(p_period, 'week'));
  lim      int  := least(greatest(coalesce(p_limit, 50), 1), 100);
  from_day date;
  uid      uuid := auth.uid();
  v_rows   jsonb;
  v_me     jsonb;
  v_people int;
begin
  if per not in ('week', 'month', 'all') then
    per := 'week';
  end if;
  from_day := case per
                when 'week'  then date_trunc('week', today::timestamp)::date
                when 'month' then date_trunc('month', today::timestamp)::date
                else null
              end;

  select coalesce(jsonb_agg(
           jsonb_build_object(
             'rank', t.rk,
             'points', t.pts,
             'is_me', (uid is not null and t.user_id = uid),
             'is_public', coalesce(p.points_public, false),
             'name', case when coalesce(p.points_public, false) or t.user_id = uid
                          then coalesce(nullif(btrim(p.display_name), ''), 'Thành viên') end,
             'username', case when coalesce(p.points_public, false) or t.user_id = uid then p.username end,
             'avatar_url', case when coalesce(p.points_public, false) or t.user_id = uid then p.avatar_url end
           ) order by t.rk, t.user_id), '[]'::jsonb)
    into v_rows
    from (select * from public._lb_base(from_day) b order by b.rk, b.user_id limit lim) t
    left join public.profiles p on p.user_id = t.user_id;

  if uid is not null then
    select jsonb_build_object('rank', b.rk, 'points', b.pts)
      into v_me
      from public._lb_base(from_day) b
     where b.user_id = uid;
  end if;

  select count(*)::int into v_people from public._lb_base(from_day);

  return jsonb_build_object(
    'period', per, 'from', from_day, 'rows', v_rows, 'me', v_me, 'people', v_people
  );
end;
$$;


-- ---------------------------------------------------------------------
-- 4. Hàm cho Quản trị viên (cần public.is_club_admin() = true)
-- ---------------------------------------------------------------------

-- Cộng / trừ điểm thủ công cho một người theo mã ủng hộ (IGNxxxxxx) hoặc tên người dùng.
create or replace function public.admin_award_points(p_target text, p_points integer, p_note text default null)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  t    text := btrim(coalesce(p_target, ''));
  prof public.profiles;
begin
  if not public.is_club_admin() then
    raise exception 'forbidden';
  end if;
  if p_points is null or p_points = 0 or p_points < -1000 or p_points > 1000 then
    raise exception 'invalid_points';
  end if;
  if upper(t) ~ '^IGN[0-9A-F]{6}$' then
    select * into prof from public.profiles where donor_code = upper(t);
  else
    select * into prof from public.profiles where username = lower(regexp_replace(t, '^@', ''));
  end if;
  if not found then
    raise exception 'target_not_found';
  end if;
  insert into public.contribution_points (user_id, day, kind, points, note, created_by)
  values (prof.user_id, public._vn_today(), 'manual', p_points,
          left(nullif(btrim(coalesce(p_note, '')), ''), 200), auth.uid());
  return jsonb_build_object(
    'ok', true, 'username', prof.username, 'display_name', prof.display_name, 'points', p_points
  );
end;
$$;

-- Các lần cộng điểm gần đây (để Quản trị viên kiểm tra và sửa sai).
create or replace function public.admin_recent_points(p_limit integer default 30)
returns jsonb
language plpgsql
stable
security definer
set search_path = public
as $$
begin
  if not public.is_club_admin() then
    raise exception 'forbidden';
  end if;
  return coalesce((
    select jsonb_agg(row_to_json(x)::jsonb order by x.created_at desc)
      from (
        select cp.id, cp.day, cp.kind, cp.points, cp.ref, cp.note, cp.created_at,
               p.username, p.display_name
          from public.contribution_points cp
          left join public.profiles p on p.user_id = cp.user_id
         where cp.kind in ('manual', 'donation')
         order by cp.created_at desc
         limit least(greatest(coalesce(p_limit, 30), 1), 100)
      ) x
  ), '[]'::jsonb);
end;
$$;

-- Xóa một lần cộng điểm THỦ CÔNG (điểm đăng nhập và điểm quyên góp tự động không xóa được ở đây).
create or replace function public.admin_delete_points(p_id uuid)
returns boolean
language plpgsql
security definer
set search_path = public
as $$
declare
  n int;
begin
  if not public.is_club_admin() then
    raise exception 'forbidden';
  end if;
  delete from public.contribution_points where id = p_id and kind = 'manual';
  get diagnostics n = row_count;
  return n > 0;
end;
$$;

-- Quét lại sao kê từ giao diện (cùng việc với "BƯỚC 2" ở cuối file).
create or replace function public.admin_rescan_donations()
returns integer
language plpgsql
security definer
set search_path = public
as $$
begin
  if not public.is_club_admin() then
    raise exception 'forbidden';
  end if;
  return public._rescan_donations();
end;
$$;


-- ---------------------------------------------------------------------
-- 5. Phân quyền gọi hàm
-- ---------------------------------------------------------------------
revoke all on function public._vn_today() from public, anon, authenticated;
revoke all on function public._tx_day(text, timestamptz) from public, anon, authenticated;
revoke all on function public._points_json(uuid, boolean) from public, anon, authenticated;
revoke all on function public._lb_base(date) from public, anon, authenticated;
revoke all on function public._award_donation(text, text, numeric, text, timestamptz) from public, anon, authenticated;
revoke all on function public._rescan_donations() from public, anon, authenticated;
revoke all on function public._tx_points_trg() from public, anon, authenticated;

revoke all on function public.record_daily_login() from public, anon, authenticated;
revoke all on function public.my_points() from public, anon, authenticated;
revoke all on function public.set_points_public(boolean) from public, anon, authenticated;
revoke all on function public.admin_award_points(text, integer, text) from public, anon, authenticated;
revoke all on function public.admin_recent_points(integer) from public, anon, authenticated;
revoke all on function public.admin_delete_points(uuid) from public, anon, authenticated;
revoke all on function public.admin_rescan_donations() from public, anon, authenticated;
revoke all on function public.public_points(uuid) from public, anon, authenticated;
revoke all on function public.leaderboard(text, integer) from public, anon, authenticated;

grant execute on function public.record_daily_login() to authenticated;
grant execute on function public.my_points() to authenticated;
grant execute on function public.set_points_public(boolean) to authenticated;
grant execute on function public.admin_award_points(text, integer, text) to authenticated;
grant execute on function public.admin_recent_points(integer) to authenticated;
grant execute on function public.admin_delete_points(uuid) to authenticated;
grant execute on function public.admin_rescan_donations() to authenticated;
grant execute on function public.public_points(uuid) to anon, authenticated;
grant execute on function public.leaderboard(text, integer) to anon, authenticated;

notify pgrst, 'reload schema';

-- ---------------------------------------------------------------------
-- KIỂM TRA SAU KHI CHẠY (tùy chọn, chạy riêng từng câu):
--   select proname from pg_proc
--    where proname in ('record_daily_login','my_points','public_points','set_points_public',
--                      'leaderboard','admin_award_points','admin_recent_points',
--                      'admin_delete_points','admin_rescan_donations');
--     -> phải ra đủ 9 dòng.
--   select tgname from pg_trigger where tgname = 'transactions_points_trg';
--     -> phải ra 1 dòng.
--
-- BƯỚC 2 (chạy MỘT LẦN, trong một query MỚI, sau khi file trên đã chạy xong):
--   select public._rescan_donations();
--     -> trả về số khoản ủng hộ cũ vừa được cộng điểm (có thể là 0 nếu chưa ai ghi mã).
--
-- NẾU BẠN ĐÃ CHẠY BẢN dot-3.sql CŨ (chưa có trần 100 điểm): chạy lại file này, rồi chạy thêm MỘT LẦN
-- câu sau để hạ các khoản đã cộng quá 100 điểm xuống 100 (không đụng tới sao kê):
--   update public.contribution_points set points = 100 where kind = 'donation' and points > 100;
--
-- HOÀN TÁC NHANH (nếu cần, không mất dữ liệu sao kê):
--   drop trigger if exists transactions_points_trg on public.transactions;
-- ---------------------------------------------------------------------