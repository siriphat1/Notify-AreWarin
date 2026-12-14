'use strict';
// Zero-dependency PromptPay QR PNG generator with centered AreWarin Logo (ECC-H 30% recovery)
// Works on Vercel Serverless Functions & local dev-server.js — directly embeddable in LINE Flex Cards!

const fs = require('node:fs');
const path = require('node:path');
const zlib = require('node:zlib');
const tools = require('../lib/awt-tools');

const DEFAULT_PROMPTPAY_ID = '1901001151577';

// Precomputed CRC32 table for PNG chunks
const CRC_TABLE = new Uint32Array(256);
for (let n = 0; n < 256; n++) {
  let c = n;
  for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
  CRC_TABLE[n] = c >>> 0;
}
function crc32(buf) {
  let c = 0xffffffff;
  for (let i = 0; i < buf.length; i++) c = CRC_TABLE[(c ^ buf[i]) & 0xff] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
}
function pngChunk(type, data) {
  const typeBuf = Buffer.from(type, 'ascii');
  const lenBuf = Buffer.alloc(4);
  lenBuf.writeUInt32BE(data.length, 0);
  const body = Buffer.concat([typeBuf, data]);
  const crcBuf = Buffer.alloc(4);
  crcBuf.writeUInt32BE(crc32(body), 0);
  return Buffer.concat([lenBuf, body, crcBuf]);
}

function encodeRgbaPng(width, height, rgba) {
  const stride = width * 4;
  const raw = Buffer.alloc((stride + 1) * height);
  for (let y = 0; y < height; y++) {
    raw[y * (stride + 1)] = 0; // filter None
    rgba.copy(raw, y * (stride + 1) + 1, y * stride, (y + 1) * stride);
  }
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(width, 0);
  ihdr.writeUInt32BE(height, 4);
  ihdr[8] = 8; // 8-bit
  ihdr[9] = 6; // RGBA
  ihdr[10] = 0;
  ihdr[11] = 0;
  ihdr[12] = 0;
  const idat = zlib.deflateSync(raw, { level: 6 });
  return Buffer.concat([
    Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]),
    pngChunk('IHDR', ihdr),
    pngChunk('IDAT', idat),
    pngChunk('IEND', Buffer.alloc(0))
  ]);
}

function paeth(a, b, c) {
  const p = a + b - c;
  const pa = Math.abs(p - a);
  const pb = Math.abs(p - b);
  const pc = Math.abs(p - c);
  if (pa <= pb && pa <= pc) return a;
  if (pb <= pc) return b;
  return c;
}

// Pure-Node RGBA PNG decoder for assets/icon-192.png (8-bit colorType 6 or 2)
let cachedLogo = null;
function loadLogoRgba() {
  if (cachedLogo !== null) return cachedLogo;
  try {
    const logoPath = path.join(__dirname, '..', 'assets', 'icon-192.png');
    const buf = fs.readFileSync(logoPath);
    let pos = 8;
    let width = 0;
    let height = 0;
    let colorType = 6;
    const idatParts = [];
    while (pos + 8 <= buf.length) {
      const len = buf.readUInt32BE(pos);
      const type = buf.toString('ascii', pos + 4, pos + 8);
      const chunk = buf.subarray(pos + 8, pos + 8 + len);
      pos += 12 + len;
      if (type === 'IHDR') {
        width = chunk.readUInt32BE(0);
        height = chunk.readUInt32BE(4);
        colorType = chunk[9];
      } else if (type === 'IDAT') {
        idatParts.push(chunk);
      } else if (type === 'IEND') break;
    }
    const bpp = colorType === 6 ? 4 : colorType === 2 ? 3 : 0;
    if (!width || !height || !bpp) {
      cachedLogo = false;
      return false;
    }
    const inflated = zlib.inflateSync(Buffer.concat(idatParts));
    const stride = width * bpp;
    const raw = Buffer.alloc(stride * height);
    for (let y = 0; y < height; y++) {
      const filter = inflated[y * (stride + 1)];
      const srcRow = y * (stride + 1) + 1;
      const dstRow = y * stride;
      for (let x = 0; x < stride; x++) {
        const val = inflated[srcRow + x];
        const left = x >= bpp ? raw[dstRow + x - bpp] : 0;
        const up = y > 0 ? raw[dstRow - stride + x] : 0;
        const upLeft = x >= bpp && y > 0 ? raw[dstRow - stride + x - bpp] : 0;
        let out = val;
        if (filter === 1) out = (val + left) & 0xff;
        else if (filter === 2) out = (val + up) & 0xff;
        else if (filter === 3) out = (val + ((left + up) >> 1)) & 0xff;
        else if (filter === 4) out = (val + paeth(left, up, upLeft)) & 0xff;
        raw[dstRow + x] = out;
      }
    }
    const rgba = Buffer.alloc(width * height * 4);
    if (bpp === 4) {
      raw.copy(rgba);
    } else {
      for (let i = 0, j = 0; i < raw.length; i += 3, j += 4) {
        rgba[j] = raw[i];
        rgba[j + 1] = raw[i + 1];
        rgba[j + 2] = raw[i + 2];
        rgba[j + 3] = 255;
      }
    }
    cachedLogo = { width, height, rgba };
    return cachedLogo;
  } catch {
    cachedLogo = false;
    return false;
  }
}

function blendPixel(buf, idx, r, g, b, a) {
  if (a <= 0) return;
  if (a >= 255) {
    buf[idx] = r;
    buf[idx + 1] = g;
    buf[idx + 2] = b;
    buf[idx + 3] = 255;
    return;
  }
  const inv = 255 - a;
  buf[idx] = Math.round((r * a + buf[idx] * inv) / 255);
  buf[idx + 1] = Math.round((g * a + buf[idx + 1] * inv) / 255);
  buf[idx + 2] = Math.round((b * a + buf[idx + 2] * inv) / 255);
  buf[idx + 3] = 255;
}

function generatePromptPayQrPng({ amount = 0, targetId = DEFAULT_PROMPTPAY_ID } = {}) {
  const cleanAmt = Math.max(0, Math.round(Number(amount || 0) * 100) / 100);
  const payload = tools.promptPayPayload(targetId || DEFAULT_PROMPTPAY_ID, cleanAmt);
  const mat = tools.encodeQrMatrix(payload, 'H');
  const n = mat.length;

  const size = 560;
  const rgba = Buffer.alloc(size * size * 4, 255);

  // Fill soft white card background with subtle champagne gold border
  const framePad = 14;
  const qrArea = size - framePad * 2;
  const quiet = 3;
  const totalMods = n + quiet * 2;
  const modPx = Math.floor(qrArea / totalMods);
  const actualQrPx = modPx * totalMods;
  const offset = Math.floor((size - actualQrPx) / 2);

  // Subtle gold outer border (3px inset)
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const idx = (y * size + x) * 4;
      const inOuter = x >= 4 && x < size - 4 && y >= 4 && y < size - 4;
      const inInner = x >= 8 && x < size - 8 && y >= 8 && y < size - 8;
      if (inOuter && !inInner) {
        rgba[idx] = 230;
        rgba[idx + 1] = 207;
        rgba[idx + 2] = 160;
        rgba[idx + 3] = 255;
      }
    }
  }

  // Center circular clear zone for AreWarin Logo (<= 22% diameter, safely within ECC-H 30%)
  const cx = size / 2;
  const cy = size / 2;
  const clearR = actualQrPx * 0.118;
  const goldRingOuter = clearR;
  const goldRingInner = clearR - 4.5;
  const logoR = goldRingInner - 3.5;

  // Draw QR modules in Royal Sapphire (#122854)
  for (let r = 0; r < n; r++) {
    for (let c = 0; c < n; c++) {
      if (mat[r][c] !== 1) continue;
      const x0 = offset + (c + quiet) * modPx;
      const y0 = offset + (r + quiet) * modPx;
      const mcx = x0 + modPx / 2;
      const mcy = y0 + modPx / 2;
      const dist = Math.hypot(mcx - cx, mcy - cy);
      if (dist < clearR + 4) continue;
      for (let py = y0; py < y0 + modPx; py++) {
        for (let px = x0; px < x0 + modPx; px++) {
          const idx = (py * size + px) * 4;
          rgba[idx] = 18;
          rgba[idx + 1] = 40;
          rgba[idx + 2] = 84;
          rgba[idx + 3] = 255;
        }
      }
    }
  }

  // Draw crisp white medallion + champagne gold ring + AreWarin Logo right in the center
  const logo = loadLogoRgba();
  const minY = Math.max(0, Math.floor(cy - goldRingOuter - 4));
  const maxY = Math.min(size - 1, Math.ceil(cy + goldRingOuter + 4));
  const minX = Math.max(0, Math.floor(cx - goldRingOuter - 4));
  const maxX = Math.min(size - 1, Math.ceil(cx + goldRingOuter + 4));

  for (let y = minY; y <= maxY; y++) {
    for (let x = minX; x <= maxX; x++) {
      const dist = Math.hypot(x - cx, y - cy);
      if (dist > goldRingOuter + 2) continue;
      const idx = (y * size + x) * 4;
      if (dist > goldRingOuter) {
        // White halo anti-alias
        blendPixel(rgba, idx, 255, 255, 255, Math.round(Math.max(0, 1 - (dist - goldRingOuter) / 2) * 255));
      } else if (dist > goldRingInner) {
        // Champagne gold border (#D8AE5A)
        blendPixel(rgba, idx, 216, 174, 90, 255);
      } else if (dist > logoR) {
        // Crisp white inner ring
        blendPixel(rgba, idx, 255, 255, 255, 255);
      } else if (logo) {
        // Bilinear sample from assets/icon-192.png
        const u = (x - (cx - logoR)) / (logoR * 2);
        const v = (y - (cy - logoR)) / (logoR * 2);
        const sx = Math.min(logo.width - 1, Math.max(0, Math.floor(u * logo.width)));
        const sy = Math.min(logo.height - 1, Math.max(0, Math.floor(v * logo.height)));
        const sIdx = (sy * logo.width + sx) * 4;
        blendPixel(rgba, idx, logo.rgba[sIdx], logo.rgba[sIdx + 1], logo.rgba[sIdx + 2], logo.rgba[sIdx + 3]);
      } else {
        // Fallback royal sapphire circle if logo file missing
        blendPixel(rgba, idx, 29, 79, 160, 255);
      }
    }
  }

  return encodeRgbaPng(size, size, rgba);
}

module.exports = async (req, res) => {
  try {
    const q = req.query || {};
    const amount = Number(q.amount || 0);
    const id = String(q.id || process.env.PROMPTPAY_ID || DEFAULT_PROMPTPAY_ID).replace(/\D/g, '') || DEFAULT_PROMPTPAY_ID;
    const png = generatePromptPayQrPng({ amount, targetId: id });
    res.setHeader('Content-Type', 'image/png');
    res.setHeader('Cache-Control', 'public, max-age=86400, s-maxage=86400');
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.statusCode = 200;
    return res.end(png);
  } catch (err) {
    res.statusCode = 500;
    res.setHeader('Content-Type', 'application/json');
    return res.end(JSON.stringify({ error: err.message || 'QR generation failed' }));
  }
};

module.exports.generatePromptPayQrPng = generatePromptPayQrPng;
