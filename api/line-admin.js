'use strict';
const { db, send, goodId, textSafe, manager, push, attendanceSummary, isEnrolledStudent, enrolledStudentSet } = require('../lib/awt-server');
const {
  linkCard,
  attendanceCard,
  testCard,
  classCard,
  lowHoursCard,
  invoiceCard,
  leaveStatusCard,
  courseRequestCard,
  announcementCard,
  parentReportCard
} = require('../lib/awt-flex');

const VALID_THEMES = new Set(['purine', 'champagne', 'emerald', 'indigo', 'amber', 'rose', 'slate']);

async function recipientsForSession(ss) {
  let ens = [];
  if (ss.participants_locked) {
    const { data, error } = await db()
      .from('awt_session_participants')
      .select('enrollment_id')
      .eq('session_id', ss.id)
      .eq('organization_id', ss.organization_id)
      .limit(500);
    if (error) throw error;
    const ids = (data || []).map((p) => p.enrollment_id);
    if (ids.length) {
      const r = await db()
        .from('awt_enrollments')
        .select('student_id')
        .eq('organization_id', ss.organization_id)
        .in('id', ids);
      if (r.error) throw r.error;
      ens = r.data || [];
    }
  } else {
    const r = await db()
      .from('awt_enrollments')
      .select('student_id')
      .eq('organization_id', ss.organization_id)
      .eq('course_id', ss.course_id)
      .limit(500);
    if (r.error) throw r.error;
    ens = r.data || [];
  }
  const students = [...new Set(ens.map((e) => e.student_id))];
  if (!students.length) return [];
  const { data, error } = await db()
    .from('awt_line_accounts')
    .select('line_user_id,student_id')
    .eq('organization_id', ss.organization_id)
    .in('student_id', students)
    .eq('notifications_enabled', true);
  if (error) throw error;
  return data || [];
}

async function getLinkedAccount(orgId, studentId) {
  const { data, error } = await db()
    .from('awt_line_accounts')
    .select('line_user_id,student_id,notifications_enabled,linked_at')
    .eq('organization_id', orgId)
    .eq('student_id', studentId)
    .eq('notifications_enabled', true)
    .maybeSingle();
  if (error) throw error;
  return data;
}

async function recordManualJob(orgId, studentId, kind, status, receipt = null, extra = {}) {
  try {
    await db().from('awt_notification_jobs').insert({
      organization_id: orgId,
      student_id: studentId,
      session_id: extra.sessionId || null,
      enrollment_id: extra.enrollmentId || null,
      kind: String(kind).slice(0, 120),
      scheduled_at: new Date().toISOString(),
      status,
      attempts: 1,
      provider_message_id: receipt || null
    });
  } catch (err) {
    // Logging should never fail a successful push
    console.warn('[AWT] Job log insert skipped:', err?.message || 'error');
  }
}

module.exports = async (req, res) => {
  if (req.method !== 'POST') return send(res, 405, { error: 'Only POST' });
  try {
    const admin = await manager(req);
    const body = req.body || {};
    const action = String(body.action || '');
    const studentUrl = process.env.AWT_STUDENT_URL;

    // 1. Fetch LINE linked student accounts & recent notification delivery logs
    if (action === 'linked-status') {
      const [accountsRes, jobsRes] = await Promise.all([
        db()
          .from('awt_line_accounts')
          .select('student_id,notifications_enabled,linked_at')
          .eq('organization_id', admin.organization_id)
          .limit(500),
        db()
          .from('awt_notification_jobs')
          .select('id,student_id,session_id,enrollment_id,kind,status,attempts,scheduled_at,created_at')
          .eq('organization_id', admin.organization_id)
          .order('created_at', { ascending: false })
          .limit(40)
      ]);
      if (accountsRes.error) throw accountsRes.error;
      if (jobsRes.error) throw jobsRes.error;
      return send(res, 200, {
        ok: true,
        accounts: accountsRes.data || [],
        jobs: jobsRes.data || []
      });
    }

    // 2. Attendance summary Flex Card (idempotent via unique job index)
    if (action === 'attendance-notify') {
      if (!goodId(body.enrollmentId) || !goodId(body.sessionId)) {
        return send(res, 400, { error: 'ข้อมูลการลงเวลาไม่ถูกต้อง' });
      }
      const summary = await attendanceSummary(admin.organization_id, body.enrollmentId, body.sessionId);
      if (!summary) return send(res, 409, { error: 'ยังไม่มีการลงเวลาที่บันทึกสำเร็จ' });
      if (!summary.line || summary.line.notifications_enabled === false) {
        return send(res, 200, {
          ok: true,
          notification: 'not_linked',
          message: 'บันทึกเวลาแล้ว แต่ยังไม่ได้ผูก LINE หรือปิดรับแจ้งเตือน'
        });
      }
      const kind = summary.kind;
      const scope = () =>
        db()
          .from('awt_notification_jobs')
          .select('id,status,attempts')
          .eq('organization_id', admin.organization_id)
          .eq('student_id', summary.enrollment.student_id)
          .eq('session_id', body.sessionId)
          .eq('kind', kind);

      const created = await db()
        .from('awt_notification_jobs')
        .insert({
          organization_id: admin.organization_id,
          student_id: summary.enrollment.student_id,
          session_id: body.sessionId,
          enrollment_id: body.enrollmentId,
          kind,
          scheduled_at: new Date().toISOString(),
          status: 'pending'
        })
        .select('id,status,attempts')
        .maybeSingle();

      if (created.error && created.error.code !== '23505') throw created.error;
      const job = created.data || (await scope().maybeSingle()).data;
      if (!job) return send(res, 503, { error: 'ไม่สามารถตรวจสอบรายการแจ้งเตือน' });
      if (job.status === 'sent') {
        return send(res, 200, { ok: true, notification: 'already_sent', message: 'แจ้งเตือนรายการนี้แล้ว' });
      }
      if (job.status === 'processing') {
        return send(res, 200, { ok: true, notification: 'processing', message: 'LINE กำลังประมวลผลข้อความ' });
      }

      const lock = await db()
        .from('awt_notification_jobs')
        .update({
          status: 'processing',
          attempts: (job.attempts || 0) + 1,
          locked_at: new Date().toISOString()
        })
        .eq('id', job.id)
        .in('status', ['pending', 'failed'])
        .select('id')
        .maybeSingle();
      if (lock.error) throw lock.error;
      if (!lock.data) {
        return send(res, 200, { ok: true, notification: 'processing', message: 'LINE กำลังประมวลผลข้อความ' });
      }

      try {
        const receipt = await push(summary.line.line_user_id, attendanceCard(summary, studentUrl));
        const saved = await db()
          .from('awt_notification_jobs')
          .update({ status: 'sent', provider_message_id: receipt, locked_at: null })
          .eq('id', job.id);
        if (saved.error) throw saved.error;
        return send(res, 200, { ok: true, notification: 'accepted', message: 'ส่งการ์ดสรุปการเรียนไป LINE เรียบร้อยแล้ว' });
      } catch (err) {
        await db()
          .from('awt_notification_jobs')
          .update({ status: 'failed', locked_at: null })
          .eq('id', job.id);
        return send(res, 502, {
          error: 'บันทึกเวลาแล้ว แต่ LINE ส่งข้อความไม่สำเร็จ กรุณาตรวจ Token และการเพิ่มเพื่อน OA'
        });
      }
    }

    // 3. Link Confirmation Card (enrolled students only)
    if (action === 'link-confirmation') {
      if (!goodId(body.studentId)) return send(res, 400, { error: 'Invalid student ID' });
      if (!(await isEnrolledStudent(admin.organization_id, body.studentId))) {
        return send(res, 403, { error: 'นักเรียนยังไม่ได้ลงทะเบียนคอร์สเรียน ระบบแจ้งเตือน LINE ใช้ได้เฉพาะผู้ที่ลงเรียนแล้วเท่านั้น' });
      }
      const link = await getLinkedAccount(admin.organization_id, body.studentId);
      if (!link) return send(res, 404, { error: 'นักเรียนยังไม่ได้ผูก LINE หรือปิดรับแจ้งเตือน' });
      const { data: student, error: studentError } = await db()
        .from('awt_students')
        .select('full_name')
        .eq('id', body.studentId)
        .eq('organization_id', admin.organization_id)
        .single();
      if (studentError) throw studentError;
      const receipt = await push(link.line_user_id, linkCard(student, studentUrl));
      await recordManualJob(admin.organization_id, body.studentId, `link_${Date.now()}`, 'sent', receipt);
      return send(res, 200, { ok: true, accepted: 1 });
    }

    // 4. Test Card (enrolled students only)
    if (action === 'test') {
      if (!goodId(body.studentId)) return send(res, 400, { error: 'Invalid student ID' });
      if (!(await isEnrolledStudent(admin.organization_id, body.studentId))) {
        return send(res, 403, { error: 'นักเรียนยังไม่ได้ลงทะเบียนคอร์สเรียน จึงไม่สามารถส่งแจ้งเตือน LINE ได้' });
      }
      const link = await getLinkedAccount(admin.organization_id, body.studentId);
      if (!link) return send(res, 404, { error: 'นักเรียนยังไม่ได้ผูก LINE หรือปิดรับแจ้งเตือน' });
      const themeName = VALID_THEMES.has(body.themeName) ? body.themeName : 'purine';
      const receipt = await push(link.line_user_id, testCard(studentUrl, themeName));
      await recordManualJob(admin.organization_id, body.studentId, `test_${Date.now()}`, 'sent', receipt);
      return send(res, 200, { ok: true, sent: 1 });
    }

    // 5. Instant Class Reminder Card to all linked participants
    if (action === 'class-reminder') {
      if (!goodId(body.sessionId)) return send(res, 400, { error: 'Invalid class ID' });
      const { data: ss, error } = await db()
        .from('awt_class_sessions')
        .select('id,organization_id,topic,course_id,starts_at,ends_at,meeting_url,session_type,group_label,status,participants_locked')
        .eq('id', body.sessionId)
        .eq('organization_id', admin.organization_id)
        .single();
      if (error) throw error;
      if (ss.status !== 'scheduled') return send(res, 409, { error: 'ส่งแจ้งเตือนได้เฉพาะคลาสที่กำหนดไว้เท่านั้น' });
      const [{ data: course }, targets] = await Promise.all([
        db().from('awt_courses').select('name').eq('id', ss.course_id).maybeSingle(),
        recipientsForSession(ss)
      ]);
      if (!targets.length) {
        return send(res, 200, { ok: true, sent: 0, failed: 0, linkedStudents: 0, message: 'ยังไม่มีนักเรียนที่ผูก LINE ในคลาสนี้' });
      }
      const flexMsg = classCard(ss, 'reminder', studentUrl, course?.name || '');
      let sent = 0;
      let failed = 0;
      for (const t of targets) {
        try {
          const receipt = await push(t.line_user_id, flexMsg);
          await recordManualJob(ss.organization_id, t.student_id, `manual_reminder_${Date.now()}`, 'sent', receipt, {
            sessionId: ss.id
          });
          sent++;
        } catch {
          await recordManualJob(ss.organization_id, t.student_id, `manual_reminder_${Date.now()}`, 'failed', null, {
            sessionId: ss.id
          });
          failed++;
        }
      }
      return send(res, 200, { ok: true, sent, failed, linkedStudents: targets.length });
    }

    // 6. Cancel Class Card
    if (action === 'cancel-class') {
      if (!goodId(body.sessionId)) return send(res, 400, { error: 'Invalid class ID' });
      const { data: ss, error } = await db()
        .from('awt_class_sessions')
        .select('id,organization_id,topic,course_id,starts_at,ends_at,session_type,group_label,status,cancel_reason,participants_locked')
        .eq('id', body.sessionId)
        .eq('organization_id', admin.organization_id)
        .single();
      if (error) throw error;
      if (ss.status !== 'cancelled') return send(res, 409, { error: 'คลาสยังไม่ถูกยกเลิกในฐานข้อมูล' });
      const [{ data: course }, targets] = await Promise.all([
        db().from('awt_courses').select('name').eq('id', ss.course_id).maybeSingle(),
        recipientsForSession(ss)
      ]);
      let sent = 0;
      let failed = 0;
      for (const t of targets) {
        const kind = 'cancel_' + new Date(ss.starts_at).toISOString();
        const { data: created, error: je } = await db()
          .from('awt_notification_jobs')
          .insert({
            organization_id: ss.organization_id,
            student_id: t.student_id,
            session_id: ss.id,
            kind,
            scheduled_at: new Date().toISOString(),
            status: 'pending'
          })
          .select('id')
          .single();
        if (je) {
          if (je.code === '23505') continue;
          throw je;
        }
        try {
          const requestId = await push(t.line_user_id, classCard(ss, 'cancel', studentUrl, course?.name || ''));
          await db()
            .from('awt_notification_jobs')
            .update({ status: 'sent', attempts: 1, provider_message_id: requestId })
            .eq('id', created.id);
          sent++;
        } catch {
          await db()
            .from('awt_notification_jobs')
            .update({ status: 'failed', attempts: 1 })
            .eq('id', created.id);
          failed++;
        }
      }
      return send(res, 200, { ok: true, sent, failed, linkedStudents: targets.length });
    }

    // 7. Low Hours Card on demand
    if (action === 'low-hours-notify') {
      if (!goodId(body.enrollmentId)) return send(res, 400, { error: 'Invalid enrollment ID' });
      const { data: en, error: enErr } = await db()
        .from('awt_enrollments')
        .select('id,student_id,course_id,purchased_hours')
        .eq('id', body.enrollmentId)
        .eq('organization_id', admin.organization_id)
        .single();
      if (enErr) throw enErr;
      const link = await getLinkedAccount(admin.organization_id, en.student_id);
      if (!link) return send(res, 404, { error: 'นักเรียนยังไม่ได้ผูก LINE หรือปิดรับแจ้งเตือน' });
      const [{ data: course }, { data: tx }] = await Promise.all([
        db().from('awt_courses').select('name').eq('id', en.course_id).maybeSingle(),
        db().from('awt_hour_transactions').select('delta_hours').eq('enrollment_id', en.id).eq('organization_id', admin.organization_id)
      ]);
      const remain = Math.max(
        0,
        Math.round((Number(en.purchased_hours || 0) + (tx || []).reduce((s, t) => s + Number(t.delta_hours || 0), 0)) * 100) / 100
      );
      const receipt = await push(
        link.line_user_id,
        lowHoursCard(course?.name || 'คอร์สเรียน', remain, Number(en.purchased_hours || 0), studentUrl)
      );
      await recordManualJob(admin.organization_id, en.student_id, `low_hours_${Date.now()}`, 'sent', receipt, {
        enrollmentId: en.id
      });
      return send(res, 200, { ok: true, sent: 1, remaining: remain });
    }

    // 8. Invoice / Payment Receipt Card (enrolled students only)
    if (action === 'invoice-notify') {
      if (!goodId(body.invoiceId)) return send(res, 400, { error: 'Invalid invoice ID' });
      const { data: inv, error: invErr } = await db()
        .from('awt_invoices')
        .select('id,student_id,amount,due_date,status')
        .eq('id', body.invoiceId)
        .eq('organization_id', admin.organization_id)
        .single();
      if (invErr) throw invErr;
      if (!(await isEnrolledStudent(admin.organization_id, inv.student_id))) {
        return send(res, 403, { error: 'ไม่สามารถส่งการ์ดแจ้งค่าเรียนทาง LINE ได้ เพราะนักเรียนยังไม่ได้ลงทะเบียนคอร์สเรียน' });
      }
      const link = await getLinkedAccount(admin.organization_id, inv.student_id);
      if (!link) {
        return send(res, 200, {
          ok: true,
          notification: 'not_linked',
          message: 'นักเรียนยังไม่ได้ผูก LINE หรือปิดรับแจ้งเตือน'
        });
      }
      const { data: student } = await db()
        .from('awt_students')
        .select('full_name')
        .eq('id', inv.student_id)
        .maybeSingle();
      const receipt = await push(link.line_user_id, invoiceCard(inv, student?.full_name || '', studentUrl));
      await recordManualJob(admin.organization_id, inv.student_id, `invoice_${inv.status}_${Date.now()}`, 'sent', receipt);
      return send(res, 200, { ok: true, notification: 'accepted', sent: 1, message: 'ส่งการ์ดแจ้งค่าเรียนไป LINE แล้ว' });
    }

    // 9. Leave Status Card (approve/reject notification)
    if (action === 'leave-status-notify') {
      if (!goodId(body.leaveId)) return send(res, 400, { error: 'Invalid leave request ID' });
      const { data: leave, error: lErr } = await db()
        .from('awt_leave_requests')
        .select('id,student_id,session_id,reason,status')
        .eq('id', body.leaveId)
        .eq('organization_id', admin.organization_id)
        .single();
      if (lErr) throw lErr;
      const link = await getLinkedAccount(admin.organization_id, leave.student_id);
      if (!link) {
        return send(res, 200, {
          ok: true,
          notification: 'not_linked',
          message: 'บันทึกแล้ว แต่นักเรียนยังไม่ได้ผูก LINE'
        });
      }
      const [{ data: student }, { data: ss }] = await Promise.all([
        db().from('awt_students').select('full_name').eq('id', leave.student_id).maybeSingle(),
        db().from('awt_class_sessions').select('topic,starts_at').eq('id', leave.session_id).maybeSingle()
      ]);
      const receipt = await push(link.line_user_id, leaveStatusCard(leave, ss, student?.full_name || '', studentUrl));
      await recordManualJob(admin.organization_id, leave.student_id, `leave_${leave.status}_${Date.now()}`, 'sent', receipt, {
        sessionId: leave.session_id
      });
      return send(res, 200, { ok: true, notification: 'accepted', sent: 1, message: 'ส่งการ์ดแจ้งผลการลาไป LINE แล้ว' });
    }

    // 10. Course Request Status Card (renew/end approval/rejection)
    if (action === 'course-request-notify') {
      if (!goodId(body.requestId)) return send(res, 400, { error: 'Invalid request ID' });
      const { data: reqRow, error: rErr } = await db()
        .from('awt_course_requests')
        .select('id,student_id,enrollment_id,request_type,status')
        .eq('id', body.requestId)
        .eq('organization_id', admin.organization_id)
        .single();
      if (rErr) throw rErr;
      const link = await getLinkedAccount(admin.organization_id, reqRow.student_id);
      if (!link) {
        return send(res, 200, {
          ok: true,
          notification: 'not_linked',
          message: 'บันทึกแล้ว แต่นักเรียนยังไม่ได้ผูก LINE'
        });
      }
      const [{ data: student }, { data: en }] = await Promise.all([
        db().from('awt_students').select('full_name').eq('id', reqRow.student_id).maybeSingle(),
        db().from('awt_enrollments').select('course_id').eq('id', reqRow.enrollment_id).maybeSingle()
      ]);
      const { data: course } = en?.course_id
        ? await db().from('awt_courses').select('name').eq('id', en.course_id).maybeSingle()
        : { data: null };
      const receipt = await push(
        link.line_user_id,
        courseRequestCard(reqRow, course?.name || '', student?.full_name || '', studentUrl)
      );
      await recordManualJob(admin.organization_id, reqRow.student_id, `course_req_${reqRow.status}_${Date.now()}`, 'sent', receipt, {
        enrollmentId: reqRow.enrollment_id
      });
      return send(res, 200, { ok: true, notification: 'accepted', sent: 1, message: 'ส่งการ์ดแจ้งสถานะคำขอคอร์สแล้ว' });
    }

    // 11. Broadcast Custom Flex Card (single student, course, or all linked students)
    if (action === 'broadcast-card') {
      const title = textSafe(body.title, 120);
      const messageBody = String(body.body || '').trim().slice(0, 750);
      if (title.length < 2 || messageBody.length < 2) {
        return send(res, 400, { error: 'กรุณากรอกหัวข้อและข้อความของการ์ด' });
      }
      const themeName = VALID_THEMES.has(body.themeName) ? body.themeName : 'purine';
      const category = textSafe(body.category || 'ANNOUNCEMENT', 28);
      const subtitle = textSafe(body.subtitle || '', 160);
      const highlight = textSafe(body.highlight || '', 240);
      const actionLabel = textSafe(body.actionLabel || 'เปิดสมุดการเรียน', 36);
      const scope = String(body.scope || 'all');

      let targets = [];
      if (scope === 'student') {
        if (!goodId(body.studentId)) return send(res, 400, { error: 'กรุณาเลือกนักเรียนปลายทาง' });
        if (!(await isEnrolledStudent(admin.organization_id, body.studentId))) {
          return send(res, 403, { error: 'นักเรียนคนนี้ยังไม่ได้ลงทะเบียนคอร์สเรียน จึงไม่สามารถส่งการ์ด LINE ได้' });
        }
        const acc = await getLinkedAccount(admin.organization_id, body.studentId);
        if (acc) targets = [acc];
      } else if (scope === 'course') {
        if (!goodId(body.courseId)) return send(res, 400, { error: 'กรุณาเลือกคอร์สเรียนปลายทาง' });
        const { data: ens, error: eErr } = await db()
          .from('awt_enrollments')
          .select('student_id')
          .eq('organization_id', admin.organization_id)
          .eq('course_id', body.courseId)
          .limit(500);
        if (eErr) throw eErr;
        const ids = [...new Set((ens || []).map((x) => x.student_id))];
        if (ids.length) {
          const { data: accs, error: aErr } = await db()
            .from('awt_line_accounts')
            .select('line_user_id,student_id')
            .eq('organization_id', admin.organization_id)
            .in('student_id', ids)
            .eq('notifications_enabled', true);
          if (aErr) throw aErr;
          targets = accs || [];
        }
      } else {
        // Only broadcast to linked accounts whose student has enrolled in at least one course.
        const [accsRes, enrolledIds] = await Promise.all([
          db()
            .from('awt_line_accounts')
            .select('line_user_id,student_id')
            .eq('organization_id', admin.organization_id)
            .eq('notifications_enabled', true)
            .limit(300),
          enrolledStudentSet(admin.organization_id)
        ]);
        if (accsRes.error) throw accsRes.error;
        targets = (accsRes.data || []).filter((a) => enrolledIds.has(a.student_id));
      }

      if (!targets.length) {
        return send(res, 404, { error: 'ไม่พบนักเรียนที่ผูก LINE และเปิดรับแจ้งเตือนในกลุ่มเป้าหมายนี้' });
      }

      const flexMsg = announcementCard(
        {
          title,
          body: messageBody,
          category,
          subtitle,
          highlight,
          themeName,
          actionLabel,
          actionUrl: body.actionUrl || studentUrl
        },
        studentUrl
      );

      let sent = 0;
      let failed = 0;
      const batchKey = `card_${Date.now()}`;
      for (let i = 0; i < targets.length; i += 5) {
        const chunk = targets.slice(i, i + 5);
        await Promise.all(
          chunk.map(async (t) => {
            try {
              const receipt = await push(t.line_user_id, flexMsg);
              await recordManualJob(admin.organization_id, t.student_id, batchKey, 'sent', receipt);
              sent++;
            } catch {
              await recordManualJob(admin.organization_id, t.student_id, batchKey, 'failed', null);
              failed++;
            }
          })
        );
      }

      return send(res, 200, { ok: true, sent, failed, total: targets.length });
    }

    // 12. Monthly Parent Progress Report Card (enrolled-only)
    if (action === 'parent-report-notify') {
      if (!goodId(body.studentId)) return send(res, 400, { error: 'กรุณาเลือกนักเรียน' });
      if (!(await isEnrolledStudent(admin.organization_id, body.studentId))) {
        return send(res, 403, { error: 'นักเรียนคนนี้ยังไม่ได้ลงทะเบียนคอร์สเรียน จึงไม่สามารถส่งรายงานทาง LINE ได้' });
      }
      const acc = await getLinkedAccount(admin.organization_id, body.studentId);
      if (!acc) return send(res, 404, { error: 'นักเรียนยังไม่ได้ผูกบัญชี LINE หรือปิดแจ้งเตือนอยู่' });
      const { data: st } = await db()
        .from('awt_students')
        .select('full_name')
        .eq('id', body.studentId)
        .eq('organization_id', admin.organization_id)
        .maybeSingle();
      const flexMsg = parentReportCard({
        studentName: st?.full_name || 'นักเรียน',
        monthLabel: textSafe(body.monthLabel || 'ประจำเดือน', 40),
        attendRate: Number(body.attendRate ?? 100),
        usedHours: Number(body.usedHours || 0),
        remainHours: Number(body.remainHours || 0),
        comment: textSafe(body.comment || '', 300),
        studentUrl
      });
      const receipt = await push(acc.line_user_id, flexMsg);
      await recordManualJob(admin.organization_id, body.studentId, `parent_report_${Date.now()}`, 'sent', receipt);
      return send(res, 200, { ok: true, sent: 1 });
    }

    return send(res, 400, { error: 'Unknown action' });
  } catch (e) {
    return send(res, e.statusCode || 500, { error: e.statusCode ? e.message : 'เกิดข้อผิดพลาดในการส่ง LINE' });
  }
};
