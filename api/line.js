'use strict';
const { createHmac, timingSafeEqual } = require('node:crypto');
const { db, send, goodId, textSafe, lineIdentity, currentLink, push, isEnrolledStudent, inviteStudentLookup } = require('../lib/awt-server');
const { linkCard, registrationSubmittedCard } = require('../lib/awt-flex');

async function getMany(table, col, ids, cols = '*') {
  if (!ids.length) return [];
  const { data, error } = await db().from(table).select(cols).in(col, ids).limit(500);
  if (error) throw error;
  return data || [];
}

async function scopedDashboard(link) {
  const studentId = link.student_id;
  const orgId = link.organization_id;
  const { data: student, error: sErr } = await db()
    .from('awt_students')
    .select('id,student_code,full_name,first_name,last_name,nickname,grade_level,school,photo_url,photo_drive_id,organization_id')
    .eq('id', studentId)
    .eq('organization_id', orgId)
    .single();
  if (sErr) throw sErr;
  const { data: enrollments, error: eErr } = await db()
    .from('awt_enrollments')
    .select('id,course_id,purchased_hours,created_at')
    .eq('student_id', studentId)
    .eq('organization_id', orgId)
    .limit(500);
  if (eErr) throw eErr;
  const coursesIds = [...new Set(enrollments.map((e) => e.course_id))];
  const eIds = enrollments.map((e) => e.id);
  const [courses, tx, attendance, participants, leave, invoices, requests, announcements] = await Promise.all([
    getMany('awt_courses', 'id', coursesIds, 'id,name'),
    getMany('awt_hour_transactions', 'enrollment_id', eIds, 'enrollment_id,delta_hours,created_at'),
    getMany('awt_attendance', 'enrollment_id', eIds, 'enrollment_id,session_id,hours,status,created_at,lesson_date,check_in_at,check_out_at'),
    getMany('awt_session_participants', 'enrollment_id', eIds, 'session_id,enrollment_id'),
    db()
      .from('awt_leave_requests')
      .select('id,session_id,reason,status,created_at')
      .eq('student_id', studentId)
      .eq('organization_id', orgId)
      .order('created_at', { ascending: false })
      .limit(100)
      .then(({ data, error }) => {
        if (error) throw error;
        return data || [];
      }),
    db()
      .from('awt_invoices')
      .select('id,amount,due_date,status')
      .eq('student_id', studentId)
      .eq('organization_id', orgId)
      .limit(100)
      .then(({ data, error }) => {
        if (error) throw error;
        return data || [];
      }),
    db()
      .from('awt_course_requests')
      .select('id,enrollment_id,request_type,status,created_at')
      .eq('student_id', studentId)
      .eq('organization_id', orgId)
      .limit(100)
      .then(({ data, error }) => {
        if (error) throw error;
        return data || [];
      }),
    db()
      .from('awt_announcements')
      .select('id,title,body,created_at')
      .eq('organization_id', orgId)
      .order('created_at', { ascending: false })
      .limit(30)
      .then(({ data, error }) => {
        if (error) throw error;
        return data || [];
      })
  ]);
  let sessions = [];
  if (coursesIds.length) {
    const { data, error } = await db()
      .from('awt_class_sessions')
      .select('id,course_id,topic,starts_at,ends_at,meeting_url,status,cancel_reason,session_type,group_label,participants_locked')
      .eq('organization_id', orgId)
      .in('course_id', coursesIds)
      .order('starts_at', { ascending: true })
      .limit(500);
    if (error) throw error;
    const mine = new Set(participants.map((p) => p.session_id));
    sessions = (data || []).filter((s) => !s.participants_locked || mine.has(s.id));
  }
  const allowedSessionIds = new Set(sessions.map((s) => s.id));
  const balances = enrollments.map((e) => ({
    ...e,
    remaining_hours:
      Math.round(
        (Number(e.purchased_hours || 0) +
          tx.filter((t) => t.enrollment_id === e.id).reduce((n, t) => n + Number(t.delta_hours || 0), 0)) *
          100
      ) / 100
  }));
  return {
    student,
    courses,
    enrollments: balances,
    sessions,
    attendance: attendance.filter((x) => allowedSessionIds.has(x.session_id)),
    leave: leave.filter((x) => allowedSessionIds.has(x.session_id)),
    invoices,
    requests,
    announcements,
    hasActiveEnrollment: balances.length > 0,
    notificationsEnabled: balances.length > 0 && link.notifications_enabled !== false
  };
}

module.exports = async (req, res) => {
  if (req.method !== 'POST') return send(res, 405, { error: 'Only POST allowed' });
  res.setHeader('Content-Security-Policy', "default-src 'none'; frame-ancestors 'none'");
  try {
    const body = req.body || {};
    if (!body || typeof body !== 'object') return send(res, 400, { error: 'Invalid JSON' });
    // Support LINE Messaging API Webhook verification & event pings (returns 200 OK cleanly)
    if (Array.isArray(body.events) && !body.action) {
      const secret = process.env.LINE_CHANNEL_SECRET;
      const sig = String(req.headers['x-line-signature'] || '');
      if (secret && sig && typeof req.rawBody === 'string') {
        const expected = createHmac('sha256', secret).update(req.rawBody).digest('base64');
        const a = Buffer.from(sig);
        const b = Buffer.from(expected);
        if (a.length !== b.length || !timingSafeEqual(a, b)) {
          return send(res, 401, { error: 'Invalid LINE signature' });
        }
      }
      return send(res, 200, { ok: true, webhook: true, received: body.events.length });
    }
    const action = String(body.action || '');
    const user = await lineIdentity(body.idToken);

    if (action === 'claim') {
      const code = textSafe(body.code, 45).toUpperCase();
      if (!/^AWT-[0-9A-F]{32}$/.test(code)) return send(res, 400, { error: 'รหัสเชิญไม่ถูกต้อง' });
      // Only allow students who have enrolled in at least one course to link LINE notifications.
      const invite = await inviteStudentLookup(code);
      if (invite && !(await isEnrolledStudent(invite.organization_id, invite.student_id))) {
        return send(res, 403, {
          error: 'เฉพาะนักเรียนที่ลงทะเบียนคอร์สเรียนแล้วเท่านั้นจึงจะผูก LINE แจ้งเตือนได้ กรุณาติดต่อครูเพื่อสมัครเรียนก่อน'
        });
      }
      const { data, error } = await db().rpc('awt_claim_line_invite_secure', {
        p_code: code,
        p_line_user_id: user.sub
      });
      if (error) return send(res, 400, { error: 'รหัสเชิญไม่ถูกต้อง หมดอายุ หรือถูกใช้แล้ว' });
      if (data?.linked !== true) return send(res, 500, { error: 'ไม่สามารถยืนยันการผูกบัญชีได้' });
      let confirmationStatus = 'not_sent';
      try {
        const { data: student, error: studentError } = await db()
          .from('awt_students')
          .select('full_name')
          .eq('id', (await currentLink(user.sub))?.student_id)
          .maybeSingle();
        if (studentError) throw studentError;
        await push(user.sub, linkCard(student, process.env.AWT_STUDENT_URL));
        confirmationStatus = 'accepted';
      } catch (notifyError) {
        console.warn('[AWT] LINE link confirmation could not be sent:', notifyError?.statusCode || 'error');
      }
      return send(res, 200, { ok: true, linked: true, confirmationStatus });
    }

    if (action === 'register') {
      const firstName = textSafe(body.firstName, 80);
      const lastName = textSafe(body.lastName, 80);
      const nickname = textSafe(body.nickname, 40);
      const gradeLevel = textSafe(body.gradeLevel, 40);
      const school = textSafe(body.school, 120);
      const preferredNote = textSafe(body.preferredNote, 300);
      if (!firstName || !lastName || !nickname || !gradeLevel || !school) {
        return send(res, 400, { error: 'กรุณากรอก ชื่อ นามสกุล ชื่อเล่น ระดับชั้น และโรงเรียนให้ครบถ้วน' });
      }
      const existingLink = await currentLink(user.sub);
      if (existingLink) {
        return send(res, 200, { ok: true, linked: true });
      }
      const { data: orgRow, error: orgErr } = await db()
        .from('awt_organizations')
        .select('id')
        .order('created_at', { ascending: true })
        .limit(1)
        .single();
      if (orgErr || !orgRow) return send(res, 500, { error: 'ยังไม่ได้ตั้งค่าองค์กรในระบบ' });

      let photoUrl = null;
      let photoDriveId = null;
      let driveUploaded = false;
      let photoWarning = '';
      const rawPhoto = String(body.photoBase64 || '').trim();
      if (rawPhoto) {
        const sheetWebhook = String(process.env.GOOGLE_SHEET_EXAM_WEBHOOK_URL || '').trim();
        if (sheetWebhook) {
          try {
            const upResp = await fetch(sheetWebhook, {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              redirect: 'follow',
              signal: AbortSignal.timeout(15000),
              body: JSON.stringify({
                action: 'upload-student-photo',
                folderId: '1a9pci7fRI0ysHnvbhyx7_bHyGwt_pGR6',
                fileName: `${nickname}_${firstName}_${lastName}`,
                mimeType: textSafe(body.photoMimeType || 'image/jpeg', 40),
                base64: rawPhoto,
                fullName: `${firstName} ${lastName}`,
                nickname,
                gradeLevel,
                school,
                note: preferredNote
              })
            });
            const upText = await upResp.text();
            let upJson = {};
            try { upJson = JSON.parse(upText); } catch (_) {}
            if (upResp.ok && upJson.ok && upJson.fileId) {
              photoUrl = upJson.photoUrl;
              photoDriveId = upJson.fileId;
              driveUploaded = true;
            } else {
              photoWarning = upJson.error || 'ยังไม่ได้อัปเดตสคริปต์ Google Drive (เก็บรูปสำรองไว้ในระบบแล้ว)';
            }
          } catch (upErr) {
            photoWarning = 'เชื่อมต่อ Google Drive ชั่วคราวไม่สำเร็จ (เก็บรูปสำรองไว้ในระบบแล้ว)';
          }
        }
        // Fallback compact data URL if Drive script not yet redeployed
        if (!photoUrl && rawPhoto.length <= 220000) {
          const mime = textSafe(body.photoMimeType || 'image/jpeg', 40);
          photoUrl = rawPhoto.startsWith('data:') ? rawPhoto : `data:${mime};base64,${rawPhoto}`;
        }
      }

      // Cancel any older rejected/pending registration for this LINE user and create fresh pending entry
      const { data: oldPending } = await db()
        .from('awt_student_registrations')
        .select('id')
        .eq('organization_id', orgRow.id)
        .eq('line_user_id', user.sub)
        .eq('status', 'pending')
        .order('created_at', { ascending: false })
        .limit(1)
        .maybeSingle();

      let regRow;
      if (oldPending?.id) {
        const { data: updated, error: uErr } = await db()
          .from('awt_student_registrations')
          .update({
            first_name: firstName,
            last_name: lastName,
            nickname,
            grade_level: gradeLevel,
            school,
            preferred_note: preferredNote || null,
            ...(photoUrl ? { photo_url: photoUrl, photo_drive_id: photoDriveId } : {}),
            status: 'pending',
            reject_reason: null
          })
          .eq('id', oldPending.id)
          .select('*')
          .single();
        if (uErr) throw uErr;
        regRow = updated;
      } else {
        const { data: inserted, error: iErr } = await db()
          .from('awt_student_registrations')
          .insert({
            organization_id: orgRow.id,
            line_user_id: user.sub,
            first_name: firstName,
            last_name: lastName,
            nickname,
            grade_level: gradeLevel,
            school,
            photo_url: photoUrl,
            photo_drive_id: photoDriveId,
            preferred_note: preferredNote || null,
            status: 'pending'
          })
          .select('*')
          .single();
        if (iErr) throw iErr;
        regRow = inserted;
      }

      // Notify student immediately via LINE OA: "สมัครสำเร็จ · รอครูอนุมัติ"
      let submittedNotified = false;
      try {
        await push(user.sub, registrationSubmittedCard({ registration: regRow, studentUrl: process.env.AWT_STUDENT_URL }));
        submittedNotified = true;
      } catch (notifyErr) {
        console.warn('[AWT] Registration submitted LINE push skipped:', notifyErr?.statusCode || notifyErr?.message || 'error');
      }

      return send(res, 200, { ok: true, linked: false, registration: regRow, driveUploaded, photoWarning, submittedNotified });
    }

    const link = await currentLink(user.sub);
    if (!link) {
      let registration = null;
      try {
        const { data: reg } = await db()
          .from('awt_student_registrations')
          .select('id,first_name,last_name,nickname,grade_level,school,photo_url,photo_drive_id,preferred_note,status,reject_reason,created_at')
          .eq('line_user_id', user.sub)
          .order('created_at', { ascending: false })
          .limit(1)
          .maybeSingle();
        registration = reg || null;
      } catch (_) {}
      return send(res, 200, { linked: false, registration });
    }

    if (action === 'dashboard' || action === 'status') {
      return send(res, 200, { linked: true, ...(action === 'dashboard' ? await scopedDashboard(link) : {}) });
    }

    if (action === 'toggle-notifications') {
      const enabled = Boolean(body.enabled);
      if (enabled && !(await isEnrolledStudent(link.organization_id, link.student_id))) {
        return send(res, 403, { error: 'เปิดรับแจ้งเตือน LINE ได้เฉพาะนักเรียนที่ลงทะเบียนคอร์สเรียนแล้วเท่านั้น' });
      }
      const { error } = await db()
        .from('awt_line_accounts')
        .update({ notifications_enabled: enabled })
        .eq('organization_id', link.organization_id)
        .eq('student_id', link.student_id)
        .eq('line_user_id', link.line_user_id);
      if (error) throw error;
      return send(res, 200, { ok: true, notificationsEnabled: enabled });
    }

    if (action === 'leave') {
      if (!goodId(body.sessionId)) return send(res, 400, { error: 'Invalid class ID' });
      const reason = textSafe(body.reason, 1000);
      if (reason.length < 3) return send(res, 400, { error: 'กรุณากรอกเหตุผลการลา' });
      const data = await scopedDashboard(link);
      const ss = data.sessions.find((s) => s.id === body.sessionId);
      if (!ss || ss.status !== 'scheduled' || new Date(ss.starts_at) <= new Date()) {
        return send(res, 400, { error: 'ไม่สามารถลาเรียนคลาสนี้ได้' });
      }
      if (data.leave.some((x) => x.session_id === ss.id && x.status === 'pending')) {
        return send(res, 409, { error: 'มีคำขอลาของคลาสนี้รอดำเนินการแล้ว' });
      }
      const { error } = await db().from('awt_leave_requests').insert({
        organization_id: link.organization_id,
        student_id: link.student_id,
        session_id: ss.id,
        reason,
        status: 'pending'
      });
      if (error) throw error;
      return send(res, 200, { ok: true });
    }

    if (action === 'course-request') {
      if (!goodId(body.enrollmentId) || !['renew', 'end'].includes(body.requestType)) {
        return send(res, 400, { error: 'ข้อมูลคำขอไม่ถูกต้อง' });
      }
      const data = await scopedDashboard(link);
      const en = data.enrollments.find((e) => e.id === body.enrollmentId);
      if (!en || en.remaining_hours > 4) {
        return send(res, 400, { error: 'ส่งคำขอได้เมื่อเหลือไม่เกิน 4 ชั่วโมง' });
      }
      const { error } = await db().from('awt_course_requests').insert({
        organization_id: link.organization_id,
        student_id: link.student_id,
        enrollment_id: en.id,
        request_type: body.requestType,
        status: 'pending'
      });
      if (error) return send(res, 409, { error: 'มีคำขอที่รอดำเนินการอยู่แล้ว' });
      return send(res, 200, { ok: true });
    }

    return send(res, 400, { error: 'Unknown action' });
  } catch (e) {
    return send(res, e.statusCode || 500, {
      error: e.statusCode ? e.message : 'ระบบเชื่อมต่อไม่พร้อม กรุณาลองอีกครั้ง'
    });
  }
};
