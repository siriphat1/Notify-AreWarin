/* AreWarin Tutor — Mobile-First Student App (LINE LIFF + Email + Monthly Calendar & ICS) */
(() => {
'use strict';

const app = document.getElementById('student-app');
const config = window.AWT_CONFIG || {};
const defaultAuthMeta = document.querySelector('meta[name="awt-default-auth"]')?.content;

const $ = (sel) => document.querySelector(sel);
const safe = (v) =>
  String(v ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const dateTh = (v) =>
  v ? new Intl.DateTimeFormat('th-TH', { timeZone: 'Asia/Bangkok', day: 'numeric', month: 'short', year: 'numeric' }).format(new Date(v)) : '–';
const timeTh = (v) =>
  v ? new Intl.DateTimeFormat('th-TH', { timeZone: 'Asia/Bangkok', hour: '2-digit', minute: '2-digit', hour12: false }).format(new Date(v)) : '–';
const num = (v) => Number(v || 0).toLocaleString('th-TH', { maximumFractionDigits: 2 });
const round2 = (v) => Math.round(Number(v || 0) * 100) / 100;
const validLink = (u) => {
  try {
    const a = new URL(u);
    return a.protocol === 'https:' ? a.href : null;
  } catch {
    return null;
  }
};
const bkkDateKey = (isoOrDate) => {
  const dt = isoOrDate instanceof Date ? isoOrDate : new Date(isoOrDate);
  const parts = new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Asia/Bangkok',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit'
  }).formatToParts(dt);
  const d = Object.fromEntries(parts.map((p) => [p.type, p.value]));
  return `${d.year}-${d.month}-${d.day}`;
};

const friendUrl = `https://line.me/R/ti/p/${encodeURIComponent(config.lineOABasicId || '@876qlurq')}`;
const liffDirectUrl = config.liffId ? `https://liff.line.me/${encodeURIComponent(config.liffId)}` : '';

const SVG = {
  home: '<path d="m3 9 9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/><polyline points="9 22 9 12 15 12 15 22"/>',
  cal: '<rect x="3" y="4" width="18" height="18" rx="2"/><line x1="16" y1="2" x2="16" y2="6"/><line x1="8" y1="2" x2="8" y2="6"/><line x1="3" y1="10" x2="21" y2="10"/>',
  qr: '<rect x="3" y="3" width="7" height="7" rx="1"/><rect x="14" y="3" width="7" height="7" rx="1"/><rect x="3" y="14" width="7" height="7" rx="1"/><path d="M14 14h3v3h-3zM18 18h3v3h-3zM14 19h2v2h-2zM19 14h2v2h-2z"/>',
  scan: '<path d="M4 7V5a2 2 0 0 1 2-2h2M16 3h2a2 2 0 0 1 2 2v2M20 17v2a2 2 0 0 1-2 2h-2M8 21H6a2 2 0 0 1-2-2v-2"/><line x1="7" y1="12" x2="17" y2="12"/>',
  news: '<path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/><line x1="8" y1="13" x2="16" y2="13"/><line x1="8" y1="17" x2="13" y2="17"/>',
  video: '<polygon points="23 7 16 12 23 17 23 7"/><rect x="1" y="5" width="15" height="14" rx="2"/>',
  radar: '<polygon points="12 2 21 7 21 17 12 22 3 17 3 7 12 2"/><circle cx="12" cy="12" r="3"/>',
  hw: '<path d="M9 11l3 3L22 4"/><path d="M21 12v7a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11"/>',
  exam: '<path d="M12 20h9"/><path d="M16.5 3.5a2.12 2.12 0 0 1 3 3L7 19l-4 1 1-4Z"/>',
  cards: '<rect x="4" y="4" width="14" height="16" rx="2"/><path d="M8 2h10a2 2 0 0 1 2 2v14"/>',
  vault: '<path d="M22 19a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h5l2 3h9a2 2 0 0 1 2 2z"/>',
  report: '<path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><path d="M8 15v-2M12 15v-4M16 15v-6"/>',
  target: '<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="5"/><circle cx="12" cy="12" r="1.5"/>',
  chat: '<path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/>',
  award: '<circle cx="12" cy="8" r="6"/><path d="M8.5 13.5 7 22l5-3 5 3-1.5-8.5"/>',
  teacher: '<path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/>',
  book: '<path d="M4 19.5v-15A2.5 2.5 0 0 1 6.5 2H20v20H6.5a2.5 2.5 0 0 1 0-5H20"/>',
  leave: '<rect x="3" y="4" width="18" height="18" rx="2"/><path d="M9 14l2 2 4-4"/>',
  more: '<circle cx="12" cy="12" r="9"/><path d="M12 8v8"/><path d="M8 12h8"/>',
  user: '<path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/>',
  wallet: '<rect x="2" y="5" width="20" height="14" rx="2"/><line x1="2" y1="10" x2="22" y2="10"/>',
  bell: '<path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9"/><path d="M13.73 21a2 2 0 0 1-3.46 0"/>',
  refresh: '<polyline points="23 4 23 10 17 10"/><path d="M20.49 15a9 9 0 1 1-2.12-9.36L23 10"/>',
  clock: '<circle cx="12" cy="12" r="9"/><polyline points="12 7 12 12 15.5 14"/>',
  download: '<path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="7 10 12 15 17 10"/><line x1="12" y1="15" x2="12" y2="3"/>',
  eye: '<path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7-10-7-10-7Z"/><circle cx="12" cy="12" r="3"/>',
  eyeOff: '<path d="M9.88 9.88a3 3 0 1 0 4.24 4.24"/><path d="M10.73 5.08A10.43 10.43 0 0 1 12 5c6.5 0 10 7 10 7a13.16 13.16 0 0 1-1.67 2.68"/><path d="M6.61 6.61A13.52 13.52 0 0 0 2 12s3.5 7 10 7a9.74 9.74 0 0 0 5.39-1.61"/><line x1="2" y1="2" x2="22" y2="22"/>',
  sparkle: '<path d="M12 2l2.2 6.6L21 11l-6.8 2.4L12 20l-2.2-6.6L3 11l6.8-2.4L12 2z"/><path d="M19 3l.8 2.2L22 6l-2.2.8L19 9l-.8-2.2L16 6l2.2-.8L19 3z"/>',
  idcard: '<rect x="2" y="5" width="20" height="14" rx="2.5"/><circle cx="8.5" cy="11.5" r="2.2"/><path d="M5.5 16c.7-1.4 1.8-2 3-2s2.3.6 3 2"/><line x1="14" y1="10" x2="19" y2="10"/><line x1="14" y1="14" x2="18" y2="14"/>'
};
const ico = (name, cls = 'ico') => `<svg class="${cls}" viewBox="0 0 24 24" aria-hidden="true">${SVG[name] || ''}</svg>`;
const pill = (text, kind = '') => `<span class="pill ${kind}">${safe(text)}</span>`;
const empty = (text) => `<div class="empty-box">${safe(text)}</div>`;

const todayKey = bkkDateKey(new Date());
const [initY, initM] = todayKey.split('-').map(Number);

const state = {
  db: null,
  liffReady: false,
  authMethod: defaultAuthMeta === 'email' ? 'email' : 'line',
  emailMode: 'signin',
  authKind: null,
  lineToken: '',
  emailUser: null,
  tab: 'home', // 'home' | 'schedule' | 'courses' | 'leave' | 'more'
  data: null,
  linkNotice: '',
  calYear: initY,
  calMonth: initM - 1,
  selectedDate: '',
  schedViewMode: 'week',
  schedFilter: 'all', // 'all' | 'upcoming' | 'done'
  attendFilter: 'all', // 'all' | 'present' | 'excused'
  leaveMakeup: '',
  focusMins: 25,
  focusLeft: 25 * 60,
  focusRunning: false,
  focusTimerId: null,
  countdownTimerId: null,
  deckIdx: 0,
  deckFlipped: false,
  quizMode: false,
  quizIdx: 0,
  quizScore: 0,
  quizPicked: null,
  qrInvoice: null,
  courseSub: 'overview',
  examSub: 'hw',
  leaveSub: 'form',
  moreSub: 'wallet',
  coachOpen: false,
  coachMode: 'normal',
  coachHintStep: 1,
  coachLoading: false,
  coachSpeakingIdx: -1,
  coachFollowUps: ['วิเคราะห์จุดอ่อน & แผน 7 วัน', 'ชั่วโมงพอถึงวันสอบไหม?', 'สุ่มโจทย์ลับสมอง 1 ข้อ', 'สรุปบทพันธุศาสตร์ DNA'],
  coachLog: [],
  staffModalOpen: typeof location !== 'undefined' && new URLSearchParams(location.search).get('staff') === '1',
  examCfg: { topicMode: 'mixed', chapter: 'ALL', year: 'ALL', examCategory: 'ALL', qType: 'ALL', difficulty: 'ALL', examMode: 'real', shuffleQuestions: true, shuffleChoices: false, filterOpen: true },
  examSession: null,
  examEliminated: {},
  examChecked: {},
  examResult: null,
  skyMode: 'auto',
  facultyHistory: [],
  facultyNote: '',
  facultyResult: null,
  facultyLoading: false,
  bioDailyLoading: false,
  mockIdx: 0,
  mockAnswers: {},
  mockSubmitted: false
};

const tools = window.AWT_TOOLS || {};
const enrollLink = validLink(config.enrollmentUrl) || friendUrl;
if (tools.registerPwa) tools.registerPwa();

const lsGet = (k, fallback) => {
  try { const v = localStorage.getItem(k); return v ? JSON.parse(v) : fallback; } catch { return fallback; }
};
const lsSet = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch {} };
const PREP_ITEMS = [
  ['sheet', 'เตรียมชีทเรียน'],
  ['audio', 'เช็กไมค์ / กล้อง'],
  ['notes', 'จดคำถามที่สงสัย']
];
const LEAVE_REASONS = ['ติดสอบที่โรงเรียน', 'ไม่สบาย / พบแพทย์', 'ติดธุระครอบครัว', 'ติดกิจกรรมโรงเรียน'];
const MAKEUP_SLOTS = ['วันธรรมดาช่วงเย็น', 'เสาร์ช่วงเช้า', 'เสาร์ช่วงบ่าย', 'อาทิตย์ช่วงบ่าย'];

function formatClockSec(sec) {
  const s = Math.max(0, Math.floor(sec));
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  const r = s % 60;
  return h > 0
    ? `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}:${String(r).padStart(2, '0')}`
    : `${String(m).padStart(2, '0')}:${String(r).padStart(2, '0')}`;
}

function copyText(text, label = 'คัดลอกแล้ว') {
  if (navigator.clipboard?.writeText) {
    navigator.clipboard.writeText(text).then(() => notify(label)).catch(() => notify(text));
  } else {
    notify(label);
  }
}

let toastTimer;
function notify(msg, isError = false) {
  const el = $('#student-toast');
  if (!el) return;
  el.textContent = msg;
  el.style.background = isError ? '#9f1d35' : '#132942';
  el.classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => el.classList.remove('show'), 4200);
}

// =========================================================================
// Calendar Export (Google Calendar + RFC 5545 .ics)
// =========================================================================
function toUtcIcsStamp(iso) {
  return new Date(iso).toISOString().replace(/[-:]/g, '').replace(/\.\d{3}Z$/, 'Z');
}

function escapeIcs(text) {
  return String(text ?? '').replace(/\\/g, '\\\\').replace(/\r?\n/g, '\\n').replace(/,/g, '\\,').replace(/;/g, '\\;');
}

function courseNameOf(courseId) {
  return state.data?.courses?.find((c) => c.id === courseId)?.name || 'คอร์สเรียน';
}

function classTypeLabel(s) {
  const base = s.session_type === 'individual' ? 'เรียนเดี่ยว' : s.session_type === 'mixed' ? 'กลุ่ม + เดี่ยว' : 'เรียนกลุ่ม';
  return s.group_label ? `${base} · ${s.group_label}` : base;
}

function googleCalendarUrl(s) {
  const course = courseNameOf(s.course_id);
  const meet = validLink(s.meeting_url);
  const params = new URLSearchParams({
    action: 'TEMPLATE',
    text: `${course}: ${s.topic}`,
    dates: `${toUtcIcsStamp(s.starts_at)}/${toUtcIcsStamp(s.ends_at)}`,
    details: [`AreWarin Tutor`, `คอร์ส: ${course}`, `หัวข้อ: ${s.topic}`, ...(meet ? [`เข้าห้องเรียน: ${meet}`] : [])].join('\n'),
    ...(meet ? { location: meet } : {}),
    ctz: 'Asia/Bangkok'
  });
  return `https://calendar.google.com/calendar/render?${params.toString()}`;
}

function buildIcs(sessionsList) {
  const stamp = toUtcIcsStamp(new Date().toISOString());
  const events = sessionsList.map((s) => {
    const course = courseNameOf(s.course_id);
    const meet = validLink(s.meeting_url);
    return [
      'BEGIN:VEVENT',
      `UID:awt-${s.id}@arewarin-tutor`,
      `DTSTAMP:${stamp}`,
      `DTSTART:${toUtcIcsStamp(s.starts_at)}`,
      `DTEND:${toUtcIcsStamp(s.ends_at)}`,
      `SUMMARY:${escapeIcs(`${course}: ${s.topic}`)}`,
      `DESCRIPTION:${escapeIcs(`AreWarin Tutor\n${course} · ${s.topic}${meet ? '\n' + meet : ''}`)}`,
      ...(meet ? [`LOCATION:${escapeIcs(meet)}`, `URL:${meet}`] : []),
      'BEGIN:VALARM',
      'ACTION:DISPLAY',
      'DESCRIPTION:อีก 1 ชั่วโมงจะเริ่มเรียน AreWarin Tutor',
      'TRIGGER:-PT60M',
      'END:VALARM',
      'BEGIN:VALARM',
      'ACTION:DISPLAY',
      'DESCRIPTION:อีก 15 นาทีจะเริ่มเรียน ห้องเรียนเปิดแล้ว',
      'TRIGGER:-PT15M',
      'END:VALARM',
      'END:VEVENT'
    ].join('\r\n');
  });

  return [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//AreWarin Tutor//Student Schedule//TH',
    'CALSCALE:GREGORIAN',
    'METHOD:PUBLISH',
    'X-WR-CALNAME:AreWarin Tutor Schedule',
    'X-WR-TIMEZONE:Asia/Bangkok',
    ...events,
    'END:VCALENDAR'
  ].join('\r\n');
}

function downloadIcs(list, filename) {
  if (!list.length) return notify('ไม่มีคลาสที่กำหนดไว้สำหรับส่งออก', true);
  const blob = new Blob([buildIcs(list)], { type: 'text/calendar;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
  notify(`ดาวน์โหลดปฏิทินแล้ว (${list.length} คลาส) เปิดไฟล์เพื่อเพิ่มลงมือถือได้เลย`);
}

function countdown(iso) {
  const diff = new Date(iso).getTime() - Date.now();
  if (diff <= 0) return 'ถึงเวลาเรียนแล้ว';
  const m = Math.round(diff / 60000);
  if (m < 60) return `อีก ${m} นาที`;
  const h = Math.floor(m / 60);
  if (h < 24) return `อีก ${h} ชม. ${m % 60} น.`;
  return `อีก ${Math.floor(h / 24)} วัน`;
}

// =========================================================================
// Data Adapters (LINE LIFF & Supabase Email)
// =========================================================================
async function callLineApi(action, body = {}) {
  const resp = await fetch('/api/line', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ action, idToken: state.lineToken, ...body }),
    cache: 'no-store'
  });
  const json = await resp.json().catch(() => ({ error: 'API ไม่ตอบกลับ' }));
  if (!resp.ok) throw new Error(json.error || 'เกิดข้อผิดพลาด');
  return json;
}

async function loadLineData() {
  const r = await callLineApi('dashboard');
  if (!r.linked) {
    state.authKind = 'line';
    claimScreen();
    return false;
  }
  state.authKind = 'line';
  state.data = {
    student: r.student,
    courses: r.courses || [],
    enrollments: r.enrollments || [],
    sessions: [...(r.sessions || [])].sort((a, b) => new Date(a.starts_at) - new Date(b.starts_at)),
    attendance: r.attendance || [],
    leave: r.leave || [],
    invoices: r.invoices || [],
    requests: r.requests || [],
    announcements: r.announcements || [],
    notificationsEnabled: r.notificationsEnabled !== false
  };
  return true;
}

async function loadEmailData() {
  const db = state.db;
  const { data: acc, error: ae } = await db
    .from('awt_student_accounts')
    .select('student_id,organization_id')
    .eq('auth_user_id', state.emailUser.id)
    .maybeSingle();
  if (ae) throw ae;
  if (!acc) {
    state.authKind = 'email';
    claimScreen();
    return false;
  }
  const { data: st, error: se } = await db
    .from('awt_students')
    .select('id,organization_id,student_code,full_name')
    .eq('id', acc.student_id)
    .single();
  if (se) throw se;

  const fetchEq = async (table, col, val) => {
    const { data, error } = await db.from('awt_' + table).select('*').eq(col, val).limit(500);
    if (error) throw error;
    return data || [];
  };
  const fetchIn = async (table, col, ids) => {
    if (!ids.length) return [];
    const { data, error } = await db.from('awt_' + table).select('*').in(col, ids).limit(500);
    if (error) throw error;
    return data || [];
  };

  const enroll = await fetchEq('enrollments', 'student_id', st.id);
  const courseIds = [...new Set(enroll.map((e) => e.course_id))];
  const enIds = enroll.map((e) => e.id);

  const [courses, sessions, tx, attendance, leave, invoices, announcements, requests] = await Promise.all([
    fetchIn('courses', 'id', courseIds),
    fetchIn('class_sessions', 'course_id', courseIds),
    fetchIn('hour_transactions', 'enrollment_id', enIds),
    fetchIn('attendance', 'enrollment_id', enIds),
    fetchEq('leave_requests', 'student_id', st.id),
    fetchEq('invoices', 'student_id', st.id),
    fetchEq('announcements', 'organization_id', st.organization_id),
    fetchEq('course_requests', 'student_id', st.id)
  ]);

  const enrollments = enroll.map((e) => ({
    ...e,
    remaining_hours: round2(
      Number(e.purchased_hours || 0) +
        tx.filter((t) => t.enrollment_id === e.id).reduce((sum, t) => sum + Number(t.delta_hours || 0), 0)
    )
  }));

  state.authKind = 'email';
  state.data = {
    student: st,
    courses,
    enrollments,
    sessions: [...sessions].sort((a, b) => new Date(a.starts_at) - new Date(b.starts_at)),
    attendance,
    leave,
    invoices,
    requests,
    announcements: [...announcements].sort((a, b) => new Date(b.created_at) - new Date(a.created_at)),
    notificationsEnabled: null
  };
  return true;
}

async function reloadActive() {
  app.innerHTML = '<div class="st-loading"><div class="st-splash-card"><div class="st-loader-orb"><div class="st-loader-mark">✦</div></div><span class="st-splash-badge">✦ AREWARIN SUPER-APP 4.0</span><div class="st-splash-title">AreWarin Tutor</div><div class="st-splash-sub">กำลังซิงก์ตารางเรียนและข้อมูลล่าสุด…</div><div class="st-spin"></div></div></div>';
  try {
    const ok = state.authKind === 'line' ? await loadLineData() : await loadEmailData();
    if (ok) render();
  } catch (err) {
    app.innerHTML = `<div class="auth-page"><div class="auth-shell"><div class="auth-body" style="padding-top:24px;margin-top:0"><h2 style="font-family:var(--font-display);margin:0 0 12px">โหลดข้อมูลไม่สำเร็จ</h2><div class="callout error" style="margin-bottom:14px">${safe(err.message)}</div><button class="btn-celestial" id="retryBtn">ลองอีกครั้ง</button><button class="btn-ghost" style="margin-top:8px" id="signoutBtn">ออกจากระบบ</button></div></div></div>`;
    $('#retryBtn').onclick = reloadActive;
    $('#signoutBtn').onclick = logout;
  }
}

async function logout() {
  if (state.authKind === 'email' && state.db) await state.db.auth.signOut();
  else if (state.authKind === 'line' && window.liff && state.liffReady) {
    try { window.liff.logout(); } catch (_) {}
  }
  state.authKind = null;
  state.emailUser = null;
  state.lineToken = '';
  state.data = null;
  authScreen();
}

// =========================================================================
// Mobile-First Auth & Claim Screens
// =========================================================================
function authScreen(msg = '', isError = false) {
  const isLine = state.authMethod === 'line';
  const isSignup = state.emailMode === 'signup';

  app.innerHTML = `
  <div class="auth-page">
    <div class="auth-shell">
      <div class="auth-banner">
        <div class="auth-banner-top">
          <span class="pearl-pill">✦ AreWarin Tutor</span>
          <span class="pearl-pill gold">Student Atelier</span>
        </div>
      </div>

      <div class="auth-body">
        <div class="auth-title-block">
          <div class="serif-tag" style="color:var(--gold-deep);font-size:14px">AreWarin Learning Space</div>
          <h1>สมุดการเรียนของฉัน</h1>
          <div class="muted xs">ตารางเรียน · ชั่วโมงคงเหลือ · แจ้งเตือน LINE</div>
        </div>

        <div class="seg-tabs" role="tablist">
          <button type="button" class="${isLine ? 'active' : ''}" id="pickLine">เข้าด้วย LINE</button>
          <button type="button" class="${!isLine ? 'active' : ''}" id="pickEmail">อีเมล / รหัสผ่าน</button>
        </div>

        ${msg ? `<div class="callout ${isError ? 'error' : ''}" style="margin-bottom:14px">${safe(msg)}</div>` : ''}

        ${
          isLine
            ? `
          <div style="display:grid;gap:10px">
            <button type="button" class="btn-line" id="loginLineBtn">เข้าสู่ระบบด้วย LINE →</button>
            <a class="btn-pearl" href="${safe(friendUrl)}" target="_blank" rel="noopener">เพิ่มเพื่อน LINE OA</a>
          </div>
          <div class="callout gold" style="margin-top:14px">
            <b>เฉพาะนักเรียนที่ลงคอร์สแล้ว:</b> ระบบแจ้งเตือนค่าเรียนและตารางเรียนทาง LINE เปิดใช้งานได้เมื่อลงทะเบียนคอร์สและใช้รหัสเชิญจากครูแล้วเท่านั้น
          </div>`
            : `
          <form id="emailAuthForm">
            <div class="field">
              <label for="email">อีเมล</label>
              <input id="email" name="email" type="email" autocomplete="email" required placeholder="student@example.com" />
            </div>
            <div class="field">
              <label for="pass">รหัสผ่าน</label>
              <div class="input-wrap">
                <input id="pass" name="password" type="password" minlength="8" autocomplete="${isSignup ? 'new-password' : 'current-password'}" required placeholder="กรอกรหัสผ่าน" />
                <button type="button" class="eye-toggle" id="togglePass" aria-label="ดูหรือซ่อนรหัสผ่าน">${ico('eye', 'ico ico-sm')}</button>
              </div>
            </div>
            <button type="submit" class="btn-celestial">${isSignup ? 'สมัครสมาชิกใหม่ →' : 'เข้าสู่ระบบ →'}</button>
          </form>
          <button type="button" class="btn-ghost" id="toggleEmailMode" style="margin-top:10px">
            ${isSignup ? 'มีบัญชีแล้ว? เข้าสู่ระบบ' : 'ยังไม่มีบัญชี? สมัครใช้งาน'}
          </button>`
        }

        <div class="auth-footer-link">
          <span class="muted small">AreWarin Tutor · Student Learning Portal</span>
        </div>
      </div>
    </div>
  </div>`;

  $('#pickLine').onclick = () => { state.authMethod = 'line'; authScreen(); };
  $('#pickEmail').onclick = () => { state.authMethod = 'email'; authScreen(); };

  if (isLine) {
    $('#loginLineBtn').onclick = () => {
      if (window.liff && state.liffReady) window.liff.login();
      else if (liffDirectUrl) location.href = liffDirectUrl;
      else authScreen('เปิดผ่านแอป LINE หรือสลับไปแท็บอีเมลเพื่อเข้าสู่ระบบ', true);
    };
  } else {
    $('#toggleEmailMode').onclick = () => {
      state.emailMode = isSignup ? 'signin' : 'signup';
      authScreen();
    };
    const passEl = $('#pass');
    const toggleBtn = $('#togglePass');
    if (passEl && toggleBtn) {
      toggleBtn.onclick = () => {
        const show = passEl.type === 'password';
        passEl.type = show ? 'text' : 'password';
        toggleBtn.innerHTML = ico(show ? 'eyeOff' : 'eye', 'ico ico-sm');
      };
    }
    $('#emailAuthForm').onsubmit = async (e) => {
      e.preventDefault();
      if (!state.db) return authScreen('ไม่สามารถเชื่อมต่อฐานข้อมูลได้', true);
      const btn = e.target.querySelector('button[type="submit"]');
      btn.disabled = true;
      const v = Object.fromEntries(new FormData(e.target));
      try {
        if (isSignup) {
          const { data, error } = await state.db.auth.signUp({
            email: v.email,
            password: v.password,
            options: { emailRedirectTo: new URL('index.html', location.href).href }
          });
          if (error) throw error;
          if (data.session) {
            state.emailUser = data.session.user;
            state.authKind = 'email';
            await reloadActive();
            return;
          }
          state.emailMode = 'signin';
          authScreen('สมัครแล้ว กรุณายืนยันอีเมลก่อนเข้าสู่ระบบ');
          return;
        }
        const { data, error } = await state.db.auth.signInWithPassword({ email: v.email, password: v.password });
        if (error) throw error;
        state.emailUser = data.user;
        state.authKind = 'email';
        await reloadActive();
      } catch (err) {
        authScreen(err.message || 'เข้าสู่ระบบไม่สำเร็จ', true);
      } finally {
        btn.disabled = false;
      }
    };
  }
}

function claimScreen(msg = '', isError = false) {
  const isLine = state.authKind === 'line';
  app.innerHTML = `
  <div class="auth-page">
    <div class="auth-shell">
      <div class="auth-banner">
        <div class="auth-banner-top">
          <span class="pearl-pill">✦ AreWarin Tutor</span>
          <span class="pearl-pill gold">ยืนยันตัวตน</span>
        </div>
      </div>
      <div class="auth-body">
        <div class="auth-title-block">
          <div class="serif-tag" style="color:var(--gold-deep);font-size:14px">Connect Account</div>
          <h1>ผูกบัญชีนักเรียน</h1>
          <div class="muted xs">กรอกรหัสเชิญจากครูเพื่อเปิดสมุดการเรียน</div>
        </div>
        ${msg ? `<div class="callout ${isError ? 'error' : ''}" style="margin-bottom:14px">${safe(msg)}</div>` : ''}
        <form id="claimForm">
          <div class="field">
            <label for="inviteCode">รหัสเชิญจากครู (AWT-...)</label>
            <input id="inviteCode" name="code" autocomplete="off" placeholder="AWT-XXXXXXXX..." required maxlength="45" />
          </div>
          <button type="submit" class="${isLine ? 'btn-line' : 'btn-celestial'}">ยืนยันและเข้าใช้งาน →</button>
        </form>
        <div style="display:grid;gap:8px;margin-top:10px">
          ${isLine ? `<a class="btn-pearl" href="${safe(friendUrl)}" target="_blank" rel="noopener">เพิ่มเพื่อน LINE OA</a>` : ''}
          <button type="button" class="btn-ghost" id="signoutBtn">ออกจากระบบ</button>
        </div>
      </div>
    </div>
  </div>`;

  $('#signoutBtn').onclick = logout;
  $('#claimForm').onsubmit = async (e) => {
    e.preventDefault();
    const btn = e.target.querySelector('button[type="submit"]');
    btn.disabled = true;
    const code = e.target.elements.code.value.trim();
    try {
      if (isLine) {
        const res = await callLineApi('claim', { code });
        state.linkNotice =
          res.confirmationStatus === 'accepted'
            ? 'ผูกบัญชี LINE สำเร็จ! ระบบส่งการ์ดยืนยันไปที่แชต LINE แล้ว'
            : 'ผูกบัญชี LINE สำเร็จ! อย่าลืมเพิ่มเพื่อน LINE OA เพื่อรับการ์ดแจ้งเตือน';
      } else {
        const { error } = await state.db.rpc('awt_claim_student_invite', { p_code: code });
        if (error) throw error;
      }
      await reloadActive();
    } catch (err) {
      claimScreen(err.message || 'รหัสเชิญไม่ถูกต้องหรือยังไม่ได้ลงทะเบียนคอร์สเรียน', true);
    } finally {
      btn.disabled = false;
    }
  };
}

// =========================================================================
// AreWarin Super-App Views (ArunHub-Style Clean Architecture + Real Supabase)
// =========================================================================
const greetThNow = () => {
  const h = new Date().getHours();
  return h < 12 ? 'สวัสดีตอนเช้า' : h < 16 ? 'สวัสดีตอนบ่าย' : h < 19 ? 'สวัสดีตอนเย็น' : 'สวัสดีตอนค่ำ';
};
const fullDateThNow = () => new Intl.DateTimeFormat('th-TH', { timeZone: 'Asia/Bangkok', weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' }).format(new Date());
const daysUntilDate = (isoDate) => Math.max(0, Math.ceil((new Date(isoDate + 'T09:00:00+07:00').getTime() - Date.now()) / 86400000));

function classCard(s, featured = false) {
  const cancel = s.status === 'cancelled';
  const done = s.status === 'completed';
  const start = new Date(s.starts_at).getTime();
  const end = new Date(s.ends_at).getTime();
  const now = Date.now();
  const meet = validLink(s.meeting_url);
  const canJoin = !cancel && !done && meet && now >= start - 15 * 60000 && now <= end;
  const savedPrep = lsGet('awt_prep_' + s.id, {});
  const doneCount = PREP_ITEMS.filter(([id]) => savedPrep[id]).length;
  const savedQa = lsGet('awt_qa_' + s.id, '');

  return `
  <article class="ticket-card ${featured ? 'featured' : ''}">
    <div class="ticket-top">
      <div class="ticket-head">
        <span class="ticket-eyebrow">${!cancel && !done ? '<span class="live-pulse"></span>' : ''}${featured ? 'NEXT CLASS PASS' : safe(classTypeLabel(s))}</span>
        ${cancel ? pill('ยกเลิก', 'danger') : done ? pill('จบแล้ว', 'grey') : start > now ? pill(countdown(s.starts_at), 'warn') : pill('กำลังเรียน', 'ok')}
      </div>
      <div class="ticket-topic">${safe(s.topic)}</div>
      <div class="ticket-course">${safe(courseNameOf(s.course_id))} · ${safe(classTypeLabel(s))}</div>
    </div>
    <div class="ticket-seam"></div>
    <div class="ticket-bottom">
      <div class="ticket-time-grid">
        <div>
          <div class="ticket-clock">${timeTh(s.starts_at)} – ${timeTh(s.ends_at)} น.</div>
          <div class="ticket-date">${dateTh(s.starts_at)}</div>
        </div>
        ${pill(s.session_type === 'individual' ? 'Private' : 'Group')}
      </div>
      ${cancel && s.cancel_reason ? `<div class="xs" style="color:var(--danger-ink)">เหตุผล: ${safe(s.cancel_reason)}</div>` : ''}
      ${featured && !cancel && !done && start > now ? `<div class="live-countdown"><span class="live-cd-label"><span class="live-pulse"></span> นับถอยหลังก่อนเริ่ม</span><span class="live-cd-digits" data-live-cd="${safe(s.starts_at)}">${formatClockSec((start - now) / 1000)}</span></div>` : ''}
      ${featured && !cancel && !done ? `
        <div class="prep-box"><div class="prep-head"><span>เช็กลิสต์ก่อนเข้าเรียน</span><span>${doneCount}/${PREP_ITEMS.length} พร้อมแล้ว</span></div><div class="prep-chips">${PREP_ITEMS.map(([id, lbl]) => `<button type="button" class="prep-chip ${savedPrep[id] ? 'checked' : ''}" data-prep-sid="${safe(s.id)}" data-prep-key="${id}">${savedPrep[id] ? '✓ ' : ''}${lbl}</button>`).join('')}</div></div>
        <div class="qa-box"><div class="prep-head"><span>คำถามล่วงหน้าถึงครู</span></div>${savedQa ? `<div class="qa-saved">✦ ${safe(savedQa)}</div>` : ''}<div class="qa-row"><input id="preClassQaInput" value="${safe(savedQa)}" placeholder="พิมพ์ข้อที่สงสัยถึงครู…" /><button type="button" class="btn-celestial btn-sm" data-save-qa="${safe(s.id)}">บันทึก</button></div></div>` : ''}
      ${canJoin ? `<a class="btn-celestial" href="${safe(meet)}" target="_blank" rel="noopener noreferrer">เข้าห้องเรียนออนไลน์ ↗</a>` : !cancel && !done ? `<div style="display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap"><span class="xs muted">${!meet ? 'คลาสออนไซต์ที่สถาบัน' : 'ปุ่มเข้าเรียนเปิดก่อนเริ่ม 15 นาที'}</span>${meet ? `<button type="button" class="cal-chip" data-copy-link="${safe(meet)}">คัดลอกลิงก์</button>` : ''}</div>` : ''}
      ${!cancel && !done ? `<div class="ticket-cal-bar"><span class="xs muted">ปฏิทิน</span><div style="display:flex;gap:6px"><a class="cal-chip" href="${safe(googleCalUrl(s))}" target="_blank" rel="noopener noreferrer">+ Google</a><button type="button" class="cal-chip gold" data-ics-one="${safe(s.id)}">⬇ .ics</button></div></div>` : ''}
    </div>
  </article>`;
}

const LEARN_TABS = [
  ['today', 'คลาสวันนี้'],
  ['dailyBio', 'ชีวะรายวัน AI'],
  ['faculty', 'ค้นหาคณะ AI'],
  ['schedule', 'ตารางเรียน'],
  ['videoCourse', 'คอร์สคลิป'],
  ['attendance', 'ประวัติเข้าเรียน'],
  ['radar', 'เรดาร์ & คอร์ส'],
  ['homework', 'การบ้าน'],
  ['mock', 'สนามสอบ'],
  ['mistakes', 'สมุดข้อผิด'],
  ['deck', 'แฟลชการ์ด'],
  ['vault', 'คลังชีท'],
  ['focus', 'โฟกัส']
];

function learnStudioShell(activeId, title, subtitle, kpiText, bodyHtml) {
  return `
  <header class="learn-studio-header">
    <div class="learn-studio-inner">
      <div class="learn-studio-top">
        <button type="button" class="back-btn" data-go="home">‹ หน้าหลัก</button>
        <button type="button" class="back-btn" id="openCoachTop">✦ Serine AI</button>
      </div>
      <div class="learn-studio-heading">
        <div style="min-width:0"><h1>${safe(title)}</h1><p>${safe(subtitle)}</p></div>
        ${kpiText ? `<span class="learn-studio-kpi">${safe(kpiText)}</span>` : ''}
      </div>
      <div class="learn-switcher" role="tablist" aria-label="สลับโหมดการเรียน">
        ${LEARN_TABS.map(([id, lbl]) => `<button type="button" class="learn-tab-pill ${activeId === id ? 'active' : ''}" data-go="${id}">${lbl}</button>`).join('')}
      </div>
    </div>
  </header>
  <div class="hub-sheet">${bodyHtml}</div>`;
}

function enrichNews(list) {
  const readMap = lsGet('awt_news_read', {});
  const savedMap = lsGet('awt_news_saved', {});
  return (list || []).map((a, idx) => {
    const id = String(a.id || ('news-' + idx));
    const txt = `${a.title || ''} ${a.body || ''}`.toLowerCase();
    const isScore = /สอบ|คะแนน|mock|ผล/.test(txt);
    const isSlot = /ลา|ชดเชย|ติว|สล็อต|ตาราง/.test(txt);
    const cat = isScore ? 'score' : isSlot ? 'slot' : 'study';
    const catLabel = idx === 0 ? 'ประกาศล่าสุด · ปักหมุด' : isScore ? 'ผลสอบ & กิจกรรม' : isSlot ? 'ตาราง & ชดเชย' : 'เอกสาร & การเรียน';
    const tone = idx === 0 ? 'gold' : isScore ? 'mint' : isSlot ? 'sky' : 'rose';
    const icon = isScore ? 'award' : isSlot ? 'cal' : 'vault';
    const actionLabel = isScore ? 'ดูสนามสอบ ↗' : isSlot ? 'ไปจองสล็อต ↗' : 'เปิดคลังชีท ↗';
    const actionGo = isScore ? 'mock' : isSlot ? 'leave' : 'vault';
    return {
      id,
      cat,
      catLabel,
      tone,
      icon,
      pinned: idx === 0,
      read: !!readMap[id],
      bookmarked: !!savedMap[id],
      title: a.title || 'ประกาศจากสถาบัน',
      body: a.body || '',
      date: dateTh(a.created_at),
      actionLabel,
      actionGo
    };
  });
}

function subShell(title, subtitle, bodyHtml) {
  return `
  <header class="sub-header">
    <div class="sub-header-inner">
      <button type="button" class="back-btn" data-go="home">‹ หน้าหลัก</button>
      <button type="button" class="back-btn" id="openCoachTop">✦ Serine AI</button>
    </div>
    <div class="sub-header-title"><h1>${safe(title)}</h1><p>${safe(subtitle)}</p></div>
  </header>
  <div class="hub-sheet">${bodyHtml}</div>`;
}

function homeView() {
  const d = state.data;
  const total = round2(d.enrollments.reduce((s, e) => s + Number(e.purchased_hours || 0), 0));
  const remain = round2(d.enrollments.reduce((s, e) => s + Number(e.remaining_hours || 0), 0));
  const next = d.sessions.find((s) => s.status === 'scheduled' && new Date(s.ends_at) > new Date());
  const unpaid = d.invoices.find((i) => i.status === 'unpaid');
  const hasCourse = d.enrollments.length > 0;
  const presentCnt = d.attendance.filter((a) => a.status === 'present').length;
  const rate = d.attendance.length ? Math.round((presentCnt / d.attendance.length) * 100) : 100;
  const hwList = lsGet('awt_hw_list', tools.DEFAULT_HOMEWORK || []);
  const pendingHw = hwList.filter((h) => h.status === 'pending').length;
  const sky = tools.getLivingSkyState ? tools.getLivingSkyState(state.skyMode) : { mood: 'afternoon', icon: '🌤', greeting: greetThNow(), subMessage: 'พร้อมเรียนรู้สิ่งใหม่วันนี้แล้วนะ ✦', starVisible: false, label: 'บ่ายแสงอุ่น' };
  const bioSt = tools.getDailyBioState ? tools.getDailyBioState() : null;
  const bioToday = bioSt?.currentItem || null;
  const savedFacGoal = tools.getSavedFacultyGoal ? tools.getSavedFacultyGoal() : null;
  const memProf = tools.getMemberProfile ? tools.getMemberProfile({ nickname: d.student.full_name, memberNo: `AW-MEM-${d.student.student_code}` }) : { lifetimePoints: 360, lastCheckInDate: '' };
  const tierInfo = tools.computeMembershipTier ? tools.computeMembershipTier(memProf.lifetimePoints) : { current: { name: 'Sky Scholar', multiplier: 1.2 } };
  const rwState = tools.getRewardsState ? tools.getRewardsState() : { points: 240, streakDays: 5 };
  const activeCouponCnt = (tools.getCoupons ? tools.getCoupons() : []).filter((c) => !c.used).length;
  const checkedToday = memProf.lastCheckInDate === new Date().toISOString().slice(0, 10);
  const remainPct = total > 0 ? Math.max(8, Math.min(100, Math.round((remain / total) * 100))) : 0;
  const focusTodayTop = lsGet('awt_focus_' + todayKey, 0);
  const alevelDays = (tools.DEFAULT_EXAMS || [])[0] ? daysUntilDate(tools.DEFAULT_EXAMS[0].date) : 98;
  const checkInBonus = Math.round(15 * (tierInfo.current?.multiplier || 1));
  const skillList = tools.DEFAULT_SKILLS || [];
  const avgSkill = skillList.length ? Math.round(skillList.reduce((s, x) => s + Number(x.score || 0), 0) / skillList.length) : 80;
  const readinessPct = Math.min(99, Math.max(45, Math.round(avgSkill * 0.72 + rate * 0.28)));
  const ringCircum = 276.46;
  const ringOffset = Math.round(ringCircum * (1 - readinessPct / 100));
  const firstName = String(d.student.full_name || 'นักเรียน').replace(/^(คุณ|น้อง|ด\.ญ\.|ด\.ช\.|นาย|นางสาว)\s*/u, '').split(/\s+/)[0] || 'นักเรียน';
  const coursesV2List = tools.getCoursesV2 ? tools.getCoursesV2() : [];
  const videoC = coursesV2List.find((c) => c.type === 'video');
  const unlockedVid = (videoC?.lessons || []).filter((l) => !l.locked).length;
  const totalVid = (videoC?.lessons || []).length;
  const mistakesCnt = (tools.getMistakes ? tools.getMistakes() : []).filter((x) => !x.mastered).length;

  return `
  <header class="scenic-header home-v3 sky-${sky.mood}">
    <div class="sky-aurora-glow" aria-hidden="true"></div>
    ${sky.starVisible ? '<div class="sky-starfield" aria-hidden="true"></div>' : ''}
    <div class="v3-motes" aria-hidden="true">
      <span class="v3-mote m1"></span><span class="v3-mote m2"></span>
      <span class="v3-mote m3"></span><span class="v3-mote m4"></span>
    </div>
    <div class="scenic-inner">
      <div class="scenic-topbar">
        <div class="hub-logo">
          <div class="hub-logo-crest">✦</div>
          <div class="hub-logo-title">AreWarin</div>
        </div>
        <div class="scenic-actions">
          <button type="button" class="v3-sky-orb-btn" id="cycleSkyMoodBtn" title="แตะเพื่อเปลี่ยนโทนท้องฟ้า">${sky.icon} ${safe(sky.label)}</button>
          <button type="button" class="scenic-icon-circle" id="refreshBtn" title="อัปเดตข้อมูล">${ico('refresh', 'ico ico-sm')}</button>
          <button type="button" class="scenic-avatar" data-go="profile" title="บัตรนักเรียนของฉัน" aria-label="บัตรนักเรียน"></button>
        </div>
      </div>

      <div class="v3-hero-editorial">
        <div class="v3-hero-kicker">✦ ${safe(sky.greeting)} · ${fullDateThNow()}</div>
        <h1 class="v3-hero-title">สวัสดี, ${safe(firstName)}</h1>
        <div class="v3-hero-whisper">${safe(sky.subMessage)}</div>
      </div>

      <div class="v3-class-capsule" data-go="today" role="button" tabindex="0">
        <span class="v3-cap-dot" aria-hidden="true"></span>
        <div style="flex:1;min-width:0">
          <div class="v3-cap-title">${next ? safe(next.topic) : 'ยังไม่มีคลาสในอนาคต'}</div>
          <div class="v3-cap-sub">${next ? `คลาสถัดไป · ${timeTh(next.starts_at)} น. · ` : ''}เข้าเรียน ${rate}% · ${d.enrollments.length} คอร์ส</div>
        </div>
        ${next ? `<span class="v3-cap-cd" data-live-cd="${safe(next.starts_at)}">${timeTh(next.starts_at)}</span>` : '<span class="v3-cap-cd">ตาราง ›</span>'}
      </div>
    </div>
  </header>

  <main class="hub-sheet">
    ${state.linkNotice ? `<div class="callout">${safe(state.linkNotice)}</div>` : ''}
    ${!hasCourse ? `<div class="callout gold"><b>ยังไม่มีคอร์สที่ลงทะเบียน</b> — ระบบแจ้งเตือน LINE และค่าเรียนจะเปิดอัตโนมัติเมื่อลงคอร์สเรียนแล้ว <div style="margin-top:8px"><a class="btn-pearl btn-sm" href="${safe(enrollLink)}" target="_blank" rel="noopener">ไปหน้าสมัครเรียน / ลงคอร์ส ↗</a></div></div>` : ''}

    <section class="v3-mastery-vault" id="holoStudentPass">
      <div class="pass-holo-foil" aria-hidden="true"></div>
      <div class="v3-vault-grid">
        <div class="v3-ring-box" data-go="radar" role="button" tabindex="0" title="แตะเพื่อดูเรดาร์วิเคราะห์คะแนน AI">
          <div class="v3-ring-orbit" aria-hidden="true"></div>
          <svg class="v3-ring-svg" viewBox="0 0 110 110" aria-hidden="true">
            <defs>
              <linearGradient id="v3GoldGrad" x1="0%" y1="0%" x2="100%" y2="100%">
                <stop offset="0%" stop-color="#fff4cc"/>
                <stop offset="52%" stop-color="#f5ce74"/>
                <stop offset="100%" stop-color="#6ee7f8"/>
              </linearGradient>
            </defs>
            <circle cx="55" cy="55" r="44" fill="none" stroke="rgba(255,255,255,0.16)" stroke-width="8"/>
            <circle cx="55" cy="55" r="44" fill="none" stroke="url(#v3GoldGrad)" stroke-width="8" stroke-linecap="round" stroke-dasharray="${ringCircum}" stroke-dashoffset="${ringOffset}"/>
          </svg>
          <div class="v3-ring-center">
            <span class="v3-ring-pct">${readinessPct}%</span>
            <span class="v3-ring-lbl">พร้อมสอบ</span>
          </div>
        </div>

        <div class="v3-vault-stats">
          <div class="v3-tier-row">
            <button type="button" class="pass-tier-pill" data-go="membership">✦ ${safe(tierInfo.current.name.toUpperCase())} · ${tierInfo.current.multiplier}x</button>
            <span style="font-size:10.5px;font-weight:700;color:rgba(235,245,255,0.85)">${safe(d.student.student_code)}</span>
          </div>
          <div class="v3-hours-hero">
            <div class="v3-hours-num">${num(remain)} <span>/ ${num(total)} ชม.</span></div>
            <span style="font-size:11px;font-weight:700;color:#fce9b8">★ ${rwState.points}</span>
          </div>
          <div class="pass-hours-bar" title="ชั่วโมงเรียนคงเหลือ ${remainPct}%"><div style="width:${remainPct}%"></div></div>
          <div class="v3-vault-meta-pills">
            <span class="v3-mini-pill">🔥 ${rwState.streakDays} วันติด</span>
            <span class="v3-mini-pill">${savedFacGoal ? `${safe(savedFacGoal.icon)} ${safe(savedFacGoal.short)}` : '🎯 A-Level'} · ${alevelDays} วัน</span>
          </div>
        </div>
      </div>

      <div class="v3-vault-dock">
        <button type="button" class="v3-dock-btn gold-cta" id="openPassQrBtn">${ico('qr', 'ico ico-sm')} QR บัตร</button>
        <button type="button" class="v3-dock-btn ${checkedToday ? 'mint-done' : ''}" id="homeQuickCheckInBtn">${checkedToday ? '✓ เช็กอินแล้ว' : `✦ เช็กอิน +${checkInBonus}★`}</button>
        <button type="button" class="v3-dock-btn" data-go="wallet">${unpaid ? `฿${num(unpaid.amount)} ›` : '✓ ครบแล้ว'}</button>
      </div>
    </section>

    <section class="v3-serine-stage">
      <div class="v3-serine-inner">
        <div class="ai-concierge-top" id="openAiBannerBtn" role="button" tabindex="0">
          <div class="v3-ai-orb-wrap"><div class="ai-avatar"></div></div>
          <div style="flex:1;min-width:0">
            <div style="display:flex;align-items:center;gap:6px">
              <span class="ai-banner-title" style="font-size:15.5px">Serine AI Studio</span>
              <span class="pulse-cat-chip mint" style="padding:1px 7px;font-size:9.5px">● พร้อมติว</span>
            </div>
            <div class="ai-banner-sub">ถามโจทย์ ถ่ายรูปให้เฉลย หรือสร้างแผนสอบ 7 วันทันที</div>
          </div>
          <span style="font-size:20px;color:var(--sky)">›</span>
        </div>
        <div class="v3-prompt-rail">
          <button type="button" class="v3-prompt-chip" data-ai-home-prompt="วิเคราะห์จุดอ่อน & แผน 7 วัน">✦ วิเคราะห์จุดอ่อน</button>
          <button type="button" class="v3-prompt-chip" data-ai-home-prompt="สุ่มโจทย์ลับสมองให้หน่อย">⚡ สุ่มโจทย์ 1 ข้อ</button>
          <button type="button" class="v3-prompt-chip" data-ai-home-prompt="ชั่วโมงพอถึงวันสอบไหม?">⏱ คำนวณชั่วโมงสอบ</button>
          <button type="button" class="v3-prompt-chip" data-ai-home-prompt="สรุปพันธุศาสตร์ DNA ก่อนเข้าเรียน">🧬 สรุป DNA 1 นาที</button>
        </div>
      </div>
    </section>

    <section class="v3-bento-stage" aria-label="ไฮไลต์การเรียนรู้วันนี้">
      <button type="button" class="v3-bio-cover" data-go="dailyBio">
        <div style="display:grid;gap:8px">
          <span class="v3-bio-issue">🧬 BIO DAILY · ${safe(bioToday ? bioToday.chapter : 'ชีววิทยา')}</span>
          <div class="v3-bio-headline">${safe(bioToday ? bioToday.title : 'ชีววิทยารายวันโดย AI พร้อมมินิควิซ')}</div>
          <div class="v3-bio-word">✦ ศัพท์วันนี้: ${safe(bioToday?.bioWord?.term || 'Homeostasis')}</div>
        </div>
        <div class="v3-bio-cta">
          <span>อ่าน 1 น. + ควิซ (+15★)</span>
          <span>›</span>
        </div>
      </button>

      <div class="v3-bento-stack">
        <button type="button" class="v3-jewel-card v3-jewel-gold" data-go="faculty">
          <span class="v3-jewel-kicker">🎯 ค้นหาคณะ AI</span>
          <div class="v3-jewel-val">${savedFacGoal ? `${safe(savedFacGoal.icon)} ${safe(savedFacGoal.short)}` : 'เช็กคณะที่ใช่'}</div>
          <span class="v3-jewel-sub">A-Level อีก ${alevelDays} วัน ›</span>
        </button>
        <button type="button" class="v3-jewel-card v3-jewel-sky" data-go="focus">
          <span class="v3-jewel-kicker">⏱ โฟกัสวันนี้</span>
          <div class="v3-jewel-val">${focusTodayTop} นาที</div>
          <span class="v3-jewel-sub">เริ่มจับเวลา ▶</span>
        </button>
      </div>
    </section>

    <section style="display:grid;gap:9px" aria-label="ทางลัดห้องเรียนเด่น">
      <div class="v3-carousel-head">
        <span class="v3-carousel-title"><span class="cat-dot"></span> Spotlight ห้องเรียน</span>
        <span class="xs muted">เลื่อนซ้าย-ขวา ›</span>
      </div>
      <div class="v3-carousel">
        <button type="button" class="v3-poster p-exam" data-go="mock">
          <div class="v3-poster-top"><span class="v3-poster-ico">🎯</span><span class="v3-poster-badge">2.0</span></div>
          <div><div class="v3-poster-title">สนามสอบจับเวลา</div><div class="v3-poster-sub">แยกบท · พ.ศ. · A-Level</div></div>
        </button>
        <button type="button" class="v3-poster p-video" data-go="videoCourse">
          <div class="v3-poster-top"><span class="v3-poster-ico">🎬</span><span class="v3-poster-badge">${unlockedVid}/${totalVid} ตอน</span></div>
          <div><div class="v3-poster-title">คอร์สคลิป HD</div><div class="v3-poster-sub">ดูทบทวน + ชีทประกอบ</div></div>
        </button>
        <button type="button" class="v3-poster p-mistake" data-go="mistakes">
          <div class="v3-poster-top"><span class="v3-poster-ico">📕</span><span class="v3-poster-badge">${mistakesCnt} ข้อ</span></div>
          <div><div class="v3-poster-title">สมุดข้อผิด</div><div class="v3-poster-sub">เก็บจุดพลาดให้แม่น</div></div>
        </button>
        <button type="button" class="v3-poster p-vip" data-go="membership">
          <div class="v3-poster-top"><span class="v3-poster-ico">👑</span><span class="v3-poster-badge">${activeCouponCnt} คูปอง</span></div>
          <div><div class="v3-poster-title">สมาชิก VIP</div><div class="v3-poster-sub">ใบเสร็จ · ชีทพิเศษ</div></div>
        </button>
        <button type="button" class="v3-poster p-vault" data-go="vault">
          <div class="v3-poster-top"><span class="v3-poster-ico">📄</span><span class="v3-poster-badge">${pendingHw} การบ้าน</span></div>
          <div><div class="v3-poster-title">คลังชีท &amp; การบ้าน</div><div class="v3-poster-sub">ดาวน์โหลด PDF ทันที</div></div>
        </button>
      </div>
    </section>

    ${(() => {
      const newsItems = enrichNews(d.announcements);
      const unreadCnt = newsItems.filter((n) => !n.read).length;
      const featured = newsItems[0];
      const rest = newsItems.slice(1, 3);
      return `
      <section class="pulse-card">
        <div class="pulse-head">
          <div class="pulse-title-group">
            <span class="pulse-title">วันนี้ที่ AreWarin</span>
            <span class="pulse-unread-pill">${newsItems.length === 0 ? 'อัปเดตล่าสุด' : unreadCnt > 0 ? `<span class="live-pulse" style="width:6px;height:6px;background:var(--sky);box-shadow:none"></span> ${unreadCnt} อัปเดตใหม่` : '✓ อ่านครบแล้ว'}</span>
          </div>
          <button type="button" class="cal-chip" style="padding:4px 11px" data-go="announcements">ทั้งหมด ›</button>
        </div>

        ${featured ? `
        <div class="pulse-featured" role="button" tabindex="0" data-open-news="${safe(featured.id)}">
          <div class="pulse-feat-top">
            <span class="pulse-cat-chip ${featured.tone}">✦ ${safe(featured.catLabel)}</span>
            <span class="pulse-time">${!featured.read ? '<span class="pulse-unread-dot"></span>' : ''}${safe(featured.date)}</span>
          </div>
          <div class="pulse-feat-title">${safe(featured.title)}</div>
          <div class="pulse-feat-desc">${safe(featured.body)}</div>
          <div class="pulse-feat-foot">
            <span class="xs muted">${featured.read ? '✓ อ่านแล้ว' : 'แตะเพื่ออ่านรายละเอียด'}</span>
            <button type="button" class="pulse-action-tag" data-news-jump="${featured.actionGo}" data-news-mark="${safe(featured.id)}">${featured.actionLabel}</button>
          </div>
        </div>` : '<div class="xs muted" style="padding:4px 2px">ยังไม่มีประกาศใหม่จากครูผู้สอน</div>'}

        ${rest.length ? `
        <div class="pulse-list">
          ${rest.map((n) => `
            <button type="button" class="pulse-item ${n.read ? 'is-read' : ''}" data-open-news="${safe(n.id)}">
              <span class="pulse-ico ${n.tone}">${ico(n.icon, 'ico ico-sm')}</span>
              <div class="pulse-item-body">
                <div class="pulse-item-meta">
                  <span style="color:var(--sky-deep)">${safe(n.catLabel)}</span>
                  <span>·</span>
                  <span>${safe(n.date)}</span>
                  ${!n.read ? '<span class="pulse-unread-dot"></span>' : ''}
                </div>
                <div class="pulse-item-title">${safe(n.title)}</div>
                <div class="pulse-item-sub">${safe(n.body)}</div>
              </div>
              <span style="font-size:16px;color:var(--muted);flex:0 0 auto">›</span>
            </button>`).join('')}
        </div>` : ''}
      </section>`;
    })()}

    ${(() => {
      const skills = tools.DEFAULT_SKILLS || [];
      const weakest = [...skills].sort((a, b) => a.score - b.score)[0] || { label: 'ภูมิคุ้มกัน', score: 68 };
      const mainEn = d.enrollments[0];
      const usedPct = mainEn ? Math.max(0, Math.min(100, Math.round(((Number(mainEn.purchased_hours || 0) - Number(mainEn.remaining_hours || 0)) / Math.max(0.01, Number(mainEn.purchased_hours || 0))) * 100))) : 0;
      const upCnt = d.sessions.filter((s) => s.status === 'scheduled' && new Date(s.ends_at) > new Date()).length;
      const scoreHist = lsGet('awt_score_hist', tools.DEFAULT_SCORE_HISTORY || []);
      const lastMock = (scoreHist[scoreHist.length - 1] || { score: 90 }).score;
      const deckTotal = (tools.DEFAULT_FLASHCARDS || []).length;
      const knownCnt = Object.values(lsGet('awt_deck_known', {})).filter(Boolean).length;
      const vaultTotal = (tools.DEFAULT_VAULT || []).length;
      const focusToday = lsGet('awt_focus_' + todayKey, 0);
      return `
      <section class="cat-section">
        <div class="learn-head-row">
          <div class="cat-head" style="padding:0"><span class="cat-dot"></span><span>การเรียนของฉัน</span></div>
          <button type="button" class="learn-streak-pill" style="cursor:pointer" data-go="rewards">★ ${tools.getRewardsState ? tools.getRewardsState().points : 240} แต้ม · 🔥 ${tools.getRewardsState ? tools.getRewardsState().streakDays : 5} วัน ›</button>
        </div>

        <div class="learn-bento-hero">
          <button type="button" class="learn-spot sapphire" data-go="today">
            <div class="spot-top">
              <span class="spot-tag"><span class="live-pulse"></span> คลาสถัดไป</span>
              <span style="font-size:11px;font-weight:700;color:#fce9b8">${next ? timeTh(next.starts_at) + ' น.' : 'พร้อมเรียน'}</span>
            </div>
            <div>
              <div class="spot-title">${next ? safe(next.topic) : 'ยังไม่มีคลาสใหม่'}</div>
              <div class="spot-sub">${mainEn ? `${safe(courseNameOf(mainEn.course_id))} · คืบหน้า ${usedPct}%` : 'รอจัดตารางคลาสเรียน'}</div>
              <div class="spot-mini-bar"><div style="width:${usedPct}%"></div></div>
            </div>
            <div class="spot-foot"><span>เตรียมตัวเข้าเรียน</span><span>›</span></div>
          </button>

          <button type="button" class="learn-spot champagne" data-go="radar">
            <div class="spot-top">
              <span class="spot-tag">✦ เรดาร์จุดอ่อน</span>
              <span style="font-family:var(--font-display);font-size:13px;font-weight:700;color:var(--gold-deep)">${weakest.score}%</span>
            </div>
            <div>
              <div class="spot-title">เสริมบท${safe(weakest.label)}</div>
              <div class="spot-sub">อีก ${Math.max(1, skills.length - 1)} บทอยู่ในเกณฑ์ดีแล้ว</div>
              <div class="spot-mini-bar"><div style="width:${weakest.score}%"></div></div>
            </div>
            <div class="spot-foot"><span>วิเคราะห์ &amp; คอร์ส</span><span>›</span></div>
          </button>
        </div>

        <div class="learn-bento-grid">
          <button type="button" class="learn-tile" data-go="schedule">
            <span class="lt-ico sky">${ico('cal')}</span>
            <div class="lt-text"><div class="lt-title">ตารางเรียน</div><div class="lt-sub sky">${upCnt} คลาสกำลังมา</div></div>
          </button>
          <button type="button" class="learn-tile" data-go="homework">
            <span class="lt-ico gold">${ico('hw')}${pendingHw ? `<span class="lt-badge">${pendingHw}</span>` : ''}</span>
            <div class="lt-text"><div class="lt-title">การบ้าน &amp; ตรวจ</div><div class="lt-sub ${pendingHw ? 'accent' : ''}">${pendingHw ? `รอส่ง ${pendingHw} ชิ้น` : 'ส่งครบทั้งหมดแล้ว'}</div></div>
          </button>
          <button type="button" class="learn-tile" data-go="mock">
            <span class="lt-ico sapphire">${ico('exam')}</span>
            <div class="lt-text"><div class="lt-title">สนามสอบ Mock</div><div class="lt-sub sky">ล่าสุด ${lastMock}%</div></div>
          </button>
          <button type="button" class="learn-tile" data-go="deck">
            <span class="lt-ico cerulean">${ico('cards')}</span>
            <div class="lt-text"><div class="lt-title">แฟลชการ์ด 3D</div><div class="lt-sub">จำได้ ${knownCnt}/${deckTotal} ใบ</div></div>
          </button>
          <button type="button" class="learn-tile" data-go="vault">
            <span class="lt-ico amber">${ico('vault')}</span>
            <div class="lt-text"><div class="lt-title">คลังชีทเรียน</div><div class="lt-sub">PDF &amp; คลิป ${vaultTotal}</div></div>
          </button>
          <button type="button" class="learn-tile" data-go="focus">
            <span class="lt-ico mint">${ico('clock')}</span>
            <div class="lt-text"><div class="lt-title">โหมดโฟกัส</div><div class="lt-sub">วันนี้ ${focusToday} นาที</div></div>
          </button>
          <button type="button" class="learn-tile" data-go="faculty">
            <span class="lt-ico gold">${ico('sparkle')}</span>
            <div class="lt-text"><div class="lt-title">ค้นหาคณะที่ใช่ AI</div><div class="lt-sub accent">${safe(savedFacGoal ? savedFacGoal.short : 'คัดกรองด้วย AI')}</div></div>
          </button>
          <button type="button" class="learn-tile" data-go="dailyBio">
            <span class="lt-ico mint">${ico('book')}</span>
            <div class="lt-text"><div class="lt-title">ชีววิทยารายวัน AI</div><div class="lt-sub sky">อ่าน 1 น. + ควิซ</div></div>
          </button>
        </div>
      </section>`;
    })()}

    <section class="cat-section">
      <div class="cat-head"><span class="cat-dot"></span><span>การเงินและเอกสาร</span></div>
      <div class="squircle-grid">
        <button type="button" class="squircle-item" data-go="wallet"><span class="squircle-ico ${unpaid ? 'gold' : ''}">${ico('wallet')}${unpaid ? '<span class="circle-badge">1</span>' : ''}</span><span class="squircle-lbl">ชำระเงิน QR</span></button>
        <button type="button" class="squircle-item" data-go="receipts"><span class="squircle-ico">${ico('news')}</span><span class="squircle-lbl">ใบเสร็จรับเงิน</span></button>
        <button type="button" class="squircle-item" id="quickReportBtn"><span class="squircle-ico">${ico('report')}</span><span class="squircle-lbl">ใบสรุปผู้ปกครอง</span></button>
        <button type="button" class="squircle-item" data-go="leave"><span class="squircle-ico">${ico('leave')}</span><span class="squircle-lbl">แจ้งลา/ชดเชย</span></button>
      </div>
    </section>

    <section class="cat-section">
      <div class="cat-head"><span class="cat-dot"></span><span>สมาชิกและสิทธิพิเศษ</span></div>
      <div class="squircle-grid">
        <button type="button" class="squircle-item" data-go="membership"><span class="squircle-ico gold">${ico('idcard')}</span><span class="squircle-lbl">ระบบสมาชิก</span></button>
        <button type="button" class="squircle-item" data-go="rewards"><span class="squircle-ico">${ico('award')}</span><span class="squircle-lbl">แต้มดาว/คูปอง</span></button>
        <button type="button" class="squircle-item" data-go="mistakes"><span class="squircle-ico">${ico('exam')}</span><span class="squircle-lbl">สมุดข้อผิด</span></button>
        <button type="button" class="squircle-item" data-go="attendance"><span class="squircle-ico">${ico('clock')}</span><span class="squircle-lbl">ประวัติเข้าเรียน</span></button>
      </div>
    </section>

    <div class="hub-footer-brand" id="footerBrandTap">AreWarin Tutor · Smart Learning Hub</div>
  </main>`;
}

function scheduleView() {
  const y = state.calYear, m = state.calMonth;
  const monthTitle = new Intl.DateTimeFormat('th-TH', { timeZone: 'UTC', month: 'long', year: 'numeric' }).format(new Date(Date.UTC(y, m, 15)));
  const firstDow = new Date(Date.UTC(y, m, 1)).getUTCDay();
  const daysIn = new Date(Date.UTC(y, m + 1, 0)).getUTCDate();
  const prevDays = new Date(Date.UTC(y, m, 0)).getUTCDate();
  const byDay = new Map();
  const allSessions = state.data.sessions || [];
  for (const s of allSessions) { const k = bkkDateKey(s.starts_at); if (!byDay.has(k)) byDay.set(k, []); byDay.get(k).push(s); }
  const cells = [];
  for (let i = firstDow - 1; i >= 0; i--) { const dt = new Date(Date.UTC(y, m - 1, prevDays - i)); cells.push({ day: dt.getUTCDate(), key: `${dt.getUTCFullYear()}-${String(dt.getUTCMonth() + 1).padStart(2, '0')}-${String(dt.getUTCDate()).padStart(2, '0')}`, out: true }); }
  for (let d = 1; d <= daysIn; d++) cells.push({ day: d, key: `${y}-${String(m + 1).padStart(2, '0')}-${String(d).padStart(2, '0')}`, out: false });
  while (cells.length % 7 !== 0) { const dt = new Date(Date.UTC(y, m + 1, cells.length - (firstDow + daysIn) + 1)); cells.push({ day: dt.getUTCDate(), key: `${dt.getUTCFullYear()}-${String(dt.getUTCMonth() + 1).padStart(2, '0')}-${String(dt.getUTCDate()).padStart(2, '0')}`, out: true }); }

  const anchorStr = state.selectedDate || todayKey;
  const [ay, am, ad] = anchorStr.split('-').map(Number);
  const anchorUtc = new Date(Date.UTC(ay, am - 1, ad));
  const sunUtc = new Date(Date.UTC(ay, am - 1, ad - anchorUtc.getUTCDay()));
  const thDows = ['อา', 'จ', 'อ', 'พ', 'พฤ', 'ศ', 'ส'];
  const weekDays = Array.from({ length: 7 }, (_, i) => {
    const dt = new Date(Date.UTC(sunUtc.getUTCFullYear(), sunUtc.getUTCMonth(), sunUtc.getUTCDate() + i));
    const k = `${dt.getUTCFullYear()}-${String(dt.getUTCMonth() + 1).padStart(2, '0')}-${String(dt.getUTCDate()).padStart(2, '0')}`;
    return { dow: thDows[i], day: dt.getUTCDate(), key: k, items: byDay.get(k) || [] };
  });

  const monthPrefix = `${y}-${String(m + 1).padStart(2, '0')}-`;
  const monthScheduled = allSessions.filter((s) => s.status === 'scheduled' && bkkDateKey(s.starts_at).startsWith(monthPrefix));
  const next = allSessions.find((s) => s.status === 'scheduled' && new Date(s.ends_at) > new Date());
  const upCnt = allSessions.filter((s) => s.status === 'scheduled').length;
  const doneCnt = allSessions.filter((s) => s.status === 'completed').length;
  const totalHrs = round2(allSessions.reduce((sum, s) => sum + Math.max(0.5, (new Date(s.ends_at) - new Date(s.starts_at)) / 3600000), 0));
  const baseList = state.selectedDate ? (byDay.get(state.selectedDate) || []) : allSessions.filter((s) => bkkDateKey(s.starts_at).startsWith(monthPrefix));
  const listToShow = baseList.filter((s) => {
    if (state.schedFilter === 'upcoming') return s.status === 'scheduled';
    if (state.schedFilter === 'done') return s.status === 'completed';
    return true;
  });
  const viewMode = state.schedViewMode || 'week';

  return learnStudioShell('schedule', 'ตารางเรียนของฉัน', 'ปฏิทินสัปดาห์/เดือน · ไทม์ไลน์คลาสสด พร้อมซิงก์ปฏิทินใน 1 แตะ', `รอเรียน ${upCnt} คลาส`, `
    <section class="sched-hero-banner">
      ${next ? `
      <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;position:relative;z-index:2;flex-wrap:wrap">
        <span class="pass-tier-pill" style="cursor:default"><span class="live-pulse" style="width:6px;height:6px;background:#fce9b8;box-shadow:none"></span> คลาสถัดไปของคุณ</span>
        <span class="horizon-cd-chip" data-live-cd="${safe(next.starts_at)}">${timeTh(next.starts_at)}</span>
      </div>
      <div style="position:relative;z-index:2">
        <div style="font-family:var(--font-display);font-size:18.5px;font-weight:700;line-height:1.26">${safe(next.topic)}</div>
        <div style="font-size:12px;color:rgba(235,245,255,0.9);margin-top:3px">${safe(courseNameOf(next.course_id))} · ${dateTh(next.starts_at)} · ${timeTh(next.starts_at)}–${timeTh(next.ends_at)} น.</div>
      </div>
      <div style="display:flex;gap:8px;position:relative;z-index:2;flex-wrap:wrap">
        ${validLink(next.meeting_url) ? `<a class="btn-gold-qr" style="flex:1;justify-content:center;padding:9px 14px" href="${safe(validLink(next.meeting_url))}" target="_blank" rel="noopener noreferrer">เข้าห้องเรียน ↗</a>` : ''}
        <button type="button" class="btn-pass-outline" style="padding:8px 13px;font-size:12px" data-go="today">เช็กลิสต์ก่อนเรียน ›</button>
      </div>` : ''}
      <div class="sched-kpi-row">
        <div class="sched-kpi-pill"><div class="sched-kpi-v">${upCnt}</div><div class="sched-kpi-l">รอเรียน</div></div>
        <div class="sched-kpi-pill"><div class="sched-kpi-v">${doneCnt}</div><div class="sched-kpi-l">เรียนจบแล้ว</div></div>
        <div class="sched-kpi-pill"><div class="sched-kpi-v">${num(totalHrs)} ชม.</div><div class="sched-kpi-l">รวมในตาราง</div></div>
      </div>
    </section>

    <section class="sched-cal-card">
      <div class="sched-cal-top">
        <div>
          <div class="cal-month" style="font-size:16.5px">${safe(monthTitle)}</div>
          <div class="xs muted">${viewMode === 'week' ? 'แตะวันเพื่อดูคลาส หรือสลับดูทั้งเดือน' : 'แตะวันที่ในปฏิทินเพื่อกรองคลาส'}</div>
        </div>
        <div class="sched-view-seg" role="tablist" aria-label="สลับมุมมองปฏิทิน">
          <button type="button" class="sched-view-btn ${viewMode === 'week' ? 'active' : ''}" data-sched-view="week">สัปดาห์</button>
          <button type="button" class="sched-view-btn ${viewMode === 'month' ? 'active' : ''}" data-sched-view="month">เดือน</button>
        </div>
      </div>
      ${viewMode === 'week' ? `
      <div class="week-ribbon">
        ${weekDays.map((wd) => `<button type="button" class="week-pill ${wd.key === todayKey ? 'today' : ''} ${wd.key === state.selectedDate ? 'selected' : ''}" data-cal-day="${wd.key}"><span class="week-pill-dow">${wd.dow}</span><span class="week-pill-num">${wd.day}</span><span class="cal-dots">${wd.items.slice(0, 3).map((s) => `<span class="cal-dot ${s.status === 'completed' ? 'done' : s.status === 'cancelled' ? 'cancel' : ''}"></span>`).join('') || '<span style="height:5px;display:block"></span>'}</span></button>`).join('')}
      </div>` : `
      <div>
        <div style="display:flex;justify-content:flex-end;gap:5px;margin-bottom:9px">
          <button type="button" class="cal-btn" data-cal-nav="-1">‹</button>
          <button type="button" class="cal-btn" data-cal-today="1">วันนี้</button>
          <button type="button" class="cal-btn" data-cal-nav="1">›</button>
        </div>
        <div class="cal-week"><span>อา</span><span>จ</span><span>อ</span><span>พ</span><span>พฤ</span><span>ศ</span><span>ส</span></div>
        <div class="cal-days">${cells.map((c) => { const items = byDay.get(c.key) || []; return `<button type="button" class="cal-day ${c.out ? 'out' : ''} ${c.key === todayKey ? 'today' : ''} ${c.key === state.selectedDate ? 'selected' : ''}" data-cal-day="${c.key}"><span>${c.day}</span>${items.length ? `<span class="cal-dots">${items.slice(0, 3).map((s) => `<span class="cal-dot ${s.status === 'completed' ? 'done' : s.status === 'cancelled' ? 'cancel' : ''}"></span>`).join('')}</span>` : ''}</button>`; }).join('')}</div>
      </div>`}
      <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap">
        <div style="display:flex;gap:10px;align-items:center" class="xs muted"><span style="display:inline-flex;align-items:center;gap:4px"><span class="cal-dot"></span>ตามกำหนด</span><span style="display:inline-flex;align-items:center;gap:4px"><span class="cal-dot done"></span>จบแล้ว</span></div>
        <div style="display:flex;gap:6px;flex-wrap:wrap"><button type="button" class="cal-chip" data-go="leave">แจ้งลา/ชดเชย</button><button type="button" class="cal-chip gold" data-ics-month="1">${ico('download', 'ico ico-sm')} โหลด .ics (${monthScheduled.length})</button></div>
      </div>
    </section>

    <section style="display:grid;gap:11px">
      <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap">
        <div class="sched-filter-row">
          <button type="button" class="vault-chip ${state.schedFilter === 'all' ? 'active' : ''}" data-sched-flt="all">ทั้งหมด (${baseList.length})</button>
          <button type="button" class="vault-chip ${state.schedFilter === 'upcoming' ? 'active' : ''}" data-sched-flt="upcoming">รอเรียน</button>
          <button type="button" class="vault-chip ${state.schedFilter === 'done' ? 'active' : ''}" data-sched-flt="done">จบแล้ว</button>
        </div>
        ${state.selectedDate ? '<button type="button" class="cal-chip gold" data-cal-clear="1">ดูทุกวัน</button>' : ''}
      </div>
      <div class="sched-timeline">
        ${listToShow.map((s) => {
          const isDone = s.status === 'completed', isCancel = s.status === 'cancelled';
          const isNext = next && s.id === next.id;
          const durHr = round2(Math.max(0.5, (new Date(s.ends_at) - new Date(s.starts_at)) / 3600000));
          const meet = validLink(s.meeting_url);
          return `
          <div class="sched-tl-item">
            <div class="sched-tl-time"><span class="sched-tl-start">${timeTh(s.starts_at)}</span><span class="sched-tl-end">${timeTh(s.ends_at)}</span><span class="sched-tl-dur">${num(durHr)} ชม.</span></div>
            <div class="sched-tl-rail"><span class="sched-tl-node ${isNext ? 'next' : isDone ? 'done' : ''}"></span><span class="sched-tl-line"></span></div>
            <article class="sched-event-card ${isNext ? 'is-next' : isDone ? 'is-done' : ''}">
              <div style="display:flex;justify-content:space-between;align-items:center;gap:6px;flex-wrap:wrap"><span class="pulse-cat-chip ${isNext ? 'gold' : isDone ? 'mint' : 'sky'}">${isNext ? '✦ คลาสถัดไป' : isDone ? '✓ เรียนจบแล้ว' : isCancel ? 'ยกเลิก' : 'ตามกำหนด'}</span><span class="xs muted" style="font-weight:700">${dateTh(s.starts_at)}</span></div>
              <div><div class="sched-event-title">${safe(s.topic)}</div><div class="xs muted" style="margin-top:2px">${safe(courseNameOf(s.course_id))} · ${s.session_type === 'individual' ? 'Private' : 'Group'}</div></div>
              <div class="sched-event-actions">
                ${!isDone && !isCancel && meet ? `<a class="cal-chip gold" href="${safe(meet)}" target="_blank" rel="noopener noreferrer">เข้าห้อง ↗</a>` : ''}
                ${!isDone && !isCancel ? `<button type="button" class="cal-chip" data-go="today">เตรียมตัว</button><a class="cal-chip" href="${safe(googleCalUrl(s))}" target="_blank" rel="noopener noreferrer">+ Google</a><button type="button" class="cal-chip" data-ics-one="${safe(s.id)}">⬇ .ics</button>` : `<button type="button" class="cal-chip" data-go="attendance">ดูประวัติเข้าเรียน ›</button>`}
              </div>
            </article>
          </div>`;
        }).join('') || empty('ไม่มีคลาสเรียนในวันที่หรือตัวกรองที่เลือก')}
      </div>
    </section>`);
}

function todayView() {
  const next = state.data.sessions.find((s) => s.status === 'scheduled' && new Date(s.ends_at) > new Date());
  if (!next) return learnStudioShell('today', 'คลาสเรียนวันนี้', 'นับถอยหลัง เตรียมความพร้อม และฝากคำถามล่วงหน้าถึงครู', 'ว่าง', empty('ยังไม่มีคลาสเรียนในอนาคต'));
  const start = new Date(next.starts_at).getTime(), end = new Date(next.ends_at).getTime(), now = Date.now();
  const meet = validLink(next.meeting_url);
  const canJoin = meet && now >= start - 15 * 60000 && now <= end;
  const savedPrep = lsGet('awt_prep_' + next.id, {});
  const doneCount = PREP_ITEMS.filter(([id]) => savedPrep[id]).length;
  const prepPct = Math.round((doneCount / PREP_ITEMS.length) * 100);
  const savedQa = lsGet('awt_qa_' + next.id, '');
  return learnStudioShell('today', 'คลาสเรียนวันนี้', 'นับถอยหลัง เตรียมความพร้อม และฝากคำถามล่วงหน้าถึงครู', `พร้อมแล้ว ${prepPct}%`, `
    <section class="class-hero-pass">
      <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;position:relative;z-index:2">
        <span class="spot-tag" style="background:rgba(255,255,255,0.18);color:#fce9b8"><span class="live-pulse"></span> NEXT CLASS PASS</span>
        <span style="font-size:11.5px;font-weight:700;opacity:.92">${safe(classTypeLabel(next))}</span>
      </div>
      <div style="position:relative;z-index:2">
        <div style="font-family:var(--font-display);font-size:21px;font-weight:700;line-height:1.25">${safe(next.topic)}</div>
        <div style="font-size:12.5px;color:rgba(235,245,255,0.88);margin-top:3px">${safe(courseNameOf(next.course_id))} · ${dateTh(next.starts_at)} · ${timeTh(next.starts_at)}–${timeTh(next.ends_at)} น.</div>
      </div>
      <div class="hero-cd-box">
        <div>
          <div style="font-size:11px;color:rgba(235,245,255,0.85);font-weight:600">เริ่มเรียนในอีก</div>
          <div class="hero-cd-digits" data-live-cd="${safe(next.starts_at)}">${start > now ? formatClockSec((start - now) / 1000) : 'พร้อมเข้าเรียน!'}</div>
        </div>
        <div style="text-align:right">
          <div style="font-size:11px;color:rgba(235,245,255,0.85)">เช็กลิสต์</div>
          <div style="font-family:var(--font-display);font-size:17px;font-weight:700;color:#ffffff">${doneCount}/${PREP_ITEMS.length}</div>
        </div>
      </div>
      <div style="display:grid;gap:8px;position:relative;z-index:2">
        ${canJoin ? `<a class="btn-meet-gold" href="${safe(meet)}" target="_blank" rel="noopener noreferrer">${ico('video', 'ico ico-sm')} เข้าห้องเรียนออนไลน์ตอนนี้ ↗</a>` : `<div style="font-size:12px;color:rgba(235,245,255,0.9);text-align:center">${meet ? 'ปุ่มเข้าเรียนเปิดอัตโนมัติก่อนเริ่ม 15 นาที' : 'คลาสออนไซต์ที่สถาบัน'}</div>`}
        <div style="display:flex;gap:8px">
          ${meet ? `<button type="button" class="btn-pass-outline" style="flex:1" data-copy-link="${safe(meet)}">คัดลอกลิงก์</button>` : ''}
          <a class="btn-pass-outline" style="flex:1;text-align:center" href="${safe(googleCalUrl(next))}" target="_blank" rel="noopener noreferrer">+ Google Cal</a>
          <button type="button" class="btn-pass-outline" data-ics-one="${safe(next.id)}">⬇ .ics</button>
        </div>
      </div>
    </section>

    <section class="hub-card gold-rim">
      <div class="hub-card-title"><span>เช็กลิสต์เตรียมตัวก่อนเข้าห้อง</span>${pill(`${doneCount}/${PREP_ITEMS.length} พร้อมแล้ว`, doneCount === PREP_ITEMS.length ? 'ok' : 'warn')}</div>
      <div class="prog-track" style="margin-bottom:12px"><div style="width:${prepPct}%"></div></div>
      <div class="prep-chips">${PREP_ITEMS.map(([id, lbl]) => `<button type="button" class="prep-chip ${savedPrep[id] ? 'checked' : ''}" data-prep-sid="${safe(next.id)}" data-prep-key="${id}">${savedPrep[id] ? '✓ ' : ''}${lbl}</button>`).join('')}</div>
    </section>

    <section class="hub-card">
      <div class="hub-card-title"><span>ฝากคำถามล่วงหน้าถึงครู</span>${pill('Pre-Class Q&A')}</div>
      ${savedQa ? `<div class="callout gold" style="margin-bottom:10px">✦ ${safe(savedQa)}</div>` : ''}
      <div class="qa-row"><input id="preClassQaInput" value="${safe(savedQa)}" placeholder="พิมพ์ข้อที่อยากให้ครูช่วยเน้นในคลาสนี้…" /><button type="button" class="btn-celestial btn-sm" data-save-qa="${safe(next.id)}" style="white-space:nowrap">ส่งถึงครู</button></div>
    </section>`);
}

function videoCourseView() {
  const list = tools.getCoursesV2 ? tools.getCoursesV2() : [];
  const vc = list.find((c) => c.type === 'video') || { name: 'คอร์สคลิป HD', lessons: [] };
  const lessons = vc.lessons || [];
  const unlocked = lessons.filter((l) => !l.locked);
  const watched = lessons.filter((l) => l.watched).length;
  const cur = lessons.find((l) => l.id === state.activeVideoLessonId && !l.locked) || unlocked[0] || lessons[0];
  const pct = Math.round((watched / Math.max(1, lessons.length)) * 100);
  return learnStudioShell('videoCourse', 'คอร์สคลิปบทเรียน HD', vc.name, `ปลดล็อก ${unlocked.length}/${lessons.length} บท`, `
    ${cur ? `
    <section class="video-stage-card">
      <div class="video-player-box">
        ${!cur.locked
          ? `<iframe src="${safe(cur.videoUrl)}" title="${safe(cur.title)}" allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture" allowfullscreen></iframe>`
          : `<div style="text-align:center;padding:24px"><div style="font-size:34px">🔒</div><div style="font-family:var(--font-display);font-weight:700;margin-top:6px">บทเรียนนี้ยังถูกล็อกอยู่</div></div>`}
      </div>
      <div class="video-stage-meta">
        <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap">
          <span class="spot-tag" style="background:rgba(255,255,255,0.18);color:#fce9b8">EP.${cur.ep} · บท${safe(cur.chapter)} · ${safe(cur.duration)}</span>
          <span class="pay-status-chip paid">✓ ชำระแล้ว</span>
        </div>
        <div style="font-family:var(--font-display);font-size:17px;font-weight:700;line-height:1.35">${safe(cur.title)}</div>
        <div style="display:flex;gap:8px;flex-wrap:wrap;margin-top:2px">
          <button type="button" class="btn-gold-qr" style="flex:1;justify-content:center" data-mark-watched="${safe(cur.id)}">${cur.watched ? '✓ เรียนจบบทนี้แล้ว' : '✓ ทำเครื่องหมายเรียนจบ'}</button>
          <button type="button" class="btn-pass-outline" data-go="vault">📄 ชีทประกอบ</button>
        </div>
      </div>
    </section>` : ''}
    <section class="hub-card gold-rim">
      <div class="hub-card-title"><span>สารบัญบทเรียนวิดีโอ</span>${pill(`เรียนจบ ${pct}%`, 'ok')}</div>
      <div class="prog-track" style="margin-bottom:13px"><div style="width:${pct}%"></div></div>
      <div class="lesson-list">
        ${lessons.map((l) => `<button type="button" class="lesson-card ${cur && cur.id === l.id ? 'playing' : ''} ${l.locked ? 'locked' : ''}" data-play-lesson="${safe(l.id)}"><span class="lesson-ep-badge">${l.locked ? '🔒' : `EP${l.ep}`}</span><div style="flex:1;min-width:0"><div style="display:flex;align-items:center;gap:6px;flex-wrap:wrap"><span class="xs" style="color:var(--sky-deep);font-weight:700">${safe(l.chapter)} · ${safe(l.duration)}</span>${l.watched ? '<span class="pill ok" style="padding:1px 7px;font-size:10px">✓ จบแล้ว</span>' : ''}</div><div style="font-weight:700;font-size:13.5px;color:var(--ink);margin-top:2px;line-height:1.35">${safe(l.title)}</div><div class="xs muted">${l.locked ? 'ล็อกอยู่ · ครูผู้สอนเป็นผู้ปลดล็อกบทเรียน' : safe(l.handout)}</div></div><span style="font-size:15px;color:${l.locked ? 'var(--muted)' : 'var(--sky-deep)'};font-weight:700">${l.locked ? '🔒' : '▶'}</span></button>`).join('')}
      </div>
    </section>`);
}

function attendanceView() {
  const d = state.data;
  const totalPurchased = round2(d.enrollments.reduce((s, e) => s + Number(e.purchased_hours || 0), 0));
  const totalRemain = round2(d.enrollments.reduce((s, e) => s + Number(e.remaining_hours || 0), 0));
  const totalUsed = Math.max(0, round2(totalPurchased - totalRemain));
  const usedPct = Math.max(0, Math.min(100, Math.round((totalUsed / Math.max(0.01, totalPurchased)) * 100)));
  const attend = [...d.attendance].sort((a, b) => new Date(b.lesson_date || b.created_at) - new Date(a.lesson_date || a.created_at));
  const presentCnt = attend.filter((a) => a.status === 'present').length;
  const excusedCnt = attend.filter((a) => a.status === 'excused').length;
  const rate = attend.length ? Math.round((presentCnt / attend.length) * 100) : 100;
  const af = state.attFilter || 'ALL';
  const filtered = af === 'ALL' ? attend : attend.filter((a) => a.status === af);
  return learnStudioShell('attendance', 'ประวัติการเข้าเรียน', 'สรุปชั่วโมงที่เรียนไปแล้ว ชั่วโมงคงเหลือ และบันทึกเข้าเรียนทุกครั้ง', `เหลือ ${num(totalRemain)} ชม.`, `
    <section class="att-hero-card">
      <div class="cockpit-top">
        <span class="cockpit-kicker">✦ HOURS &amp; ATTENDANCE VAULT</span>
        <span class="ai-engine-pill">รวมทั้งหมด ${num(totalPurchased)} ชม.</span>
      </div>
      <div class="att-hours-split">
        <div class="att-hour-box"><div class="att-hour-lbl">เรียนไปแล้ว</div><div class="att-hour-val">${num(totalUsed)} <span>ชม.</span></div></div>
        <div class="att-hour-box gold"><div class="att-hour-lbl">ชั่วโมงคงเหลือ</div><div class="att-hour-val">${num(totalRemain)} <span>ชม.</span></div></div>
      </div>
      <div class="att-bar-wrap">
        <div class="att-bar-track"><div class="att-bar-fill" style="width:${usedPct}%"></div></div>
        <div class="att-bar-meta"><span>ใช้ไปแล้ว ${usedPct}%</span><span>คงเหลือ ${100 - usedPct}%</span></div>
      </div>
      <div class="att-mini-stats">
        <div class="att-mini-stat"><div class="att-mini-v">${presentCnt} ครั้ง</div><div class="att-mini-l">เข้าเรียนจริง</div></div>
        <div class="att-mini-stat"><div class="att-mini-v">${excusedCnt} ครั้ง</div><div class="att-mini-l">ลาเรียน</div></div>
        <div class="att-mini-stat"><div class="att-mini-v">${rate}%</div><div class="att-mini-l">อัตราเข้าเรียน</div></div>
      </div>
    </section>

    <section class="hub-card gold-rim">
      <div class="hub-card-title"><span>ชั่วโมงเรียนแยกตามคอร์ส</span>${pill(`${d.enrollments.length} คอร์ส`)}</div>
      <div class="row-list">
        ${d.enrollments.map((e) => {
          const purchased = Number(e.purchased_hours || 0), remain = Number(e.remaining_hours || 0), used = Math.max(0, round2(purchased - remain));
          const pct = Math.max(0, Math.min(100, Math.round((used / Math.max(0.01, purchased)) * 100))), low = remain <= 4;
          const req = d.requests.find((r) => r.enrollment_id === e.id && r.status === 'pending');
          return `<div class="att-course-card ${low ? 'low' : ''}"><div class="atelier-top"><div class="atelier-title">${safe(courseNameOf(e.course_id))}</div>${pill(low ? 'ใกล้หมด' : 'กำลังเรียน', low ? 'warn' : 'ok')}</div><div class="att-course-nums"><div class="att-cnum"><div class="att-cnum-v">${num(used)} ชม.</div><div class="att-cnum-l">เรียนแล้ว</div></div><div class="att-cnum"><div class="att-cnum-v" style="color:${low ? 'var(--gold-deep)' : 'var(--ok-ink)'}">${num(remain)} ชม.</div><div class="att-cnum-l">คงเหลือ</div></div><div class="att-cnum"><div class="att-cnum-v">${num(purchased)} ชม.</div><div class="att-cnum-l">แพ็กเกจรวม</div></div></div><div class="prog-track ${low ? 'warn' : ''}"><div style="width:${pct}%"></div></div>${low ? (req ? '<div class="xs" style="color:var(--warn-ink);font-weight:700">ส่งคำขอเรียบร้อย · รอครูดำเนินการ</div>' : `<div style="display:grid;grid-template-columns:1fr 1fr;gap:8px"><button type="button" class="btn-celestial btn-sm" style="width:100%" data-course-req="${safe(e.id)}" data-req-type="renew">ขอต่อคอร์ส</button><button type="button" class="btn-ghost btn-sm" style="width:100%" data-course-req="${safe(e.id)}" data-req-type="end">ยุติเมื่อจบ</button></div>`) : ''}</div>`;
        }).join('') || empty('ยังไม่มีคอร์สที่ลงทะเบียน')}
      </div>
    </section>

    <section class="hub-card">
      <div class="hub-card-title"><span>บันทึกเวลาเข้า-ออกเรียน</span>${pill(`${filtered.length} รายการ`, 'ok')}</div>
      <div class="vault-filter-bar" style="margin-bottom:12px">${[['ALL', 'ทั้งหมด'], ['present', 'เข้าเรียน'], ['excused', 'ลาเรียน'], ['absent', 'ขาดเรียน']].map(([k, lbl]) => `<button type="button" class="vault-chip ${af === k ? 'active' : ''}" data-att-filter="${k}">${lbl}</button>`).join('')}</div>
      <div class="row-list">${filtered.map((a) => {
        const se = d.sessions.find((s) => s.id === a.session_id);
        const clockStr = a.check_in_at && a.check_out_at ? `${timeTh(a.check_in_at)}–${timeTh(a.check_out_at)} น.` : (a.check_in_at ? `${timeTh(a.check_in_at)} น.` : 'บันทึกเวลาเรียน');
        const badgeTxt = a.status === 'present' ? `-${num(a.hours)} ชม.` : a.status === 'excused' ? 'ลา' : 'ขาด';
        const badgeKind = a.status === 'present' ? 'ok' : a.status === 'excused' ? 'warn' : 'danger';
        return `<div class="att-log-row ${safe(a.status || 'present')}"><div style="min-width:0"><div style="font-weight:700;font-size:13.5px;color:var(--ink)">${safe(se?.topic || 'คลาสเรียน')}</div><div class="xs muted" style="margin-top:2px">${dateTh(a.lesson_date || a.created_at)} · ${safe(clockStr)}</div></div><div style="text-align:right;flex:0 0 auto">${pill(badgeTxt, badgeKind)}</div></div>`;
      }).join('') || empty('ยังไม่มีบันทึกเข้าเรียนในหมวดนี้')}</div>
      <button type="button" class="btn-pearl" style="margin-top:12px" id="attReportBtn">ดาวน์โหลดใบสรุปเวลาเรียนผู้ปกครอง (PNG) ⬇</button>
    </section>`);
}

function getSimulatedSkillsPortal() {
  const boostMap = state.radarSimBoost || {};
  return (tools.DEFAULT_SKILLS || []).map((s) => {
    const b = Number(boostMap[s.id] || 0);
    return b > 0 ? { ...s, score: Math.min(100, Number(s.score || 0) + b), daysAgo: 0 } : { ...s };
  });
}

function radarView() {
  const d = state.data;
  const simSkills = getSimulatedSkillsPortal();
  const targetScore = Number(state.radarTargetScore || 85);
  const algo = tools.analyzeSkillRadar ? tools.analyzeSkillRadar(simSkills, { target: targetScore }) : null;
  const sig = `${targetScore}|${JSON.stringify(simSkills.map((s) => s.score))}`;
  const report = state.aiReport && state.aiReport._sig === sig ? state.aiReport : algo;
  const chapters = algo ? algo.chapters : simSkills;
  const selIdx = Math.max(0, Math.min(chapters.length - 1, state.radarSelectedIdx ?? 2));
  const sel = chapters[selIdx] || chapters[0];
  const isLiveAi = report && (report.mode === 'live-gemini' || report.mode === 'live-openai');
  const showTarget = state.radarShowTarget !== false;
  const boostMap = state.radarSimBoost || {};
  const hasSim = Object.values(boostMap).some((v) => v > 0);
  const attend = [...d.attendance].sort((a, b) => new Date(b.lesson_date || b.created_at) - new Date(a.lesson_date || a.created_at));
  const vc = (tools.getCoursesV2 ? tools.getCoursesV2() : []).find((c) => c.type === 'video');
  const unlockedVid = (vc?.lessons || []).filter((l) => !l.locked).length;
  const totalVid = (vc?.lessons || []).length;
  const savedFacGoal = tools.getSavedFacultyGoal ? tools.getSavedFacultyGoal() : null;
  const bioSt = tools.getDailyBioState ? tools.getDailyBioState() : { streakDays: 4 };
  const projected = algo ? algo.projectedScore : 82;
  const ringCircum = 276.46;
  const ringOffset = Math.round(ringCircum * (1 - Math.min(100, Math.max(10, projected)) / 100));
  const topPrio = algo?.topPriority || sel || { label: 'ภูมิคุ้มกัน', score: 68 };
  const mistakesCnt = (tools.getMistakes ? tools.getMistakes() : []).filter((x) => !x.mastered).length;

  return learnStudioShell('radar', 'ศูนย์การเรียน & เรดาร์ AI', 'วิเคราะห์ความถนัด 6 บทหลัก · เจาะโจทย์เฉพาะบท และคอร์สเรียนทั้งหมด', `คาดการณ์ ${projected}%`, `
    <section class="learn-v3-hero">
      <div class="learn-v3-hero-top">
        <span class="cockpit-kicker">✦ BIO-MASTERY COMMAND 3.0</span>
        <div class="target-pill-bar" role="group" aria-label="เลือกเป้าหมายคะแนน">
          ${[75, 85, 90].map((tg) => `<button type="button" class="target-pill-btn ${targetScore === tg ? 'active' : ''}" data-radar-target="${tg}">เป้า ${tg}%</button>`).join('')}
        </div>
      </div>

      <div class="learn-v3-hero-grid">
        <div class="v3-ring-box" style="width:102px;height:102px">
          <div class="v3-ring-orbit" aria-hidden="true"></div>
          <svg class="v3-ring-svg" style="width:98px;height:98px" viewBox="0 0 110 110" aria-hidden="true">
            <defs>
              <linearGradient id="learnV3Grad" x1="0%" y1="0%" x2="100%" y2="100%">
                <stop offset="0%" stop-color="#fff4cc"/>
                <stop offset="52%" stop-color="#f5ce74"/>
                <stop offset="100%" stop-color="#6ee7f8"/>
              </linearGradient>
            </defs>
            <circle cx="55" cy="55" r="44" fill="none" stroke="rgba(255,255,255,0.16)" stroke-width="8"/>
            <circle cx="55" cy="55" r="44" fill="none" stroke="url(#learnV3Grad)" stroke-width="8" stroke-linecap="round" stroke-dasharray="${ringCircum}" stroke-dashoffset="${ringOffset}"/>
          </svg>
          <div class="v3-ring-center">
            <span class="v3-ring-pct" style="font-size:23px">${projected}%</span>
            <span class="v3-ring-lbl">A-Level</span>
          </div>
        </div>

        <div class="learn-v3-mission-box">
          <span class="learn-v3-mission-kicker">⚡ เป้าด่วน ROI #1 จาก Serine AI</span>
          <div class="learn-v3-mission-title">เร่งอัปคะแนนบท "${safe(topPrio.label)}" (${topPrio.score}%)</div>
          <div class="learn-v3-telemetry-row">
            <span class="v3-mini-pill">🧠 ความจำ ${algo ? algo.avgRetention : 78}%</span>
            <span class="v3-mini-pill">📈 พุ่งได้ +${algo ? algo.predictedBoost : 3.2}%</span>
          </div>
        </div>
      </div>

      <button type="button" class="learn-v3-drill-cta" data-drill-chapter="${safe(topPrio.label)}">⚡ ลุยเจาะโจทย์เฉพาะบท "${safe(topPrio.label)}" ทันที →</button>
    </section>

    <section style="display:grid;gap:8px" aria-label="ห้องเครื่องมือการเรียน">
      <div class="v3-carousel-head">
        <span class="v3-carousel-title"><span class="cat-dot"></span> สตูดิโอการเรียนทั้งหมด</span>
        <span class="xs muted">เลื่อนซ้าย-ขวา ›</span>
      </div>
      <div class="v3-carousel">
        <button type="button" class="v3-poster p-exam" data-go="mock">
          <div class="v3-poster-top"><span class="v3-poster-ico">🎯</span><span class="v3-poster-badge">2.0</span></div>
          <div><div class="v3-poster-title">สนามสอบ AI</div><div class="v3-poster-sub">แยกเรื่อง · พ.ศ. · ประเภท</div></div>
        </button>
        <button type="button" class="v3-poster p-video" data-go="videoCourse">
          <div class="v3-poster-top"><span class="v3-poster-ico">🎬</span><span class="v3-poster-badge">${unlockedVid}/${totalVid} บท</span></div>
          <div><div class="v3-poster-title">คอร์สคลิป HD</div><div class="v3-poster-sub">ดูทบทวน + ชีทประกอบ</div></div>
        </button>
        <button type="button" class="v3-poster p-vault" data-go="dailyBio">
          <div class="v3-poster-top"><span class="v3-poster-ico">🧬</span><span class="v3-poster-badge">🔥 ${bioSt.streakDays || 4} วัน</span></div>
          <div><div class="v3-poster-title">ชีวะรายวัน AI</div><div class="v3-poster-sub">อ่าน 1 น. + ควิซ (+15★)</div></div>
        </button>
        <button type="button" class="v3-poster p-vip" data-go="faculty">
          <div class="v3-poster-top"><span class="v3-poster-ico">🧭</span><span class="v3-poster-badge">${savedFacGoal ? safe(savedFacGoal.short) : '8 คณะ'}</span></div>
          <div><div class="v3-poster-title">ค้นหาคณะ AI</div><div class="v3-poster-sub">วิเคราะห์คณะที่ใช่</div></div>
        </button>
        <button type="button" class="v3-poster p-mistake" data-go="mistakes">
          <div class="v3-poster-top"><span class="v3-poster-ico">📕</span><span class="v3-poster-badge">${mistakesCnt} ข้อ</span></div>
          <div><div class="v3-poster-title">สมุดข้อผิด</div><div class="v3-poster-sub">เก็บจุดพลาดให้แม่น</div></div>
        </button>
      </div>
    </section>

    <section class="radar-cockpit">
      <div class="cockpit-top">
        <span class="cockpit-kicker">✦ HOLOGRAPHIC RADAR · 6 CHAPTERS</span>
        <div style="display:flex;gap:6px">
          <button type="button" class="cockpit-toggle ${showTarget ? 'active' : ''}" id="toggleTargetPolyBtn">เส้นเป้า ${targetScore}%</button>
          ${hasSim ? '<button type="button" class="cockpit-toggle" id="resetSimBtn">รีเซ็ตจำลอง</button>' : ''}
        </div>
      </div>

      <div class="cockpit-radar-wrap">
        ${tools.renderRadarSvg ? tools.renderRadarSvg(chapters, { theme: 'cockpit', showTarget, target: targetScore, selectedIdx: selIdx, topRoiId: algo?.topPriority?.id }) : ''}
      </div>

      <div class="cockpit-legend">
        <div class="cockpit-legend-items">
          <span><b style="color:#7dd3fc">●</b> ปัจจุบัน</span>
          <span><b style="color:#f5d88c">┅</b> เป้า ${targetScore}%</span>
          <span><b style="color:#fce5a2">✦</b> บท ROI #1</span>
        </div>
        <span class="xs" style="color:rgba(235,245,255,0.82);font-weight:700">แตะบทด้านล่างเพื่อเจาะลึก</span>
      </div>
    </section>

    <section class="hub-card gold-rim">
      <div class="hub-card-title"><span>แผนที่ความถนัด 6 บทหลัก</span><span class="pill warn">${isLiveAi ? '✦ Live AI' : 'แตะเลือกบท'}</span></div>
      <div class="mastery-heatmap">
        ${chapters.map((ch, i) => `<button type="button" class="mastery-cell ${ch.tier === 'urgent' ? 'urgent' : ch.tier === 'strong' ? 'strong' : ''} ${i === selIdx ? 'active' : ''}" data-rpick="${i}"><span class="mastery-cell-name">${ch.priorityRank === 1 ? '✦ ' : ''}${safe(ch.label)}</span><span class="mastery-cell-score">${ch.score}%</span><span class="mastery-cell-bar"><i style="width:${ch.score}%"></i></span><span class="mastery-cell-meta">ROI #${ch.priorityRank} · จำ ${ch.retention}%</span></button>`).join('')}
      </div>
      ${sel ? `
      <div class="algo-inspect-box" style="margin-top:11px">
        <div class="atelier-top">
          <div>
            <div class="xs muted">อันดับความสำคัญ #${sel.priorityRank} · เป้า ${targetScore}%</div>
            <div class="atelier-title" style="font-size:16px;margin-top:2px">บท${safe(sel.label)} · ${sel.score}% ${boostMap[sel.id] ? `<span style="color:var(--ok-ink);font-size:12px">(จำลอง +${boostMap[sel.id]}%)</span>` : ''}</div>
          </div>
          ${pill(sel.tier === 'urgent' ? 'ควรเสริมด่วน' : sel.tier === 'strong' ? 'จุดแข็ง' : 'กำลังดี', sel.tier === 'urgent' ? 'warn' : sel.tier === 'strong' ? 'ok' : '')}
        </div>
        <div class="prog-track ${sel.tier === 'urgent' ? 'warn' : ''}"><div style="width:${sel.score}%"></div></div>
        <div class="algo-telemetry-grid">
          <div class="algo-tel"><div class="algo-tel-v">${sel.examWeight}%</div><div class="algo-tel-l">น้ำหนักสอบจริง</div></div>
          <div class="algo-tel"><div class="algo-tel-v" style="color:${sel.retention < 70 ? 'var(--gold-deep)' : 'var(--sky-navy)'}">${sel.retention}%</div><div class="algo-tel-l">ความจำ (${sel.daysAgo} วันก่อน)</div></div>
          <div class="algo-tel"><div class="algo-tel-v" style="color:var(--ok-ink)">+${sel.potentialGain}%</div><div class="algo-tel-l">คะแนนที่พุ่งได้</div></div>
        </div>
        <div style="display:grid;gap:7px">
          <button type="button" class="btn-celestial btn-sm" data-drill-chapter="${safe(sel.label)}">⚡ ฝึกข้อสอบเฉพาะบท "${safe(sel.label)}" ทันที →</button>
          <div style="display:grid;grid-template-columns:1fr 1fr;gap:7px">
            <button type="button" class="btn-pearl btn-sm" style="width:100%" data-sim-boost="${safe(sel.id)}">⚡ จำลองติว +10%</button>
            <button type="button" class="btn-ghost btn-sm" style="width:100%" data-ai-chapter="${safe(sel.label)}">💬 ให้ AI ติวบทนี้</button>
          </div>
        </div>
      </div>` : ''}
    </section>

    <section class="serine-insight-card">
      <div class="serine-insight-head">
        <div style="display:flex;align-items:center;gap:10px;min-width:0">
          <div class="ai-avatar" style="width:42px;height:42px"></div>
          <div style="min-width:0">
            <div style="font-family:var(--font-display);font-size:15.5px;font-weight:700;color:var(--ink)">บทวิเคราะห์ Serine AI</div>
            <div class="xs muted">วิเคราะห์ความถนัดและแผนติวเฉพาะบุคคลอัตโนมัติ</div>
          </div>
        </div>
        <button type="button" class="pulse-action-tag" id="runSerineAiBtn" ${state.aiLoading ? 'disabled' : ''}>${state.aiLoading ? 'กำลังวิเคราะห์…' : '✦ วิเคราะห์ใหม่'}</button>
      </div>
      ${state.aiLoading ? '<div class="ai-scan-bar"></div>' : ''}
      ${report ? `
      <div class="serine-summary-box">
        <div class="xs" style="font-weight:800;color:var(--sky-deep);margin-bottom:4px">✦ สรุปความพร้อมสอบ (${safe(algo?.readiness || 'กำลังพัฒนา')})</div>
        ${safe(report.executiveSummary)}
      </div>
      <div class="callout gold" style="font-size:12.5px"><b>เหตุผลเชิงอัลกอริทึม:</b> ${safe(report.priorityDiagnosis)}</div>
      <div class="sprint-list">
        ${(report.studyPlan || []).map((st, idx) => `<div class="sprint-step"><span class="sprint-num">${idx + 1}</span><div style="flex:1;min-width:0"><div style="display:flex;justify-content:space-between;align-items:center;gap:6px"><strong style="font-size:13px;color:var(--ink)">${safe(st.step)} · บท${safe(st.chapter)}</strong><span class="pill" style="padding:2px 8px;font-size:10.5px">${safe(st.duration)}</span></div><div class="xs muted" style="margin-top:3px;line-height:1.55">${safe(st.action)}</div></div></div>`).join('')}
      </div>` : ''}
      <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;padding-top:4px;flex-wrap:wrap">
        <span class="xs muted">ประมวลผลด้วย Ebbinghaus Retention × Exam-Weight ROI</span>
        <button type="button" class="cal-chip gold" data-go="attendance">ดูชั่วโมงเรียน ›</button>
      </div>
    </section>

    <section class="hub-card">
      <div class="hub-card-title"><span>คอร์สเรียนของฉัน</span>${pill(`${d.enrollments.length} คอร์ส`)}</div>
      <div class="row-list">
        ${d.enrollments.map((e) => {
          const purchased = Number(e.purchased_hours || 0), remain = Number(e.remaining_hours || 0), used = Math.max(0, round2(purchased - remain));
          const pct = Math.max(0, Math.min(100, Math.round((used / Math.max(0.01, purchased)) * 100))), isLow = remain <= 4;
          const req = d.requests.find((r) => r.enrollment_id === e.id && r.status === 'pending');
          return `<div class="atelier-item ${isLow ? 'gold-tint' : ''}"><div class="atelier-top"><div><div class="atelier-title">${safe(courseNameOf(e.course_id))}</div><div class="xs muted">ใช้ไป ${num(used)} / ${num(purchased)} ชม. (${pct}%)</div></div>${pill(`เหลือ ${num(remain)} ชม.`, isLow ? 'warn' : 'ok')}</div><div class="prog-track ${isLow ? 'warn' : ''}"><div style="width:${pct}%"></div></div>${isLow ? (req ? '<div class="xs" style="color:var(--warn-ink);font-weight:700">ส่งคำขอเรียบร้อย · รอครูดำเนินการ</div>' : `<div style="display:grid;grid-template-columns:1fr 1fr;gap:8px;margin-top:4px"><button type="button" class="btn-celestial btn-sm" style="width:100%" data-course-req="${safe(e.id)}" data-req-type="renew">ขอต่อคอร์ส</button><button type="button" class="btn-ghost btn-sm" style="width:100%" data-course-req="${safe(e.id)}" data-req-type="end">ยุติเมื่อจบ</button></div>`) : ''}</div>`;
        }).join('') || empty('ยังไม่มีคอร์สที่ลงทะเบียน')}
      </div>
    </section>
    <section class="hub-card">
      <div class="hub-card-title"><span>ประวัติเข้าเรียนล่าสุด</span>${pill(`${attend.length} ครั้ง`, 'ok')}</div>
      ${attend.length ? `<div class="timeline">${attend.slice(0, 20).map((a) => { const se = d.sessions.find((s) => s.id === a.session_id); return `<div class="tl-item"><span class="tl-dot ${a.status === 'excused' ? 'warn' : a.status === 'absent' ? 'danger' : ''}"></span><div><div style="font-weight:700;font-size:13.5px">${safe(se?.topic || 'คลาสเรียน')}</div><div class="xs muted">${dateTh(a.lesson_date || a.created_at)}</div></div>${pill(a.status === 'present' ? `${num(a.hours)} ชม.` : a.status === 'excused' ? 'ลา' : 'ขาด', a.status === 'present' ? 'ok' : a.status === 'excused' ? 'warn' : 'danger')}</div>`; }).join('')}</div>` : empty('ยังไม่มีประวัติเข้าเรียน')}
    </section>`);
}

function homeworkView() {
  const hwList = lsGet('awt_hw_list', tools.DEFAULT_HOMEWORK || []);
  const pendingCnt = hwList.filter((h) => h.status === 'pending').length;
  const gradedList = hwList.filter((h) => h.status === 'graded');
  const avgHw = gradedList.length ? Math.round(gradedList.reduce((s, h) => s + (h.score / Math.max(1, h.maxScore)) * 100, 0) / gradedList.length) : 0;
  return learnStudioShell('homework', 'การบ้านของฉัน', 'ติดตามกำหนดส่ง แนบลิงก์ส่งงาน และอ่านคอมเมนต์จากครู', pendingCnt ? `รอส่ง ${pendingCnt} ชิ้น` : 'ส่งครบแล้ว', `
    <section class="hw-kpi-strip">
      <div class="hw-kpi gold"><div class="hw-kpi-v">${pendingCnt}</div><div class="hw-kpi-l">รอส่งงาน</div></div>
      <div class="hw-kpi"><div class="hw-kpi-v">${gradedList.length}</div><div class="hw-kpi-l">ตรวจแล้ว</div></div>
      <div class="hw-kpi"><div class="hw-kpi-v">${avgHw ? `${avgHw}%` : '–'}</div><div class="hw-kpi-l">คะแนนเฉลี่ย</div></div>
    </section>
    <div class="row-list">${hwList.map((hw) => `<div class="hw-studio-card ${hw.status}"><div class="atelier-top"><div><div class="xs muted">${safe(hw.course)} · กำหนดส่ง ${safe(hw.due)}</div><div class="atelier-title" style="margin-top:2px">${safe(hw.title)}</div></div>${hw.status === 'graded' ? pill(`ได้ ${hw.score}/${hw.maxScore}`, 'ok') : hw.status === 'submitted' ? pill('รอครูตรวจ') : pill('รอส่งงาน', 'warn')}</div>${hw.feedback ? `<div class="hw-feedback"><b>✦ คอมเมนต์ครู:</b> ${safe(hw.feedback)}</div>` : ''}${hw.status === 'pending' ? `<form class="hw-submit-form" data-hwid="${safe(hw.id)}"><input name="sub" required placeholder="แนบลิงก์ Google Drive / รูปการบ้าน…" style="flex:1;min-width:160px;min-height:42px;font-size:13px" /><button type="submit" class="btn-celestial btn-sm">ส่งงาน ↗</button></form>` : `<div class="xs muted">หลักฐานการส่ง: ${safe(hw.submission)}</div>`}</div>`).join('')}</div>`);
}

function getWeakChaptersPortal() {
  const skills = tools.DEFAULT_SKILLS || [];
  return [...skills].sort((a, b) => a.score - b.score).slice(0, 2).map((s) => s.label);
}

function ensureExamSessionPortal() {
  if (!state.examSession) {
    const bank = tools.getExamBank ? tools.getExamBank() : (tools.DEFAULT_EXAM_BANK || []);
    state.examSession = tools.buildExamSession ? tools.buildExamSession(bank, { ...state.examCfg, weakChapters: getWeakChaptersPortal() }) : { questions: bank, timeLimitSec: 12 * 60, summaryLabel: 'คละเรื่องทั้งหมด' };
    state.examTimeLeft = state.examSession.timeLimitSec || (12 * 60);
  }
  return state.examSession;
}

function mockView() {
  const bank = tools.getExamBank ? tools.getExamBank() : (tools.DEFAULT_EXAM_BANK || []);
  const facets = tools.getExamFacets ? tools.getExamFacets(bank) : { chapters: [], years: [], categories: [], total: bank.length };
  const cfg = state.examCfg;
  const previewMatched = tools.buildExamSession ? tools.buildExamSession(bank, { ...cfg, shuffleQuestions: false, shuffleChoices: false, weakChapters: getWeakChaptersPortal() }).questions : bank;
  const sess = ensureExamSessionPortal();
  const quizList = sess.questions || bank;
  const scoreHist = lsGet('awt_score_hist', tools.DEFAULT_SCORE_HISTORY || []);
  const safeIdx = Math.max(0, Math.min(Math.max(0, quizList.length - 1), state.mockIdx || 0));
  state.mockIdx = safeIdx;
  const curQ = quizList[safeIdx];
  const totalCorrect = quizList.reduce((acc, q, i) => acc + (state.mockAnswers[i] === q.ans ? 1 : 0), 0);
  const pctScore = Math.round((totalCorrect / Math.max(1, quizList.length)) * 100);
  const answeredCnt = Object.keys(state.mockAnswers).length;
  const flags = state.examFlags || {};
  const flaggedCnt = Object.values(flags).filter(Boolean).length;
  const letters = ['A', 'B', 'C', 'D', 'E'];
  const isTf = curQ && curQ.type === 'truefalse';
  const isImg = curQ && (curQ.type === 'image_break' || !!curQ.imageUrl);
  const expMap = state.examExplainMap || {};
  const qExplain = curQ ? expMap[curQ.id] : null;
  const timeLeft = state.examTimeLeft ?? (sess.timeLimitSec || 12 * 60);
  const qTypeLabel = isTf ? 'ถูก / ผิด' : isImg ? '✦ ข้อสอบมีภาพคั่น' : 'ตัวเลือก (MCQ)';
  const diffLabel = curQ?.difficulty === 'hard' ? 'ยาก' : curQ?.difficulty === 'easy' ? 'พื้นฐาน' : 'ปานกลาง';
  const isPractice = cfg.examMode === 'practice';
  const showCurReveal = state.mockSubmitted || (isPractice && !!(state.examChecked || {})[safeIdx]);
  const curElim = (state.examEliminated || {})[safeIdx] || {};

  return learnStudioShell('mock', 'สนามสอบอัจฉริยะ & AI เฉลย', 'แยกเรื่อง · คละเรื่อง · แยก พ.ศ. · แยกประเภทสนาม/รูปแบบ · จับเวลา & ขีดฆ่าช้อยส์', state.mockSubmitted ? `ได้ ${pctScore}%` : `${quizList.length} ข้อ`, `
    <section class="exam-filter-card">
      <div style="display:flex;justify-content:space-between;align-items:center;gap:8px">
        <div>
          <div style="font-family:var(--font-display);font-size:14.5px;font-weight:700;color:var(--sky-navy)">⚙ จัดชุดข้อสอบ &amp; ตัวกรองสนามสอบ</div>
          <div class="xs muted">${safe(sess.summaryLabel || 'คละเรื่อง')} · คลังทั้งหมด ${facets.total} ข้อ</div>
        </div>
        <button type="button" class="cal-chip gold" id="toggleExamFilterBtn">${cfg.filterOpen ? 'ซ่อนตัวกรอง ▲' : 'ปรับตัวกรอง ▼'}</button>
      </div>
      ${cfg.filterOpen ? `
      <div class="exam-filter-group">
        <div class="exam-filter-label"><span>1. โหมดการสอบ</span><span class="xs muted">${isPractice ? 'ตรวจเฉลย+AI ได้ทีละข้อ' : cfg.examMode === 'speed' ? '45 วิ/ข้อ' : 'จับเวลาสนามจริง'}</span></div>
        <div class="exam-mode-grid">
          <button type="button" class="exam-mode-card ${cfg.examMode === 'practice' ? 'active' : ''}" data-ex-mode="practice"><strong>🎯 ฝึกฝน</strong><span>เฉลย+AI ทันที</span></button>
          <button type="button" class="exam-mode-card ${cfg.examMode === 'real' ? 'active' : ''}" data-ex-mode="real"><strong>⏱ สนามจริง</strong><span>จับเวลาล็อกเฉลย</span></button>
          <button type="button" class="exam-mode-card ${cfg.examMode === 'speed' ? 'active' : ''}" data-ex-mode="speed"><strong>⚡ สปีดเทสต์</strong><span>เร่งสปีด 45วิ/ข้อ</span></button>
        </div>
      </div>
      <div class="exam-filter-group">
        <div class="exam-filter-label"><span>2. การจัดเรื่อง (แยกเรื่อง / คละเรื่อง)</span></div>
        <div class="exam-filter-chips">
          <button type="button" class="vault-chip ${cfg.topicMode === 'mixed' ? 'active' : ''}" data-ex-tmode="mixed">🔀 คละทุกเรื่อง</button>
          <button type="button" class="vault-chip ${cfg.topicMode === 'single' ? 'active' : ''}" data-ex-tmode="single">📚 แยกตามเรื่อง</button>
          <button type="button" class="vault-chip ${cfg.topicMode === 'weakness' ? 'active' : ''}" data-ex-tmode="weakness">🎯 แก้จุดอ่อนอัตโนมัติ</button>
        </div>
        ${cfg.topicMode === 'single' ? `<div class="exam-filter-chips" style="margin-top:4px"><button type="button" class="quick-chip ${cfg.chapter === 'ALL' ? 'active' : ''}" data-ex-chap="ALL">ทุกบท</button>${facets.chapters.map((ch) => `<button type="button" class="quick-chip ${cfg.chapter === ch ? 'active' : ''}" data-ex-chap="${safe(ch)}">${safe(ch)}</button>`).join('')}</div>` : ''}
      </div>
      <div class="exam-filter-group">
        <div class="exam-filter-label"><span>3. แยกปี พ.ศ.</span></div>
        <div class="exam-filter-chips"><button type="button" class="quick-chip ${cfg.year === 'ALL' ? 'active' : ''}" data-ex-year="ALL">ทุก พ.ศ.</button>${facets.years.map((yr) => `<button type="button" class="quick-chip ${cfg.year === yr ? 'active' : ''}" data-ex-year="${safe(yr)}">พ.ศ. ${safe(yr)}</button>`).join('')}</div>
      </div>
      <div class="exam-filter-group">
        <div class="exam-filter-label"><span>4. แยกประเภทสนามสอบ</span></div>
        <div class="exam-filter-chips"><button type="button" class="quick-chip ${cfg.examCategory === 'ALL' ? 'active' : ''}" data-ex-cat="ALL">ทุกสนามสอบ</button>${facets.categories.map((cat) => `<button type="button" class="quick-chip ${cfg.examCategory === cat ? 'active' : ''}" data-ex-cat="${safe(cat)}">${safe(cat)}</button>`).join('')}</div>
      </div>
      <div class="exam-filter-group">
        <div class="exam-filter-label"><span>5. แยกรูปแบบข้อสอบ &amp; ความยาก</span></div>
        <div class="exam-filter-chips">${[['ALL', 'ทุกรูปแบบ'], ['mcq', 'ตัวเลือก'], ['truefalse', 'ถูก/ผิด'], ['image_break', 'มีภาพคั่น']].map(([k, lbl]) => `<button type="button" class="quick-chip ${cfg.qType === k ? 'active' : ''}" data-ex-qtype="${k}">${lbl}</button>`).join('')}</div>
        <div class="exam-filter-chips" style="margin-top:3px">${(tools.EXAM_DIFFICULTIES || []).map((df) => `<button type="button" class="quick-chip ${cfg.difficulty === df.id ? 'active' : ''}" data-ex-diff="${df.id}">${df.label}</button>`).join('')}</div>
      </div>
      <div class="exam-toggle-row">
        <button type="button" class="exam-toggle-pill ${cfg.shuffleQuestions ? 'active' : ''}" id="toggleShuffleQBtn">🔀 สุ่มลำดับข้อ: ${cfg.shuffleQuestions ? 'เปิด' : 'ปิด'}</button>
        <button type="button" class="exam-toggle-pill ${cfg.shuffleChoices ? 'active' : ''}" id="toggleShuffleCBtn">🎲 สุ่มตัวเลือก A–D: ${cfg.shuffleChoices ? 'เปิด' : 'ปิด'}</button>
      </div>
      <div style="display:flex;gap:8px;align-items:center">
        <button type="button" class="btn-celestial btn-sm" style="flex:1;width:auto" id="startFilteredExamBtn" ${previewMatched.length ? '' : 'disabled'}>${previewMatched.length ? `▶ เริ่มทำชุดนี้เลย (${previewMatched.length} ข้อ)` : 'ไม่พบข้อสอบที่ตรงเงื่อนไข'}</button>
        <button type="button" class="btn-ghost btn-sm" style="width:auto" id="resetExamFilterBtn">ล้างกรอง</button>
      </div>` : ''}
    </section>

    <section class="exam-dream-hud">
      <div class="exam-timer-row">
        <div>
          <div style="font-size:10.5px;color:#fce9b8;font-weight:800;letter-spacing:.04em">✦ ${isPractice ? 'PRACTICE MODE · INSTANT AI' : cfg.examMode === 'speed' ? 'SPEED DRILL · 45S/Q' : 'REAL EXAM SIMULATION'}</div>
          <div style="font-family:var(--font-display);font-size:15px;font-weight:700">${safe(sess.summaryLabel || 'ชีววิทยา ชุดรวม')}</div>
        </div>
        <div style="display:flex;align-items:center;gap:6px">
          <span class="exam-timer-pill ${timeLeft <= 120 && !state.mockSubmitted ? 'urgent' : ''}" id="examTimerTxt">⏱ ${formatClockSec(timeLeft)}</span>
          ${!state.mockSubmitted ? `<button type="button" class="cockpit-btn" id="examTimerToggleBtn">${state.examTimerRunning ? 'พัก' : 'จับเวลา'}</button>` : ''}
        </div>
      </div>
      <div class="att-bar-track"><div class="att-bar-fill" style="width:${Math.round(((state.mockSubmitted ? quizList.length : answeredCnt) / Math.max(1, quizList.length)) * 100)}%"></div></div>
      <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap">
        <div class="mock-nav">${quizList.map((q, i) => { let cls = i === safeIdx ? 'cur' : ''; if (state.mockSubmitted || (isPractice && (state.examChecked || {})[i])) cls = state.mockAnswers[i] === q.ans ? 'ok' : 'bad'; else if (state.mockAnswers[i] !== undefined && i !== safeIdx) cls = 'ok'; if (flags[i]) cls += ' flagged'; return `<button type="button" class="mock-dot ${cls}" data-mjump="${i}">${i + 1}</button>`; }).join('')}</div>
        <span style="font-size:11px;color:rgba(235,245,255,0.9)">ตอบแล้ว ${answeredCnt}/${quizList.length}${flaggedCnt ? ` · 🚩 ${flaggedCnt}` : ''}</span>
      </div>
    </section>

    ${state.mockSubmitted && state.examResult ? `
    <div class="mock-result-banner">
      <div>
        <div style="font-size:11px;color:#fce9b8;font-weight:700">✦ บันทึกคะแนนลง Google Sheet แล้ว · รับ +${state.examResult.earnedPoints} ★</div>
        <div style="font-family:var(--font-display);font-size:24px;font-weight:700">${state.examResult.pct}% <span style="font-size:13px;font-weight:500">(${state.examResult.correct}/${state.examResult.total} ข้อ · Top ${100 - state.examResult.percentile}%)</span></div>
        <div style="font-size:11.5px;color:rgba(235,245,255,0.9);margin-top:2px">⏱ เฉลี่ย ${state.examResult.avgSecPerQ} วินาที/ข้อ</div>
      </div>
      <button type="button" class="btn-gold-qr" style="padding:8px 14px" id="mockResetTopBtn">สอบใหม่</button>
    </div>
    <section class="exam-breakdown-card">
      <div class="hub-card-title" style="margin-bottom:0"><span>📊 วิเคราะห์ความแม่นยำรายบท</span><button type="button" class="cal-chip gold" data-go="mistakes">สมุดข้อผิด ›</button></div>
      ${state.examResult.byChapter.map((ch) => `<div class="exam-chap-row"><div class="exam-chap-head"><span>${safe(ch.chapter)}</span><span>${ch.correct}/${ch.total} ข้อ (${ch.pct}%)</span></div><div class="exam-chap-track"><div class="exam-chap-fill ${ch.pct < 60 ? 'low' : ch.pct >= 80 ? 'high' : ''}" style="width:${ch.pct}%"></div></div></div>`).join('')}
    </section>` : ''}

    ${curQ ? `
    <section class="hub-card gold-rim">
      <div class="quiz-box">
        <div style="display:flex;justify-content:space-between;align-items:center;gap:6px;flex-wrap:wrap">
          <div class="exam-meta-strip">
            ${pill(curQ.chapter || 'ทั่วไป')}
            <span class="exam-meta-tag year">พ.ศ. ${safe(curQ.year || '2569')}</span>
            <span class="exam-meta-tag">${safe(curQ.examCategory || 'A-Level')}</span>
            <span class="exam-meta-tag ${curQ.difficulty === 'hard' ? 'hard' : curQ.difficulty === 'easy' ? 'easy' : ''}">${diffLabel}</span>
            <span class="exam-qtype-badge ${isTf ? 'tf' : isImg ? 'img' : ''}">${qTypeLabel}</span>
          </div>
          <button type="button" class="exam-flag-btn ${flags[safeIdx] ? 'flagged' : ''}" id="toggleExamFlagBtn">${flags[safeIdx] ? '🚩 ปักธงแล้ว' : '⚑ ปักธง'}</button>
        </div>
        <div class="quiz-q">${safeIdx + 1}. ${safe(curQ.stemTop || curQ.q || '')}</div>
        ${curQ.imageUrl ? `<div class="exam-img-break-card" data-zoom-img="${safe(curQ.imageUrl)}" data-zoom-cap="${safe(curQ.imageCaption || 'ภาพประกอบข้อสอบ')}"><img src="${safe(curQ.imageUrl)}" alt="${safe(curQ.imageCaption || 'ภาพประกอบ')}" /><div class="exam-img-cap">🔍 ${safe(curQ.imageCaption || 'แตะเพื่อขยายดูภาพคั่น')}</div></div>` : ''}
        ${curQ.stemBottom ? `<div class="quiz-q" style="font-size:14.5px;color:var(--sky-navy)">${safe(curQ.stemBottom)}</div>` : ''}
        ${isTf ? `<div class="exam-tf-grid">${(curQ.choices || ['ถูก (True)', 'ผิด (False)']).map((ch, ci) => { let cls = ''; if (showCurReveal) cls = ci === curQ.ans ? 'ok' : ci === state.mockAnswers[safeIdx] ? 'bad' : ''; else if (state.mockAnswers[safeIdx] === ci) cls = 'picked'; return `<button type="button" class="exam-tf-btn ${cls}" data-mpick="${ci}" ${showCurReveal ? 'disabled' : ''}><span>${ci === 0 ? '✓' : '✕'}</span><span>${safe(ch)}</span></button>`; }).join('')}</div>`
          : `<div class="quiz-choices">${(curQ.choices || []).map((ch, ci) => { let cls = ''; if (showCurReveal) cls = ci === curQ.ans ? 'ok' : ci === state.mockAnswers[safeIdx] ? 'bad' : ''; else if (state.mockAnswers[safeIdx] === ci) cls = 'picked'; if (curElim[ci] && !showCurReveal) cls += ' eliminated'; return `<div class="exam-choice-row"><button type="button" class="mock-choice-pro ${cls}" data-mpick="${ci}" ${showCurReveal ? 'disabled' : ''}><span class="choice-ltr">${letters[ci] || ci + 1}</span><span>${safe(ch)}</span></button>${!showCurReveal ? `<button type="button" class="choice-elim-btn ${curElim[ci] ? 'active' : ''}" data-elim-ci="${ci}" title="ขีดฆ่าตัดตัวเลือก">✕</button>` : ''}</div>`; }).join('')}</div>`}
        ${isPractice && !showCurReveal && state.mockAnswers[safeIdx] !== undefined ? '<button type="button" class="btn-pearl btn-sm" id="checkInstantQBtn">✓ ตรวจคำตอบข้อนี้ &amp; ดูเฉลยทันที</button>' : ''}
        ${showCurReveal ? `
        <div class="mock-exp"><b>✦ เฉลยของครู:</b> ${safe(curQ.exp || '')}</div>
        <div style="display:grid;gap:9px">
          <button type="button" class="btn-pearl btn-sm" id="askSerineExplainBtn" ${state.examExplainLoading ? 'disabled' : ''}>${state.examExplainLoading ? '✦ Serine AI กำลังวิเคราะห์คำอธิบาย…' : '✦ ให้ Serine AI อธิบายว่าทำไมตอบข้อนี้'}</button>
          ${state.examExplainLoading ? '<div class="ai-scan-bar"></div>' : ''}
          ${qExplain ? `<div class="ai-explain-card"><div style="display:flex;align-items:center;gap:8px"><div class="ai-avatar" style="width:32px;height:32px"></div><div><div style="font-family:var(--font-display);font-size:13.5px;font-weight:700;color:var(--sky-navy)">Serine AI อธิบายข้อที่ ${safeIdx + 1}</div><div class="xs muted">วิเคราะห์เจาะลึกเหตุผลและจุดหลอก</div></div></div><div class="ai-exp-section"><b>1) ทำไมคำตอบนี้ถึงถูก:</b> ${safe(qExplain.whyCorrect)}</div><div class="ai-exp-section"><b>2) วิเคราะห์คำตอบ &amp; จุดหลอก:</b> ${safe(qExplain.trapAnalysis)}</div><div class="ai-exp-shortcut">✦ ทริกจำเร็ว: ${safe(qExplain.shortcut)}</div></div>` : ''}
        </div>` : ''}
        <div style="display:flex;gap:8px;margin-top:4px">${safeIdx > 0 ? '<button type="button" class="btn-ghost btn-sm" style="width:auto" id="mockPrevBtn">← ก่อนหน้า</button>' : ''}${safeIdx < quizList.length - 1 ? '<button type="button" class="btn-ghost btn-sm" style="width:auto" id="mockNextBtn">ถัดไป →</button>' : ''}${!state.mockSubmitted ? '<button type="button" class="btn-celestial btn-sm" style="flex:1;width:auto" id="mockSubmitBtn">ส่งคำตอบทั้งหมด</button>' : '<button type="button" class="btn-celestial btn-sm" style="flex:1;width:auto" id="mockResetBtn">ทำข้อสอบใหม่</button>'}</div>
      </div>
    </section>` : empty('ยังไม่มีข้อสอบที่ตรงเงื่อนไข ลองปรับตัวกรองด้านบนนะครับ')}
    <section class="hub-card"><div class="hub-card-title"><span>กราฟพัฒนาการคะแนน</span>${pill('เป้าหมาย 85%', 'warn')}</div>${tools.renderScoreChartSvg ? tools.renderScoreChartSvg(scoreHist, 85) : ''}</section>`);
}

function mistakesView() {
  const list = tools.getMistakes ? tools.getMistakes() : [];
  const activeCnt = list.filter((m) => !m.mastered).length;
  const masteredCnt = list.filter((m) => m.mastered).length;
  return learnStudioShell('mistakes', 'สมุดรวมข้อผิดอัตโนมัติ', 'ฝึกซ้ำข้อที่เคยทำผิดจนแก้จุดอ่อนสำเร็จ (ทำถูก 2 รอบ)', activeCnt ? `รอแก้ ${activeCnt} ข้อ` : 'แก้ครบแล้ว!', `
    <section class="hw-kpi-strip">
      <div class="hw-kpi gold"><div class="hw-kpi-v">${activeCnt}</div><div class="hw-kpi-l">ข้อที่รอแก้ตัว</div></div>
      <div class="hw-kpi"><div class="hw-kpi-v">${masteredCnt}</div><div class="hw-kpi-l">แก้จุดอ่อนสำเร็จ</div></div>
      <div class="hw-kpi"><div class="hw-kpi-v">+40 ★</div><div class="hw-kpi-l">รางวัลแก้ได้</div></div>
    </section>
    <div class="row-list">
      ${list.map((m) => {
        const retrying = state.mistakeRetryId === m.id;
        return `<article class="mistake-card ${m.mastered ? 'mastered' : ''}"><div class="atelier-top"><div style="display:flex;gap:6px;align-items:center;flex-wrap:wrap">${pill(m.chapter)}${pill(m.mastered ? '✦ แก้จุดอ่อนแล้ว' : `แก้ถูก ${m.streakFix}/2 รอบ`, m.mastered ? 'ok' : 'warn')}</div><span class="mistake-pips"><span class="mistake-pip ${m.streakFix >= 1 ? 'lit' : ''}"></span><span class="mistake-pip ${m.streakFix >= 2 ? 'lit' : ''}"></span></span></div><div style="font-weight:700;font-size:14px;line-height:1.45;color:var(--ink)">${safe(m.stemTop)}</div>${m.stemBottom ? `<div class="xs" style="color:var(--sky-navy);font-weight:700">${safe(m.stemBottom)}</div>` : ''}${retrying ? `<div class="quiz-choices">${(m.choices || []).map((ch, ci) => `<button type="button" class="mock-choice-pro" data-mretry-pick="${safe(m.id)}" data-mretry-ci="${ci}"><span class="choice-ltr">${['A','B','C','D'][ci] || ci + 1}</span><span>${safe(ch)}</span></button>`).join('')}</div>` : `<div class="mock-exp"><b>✦ เฉลย:</b> ${safe(m.exp)}${m.shortcut ? `<div style="margin-top:4px;color:var(--sky-navy);font-weight:700">💡 ทริก: ${safe(m.shortcut)}</div>` : ''}</div><div style="display:flex;gap:8px">${!m.mastered ? `<button type="button" class="btn-celestial btn-sm" style="flex:1;width:auto" data-mretry-open="${safe(m.id)}">⚡ ลองทำแก้ตัวข้อนี้</button>` : '<span class="xs" style="color:var(--ok-ink);font-weight:700">✓ ปลดล็อกจุดอ่อนข้อนี้เรียบร้อยแล้ว</span>'}</div>`}</article>`;
      }).join('') || empty('ยังไม่มีข้อที่ทำผิด')}
    </div>`);
}

function membershipView() {
  const d = state.data;
  const prof = tools.getMemberProfile ? tools.getMemberProfile({ nickname: d.student.full_name, memberNo: `AW-MEM-${d.student.student_code}` }) : {};
  const tierInfo = tools.computeMembershipTier ? tools.computeMembershipTier(prof.lifetimePoints) : { current: { id: 'sky', name: 'Sky Scholar', multiplier: 1.2, discountPct: 3, perks: [] }, next: null, progressPct: 50, ptsToNext: 100 };
  const rw = tools.getRewardsState ? tools.getRewardsState() : { points: 240 };
  const checkedToday = prof.lastCheckInDate === new Date().toISOString().slice(0, 10);
  return subShell('ระบบสมาชิก AreWarin Member', 'ระดับสมาชิก สิทธิประโยชน์ ตัวคูณแต้มดาว และข้อมูลส่วนตัว', `
    <section class="member-tier-card tier-${tierInfo.current.id}">
      <div style="display:flex;justify-content:space-between;align-items:center;gap:8px"><span class="cockpit-kicker">✦ ${safe(tierInfo.current.name.toUpperCase())}</span><span class="id-status-pill">คูณแต้ม ${tierInfo.current.multiplier}x · ลด ${tierInfo.current.discountPct}%</span></div>
      <div class="id-person-row">
        <div class="id-photo" aria-hidden="true"></div>
        <div style="min-width:0;flex:1">
          <div class="id-fullname">${safe(prof.nickname)}</div>
          <div style="font-size:12px;color:rgba(235,245,255,0.9);margin-top:2px">${safe(prof.school)} · ${safe(prof.grade)}</div>
          <div class="id-code-row"><span class="id-code-badge">${safe(prof.memberNo)}</span><span style="font-size:11px;color:#fce9b8;font-weight:700">สมาชิกตั้งแต่ ${safe(prof.joinedAt)}</span></div>
        </div>
      </div>
      <div class="att-bar-wrap"><div class="att-bar-track"><div class="att-bar-fill" style="width:${tierInfo.progressPct}%"></div></div><div class="att-bar-meta"><span>แต้มสะสมตลอดชีพ ${tierInfo.lifetimePoints} ★</span><span>${tierInfo.next ? `อีก ${tierInfo.ptsToNext} ★ สู่ ${tierInfo.next.name}` : 'ระดับสูงสุดแล้ว ✦'}</span></div></div>
      <div style="display:flex;gap:8px;flex-wrap:wrap"><button type="button" class="btn-gold-qr" style="flex:1;justify-content:center" id="dailyCheckInBtn" ${checkedToday ? 'disabled' : ''}>${checkedToday ? '✓ เช็กอินวันนี้แล้ว' : '✦ เช็กอินรายวัน (+15 ★)'}</button><button type="button" class="btn-pass-outline" data-go="rewards">★ ${rw.points} แต้ม ›</button></div>
    </section>
    <section class="hub-card gold-rim">
      <div class="hub-card-title"><span>สิทธิพิเศษระดับ ${safe(tierInfo.current.name)}</span>${pill('เปิดใช้แล้ว', 'ok')}</div>
      <div class="row-list">${(tierInfo.current.perks || []).map((pk) => `<div class="member-perk-row"><span class="member-perk-ico">✓</span><span>${safe(pk)}</span></div>`).join('')}</div>
      <div style="display:flex;gap:7px;margin-top:12px;flex-wrap:wrap"><button type="button" class="cal-chip gold" data-go="receipts">ใบเสร็จรับเงิน ›</button><button type="button" class="cal-chip" data-go="vault">ดาวน์โหลดชีท VIP ›</button><button type="button" class="cal-chip" data-go="rewards">คูปองส่วนลด ›</button></div>
    </section>
    <section class="hub-card">
      <div class="hub-card-title"><span>ข้อมูลส่วนตัวสมาชิก</span></div>
      <form id="memberProfileForm" style="display:grid;gap:10px">
        <div class="field" style="margin:0"><label>ชื่อ-ชื่อเล่นสมาชิก</label><input name="nickname" value="${safe(prof.nickname)}" required /></div>
        <div class="field" style="margin:0"><label>โรงเรียน</label><input name="school" value="${safe(prof.school)}" /></div>
        <div class="field" style="margin:0"><label>ระดับชั้น / สายการเรียน</label><input name="grade" value="${safe(prof.grade)}" /></div>
        <div class="field" style="margin:0"><label>เบอร์ติดต่อผู้ปกครอง</label><input name="parentPhone" value="${safe(prof.parentPhone)}" /></div>
        <button type="submit" class="btn-celestial btn-sm">บันทึกข้อมูลสมาชิก ✓</button>
      </form>
    </section>`);
}

function receiptsView() {
  const list = tools.getReceipts ? tools.getReceipts() : [];
  const totalPaid = list.reduce((s, r) => s + Number(r.total || 0), 0);
  const totalSaved = list.reduce((s, r) => s + Number(r.discount || 0), 0);
  return subShell('ระบบใบเสร็จรับเงินทางการ', 'ดูประวัติใบเสร็จ ดาวน์โหลดเป็นภาพ PNG และตรวจสอบส่วนลดคูปอง', `
    <section class="hw-kpi-strip">
      <div class="hw-kpi"><div class="hw-kpi-v">${list.length}</div><div class="hw-kpi-l">ใบเสร็จทั้งหมด</div></div>
      <div class="hw-kpi"><div class="hw-kpi-v">฿${num(totalPaid)}</div><div class="hw-kpi-l">ยอดชำระสะสม</div></div>
      <div class="hw-kpi gold"><div class="hw-kpi-v">฿${num(totalSaved)}</div><div class="hw-kpi-l">ประหยัดคูปอง</div></div>
    </section>
    <div class="row-list">${list.map((r) => `<article class="receipt-card"><div class="atelier-top"><div><span class="pulse-cat-chip sky">✦ ${safe(r.receiptNo)}</span><div class="atelier-title" style="margin-top:5px">${safe(r.item)}</div><div class="xs muted">${safe(r.date)} · ${safe(r.courseType)} · ${safe(r.method)}</div></div><span class="pay-status-chip paid">✓ ชำระแล้ว</span></div><div class="receipt-seam"></div><div style="display:grid;gap:3px;font-size:12.5px"><div class="receipt-total-row"><span class="muted">ยอดก่อนส่วนลด</span><span>฿${num(r.subtotal || r.total)}</span></div>${r.discount > 0 ? `<div class="receipt-total-row" style="color:var(--ok-ink);font-weight:700"><span>ส่วนลดคูปอง (${safe(r.couponCode)})</span><span>-฿${num(r.discount)}</span></div>` : ''}<div class="receipt-total-row" style="margin-top:3px"><strong style="color:var(--sky-navy)">ยอดชำระสุทธิ</strong><strong style="font-family:var(--font-display);font-size:18px;color:var(--sky-navy)">฿${num(r.total)}</strong></div></div><div style="display:flex;gap:8px;margin-top:2px"><button type="button" class="btn-celestial btn-sm" style="flex:1;width:auto" data-dl-receipt="${safe(r.id)}">⬇ ดาวน์โหลดใบเสร็จ (PNG)</button><button type="button" class="btn-pearl btn-sm" style="width:auto" data-copy-link="${safe(r.receiptNo)}">คัดลอกเลข</button></div></article>`).join('') || empty('ยังไม่มีใบเสร็จรับเงิน')}</div>`);
}

function rewardsView() {
  const st = tools.getRewardsState ? tools.getRewardsState() : { points: 240, streakDays: 5, quests: [] };
  const prof = tools.getMemberProfile ? tools.getMemberProfile() : { lifetimePoints: 360, lastCheckInDate: '' };
  const tierInfo = tools.computeMembershipTier ? tools.computeMembershipTier(prof.lifetimePoints) : { current: { name: 'Sky Scholar', multiplier: 1.2 } };
  const coupons = tools.getCoupons ? tools.getCoupons() : [];
  const activeCoupons = coupons.filter((c) => !c.used);
  const ledger = tools.getPointsLedger ? tools.getPointsLedger() : [];
  const shop = tools.REWARD_SHOP || [];
  const checkedToday = prof.lastCheckInDate === new Date().toISOString().slice(0, 10);
  return subShell('ระบบสะสมแต้ม & คูปองส่วนลด', `ระดับ ${tierInfo.current.name} (ตัวคูณ ${tierInfo.current.multiplier}x) · ใช้คูปองลดราคาตอนชำระเงินได้จริง`, `
    <section class="star-hero-card">
      <div style="display:flex;justify-content:space-between;align-items:center"><span class="cockpit-kicker">✦ ${safe(tierInfo.current.name.toUpperCase())} · ${tierInfo.current.multiplier}x POINTS</span><span class="ai-engine-pill live">🔥 สตรีค ${st.streakDays} วันติด</span></div>
      <div class="star-balance-row"><div><div style="font-size:11.5px;color:rgba(235,245,255,0.88)">แต้มดาวคงเหลือที่ใช้แลกได้</div><div class="star-points-num">★ ${st.points}</div></div><button type="button" class="btn-gold-qr" id="dailyCheckInBtn" ${checkedToday ? 'disabled' : ''}>${checkedToday ? '✓ เช็กอินแล้ว' : '✦ เช็กอิน +15 ★'}</button></div>
    </section>
    <section class="hub-card gold-rim">
      <div class="hub-card-title"><span>กระเป๋าคูปองส่วนลด (${activeCoupons.length} ใบพร้อมใช้)</span><button type="button" class="cal-chip gold" data-go="wallet">ใช้จ่ายค่าเรียน ›</button></div>
      <form id="claimPromoForm" style="display:flex;gap:8px;margin-bottom:12px"><input name="code" required placeholder="กรอกโค้ดส่วนลด เช่น AREWARIN150 หรือ NEWTERM300" style="min-height:42px;font-size:13px;text-transform:uppercase" /><button type="submit" class="btn-celestial btn-sm" style="white-space:nowrap;width:auto">เก็บโค้ด</button></form>
      <div class="row-list">${coupons.map((cp) => `<div class="coupon-wallet-card ${cp.used ? 'used' : ''}"><div class="atelier-top"><div><span class="pulse-cat-chip ${cp.used ? 'sky' : 'gold'}">${cp.used ? 'ใช้แล้ว ✓' : `ลดทันที ฿${cp.discount}`}</span><div class="atelier-title" style="margin-top:4px;font-size:14px">${safe(cp.title)}</div><div class="xs muted">โค้ด: <b>${safe(cp.code)}</b> · ขั้นต่ำ ฿${num(cp.minSpend || 0)} · หมดอายุ ${safe(cp.expires)}</div></div></div><div style="display:flex;gap:7px">${!cp.used ? '<button type="button" class="cal-chip gold" data-go="wallet">นำไปใช้ชำระเงิน ›</button>' : ''}<button type="button" class="cal-chip" data-copy-link="${safe(cp.code)}">คัดลอกโค้ด</button></div></div>`).join('')}</div>
    </section>
    <section class="hub-card"><div class="hub-card-title"><span>ภารกิจรายวัน (Daily Quests)</span><span class="pill warn">คูณ ${tierInfo.current.multiplier}x</span></div><div class="row-list">${(st.quests || []).map((q) => `<div class="quest-row"><div style="min-width:0"><div style="font-weight:700;font-size:13px;color:var(--ink)">${safe(q.title)}</div><div class="xs" style="color:var(--gold-deep);font-weight:700">รางวัล +${q.reward} ★</div></div>${q.claimed ? '<span class="pill ok">✓ รับแล้ว</span>' : q.done ? `<button type="button" class="cal-chip gold" data-claim-quest="${safe(q.id)}">รับ +${q.reward} ★</button>` : '<span class="pill">กำลังทำ</span>'}</div>`).join('')}</div></section>
    <section class="hub-card"><div class="hub-card-title"><span>ร้านแลกคูปอง &amp; สิทธิพิเศษ</span><span class="pill">ใช้ ★ แลกได้ทันที</span></div><div class="row-list">${shop.map((rw) => { const ok = st.points >= rw.cost; return `<div class="reward-shop-card"><div class="atelier-top"><div><span class="pulse-cat-chip gold">✦ ${safe(rw.badge)}</span><div class="atelier-title" style="margin-top:4px">${safe(rw.title)}</div><div class="xs muted">${safe(rw.desc)}</div></div></div><div style="display:flex;justify-content:space-between;align-items:center;gap:8px"><strong style="font-family:var(--font-display);font-size:15px;color:var(--gold-deep)">★ ${rw.cost} แต้ม</strong><button type="button" class="${ok ? 'btn-celestial' : 'btn-ghost'} btn-sm" style="width:auto" data-redeem-rw="${safe(rw.id)}" ${ok ? '' : 'disabled'}>${ok ? 'แลกคูปอง ✦' : 'แต้มยังไม่พอ'}</button></div></div>`; }).join('')}</div></section>
    <section class="hub-card"><div class="hub-card-title"><span>ประวัติการรับ–ใช้แต้มดาว</span>${pill(`${ledger.length} รายการ`)}</div><div class="row-list">${ledger.slice(0, 8).map((lg) => `<div class="ledger-row"><div style="min-width:0"><div style="font-weight:700;font-size:13px">${safe(lg.reason)}</div><div class="xs muted">${safe(lg.date)}</div></div><span class="ledger-delta ${lg.delta >= 0 ? 'plus' : 'minus'}">${lg.delta >= 0 ? `+${lg.delta}` : lg.delta} ★</span></div>`).join('')}</div></section>`);
}

function deckView() {
  const deck = tools.DEFAULT_FLASHCARDS || [];
  const safeIdx = ((state.deckIdx % Math.max(1, deck.length)) + Math.max(1, deck.length)) % Math.max(1, deck.length);
  const cardItem = deck[safeIdx];
  const knownCnt = Object.values(lsGet('awt_deck_known', {})).filter(Boolean).length;
  const pct = Math.round((knownCnt / Math.max(1, deck.length)) * 100);
  return learnStudioShell('deck', 'แฟลชการ์ด 3D', 'แตะการ์ดเพื่อพลิกดูสรุปจำง่าย ช่วยทบทวนแม่นขึ้น 2 เท่า', `จำได้ ${knownCnt}/${deck.length}`, `
    <section class="hub-card gold-rim">
      <div class="hub-card-title"><span>ความคืบหน้าชุดการ์ด</span>${pill(`${pct}%`, 'ok')}</div>
      <div class="prog-track" style="margin-bottom:16px"><div style="width:${pct}%"></div></div>
      ${cardItem ? `
        <div class="deck-scene" id="deckFlipArea">
          <div class="deck-card-pro ${state.deckFlipped ? 'flipped' : ''}">
            <div class="deck-face-pro">
              <div style="display:flex;justify-content:space-between;align-items:center"><span class="spot-tag" style="background:rgba(255,255,255,0.18);color:#fce9b8">✦ ${safe(cardItem.tag)}</span><span style="font-size:12px;font-weight:700;opacity:.88">ใบที่ ${safeIdx + 1} / ${deck.length}</span></div>
              <div style="font-family:var(--font-display);font-size:18px;font-weight:700;line-height:1.45">${safe(cardItem.front)}</div>
              <div style="font-size:12px;color:#fce9b8;font-weight:600">แตะที่การ์ดเพื่อพลิกดูเฉลย ↻</div>
            </div>
            <div class="deck-face-pro back">
              <div style="display:flex;justify-content:space-between;align-items:center">${pill('✦ เฉลยสรุป', 'warn')}<span class="xs muted">แตะเพื่อพลิกกลับ</span></div>
              <div style="font-size:15px;font-weight:600;line-height:1.6;color:var(--ink)">${safe(cardItem.back)}</div>
              <div class="xs" style="color:var(--gold-deep);font-weight:700">✦ ทบทวนสั้นๆ ก่อนเข้าเรียนช่วยให้จำระยะยาวได้ดีขึ้น</div>
            </div>
          </div>
        </div>
        <div style="display:grid;grid-template-columns:46px 1fr 1fr;gap:8px;margin-top:14px">
          <button type="button" class="btn-ghost btn-sm" id="deckPrevBtn" aria-label="ใบก่อนหน้า">‹</button>
          <button type="button" class="btn-pearl btn-sm" id="deckReviewBtn">ทบทวนอีก</button>
          <button type="button" class="btn-celestial btn-sm" id="deckKnowBtn">✓ จำได้แล้ว</button>
        </div>` : ''}
    </section>`);
}

function vaultView() {
  const sheets = tools.getStudySheets ? tools.getStudySheets() : [];
  const prof = tools.getMemberProfile ? tools.getMemberProfile() : { lifetimePoints: 360 };
  const tierInfo = tools.computeMembershipTier ? tools.computeMembershipTier(prof.lifetimePoints) : { current: { id: 'sky' } };
  const vf = state.vaultFilter || 'ALL';
  const q = String(state.sheetSearch || '').trim().toLowerCase();
  const filtered = sheets.filter((s) => {
    if (vf === 'FAV' && !s.fav) return false;
    if (vf === 'DONE' && !s.downloaded) return false;
    if (['PDF', 'SLIDE', 'VIDEO'].includes(vf) && s.kind !== vf) return false;
    if (q && !`${s.title} ${s.chapter} ${s.summary}`.toLowerCase().includes(q)) return false;
    return true;
  });
  const dlCnt = sheets.filter((s) => s.downloaded).length;
  return learnStudioShell('vault', 'ระบบดาวน์โหลดชีทเรียน', 'ค้นหา ดาวน์โหลดเอกสารสรุปลงเครื่องจริง พร้อมปลดล็อกชีทพิเศษตามระดับสมาชิก', `โหลดแล้ว ${dlCnt}/${sheets.length}`, `
    <div class="sheet-search-bar"><input id="sheetSearchInput" value="${safe(state.sheetSearch || '')}" placeholder="🔍 ค้นหาชื่อชีทหรือบทเรียน เช่น DNA, ภูมิคุ้มกัน…" style="min-height:42px;font-size:13.5px" /></div>
    <div class="vault-filter-bar">${[['ALL', 'ทั้งหมด'], ['PDF', 'PDF ชีทสรุป'], ['SLIDE', 'สไลด์'], ['VIDEO', 'คลิป'], ['FAV', '★ โปรด'], ['DONE', '✓ โหลดแล้ว']].map(([k, lbl]) => `<button type="button" class="vault-chip ${vf === k ? 'active' : ''}" data-vfilter="${k}">${lbl}</button>`).join('')}</div>
    <div class="row-list">${filtered.map((s) => {
      const isVip = s.tierReq === 'sky', unlocked = !isVip || tierInfo.current.id !== 'pearl';
      return `<article class="sheet-dl-card ${isVip ? 'vip' : ''}"><div class="atelier-top"><div style="display:flex;align-items:center;gap:10px;min-width:0"><span class="vault-badge ${s.kind.toLowerCase()}">${safe(s.kind)}</span><div style="min-width:0"><div style="display:flex;gap:5px;flex-wrap:wrap;align-items:center"><span class="xs" style="color:var(--sky-deep);font-weight:700">${safe(s.chapter)} · ${safe(s.pages)} · ${safe(s.size)}</span>${isVip ? '<span class="pulse-cat-chip gold" style="padding:1px 7px;font-size:9.5px">✦ สมาชิก Sky+</span>' : ''}</div><div style="font-weight:700;font-size:13.5px;color:var(--ink);margin-top:2px">${safe(s.title)}</div></div></div><button type="button" class="news-mini-btn ${s.fav ? 'active' : ''}" style="padding:4px 9px" data-sheet-fav="${safe(s.id)}">${s.fav ? '★' : '☆'}</button></div><div class="xs muted" style="line-height:1.55">${safe(s.summary)}</div><div style="display:flex;justify-content:space-between;align-items:center;gap:8px"><span class="xs muted">ดาวน์โหลดแล้ว ${s.downloads} ครั้ง ${s.downloaded ? '· ✓ อยู่ในเครื่องแล้ว' : ''}</span><button type="button" class="${unlocked ? 'btn-celestial' : 'btn-ghost'} btn-sm" style="width:auto" data-dl-sheet="${safe(s.id)}" ${unlocked ? '' : 'disabled'}>${unlocked ? '⬇ ดาวน์โหลดชีท' : '🔒 อัปเกรดเป็น Sky+'}</button></div></article>`;
    }).join('') || empty('ไม่พบชีทเรียนที่ค้นหา')}</div>`);
}

function focusView() {
  const fTotal = state.focusMins * 60, fR = 78, fCirc = 2 * Math.PI * fR, fDash = fCirc * (1 - state.focusLeft / Math.max(1, fTotal));
  const focusToday = lsGet('awt_focus_' + todayKey, 0);
  return learnStudioShell('focus', 'โหมดโฟกัสทบทวน', 'จับเวลาอ่านหนังสือแบบ Pomodoro สะสมสถิติรายวัน', `วันนี้ ${focusToday} น.`, `
    <section class="focus-zen-card">
      <div class="focus-presets">${[15, 25, 45].map((mins) => `<button type="button" class="focus-preset ${state.focusMins === mins ? 'active' : ''}" data-focus-min="${mins}">${mins} นาที</button>`).join('')}</div>
      <div class="focus-zen-ring">
        <svg class="focus-zen-svg" viewBox="0 0 186 186"><defs><linearGradient id="focusRingGrad" x1="0%" y1="0%" x2="100%" y2="100%"><stop offset="0%" stop-color="#173f88"/><stop offset="55%" stop-color="#4e9ef5"/><stop offset="100%" stop-color="#e5b961"/></linearGradient></defs><circle cx="93" cy="93" r="${fR}" fill="none" stroke="#dcebfc" stroke-width="10"/><circle cx="93" cy="93" r="${fR}" fill="none" stroke="url(#focusRingGrad)" stroke-width="10" stroke-linecap="round" stroke-dasharray="${fCirc.toFixed(1)}" stroke-dashoffset="${fDash.toFixed(1)}" id="focusRingArc"/></svg>
        <div><div class="focus-zen-clock" id="focusTimeTxt">${formatClockSec(state.focusLeft)}</div><div class="focus-zen-status">${state.focusRunning ? '✦ กำลังโฟกัสอยู่' : 'พร้อมทบทวนบทเรียน'}</div></div>
      </div>
      <div class="xs muted" style="max-width:260px;line-height:1.5">อ่านจบครบ 1 รอบพักสายตา 5 นาที แล้วกลับมาเก็บแฟลชการ์ดต่อช่วยให้จำแม่นขึ้น</div>
      <div style="display:flex;gap:9px;width:100%"><button type="button" class="btn-celestial" style="flex:1;width:auto" id="focusToggleBtn">${state.focusRunning ? 'พักจับเวลา' : 'เริ่มจับเวลาโฟกัส'}</button><button type="button" class="btn-ghost" id="focusResetBtn" style="width:auto;flex:0 0 auto;padding:0 18px;white-space:nowrap">รีเซ็ต</button></div>
    </section>`);
}

function walletView() {
  const d = state.data;
  const unpaidTotal = d.invoices.filter((i) => i.status === 'unpaid').reduce((s, i) => s + Number(i.amount || 0), 0);
  const paidTotal = d.invoices.filter((i) => i.status === 'paid').reduce((s, i) => s + Number(i.amount || 0), 0);
  return subShell('กระเป๋าค่าเรียน & PromptPay QR', 'สแกนจ่ายพร้อมเพย์ล็อกยอดอัตโนมัติ พร้อมประวัติใบเสร็จ', `
    <section class="hub-card gold-rim">
      <div class="wallet-summary">
        <div class="wallet-cell"><div class="xs muted">รอชำระทั้งหมด</div><div class="wallet-v">฿${num(unpaidTotal)}</div></div>
        <div class="wallet-cell paid"><div class="xs muted">ชำระเรียบร้อยแล้ว</div><div class="wallet-v">฿${num(paidTotal)}</div></div>
      </div>
      <div class="row-list">${d.invoices.map((i) => `<div class="row-item"><div><div style="font-weight:800;font-size:15px">฿${num(i.amount)}</div><div class="xs muted">ครบกำหนด ${dateTh(i.due_date + 'T12:00:00+07:00')}</div></div><div style="display:flex;align-items:center;gap:6px">${i.status === 'unpaid' ? `<button type="button" class="cal-chip gold" data-pay-qr="${safe(i.id)}">จ่ายด้วย QR</button>` : ''}${pill(i.status === 'paid' ? 'ชำระแล้ว' : i.status === 'void' ? 'ยกเลิก' : 'รอชำระ', i.status === 'paid' ? 'ok' : i.status === 'unpaid' ? 'warn' : 'grey')}</div></div>`).join('') || empty('ยังไม่มีรายการค่าเรียน')}</div>
    </section>`);
}

function leaveView() {
  const d = state.data;
  const upcoming = d.sessions.filter((s) => s.status === 'scheduled' && new Date(s.starts_at) > new Date());
  return subShell('แจ้งลา & จองสล็อตชดเชย', 'ยื่นคำร้องลาและเลือกช่วงเวลาที่สะดวกเรียนชดเชย', `
    <section class="hub-card gold-rim">
      ${upcoming.length ? `<form id="leaveForm">
        <div class="field"><label>เลือกคลาสที่จะลา</label><select name="sessionId" required>${upcoming.map((s) => `<option value="${safe(s.id)}">${dateTh(s.starts_at)} ${timeTh(s.starts_at)} น. — ${safe(s.topic)}</option>`).join('')}</select></div>
        <div class="field"><label>เหตุผลด่วน</label><div class="chip-wrap" style="margin-bottom:8px">${LEAVE_REASONS.map((r) => `<button type="button" class="quick-chip" data-leave-preset="${safe(r)}">${r}</button>`).join('')}</div><textarea name="reason" id="leaveReasonInput" minlength="3" maxlength="1000" required placeholder="พิมพ์เหตุผลการลา…"></textarea></div>
        <div class="field"><label>จองสล็อตเรียนชดเชยที่เปิดว่าง</label><div class="slot-grid">${(tools.DEFAULT_MAKEUP_SLOTS || []).map((slot) => { const t = `${slot.day} ${slot.time}`; return `<button type="button" class="slot-card ${state.leaveMakeup === t ? 'active' : ''}" data-makeup-slot="${safe(t)}"><div style="font-weight:700;font-size:13px">${safe(slot.day)}</div><div class="xs muted">${safe(slot.time)}</div><div class="xs" style="font-weight:700">✦ ${safe(slot.seats)}</div></button>`; }).join('')}</div></div>
        <button type="submit" class="btn-celestial">ส่งคำร้องลา &amp; จองชดเชย ↗</button>
      </form>` : empty('ไม่มีคลาสในอนาคตที่สามารถแจ้งลาได้')}
    </section>
    <section class="hub-card">
      <div class="hub-card-title"><span>ติดตามสถานะคำร้องลา</span></div>
      <div class="row-list">${d.leave.map((l) => { const ok = l.status === 'approved', fail = l.status === 'rejected'; return `<div class="atelier-item ${ok ? '' : 'gold-tint'}"><div class="atelier-top"><div><div class="atelier-title">${safe(d.sessions.find((s) => s.id === l.session_id)?.topic || 'คลาสเรียน')}</div><div class="xs muted">${dateTh(l.created_at)} · ${safe(l.reason)}</div></div>${pill(l.status === 'pending' ? 'รอครูตรวจ' : ok ? 'รับทราบแล้ว' : 'ไม่อนุมัติ', l.status === 'pending' ? 'warn' : ok ? 'ok' : 'danger')}</div><div class="stepper"><div class="step-node done"><span class="step-pip"></span>ส่งคำร้อง</div><div class="step-node ${l.status === 'pending' ? 'current' : 'done'}"><span class="step-pip"></span>ครูตรวจ</div><div class="step-node ${ok ? 'done' : fail ? 'fail' : ''}"><span class="step-pip"></span>${fail ? 'ไม่อนุมัติ' : 'รับทราบ'}</div></div></div>`; }).join('') || empty('ยังไม่เคยแจ้งลา')}</div>
    </section>`);
}

function plannerView() {
  const planner = lsGet('awt_planner', tools.DEFAULT_PLANNER || []);
  const exams = tools.DEFAULT_EXAMS || [];
  const doneCnt = planner.filter((p) => p.done).length;
  return subShell('แผนเตรียมสอบ & นับถอยหลัง', 'ตั้งเป้าสนามสอบจริงและติ๊กเช็กเป้าหมายรายสัปดาห์', `
    <section class="hub-card gold-rim"><div class="hub-card-title"><span>สนามสอบเป้าหมาย</span></div><div class="row-list">${exams.map((ex) => `<div class="exam-card"><div style="flex:1"><div style="font-family:var(--font-display);font-weight:700;font-size:15px">${safe(ex.title)}</div><div class="xs muted">สอบ ${dateTh(ex.date + 'T09:00:00+07:00')} · เป้า ${ex.targetScore}%</div><div class="prog-track"><div style="width:${Math.min(100, Math.round((ex.currentEst / ex.targetScore) * 100))}%"></div></div></div><div class="exam-days"><div class="exam-days-num">${daysUntilDate(ex.date)}</div><div class="exam-days-lbl">วัน</div></div></div>`).join('')}</div></section>
    <section class="hub-card"><div class="hub-card-title"><span>เช็กลิสต์สัปดาห์นี้</span>${pill(`${doneCnt}/${planner.length}`, 'ok')}</div><div class="row-list" style="margin-bottom:12px">${planner.map((p) => `<div class="plan-row ${p.done ? 'done' : ''}" data-plan-toggle="${safe(p.id)}"><div style="display:flex;align-items:center;gap:10px"><span class="plan-check">${p.done ? '✓' : ''}</span><span class="plan-text small" style="font-weight:600">${safe(p.text)}</span></div>${pill(p.tag, p.tag === 'เร่งด่วน' ? 'warn' : '')}</div>`).join('')}</div><form id="addPlanForm" style="display:flex;gap:8px"><input name="task" required placeholder="เพิ่มเป้าหมายอ่านหนังสือ…" style="min-height:40px;font-size:13px" /><button type="submit" class="btn-celestial btn-sm">เพิ่ม</button></form></section>`);
}

function badgesView() {
  const d = state.data;
  const presentCnt = d.attendance.filter((a) => a.status === 'present').length;
  const rate = d.attendance.length ? Math.round((presentCnt / d.attendance.length) * 100) : 100;
  const focusToday = lsGet('awt_focus_' + todayKey, 0);
  const quizBest = lsGet('awt_quiz_best', 0);
  const badges = tools.computeBadges ? tools.computeBadges({ attendRate: rate, presentCount: presentCnt, focusMins: focusToday, quizBest, hasNoAbsent: !d.attendance.some((a) => a.status === 'absent') }) : [];
  return subShell('เหรียญความขยัน (Scholar Badges)', 'ปลดล็อกเหรียญอัตโนมัติจากสถิติการเรียนจริง', `
    <section class="hub-card gold-rim"><div class="hub-card-title"><span>ความสำเร็จของฉัน</span>${pill(`${badges.filter((b) => b.unlocked).length}/${badges.length} เหรียญ`, 'warn')}</div><div class="badge-grid">${badges.map((b) => `<div class="badge-card ${b.unlocked ? '' : 'locked'}"><div class="badge-icon">${b.icon}</div><div style="min-width:0"><div style="font-weight:700;font-size:12.5px">${safe(b.title)}</div><div class="xs muted">${safe(b.desc)}</div></div></div>`).join('')}</div></section>`);
}

function announcementsView() {
  const newsItems = enrichNews(state.data.announcements);
  const unreadCnt = newsItems.filter((n) => !n.read).length;
  const nf = state.newsFilter || 'ALL';
  const filtered = nf === 'ALL' ? newsItems : nf === 'SAVED' ? newsItems.filter((n) => n.bookmarked) : newsItems.filter((n) => n.cat === nf);
  return subShell('วันนี้ที่ AreWarin & ประกาศ', 'ข่าวสาร ชีทอัปเดต ผลสอบ และกิจกรรมจากครูผู้สอน', `
    <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap">
      <div class="vault-filter-bar">${[['ALL', 'ทั้งหมด'], ['study', 'ชีทเรียน'], ['score', 'ผลสอบ'], ['slot', 'ติวเสริม'], ['SAVED', '★ บันทึกไว้']].map(([k, lbl]) => `<button type="button" class="vault-chip ${nf === k ? 'active' : ''}" data-nfilter="${k}">${lbl}</button>`).join('')}</div>
      ${unreadCnt > 0 ? `<button type="button" class="cal-chip gold" id="markAllNewsBtn">✓ อ่านทั้งหมด (${unreadCnt})</button>` : ''}
    </div>
    <div class="row-list">${filtered.map((n) => `
      <article class="news-card-pro ${n.pinned ? 'pinned' : ''}">
        <div class="pulse-feat-top"><span class="pulse-cat-chip ${n.tone}">${n.pinned ? '✦ ' : ''}${safe(n.catLabel)}</span><span class="pulse-time">${!n.read ? '<span class="pulse-unread-dot"></span>' : ''}${safe(n.date)}</span></div>
        <div class="atelier-title" style="font-size:15px">${safe(n.title)}</div>
        <div class="small" style="color:var(--ink-2);white-space:pre-wrap;line-height:1.65">${safe(n.body)}</div>
        <div class="news-card-foot">
          <div style="display:flex;gap:6px;flex-wrap:wrap">
            <button type="button" class="news-mini-btn ${n.bookmarked ? 'active' : ''}" data-nbookmark="${safe(n.id)}">${n.bookmarked ? '★ บันทึกแล้ว' : '☆ บันทึกไว้'}</button>
            <button type="button" class="news-mini-btn ${n.read ? 'ok' : ''}" data-nread="${safe(n.id)}">${n.read ? '✓ รับทราบแล้ว' : 'กดรับทราบ'}</button>
          </div>
          <button type="button" class="pulse-action-tag" data-news-jump="${n.actionGo}" data-news-mark="${safe(n.id)}">${n.actionLabel}</button>
        </div>
      </article>`).join('') || empty('ยังไม่มีประกาศในหมวดที่เลือก')}</div>`);
}

function lineCenterView() {
  const d = state.data;
  const hasCourse = d.enrollments.length > 0;
  const alertsActive = hasCourse && (state.authKind !== 'line' || d.notificationsEnabled);
  return subShell('ศูนย์แจ้งเตือน LINE OA', 'สงวนสิทธิ์เฉพาะนักเรียนที่ลงทะเบียนคอร์สเรียนแล้วเท่านั้น', `
    <section class="hub-card gold-rim">
      <div class="hub-card-title"><span>สถานะแจ้งเตือน</span>${pill(hasCourse ? (alertsActive ? 'เปิดใช้งาน' : 'ปิดชั่วคราว') : 'เฉพาะผู้ลงคอร์ส', hasCourse && alertsActive ? 'ok' : 'warn')}</div>
      <div class="alert-matrix">${['การ์ดสรุปบันทึกเวลาเรียนหลังจบคลาส', 'เตือนก่อนเริ่มเรียนล่วงหน้า 1 วัน และ 1 ชั่วโมง', 'เตือนชั่วโมงใกล้หมด ≤ 4 ชม. พร้อมปุ่มต่อคอร์ส', 'แจ้งค่าเรียนและรายงานผู้ปกครองรายเดือน'].map((l) => `<div class="alert-row"><span>${l}</span><span class="alert-state ${alertsActive ? '' : 'off'}"><span class="alert-dot"></span>${alertsActive ? 'พร้อมส่ง' : 'ปิด'}</span></div>`).join('')}</div>
      ${!hasCourse ? `<a class="btn-pearl" href="${safe(enrollLink)}" target="_blank" rel="noopener">ไปหน้าสมัครเรียน / ลงคอร์ส ↗</a>` : state.authKind === 'line' ? `<button type="button" class="${d.notificationsEnabled ? 'btn-pearl' : 'btn-line'}" id="toggleNotifyBtn">${d.notificationsEnabled ? 'ปิดแจ้งเตือนชั่วคราว' : 'เปิดรับการ์ดแจ้งเตือน LINE'}</button>` : `<a class="btn-line" href="${safe(liffDirectUrl || friendUrl)}" target="_blank" rel="noopener">เปิดเชื่อม LINE OA ↗</a>`}
    </section>`);
}

function profileView() {
  const d = state.data;
  const totalRemain = round2(d.enrollments.reduce((s, e) => s + Number(e.remaining_hours || 0), 0));
  const presentCnt = d.attendance.filter((a) => a.status === 'present').length;
  const rate = d.attendance.length ? Math.round((presentCnt / d.attendance.length) * 100) : 100;
  const passQr = tools.renderQrSvg ? tools.renderQrSvg(`AWT-PASS|${d.student.student_code}|${d.student.id}`, { size: 172, quiet: 2, fg: '#122854', bg: '#ffffff' }) : '';
  const memProf = tools.getMemberProfile ? tools.getMemberProfile({ nickname: d.student.full_name, memberNo: `AW-MEM-${d.student.student_code}` }) : { lifetimePoints: 360 };
  const tierInfo = tools.computeMembershipTier ? tools.computeMembershipTier(memProf.lifetimePoints) : { current: { name: 'Sky Scholar', multiplier: 1.2 }, next: { name: 'Sapphire VIP' }, progressPct: 48, ptsToNext: 340 };
  const rw = tools.getRewardsState ? tools.getRewardsState() : { points: 240, streakDays: 5 };
  const recCnt = (tools.getReceipts ? tools.getReceipts() : []).length;
  const cpCnt = (tools.getCoupons ? tools.getCoupons() : []).filter((c) => !c.used).length;
  const savedFacGoal = tools.getSavedFacultyGoal ? tools.getSavedFacultyGoal() : null;
  return subShell('บัตรนักเรียนดิจิทัล 3D', 'AreWarin Royal Scholar Pass · เอียงการ์ดเพื่อชมแสงโฮโลแกรม & สแกนเช็กชื่อหน้าห้องเรียน', `
    <section class="id-card-pro pass-v3-card" id="holoIdCard">
      <div class="id-card-upper">
        <div class="pass-holo-foil" aria-hidden="true"></div>
        <div class="pass-v3-watermark" aria-hidden="true">AREWARIN</div>
        <div class="id-brand-row">
          <span class="id-brand-mark">✦ AREWARIN ACADEMY PASS</span>
          <span class="id-status-pill"><span class="live-pulse"></span> ${d.enrollments.length ? 'ACTIVE' : 'PENDING'}</span>
        </div>
        <div class="id-person-row">
          <div class="id-photo" aria-hidden="true"></div>
          <div style="min-width:0;flex:1">
            <div class="id-fullname">${safe(d.student.full_name)}</div>
            <div style="font-size:12px;color:rgba(235,245,255,0.9);margin-top:2px">${safe(memProf.school || (d.enrollments.length ? `ลงทะเบียน ${d.enrollments.length} คอร์สเรียน` : 'ยังไม่ได้ลงทะเบียนคอร์ส'))}</div>
            <div class="id-code-row">
              <span class="id-code-badge">ID ${safe(d.student.student_code)}</span>
              <button type="button" class="id-copy-btn" id="idCopyBtn">คัดลอกรหัส</button>
            </div>
          </div>
        </div>
        <div class="id-card-badges-bar">
          <span class="id-tier-chip">✦ ${safe(tierInfo.current.name.toUpperCase())} · ${tierInfo.current.multiplier}x</span>
          <span class="id-tier-chip">★ ${rw.points} แต้ม</span>
          ${savedFacGoal ? `<span class="id-tier-chip">${safe(savedFacGoal.icon)} เป้า: ${safe(savedFacGoal.short)}</span>` : ''}
        </div>
        <div class="pass-v3-tier-meter">
          <div class="pass-v3-tier-top">
            <span>👑 ความคืบหน้าระดับสมาชิก</span>
            <span>${tierInfo.next ? `อีก ${tierInfo.ptsToNext} ★ สู่ ${safe(tierInfo.next.name)}` : 'ระดับสูงสุดแล้ว ✦'}</span>
          </div>
          <div class="pass-v3-tier-track"><i style="width:${Math.max(12, tierInfo.progressPct || 48)}%"></i></div>
        </div>
        <div class="id-meta-grid">
          <div class="id-meta-cell"><div class="id-meta-v">${num(totalRemain)} ชม.</div><div class="id-meta-l">คงเหลือ</div></div>
          <div class="id-meta-cell"><div class="id-meta-v">${rate}%</div><div class="id-meta-l">เข้าเรียน</div></div>
          <div class="id-meta-cell"><div class="id-meta-v">${d.enrollments.length} คอร์ส</div><div class="id-meta-l">กำลังเรียน</div></div>
        </div>
      </div>
      <div class="pass-v3-notch" aria-hidden="true"><span class="pass-v3-dash"></span></div>
      <div class="id-qr-lower">
        <div class="xs muted" style="font-weight:700">✦ สแกน Smart QR เพื่อเช็กชื่อเข้าห้องเรียนอัตโนมัติ</div>
        <div class="pass-v3-qr-stage">
          <div class="pass-v3-scanline" aria-hidden="true"></div>
          ${passQr}
        </div>
        <div style="display:flex;gap:8px;width:100%">
          <button type="button" class="btn-celestial btn-sm" style="flex:1;width:auto" id="profPassQrBtn">${ico('qr', 'ico ico-sm')} ขยาย QR เต็มจอ</button>
          <button type="button" class="btn-pearl btn-sm" style="width:auto;white-space:nowrap" id="profReportBtn">ใบสรุป PNG ⬇</button>
        </div>
      </div>
    </section>

    <section style="display:grid;gap:9px" aria-label="คลังสมาชิกและเอกสาร">
      <div class="v3-carousel-head">
        <span class="v3-carousel-title"><span class="cat-dot"></span> คลังสมาชิก &amp; เอกสารส่วนตัว</span>
        <span class="xs muted">แตะเพื่อเปิด ›</span>
      </div>
      <div class="pass-v3-vault-grid">
        <button type="button" class="pass-v3-gem gem-gold" data-go="membership">
          <div class="pass-v3-gem-top"><span class="pass-v3-gem-ico">👑</span><span class="pill warn" style="font-size:10px">${tierInfo.current.multiplier}x ★</span></div>
          <div><div class="pass-v3-gem-title">ระบบสมาชิก VIP</div><div class="pass-v3-gem-sub">${safe(tierInfo.current.name)}</div></div>
        </button>
        <button type="button" class="pass-v3-gem gem-sky" data-go="receipts">
          <div class="pass-v3-gem-top"><span class="pass-v3-gem-ico">🧾</span><span class="pill" style="font-size:10px">${recCnt} ฉบับ</span></div>
          <div><div class="pass-v3-gem-title">ใบเสร็จดิจิทัล</div><div class="pass-v3-gem-sub">บันทึกเป็นภาพ PNG</div></div>
        </button>
        <button type="button" class="pass-v3-gem gem-mint" data-go="rewards">
          <div class="pass-v3-gem-top"><span class="pass-v3-gem-ico">🎟</span><span class="pill ok" style="font-size:10px">${cpCnt} ใบ</span></div>
          <div><div class="pass-v3-gem-title">แต้ม &amp; คูปอง</div><div class="pass-v3-gem-sub">★ ${rw.points} แต้มสะสม</div></div>
        </button>
        <button type="button" class="pass-v3-gem gem-royal" data-go="badges">
          <div class="pass-v3-gem-top"><span class="pass-v3-gem-ico">🏅</span><span class="pill" style="font-size:10px">🔥 ${rw.streakDays || 5} วัน</span></div>
          <div><div class="pass-v3-gem-title">เหรียญความขยัน</div><div class="pass-v3-gem-sub">สถิติ &amp; ประวัติเรียน</div></div>
        </button>
      </div>
    </section>

    <section class="hub-card gold-rim">
      <div class="hub-card-title"><span>คอร์สที่ผูกกับบัตรนี้</span><button type="button" class="cal-chip" data-go="attendance">ดูประวัติเรียน ›</button></div>
      <div style="display:grid;gap:9px">
        ${d.enrollments.map((e) => {
          const pct = Math.max(8, Math.min(100, Math.round((Number(e.remaining_hours || 0) / Math.max(1, Number(e.purchased_hours || 1))) * 100)));
          const used = Math.max(0, round2(Number(e.purchased_hours || 0) - Number(e.remaining_hours || 0)));
          return `
          <div class="pass-v3-course-strip">
            <div class="pass-v3-course-top">
              <div style="min-width:0">
                <div style="font-weight:700;font-size:13.5px;color:var(--ink)">${safe(courseNameOf(e.course_id))}</div>
                <div class="xs muted">แพ็กเกจทั้งหมด ${num(e.purchased_hours)} ชม. · ใช้ไปแล้ว ${num(used)} ชม.</div>
              </div>
              ${pill(`เหลือ ${num(e.remaining_hours)} ชม.`, Number(e.remaining_hours || 0) <= 4 ? 'warn' : 'ok')}
            </div>
            <div class="prog-track ${Number(e.remaining_hours || 0) <= 4 ? 'warn' : ''}"><div style="width:${pct}%"></div></div>
          </div>`;
        }).join('') || empty('ยังไม่มีคอร์สที่ลงทะเบียน')}
      </div>
    </section>

    <section class="hub-card">
      <div class="hub-card-title"><span>การตั้งค่าและบัญชี</span></div>
      <div style="display:grid;gap:9px">
        <button type="button" class="btn-ghost" data-go="lineCenter">ตั้งค่าการแจ้งเตือน LINE OA ›</button>
        <a class="btn-pearl" href="${safe(enrollLink)}" target="_blank" rel="noopener">สมัครคอร์สเรียนเพิ่มเติม ↗</a>
        <button type="button" class="btn-ghost" id="logoutBtn">ออกจากระบบ</button>
      </div>
    </section>`);
}

function downloadStudentReport() {
  if (!tools.downloadParentReportPng) return;
  const d = state.data;
  const presentCnt = d.attendance.filter((a) => a.status === 'present').length;
  const rate = d.attendance.length ? Math.round((presentCnt / d.attendance.length) * 100) : 100;
  const usedHours = round2(d.enrollments.reduce((s, e) => s + Math.max(0, Number(e.purchased_hours || 0) - Number(e.remaining_hours || 0)), 0));
  const remainHours = round2(d.enrollments.reduce((s, e) => s + Number(e.remaining_hours || 0), 0));
  const badges = tools.computeBadges ? tools.computeBadges({ attendRate: rate, presentCount: presentCnt, focusMins: lsGet('awt_focus_' + todayKey, 0), quizBest: lsGet('awt_quiz_best', 0), hasNoAbsent: !d.attendance.some((a) => a.status === 'absent') }).filter((b) => b.unlocked) : [];
  tools.downloadParentReportPng({
    studentName: d.student.full_name,
    studentCode: d.student.student_code,
    monthLabel: new Intl.DateTimeFormat('th-TH', { month: 'long', year: 'numeric' }).format(new Date()),
    attendRate: rate,
    usedHours,
    remainHours,
    courses: d.enrollments.map((e) => ({ name: courseNameOf(e.course_id), remain: e.remaining_hours, purchased: e.purchased_hours })),
    badges
  });
  notify('ดาวน์โหลดภาพใบสรุปผลผู้ปกครอง (PNG) แล้ว ✦');
}

function facultyView() {
  const savedGoal = tools.getSavedFacultyGoal ? tools.getSavedFacultyGoal() : null;
  const hist = Array.isArray(state.facultyHistory) ? state.facultyHistory : [];
  const adaptive = tools.computeAdaptiveFacultyState
    ? tools.computeAdaptiveFacultyState(hist, tools.DEFAULT_SKILLS || [], state.facultyNote || '')
    : { stepNumber: 1, totalSteps: 4, isComplete: false, confidencePct: 35, currentQuestion: null, lastReaction: '', liveTop3: [] };
  const q = adaptive.currentQuestion;
  const res = state.facultyResult;

  return learnStudioShell('faculty', 'ค้นหาคณะที่ใช่ด้วย AI', 'Serine AI ค่อยๆ ถามทีละข้อและปรับคำถามตามตัวตนของคุณแบบเรียลไทม์', savedGoal ? `เป้า: ${savedGoal.short}` : `ขั้นที่ ${adaptive.isComplete ? 4 : adaptive.stepNumber}/4`, `
    <section class="fac-live-radar">
      <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap">
        <span class="cockpit-kicker">✦ ADAPTIVE AI INTERVIEW · ${adaptive.isComplete ? 'วิเคราะห์ครบ 4 ขั้นแล้ว' : `ขั้นที่ ${adaptive.stepNumber} / ${adaptive.totalSteps}`}</span>
        <span class="id-status-pill">ความแม่นยำ ${adaptive.confidencePct}%</span>
      </div>
      <div class="fac-steps-track" aria-label="ความคืบหน้าการสัมภาษณ์">
        ${[0, 1, 2, 3].map((idx) => `<div class="fac-step-seg ${idx < hist.length ? 'done' : idx === hist.length && !adaptive.isComplete ? 'current' : ''}"></div>`).join('')}
      </div>
      <div class="fac-live-bars">
        <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:2px">
          <span style="font-size:10.5px;font-weight:800;color:#fce9b8;letter-spacing:0.03em">📡 แนวโน้มคณะนำแบบเรียลไทม์ (ปรับทุกคำตอบ)</span>
          ${savedGoal ? `<span style="font-size:10px;font-weight:700;color:rgba(232,243,255,0.85)">เป้า: ${safe(savedGoal.icon)} ${safe(savedGoal.short)}</span>` : ''}
        </div>
        ${(adaptive.liveTop3 || []).map((f, fi) => `
          <div class="fac-bar-row ${fi === 0 ? 'top1' : ''}">
            <div class="fac-bar-meta"><span>${safe(f.icon)}</span><span>${safe(f.name)}</span></div>
            <div class="fac-bar-pct">${f.matchPct}%</div>
            <div class="fac-bar-track"><div class="fac-bar-fill" style="width:${f.matchPct}%"></div></div>
          </div>`).join('')}
      </div>
    </section>

    <section class="fac-ai-bubble">
      <div class="v3-ai-orb-wrap" style="width:42px;height:42px"><div class="ai-avatar"></div></div>
      <div style="flex:1;min-width:0">
        <div class="xs" style="font-weight:800;color:var(--gold-deep);margin-bottom:3px">✦ Serine AI · ${adaptive.isComplete ? 'พร้อมสรุปผลลึกแล้ว' : safe(q?.stepLabel || 'กำลังวิเคราะห์ตัวตน')}</div>
        <div class="fac-ai-text">${safe(adaptive.lastReaction)}</div>
      </div>
    </section>

    ${hist.length ? `<div class="fac-trail" aria-label="เส้นทางคำตอบของคุณ">${hist.map((h, hi) => `<span class="fac-trail-chip">${hi + 1}. ${safe(h.optIcon || '✦')} ${safe(h.optLabel)}</span>`).join('')}</div>` : ''}

    ${!adaptive.isComplete && q ? `
    <section class="fac-stage-card">
      <div style="display:flex;justify-content:space-between;align-items:center;gap:6px">
        <span class="pulse-cat-chip sky">คำถามปรับเฉพาะคุณ · ข้อที่ ${adaptive.stepNumber}/${adaptive.totalSteps}</span>
        <span class="xs muted">${safe(q.stepLabel)}</span>
      </div>
      <div class="fac-stage-title">${safe(q.title)}</div>
      <div class="xs muted" style="margin-top:-6px">${safe(q.subtitle || 'แตะเลือก 1 ข้อเพื่อเปิดคำถามถัดไปที่ปรับตามตัวตนของคุณ')}</div>
      <div class="fac-choice-list">
        ${q.options.map((opt) => `
          <button type="button" class="fac-choice-tile" data-fq-pick="${safe(q.id)}" data-fq-opt="${safe(opt.id)}">
            <span class="fac-choice-ico">${safe(opt.icon || '✦')}</span>
            <div style="flex:1;min-width:0">
              <div class="fac-choice-label">${safe(opt.label)}</div>
              <div class="fac-choice-desc">${safe(opt.desc || '')}</div>
            </div>
            <span style="font-size:18px;color:var(--sky);font-weight:700">›</span>
          </button>`).join('')}
      </div>
      <div class="fac-stage-nav">
        ${hist.length ? '<button type="button" class="cal-chip" id="facBackBtn">← ย้อน 1 ข้อ</button>' : '<span class="xs muted">แต่ละคนจะได้ชุดคำถามต่างกันตามคำตอบ</span>'}
        ${hist.length ? '<button type="button" class="cal-chip gold" id="facRestartBtn">↻ เริ่มใหม่</button>' : ''}
      </div>
    </section>` : `
    <section class="fac-stage-card">
      <div style="display:flex;justify-content:space-between;align-items:center;gap:6px">
        <span class="pulse-cat-chip mint">✓ สัมภาษณ์ครบ 4 ขั้นแล้ว</span>
        <div style="display:flex;gap:6px">
          <button type="button" class="cal-chip" id="facBackBtn">← แก้ข้อล่าสุด</button>
          <button type="button" class="cal-chip gold" id="facRestartBtn">↻ ลองเส้นทางใหม่</button>
        </div>
      </div>
      <div class="fac-stage-title">อยากเล่าความฝันหรือสิ่งที่กังวลให้ Serine AI ฟังเพิ่มอีกนิดไหม?</div>
      <textarea id="facultyNoteInput" placeholder="ไม่บังคับ — เช่น ชอบดูแลสัตว์, อยากสร้างแอปสุขภาพ, อยากมีคลินิกของตัวเอง หรือกังวลวิชาเคมี…" style="min-height:68px;font-size:13px">${safe(state.facultyNote || '')}</textarea>
      <button type="button" class="btn-celestial" id="runFacultyAiBtn" ${state.facultyLoading ? 'disabled' : ''}>${state.facultyLoading ? '✦ Serine AI กำลังสังเคราะห์ผลฉบับสมบูรณ์…' : res ? '↻ วิเคราะห์เจาะลึกใหม่อีกครั้ง' : '✦ เผยผลวิเคราะห์คณะที่ใช่โดย Serine AI'}</button>
      ${state.facultyLoading ? '<div class="ai-scan-bar"></div>' : ''}
    </section>`}

    ${res ? `
    <section class="hub-card gold-rim">
      <div style="display:flex;align-items:center;gap:10px;margin-bottom:8px"><div class="ai-avatar" style="width:40px;height:40px"></div><div style="min-width:0"><div class="xs" style="color:var(--gold-deep);font-weight:800">✦ ฉายาตัวตนของคุณ</div><div style="font-family:var(--font-display);font-size:16.5px;font-weight:700;color:var(--sky-navy)">${safe(res.personaTitle)}</div></div></div>
      <div class="small" style="color:var(--ink-2);line-height:1.65;background:#ffffff;border:1px solid var(--border);border-radius:14px;padding:12px">${safe(res.counseling)}</div>
    </section>
    <div class="row-list">${(res.top3 || []).map((fac, idx) => `<article class="faculty-match-card ${idx === 0 ? 'rank1' : ''}"><div class="atelier-top"><div style="min-width:0"><span class="pulse-cat-chip ${idx === 0 ? 'gold' : 'sky'}">${idx === 0 ? '👑 อันดับ 1 เหมาะที่สุด' : `✦ อันดับ ${idx + 1}`}</span><div class="atelier-title" style="margin-top:5px;font-size:16px">${safe(fac.icon)} ${safe(fac.name)}</div><div class="xs muted">${safe(fac.track)} · เป้าชีวะ A-Level ≥ ${fac.bioTarget}%</div></div><div class="faculty-match-pct">${fac.matchPct}%</div></div><div class="small" style="color:var(--ink-2);line-height:1.58">${safe(fac.aiReason)}</div><div class="chip-wrap">${(fac.careers || []).map((c) => `<span class="exam-meta-tag">${safe(c)}</span>`).join('')}</div><button type="button" class="${savedGoal?.id === fac.id ? 'btn-pearl' : 'btn-celestial'} btn-sm" data-save-faculty="${safe(fac.id)}">${savedGoal?.id === fac.id ? '✓ ตั้งเป็นคณะเป้าหมายแล้ว' : `🎯 ตั้ง "${safe(fac.short)}" เป็นเป้าหมายของฉัน`}</button></article>`).join('')}</div>
    <section class="hub-card"><div class="hub-card-title"><span>แผนเตรียมตัว 3 เดือนสู่คณะเป้าหมาย</span></div><div class="row-list">${(res.roadmap || []).map((rm, ri) => `<div class="faculty-roadmap-item"><span class="member-perk-ico">${ri + 1}</span><span>${safe(rm)}</span></div>`).join('')}</div></section>` : ''}`);
}

function dailyBioView() {
  const st = tools.getDailyBioState ? tools.getDailyBioState() : { topic: 'ALL', streakDays: 4, savedIds: [], completedIds: [], quizPickedMap: {}, currentItem: null };
  const item = st.currentItem;
  const isSaved = item && (st.savedIds || []).includes(item.id);
  const picked = item ? (st.quizPickedMap || {})[item.id] : undefined;
  const answered = picked !== undefined;
  const letters = ['A', 'B', 'C', 'D'];
  return learnStudioShell('dailyBio', 'ชีววิทยารายวันโดย AI', 'อ่านเกร็ดชีวะ 1 นาทีเชื่อมโยงจุดออกสอบจริง พร้อมศัพท์และควิซสะสมแต้มทุกวัน', `🔥 ${st.streakDays || 4} วัน`, `
    <section class="bio-digest-hero">
      <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap"><span class="cockpit-kicker">✦ DAILY BIOLOGY BY SERINE AI</span><span class="id-status-pill">🔥 อ่านติดกัน ${st.streakDays || 4} วัน</span></div>
      <div style="font-family:var(--font-display);font-size:19px;font-weight:700;line-height:1.32">${safe(item ? item.title : 'กำลังเตรียมเรื่องชีววิทยาวันนี้…')}</div>
      <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap"><span style="font-size:12px;color:#fce9b8;font-weight:700">บท: ${safe(item?.chapter || 'ชีววิทยา')} · อ่าน ${safe(item?.readTime || '1 นาที')}</span><button type="button" class="btn-gold-qr" style="padding:7px 12px;font-size:12px" id="genDailyBioBtn" ${state.bioDailyLoading ? 'disabled' : ''}>${state.bioDailyLoading ? 'กำลังสร้าง…' : '✦ สร้างเรื่องใหม่โดย AI'}</button></div>
      ${state.bioDailyLoading ? '<div class="ai-scan-bar"></div>' : ''}
    </section>
    <div class="vault-filter-bar">${(tools.DAILY_BIO_TOPICS || []).map((tp) => `<button type="button" class="vault-chip ${st.topic === tp.id ? 'active' : ''}" data-bio-topic="${tp.id}">${safe(tp.label)}</button>`).join('')}</div>
    ${item ? `
    <section class="hub-card gold-rim">
      <div class="hub-card-title"><span>📖 เกร็ดชีววิทยา 1 นาที</span><button type="button" class="news-mini-btn ${isSaved ? 'active' : ''}" id="toggleBioSaveBtn">${isSaved ? '★ บันทึกแล้ว' : '☆ บันทึกไว้'}</button></div>
      <div class="small" style="color:var(--ink-2);line-height:1.72">${safe(item.story)}</div>
      ${item.examHook ? `<div class="bio-exam-hook" style="margin-top:12px"><b>🎯 จุดเชื่อมโยงข้อสอบ A-Level:</b> ${safe(item.examHook)}</div>` : ''}
      ${item.bioWord ? `<div class="bio-word-card" style="margin-top:12px"><div class="xs" style="color:var(--sky-deep);font-weight:800">✦ ศัพท์ชีวะประจำวัน (BIO WORD OF THE DAY)</div><div style="font-family:var(--font-display);font-size:16px;font-weight:700;color:var(--sky-navy)">${safe(item.bioWord.term)} <span class="xs muted">(${safe(item.bioWord.pronounce)})</span></div><div class="xs" style="color:var(--ink-2);line-height:1.5">${safe(item.bioWord.meaning)}</div></div>` : ''}
    </section>
    ${item.quiz ? `<section class="hub-card"><div class="hub-card-title"><span>⚡ ควิซประจำวันเช็กความเข้าใจ</span>${pill('ตอบถูก +15 ★', 'warn')}</div><div class="quiz-q" style="font-size:14.5px;margin-bottom:10px">${safe(item.quiz.q)}</div><div class="quiz-choices">${(item.quiz.choices || []).map((ch, ci) => { let cls = ''; if (answered) cls = ci === item.quiz.ans ? 'ok' : ci === picked ? 'bad' : ''; return `<button type="button" class="mock-choice-pro ${cls}" data-bio-quiz="${ci}" ${answered ? 'disabled' : ''}><span class="choice-ltr">${letters[ci] || ci + 1}</span><span>${safe(ch)}</span></button>`; }).join('')}</div>${answered ? `<div class="mock-exp" style="margin-top:10px"><b>✦ เฉลย:</b> ${safe(item.quiz.exp)}</div>` : ''}<button type="button" class="btn-pearl btn-sm" style="margin-top:10px" id="askBioAiBtn">💬 ถาม Serine AI เจาะลึกเรื่องนี้ต่อ ›</button></section>` : ''}` : ''}`);
}

function serineAiView() {
  const d = state.data;
  const modes = tools.SERINE_AI_MODES || [];
  const curMode = modes.find((m) => m.id === (state.coachMode || 'normal')) || modes[0] || { id: 'normal', icon: '💬', label: 'ติวเตอร์ส่วนตัว', placeholder: 'พิมพ์ถาม Serine AI ได้เลย…' };
  const totalRemain = round2(d.enrollments.reduce((s, e) => s + Number(e.remaining_hours || 0), 0));
  const skills = tools.DEFAULT_SKILLS || [];
  const weakest = [...skills].sort((a, b) => a.score - b.score)[0] || { label: 'ภูมิคุ้มกัน', score: 68 };
  const savedFacGoal = tools.getSavedFacultyGoal ? tools.getSavedFacultyGoal() : null;
  const followUps = state.coachFollowUps || ['วิเคราะห์จุดอ่อน & แผน 7 วัน', 'ชั่วโมงพอถึงวันสอบไหม?', 'สุ่มโจทย์ลับสมอง 1 ข้อ'];
  return `
  <header class="serine-studio-header">
    <div class="sky-aurora-glow" aria-hidden="true"></div>
    <div class="sky-starfield" aria-hidden="true"></div>
    <div class="serine-studio-top">
      <button type="button" class="back-btn" data-go="home">‹ หน้าหลัก</button>
      <button type="button" class="back-btn" id="clearSerineChatBtn">↻ แชตใหม่</button>
    </div>
    <div class="serine-hero-identity">
      <div class="serine-orb-wrap"><div class="serine-orb-halo" aria-hidden="true"></div><div class="ai-avatar"></div></div>
      <div style="min-width:0;flex:1">
        <div style="display:flex;align-items:center;gap:7px;flex-wrap:wrap"><span class="cockpit-kicker">✦ SERINE AI STUDIO</span><span class="id-status-pill"><span class="live-pulse" style="width:6px;height:6px;background:#86efac;box-shadow:none"></span> พร้อมช่วยติว</span></div>
        <h1 style="font-family:var(--font-display);font-size:21px;font-weight:700;margin:3px 0 2px;line-height:1.2">Serine AI ผู้ช่วยส่วนตัว</h1>
        <div style="font-size:12px;color:rgba(235,245,255,0.9)">ถามโจทย์ แนบรูป ใบ้ทีละขั้น หรือให้ฟังเสียงอ่านเฉลยภาษาไทย</div>
      </div>
    </div>
    <div class="serine-ctx-strip">
      <span class="serine-ctx-chip">⏱ เหลือ ${num(totalRemain)} ชม.</span>
      <span class="serine-ctx-chip gold">✦ เสริมด่วน: ${safe(weakest.label)} ${weakest.score}%</span>
      ${savedFacGoal ? `<span class="serine-ctx-chip">🎯 เป้า: ${safe(savedFacGoal.short)}</span>` : ''}
    </div>
  </header>
  <main class="hub-sheet">
    <section class="serine-mode-grid" role="tablist" aria-label="เลือกโหมด Serine AI">
      ${modes.map((m) => `<button type="button" class="serine-mode-card ${(state.coachMode || 'normal') === m.id ? 'active' : ''}" data-cmode="${m.id}"><span class="serine-mode-ico">${m.icon}</span><div style="min-width:0"><strong>${safe(m.label)}</strong><span>${safe(m.sub)}</span></div></button>`).join('')}
    </section>
    <section class="serine-tools-strip">
      <button type="button" class="serine-tool-pill" data-go="dailyBio"><span>🧬 ชีวะรายวัน</span><small>อ่าน 1 น. +15 ★</small></button>
      <button type="button" class="serine-tool-pill" data-go="faculty"><span>🎯 ค้นหาคณะ</span><small>คัดกรองด้วย AI</small></button>
      <button type="button" class="serine-tool-pill" data-go="radar"><span>📡 เรดาร์ 6 บท</span><small>วิเคราะห์ ROI</small></button>
    </section>
    <section class="serine-chat-stage">
      <div style="display:flex;justify-content:space-between;align-items:center;gap:8px"><span class="xs" style="font-weight:800;color:var(--sky-navy)">✦ โหมดปัจจุบัน: ${curMode.icon || '💬'} ${safe(curMode.label)}</span><span class="xs muted">${state.coachLog.length} ข้อความ</span></div>
      <div class="serine-chat-feed" id="coachLogBox">
        ${state.coachLog.map((m, idx) => `<div class="serine-msg ${m.role === 'user' ? 'user' : 'bot'}">${m.role !== 'user' ? '<div class="serine-msg-head"><span class="ai-avatar" style="width:22px;height:22px"></span><span>Serine AI</span></div>' : ''}<div class="serine-msg-bubble">${m.img ? `<img class="coach-thumb" src="${m.img}" alt="รูปโจทย์" />` : ''}${safe(m.text)}</div>${m.role !== 'user' ? `<div class="serine-msg-actions"><button type="button" class="serine-mini-act ${state.coachSpeakingIdx === idx ? 'speaking' : ''}" data-speak-msg="${idx}">${state.coachSpeakingIdx === idx ? '⏹ หยุดอ่าน' : '🔊 ฟังเสียงอ่าน'}</button><button type="button" class="serine-mini-act" data-copy-msg="${idx}">📋 คัดลอก</button></div>` : ''}</div>`).join('')}
        ${state.coachLoading ? '<div class="serine-typing-pill"><span class="serine-typing-dots"><span></span><span></span><span></span></span> Serine AI กำลังคิดคำตอบ…</div>' : ''}
      </div>
    </section>
    <section class="serine-composer-card">
      <div class="chip-wrap">${followUps.map((p) => `<button type="button" class="quick-chip" data-cprompt="${safe(p)}">${safe(p)}</button>`).join('')}</div>
      <form id="coachForm" class="serine-composer-form">
        <label class="coach-img-btn" title="แนบรูปโจทย์จากเครื่อง" style="margin:0">📷<input type="file" id="coachImgInput" accept="image/*" style="display:none" /></label>
        <input name="q" required placeholder="${safe(curMode.placeholder)}" />
        <button type="submit" class="btn-celestial btn-sm" style="white-space:nowrap;flex:0 0 auto;min-height:44px;padding:0 16px" ${state.coachLoading ? 'disabled' : ''}>ส่ง ↗</button>
      </form>
    </section>
  </main>`;
}

function render() {
  if (!state.data) return;
  const d = state.data;
  const totalRemain = round2(d.enrollments.reduce((s, e) => s + Number(e.remaining_hours || 0), 0));
  const routes = { home: homeView, ai: serineAiView, schedule: scheduleView, videoCourse: videoCourseView, attendance: attendanceView, today: todayView, radar: radarView, homework: homeworkView, mock: mockView, mistakes: mistakesView, faculty: facultyView, dailyBio: dailyBioView, membership: membershipView, receipts: receiptsView, rewards: rewardsView, deck: deckView, vault: vaultView, focus: focusView, wallet: walletView, leave: leaveView, planner: plannerView, badges: badgesView, announcements: announcementsView, lineCenter: lineCenterView, profile: profileView };

  if (!state.coachLog.length && tools.studyCoachReply) {
    state.coachLog = [{ role: 'bot', text: tools.studyCoachReply('', { remainHours: totalRemain, homework: lsGet('awt_hw_list', tools.DEFAULT_HOMEWORK || []) }) }];
  }

  let qrHtml = '';
  if (state.qrInvoice && tools.renderQrSvg) {
    if (state.qrInvoice === 'PASS') {
      const passQr = tools.renderQrSvg(`AWT-PASS|${d.student.student_code}|${d.student.id}`, { size: 210, quiet: 2, fg: '#192c49', bg: '#ffffff' });
      qrHtml = `<div class="qr-modal-backdrop" id="qrModalBg"><div class="qr-modal"><div style="display:flex;justify-content:space-between;align-items:center"><span class="pill">✦ บัตรนักเรียน QR เช็กชื่อ</span><button type="button" class="cal-btn" id="closeQrBtn">✕ ปิด</button></div><div><div style="font-family:var(--font-display);font-size:19px;font-weight:700">${safe(d.student.full_name)}</div><div class="xs muted">รหัส ${safe(d.student.student_code)} · ยื่นให้ครูสแกนเช็กชื่อ</div></div><div class="qr-stage">${passQr}</div><button type="button" class="btn-pearl" id="copyCodeModalBtn">คัดลอกรหัส ${safe(d.student.student_code)}</button></div></div>`;
    } else if (tools.promptPayPayload) {
      const inv = state.qrInvoice;
      const ppId = config.promptPayId || '0812345678';
      const ppName = config.promptPayName || 'สถาบันกวดวิชา AreWarin Tutor';
      const availCoupons = (tools.getCoupons ? tools.getCoupons() : []).filter((c) => !c.used && Number(inv.amount || 0) >= Number(c.minSpend || 0));
      const pickedCp = availCoupons.find((c) => c.code === state.qrCouponCode) || null;
      const discount = pickedCp ? Math.min(Number(inv.amount || 0), Number(pickedCp.discount || 0)) : 0;
      const netAmount = Math.max(0, Number(inv.amount || 0) - discount);
      const svg = tools.renderQrSvg(tools.promptPayPayload(ppId, netAmount), { size: 200, quiet: 2, fg: '#192c49', bg: '#ffffff' });
      qrHtml = `<div class="qr-modal-backdrop" id="qrModalBg"><div class="qr-modal"><div style="display:flex;justify-content:space-between;align-items:center"><span class="pill">✦ PromptPay QR ล็อกยอด</span><button type="button" class="cal-btn" id="closeQrBtn">✕ ปิด</button></div><div><div class="xs muted">ยอดที่ต้องชำระ</div><div class="qr-amount">฿${num(netAmount)}</div>${discount > 0 ? `<div class="xs" style="color:var(--ok-ink);font-weight:700">ลดแล้ว -฿${num(discount)} (${safe(pickedCp.code)})</div>` : `<div class="xs muted">${safe(ppName)} · ${safe(ppId)}</div>`}</div><div class="coupon-apply-box"><div class="xs" style="font-weight:800;color:var(--sky-navy)">🎟 ใช้คูปองส่วนลดสมาชิก (${availCoupons.length} ใบที่ใช้ได้)</div><select id="qrCouponSel" style="min-height:38px;font-size:12.5px;padding:6px 10px"><option value="">ไม่ใช้คูปองส่วนลด</option>${availCoupons.map((c) => `<option value="${safe(c.code)}" ${state.qrCouponCode === c.code ? 'selected' : ''}>${safe(c.code)} — ลด ฿${c.discount}</option>`).join('')}</select></div><div class="qr-stage" id="qrSvgHolder">${svg}</div><div style="display:grid;gap:8px"><button type="button" class="btn-celestial" id="dlPayQrBtn">บันทึกรูป QR ลงเครื่อง ⬇</button><a class="btn-line" href="${safe(friendUrl)}" target="_blank" rel="noopener">ส่งสลิปโอนเงินทาง LINE OA ↗</a></div></div></div>`;
    }
  }

  const coachHtml = state.coachOpen ? `
  <div class="coach-backdrop" id="coachBg">
    <div class="coach-drawer" role="dialog" aria-label="Serine AI">
      <div class="coach-head">
        <div style="display:flex;align-items:center;gap:10px"><div class="ai-avatar" style="width:40px;height:40px"></div><div><div class="xs" style="color:#f5d88c;font-weight:700">✦ SERINE AI · STUDY ASSISTANT</div><div style="font-family:var(--font-display);font-size:16px;font-weight:700">Serine AI</div></div></div>
        <button type="button" class="cal-btn" id="closeCoachBtn">✕ ปิด</button>
      </div>
      <div class="coach-mode-bar">
        <button type="button" class="coach-mode-pill ${(state.coachMode || 'normal') === 'normal' ? 'active' : ''}" data-cmode="normal">💬 ถาม-ตอบปกติ</button>
        <button type="button" class="coach-mode-pill ${state.coachMode === 'socratic' ? 'active' : ''}" data-cmode="socratic">💡 โหมดใบ้ทีละขั้น</button>
      </div>
      <div class="coach-log" id="coachLogBox">${state.coachLog.map((m) => `<div class="coach-bubble ${m.role === 'user' ? 'user' : ''}">${m.img ? `<img class="coach-thumb" src="${m.img}" alt="รูปโจทย์" />` : ''}${safe(m.text)}</div>`).join('')}</div>
      <div class="coach-foot">
        <div class="chip-wrap">${['วิเคราะห์จุดอ่อน & แผน 7 วัน', 'ชั่วโมงพอถึงวันสอบไหม?', 'เช็กการบ้านค้างส่ง', 'ขอใบ้เพิ่ม'].map((p) => `<button type="button" class="quick-chip" data-cprompt="${safe(p)}">${p}</button>`).join('')}</div>
        <form id="coachForm" style="display:flex;gap:7px;align-items:center"><label class="coach-img-btn" title="แนบรูปโจทย์" style="margin:0">📷<input type="file" id="coachImgInput" accept="image/*" style="display:none" /></label><input name="q" required placeholder="${state.coachMode === 'socratic' ? 'พิมพ์โจทย์ให้ Serine AI ใบ้ทีละขั้น…' : 'พิมพ์ถาม Serine AI ได้เลย…'}" style="min-height:42px;font-size:13.5px" /><button type="submit" class="btn-celestial btn-sm" style="white-space:nowrap;flex:0 0 auto">ถาม ↗</button></form>
      </div>
    </div>
  </div>` : '';

  const activeNewsItem = state.activeNewsId ? enrichNews(d.announcements).find((x) => x.id === state.activeNewsId) : null;
  const newsModalHtml = activeNewsItem ? `
  <div class="qr-modal-backdrop" id="newsModalBg">
    <div class="news-modal" role="dialog" aria-label="รายละเอียดประกาศ">
      <div style="display:flex;justify-content:space-between;align-items:center;gap:8px">
        <span class="pulse-cat-chip ${activeNewsItem.tone}">✦ ${safe(activeNewsItem.catLabel)}</span>
        <button type="button" class="cal-btn" id="closeNewsModalBtn">✕ ปิด</button>
      </div>
      <div>
        <div style="font-family:var(--font-display);font-size:18px;font-weight:700;color:var(--ink);line-height:1.35">${safe(activeNewsItem.title)}</div>
        <div class="xs muted" style="margin-top:3px">ประกาศเมื่อ ${safe(activeNewsItem.date)}</div>
      </div>
      <div style="font-size:13.5px;color:var(--ink-2);line-height:1.7;background:#ffffff;border:1px solid var(--border);border-radius:16px;padding:13px 14px;white-space:pre-wrap">${safe(activeNewsItem.body)}</div>
      <div style="display:flex;gap:8px;flex-wrap:wrap">
        <button type="button" class="news-mini-btn ${activeNewsItem.bookmarked ? 'active' : ''}" data-nbookmark="${safe(activeNewsItem.id)}">${activeNewsItem.bookmarked ? '★ บันทึกแล้ว' : '☆ บันทึกไว้'}</button>
        <button type="button" class="news-mini-btn ok" id="ackNewsModalBtn">✓ รับทราบแล้ว</button>
      </div>
      <button type="button" class="btn-celestial" data-news-jump="${activeNewsItem.actionGo}" data-news-mark="${safe(activeNewsItem.id)}">${activeNewsItem.actionLabel}</button>
    </div>
  </div>` : '';

  const aiCfgModal = tools.getSerineAiConfig ? tools.getSerineAiConfig() : { provider: 'gemini', model: 'gemini-2.5-flash', token: '' };
  const tokenModalHtml = state.tokenModalOpen ? `
  <div class="qr-modal-backdrop" id="tokenModalBg">
    <div class="token-modal" role="dialog" aria-label="ตั้งค่า Serine AI Token">
      <div style="display:flex;justify-content:space-between;align-items:center;gap:8px">
        <span class="pill warn">✦ SERINE AI TOKEN</span>
        <button type="button" class="cal-btn" id="closeTokenModalBtn">✕ ปิด</button>
      </div>
      <div>
        <div style="font-family:var(--font-display);font-size:18px;font-weight:700;color:var(--ink)">เชื่อมต่อ AI Token ของคุณ</div>
        <div class="xs muted" style="margin-top:3px;line-height:1.5">ใส่ Gemini หรือ OpenAI Token ภายหลังได้ทันที (หรือตั้งค่า <code>GEMINI_API_KEY</code> / <code>OPENAI_API_KEY</code> บน Vercel Env) หากยังไม่ใส่ ระบบจะใช้อัลกอริทึม Ebbinghaus + ROI ให้อัตโนมัติ</div>
      </div>
      <form id="saveTokenForm" style="display:grid;gap:10px">
        <div class="field" style="margin:0"><label>ผู้ให้บริการ AI (Provider)</label><select name="provider"><option value="gemini" ${aiCfgModal.provider === 'gemini' ? 'selected' : ''}>Google Gemini (แนะนำ · gemini-2.5-flash)</option><option value="openai" ${aiCfgModal.provider === 'openai' ? 'selected' : ''}>OpenAI / Compatible (gpt-4o-mini)</option></select></div>
        <div class="field" style="margin:0"><label>ชื่อโมเดล (Model)</label><input name="model" value="${safe(aiCfgModal.model || 'gemini-2.5-flash')}" placeholder="gemini-2.5-flash หรือ gpt-4o-mini" /></div>
        <div class="field" style="margin:0"><label>API Token (เก็บไว้เฉพาะในเครื่องนี้)</label><input type="password" name="token" value="${safe(aiCfgModal.token || '')}" placeholder="AIza... หรือ sk-... (เว้นว่างเพื่อใช้โหมดอัลกอริทึม)" /></div>
        <div style="display:flex;gap:8px"><button type="submit" class="btn-celestial btn-sm" style="flex:1;width:auto">บันทึก &amp; วิเคราะห์เลย ✦</button>${aiCfgModal.token ? '<button type="button" class="btn-ghost btn-sm" style="width:auto" id="clearTokenBtn">ล้าง Token</button>' : ''}</div>
      </form>
    </div>
  </div>` : '';

  const staffModalHtml = state.staffModalOpen ? `
  <div class="qr-modal-backdrop" id="staffModalBg">
    <div class="token-modal" role="dialog" aria-label="เมนูผู้ดูแลระบบ">
      <div style="display:flex;justify-content:space-between;align-items:center;gap:8px">
        <span class="pill warn">✦ STAFF / ADMIN ONLY</span>
        <button type="button" class="cal-btn" id="closeStaffModalBtn">✕ ปิด</button>
      </div>
      <div style="font-family:var(--font-display);font-size:17px;font-weight:700;color:var(--ink)">ระบบหลังบ้านผู้สอน &amp; ตั้งค่า AI</div>
      <div style="display:grid;gap:9px">
        <button type="button" class="btn-celestial" id="staffOpenTokenBtn">⚙ ตั้งค่า Serine AI Token (Gemini / OpenAI)</button>
        <a class="btn-pearl" href="./manager.html">เปิดระบบหลังบ้านผู้สอน (Manager) →</a>
      </div>
    </div>
  </div>` : '';

  const zoomModalHtml = state.zoomImage ? `
  <div class="img-zoom-backdrop" id="zoomModalBg">
    <div class="img-zoom-box">
      <div style="display:flex;justify-content:space-between;align-items:center"><span class="pill warn">🔍 ขยายภาพประกอบข้อสอบ</span><button type="button" class="cal-btn" id="closeZoomBtn">✕ ปิด</button></div>
      <img src="${safe(state.zoomImage.src)}" alt="${safe(state.zoomImage.cap || 'ภาพประกอบ')}" />
      <div class="xs muted" style="text-align:center">${safe(state.zoomImage.cap || '')}</div>
    </div>
  </div>` : '';

  const inLearnTab = ['today', 'dailyBio', 'faculty', 'videoCourse', 'attendance', 'radar', 'homework', 'mock', 'mistakes', 'deck', 'vault', 'focus'].includes(state.tab);
  app.innerHTML = `
  <div class="hub-frame">
    ${(routes[state.tab] || homeView)()}
    <nav class="hub-bottom-nav" aria-label="เมนูหลัก">
      <button type="button" class="bnav-item ${state.tab === 'home' ? 'active' : ''}" data-go="home">${ico('home')}<span>หน้าแรก</span></button>
      <button type="button" class="bnav-item ${state.tab === 'schedule' ? 'active' : ''}" data-go="schedule">${ico('cal')}<span>ตาราง</span></button>
      <div class="bnav-center-wrap">
        <button type="button" class="bnav-fab serine-fab ${state.tab === 'ai' ? 'is-active' : ''}" id="fabSerineBtn" aria-label="เปิด Serine AI">${ico('sparkle', 'ico ico-lg')}</button>
        <span class="bnav-fab-label">Serine AI</span>
      </div>
      <button type="button" class="bnav-item ${inLearnTab ? 'active' : ''}" data-go="radar">${ico('radar')}<span>การเรียน</span></button>
      <button type="button" class="bnav-item ${state.tab === 'profile' ? 'active' : ''}" data-go="profile">${ico('idcard')}<span>บัตรนักเรียน</span></button>
    </nav>
    ${qrHtml}
    ${coachHtml}
    ${newsModalHtml}
    ${tokenModalHtml}
    ${staffModalHtml}
    ${zoomModalHtml}
  </div>`;

  // Live countdown
  if (state.countdownTimerId) { clearInterval(state.countdownTimerId); state.countdownTimerId = null; }
  const cdEl = $('[data-live-cd]');
  if (cdEl) {
    const targetMs = new Date(cdEl.dataset.liveCd).getTime();
    state.countdownTimerId = setInterval(() => {
      const el = $('[data-live-cd]');
      if (!el) { clearInterval(state.countdownTimerId); state.countdownTimerId = null; return; }
      const diff = (targetMs - Date.now()) / 1000;
      el.textContent = diff > 0 ? formatClockSec(diff) : 'พร้อมเข้าเรียนแล้ว!';
    }, 1000);
  }

  const rBtn = $('#refreshBtn'); if (rBtn) rBtn.onclick = reloadActive;
  const outBtn = $('#logoutBtn'); if (outBtn) outBtn.onclick = logout;
  document.querySelectorAll('[data-go]').forEach((b) => { b.onclick = () => { state.tab = b.dataset.go; render(); window.scrollTo({ top: 0, behavior: 'smooth' }); }; });
  ['openPassQrBtn', 'profPassQrBtn'].forEach((id) => { const el = $('#' + id); if (el) el.onclick = () => { state.qrInvoice = 'PASS'; render(); }; });
  ['quickReportBtn', 'profReportBtn', 'attReportBtn'].forEach((id) => { const el = $('#' + id); if (el) el.onclick = downloadStudentReport; });
  document.querySelectorAll('[data-att-filter]').forEach((b) => { b.onclick = () => { state.attFilter = b.dataset.attFilter; render(); }; });
  const fTap = $('#footerBrandTap');
  if (fTap) fTap.onclick = () => { state.footerTaps = (state.footerTaps || 0) + 1; if (state.footerTaps >= 5) { state.footerTaps = 0; state.staffModalOpen = true; render(); } };
  const closeStaff = $('#closeStaffModalBtn'); if (closeStaff) closeStaff.onclick = () => { state.staffModalOpen = false; render(); };
  const sBg = $('#staffModalBg'); if (sBg) sBg.onclick = (e) => { if (e.target === sBg) { state.staffModalOpen = false; render(); } };
  const sTok = $('#staffOpenTokenBtn'); if (sTok) sTok.onclick = () => { state.staffModalOpen = false; state.tokenModalOpen = true; render(); };
  ['openAiBannerBtn', 'openCoachTop', 'fabSerineBtn'].forEach((id) => { const el = $('#' + id); if (el) el.onclick = () => { state.coachOpen = false; state.tab = 'ai'; render(); window.scrollTo({ top: 0, behavior: 'smooth' }); }; });
  const idCopy = $('#idCopyBtn'); if (idCopy) idCopy.onclick = () => copyText(d.student.student_code, 'คัดลอกรหัส ' + d.student.student_code + ' แล้ว');

  const closeQr = $('#closeQrBtn'); if (closeQr) closeQr.onclick = () => { state.qrInvoice = null; state.qrCouponCode = ''; render(); };
  const qBg = $('#qrModalBg'); if (qBg) qBg.onclick = (e) => { if (e.target === qBg) { state.qrInvoice = null; state.qrCouponCode = ''; render(); } };
  const cc = $('#copyCodeModalBtn'); if (cc) cc.onclick = () => copyText(d.student.student_code, 'คัดลอกรหัส ' + d.student.student_code + ' แล้ว');
  document.querySelectorAll('[data-pay-qr]').forEach((b) => { b.onclick = () => { state.qrInvoice = d.invoices.find((i) => String(i.id) === String(b.dataset.payQr)) || null; state.qrCouponCode = ''; render(); }; });
  const qrCpSel = $('#qrCouponSel'); if (qrCpSel) qrCpSel.onchange = () => { state.qrCouponCode = qrCpSel.value; render(); };
  const dlP = $('#dlPayQrBtn'); if (dlP && state.qrInvoice && state.qrInvoice !== 'PASS' && tools.downloadQrPng) dlP.onclick = () => {
    const availCoupons = (tools.getCoupons ? tools.getCoupons() : []).filter((c) => !c.used && Number(state.qrInvoice.amount || 0) >= Number(c.minSpend || 0));
    const pickedCp = availCoupons.find((c) => c.code === state.qrCouponCode) || null;
    const netAmt = Math.max(0, Number(state.qrInvoice.amount || 0) - (pickedCp ? Number(pickedCp.discount || 0) : 0));
    tools.downloadQrPng($('#qrSvgHolder')?.innerHTML || '', 'ชำระค่าเรียน ฿' + num(netAmt), (config.promptPayName || 'AreWarin Tutor') + ' (' + (config.promptPayId || '') + ')', 'arewarin-qr-' + netAmt + '.png');
    notify('บันทึกรูป PromptPay QR (฿' + num(netAmt) + ') แล้ว');
  };

  const closeCoach = $('#closeCoachBtn'); if (closeCoach) closeCoach.onclick = () => { state.coachOpen = false; render(); };
  const cBg = $('#coachBg'); if (cBg) cBg.onclick = (e) => { if (e.target === cBg) { state.coachOpen = false; render(); } };
  document.querySelectorAll('[data-cmode]').forEach((b) => { b.onclick = () => { state.coachMode = b.dataset.cmode; state.coachHintStep = 1; render(); }; });
  const askCoach = async (q, imgDataUrl = '') => {
    state.coachLog.push({ role: 'user', text: q, img: imgDataUrl });
    state.coachLoading = true; render();
    const box1 = $('#coachLogBox'); if (box1) box1.scrollTop = box1.scrollHeight;
    const skills = tools.DEFAULT_SKILLS || [];
    const weakest = [...skills].sort((a, b) => a.score - b.score)[0] || { label: 'ภูมิคุ้มกัน' };
    const savedFac = tools.getSavedFacultyGoal ? tools.getSavedFacultyGoal() : null;
    const res = tools.runSerineChat
      ? await tools.runSerineChat({
          mode: state.coachMode || 'normal',
          message: q,
          history: state.coachLog,
          hasImage: !!imgDataUrl,
          hintStep: (state.coachHintStep = (state.coachHintStep || 0) + 1),
          studentContext: { studentName: d.student.full_name, remainHours: totalRemain, skills, homework: lsGet('awt_hw_list', tools.DEFAULT_HOMEWORK || []), weakestChapter: weakest.label, facultyGoal: savedFac?.name || '' }
        })
      : { reply: tools.studyCoachReply ? tools.studyCoachReply(q, { remainHours: totalRemain, homework: lsGet('awt_hw_list', tools.DEFAULT_HOMEWORK || []) }) : '' };
    state.coachLoading = false;
    state.coachLog.push({ role: 'bot', text: res.reply });
    if (Array.isArray(res.followUps) && res.followUps.length) state.coachFollowUps = res.followUps;
    render();
    const box2 = $('#coachLogBox'); if (box2) box2.scrollTop = box2.scrollHeight;
  };
  document.querySelectorAll('[data-cprompt]').forEach((b) => { b.onclick = () => askCoach(b.dataset.cprompt); });
  const cf = $('#coachForm'); if (cf) cf.onsubmit = (e) => { e.preventDefault(); const v = cf.elements.q.value.trim(); if (v) askCoach(v); };
  const clrChat = $('#clearSerineChatBtn');
  if (clrChat) clrChat.onclick = () => {
    if (tools.stopThaiSpeech) tools.stopThaiSpeech();
    state.coachSpeakingIdx = -1; state.coachHintStep = 1;
    state.coachLog = [{ role: 'bot', text: '✦ เริ่มแชตใหม่แล้วครับ! พิมพ์โจทย์ที่สงสัย แนบรูป หรือเลือกโหมดด้านบนให้ Serine AI ช่วยได้เลยครับ' }];
    state.coachFollowUps = ['วิเคราะห์จุดอ่อน & แผน 7 วัน', 'ชั่วโมงพอถึงวันสอบไหม?', 'สุ่มโจทย์ลับสมอง 1 ข้อ', 'สรุปบทพันธุศาสตร์ DNA'];
    notify('เริ่มห้องแชต Serine AI ใหม่แล้ว'); render();
  };
  document.querySelectorAll('[data-speak-msg]').forEach((b) => {
    b.onclick = () => {
      const idx = Number(b.dataset.speakMsg);
      if (state.coachSpeakingIdx === idx) { if (tools.stopThaiSpeech) tools.stopThaiSpeech(); state.coachSpeakingIdx = -1; render(); return; }
      const msg = state.coachLog[idx];
      if (!msg || !tools.speakThaiText) return;
      state.coachSpeakingIdx = idx; render();
      const ok = tools.speakThaiText(msg.text, () => { state.coachSpeakingIdx = -1; render(); });
      if (!ok) { state.coachSpeakingIdx = -1; notify('เบราว์เซอร์นี้ไม่รองรับการอ่านออกเสียง'); render(); }
    };
  });
  document.querySelectorAll('[data-copy-msg]').forEach((b) => { b.onclick = () => { const msg = state.coachLog[Number(b.dataset.copyMsg)]; if (msg) copyText(msg.text, 'คัดลอกคำตอบ Serine AI แล้ว ✦'); }; });
  const cImg = $('#coachImgInput');
  if (cImg) cImg.onchange = () => {
    const f = cImg.files?.[0]; if (!f) return;
    const rd = new FileReader(); rd.onload = () => { state.coachMode = 'socratic'; askCoach('ส่งรูปโจทย์ให้ Serine AI ช่วยใบ้ทีละขั้น', rd.result); }; rd.readAsDataURL(f);
  };
  document.querySelectorAll('[data-mretry-open]').forEach((b) => { b.onclick = () => { state.mistakeRetryId = b.dataset.mretryOpen; render(); }; });
  document.querySelectorAll('[data-mretry-pick]').forEach((b) => {
    b.onclick = () => {
      const list = tools.getMistakes(); const m = list.find((x) => x.id === b.dataset.mretryPick); const picked = Number(b.dataset.mretryCi);
      if (!m) return;
      state.mistakeRetryId = null;
      if (picked === m.ans) {
        m.streakFix = (m.streakFix || 0) + 1;
        if (m.streakFix >= 2) { m.mastered = true; const st = tools.getRewardsState(); st.points += 40; tools.saveRewardsState(st); notify('✦ แก้จุดอ่อนสำเร็จ! รับ +40 ★'); }
        else notify('✓ ตอบถูก 1/2 รอบแล้ว!');
      } else { m.streakFix = 0; notify('ยังไม่ถูก ลองอ่านเฉลยแล้วทำใหม่อีกครั้งนะ'); }
      tools.saveMistakes(list); render();
    };
  });
  document.querySelectorAll('[data-claim-quest]').forEach((b) => {
    b.onclick = () => {
      const st = tools.getRewardsState(); const q = (st.quests || []).find((x) => x.id === b.dataset.claimQuest);
      if (q && !q.claimed) {
        q.claimed = true; tools.saveRewardsState(st);
        const res = tools.awardMemberPoints ? tools.awardMemberPoints(Number(q.reward || 0), 'ภารกิจ: ' + q.title) : { delta: q.reward };
        notify(`✦ รับรางวัลภารกิจ +${res.delta} ★ (รวมตัวคูณสมาชิก)!`); render();
      }
    };
  });
  document.querySelectorAll('[data-redeem-rw]').forEach((b) => {
    b.onclick = () => {
      const st = tools.getRewardsState(); const rw = (tools.REWARD_SHOP || []).find((x) => x.id === b.dataset.redeemRw);
      if (!rw || st.points < rw.cost) return;
      const code = `${rw.codePrefix}-${Math.floor(100 + Math.random() * 900)}`;
      if (tools.awardMemberPoints) tools.awardMemberPoints(-rw.cost, 'แลกคูปอง: ' + rw.title, false);
      const coupons = tools.getCoupons ? tools.getCoupons() : [];
      coupons.unshift({ id: 'cp_' + Date.now(), code, title: rw.title, discount: rw.id === 'rw1' ? 200 : rw.id === 'rw2' ? 300 : 100, minSpend: 500, expires: '30 มิ.ย. 2570', used: false, source: 'แลกแต้มดาว' });
      if (tools.saveCoupons) tools.saveCoupons(coupons);
      notify(`✦ แลก "${rw.title}" สำเร็จ! คูปอง ${code} พร้อมใช้ตอนชำระเงิน`); render();
    };
  });
  const dci = $('#dailyCheckInBtn');
  if (dci) dci.onclick = () => {
    const res = tools.dailyMemberCheckIn ? tools.dailyMemberCheckIn() : { ok: false };
    notify(res.ok ? `✦ เช็กอินสำเร็จ! รับ +${res.delta} ★ · สตรีค ${res.streakDays} วันติด` : 'คุณเช็กอินรับแต้มของวันนี้เรียบร้อยแล้ว');
    render();
  };
  const mpf = $('#memberProfileForm');
  if (mpf) mpf.onsubmit = (e) => {
    e.preventDefault();
    const cur = tools.getMemberProfile ? tools.getMemberProfile() : {};
    cur.nickname = mpf.elements.nickname.value.trim();
    cur.school = mpf.elements.school.value.trim();
    cur.grade = mpf.elements.grade.value.trim();
    cur.parentPhone = mpf.elements.parentPhone.value.trim();
    if (tools.saveMemberProfile) tools.saveMemberProfile(cur);
    notify('✦ บันทึกข้อมูลสมาชิกเรียบร้อยแล้ว');
    render();
  };
  document.querySelectorAll('[data-dl-receipt]').forEach((b) => {
    b.onclick = () => {
      const rec = (tools.getReceipts ? tools.getReceipts() : []).find((x) => x.id === b.dataset.dlReceipt);
      if (rec && tools.downloadReceiptPng) { tools.downloadReceiptPng(rec); notify(`⬇ ดาวน์โหลดใบเสร็จ ${rec.receiptNo} (PNG) แล้ว`); }
    };
  });
  const cpf = $('#claimPromoForm');
  if (cpf) cpf.onsubmit = (e) => {
    e.preventDefault();
    const res = tools.claimPromoCode ? tools.claimPromoCode(cpf.elements.code.value) : { ok: false, error: 'ไม่พร้อมใช้งาน' };
    notify(res.ok ? `✦ เก็บคูปอง ${res.coupon.code} (ลด ฿${res.coupon.discount}) เข้ากระเป๋าแล้ว!` : res.error, !res.ok);
    render();
  };
  const sSearch = $('#sheetSearchInput');
  if (sSearch) sSearch.oninput = (e) => { state.sheetSearch = e.target.value; render(); const el = $('#sheetSearchInput'); if (el) { el.focus(); el.setSelectionRange(el.value.length, el.value.length); } };
  document.querySelectorAll('[data-sheet-fav]').forEach((b) => {
    b.onclick = () => {
      const arr = tools.getStudySheets ? tools.getStudySheets() : [];
      const s = arr.find((x) => x.id === b.dataset.sheetFav);
      if (s && tools.saveStudySheets) { s.fav = !s.fav; tools.saveStudySheets(arr); render(); }
    };
  });
  document.querySelectorAll('[data-dl-sheet]').forEach((b) => {
    b.onclick = () => {
      const arr = tools.getStudySheets ? tools.getStudySheets() : [];
      const s = arr.find((x) => x.id === b.dataset.dlSheet);
      if (!s) return;
      const firstTime = !s.downloaded;
      s.downloaded = true; s.downloads = Number(s.downloads || 0) + 1;
      if (tools.saveStudySheets) tools.saveStudySheets(arr);
      if (tools.downloadStudySheet) tools.downloadStudySheet(s);
      if (firstTime && tools.awardMemberPoints) tools.awardMemberPoints(10, 'ดาวน์โหลดชีท: ' + s.chapter);
      notify(firstTime ? `⬇ ดาวน์โหลด "${s.title}" แล้ว · รับ +10 ★!` : `⬇ ดาวน์โหลด "${s.title}" ลงเครื่องแล้ว`);
      render();
    };
  });

  // Flagship Home 2.0 Micro-Delights: 3D Holo Pass Tilt + 1-Tap Check-in Confetti + AI Quick Prompts
  const launchGoldConfetti = (originEl) => {
    const layer = document.createElement('div');
    layer.className = 'gold-confetti-layer';
    const rect = originEl ? originEl.getBoundingClientRect() : { left: window.innerWidth / 2, top: 260, width: 0, height: 0 };
    const cx = rect.left + rect.width / 2, cy = rect.top + rect.height / 2;
    const colors = ['#f5d37d', '#cf9c46', '#67b9ff', '#2561c7', '#ffffff', '#22c55e'];
    for (let i = 0; i < 22; i++) {
      const dot = document.createElement('span'); dot.className = 'confetti-dot';
      const angle = (Math.PI * 2 * i) / 22 + (Math.random() * 0.4 - 0.2), dist = 55 + Math.random() * 95;
      dot.style.left = cx + 'px'; dot.style.top = cy + 'px'; dot.style.background = colors[i % colors.length];
      dot.style.setProperty('--dx', `${(Math.cos(angle) * dist).toFixed(1)}px`);
      dot.style.setProperty('--dy', `${(Math.sin(angle) * dist - 28).toFixed(1)}px`);
      dot.style.setProperty('--rot', `${Math.round(Math.random() * 360)}deg`);
      layer.appendChild(dot);
    }
    document.body.appendChild(layer);
    setTimeout(() => layer.remove(), 1250);
  };
  ['holoStudentPass', 'holoIdCard'].forEach((hid) => {
    const holoCard = $('#' + hid);
    if (!holoCard) return;
    holoCard.onpointermove = (e) => {
      const r = holoCard.getBoundingClientRect();
      const px = Math.max(0, Math.min(1, (e.clientX - r.left) / Math.max(1, r.width)));
      const py = Math.max(0, Math.min(1, (e.clientY - r.top) / Math.max(1, r.height)));
      holoCard.style.setProperty('--mx', `${Math.round(px * 100)}%`);
      holoCard.style.setProperty('--my', `${Math.round(py * 100)}%`);
      holoCard.style.setProperty('--ry', `${((px - 0.5) * 7).toFixed(2)}deg`);
      holoCard.style.setProperty('--rx', `${((0.5 - py) * 6).toFixed(2)}deg`);
    };
    holoCard.onpointerleave = () => { holoCard.style.setProperty('--rx', '0deg'); holoCard.style.setProperty('--ry', '0deg'); holoCard.style.setProperty('--mx', '78%'); holoCard.style.setProperty('--my', '20%'); };
  });
  const homeCiBtn = $('#homeQuickCheckInBtn');
  if (homeCiBtn) homeCiBtn.onclick = () => {
    const res = tools.dailyMemberCheckIn ? tools.dailyMemberCheckIn() : { ok: false };
    if (res.ok) { launchGoldConfetti(homeCiBtn); notify(`✦ เช็กอินสำเร็จ! รับ +${res.delta} ★ · สตรีค ${res.streakDays} วันติด`); render(); }
    else { state.tab = 'membership'; render(); window.scrollTo({ top: 0, behavior: 'smooth' }); }
  };
  document.querySelectorAll('[data-ai-home-prompt]').forEach((b) => { b.onclick = () => { state.coachOpen = false; state.tab = 'ai'; askCoach(b.dataset.aiHomePrompt); window.scrollTo({ top: 0, behavior: 'smooth' }); }; });

  // Living Sky Mood Switcher + AI Faculty Discovery + Daily Biology AI handlers
  const skyOrder = ['auto', 'dawn', 'afternoon', 'sunset', 'night'];
  const cycleSkyBtn = $('#cycleSkyMoodBtn');
  if (cycleSkyBtn) cycleSkyBtn.onclick = () => {
    const curIdx = skyOrder.indexOf(state.skyMode);
    state.skyMode = skyOrder[(curIdx + 1) % skyOrder.length];
    const s = tools.getLivingSkyState ? tools.getLivingSkyState(state.skyMode) : null;
    if (s) notify(`${s.icon} โทนท้องฟ้า: ${s.label}${state.skyMode === 'auto' ? ' (อัตโนมัติ)' : ''}`);
    render();
  };
  document.querySelectorAll('[data-sky-mode]').forEach((b) => {
    b.onclick = () => {
      state.skyMode = b.dataset.skyMode;
      const s = tools.getLivingSkyState ? tools.getLivingSkyState(state.skyMode) : null;
      if (s) notify(`${s.icon} เปลี่ยนโทนท้องฟ้าเป็น "${s.label}" แล้ว`);
      render();
    };
  });
  document.querySelectorAll('[data-fq-pick]').forEach((b) => {
    b.onclick = async () => {
      const qId = b.dataset.fqPick;
      const optId = b.dataset.fqOpt;
      const node = tools.FACULTY_ADAPTIVE_TREE?.[qId];
      const opt = node?.options?.find((o) => o.id === optId);
      if (!node || !opt) return;
      state.facultyHistory = Array.isArray(state.facultyHistory) ? state.facultyHistory : [];
      state.facultyHistory.push({ qId, optId, qTitle: node.title, optLabel: opt.label, optIcon: opt.icon });
      state.facultyResult = null;
      const nextState = tools.computeAdaptiveFacultyState ? tools.computeAdaptiveFacultyState(state.facultyHistory, tools.DEFAULT_SKILLS || [], state.facultyNote || '') : null;
      if (nextState?.isComplete && tools.runSerineFacultyMatch) {
        state.facultyLoading = true; render();
        state.facultyResult = await tools.runSerineFacultyMatch(state.facultyHistory, tools.DEFAULT_SKILLS || [], state.facultyNote || '', d.student.full_name);
        state.facultyLoading = false;
        notify(`✦ วิเคราะห์เสร็จสิ้น! คณะที่เหมาะที่สุดคือ ${state.facultyResult.top3?.[0]?.name} (${state.facultyResult.top3?.[0]?.matchPct}%)`);
      }
      render();
    };
  });
  const facBack = $('#facBackBtn');
  if (facBack) facBack.onclick = () => { if (Array.isArray(state.facultyHistory)) state.facultyHistory.pop(); state.facultyResult = null; render(); };
  const facRestart = $('#facRestartBtn');
  if (facRestart) facRestart.onclick = () => { state.facultyHistory = []; state.facultyResult = null; state.facultyNote = ''; notify('เริ่มวิเคราะห์เส้นทางใหม่แล้ว ✦'); render(); };
  const fnInp = $('#facultyNoteInput'); if (fnInp) fnInp.oninput = (e) => { state.facultyNote = e.target.value; };
  const runFacBtn = $('#runFacultyAiBtn');
  if (runFacBtn) runFacBtn.onclick = async () => {
    if (!tools.runSerineFacultyMatch) return;
    state.facultyLoading = true; render();
    state.facultyResult = await tools.runSerineFacultyMatch(state.facultyHistory || [], tools.DEFAULT_SKILLS || [], state.facultyNote || '', d.student.full_name);
    state.facultyLoading = false;
    notify(`✦ Serine AI คัดกรองพบ "${state.facultyResult.top3?.[0]?.name}" เหมาะกับคุณ ${state.facultyResult.top3?.[0]?.matchPct}%!`);
    render();
  };
  document.querySelectorAll('[data-save-faculty]').forEach((b) => {
    b.onclick = () => {
      const fac = (state.facultyResult?.top3 || tools.FACULTY_CATALOG || []).find((x) => x.id === b.dataset.saveFaculty);
      if (fac && tools.saveFacultyGoal) { tools.saveFacultyGoal(fac); notify(`🎯 บันทึก "${fac.name}" เป็นคณะเป้าหมายแล้ว!`); render(); }
    };
  });
  document.querySelectorAll('[data-bio-topic]').forEach((b) => {
    b.onclick = async () => {
      const st = tools.getDailyBioState(); st.topic = b.dataset.bioTopic; tools.saveDailyBioState(st);
      state.bioDailyLoading = true; render();
      const res = await tools.runSerineDailyBio(st.topic, st.currentItem?.id || '');
      st.currentItem = res.item; st.aiMode = res.mode; tools.saveDailyBioState(st);
      state.bioDailyLoading = false; render();
    };
  });
  const genBioBtn = $('#genDailyBioBtn');
  if (genBioBtn) genBioBtn.onclick = async () => {
    const st = tools.getDailyBioState();
    state.bioDailyLoading = true; render();
    const res = await tools.runSerineDailyBio(st.topic || 'ALL', st.currentItem?.id || '');
    st.currentItem = res.item; st.aiMode = res.mode; tools.saveDailyBioState(st);
    state.bioDailyLoading = false; notify('✦ Serine AI สร้างเกร็ดชีววิทยาเรื่องใหม่ให้แล้ว!'); render();
  };
  const tBioSave = $('#toggleBioSaveBtn');
  if (tBioSave) tBioSave.onclick = () => {
    const st = tools.getDailyBioState(); const id = st.currentItem?.id; if (!id) return;
    st.savedIds = st.savedIds || [];
    if (st.savedIds.includes(id)) { st.savedIds = st.savedIds.filter((x) => x !== id); notify('นำออกจากคลังบันทึกแล้ว'); }
    else { st.savedIds.push(id); notify('★ บันทึกเกร็ดชีวะเข้าคลังแล้ว!'); }
    tools.saveDailyBioState(st); render();
  };
  document.querySelectorAll('[data-bio-quiz]').forEach((b) => {
    b.onclick = () => {
      const st = tools.getDailyBioState(); const item = st.currentItem; if (!item || !item.quiz) return;
      const ci = Number(b.dataset.bioQuiz); st.quizPickedMap = st.quizPickedMap || {}; st.quizPickedMap[item.id] = ci;
      if (ci === item.quiz.ans) {
        st.completedIds = st.completedIds || [];
        if (!st.completedIds.includes(item.id)) {
          st.completedIds.push(item.id); st.streakDays = Number(st.streakDays || 4) + 1;
          const res = tools.awardMemberPoints ? tools.awardMemberPoints(15, 'ชีวะรายวัน: ' + item.chapter) : { delta: 15 };
          notify(`✦ ถูกต้อง! รับ +${res.delta} ★ · สตรีคชีวะรายวัน ${st.streakDays} วัน!`);
        }
      } else notify('ยังไม่ถูก ลองอ่านเฉลยด้านล่างเพื่อเก็บคีย์เวิร์ดนะ');
      tools.saveDailyBioState(st); render();
    };
  });
  const askBioAi = $('#askBioAiBtn');
  if (askBioAi) askBioAi.onclick = () => {
    const st = tools.getDailyBioState();
    state.coachOpen = false; state.tab = 'ai';
    askCoach(`ช่วยขยายความเรื่อง "${st.currentItem?.title || 'ชีววิทยาวันนี้'}" และจุดที่ออกสอบบ่อยให้หน่อย`);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  // Today at AreWarin & Announcements interactive handlers
  const markNewsRead = (id, val = true) => { const m = lsGet('awt_news_read', {}); m[id] = val; lsSet('awt_news_read', m); };
  document.querySelectorAll('[data-open-news]').forEach((el) => { el.onclick = () => { markNewsRead(el.dataset.openNews, true); state.activeNewsId = el.dataset.openNews; render(); }; });
  document.querySelectorAll('[data-news-jump]').forEach((btn) => { btn.onclick = (e) => { e.stopPropagation(); if (btn.dataset.newsMark) markNewsRead(btn.dataset.newsMark, true); state.activeNewsId = null; state.tab = btn.dataset.newsJump; render(); window.scrollTo({ top: 0, behavior: 'smooth' }); }; });
  document.querySelectorAll('[data-nfilter]').forEach((b) => { b.onclick = () => { state.newsFilter = b.dataset.nfilter; render(); }; });
  document.querySelectorAll('[data-nbookmark]').forEach((b) => { b.onclick = () => { const m = lsGet('awt_news_saved', {}); m[b.dataset.nbookmark] = !m[b.dataset.nbookmark]; lsSet('awt_news_saved', m); notify(m[b.dataset.nbookmark] ? 'บันทึกประกาศไว้แล้ว ★' : 'นำออกจากรายการบันทึกแล้ว'); render(); }; });
  document.querySelectorAll('[data-nread]').forEach((b) => { b.onclick = () => { const m = lsGet('awt_news_read', {}); m[b.dataset.nread] = !m[b.dataset.nread]; lsSet('awt_news_read', m); notify(m[b.dataset.nread] ? 'รับทราบประกาศแล้ว ✓' : 'ทำเครื่องหมายยังไม่ได้อ่าน'); render(); }; });
  const markAllBtn = $('#markAllNewsBtn'); if (markAllBtn) markAllBtn.onclick = () => { const m = lsGet('awt_news_read', {}); enrichNews(d.announcements).forEach((n) => { m[n.id] = true; }); lsSet('awt_news_read', m); notify('อ่านประกาศทั้งหมดเรียบร้อยแล้ว ✓'); render(); };
  const closeNews = $('#closeNewsModalBtn'); if (closeNews) closeNews.onclick = () => { state.activeNewsId = null; render(); };
  const ackNews = $('#ackNewsModalBtn'); if (ackNews) ackNews.onclick = () => { if (state.activeNewsId) markNewsRead(state.activeNewsId, true); state.activeNewsId = null; notify('รับทราบประกาศแล้ว ✓'); render(); };
  const nBg = $('#newsModalBg'); if (nBg) nBg.onclick = (e) => { if (e.target === nBg) { state.activeNewsId = null; render(); } };

  // AI Skill Radar Cockpit & Token Plug-in handlers
  const triggerSerineRadar = async () => {
    if (!tools.runSerineRadarAnalysis) return;
    state.aiLoading = true;
    render();
    const sim = getSimulatedSkillsPortal();
    const targetScore = Number(state.radarTargetScore || 85);
    const res = await tools.runSerineRadarAnalysis(sim, { target: targetScore, studentName: d.student.full_name });
    res._sig = `${targetScore}|${JSON.stringify(sim.map((s) => s.score))}`;
    state.aiReport = res;
    state.aiLoading = false;
    notify(res.mode === 'algorithm-engine' ? 'วิเคราะห์ด้วยอัลกอริทึม Serine สำเร็จ ✦' : 'วิเคราะห์สดด้วย ' + res.model + ' สำเร็จ ✦');
    render();
  };
  document.querySelectorAll('[data-radar-target]').forEach((b) => {
    b.onclick = () => { state.radarTargetScore = Number(b.dataset.radarTarget) || 85; state.aiReport = null; notify(`ตั้งเป้าหมายคะแนนเป็น ${state.radarTargetScore}% แล้ว`); render(); };
  });
  document.querySelectorAll('[data-drill-chapter]').forEach((b) => {
    b.onclick = () => {
      const ch = b.dataset.drillChapter;
      state.examCfg = { ...state.examCfg, topicMode: 'single', chapter: ch, year: 'ALL', examCategory: 'ALL', qType: 'ALL', difficulty: 'ALL', examMode: 'practice', filterOpen: false };
      state.tab = 'mock';
      state.examSession = null;
      ensureExamSessionPortal();
      state.mockIdx = 0; state.mockAnswers = {}; state.examFlags = {}; state.examEliminated = {}; state.examChecked = {}; state.examResult = null; state.mockSubmitted = false;
      notify(`⚡ จัดชุดข้อสอบเฉพาะบท "${ch}" (โหมดฝึกฝน + AI) แล้ว!`);
      render();
      window.scrollTo({ top: 0, behavior: 'smooth' });
    };
  });
  document.querySelectorAll('[data-ai-chapter]').forEach((b) => {
    b.onclick = () => {
      const ch = b.dataset.aiChapter;
      state.coachMode = 'drill'; state.coachOpen = false; state.tab = 'ai';
      askCoach(`สรุปจุดออกสอบและสุ่มโจทย์บท${ch}ให้หน่อย`);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    };
  });
  document.querySelectorAll('[data-rpick]').forEach((b) => { b.onclick = () => { state.radarSelectedIdx = Number(b.dataset.rpick); render(); }; });
  document.querySelectorAll('[data-sim-boost]').forEach((b) => {
    b.onclick = () => {
      state.radarSimBoost = state.radarSimBoost || {};
      const id = b.dataset.simBoost;
      state.radarSimBoost[id] = Math.min(35, Number(state.radarSimBoost[id] || 0) + 10);
      state.aiReport = null;
      notify('⚡ อัปเดตกราฟเรดาร์ & คะแนนคาดการณ์แบบจำลองแล้ว');
      render();
    };
  });
  const tPoly = $('#toggleTargetPolyBtn'); if (tPoly) tPoly.onclick = () => { state.radarShowTarget = state.radarShowTarget === false ? true : false; render(); };
  const rSim = $('#resetSimBtn'); if (rSim) rSim.onclick = () => { state.radarSimBoost = {}; state.aiReport = null; notify('รีเซ็ตค่าจำลองกลับเป็นคะแนนจริงแล้ว'); render(); };
  const runAiBtn = $('#runSerineAiBtn'); if (runAiBtn) runAiBtn.onclick = triggerSerineRadar;
  ['openTokenModalBtn', 'openTokenModalBtn2'].forEach((id) => { const el = $('#' + id); if (el) el.onclick = () => { state.tokenModalOpen = true; render(); }; });
  const closeTok = $('#closeTokenModalBtn'); if (closeTok) closeTok.onclick = () => { state.tokenModalOpen = false; render(); };
  const tBg = $('#tokenModalBg'); if (tBg) tBg.onclick = (e) => { if (e.target === tBg) { state.tokenModalOpen = false; render(); } };
  const stf = $('#saveTokenForm');
  if (stf) stf.onsubmit = (e) => {
    e.preventDefault();
    const provider = stf.elements.provider.value;
    const model = stf.elements.model.value.trim() || (provider === 'openai' ? 'gpt-4o-mini' : 'gemini-2.5-flash');
    const token = stf.elements.token.value.trim();
    if (tools.saveSerineAiConfig) tools.saveSerineAiConfig({ provider, model, token, endpoint: config.serineAiEndpoint || '/api/serine-ai' });
    state.tokenModalOpen = false;
    triggerSerineRadar();
  };
  const clrTok = $('#clearTokenBtn');
  if (clrTok) clrTok.onclick = () => {
    if (tools.saveSerineAiConfig) tools.saveSerineAiConfig({ provider: 'gemini', model: 'gemini-2.5-flash', token: '', endpoint: config.serineAiEndpoint || '/api/serine-ai' });
    state.tokenModalOpen = false;
    state.aiReport = null;
    notify('ล้าง AI Token แล้ว (กลับสู่โหมดอัลกอริทึม)');
    render();
  };

  // Calendar & ICS
  document.querySelectorAll('[data-cal-nav]').forEach((b) => { b.onclick = () => { const n = new Date(Date.UTC(state.calYear, state.calMonth + Number(b.dataset.calNav), 1)); state.calYear = n.getUTCFullYear(); state.calMonth = n.getUTCMonth(); state.selectedDate = ''; render(); }; });
  const todayBtn = $('[data-cal-today]'); if (todayBtn) todayBtn.onclick = () => { state.calYear = initY; state.calMonth = initM - 1; state.selectedDate = todayKey; render(); };
  const clearBtn = $('[data-cal-clear]'); if (clearBtn) clearBtn.onclick = () => { state.selectedDate = ''; state.schedFilter = 'all'; render(); };
  document.querySelectorAll('[data-sched-view]').forEach((b) => { b.onclick = () => { state.schedViewMode = b.dataset.schedView; render(); }; });
  document.querySelectorAll('[data-sched-flt]').forEach((b) => { b.onclick = () => { state.schedFilter = b.dataset.schedFlt; render(); }; });
  document.querySelectorAll('[data-cal-day]').forEach((b) => { b.onclick = () => { const k = b.dataset.calDay; state.selectedDate = state.selectedDate === k ? '' : k; const [yy, mm] = k.split('-').map(Number); state.calYear = yy; state.calMonth = mm - 1; render(); }; });
  document.querySelectorAll('[data-ics-one]').forEach((b) => { b.onclick = () => { const s = d.sessions.find((x) => x.id === b.dataset.icsOne); if (s) downloadIcs([s], 'arewarin-class-' + bkkDateKey(s.starts_at) + '.ics'); }; });
  const monthIcsBtn = $('[data-ics-month]'); if (monthIcsBtn) monthIcsBtn.onclick = () => { const prefix = state.calYear + '-' + String(state.calMonth + 1).padStart(2, '0') + '-'; downloadIcs(d.sessions.filter((s) => s.status === 'scheduled' && bkkDateKey(s.starts_at).startsWith(prefix)), 'arewarin-schedule-' + state.calYear + '-' + String(state.calMonth + 1).padStart(2, '0') + '.ics'); };

  // Prep, Q&A, Copy, Homework, Mock, Flashcards, Focus, Planner
  document.querySelectorAll('[data-prep-sid]').forEach((b) => { b.onclick = () => { const saved = lsGet('awt_prep_' + b.dataset.prepSid, {}); saved[b.dataset.prepKey] = !saved[b.dataset.prepKey]; lsSet('awt_prep_' + b.dataset.prepSid, saved); render(); }; });
  document.querySelectorAll('[data-save-qa]').forEach((b) => { b.onclick = () => { lsSet('awt_qa_' + b.dataset.saveQa, ($('#preClassQaInput')?.value || '').trim()); notify('บันทึกคำถามก่อนเรียนแล้ว'); render(); }; });
  document.querySelectorAll('[data-copy-link]').forEach((b) => { b.onclick = () => copyText(b.dataset.copyLink, 'คัดลอกลิงก์ห้องเรียนแล้ว'); });
  document.querySelectorAll('.hw-submit-form').forEach((f) => { f.onsubmit = (e) => { e.preventDefault(); const arr = lsGet('awt_hw_list', tools.DEFAULT_HOMEWORK || []); const hw = arr.find((x) => x.id === f.dataset.hwid); if (hw) { hw.status = 'submitted'; hw.submission = f.elements.sub.value.trim(); hw.feedback = 'ส่งงานสำเร็จแล้ว · รอครูตรวจ'; lsSet('awt_hw_list', arr); notify('ส่งการบ้านแล้ว ✦'); render(); } }; });
  document.querySelectorAll('[data-play-lesson]').forEach((b) => {
    b.onclick = () => {
      const list = tools.getCoursesV2 ? tools.getCoursesV2() : [];
      const vc = list.find((c) => c.type === 'video');
      const l = (vc?.lessons || []).find((x) => x.id === b.dataset.playLesson);
      if (!l) return;
      if (l.locked) { notify('🔒 บทเรียนนี้ยังถูกล็อกอยู่ · ครูผู้สอนเป็นผู้เปิดล็อก'); return; }
      state.activeVideoLessonId = l.id; render(); window.scrollTo({ top: 0, behavior: 'smooth' });
    };
  });
  document.querySelectorAll('[data-mark-watched]').forEach((b) => {
    b.onclick = () => {
      const list = tools.getCoursesV2 ? tools.getCoursesV2() : [];
      const vc = list.find((c) => c.type === 'video');
      const l = (vc?.lessons || []).find((x) => x.id === b.dataset.markWatched);
      if (l) { l.watched = !l.watched; if (tools.saveCoursesV2) tools.saveCoursesV2(list); notify(l.watched ? 'บันทึกเรียนจบบทนี้แล้ว ✓' : 'ยกเลิกเครื่องหมายเรียนจบ'); render(); }
    };
  });
  const rebuildExamPortal = (closeFilter = false) => {
    if (state.examTimerId) { clearInterval(state.examTimerId); state.examTimerId = null; }
    state.examTimerRunning = false;
    state.examSession = null;
    ensureExamSessionPortal();
    state.mockIdx = 0; state.mockAnswers = {}; state.examFlags = {}; state.examEliminated = {}; state.examChecked = {}; state.examResult = null; state.examExplainMap = {}; state.mockSubmitted = false;
    if (closeFilter) state.examCfg.filterOpen = false;
    render();
  };
  const tFilterBtn = $('#toggleExamFilterBtn'); if (tFilterBtn) tFilterBtn.onclick = () => { state.examCfg.filterOpen = !state.examCfg.filterOpen; render(); };
  document.querySelectorAll('[data-ex-mode]').forEach((b) => { b.onclick = () => { state.examCfg.examMode = b.dataset.exMode; render(); }; });
  document.querySelectorAll('[data-ex-tmode]').forEach((b) => { b.onclick = () => { state.examCfg.topicMode = b.dataset.exTmode; if (state.examCfg.topicMode !== 'single') state.examCfg.chapter = 'ALL'; render(); }; });
  document.querySelectorAll('[data-ex-chap]').forEach((b) => { b.onclick = () => { state.examCfg.chapter = b.dataset.exChap; render(); }; });
  document.querySelectorAll('[data-ex-year]').forEach((b) => { b.onclick = () => { state.examCfg.year = b.dataset.exYear; render(); }; });
  document.querySelectorAll('[data-ex-cat]').forEach((b) => { b.onclick = () => { state.examCfg.examCategory = b.dataset.exCat; render(); }; });
  document.querySelectorAll('[data-ex-qtype]').forEach((b) => { b.onclick = () => { state.examCfg.qType = b.dataset.exQtype; render(); }; });
  document.querySelectorAll('[data-ex-diff]').forEach((b) => { b.onclick = () => { state.examCfg.difficulty = b.dataset.exDiff; render(); }; });
  const tShQ = $('#toggleShuffleQBtn'); if (tShQ) tShQ.onclick = () => { state.examCfg.shuffleQuestions = !state.examCfg.shuffleQuestions; render(); };
  const tShC = $('#toggleShuffleCBtn'); if (tShC) tShC.onclick = () => { state.examCfg.shuffleChoices = !state.examCfg.shuffleChoices; render(); };
  const startExBtn = $('#startFilteredExamBtn'); if (startExBtn) startExBtn.onclick = () => { rebuildExamPortal(true); notify(`✦ สร้างชุดข้อสอบ "${state.examSession.summaryLabel}" (${state.examSession.questions.length} ข้อ) แล้ว!`); };
  const resetFiltBtn = $('#resetExamFilterBtn'); if (resetFiltBtn) resetFiltBtn.onclick = () => { state.examCfg = { ...state.examCfg, topicMode: 'mixed', chapter: 'ALL', year: 'ALL', examCategory: 'ALL', qType: 'ALL', difficulty: 'ALL' }; rebuildExamPortal(false); notify('ล้างตัวกรองสนามสอบแล้ว'); };

  document.querySelectorAll('[data-mjump]').forEach((b) => { b.onclick = () => { state.mockIdx = Number(b.dataset.mjump); render(); }; });
  document.querySelectorAll('[data-mpick]').forEach((b) => { b.onclick = () => { state.mockAnswers[state.mockIdx] = Number(b.dataset.mpick); render(); }; });
  document.querySelectorAll('[data-elim-ci]').forEach((b) => { b.onclick = () => { const ci = Number(b.dataset.elimCi); state.examEliminated = state.examEliminated || {}; state.examEliminated[state.mockIdx] = state.examEliminated[state.mockIdx] || {}; state.examEliminated[state.mockIdx][ci] = !state.examEliminated[state.mockIdx][ci]; render(); }; });
  const chkInst = $('#checkInstantQBtn'); if (chkInst) chkInst.onclick = () => { state.examChecked = state.examChecked || {}; state.examChecked[state.mockIdx] = true; render(); };
  const mp = $('#mockPrevBtn'); if (mp) mp.onclick = () => { state.mockIdx = Math.max(0, state.mockIdx - 1); render(); };
  const mn = $('#mockNextBtn'); if (mn) mn.onclick = () => { state.mockIdx += 1; render(); };
  const tFlag = $('#toggleExamFlagBtn'); if (tFlag) tFlag.onclick = () => { state.examFlags = state.examFlags || {}; state.examFlags[state.mockIdx] = !state.examFlags[state.mockIdx]; render(); };
  const submitExamPortal = () => {
    if (state.examTimerId) { clearInterval(state.examTimerId); state.examTimerId = null; }
    state.examTimerRunning = false;
    const sess = ensureExamSessionPortal();
    const ql = sess.questions || [];
    const spentSec = Math.max(10, (sess.timeLimitSec || 720) - (state.examTimeLeft ?? 720));
    state.examResult = tools.analyzeExamResult ? tools.analyzeExamResult(ql, state.mockAnswers, spentSec) : { correct: 0, total: ql.length, pct: 0, avgSecPerQ: 30, byChapter: [], percentile: 50, earnedPoints: 20 };
    state.mockSubmitted = true;
    if (state.examResult.correct > lsGet('awt_quiz_best', 0)) lsSet('awt_quiz_best', state.examResult.correct);
    const hist = lsGet('awt_score_hist', tools.DEFAULT_SCORE_HISTORY || []); hist.push({ label: 'รอบนี้', score: state.examResult.pct }); if (hist.length > 6) hist.shift(); lsSet('awt_score_hist', hist);
    if (tools.recordExamMistakes) tools.recordExamMistakes(ql, state.mockAnswers);
    if (tools.awardMemberPoints) tools.awardMemberPoints(state.examResult.earnedPoints, `ทำสนามสอบ (${sess.summaryLabel || 'ชุดรวม'}) ได้ ${state.examResult.pct}%`);
    if (tools.logExamAttemptToSheet) tools.logExamAttemptToSheet({ studentCode: d.student.student_code, studentName: d.student.full_name, examSet: sess.summaryLabel || 'A-Level', score: state.examResult.correct, total: state.examResult.total, pct: state.examResult.pct, timeSpentSec: spentSec });
    notify(`✦ ได้คะแนน ${state.examResult.correct}/${state.examResult.total} (${state.examResult.pct}%) · รับ +${state.examResult.earnedPoints} ★`);
    render();
  };
  const ms = $('#mockSubmitBtn'); if (ms) ms.onclick = submitExamPortal;
  const resetExamPortal = () => rebuildExamPortal(false);
  const mr = $('#mockResetBtn'); if (mr) mr.onclick = resetExamPortal;
  const mrt = $('#mockResetTopBtn'); if (mrt) mrt.onclick = resetExamPortal;
  const etToggle = $('#examTimerToggleBtn');
  if (etToggle) etToggle.onclick = () => {
    if (state.examTimerRunning) { clearInterval(state.examTimerId); state.examTimerId = null; state.examTimerRunning = false; render(); }
    else {
      state.examTimeLeft = state.examTimeLeft ?? (ensureExamSessionPortal().timeLimitSec || 720);
      state.examTimerRunning = true; render();
      state.examTimerId = setInterval(() => {
        state.examTimeLeft -= 1;
        const el = $('#examTimerTxt'); if (el) el.textContent = '⏱ ' + formatClockSec(state.examTimeLeft);
        if (state.examTimeLeft <= 0) submitExamPortal();
      }, 1000);
    }
  };
  const askExp = $('#askSerineExplainBtn');
  if (askExp) askExp.onclick = async () => {
    const ql = ensureExamSessionPortal().questions || [];
    const q = ql[state.mockIdx];
    if (!q || !tools.explainQuestionWithSerine) return;
    state.examExplainLoading = true; render();
    const res = await tools.explainQuestionWithSerine(q, state.mockAnswers[state.mockIdx]);
    state.examExplainMap = state.examExplainMap || {};
    state.examExplainMap[q.id] = res;
    state.examExplainLoading = false; render();
  };
  document.querySelectorAll('[data-zoom-img]').forEach((el) => { el.onclick = () => { state.zoomImage = { src: el.dataset.zoomImg, cap: el.dataset.zoomCap }; render(); }; });
  const czBtn = $('#closeZoomBtn'); if (czBtn) czBtn.onclick = () => { state.zoomImage = null; render(); };
  const zBg = $('#zoomModalBg'); if (zBg) zBg.onclick = (e) => { if (e.target === zBg) { state.zoomImage = null; render(); } };

  const flip = $('#deckFlipArea'); if (flip) flip.onclick = () => { state.deckFlipped = !state.deckFlipped; render(); };
  const dp = $('#deckPrevBtn'); if (dp) dp.onclick = () => { state.deckIdx -= 1; state.deckFlipped = false; render(); };
  const dk = $('#deckKnowBtn'); if (dk) dk.onclick = () => { const list = tools.DEFAULT_FLASHCARDS || []; const cur = list[((state.deckIdx % list.length) + list.length) % list.length]; if (cur) { const map = lsGet('awt_deck_known', {}); map[cur.id] = true; lsSet('awt_deck_known', map); } state.deckIdx += 1; state.deckFlipped = false; notify('บันทึกว่าจำได้แล้ว ✦'); render(); };
  const dr = $('#deckReviewBtn'); if (dr) dr.onclick = () => { state.deckIdx += 1; state.deckFlipped = false; render(); };
  document.querySelectorAll('[data-vfilter]').forEach((b) => { b.onclick = () => { state.vaultFilter = b.dataset.vfilter; render(); }; });

  const updateFocusUi = () => { const txt = $('#focusTimeTxt'), arc = $('#focusRingArc'); if (txt) txt.textContent = formatClockSec(state.focusLeft); if (arc) { const fCirc = 2 * Math.PI * 78; arc.setAttribute('stroke-dashoffset', (fCirc * (1 - state.focusLeft / Math.max(1, state.focusMins * 60))).toFixed(1)); } };
  document.querySelectorAll('[data-focus-min]').forEach((b) => { b.onclick = () => { if (state.focusTimerId) { clearInterval(state.focusTimerId); state.focusTimerId = null; } state.focusRunning = false; state.focusMins = Number(b.dataset.focusMin); state.focusLeft = state.focusMins * 60; render(); }; });
  const fToggle = $('#focusToggleBtn'); if (fToggle) fToggle.onclick = () => { if (state.focusRunning) { clearInterval(state.focusTimerId); state.focusTimerId = null; state.focusRunning = false; render(); } else { if (state.focusLeft <= 0) state.focusLeft = state.focusMins * 60; state.focusRunning = true; render(); state.focusTimerId = setInterval(() => { state.focusLeft -= 1; if (state.focusLeft <= 0) { clearInterval(state.focusTimerId); state.focusTimerId = null; state.focusRunning = false; state.focusLeft = state.focusMins * 60; lsSet('awt_focus_' + todayKey, lsGet('awt_focus_' + todayKey, 0) + state.focusMins); notify('✦ โฟกัสครบ ' + state.focusMins + ' นาทีแล้ว!'); render(); } else updateFocusUi(); }, 1000); } };
  const fReset = $('#focusResetBtn'); if (fReset) fReset.onclick = () => { if (state.focusTimerId) { clearInterval(state.focusTimerId); state.focusTimerId = null; } state.focusRunning = false; state.focusLeft = state.focusMins * 60; render(); };

  document.querySelectorAll('[data-plan-toggle]').forEach((el) => { el.onclick = () => { const arr = lsGet('awt_planner', tools.DEFAULT_PLANNER || []); const p = arr.find((x) => x.id === el.dataset.planToggle); if (p) { p.done = !p.done; lsSet('awt_planner', arr); render(); } }; });
  const apf = $('#addPlanForm'); if (apf) apf.onsubmit = (e) => { e.preventDefault(); const arr = lsGet('awt_planner', tools.DEFAULT_PLANNER || []); arr.unshift({ id: 'pl' + Date.now(), text: apf.elements.task.value.trim(), tag: 'แผนใหม่', done: false }); lsSet('awt_planner', arr); notify('เพิ่มลงแผนแล้ว ✦'); render(); };

  // Real Supabase & LINE API actions (Toggle LINE, Course Requests, Leave Submit)
  const toggleNotify = $('#toggleNotifyBtn');
  if (toggleNotify) toggleNotify.onclick = async () => {
    toggleNotify.disabled = true;
    try {
      const nextVal = !d.notificationsEnabled;
      await callLineApi('toggle-notifications', { enabled: nextVal });
      d.notificationsEnabled = nextVal;
      notify(nextVal ? 'เปิดรับการ์ดแจ้งเตือน LINE แล้ว' : 'ปิดแจ้งเตือนชั่วคราวแล้ว');
      render();
    } catch (err) { notify(err.message || 'เปลี่ยนการตั้งค่าไม่สำเร็จ', true); toggleNotify.disabled = false; }
  };

  document.querySelectorAll('[data-course-req]').forEach((b) => {
    b.onclick = async () => {
      const enId = b.dataset.courseReq, reqType = b.dataset.reqType;
      if (!confirm(reqType === 'renew' ? 'ยืนยันส่งคำขอต่อคอร์สให้ครู?' : 'ยืนยันส่งคำขอยุติเมื่อจบคอร์ส?')) return;
      b.disabled = true;
      try {
        if (state.authKind === 'line') await callLineApi('course-request', { enrollmentId: enId, requestType: reqType });
        else { const { error } = await state.db.from('awt_course_requests').insert({ organization_id: d.student.organization_id, student_id: d.student.id, enrollment_id: enId, request_type: reqType }); if (error) throw error; }
        notify('ส่งคำขอถึงครูเรียบร้อยแล้ว');
        await reloadActive();
      } catch (err) { notify(err.message || 'ส่งคำขอไม่สำเร็จ', true); b.disabled = false; }
    };
  });

  document.querySelectorAll('[data-leave-preset]').forEach((b) => { b.onclick = () => { const ta = $('#leaveReasonInput'); if (ta) { ta.value = b.dataset.leavePreset; ta.focus(); } document.querySelectorAll('[data-leave-preset]').forEach((x) => x.classList.remove('active')); b.classList.add('active'); }; });
  document.querySelectorAll('[data-makeup-slot]').forEach((b) => { b.onclick = () => { state.leaveMakeup = state.leaveMakeup === b.dataset.makeupSlot ? '' : b.dataset.makeupSlot; document.querySelectorAll('[data-makeup-slot]').forEach((x) => x.classList.toggle('active', x.dataset.makeupSlot === state.leaveMakeup)); }; });
  const leaveForm = $('#leaveForm');
  if (leaveForm) leaveForm.onsubmit = async (e) => {
    e.preventDefault();
    const submitBtn = leaveForm.querySelector('button[type="submit"]');
    submitBtn.disabled = true;
    const sessionId = leaveForm.elements.sessionId.value;
    const rawReason = leaveForm.elements.reason.value.trim();
    const reason = state.leaveMakeup ? `${rawReason} [จองชดเชย: ${state.leaveMakeup}]` : rawReason;
    try {
      if (state.authKind === 'line') await callLineApi('leave', { sessionId, reason });
      else {
        if (d.leave.some((l) => l.session_id === sessionId && l.status === 'pending')) throw new Error('คลาสนี้มีคำร้องรอดำเนินการแล้ว');
        const { error } = await state.db.from('awt_leave_requests').insert({ organization_id: d.student.organization_id, student_id: d.student.id, session_id: sessionId, reason });
        if (error) throw error;
      }
      state.leaveMakeup = '';
      notify('ส่งคำร้องลาเรียนเรียบร้อยแล้ว');
      await reloadActive();
    } catch (err) { notify(err.message || 'ส่งคำร้องไม่สำเร็จ', true); submitBtn.disabled = false; }
  };
}

// =========================================================================
// Boot
// =========================================================================
async function init() {
  if (config.supabaseUrl && config.supabasePublishableKey && window.supabase?.createClient) {
    state.db = window.supabase.createClient(config.supabaseUrl, config.supabasePublishableKey, {
      auth: { persistSession: true, autoRefreshToken: true }
    });
  }
  if (state.db) {
    try {
      const { data } = await state.db.auth.getSession();
      if (data?.session?.user) {
        state.emailUser = data.session.user;
        state.authKind = 'email';
        if (await loadEmailData()) render();
        return;
      }
    } catch (_) {}
  }
  if (window.liff && config.liffId) {
    try {
      await Promise.race([
        window.liff.init({ liffId: config.liffId }),
        new Promise((_, rej) => setTimeout(() => rej(new Error('LIFF timeout')), 2200))
      ]);
      state.liffReady = true;
      if (window.liff.isLoggedIn()) {
        const idToken = window.liff.getIDToken();
        if (idToken) {
          state.lineToken = idToken;
          state.authKind = 'line';
          if (await loadLineData()) render();
          return;
        }
      }
    } catch (_) { state.liffReady = false; }
  }
  authScreen();
}

init();
})();
