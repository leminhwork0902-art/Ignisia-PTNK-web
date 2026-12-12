-- =====================================================================
-- IGNISIA PTNK - ĐỢT 11 (HOÀN THIỆN CỤM 1):
--  1. Mở loại đề xuất 'site_content' trong public.proposals.
--  2. submit_proposal: gửi thông báo chuông (site_notices) tới toàn bộ
--     Ban Điều hành & Ban Dev (tính cả admin_emails, ban chính và ban phụ).
--  3. review_proposal: gửi thông báo chuông kết quả duyệt/từ chối ngược
--     lại cho chính người gửi đề xuất.
-- Chạy lại nhiều lần an toàn (idempotent).
-- =====================================================================

begin;

alter table public.proposals drop constraint if exists proposals_kind_check;
alter table public.proposals
  add constraint proposals_kind_check
  check (kind in (
    'campaign', 'campaign_delete', 'campaign_photo',
    'schedule', 'schedule_delete', 'hub', 'hub_delete',
    'member', 'member_delete', 'site_content'
  ));

create or replace function public.submit_proposal(
  p_kind text,
  p_target text,
  p_summary text,
  p_payload jsonb
)
returns public.proposals
language plpgsql
security definer
set search_path = public, auth
as $$
declare
  r public.proposals;
  lead boolean := public.is_club_lead() or public.is_club_admin();
  recent int;
  admin_rec record;
begin
  if auth.uid() is null or not public.is_club_member() then
    raise exception 'forbidden';
  end if;

  -- Thành viên thường chỉ đề xuất hoạt động mới và ảnh kỷ niệm; Trưởng/Phó ban đề xuất được mọi loại kể cả site_content.
  if not lead and p_kind not in ('schedule', 'campaign_photo') then
    raise exception 'forbidden';
  end if;

  if not lead and p_kind = 'schedule' and coalesce(p_target, '') <> '' and left(p_target, 4) <> 'new-' then
    raise exception 'forbidden';
  end if;

  select count(*) into recent
    from public.proposals
   where author_id = auth.uid()
     and created_at > now() - interval '1 day';
  if recent >= 60 then
    raise exception 'too_many';
  end if;

  -- Cùng người, cùng loại, cùng mục đang chờ thì cập nhật thay bản cũ
  delete from public.proposals
   where author_id = auth.uid()
     and kind = p_kind
     and target_id = coalesce(p_target, '')
     and status = 'pending';

  insert into public.proposals (kind, target_id, summary, payload, author_id, author_name, author_dept)
  values (
    p_kind,
    left(coalesce(p_target, ''), 120),
    left(btrim(coalesce(p_summary, '')), 300),
    coalesce(p_payload, '{}'::jsonb),
    auth.uid(),
    public._my_display_name(),
    public.my_department()
  )
  returning * into r;

  -- Chiều 1: Tự động bắn thông báo chuông tới toàn bộ Ban Điều hành & Ban Dev (gồm cả ban phụ)
  if to_regclass('public.site_notices') is not null then
    for admin_rec in
      select distinct u.id as uid
        from auth.users u
       where u.id <> auth.uid()
         and lower(coalesce(u.email, '')) in (
           select lower(btrim(a.email))
             from public.club_access_config c,
                  lateral jsonb_array_elements_text(coalesce(to_jsonb(c.admin_emails), '[]'::jsonb)) a(email)
            where c.id = 'default'
           union
           select lower(btrim(coalesce(m.item ->> 'email', '')))
             from public.club_access_config c,
                  lateral jsonb_array_elements(coalesce(to_jsonb(c.member_access_list), '[]'::jsonb)) m(item)
            where c.id = 'default'
              and (
                upper(btrim(coalesce(m.item ->> 'department', ''))) in ('EXECUTIVE', 'WEB DEVELOPER')
                or upper(btrim(coalesce(m.item ->> 'secondaryDepartment', m.item ->> 'secondary_department', ''))) in ('EXECUTIVE', 'WEB DEVELOPER')
                or exists (
                  select 1
                    from jsonb_array_elements_text(
                      case
                        when jsonb_typeof(m.item -> 'secondaryDepartments') = 'array' then m.item -> 'secondaryDepartments'
                        when jsonb_typeof(m.item -> 'secondary_departments') = 'array' then m.item -> 'secondary_departments'
                        else '[]'::jsonb
                      end
                    ) sd(val)
                   where upper(btrim(sd.val)) in ('EXECUTIVE', 'WEB DEVELOPER')
                )
              )
         )
    loop
      insert into public.site_notices (kind, title, body, link, target_type, target_id)
      values (
        'update',
        jsonb_build_object(
          'vi', 'Có đề xuất chỉnh sửa mới cần duyệt',
          'en', 'New edit proposal awaiting review',
          'zh', '有新的修改提案等待审核'
        ),
        jsonb_build_object(
          'vi', left(r.author_name || ': ' || r.summary, 220),
          'en', left(r.author_name || ': ' || r.summary, 220),
          'zh', left(r.author_name || ': ' || r.summary, 220)
        ),
        '/',
        'user',
        admin_rec.uid::text
      );
    end loop;
  end if;

  return r;
end;
$$;

revoke all on function public.submit_proposal(text, text, text, jsonb) from public, anon;
grant execute on function public.submit_proposal(text, text, text, jsonb) to authenticated;

create or replace function public.review_proposal(
  p_id uuid,
  p_decision text,
  p_note text default ''
)
returns public.proposals
language plpgsql
security definer
set search_path = public
as $$
declare
  r public.proposals;
  clean_note text := left(btrim(coalesce(p_note, '')), 500);
  body_vi text;
  body_en text;
  body_zh text;
begin
  if not public.is_club_admin() then
    raise exception 'forbidden';
  end if;
  if p_decision not in ('approved', 'rejected') then
    raise exception 'invalid_decision';
  end if;

  update public.proposals
     set status = p_decision,
         review_note = clean_note,
         reviewer_id = auth.uid(),
         reviewer_name = public._my_display_name(),
         reviewed_at = now()
   where id = p_id
     and status = 'pending'
   returning * into r;

  if not found then
    raise exception 'not_pending';
  end if;

  -- Chiều 2: Gửi thông báo chuông kết quả duyệt/từ chối ngược lại cho người gửi đề xuất
  if to_regclass('public.site_notices') is not null and r.author_id is not null then
    body_vi := left(r.summary || case when clean_note <> '' then ' — Ghi chú: ' || clean_note else '' end, 220);
    body_en := left(r.summary || case when clean_note <> '' then ' — Note: ' || clean_note else '' end, 220);
    body_zh := left(r.summary || case when clean_note <> '' then ' — 备注：' || clean_note else '' end, 220);

    insert into public.site_notices (kind, title, body, link, target_type, target_id)
    values (
      'update',
      case when p_decision = 'approved' then
        jsonb_build_object(
          'vi', 'Đề xuất của bạn đã được duyệt',
          'en', 'Your proposal was approved',
          'zh', '你的提案已获批准'
        )
      else
        jsonb_build_object(
          'vi', 'Đề xuất của bạn chưa được duyệt',
          'en', 'Your proposal was not approved',
          'zh', '你的提案未获通过'
        )
      end,
      jsonb_build_object('vi', body_vi, 'en', body_en, 'zh', body_zh),
      '/',
      'user',
      r.author_id::text
    );
  end if;

  return r;
end;
$$;

revoke all on function public.review_proposal(uuid, text, text) from public, anon;
grant execute on function public.review_proposal(uuid, text, text) to authenticated;

commit;

notify pgrst, 'reload schema';