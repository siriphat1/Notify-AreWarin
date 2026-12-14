'use strict';
// AreWarin Tutor — Google Sheets Exam Bank Proxy Endpoint
// Saves database costs by storing Exam Questions & Student Attempts in Google Sheets.
// Configure via Vercel Env: GOOGLE_SHEET_EXAM_WEBHOOK_URL (or pass sheetUrl from Manager settings).

const localMemoryQuestions = [];
const localMemoryAttempts = [];
const localMemoryAttendance = [];

function sendJson(res, status, data) {
  res.statusCode = status;
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  res.setHeader('Cache-Control', 'no-store');
  res.end(JSON.stringify(data));
}

async function handleExamSheetsRequest(method, body = {}, query = {}) {
  const sheetUrl = String(body.sheetUrl || query.sheetUrl || process.env.GOOGLE_SHEET_EXAM_WEBHOOK_URL || '').trim();
  const reqAction = String(body.action || query.action || '').trim();

  if (method === 'GET' && reqAction === 'attendance') {
    if (sheetUrl) {
      try {
        const resp = await fetch(`${sheetUrl}${sheetUrl.includes('?') ? '&' : '?'}action=attendance`, { redirect: 'follow' });
        if (resp.ok) {
          const data = await resp.json();
          return { ok: true, storage: 'google-sheets', configured: true, records: data.records || [] };
        }
      } catch (err) {
        return { ok: true, storage: 'local-fallback', configured: true, warning: err.message, records: localMemoryAttendance };
      }
    }
    return { ok: true, storage: 'local-fallback', configured: false, records: localMemoryAttendance };
  }

  if (method === 'GET' || body.action === 'list') {
    if (sheetUrl) {
      try {
        const resp = await fetch(`${sheetUrl}${sheetUrl.includes('?') ? '&' : '?'}action=list`, { redirect: 'follow' });
        if (resp.ok) {
          const data = await resp.json();
          return { ok: true, storage: 'google-sheets', configured: true, questions: data.questions || [] };
        }
      } catch (err) {
        return { ok: true, storage: 'local-fallback', configured: true, warning: err.message, questions: localMemoryQuestions };
      }
    }
    return {
      ok: true,
      storage: 'local-fallback',
      configured: false,
      questions: localMemoryQuestions,
      attemptsCount: localMemoryAttempts.length,
      attendanceCount: localMemoryAttendance.length
    };
  }

  const action = body.action || 'add-question';
  if (action === 'upload-student-photo') {
    const b64 = String(body.base64 || '').trim();
    if (!b64) return { ok: false, error: 'ไม่พบไฟล์รูปภาพ' };
    if (b64.length > 2_500_000) return { ok: false, error: 'รูปภาพใหญ่เกินไป กรุณาเลือกรูปขนาดไม่เกิน 1.5 MB' };
    if (!sheetUrl) return { ok: false, error: 'ยังไม่ได้ตั้งค่า GOOGLE_SHEET_EXAM_WEBHOOK_URL' };
    try {
      const resp = await fetch(sheetUrl, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        redirect: 'follow',
        body: JSON.stringify({
          action: 'upload-student-photo',
          folderId: '1a9pci7fRI0ysHnvbhyx7_bHyGwt_pGR6',
          fileName: String(body.fileName || 'student_photo').slice(0, 80),
          mimeType: String(body.mimeType || 'image/jpeg').slice(0, 40),
          base64: b64,
          fullName: String(body.fullName || '').slice(0, 120),
          nickname: String(body.nickname || '').slice(0, 40),
          gradeLevel: String(body.gradeLevel || '').slice(0, 40),
          school: String(body.school || '').slice(0, 120),
          note: String(body.note || '').slice(0, 200)
        })
      });
      const txt = await resp.text();
      let data = {};
      try { data = JSON.parse(txt); } catch (_) { data = { ok: false, error: txt.slice(0, 200) }; }
      if (resp.ok && data.ok && data.fileId) {
        return { ok: true, storage: 'google-drive', fileId: data.fileId, photoUrl: data.photoUrl, driveLink: data.driveLink };
      }
      return { ok: false, error: data.error || 'อัปโหลดรูปขึ้น Google Drive ไม่สำเร็จ (กรุณา Deploy Code.gs เวอร์ชันใหม่)' };
    } catch (err) {
      return { ok: false, error: 'เชื่อมต่อ Google Drive ไม่สำเร็จ: ' + err.message };
    }
  }

  if (action === 'upload-payment-slip') {
    const b64 = String(body.base64 || '').trim();
    if (!b64) return { ok: false, error: 'ไม่พบไฟล์รูปสลิปโอนเงิน' };
    if (b64.length > 3_200_000) return { ok: false, error: 'รูปสลิปใหญ่เกินไป กรุณาเลือกรูปขนาดไม่เกิน 2 MB' };
    if (!sheetUrl) return { ok: false, error: 'ยังไม่ได้ตั้งค่า GOOGLE_SHEET_EXAM_WEBHOOK_URL' };
    try {
      const resp = await fetch(sheetUrl, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        redirect: 'follow',
        body: JSON.stringify({
          action: 'upload-payment-slip',
          folderId: '1a9pci7fRI0ysHnvbhyx7_bHyGwt_pGR6',
          subfolder: 'PaymentSlips',
          mimeType: String(body.mimeType || 'image/jpeg').slice(0, 40),
          base64: b64,
          studentCode: String(body.studentCode || '').slice(0, 40),
          studentName: String(body.studentName || '').slice(0, 120),
          invoiceId: String(body.invoiceId || '').slice(0, 80),
          amount: Number(body.amount || 0),
          couponCode: String(body.couponCode || '').slice(0, 40),
          note: String(body.note || '').slice(0, 200)
        })
      });
      const txt = await resp.text();
      let data = {};
      try { data = JSON.parse(txt); } catch (_) { data = { ok: false, error: txt.slice(0, 200) }; }
      if (resp.ok && data.ok && data.fileId) {
        return { ok: true, storage: 'google-drive', fileId: data.fileId, slipUrl: data.slipUrl, driveLink: data.driveLink, fileName: data.fileName };
      }
      return { ok: false, error: data.error || 'อัปโหลดสลิปขึ้น Google Drive ไม่สำเร็จ (กรุณากดอนุญาตสิทธิ์ DriveApp และ Deploy Code.gs เวอร์ชันใหม่)' };
    } catch (err) {
      return { ok: false, error: 'เชื่อมต่อ Google Drive ไม่สำเร็จ: ' + err.message };
    }
  }

  if (action === 'log-attendance') {
    const rec = { ...(body.record || body), timestamp: new Date().toISOString() };
    delete rec.action;
    delete rec.sheetUrl;
    localMemoryAttendance.push(rec);
    if (sheetUrl) {
      try {
        const resp = await fetch(sheetUrl, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          redirect: 'follow',
          body: JSON.stringify({ action: 'log-attendance', record: rec })
        });
        if (resp.ok) return { ok: true, storage: 'google-sheets', configured: true, record: rec };
      } catch (err) {
        return { ok: true, storage: 'local-fallback', configured: true, warning: err.message, record: rec };
      }
    }
    return { ok: true, storage: 'local-fallback', configured: false, record: rec };
  }

  if (action === 'sync-attendance-bulk' && Array.isArray(body.records)) {
    const recs = body.records.map((r) => ({ ...r, timestamp: r.timestamp || new Date().toISOString() }));
    localMemoryAttendance.push(...recs);
    if (sheetUrl) {
      try {
        const resp = await fetch(sheetUrl, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          redirect: 'follow',
          body: JSON.stringify({ action: 'sync-attendance-bulk', records: recs })
        });
        if (resp.ok) return { ok: true, storage: 'google-sheets', configured: true, count: recs.length };
      } catch (err) {
        return { ok: true, storage: 'local-fallback', configured: true, warning: err.message, count: recs.length };
      }
    }
    return { ok: true, storage: 'local-fallback', configured: false, count: recs.length };
  }
  if (action === 'add-question' && body.question) {
    const q = { ...body.question, id: body.question.id || ('gs_' + Date.now()) };
    localMemoryQuestions.push(q);
    if (sheetUrl) {
      try {
        const resp = await fetch(sheetUrl, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          redirect: 'follow',
          body: JSON.stringify({ action: 'add-question', question: q })
        });
        if (resp.ok) {
          const out = await resp.json().catch(() => ({}));
          return { ok: true, storage: 'google-sheets', configured: true, id: out.id || q.id, question: q };
        }
      } catch (err) {
        return { ok: true, storage: 'local-fallback', configured: true, warning: err.message, id: q.id, question: q };
      }
    }
    return { ok: true, storage: 'local-fallback', configured: false, id: q.id, question: q };
  }

  if (action === 'log-attempt') {
    const att = { ...body, timestamp: new Date().toISOString() };
    localMemoryAttempts.push(att);
    if (sheetUrl) {
      try {
        await fetch(sheetUrl, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          redirect: 'follow',
          body: JSON.stringify({ action: 'log-attempt', ...att })
        });
        return { ok: true, storage: 'google-sheets', configured: true };
      } catch (err) {
        return { ok: true, storage: 'local-fallback', configured: true, warning: err.message };
      }
    }
    return { ok: true, storage: 'local-fallback', configured: false };
  }

  return { ok: false, error: 'Unsupported action' };
}

module.exports = async function handler(req, res) {
  if (req.method === 'OPTIONS') {
    res.statusCode = 204;
    return res.end();
  }
  try {
    const body = req.method === 'POST'
      ? (typeof req.body === 'string' ? JSON.parse(req.body || '{}') : (req.body || {}))
      : {};
    const out = await handleExamSheetsRequest(req.method, body, req.query || {});
    return sendJson(res, 200, out);
  } catch (err) {
    return sendJson(res, 500, { ok: false, error: err.message || 'Exam Sheets error' });
  }
};

module.exports.handleExamSheetsRequest = handleExamSheetsRequest;
