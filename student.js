/* AreWarin Tutor OS v3.5 — Atelier Student Portal (Email + Supabase Auth + RLS) */
(() => {
'use strict';

const app = document.getElementById('student-app');
const config = window.AWT_CONFIG;
if (!config?.supabaseUrl || !config?.supabasePublishableKey || !window.supabase?.createClient) {
  app.innerHTML =
    '<div class="st-loading"><div class="st-auth-card"><h1>ยังเปิดหน้าระบบไม่ได้</h1><p class="muted">กรุณาตรวจสอบ config.js และการเชื่อมต่ออินเทอร์เน็ต</p></div></div>';
  return;
}

const db = window.supabase.createClient(config.supabaseUrl, config.supabasePublishableKey, {
  auth: { persistSession: true, autoRefreshToken: true }
});

const $ = (x) => document.querySelector(x);
const safe = (v) =>
  String(v ?? '').replace(/[&<>"']/g, (x) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[x]));
const date = (v) =>
  v ? new Intl.DateTimeFormat('th-TH', { timeZone: 'Asia/Bangkok', day: 'numeric', month: 'short', year: 'numeric' }).format(new Date(v)) : '–';
const time = (v) =>
  v ? new Intl.DateTimeFormat('th-TH', { timeZone: 'Asia/Bangkok', hour: '2-digit', minute: '2-digit', hour12: false }).format(new Date(v)) : '–';
const currency = (v) => Number(v || 0).toLocaleString('th-TH', { maximumFractionDigits: 2 });
const hours = (v) => Math.round(Number(v || 0) * 100) / 100;
const money = (n) => `฿${currency(n)}`;
const tag = (s, k = '') => `<span class="tag ${k}">${safe(s)}</span>`;
const empty = (s) => `<div class="empty">${safe(s)}</div>`;
const validLink = (u) => {
  try {
    const a = new URL(u);
    return a.protocol === 'https:' ? a.href : null;
  } catch {
    return null;
  }
};

let mode = 'signin';
let section = 'overview';
let ctx = null;
let user = null;
let account = null;
let records = {};

const ICO = {
  mail: '<rect x="2" y="4" width="20" height="16" rx="3"/><path d="m22 7-8.97 5.7a1.94 1.94 0 0 1-2.06 0L2 7"/>',
  lock: '<rect x="3" y="11" width="18" height="11" rx="2"/><path d="M7 11V7a5 5 0 0 1 10 0v4"/>',
  key: '<circle cx="7.5" cy="15.5" r="5.5"/><path d="m21 2-9.6 9.6"/><path d="m15.5 7.5 3 3L22 7l-3-3"/>',
  eye: '<path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7-10-7-10-7Z"/><circle cx="12" cy="12" r="3"/>',
  eyeOff: '<path d="M9.88 9.88a3 3 0 1 0 4.24 4.24"/><path d="M10.73 5.08A10.43 10.43 0 0 1 12 5c6.5 0 10 7 10 7a13.16 13.16 0 0 1-1.67 2.68"/><path d="M6.61 6.61A13.52 13.52 0 0 0 2 12s3.5 7 10 7a9.74 9.74 0 0 0 5.39-1.61"/><line x1="2" y1="2" x2="22" y2="22"/>'
};
const ico = (name) => `<svg class="ico" viewBox="0 0 24 24" aria-hidden="true">${ICO[name] || ''}</svg>`;
const purineBadge = (label = '✦ AreWarin Atelier') => `<span class="st-purine-badge">${label}</span>`;

let toastTimeout;
function notify(msg, error = false) {
  const n = $('#student-toast');
  if (!n) return;
  n.textContent = msg;
  n.style.background = error ? '#9f1d35' : '#142a45';
  n.classList.add('show');
  clearTimeout(toastTimeout);
  toastTimeout = setTimeout(() => n.classList.remove('show'), 5000);
}

function countdown(iso) {
  const diff = new Date(iso).getTime() - Date.now();
  if (diff <= 0) return 'ถึงเวลาเรียนแล้ว';
  const m = Math.round(diff / 60000);
  if (m < 60) return `เริ่มในอีก ${m} นาที`;
  const h = Math.floor(m / 60);
  if (h < 24) return `เริ่มในอีก ${h} ชม. ${m % 60} น.`;
  return `อีก ${Math.floor(h / 24)} วัน`;
}

function showcaseColumn() {
  return `
  <section class="st-showcase">
    <div class="st-orb st-orb-1"></div>
    <div class="st-orb st-orb-2"></div>
    <div class="st-showcase-top">
      <div class="st-brand-white">
        <span class="st-mark-glass">✦</span>
        <span>AreWarin Tutor</span>
      </div>
      <span class="st-badge-glass">Pearl · Sky · Champagne</span>
    </div>

    <div class="st-showcase-copy">
      <h1>สมุดการเรียนส่วนตัว<br>ครบทุกคลาสในที่เดียว</h1>
      <p>ตรวจสอบตารางเรียน ชั่วโมงคงเหลือ ประวัติการเข้าเรียน แจ้งลาออนไลน์ และรับการ์ดแจ้งเตือนสุดสวยงามผ่าน LINE OA โดยอัตโนมัติ</p>
      <div class="st-chip-row">
        <span class="st-glass-chip">✦ ตารางเรียน & ลิงก์เข้าห้อง</span>
        <span class="st-glass-chip">✦ ชั่วโมงคงเหลือเรียลไทม์</span>
        <span class="st-glass-chip">✦ แจ้งลาเรียนออนไลน์</span>
      </div>
    </div>

    <div class="st-glass-cards">
      <div class="st-mini-card">
        <div style="display:flex;justify-content:space-between;font-size:10px;letter-spacing:.08em;font-weight:700;opacity:.88;margin-bottom:8px">
          <span>MY COURSE PROGRESS</span>
          <span>ACTIVE</span>
        </div>
        <div style="font-family:var(--font-display);font-size:16px;font-weight:700;margin-bottom:3px">ชีววิทยา ม.ปลาย เข้มข้น</div>
        <div style="font-size:12px;opacity:.8">เรียนไปแล้ว 15.5 / 20 ชั่วโมง</div>
        <div class="st-mini-bar"><div></div></div>
        <div style="display:flex;justify-content:space-between;font-size:11.5px;opacity:.92">
          <span>ความคืบหน้า 78%</span>
          <strong>เหลือ 4.5 ชม.</strong>
        </div>
      </div>
      <div class="st-mini-card">
        <div style="font-size:10px;letter-spacing:.08em;font-weight:700;opacity:.88;margin-bottom:8px">NEXT CLASS</div>
        <div style="font-family:var(--font-display);font-size:22px;font-weight:700;line-height:1.2;margin-bottom:6px">เปิดห้องก่อน 15 นาที</div>
        <div style="font-size:12px;opacity:.84;line-height:1.5">กดเข้า Google Meet / Zoom ได้ทันทีจากสมุดการเรียน</div>
      </div>
    </div>
  </section>`;
}

function authView(message = '', isError = false) {
  const up = mode === 'signup';
  app.innerHTML = `
  <div class="st-auth-split">
    ${showcaseColumn()}
    <section class="st-auth-panel">
      <div class="st-auth-top">
        ${purineBadge('✦ ขาวมุก–ฟ้าสกาย–ทองแชมเปญ')}
      </div>

      <div class="st-auth-card">
        <div class="eyebrow">STUDENT PORTAL</div>
        <h1 style="margin-top:6px">${up ? 'สร้างบัญชีนักเรียน' : 'ยินดีต้อนรับกลับ'}</h1>
        <p class="muted small" style="margin-bottom:4px">ดูตารางเรียน ชั่วโมงคงเหลือ และแจ้งลาเรียนได้ทุกที่</p>

        <div class="seg-switch" role="tablist">
          <button type="button" class="${!up ? 'active' : ''}" id="tabSignin">เข้าสู่ระบบ</button>
          <button type="button" class="${up ? 'active' : ''}" id="tabSignup">สมัครใช้งานใหม่</button>
        </div>

        ${message ? `<div class="hint ${isError ? 'error' : ''}" style="margin:0 0 16px">${safe(message)}</div>` : ''}

        <form id="auth-form">
          <div class="field">
            <label for="email">อีเมลนักเรียน</label>
            <div class="input-icon-wrap">
              <span class="input-ico">${ico('mail')}</span>
              <input id="email" name="email" type="email" autocomplete="email" required placeholder="student@example.com" />
            </div>
          </div>
          <div class="field">
            <label for="pass">รหัสผ่าน ${up ? '<span class="muted xs">(อย่างน้อย 8 ตัวอักษร)</span>' : ''}</label>
            <div class="input-icon-wrap has-right">
              <span class="input-ico">${ico('lock')}</span>
              <input id="pass" name="password" type="password" minlength="8" autocomplete="${up ? 'new-password' : 'current-password'}" required placeholder="กรอกรหัสผ่านของคุณ" />
              <button type="button" class="eye-btn" id="togglePass" aria-label="แสดงหรือซ่อนรหัสผ่าน">${ico('eye')}</button>
            </div>
          </div>
          <button type="submit" style="width:100%;margin-top:4px">${up ? 'สร้างบัญชีนักเรียน →' : 'เข้าสู่ระบบสมุดการเรียน →'}</button>
        </form>

        <div class="hint">
          <b>สำหรับนักเรียนใหม่:</b> ครูต้องเพิ่มชื่อในระบบ Manager และส่งรหัสเชิญให้ก่อน เพื่อใช้เชื่อมข้อมูลคอร์สหลังเข้าสู่ระบบ
        </div>

        <div class="st-auth-links">
          <a href="./student.html" class="small">เข้าสู่ระบบผ่าน LINE ↗</a>
          <a href="./index.html" class="small muted">เข้าสู่ระบบครูผู้สอน →</a>
        </div>
      </div>
    </section>
  </div>`;

  $('#tabSignin').onclick = () => {
    mode = 'signin';
    authView();
  };
  $('#tabSignup').onclick = () => {
    mode = 'signup';
    authView();
  };

  const passEl = $('#pass');
  const toggleBtn = $('#togglePass');
  if (passEl && toggleBtn) {
    toggleBtn.onclick = () => {
      const show = passEl.type === 'password';
      passEl.type = show ? 'text' : 'password';
      toggleBtn.innerHTML = ico(show ? 'eyeOff' : 'eye');
    };
  }

  $('#auth-form').onsubmit = async (e) => {
    e.preventDefault();
    const btn = e.target.querySelector('button[type="submit"]');
    btn.disabled = true;
    const v = Object.fromEntries(new FormData(e.target));
    try {
      if (up) {
        const { data, error } = await db.auth.signUp({
          email: v.email,
          password: v.password,
          options: { emailRedirectTo: new URL('student-email.html', location.href).href }
        });
        if (error) throw error;
        if (data.session) {
          await boot();
          return;
        }
        mode = 'signin';
        authView('สมัครบัญชีแล้ว กรุณาตรวจอีเมลเพื่อยืนยันบัญชีก่อนเข้าสู่ระบบ');
        return;
      }
      const { error } = await db.auth.signInWithPassword({ email: v.email, password: v.password });
      if (error) throw error;
      await boot();
    } catch (err) {
      authView(err.message || 'เข้าสู่ระบบไม่สำเร็จ', true);
    } finally {
      btn.disabled = false;
    }
  };
}

function claimView(message = '', isError = false) {
  app.innerHTML = `
  <div class="st-auth-split">
    ${showcaseColumn()}
    <section class="st-auth-panel">
      <div class="st-auth-top">${purineBadge()}</div>
      <div class="st-auth-card">
        <div class="eyebrow">CONNECT YOUR ACCOUNT</div>
        <h1 style="margin-top:6px">ผูกบัญชีกับนักเรียน</h1>
        <p class="muted small" style="margin-bottom:18px">เข้าสู่ระบบด้วย <b>${safe(user?.email)}</b> แล้ว กรุณากรอกรหัสเชิญจากครูเพื่อเปิดสมุดการเรียน</p>
        ${message ? `<div class="hint ${isError ? 'error' : ''}" style="margin:0 0 16px">${safe(message)}</div>` : ''}
        <form id="claim-form">
          <div class="field">
            <label for="invite">รหัสเชิญจากครู (AWT-...)</label>
            <div class="input-icon-wrap">
              <span class="input-ico">${ico('key')}</span>
              <input name="code" id="invite" placeholder="AWT-XXXXXXXX..." autocomplete="off" required maxlength="40" />
            </div>
          </div>
          <button type="submit" style="width:100%">ยืนยันและเปิดสมุดการเรียน →</button>
        </form>
        <div class="hint">ครูเข้าหน้า Manager → นักเรียน → สร้างรหัสเชิญ แล้วส่งรหัสให้เป็นการส่วนตัว</div>
        <button class="ghost" id="signout" style="width:100%;margin-top:14px">ออกจากระบบ</button>
      </div>
    </section>
  </div>`;

  $('#signout').onclick = logout;
  $('#claim-form').onsubmit = async (e) => {
    e.preventDefault();
    const btn = e.target.querySelector('button[type="submit"]');
    btn.disabled = true;
    try {
      const code = new FormData(e.target).get('code');
      const { error } = await db.rpc('awt_claim_student_invite', { p_code: code });
      if (error) throw error;
      await boot();
    } catch (err) {
      claimView(err.message || 'ไม่สามารถผูกบัญชีได้', true);
    } finally {
      btn.disabled = false;
    }
  };
}

async function logout() {
  await db.auth.signOut();
  user = null;
  account = null;
  ctx = null;
  mode = 'signin';
  authView();
}

const one = (name, id) => (records[name] || []).find((x) => x.id === id);
const balance = (en) =>
  hours(
    Number(en.purchased_hours || 0) +
      (records.hour_transactions || [])
        .filter((t) => t.enrollment_id === en.id)
        .reduce((s, t) => s + Number(t.delta_hours || 0), 0)
  );
const allE = () => records.enrollments || [];
const sessions = () => [...(records.class_sessions || [])].sort((a, b) => new Date(a.starts_at) - new Date(b.starts_at));
const sessionType = (s) =>
  s.session_type === 'individual' ? 'เรียนเดี่ยว' : s.session_type === 'mixed' ? 'เรียนกลุ่ม + เดี่ยว' : 'เรียนกลุ่ม';
const typeLabel = (s) => sessionType(s) + (s.group_label ? ' · ' + s.group_label : '');
const recentCourse = () => allE().slice().sort((a, b) => new Date(b.created_at) - new Date(a.created_at))[0];
const nextSession = () => sessions().find((s) => s.status === 'scheduled' && new Date(s.ends_at) > new Date());

async function loadRecords() {
  const { data: a, error: ae } = await db
    .from('awt_student_accounts')
    .select('student_id,organization_id')
    .eq('auth_user_id', user.id)
    .maybeSingle();
  if (ae) throw ae;
  if (!a) {
    account = null;
    claimView();
    return false;
  }
  account = a;
  const { data: s, error: se } = await db
    .from('awt_students')
    .select('id,organization_id,student_code,full_name')
    .eq('id', a.student_id)
    .single();
  if (se) throw se;
  ctx = s;
  const fetchTable = async (table, field, id) => {
    const q = db.from('awt_' + table).select('*');
    if (field) q.eq(field, id);
    const { data, error } = await q.limit(500);
    if (error) throw error;
    return data || [];
  };
  const enroll = await fetchTable('enrollments', 'student_id', ctx.id);
  records = { enrollments: enroll };
  const courseIds = [...new Set(enroll.map((e) => e.course_id))];
  const enIds = enroll.map((e) => e.id);
  async function batchIn(t, col, ids) {
    if (!ids.length) return [];
    const { data, error } = await db.from('awt_' + t).select('*').in(col, ids).limit(500);
    if (error) throw error;
    return data || [];
  }
  const vals = await Promise.all([
    batchIn('courses', 'id', courseIds),
    batchIn('class_sessions', 'course_id', courseIds),
    batchIn('hour_transactions', 'enrollment_id', enIds),
    batchIn('attendance', 'enrollment_id', enIds),
    fetchTable('leave_requests', 'student_id', ctx.id),
    fetchTable('invoices', 'student_id', ctx.id),
    fetchTable('announcements', 'organization_id', ctx.organization_id),
    fetchTable('course_requests', 'student_id', ctx.id)
  ]);
  ['courses', 'class_sessions', 'hour_transactions', 'attendance', 'leave_requests', 'invoices', 'announcements', 'course_requests'].forEach(
    (k, i) => (records[k] = vals[i])
  );
  return true;
}

async function boot() {
  app.innerHTML =
    '<div class="st-loading"><div class="st-loader-mark">✦</div><div class="st-spin"></div><div>กำลังโหลดสมุดการเรียน…</div></div>';
  try {
    const { data, error } = await db.auth.getUser();
    if (error) throw error;
    user = data.user;
    if (!user) {
      authView();
      return;
    }
    if (await loadRecords()) render();
  } catch (err) {
    app.innerHTML = `<div class="st-loading"><div class="st-auth-card"><h1>โหลดข้อมูลไม่ได้</h1><div class="hint error">${safe(err.message)}</div><div style="display:flex;gap:10px;margin-top:16px"><button id="retry">ลองอีกครั้ง</button><button class="ghost" id="signout">ออกจากระบบ</button></div></div></div>`;
    $('#retry').onclick = boot;
    $('#signout').onclick = logout;
  }
}

const tabs = [
  ['overview', 'ภาพรวม'],
  ['schedule', 'ตารางเรียน'],
  ['courses', 'คอร์สของฉัน'],
  ['leave', 'แจ้งลา'],
  ['announcements', 'ประกาศ'],
  ['finance', 'ค่าเรียน'],
  ['requests', 'คำร้อง']
];

function shell(body) {
  return `
  <header class="top">
    <div class="brand">
      <span class="mark">✦</span>
      <div>AreWarin Tutor <span class="muted xs" style="font-weight:600">· พื้นที่นักเรียน</span></div>
    </div>
    <div class="right">
      ${purineBadge()}
      <span class="muted small" style="font-weight:600">${safe(ctx.full_name)}</span>
      <button class="ghost" style="min-height:38px;padding:7px 14px;font-size:13px" id="logout">ออกจากระบบ</button>
    </div>
  </header>
  <div class="wrap">
    <nav class="tabs" aria-label="เมนูนักเรียน">
      ${tabs.map(([k, v]) => `<button class="tab ${section === k ? 'active' : ''}" data-tab="${k}">${v}</button>`).join('')}
    </nav>
    ${body}
    <p class="muted xs" style="text-align:center;margin-top:30px">AreWarin Tutor OS v3 • ข้อมูลปลอดภัยแบบเฉพาะบุคคลบน Supabase</p>
  </div>`;
}

function courseItem(e) {
  const c = one('courses', e.course_id);
  const r = balance(e);
  const pct = Math.max(0, Math.min(100, (100 * (Number(e.purchased_hours) - r)) / Math.max(0.01, Number(e.purchased_hours))));
  const pending = (records.course_requests || []).find((x) => x.enrollment_id === e.id && x.status === 'pending');
  return `
  <div class="item" style="display:block">
    <div class="row">
      <div>
        <b>${safe(c?.name || 'คอร์สเรียน')}</b>
        <div class="muted xs">ลงทะเบียน ${date(e.created_at)}</div>
      </div>
      ${tag(r <= 4 ? 'ใกล้หมด (≤ 4 ชม.)' : 'กำลังเรียน', r <= 4 ? 'warn' : '')}
    </div>
    <div class="progress"><div style="width:${pct}%"></div></div>
    <div class="row small">
      <span class="muted">แพ็กเกจ ${hours(e.purchased_hours)} ชม.</span>
      <b>คงเหลือ ${r} ชม.</b>
    </div>
    ${
      r <= 4
        ? `<div class="chiprow" style="margin-top:14px">${
            pending
              ? tag('ส่งคำขอแล้ว · ' + (pending.request_type === 'renew' ? 'ต่อคอร์ส' : 'ยุติ'), 'warn')
              : `<button class="secondary" style="min-height:38px;padding:8px 14px;font-size:13px" data-request="renew" data-en="${safe(e.id)}">＋ ขอต่อคอร์ส</button><button class="ghost" style="min-height:38px;padding:8px 14px;font-size:13px" data-request="end" data-en="${safe(e.id)}">ยุติเมื่อจบคอร์ส</button>`
          }</div>`
        : ''
    }
  </div>`;
}

function classroom(s) {
  const c = one('courses', s.course_id);
  const cancel = s.status === 'cancelled';
  const start = new Date(s.starts_at).getTime();
  const end = new Date(s.ends_at).getTime();
  const now = Date.now();
  const joined = validLink(s.meeting_url);
  const open = !cancel && joined && now >= start - 15 * 60000 && now <= end;
  return `
  <div class="item">
    <div style="min-width:200px;flex:1">
      <div class="row" style="justify-content:flex-start;gap:8px;margin-bottom:4px">
        <b>${safe(s.topic)}</b>
        ${cancel ? tag('ยกเลิก', 'danger') : s.status === 'completed' ? tag('จบแล้ว', 'gray') : tag('ตามกำหนด')}
        ${!cancel && s.status === 'scheduled' && start > now ? tag('⏳ ' + countdown(s.starts_at), 'warn') : ''}
      </div>
      <div class="muted small">${safe(c?.name || '')} · ${safe(typeLabel(s))}</div>
      <div class="muted xs">${date(s.starts_at)} · ${time(s.starts_at)}–${time(s.ends_at)} น.</div>
      ${cancel && s.cancel_reason ? `<div class="muted xs" style="margin-top:4px">เหตุผล: ${safe(s.cancel_reason)}</div>` : ''}
    </div>
    <div>
      ${
        open
          ? `<a class="widebtn" href="${safe(joined)}" target="_blank" rel="noopener noreferrer">เข้าเรียนออนไลน์ ↗</a>`
          : cancel
          ? tag('เข้าห้องไม่ได้', 'danger')
          : !joined
          ? tag('ออนไซต์ / ยังไม่มีลิงก์', 'gray')
          : now < start - 15 * 60000
          ? tag('เปิดก่อนเรียน 15 นาที', 'gray')
          : tag('ปิดห้องแล้ว', 'gray')
      }
    </div>
  </div>`;
}

function overview() {
  const e = allE();
  const r = e.reduce((s, x) => s + balance(x), 0);
  const p = e.reduce((s, x) => s + Number(x.purchased_hours || 0), 0);
  const next = nextSession();
  const c = recentCourse();
  const lowAlerts = e.filter((x) => balance(x) <= 4);
  const unpaid = (records.invoices || []).filter((x) => x.status === 'unpaid');

  return `
  <div class="bento">
    <section class="hero span2">
      <div class="eyebrow">MY LEARNING SPACE</div>
      <h1 style="margin:14px 0 8px;color:#fff">สวัสดี ${safe(ctx.full_name)}</h1>
      <div class="muted small">ติดตามตารางเรียน ชั่วโมงคงเหลือ และประกาศจากผู้สอนได้ทุกที่</div>
      <div style="margin-top:18px;display:flex;gap:8px;flex-wrap:wrap">
        ${tag('รหัสนักเรียน ' + ctx.student_code, 'glass')}
        ${tag(e.length + ' คอร์สเรียน', 'glass')}
      </div>
    </section>
    <section class="card">
      <div class="eyebrow">ชั่วโมงที่ลงทะเบียน</div>
      <div class="metric">${hours(p)} <span class="small muted">ชม.</span></div>
      <div class="sub xs">รวมทุกแพ็กเกจ</div>
    </section>
    <section class="card">
      <div class="eyebrow">ชั่วโมงคงเหลือ</div>
      <div class="metric">${hours(r)} <span class="small muted">ชม.</span></div>
      <div class="sub xs">อัปเดตล่าสุดจากครู</div>
    </section>
    <section class="card span2">
      <div class="row" style="margin-bottom:12px"><h2 style="margin:0">คลาสเรียนถัดไป</h2><button class="secondary" style="min-height:36px;padding:7px 14px;font-size:12.5px" data-jump="schedule">ดูตารางทั้งหมด</button></div>
      ${next ? classroom(next) : empty('ยังไม่มีคลาสเรียนในอนาคต')}
    </section>
    <section class="card span2">
      <div class="row" style="margin-bottom:12px"><h2 style="margin:0">คอร์สล่าสุด</h2><button class="secondary" style="min-height:36px;padding:7px 14px;font-size:12.5px" data-jump="courses">คอร์สทั้งหมด</button></div>
      ${c ? courseItem(c) : empty('ครูยังไม่ได้ลงทะเบียนคอร์สให้')}
    </section>
    <section class="card span2">
      <h2>การแจ้งเตือน</h2>
      <div class="stacklist">
        ${lowAlerts.map((x) => `<div class="hint warn" style="margin:0">⏳ ชั่วโมงคอร์ส ${safe(one('courses', x.course_id)?.name || '')} เหลือ ${balance(x)} ชม. สามารถเลือกต่อหรือยุติคอร์สได้</div>`).join('') || '<div class="hint" style="margin:0">ชั่วโมงเรียนทุกคอร์สอยู่ในสถานะปกติ</div>'}
        ${unpaid.length ? `<div class="hint warn" style="margin:0">มีค่าเรียนรอตรวจสอบ ${unpaid.length} รายการ ดูได้ในเมนูค่าเรียน</div>` : ''}
      </div>
    </section>
    <section class="card span2">
      <h2>ประกาศล่าสุด</h2>
      <div class="stacklist">
        ${(records.announcements || [])
          .slice()
          .sort((a, b) => new Date(b.created_at) - new Date(a.created_at))
          .slice(0, 2)
          .map((x) => `<div class="item" style="display:block"><b>${safe(x.title)}</b><div class="muted xs">${date(x.created_at)}</div><p class="note small" style="margin:6px 0 0">${safe(x.body)}</p></div>`)
          .join('') || empty('ยังไม่มีประกาศ')}
      </div>
    </section>
  </div>`;
}

function schedulePage() {
  const all = sessions();
  return `<div class="section"><div class="row"><h1 style="margin:0">ตารางเรียนของฉัน</h1>${tag(`${all.length} คลาส`)}</div><p class="muted small">ปุ่มเข้าห้องเรียนออนไลน์จะเปิดอัตโนมัติก่อนเวลาเริ่ม 15 นาที</p><div class="card stacklist">${all.map(classroom).join('') || empty('ครูยังไม่ได้กำหนดวันเรียน')}</div></div>`;
}

function coursesPage() {
  const attend = (records.attendance || []).slice().sort((a, b) => new Date(b.lesson_date || b.created_at) - new Date(a.lesson_date || a.created_at));
  const logs = attend
    .map((a) => {
      const se = one('class_sessions', a.session_id);
      return `<div class="item"><div><b>${safe(se?.topic || 'คลาสเรียน')}</b><div class="muted xs">${date(a.lesson_date || a.created_at)} · ${safe(se ? typeLabel(se) : '')}</div><div class="muted xs">${a.status === 'present' && a.check_in_at && a.check_out_at ? time(a.check_in_at) + '–' + time(a.check_out_at) + ' น.' : 'ไม่ได้บันทึกเวลาเข้า–ออก'}</div></div>${tag(a.status === 'present' ? `${hours(a.hours)} ชม.` : a.status === 'excused' ? 'ลา' : 'ขาด', a.status === 'present' ? '' : 'gray')}</div>`;
    })
    .join('');
  return `<div class="section"><h1>คอร์สเรียนและชั่วโมงของฉัน</h1><div class="bento">${allE().map((e) => `<div class="card span2">${courseItem(e)}</div>`).join('') || '<div class="card span4">' + empty('ยังไม่ได้ลงทะเบียนคอร์ส') + '</div>'}</div><section class="card"><h2>ประวัติลงเวลาเรียน</h2><div class="stacklist">${logs || empty('ยังไม่มีการบันทึกเวลาเรียน')}</div></section></div>`;
}

function leavePage() {
  const upcoming = sessions().filter((s) => s.status === 'scheduled' && new Date(s.starts_at) > new Date());
  const existing = records.leave_requests || [];
  return `<div class="section"><h1>แจ้งลาเรียน</h1><div class="bento"><section class="card span2"><h2>เลือกคลาสที่ต้องการลา</h2>${
    upcoming.length
      ? `<form id="leaveForm" class="stack"><div class="field"><label>วันและคลาสเรียน</label><select name="session_id" required>${upcoming
          .map((s) => `<option value="${safe(s.id)}">${safe(one('courses', s.course_id)?.name || '')} · ${safe(s.topic)} · ${date(s.starts_at)} ${time(s.starts_at)}</option>`)
          .join('')}</select></div><div class="field"><label>เหตุผลการลา</label><textarea name="reason" required maxlength="1000" placeholder="แจ้งเหตุผลให้ครูทราบ"></textarea></div><button type="submit">ส่งคำร้องลาเรียน</button></form>`
      : empty('ไม่มีคลาสในอนาคตที่แจ้งลาได้')
  }</section><section class="card span2"><h2>สถานะคำร้อง</h2><div class="stacklist">${
    existing
      .slice()
      .sort((a, b) => new Date(b.created_at) - new Date(a.created_at))
      .map(
        (l) =>
          `<div class="item"><div><b>${safe(one('class_sessions', l.session_id)?.topic || 'คลาสเรียน')}</b><div class="muted xs">${date(l.created_at)} · ${safe(l.reason)}</div></div>${tag(l.status === 'pending' ? 'รอครูตรวจ' : l.status === 'approved' ? 'รับทราบแล้ว' : 'ไม่อนุมัติ', l.status === 'pending' ? 'warn' : l.status === 'approved' ? '' : 'danger')}</div>`
      )
      .join('') || empty('ยังไม่เคยแจ้งลา')
  }</div></section></div></div>`;
}

function announcementsPage() {
  const arr = (records.announcements || []).slice().sort((a, b) => new Date(b.created_at) - new Date(a.created_at));
  return `<div class="section"><h1>ประกาศจากครู</h1><div class="stack">${arr
    .map((a) => `<div class="card"><div class="row" style="margin-bottom:8px"><h2 style="margin:0">${safe(a.title)}</h2><span class="muted xs">${date(a.created_at)}</span></div><div class="note small">${safe(a.body)}</div></div>`)
    .join('') || empty('ยังไม่มีประกาศ')}</div></div>`;
}

function financePage() {
  const arr = records.invoices || [];
  return `<div class="section"><h1>ติดตามค่าเรียน</h1><div class="card stacklist">${arr
    .map((i) => `<div class="item"><div><b>${money(i.amount)}</b><div class="muted xs">ครบกำหนด ${date(i.due_date + 'T12:00:00+07:00')}</div></div>${tag(i.status === 'paid' ? 'ชำระแล้ว' : i.status === 'void' ? 'ยกเลิก' : 'รอชำระ', i.status === 'unpaid' ? 'warn' : '')}</div>`)
    .join('') || empty('ยังไม่มีรายการค่าเรียน')}</div></div>`;
}

function requestsPage() {
  const arr = records.course_requests || [];
  return `<div class="section"><h1>คำขอต่อคอร์ส / ยุติคอร์ส</h1><div class="card stacklist">${arr
    .slice()
    .sort((a, b) => new Date(b.created_at) - new Date(a.created_at))
    .map(
      (x) =>
        `<div class="item"><div><b>${x.request_type === 'renew' ? 'ขอต่อคอร์ส' : 'ขอยุติเมื่อจบคอร์ส'}</b><div class="muted xs">${safe(one('courses', one('enrollments', x.enrollment_id)?.course_id)?.name || '')} · ${date(x.created_at)}</div></div>${tag(x.status === 'pending' ? 'รอครูดำเนินการ' : x.status === 'approved' ? 'ดำเนินการแล้ว' : 'ไม่อนุมัติ', x.status === 'pending' ? 'warn' : '')}</div>`
    )
    .join('') || empty('ยังไม่มีคำร้อง')}</div></div>`;
}

function render() {
  const pages = { overview, schedule: schedulePage, courses: coursesPage, leave: leavePage, announcements: announcementsPage, finance: financePage, requests: requestsPage };
  app.innerHTML = shell((pages[section] || overview)());
  $('#logout').onclick = logout;
  document.querySelectorAll('[data-tab],[data-jump]').forEach((b) => {
    b.onclick = () => {
      section = b.dataset.tab || b.dataset.jump;
      render();
      window.scrollTo({ top: 0, behavior: 'smooth' });
    };
  });
  document.querySelectorAll('[data-request]').forEach((b) => {
    b.onclick = async () => {
      const typ = b.dataset.request;
      const enid = b.dataset.en;
      const e = allE().find((x) => x.id === enid);
      if (!e || balance(e) > 4) return notify('ยังไม่ถึงเงื่อนไขต่อหรือยุติคอร์ส', true);
      if (!confirm(typ === 'renew' ? 'ยืนยันส่งคำขอต่อคอร์สให้ครู?' : 'ยืนยันส่งคำขอยุติเมื่อจบคอร์สให้ครู?')) return;
      b.disabled = true;
      try {
        const { error } = await db.from('awt_course_requests').insert({
          organization_id: ctx.organization_id,
          student_id: ctx.id,
          enrollment_id: enid,
          request_type: typ
        });
        if (error) throw error;
        await loadRecords();
        render();
        notify('ส่งคำขอถึงหลังบ้านครูแล้ว');
      } catch (err) {
        notify(err.message, true);
        b.disabled = false;
      }
    };
  });
  const form = $('#leaveForm');
  if (form) {
    form.onsubmit = async (ev) => {
      ev.preventDefault();
      const b = form.querySelector('button[type="submit"]');
      b.disabled = true;
      const v = Object.fromEntries(new FormData(form));
      try {
        if ((records.leave_requests || []).some((l) => l.session_id === v.session_id && l.status === 'pending')) {
          throw new Error('คลาสนี้มีคำร้องรอดำเนินการแล้ว');
        }
        const { error } = await db.from('awt_leave_requests').insert({
          organization_id: ctx.organization_id,
          student_id: ctx.id,
          session_id: v.session_id,
          reason: v.reason.trim()
        });
        if (error) throw error;
        await loadRecords();
        render();
        notify('ส่งคำร้องลาเรียนแล้ว');
      } catch (err) {
        notify(err.message, true);
        b.disabled = false;
      }
    };
  }
}

boot();
})();
