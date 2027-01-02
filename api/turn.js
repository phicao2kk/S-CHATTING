const FIREBASE_API_KEY = process.env.FIREBASE_WEB_API_KEY || 'AIzaSyCtGBNx3fW7l5_Du0aWaxNGACT2DabMmOs';

async function verifyUid(req) {
  const h = String(req.headers.authorization || req.headers.Authorization || '');
  const idToken = h.startsWith('Bearer ') ? h.slice(7).trim() : '';
  if (!idToken) return null;
  try {
    const r = await fetch(`https://identitytoolkit.googleapis.com/v1/accounts:lookup?key=${encodeURIComponent(FIREBASE_API_KEY)}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ idToken })
    });
    if (!r.ok) return null;
    const j = await r.json().catch(() => ({}));
    return j.users?.[0]?.localId || null;
  } catch (_) {
    return null;
  }
}

module.exports = async (req, res) => {
  if (req.method !== 'GET') return res.status(405).json({ error: 'Method not allowed' });
  const uid = await verifyUid(req);
  if (!uid) return res.status(401).json({ iceServers: [] });

  if (process.env.METERED_DOMAIN && process.env.METERED_API_KEY) {
    try {
      const r = await fetch(`https://${process.env.METERED_DOMAIN}/api/v1/turn/credentials?apiKey=${encodeURIComponent(process.env.METERED_API_KEY)}`);
      const iceServers = await r.json();
      if (r.ok && Array.isArray(iceServers)) return res.json({ iceServers });
    } catch (_) {}
  }

  if (process.env.TURN_URLS && process.env.TURN_USERNAME && process.env.TURN_CREDENTIAL) {
    const urls = String(process.env.TURN_URLS).split(',').map(s => s.trim()).filter(Boolean);
    return res.json({
      iceServers: [{ urls, username: process.env.TURN_USERNAME, credential: process.env.TURN_CREDENTIAL }]
    });
  }

  return res.json({ iceServers: [] });
};