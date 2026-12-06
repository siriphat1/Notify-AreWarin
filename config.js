// AreWarin Tutor OS — public browser config for the Supabase project.
// A publishable key is safe for browser use only when RLS is configured correctly.
window.AWT_CONFIG = Object.freeze({
  supabaseUrl: 'https://ihmiqtwclnqrezsnswfz.supabase.co',
  supabasePublishableKey: 'sb_publishable_wODtFcX141odUfA1FxZckQ_OXXkOZLR',
  liffId: '2012751475-G2D9ZDuM',
  lineOABasicId: '@876qlurq',
  // ตั้งค่าพร้อมเพย์สำหรับสร้าง QR จ่ายค่าเรียนอัตโนมัติ (เบอร์โทร 10 หลัก หรือ เลขบัตร/นิติบุคคล 13 หลัก)
  promptPayId: '0812345678',
  promptPayName: 'สถาบันกวดวิชา AreWarin Tutor',
  // ลิงก์ระบบสมัครเรียน (นำ URL ระบบสมัครเรียนเดิมของคุณมาใส่ตรงนี้เพื่อเชื่อมต่อได้ทันที)
  enrollmentUrl: '',
  // Serine AI Analytics Endpoint (ใส่ GEMINI_API_KEY หรือ OPENAI_API_KEY ใน Vercel Env หรือใส่ผ่านโหมดผู้ดูแลระบบ)
  serineAiEndpoint: '/api/serine-ai',
  serineAiProvider: 'gemini',
  serineAiModel: 'gemini-3.5-flash-lite',
  // Google Sheets Web App URL สำหรับเก็บคลังข้อสอบ ประวัติการสอบ และชีววิทยารายวัน (ดูไฟล์ apps-script/Code.gs)
  googleSheetExamUrl: ''
});
