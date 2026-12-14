-- AreWarin Tutor OS 4.0 | STEP 8 | Student First-Time Self-Registration + Google Drive Photo + Teacher Approval
-- 100% Idempotent: safe to run on existing or new projects.
begin;

-- 1. Extend awt_students with full student profile fields & Drive photo
alter table public.awt_students
  add column if not exists first_name text,
  add column if not exists last_name text,
  add column if not exists nickname text,
  add column if not exists grade_level text,
  add column if not exists school text,
  add column if not exists photo_url text,
  add column if not exists photo_drive_id text;

-- 2. Student registration queue (pending -> approved / rejected)
create table if not exists public.awt_student_registrations (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.awt_organizations(id) on delete cascade,
  line_user_id text,
  auth_user_id uuid references auth.users(id) on delete set null,
  first_name text not null,
  last_name text not null,
  nickname text not null,
  grade_level text not null,
  school text not null,
  photo_url text,
  photo_drive_id text,
  preferred_note text,
  status text not null default 'pending' check (status in ('pending', 'approved', 'rejected')),
  student_id uuid references public.awt_students(id) on delete set null,
  reviewed_by uuid references auth.users(id) on delete set null,
  reviewed_at timestamptz,
  reject_reason text,
  created_at timestamptz not null default now()
);

create index if not exists idx_awt_reg_org_status
  on public.awt_student_registrations(organization_id, status, created_at desc);

create index if not exists idx_awt_reg_line_user
  on public.awt_student_registrations(line_user_id, created_at desc);

create index if not exists idx_awt_reg_auth_user
  on public.awt_student_registrations(auth_user_id, created_at desc);

alter table public.awt_student_registrations enable row level security;

-- Staff/Manager can read and manage registrations in their organization
drop policy if exists staff_read on public.awt_student_registrations;
create policy staff_read on public.awt_student_registrations
  for select to authenticated
  using (public.awt_is_org_staff(organization_id));

drop policy if exists manager_write on public.awt_student_registrations;
create policy manager_write on public.awt_student_registrations
  for all to authenticated
  using (public.awt_is_org_manager(organization_id))
  with check (public.awt_is_org_manager(organization_id));

-- Authenticated email students can view and submit their own registration
drop policy if exists student_read_own_reg on public.awt_student_registrations;
create policy student_read_own_reg on public.awt_student_registrations
  for select to authenticated
  using (auth_user_id = (select auth.uid()));

drop policy if exists student_insert_own_reg on public.awt_student_registrations;
create policy student_insert_own_reg on public.awt_student_registrations
  for insert to authenticated
  with check (auth_user_id = (select auth.uid()) and status = 'pending');

-- Grants
grant select, insert, update, delete on public.awt_student_registrations to authenticated;
grant usage on schema public to service_role;
grant all on all tables in schema public to service_role;
grant all on all sequences in schema public to service_role;
grant execute on all functions in schema public to service_role;

commit;
notify pgrst, 'reload schema';
