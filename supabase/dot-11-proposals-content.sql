-- =====================================================================
-- IGNISIA PTNK - ĐỢT 11 (BỔ TRỢ CỤM 1):
-- Mở loại đề xuất 'site_content' cho Trưởng/Phó ban và gửi thông báo
-- chuông (site_notices) tới toàn bộ Ban Điều hành & Ban Dev.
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

  -- Tự động bắn thông báo chuông cho tài khoản Ban Điều hành & Ban Dev
  if to_regclass('public.site_notices') is not null then
    for admin_rec in
      select distinct u.id as uid
        from auth.users u
       where u.id <> auth.uid()
         and lower(coalesce(u.email, '')) in (
           select lower(a.email)
             from public.club_access_config c,
                  lateral jsonb_array_elements_text(coalesce(to_jsonb(c.admin_emails), '[]'::jsonb)) a(email)
            where c.id = 'default'
           union
           select lower(coalesce(m.item ->> 'email', ''))
             from public.club_access_config c,
                  lateral jsonb_array_elements(coalesce(to_jsonb(c.member_access_list), '[]'::jsonb)) m(item)
            where c.id = 'default'
              and upper(btrim(coalesce(m.item ->> 'department', ''))) in ('EXECUTIVE', 'WEB DEVELOPER')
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

commit;