/* AreWarin Tutor OS v3.0 — Live Supabase Manager + LINE Flex Card Studio.
 * No service-role key in browser; all LINE pushes verified via /api/line-admin. */
(() => {
'use strict';

const root = document.getElementById('app');
const config = window.AWT_CONFIG;

const safe = (v) =>
  String(v ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const fmtDate = (v) =>
  v ? new Intl.DateTimeFormat('th-TH', { timeZone: 'Asia/Bangkok', dateStyle: 'medium' }).format(new Date(v)) : '–';
const fmtTime = (v) =>
  v ? new Intl.DateTimeFormat('th-TH', { timeZone: 'Asia/Bangkok', hour: '2-digit', minute: '2-digit', hour12: false }).format(new Date(v)) : '–';
const fmtDateTime = (v) => (v ? `${fmtDate(v)} ${fmtTime(v)} น.` : '–');
const money = (n) => Number(n || 0).toLocaleString('th-TH', { maximumFractionDigits: 2 });
const round = (n) => Math.round((Number(n) || 0) * 100) / 100;
const formatHours = (n) => round(n).toLocaleString('th-TH', { maximumFractionDigits: 2 });
const validLink = (u) => {
  try {
    const url = new URL(u);
    return url.protocol === 'https:' ? url.href : '';
  } catch {
    return '';
  }
};
const option = (id, label) => `<option value="${safe(id)}">${safe(label)}</option>`;
const empty = (s) => `<div class="empty">${safe(s)}</div>`;
const pill = (s, k = '') => `<span class="pill ${k}">${safe(s)}</span>`;
const initials = (name) =>
  String(name || '?')
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((w) => w[0] || '')
    .join('')
    .toUpperCase() || 'A';

const dtBkk = (date = new Date()) => {
  const parts = new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Asia/Bangkok',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    hourCycle: 'h23'
  }).formatToParts(date);
  const d = Object.fromEntries(parts.map((p) => [p.type, p.value]));
  return `${d.year}-${d.month}-${d.day}T${d.hour}:${d.minute}`;
};

const withThaiOffset = (v) => `${v}:00+07:00`;
const notice = (title, body) => `<div class="notice"><strong>${title}</strong><div>${body}</div></div>`;

const greetingTh = () => {
  const hour = Number(
    new Intl.DateTimeFormat('en-US', { timeZone: 'Asia/Bangkok', hour: '2-digit', hour12: false }).format(new Date())
  );
  if (hour < 12) return 'สวัสดีตอนเช้า';
  if (hour < 17) return 'สวัสดีตอนบ่าย';
  return 'สวัสดีตอนเย็น';
};

// Crisp bespoke inline SVG icons
const SVG = {
  dashboard: '<rect x="3" y="3" width="7" height="9" rx="1.5"/><rect x="14" y="3" width="7" height="5" rx="1.5"/><rect x="14" y="12" width="7" height="9" rx="1.5"/><rect x="3" y="16" width="7" height="5" rx="1.5"/>',
  students: '<path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M22 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/>',
  courses: '<path d="M4 19.5v-15A2.5 2.5 0 0 1 6.5 2H20v20H6.5a2.5 2.5 0 0 1 0-5H20"/>',
  groups: '<circle cx="12" cy="5" r="3"/><circle cx="5" cy="19" r="3"/><circle cx="19" cy="19" r="3"/><path d="M10.5 7.5 6.5 16.5"/><path d="M13.5 7.5 17.5 16.5"/>',
  enrollments: '<path d="M9 11l3 3L22 4"/><path d="M21 12v7a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11"/>',
  sessions: '<rect x="3" y="4" width="18" height="18" rx="2"/><line x1="16" y1="2" x2="16" y2="6"/><line x1="8" y1="2" x2="8" y2="6"/><line x1="3" y1="10" x2="21" y2="10"/>',
  attendance: '<circle cx="12" cy="12" r="9"/><polyline points="12 7 12 12 15.5 14"/>',
  leaves: '<path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/><line x1="9" y1="13" x2="15" y2="13"/><line x1="9" y1="17" x2="13" y2="17"/>',
  renewals: '<polyline points="23 4 23 10 17 10"/><polyline points="1 20 1 14 7 14"/><path d="M3.51 9a9 9 0 0 1 14.85-3.36L23 10M1 14l4.64 4.36A9 9 0 0 0 20.49 15"/>',
  invoices: '<rect x="2" y="5" width="20" height="14" rx="2"/><line x1="2" y1="10" x2="22" y2="10"/>',
  announcements: '<path d="m3 11 18-5v12L3 14v-3z"/><path d="M11.6 16.8a3 3 0 1 1-5.8-1.6"/>',
  cardStudio: '<rect x="3" y="4" width="18" height="16" rx="3"/><path d="M3 10h18"/><path d="M8 15h4"/>',
  notifications: '<path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9"/><path d="M13.73 21a2 2 0 0 1-3.46 0"/>',
  settings: '<circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 1 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 1 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 1 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 1 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z"/>',
  send: '<line x1="22" y1="2" x2="11" y2="13"/><polygon points="22 2 15 22 11 13 2 9 22 2"/>',
  search: '<circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/>',
  plus: '<line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/>',
  external: '<path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6"/><polyline points="15 3 21 3 21 9"/><line x1="10" y1="14" x2="21" y2="3"/>',
  logout: '<path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"/><polyline points="16 17 21 12 16 7"/><line x1="21" y1="12" x2="9" y2="12"/>',
  copy: '<rect x="9" y="9" width="13" height="13" rx="2"/><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/>',
  spark: '<path d="M12 3l2.2 6.8L21 12l-6.8 2.2L12 21l-2.2-6.8L3 12l6.8-2.2z"/>',
  mail: '<rect x="2" y="4" width="20" height="16" rx="3"/><path d="m22 7-8.97 5.7a1.94 1.94 0 0 1-2.06 0L2 7"/>',
  lock: '<rect x="3" y="11" width="18" height="11" rx="2"/><path d="M7 11V7a5 5 0 0 1 10 0v4"/>',
  eye: '<path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7-10-7-10-7Z"/><circle cx="12" cy="12" r="3"/>',
  eyeOff: '<path d="M9.88 9.88a3 3 0 1 0 4.24 4.24"/><path d="M10.73 5.08A10.43 10.43 0 0 1 12 5c6.5 0 10 7 10 7a13.16 13.16 0 0 1-1.67 2.68"/><path d="M6.61 6.61A13.52 13.52 0 0 0 2 12s3.5 7 10 7a9.74 9.74 0 0 0 5.39-1.61"/><line x1="2" y1="2" x2="22" y2="22"/>'
};

const icon = (name, cls = 'ico') => `<svg class="${cls}" viewBox="0 0 24 24" aria-hidden="true">${SVG[name] || ''}</svg>`;

const CARD_THEMES = [
  { id: 'purine', label: 'ขาวมุก–ฟ้าสกาย–ทองแชมเปญ' },
  { id: 'champagne', label: 'ทองแชมเปญ (Champagne)' },
  { id: 'slate', label: 'ฟ้ามุกสุขุม (Sapphire)' },
  { id: 'rose', label: 'แจ้งเตือนเร่งด่วน (Rose)' }
];

const state = {
  db: null,
  user: null,
  org: null,
  role: '',
  section: 'dashboard',
  items: {},
  lineAccounts: [],
  notificationJobs: [],
  selectedSession: null,
  modal: null,
  submitting: false,
  search: '',
  sessionFilter: 'all',
  invoiceFilter: 'all',
  cardDraft: {
    scope: 'all',
    studentId: '',
    courseId: '',
    themeName: 'purine',
    category: 'AREWARIN NOTIFY',
    title: 'แจ้งข่าวสารจากครู AreWarin',
    subtitle: 'อัปเดตสำคัญสำหรับนักเรียนและผู้ปกครอง',
    body: 'ขอแจ้งกำหนดการเรียนและเอกสารประกอบการสอนประจำสัปดาห์ สามารถเปิดดูรายละเอียดเพิ่มเติมได้ในสมุดการเรียนครับ',
    highlight: 'หากมีข้อสงสัย สามารถตอบกลับผ่านแชต LINE OA นี้ได้ทันที',
    actionLabel: 'เปิดสมุดการเรียน'
  }
};

const tables = [
  'students',
  'courses',
  'enrollments',
  'class_sessions',
  'attendance',
  'hour_transactions',
  'leave_requests',
  'announcements',
  'invoices',
  'course_requests',
  'class_groups',
  'group_members',
  'session_participants'
];

let toastTimer;
function toast(message, kind = false) {
  const t = document.getElementById('toast');
  if (!t) return;
  t.textContent = message;
  t.className = 'show';
  if (kind === true || kind === 'bad') t.classList.add('bad');
  else if (kind === 'warn') t.classList.add('warn');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => t.classList.remove('show'), 5500);
}

const list = (t) => state.items[t] || [];
const student = (id) => list('students').find((x) => x.id === id);
const course = (id) => list('courses').find((x) => x.id === id);
const enrollment = (id) => list('enrollments').find((x) => x.id === id);
const session = (id) => list('class_sessions').find((x) => x.id === id);
const lineAccount = (studentId) => state.lineAccounts.find((a) => a.student_id === studentId);
const remains = (en) =>
  round(
    Number(en.purchased_hours) +
      list('hour_transactions')
        .filter((t) => t.enrollment_id === en.id)
        .reduce((a, b) => a + Number(b.delta_hours), 0)
  );
const registrations = (studentId) => list('enrollments').filter((x) => x.student_id === studentId);
const attendeesFor = (ss) => {
  const inCourse = list('enrollments').filter((e) => e.course_id === ss.course_id);
  if (!ss.participants_locked) return inCourse;
  const ids = new Set(list('session_participants').filter((p) => p.session_id === ss.id).map((p) => p.enrollment_id));
  return inCourse.filter((e) => ids.has(e.id));
};
const kindName = (ss) =>
  ss.session_type === 'individual' ? 'เรียนเดี่ยว' : ss.session_type === 'mixed' ? 'เรียนกลุ่ม + เดี่ยว' : 'เรียนกลุ่ม';
const kindInfo = (ss) => kindName(ss) + (ss.group_label ? ' · ' + ss.group_label : '');
const forCourse = (courseId) => list('enrollments').filter((e) => e.course_id === courseId);
const groupsFor = (courseId) => list('class_groups').filter((g) => g.course_id === courseId);
const groupSize = (id) => list('group_members').filter((m) => m.group_id === id).length;
const classesFor = (studentId) => {
  const ids = new Set(registrations(studentId).map((e) => e.course_id));
  return list('class_sessions').filter((s) => ids.has(s.course_id));
};
const activeSessions = () =>
  list('class_sessions')
    .filter((x) => x.status === 'scheduled')
    .sort((a, b) => new Date(a.starts_at) - new Date(b.starts_at));
const orgId = () => state.org.id;
const inProgress = () => state.submitting;
const buttons = (links) => `<div class="actions">${links.join('')}</div>`;
const btn = (type, label, argument = '', klass = 'outline btnsmall') =>
  `<button class="${klass}" data-action="${type}" ${argument ? `data-id="${safe(argument)}"` : ''}>${label}</button>`;

function alerts() {
  const now = new Date();
  const notes = [];
  list('enrollments').forEach((e) => {
    const r = remains(e);
    if (r <= 4) {
      notes.push({
        kind: 'low_hours',
        refId: e.id,
        title: `${student(e.student_id)?.full_name || 'นักเรียน'} เหลือ ${formatHours(r)} ชม.`,
        desc: `คอร์ส ${course(e.course_id)?.name || '–'} · ควรส่งการ์ดแจ้งต่อคอร์สหรือยุติ`,
        type: 'warn'
      });
    }
  });
  list('leave_requests')
    .filter((l) => l.status === 'pending')
    .forEach((l) =>
      notes.push({
        kind: 'leave',
        refId: l.id,
        title: `คำขอลาของ ${student(l.student_id)?.full_name || 'นักเรียน'}`,
        desc: `${session(l.session_id)?.topic || 'คลาส'} · เหตุผล: ${l.reason}`,
        type: 'warn'
      })
    );
  list('course_requests')
    .filter((r) => r.status === 'pending')
    .forEach((r) => {
      const en = enrollment(r.enrollment_id);
      notes.push({
        kind: 'renewal',
        refId: r.id,
        title: `${student(r.student_id)?.full_name || 'นักเรียน'} ${r.request_type === 'renew' ? 'ขอต่อคอร์ส' : 'ขอยุติคอร์ส'}`,
        desc: `คอร์ส ${course(en?.course_id)?.name || '–'} · รอครูรับเรื่อง`,
        type: 'info'
      });
    });
  list('invoices')
    .filter((i) => i.status === 'unpaid' && i.due_date <= dtBkk().slice(0, 10))
    .forEach((i) =>
      notes.push({
        kind: 'invoice',
        refId: i.id,
        title: `ค่าเรียนครบกำหนด: ${student(i.student_id)?.full_name || 'นักเรียน'}`,
        desc: `ยอด ฿${money(i.amount)} · ครบกำหนด ${fmtDate(i.due_date + 'T12:00:00+07:00')}`,
        type: 'danger'
      })
    );
  const horizon = now.getTime() + 86400000;
  activeSessions()
    .filter((s) => new Date(s.starts_at) > now && new Date(s.starts_at).getTime() <= horizon)
    .forEach((s) =>
      notes.push({
        kind: 'session',
        refId: s.id,
        title: `คลาสภายใน 24 ชม.: ${s.topic}`,
        desc: `${course(s.course_id)?.name || '–'} · ${kindInfo(s)} · ${fmtDateTime(s.starts_at)}`,
        type: ''
      })
    );
  return notes;
}

function shell(inner) {
  const alertList = alerts();
  const pendingLeaves = list('leave_requests').filter((x) => x.status === 'pending').length;
  const pendingRenewals = list('course_requests').filter((x) => x.status === 'pending').length;
  const linkedCount = state.lineAccounts.filter((a) => a.notifications_enabled !== false).length;

  const menu = [
    ['dashboard', 'dashboard', 'ภาพรวม', 0],
    ['students', 'students', 'นักเรียน', 0],
    ['courses', 'courses', 'คอร์สเรียน', 0],
    ['videoStudio', 'courses', 'คอร์ส 4 แบบ & คลิป', 0],
    ['groups', 'groups', 'กลุ่มเรียน', 0],
    ['enrollments', 'enrollments', 'ลงทะเบียน', 0],
    ['sessions', 'sessions', 'ตารางเรียน', 0],
    ['attendance', 'attendance', 'ลงเวลาเรียน', 0],
    ['leaves', 'leaves', 'แจ้งลา', pendingLeaves],
    ['renewals', 'renewals', 'ต่อ / ยุติคอร์ส', pendingRenewals],
    ['invoices', 'invoices', 'ค่าเรียน', 0],
    ['examSheets', 'spark', 'คลังข้อสอบ Sheet', 0],
    ['memberAdmin', 'spark', 'สมาชิก & AI Token', 0],
    ['cardStudio', 'cardStudio', 'ส่งการ์ด LINE', 0],
    ['notifications', 'notifications', 'ศูนย์แจ้งเตือน', alertList.length],
    ['announcements', 'announcements', 'ประกาศ', 0],
    ['settings', 'settings', 'ตั้งค่า / LINE', 0]
  ];

  const sectionLabel = (idx) => {
    if (idx === 0) return '<div class="navsection">WORKSPACE</div>';
    if (idx === 7) return '<div class="navsection">OPERATIONS</div>';
    if (idx === 11) return '<div class="navsection">SUPER-APP & AI</div>';
    if (idx === 13) return '<div class="navsection">LINE & SYSTEM</div>';
    return '';
  };

  return `
  <div class="shell">
    <aside class="sidebar">
      <div class="logo">
        <span class="logo-mark">✦</span>
        <div>
          AreWarin Tutor
          <span class="logo-sub">Tutor OS · Pearl Sky</span>
        </div>
      </div>
      <nav class="navlist" aria-label="เมนูหลัก">
        ${menu
          .map(
            ([id, ic, label, badge], i) => `
          ${sectionLabel(i)}
          <button class="navbtn ${state.section === id ? 'active' : ''}" data-nav="${id}">
            ${icon(ic)}
            <span>${label}</span>
            ${badge > 0 ? `<span class="nav-badge ${id === 'notifications' ? 'warn' : ''}">${badge}</span>` : ''}
          </button>`
          )
          .join('')}
      </nav>
      <div class="sidefooter">
        <strong>${safe(state.org.name)}</strong>
        ${safe(state.user.email || '')}<br>
        <span class="xs">LINE ผูกแล้ว ${linkedCount}/${list('students').length} คน</span>
      </div>
    </aside>

    <div class="workspace">
      <header class="topbar">
        <div class="topbar-left">
          ${pill('● Supabase Live')}
          ${linkedCount ? pill(`LINE ${linkedCount} คน`, 'line') : ''}
          <button type="button" class="cmd-trigger" id="openCmdBtn">${icon('search', 'ico ico-sm')}<span>ค้นหาด่วน</span><span class="cmd-kbd">Ctrl K</span></button>
          <button type="button" class="cmd-trigger" id="openQrScanBtn"><span>✦ สแกน QR เช็กชื่อ</span></button>
        </div>
        <div class="actions">
          <span class="purine-chip">✦ AreWarin Atelier</span>
          <button type="button" class="subtle btnicon" data-nav="notifications" title="ศูนย์แจ้งเตือน" aria-label="ศูนย์แจ้งเตือน">
            ${icon('notifications')}
            ${alertList.length ? `<span class="bell-dot">${alertList.length > 9 ? '9+' : alertList.length}</span>` : ''}
          </button>
          <a class="link small" href="./index.html" target="_blank" rel="noopener noreferrer">
            หน้าหลักนักเรียน ${icon('external', 'ico ico-sm')}
          </a>
          <button class="outline btnsmall" data-action="logout">${icon('logout', 'ico ico-sm')} ออก</button>
        </div>
      </header>
      <main class="content">
        ${inner}
        <div class="footerhint">AreWarin Tutor OS v3.0 • ข้อมูลเชื่อมต่อ Supabase จริง • เวลา Asia/Bangkok • ส่งข้อความรูปแบบ LINE Flex Card</div>
      </main>
    </div>
  </div>
  ${state.modal ? dialog() : ''}`;
}

let authMode = 'signin';
let diagReport = null;

function authView(msg = '') {
  const isSignUp = authMode === 'signup';
  root.innerHTML = `
  <div class="auth-split">
    <section class="auth-showcase">
      <div class="auth-orb auth-orb-1"></div>
      <div class="auth-orb auth-orb-2"></div>
      <div class="showcase-top">
        <div class="showcase-brand">
          <span class="showcase-mark">✦</span>
          <span>AreWarin Tutor OS 4.0</span>
        </div>
        <span class="showcase-pill">Pearl · Sapphire · Champagne</span>
      </div>

      <div class="showcase-copy">
        <h1>ศูนย์บัญชาการสถาบันกวดวิชา<br>ยุคใหม่ ครบจบในระบบเดียว</h1>
        <p>บริหารนักเรียน คอร์ส 4 รูปแบบ & คอร์สคลิป, คลังข้อสอบ Google Sheets, สมาชิก VIP & คูปอง, Serine AI และส่งการ์ด LINE Flex Card ได้ในคลิกเดียว</p>
        <div class="showcase-features">
          <span class="showcase-chip">✦ คอร์ส 4 แบบ + ล็อก/ปลดล็อกคลิป</span>
          <span class="showcase-chip">✦ คลังข้อสอบ Google Sheets ฟรี 0 บาท</span>
          <span class="showcase-chip">✦ Serine AI + การ์ดแจ้งเตือน LINE</span>
        </div>
      </div>

      <div class="showcase-cards">
        <div class="glass-mini-card">
          <div class="mini-card-head">
            <span>✦ SUPER-APP COMMAND</span>
            <span>LIVE SYNC</span>
          </div>
          <div class="mini-card-title">เชื่อมต่อหน้าแอปนักเรียนแบบเรียลไทม์</div>
          <div class="mini-card-sub">QR เช็กชื่อ · ใบเสร็จ PNG · คูปอง PromptPay · คลังข้อสอบ</div>
          <div class="mini-bar"><div></div></div>
          <div style="display:flex;justify-content:space-between;font-size:11.5px;opacity:.9">
            <span>Supabase RLS + Vercel</span>
            <strong>พร้อม Deploy เว็บใหม่</strong>
          </div>
        </div>
        <div class="glass-mini-card">
          <div class="mini-card-head"><span>ZERO-COST EXAM DB</span></div>
          <div class="mini-stat-big">100%</div>
          <div style="font-size:12px;opacity:.86;line-height:1.5">รองรับ Supabase + Google Sheets Code.gs + LINE OA ปลอดภัยด้วยสิทธิ์ Owner</div>
        </div>
      </div>
    </section>

    <section class="auth-panel">
      <div class="auth-panel-top">
        <span class="purine-chip">✦ AreWarin Manager OS 4.0</span>
      </div>

      <div class="auth-card-modern">
        <p class="eyebrow" style="color:var(--brand);margin-bottom:6px">TEACHER & OWNER WORKSPACE</p>
        <h1>${isSignUp ? 'สร้างบัญชีครูเจ้าของใหม่' : 'ยินดีต้อนรับกลับ'}</h1>
        <p class="muted small" style="margin-bottom:8px">${isSignUp ? 'สำหรับเปิดเว็บไซต์ใหม่: สร้างบัญชีผู้สอนแล้วนำ SQL Owner ไปรันใน Supabase ครั้งเดียว' : 'เข้าสู่ระบบผู้สอนเพื่อจัดการตารางเรียน คอร์สคลิป ข้อสอบ และส่งการ์ด LINE'}</p>

        <div class="auth-mode-tabs" role="tablist">
          <button type="button" class="auth-mode-tab ${!isSignUp ? 'active' : ''}" id="tabAuthSignin">เข้าสู่ระบบ</button>
          <button type="button" class="auth-mode-tab ${isSignUp ? 'active' : ''}" id="tabAuthSignup">สร้างบัญชีครูใหม่</button>
        </div>

        ${msg ? notice(isSignUp ? 'แจ้งเตือนการสมัคร' : 'ยังเข้าระบบไม่ได้', safe(msg)) : ''}
        <form id="loginForm" style="margin-top:10px">
          <div class="formfield">
            <label for="email">อีเมลผู้สอน</label>
            <div class="input-icon-wrap">
              <span class="input-ico">${icon('mail', 'ico ico-sm')}</span>
              <input name="email" id="email" type="email" autocomplete="username" required placeholder="teacher@example.com" />
            </div>
          </div>
          <div class="formfield">
            <label for="password">รหัสผ่าน${isSignUp ? ' (อย่างน้อย 8 ตัวอักษร)' : ''}</label>
            <div class="input-icon-wrap has-right">
              <span class="input-ico">${icon('lock', 'ico ico-sm')}</span>
              <input name="password" id="password" type="password" ${isSignUp ? 'minlength="8"' : ''} autocomplete="${isSignUp ? 'new-password' : 'current-password'}" required placeholder="กรอกรหัสผ่านของคุณ" />
              <button type="button" class="eye-btn" id="togglePass" aria-label="แสดงหรือซ่อนรหัสผ่าน">${icon('eye', 'ico ico-sm')}</button>
            </div>
          </div>
          <button style="width:100%;min-height:48px;margin-top:4px" type="submit">${isSignUp ? 'สร้างบัญชีครูเจ้าของ →' : 'เข้าสู่ระบบผู้สอน →'}</button>
        </form>

        <div class="auth-role-switch">
          <span class="muted xs">ทางลัดเพิ่มเติม:</span>
          <div class="actions" style="gap:12px">
            <a class="link small" href="./manager-demo.html">ทดลอง Manager Demo →</a>
            <a class="link small" href="./index.html">หน้าหลักนักเรียน →</a>
          </div>
        </div>
      </div>
    </section>
  </div>`;

  document.getElementById('tabAuthSignin').onclick = () => { authMode = 'signin'; authView(); };
  document.getElementById('tabAuthSignup').onclick = () => { authMode = 'signup'; authView(); };

  const passInput = document.getElementById('password');
  const togglePass = document.getElementById('togglePass');
  if (togglePass && passInput) {
    togglePass.onclick = () => {
      const show = passInput.type === 'password';
      passInput.type = show ? 'text' : 'password';
      togglePass.innerHTML = icon(show ? 'eyeOff' : 'eye', 'ico ico-sm');
    };
  }

  const form = document.getElementById('loginForm');
  form.onsubmit = async (e) => {
    e.preventDefault();
    const submitBtn = form.querySelector('button[type=submit]');
    submitBtn.disabled = true;
    submitBtn.textContent = isSignUp ? 'กำลังสร้างบัญชี…' : 'กำลังเข้าสู่ระบบ…';
    const v = Object.fromEntries(new FormData(form));
    try {
      if (isSignUp) {
        const { data: suData, error: suErr } = await state.db.auth.signUp({
          email: v.email,
          password: v.password,
          options: { emailRedirectTo: new URL('manager.html', location.href).href }
        });
        if (suErr) throw suErr;
        if (suData?.session) {
          await boot();
        } else {
          authMode = 'signin';
          authView('สร้างบัญชีสำเร็จแล้ว! กรุณายืนยันอีเมลในกล่องจดหมาย (หรือกด Confirm User ใน Supabase → Authentication → Users) แล้วเข้าสู่ระบบได้เลย');
        }
        return;
      }
      const { error } = await state.db.auth.signInWithPassword(v);
      if (error) throw error;
      await boot();
    } catch (err) {
      const rawMsg = String(err?.message || '');
      const friendly = /invalid login credentials/i.test(rawMsg)
        ? 'อีเมลหรือรหัสผ่านไม่ถูกต้อง (หากเพิ่งเปิดเว็บใหม่ ให้กดแท็บ "สร้างบัญชีครูใหม่" ด้านบนได้เลย)'
        : /email not confirmed/i.test(rawMsg)
        ? 'อีเมลนี้ยังไม่ได้ยืนยัน กรุณากด Confirm User ใน Supabase → Authentication → Users'
        : rawMsg || 'ตรวจสอบอีเมลหรือรหัสผ่านอีกครั้ง';
      authView(friendly);
    } finally {
      submitBtn.disabled = false;
    }
  };
}

function setupError(message) {
  const email = safe(state.user?.email || 'teacher@example.com');
  const ownerSql = `do $$\ndeclare v_uid uuid; v_org uuid;\nbegin\n  select id into v_uid from auth.users where lower(email)=lower('${String(state.user?.email || 'teacher@example.com').replace(/'/g, "''")}') limit 1;\n  select id into v_org from public.awt_organizations limit 1;\n  if v_org is null then insert into public.awt_organizations(name) values ('AreWarin Tutor') returning id into v_org; end if;\n  insert into public.awt_staff_members(organization_id, user_id, role) values (v_org, v_uid, 'owner') on conflict (organization_id, user_id) do update set role='owner';\nend $$;`;
  root.innerHTML = `
  <div class="auth">
    <div class="authbox" style="max-width:560px">
      <div class="logo"><span class="logo-mark">✦</span> AreWarin Tutor OS</div>
      <h1>บัญชีนี้ยังไม่ได้รับสิทธิ์ครู (Owner)</h1>
      ${notice('ต้องเพิ่มบัญชีนี้เข้าตาราง awt_staff_members', safe(message))}
      <p class="small" style="margin-top:14px">ล็อกอินอยู่ด้วยอีเมล: <strong>${email}</strong><br>
      1. เปิด <strong>Supabase → SQL Editor</strong><br>
      2. วาง SQL ด้านล่างแล้วกด <strong>Run</strong><br>
      3. กลับมาหน้านี้แล้วกดปุ่ม <strong>ลองใหม่</strong></p>
      <textarea readonly rows="7" style="width:100%;font-family:monospace;font-size:11.5px;padding:10px;border-radius:12px;border:1px solid var(--line);background:#f8fbff;margin-top:8px">${safe(ownerSql)}</textarea>
      <div class="actions" style="margin-top:14px;flex-wrap:wrap">
        <button id="retryOwner">ลองใหม่</button>
        <button class="outline" id="copyOwnerSqlBtn" data-copy-text="${safe(ownerSql)}">คัดลอก SQL</button>
        <a class="outline" href="./manager-demo.html" style="text-decoration:none;display:inline-flex;align-items:center;padding:8px 14px">เปิด Manager Demo</a>
        <button class="outline" id="logoutOwner">ออกจากระบบ</button>
      </div>
    </div>
  </div>`;
  document.getElementById('retryOwner').onclick = () => boot();
  document.getElementById('logoutOwner').onclick = () => state.db.auth.signOut().then(() => authView());
}

async function fetchLineMeta() {
  try {
    const res = await lineAdminRequest({ action: 'linked-status' });
    state.lineAccounts = res.accounts || [];
    state.notificationJobs = res.jobs || [];
  } catch {
    // Graceful fallback: try reading directly via Supabase RLS if API isn't deployed locally
    try {
      const [a, j] = await Promise.all([
        state.db.from('line_accounts').select('student_id,notifications_enabled,linked_at').eq('organization_id', orgId()).limit(500),
        state.db
          .from('notification_jobs')
          .select('id,student_id,session_id,enrollment_id,kind,status,attempts,scheduled_at,created_at')
          .eq('organization_id', orgId())
          .order('created_at', { ascending: false })
          .limit(40)
      ]);
      if (!a.error) state.lineAccounts = a.data || [];
      if (!j.error) state.notificationJobs = j.data || [];
    } catch (_) {}
  }
}

async function boot() {
  root.innerHTML = '<div class="loading"><div class="loading-card"><div class="loading-orb"><div class="loading-mark">✦</div></div><span class="loading-badge">✦ MANAGER OS 4.0</span><div class="loading-title">AreWarin Tutor</div><div class="loading-text">กำลังเชื่อมต่อข้อมูลสถาบันจาก Supabase…</div><div class="spin"></div></div></div>';
  try {
    const { data: who, error: whoErr } = await state.db.auth.getUser();
    if (whoErr) throw whoErr;
    state.user = who.user;
    if (!state.user) {
      authView();
      return;
    }
    const { data: staff, error } = await state.db
      .from('staff_members')
      .select('organization_id,role')
      .eq('user_id', state.user.id)
      .limit(1);
    if (error) throw error;
    if (!staff?.length) {
      setupError('ไม่พบบัญชีผู้สอนใน awt_staff_members');
      return;
    }
    state.role = staff[0].role;
    const { data: org, error: orgError } = await state.db
      .from('organizations')
      .select('id,name')
      .eq('id', staff[0].organization_id)
      .single();
    if (orgError) throw orgError;
    state.org = org;
    if (!['owner', 'admin'].includes(state.role)) {
      setupError('บัญชีนี้ยังไม่มีสิทธิ์ Manager');
      return;
    }
    await refresh();
  } catch (err) {
    authView(err.message || 'โหลดข้อมูลไม่สำเร็จ');
    toast('โหลด Supabase ไม่สำเร็จ: ' + (err.message || 'เกิดข้อผิดพลาด'), true);
  }
}

const optionalTables = new Set(['course_requests', 'class_groups', 'group_members', 'session_participants']);

async function refresh() {
  const results = await Promise.all(
    tables.map((t) => state.db.from(t).select('*').eq('organization_id', orgId()).limit(1000))
  );
  const failed = results.find((r, i) => r.error && !optionalTables.has(tables[i]));
  if (failed) throw failed.error;
  tables.forEach((t, i) => (state.items[t] = results[i].error ? [] : (results[i].data || [])));
  await fetchLineMeta();
  render();
}

function heading(title, subtitle, rightHtml = '') {
  return `<div class="sectionhead"><div><h1>${title}</h1><div class="muted small">${subtitle}</div></div><div class="actions">${rightHtml}</div></div>`;
}

function table(headers, rows) {
  return rows.length
    ? `<div class="card tablewrap"><table class="datatable"><thead><tr>${headers.map((x) => `<th>${x}</th>`).join('')}</tr></thead><tbody>${rows.join('')}</tbody></table></div>`
    : empty('ยังไม่มีข้อมูลในหมวดนี้');
}

function tr(cols) {
  return `<tr>${cols.map((c) => `<td>${c}</td>`).join('')}</tr>`;
}

function progress(en) {
  const rem = remains(en);
  const used = Math.max(0, Number(en.purchased_hours) - rem);
  const p = Math.min(100, Math.round((100 * used) / Math.max(0.01, Number(en.purchased_hours))));
  return `<div class="progress ${rem <= 4 ? 'warn' : ''}" style="min-width:110px"><div style="width:${p}%"></div></div><small class="muted">${formatHours(used)}/${formatHours(en.purchased_hours)} ชม. (${p}%)</small>`;
}

function searchBar(placeholder) {
  return `<div class="searchbox">${icon('search')}<input type="search" id="liveSearch" placeholder="${safe(placeholder)}" value="${safe(state.search)}" autocomplete="off" /></div>`;
}

// =========================================================================
// Pages
// =========================================================================

function dashboard() {
  const now = new Date();
  const up = activeSessions()
    .filter((s) => new Date(s.ends_at) > now)
    .slice(0, 5);
  const due = list('invoices').filter((x) => x.status === 'unpaid');
  const dueSum = due.reduce((a, x) => a + Number(x.amount), 0);
  const n = alerts();
  const linkedCount = state.lineAccounts.filter((a) => a.notifications_enabled !== false).length;
  const sentToday = state.notificationJobs.filter((j) => j.status === 'sent').length;

  return `
  <section class="mgr-v4-hero">
    <div class="mgr-v4-hero-top">
      <div>
        <span class="mgr-v4-badge">✦ AREWARIN MANAGER OS 4.0 · LIVE COMMAND</span>
        <h1 style="margin:12px 0 6px;color:#ffffff">${greetingTh()}, ${safe(state.org.name)}</h1>
        <p style="margin:0;color:rgba(232,243,255,0.88);font-size:13.5px;max-width:560px">
          ศูนย์บัญชาการสถาบันครบวงจร: คอร์ส 4 รูปแบบ & คอร์สคลิป, คลังข้อสอบ Google Sheets, สมาชิก VIP, Serine AI และส่งการ์ด LINE Flex Card
        </p>
      </div>
      <div class="actions">
        ${btn('newStudent', `${icon('plus', 'ico ico-sm')} เพิ่มนักเรียน`, '', 'mgr-v4-dock-btn gold')}
        ${btn('gotoCardStudio', `${icon('cardStudio', 'ico ico-sm')} ส่งการ์ด LINE`, '', 'mgr-v4-dock-btn')}
      </div>
    </div>
    <div class="mgr-v4-quickdock">
      ${btn('newSession', `${icon('plus', 'ico ico-sm')} สร้างคลาสใหม่`, '', 'mgr-v4-dock-btn')}
      <button type="button" class="mgr-v4-dock-btn" id="dashQrScanBtn">✦ สแกน QR เช็กชื่อ</button>
      <button type="button" class="mgr-v4-dock-btn" data-nav="videoStudio">🎬 คอร์ส 4 แบบ & คลิป</button>
      <button type="button" class="mgr-v4-dock-btn" data-nav="examSheets">📊 คลังข้อสอบ Sheet</button>
      <button type="button" class="mgr-v4-dock-btn" data-nav="memberAdmin">👑 สมาชิก & AI Token</button>
      <button type="button" class="mgr-v4-dock-btn" data-nav="settings">🩺 ตรวจสถานะระบบ</button>
    </div>
  </section>

  <section class="mgr-v4-kpi-grid">
    <div class="mgr-v4-kpi gem-sky" style="cursor:pointer" data-nav="students">
      <div class="mgr-v4-kpi-top"><span class="mgr-v4-kpi-ico">👩‍🎓</span><span class="pill ok">LINE ${linkedCount} คน</span></div>
      <div class="mgr-v4-kpi-val">${list('students').length}</div>
      <div class="mgr-v4-kpi-lbl">นักเรียนทั้งหมด · ผูก LINE ${linkedCount} คน</div>
    </div>
    <div class="mgr-v4-kpi gem-mint" style="cursor:pointer" data-nav="courses">
      <div class="mgr-v4-kpi-top"><span class="mgr-v4-kpi-ico">📚</span><span class="pill">${list('enrollments').length} ลงทะเบียน</span></div>
      <div class="mgr-v4-kpi-val">${list('courses').length} คอร์ส</div>
      <div class="mgr-v4-kpi-lbl">คอร์สเรียน & คลาสตามกำหนด ${activeSessions().length}</div>
    </div>
    <div class="mgr-v4-kpi gem-gold" style="cursor:pointer" data-nav="invoices">
      <div class="mgr-v4-kpi-top"><span class="mgr-v4-kpi-ico">💳</span><span class="pill warn">${due.length} บิลค้าง</span></div>
      <div class="mgr-v4-kpi-val">฿${money(dueSum)}</div>
      <div class="mgr-v4-kpi-lbl">ค่าเรียนรอชำระ · แจ้งเตือน ${n.length} รายการ</div>
    </div>
    <div class="mgr-v4-kpi gem-royal" style="cursor:pointer" data-nav="notifications">
      <div class="mgr-v4-kpi-top"><span class="mgr-v4-kpi-ico">💌</span><span class="pill line">LINE Flex</span></div>
      <div class="mgr-v4-kpi-val">${sentToday}</div>
      <div class="mgr-v4-kpi-lbl">การ์ด LINE ที่ส่งสำเร็จในระบบ</div>
    </div>
  </section>

  <div class="bento">

    <section class="card span2">
      <div class="flex between" style="margin-bottom:12px">
        <h2 style="margin:0">คลาสเรียนถัดไป</h2>
        ${btn('gotoSessions', 'ดูตารางทั้งหมด')}
      </div>
      <div class="list">
        ${
          up
            .map(
              (s) => `
          <div class="listitem">
            <div class="itemtext">
              <div class="itemtitle">${safe(s.topic)}</div>
              <div class="muted small">${safe(course(s.course_id)?.name || '–')} · ${safe(kindInfo(s))}</div>
              <div class="muted xs">${fmtDateTime(s.starts_at)} – ${fmtTime(s.ends_at)} น.</div>
            </div>
            <div class="actions">
              ${btn('remindClass', `${icon('send', 'ico ico-sm')} เตือน LINE`, s.id, 'subtle btnsmall')}
              ${btn('detail', 'ดูคลาส', s.id)}
            </div>
          </div>`
            )
            .join('') || empty('ยังไม่มีคลาสเรียนในอนาคต กดสร้างคลาสใหม่ได้เลย')
        }
      </div>
    </section>

    <section class="card span2">
      <div class="flex between" style="margin-bottom:12px">
        <h2 style="margin:0">ศูนย์แจ้งเตือนอัจฉริยะ</h2>
        ${btn('gotoNotifications', 'เปิดทั้งหมด')}
      </div>
      <div class="list">
        ${
          n
            .slice(0, 5)
            .map(
              (x) => `
          <div class="listitem">
            <div class="itemtext">
              <div class="itemtitle">${safe(x.title)}</div>
              <div class="muted small">${safe(x.desc)}</div>
            </div>
            <div class="actions">
              ${alertQuickAction(x)}
              ${pill(x.type === 'danger' ? 'ด่วน' : x.type === 'warn' ? 'ติดตาม' : 'ใกล้ถึง', x.type)}
            </div>
          </div>`
            )
            .join('') || empty('ยอดเยี่ยม! ไม่มีรายการค้างที่ต้องติดตามในตอนนี้')
        }
      </div>
    </section>
  </div>`;
}

function alertQuickAction(a) {
  if (a.kind === 'low_hours') return btn('notifyLowHours', `${icon('send', 'ico ico-sm')} การ์ดเตือน`, a.refId, 'outline btnsmall');
  if (a.kind === 'invoice') return btn('notifyInvoice', `${icon('send', 'ico ico-sm')} การ์ดค่าเรียน`, a.refId, 'outline btnsmall');
  if (a.kind === 'session') return btn('remindClass', `${icon('send', 'ico ico-sm')} การ์ดเตือนคลาส`, a.refId, 'outline btnsmall');
  if (a.kind === 'leave') return btn('gotoLeaves', 'ตรวจคำลา', '', 'subtle btnsmall');
  if (a.kind === 'renewal') return btn('gotoRenewals', 'ดูคำขอ', '', 'subtle btnsmall');
  return '';
}

function studentsPage() {
  const q = state.search.trim().toLowerCase();
  const filtered = list('students').filter(
    (s) => !q || s.full_name.toLowerCase().includes(q) || s.student_code.toLowerCase().includes(q)
  );
  const rows = filtered.map((s) => {
    const acc = lineAccount(s.id);
    const regs = registrations(s.id);
    const enrolled = regs.length > 0;
    return tr([
      `<div class="flex"><span class="avatar">${safe(initials(s.full_name))}</span><div><b>${safe(s.full_name)}</b><div class="muted xs">${safe(s.student_code)}</div></div></div>`,
      !enrolled
        ? pill('ยังไม่ลงคอร์ส', 'warn')
        : acc
        ? acc.notifications_enabled === false
          ? pill('ปิดแจ้งเตือน', 'grey')
          : pill('● LINE เชื่อมแล้ว', 'line')
        : pill('รอผูก LINE', 'info'),
      enrolled ? `${regs.length} คอร์ส` : '<span class="muted">0 คอร์ส</span>',
      regs.map((e) => `${safe(course(e.course_id)?.name || '')} · <b>${formatHours(remains(e))} ชม.</b>`).join('<br>') || '–',
      buttons(
        enrolled
          ? [
              btn('newEnrollmentFor', '＋ ลงคอร์ส', s.id),
              btn('generateInvite', 'รหัสเชิญ LINE', s.id, 'subtle btnsmall'),
              ...(acc ? [btn('openCardForStudent', `${icon('send', 'ico ico-sm')} ส่งการ์ด`, s.id, 'line-cta btnsmall')] : [])
            ]
          : [btn('newEnrollmentFor', '＋ ลงคอร์สก่อนเปิด LINE', s.id, '')]
      )
    ]);
  });

  return `
  ${heading('นักเรียน', 'จัดการรายชื่อ ตรวจสอบสิทธิ์การลงคอร์ส และออกรหัสเชิญ LINE เฉพาะนักเรียนที่ลงเรียนแล้ว', btn('newStudent', `${icon('plus', 'ico ico-sm')} เพิ่มนักเรียน`, '', ''))}
  <div class="toolbar">${searchBar('ค้นหาชื่อ หรือ รหัสนักเรียน…')}<span class="muted small">แสดง ${filtered.length} จาก ${list('students').length} คน</span></div>
  ${table(['นักเรียน', 'สถานะ LINE', 'คอร์ส', 'ชั่วโมงคงเหลือ', 'ดำเนินการ'], rows)}
  ${notice('สิทธิ์ระบบแจ้งเตือน LINE (เฉพาะนักเรียนที่ลงเรียน)', 'ต้องลงทะเบียนคอร์สเรียนให้นักเรียนอย่างน้อย 1 คอร์สก่อน จึงจะสร้างรหัสเชิญผูก LINE และรับการ์ดแจ้งเตือนค่าเรียน/ตารางเรียนได้')}`;
}

function coursesPage() {
  const rows = list('courses').map((c) =>
    tr([
      `<b>${safe(c.name)}</b>`,
      `${formatHours(c.default_hours)} ชม.`,
      `<b>฿${money(c.price)}</b>`,
      `${list('enrollments').filter((e) => e.course_id === c.id).length} คน`,
      btn('newEnrollmentForCourse', '＋ ลงทะเบียน', c.id)
    ])
  );
  return `
  ${heading('คอร์สเรียน', 'กำหนดแพ็กเกจชั่วโมงเรียนและราคาต่อคอร์ส', btn('newCourse', `${icon('plus', 'ico ico-sm')} เพิ่มคอร์ส`, '', ''))}
  ${table(['ชื่อคอร์ส', 'ชั่วโมงเริ่มต้น', 'ราคา', 'ผู้ลงทะเบียน', 'จัดการ'], rows)}`;
}

function enrollmentsPage() {
  const rows = list('enrollments').map((e) => {
    const rem = remains(e);
    return tr([
      `<b>${safe(student(e.student_id)?.full_name || '–')}</b>`,
      safe(course(e.course_id)?.name || '–'),
      `${formatHours(e.purchased_hours)} ชม.`,
      `<b style="color:${rem <= 4 ? 'var(--warn-ink)' : 'inherit'}">${formatHours(rem)} ชม.</b> ${rem <= 4 ? pill('ใกล้หมด', 'warn') : ''}`,
      progress(e),
      rem <= 4 ? btn('notifyLowHours', `${icon('send', 'ico ico-sm')} การ์ดเตือน`, e.id) : '<span class="muted xs">ปกติ</span>'
    ]);
  });
  return `
  ${heading('ลงทะเบียนคอร์ส', 'ติดตามชั่วโมงที่ซื้อ ใช้ไป คงเหลือ และส่งการ์ดเตือนเมื่อใกล้หมด', btn('newEnrollment', `${icon('plus', 'ico ico-sm')} ลงทะเบียนใหม่`, '', ''))}
  ${table(['นักเรียน', 'คอร์ส', 'ชั่วโมงที่ซื้อ', 'คงเหลือ', 'ความคืบหน้า', 'แจ้งเตือน'], rows)}`;
}

function groupsPage() {
  const rows = list('class_groups').map((g) =>
    tr([
      `<b>${safe(g.name)}</b>`,
      safe(course(g.course_id)?.name || '–'),
      pill(`${groupSize(g.id)} คน`, 'info'),
      list('group_members')
        .filter((m) => m.group_id === g.id)
        .map((m) => safe(student(enrollment(m.enrollment_id)?.student_id)?.full_name || '–'))
        .join(', ') || '–',
      btn('editGroup', 'แก้ไขกลุ่ม', g.id)
    ])
  );
  return `
  ${heading('กลุ่มเรียน', 'นักเรียนหนึ่งคนอยู่ได้หลายกลุ่ม และยังเรียนเดี่ยวควบคู่กันได้', btn('newGroup', `${icon('plus', 'ico ico-sm')} สร้างกลุ่มใหม่`, '', ''))}
  ${table(['ชื่อกลุ่ม', 'คอร์ส', 'สมาชิก', 'รายชื่อ', 'จัดการ'], rows)}
  ${notice('กลุ่มเรียนเชื่อมกับตารางเรียน', 'สร้างกลุ่มก่อน จากนั้นไปสร้างคลาส เลือกเรียนกลุ่มหรือกลุ่ม + เดี่ยว ระบบจะล็อกรายชื่อผู้เรียนของคลาสนั้นไว้โดยอัตโนมัติ')}`;
}

function sessionsPage() {
  const q = state.search.trim().toLowerCase();
  const arr = [...list('class_sessions')]
    .filter((s) => {
      if (state.sessionFilter !== 'all' && s.status !== state.sessionFilter) return false;
      if (!q) return true;
      return (
        s.topic.toLowerCase().includes(q) ||
        (course(s.course_id)?.name || '').toLowerCase().includes(q) ||
        (s.group_label || '').toLowerCase().includes(q)
      );
    })
    .sort((a, b) => new Date(b.starts_at) - new Date(a.starts_at));

  const rows = arr.map((s) =>
    tr([
      `<b>${safe(s.topic)}</b><div class="muted xs">${safe(course(s.course_id)?.name || '–')}</div>`,
      `${fmtDate(s.starts_at)}<div class="muted xs">${fmtTime(s.starts_at)}–${fmtTime(s.ends_at)} น.</div><div style="margin-top:4px">${pill(kindInfo(s), 'info')}</div>`,
      s.status === 'cancelled'
        ? pill('ยกเลิก', 'danger')
        : s.status === 'completed'
        ? pill('จบแล้ว', 'grey')
        : pill('ตามกำหนด'),
      `${attendeesFor(s).length} คน`,
      buttons([
        btn('detail', 'ดูรายละเอียด', s.id),
        ...(s.status === 'scheduled'
          ? [
              btn('remindClass', `${icon('send', 'ico ico-sm')} การ์ดเตือน`, s.id, 'line-cta btnsmall'),
              btn('openCancelClass', 'ยกเลิก', s.id, 'danger btnsmall')
            ]
          : [])
      ])
    ])
  );

  return `
  ${heading('ตารางเรียน', 'กำหนดวันเวลา ลิงก์ห้องเรียน และส่งการ์ดแจ้งเตือนคลาสทาง LINE ได้ทันที', btn('newSession', `${icon('plus', 'ico ico-sm')} สร้างคลาสใหม่`, '', ''))}
  <div class="toolbar">
    ${searchBar('ค้นหาหัวข้อคลาส คอร์ส หรือชื่อกลุ่ม…')}
    <div class="filter-tabs">
      ${[
        ['all', 'ทั้งหมด'],
        ['scheduled', 'ตามกำหนด'],
        ['completed', 'จบแล้ว'],
        ['cancelled', 'ยกเลิก']
      ]
        .map(
          ([v, l]) =>
            `<button type="button" class="filter-tab ${state.sessionFilter === v ? 'active' : ''}" data-session-filter="${v}">${l}</button>`
        )
        .join('')}
    </div>
  </div>
  ${table(['คลาส / คอร์ส', 'วันและเวลา', 'สถานะ', 'นักเรียน', 'ดำเนินการ'], rows)}`;
}

function detailPage() {
  const s = session(state.selectedSession);
  if (!s) {
    state.section = 'sessions';
    return sessionsPage();
  }
  const e = attendeesFor(s);
  return `
  <div class="flex between wrap" style="margin-bottom:16px">
    ${btn('gotoSessions', '← กลับไปตารางเรียน', '', 'subtle btnsmall')}
    <div class="actions">
      ${s.status === 'scheduled' ? btn('remindClass', `${icon('send', 'ico ico-sm')} ส่งการ์ดเตือนคลาสทาง LINE`, s.id, 'line-cta btnsmall') : ''}
      ${btn('attendanceFor', 'เช็กชื่อ / ลงเวลาเรียน', s.id, '')}
    </div>
  </div>
  <section class="classhero">
    <span class="eyebrow" style="color:rgba(255,255,255,0.8)">CLASS DETAILS</span>
    <h1 style="margin:12px 0 6px">${safe(s.topic)}</h1>
    <p class="muted" style="margin-bottom:14px">${safe(course(s.course_id)?.name || '–')} · ${safe(kindInfo(s))} · ${fmtDateTime(s.starts_at)} – ${fmtTime(s.ends_at)} น.</p>
    ${s.status === 'cancelled' ? pill('ยกเลิกคลาส', 'danger') : s.status === 'completed' ? pill('จบแล้ว', 'grey') : pill('กำหนดเรียนแล้ว')}
  </section>
  <div class="rowcards" style="margin-top:16px">
    <div class="card">
      <h2>ข้อมูลห้องเรียน</h2>
      <div class="classinfo">
        <div class="infotile"><span>วันเรียน</span><b>${fmtDate(s.starts_at)}</b></div>
        <div class="infotile"><span>เวลา</span><b>${fmtTime(s.starts_at)}–${fmtTime(s.ends_at)} น.</b></div>
        <div class="infotile"><span>ผู้เรียน</span><b>${e.length} คน</b></div>
      </div>
      <hr class="divider"/>
      ${
        s.status === 'cancelled'
          ? notice('คลาสถูกยกเลิก', safe(s.cancel_reason || 'ไม่สามารถเข้าร่วมคลาสนี้ได้'))
          : validLink(s.meeting_url)
          ? `<a class="link" style="display:inline-flex;padding:12px 16px;background:var(--brand-soft);border-radius:12px" href="${safe(validLink(s.meeting_url))}" target="_blank" rel="noopener noreferrer">เปิดห้องเรียนออนไลน์ ${icon('external', 'ico ico-sm')}</a>`
          : `<div class="note">ยังไม่ได้ระบุลิงก์ออนไลน์ (คลาสออนไซต์ หรือเพิ่มลิงก์เมื่อสร้างคลาสใหม่)</div>`
      }
    </div>
    <div class="card">
      <h2>การจัดการคลาส</h2>
      <p class="small"><b>รหัสคลาส</b><br><span class="muted xs">${safe(s.id)}</span></p>
      <p class="small"><b>รูปแบบการเรียน</b><br><span class="muted">${safe(kindInfo(s))}</span></p>
      <div class="actions" style="margin-top:16px">
        ${btn('attendanceFor', 'ลงเวลาเรียน', s.id)}
        ${s.status === 'scheduled' ? btn('openCancelClass', 'ยกเลิกคลาส & แจ้ง LINE', s.id, 'danger btnsmall') : ''}
      </div>
    </div>
  </div>
  <div class="card" style="margin-top:16px">
    <h2>นักเรียนในคลาส (${e.length} คน)</h2>
    <div class="list">
      ${
        e
          .map((x) => {
            const stObj = student(x.student_id);
            const acc = lineAccount(x.student_id);
            return `
          <div class="listitem">
            <div class="flex">
              <span class="avatar">${safe(initials(stObj?.full_name))}</span>
              <div>
                <b>${safe(stObj?.full_name || '–')}</b>
                <div class="muted xs">คงเหลือ ${formatHours(remains(x))} ชั่วโมง · ${acc ? 'ผูก LINE แล้ว' : 'ยังไม่ผูก LINE'}</div>
              </div>
            </div>
            ${btn('attendanceFor', 'ลงเวลาเรียน', s.id)}
          </div>`;
          })
          .join('') || empty('ยังไม่มีนักเรียนที่ลงทะเบียนในคลาสนี้')
      }
    </div>
  </div>`;
}

function attendancePage() {
  const rows = [...list('class_sessions')]
    .filter((s) => s.status !== 'cancelled')
    .sort((a, b) => new Date(b.starts_at) - new Date(a.starts_at))
    .map((s) =>
      tr([
        `<b>${safe(s.topic)}</b><div class="muted xs">${safe(kindInfo(s))}</div>`,
        safe(course(s.course_id)?.name || '–'),
        fmtDateTime(s.starts_at),
        pill(`${list('attendance').filter((a) => a.session_id === s.id).length}/${attendeesFor(s).length} คน`, 'info'),
        btn('attendanceFor', 'เช็กชื่อ / ลงเวลา', s.id)
      ])
    );

  const histRows = list('attendance')
    .slice()
    .sort((a, b) => new Date(b.created_at) - new Date(a.created_at))
    .map((a) => {
      const en = enrollment(a.enrollment_id);
      const se = session(a.session_id);
      return tr([
        `<b>${safe(student(en?.student_id)?.full_name || '–')}</b>`,
        `${safe(se?.topic || '–')}<div class="muted xs">${safe(se ? kindName(se) : '')}</div>`,
        safe(a.lesson_date || '–'),
        a.status === 'present' ? `${fmtTime(a.check_in_at)}–${fmtTime(a.check_out_at)} น.` : '–',
        `<b>${formatHours(a.hours)} ชม.</b>`,
        a.status === 'present' ? pill('มาเรียน') : a.status === 'excused' ? pill('ลา', 'warn') : pill('ขาด', 'grey'),
        btn('notifyAttendance', `${icon('send', 'ico ico-sm')} ส่งการ์ดสรุป`, a.id, 'outline btnsmall')
      ]);
    });

  const hasSheet = !!(window.AWT_TOOLS?.getGoogleSheetExamUrl && window.AWT_TOOLS.getGoogleSheetExamUrl());
  return `
  ${heading(
    'ลงเวลาเรียน (ซิงก์ Google Sheet อัตโนมัติ)',
    'ทุกครั้งที่บันทึกเวลาเรียน ระบบจะหักชั่วโมงใน Supabase ส่งการ์ด LINE และบันทึกลงแท็บ AttendanceLog ใน Google Sheet ให้อัตโนมัติ',
    buttons([
      btn('syncAllAttendanceToSheet', '📊 ส่งประวัติทั้งหมดขึ้น Sheet', '', 'outline btnsmall'),
      `<span class="pill ${hasSheet ? 'ok' : 'warn'}">${hasSheet ? '● Google Sheet พร้อมซิงก์' : 'ตั้ง URL Sheet ในเมนูคลังข้อสอบ'}</span>`
    ])
  )}
  ${table(['คลาส', 'คอร์ส', 'วันเวลา', 'บันทึกแล้ว', ''], rows)}
  <h2 style="margin:26px 0 12px">ประวัติลงเวลาเรียน</h2>
  ${table(['นักเรียน', 'คลาส', 'วันที่เรียนจริง', 'เวลาเข้า–ออก', 'ชั่วโมง', 'สถานะ', 'แจ้ง LINE'], histRows)}`;
}

function leavesPage() {
  const rows = list('leave_requests')
    .slice()
    .sort((a, b) => new Date(b.created_at) - new Date(a.created_at))
    .map((l) =>
      tr([
        `<b>${safe(student(l.student_id)?.full_name || '–')}</b>`,
        safe(session(l.session_id)?.topic || '–'),
        safe(l.reason),
        l.status === 'pending' ? pill('รอดำเนินการ', 'warn') : l.status === 'approved' ? pill('รับทราบแล้ว') : pill('ไม่อนุมัติ', 'danger'),
        l.status === 'pending'
          ? buttons([
              btn('approveLeave', 'รับทราบ & แจ้งการ์ด', l.id),
              btn('rejectLeave', 'ไม่อนุมัติ', l.id, 'danger btnsmall')
            ])
          : btn('resendLeaveCard', `${icon('send', 'ico ico-sm')} ส่งการ์ดซ้ำ`, l.id, 'subtle btnsmall')
      ])
    );
  return `
  ${heading('คำร้องลาเรียน', 'อนุมัติหรือปฏิเสธคำลาพร้อมส่งการ์ดแจ้งผลอัตโนมัติไปยัง LINE นักเรียน', btn('newLeave', `${icon('plus', 'ico ico-sm')} บันทึกคำร้องลา`, '', ''))}
  ${table(['นักเรียน', 'คลาสที่ลา', 'เหตุผล', 'สถานะ', 'ดำเนินการ'], rows)}`;
}

function renewalsPage() {
  const rows = list('course_requests')
    .slice()
    .sort((a, b) => new Date(b.created_at) - new Date(a.created_at))
    .map((r) => {
      const en = enrollment(r.enrollment_id);
      return tr([
        `<b>${safe(student(r.student_id)?.full_name || '–')}</b>`,
        safe(course(en?.course_id)?.name || '–'),
        r.request_type === 'renew' ? pill('ขอต่อคอร์ส', 'info') : pill('ขอยุติคอร์ส', 'grey'),
        r.status === 'pending' ? pill('รอครูรับเรื่อง', 'warn') : r.status === 'approved' ? pill('รับเรื่องแล้ว') : pill('ปฏิเสธ', 'danger'),
        r.status === 'pending'
          ? buttons([
              btn('acceptRequest', 'รับเรื่อง & แจ้งการ์ด', r.id),
              btn('rejectRequest', 'ปฏิเสธ', r.id, 'danger btnsmall')
            ])
          : '–'
      ]);
    });
  return `
  ${heading('คำขอต่อ / ยุติคอร์ส', 'นักเรียนส่งคำขอได้เมื่อชั่วโมงเรียนคงเหลือไม่เกิน 4 ชั่วโมง และรับการ์ดแจ้งผลผ่าน LINE ทันที')}
  ${table(['นักเรียน', 'คอร์ส', 'ประเภทคำขอ', 'สถานะ', 'ดำเนินการ'], rows)}
  ${notice('หมายเหตุการจัดการแพ็กเกจ', 'เมื่อรับเรื่องขอต่อคอร์สแล้ว โปรดเพิ่มรายการลงทะเบียน/ค่าเรียนตามแพ็กเกจที่ตกลงกับนักเรียน')}`;
}

function invoicesPage() {
  const arr = list('invoices')
    .filter((i) => state.invoiceFilter === 'all' || i.status === state.invoiceFilter)
    .sort((a, b) => String(b.due_date || '').localeCompare(String(a.due_date || '')));

  const rows = arr.map((i) => {
    const enrolled = registrations(i.student_id).length > 0;
    return tr([
      `<b>${safe(student(i.student_id)?.full_name || '–')}</b>${!enrolled ? `<div style="margin-top:4px">${pill('ยังไม่ลงคอร์ส', 'grey')}</div>` : ''}`,
      `<b>฿${money(i.amount)}</b>`,
      fmtDate(i.due_date + 'T12:00:00+07:00'),
      i.status === 'paid' ? pill('ชำระแล้ว') : i.status === 'void' ? pill('ยกเลิก', 'grey') : pill('รอชำระ', 'warn'),
      buttons([
        ...(i.status === 'unpaid' ? [btn('paidInvoice', 'ยืนยันรับชำระ', i.id)] : []),
        ...(i.status !== 'void' && enrolled
          ? [btn('notifyInvoice', `${icon('send', 'ico ico-sm')} ${i.status === 'paid' ? 'การ์ดใบเสร็จ' : 'การ์ดแจ้งยอด'}`, i.id, 'subtle btnsmall')]
          : [])
      ])
    ]);
  });

  return `
  ${heading('ค่าเรียน', 'ติดตามรายการเรียกเก็บเงิน พร้อมส่งการ์ดแจ้งยอดหรือการ์ดยืนยันรับชำระทาง LINE', btn('newInvoice', `${icon('plus', 'ico ico-sm')} เพิ่มยอดค่าเรียน`, '', ''))}
  <div class="toolbar">
    <div class="filter-tabs">
      ${[
        ['all', 'ทั้งหมด'],
        ['unpaid', 'รอชำระ'],
        ['paid', 'ชำระแล้ว']
      ]
        .map(
          ([v, l]) =>
            `<button type="button" class="filter-tab ${state.invoiceFilter === v ? 'active' : ''}" data-invoice-filter="${v}">${l}</button>`
        )
        .join('')}
    </div>
  </div>
  ${table(['นักเรียน', 'ยอดเงิน', 'วันครบกำหนด', 'สถานะ', 'ดำเนินการ'], rows)}`;
}

function announcementPage() {
  return `
  ${heading('ประกาศในระบบ', 'ประกาศที่จะแสดงในหน้า Student Portal และสามารถส่งต่อเป็นการ์ด LINE ได้ทันที', btn('newAnnouncement', `${icon('plus', 'ico ico-sm')} เขียนประกาศ`, '', ''))}
  <div class="list">
    ${
      [...list('announcements')]
        .sort((a, b) => new Date(b.created_at) - new Date(a.created_at))
        .map(
          (a) => `
      <section class="card">
        <div class="flex between wrap" style="margin-bottom:8px">
          <h2 style="margin:0">${safe(a.title)}</h2>
          <div class="actions">
            <span class="muted xs">${fmtDate(a.created_at)}</span>
            ${btn('promoteAnnouncementToCard', `${icon('send', 'ico ico-sm')} ส่งเป็นการ์ด LINE`, a.id, 'line-cta btnsmall')}
          </div>
        </div>
        <div style="white-space:pre-wrap;line-height:1.7;color:var(--ink-2)">${safe(a.body)}</div>
      </section>`
        )
        .join('') || empty('ยังไม่มีประกาศ กดปุ่มเขียนประกาศด้านบนได้เลย')
    }
  </div>`;
}

// =========================================================================
// LINE Flex Card Studio — Live Visual Preview + Instant Send
// =========================================================================
function flexPreviewHtml(d) {
  const t = d.themeName || 'purine';
  return `
  <div class="line-chat-stage">
    <div class="line-chat-bar">
      <span>‹ AreWarin Tutor OA</span>
      <span>LINE Flex Card Preview</span>
    </div>
    <div class="flex-bubble">
      <div class="flex-header t-${safe(t)}">
        <div class="flex-head-top">
          <span class="flex-brand">✦ AREWARIN TUTOR</span>
          <span class="flex-cat">${safe((d.category || 'AREWARIN NOTIFY').toUpperCase())}</span>
        </div>
        <div class="flex-title">${safe(d.title || 'หัวข้อการ์ด')}</div>
        ${d.subtitle ? `<div class="flex-sub">${safe(d.subtitle)}</div>` : ''}
      </div>
      <div class="flex-body">
        <div class="flex-msgbox">${safe(d.body || 'เนื้อหาข้อความของการ์ดจะแสดงตรงนี้')}</div>
        ${
          d.highlight
            ? `<div class="flex-callout t-${safe(t)}"><strong>✦ หมายเหตุสำคัญ</strong><br>${safe(d.highlight)}</div>`
            : ''
        }
      </div>
      <div class="flex-footer">
        <div class="flex-btn-sim t-${safe(t)}">${safe(d.actionLabel || 'เปิดสมุดการเรียน')}</div>
      </div>
    </div>
  </div>`;
}

function cardStudioPage() {
  const d = state.cardDraft;
  const enrolledList = list('students').filter((s) => registrations(s.id).length > 0);
  const linkedStudents = enrolledList.filter((s) => {
    const acc = lineAccount(s.id);
    return acc && acc.notifications_enabled !== false;
  });
  return `
  ${heading(
    'LINE Flex Card Studio',
    'ออกแบบและส่งการ์ดแจ้งเตือนเฉพาะนักเรียนที่ลงทะเบียนคอร์สและผูก LINE แล้ว',
    pill(`นักเรียนที่ลงเรียน & ผูก LINE ${linkedStudents.length} คน`, 'line')
  )}
  <div class="studio-layout">
    <section class="card">
      <h2>ตั้งค่าการ์ดและผู้รับ</h2>
      <form id="cardStudioForm">
        <div class="formfield">
          <label>เลือกธีมสีของการ์ด</label>
          <div class="card-theme-picker">
            ${CARD_THEMES.map(
              (ct) =>
                `<button type="button" class="card-theme-chip ${d.themeName === ct.id ? 'active' : ''}" data-card-theme="${ct.id}">${ct.label}</button>`
            ).join('')}
          </div>
        </div>
        <div class="grid2">
          <div class="formfield">
            <label>กลุ่มผู้รับ</label>
            <select name="scope" id="cardScope">
              <option value="all" ${d.scope === 'all' ? 'selected' : ''}>นักเรียนที่ลงเรียนและผูก LINE ทั้งหมด (${linkedStudents.length} คน)</option>
              <option value="course" ${d.scope === 'course' ? 'selected' : ''}>เฉพาะนักเรียนในคอร์ส</option>
              <option value="student" ${d.scope === 'student' ? 'selected' : ''}>ส่งเฉพาะรายบุคคล</option>
            </select>
          </div>
          <div class="formfield">
            <label>ป้ายหมวดหมู่บนหัวการ์ด</label>
            <input name="category" value="${safe(d.category)}" maxlength="28" placeholder="เช่น ANNOUNCEMENT / REMINDER" />
          </div>
        </div>
        ${
          d.scope === 'student'
            ? `<div class="formfield"><label>เลือกนักเรียนปลายทาง (เฉพาะผู้ที่ลงคอร์สแล้ว)</label><select name="studentId" required><option value="">-- เลือกนักเรียน --</option>${enrolledList
                .map((s) => {
                  const linked = !!lineAccount(s.id);
                  return `<option value="${safe(s.id)}" ${d.studentId === s.id ? 'selected' : ''}>${safe(s.full_name)} ${linked ? '(ผูก LINE แล้ว)' : '(ยังไม่ผูก LINE)'}</option>`;
                })
                .join('')}</select></div>`
            : d.scope === 'course'
            ? `<div class="formfield"><label>เลือกคอร์สเรียนปลายทาง</label><select name="courseId" required><option value="">-- เลือกคอร์ส --</option>${list('courses')
                .map((c) => `<option value="${safe(c.id)}" ${d.courseId === c.id ? 'selected' : ''}>${safe(c.name)}</option>`)
                .join('')}</select></div>`
            : ''
        }
        <div class="formfield">
          <label>หัวข้อการ์ด (Title)</label>
          <input name="title" required maxlength="120" value="${safe(d.title)}" placeholder="เช่น แจ้งเอกสารเรียนสัปดาห์นี้" />
        </div>
        <div class="formfield">
          <label>คำบรรยายรองใต้หัวข้อ (Subtitle)</label>
          <input name="subtitle" maxlength="160" value="${safe(d.subtitle)}" placeholder="เว้นว่างได้" />
        </div>
        <div class="formfield">
          <label>ข้อความหลักในการ์ด</label>
          <textarea name="body" required maxlength="750" placeholder="พิมพ์ข้อความที่ต้องการส่ง…">${safe(d.body)}</textarea>
        </div>
        <div class="grid2">
          <div class="formfield">
            <label>กล่องเน้นย้ำ / หมายเหตุ (ไม่บังคับ)</label>
            <input name="highlight" maxlength="240" value="${safe(d.highlight)}" placeholder="เช่น กรุณาเข้าห้องก่อนเวลา 10 นาที" />
          </div>
          <div class="formfield">
            <label>ข้อความบนปุ่มท้ายการ์ด</label>
            <input name="actionLabel" maxlength="36" value="${safe(d.actionLabel)}" placeholder="เปิดสมุดการเรียน" />
          </div>
        </div>
        <div class="formactions">
          <button type="button" class="subtle" data-action="resetCardDraft">ล้างข้อความ</button>
          <button type="submit" class="line-cta">${icon('send', 'ico ico-sm')} ส่งการ์ดผ่าน LINE ทันที</button>
        </div>
      </form>
    </section>

    <div class="gap">
      <div id="liveFlexPreview">${flexPreviewHtml(d)}</div>
      <div class="note small">
        <strong>เคล็ดลับ:</strong> การ์ดทุกใบที่ส่งจากระบบ (สรุปเวลาเรียน, เตือนก่อนเรียน, แจ้งค่าเรียน, แจ้งผลการลา และประกาศ) ถูกออกแบบเป็น LINE Flex Message v3.0 พร้อมหัวการ์ดไล่เฉดสีและปุ่มลิงก์เข้า Student Portal อัตโนมัติ
      </div>
    </div>
  </div>`;
}

function jobKindLabel(kind) {
  const k = String(kind || '');
  if (k.startsWith('attendance_')) return 'การ์ดสรุปการเรียน';
  if (k.startsWith('before_1day')) return 'เตือนเรียนล่วงหน้า 1 วัน';
  if (k.startsWith('before_1hour')) return 'เตือนก่อนเรียน 1 ชม.';
  if (k.startsWith('manual_reminder')) return 'เตือนคลาสเรียน (ทันที)';
  if (k.startsWith('cancel_')) return 'แจ้งยกเลิกคลาส';
  if (k.startsWith('hours_low') || k.startsWith('low_hours')) return 'เตือนชั่วโมงใกล้หมด';
  if (k.startsWith('invoice_')) return 'การ์ดค่าเรียน / ใบเสร็จ';
  if (k.startsWith('leave_')) return 'การ์ดแจ้งผลการลา';
  if (k.startsWith('course_req_')) return 'การ์ดคำขอต่อ/ยุติคอร์ส';
  if (k.startsWith('card_')) return 'การ์ดประกาศกำหนดเอง';
  if (k.startsWith('link_')) return 'การ์ดยืนยันผูกบัญชี';
  if (k.startsWith('test_')) return 'การ์ดทดสอบระบบ';
  return k || 'แจ้งเตือน LINE';
}

function notificationsPage() {
  const n = alerts();
  const jobRows = state.notificationJobs.map((j) =>
    tr([
      `<b>${safe(student(j.student_id)?.full_name || 'นักเรียน')}</b>`,
      safe(jobKindLabel(j.kind)),
      j.status === 'sent'
        ? pill('ส่งสำเร็จ')
        : j.status === 'failed'
        ? pill('ส่งไม่สำเร็จ', 'danger')
        : j.status === 'processing'
        ? pill('กำลังส่ง', 'info')
        : pill(j.status === 'cancelled' ? 'ข้าม/ยกเลิก' : 'รอคิว', 'grey'),
      `<span class="muted xs">${fmtDateTime(j.created_at || j.scheduled_at)}</span>`
    ])
  );

  return `
  ${heading(
    'ศูนย์แจ้งเตือนอัจฉริยะ',
    'ตรวจจับชั่วโมงใกล้หมด คลาสใกล้เริ่ม คำร้องลา ค่าเรียน และดูประวัติการส่งการ์ด LINE ล่าสุด',
    btn('gotoCardStudio', `${icon('cardStudio', 'ico ico-sm')} สร้างการ์ดส่งเอง`, '', 'line-cta')
  )}
  <div class="card" style="margin-bottom:18px">
    <div class="flex between" style="margin-bottom:12px">
      <h2 style="margin:0">รายการที่ควรดำเนินการ (${n.length})</h2>
      <span class="muted xs">กดปุ่มด้านขวาเพื่อส่งการ์ด LINE ได้ทันที</span>
    </div>
    <div class="list">
      ${
        n
          .map(
            (a) => `
        <div class="listitem">
          <div class="itemtext">
            <div class="itemtitle">${safe(a.title)}</div>
            <div class="muted small">${safe(a.desc)}</div>
          </div>
          <div class="actions">
            ${alertQuickAction(a)}
            ${pill(a.type === 'danger' ? 'เร่งด่วน' : a.type === 'warn' ? 'ติดตาม' : 'ใกล้เริ่ม', a.type)}
          </div>
        </div>`
          )
          .join('') || empty('ไม่มีรายการที่ต้องติดตามในตอนนี้')
      }
    </div>
  </div>
  <h2 style="margin:18px 0 12px">ประวัติการส่งการ์ด LINE ล่าสุด</h2>
  ${table(['นักเรียน', 'ประเภทการ์ด', 'สถานะ', 'เวลา'], jobRows)}
  ${notice('LINE Automation Schedule', 'ระบบเตือนล่วงหน้า 1 วัน และ 1 ชั่วโมงก่อนเรียนทำงานอัตโนมัติผ่าน /api/line-cron (GitHub Actions / Vercel Cron) โดยส่งเป็นการ์ด Flex Card v3.0 ครบทุกประเภท')}`;
}

function settingsPage() {
  const sheetUrl = window.AWT_TOOLS?.getGoogleSheetExamUrl ? window.AWT_TOOLS.getGoogleSheetExamUrl() : (config.googleSheetExamUrl || '');
  const diagCards = diagReport
    ? `<div class="mgr-diag-grid">
        ${diagReport
          .map(
            (item) => `
          <div class="mgr-diag-card ${item.ok ? 'ok' : 'warn'}">
            <div class="mgr-diag-head">
              <span>${safe(item.label)}</span>
              <span class="mgr-diag-dot"></span>
            </div>
            <div class="xs muted">${safe(item.detail)}</div>
          </div>`
          )
          .join('')}
      </div>`
    : '<p class="muted xs" style="margin:8px 0 0">กดปุ่ม "ตรวจสถานะทั้งระบบ (Full Check)" เพื่อตรวจสอบ Supabase, API, Serine AI, Google Sheets และ LINE OA ครบในคลิกเดียว</p>';

  return `
  ${heading(
    'ตั้งค่าระบบ & ตรวจสอบสถานะการ Deploy',
    'ตรวจสอบความพร้อมของ Supabase, Vercel API, Serine AI, Google Sheets Code.gs และ LINE OA',
    `<button class="primary" data-action="runFullDiagnostics">🩺 ตรวจสถานะทั้งระบบ (Full Check)</button>`
  )}

  <section class="panel" style="margin-bottom:16px">
    <div class="panelhead">
      <h2>🩺 ระบบตรวจเช็กความพร้อมเว็บไซต์ (Deployment Diagnostics)</h2>
      ${pill(diagReport ? `ตรวจแล้ว ${diagReport.filter((x) => x.ok).length}/${diagReport.length} รายการพร้อม` : 'ยังไม่ตรวจ', diagReport && diagReport.every((x) => x.ok) ? 'ok' : 'warn')}
    </div>
    ${diagCards}
  </section>

  <div class="rowcards" style="margin-bottom:16px">
    <div class="card">
      <div class="flex between" style="margin-bottom:10px"><h2 style="margin:0">Supabase Backend</h2>${pill('เชื่อมต่อแล้ว', 'ok')}</div>
      <p class="muted xs">Project URL</p>
      <p class="small" style="word-break:break-all;margin-bottom:12px">${safe(config.supabaseUrl)}</p>
      <p class="muted small" style="margin:0">สถาบัน: <b>${safe(state.org.name)}</b><br>สิทธิ์: ${safe(state.role)} · บัญชี: ${safe(state.user.email)}</p>
    </div>
    <div class="card">
      <div class="flex between" style="margin-bottom:10px"><h2 style="margin:0">LINE OA · LIFF · Student Portal</h2>${pill('Super-App 4.0', 'line')}</div>
      <p class="muted small">LIFF ID: <code>${safe(config.liffId)}</code><br>LINE OA: <code>${safe(config.lineOABasicId)}</code><br>Google Sheet: <code>${safe(sheetUrl ? 'เชื่อมต่อแล้ว' : 'ยังไม่ได้ระบุ URL')}</code></p>
      <div class="actions" style="margin-top:12px;flex-wrap:wrap">
        <button class="outline btnsmall" data-action="checkLineHealth">ตรวจสุขภาพ API</button>
        <a class="link small" target="_blank" rel="noopener" href="./index.html">เปิด Student Portal ${icon('external', 'ico ico-sm')}</a>
        <a class="link small" target="_blank" rel="noopener" href="./preview.html">เปิด Preview Mode ${icon('external', 'ico ico-sm')}</a>
      </div>
      <div id="lineHealthState" class="muted xs" style="margin-top:10px">กดปุ่มเพื่อตรวจสถานะ Environment Variables บนเซิร์ฟเวอร์</div>
    </div>
  </div>

  <section class="card">
    <h2>ทดสอบส่งการ์ด LINE Flex Card v3.0</h2>
    <p class="muted small" style="margin-bottom:14px">เลือกนักเรียนที่ผูก LINE แล้ว และเลือกธีมการ์ดเพื่อทดสอบการแสดงผลจริงในแชต LINE OA</p>
    <div class="actions">
      <select id="lineTestStudent" aria-label="นักเรียนที่ทดสอบ" style="max-width:280px">
        <option value="">-- เลือกนักเรียนที่ลงคอร์สแล้ว --</option>
        ${list('students')
          .filter((s) => registrations(s.id).length > 0)
          .map((s) => option(s.id, `${s.full_name}${lineAccount(s.id) ? ' (LINE ✓)' : ''}`))
          .join('')}
      </select>
      <select id="lineTestTheme" aria-label="ธีมการ์ดทดสอบ" style="max-width:190px">
        ${CARD_THEMES.map((ct) => `<option value="${ct.id}">${ct.label}</option>`).join('')}
      </select>
      <button class="line-cta" data-action="sendLineTest">${icon('send', 'ico ico-sm')} ส่งการ์ดทดสอบ</button>
      <button class="outline" data-action="sendLinkConfirmation">ส่งการ์ดยืนยันผูกบัญชี</button>
    </div>
  </section>`;
}

// =========================================================================
// Super-App Modules (4 Course Types & Video Lock · Exam Sheets · Membership & AI)
// =========================================================================
let managerExamCache = null;
let managerExamSyncNote = '';

function videoStudioPage() {
  const tools = window.AWT_TOOLS;
  if (!tools) return `<div class="panel">${empty('ไม่พบ lib/awt-tools.js')}</div>`;
  const courses = tools.getCoursesV2();
  const meta = tools.COURSE_TYPE_META || {};
  const videoCourse = courses.find((c) => c.type === 'video');
  const totalLessons = (videoCourse?.lessons || []).length;
  const unlockedLessons = (videoCourse?.lessons || []).filter((l) => !l.locked).length;

  return `
  <div class="section-head">
    <div>
      <h1>คอร์ส 4 รูปแบบ & จัดการคอร์สคลิป</h1>
      <p class="muted">ควบคุมคอร์สรายชั่วโมง เหมาชั่วโมง คลาสกลุ่ม และล็อก/ปลดล็อกบทเรียนคอร์สคลิปแบบ Real-time</p>
    </div>
    <div class="actions">
      <button class="outline" data-action="resetCoursesV2">รีเซ็ตค่าเริ่มต้น</button>
    </div>
  </div>

  <div class="grid4">
    ${['hourly', 'package', 'group', 'video']
      .map((t) => {
        const m = meta[t] || { icon: '📚', label: t };
        const count = courses.filter((c) => c.type === t).length;
        return `<div class="card kpi"><span class="label">${safe(m.icon)} ${safe(m.label)}</span><strong>${count} คอร์ส</strong><span class="sub">รองรับ PromptPay QR อัตโนมัติ</span></div>`;
      })
      .join('')}
  </div>

  <section class="panel" style="margin-top:16px">
    <div class="panelhead">
      <h2>รายการคอร์ส 4 รูปแบบ</h2>
      ${pill(`คอร์สคลิปปลดล็อกแล้ว ${unlockedLessons}/${totalLessons} ตอน`, 'ok')}
    </div>
    <div class="grid2">
      ${courses
        .map((c) => {
          const m = meta[c.type] || { icon: '📘', label: c.type };
          const detail =
            c.type === 'hourly'
              ? `อัตรา ฿${money(c.ratePerHour)}/ชม. · เรียนแล้ว ${c.sessionsDone || 0} ครั้ง`
              : c.type === 'video'
              ? `${(c.lessons || []).length} ตอน HD · ราคา ฿${money(c.price)}`
              : `แพ็กเกจ ${c.packageHours || 0} ชม. · คงเหลือ ${c.remain || 0} ชม. · ฿${money(c.price)}`;
          return `
          <div class="card" style="padding:14px">
            <div style="display:flex;justify-content:space-between;gap:8px;align-items:center">
              <span class="pill">${safe(m.icon)} ${safe(m.label)}</span>
              ${pill(c.paymentStatus === 'paid' ? 'ชำระแล้ว' : 'ค้างชำระ', c.paymentStatus === 'paid' ? 'ok' : 'warn')}
            </div>
            <h3 style="margin:8px 0 4px">${safe(c.name)}</h3>
            <p class="muted" style="margin:0;font-size:13px">${safe(detail)}</p>
          </div>`;
        })
        .join('')}
    </div>
  </section>

  ${
    videoCourse
      ? `<section class="panel" style="margin-top:16px">
          <div class="panelhead">
            <h2>🎬 จัดการตอนคอร์สคลิป (${safe(videoCourse.name)})</h2>
            <span class="muted">คลิกปุ่มเพื่อล็อก/ปลดล็อกสิทธิ์การดูของนักเรียน</span>
          </div>
          <div class="table-wrap">
            <table>
              <thead><tr><th>ตอน</th><th>บทเรียน</th><th>ความยาว</th><th>ชีทประกอบ</th><th>สถานะสิทธิ์</th><th>จัดการ</th></tr></thead>
              <tbody>
                ${(videoCourse.lessons || [])
                  .map(
                    (l) => `
                  <tr>
                    <td><strong>EP.${l.ep}</strong></td>
                    <td><strong>${safe(l.title)}</strong><div class="xs muted">${safe(l.chapter)}</div></td>
                    <td>${safe(l.duration || '–')}</td>
                    <td>${safe(l.handout || '–')}</td>
                    <td>${pill(l.locked ? '🔒 ล็อกอยู่' : '🔓 ปลดล็อกแล้ว', l.locked ? 'warn' : 'ok')}</td>
                    <td>
                      <button class="${l.locked ? 'primary' : 'outline'}" data-toggle-lesson-lock="${safe(l.id)}">
                        ${l.locked ? 'ปลดล็อกตอน' : 'ล็อกตอน'}
                      </button>
                    </td>
                  </tr>`
                  )
                  .join('')}
              </tbody>
            </table>
          </div>

          <form id="addVideoLessonForm" style="margin-top:16px;padding-top:16px;border-top:1px solid var(--line)">
            <h3 style="margin:0 0 10px">+ เพิ่มตอนใหม่ในคอร์สคลิป</h3>
            <div class="grid3">
              <div class="formfield"><label>ชื่อบท</label><input name="chapter" placeholder="เช่น ระบบประสาท" required /></div>
              <div class="formfield"><label>ชื่อตอน</label><input name="title" placeholder="เช่น เจาะลึก Action Potential & Synapse" required /></div>
              <div class="formfield"><label>ความยาว</label><input name="duration" placeholder="45:00" value="45:00" /></div>
            </div>
            <div class="grid2" style="margin-top:10px">
              <div class="formfield"><label>YouTube Embed URL</label><input name="videoUrl" placeholder="https://www.youtube.com/embed/..." required /></div>
              <div class="formfield"><label>ชื่อชีทประกอบ (PDF)</label><input name="handout" placeholder="ชีทสรุป + แบบฝึกหัด (PDF)" /></div>
            </div>
            <div class="actions" style="margin-top:12px">
              <button type="submit" class="primary">บันทึกตอนใหม่</button>
            </div>
          </form>
        </section>`
      : ''
  }`;
}

function examSheetsPage() {
  const tools = window.AWT_TOOLS;
  if (!tools) return `<div class="panel">${empty('ไม่พบ lib/awt-tools.js')}</div>`;
  const sheetUrl = tools.getGoogleSheetExamUrl();
  const questions = Array.isArray(managerExamCache) ? managerExamCache : tools.getExamBank();
  const cats = Array.isArray(tools.EXAM_CATEGORIES) && tools.EXAM_CATEGORIES.length
    ? tools.EXAM_CATEGORIES
    : ['A-Level', 'สอวน. ชีววิทยา', 'กลางภาค/ปลายภาค', 'ข้อสอบคัดเลือก'];
  const years = tools.EXAM_YEARS || ['2569', '2568', '2567', '2566'];

  return `
  <div class="section-head">
    <div>
      <h1>คลังข้อสอบ Google Sheets (Code.gs)</h1>
      <p class="muted">ซิงก์คลังข้อสอบ ปรนัย / ถูก-ผิด / พักภาพ แยกตามบท ปี พ.ศ. และประเภทสนามสอบ ผ่าน Google Apps Script</p>
    </div>
    <div class="actions">
      <button class="outline" data-action="syncExamSheets">↻ ทดสอบ & ซิงก์จาก Sheet</button>
    </div>
  </div>

  <section class="panel">
    <div class="panelhead">
      <h2>🔗 เชื่อมต่อ Google Apps Script Web App URL</h2>
      ${pill(sheetUrl ? 'เชื่อมต่อ URL แล้ว' : 'ใช้คลังสำรองในระบบ', sheetUrl ? 'ok' : 'warn')}
    </div>
    <form id="saveExamSheetUrlForm" style="display:flex;gap:10px;flex-wrap:wrap;align-items:flex-end">
      <div class="formfield" style="flex:1;min-width:260px">
        <label>Web App URL จากไฟล์ apps-script/Code.gs (ลงท้าย /exec)</label>
        <input name="sheetUrl" value="${safe(sheetUrl)}" placeholder="https://script.google.com/macros/s/AKfycb.../exec" />
      </div>
      <button type="submit" class="primary">บันทึก URL</button>
      <button type="button" class="outline" data-action="syncExamSheets">ทดสอบเชื่อมต่อ</button>
    </form>
    ${managerExamSyncNote ? `<p class="xs muted" style="margin:10px 0 0">${safe(managerExamSyncNote)}</p>` : ''}
  </section>

  <section class="panel" style="margin-top:16px">
    <div class="panelhead">
      <h2>➕ เพิ่มข้อสอบใหม่ลงคลัง (รองรับซิงก์ Google Sheet ทันที)</h2>
      <span class="muted">รองรับ ปรนัย 4 ตัวเลือก · ถูก/ผิด · พักภาพแผนภาพ</span>
    </div>
    <form id="addExamQuestionForm">
      <div class="grid4">
        <div class="formfield">
          <label>บทเรียน</label>
          <input name="chapter" placeholder="เช่น พันธุศาสตร์" value="พันธุศาสตร์" required />
        </div>
        <div class="formfield">
          <label>รูปแบบโจทย์</label>
          <select name="type">
            <option value="mcq">ปรนัย 4 ตัวเลือก (MCQ)</option>
            <option value="truefalse">ถูก / ผิด (True/False)</option>
            <option value="image_break">ข้อสอบพักภาพ (Image-Break)</option>
          </select>
        </div>
        <div class="formfield">
          <label>ประเภทสนามสอบ</label>
          <select name="examCategory">
            ${cats.map((c) => `<option value="${safe(c)}">${safe(c)}</option>`).join('')}
          </select>
        </div>
        <div class="formfield">
          <label>ปี พ.ศ.</label>
          <select name="year">
            ${years.map((y) => `<option value="${safe(y)}">พ.ศ. ${safe(y)}</option>`).join('')}
          </select>
        </div>
      </div>
      <div class="grid2" style="margin-top:10px">
        <div class="formfield">
          <label>คำถาม / โจทย์ (stemTop)</label>
          <textarea name="stemTop" rows="2" placeholder="พิมพ์โจทย์ข้อสอบ..." required></textarea>
        </div>
        <div class="formfield">
          <label>คำอธิบายเฉลยละเอียด</label>
          <textarea name="exp" rows="2" placeholder="เหตุผลที่คำตอบนี้ถูกต้อง..." required></textarea>
        </div>
      </div>
      <div class="grid4" style="margin-top:10px">
        <div class="formfield"><label>ตัวเลือก ก. (หรือ ถูก)</label><input name="c0" placeholder="ตัวเลือก 1" required /></div>
        <div class="formfield"><label>ตัวเลือก ข. (หรือ ผิด)</label><input name="c1" placeholder="ตัวเลือก 2" required /></div>
        <div class="formfield"><label>ตัวเลือก ค. (ถ้าเป็น MCQ)</label><input name="c2" placeholder="ตัวเลือก 3" /></div>
        <div class="formfield"><label>ตัวเลือก ง. (ถ้าเป็น MCQ)</label><input name="c3" placeholder="ตัวเลือก 4" /></div>
      </div>
      <div class="grid3" style="margin-top:10px">
        <div class="formfield">
          <label>ข้อที่ถูก (0=ก, 1=ข, 2=ค, 3=ง)</label>
          <select name="ans">
            <option value="0">0 — ตัวเลือก ก. (ถูก)</option>
            <option value="1">1 — ตัวเลือก ข. (ผิด)</option>
            <option value="2">2 — ตัวเลือก ค.</option>
            <option value="3">3 — ตัวเลือก ง.</option>
          </select>
        </div>
        <div class="formfield">
          <label>ระดับความยาก</label>
          <select name="difficulty">
            <option value="easy">พื้นฐาน (Easy)</option>
            <option value="medium" selected>ปานกลาง (Medium)</option>
            <option value="hard">ขั้นสูง (Hard)</option>
          </select>
        </div>
        <div class="formfield">
          <label>สูตรลัด / เคล็ดลับจำ (Shortcut)</label>
          <input name="shortcut" placeholder="เช่น จำ 5' -> 3' เสมอ" />
        </div>
      </div>
      <div class="formfield" style="margin-top:10px">
        <label>ลิงก์ภาพประกอบ (สำหรับข้อสอบพักภาพ — เว้นว่างได้)</label>
        <input name="imageUrl" placeholder="https://..." />
      </div>
      <div class="actions" style="margin-top:12px">
        <button type="submit" class="primary">บันทึกข้อสอบลงคลัง & Google Sheet</button>
      </div>
    </form>
  </section>

  <section class="panel" style="margin-top:16px">
    <div class="panelhead">
      <h2>📚 รายการข้อสอบในคลังปัจจุบัน (${questions.length} ข้อ)</h2>
    </div>
    <div class="table-wrap">
      <table>
        <thead><tr><th>รหัส</th><th>บท</th><th>ประเภท / พ.ศ.</th><th>รูปแบบ</th><th>โจทย์</th></tr></thead>
        <tbody>
          ${questions
            .slice(0, 30)
            .map((q) => {
              const qText = String(q.stemTop || q.prompt || '');
              return `
            <tr>
              <td><code>${safe(q.id)}</code></td>
              <td>${safe(q.chapter)}</td>
              <td>${pill(`${q.examCategory || 'A-Level'} · ${q.year || '2569'}`)}</td>
              <td>${pill(q.type === 'truefalse' ? 'ถูก/ผิด' : q.type === 'image_break' ? 'พักภาพ' : 'ปรนัย', 'ok')}</td>
              <td>${safe(qText.slice(0, 95))}${qText.length > 95 ? '…' : ''}</td>
            </tr>`;
            })
            .join('')}
        </tbody>
      </table>
    </div>
  </section>`;
}

function memberAdminPage() {
  const tools = window.AWT_TOOLS;
  if (!tools) return `<div class="panel">${empty('ไม่พบ lib/awt-tools.js')}</div>`;
  const coupons = tools.getCoupons();
  const sheets = tools.getStudySheets();
  const aiCfg = tools.getSerineAiConfig();
  const tiers = tools.MEMBERSHIP_TIERS || [];

  return `
  <div class="section-head">
    <div>
      <h1>ระบบสมาชิก คูปองส่วนลด & Serine AI Token</h1>
      <p class="muted">ตั้งค่าระดับสมาชิก สร้างคูปองส่วนลด PromptPay QR และเชื่อมต่อคีย์ Serine AI (ซ่อนจากหน้าจอนักเรียน 100%)</p>
    </div>
  </div>

  <div class="grid4">
    ${tiers
      .map(
        (t) => `
      <div class="card kpi">
        <span class="label">✦ ${safe(t.name)}</span>
        <strong>${Number(t.minPts || 0).toLocaleString('th-TH')}+ แต้ม</strong>
        <span class="sub">คูณแต้ม ${t.multiplier || 1}x · ลดคอร์ส ${t.discountPct || 0}%</span>
      </div>`
      )
      .join('')}
  </div>

  <section class="panel" style="margin-top:16px">
    <div class="panelhead">
      <h2>✦ ตั้งค่า Serine AI Token (ผู้ดูแลระบบเท่านั้น)</h2>
      ${pill(aiCfg.apiKey ? `พร้อมใช้งาน (${aiCfg.provider})` : 'แนะนำใส่ GEMINI_API_KEY บน Vercel Env', aiCfg.apiKey ? 'ok' : 'warn')}
    </div>
    <p class="muted" style="margin-top:0;font-size:13px">
      แนะนำให้ตั้งค่า <code>GEMINI_API_KEY</code> หรือ <code>OPENAI_API_KEY</code> ใน Vercel Environment Variables เพื่อความปลอดภัยสูงสุด หรือใส่คีย์ทดสอบชั่วคราวในเบราว์เซอร์ผู้ดูแลด้านล่าง
    </p>
    <form id="saveSerineAiForm">
      <div class="grid3">
        <div class="formfield">
          <label>ผู้ให้บริการ AI (Provider)</label>
          <select name="provider">
            <option value="gemini" ${aiCfg.provider === 'gemini' ? 'selected' : ''}>Google Gemini (แนะนำ)</option>
            <option value="openai" ${aiCfg.provider === 'openai' ? 'selected' : ''}>OpenAI</option>
          </select>
        </div>
        <div class="formfield">
          <label>ชื่อโมเดล (Model)</label>
          <input name="model" value="${safe(aiCfg.model || 'gemini-3.5-flash-lite')}" placeholder="gemini-3.5-flash-lite" />
        </div>
        <div class="formfield">
          <label>API Token (เก็บเฉพาะเครื่องผู้ดูแล)</label>
          <input name="apiKey" type="password" value="${safe(aiCfg.apiKey || '')}" placeholder="AIza... หรือ sk-..." />
        </div>
      </div>
      <div class="actions" style="margin-top:12px">
        <button type="submit" class="primary">บันทึกตั้งค่า Serine AI</button>
        <button type="button" class="outline" data-action="testSerineAi">ทดสอบเรียก /api/serine-ai</button>
      </div>
    </form>
  </section>

  <section class="panel" style="margin-top:16px">
    <div class="panelhead">
      <h2>🎟️ จัดการคูปองส่วนลดค่าเรียน (${coupons.length} รหัส)</h2>
      <span class="muted">นักเรียนใช้กรอกเพื่อลดยอด PromptPay QR ได้ทันที</span>
    </div>
    <form id="createCouponForm" class="grid4" style="align-items:end;margin-bottom:14px">
      <div class="formfield"><label>รหัสคูปอง</label><input name="code" placeholder="เช่น BIO2026" required /></div>
      <div class="formfield"><label>คำอธิบาย</label><input name="title" placeholder="ส่วนลดเปิดเทอม" required /></div>
      <div class="formfield"><label>มูลค่าส่วนลด (บาท)</label><input name="discount" type="number" min="1" value="200" required /></div>
      <div><button type="submit" class="primary" style="width:100%">+ สร้างคูปอง</button></div>
    </form>
    <div class="table-wrap">
      <table>
        <thead><tr><th>รหัส</th><th>ชื่อคูปอง</th><th>ส่วนลด</th><th>ขั้นต่ำ</th><th>หมดอายุ</th><th>สถานะ</th></tr></thead>
        <tbody>
          ${coupons
            .map(
              (c) => `
            <tr>
              <td><code>${safe(c.code)}</code></td>
              <td>${safe(c.title)}</td>
              <td><strong>฿${money(c.discount ?? c.value ?? 0)}</strong></td>
              <td>฿${money(c.minSpend || 0)}</td>
              <td>${safe(c.expires || c.expiresAt || 'ไม่จำกัด')}</td>
              <td>${pill(c.used ? 'ใช้แล้ว' : 'พร้อมใช้งาน', c.used ? 'warn' : 'ok')}</td>
            </tr>`
            )
            .join('')}
        </tbody>
      </table>
    </div>
  </section>

  <section class="panel" style="margin-top:16px">
    <div class="panelhead">
      <h2>📄 คลังชีทสรุปพิเศษสำหรับสมาชิก (${sheets.length} ชุด)</h2>
    </div>
    <div class="grid2">
      ${sheets
        .map(
          (s) => `
        <div class="card" style="padding:12px">
          <div style="display:flex;justify-content:space-between;gap:8px;align-items:center">
            <strong>${safe(s.title)}</strong>
            ${pill(`ขั้นต่ำ: ${s.minTier || 'pearl'}`, 'ok')}
          </div>
          <p class="xs muted" style="margin:6px 0 0">${safe(s.chapter)} · ${safe(s.pages || '–')} · ${safe(s.size || '')}</p>
        </div>`
        )
        .join('')}
    </div>
  </section>`;
}

function render() {
  const pages = {
    dashboard,
    students: studentsPage,
    courses: coursesPage,
    videoStudio: videoStudioPage,
    groups: groupsPage,
    enrollments: enrollmentsPage,
    sessions: sessionsPage,
    detail: detailPage,
    attendance: attendancePage,
    leaves: leavesPage,
    renewals: renewalsPage,
    invoices: invoicesPage,
    examSheets: examSheetsPage,
    memberAdmin: memberAdminPage,
    announcements: announcementPage,
    cardStudio: cardStudioPage,
    notifications: notificationsPage,
    settings: settingsPage
  };
  root.innerHTML = shell((pages[state.section] || dashboard)());
  if (['newGroup', 'editGroup'].includes(state.modal?.kind)) fillGroupPicker();
  if (state.modal?.kind === 'newSession') fillSessionPicker();
  if (state.modal?.kind === 'attendanceFor') updateClockPreview();
}

// =========================================================================
// Modals & Forms
// =========================================================================
function textfield(name, label, type = 'text', opts = '') {
  return `<div class="formfield"><label>${label}</label><input name="${name}" type="${type}" ${opts}/></div>`;
}
function selectfield(name, label, options) {
  return `<div class="formfield"><label>${label}</label><select name="${name}" required>${options}</select></div>`;
}

function modalParts(kind, arg) {
  const st = list('students')
    .map((s) => option(s.id, `${s.full_name} (${s.student_code})`))
    .join('');
  const co = list('courses')
    .map((c) => option(c.id, c.name))
    .join('');
  const ss = list('class_sessions')
    .filter((x) => x.status !== 'cancelled' && classesFor(list('students')[0]?.id).some((s) => s.id === x.id))
    .map((s) => option(s.id, `${course(s.course_id)?.name || ''} · ${s.topic} · ${fmtDate(s.starts_at)}`))
    .join('');

  switch (kind) {
    case 'newStudent':
      return [
        'เพิ่มนักเรียนใหม่',
        `${textfield('student_code', 'รหัสนักเรียน', 'text', 'required maxlength="40" placeholder="เช่น AW001"')}${textfield('full_name', 'ชื่อ-นามสกุล', 'text', 'required maxlength="200" placeholder="เช่น ด.ช. ภูผา ใจดี"')}`
      ];
    case 'newCourse':
      return [
        'เพิ่มคอร์สเรียนใหม่',
        `${textfield('name', 'ชื่อคอร์ส', 'text', 'required maxlength="160" placeholder="เช่น ชีววิทยา ม.ปลาย เข้มข้น"')}${textfield('default_hours', 'จำนวนชั่วโมงเริ่มต้น', 'number', 'min="0.25" step="0.25" required placeholder="20"')}${textfield('price', 'ราคาแพ็กเกจ (บาท)', 'number', 'min="0" step="0.01" value="0" required')}`
      ];
    case 'newEnrollment':
      return [
        'ลงทะเบียนคอร์สเรียน',
        `${selectfield('student_id', 'นักเรียน', st)}${selectfield('course_id', 'คอร์สเรียน', co)}${textfield('purchased_hours', 'ชั่วโมงที่ซื้อ', 'number', 'min="0.25" step="0.25" required placeholder="เช่น 20"')}`
      ];
    case 'editGroup': {
      const g = list('class_groups').find((x) => x.id === arg);
      if (!g) return ['ไม่พบกลุ่ม', ''];
      return [
        'แก้ไขกลุ่มเรียน',
        `<input type="hidden" name="group_id" value="${safe(g.id)}"/><input type="hidden" name="course_id" value="${safe(g.course_id)}"/>${textfield('name', 'ชื่อกลุ่ม', 'text', `required maxlength="120" value="${safe(g.name)}"`)}<div id="groupStudentPicker" class="formfield"></div><div class="notice">การเปลี่ยนสมาชิกมีผลกับคลาสที่จะสร้างในอนาคตเท่านั้น คลาสเดิมยังคงรายชื่อเดิม</div>`
      ];
    }
    case 'newGroup':
      return [
        'สร้างกลุ่มเรียนใหม่',
        `${selectfield('course_id', 'คอร์สเรียน', co)}${textfield('name', 'ชื่อกลุ่ม', 'text', 'required maxlength="120" placeholder="เช่น Biology กลุ่มวันเสาร์"')}<div id="groupStudentPicker" class="formfield"></div><div class="notice">เลือกสมาชิกอย่างน้อย 1 คน นักเรียนอยู่ได้หลายกลุ่มและเรียนเดี่ยวควบคู่ได้</div>`
      ];
    case 'newSession':
      return [
        'สร้างคลาสเรียนใหม่',
        `${selectfield('course_id', 'คอร์สเรียน', co)}${textfield('topic', 'หัวข้อคลาส', 'text', 'required maxlength="180" placeholder="เช่น บทที่ 3 พันธุศาสตร์"')}<div class="formfield"><label>ประเภทการเรียน</label><select name="session_type" required><option value="individual">เรียนเดี่ยว</option><option value="group">เรียนกลุ่ม</option><option value="mixed">กลุ่ม + นักเรียนเดี่ยวเพิ่ม</option></select></div><div id="sessionAudiencePicker" class="formfield"></div><div class="grid2">${textfield('starts_at', 'เริ่มเรียน (เวลาไทย)', 'datetime-local', `required value="${dtBkk(new Date(Date.now() + 86400000))}"`)}${textfield('ends_at', 'เลิกเรียน (เวลาไทย)', 'datetime-local', `required value="${dtBkk(new Date(Date.now() + 93600000))}"`)}</div>${textfield('meeting_url', 'ลิงก์ห้องเรียนออนไลน์ (HTTPS)', 'url', 'placeholder="https://meet.google.com/..."')}<div class="note small">ระบบจะล็อกรายชื่อนักเรียนของคลาสนี้ ณ ตอนสร้างคลาส เพื่อให้การแจ้งเตือนและการเช็กชื่อแม่นยำ</div>`
      ];
    case 'newLeave':
      return [
        'บันทึกการลาเรียน',
        `${selectfield('student_id', 'นักเรียน', st)}<div id="leaveSessionHolder">${selectfield('session_id', 'คลาสที่ลา', ss)}</div><div class="formfield"><label>เหตุผล</label><textarea name="reason" required maxlength="1000" placeholder="ระบุเหตุผลที่นักเรียนแจ้ง"></textarea></div>`
      ];
    case 'newInvoice':
      return [
        'เพิ่มยอดค่าเรียน',
        `${selectfield('student_id', 'นักเรียน', st)}${textfield('amount', 'ยอดเงิน (บาท)', 'number', 'min="0" step="0.01" required')}${textfield('due_date', 'วันครบกำหนด', 'date', `required value="${dtBkk().slice(0, 10)}"`)}`
      ];
    case 'newAnnouncement':
      return [
        'เขียนประกาศใหม่',
        `${textfield('title', 'หัวข้อประกาศ', 'text', 'required maxlength="200"')}<div class="formfield"><label>รายละเอียด</label><textarea name="body" required maxlength="3000" placeholder="เขียนรายละเอียดประกาศ…"></textarea></div>`
      ];
    case 'cancelClassModal': {
      const se = session(arg);
      return [
        `ยกเลิกคลาส: ${safe(se?.topic || '')}`,
        `<input type="hidden" name="session_id" value="${safe(arg)}"/><p class="muted small">เมื่อยืนยัน ระบบจะเปลี่ยนสถานะคลาสเป็นยกเลิก และส่งการ์ด LINE แจ้งยกเลิกให้นักเรียนที่ผูกบัญชีทันที</p><div class="preset-row"><button type="button" class="subtle btnsmall" data-cancel-preset="ครูติดภารกิจด่วน จะแจ้งวันนัดชดเชยอีกครั้ง">ครูติดภารกิจด่วน</button><button type="button" class="subtle btnsmall" data-cancel-preset="ปรับเปลี่ยนเวลาเรียนตามที่ตกลงกัน">ปรับเปลี่ยนเวลาเรียน</button><button type="button" class="subtle btnsmall" data-cancel-preset="หยุดตามวันหยุดนักขัตฤกษ์">วันหยุดนักขัตฤกษ์</button></div><div class="formfield"><label>เหตุผลการยกเลิก</label><textarea name="cancel_reason" id="cancelReasonInput" required maxlength="300" placeholder="ระบุเหตุผลที่จะแสดงบนการ์ด LINE"></textarea></div>`
      ];
    }
    case 'inviteModal': {
      const { studentName, code } = state.modal.data || {};
      const liffUrl = `https://liff.line.me/${config.liffId}`;
      const template = `สวัสดีครับคุณ ${studentName} 🎓\nสามารถเชื่อมต่อบัญชีนักเรียน AreWarin Tutor ได้ที่\n${liffUrl}\n\nรหัสเชิญของคุณ (ใช้ได้ครั้งเดียวภายใน 7 วัน):\n${code}\n\nอย่าลืมเพิ่มเพื่อน LINE OA (${config.lineOABasicId}) เพื่อรับการ์ดแจ้งเตือนคลาสเรียนและสรุปชั่วโมงอัตโนมัติครับ`;
      return [
        `รหัสเชิญของ ${safe(studentName)}`,
        `<div class="invite-box"><div class="eyebrow">SINGLE-USE INVITE CODE · หมดอายุ 7 วัน</div><div class="invite-code">${safe(code)}</div><div class="actions" style="justify-content:center;margin-top:12px"><button type="button" class="outline btnsmall" data-copy-text="${safe(code)}">${icon('copy', 'ico ico-sm')} คัดลอกเฉพาะรหัส</button><button type="button" class="line-cta btnsmall" data-copy-text="${safe(template)}">${icon('copy', 'ico ico-sm')} คัดลอกข้อความส่ง LINE</button></div></div><div class="formfield"><label>ข้อความสำเร็จรูปพร้อมส่งให้นักเรียน</label><textarea readonly rows="6">${safe(template)}</textarea></div>`,
        true
      ];
    }
    case 'attendanceFor': {
      const se = session(arg);
      if (!se) return ['ไม่พบคลาส', ''];
      const en = attendeesFor(se);
      const localDate = new Intl.DateTimeFormat('en-CA', {
        timeZone: 'Asia/Bangkok',
        year: 'numeric',
        month: '2-digit',
        day: '2-digit'
      }).format(new Date(se.starts_at));
      const inClock = fmtTime(se.starts_at);
      const outClock = fmtTime(se.ends_at);
      return [
        `ลงเวลา: ${safe(se.topic)}`,
        `<p class="muted small">${safe(kindInfo(se))} · บันทึกแล้วระบบจะส่งการ์ดสรุปการเรียนให้ทาง LINE ทันที</p>${
          en.length
            ? `<div class="formfield"><label>นักเรียน</label><select name="enrollment_id" required>${en
                .map((e) => option(e.id, `${student(e.student_id)?.full_name || '–'} · คงเหลือ ${formatHours(remains(e))} ชม.`))
                .join('')}</select></div><div class="formfield"><label>สถานะ</label><select name="status" id="attStatus"><option value="present">มาเรียน (หักชั่วโมง)</option><option value="excused">ลา (ไม่หักชั่วโมง)</option><option value="absent">ขาด (ไม่หักชั่วโมง)</option></select></div>${textfield('lesson_date', 'วันที่เรียนจริง', 'date', `required value="${localDate}"`)}<div id="clockFields" class="clock-fields"><div class="timepair">${textfield('checkin', 'เวลาเข้าเรียน', 'time', `required value="${inClock}"`)}${textfield('checkout', 'เวลาออกเรียน', 'time', `required value="${outClock}"`)}</div><div class="preset-row"><span class="muted xs">ระยะเวลาสำเร็จรูป:</span><button type="button" class="outline btnsmall" data-preset="60">1 ชม.</button><button type="button" class="outline btnsmall" data-preset="90">1.5 ชม.</button><button type="button" class="outline btnsmall" data-preset="120">2 ชม.</button></div><div class="duration-preview" id="hoursPreview" aria-live="polite"></div></div><input type="hidden" name="session_id" value="${safe(se.id)}"/><div class="note small">หากแก้ไขรายการเดิม ระบบปรับยอดชั่วโมงส่วนต่างอัตโนมัติ ไม่หักซ้ำ</div>`
            : '<div class="notice">ยังไม่มีนักเรียนที่ได้รับมอบหมายในคลาสนี้</div>'
        }`
      ];
    }
    default:
      return ['', ''];
  }
}

function enrollmentChoices(courseId) {
  return forCourse(courseId).map((e) => ({
    id: e.id,
    label: `${student(e.student_id)?.full_name || 'นักเรียน'} (${student(e.student_id)?.student_code || '–'})`
  }));
}

function checksForCourse(courseId, label = 'เลือกนักเรียน', selected = []) {
  const selectedSet = new Set(selected);
  const arr = enrollmentChoices(courseId);
  return `<label>${safe(label)}</label><div class="checklist">${
    arr
      .map(
        (e) =>
          `<label class="checkrow"><input type="checkbox" name="chosen_enrollment" value="${safe(e.id)}" ${selectedSet.has(e.id) ? 'checked' : ''}/><span>${safe(e.label)}</span></label>`
      )
      .join('') || '<div class="muted small">ยังไม่มีนักเรียนในคอร์สนี้ กรุณาลงทะเบียนก่อน</div>'
  }</div>`;
}

function fillGroupPicker() {
  const f = document.getElementById('modalForm');
  if (!f) return;
  const courseId = f.querySelector('[name="course_id"]')?.value;
  const selected =
    state.modal?.kind === 'editGroup'
      ? list('group_members')
          .filter((x) => x.group_id === f.querySelector('[name=group_id]').value)
          .map((x) => x.enrollment_id)
      : [];
  const holder = document.getElementById('groupStudentPicker');
  if (holder) holder.innerHTML = checksForCourse(courseId, 'เลือกสมาชิกกลุ่ม', selected);
}

function fillSessionPicker() {
  const f = document.getElementById('modalForm');
  if (!f) return;
  const courseId = f.querySelector('[name="course_id"]')?.value;
  const type = f.querySelector('[name="session_type"]')?.value;
  const groups = groupsFor(courseId);
  const holder = document.getElementById('sessionAudiencePicker');
  if (!holder) return;
  if (type === 'individual') {
    holder.innerHTML = `<label>เลือกผู้เรียนเดี่ยว (1 คน)</label><select name="individual_enrollment" required>${enrollmentChoices(courseId)
      .map((e) => option(e.id, e.label))
      .join('')}</select>`;
  } else {
    holder.innerHTML = `<label>กลุ่มเรียน</label><select name="group_id" required>${groups
      .map((g) => option(g.id, `${g.name} (${groupSize(g.id)} คน)`))
      .join('')}</select>${!groups.length ? '<div class="muted small" style="margin-top:6px">ยังไม่มีกลุ่ม ให้สร้างในเมนูกลุ่มเรียนก่อน</div>' : ''}${
      type === 'mixed' ? checksForCourse(courseId, 'นักเรียนเพิ่มเติมนอกกลุ่ม') : ''
    }`;
  }
}

function updateClockPreview() {
  const f = document.getElementById('modalForm');
  if (!f) return;
  const isPresent = f.querySelector('[name="status"]')?.value === 'present';
  const box = document.getElementById('clockFields');
  if (box) box.hidden = !isPresent;
  const a = f.querySelector('[name="checkin"]');
  const b = f.querySelector('[name="checkout"]');
  if (a) a.required = isPresent;
  if (b) b.required = isPresent;
  const preview = document.getElementById('hoursPreview');
  if (!preview || !isPresent) return;
  const minutes = (t) => {
    const x = (t || '').split(':').map(Number);
    return x.length === 2 ? x[0] * 60 + x[1] : NaN;
  };
  const raw = minutes(b.value) - minutes(a.value);
  const nextDay = raw < 0;
  const diff = raw < 0 ? raw + 1440 : raw;
  preview.textContent =
    Number.isFinite(diff) && diff > 0 && diff <= 960
      ? `ระยะเวลาที่จะหัก: ${(Math.round((diff / 60) * 100) / 100).toLocaleString('th-TH')} ชั่วโมง${nextDay ? ' (เวลาออกวันถัดไป)' : ''}`
      : 'กรุณาเลือกเวลาที่ถูกต้อง (สูงสุด 16 ชม.)';
}

function applyPreset(minutes) {
  const f = document.getElementById('modalForm');
  if (!f) return;
  const a = f.querySelector('[name="checkin"]');
  const b = f.querySelector('[name="checkout"]');
  if (!a?.value || !b) return;
  const [h, m] = a.value.split(':').map(Number);
  const end = (h * 60 + m + minutes) % 1440;
  b.value = `${String(Math.floor(end / 60)).padStart(2, '0')}:${String(end % 60).padStart(2, '0')}`;
  updateClockPreview();
}

function dialog() {
  const kind = state.modal.kind;
  const [title, body, infoOnly] = modalParts(kind, state.modal.id);
  const valid = kind !== 'attendanceFor' || attendeesFor(session(state.modal.id) || {}).length > 0;
  const submitLabel =
    kind === 'attendanceFor'
      ? 'ยืนยันบันทึก & ส่งการ์ด LINE'
      : kind === 'cancelClassModal'
      ? 'ยืนยันยกเลิกคลาส & แจ้ง LINE'
      : 'บันทึกข้อมูล';

  return `
  <div class="overlay" id="overlay">
    <div class="modal" role="dialog" aria-modal="true" aria-label="${safe(title)}">
      <div class="flex between" style="margin-bottom:14px">
        <h2 style="margin:0">${title}</h2>
        <button type="button" class="subtle btnsmall" data-action="closeDialog" aria-label="ปิด">✕</button>
      </div>
      <form id="modalForm">
        ${body}
        <div class="formactions">
          ${
            infoOnly
              ? `<button type="button" data-action="closeDialog">ปิดหน้าต่าง</button>`
              : `<button type="button" class="outline" data-action="closeDialog">ยกเลิก</button><button type="submit" class="${kind === 'cancelClassModal' ? 'danger' : ''}" ${valid ? '' : 'disabled'}>${submitLabel}</button>`
          }
        </div>
      </form>
    </div>
  </div>`;
}

async function insertRow(t, v) {
  const { error } = await state.db.from(t).insert({ organization_id: orgId(), ...v });
  if (error) throw error;
}

async function updateRow(t, id, patch) {
  const { error } = await state.db.from(t).update(patch).eq('id', id).eq('organization_id', orgId());
  if (error) throw error;
}

async function lineAdminRequest(body) {
  const { data, error } = await state.db.auth.getSession();
  if (error || !data.session?.access_token) throw new Error('กรุณาเข้าสู่ระบบใหม่');
  const r = await fetch('/api/line-admin', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + data.session.access_token },
    body: JSON.stringify(body)
  });
  const j = await r.json().catch(() => ({ error: 'API ไม่ตอบกลับ' }));
  if (!r.ok) throw new Error(j.error || 'ส่ง LINE ไม่สำเร็จ');
  return j;
}

async function submitDialog(form) {
  if (inProgress()) return;
  state.submitting = true;
  const submit = form.querySelector('[type=submit]');
  if (submit) submit.disabled = true;
  const kind = state.modal.kind;
  const v = Object.fromEntries(new FormData(form));

  try {
    if (kind === 'newStudent') {
      await insertRow('students', { student_code: v.student_code.trim(), full_name: v.full_name.trim() });
    } else if (kind === 'newCourse') {
      await insertRow('courses', { name: v.name.trim(), default_hours: Number(v.default_hours), price: Number(v.price) });
    } else if (kind === 'newEnrollment') {
      if (!v.student_id || !v.course_id) throw new Error('เพิ่มนักเรียนและคอร์สก่อน');
      await insertRow('enrollments', {
        student_id: v.student_id,
        course_id: v.course_id,
        purchased_hours: Number(v.purchased_hours)
      });
    } else if (kind === 'editGroup') {
      const ids = [...form.querySelectorAll('[name=chosen_enrollment]:checked')].map((x) => x.value);
      if (!ids.length) throw new Error('เลือกสมาชิกอย่างน้อย 1 คน');
      const { error } = await state.db.rpc('update_class_group', {
        p_group_id: v.group_id,
        p_name: v.name.trim(),
        p_enrollment_ids: ids
      });
      if (error) throw error;
    } else if (kind === 'newGroup') {
      const ids = [...form.querySelectorAll('[name=chosen_enrollment]:checked')].map((x) => x.value);
      if (!ids.length) throw new Error('เลือกสมาชิกอย่างน้อย 1 คน');
      const { error } = await state.db.rpc('create_class_group', {
        p_course_id: v.course_id,
        p_name: v.name.trim(),
        p_enrollment_ids: ids
      });
      if (error) throw error;
    } else if (kind === 'newSession') {
      if (new Date(withThaiOffset(v.ends_at)) <= new Date(withThaiOffset(v.starts_at))) {
        throw new Error('เวลาเลิกเรียนต้องอยู่หลังเวลาเริ่ม');
      }
      if (v.meeting_url && !validLink(v.meeting_url)) throw new Error('ลิงก์เข้าเรียนต้องขึ้นต้นด้วย https://');
      const ids =
        v.session_type === 'individual'
          ? [v.individual_enrollment]
          : [...form.querySelectorAll('[name=chosen_enrollment]:checked')].map((x) => x.value);
      const { error } = await state.db.rpc('create_scheduled_session', {
        p_course_id: v.course_id,
        p_topic: v.topic.trim(),
        p_starts_at: withThaiOffset(v.starts_at),
        p_ends_at: withThaiOffset(v.ends_at),
        p_meeting_url: v.meeting_url || null,
        p_session_type: v.session_type,
        p_group_id: v.session_type === 'individual' ? null : v.group_id,
        p_enrollment_ids: ids
      });
      if (error) throw error;
    } else if (kind === 'newLeave') {
      if (!classesFor(v.student_id).some((s) => s.id === v.session_id && s.status === 'scheduled')) {
        throw new Error('นักเรียนไม่ได้ลงทะเบียนคลาสนี้');
      }
      await insertRow('leave_requests', { student_id: v.student_id, session_id: v.session_id, reason: v.reason.trim() });
    } else if (kind === 'newInvoice') {
      await insertRow('invoices', { student_id: v.student_id, amount: Number(v.amount), due_date: v.due_date });
    } else if (kind === 'newAnnouncement') {
      await insertRow('announcements', { title: v.title.trim(), body: v.body.trim() });
    } else if (kind === 'cancelClassModal') {
      await updateRow('class_sessions', v.session_id, { status: 'cancelled', cancel_reason: v.cancel_reason.trim() });
      state.modal = null;
      await refresh();
      try {
        const r = await lineAdminRequest({ action: 'cancel-class', sessionId: v.session_id });
        toast(`ยกเลิกคลาสแล้ว · ส่งการ์ด LINE ${r.sent} คน${r.failed ? ` (ไม่สำเร็จ ${r.failed} คน)` : ''}`);
      } catch (err) {
        toast('ยกเลิกคลาสแล้ว แต่ส่งการ์ด LINE ไม่สำเร็จ: ' + err.message, 'warn');
      }
      return;
    } else if (kind === 'attendanceFor') {
      const { data, error } = await state.db.rpc('record_timed_attendance', {
        p_enrollment_id: v.enrollment_id,
        p_session_id: v.session_id,
        p_status: v.status,
        p_lesson_date: v.lesson_date,
        p_checkin: v.status === 'present' ? v.checkin : null,
        p_checkout: v.status === 'present' ? v.checkout : null
      });
      if (error) throw error;
      let notificationMessage = '';
      let warn = false;
      try {
        const result = await lineAdminRequest({
          action: 'attendance-notify',
          enrollmentId: v.enrollment_id,
          sessionId: v.session_id
        });
        notificationMessage = result.message || 'ส่งการ์ดสรุปการเรียนเรียบร้อยแล้ว';
        warn = result.notification === 'not_linked';
      } catch (lineError) {
        notificationMessage = 'บันทึกเวลาแล้ว แต่ยังแจ้ง LINE ไม่สำเร็จ: ' + (lineError.message || 'ตรวจสอบ LINE OA');
        warn = true;
      }
      state.modal = null;
      await refresh();
      let sheetNote = '';
      if (window.AWT_TOOLS?.logAttendanceToSheet) {
        const enObj = enrollment(v.enrollment_id);
        const stObj = student(enObj?.student_id);
        const seObj = session(v.session_id);
        const crObj = course(seObj?.course_id || enObj?.course_id);
        const shRes = await window.AWT_TOOLS.logAttendanceToSheet({
          lessonDate: v.lesson_date || '',
          studentCode: stObj?.student_code || '',
          studentName: stObj?.full_name || '',
          courseName: crObj?.name || '',
          sessionTopic: seObj?.topic || '',
          status: v.status,
          checkIn: v.status === 'present' ? (v.checkin || '') : '',
          checkOut: v.status === 'present' ? (v.checkout || '') : '',
          hours: Number(data.recorded_hours || 0),
          remainingHours: Number(data.remaining_hours ?? ''),
          note: seObj ? kindName(seObj) : ''
        });
        if (shRes?.storage === 'google-sheets') sheetNote = ' · บันทึกลง Google Sheet แล้ว';
      }
      toast(
        `บันทึกเวลา ${formatHours(data.recorded_hours)} ชม. • คงเหลือ ${formatHours(data.remaining_hours)} ชม.${sheetNote}\n${notificationMessage}`,
        warn ? 'warn' : false
      );
      return;
    }

    state.modal = null;
    await refresh();
    toast('บันทึกข้อมูลลง Supabase สำเร็จ');
  } catch (err) {
    toast(`บันทึกไม่สำเร็จ: ${err.message || 'ตรวจสอบข้อมูล'}`, true);
    if (submit) submit.disabled = false;
  } finally {
    state.submitting = false;
  }
}

async function submitCardStudio(form) {
  if (inProgress()) return;
  const submit = form.querySelector('[type=submit]');
  const d = state.cardDraft;
  const targetLabel =
    d.scope === 'student'
      ? student(d.studentId)?.full_name || 'นักเรียนที่เลือก'
      : d.scope === 'course'
      ? `คอร์ส ${course(d.courseId)?.name || ''}`
      : 'นักเรียนทุกคนที่ผูก LINE';
  if (!confirm(`ยืนยันส่งการ์ด "${d.title}" ไปยัง ${targetLabel} ใช่หรือไม่?`)) return;

  state.submitting = true;
  if (submit) submit.disabled = true;
  try {
    const res = await lineAdminRequest({
      action: 'broadcast-card',
      scope: d.scope,
      studentId: d.studentId || undefined,
      courseId: d.courseId || undefined,
      themeName: d.themeName,
      category: d.category,
      title: d.title,
      subtitle: d.subtitle,
      body: d.body,
      highlight: d.highlight,
      actionLabel: d.actionLabel
    });
    await fetchLineMeta();
    toast(`ส่งการ์ด LINE สำเร็จ ${res.sent}/${res.total} คน${res.failed ? ` (ไม่สำเร็จ ${res.failed} คน)` : ''}`);
    render();
  } catch (err) {
    toast(err.message || 'ส่งการ์ดไม่สำเร็จ', true);
  } finally {
    state.submitting = false;
    if (submit) submit.disabled = false;
  }
}

async function action(name, id) {
  try {
    if (name === 'logout') {
      await state.db.auth.signOut();
      state.user = null;
      state.org = null;
      authView();
      return;
    }
    if (name === 'checkLineHealth') {
      const r = await fetch('/api/health');
      const h = await r.json();
      const msg = [
        h.supabaseServerReady ? 'Supabase Server ✓' : 'Supabase Server ✕',
        h.lineLoginReady ? 'LINE Login ✓' : 'LINE Login ✕',
        h.messagingReady ? 'Messaging ✓' : 'Messaging ✕',
        h.cronReady ? 'Cron Secret ✓' : 'Cron Secret ✕'
      ].join(' · ');
      const out = document.getElementById('lineHealthState');
      if (out) out.textContent = msg;
      toast(msg, !h.lineLoginReady || !h.messagingReady ? 'warn' : false);
      return;
    }
    if (name === 'notifyAttendance') {
      const attendance = list('attendance').find((a) => a.id === id);
      if (!attendance) throw new Error('ไม่พบรายการลงเวลา');
      if (!confirm('ส่งการ์ดสรุปการเรียนไป LINE นักเรียนที่ผูกบัญชีแล้วหรือไม่?')) return;
      const r = await lineAdminRequest({
        action: 'attendance-notify',
        enrollmentId: attendance.enrollment_id,
        sessionId: attendance.session_id
      });
      await fetchLineMeta();
      toast(r.message || 'ส่งการ์ดเรียบร้อยแล้ว', r.notification === 'not_linked' ? 'warn' : false);
      return;
    }
    if (name === 'remindClass') {
      if (!confirm('ส่งการ์ดแจ้งเตือนคลาสนี้ไปยังนักเรียนทุกคนที่ผูก LINE ในคลาสใช่หรือไม่?')) return;
      const r = await lineAdminRequest({ action: 'class-reminder', sessionId: id });
      await fetchLineMeta();
      toast(
        r.linkedStudents === 0
          ? r.message || 'ยังไม่มีนักเรียนที่ผูก LINE ในคลาสนี้'
          : `ส่งการ์ดเตือนคลาสสำเร็จ ${r.sent}/${r.linkedStudents} คน`,
        r.linkedStudents === 0 ? 'warn' : false
      );
      return;
    }
    if (name === 'notifyLowHours') {
      if (!confirm('ส่งการ์ดแจ้งเตือนชั่วโมงใกล้หมดไปยัง LINE นักเรียนใช่หรือไม่?')) return;
      const r = await lineAdminRequest({ action: 'low-hours-notify', enrollmentId: id });
      await fetchLineMeta();
      toast(`ส่งการ์ดแจ้งชั่วโมงใกล้หมดเรียบร้อยแล้ว (เหลือ ${formatHours(r.remaining)} ชม.)`);
      return;
    }
    if (name === 'notifyInvoice') {
      if (!confirm('ส่งการ์ดแจ้งรายละเอียดค่าเรียนไปยัง LINE นักเรียนใช่หรือไม่?')) return;
      const r = await lineAdminRequest({ action: 'invoice-notify', invoiceId: id });
      await fetchLineMeta();
      toast(r.message || 'ส่งการ์ดค่าเรียนแล้ว', r.notification === 'not_linked' ? 'warn' : false);
      return;
    }
    if (name === 'sendLineTest') {
      const sid = document.getElementById('lineTestStudent')?.value;
      const themeName = document.getElementById('lineTestTheme')?.value || 'purine';
      if (!sid) throw new Error('กรุณาเลือกนักเรียนก่อน');
      if (!confirm('ส่งการ์ด LINE ทดสอบถึงนักเรียนที่เลือกจริงหรือไม่?')) return;
      const r = await lineAdminRequest({ action: 'test', studentId: sid, themeName });
      await fetchLineMeta();
      toast(`ส่งการ์ดทดสอบ v3.0 สำเร็จ (${r.sent} ข้อความ)`);
      return;
    }
    if (name === 'sendLinkConfirmation') {
      const sid = document.getElementById('lineTestStudent')?.value;
      if (!sid) throw new Error('กรุณาเลือกนักเรียนก่อน');
      if (!confirm('ส่งการ์ดยืนยันการผูกบัญชี LINE ไปยังนักเรียนคนนี้หรือไม่?')) return;
      const r = await lineAdminRequest({ action: 'link-confirmation', studentId: sid });
      toast(`ส่งการ์ดยืนยันการผูกบัญชีแล้ว (${r.accepted} ข้อความ)`);
      return;
    }
    if (name === 'openCardForStudent') {
      state.cardDraft.scope = 'student';
      state.cardDraft.studentId = id;
      state.section = 'cardStudio';
      render();
      return;
    }
    if (name === 'promoteAnnouncementToCard') {
      const ann = list('announcements').find((a) => a.id === id);
      if (ann) {
        state.cardDraft.title = ann.title;
        state.cardDraft.body = ann.body;
        state.cardDraft.category = 'ANNOUNCEMENT';
        state.cardDraft.scope = 'all';
        state.section = 'cardStudio';
        render();
      }
      return;
    }
    if (name === 'resetCardDraft') {
      state.cardDraft = {
        ...state.cardDraft,
        title: '',
        subtitle: '',
        body: '',
        highlight: '',
        actionLabel: 'เปิดสมุดการเรียน'
      };
      render();
      return;
    }
    if (name.startsWith('goto')) {
      const map = {
        gotoSessions: 'sessions',
        gotoNotifications: 'notifications',
        gotoCardStudio: 'cardStudio',
        gotoLeaves: 'leaves',
        gotoRenewals: 'renewals'
      };
      state.section = map[name] || 'dashboard';
      render();
      return;
    }
    if (name === 'detail') {
      state.selectedSession = id;
      state.section = 'detail';
      render();
      return;
    }
    if (name === 'closeDialog') {
      state.modal = null;
      render();
      return;
    }
    if (name === 'openCancelClass') {
      state.modal = { kind: 'cancelClassModal', id };
      render();
      return;
    }
    if (
      [
        'newStudent',
        'newCourse',
        'newEnrollment',
        'newGroup',
        'editGroup',
        'newSession',
        'newLeave',
        'newInvoice',
        'newAnnouncement',
        'attendanceFor'
      ].includes(name)
    ) {
      state.modal = { kind: name, id };
      render();
      return;
    }
    if (name === 'generateInvite') {
      const s = student(id);
      if (!s) throw new Error('ไม่พบนักเรียน');
      if (!registrations(id).length) {
        throw new Error('กรุณาลงทะเบียนคอร์สเรียนให้นักเรียนก่อน จึงจะสร้างรหัสเชิญผูก LINE ได้');
      }
      const { data, error } = await state.db.rpc('create_student_invite', { p_student_id: id });
      if (error) throw error;
      try {
        await navigator.clipboard.writeText(data);
      } catch (_) {}
      state.modal = { kind: 'inviteModal', data: { studentName: s.full_name, code: data } };
      render();
      toast('สร้างรหัสเชิญเรียบร้อยและคัดลอกลงคลิปบอร์ดแล้ว');
      return;
    }
    if (name === 'acceptRequest' || name === 'rejectRequest') {
      const status = name === 'acceptRequest' ? 'approved' : 'rejected';
      await updateRow('course_requests', id, { status });
      await refresh();
      try {
        const r = await lineAdminRequest({ action: 'course-request-notify', requestId: id });
        toast(`${status === 'approved' ? 'รับเรื่องแล้ว' : 'ปฏิเสธคำขอแล้ว'} · ${r.message || ''}`, r.notification === 'not_linked' ? 'warn' : false);
      } catch {
        toast(status === 'approved' ? 'รับเรื่องแล้ว • โปรดจัดการแพ็กเกจต่อ' : 'ปฏิเสธคำขอแล้ว');
      }
      return;
    }
    if (name === 'newEnrollmentFor') {
      state.modal = { kind: 'newEnrollment', id };
      render();
      const sel = document.querySelector('#modalForm [name="student_id"]');
      if (sel) sel.value = id;
      return;
    }
    if (name === 'newEnrollmentForCourse') {
      state.modal = { kind: 'newEnrollment', id };
      render();
      const sel = document.querySelector('#modalForm [name="course_id"]');
      if (sel) sel.value = id;
      return;
    }
    if (name === 'paidInvoice') {
      if (!confirm('ยืนยันว่าได้รับค่าเรียนจริงแล้ว และส่งการ์ดใบเสร็จให้ทาง LINE?')) return;
      await updateRow('invoices', id, { status: 'paid' });
      await refresh();
      try {
        const r = await lineAdminRequest({ action: 'invoice-notify', invoiceId: id });
        toast(`บันทึกว่าชำระแล้ว · ${r.message || ''}`, r.notification === 'not_linked' ? 'warn' : false);
      } catch {
        toast('บันทึกว่าชำระเงินแล้ว');
      }
      return;
    }
    if (name === 'approveLeave' || name === 'rejectLeave') {
      const status = name === 'approveLeave' ? 'approved' : 'rejected';
      await updateRow('leave_requests', id, { status });
      await refresh();
      try {
        const r = await lineAdminRequest({ action: 'leave-status-notify', leaveId: id });
        toast(`บันทึกคำร้องแล้ว · ${r.message || ''}`, r.notification === 'not_linked' ? 'warn' : false);
      } catch {
        toast('บันทึกสถานะคำร้องแล้ว');
      }
      return;
    }
    if (name === 'resendLeaveCard') {
      const r = await lineAdminRequest({ action: 'leave-status-notify', leaveId: id });
      toast(r.message || 'ส่งการ์ดแจ้งผลการลาแล้ว', r.notification === 'not_linked' ? 'warn' : false);
      return;
    }
  } catch (err) {
    toast(err.message || 'เกิดข้อผิดพลาด', true);
  }
}

// =========================================================================
// Event Delegation
// =========================================================================
document.addEventListener('click', async (e) => {
  const cardThemeBtn = e.target.closest('[data-card-theme]');
  if (cardThemeBtn) {
    state.cardDraft.themeName = cardThemeBtn.dataset.cardTheme;
    render();
    return;
  }
  const sessionFilterBtn = e.target.closest('[data-session-filter]');
  if (sessionFilterBtn) {
    state.sessionFilter = sessionFilterBtn.dataset.sessionFilter;
    render();
    return;
  }
  const invoiceFilterBtn = e.target.closest('[data-invoice-filter]');
  if (invoiceFilterBtn) {
    state.invoiceFilter = invoiceFilterBtn.dataset.invoiceFilter;
    render();
    return;
  }
  const cancelPreset = e.target.closest('[data-cancel-preset]');
  if (cancelPreset) {
    const inp = document.getElementById('cancelReasonInput');
    if (inp) inp.value = cancelPreset.dataset.cancelPreset;
    return;
  }
  const copyBtn = e.target.closest('[data-copy-text]');
  if (copyBtn) {
    try {
      await navigator.clipboard.writeText(copyBtn.dataset.copyText);
      toast('คัดลอกข้อความลงคลิปบอร์ดเรียบร้อยแล้ว');
    } catch {
      toast('ไม่สามารถคัดลอกอัตโนมัติได้ กรุณาคัดลอกจากกล่องข้อความ', 'warn');
    }
    return;
  }
  const preset = e.target.closest('[data-preset]');
  if (preset) {
    applyPreset(Number(preset.dataset.preset));
    return;
  }
  const toggleLessonBtn = e.target.closest('[data-toggle-lesson-lock]');
  if (toggleLessonBtn && window.AWT_TOOLS) {
    const lessonId = toggleLessonBtn.dataset.toggleLessonLock;
    const courses = window.AWT_TOOLS.getCoursesV2();
    const vc = courses.find((c) => c.type === 'video');
    const lesson = (vc?.lessons || []).find((l) => l.id === lessonId);
    if (lesson) {
      lesson.locked = !lesson.locked;
      window.AWT_TOOLS.saveCoursesV2(courses);
      toast(`${lesson.locked ? '🔒 ล็อก' : '🔓 ปลดล็อก'} EP.${lesson.ep} เรียบร้อยแล้ว`);
      render();
    }
    return;
  }
  const target = e.target.closest('[data-nav],[data-action]');
  if (!target) return;
  if (target.dataset.nav) {
    state.section = target.dataset.nav;
    state.modal = null;
    state.search = '';
    render();
    if (target.dataset.nav === 'examSheets' && window.AWT_TOOLS && !managerExamCache) {
      managerExamCache = window.AWT_TOOLS.getExamBank();
      const sUrl = window.AWT_TOOLS.getGoogleSheetExamUrl();
      managerExamSyncNote = sUrl
        ? `พร้อมเชื่อมต่อ Google Sheet — กด "ทดสอบเชื่อมต่อ" เพื่อดึงข้อสอบล่าสุด`
        : `แสดงคลังข้อสอบในระบบ (${managerExamCache.length} ข้อ · ยังไม่ได้ระบุ Google Sheet URL)`;
      render();
    }
  } else if (target.dataset.action) {
    const act = target.dataset.action;
    if (act === 'resetCoursesV2' && window.AWT_TOOLS) {
      window.AWT_TOOLS.saveCoursesV2(JSON.parse(JSON.stringify(window.AWT_TOOLS.DEFAULT_COURSES_V2)));
      toast('รีเซ็ตคอร์ส 4 รูปแบบกลับเป็นค่าเริ่มต้นแล้ว');
      render();
      return;
    }
    if (act === 'syncAllAttendanceToSheet' && window.AWT_TOOLS?.syncAttendanceBulkToSheet) {
      const attList = list('attendance');
      if (!attList.length) { toast('ยังไม่มีประวัติลงเวลาเรียนให้ซิงก์', 'warn'); return; }
      toast(`กำลังส่งประวัติเวลาเรียน ${attList.length} รายการขึ้น Google Sheet...`);
      const payload = attList.map((a) => {
        const enObj = enrollment(a.enrollment_id);
        const stObj = student(enObj?.student_id);
        const seObj = session(a.session_id);
        const crObj = course(seObj?.course_id || enObj?.course_id);
        return {
          timestamp: a.created_at || new Date().toISOString(),
          lessonDate: a.lesson_date || '',
          studentCode: stObj?.student_code || '',
          studentName: stObj?.full_name || '',
          courseName: crObj?.name || '',
          sessionTopic: seObj?.topic || '',
          status: a.status,
          checkIn: a.check_in_at ? fmtTime(a.check_in_at) : '',
          checkOut: a.check_out_at ? fmtTime(a.check_out_at) : '',
          hours: Number(a.hours || 0),
          remainingHours: enObj ? remains(enObj) : '',
          note: seObj ? kindName(seObj) : ''
        };
      });
      const res = await window.AWT_TOOLS.syncAttendanceBulkToSheet(payload);
      toast(
        res?.storage === 'google-sheets'
          ? `✓ ซิงก์ประวัติเวลาเรียน ${payload.length} รายการขึ้นแท็บ AttendanceLog ใน Google Sheet แล้ว!`
          : 'บันทึกชั่วคราวแล้ว — กรุณาใส่ Web App URL จาก Code.gs ในเมนู "คลังข้อสอบ Sheet" เพื่อซิงก์ขึ้น Google Sheet จริง',
        res?.storage !== 'google-sheets' ? 'warn' : false
      );
      return;
    }
    if (act === 'syncExamSheets' && window.AWT_TOOLS) {
      toast('กำลังทดสอบและซิงก์คลังข้อสอบจาก Google Sheet...');
      try {
        const sUrl = window.AWT_TOOLS.getGoogleSheetExamUrl();
        const resp = await fetch(`/api/exam-sheets?sheetUrl=${encodeURIComponent(sUrl)}`);
        const data = await resp.json();
        const localBank = window.AWT_TOOLS.getExamBank();
        if (data?.storage === 'google-sheets' && Array.isArray(data.questions) && data.questions.length) {
          managerExamCache = data.questions;
          window.AWT_TOOLS.saveExamBankLocal(data.questions);
          managerExamSyncNote = `เชื่อมต่อ Google Sheet สำเร็จ! ซิงก์มาแล้ว ${data.questions.length} ข้อ (${new Date().toLocaleTimeString('th-TH')})`;
          toast(`ซิงก์ข้อสอบจาก Google Sheet สำเร็จ (${data.questions.length} ข้อ)`);
        } else {
          managerExamCache = localBank;
          managerExamSyncNote = data?.configured
            ? `เชื่อมต่อ URL แล้วแต่ยังไม่มีข้อสอบในชีต หรือเกิดคำเตือน: ${data.warning || 'ชีตว่าง'} (แสดงคลังสำรอง ${localBank.length} ข้อ)`
            : `ยังไม่ได้ใส่ Google Sheet Web App URL (แสดงคลังในระบบ ${localBank.length} ข้อ)`;
          toast(data?.storage === 'google-sheets' ? 'เชื่อมต่อ Sheet สำเร็จ (ชีตยังว่าง)' : 'ใช้คลังข้อสอบในระบบ (กรุณาเช็ก URL)', !data?.ok);
        }
        render();
      } catch (err) {
        toast(err.message || 'ซิงก์ Google Sheet ไม่สำเร็จ', true);
      }
      return;
    }
    if (act === 'runFullDiagnostics') {
      toast('กำลังตรวจสอบสถานะระบบทั้งชุด...');
      const checks = [];
      checks.push({
        label: 'Supabase Database & Owner',
        ok: !!(state.org?.id && state.user?.id),
        detail: state.org?.id ? `เชื่อมต่อแล้ว (${state.org.name} · ${state.role})` : 'ยังไม่ได้ล็อกอิน'
      });
      try {
        const h = await fetch('/api/health').then((r) => r.json());
        checks.push({
          label: 'Vercel Serverless API',
          ok: !!(h && h.app),
          detail: h?.supabaseServerReady ? 'Supabase Server Key พร้อมทำงาน' : 'API ทำงานแล้ว (แนะนำตั้ง SUPABASE_SERVICE_ROLE_KEY บน Vercel)'
        });
        checks.push({
          label: 'LINE Messaging & LIFF',
          ok: !!(h?.messagingReady && h?.lineLoginReady),
          detail: `Messaging: ${h?.messagingReady ? 'พร้อม' : 'ยังไม่ตั้งค่า'} · LIFF Login: ${h?.lineLoginReady ? 'พร้อม' : 'ยังไม่ตั้งค่า'}`
        });
      } catch (err) {
        checks.push({ label: 'Vercel Serverless API', ok: false, detail: err.message || 'ไม่สามารถเรียก /api/health ได้' });
      }
      try {
        const sUrl = window.AWT_TOOLS?.getGoogleSheetExamUrl ? window.AWT_TOOLS.getGoogleSheetExamUrl() : '';
        const es = await fetch(`/api/exam-sheets?sheetUrl=${encodeURIComponent(sUrl)}`).then((r) => r.json());
        checks.push({
          label: 'Google Sheets (Code.gs)',
          ok: es?.storage === 'google-sheets',
          detail: es?.storage === 'google-sheets' ? `เชื่อมต่อชีตจริงแล้ว (${(es.questions || []).length} ข้อ)` : 'ใช้คลังสำรอง (ใส่ URL Code.gs ในเมนูคลังข้อสอบ Sheet)'
        });
      } catch (err) {
        checks.push({ label: 'Google Sheets (Code.gs)', ok: false, detail: err.message || 'เรียก /api/exam-sheets ไม่สำเร็จ' });
      }
      try {
        const ai = await fetch('/api/serine-ai', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ task: 'chat', mode: 'tutor', message: 'ping' })
        }).then((r) => r.json());
        checks.push({
          label: 'Serine AI Engine',
          ok: !!ai?.ok,
          detail: ai?.source === 'ai' ? `เชื่อมต่อ LLM จริง (${ai.provider}/${ai.model})` : 'พร้อมทำงาน (โหมดอัจฉริยะในระบบ · ใส่ GEMINI_API_KEY บน Vercel เพื่อเปิด AI เต็มพลัง)'
        });
      } catch (err) {
        checks.push({ label: 'Serine AI Engine', ok: false, detail: err.message || 'เรียก /api/serine-ai ไม่สำเร็จ' });
      }
      diagReport = checks;
      toast(`ตรวจเสร็จแล้ว: พร้อม ${checks.filter((c) => c.ok).length}/${checks.length} รายการ`);
      render();
      return;
    }
    if (act === 'testSerineAi' && window.AWT_TOOLS) {
      toast('กำลังทดสอบการเชื่อมต่อ Serine AI...');
      try {
        const res = await window.AWT_TOOLS.runSerineChat({
          mode: 'tutor',
          message: 'สรุปความต่างของ Mitosis กับ Meiosis แบบสั้น 2 บรรทัด',
          history: [],
          studentName: 'ผู้ดูแลระบบ'
        });
        toast(`Serine AI ตอบกลับแล้ว (${res.source === 'ai' ? `${res.provider}/${res.model}` : 'Local Fallback'})`);
      } catch (err) {
        toast(err.message || 'เชื่อมต่อ Serine AI ไม่สำเร็จ', true);
      }
      return;
    }
    action(act, target.dataset.id);
  }
});

document.addEventListener('submit', async (e) => {
  if (e.target?.id === 'modalForm') {
    e.preventDefault();
    submitDialog(e.target);
  } else if (e.target?.id === 'cardStudioForm') {
    e.preventDefault();
    submitCardStudio(e.target);
  } else if (e.target?.id === 'addVideoLessonForm' && window.AWT_TOOLS) {
    e.preventDefault();
    const fd = new FormData(e.target);
    const courses = window.AWT_TOOLS.getCoursesV2();
    const vc = courses.find((c) => c.type === 'video');
    if (vc) {
      const nextEp = (vc.lessons?.length || 0) + 1;
      vc.lessons = vc.lessons || [];
      vc.lessons.push({
        id: 'vl' + Date.now(),
        ep: nextEp,
        chapter: String(fd.get('chapter') || '').trim(),
        title: String(fd.get('title') || '').trim(),
        duration: String(fd.get('duration') || '45:00').trim(),
        videoUrl: String(fd.get('videoUrl') || '').trim(),
        handout: String(fd.get('handout') || 'ชีทสรุป (PDF)').trim(),
        locked: false,
        preview: false,
        watched: false
      });
      window.AWT_TOOLS.saveCoursesV2(courses);
      toast(`เพิ่ม EP.${nextEp} ลงคอร์สคลิปเรียบร้อยแล้ว`);
      render();
    }
  } else if (e.target?.id === 'saveExamSheetUrlForm' && window.AWT_TOOLS) {
    e.preventDefault();
    const fd = new FormData(e.target);
    const url = String(fd.get('sheetUrl') || '').trim();
    window.AWT_TOOLS.saveGoogleSheetExamUrl(url);
    managerExamSyncNote = url ? 'บันทึก Web App URL แล้ว — กด "ทดสอบเชื่อมต่อ" เพื่อดึงข้อสอบจริง' : 'ล้าง URL แล้ว (ใช้คลังสำรองในระบบ)';
    toast('บันทึก Google Sheet Web App URL แล้ว');
    render();
  } else if (e.target?.id === 'addExamQuestionForm' && window.AWT_TOOLS) {
    e.preventDefault();
    const fd = new FormData(e.target);
    const qType = String(fd.get('type') || 'mcq');
    const rawChoices = [fd.get('c0'), fd.get('c1'), fd.get('c2'), fd.get('c3')]
      .map((v) => String(v || '').trim())
      .filter(Boolean);
    const choices = qType === 'truefalse' ? (rawChoices.length >= 2 ? rawChoices.slice(0, 2) : ['ถูก (True)', 'ผิด (False)']) : rawChoices;
    const question = {
      id: 'EX-' + String(Date.now()).slice(-5),
      chapter: String(fd.get('chapter') || 'ทั่วไป').trim(),
      type: qType,
      examCategory: String(fd.get('examCategory') || 'A-Level').trim(),
      year: String(fd.get('year') || '2569').trim(),
      difficulty: String(fd.get('difficulty') || 'medium').trim(),
      stemTop: String(fd.get('stemTop') || '').trim(),
      choices,
      ans: Number(fd.get('ans') || 0),
      exp: String(fd.get('exp') || '').trim(),
      shortcut: String(fd.get('shortcut') || '').trim(),
      imageUrl: String(fd.get('imageUrl') || '').trim(),
      timeLimitMin: 12
    };
    const res = await window.AWT_TOOLS.addExamQuestionToSheet(question);
    managerExamCache = res?.bank || window.AWT_TOOLS.getExamBank();
    toast(res?.storage === 'google-sheets' ? 'บันทึกข้อสอบขึ้น Google Sheet สำเร็จ!' : 'บันทึกข้อสอบลงคลังในระบบเรียบร้อยแล้ว');
    e.target.reset();
    render();
  } else if (e.target?.id === 'saveSerineAiForm' && window.AWT_TOOLS) {
    e.preventDefault();
    const fd = new FormData(e.target);
    window.AWT_TOOLS.saveSerineAiConfig({
      provider: String(fd.get('provider') || 'gemini'),
      model: String(fd.get('model') || 'gemini-2.5-flash').trim(),
      token: String(fd.get('apiKey') || '').trim()
    });
    toast('บันทึกตั้งค่า Serine AI Token เรียบร้อยแล้ว');
    render();
  } else if (e.target?.id === 'createCouponForm' && window.AWT_TOOLS) {
    e.preventDefault();
    const fd = new FormData(e.target);
    const code = String(fd.get('code') || '').trim().toUpperCase();
    const title = String(fd.get('title') || '').trim();
    const discount = Number(fd.get('discount') || 0);
    if (!code || discount <= 0) return toast('กรุณากรอกรหัสคูปองและมูลค่าส่วนลด', true);
    const coupons = window.AWT_TOOLS.getCoupons();
    if (coupons.some((c) => c.code === code)) return toast('รหัสคูปองนี้มีอยู่แล้ว', true);
    coupons.unshift({
      id: 'cp_' + Date.now(),
      code,
      title,
      discount,
      minSpend: 500,
      expires: '31 ธ.ค. 2569',
      used: false,
      source: 'สร้างโดยผู้ดูแล'
    });
    window.AWT_TOOLS.saveCoupons(coupons);
    if (state.db && state.org?.id) {
      state.db.from('coupons').upsert({
        organization_id: state.org.id,
        code,
        title,
        discount_amount: discount,
        min_spend: 500,
        is_active: true
      }).then(() => {}).catch(() => {});
    }
    toast(`สร้างคูปอง ${code} (ลด ฿${money(discount)}) เรียบร้อยแล้ว`);
    render();
  }
});

document.addEventListener('input', (e) => {
  if (e.target?.id === 'liveSearch') {
    state.search = e.target.value;
    const pos = e.target.selectionStart;
    render();
    const next = document.getElementById('liveSearch');
    if (next) {
      next.focus();
      next.setSelectionRange(pos, pos);
    }
    return;
  }
  if (['checkin', 'checkout'].includes(e.target?.name)) {
    updateClockPreview();
    return;
  }
  if (e.target?.closest('#cardStudioForm')) {
    const name = e.target.name;
    if (name && name in state.cardDraft) {
      state.cardDraft[name] = e.target.value;
      const preview = document.getElementById('liveFlexPreview');
      if (preview) preview.innerHTML = flexPreviewHtml(state.cardDraft);
    }
  }
});

document.addEventListener('change', (e) => {
  if (e.target?.closest('#cardStudioForm')) {
    const name = e.target.name;
    if (name && name in state.cardDraft) {
      state.cardDraft[name] = e.target.value;
      if (name === 'scope') render();
    }
    return;
  }
  if (state.modal?.kind === 'newGroup' && e.target?.name === 'course_id') fillGroupPicker();
  if (state.modal?.kind === 'newSession' && ['course_id', 'session_type'].includes(e.target?.name)) fillSessionPicker();
  if (state.modal?.kind === 'attendanceFor' && e.target?.name === 'status') updateClockPreview();
  if (e.target?.name === 'student_id' && state.modal?.kind === 'newLeave') {
    const holder = document.getElementById('leaveSessionHolder');
    const arr = classesFor(e.target.value).filter((s) => s.status === 'scheduled');
    if (holder) {
      holder.innerHTML = selectfield(
        'session_id',
        'คลาสที่ลา',
        arr.map((s) => option(s.id, `${s.topic} · ${fmtDate(s.starts_at)}`)).join('')
      );
    }
  }
});

async function init() {
  if (!config?.supabaseUrl || !config?.supabasePublishableKey || !window.supabase?.createClient) {
    root.innerHTML =
      '<div class="auth"><div class="authbox"><h1>ยังเปิดระบบไม่ได้</h1><p>โหลด Supabase JS ไม่สำเร็จ โปรดลองรีเฟรชหน้าและตรวจการเชื่อมต่ออินเทอร์เน็ต</p><div class="actions" style="margin-top:14px"><a class="outline" href="./manager-demo.html" style="text-decoration:none;padding:8px 14px">เปิด Manager Demo</a></div></div></div>';
    return;
  }
  try {
    const client = window.supabase.createClient(config.supabaseUrl, config.supabasePublishableKey, {
      auth: { persistSession: true, autoRefreshToken: true }
    });
    state.db = {
      auth: client.auth,
      from: (tableName) => client.from('awt_' + tableName),
      rpc: (fnName, args) => client.rpc('awt_' + fnName, args)
    };
    const { data, error } = await state.db.auth.getSession();
    if (error) {
      authView(error.message || 'กรุณาเข้าสู่ระบบผู้สอนใหม่');
      return;
    }
    if (data?.session) await boot();
    else authView();
  } catch (err) {
    authView(err?.message || 'เชื่อมต่อ Supabase ไม่สำเร็จ กรุณารีเฟรชหน้าแล้วลองใหม่');
  }
}

// =========================================================================
// Purine Quick Command Palette (Ctrl+K)
// =========================================================================
function openCommandPalette() {
  if (!state.org) return;
  const existing = document.getElementById('cmdPalette');
  if (existing) { existing.remove(); return; }

  const wrap = document.createElement('div');
  wrap.id = 'cmdPalette';
  wrap.className = 'cmd-backdrop';
  wrap.innerHTML = `
    <div class="cmd-box" role="dialog" aria-label="ค้นหาด่วน">
      <div class="cmd-input-row">
        ${icon('search', 'ico ico-sm')}
        <input type="search" id="cmdSearchInput" placeholder="พิมพ์ชื่อนักเรียน เมนู หรือคำสั่งด่วน เช่น ส่งการ์ด, เพิ่มนักเรียน…" autocomplete="off" />
        <button type="button" class="subtle btnsmall" id="closeCmdBtn">ESC</button>
      </div>
      <div class="cmd-list" id="cmdResults"></div>
    </div>`;
  document.body.appendChild(wrap);

  const inp = document.getElementById('cmdSearchInput');
  const box = document.getElementById('cmdResults');
  const close = () => wrap.remove();

  const buildItems = (q) => {
    const query = (q || '').trim().toLowerCase();
    const actions = [
      { label: '✦ สแกน QR เช็กชื่อเข้าเรียน', tag: 'เช็กชื่อ', run: () => openQrScannerModal() },
      { label: '✦ ส่งรายงานผลการเรียนผู้ปกครอง (LINE)', tag: 'ผู้ปกครอง', run: () => openParentReportModal() },
      { label: '✦ เพิ่มนักเรียนใหม่', tag: 'คำสั่งด่วน', run: () => { state.modal = { kind: 'newStudent' }; render(); } },
      { label: '✦ สร้างคลาสเรียนใหม่', tag: 'คำสั่งด่วน', run: () => { state.modal = { kind: 'newSession' }; render(); } },
      { label: '✦ ส่งการ์ด LINE Flex Card (Studio)', tag: 'LINE', run: () => { state.section = 'cardStudio'; render(); } },
      { label: '✦ ออกบิลค่าเรียนใหม่', tag: 'การเงิน', run: () => { state.modal = { kind: 'newInvoice' }; render(); } },
      { label: '✦ เขียนประกาศถึงนักเรียน', tag: 'ประกาศ', run: () => { state.modal = { kind: 'newAnnouncement' }; render(); } },
      { label: 'ไปหน้าภาพรวม (Dashboard)', tag: 'เมนู', run: () => { state.section = 'dashboard'; render(); } },
      { label: 'ไปหน้าตารางสอน', tag: 'เมนู', run: () => { state.section = 'sessions'; render(); } },
      { label: 'ไปหน้าศูนย์แจ้งเตือน', tag: 'เมนู', run: () => { state.section = 'notifications'; render(); } },
      ...list('students').slice(0, 40).map((s) => ({
        label: `${s.full_name} (${s.student_code})`,
        tag: registrations(s.id).length ? 'นักเรียน' : 'ยังไม่ลงคอร์ส',
        run: () => { state.section = 'students'; state.search = s.full_name; render(); }
      })),
      ...list('courses').slice(0, 20).map((c) => ({
        label: `คอร์ส: ${c.name}`,
        tag: 'คอร์สเรียน',
        run: () => { state.section = 'courses'; state.search = c.name; render(); }
      }))
    ];
    const filtered = query ? actions.filter((a) => a.label.toLowerCase().includes(query) || a.tag.toLowerCase().includes(query)) : actions.slice(0, 10);
    box.innerHTML = filtered.length
      ? filtered.map((a, idx) => `<button type="button" class="cmd-item" data-cmd-idx="${idx}"><span>${safe(a.label)}</span><span class="cmd-item-tag">${safe(a.tag)}</span></button>`).join('')
      : '<div class="muted small" style="padding:18px;text-align:center">ไม่พบรายการที่ตรงกัน</div>';
    box.querySelectorAll('[data-cmd-idx]').forEach((b) => {
      b.onclick = () => { close(); filtered[Number(b.dataset.cmdIdx)].run(); };
    });
  };

  buildItems('');
  inp.focus();
  inp.oninput = () => buildItems(inp.value);
  document.getElementById('closeCmdBtn').onclick = close;
  wrap.onclick = (e) => { if (e.target === wrap) close(); };
}

// =========================================================================
// QR Check-In Scanner & Monthly Parent Report Card Sender
// =========================================================================
function openQrScannerModal() {
  if (!state.org) return;
  document.getElementById('qrScanOverlay')?.remove();
  let stream = null;
  let rafId = null;

  const wrap = document.createElement('div');
  wrap.id = 'qrScanOverlay';
  wrap.className = 'cmd-backdrop';
  wrap.innerHTML = `
    <div class="cmd-box" style="padding:20px;display:grid;gap:14px" role="dialog" aria-label="สแกน QR เช็กชื่อ">
      <div style="display:flex;justify-content:space-between;align-items:center">
        <div>
          <h3 style="margin:0">✦ สแกน QR เช็กชื่อเข้าเรียน</h3>
          <div class="muted xs">สแกน QR จากบัตร AreWarin Student Pass หรือพิมพ์รหัสนักเรียน</div>
        </div>
        <button type="button" class="subtle btnsmall" id="closeScanBtn">ปิด</button>
      </div>
      <div id="qrCamHolder" style="display:none;border-radius:16px;overflow:hidden;background:#0e1d36;position:relative">
        <video id="qrVideo" playsinline autoplay muted style="width:100%;max-height:240px;object-fit:cover;display:block"></video>
      </div>
      <div style="display:flex;gap:8px;flex-wrap:wrap">
        <input type="text" id="qrManualInput" placeholder="เช่น AW-024 หรือ AWT-PASS|AW-024|..." style="flex:1;min-width:200px" />
        <button type="button" class="btnsmall" id="qrLookupBtn">ค้นหา &amp; เช็กชื่อ</button>
        <button type="button" class="outline btnsmall" id="qrStartCamBtn">เปิดกล้องสแกน</button>
      </div>
      <div id="qrScanResult" class="small muted">พร้อมรับรหัสนักเรียนเพื่อเปิดหน้าเช็กชื่อทันที</div>
    </div>`;
  document.body.appendChild(wrap);

  const stopCam = () => {
    if (rafId) cancelAnimationFrame(rafId);
    if (stream) stream.getTracks().forEach((t) => t.stop());
    stream = null;
  };
  const close = () => { stopCam(); wrap.remove(); };

  const resolveCode = (raw) => {
    const clean = String(raw || '').trim();
    const code = clean.startsWith('AWT-PASS|') ? clean.split('|')[1] : clean;
    const found = list('students').find((s) => s.student_code.toLowerCase() === code.toLowerCase() || s.full_name.toLowerCase().includes(code.toLowerCase()));
    const resEl = document.getElementById('qrScanResult');
    if (!found) {
      if (resEl) resEl.innerHTML = `<span style="color:#b92b43">ไม่พบรหัสนักเรียน "${safe(code)}"</span>`;
      return;
    }
    stopCam();
    const sessions = classesFor(found.id).filter((s) => s.status === 'scheduled');
    if (sessions.length) {
      close();
      state.section = 'detail';
      state.selectedId = sessions[0].id;
      toast(`พบ ${found.full_name} (${found.student_code}) — เปิดคลาส ${sessions[0].topic} แล้ว`);
      render();
    } else {
      close();
      state.section = 'students';
      state.search = found.full_name;
      toast(`พบ ${found.full_name} (${found.student_code})`);
      render();
    }
  };

  document.getElementById('closeScanBtn').onclick = close;
  wrap.onclick = (e) => { if (e.target === wrap) close(); };
  document.getElementById('qrLookupBtn').onclick = () => resolveCode(document.getElementById('qrManualInput').value);
  document.getElementById('qrStartCamBtn').onclick = async () => {
    const resEl = document.getElementById('qrScanResult');
    if (!navigator.mediaDevices?.getUserMedia) {
      if (resEl) resEl.textContent = 'เบราว์เซอร์นี้ไม่รองรับการเปิดกล้อง กรุณาพิมพ์รหัสนักเรียนแทน';
      return;
    }
    try {
      stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'environment' } });
      const holder = document.getElementById('qrCamHolder');
      const vid = document.getElementById('qrVideo');
      holder.style.display = 'block';
      vid.srcObject = stream;
      if ('BarcodeDetector' in window) {
        const detector = new window.BarcodeDetector({ formats: ['qr_code'] });
        const tick = async () => {
          if (!stream) return;
          try {
            const codes = await detector.detect(vid);
            if (codes.length && codes[0].rawValue) { resolveCode(codes[0].rawValue); return; }
          } catch {}
          rafId = requestAnimationFrame(tick);
        };
        rafId = requestAnimationFrame(tick);
        if (resEl) resEl.textContent = 'กำลังสแกน QR Code จากบัตรนักเรียน…';
      } else if (resEl) {
        resEl.textContent = 'เปิดกล้องแล้ว (เบราว์เซอร์นี้ไม่รองรับ Auto-decode กรุณาพิมพ์รหัส AW-XXX จากบัตร)';
      }
    } catch (err) {
      if (resEl) resEl.textContent = 'ไม่สามารถเข้าถึงกล้องได้: ' + (err.message || '');
    }
  };
}

function openParentReportModal() {
  if (!state.org) return;
  const enrolled = list('students').filter((s) => registrations(s.id).length > 0);
  if (!enrolled.length) { toast('ยังไม่มีนักเรียนที่ลงทะเบียนคอร์สเรียน', true); return; }
  document.getElementById('parentRepOverlay')?.remove();
  const monthLabel = new Intl.DateTimeFormat('th-TH', { month: 'long', year: 'numeric' }).format(new Date());

  const wrap = document.createElement('div');
  wrap.id = 'parentRepOverlay';
  wrap.className = 'cmd-backdrop';
  wrap.innerHTML = `
    <div class="cmd-box" style="padding:20px;display:grid;gap:12px" role="dialog" aria-label="ส่งรายงานผลการเรียนผู้ปกครอง">
      <div style="display:flex;justify-content:space-between;align-items:center">
        <h3 style="margin:0">✦ ส่งการ์ดรายงานผู้ปกครองรายเดือน</h3>
        <button type="button" class="subtle btnsmall" id="closePrBtn">ปิด</button>
      </div>
      <div class="formfield"><label>เลือกนักเรียน (เฉพาะผู้ลงคอร์ส)</label>
        <select id="prStudent">${enrolled.map((s) => `<option value="${safe(s.id)}">${safe(s.full_name)} (${safe(s.student_code)})</option>`).join('')}</select>
      </div>
      <div class="formfield"><label>ประจำเดือน</label><input id="prMonth" value="${safe(monthLabel)}" /></div>
      <div class="formfield"><label>ความเห็นและคำแนะนำจากครูผู้สอน</label><textarea id="prComment" placeholder="เช่น น้องตั้งใจเรียนดีมาก ทำโจทย์บทพันธุศาสตร์คล่องขึ้นชัดเจน"></textarea></div>
      <div style="display:flex;gap:8px;flex-wrap:wrap">
        <button type="button" class="line-cta" style="flex:1" id="sendPrLineBtn">ส่งการ์ดเข้า LINE OA</button>
        <button type="button" class="outline" id="dlPrPngBtn">ดาวน์โหลดภาพ PNG</button>
      </div>
    </div>`;
  document.body.appendChild(wrap);

  const getMetrics = (sid) => {
    const st = student(sid);
    const ens = registrations(sid);
    const remainHours = round(ens.reduce((a, e) => a + remains(e), 0));
    const purchased = round(ens.reduce((a, e) => a + Number(e.purchased_hours || 0), 0));
    const usedHours = round(Math.max(0, purchased - remainHours));
    const atts = list('attendance').filter((a) => a.student_id === sid);
    const present = atts.filter((a) => a.status === 'present').length;
    const attendRate = atts.length ? Math.round((present / atts.length) * 100) : 100;
    return { st, ens, remainHours, usedHours, attendRate };
  };

  document.getElementById('closePrBtn').onclick = () => wrap.remove();
  wrap.onclick = (e) => { if (e.target === wrap) wrap.remove(); };
  document.getElementById('dlPrPngBtn').onclick = () => {
    const sid = document.getElementById('prStudent').value;
    const m = getMetrics(sid);
    if (window.AWT_TOOLS?.downloadParentReportPng) {
      window.AWT_TOOLS.downloadParentReportPng({
        studentName: m.st?.full_name,
        studentCode: m.st?.student_code,
        monthLabel: document.getElementById('prMonth').value.trim(),
        attendRate: m.attendRate,
        usedHours: m.usedHours,
        remainHours: m.remainHours,
        courses: m.ens.map((e) => ({ name: course(e.course_id)?.name || 'คอร์ส', remain: remains(e), purchased: e.purchased_hours })),
        comment: document.getElementById('prComment').value.trim()
      });
      toast('ดาวน์โหลดภาพรายงานผู้ปกครอง (PNG) แล้ว');
    }
  };
  document.getElementById('sendPrLineBtn').onclick = async (e) => {
    const b = e.currentTarget;
    b.disabled = true;
    const sid = document.getElementById('prStudent').value;
    const m = getMetrics(sid);
    try {
      await lineAdminRequest({
        action: 'parent-report-notify',
        studentId: sid,
        monthLabel: document.getElementById('prMonth').value.trim(),
        attendRate: m.attendRate,
        usedHours: m.usedHours,
        remainHours: m.remainHours,
        comment: document.getElementById('prComment').value.trim()
      });
      toast('ส่งการ์ดรายงานผู้ปกครองเข้า LINE เรียบร้อย ✦');
      wrap.remove();
    } catch (err) {
      toast(err.message || 'ส่งการ์ดไม่สำเร็จ', true);
      b.disabled = false;
    }
  };
}

document.addEventListener('click', (e) => {
  if (e.target?.closest('#openCmdBtn')) openCommandPalette();
  if (e.target?.closest('#openQrScanBtn') || e.target?.closest('#dashQrScanBtn')) openQrScannerModal();
});
document.addEventListener('keydown', (e) => {
  if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
    e.preventDefault();
    openCommandPalette();
  } else if (e.key === 'Escape') {
    document.getElementById('cmdPalette')?.remove();
    document.getElementById('qrScanOverlay')?.remove();
    document.getElementById('parentRepOverlay')?.remove();
  }
});

if (window.AWT_TOOLS?.registerPwa) window.AWT_TOOLS.registerPwa();
init();
})();
