/**
 * ============================================================================
 * AreWarin Tutor Super-App — Google Apps Script Backend (Code.gs)
 * Zero-Cost Google Sheets Database for:
 *   1) AttendanceLog (บันทึกเวลาเรียน เช็กชื่อ เข้า-ออก และชั่วโมงคงเหลือของนักเรียน)
 *   2) ExamBank (คลังข้อสอบ: MCQ / ถูก-ผิด / มีภาพคั่น / แยกเรื่อง / พ.ศ. / ประเภทสนาม)
 *   3) ExamAttempts (ประวัติการสอบ & คะแนน & เวลาทำข้อสอบของนักเรียน)
 *   4) DailyBioArchive (คลังชีววิทยารายวันเพิ่มเติมโดยครู)
 *
 * วิธีติดตั้ง (1 นาที):
 *   1. เปิด Google Sheet ใหม่ -> เมนู Extensions (ส่วนขยาย) -> Apps Script
 *   2. ลบโค้ดเดิมในไฟล์ Code.gs แล้ววางโค้ดนี้ทั้งหมด -> กด Save (Ctrl+S)
 *   3. กด Deploy -> New deployment -> เลือกประเภท Web app
 *      - Execute as: Me
 *      - Who has access: Anyone
 *   4. คัดลอก Web App URL (ลงท้ายด้วย /exec) ไปวางใน:
 *      - config.js -> googleSheetExamUrl
 *      - หรือ Vercel Env -> GOOGLE_SHEET_EXAM_WEBHOOK_URL
 *   5. ทดสอบเปิด URL ตามด้วย ?action=health จะได้ {"ok":true,"service":"AreWarin Super-App Sheets"}
 * ============================================================================
 */

var ATTENDANCE_LOG_HEADERS = [
  'timestamp', 'lessonDate', 'studentCode', 'studentName', 'courseName',
  'sessionTopic', 'status', 'checkIn', 'checkOut', 'hours', 'remainingHours', 'note'
];

var EXAM_BANK_HEADERS = [
  'id', 'examSet', 'examCategory', 'year', 'difficulty', 'type', 'chapter',
  'stemTop', 'imageUrl', 'imageCaption', 'stemBottom', 'choicesJson',
  'answer', 'explanation', 'shortcut', 'timeLimitMin', 'createdAt'
];

var EXAM_ATTEMPTS_HEADERS = [
  'timestamp', 'studentCode', 'studentName', 'examSet', 'score', 'total', 'pct', 'timeSpentSec'
];

var DAILY_BIO_HEADERS = [
  'id', 'topic', 'chapter', 'readTime', 'title', 'story', 'examHook', 'bioWordJson', 'quizJson', 'createdAt'
];

var STUDENT_REG_HEADERS = [
  'timestamp', 'fullName', 'nickname', 'gradeLevel', 'school', 'driveFileId', 'photoUrl', 'driveLink', 'note'
];

// โฟลเดอร์ Google Drive เก็บรูปถ่ายนักเรียนลงทะเบียนใหม่
var STUDENT_PHOTO_FOLDER_ID = '1a9pci7fRI0ysHnvbhyx7_bHyGwt_pGR6';

// รันฟังก์ชันนี้ 1 ครั้งในหน้า Google Apps Script (กด Run) เพื่อขอสิทธิ์ Google Drive (DriveApp)
function authorizeDriveOnce() {
  var folder = DriveApp.getFolderById(STUDENT_PHOTO_FOLDER_ID);
  Logger.log('Drive Authorized OK! Folder name: ' + folder.getName());
  return folder.getName();
}

function getOrCreateSheet_(name, headers) {
  var ss = SpreadsheetApp.getActiveSpreadsheet();
  var sh = ss.getSheetByName(name);
  if (!sh) {
    sh = ss.insertSheet(name);
    sh.appendRow(headers);
    sh.setFrozenRows(1);
    sh.getRange(1, 1, 1, headers.length).setFontWeight('bold').setBackground('#e8f2ff');
  }
  return sh;
}

function jsonOut_(obj) {
  return ContentService
    .createTextOutput(JSON.stringify(obj))
    .setMimeType(ContentService.MimeType.JSON);
}

function sheetToObjects_(sh) {
  var values = sh.getDataRange().getValues();
  if (!values || values.length <= 1) return [];
  var headers = values.shift();
  return values.filter(function (row) { return row[0] !== '' && row[0] !== null; }).map(function (row) {
    var obj = {};
    for (var i = 0; i < headers.length; i++) {
      obj[headers[i]] = row[i];
    }
    return obj;
  });
}

function doGet(e) {
  var action = (e && e.parameter && e.parameter.action) || 'list';

  if (action === 'health') {
    var logShH = getOrCreateSheet_('AttendanceLog', ATTENDANCE_LOG_HEADERS);
    var bankShH = getOrCreateSheet_('ExamBank', EXAM_BANK_HEADERS);
    var attShH = getOrCreateSheet_('ExamAttempts', EXAM_ATTEMPTS_HEADERS);
    return jsonOut_({
      ok: true,
      service: 'AreWarin Super-App Sheets',
      attendanceCount: Math.max(0, logShH.getLastRow() - 1),
      examCount: Math.max(0, bankShH.getLastRow() - 1),
      attemptCount: Math.max(0, attShH.getLastRow() - 1),
      timestamp: new Date().toISOString()
    });
  }

  if (action === 'attendance') {
    var logSh = getOrCreateSheet_('AttendanceLog', ATTENDANCE_LOG_HEADERS);
    return jsonOut_({ ok: true, records: sheetToObjects_(logSh) });
  }

  if (action === 'attempts') {
    var attSh = getOrCreateSheet_('ExamAttempts', EXAM_ATTEMPTS_HEADERS);
    return jsonOut_({ ok: true, attempts: sheetToObjects_(attSh) });
  }

  if (action === 'daily-bio') {
    var bioSh = getOrCreateSheet_('DailyBioArchive', DAILY_BIO_HEADERS);
    var items = sheetToObjects_(bioSh).map(function (o) {
      try { o.bioWord = JSON.parse(o.bioWordJson || '{}'); } catch (err) { o.bioWord = {}; }
      try { o.quiz = JSON.parse(o.quizJson || 'null'); } catch (err) { o.quiz = null; }
      return o;
    });
    return jsonOut_({ ok: true, items: items });
  }

  var bankSh = getOrCreateSheet_('ExamBank', EXAM_BANK_HEADERS);
  var questions = sheetToObjects_(bankSh).map(function (o) {
    try { o.choices = JSON.parse(o.choicesJson || '[]'); } catch (err) { o.choices = []; }
    o.ans = Number(o.answer || 0);
    o.answer = o.ans;
    o.exp = o.explanation || '';
    o.year = String(o.year || '2569');
    o.examCategory = o.examCategory || 'A-Level';
    o.difficulty = o.difficulty || 'medium';
    o.timeLimitMin = Number(o.timeLimitMin || 12);
    return o;
  });
  return jsonOut_({ ok: true, questions: questions });
}

function appendQuestionRow_(bankSh, q) {
  var id = q.id || ('exq_' + new Date().getTime() + '_' + Math.floor(Math.random() * 1000));
  bankSh.appendRow([
    id,
    q.examSet || ((q.examCategory || 'A-Level') + ' พ.ศ. ' + (q.year || '2569')),
    q.examCategory || 'A-Level',
    String(q.year || '2569'),
    q.difficulty || 'medium',
    q.type || 'mcq',
    q.chapter || 'ทั่วไป',
    q.stemTop || q.q || '',
    q.imageUrl || '',
    q.imageCaption || '',
    q.stemBottom || '',
    JSON.stringify(q.choices || []),
    Number(q.answer !== undefined ? q.answer : (q.ans || 0)),
    q.explanation || q.exp || '',
    q.shortcut || '',
    Number(q.timeLimitMin || 12),
    new Date().toISOString()
  ]);
  return id;
}

function appendAttendanceRow_(logSh, r) {
  var stLabel = r.status === 'present' ? 'มาเรียน' : r.status === 'excused' ? 'ลา' : r.status === 'absent' ? 'ขาด' : (r.status || 'มาเรียน');
  logSh.appendRow([
    r.timestamp || new Date().toISOString(),
    r.lessonDate || '',
    r.studentCode || '',
    r.studentName || '',
    r.courseName || '',
    r.sessionTopic || '',
    stLabel,
    r.checkIn || '',
    r.checkOut || '',
    Number(r.hours || 0),
    r.remainingHours !== undefined && r.remainingHours !== '' ? Number(r.remainingHours) : '',
    r.note || ''
  ]);
}

function doPost(e) {
  var payload = {};
  try {
    payload = JSON.parse((e && e.postData && e.postData.contents) || '{}');
  } catch (err) {
    return jsonOut_({ ok: false, error: 'Invalid JSON payload' });
  }

  var action = payload.action || 'add-question';

  if (action === 'upload-student-photo') {
    try {
      var b64 = String(payload.base64 || '').replace(/^data:[^;]+;base64,/, '');
      if (!b64) return jsonOut_({ ok: false, error: 'Missing image base64 data' });
      var mime = String(payload.mimeType || 'image/jpeg');
      var ext = mime.indexOf('png') >= 0 ? 'png' : mime.indexOf('webp') >= 0 ? 'webp' : 'jpg';
      var cleanBase = String(payload.fileName || ((payload.nickname || 'student') + '_' + (payload.fullName || 'photo')))
        .replace(/[^\u0E00-\u0E7Fa-zA-Z0-9._-]+/g, '_')
        .slice(0, 72);
      var finalName = cleanBase + '_' + new Date().getTime() + '.' + ext;
      var bytes = Utilities.base64Decode(b64);
      var blob = Utilities.newBlob(bytes, mime, finalName);
      var folderId = String(payload.folderId || STUDENT_PHOTO_FOLDER_ID);
      var folder = DriveApp.getFolderById(folderId);
      var file = folder.createFile(blob);
      try {
        file.setSharing(DriveApp.Access.ANYONE_WITH_LINK, DriveApp.Permission.VIEW);
      } catch (shareErr) {}
      var fileId = file.getId();
      var photoUrl = 'https://lh3.googleusercontent.com/d/' + fileId;
      var driveLink = 'https://drive.google.com/file/d/' + fileId + '/view';
      try {
        var regSh = getOrCreateSheet_('StudentRegistrations', STUDENT_REG_HEADERS);
        regSh.appendRow([
          new Date().toISOString(),
          payload.fullName || '',
          payload.nickname || '',
          payload.gradeLevel || '',
          payload.school || '',
          fileId,
          photoUrl,
          driveLink,
          payload.note || ''
        ]);
      } catch (sheetErr) {}
      return jsonOut_({ ok: true, fileId: fileId, photoUrl: photoUrl, driveLink: driveLink, fileName: finalName });
    } catch (driveErr) {
      return jsonOut_({ ok: false, error: 'Drive upload failed: ' + String(driveErr && driveErr.message || driveErr) });
    }
  }

  if (action === 'upload-payment-slip') {
    try {
      var sb64 = String(payload.base64 || '').replace(/^data:[^;]+;base64,/, '');
      if (!sb64) return jsonOut_({ ok: false, error: 'Missing slip base64 data' });
      var smime = String(payload.mimeType || 'image/jpeg');
      var sext = smime.indexOf('png') >= 0 ? 'png' : smime.indexOf('webp') >= 0 ? 'webp' : 'jpg';
      var cleanSlipBase = String('SLIP_' + (payload.studentCode || 'STUDENT') + '_' + (payload.amount || 0) + 'THB')
        .replace(/[^\u0E00-\u0E7Fa-zA-Z0-9._-]+/g, '_')
        .slice(0, 72);
      var slipFileName = cleanSlipBase + '_' + new Date().getTime() + '.' + sext;
      var sbytes = Utilities.base64Decode(sb64);
      var sblob = Utilities.newBlob(sbytes, smime, slipFileName);
      var parentFolder = DriveApp.getFolderById(String(payload.folderId || STUDENT_PHOTO_FOLDER_ID));
      var subName = String(payload.subfolder || 'PaymentSlips');
      var subIter = parentFolder.getFoldersByName(subName);
      var targetFolder = subIter.hasNext() ? subIter.next() : parentFolder.createFolder(subName);
      var sfile = targetFolder.createFile(sblob);
      try {
        sfile.setSharing(DriveApp.Access.ANYONE_WITH_LINK, DriveApp.Permission.VIEW);
      } catch (shareErr2) {}
      var sfileId = sfile.getId();
      var slipUrl = 'https://lh3.googleusercontent.com/d/' + sfileId;
      var sdriveLink = 'https://drive.google.com/file/d/' + sfileId + '/view';
      try {
        var slipSh = getOrCreateSheet_('PaymentSlips', [
          'Timestamp', 'StudentCode', 'StudentName', 'InvoiceId', 'AmountTHB', 'CouponCode', 'FileId', 'SlipUrl', 'DriveLink', 'Note'
        ]);
        slipSh.appendRow([
          new Date().toISOString(),
          payload.studentCode || '',
          payload.studentName || '',
          payload.invoiceId || '',
          Number(payload.amount || 0),
          payload.couponCode || '',
          sfileId,
          slipUrl,
          sdriveLink,
          payload.note || ''
        ]);
      } catch (sheetErr2) {}
      return jsonOut_({ ok: true, fileId: sfileId, slipUrl: slipUrl, driveLink: sdriveLink, fileName: slipFileName });
    } catch (slipErr) {
      return jsonOut_({ ok: false, error: 'Slip Drive upload failed: ' + String(slipErr && slipErr.message || slipErr) });
    }
  }

  if (action === 'log-attendance') {
    var logSh = getOrCreateSheet_('AttendanceLog', ATTENDANCE_LOG_HEADERS);
    appendAttendanceRow_(logSh, payload.record || payload);
    return jsonOut_({ ok: true, saved: 'attendance' });
  }

  if (action === 'sync-attendance-bulk' && Array.isArray(payload.records)) {
    var bulkLogSh = getOrCreateSheet_('AttendanceLog', ATTENDANCE_LOG_HEADERS);
    for (var b = 0; b < payload.records.length; b++) {
      appendAttendanceRow_(bulkLogSh, payload.records[b]);
    }
    return jsonOut_({ ok: true, saved: 'attendance-bulk', count: payload.records.length });
  }

  if (action === 'log-attempt') {
    var attSh = getOrCreateSheet_('ExamAttempts', EXAM_ATTEMPTS_HEADERS);
    attSh.appendRow([
      new Date().toISOString(),
      payload.studentCode || '',
      payload.studentName || '',
      payload.examSet || 'A-Level Mock',
      Number(payload.score || 0),
      Number(payload.total || 0),
      Number(payload.pct || 0),
      Number(payload.timeSpentSec || 0)
    ]);
    return jsonOut_({ ok: true, saved: 'attempt' });
  }

  if (action === 'delete-question' && payload.id) {
    var delSh = getOrCreateSheet_('ExamBank', EXAM_BANK_HEADERS);
    var rows = delSh.getDataRange().getValues();
    for (var r = rows.length - 1; r >= 1; r--) {
      if (String(rows[r][0]) === String(payload.id)) {
        delSh.deleteRow(r + 1);
        return jsonOut_({ ok: true, deleted: payload.id });
      }
    }
    return jsonOut_({ ok: false, error: 'Question ID not found' });
  }

  if (action === 'bulk-import' && Array.isArray(payload.questions)) {
    var bulkSh = getOrCreateSheet_('ExamBank', EXAM_BANK_HEADERS);
    var ids = [];
    for (var k = 0; k < payload.questions.length; k++) {
      ids.push(appendQuestionRow_(bulkSh, payload.questions[k]));
    }
    return jsonOut_({ ok: true, saved: 'bulk', count: ids.length, ids: ids });
  }

  if (action === 'add-daily-bio' && payload.item) {
    var bioSh = getOrCreateSheet_('DailyBioArchive', DAILY_BIO_HEADERS);
    var it = payload.item;
    var bioId = it.id || ('bio_' + new Date().getTime());
    bioSh.appendRow([
      bioId,
      it.topic || 'exam',
      it.chapter || 'ทั่วไป',
      it.readTime || '1 นาที',
      it.title || '',
      it.story || '',
      it.examHook || '',
      JSON.stringify(it.bioWord || {}),
      JSON.stringify(it.quiz || null),
      new Date().toISOString()
    ]);
    return jsonOut_({ ok: true, saved: 'daily-bio', id: bioId });
  }

  var bankSh = getOrCreateSheet_('ExamBank', EXAM_BANK_HEADERS);
  var q = payload.question || payload;
  var newId = appendQuestionRow_(bankSh, q);
  return jsonOut_({ ok: true, saved: 'question', id: newId });
}
