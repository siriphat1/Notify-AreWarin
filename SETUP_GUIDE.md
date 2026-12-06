# คู่มือติดตั้งและเปิดใช้งานระบบ AreWarin Tutor Super-App (Production Setup Guide)

คู่มือฉบับสมบูรณ์สำหรับติดตั้ง **AreWarin Tutor Super-App** (หน้าแอปนักเรียน 5 แท็บ Flagship 2.0 + ระบบผู้จัดการสถาบัน `Manager` + ฐานข้อมูล `Supabase` + คลังข้อสอบ `Google Sheets Code.gs` + `Serine AI` + `LINE LIFF & Flex Card` + `PromptPay QR`)

---

## โครงสร้างไฟล์หลักของระบบ

| ส่วนประกอบ | ไฟล์หลัก | หน้าที่ |
|---|---|---|
| **หน้าแอปนักเรียน (Production)** | `index.html`, `student-portal.js`, `student.css`, `lib/awt-tools.js` | แอปนักเรียนเชื่อมต่อ Supabase + LINE LIFF + PromptPay QR + Serine AI |
| **หน้าแอปนักเรียน (Preview/Demo)** | `preview.html` | โหมดทดสอบเต็มระบบครบทุกฟีเจอร์โดยไม่ต้องล็อกอิน LINE |
| **ระบบผู้จัดการ (Production)** | `manager.html`, `app.js`, `style.css` | ระบบหลังบ้านครู/ผู้ดูแล: นักเรียน, ตาราง, เช็กชื่อ, คอร์ส 4 แบบ & คอร์สคลิป, คลังข้อสอบ Sheet, สมาชิก & คูปอง, Serine AI Token, LINE Flex Card Studio |
| **ระบบผู้จัดการ (Demo)** | `manager-demo.html` | โหมดทดลองหน้าผู้จัดการแบบไม่ต้องล็อกอิน Supabase |
| **ฐานข้อมูล (Supabase SQL)** | `supabase/01` – `05_SUPERAPP_FULL_UPGRADE.sql` | ตารางข้อมูล, RLS Security, Indexes, Atomic RPCs (เช็กอินรับแต้ม & ชำระเงินหักคูปอง) |
| **คลังข้อสอบฟรี (Google Sheets)** | `apps-script/Code.gs` | Web App API เก็บข้อสอบ (ปรนัย/ถูก-ผิด/พักภาพ), ประวัติสอบ และคลังชีววิทยารายวัน |
| **Serverless API (Vercel)** | `api/serine-ai.js`, `api/exam-sheets.js`, `api/line-admin.js`, `api/line.js`, `api/health.js`, `api/student.js` | ตัวกลางเรียก Gemini/OpenAI, Google Sheets, LINE Messaging API อย่างปลอดภัย |
| **ตั้งค่าฝั่งหน้าเว็บ** | `config.js` | ค่าสาธารณะ (Supabase URL/Publishable Key, LIFF ID, LINE OA, PromptPay, Google Sheet URL) |

---

## ขั้นตอนที่ 1: ติดตั้งฐานข้อมูล Supabase (SQL + RLS)

1. เข้าสู่ [Supabase Dashboard](https://supabase.com/dashboard) → เลือกโปรเจกต์ของคุณ → เปิดเมนู **SQL Editor**
2. รันไฟล์ SQL ตามลำดับต่อไปนี้ทีละไฟล์ (หากโปรเจกต์เดิมติดตั้งไฟล์ `01–04` ไว้แล้ว ให้รันเฉพาะ **`05_SUPERAPP_FULL_UPGRADE.sql`** ได้เลย):
   1. `supabase/01_CREATE_AWT_TABLES.sql` — สร้างตารางหลัก (`awt_organizations`, `awt_students`, `awt_courses`, `awt_enrollments`, `awt_sessions`, `awt_invoices` ฯลฯ)
   2. `supabase/02_POLICIES_AND_OWNER.sql` — เปิด RLS และฟังก์ชันตรวจสิทธิ์ (`awt_is_org_manager`, `awt_is_own_student`, `awt_is_org_student`, `awt_has_course`)
   3. `supabase/03_ATTENDANCE_RPC.sql` — RPC ลงเวลาเรียนและตัดชั่วโมงอัตโนมัติ
   4. `supabase/04_ENABLE_STUDENT_PORTAL.sql` — ตารางผูกบัญชีนักเรียน/LINE (`awt_student_accounts`, `awt_line_accounts`)
   5. **`supabase/05_SUPERAPP_FULL_UPGRADE.sql`** — อัปเกรด Super-App ครบชุด:
      - ขยาย `awt_courses` รองรับ 4 รูปแบบ (`hourly`, `package`, `group`, `video`) และ `awt_invoices` รองรับส่วนลดคูปอง
      - สร้างตาราง `awt_video_lessons`, `awt_video_progress`, `awt_memberships`, `awt_points_ledger`, `awt_coupons`, `awt_coupon_redemptions`, `awt_receipts`, `awt_study_sheets`, `awt_student_learning_state`
      - สร้าง Trigger `trg_awt_protect_membership_fields` ป้องกันนักเรียนแก้ไขแต้ม/ระดับสมาชิกเองผ่าน API
      - สร้าง Atomic RPC `awt_member_checkin()` (เช็กอินรายวัน + สะสมแต้มตามตัวคูณระดับสมาชิก) และ `awt_confirm_payment_with_coupon()` (ชำระเงิน + หักคูปอง + ออกใบเสร็จ + แจกแต้มใน Transaction เดียว)
3. ตรวจสอบหลังรันเสร็จ: ไปที่เมนู **Database → Tables** ต้องเห็นตาราง `awt_*` ทั้งหมดขึ้นสถานะ **RLS Enabled**

---

## ขั้นตอนที่ 2: ติดตั้ง Google Sheets + `Code.gs` (คลังข้อสอบฟรี 0 บาท)

1. สร้าง **Google Sheet** ใหม่ ตั้งชื่อเช่น `AreWarin Exam Bank & Daily Bio`
2. ที่แถบเมนูด้านบน กด **Extensions (ส่วนขยาย) → Apps Script**
3. ลบโค้ดเดิมในไฟล์ `Code.gs` ทั้งหมด แล้วคัดลอกโค้ดทั้งหมดจากไฟล์ **`apps-script/Code.gs`** มาวาง → กด **Save (`Ctrl+S`)**
4. กดปุ่ม **Deploy → New deployment**
   - กดรูปเฟืองเลือกประเภทเป็น **Web app**
   - **Description**: `AreWarin Super-App v2`
   - **Execute as**: `Me (อีเมลของคุณ)`
   - **Who has access**: `Anyone`
   - กด **Deploy** → กด **Authorize access** (หากขึ้นหน้าเตือน Google unverified app กด *Advanced → Go to ... (unsafe) → Allow*)
5. คัดลอก **Web app URL** (ลงท้ายด้วย `/exec`) มาทดสอบเปิดในเบราว์เซอร์โดยต่อท้ายด้วย `?action=health`:
   ```text
   https://script.google.com/macros/s/AKfycb.../exec?action=health
   ```
   หากถูกต้องจะเห็นผลลัพธ์ JSON:
   ```json
   {"ok":true,"service":"AreWarin Exam Sheets","version":"2.0",...}
   ```
   และใน Google Sheet จะสร้างแท็บอัตโนมัติ 3 แท็บคือ `ExamBank`, `ExamAttempts`, `DailyBioArchive`
6. นำ URL ดังกล่าวไปใส่ใน:
   - `config.js` → `googleSheetExamUrl` **และ/หรือ**
   - Vercel Environment Variable → `GOOGLE_SHEET_EXAM_WEBHOOK_URL` **และ/หรือ**
   - หน้า Manager → เมนู **คลังข้อสอบ Sheet** (กดบันทึก + ทดสอบเชื่อมต่อได้ทันที)

---

## ขั้นตอนที่ 3: ตั้งค่า `config.js` (ค่าสาธารณะหน้าเว็บ)

เปิดไฟล์ `config.js` แล้วตรวจสอบ/แก้ไขค่าให้ตรงกับสถาบันของคุณ:

```javascript
window.AWT_CONFIG = Object.freeze({
  supabaseUrl: 'https://YOUR-PROJECT.supabase.co',
  supabasePublishableKey: 'sb_publishable_...', // ใช้เฉพาะ anon/publishable key ห้ามใส่ service_role key
  liffId: 'YOUR-LIFF-ID',
  lineOABasicId: '@yourlineoa',
  promptPayId: '0812345678', // เบอร์โทร 10 หลัก หรือ เลขบัตร/นิติบุคคล 13 หลัก
  promptPayName: 'สถาบันกวดวิชา AreWarin Tutor',
  enrollmentUrl: '', // ลิงก์หน้าสมัครเรียน (ถ้ามี)
  serineAiEndpoint: '/api/serine-ai',
  serineAiProvider: 'gemini',
  serineAiModel: 'gemini-2.5-flash',
  googleSheetExamUrl: 'https://script.google.com/macros/s/YOUR-SCRIPT-ID/exec'
});
```

> **ความปลอดภัย:** ห้ามนำ `SUPABASE_SERVICE_ROLE_KEY`, `GEMINI_API_KEY`, `OPENAI_API_KEY`, หรือ `LINE_CHANNEL_ACCESS_TOKEN` มาใส่ใน `config.js` เด็ดขาด ให้ใส่ใน **Vercel Environment Variables** เท่านั้น

---

## ขั้นตอนที่ 4: ตั้งค่า Serine AI Token (Gemini / OpenAI)

ระบบ Serine AI รองรับครบ 5 โหมดการทำงาน (`/api/serine-ai`):
- `chat` — ห้องติว Serine AI Studio 2.0 (4 โหมด: ติวเตอร์, สรุปสอบ, โค้ชแผน, เฉลยโจทย์)
- `radar-analysis` — วิเคราะห์จุดแข็ง-จุดอ่อน & AI Score Predictor
- `explain-question` — เฉลยข้อสอบทีละขั้นพร้อมวิเคราะห์ช้อยส์หลอกและสูตรลัด
- `faculty-match` — วิเคราะห์คณะ/สาขาที่ใช่จากบุคลิกการเรียน
- `daily-biology` — สร้างบทความชีววิทยารายวัน + ศัพท์ Bio + มินิควิซ

### วิธีเชื่อมต่อคีย์ AI (เลือกวิธีที่ 1 สำหรับ Production)
1. **Production (แนะนำที่สุด — ปลอดภัย 100%):**
   - ขอ API Key ฟรี/ใช้งานจริงจาก [Google AI Studio (Gemini)](https://aistudio.google.com/apikey) หรือ [OpenAI Platform](https://platform.openai.com/api-keys)
   - เพิ่มตัวแปรใน **Vercel → Project Settings → Environment Variables**:
     - `GEMINI_API_KEY` = `AIza...` (แนะนำ)
     - หรือ `OPENAI_API_KEY` = `sk-...`
     - (ตัวเลือกเสริม) `SERINE_AI_MODEL` = `gemini-2.5-flash`
2. **โหมดทดสอบด่วนสำหรับผู้ดูแล (ซ่อนจากนักเรียน 100%):**
   - เข้าหน้า **`manager.html`** → เมนู **สมาชิก & AI Token** → ใส่ Token และกด **ทดสอบเรียก `/api/serine-ai`**
   - หรือบนหน้าแอปนักเรียน ให้ **แตะที่ข้อความ Brand ท้ายหน้า 5 ครั้งติดกัน** (หรือต่อท้าย URL ด้วย `?staff=1`) เพื่อเปิด **Staff Drawer** ลับสำหรับผู้ดูแล

---

## ขั้นตอนที่ 5: ตั้งค่า Vercel Environment Variables & Deploy

1. นำโปรเจกต์ขึ้น GitHub แล้ว Import เข้า [Vercel](https://vercel.com) (ไฟล์ `vercel.json` ตั้ง `"framework": null` ไว้แล้ว พร้อมรัน Static + Serverless Functions `/api/*` ทันที)
2. ตั้งค่า **Environment Variables** ใน Vercel ให้ครบตามตารางนี้:

| Variable Name | จำเป็น | คำอธิบาย |
|---|---|---|
| `SUPABASE_URL` | จำเป็น | URL ของโปรเจกต์ Supabase (เช่น `https://xxx.supabase.co`) |
| `SUPABASE_SERVICE_ROLE_KEY` | จำเป็น | Service Role Key จาก Supabase (ใช้เฉพาะฝั่ง Server API) |
| `GEMINI_API_KEY` | แนะนำ | คีย์ Google Gemini สำหรับ Serine AI (หากไม่ใส่ ระบบจะใช้ Local Smart Fallback อัตโนมัติ) |
| `OPENAI_API_KEY` | ทางเลือก | ใช้แทนหรือสำรองกรณีเลือก Provider เป็น OpenAI |
| `GOOGLE_SHEET_EXAM_WEBHOOK_URL` | แนะนำ | Web App URL (`/exec`) จาก `apps-script/Code.gs` |
| `LINE_CHANNEL_ACCESS_TOKEN` | จำเป็นสำหรับ LINE | Channel Access Token จาก LINE Messaging API |
| `LINE_CHANNEL_SECRET` | จำเป็นสำหรับ LINE | Channel Secret สำหรับตรวจสอบ Webhook Signature |
| `LINE_LOGIN_CHANNEL_ID` | จำเป็นสำหรับ LIFF | Channel ID ของ LINE Login / LIFF (ใช้ตรวจ ID Token ฝั่งเซิร์ฟเวอร์) |
| `AWT_STUDENT_URL` | ทางเลือก | URL หน้าแอปนักเรียนสำหรับแนบในข้อความแจ้งเตือน LINE (ค่าเริ่มต้นคือลิงก์ LIFF) |
| `CRON_SECRET` | แนะนำ | รหัสลับสุ่มสำหรับป้องกัน `/api/cron` และ `/api/line-cron` |

3. ตั้งค่า **LINE Developers Console**:
   - **LIFF Endpoint URL**: `https://your-domain.vercel.app/`
   - **Messaging API Webhook URL**: `https://your-domain.vercel.app/api/line` → เปิด **Use webhook**
4. กด **Redeploy** บน Vercel เพื่อให้ Environment Variables มีผล

---

## ขั้นตอนที่ 6: การรันทดสอบในเครื่อง (Local Development)

ไม่ต้องติดตั้ง `npm install` เพิ่มเติม (Zero Dependencies — ใช้ Node.js 18+ ตัวเดียวจบ):

```bash
node dev-server.js
```

จากนั้นเปิดทดสอบได้ทันที:
- **หน้าแอปนักเรียน (Preview เต็มระบบ):** `http://localhost:3000/preview.html`
- **หน้าแอปนักเรียน (Production LIFF):** `http://localhost:3000/`
- **ระบบผู้จัดการสถาบัน (Production):** `http://localhost:3000/manager.html`
- **ระบบผู้จัดการสถาบัน (Demo):** `http://localhost:3000/manager-demo.html`
- **ตรวจสอบสถานะ API:** `http://localhost:3000/api/health`

---

## ขั้นตอนที่ 7: เช็กลิสต์ตรวจสอบก่อนเปิดใช้งานจริง (Pre-Launch Checklist)

- [ ] รัน `node verify-all10.js` ผ่าน 100% ทุกหัวข้อ (JS/HTML/CSS/PromptPay/LINE Flex)
- [ ] เปิด `/api/health` แล้วได้ `{ "ok": true }`
- [ ] เปิด Google Sheet Web App URL + `?action=health` แล้วได้ `{ "ok": true }`
- [ ] ทดสอบสร้างข้อสอบใน **Manager → คลังข้อสอบ Sheet** แล้วตรวจว่าแถวใหม่ขึ้นในแท็บ `ExamBank` บน Google Sheet
- [ ] ทดสอบล็อก/ปลดล็อกตอนใน **Manager → คอร์ส 4 แบบ & คลิป** แล้วตรวจหน้าแอปนักเรียน
- [ ] ทดสอบสร้างคูปองใน **Manager → สมาชิก & AI Token** แล้วลองใช้คูปองลดราคา PromptPay QR บนหน้าแอปนักเรียน
- [ ] ทดสอบส่งการ์ดทดสอบ LINE Flex Card ใน **Manager → ตั้งค่า / LINE**
- [ ] ตรวจสอบว่าหน้าแอปนักเรียน **ไม่แสดง** ปุ่มตั้งค่า Token AI หรือปุ่มหลังบ้านใดๆ (ต้องเข้าผ่าน `manager.html` หรือแตะท้ายหน้า 5 ครั้งเท่านั้น)
