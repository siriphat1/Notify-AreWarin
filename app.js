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
  openNavGroup: '',
  attMode: 'meet', // 'meet' | 'quick' | 'sessions'
  meetQueue: [],
  meetIndex: 0,
  meetSaving: false,
  meetSyncAllFiles: true,
  quickAtt: {
    date: '',
    checkIn: '18:00',
    checkOut: '19:30',
    topic: '',
    status: 'present',
    notifyLine: true,
    selectedIds: []
  },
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
  'session_participants',
  'student_registrations'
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
const HOURLY_SENTINEL = 9999;
const isHourlyCourse = (c) => Number(c?.default_hours || 0) >= 9000;
const isHourlyEnrollment = (en) => Number(en?.purchased_hours || 0) >= 9000 || isHourlyCourse(course(en?.course_id));
const encodeHourlyHours = (rate) => {
  const r = Number(rate);
  if (Number.isFinite(r) && r >= 0 && r <= 900000) return round(10000 + r);
  return HOURLY_SENTINEL;
};
const hourlyRateOf = (en) => {
  const ph = Number(en?.purchased_hours || 0);
  if (ph >= 10000) return round(ph - 10000);
  return Number(course(en?.course_id)?.price || 0);
};
const remains = (en) =>
  round(
    Number(en.purchased_hours) +
      list('hour_transactions')
        .filter((t) => t.enrollment_id === en.id)
        .reduce((a, b) => a + Number(b.delta_hours), 0)
  );
// For hourly enrollments, unpaid (rolled-over) hours accumulate until teacher confirms payment & settles (+delta_hours).
const unpaidHourlyHours = (en) => round(Math.max(0, Number(en?.purchased_hours || 0) - remains(en)));
const lifetimeStudiedHours = (en) => {
  const fromAtt = list('attendance')
    .filter((a) => a.enrollment_id === en.id && a.status === 'present')
    .reduce((s, a) => s + Number(a.hours || 0), 0);
  if (fromAtt > 0) return round(fromAtt);
  return unpaidHourlyHours(en);
};
const usedHours = (en) => unpaidHourlyHours(en);
const hourlyAccruedFee = (en) => round(unpaidHourlyHours(en) * hourlyRateOf(en));
const enrollmentHoursBadge = (en) => {
  if (!isHourlyEnrollment(en)) return `รายคอร์ส · เหลือ ${formatHours(remains(en))} ชม.`;
  const unpaid = unpaidHourlyHours(en);
  const rate = hourlyRateOf(en);
  const fee = hourlyAccruedFee(en);
  return unpaid > 0
    ? `รายชั่วโมง (฿${money(rate)}/ชม.) · ทบยอด ${formatHours(unpaid)} ชม.${fee > 0 ? ` = ฿${money(fee)}` : ''}`
    : `รายชั่วโมง (฿${money(rate)}/ชม.) · ชำระครบ ✓`;
};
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
    if (isHourlyEnrollment(e)) return;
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
  const pendingRegs = list('student_registrations').filter((x) => x.status === 'pending').length;
  const linkedCount = state.lineAccounts.filter((a) => a.notifications_enabled !== false).length;

  const hubs = [
    { id: 'dashboard', ico: 'dashboard', label: 'ภาพรวม', badge: 0, tabs: [['dashboard', 'ภาพรวม', 0]] },
    { id: 'attendance', ico: 'attendance', label: 'ลงเวลา / Google Meet', badge: 0, tabs: [['attendance', 'ลงเวลา / Google Meet', 0]] },
    {
      id: 'students',
      ico: 'students',
      label: 'นักเรียน',
      badge: pendingRegs,
      tabs: [
        ['students', '👩‍🎓 รายชื่อนักเรียน', 0],
        ['registrations', '⏳ อนุมัตินักเรียนใหม่', pendingRegs],
        ['groups', '👥 กลุ่มเรียน', 0]
      ]
    },
    {
      id: 'sessions',
      ico: 'sessions',
      label: 'ตารางสอน',
      badge: pendingLeaves,
      tabs: [
        ['sessions', '📅 ตารางสอนทั้งหมด', 0],
        ['leaves', '📝 คำร้องแจ้งลา', pendingLeaves]
      ]
    },
    {
      id: 'courses',
      ico: 'courses',
      label: 'คอร์ส & ลงทะเบียน',
      badge: 0,
      tabs: [
        ['courses', '📚 คอร์ส & ลงทะเบียน', 0],
        ['videoStudio', '🎬 คอร์สคลิป HD', 0],
        ['examSheets', '📝 คลังข้อสอบ Sheet', 0]
      ]
    },
    {
      id: 'invoices',
      ico: 'invoices',
      label: 'การเงิน & ต่อคอร์ส',
      badge: pendingRenewals,
      tabs: [
        ['invoices', '💳 ค่าเรียน & ใบแจ้งหนี้', 0],
        ['renewals', '🔄 คำขอต่อ / ยุติคอร์ส', pendingRenewals]
      ]
    },
    {
      id: 'cardStudio',
      ico: 'cardStudio',
      label: 'LINE & แจ้งเตือน',
      badge: alertList.length,
      tabs: [
        ['cardStudio', '💌 ส่งการ์ด LINE Flex', 0],
        ['announcements', '📢 ประกาศหน้าแอป', 0],
        ['notifications', '🔔 ศูนย์แจ้งเตือน', alertList.length]
      ]
    },
    {
      id: 'settings',
      ico: 'settings',
      label: 'ตั้งค่า & AI',
      badge: 0,
      tabs: [
        ['settings', '⚙️ ตั้งค่าระบบ / LINE OA', 0],
        ['memberAdmin', '👑 สมาชิก VIP & Serine AI', 0]
      ]
    }
  ];

  const activeSection = state.section === 'detail' ? 'sessions' : state.section;
  const activeHub = hubs.find((h) => h.tabs.some(([tid]) => tid === activeSection)) || hubs[0];
  const subTabsHtml =
    activeHub.tabs.length > 1
      ? `<div class="page-subtabs" role="tablist" aria-label="แท็บย่อยในหมวด${safe(activeHub.label)}">${activeHub.tabs
          .map(
            ([tid, tlbl, tbadge]) =>
              `<button type="button" class="page-subtab ${activeSection === tid ? 'active' : ''}" data-nav="${tid}">${tlbl}${
                tbadge > 0 ? ` <span class="nav-badge ${tid === 'notifications' ? 'warn' : ''}" style="margin-left:4px">${tbadge}</span>` : ''
              }</button>`
          )
          .join('')}</div>`
      : '';

  return `
  <div class="shell">
    <aside class="sidebar">
      <div class="logo">
        <span class="logo-mark"><img src="./assets/arewarin-logo.png" alt="AreWarin" class="brand-logo-img" /></span>
        <div>
          AreWarin Tutor
          <span class="logo-sub">Tutor OS · Pearl Sky</span>
        </div>
      </div>
      <nav class="navlist" aria-label="เมนูหลัก">
        ${hubs
          .map((h) => {
            const isAct = activeHub.id === h.id;
            return `
            <button class="navbtn ${isAct ? 'active' : ''}" data-nav="${h.id}">
              ${icon(h.ico)}
              <span>${h.label}</span>
              ${h.badge > 0 ? `<span class="nav-badge ${h.id === 'cardStudio' ? 'warn' : ''}">${h.badge}</span>` : ''}
            </button>`;
          })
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
          <button type="button" class="subtle btnicon" data-nav="notifications" title="ศูนย์แจ้งเตือน" aria-label="ศูนย์แจ้งเตือน">
            ${icon('notifications')}
            ${alertList.length ? `<span class="bell-dot">${alertList.length > 9 ? '9+' : alertList.length}</span>` : ''}
          </button>
          <a class="link small" href="./index.html" target="_blank" rel="noopener noreferrer">
            แอปนักเรียน ${icon('external', 'ico ico-sm')}
          </a>
          <button class="outline btnsmall" data-action="logout">${icon('logout', 'ico ico-sm')} ออก</button>
        </div>
      </header>
      <main class="content">
        ${subTabsHtml}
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
          <span class="muted xs">สำหรับนักเรียน:</span>
          <div class="actions" style="gap:12px">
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
      <div class="logo"><span class="logo-mark"><img src="./assets/arewarin-logo.png" alt="AreWarin" class="brand-logo-img" /></span> AreWarin Tutor OS</div>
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
  root.innerHTML = '<div class="loading"><div class="loading-card"><div class="loading-orb"><div class="loading-mark">A<span class="loading-spark">✦</span></div></div><div class="loading-title">AreWarin Tutor</div><div class="loading-text">ระบบจัดการสำหรับผู้สอน</div><div class="spin"></div><div class="loading-step">กำลังเชื่อมต่อข้อมูลสถาบันจาก Supabase…</div></div></div>';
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

const optionalTables = new Set(['course_requests', 'class_groups', 'group_members', 'session_participants', 'student_registrations']);

async function refresh(targetTables = null) {
  const listToFetch = Array.isArray(targetTables) && targetTables.length ? targetTables : tables;
  const results = await Promise.all(
    listToFetch.map((t) => state.db.from(t).select('*').eq('organization_id', orgId()).limit(1000))
  );
  const failed = results.find((r, i) => r.error && !optionalTables.has(listToFetch[i]));
  if (failed) throw failed.error;
  listToFetch.forEach((t, i) => (state.items[t] = results[i].error ? [] : (results[i].data || [])));
  render();
  // Refresh LINE status/jobs in background without blocking the UI
  fetchLineMeta().then(() => {
    if (!state.modal) render();
  }).catch(() => {});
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
  if (isHourlyEnrollment(en)) {
    const unpaid = unpaidHourlyHours(en);
    const totalStudied = lifetimeStudiedHours(en);
    const rate = hourlyRateOf(en);
    const fee = round(unpaid * rate);
    return `<div style="display:flex;flex-direction:column;gap:3px">${
      unpaid > 0 ? pill(`⏳ ทบยอดรอชำระ ${formatHours(unpaid)} ชม.`, 'warn') : pill('✓ ชำระครบแล้ว (ยอดทบ 0)', 'ok')
    }<small class="muted">${rate > 0 ? `฿${money(rate)}/ชม.` : 'รายชั่วโมง'}${unpaid > 0 && fee > 0 ? ` · ค้าง <b>฿${money(fee)}</b>` : ''} · เรียนรวม ${formatHours(totalStudied)} ชม.</small></div>`;
  }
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

  const pendingRegs = list('student_registrations').filter((x) => x.status === 'pending').length;

  return `
  <section class="mgr-v4-hero">
    <div class="mgr-v4-hero-top">
      <div>
        <span class="mgr-v4-badge">✦ AREWARIN MANAGER OS 4.0 · LIVE COMMAND</span>
        <h1 style="margin:10px 0 5px;color:#ffffff">${greetingTh()}, ${safe(state.org.name)}</h1>
        <p style="margin:0;color:rgba(232,243,255,0.88);font-size:13.5px;max-width:520px">
          จัดการนักเรียน ตารางสอน ลงเวลาเรียน ค่าเรียน และส่งการ์ดแจ้งเตือน LINE Flex Card ในที่เดียว
        </p>
      </div>
      <div class="actions">
        <button type="button" class="mgr-v4-dock-btn gold" data-goto-att="meet">⏱ ลงเวลาเรียน / Google Meet</button>
        ${btn('newStudent', `${icon('plus', 'ico ico-sm')} เพิ่มนักเรียน`, '', 'mgr-v4-dock-btn')}
      </div>
    </div>
    <div class="mgr-v4-quickdock">
      <button type="button" class="mgr-v4-dock-btn" data-goto-att="quick">⚡ ลงเวลาด่วน</button>
      ${btn('newSession', `${icon('plus', 'ico ico-sm')} สร้างคลาสใหม่`, '', 'mgr-v4-dock-btn')}
      ${pendingRegs > 0 ? `<button type="button" class="mgr-v4-dock-btn gold" data-nav="registrations">⏳ รออนุมัติ ${pendingRegs} คน</button>` : '<button type="button" class="mgr-v4-dock-btn" data-nav="courses">📚 คอร์ส &amp; ข้อสอบ</button>'}
      ${btn('gotoCardStudio', `${icon('cardStudio', 'ico ico-sm')} ส่งการ์ด LINE`, '', 'mgr-v4-dock-btn')}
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

function registrationsPage() {
  const allRegs = list('student_registrations')
    .slice()
    .sort((a, b) => new Date(b.created_at) - new Date(a.created_at));
  const pending = allRegs.filter((r) => r.status === 'pending');
  const reviewed = allRegs.filter((r) => r.status !== 'pending');

  const pendingCards = pending.length
    ? `<div class="reg-admin-grid">${pending
        .map((r) => {
          const fullName = `${r.first_name || ''} ${r.last_name || ''}`.trim();
          const driveLink = r.photo_drive_id ? `https://drive.google.com/file/d/${r.photo_drive_id}/view` : '';
          return `
          <div class="card reg-admin-card">
            <div class="flex" style="align-items:flex-start;gap:14px">
              ${r.photo_url
                ? `<a href="${safe(driveLink || r.photo_url)}" target="_blank" rel="noopener" title="เปิดรูปใน Google Drive"><img class="reg-admin-photo" src="${safe(r.photo_url)}" alt="${safe(fullName)}" /></a>`
                : `<div class="reg-admin-photo">${safe((r.nickname || r.first_name || 'A').slice(0, 2))}</div>`}
              <div style="flex:1;min-width:0">
                <div style="display:flex;justify-content:space-between;gap:8px;align-items:center;flex-wrap:wrap">
                  <strong style="font-size:15.5px">${safe(fullName)} ${r.nickname ? `(น้อง${safe(r.nickname)})` : ''}</strong>
                  ${pill('รอครูอนุมัติ', 'warn')}
                </div>
                <div class="muted small" style="margin-top:4px">ชั้น ${safe(r.grade_level || '–')} · ${safe(r.school || '–')}</div>
                ${r.preferred_note ? `<div class="small" style="margin-top:6px;padding:7px 10px;border-radius:10px;background:#f5f9ff;border:1px solid #d9e8ff">📝 ${safe(r.preferred_note)}</div>` : ''}
                <div class="muted xs" style="margin-top:6px">ส่งเมื่อ ${fmtDateTime(r.created_at)} · ช่องทาง ${r.line_user_id ? 'LINE OA' : 'Email'}${driveLink ? ` · <a href="${safe(driveLink)}" target="_blank" rel="noopener">เปิดรูปใน Google Drive ↗</a>` : ''}</div>
              </div>
            </div>
            <div class="actions" style="margin-top:12px;justify-content:flex-end">
              ${btn('approveRegModal', '✓ อนุมัติ & เพิ่มคอร์ส / วันเรียน', r.id, 'line-cta btnsmall')}
              ${btn('rejectRegAction', 'ปฏิเสธ', r.id, 'outline btnsmall')}
              ${btn('deleteRegistration', '🗑 ลบ', r.id, 'danger btnsmall')}
            </div>
          </div>`;
        })
        .join('')}</div>`
    : empty('ยังไม่มีคำขอลงทะเบียนใหม่ที่รอตรวจ ✦');

  const historyRows = reviewed.map((r) =>
    tr([
      `<div class="flex">${r.photo_url ? `<img class="avatar-img" src="${safe(r.photo_url)}" alt="" />` : `<span class="avatar">${safe((r.nickname || r.first_name || 'A').slice(0, 2))}</span>`}<div><b>${safe(`${r.first_name || ''} ${r.last_name || ''}`.trim())}</b><div class="muted xs">${r.nickname ? `น้อง${safe(r.nickname)} · ` : ''}${safe(r.grade_level || '')} ${safe(r.school || '')}</div></div></div>`,
      r.photo_drive_id ? `<a href="https://drive.google.com/file/d/${safe(r.photo_drive_id)}/view" target="_blank" rel="noopener">ดูรูป Drive ↗</a>` : '–',
      fmtDateTime(r.created_at),
      r.status === 'approved' ? pill('อนุมัติแล้ว') : pill('ปฏิเสธ', 'grey'),
      buttons([`<span class="muted xs">${safe(r.reject_reason || (r.reviewed_at ? fmtDateTime(r.reviewed_at) : '–'))}</span>`, btn('deleteRegistration', '🗑 ลบ', r.id, 'danger btnsmall')])
    ])
  );

  return `
  ${heading(
    `คำขอลงทะเบียนนักเรียนใหม่ (${pending.length} รอตรวจ)`,
    'ตรวจสอบข้อมูล รูปถ่ายใน Google Drive แล้วกดอนุมัติพร้อมเพิ่มคอร์ส/วันเรียน และส่งการ์ด LINE แจ้งเด็กอัตโนมัติ',
    `<a class="button outline btnsmall" href="https://drive.google.com/drive/folders/1a9pci7fRI0ysHnvbhyx7_bHyGwt_pGR6" target="_blank" rel="noopener">📁 เปิดโฟลเดอร์รูป Google Drive ↗</a>`
  )}
  ${pendingCards}
  <h2 style="margin:26px 0 12px">ประวัติคำขอที่ดำเนินการแล้ว (${reviewed.length})</h2>
  ${table(['นักเรียน', 'รูป Google Drive', 'วันที่สมัคร', 'สถานะ', 'หมายเหตุ / เวลาตรวจ'], historyRows)}`;
}

function studentsPage() {
  const q = state.search.trim().toLowerCase();
  const filtered = list('students').filter(
    (s) =>
      !q ||
      s.full_name.toLowerCase().includes(q) ||
      s.student_code.toLowerCase().includes(q) ||
      String(s.nickname || '').toLowerCase().includes(q) ||
      String(s.school || '').toLowerCase().includes(q)
  );
  const rows = filtered.map((s) => {
    const acc = lineAccount(s.id);
    const regs = registrations(s.id);
    const enrolled = regs.length > 0;
    const subMeta = [s.student_code, s.nickname ? `น้อง${s.nickname}` : '', s.grade_level, s.school].filter(Boolean).join(' · ');
    return tr([
      `<div class="flex">${s.photo_url ? `<img class="avatar-img" src="${safe(s.photo_url)}" alt="" />` : `<span class="avatar">${safe(initials(s.full_name))}</span>`}<div><b>${safe(s.full_name)}</b><div class="muted xs">${safe(subMeta)}</div></div></div>`,
      acc
        ? acc.notifications_enabled === false
          ? pill('ปิดแจ้งเตือน', 'grey')
          : pill('🟢 ผูก LINE แล้ว', 'line')
        : `${pill('⚪ ยังไม่ผูก LINE', 'info')}${!enrolled ? ` <div style="margin-top:4px">${pill('ยังไม่ลงคอร์ส', 'warn')}</div>` : ''}`,
      enrolled ? `${regs.length} คอร์ส` : '<span class="muted">0 คอร์ส</span>',
      regs
        .map((e) => {
          const cName = safe(course(e.course_id)?.name || 'คอร์ส');
          if (isHourlyEnrollment(e)) {
            const unpaid = unpaidHourlyHours(e);
            const fee = hourlyAccruedFee(e);
            return `<div class="stu-course-chip ${unpaid > 0 ? 'is-unpaid' : ''}">
              ${pill('⏱ รายชม.', 'info')}
              <span><b>${cName}</b> · ${unpaid > 0 ? `<b style="color:var(--warn-ink)">ทบยอด ${formatHours(unpaid)} ชม.${fee > 0 ? ` (฿${money(fee)})` : ''}</b>` : '<span style="color:var(--ok-ink);font-weight:700">ชำระครบ ✓</span>'}</span>
              ${btn('editEnrollment', '✎', e.id, 'outline stu-course-edit-btn')}
              ${unpaid > 0 ? btn('billHourlyEnrollment', '📲 QR', e.id, 'subtle stu-course-edit-btn') : ''}
              ${unpaid > 0 ? btn('settleHourlyModal', '✓ ตัดยอด', e.id, 'line-cta stu-course-edit-btn') : ''}
              ${btn('deleteEnrollment', '🗑', e.id, 'danger stu-course-edit-btn')}
            </div>`;
          }
          const rem = remains(e);
          return `<div class="stu-course-chip">
            ${pill('📦 รายคอร์ส', 'ok')}
            <span><b>${cName}</b> · เหลือ <b style="color:${rem <= 4 ? 'var(--warn-ink)' : 'inherit'}">${formatHours(rem)} ชม.</b></span>
            ${btn('editEnrollment', '✎', e.id, 'outline stu-course-edit-btn')}
            ${btn('deleteEnrollment', '🗑', e.id, 'danger stu-course-edit-btn')}
          </div>`;
        })
        .join('') || '–',
      buttons([
        btn('editStudentModal', '✎ แก้ไข', s.id, 'outline btnsmall'),
        ...(!acc ? [btn('copyStudentPortalInvite', '📋 ลิงก์ชวนเข้า LINE', s.id, 'subtle btnsmall')] : []),
        ...(enrolled
          ? [
              btn('newEnrollmentFor', '＋ ลงคอร์ส', s.id),
              btn('generateInvite', 'รหัสเชิญ LINE', s.id, 'outline btnsmall'),
              ...(acc ? [btn('openCardForStudent', `${icon('send', 'ico ico-sm')} ส่งการ์ด`, s.id, 'line-cta btnsmall')] : [])
            ]
          : [btn('newEnrollmentFor', '＋ ลงคอร์ส', s.id, '')]),
        ...(acc ? [btn('unlinkStudentLine', '✂ ยกเลิก LINE', s.id, 'outline btnsmall')] : []),
        btn('deleteStudent', '🗑 ลบนักเรียน', s.id, 'danger btnsmall')
      ])
    ]);
  });

  return `
  ${heading('นักเรียน', 'จัดการรายชื่อ ตรวจสอบสิทธิ์การลงคอร์ส และออกรหัสเชิญ LINE เฉพาะนักเรียนที่ลงเรียนแล้ว', btn('newStudent', `${icon('plus', 'ico ico-sm')} เพิ่มนักเรียน`, '', ''))}
  <div class="toolbar">${searchBar('ค้นหาชื่อ หรือ รหัสนักเรียน…')}<span class="muted small">แสดง ${filtered.length} จาก ${list('students').length} คน</span></div>
  ${table(['นักเรียน', 'สถานะ LINE', 'คอร์ส', 'ชั่วโมงคงเหลือ', 'ดำเนินการ'], rows)}
  ${notice('สิทธิ์ระบบแจ้งเตือน LINE (เฉพาะนักเรียนที่ลงเรียน)', 'ต้องลงทะเบียนคอร์สเรียนให้นักเรียนอย่างน้อย 1 คอร์สก่อน จึงจะสร้างรหัสเชิญผูก LINE และรับการ์ดแจ้งเตือนค่าเรียน/ตารางเรียนได้')}`;
}

function coursesPage() {
  const allCourses = list('courses');
  const allEnrollments = list('enrollments');
  const hourlyEns = allEnrollments.filter((e) => isHourlyEnrollment(e));
  const pkgEns = allEnrollments.filter((e) => !isHourlyEnrollment(e));
  const totalUnpaidHrs = round(hourlyEns.reduce((s, e) => s + unpaidHourlyHours(e), 0));
  const totalUnpaidFee = round(hourlyEns.reduce((s, e) => s + hourlyAccruedFee(e), 0));
  const ef = state.enrollFilter || 'all';
  const filteredEns =
    ef === 'hourly' ? hourlyEns : ef === 'package' ? pkgEns : allEnrollments;

  const courseRows = allCourses.map((c) => {
    const hourly = isHourlyCourse(c);
    const cnt = allEnrollments.filter((e) => e.course_id === c.id).length;
    return tr([
      `<b>${safe(c.name)}</b>`,
      hourly ? pill('⏱ รายชั่วโมง (ทบยอด)', 'info') : pill('📦 รายคอร์ส (เหมาชม.)', 'ok'),
      hourly ? '<span class="muted">ไม่จำกัด · ทบยอดจนกว่าจะชำระ</span>' : `${formatHours(c.default_hours)} ชม.`,
      hourly ? `<b>฿${money(c.price)}</b> <span class="muted xs">/ ชม.</span>` : `<b>฿${money(c.price)}</b> <span class="muted xs">/ คอร์ส</span>`,
      `${cnt} คน`,
      buttons([
        btn('editCourse', '✎ แก้ไข', c.id, 'outline btnsmall'),
        btn('newEnrollmentForCourse', '＋ เพิ่มนักเรียน', c.id, 'subtle btnsmall'),
        btn('deleteCourse', '🗑 ลบ', c.id, 'danger btnsmall')
      ])
    ]);
  });

  const enrollRows = filteredEns.map((e) => {
    const hourly = isHourlyEnrollment(e);
    const rem = remains(e);
    const unpaid = unpaidHourlyHours(e);
    const totalStudied = lifetimeStudiedHours(e);
    const fee = hourlyAccruedFee(e);
    return tr([
      `<b>${safe(student(e.student_id)?.full_name || '–')}</b><div class="muted xs">${safe(student(e.student_id)?.student_code || '')}</div>`,
      safe(course(e.course_id)?.name || '–'),
      hourly
        ? `${pill('⏱ รายชั่วโมง', 'info')}<div class="muted xs" style="margin-top:3px">฿${money(hourlyRateOf(e))}/ชม.${Number(e.purchased_hours || 0) >= 10000 ? ' (เรตเฉพาะบุคคล)' : ''}</div>`
        : `${pill('📦 รายคอร์ส', 'ok')}<div class="muted xs" style="margin-top:3px">ซื้อ ${formatHours(e.purchased_hours)} ชม.</div>`,
      hourly
        ? unpaid > 0
          ? `<b style="color:var(--warn-ink)">ทบยอดค้าง ${formatHours(unpaid)} ชม.</b>${fee > 0 ? `<div class="xs" style="color:var(--brand);font-weight:800">รอชำระ ≈ ฿${money(fee)}</div>` : ''}<div class="muted xs">เรียนสะสมทั้งหมด ${formatHours(totalStudied)} ชม.</div>`
          : `<b style="color:var(--ok-ink)">ชำระครบแล้ว ✓</b><div class="muted xs">เรียนสะสมทั้งหมด ${formatHours(totalStudied)} ชม.</div>`
        : `<b style="color:${rem <= 4 ? 'var(--warn-ink)' : 'inherit'}">เหลือ ${formatHours(rem)} ชม.</b> ${rem <= 4 ? pill('ใกล้หมด', 'warn') : ''}`,
      progress(e),
      buttons([
        ...(hourly && unpaid > 0
          ? [
              btn('settleHourlyModal', '✓ รับชำระ & ตัดยอด', e.id, 'line-cta btnsmall'),
              btn('billHourlyEnrollment', '📲 บิล + QR', e.id, 'subtle btnsmall')
            ]
          : !hourly && rem <= 4
          ? [btn('notifyLowHours', `${icon('send', 'ico ico-sm')} การ์ดเตือน`, e.id)]
          : []),
        btn('editEnrollment', '✎ แก้ไข', e.id, 'outline btnsmall'),
        btn('deleteEnrollment', '🗑 ลบ', e.id, 'danger btnsmall')
      ])
    ]);
  });

  return `
  ${heading(
    '📚 คอร์สเรียน & ลงทะเบียนนักเรียน (รวมในที่เดียว)',
    'สร้างคอร์สพร้อมเลือกนักเรียนได้ในครั้งเดียว รองรับทั้ง "⏱ รายชั่วโมง (ทบยอดจนกว่าจะชำระและครูยืนยันตัดยอด)" และ "📦 รายคอร์ส (เหมาชั่วโมง)"',
    buttons([
      btn('newEnrollment', '＋ ลงคอร์สให้นักเรียน', '', 'outline btnsmall'),
      btn('newCourse', `${icon('plus', 'ico ico-sm')} สร้างคอร์ส & ลงทะเบียน`, '', '')
    ])
  )}

  <section class="mgr-v4-kpi-grid" style="margin-bottom:18px">
    <div class="mgr-v4-kpi gem-sky">
      <div class="mgr-v4-kpi-top"><span class="mgr-v4-kpi-ico">📚</span><span class="pill ok">${allCourses.length} คอร์ส</span></div>
      <div class="mgr-v4-kpi-val">${allEnrollments.length}</div>
      <div class="mgr-v4-kpi-lbl">รายการลงเรียนทั้งหมด (รายชม. ${hourlyEns.length} · รายคอร์ส ${pkgEns.length})</div>
    </div>
    <div class="mgr-v4-kpi gem-gold">
      <div class="mgr-v4-kpi-top"><span class="mgr-v4-kpi-ico">⏱</span><span class="pill warn">ยอดทบรายชม.</span></div>
      <div class="mgr-v4-kpi-val">฿${money(totalUnpaidFee)}</div>
      <div class="mgr-v4-kpi-lbl">ชั่วโมงทบค้างชำระรวม ${formatHours(totalUnpaidHrs)} ชม. (รอครูยืนยันตัดยอด)</div>
    </div>
  </section>

  <h2 style="margin:0 0 10px">1. รายการคอร์สเรียน (${allCourses.length} คอร์ส)</h2>
  ${table(['ชื่อคอร์ส', 'รูปแบบการคิดเงิน', 'ชั่วโมงมาตรฐาน', 'อัตรา / ราคา', 'ผู้เรียน', 'จัดการ'], courseRows)}

  <div class="flex between wrap" style="margin:26px 0 10px;gap:10px">
    <h2 style="margin:0">2. นักเรียนที่ลงเรียน & ยอดทบรายชั่วโมง (${filteredEns.length} รายการ)</h2>
    <div class="filter-tabs">
      ${[
        ['all', `ทั้งหมด (${allEnrollments.length})`],
        ['hourly', `⏱ รายชั่วโมง (${hourlyEns.length})`],
        ['package', `📦 รายคอร์ส (${pkgEns.length})`]
      ]
        .map(([v, l]) => `<button type="button" class="filter-tab ${ef === v ? 'active' : ''}" data-enroll-filter="${v}">${l}</button>`)
        .join('')}
    </div>
  </div>
  ${table(['นักเรียน', 'คอร์ส', 'รูปแบบ', 'ยอดทบ / คงเหลือ', 'สถานะ', 'จัดการ'], enrollRows)}`;
}

function enrollmentsPage() {
  return coursesPage();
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
      buttons([btn('editGroup', 'แก้ไขกลุ่ม', g.id), btn('deleteGroup', '🗑 ลบ', g.id, 'danger btnsmall')])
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
        btn('editSession', '✎ แก้ไข', s.id, 'outline btnsmall'),
        ...(s.status === 'scheduled'
          ? [
              btn('remindClass', `${icon('send', 'ico ico-sm')} การ์ดเตือน`, s.id, 'line-cta btnsmall'),
              btn('openCancelClass', 'ยกเลิก', s.id, 'outline btnsmall')
            ]
          : []),
        btn('deleteSession', '🗑 ลบ', s.id, 'danger btnsmall')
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
        ${btn('editSession', '✎ แก้ไขคลาส', s.id, 'outline btnsmall')}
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
                <div class="muted xs">${enrollmentHoursBadge(x)} · ${acc ? 'ผูก LINE แล้ว' : 'ยังไม่ผูก LINE'}</div>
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
  const M = window.AWT_MEET;
  const mode = state.attMode || 'meet';
  const enrollments = list('enrollments').map((e) => ({
    ...e,
    _student: student(e.student_id),
    _course: course(e.course_id),
    _remain: remains(e)
  }));
  const hasSheet = !!(window.AWT_TOOLS?.getGoogleSheetExamUrl && window.AWT_TOOLS.getGoogleSheetExamUrl());

  const renderMeetPanel = () => {
    const queue = state.meetQueue || [];
    const curIdx = Math.min(state.meetIndex || 0, Math.max(0, queue.length - 1));
    const draft = queue[curIdx] || null;

    let reviewHtml = '';
    if (draft && M) {
      const checkedRows = draft.people.filter((p) => p.include && !p.isTutor);
      let totalDeductHrs = 0;
      const missingEn = checkedRows.filter((p) => !p.enrollmentId);
      const lowBal = [];

      const tutorRows = draft.people.filter((p) => p.isTutor);
      const showTutors = !!draft.showTutors;
      const rowsHtml = draft.people
        .map((p, rIdx) => {
          if (p.isTutor && !showTutors) return '';
          const clk = M.effectiveRowClock(draft, p);
          const enObj = enrollments.find((e) => e.id === p.enrollmentId);
          const isHr = enObj ? isHourlyEnrollment(enObj) : false;
          const newRem = enObj ? round(enObj._remain - clk.hours) : null;
          const isShort = p.include && enObj && !isHr && newRem < 0;
          if (p.include) totalDeductHrs += clk.hours;
          if (isShort) lowBal.push(enObj._student?.full_name || p.meetName);

          const matchBadge = p.isTutor
            ? pill('👨‍🏫 ผู้สอน (ข้าม)', 'grey')
            : p.enrollmentId
            ? pill(p.matchConfidence === 'verified' ? '✓ จดจำชื่อไว้แล้ว' : '✓ จับคู่พร้อมบันทึก', 'ok')
            : pill('👉 เลือกนักเรียนทางขวา', 'warn');

          return `
          <tr class="${p.isTutor ? 'is-tutor' : !p.enrollmentId ? 'is-warn' : isShort ? 'is-warn' : ''}">
            <td style="width:36px;text-align:center">
              <input type="checkbox" data-meet-row-inc="${rIdx}" ${p.include ? 'checked' : ''} aria-label="เลือกบันทึก ${safe(p.meetName)}" />
            </td>
            <td>
              <div style="font-weight:700;color:#102a58">${safe(p.meetName)}</div>
              <div class="muted xs">${safe(p.meetEmail || 'ไม่มีอีเมลในไฟล์')}</div>
              <div style="margin-top:4px">${matchBadge}${p.joins > 1 ? ` <span class="muted xs">(${p.joins} รอบ)</span>` : ''}</div>
            </td>
            <td>
              <div style="font-weight:700">${safe(clk.checkIn)}–${safe(clk.checkOut)} น.</div>
              <div class="muted xs">เข้าจริง ${p.joinTime && p.leaveTime ? `${safe(p.joinTime)}–${safe(p.leaveTime)} (${M.fmtMinutesTh(p.actualMinutes)})` : M.fmtMinutesTh(p.actualMinutes)}</div>
            </td>
            <td style="min-width:220px">
              <select data-meet-row-en="${rIdx}" style="min-height:40px;font-size:13px;border-color:${!p.enrollmentId && !p.isTutor ? '#d49a38' : ''}">
                <option value="">-- แตะเลือกนักเรียน &amp; คอร์ส --</option>
                ${enrollments
                  .map(
                    (e) =>
                      `<option value="${safe(e.id)}" ${p.enrollmentId === e.id ? 'selected' : ''}>${safe(e._student?.full_name || '–')} · ${safe(e._course?.name || 'คอร์ส')} (${enrollmentHoursBadge(e)})</option>`
                  )
                  .join('')}
              </select>
              ${
                p.enrollmentId && !p.isTutor
                  ? `<label class="xs muted" style="display:inline-flex;align-items:center;gap:5px;margin-top:5px;cursor:pointer"><input type="checkbox" style="width:14px;height:14px;min-height:14px" data-meet-row-rem="${rIdx}" ${p.rememberAlias ? 'checked' : ''} /> จำชื่อ Meet นี้ไว้ ครั้งหน้าจับคู่อัตโนมัติ ✓</label>${
                      enObj && !lineAccount(enObj.student_id)
                        ? `<div class="xs" style="color:#4a608a;margin-top:3px">⚪ น้องยังไม่ผูก LINE (บันทึกชั่วโมงไว้ก่อนได้ปกติ · จะเห็นทันทีเมื่อน้อง Login)</div>`
                        : ''
                    }`
                  : !p.isTutor
                  ? `<div class="xs" style="color:#9a6b16;margin-top:4px">เลือกชื่อด้านบนแล้วระบบจะติ๊กถูกให้อัตโนมัติครับ</div>`
                  : ''
              }
            </td>
            <td style="min-width:145px">
              <div style="display:flex;align-items:center;gap:6px">
                <input type="number" class="meet-min-input" min="5" max="480" step="5" data-meet-row-min="${rIdx}" value="${clk.minutes}" title="ปรับนาทีที่จะบันทึกได้เอง" />
                <span class="xs muted">นาที</span>
              </div>
              <div class="xs" style="margin-top:4px;font-weight:700;color:${isShort ? '#c0392b' : isHr ? '#0f766e' : '#1b50a8'}">
                ${
                  !enObj
                    ? `รอเลือกนักเรียน (${formatHours(clk.hours)} ชม.)`
                    : isHr
                    ? (() => {
                        const r = hourlyRateOf(enObj);
                        const sessFee = round(clk.hours * r);
                        const newTotFee = round((unpaidHourlyHours(enObj) + clk.hours) * r);
                        return `⏱ รายชม. +${formatHours(clk.hours)} ชม.${r > 0 ? ` · ฿${money(sessFee)} (รวมทบ ฿${money(newTotFee)})` : ''}`;
                      })()
                    : `📦 หัก ${formatHours(clk.hours)} ชม.${isShort ? ` · ⚠️ เหลือไม่พอ (${formatHours(enObj._remain)} ชม.)` : ` → เหลือ ${formatHours(newRem)} ชม.`}`
                }
              </div>
            </td>
          </tr>`;
        })
        .join('');

      const dateBadge =
        draft.dateSource === 'file'
          ? pill('อ่านวันที่จากในไฟล์', 'ok')
          : draft.dateSource === 'filename'
          ? pill('อ่านวันที่จากชื่อไฟล์', 'info')
          : pill('ใช้วันที่วันนี้ · แก้ได้', 'warn');

      const activeBasis = draft.basis || 'longest';
      const longestMin = draft.longestClock?.minutes ?? draft.classMinutes;
      const tutorMin = draft.tutorClock?.minutes ?? null;
      const studentMin = draft.studentMaxClock?.minutes ?? null;
      const unsavedReadyCount = queue.filter((q) => {
        if (q.saved) return false;
        const ch = (q.people || []).filter((p) => p.include && !p.isTutor);
        return ch.length > 0 && ch.every((p) => !!p.enrollmentId);
      }).length;

      // Aggregate total hours across ALL uploaded files so teacher can easily decide integer-hour rounding
      const queueTotals = queue.reduce(
        (acc, q) => {
          const qb = q.basis || 'longest';
          const rawM =
            qb === 'tutor' || qb === 'class'
              ? (q.tutorClock?.minutes ?? q.classMinutes ?? 0)
              : qb === 'student' || qb === 'individual'
              ? (q.studentMaxClock?.minutes ?? q.classMinutes ?? 0)
              : (q.longestClock?.minutes ?? q.classMinutes ?? 0);
          const stRows = (q.people || []).filter((p) => !p.isTutor);
          const checkedSt = stRows.filter((p) => p.include);
          const refRows = checkedSt.length ? checkedSt : stRows;
          const planM = refRows.length
            ? Math.max(...refRows.map((p) => M.effectiveRowClock(q, p).minutes || 0))
            : (q.classMinutes || 0);
          acc.rawMin += Number(rawM || 0);
          acc.planMin += Number(planM || 0);
          return acc;
        },
        { rawMin: 0, planMin: 0 }
      );
      const totRawHrs = round(queueTotals.rawMin / 60);
      const totPlanHrs = round(queueTotals.planMin / 60);
      const remMod = queueTotals.planMin % 60;
      const isWholeHour = queueTotals.planMin > 0 && remMod === 0;
      const floorHrs = Math.floor(queueTotals.planMin / 60);
      const ceilHrs = Math.ceil(queueTotals.planMin / 60);
      const totalBoxHtml = `
        <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:12px;padding:12px 16px;border-radius:16px;background:linear-gradient(135deg,#fffdf5,#f2f7ff);border:1.5px solid ${isWholeHour ? '#86d9b8' : '#e6c982'};margin-bottom:10px;box-shadow:0 6px 18px -12px rgba(15,35,75,.16)">
          <div style="display:flex;align-items:center;gap:16px;flex-wrap:wrap">
            <div>
              <div class="xs muted" style="font-weight:700">⏱ เวลารวมจริงทั้งหมด (${queue.length} ไฟล์)</div>
              <div style="font-size:17px;font-weight:800;color:#102a58">${M.fmtMinutesTh(queueTotals.rawMin)} <span class="small muted" style="font-weight:600">(${formatHours(totRawHrs)} ชม.)</span></div>
            </div>
            <div style="width:1px;height:32px;background:#dce6f7"></div>
            <div>
              <div class="xs muted" style="font-weight:700">${isWholeHour ? '✅ รวมที่จะบันทึก (เต็มชั่วโมงพอดี)' : '🧮 รวมที่จะบันทึกปัจจุบัน'}</div>
              <div style="font-size:17px;font-weight:800;color:${isWholeHour ? '#0f766e' : '#1b50a8'}">${formatHours(totPlanHrs)} ชม. <span class="small muted" style="font-weight:600">(${queueTotals.planMin} นาที)</span></div>
            </div>
          </div>
          <div style="display:flex;align-items:center;gap:6px;flex-wrap:wrap">
            ${
              isWholeHour
                ? pill(`✓ ลงตัว ${floorHrs} ชม. พอดี`, 'ok')
                : `
                  <span class="xs" style="color:#8a5a08;font-weight:700">ปรับรวมเป็นจำนวนเต็ม:</span>
                  ${
                    floorHrs >= 1
                      ? `<button type="button" class="outline btnsmall" data-meet-snap-total="${floorHrs * 60}">ปัดลง ${floorHrs} ชม. (-${remMod} น.)</button>`
                      : ''
                  }
                  <button type="button" class="subtle btnsmall" data-meet-snap-total="${ceilHrs * 60}">ปัดขึ้น ${ceilHrs} ชม. (+${60 - remMod} น.)</button>
                `
            }
          </div>
        </div>`;

      reviewHtml = `
      ${
        queue.length > 1
          ? `<div class="meet-file-tabs">${queue
              .map(
                (q, idx) =>
                  `<button type="button" class="meet-file-tab ${idx === curIdx ? 'active' : ''} ${q.saved ? 'done' : ''}" data-meet-tab="${idx}">${q.saved ? '✓ ' : '📄 '}${safe(q.filename)}</button>`
              )
              .join('')}</div>
            <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:8px;padding:10px 14px;border-radius:14px;background:linear-gradient(135deg,#eef5ff,#f7f3ff);border:1px solid #c9ddff;margin-bottom:10px">
              <label style="display:inline-flex;align-items:center;gap:8px;font-size:13px;font-weight:700;color:#12346b;cursor:pointer;margin:0">
                <input type="checkbox" id="meetSyncAllChk" ${state.meetSyncAllFiles ? 'checked' : ''} style="width:16px;height:16px;min-height:16px" />
                <span>⚡ โหมดหลายไฟล์ (${queue.length} ไฟล์): เลือกรายชื่อนักเรียน / ตั้งเวลาแล้วใช้กับ<b>ทุกไฟล์</b>อัตโนมัติ</span>
              </label>
              <button type="button" class="outline btnsmall" id="applyMeetMappingAllBtn" ${!checkedRows.length ? 'disabled' : ''}>👥 ใช้รายชื่อนี้กับทุกไฟล์ (${queue.length} ไฟล์)</button>
            </div>`
          : ''
      }
      ${totalBoxHtml}
      <div class="meet-review-card">
        <div class="flex between" style="flex-wrap:wrap;gap:8px">
          <div>
            <div style="font-weight:800;font-size:15px;color:#102a58">📄 ${safe(draft.filename)}</div>
            <div class="muted xs">นักเรียนในไฟล์ ${Math.max(0, draft.people.length - tutorRows.length)} คน · พร้อมบันทึก ${checkedRows.length} คน ${draft.saved ? '· บันทึกไฟล์นี้แล้ว ✓' : ''}</div>
          </div>
          <div class="actions">
            ${dateBadge}
            <button type="button" class="outline btnsmall" id="clearMeetQueueBtn">ล้างไฟล์</button>
          </div>
        </div>

        ${
          draft.duplicateInfo
            ? `<div class="notice"><strong>⚠️ ตรวจพบไฟล์ซ้ำ!</strong> ไฟล์นี้เคยนำเข้าเมื่อ ${fmtDateTime(draft.duplicateInfo.savedAt)} (บันทึกไป ${draft.duplicateInfo.savedCount} คน) — กรุณาตรวจสอบก่อนกดบันทึกซ้ำ</div>`
            : ''
        }

        <div style="font-size:12px;font-weight:800;color:#2d5ca8;margin-top:4px">① ข้อมูลคาบเรียน (แก้หัวข้อที่จะโชว์บนการ์ด LINE ได้)</div>
        <div class="meet-settings-grid">
          <div class="formfield" style="margin:0">
            <label>วันที่เรียนจริง *</label>
            <input type="date" data-meet-field="lessonDate" value="${safe(draft.lessonDate)}" />
          </div>
          <div class="formfield" style="margin:0">
            <label>หัวข้อคาบเรียน (แสดงบนการ์ด LINE)</label>
            <input type="text" data-meet-field="topic" value="${safe(draft.topic)}" placeholder="เช่น ชีวะ A-Level บทพันธุศาสตร์" />
          </div>
          <div class="formfield" style="margin:0">
            <label>ช่วงเวลาที่จะบันทึก (${M.fmtMinutesTh(draft.classMinutes)})</label>
            <div style="display:grid;grid-template-columns:1fr 1fr;gap:6px">
              <input type="time" data-meet-field="classStart" value="${safe(draft.classStart)}" />
              <input type="time" data-meet-field="classEnd" value="${safe(draft.classEnd)}" />
            </div>
          </div>
        </div>

        <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:8px;margin-top:4px">
          <div style="font-size:12px;font-weight:800;color:#2d5ca8">② เลือกนักเรียนที่จะบันทึก (แค่เลือกชื่อในช่องด้านล่าง ระบบติ๊กถูกให้อัตโนมัติ${queue.length > 1 && state.meetSyncAllFiles ? ' · ซิงก์ครบทุกไฟล์' : ''})</div>
          ${
            tutorRows.length
              ? `<button type="button" class="outline btnsmall" id="toggleMeetTutorsBtn">👑 ${showTutors ? 'ซ่อนแถวผู้สอน' : `ข้ามผู้สอนแล้ว ${tutorRows.length} คน (ดู/แสดง)`}</button>`
              : ''
          }
        </div>

        <div class="tablewrap">
          <table class="meet-row-table">
            <thead>
              <tr>
                <th style="width:36px">เลือก</th>
                <th>ชื่อใน Google Meet</th>
                <th>เวลาเข้า–ออกที่จะบันทึก</th>
                <th>จับคู่นักเรียน &amp; คอร์สในระบบ</th>
                <th>เวลาที่จะบันทึก</th>
              </tr>
            </thead>
            <tbody>${rowsHtml || '<tr><td colspan="5" class="muted" style="text-align:center;padding:18px">ไม่พบรายชื่อนักเรียนในไฟล์นี้ (กด "ดู/แสดง" เพื่อตรวจแถวผู้สอน)</td></tr>'}</tbody>
          </table>
        </div>

        <div class="meet-controls-row">
          <div class="meet-pill-group">
            <span class="xs muted" style="font-weight:700">③ ตั้งเวลา:</span>
            ${[
              ['exact', 'ตามจริง'],
              ['near-15', 'ใกล้ 15 น.'],
              ['fixed-60', '1 ชม.'],
              ['fixed-90', '1.5 ชม.'],
              ['fixed-120', '2 ชม.']
            ]
              .map(([k, lbl]) => `<button type="button" class="meet-pill-btn ${draft.rounding === k ? 'active' : ''}" data-meet-round="${k}">${lbl}</button>`)
              .join('')}
          </div>
          <div class="meet-pill-group">
            <span class="xs muted" style="font-weight:700">อิงเวลาจาก:</span>
            <button type="button" class="meet-pill-btn ${activeBasis === 'longest' ? 'active' : ''}" data-meet-basis="longest" title="เปรียบเทียบเวลาคนสอนกับเวลาเด็ก แล้วเลือกฝั่งที่นานที่สุดอัตโนมัติ">⭐ นานที่สุด (${M.fmtMinutesTh(longestMin)})</button>
            <button type="button" class="meet-pill-btn ${activeBasis === 'tutor' || activeBasis === 'class' ? 'active' : ''}" data-meet-basis="tutor" title="อิงเวลาเข้า–ออกของผู้สอน">👨‍🏫 คนสอน${tutorMin !== null ? ` (${M.fmtMinutesTh(tutorMin)})` : ''}</button>
            <button type="button" class="meet-pill-btn ${activeBasis === 'student' || activeBasis === 'individual' ? 'active' : ''}" data-meet-basis="student" title="อิงเวลาเข้า–ออกจริงของนักเรียนแต่ละคน">🎓 เด็ก${studentMin !== null ? ` (${M.fmtMinutesTh(studentMin)})` : ''}</button>
          </div>
        </div>

        <label class="checkrow" style="margin:0">
          <input type="checkbox" data-meet-field="notifyLine" ${draft.notifyLine ? 'checked' : ''} />
          <span>ส่งการ์ดสรุปการเรียนเข้าแชท LINE OA ของนักเรียนทุกคนที่ผูกบัญชีแล้วทันที</span>
        </label>

        ${
          missingEn.length
            ? `<div class="notice"><strong>ยังไม่ได้จับคู่ ${missingEn.length} คน:</strong> กรุณาเลือกนักเรียน &amp; คอร์สในช่องสีเหลือง หรือเอาติ๊กถูกออกก่อนกดบันทึก</div>`
            : ''
        }
        ${
          lowBal.length
            ? `<div class="notice"><strong>ชั่วโมงคงเหลือไม่พอ:</strong> ${safe(lowBal.join(', '))} — ปรับนาทีที่จะบันทึก หรือเติมชั่วโมงให้ก่อนครับ</div>`
            : ''
        }

        <div class="meet-action-bar">
          <div>
            <div style="font-weight:800;font-size:15px">พร้อมบันทึก ${checkedRows.length} คน · รวม ${formatHours(totalDeductHrs)} ชม.</div>
            <div class="small">สร้างคาบเรียนให้อัตโนมัติ · บันทึกลง Cloudflare D1 + ส่งการ์ด LINE + ซิงก์ Sheet</div>
          </div>
          <div class="actions" style="flex-wrap:wrap;justify-content:flex-end">
            ${
              queue.length > 1 && unsavedReadyCount > 1
                ? `<button type="button" class="mgr-v4-dock-btn" style="background:linear-gradient(135deg,#0f766e,#14b8a6);color:#fff" id="saveAllMeetDraftsBtn" ${state.meetSaving ? 'disabled' : ''}>
                    ${state.meetSaving ? 'กำลังบันทึกทุกไฟล์…' : `⚡ บันทึกทุกไฟล์พร้อมกัน (${unsavedReadyCount} ไฟล์)`}
                  </button>`
                : ''
            }
            <button type="button" class="mgr-v4-dock-btn gold" id="saveMeetDraftBtn" ${state.meetSaving || !checkedRows.length || missingEn.length || lowBal.length ? 'disabled' : ''}>
              ${state.meetSaving ? 'กำลังบันทึกและส่งการ์ด LINE…' : queue.length > 1 ? `✓ บันทึกไฟล์นี้ (${checkedRows.length} คน)` : `✓ บันทึกทั้งหมด (${checkedRows.length} คน)`}
            </button>
          </div>
        </div>
      </div>`;
    }

    return `
    <div class="meet-steps-bar">
      <div class="meet-step-chip"><strong>① ลากไฟล์ Google Meet มาวาง</strong>รองรับ .xlsx / .xls / .csv หลายไฟล์พร้อมกัน</div>
      <div class="meet-step-chip"><strong>② เลือกจับคู่นักเรียน</strong>ซ่อนชื่อครูให้อัตโนมัติ แค่เลือกชื่อในช่อง ระบบติ๊กถูกและจำชื่อให้เลย</div>
      <div class="meet-step-chip"><strong>③ กดบันทึกครั้งเดียวจบ</strong>บันทึกลง Cloudflare D1 + ส่งการ์ด LINE + ซิงก์ Google Sheet อัตโนมัติ</div>
    </div>

    <div class="meet-dropzone" id="meetDropzone">
      <div class="meet-drop-ico">📥</div>
      <div style="font-weight:800;font-size:15.5px;color:#102a58">ลากไฟล์รายงานการเข้าร่วม Google Meet มาวางที่นี่</div>
      <div class="muted small">รองรับ .xlsx · .xls · .csv จาก Google Meet ทั้งเวอร์ชันภาษาไทยและภาษาอังกฤษ</div>
      <div class="actions" style="margin-top:6px;justify-content:center;flex-wrap:wrap">
        <label class="mgr-v4-dock-btn" style="background:linear-gradient(135deg,#1a4da8,#3584f4);color:#fff;cursor:pointer" for="meetFileInput">＋ เลือกไฟล์ Google Meet</label>
        <button type="button" class="outline btnsmall" id="loadSampleMeetBtn">🧪 ทดลองโหลดไฟล์ Meet ตัวอย่าง</button>
      </div>
      <input id="meetFileInput" type="file" accept=".xlsx,.xls,.csv,.tsv" multiple hidden />
    </div>
    ${reviewHtml}`;
  };

  const renderQuickPanel = () => {
    const qa = state.quickAtt;
    const today = M ? M.todayBkk() : new Date().toISOString().slice(0, 10);
    if (!qa.date) qa.date = today;
    const mins = M ? (() => {
      const a = M.parseTimeCell(qa.checkIn);
      const b = M.parseTimeCell(qa.checkOut);
      if (!a || !b) return 90;
      const [ah, am] = a.split(':').map(Number);
      const [bh, bm] = b.split(':').map(Number);
      return Math.max(0, (bh * 60 + bm) - (ah * 60 + am));
    })() : 90;
    const hrs = round(mins / 60);

    return `
    <form id="quickAttForm" class="quick-att-card">
      <div>
        <h2 style="margin:0 0 4px">⚡ ลงเวลาเรียนด่วน (ไม่ต้องสร้างคลาสในตารางก่อน)</h2>
        <div class="muted small">เหมาะสำหรับสอนสดที่สถาบันหรือ Zoom — แค่ติ๊กชื่อนักเรียน เลือกเวลา แล้วกดบันทึก ระบบหักชั่วโมงและส่งการ์ด LINE ให้ทันที</div>
      </div>

      <div>
        <label style="margin-bottom:8px">1. เลือกนักเรียน & คอร์สที่เรียน (เลือกได้หลายคนพร้อมกัน)</label>
        ${
          enrollments.length
            ? `<div class="quick-en-grid">${enrollments
                .map((e) => {
                  const sel = qa.selectedIds.includes(e.id);
                  return `
                  <label class="quick-en-item ${sel ? 'checked' : ''}">
                    <input type="checkbox" data-quick-en="${safe(e.id)}" ${sel ? 'checked' : ''} />
                    <div style="min-width:0">
                      <div style="font-weight:700;font-size:13px;color:#102a58">${safe(e._student?.full_name || '–')}</div>
                      <div class="xs muted">${safe(e._course?.name || 'คอร์ส')} · ${isHourlyEnrollment(e) ? `<b style="color:#1b50a8">รายชม. ฿${money(hourlyRateOf(e))}/ชม. · ทบ ${formatHours(unpaidHourlyHours(e))} ชม.</b>` : `เหลือ <b style="color:${e._remain <= 4 ? '#c47b08' : '#147a56'}">${formatHours(e._remain)} ชม.</b>`}</div>
                    </div>
                  </label>`;
                })
                .join('')}</div>`
            : empty('ยังไม่มีนักเรียนที่ลงทะเบียนคอร์ส กรุณาไปที่เมนู "ลงทะเบียนคอร์ส" ก่อนครับ')
        }
      </div>

      <div class="meet-settings-grid">
        <div class="formfield" style="margin:0">
          <label>2. วันที่เรียนจริง *</label>
          <input type="date" name="date" required value="${safe(qa.date)}" />
        </div>
        <div class="formfield" style="margin:0">
          <label>เวลาเข้า – เวลาออก (${hrs > 0 ? `${formatHours(hrs)} ชม.` : 'กรุณาตรวจเวลา'})</label>
          <div style="display:grid;grid-template-columns:1fr 1fr;gap:6px">
            <input type="time" name="checkIn" required value="${safe(qa.checkIn)}" />
            <input type="time" name="checkOut" required value="${safe(qa.checkOut)}" />
          </div>
        </div>
        <div class="formfield" style="margin:0">
          <label>สถานะการเรียน</label>
          <select name="status">
            <option value="present" ${qa.status === 'present' ? 'selected' : ''}>มาเรียน (หักชั่วโมง)</option>
            <option value="excused" ${qa.status === 'excused' ? 'selected' : ''}>ลา (ไม่หักชั่วโมง)</option>
            <option value="absent" ${qa.status === 'absent' ? 'selected' : ''}>ขาด (ไม่หักชั่วโมง)</option>
          </select>
        </div>
      </div>

      <div class="meet-pill-group">
        <span class="xs muted" style="font-weight:700">ตั้งระยะเวลาด่วน:</span>
        <button type="button" class="meet-pill-btn" data-quick-preset="60">1 ชม.</button>
        <button type="button" class="meet-pill-btn" data-quick-preset="90">1.5 ชม.</button>
        <button type="button" class="meet-pill-btn" data-quick-preset="120">2 ชม.</button>
        <button type="button" class="meet-pill-btn" data-quick-preset="180">3 ชม.</button>
      </div>

      <div class="formfield" style="margin:0">
        <label>หัวข้อที่สอนวันนี้ (แสดงบนการ์ด LINE · ไม่บังคับ)</label>
        <input type="text" name="topic" maxlength="120" value="${safe(qa.topic)}" placeholder="เช่น พันธุศาสตร์และโครงสร้าง DNA" />
      </div>

      <label class="checkrow" style="margin:0">
        <input type="checkbox" name="notifyLine" ${qa.notifyLine ? 'checked' : ''} />
        <span>ส่งการ์ดสรุปการเรียน + ชั่วโมงคงเหลือเข้า LINE OA นักเรียนทันที</span>
      </label>

      <div class="meet-action-bar">
        <div>
          ${(() => {
            const hourlySelectedFee = qa.status === 'present'
              ? round(
                  qa.selectedIds.reduce((sum, eid) => {
                    const enObj = enrollments.find((x) => x.id === eid);
                    return enObj && isHourlyEnrollment(enObj) ? sum + round(hrs * hourlyRateOf(enObj)) : sum;
                  }, 0)
                )
              : 0;
            return `<div style="font-weight:800;font-size:15px">เลือกแล้ว ${qa.selectedIds.length} คน · ${qa.status === 'present' ? `บันทึกคนละ ${formatHours(hrs)} ชม.${hourlySelectedFee > 0 ? ` · ค่าเรียนรายชม. รอบนี้ ฿${money(hourlySelectedFee)}` : ''}` : 'ไม่หักชั่วโมง'}</div>
            <div class="small">ระบบคำนวณยอดรายบุคคล + ส่งแจ้งยอดพร้อม PromptPay QR เข้า LINE และทบยอดต่ออัตโนมัติ</div>`;
          })()}
        </div>
        <button type="submit" class="mgr-v4-dock-btn gold" ${state.meetSaving || !qa.selectedIds.length ? 'disabled' : ''}>
          ${state.meetSaving ? 'กำลังบันทึก…' : `✓ บันทึกเวลาเรียน (${qa.selectedIds.length} คน)`}
        </button>
      </div>
    </form>`;
  };

  const renderSessionsAndHistory = () => {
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
          buttons([
            btn('notifyAttendance', `${icon('send', 'ico ico-sm')} ส่งการ์ดสรุป`, a.id, 'outline btnsmall'),
            btn('deleteAttendance', '🗑 ลบ & คืนชม.', a.id, 'danger btnsmall')
          ])
        ]);
      });

    return `
    <h2 style="margin:0 0 10px">คลาสในตารางสอน</h2>
    ${table(['คลาส', 'คอร์ส', 'วันเวลา', 'บันทึกแล้ว', ''], rows)}
    <h2 style="margin:26px 0 12px">ประวัติลงเวลาเรียนทั้งหมด (${list('attendance').length} รายการ)</h2>
    ${table(['นักเรียน', 'คลาส', 'วันที่เรียนจริง', 'เวลาเข้า–ออก', 'ชั่วโมง', 'สถานะ', 'จัดการ'], histRows)}`;
  };

  return `
  ${heading(
    '⏱ ศูนย์ลงเวลาเรียน & นำเข้า Google Meet',
    'เลือกวิธีที่สะดวกที่สุด: ลากไฟล์ Google Meet (.xlsx/.csv) มาวาง หรือกรอกเวลาด่วน ระบบหักชั่วโมง ส่งการ์ด LINE และซิงก์ Google Sheet ให้อัตโนมัติ',
    buttons([
      btn('testAttendanceCardModal', '🧪 ทดสอบการ์ด LINE', '', 'subtle btnsmall'),
      btn('syncAllAttendanceToSheet', '📊 ซิงก์ประวัติขึ้น Sheet', '', 'outline btnsmall'),
      `<span class="pill ${hasSheet ? 'ok' : 'warn'}">${hasSheet ? '● Sheet พร้อมซิงก์' : 'ตั้ง URL Sheet ได้ในเมนูคลังข้อสอบ'}</span>`
    ])
  )}
  <div class="att-mode-tabs" role="tablist">
    <button type="button" class="att-mode-tab ${mode === 'meet' ? 'active' : ''}" data-att-mode="meet">📥 นำเข้าไฟล์ Google Meet (.xlsx / .csv)</button>
    <button type="button" class="att-mode-tab ${mode === 'quick' ? 'active' : ''}" data-att-mode="quick">⚡ ลงเวลาด่วน (ไม่ต้องสร้างคลาส)</button>
    <button type="button" class="att-mode-tab ${mode === 'sessions' ? 'active' : ''}" data-att-mode="sessions">📋 คลาสในตาราง & ประวัติ (${list('attendance').length})</button>
  </div>
  ${mode === 'meet' ? renderMeetPanel() : mode === 'quick' ? renderQuickPanel() : renderSessionsAndHistory()}`;
}

async function handleMeetFiles(fileList) {
  const M = window.AWT_MEET;
  if (!M) { toast('ไม่พบโมดูลอ่านไฟล์ Google Meet', true); return; }
  const files = [...(fileList || [])].filter((f) => /\.(xlsx|xls|csv|tsv)$/i.test(f?.name || ''));
  if (!files.length) { toast('กรุณาเลือกไฟล์ .xlsx, .xls หรือ .csv จาก Google Meet ครับ', 'warn'); return; }
  const students = list('students');
  const enrollments = list('enrollments').map((e) => ({ ...e, _remain: remains(e) }));
  const teacherEmail = state.user?.email || '';
  const loaded = [];
  const errs = [];
  for (const f of files) {
    try {
      const draft = await M.parseMeetFile(f, { students, enrollments, teacherEmail });
      loaded.push(draft);
    } catch (err) {
      errs.push(`${f.name}: ${err.message || 'อ่านไฟล์ไม่สำเร็จ'}`);
    }
  }
  if (loaded.length) {
    state.meetQueue = [...state.meetQueue, ...loaded];
    state.meetIndex = state.meetQueue.length - loaded.length;
    state.attMode = 'meet';
    toast(`อ่านไฟล์ Google Meet สำเร็จ ${loaded.length} ไฟล์ ✦ ตรวจรายชื่อแล้วกดบันทึกได้เลย`);
  }
  if (errs.length) toast(errs[0], true);
  render();
}

async function findOrCreateSessionForCourse({ courseId, lessonDate, startClock, endClock, topic, enrollmentIds }) {
  const existing = list('class_sessions').find((s) => {
    if (s.status === 'cancelled' || s.course_id !== courseId) return false;
    const dStr = new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Bangkok', year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date(s.starts_at));
    return dStr === lessonDate && String(s.topic || '').trim() === String(topic || '').trim();
  });
  if (existing) return existing.id;

  const startsAt = `${lessonDate}T${startClock}:00+07:00`;
  const endsAt = `${lessonDate}T${endClock}:00+07:00`;
  const { data: sid, error } = await state.db.rpc('create_scheduled_session', {
    p_course_id: courseId,
    p_topic: topic || `บันทึกเวลาเรียน (${lessonDate})`,
    p_starts_at: startsAt,
    p_ends_at: endsAt,
    p_meeting_url: null,
    p_session_type: enrollmentIds.length > 1 ? 'group' : 'individual',
    p_group_id: null,
    p_enrollment_ids: enrollmentIds
  });
  if (error) throw error;
  return sid;
}

function normMeetId(v) {
  return String(v || '').trim().toLowerCase().replace(/\s+/g, ' ');
}

function syncMeetParticipantToQueue(sourceDraft, sourceRow, enrollmentId) {
  const queue = state.meetQueue || [];
  if (queue.length <= 1) return 0;
  const en = enrollment(enrollmentId);
  const srcName = normMeetId(sourceRow.meetName);
  const srcEmail = normMeetId(sourceRow.meetEmail);
  const srcNonTutors = (sourceDraft.people || []).filter((x) => !x.isTutor);
  const isSingleStudentDraft = srcNonTutors.length === 1;
  let updatedFiles = 0;

  for (const q of queue) {
    if (q === sourceDraft || q.saved) continue;
    const nonTutors = (q.people || []).filter((x) => !x.isTutor);
    let touched = false;
    for (const row of nonTutors) {
      const sameName = srcName && normMeetId(row.meetName) === srcName;
      const sameEmail = srcEmail && normMeetId(row.meetEmail) === srcEmail;
      const singlePair = isSingleStudentDraft && nonTutors.length === 1;
      if (sameName || sameEmail || singlePair) {
        row.enrollmentId = enrollmentId || '';
        row.studentId = en?.student_id || '';
        row.include = Boolean(enrollmentId);
        row.rememberAlias = Boolean(enrollmentId);
        touched = true;
      }
    }
    if (touched) updatedFiles += 1;
  }
  return updatedFiles;
}

function applyCurrentMeetMappingToAll() {
  const queue = state.meetQueue || [];
  const cur = queue[state.meetIndex];
  if (!cur || queue.length <= 1) return;
  const selected = (cur.people || []).filter((p) => p.include && !p.isTutor && p.enrollmentId);
  if (!selected.length) {
    toast('กรุณาเลือกรายชื่อนักเรียนอย่างน้อย 1 คนในไฟล์นี้ก่อนครับ', 'warn');
    return;
  }
  const primary = selected[0];
  let count = 0;
  for (const q of queue) {
    if (q === cur || q.saved) continue;
    const nonTutors = (q.people || []).filter((x) => !x.isTutor);
    let touched = false;
    for (const row of nonTutors) {
      const byMatch = selected.find(
        (s) =>
          (s.meetName && normMeetId(s.meetName) === normMeetId(row.meetName)) ||
          (s.meetEmail && normMeetId(s.meetEmail) === normMeetId(row.meetEmail))
      );
      const target = byMatch || (selected.length === 1 ? primary : null);
      if (target) {
        row.enrollmentId = target.enrollmentId;
        row.studentId = target.studentId;
        row.include = true;
        row.rememberAlias = true;
        touched = true;
      }
    }
    // Also sync basis & rounding to match active draft
    q.basis = cur.basis;
    q.rounding = cur.rounding;
    if (window.AWT_MEET?.syncDraftClock) window.AWT_MEET.syncDraftClock(q);
    if (touched) count += 1;
  }
  toast(`✓ ใช้รายชื่อและเวลาแบบเดียวกันกับทุกไฟล์แล้ว (ซิงก์เพิ่ม ${count} ไฟล์)`);
  render();
}

async function saveAllMeetDrafts() {
  const queue = state.meetQueue || [];
  if (state.meetSaving || !queue.length) return;
  const readyIndices = queue
    .map((q, idx) => ({ q, idx }))
    .filter(({ q }) => {
      if (q.saved) return false;
      const ch = (q.people || []).filter((p) => p.include && !p.isTutor);
      return ch.length > 0 && ch.every((p) => !!p.enrollmentId);
    })
    .map((x) => x.idx);
  if (!readyIndices.length) {
    toast('ยังไม่มีไฟล์ที่จับคู่นักเรียนครบพร้อมบันทึกครับ', 'warn');
    return;
  }
  let savedFiles = 0;
  for (const idx of readyIndices) {
    state.meetIndex = idx;
    const ok = await saveMeetDraft(idx, { silent: true });
    if (ok) savedFiles += 1;
  }
  await refresh();
  toast(`✓ บันทึก Google Meet ครบ ${savedFiles}/${readyIndices.length} ไฟล์เรียบร้อยแล้ว!`);
}

async function saveMeetDraft(idx, opts = {}) {
  const M = window.AWT_MEET;
  const draft = state.meetQueue[idx];
  if (!draft || !M || state.meetSaving) return false;
  const checked = draft.people.filter((p) => p.include && !p.isTutor);
  if (!checked.length) { if (!opts.silent) toast('กรุณาติ๊กเลือกนักเรียนอย่างน้อย 1 คน', 'warn'); return false; }
  if (checked.some((p) => !p.enrollmentId)) { if (!opts.silent) toast('กรุณาจับคู่นักเรียน & คอร์สให้ครบทุกคนที่ติ๊กเลือก', true); return false; }

  state.meetSaving = true;
  render();
  try {
    // Group by course_id so each course gets a clean class_session
    const byCourse = new Map();
    for (const p of checked) {
      const en = enrollment(p.enrollmentId);
      if (!en) continue;
      if (!byCourse.has(en.course_id)) byCourse.set(en.course_id, []);
      byCourse.get(en.course_id).push({ p, en, clk: M.effectiveRowClock(draft, p) });
    }

    let okCount = 0;
    let lineSent = 0;
    let unlinkedCount = 0;
    for (const [courseId, items] of byCourse.entries()) {
      const firstClk = items[0].clk;
      const sid = await findOrCreateSessionForCourse({
        courseId,
        lessonDate: draft.lessonDate,
        startClock: firstClk.checkIn || draft.classStart,
        endClock: firstClk.checkOut || draft.classEnd,
        topic: draft.topic || `คลาส Google Meet (${draft.lessonDate})`,
        enrollmentIds: items.map((x) => x.en.id)
      });

      for (const { p, en, clk } of items) {
        const { data, error } = await state.db.rpc('record_timed_attendance', {
          p_enrollment_id: en.id,
          p_session_id: sid,
          p_status: 'present',
          p_lesson_date: draft.lessonDate,
          p_checkin: clk.checkIn,
          p_checkout: clk.checkOut
        });
        if (error) throw error;
        okCount += 1;

        if (p.rememberAlias) {
          M.saveAlias({ meetName: p.meetName, meetEmail: p.meetEmail, studentId: en.student_id, enrollmentId: en.id });
        }
        if (draft.notifyLine) {
          try {
            const lr = await lineAdminRequest({ action: 'attendance-notify', enrollmentId: en.id, sessionId: sid });
            if (lr?.notification === 'not_linked') unlinkedCount += 1;
            else lineSent += 1;
          } catch (le) {
            console.warn('LINE attendance-notify failed:', le?.message);
          }
        }
        if (window.AWT_TOOLS?.logAttendanceToSheet) {
          const stObj = student(en.student_id);
          const crObj = course(en.course_id);
          await window.AWT_TOOLS.logAttendanceToSheet({
            lessonDate: draft.lessonDate,
            studentCode: stObj?.student_code || '',
            studentName: stObj?.full_name || '',
            courseName: crObj?.name || '',
            sessionTopic: draft.topic || 'Google Meet',
            status: 'present',
            checkIn: clk.checkIn,
            checkOut: clk.checkOut,
            hours: Number(data?.hours ?? clk.hours),
            remainingHours: Number(data?.remaining_hours ?? ''),
            note: `Google Meet (${draft.filename})`
          }).catch(() => {});
        }
      }
    }

    draft.saved = true;
    M.recordImportFingerprint(draft.fingerprint, { filename: draft.filename, lessonDate: draft.lessonDate, savedCount: okCount });
    state.meetSaving = false;
    if (!opts.silent) {
      await refresh();
      const lineSummary = draft.notifyLine
        ? `${lineSent > 0 ? ` · ส่งการ์ด LINE ${lineSent} คน` : ''}${unlinkedCount > 0 ? ` · ⚪ รอเด็กผูก LINE ${unlinkedCount} คน (ข้อมูลจะแสดงทันทีเมื่อน้องเข้าสู่ระบบ)` : ''}`
        : '';
      toast(`✓ บันทึกเวลาเรียนจาก Google Meet สำเร็จ ${okCount} คน${lineSummary}`);
    }
    return true;
  } catch (err) {
    state.meetSaving = false;
    toast(`บันทึกไม่สำเร็จ (${draft.filename}): ${err.message || 'ตรวจสอบข้อมูล'}`, true);
    render();
    return false;
  }
}

async function saveQuickAttendance(form) {
  const M = window.AWT_MEET;
  const qa = state.quickAtt;
  if (state.meetSaving) return;
  if (!qa.selectedIds.length) { toast('กรุณาติ๊กเลือกนักเรียนอย่างน้อย 1 คน', 'warn'); return; }
  const fd = new FormData(form);
  const lessonDate = String(fd.get('date') || (M ? M.todayBkk() : '')).trim();
  const checkIn = String(fd.get('checkIn') || '18:00').trim();
  const checkOut = String(fd.get('checkOut') || '19:30').trim();
  const status = String(fd.get('status') || 'present').trim();
  const topic = String(fd.get('topic') || '').trim() || `บันทึกเวลาเรียน (${lessonDate})`;
  const notifyLine = Boolean(form.querySelector('[name="notifyLine"]')?.checked);
  if (status === 'present' && checkOut <= checkIn) {
    toast('เวลาออกเรียนต้องอยู่หลังเวลาเข้าเรียนครับ', true);
    return;
  }

  state.meetSaving = true;
  render();
  try {
    const byCourse = new Map();
    for (const eid of qa.selectedIds) {
      const en = enrollment(eid);
      if (!en) continue;
      if (!byCourse.has(en.course_id)) byCourse.set(en.course_id, []);
      byCourse.get(en.course_id).push(en);
    }

    let okCount = 0;
    let lineSent = 0;
    for (const [courseId, ens] of byCourse.entries()) {
      const sid = await findOrCreateSessionForCourse({
        courseId,
        lessonDate,
        startClock: checkIn,
        endClock: checkOut,
        topic,
        enrollmentIds: ens.map((e) => e.id)
      });
      for (const en of ens) {
        const { data, error } = await state.db.rpc('record_timed_attendance', {
          p_enrollment_id: en.id,
          p_session_id: sid,
          p_status: status,
          p_lesson_date: lessonDate,
          p_checkin: status === 'present' ? checkIn : null,
          p_checkout: status === 'present' ? checkOut : null
        });
        if (error) throw error;
        okCount += 1;
        if (notifyLine) {
          try {
            const lr = await lineAdminRequest({ action: 'attendance-notify', enrollmentId: en.id, sessionId: sid });
            if (lr?.notification !== 'not_linked') lineSent += 1;
          } catch (le) {
            console.warn('LINE attendance-notify failed:', le?.message);
          }
        }
        if (window.AWT_TOOLS?.logAttendanceToSheet) {
          const stObj = student(en.student_id);
          const crObj = course(en.course_id);
          await window.AWT_TOOLS.logAttendanceToSheet({
            lessonDate,
            studentCode: stObj?.student_code || '',
            studentName: stObj?.full_name || '',
            courseName: crObj?.name || '',
            sessionTopic: topic,
            status,
            checkIn: status === 'present' ? checkIn : '',
            checkOut: status === 'present' ? checkOut : '',
            hours: Number(data?.hours ?? 0),
            remainingHours: Number(data?.remaining_hours ?? ''),
            note: 'ลงเวลาด่วน'
          }).catch(() => {});
        }
      }
    }

    state.quickAtt.selectedIds = [];
    state.quickAtt.topic = '';
    state.meetSaving = false;
    await refresh();
    toast(`✓ บันทึกเวลาเรียนด่วนสำเร็จ ${okCount} คน${notifyLine ? ` · ส่งการ์ด LINE ${lineSent} คน` : ''}`);
  } catch (err) {
    state.meetSaving = false;
    toast(`บันทึกไม่สำเร็จ: ${err.message || 'ตรวจสอบข้อมูล'}`, true);
    render();
  }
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
        buttons([
          ...(l.status === 'pending'
            ? [
                btn('approveLeave', 'รับทราบ & แจ้งการ์ด', l.id),
                btn('rejectLeave', 'ไม่อนุมัติ', l.id, 'outline btnsmall')
              ]
            : [btn('resendLeaveCard', `${icon('send', 'ico ico-sm')} ส่งการ์ดซ้ำ`, l.id, 'subtle btnsmall')]),
          btn('deleteLeave', '🗑 ลบ', l.id, 'danger btnsmall')
        ])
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
        buttons([
          ...(r.status === 'pending'
            ? [
                btn('acceptRequest', 'รับเรื่อง & แจ้งการ์ด', r.id),
                btn('rejectRequest', 'ปฏิเสธ', r.id, 'outline btnsmall')
              ]
            : []),
          btn('deleteRenewal', '🗑 ลบ', r.id, 'danger btnsmall')
        ])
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
        ...(i.status === 'unpaid' ? [btn('openInvoiceQr', '📲 QR', i.id, 'outline btnsmall'), btn('paidInvoice', '✓ ยืนยันรับชำระ', i.id, 'line-cta btnsmall')] : []),
        ...(i.status === 'paid'
          ? [
              `<a class="button outline btnsmall" target="_blank" rel="noopener" href="./receipt.html?${new URLSearchParams({
                no: 'AW-REC-' + String(i.id || '').replace(/[^a-zA-Z0-9]/g, '').slice(0, 6).toUpperCase(),
                student: student(i.student_id)?.full_name || '',
                amount: String(i.amount || 0),
                date: String(i.due_date || '')
              }).toString()}">🧾 ดูใบเสร็จ</a>`
            ]
          : []),
        ...(i.status !== 'void' && enrolled
          ? [btn('notifyInvoice', `${icon('send', 'ico ico-sm')} ${i.status === 'paid' ? 'ส่งการ์ดใบเสร็จ' : 'ส่งการ์ดแจ้งยอด + QR'}`, i.id, 'subtle btnsmall')]
          : []),
        btn('editInvoice', '✎ แก้ไข', i.id, 'outline btnsmall'),
        btn('deleteInvoice', '🗑 ลบ', i.id, 'danger btnsmall')
      ])
    ]);
  });

  const hourlyPending = list('enrollments')
    .filter((e) => isHourlyEnrollment(e) && unpaidHourlyHours(e) > 0)
    .map((e) => ({ en: e, st: student(e.student_id), cr: course(e.course_id), hrs: unpaidHourlyHours(e), fee: hourlyAccruedFee(e) }));

  const rolloverBanner = hourlyPending.length
    ? `<div class="hourly-rollover-banner">
        <div class="flex between wrap" style="gap:8px">
          <div>
            <strong style="color:#102a58;font-size:14.5px">⏱ ยอดทบรายชั่วโมงที่รอรับชำระ (${hourlyPending.length} รายการ)</strong>
            <div class="muted xs">ยอดจะทบสะสมไปเรื่อยๆ จนกว่านักเรียนจะโอนชำระและครูกดยืนยันตัดยอด</div>
          </div>
          ${pill(`รวมรอตัดยอด ≈ ฿${money(hourlyPending.reduce((s, x) => s + x.fee, 0))}`, 'warn')}
        </div>
        ${hourlyPending
          .map(
            (x) => `<div class="hourly-rollover-row">
              <div>
                <b>${safe(x.st?.full_name || 'นักเรียน')}</b> · <span class="muted small">${safe(x.cr?.name || 'คอร์ส')}</span>
                <div class="xs" style="color:var(--warn-ink);font-weight:700">ทบยอดค้าง ${formatHours(x.hrs)} ชม.${x.fee > 0 ? ` · ยอดเงิน ≈ ฿${money(x.fee)}` : ''}</div>
              </div>
              <div class="actions">
                ${btn('billHourlyEnrollment', '📲 ออกบิล + QR', x.en.id, 'outline btnsmall')}
                ${btn('settleHourlyModal', '✓ ยืนยันรับชำระ & ตัดยอด', x.en.id, 'line-cta btnsmall')}
              </div>
            </div>`
          )
          .join('')}
      </div>`
    : '';

  return `
  ${heading('ค่าเรียน', `พร้อมเพย์รับชำระ: ${safe(config.promptPayName || 'กวดวิชาชีววิทยา อาวริน')} (${safe(config.promptPayId || '1901001151577')}) · สแกนจ่าย & อัปสลิปเข้า Google Drive อัตโนมัติ`, buttons([btn('openInvoiceQr', '📲 สร้าง QR พร้อมเพย์', '', 'outline btnsmall'), btn('newInvoice', `${icon('plus', 'ico ico-sm')} เพิ่มยอดค่าเรียน`, '', '')]))}
  ${rolloverBanner}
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
            ${btn('editAnnouncement', '✎ แก้ไข', a.id, 'outline btnsmall')}
            ${btn('promoteAnnouncementToCard', `${icon('send', 'ico ico-sm')} ส่งเป็นการ์ด LINE`, a.id, 'line-cta btnsmall')}
            ${btn('deleteAnnouncement', '🗑 ลบ', a.id, 'danger btnsmall')}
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
                      <div class="actions">
                        <button class="${l.locked ? 'primary' : 'outline'} btnsmall" data-toggle-lesson-lock="${safe(l.id)}">
                          ${l.locked ? 'ปลดล็อกตอน' : 'ล็อกตอน'}
                        </button>
                        <button class="danger btnsmall" data-delete-lesson="${safe(l.id)}">🗑 ลบ</button>
                      </div>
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
        <thead><tr><th>รหัส</th><th>ชื่อคูปอง</th><th>ส่วนลด</th><th>ขั้นต่ำ</th><th>หมดอายุ</th><th>สถานะ</th><th>จัดการ</th></tr></thead>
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
              <td><button type="button" class="danger btnsmall" data-delete-coupon="${safe(c.id || c.code)}">🗑 ลบ</button></td>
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
    registrations: registrationsPage,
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
  if (state.modal?.kind === 'newSession') { fillSessionPicker(); updateRecurPreview(); }
  if (state.modal?.kind === 'attendanceFor') updateClockPreview();
  if (['newCourse', 'editCourse', 'newEnrollment', 'editEnrollment'].includes(state.modal?.kind)) {
    syncBillingFormFields(state.modal?.kind === 'newEnrollment');
  }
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
    .map((c) =>
      option(
        c.id,
        isHourlyCourse(c)
          ? `${c.name} (⏱ รายชั่วโมง${Number(c.price || 0) > 0 ? ` · ฿${money(c.price)}/ชม.` : ''})`
          : `${c.name} (📦 เหมา ${formatHours(c.default_hours)} ชม.)`
      )
    )
    .join('');
  const ss = list('class_sessions')
    .filter((x) => x.status !== 'cancelled' && classesFor(list('students')[0]?.id).some((s) => s.id === x.id))
    .map((s) => option(s.id, `${course(s.course_id)?.name || ''} · ${s.topic} · ${fmtDate(s.starts_at)}`))
    .join('');

  function nextStudentCode() {
    const existing = list('students').map((s) => String(s.student_code || '').trim()).filter(Boolean);
    const yr = String((new Date().getFullYear() + 543) % 100);
    let prefix = `AW-${yr}`;
    let maxNum = 0;
    let padLen = 2;
    for (const c of existing) {
      const m = c.match(/^([A-Za-z-]+?)(\d+)$/);
      if (m) {
        const n = Number(m[2]);
        if (n >= maxNum) {
          maxNum = n;
          prefix = m[1];
          padLen = Math.max(2, m[2].length);
        }
      }
    }
    let next = maxNum + 1;
    const taken = new Set(existing.map((c) => c.toUpperCase()));
    let candidate = `${prefix}${String(next).padStart(padLen, '0')}`;
    while (taken.has(candidate.toUpperCase())) {
      next += 1;
      candidate = `${prefix}${String(next).padStart(padLen, '0')}`;
    }
    return candidate;
  }

  switch (kind) {
    case 'newStudent': {
      const autoCode = nextStudentCode();
      return [
        'เพิ่มนักเรียนใหม่',
        `<div class="grid2">${textfield('student_code', 'รหัสนักเรียน (รันอัตโนมัติ · แก้ได้)', 'text', `maxlength="40" value="${safe(autoCode)}" placeholder="${safe(autoCode)}"`)}${textfield('nickname', 'ชื่อเล่น', 'text', 'maxlength="40" placeholder="เช่น ฟ้าใส"')}</div>
        <div class="grid2">${textfield('first_name', 'ชื่อจริง', 'text', 'maxlength="80" placeholder="เช่น อารียา"')}${textfield('last_name', 'นามสกุล', 'text', 'maxlength="80" placeholder="เช่น วรินทร์"')}</div>
        ${textfield('full_name', 'ชื่อ-นามสกุลเต็ม (ถ้าเว้นว่างจะรวมจากชื่อ+นามสกุลให้อัตโนมัติ)', 'text', 'maxlength="200" placeholder="เช่น นางสาวอารียา วรินทร์"')}
        <div class="grid2"><div class="formfield"><label>ระดับชั้น</label><select name="grade_level"><option value="">-- ไม่ระบุ --</option>${['ม.1', 'ม.2', 'ม.3', 'ม.4', 'ม.5', 'ม.6', 'ป.6', 'เด็กซิ่ว / เตรียมสอบ', 'อื่นๆ'].map((g) => `<option value="${g}">${g}</option>`).join('')}</select></div>${textfield('school', 'โรงเรียน', 'text', 'maxlength="120" placeholder="เช่น เตรียมอุดมศึกษา"')}</div>`
      ];
    }
    case 'editStudentModal': {
      const s = list('students').find((x) => x.id === arg);
      if (!s) return ['ไม่พบข้อมูลนักเรียน', ''];
      const parts = String(s.full_name || '').trim().split(/\s+/);
      const fn = s.first_name || parts[0] || '';
      const ln = s.last_name || parts.slice(1).join(' ') || '';
      const gradeOpts = ['', 'ม.1', 'ม.2', 'ม.3', 'ม.4', 'ม.5', 'ม.6', 'ป.6', 'เด็กซิ่ว / เตรียมสอบ', 'อื่นๆ'];
      const driveLink = s.photo_drive_id ? `https://drive.google.com/file/d/${s.photo_drive_id}/view` : '';
      return [
        `แก้ไขข้อมูลนักเรียน: ${safe(s.full_name)}`,
        `<input type="hidden" name="student_id" value="${safe(s.id)}"/>
        <div class="reg-modal-summary" style="margin-bottom:12px">
          ${s.photo_url ? `<img class="reg-admin-photo" src="${safe(s.photo_url)}" alt="" />` : `<div class="reg-admin-photo">${safe(initials(s.full_name))}</div>`}
          <div style="flex:1;min-width:0">
            <label style="font-weight:700;font-size:12.5px;display:block;margin-bottom:4px">เปลี่ยนรูปถ่ายนักเรียน (อัปโหลดลง Google Drive)</label>
            <input type="file" id="editStudentPhotoInput" accept="image/*" style="font-size:12px" />
            ${driveLink ? `<div style="margin-top:4px"><a class="xs" href="${safe(driveLink)}" target="_blank" rel="noopener">ดูรูปเดิมใน Google Drive ↗</a></div>` : ''}
          </div>
        </div>
        <div class="grid2">
          ${textfield('student_code', 'รหัสนักเรียน *', 'text', `required maxlength="40" value="${safe(s.student_code || '')}"`)}
          ${textfield('nickname', 'ชื่อเล่น', 'text', `maxlength="40" value="${safe(s.nickname || '')}" placeholder="เช่น ฟ้าใส"`)}
        </div>
        <div class="grid2">
          ${textfield('first_name', 'ชื่อจริง', 'text', `maxlength="80" value="${safe(fn)}"`)}
          ${textfield('last_name', 'นามสกุล', 'text', `maxlength="80" value="${safe(ln)}"`)}
        </div>
        ${textfield('full_name', 'ชื่อ-นามสกุลเต็ม *', 'text', `required maxlength="200" value="${safe(s.full_name || '')}"`)}
        <div class="grid2">
          <div class="formfield"><label>ระดับชั้น</label><select name="grade_level">${gradeOpts.map((g) => `<option value="${g}" ${(s.grade_level || '') === g ? 'selected' : ''}>${g || '-- ไม่ระบุ --'}</option>`).join('')}</select></div>
          ${textfield('school', 'โรงเรียน', 'text', `maxlength="120" value="${safe(s.school || '')}" placeholder="เช่น โรงเรียน..."`)}
        </div>`
      ];
    }
    case 'newCourse': {
      const allSt = list('students');
      return [
        'สร้างคอร์สเรียน & ลงทะเบียน (ครบในขั้นตอนเดียว)',
        `${textfield('name', 'ชื่อคอร์สเรียน *', 'text', 'required maxlength="160" placeholder="เช่น โอลิมปิกวิชาการ, ชีววิทยา ม.ปลาย"')}
        <div class="formfield" style="margin-bottom:4px">
          <label>เลือกรูปแบบการคิดค่าเรียน *</label>
          <div class="billing-toggle-grid">
            <label class="billing-toggle-card">
              <input type="radio" name="billing_mode" value="hourly" checked />
              <strong>⏱ รายชั่วโมง (ทบยอดจนชำระ)</strong>
              <span>ไม่ต้องซื้อชั่วโมงล่วงหน้า · เรียนแล้วทบยอดสะสม จนกว่านักเรียนจะโอนชำระและครูยืนยันตัดยอด</span>
            </label>
            <label class="billing-toggle-card">
              <input type="radio" name="billing_mode" value="package" />
              <strong>📦 รายคอร์ส / เหมาชั่วโมง</strong>
              <span>ซื้อแพ็กเกจชั่วโมงล่วงหน้า (เช่น 20 ชม.) · ระบบหักชั่วโมงคงเหลือทีละคาบและเตือนเมื่อใกล้หมด</span>
            </label>
          </div>
        </div>
        <div id="courseHoursWrap" style="display:none">${textfield('default_hours', 'จำนวนชั่วโมงในคอร์ส (ชม.)', 'number', 'min="0.01" max="8999" step="any" value="20" placeholder="เช่น 20"')}</div>
        <div id="courseHourlyHint" class="note small" style="margin-bottom:12px">
          <b>⏱ โหมดรายชั่วโมง (ทบยอดอัตโนมัติ):</b> ไม่ต้องกรอกชั่วโมงที่ซื้อ ระบบจะสะสมชั่วโมงค้างชำระทบไปเรื่อยๆ เมื่อนักเรียนโอนจ่ายและครูกด <b>"✓ ยืนยันรับชำระ &amp; ตัดยอด"</b> ยอดจึงจะตัดเป็น 0
        </div>
        <div class="formfield"><label id="coursePriceLabel">อัตราค่าสอนต่อชั่วโมง (บาท/ชม.)</label><input name="price" type="number" min="0" step="0.01" value="500" required /></div>
        ${
          allSt.length
            ? `<div class="formfield" style="margin-top:6px">
                <label>👩‍🎓 ลงทะเบียนให้นักเรียนพร้อมกันทันที (ไม่บังคับ · ติ๊กเลือกได้หลายคน ไม่ต้องไปกดซ้ำ)</label>
                <div class="checklist" style="max-height:150px;overflow:auto">${allSt
                  .map(
                    (s) =>
                      `<label class="checkrow"><input type="checkbox" name="init_students" value="${safe(s.id)}" /><span>${safe(s.full_name)} <small class="muted">(${safe(s.student_code)})</small></span></label>`
                  )
                  .join('')}</div>
              </div>`
            : ''
        }`
      ];
    }
    case 'editCourse': {
      const c = course(arg);
      if (!c) return ['ไม่พบคอร์สเรียน', ''];
      const hourly = isHourlyCourse(c);
      return [
        `แก้ไขคอร์สเรียน: ${safe(c.name)}`,
        `<input type="hidden" name="course_id" value="${safe(c.id)}" />
        ${textfield('name', 'ชื่อคอร์สเรียน *', 'text', `required maxlength="160" value="${safe(c.name)}"`)}
        <div class="formfield" style="margin-bottom:4px">
          <label>รูปแบบการคิดค่าเรียน *</label>
          <div class="billing-toggle-grid">
            <label class="billing-toggle-card">
              <input type="radio" name="billing_mode" value="hourly" ${hourly ? 'checked' : ''} />
              <strong>⏱ รายชั่วโมง (ทบยอดจนชำระ)</strong>
              <span>ทบยอดตามชั่วโมงเรียนจริง จนกว่านักเรียนจะโอนชำระและครูยืนยันตัดยอด</span>
            </label>
            <label class="billing-toggle-card">
              <input type="radio" name="billing_mode" value="package" ${!hourly ? 'checked' : ''} />
              <strong>📦 รายคอร์ส / เหมาชั่วโมง</strong>
              <span>ซื้อชั่วโมงล่วงหน้าและหักชั่วโมงคงเหลือทีละคาบ</span>
            </label>
          </div>
        </div>
        <div id="courseHoursWrap" style="display:${hourly ? 'none' : 'block'}">${textfield('default_hours', 'จำนวนชั่วโมงในคอร์ส (ชม.)', 'number', `min="0.01" max="8999" step="any" value="${hourly ? '20' : safe(c.default_hours)}" ${hourly ? '' : 'required'} placeholder="เช่น 20"`)}</div>
        <div id="courseHourlyHint" class="note small" style="display:${hourly ? 'block' : 'none'};margin-bottom:12px">
          <b>⏱ โหมดรายชั่วโมง (ทบยอดอัตโนมัติ):</b> ระบบสะสมชั่วโมงค้างชำระทบไปเรื่อยๆ จนกว่านักเรียนจะโอนชำระและครูกดยืนยันตัดยอด
        </div>
        <div class="formfield"><label id="coursePriceLabel">${hourly ? 'อัตราค่าสอนต่อชั่วโมง (บาท/ชม.)' : 'ราคาคอร์ส / แพ็กเกจ (บาท)'}</label><input name="price" type="number" min="0" step="0.01" value="${safe(c.price ?? 0)}" required /></div>`
      ];
    }
    case 'newEnrollment': {
      const hasCourses = list('courses').length > 0;
      const coWithNew = `${co}<option value="__NEW__" ${!hasCourses ? 'selected' : ''}>＋ สร้างคอร์สใหม่พร้อมลงทะเบียนทันที…</option>`;
      return [
        'ลงคอร์สให้นักเรียน (เลือกคอร์สเดิม หรือสร้างคอร์สใหม่ที่นี่เลย)',
        `${selectfield('student_id', 'นักเรียน *', st)}
        <div class="formfield"><label>คอร์สเรียน *</label><select name="course_id" required>${coWithNew}</select></div>
        <div id="inlineNewCourseWrap" style="display:${hasCourses ? 'none' : 'block'};padding:10px 12px;border-radius:14px;background:#f5f9ff;border:1px dashed #8bb6f8;margin-bottom:12px">
          ${textfield('new_course_name', 'ชื่อคอร์สใหม่ที่จะสร้างทันที *', 'text', `${!hasCourses ? 'required' : ''} maxlength="160" placeholder="เช่น โอลิมปิกวิชาการ, ชีวะ A-Level"`)}
          <div class="formfield" style="margin-bottom:0"><label id="inlineCoursePriceLabel">อัตราค่าสอน (บาท/ชม.) หรือราคาคอร์ส</label><input name="new_course_price" type="number" min="0" step="0.01" value="500" /></div>
        </div>
        <div class="formfield" style="margin-bottom:4px">
          <label>รูปแบบการคิดค่าเรียน *</label>
          <div class="billing-toggle-grid">
            <label class="billing-toggle-card">
              <input type="radio" name="enroll_billing" value="hourly" />
              <strong>⏱ รายชั่วโมง (ทบยอดจนชำระ)</strong>
              <span>ไม่ต้องซื้อชั่วโมงล่วงหน้า · ทบยอดจนกว่านักเรียนจะชำระและครูยืนยันตัดยอด</span>
            </label>
            <label class="billing-toggle-card">
              <input type="radio" name="enroll_billing" value="package" checked />
              <strong>📦 รายคอร์ส / เหมาชั่วโมง</strong>
              <span>ระบุชั่วโมงที่ซื้อล่วงหน้า ระบบหักคงเหลือทีละคาบ</span>
            </label>
          </div>
        </div>
        <div id="enrollHoursWrap">${textfield('purchased_hours', 'ชั่วโมงที่ซื้อ (ชม.)', 'number', 'min="0.01" max="8999" step="any" value="20" required placeholder="เช่น 20"')}</div>
        <div id="enrollHourlyRateWrap" style="display:none">${textfield('custom_hourly_rate', 'อัตราค่าสอนเฉพาะนักเรียนคนนี้ (บาท/ชม.) *', 'number', 'min="0" max="900000" step="any" value="500" placeholder="เช่น 400 หรือ 500"')}</div>
        <div id="enrollHourlyHint" class="note small" style="display:none;margin-bottom:12px">
          <b>⏱ โหมดรายชั่วโมง (ตั้งราคารายบุคคล + ทบยอดอัตโนมัติ):</b> กำหนดราคาต่อชั่วโมงของน้องคนนี้ได้เลย เมื่อกดลงเวลาเรียน ระบบจะคำนวณค่าเรียนให้อัตโนมัติ พร้อมแจ้งยอด + PromptPay QR ทาง LINE และทบยอดต่อจนกว่าจะชำระและครูยืนยันตัดยอด
        </div>`
      ];
    }
    case 'editEnrollment': {
      const en = enrollment(arg);
      if (!en) return ['ไม่พบรายการลงทะเบียน', ''];
      const hourly = isHourlyEnrollment(en);
      const unpaid = unpaidHourlyHours(en);
      const studied = lifetimeStudiedHours(en);
      const stOpts = list('students')
        .map((s) => `<option value="${safe(s.id)}" ${s.id === en.student_id ? 'selected' : ''}>${safe(`${s.full_name} (${s.student_code})`)}</option>`)
        .join('');
      const coOpts = list('courses')
        .map((c) => {
          const lbl = isHourlyCourse(c)
            ? `${c.name} (⏱ รายชั่วโมง${Number(c.price || 0) > 0 ? ` · ฿${money(c.price)}/ชม.` : ''})`
            : `${c.name} (📦 รายคอร์ส ${formatHours(c.default_hours)} ชม.)`;
          return `<option value="${safe(c.id)}" ${c.id === en.course_id ? 'selected' : ''}>${safe(lbl)}</option>`;
        })
        .join('');
      return [
        `แก้ไขการลงคอร์ส: ${safe(student(en.student_id)?.full_name || 'นักเรียน')}`,
        `<input type="hidden" name="enrollment_id" value="${safe(en.id)}" />
        ${selectfield('student_id', 'นักเรียน', stOpts)}
        ${selectfield('course_id', 'คอร์สเรียน', coOpts)}
        <div class="formfield" style="margin-bottom:4px">
          <label>รูปแบบการคิดค่าเรียน *</label>
          <div class="billing-toggle-grid">
            <label class="billing-toggle-card">
              <input type="radio" name="enroll_billing" value="hourly" ${hourly ? 'checked' : ''} />
              <strong>⏱ รายชั่วโมง (ทบยอดจนชำระ)</strong>
              <span>ไม่ต้องซื้อชั่วโมงล่วงหน้า · ทบยอดจนกว่าจะชำระและครูยืนยันตัดยอด</span>
            </label>
            <label class="billing-toggle-card">
              <input type="radio" name="enroll_billing" value="package" ${!hourly ? 'checked' : ''} />
              <strong>📦 รายคอร์ส / เหมาชั่วโมง</strong>
              <span>ระบุชั่วโมงที่ซื้อล่วงหน้า ระบบหักคงเหลือทีละคาบ</span>
            </label>
          </div>
        </div>
        <div id="enrollHoursWrap" style="display:${hourly ? 'none' : 'block'}">
          ${textfield('purchased_hours', 'ชั่วโมงที่ซื้อทั้งหมด (ชม.)', 'number', `min="${Math.max(0.01, unpaid)}" max="8999" step="any" value="${hourly ? Math.max(20, unpaid || 20) : safe(en.purchased_hours)}" ${hourly ? '' : 'required'} placeholder="เช่น 20"`)}
          <div class="preset-row" style="margin:-6px 0 10px">
            <span class="muted xs">เติมชั่วโมงต่อคอร์สด่วน:</span>
            <button type="button" class="outline btnsmall" data-add-pkg-hrs="5">+5 ชม.</button>
            <button type="button" class="outline btnsmall" data-add-pkg-hrs="10">+10 ชม.</button>
            <button type="button" class="outline btnsmall" data-add-pkg-hrs="20">+20 ชม.</button>
          </div>
        </div>
        <div id="enrollHourlyRateWrap" style="display:${hourly ? 'block' : 'none'}">${textfield('custom_hourly_rate', 'อัตราค่าสอนเฉพาะนักเรียนคนนี้ (บาท/ชม.) *', 'number', `min="0" max="900000" step="any" value="${safe(hourlyRateOf(en))}" ${hourly ? 'required' : ''} placeholder="เช่น 400 หรือ 500"`)}</div>
        <div id="enrollHourlyHint" class="note small" style="display:${hourly ? 'block' : 'none'};margin-bottom:12px">
          <b>⏱ โหมดรายชั่วโมง (เรตเฉพาะบุคคล ฿${money(hourlyRateOf(en))}/ชม.):</b> ยอดทบค้างชำระปัจจุบัน <b>${formatHours(unpaid)} ชม. (฿${money(hourlyAccruedFee(en))})</b> · เรียนสะสมทั้งหมด ${formatHours(studied)} ชม.
        </div>`
      ];
    }
    case 'settleHourlyModal': {
      const en = enrollment(arg);
      if (!en) return ['ไม่พบรายการลงทะเบียน', ''];
      const stObj = student(en.student_id);
      const crObj = course(en.course_id);
      const unpaid = unpaidHourlyHours(en);
      const studied = lifetimeStudiedHours(en);
      const rate = hourlyRateOf(en);
      const fee = round(unpaid * rate);
      return [
        `✓ ยืนยันรับชำระ & ตัดยอดรายชั่วโมง`,
        `<input type="hidden" name="enrollment_id" value="${safe(en.id)}" />
        <input type="hidden" name="hourly_rate" value="${safe(rate)}" />
        <div class="reg-modal-summary" style="margin-bottom:12px">
          <div style="flex:1">
            <strong style="font-size:15px">${safe(stObj?.full_name || 'นักเรียน')}</strong> · ${pill('⏱ รายชั่วโมง', 'info')}
            <div class="muted small" style="margin-top:3px">คอร์ส: <b>${safe(crObj?.name || '–')}</b> · อัตรา ฿${money(rate)}/ชม.</div>
            <div style="margin-top:6px;font-size:13px">
              ยอดทบค้างชำระตอนนี้: <b style="color:var(--warn-ink)">${formatHours(unpaid)} ชม.</b>${fee > 0 ? ` (≈ <b>฿${money(fee)}</b>)` : ''} · เรียนสะสมรวม ${formatHours(studied)} ชม.
            </div>
          </div>
        </div>
        ${
          unpaid > 0
            ? `<div class="grid2">
                ${textfield('settle_hours', 'จำนวนชั่วโมงที่จะตัดยอด (ชม.) *', 'number', `min="0.01" max="${unpaid}" step="any" value="${unpaid}" required`)}
                ${textfield('settle_amount', 'ยอดเงินที่รับชำระจริง (บาท) *', 'number', `min="0" step="0.01" value="${fee}" required`)}
              </div>
              <div class="muted xs" style="margin:-6px 0 10px">หากนักเรียนจ่ายบางส่วน ให้แก้จำนวนชั่วโมงที่จะตัดยอด ระบบจะ<b>ทบยอดชั่วโมงที่เหลือไว้ต่อโดยอัตโนมัติ</b></div>
              ${textfield('settle_note', 'หมายเหตุ / เลขอ้างอิงสลิป (ไม่บังคับ)', 'text', 'maxlength="120" placeholder="เช่น โอนพร้อมเพย์แล้ว สลิปใน Drive"')}
              <label class="checkrow" style="margin-top:4px"><input type="checkbox" name="notify_line" value="1" checked /><span>บันทึกใบเสร็จ (ชำระแล้ว) และส่งการ์ดใบเสร็จเข้า LINE นักเรียนทันที</span></label>`
            : `<div class="notice"><strong>ชำระครบแล้ว!</strong> รายการนี้ไม่มียอดชั่วโมงทบค้างชำระในขณะนี้</div>`
        }`,
        unpaid <= 0
      ];
    }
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
    case 'newSession': {
      const tmr = dtBkk(new Date(Date.now() + 86400000)).slice(0, 10);
      const dayLabels = [[0, 'อา.'], [1, 'จ.'], [2, 'อ.'], [3, 'พ.'], [4, 'พฤ.'], [5, 'ศ.'], [6, 'ส.']];
      return [
        'สร้างคลาสเรียนใหม่',
        `${selectfield('course_id', 'คอร์สเรียน *', co)}${textfield('topic', 'บทเรียน / หัวข้อเพิ่มเติม (ไม่บังคับ — เว้นว่างจะใช้ชื่อคอร์ส)', 'text', 'maxlength="180" placeholder="เว้นว่างได้ หรือพิมพ์เช่น บทที่ 3 พันธุศาสตร์"')}<div class="formfield"><label>ประเภทการเรียน</label><select name="session_type" required><option value="individual">เรียนเดี่ยว</option><option value="group">เรียนกลุ่ม</option><option value="mixed">กลุ่ม + นักเรียนเดี่ยวเพิ่ม</option></select></div><div id="sessionAudiencePicker" class="formfield"></div><div class="grid2">${textfield('starts_at', 'เริ่มเรียนครั้งแรก (เวลาไทย)', 'datetime-local', `required value="${tmr}T18:00"`)}${textfield('ends_at', 'เลิกเรียนครั้งแรก (เวลาไทย)', 'datetime-local', `required value="${tmr}T19:30"`)}</div><div class="preset-row" style="margin:-6px 0 10px"><span class="muted xs">ระยะเวลาด่วน:</span><button type="button" class="outline btnsmall" data-sess-dur="60">1 ชม.</button><button type="button" class="outline btnsmall" data-sess-dur="90">1.5 ชม.</button><button type="button" class="outline btnsmall" data-sess-dur="120">2 ชม.</button><button type="button" class="outline btnsmall" data-sess-dur="180">3 ชม.</button></div><div class="recur-box"><div class="grid2"><div class="formfield" style="margin:0"><label>ความถี่การสอนซ้ำ</label><select name="repeat_mode"><option value="once">ครั้งเดียว (ไม่ซ้ำ)</option><option value="daily">✦ ทุกวัน (รายวัน)</option><option value="every2d">วันเว้นวัน (ทุก 2 วัน)</option><option value="weekdays">เฉพาะ จ.–ศ. (วันธรรมดา)</option><option value="custom_days">เลือกวันในสัปดาห์เอง (เช่น จ./พ./ศ.)</option><option value="weekly">ทุกสัปดาห์ (ทุก 7 วัน)</option><option value="biweekly">✦ สัปดาห์เว้นสัปดาห์ (ทุก 14 วัน)</option><option value="every3w">ทุก 3 สัปดาห์ (ทุก 21 วัน)</option><option value="monthly">ทุกเดือน (วันที่เดียวกัน)</option></select></div><div class="formfield" style="margin:0"><label>จำนวนครั้งที่สร้าง</label><input name="repeat_count" type="number" min="1" max="30" value="4" /></div></div><div id="recurCustomDaysWrap" style="display:none"><div class="xs muted" style="font-weight:700;margin-bottom:6px">เลือกวันเรียนในสัปดาห์:</div><div class="recur-days-row">${dayLabels.map(([dow, lbl]) => `<label class="recur-day-pill"><input type="checkbox" name="repeat_dow" value="${dow}" ${[1, 3, 5].includes(dow) ? 'checked' : ''} />${lbl}</label>`).join('')}</div></div><label class="checkrow" style="margin:0"><input type="checkbox" name="repeat_number" value="1" checked /><span>เติมเลขครั้งที่ต่อท้ายหัวข้ออัตโนมัติ (เช่น ครั้งที่ 1/4, 2/4…)</span></label><div id="recurPreviewBox" class="recur-preview"></div></div>${textfield('meeting_url', 'ลิงก์ห้องเรียนออนไลน์ (HTTPS · ไม่บังคับ)', 'url', 'placeholder="https://meet.google.com/..."')}<div class="note small">ระบบจะล็อกรายชื่อนักเรียนของทุกคลาสที่สร้าง เพื่อให้การแจ้งเตือนและการเช็กชื่อแม่นยำ</div>`
      ];
    }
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
    case 'editSession': {
      const se = session(arg);
      if (!se) return ['ไม่พบคลาสเรียน', ''];
      const coOpts = list('courses')
        .map((c) => `<option value="${safe(c.id)}" ${c.id === se.course_id ? 'selected' : ''}>${safe(c.name)}</option>`)
        .join('');
      return [
        `แก้ไขคลาสเรียน: ${safe(se.topic)}`,
        `<input type="hidden" name="session_id" value="${safe(se.id)}" />
        ${selectfield('course_id', 'คอร์สเรียน *', coOpts)}
        ${textfield('topic', 'หัวข้อคลาสเรียน *', 'text', `required maxlength="180" value="${safe(se.topic)}"`)}
        <div class="grid2">
          ${textfield('starts_at', 'เวลาเริ่มเรียน (เวลาไทย) *', 'datetime-local', `required value="${dtBkk(new Date(se.starts_at))}"`)}
          ${textfield('ends_at', 'เวลาเลิกเรียน (เวลาไทย) *', 'datetime-local', `required value="${dtBkk(new Date(se.ends_at))}"`)}
        </div>
        <div class="preset-row" style="margin:-6px 0 10px">
          <span class="muted xs">ปรับระยะเวลาด่วน:</span>
          <button type="button" class="outline btnsmall" data-sess-dur="60">1 ชม.</button>
          <button type="button" class="outline btnsmall" data-sess-dur="90">1.5 ชม.</button>
          <button type="button" class="outline btnsmall" data-sess-dur="120">2 ชม.</button>
          <button type="button" class="outline btnsmall" data-sess-dur="180">3 ชม.</button>
        </div>
        <div class="formfield">
          <label>สถานะคลาส</label>
          <select name="status">
            <option value="scheduled" ${se.status === 'scheduled' ? 'selected' : ''}>ตามกำหนด</option>
            <option value="completed" ${se.status === 'completed' ? 'selected' : ''}>จบแล้ว</option>
            <option value="cancelled" ${se.status === 'cancelled' ? 'selected' : ''}>ยกเลิก</option>
          </select>
        </div>
        ${textfield('meeting_url', 'ลิงก์ห้องเรียนออนไลน์ (HTTPS · ไม่บังคับ)', 'url', `value="${safe(se.meeting_url || '')}" placeholder="https://meet.google.com/..."`)}`
      ];
    }
    case 'editInvoice': {
      const inv = list('invoices').find((x) => x.id === arg);
      if (!inv) return ['ไม่พบรายการค่าเรียน', ''];
      const stOpts = list('students')
        .map((s) => `<option value="${safe(s.id)}" ${s.id === inv.student_id ? 'selected' : ''}>${safe(`${s.full_name} (${s.student_code})`)}</option>`)
        .join('');
      return [
        `แก้ไขรายการค่าเรียน: ${safe(student(inv.student_id)?.full_name || 'นักเรียน')}`,
        `<input type="hidden" name="invoice_id" value="${safe(inv.id)}" />
        ${selectfield('student_id', 'นักเรียน *', stOpts)}
        <div class="grid2">
          ${textfield('amount', 'ยอดเงิน (บาท) *', 'number', `min="0" step="any" required value="${safe(inv.amount ?? 0)}"`)}
          ${textfield('due_date', 'วันครบกำหนด *', 'date', `required value="${safe(inv.due_date || dtBkk().slice(0, 10))}"`)}
        </div>
        <div class="formfield">
          <label>สถานะการชำระเงิน</label>
          <select name="status">
            <option value="unpaid" ${inv.status === 'unpaid' ? 'selected' : ''}>รอชำระ</option>
            <option value="paid" ${inv.status === 'paid' ? 'selected' : ''}>ชำระแล้ว</option>
            <option value="void" ${inv.status === 'void' ? 'selected' : ''}>ยกเลิก</option>
          </select>
        </div>`
      ];
    }
    case 'editAnnouncement': {
      const ann = list('announcements').find((x) => x.id === arg);
      if (!ann) return ['ไม่พบประกาศ', ''];
      return [
        'แก้ไขประกาศ',
        `<input type="hidden" name="announcement_id" value="${safe(ann.id)}" />
        ${textfield('title', 'หัวข้อประกาศ *', 'text', `required maxlength="200" value="${safe(ann.title || '')}"`)}
        <div class="formfield"><label>รายละเอียด *</label><textarea name="body" required maxlength="3000" rows="5">${safe(ann.body || '')}</textarea></div>`
      ];
    }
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
                .map((e) => option(e.id, `${student(e.student_id)?.full_name || '–'} · ${enrollmentHoursBadge(e)}`))
                .join('')}</select></div><div class="formfield"><label>สถานะ</label><select name="status" id="attStatus"><option value="present">มาเรียน (หักชั่วโมง)</option><option value="excused">ลา (ไม่หักชั่วโมง)</option><option value="absent">ขาด (ไม่หักชั่วโมง)</option></select></div>${textfield('lesson_date', 'วันที่เรียนจริง', 'date', `required value="${localDate}"`)}<div id="clockFields" class="clock-fields"><div class="timepair">${textfield('checkin', 'เวลาเข้าเรียน', 'time', `required value="${inClock}"`)}${textfield('checkout', 'เวลาออกเรียน', 'time', `required value="${outClock}"`)}</div><div class="preset-row"><span class="muted xs">ระยะเวลาสำเร็จรูป:</span><button type="button" class="outline btnsmall" data-preset="60">1 ชม.</button><button type="button" class="outline btnsmall" data-preset="90">1.5 ชม.</button><button type="button" class="outline btnsmall" data-preset="120">2 ชม.</button></div><div class="duration-preview" id="hoursPreview" aria-live="polite"></div></div><input type="hidden" name="session_id" value="${safe(se.id)}"/><div class="note small">หากแก้ไขรายการเดิม ระบบปรับยอดชั่วโมงส่วนต่างอัตโนมัติ ไม่หักซ้ำ</div>`
            : '<div class="notice">ยังไม่มีนักเรียนที่ได้รับมอบหมายในคลาสนี้</div>'
        }`
      ];
    }
    case 'approveRegModal': {
      const reg = list('student_registrations').find((x) => x.id === arg);
      if (!reg) return ['ไม่พบคำขอลงทะเบียน', ''];
      const fullName = `${reg.first_name || ''} ${reg.last_name || ''}`.trim();
      const driveLink = reg.photo_drive_id ? `https://drive.google.com/file/d/${reg.photo_drive_id}/view` : '';
      const unlinkedStudents = list('students').filter((s) => !lineAccount(s.id));
      const needle = `${reg.first_name || ''} ${reg.last_name || ''} ${reg.nickname || ''}`.toLowerCase();
      const scored = unlinkedStudents.map((s) => {
        const hay = `${s.full_name || ''} ${s.nickname || ''} ${s.student_code || ''}`.toLowerCase();
        let score = 0;
        if (reg.first_name && hay.includes(String(reg.first_name).toLowerCase())) score += 3;
        if (reg.last_name && hay.includes(String(reg.last_name).toLowerCase())) score += 3;
        if (reg.nickname && hay.includes(String(reg.nickname).toLowerCase())) score += 2;
        if (s.nickname && needle.includes(String(s.nickname).toLowerCase())) score += 2;
        return { s, score };
      }).sort((a, b) => b.score - a.score);
      const suggested = scored[0]?.score > 0 ? scored[0].s : null;
      const defaultLinkMode = Boolean(suggested);
      const existingOpts = scored
        .map(({ s, score }) => {
          const ens = registrations(s.id);
          const summary = ens.length
            ? ens.map((e) => `${course(e.course_id)?.name || 'คอร์ส'} (${enrollmentHoursBadge(e)})`).join(', ')
            : 'ยังไม่มีคอร์ส';
          return `<option value="${safe(s.id)}" ${suggested?.id === s.id ? 'selected' : ''}>${score > 0 ? '✨ แนะนำ · ' : ''}${safe(s.full_name)} (${safe(s.student_code)}) — ${safe(summary)}</option>`;
        })
        .join('');
      return [
        `อนุมัตินักเรียน: ${safe(reg.nickname ? `น้อง${reg.nickname}` : fullName)}`,
        `<input type="hidden" name="registration_id" value="${safe(reg.id)}"/>
        <div class="reg-modal-summary">
          ${reg.photo_url ? `<img class="reg-admin-photo" src="${safe(reg.photo_url)}" alt="" />` : `<div class="reg-admin-photo">${safe((reg.nickname || 'A').slice(0, 2))}</div>`}
          <div>
            <strong>${safe(fullName)} ${reg.nickname ? `(น้อง${safe(reg.nickname)})` : ''}</strong>
            <div class="muted small">ชั้น ${safe(reg.grade_level || '–')} · ${safe(reg.school || '–')}</div>
            ${reg.preferred_note ? `<div class="xs" style="color:#1c4fa0;margin-top:3px">📝 ${safe(reg.preferred_note)}</div>` : ''}
            ${driveLink ? `<a class="xs" href="${safe(driveLink)}" target="_blank" rel="noopener">เปิดรูปเต็มใน Google Drive ↗</a>` : ''}
          </div>
        </div>
        ${
          unlinkedStudents.length
            ? `<div class="formfield" style="margin-top:12px;margin-bottom:6px">
                <label>เลือกรูปแบบการอนุมัติ</label>
                <div class="billing-toggle-grid">
                  <label class="billing-toggle-card">
                    <input type="radio" name="approve_mode" value="existing" ${defaultLinkMode ? 'checked' : ''} />
                    <strong>🔗 เชื่อมกับนักเรียนที่มีอยู่แล้ว</strong>
                    <span>ผูก LINE เข้าบัญชีที่ครูสร้างและลงเวลาเรียนไว้ก่อนแล้ว (ไม่สร้างชื่อซ้ำ)</span>
                  </label>
                  <label class="billing-toggle-card">
                    <input type="radio" name="approve_mode" value="new" ${!defaultLinkMode ? 'checked' : ''} />
                    <strong>＋ สร้างบัญชีนักเรียนใหม่</strong>
                    <span>สำหรับนักเรียนใหม่ที่ยังไม่มีรายชื่อในระบบ</span>
                  </label>
                </div>
              </div>
              <div id="approveExistingWrap" style="display:${defaultLinkMode ? 'block' : 'none'};padding:10px 12px;border-radius:14px;background:#eef6ff;border:1px solid #b9d7ff;margin-bottom:10px">
                <div class="formfield" style="margin-bottom:6px">
                  <label>เลือกนักเรียนเดิมที่จะเชื่อม LINE ด้วย (เฉพาะคนที่ยังไม่ผูก LINE) *</label>
                  <select name="existing_student_id">
                    <option value="">-- เลือกรายชื่อนักเรียนเดิม --</option>
                    ${existingOpts}
                  </select>
                </div>
                <label class="checkrow" style="margin:0"><input type="checkbox" name="include_summary" value="1" checked /><span>ส่งสรุปชั่วโมง/ยอดเรียนที่ลงไว้ก่อนหน้าไปพร้อมการ์ด LINE ทันที</span></label>
              </div>`
            : `<input type="hidden" name="approve_mode" value="new" />`
        }
        <div id="approveNewStudentWrap" style="display:${defaultLinkMode ? 'none' : 'block'}">
          <div class="grid2" style="margin-top:10px">
            ${textfield('student_code', 'รหัสนักเรียน (รันอัตโนมัติ · แก้ได้)', 'text', `maxlength="30" value="${safe(nextStudentCode())}"`)}
            ${textfield('purchased_hours', 'ชั่วโมงเรียนที่ลงทะเบียน', 'number', 'min="0" step="any" value="20" placeholder="20"')}
          </div>
          <div class="formfield">
            <label>เลือกคอร์สเรียน (หรือเว้นว่างเพื่อสร้างคอร์สใหม่ด้านล่าง)</label>
            <select name="course_id">
              <option value="">-- ยังไม่เลือกคอร์สเดิม / สร้างคอร์สใหม่ด้านล่าง --</option>
              ${co}
            </select>
          </div>
          ${textfield('new_course_name', 'หรือพิมพ์ชื่อคอร์สใหม่เพื่อสร้างทันที (ถ้ายังไม่มีในรายการ)', 'text', 'maxlength="120" placeholder="เช่น ชีววิทยา A-Level ตัวต่อตัว"')}
          <div style="margin:12px 0 6px;font-weight:700;font-size:13px;color:var(--ink)">📅 เพิ่มวัน-เวลาเรียนครั้งแรก (ไม่บังคับ)</div>
          <div class="grid2">
            ${textfield('first_session_topic', 'หัวข้อคาบแรก', 'text', 'maxlength="140" placeholder="เช่น ปูพื้นฐานเซลล์ & วางแผนสอบ"')}
            <div class="formfield"><label>ประเภทคลาส</label><select name="session_type"><option value="individual">เรียนเดี่ยว</option><option value="group">เรียนกลุ่ม</option><option value="mixed">กลุ่ม + เดี่ยว</option></select></div>
          </div>
          <div class="grid2">
            ${textfield('first_session_start', 'วัน-เวลาเริ่มเรียน', 'datetime-local', '')}
            ${textfield('first_session_end', 'วัน-เวลาเลิกเรียน', 'datetime-local', '')}
          </div>
          ${textfield('meeting_url', 'ลิงก์ห้องเรียนออนไลน์ (HTTPS ไม่บังคับ)', 'url', 'placeholder="https://meet.google.com/..."')}
        </div>
        ${textfield('welcome_note', 'ข้อความต้อนรับบนการ์ด LINE แจ้งอนุมัติ', 'text', 'maxlength="240" placeholder="ยินดีต้อนรับครับ ครูเชื่อมบัญชีและอัปเดตคอร์สให้เรียบร้อยแล้ว!"')}
        <label class="checkrow" style="margin-top:6px"><input type="checkbox" name="notify_line" value="1" checked /><span>ส่งการ์ด LINE แจ้งนักเรียนทันทีว่าอนุมัติแล้ว</span></label>`
      ];
    }
    case 'openInvoiceQr': {
      const inv = arg ? list('invoices').find((x) => String(x.id) === String(arg)) : null;
      const amt = inv ? Number(inv.amount || 0) : 0;
      const stuName = inv ? (student(inv.student_id)?.full_name || '') : '';
      const ppId = config.promptPayId || '1901001151577';
      const ppName = config.promptPayName || 'กวดวิชาชีววิทยา อาวริน';
      const ppPretty = ppId.length === 13 ? `${ppId.slice(0, 1)}-${ppId.slice(1, 5)}-${ppId.slice(5, 10)}-${ppId.slice(10, 12)}-${ppId.slice(12)}` : ppId;
      const svg = window.AWT_TOOLS?.renderQrSvg && window.AWT_TOOLS?.promptPayPayload
        ? window.AWT_TOOLS.renderQrSvg(window.AWT_TOOLS.promptPayPayload(ppId, amt), { size: 224, quiet: 2, fg: '#122854', bg: '#ffffff', ecLevel: 'H', logoUrl: './assets/icon-192.png' })
        : '';
      return [
        `📲 PromptPay QR · ${safe(ppName)}`,
        `<div style="display:grid;gap:12px;text-align:center">
          <div class="muted small">${stuName ? `สำหรับนักเรียน: <b>${safe(stuName)}</b> · ` : ''}พร้อมเพย์ <b>${safe(ppPretty)}</b></div>
          <div class="formfield" style="text-align:left;margin:0"><label>ยอดเงินบน QR (บาท — ใส่ 0 เพื่อสร้าง QR ไม่ล็อกยอด)</label><input id="mgrQrAmtInput" type="number" min="0" step="1" value="${amt}" /></div>
          <div id="mgrQrSvgBox" style="padding:14px;border-radius:20px;background:#ffffff;border:1.5px solid #e6cfa0;display:inline-grid;place-items:center;margin:0 auto">${svg}</div>
          <button type="button" class="line-cta" id="mgrDownloadQrBtn">บันทึกรูป PromptPay QR (PNG) ⬇</button>
        </div>`,
        true
      ];
    }
    case 'testAttendanceCardModal': {
      const linkedStudents = list('students').filter((s) => lineAccount(s.id));
      return [
        '🧪 ทดสอบยิงการ์ดสรุปลงเวลาเรียน (ไม่หักชั่วโมงจริง)',
        linkedStudents.length
          ? `<div class="formfield"><label>เลือกนักเรียนที่ผูก LINE แล้ว</label><select name="student_id" required>${linkedStudents.map((s) => option(s.id, `${s.full_name} (${s.student_code})`)).join('')}</select></div>${textfield('course_name', 'ชื่อคอร์สตัวอย่างบนการ์ด', 'text', 'value="ชีววิทยา A-Level (ทดสอบไม่หักชั่วโมง)" maxlength="80"')}<div class="notice">ระบบจะส่งการ์ดลงเวลาเรียนตัวอย่างเข้าแชท LINE ทันที โดยไม่หักชั่วโมงและไม่บันทึกลงฐานข้อมูล/Google Sheet</div>`
          : '<div class="notice">ยังไม่มีนักเรียนที่ผูกบัญชี LINE ในระบบ กรุณาอนุมัตินักเรียนหรือผูก LINE อย่างน้อย 1 คนก่อนครับ</div>'
      ];
    }
    default:
      return ['', ''];
  }
}

function syncBillingFormFields(syncFromCourse = false) {
  const f = document.getElementById('modalForm');
  if (!f) return;
  const kind = state.modal?.kind;
  const getRadioVal = (name, fallback) =>
    f.querySelector(`input[name="${name}"]:checked`)?.value || f.querySelector(`[name="${name}"]`)?.value || fallback;
  const setRadioVal = (name, val) => {
    const r = f.querySelector(`input[name="${name}"][value="${val}"]`);
    if (r) r.checked = true;
    const sel = f.querySelector(`select[name="${name}"]`);
    if (sel) sel.value = val;
  };
  f.querySelectorAll('.billing-toggle-card').forEach((card) => {
    const inp = card.querySelector('input[type="radio"]');
    card.classList.toggle('active', !!inp?.checked);
  });

  if (kind === 'newCourse' || kind === 'editCourse') {
    const mode = getRadioVal('billing_mode', 'hourly');
    const isHr = mode === 'hourly';
    const wrap = document.getElementById('courseHoursWrap');
    const hint = document.getElementById('courseHourlyHint');
    const lbl = document.getElementById('coursePriceLabel');
    const inp = f.querySelector('[name="default_hours"]');
    if (wrap) wrap.style.display = isHr ? 'none' : 'block';
    if (hint) hint.style.display = isHr ? 'block' : 'none';
    if (lbl) lbl.textContent = isHr ? 'อัตราค่าสอนต่อชั่วโมง (บาท/ชม.)' : 'ราคาคอร์ส / แพ็กเกจ (บาท)';
    if (inp) {
      inp.required = !isHr;
      if (!isHr && (!inp.value || Number(inp.value) >= 9000)) inp.value = '20';
    }
  } else if (kind === 'newEnrollment' || kind === 'editEnrollment') {
    const courseSel = f.querySelector('[name="course_id"]');
    const inp = f.querySelector('[name="purchased_hours"]');
    const isNewCourse = courseSel?.value === '__NEW__';
    const newWrap = document.getElementById('inlineNewCourseWrap');
    const newNameInp = f.querySelector('[name="new_course_name"]');
    if (newWrap) newWrap.style.display = isNewCourse ? 'block' : 'none';
    if (newNameInp) newNameInp.required = isNewCourse;

    const pickedCourse = !isNewCourse ? course(courseSel?.value) : null;
    if (syncFromCourse && pickedCourse) {
      const cHr = isHourlyCourse(pickedCourse);
      setRadioVal('enroll_billing', cHr ? 'hourly' : 'package');
      if (!cHr && inp && (!inp.value || Number(inp.value) >= 9000 || kind === 'newEnrollment')) {
        inp.value = String(pickedCourse.default_hours || 20);
      }
      f.querySelectorAll('.billing-toggle-card').forEach((card) => {
        const r = card.querySelector('input[type="radio"]');
        card.classList.toggle('active', !!r?.checked);
      });
    }
    const isHr = getRadioVal('enroll_billing', 'package') === 'hourly';
    const inlinePriceLbl = document.getElementById('inlineCoursePriceLabel');
    if (inlinePriceLbl) {
      inlinePriceLbl.textContent = isHr ? 'อัตราค่าสอนต่อชั่วโมง (บาท/ชม.)' : 'ราคาคอร์ส / แพ็กเกจ (บาท)';
    }
    const wrap = document.getElementById('enrollHoursWrap');
    const rateWrap = document.getElementById('enrollHourlyRateWrap');
    const rateInp = f.querySelector('[name="custom_hourly_rate"]');
    const hint = document.getElementById('enrollHourlyHint');
    if (wrap) wrap.style.display = isHr ? 'none' : 'block';
    if (rateWrap) rateWrap.style.display = isHr ? 'block' : 'none';
    if (rateInp) {
      rateInp.required = isHr;
      if (isHr && syncFromCourse) {
        const defaultRate = pickedCourse ? Number(pickedCourse.price || 0) : Number(f.querySelector('[name="new_course_price"]')?.value || 500);
        rateInp.value = String(defaultRate);
      }
    }
    if (hint) {
      hint.style.display = isHr ? 'block' : 'none';
      if (isHr && kind === 'newEnrollment') {
        const rate = Number(rateInp?.value ?? (pickedCourse ? pickedCourse.price : 0));
        hint.innerHTML = `<b>⏱ โหมดรายชั่วโมง (ตั้งราคารายบุคคล + ทบยอดอัตโนมัติ):</b> ${rate > 0 ? `อัตรา <b>฿${money(rate)}/ชม.</b> · ` : ''}เมื่อกดลงเวลา ระบบคำนวณยอด + ส่งแจ้งยอดพร้อม PromptPay QR ทาง LINE อัตโนมัติ และทบยอดต่อจนกว่าครูยืนยันตัดยอด`;
      }
    }
    if (inp) {
      inp.required = !isHr;
      if (!isHr && (!inp.value || Number(inp.value) >= 9000)) {
        inp.value = String(pickedCourse && !isHourlyCourse(pickedCourse) ? pickedCourse.default_hours : 20);
      }
    }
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

function formatUtcYmd(dt) {
  return `${dt.getUTCFullYear()}-${String(dt.getUTCMonth() + 1).padStart(2, '0')}-${String(dt.getUTCDate()).padStart(2, '0')}`;
}

function buildRecurringSlots(startsAt, endsAt, repeatMode, repeatCount, customDays = []) {
  const mode = repeatMode || 'once';
  const count = mode === 'once' ? 1 : Math.max(1, Math.min(30, Math.round(Number(repeatCount) || 1)));
  const ms = String(startsAt || '').match(/^(\d{4})-(\d{2})-(\d{2})T(\d{2}:\d{2})$/);
  const me = String(endsAt || '').match(/^(\d{4})-(\d{2})-(\d{2})T(\d{2}:\d{2})$/);
  if (!ms || !me) return [{ index: 1, total: 1, startsAt, endsAt }];

  const startClock = ms[4];
  const endClock = me[4];
  const baseStart = new Date(Date.UTC(Number(ms[1]), Number(ms[2]) - 1, Number(ms[3]), 12, 0, 0));
  const baseEnd = new Date(Date.UTC(Number(me[1]), Number(me[2]) - 1, Number(me[3]), 12, 0, 0));
  const daySpan = Math.max(0, Math.round((baseEnd - baseStart) / 86400000));

  const slots = [];
  if (mode === 'weekdays' || mode === 'custom_days') {
    const allowed = mode === 'weekdays' ? [1, 2, 3, 4, 5] : (customDays.length ? customDays : [baseStart.getUTCDay()]);
    const cur = new Date(baseStart.getTime());
    let guard = 0;
    while (slots.length < count && guard < 400) {
      if (allowed.includes(cur.getUTCDay())) {
        const endDt = new Date(cur.getTime() + daySpan * 86400000);
        slots.push({
          index: slots.length + 1,
          total: count,
          startsAt: `${formatUtcYmd(cur)}T${startClock}`,
          endsAt: `${formatUtcYmd(endDt)}T${endClock}`
        });
      }
      cur.setUTCDate(cur.getUTCDate() + 1);
      guard++;
    }
    return slots;
  }

  for (let i = 0; i < count; i++) {
    const sDt = new Date(baseStart.getTime());
    if (mode === 'daily') sDt.setUTCDate(sDt.getUTCDate() + i);
    else if (mode === 'every2d') sDt.setUTCDate(sDt.getUTCDate() + i * 2);
    else if (mode === 'weekly') sDt.setUTCDate(sDt.getUTCDate() + i * 7);
    else if (mode === 'biweekly') sDt.setUTCDate(sDt.getUTCDate() + i * 14);
    else if (mode === 'every3w') sDt.setUTCDate(sDt.getUTCDate() + i * 21);
    else if (mode === 'monthly') sDt.setUTCMonth(sDt.getUTCMonth() + i);
    const eDt = new Date(sDt.getTime() + daySpan * 86400000);
    slots.push({
      index: i + 1,
      total: count,
      startsAt: `${formatUtcYmd(sDt)}T${startClock}`,
      endsAt: `${formatUtcYmd(eDt)}T${endClock}`
    });
  }
  return slots;
}

function updateRecurPreview() {
  const f = document.getElementById('modalForm');
  const box = document.getElementById('recurPreviewBox');
  if (!f || !box) return;
  const mode = f.querySelector('[name="repeat_mode"]')?.value || 'once';
  const countInp = f.querySelector('[name="repeat_count"]');
  if (countInp) countInp.disabled = mode === 'once';
  const cdWrap = document.getElementById('recurCustomDaysWrap');
  if (cdWrap) cdWrap.style.display = mode === 'custom_days' ? 'block' : 'none';
  const pickedDays = [...f.querySelectorAll('[name="repeat_dow"]:checked')].map((x) => Number(x.value));
  const sVal = f.querySelector('[name="starts_at"]')?.value || '';
  const eVal = f.querySelector('[name="ends_at"]')?.value || '';
  const slots = buildRecurringSlots(sVal, eVal, mode, countInp?.value || 4, pickedDays);
  const labels = {
    once: 'สร้างครั้งเดียว',
    daily: 'ทุกวัน (รายวัน)',
    every2d: 'วันเว้นวัน (ทุก 2 วัน)',
    weekdays: 'เฉพาะวัน จ.–ศ.',
    custom_days: 'เลือกวันในสัปดาห์เอง',
    weekly: 'ทุกสัปดาห์ (ห่างทุก 7 วัน)',
    biweekly: 'สัปดาห์เว้นสัปดาห์ (ห่างทุก 14 วัน)',
    every3w: 'ทุก 3 สัปดาห์ (ห่างทุก 21 วัน)',
    monthly: 'ทุกเดือน (วันที่เดียวกัน)'
  };
  const fmtChip = (sl) => {
    const dt = new Date(withThaiOffset(sl.startsAt));
    if (Number.isNaN(dt.getTime())) return sl.startsAt;
    const dStr = new Intl.DateTimeFormat('th-TH', { timeZone: 'Asia/Bangkok', weekday: 'short', day: 'numeric', month: 'short' }).format(dt);
    return `${sl.index}. ${dStr} (${sl.startsAt.slice(11)}–${sl.endsAt.slice(11)})`;
  };
  box.innerHTML = `
    <div style="font-size:12px;font-weight:700;color:#143c82">📅 พรีวิววันเรียน: ${labels[mode] || mode} · ทั้งหมด ${slots.length} คลาส</div>
    <div class="recur-preview-chips">${slots.map((sl) => `<span class="recur-date-chip">${safe(fmtChip(sl))}</span>`).join('')}</div>`;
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
  const hrsVal = Math.round((diff / 60) * 100) / 100;
  const pickedEn = enrollment(f.querySelector('[name="enrollment_id"]')?.value);
  if (Number.isFinite(diff) && diff > 0 && diff <= 960) {
    if (pickedEn && isHourlyEnrollment(pickedEn)) {
      const r = hourlyRateOf(pickedEn);
      const sessFee = round(hrsVal * r);
      const newTotFee = round((unpaidHourlyHours(pickedEn) + hrsVal) * r);
      preview.textContent = r > 0
        ? `⏱ รายชั่วโมง ${hrsVal.toLocaleString('th-TH')} ชม. × ฿${money(r)} = ฿${money(sessFee)} · ยอดทบรอชำระใหม่ ฿${money(newTotFee)}${nextDay ? ' (เวลาออกวันถัดไป)' : ''}`
        : `⏱ รายชั่วโมง: ${hrsVal.toLocaleString('th-TH')} ชั่วโมง${nextDay ? ' (เวลาออกวันถัดไป)' : ''}`;
    } else {
      preview.textContent = `ระยะเวลาที่จะหัก: ${hrsVal.toLocaleString('th-TH')} ชั่วโมง${nextDay ? ' (เวลาออกวันถัดไป)' : ''}`;
    }
  } else {
    preview.textContent = 'กรุณาเลือกเวลาที่ถูกต้อง (สูงสุด 16 ชม.)';
  }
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
      : kind === 'settleHourlyModal'
      ? '✓ ยืนยันรับชำระ & ตัดยอดทันที'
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
      const fn = String(v.first_name || '').trim();
      const ln = String(v.last_name || '').trim();
      const full = String(v.full_name || '').trim() || `${fn} ${ln}`.trim();
      if (!full) throw new Error('กรุณากรอกชื่อ-นามสกุลนักเรียน');
      let autoCode = String(v.student_code || '').trim();
      if (!autoCode) {
        const existing = list('students').map((s) => String(s.student_code || '').trim()).filter(Boolean);
        let prefix = `AW-${String((new Date().getFullYear() + 543) % 100)}`, maxNum = 0, padLen = 2;
        for (const c of existing) { const m = c.match(/^([A-Za-z-]+?)(\d+)$/); if (m && Number(m[2]) >= maxNum) { maxNum = Number(m[2]); prefix = m[1]; padLen = Math.max(2, m[2].length); } }
        autoCode = `${prefix}${String(maxNum + 1).padStart(padLen, '0')}`;
      }
      await insertRow('students', {
        student_code: autoCode,
        full_name: full,
        first_name: fn || null,
        last_name: ln || null,
        nickname: String(v.nickname || '').trim() || null,
        grade_level: String(v.grade_level || '').trim() || null,
        school: String(v.school || '').trim() || null
      });
    } else if (kind === 'editStudentModal') {
      const fn = String(v.first_name || '').trim();
      const ln = String(v.last_name || '').trim();
      const full = String(v.full_name || '').trim() || `${fn} ${ln}`.trim();
      if (!v.student_code?.trim() || !full) throw new Error('กรุณากรอกรหัสและชื่อ-นามสกุลนักเรียน');
      const patch = {
        student_code: v.student_code.trim(),
        full_name: full,
        first_name: fn || null,
        last_name: ln || null,
        nickname: String(v.nickname || '').trim() || null,
        grade_level: String(v.grade_level || '').trim() || null,
        school: String(v.school || '').trim() || null
      };
      const photoFile = form.querySelector('#editStudentPhotoInput')?.files?.[0];
      if (photoFile) {
        const compressed = await new Promise((resolve, reject) => {
          const reader = new FileReader();
          reader.onerror = () => reject(new Error('อ่านไฟล์รูปไม่สำเร็จ'));
          reader.onload = () => {
            const img = new Image();
            img.onerror = () => reject(new Error('ไฟล์รูปภาพไม่ถูกต้อง'));
            img.onload = () => {
              const sc = Math.min(1, 800 / Math.max(img.width || 1, img.height || 1));
              const cv = document.createElement('canvas');
              cv.width = Math.max(1, Math.round(img.width * sc));
              cv.height = Math.max(1, Math.round(img.height * sc));
              cv.getContext('2d').drawImage(img, 0, 0, cv.width, cv.height);
              const dataUrl = cv.toDataURL('image/jpeg', 0.82);
              resolve({ dataUrl, base64: dataUrl.split(',')[1] || '' });
            };
            img.src = reader.result;
          };
          reader.readAsDataURL(photoFile);
        });
        let uploaded = false;
        try {
          const up = await fetch('/api/exam-sheets', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              action: 'upload-student-photo',
              base64: compressed.base64,
              mimeType: 'image/jpeg',
              fileName: `${patch.nickname || patch.student_code}_${patch.full_name}`,
              fullName: patch.full_name,
              nickname: patch.nickname || '',
              gradeLevel: patch.grade_level || '',
              school: patch.school || ''
            })
          }).then((r) => r.json());
          if (up?.ok && up.fileId) {
            patch.photo_url = up.photoUrl;
            patch.photo_drive_id = up.fileId;
            uploaded = true;
          }
        } catch (_) {}
        if (!uploaded && compressed.dataUrl.length <= 220000) {
          patch.photo_url = compressed.dataUrl;
        }
      }
      await updateRow('students', v.student_id, patch);
      state.modal = null;
      await refresh();
      toast('บันทึกการแก้ไขข้อมูลนักเรียนเรียบร้อยแล้ว ✦');
      return;
    } else if (kind === 'newCourse') {
      const isHr = v.billing_mode === 'hourly';
      const hrs = isHr ? HOURLY_SENTINEL : Number(v.default_hours);
      if (!v.name?.trim()) throw new Error('กรุณากรอกชื่อคอร์สเรียน');
      if (!isHr && !(hrs > 0 && hrs < 9000)) throw new Error('กรุณากรอกจำนวนชั่วโมงในคอร์สให้ถูกต้อง');
      const { data: createdCourse, error: cErr } = await state.db
        .from('courses')
        .insert({ organization_id: orgId(), name: v.name.trim(), default_hours: hrs, price: Number(v.price || 0) })
        .select('id')
        .single();
      if (cErr) throw cErr;
      const initStudentIds = [...form.querySelectorAll('[name="init_students"]:checked')].map((el) => el.value).filter(Boolean);
      if (createdCourse?.id && initStudentIds.length) {
        const initEnHrs = isHr ? encodeHourlyHours(v.price) : hrs;
        const rowsToInsert = initStudentIds.map((sid) => ({
          organization_id: orgId(),
          student_id: sid,
          course_id: createdCourse.id,
          purchased_hours: initEnHrs
        }));
        const { error: enErr } = await state.db.from('enrollments').insert(rowsToInsert);
        if (enErr) throw enErr;
      }
      state.modal = null;
      await refresh();
      toast(
        initStudentIds.length
          ? `สร้างคอร์ส "${v.name.trim()}" (${isHr ? 'รายชั่วโมง · ทบยอด' : `รายคอร์ส ${formatHours(hrs)} ชม.`}) และลงทะเบียนนักเรียน ${initStudentIds.length} คนเรียบร้อยแล้ว ✦`
          : `สร้างคอร์ส "${v.name.trim()}" (${isHr ? 'รายชั่วโมง · ทบยอด' : `รายคอร์ส ${formatHours(hrs)} ชม.`}) เรียบร้อยแล้ว ✦`
      );
      return;
    } else if (kind === 'editCourse') {
      const isHr = v.billing_mode === 'hourly';
      const hrs = isHr ? HOURLY_SENTINEL : Number(v.default_hours);
      if (!v.name?.trim()) throw new Error('กรุณากรอกชื่อคอร์สเรียน');
      if (!isHr && !(hrs > 0 && hrs < 9000)) throw new Error('กรุณากรอกจำนวนชั่วโมงในคอร์สให้ถูกต้อง');
      await updateRow('courses', v.course_id, {
        name: v.name.trim(),
        default_hours: hrs,
        price: Number(v.price || 0)
      });
      state.modal = null;
      await refresh();
      toast('บันทึกการแก้ไขคอร์สเรียนเรียบร้อยแล้ว ✦');
      return;
    } else if (kind === 'newEnrollment') {
      if (!v.student_id) throw new Error('กรุณาเลือกนักเรียนก่อน');
      const isHr = v.enroll_billing === 'hourly';
      const customRate = isHr ? Number(v.custom_hourly_rate ?? 0) : 0;
      const hrs = isHr ? encodeHourlyHours(customRate) : Number(v.purchased_hours);
      if (!isHr && !(hrs > 0 && hrs < 9000)) throw new Error('กรุณากรอกชั่วโมงที่ซื้อให้ถูกต้อง');
      if (isHr && !(customRate >= 0 && customRate <= 900000)) throw new Error('กรุณากรอกอัตราค่าสอนต่อชั่วโมงให้ถูกต้อง');
      let courseId = v.course_id;
      if (courseId === '__NEW__') {
        const cname = String(v.new_course_name || '').trim();
        if (!cname) throw new Error('กรุณากรอกชื่อคอร์สใหม่');
        const { data: newC, error: ncErr } = await state.db
          .from('courses')
          .insert({
            organization_id: orgId(),
            name: cname,
            default_hours: isHr ? HOURLY_SENTINEL : hrs,
            price: isHr ? customRate : Number(v.new_course_price || 0)
          })
          .select('id')
          .single();
        if (ncErr) throw ncErr;
        courseId = newC.id;
      }
      if (!courseId) throw new Error('กรุณาเลือกคอร์สเรียนหรือสร้างคอร์สใหม่');
      await insertRow('enrollments', {
        student_id: v.student_id,
        course_id: courseId,
        purchased_hours: hrs
      });
    } else if (kind === 'editEnrollment') {
      if (!v.enrollment_id || !v.student_id || !v.course_id) throw new Error('ข้อมูลการลงทะเบียนไม่ครบถ้วน');
      const isHr = v.enroll_billing === 'hourly';
      const customRate = isHr ? Number(v.custom_hourly_rate ?? 0) : 0;
      const hrs = isHr ? encodeHourlyHours(customRate) : Number(v.purchased_hours);
      if (!isHr && !(hrs > 0 && hrs < 9000)) throw new Error('กรุณากรอกชั่วโมงที่ซื้อให้ถูกต้อง');
      if (isHr && !(customRate >= 0 && customRate <= 900000)) throw new Error('กรุณากรอกอัตราค่าสอนต่อชั่วโมงให้ถูกต้อง');
      await updateRow('enrollments', v.enrollment_id, {
        student_id: v.student_id,
        course_id: v.course_id,
        purchased_hours: hrs
      });
      state.modal = null;
      await refresh(['enrollments', 'hour_transactions']);
      toast(
        isHr
          ? `บันทึกเรตรายชั่วโมงเฉพาะบุคคล ฿${money(customRate)}/ชม. เรียบร้อยแล้ว ✦`
          : 'บันทึกการแก้ไขการลงทะเบียนเรียบร้อยแล้ว ✦'
      );
      return;
    } else if (kind === 'settleHourlyModal') {
      const settleHours = Number(v.settle_hours || 0);
      const settleAmount = Number(v.settle_amount || 0);
      if (!(settleHours > 0)) throw new Error('กรุณาระบุจำนวนชั่วโมงที่จะตัดยอด');
      const enId = v.enrollment_id;
      const enObj = enrollment(enId);
      const notifyLine = Boolean(form.querySelector('[name="notify_line"]')?.checked);
      const noteText = String(v.settle_note || '').trim();

      // Instant optimistic UI update so teacher sees status change immediately (0 ms)
      const optTxId = 'opt_tx_' + Date.now();
      const optInvId = 'opt_inv_' + Date.now();
      state.items.hour_transactions = [
        ...(state.items.hour_transactions || []),
        { id: optTxId, enrollment_id: enId, delta_hours: settleHours, reason: 'hourly_settlement (optimistic)' }
      ];
      if (enObj && settleAmount > 0) {
        state.items.invoices = [
          { id: optInvId, student_id: enObj.student_id, amount: settleAmount, due_date: dtBkk().slice(0, 10), status: 'paid' },
          ...(state.items.invoices || [])
        ];
      }
      state.modal = null;
      render();
      toast('กำลังบันทึกการตัดยอดและส่งการ์ดยืนยันเข้า LINE…');

      try {
        const r = await lineAdminRequest({
          action: 'settle-hourly',
          enrollmentId: enId,
          settleHours,
          amount: settleAmount,
          note: noteText,
          notifyLine
        });
        await refresh(['hour_transactions', 'invoices']);
        toast(
          `✓ ตัดยอดรายชั่วโมง ${formatHours(r.settledHours)} ชม. (฿${money(r.amount)}) เรียบร้อย${r.remainingUnpaid > 0 ? ` · คงเหลือยอดทบ ${formatHours(r.remainingUnpaid)} ชม.` : ' · ยอดทบเป็น 0 แล้ว'}${r.lineNotified ? ' · ส่งการ์ดยืนยัน + ปุ่มใบเสร็จเข้า LINE แล้ว' : ''}`
        );
      } catch (err) {
        // Rollback optimistic entries on error
        state.items.hour_transactions = (state.items.hour_transactions || []).filter((t) => t.id !== optTxId);
        state.items.invoices = (state.items.invoices || []).filter((inv) => inv.id !== optInvId);
        render();
        toast(`ตัดยอดไม่สำเร็จ: ${err.message || 'ตรวจสอบข้อมูล'}`, true);
      }
      return;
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
      const repeatMode = v.repeat_mode || 'once';
      const pickedDays = [...form.querySelectorAll('[name="repeat_dow"]:checked')].map((x) => Number(x.value));
      const slots = buildRecurringSlots(v.starts_at, v.ends_at, repeatMode, v.repeat_count || 1, pickedDays);
      const addNum = Boolean(form.querySelector('[name="repeat_number"]')?.checked) && slots.length > 1;
      const baseTopic = String(v.topic || '').trim() || course(v.course_id)?.name || 'คลาสเรียน';
      for (const sl of slots) {
        const { error } = await state.db.rpc('create_scheduled_session', {
          p_course_id: v.course_id,
          p_topic: addNum ? `${baseTopic} (ครั้งที่ ${sl.index}/${sl.total})` : baseTopic,
          p_starts_at: withThaiOffset(sl.startsAt),
          p_ends_at: withThaiOffset(sl.endsAt),
          p_meeting_url: v.meeting_url || null,
          p_session_type: v.session_type,
          p_group_id: v.session_type === 'individual' ? null : v.group_id,
          p_enrollment_ids: ids
        });
        if (error) throw error;
      }
      state.modal = null;
      await refresh();
      const modeNames = { daily: 'แบบรายวัน', every2d: 'แบบวันเว้นวัน', weekdays: 'แบบ จ.–ศ.', custom_days: 'แบบเลือกวันเอง', weekly: 'แบบทุกสัปดาห์', biweekly: 'แบบสัปดาห์เว้นสัปดาห์', every3w: 'แบบทุก 3 สัปดาห์', monthly: 'แบบรายเดือน' };
      const modeLabel = modeNames[repeatMode] || '';
      toast(slots.length > 1 ? `✓ สร้างตารางเรียน${modeLabel}สำเร็จ ${slots.length} คลาสแล้ว!` : 'สร้างคลาสเรียนใหม่ลง Supabase สำเร็จ');
      return;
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
          hours: Number(data.recorded_hours ?? data.hours ?? 0),
          remainingHours: Number(data.remaining_hours ?? ''),
          note: seObj ? kindName(seObj) : ''
        });
        if (shRes?.storage === 'google-sheets') sheetNote = ' · บันทึกลง Google Sheet แล้ว';
      }
      const refreshedEn = enrollment(v.enrollment_id);
      const isHrAtt = refreshedEn && isHourlyEnrollment(refreshedEn);
      const recHrs = Number(data.recorded_hours ?? data.hours ?? 0);
      const hrRate = isHrAtt ? hourlyRateOf(refreshedEn) : 0;
      const sessBaht = isHrAtt ? round(recHrs * hrRate) : 0;
      const totBaht = isHrAtt ? hourlyAccruedFee(refreshedEn) : 0;
      toast(
        isHrAtt
          ? `บันทึกเวลา ${formatHours(recHrs)} ชม.${sessBaht > 0 ? ` (= ฿${money(sessBaht)})` : ''} • ยอดทบรอชำระ ${formatHours(unpaidHourlyHours(refreshedEn))} ชม.${totBaht > 0 ? ` (฿${money(totBaht)})` : ''}${sheetNote}\n${notificationMessage}`
          : `บันทึกเวลา ${formatHours(recHrs)} ชม. • คงเหลือ ${formatHours(data.remaining_hours)} ชม.${sheetNote}\n${notificationMessage}`,
        warn ? 'warn' : false
      );
      return;
    } else if (kind === 'approveRegModal') {
      const linkMode = v.approve_mode === 'existing';
      if (linkMode && !v.existing_student_id) {
        throw new Error('กรุณาเลือกรายชื่อนักเรียนเดิมที่ต้องการเชื่อม LINE ครับ');
      }
      const r = await lineAdminRequest({
        action: 'approve-registration',
        registrationId: v.registration_id,
        existingStudentId: linkMode ? v.existing_student_id : '',
        includeSummary: linkMode ? Boolean(form.querySelector('[name="include_summary"]')?.checked) : false,
        studentCode: linkMode ? '' : v.student_code || '',
        courseId: linkMode ? '' : v.course_id || '',
        newCourseName: linkMode ? '' : v.new_course_name || '',
        purchasedHours: linkMode ? 0 : Number(v.purchased_hours || 0),
        firstSessionTopic: linkMode ? '' : v.first_session_topic || '',
        sessionType: v.session_type || 'individual',
        firstSessionStart: !linkMode && v.first_session_start ? withThaiOffset(v.first_session_start) : '',
        firstSessionEnd: !linkMode && v.first_session_end ? withThaiOffset(v.first_session_end) : '',
        meetingUrl: linkMode ? '' : v.meeting_url || '',
        welcomeNote: v.welcome_note || '',
        notifyLine: Boolean(form.querySelector('[name="notify_line"]')?.checked)
      });
      state.modal = null;
      await refresh();
      const lineMsg = r.lineNotified
        ? ' · ส่งการ์ด LINE แจ้งนักเรียนแล้ว ✦'
        : r.lineError
        ? ` · (${r.lineError})`
        : '';
      toast(
        `${r.linkedExisting ? '🔗 เชื่อม LINE เข้าบัญชีเดิม' : 'อนุมัตินักเรียน'} ${r.student?.full_name || ''} สำเร็จ${lineMsg}`,
        r.lineError ? 'warn' : false
      );
      return;
    } else if (kind === 'editSession') {
      const startsAt = withThaiOffset(v.starts_at);
      const endsAt = withThaiOffset(v.ends_at);
      if (new Date(endsAt) <= new Date(startsAt)) throw new Error('เวลาเลิกเรียนต้องอยู่หลังเวลาเริ่มเรียน');
      const meetUrl = String(v.meeting_url || '').trim();
      if (meetUrl && !validLink(meetUrl)) throw new Error('ลิงก์ห้องเรียนต้องขึ้นต้นด้วย https://');
      const patch = {
        course_id: v.course_id,
        topic: String(v.topic || '').trim(),
        starts_at: startsAt,
        ends_at: endsAt,
        status: v.status || 'scheduled',
        meeting_url: meetUrl || null
      };
      const cur = session(v.session_id);
      if (cur) Object.assign(cur, patch);
      state.modal = null;
      render();
      await updateRow('class_sessions', v.session_id, patch);
      refresh(['class_sessions']).catch(() => {});
      toast('✓ บันทึกการแก้ไขคลาสเรียนเรียบร้อยแล้ว');
      return;
    } else if (kind === 'editInvoice') {
      const patch = {
        student_id: v.student_id,
        amount: Number(v.amount || 0),
        due_date: v.due_date,
        status: v.status || 'unpaid'
      };
      const cur = list('invoices').find((x) => x.id === v.invoice_id);
      if (cur) Object.assign(cur, patch);
      state.modal = null;
      render();
      await updateRow('invoices', v.invoice_id, patch);
      refresh(['invoices']).catch(() => {});
      toast('✓ บันทึกการแก้ไขรายการค่าเรียนเรียบร้อยแล้ว');
      return;
    } else if (kind === 'editAnnouncement') {
      const patch = { title: String(v.title || '').trim(), body: String(v.body || '').trim() };
      const cur = list('announcements').find((x) => x.id === v.announcement_id);
      if (cur) Object.assign(cur, patch);
      state.modal = null;
      render();
      await updateRow('announcements', v.announcement_id, patch);
      refresh(['announcements']).catch(() => {});
      toast('✓ บันทึกการแก้ไขประกาศเรียบร้อยแล้ว');
      return;
    } else if (kind === 'testAttendanceCardModal') {
      if (!v.student_id) throw new Error('ยังไม่มีนักเรียนที่ผูก LINE');
      await lineAdminRequest({
        action: 'test-attendance-card',
        studentId: v.student_id,
        courseName: v.course_name || ''
      });
      state.modal = null;
      toast('🧪 ส่งการ์ดทดสอบลงเวลาเรียนเข้า LINE แล้ว (ไม่หักชั่วโมงจริง)');
      render();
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
      toast('กำลังส่งการ์ดสรุปการเรียนเข้า LINE…');
      const r = await lineAdminRequest({
        action: 'attendance-notify',
        enrollmentId: attendance.enrollment_id,
        sessionId: attendance.session_id
      });
      fetchLineMeta().catch(() => {});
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
      toast('กำลังส่งการ์ดเข้า LINE…');
      const r = await lineAdminRequest({ action: 'invoice-notify', invoiceId: id });
      fetchLineMeta().catch(() => {});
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
        'editCourse',
        'newEnrollment',
        'editEnrollment',
        'settleHourlyModal',
        'newGroup',
        'editGroup',
        'newSession',
        'editSession',
        'newLeave',
        'newInvoice',
        'editInvoice',
        'newAnnouncement',
        'editAnnouncement',
        'attendanceFor'
      ].includes(name)
    ) {
      state.modal = { kind: name, id };
      render();
      return;
    }
    if (name === 'copyStudentPortalInvite') {
      const s = student(id);
      if (!s) throw new Error('ไม่พบนักเรียน');
      const portalUrl = `${window.location.origin}/`;
      const msg = `สวัสดีครับน้อง${s.nickname || s.full_name} ✦ ครูสร้างบัญชีและลงข้อมูลการเรียนไว้ให้แล้ว (${s.student_code})\nกดลิงก์นี้แล้วล็อกอินด้วย LINE เพื่อเชื่อมบัญชีและดูชั่วโมงเรียนได้เลยครับ:\n${portalUrl}`;
      try {
        await navigator.clipboard.writeText(msg);
        toast(`📋 คัดลอกข้อความพร้อมลิงก์ชวนเข้า LINE ของ ${s.full_name} แล้ว — วางส่งในแชท LINE ได้เลยครับ`);
      } catch (_) {
        window.prompt('คัดลอกข้อความนี้ส่งให้นักเรียนทาง LINE:', msg);
      }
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
      syncBillingFormFields(true);
      return;
    }
    if (name === 'billHourlyEnrollment') {
      const en = enrollment(id);
      if (!en) throw new Error('ไม่พบรายการลงทะเบียน');
      const fee = hourlyAccruedFee(en);
      state.modal = { kind: 'newInvoice', id };
      render();
      const stSel = document.querySelector('#modalForm [name="student_id"]');
      const amtInp = document.querySelector('#modalForm [name="amount"]');
      if (stSel) stSel.value = en.student_id;
      if (amtInp) amtInp.value = fee > 0 ? String(fee) : '';
      toast(
        fee > 0
          ? `คำนวณยอดสะสม ${formatHours(usedHours(en))} ชม. = ฿${money(fee)} แล้ว — กดบันทึกเพื่อสร้างบิลและเปิด PromptPay QR`
          : `เรียนสะสม ${formatHours(usedHours(en))} ชม. — กรอกยอดเงินที่ต้องการเรียกเก็บแล้วกดบันทึกได้เลย`,
        fee > 0 ? false : 'warn'
      );
      return;
    }
    if (name === 'paidInvoice') {
      const invObj = list('invoices').find((x) => x.id === id);
      if (!invObj) return;
      const stuHourlyUnpaid = registrations(invObj.student_id).filter((e) => isHourlyEnrollment(e) && unpaidHourlyHours(e) > 0);
      if (stuHourlyUnpaid.length) {
        const totalHrs = round(stuHourlyUnpaid.reduce((s, e) => s + unpaidHourlyHours(e), 0));
        if (!confirm(`ยืนยันว่าได้รับค่าเรียนจริงแล้ว และตัดยอดทบรายชั่วโมง (${formatHours(totalHrs)} ชม.) พร้อมส่งการ์ดยืนยันที่มีปุ่มเปิดใบเสร็จทาง LINE?`)) return;

        // Instant optimistic UI update
        const prevStatus = invObj.status;
        invObj.status = 'paid';
        const optTxIds = [];
        const settlePlan = stuHourlyUnpaid.map((en) => {
          const hrs = unpaidHourlyHours(en);
          const tid = 'opt_tx_' + Date.now() + '_' + Math.random().toString(36).slice(2, 6);
          optTxIds.push(tid);
          state.items.hour_transactions = [
            ...(state.items.hour_transactions || []),
            { id: tid, enrollment_id: en.id, delta_hours: hrs, reason: 'hourly_settlement (optimistic)' }
          ];
          return { en, hrs };
        });
        render();
        toast('✓ อัปเดตสถานะชำระแล้ว · กำลังตัดยอดและส่งการ์ด LINE…');

        try {
          await Promise.all(
            settlePlan.map(({ en, hrs }, idx) =>
              lineAdminRequest({
                action: 'settle-hourly',
                enrollmentId: en.id,
                settleHours: hrs,
                amount: Number(invObj.amount || 0),
                invoiceId: invObj.id,
                notifyLine: idx === 0
              })
            )
          );
          await refresh(['invoices', 'hour_transactions']);
          toast(`✓ ยืนยันรับชำระและตัดยอดทบรายชั่วโมง ${formatHours(totalHrs)} ชม. พร้อมส่งปุ่มเปิดใบเสร็จเข้า LINE แล้ว`);
        } catch (err) {
          invObj.status = prevStatus;
          state.items.hour_transactions = (state.items.hour_transactions || []).filter((t) => !optTxIds.includes(t.id));
          render();
          toast(`บันทึกไม่สำเร็จ: ${err.message || 'ตรวจสอบข้อมูล'}`, true);
        }
        return;
      }

      if (!confirm('ยืนยันว่าได้รับค่าเรียนจริงแล้ว และส่งการ์ดยืนยันพร้อมปุ่มเปิดใบเสร็จทาง LINE?')) return;
      // Instant optimistic UI update (0 ms)
      const prevStatus = invObj.status;
      invObj.status = 'paid';
      render();
      toast('✓ ยืนยันรับชำระแล้ว · กำลังส่งการ์ดพร้อมปุ่มใบเสร็จทาง LINE…');
      try {
        await updateRow('invoices', id, { status: 'paid' });
        refresh(['invoices']).catch(() => {});
        try {
          const r = await lineAdminRequest({ action: 'invoice-notify', invoiceId: id, mode: 'confirm' });
          toast(`✓ บันทึกชำระแล้ว · ${r.message || ''}`, r.notification === 'not_linked' ? 'warn' : false);
        } catch {
          toast('✓ บันทึกว่าชำระเงินแล้ว');
        }
      } catch (err) {
        invObj.status = prevStatus;
        render();
        toast(`บันทึกไม่สำเร็จ: ${err.message || 'ตรวจสอบข้อมูล'}`, true);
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
    if (name === 'approveRegModal' || name === 'testAttendanceCardModal' || name === 'editStudentModal' || name === 'openInvoiceQr') {
      state.modal = { kind: name, id };
      render();
      return;
    }
    if (name === 'rejectRegAction') {
      const reason = prompt('ระบุเหตุผลที่ปฏิเสธ (จะส่งให้นักเรียนทราบ):', 'กรุณาตรวจสอบข้อมูลหรือรูปถ่ายแล้วส่งใหม่อีกครั้ง');
      if (reason === null) return;
      await lineAdminRequest({ action: 'reject-registration', registrationId: id, reason: reason.trim() });
      await refresh();
      toast('ปฏิเสธคำขอลงทะเบียนและแจ้งนักเรียนแล้ว');
      return;
    }
    const deleteMap = {
      deleteStudent: ['student', 'students', 'ยืนยันลบนักเรียนคนนี้ถาวร? (จะลบการลงทะเบียน ประวัติเรียน ใบแจ้งหนี้ และการผูก LINE ของนักเรียนคนนี้ทั้งหมดด้วย)', 'ลบนักเรียนเรียบร้อยแล้ว'],
      unlinkStudentLine: ['unlink-line', null, 'ยกเลิกการผูก LINE ของนักเรียนคนนี้ใช่หรือไม่? (ตัวนักเรียนและคอร์สยังคงอยู่)', 'ยกเลิกการผูก LINE แล้ว'],
      deleteRegistration: ['registration', 'student_registrations', 'ลบคำขอลงทะเบียนรายการนี้ใช่หรือไม่?', 'ลบคำขอลงทะเบียนแล้ว'],
      deleteCourse: ['course', 'courses', 'ยืนยันลบคอร์สเรียนนี้ถาวร? (จะลบตารางเรียน กลุ่ม และการลงทะเบียนในคอร์สนี้ด้วย)', 'ลบคอร์สเรียนแล้ว'],
      deleteEnrollment: ['enrollment', 'enrollments', 'ลบคอร์สนี้ออกจากนักเรียน (พร้อมประวัติชั่วโมงที่ผูกอยู่) ใช่หรือไม่?', 'ลบคอร์สออกจากนักเรียนแล้ว'],
      deleteGroup: ['group', 'class_groups', 'ลบกลุ่มเรียนนี้ใช่หรือไม่? (ไม่ลบนักเรียน)', 'ลบกลุ่มเรียนแล้ว'],
      deleteSession: ['session', 'class_sessions', 'ลบคลาสเรียนนี้และรายการเช็กชื่อในคลาสนี้ใช่หรือไม่?', 'ลบคลาสเรียนแล้ว'],
      deleteAttendance: ['attendance', 'attendance', 'ลบรายการลงเวลานี้และคืนชั่วโมงเรียนให้นักเรียนอัตโนมัติใช่หรือไม่?', 'ลบรายการลงเวลาและคืนชั่วโมงเรียนแล้ว ✦'],
      deleteLeave: ['leave', 'leave_requests', 'ลบคำร้องลาเรียนรายการนี้ใช่หรือไม่?', 'ลบคำร้องลาเรียนแล้ว'],
      deleteRenewal: ['renewal', 'course_requests', 'ลบคำขอต่อ/ยุติคอร์สรายการนี้ใช่หรือไม่?', 'ลบคำขอแล้ว'],
      deleteInvoice: ['invoice', 'invoices', 'ลบรายการค่าเรียน/ใบแจ้งหนี้นี้ใช่หรือไม่?', 'ลบรายการค่าเรียนแล้ว'],
      deleteAnnouncement: ['announcement', 'announcements', 'ลบประกาศนี้ใช่หรือไม่?', 'ลบประกาศแล้ว']
    };
    if (deleteMap[name]) {
      const [entity, tableKey, confirmMsg, doneMsg] = deleteMap[name];
      if (!confirm(confirmMsg)) return;
      // Instant optimistic removal from UI (0 ms) with rollback on server error
      const backupItems = tableKey ? [...(state.items[tableKey] || [])] : null;
      const backupLine = entity === 'unlink-line' ? [...state.lineAccounts] : null;
      if (tableKey) {
        state.items[tableKey] = (state.items[tableKey] || []).filter((row) => row.id !== id);
        if (entity === 'student') {
          state.items.enrollments = (state.items.enrollments || []).filter((e) => e.student_id !== id);
        } else if (entity === 'course') {
          state.items.enrollments = (state.items.enrollments || []).filter((e) => e.course_id !== id);
        }
      }
      if (entity === 'unlink-line') {
        state.lineAccounts = state.lineAccounts.filter((a) => a.student_id !== id);
      }
      render();
      toast('กำลังดำเนินการลบ…');
      try {
        await lineAdminRequest({ action: 'delete-record', entity, id });
        toast('✓ ' + doneMsg);
        const syncTables =
          entity === 'attendance'
            ? ['attendance', 'hour_transactions']
            : entity === 'enrollment'
            ? ['enrollments', 'hour_transactions', 'attendance']
            : tableKey
            ? [tableKey]
            : null;
        if (syncTables) refresh(syncTables).catch(() => {});
        else fetchLineMeta().then(render).catch(() => {});
      } catch (delErr) {
        if (tableKey && backupItems) state.items[tableKey] = backupItems;
        if (backupLine) state.lineAccounts = backupLine;
        render();
        throw delErr;
      }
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
  const enrollFilterBtn = e.target.closest('[data-enroll-filter]');
  if (enrollFilterBtn) {
    state.enrollFilter = enrollFilterBtn.dataset.enrollFilter;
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
  const delLessonBtn = e.target.closest('[data-delete-lesson]');
  if (delLessonBtn && window.AWT_TOOLS) {
    if (!confirm('ลบตอนวิดีโอนี้ใช่หรือไม่?')) return;
    const lessonId = delLessonBtn.dataset.deleteLesson;
    const courses = window.AWT_TOOLS.getCoursesV2();
    const vc = courses.find((c) => c.type === 'video');
    if (vc) {
      vc.lessons = (vc.lessons || []).filter((l) => l.id !== lessonId);
      window.AWT_TOOLS.saveCoursesV2(courses);
      toast('✓ ลบตอนคอร์สคลิปเรียบร้อยแล้ว');
      render();
    }
    return;
  }
  const delCouponBtn = e.target.closest('[data-delete-coupon]');
  if (delCouponBtn && window.AWT_TOOLS) {
    if (!confirm('ลบคูปองส่วนลดนี้ใช่หรือไม่?')) return;
    const cid = delCouponBtn.dataset.deleteCoupon;
    const coupons = window.AWT_TOOLS.getCoupons().filter((c) => String(c.id || c.code) !== String(cid));
    window.AWT_TOOLS.saveCoupons(coupons);
    toast('✓ ลบคูปองส่วนลดเรียบร้อยแล้ว');
    render();
    return;
  }
  const addPkgHrsBtn = e.target.closest('[data-add-pkg-hrs]');
  if (addPkgHrsBtn) {
    const inp = document.querySelector('#modalForm [name="purchased_hours"]');
    if (inp) {
      const add = Number(addPkgHrsBtn.dataset.addPkgHrs || 0);
      inp.value = String(round(Number(inp.value || 0) + add));
      toast(`เพิ่ม +${add} ชม. (รวมเป็น ${inp.value} ชม.) — กดบันทึกข้อมูลเพื่อยืนยัน`);
    }
    return;
  }
  const target = e.target.closest('[data-nav],[data-action]');
  if (!target) return;
  if (target.dataset.nav) {
    state.section = target.dataset.nav;
    state.openNavGroup = '';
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
        const isLiveAi = ai?.source === 'ai' || ai?.mode === 'live-gemini' || ai?.mode === 'live-openai';
        checks.push({
          label: 'Serine AI Engine',
          ok: !!ai?.ok && isLiveAi,
          detail: isLiveAi
            ? `เชื่อมต่อ Gemini จริงแล้ว (${ai.provider || 'gemini'}/${ai.model || 'gemini-3.5-flash-lite'})`
            : `โหมดสำรองในระบบ${ai?.warning ? ` (${ai.warning})` : ' · ตรวจสอบ GEMINI_API_KEY บน Vercel'}`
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
        const isLiveAi = res?.source === 'ai' || res?.mode === 'live-gemini' || res?.mode === 'live-openai';
        const snippet = String(res?.reply || '').replace(/\s+/g, ' ').slice(0, 72);
        toast(
          isLiveAi
            ? `✓ Serine AI เชื่อมต่อจริง (${res.provider || 'gemini'}/${res.model || 'gemini-3.5-flash-lite'}): "${snippet}…"`
            : `Serine AI ตอบกลับในโหมดสำรอง${res?.warning ? ` (${res.warning})` : ''}`,
          !isLiveAi ? 'warn' : false
        );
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
  } else if (e.target?.id === 'quickAttForm') {
    e.preventDefault();
    saveQuickAttendance(e.target);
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
      model: String(fd.get('model') || 'gemini-3.5-flash-lite').trim(),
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
  if (e.target?.id === 'mgrQrAmtInput' && window.AWT_TOOLS?.renderQrSvg && window.AWT_TOOLS?.promptPayPayload) {
    const amt = Math.max(0, Number(e.target.value || 0));
    const box = document.getElementById('mgrQrSvgBox');
    if (box) box.innerHTML = window.AWT_TOOLS.renderQrSvg(window.AWT_TOOLS.promptPayPayload(config.promptPayId || '1901001151577', amt), { size: 224, quiet: 2, fg: '#122854', bg: '#ffffff', ecLevel: 'H', logoUrl: './assets/icon-192.png' });
    return;
  }
  if (state.modal?.kind === 'settleHourlyModal' && e.target?.name === 'settle_hours') {
    const f = document.getElementById('modalForm');
    const rate = Number(f?.querySelector('[name="hourly_rate"]')?.value || 0);
    const amtInp = f?.querySelector('[name="settle_amount"]');
    if (amtInp && rate > 0) {
      amtInp.value = String(round(Math.max(0, Number(e.target.value || 0)) * rate));
    }
    return;
  }
  if (state.modal?.kind === 'newSession' && ['repeat_count', 'starts_at', 'ends_at'].includes(e.target?.name)) updateRecurPreview();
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
  if (['newCourse', 'editCourse'].includes(state.modal?.kind) && e.target?.name === 'billing_mode') syncBillingFormFields(false);
  if (['newEnrollment', 'editEnrollment'].includes(state.modal?.kind) && e.target?.name === 'enroll_billing') syncBillingFormFields(false);
  if (state.modal?.kind === 'newEnrollment' && e.target?.name === 'course_id') syncBillingFormFields(true);
  if (state.modal?.kind === 'newGroup' && e.target?.name === 'course_id') fillGroupPicker();
  if (state.modal?.kind === 'newSession' && ['course_id', 'session_type'].includes(e.target?.name)) fillSessionPicker();
  if (state.modal?.kind === 'newSession' && ['starts_at', 'ends_at', 'repeat_mode', 'repeat_count', 'repeat_number', 'repeat_dow'].includes(e.target?.name)) updateRecurPreview();
  if (state.modal?.kind === 'attendanceFor' && ['status', 'enrollment_id'].includes(e.target?.name)) updateClockPreview();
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
      '<div class="auth"><div class="authbox"><h1>ยังเปิดระบบไม่ได้</h1><p>โหลด Supabase JS ไม่สำเร็จ โปรดลองรีเฟรชหน้าและตรวจการเชื่อมต่ออินเทอร์เน็ต</p></div></div>';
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
    const pkgEns = ens.filter((e) => !isHourlyEnrollment(e));
    const remainHours = round(pkgEns.reduce((a, e) => a + remains(e), 0));
    const usedHrs = round(ens.reduce((a, e) => a + usedHours(e), 0));
    const atts = list('attendance').filter((a) => a.student_id === sid);
    const present = atts.filter((a) => a.status === 'present').length;
    const attendRate = atts.length ? Math.round((present / atts.length) * 100) : 100;
    return { st, ens, remainHours, usedHours: usedHrs, attendRate };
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

document.addEventListener('click', async (e) => {
  if (e.target?.closest('#mgrDownloadQrBtn') && window.AWT_TOOLS?.downloadQrPng) {
    const amt = Number(document.getElementById('mgrQrAmtInput')?.value || 0);
    const svg = document.getElementById('mgrQrSvgBox')?.innerHTML || '';
    const ppId = config.promptPayId || '1901001151577';
    const ppName = config.promptPayName || 'กวดวิชาชีววิทยา อาวริน';
    window.AWT_TOOLS.downloadQrPng(svg, amt > 0 ? `ชำระค่าเรียน ฿${money(amt)}` : 'สแกนจ่ายค่าเรียน', `${ppName} (${ppId})`, `promptpay-${amt || 'open'}.png`);
    toast('บันทึกรูป PromptPay QR (PNG) แล้ว ✦');
    return;
  }
  const sessDur = e.target?.closest('[data-sess-dur]');
  if (sessDur && (state.modal?.kind === 'newSession' || state.modal?.kind === 'editSession')) {
    const f = document.getElementById('modalForm');
    const sInp = f?.querySelector('[name="starts_at"]');
    const eInp = f?.querySelector('[name="ends_at"]');
    if (sInp && eInp && sInp.value) {
      const mins = Number(sessDur.dataset.sessDur || 90);
      const dt = new Date(withThaiOffset(sInp.value));
      if (!Number.isNaN(dt.getTime())) {
        eInp.value = dtBkk(new Date(dt.getTime() + mins * 60000));
        if (state.modal?.kind === 'newSession') updateRecurPreview();
      }
    }
    return;
  }
  const navGrp = e.target?.closest('[data-nav-group]');
  if (navGrp) {
    const gid = navGrp.dataset.navGroup;
    state.openNavGroup = state.openNavGroup === gid ? '__none__' : gid;
    render();
    return;
  }
  const gotoAtt = e.target?.closest('[data-goto-att]');
  if (gotoAtt) {
    state.section = 'attendance';
    state.attMode = gotoAtt.dataset.gotoAtt || 'meet';
    render();
    window.scrollTo({ top: 0, behavior: 'smooth' });
    return;
  }
  const attModeBtn = e.target?.closest('[data-att-mode]');
  if (attModeBtn) {
    state.attMode = attModeBtn.dataset.attMode || 'meet';
    render();
    return;
  }
  const meetTabBtn = e.target?.closest('[data-meet-tab]');
  if (meetTabBtn) {
    state.meetIndex = Number(meetTabBtn.dataset.meetTab || 0);
    render();
    return;
  }
  const basisBtn = e.target?.closest('[data-meet-basis]');
  if (basisBtn && state.meetQueue[state.meetIndex]) {
    const mode = basisBtn.dataset.meetBasis;
    const targets = state.meetSyncAllFiles && state.meetQueue.length > 1
      ? state.meetQueue.filter((q) => !q.saved)
      : [state.meetQueue[state.meetIndex]];
    for (const dr of targets) {
      dr.basis = mode;
      dr.people.forEach((p) => { p.manualMinutes = null; });
      if (window.AWT_MEET?.syncDraftClock) window.AWT_MEET.syncDraftClock(dr);
    }
    render();
    return;
  }
  const roundBtn = e.target?.closest('[data-meet-round]');
  if (roundBtn && state.meetQueue[state.meetIndex]) {
    const mode = roundBtn.dataset.meetRound;
    const targets = state.meetSyncAllFiles && state.meetQueue.length > 1
      ? state.meetQueue.filter((q) => !q.saved)
      : [state.meetQueue[state.meetIndex]];
    for (const dr of targets) {
      dr.rounding = mode;
      dr.people.forEach((p) => { p.manualMinutes = null; });
      if (window.AWT_MEET?.syncDraftClock) window.AWT_MEET.syncDraftClock(dr);
    }
    render();
    return;
  }
  const snapTotalBtn = e.target?.closest('[data-meet-snap-total]');
  if (snapTotalBtn && state.meetQueue.length && window.AWT_MEET) {
    const targetTotalMin = Number(snapTotalBtn.dataset.meetSnapTotal || 0);
    const M = window.AWT_MEET;
    const queue = state.meetQueue;
    const currentTotal = queue.reduce((sum, q) => {
      const stRows = (q.people || []).filter((p) => !p.isTutor);
      const checkedSt = stRows.filter((p) => p.include);
      const refRows = checkedSt.length ? checkedSt : stRows;
      const planM = refRows.length
        ? Math.max(...refRows.map((p) => M.effectiveRowClock(q, p).minutes || 0))
        : (q.classMinutes || 0);
      return sum + planM;
    }, 0);
    const delta = targetTotalMin - currentTotal;
    const targetDraft = queue[state.meetIndex] && !queue[state.meetIndex].saved
      ? queue[state.meetIndex]
      : [...queue].reverse().find((q) => !q.saved);
    if (targetDraft && delta !== 0) {
      const stRows = (targetDraft.people || []).filter((p) => !p.isTutor);
      const checkedSt = stRows.filter((p) => p.include);
      const refRows = checkedSt.length ? checkedSt : stRows;
      const baseM = refRows.length
        ? Math.max(...refRows.map((p) => M.effectiveRowClock(targetDraft, p).minutes || 0))
        : (targetDraft.classMinutes || 60);
      const nextM = Math.max(5, Math.min(480, baseM + delta));
      refRows.forEach((p) => { p.manualMinutes = nextM; });
      const pair = M.computeClockPair(targetDraft.classStart || '18:00', nextM);
      targetDraft.classEnd = pair.checkOut;
      targetDraft.classMinutes = pair.minutes;
      targetDraft._manualClassClock = true;
      toast(`✓ ปรับเวลาไฟล์ "${targetDraft.filename}" เป็น ${M.fmtMinutesTh(nextM)} เพื่อให้รวมทั้งหมดครบ ${formatHours(round(targetTotalMin / 60))} ชม. พอดี`);
      render();
    }
    return;
  }
  if (e.target?.closest('#applyMeetMappingAllBtn')) {
    applyCurrentMeetMappingToAll();
    return;
  }
  if (e.target?.closest('#saveAllMeetDraftsBtn')) {
    saveAllMeetDrafts();
    return;
  }
  if (e.target?.closest('#toggleMeetTutorsBtn') && state.meetQueue[state.meetIndex]) {
    state.meetQueue[state.meetIndex].showTutors = !state.meetQueue[state.meetIndex].showTutors;
    render();
    return;
  }
  if (e.target?.closest('#clearMeetQueueBtn')) {
    state.meetQueue = [];
    state.meetIndex = 0;
    render();
    return;
  }
  if (e.target?.closest('#saveMeetDraftBtn')) {
    saveMeetDraft(state.meetIndex);
    return;
  }
  if (e.target?.closest('#loadSampleMeetBtn') && window.AWT_MEET) {
    const sample = await window.AWT_MEET.createSampleMeetDraft({
      students: list('students'),
      enrollments: list('enrollments').map((x) => ({ ...x, _remain: remains(x) })),
      teacherEmail: state.user?.email || ''
    });
    state.meetQueue = [sample];
    state.meetIndex = 0;
    toast('โหลดไฟล์ Google Meet ตัวอย่างแล้ว ✦ ลองตรวจรายชื่อและปรับเวลาดูได้เลย');
    render();
    return;
  }
  const qPreset = e.target?.closest('[data-quick-preset]');
  if (qPreset && window.AWT_MEET) {
    const mins = Number(qPreset.dataset.quickPreset || 90);
    const clk = window.AWT_MEET.computeClockPair(state.quickAtt.checkIn || '18:00', mins);
    state.quickAtt.checkIn = clk.checkIn;
    state.quickAtt.checkOut = clk.checkOut;
    render();
    return;
  }
  if (e.target?.closest('#openCmdBtn')) openCommandPalette();
  if (e.target?.closest('#openQrScanBtn') || e.target?.closest('#dashQrScanBtn')) openQrScannerModal();
});

document.addEventListener('change', (e) => {
  const t = e.target;
  if (!t) return;
  if (t.id === 'meetFileInput') {
    handleMeetFiles(t.files);
    t.value = '';
    return;
  }
  if (t.name === 'approve_mode') {
    const isExisting = t.value === 'existing';
    const exWrap = document.getElementById('approveExistingWrap');
    const newWrap = document.getElementById('approveNewStudentWrap');
    if (exWrap) exWrap.style.display = isExisting ? 'block' : 'none';
    if (newWrap) newWrap.style.display = isExisting ? 'none' : 'block';
    return;
  }
  if (t.id === 'meetSyncAllChk') {
    state.meetSyncAllFiles = !!t.checked;
    render();
    return;
  }
  const draft = state.meetQueue[state.meetIndex];
  if (draft) {
    if (t.dataset.meetField) {
      const f = t.dataset.meetField;
      draft[f] = t.type === 'checkbox' ? t.checked : t.value;
      if ((f === 'classStart' || f === 'classEnd') && window.AWT_MEET) {
        const a = window.AWT_MEET.parseTimeCell(draft.classStart);
        const b = window.AWT_MEET.parseTimeCell(draft.classEnd);
        if (a && b) {
          const [ah, am] = a.split(':').map(Number);
          const [bh, bm] = b.split(':').map(Number);
          const diff = (bh * 60 + bm) - (ah * 60 + am);
          if (diff > 0) {
            draft.classMinutes = diff;
            draft._manualClassClock = true;
          }
        }
      }
      render();
      return;
    }
    if (t.dataset.meetRowInc !== undefined) {
      const p = draft.people[Number(t.dataset.meetRowInc)];
      if (p) { p.include = t.checked; render(); }
      return;
    }
    if (t.dataset.meetRowEn !== undefined) {
      const p = draft.people[Number(t.dataset.meetRowEn)];
      if (p) {
        p.enrollmentId = t.value;
        const en = enrollment(t.value);
        p.studentId = en?.student_id || '';
        if (t.value) {
          p.include = true;
          p.rememberAlias = true;
        } else {
          p.include = false;
        }
        if (state.meetSyncAllFiles && state.meetQueue.length > 1) {
          const synced = syncMeetParticipantToQueue(draft, p, t.value);
          if (synced > 0 && t.value) {
            const sName = student(en?.student_id)?.full_name || p.meetName;
            toast(`✓ จับคู่ "${sName}" ให้อัตโนมัติอีก ${synced} ไฟล์ด้วยแล้ว`);
          }
        }
        render();
      }
      return;
    }
    if (t.dataset.meetRowMin !== undefined) {
      const p = draft.people[Number(t.dataset.meetRowMin)];
      if (p) { p.manualMinutes = Math.max(5, Math.min(480, Number(t.value) || 60)); render(); }
      return;
    }
    if (t.dataset.meetRowRem !== undefined) {
      const p = draft.people[Number(t.dataset.meetRowRem)];
      if (p) { p.rememberAlias = t.checked; }
      return;
    }
  }
  if (t.dataset.quickEn !== undefined) {
    const eid = t.dataset.quickEn;
    const set = new Set(state.quickAtt.selectedIds);
    if (t.checked) set.add(eid);
    else set.delete(eid);
    state.quickAtt.selectedIds = [...set];
    render();
    return;
  }
  if (t.closest('#quickAttForm') && t.name) {
    state.quickAtt[t.name] = t.type === 'checkbox' ? t.checked : t.value;
    if (t.name === 'checkIn' || t.name === 'checkOut' || t.name === 'status') render();
  }
});

document.addEventListener('dragover', (e) => {
  const dz = e.target?.closest('#meetDropzone');
  if (dz) { e.preventDefault(); dz.classList.add('dragover'); }
});
document.addEventListener('dragleave', (e) => {
  const dz = e.target?.closest('#meetDropzone');
  if (dz) dz.classList.remove('dragover');
});
document.addEventListener('drop', (e) => {
  const dz = e.target?.closest('#meetDropzone');
  if (dz) {
    e.preventDefault();
    dz.classList.remove('dragover');
    if (e.dataTransfer?.files?.length) handleMeetFiles(e.dataTransfer.files);
  }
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
