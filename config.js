// AreWarin Tutor OS 4.0 — Public Browser Configuration (Brand-New Production Site)
// Only public keys belong here. NEVER place SUPABASE_SERVICE_ROLE_KEY, GEMINI_API_KEY, or LINE tokens here.
window.AWT_CONFIG = Object.freeze({
  productionCleanMode: true,
  supabaseUrl: 'https://uzvfwpvesxreqnkpohdh.supabase.co',
  supabasePublishableKey: 'sb_publishable_UNHCgOlHuLsa4JPmgAXMtg_R_NYYlXm',
  // LINE LIFF & LINE OA (Production ใหม่ — Provider เดียวกับ @876qlurq 100%)
  liffId: '2012751475-thGKAhuL',
  lineOABasicId: '@876qlurq',
  // ตั้งค่าพร้อมเพย์รับค่าเรียน (เบอร์โทร 10 หลัก หรือ เลขบัตร/นิติบุคคล 13 หลัก)
  promptPayId: '1901001151577',
  promptPayName: 'กวดวิชาชีววิทยา อาวริน',
  // ลิงก์ระบบสมัครเรียน (ถ้ามี)
  enrollmentUrl: '',
  // Serine AI Endpoint (คีย์จริงใส่ใน Vercel Environment Variables: GEMINI_API_KEY)
  serineAiEndpoint: '/api/serine-ai',
  serineAiProvider: 'gemini',
  serineAiModel: 'gemini-3.5-flash-lite',
  // Google Sheets Web App URL (AttendanceLog + ExamBank + ExamAttempts + DailyBioArchive)
  googleSheetExamUrl: 'https://script.google.com/macros/s/AKfycbyC3FZ5o-rTNkfHFvGNYC6pX6nT63QiEosQfbNb0-nckv7q8mEQFtERsRLVJejzTKOzRw/exec'
});
