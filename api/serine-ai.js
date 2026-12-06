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

async function callGemini(token, model, prompt) {
  let m = String(model || process.env.SERINE_AI_MODEL || 'gemini-3.5-flash-lite').trim();
  if (/^gemini-(1\.5|2\.0|2\.5)-/i.test(m)) m = 'gemini-3.5-flash-lite';
  const url = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(m)}:generateContent?key=${encodeURIComponent(token)}`;
  const resp = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      contents: [{ role: 'user', parts: [{ text: prompt }] }],
      generationConfig: {
        temperature: 0.4,
        responseMimeType: 'application/json'
      }
    })
  });
  if (!resp.ok) {
    const errTxt = await resp.text().catch(() => '');
    throw new Error(`Gemini API ${resp.status}: ${errTxt.slice(0, 140)}`);
  }
  const json = await resp.json();
  const text = json?.candidates?.[0]?.content?.parts?.[0]?.text || '';
  return safeParseAiJson(text);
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

function buildFacultyPrompt(studentName, answers, skills, note, localMatch) {
  const topLines = (localMatch.top3 || [])
    .map((m, i) => `${i + 1}) ${m.name} (${m.matchPct}%): คะแนนเป้าหมายชีวะ ${m.bioTarget}% · จุดเด่น ${m.traits.join(', ')}`)
    .join('\n');
  const skillLines = (skills || []).map((s) => `${s.label} ${s.score}%`).join(', ');
  return [
    'คุณคือ Serine AI ที่ปรึกษาแนะแนวคณะและอาชีพสายวิทยาศาสตร์สุขภาพของสถาบันกวดวิชา AreWarin Tutor',
    `นักเรียน: ${studentName || 'นักเรียน AreWarin'}`,
    `คะแนนความถนัดชีวะ 6 บท: ${skillLines || 'เฉลี่ย 80%'}`,
    `คำตอบแบบคัดกรองตัวตน: ${JSON.stringify(answers || {})}`,
    note ? `ความชอบ/เป้าหมายเพิ่มเติมที่นักเรียนเขียนเอง: ${note}` : '',
    'ผลคัดกรองเบื้องต้น Top 3 คณะที่เหมาะสม:',
    topLines,
    '',
    'จงวิเคราะห์และตอบกลับเป็น JSON เท่านั้น:',
    '{',
    '  "personaTitle": "ฉายาบุคลิกการเรียนสายวิทย์ 1 วลีสั้นๆ เช่น นักสืบพันธุกรรมหัวใจหมอ",',
    '  "counseling": "คำวิเคราะห์ตัวตนและเหตุผลที่คณะอันดับ 1–2 เหมาะกับน้อง 2–3 ประโยค ภาษาไทยอบอุ่นสร้างแรงบันดาลใจ",',
    '  "topReasons": ["เหตุผลเจาะจงสำหรับคณะอันดับ 1", "เหตุผลเจาะจงสำหรับคณะอันดับ 2", "เหตุผลเจาะจงสำหรับคณะอันดับ 3"],',
    '  "roadmap": ["แผนเตรียมตัวเดือนที่ 1", "แผนเตรียมตัวเดือนที่ 2", "แผนเตรียมตัวเดือนที่ 3"]',
    '}'
  ].join('\n');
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
        : 'โหมดติวเตอร์ส่วนตัว: อธิบายละเอียด อบอุ่น เข้าใจง่าย ใช้สัญลักษณ์หัวข้ออ่านสบายตา';
  const ctx = studentContext || {};
  const recent = (Array.isArray(history) ? history : []).slice(-6).map((m) => `${m.role === 'user' ? 'นักเรียน' : 'Serine AI'}: ${m.text}`).join('\n');
  return [
    'คุณคือ Serine AI ผู้ช่วยติวชีววิทยาและวางแผนการเรียนอัจฉริยะของสถาบัน AreWarin Tutor',
    `โหมดการทำงานตอนนี้: ${modeDesc}`,
    `บริบทนักเรียน: ชื่อ ${ctx.studentName || 'นักเรียน'}, ชั่วโมงคงเหลือ ${ctx.remainHours ?? 14.5} ชม., คณะเป้าหมาย ${ctx.facultyGoal || 'สายวิทย์-สุขภาพ'}, บทที่ควรเสริม ${ctx.weakestChapter || 'ภูมิคุ้มกัน'}`,
    hasImage ? 'หมายเหตุ: นักเรียนแนบภาพโจทย์มาด้วย' : '',
    recent ? `บทสนทนาก่อนหน้า:\n${recent}` : '',
    `ข้อความล่าสุดจากนักเรียน: ${message || ''}`,
    '',
    'ตอบกลับเป็น JSON เท่านั้น:',
    '{',
    '  "reply": "คำตอบภาษาไทยที่ชัดเจน อบอุ่น อ่านง่าย (เว้นบรรทัดด้วย \\n ได้)",',
    '  "followUps": ["คำถามต่อยอดสั้นๆ 1", "คำถามต่อยอดสั้นๆ 2"]',
    '}'
  ].join('\n');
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
    const prompt = buildChatPrompt(mode, message, body.history, ctx, !!body.hasImage);
    try {
      const parsed = activeGemini
        ? await callGemini(activeGemini, clientCfg.model || process.env.GEMINI_MODEL || 'gemini-2.5-flash', prompt)
        : await callOpenAiCompatible(activeOpenAi, clientCfg.model || process.env.OPENAI_MODEL || 'gpt-4o-mini', prompt, clientCfg.baseUrl);
      if (parsed && parsed.reply) {
        return {
          ok: true,
          mode: activeGemini ? 'live-gemini' : 'live-openai',
          tokenConfigured: true,
          reply: parsed.reply,
          followUps: Array.isArray(parsed.followUps) && parsed.followUps.length ? parsed.followUps.slice(0, 3) : localReply.followUps
        };
      }
    } catch {
      // Graceful fallback
    }
    return { ok: true, mode: 'serine-studio-local', tokenConfigured: !!activeGemini || !!activeOpenAi, ...localReply };
  }

  // Task 3: AI Faculty & Career Discovery ("ค้นหาตัวเองว่าเหมาะกับคณะไหน")
  if (body?.task === 'faculty-match') {
    const localMatch = tools.computeFacultyMatch
      ? tools.computeFacultyMatch(body.answers || {}, body.skills || tools.DEFAULT_SKILLS, body.note || '')
      : { top3: [], personaTitle: '', counseling: '', roadmap: [] };
    if (!activeGemini && !activeOpenAi) {
      return { ok: true, mode: 'serine-faculty-algo', tokenConfigured: false, ...localMatch };
    }
    const prompt = buildFacultyPrompt(body.studentName, body.answers, body.skills, body.note, localMatch);
    try {
      const parsed = activeGemini
        ? await callGemini(activeGemini, clientCfg.model || process.env.GEMINI_MODEL || 'gemini-2.5-flash', prompt)
        : await callOpenAiCompatible(activeOpenAi, clientCfg.model || process.env.OPENAI_MODEL || 'gpt-4o-mini', prompt, clientCfg.baseUrl);
      if (parsed && parsed.counseling) {
        const enrichedTop3 = (localMatch.top3 || []).map((m, i) => ({
          ...m,
          aiReason: Array.isArray(parsed.topReasons) && parsed.topReasons[i] ? parsed.topReasons[i] : m.aiReason
        }));
        return {
          ok: true,
          mode: activeGemini ? 'live-gemini' : 'live-openai',
          tokenConfigured: true,
          ...localMatch,
          personaTitle: parsed.personaTitle || localMatch.personaTitle,
          counseling: parsed.counseling,
          top3: enrichedTop3,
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
        ? await callGemini(activeGemini, clientCfg.model || process.env.GEMINI_MODEL || 'gemini-2.5-flash', prompt)
        : await callOpenAiCompatible(activeOpenAi, clientCfg.model || process.env.OPENAI_MODEL || 'gpt-4o-mini', prompt, clientCfg.baseUrl);
      if (parsed && parsed.title && parsed.story) {
        return {
          ok: true,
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
        ? await callGemini(activeGemini, clientCfg.model || process.env.GEMINI_MODEL || 'gemini-2.5-flash', prompt)
        : await callOpenAiCompatible(activeOpenAi, clientCfg.model || process.env.OPENAI_MODEL || 'gpt-4o-mini', prompt, clientCfg.baseUrl);
      if (parsed && parsed.whyCorrect) {
        return {
          ok: true,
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
      const model = clientCfg.model || process.env.GEMINI_MODEL || 'gemini-2.5-flash';
      const parsed = await callGemini(activeGemini, model, prompt);
      if (parsed && parsed.executiveSummary) {
        return {
          ok: true,
          mode: 'live-gemini',
          tokenConfigured: true,
          model,
          executiveSummary: parsed.executiveSummary,
          priorityDiagnosis: parsed.priorityDiagnosis || algo.priorityDiagnosis,
          studyPlan: Array.isArray(parsed.studyPlan) && parsed.studyPlan.length ? parsed.studyPlan : algo.studyPlan,
          note: `วิเคราะห์สดด้วย Gemini (${model}) ผสานข้อมูลอัลกอริทึม 6 บท`
        };
      }
    } else if (activeOpenAi) {
      const model = clientCfg.model || process.env.OPENAI_MODEL || 'gpt-4o-mini';
      const parsed = await callOpenAiCompatible(activeOpenAi, model, prompt, clientCfg.baseUrl);
      if (parsed && parsed.executiveSummary) {
        return {
          ok: true,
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
