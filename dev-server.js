'use strict';
// Localhost development & test server for AreWarin Tutor OS.
// Run with: npm run dev  (or: node dev-server.js)

const http = require('node:http');
const fs = require('node:fs');
const path = require('node:path');
const { URL } = require('node:url');

const PORT = Number(process.env.PORT || 4000);
const HOST = process.env.HOST || '';
const ROOT = __dirname;

// Auto-load local .env.local / .env (gitignored, never exposed to browser)
for (const envFile of ['.env.local', '.env']) {
  const ep = path.join(ROOT, envFile);
  if (fs.existsSync(ep)) {
    for (const line of fs.readFileSync(ep, 'utf8').split(/\r?\n/)) {
      const m = line.match(/^\s*([A-Z0-9_]+)\s*=\s*(.*)\s*$/);
      if (m && !process.env[m[1]]) process.env[m[1]] = m[2].replace(/^['"]|['"]$/g, '');
    }
  }
}

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.png': 'image/png',
  '.svg': 'image/svg+xml',
  '.webp': 'image/webp',
  '.ico': 'image/x-icon',
  '.ics': 'text/calendar; charset=utf-8'
};

function sendJson(res, status, data) {
  res.writeHead(status, {
    'Content-Type': 'application/json; charset=utf-8',
    'Cache-Control': 'no-store'
  });
  res.end(JSON.stringify(data));
}

function readJsonBody(req) {
  return new Promise((resolve) => {
    let raw = '';
    req.on('data', (chunk) => {
      raw += chunk;
      if (raw.length > 1024 * 1024) req.destroy();
    });
    req.on('end', () => {
      try {
        resolve(raw ? JSON.parse(raw) : {});
      } catch {
        resolve({});
      }
    });
  });
}

const server = http.createServer(async (req, res) => {
  try {
    const reqUrl = new URL(req.url || '/', `http://${HOST || 'localhost'}:${PORT}`);
    const pathname = decodeURIComponent(reqUrl.pathname);

    // Local API endpoints for testing
    if (pathname === '/api/health') {
      return sendJson(res, 200, {
        ok: true,
        app: 'AreWarin Tutor OS (Localhost)',
        mode: 'local-dev',
        supabaseServerReady: !!(process.env.SUPABASE_URL && (process.env.SUPABASE_SECRET_KEY || process.env.SUPABASE_SERVICE_ROLE_KEY)),
        lineLoginReady: !!process.env.LINE_LOGIN_CHANNEL_ID,
        messagingReady: !!process.env.LINE_CHANNEL_ACCESS_TOKEN,
        geminiReady: !!process.env.GEMINI_API_KEY,
        cronReady: !!process.env.CRON_SECRET
      });
    }

    if (pathname === '/api/preview-flex') {
      const flex = require('./lib/awt-flex');
      const portal = process.env.AWT_STUDENT_URL || 'https://liff.line.me/2012751475-thGKAhuL';
      return sendJson(res, 200, {
        ok: true,
        cards: {
          attendance: flex.attendanceCard({
            attendance: { status: 'present', hours: 1.5, lesson_date: '2026-12-02', check_in_at: '2026-12-02T17:00:00+07:00', check_out_at: '2026-12-02T18:30:00+07:00' },
            enrollment: { purchased_hours: 20 },
            student: { full_name: 'ด.ญ. อารียา วรินทร์' },
            course: { name: 'ชีววิทยา ม.ปลาย เข้มข้น' },
            session: { topic: 'บทที่ 3 พันธุศาสตร์และ DNA', session_type: 'group', group_label: 'กลุ่มวันเสาร์' },
            remaining: 14.5
          }, portal),
          reminder1h: flex.classCard({
            topic: 'โครงสร้างเซลล์และการแบ่งเซลล์',
            starts_at: '2026-12-05T17:00:00+07:00',
            ends_at: '2026-12-05T18:30:00+07:00',
            session_type: 'group',
            group_label: 'กลุ่ม A',
            meeting_url: 'https://meet.google.com/arewarin-bio'
          }, 'before_1hour', portal, 'ชีววิทยา ม.ปลาย'),
          lowHours: flex.lowHoursCard('ชีววิทยา ม.ปลาย เข้มข้น', 3, 20, portal),
          invoice: flex.invoiceCard({ amount: 6500, due_date: '2026-12-10', status: 'unpaid' }, 'ด.ญ. อารียา วรินทร์', portal),
          leave: flex.leaveStatusCard({ status: 'approved', reason: 'ติดสอบกลางภาคที่โรงเรียน' }, { topic: 'บทที่ 4 การสังเคราะห์โปรตีน', starts_at: '2026-12-06T14:00:00+07:00' }, 'ด.ญ. อารียา วรินทร์', portal),
          announcement: flex.announcementCard({
            title: 'แจ้งเอกสารสรุปชีววิทยาก่อนสอบ',
            subtitle: 'อัปเดตสำหรับนักเรียน AreWarin Tutor ทุกคน',
            body: 'ครูอัปโหลดชีทสรุปบทพันธุศาสตร์และแนวข้อสอบชุดใหม่เรียบร้อยแล้ว สามารถเตรียมอ่านก่อนเข้าคลาสสัปดาห์นี้ครับ',
            highlight: 'เข้าห้องเรียนออนไลน์ได้ก่อนเวลา 15 นาที',
            themeName: 'purine'
          }, portal)
        }
      });
    }

    if (pathname === '/api/promptpay-qr') {
      const qrApi = require('./api/promptpay-qr');
      req.query = Object.fromEntries(reqUrl.searchParams.entries());
      return await qrApi(req, res);
    }

    if (pathname === '/api/exam-sheets') {
      const examSheets = require('./api/exam-sheets');
      const body = req.method === 'POST' ? await readJsonBody(req) : {};
      const query = Object.fromEntries(reqUrl.searchParams.entries());
      const result = await examSheets.handleExamSheetsRequest(req.method, body, query);
      return sendJson(res, 200, result);
    }

    if (pathname === '/api/serine-ai') {
      const serine = require('./api/serine-ai');
      if (req.method === 'POST') {
        const body = await readJsonBody(req);
        const result = await serine.handleSerineRequest(body);
        return sendJson(res, 200, result);
      }
      return sendJson(res, 200, {
        ok: true,
        endpoint: '/api/serine-ai',
        geminiConfigured: !!process.env.GEMINI_API_KEY,
        openaiConfigured: !!process.env.OPENAI_API_KEY
      });
    }

    if (pathname === '/api/line' || pathname === '/api/line-admin') {
      const body = req.method === 'POST' ? await readJsonBody(req) : {};
      if (pathname === '/api/line' && Array.isArray(body.events)) {
        return sendJson(res, 200, { ok: true, webhook: 'verified-local' });
      }
      try {
        const fn = require(pathname === '/api/line' ? './api/line' : './api/line-admin');
        req.body = body;
        res.status = (c) => { res.statusCode = c; return res; };
        res.json = (b) => sendJson(res, res.statusCode || 200, b);
        return await fn(req, res);
      } catch (e) {
        if (pathname === '/api/line-admin' && body.action === 'linked-status') {
          return sendJson(res, 200, { ok: true, accounts: [], jobs: [], localMock: true });
        }
        return sendJson(res, 503, { error: 'Local dev needs npm install for Supabase server SDK (production Vercel installs it automatically)' });
      }
    }

    // Serve static files safely inside ROOT (with Vercel-compatible clean URLs)
    const CLEAN_ROUTES = {
      '/': 'index.html',
      '/manager': 'manager.html',
      '/manager/': 'manager.html',
      '/admin': 'manager.html',
      '/teacher': 'manager.html',
      '/manager-demo': 'manager-demo.html',
      '/preview': 'preview.html'
    };
    const relPath = CLEAN_ROUTES[pathname] || pathname.replace(/^\/+/, '');
    const fullPath = path.resolve(ROOT, relPath);
    if (!fullPath.startsWith(ROOT)) {
      res.writeHead(403);
      return res.end('Forbidden');
    }

    if (!fs.existsSync(fullPath) || fs.statSync(fullPath).isDirectory()) {
      res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' });
      return res.end('404 Not Found: ' + pathname);
    }

    const ext = path.extname(fullPath).toLowerCase();
    res.writeHead(200, {
      'Content-Type': MIME[ext] || 'application/octet-stream',
      'Cache-Control': 'no-cache'
    });
    fs.createReadStream(fullPath).pipe(res);
  } catch (err) {
    res.writeHead(500, { 'Content-Type': 'text/plain; charset=utf-8' });
    res.end('Server error: ' + (err.message || 'unknown'));
  }
});

const onReady = () => {
  console.log('');
  console.log('✦ AreWarin Tutor OS — Localhost Server Ready');
  console.log(`  โหมดทดสอบนักเรียน (รายชั่วโมง):     http://localhost:${PORT}/?demo=hourly`);
  console.log(`  โหมดทดสอบค้นหาตัวเอง AI 2.0:         http://localhost:${PORT}/?demo=hourly&tab=faculty`);
  console.log(`  โหมดทดสอบ Serine AI (Live Gemini):   http://localhost:${PORT}/?demo=hourly&tab=ai`);
  console.log(`  หน้าผู้สอน (Teacher Manager):        http://localhost:${PORT}/manager.html`);
  console.log(`  เช็กสถานะ API:                       http://localhost:${PORT}/api/health`);
  console.log('');
};
if (HOST) server.listen(PORT, HOST, onReady);
else server.listen(PORT, onReady);
