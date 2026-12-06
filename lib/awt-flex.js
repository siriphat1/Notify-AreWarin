'use strict';
// LINE Flex Message — AreWarin Purine Edition (Pearl White · Sky Blue · Champagne Gold)
// Uses only official LINE Flex Message components and verified https:// URI actions.

const PORTAL_DEFAULT = 'https://liff.line.me/2012751475-G2D9ZDuM';

const THEMES = {
  purine: {
    start: '#2563C8',
    end: '#64B5F6',
    accent: '#2D72DC',
    brandText: '#FCE9C2',
    subText: '#EAF4FF',
    softBg: '#F4F9FF',
    softBorder: '#D5E7FC',
    goldLine: '#E6CFA0',
    pillBg: '#E6F2FF',
    pillText: '#1D4FA0',
    barTrack: '#DCEBFF',
    barFill: '#3B82F6',
    metricColor: '#B88933'
  },
  champagne: {
    start: '#8F6A28',
    end: '#D8B36A',
    accent: '#B38632',
    brandText: '#FFF8E7',
    subText: '#FDF4E1',
    softBg: '#FDF9EF',
    softBorder: '#EAD8B0',
    goldLine: '#E6CFA0',
    pillBg: '#FAF0D7',
    pillText: '#7D5B1C',
    barTrack: '#F5E7C6',
    barFill: '#C69943',
    metricColor: '#9E7324'
  },
  emerald: {
    start: '#064E3B',
    end: '#0F9D7A',
    accent: '#0A7E62',
    brandText: '#D7F5EB',
    subText: '#E5F5EF',
    softBg: '#EFF8F4',
    softBorder: '#D2EAE0',
    goldLine: '#D2EAE0',
    pillBg: '#DCF5EC',
    pillText: '#065F46',
    barTrack: '#D7EDE4',
    barFill: '#0D9472',
    metricColor: '#0A7E62'
  },
  indigo: {
    start: '#1E296B',
    end: '#5265E3',
    accent: '#3F51D4',
    brandText: '#FCE9C2',
    subText: '#E8ECFF',
    softBg: '#F3F5FF',
    softBorder: '#D8DFFC',
    goldLine: '#D8DFFC',
    pillBg: '#E4E9FF',
    pillText: '#283593',
    barTrack: '#DDE3FA',
    barFill: '#4C5EE0',
    metricColor: '#3F51D4'
  },
  rose: {
    start: '#882436',
    end: '#D85468',
    accent: '#B83349',
    brandText: '#FFE8EC',
    subText: '#FFEFF2',
    softBg: '#FFF5F6',
    softBorder: '#FAD4DA',
    goldLine: '#FAD4DA',
    pillBg: '#FDE4E8',
    pillText: '#8C1D30',
    barTrack: '#FBD7DD',
    barFill: '#CF4058',
    metricColor: '#B83349'
  },
  amber: {
    start: '#8A5A19',
    end: '#D7A44E',
    accent: '#B57F26',
    brandText: '#FFF7E5',
    subText: '#FDF2DC',
    softBg: '#FFF9EC',
    softBorder: '#F2DCAD',
    goldLine: '#ECD29C',
    pillBg: '#FDF0D0',
    pillText: '#825513',
    barTrack: '#F7E4BA',
    barFill: '#C99031',
    metricColor: '#A6721D'
  },
  slate: {
    start: '#263B54',
    end: '#567599',
    accent: '#395575',
    brandText: '#FCE9C2',
    subText: '#E9F0F7',
    softBg: '#F5F8FC',
    softBorder: '#DCE5F0',
    goldLine: '#DCE5F0',
    pillBg: '#E5EDF6',
    pillText: '#2A4361',
    barTrack: '#D3DFEC',
    barFill: '#4B6B8F',
    metricColor: '#395575'
  }
};

const INK = '#162C46';
const SUB = '#4D6A8A';
const MUTED = '#7A94B0';
const WHITE = '#FFFFFF';
const PEARL_CARD = '#F8FBFF';
const PEARL_BORDER = '#DFECFA';

const clean = (value, max = 280) =>
  String(value ?? '')
    .replace(/[\r\n\t]+/g, ' ')
    .trim()
    .slice(0, max) || '–';

const cleanMultiline = (value, max = 800) =>
  String(value ?? '')
    .replace(/\r/g, '')
    .trim()
    .slice(0, max) || '–';

const safeUrl = (value) => {
  try {
    const u = new URL(value);
    return u.protocol === 'https:' ? u.toString() : PORTAL_DEFAULT;
  } catch {
    return PORTAL_DEFAULT;
  }
};

const optionalHttpsUrl = (value) => {
  try {
    const u = new URL(value);
    return u.protocol === 'https:' ? u.toString() : null;
  } catch {
    return null;
  }
};

const fmtNum = (n) => Number(n || 0).toLocaleString('th-TH', { maximumFractionDigits: 2 });

const fmtThaiDate = (iso) =>
  iso
    ? new Intl.DateTimeFormat('th-TH', {
        timeZone: 'Asia/Bangkok',
        day: 'numeric',
        month: 'short',
        year: 'numeric'
      }).format(new Date(iso))
    : '–';

const fmtThaiDateTime = (iso) =>
  iso
    ? new Intl.DateTimeFormat('th-TH', {
        timeZone: 'Asia/Bangkok',
        day: 'numeric',
        month: 'short',
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
        hour12: false
      }).format(new Date(iso))
    : '–';

const fmtThaiClock = (iso) =>
  iso
    ? new Intl.DateTimeFormat('th-TH', {
        timeZone: 'Asia/Bangkok',
        hour: '2-digit',
        minute: '2-digit',
        hour12: false
      }).format(new Date(iso))
    : '–';

const fmtLessonDate = (dateStr) =>
  dateStr
    ? new Intl.DateTimeFormat('th-TH', {
        timeZone: 'UTC',
        day: 'numeric',
        month: 'short',
        year: 'numeric'
      }).format(new Date(dateStr + 'T12:00:00Z'))
    : '–';

const sessionKindLabel = (session) => {
  const base =
    session?.session_type === 'individual'
      ? 'เรียนเดี่ยว'
      : session?.session_type === 'mixed'
      ? 'กลุ่ม + เดี่ยว'
      : 'เรียนกลุ่ม';
  return session?.group_label ? `${base} · ${session.group_label}` : base;
};

const themeOf = (name) => THEMES[name] || THEMES.purine;

function infoRow(label, value, valueColor = INK) {
  return {
    type: 'box',
    layout: 'horizontal',
    spacing: 'md',
    alignItems: 'center',
    contents: [
      {
        type: 'text',
        text: clean(label, 60),
        size: 'xs',
        color: MUTED,
        flex: 4,
        wrap: true
      },
      {
        type: 'text',
        text: clean(value, 220),
        size: 'sm',
        color: valueColor,
        weight: 'bold',
        flex: 7,
        align: 'end',
        wrap: true
      }
    ]
  };
}

function progressBarBox({ percent, leftLabel, rightLabel, theme }) {
  const clamped = Math.max(0, Math.min(100, Math.round(Number(percent) || 0)));
  const fillWidth = `${Math.max(clamped > 0 ? 4 : 0, clamped)}%`;
  const barContents =
    clamped > 0
      ? [
          {
            type: 'box',
            layout: 'vertical',
            width: fillWidth,
            height: '8px',
            backgroundColor: theme.barFill,
            cornerRadius: '99px',
            contents: [{ type: 'filler' }]
          }
        ]
      : [{ type: 'filler' }];

  return {
    type: 'box',
    layout: 'vertical',
    margin: 'md',
    spacing: 'xs',
    contents: [
      {
        type: 'box',
        layout: 'horizontal',
        contents: [
          { type: 'text', text: clean(leftLabel, 60), size: 'xxs', color: SUB, weight: 'bold', flex: 1 },
          { type: 'text', text: clean(rightLabel, 60), size: 'xxs', color: theme.accent, weight: 'bold', align: 'end', flex: 1 }
        ]
      },
      {
        type: 'box',
        layout: 'horizontal',
        height: '8px',
        backgroundColor: theme.barTrack,
        cornerRadius: '99px',
        contents: barContents
      }
    ]
  };
}

function statGrid(stats, theme) {
  return {
    type: 'box',
    layout: 'horizontal',
    spacing: 'md',
    margin: 'lg',
    contents: stats.slice(0, 2).map((item) => ({
      type: 'box',
      layout: 'vertical',
      flex: 1,
      backgroundColor: item.highlight ? '#FDF9EF' : PEARL_CARD,
      borderColor: item.highlight ? '#EAD8B2' : PEARL_BORDER,
      borderWidth: '1px',
      cornerRadius: 'xl',
      paddingAll: 'md',
      contents: [
        { type: 'text', text: clean(item.label, 40), size: 'xxs', color: SUB, weight: 'bold', wrap: true },
        {
          type: 'text',
          text: clean(item.value, 40),
          size: 'xl',
          color: item.color || (item.highlight ? theme.metricColor : INK),
          weight: 'bold',
          margin: 'xs',
          wrap: true
        },
        ...(item.sub
          ? [{ type: 'text', text: clean(item.sub, 60), size: 'xxs', color: MUTED, margin: 'xs', wrap: true }]
          : [])
      ]
    }))
  };
}

function card({
  category = 'AREWARIN NOTIFY',
  badge = null,
  title,
  subtitle = '',
  themeName = 'purine',
  rows = [],
  stats = [],
  metric = null,
  progress = null,
  callout = null,
  messageBody = null,
  extra = null,
  actionLabel = 'เปิดสมุดการเรียน',
  actionUrl = PORTAL_DEFAULT,
  secondaryAction = null,
  altText = null
}) {
  const theme = themeOf(themeName);

  const headerTop = {
    type: 'box',
    layout: 'horizontal',
    alignItems: 'center',
    contents: [
      {
        type: 'text',
        text: '✦ AREWARIN TUTOR',
        size: 'xxs',
        color: theme.brandText,
        weight: 'bold',
        flex: 1
      },
      {
        type: 'box',
        layout: 'vertical',
        backgroundColor: '#FFFFFF29',
        cornerRadius: '99px',
        paddingStart: '10px',
        paddingEnd: '10px',
        paddingTop: '3px',
        paddingBottom: '3px',
        flex: 0,
        contents: [{ type: 'text', text: clean(category, 28).toUpperCase(), size: 'xxs', color: WHITE, weight: 'bold' }]
      }
    ]
  };

  const headerContents = [
    headerTop,
    { type: 'text', text: clean(title, 120), size: 'xl', color: WHITE, weight: 'bold', wrap: true, margin: 'md' }
  ];

  if (subtitle) {
    headerContents.push({ type: 'text', text: clean(subtitle, 160), size: 'xs', color: theme.subText, wrap: true, margin: 'xs' });
  }

  // Champagne-gold hairline accent strip at bottom of header
  const goldStrip = {
    type: 'box',
    layout: 'vertical',
    height: '3px',
    backgroundColor: theme.goldLine,
    contents: [{ type: 'filler' }]
  };

  const bodyContents = [];

  if (badge) {
    const badgeTheme = themeOf(badge.theme || themeName);
    bodyContents.push({
      type: 'box',
      layout: 'horizontal',
      margin: 'none',
      contents: [
        {
          type: 'box',
          layout: 'vertical',
          backgroundColor: badgeTheme.pillBg,
          cornerRadius: '99px',
          paddingStart: '12px',
          paddingEnd: '12px',
          paddingTop: '4px',
          paddingBottom: '4px',
          flex: 0,
          contents: [{ type: 'text', text: clean(badge.text, 48), size: 'xs', color: badgeTheme.pillText, weight: 'bold' }]
        },
        { type: 'filler' }
      ]
    });
  }

  if (messageBody) {
    bodyContents.push({
      type: 'box',
      layout: 'vertical',
      margin: bodyContents.length ? 'md' : 'none',
      backgroundColor: PEARL_CARD,
      borderColor: PEARL_BORDER,
      borderWidth: '1px',
      cornerRadius: 'xl',
      paddingAll: 'lg',
      contents: [
        { type: 'text', text: cleanMultiline(messageBody, 750), size: 'sm', color: INK, wrap: true, lineSpacing: '5px' }
      ]
    });
  }

  if (stats.length) {
    bodyContents.push(statGrid(stats, theme));
  }

  if (metric) {
    bodyContents.push({
      type: 'box',
      layout: 'vertical',
      margin: bodyContents.length ? 'lg' : 'none',
      backgroundColor: '#FDF9EF',
      borderColor: '#EAD8B2',
      borderWidth: '1px',
      cornerRadius: 'xl',
      paddingAll: 'lg',
      contents: [
        { type: 'text', text: clean(metric.label || 'ชั่วโมงคงเหลือ', 60), size: 'xs', color: SUB, weight: 'bold' },
        { type: 'text', text: clean(metric.value || '0 ชม.', 60), size: 'xxl', color: theme.metricColor, weight: 'bold', margin: 'xs' },
        ...(metric.note ? [{ type: 'text', text: clean(metric.note, 140), size: 'xs', color: SUB, wrap: true, margin: 'xs' }] : []),
        ...(progress ? [progressBarBox({ ...progress, theme })] : [])
      ]
    });
  } else if (progress) {
    bodyContents.push(progressBarBox({ ...progress, theme }));
  }

  if (rows.length) {
    const rowBoxes = [];
    rows.slice(0, 8).forEach(([label, value, valueColor], idx) => {
      if (idx > 0) rowBoxes.push({ type: 'separator', color: '#E6F0FA', margin: 'sm' });
      rowBoxes.push({ ...infoRow(label, value, valueColor || INK), margin: idx === 0 ? 'none' : 'sm' });
    });

    bodyContents.push({
      type: 'box',
      layout: 'vertical',
      margin: bodyContents.length ? 'lg' : 'none',
      backgroundColor: PEARL_CARD,
      borderColor: PEARL_BORDER,
      borderWidth: '1px',
      cornerRadius: 'xl',
      paddingAll: 'lg',
      contents: rowBoxes
    });
  }

  if (callout) {
    const cTheme = themeOf(callout.theme || 'champagne');
    bodyContents.push({
      type: 'box',
      layout: 'vertical',
      margin: 'lg',
      backgroundColor: cTheme.softBg,
      borderColor: cTheme.softBorder,
      borderWidth: '1px',
      cornerRadius: 'lg',
      paddingAll: 'md',
      contents: [
        ...(callout.title ? [{ type: 'text', text: clean(callout.title, 80), size: 'xs', color: cTheme.pillText, weight: 'bold', wrap: true }] : []),
        { type: 'text', text: clean(callout.text, 240), size: 'xs', color: cTheme.pillText, wrap: true, margin: callout.title ? 'xs' : 'none' }
      ]
    });
  }

  if (extra) {
    bodyContents.push({ type: 'text', text: clean(extra, 220), size: 'xxs', color: MUTED, wrap: true, align: 'center', margin: 'lg' });
  }

  const footerButtons = [
    {
      type: 'button',
      style: 'primary',
      height: 'md',
      color: theme.accent,
      action: { type: 'uri', label: clean(actionLabel, 36), uri: safeUrl(actionUrl) }
    }
  ];

  if (secondaryAction && optionalHttpsUrl(secondaryAction.url)) {
    footerButtons.push({
      type: 'button',
      style: 'secondary',
      height: 'sm',
      margin: 'sm',
      color: theme.softBg,
      action: { type: 'uri', label: clean(secondaryAction.label, 36), uri: optionalHttpsUrl(secondaryAction.url) }
    });
  }

  const contents = {
    type: 'bubble',
    size: 'mega',
    header: {
      type: 'box',
      layout: 'vertical',
      paddingAll: '0px',
      contents: [
        {
          type: 'box',
          layout: 'vertical',
          paddingAll: '20px',
          background: {
            type: 'linearGradient',
            angle: '135deg',
            startColor: theme.start,
            endColor: theme.end
          },
          contents: headerContents
        },
        goldStrip
      ]
    },
    body: {
      type: 'box',
      layout: 'vertical',
      paddingAll: '18px',
      backgroundColor: WHITE,
      contents: bodyContents.length ? bodyContents : [{ type: 'text', text: clean(title, 120), size: 'sm', color: INK, wrap: true }]
    },
    footer: {
      type: 'box',
      layout: 'vertical',
      paddingTop: '6px',
      paddingBottom: '18px',
      paddingStart: '18px',
      paddingEnd: '18px',
      backgroundColor: WHITE,
      contents: footerButtons
    }
  };

  return {
    type: 'flex',
    altText: clean(altText || `AreWarin Tutor: ${title}`, 350),
    contents
  };
}

function linkCard(student, studentUrl) {
  return card({
    category: 'ACCOUNT CONNECTED',
    themeName: 'purine',
    title: 'ผูกบัญชี LINE สำเร็จ',
    subtitle: 'ยินดีต้อนรับสู่ AreWarin Learning Space',
    badge: { text: '✦ เชื่อมต่อระบบเรียบร้อยแล้ว', theme: 'purine' },
    rows: [
      ['ชื่อนักเรียน', student?.full_name || 'บัญชีนักเรียน'],
      ['สถานะแจ้งเตือน', 'เปิดรับการ์ดอัตโนมัติ', '#2D72DC'],
      ['วันที่เชื่อมต่อ', fmtThaiDate(new Date().toISOString())]
    ],
    callout: {
      theme: 'champagne',
      title: '✦ สิทธิพิเศษใน Student Portal',
      text: 'ตรวจตารางเรียน ชั่วโมงคงเหลือ แจ้งลาออนไลน์ และรับการ์ดสรุปการเรียนสวยงามทุกครั้งหลังเรียน'
    },
    actionLabel: 'เปิดสมุดการเรียน',
    actionUrl: studentUrl,
    altText: `AreWarin Tutor: ผูกบัญชี LINE สำเร็จ (${student?.full_name || 'นักเรียน'})`
  });
}

function attendanceCard(summary, studentUrl) {
  const a = summary.attendance;
  const purchased = Number(summary.enrollment?.purchased_hours || 0);
  const remaining = Math.max(0, Number(summary.remaining || 0));
  const usedPct = purchased > 0 ? Math.min(100, Math.round(((purchased - remaining) / purchased) * 100)) : 0;
  const remainPct = purchased > 0 ? Math.max(0, Math.min(100, Math.round((remaining / purchased) * 100))) : 0;

  const isPresent = a.status === 'present';
  const isExcused = a.status === 'excused';
  const isLow = remaining <= 4;

  const themeName = isPresent ? (isLow ? 'champagne' : 'purine') : isExcused ? 'champagne' : 'rose';
  const statusTitle = isPresent
    ? 'บันทึกเวลาเรียนเรียบร้อย'
    : isExcused
    ? 'บันทึกการลาเรียนแล้ว'
    : 'บันทึกสถานะขาดเรียนแล้ว';
  const badgeText = isPresent
    ? '✦ เข้าเรียนปกติ'
    : isExcused
    ? '● ลาเรียน (ไม่หักชั่วโมง)'
    : '● ขาดเรียน (ไม่หักชั่วโมง)';

  const rows = [
    ['นักเรียน', summary.student.full_name],
    ['วิชา / คอร์ส', summary.course.name],
    ['หัวข้อเรียน', summary.session.topic],
    ['รูปแบบ', sessionKindLabel(summary.session)],
    ['วันที่เรียน', fmtLessonDate(a.lesson_date)],
    ...(isPresent ? [['เวลาเข้า–ออก', `${fmtThaiClock(a.check_in_at)}–${fmtThaiClock(a.check_out_at)} น.`]] : [])
  ];

  return card({
    category: 'LEARNING RECORD',
    themeName,
    title: statusTitle,
    subtitle: `${summary.course.name} · ${summary.session.topic}`,
    badge: { text: badgeText, theme: isPresent ? 'purine' : isExcused ? 'champagne' : 'rose' },
    stats: [
      {
        label: 'บันทึกครั้งนี้',
        value: `${fmtNum(a.hours)} ชม.`,
        sub: isPresent ? 'หักจากแพ็กเกจแล้ว' : 'ไม่มีการหักชั่วโมง'
      },
      {
        label: 'ชั่วโมงคงเหลือ',
        value: `${fmtNum(remaining)} ชม.`,
        sub: purchased ? `จากทั้งหมด ${fmtNum(purchased)} ชม.` : 'อัปเดตล่าสุด',
        highlight: true
      }
    ],
    progress: purchased
      ? { percent: remainPct, leftLabel: `ใช้ไปแล้ว ${usedPct}%`, rightLabel: `คงเหลือ ${remainPct}%` }
      : null,
    rows,
    callout: isLow
      ? {
          theme: 'champagne',
          title: '⏳ ชั่วโมงเรียนใกล้หมดแล้ว',
          text: 'คงเหลือไม่เกิน 4 ชั่วโมง สามารถกดแจ้งต่อคอร์สหรือยุติได้ทันทีใน Student Portal'
        }
      : null,
    actionLabel: isLow ? 'ดูคอร์ส / แจ้งต่อคอร์ส' : 'เปิดสมุดการเรียน',
    actionUrl: studentUrl,
    altText: `AreWarin Tutor: ${statusTitle} (${fmtNum(a.hours)} ชม.) คงเหลือ ${fmtNum(remaining)} ชม.`
  });
}

function classCard(session, kind, studentUrl, courseName = '') {
  const isCancel = kind === 'cancel';
  const isOneHour = kind === 'before_1hour';
  const isManual = kind === 'reminder';

  const themeName = isCancel ? 'rose' : isOneHour ? 'champagne' : 'purine';
  const category = isCancel
    ? 'CLASS CANCELLED'
    : isOneHour
    ? 'STARTING SOON'
    : isManual
    ? 'CLASS REMINDER'
    : 'TOMORROW CLASS';

  const title = isCancel
    ? 'แจ้งยกเลิกคลาสเรียน'
    : isOneHour
    ? 'อีก 1 ชั่วโมงจะเริ่มเรียน'
    : isManual
    ? 'แจ้งเตือนตารางเรียนของคุณ'
    : 'แจ้งเตือนเรียนวันพรุ่งนี้';

  const subtitle = courseName ? `${courseName} · ${session.topic}` : session.topic;
  const startClock = fmtThaiClock(session.starts_at);
  const endClock = session.ends_at ? fmtThaiClock(session.ends_at) : null;
  const timeRange = endClock ? `${startClock}–${endClock} น.` : `${startClock} น.`;

  const rows = [
    ...(courseName ? [['คอร์สเรียน', courseName]] : []),
    ['หัวข้อเรียน', session.topic],
    ['รูปแบบ', sessionKindLabel(session)],
    ['วันที่เรียน', fmtThaiDate(session.starts_at)],
    ['เวลาเรียน', timeRange]
  ];

  const meetingUrl = !isCancel ? optionalHttpsUrl(session.meeting_url) : null;

  return card({
    category,
    themeName,
    title,
    subtitle,
    badge: {
      text: isCancel ? '● ยกเลิกคลาส' : isOneHour ? '✦ เตรียมพร้อมเข้าห้องเรียน' : '✦ กำหนดการตามตาราง',
      theme: themeName
    },
    rows,
    callout: isCancel
      ? {
          theme: 'rose',
          title: 'เหตุผลการยกเลิก',
          text: session.cancel_reason || 'ครูแจ้งยกเลิกคลาสนี้ โปรดตรวจสอบตารางเรียนล่าสุดในระบบ'
        }
      : {
          theme: isOneHour ? 'champagne' : 'purine',
          title: isOneHour ? '✦ พร้อมเข้าห้องเรียน' : 'คำแนะนำก่อนเรียน',
          text: meetingUrl
            ? 'ห้องเรียนออนไลน์พร้อมแล้ว สามารถกดปุ่มเข้าห้องเรียนด้านล่างเมื่อถึงเวลา'
            : 'เตรียมเอกสารและอุปกรณ์การเรียนให้พร้อมก่อนเริ่มคลาส'
        },
    actionLabel:
      meetingUrl && (isOneHour || isManual)
        ? 'เข้าห้องเรียนออนไลน์ ↗'
        : isCancel
        ? 'ดูตารางเรียนล่าสุด'
        : 'เปิดรายละเอียดคลาส',
    actionUrl: meetingUrl && (isOneHour || isManual) ? meetingUrl : studentUrl,
    secondaryAction:
      meetingUrl && (isOneHour || isManual) ? { label: 'เปิดสมุดการเรียน', url: safeUrl(studentUrl) } : null,
    altText: `AreWarin Tutor: ${title} · ${session.topic} (${fmtThaiDateTime(session.starts_at)} น.)`
  });
}

function lowHoursCard(courseName, hours, purchasedHours, studentUrl) {
  let total = purchasedHours;
  let portalUrl = studentUrl;
  if (typeof purchasedHours === 'string') {
    portalUrl = purchasedHours;
    total = 0;
  }
  const remain = Math.max(0, Number(hours || 0));
  const pct = total > 0 ? Math.max(0, Math.min(100, Math.round((remain / Number(total)) * 100))) : 20;

  return card({
    category: 'COURSE ALERT',
    themeName: 'champagne',
    title: 'ชั่วโมงเรียนใกล้หมดแล้ว',
    subtitle: `คอร์ส ${courseName || 'คอร์สเรียน'}`,
    badge: { text: '✦ คงเหลือไม่เกิน 4 ชั่วโมง', theme: 'champagne' },
    metric: {
      label: 'ชั่วโมงเรียนคงเหลือปัจจุบัน',
      value: `${fmtNum(remain)} ชั่วโมง`,
      note: total ? `จากแพ็กเกจทั้งหมด ${fmtNum(total)} ชั่วโมง` : 'สามารถแจ้งต่อคอร์สหรือยุติได้ในระบบ'
    },
    progress: { percent: pct, leftLabel: 'สถานะแพ็กเกจ', rightLabel: total ? `เหลือ ${pct}%` : `${fmtNum(remain)} ชม.` },
    rows: [
      ['คอร์สเรียน', courseName || 'คอร์สเรียน'],
      ['การดำเนินการ', 'ต่อคอร์ส / ยุติเมื่อจบคอร์ส']
    ],
    extra: 'เลือกความประสงค์ผ่าน Student Portal เพื่อให้ครูจัดตารางต่อเนื่องได้ทันที',
    actionLabel: 'ต่อคอร์ส / ยุติคอร์ส',
    actionUrl: portalUrl,
    altText: `AreWarin Tutor: ชั่วโมงเรียนใกล้หมด (${courseName}) เหลือ ${fmtNum(remain)} ชม.`
  });
}

function invoiceCard(invoice, studentName, studentUrl) {
  const isPaid = invoice.status === 'paid';
  const isOverdue =
    invoice.status === 'unpaid' && invoice.due_date && new Date(invoice.due_date + 'T23:59:59+07:00') < new Date();
  const themeName = isPaid ? 'purine' : isOverdue ? 'rose' : 'champagne';

  return card({
    category: isPaid ? 'PAYMENT RECEIPT' : 'TUITION INVOICE',
    themeName,
    title: isPaid ? 'ยืนยันรับชำระค่าเรียนแล้ว' : isOverdue ? 'แจ้งเตือนค่าเรียนครบกำหนดชำระ' : 'แจ้งยอดค่าเรียน',
    subtitle: studentName ? `สำหรับคุณ ${studentName}` : 'รายการค่าเรียน AreWarin Tutor',
    badge: {
      text: isPaid ? '✦ ชำระเรียบร้อยแล้ว' : isOverdue ? '● เลยกำหนดชำระ' : '● รอชำระค่าเรียน',
      theme: themeName
    },
    metric: {
      label: isPaid ? 'ยอดที่ได้รับชำระ' : 'ยอดค่าเรียนที่ต้องชำระ',
      value: `฿${fmtNum(invoice.amount)}`,
      note: `วันครบกำหนด: ${fmtLessonDate(invoice.due_date)}`
    },
    rows: [
      ...(studentName ? [['นักเรียน', studentName]] : []),
      ['สถานะรายการ', isPaid ? 'ชำระแล้ว' : 'รอตรวจสอบชำระเงิน', isPaid ? '#2D72DC' : '#B38632'],
      ['วันครบกำหนด', fmtLessonDate(invoice.due_date)]
    ],
    extra: isPaid ? 'ขอบคุณที่ไว้วางใจเรียนกับ AreWarin Tutor' : 'ตรวจสอบรายละเอียดค่าเรียนได้ในพื้นที่นักเรียน',
    actionLabel: 'ดูรายการค่าเรียน',
    actionUrl: studentUrl,
    altText: `AreWarin Tutor: ${isPaid ? 'รับชำระค่าเรียนแล้ว' : 'แจ้งยอดค่าเรียน'} ฿${fmtNum(invoice.amount)}`
  });
}

function leaveStatusCard(leave, session, studentName, studentUrl) {
  const approved = leave.status === 'approved';
  const themeName = approved ? 'purine' : 'rose';

  return card({
    category: 'LEAVE UPDATE',
    themeName,
    title: approved ? 'ครูรับทราบการแจ้งลาแล้ว' : 'คำร้องลาเรียนไม่ได้รับอนุมัติ',
    subtitle: session?.topic || 'คลาสเรียน',
    badge: { text: approved ? '✦ รับทราบการลาแล้ว' : '● ไม่อนุมัติคำร้อง', theme: themeName },
    rows: [
      ...(studentName ? [['นักเรียน', studentName]] : []),
      ['คลาสที่แจ้งลา', session?.topic || '–'],
      ...(session?.starts_at ? [['วันเวลาเดิม', `${fmtThaiDateTime(session.starts_at)} น.`]] : []),
      ['เหตุผลที่แจ้ง', leave.reason || '–']
    ],
    extra: approved
      ? 'ระบบจะไม่หักชั่วโมงสำหรับคลาสที่ลา โปรดติดตามตารางเรียนถัดไป'
      : 'หากมีข้อสงสัยสามารถสอบถามครูผ่านแชต LINE OA ได้โดยตรง',
    actionLabel: 'เปิดตารางเรียนของฉัน',
    actionUrl: studentUrl,
    altText: `AreWarin Tutor: ${approved ? 'รับทราบการลาแล้ว' : 'ไม่อนุมัติคำร้องลา'} · ${session?.topic || ''}`
  });
}

function courseRequestCard(request, courseName, studentName, studentUrl) {
  const approved = request.status === 'approved';
  const isRenew = request.request_type === 'renew';
  const themeName = approved ? 'purine' : 'slate';

  return card({
    category: 'COURSE REQUEST',
    themeName,
    title: approved
      ? isRenew
        ? 'ครูรับเรื่องขอต่อคอร์สแล้ว'
        : 'ครูรับเรื่องขอยุติคอร์สแล้ว'
      : 'อัปเดตสถานะคำขอคอร์ส',
    subtitle: courseName || 'คอร์สเรียน',
    badge: { text: approved ? '✦ รับเรื่องเรียบร้อย' : '● ปฏิเสธคำขอ', theme: themeName },
    rows: [
      ...(studentName ? [['นักเรียน', studentName]] : []),
      ['คอร์สเรียน', courseName || '–'],
      ['ประเภทคำขอ', isRenew ? 'ขอต่อคอร์สเรียน' : 'ขอยุติเมื่อจบคอร์ส']
    ],
    extra: approved
      ? 'ครูจะดำเนินการอัปเดตแพ็กเกจชั่วโมงหรือติดต่อกลับในแชต LINE นี้'
      : 'กรุณาติดต่อครูเพื่อสอบถามรายละเอียดเพิ่มเติม',
    actionLabel: 'เปิดดูคอร์สของฉัน',
    actionUrl: studentUrl,
    altText: `AreWarin Tutor: อัปเดตคำขอ${isRenew ? 'ต่อคอร์ส' : 'ยุติคอร์ส'} (${courseName || ''})`
  });
}

function announcementCard(
  {
    title,
    body,
    category = 'ANNOUNCEMENT',
    subtitle = '',
    highlight = '',
    themeName = 'purine',
    actionLabel = 'เปิดสมุดการเรียน',
    actionUrl = PORTAL_DEFAULT
  },
  studentUrl
) {
  return card({
    category,
    themeName,
    title: title || 'ประกาศจากผู้สอน',
    subtitle: subtitle || `ประกาศเมื่อ ${fmtThaiDate(new Date().toISOString())}`,
    messageBody: body || 'มีข้อความใหม่จาก AreWarin Tutor',
    callout: highlight
      ? {
          theme: themeName === 'rose' ? 'rose' : 'champagne',
          title: '✦ หมายเหตุสำคัญ',
          text: highlight
        }
      : null,
    actionLabel: actionLabel || 'เปิดสมุดการเรียน',
    actionUrl: actionUrl || studentUrl,
    altText: `AreWarin Tutor: ${title || 'ประกาศใหม่'}`
  });
}

function testCard(studentUrl, themeName = 'purine') {
  return card({
    category: 'AREWARIN EDITION',
    themeName,
    title: 'ระบบแจ้งเตือนแบบการ์ดพร้อมใช้งาน',
    subtitle: 'AreWarin · Pearl-Sky-Champagne Flex Card',
    badge: { text: '✦ เชื่อมต่อ LINE OA สมบูรณ์', theme: themeName },
    rows: [
      ['ช่องทางการส่ง', 'LINE Messaging API'],
      ['ธีมการ์ด', 'ขาวมุก–ฟ้าสกาย–ทองแชมเปญ'],
      ['เวลาที่ทดสอบ', `${fmtThaiDateTime(new Date().toISOString())} น.`]
    ],
    callout: {
      theme: 'champagne',
      title: '✦ พร้อมรับแจ้งเตือนอัตโนมัติ',
      text: 'คุณจะได้รับการ์ดสรุปการเรียน เตือนก่อนเข้าคลาส และประกาศสำคัญในรูปแบบการ์ดนี้'
    },
    actionLabel: 'เปิดสมุดการเรียน',
    actionUrl: studentUrl,
    altText: 'AreWarin Tutor: ทดสอบการแจ้งเตือนแบบการ์ด'
  });
}

function parentReportCard({ studentName, monthLabel, attendRate, usedHours, remainHours, comment, studentUrl }) {
  return card({
    category: 'PARENT REPORT',
    themeName: 'champagne',
    title: `รายงานผลการเรียน ${monthLabel || 'ประจำเดือน'}`,
    subtitle: studentName ? `นักเรียน: ${studentName}` : 'สรุปพัฒนาการ AreWarin Tutor',
    badge: { text: `✦ อัตราเข้าเรียน ${attendRate ?? 100}%`, theme: 'purine' },
    stats: [
      { label: 'เรียนไปแล้ว', value: `${fmtNum(usedHours)} ชม.`, accent: false },
      { label: 'ชั่วโมงคงเหลือ', value: `${fmtNum(remainHours)} ชม.`, accent: true }
    ],
    callout: {
      theme: 'champagne',
      title: '✦ ความเห็นและคำแนะนำจากครูผู้สอน',
      text: comment || 'นักเรียนตั้งใจเรียน เข้าเรียนตรงเวลา และมีพัฒนาการที่ดีต่อเนื่อง'
    },
    actionLabel: 'เปิดดูรายละเอียดทั้งหมด',
    actionUrl: studentUrl,
    altText: `AreWarin Tutor: รายงานผลการเรียน ${monthLabel || ''} (${studentName || 'นักเรียน'})`
  });
}

module.exports = {
  THEMES,
  card,
  linkCard,
  attendanceCard,
  classCard,
  lowHoursCard,
  invoiceCard,
  leaveStatusCard,
  courseRequestCard,
  announcementCard,
  testCard,
  parentReportCard
};
