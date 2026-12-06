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
