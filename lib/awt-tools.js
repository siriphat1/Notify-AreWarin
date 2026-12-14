/* ==========================================================================
   AreWarin Tutor — Zero-Dependency Browser & Node Utilities
   - Real Thai PromptPay EMVCo QR Payload Generator (CRC-16/CCITT-FALSE)
   - Pure-JS ISO/IEC 18004 QR Code Matrix & Crisp SVG Renderer (V1–V6, ECC-M)
   - High-Res Parent Progress Report Card PNG Generator (Canvas)
   - Scholar Badges, Flashcards, Quick Quiz, Study Vault & PWA Helper
   ========================================================================== */
(function (root, factory) {
  const api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  if (typeof window !== 'undefined') window.AWT_TOOLS = api;
})(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  'use strict';

  // -------------------------------------------------------------------------
  // 1. Thai PromptPay EMVCo Payload Generator (Standard BOT / EMVCo MPM)
  // -------------------------------------------------------------------------
  function tlv(tag, val) {
    const s = String(val ?? '');
    return tag + String(s.length).padStart(2, '0') + s;
  }

  function crc16Ccitt(str) {
    let crc = 0xffff;
    for (let i = 0; i < str.length; i++) {
      crc ^= str.charCodeAt(i) << 8;
      for (let b = 0; b < 8; b++) {
        crc = crc & 0x8000 ? ((crc << 1) ^ 0x1021) & 0xffff : (crc << 1) & 0xffff;
      }
    }
    return crc.toString(16).toUpperCase().padStart(4, '0');
  }

  function formatPromptPayTarget(raw) {
    const digits = String(raw || '').replace(/\D/g, '');
    if (digits.length === 13) return { subTag: '02', value: digits };
    if (digits.length >= 15) return { subTag: '03', value: digits.slice(0, 15) };
    // Thai mobile: 0812345678 -> 0066812345678
    const m = digits.startsWith('66') ? digits : digits.replace(/^0/, '66');
    return { subTag: '01', value: '00' + m };
  }

  function promptPayPayload(targetId, amount) {
    const target = formatPromptPayTarget(targetId || '1901001151577');
    const amt = Number(amount || 0);
    const merchantInfo = tlv('00', 'A000000677010111') + tlv(target.subTag, target.value);
    const parts = [
      tlv('00', '01'), // Payload Format Indicator
      tlv('01', amt > 0 ? '12' : '11'), // 12 = Dynamic (with amount), 11 = Static
      tlv('29', merchantInfo),
      tlv('53', '764'), // THB
      ...(amt > 0 ? [tlv('54', amt.toFixed(2))] : []),
      tlv('58', 'TH')
    ];
    const body = parts.join('') + '6304';
    return body + crc16Ccitt(body);
  }

  // -------------------------------------------------------------------------
  // 2. Pure-JS ISO/IEC 18004 QR Code Encoder (V1–V9, ECC Level M & Level H)
  //    Level H (30% recovery) enables a centered AreWarin Logo with 100% scan reliability
  // -------------------------------------------------------------------------
  const QR_SPEC_M = [
    null,
    { v: 1, n: 21, g1: [1, 16], g2: [0, 0], ec: 10, dc: 16, align: [] },
    { v: 2, n: 25, g1: [1, 28], g2: [0, 0], ec: 16, dc: 28, align: [6, 18] },
    { v: 3, n: 29, g1: [1, 44], g2: [0, 0], ec: 26, dc: 44, align: [6, 22] },
    { v: 4, n: 33, g1: [2, 32], g2: [0, 0], ec: 18, dc: 64, align: [6, 26] },
    { v: 5, n: 37, g1: [2, 43], g2: [0, 0], ec: 24, dc: 86, align: [6, 30] },
    { v: 6, n: 41, g1: [4, 27], g2: [0, 0], ec: 16, dc: 108, align: [6, 34] }
  ];
  const QR_SPEC_H = [
    null,
    { v: 1, n: 21, g1: [1, 9], g2: [0, 0], ec: 17, dc: 9, align: [] },
    { v: 2, n: 25, g1: [1, 16], g2: [0, 0], ec: 28, dc: 16, align: [6, 18] },
    { v: 3, n: 29, g1: [2, 13], g2: [0, 0], ec: 22, dc: 26, align: [6, 22] },
    { v: 4, n: 33, g1: [4, 9], g2: [0, 0], ec: 16, dc: 36, align: [6, 26] },
    { v: 5, n: 37, g1: [2, 11], g2: [2, 12], ec: 22, dc: 46, align: [6, 30] },
    { v: 6, n: 41, g1: [4, 15], g2: [0, 0], ec: 28, dc: 60, align: [6, 34] },
    { v: 7, n: 45, g1: [4, 13], g2: [1, 14], ec: 26, dc: 66, align: [6, 22, 38] },
    { v: 8, n: 49, g1: [4, 14], g2: [2, 15], ec: 26, dc: 86, align: [6, 24, 42] },
    { v: 9, n: 53, g1: [4, 12], g2: [4, 13], ec: 24, dc: 100, align: [6, 26, 46] }
  ];

  // GF(256) with primitive polynomial 0x11d
  const GF_EXP = new Uint8Array(512);
  const GF_LOG = new Uint8Array(256);
  (() => {
    let x = 1;
    for (let i = 0; i < 255; i++) {
      GF_EXP[i] = x;
      GF_LOG[x] = i;
      x <<= 1;
      if (x & 0x100) x ^= 0x11d;
    }
    for (let i = 255; i < 512; i++) GF_EXP[i] = GF_EXP[i - 255];
  })();

  function gfMul(a, b) {
    return a === 0 || b === 0 ? 0 : GF_EXP[GF_LOG[a] + GF_LOG[b]];
  }

  function rsGenerator(deg) {
    let poly = [1];
    for (let i = 0; i < deg; i++) {
      const next = new Array(poly.length + 1).fill(0);
      const factor = GF_EXP[i];
      for (let j = 0; j < poly.length; j++) {
        next[j] ^= poly[j];
        next[j + 1] ^= gfMul(poly[j], factor);
      }
      poly = next;
    }
    return poly;
  }

  function rsRemainder(data, ecLen) {
    const gen = rsGenerator(ecLen);
    const res = new Uint8Array(ecLen);
    for (let i = 0; i < data.length; i++) {
      const factor = data[i] ^ res[0];
      for (let j = 0; j < ecLen - 1; j++) res[j] = res[j + 1] ^ gfMul(gen[j + 1], factor);
      res[ecLen - 1] = gfMul(gen[ecLen], factor);
    }
    return res;
  }

  function utf8Bytes(str) {
    if (typeof TextEncoder !== 'undefined') return Array.from(new TextEncoder().encode(str));
    const out = [];
    for (let i = 0; i < str.length; i++) {
      const c = str.charCodeAt(i);
      if (c < 0x80) out.push(c);
      else if (c < 0x800) out.push(0xc0 | (c >> 6), 0x80 | (c & 0x3f));
      else out.push(0xe0 | (c >> 12), 0x80 | ((c >> 6) & 0x3f), 0x80 | (c & 0x3f));
    }
    return out;
  }

  function encodeQrMatrix(text, ecLevel = 'M') {
    const bytes = utf8Bytes(String(text || ''));
    const useH = String(ecLevel || 'M').toUpperCase() === 'H';
    const table = useH ? QR_SPEC_H : QR_SPEC_M;
    let spec = null;
    for (let v = 1; v < table.length; v++) {
      if (bytes.length + 2 <= table[v].dc) {
        spec = table[v];
        break;
      }
    }
    if (!spec) throw new Error('QR payload exceeds max supported length');

    // Build bitstream: Mode 0100 (byte) + 8-bit length + data + terminator + pad
    const bits = [];
    const pushBits = (val, len) => {
      for (let i = len - 1; i >= 0; i--) bits.push((val >> i) & 1);
    };
    pushBits(0b0100, 4);
    pushBits(bytes.length, 8);
    bytes.forEach((b) => pushBits(b, 8));
    const maxBits = spec.dc * 8;
    for (let i = 0; i < 4 && bits.length < maxBits; i++) bits.push(0);
    while (bits.length % 8 !== 0) bits.push(0);
    const dataCw = [];
    for (let i = 0; i < bits.length; i += 8) {
      let b = 0;
      for (let j = 0; j < 8; j++) b = (b << 1) | bits[i + j];
      dataCw.push(b);
    }
    const padBytes = [0xec, 0x11];
    let pIdx = 0;
    while (dataCw.length < spec.dc) dataCw.push(padBytes[pIdx++ % 2]);

    // Split into 1 or 2 groups & compute RS ECC
    const dBlocks = [];
    const eBlocks = [];
    let offset = 0;
    const blockSizes = [
      ...Array(spec.g1[0]).fill(spec.g1[1]),
      ...Array(spec.g2[0]).fill(spec.g2[1])
    ];
    for (const bs of blockSizes) {
      const slice = dataCw.slice(offset, offset + bs);
      offset += bs;
      dBlocks.push(slice);
      eBlocks.push(rsRemainder(slice, spec.ec));
    }
    const maxBlockLen = Math.max(...blockSizes);
    const finalCw = [];
    for (let i = 0; i < maxBlockLen; i++) {
      for (let b = 0; b < dBlocks.length; b++) {
        if (i < dBlocks[b].length) finalCw.push(dBlocks[b][i]);
      }
    }
    for (let i = 0; i < spec.ec; i++) {
      for (let b = 0; b < eBlocks.length; b++) finalCw.push(eBlocks[b][i]);
    }

    // Allocate matrix (-1 = empty, 0 = white, 1 = dark) & function mask
    const n = spec.n;
    const mat = Array.from({ length: n }, () => new Int8Array(n).fill(-1));
    const isFunc = Array.from({ length: n }, () => new Uint8Array(n));
    const setMod = (r, c, dark, fn = true) => {
      if (r < 0 || c < 0 || r >= n || c >= n) return;
      mat[r][c] = dark ? 1 : 0;
      if (fn) isFunc[r][c] = 1;
    };

    // Finder patterns + separators
    const drawFinder = (tr, tc) => {
      for (let dr = -1; dr <= 7; dr++) {
        for (let dc = -1; dc <= 7; dc++) {
          const r = tr + dr, c = tc + dc;
          if (r < 0 || c < 0 || r >= n || c >= n) continue;
          const in7 = dr >= 0 && dr <= 6 && dc >= 0 && dc <= 6;
          const border = dr === 0 || dr === 6 || dc === 0 || dc === 6;
          const core = dr >= 2 && dr <= 4 && dc >= 2 && dc <= 4;
          setMod(r, c, in7 && (border || core), true);
        }
      }
    };
    drawFinder(0, 0);
    drawFinder(0, n - 7);
    drawFinder(n - 7, 0);

    // Timing patterns
    for (let i = 8; i < n - 8; i++) {
      setMod(6, i, i % 2 === 0, true);
      setMod(i, 6, i % 2 === 0, true);
    }

    // Alignment patterns
    for (const ar of spec.align) {
      for (const ac of spec.align) {
        if ((ar === 6 && ac === 6) || (ar === 6 && ac === n - 7) || (ar === n - 7 && ac === 6)) continue;
        for (let dr = -2; dr <= 2; dr++) {
          for (let dc = -2; dc <= 2; dc++) {
            const dist = Math.max(Math.abs(dr), Math.abs(dc));
            setMod(ar + dr, ac + dc, dist === 0 || dist === 2, true);
          }
        }
      }
    }

    // Dark module & reserve format info strips
    setMod(n - 8, 8, true, true);
    for (let i = 0; i < 9; i++) {
      if (i !== 6) {
        isFunc[8][i] = 1;
        isFunc[i][8] = 1;
      }
    }
    for (let i = 0; i < 8; i++) {
      isFunc[8][n - 1 - i] = 1;
      isFunc[n - 1 - i][8] = 1;
    }

    // Version info for Version 7+ (BCH 18,6 with generator 0x1F25)
    if (spec.v >= 7) {
      let vRem = spec.v << 12;
      for (let i = 17; i >= 12; i--) if ((vRem >> i) & 1) vRem ^= 0x1f25 << (i - 12);
      const vBits = (spec.v << 12) | vRem;
      for (let i = 0; i < 18; i++) {
        const bit = (vBits >> i) & 1;
        const a = Math.floor(i / 3);
        const b = n - 11 + (i % 3);
        setMod(a, b, bit === 1, true);
        setMod(b, a, bit === 1, true);
      }
    }

    // Place data bits in upward/downward 2-column zigzag
    const stream = [];
    for (const cw of finalCw) for (let b = 7; b >= 0; b--) stream.push((cw >> b) & 1);
    let bitIdx = 0;
    let upward = true;
    for (let col = n - 1; col >= 1; col -= 2) {
      if (col === 6) col = 5;
      for (let i = 0; i < n; i++) {
        const r = upward ? n - 1 - i : i;
        for (let dx = 0; dx < 2; dx++) {
          const c = col - dx;
          if (!isFunc[r][c]) {
            mat[r][c] = bitIdx < stream.length ? stream[bitIdx++] : 0;
          }
        }
      }
      upward = !upward;
    }

    // Apply Mask 0: (r + c) % 2 === 0, and write Format Info (ECC-M = 00, ECC-H = 10)
    const maskId = 0;
    for (let r = 0; r < n; r++) {
      for (let c = 0; c < n; c++) {
        if (!isFunc[r][c] && (r + c) % 2 === 0) mat[r][c] ^= 1;
      }
    }

    const ecBits = useH ? 0b10 : 0b00;
    const fmtData = (ecBits << 3) | maskId;
    let rem = fmtData << 10;
    for (let i = 14; i >= 10; i--) if ((rem >> i) & 1) rem ^= 0x537 << (i - 10);
    const fmt = ((fmtData << 10) | rem) ^ 0x5412;

    const fmtPos1 = [
      [8, 0], [8, 1], [8, 2], [8, 3], [8, 4], [8, 5], [8, 7], [8, 8],
      [7, 8], [5, 8], [4, 8], [3, 8], [2, 8], [1, 8], [0, 8]
    ];
    const fmtPos2 = [
      [n - 1, 8], [n - 2, 8], [n - 3, 8], [n - 4, 8], [n - 5, 8], [n - 6, 8], [n - 7, 8],
      [8, n - 8], [8, n - 7], [8, n - 6], [8, n - 5], [8, n - 4], [8, n - 3], [8, n - 2], [8, n - 1]
    ];
    for (let i = 0; i < 15; i++) {
      const bit = (fmt >> (14 - i)) & 1;
      const [r1, c1] = fmtPos1[i];
      const [r2, c2] = fmtPos2[i];
      mat[r1][c1] = bit;
      mat[r2][c2] = bit;
    }
    return mat;
  }

  function renderQrSvg(text, opts = {}) {
    const withLogo = Boolean(opts.logoUrl);
    const mat = encodeQrMatrix(text, opts.ecLevel || (withLogo ? 'H' : 'M'));
    const n = mat.length;
    const quiet = opts.quiet ?? 2;
    const size = opts.size || 200;
    const fg = opts.fg || '#192c49';
    const bg = opts.bg || '#ffffff';
    const total = n + quiet * 2;
    const center = total / 2;
    const clearRadius = withLogo ? n * 0.125 : 0;
    let d = '';
    for (let r = 0; r < n; r++) {
      for (let c = 0; c < n; c++) {
        if (mat[r][c] !== 1) continue;
        if (withLogo) {
          const dx = c + quiet + 0.5 - center;
          const dy = r + quiet + 0.5 - center;
          if (dx * dx + dy * dy < clearRadius * clearRadius) continue;
        }
        d += `M${c + quiet},${r + quiet}h1v1h-1z`;
      }
    }
    let logoSvg = '';
    if (withLogo) {
      const ringR = n * 0.128;
      const imgR = n * 0.108;
      const clipId = 'qrLogoClip_' + Math.random().toString(36).slice(2, 8);
      const safeLogo = String(opts.logoUrl).replace(/["'<>]/g, '');
      logoSvg = `<defs><clipPath id="${clipId}"><circle cx="${center}" cy="${center}" r="${imgR}"/></clipPath></defs><circle cx="${center}" cy="${center}" r="${ringR}" fill="#ffffff" stroke="#e5b961" stroke-width="${(total * 0.011).toFixed(2)}"/><image href="${safeLogo}" x="${center - imgR}" y="${center - imgR}" width="${imgR * 2}" height="${imgR * 2}" clip-path="url(#${clipId})" preserveAspectRatio="xMidYMid slice"/>`;
    }
    return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${total} ${total}" width="${size}" height="${size}" shape-rendering="crispEdges" role="img" aria-label="QR Code"><rect width="${total}" height="${total}" fill="${bg}" rx="1.2"/><path d="${d}" fill="${fg}"/>${logoSvg}</svg>`;
  }

  function downloadQrPng(svgMarkup, title, subtitle, filename = 'arewarin-promptpay-qr.png') {
    const canvas = document.createElement('canvas');
    canvas.width = 720;
    canvas.height = 920;
    const ctx = canvas.getContext('2d');

    const grad = ctx.createLinearGradient(0, 0, 720, 920);
    grad.addColorStop(0, '#dbeeff');
    grad.addColorStop(0.55, '#fbfdff');
    grad.addColorStop(1, '#fbf0da');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 720, 920);

    // Header band
    const hGrad = ctx.createLinearGradient(0, 0, 720, 150);
    hGrad.addColorStop(0, '#122e66');
    hGrad.addColorStop(1, '#3176df');
    ctx.fillStyle = hGrad;
    ctx.fillRect(0, 0, 720, 148);
    ctx.fillStyle = '#e5b961';
    ctx.fillRect(0, 148, 720, 6);

    ctx.fillStyle = '#ffffff';
    ctx.font = '700 32px Prompt, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('✦ กวดวิชาชีววิทยา อาวริน · PromptPay', 360, 72);
    ctx.font = '500 22px sans-serif';
    ctx.fillStyle = '#eaf4ff';
    ctx.fillText(title || 'สแกนจ่ายค่าเรียน', 360, 114);

    // Card frame for QR
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.roundRect(110, 200, 500, 500, 32);
    ctx.fill();
    ctx.strokeStyle = '#e5b961';
    ctx.lineWidth = 3;
    ctx.stroke();

    const finish = () => {
      ctx.fillStyle = '#192c49';
      ctx.font = '700 28px Prompt, sans-serif';
      ctx.fillText(subtitle || '', 360, 772);
      ctx.fillStyle = '#5d799c';
      ctx.font = '500 20px sans-serif';
      ctx.fillText('สแกนผ่านแอปธนาคารใดก็ได้ แล้วอัปโหลดสลิปในสมุดการเรียน', 360, 822);

      const a = document.createElement('a');
      a.href = canvas.toDataURL('image/png');
      a.download = filename;
      a.click();
    };

    const drawLogoBadge = () => {
      const logo = new Image();
      logo.crossOrigin = 'anonymous';
      logo.onload = () => {
        ctx.save();
        ctx.beginPath();
        ctx.arc(360, 450, 56, 0, Math.PI * 2);
        ctx.fillStyle = '#ffffff';
        ctx.fill();
        ctx.lineWidth = 5;
        ctx.strokeStyle = '#e5b961';
        ctx.stroke();
        ctx.beginPath();
        ctx.arc(360, 450, 48, 0, Math.PI * 2);
        ctx.clip();
        ctx.drawImage(logo, 312, 402, 96, 96);
        ctx.restore();
        finish();
      };
      logo.onerror = () => finish();
      logo.src = './assets/icon-192.png';
    };

    // Strip external <image> inside SVG before Blob rasterization (browsers block external image inside SVG data URI), then draw crisp logo directly onto Canvas
    const cleanSvg = String(svgMarkup || '').replace(/<image[^>]*\/>/g, '');
    const img = new Image();
    const blob = new Blob([cleanSvg], { type: 'image/svg+xml;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    img.onload = () => {
      ctx.drawImage(img, 140, 230, 440, 440);
      URL.revokeObjectURL(url);
      drawLogoBadge();
    };
    img.onerror = () => {
      URL.revokeObjectURL(url);
      drawLogoBadge();
    };
    img.src = url;
  }

  // -------------------------------------------------------------------------
  // 3. Monthly Parent Progress Report Card PNG Generator
  // -------------------------------------------------------------------------
  function downloadParentReportPng(info = {}) {
    const canvas = document.createElement('canvas');
    canvas.width = 1080;
    canvas.height = 1350;
    const ctx = canvas.getContext('2d');

    const bg = ctx.createLinearGradient(0, 0, 1080, 1350);
    bg.addColorStop(0, '#cfe6ff');
    bg.addColorStop(0.5, '#f9fcff');
    bg.addColorStop(1, '#faedd4');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, 1080, 1350);

    // Top Luxury Banner
    const hdr = ctx.createLinearGradient(0, 0, 1080, 310);
    hdr.addColorStop(0, '#1e55b0');
    hdr.addColorStop(0.6, '#4b99f5');
    hdr.addColorStop(1, '#d9a74c');
    ctx.fillStyle = hdr;
    ctx.fillRect(0, 0, 1080, 300);
    ctx.fillStyle = '#f2d592';
    ctx.fillRect(0, 300, 1080, 8);

    ctx.fillStyle = '#fff5dc';
    ctx.font = '700 26px sans-serif';
    ctx.fillText('✦ AREWARIN TUTOR · MONTHLY PROGRESS REPORT', 72, 92);

    ctx.fillStyle = '#ffffff';
    ctx.font = '700 54px Prompt, sans-serif';
    ctx.fillText(info.studentName || 'นักเรียน AreWarin', 72, 174);

    ctx.fillStyle = '#eaf4ff';
    ctx.font = '500 28px sans-serif';
    ctx.fillText(`รหัสนักเรียน: ${info.studentCode || '–'}   ·   ประจำเดือน ${info.monthLabel || ''}`, 72, 232);

    // White Pearl Main Card
    ctx.fillStyle = 'rgba(255,255,255,0.94)';
    ctx.beginPath();
    ctx.roundRect(64, 356, 952, 880, 40);
    ctx.fill();
    ctx.strokeStyle = 'rgba(212,168,86,0.55)';
    ctx.lineWidth = 3;
    ctx.stroke();

    // 3 Metric Boxes
    const stats = [
      { label: 'อัตราเข้าเรียน', val: `${info.attendRate ?? 100}%`, color: '#0f766e', bg: '#e6f7f1' },
      { label: 'เรียนสะสมแล้ว', val: `${info.usedHours ?? 0} ชม.`, color: '#1e55b0', bg: '#e8f4ff' },
      { label: 'ชั่วโมงคงเหลือ', val: `${info.remainHours ?? 0} ชม.`, color: '#96661c', bg: '#fdf5e1' }
    ];
    stats.forEach((st, i) => {
      const x = 104 + i * 300;
      ctx.fillStyle = st.bg;
      ctx.beginPath();
      ctx.roundRect(x, 406, 272, 174, 26);
      ctx.fill();
      ctx.fillStyle = '#5d799c';
      ctx.font = '600 24px sans-serif';
      ctx.fillText(st.label, x + 28, 464);
      ctx.fillStyle = st.color;
      ctx.font = '700 48px Prompt, sans-serif';
      ctx.fillText(st.val, x + 28, 536);
    });

    // Courses Section
    ctx.fillStyle = '#192c49';
    ctx.font = '700 32px Prompt, sans-serif';
    ctx.fillText('✦ สรุปคอร์สที่กำลังเรียน', 104, 660);

    const courses = (info.courses || []).slice(0, 3);
    courses.forEach((c, idx) => {
      const y = 696 + idx * 96;
      ctx.fillStyle = '#f5faff';
      ctx.beginPath();
      ctx.roundRect(104, y, 872, 78, 20);
      ctx.fill();
      ctx.fillStyle = '#192c49';
      ctx.font = '600 26px sans-serif';
      ctx.fillText(String(c.name || 'คอร์สเรียน').slice(0, 36), 132, y + 48);
      ctx.fillStyle = '#1e55b0';
      ctx.font = '700 26px Prompt, sans-serif';
      ctx.textAlign = 'right';
      ctx.fillText(`เหลือ ${c.remain} / ${c.purchased} ชม.`, 948, y + 48);
      ctx.textAlign = 'left';
    });

    // Badges & Comment Box
    const noteY = 998;
    ctx.fillStyle = '#fdf8eb';
    ctx.beginPath();
    ctx.roundRect(104, noteY, 872, 186, 26);
    ctx.fill();
    ctx.strokeStyle = 'rgba(212,168,86,0.5)';
    ctx.lineWidth = 2;
    ctx.stroke();

    ctx.fillStyle = '#96661c';
    ctx.font = '700 26px Prompt, sans-serif';
    ctx.fillText('✦ เหรียญความขยัน & ความเห็นจากสถาบัน', 136, noteY + 52);

    ctx.fillStyle = '#192c49';
    ctx.font = '600 24px sans-serif';
    const badgeLine = (info.badges || []).map((b) => `${b.icon} ${b.title}`).join('   ');
    ctx.fillText(badgeLine || '✦ นักเรียนตั้งใจเรียนอย่างสม่ำเสมอ', 136, noteY + 102);

    ctx.fillStyle = '#365278';
    ctx.font = '500 22px sans-serif';
    ctx.fillText(String(info.comment || 'เข้าเรียนตรงเวลาและมีพัฒนาการที่ดีต่อเนื่อง').slice(0, 62), 136, noteY + 148);

    // Footer
    ctx.fillStyle = '#5d799c';
    ctx.font = '500 22px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('ออกรายงานอัตโนมัติโดย AreWarin Tutor OS', 540, 1296);

    const a = document.createElement('a');
    a.href = canvas.toDataURL('image/png');
    a.download = `arewarin-report-${info.studentCode || 'student'}.png`;
    a.click();
  }

  // -------------------------------------------------------------------------
  // 4. Scholar Badges, Flashcards, Quick Quiz, Study Vault & Makeup Slots
  // -------------------------------------------------------------------------
  function computeBadges({ attendRate = 0, presentCount = 0, focusMins = 0, quizBest = 0, hasNoAbsent = true } = {}) {
    return [
      { id: 'streak', icon: '✦', title: 'เข้าเรียนสม่ำเสมอ', desc: `อัตราเข้าเรียน ${attendRate}%`, unlocked: attendRate >= 80 && presentCount >= 1 },
      { id: 'focus', icon: '⏱', title: 'นักโฟกัสยอดเยี่ยม', desc: `ทบทวน ${focusMins} นาที`, unlocked: focusMins >= 25 },
      { id: 'quiz', icon: '🏆', title: 'พิชิตควิซก่อนเรียน', desc: quizBest ? `คะแนนสูงสุด ${quizBest}/5` : 'ทำควิซให้ได้ ≥ 4/5', unlocked: quizBest >= 4 },
      { id: 'perfect', icon: '★', title: 'ไม่เคยขาดเรียน', desc: 'มีวินัยดีเยี่ยม', unlocked: hasNoAbsent && presentCount >= 2 }
    ];
  }

  const DEFAULT_FLASHCARDS = [
    { id: 'fc1', tag: 'พันธุศาสตร์', front: 'DNA กับ RNA ต่างกันที่น้ำตาลและเบสตัวใด?', back: 'DNA ใช้น้ำตาล Deoxyribose กับเบส A, T, C, G ส่วน RNA ใช้น้ำตาล Ribose กับเบส A, U, C, G' },
    { id: 'fc2', tag: 'การแบ่งเซลล์', front: 'Crossing Over เกิดในระยะใดของ Meiosis?', back: 'ระยะ Prophase I (Pachytene) ช่วยเพิ่มความหลากหลายทางพันธุกรรม' },
    { id: 'fc3', tag: 'เซลล์', front: 'ออร์แกเนลล์ใดมีเยื่อหุ้ม 2 ชั้นและมี DNA ของตนเอง?', back: 'Mitochondria และ Chloroplast (ตามทฤษฎี Endosymbiosis)' },
    { id: 'fc4', tag: 'ภูมิคุ้มกัน', front: 'B-Cell ที่เจริญเต็มที่เพื่อสร้าง Antibody เรียกว่าอะไร?', back: 'Plasma Cell ส่วนเซลล์ที่จดจำเชื้อโรคคือ Memory B-Cell' },
    { id: 'fc5', tag: 'หายใจระดับเซลล์', front: 'Glycolysis เกิดที่บริเวณใดของเซลล์ และได้ ATP สุทธิเท่าไร?', back: 'เกิดที่ Cytosol ได้ 2 ATP สุทธิ + 2 NADH + 2 Pyruvate' }
  ];

  const DEFAULT_QUIZ = [
    {
      q: 'เบสคู่สมในสาย DNA ที่จับกันด้วยพันธะไฮโดรเจน 3 พันธะคือคู่ใด?',
      choices: ['A คู่กับ T', 'C คู่กับ G', 'A คู่กับ U', 'G คู่กับ T'],
      ans: 1,
      chapter: 'พันธุศาสตร์',
      exp: 'Cytosine (C) จับกับ Guanine (G) ด้วยพันธะไฮโดรเจน 3 พันธะ ส่วน A กับ T จับกัน 2 พันธะ จึงทำให้บริเวณที่มี C-G สูงแยกสายได้ยากกว่า'
    },
    {
      q: 'ระยะใดของ Mitosis ที่โครโมโซมเรียงตัวอยู่กึ่งกลางเซลล์ (Metaphase plate)?',
      choices: ['Prophase', 'Metaphase', 'Anaphase', 'Telophase'],
      ans: 1,
      chapter: 'การแบ่งเซลล์',
      exp: 'Metaphase (M = Middle) เส้นใยสปินเดิลจะดึงโครโมโซมมาเรียงแนวระนาบกลางเซลล์ ซึ่งเป็นระยะที่เห็นรูปร่างโครโมโซมชัดที่สุด'
    },
    {
      q: 'เอนไซม์ใดทำหน้าที่คลายเกลียวคู่ของสาย DNA ในกระบวนการ Replication?',
      choices: ['DNA Helicase', 'DNA Ligase', 'RNA Polymerase', 'Amylase'],
      ans: 0,
      chapter: 'พันธุศาสตร์',
      exp: 'DNA Helicase ทำหน้าที่สลายพันธะไฮโดรเจนระหว่างคู่เบสเพื่อคลายเกลียวคู่ ส่วน Ligase ทำหน้าที่เชื่อมท่อน Okazaki fragments'
    },
    {
      q: 'เม็ดเลือดขาวกลุ่มใดทำหน้าที่หลักในการหลั่งแอนติบอดีจำเพาะ?',
      choices: ['Neutrophil', 'Basophil', 'B-Lymphocyte (Plasma cell)', 'Platelet'],
      ans: 2,
      chapter: 'ภูมิคุ้มกัน',
      exp: 'เมื่อ B-Lymphocyte ถูกกระตุ้นจะแบ่งตัวและเปลี่ยนแปลงเป็น Plasma cell เพื่อผลิตและหลั่ง Antibody จำเพาะต่อแอนติเจน'
    },
    {
      q: 'กระบวนการสร้าง mRNA จากแม่แบบ DNA เรียกว่าอะไร?',
      choices: ['Replication', 'Transcription', 'Translation', 'Mutation'],
      ans: 1,
      chapter: 'พันธุศาสตร์',
      exp: 'Transcription คือการถอดรหัสจาก DNA เป็น mRNA ในนิวเคลียส ส่วน Translation คือการแปลรหัส mRNA เป็นสายพอลิเพปไทด์ที่ไรโบโซม'
    }
  ];

  // -------------------------------------------------------------------------
  // 5. Next-Gen Analytics Engine (Ebbinghaus + Exam-Weight ROI + AI Radar)
  // -------------------------------------------------------------------------
  const DEFAULT_SKILLS = [
    { id: 'cell', label: 'เซลล์', score: 92, examWeight: 18, daysAgo: 2, stability: 22, trend: 4 },
    { id: 'genetics', label: 'พันธุศาสตร์', score: 86, examWeight: 22, daysAgo: 4, stability: 18, trend: 6 },
    { id: 'immune', label: 'ภูมิคุ้มกัน', score: 68, examWeight: 15, daysAgo: 9, stability: 14, trend: -2 },
    { id: 'plant', label: 'พืช', score: 74, examWeight: 15, daysAgo: 7, stability: 15, trend: 2 },
    { id: 'body', label: 'ระบบร่างกาย', score: 82, examWeight: 18, daysAgo: 5, stability: 17, trend: 3 },
    { id: 'ecology', label: 'นิเวศวิทยา', score: 90, examWeight: 12, daysAgo: 3, stability: 24, trend: 5 }
  ];

  function analyzeSkillRadar(skills = DEFAULT_SKILLS, opts = {}) {
    const target = Number(opts.target || 85);
    const list = (skills || DEFAULT_SKILLS).map((s, idx) => {
      const score = Math.max(0, Math.min(100, Number(s.score ?? 75)));
      const examWeight = Math.max(1, Number(s.examWeight ?? Math.round(100 / Math.max(1, skills.length))));
      const daysAgo = Math.max(0, Number(s.daysAgo ?? (idx + 2)));
      const stability = Math.max(5, Number(s.stability ?? 16));
      const trend = Number(s.trend ?? 0);
      // Ebbinghaus Forgetting Curve: R(t) = 100 * e^(-t / S)
      const retention = Math.round(Math.max(25, Math.min(100, 100 * Math.exp(-daysAgo / stability))));
      const effectiveScore = Math.round(score * 0.8 + retention * 0.2);
      const gapToTarget = Math.max(0, target - score);
      // Study ROI Priority Index: higher gap * higher exam weight * lower retention = highest point gain per study hour
      const roiRaw = (100 - score) * (examWeight / 100) * (1.35 - retention / 100);
      const roiScore = Math.round(roiRaw * 10);
      const potentialGain = Number(((Math.max(gapToTarget, Math.min(15, 100 - score)) * examWeight) / 100).toFixed(1));
      const tier = score < 75 ? 'urgent' : score < target ? 'improve' : 'strong';
      return {
        id: s.id || ('ch' + idx),
        label: s.label,
        score,
        examWeight,
        daysAgo,
        stability,
        trend,
        retention,
        effectiveScore,
        gapToTarget,
        roiScore,
        potentialGain,
        tier
      };
    });

    const totalWeight = list.reduce((acc, x) => acc + x.examWeight, 0) || 100;
    const projectedScore = Number((list.reduce((acc, x) => acc + x.score * x.examWeight, 0) / totalWeight).toFixed(1));
    const avgRetention = Math.round(list.reduce((acc, x) => acc + x.retention, 0) / Math.max(1, list.length));
    const ranked = [...list].sort((a, b) => b.roiScore - a.roiScore);
    ranked.forEach((item, rIdx) => {
      item.priorityRank = rIdx + 1;
    });
    const topPriority = ranked[0] || list[0];
    const secondPriority = ranked[1] || list[1] || topPriority;
    const strongest = [...list].sort((a, b) => b.score - a.score)[0] || list[0];
    const targetGap = Number(Math.max(0, target - projectedScore).toFixed(1));
    const predictedBoost = Number((topPriority.potentialGain + (secondPriority ? secondPriority.potentialGain * 0.6 : 0)).toFixed(1));
    const readiness = projectedScore >= target ? 'พร้อมสอบระดับสูง' : projectedScore >= 78 ? 'ใกล้ถึงเป้าหมายแล้ว' : 'ต้องเร่งเสริมจุดอ่อน';

    const executiveSummary =
      targetGap > 0
        ? `คะแนนคาดการณ์ตามน้ำหนักข้อสอบ A-Level อยู่ที่ ${projectedScore}% (ห่างจากเป้า ${target}% เพียง ${targetGap}%) โดยบท "${strongest.label}" (${strongest.score}%) เป็นฐานคะแนนหลัก แต่บท "${topPriority.label}" มีความจำคงเหลือเพียง ${topPriority.retention}% จึงเป็นจุดที่คุ้มค่าเวลาติวที่สุด`
        : `ยอดเยี่ยม! คะแนนคาดการณ์ตามน้ำหนักข้อสอบอยู่ที่ ${projectedScore}% ทะลุเป้า ${target}% แล้ว แนะนำรักษาความจำบท "${topPriority.label}" (Ebbinghaus ${topPriority.retention}%) เพื่อดันคะแนนแตะระดับท็อป 90%+`;

    const priorityDiagnosis = `อัลกอริทึมจัดให้ "${topPriority.label}" เป็นอันดับ #1 (ดัชนี ROI ${topPriority.roiScore}) เพราะมีน้ำหนักข้อสอบ ${topPriority.examWeight}% ความแม่นยำ ${topPriority.score}% และไม่ได้ทบทวนมา ${topPriority.daysAgo} วัน หากเร่งปิดช่องว่างบทนี้จะดึงคะแนนรวมพุ่งขึ้นทันที +${topPriority.potentialGain}%`;

    const studyPlan = [
      {
        step: 'เร่งด่วน #1',
        chapter: topPriority.label,
        duration: '45 นาที',
        action: `ทบทวนแฟลชการ์ด + แตกประเด็นหลักบท${topPriority.label} เพื่อรีเซ็ตกราฟความจำ Ebbinghaus จาก ${topPriority.retention}% กลับสู่ 95%+`
      },
      {
        step: 'เสริมฐาน #2',
        chapter: secondPriority.label,
        duration: '30 นาที',
        action: `ทำโจทย์จับเวลาบท${secondPriority.label} (น้ำหนักสอบ ${secondPriority.examWeight}%) เน้นข้อผิดซ้ำเพื่อปิดช่องว่างอีก ${Math.max(5, secondPriority.gapToTarget)}%`
      },
      {
        step: 'ล็อกคะแนน #3',
        chapter: strongest.label,
        duration: '15 นาที',
        action: `ทำ Mini Mock แบบสปีดเทสต์ทวนบท${strongest.label} (${strongest.score}%) เพื่อรักษาความแม่นยำไม่ให้ตกก่อนเข้าห้องสอบ`
      }
    ];

    return {
      mode: 'algorithm-engine',
      model: 'Serine Hybrid Algo v2 (Ebbinghaus + Exam-Weight ROI)',
      target,
      chapters: list,
      ranked,
      topPriority,
      secondPriority,
      strongest,
      projectedScore,
      avgRetention,
      targetGap,
      predictedBoost,
      readiness,
      executiveSummary,
      priorityDiagnosis,
      studyPlan
    };
  }

  function getSerineAiConfig() {
    try {
      const raw = typeof localStorage !== 'undefined' ? localStorage.getItem('awt_serine_ai_cfg') : null;
      const saved = raw ? JSON.parse(raw) : {};
      const cfg = typeof window !== 'undefined' ? window.AWT_CONFIG || {} : {};
      const tok = String(saved.token || saved.apiKey || '').trim();
      const rawModel = String(saved.model || cfg.serineAiModel || 'gemini-3.5-flash-lite').trim();
      const safeModel = /^gemini-(1\.5|2\.0|2\.5)-/i.test(rawModel) ? 'gemini-3.5-flash-lite' : rawModel;
      return {
        provider: saved.provider || cfg.serineAiProvider || 'gemini',
        model: safeModel,
        token: tok,
        apiKey: tok,
        endpoint: saved.endpoint || cfg.serineAiEndpoint || '/api/serine-ai'
      };
    } catch {
      return { provider: 'gemini', model: 'gemini-3.5-flash-lite', token: '', apiKey: '', endpoint: '/api/serine-ai' };
    }
  }

  function saveSerineAiConfig(next) {
    try {
      if (typeof localStorage !== 'undefined') {
        const cur = getSerineAiConfig();
        const tok = String((next && (next.token ?? next.apiKey)) ?? cur.token ?? '').trim();
        localStorage.setItem('awt_serine_ai_cfg', JSON.stringify({
          provider: next?.provider || cur.provider || 'gemini',
          model: next?.model || cur.model || 'gemini-3.5-flash-lite',
          token: tok,
          endpoint: next?.endpoint || cur.endpoint || '/api/serine-ai'
        }));
      }
    } catch {}
  }

  async function runSerineRadarAnalysis(skills = DEFAULT_SKILLS, opts = {}) {
    const algo = analyzeSkillRadar(skills, opts);
    const aiCfg = getSerineAiConfig();
    const endpoint = aiCfg.endpoint || '/api/serine-ai';
    try {
      if (typeof fetch !== 'function') return algo;
      const res = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          task: 'radar-analysis',
          studentName: opts.studentName || 'นักเรียน AreWarin',
          targetScore: algo.target,
          analysis: {
            projectedScore: algo.projectedScore,
            avgRetention: algo.avgRetention,
            targetGap: algo.targetGap,
            predictedBoost: algo.predictedBoost,
            chapters: algo.chapters
          },
          clientConfig: aiCfg.token
            ? { provider: aiCfg.provider, model: aiCfg.model, token: aiCfg.token }
            : { provider: aiCfg.provider, model: aiCfg.model }
        })
      });
      if (!res.ok) return algo;
      const data = await res.json();
      if (data && data.ok && data.executiveSummary) {
        return {
          ...algo,
          mode: data.mode || algo.mode,
          model: data.model || algo.model,
          tokenConfigured: !!data.tokenConfigured,
          executiveSummary: data.executiveSummary || algo.executiveSummary,
          priorityDiagnosis: data.priorityDiagnosis || algo.priorityDiagnosis,
          studyPlan: Array.isArray(data.studyPlan) && data.studyPlan.length ? data.studyPlan : algo.studyPlan,
          aiNote: data.note || ''
        };
      }
    } catch {
      // Graceful fallback to local algorithm engine
    }
    return algo;
  }

  const DEFAULT_SCORE_HISTORY = [
    { label: 'Mock 1', score: 64 },
    { label: 'Mock 2', score: 72 },
    { label: 'Mock 3', score: 78 },
    { label: 'Mock 4', score: 84 },
    { label: 'ล่าสุด', score: 90 }
  ];

  const DEFAULT_HOMEWORK = [
    { id: 'hw1', course: 'ชีววิทยา ม.ปลาย เข้มข้น', title: 'แบบฝึกหัดถอดรหัส DNA & mRNA (15 ข้อ)', due: 'พรุ่งนี้ 20:00 น.', status: 'pending', score: null, feedback: '', sheetUrl: 'https://drive.google.com', submission: '' },
    { id: 'hw2', course: 'ตะลุยโจทย์ A-Level ชีวะ', title: 'สรุป Mind Map ระบบภูมิคุ้มกันจำเพาะ', due: '8 ธ.ค. 2569', status: 'submitted', score: null, feedback: 'ครูได้รับไฟล์แล้ว กำลังตรวจให้ครับ', sheetUrl: 'https://drive.google.com', submission: 'https://drive.google.com/file/d/mindmap-immune' },
    { id: 'hw3', course: 'ชีววิทยา ม.ปลาย เข้มข้น', title: 'ชุดข้อสอบการแบ่งเซลล์ Mitosis & Meiosis', due: '1 ธ.ค. 2569', status: 'graded', score: 9.5, maxScore: 10, feedback: 'ทำได้ละเอียดมาก แยกความต่าง Anaphase I กับ II ชัดเจน เยี่ยมเลยครับ!', sheetUrl: 'https://drive.google.com', submission: 'ส่งแล้วเมื่อ 30 พ.ย.' }
  ];

  const DEFAULT_EXAMS = [
    { id: 'ex1', title: 'A-Level ชีววิทยา (สนามจริง)', date: '2027-03-14', targetScore: 85, currentEst: 82 },
    { id: 'ex2', title: 'สอบปลายภาค ชีววิทยา ม.6', date: '2027-02-18', targetScore: 90, currentEst: 88 }
  ];

  const DEFAULT_PLANNER = [
    { id: 'pl1', text: 'ทบทวน Flashcards บทภูมิคุ้มกัน 10 นาที', tag: 'เร่งด่วน', done: true },
    { id: 'pl2', text: 'ทำแบบฝึกหัดถอดรหัส DNA & mRNA ให้เสร็จ', tag: 'การบ้าน', done: false },
    { id: 'pl3', text: 'ทำ Mini Mock Exam จับเวลา 5 ข้อ เป้าหมาย ≥ 80%', tag: 'ฝึกสอบ', done: false },
    { id: 'pl4', text: 'ดูคลิปย้อนหลัง Mitosis & Meiosis นาทีที่ 18–35', tag: 'ทบทวน', done: false }
  ];

  const DEFAULT_MESSAGES = [
    { id: 'm1', from: 'teacher', sender: 'ครูผู้สอน AreWarin', time: 'เมื่อวาน 19:15', text: 'ตรวจแบบฝึกหัดการแบ่งเซลล์ให้แล้วนะครับ ได้ 9.5/10 เก่งมาก! บทถัดไปเน้นเรื่องภูมิคุ้มกันเพิ่มอีกนิดจะเป๊ะเลยครับ' },
    { id: 'm2', from: 'student', sender: 'น้องอารียา', time: 'วันนี้ 14:20', text: 'ขอบคุณครับครู หนูยังงงเรื่องความต่างระหว่าง Helper T-Cell กับ Cytotoxic T-Cell นิดหน่อย เดี๋ยวในคลาสถามเพิ่มเติมนะครับ' },
    { id: 'm3', from: 'teacher', sender: 'ครูผู้สอน AreWarin', time: 'วันนี้ 14:42', text: 'ได้เลยครับ เดี๋ยวครูเตรียมภาพสรุปกลไก T-Cell แบบจำง่ายมาอธิบายต้นชั่วโมงให้นะครับ ✦' }
  ];

  function renderRadarSvg(skills = DEFAULT_SKILLS, opts = {}) {
    const cx = 180, cy = 132, maxR = 76;
    const count = skills.length;
    const isCockpit = opts.theme === 'cockpit';
    const showTarget = opts.showTarget !== false;
    const targetScore = Number(opts.target || 85);
    const selectedIdx = Number.isInteger(opts.selectedIdx) ? opts.selectedIdx : -1;
    const topRoiId = opts.topRoiId || '';
    const pt = (idx, ratio) => {
      const ang = (Math.PI * 2 * idx) / count - Math.PI / 2;
      return [cx + Math.cos(ang) * maxR * ratio, cy + Math.sin(ang) * maxR * ratio];
    };
    const ringStroke = isCockpit ? 'rgba(255,255,255,0.16)' : 'rgba(59,134,232,0.18)';
    const axisStroke = isCockpit ? 'rgba(245,216,140,0.25)' : 'rgba(207,156,70,0.28)';
    const rings = [0.25, 0.5, 0.75, 1]
      .map((r) => {
        const pts = skills.map((_, i) => pt(i, r).map((v) => v.toFixed(1)).join(',')).join(' ');
        return `<polygon points="${pts}" fill="none" stroke="${ringStroke}" stroke-width="1"/>`;
      })
      .join('');
    const axes = skills
      .map((_, i) => {
        const [x, y] = pt(i, 1);
        return `<line x1="${cx}" y1="${cy}" x2="${x.toFixed(1)}" y2="${y.toFixed(1)}" stroke="${axisStroke}" stroke-width="1"/>`;
      })
      .join('');
    const targetPts = skills.map((_, i) => pt(i, Math.min(1, targetScore / 100)).map((v) => v.toFixed(1)).join(',')).join(' ');
    const dataPts = skills
      .map((s, i) => pt(i, Math.max(0.1, Math.min(1, Number(s.score || 0) / 100))).map((v) => v.toFixed(1)).join(','))
      .join(' ');
    const dots = skills
      .map((s, i) => {
        const [x, y] = pt(i, Math.max(0.1, Math.min(1, Number(s.score || 0) / 100)));
        const weak = Number(s.score) < 75;
        const isSel = i === selectedIdx;
        const isTopRoi = topRoiId && s.id === topRoiId;
        const fill = weak || isTopRoi ? '#f4cd72' : isCockpit ? '#7dd3fc' : '#2561c7';
        return `${isSel ? `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="10.5" fill="rgba(244,205,114,0.28)" stroke="#f4cd72" stroke-width="1.4"/>` : ''}<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="${isSel ? '5.5' : '4.5'}" fill="${fill}" stroke="${isCockpit ? '#12316b' : '#ffffff'}" stroke-width="2"/>`;
      })
      .join('');
    const labels = skills
      .map((s, i) => {
        const [x, y] = pt(i, 1.25);
        const anchor = x < cx - 10 ? 'end' : x > cx + 10 ? 'start' : 'middle';
        const isSel = i === selectedIdx;
        const isTopRoi = topRoiId && s.id === topRoiId;
        const txtFill = isCockpit ? (isSel || isTopRoi ? '#fce5a2' : '#eef5ff') : (isSel ? '#1d51ae' : '#192c49');
        const prefix = isTopRoi ? '✦ ' : '';
        return `<text x="${x.toFixed(1)}" y="${(y + 4).toFixed(1)}" text-anchor="${anchor}" font-size="${isSel ? '12' : '11.2'}" font-weight="700" fill="${txtFill}">${prefix}${s.label} ${s.score}%</text>`;
      })
      .join('');
    const gradId = isCockpit ? 'radarFillCockpit' : 'radarFill';
    return `<svg viewBox="0 0 360 264" style="width:100%;max-width:360px;height:auto;display:block;margin:0 auto" role="img" aria-label="กราฟเรดาร์ความถนัด 6 บทหลัก">
      <defs>
        <linearGradient id="${gradId}" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stop-color="${isCockpit ? '#7cc4ff' : '#3b86e8'}" stop-opacity="${isCockpit ? '0.46' : '0.34'}"/>
          <stop offset="100%" stop-color="#f2cf7e" stop-opacity="${isCockpit ? '0.42' : '0.34'}"/>
        </linearGradient>
      </defs>
      ${rings}${axes}
      ${showTarget ? `<polygon points="${targetPts}" fill="none" stroke="${isCockpit ? 'rgba(245,216,140,0.78)' : 'rgba(207,156,70,0.72)'}" stroke-width="1.4" stroke-dasharray="4 4"/>` : ''}
      <polygon points="${dataPts}" fill="url(#${gradId})" stroke="${isCockpit ? '#9ad5ff' : '#2561c7'}" stroke-width="2.4" stroke-linejoin="round"/>
      ${dots}${labels}
    </svg>`;
  }

  function renderScoreChartSvg(history = DEFAULT_SCORE_HISTORY, target = 85) {
    const w = 320, h = 138, padL = 26, padR = 16, padT = 16, padB = 26;
    const innerW = w - padL - padR;
    const innerH = h - padT - padB;
    const xAt = (i) => padL + (history.length > 1 ? (innerW * i) / (history.length - 1) : innerW / 2);
    const yAt = (v) => padT + innerH * (1 - Math.max(0, Math.min(100, Number(v || 0))) / 100);
    const pts = history.map((d, i) => [xAt(i), yAt(d.score)]);
    const linePath = pts.map(([x, y], i) => `${i === 0 ? 'M' : 'L'}${x.toFixed(1)},${y.toFixed(1)}`).join(' ');
    const areaPath = `${linePath} L${pts[pts.length - 1][0].toFixed(1)},${(padT + innerH).toFixed(1)} L${pts[0][0].toFixed(1)},${(padT + innerH).toFixed(1)} Z`;
    const targetY = yAt(target);

    return `<svg viewBox="0 0 ${w} ${h}" style="width:100%;height:auto;display:block" role="img" aria-label="กราฟพัฒนาการคะแนนสอบ">
      <defs>
        <linearGradient id="scoreArea" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stop-color="#4b99f5" stop-opacity="0.32"/>
          <stop offset="100%" stop-color="#4b99f5" stop-opacity="0.02"/>
        </linearGradient>
      </defs>
      <line x1="${padL}" y1="${targetY.toFixed(1)}" x2="${w - padR}" y2="${targetY.toFixed(1)}" stroke="#cf9c46" stroke-width="1.4" stroke-dasharray="4 4"/>
      <text x="${padL + 2}" y="${(targetY - 5).toFixed(1)}" text-anchor="start" font-size="9.5" font-weight="700" fill="#96661c">เป้าหมาย ${target}%</text>
      <path d="${areaPath}" fill="url(#scoreArea)"/>
      <path d="${linePath}" fill="none" stroke="#2561c7" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/>
      ${pts
        .map(
          ([x, y], i) => `
        <circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="4.5" fill="${i === pts.length - 1 ? '#d9a74c' : '#2561c7'}" stroke="#ffffff" stroke-width="2"/>
        <text x="${x.toFixed(1)}" y="${(y - 8).toFixed(1)}" text-anchor="middle" font-size="10" font-weight="700" fill="#192c49">${history[i].score}%</text>
        <text x="${x.toFixed(1)}" y="${h - 6}" text-anchor="middle" font-size="9.5" font-weight="600" fill="#5d799c">${history[i].label}</text>`
        )
        .join('')}
    </svg>`;
  }

  function studyCoachReply(prompt, ctx = {}) {
    const q = String(prompt || '').toLowerCase();
    const skills = ctx.skills || DEFAULT_SKILLS;
    const weakest = [...skills].sort((a, b) => a.score - b.score)[0];
    const strongest = [...skills].sort((a, b) => b.score - a.score)[0];
    const isHourly = ctx.billingMode === 'hourly';
    const remain = Number(ctx.remainHours ?? 14.5);
    const hourlyStudied = Number(ctx.hourlyStudied ?? 0);
    const hourlyUnpaid = Number(ctx.hourlyUnpaid ?? 0);
    const hourlyUnpaidFee = Number(ctx.hourlyUnpaidFee ?? 0);
    const pendingHw = (ctx.homework || DEFAULT_HOMEWORK).filter((h) => h.status === 'pending');

    if (q.includes('จุดอ่อน') || q.includes('วิเคราะห์') || q.includes('แผน')) {
      return `✦ วิเคราะห์จากเรดาร์บทเรียนล่าสุด:\n• จุดแข็งที่สุด: "${strongest.label}" (${strongest.score}%)\n• บทที่ควรเร่งเสริมด่วน: "${weakest.label}" (${weakest.score}%)\n\nแผน 7 วันแนะนำ:\n1) ทบทวนแฟลชการ์ดบท${weakest.label} วันละ 10 นาที\n2) ทำ Mini Mock Exam จับเวลา 2 รอบในสัปดาห์นี้\n3) ส่งคำถามข้อที่งงในช่องแชตครูก่อนเข้าคลาสถัดไป`;
    }
    if (q.includes('ชั่วโมง') || q.includes('พอ') || q.includes('วันสอบ') || q.includes('ยอด')) {
      if (isHourly) {
        return `✦ สรุปการเรียนโหมดรายชั่วโมงของคุณ:\n• เรียนสะสมไปแล้วทั้งหมด: ${hourlyStudied} ชม.\n• ยอดทบรอชำระปัจจุบัน: ${hourlyUnpaid > 0 ? `${hourlyUnpaid} ชม. (≈ ฿${hourlyUnpaidFee.toLocaleString('th-TH')})` : 'ชำระครบแล้ว ✓ (฿0)'}\n• โหมดรายชั่วโมงสามารถนัดเรียนเพิ่มได้ต่อเนื่องตามตารางโดยไม่จำกัดแพ็กเกจ ยอดจะทบไว้จนกว่าจะโอนชำระและครูยืนยันตัดยอดครับ`;
      }
      const estClasses = Math.ceil(remain / 1.5);
      return `✦ คำนวณชั่วโมงเรียนถึงวันสอบ:\n• ชั่วโมงคงเหลือปัจจุบัน: ${remain} ชม. (เรียนได้อีก ~${estClasses} คลาส)\n• หากเรียนสัปดาห์ละ 2 คลาส จะใช้หมดภายใน ~${Math.max(1, Math.ceil(estClasses / 2))} สัปดาห์\n• แนะนำ: วางแผนต่อแพ็กเกจล่วงหน้าอย่างน้อย 2 สัปดาห์ก่อนสอบจริงเพื่อให้ติวโค้งสุดท้ายต่อเนื่องครับ`;
    }
    if (q.includes('การบ้าน') || q.includes('ค้าง')) {
      return pendingHw.length
        ? `✦ คุณมีการบ้านรอส่ง ${pendingHw.length} ชิ้น:\n${pendingHw.map((h) => `• ${h.title} (กำหนดส่ง: ${h.due})`).join('\n')}\n\nเปิดแท็บ "การบ้าน & สนามสอบ" เพื่อแนบลิงก์ส่งงานได้เลยครับ`
        : '✦ ยอดเยี่ยมมาก! ตอนนี้ไม่มีการบ้านค้างส่งเลย ลองเปิดทำ Mini Mock Exam เพื่ออัปคะแนนเพิ่มได้เลยครับ';
    }
    if (q.includes('โจทย์') || q.includes('สุ่ม') || q.includes('ติว')) {
      const pick = DEFAULT_QUIZ[Math.floor(Math.random() * DEFAULT_QUIZ.length)];
      return `✦ โจทย์ลับสมองด่วน (${pick.chapter}):\n"${pick.q}"\n\nเฉลย: ${pick.choices[pick.ans]}\nเหตุผล: ${pick.exp}`;
    }
    const statusLine = isHourly
      ? `• โหมดรายชั่วโมง: เรียนสะสม ${hourlyStudied} ชม. · ${hourlyUnpaid > 0 ? `ยอดทบรอชำระ ${hourlyUnpaid} ชม.` : 'ชำระครบแล้ว ✓'}`
      : `• ชั่วโมงคงเหลือ ${remain} ชม. · การบ้านรอส่ง ${pendingHw.length} ชิ้น`;
    return `✦ สวัสดีครับ! ผมคือ Serine AI ผู้ช่วยติวชีวะส่วนตัว:\n${statusLine}\n• จุดที่ควรโฟกัสตอนนี้คือบท "${weakest.label}" (${weakest.score}%)\n\nลองกดปุ่มคำสั่งด่วนด้านล่างเพื่อให้ผมจัดแผน 7 วัน อธิบายเนื้อหา หรือสุ่มโจทย์ฝึกหัดได้เลยครับ`;
  }

  const DEFAULT_VAULT = [
    { id: 'v1', kind: 'PDF', title: 'ชีทสรุปพันธุศาสตร์และโครงสร้าง DNA (ฉบับเต็ม)', meta: '24 หน้า · อัปเดตล่าสุด', url: 'https://drive.google.com' },
    { id: 'v2', kind: 'VIDEO', title: 'คลิปทบทวนย้อนหลัง: การแบ่งเซลล์ Mitosis & Meiosis', meta: '48 นาที · HD 1080p', url: 'https://youtube.com' },
    { id: 'v3', kind: 'SLIDE', title: 'สไลด์ตะลุยโจทย์ A-Level ระบบภูมิคุ้มกัน ชุดที่ 4', meta: '35 สไลด์ + เฉลยละเอียด', url: 'https://drive.google.com' }
  ];

  const DEFAULT_MAKEUP_SLOTS = [
    { id: 'ms1', day: 'พฤหัสบดีนี้', time: '18:00 – 19:30 น.', seats: 'ว่าง 2 ที่' },
    { id: 'ms2', day: 'เสาร์นี้ (เช้า)', time: '10:00 – 11:30 น.', seats: 'ว่าง 3 ที่' },
    { id: 'ms3', day: 'เสาร์นี้ (บ่าย)', time: '14:00 – 15:30 น.', seats: 'ว่าง 1 ที่' },
    { id: 'ms4', day: 'อาทิตย์นี้ (บ่าย)', time: '13:30 – 15:00 น.', seats: 'ว่าง 2 ที่' }
  ];

  // -------------------------------------------------------------------------
  // 6. 4 Tutoring Course Models (รายชั่วโมง / รายคอร์ส 10-20-30 ชม. / คลาสกลุ่ม / คอร์สคลิป)
  // -------------------------------------------------------------------------
  const COURSE_TYPE_META = {
    hourly: { id: 'hourly', label: 'รายชั่วโมง', badge: 'จ่ายรายครั้ง', tone: 'gold', desc: 'เรียนเท่าไรจ่ายตามครั้ง คิดยอดค้างชำระรายครั้ง' },
    package: { id: 'package', label: 'รายคอร์ส', badge: '10 / 20 / 30 ชม.', tone: 'sky', desc: 'แพ็กเกจเหมาชั่วโมง 10, 20 หรือ 30 ชม.' },
    group: { id: 'group', label: 'คลาสกลุ่ม', badge: 'เรียนเป็นรอบ', tone: 'mint', desc: 'เรียนสดกลุ่มเล็กตามตารางประจำสัปดาห์' },
    video: { id: 'video', label: 'คอร์สคลิป', badge: 'บทเรียนวิดีโอ', tone: 'sapphire', desc: 'เรียนทบทวนผ่านคลิปวิดีโอแยกบท พร้อมระบบล็อก/ปลดล็อกบทเรียน' }
  };

  const DEFAULT_COURSES_V2 = [
    {
      id: 'c_pkg20',
      type: 'package',
      name: 'ชีววิทยา ม.ปลาย เข้มข้น (แพ็กเกจ 20 ชม.)',
      packageHours: 20,
      purchased: 20,
      remain: 11.5,
      price: 8900,
      paymentStatus: 'paid',
      paidAt: '1 พ.ย. 2569',
      scheduleNote: 'เสาร์ 17:00–18:30 น.'
    },
    {
      id: 'c_hourly',
      type: 'hourly',
      name: 'ติวตัวต่อตัวเฉพาะบท (รายชั่วโมง)',
      ratePerHour: 450,
      purchased: 0,
      remain: 0,
      sessionsDone: 4,
      unpaidSessions: [
        { id: 'hs1', date: '4 ธ.ค. 2569', topic: 'เจาะลึกพันธุศาสตร์ & Translation (1.5 ชม.)', amount: 675, status: 'unpaid' }
      ],
      paymentStatus: 'unpaid'
    },
    {
      id: 'c_group',
      type: 'group',
      name: 'คลาสกลุ่ม ตะลุยโจทย์ A-Level ชีวะ (กลุ่ม A)',
      packageHours: 10,
      purchased: 10,
      remain: 3,
      groupLabel: 'กลุ่ม A · รับสูงสุด 8 คน',
      price: 4900,
      paymentStatus: 'paid',
      paidAt: '15 พ.ย. 2569',
      scheduleNote: 'อาทิตย์ 10:00–12:00 น.'
    },
    {
      id: 'c_video',
      type: 'video',
      name: 'คอร์สคลิป: พิชิตชีววิทยา A-Level ครบทุกบท (HD)',
      price: 3900,
      paymentStatus: 'paid',
      paidAt: '20 พ.ย. 2569',
      lessons: [
        { id: 'vl1', ep: 1, chapter: 'เซลล์', title: 'โครงสร้างเซลล์ ออร์แกเนลล์ และการลำเลียงสาร', duration: '42:15', videoUrl: 'https://www.youtube.com/embed/URUJD5NEXC8', handout: 'ชีทบทที่ 1 (PDF 18 หน้า)', locked: false, preview: true, watched: true },
        { id: 'vl2', ep: 2, chapter: 'พันธุศาสตร์', title: 'โครงสร้าง DNA, Replication และการถอดรหัส mRNA', duration: '54:30', videoUrl: 'https://www.youtube.com/embed/TNKWgcFPHqw', handout: 'ชีทบทที่ 2 + แบบฝึกหัด (PDF)', locked: false, preview: false, watched: true },
        { id: 'vl3', ep: 3, chapter: 'การแบ่งเซลล์', title: 'เจาะลึก Mitosis & Meiosis พร้อมจุดออกสอบบ่อย', duration: '48:10', videoUrl: 'https://www.youtube.com/embed/VzDMG7ke69g', handout: 'สรุปตารางเทียบ Mitosis/Meiosis', locked: false, preview: false, watched: false },
        { id: 'vl4', ep: 4, chapter: 'ภูมิคุ้มกัน', title: 'ระบบภูมิคุ้มกัน B-Cell, T-Cell และวัคซีน', duration: '51:20', videoUrl: 'https://www.youtube.com/embed/lXfEK8G8CUI', handout: 'แผนภาพกลไกภูมิคุ้มกัน (PDF)', locked: true, preview: false, watched: false },
        { id: 'vl5', ep: 5, chapter: 'ตะลุยโจทย์', title: 'โค้งสุดท้ายเก็งข้อสอบ A-Level ชุดเต็ม 2569', duration: '65:00', videoUrl: 'https://www.youtube.com/embed/QnQe0xW_JY4', handout: 'ไฟล์ข้อสอบเก็ง + เฉลยละเอียด', locked: true, preview: false, watched: false }
      ]
    }
  ];

  const COURSES_LS_KEY = 'awt_courses_v2_store';
  function isCleanProd() {
    try {
      if (typeof window === 'undefined') return false;
      const p = String(window.location?.pathname || '').toLowerCase();
      if (p.includes('preview') || p.includes('manager-demo')) return false;
      return !!(window.AWT_CONFIG && window.AWT_CONFIG.productionCleanMode);
    } catch { return false; }
  }
  function getCoursesV2() {
    try {
      const raw = typeof localStorage !== 'undefined' ? localStorage.getItem(COURSES_LS_KEY) : null;
      if (raw) {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed) && (parsed.length || isCleanProd())) return parsed;
      }
    } catch {}
    if (isCleanProd()) return [{ id: 'c_video', type: 'video', name: 'คอร์สคลิปออนไลน์', price: 0, paymentStatus: 'paid', lessons: [] }];
    return JSON.parse(JSON.stringify(DEFAULT_COURSES_V2));
  }
  function saveCoursesV2(list) {
    try {
      if (typeof localStorage !== 'undefined') localStorage.setItem(COURSES_LS_KEY, JSON.stringify(list));
    } catch {}
  }

  // -------------------------------------------------------------------------
  // 7. Advanced Timed Exam Engine (MCQ + True/False + Image-Break + Google Sheets + AI Explain)
  // -------------------------------------------------------------------------
  const svgUri = (svg) => 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg.trim());

  const DNA_FORK_SVG_DATA = svgUri(`
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 560 220">
      <defs>
        <linearGradient id="bgDna" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="#f2f7ff"/><stop offset="100%" stop-color="#fff8e8"/></linearGradient>
        <linearGradient id="strandA" x1="0" y1="0" x2="1" y2="0"><stop offset="0%" stop-color="#1c4ea6"/><stop offset="100%" stop-color="#4e9ef5"/></linearGradient>
      </defs>
      <rect width="560" height="220" rx="18" fill="url(#bgDna)" stroke="#e4cfa0" stroke-width="2"/>
      <text x="20" y="28" font-family="sans-serif" font-size="13" font-weight="700" fill="#173873">แผนภาพจำลอง: จุดแยกเกลียว DNA Replication Fork</text>
      <path d="M 35 110 C 120 110, 175 110, 235 110 L 495 56" fill="none" stroke="url(#strandA)" stroke-width="7" stroke-linecap="round"/>
      <path d="M 35 124 C 120 124, 175 124, 235 124 L 495 178" fill="none" stroke="#c9973b" stroke-width="7" stroke-linecap="round"/>
      <polygon points="222,117 262,92 262,142" fill="#2561c7" opacity="0.92"/>
      <text x="242" y="121" font-family="sans-serif" font-size="11" font-weight="700" fill="#ffffff" text-anchor="middle">X</text>
      <rect x="292" y="64" width="160" height="26" rx="8" fill="#e5f2ff" stroke="#4e9ef5"/>
      <text x="372" y="81" font-family="sans-serif" font-size="11.5" font-weight="700" fill="#173873" text-anchor="middle">Leading Strand (5' → 3' ต่อเนื่อง)</text>
      <rect x="292" y="138" width="176" height="26" rx="8" fill="#fdf2d6" stroke="#d6a446"/>
      <text x="380" y="155" font-family="sans-serif" font-size="11.5" font-weight="700" fill="#8b5d12" text-anchor="middle">Lagging Strand (Okazaki)</text>
      <text x="48" y="98" font-family="sans-serif" font-size="11" font-weight="700" fill="#1c4ea6">3' ── เกลียวคู่เดิม</text>
      <text x="48" y="144" font-family="sans-serif" font-size="11" font-weight="700" fill="#8b5d12">5'</text>
      <text x="208" y="182" font-family="sans-serif" font-size="11" font-weight="700" fill="#2561c7">เอนไซม์ X (ทำหน้าที่คลายเกลียวคู่)</text>
      <line x1="242" y1="145" x2="242" y2="167" stroke="#2561c7" stroke-width="1.5" stroke-dasharray="3 3"/>
    </svg>
  `);

  const IMMUNE_PATH_SVG_DATA = svgUri(`
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 560 210">
      <defs>
        <linearGradient id="bgIm" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="#f5faff"/><stop offset="100%" stop-color="#f3fbf7"/></linearGradient>
      </defs>
      <rect width="560" height="210" rx="18" fill="url(#bgIm)" stroke="#cfe2fa" stroke-width="2"/>
      <text x="20" y="28" font-family="sans-serif" font-size="13" font-weight="700" fill="#173873">แผนภาพ: การตอบสนองของระบบภูมิคุ้มกันแบบจำเพาะ (Adaptive Immunity)</text>
      <rect x="26" y="74" width="114" height="58" rx="14" fill="#feecef" stroke="#e5484d" stroke-width="1.6"/>
      <text x="83" y="99" font-family="sans-serif" font-size="12" font-weight="700" fill="#9f1239" text-anchor="middle">Antigen</text>
      <text x="83" y="117" font-family="sans-serif" font-size="10.5" fill="#9f1239" text-anchor="middle">(เชื้อโรค/สิ่งแปลกปลอม)</text>
      <line x1="144" y1="103" x2="188" y2="103" stroke="#2561c7" stroke-width="2.5"/>
      <polygon points="188,97 198,103 188,109" fill="#2561c7"/>
      <rect x="202" y="74" width="128" height="58" rx="14" fill="#e5f2ff" stroke="#2561c7" stroke-width="1.8"/>
      <text x="266" y="99" font-family="sans-serif" font-size="12" font-weight="700" fill="#173873" text-anchor="middle">B-Lymphocyte</text>
      <text x="266" y="117" font-family="sans-serif" font-size="10.5" fill="#2561c7" text-anchor="middle">ถูกกระตุ้นและแบ่งตัว</text>
      <line x1="334" y1="90" x2="380" y2="72" stroke="#c9973b" stroke-width="2.2"/>
      <line x1="334" y1="116" x2="380" y2="136" stroke="#0f766e" stroke-width="2.2"/>
      <rect x="384" y="44" width="150" height="50" rx="14" fill="#fdf2d6" stroke="#d6a446" stroke-width="1.8"/>
      <text x="459" y="66" font-family="sans-serif" font-size="12" font-weight="700" fill="#8b5d12" text-anchor="middle">เซลล์ Y (หลั่ง Antibody)</text>
      <text x="459" y="83" font-family="sans-serif" font-size="10" fill="#8b5d12" text-anchor="middle">ทำลายแอนติเจนจำเพาะ</text>
      <rect x="384" y="116" width="150" height="50" rx="14" fill="#e4f7f1" stroke="#16a37f" stroke-width="1.8"/>
      <text x="459" y="138" font-family="sans-serif" font-size="12" font-weight="700" fill="#0f6d5c" text-anchor="middle">Memory B-Cell</text>
      <text x="459" y="155" font-family="sans-serif" font-size="10" fill="#0f6d5c" text-anchor="middle">จดจำเชื้อสำหรับครั้งหน้า</text>
    </svg>
  `);

  const CHLOROPLAST_SVG_DATA = svgUri(`
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 560 210">
      <defs>
        <linearGradient id="bgChl" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="#f2fbf7"/><stop offset="100%" stop-color="#f2f7ff"/></linearGradient>
      </defs>
      <rect width="560" height="210" rx="18" fill="url(#bgChl)" stroke="#b7e2d1" stroke-width="2"/>
      <text x="20" y="28" font-family="sans-serif" font-size="13" font-weight="700" fill="#173873">แผนภาพ: โครงสร้างคลอโรพลาสต์และตำแหน่งปฏิกิริยาการสังเคราะห์ด้วยแสง</text>
      <ellipse cx="280" cy="116" rx="220" ry="70" fill="#e5f7ef" stroke="#16a37f" stroke-width="3"/>
      <ellipse cx="280" cy="116" rx="205" ry="58" fill="#f7fffb" stroke="#7dd3b8" stroke-width="1.5" stroke-dasharray="4 3"/>
      <rect x="130" y="88" width="58" height="14" rx="7" fill="#16a37f"/><rect x="130" y="106" width="58" height="14" rx="7" fill="#16a37f"/><rect x="130" y="124" width="58" height="14" rx="7" fill="#16a37f"/>
      <line x1="188" y1="113" x2="232" y2="113" stroke="#16a37f" stroke-width="4"/>
      <rect x="232" y="96" width="58" height="14" rx="7" fill="#16a37f"/><rect x="232" y="114" width="58" height="14" rx="7" fill="#16a37f"/>
      <circle cx="385" cy="115" r="34" fill="#fdf2d6" stroke="#cf9c46" stroke-width="2" stroke-dasharray="4 3"/>
      <text x="385" y="112" font-family="sans-serif" font-size="11.5" font-weight="700" fill="#8b5d12" text-anchor="middle">บริเวณ Z</text>
      <text x="385" y="128" font-family="sans-serif" font-size="10" fill="#8b5d12" text-anchor="middle">(ของเหลวภายใน)</text>
      <text x="159" y="79" font-family="sans-serif" font-size="11" font-weight="700" fill="#0f6d5c" text-anchor="middle">Thylakoid (Light Reaction)</text>
      <text x="385" y="168" font-family="sans-serif" font-size="11" font-weight="700" fill="#8b5d12" text-anchor="middle">ตรึง CO₂ → น้ำตาล (Calvin Cycle)</text>
    </svg>
  `);

  const EXAM_CATEGORIES = ['A-Level', 'สอวน. ชีววิทยา', 'กลางภาค/ปลายภาค', 'ข้อสอบคัดเลือก'];
  const EXAM_YEARS = ['2569', '2568', '2567', '2566'];
  const EXAM_DIFFICULTIES = [
    { id: 'ALL', label: 'ทุกระดับ' },
    { id: 'easy', label: 'พื้นฐาน' },
    { id: 'medium', label: 'ปานกลาง' },
    { id: 'hard', label: 'ยาก' }
  ];

  const DEFAULT_EXAM_BANK = [
    {
      id: 'exq1',
      examSet: 'A-Level ชีววิทยา พ.ศ. 2569',
      examCategory: 'A-Level',
      year: '2569',
      difficulty: 'medium',
      type: 'image_break',
      chapter: 'พันธุศาสตร์',
      stemTop: 'พิจารณาแผนภาพจุดแยกเกลียว DNA Replication Fork ด้านล่างนี้ โดยสังเกตตำแหน่งของเอนไซม์ X ที่บริเวณปลายจุดแยก',
      imageUrl: DNA_FORK_SVG_DATA,
      imageCaption: 'ภาพที่ 1: แผนภาพจำลองกระบวนการจำลองสาย DNA (แตะที่ภาพเพื่อขยายเต็มจอ)',
      stemBottom: 'จากภาพข้างต้น เอนไซม์ X ที่ทำหน้าที่สลายพันธะไฮโดรเจนเพื่อคลายเกลียวคู่ของสาย DNA คือเอนไซม์ใด?',
      choices: ['DNA Helicase', 'DNA Ligase', 'RNA Polymerase', 'DNA Primase'],
      ans: 0,
      exp: 'DNA Helicase ทำหน้าที่คลายเกลียวคู่โดยสลายพันธะไฮโดรเจนระหว่างคู่เบสที่บริเวณ Replication Fork ส่วน DNA Ligase ทำหน้าที่เชื่อม Okazaki fragments บนสาย Lagging strand',
      shortcut: 'จำง่าย ๆ: Heli = เกลียว (Helix) → Helicase = ตัดคลายเกลียว!',
      timeLimitMin: 12
    },
    {
      id: 'exq2',
      examSet: 'A-Level ชีววิทยา พ.ศ. 2568',
      examCategory: 'A-Level',
      year: '2568',
      difficulty: 'easy',
      type: 'truefalse',
      chapter: 'พันธุศาสตร์',
      stemTop: 'ข้อความต่อไปนี้ "ถูก" หรือ "ผิด": ในสาย DNA คู่เบส Cytosine (C) จับกับ Guanine (G) ด้วยพันธะไฮโดรเจนจำนวน 3 พันธะ จึงใช้พลังงานในการแยกสายสูงกว่าคู่เบส A–T',
      imageUrl: '',
      imageCaption: '',
      stemBottom: '',
      choices: ['ถูก (True)', 'ผิด (False)'],
      ans: 0,
      exp: 'ถูกต้อง! คู่เบส C≡G เชื่อมกันด้วยพันธะไฮโดรเจน 3 พันธะ ส่วน A=T เชื่อมกันเพียง 2 พันธะ ทำให้ DNA ที่มีสัดส่วน G-C สูงจะมีจุดหลอมเหลว (Tm) สูงกว่า',
      shortcut: 'C-G = 3 พันธะ (ตัวอักษรโค้งคล้ายเลข 3), A-T = 2 พันธะ',
      timeLimitMin: 12
    },
    {
      id: 'exq3',
      examSet: 'สอวน. ชีววิทยา พ.ศ. 2569',
      examCategory: 'สอวน. ชีววิทยา',
      year: '2569',
      difficulty: 'hard',
      type: 'image_break',
      chapter: 'ภูมิคุ้มกัน',
      stemTop: 'ศึกษาแผนผังการทำงานของระบบภูมิคุ้มกันแบบจำเพาะเมื่อร่างกายได้รับสิ่งแปลกปลอม (Antigen) เข้าสู่กระแสเลือด',
      imageUrl: IMMUNE_PATH_SVG_DATA,
      imageCaption: 'ภาพที่ 2: เส้นทางการเปลี่ยนแปลงของ B-Lymphocyte หลังถูกกระตุ้น',
      stemBottom: 'จากแผนภาพ "เซลล์ Y" ที่เจริญเต็มที่จาก B-Lymphocyte เพื่อทำหน้าที่ผลิตและหลั่ง Antibody จำเพาะคือเซลล์ชนิดใด?',
      choices: ['Neutrophil', 'Plasma Cell', 'Macrophage', 'Basophil'],
      ans: 1,
      exp: 'เมื่อ B-Lymphocyte จับกับแอนติเจนจะแบ่งตัวและเปลี่ยนแปลงเป็น 2 กลุ่มคือ Plasma Cell (ทำหน้าที่สร้างและหลั่งแอนติบอดีจำนวนมาก) และ Memory B-Cell (จดจำเชื้อโรค)',
      shortcut: 'B-Cell แปลงร่างปล่อยกระสุน Antibody = Plasma Cell!',
      timeLimitMin: 12
    },
    {
      id: 'exq4',
      examSet: 'กลางภาค/ปลายภาค ม.ปลาย พ.ศ. 2568',
      examCategory: 'กลางภาค/ปลายภาค',
      year: '2568',
      difficulty: 'easy',
      type: 'mcq',
      chapter: 'เซลล์',
      stemTop: 'ระยะใดของการแบ่งเซลล์แบบ Mitosis ที่เส้นใยสปินเดิลดึงโครโมโซมมาเรียงตัวอยู่แนวระนาบกึ่งกลางเซลล์ (Metaphase plate) และเห็นรูปร่างโครโมโซมชัดเจนที่สุด?',
      imageUrl: '',
      imageCaption: '',
      stemBottom: '',
      choices: ['Prophase', 'Metaphase', 'Anaphase', 'Telophase'],
      ans: 1,
      exp: 'ระยะ Metaphase โครโมโซมหดตัวสั้นที่สุดและถูกดึงมาเรียงตัวที่กึ่งกลางเซลล์ จึงนิยมนำเซลล์ในระยะนี้มาศึกษาคาริโอไทป์ (Karyotype)',
      shortcut: 'M = Middle (เรียงตรงกลาง), A = Apart (ดึงแยกจากกัน)',
      timeLimitMin: 12
    },
    {
      id: 'exq5',
      examSet: 'A-Level ชีววิทยา พ.ศ. 2567',
      examCategory: 'A-Level',
      year: '2567',
      difficulty: 'medium',
      type: 'truefalse',
      chapter: 'เซลล์',
      stemTop: 'ข้อความต่อไปนี้ "ถูก" หรือ "ผิด": กระบวนการ Glycolysis ในการหายใจระดับเซลล์เกิดขึ้นภายใน Matrix ของไมโทคอนเดรีย และต้องใช้แก๊สออกซิเจนโดยตรง',
      imageUrl: '',
      imageCaption: '',
      stemBottom: '',
      choices: ['ถูก (True)', 'ผิด (False)'],
      ans: 1,
      exp: 'ผิด! กระบวนการ Glycolysis เกิดขึ้นที่ Cytosol (ไซโทซอล) ของไซโทพลาซึม และไม่จำเป็นต้องใช้แก๊สออกซิเจน จึงเกิดได้ทั้งในการหายใจแบบใช้ออกซิเจนและไม่ใช้ออกซิเจน',
      shortcut: 'Glycolysis = เกิดที่ Cytosol เสมอ ไม่ใช้ออกซิเจน ได้ 2 ATP สุทธิ',
      timeLimitMin: 12
    },
    {
      id: 'exq6',
      examSet: 'A-Level ชีววิทยา พ.ศ. 2569',
      examCategory: 'A-Level',
      year: '2569',
      difficulty: 'medium',
      type: 'image_break',
      chapter: 'สังเคราะห์แสง',
      stemTop: 'พิจารณาแผนภาพโครงสร้างคลอโรพลาสต์และบริเวณที่เกิดปฏิกิริยาการสังเคราะห์ด้วยแสงของพืช C3',
      imageUrl: CHLOROPLAST_SVG_DATA,
      imageCaption: 'ภาพที่ 3: คลอโรพลาสต์และตำแหน่งของปฏิกิริยา Calvin Cycle (บริเวณ Z)',
      stemBottom: 'บริเวณ Z ที่เป็นของเหลวภายในคลอโรพลาสต์และเป็นตำแหน่งที่เอนไซม์ RuBisCO ตรึง CO₂ ในวัฏจักรคัลวินคือส่วนใด?',
      choices: ['Stroma (สโตรมา)', 'Thylakoid Lumen', 'Cristae', 'Mitochondrial Matrix'],
      ans: 0,
      exp: 'Calvin Cycle (ปฏิกิริยาตรึงคาร์บอน) เกิดขึ้นในของเหลวที่เรียกว่า Stroma ของคลอโรพลาสต์ โดยใช้ ATP และ NADPH ที่ได้จาก Light Reaction บนเยื่อหุ้ม Thylakoid',
      shortcut: 'Light = เยื่อ Thylakoid · Calvin ตรึง CO₂ = ของเหลว Stroma',
      timeLimitMin: 12
    },
    {
      id: 'exq7',
      examSet: 'สอวน. ชีววิทยา พ.ศ. 2567',
      examCategory: 'สอวน. ชีววิทยา',
      year: '2567',
      difficulty: 'hard',
      type: 'mcq',
      chapter: 'ภูมิคุ้มกัน',
      stemTop: 'การฉีดเซรุ่มแก้พิษงู (Antivenom) ให้ผู้ป่วยที่ถูกงูกัดทันทีจัดเป็นการสร้างภูมิคุ้มกันประเภทใด และมีข้อจำกัดอย่างไร?',
      imageUrl: '',
      imageCaption: '',
      stemBottom: '',
      choices: [
        'ภูมิคุ้มกันรับมา (Passive Immunity) — ออกฤทธิ์ทันทีแต่ไม่สร้าง Memory Cell',
        'ภูมิคุ้มกันก่อเอง (Active Immunity) — ออกฤทธิ์ทันทีและอยู่ได้ตลอดชีวิต',
        'ภูมิคุ้มกันรับมา (Passive Immunity) — ต้องรอ 14 วันจึงจะเริ่มออกฤทธิ์',
        'ภูมิคุ้มกันก่อเอง (Active Immunity) — กระตุ้นให้ B-Cell หลั่งแอนติบอดีเอง'
      ],
      ans: 0,
      exp: 'เซรุ่มคือแอนติบอดีสำเร็จรูปที่ฉีดเข้าร่างกายโดยตรง จึงเป็น Passive Immunity ที่ช่วยลบล้างพิษได้ทันที แต่ร่างกายไม่ได้สร้าง Memory Cell ภูมิคุ้มกันจึงอยู่ได้ชั่วคราว',
      shortcut: 'วัคซีน = ก่อเอง (Active, ช้าแต่อยู่นาน) · เซรุ่ม = รับมา (Passive, เร็วแต่ชั่วคราว)',
      timeLimitMin: 12
    },
    {
      id: 'exq8',
      examSet: 'ข้อสอบคัดเลือก พ.ศ. 2566',
      examCategory: 'ข้อสอบคัดเลือก',
      year: '2566',
      difficulty: 'easy',
      type: 'mcq',
      chapter: 'นิเวศวิทยา',
      stemTop: 'ตามกฎการถ่ายทอดพลังงาน 10% ในโซ่อาหาร หากผู้ผลิต (พืช) มีพลังงานสะสม 25,000 กิโลแคลอรี ผู้บริโภคลำดับที่ 2 จะได้รับพลังงานประมาณเท่าใด?',
      imageUrl: '',
      imageCaption: '',
      stemBottom: '',
      choices: ['2,500 กิโลแคลอรี', '250 กิโลแคลอรี', '25 กิโลแคลอรี', '5,000 กิโลแคลอรี'],
      ans: 1,
      exp: 'ผู้ผลิต (25,000) → ผู้บริโภคลำดับที่ 1 ได้ 10% = 2,500 kcal → ผู้บริโภคลำดับที่ 2 ได้อีก 10% = 250 kcal ส่วนอีก 90% สูญเสียไปในรูปความร้อนและการหายใจ',
      shortcut: 'เลื่อนจุดทศนิยมทีละ 1 ขั้นต่อ 1 ลำดับ: พืช → ขั้น 1 (÷10) → ขั้น 2 (÷100)',
      timeLimitMin: 12
    },
    {
      id: 'exq9',
      examSet: 'กลางภาค/ปลายภาค ม.ปลาย พ.ศ. 2566',
      examCategory: 'กลางภาค/ปลายภาค',
      year: '2566',
      difficulty: 'medium',
      type: 'truefalse',
      chapter: 'ระบบประสาท',
      stemTop: 'ข้อความต่อไปนี้ "ถูก" หรือ "ผิด": ในระยะ Depolarization ของการเกิด Action Potential บนแอกซอน ช่องโซเดียมแบบเปิดปิดด้วยศักย์ไฟฟ้า (Voltage-gated Na⁺ channel) จะเปิดออกทำให้ Na⁺ ไหลเข้าสู่เซลล์อย่างรวดเร็ว',
      imageUrl: '',
      imageCaption: '',
      stemBottom: '',
      choices: ['ถูก (True)', 'ผิด (False)'],
      ans: 0,
      exp: 'ถูกต้อง! เมื่อถูกกระตุ้นถึง Threshold (-55 mV) ช่อง Voltage-gated Na⁺ จะเปิดออกอย่างรวดเร็ว ทำให้ประจุบวก Na⁺ ไหลเข้าเซลล์ ศักย์ไฟฟ้าเยื่อหุ้มเซลล์พุ่งขึ้นจาก -70 mV ไปประมาณ +30 mV',
      shortcut: 'Depolarization = Na⁺ พุ่งเข้า (+) · Repolarization = K⁺ ไหลออก (-)',
      timeLimitMin: 12
    },
    {
      id: 'exq10',
      examSet: 'สอวน. ชีววิทยา พ.ศ. 2568',
      examCategory: 'สอวน. ชีววิทยา',
      year: '2568',
      difficulty: 'hard',
      type: 'mcq',
      chapter: 'พันธุศาสตร์',
      stemTop: 'หากสายแม่แบบ DNA (Template strand) มีลำดับเบส 3\'-TAC GGC ATT-5\' สาย mRNA ที่ได้จากการถอดรหัส (Transcription) จะมีลำดับเบสอย่างไร?',
      imageUrl: '',
      imageCaption: '',
      stemBottom: '',
      choices: ['5\'-AUG CCG UAA-3\'', '3\'-AUG CCG UAA-5\'', '5\'-ATG CCG TAA-3\'', '5\'-UAC GGC AUU-3\''],
      ans: 0,
      exp: 'การถอดรหัสสร้างสาย mRNA จะสังเคราะห์ในทิศ 5\' → 3\' แบบแอนติพารัลเลลกับสายแม่แบบ 3\' → 5\' และใช้ Uracil (U) แทน Thymine (T): 3\'-TAC GGC ATT-5\' → 5\'-AUG CCG UAA-3\' (เริ่มด้วย Start codon AUG จบด้วย Stop codon UAA)',
      shortcut: 'mRNA ไม่มี T (เปลี่ยนเป็น U) และทิศต้องสวนกับ Template (3\'→5\' คู่กับ 5\'→3\')',
      timeLimitMin: 12
    }
  ];

  const EXAM_LS_KEY = 'awt_exam_bank_v2';
  const SHEET_URL_LS_KEY = 'awt_google_sheet_exam_url';

  function getGoogleSheetExamUrl() {
    try {
      const saved = typeof localStorage !== 'undefined' ? localStorage.getItem(SHEET_URL_LS_KEY) : '';
      const cfg = typeof window !== 'undefined' ? window.AWT_CONFIG || {} : {};
      return String(saved || cfg.googleSheetExamUrl || '').trim();
    } catch {
      return '';
    }
  }

  function saveGoogleSheetExamUrl(url) {
    try {
      if (typeof localStorage !== 'undefined') localStorage.setItem(SHEET_URL_LS_KEY, String(url || '').trim());
    } catch {}
  }

  function normalizeExamItem(q) {
    return {
      ...q,
      year: String(q.year || '2569'),
      examCategory: q.examCategory || (String(q.examSet || '').includes('สอวน') ? 'สอวน. ชีววิทยา' : 'A-Level'),
      difficulty: q.difficulty || 'medium',
      type: q.type || 'mcq',
      chapter: q.chapter || 'ทั่วไป'
    };
  }

  function getExamBank() {
    try {
      const raw = typeof localStorage !== 'undefined' ? localStorage.getItem(EXAM_LS_KEY) : null;
      if (raw) {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed) && parsed.length) return parsed.map(normalizeExamItem);
      }
      // Migrate any custom teacher-added questions from v1 without losing them
      const rawV1 = typeof localStorage !== 'undefined' ? localStorage.getItem('awt_exam_bank_v1') : null;
      if (rawV1) {
        const parsedV1 = JSON.parse(rawV1);
        const baseIds = new Set(DEFAULT_EXAM_BANK.map((x) => x.id));
        const custom = Array.isArray(parsedV1) ? parsedV1.filter((x) => x && !baseIds.has(x.id)).map(normalizeExamItem) : [];
        if (custom.length) {
          const merged = [...DEFAULT_EXAM_BANK, ...custom];
          saveExamBankLocal(merged);
          return merged;
        }
      }
    } catch {}
    return JSON.parse(JSON.stringify(DEFAULT_EXAM_BANK));
  }

  function saveExamBankLocal(list) {
    try {
      if (typeof localStorage !== 'undefined') localStorage.setItem(EXAM_LS_KEY, JSON.stringify(list));
    } catch {}
  }

  function getExamFacets(bank = getExamBank()) {
    const chapters = [...new Set(bank.map((q) => q.chapter).filter(Boolean))];
    const years = [...new Set(bank.map((q) => String(q.year || '2569')).filter(Boolean))].sort((a, b) => Number(b) - Number(a));
    const categories = [...new Set(bank.map((q) => q.examCategory || 'A-Level').filter(Boolean))];
    return { chapters, years, categories, total: bank.length };
  }

  function shuffleArr(arr) {
    const out = arr.slice();
    for (let i = out.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [out[i], out[j]] = [out[j], out[i]];
    }
    return out;
  }

  function buildExamSession(bank = getExamBank(), cfg = {}) {
    const topicMode = cfg.topicMode || 'mixed'; // 'mixed' | 'single' | 'weakness'
    const chapter = cfg.chapter || 'ALL';
    const year = cfg.year || 'ALL';
    const examCategory = cfg.examCategory || 'ALL';
    const qType = cfg.qType || 'ALL';
    const difficulty = cfg.difficulty || 'ALL';
    const weakChapters = Array.isArray(cfg.weakChapters) ? cfg.weakChapters : [];

    let list = bank.map(normalizeExamItem).filter((q) => {
      if (topicMode === 'single' && chapter !== 'ALL' && q.chapter !== chapter) return false;
      if (topicMode === 'weakness' && weakChapters.length && !weakChapters.includes(q.chapter)) return false;
      if (year !== 'ALL' && String(q.year) !== String(year)) return false;
      if (examCategory !== 'ALL' && q.examCategory !== examCategory) return false;
      if (qType !== 'ALL' && q.type !== qType) return false;
      if (difficulty !== 'ALL' && q.difficulty !== difficulty) return false;
      return true;
    });

    if (topicMode === 'mixed' || cfg.shuffleQuestions) {
      list = shuffleArr(list);
    }
    const lim = cfg.limit && cfg.limit !== 'ALL' ? Number(cfg.limit) : list.length;
    list = list.slice(0, Math.max(1, lim));

    if (cfg.shuffleChoices) {
      list = list.map((q) => {
        if (q.type === 'truefalse' || !Array.isArray(q.choices) || q.choices.length < 2) return q;
        const pairs = q.choices.map((text, origIdx) => ({ text, isAns: origIdx === Number(q.ans) }));
        const mixed = shuffleArr(pairs);
        return {
          ...q,
          choices: mixed.map((p) => p.text),
          ans: mixed.findIndex((p) => p.isAns)
        };
      });
    }

    const perQSec = cfg.examMode === 'speed' ? 45 : 90;
    const timeLimitSec = Math.max(180, list.length * perQSec);
    const parts = [];
    if (topicMode === 'weakness') parts.push('ชุดแก้จุดอ่อนอัตโนมัติ');
    else if (topicMode === 'single' && chapter !== 'ALL') parts.push(`แยกเรื่อง: ${chapter}`);
    else parts.push('คละเรื่อง');
    if (year !== 'ALL') parts.push(`พ.ศ. ${year}`);
    if (examCategory !== 'ALL') parts.push(examCategory);
    if (qType !== 'ALL') parts.push(qType === 'truefalse' ? 'ถูก/ผิด' : qType === 'image_break' ? 'มีภาพคั่น' : 'ตัวเลือก');
    return {
      questions: list,
      timeLimitSec,
      summaryLabel: parts.join(' · ')
    };
  }

  function analyzeExamResult(questions = [], answers = {}, timeSpentSec = 0) {
    const total = Math.max(1, questions.length);
    let correct = 0;
    const byChapMap = {};
    questions.forEach((q, i) => {
      const ok = answers[i] === q.ans;
      if (ok) correct += 1;
      const ch = q.chapter || 'ทั่วไป';
      if (!byChapMap[ch]) byChapMap[ch] = { chapter: ch, correct: 0, total: 0 };
      byChapMap[ch].total += 1;
      if (ok) byChapMap[ch].correct += 1;
    });
    const pct = Math.round((correct / total) * 100);
    const avgSecPerQ = Math.round(Math.max(1, Number(timeSpentSec || 0)) / total);
    const byChapter = Object.values(byChapMap)
      .map((c) => ({ ...c, pct: Math.round((c.correct / Math.max(1, c.total)) * 100) }))
      .sort((a, b) => a.pct - b.pct);
    const percentile = pct >= 90 ? 96 : pct >= 80 ? 88 : pct >= 70 ? 74 : pct >= 55 ? 58 : 35;
    const earnedPoints = Math.max(15, correct * 10 + (pct >= 80 ? 25 : 0));
    return { correct, total, pct, avgSecPerQ, byChapter, percentile, earnedPoints };
  }

  async function addExamQuestionToSheet(question) {
    const bank = getExamBank();
    const item = {
      id: question.id || ('exq_' + Date.now()),
      examSet: question.examSet || `${question.examCategory || 'A-Level'} พ.ศ. ${question.year || '2569'}`,
      examCategory: question.examCategory || 'A-Level',
      year: String(question.year || '2569'),
      difficulty: question.difficulty || 'medium',
      type: question.type || 'mcq',
      chapter: question.chapter || 'ทั่วไป',
      stemTop: question.stemTop || question.q || '',
      imageUrl: question.imageUrl || '',
      imageCaption: question.imageCaption || '',
      stemBottom: question.stemBottom || '',
      choices: question.type === 'truefalse' ? ['ถูก (True)', 'ผิด (False)'] : (question.choices || []),
      ans: Number(question.ans ?? question.answer ?? 0),
      exp: question.exp || question.explanation || '',
      shortcut: question.shortcut || '',
      timeLimitMin: Number(question.timeLimitMin || 12)
    };
    bank.push(item);
    saveExamBankLocal(bank);

    const sheetUrl = getGoogleSheetExamUrl();
    try {
      if (typeof fetch === 'function') {
        const resp = await fetch('/api/exam-sheets', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ action: 'add-question', sheetUrl, question: item })
        });
        if (resp.ok) {
          const out = await resp.json();
          return { ok: true, storage: out.storage || 'local-fallback', question: item, bank };
        }
      }
    } catch {}
    return { ok: true, storage: 'local-fallback', question: item, bank };
  }

  async function logExamAttemptToSheet(attempt) {
    const sheetUrl = getGoogleSheetExamUrl();
    try {
      if (typeof fetch === 'function') {
        const resp = await fetch('/api/exam-sheets', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ action: 'log-attempt', sheetUrl, ...attempt })
        });
        if (resp.ok) return await resp.json();
      }
    } catch {}
    return { ok: true, storage: 'local-fallback' };
  }

  async function logAttendanceToSheet(record) {
    const sheetUrl = getGoogleSheetExamUrl();
    try {
      if (typeof fetch === 'function') {
        const resp = await fetch('/api/exam-sheets', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ action: 'log-attendance', sheetUrl, record })
        });
        if (resp.ok) return await resp.json();
      }
    } catch {}
    return { ok: true, storage: 'local-fallback' };
  }

  async function syncAttendanceBulkToSheet(records = []) {
    const sheetUrl = getGoogleSheetExamUrl();
    try {
      if (typeof fetch === 'function') {
        const resp = await fetch('/api/exam-sheets', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ action: 'sync-attendance-bulk', sheetUrl, records })
        });
        if (resp.ok) return await resp.json();
      }
    } catch {}
    return { ok: true, storage: 'local-fallback', count: records.length };
  }

  async function explainQuestionWithSerine(question, pickedIdx) {
    const aiCfg = getSerineAiConfig();
    const endpoint = aiCfg.endpoint || '/api/serine-ai';
    const choices = Array.isArray(question?.choices) ? question.choices : ['ถูก (True)', 'ผิด (False)'];
    const correctIdx = Number(question?.ans ?? question?.answer ?? 0);
    const correctTxt = choices[correctIdx] || '';
    const hasPick = pickedIdx !== undefined && pickedIdx !== null;
    const pickedTxt = hasPick ? choices[Number(pickedIdx)] : '';
    const isRight = hasPick && Number(pickedIdx) === correctIdx;

    const fallback = {
      ok: true,
      mode: 'serine-local-tutor',
      whyCorrect: `คำตอบที่ถูกต้องคือ "${correctTxt}" — ${question?.exp || 'สอดคล้องกับหลักการสำคัญของบทเรียนนี้'}`,
      trapAnalysis: !hasPick
        ? `จุดที่ข้อสอบมักหลอกในบท${question?.chapter || 'นี้'}: ตรวจสอบคำสำคัญและเงื่อนไขในภาพ/โจทย์ให้ครบก่อนเลือกคำตอบ`
        : isRight
          ? `ยอดเยี่ยม! คุณเลือก "${pickedTxt}" ได้ถูกต้องแม่นยำ แสดงว่าเข้าใจคอนเซ็ปต์หลักของบท${question?.chapter || 'นี้'}แล้ว`
          : `คุณเลือก "${pickedTxt}" ซึ่งเป็นช้อยส์หลอกที่พบบ่อย ให้เปรียบเทียบจุดต่างหลักกับ "${correctTxt}" เพื่อให้จำแม่นขึ้นในสนามจริง`,
      shortcut: question?.shortcut || `ทริกจำเร็ว (${question?.chapter || 'Exam Tip'}): จับคู่คีย์เวิร์ดหลักของโจทย์เข้ากับ "${correctTxt}"`
    };

    try {
      if (typeof fetch !== 'function') return fallback;
      const resp = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          task: 'explain-question',
          question,
          pickedIdx,
          clientConfig: aiCfg.token ? { provider: aiCfg.provider, model: aiCfg.model, token: aiCfg.token } : { provider: aiCfg.provider, model: aiCfg.model }
        })
      });
      if (!resp.ok) return fallback;
      const data = await resp.json();
      if (data && data.ok && data.whyCorrect) return data;
    } catch {}
    return fallback;
  }

  // -------------------------------------------------------------------------
  // 8. Smart Mistake Notebook (Spaced Repetition) + Star Points & Daily Quests
  // -------------------------------------------------------------------------
  const MISTAKES_LS_KEY = 'awt_mistakes_v1';
  const REWARDS_LS_KEY = 'awt_rewards_v1';

  const DEFAULT_MISTAKES = [
    {
      id: 'exq3',
      chapter: 'ภูมิคุ้มกัน',
      stemTop: 'ศึกษาแผนผังการทำงานของระบบภูมิคุ้มกันแบบจำเพาะเมื่อร่างกายได้รับสิ่งแปลกปลอม (Antigen)',
      stemBottom: 'จากแผนภาพ "เซลล์ Y" ที่เจริญเต็มที่จาก B-Lymphocyte เพื่อทำหน้าที่ผลิตและหลั่ง Antibody จำเพาะคือเซลล์ชนิดใด?',
      choices: ['Neutrophil', 'Plasma Cell', 'Macrophage', 'Basophil'],
      ans: 1,
      wrongPicked: 0,
      exp: 'เมื่อ B-Lymphocyte จับกับแอนติเจนจะแบ่งตัวและเปลี่ยนแปลงเป็น Plasma Cell เพื่อสร้างและหลั่งแอนติบอดีจำเพาะ',
      shortcut: 'B-Cell แปลงร่างปล่อยกระสุน Antibody = Plasma Cell!',
      streakFix: 0,
      mastered: false,
      addedAt: '2 ธ.ค. 2569'
    },
    {
      id: 'exq5',
      chapter: 'เซลล์',
      type: 'truefalse',
      stemTop: 'ข้อความต่อไปนี้ "ถูก" หรือ "ผิด": กระบวนการ Glycolysis ในการหายใจระดับเซลล์เกิดขึ้นภายใน Matrix ของไมโทคอนเดรีย และต้องใช้แก๊สออกซิเจนโดยตรง',
      stemBottom: '',
      choices: ['ถูก (True)', 'ผิด (False)'],
      ans: 1,
      wrongPicked: 0,
      exp: 'ผิด! กระบวนการ Glycolysis เกิดขึ้นที่ Cytosol และไม่จำเป็นต้องใช้แก๊สออกซิเจน',
      shortcut: 'Glycolysis = เกิดที่ Cytosol เสมอ ไม่ใช้ออกซิเจน ได้ 2 ATP สุทธิ',
      streakFix: 1,
      mastered: false,
      addedAt: '3 ธ.ค. 2569'
    }
  ];

  function getMistakes() {
    try {
      const raw = typeof localStorage !== 'undefined' ? localStorage.getItem(MISTAKES_LS_KEY) : null;
      if (raw) {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed)) return parsed;
      }
    } catch {}
    if (isCleanProd()) return [];
    return JSON.parse(JSON.stringify(DEFAULT_MISTAKES));
  }

  function saveMistakes(list) {
    try {
      if (typeof localStorage !== 'undefined') localStorage.setItem(MISTAKES_LS_KEY, JSON.stringify(list));
    } catch {}
  }

  function recordExamMistakes(quizList, answersMap) {
    const cur = getMistakes();
    const todayStr = new Intl.DateTimeFormat('th-TH', { day: 'numeric', month: 'short', year: 'numeric' }).format(new Date());
    let added = 0;
    (quizList || []).forEach((q, i) => {
      if (answersMap[i] !== undefined && answersMap[i] !== q.ans) {
        const exists = cur.find((m) => m.id === q.id);
        if (exists) {
          exists.wrongPicked = answersMap[i];
          exists.streakFix = 0;
          exists.mastered = false;
        } else {
          cur.unshift({
            id: q.id || ('mk_' + Date.now() + '_' + i),
            chapter: q.chapter || 'ทั่วไป',
            type: q.type || 'mcq',
            stemTop: q.stemTop || q.q || '',
            imageUrl: q.imageUrl || '',
            imageCaption: q.imageCaption || '',
            stemBottom: q.stemBottom || '',
            choices: q.choices || ['ถูก (True)', 'ผิด (False)'],
            ans: q.ans,
            wrongPicked: answersMap[i],
            exp: q.exp || '',
            shortcut: q.shortcut || '',
            streakFix: 0,
            mastered: false,
            addedAt: todayStr
          });
          added += 1;
        }
      }
    });
    saveMistakes(cur);
    return { total: cur.filter((m) => !m.mastered).length, added };
  }

  const DEFAULT_REWARDS_STATE = {
    points: 240,
    streakDays: 5,
    quests: [
      { id: 'q1', title: 'เข้าเรียนหรือดูคอร์สคลิปจบ 1 บท', reward: 50, done: true, claimed: true },
      { id: 'q2', title: 'ทำสนามสอบจับเวลา 1 รอบ', reward: 60, done: true, claimed: false },
      { id: 'q3', title: 'แก้ข้อผิดในสมุดข้อผิดให้ถูก 1 ข้อ', reward: 40, done: false, claimed: false },
      { id: 'q4', title: 'ประเมินความเข้าใจหลังเรียน (Pulse)', reward: 20, done: false, claimed: false }
    ],
    redeemed: []
  };

  const REWARD_SHOP = [
    { id: 'rw1', title: 'คูปองส่วนลดต่อคอร์ส ฿200', desc: 'ใช้ลดราคาเมื่อต่อคอร์ส 10 / 20 / 30 ชม. หรือคอร์สคลิป', cost: 150, codePrefix: 'AW-STAR200', badge: 'ส่วนลดยอดนิยม' },
    { id: 'rw2', title: 'สิทธิ์ติวเสริมพิเศษตัวต่อตัว 30 นาที', desc: 'เลือกบทที่ยังไม่มั่นใจให้ครูติวเจาะเดี่ยวเพิ่มฟรี', cost: 220, codePrefix: 'AW-TUTOR30', badge: 'VIP สิทธิพิเศษ' },
    { id: 'rw3', title: 'ปลดล็อกชีทเก็งข้อสอบลับ A-Level (PDF)', desc: 'รวม 30 ข้อเก็งแม่นพร้อมเฉลยละเอียดทุกบรรทัด', cost: 100, codePrefix: 'AW-SECRET30', badge: 'ชีทพิเศษ' }
  ];

  function getRewardsState() {
    try {
      const raw = typeof localStorage !== 'undefined' ? localStorage.getItem(REWARDS_LS_KEY) : null;
      if (raw) return JSON.parse(raw);
    } catch {}
    if (isCleanProd()) {
      return {
        points: 0,
        streakDays: 0,
        claimed: [],
        quests: (DEFAULT_REWARDS_STATE.quests || []).map((q) => ({ ...q, done: false }))
      };
    }
    return JSON.parse(JSON.stringify(DEFAULT_REWARDS_STATE));
  }

  function saveRewardsState(st) {
    try {
      if (typeof localStorage !== 'undefined') localStorage.setItem(REWARDS_LS_KEY, JSON.stringify(st));
    } catch {}
  }

  function socraticHintReply(prompt, hintStep = 1, hasImage = false) {
    const q = String(prompt || '').trim();
    if (hasImage) {
      return `✦ [โหมดใบ้ทีละขั้น · ขั้นที่ ${hintStep}] Serine AI ได้รับภาพโจทย์ของคุณแล้ว!\n• ใบ้ที่ 1: สังเกตคีย์เวิร์ดหรือสัญลักษณ์หลักในภาพ (เช่น ทิศทางลูกศร, 3'→5', หรือชื่อเซลล์เป้าหมาย)\n• ใบ้ที่ 2: ตัดตัวเลือกที่ขัดกับตำแหน่ง/หน้าที่ในภาพออกก่อน 2 ข้อ\n• ลองพิมพ์คำตอบที่คุณคิดได้มาได้เลย หรือกดส่งอีกครั้งเพื่อดูเฉลยเต็มครับ 💡`;
    }
    if (hintStep <= 1) {
      return `💡 [ใบ้ขั้นที่ 1] สำหรับคำถาม "${q.slice(0, 60)}"\nลองแยกออกเป็น 2 ส่วนก่อนครับ:\n1) โจทย์กำลังถามถึง "ตำแหน่งที่เกิด" หรือ "หน้าที่ของโครงสร้าง/เอนไซม์"?\n2) คีย์เวิร์ดตัวไหนในโจทย์ที่ช่วยตัดตัวเลือกหลอกออกได้ทันที?\n\nลองตอบตามใบ้ หรือพิมพ์ "ขอใบ้เพิ่ม" เพื่อดูใบ้ขั้นที่ 2 ครับ!`;
    }
    return `💡 [ใบ้ขั้นที่ 2 — ใกล้เฉลยแล้ว!]\n• จุดสังเกตสำคัญ: ให้ย้อนเทียบความต่างระหว่างคู่คำศัพท์ที่มักสลับกันในบทนี้ (เช่น Mitosis vs Meiosis, Transcription vs Translation, หรือ Plasma Cell vs Memory Cell)\n• เมื่อเทียบคีย์เวิร์ดตรงตัวแล้ว จะเหลือตัวเลือกที่ถูกต้องเพียง 1 ข้อครับ — พิมพ์คำตอบที่มั่นใจส่งมาให้ Serine AI ตรวจได้เลย ✦`;
  }

  // -------------------------------------------------------------------------
  // 9. Full Membership Suite: Tiers, Official Receipts PNG, Sheet Downloader,
  //    Points Ledger & Real Checkout Discount Coupons
  // -------------------------------------------------------------------------
  const MEMBER_LS_KEY = 'awt_member_profile_v1';
  const RECEIPTS_LS_KEY = 'awt_receipts_v1';
  const COUPONS_LS_KEY = 'awt_coupons_v1';
  const SHEETS_LS_KEY = 'awt_sheets_v1';
  const LEDGER_LS_KEY = 'awt_points_ledger_v1';

  const MEMBERSHIP_TIERS = [
    { id: 'pearl', name: 'Pearl Scholar', thName: 'สมาชิกระดับเพิร์ล', minPts: 0, multiplier: 1.0, discountPct: 0, perks: ['สะสมแต้มดาว 1.0x ทุกการเรียน', 'ดาวน์โหลดชีทเรียนมาตรฐานไม่จำกัด', 'ออกใบเสร็จรับเงินดิจิทัล PNG'] },
    { id: 'sky', name: 'Sky Scholar', thName: 'สมาชิกระดับสกาย', minPts: 300, multiplier: 1.2, discountPct: 3, perks: ['สะสมแต้มดาวไวขึ้น 1.2x', 'ส่วนลดต่อคอร์สเพิ่ม 3%', 'ปลดล็อกชีทสรุปพิเศษระดับ Sky+'] },
    { id: 'sapphire', name: 'Sapphire VIP', thName: 'สมาชิกระดับแซฟไฟร์ VIP', minPts: 700, multiplier: 1.5, discountPct: 5, perks: ['สะสมแต้มดาวไวขึ้น 1.5x', 'ส่วนลดต่อคอร์สเพิ่ม 5%', 'สิทธิ์จองสล็อตติวชดเชยล่วงหน้า'] },
    { id: 'champagne', name: 'Champagne Crown', thName: 'สมาชิกระดับแชมเปญคราวน์', minPts: 1500, multiplier: 2.0, discountPct: 10, perks: ['สะสมแต้มดาวสูงสุด 2.0x', 'ส่วนลดต่อคอร์สสูงสุด 10%', 'ติวเสริมเดี่ยวฟรีเดือนละ 1 ครั้ง'] }
  ];

  function computeMembershipTier(lifetimePoints = 340) {
    const pts = Math.max(0, Number(lifetimePoints || 0));
    let cur = MEMBERSHIP_TIERS[0];
    let next = MEMBERSHIP_TIERS[1];
    for (let i = 0; i < MEMBERSHIP_TIERS.length; i++) {
      if (pts >= MEMBERSHIP_TIERS[i].minPts) {
        cur = MEMBERSHIP_TIERS[i];
        next = MEMBERSHIP_TIERS[i + 1] || null;
      }
    }
    const progressPct = next
      ? Math.max(0, Math.min(100, Math.round(((pts - cur.minPts) / Math.max(1, next.minPts - cur.minPts)) * 100)))
      : 100;
    const ptsToNext = next ? Math.max(0, next.minPts - pts) : 0;
    return { current: cur, next, lifetimePoints: pts, progressPct, ptsToNext };
  }

  function getMemberProfile(defaults = {}) {
    const clean = isCleanProd();
    const base = clean ? {
      memberNo: defaults.memberNo || '',
      nickname: defaults.nickname || '',
      school: defaults.school || '',
      grade: defaults.grade || '',
      parentPhone: defaults.parentPhone || '',
      joinedAt: defaults.joinedAt || new Intl.DateTimeFormat('th-TH', { month: 'long', year: 'numeric' }).format(new Date()),
      lifetimePoints: 0,
      lastCheckInDate: ''
    } : {
      memberNo: defaults.memberNo || 'AW-MEM-024',
      nickname: defaults.nickname || 'น้องอารียา',
      school: defaults.school || 'โรงเรียนเตรียมอุดมศึกษา',
      grade: defaults.grade || 'ม.6 · สายวิทย์-คณิต',
      parentPhone: defaults.parentPhone || '089-456-7890',
      joinedAt: defaults.joinedAt || 'มกราคม 2569',
      lifetimePoints: 360,
      lastCheckInDate: ''
    };
    try {
      const raw = typeof localStorage !== 'undefined' ? localStorage.getItem(MEMBER_LS_KEY) : null;
      if (raw) return { ...base, ...JSON.parse(raw) };
    } catch {}
    return base;
  }

  function saveMemberProfile(prof) {
    try {
      if (typeof localStorage !== 'undefined') localStorage.setItem(MEMBER_LS_KEY, JSON.stringify(prof));
    } catch {}
  }

  function getPointsLedger() {
    const fallback = isCleanProd() ? [] : [
      { id: 'lg1', delta: 60, reason: 'ทำสนามสอบจับเวลา A-Level ชุดรวม', date: '5 ธ.ค. 2569' },
      { id: 'lg2', delta: 178, reason: 'ชำระค่าเรียนแพ็กเกจ 20 ชม. (฿8,900)', date: '1 พ.ย. 2569' },
      { id: 'lg3', delta: 50, reason: 'เรียนจบคอร์สคลิป EP.1–EP.2', date: '25 พ.ย. 2569' },
      { id: 'lg4', delta: 40, reason: 'เข้าเรียนสม่ำเสมอครบ 4 ครั้งติด', date: '1 ธ.ค. 2569' }
    ];
    try {
      const raw = typeof localStorage !== 'undefined' ? localStorage.getItem(LEDGER_LS_KEY) : null;
      if (raw) return JSON.parse(raw);
    } catch {}
    return fallback;
  }

  function awardMemberPoints(baseAmount, reason, applyMultiplier = true) {
    const prof = getMemberProfile();
    const tier = computeMembershipTier(prof.lifetimePoints);
    const mult = applyMultiplier && baseAmount > 0 ? tier.current.multiplier : 1;
    const finalDelta = baseAmount > 0 ? Math.round(baseAmount * mult) : Math.round(baseAmount);
    const rw = getRewardsState();
    rw.points = Math.max(0, Number(rw.points || 0) + finalDelta);
    saveRewardsState(rw);
    if (finalDelta > 0) {
      prof.lifetimePoints = Number(prof.lifetimePoints || 0) + finalDelta;
      saveMemberProfile(prof);
    }
    const ledger = getPointsLedger();
    const dateStr = new Intl.DateTimeFormat('th-TH', { day: 'numeric', month: 'short', year: 'numeric' }).format(new Date());
    ledger.unshift({ id: 'lg_' + Date.now(), delta: finalDelta, reason, date: dateStr });
    try {
      if (typeof localStorage !== 'undefined') localStorage.setItem(LEDGER_LS_KEY, JSON.stringify(ledger.slice(0, 30)));
    } catch {}
    return { delta: finalDelta, points: rw.points, lifetimePoints: prof.lifetimePoints };
  }

  function dailyMemberCheckIn() {
    const todayStr = new Date().toISOString().slice(0, 10);
    const prof = getMemberProfile();
    if (prof.lastCheckInDate === todayStr) return { ok: false, already: true };
    prof.lastCheckInDate = todayStr;
    saveMemberProfile(prof);
    const rw = getRewardsState();
    rw.streakDays = Number(rw.streakDays || 0) + 1;
    saveRewardsState(rw);
    const res = awardMemberPoints(15, 'เช็กอินสมาชิกรายวัน (Daily Check-in)');
    return { ok: true, already: false, ...res, streakDays: rw.streakDays };
  }

  const DEFAULT_COUPONS = [
    { id: 'cp_welcome', code: 'AW-WELCOME100', title: 'คูปองต้อนรับสมาชิก AreWarin', discount: 100, minSpend: 500, expires: '31 มี.ค. 2570', used: false, source: 'สิทธิพิเศษสมาชิก' },
    { id: 'cp_bio200', code: 'AW-SKY200', title: 'ส่วนลดสมาชิกระดับ Sky Scholar', discount: 200, minSpend: 2000, expires: '30 เม.ย. 2570', used: false, source: 'ระดับ Sky Scholar' }
  ];

  const PROMO_CODES = {
    AREWARIN150: { title: 'โค้ดส่วนลดพิเศษ AREWARIN150', discount: 150, minSpend: 500 },
    NEWTERM300: { title: 'โค้ดต้อนรับเปิดเทอม ลด ฿300', discount: 300, minSpend: 3000 },
    VIP500: { title: 'โค้ด VIP ส่วนลดแพ็กเกจใหญ่ ฿500', discount: 500, minSpend: 5000 }
  };

  function getCoupons() {
    try {
      const raw = typeof localStorage !== 'undefined' ? localStorage.getItem(COUPONS_LS_KEY) : null;
      if (raw) {
        const arr = JSON.parse(raw);
        if (Array.isArray(arr)) return arr;
      }
    } catch {}
    if (isCleanProd()) return [];
    return JSON.parse(JSON.stringify(DEFAULT_COUPONS));
  }

  function saveCoupons(list) {
    try {
      if (typeof localStorage !== 'undefined') localStorage.setItem(COUPONS_LS_KEY, JSON.stringify(list));
    } catch {}
  }

  function claimPromoCode(rawCode) {
    const code = String(rawCode || '').trim().toUpperCase();
    if (!code) return { ok: false, error: 'กรุณากรอกรหัสคูปอง' };
    const list = getCoupons();
    if (list.some((c) => c.code === code)) return { ok: false, error: 'คุณมีคูปองรหัสนี้อยู่ในกระเป๋าแล้ว' };
    const spec = PROMO_CODES[code];
    if (!spec) return { ok: false, error: 'ไม่พบรหัสคูปอง (ลองกรอก AREWARIN150 หรือ NEWTERM300)' };
    const item = { id: 'cp_' + Date.now(), code, title: spec.title, discount: spec.discount, minSpend: spec.minSpend, expires: '30 มิ.ย. 2570', used: false, source: 'กรอกรหัสโค้ด' };
    list.unshift(item);
    saveCoupons(list);
    return { ok: true, coupon: item };
  }

  function markCouponUsed(code) {
    if (!code) return;
    const list = getCoupons();
    const target = list.find((c) => c.code === code && !c.used);
    if (target) {
      target.used = true;
      target.usedAt = new Intl.DateTimeFormat('th-TH', { day: 'numeric', month: 'short', year: 'numeric' }).format(new Date());
      saveCoupons(list);
    }
  }

  const DEFAULT_RECEIPTS = [
    {
      id: 'rcp1',
      receiptNo: 'RCP-2569-0108',
      date: '20 พ.ย. 2569',
      studentName: 'น้องอารียา วรินทร์',
      memberNo: 'AW-MEM-024',
      item: 'คอร์สคลิป: พิชิตชีววิทยา A-Level ครบทุกบท (HD)',
      courseType: 'คอร์สคลิป',
      subtotal: 4100,
      discount: 200,
      couponCode: 'AW-STAR200',
      total: 3900,
      method: 'PromptPay QR',
      status: 'paid'
    },
    {
      id: 'rcp2',
      receiptNo: 'RCP-2569-0094',
      date: '1 พ.ย. 2569',
      studentName: 'น้องอารียา วรินทร์',
      memberNo: 'AW-MEM-024',
      item: 'ชีววิทยา ม.ปลาย เข้มข้น (แพ็กเกจ 20 ชม.)',
      courseType: 'รายคอร์ส 20 ชม.',
      subtotal: 8900,
      discount: 0,
      couponCode: '',
      total: 8900,
      method: 'PromptPay QR',
      status: 'paid'
    }
  ];

  function getReceipts() {
    try {
      const raw = typeof localStorage !== 'undefined' ? localStorage.getItem(RECEIPTS_LS_KEY) : null;
      if (raw) {
        const arr = JSON.parse(raw);
        if (Array.isArray(arr) && (arr.length || isCleanProd())) return arr;
      }
    } catch {}
    if (isCleanProd()) return [];
    return JSON.parse(JSON.stringify(DEFAULT_RECEIPTS));
  }

  function addReceipt(rec) {
    const list = getReceipts();
    const numSeq = 109 + list.length;
    const item = {
      id: 'rcp_' + Date.now(),
      receiptNo: rec.receiptNo || `RCP-2569-0${numSeq}`,
      date: rec.date || new Intl.DateTimeFormat('th-TH', { day: 'numeric', month: 'short', year: 'numeric' }).format(new Date()),
      studentName: rec.studentName || 'น้องอารียา วรินทร์',
      memberNo: rec.memberNo || 'AW-MEM-024',
      item: rec.item || 'ค่าเรียน AreWarin Tutor',
      courseType: rec.courseType || 'รายคอร์ส',
      subtotal: Number(rec.subtotal ?? rec.total ?? 0),
      discount: Number(rec.discount || 0),
      couponCode: rec.couponCode || '',
      total: Number(rec.total ?? 0),
      method: rec.method || 'PromptPay QR',
      status: 'paid'
    };
    list.unshift(item);
    try {
      if (typeof localStorage !== 'undefined') localStorage.setItem(RECEIPTS_LS_KEY, JSON.stringify(list));
    } catch {}
    return item;
  }

  function downloadReceiptPng(rec) {
    if (typeof document === 'undefined' || !rec) return;
    const canvas = document.createElement('canvas');
    canvas.width = 760;
    canvas.height = 980;
    const ctx = canvas.getContext('2d');

    const bg = ctx.createLinearGradient(0, 0, 760, 980);
    bg.addColorStop(0, '#eef5ff');
    bg.addColorStop(0.55, '#ffffff');
    bg.addColorStop(1, '#fdf4df');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, 760, 980);

    const hdr = ctx.createLinearGradient(0, 0, 760, 190);
    hdr.addColorStop(0, '#133575');
    hdr.addColorStop(0.6, '#215ac0');
    hdr.addColorStop(1, '#4c9cf5');
    ctx.fillStyle = hdr;
    ctx.fillRect(0, 0, 760, 188);
    ctx.fillStyle = '#f0cb75';
    ctx.fillRect(0, 188, 760, 6);

    ctx.fillStyle = '#fce9b8';
    ctx.font = '700 18px sans-serif';
    ctx.fillText('✦ AREWARIN TUTOR · OFFICIAL RECEIPT', 48, 62);
    ctx.fillStyle = '#ffffff';
    ctx.font = '700 34px sans-serif';
    ctx.fillText('ใบเสร็จรับเงินอย่างเป็นทางการ', 48, 114);
    ctx.fillStyle = 'rgba(235,245,255,0.92)';
    ctx.font = '500 18px sans-serif';
    ctx.fillText(`เลขที่ใบเสร็จ: ${rec.receiptNo}   ·   วันที่ออก: ${rec.date}`, 48, 152);

    // Paid Seal
    ctx.save();
    ctx.translate(615, 108);
    ctx.rotate(-0.14);
    ctx.strokeStyle = '#fce5a2';
    ctx.lineWidth = 4;
    ctx.strokeRect(-72, -26, 144, 52);
    ctx.fillStyle = '#fce5a2';
    ctx.font = '800 22px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('PAID ✓', 0, 8);
    ctx.restore();
    ctx.textAlign = 'left';

    // Student Info Card
    ctx.fillStyle = '#ffffff';
    ctx.strokeStyle = '#dfeaf8';
    ctx.lineWidth = 2;
    ctx.fillRect(48, 230, 664, 142);
    ctx.strokeRect(48, 230, 664, 142);
    ctx.fillStyle = '#5d799c';
    ctx.font = '700 15px sans-serif';
    ctx.fillText('ออกให้แก่นักเรียน / สมาชิก', 72, 266);
    ctx.fillStyle = '#172b4d';
    ctx.font = '700 24px sans-serif';
    ctx.fillText(rec.studentName || 'นักเรียน AreWarin', 72, 304);
    ctx.fillStyle = '#365278';
    ctx.font = '500 17px sans-serif';
    ctx.fillText(`รหัสสมาชิก: ${rec.memberNo}   ·   ช่องทางชำระ: ${rec.method}`, 72, 342);

    // Item Breakdown Card
    ctx.fillStyle = '#ffffff';
    ctx.strokeStyle = '#e7cfa0';
    ctx.fillRect(48, 404, 664, 340);
    ctx.strokeRect(48, 404, 664, 340);

    ctx.fillStyle = '#5d799c';
    ctx.font = '700 15px sans-serif';
    ctx.fillText('รายการชำระเงิน', 72, 444);
    ctx.fillStyle = '#172b4d';
    ctx.font = '700 21px sans-serif';
    ctx.fillText(String(rec.item || '').slice(0, 44), 72, 484);
    ctx.fillStyle = '#2561c7';
    ctx.font = '600 16px sans-serif';
    ctx.fillText(`ประเภท: ${rec.courseType}`, 72, 516);

    ctx.strokeStyle = '#eef2f8';
    ctx.beginPath(); ctx.moveTo(72, 544); ctx.lineTo(688, 544); ctx.stroke();

    const row = (yPos, label, val, color = '#172b4d', bold = false) => {
      ctx.fillStyle = color;
      ctx.font = `${bold ? '700 24px' : '500 19px'} sans-serif`;
      ctx.fillText(label, 72, yPos);
      ctx.textAlign = 'right';
      ctx.fillText(val, 688, yPos);
      ctx.textAlign = 'left';
    };
    row(586, 'ยอดรวมก่อนส่วนลด', `฿${Number(rec.subtotal || rec.total).toLocaleString('th-TH')}`);
    row(628, rec.couponCode ? `ส่วนลดคูปอง (${rec.couponCode})` : 'ส่วนลดคูปอง', rec.discount > 0 ? `-฿${Number(rec.discount).toLocaleString('th-TH')}` : '฿0', rec.discount > 0 ? '#0f766e' : '#5d799c');
    ctx.strokeStyle = '#e7cfa0';
    ctx.beginPath(); ctx.moveTo(72, 656); ctx.lineTo(688, 656); ctx.stroke();
    row(706, 'ยอดชำระสุทธิ (ชำระแล้ว)', `฿${Number(rec.total || 0).toLocaleString('th-TH')}`, '#133575', true);

    ctx.fillStyle = '#5d799c';
    ctx.font = '500 15px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('สถาบันกวดวิชา AreWarin Tutor · ใบเสร็จอิเล็กทรอนิกส์ออกโดยระบบอัตโนมัติ', 380, 820);
    ctx.fillText('ขอบคุณที่ไว้วางใจเรียนกับ AreWarin Tutor ✦', 380, 852);

    const a = document.createElement('a');
    a.href = canvas.toDataURL('image/png');
    a.download = `arewarin-receipt-${rec.receiptNo}.png`;
    a.click();
  }

  const DEFAULT_STUDY_SHEETS = [
    { id: 'sh1', kind: 'PDF', chapter: 'พันธุศาสตร์', title: 'ชีทสรุปพันธุศาสตร์และโครงสร้าง DNA (ฉบับเต็ม)', pages: '24 หน้า', size: '3.4 MB', tierReq: 'pearl', downloads: 42, downloaded: true, fav: true, summary: 'สรุปครบ DNA Replication, Transcription, Translation, กฎของเมนเดล พร้อมสูตรคำนวณความน่าจะเป็นและโจทย์ท้ายบท 25 ข้อ' },
    { id: 'sh2', kind: 'PDF', chapter: 'ภูมิคุ้มกัน', title: 'แผนภาพกลไกระบบภูมิคุ้มกัน B-Cell & T-Cell + วัคซีน', pages: '16 หน้า', size: '2.8 MB', tierReq: 'sky', downloads: 31, downloaded: false, fav: false, summary: 'สรุปแผนภาพจำง่ายใน 1 หน้า แยก Plasma Cell vs Memory B-Cell, Helper T-Cell vs Cytotoxic T-Cell และแนวข้อสอบ A-Level 5 ปีย้อนหลัง' },
    { id: 'sh3', kind: 'SLIDE', chapter: 'การแบ่งเซลล์', title: 'สไลด์เจาะลึก Mitosis & Meiosis จุดออกสอบบ่อย', pages: '35 สไลด์', size: '5.1 MB', tierReq: 'pearl', downloads: 28, downloaded: false, fav: false, summary: 'ตารางเปรียบเทียบ Prophase I – Telophase II, จุดเกิด Crossing Over และจำนวนโครโมโซม/โครมาทิดในแต่ละระยะ' },
    { id: 'sh4', kind: 'PDF', chapter: 'เก็งข้อสอบ', title: '✦ ชีทเก็งข้อสอบลับ A-Level ชีววิทยา 30 ข้อเด็ด (Sky+)', pages: '28 หน้า', size: '4.2 MB', tierReq: 'sky', downloads: 19, downloaded: false, fav: true, summary: 'คัดเฉพาะข้อสอบออกบ่อยพร้อมเทคนิคตัดช้อยส์ไวใน 45 วินาที เฉพาะสมาชิก AreWarin ระดับ Sky Scholar ขึ้นไป' },
    { id: 'sh5', kind: 'VIDEO', chapter: 'เซลล์', title: 'คลิปทบทวนย้อนหลัง: โครงสร้างเซลล์และการลำเลียงสาร', pages: '48 นาที', size: 'HD 1080p', tierReq: 'pearl', downloads: 36, downloaded: false, fav: false, summary: 'สรุปออร์แกเนลล์ที่มีเยื่อหุ้ม 0/1/2 ชั้น และกลไก Active/Passive Transport แบบเห็นภาพชัดเจน' }
  ];

  function getStudySheets() {
    try {
      const raw = typeof localStorage !== 'undefined' ? localStorage.getItem(SHEETS_LS_KEY) : null;
      if (raw) {
        const arr = JSON.parse(raw);
        if (Array.isArray(arr) && arr.length) return arr;
      }
    } catch {}
    return JSON.parse(JSON.stringify(DEFAULT_STUDY_SHEETS));
  }

  function saveStudySheets(list) {
    try {
      if (typeof localStorage !== 'undefined') localStorage.setItem(SHEETS_LS_KEY, JSON.stringify(list));
    } catch {}
  }

  function downloadStudySheet(sheet) {
    if (typeof document === 'undefined' || !sheet) return;
    const htmlDoc = `<!doctype html><html lang="th"><head><meta charset="utf-8"/><title>${sheet.title}</title><style>body{font-family:'IBM Plex Sans Thai',sans-serif;max-width:760px;margin:32px auto;padding:24px;color:#172b4d;line-height:1.7}header{background:linear-gradient(135deg,#133575,#2d74dc);color:#fff;padding:24px;border-radius:18px;border-bottom:4px solid #f0cb75}h1{margin:6px 0 4px;font-size:22px}.box{margin-top:20px;padding:18px;border-radius:14px;background:#f8fbff;border:1px solid #d7e6f9}.foot{margin-top:28px;font-size:12px;color:#64748b;text-align:center}</style></head><body><header><div>✦ AREWARIN TUTOR · OFFICIAL STUDY SHEET</div><h1>${sheet.title}</h1><div>หมวด: ${sheet.chapter} · ${sheet.pages} · ${sheet.size}</div></header><div class="box"><h3>สรุปเนื้อหาสำคัญในชุดนี้</h3><p>${sheet.summary}</p><p><strong>คำแนะนำจากครูผู้สอน:</strong> อ่านทบทวนก่อนเข้าคลาส 15 นาที แล้วลองทำข้อสอบจับเวลาในสนามสอบ AreWarin เพื่อทดสอบความจำ</p></div><div class="foot">เอกสารประกอบการเรียนสำหรับสมาชิก AreWarin Tutor เท่านั้น (กด Ctrl+P เพื่อบันทึกเป็น PDF)</div></body></html>`;
    const blob = new Blob([htmlDoc], { type: 'text/html;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `arewarin-sheet-${sheet.id}.html`;
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1200);
  }

  // -------------------------------------------------------------------------
  // 10. Living Sky & Aurora Time Engine + AI Faculty Discovery + Daily Biology AI
  // -------------------------------------------------------------------------
  const SKY_MOODS = {
    dawn: {
      mood: 'dawn',
      label: 'เช้าฟ้ามุกใส',
      shortLabel: 'เช้า',
      icon: '☀',
      greeting: 'สวัสดีตอนเช้า',
      subMessage: 'เช้านี้ฟ้าใสมาก พร้อมเก็บคะแนนบทใหม่กันนะ ✦',
      starVisible: false
    },
    afternoon: {
      mood: 'afternoon',
      label: 'บ่ายแสงอุ่น',
      shortLabel: 'บ่าย',
      icon: '🌤',
      greeting: 'สวัสดีตอนบ่าย',
      subMessage: 'แวะจิบน้ำเติมพลัง แล้วมาลุยต่ออีกนิดกันนะ ✦',
      starVisible: false
    },
    sunset: {
      mood: 'sunset',
      label: 'เย็นทองแชมเปญ',
      shortLabel: 'เย็น',
      icon: '🌅',
      greeting: 'สวัสดีตอนเย็น',
      subMessage: 'วันนี้เก่งมากแล้ว มาเก็บทวนเบาๆ กับ Serine AI กัน ✨',
      starVisible: true
    },
    night: {
      mood: 'night',
      label: 'ค่ำคืนดาวระยิบ',
      shortLabel: 'ค่ำ',
      icon: '🌙',
      greeting: 'สวัสดีตอนค่ำ',
      subMessage: 'ดาวเป็นเพื่อนอ่านหนังสือคืนนี้นะ อย่าลืมพักสายตาด้วยล่ะ ✦',
      starVisible: true
    }
  };

  function getBangkokHour(nowDate = new Date()) {
    try {
      const h = Number(new Intl.DateTimeFormat('en-US', { timeZone: 'Asia/Bangkok', hour: '2-digit', hour12: false }).format(nowDate));
      return Number.isFinite(h) ? h % 24 : nowDate.getHours();
    } catch {
      return nowDate.getHours();
    }
  }

  function getLivingSkyState(overrideMode = 'auto', nowDate = new Date()) {
    const h = getBangkokHour(nowDate);
    const autoMood = h >= 5 && h < 12 ? 'dawn' : h >= 12 && h < 17 ? 'afternoon' : h >= 17 && h < 20 ? 'sunset' : 'night';
    const picked = overrideMode && overrideMode !== 'auto' && SKY_MOODS[overrideMode] ? overrideMode : autoMood;
    return {
      ...SKY_MOODS[picked],
      autoMood,
      isAuto: !overrideMode || overrideMode === 'auto',
      hour: h
    };
  }

  // AI Faculty & Career Discovery Engine
  const FACULTY_QUIZ = [
    {
      id: 'fq1',
      title: 'ถ้าเลือกงานที่ทำแล้วมีความสุขที่สุด คุณเห็นภาพตัวเองกำลังทำอะไร?',
      options: [
        { id: 'patient', label: '🩺 ดูแลรักษาคนไข้ ตรวจวินิจฉัยโรคโดยตรง', tags: { med: 4, dent: 3, neuro: 2 } },
        { id: 'lab', label: '🧬 วิจัยในห้องแล็บ ค้นพบยา ยีน หรือนวัตกรรมใหม่', tags: { biotech: 4, pharm: 3, medtech: 3 } },
        { id: 'craft', label: '✨ งานละเอียดประณีต ผสมศิลปะกับวิทยาศาสตร์', tags: { dent: 4, biomed: 3, pharm: 2 } },
        { id: 'animal', label: '🐾 ดูแลรักษาสัตว์และอนุรักษ์ระบบนิเวศ', tags: { vet: 5, biotech: 1 } }
      ]
    },
    {
      id: 'fq2',
      title: 'บทเรียนชีววิทยาแนวไหนที่เรียนแล้วรู้สึก "อิน" ที่สุด?',
      options: [
        { id: 'human', label: '❤️ ร่างกายมนุษย์ ระบบภูมิคุ้มกัน และกลไกโรค', tags: { med: 4, medtech: 3, pharm: 2 } },
        { id: 'dna', label: '🧪 พันธุศาสตร์ DNA การตัดต่อยีน และระดับโมเลกุล', tags: { biotech: 4, pharm: 3, medtech: 2 } },
        { id: 'brain', label: '🧠 ระบบประสาท สมอง พฤติกรรม และจิตใจมนุษย์', tags: { neuro: 5, med: 2 } },
        { id: 'tech', label: '🤖 ชีวะผสมเทคโนโลยี เครื่องมือแพทย์ และข้อมูล', tags: { biomed: 5, medtech: 2, biotech: 2 } }
      ]
    },
    {
      id: 'fq3',
      title: 'วิชาคู่ขนานกับชีววิทยาที่คุณรู้สึกถนัดหรือชอบที่สุดคือ?',
      options: [
        { id: 'chem', label: '⚗️ เคมี — ชอบสารประกอบ ปฏิกิริยา และเภสัชภัณฑ์', tags: { pharm: 4, biotech: 3, med: 2 } },
        { id: 'math', label: '📐 คณิต / ฟิสิกส์ / โค้ดดิ้ง — ชอบคำนวณออกแบบระบบ', tags: { biomed: 5, dent: 2, biotech: 2 } },
        { id: 'comm', label: '💬 การสื่อสาร & ฟังคนอื่น — ชอบคุยและเข้าใจผู้คน', tags: { neuro: 4, med: 3, dent: 2 } },
        { id: 'obs', label: '🔬 การสังเกต & วิเคราะห์ผลละเอียดทีละจุด', tags: { medtech: 4, vet: 3, dent: 2 } }
      ]
    },
    {
      id: 'fq4',
      title: 'รูปแบบชีวิตการทำงานและเวลาเรียนในอนาคตที่รับได้มากที่สุด?',
      options: [
        { id: 'intense', label: '🔥 สู้เต็มที่! เรียน 6 ปี + อยู่เวรได้ เพื่อช่วยชีวิตคน', tags: { med: 5, vet: 3 } },
        { id: 'balanced', label: '⚖️ ต้องการสมดุลชีวิต มีคลินิก/เวลาส่วนตัวชัดเจน', tags: { dent: 4, pharm: 4, neuro: 2 } },
        { id: 'flex', label: '🚀 งานยืดหยุ่น สตาร์ทอัพ/แล็บ/องค์กรเทคโนโลยี', tags: { biomed: 4, biotech: 4, medtech: 2 } }
      ]
    },
    {
      id: 'fq5',
      title: 'เวลาเจอปัญหาซับซ้อน คุณมักใช้วิธีไหนในการแก้ปัญหา?',
      options: [
        { id: 'diagnose', label: '🔍 ไล่เช็กอาการและสมมติฐานทีละขั้นจนเจอต้นเหตุ', tags: { med: 3, medtech: 4, vet: 3 } },
        { id: 'design', label: '🛠 ออกแบบเครื่องมือหรือสูตรใหม่มาแก้ที่โครงสร้าง', tags: { biomed: 4, pharm: 3, dent: 3 } },
        { id: 'empathy', label: '💛 ทำความเข้าใจความรู้สึกและพฤติกรรมเบื้องหลัง', tags: { neuro: 5, med: 2 } }
      ]
    }
  ];

  const FACULTY_CATALOG = [
    {
      id: 'med',
      icon: '🩺',
      name: 'คณะแพทยศาสตร์ (MD)',
      short: 'แพทย์',
      bioTarget: 82,
      track: 'กสพท. / TPAT1 + A-Level 7 วิชา',
      traits: ['วิเคราะห์อาการแม่นยำ', 'ใจรักการช่วยเหลือผู้คน', 'อึดและมีวินัยสูง'],
      careers: ['แพทย์เฉพาะทาง', 'แพทย์วิจัยคลินิก', 'แพทย์ผู้เชี่ยวชาญดิจิทัล'],
      skillWeights: { ภูมิคุ้มกัน: 1.4, พันธุศาสตร์: 1.2, ระบบประสาท: 1.3, เซลล์: 1.1 },
      keywords: ['หมอ', 'แพทย์', 'โรงพยาบาล', 'รักษา', 'คนไข้', 'ผ่าตัด']
    },
    {
      id: 'dent',
      icon: '🦷',
      name: 'คณะทันตแพทยศาสตร์ (DDS)',
      short: 'ทันตะ',
      bioTarget: 80,
      track: 'กสพท. / TPAT1 + A-Level ชีวะ-เคมี',
      traits: ['มือละเอียดประณีต', 'มีหัวศิลปะความงาม', 'สมดุลชีวิตการทำงานดี'],
      careers: ['ทันตแพทย์จัดฟัน/ความงาม', 'เจ้าของคลินิกทันตกรรม', 'ศัลยศาสตร์ช่องปาก'],
      skillWeights: { เซลล์: 1.2, ภูมิคุ้มกัน: 1.1, ระบบประสาท: 1.2 },
      keywords: ['ฟัน', 'ทันตะ', 'คลินิก', 'ศิลปะ', 'ละเอียด', 'วาดรูป']
    },
    {
      id: 'pharm',
      icon: '💊',
      name: 'คณะเภสัชศาสตร์ (PharmD)',
      short: 'เภสัช',
      bioTarget: 76,
      track: 'กสพท. / A-Level ชีวะ + เคมีเด่น',
      traits: ['แม่นกลไกยาและเคมี', 'รอบคอบใส่ใจรายละเอียด', 'ต่อยอดธุรกิจสุขภาพได้กว้าง'],
      careers: ['เภสัชกรคลินิก/โรงพยาบาล', 'นักวิจัยพัฒนาสูตรยา & เครื่องสำอาง', 'เจ้าของร้านยา/แบรนด์สุขภาพ'],
      skillWeights: { พันธุศาสตร์: 1.2, ภูมิคุ้มกัน: 1.3, เซลล์: 1.2 },
      keywords: ['ยา', 'เภสัช', 'เคมี', 'สกินแคร์', 'เครื่องสำอาง', 'สูตร']
    },
    {
      id: 'vet',
      icon: '🐾',
      name: 'คณะสัตวแพทยศาสตร์ (DVM)',
      short: 'สัตวแพทย์',
      bioTarget: 75,
      track: 'กสพท. / A-Level ชีวะเด่น',
      traits: ['รักสัตว์และธรรมชาติ', 'สังเกตเก่งสื่อสารโดยไม่ใช้คำพูด', 'ลุยภาคสนามได้'],
      careers: ['สัตวแพทย์สัตว์เลี้ยง/สัตว์ป่า', 'ผู้เชี่ยวชาญโภชนาการสัตว์', 'นักวิจัยโรคอุบัติใหม่'],
      skillWeights: { นิเวศวิทยา: 1.5, ภูมิคุ้มกัน: 1.2, เซลล์: 1.1 },
      keywords: ['สัตว์', 'หมา', 'แมว', 'ป่า', 'ธรรมชาติ', 'สัตวแพทย์']
    },
    {
      id: 'medtech',
      icon: '🔬',
      name: 'เทคนิคการแพทย์ / สหเวชศาสตร์',
      short: 'เทคนิคการแพทย์',
      bioTarget: 72,
      track: 'TCAS รอบ Portfolio / A-Level ชีวะ-เคมี',
      traits: ['นักสืบห้องแล็บตัวจริง', 'แม่นยำกับข้อมูลชีววิทยา', 'ชอบงานวินิจฉัยเบื้องหลัง'],
      careers: ['นักเทคนิคการแพทย์', 'ผู้เชี่ยวชาญห้องปฏิบัติการจีโนม', 'นักกายภาพ/รังสีเทคนิค'],
      skillWeights: { ภูมิคุ้มกัน: 1.4, เซลล์: 1.4, พันธุศาสตร์: 1.3 },
      keywords: ['แล็บ', 'ตรวจเลือด', 'กล้องจุลทรรศน์', 'วิจัย', 'วิเคราะห์']
    },
    {
      id: 'biotech',
      icon: '🧬',
      name: 'วิทยาศาสตร์ พันธุศาสตร์ & ไบโอเทค',
      short: 'ไบโอเทค',
      bioTarget: 74,
      track: 'Portfolio สอวน. / A-Level ชีวะ-เคมี',
      traits: ['หลงใหล DNA และนวัตกรรม', 'คิดเชิงทดลองและตั้งคำถาม', 'สายวิจัยระดับโลก'],
      careers: ['นักพันธุศาสตร์/CRISPR', 'นักวิทยาศาสตร์ R&D อาหารและยา', 'ผู้ก่อตั้ง Bio-Startup'],
      skillWeights: { พันธุศาสตร์: 1.6, เซลล์: 1.3, สังเคราะห์แสง: 1.3 },
      keywords: ['dna', 'ยีน', 'ไบโอ', 'ทดลอง', 'วิทยาศาสตร์', 'crispr', 'นักวิจัย']
    },
    {
      id: 'biomed',
      icon: '🤖',
      name: 'วิศวกรรมชีวการแพทย์ (Biomedical Eng.)',
      short: 'วิศวะชีวการแพทย์',
      bioTarget: 72,
      track: 'TCAS รอบ Portfolio / A-Level คณิต-ฟิสิกส์-ชีวะ',
      traits: ['ผสานชีวะกับ AI & หุ่นยนต์', 'ชอบแก้ปัญหาเชิงระบบ', 'ตลาดงานอนาคตเติบโตสูง'],
      careers: ['วิศวกรเครื่องมือแพทย์ & อวัยวะเทียม', 'นักพัฒนา Medical AI', 'นวัตกร HealthTech'],
      skillWeights: { ระบบประสาท: 1.3, เซลล์: 1.2, พันธุศาสตร์: 1.2 },
      keywords: ['คอม', 'ai', 'โค้ด', 'หุ่นยนต์', 'วิศวะ', 'เทคโนโลยี', 'เครื่องมือ']
    },
    {
      id: 'neuro',
      icon: '🧠',
      name: 'ประสาทวิทยาศาสตร์ & จิตวิทยาคลินิก',
      short: 'ประสาทวิทยา/จิตวิทยา',
      bioTarget: 72,
      track: 'TCAS / A-Level ชีวะ + อังกฤษ',
      traits: ['เข้าใจสมองและจิตใจมนุษย์', 'รับฟังเก่งมี Empathy สูง', 'เชื่อมโยงพฤติกรรมกับชีววิทยา'],
      careers: ['นักจิตวิทยาคลินิก', 'นักวิจัยสมองและพฤติกรรม', 'UX/Cognitive Specialist'],
      skillWeights: { ระบบประสาท: 1.6, ภูมิคุ้มกัน: 1.0 },
      keywords: ['สมอง', 'จิตวิทยา', 'ความรู้สึก', 'พฤติกรรม', 'คุย', 'ให้คำปรึกษา']
    }
  ];

  function computeFacultyMatch(answers = {}, skills = DEFAULT_SKILLS, note = '') {
    const scores = {};
    FACULTY_CATALOG.forEach((f) => { scores[f.id] = 28; });

    FACULTY_QUIZ.forEach((q) => {
      const pickedId = answers[q.id];
      const opt = q.options.find((o) => o.id === pickedId);
      if (opt && opt.tags) {
        Object.entries(opt.tags).forEach(([fid, pts]) => {
          scores[fid] = (scores[fid] || 0) + pts * 10;
        });
      }
    });

    const skillMap = {};
    (skills || DEFAULT_SKILLS).forEach((s) => { skillMap[s.label] = Number(s.score || 75); });
    const lowNote = String(note || '').toLowerCase();

    FACULTY_CATALOG.forEach((f) => {
      let skillBonus = 0;
      let wSum = 0;
      Object.entries(f.skillWeights || {}).forEach(([ch, w]) => {
        if (skillMap[ch] !== undefined) {
          skillBonus += (skillMap[ch] / 100) * 18 * w;
          wSum += w;
        }
      });
      if (wSum > 0) scores[f.id] += skillBonus / wSum;
      (f.keywords || []).forEach((kw) => {
        if (lowNote && lowNote.includes(kw)) scores[f.id] += 14;
      });
    });

    const maxRaw = Math.max(60, ...Object.values(scores));
    const ranked = FACULTY_CATALOG.map((f) => {
      const matchPct = Math.max(58, Math.min(98, Math.round((scores[f.id] / maxRaw) * 95)));
      return {
        ...f,
        matchPct,
        aiReason: `จุดแข็งด้าน${f.traits[0]}และพื้นฐานบทเรียนชีวะของคุณสอดคล้องกับแนวทางของ${f.name} อย่างโดดเด่น`
      };
    }).sort((a, b) => b.matchPct - a.matchPct);

    const top1 = ranked[0];
    const top2 = ranked[1];
    const personaMap = {
      med: 'นักวินิจฉัยหัวใจผู้เยียวยา (Clinical Healer)',
      dent: 'ศิลปินวิทยาศาสตร์มือประณีต (Precision Artisan)',
      pharm: 'นักปรุงสูตรชีวโมเลกุล (Molecular Strategist)',
      vet: 'ผู้พิทักษ์ชีวิตและธรรมชาติ (Eco Guardian)',
      medtech: 'นักสืบห้องแล็บชีววิทยา (Lab Detective)',
      biotech: 'นักบุกเบิกพันธุศาสตร์อนาคต (Bio Innovator)',
      biomed: 'สถาปนิกนวัตกรรมสุขภาพ (HealthTech Architect)',
      neuro: 'นักถอดรหัสสมองและจิตใจ (Mind Explorer)'
    };
    const personaTitle = personaMap[top1.id] || 'นักวิทยาศาสตร์รุ่นใหม่ (Future Scholar)';
    const counseling = `จากแบบคัดกรองตัวตนผสานคะแนนเรดาร์ 6 บทหลัก คุณมีแววโดดเด่นที่สุดใน "${top1.name}" (${top1.matchPct}%) และรองลงมาคือ "${top2.name}" (${top2.matchPct}%) เพราะคุณมีสไตล์${top1.traits[0]}และ${top1.traits[1]} ชัดเจน หากตั้งเป้าคะแนน A-Level ชีววิทยาให้ถึง ${top1.bioTarget}% ขึ้นไป โอกาสติดรอบพอร์ตและรอบสอบสูงมากครับ`;
    const roadmap = [
      `เดือนที่ 1: เก็บบทชีววิทยาหลักให้เกิน ${top1.bioTarget}% โดยเน้นบทที่ออกสอบหนักสำหรับ${top1.short}`,
      `เดือนที่ 2: สะสมผลงาน/ค่ายวิชาการหรือโครงงานขนาดเล็กที่เกี่ยวกับ "${top1.careers[0]}" เพื่อเสริมความโดดเด่นใน Portfolio`,
      `เดือนที่ 3: ฝึกจับเวลาสนามสอบจริง (${top1.track}) สัปดาห์ละ 2 ชุด พร้อมเช็กจุดพลาดในสมุดข้อผิด`
    ];
    return { personaTitle, counseling, top3: ranked.slice(0, 3), allRanked: ranked, roadmap };
  }

  // Adaptive Branching Interview Tree (Dynamic Per-Student Question Flow)
  const FACULTY_ADAPTIVE_TREE = {
    q_root: {
      id: 'q_root',
      stepLabel: 'สำรวจบรรยากาศที่ใช่',
      title: 'ถ้าพรุ่งนี้ได้เข้าไปลองทำงานจริง 1 วันเต็มๆ คุณอยากอยู่ในฉากไหนมากที่สุด?',
      subtitle: 'คำตอบข้อนี้จะกำหนดทิศทางคำถามถัดไปสำหรับตัวคุณโดยเฉพาะ',
      options: [
        {
          id: 'patient',
          icon: '🏥',
          label: 'โรงพยาบาล & คลินิก',
          desc: 'เจอผู้คน วินิจฉัยอาการ และลงมือรักษาดูแลจริง',
          nextId: 'q_clinical_style',
          reaction: 'น่าสนใจมาก! คุณมีพลังบวกจากการได้ดูแลและช่วยเหลือคนตรงหน้า งั้น Serine ขอเจาะลึกสไตล์งานคลินิกที่คุณชอบที่สุดนะครับ',
          tags: { med: 5, dent: 4, pharm: 3, neuro: 2 }
        },
        {
          id: 'lab',
          icon: '🔬',
          label: 'ห้องแล็บ & กล้องจุลทรรศน์',
          desc: 'ถอดรหัส DNA ทดลองสูตรเคมี และสืบหาความจริงระดับเซลล์',
          nextId: 'q_lab_focus',
          reaction: 'สายนักสืบชีววิทยาชัดเจน! คนที่อินกับห้องแล็บมักมีสายตาเฉียบคม งั้นมาเช็กกันว่าคุณอินกับงานแล็บสายไหนมากที่สุด',
          tags: { biotech: 5, medtech: 5, pharm: 4 }
        },
        {
          id: 'tech',
          icon: '🤖',
          label: 'เทคโนโลยีการแพทย์ & AI',
          desc: 'สร้างเครื่องมือแพทย์ อวัยวะเทียม หรือระบบ AI วิเคราะห์สุขภาพ',
          nextId: 'q_tech_angle',
          reaction: 'ว้าว! สายอนาคตตัวจริง การผสานชีวะกับเทคโนโลยีเป็นตลาดที่โตเร็วมาก Serine ขอถามเจาะฝั่งนวัตกรรมที่คุณอยากสร้างนะครับ',
          tags: { biomed: 6, biotech: 4, neuro: 2 }
        },
        {
          id: 'mind_eco',
          icon: '🌿',
          label: 'จิตใจมนุษย์ หรือ สัตว์ & ธรรมชาติ',
          desc: 'เข้าใจความรู้สึก พฤติกรรมสมอง หรือดูแลชีวิตสัตว์และระบบนิเวศ',
          nextId: 'q_mind_or_animal',
          reaction: 'คุณมีเซนส์การสังเกตและความเข้าใจสิ่งมีชีวิตสูงมาก! ขอแยกทางระหว่างสายจิตใจมนุษย์กับสายสัตว์/ธรรมชาติอีกนิดนะครับ',
          tags: { neuro: 5, vet: 5, med: 2 }
        }
      ]
    },
    q_clinical_style: {
      id: 'q_clinical_style',
      stepLabel: 'เจาะลึกสายคลินิก',
      title: 'ในโรงพยาบาลหรือคลินิก บทบาทไหนที่ทำให้คุณรู้สึก "ใช่เลย นี่แหละงานของเรา!"?',
      subtitle: 'ปรับคำถามตามสายงานคลินิกที่คุณเลือก',
      options: [
        {
          id: 'emergency',
          icon: '🩺',
          label: 'วินิจฉัยโรคซับซ้อนทั้งร่างกาย',
          desc: 'ชอบสืบหาสาเหตุโรค ตัดสินใจแก้สถานการณ์และดูแลผู้ป่วยแบบองค์รวม',
          nextId: 'q_med_pressure',
          reaction: 'แววแพทย์เด่นชัดมาก! ทั้งการคิดวิเคราะห์และใจที่อยากดูแลคนไข้ ลองเช็กเรื่องจังหวะชีวิตและการเรียนอีกนิดนะครับ',
          tags: { med: 6, medtech: 2 }
        },
        {
          id: 'precision',
          icon: '🦷',
          label: 'งานหัตถการละเอียดประณีต & ศิลปะ',
          desc: 'ชอบใช้มือทำสิ่งประณีต เห็นผลลัพธ์สวยงามชัด และคุมตารางเวลาได้',
          nextId: 'q_craft_balance',
          reaction: 'สายละเอียดประณีตแบบนี้เข้าทางทันตแพทย์และสายคลินิกเฉพาะทางมากครับ ลองมาเช็กความถนัดด้านงานฝีมือและสไตล์ชีวิตกันต่อ',
          tags: { dent: 6, med: 2 }
        },
        {
          id: 'medicine',
          icon: '💊',
          label: 'ผู้เชี่ยวชาญกลไกยา & เคมีบำบัด',
          desc: 'ชอบเข้าใจว่ายาแต่ละตัวออกฤทธิ์ในร่างกายยังไง ออกแบบสูตรยา/สกินแคร์',
          nextId: 'q_pharma_depth',
          reaction: 'แม่นกลไกยาและเคมีชีวภาพแบบนี้ เภสัชศาสตร์กำลังพุ่งขึ้นมาอันดับต้นๆ เลยครับ มาลองดูว่าคุณชอบสายคลินิกหรือสายวิจัยสูตรมากกว่า',
          tags: { pharm: 6, biotech: 2, med: 1 }
        }
      ]
    },
    q_lab_focus: {
      id: 'q_lab_focus',
      stepLabel: 'เจาะลึกสายห้องแล็บ',
      title: 'ถ้าอยู่หน้ากล้องจุลทรรศน์และหลอดทดลอง คุณอยากไขปริศนาเรื่องไหนมากที่สุด?',
      subtitle: 'ปรับคำถามเฉพาะคนรักงานวิจัยและห้องแล็บ',
      options: [
        {
          id: 'diagnostic',
          icon: '🩸',
          label: 'วิเคราะห์ผลเลือด เชื้อโรค & ภูมิคุ้มกัน',
          desc: 'เป็นเบื้องหลังสำคัญที่ตรวจหาความผิดปกติให้แพทย์รักษาได้ตรงจุด',
          nextId: 'q_detail_style',
          reaction: 'เป๊ะมาก! คุณมี DNA ของนักสืบห้องแล็บคลินิก (เทคนิคการแพทย์) ชัดเจน มาดูสไตล์การทำงานประจำวันที่คุณชอบกันต่อครับ',
          tags: { medtech: 6, med: 2 }
        },
        {
          id: 'genetics',
          icon: '🧬',
          label: 'ตัดต่อยีน DNA, วัคซีน & ไบโอเทค',
          desc: 'อยากค้นพบความรู้ใหม่ พัฒนาวัคซีน หรือนวัตกรรมชีวภาพระดับโลก',
          nextId: 'q_research_goal',
          reaction: 'สายพันธุศาสตร์ & ไบโอเทคพุ่งนำแล้วครับ! ลองดูภาพความฝันระยะยาวของคุณในสายวิทยาศาสตร์กันอีกข้อครับ',
          tags: { biotech: 6, biomed: 2 }
        },
        {
          id: 'formula',
          icon: '⚗️',
          label: 'คิดค้นสูตรยา อาหารเสริม & เวชสำอาง',
          desc: 'ชอบผสมผสานเคมีกับชีววิทยาเพื่อสร้างผลิตภัณฑ์สุขภาพที่ใช้ได้จริง',
          nextId: 'q_pharma_depth',
          reaction: 'การเชื่อมเคมีกับชีววิทยาเป็นจุดแข็งสุดๆ ของเภสัชศาสตร์เลยครับ มาเช็กต่อว่าคุณอยากต่อยอดสายธุรกิจหรือสายโรงพยาบาลมากกว่า',
          tags: { pharm: 6, biotech: 3 }
        }
      ]
    },
    q_tech_angle: {
      id: 'q_tech_angle',
      stepLabel: 'เจาะลึกสายนวัตกรรม',
      title: 'ถ้าคุณมีทีมสร้างนวัตกรรมสุขภาพชิ้นแรกของตัวเอง คุณจะเลือกสร้างอะไร?',
      subtitle: 'ปรับคำถามเฉพาะสายเทคโนโลยีและวิศวกรรมชีวภาพ',
      options: [
        {
          id: 'device',
          icon: '🦾',
          label: 'อวัยวะเทียม & หุ่นยนต์ช่วยผ่าตัด',
          desc: 'ออกแบบฮาร์ดแวร์ เซนเซอร์ และเครื่องมือแพทย์สุดล้ำ',
          nextId: 'q_eng_style',
          reaction: 'วิศวกรรมชีวการแพทย์ (Biomedical Engineering) โดดเด่นขึ้นมาเลยครับ! ขอเช็กความถนัดด้านวิชาคำนวณกับชีวะเพิ่มเติมนะครับ',
          tags: { biomed: 7, dent: 2 }
        },
        {
          id: 'bio_ai',
          icon: '💻',
          label: 'AI ถอดรหัส DNA & ค้นหายาใหม่',
          desc: 'ใช้ข้อมูลชีววิทยาและโค้ดดิ้งจำลองโครงสร้างโปรตีนหรือยีน',
          nextId: 'q_research_goal',
          reaction: 'ลูกผสม Biotech + AI คือสายที่โลกต้องการมากที่สุดตอนนี้เลยครับ มาเช็กเป้าหมายระยะยาวเพื่อแยกคณะที่แม่นที่สุดกัน',
          tags: { biotech: 5, biomed: 5, pharm: 2 }
        },
        {
          id: 'brain_ux',
          icon: '🧠',
          label: 'เทคโนโลยีอ่านคลื่นสมอง & สุขภาพจิต',
          desc: 'เชื่อมต่อประสาทวิทยาศาสตร์เข้ากับพฤติกรรมและประสบการณ์มนุษย์',
          nextId: 'q_mind_depth',
          reaction: 'ว้าว! ประสาทวิทยาศาสตร์ × เทคโนโลยีเป็นสายที่ล้ำมาก มาลองเจาะลึกมุมมองของคุณที่มีต่อสมองและจิตใจคนกันครับ',
          tags: { neuro: 6, biomed: 4 }
        }
      ]
    },
    q_mind_or_animal: {
      id: 'q_mind_or_animal',
      stepLabel: 'แยกสายสิ่งมีชีวิต & จิตใจ',
      title: 'ระหว่าง "ดูแลรักษาชีวิตสัตว์" กับ "เข้าใจสมองและจิตใจมนุษย์" ใจคุณเอนไปฝั่งไหน?',
      subtitle: 'ปรับคำถามเฉพาะผู้ที่มี Empathy สูงต่อสิ่งมีชีวิต',
      options: [
        {
          id: 'animals',
          icon: '🐾',
          label: 'รักสัตว์ & ธรรมชาติสุดหัวใจ',
          desc: 'อยากตรวจรักษาสัตว์เลี้ยง สัตว์ป่า หรือวิจัยโรคสัตว์สู่คน',
          nextId: 'q_vet_scene',
          reaction: 'สายสัตวแพทย์ชัดเจนมากครับ! คนที่สังเกตอาการโดยไม่ต้องใช้คำพูดเก่งคือพรสวรรค์เลย มาดูฉากทำงานที่คุณเห็นภาพชัดที่สุดกัน',
          tags: { vet: 7, biotech: 1 }
        },
        {
          id: 'human_mind',
          icon: '💛',
          label: 'เข้าใจสมอง อารมณ์ & พฤติกรรมคน',
          desc: 'ชอบรับฟัง วิเคราะห์กลไกความคิด และอยากเยียวยาใจผู้คน',
          nextId: 'q_mind_depth',
          reaction: 'ประสาทวิทยาศาสตร์และจิตวิทยาคลินิกกำลังนำโด่งเลยครับ! มาลองดูมุมที่คุณถนัดที่สุดเวลาช่วยเหลือคนรอบข้างกัน',
          tags: { neuro: 7, med: 2 }
        },
        {
          id: 'whole_human',
          icon: '🩺',
          label: 'อยากดูแลทั้งร่างกายและจิตใจคนไข้',
          desc: 'อยากรักษาโรคทางกายควบคู่กับการให้กำลังใจผู้ป่วยและครอบครัว',
          nextId: 'q_med_pressure',
          reaction: 'หัวใจความเป็นแพทย์อบอุ่นมากครับ! ขอเช็กเรื่องความพร้อมในการเรียนและสไตล์การทำงานหนักอีกหนึ่งก้าวนะครับ',
          tags: { med: 6, neuro: 3 }
        }
      ]
    },
    q_med_pressure: {
      id: 'q_med_pressure',
      stepLabel: 'เช็กความอึด & สมดุลชีวิต',
      title: 'พูดกันตรงๆ ถ้าต้องเรียนเข้มข้น 6 ปี และอาจต้องอยู่เวรดึกในโรงพยาบาล คุณรู้สึกยังไง?',
      subtitle: 'ข้อนี้ช่วยแยก แพทย์ vs ทันตะ/เภสัช/เทคนิคการแพทย์ ได้แม่นยำมาก',
      options: [
        {
          id: 'ready_all',
          icon: '🔥',
          label: 'พร้อมลุยเต็มที่! เหนื่อยแค่ไหนก็ยอมถ้าได้ช่วยชีวิตคน',
          desc: 'มีแรงผลักดันสูง ชอบความท้าทายและภูมิใจในวิชาชีพแพทย์',
          nextId: 'q_solve_method',
          reaction: 'หัวใจแกร่งมาก! ความมุ่งมั่นระดับนี้ตรงสเปกคณะแพทยศาสตร์แบบเต็มร้อย ขอถามข้อสุดท้ายเพื่อสรุปจุดแข็งหลักของคุณครับ',
          tags: { med: 6, vet: 2 }
        },
        {
          id: 'want_balance',
          icon: '⚖️',
          label: 'อยากช่วยคนนะ แต่ขอมีเวลาส่วนตัวและสมดุลชีวิตชัดๆ',
          desc: 'ไม่อยากอยู่เวรดึกหนักๆ ตลอดชีวิต ชอบเปิดคลินิกหรือเวลางานแน่นอน',
          nextId: 'q_lifestyle_goal',
          reaction: 'รู้ใจตัวเองดีมากครับ! การเลือกคณะที่ตรงไลฟ์สไตล์สำคัญสุดๆ ทำให้ ทันตะ / เภสัช / จิตวิทยา ขยับขึ้นมาแรงมาก',
          tags: { dent: 5, pharm: 5, neuro: 3 }
        },
        {
          id: 'behind_scenes',
          icon: '🔬',
          label: 'ชอบช่วยคนแบบอยู่เบื้องหลัง ไม่ต้องรับแรงกดดันหน้าห้องฉุกเฉิน',
          desc: 'ถนัดวิเคราะห์ข้อมูล/แล็บหรือพัฒนายาอย่างสงบและแม่นยำ',
          nextId: 'q_lifestyle_goal',
          reaction: 'ชัดเจนเลยครับ! สายเบื้องหลังที่ขาดไม่ได้อย่าง เทคนิคการแพทย์, เภสัช และไบโอเทค เหมาะกับจังหวะชีวิตแบบนี้มาก',
          tags: { medtech: 5, pharm: 4, biotech: 4 }
        }
      ]
    },
    q_craft_balance: {
      id: 'q_craft_balance',
      stepLabel: 'เช็กความละเอียด & หัตถการ',
      title: 'เวลาต้องทำงานละเอียดด้วยมือ (เช่น วาดภาพ ต่อโมเดล หรือจัดองค์ประกอบเล็กๆ) คุณเป็นแบบไหน?',
      subtitle: 'เจาะความถนัดเฉพาะทางของสายทันตกรรมและหัตถการ',
      options: [
        {
          id: 'love_craft',
          icon: '🎨',
          label: 'ชอบมาก! ยิ่งละเอียดยิ่งเพลินและทำออกมาเนี้ยบ',
          desc: 'ใจเย็น มือนิ่ง และใส่ใจความสวยงามเป๊ะทุกมิลลิเมตร',
          nextId: 'q_lifestyle_goal',
          reaction: 'เป๊ะทุกจุด! คณะทันตแพทยศาสตร์ (DDS) ต้องการคนมือนิ่งและมีหัวศิลปะแบบนี้เลยครับ มาปิดท้ายด้วยคำถามเป้าหมายอนาคตกัน',
          tags: { dent: 7, biomed: 2 }
        },
        {
          id: 'prefer_talk',
          icon: '💬',
          label: 'ถนัดคุย วินิจฉัย และวางแผนภาพรวมมากกว่างานฝีมือเล็กๆ',
          desc: 'ชอบสื่อสารกับคนไข้และคิดวิเคราะห์อาการเป็นระบบ',
          nextId: 'q_solve_method',
          reaction: 'ดีมากที่เช็กจุดนี้! ทำให้เห็นชัดว่าคุณอาจมีความสุขกับสายแพทย์หรือจิตวิทยาคลินิกมากกว่างานหัตถการจุกจิก',
          tags: { med: 5, neuro: 4 }
        },
        {
          id: 'prefer_chem',
          icon: '🧪',
          label: 'ถนัดวิเคราะห์สูตรเคมีและข้อมูลมากกว่างานหัตถการ',
          desc: 'ชอบความแม่นยำเชิงตัวเลขและกลไกสารออกฤทธิ์',
          nextId: 'q_lifestyle_goal',
          reaction: 'เห็นภาพชัดขึ้นทันที! เภสัชศาสตร์และเทคนิคการแพทย์จะดึงศักยภาพด้านนี้ของคุณออกมาได้เต็มที่ครับ',
          tags: { pharm: 5, medtech: 4 }
        }
      ]
    },
    q_pharma_depth: {
      id: 'q_pharma_depth',
      stepLabel: 'เจาะลึกสายยา & เคมีชีวภาพ',
      title: 'ถ้าเลือกเส้นทางสายยาและเคมีได้ คุณอยากเห็นตัวเองทำงานในบทบาทไหนมากที่สุด?',
      subtitle: 'ช่วยแยก เภสัชคลินิก · วิจัยสกินแคร์/แบรนด์ · นักวิทยาศาสตร์ไบโอเทค',
      options: [
        {
          id: 'clinical_rx',
          icon: '🏥',
          label: 'เภสัชกรคลินิก / เจ้าของร้านยาดูแลคนไข้ใกล้ชิด',
          desc: 'ให้คำปรึกษาการใช้ยา จัดยาให้เหมาะกับผู้ป่วยแต่ละคน',
          nextId: 'q_lifestyle_goal',
          reaction: 'ลงตัวมากครับ! เภสัชศาสตร์สายบริบาลตอบโจทย์ทั้งความรู้เชิงลึกและการได้ดูแลผู้คนแบบสมดุล',
          tags: { pharm: 7, med: 2 }
        },
        {
          id: 'rd_brand',
          icon: '✨',
          label: 'นักพัฒนาสูตรสกินแคร์ เวชสำอาง หรือแบรนด์สุขภาพของตัวเอง',
          desc: 'ผสานวิทยาศาสตร์กับความคิดสร้างสรรค์และโอกาสทางธุรกิจ',
          nextId: 'q_lifestyle_goal',
          reaction: 'สายนี้กำลังมาแรงสุดๆ! เภสัชศาสตร์อุตสาหการและไบโอเทคเปิดประตูสู่การสร้างแบรนด์สุขภาพได้กว้างมากครับ',
          tags: { pharm: 6, biotech: 4 }
        },
        {
          id: 'lab_pure',
          icon: '🧬',
          label: 'นักวิจัยระดับโมเลกุล คิดค้นยารักษาโรคใหม่ในแล็บ',
          desc: 'อินกับการทดลอง DNA เซลล์ และกลไกระดับลึก',
          nextId: 'q_solve_method',
          reaction: 'หัวใจนักวิจัยเต็มเปี่ยม! ไบโอเทคและเภสัชสายวิจัยกำลังชิงอันดับ 1 กันอยู่ มาเช็กข้อสุดท้ายเพื่อฟันธงครับ',
          tags: { biotech: 6, pharm: 4, medtech: 2 }
        }
      ]
    },
    q_detail_style: {
      id: 'q_detail_style',
      stepLabel: 'เจาะลึกสไตล์การวิเคราะห์',
      title: 'เวลาต้องวิเคราะห์ข้อมูลซับซ้อน คุณสนุกกับบทบาทไหนมากที่สุด?',
      subtitle: 'แยกบทบาทห้องแล็บคลินิก vs วิจัยนวัตกรรม',
      options: [
        {
          id: 'detective_lab',
          icon: '🔬',
          label: 'นักสืบผลแล็บ ตรวจหาค่าผิดปกติอย่างแม่นยำ',
          desc: 'ชอบความเป๊ะ มีมาตรฐานชัด และรู้ว่าผลตรวจช่วยชีวิตคนไข้ได้จริง',
          nextId: 'q_lifestyle_goal',
          reaction: 'ชัดเจน 100%! เทคนิคการแพทย์คือพื้นที่ที่คุณจะเปล่งประกายที่สุดครับ',
          tags: { medtech: 7, pharm: 2 }
        },
        {
          id: 'build_tool',
          icon: '⚙️',
          label: 'สร้างเครื่องตรวจหรือระบบอัตโนมัติให้ทำงานแม่นขึ้น',
          desc: 'เห็นปัญหาซ้ำๆ แล้วอยากออกแบบเครื่องมือมาแก้ให้จบ',
          nextId: 'q_solve_method',
          reaction: 'มีมุมมองแบบวิศวกรซ่อนอยู่ด้วย! วิศวะชีวการแพทย์ขยับขึ้นมาเบียดแล้วครับ',
          tags: { biomed: 6, biotech: 3 }
        },
        {
          id: 'face_patient',
          icon: '🩺',
          label: 'อยากนำผลแล็บไปคุยและวางแผนรักษากับคนไข้เองเลย',
          desc: 'ไม่อยากอยู่แค่ในแล็บ อยากเห็นคนไข้หายดีตรงหน้าด้วย',
          nextId: 'q_solve_method',
          reaction: 'อ๋อ! แปลว่าใจคุณอยากเชื่อมห้องแล็บเข้ากับห้องตรวจ แพทยศาสตร์ขยับขึ้นมาแรงมากครับ',
          tags: { med: 6, medtech: 3 }
        }
      ]
    },
    q_research_goal: {
      id: 'q_research_goal',
      stepLabel: 'เป้าหมายสายวิทยาศาสตร์อนาคต',
      title: 'ภาพความสำเร็จในอีก 7 ปีข้างหน้าของคุณเป็นแบบไหน?',
      subtitle: 'ช่วยแยก ไบโอเทคสายวิจัย · วิศวะชีวการแพทย์ · เภสัช',
      options: [
        {
          id: 'global_rd',
          icon: '🌍',
          label: 'นักวิจัยระดับโลก ตีพิมพ์งานค้นพบใหม่ด้าน DNA/วัคซีน',
          desc: 'อยากเรียนต่อ ป.โท-เอก หรือทำแล็บวิจัยขั้นสูงต่างประเทศ',
          nextId: 'q_solve_method',
          reaction: 'ปังมากครับ! สายวิทยาศาสตร์พันธุศาสตร์ & ไบโอเทค (และทุนวิจัย) เหมาะกับความฝันระดับนี้ที่สุด',
          tags: { biotech: 7, medtech: 2 }
        },
        {
          id: 'startup_tech',
          icon: '🚀',
          label: 'สร้าง Bio-Startup หรือนวัตกรรม HealthTech เปลี่ยนโลก',
          desc: 'ชอบความเร็ว ไอเดียใหม่ และเชื่อมเทคโนโลยีกับธุรกิจสุขภาพ',
          nextId: 'q_solve_method',
          reaction: 'จิตวิญญาณผู้ประกอบการสายเทคชัดเจน! วิศวะชีวการแพทย์และไบโอเทคกำลังนำคู่กันมาเลยครับ',
          tags: { biomed: 6, biotech: 5 }
        },
        {
          id: 'clinical_apply',
          icon: '💊',
          label: 'นำงานวิจัยมาใช้พัฒนาสูตรยาหรือรักษาผู้ป่วยจริงในไทย',
          desc: 'อยากให้สิ่งที่ค้นคว้าจับต้องได้และช่วยคนรอบตัวทันที',
          nextId: 'q_lifestyle_goal',
          reaction: 'เป็นสะพานเชื่อมวิจัยสู่ชีวิตจริงได้ดีมากครับ เภสัชและแพทย์สายวิจัยกำลังโดดเด่นเลย',
          tags: { pharm: 5, med: 4, biotech: 3 }
        }
      ]
    },
    q_eng_style: {
      id: 'q_eng_style',
      stepLabel: 'เช็กพลังวิชาคำนวณ & ระบบ',
      title: 'เวลาเรียนวิชาสายวิทย์ วิชาไหนที่ทำให้คุณรู้สึกว่า "สนุกและเข้าหัวไวที่สุด"?',
      subtitle: 'เจาะความถนัดระหว่างวิศวกรรม เทคโนโลยี และชีววิทยา',
      options: [
        {
          id: 'math_code',
          icon: '📐',
          label: 'คณิต / ฟิสิกส์ / โค้ดดิ้ง — ชอบคำนวณและตรรกะเป๊ะๆ',
          desc: 'ชอบแก้โจทย์เป็นขั้นตอนและออกแบบกลไกการทำงาน',
          nextId: 'q_solve_method',
          reaction: 'คะแนนวิศวกรรมชีวการแพทย์พุ่งทะลุเพดานแล้วครับ! ทักษะนี้หายากมากในกลุ่มเด็กสายชีวะ',
          tags: { biomed: 7, biotech: 2 }
        },
        {
          id: 'bio_chem',
          icon: '🧬',
          label: 'ชีววิทยา & เคมี — ชอบกลไกร่างกายและปฏิกิริยาในเซลล์',
          desc: 'จำภาพระบบร่างกายได้ดีและชอบประยุกต์กับเทคโนโลยีชีวภาพ',
          nextId: 'q_solve_method',
          reaction: 'พื้นฐานชีวะ-เคมีแน่นแบบนี้ สามารถไปได้สวยทั้ง ไบโอเทค และ วิศวะชีวการแพทย์ เลยครับ',
          tags: { biotech: 5, biomed: 4, pharm: 3 }
        },
        {
          id: 'neuro_sys',
          icon: '🧠',
          label: 'ระบบประสาท สมอง & การรับรู้ของมนุษย์',
          desc: 'อินกับเรื่องสมองสั่งการยังไงและจะเชื่อมต่อกับ AI ได้ไหม',
          nextId: 'q_lifestyle_goal',
          reaction: 'น่าทึ่งมาก! ประสาทวิทยาศาสตร์และวิศวะชีวการแพทย์สาย Brain-Tech เข้าทางคุณสุดๆ',
          tags: { neuro: 6, biomed: 5 }
        }
      ]
    },
    q_vet_scene: {
      id: 'q_vet_scene',
      stepLabel: 'เจาะลึกสายสัตวแพทย์ & นิเวศ',
      title: 'ถ้าคุณสวมเสื้อกาวน์สัตวแพทย์ คุณเห็นภาพตัวเองในฉากไหนชัดที่สุด?',
      subtitle: 'ปรับคำถามเฉพาะผู้รักสัตว์และธรรมชาติ',
      options: [
        {
          id: 'pet_clinic',
          icon: '🐶',
          label: 'โรงพยาบาลสัตว์เลี้ยง — ดูแลน้องหมา น้องแมว และสัตว์พิเศษ',
          desc: 'มีความสุขที่ได้รักษาสัตว์ให้กลับมาวิ่งเล่นและเห็นเจ้าของยิ้มได้',
          nextId: 'q_lifestyle_goal',
          reaction: 'อบอุ่นและชัดเจนมากครับ! สัตวแพทยศาสตร์สายคลินิกสัตว์เลี้ยงกำลังขึ้นแท่นอันดับ 1 แบบทิ้งห่างเลย',
          tags: { vet: 7, med: 1 }
        },
        {
          id: 'wildlife_eco',
          icon: '🌿',
          label: 'อนุรักษ์สัตว์ป่า & ลงพื้นที่ภาคสนามกับธรรมชาติ',
          desc: 'ชอบลุย ไม่ชอบนั่งอุดอู้ในห้องสี่เหลี่ยมทั้งวัน',
          nextId: 'q_lifestyle_goal',
          reaction: 'สายลุยหัวใจอนุรักษ์! สัตวแพทยศาสตร์สายสัตว์ป่าและนิเวศวิทยาเหมาะกับพลังของคุณมากครับ',
          tags: { vet: 6, biotech: 2 }
        },
        {
          id: 'bio_disease',
          icon: '🔬',
          label: 'วิจัยโรคอุบัติใหม่ วัคซีนสัตว์ และความปลอดภัยทางชีวภาพ',
          desc: 'ชอบเชื่อมโยงสุขภาพสัตว์เข้ากับห้องแล็บและวิทยาศาสตร์',
          nextId: 'q_solve_method',
          reaction: 'มุมมองระดับ One Health เลยครับ! ทั้งสัตวแพทย์สายวิจัยและไบโอเทคตอบโจทย์มาก',
          tags: { vet: 5, biotech: 5, medtech: 2 }
        }
      ]
    },
    q_mind_depth: {
      id: 'q_mind_depth',
      stepLabel: 'เจาะลึกสายสมอง & จิตวิทยา',
      title: 'เวลาเพื่อนสนิทมาเล่าปัญหาหนักใจให้ฟัง ปฏิกิริยาแรกของคุณมักเป็นแบบไหน?',
      subtitle: 'แยก จิตวิทยาคลินิก · ประสาทวิทยาศาสตร์ · แพทย์',
      options: [
        {
          id: 'deep_listen',
          icon: '💛',
          label: 'ตั้งใจฟังอย่างลึกซึ้ง จับอารมณ์เก่ง และชวนเขาค่อยๆ คลี่คลายใจ',
          desc: 'เพื่อนมักบอกว่าคุยกับคุณแล้วสบายใจเหมือนได้ชาร์จพลัง',
          nextId: 'q_lifestyle_goal',
          reaction: 'คุณมีพรสวรรค์ด้าน Empathy สูงมาก! จิตวิทยาคลินิก & ประสาทวิทยาศาสตร์พุ่งขึ้นอันดับ 1 ทันทีครับ',
          tags: { neuro: 7, med: 2 }
        },
        {
          id: 'brain_science',
          icon: '🧠',
          label: 'สงสัยกลไกเบื้องหลังว่าสมองและฮอร์โมนทำงานยังไงถึงคิดแบบนั้น',
          desc: 'ชอบเชื่อมโยงจิตใจกับชีววิทยาระบบประสาทและงานวิจัย',
          nextId: 'q_solve_method',
          reaction: 'สายนักถอดรหัสสมองตัวจริง! ประสาทวิทยาศาสตร์ (Neuroscience) เข้ากับความคิดคุณสุดๆ ครับ',
          tags: { neuro: 6, biotech: 3, biomed: 2 }
        },
        {
          id: 'medical_care',
          icon: '🩺',
          label: 'อยากช่วยหาทางรักษาให้หายขาด ทั้งการพูดคุยและการดูแลทางการแพทย์',
          desc: 'สนใจจิตเวชศาสตร์หรือการเป็นแพทย์ที่เข้าใจจิตใจคนไข้',
          nextId: 'q_solve_method',
          reaction: 'งดงามมากครับ! คุณสามารถต่อยอดเป็นจิตแพทย์ (คณะแพทยศาสตร์) หรือจิตวิทยาคลินิกได้ทั้งคู่เลย',
          tags: { med: 6, neuro: 5 }
        }
      ]
    },
    q_solve_method: {
      id: 'q_solve_method',
      stepLabel: 'ข้อสรุปตัวตนขั้นสุดท้าย',
      title: 'ข้อสุดท้ายแล้ว! เวลาเจอปัญหาหินๆ คุณมักใช้ "อาวุธลับ" แบบไหนในการเอาชนะ?',
      subtitle: 'Serine AI จะใช้ข้อนี้ฟันธงอันดับ 1–3 ที่แม่นยำที่สุดสำหรับคุณ',
      options: [
        {
          id: 'logic_diag',
          icon: '🔍',
          label: 'ไล่เช็กหลักฐานและสมมติฐานทีละขั้นจนเจอต้นเหตุจริง',
          desc: 'รอบคอบ เป็นเหตุเป็นผล ไม่ด่วนสรุป',
          nextId: null,
          reaction: 'ครบทุกมิติแล้วครับ! Serine AI จับคู่ตัวตนของคุณกับคะแนนเรดาร์ชีวะครบ 100% พร้อมเผยผลแล้ว',
          tags: { med: 4, medtech: 4, vet: 3 }
        },
        {
          id: 'invent_new',
          icon: '🛠',
          label: 'คิดนอกกรอบ ออกแบบเครื่องมือหรือสูตรใหม่มาแก้ที่โครงสร้าง',
          desc: 'ชอบสร้างสรรค์สิ่งใหม่และพัฒนาให้ดีกว่าเดิม',
          nextId: null,
          reaction: 'ครบทุกมิติแล้วครับ! พลังนวัตกรของคุณชัดเจนมาก พร้อมเผยผลคณะที่ใช่แล้วครับ',
          tags: { biomed: 5, biotech: 4, pharm: 3, dent: 2 }
        },
        {
          id: 'human_heart',
          icon: '💫',
          label: 'เข้าใจคนและสิ่งมีชีวิตตรงหน้าก่อน แล้วปรับวิธีให้เหมาะกับแต่ละคน',
          desc: 'ยืดหยุ่น มีหัวใจผู้เยียวยาและสื่อสารเป็นเลิศ',
          nextId: null,
          reaction: 'ครบทุกมิติแล้วครับ! ความอบอุ่นผสานความรู้วิทยาศาสตร์ของคุณโดดเด่นมาก พร้อมเผยผลแล้วครับ',
          tags: { neuro: 4, med: 4, dent: 3, vet: 3 }
        }
      ]
    },
    q_lifestyle_goal: {
      id: 'q_lifestyle_goal',
      stepLabel: 'ข้อสรุปไลฟ์สไตล์ขั้นสุดท้าย',
      title: 'ข้อสุดท้ายแล้ว! อะไรคือ "รางวัลทางใจ" ที่ทำให้คุณตื่นมาทำงานได้อย่างมีความสุขทุกวัน?',
      subtitle: 'Serine AI จะใช้ข้อนี้ฟันธงคณะที่อยู่แล้วมีความสุขระยะยาวที่สุด',
      options: [
        {
          id: 'see_smile',
          icon: '😊',
          label: 'เห็นคนไข้หรือสัตว์เลี้ยงหายดีและยิ้มได้ตรงหน้าทันที',
          desc: 'ได้พลังใจทันทีจากการช่วยเหลือผู้คน/สัตว์ใกล้ชิด',
          nextId: null,
          reaction: 'ครบทุกมิติแล้วครับ! Serine AI วิเคราะห์เส้นทางและแผนเตรียมสอบให้คุณเรียบร้อย พร้อมเผยผลแล้ว',
          tags: { dent: 4, med: 4, vet: 4, neuro: 3 }
        },
        {
          id: 'own_freedom',
          icon: '✨',
          label: 'มีอิสระในการออกแบบชีวิต เปิดคลินิก/ร้านยา/แบรนด์ของตัวเองได้',
          desc: 'เติบโตมั่นคงและมีเวลาใช้ชีวิตกับคนที่รัก',
          nextId: null,
          reaction: 'ครบทุกมิติแล้วครับ! Serine AI คัดกรองคณะที่ลงตัวทั้งความถนัดและไลฟ์สไตล์ให้เรียบร้อยแล้ว',
          tags: { dent: 5, pharm: 5, neuro: 2 }
        },
        {
          id: 'deep_impact',
          icon: '🔬',
          label: 'ได้ค้นพบความจริงใหม่หรือสร้างนวัตกรรมที่ช่วยคนได้เป็นล้าน',
          desc: 'ภูมิใจที่ได้ผลักดันวงการวิทยาศาสตร์และสุขภาพไปข้างหน้า',
          nextId: null,
          reaction: 'ครบทุกมิติแล้วครับ! Serine AI จับคู่ศักยภาพสายวิจัย-นวัตกรรมกับคะแนนชีวะของคุณเรียบร้อยแล้ว',
          tags: { biotech: 5, medtech: 4, biomed: 4, pharm: 3 }
        }
      ]
    }
  };

  function computeAdaptiveFacultyState(history = [], skills = DEFAULT_SKILLS, note = '') {
    const scores = {};
    FACULTY_CATALOG.forEach((f) => { scores[f.id] = 24; });

    const skillMap = {};
    (skills || DEFAULT_SKILLS).forEach((s) => { skillMap[s.label] = Number(s.score || 75); });
    FACULTY_CATALOG.forEach((f) => {
      let skillBonus = 0;
      let wSum = 0;
      Object.entries(f.skillWeights || {}).forEach(([ch, w]) => {
        if (skillMap[ch] !== undefined) {
          skillBonus += (skillMap[ch] / 100) * 14 * w;
          wSum += w;
        }
      });
      if (wSum > 0) scores[f.id] += skillBonus / wSum;
    });

    let nextId = 'q_root';
    let lastReaction = 'สวัสดีครับ! ผมจะค่อยๆ ถามทีละข้อ และปรับคำถามถัดไปตามตัวตนของคุณจริงๆ ไม่เหมือนใครแน่นอน ลองเลือกข้อแรกเลยครับ ✦';
    const safeHistory = Array.isArray(history) ? history : [];

    safeHistory.forEach((entry) => {
      const node = FACULTY_ADAPTIVE_TREE[entry.qId];
      const opt = node?.options?.find((o) => o.id === entry.optId);
      if (opt) {
        Object.entries(opt.tags || {}).forEach(([fid, pts]) => {
          scores[fid] = (scores[fid] || 0) + pts * 10;
        });
        nextId = opt.nextId || null;
        if (opt.reaction) lastReaction = opt.reaction;
      }
    });

    const lowNote = String(note || '').toLowerCase();
    if (lowNote) {
      FACULTY_CATALOG.forEach((f) => {
        (f.keywords || []).forEach((kw) => {
          if (lowNote.includes(kw)) scores[f.id] += 14;
        });
      });
    }

    const maxRaw = Math.max(48, ...Object.values(scores));
    const ranked = FACULTY_CATALOG.map((f) => {
      const matchPct = Math.max(42, Math.min(98, Math.round((scores[f.id] / maxRaw) * 95)));
      return {
        ...f,
        matchPct,
        aiReason: `คำตอบเฉพาะทางของคุณผสานกับจุดแข็งด้าน${f.traits[0]}และพื้นฐานชีววิทยา สอดคล้องกับแนวทางของ${f.name} อย่างโดดเด่น`
      };
    }).sort((a, b) => b.matchPct - a.matchPct);

    const isComplete = safeHistory.length >= 4 || nextId === null;
    const currentQuestion = !isComplete && nextId ? FACULTY_ADAPTIVE_TREE[nextId] : null;
    const totalSteps = 4;
    const stepNumber = Math.min(totalSteps, safeHistory.length + 1);
    const confidencePct = Math.min(98, 35 + safeHistory.length * 16);

    const top1 = ranked[0];
    const top2 = ranked[1];
    const personaMap = {
      med: 'นักวินิจฉัยหัวใจผู้เยียวยา (Clinical Healer)',
      dent: 'ศิลปินวิทยาศาสตร์มือประณีต (Precision Artisan)',
      pharm: 'นักปรุงสูตรชีวโมเลกุล (Molecular Strategist)',
      vet: 'ผู้พิทักษ์ชีวิตและธรรมชาติ (Eco Guardian)',
      medtech: 'นักสืบห้องแล็บชีววิทยา (Lab Detective)',
      biotech: 'นักบุกเบิกพันธุศาสตร์อนาคต (Bio Innovator)',
      biomed: 'สถาปนิกนวัตกรรมสุขภาพ (HealthTech Architect)',
      neuro: 'นักถอดรหัสสมองและจิตใจ (Mind Explorer)'
    };
    const personaTitle = personaMap[top1.id] || 'นักวิทยาศาสตร์รุ่นใหม่ (Future Scholar)';
    const pathSummary = safeHistory.map((h) => h.optLabel).filter(Boolean).join(' → ');
    const counseling = `จากการสัมภาษณ์เชิงลึกแบบปรับตามตัวตน (${pathSummary || 'คัดกรองตัวตน'}) ผสานคะแนนเรดาร์ 6 บทหลัก คุณมีแววโดดเด่นที่สุดใน "${top1.name}" (${top1.matchPct}%) และรองลงมาคือ "${top2.name}" (${top2.matchPct}%) เพราะคุณมีสไตล์${top1.traits[0]}และ${top1.traits[1]} ชัดเจน หากตั้งเป้าคะแนน A-Level ชีววิทยาให้ถึง ${top1.bioTarget}% ขึ้นไป โอกาสติดรอบพอร์ตและรอบสอบสูงมากครับ`;
    const roadmap = [
      `เดือนที่ 1: เก็บบทชีววิทยาหลักให้เกิน ${top1.bioTarget}% โดยเน้นบทที่ออกสอบหนักสำหรับ${top1.short}`,
      `เดือนที่ 2: สะสมผลงาน/ค่ายวิชาการหรือโครงงานขนาดเล็กที่เกี่ยวกับ "${top1.careers[0]}" เพื่อเสริมความโดดเด่นใน Portfolio`,
      `เดือนที่ 3: ฝึกจับเวลาสนามสอบจริง (${top1.track}) สัปดาห์ละ 2 ชุด พร้อมเช็กจุดพลาดในสมุดข้อผิด`
    ];

    return {
      stepNumber,
      totalSteps,
      isComplete,
      confidencePct,
      currentQuestion,
      lastReaction,
      liveTop3: ranked.slice(0, 3),
      top3: ranked.slice(0, 3),
      allRanked: ranked,
      personaTitle,
      counseling,
      roadmap,
      pathSummary
    };
  }

  const FACULTY_GOAL_KEY = 'awt_faculty_goal_v1';
  function getSavedFacultyGoal() {
    try {
      const raw = typeof localStorage !== 'undefined' ? localStorage.getItem(FACULTY_GOAL_KEY) : null;
      return raw ? JSON.parse(raw) : null;
    } catch { return null; }
  }
  function saveFacultyGoal(goal) {
    try {
      if (typeof localStorage !== 'undefined') localStorage.setItem(FACULTY_GOAL_KEY, JSON.stringify(goal));
    } catch {}
  }

  // =========================================================================
  // Open Conversational AI Self-Discovery Engine (Unlocked, Non-Rigid!)
  // =========================================================================
  const OPEN_FACULTY_UNIVERSE = [
    ...FACULTY_CATALOG.map((f) => ({
      ...f,
      honestChallenge: f.id === 'med'
        ? 'เรียนหนัก 6 ปีและต้องรับแรงกดดันเรื่องชีวิตคนไข้+เข้าเวรสูง ควรลองเข้าค่ายแพทย์ดูหน้างานจริงก่อน'
        : f.id === 'dent'
          ? 'ต้องใช้ความประณีตมือและสมาธิสูงมากในพื้นที่แคบๆ รวมถึงการทำงานคลินิกที่ต้องคุยกับคนไข้ตลอด'
          : f.id === 'pharm'
            ? 'ต้องจำกลไกยาและเคมีค่อนข้างละเอียด แต่ได้สมดุลชีวิตดีและต่อยอดได้ทั้งโรงพยาบาล วิจัย และธุรกิจ'
            : f.id === 'vet'
              ? 'คนไข้พูดไม่ได้ ต้องอาศัยการสังเกตสูงและใจแข็งเมื่อต้องรักษาสัตว์ที่บาดเจ็บ'
              : 'ควรลองดูรายวิชาจริงของมหาวิทยาลัยที่สนใจเพื่อเช็กว่าตรงกับสไตล์การทำงานที่ชอบ'
    })),
    {
      id: 'psych', icon: '🧠', name: 'คณะจิตวิทยา (คลินิก / ประสาทวิทยา / องค์กร)', short: 'จิตวิทยา',
      track: 'สายพฤติกรรม · สุขภาพจิต', bioTarget: 65,
      kw: ['จิตวิทยา', 'ฟัง', 'คุย', 'ปลอบ', 'สมอง', 'ความรู้สึก', 'ใจ', 'คน', 'ให้คำปรึกษา', 'กลัวเลือด', 'เครียด', 'พฤติกรรม'],
      antiKw: ['ไม่อยากคุยกับคน'],
      careers: ['นักจิตวิทยาคลินิก', 'UX Researcher', 'นักจิตวิทยาองค์กร / HRBP', 'นักประสาทจิตวิทยา'],
      aiReason: 'คุณมีความละเอียดอ่อนในการเข้าใจความรู้สึกและพฤติกรรมมนุษย์ เหมาะกับงานที่ช่วยเยียวยาใจหรือเข้าใจความคิดคนโดยไม่ต้องผ่าตัด',
      honestChallenge: 'ต้องอ่านงานวิจัยและสถิติพฤติกรรมเยอะกว่าที่หลายคนคิด รวมถึงต้องฝึกวางขอบเขตอารมณ์ของตัวเอง'
    },
    {
      id: 'biomed_eng', icon: '🤖', name: 'วิศวกรรมชีวการแพทย์ (Biomedical Engineering)', short: 'วิศวะชีวการแพทย์',
      track: 'สายวิทย์-เทคโนโลยี · สร้างนวัตกรรม', bioTarget: 72,
      kw: ['เทคโนโลยี', 'หุ่นยนต์', 'สร้าง', 'ประดิษฐ์', 'เครื่องมือ', 'วิศวะ', 'โค้ด', 'คอม', 'ออกแบบ', 'นวัตกรรม', 'ai', 'กลัวเลือด'],
      antiKw: ['เกลียดคำนวณ'],
      careers: ['วิศวกรเครื่องมือแพทย์', 'นักพัฒนา AI ทางการแพทย์', 'นักออกแบบอวัยวะเทียม', 'R&D MedTech'],
      aiReason: 'ผสานความรู้ร่างกายมนุษย์เข้ากับเทคโนโลยีและการสร้างสิ่งประดิษฐ์ ช่วยคนไข้ได้เป็นล้านคนผ่านนวัตกรรมโดยไม่ต้องอยู่หน้าห้องผ่าตัด',
      honestChallenge: 'ต้องใช้คณิตศาสตร์ ฟิสิกส์ และการเขียนโปรแกรมควบคู่กับพื้นฐานชีววิทยา'
    },
    {
      id: 'bioinfo', icon: '💻', name: 'วิทยาการข้อมูล / ชีวสารสนเทศ (Data Science & Bioinformatics)', short: 'Data / AI ชีวะ',
      track: 'สายข้อมูล · AI & อนาคต', bioTarget: 70,
      kw: ['คอม', 'โค้ด', 'ข้อมูล', 'data', 'วิเคราะห์', 'ai', 'เกม', 'ทำงานอิสระ', 'work from home', 'อยู่หน้าจอ', 'ตรรกะ', 'สืบ'],
      antiKw: [],
      careers: ['Data Scientist สายสุขภาพ', 'Bioinformatics Analyst', 'AI Engineer', 'นักวิเคราะห์รหัสพันธุกรรม'],
      aiReason: 'เหมาะมากกับคนที่ชอบคิดเป็นระบบ วิเคราะห์ข้อมูล ชอบทำงานอิสระหรือทำงานกับคอมพิวเตอร์ และต้องการสายงานที่เติบโตสูงทั่วโลก',
      honestChallenge: 'ต้องฝึกทักษะการเขียนโค้ด (Python/SQL) และคณิตศาสตร์สถิติอย่างต่อเนื่อง'
    },
    {
      id: 'design_scicomm', icon: '🎨', name: 'ออกแบบนิเทศศิลป์ / UX Design & สื่อสารวิทยาศาสตร์', short: 'Design & UX',
      track: 'สายสร้างสรรค์ · สื่อสาร & ดิจิทัล', bioTarget: 55,
      kw: ['วาดรูป', 'ศิลปะ', 'ออกแบบ', 'ดีไซน์', 'ตัดต่อ', 'คอนเทนต์', 'เล่าเรื่อง', 'สร้างสรรค์', 'อิสระ', 'สวยงาม', 'ux', 'ui', 'ไม่ชอบท่อง'],
      antiKw: [],
      careers: ['UX/UI Designer', 'Medical Illustrator', 'Science Communicator / Creator', 'Product Designer'],
      aiReason: 'พลังสร้างสรรค์และการเล่าเรื่องของคุณโดดเด่นมาก สามารถนำมุมมองวิทย์มาต่อยอดเป็นงานออกแบบ UX หรือสื่อความรู้ที่เข้าถึงคนได้จริง',
      honestChallenge: 'ต้องสร้างพอร์ตโฟลิโอผลงานจริงและฝึกอธิบายเหตุผลเบื้องหลังงานออกแบบให้ลูกค้า/ทีมเข้าใจ'
    },
    {
      id: 'healthtech_biz', icon: '🚀', name: 'บริหารธุรกิจ / การจัดการนวัตกรรมสุขภาพ (HealthTech & Business)', short: 'ธุรกิจ & HealthTech',
      track: 'สายบริหาร · ผู้ประกอบการ', bioTarget: 55,
      kw: ['ธุรกิจ', 'ขาย', 'รวย', 'เจ้าของ', 'บริหาร', 'การตลาด', 'วางแผน', 'ผู้นำ', 'อิสระ', 'startup', 'โปรเจกต์', 'แบรนด์'],
      antiKw: [],
      careers: ['Founder / เจ้าของแบรนด์สุขภาพ', 'Product Manager', 'กลยุทธ์การตลาด HealthTech', 'ที่ปรึกษาธุรกิจ'],
      aiReason: 'คุณมีแววการมองภาพรวม วางแผน และสร้างคุณค่าในเชิงธุรกิจ เหมาะกับการเป็นคนขับเคลื่อนโปรเจกต์หรือสร้างแบรนด์ของตัวเอง',
      honestChallenge: 'ต้องเรียนรู้ทักษะการสื่อสาร การเงิน และการลงมือทดลองจริงนอกห้องเรียนอยู่เสมอ'
    },
    {
      id: 'env_marine', icon: '🌿', name: 'วิทยาศาสตร์สิ่งแวดล้อม / วิทยาศาสตร์ทางทะเล', short: 'สิ่งแวดล้อม/ทะเล',
      track: 'สายธรรมชาติ · ภาคสนาม & ESG', bioTarget: 68,
      kw: ['ธรรมชาติ', 'ป่า', 'ทะเล', 'สัตว์ป่า', 'เที่ยว', 'ภาคสนาม', 'โลก', 'สิ่งแวดล้อม', 'ต้นไม้', 'อิสระ', 'ไม่ชอบนั่งโต๊ะ'],
      antiKw: ['ไม่ชอบแดด'],
      careers: ['นักวิทยาศาสตร์ทางทะเล', 'ที่ปรึกษา ESG / Carbon Credit', 'นักนิเวศวิทยาภาคสนาม', 'นักอนุรักษ์'],
      aiReason: 'เหมาะกับหัวใจที่รักอิสระ ธรรมชาติ และการออกไปสำรวจโลกจริง ปัจจุบันสายงาน ESG และความยั่งยืนเป็นที่ต้องการสูงมากในองค์กรใหญ่',
      honestChallenge: 'บางงานต้องออกภาคสนามกลางแจ้งและเก็บตัวอย่างจริง ซึ่งเหนื่อยกายแต่ได้ประสบการณ์ชีวิตเต็มที่'
    },
    {
      id: 'forensic', icon: '🕵️', name: 'นิติวิทยาศาสตร์ / ชีววิทยานิติเวช', short: 'นิติวิทยาศาสตร์',
      track: 'สายสืบสวน · แล็บพิสูจน์หลักฐาน', bioTarget: 74,
      kw: ['สืบสวน', 'ไขคดี', 'นักสืบ', 'ปริศนา', 'dna', 'หลักฐาน', 'ตำรวจ', 'ละเอียด', 'ความยุติธรรม', 'ชันสูตร'],
      antiKw: [],
      careers: ['นักนิติวิทยาศาสตร์', 'ผู้เชี่ยวชาญตรวจ DNA พิสูจน์หลักฐาน', 'นักพิษวิทยานิติเวช'],
      aiReason: 'ความช่างสังเกตและใจที่ชอบไขปริศนาหาความจริงของคุณเข้ากันมากกับการพิสูจน์หลักฐานและตรวจวิเคราะห์ DNA',
      honestChallenge: 'ตำแหน่งรับราชการในไทยมีจำนวนจำกัด มักนิยมเรียน ป.ตรี วิทยาศาสตร์ (ชีวะ/เคมี/เทคนิคการแพทย์) แล้วต่อ ป.โท นิติวิทย์'
    }
  ];

  function getInitialFacultyInterview(studentName = 'น้อง') {
    const cleanName = String(studentName || 'น้อง').replace(/^(คุณ|ด\.ญ\.|ด\.ช\.|นาย|นางสาว)\s*/u, '').split(/\s+/)[0] || 'น้อง';
    return {
      conversation: [
        {
          role: 'ai',
          text: `สวัสดีครับ ${cleanName}! วันนี้เราไม่ได้มาทำข้อสอบเลือกช้อยส์แบบล็อกคำตอบนะ แต่มาลองคุยเปิดใจค้นหา "ตัวตนจริงๆ" ของน้องกัน`,
          question: 'ถ้าตัดเรื่องคะแนนหรือความคาดหวังคนอื่นออกไปก่อน — ตอนนี้น้องชอบทำอะไรแล้วรู้สึกเพลินจนลืมเวลา หรือกำลังลังเลเรื่องอนาคตยังไงอยู่ เล่าให้พี่ฟังแบบสบายๆ ได้เลยครับ?'
        }
      ],
      quickIdeas: [
        'ชอบวาดรูป/ออกแบบ แต่ที่บ้านอยากให้เรียนสายวิทย์',
        'ชอบชีวะบางบท แต่กลัวเลือดและไม่อยากเข้าเวรหนัก',
        'อยากทำงานอิสระ ได้คิดวิเคราะห์หรือทำธุรกิจเอง',
        'ยังไม่รู้เลยว่าตัวเองชอบอะไร อยากให้ช่วยถามทีละนิด'
      ],
      detectedTraits: ['กำลังเริ่มค้นหาตัวตน'],
      emergingDirections: [],
      depthPct: 15
    };
  }

  function scoreOpenFacultiesFromText(allText, skills = DEFAULT_SKILLS) {
    const t = String(allText || '').toLowerCase();
    const skillMap = Object.fromEntries((skills || []).map((s) => [s.id, Number(s.score || 0)]));
    const hasFearBlood = /กลัวเลือด|ไม่ชอบเลือด|ไม่อยากผ่าตัด|ไม่อยากเข้าเวร|ไม่เอาหมอ|ไม่อยากเรียนหมอ/.test(t);
    const hasCreative = /วาดรูป|ศิลปะ|ออกแบบ|ดีไซน์|ตัดต่อ|คอนเทนต์|เล่าเรื่อง|สร้างสรรค์|ux|ui/.test(t);
    const hasTech = /คอม|โค้ด|เกม|ai|หุ่นยนต์|เทคโนโลยี|data|ข้อมูล|วิศวะ|สร้าง/.test(t);
    const hasMind = /จิตวิทยา|คุย|ฟัง|ความรู้สึก|ใจ|สมอง|พฤติกรรม|เครียด|ปรึกษา/.test(t);
    const hasBiz = /ธุรกิจ|ขาย|แบรนด์|รวย|บริหาร|การตลาด|อิสระ|เจ้าของ/.test(t);
    const hasNature = /ธรรมชาติ|ทะเล|ป่า|สัตว์|ต้นไม้|เที่ยว|สิ่งแวดล้อม/.test(t);
    const hasClinic = /หมอ|แพทย์|รักษา|คนไข้|โรงพยาบาล|คลินิก|ฟัน|ยา|เภสัช/.test(t);

    const scored = OPEN_FACULTY_UNIVERSE.map((f) => {
      let sc = 42;
      const kws = f.kw || [];
      kws.forEach((k) => { if (t.includes(k)) sc += 14; });
      if (f.id === 'med') {
        if (hasFearBlood) sc -= 28;
        if (hasClinic && !hasFearBlood) sc += 16;
        if (/ช่วยชีวิต|ผ่าตัด|ตรวจโรค/.test(t)) sc += 18;
      }
      if (f.id === 'dent' && /ฟัน|สวย|ละเอียด|มือ|คลินิก/.test(t)) sc += 20;
      if (f.id === 'pharm' && (/ยา|เคมี|สมดุล|ธุรกิจ|วิจัย|กลัวเลือด/.test(t))) sc += 16;
      if (f.id === 'vet' && (/สัตว์|หมา|แมว/.test(t))) sc += 26;
      if (f.id === 'psych' && hasMind) sc += 20;
      if (f.id === 'design_scicomm' && hasCreative) sc += 24;
      if ((f.id === 'biomed_eng' || f.id === 'bioinfo') && hasTech) sc += 20;
      if (f.id === 'healthtech_biz' && hasBiz) sc += 22;
      if (f.id === 'env_marine' && hasNature) sc += 20;
      if (f.id === 'biotech' && /วิจัย|แล็บ|dna|ทดลอง|เบื้องหลัง/.test(t)) sc += 18;
      // Gentle biology affinity bonus only when student actually has real scores
      const avgBio = (skillMap.gen || 0) + (skillMap.imm || 0) + (skillMap.cell || 0);
      if (avgBio > 120 && ['med', 'pharm', 'biotech', 'biomed_eng'].includes(f.id)) sc += 6;
      return { ...f, _score: sc };
    }).sort((a, b) => b._score - a._score);

    const topScore = Math.max(60, scored[0]?._score || 60);
    return scored.map((f, idx) => ({
      ...f,
      matchPct: Math.max(58, Math.min(96, Math.round(74 + ((f._score - (topScore - 35)) / 42) * 20 - idx * 2)))
    }));
  }

  function buildLocalFacultyInterviewTurn(conversation = [], skills = DEFAULT_SKILLS) {
    const userMsgs = (conversation || []).filter((m) => m.role === 'user');
    const turns = userMsgs.length;
    const lastText = String(userMsgs[userMsgs.length - 1]?.text || '').trim();
    const allText = userMsgs.map((m) => m.text).join(' ');
    const ranked = scoreOpenFacultiesFromText(allText, skills);
    const emergingDirections = ranked.slice(0, 3).map((f) => ({ icon: f.icon, name: f.name, short: f.short, matchPct: f.matchPct }));

    const traits = [];
    if (/วาด|ออกแบบ|สร้างสรรค์|ศิลปะ|เล่าเรื่อง/.test(allText)) traits.push('สายสร้างสรรค์ & สื่อสาร');
    if (/คิด|วิเคราะห์|สืบ|โค้ด|ข้อมูล|ทดลอง|วิจัย/.test(allText)) traits.push('นักคิดวิเคราะห์เชิงลึก');
    if (/คุย|ฟัง|ช่วย|คน|ใจ|ปลอบ|สัตว์/.test(allText)) traits.push('หัวใจเข้าใจผู้อื่น');
    if (/อิสระ|ธุรกิจ|วางแผน|แบรนด์|เที่ยว/.test(allText)) traits.push('รักอิสระ & มองภาพใหญ่');
    if (/กลัวเลือด|ไม่อยากเข้าเวร|พักผ่อน|สมดุล/.test(allText)) traits.push('ให้ความสำคัญกับสมดุลชีวิต');
    if (!traits.length) traits.push('กำลังสำรวจจุดแข็งของตัวเอง', 'เปิดใจเรียนรู้มุมมองใหม่');

    const followUps = [
      {
        reaction: lastText.length > 4 ? `พี่ชอบมากเลยที่น้องกล้าเล่าตรงๆ ว่า "${lastText.slice(0, 48)}${lastText.length > 48 ? '…' : ''}" — นี่คือจุดเริ่มต้นของการรู้จักตัวเองที่แท้จริงเลยครับ` : 'ขอบคุณที่เริ่มเปิดใจคุยกันนะครับ!',
        nextQuestion: 'ลองนึกภาพอีก 7–10 ปีข้างหน้าดูนะ: วันทำงานธรรมดาๆ 1 วันแบบไหนที่ทำให้น้องตื่นมาแล้วรู้สึก "โอเคเลย ชีวิตแบบนี้แหละที่อยากอยู่" (เช่น ได้เจอคนเยอะๆ, นั่งสร้างงานเงียบๆ, ออกภาคสนาม หรือคุมโปรเจกต์ของตัวเอง)?',
        quickIdeas: ['ทำงานเงียบๆ ใช้สมาธิสร้างผลงาน', 'ได้คุยและช่วยเหลือคนแบบใกล้ชิด', 'ทำงานยืดหยุ่น มีเวลาส่วนตัวสูง', 'ได้ออกไปเจอโลกกว้าง ไม่ติดโต๊ะ']
      },
      {
        reaction: 'เห็นภาพไลฟ์สไตล์ที่น้องชอบชัดขึ้นเยอะเลยครับ! การเลือกคณะที่ดีไม่ใช่แค่ดูว่าเราเก่งอะไร แต่ต้องดูด้วยว่า "อะไรที่เราไม่โอเคเด็ดขาด"',
        nextQuestion: 'มีอะไรบ้างไหมที่น้องรู้สึกว่า "อันนี้ไม่เอาเด็ดขาด" เช่น ไม่อยากเห็นเลือด, ไม่อยากท่องจำยาวๆ, ไม่อยากเข้าเวรดึก, หรือไม่อยากทำงานซ้ำซากทุกวัน?',
        quickIdeas: ['ไม่อยากเห็นเลือดหรือเข้าเวรดึก', 'ไม่ชอบท่องจำอย่างเดียว ชอบลงมือทำ', 'ไม่อยากนั่งจ้องคอมทั้งวัน', 'กลัวงานที่ไม่มีเวลาให้ครอบครัว']
      },
      {
        reaction: 'ชัดเจนมากครับ! ตอนนี้พี่เริ่มเห็นเส้นทางหลายสายที่เข้ากับตัวตนของน้องแบบไม่ต้องฝืนตัวเองเลย',
        nextQuestion: 'สุดท้ายก่อนสรุปภาพรวม (หรือจะคุยต่อก็ได้นะ): เวลาเพื่อนๆ หรือคนรอบตัวมาขอความช่วยเหลือจากน้อง เขามักจะนึกถึงน้องในเรื่องอะไร หรือมีแรงกดดันจากที่บ้านเรื่องเลือกคณะอยู่ไหมครับ?',
        quickIdeas: ['เพื่อนชอบให้ช่วยติวหรืออธิบายเรื่องยากๆ', 'เพื่อนชอบมาปรึกษาเรื่องใจและปัญหาชีวิต', 'ที่บ้านอยากให้เรียนสายมั่นคง แต่ใจอยากลองสายอื่น', 'อยากให้ AI สรุปตัวตนและคณะที่ใช่ให้ดูเลย!']
      },
      {
        reaction: 'ข้อมูลที่น้องแชร์มาละเอียดและเป็นตัวของตัวเองมากๆ ครับ พี่พร้อมสรุปภาพรวมตัวตนและคณะที่ใช่ให้แล้ว (หรือถ้าน้องอยากเล่าอะไรเพิ่มอีกก็พิมพ์มาได้เลยนะ!)',
        nextQuestion: 'มีคณะไหนในใจที่น้องแอบสนใจอยู่แล้วและอยากให้พี่ช่วยเปรียบเทียบข้อดี–ข้อควรรู้ตามความจริงไหมครับ?',
        quickIdeas: ['ลองเทียบข้อดี-ข้อเสียของ 3 อันดับแรกให้หน่อย', 'ถ้ายังลังเล ควรลองพิสูจน์ตัวเองยังไงดี', 'กดปุ่มวิเคราะห์สรุปผลเลย!']
      }
    ];
    const pick = followUps[Math.min(Math.max(0, turns - 1), followUps.length - 1)];
    return {
      ...pick,
      detectedTraits: traits.slice(0, 4),
      emergingDirections,
      depthPct: Math.min(100, 20 + turns * 22)
    };
  }

  function analyzeOpenFacultyConversation(conversation = [], skills = DEFAULT_SKILLS, note = '') {
    const userText = (conversation || []).filter((m) => m.role === 'user').map((m) => m.text).join(' ') + ' ' + (note || '');
    const ranked = scoreOpenFacultiesFromText(userText, skills);
    const top3 = ranked.slice(0, 3);
    const lead = top3[0] || OPEN_FACULTY_UNIVERSE[0];
    const hiddenStrengths = [];
    if (/วาด|ออกแบบ|สร้างสรรค์|เล่าเรื่อง/.test(userText)) hiddenStrengths.push('การคิดสร้างสรรค์ & เล่าเรื่อง');
    if (/คิด|วิเคราะห์|สืบ|ทดลอง|โค้ด|ข้อมูล/.test(userText)) hiddenStrengths.push('การคิดวิเคราะห์เป็นระบบ');
    if (/คุย|ฟัง|ช่วย|คน|สัตว์|ใจ/.test(userText)) hiddenStrengths.push('ความเห็นอกเห็นใจผู้อื่น');
    if (/อิสระ|ธุรกิจ|วางแผน|สมดุล/.test(userText)) hiddenStrengths.push('การวางแผน & รู้จักขอบเขตตัวเอง');
    if (hiddenStrengths.length < 3) {
      ['ความกล้าตั้งคำถามกับตัวเอง', 'ความยืดหยุ่นในการเรียนรู้', 'การเชื่อมโยงความรู้กับโลกจริง'].forEach((s) => {
        if (hiddenStrengths.length < 3) hiddenStrengths.push(s);
      });
    }
    return {
      personaTitle: `นักค้นหาเส้นทางสาย "${lead.short}" ที่เป็นตัวของตัวเอง`,
      hiddenStrengths: hiddenStrengths.slice(0, 4),
      counseling: `จากทุกอย่างที่น้องเปิดใจเล่ามา น้องไม่ใช่คนที่ควรเลือกคณะตามกระแส แต่เหมาะกับเส้นทางที่ให้ทั้งความหมายและสอดคล้องกับไลฟ์สไตล์จริงๆ ของตัวเอง โดยเฉพาะสาย "${lead.name}" และ "${top3[1]?.short || 'สาขาที่เกี่ยวข้อง'}" ที่ดึงจุดแข็งของน้องออกมาได้เต็มที่โดยไม่ต้องฝืนครับ`,
      top3,
      roadmap: [
        `ลองเปิดโลกจริง: ดูคลิป "1 วันของรุ่นพี่${lead.short}" หรือลองเข้าค่าย/เวิร์กชอปสั้นๆ เพื่อเช็กความรู้สึกจริง`,
        `ต่อยอดจุดแข็ง: ทำมินิโปรเจกต์เล็กๆ ที่เกี่ยวกับ "${lead.short}" เก็บไว้ลงพอร์ตโฟลิโอและพิสูจน์ว่าชอบทำจริง`,
        `วางแผนสอบอย่างฉลาด: เช็กเกณฑ์ TCAS ของ ${lead.short} และเก็บคะแนนวิชาหลัก (รวมถึงชีวะเป้า ~${lead.bioTarget}%) แบบไม่กดดันเกินไป`
      ]
    };
  }

  async function runSerineFacultyInterviewTurn(conversation = [], skills = DEFAULT_SKILLS, studentName = 'นักเรียน AreWarin', profileSignals = null) {
    const local = buildLocalFacultyInterviewTurn(conversation, skills);
    const aiCfg = getSerineAiConfig();
    try {
      if (typeof fetch === 'function') {
        const resp = await fetch(aiCfg.endpoint || '/api/serine-ai', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            task: 'faculty-interview',
            studentName,
            conversation,
            skills,
            profileSignals: profileSignals || undefined,
            clientConfig: aiCfg.token ? { provider: aiCfg.provider, model: aiCfg.model, token: aiCfg.token } : { provider: aiCfg.provider, model: aiCfg.model }
          })
        });
        if (resp.ok) {
          const data = await resp.json();
          if (data && data.ok && data.nextQuestion) return { ...local, ...data };
        }
      }
    } catch {}
    return { ok: true, mode: 'serine-faculty-local', tokenConfigured: false, ...local };
  }

  async function runSerineFacultyMatch(answersOrConvo = {}, skills = DEFAULT_SKILLS, note = '', studentName = 'นักเรียน AreWarin', profileSignals = null) {
    const isConvo = Array.isArray(answersOrConvo) && answersOrConvo.some((m) => m && m.role);
    const isHist = !isConvo && Array.isArray(answersOrConvo);
    const local = isConvo
      ? analyzeOpenFacultyConversation(answersOrConvo, skills, note)
      : isHist
        ? computeAdaptiveFacultyState(answersOrConvo, skills, note)
        : computeFacultyMatch(answersOrConvo, skills, note);
    const answersPayload = isHist
      ? Object.fromEntries(answersOrConvo.map((h, i) => [`step${i + 1}_${h.qId}`, `${h.qTitle} => ${h.optLabel}`]))
      : (!isConvo ? answersOrConvo : undefined);
    const aiCfg = getSerineAiConfig();
    try {
      if (typeof fetch === 'function') {
        const resp = await fetch(aiCfg.endpoint || '/api/serine-ai', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            task: 'faculty-match',
            studentName,
            conversation: isConvo ? answersOrConvo : undefined,
            answers: answersPayload,
            top3: local.top3,
            personaTitle: local.personaTitle,
            skills,
            note,
            profileSignals: profileSignals || undefined,
            clientConfig: aiCfg.token ? { provider: aiCfg.provider, model: aiCfg.model, token: aiCfg.token } : { provider: aiCfg.provider, model: aiCfg.model }
          })
        });
        if (resp.ok) {
          const data = await resp.json();
          if (data && data.ok && data.top3) return { ...local, ...data, top3: data.top3.length ? data.top3 : local.top3 };
        }
      }
    } catch {}
    return { ok: true, mode: 'serine-faculty-algo', tokenConfigured: false, ...local };
  }

  // Daily Biology AI Digest Engine
  const DAILY_BIO_TOPICS = [
    { id: 'ALL', label: 'ทั้งหมด' },
    { id: 'exam', label: 'ออกสอบ A-Level' },
    { id: 'medical', label: 'การแพทย์' },
    { id: 'genetics', label: 'DNA & ไบโอเทค' },
    { id: 'nature', label: 'ธรรมชาติสุดทึ่ง' }
  ];

  const DAILY_BIO_ARCHIVE = [
    {
      id: 'db1',
      topic: 'genetics',
      chapter: 'พันธุศาสตร์',
      readTime: '1 นาที',
      title: 'ทำไมเซลล์ของเราถึงแก่ชรา? รู้จัก "Telomere" ปลอกหุ้มปลายสาย DNA',
      story: 'ปลายโครโมโซมของเราทุกคนมีปลอกป้องกันคล้ายปลายเชือกรองเท้าเรียกว่า Telomere ทุกครั้งที่เซลล์แบ่งตัวแบบ Mitosis ปลอกนี้จะสั้นลงทีละนิดเพราะเอนไซม์ DNA Polymerase จำลองปลายสาย Lagging strand ได้ไม่สุด เมื่อ Telomere สั้นจนถึงขีดจำกัด เซลล์จะหยุดแบ่งตัวและเข้าสู่ความชรา ยกเว้นเซลล์สืบพันธุ์และเซลล์มะเร็งที่มีเอนไซม์ Telomerase คอยต่อปลายให้ยาวอยู่เสมอ!',
      examHook: 'ออกสอบ A-Level บ่อย: เชื่อมโยงเรื่อง DNA Replication (Lagging strand & Okazaki fragments) และบทบาทของเอนไซม์ Telomerase ในเซลล์ต้นกำเนิดกับเซลล์มะเร็ง',
      bioWord: { term: 'Telomerase', pronounce: 'ทีโลเมอเรส', meaning: 'เอนไซม์ที่ช่วยต่อความยาวปลายโครโมโซม (Telomere) ไม่ให้สั้นลงหลังการแบ่งเซลล์' },
      quiz: {
        q: 'เหตุใดเซลล์ร่างกายทั่วไปจึงมี Telomere สั้นลงทุกครั้งที่แบ่งตัว?',
        choices: [
          'DNA Polymerase สร้างสายใหม่บน Lagging strand ที่ปลาย 5\' ได้ไม่สุดสาย',
          'DNA Helicase ตัดสายโครโมโซมขาดระหว่าง Anaphase',
          'Ribosome ไม่สามารถแปลรหัสปลายสาย DNA ได้',
          'เซลล์ร่างกายไม่มีนิวเคลียสในระยะ Interphase'
        ],
        ans: 0,
        exp: 'เมื่อถอด RNA Primer ที่ปลายสุดของสาย Lagging strand ออก DNA Polymerase ไม่สามารถเติมนิวคลีโอไทด์ทดแทนได้เพราะไม่มีปลาย 3\'-OH เดิมรองรับ'
      }
    },
    {
      id: 'db2',
      topic: 'medical',
      chapter: 'ภูมิคุ้มกัน',
      readTime: '1 นาที',
      title: 'วัคซีน mRNA สอนให้ร่างกายสร้างเกราะป้องกันได้ยังไง โดยไม่ฉีดเชื้อโรคจริง?',
      story: 'แทนที่จะฉีดเชื้อโรคที่อ่อนแรงเข้าไป วัคซีน mRNA จะส่งเพียง "พิมพ์เขียวรหัสพันธุกรรม" หุ้มด้วยอนุภาคไขมันระดับนาโน (Lipid Nanoparticle) เข้าสู่ไซโทพลาซึมของเซลล์ จากนั้น Ribosome ของเราเองจะอ่านรหัสและสร้างโปรตีนหนาม (Spike Protein) ชั่วคราว เพื่อปลุก B-Cell และ T-Cell ให้สร้าง Antibody และ Memory Cell รอรับมือเชื้อจริง โดย mRNA ไม่เข้าไปยุ่งกับ DNA ในนิวเคลียสเลย!',
      examHook: 'จุดหลอกยอดฮิต A-Level: วัคซีน mRNA กระตุ้นภูมิคุ้มกันก่อเอง (Active Immunity) และเกิดกระบวนการ Translation ที่ Ribosome ในไซโทพลาซึม ไม่ใช่ในนิวเคลียส',
      bioWord: { term: 'Active Immunity', pronounce: 'แอกทีฟ อิมมิวนิตี', meaning: 'ภูมิคุ้มกันก่อเองที่ร่างกายสร้าง Antibody และ Memory Cell ขึ้นเองหลังได้รับแอนติเจนหรือวัคซีน' },
      quiz: {
        q: 'การฉีดวัคซีน mRNA ทำให้เกิดภูมิคุ้มกันแบบใด และแปลรหัสสร้างโปรตีนที่ออร์แกเนลล์ใด?',
        choices: [
          'Passive Immunity ที่ไมโทคอนเดรีย',
          'Active Immunity ที่ Ribosome ในไซโทพลาซึม',
          'Passive Immunity ที่นิวเคลียส',
          'Active Immunity ที่ไลโซโซม'
        ],
        ans: 1,
        exp: 'วัคซีนกระตุ้นให้ร่างกายสร้างภูมิคุ้มกันและ Memory Cell เอง (Active Immunity) โดย mRNA ถูกแปลรหัส (Translation) ที่ Ribosome ในไซโทพลาซึม'
      }
    },
    {
      id: 'db3',
      topic: 'exam',
      chapter: 'สังเคราะห์แสง',
      readTime: '1 นาที',
      title: 'ทำไมกระบองเพชรถึงรอดกลางทะเลทราย? เคล็ดลับเปิดปากใบตอนกลางคืนของพืช CAM',
      story: 'ถ้าพืชทั่วไปเปิดปากใบกลางแดดทะเลทราย น้ำจะระเหยจนตายทันที พืชกลุ่ม CAM (เช่น กระบองเพชร สับปะรด กุหลาบหิน) จึงวิวัฒนาการให้ "เปิดปากใบรับ CO₂ เฉพาะตอนกลางคืน" แล้วตรึงเก็บไว้ในรูปกรดมาลิก (Malic Acid) ใน Vacuole พอเช้าแดดออกก็ปิดปากใบแน่นแล้วปล่อย CO₂ เข้าสู่ Calvin Cycle เพื่อสร้างน้ำตาลแบบไม่เสียน้ำเลย!',
      examHook: 'ออกสอบแทบทุกปี! เปรียบเทียบพืช C4 (แยกตำแหน่ง: Mesophyll vs Bundle sheath) กับพืช CAM (แยกเวลา: กลางคืน vs กลางวัน)',
      bioWord: { term: 'CAM Pathway', pronounce: 'แคม พาธเวย์', meaning: 'วิถีตรึงคาร์บอนแบบแยกเวลากลางคืน–กลางวันของพืชอวบน้ำเพื่อลดการคายน้ำ' },
      quiz: {
        q: 'ความแตกต่างหลักของการลด Photorespiration ระหว่างพืช C4 กับพืช CAM คือข้อใด?',
        choices: [
          'C4 แยกตำแหน่งเซลล์ ส่วน CAM แยกเวลากลางคืน–กลางวัน',
          'C4 ไม่ใช้ Calvin Cycle ส่วน CAM ใช้เฉพาะ Light Reaction',
          'C4 เปิดปากใบกลางคืน ส่วน CAM เปิดปากใบกลางวัน',
          'C4 เกิดที่ราก ส่วน CAM เกิดที่ลำต้นเท่านั้น'
        ],
        ans: 0,
        exp: 'พืช C4 แยกการตรึงคาร์บอน 2 ครั้งตามตำแหน่งเซลล์ (Mesophyll → Bundle sheath) ส่วนพืช CAM เกิดในเซลล์เดียวกันแต่แยกเวลา (กลางคืนตรึงเก็บ → กลางวันเข้า Calvin Cycle)'
      }
    },
    {
      id: 'db4',
      topic: 'medical',
      chapter: 'ระบบประสาท',
      readTime: '1 นาที',
      title: 'รู้ไหมว่า "ลำไส้" ผลิตสารแห่งความสุข Serotonin ได้มากกว่าสมองถึง 90%!',
      story: 'เวลาเครียดก่อนสอบแล้วรู้สึกปวดท้อง ไม่ใช่เรื่องบังเอิญครับ เพราะระบบประสาทลำไส้ (Enteric Nervous System) เชื่อมต่อตรงกับสมองผ่านเส้นประสาทคู่ที่ 10 (Vagus Nerve) แบคทีเรียดีในลำไส้และเซลล์เยื่อบุลำไส้ช่วยกระตุ้นการสร้างสารสื่อประสาท Serotonin กว่า 90% ของร่างกาย ซึ่งส่งผลต่อทั้งการขับถ่าย การนอนหลับ และอารมณ์ของเราโดยตรง',
      examHook: 'เชื่อมโยงบทระบบประสาท: เส้นประสาทสมองคู่ที่ 10 (Vagus Nerve) เป็นส่วนสำคัญของระบบ Parasympathetic ที่ควบคุมอวัยวะภายในช่วงพักผ่อน',
      bioWord: { term: 'Neurotransmitter', pronounce: 'นิวโรทรานสมิตเตอร์', meaning: 'สารสื่อประสาทที่หลั่งจากปลายแอกซอนข้าม Synapse ไปกระตุ้นเซลล์ถัดไป' },
      quiz: {
        q: 'เส้นประสาทสมองคู่ใดที่มีบทบาทหลักในการเชื่อมสมองกับอวัยวะภายในและระบบ Parasympathetic?',
        choices: ['คู่ที่ 1 (Olfactory)', 'คู่ที่ 2 (Optic)', 'คู่ที่ 10 (Vagus)', 'คู่ที่ 12 (Hypoglossal)'],
        ans: 2,
        exp: 'Vagus Nerve (เส้นประสาทสมองคู่ที่ 10) ทอดยาวจากก้านสมองไปยังหัวใจ ปอด และทางเดินอาหาร ควบคุมการทำงานแบบ Parasympathetic (Rest & Digest)'
      }
    },
    {
      id: 'db5',
      topic: 'nature',
      chapter: 'เซลล์',
      readTime: '1 นาที',
      title: 'แสงเรืองรองของหิ่งห้อย: ปฏิกิริยาเปลี่ยน ATP เป็นแสงเย็นที่ประสิทธิภาพสูงเกือบ 100%',
      story: 'หลอดไฟที่เราใช้ในบ้านสูญเสียพลังงานส่วนใหญ่ไปเป็นความร้อน แต่หิ่งห้อยเปลี่ยนพลังงานเคมีจาก ATP ได้เป็นแสงสว่างเย็น (Bioluminescence) แทบไม่มีความร้อนเลย โดยใช้สาร Luciferin ทำปฏิกิริยากับออกซิเจนและ ATP โดยมีเอนไซม์ Luciferase เป็นตัวเร่ง ปฏิกิริยานี้นักวิทยาศาสตร์ยังนำมาประยุกต์ตรวจหาเซลล์มะเร็งและตรวจความสะอาดอาหารด้วย!',
      examHook: 'เชื่อมโยงบทเมแทบอลิซึม & เอนไซม์: ATP คือแหล่งพลังงานพร้อมใช้ของเซลล์ และเอนไซม์ (ลงท้ายด้วย -ase) ช่วยลดพลังงานกระตุ้น (Ea) ของปฏิกิริยาเคมี',
      bioWord: { term: 'Bioluminescence', pronounce: 'ไบโอลูมิเนสเซนซ์', meaning: 'การเปล่งแสงของสิ่งมีชีวิตจากปฏิกิริยาเคมีภายในเซลล์ที่ใช้พลังงาน ATP และเอนไซม์' },
      quiz: {
        q: 'บทบาทของเอนไซม์ Luciferase ในการเรืองแสงของหิ่งห้อยสอดคล้องกับสมบัติเอนไซม์ข้อใด?',
        choices: [
          'เพิ่มพลังงานกระตุ้น (Ea) ของปฏิกิริยาให้สูงขึ้น',
          'ลดพลังงานกระตุ้น (Ea) ทำให้ปฏิกิริยาเกิดได้เร็วที่อุณหภูมิร่างกาย',
          'ถูกใช้หมดไปหลังจบปฏิกิริยาทุกครั้ง',
          'สร้างพลังงาน ATP ขึ้นมาเองโดยไม่ต้องใช้สารตั้งต้น'
        ],
        ans: 1,
        exp: 'เอนไซม์ทุกชนิดทำหน้าที่เป็นตัวเร่งปฏิกิริยาชีวภาพโดยลดพลังงานกระตุ้น (Activation Energy) และไม่ถูกใช้หมดไปหลังปฏิกิริยาสิ้นสุด'
      }
    }
  ];

  const DAILY_BIO_KEY = 'awt_daily_bio_v1';
  function pickLocalDailyBio(topic = 'ALL', excludeId = '', dateKey = new Date().toISOString().slice(0, 10)) {
    const pool = topic && topic !== 'ALL'
      ? DAILY_BIO_ARCHIVE.filter((x) => x.topic === topic)
      : DAILY_BIO_ARCHIVE;
    const list = pool.length ? pool : DAILY_BIO_ARCHIVE;
    const filtered = excludeId && list.length > 1 ? list.filter((x) => x.id !== excludeId) : list;
    const daySeed = Number(String(dateKey).replace(/\D/g, '').slice(-2)) || 1;
    const pick = excludeId
      ? filtered[Math.floor(Math.random() * filtered.length)]
      : filtered[daySeed % filtered.length];
    return { ...pick, dateKey };
  }

  function getDailyBioState() {
    const today = new Date().toISOString().slice(0, 10);
    try {
      const raw = typeof localStorage !== 'undefined' ? localStorage.getItem(DAILY_BIO_KEY) : null;
      if (raw) {
        const parsed = JSON.parse(raw);
        if (parsed && parsed.currentItem) return parsed;
      }
    } catch {}
    return {
      topic: 'ALL',
      streakDays: 4,
      savedIds: ['db1'],
      completedIds: [],
      quizPickedMap: {},
      currentItem: pickLocalDailyBio('ALL', '', today),
      aiMode: 'serine-daily-curated'
    };
  }

  function saveDailyBioState(st) {
    try {
      if (typeof localStorage !== 'undefined') localStorage.setItem(DAILY_BIO_KEY, JSON.stringify(st));
    } catch {}
  }

  async function runSerineDailyBio(topic = 'ALL', excludeId = '') {
    const dateKey = new Date().toISOString().slice(0, 10);
    const aiCfg = getSerineAiConfig();
    try {
      if (typeof fetch === 'function') {
        const resp = await fetch(aiCfg.endpoint || '/api/serine-ai', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            task: 'daily-biology',
            topic,
            excludeId,
            dateKey,
            clientConfig: aiCfg.token ? { provider: aiCfg.provider, model: aiCfg.model, token: aiCfg.token } : { provider: aiCfg.provider, model: aiCfg.model }
          })
        });
        if (resp.ok) {
          const data = await resp.json();
          if (data && data.ok && data.item) return data;
        }
      }
    } catch {}
    return { ok: true, mode: 'serine-daily-curated', tokenConfigured: false, item: pickLocalDailyBio(topic, excludeId, dateKey) };
  }

  // -------------------------------------------------------------------------
  // 11. Flagship Serine AI Studio 2.0 (4 Modes + Live API + Thai Voice TTS)
  // -------------------------------------------------------------------------
  const SERINE_AI_MODES = [
    { id: 'normal', icon: '💬', label: 'ติวเตอร์ส่วนตัว', sub: 'อธิบายละเอียด เข้าใจง่าย', placeholder: 'ถามโจทย์ ชีววิทยา หรือให้สรุปบทเรียนได้เลย…' },
    { id: 'socratic', icon: '💡', label: 'ใบ้ทีละขั้น', sub: 'ฝึกคิดเองแบบ Socratic', placeholder: 'วางโจทย์หรือแนบรูปให้ Serine AI ใบ้ทีละขั้น…' },
    { id: 'drill', icon: '⚡', label: 'ติวสอบเร็ว', sub: 'ยิงโจทย์ + ทริกจำเร็ว', placeholder: 'พิมพ์ชื่อบทที่อยากให้สุ่มโจทย์ เช่น พันธุศาสตร์…' },
    { id: 'planner', icon: '🗺', label: 'วางแผนสอบ', sub: 'จัดตารางอ่าน 7 วัน', placeholder: 'บอกจำนวนชั่วโมงว่างต่อวันเพื่อให้จัดแผนอ่าน…' }
  ];

  function buildLocalSerineChatReply(message = '', mode = 'normal', ctx = {}, hasImage = false, hintStep = 1) {
    const q = String(message || '').trim();
    const low = q.toLowerCase();
    const skills = ctx.skills || DEFAULT_SKILLS;
    const weakest = [...skills].sort((a, b) => a.score - b.score)[0] || { label: 'ภูมิคุ้มกัน', score: 68 };
    const strongest = [...skills].sort((a, b) => b.score - a.score)[0] || { label: 'พันธุศาสตร์', score: 92 };
    const remain = Number(ctx.remainHours ?? 14.5);

    if (mode === 'socratic' || hasImage || low.includes('ใบ้')) {
      return {
        reply: socraticHintReply(q, hintStep, hasImage),
        followUps: ['ขอคำใบ้ขั้นถัดไป', 'ช่วยเช็กว่าหนูคิดถูกไหม', 'ขอเฉลยพร้อมทริกจำเร็ว']
      };
    }

    if (mode === 'drill' || low.includes('สุ่มโจทย์') || low.includes('ติวสอบ')) {
      const bank = getExamBank();
      const matched = bank.filter((item) => low && item.chapter && low.includes(item.chapter.toLowerCase()));
      const pool = matched.length ? matched : bank;
      const pick = pool[Math.floor(Math.random() * pool.length)];
      const letters = ['A', 'B', 'C', 'D'];
      const choicesTxt = (pick.choices || []).map((c, i) => `${letters[i] || i + 1}) ${c}`).join('\n');
      return {
        reply: `⚡ โจทย์ลับสมองด่วน (${pick.chapter} · ${pick.examCategory || 'A-Level'} พ.ศ. ${pick.year || '2569'}):\n${pick.stemTop || pick.q}${pick.stemBottom ? '\n' + pick.stemBottom : ''}\n\n${choicesTxt}\n\n✦ เฉลย: ${pick.choices?.[pick.ans] || ''}\n💡 ทริกจำเร็ว: ${pick.shortcut || pick.exp}`,
        followUps: ['สุ่มโจทย์บทภูมิคุ้มกันอีกข้อ', 'สุ่มโจทย์บทพันธุศาสตร์', 'เปิดสนามสอบจับเวลาเลย']
      };
    }

    if (mode === 'planner' || low.includes('แผน') || low.includes('ตารางอ่าน')) {
      return {
        reply: `🗺 แผนเตรียมสอบส่วนตัว 7 วัน (ปรับตามเรดาร์ของคุณ):\n• จุดเร่งด่วนอันดับ 1: บท "${weakest.label}" (${weakest.score}%) → ติววันละ 35 นาที (แฟลชการ์ด 10 น. + โจทย์แยกเรื่อง 25 น.)\n• รักษาฐานคะแนน: บท "${strongest.label}" (${strongest.score}%) → ทำสปีดเทสต์สัปดาห์ละ 1 ชุด\n• ชั่วโมงเรียนคงเหลือ ${remain} ชม. เพียงพอสำหรับเก็บเนื้อหา + ตะลุยข้อสอบเก่า A-Level พ.ศ. 2566–2569 ได้สบายครับ\n• เป้าหมายคณะ: ${ctx.facultyGoal || 'สายวิทย์–สุขภาพ'} — เน้นทำคะแนนชีวะให้ทะลุ 82%+`,
        followUps: ['จัดตารางเฉพาะวันเสาร์-อาทิตย์', 'ชั่วโมงพอถึงวันสอบไหม?', 'สุ่มโจทย์บทที่อ่อนที่สุด']
      };
    }

    if (low.includes('dna') || low.includes('พันธุ') || low.includes('mrna') || low.includes('helicase')) {
      return {
        reply: `🧬 สรุปคีย์เวิร์ดออกสอบบ่อย บทพันธุศาสตร์ & DNA:\n1) DNA Helicase = คลายเกลียวคู่ (สลายพันธะไฮโดรเจน)\n2) คู่เบส C≡G มี 3 พันธะไฮโดรเจน (แข็งแรงกว่า A=T ที่มี 2 พันธะ)\n3) Transcription: สร้าง mRNA ทิศ 5' → 3' โดยใช้ Uracil (U) แทน Thymine (T)\n\n💡 จุดหลอกที่เจอประจำ: อย่าลืมเช็กทิศ 3'→5' ของสายแม่แบบก่อนจับคู่เบสเสมอนะครับ!`,
        followUps: ['สุ่มโจทย์ DNA 1 ข้อ', 'สรุปบทภูมิคุ้มกันต่อ', 'ขอใบ้ทีละขั้นเรื่อง Translation']
      };
    }

    if (low.includes('ภูมิคุ้มกัน') || low.includes('b-cell') || low.includes('t-cell') || low.includes('วัคซีน')) {
      return {
        reply: `🛡 สรุปกลไกระบบภูมิคุ้มกันจำเพาะแบบจำแม่นใน 30 วิ:\n• B-Cell → แปลงร่างเป็น Plasma Cell (หลั่ง Antibody) + Memory B-Cell\n• Helper T-Cell (CD4⁺) → หัวหน้าสั่งการ หลั่ง Cytokine กระตุ้นทั้ง B-Cell และ Cytotoxic T-Cell\n• Cytotoxic T-Cell (CD8⁺) → ทำลายเซลล์ที่ติดเชื้อไวรัส/เซลล์มะเร็งโดยตรง\n• วัคซีน = Active Immunity (สร้างเอง อยู่ยาว) · เซรุ่ม = Passive Immunity (รับมา ออกฤทธิ์ทันที)`,
        followUps: ['สุ่มโจทย์ภูมิคุ้มกัน 1 ข้อ', 'วางแผนเก็บคะแนนบทนี้ใน 7 วัน', 'อธิบายความต่างวัคซีนกับเซรุ่ม']
      };
    }

    return {
      reply: studyCoachReply(q, { skills, remainHours: remain, homework: ctx.homework || DEFAULT_HOMEWORK }),
      followUps: ['สรุปจุดออกสอบบทพันธุศาสตร์', 'สรุปกลไกภูมิคุ้มกัน B-Cell / T-Cell', 'สุ่มโจทย์ลับสมอง 1 ข้อ']
    };
  }

  async function runSerineChat(payload = {}) {
    const aiCfg = getSerineAiConfig();
    const local = buildLocalSerineChatReply(payload.message, payload.mode, payload.studentContext, !!payload.hasImage, Number(payload.hintStep || 1));
    try {
      if (typeof fetch === 'function') {
        const resp = await fetch(aiCfg.endpoint || '/api/serine-ai', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            task: 'chat',
            mode: payload.mode || 'normal',
            message: payload.message || '',
            history: (payload.history || []).slice(-6).map((m) => ({ role: m.role, text: m.text })),
            studentContext: payload.studentContext || {},
            hasImage: !!payload.hasImage || !!payload.imageDataUrl,
            imageDataUrl: typeof payload.imageDataUrl === 'string' ? payload.imageDataUrl : '',
            hintStep: Number(payload.hintStep || 1),
            clientConfig: aiCfg.token ? { provider: aiCfg.provider, model: aiCfg.model, token: aiCfg.token } : { provider: aiCfg.provider, model: aiCfg.model }
          })
        });
        if (resp.ok) {
          const data = await resp.json();
          if (data && data.ok && data.reply) return data;
        }
      }
    } catch {}
    return { ok: true, mode: 'serine-studio-local', tokenConfigured: false, ...local };
  }

  function speakThaiText(text, onEnd) {
    try {
      if (typeof window === 'undefined' || !('speechSynthesis' in window)) return false;
      window.speechSynthesis.cancel();
      const cleaned = String(text || '').replace(/[✦⚡🛡🧬🗺💡🔥★✓✕•]/g, ' ').replace(/\s+/g, ' ').trim();
      if (!cleaned) return false;
      const ut = new SpeechSynthesisUtterance(cleaned);
      ut.lang = 'th-TH';
      ut.rate = 1.02;
      ut.onend = () => { if (typeof onEnd === 'function') onEnd(); };
      ut.onerror = () => { if (typeof onEnd === 'function') onEnd(); };
      window.speechSynthesis.speak(ut);
      return true;
    } catch {
      return false;
    }
  }

  function stopThaiSpeech() {
    try {
      if (typeof window !== 'undefined' && 'speechSynthesis' in window) window.speechSynthesis.cancel();
    } catch {}
  }

  function registerPwa() {
    if (typeof window !== 'undefined' && 'serviceWorker' in navigator && location.protocol !== 'file:') {
      window.addEventListener('load', () => {
        navigator.serviceWorker.register('./sw.js').catch(() => {});
      });
    }
  }

  async function uploadPaymentSlipToDrive(payload = {}) {
    const sheetUrl = getGoogleSheetExamUrl();
    const resp = await fetch('/api/exam-sheets', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        action: 'upload-payment-slip',
        sheetUrl,
        base64: String(payload.base64 || '').replace(/^data:[^;]+;base64,/, ''),
        mimeType: payload.mimeType || 'image/jpeg',
        studentCode: payload.studentCode || '',
        studentName: payload.studentName || '',
        invoiceId: payload.invoiceId || '',
        amount: Number(payload.amount || 0),
        couponCode: payload.couponCode || '',
        note: payload.note || ''
      })
    });
    return resp.json().catch(() => ({ ok: false, error: 'ไม่สามารถอ่านผลตอบกลับจากเซิร์ฟเวอร์ได้' }));
  }

  return {
    promptPayPayload,
    encodeQrMatrix,
    renderQrSvg,
    downloadQrPng,
    downloadParentReportPng,
    computeBadges,
    analyzeSkillRadar,
    getSerineAiConfig,
    saveSerineAiConfig,
    runSerineRadarAnalysis,
    renderRadarSvg,
    renderScoreChartSvg,
    studyCoachReply,
    COURSE_TYPE_META,
    DEFAULT_COURSES_V2,
    getCoursesV2,
    saveCoursesV2,
    DNA_FORK_SVG_DATA,
    IMMUNE_PATH_SVG_DATA,
    CHLOROPLAST_SVG_DATA,
    EXAM_CATEGORIES,
    EXAM_YEARS,
    EXAM_DIFFICULTIES,
    DEFAULT_EXAM_BANK,
    getGoogleSheetExamUrl,
    saveGoogleSheetExamUrl,
    getExamBank,
    saveExamBankLocal,
    getExamFacets,
    buildExamSession,
    analyzeExamResult,
    addExamQuestionToSheet,
    logExamAttemptToSheet,
    logAttendanceToSheet,
    syncAttendanceBulkToSheet,
    explainQuestionWithSerine,
    DEFAULT_MISTAKES,
    getMistakes,
    saveMistakes,
    recordExamMistakes,
    REWARD_SHOP,
    getRewardsState,
    saveRewardsState,
    socraticHintReply,
    MEMBERSHIP_TIERS,
    computeMembershipTier,
    getMemberProfile,
    saveMemberProfile,
    getPointsLedger,
    awardMemberPoints,
    dailyMemberCheckIn,
    getCoupons,
    saveCoupons,
    claimPromoCode,
    markCouponUsed,
    getReceipts,
    addReceipt,
    downloadReceiptPng,
    getStudySheets,
    saveStudySheets,
    downloadStudySheet,
    SKY_MOODS,
    getLivingSkyState,
    FACULTY_QUIZ,
    FACULTY_ADAPTIVE_TREE,
    FACULTY_CATALOG,
    computeFacultyMatch,
    computeAdaptiveFacultyState,
    getInitialFacultyInterview,
    buildLocalFacultyInterviewTurn,
    analyzeOpenFacultyConversation,
    runSerineFacultyInterviewTurn,
    getSavedFacultyGoal,
    saveFacultyGoal,
    runSerineFacultyMatch,
    DAILY_BIO_TOPICS,
    DAILY_BIO_ARCHIVE,
    pickLocalDailyBio,
    getDailyBioState,
    saveDailyBioState,
    runSerineDailyBio,
    SERINE_AI_MODES,
    buildLocalSerineChatReply,
    runSerineChat,
    speakThaiText,
    stopThaiSpeech,
    DEFAULT_FLASHCARDS,
    DEFAULT_QUIZ,
    DEFAULT_VAULT,
    DEFAULT_MAKEUP_SLOTS,
    DEFAULT_SKILLS,
    DEFAULT_SCORE_HISTORY,
    DEFAULT_HOMEWORK,
    DEFAULT_EXAMS,
    DEFAULT_PLANNER,
    DEFAULT_MESSAGES,
    uploadPaymentSlipToDrive,
    encodeQrMatrix,
    registerPwa
  };
});
