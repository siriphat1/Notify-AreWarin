'use strict';
// Serine AI Analytics Serverless Endpoint for AreWarin Tutor
// Plug-and-play AI Token support:
//   1) Vercel Environment Variables (Recommended for production):
//      - GEMINI_API_KEY (default model: gemini-2.5-flash)
//      - or OPENAI_API_KEY (+ optional OPENAI_BASE_URL, OPENAI_MODEL)
//   2) Client-side test token via the Radar "⚙ ตั้งค่า AI Token" modal
//   3) Automatic graceful fallback to Serine Hybrid Algorithm Engine (Ebbinghaus + Exam-Weight ROI)

const tools = require('../lib/awt-tools');

function sendJson(res, status, data) {
  res.statusCode = status;
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  res.setHeader('Cache-Control', 'no-store');
  res.end(JSON.stringify(data));
}

function buildThaiPrompt(studentName, algo) {
  const chapterLines = (algo.chapters || [])
    .map(
      (c) =>
        `- ${c.label}: คะแนน ${c.score}%, น้ำหนักข้อสอบ ${c.examWeight}%, ทบทวนล่าสุด ${c.daysAgo} วันก่อน, ความจำคงเหลือ Ebbinghaus ${c.retention}%, ดัชนี ROI ${c.roiScore} (อันดับ #${c.priorityRank})`
    )
    .join('\n');

  return [
    'คุณคือ Serine AI ผู้ช่วยวิเคราะห์การเรียนอัจฉริยะของสถาบันกวดวิชา AreWarin Tutor',
    `นักเรียน: ${studentName || 'นักเรียน AreWarin'}`,
    `เป้าหมายคะแนนสอบ: ${algo.target}% | คะแนนคาดการณ์ตามน้ำหนักข้อสอบตอนนี้: ${algo.projectedScore}% | ความจำคงเหลือเฉลี่ย: ${algo.avgRetention}%`,
    'ข้อมูลเรดาร์ความถนัด 6 บทหลัก:',
    chapterLines,
    '',
    'จงวิเคราะห์และตอบกลับเป็น JSON เท่านั้น (ห้ามใส่ markdown fence) ตามโครงสร้างนี้:',
    '{',
    '  "executiveSummary": "สรุปภาพรวมความพร้อมสอบ 2 ประโยค ภาษาไทยกระชับ อ้างอิงตัวเลขจริงและให้กำลังใจ",',
    '  "priorityDiagnosis": "อธิบายเหตุผลเชิงอัลกอริทึมว่าทำไมบท ROI อันดับ 1 ถึงคุ้มค่าที่สุดที่ต้องติวก่อน (อ้างอิงน้ำหนักข้อสอบและกราฟความจำ Ebbinghaus)",',
    '  "studyPlan": [',
    '    { "step": "เร่งด่วน #1", "chapter": "ชื่อบท", "duration": "45 นาที", "action": "วิธีฝึกแบบเจาะจง 1 ประโยค" },',
    '    { "step": "เสริมฐาน #2", "chapter": "ชื่อบท", "duration": "30 นาที", "action": "วิธีฝึกแบบเจาะจง 1 ประโยค" },',
    '    { "step": "ล็อกคะแนน #3", "chapter": "ชื่อบท", "duration": "15 นาที", "action": "วิธีฝึกแบบเจาะจง 1 ประโยค" }',
    '  ]',
    '}'
  ].join('\n');
}

function safeParseAiJson(rawText) {
  const cleaned = String(rawText || '')
    .replace(/^```json\s*/i, '')
    .replace(/^```\s*/i, '')
    .replace(/```\s*$/i, '')
    .trim();
  const start = cleaned.indexOf('{');
  const end = cleaned.lastIndexOf('}');
  if (start === -1 || end === -1) return null;
  try {
    return JSON.parse(cleaned.slice(start, end + 1));
  } catch {
    return null;
  }
}

function parseDataUrlImage(dataUrl) {
  const m = String(dataUrl || '').match(/^data:(image\/[a-zA-Z0-9.+-]+);base64,([A-Za-z0-9+/=\s]+)$/);
  if (!m) return null;
  const data = m[2].replace(/\s+/g, '');
  if (!data || data.length > 4_000_000) return null;
  return { mimeType: m[1], data };
}

async function callGemini(token, model, prompt, imageDataUrl = '', opts = {}) {
  let primary = String(model || process.env.SERINE_AI_MODEL || process.env.GEMINI_MODEL || 'gemini-3.5-flash-lite').trim();
  if (!primary || /^gemini-(1\.5|2\.0|2\.5)-/i.test(primary)) primary = 'gemini-3.5-flash-lite';
  const candidates = [...new Set([primary, 'gemini-3.5-flash-lite', 'gemini-3.1-flash-lite', 'gemini-3-flash-preview'])];
  const parts = [{ text: prompt }];
  const img = parseDataUrlImage(imageDataUrl);
  if (img) parts.push({ inlineData: { mimeType: img.mimeType, data: img.data } });

  const sysInstruction = opts.systemInstruction || 'คุณคือ Serine AI พี่เลี้ยงติวชีววิทยาและที่ปรึกษาแนะแนวค้นหาตัวตนของ AreWarin Tutor ตอบภาษาไทยอย่างเป็นธรรมชาติ ชัดเจน อบอุ่น ลึกซึ้ง และแม่นยำตามหลักวิชาการ ตอบกลับเป็น JSON ที่ถูกต้องตามโครงสร้างที่กำหนดเท่านั้น';

  let lastErr = null;
  for (const m of candidates) {
    const url = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(m)}:generateContent?key=${encodeURIComponent(token)}`;
    try {
      const resp = await fetch(url, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          systemInstruction: { parts: [{ text: sysInstruction }] },
          contents: [{ role: 'user', parts }],
          generationConfig: {
            temperature: typeof opts.temperature === 'number' ? opts.temperature : 0.55,
            maxOutputTokens: opts.maxOutputTokens || 2048,
            responseMimeType: 'application/json'
          }
        })
      });
      if (!resp.ok) {
        const errTxt = await resp.text().catch(() => '');
        lastErr = new Error(`Gemini API ${resp.status} (${m}): ${errTxt.slice(0, 160)}`);
        if (resp.status === 401 || resp.status === 403) throw lastErr;
        continue;
      }
      const json = await resp.json();
      const text = (json?.candidates?.[0]?.content?.parts || []).map((p) => p.text || '').join('').trim();
      const parsed = safeParseAiJson(text);
      if (parsed) {
        parsed._usedModel = m;
        return parsed;
      }
      if (text) {
        return { reply: text, _usedModel: m };
      }
      lastErr = new Error(`Gemini (${m}) returned empty candidate`);
    } catch (e) {
      lastErr = e;
      if (/401|403/.test(String(e.message || ''))) throw e;
    }
  }
  throw lastErr || new Error('Gemini API returned empty response');
}

async function callOpenAiCompatible(token, model, prompt, baseUrl) {
  const endpoint = (baseUrl || process.env.OPENAI_BASE_URL || 'https://api.openai.com/v1').replace(/\/$/, '') + '/chat/completions';
  const resp = await fetch(endpoint, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`
    },
    body: JSON.stringify({
      model: model || process.env.OPENAI_MODEL || 'gpt-4o-mini',
      temperature: 0.4,
      response_format: { type: 'json_object' },
      messages: [
        { role: 'system', content: 'You are Serine AI, a Thai academic analytics tutor. Always respond with valid JSON only.' },
        { role: 'user', content: prompt }
      ]
    })
  });
  if (!resp.ok) {
    const errTxt = await resp.text().catch(() => '');
    throw new Error(`OpenAI API ${resp.status}: ${errTxt.slice(0, 140)}`);
  }
  const json = await resp.json();
  const text = json?.choices?.[0]?.message?.content || '';
  return safeParseAiJson(text);
}

function buildExplainPrompt(q, pickedIdx) {
  const choices = Array.isArray(q?.choices) ? q.choices : [];
  const correctIdx = Number(q?.ans ?? q?.answer ?? 0);
  const correctTxt = choices[correctIdx] || '';
  const pickedTxt = pickedIdx !== undefined && pickedIdx !== null ? (choices[Number(pickedIdx)] || '') : '';
  const isRight = Number(pickedIdx) === correctIdx;
  return [
    'คุณคือ Serine AI ติวเตอร์ส่วนตัวของสถาบัน AreWarin Tutor',
    `หมวดวิชา: ${q?.chapter || 'ชีววิทยา'} | ประเภทข้อสอบ: ${q?.type || 'mcq'}`,
    `โจทย์: ${[q?.stemTop || q?.q || '', q?.imageCaption ? `[ภาพประกอบ: ${q.imageCaption}]` : '', q?.stemBottom || ''].filter(Boolean).join(' ')}`,
    `ตัวเลือก: ${choices.map((c, i) => `${i + 1}) ${c}`).join(' | ')}`,
    `เฉลยที่ถูกต้อง: ${correctTxt}`,
    pickedTxt ? `คำตอบที่นักเรียนเลือก: ${pickedTxt} (${isRight ? 'ตอบถูก' : 'ตอบผิด'})` : 'นักเรียนกำลังดูคำอธิบาย',
    q?.exp || q?.explanation ? `ข้อมูลเฉลยอ้างอิงจากครู: ${q.exp || q.explanation}` : '',
    '',
    'จงอธิบายให้นักเรียนเข้าใจง่ายเป็น JSON เท่านั้น:',
    '{',
    '  "whyCorrect": "อธิบายเหตุผลที่คำตอบนี้ถูกต้องแบบเห็นภาพ 2 ประโยค",',
    '  "trapAnalysis": "อธิบายจุดหลอกหรือเหตุผลที่ตัวเลือกอื่นผิด (และปลอบ/แนะนำจุดพลาดหากนักเรียนตอบผิด)",',
    '  "shortcut": "ทริกจำเร็ว 1 บรรทัดสำหรับใช้ในห้องสอบจริง"',
    '}'
  ].join('\n');
}

function buildLocalExplain(q, pickedIdx) {
  const choices = Array.isArray(q?.choices) ? q.choices : ['ถูก (True)', 'ผิด (False)'];
  const correctIdx = Number(q?.ans ?? q?.answer ?? 0);
  const correctTxt = choices[correctIdx] || '';
  const hasPick = pickedIdx !== undefined && pickedIdx !== null && pickedIdx !== '';
  const pickedTxt = hasPick ? choices[Number(pickedIdx)] : '';
  const isRight = hasPick && Number(pickedIdx) === correctIdx;
  const baseExp = q?.exp || q?.explanation || `คำตอบที่ถูกต้องคือ "${correctTxt}" ตามหลักการของบท${q?.chapter || 'นี้'}`;
  return {
    whyCorrect: `คำตอบที่ถูกต้องคือ "${correctTxt}" — ${baseExp}`,
    trapAnalysis: !hasPick
      ? `จุดที่ข้อสอบมักหลอกในบท${q?.chapter || 'นี้'}: ระวังคำศัพท์คล้ายกันและตรวจสอบเงื่อนไขในโจทย์/ภาพประกอบให้ครบก่อนตัดช้อยส์`
      : isRight
        ? `เยี่ยมมาก! คุณเลือก "${pickedTxt}" ได้ถูกต้องแม่นยำ แสดงว่าจับคีย์เวิร์ดหลักของบท${q?.chapter || 'นี้'}ได้ชัดเจนแล้ว`
        : `คุณเลือก "${pickedTxt}" ซึ่งเป็นตัวเลือกหลอกที่พบบ่อย ให้เปรียบเทียบเงื่อนไขสำคัญกับ "${correctTxt}" แล้วจำจุดต่างหลักไว้เพื่อไม่พลาดในรอบถัดไป`,
    shortcut: q?.shortcut || `คีย์เวิร์ดจำเร็ว (${q?.chapter || 'Exam Tip'}): จับคู่คำสำคัญของโจทย์กับ "${correctTxt}" ทันทีที่เห็นในข้อสอบ`
  };
}

function formatProfileSignals(signals) {
  if (!signals || typeof signals !== 'object') return '';
  const parts = [];
  if (signals.energy) parts.push(`พลังงานชีวิตที่ชอบ: ${signals.energy}`);
  if (signals.scienceVibe) parts.push(`ความสัมพันธ์กับชีวะ/วิทย์: ${signals.scienceVibe}`);
  if (signals.lifestyle) parts.push(`ไลฟ์สไตล์ชีวิตที่ต้องการ: ${signals.lifestyle}`);
  if (Array.isArray(signals.dealbreakers) && signals.dealbreakers.length) {
    parts.push(`ขอบเขตที่ไม่โอเคเด็ดขาด (ห้ามแนะนำสายที่ฝืนสิ่งนี้โดยไม่เตือน): ${signals.dealbreakers.join(', ')}`);
  }
  if (signals.clarity) parts.push(`ระดับความชัดเจนตอนนี้: ${signals.clarity}`);
  return parts.length ? `โปรไฟล์สัญญาณตัวตนที่น้องเลือกไว้:\n- ${parts.join('\n- ')}` : '';
}

function buildFacultyInterviewPrompt(studentName, conversation, skills, profileSignals) {
  const skillLines = (skills || []).filter((s) => Number(s.score || 0) > 0).map((s) => `${s.label} ${s.score}%`).join(', ');
  const signalText = formatProfileSignals(profileSignals);
  const convoLines = (Array.isArray(conversation) ? conversation : [])
    .slice(-14)
    .map((m) => `${m.role === 'user' ? 'นักเรียน' : 'Serine AI'}: ${m.text}${m.question ? ` (คำถาม: ${m.question})` : ''}`)
    .join('\n');
  const userTurns = (Array.isArray(conversation) ? conversation : []).filter((m) => m.role === 'user').length;
  return [
    'คุณคือ Serine AI ที่ปรึกษาแนะแนวค้นหาตัวตนและเส้นทางอนาคตระดับมืออาชีพ (Career & Self-Discovery Psychologist) ของ AreWarin Tutor',
    'หลักการสำคัญมาก:',
    '1. ห้ามยัดเยียดเฉพาะคณะสายแพทย์ เปิดกว้างทุกสายในไทย (จิตวิทยา, วิศวะชีวการแพทย์, ออกแบบ/UX/นิเทศวิทย์, Data/AI/Bioinformatics, เทคโนโลยีชีวภาพ, นิติวิทยาศาสตร์, สิ่งแวดล้อม, ธุรกิจ/HealthTech, สัตวแพทย์, เภสัช, แพทย์, ทันตะ, โภชนาการ, กายภาพ, สถาปัตย์ ฯลฯ)',
    '2. สะท้อนสิ่งที่ซ่อนอยู่ในคำตอบของน้องอย่างเฉียบคมและอบอุ่น (1-2 ประโยค) อ้างอิงสิ่งที่น้องเล่าและสัญญาณตัวตนจริง ห้ามพูดกว้างๆ แบบหุ่นยนต์',
    '3. ตั้งคำถามปลายเปิดเพียง 1 คำถามแบบ "จำลองสถานการณ์จริง / ชั่งน้ำหนัก 2 ภาพ" (Scenario Dilemma) ที่เจาะลึกจากคำตอบล่าสุด เพื่อให้เด็กเห็นใจตัวเองชัดขึ้นทันที',
    '4. สร้างไอเดียช่วยตอบสั้นๆ 3-4 ชิป (quickIdeas) ที่ตรงกับคำถามนี้จริงๆ',
    '5. ประเมินคะแนนมิติตัวตน 5 แกน (0-100) จากหลักฐานที่มีตอนนี้',
    `นักเรียน: ${studentName || 'น้อง'} | รอบที่คุยแล้ว: ${userTurns} รอบ`,
    signalText,
    skillLines ? `ข้อมูลคะแนนชีวะที่มี: ${skillLines}` : '',
    'บทสนทนาที่ผ่านมา:',
    convoLines || '(เพิ่งเริ่มคุย)',
    '',
    'ตอบกลับเป็น JSON เท่านั้น (ห้ามใส่ markdown fence):',
    '{',
    '  "reaction": "สะท้อนอินไซต์ที่จับได้จากสิ่งที่น้องเล่าอย่างอบอุ่นและเฉียบคม 1-2 ประโยค",',
    '  "nextQuestion": "คำถามสถานการณ์จำลองหรือคำถามเจาะลึก 1 ข้อที่ช่วยให้น้องรู้จักตัวเองชัดขึ้นทันที",',
    '  "quickIdeas": ["คำตอบตัวอย่างสั้นๆ 1", "คำตอบตัวอย่างสั้นๆ 2", "คำตอบตัวอย่างสั้นๆ 3", "คำตอบตัวอย่างสั้นๆ 4"],',
    '  "detectedTraits": ["จุดเด่น/ตัวตนที่จับได้ 1", "จุดเด่น/ตัวตนที่จับได้ 2", "จุดเด่น/ตัวตนที่จับได้ 3"],',
    '  "traitScores": { "analytical": 74, "creative": 68, "empathy": 72, "leadership": 58, "handsOn": 64 },',
    '  "emergingDirections": [',
    '    { "icon": "อิโมจิ 1 ตัว", "name": "ชื่อคณะ/สาขาที่เริ่มฉายแวว 1", "short": "ชื่อย่อ", "matchPct": 88 },',
    '    { "icon": "อิโมจิ 1 ตัว", "name": "ชื่อคณะ/สาขาที่เริ่มฉายแวว 2", "short": "ชื่อย่อ", "matchPct": 82 },',
    '    { "icon": "อิโมจิ 1 ตัว", "name": "ชื่อคณะ/สาขาที่เริ่มฉายแวว 3", "short": "ชื่อย่อ", "matchPct": 76 }',
    '  ]',
    '}'
  ].filter(Boolean).join('\n');
}

function buildFacultyPrompt(studentName, conversationOrAnswers, skills, note, localMatch, profileSignals) {
  const skillLines = (skills || []).filter((s) => Number(s.score || 0) > 0).map((s) => `${s.label} ${s.score}%`).join(', ');
  const signalText = formatProfileSignals(profileSignals);
  const isConvo = Array.isArray(conversationOrAnswers) && conversationOrAnswers.some((m) => m && m.role);
  const convoText = isConvo
    ? conversationOrAnswers.map((m) => `${m.role === 'user' ? 'นักเรียน' : 'Serine AI'}: ${m.text}${m.question ? ` / ${m.question}` : ''}`).join('\n')
    : JSON.stringify(conversationOrAnswers || {});
  return [
    'คุณคือ Serine AI นักจิตวิทยาแนะแนวและที่ปรึกษา TCAS ระดับมืออาชีพของ AreWarin Tutor',
    'หน้าที่: สังเคราะห์รายงาน "ค้นหาตัวตน & เส้นทางอนาคต" เชิงลึกจากโปรไฟล์และบทสนทนาจริงของนักเรียน ให้แม่นยำ ตรงไปตรงมา อบอุ่น และใช้งานได้จริงกับระบบมหาวิทยาลัยไทย (TCAS69-71)',
    'กฎเหล็ก: เคารพข้อจำกัด/สิ่งที่น้องไม่เอาเด็ดขาด (Dealbreakers) อย่างเคร่งครัด และระบุ "สายที่อาจฝืนตัวตน" อย่างจริงใจใน mismatchAlerts ด้วย',
    `นักเรียน: ${studentName || 'นักเรียน AreWarin'}`,
    signalText,
    skillLines ? `คะแนนชีวะที่มี: ${skillLines}` : '',
    'บทสนทนาค้นหาตัวตนทั้งหมด:',
    convoText,
    note ? `สิ่งที่น้องเขียนเพิ่มเติม: ${note}` : '',
    '',
    'ตอบกลับเป็น JSON เท่านั้น (ห้ามใส่ markdown fence):',
    '{',
    '  "personaTitle": "ฉายาตัวตนเฉพาะบุคคล 1 วลีที่คมและตรงตัวน้องจริงๆ",',
    '  "personaTagline": "คำนิยามสั้นๆ 1 ประโยคที่อ่านแล้วรู้สึกใช่เลย",',
    '  "traitScores": { "analytical": 82, "creative": 76, "empathy": 78, "leadership": 64, "handsOn": 70 },',
    '  "energizers": ["สิ่งที่ทำแล้วมีพลัง 1", "สิ่งที่ทำแล้วมีพลัง 2", "สิ่งที่ทำแล้วมีพลัง 3"],',
    '  "drainers": ["สิ่งที่ทำแล้วหมดไฟ 1", "สิ่งที่ทำแล้วหมดไฟ 2"],',
    '  "hiddenStrengths": ["จุดแข็งที่ซ่อนอยู่ 1", "จุดแข็งที่ซ่อนอยู่ 2", "จุดแข็งที่ซ่อนอยู่ 3"],',
    '  "counseling": "บทวิเคราะห์ตัวตนเชิงลึก 3 ประโยคที่อ้างอิงสิ่งที่น้องเล่าจริงและให้กำลังใจอย่างมีเหตุผล",',
    '  "top3": [',
    '    {',
    '      "id": "slug-ภาษาอังกฤษสั้นๆ",',
    '      "icon": "อิโมจิ 1 ตัว",',
    '      "name": "ชื่อคณะ/สาขาเต็มในไทย",',
    '      "short": "ชื่อย่อสั้นๆ",',
    '      "track": "รูปแบบ TCAS เช่น รอบ 1 Portfolio / รอบ 3 Admission",',
    '      "examSubjects": ["วิชาสอบหลัก 1 เช่น TGAT", "วิชาสอบหลัก 2 เช่น A-Level ชีวะ", "วิชาสอบหลัก 3"],',
    '      "universities": ["จุฬาฯ", "มหิดล", "ธรรมศาสตร์"],',
    '      "matchPct": 93,',
    '      "bioTarget": 75,',
    '      "dayInLife": "ภาพชีวิตการทำงานจริง 1 วันในสายนี้ 1-2 ประโยคแบบไม่ขายฝัน",',
    '      "aiReason": "เหตุผลเจาะจง 2 ประโยคที่เชื่อมโยงกับตัวตนและคำตอบจริงของน้อง",',
    '      "honestChallenge": "ข้อควรรู้ตามความจริงก่อนตัดสินใจ 1 ประโยค",',
    '      "careers": ["อาชีพ 1", "อาชีพ 2", "อาชีพ 3"]',
    '    }',
    '  ],',
    '  "mismatchAlerts": [',
    '    { "track": "ชื่อสาย/คณะยอดฮิตที่อาจฝืนตัวตน", "why": "เหตุผลตรงไปตรงมา 1 ประโยคที่ขัดกับจุดแข็งหรือขอบเขตที่น้องเลือก" }',
    '  ],',
    '  "roadmap": [',
    '    "สัปดาห์ที่ 1 (พิสูจน์ใจตัวเอง): กิจกรรมทดลองทำจริง 1 อย่าง",',
    '    "สัปดาห์ที่ 2-3 (ลองสร้างชิ้นงาน): มินิโปรเจกต์/พอร์ตที่ลงมือทำได้ทันที",',
    '    "เดือนที่ 1+ (วางแผน TCAS): เช็กเกณฑ์วิชาสอบและตั้งเป้าคะแนนแบบไม่กดดัน"',
    '  ]',
    '}'
  ].filter(Boolean).join('\n');
}

function buildDailyBioPrompt(topic, dateKey) {
  const topicName = topic === 'medical' ? 'การแพทย์และร่างกายมนุษย์' : topic === 'genetics' ? 'พันธุศาสตร์ DNA และเทคโนโลยีชีวภาพ' : topic === 'nature' ? 'นิเวศวิทยาและสิ่งมีชีวิตมหัศจรรย์' : 'เกร็ดชีววิทยาออกสอบ A-Level';
  return [
    'คุณคือ Serine AI นักสื่อสารวิทยาศาสตร์และติวเตอร์ชีววิทยาของสถาบัน AreWarin Tutor',
    `วันที่: ${dateKey || new Date().toISOString().slice(0, 10)} | หมวดหมู่ที่ต้องการ: ${topicName}`,
    'จงสร้าง "ชีววิทยารายวัน (Daily Biology Digest)" 1 เรื่องที่อ่านสนุกใน 1 นาที เชื่อมโยงจุดออกสอบ A-Level จริง พร้อมควิซ 1 ข้อ ตอบกลับเป็น JSON เท่านั้น:',
    '{',
    '  "title": "พาดหัวชวนอ่าน 1 บรรทัด",',
    '  "chapter": "ชื่อบทชีววิทยา เช่น พันธุศาสตร์ / ภูมิคุ้มกัน / เซลล์ / ระบบประสาท / สังเคราะห์แสง / นิเวศวิทยา",',
    '  "readTime": "1 นาที",',
    '  "story": "เนื้อหาเล่าเรื่องสนุก เห็นภาพ เข้าใจง่าย ความยาว 3-4 ประโยค",',
    '  "examHook": "จุดที่ออกสอบ A-Level บ่อยและจุดหลอก 1-2 ประโยค",',
    '  "bioWord": { "term": "คำศัพท์ชีวะภาษาอังกฤษ", "pronounce": "คำอ่านไทย", "meaning": "ความหมายจำง่าย 1 ประโยค" },',
    '  "quiz": { "q": "คำถามเช็กความเข้าใจ 1 ข้อ", "choices": ["ตัวเลือก 1", "ตัวเลือก 2", "ตัวเลือก 3", "ตัวเลือก 4"], "ans": 0, "exp": "เฉลยสั้นๆ 1 ประโยค" }',
    '}'
  ].join('\n');
}

function buildChatPrompt(mode, message, history, studentContext, hasImage) {
  const modeDesc = mode === 'socratic'
    ? 'โหมดใบ้ทีละขั้น (Socratic): ห้ามเฉลยคำตอบสุดท้ายทันที ให้ถามนำและให้คำใบ้ทีละ 1 ขั้นเพื่อให้นักเรียนคิดเอง'
    : mode === 'drill'
      ? 'โหมดติวสอบเร็ว (Quiz Me): สร้างโจทย์ชีววิทยาสั้นๆ หรือสรุปจุดออกสอบ A-Level พร้อมเฉลยกระชับและทริกจำเร็ว'
      : mode === 'planner'
        ? 'โหมดวางแผนอ่านหนังสือ: จัดตารางอ่านหนังสือแบบทำได้จริง แบ่งเวลาเป็นนาที อ้างอิงจุดอ่อนและวันสอบของนักเรียน'
        : 'โหมดติวเตอร์ส่วนตัว: อธิบายละเอียด อบอุ่น เข้าใจง่าย ถูกต้องตามหลักชีววิทยา ใช้สัญลักษณ์หัวข้ออ่านสบายตา';
  const ctx = studentContext || {};
  const recent = (Array.isArray(history) ? history : []).slice(-10).map((m) => `${m.role === 'user' ? 'นักเรียน' : 'Serine AI'}: ${m.text}`).join('\n');
  const billingLine = ctx.onlyHourly
    ? `ระบบเรียน: รายชั่วโมง (เรียนสะสม ${ctx.studiedHours ?? 0} ชม.${ctx.hourlyUnpaid > 0 ? `, ทบรอชำระ ${ctx.hourlyUnpaid} ชม.` : ', ชำระครบ'})`
    : `ระบบเรียน: แพ็กเกจรายคอร์ส (คงเหลือ ${ctx.remainHours ?? 0} ชม.)`;
  return [
    'คุณคือ Serine AI ติวเตอร์ชีววิทยาและโค้ชการเรียนส่วนตัวของสถาบัน AreWarin Tutor (กวดวิชาชีววิทยา อาวริน)',
    'กฎสำคัญ: ตอบตรงคำถามของนักเรียนอย่างละเอียด เข้าใจง่าย ถูกต้องตามหลักชีววิทยา ม.ปลาย / A-Level / สอวน. และห้ามตอบเป็นสคริปต์กว้างๆ ที่ไม่เกี่ยวกับคำถามล่าสุด',
    `โหมดการทำงานตอนนี้: ${modeDesc}`,
    `บริบทนักเรียน: ชื่อ ${ctx.studentName || 'นักเรียน'} | ${billingLine} | คณะเป้าหมาย: ${ctx.facultyGoal || 'ยังไม่ได้ตั้งเป้า'} | บทที่ควรเสริม: ${ctx.weakestChapter || 'ภูมิคุ้มกัน'}`,
    hasImage ? 'หมายเหตุ: นักเรียนแนบภาพโจทย์มาด้วย จงอ่านโจทย์ในภาพและอธิบายทีละขั้นอย่างชัดเจน' : '',
    recent ? `บทสนทนาก่อนหน้า:\n${recent}` : '',
    `คำถามล่าสุดจากนักเรียน: ${message || ''}`,
    '',
    'ตอบกลับเป็น JSON เท่านั้น:',
    '{',
    '  "reply": "คำตอบภาษาไทยที่ชัดเจน อบอุ่น แม่นยำ อ่านง่าย (เว้นบรรทัดด้วย \\n และใช้ • แบ่งข้อได้)",',
    '  "followUps": ["คำถามต่อยอดสั้นๆ ที่เกี่ยวข้อง 1", "คำถามต่อยอดสั้นๆ ที่เกี่ยวข้อง 2", "คำถามต่อยอดสั้นๆ 3"]',
    '}'
  ].filter(Boolean).join('\n');
}

async function handleSerineRequest(body) {
  const clientCfg = body?.clientConfig || {};
  const clientToken = String(clientCfg.token || '').trim();
  const provider = String(clientCfg.provider || (process.env.GEMINI_API_KEY ? 'gemini' : process.env.OPENAI_API_KEY ? 'openai' : 'gemini')).toLowerCase();
  const geminiKey = provider === 'gemini' ? (clientToken || process.env.GEMINI_API_KEY || '') : '';
  const openaiKey = provider === 'openai' ? (clientToken || process.env.OPENAI_API_KEY || '') : '';
  const fallbackEnvGemini = !clientToken && !geminiKey && !openaiKey ? (process.env.GEMINI_API_KEY || '') : '';
  const fallbackEnvOpenAi = !clientToken && !geminiKey && !openaiKey && !fallbackEnvGemini ? (process.env.OPENAI_API_KEY || '') : '';
  const activeGemini = geminiKey || fallbackEnvGemini;
  const activeOpenAi = openaiKey || fallbackEnvOpenAi;

  // Task 5: Conversational Serine AI Studio Chat (4 Modes: normal / socratic / drill / planner)
  if (body?.task === 'chat') {
    const mode = body.mode || 'normal';
    const message = String(body.message || '').trim();
    const ctx = body.studentContext || {};
    const localReply = tools.buildLocalSerineChatReply
      ? tools.buildLocalSerineChatReply(message, mode, ctx, !!body.hasImage, Number(body.hintStep || 1))
      : { reply: 'สวัสดีครับ! ผมคือ Serine AI พร้อมช่วยติวให้คุณเสมอครับ ✦', followUps: ['วิเคราะห์จุดอ่อน & แผน 7 วัน', 'สุ่มโจทย์ 1 ข้อ'] };
    if (!activeGemini && !activeOpenAi) {
      return { ok: true, mode: 'serine-studio-local', tokenConfigured: false, ...localReply };
    }
    const prompt = buildChatPrompt(mode, message, body.history, ctx, !!body.hasImage || !!body.imageDataUrl);
    try {
      const defaultGem = process.env.SERINE_AI_MODEL || process.env.GEMINI_MODEL || 'gemini-3.5-flash-lite';
      const defaultOai = process.env.OPENAI_MODEL || 'gpt-4o-mini';
      const parsed = activeGemini
        ? await callGemini(activeGemini, clientCfg.model || defaultGem, prompt, body.imageDataUrl || '')
        : await callOpenAiCompatible(activeOpenAi, clientCfg.model || defaultOai, prompt, clientCfg.baseUrl);
      if (parsed && parsed.reply) {
        return {
          ok: true,
          source: 'ai',
          provider: activeGemini ? 'gemini' : 'openai',
          model: parsed._usedModel || clientCfg.model || (activeGemini ? defaultGem : defaultOai),
          mode: activeGemini ? 'live-gemini' : 'live-openai',
          tokenConfigured: true,
          reply: parsed.reply,
          followUps: Array.isArray(parsed.followUps) && parsed.followUps.length ? parsed.followUps.slice(0, 3) : localReply.followUps
        };
      }
    } catch (err) {
      return { ok: true, source: 'local', mode: 'serine-studio-local', tokenConfigured: true, warning: err.message, ...localReply };
    }
    return { ok: true, source: 'local', mode: 'serine-studio-local', tokenConfigured: !!activeGemini || !!activeOpenAi, ...localReply };
  }

  // Task 3A: Open Conversational Self-Discovery Interview Turn
  if (body?.task === 'faculty-interview') {
    const conversation = Array.isArray(body.conversation) ? body.conversation : [];
    const localTurn = tools.buildLocalFacultyInterviewTurn
      ? tools.buildLocalFacultyInterviewTurn(conversation, body.skills || tools.DEFAULT_SKILLS)
      : { reaction: 'ขอบคุณที่เล่าให้ฟังนะครับ', nextQuestion: 'เวลาว่างหรือตอนที่ได้ทำอะไรแล้วน้องรู้สึกเพลินจนลืมเวลา คือเรื่องอะไรครับ?', quickIdeas: ['ได้วาดรูป/สร้างสรรค์', 'ได้แก้โจทย์/วิเคราะห์', 'ได้คุยช่วยเหลือคน', 'ยังหาไม่เจอเลย'], detectedTraits: ['เปิดใจค้นหาตัวเอง'], emergingDirections: [] };
    if (!activeGemini && !activeOpenAi) {
      return { ok: true, mode: 'serine-faculty-local', tokenConfigured: false, ...localTurn };
    }
    const prompt = buildFacultyInterviewPrompt(body.studentName, conversation, body.skills, body.profileSignals);
    try {
      const parsed = activeGemini
        ? await callGemini(activeGemini, clientCfg.model || process.env.SERINE_AI_MODEL || process.env.GEMINI_MODEL || 'gemini-3.5-flash-lite', prompt, '', { temperature: 0.65 })
        : await callOpenAiCompatible(activeOpenAi, clientCfg.model || process.env.OPENAI_MODEL || 'gpt-4o-mini', prompt, clientCfg.baseUrl);
      if (parsed && parsed.nextQuestion) {
        return {
          ok: true,
          source: 'ai',
          provider: activeGemini ? 'gemini' : 'openai',
          model: parsed._usedModel || clientCfg.model || 'gemini-3.5-flash-lite',
          mode: activeGemini ? 'live-gemini' : 'live-openai',
          tokenConfigured: true,
          reaction: parsed.reaction || localTurn.reaction,
          nextQuestion: parsed.nextQuestion,
          quickIdeas: Array.isArray(parsed.quickIdeas) && parsed.quickIdeas.length ? parsed.quickIdeas.slice(0, 4) : localTurn.quickIdeas,
          detectedTraits: Array.isArray(parsed.detectedTraits) && parsed.detectedTraits.length ? parsed.detectedTraits.slice(0, 4) : localTurn.detectedTraits,
          traitScores: parsed.traitScores && typeof parsed.traitScores === 'object' ? parsed.traitScores : localTurn.traitScores,
          emergingDirections: Array.isArray(parsed.emergingDirections) && parsed.emergingDirections.length ? parsed.emergingDirections.slice(0, 3) : localTurn.emergingDirections,
          depthPct: Math.min(100, 26 + conversation.filter((m) => m.role === 'user').length * 20)
        };
      }
    } catch {
      // Graceful fallback
    }
    return { ok: true, mode: 'serine-faculty-local', tokenConfigured: !!activeGemini || !!activeOpenAi, ...localTurn };
  }

  // Task 3B: Unlocked AI Faculty & Self-Discovery Synthesis
  if (body?.task === 'faculty-match') {
    const conversation = Array.isArray(body.conversation) ? body.conversation : null;
    const localMatch = conversation && tools.analyzeOpenFacultyConversation
      ? tools.analyzeOpenFacultyConversation(conversation, body.skills || tools.DEFAULT_SKILLS, body.note || '')
      : tools.computeFacultyMatch
        ? tools.computeFacultyMatch(body.answers || {}, body.skills || tools.DEFAULT_SKILLS, body.note || '')
        : { top3: [], personaTitle: '', counseling: '', roadmap: [] };
    if (!activeGemini && !activeOpenAi) {
      return { ok: true, mode: 'serine-faculty-algo', tokenConfigured: false, ...localMatch };
    }
    const prompt = buildFacultyPrompt(body.studentName, conversation || body.answers, body.skills, body.note, localMatch, body.profileSignals);
    try {
      const parsed = activeGemini
        ? await callGemini(activeGemini, clientCfg.model || process.env.SERINE_AI_MODEL || process.env.GEMINI_MODEL || 'gemini-3.5-flash-lite', prompt, '', { temperature: 0.6, maxOutputTokens: 2600 })
        : await callOpenAiCompatible(activeOpenAi, clientCfg.model || process.env.OPENAI_MODEL || 'gpt-4o-mini', prompt, clientCfg.baseUrl);
      if (parsed && parsed.counseling) {
        const aiTop3 = Array.isArray(parsed.top3) && parsed.top3.length
          ? parsed.top3.slice(0, 3).map((f, i) => ({
              id: String(f.id || `fac-${i + 1}`),
              icon: String(f.icon || '✦'),
              name: String(f.name || 'สาขาที่แนะนำ'),
              short: String(f.short || String(f.name || '').slice(0, 14)),
              track: String(f.track || 'TCAS รอบพอร์ต / แอดมิชชัน'),
              examSubjects: Array.isArray(f.examSubjects) ? f.examSubjects.slice(0, 4) : [],
              universities: Array.isArray(f.universities) ? f.universities.slice(0, 4) : [],
              matchPct: Math.max(60, Math.min(99, Math.round(Number(f.matchPct || (92 - i * 5))))),
              bioTarget: Math.max(40, Math.min(95, Math.round(Number(f.bioTarget || 70)))),
              dayInLife: String(f.dayInLife || ''),
              aiReason: String(f.aiReason || ''),
              honestChallenge: String(f.honestChallenge || ''),
              careers: Array.isArray(f.careers) ? f.careers.slice(0, 4) : []
            }))
          : (localMatch.top3 || []).map((m, i) => ({
              ...m,
              aiReason: Array.isArray(parsed.topReasons) && parsed.topReasons[i] ? parsed.topReasons[i] : m.aiReason
            }));
        return {
          ok: true,
          source: 'ai',
          provider: activeGemini ? 'gemini' : 'openai',
          model: parsed._usedModel || clientCfg.model || 'gemini-3.5-flash-lite',
          mode: activeGemini ? 'live-gemini' : 'live-openai',
          tokenConfigured: true,
          ...localMatch,
          personaTitle: parsed.personaTitle || localMatch.personaTitle,
          personaTagline: parsed.personaTagline || '',
          traitScores: parsed.traitScores && typeof parsed.traitScores === 'object' ? parsed.traitScores : localMatch.traitScores,
          energizers: Array.isArray(parsed.energizers) ? parsed.energizers.slice(0, 4) : [],
          drainers: Array.isArray(parsed.drainers) ? parsed.drainers.slice(0, 3) : [],
          hiddenStrengths: Array.isArray(parsed.hiddenStrengths) && parsed.hiddenStrengths.length ? parsed.hiddenStrengths.slice(0, 4) : (localMatch.hiddenStrengths || []),
          counseling: parsed.counseling,
          top3: aiTop3,
          mismatchAlerts: Array.isArray(parsed.mismatchAlerts) ? parsed.mismatchAlerts.slice(0, 2) : [],
          roadmap: Array.isArray(parsed.roadmap) && parsed.roadmap.length ? parsed.roadmap : localMatch.roadmap
        };
      }
    } catch {
      // Graceful fallback
    }
    return { ok: true, mode: 'serine-faculty-algo', tokenConfigured: !!activeGemini || !!activeOpenAi, ...localMatch };
  }

  // Task 4: Daily Biology AI Digest ("ชีววิทยารายวันโดย AI")
  if (body?.task === 'daily-biology') {
    const topic = body.topic || 'ALL';
    const dateKey = body.dateKey || new Date().toISOString().slice(0, 10);
    const localItem = tools.pickLocalDailyBio
      ? tools.pickLocalDailyBio(topic, body.excludeId || '', dateKey)
      : null;
    if (!activeGemini && !activeOpenAi) {
      return { ok: true, mode: 'serine-daily-curated', tokenConfigured: false, item: localItem };
    }
    const prompt = buildDailyBioPrompt(topic, dateKey);
    try {
      const parsed = activeGemini
        ? await callGemini(activeGemini, clientCfg.model || process.env.SERINE_AI_MODEL || process.env.GEMINI_MODEL || 'gemini-3.5-flash-lite', prompt)
        : await callOpenAiCompatible(activeOpenAi, clientCfg.model || process.env.OPENAI_MODEL || 'gpt-4o-mini', prompt, clientCfg.baseUrl);
      if (parsed && parsed.title && parsed.story) {
        return {
          ok: true,
          source: 'ai',
          provider: activeGemini ? 'gemini' : 'openai',
          model: parsed._usedModel || clientCfg.model || 'gemini-3.5-flash-lite',
          mode: activeGemini ? 'live-gemini' : 'live-openai',
          tokenConfigured: true,
          item: {
            id: 'ai_bio_' + Date.now(),
            topic: topic === 'ALL' ? 'exam' : topic,
            dateKey,
            title: parsed.title,
            chapter: parsed.chapter || 'ชีววิทยา A-Level',
            readTime: parsed.readTime || '1 นาที',
            story: parsed.story,
            examHook: parsed.examHook || '',
            bioWord: parsed.bioWord || { term: 'Homeostasis', pronounce: 'โฮมีโอสเตซิส', meaning: 'การรักษาดุลยภาพภายในร่างกาย' },
            quiz: parsed.quiz || (localItem ? localItem.quiz : null)
          }
        };
      }
    } catch {
      // Graceful fallback
    }
    return { ok: true, mode: 'serine-daily-curated', tokenConfigured: !!activeGemini || !!activeOpenAi, item: localItem };
  }

  // Task 2: Explain Exam Question ("ทำไมตอบข้อนี้")
  if (body?.task === 'explain-question') {
    const q = body.question || {};
    const pickedIdx = body.pickedIdx;
    const localExp = buildLocalExplain(q, pickedIdx);
    if (!activeGemini && !activeOpenAi) {
      return { ok: true, mode: 'serine-local-tutor', tokenConfigured: false, ...localExp };
    }
    const prompt = buildExplainPrompt(q, pickedIdx);
    try {
      const parsed = activeGemini
        ? await callGemini(activeGemini, clientCfg.model || process.env.SERINE_AI_MODEL || process.env.GEMINI_MODEL || 'gemini-3.5-flash-lite', prompt)
        : await callOpenAiCompatible(activeOpenAi, clientCfg.model || process.env.OPENAI_MODEL || 'gpt-4o-mini', prompt, clientCfg.baseUrl);
      if (parsed && parsed.whyCorrect) {
        return {
          ok: true,
          source: 'ai',
          provider: activeGemini ? 'gemini' : 'openai',
          model: parsed._usedModel || clientCfg.model || 'gemini-3.5-flash-lite',
          mode: activeGemini ? 'live-gemini' : 'live-openai',
          tokenConfigured: true,
          whyCorrect: parsed.whyCorrect,
          trapAnalysis: parsed.trapAnalysis || localExp.trapAnalysis,
          shortcut: parsed.shortcut || localExp.shortcut
        };
      }
    } catch {
      // Fallback cleanly to local pedagogical explainer
    }
    return { ok: true, mode: 'serine-local-tutor', tokenConfigured: !!activeGemini || !!activeOpenAi, ...localExp };
  }

  const chapters = body?.analysis?.chapters || tools.DEFAULT_SKILLS;
  const targetScore = Number(body?.targetScore || 85);
  const algo = tools.analyzeSkillRadar(chapters, { target: targetScore });

  if (!activeGemini && !activeOpenAi) {
    return {
      ok: true,
      mode: 'algorithm-engine',
      tokenConfigured: false,
      model: algo.model,
      executiveSummary: algo.executiveSummary,
      priorityDiagnosis: algo.priorityDiagnosis,
      studyPlan: algo.studyPlan,
      note: 'กำลังทำงานด้วยอัลกอริทึม Ebbinghaus + Exam-Weight ROI (ใส่ AI Token เพื่ออัปเกรดเป็น Live LLM ได้ทุกเมื่อ)'
    };
  }

  const prompt = buildThaiPrompt(body?.studentName, algo);
  try {
    if (activeGemini) {
      const model = clientCfg.model || process.env.SERINE_AI_MODEL || process.env.GEMINI_MODEL || 'gemini-3.5-flash-lite';
      const parsed = await callGemini(activeGemini, model, prompt);
      if (parsed && parsed.executiveSummary) {
        const usedModel = parsed._usedModel || model;
        return {
          ok: true,
          source: 'ai',
          provider: 'gemini',
          mode: 'live-gemini',
          tokenConfigured: true,
          model: usedModel,
          executiveSummary: parsed.executiveSummary,
          priorityDiagnosis: parsed.priorityDiagnosis || algo.priorityDiagnosis,
          studyPlan: Array.isArray(parsed.studyPlan) && parsed.studyPlan.length ? parsed.studyPlan : algo.studyPlan,
          note: `วิเคราะห์สดด้วย Gemini (${usedModel}) ผสานข้อมูลอัลกอริทึม 6 บท`
        };
      }
    } else if (activeOpenAi) {
      const model = clientCfg.model || process.env.OPENAI_MODEL || 'gpt-4o-mini';
      const parsed = await callOpenAiCompatible(activeOpenAi, model, prompt, clientCfg.baseUrl);
      if (parsed && parsed.executiveSummary) {
        return {
          ok: true,
          source: 'ai',
          provider: 'openai',
          mode: 'live-openai',
          tokenConfigured: true,
          model,
          executiveSummary: parsed.executiveSummary,
          priorityDiagnosis: parsed.priorityDiagnosis || algo.priorityDiagnosis,
          studyPlan: Array.isArray(parsed.studyPlan) && parsed.studyPlan.length ? parsed.studyPlan : algo.studyPlan,
          note: `วิเคราะห์สดด้วย OpenAI (${model}) ผสานข้อมูลอัลกอริทึม 6 บท`
        };
      }
    }
  } catch (err) {
    return {
      ok: true,
      mode: 'algorithm-engine',
      tokenConfigured: true,
      model: algo.model,
      executiveSummary: algo.executiveSummary,
      priorityDiagnosis: algo.priorityDiagnosis,
      studyPlan: algo.studyPlan,
      note: `เชื่อมต่อ AI ไม่สำเร็จ (${err.message}) — สลับใช้อัลกอริทึมท้องถิ่นอัตโนมัติ`
    };
  }

  return {
    ok: true,
    mode: 'algorithm-engine',
    tokenConfigured: false,
    model: algo.model,
    executiveSummary: algo.executiveSummary,
    priorityDiagnosis: algo.priorityDiagnosis,
    studyPlan: algo.studyPlan
  };
}

module.exports = async function handler(req, res) {
  if (req.method === 'OPTIONS') {
    res.statusCode = 204;
    return res.end();
  }
  if (req.method !== 'POST') {
    return sendJson(res, 200, {
      ok: true,
      endpoint: '/api/serine-ai',
      geminiConfigured: !!process.env.GEMINI_API_KEY,
      openaiConfigured: !!process.env.OPENAI_API_KEY
    });
  }
  try {
    const body = typeof req.body === 'string' ? JSON.parse(req.body || '{}') : (req.body || {});
    const result = await handleSerineRequest(body);
    return sendJson(res, 200, result);
  } catch (err) {
    return sendJson(res, 500, { ok: false, error: err.message || 'Serine AI error' });
  }
};

module.exports.handleSerineRequest = handleSerineRequest;
