module.exports = async (req, res) => {
  if (req.method !== 'POST') return res.status(405).json({ error: 'Method not allowed' });
  try {
    const body = typeof req.body === 'string' ? JSON.parse(req.body) : (req.body || {});
    const key = process.env.WEB3FORMS_KEY || '1d77d218-420b-4da4-9d70-4f89234536e3';
    const r = await fetch('https://api.web3forms.com/submit', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
      body: JSON.stringify({
        access_key: key,
        subject: String(body.subject || '[S-Chat] Phản hồi người dùng').slice(0, 140),
        from_name: String(body.from_name || 'S-Chat User').slice(0, 60),
        email: String(body.email || 'no-reply@schat.app').slice(0, 100),
        message: String(body.message || '').slice(0, 5000)
      })
    });
    const j = await r.json().catch(() => ({}));
    if (!r.ok || !j.success) return res.status(502).json({ ok: false, error: j.message || `HTTP ${r.status}` });
    return res.json({ ok: true });
  } catch (err) {
    return res.status(500).json({ ok: false, error: err.message || 'Report error' });
  }
};