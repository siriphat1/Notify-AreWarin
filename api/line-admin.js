'use strict';
const { db, send, goodId, textSafe, manager, push, attendanceSummary, isEnrolledStudent, enrolledStudentSet } = require('../lib/awt-server');
const {
  linkCard,
  attendanceCard,
  testCard,
  classCard,
  lowHoursCard,
  invoiceCard,
  paymentConfirmationCard,
  officialReceiptCard,
  leaveStatusCard,
  courseRequestCard,
  announcementCard,
  parentReportCard,
  registrationApprovedCard,
  registrationRejectedCard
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
          attempts: (job.attempts || 0) + 1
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
          .update({ status: 'sent', provider_message_id: receipt })
          .eq('id', job.id);
        if (saved.error) throw saved.error;
        return send(res, 200, { ok: true, notification: 'accepted', message: 'ส่งการ์ดสรุปการเรียนไป LINE เรียบร้อยแล้ว' });
      } catch (err) {
        await db()
          .from('awt_notification_jobs')
          .update({ status: 'failed' })
          .eq('id', job.id);
        return send(res, 502, {
          error: 'บันทึกเวลาแล้ว แต่ LINE ส่งข้อความไม่สำเร็จ: ' + (err?.message || 'กรุณาตรวจ Token และการเพิ่มเพื่อน OA')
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
      const [enrolled, link, stuRes] = await Promise.all([
        isEnrolledStudent(admin.organization_id, inv.student_id),
        getLinkedAccount(admin.organization_id, inv.student_id),
        db().from('awt_students').select('full_name').eq('id', inv.student_id).maybeSingle()
      ]);
      if (!enrolled) {
        return send(res, 403, { error: 'ไม่สามารถส่งการ์ดแจ้งค่าเรียนทาง LINE ได้ เพราะนักเรียนยังไม่ได้ลงทะเบียนคอร์สเรียน' });
      }
      if (!link) {
        return send(res, 200, {
          ok: true,
          notification: 'not_linked',
          message: 'นักเรียนยังไม่ได้ผูก LINE หรือปิดรับแจ้งเตือน'
        });
      }
      const student = stuRes.data;
      const mode = body.mode === 'confirm' ? 'confirm' : (inv.status === 'paid' ? 'receipt' : 'invoice');
      const cardMsg =
        inv.status === 'paid'
          ? mode === 'confirm'
            ? paymentConfirmationCard(inv, student?.full_name || '', studentUrl)
            : officialReceiptCard(inv, student?.full_name || '', studentUrl)
          : invoiceCard(inv, student?.full_name || '', studentUrl);
      const receipt = await push(link.line_user_id, cardMsg);
      await recordManualJob(admin.organization_id, inv.student_id, `invoice_${inv.status}_${Date.now()}`, 'sent', receipt);
      return send(res, 200, {
        ok: true,
        notification: 'accepted',
        sent: 1,
        message: inv.status === 'paid'
          ? (mode === 'confirm' ? 'ส่งการ์ดยืนยันชำระพร้อมปุ่มเปิดใบเสร็จไป LINE แล้ว' : 'ส่งการ์ดใบเสร็จรับเงินไป LINE แล้ว')
          : 'ส่งการ์ดแจ้งยอดพร้อม PromptPay QR ไป LINE แล้ว'
      });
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

    // 13. List student self-registrations for Manager Approval
    if (action === 'list-registrations') {
      const { data: regs, error: regErr } = await db()
        .from('awt_student_registrations')
        .select('*')
        .eq('organization_id', admin.organization_id)
        .order('created_at', { ascending: false })
        .limit(300);
      if (regErr) throw regErr;
      return send(res, 200, { ok: true, registrations: regs || [] });
    }

    // 14. Approve student registration -> create student + link LINE/email + optional course & first class + push LINE approval card
    if (action === 'approve-registration') {
      if (!goodId(body.registrationId)) return send(res, 400, { error: 'ไม่พบรหัสคำขอลงทะเบียน' });
      const { data: reg, error: rErr } = await db()
        .from('awt_student_registrations')
        .select('*')
        .eq('id', body.registrationId)
        .eq('organization_id', admin.organization_id)
        .single();
      if (rErr || !reg) return send(res, 404, { error: 'ไม่พบคำขอลงทะเบียนนี้' });
      if (reg.status === 'approved' && reg.student_id) {
        return send(res, 400, { error: 'คำขอนี้ถูกอนุมัติไปแล้ว' });
      }

      const fullName = `${textSafe(body.firstName || reg.first_name, 80)} ${textSafe(body.lastName || reg.last_name, 80)}`.trim();
      const firstName = textSafe(body.firstName || reg.first_name, 80);
      const lastName = textSafe(body.lastName || reg.last_name, 80);
      const nickname = textSafe(body.nickname || reg.nickname, 40);
      const gradeLevel = textSafe(body.gradeLevel || reg.grade_level, 40);
      const school = textSafe(body.school || reg.school, 120);

      // Generate unique student code if teacher didn't customize one
      let studentCode = textSafe(body.studentCode, 30).toUpperCase();
      if (!studentCode) {
        const { count } = await db()
          .from('awt_students')
          .select('id', { count: 'exact', head: true })
          .eq('organization_id', admin.organization_id);
        const seq = String((count || 0) + 1).padStart(3, '0');
        const yr = String((new Date().getFullYear() + 543) % 100);
        studentCode = `AWT-${yr}${seq}`;
      }

      const { data: createdStudent, error: stErr } = await db()
        .from('awt_students')
        .insert({
          organization_id: admin.organization_id,
          student_code: studentCode,
          full_name: fullName,
          first_name: firstName,
          last_name: lastName,
          nickname,
          grade_level: gradeLevel,
          school,
          photo_url: reg.photo_url || null,
          photo_drive_id: reg.photo_drive_id || null
        })
        .select('*')
        .single();
      if (stErr) throw stErr;

      // Link LINE or Email account automatically
      if (reg.line_user_id) {
        await db()
          .from('awt_line_accounts')
          .upsert(
            {
              organization_id: admin.organization_id,
              student_id: createdStudent.id,
              line_user_id: reg.line_user_id,
              notifications_enabled: true,
              linked_at: new Date().toISOString()
            },
            { onConflict: 'organization_id,student_id' }
          );
      }
      if (reg.auth_user_id) {
        await db()
          .from('awt_student_accounts')
          .upsert(
            {
              auth_user_id: reg.auth_user_id,
              organization_id: admin.organization_id,
              student_id: createdStudent.id
            },
            { onConflict: 'auth_user_id' }
          );
      }

      // Optional: Enroll in selected or newly created course
      let courseId = goodId(body.courseId) ? body.courseId : null;
      let courseName = '';
      const purchasedHours = Number(body.purchasedHours || 0);
      const newCourseName = textSafe(body.newCourseName, 120);

      if (!courseId && newCourseName) {
        const defHours = purchasedHours > 0 ? purchasedHours : 20;
        const { data: newCourse, error: ncErr } = await db()
          .from('awt_courses')
          .insert({
            organization_id: admin.organization_id,
            name: newCourseName,
            default_hours: defHours,
            price: Math.max(0, Number(body.coursePrice || 0))
          })
          .select('id,name')
          .single();
        if (ncErr) throw ncErr;
        courseId = newCourse.id;
        courseName = newCourse.name;
      } else if (courseId) {
        const { data: existingCourse } = await db()
          .from('awt_courses')
          .select('id,name,default_hours')
          .eq('id', courseId)
          .eq('organization_id', admin.organization_id)
          .maybeSingle();
        courseName = existingCourse?.name || '';
      }

      let enrollmentRow = null;
      if (courseId) {
        const hrs = purchasedHours > 0 ? purchasedHours : 20;
        const { data: enRow, error: enErr } = await db()
          .from('awt_enrollments')
          .insert({
            organization_id: admin.organization_id,
            student_id: createdStudent.id,
            course_id: courseId,
            purchased_hours: hrs
          })
          .select('*')
          .single();
        if (enErr) throw enErr;
        enrollmentRow = enRow;
      }

      // Optional: Schedule first class session & lock this student into it
      let sessionRow = null;
      if (courseId && body.firstSessionStart && body.firstSessionEnd) {
        const startsAt = new Date(body.firstSessionStart);
        const endsAt = new Date(body.firstSessionEnd);
        if (!Number.isNaN(startsAt.getTime()) && !Number.isNaN(endsAt.getTime()) && endsAt > startsAt) {
          const topic = textSafe(body.firstSessionTopic || `คาบแรก · ${courseName || 'ชีววิทยา'}`, 160);
          const sessionType = ['individual', 'group', 'mixed'].includes(body.sessionType) ? body.sessionType : 'individual';
          const meetingUrl = /^https:\/\//i.test(String(body.meetingUrl || '').trim()) ? String(body.meetingUrl).trim() : null;
          const { data: ssRow, error: ssErr } = await db()
            .from('awt_class_sessions')
            .insert({
              organization_id: admin.organization_id,
              course_id: courseId,
              topic,
              starts_at: startsAt.toISOString(),
              ends_at: endsAt.toISOString(),
              meeting_url: meetingUrl,
              session_type: sessionType,
              participants_locked: Boolean(enrollmentRow)
            })
            .select('*')
            .single();
          if (ssErr) throw ssErr;
          sessionRow = ssRow;
          if (enrollmentRow && ssRow) {
            await db()
              .from('awt_session_participants')
              .insert({
                organization_id: admin.organization_id,
                session_id: ssRow.id,
                enrollment_id: enrollmentRow.id
              });
          }
        }
      }

      // Mark registration as approved
      await db()
        .from('awt_student_registrations')
        .update({
          status: 'approved',
          student_id: createdStudent.id,
          reviewed_by: admin.userId,
          reviewed_at: new Date().toISOString(),
          reject_reason: null
        })
        .eq('id', reg.id);

      // Push LINE Flex approval notification to student
      let lineNotified = false;
      let lineError = '';
      if (body.notifyLine !== false && reg.line_user_id) {
        try {
          const cardMsg = registrationApprovedCard({
            student: createdStudent,
            courseName,
            purchasedHours: enrollmentRow?.purchased_hours || purchasedHours || null,
            firstSession: sessionRow,
            welcomeNote: textSafe(body.welcomeNote || '', 300),
            studentUrl
          });
          const receipt = await push(reg.line_user_id, cardMsg);
          await recordManualJob(admin.organization_id, createdStudent.id, `reg_approved_${reg.id}`, 'sent', receipt);
          lineNotified = true;
        } catch (pushErr) {
          lineError = pushErr?.message || 'ส่งการ์ด LINE ไม่สำเร็จ (นักเรียนอาจยังไม่ได้เพิ่มเพื่อน LINE OA)';
        }
      }

      return send(res, 200, {
        ok: true,
        student: createdStudent,
        enrollment: enrollmentRow,
        session: sessionRow,
        lineNotified,
        lineError
      });
    }

    // 15. Reject student registration
    if (action === 'reject-registration') {
      if (!goodId(body.registrationId)) return send(res, 400, { error: 'ไม่พบรหัสคำขอลงทะเบียน' });
      const reason = textSafe(body.reason || 'กรุณาตรวจสอบข้อมูลแล้วส่งคำขอใหม่อีกครั้ง', 300);
      const { data: reg, error: rErr } = await db()
        .from('awt_student_registrations')
        .update({
          status: 'rejected',
          reject_reason: reason,
          reviewed_by: admin.userId,
          reviewed_at: new Date().toISOString()
        })
        .eq('id', body.registrationId)
        .eq('organization_id', admin.organization_id)
        .select('*')
        .single();
      if (rErr || !reg) return send(res, 404, { error: 'ไม่พบคำขอลงทะเบียนนี้' });
      let lineNotified = false;
      if (body.notifyLine !== false && reg.line_user_id) {
        try {
          await push(reg.line_user_id, registrationRejectedCard({ nickname: reg.nickname, reason, studentUrl }));
          lineNotified = true;
        } catch (_) {}
      }
      return send(res, 200, { ok: true, registration: reg, lineNotified });
    }

    // 16. Test Attendance Flex Card (does NOT deduct hours or write attendance)
    if (action === 'test-attendance-card') {
      if (!goodId(body.studentId)) return send(res, 400, { error: 'กรุณาเลือกนักเรียนที่ผูก LINE แล้ว' });
      const acc = await getLinkedAccount(admin.organization_id, body.studentId);
      if (!acc) return send(res, 404, { error: 'นักเรียนยังไม่ได้ผูกบัญชี LINE หรือปิดรับแจ้งเตือนอยู่' });
      const { data: st } = await db()
        .from('awt_students')
        .select('full_name,nickname')
        .eq('id', body.studentId)
        .eq('organization_id', admin.organization_id)
        .maybeSingle();
      const now = new Date();
      const twoHoursLater = new Date(now.getTime() + 2 * 3600 * 1000);
      const fakeSummary = {
        student: { full_name: st?.full_name || 'นักเรียนทดสอบ' },
        course: { name: textSafe(body.courseName || 'คอร์สทดสอบ (ไม่หักชั่วโมงจริง)', 80) },
        session: { topic: '🧪 ทดสอบการ์ดสรุปเวลาเรียน', session_type: 'individual', group_label: 'โหมดทดสอบ' },
        enrollment: { purchased_hours: 20 },
        remaining: 18,
        attendance: {
          status: 'present',
          hours: 2,
          lesson_date: now.toISOString().slice(0, 10),
          check_in_at: now.toISOString(),
          check_out_at: twoHoursLater.toISOString()
        }
      };
      const receipt = await push(acc.line_user_id, attendanceCard(fakeSummary, studentUrl));
      await recordManualJob(admin.organization_id, body.studentId, `test_att_${Date.now()}`, 'sent', receipt);
      return send(res, 200, { ok: true, sent: 1 });
    }

    // 17. Safe Owner/Admin Delete (Student cascade OR per-section record delete)
    if (action === 'delete-record') {
      const entity = String(body.entity || '').trim();
      const targetId = String(body.id || '').trim();
      if (!goodId(targetId)) return send(res, 400, { error: 'รหัสรายการไม่ถูกต้อง' });
      const org = admin.organization_id;

      const delEq = async (table, col, val) => {
        const { error } = await db().from(table).delete().eq('organization_id', org).eq(col, val);
        if (error && !/does not exist|42P01/i.test(error.message || '')) throw error;
      };
      const delIn = async (table, col, vals) => {
        if (!vals || !vals.length) return;
        const { error } = await db().from(table).delete().eq('organization_id', org).in(col, vals);
        if (error && !/does not exist|42P01/i.test(error.message || '')) throw error;
      };

      if (entity === 'unlink-line') {
        await delEq('awt_line_accounts', 'student_id', targetId);
        return send(res, 200, { ok: true, deleted: 'unlink-line' });
      }

      if (entity === 'registration') {
        await delEq('awt_student_registrations', 'id', targetId);
        return send(res, 200, { ok: true, deleted: 'registration' });
      }

      if (entity === 'announcement') {
        await delEq('awt_announcements', 'id', targetId);
        return send(res, 200, { ok: true, deleted: 'announcement' });
      }

      if (entity === 'invoice') {
        await delEq('awt_invoices', 'id', targetId);
        return send(res, 200, { ok: true, deleted: 'invoice' });
      }

      if (entity === 'leave') {
        await delEq('awt_leave_requests', 'id', targetId);
        return send(res, 200, { ok: true, deleted: 'leave' });
      }

      if (entity === 'renewal') {
        await delEq('awt_course_requests', 'id', targetId);
        return send(res, 200, { ok: true, deleted: 'renewal' });
      }

      if (entity === 'group') {
        await delEq('awt_group_members', 'group_id', targetId);
        await db().from('awt_class_sessions').update({ group_id: null }).eq('organization_id', org).eq('group_id', targetId);
        await delEq('awt_class_groups', 'id', targetId);
        return send(res, 200, { ok: true, deleted: 'group' });
      }

      if (entity === 'attendance') {
        // Restore deducted hours automatically by deleting hour_transactions referencing this attendance
        await delEq('awt_hour_transactions', 'attendance_id', targetId);
        await delEq('awt_attendance', 'id', targetId);
        return send(res, 200, { ok: true, deleted: 'attendance', hoursRestored: true });
      }

      if (entity === 'session') {
        const { data: atts } = await db().from('awt_attendance').select('id').eq('organization_id', org).eq('session_id', targetId);
        const attIds = (atts || []).map((x) => x.id);
        await delIn('awt_hour_transactions', 'attendance_id', attIds);
        await delEq('awt_attendance', 'session_id', targetId);
        await delEq('awt_session_participants', 'session_id', targetId);
        await delEq('awt_leave_requests', 'session_id', targetId);
        await delEq('awt_notification_jobs', 'session_id', targetId);
        await delEq('awt_class_sessions', 'id', targetId);
        return send(res, 200, { ok: true, deleted: 'session' });
      }

      if (entity === 'enrollment') {
        await delEq('awt_session_participants', 'enrollment_id', targetId);
        await delEq('awt_group_members', 'enrollment_id', targetId);
        await delEq('awt_hour_transactions', 'enrollment_id', targetId);
        await delEq('awt_attendance', 'enrollment_id', targetId);
        await delEq('awt_course_requests', 'enrollment_id', targetId);
        await delEq('awt_notification_jobs', 'enrollment_id', targetId);
        await delEq('awt_enrollments', 'id', targetId);
        return send(res, 200, { ok: true, deleted: 'enrollment' });
      }

      if (entity === 'course') {
        const { data: ens } = await db().from('awt_enrollments').select('id').eq('organization_id', org).eq('course_id', targetId);
        const enIds = (ens || []).map((x) => x.id);
        const { data: sess } = await db().from('awt_class_sessions').select('id').eq('organization_id', org).eq('course_id', targetId);
        const sessIds = (sess || []).map((x) => x.id);
        const { data: grps } = await db().from('awt_class_groups').select('id').eq('organization_id', org).eq('course_id', targetId);
        const grpIds = (grps || []).map((x) => x.id);
        await delIn('awt_session_participants', 'session_id', sessIds);
        await delIn('awt_session_participants', 'enrollment_id', enIds);
        await delIn('awt_group_members', 'group_id', grpIds);
        await delIn('awt_group_members', 'enrollment_id', enIds);
        await delIn('awt_hour_transactions', 'enrollment_id', enIds);
        await delIn('awt_attendance', 'enrollment_id', enIds);
        await delIn('awt_attendance', 'session_id', sessIds);
        await delIn('awt_leave_requests', 'session_id', sessIds);
        await delIn('awt_course_requests', 'enrollment_id', enIds);
        await delIn('awt_notification_jobs', 'session_id', sessIds);
        await delIn('awt_notification_jobs', 'enrollment_id', enIds);
        await delIn('awt_class_sessions', 'id', sessIds);
        await delIn('awt_class_groups', 'id', grpIds);
        await delIn('awt_enrollments', 'id', enIds);
        await delEq('awt_courses', 'id', targetId);
        return send(res, 200, { ok: true, deleted: 'course' });
      }

      if (entity === 'student') {
        const { data: ens } = await db().from('awt_enrollments').select('id').eq('organization_id', org).eq('student_id', targetId);
        const enIds = (ens || []).map((x) => x.id);
        await delIn('awt_session_participants', 'enrollment_id', enIds);
        await delIn('awt_group_members', 'enrollment_id', enIds);
        await delIn('awt_hour_transactions', 'enrollment_id', enIds);
        await delIn('awt_attendance', 'enrollment_id', enIds);
        await delEq('awt_leave_requests', 'student_id', targetId);
        await delEq('awt_course_requests', 'student_id', targetId);
        await delEq('awt_invoices', 'student_id', targetId);
        await delEq('awt_notification_jobs', 'student_id', targetId);
        await delEq('awt_activation_codes', 'student_id', targetId);
        await delEq('awt_line_accounts', 'student_id', targetId);
        await delEq('awt_student_accounts', 'student_id', targetId);
        await delEq('awt_student_registrations', 'student_id', targetId);
        await delIn('awt_enrollments', 'id', enIds);
        await delEq('awt_students', 'id', targetId);
        return send(res, 200, { ok: true, deleted: 'student' });
      }

      return send(res, 400, { error: 'ไม่รองรับการลบประเภทนี้' });
    }

    if (action === 'settle-hourly') {
      const enrollmentId = String(body.enrollmentId || '').trim();
      if (!goodId(enrollmentId)) return send(res, 400, { error: 'รหัสรายการลงทะเบียนไม่ถูกต้อง' });
      const { data: en, error: enErr } = await db()
        .from('awt_enrollments')
        .select('id,student_id,course_id,purchased_hours')
        .eq('id', enrollmentId)
        .eq('organization_id', admin.organization_id)
        .single();
      if (enErr || !en) return send(res, 404, { error: 'ไม่พบรายการลงทะเบียน' });

      const [{ data: course }, { data: studentRow }, { data: tx }] = await Promise.all([
        db().from('awt_courses').select('id,name,price,default_hours').eq('id', en.course_id).maybeSingle(),
        db().from('awt_students').select('full_name').eq('id', en.student_id).maybeSingle(),
        db().from('awt_hour_transactions').select('delta_hours').eq('enrollment_id', en.id).eq('organization_id', admin.organization_id)
      ]);

      const purchased = Number(en.purchased_hours || 0);
      const txSum = (tx || []).reduce((s, t) => s + Number(t.delta_hours || 0), 0);
      const currentRemain = Math.round((purchased + txSum) * 100) / 100;
      const unpaidHours = Math.max(0, Math.round((purchased - currentRemain) * 100) / 100);
      if (unpaidHours <= 0) {
        return send(res, 400, { error: 'รายการนี้ไม่มียอดชั่วโมงทบค้างชำระแล้ว' });
      }

      const reqHours = Number(body.settleHours || unpaidHours);
      const settleHours = Math.min(unpaidHours, Math.max(0.01, Math.round(reqHours * 100) / 100));
      const rate = purchased >= 10000 ? Math.round((purchased - 10000) * 100) / 100 : Number(course?.price || 0);
      const amount = Number.isFinite(Number(body.amount)) && Number(body.amount) >= 0
        ? Math.round(Number(body.amount) * 100) / 100
        : Math.round(settleHours * rate * 100) / 100;
      const note = String(body.note || '').trim().slice(0, 140);

      const { error: txErr } = await db().from('awt_hour_transactions').insert({
        organization_id: admin.organization_id,
        enrollment_id: en.id,
        delta_hours: settleHours,
        reason: `hourly_settlement: ชำระรายชั่วโมง ${settleHours} ชม. (฿${amount})${note ? ' · ' + note : ''}`,
        created_by: admin.user_id || null
      });
      if (txErr) throw txErr;

      let settledInvoice = null;
      const invoiceId = String(body.invoiceId || '').trim();
      const todayBkk = new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Bangkok' }).format(new Date());
      if (goodId(invoiceId)) {
        const { data: invUp } = await db()
          .from('awt_invoices')
          .update({ status: 'paid' })
          .eq('id', invoiceId)
          .eq('organization_id', admin.organization_id)
          .select('id,student_id,amount,due_date,status')
          .maybeSingle();
        settledInvoice = invUp || null;
      } else if (amount > 0) {
        const { data: invNew } = await db()
          .from('awt_invoices')
          .insert({
            organization_id: admin.organization_id,
            student_id: en.student_id,
            amount,
            due_date: todayBkk,
            status: 'paid'
          })
          .select('id,student_id,amount,due_date,status')
          .maybeSingle();
        settledInvoice = invNew || null;
      }

      let lineNotified = false;
      if (body.notifyLine !== false && settledInvoice) {
        const link = await getLinkedAccount(admin.organization_id, en.student_id);
        if (link) {
          try {
            const receipt = await push(
              link.line_user_id,
              paymentConfirmationCard(settledInvoice, studentRow?.full_name || '', studentUrl, {
                courseName: course?.name || '',
                settledHours: settleHours,
                note
              })
            );
            await recordManualJob(admin.organization_id, en.student_id, `invoice_paid_${Date.now()}`, 'sent', receipt, {
              enrollmentId: en.id,
              invoiceId: settledInvoice.id
            });
            lineNotified = true;
          } catch (_) {}
        }
      }

      const remainingUnpaid = Math.max(0, Math.round((unpaidHours - settleHours) * 100) / 100);
      return send(res, 200, {
        ok: true,
        settledHours,
        remainingUnpaid,
        amount,
        invoiceId: settledInvoice?.id || null,
        lineNotified
      });
    }

    return send(res, 400, { error: 'Unknown action' });
  } catch (e) {
    return send(res, e.statusCode || 500, { error: e.statusCode ? e.message : 'เกิดข้อผิดพลาดในการส่ง LINE' });
  }
};
