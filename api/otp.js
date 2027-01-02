const crypto = require('crypto');

function b64u(buf) {
  return Buffer.from(buf).toString('base64').replace(/=/g, '').replace(/\+/g, '-').replace(/\//g, '_');
}
function signJwt(payload, privateKey) {
  const head = b64u(JSON.stringify({ alg: 'RS256', typ: 'JWT' }));
  const body = b64u(JSON.stringify(payload));
  const signer = crypto.createSign('RSA-SHA256');
  signer.update(`${head}.${body}`);
  const sig = b64u(signer.sign(privateKey));
  return `${head}.${body}.${sig}`;
}
async function getAccessToken(sa) {
  const now = Math.floor(Date.now() / 1000);
  const jwt = signJwt({
    iss: sa.client_email,
    scope: 'https://www.googleapis.com/auth/identitytoolkit https://www.googleapis.com/auth/firebase.database https://www.googleapis.com/auth/userinfo.email',
    aud: 'https://oauth2.googleapis.com/token',
    iat: now, exp: now + 3600
  }, sa.private_key.replace(/\\n/g, '\n'));
  const r = await fetch('https://oauth2.googleapis.com/token', {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: `grant_type=urn:ietf:params:oauth:grant-type:jwt-bearer&assertion=${jwt}`
  });
  const j = await r.json();
  if (!r.ok) throw new Error(j.error_description || 'OAuth token error');
  return j.access_token;
}
function makeCustomToken(sa, uid) {
  const now = Math.floor(Date.now() / 1000);
  return signJwt({
    iss: sa.client_email,
    sub: sa.client_email,
    aud: 'https://identitytoolkit.googleapis.com/google.identity.identitytoolkit.v1.IdentityToolkit',
    iat: now, exp: now + 3600, uid
  }, sa.private_key.replace(/\\n/g, '\n'));
}
async function sendMailOtp(to, code, purpose) {
  const titleMap = {
    reset: `Mã khôi phục mật khẩu: ${code}`,
    register: `Mã xác nhận đăng ký: ${code}`,
    delete: `CẢNH BÁO - Mã XÓA TÀI KHOẢN vĩnh viễn: ${code}`,
    login: `Mã đăng nhập của bạn: ${code}`
  };
  const labelMap = {
    reset: 'khôi phục mật khẩu',
    register: 'xác nhận đăng ký tài khoản',
    delete: 'XÓA VĨNH VIỄN tài khoản S-Chat Social',
    login: 'đăng nhập'
  };
  const sub = `[S-Chat] ${titleMap[purpose] || titleMap.login}`;
  const isDel = purpose === 'delete';
  const html = `<div style="font-family:sans-serif;max-width:440px;margin:auto;padding:24px;border:1px solid ${isDel ? '#ef4444' : '#e5e7eb'};border-radius:12px">
    <h2 style="color:${isDel ? '#dc2626' : '#1877F2'};margin:0 0 12px">S-Chat Social</h2>
    <p>Mã <b>${labelMap[purpose] || 'xác nhận'}</b> của bạn là:</p>
    <div style="font-size:32px;font-weight:800;letter-spacing:8px;background:${isDel ? '#fef2f2' : '#f3f4f6'};padding:14px;text-align:center;border-radius:10px;color:${isDel ? '#b91c1c' : '#111827'};margin:16px 0">${code}</div>
    <p style="color:#6b7280;font-size:13px">${isDel ? 'CẢNH BÁO: Nhập mã này sẽ xóa toàn bộ dữ liệu và tài khoản vĩnh viễn, không thể khôi phục.' : 'Mã có hiệu lực trong 10 phút. Không chia sẻ mã này cho bất kỳ ai.'}</p>
  </div>`;

  if (process.env.GAS_MAIL_WEBHOOK) {
    const r = await fetch(process.env.GAS_MAIL_WEBHOOK, {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ to, subject: sub, html, text: `Ma xac nhan S-Chat cua ban la: ${code}` })
    });
    const txt = await r.text().catch(() => '');
    if (!r.ok || txt.includes('<!DOCTYPE html') || txt.includes('Exception:')) {
      throw new Error('Lỗi Apps Script (kiểm tra lại quyền Deploy -> Bất kỳ ai & Authorize)');
    }
    return;
  }
  if (process.env.BREVO_API_KEY) {
    const r = await fetch('https://api.brevo.com/v3/smtp/email', {
      method: 'POST',
      headers: { 'api-key': process.env.BREVO_API_KEY, 'Content-Type': 'application/json' },
      body: JSON.stringify({
        sender: { name: 'S-Chat Social', email: process.env.MAIL_FROM || 'phicao2kk@gmail.com' },
        to: [{ email: to }], subject: sub, htmlContent: html
      })
    });
    if (!r.ok) { const j = await r.json().catch(() => ({})); throw new Error(j.message || 'Brevo error'); }
    return;
  }
  if (process.env.RESEND_API_KEY) {
    const r = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: { Authorization: `Bearer ${process.env.RESEND_API_KEY}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({ from: process.env.MAIL_FROM || 'S-Chat <onboarding@resend.dev>', to: [to], subject: sub, html })
    });
    if (!r.ok) { const j = await r.json().catch(() => ({})); throw new Error(j.message || 'Resend error'); }
    return;
  }
  throw new Error('Chưa cấu hình GAS_MAIL_WEBHOOK trên Vercel');
}

module.exports = async (req, res) => {
  if (req.method !== 'POST') return res.status(405).json({ error: 'Method not allowed' });
  try {
    const saRaw = process.env.FIREBASE_SERVICE_ACCOUNT;
    if (!saRaw) return res.status(500).json({ error: 'Chưa cấu hình FIREBASE_SERVICE_ACCOUNT trên Vercel' });
    const sa = JSON.parse(saRaw);
    const secret = process.env.OTP_SECRET || crypto.createHash('sha256').update(sa.private_key).digest('hex');
    const body = typeof req.body === 'string' ? JSON.parse(req.body) : (req.body || {});
    const email = String(body.email || '').trim().toLowerCase();
    const purpose = ['reset', 'register', 'delete', 'login'].includes(body.purpose) ? body.purpose : 'login';
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return res.status(400).json({ error: 'Email không hợp lệ' });

    if (body.action === 'send') {
      const tk = await getAccessToken(sa);
      const lr = await fetch(`https://identitytoolkit.googleapis.com/v1/projects/${sa.project_id}/accounts:lookup`, {
        method: 'POST', headers: { Authorization: `Bearer ${tk}`, 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: [email] })
      });
      const lj = await lr.json();
      const exists = !!(lj.users && lj.users.length);
      if ((purpose === 'reset' || purpose === 'delete') && !exists) return res.status(404).json({ error: 'Không tìm thấy tài khoản với email này' });
      if (purpose === 'register' && exists) return res.status(400).json({ error: 'Email này đã có tài khoản! Hãy đăng nhập.' });

      const code = String(crypto.randomInt(100000, 1000000));
      const exp = Date.now() + 10 * 60 * 1000;
      const sig = crypto.createHmac('sha256', secret).update(`${email}|${purpose}|${code}|${exp}`).digest('hex');
      await sendMailOtp(email, code, purpose);
      return res.json({ ok: true, challenge: `${exp}.${sig}` });
    }

    const code = String(body.code || '').replace(/\D/g, '');
    const [exp, sig] = String(body.challenge || '').split('.');
    if (code.length !== 6 || !exp || !sig || Date.now() > Number(exp)) {
      return res.status(400).json({ error: 'Mã xác nhận không hợp lệ hoặc đã hết hạn' });
    }
    const expect = crypto.createHmac('sha256', secret).update(`${email}|${purpose}|${code}|${exp}`).digest('hex');
    if (sig.length !== expect.length || !crypto.timingSafeEqual(Buffer.from(sig), Buffer.from(expect))) {
      return res.status(400).json({ error: 'Mã 6 số không chính xác' });
    }

    const tk = await getAccessToken(sa);
    const lr = await fetch(`https://identitytoolkit.googleapis.com/v1/projects/${sa.project_id}/accounts:lookup`, {
      method: 'POST', headers: { Authorization: `Bearer ${tk}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: [email] })
    });
    const lj = await lr.json();
    let uid = lj.users && lj.users[0] && lj.users[0].localId;

    if (body.action === 'verify-otp') return res.json({ ok: true });

    if (body.action === 'verify-register') {
      if (uid) return res.status(400).json({ error: 'Email này đã tồn tại trên hệ thống' });
      const password = String(body.password || '');
      const displayName = String(body.displayName || '').trim();
      if (password.length < 8) return res.status(400).json({ error: 'Mật khẩu tối thiểu 8 ký tự' });
      const cr = await fetch(`https://identitytoolkit.googleapis.com/v1/projects/${sa.project_id}/accounts`, {
        method: 'POST', headers: { Authorization: `Bearer ${tk}`, 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password, displayName, emailVerified: true })
      });
      const cj = await cr.json();
      if (!cr.ok) throw new Error(cj.error?.message || 'Không tạo được tài khoản');
      return res.json({ ok: true, customToken: makeCustomToken(sa, cj.localId) });
    }

    if (body.action === 'verify-login') {
      const wasExisting = !!uid;
      if (!uid) {
        const cr = await fetch(`https://identitytoolkit.googleapis.com/v1/projects/${sa.project_id}/accounts`, {
          method: 'POST', headers: { Authorization: `Bearer ${tk}`, 'Content-Type': 'application/json' },
          body: JSON.stringify({ email, emailVerified: true })
        });
        const cj = await cr.json();
        if (!cr.ok) throw new Error(cj.error?.message || 'Không tạo được tài khoản');
        uid = cj.localId;
      }
      return res.json({ ok: true, isNewUser: !wasExisting, customToken: makeCustomToken(sa, uid) });
    }

    if (body.action === 'verify-reset') {
      const newPassword = String(body.newPassword || '');
      if (newPassword.length < 8) return res.status(400).json({ error: 'Mật khẩu mới tối thiểu 8 ký tự' });
      if (!uid) return res.status(404).json({ error: 'Không tìm thấy tài khoản' });
      const ur = await fetch(`https://identitytoolkit.googleapis.com/v1/projects/${sa.project_id}/accounts:update`, {
        method: 'POST', headers: { Authorization: `Bearer ${tk}`, 'Content-Type': 'application/json' },
        body: JSON.stringify({ localId: uid, password: newPassword })
      });
      const uj = await ur.json();
      if (!ur.ok) throw new Error(uj.error?.message || 'Không đổi được mật khẩu');
      return res.json({ ok: true, customToken: makeCustomToken(sa, uid) });
    }

    if (body.action === 'verify-delete') {
      if (!uid) return res.status(404).json({ error: 'Không tìm thấy tài khoản để xóa' });
      const dbBase = `https://fir-s-schatting-default-rtdb.asia-southeast1.firebasedatabase.app/social`;
      const frSnap = await fetch(`${dbBase}/friends/${uid}.json?access_token=${tk}`).then(r => r.json()).catch(() => null);
      const friendIds = frSnap && typeof frSnap === 'object' ? Object.keys(frSnap) : [];
      await Promise.all([
        fetch(`${dbBase}/users/${uid}.json?access_token=${tk}`, { method: 'DELETE' }),
        fetch(`${dbBase}/friends/${uid}.json?access_token=${tk}`, { method: 'DELETE' }),
        fetch(`${dbBase}/friendReqs/${uid}.json?access_token=${tk}`, { method: 'DELETE' }),
        fetch(`${dbBase}/litchat/profiles/${uid}.json?access_token=${tk}`, { method: 'DELETE' }),
        ...friendIds.map(fid => fetch(`${dbBase}/friends/${fid}/${uid}.json?access_token=${tk}`, { method: 'DELETE' }))
      ]).catch(() => {});
      const dr = await fetch(`https://identitytoolkit.googleapis.com/v1/projects/${sa.project_id}/accounts:delete`, {
        method: 'POST', headers: { Authorization: `Bearer ${tk}`, 'Content-Type': 'application/json' },
        body: JSON.stringify({ localId: uid })
      });
      const dj = await dr.json();
      if (!dr.ok) throw new Error(dj.error?.message || 'Không thể xóa tài khoản');
      return res.json({ ok: true });
    }
    return res.status(400).json({ error: 'Invalid action' });
  } catch (err) {
    return res.status(500).json({ error: err.message || 'Server error' });
  }
};