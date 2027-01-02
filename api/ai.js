const shuffle = arr => {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
};

const getKeys = name => String(process.env[name] || '')
  .split(/[\s,;]+/)
  .map(s => s.trim())
  .filter(Boolean);

function extractJson(raw) {
  const s = String(raw || '').trim().replace(/^```json\s*/i, '').replace(/^```\s*/i, '').replace(/```$/i, '').trim();
  const m = s.match(/\{[\s\S]*\}/);
  if (!m) return null;
  try { return JSON.parse(m[0]); } catch (_) { return null; }
}

async function fetchWithTimeout(url, opts, ms = 4500) {
  const ac = new AbortController();
  const t = setTimeout(() => ac.abort(), ms);
  try {
    return await fetch(url, { ...opts, signal: ac.signal });
  } finally {
    clearTimeout(t);
  }
}

async function callGroq(messages, { json = false, maxTokens = 450, temperature = 0.5 } = {}) {
  const keys = shuffle(getKeys('GROQ_KEYS')).slice(0, 5);
  if (!keys.length) throw new Error('Chua co GROQ_KEYS tren Vercel');
  const models = ['llama-3.3-70b-versatile', 'llama-3.1-8b-instant'];
  let lastErr = 'Groq failed';

  for (const key of keys) {
    for (const model of models) {
      try {
        const body = { model, messages, max_tokens: maxTokens, temperature };
        if (json) body.response_format = { type: 'json_object' };
        const r = await fetchWithTimeout('https://api.groq.com/openai/v1/chat/completions', {
          method: 'POST',
          headers: { Authorization: `Bearer ${key}`, 'Content-Type': 'application/json' },
          body: JSON.stringify(body)
        });
        const j = await r.json().catch(() => ({}));
        if (r.ok && j.choices?.[0]?.message?.content) return j.choices[0].message.content;
        lastErr = j.error?.message || `Groq HTTP ${r.status}`;
        if (r.status === 401 || r.status === 403 || r.status === 429 || (r.status === 400 && /restricted|organization|invalid/i.test(lastErr))) break;
      } catch (e) {
        lastErr = e.message || 'Groq timeout';
      }
    }
  }
  throw new Error(lastErr);
}

async function callGemini(prompt, { imgDataUrl = '', system = '', json = false, maxTokens = 450 } = {}) {
  const all = getKeys('GEMINI_KEYS');
  const aiza = shuffle(all.filter(k => k.startsWith('AIza')));
  const other = shuffle(all.filter(k => !k.startsWith('AIza')));
  const keys = [...aiza, ...other].slice(0, 5);
  if (!keys.length) throw new Error('Chua co GEMINI_KEYS tren Vercel');

  const models = ['gemini-2.5-flash', 'gemini-flash-latest', 'gemini-flash-lite-latest'];
  const parts = [];
  if (system) parts.push({ text: system + '\n\n' });
  parts.push({ text: prompt || 'Hãy trả lời.' });

  if (imgDataUrl) {
    const m = String(imgDataUrl).match(/^data:(image\/[a-zA-Z0-9.+-]+);base64,(.+)$/);
    if (m) parts.push({ inline_data: { mime_type: m[1], data: m[2] } });
  }

  let lastErr = 'Gemini failed';
  for (const key of keys) {
    for (const model of models) {
      try {
        const url = `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${encodeURIComponent(key)}`;
        const genCfg = { maxOutputTokens: maxTokens, temperature: json ? 0.1 : 0.7 };
        if (json) genCfg.responseMimeType = 'application/json';
        const r = await fetchWithTimeout(url, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ contents: [{ parts }], generationConfig: genCfg })
        });
        const j = await r.json().catch(() => ({}));
        if (json && (j.promptFeedback?.blockReason || j.candidates?.[0]?.finishReason === 'SAFETY')) {
          return JSON.stringify({ safe: false, severity: 'high', category: 'nsfw', reason: 'Nội dung vi phạm bộ lọc an toàn S-Chat.' });
        }
        const text = j.candidates?.[0]?.content?.parts?.map(p => p.text || '').join('') || '';
        if (r.ok && text) return text;
        lastErr = j.error?.message || `Gemini HTTP ${r.status}`;
        if (r.status === 401 || r.status === 403 || r.status === 429 || (r.status === 400 && /api[_ ]?key/i.test(lastErr))) break;
      } catch (e) {
        lastErr = e.message || 'Gemini timeout';
      }
    }
  }
  throw new Error(lastErr);
}

async function runTextWithFallback(groqArgs, gemPrompt, gemOpts) {
  let gemErr = '';
  try {
    return await callGemini(gemPrompt, gemOpts);
  } catch (e) {
    gemErr = e.message;
  }
  try {
    return await callGroq(groqArgs.messages, groqArgs.opts);
  } catch (e) {
    throw new Error(`Gemini: ${gemErr} | Groq: ${e.message}`);
  }
}

const FIREBASE_API_KEY = process.env.FIREBASE_WEB_API_KEY || 'AIzaSyCtGBNx3fW7l5_Du0aWaxNGACT2DabMmOs';
const _aiRate = new Map();

async function verifyFirebaseUid(req) {
  const authHeader = String(req.headers.authorization || req.headers.Authorization || '');
  const idToken = authHeader.startsWith('Bearer ') ? authHeader.slice(7).trim() : '';
  if (!idToken) return null;
  try {
    const r = await fetchWithTimeout(`https://identitytoolkit.googleapis.com/v1/accounts:lookup?key=${encodeURIComponent(FIREBASE_API_KEY)}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ idToken })
    }, 3000);
    if (!r.ok) return null;
    const j = await r.json().catch(() => ({}));
    return j.users?.[0]?.localId || null;
  } catch (_) {
    return null;
  }
}

module.exports = async (req, res) => {
  if (req.method === 'GET') {
    const gKeys = getKeys('GEMINI_KEYS'), qKeys = getKeys('GROQ_KEYS');
    return res.status(200).json({
      ok: true,
      groqCount: qKeys.length,
      geminiCount: gKeys.length,
      geminiAizaCount: gKeys.filter(k => k.startsWith('AIza')).length
    });
  }

  if (req.method !== 'POST') return res.status(405).json({ error: 'Method not allowed' });
  try {
    const uid = await verifyFirebaseUid(req);
    if (!uid) return res.status(401).json({ ok: false, error: 'Vui lòng đăng nhập S-Chat để dùng AI' });

    const now = Date.now();
    if (_aiRate.size > 500) {
      for (const [k, v] of _aiRate) { if (now > v.resetAt) _aiRate.delete(k); }
    }
    const rec = _aiRate.get(uid) || { cnt: 0, resetAt: now + 60000 };
    if (now > rec.resetAt) { rec.cnt = 0; rec.resetAt = now + 60000; }
    if (++rec.cnt > 35) return res.status(429).json({ ok: false, error: 'Bạn thao tác AI quá nhanh, thử lại sau 1 phút.' });
    _aiRate.set(uid, rec);

    const body = typeof req.body === 'string' ? JSON.parse(req.body) : (req.body || {});
    const action = String(body.action || 'chat');

    if (action === 'moderate') {
      const text = String(body.text || '').trim().slice(0, 2000);
      const img = String(body.img || '');
      if (!text && !img) return res.json({ ok: true, safe: true });

      const sys = [
        'Bạn là robot kiểm duyệt nghiêm ngặt cho mạng xã hội S-Chat Social (tiếng Việt).',
        'Phải đánh dấu safe=false nếu nội dung/ảnh chứa: chửi bới, chửi thề, xúc phạm cha mẹ/người khác (VD: mẹ mày, chó má, óc chó, ngu, lách luật đ.m, v.c.l), tiếng Anh thô tục, quấy rối tình dục, ảnh 18+/khỏa thân, bạo lực đẫm máu, hoặc lừa đảo.',
        'Chỉ trả về JSON: {"safe":true|false,"severity":"none"|"low"|"high","category":"ok"|"profanity"|"nsfw"|"scam"|"violence","reason":"lý do ngắn gọn tiếng Việt"}'
      ].join(' ');

      let raw = '';
      if (img) {
        raw = await callGemini(text ? `Kiểm tra ảnh và chữ: "${text}"` : 'Kiểm tra ảnh này có 18+, khỏa thân, khiêu dâm hay bạo lực máu me không.', {
          imgDataUrl: img, system: sys, json: true, maxTokens: 180
        });
      } else {
        raw = await runTextWithFallback(
          { messages: [{ role: 'system', content: sys }, { role: 'user', content: `Nội dung: "${text}"` }], opts: { json: true, maxTokens: 180, temperature: 0.1 } },
          `Nội dung: "${text}"`,
          { system: sys, json: true, maxTokens: 180 }
        );
      }
      const parsed = extractJson(raw) || { safe: true, severity: 'none', category: 'ok', reason: '' };
      return res.json({ ok: true, ...parsed });
    }

    if (action === 'chat') {
      const prompt = String(body.prompt || '').trim().slice(0, 2000);
      if (!prompt) return res.status(400).json({ error: 'Thiếu nội dung câu hỏi' });
      const context = String(body.context || '').slice(0, 2000);
      const sys = String(body.system || 'Bạn là trợ lý S-Chat AI thân thiện, trả lời tiếng Việt tự nhiên, ngắn gọn (tối đa 4 câu).');
      const userText = context ? `Ngữ cảnh đoạn chat:\n${context}\n\nCâu hỏi: ${prompt}` : prompt;

      const reply = await runTextWithFallback(
        { messages: [{ role: 'system', content: sys }, { role: 'user', content: userText }], opts: { maxTokens: 420, temperature: 0.7 } },
        userText,
        { system: sys, maxTokens: 420 }
      );
      return res.json({ ok: true, reply: reply.trim() });
    }

    if (action === 'summarize') {
      const lines = Array.isArray(body.messages) ? body.messages.slice(-50).join('\n') : '';
      if (!lines) return res.status(400).json({ error: 'Không có tin nhắn để tóm tắt' });
      const sys = 'Hãy tóm tắt đoạn hội thoại sau bằng tiếng Việt thành 3-5 gạch đầu dòng ngắn gọn, nêu rõ ý chính và việc cần làm (nếu có).';
      const summary = await runTextWithFallback(
        { messages: [{ role: 'system', content: sys }, { role: 'user', content: lines }], opts: { maxTokens: 380, temperature: 0.3 } },
        lines,
        { system: sys, maxTokens: 380 }
      );
      return res.json({ ok: true, summary: summary.trim() });
    }

    if (action === 'analyze-report') {
      const cat = String(body.category || '');
      const msgs = Array.isArray(body.recentMessages) ? body.recentMessages.join('\n') : '';
      const sys = 'Bạn là trợ lý kiểm duyệt cho Admin S-Chat. Đọc lý do báo cáo và bằng chứng, đánh giá ngắn gọn: 1) Mức độ (Thấp/Trung bình/Nghiêm trọng), 2) Hành vi, 3) Đề xuất (Bỏ qua / Cảnh cáo / Khóa tài khoản).';
      const content = `Lý do: ${cat}\n\nTin nhắn:\n${msgs || '(Không có)'}`;
      const analysis = await runTextWithFallback(
        { messages: [{ role: 'system', content: sys }, { role: 'user', content }], opts: { maxTokens: 320, temperature: 0.2 } },
        content,
        { system: sys, maxTokens: 320 }
      );
      return res.json({ ok: true, analysis: analysis.trim() });
    }

    if (action === 'generate') {
      const kind = String(body.kind || 'caption');
      const hint = String(body.hint || '').slice(0, 300);
      const sys = kind === 'truth'
        ? 'Tạo 1 câu hỏi THẬT (Truth) thú vị, văn minh cho giới trẻ Việt Nam. Chỉ trả về đúng 1 câu.'
        : kind === 'dare'
          ? 'Tạo 1 thử thách THÁCH (Dare) vui vẻ, lành mạnh trong phòng voice/chat. Chỉ trả về đúng 1 câu.'
          : 'Viết 1 caption đăng mạng xã hội tiếng Việt thật tự nhiên, bắt trend, kèm 2-3 emoji. Chỉ trả về nội dung caption.';
      const text = await runTextWithFallback(
        { messages: [{ role: 'system', content: sys }, { role: 'user', content: hint || 'Tạo ngay' }], opts: { maxTokens: 160, temperature: 0.9 } },
        hint || 'Tạo ngay',
        { system: sys, maxTokens: 160 }
      );
      return res.json({ ok: true, text: text.trim().replace(/^"|"$/g, '') });
    }

    return res.status(400).json({ error: 'Invalid action' });
  } catch (err) {
    return res.status(500).json({ ok: false, error: err.message || 'AI error' });
  }
};