const crypto = require('crypto');
const fs = require('fs');
const path = require('path');

const DB_URL = 'https://fir-s-schatting-default-rtdb.asia-southeast1.firebasedatabase.app';

function b64u(buf) {
  return Buffer.from(buf).toString('base64').replace(/=/g, '').replace(/\+/g, '-').replace(/\//g, '_');
}
function signJwt(payload, privateKey) {
  const head = b64u(JSON.stringify({ alg: 'RS256', typ: 'JWT' }));
  const body = b64u(JSON.stringify(payload));
  const signer = crypto.createSign('RSA-SHA256');
  signer.update(`${head}.${body}`);
  return `${head}.${body}.${b64u(signer.sign(privateKey))}`;
}
async function getAccessToken(sa) {
  const now = Math.floor(Date.now() / 1000);
  const jwt = signJwt({
    iss: sa.client_email,
    scope: 'https://www.googleapis.com/auth/firebase.database https://www.googleapis.com/auth/userinfo.email',
    aud: 'https://oauth2.googleapis.com/token',
    iat: now, exp: now + 3600
  }, sa.private_key.replace(/\\n/g, '\n'));
  const r = await fetch('https://oauth2.googleapis.com/token', {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: `grant_type=urn:ietf:params:oauth:grant-type:jwt-bearer&assertion=${jwt}`
  });
  const j = await r.json();
  if (!r.ok) throw new Error(j.error_description || 'OAuth error');
  return j.access_token;
}

const escHtml = s => String(s || '')
  .replace(/&/g, '&amp;')
  .replace(/"/g, '&quot;')
  .replace(/</g, '&lt;')
  .replace(/>/g, '&gt;');

async function fetchGroupData(gid) {
  if (!/^[A-Za-z0-9_-]{3,80}$/.test(gid)) return null;
  let qs = '';
  try {
    if (process.env.FIREBASE_SERVICE_ACCOUNT) {
      const sa = JSON.parse(process.env.FIREBASE_SERVICE_ACCOUNT);
      const tk = await getAccessToken(sa);
      qs = `?access_token=${encodeURIComponent(tk)}`;
    }
  } catch (_) {}
  const r = await fetch(`${DB_URL}/social/groups/${encodeURIComponent(gid)}.json${qs}`);
  if (!r.ok) return null;
  const g = await r.json().catch(() => null);
  return g && typeof g === 'object' ? g : null;
}

async function loadIndexHtml(host) {
  try {
    const p = path.join(process.cwd(), 'index.html');
    if (fs.existsSync(p)) return fs.readFileSync(p, 'utf8');
  } catch (_) {}
  const r = await fetch(`https://${host}/index.html`);
  return await r.text();
}

module.exports = async (req, res) => {
  const host = req.headers['x-forwarded-host'] || req.headers.host || 's-chatting.vercel.app';
  const gid = String(req.query.gid || req.query.joinchat || '').trim();

  try {
    const g = gid ? await fetchGroupData(gid) : null;

    if (req.query.img === '1') {
      const av = g && typeof g.avatar === 'string' ? g.avatar : '';
      const m = av.match(/^data:(image\/(?:png|jpeg|jpg|webp|gif));base64,(.+)$/i);
      if (m) {
        res.setHeader('Content-Type', m[1]);
        res.setHeader('Cache-Control', 'public, max-age=300');
        return res.status(200).send(Buffer.from(m[2], 'base64'));
      }
      return res.redirect(302, `https://${host}/LOGO%20S-CHATTING.png`);
    }

    if (req.query.info === '1') {
      res.setHeader('Cache-Control', 'no-store');
      if (!g) return res.status(404).json({ ok: false, error: 'Không tìm thấy nhóm' });
      return res.status(200).json({
        ok: true,
        id: gid,
        name: g.name || 'Nhóm chat',
        memberCount: Object.keys(g.members || {}).length,
        requireApproval: !!g.requireApproval,
        avatar: typeof g.avatar === 'string' && g.avatar.startsWith('data:image/') ? g.avatar : ''
      });
    }

    let html = await loadIndexHtml(host);
    if (g) {
      const gName = g.name || 'Nhóm chat';
      const count = Object.keys(g.members || {}).length;
      const pageTitle = `Mời tham gia nhóm chat "${gName}" | S-Chat Social`;
      const ogTitle = `Tham gia nhóm chat: ${gName}`;
      const ogDesc = `🔒 Nhóm chat riêng tư · ${count} thành viên · Nhấn vào liên kết để tham gia trên S-Chat Social.`;
      const ogImg = g.avatar && String(g.avatar).startsWith('data:image/')
        ? `https://${host}/api/joinchat?img=1&gid=${encodeURIComponent(gid)}`
        : `https://${host}/LOGO%20S-CHATTING.png`;
      const ogUrl = `https://${host}/?joinchat=${encodeURIComponent(gid)}`;

      const metaBlock = `
<meta name="description" content="${escHtml(ogDesc)}">
<meta property="og:type" content="website">
<meta property="og:site_name" content="S-Chat Social">
<meta property="og:title" content="${escHtml(ogTitle)}">
<meta property="og:description" content="${escHtml(ogDesc)}">
<meta property="og:url" content="${escHtml(ogUrl)}">
<meta property="og:image" content="${escHtml(ogImg)}">
<meta name="twitter:card" content="summary">
<meta name="twitter:title" content="${escHtml(ogTitle)}">
<meta name="twitter:description" content="${escHtml(ogDesc)}">
<meta name="twitter:image" content="${escHtml(ogImg)}">`;

      html = html.replace(/<title>[\s\S]*?<\/title>/i, `<title>${escHtml(pageTitle)}</title>${metaBlock}`);
    }

    res.setHeader('Content-Type', 'text/html; charset=utf-8');
    res.setHeader('Cache-Control', 'public, max-age=60');
    return res.status(200).send(html);
  } catch (_) {
    const html = await loadIndexHtml(host).catch(() => '<!doctype html><html><body></body></html>');
    res.setHeader('Content-Type', 'text/html; charset=utf-8');
    return res.status(200).send(html);
  }
};