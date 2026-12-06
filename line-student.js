/* AreWarin Tutor OS v3.0 — LINE LIFF Student Portal. ID token verified by /api/line. */
(() => {
'use strict';

const app = document.getElementById('student-app');
const config = window.AWT_CONFIG || {};
const safe = (s) =>
  String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const date = (s) =>
  s ? new Intl.DateTimeFormat('th-TH', { timeZone: 'Asia/Bangkok', dateStyle: 'medium' }).format(new Date(s)) : '–';
const time = (s) =>
  s ? new Intl.DateTimeFormat('th-TH', { timeZone: 'Asia/Bangkok', hour: '2-digit', minute: '2-digit', hour12: false }).format(new Date(s)) : '–';
const num = (v) => Number(v || 0).toLocaleString('th-TH', { maximumFractionDigits: 2 });
const validUrl = (u) => {
  try {
    const x = new URL(u);
    return x.protocol === 'https:' ? x.toString() : null;
  } catch {
    return null;
  }
};
const friendUrl = `https://line.me/R/ti/p/${encodeURIComponent(config.lineOABasicId || '@876qlurq')}`;

let token = '';
let d = null;
let tab = 'home';
let linkNotice = '';

let toastTimer;
function toast(msg) {
  const el = document.getElementById('student-toast');
  if (!el) return;
  el.textContent = msg;
  el.classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => el.classList.remove('show'), 4000);
}

const purineBadge = (label = '✦ AreWarin Atelier') => `<span class="st-purine-badge">${label}</span>`;

function countdownLabel(iso) {
  const diffMs = new Date(iso).getTime() - Date.now();
  if (diffMs <= 0) return 'กำลังเรียน / ถึงเวลาแล้ว';
  const mins = Math.round(diffMs / 60000);
  if (mins < 60) return `อีก ${mins} นาที`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return `อีก ${hrs} ชม. ${mins % 60} น.`;
  const days = Math.floor(hrs / 24);
  return `อีก ${days} วัน`;
}

function message(err) {
  const m = typeof err === 'string' ? err : err?.message;
  return safe(m || 'ไม่สามารถโหลดข้อมูลได้');
}

function view(content) {
  app.innerHTML = content;
}

function lineShowcase() {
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
      <h1>สมุดการเรียนอัจฉริยะ<br>เชื่อมต่อ LINE OA โดยตรง</h1>
      <p>รับการ์ดแจ้งเตือนก่อนเรียน 1 วัน / 1 ชั่วโมง การ์ดสรุปชั่วโมงหลังเรียน พร้อมเช็กตารางเรียนและแจ้งลาได้ทันทีจาก LINE</p>
      <div class="st-chip-row">
        <span class="st-glass-chip">✦ การ์ดสรุปชั่วโมงสวยคมชัด</span>
        <span class="st-glass-chip">✦ เตือนคลาสอัตโนมัติ</span>
        <span class="st-glass-chip">✦ เข้าห้องเรียนได้ในคลิกเดียว</span>
      </div>
    </div>

    <div class="st-glass-cards">
      <div class="st-mini-card">
        <div style="display:flex;justify-content:space-between;font-size:10px;letter-spacing:.08em;font-weight:700;opacity:.88;margin-bottom:8px">
          <span>✦ LINE FLEX CARD</span>
          <span>AUTO NOTIFY</span>
        </div>
        <div style="font-family:var(--font-display);font-size:16px;font-weight:700;margin-bottom:3px">อีก 1 ชั่วโมงจะเริ่มเรียน</div>
        <div style="font-size:12px;opacity:.82">ชีววิทยา ม.ปลาย · 17:00–18:30 น.</div>
        <div class="st-mini-bar"><div></div></div>
        <div style="display:flex;justify-content:space-between;font-size:11.5px;opacity:.92">
          <span>สถานะ: พร้อมเข้าห้อง</span>
          <strong>LINE OA ✦</strong>
        </div>
      </div>
      <div class="st-mini-card">
        <div style="font-size:10px;letter-spacing:.08em;font-weight:700;opacity:.88;margin-bottom:8px">SECURE LINK</div>
        <div style="font-family:var(--font-display);font-size:22px;font-weight:700;line-height:1.2;margin-bottom:6px">ผูกครั้งเดียวจบ</div>
        <div style="font-size:12px;opacity:.84;line-height:1.5">ยืนยันตัวตนด้วย LINE ไม่ต้องจำรหัสผ่านใหม่</div>
      </div>
    </div>
  </section>`;
}

function authScreen(msg = '') {
  view(`
  <div class="st-auth-split">
    ${lineShowcase()}
    <section class="st-auth-panel">
      <div class="st-auth-top">
        ${purineBadge('✦ ขาวมุก–ฟ้าสกาย–ทองแชมเปญ')}
      </div>
      <div class="st-auth-card">
        <div class="eyebrow">STUDENT PORTAL · LINE</div>
        <h1 style="margin-top:6px">สมุดการเรียนของฉัน</h1>
        <p class="muted small" style="margin-bottom:20px">เข้าสู่ระบบด้วย LINE เพื่อตรวจตารางเรียน ชั่วโมงคงเหลือ แจ้งลา และรับการ์ดแจ้งเตือนอัตโนมัติ</p>
        ${msg ? `<div class="hint error" style="margin:0 0 16px">${safe(msg)}</div>` : ''}
        <button class="line-btn line-green" id="loginLine" style="width:100%;min-height:48px">เข้าสู่ระบบด้วย LINE →</button>
        <div class="line-actions" style="margin-top:10px">
          <a class="line-btn secondary" style="width:100%" href="${safe(friendUrl)}" target="_blank" rel="noopener">เพิ่มเพื่อน LINE OA เพื่อรับการ์ดแจ้งเตือน</a>
        </div>
        <div class="hint">ครูต้องเพิ่มรายชื่อนักเรียนและส่งรหัสเชิญให้ก่อนผูกบัญชีครั้งแรก</div>
        <div class="st-auth-links">
          <a href="./student-email.html" class="small">เข้าสู่ระบบด้วยอีเมล →</a>
          <a href="./index.html" class="small muted">เข้าสู่ระบบครูผู้สอน →</a>
        </div>
      </div>
    </section>
  </div>`);
  document.getElementById('loginLine').onclick = () => {
    if (!window.liff) return authScreen('LIFF SDK ยังไม่พร้อม กรุณารีเฟรชหน้า');
    window.liff.login();
  };
}

async function call(action, body = {}) {
  const resp = await fetch('/api/line', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ action, idToken: token, ...body }),
    cache: 'no-store'
  });
  const json = await resp.json().catch(() => ({ error: 'API ไม่ตอบกลับ' }));
  if (!resp.ok) throw new Error(json.error || 'เกิดข้อผิดพลาด');
  return json;
}

function claimScreen(msg = '') {
  view(`
  <div class="st-auth-split">
    ${lineShowcase()}
    <section class="st-auth-panel">
      <div class="st-auth-top">${purineBadge()}</div>
      <div class="st-auth-card">
        <div class="eyebrow">CONNECT LINE ACCOUNT</div>
        <h1 style="margin-top:6px">ผูกบัญชีนักเรียน</h1>
        <p class="muted small" style="margin-bottom:18px">กรอกรหัสเชิญที่ครูส่งให้เพื่อเปิดสมุดการเรียนและรับการ์ดแจ้งเตือนผ่าน LINE OA</p>
        ${msg ? `<div class="hint error" style="margin:0 0 16px">${safe(msg)}</div>` : ''}
        <form id="linkForm" class="line-field">
          <label for="code">รหัสเชิญ (ขึ้นต้นด้วย AWT-...)</label>
          <input class="line-input" id="code" name="code" autocomplete="off" placeholder="AWT-XXXXXXXX..." required maxlength="40" />
          <button class="line-btn line-green" type="submit" style="width:100%;margin-top:4px">ผูก LINE กับนักเรียน →</button>
        </form>
        <div class="line-actions">
          <a class="line-btn secondary" href="${safe(friendUrl)}" target="_blank" rel="noopener">เพิ่มเพื่อน LINE OA</a>
          <button class="line-btn outline" id="signout">เปลี่ยนบัญชี LINE</button>
        </div>
      </div>
    </section>
  </div>`);
  document.getElementById('linkForm').onsubmit = async (e) => {
    e.preventDefault();
    const btn = e.target.querySelector('button[type=submit]');
    btn.disabled = true;
    try {
      const result = await call('claim', { code: e.target.elements.code.value.trim() });
      linkNotice =
        result.confirmationStatus === 'accepted'
          ? 'ผูกบัญชีสำเร็จแล้ว! ระบบส่งการ์ดยืนยันไปที่แชต LINE OA เรียบร้อยแล้ว'
          : 'ผูกบัญชีสำเร็จแล้ว แต่ยังส่งการ์ดยืนยันไม่ได้ กรุณาเพิ่มเพื่อน LINE OA เพื่อรับการ์ดแจ้งเตือน';
      await load();
    } catch (err) {
      claimScreen(message(err));
    } finally {
      btn.disabled = false;
    }
  };
  document.getElementById('signout').onclick = () => window.liff.logout() || location.reload();
}

const course = (id) => d.courses.find((c) => c.id === id);
const classType = (s) =>
  s.session_type === 'individual' ? 'เรียนเดี่ยว' : s.session_type === 'mixed' ? 'เรียนกลุ่ม + เดี่ยว' : 'เรียนกลุ่ม';
const pill = (text, kind = '') => `<span class="line-tag ${kind}">${safe(text)}</span>`;
const listEmpty = (text) => `<p class="line-mut" style="margin:4px 0">${safe(text)}</p>`;

function shell(body) {
  const options = [
    ['home', 'ภาพรวม'],
    ['classes', 'ตารางเรียน'],
    ['courses', 'คอร์ส & ประวัติ'],
    ['leave', 'แจ้งลา'],
    ['finance', 'ค่าเรียน'],
    ['news', 'ประกาศ']
  ];
  view(`
  <div class="line-app">
    <header class="line-head">
      <div class="line-brand-wrap">
        <div class="st-logo-mark">✦</div>
        <div>
          <div class="line-brand">AreWarin Tutor</div>
          <div class="line-sub">สมุดการเรียน · ${safe(d.student.full_name)}</div>
        </div>
      </div>
      <div style="display:flex;align-items:center;gap:8px">
        ${purineBadge()}
        <button class="line-btn secondary" style="min-height:36px;padding:7px 13px;font-size:.82rem" id="refresh">อัปเดต</button>
      </div>
    </header>
    <nav class="line-tabs">
      ${options.map(([id, name]) => `<button data-tab="${id}" class="${tab === id ? 'active' : ''}">${name}</button>`).join('')}
    </nav>
    ${linkNotice ? `<div class="line-note" role="status">${safe(linkNotice)}</div>` : ''}
    ${body}
    <p class="line-mut line-small" style="text-align:center;margin:26px 0 0">AreWarin Tutor OS v3.0 · บัญชีผูกผ่าน LINE อย่างปลอดภัย</p>
  </div>`);
  document.getElementById('refresh').onclick = load;
  document.querySelectorAll('[data-tab]').forEach((b) => (b.onclick = () => {
    tab = b.dataset.tab;
    render();
  }));
}

function classItem(s) {
  const join = validUrl(s.meeting_url);
  const now = Date.now();
  const start = new Date(s.starts_at).getTime();
  const end = new Date(s.ends_at).getTime();
  const canJoin = s.status === 'scheduled' && join && now >= start - 15 * 60000 && now <= end;
  return `
  <div class="line-item">
    <div>
      <b>${safe(s.topic)}</b>
      <div class="line-mut line-small">${safe(course(s.course_id)?.name || '')} · ${safe(classType(s))}${s.group_label ? ' · ' + safe(s.group_label) : ''}</div>
      <div class="line-mut line-small">${date(s.starts_at)} · ${time(s.starts_at)}–${time(s.ends_at)} น.</div>
      ${s.status === 'scheduled' && start > now ? `<div style="margin-top:6px">${pill('⏳ ' + countdownLabel(s.starts_at))}</div>` : ''}
      ${s.status === 'cancelled' ? `<div class="line-mut line-small" style="margin-top:4px">เหตุผลยกเลิก: ${safe(s.cancel_reason || 'ครูยกเลิกคลาส')}</div>` : ''}
    </div>
    <div>
      ${
        s.status === 'cancelled'
          ? pill('ยกเลิก', 'danger')
          : s.status === 'completed'
          ? pill('จบแล้ว')
          : canJoin
          ? `<a class="line-btn line-green" href="${safe(join)}" target="_blank" rel="noopener noreferrer">เข้าห้องเรียน ↗</a>`
          : join
          ? pill(now < start - 15 * 60000 ? 'เปิดก่อนเรียน 15 นาที' : 'ปิดห้องแล้ว')
          : pill('ออนไซต์ / ยังไม่มีลิงก์')
      }
    </div>
  </div>`;
}

function courseItem(e) {
  const used = Math.max(0, Number(e.purchased_hours) - Number(e.remaining_hours));
  const pct = Math.max(0, Math.min(100, (used / Math.max(1, Number(e.purchased_hours))) * 100));
  const req = d.requests.find((r) => r.enrollment_id === e.id && r.status === 'pending');
  const isLow = Number(e.remaining_hours) <= 4;
  return `
  <div class="line-item" style="display:block">
    <div class="line-row">
      <b>${safe(course(e.course_id)?.name || 'คอร์สเรียน')}</b>
      ${pill(isLow ? 'ใกล้หมด (≤ 4 ชม.)' : 'กำลังเรียน', isLow ? 'warn' : '')}
    </div>
    <div class="line-progress ${isLow ? 'warn' : ''}"><div style="width:${pct}%"></div></div>
    <div class="line-row line-small">
      <span class="line-mut">ใช้ไปแล้ว ${num(used)} / ${num(e.purchased_hours)} ชม.</span>
      <b>คงเหลือ ${num(e.remaining_hours)} ชม.</b>
    </div>
    ${
      isLow
        ? `<div class="line-actions">${
            req
              ? pill('ส่งคำขอเรียบร้อย รอครูรับเรื่อง', 'warn')
              : `<button class="line-btn" data-course="${safe(e.id)}" data-type="renew">ขอต่อคอร์ส</button><button class="line-btn outline" data-course="${safe(e.id)}" data-type="end">ยุติเมื่อจบคอร์ส</button>`
          }</div>`
        : ''
    }
  </div>`;
}

function home() {
  const total = d.enrollments.reduce((n, e) => n + Number(e.purchased_hours), 0);
  const remain = d.enrollments.reduce((n, e) => n + Number(e.remaining_hours), 0);
  const next = d.sessions.find((s) => s.status === 'scheduled' && new Date(s.ends_at) > new Date());
  const unpaidCount = d.invoices.filter((i) => i.status === 'unpaid').length;

  return `
  <div class="line-grid">
    <section class="line-card line-hero wide">
      <div class="line-sub">MY LEARNING SPACE</div>
      <h1>สวัสดี ${safe(d.student.full_name)}</h1>
      <div class="line-sub">ติดตามตารางเรียน ชั่วโมงคงเหลือ และรับการ์ดสรุปการเรียนผ่าน LINE</div>
      <div style="margin-top:16px;display:flex;gap:8px;flex-wrap:wrap">
        ${pill('รหัส ' + d.student.student_code, 'glass')}
        ${pill(d.notificationsEnabled ? '● รับการ์ดแจ้งเตือน LINE' : 'ปิดรับแจ้งเตือนชั่วคราว', 'glass')}
      </div>
    </section>

    <section class="line-card">
      <div class="line-mut">ชั่วโมงที่ลงทั้งหมด</div>
      <div class="line-metric">${num(total)} ชม.</div>
      <div class="line-mut line-small">${d.enrollments.length} คอร์สเรียน</div>
    </section>

    <section class="line-card">
      <div class="line-mut">ชั่วโมงคงเหลือ</div>
      <div class="line-metric">${num(remain)} ชม.</div>
      <div class="line-mut line-small">${unpaidCount ? `มีค่าเรียนรอชำระ ${unpaidCount} รายการ` : 'สถานะปกติ'}</div>
    </section>

    <section class="line-card full">
      <div class="notify-bar">
        <div>
          <b>การแจ้งเตือนรูปแบบการ์ดผ่าน LINE OA</b>
          <div class="line-mut line-small">${d.notificationsEnabled ? 'เปิดอยู่ — รับการ์ดสรุปเรียน เตือนก่อนคลาส 1 วัน/1 ชม. และประกาศสำคัญ' : 'ปิดอยู่ — คุณจะไม่ได้รับการ์ดแจ้งเตือนอัตโนมัติจนกว่าจะเปิดอีกครั้ง'}</div>
        </div>
        <button class="line-btn ${d.notificationsEnabled ? 'secondary' : 'line-green'}" id="toggleNotify">
          ${d.notificationsEnabled ? 'ปิดแจ้งเตือนชั่วคราว' : 'เปิดรับการ์ด LINE'}
        </button>
      </div>
    </section>

    <section class="line-card full">
      <h2 class="line-title">คลาสเรียนถัดไป</h2>
      ${next ? classItem(next) : listEmpty('ยังไม่มีกำหนดคลาสเรียนในอนาคต')}
    </section>

    <section class="line-card full">
      <h2 class="line-title">คอร์สเรียนล่าสุด</h2>
      ${[...d.enrollments].sort((a, b) => new Date(b.created_at) - new Date(a.created_at)).slice(0, 2).map(courseItem).join('') || listEmpty('ยังไม่มีคอร์สที่ลงทะเบียน')}
    </section>

    ${
      d.enrollments.some((e) => Number(e.remaining_hours) <= 4)
        ? `<section class="line-card full"><div class="line-note warn">⏳ มีคอร์สที่เหลือไม่เกิน 4 ชั่วโมง สามารถกดขอต่อคอร์สหรือยุติได้ทันทีจากการ์ดคอร์สด้านบน</div></section>`
        : ''
    }

    <section class="line-card full">
      <h2 class="line-title">ประกาศล่าสุด</h2>
      ${
        d.announcements
          .slice(0, 2)
          .map(
            (a) =>
              `<div class="line-item" style="display:block"><b>${safe(a.title)}</b><div class="line-mut line-small" style="margin-top:4px;white-space:pre-wrap">${safe(a.body)}</div></div>`
          )
          .join('') || listEmpty('ยังไม่มีประกาศจากครู')
      }
    </section>
  </div>`;
}

function classes() {
  return `<section class="line-card"><h2 class="line-title">ตารางเรียนทั้งหมดของฉัน</h2>${d.sessions.map((s) => classItem(s)).join('') || listEmpty('ยังไม่มีคลาสเรียน')}</section>`;
}

function courses() {
  return `
  <section class="line-card">
    <h2 class="line-title">แพ็กเกจชั่วโมงเรียน</h2>
    ${d.enrollments.map(courseItem).join('') || listEmpty('ยังไม่ได้ลงคอร์ส')}
  </section>
  <section class="line-card" style="margin-top:14px">
    <h2 class="line-title">ประวัติการเข้าเรียนล่าสุด</h2>
    ${
      d.attendance
        .slice()
        .reverse()
        .slice(0, 30)
        .map(
          (a) => `
      <div class="line-item">
        <div>
          <b>${safe(d.sessions.find((s) => s.id === a.session_id)?.topic || 'คลาสเรียน')}</b>
          <div class="line-mut line-small">${date(a.lesson_date || a.created_at)}${a.status === 'present' && a.check_in_at ? ` · ${time(a.check_in_at)}–${time(a.check_out_at)} น.` : ''}</div>
        </div>
        ${pill(a.status === 'present' ? `${num(a.hours)} ชม.` : a.status === 'excused' ? 'ลาเรียน' : 'ขาดเรียน', a.status === 'excused' ? 'warn' : a.status === 'absent' ? 'danger' : '')}
      </div>`
        )
        .join('') || listEmpty('ยังไม่มีประวัติการเข้าเรียน')
    }
  </section>`;
}

function leave() {
  const valid = d.sessions.filter((s) => s.status === 'scheduled' && new Date(s.starts_at) > new Date());
  return `
  <section class="line-card">
    <h2 class="line-title">แจ้งลาเรียนออนไลน์</h2>
    ${
      valid.length
        ? `<form id="leaveForm">
            <div class="line-field">
              <label>เลือกวันและคลาสที่จะลา</label>
              <select name="sessionId" class="line-input" required>
                ${valid.map((s) => `<option value="${safe(s.id)}">${date(s.starts_at)} ${time(s.starts_at)} — ${safe(s.topic)} (${safe(classType(s))})</option>`).join('')}
              </select>
            </div>
            <div class="line-field">
              <label>เหตุผลการลา</label>
              <textarea class="line-input" name="reason" minlength="3" maxlength="1000" rows="3" required placeholder="ระบุเหตุผลการลา…"></textarea>
            </div>
            <button class="line-btn" type="submit">ส่งคำร้องลาเรียน</button>
          </form>`
        : listEmpty('ไม่มีคลาสในอนาคตที่สามารถแจ้งลาได้')
    }
    <h2 class="line-title" style="margin-top:24px">ประวัติคำร้องลา</h2>
    ${
      d.leave
        .map(
          (x) => `
      <div class="line-item">
        <div>
          <b>${safe(d.sessions.find((s) => s.id === x.session_id)?.topic || 'คลาส')}</b>
          <div class="line-mut line-small">${safe(x.reason)}</div>
        </div>
        ${pill(x.status === 'pending' ? 'รอครูตรวจ' : x.status === 'approved' ? 'รับทราบแล้ว' : 'ไม่อนุมัติ', x.status === 'pending' ? 'warn' : x.status === 'rejected' ? 'danger' : '')}
      </div>`
        )
        .join('') || listEmpty('ยังไม่มีคำร้องลา')
    }
  </section>`;
}

function finance() {
  return `
  <section class="line-card">
    <h2 class="line-title">ติดตามรายการค่าเรียน</h2>
    ${
      d.invoices
        .map(
          (i) => `
      <div class="line-item">
        <div>
          <b>฿${num(i.amount)} บาท</b>
          <div class="line-mut line-small">ครบกำหนด ${date(i.due_date + 'T12:00:00+07:00')}</div>
        </div>
        ${pill(i.status === 'paid' ? 'ชำระแล้ว' : i.status === 'void' ? 'ยกเลิก' : 'รอชำระ', i.status === 'unpaid' ? 'warn' : '')}
      </div>`
        )
        .join('') || listEmpty('ยังไม่มีรายการค่าเรียน')
    }
  </section>`;
}

function news() {
  return `
  <section class="line-card">
    <h2 class="line-title">ประกาศจากครูผู้สอน</h2>
    ${
      d.announcements
        .map(
          (a) => `
      <div class="line-item" style="display:block">
        <div class="line-row"><b>${safe(a.title)}</b><span class="line-mut line-small">${date(a.created_at)}</span></div>
        <p style="margin:8px 0 0;white-space:pre-wrap;line-height:1.65">${safe(a.body)}</p>
      </div>`
        )
        .join('') || listEmpty('ยังไม่มีประกาศ')
    }
  </section>`;
}

function render() {
  if (!d) return;
  const pages = { home, classes, courses, leave, finance, news };
  shell((pages[tab] || home)());

  const toggleBtn = document.getElementById('toggleNotify');
  if (toggleBtn) {
    toggleBtn.onclick = async () => {
      toggleBtn.disabled = true;
      try {
        const nextVal = !d.notificationsEnabled;
        await call('toggle-notifications', { enabled: nextVal });
        d.notificationsEnabled = nextVal;
        toast(nextVal ? 'เปิดรับการ์ดแจ้งเตือน LINE เรียบร้อยแล้ว' : 'ปิดรับการแจ้งเตือนชั่วคราวแล้ว');
        render();
      } catch (e) {
        toast(message(e));
        toggleBtn.disabled = false;
      }
    };
  }

  document.querySelectorAll('[data-course]').forEach((b) => {
    b.onclick = async () => {
      const type = b.dataset.type;
      if (!confirm(type === 'renew' ? 'ต้องการส่งคำขอต่อคอร์สให้ครู?' : 'ต้องการส่งคำขอยุติเมื่อจบคอร์ส?')) return;
      b.disabled = true;
      try {
        await call('course-request', { enrollmentId: b.dataset.course, requestType: type });
        toast('ส่งคำขอเรียบร้อยแล้ว');
        await load();
      } catch (e) {
        toast(message(e));
        b.disabled = false;
      }
    };
  });

  const f = document.getElementById('leaveForm');
  if (f) {
    f.onsubmit = async (e) => {
      e.preventDefault();
      const submitBtn = f.querySelector('[type=submit]');
      submitBtn.disabled = true;
      try {
        await call('leave', { sessionId: f.elements.sessionId.value, reason: f.elements.reason.value.trim() });
        toast('ส่งคำร้องลาเรียนเรียบร้อยแล้ว');
        await load();
      } catch (err) {
        toast(message(err));
        submitBtn.disabled = false;
      }
    };
  }
}

async function load() {
  view('<div class="line-auth"><section class="line-card" style="text-align:center"><div class="st-loader-mark">✦</div><div class="st-spin"></div><p class="line-mut" style="margin:0">กำลังโหลดข้อมูลจาก Supabase…</p></section></div>');
  try {
    const r = await call('dashboard');
    if (!r.linked) {
      claimScreen();
      return;
    }
    d = r;
    render();
  } catch (e) {
    view(
      `<div class="line-auth"><section class="line-card"><h1>โหลดข้อมูลไม่สำเร็จ</h1>${linkNotice ? `<div class="line-note">${safe(linkNotice)}</div>` : ''}<div class="line-note line-error">${message(e)}</div><button id="retry" class="line-btn">ลองอีกครั้ง</button></section></div>`
    );
    document.getElementById('retry').onclick = load;
  }
}

async function init() {
  if (!window.liff || !config.liffId) {
    authScreen('ยังไม่ได้ตั้งค่า LIFF ID');
    return;
  }
  try {
    await window.liff.init({ liffId: config.liffId });
    if (!window.liff.isLoggedIn()) {
      authScreen();
      return;
    }
    token = window.liff.getIDToken();
    if (!token) throw new Error('ไม่ได้รับ LINE ID Token กรุณาเปิด openid scope ใน LIFF');
    await load();
  } catch (e) {
    authScreen(message(e));
  }
}

init();
})();
