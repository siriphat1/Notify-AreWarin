-- AreWarin Tutor OS 4.0 | STEP 7 | LINE Portal, Class Groups, Timed Attendance & Secure Claim RPCs
-- 100% Idempotent: safe to run on a brand-new or existing project.
begin;

-- 1. Missing columns on existing awt_* tables
alter table public.awt_line_accounts
  add column if not exists notifications_enabled boolean not null default true;

alter table public.awt_class_sessions
  add column if not exists session_type text not null default 'group',
  add column if not exists group_id uuid,
  add column if not exists group_label text,
  add column if not exists participants_locked boolean not null default false;

alter table public.awt_attendance
  add column if not exists lesson_date date,
  add column if not exists check_in_at timestamptz,
  add column if not exists check_out_at timestamptz;

alter table public.awt_notification_jobs
  add column if not exists enrollment_id uuid references public.awt_enrollments(id) on delete set null;

-- 2. Missing tables for class groups and locked session participants
create table if not exists public.awt_class_groups (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.awt_organizations(id) on delete cascade,
  course_id uuid not null references public.awt_courses(id) on delete cascade,
  name text not null,
  created_at timestamptz not null default now()
);

create table if not exists public.awt_group_members (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.awt_organizations(id) on delete cascade,
  group_id uuid not null references public.awt_class_groups(id) on delete cascade,
  enrollment_id uuid not null references public.awt_enrollments(id) on delete cascade,
  created_at timestamptz not null default now(),
  unique (group_id, enrollment_id)
);

create table if not exists public.awt_session_participants (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.awt_organizations(id) on delete cascade,
  session_id uuid not null references public.awt_class_sessions(id) on delete cascade,
  enrollment_id uuid not null references public.awt_enrollments(id) on delete cascade,
  created_at timestamptz not null default now(),
  unique (session_id, enrollment_id)
);

alter table public.awt_class_groups enable row level security;
alter table public.awt_group_members enable row level security;
alter table public.awt_session_participants enable row level security;

drop policy if exists staff_read on public.awt_class_groups;
create policy staff_read on public.awt_class_groups for select to authenticated using (public.awt_is_org_staff(organization_id));
drop policy if exists manager_write on public.awt_class_groups;
create policy manager_write on public.awt_class_groups for all to authenticated using (public.awt_is_org_manager(organization_id)) with check (public.awt_is_org_manager(organization_id));

drop policy if exists staff_read on public.awt_group_members;
create policy staff_read on public.awt_group_members for select to authenticated using (public.awt_is_org_staff(organization_id));
drop policy if exists manager_write on public.awt_group_members;
create policy manager_write on public.awt_group_members for all to authenticated using (public.awt_is_org_manager(organization_id)) with check (public.awt_is_org_manager(organization_id));

drop policy if exists staff_read on public.awt_session_participants;
create policy staff_read on public.awt_session_participants for select to authenticated using (public.awt_is_org_staff(organization_id));
drop policy if exists manager_write on public.awt_session_participants;
create policy manager_write on public.awt_session_participants for all to authenticated using (public.awt_is_org_manager(organization_id)) with check (public.awt_is_org_manager(organization_id));

-- 3. Secure LINE invite claim RPC (server-only via service_role)
create or replace function public.awt_claim_line_invite_secure(
  p_code text,
  p_line_user_id text
) returns jsonb
language plpgsql security definer set search_path = ''
as $line_claim$
declare
  v_code text;
  v_id uuid;
  v_org uuid;
  v_student uuid;
begin
  if coalesce(btrim(p_line_user_id), '') !~ '^U[0-9a-f]{32}$' then
    raise exception 'Invalid LINE user ID';
  end if;
  v_code := upper(regexp_replace(btrim(coalesce(p_code, '')), '^AWT-', '', 'i'));
  if v_code !~ '^[0-9A-F]{32}$' then
    raise exception 'Invalid code format';
  end if;

  select id, organization_id, student_id into v_id, v_org, v_student
  from public.awt_activation_codes
  where code_hash = encode(sha256(convert_to(v_code, 'UTF8')), 'hex')
    and used_at is null
    and expires_at > now()
  for update;

  if v_id is null then
    raise exception 'Code invalid, expired or used';
  end if;

  insert into public.awt_line_accounts (organization_id, student_id, line_user_id, notifications_enabled)
  values (v_org, v_student, btrim(p_line_user_id), true)
  on conflict (organization_id, student_id)
  do update set line_user_id = excluded.line_user_id, notifications_enabled = true, linked_at = now();

  update public.awt_activation_codes set used_at = now() where id = v_id;

  return jsonb_build_object('linked', true, 'organization_id', v_org, 'student_id', v_student);
end;
$line_claim$;

revoke all on function public.awt_claim_line_invite_secure(text, text) from public;
grant execute on function public.awt_claim_line_invite_secure(text, text) to service_role;

-- 4. Class group RPCs
create or replace function public.awt_create_class_group(
  p_course_id uuid,
  p_name text,
  p_enrollment_ids uuid[]
) returns uuid
language plpgsql security definer set search_path = ''
as $cg$
declare
  v_org uuid;
  v_gid uuid;
begin
  select organization_id into v_org from public.awt_courses where id = p_course_id;
  if v_org is null or not public.awt_is_org_manager(v_org) then raise exception 'Not authorized'; end if;
  insert into public.awt_class_groups (organization_id, course_id, name)
  values (v_org, p_course_id, btrim(p_name))
  returning id into v_gid;
  if array_length(p_enrollment_ids, 1) > 0 then
    insert into public.awt_group_members (organization_id, group_id, enrollment_id)
    select v_org, v_gid, e.id
    from public.awt_enrollments e
    where e.organization_id = v_org and e.course_id = p_course_id and e.id = any(p_enrollment_ids)
    on conflict do nothing;
  end if;
  return v_gid;
end;
$cg$;

create or replace function public.awt_update_class_group(
  p_group_id uuid,
  p_name text,
  p_enrollment_ids uuid[]
) returns void
language plpgsql security definer set search_path = ''
as $ug$
declare
  v_org uuid;
  v_course uuid;
begin
  select organization_id, course_id into v_org, v_course from public.awt_class_groups where id = p_group_id;
  if v_org is null or not public.awt_is_org_manager(v_org) then raise exception 'Not authorized'; end if;
  update public.awt_class_groups set name = btrim(p_name) where id = p_group_id;
  delete from public.awt_group_members where group_id = p_group_id;
  if array_length(p_enrollment_ids, 1) > 0 then
    insert into public.awt_group_members (organization_id, group_id, enrollment_id)
    select v_org, p_group_id, e.id
    from public.awt_enrollments e
    where e.organization_id = v_org and e.course_id = v_course and e.id = any(p_enrollment_ids)
    on conflict do nothing;
  end if;
end;
$ug$;

-- 5. Scheduled session RPC (locks participants cleanly)
create or replace function public.awt_create_scheduled_session(
  p_course_id uuid,
  p_topic text,
  p_starts_at timestamptz,
  p_ends_at timestamptz,
  p_meeting_url text default null,
  p_session_type text default 'group',
  p_group_id uuid default null,
  p_enrollment_ids uuid[] default '{}'
) returns uuid
language plpgsql security definer set search_path = ''
as $cs$
declare
  v_org uuid;
  v_glabel text;
  v_sid uuid;
  v_locked boolean := false;
begin
  select organization_id into v_org from public.awt_courses where id = p_course_id;
  if v_org is null or not public.awt_is_org_manager(v_org) then raise exception 'Not authorized'; end if;
  if p_group_id is not null then
    select name into v_glabel from public.awt_class_groups where id = p_group_id and organization_id = v_org;
  end if;
  v_locked := coalesce(array_length(p_enrollment_ids, 1), 0) > 0;
  insert into public.awt_class_sessions (
    organization_id, course_id, topic, starts_at, ends_at, meeting_url,
    session_type, group_id, group_label, participants_locked
  ) values (
    v_org, p_course_id, btrim(p_topic), p_starts_at, p_ends_at, nullif(btrim(coalesce(p_meeting_url, '')), ''),
    coalesce(nullif(p_session_type, ''), 'group'), p_group_id, v_glabel, v_locked
  ) returning id into v_sid;

  if v_locked then
    insert into public.awt_session_participants (organization_id, session_id, enrollment_id)
    select v_org, v_sid, e.id
    from public.awt_enrollments e
    where e.organization_id = v_org and e.course_id = p_course_id and e.id = any(p_enrollment_ids)
    on conflict do nothing;
  end if;
  return v_sid;
end;
$cs$;

-- 6. Timed attendance RPC (records date + check-in/out + atomic hour balance)
create or replace function public.awt_record_timed_attendance(
  p_enrollment_id uuid,
  p_session_id uuid,
  p_status text,
  p_lesson_date date,
  p_checkin time default null,
  p_checkout time default null
) returns jsonb
language plpgsql security definer set search_path = ''
as $ta$
declare
  e record;
  s record;
  old_hours numeric := 0;
  new_hours numeric := 0;
  signed_adjustment numeric;
  current_balance numeric;
  existing_id uuid;
  saved_id uuid;
  v_in timestamptz := null;
  v_out timestamptz := null;
begin
  if (select auth.uid()) is null then raise exception 'Sign in required'; end if;
  if p_status not in ('present', 'absent', 'excused') then raise exception 'Invalid attendance status'; end if;

  select * into e from public.awt_enrollments where id = p_enrollment_id for update;
  if not found then raise exception 'Enrollment not found'; end if;
  if not public.awt_is_org_manager(e.organization_id) then raise exception 'Permission denied'; end if;

  select * into s from public.awt_class_sessions where id = p_session_id and organization_id = e.organization_id;
  if not found or s.course_id <> e.course_id then raise exception 'Session and enrollment do not match'; end if;
  if s.status = 'cancelled' then raise exception 'Cannot record cancelled session'; end if;

  if p_status = 'present' then
    if p_checkin is null or p_checkout is null or p_checkout <= p_checkin then
      raise exception 'เวลาออกเรียนต้องอยู่หลังเวลาเข้าเรียน';
    end if;
    v_in := ((p_lesson_date::text || ' ' || p_checkin::text)::timestamp at time zone 'Asia/Bangkok');
    v_out := ((p_lesson_date::text || ' ' || p_checkout::text)::timestamp at time zone 'Asia/Bangkok');
    new_hours := round((extract(epoch from (v_out - v_in)) / 3600.0)::numeric, 2);
    if new_hours <= 0 or new_hours > 24 then raise exception 'Invalid duration hours'; end if;
  else
    new_hours := 0;
  end if;

  select a.id, a.hours into existing_id, old_hours
  from public.awt_attendance a
  where a.enrollment_id = p_enrollment_id and a.session_id = p_session_id;
  old_hours := coalesce(old_hours, 0);
  signed_adjustment := old_hours - new_hours;

  select e.purchased_hours + coalesce((select sum(h.delta_hours) from public.awt_hour_transactions h where h.enrollment_id = e.id), 0)
    into current_balance;

  if current_balance + signed_adjustment < 0 then
    raise exception 'ชั่วโมงคงเหลือไม่พอ (เหลือ % ชม.)', current_balance;
  end if;

  if existing_id is null then
    insert into public.awt_attendance (
      organization_id, enrollment_id, session_id, hours, status,
      lesson_date, check_in_at, check_out_at, created_by
    ) values (
      e.organization_id, p_enrollment_id, p_session_id, new_hours, p_status,
      p_lesson_date, v_in, v_out, (select auth.uid())
    ) returning id into saved_id;
  else
    update public.awt_attendance
    set hours = new_hours, status = p_status,
        lesson_date = p_lesson_date, check_in_at = v_in, check_out_at = v_out,
        created_by = (select auth.uid())
    where id = existing_id;
    saved_id := existing_id;
  end if;

  if signed_adjustment <> 0 then
    insert into public.awt_hour_transactions (organization_id, enrollment_id, delta_hours, reason, attendance_id, created_by)
    values (e.organization_id, p_enrollment_id, signed_adjustment, 'Timed attendance adjustment', saved_id, (select auth.uid()));
  end if;

  return jsonb_build_object('attendance_id', saved_id, 'hours', new_hours, 'remaining_hours', current_balance + signed_adjustment);
end;
$ta$;

revoke all on function
  public.awt_create_class_group(uuid, text, uuid[]),
  public.awt_update_class_group(uuid, text, uuid[]),
  public.awt_create_scheduled_session(uuid, text, timestamptz, timestamptz, text, text, uuid, uuid[]),
  public.awt_record_timed_attendance(uuid, uuid, text, date, time, time)
from public;

grant execute on function
  public.awt_create_class_group(uuid, text, uuid[]),
  public.awt_update_class_group(uuid, text, uuid[]),
  public.awt_create_scheduled_session(uuid, text, timestamptz, timestamptz, text, text, uuid, uuid[]),
  public.awt_record_timed_attendance(uuid, uuid, text, date, time, time)
to authenticated, service_role;

-- 7. Grants for authenticated & service_role + reload PostgREST cache
grant select, insert, update, delete on
  public.awt_class_groups,
  public.awt_group_members,
  public.awt_session_participants
to authenticated;

grant usage on schema public to service_role;
grant all on all tables in schema public to service_role;
grant all on all sequences in schema public to service_role;
grant execute on all functions in schema public to service_role;

commit;
notify pgrst, 'reload schema';
