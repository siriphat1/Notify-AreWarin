'use strict';
// LINE Flex Message — AreWarin Imperial Champagne Silk Pocket Edition (Style C · ผ้าไหมทองคำไร้กรอบ)
// Full-Art seamless celestial artwork + frameless sunlit champagne silk + jewel pill CTAs.
// Uses only official LINE Flex Message components and verified https:// URI actions.

const PORTAL_DEFAULT = 'https://liff.line.me/2012751475-thGKAhuL';
const PUBLIC_ORIGIN = (process.env.AWT_PUBLIC_ORIGIN || 'https://arewarin-os.vercel.app').replace(/\/+$/, '');
const LOGO_ICON_URL = `${PUBLIC_ORIGIN}/assets/icon-192.png`;
const CELESTIAL_SILK_URL = `${PUBLIC_ORIGIN}/assets/card-art-vellum.jpg`;
const PROMPTPAY_ID = String(process.env.PROMPTPAY_ID || '1901001151577').replace(/\D/g, '') || '1901001151577';
const PROMPTPAY_NAME = process.env.PROMPTPAY_NAME || 'กวดวิชาชีววิทยา อาวริน';
const PROMPTPAY_PRETTY =
  PROMPTPAY_ID.length === 13
    ? `${PROMPTPAY_ID.slice(0, 1)}-${PROMPTPAY_ID.slice(1, 5)}-${PROMPTPAY_ID.slice(5, 10)}-${PROMPTPAY_ID.slice(10, 12)}-${PROMPTPAY_ID.slice(12)}`
    : PROMPTPAY_ID;

const THEMES = {
  purine: {
    pillStart: '#18377F',
    pillEnd: '#0D204E',
    pillText: '#FBE5AC',
    pillBorder: '#E9CE8B',
    btnStart: '#173C96',
    btnEnd: '#0E2359',
    btnText: '#FDF3D7',
    btnBorder: '#E5C67E',
    accent: '#163E96',
    metricColor: '#9A670E',
    barTrack: '#EDE0BF',
    barFillStart: '#1E4FD4',
    barFillEnd: '#CE962C',
    softBg: '#F6EED9',
    softBorder: '#E3C989',
    calloutText: '#12264F'
  },
  champagne: {
    pillStart: '#C9912A',
    pillEnd: '#986510',
    pillText: '#FFFFFF',
    pillBorder: '#F5DF9F',
    btnStart: '#C9912A',
    btnEnd: '#986510',
    btnText: '#FFFFFF',
    btnBorder: '#F3DC9E',
    accent: '#9A670E',
    metricColor: '#9A670E',
    barTrack: '#EDE0BF',
    barFillStart: '#D49E32',
    barFillEnd: '#9A670E',
    softBg: '#FBF1D8',
    softBorder: '#E5C782',
    calloutText: '#7A510B'
  },
  emerald: {
    pillStart: '#0E8277',
    pillEnd: '#095A52',
    pillText: '#FFFFFF',
    pillBorder: '#B7E8D6',
    btnStart: '#0E7D73',
    btnEnd: '#095851',
    btnText: '#FFFFFF',
    btnBorder: '#B7E6D4',
    accent: '#0E7A70',
    metricColor: '#0E7A70',
    barTrack: '#DCF0E8',
    barFillStart: '#129A8B',
    barFillEnd: '#0A665D',
    softBg: '#EAF7F2',
    softBorder: '#B7E4D4',
    calloutText: '#0A5952'
  },
  indigo: {
    pillStart: '#2359C9',
    pillEnd: '#14368A',
    pillText: '#FFFFFF',
    pillBorder: '#E9D296',
    btnStart: '#1B49B8',
    btnEnd: '#102B70',
    btnText: '#FFFFFF',
    btnBorder: '#E5C882',
    accent: '#1B49B8',
    metricColor: '#163E96',
    barTrack: '#E3EAF9',
    barFillStart: '#2563EB',
    barFillEnd: '#CE962C',
    softBg: '#EFF4FD',
    softBorder: '#CFDDF7',
    calloutText: '#143375'
  },
  rose: {
    pillStart: '#B83349',
    pillEnd: '#862032',
    pillText: '#FFFFFF',
    pillBorder: '#F4C2CA',
    btnStart: '#B83349',
    btnEnd: '#862032',
    btnText: '#FFFFFF',
    btnBorder: '#F4C2CA',
    accent: '#A8293E',
    metricColor: '#A8293E',
    barTrack: '#F7D9DE',
    barFillStart: '#D1455C',
    barFillEnd: '#9B2438',
    softBg: '#FDF0F2',
    softBorder: '#F0C0C8',
    calloutText: '#862032'
  },
  amber: {
    pillStart: '#C9912A',
    pillEnd: '#986510',
    pillText: '#FFFFFF',
    pillBorder: '#F5DF9F',
    btnStart: '#C9912A',
    btnEnd: '#986510',
    btnText: '#FFFFFF',
    btnBorder: '#F3DC9E',
    accent: '#9A670E',
    metricColor: '#9A670E',
    barTrack: '#EDE0BF',
    barFillStart: '#D49E32',
    barFillEnd: '#9A670E',
    softBg: '#FBF1D8',
    softBorder: '#E5C782',
    calloutText: '#7A510B'
  },
  slate: {
    pillStart: '#2D4263',
    pillEnd: '#1B2A44',
    pillText: '#F6E5BA',
    pillBorder: '#DFC589',
    btnStart: '#2B4061',
    btnEnd: '#182640',
    btnText: '#FDF3D7',
    btnBorder: '#DFC589',
    accent: '#2B4061',
    metricColor: '#2B4061',
    barTrack: '#E3E8F0',
    barFillStart: '#3D567C',
    barFillEnd: '#C69532',
    softBg: '#F1F4F8',
    softBorder: '#D4DCE7',
    calloutText: '#233552'
  }
};

const SILK_BG = '#FAF2DF';
const INK = '#12264F';
const SUB = '#5C6D8A';
const MUTED = '#7D7057';
const GOLD = '#C28C24';
const GOLD_DEEP = '#9A670E';
const GOLD_LINE = '#DEC382';
const GOLD_HAIR = '#E9D6A8';
const EMERALD = '#0E7A70';
const WHITE = '#FFFFFF';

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

const cleanPersonName = (value) => {
  const s = String(value ?? '').replace(/[\r\n\t]+/g, ' ').trim();
  if (!s || /^https?:\/\//i.test(s) || /liff\.line\.me/i.test(s)) return '';
  return s.slice(0, 100);
};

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

const fmtThaiDateShort = (iso) =>
  iso
    ? new Intl.DateTimeFormat('th-TH', {
        timeZone: 'Asia/Bangkok',
        weekday: 'short',
        day: 'numeric',
        month: 'short'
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
        year: '2-digit'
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

function starDivider(margin = 'sm') {
  return {
    type: 'box',
    layout: 'horizontal',
    alignItems: 'center',
    spacing: 'sm',
    margin,
    contents: [
      {
        type: 'box',
        layout: 'vertical',
        flex: 1,
        height: '1px',
        backgroundColor: GOLD_LINE,
        contents: [{ type: 'filler' }]
      },
      {
        type: 'text',
        text: '✦',
        size: 'xxs',
        color: GOLD,
        flex: 0,
        align: 'center'
      },
      {
        type: 'box',
        layout: 'vertical',
        flex: 1,
        height: '1px',
        backgroundColor: GOLD_LINE,
        contents: [{ type: 'filler' }]
      }
    ]
  };
}

function openInfoRow(label, value, valueColor = INK, isTotal = false) {
  return {
    type: 'box',
    layout: 'horizontal',
    spacing: 'sm',
    alignItems: 'center',
    contents: [
      {
        type: 'text',
        text: clean(label, 50),
        size: 'xs',
        color: isTotal ? GOLD_DEEP : MUTED,
        weight: isTotal ? 'bold' : 'regular',
        flex: 4,
        wrap: true
      },
      {
        type: 'text',
        text: clean(value, 140),
        size: isTotal ? 'lg' : 'xs',
        color: valueColor,
        weight: 'bold',
        flex: 6,
        align: 'end',
        wrap: true
      }
    ]
  };
}

function openStatStrip(stats, theme) {
  const left = stats[0];
  const right = stats[1];
  const renderCol = (item, align = 'start') => ({
    type: 'box',
    layout: 'vertical',
    flex: 1,
    contents: [
      { type: 'text', text: clean(item.label, 38), size: 'xxs', color: MUTED, weight: 'bold', align, wrap: true },
      {
        type: 'text',
        text: clean(item.value, 36),
        size: item.highlight ? 'lg' : 'md',
        color: item.color || (item.highlight ? theme.metricColor : INK),
        weight: 'bold',
        align,
        margin: 'xs',
        wrap: true
      },
      ...(item.sub
        ? [{ type: 'text', text: clean(item.sub, 48), size: 'xxs', color: SUB, align, margin: 'xs', wrap: true }]
        : [])
    ]
  });

  if (!right) {
    return {
      type: 'box',
      layout: 'vertical',
      margin: 'sm',
      contents: [renderCol(left, 'start')]
    };
  }

  return {
    type: 'box',
    layout: 'horizontal',
    alignItems: 'center',
    spacing: 'md',
    margin: 'sm',
    contents: [
      renderCol(left, 'start'),
      {
        type: 'box',
        layout: 'vertical',
        width: '1px',
        height: '32px',
        backgroundColor: GOLD_LINE,
        flex: 0,
        contents: [{ type: 'filler' }]
      },
      renderCol(right, 'end')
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
            height: '6px',
            cornerRadius: '99px',
            background: {
              type: 'linearGradient',
              angle: '90deg',
              startColor: theme.barFillStart,
              endColor: theme.barFillEnd
            },
            contents: [{ type: 'filler' }]
          }
        ]
      : [{ type: 'filler' }];

  return {
    type: 'box',
    layout: 'vertical',
    margin: 'sm',
    spacing: 'xs',
    contents: [
      {
        type: 'box',
        layout: 'horizontal',
        contents: [
          { type: 'text', text: clean(leftLabel, 48), size: 'xxs', color: SUB, weight: 'bold', flex: 1 },
          { type: 'text', text: clean(rightLabel, 48), size: 'xxs', color: MUTED, weight: 'bold', align: 'end', flex: 1 }
        ]
      },
      {
        type: 'box',
        layout: 'horizontal',
        height: '6px',
        backgroundColor: theme.barTrack,
        cornerRadius: '99px',
        contents: barContents
      }
    ]
  };
}

function horizontalQrBlock(qrBlock) {
  const qrUrl = optionalHttpsUrl(qrBlock?.imageUrl);
  if (!qrUrl) return null;

  const isLarge = Boolean(qrBlock.large);
  const imgBoxSize = isLarge ? '86px' : '78px';

  const rightContents = [];
  if (qrBlock.tag) {
    rightContents.push({
      type: 'box',
      layout: 'horizontal',
      contents: [
        {
          type: 'box',
          layout: 'vertical',
          backgroundColor: '#F3E3BD',
          cornerRadius: '99px',
          paddingStart: '7px',
          paddingEnd: '7px',
          paddingTop: '2px',
          paddingBottom: '2px',
          flex: 0,
          contents: [{ type: 'text', text: clean(qrBlock.tag, 32), size: 'xxs', color: GOLD_DEEP, weight: 'bold' }]
        },
        { type: 'filler' }
      ]
    });
  }
  if (qrBlock.priceText) {
    rightContents.push({
      type: 'text',
      text: clean(qrBlock.priceText, 24),
      size: 'xl',
      color: INK,
      weight: 'bold',
      margin: rightContents.length ? 'xs' : 'none'
    });
  }
  if (qrBlock.accountNo) {
    rightContents.push({
      type: 'text',
      text: clean(qrBlock.accountNo, 40),
      size: 'xs',
      color: INK,
      weight: 'bold',
      margin: rightContents.length ? 'xs' : 'none'
    });
  }
  if (qrBlock.accountName) {
    rightContents.push({
      type: 'text',
      text: clean(qrBlock.accountName, 60),
      size: 'xxs',
      color: SUB,
      wrap: true
    });
  }
  if (qrBlock.caption) {
    rightContents.push({
      type: 'text',
      text: clean(qrBlock.caption, 80),
      size: 'xxs',
      color: GOLD_DEEP,
      weight: 'bold',
      margin: 'xs',
      wrap: true
    });
  }

  return {
    type: 'box',
    layout: 'horizontal',
    alignItems: 'center',
    spacing: 'md',
    margin: 'sm',
    contents: [
      {
        type: 'box',
        layout: 'vertical',
        width: imgBoxSize,
        height: imgBoxSize,
        backgroundColor: WHITE,
        borderColor: GOLD_LINE,
        borderWidth: '1px',
        cornerRadius: '10px',
        paddingAll: '3px',
        flex: 0,
        contents: [
          {
            type: 'image',
            url: qrUrl,
            size: 'full',
            aspectRatio: '1:1',
            aspectMode: 'fit'
          }
        ]
      },
      {
        type: 'box',
        layout: 'vertical',
        flex: 1,
        contents: rightContents
      }
    ]
  };
}

function jewelCtaButton({ label, url, theme }) {
  return {
    type: 'box',
    layout: 'vertical',
    height: '38px',
    justifyContent: 'center',
    alignItems: 'center',
    cornerRadius: '10px',
    borderWidth: '1px',
    borderColor: theme.btnBorder,
    margin: 'md',
    background: {
      type: 'linearGradient',
      angle: '135deg',
      startColor: theme.btnStart,
      endColor: theme.btnEnd
    },
    action: {
      type: 'uri',
      label: clean(label, 36),
      uri: safeUrl(url)
    },
    contents: [
      {
        type: 'text',
        text: clean(label, 36),
        size: 'xs',
        color: theme.btnText,
        weight: 'bold',
        align: 'center'
      }
    ]
  };
}

function card({
  category = 'AREWARIN',
  badge = null,
  title,
  subtitle = '',
  themeName = 'purine',
  rows = [],
  totalRow = null,
  stats = [],
  metric = null,
  qrBlock = null,
  progress = null,
  schedule = null,
  callout = null,
  messageBody = null,
  extra = null,
  actionLabel = 'เปิดสมุดการเรียน',
  actionUrl = PORTAL_DEFAULT,
  secondaryAction = null,
  altText = null
}) {
  const theme = themeOf(themeName);
  const pillTheme = themeOf(badge?.theme || themeName);
  const statusLabel = clean(badge?.text || category, 24);

  // Floating top jewel bar (Left: AreWarin frosted crest, Right: role status pill)
  const topBar = {
    type: 'box',
    layout: 'horizontal',
    alignItems: 'center',
    justifyContent: 'space-between',
    contents: [
      {
        type: 'box',
        layout: 'horizontal',
        alignItems: 'center',
        spacing: 'xs',
        backgroundColor: '#FFFDF8D9',
        borderColor: '#E5CB8E',
        borderWidth: '1px',
        cornerRadius: '99px',
        paddingStart: '3px',
        paddingEnd: '8px',
        paddingTop: '2px',
        paddingBottom: '2px',
        flex: 0,
        contents: [
          {
            type: 'box',
            layout: 'vertical',
            width: '16px',
            height: '16px',
            cornerRadius: '99px',
            backgroundColor: WHITE,
            flex: 0,
            contents: [
              {
                type: 'image',
                url: LOGO_ICON_URL,
                size: 'full',
                aspectRatio: '1:1',
                aspectMode: 'cover'
              }
            ]
          },
          {
            type: 'text',
            text: 'AREWARIN',
            size: 'xxs',
            color: INK,
            weight: 'bold'
          }
        ]
      },
      {
        type: 'box',
        layout: 'vertical',
        cornerRadius: '99px',
        borderWidth: '1px',
        borderColor: pillTheme.pillBorder,
        paddingStart: '9px',
        paddingEnd: '9px',
        paddingTop: '3px',
        paddingBottom: '3px',
        flex: 0,
        background: {
          type: 'linearGradient',
          angle: '135deg',
          startColor: pillTheme.pillStart,
          endColor: pillTheme.pillEnd
        },
        contents: [
          {
            type: 'text',
            text: statusLabel,
            size: 'xxs',
            color: pillTheme.pillText,
            weight: 'bold'
          }
        ]
      }
    ]
  };

  // Open Celestial Artwork Window (96px keeps Serine + Halo + Sky Castle + Cute Cube Mascot 100% visible!)
  const artWindow = {
    type: 'box',
    layout: 'vertical',
    height: '96px',
    contents: [{ type: 'filler' }]
  };

  const bodyContents = [
    topBar,
    artWindow,
    {
      type: 'text',
      text: clean(title, 90),
      size: 'md',
      color: INK,
      weight: 'bold',
      wrap: true
    }
  ];

  if (subtitle) {
    bodyContents.push({
      type: 'text',
      text: clean(subtitle, 110),
      size: 'xxs',
      color: SUB,
      margin: 'xs',
      wrap: true
    });
  }

  bodyContents.push(starDivider('sm'));

  if (schedule) {
    bodyContents.push({
      type: 'box',
      layout: 'vertical',
      margin: 'sm',
      contents: [
        { type: 'text', text: clean(schedule.time, 80), size: 'md', color: '#143375', weight: 'bold', wrap: true },
        ...(schedule.topic
          ? [{ type: 'text', text: clean(schedule.topic, 120), size: 'xs', color: SUB, margin: 'xs', wrap: true }]
          : [])
      ]
    });
  }

  if (messageBody) {
    bodyContents.push({
      type: 'text',
      text: cleanMultiline(messageBody, 420),
      size: 'xs',
      color: INK,
      wrap: true,
      lineSpacing: '4px',
      margin: 'sm'
    });
  }

  if (stats.length) {
    bodyContents.push(openStatStrip(stats, theme));
  }

  if (metric) {
    bodyContents.push({
      type: 'box',
      layout: 'horizontal',
      alignItems: 'center',
      spacing: 'md',
      margin: 'sm',
      contents: [
        {
          type: 'box',
          layout: 'vertical',
          flex: 5,
          contents: [
            { type: 'text', text: clean(metric.label || 'ยอดสุทธิ', 40), size: 'xxs', color: MUTED, weight: 'bold' },
            {
              type: 'text',
              text: clean(metric.value || '0', 32),
              size: 'xl',
              color: metric.color || theme.metricColor,
              weight: 'bold',
              margin: 'xs'
            }
          ]
        },
        ...(metric.rightTitle || metric.note
          ? [
              {
                type: 'box',
                layout: 'vertical',
                width: '1px',
                height: '32px',
                backgroundColor: GOLD_LINE,
                flex: 0,
                contents: [{ type: 'filler' }]
              },
              {
                type: 'box',
                layout: 'vertical',
                flex: 6,
                contents: [
                  ...(metric.rightLabel
                    ? [{ type: 'text', text: clean(metric.rightLabel, 32), size: 'xxs', color: MUTED, weight: 'bold', align: 'end' }]
                    : []),
                  ...(metric.rightTitle
                    ? [{ type: 'text', text: clean(metric.rightTitle, 44), size: 'xs', color: INK, weight: 'bold', align: 'end', margin: 'xs', wrap: true }]
                    : []),
                  ...(metric.note
                    ? [{ type: 'text', text: clean(metric.note, 80), size: 'xxs', color: SUB, align: 'end', margin: 'xs', wrap: true }]
                    : [])
                ]
              }
            ]
          : [])
      ]
    });
  }

  if (qrBlock) {
    const qrBox = horizontalQrBlock(qrBlock);
    if (qrBox) bodyContents.push(qrBox);
  }

  if (progress) {
    bodyContents.push(progressBarBox({ ...progress, theme }));
  }

  if (rows.length || totalRow) {
    const rowItems = [];
    rows.slice(0, 4).forEach(([label, value, valueColor], idx) => {
      if (idx > 0) rowItems.push({ type: 'separator', color: GOLD_HAIR, margin: 'xs' });
      rowItems.push({ ...openInfoRow(label, value, valueColor || INK, false), margin: idx === 0 ? 'none' : 'xs' });
    });
    if (totalRow) {
      if (rowItems.length) rowItems.push({ type: 'separator', color: GOLD_LINE, margin: 'sm' });
      rowItems.push({
        ...openInfoRow(totalRow[0], totalRow[1], totalRow[2] || EMERALD, true),
        margin: rowItems.length ? 'sm' : 'none'
      });
    }
    bodyContents.push({
      type: 'box',
      layout: 'vertical',
      margin: 'sm',
      contents: rowItems
    });
  }

  if (callout) {
    const cTheme = themeOf(callout.theme || 'champagne');
    bodyContents.push({
      type: 'box',
      layout: 'vertical',
      margin: 'sm',
      backgroundColor: cTheme.softBg,
      borderColor: cTheme.softBorder,
      borderWidth: '1px',
      cornerRadius: '8px',
      paddingStart: '10px',
      paddingEnd: '10px',
      paddingTop: '7px',
      paddingBottom: '7px',
      contents: [
        ...(callout.title
          ? [{ type: 'text', text: clean(callout.title, 60), size: 'xxs', color: cTheme.calloutText, weight: 'bold', wrap: true }]
          : []),
        {
          type: 'text',
          text: clean(callout.text, 160),
          size: 'xxs',
          color: cTheme.calloutText,
          wrap: true,
          margin: callout.title ? 'xs' : 'none'
        }
      ]
    });
  }

  if (extra) {
    bodyContents.push({
      type: 'text',
      text: clean(extra, 140),
      size: 'xxs',
      color: MUTED,
      wrap: true,
      align: 'center',
      margin: 'sm'
    });
  }

  bodyContents.push(jewelCtaButton({ label: actionLabel, url: actionUrl, theme }));

  if (secondaryAction && optionalHttpsUrl(secondaryAction.url)) {
    bodyContents.push({
      type: 'text',
      text: `${clean(secondaryAction.label, 32)} ›`,
      size: 'xxs',
      color: '#173E9A',
      weight: 'bold',
      align: 'center',
      margin: 'sm',
      action: {
        type: 'uri',
        label: clean(secondaryAction.label, 36),
        uri: optionalHttpsUrl(secondaryAction.url)
      }
    });
  }

  // Delicate Imperial Golden Bottom Trim (adapts dynamically to every card height!)
  bodyContents.push({
    type: 'box',
    layout: 'horizontal',
    alignItems: 'center',
    spacing: 'sm',
    margin: 'md',
    contents: [
      {
        type: 'box',
        layout: 'vertical',
        flex: 1,
        height: '1px',
        backgroundColor: GOLD_HAIR,
        contents: [{ type: 'filler' }]
      },
      {
        type: 'text',
        text: '✦',
        size: 'xxs',
        color: GOLD,
        flex: 0
      },
      {
        type: 'box',
        layout: 'vertical',
        flex: 1,
        height: '1px',
        backgroundColor: GOLD_HAIR,
        contents: [{ type: 'filler' }]
      }
    ]
  });

  const contents = {
    type: 'bubble',
    size: 'mega',
    body: {
      type: 'box',
      layout: 'vertical',
      paddingAll: '0px',
      backgroundColor: SILK_BG,
      contents: [
        // Top-anchored seamless Full-Art Champagne Silk canvas (never crops Serine's halo at any height!)
        {
          type: 'image',
          url: CELESTIAL_SILK_URL,
          size: 'full',
          aspectRatio: '600:760',
          aspectMode: 'cover',
          position: 'absolute',
          offsetTop: '0px',
          offsetStart: '0px',
          offsetEnd: '0px'
        },
        {
          type: 'box',
          layout: 'vertical',
          paddingTop: '10px',
          paddingStart: '15px',
          paddingEnd: '15px',
          paddingBottom: '10px',
          contents: bodyContents
        }
      ]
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
    category: '✦ เชื่อมต่อแล้ว',
    themeName: 'purine',
    title: 'ผูกบัญชี LINE สำเร็จ',
    subtitle: `${student?.full_name || 'นักเรียน'} ✦ AreWarin Learning Space`,
    rows: [
      ['สถานะแจ้งเตือน', 'เปิดรับการ์ดอัตโนมัติ ✓', EMERALD],
      ['วันที่เชื่อมต่อ', fmtThaiDate(new Date().toISOString())]
    ],
    actionLabel: 'เปิดสมุดการเรียน',
    actionUrl: studentUrl,
    altText: `AreWarin Tutor: ผูกบัญชี LINE สำเร็จ (${student?.full_name || 'นักเรียน'})`
  });
}

function attendanceCard(summary, studentUrl) {
  const a = summary.attendance;
  const purchased = Number(summary.enrollment?.purchased_hours || 0);
  const isHourly = purchased >= 9000 || Number(summary.course?.default_hours || 0) >= 9000;
  const hourlyRate =
    purchased >= 10000
      ? Math.round((purchased - 10000) * 100) / 100
      : Number(summary.course?.price || 0);
  const remaining = Math.max(0, Number(summary.remaining || 0));
  const usedTotal = Math.max(0, Math.round((purchased - remaining) * 100) / 100);
  const sessionFee =
    isHourly && a.status === 'present' && hourlyRate > 0
      ? Math.round(Number(a.hours || 0) * hourlyRate * 100) / 100
      : 0;
  const unpaidFee =
    isHourly && hourlyRate > 0 ? Math.round(usedTotal * hourlyRate * 100) / 100 : 0;
  const remainPct =
    !isHourly && purchased > 0 ? Math.max(0, Math.min(100, Math.round((remaining / purchased) * 100))) : 0;

  const isPresent = a.status === 'present';
  const isExcused = a.status === 'excused';
  const isLow = !isHourly && remaining <= 4;

  const themeName = isPresent ? (isLow ? 'champagne' : 'purine') : isExcused ? 'champagne' : 'rose';
  const statusTitle = isPresent
    ? isHourly
      ? 'บันทึกเวลาเรียนเรียบร้อย'
      : 'อัปเดตชั่วโมงเรียนคงเหลือ'
    : isExcused
    ? 'บันทึกการลาเรียนแล้ว'
    : 'บันทึกสถานะขาดเรียนแล้ว';

  const pillText = isPresent
    ? isHourly
      ? `+${fmtNum(a.hours)} ชม. รายชั่วโมง`
      : 'เข้าเรียนแล้ว'
    : isExcused
    ? 'ลาเรียน (ไม่หักชม.)'
    : 'ขาดเรียน';

  const studentDisp = cleanPersonName(summary.student?.full_name) || 'นักเรียน';
  const courseDisp = summary.course?.name || 'คอร์สเรียน';
  const dateDisp = fmtLessonDate(a.lesson_date);

  const qrUrl =
    isHourly && isPresent && unpaidFee > 0
      ? `${PUBLIC_ORIGIN}/api/promptpay-qr?amount=${encodeURIComponent(unpaidFee.toFixed(2))}&id=${encodeURIComponent(PROMPTPAY_ID)}`
      : null;

  return card({
    category: pillText,
    themeName,
    title: statusTitle,
    subtitle: `${studentDisp} ✦ ${courseDisp} • ${dateDisp}`,
    badge: { text: pillText, theme: themeName },
    stats: isHourly
      ? [
          {
            label: hourlyRate > 0 ? `เรียนรอบนี้ (฿${fmtNum(hourlyRate)}/ชม.)` : 'เรียนรอบนี้',
            value:
              isPresent && sessionFee > 0
                ? `${fmtNum(a.hours)} ชม. · ฿${fmtNum(sessionFee)}`
                : `${fmtNum(a.hours)} ชม.`
          },
          {
            label: unpaidFee > 0 ? `ยอดทบรอชำระ (${fmtNum(usedTotal)} ชม.)` : 'สะสมรอชำระ',
            value: unpaidFee > 0 ? `฿${fmtNum(unpaidFee)}` : `${fmtNum(usedTotal)} ชม.`,
            highlight: true
          }
        ]
      : [
          {
            label: 'เรียนรอบนี้',
            value: `${fmtNum(a.hours)} ชม.`
          },
          {
            label: 'ชั่วโมงคงเหลือ',
            value: purchased ? `${fmtNum(remaining)} / ${fmtNum(purchased)} ชม.` : `${fmtNum(remaining)} ชม.`,
            color: isLow ? GOLD_DEEP : '#163E96',
            highlight: true
          }
        ],
    qrBlock: qrUrl
      ? {
          tag: 'พร้อมเพย์ · สแกนทันที',
          imageUrl: qrUrl,
          accountNo: PROMPTPAY_PRETTY,
          accountName: PROMPTPAY_NAME,
          caption: 'ยังไม่ชำระ ทบยอดอัตโนมัติ'
        }
      : null,
    progress:
      !isHourly && purchased
        ? {
            percent: remainPct,
            leftLabel: `คงเหลือ ${remainPct}%`,
            rightLabel: `${dateDisp} · ${clean(summary.session?.topic || courseDisp, 22)}`
          }
        : null,
    callout: isLow
      ? {
          theme: 'champagne',
          text: '⏳ คงเหลือไม่เกิน 4 ชม. แตะปุ่มด้านล่างเพื่อแจ้งต่อคอร์สได้เลยครับ'
        }
      : null,
    actionLabel: isLow
      ? 'ดูคอร์ส / แจ้งต่อคอร์ส'
      : qrUrl
      ? 'อัปโหลดสลิป / สมุดการเรียน'
      : 'ดูประวัติเข้าเรียนทั้งหมด',
    actionUrl: studentUrl,
    altText: isHourly
      ? `AreWarin Tutor: ${statusTitle} (${fmtNum(a.hours)} ชม.${sessionFee > 0 ? ` = ฿${fmtNum(sessionFee)}` : ''}) ยอดทบรอชำระ ${unpaidFee > 0 ? `฿${fmtNum(unpaidFee)} (${fmtNum(usedTotal)} ชม.)` : `${fmtNum(usedTotal)} ชม.`}`
      : `AreWarin Tutor: ${statusTitle} (${fmtNum(a.hours)} ชม.) คงเหลือ ${fmtNum(remaining)} ชม.`
  });
}

function classCard(session, kind, studentUrl, courseName = '') {
  const isCancel = kind === 'cancel';
  const isOneHour = kind === 'before_1hour';
  const isManual = kind === 'reminder';

  const themeName = isCancel ? 'rose' : isOneHour ? 'champagne' : 'indigo';
  const pillText = isCancel
    ? 'ยกเลิกคลาส'
    : isOneHour
    ? '✦ อีก 1 ชม. เริ่มเรียน'
    : '✦ เตรียมเข้าเรียน';

  const title = isCancel
    ? 'แจ้งยกเลิกคลาสเรียน'
    : isOneHour
    ? 'อีก 1 ชั่วโมงจะเริ่มเรียนแล้ว!'
    : isManual
    ? 'ถึงเวลาเรียนแล้ววันนี้!'
    : 'แจ้งเตือนคลาสเรียนวันพรุ่งนี้';

  const startClock = fmtThaiClock(session.starts_at);
  const endClock = session.ends_at ? fmtThaiClock(session.ends_at) : null;
  const timeRange = endClock ? `${startClock} – ${endClock} น.` : `${startClock} น.`;
  const dateShort = fmtThaiDateShort(session.starts_at);
  const meetingUrl = !isCancel ? optionalHttpsUrl(session.meeting_url) : null;

  return card({
    category: pillText,
    themeName,
    title,
    subtitle: `${courseName || 'AreWarin Tutor'} ✦ ${sessionKindLabel(session)}`,
    badge: { text: pillText, theme: themeName },
    schedule: {
      time: `${dateShort} · ${timeRange}`,
      topic: `หัวข้อ: ${session.topic || 'ตามตารางเรียน'}`
    },
    callout: isCancel
      ? {
          theme: 'rose',
          text: session.cancel_reason || 'ครูแจ้งยกเลิกคลาสนี้ โปรดตรวจสอบตารางเรียนล่าสุดในระบบ'
        }
      : null,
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
    category: '⏳ ชั่วโมงใกล้หมด',
    themeName: 'champagne',
    title: 'ชั่วโมงเรียนใกล้หมดแล้ว',
    subtitle: `${courseName || 'คอร์สเรียน'} ✦ คงเหลือไม่เกิน 4 ชม.`,
    badge: { text: '⏳ คงเหลือใกล้หมด', theme: 'champagne' },
    stats: [
      { label: 'คงเหลือปัจจุบัน', value: `${fmtNum(remain)} ชม.`, color: GOLD_DEEP, highlight: true },
      { label: 'แพ็กเกจทั้งหมด', value: total ? `${fmtNum(total)} ชม.` : 'อัปเดตล่าสุด' }
    ],
    progress: {
      percent: pct,
      leftLabel: `เหลือ ${pct}%`,
      rightLabel: 'แจ้งต่อคอร์สได้ทันที'
    },
    actionLabel: 'ต่อคอร์ส / ยุติคอร์ส',
    actionUrl: portalUrl,
    altText: `AreWarin Tutor: ชั่วโมงเรียนใกล้หมด (${courseName}) เหลือ ${fmtNum(remain)} ชม.`
  });
}

function buildReceiptUrl(invoice, studentName, opts = {}) {
  const cleanName = cleanPersonName(studentName);
  const idPart = String(invoice?.id || Date.now()).replace(/[^a-zA-Z0-9]/g, '').slice(0, 6).toUpperCase();
  const receiptNo = opts.receiptNo || `AW-REC-${idPart}`;
  const params = new URLSearchParams({
    no: receiptNo,
    student: cleanName || 'นักเรียน AreWarin Tutor',
    amount: String(Math.max(0, Math.round(Number(invoice?.amount || 0) * 100) / 100)),
    date: String(invoice?.due_date || new Date().toISOString().slice(0, 10))
  });
  if (opts.courseName) params.set('course', String(opts.courseName).slice(0, 80));
  if (Number(opts.settledHours || 0) > 0) params.set('hours', String(opts.settledHours));
  if (opts.note) params.set('note', String(opts.note).slice(0, 100));
  return { receiptNo, url: `${PUBLIC_ORIGIN}/receipt.html?${params.toString()}` };
}

function paymentConfirmationCard(invoice, studentName, studentUrl, opts = {}) {
  let cleanName = cleanPersonName(studentName);
  let portalUrl = studentUrl;
  if (!cleanName && typeof studentName === 'string' && /^https?:\/\//i.test(studentName) && !studentUrl) {
    portalUrl = studentName;
  }
  const amtNum = Math.max(0, Math.round(Number(invoice?.amount || 0) * 100) / 100);
  const { receiptNo, url: receiptUrl } = buildReceiptUrl(invoice, cleanName, opts);
  const settledHrs = Number(opts.settledHours || 0);
  const subParts = [cleanName || 'นักเรียน AreWarin', opts.courseName || 'ค่าเรียน'].filter(Boolean);

  return card({
    category: '✓ ชำระเรียบร้อย',
    themeName: 'emerald',
    title: 'ยืนยันรับชำระเงินแล้ว',
    subtitle: subParts.join(' ✦ '),
    badge: { text: '✓ ชำระเรียบร้อย', theme: 'emerald' },
    metric: {
      label: 'ยอดรับชำระ',
      value: `฿${fmtNum(amtNum)}`,
      color: EMERALD,
      rightLabel: 'สถานะ',
      rightTitle: settledHrs > 0 ? `ตัดยอด ${fmtNum(settledHrs)} ชม. แล้ว ✓` : 'ออกใบเสร็จแล้ว ✓',
      note: receiptNo
    },
    actionLabel: 'เปิดดูใบเสร็จรับเงิน ↗',
    actionUrl: receiptUrl,
    secondaryAction: { label: 'เปิดสมุดการเรียนของฉัน', url: safeUrl(portalUrl) },
    altText: `AreWarin Tutor: ยืนยันรับชำระค่าเรียน ฿${fmtNum(amtNum)} แล้ว (กดเปิดดูใบเสร็จ ${receiptNo})`
  });
}

function officialReceiptCard(invoice, studentName, studentUrl, opts = {}) {
  let cleanName = cleanPersonName(studentName);
  let portalUrl = studentUrl;
  if (!cleanName && typeof studentName === 'string' && /^https?:\/\//i.test(studentName) && !studentUrl) {
    portalUrl = studentName;
  }
  const amtNum = Math.max(0, Math.round(Number(invoice?.amount || 0) * 100) / 100);
  const { receiptNo, url: receiptUrl } = buildReceiptUrl(invoice, cleanName, opts);
  const settledHrs = Number(opts.settledHours || 0);
  const payerText = [cleanName || 'นักเรียน AreWarin', opts.courseName].filter(Boolean).join(' · ');

  return card({
    category: '✦ OFFICIAL RECEIPT',
    themeName: 'purine',
    title: 'ใบเสร็จรับเงินดิจิทัล',
    subtitle: `${PROMPTPAY_NAME} ✦ ${fmtLessonDate(invoice?.due_date)}`,
    badge: { text: '✦ OFFICIAL RECEIPT', theme: 'purine' },
    rows: [
      ['เลขที่ใบเสร็จ', receiptNo],
      ['ผู้เรียน', payerText],
      ...(settledHrs > 0 ? [['จำนวนชั่วโมง', `${fmtNum(settledHrs)} ชม.`]] : [])
    ],
    totalRow: ['ชำระครบถ้วนแล้ว', `฿${fmtNum(amtNum)}`, EMERALD],
    actionLabel: 'เปิดดู / บันทึกใบเสร็จ PNG',
    actionUrl: receiptUrl,
    secondaryAction: { label: 'เปิดสมุดการเรียน', url: safeUrl(portalUrl) },
    altText: `AreWarin Tutor: ใบเสร็จรับเงิน ${receiptNo} ยอด ฿${fmtNum(amtNum)}${cleanName ? ` (${cleanName})` : ''}`
  });
}

function invoiceCard(invoice, studentName, studentUrl, opts = {}) {
  if (invoice?.status === 'paid') {
    return opts.mode === 'confirm'
      ? paymentConfirmationCard(invoice, studentName, studentUrl, opts)
      : officialReceiptCard(invoice, studentName, studentUrl, opts);
  }
  let cleanName = cleanPersonName(studentName);
  let portalUrl = studentUrl;
  if (!cleanName && typeof studentName === 'string' && /^https?:\/\//i.test(studentName) && !studentUrl) {
    portalUrl = studentName;
  }
  const isOverdue =
    invoice.status === 'unpaid' && invoice.due_date && new Date(invoice.due_date + 'T23:59:59+07:00') < new Date();
  const themeName = isOverdue ? 'rose' : 'champagne';
  const amtNum = Math.max(0, Math.round(Number(invoice.amount || 0) * 100) / 100);
  const qrUrl = `${PUBLIC_ORIGIN}/api/promptpay-qr?amount=${encodeURIComponent(amtNum.toFixed(2))}&id=${encodeURIComponent(PROMPTPAY_ID)}`;
  const subParts = [cleanName || 'นักเรียน AreWarin', opts.courseName || 'รายการค่าเรียน'].filter(Boolean);

  return card({
    category: isOverdue ? '● เลยกำหนดชำระ' : 'รอชำระเงิน',
    themeName,
    title: isOverdue ? 'แจ้งเตือนค่าเรียนครบกำหนด' : 'แจ้งยอดค่าเรียนพร้อมเพย์',
    subtitle: subParts.join(' ✦ '),
    badge: { text: isOverdue ? '● เลยกำหนดชำระ' : 'รอชำระเงิน', theme: themeName },
    qrBlock: {
      large: true,
      tag: 'ยอดสุทธิพร้อมเพย์',
      priceText: `฿${fmtNum(amtNum)}`,
      imageUrl: qrUrl,
      accountNo: PROMPTPAY_PRETTY,
      accountName: PROMPTPAY_NAME,
      caption: `ครบกำหนด ${fmtLessonDate(invoice.due_date)}`
    },
    actionLabel: 'แจ้งโอนเงิน / แนบสลิป',
    actionUrl: portalUrl,
    altText: `AreWarin Tutor: แจ้งยอดค่าเรียนพร้อม QR ฿${fmtNum(amtNum)}${cleanName ? ` (${cleanName})` : ''}`
  });
}

function leaveStatusCard(leave, session, studentName, studentUrl) {
  const approved = leave.status === 'approved';
  const themeName = approved ? 'emerald' : 'rose';

  return card({
    category: approved ? '✓ รับทราบการลา' : '● ไม่อนุมัติลา',
    themeName,
    title: approved ? 'ครูรับทราบการแจ้งลาแล้ว' : 'คำร้องลาเรียนไม่ได้รับอนุมัติ',
    subtitle: `${cleanPersonName(studentName) || 'นักเรียน'} ✦ ${session?.topic || 'คลาสเรียน'}`,
    badge: { text: approved ? '✓ รับทราบการลา' : '● ไม่อนุมัติ', theme: themeName },
    rows: [
      ...(session?.starts_at ? [['วันเวลาเดิม', `${fmtThaiDateTime(session.starts_at)} น.`]] : []),
      ['เหตุผล', leave.reason || '–'],
      ['การหักชั่วโมง', approved ? 'ไม่หักชั่วโมง ✓' : 'ตามตารางเดิม', approved ? EMERALD : INK]
    ],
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
    category: approved ? '✦ รับเรื่องแล้ว' : 'อัปเดตคำขอ',
    themeName,
    title: approved
      ? isRenew
        ? 'ครูรับเรื่องขอต่อคอร์สแล้ว'
        : 'ครูรับเรื่องขอยุติคอร์สแล้ว'
      : 'อัปเดตสถานะคำขอคอร์ส',
    subtitle: `${cleanPersonName(studentName) || 'นักเรียน'} ✦ ${courseName || 'คอร์สเรียน'}`,
    badge: { text: approved ? '✦ รับเรื่องเรียบร้อย' : 'ปฏิเสธคำขอ', theme: themeName },
    rows: [
      ['คอร์สเรียน', courseName || '–'],
      ['ประเภท', isRenew ? 'ขอต่อคอร์สเรียน' : 'ขอยุติเมื่อจบคอร์ส']
    ],
    actionLabel: 'เปิดดูคอร์สของฉัน',
    actionUrl: studentUrl,
    altText: `AreWarin Tutor: อัปเดตคำขอ${isRenew ? 'ต่อคอร์ส' : 'ยุติคอร์ส'} (${courseName || ''})`
  });
}

function announcementCard(
  {
    title,
    body,
    category = '✦ ประกาศ',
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
    subtitle: subtitle || `AreWarin Tutor ✦ ${fmtThaiDate(new Date().toISOString())}`,
    badge: { text: category, theme: themeName },
    messageBody: body || 'มีข้อความใหม่จาก AreWarin Tutor',
    callout: highlight
      ? {
          theme: themeName === 'rose' ? 'rose' : 'champagne',
          text: `✦ ${highlight}`
        }
      : null,
    actionLabel: actionLabel || 'เปิดสมุดการเรียน',
    actionUrl: actionUrl || studentUrl,
    altText: `AreWarin Tutor: ${title || 'ประกาศใหม่'}`
  });
}

function testCard(studentUrl, themeName = 'purine') {
  return card({
    category: '✦ CHAMPAGNE SILK',
    themeName,
    title: 'ระบบแจ้งเตือนการ์ดพร้อมใช้งาน',
    subtitle: `AreWarin Tutor ✦ ${fmtThaiDateTime(new Date().toISOString())} น.`,
    badge: { text: '✦ เชื่อมต่อสมบูรณ์', theme: themeName },
    rows: [
      ['รูปแบบการ์ด', 'ผ้าไหมทองคำไร้กรอบ (Pocket)'],
      ['สถานะระบบ', 'พร้อมส่งอัตโนมัติ ✓', EMERALD]
    ],
    actionLabel: 'เปิดสมุดการเรียน',
    actionUrl: studentUrl,
    altText: 'AreWarin Tutor: ทดสอบการแจ้งเตือนแบบการ์ด'
  });
}

function parentReportCard({ studentName, monthLabel, attendRate, usedHours, remainHours, comment, studentUrl }) {
  return card({
    category: `✦ เข้าเรียน ${attendRate ?? 100}%`,
    themeName: 'champagne',
    title: `รายงานผลการเรียน ${monthLabel || 'ประจำเดือน'}`,
    subtitle: `${cleanPersonName(studentName) || 'นักเรียน'} ✦ AreWarin Tutor`,
    badge: { text: `✦ เข้าเรียน ${attendRate ?? 100}%`, theme: 'purine' },
    stats: [
      { label: 'เรียนไปแล้ว', value: `${fmtNum(usedHours)} ชม.` },
      { label: 'ชั่วโมงคงเหลือ', value: `${fmtNum(remainHours)} ชม.`, highlight: true }
    ],
    callout: {
      theme: 'champagne',
      text: comment || 'นักเรียนตั้งใจเรียน เข้าเรียนตรงเวลา และมีพัฒนาการที่ดีต่อเนื่อง'
    },
    actionLabel: 'เปิดดูรายละเอียดทั้งหมด',
    actionUrl: studentUrl,
    altText: `AreWarin Tutor: รายงานผลการเรียน ${monthLabel || ''} (${studentName || 'นักเรียน'})`
  });
}

function registrationSubmittedCard({ registration, studentUrl }) {
  const fullName = `${registration?.first_name || ''} ${registration?.last_name || ''}`.trim();
  const displayName = registration?.nickname
    ? `น้อง${registration.nickname} (${fullName})`
    : fullName || 'นักเรียนใหม่';

  return card({
    category: '⏳ รอครูอนุมัติ',
    themeName: 'champagne',
    title: 'สมัครสำเร็จ · รอครูอนุมัติ',
    subtitle: `${displayName} ✦ ได้รับข้อมูลเรียบร้อยแล้ว`,
    badge: { text: '⏳ รอครูตรวจสอบ', theme: 'champagne' },
    rows: [
      ['ระดับชั้น', registration?.grade_level || '—'],
      ['โรงเรียน', registration?.school || '—'],
      ['สถานะ', 'รอครูพี่อาร์อนุมัติ', GOLD_DEEP]
    ],
    actionLabel: 'เช็กสถานะการอนุมัติ',
    actionUrl: studentUrl,
    altText: `AreWarin Tutor: สมัครสำเร็จ รอครูอนุมัติ (${displayName})`
  });
}

function registrationApprovedCard({ student, courseName, purchasedHours, firstSession, welcomeNote, studentUrl }) {
  const displayName = student?.nickname
    ? `น้อง${student.nickname} (${student.full_name || ''})`
    : student?.full_name || 'นักเรียนใหม่';
  const rows = [['รหัสนักเรียน', student?.student_code || '—']];
  if (courseName) {
    rows.push(['คอร์สที่อนุมัติ', `${courseName}${purchasedHours ? ` (${fmtNum(purchasedHours)} ชม.)` : ''}`]);
  }
  if (firstSession?.starts_at) {
    rows.push(['เรียนครั้งแรก', `${fmtThaiDateTime(firstSession.starts_at)} น.`]);
  }

  return card({
    category: '✓ ยินดีต้อนรับ',
    themeName: 'emerald',
    title: 'อนุมัติการลงทะเบียนแล้ว!',
    subtitle: `${displayName} ✦ พร้อมเข้าใช้งานสมุดการเรียน`,
    badge: { text: '✓ ครูอนุมัติแล้ว', theme: 'emerald' },
    rows,
    callout: welcomeNote ? { theme: 'champagne', text: welcomeNote } : null,
    actionLabel: 'เปิดสมุดการเรียนของฉัน ↗',
    actionUrl: studentUrl,
    altText: `AreWarin Tutor: อนุมัติการลงทะเบียนแล้ว (${displayName})`
  });
}

function registrationRejectedCard({ nickname, reason, studentUrl }) {
  return card({
    category: 'ตรวจสอบข้อมูล',
    themeName: 'rose',
    title: 'กรุณาตรวจสอบข้อมูลลงทะเบียน',
    subtitle: nickname ? `น้อง${nickname} ✦ AreWarin Tutor` : 'AreWarin Tutor',
    badge: { text: 'ยังไม่ผ่านอนุมัติ', theme: 'rose' },
    callout: {
      theme: 'rose',
      text: reason || 'กรุณาตรวจสอบข้อมูลส่วนตัวหรือรูปถ่ายแล้วส่งลงทะเบียนใหม่อีกครั้งครับ'
    },
    actionLabel: 'แก้ไขและส่งข้อมูลใหม่',
    actionUrl: studentUrl,
    altText: 'AreWarin Tutor: กรุณาตรวจสอบข้อมูลการลงทะเบียนใหม่'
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
  paymentConfirmationCard,
  officialReceiptCard,
  buildReceiptUrl,
  leaveStatusCard,
  courseRequestCard,
  announcementCard,
  testCard,
  parentReportCard,
  registrationSubmittedCard,
  registrationApprovedCard,
  registrationRejectedCard
};
