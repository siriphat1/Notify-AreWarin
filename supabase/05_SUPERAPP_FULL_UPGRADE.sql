-- ============================================================================
-- AREWARIN TUTOR SUPER-APP v3.0 — FULL PRODUCTION SQL UPGRADE
-- Run AFTER 01_CREATE_AWT_TABLES.sql, 02_POLICIES_AND_OWNER.sql,
--           03_ATTENDANCE_RPC.sql, and 04_ENABLE_STUDENT_PORTAL.sql
--
-- Safe & Idempotent: Does NOT drop or delete any existing tables/data.
-- Covers:
--   1) 4 Course Models (hourly / package 10-20-30h / group / video)
--   2) Video Course Lessons with Teacher Lock/Unlock + Student Watch Progress
--   3) Full Membership System (4 Tiers, Lifetime Points, Daily Check-in, Profile)
--   4) Star Points Ledger & Atomic Check-in RPC
--   5) Discount Coupons & Live Checkout Redemption
--   6) Official Receipts (with subtotal, coupon discount, net total)
--   7) VIP Downloadable Study Sheets
--   8) Cross-device Learning State (Daily Bio Streak, Faculty Goal, Mistakes)
-- ============================================================================

begin;

-- ----------------------------------------------------------------------------
-- 1. Extend awt_courses for 4 Tutoring Course Models + awt_invoices for coupons
-- ----------------------------------------------------------------------------
alter table public.awt_courses
  add column if not exists course_type text not null default 'package'
    check (course_type in ('hourly', 'package', 'group', 'video')),
  add column if not exists rate_per_hour numeric(12,2) not null default 0 check (rate_per_hour >= 0),
  add column if not exists group_label text,
  add column if not exists schedule_note text;

alter table public.awt_invoices
  add column if not exists item_label text,
  add column if not exists course_type text default 'package',
  add column if not exists discount_amount numeric(12,2) not null default 0 check (discount_amount >= 0),
  add column if not exists coupon_code text,
  add column if not exists paid_at timestamptz;

-- ----------------------------------------------------------------------------
-- 2. Video Course Lessons (Lock / Unlock per Episode) & Student Progress
-- ----------------------------------------------------------------------------
create table if not exists public.awt_video_lessons (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.awt_organizations(id) on delete cascade,
  course_id uuid not null,
  episode_no int not null check (episode_no > 0),
  chapter text not null default 'ทั่วไป',
  title text not null,
  duration_label text not null default '45:00',
  video_url text not null,
  handout_label text default '',
  is_locked boolean not null default true,
  is_preview boolean not null default false,
  created_at timestamptz not null default now(),
  foreign key (course_id, organization_id) references public.awt_courses(id, organization_id) on delete cascade,
  unique (course_id, episode_no)
);

create index if not exists idx_awt_video_lessons_course on public.awt_video_lessons (organization_id, course_id, episode_no);

create table if not exists public.awt_video_progress (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.awt_organizations(id) on delete cascade,
  student_id uuid not null,
  lesson_id uuid not null references public.awt_video_lessons(id) on delete cascade,
  watched boolean not null default false,
  watched_at timestamptz,
  notes text default '',
  foreign key (student_id, organization_id) references public.awt_students(id, organization_id) on delete cascade,
  unique (student_id, lesson_id)
);

create index if not exists idx_awt_video_progress_student on public.awt_video_progress (student_id, lesson_id);

-- ----------------------------------------------------------------------------
-- 3. Membership Profiles (4 Progressive Tiers + Lifetime Points + Faculty Goal)
-- ----------------------------------------------------------------------------
create table if not exists public.awt_memberships (
  student_id uuid primary key,
  organization_id uuid not null references public.awt_organizations(id) on delete cascade,
  member_no text not null,
  tier text not null default 'pearl' check (tier in ('pearl', 'sky', 'sapphire', 'champagne')),
  points_balance int not null default 0 check (points_balance >= 0),
  lifetime_points int not null default 0 check (lifetime_points >= 0),
  streak_days int not null default 0 check (streak_days >= 0),
  last_checkin_date date,
  nickname text,
  school text default '',
  grade text default '',
  parent_phone text default '',
  faculty_goal jsonb,
  updated_at timestamptz not null default now(),
  created_at timestamptz not null default now(),
  foreign key (student_id, organization_id) references public.awt_students(id, organization_id) on delete cascade,
  unique (organization_id, member_no)
);

create index if not exists idx_awt_memberships_org_tier on public.awt_memberships (organization_id, tier);

-- ----------------------------------------------------------------------------
-- 4. Star Points Ledger (Audit-ready Points History)
-- ----------------------------------------------------------------------------
create table if not exists public.awt_points_ledger (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.awt_organizations(id) on delete cascade,
  student_id uuid not null,
  delta int not null check (delta <> 0),
  reason text not null,
  source_type text not null default 'manual'
    check (source_type in ('checkin', 'payment', 'exam', 'daily_bio', 'sheet_download', 'quest', 'redeem', 'manual')),
  created_at timestamptz not null default now(),
  foreign key (student_id, organization_id) references public.awt_students(id, organization_id) on delete cascade
);

create index if not exists idx_awt_points_ledger_student_created on public.awt_points_ledger (student_id, created_at desc);

-- ----------------------------------------------------------------------------
-- 5. Discount Coupons & Redemptions
-- ----------------------------------------------------------------------------
create table if not exists public.awt_coupons (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.awt_organizations(id) on delete cascade,
  code text not null,
  title text not null,
  discount_amount numeric(12,2) not null check (discount_amount > 0),
  min_spend numeric(12,2) not null default 0 check (min_spend >= 0),
  expires_at date,
  max_uses int not null default 100 check (max_uses > 0),
  used_count int not null default 0 check (used_count >= 0),
  assigned_student_id uuid,
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  unique (organization_id, code)
);

create index if not exists idx_awt_coupons_org_active on public.awt_coupons (organization_id, is_active, code);

create table if not exists public.awt_coupon_redemptions (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.awt_organizations(id) on delete cascade,
  coupon_id uuid not null references public.awt_coupons(id) on delete cascade,
  student_id uuid not null,
  invoice_id uuid references public.awt_invoices(id) on delete set null,
  claimed_at timestamptz not null default now(),
  used_at timestamptz,
  foreign key (student_id, organization_id) references public.awt_students(id, organization_id) on delete cascade,
  unique (coupon_id, student_id)
);

create index if not exists idx_awt_coupon_redemptions_student on public.awt_coupon_redemptions (student_id, used_at);

-- ----------------------------------------------------------------------------
-- 6. Official Receipts (Issued on Payment with Coupon Breakdown)
-- ----------------------------------------------------------------------------
create table if not exists public.awt_receipts (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.awt_organizations(id) on delete cascade,
  student_id uuid not null,
  invoice_id uuid references public.awt_invoices(id) on delete set null,
  receipt_no text not null,
  item_label text not null,
  course_type text not null default 'รายคอร์ส',
  subtotal numeric(12,2) not null check (subtotal >= 0),
  discount_amount numeric(12,2) not null default 0 check (discount_amount >= 0),
  coupon_code text default '',
  total_paid numeric(12,2) not null check (total_paid >= 0),
  payment_method text not null default 'PromptPay QR',
  issued_at timestamptz not null default now(),
  foreign key (student_id, organization_id) references public.awt_students(id, organization_id) on delete cascade,
  unique (organization_id, receipt_no)
);

create index if not exists idx_awt_receipts_student_issued on public.awt_receipts (student_id, issued_at desc);

-- ----------------------------------------------------------------------------
-- 7. VIP Downloadable Study Sheets
-- ----------------------------------------------------------------------------
create table if not exists public.awt_study_sheets (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.awt_organizations(id) on delete cascade,
  kind text not null default 'PDF' check (kind in ('PDF', 'SLIDE', 'VIDEO')),
  chapter text not null default 'ทั่วไป',
  title text not null,
  summary text default '',
  pages_label text default '16 หน้า',
  size_label text default '2.4 MB',
  file_url text default '',
  min_tier text not null default 'pearl' check (min_tier in ('pearl', 'sky', 'sapphire', 'champagne')),
  download_count int not null default 0 check (download_count >= 0),
  created_at timestamptz not null default now()
);

create index if not exists idx_awt_study_sheets_org on public.awt_study_sheets (organization_id, chapter);

-- ----------------------------------------------------------------------------
-- 8. Lightweight Student Learning State (Daily Bio Streak, Mistakes, Preferences)
--    (Heavy Exam Bank & Attempts are stored in Google Sheets via Code.gs!)
-- ----------------------------------------------------------------------------
create table if not exists public.awt_student_learning_state (
  student_id uuid primary key,
  organization_id uuid not null references public.awt_organizations(id) on delete cascade,
  daily_bio_streak int not null default 0,
  daily_bio_saved_ids jsonb not null default '[]'::jsonb,
  mistakes_json jsonb not null default '[]'::jsonb,
  radar_scores_json jsonb not null default '[]'::jsonb,
  updated_at timestamptz not null default now(),
  foreign key (student_id, organization_id) references public.awt_students(id, organization_id) on delete cascade
);

-- ----------------------------------------------------------------------------
-- 9. Helper Function: Compute Membership Tier from Lifetime Points
-- ----------------------------------------------------------------------------
create or replace function public.awt_compute_tier(p_lifetime_points int)
returns text language sql immutable as $$
  select case
    when coalesce(p_lifetime_points, 0) >= 1500 then 'champagne'
    when coalesce(p_lifetime_points, 0) >= 700 then 'sapphire'
    when coalesce(p_lifetime_points, 0) >= 250 then 'sky'
    else 'pearl'
  end;
$$;

-- ----------------------------------------------------------------------------
-- 10. Atomic RPC: Daily Member Check-in (+15 ★ x Tier Multiplier)
-- ----------------------------------------------------------------------------
create or replace function public.awt_member_checkin()
returns jsonb language plpgsql security definer set search_path = '' as $fn$
declare
  v_acc record;
  v_mem record;
  v_today date := (now() at time zone 'Asia/Bangkok')::date;
  v_mult numeric := 1.0;
  v_delta int := 15;
  v_new_life int;
  v_new_tier text;
begin
  if (select auth.uid()) is null then raise exception 'Sign in required'; end if;
  select student_id, organization_id into v_acc
  from public.awt_student_accounts where auth_user_id = (select auth.uid());
  if not found then raise exception 'Student account not linked'; end if;

  insert into public.awt_memberships(student_id, organization_id, member_no)
  values (v_acc.student_id, v_acc.organization_id, 'AW-MEM-' || upper(substr(v_acc.student_id::text, 1, 6)))
  on conflict (student_id) do nothing;

  select * into v_mem from public.awt_memberships where student_id = v_acc.student_id for update;
  if v_mem.last_checkin_date = v_today then
    return jsonb_build_object('ok', false, 'already', true, 'streak_days', v_mem.streak_days, 'points', v_mem.points_balance);
  end if;

  v_mult := case v_mem.tier when 'champagne' then 2.0 when 'sapphire' then 1.5 when 'sky' then 1.2 else 1.0 end;
  v_delta := greatest(15, round(15 * v_mult)::int);
  v_new_life := v_mem.lifetime_points + v_delta;
  v_new_tier := public.awt_compute_tier(v_new_life);

  update public.awt_memberships
  set points_balance = points_balance + v_delta,
      lifetime_points = v_new_life,
      tier = v_new_tier,
      streak_days = case when last_checkin_date = (v_today - 1) then streak_days + 1 else 1 end,
      last_checkin_date = v_today,
      updated_at = now()
  where student_id = v_acc.student_id;

  insert into public.awt_points_ledger(organization_id, student_id, delta, reason, source_type)
  values (v_acc.organization_id, v_acc.student_id, v_delta, 'เช็กอินสมาชิกรายวัน (Daily Check-in)', 'checkin');

  return jsonb_build_object('ok', true, 'delta', v_delta, 'tier', v_new_tier, 'points', v_mem.points_balance + v_delta);
end;
$fn$;

revoke all on function public.awt_member_checkin() from public;
grant execute on function public.awt_member_checkin() to authenticated;

-- ----------------------------------------------------------------------------
-- 11. Atomic RPC: Manager Confirm Payment + Apply Coupon + Auto-Issue Receipt + Award Points
-- ----------------------------------------------------------------------------
create or replace function public.awt_confirm_payment_with_coupon(
  p_invoice_id uuid,
  p_coupon_code text default '',
  p_payment_method text default 'PromptPay QR'
) returns jsonb language plpgsql security definer set search_path = '' as $pay$
declare
  v_inv record;
  v_cp record;
  v_discount numeric(12,2) := 0;
  v_net numeric(12,2);
  v_rcp_no text;
  v_pts int;
begin
  if (select auth.uid()) is null then raise exception 'Sign in required'; end if;
  select * into v_inv from public.awt_invoices where id = p_invoice_id for update;
  if not found then raise exception 'Invoice not found'; end if;
  if not public.awt_is_org_manager(v_inv.organization_id) then raise exception 'Permission denied'; end if;
  if v_inv.status = 'paid' then raise exception 'Invoice already paid'; end if;

  if btrim(coalesce(p_coupon_code, '')) <> '' then
    select * into v_cp from public.awt_coupons
    where organization_id = v_inv.organization_id
      and upper(code) = upper(btrim(p_coupon_code))
      and is_active = true
      and (expires_at is null or expires_at >= (now() at time zone 'Asia/Bangkok')::date)
      and used_count < max_uses
    for update;
    if found and v_inv.amount >= v_cp.min_spend then
      v_discount := least(v_inv.amount, v_cp.discount_amount);
      update public.awt_coupons set used_count = used_count + 1 where id = v_cp.id;
      insert into public.awt_coupon_redemptions(organization_id, coupon_id, student_id, invoice_id, used_at)
      values (v_inv.organization_id, v_cp.id, v_inv.student_id, v_inv.id, now())
      on conflict (coupon_id, student_id) do update set used_at = now(), invoice_id = excluded.invoice_id;
    end if;
  end if;

  v_net := greatest(0, v_inv.amount - v_discount);
  update public.awt_invoices
  set status = 'paid', discount_amount = v_discount, coupon_code = coalesce(v_cp.code, ''), paid_at = now()
  where id = v_inv.id;

  v_rcp_no := 'RCP-' || (extract(year from now())::int + 543)::text || '-' || lpad((floor(random() * 9000 + 1000))::text, 4, '0');
  insert into public.awt_receipts(organization_id, student_id, invoice_id, receipt_no, item_label, course_type, subtotal, discount_amount, coupon_code, total_paid, payment_method)
  values (v_inv.organization_id, v_inv.student_id, v_inv.id, v_rcp_no, coalesce(v_inv.item_label, 'ค่าเรียน AreWarin Tutor'), coalesce(v_inv.course_type, 'รายคอร์ส'), v_inv.amount, v_discount, coalesce(v_cp.code, ''), v_net, p_payment_method);

  v_pts := greatest(5, round(v_net / 50)::int);
  insert into public.awt_memberships(student_id, organization_id, member_no, points_balance, lifetime_points, tier)
  values (v_inv.student_id, v_inv.organization_id, 'AW-MEM-' || upper(substr(v_inv.student_id::text, 1, 6)), v_pts, v_pts, public.awt_compute_tier(v_pts))
  on conflict (student_id) do update
    set points_balance = public.awt_memberships.points_balance + v_pts,
        lifetime_points = public.awt_memberships.lifetime_points + v_pts,
        tier = public.awt_compute_tier(public.awt_memberships.lifetime_points + v_pts),
        updated_at = now();

  insert into public.awt_points_ledger(organization_id, student_id, delta, reason, source_type)
  values (v_inv.organization_id, v_inv.student_id, v_pts, 'ชำระค่าเรียน ' || v_rcp_no, 'payment');

  return jsonb_build_object('ok', true, 'receipt_no', v_rcp_no, 'discount', v_discount, 'total_paid', v_net, 'points_awarded', v_pts);
end;
$pay$;

revoke all on function public.awt_confirm_payment_with_coupon(uuid, text, text) from public;
grant execute on function public.awt_confirm_payment_with_coupon(uuid, text, text) to authenticated;

-- ----------------------------------------------------------------------------
-- 12. Row-Level Security (RLS) Policies — Strict Org & Student Scoping
-- ----------------------------------------------------------------------------
do $$
declare t text;
begin
  foreach t in array array[
    'awt_video_lessons', 'awt_video_progress', 'awt_memberships',
    'awt_points_ledger', 'awt_coupons', 'awt_coupon_redemptions',
    'awt_receipts', 'awt_study_sheets', 'awt_student_learning_state'
  ] loop
    execute format('alter table public.%I enable row level security', t);
  end loop;
end $$;

-- Video Lessons: Managers full CRUD; enrolled students can read
drop policy if exists mgr_all_video_lessons on public.awt_video_lessons;
create policy mgr_all_video_lessons on public.awt_video_lessons for all to authenticated
  using (public.awt_is_org_manager(organization_id))
  with check (public.awt_is_org_manager(organization_id));
drop policy if exists student_read_video_lessons on public.awt_video_lessons;
create policy student_read_video_lessons on public.awt_video_lessons for select to authenticated
  using (public.awt_has_course(course_id, organization_id));

-- Video Progress: Student reads/writes own; manager reads org
drop policy if exists own_video_progress on public.awt_video_progress;
create policy own_video_progress on public.awt_video_progress for all to authenticated
  using (public.awt_is_own_student(student_id) or public.awt_is_org_manager(organization_id))
  with check (public.awt_is_own_student(student_id) or public.awt_is_org_manager(organization_id));

-- Memberships: Student reads & updates profile info; manager full CRUD
drop policy if exists read_memberships on public.awt_memberships;
create policy read_memberships on public.awt_memberships for select to authenticated
  using (public.awt_is_own_student(student_id) or public.awt_is_org_manager(organization_id));
drop policy if exists mgr_write_memberships on public.awt_memberships;
create policy mgr_write_memberships on public.awt_memberships for all to authenticated
  using (public.awt_is_org_manager(organization_id))
  with check (public.awt_is_org_manager(organization_id));
drop policy if exists student_update_own_profile on public.awt_memberships;
create policy student_update_own_profile on public.awt_memberships for update to authenticated
  using (public.awt_is_own_student(student_id))
  with check (public.awt_is_own_student(student_id));

-- Points Ledger: Read-only for student (writes via RPC/manager)
drop policy if exists read_points_ledger on public.awt_points_ledger;
create policy read_points_ledger on public.awt_points_ledger for select to authenticated
  using (public.awt_is_own_student(student_id) or public.awt_is_org_manager(organization_id));
drop policy if exists mgr_insert_points_ledger on public.awt_points_ledger;
create policy mgr_insert_points_ledger on public.awt_points_ledger for insert to authenticated
  with check (public.awt_is_org_manager(organization_id));

-- Coupons: Active org coupons readable by org students; manager full CRUD
drop policy if exists read_coupons on public.awt_coupons;
create policy read_coupons on public.awt_coupons for select to authenticated
  using ((is_active = true and public.awt_is_org_student(organization_id)) or public.awt_is_org_manager(organization_id));
drop policy if exists mgr_all_coupons on public.awt_coupons;
create policy mgr_all_coupons on public.awt_coupons for all to authenticated
  using (public.awt_is_org_manager(organization_id))
  with check (public.awt_is_org_manager(organization_id));

-- Coupon Redemptions: Student reads/claims own; manager reads/manages org
drop policy if exists own_coupon_redemptions on public.awt_coupon_redemptions;
create policy own_coupon_redemptions on public.awt_coupon_redemptions for all to authenticated
  using (public.awt_is_own_student(student_id) or public.awt_is_org_manager(organization_id))
  with check (public.awt_is_own_student(student_id) or public.awt_is_org_manager(organization_id));

-- Receipts: Student reads own; manager manages org
drop policy if exists read_receipts on public.awt_receipts;
create policy read_receipts on public.awt_receipts for select to authenticated
  using (public.awt_is_own_student(student_id) or public.awt_is_org_manager(organization_id));
drop policy if exists mgr_write_receipts on public.awt_receipts;
create policy mgr_write_receipts on public.awt_receipts for all to authenticated
  using (public.awt_is_org_manager(organization_id))
  with check (public.awt_is_org_manager(organization_id));

-- Study Sheets: Org students read; manager full CRUD
drop policy if exists read_study_sheets on public.awt_study_sheets;
create policy read_study_sheets on public.awt_study_sheets for select to authenticated
  using (public.awt_is_org_student(organization_id) or public.awt_is_org_manager(organization_id));
drop policy if exists mgr_all_study_sheets on public.awt_study_sheets;
create policy mgr_all_study_sheets on public.awt_study_sheets for all to authenticated
  using (public.awt_is_org_manager(organization_id))
  with check (public.awt_is_org_manager(organization_id));

-- Student Learning State: Student reads/writes own; manager reads org
drop policy if exists own_learning_state on public.awt_student_learning_state;
create policy own_learning_state on public.awt_student_learning_state for all to authenticated
  using (public.awt_is_own_student(student_id) or public.awt_is_org_manager(organization_id))
  with check (public.awt_is_own_student(student_id) or public.awt_is_org_manager(organization_id));

-- Protect points/tier columns from direct student tampering (only manager or RPC may change them)
create or replace function public.awt_protect_membership_fields()
returns trigger language plpgsql security definer set search_path = '' as $trg$
begin
  if current_user = 'authenticated' and not public.awt_is_org_manager(new.organization_id) then
    new.points_balance := old.points_balance;
    new.lifetime_points := old.lifetime_points;
    new.tier := old.tier;
    new.streak_days := old.streak_days;
    new.last_checkin_date := old.last_checkin_date;
    new.member_no := old.member_no;
  end if;
  new.updated_at := now();
  return new;
end;
$trg$;

drop trigger if exists trg_awt_protect_membership_fields on public.awt_memberships;
create trigger trg_awt_protect_membership_fields
  before update on public.awt_memberships
  for each row execute function public.awt_protect_membership_fields();

grant select, insert, update, delete on
  public.awt_video_lessons,
  public.awt_video_progress,
  public.awt_memberships,
  public.awt_points_ledger,
  public.awt_coupons,
  public.awt_coupon_redemptions,
  public.awt_receipts,
  public.awt_study_sheets,
  public.awt_student_learning_state
to authenticated;

commit;
