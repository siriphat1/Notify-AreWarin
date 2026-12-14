// AreWarin Tutor OS 5.3 — Public Browser Configuration (100% Cloudflare Workers + D1)
// Only public keys belong here. NEVER place secrets, GEMINI_API_KEY, or LINE tokens here.
window.AWT_CONFIG = Object.freeze({
  productionCleanMode: true,
  backend: 'cloudflare-d1',
  supabaseUrl: 'cloudflare-d1://arewarin-tutor-db',
  supabasePublishableKey: 'cf-d1-edge',
  // LINE LIFF & LINE OA (Provider เดียวกับ @876qlurq 100%)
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
