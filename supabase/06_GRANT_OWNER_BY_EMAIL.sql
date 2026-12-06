-- ============================================================================
-- AreWarin Tutor OS 4.0 — มอบสิทธิ์ครูเจ้าของสถาบัน (Owner) ด้วยอีเมล
-- วิธีใช้:
--   1. สร้างบัญชีครูที่หน้า https://<เว็บใหม่ของคุณ>.vercel.app/manager (แท็บ "สร้างบัญชีครูใหม่")
--      หรือใน Supabase -> Authentication -> Users -> Add user (ติ๊ก Auto Confirm User)
--   2. แก้ไขอีเมลด้านล่างให้ตรงกับอีเมลครูของคุณ แล้วกด Run ใน Supabase SQL Editor
-- ============================================================================
do $$
declare
  v_email text := 'teacher@example.com'; -- <<< เปลี่ยนเป็นอีเมลครูของคุณที่นี่
  v_org_name text := 'AreWarin Tutor';   -- <<< เปลี่ยนชื่อสถาบันของคุณได้ที่นี่
  v_uid uuid;
  v_org uuid;
begin
  select id into v_uid
  from auth.users
  where lower(email) = lower(trim(v_email))
  limit 1;

  if v_uid is null then
    raise exception 'ไม่พบบัญชีอีเมล % ใน auth.users — กรุณาสร้างบัญชีผู้ใช้ใน Authentication -> Users หรือหน้า /manager ก่อน', v_email;
  end if;

  select id into v_org from public.awt_organizations limit 1;
  if v_org is null then
    insert into public.awt_organizations (name) values (v_org_name) returning id into v_org;
  end if;

  insert into public.awt_staff_members (organization_id, user_id, role)
  values (v_org, v_uid, 'owner')
  on conflict (organization_id, user_id) do update set role = 'owner';

  raise notice 'มอบสิทธิ์ Owner ให้ % เรียบร้อยแล้ว! กลับไปเข้าสู่ระบบที่ /manager ได้เลย', v_email;
end $$;
