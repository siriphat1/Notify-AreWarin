# คู่มือติดตั้งและ Deploy เว็บไซต์ใหม่ตั้งแต่ 0 — AreWarin Tutor Super-App 4.0

คู่มือฉบับจับมือทำสำหรับนำโปรเจกต์นี้ไป **Deploy เป็นเว็บไซต์ใหม่ทั้งหมด** (New Supabase + New Google Sheet + New GitHub Repo + New Vercel Project)

---

## ภาพรวม URL ของเว็บไซต์ใหม่หลัง Deploy
เมื่อ Deploy ขึ้น Vercel แล้ว เว็บไซต์ใหม่ของคุณจะมีทางเข้าครบดังนี้ (ตั้งค่า Clean URLs ไว้ใน `vercel.json` แล้ว):
- **หน้าแอปนักเรียน (Production — LIFF / Email):** `https://<เว็บของคุณ>.vercel.app/`
- **หน้าแอปนักเรียน (Preview เต็มระบบ ทดลองได้เลย):** `https://<เว็บของคุณ>.vercel.app/preview`
- **ระบบหลังบ้านผู้จัดการ (Manager OS 4.0):** `https://<เว็บของคุณ>.vercel.app/manager` *(หรือ `/admin`, `/teacher`)*
- **ระบบหลังบ้านโหมดทดลอง (ไม่ต้องล็อกอิน):** `https://<เว็บของคุณ>.vercel.app/manager-demo`
- **API ตรวจสถานะเซิร์ฟเวอร์:** `https://<เว็บของคุณ>.vercel.app/api/health`

---

## ขั้นตอนที่ 1: สร้างฐานข้อมูล Supabase ใหม่ (5 นาที)

1. ไปที่ [Supabase Dashboard](https://supabase.com/dashboard) → กด **New Project** → ตั้งชื่อโปรเจกต์และรหัสผ่านฐานข้อมูล → เลือก Region **Southeast Asia (Singapore)**
2. ไปที่ **Authentication → Users** → กด **Add user → Create new user**
   - ใส่อีเมลและรหัสผ่านสำหรับครูเจ้าของสถาบัน
   - **ติ๊กถูก Auto Confirm User** → กด **Create user**
3. ไปที่ **SQL Editor → New Query** แล้วรันไฟล์ SQL ในโฟลเดอร์ `supabase/` **ตามลำดับนี้ทีละไฟล์**:
   > **สำคัญมาก:** **ห้ามรัน** ไฟล์ `00_INSTALL_NEW_PROJECT_ONCE.sql` (เป็นสคริปต์เก่าที่ไม่มี `awt_`) ให้รันเฉพาะไฟล์ `01` ถึง `06` ด้านล่างเท่านั้น!

   1. **`supabase/01_CREATE_AWT_TABLES.sql`** — สร้างตารางหลัก `awt_*` ทั้งหมด
   2. **`supabase/02_POLICIES_AND_OWNER.sql`** — เปิด RLS และสิทธิ์ผู้สอน *(เปลี่ยนอีเมลท้ายไฟล์เป็นอีเมลครู หรือข้ามไปรันข้อ 6)*
   3. **`supabase/03_ATTENDANCE_RPC.sql`** — ระบบลงเวลาเรียนและตัดชั่วโมงอัตโนมัติ
   4. **`supabase/04_ENABLE_STUDENT_PORTAL.sql`** — ระบบผูกบัญชีนักเรียน + LINE LIFF
   5. **`supabase/05_SUPERAPP_FULL_UPGRADE.sql`** — ตาราง Super-App ครบชุด (คอร์ส 4 แบบ, คอร์สคลิป, สมาชิก, แต้ม, คูปอง, ใบเสร็จ, ชีทพิเศษ + Anti-Tampering Trigger)
   6. **`supabase/06_GRANT_OWNER_BY_EMAIL.sql`** — เปลี่ยน `teacher@example.com` เป็นอีเมลครูที่สร้างไว้ในข้อ 2 แล้วกด **Run** (ถ้าขึ้นข้อความ *มอบสิทธิ์ Owner เรียบร้อยแล้ว* คือผ่าน 100%)
4. เก็บค่าจาก **Project Settings → API** ไว้ 3 ค่า:
   - `Project URL` (เช่น `https://xxxxx.supabase.co`)
   - `Publishable / anon public key` (สำหรับใส่ใน `config.js`)
   - `service_role secret key` (สำหรับใส่ใน Vercel Env เท่านั้น **ห้ามใส่ใน `config.js`**)

---

## ขั้นตอนที่ 2: สร้าง Google Sheet คลังข้อสอบฟรี 0 บาท (`Code.gs`) (2 นาที)

1. สร้าง **Google Sheet** ใหม่ ตั้งชื่อเช่น `AreWarin Exam Bank`
2. เมนูด้านบนเลือก **Extensions (ส่วนขยาย) → Apps Script**
3. ลบโค้ดเดิมทั้งหมด แล้ววางโค้ดจากไฟล์ **`apps-script/Code.gs`** → กด **Save (`Ctrl+S`)**
4. กด **Deploy → New deployment** → รูปเฟืองเลือก **Web app**:
   - **Execute as:** `Me`
   - **Who has access:** `Anyone`
   - กด **Deploy** → กด **Authorize access** (หากขึ้นเตือน กด *Advanced → Go to ... → Allow*)
5. คัดลอก **Web app URL** (ลงท้าย `/exec`) มาทดสอบเปิดในเบราว์เซอร์โดยต่อท้ายด้วย `?action=health` จะต้องเห็น `{"ok":true,"service":"AreWarin Exam Sheets",...}`

---

## ขั้นตอนที่ 3: แก้ไขไฟล์ `config.js` ให้เป็นของเว็บใหม่

เปิดไฟล์ **`config.js`** แล้วเปลี่ยนค่าให้เป็นของเว็บใหม่ของคุณ:

```javascript
window.AWT_CONFIG = Object.freeze({
  supabaseUrl: 'https://YOUR-NEW-PROJECT.supabase.co',
  supabasePublishableKey: 'sb_publishable_OR_anon_key_ของคุณ',
  liffId: 'YOUR-LIFF-ID',           // เว้นว่างได้ถ้ายังไม่ใช้ LINE LIFF
  lineOABasicId: '@yourlineoa',
  promptPayId: '0812345678',        // เบอร์โทร 10 หลัก หรือ เลขบัตร/นิติบุคคล 13 หลัก
  promptPayName: 'สถาบันกวดวิชา AreWarin Tutor',
  enrollmentUrl: '',
  serineAiEndpoint: '/api/serine-ai',
  serineAiProvider: 'gemini',
  serineAiModel: 'gemini-2.5-flash',
  googleSheetExamUrl: 'https://script.google.com/macros/s/YOUR-SCRIPT-ID/exec'
});
```

---

## ขั้นตอนที่ 4: นำโค้ดขึ้น GitHub ใหม่ & Deploy บน Vercel (3 นาที)

1. สร้าง **GitHub Repository ใหม่** (เช่น `arewarin-tutor-v4`) แล้วอัปโหลด/Push โค้ดทั้งหมดในโฟลเดอร์นี้ขึ้นไป:
   ```bash
   git init
   git add .
   git commit -m "Deploy AreWarin Tutor Super-App 4.0"
   git branch -M main
   git remote add origin https://github.com/<username>/<repo-name>.git
   git push -u origin main
   ```
2. เข้า [Vercel Dashboard](https://vercel.com/new) → กด **Add New → Project** → เลือก Repo ใหม่จาก GitHub
   - **Framework Preset:** ปล่อยเป็น `Other` (ไฟล์ `vercel.json` ตั้งค่าไว้ให้แล้ว)
3. เปิดหมวด **Environment Variables** แล้วใส่ค่าตามไฟล์ **`.env.example`**:
   - `SUPABASE_URL` *(จำเป็น)*
   - `SUPABASE_SERVICE_ROLE_KEY` *(จำเป็น)*
   - `GEMINI_API_KEY` *(แนะนำ — ขอฟรีได้ที่ [Google AI Studio](https://aistudio.google.com/apikey) สำหรับ Serine AI ทุกโหมด)*
   - `GOOGLE_SHEET_EXAM_WEBHOOK_URL` *(URL `/exec` จากขั้นตอนที่ 2)*
   - `LINE_CHANNEL_ACCESS_TOKEN`, `LINE_CHANNEL_SECRET`, `LINE_LOGIN_CHANNEL_ID`, `AWT_STUDENT_URL`, `CRON_SECRET` *(สำหรับระบบ LINE OA & แจ้งเตือนอัตโนมัติ)*
4. กด **Deploy** รอประมาณ 20–30 วินาที จะได้ลิงก์เว็บไซต์ใหม่ทันที!

---

## ขั้นตอนที่ 5: ตั้งค่า URL ย้อนกลับ & ตรวจระบบใน Manager 4.0 (2 นาที)

1. **Supabase Auth Redirect URLs** (สำคัญมากสำหรับระบบ Login):
   - ไปที่ Supabase → **Authentication → URL Configuration**
   - ตั้ง **Site URL** = `https://<เว็บใหม่ของคุณ>.vercel.app`
   - เพิ่ม **Redirect URLs** = `https://<เว็บใหม่ของคุณ>.vercel.app/**`
2. **LINE Developers Console** *(ถ้าใช้ LINE OA / LIFF)*:
   - **LIFF Endpoint URL:** `https://<เว็บใหม่ของคุณ>.vercel.app/`
   - **Messaging API Webhook URL:** `https://<เว็บใหม่ของคุณ>.vercel.app/api/line` → เปิด **Use webhook**
3. **เข้าสู่ระบบผู้จัดการครั้งแรก & กดตรวจสถานะทั้งระบบ**:
   - เปิด **`https://<เว็บใหม่ของคุณ>.vercel.app/manager`**
   - ล็อกอินด้วยอีเมลครูที่สร้างไว้ในขั้นตอนที่ 1 *(หรือกดแท็บ "สร้างบัญชีครูใหม่" บนหน้า Login ได้เลย)*
   - เมื่อเข้ามาแล้ว ไปที่เมนู **ตั้งค่า / LINE** → กดปุ่ม **`🩺 ตรวจสถานะทั้งระบบ (Full Check)`**
   - ระบบจะตรวจสอบ **Supabase · Vercel API · LINE OA · Google Sheets · Serine AI** ให้ครบทุกจุดในคลิกเดียว!

---

## การเข้าใช้งานหลังบ้านลับจากหน้านักเรียน
หน้าจอนักเรียนจะ **ซ่อนปุ่มผู้ดูแลและคีย์ AI 100%** เพื่อความเรียบร้อย แต่ผู้สอนสามารถเข้าได้ 2 วิธี:
1. เข้าตรงผ่าน **`https://<เว็บใหม่ของคุณ>.vercel.app/manager`**
2. บนหน้าแอปนักเรียน **แตะข้อความ Brand ท้ายหน้า 5 ครั้งติดกัน** (หรือต่อท้าย URL ด้วย `?staff=1`) เพื่อเปิด **Staff Drawer**
