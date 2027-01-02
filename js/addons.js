/* ================== 1. PWA INSTALL & NOTIFICATION ================== */
window._pwaPrompt = null;
const isStandalonePwa = () => window.matchMedia('(display-mode: standalone)').matches || window.navigator.standalone === true;

if ('serviceWorker' in navigator && location.protocol !== 'file:') {
  navigator.serviceWorker.register('/sw.js').then(reg => {
    const promptUpdate = sw => {
      if (!sw || $('swUpdateToast')) return;
      const bar = el('div', 'fixed top-16 left-1/2 -translate-x-1/2 z-[9995] px-4 py-2 rounded-full bg-blue-600 text-white text-xs font-bold shadow-2xl flex items-center gap-2.5 cursor-pointer border border-white/20');
      bar.id = 'swUpdateToast';
      bar.innerHTML = '<span>✨ S-Chat có bản cập nhật mới</span><span class="px-2 py-0.5 rounded-full bg-white text-blue-700 font-extrabold">Tải lại</span>';
      bar.onclick = () => { sw.postMessage('SKIP_WAITING'); };
      document.body.append(bar);
    };
    if (reg.waiting) promptUpdate(reg.waiting);
    reg.addEventListener('updatefound', () => {
      const nw = reg.installing;
      nw?.addEventListener('statechange', () => {
        if (nw.state === 'installed' && navigator.serviceWorker.controller) promptUpdate(nw);
      });
    });
  }).catch(() => {});
  let _swReloaded = false;
  navigator.serviceWorker.addEventListener('controllerchange', () => {
    if (!_swReloaded) { _swReloaded = true; location.reload(); }
  });
}

window.addEventListener('beforeinstallprompt', e => {
  e.preventDefault();
  window._pwaPrompt = e;
  syncPwaButtons();
});

window.addEventListener('appinstalled', () => {
  window._pwaPrompt = null;
  localStorage.setItem('pwaInstalled', '1');
  syncPwaButtons();
  showToast('🎉 Đã thêm S-Chat Social vào màn hình chính thành công!', 'emerald');
  if ('Notification' in window && Notification.permission === 'granted') {
    new Notification('S-Chat Social đã được cài đặt!', { body: 'Bạn có thể mở ứng dụng trực tiếp từ màn hình chính.', icon: '/LOGO%20S-CHATTING.png' });
  }
});

function syncPwaButtons() {
  const installed = isStandalonePwa() || localStorage.getItem('pwaInstalled') === '1';
  document.querySelectorAll('.pwa-trigger-lbl').forEach(n => {
    n.textContent = isStandalonePwa() ? 'Đang dùng bản App' : (installed ? 'Đã thêm vào MH chính' : 'Cài đặt App');
  });
  if ($('accPwaStatus')) $('accPwaStatus').classList.toggle('hidden', !installed);
}

function triggerPwaInstall() {
  if (isStandalonePwa()) return showToast('✓ Bạn đang sử dụng ứng dụng S-Chat đã thêm vào màn hình chính!', 'emerald');
  if (window._pwaPrompt) {
    window._pwaPrompt.prompt();
    window._pwaPrompt.userChoice.then(res => {
      if (res.outcome === 'accepted') showToast('Đang cài đặt S-Chat vào thiết bị...', 'blue');
      window._pwaPrompt = null;
    }).catch(() => {});
    return;
  }
  const isIOS = /iPad|iPhone|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  const isAndroid = /Android/i.test(navigator.userAgent);
  openPwaGuideModal(isIOS ? 'ios' : (isAndroid ? 'android' : 'pc'));
}

function openPwaGuideModal(os) {
  $('pwaGuideModal')?.remove();
  const ov = el('div', 'fixed inset-0 z-[120] bg-black/80 backdrop-blur-sm flex items-center justify-center p-4');
  ov.id = 'pwaGuideModal';
  const card = el('div', 'glass-card w-full max-w-sm p-5 space-y-4 relative shadow-2xl');
  card.style.animation = 'popIn .18s var(--ux-spring)';

  let stepsHtml = '', arrowHtml = '';
  if (os === 'ios') {
    stepsHtml = `
      <div class="text-xs text-gray-300 space-y-2.5 leading-relaxed">
        <div class="flex gap-2.5 items-start"><span class="w-5 h-5 rounded-full bg-blue-600 text-white text-[11px] font-bold flex items-center justify-center shrink-0">1</span><span>Nhấn nút <b>⋯ (3 chấm)</b> ở <b>góc dưới bên phải</b> trình duyệt Safari (theo mũi tên chỉ).</span></div>
        <div class="flex gap-2.5 items-start"><span class="w-5 h-5 rounded-full bg-blue-600 text-white text-[11px] font-bold flex items-center justify-center shrink-0">2</span><span>Chọn <b>Chia sẻ <i class="fas fa-share-square"></i></b> (hoặc vuốt lên chọn <b>Thêm vào MH chính</b>).</span></div>
        <div class="flex gap-2.5 items-start"><span class="w-5 h-5 rounded-full bg-blue-600 text-white text-[11px] font-bold flex items-center justify-center shrink-0">3</span><span>Bấm <b>Thêm</b> ở góc trên để hoàn tất cài đặt.</span></div>
      </div>`;
    arrowHtml = `<div class="pwa-float-arrow pwa-arrow-br"><span>Bấm ⋯ ở đây</span><i class="fas fa-arrow-down text-2xl"></i></div>`;
  } else if (os === 'android') {
    stepsHtml = `
      <div class="text-xs text-gray-300 space-y-2.5 leading-relaxed">
        <div class="flex gap-2.5 items-start"><span class="w-5 h-5 rounded-full bg-blue-600 text-white text-[11px] font-bold flex items-center justify-center shrink-0">1</span><span>Nhấn nút <b>⋮ (3 chấm)</b> ở <b>góc trên bên phải</b> trình duyệt Chrome (theo mũi tên chỉ).</span></div>
        <div class="flex gap-2.5 items-start"><span class="w-5 h-5 rounded-full bg-blue-600 text-white text-[11px] font-bold flex items-center justify-center shrink-0">2</span><span>Chọn <b>Thêm vào màn hình chính</b> hoặc <b>Cài đặt ứng dụng</b>.</span></div>
        <div class="flex gap-2.5 items-start"><span class="w-5 h-5 rounded-full bg-blue-600 text-white text-[11px] font-bold flex items-center justify-center shrink-0">3</span><span>Nhấn <b>Cài đặt</b> để thêm biểu tượng S-Chat.</span></div>
      </div>`;
    arrowHtml = `<div class="pwa-float-arrow pwa-arrow-tr"><span>Bấm ⋮ ở đây</span><i class="fas fa-arrow-up text-2xl"></i></div>`;
  } else {
    stepsHtml = `
      <div class="text-xs text-gray-300 space-y-2 leading-relaxed">
        <p>Trên máy tính Chrome / Edge / Cốc Cốc, hãy nhấn biểu tượng <b>Cài đặt (🖥️↓)</b> ở cuối thanh địa chỉ URL phía trên để cài trực tiếp thành ứng dụng.</p>
      </div>`;
  }

  card.innerHTML = `
    <div class="flex items-center justify-between border-b border-white/10 pb-2.5">
      <div class="flex items-center gap-2.5"><img src="LOGO%20S-CHATTING.png" class="w-8 h-8 rounded-lg"><h3 class="font-extrabold text-base">Thêm vào màn hình chính</h3></div>
      <button type="button" onclick="$('pwaGuideModal').remove()" class="w-8 h-8 rounded-full bg-[#242526] text-gray-300 text-sm">✕</button>
    </div>
    ${stepsHtml}
    <button type="button" onclick="$('pwaGuideModal').remove()" class="w-full py-2.5 rounded-xl bg-blue-600 hover:bg-blue-500 text-white font-bold text-sm">Đã hiểu</button>`;
  ov.innerHTML += arrowHtml;
  ov.prepend(card);
  ov.onclick = e => { if (e.target === ov) ov.remove(); };
  document.body.append(ov);
}
setTimeout(syncPwaButtons, 200);

/* ================== 2. NOTIFICATION PERMISSION & RINGTONES ================== */
const RINGTONES = [
  { id: 'default', name: 'Mặc định (Ting nhẹ)', desc: 'Âm báo tiêu chuẩn cho mọi người', notes: [[880, 0, 0.12], [1174, 0.13, 0.18]] },
  { id: 'important', name: 'Quan trọng (Chuông vang)', desc: 'Chuông 3 hồi rõ ràng, dễ chú ý', notes: [[1046, 0, 0.1], [1318, 0.11, 0.1], [1568, 0.22, 0.22], [1046, 0.48, 0.1], [1568, 0.6, 0.25]] },
  { id: 'crystal', name: 'Pha lê trong trẻo', desc: 'Giai điệu nhẹ nhàng nhiều nốt', notes: [[523, 0, 0.09], [659, 0.08, 0.09], [784, 0.16, 0.09], [1046, 0.24, 0.24]] },
  { id: 'chime', name: 'Chuông gió', desc: 'Âm thanh êm dịu, thư giãn', notes: [[987, 0, 0.18], [784, 0.18, 0.25]] },
  { id: 'vip', name: 'Nhịp VIP (Trầm ấm)', desc: 'Hai tiếng gõ trầm ấm đặc biệt', notes: [[440, 0, 0.12], [554, 0.14, 0.18], [659, 0.3, 0.22]] },
  { id: 'retro', name: 'Cổ điển', desc: 'Chuông tin nhắn 8-bit vui tai', notes: [[587, 0, 0.08], [880, 0.09, 0.08], [1174, 0.18, 0.16]] },
  { id: 'silent', name: 'Im lặng', desc: 'Tắt âm thanh chuông với người này', notes: [] }
];
let userRingtones = JSON.parse(localStorage.getItem('userRingtones') || '{}');
let defaultRingtone = localStorage.getItem('defaultRingtone') || 'default';
let _audioCtx = null, _audioUnlocked = false;
function unlockWebAudio() {
  try {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    if (!_audioCtx) _audioCtx = new AC();
    if (_audioCtx.state === 'suspended') _audioCtx.resume().catch(() => {});
    if (!_audioUnlocked) {
      const buf = _audioCtx.createBuffer(1, 1, 22050);
      const src = _audioCtx.createBufferSource();
      src.buffer = buf; src.connect(_audioCtx.destination); src.start(0);
      _audioUnlocked = true;
    }
  } catch (_) {}
}
['touchstart', 'touchend', 'pointerdown', 'click', 'keydown'].forEach(ev => {
  document.addEventListener(ev, unlockWebAudio, { passive: true });
});

function playRingtoneId(id) {
  const rt = RINGTONES.find(r => r.id === id) || RINGTONES[0];
  if (!rt.notes.length) return;
  try {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    if (!_audioCtx) _audioCtx = new AC();
    const run = () => {
      const t0 = _audioCtx.currentTime;
      rt.notes.forEach(([freq, delay, dur]) => {
        const osc = _audioCtx.createOscillator(), gain = _audioCtx.createGain();
        osc.type = id === 'retro' ? 'square' : 'sine';
        osc.frequency.setValueAtTime(freq, t0 + delay);
        gain.gain.setValueAtTime(0.001, t0 + delay);
        gain.gain.exponentialRampToValueAtTime(0.28, t0 + delay + 0.02);
        gain.gain.exponentialRampToValueAtTime(0.001, t0 + delay + dur);
        osc.connect(gain); gain.connect(_audioCtx.destination);
        osc.start(t0 + delay); osc.stop(t0 + delay + dur + 0.02);
      });
    };
    if (_audioCtx.state === 'suspended') _audioCtx.resume().then(run).catch(() => {});
    else run();
  } catch (_) {}
}
function getRingtoneFor(uid) {
  return (uid && userRingtones[uid]) || (uid && users[me?.uid]?.ringtones?.[uid]) || defaultRingtone || 'default';
}
function playRingtoneFor(uid) {
  playRingtoneId(getRingtoneFor(uid));
}

function showInitialNotifModal() {
  if ($('onboardingModal') && !$('onboardingModal').classList.contains('hidden')) return;
  if (!('Notification' in window) || Notification.permission !== 'default' || sessionStorage.getItem('askedNotifOnce')) return;
  sessionStorage.setItem('askedNotifOnce', '1');
  $('notifAskModal')?.remove();
  const ov = el('div', 'fixed inset-0 z-[115] bg-black/75 backdrop-blur-sm flex items-center justify-center p-4');
  ov.id = 'notifAskModal';
  ov.innerHTML = `
    <div class="glass-card w-full max-w-sm p-5 text-center space-y-4 shadow-2xl" style="animation:popIn .18s var(--ux-spring)">
      <div class="w-14 h-14 mx-auto rounded-full bg-blue-600/20 text-blue-400 flex items-center justify-center text-2xl"><i class="fas fa-bell"></i></div>
      <div class="space-y-1">
        <h3 class="font-extrabold text-lg">Cho phép thông báo & chuông?</h3>
        <p class="text-xs text-gray-400 leading-relaxed">Nhận thông báo tin nhắn mới, lời mời kết bạn và phát nhạc chuông riêng cho người quan trọng.</p>
      </div>
      <div class="flex gap-2">
        <button type="button" onclick="$('notifAskModal').remove()" class="flex-1 py-2.5 rounded-xl bg-[#242526] text-gray-300 text-xs font-bold">Để sau</button>
        <button type="button" id="allowNotifNowBtn" class="flex-1 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-500 text-white text-xs font-bold">Cho phép</button>
      </div>
    </div>`;
  document.body.append(ov);
  $('allowNotifNowBtn').onclick = async () => {
    playRingtoneId(defaultRingtone);
    ov.remove();
    await enableBrowserNotifs();
  };
}

function openRingtoneModal(targetUid = null) {
  $('ringtoneModal')?.remove();
  const isGlobal = !targetUid;
  const isGrp = !isGlobal && String(targetUid).startsWith('g_');
  const peerName = isGlobal ? 'Mặc định (Tất cả mọi người)' : (isGrp ? (groups[targetUid.slice(2)]?.name || 'Nhóm chat') : (users[targetUid]?.name || 'Người dùng'));
  let cur = isGlobal ? defaultRingtone : getRingtoneFor(targetUid);

  const ov = el('div', 'fixed inset-0 z-[105] bg-black/75 backdrop-blur-sm flex items-center justify-center p-3');
  ov.id = 'ringtoneModal';
  const card = el('div', 'glass-card w-full max-w-md overflow-hidden shadow-2xl');
  card.style.animation = 'popIn .18s var(--ux-spring)';
  const hd = el('div', 'px-4 py-3.5 border-b border-white/10 flex items-center justify-between');
  hd.append(el('span', 'w-8'), el('h3', 'font-extrabold text-base truncate', '🔔 Nhạc chuông: ' + peerName), (() => { const x = el('button', 'w-8 h-8 rounded-full bg-[#242526] text-gray-300 text-sm', '✕'); x.onclick = () => ov.remove(); return x; })());

  const list = el('div', 'p-3 space-y-1.5 max-h-[60vh] overflow-y-auto no-scrollbar');
  const draw = () => {
    list.replaceChildren();
    RINGTONES.forEach(rt => {
      const on = cur === rt.id;
      const row = el('div', `flex items-center justify-between gap-2 p-2.5 rounded-xl border cursor-pointer ${on ? 'bg-blue-600/15 border-blue-500/50' : 'bg-[#242526] border-white/10 hover:bg-white/5'}`);
      const l = el('div', 'min-w-0 flex-1');
      l.append(el('div', 'text-sm font-bold', rt.name), el('div', 'text-[11px] text-gray-400', rt.desc));
      const r = el('div', 'flex items-center gap-2 shrink-0');
      const playB = el('button', 'w-8 h-8 rounded-full bg-white/10 hover:bg-blue-600 text-xs flex items-center justify-center'); playB.innerHTML = '<i class="fas fa-volume-up"></i>';
      playB.type = 'button';
      playB.onclick = e => { e.stopPropagation(); playRingtoneId(rt.id); };
      r.append(playB, el('span', `w-5 h-5 rounded-full border-2 flex items-center justify-center text-[10px] ${on ? 'border-blue-500 text-blue-400' : 'border-gray-500'}`, on ? '●' : ''));
      row.append(l, r);
      row.onclick = () => { cur = rt.id; playRingtoneId(rt.id); draw(); };
      list.append(row);
    });
  };
  draw();

  const ft = el('div', 'p-3 border-t border-white/10 flex gap-2');
  const rst = el('button', 'px-4 py-2.5 rounded-xl bg-[#242526] text-xs font-bold text-gray-300', isGlobal ? 'Hủy' : 'Về mặc định');
  rst.onclick = async () => {
    if (!isGlobal) {
      delete userRingtones[targetUid];
      localStorage.setItem('userRingtones', JSON.stringify(userRingtones));
      if (me) await root.child(`users/${me.uid}/ringtones/${targetUid}`).remove().catch(() => {});
      showToast('Đã đặt lại nhạc chuông mặc định cho ' + peerName);
    }
    ov.remove();
  };
  const sv = el('button', 'flex-1 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-500 text-white font-bold text-sm', 'Lưu nhạc chuông');
  sv.onclick = async () => {
    if (isGlobal) {
      defaultRingtone = cur;
      localStorage.setItem('defaultRingtone', cur);
    } else {
      userRingtones[targetUid] = cur;
      localStorage.setItem('userRingtones', JSON.stringify(userRingtones));
      if (me) await root.child(`users/${me.uid}/ringtones/${targetUid}`).set(cur).catch(() => {});
    }
    ov.remove();
    showToast('Đã lưu nhạc chuông cho ' + peerName, 'emerald');
    if (viewMode === 'settings') renderSettingsBody();
  };
  ft.append(rst, sv);
  card.append(hd, list, ft); ov.append(card);
  ov.onclick = e => { if (e.target === ov) ov.remove(); };
  document.body.append(ov);
}

/* ================== 3. CHAT THEMES (MESSENGER STYLE + LIVE PREVIEW) ================== */
const CHAT_THEMES = [
  { id: 'default', name: 'Mặc định', sub: 'Màu cơ bản S-Chat', icon: '#1877F2', accent: '#2D88FF', accentLight: '#1877F2', headBg: '#18191B', headBgLight: '#FFFFFF', headInk: '#E4E6EB', headInkLight: '#1C1E21', footBg: '#18191B', footBgLight: '#FFFFFF', inpBg: '#242526', inpBgLight: '#F0F2F5', bg: '#101113', bgLight: '#F8F9FA', me: '#1877F2', meTxt: '#ffffff', peer: '#242526', peerTxt: '#e4e6eb', peerLight: '#e4e6eb', peerLightTxt: '#1c1e21', timeInk: '#9ca3af', timeInkLight: '#65676b', emoji: '👍' },
  { id: 'ocean', name: 'Đại dương', sub: 'Xanh biển dịu mắt', icon: 'linear-gradient(135deg,#0284c7,#06b6d4)', accent: '#38bdf8', accentLight: '#0284c7', headBg: '#082f49', headBgLight: '#e0f2fe', headInk: '#f0f9ff', headInkLight: '#0c4a6e', footBg: '#0c4a6e', footBgLight: '#bae6fd', inpBg: 'rgba(255,255,255,.12)', inpBgLight: 'rgba(255,255,255,.78)', bg: 'radial-gradient(circle at 20% 20%,rgba(56,189,248,.16),transparent 42%),linear-gradient(180deg,#082f49,#0c4a6e)', bgLight: 'radial-gradient(circle at 20% 20%,rgba(255,255,255,.75),transparent 42%),linear-gradient(180deg,#e0f2fe,#bae6fd)', me: '#0284c7', meTxt: '#ffffff', peer: '#164e63', peerTxt: '#ecfeff', peerLight: '#ffffff', peerLightTxt: '#0c4a6e', timeInk: '#bae6fd', timeInkLight: '#0369a1', emoji: '🐳' },
  { id: 'love', name: 'Tình yêu', sub: 'Hồng phấn ấm áp', icon: 'linear-gradient(135deg,#f43f5e,#fb7185)', accent: '#fb7185', accentLight: '#e11d48', headBg: '#4c0519', headBgLight: '#ffe4e6', headInk: '#fff1f2', headInkLight: '#881337', footBg: '#881337', footBgLight: '#fecdd3', inpBg: 'rgba(255,255,255,.14)', inpBgLight: 'rgba(255,255,255,.82)', bg: 'radial-gradient(circle at 75% 25%,rgba(251,113,133,.18),transparent 45%),linear-gradient(180deg,#4c0519,#881337)', bgLight: 'radial-gradient(circle at 75% 25%,rgba(255,255,255,.72),transparent 45%),linear-gradient(180deg,#ffe4e6 0%,#fdf2f8 55%,#fecdd3 100%)', me: '#e11d48', meTxt: '#ffffff', peer: '#5b1433', peerTxt: '#fff1f2', peerLight: '#ffffff', peerLightTxt: '#4c0519', timeInk: '#fda4af', timeInkLight: '#9f1239', emoji: '💗' },
  { id: 'leaf', name: 'Tán lá & Đồng quê', sub: 'Xanh lá thiên nhiên', icon: 'linear-gradient(135deg,#16a34a,#65a30d)', accent: '#4ade80', accentLight: '#3f6212', headBg: '#14331d', headBgLight: '#eef4e6', headInk: '#f0fdf4', headInkLight: '#1f2d16', footBg: '#1a2e05', footBgLight: '#c7d8a8', inpBg: 'rgba(255,255,255,.12)', inpBgLight: 'rgba(255,255,255,.8)', bg: 'radial-gradient(circle at 80% 80%,rgba(101,163,13,.18),transparent 45%),linear-gradient(180deg,#14331d,#1a2e05)', bgLight: 'radial-gradient(circle at 50% 35%,rgba(255,255,255,.65),transparent 48%),linear-gradient(180deg,#f5dce2 0%,#eef3e4 55%,#b8cf93 100%)', me: '#3f5a2c', meTxt: '#ffffff', peer: '#233827', peerTxt: '#f0fdf4', peerLight: '#ffffff', peerLightTxt: '#1f2d16', timeInk: '#bbf7d0', timeInkLight: '#365314', emoji: '🌿' },
  { id: 'sky', name: 'Bầu trời', sub: 'Mây xanh thoáng đãng', icon: 'linear-gradient(135deg,#38bdf8,#60a5fa)', accent: '#60a5fa', accentLight: '#0284c7', headBg: '#0c2d48', headBgLight: '#dbeafe', headInk: '#f0f9ff', headInkLight: '#0f172a', footBg: '#172554', footBgLight: '#bfdbfe', inpBg: 'rgba(255,255,255,.13)', inpBgLight: 'rgba(255,255,255,.85)', bg: 'radial-gradient(circle at 80% 18%,rgba(56,189,248,.2),transparent 40%),linear-gradient(180deg,#0c2d48,#172554)', bgLight: 'radial-gradient(circle at 80% 18%,rgba(255,255,255,.85),transparent 38%),linear-gradient(180deg,#dbeafe 0%,#eff6ff 55%,#bfdbfe 100%)', me: '#0284c7', meTxt: '#ffffff', peer: '#1e293b', peerTxt: '#f0f9ff', peerLight: '#ffffff', peerLightTxt: '#0f172a', timeInk: '#93c5fd', timeInkLight: '#1e40af', emoji: '☁️' },
  { id: 'coffee', name: 'Cà phê', sub: 'Nâu trầm ấm cúng', icon: 'linear-gradient(135deg,#92400e,#d97706)', accent: '#f59e0b', accentLight: '#92400e', headBg: '#291d14', headBgLight: '#fef3c7', headInk: '#fef3c7', headInkLight: '#451a03', footBg: '#3b200c', footBgLight: '#fde68a', inpBg: 'rgba(255,255,255,.12)', inpBgLight: 'rgba(255,255,255,.8)', bg: 'linear-gradient(180deg,#291d14,#3b200c)', bgLight: 'linear-gradient(180deg,#fffbeb,#fde68a)', me: '#b45309', meTxt: '#ffffff', peer: '#3f2e21', peerTxt: '#fef3c7', peerLight: '#ffffff', peerLightTxt: '#451a03', timeInk: '#fcd34d', timeInkLight: '#92400e', emoji: '☕' },
  { id: 'lofi', name: 'Lo-Fi Hoài niệm', sub: 'Hoàng hôn chill', icon: 'linear-gradient(135deg,#f97316,#db2777)', accent: '#f472b6', accentLight: '#be185d', headBg: '#2e1065', headBgLight: '#ffedd5', headInk: '#fdf2f8', headInkLight: '#4c1d95', footBg: '#500724', footBgLight: '#fbcfe8', inpBg: 'rgba(255,255,255,.13)', inpBgLight: 'rgba(255,255,255,.8)', bg: 'linear-gradient(180deg,#2e1065,#4c1d95,#701a45)', bgLight: 'linear-gradient(180deg,#ffedd5,#fce7f3,#fbcfe8)', me: '#db2777', meTxt: '#ffffff', peer: '#3b2369', peerTxt: '#fdf2f8', peerLight: '#ffffff', peerLightTxt: '#4c1d95', timeInk: '#f9a8d4', timeInkLight: '#9d174d', emoji: '🎧' },
  { id: 'sunset', name: 'Chân trời mới', sub: 'Cam vàng rực rỡ', icon: 'linear-gradient(135deg,#ea580c,#facc15)', accent: '#fb923c', accentLight: '#ea580c', headBg: '#431407', headBgLight: '#ffedd5', headInk: '#fff7ed', headInkLight: '#7c2d12', footBg: '#7c2d12', footBgLight: '#fed7aa', inpBg: 'rgba(255,255,255,.12)', inpBgLight: 'rgba(255,255,255,.82)', bg: 'linear-gradient(180deg,#431407,#7c2d12)', bgLight: 'linear-gradient(180deg,#ffedd5,#fef08a)', me: '#ea580c', meTxt: '#ffffff', peer: '#54220a', peerTxt: '#fff7ed', peerLight: '#ffffff', peerLightTxt: '#7c2d12', timeInk: '#fdba74', timeInkLight: '#c2410c', emoji: '🌅' },
  { id: 'grid', name: 'Giấy kẻ ô vuông', sub: 'Phong cách sổ tay', icon: '#64748b', accent: '#94a3b8', accentLight: '#0f172a', headBg: '#1e293b', headBgLight: '#f1f5f9', headInk: '#f8fafc', headInkLight: '#0f172a', footBg: '#1e293b', footBgLight: '#e2e8f0', inpBg: 'rgba(255,255,255,.1)', inpBgLight: '#ffffff', bg: '#1e293b radial-gradient(rgba(255,255,255,.12) 1px,transparent 1px) 0 0/18px 18px', bgLight: '#f8fafc radial-gradient(#cbd5e1 1px,transparent 1px) 0 0/18px 18px', me: '#334155', meTxt: '#ffffff', peer: '#273549', peerTxt: '#f8fafc', peerLight: '#ffffff', peerLightTxt: '#0f172a', timeInk: '#94a3b8', timeInkLight: '#475569', emoji: '📝' },
  { id: 'kiwi', name: 'Kiwi Tươi mát', sub: 'Xanh chanh nổi bật', icon: '#65a30d', accent: '#a3e635', accentLight: '#4d7c0f', headBg: '#1a2e05', headBgLight: '#ecfccb', headInk: '#f7fee7', headInkLight: '#1a2e05', footBg: '#365314', footBgLight: '#d9f99d', inpBg: 'rgba(255,255,255,.12)', inpBgLight: 'rgba(255,255,255,.82)', bg: 'linear-gradient(180deg,#1a2e05,#365314)', bgLight: 'linear-gradient(180deg,#f7fee7,#d9f99d)', me: '#4d7c0f', meTxt: '#ffffff', peer: '#263a13', peerTxt: '#f7fee7', peerLight: '#ffffff', peerLightTxt: '#1a2e05', timeInk: '#bef264', timeInkLight: '#3f6212', emoji: '🥝' },
  { id: 'honey', name: 'Mật ong', sub: 'Vàng ngọt ngào', icon: '#eab308', accent: '#facc15', accentLight: '#b45309', headBg: '#422006', headBgLight: '#fef9c3', headInk: '#fefce8', headInkLight: '#713f12', footBg: '#713f12', footBgLight: '#fef08a', inpBg: 'rgba(255,255,255,.12)', inpBgLight: 'rgba(255,255,255,.85)', bg: 'linear-gradient(180deg,#422006,#713f12)', bgLight: 'linear-gradient(180deg,#fefce8,#fde047)', me: '#ca8a04', meTxt: '#ffffff', peer: '#54330c', peerTxt: '#fefce8', peerLight: '#ffffff', peerLightTxt: '#713f12', timeInk: '#fde047', timeInkLight: '#854d0e', emoji: '🍯' },
  { id: 'rose', name: 'Hoa hồng', sub: 'Đỏ rực cá tính', icon: '#ef4444', accent: '#f87171', accentLight: '#dc2626', headBg: '#450a0a', headBgLight: '#fee2e2', headInk: '#fef2f2', headInkLight: '#7f1d1d', footBg: '#7f1d1d', footBgLight: '#fecaca', inpBg: 'rgba(255,255,255,.12)', inpBgLight: 'rgba(255,255,255,.82)', bg: 'linear-gradient(180deg,#450a0a,#7f1d1d)', bgLight: 'linear-gradient(180deg,#fef2f2,#fecaca)', me: '#dc2626', meTxt: '#ffffff', peer: '#5c1414', peerTxt: '#fef2f2', peerLight: '#ffffff', peerLightTxt: '#7f1d1d', timeInk: '#fca5a5', timeInkLight: '#b91c1c', emoji: '🌹' },
  { id: 'lavender', name: 'Oải hương', sub: 'Nhẹ nhàng thanh lịch', icon: '#818cf8', accent: '#a5b4fc', accentLight: '#4f46e5', headBg: '#1e1b4b', headBgLight: '#e0e7ff', headInk: '#eef2ff', headInkLight: '#312e81', footBg: '#312e81', footBgLight: '#c7d2fe', inpBg: 'rgba(255,255,255,.13)', inpBgLight: 'rgba(255,255,255,.84)', bg: 'linear-gradient(180deg,#1e1b4b,#312e81)', bgLight: 'linear-gradient(180deg,#eef2ff,#c7d2fe)', me: '#4f46e5', meTxt: '#ffffff', peer: '#2b2868', peerTxt: '#eef2ff', peerLight: '#ffffff', peerLightTxt: '#312e81', timeInk: '#c7d2fe', timeInkLight: '#4338ca', emoji: '💐' },
  { id: 'candy', name: 'Kẹo ngọt', sub: 'Xanh hồng pastel', icon: 'linear-gradient(135deg,#38bdf8,#f472b6)', accent: '#f472b6', accentLight: '#0284c7', headBg: '#164e63', headBgLight: '#e0f2fe', headInk: '#ffffff', headInkLight: '#0f172a', footBg: '#831843', footBgLight: '#fce7f3', inpBg: 'rgba(255,255,255,.15)', inpBgLight: 'rgba(255,255,255,.86)', bg: 'linear-gradient(180deg,#164e63,#831843)', bgLight: 'linear-gradient(180deg,#e0f2fe,#fce7f3)', me: '#0284c7', meTxt: '#ffffff', peer: '#374151', peerTxt: '#ffffff', peerLight: '#ffffff', peerLightTxt: '#1f2937', timeInk: '#f9a8d4', timeInkLight: '#6b7280', emoji: '🍭' },
  { id: 'classic', name: 'Cổ điển', sub: 'Xanh Facebook truyền thống', icon: '#0084ff', accent: '#38bdf8', accentLight: '#0084ff', headBg: '#18191B', headBgLight: '#FFFFFF', headInk: '#E4E6EB', headInkLight: '#1C1E21', footBg: '#18191B', footBgLight: '#FFFFFF', inpBg: '#242526', inpBgLight: '#F0F2F5', bg: '#0f172a', bgLight: '#ffffff', me: '#0084ff', meTxt: '#ffffff', peer: '#27272a', peerTxt: '#f4f4f5', peerLight: '#f0f0f0', peerLightTxt: '#111827', timeInk: '#9ca3af', timeInkLight: '#65676b', emoji: '👍' },
  { id: 'mono', name: 'Tối giản Đen Trắng', sub: 'Thanh lịch, không phân tâm', icon: '#52525b', accent: '#a1a1aa', accentLight: '#27272a', headBg: '#09090b', headBgLight: '#f4f4f5', headInk: '#fafafa', headInkLight: '#18181b', footBg: '#09090b', footBgLight: '#e4e4e7', inpBg: '#18181b', inpBgLight: '#ffffff', bg: '#09090b', bgLight: '#f4f4f5', me: '#52525b', meTxt: '#ffffff', peer: '#27272a', peerTxt: '#fafafa', peerLight: '#ffffff', peerLightTxt: '#18181b', timeInk: '#a1a1aa', timeInkLight: '#52525b', emoji: '🖤' }
];

async function saveRoomConfig(key, roomKey, opts, patch, noticeText) {
  const boxObj = boxes[key];
  const fullObj = (window._fullChatBox && window._fullChatBox.key === key) ? window._fullChatBox : null;
  let cache = {};
  try { cache = JSON.parse(localStorage.getItem('schatMeta_' + roomKey) || '{}'); } catch (_) {}
  localStorage.setItem('schatMeta_' + roomKey, JSON.stringify({ ...cache, ...patch, at: Date.now() }));
  if (me) {
    await root.child(`users/${me.uid}/chatSettings/${roomKey}`).update({ ...patch, at: TS });
  }
  const msgRef = opts.isGroup ? root.child(`groups/${opts.gid}/messages`) : root.child(`chats/${roomKey.replace(/^g_/, '')}`);
  await msgRef.push({ uid: me.uid, sysType: 'chatMeta', ...patch, text: noticeText, at: TS });
  [boxObj, fullObj].filter(Boolean).forEach(target => {
    if (patch.theme !== undefined) { target.themeId = patch.theme; applyChatThemeToBox(target, patch.theme); }
    if (patch.emoji !== undefined && target.setRoomEmoji) target.setRoomEmoji(patch.emoji);
  });
}

function applyChatThemeToBox(boxObj, themeId) {
  if (!boxObj || !boxObj.msgs) return;
  const th = CHAT_THEMES.find(t => t.id === themeId) || CHAT_THEMES[0];
  const isLight = document.documentElement.getAttribute('data-theme') === 'light';
  const target = boxObj.box || boxObj.msgs;
  target.style.setProperty('--ct-bg', (isLight && th.bgLight) ? th.bgLight : th.bg);
  target.style.setProperty('--ct-head-bg', (isLight && th.headBgLight) ? th.headBgLight : (th.headBg || '#18191B'));
  target.style.setProperty('--ct-head-ink', (isLight && th.headInkLight) ? th.headInkLight : (th.headInk || '#E4E6EB'));
  target.style.setProperty('--ct-foot-bg', (isLight && th.footBgLight) ? th.footBgLight : (th.footBg || '#18191B'));
  target.style.setProperty('--ct-inp-bg', (isLight && th.inpBgLight) ? th.inpBgLight : (th.inpBg || '#242526'));
  const appAcc = th.id === 'default' ? localStorage.getItem('accentColor') : null;
  target.style.setProperty('--ct-accent', appAcc || ((isLight && th.accentLight) ? th.accentLight : (th.accent || th.me)));
  target.style.setProperty('--ct-me', appAcc || th.me);
  target.style.setProperty('--ct-me-txt', th.meTxt);
  target.style.setProperty('--ct-peer', (isLight && th.peerLight) ? th.peerLight : th.peer);
  target.style.setProperty('--ct-peer-txt', (isLight && th.peerLightTxt) ? th.peerLightTxt : th.peerTxt);
  target.style.setProperty('--ct-time-ink', (isLight && th.timeInkLight) ? th.timeInkLight : (th.timeInk || '#9ca3af'));
  boxObj.msgs.style.background = (isLight && th.bgLight) ? th.bgLight : th.bg;
}

function openChatThemeModal(key, roomKey, opts) {
  $('chatThemeModal')?.remove();
  const boxObj = boxes[key] || ((window._fullChatBox && window._fullChatBox.key === key) ? window._fullChatBox : null);
  let selectedId = boxObj?.themeId || 'default';
  const ov = el('div', 'fixed inset-0 z-[105] bg-black/80 backdrop-blur-sm flex items-center justify-center p-2 sm:p-4');
  ov.id = 'chatThemeModal';
  const card = el('div', 'glass-card w-full max-w-3xl max-h-[88vh] flex flex-col overflow-hidden shadow-2xl');
  card.style.animation = 'popIn .18s var(--ux-spring)';

  const hd = el('div', 'px-4 py-3 border-b border-white/10 flex items-center justify-between shrink-0');
  hd.append(el('span', 'w-8'), el('h3', 'font-extrabold text-base sm:text-lg', 'Xem trước và chọn chủ đề'), (() => { const x = el('button', 'w-8 h-8 rounded-full bg-[#242526] text-gray-300 text-sm', '✕'); x.onclick = () => ov.remove(); return x; })());

  const body = el('div', 'grid grid-cols-1 md:grid-cols-12 flex-1 min-h-0 overflow-hidden');
  const left = el('div', 'md:col-span-5 border-b md:border-b-0 md:border-r border-white/10 p-2.5 overflow-y-auto space-y-1 max-h-56 md:max-h-full');
  const right = el('div', 'md:col-span-7 p-4 flex items-center justify-center bg-black/20 overflow-y-auto');
  const preview = el('div', 'w-full max-w-sm rounded-2xl overflow-hidden border border-white/15 shadow-xl flex flex-col');

  const drawPreview = () => {
    const th = CHAT_THEMES.find(t => t.id === selectedId) || CHAT_THEMES[0];
    const isLight = document.documentElement.getAttribute('data-theme') === 'light';
    const bg = (isLight && th.bgLight) ? th.bgLight : th.bg;
    const hBg = (isLight && th.headBgLight) ? th.headBgLight : th.headBg;
    const hInk = (isLight && th.headInkLight) ? th.headInkLight : th.headInk;
    const fBg = (isLight && th.footBgLight) ? th.footBgLight : th.footBg;
    const iBg = (isLight && th.inpBgLight) ? th.inpBgLight : th.inpBg;
    const ac = (isLight && th.accentLight) ? th.accentLight : th.accent;
    const tInk = (isLight && th.timeInkLight) ? th.timeInkLight : th.timeInk;
    const peerBg = (isLight && th.peerLight) ? th.peerLight : th.peer;
    const peerTx = (isLight && th.peerLightTxt) ? th.peerLightTxt : th.peerTxt;
    preview.innerHTML = `
      <div class="px-3 py-2 flex items-center justify-between text-xs font-bold" style="background:${hBg};color:${hInk}">
        <span>${th.name} ${th.emoji}</span>
        <span style="color:${ac}"><i class="fas fa-phone mr-2"></i><i class="fas fa-video"></i></span>
      </div>
      <div class="p-3.5 space-y-1 flex-1" style="background:${bg}">
        <div class="ml-auto max-w-[78%] px-3 py-1.5 rounded-2xl rounded-br-md text-xs shadow" style="background:${th.me};color:${th.meTxt}">Có rất nhiều chủ đề để bạn lựa chọn.</div>
        <div class="ml-auto max-w-[78%] px-3 py-1.5 rounded-2xl rounded-tr-md text-xs shadow" style="background:${th.me};color:${th.meTxt}">Tin nhắn của bạn sẽ có màu này.</div>
        <div class="text-center text-[10px] py-1.5 font-semibold" style="color:${tInk}">16:03 T3</div>
        <div class="mr-auto max-w-[78%] px-3 py-1.5 rounded-2xl text-xs shadow" style="background:${peerBg};color:${peerTx}">Tin nhắn của bạn bè sẽ tương tự như thế này.</div>
      </div>
      <div class="px-3 py-2 flex items-center gap-2 text-xs" style="background:${fBg};color:${ac}">
        <i class="fas fa-microphone"></i><i class="fas fa-paperclip"></i>
        <div class="flex-1 rounded-full px-3 py-1 text-[11px]" style="background:${iBg};color:${tInk}">Tin nhắn</div>
        <span class="text-base leading-none">${th.emoji}</span>
      </div>`;
  };

  const drawList = () => {
    left.replaceChildren();
    CHAT_THEMES.forEach(th => {
      const on = selectedId === th.id;
      const row = el('button', `w-full flex items-center justify-between gap-2.5 p-2 rounded-xl text-left ${on ? 'bg-blue-600/20' : 'hover:bg-white/5'}`);
      row.type = 'button';
      const l = el('div', 'flex items-center gap-2.5 min-w-0');
      const dot = el('span', 'w-9 h-9 rounded-full shrink-0 border border-white/20 shadow'); dot.style.background = th.icon;
      const txt = el('div', 'min-w-0'); txt.append(el('div', 'text-xs sm:text-sm font-bold truncate', th.name), el('div', 'text-[10.5px] text-gray-400 truncate', th.sub));
      l.append(dot, txt);
      row.append(l, on ? el('i', 'fas fa-check text-blue-400 text-xs shrink-0') : el('span'));
      row.onclick = () => { selectedId = th.id; drawList(); drawPreview(); };
      left.append(row);
    });
  };
  drawList(); drawPreview();
  right.append(preview); body.append(left, right);

  const ft = el('div', 'p-3 border-t border-white/10 grid grid-cols-2 gap-2.5 shrink-0');
  const cancelB = el('button', 'py-2.5 rounded-xl bg-[#242526] hover:bg-white/10 font-bold text-sm', 'Hủy'); cancelB.type = 'button'; cancelB.onclick = () => ov.remove();
  const okB = el('button', 'py-2.5 rounded-xl bg-blue-600 hover:bg-blue-500 text-white font-bold text-sm', 'Chọn'); okB.type = 'button';
  okB.onclick = async () => {
    const th = CHAT_THEMES.find(t => t.id === selectedId) || CHAT_THEMES[0];
    const myName = users[me?.uid]?.name || me?.displayName || 'Bạn';
    try {
      await saveRoomConfig(key, roomKey, opts, { theme: selectedId, emoji: th.emoji }, `${myName} đã đổi chủ đề thành ${th.name} ${th.emoji}`);
      ov.remove();
      showToast(`Đã đổi chủ đề thành "${th.name}"`, 'emerald');
    } catch (err) { fail(err); }
  };
  ft.append(cancelB, okB);
  card.append(hd, body, ft); ov.append(card);
  ov.onclick = e => { if (e.target === ov) ov.remove(); };
  document.body.append(ov);
}

/* ================== 4. HUGE EMOJI PICKER (THAY ĐỔI BIỂU TƯỢNG CẢM XÚC) ================== */
const MEGA_EMOJIS = [
  { id: 'faces', ic: '😊', name: 'Mặt cười & Hình người', list: '😀 😃 😄 😁 😆 😅 😂 🤣 🥲 ☺️ 😊 😇 🙂 🙃 😉 😌 😍 🥰 😘 😗 😙 😚 😋 😛 😝 😜 🤪 🤨 🧐 🤓 😎 🥸 🤩 🥳 😏 😒 😞 😔 😟 😕 🙁 ☹️ 😣 😖 😫 😩 🥺 😢 😭 😤 😠 😡 🤬 🤯 😳 🥵 🥶 😱 😨 😰 😥 😓 🤗 🤔 🤭 🤫 🤥 😶 😐 😑 😬 🙄 😯 😦 😧 😮 😲 🥱 😴 🤤 😪 😵 🤐 🥴 🤢 🤮 🤧 😷 🤒 🤕 🤑 🤠 😈 👿 👹 👺 🤡 💩 👻 💀 ☠️ 👽 👾 🤖 🎃'.split(' ') },
  { id: 'gestures', ic: '👍', name: 'Bàn tay & Cử chỉ', list: '👋 🤚 🖐️ ✋ 🖖 👌 🤌 🤏 ✌️ 🤞 🤟 🤘 🤙 👈 👉 👆 🖕 👇 ☝️ 👍 👎 ✊ 👊 🤛 🤜 👏 🙌 👐 🤲 🤝 🙏 ✍️ 💅 🤳 💪 🦾 🦵 🦶 👂 🦻 👃 🧠 👀 👁️ 👅 👄 💋'.split(' ') },
  { id: 'hearts', ic: '💗', name: 'Trái tim & Cảm xúc', list: '❤️ 🧡 💛 💚 💙 💜 🖤 🤍 🤎 💔 ❣️ 💕 💞 💓 💗 💖 💘 💝 💟 🔥 ✨ 🌟 ⭐ 💫 💥 💢 💦 💨 🕳️ 💣 💬 👁️‍🗨️ 🗨️ 🗯️ 💭 💤 💯 ✅ ❌'.split(' ') },
  { id: 'animals', ic: '🐾', name: 'Động vật & Thiên nhiên', list: '🐶 🐱 🐭 🐹 🐰 🦊 🐻 🐼 🐻‍❄️ 🐨 🐯 🦁 🐮 🐷 🐸 🐵 🙈 🙉 🙊 🐒 🐔 🐧 🐦 🐤 🐣 🐥 🦆 🦅 🦉 🦇 🐺 🐗 🐴 🦄 🐝 🪱 🐛 🦋 🐌 🐞 🐜 🦟 🐢 🐍 🦎 🦖 🦕 🐙 🦑 🦐 🦞 🦀 🐡 🐠 🐟 🐬 🐳 🐋 🦈 🐊 🐅 🐆 🦓 🦍 🐘 🦛 🦏 🐪 🦒 🦘 🐃 🐄 🐎 🐖 🐏 🐑 🦙 🐐 🦌 🐕 🐩 🐈 🐓 🦃 🦚 🦜 🦢 🦩 🕊️ 🌸 💮 🏵️ 🌹 🥀 🌺 🌻 🌼 🌷 🌱 🪴 🌲 🌳 🌴 🌵 🍀 🍁 🍂 🍃'.split(' ') },
  { id: 'food', ic: '🍔', name: 'Đồ ăn & Đồ uống', list: '🍏 🍎 🍐 🍊 🍋 🍌 🍉 🍇 🍓 🫐 🍈 🍒 🍑 🥭 🍍 🥥 🥝 🍅 🍆 🥑 🥦 🥬 🥒 🌶️ 🫑 🌽 🥕 🫒 🧄 🧅 🥔 🍠 🥐 🥯 🍞 🥖 🥨 🧀 🥚 🍳 🧈 🥞 🧇 🥓 🥩 🍗 🍖 🦴 🌭 🍔 🍟 🍕 🫓 🥪 🥙 🧆 🌮 🌯 🫔 🥗 🥘 🫕 🥫 🍝 🍜 🍲 🍛 🍣 🍱 🥟 🍤 🍙 🍚 🍘 🍥 🥮 🍢 🍡 🍧 🍨 🍦 🥧 🧁 🍰 🎂 🍮 🍭 🍬 🍫 🍿 🍩 🍪 🌰 🥜 🍯 🥛 🍼 ☕ 🫖 🍵 🧃 🥤 🧋 🍺 🍻 🥂 🍷 🥃 🍸 🍹'.split(' ') },
  { id: 'sports', ic: '⚽', name: 'Hoạt động & Thể thao', list: '⚽ 🏀 🏈 ⚾ 🥎 🎾 🏐 🏉 🥏 🎱 🪀 🏓 🏸 🏒 🏑 🥍 🏏 🪃 🥅 ⛳ 🪁 🏹 🎣 🤿 🥊 🥋 🎽 🛹 🛼 🛷 ⛸️ 🥌 🎿 ⛷️ 🏂 🏆 🥇 🥈 🥉 🏅 🎖️ 🏵️ 🎗️ 🎫 🎟️ 🎪 🤹 🎭 🎨 🎬 🎤 🎧 🎼 🎹 🥁 🎷 🎺 🎸 🎻 🎲 ♟️ 🎯 🎳 🎮 🎰 🧩'.split(' ') },
  { id: 'travel', ic: '🏖️', name: 'Du lịch & Địa điểm', list: '🚗 🚕 🚙 🚌 🚎 🏎️ 🚓 🚑 🚒 🚐 🛻 🚚 🚛 🚜 🛵 🏍️ 🚲 🛴 🚀 🛸 🚁 🛶 ⛵ 🚤 🛥️ 🛳️ ⛴️ 🚢 ✈️ 🛩️ 🛫 🛬 💺 🛰️ 🏖️ 🏝️ 🏜️ 🌋 ⛰️ 🏔️ 🗻 🏕️ ⛺ 🏠 🏡 🏢 🏥 🏦 🏨 🏪 🏫 🗼 🗽 ⛪ 🕌 🛕 🌅 🌄 🌠 🎇 🎆 🌇 🌆 🏙️ 🌃 🌌 🌉 🌁'.split(' ') },
  { id: 'objects', ic: '💡', name: 'Đồ vật & Biểu tượng', list: '⌚ 📱 📲 💻 ⌨️ 🖥️ 🖨️ 🖱️ 🕹️ 🗜️ 💽 💾 💿 📀 📷 📸 📹 🎥 📞 ☎️ 📟 📠 📺 📻 🎙️ ⏰ ⏱️ ⏲️ 🕰️ 💡 🔦 🕯️ 💸 💵 💴 💶 💷 💰 💳 💎 ⚖️ 🔧 🔨 ⚒️ 🛠️ ⛏️ 🔩 ⚙️ 🔫 💣 🔪 🗡️ 🛡️ 🚬 ⚰️ 🔮 📿 🧿 💈 ⚗️ 🔭 🔬 🕳️ 🩹 🩺 💊 💉 🧬 🦠 🧫 🧹 🧺 🧻 🧼 🧽 🧯 🛒 🎁 🎈 🎉 🎊 🎀'.split(' ') }
];

function openChatEmojiModal(key, roomKey, opts) {
  $('chatEmojiModal')?.remove();
  const boxObj = boxes[key] || ((window._fullChatBox && window._fullChatBox.key === key) ? window._fullChatBox : null);
  let curEmo = boxObj?.roomEmoji || '👍';
  let curCat = 'all';

  const saveRoomEmoji = async em => {
    const myName = users[me?.uid]?.name || me?.displayName || 'Bạn';
    try {
      await saveRoomConfig(key, roomKey, opts, { emoji: em }, `${myName} đã đổi biểu tượng cảm xúc thành ${em}`);
      ov.remove();
      showToast(`Đã đổi biểu tượng cảm xúc thành ${em}`, 'emerald');
    } catch (err) { fail(err); }
  };

  const ov = el('div', 'fixed inset-0 z-[105] bg-black/80 backdrop-blur-sm flex items-center justify-center p-3');
  ov.id = 'chatEmojiModal';
  const card = el('div', 'glass-card w-full max-w-md max-h-[85vh] flex flex-col overflow-hidden shadow-2xl');
  card.style.animation = 'popIn .18s var(--ux-spring)';

  const hd = el('div', 'px-4 py-3 border-b border-white/10 flex items-center justify-between shrink-0');
  const closeX = el('button', 'w-8 h-8 rounded-full bg-[#242526] text-gray-300 text-sm', '✕'); closeX.type = 'button'; closeX.onclick = () => ov.remove();
  hd.append(el('span', 'w-8'), el('h3', 'font-extrabold text-base sm:text-lg', 'Biểu tượng cảm xúc'), closeX);

  const topInfo = el('div', 'px-4 py-3 border-b border-white/10 flex items-center justify-between gap-2 shrink-0');
  const curShow = el('div', 'space-y-0.5');
  curShow.append(el('div', 'text-xs font-bold text-gray-300', 'Biểu tượng cảm xúc hiện tại'), el('div', 'text-3xl leading-none pt-1', curEmo));
  const resetB = el('button', 'px-3 py-1.5 rounded-xl bg-[#242526] hover:bg-white/10 text-xs font-bold flex items-center gap-1.5', '✕ Gỡ');
  resetB.type = 'button'; resetB.onclick = () => saveRoomEmoji('👍');
  topInfo.append(curShow, resetB);

  const searchWrap = el('div', 'p-3 pb-2 shrink-0');
  const searchInp = el('input', 'w-full bg-[#242526] border border-white/10 rounded-full px-4 py-2 text-xs sm:text-sm outline-none focus:border-blue-500');
  searchInp.placeholder = 'Tìm kiếm hoặc nhập bất kỳ emoji nào...';
  searchWrap.append(searchInp);

  const gridWrap = el('div', 'px-3 pb-3 flex-1 min-h-0 overflow-y-auto space-y-3');
  const drawGrid = () => {
    gridWrap.replaceChildren();
    const kw = searchInp.value.trim();
    const cats = curCat === 'all' ? MEGA_EMOJIS : MEGA_EMOJIS.filter(c => c.id === curCat);
    cats.forEach(c => {
      const items = kw ? c.list.filter(x => x.includes(kw)) : c.list;
      if (!items.length) return;
      gridWrap.append(el('div', 'text-xs font-bold text-gray-400 px-1', c.name));
      const g = el('div', 'grid grid-cols-8 gap-1');
      items.forEach(em => {
        const b = el('button', `h-9 rounded-xl text-2xl flex items-center justify-center hover:bg-white/10 transition hover:scale-110 ${em === curEmo ? 'bg-blue-600/25 ring-1 ring-blue-500' : ''}`, em);
        b.type = 'button';
        b.onclick = () => saveRoomEmoji(em);
        g.append(b);
      });
      gridWrap.append(g);
    });
    if (kw && !gridWrap.children.length) {
      const customB = el('button', 'w-full py-3 rounded-xl bg-blue-600 text-white font-bold text-sm', `Dùng "${kw.slice(0, 4)}" làm biểu tượng cảm xúc`);
      customB.type = 'button'; customB.onclick = () => saveRoomEmoji(kw.slice(0, 4));
      gridWrap.append(customB);
    }
  };
  searchInp.oninput = drawGrid;

  const botTabs = el('div', 'px-2 py-2 border-t border-white/10 flex items-center justify-around bg-[#18191B] shrink-0 overflow-x-auto no-scrollbar');
  const mkTab = (id, label) => {
    const b = el('button', `w-8 h-8 rounded-lg flex items-center justify-center text-base ${curCat === id ? 'bg-blue-600/25 text-blue-400' : 'text-gray-400 hover:bg-white/5'}`, label);
    b.type = 'button';
    b.onclick = () => { curCat = id; [...botTabs.children].forEach(x => x.classList.toggle('bg-blue-600/25', x === b)); drawGrid(); };
    return b;
  };
  botTabs.append(mkTab('all', '♾️'));
  MEGA_EMOJIS.forEach(c => botTabs.append(mkTab(c.id, c.ic)));
  drawGrid();

  card.append(hd, topInfo, searchWrap, gridWrap, botTabs); ov.append(card);
  ov.onclick = e => { if (e.target === ov) ov.remove(); };
  document.body.append(ov);
}

/* ================== 5. MEDIA, VIDEO & FILE MANAGER (FILE PHƯƠNG TIỆN & FILE) ================== */
function openChatMediaModal(key, roomKey, opts) {
  $('chatMediaModal')?.remove();
  const ref = opts.isGroup ? root.child('groups/' + opts.gid + '/messages') : root.child('chats/' + roomKey.replace(/^g_/, ''));
  const ov = el('div', 'fixed inset-0 z-[105] bg-black/80 backdrop-blur-sm flex items-center justify-center p-2 sm:p-4');
  ov.id = 'chatMediaModal';
  const card = el('div', 'glass-card w-full max-w-lg max-h-[88vh] flex flex-col overflow-hidden shadow-2xl');
  card.style.animation = 'popIn .18s var(--ux-spring)';

  const hd = el('div', 'px-4 py-3.5 border-b border-white/10 flex items-center justify-between shrink-0');
  hd.append(el('button', 'w-8 h-8 rounded-full bg-[#242526] text-gray-300 text-sm', '←'), el('h3', 'font-extrabold text-base sm:text-lg', 'File phương tiện và file'), (() => { const x = el('button', 'w-8 h-8 rounded-full bg-[#242526] text-gray-300 text-sm', '✕'); x.onclick = () => ov.remove(); return x; })());
  hd.firstChild.onclick = () => ov.remove();

  let mainTab = 'media', subTab = 'img';
  const tabsRow = el('div', 'grid grid-cols-2 border-b border-white/10 text-sm font-bold shrink-0');
  const tMedia = el('button', 'py-3 border-b-2 border-blue-500 text-blue-400', 'File phương tiện');
  const tFile = el('button', 'py-3 border-b-2 border-transparent text-gray-400', 'File');
  tabsRow.append(tMedia, tFile);

  const subRow = el('div', 'px-4 pt-3 flex gap-2 shrink-0');
  const sImg = el('button', 'px-3.5 py-1.5 rounded-full text-xs font-bold bg-white/15 text-white', 'Ảnh');
  const sVid = el('button', 'px-3.5 py-1.5 rounded-full text-xs font-bold bg-[#242526] text-gray-300', 'Video');
  const sVoice = el('button', 'px-3.5 py-1.5 rounded-full text-xs font-bold bg-[#242526] text-gray-300', 'Thoại');
  subRow.append(sImg, sVid, sVoice);

  const body = el('div', 'p-4 flex-1 overflow-y-auto space-y-4');
  body.append(el('div', 'text-xs text-gray-400 text-center py-10', 'Đang tải dữ liệu...'));

  let entries = [];
  const draw = () => {
    tMedia.className = `py-3 border-b-2 ${mainTab === 'media' ? 'border-blue-500 text-blue-400' : 'border-transparent text-gray-400'}`;
    tFile.className = `py-3 border-b-2 ${mainTab === 'file' ? 'border-blue-500 text-blue-400' : 'border-transparent text-gray-400'}`;
    subRow.classList.toggle('hidden', mainTab !== 'media');
    [[sImg, 'img'], [sVid, 'video'], [sVoice, 'audio']].forEach(([b, v]) => {
      b.className = `px-3.5 py-1.5 rounded-full text-xs font-bold ${subTab === v ? 'bg-blue-600 text-white' : 'bg-[#242526] text-gray-300'}`;
    });

    body.replaceChildren();
    const myHidden = users[me.uid]?.hiddenMsgs || {}, clearedAt = users[me.uid]?.clearedAt?.[roomKey] || 0;
    const valid = entries.filter(([mid, m]) => !m.recalled && !myHidden[mid] && (!clearedAt || !m.at || m.at > clearedAt)).reverse();

    if (mainTab === 'media') {
      const list = valid.filter(([, m]) => subTab === 'img' ? safeImg(m.img) : (subTab === 'video' ? (typeof m.video === 'string' && m.video.startsWith('data:video/')) : (typeof m.audio === 'string' && m.audio.startsWith('data:audio/'))));
      if (!list.length) return body.append(el('div', 'text-xs text-gray-400 text-center py-10', `Chưa có ${subTab === 'img' ? 'ảnh' : (subTab === 'video' ? 'video' : 'tin nhắn thoại')} nào được gửi.`));

      if (subTab === 'audio') {
        list.forEach(([, m]) => {
          const row = el('div', 'p-3 rounded-xl bg-[#242526] flex items-center justify-between gap-3');
          row.append(el('div', 'text-xs font-bold truncate', `🎙️ ${(users[m.uid]?.name || 'Thành viên')} · ${fmtTime(m.at)}`), (() => { const a = el('audio', 'h-8 max-w-[180px]'); a.controls = true; a.src = m.audio; return a; })());
          body.append(row);
        });
        return;
      }

      const byMonth = {};
      list.forEach(([mid, m]) => {
        const d = m.at ? new Date(m.at) : new Date(), lb = `Tháng ${d.getMonth() + 1} / ${d.getFullYear()}`;
        (byMonth[lb] || (byMonth[lb] = [])).push([mid, m]);
      });
      const gallery = list.map(([, m]) => safeImg(m.img)).filter(Boolean);
      Object.entries(byMonth).forEach(([month, items]) => {
        body.append(el('div', 'font-extrabold text-sm', month));
        const grid = el('div', 'grid grid-cols-3 gap-1.5');
        items.forEach(([, m]) => {
          if (subTab === 'img') {
            const src = safeImg(m.img), im = el('img', 'w-full aspect-square object-cover rounded-lg cursor-pointer bg-black');
            im.src = src; im.onclick = () => openLightbox(src, gallery, gallery.indexOf(src));
            grid.append(im);
          } else {
            const v = el('video', 'w-full aspect-square object-cover rounded-lg bg-black'); v.controls = true; v.playsInline = true; v.src = m.video;
            grid.append(v);
          }
        });
        body.append(grid);
      });
    } else {
      const files = valid.filter(([, m]) => m.file && m.file.data);
      if (!files.length) return body.append(el('div', 'text-xs text-gray-400 text-center py-10', 'Chưa có tệp đính kèm nào được gửi.'));
      files.forEach(([, m]) => {
        const f = m.file, sz = f.size > 1048576 ? (f.size / 1048576).toFixed(1) + ' MB' : Math.max(1, Math.round((f.size || 0) / 1024)) + ' KB';
        const a = el('a', 'flex items-center justify-between gap-3 p-3 rounded-xl bg-[#242526] hover:bg-white/10 border border-white/10');
        a.href = f.data; a.download = f.name || 'file';
        const rowL = el('div', 'flex items-center gap-3 min-w-0');
        const icF = el('span', 'w-10 h-10 rounded-lg bg-blue-600/20 text-blue-400 flex items-center justify-center shrink-0');
        icF.innerHTML = '<i class="fas fa-file-alt"></i>';
        const dF = el('div', 'min-w-0');
        dF.append(el('div', 'text-xs sm:text-sm font-bold truncate', f.name || 'Tài liệu'), el('div', 'text-[11px] text-gray-400', `${sz} · ${(users[m.uid]?.name || '')} · ${fmtTime(m.at)}`));
        rowL.append(icF, dF);
        a.append(rowL, el('i', 'fas fa-download text-gray-400 shrink-0'));
        body.append(a);
      });
    }
  };

  tMedia.onclick = () => { mainTab = 'media'; draw(); };
  tFile.onclick = () => { mainTab = 'file'; draw(); };
  sImg.onclick = () => { subTab = 'img'; draw(); };
  sVid.onclick = () => { subTab = 'video'; draw(); };
  sVoice.onclick = () => { subTab = 'audio'; draw(); };

  ref.limitToLast(200).once('value', s => { entries = Object.entries(s.val() || {}); draw(); }).catch(fail);
  card.append(hd, tabsRow, subRow, body); ov.append(card);
  ov.onclick = e => { if (e.target === ov) ov.remove(); };
  document.body.append(ov);
}
/* ================== 6. TRUNG TÂM TÀI KHOẢN S-CHAT ================== */
function openAccountCenter(tab = 'home') {
  $('accountCenterModal')?.remove();
  let curTab = tab;

  const ov = el('div', 'fixed inset-0 z-[106] bg-black/80 backdrop-blur-sm flex items-center justify-center p-0 sm:p-4');
  ov.id = 'accountCenterModal';
  const card = el('div', 'glass-card w-full max-w-4xl h-[100dvh] sm:h-[85vh] sm:rounded-2xl rounded-none flex flex-col overflow-hidden shadow-2xl');
  card.style.animation = 'popIn .18s var(--ux-spring)';

  const hd = el('div', 'px-4 py-3 border-b border-white/10 flex items-center justify-between shrink-0 bg-[#18191B]');
  hd.innerHTML = `<div class="flex items-center gap-2"><img src="LOGO%20S-CHATTING.png" class="w-7 h-7 rounded-lg"><span class="font-extrabold text-sm sm:text-base">Trung tâm tài khoản S-Chat</span></div>`;
  const closeB = el('button', 'w-8 h-8 rounded-full bg-[#242526] hover:bg-white/15 text-gray-300 text-sm', '✕');
  closeB.onclick = () => ov.remove();
  hd.append(closeB);

  const layout = el('div', 'flex-1 min-h-0 flex flex-col md:grid md:grid-cols-12 overflow-hidden');
  const navCol = el('aside', 'md:col-span-4 border-b md:border-b-0 md:border-r border-white/10 p-2.5 md:p-4 bg-[#242526] shrink-0');
  const navIntro = el('div', 'hidden md:block mb-4 space-y-1 px-1');
  navIntro.innerHTML = `<div class="font-extrabold text-lg">Tài khoản S-Chat</div><div class="text-xs text-gray-400">Quản lý đăng nhập, bảo mật và thông tin cá nhân của bạn ở cùng một nơi.</div>`;
  const navList = el('div', 'flex md:flex-col gap-1.5 overflow-x-auto no-scrollbar');
  navCol.append(navIntro, navList);
  const content = el('section', 'md:col-span-8 p-4 sm:p-6 overflow-y-auto space-y-4 flex-1');

  const TABS = [
    { id: 'home', ic: 'fa-home', label: 'Trang chủ' },
    { id: 'security', ic: 'fa-shield-alt', label: 'Đăng nhập và bảo mật' },
    { id: 'cross', ic: 'fa-users-cog', label: 'Trải nghiệm liên trang' },
    { id: 'info', ic: 'fa-address-card', label: 'Thông tin và quyền của bạn' },
    { id: 'manage', ic: 'fa-user-cog', label: 'Quản lý tài khoản' }
  ];

  const mkRow = (ic, title, sub, onClick, badge = '', danger = false) => {
    const b = el('button', `w-full flex items-center justify-between gap-3 p-3.5 rounded-xl bg-[#242526] hover:bg-white/10 border ${danger ? 'border-red-500/30 text-red-400' : 'border-white/10'} text-left transition`);
    b.type = 'button';
    const l = el('div', 'flex items-center gap-3 min-w-0');
    if (ic) {
      const icS = el('span', `w-9 h-9 rounded-full ${danger ? 'bg-red-500/15 text-red-400' : 'bg-white/10'} flex items-center justify-center text-sm shrink-0`);
      icS.innerHTML = `<i class="fas ${ic}"></i>`;
      l.append(icS);
    }
    const t = el('div', 'min-w-0');
    t.append(el('div', 'font-bold text-sm truncate', title));
    if (sub) t.append(el('div', 'text-xs text-gray-400 truncate mt-0.5', sub));
    l.append(t);
    const r = el('div', 'flex items-center gap-2 shrink-0');
    if (badge) r.append(el('span', 'text-[11px] font-bold text-blue-400', badge));
    r.append(el('i', 'fas fa-chevron-right text-xs text-gray-400'));
    b.append(l, r); b.onclick = onClick; return b;
  };

  const renderNav = () => {
    navList.replaceChildren();
    TABS.forEach(t => {
      const on = curTab === t.id;
      const b = el('button', `flex items-center gap-2.5 px-3.5 py-2.5 rounded-xl text-xs sm:text-sm font-bold whitespace-nowrap transition shrink-0 ${on ? 'bg-blue-600 text-white shadow' : 'text-gray-300 hover:bg-white/5'}`);
      b.type = 'button';
      const ic = el('i', `fas ${t.ic} w-4 text-center`);
      b.append(ic, el('span', '', t.label));
      b.onclick = () => { curTab = t.id; renderNav(); renderContent(); };
      navList.append(b);
    });
  };

  const renderContent = () => {
    const curU = users[me.uid] || {};
    content.replaceChildren();

    if (curTab === 'home') {
      const banner = el('div', 'p-3.5 rounded-2xl border border-blue-500/40 bg-blue-600/10 flex items-center gap-3 text-xs sm:text-sm');
      banner.innerHTML = `<i class="fas fa-user-shield text-blue-400 text-lg shrink-0"></i><div><b class="block">Trung tâm tài khoản S-Chat của bạn</b><span class="text-gray-400 text-xs">Quản lý mật khẩu, bảo mật và thông tin cá nhân tập trung.</span></div>`;

      const pBtn = el('button', 'w-full flex items-center justify-between gap-3 p-3.5 rounded-2xl bg-[#242526] hover:bg-white/10 border border-white/10 text-left');
      pBtn.type = 'button';
      const l = el('div', 'flex items-center gap-3 min-w-0');
      const d = el('div', 'min-w-0');
      d.append(el('div', 'font-bold text-sm truncate', curU.name || me.displayName || 'Người dùng'), el('div', 'text-xs text-gray-400 truncate', me.email || ''));
      l.append(makeAvatar(me.uid, 'w-11 h-11 text-base'), d);
      pBtn.append(l, el('i', 'fas fa-chevron-right text-xs text-gray-400'));
      pBtn.onclick = () => { ov.remove(); openProfilePage(me.uid); };

      content.append(
        banner,
        el('h2', 'font-extrabold text-xl pt-1', 'Trang chủ'),
        pBtn,
        mkRow('fa-shield-alt', 'Kiểm tra bảo mật trên S-Chat', 'Xem lại thông tin liên hệ, mật khẩu & nơi đã đăng nhập', () => openSecurityCheckModal(), 'Kiểm tra')
      );
    } else if (curTab === 'security') {
      const sessions = Object.entries(curU.loginSessions || {});
      const pwStatus = curU.passwordUpdatedAt ? ('Cập nhật: ' + fmtTime(curU.passwordUpdatedAt)) : (curU.hasPassword ? 'Đã thiết lập mật khẩu' : 'Chưa thiết lập');
      const passkeys = Object.keys(curU.passkeys || {}).length;
      const secBox = el('div', 'space-y-2');
      secBox.append(
        mkRow('fa-address-book', 'Thông tin liên hệ', [me.email || curU.email, curU.phone].filter(Boolean).join(' · '), () => openContactPointsModal()),
        mkRow('fa-key', 'Đổi mật khẩu', pwStatus, () => openChangePasswordModal()),
        mkRow('fa-lock', 'Xác thực 2 yếu tố (2FA)', curU.twoFA ? 'Đã bật · Yêu cầu mã 6 số qua Gmail' : 'Đang tắt · Bấm để thiết lập', () => openTwoFAModal()),
        mkRow('fa-laptop', 'Thông tin đăng nhập đã lưu', `Đang lưu trên ${Math.max(1, sessions.length)} thiết bị`, () => openSavedLoginsModal()),
        mkRow('fa-fingerprint', 'Mã khóa (Passkey)', passkeys ? `${passkeys} mã khóa đã tạo` : 'Tạo mã khóa thiết bị thay cho mật khẩu', () => openPasskeyModal())
      );
      content.append(
        el('h2', 'font-extrabold text-xl', 'Đăng nhập và bảo mật'),
        mkRow('fa-shield-alt', 'Kiểm tra bảo mật trên S-Chat', 'Xem nhanh các đề xuất bảo vệ tài khoản', () => openSecurityCheckModal()),
        el('div', 'text-xs font-bold text-gray-400 uppercase pt-2', 'Đăng nhập và khôi phục'),
        secBox,
        el('div', 'text-xs font-bold text-gray-400 uppercase pt-2', 'Kiểm tra bảo mật'),
        mkRow('fa-map-marker-alt', 'Nơi bạn đã đăng nhập', `${Math.max(1, sessions.length)} thiết bị đã ghi nhận`, () => openWhereLoggedInModal())
      );
    } else if (curTab === 'cross') {
      const box = el('div', 'space-y-2');
      box.append(
        mkRow('fa-newspaper', 'Tin, bài viết và trang cá nhân của bạn', 'Xem lại tất cả bài đăng và Story của bạn', () => { ov.remove(); openProfilePage(me.uid); }),
        mkRow('fa-heart', 'Hẹn hò trên S-Chat', 'Quản lý hồ sơ hẹn hò riêng tư của bạn', () => { ov.remove(); openDatingPage(); }),
        mkRow('fa-bookmark', 'Bài viết đã lưu & Bộ sưu tập', 'Xem các mục bạn đã lưu lại', () => { ov.remove(); openSavedPage(); })
      );
      content.append(
        el('h2', 'font-extrabold text-xl', 'Trải nghiệm liên trang cá nhân'),
        el('div', 'text-xs font-bold text-gray-400 uppercase pt-1', 'Nội dung'),
        box,
        el('div', 'text-xs font-bold text-gray-400 uppercase pt-2', 'Thông tin trên trang cá nhân'),
        mkRow('fa-user-edit', 'Chỉnh sửa ảnh đại diện, địa chỉ, trường học', 'Cập nhật hồ sơ hiển thị với bạn bè', () => { ov.remove(); openProfileModal(); })
      );
    } else if (curTab === 'info') {
      const myPosts = Object.entries(posts).filter(([, p]) => p.uid === me.uid);
      const myFriends = Object.keys(friendsMap[me.uid] || {});
      content.append(
        el('h2', 'font-extrabold text-xl', 'Thông tin và quyền của bạn'),
        mkRow('fa-birthday-cake', 'Ngày sinh', curU.birthday || 'Chưa cập nhật (bấm để thêm)', () => { ov.remove(); openProfileModal(); }),
        mkRow('fa-file-download', 'Xuất thông tin của bạn (JSON)', 'Tải về bản sao hồ sơ, bài viết và bạn bè', () => {
          const data = { exportedAt: new Date().toISOString(), profile: curU, friendsCount: myFriends.length, posts: myPosts.map(([id, p]) => ({ id, text: p.text || '', at: p.at })) };
          const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
          const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = `schat-backup-${me.uid.slice(0, 6)}.json`; a.click();
          showToast('Đã tải xuống tệp sao lưu dữ liệu cá nhân!', 'emerald');
        }),
        mkRow('fa-database', 'Truy cập thông tin của bạn', `${myPosts.length} bài viết · ${myFriends.length} bạn bè · ${Object.keys(savedPosts).length} mục đã lưu`, () => { ov.remove(); openProfilePage(me.uid); }),
        mkRow('fa-history', 'Lịch sử tìm kiếm', `Đang lưu ${recentSearches.length} từ khóa gần đây (bấm để xóa)`, async () => {
          if (!recentSearches.length) return showToast('Lịch sử tìm kiếm đang trống');
          if (await webConfirm(`Xóa toàn bộ ${recentSearches.length} từ khóa tìm kiếm gần đây?`, 'Xóa lịch sử', true)) {
            recentSearches = []; savePref('recentSearches', []); showToast('Đã xóa lịch sử tìm kiếm', 'emerald'); renderContent();
          }
        })
      );
    } else if (curTab === 'manage') {
      content.append(
        el('h2', 'font-extrabold text-xl', 'Quản lý tài khoản'),
        mkRow('fa-id-badge', 'ID Tài khoản (UID)', me.uid, () => { navigator.clipboard?.writeText(me.uid); showToast('Đã sao chép UID', 'blue'); }),
        mkRow('fa-sign-out-alt', 'Đăng xuất khỏi thiết bị này', 'Thoát phiên đăng nhập hiện tại', () => logoutNow()),
        el('div', 'text-xs font-bold text-rose-400 uppercase pt-2', 'Vùng nguy hiểm'),
        mkRow('fa-trash-alt', 'Xóa tài khoản vĩnh viễn', 'Xóa vĩnh viễn toàn bộ dữ liệu & tài khoản (yêu cầu mã Gmail)', () => openDeleteAccountModal(), 'Xác nhận Gmail', true)
      );
    }
  };

  renderNav(); renderContent();
  layout.append(navCol, content); card.append(hd, layout); ov.append(card);
  ov.onclick = e => { if (e.target === ov) ov.remove(); };
  document.body.append(ov);
}

function openSecurityCheckModal() {
  $('securityCheckModal')?.remove();
  const u = users[me?.uid] || {};
  const sessions = Object.values(u.loginSessions || {});
  const ov = el('div', 'fixed inset-0 z-[107] bg-black/80 backdrop-blur-sm flex items-center justify-center p-3');
  ov.id = 'securityCheckModal';
  const card = el('div', 'glass-card w-full max-w-md p-5 space-y-4 shadow-2xl');
  card.style.animation = 'popIn .18s var(--ux-spring)';
  card.innerHTML = `
    <div class="flex items-center justify-between"><span class="w-8"></span><span class="font-bold text-sm">Kiểm tra bảo mật trên S-Chat</span><button type="button" onclick="$('securityCheckModal').remove()" class="w-8 h-8 rounded-full bg-[#242526] text-gray-300 text-sm">✕</button></div>
    <div class="text-center space-y-2 py-1"><div class="w-14 h-14 mx-auto rounded-full bg-blue-600/20 text-blue-400 flex items-center justify-center text-2xl"><i class="fas fa-shield-alt"></i></div><h3 class="font-extrabold text-lg">Bảo mật tài khoản của bạn</h3></div>
    <div id="scRows" class="space-y-2"></div>`;
  const rows = card.querySelector('#scRows');
  const addRow = (ok, title, sub, fn) => {
    const b = el('button', 'w-full flex items-center justify-between gap-3 p-3 rounded-xl bg-[#242526] hover:bg-white/10 text-left');
    b.type = 'button';
    const l = el('div', 'flex items-center gap-3 min-w-0');
    const d = el('div', 'min-w-0');
    d.append(el('div', 'text-sm font-bold truncate', title), el('div', 'text-xs text-gray-400 truncate', sub));
    l.append(el('span', `w-7 h-7 rounded-full flex items-center justify-center text-xs shrink-0 ${ok ? 'bg-emerald-500/20 text-emerald-400' : 'bg-blue-500/20 text-blue-400'}`, ok ? '✓' : '!'), d);
    b.append(l, el('i', 'fas fa-chevron-right text-xs text-gray-400 shrink-0'));
    b.onclick = fn; rows.append(b);
  };
  addRow(!!me.email, 'Thông tin liên hệ', me.email || 'Chưa có email', () => { $('securityCheckModal').remove(); openContactPointsModal(); });
  addRow(sessions.length > 0, 'Xem lại nơi bạn đăng nhập', `${Math.max(1, sessions.length)} thiết bị đã ghi nhận`, () => { $('securityCheckModal').remove(); openWhereLoggedInModal(); });
  addRow(!!(u.hasPassword || u.passwordUpdatedAt), 'Mật khẩu', u.passwordUpdatedAt ? ('Cập nhật ' + fmtTime(u.passwordUpdatedAt)) : 'Đã thiết lập mật khẩu', () => { $('securityCheckModal').remove(); openChangePasswordModal(); });
  addRow(!!u.twoFA, 'Xác thực 2 yếu tố', u.twoFA ? 'Đang bật (mã 6 số qua Gmail)' : 'Bấm để bật xác thực 2 yếu tố', () => { $('securityCheckModal').remove(); openTwoFAModal(); });
  ov.append(card); ov.onclick = e => { if (e.target === ov) ov.remove(); }; document.body.append(ov);
}

function openContactPointsModal() {
  $('contactPtsModal')?.remove();
  const u = users[me.uid] || {};
  const ov = el('div', 'fixed inset-0 z-[107] bg-black/80 backdrop-blur-sm flex items-center justify-center p-3');
  ov.id = 'contactPtsModal';
  const card = el('div', 'glass-card w-full max-w-sm p-5 space-y-4 shadow-2xl');
  card.innerHTML = `
    <div class="flex items-center justify-between"><span class="w-8"></span><h3 class="font-extrabold text-base">Thông tin liên hệ</h3><button type="button" onclick="$('contactPtsModal').remove()" class="w-8 h-8 rounded-full bg-[#242526] text-gray-300 text-sm">✕</button></div>
    <p class="text-xs text-gray-400">Dùng thông tin này để đăng nhập hoặc khôi phục tài khoản S-Chat của bạn.</p>
    <div class="space-y-2">
      <div class="p-3 rounded-xl bg-[#242526] flex items-center gap-3 text-sm"><i class="fas fa-envelope text-blue-400 w-4"></i><span class="truncate font-semibold">${me.email || u.email || 'Chưa có email'}</span></div>
      ${u.phone ? `<div class="p-3 rounded-xl bg-[#242526] flex items-center justify-between gap-2 text-sm"><div class="flex items-center gap-3"><i class="fas fa-phone text-emerald-400 w-4"></i><span class="font-semibold">${u.phone}</span></div><button type="button" id="rmPhoneBtn" class="text-xs text-red-400">Gỡ</button></div>` : ''}
    </div>
    <button type="button" id="addPhoneBtn" class="w-full py-2.5 rounded-xl bg-[#242526] hover:bg-white/10 border border-white/15 text-blue-400 font-bold text-xs sm:text-sm">+ ${u.phone ? 'Đổi' : 'Thêm'} số điện thoại liên hệ</button>`;
  ov.append(card);
  card.querySelector('#addPhoneBtn').onclick = async () => {
    const ph = await webPrompt('Nhập số điện thoại liên hệ:', 'VD: 0987654321');
    if (!ph) return;
    await root.child(`users/${me.uid}/phone`).set(ph.trim());
    ov.remove(); openContactPointsModal(); showToast('Đã lưu số điện thoại liên hệ', 'emerald');
  };
  const rmB = card.querySelector('#rmPhoneBtn');
  if (rmB) rmB.onclick = async () => { await root.child(`users/${me.uid}/phone`).remove(); ov.remove(); openContactPointsModal(); };
  ov.onclick = e => { if (e.target === ov) ov.remove(); }; document.body.append(ov);
}

function openChangePasswordModal() {
  $('changePassModal')?.remove();
  const ov = el('div', 'fixed inset-0 z-[108] bg-black/80 backdrop-blur-sm flex items-center justify-center p-3');
  ov.id = 'changePassModal';
  const card = el('form', 'glass-card w-full max-w-sm p-5 space-y-3 shadow-2xl');
  card.noValidate = true;
  card.innerHTML = `
    <div class="flex items-center justify-between border-b border-white/10 pb-2.5"><h3 class="font-extrabold text-base">Đổi mật khẩu</h3><button type="button" onclick="$('changePassModal').remove()" class="w-8 h-8 rounded-full bg-[#242526] text-gray-300 text-sm">✕</button></div>
    <input id="cpOldPw" type="password" autocomplete="current-password" placeholder="Mật khẩu hiện tại (để trống nếu chưa có)" class="reg-input">
    <div class="u404-box" id="cpStrengthBox" data-lv="0">
      <input id="cpNewPw" type="password" autocomplete="new-password" placeholder="Mật khẩu mới (8+ ký tự)" class="reg-input" required>
      <div class="u404-st"><div class="u404-bars" id="cpPassBars"><i></i><i></i><i></i><i></i></div><em id="cpPassLvl"></em></div>
      <ul class="u404-rules" id="cpPassRules">
        <li><svg viewBox="0 0 18 18"><circle cx="9" cy="9" r="8"/><path d="M5.6 9.3l2.3 2.3 4.6-4.8"/></svg><span>8+ ký tự</span></li>
        <li><svg viewBox="0 0 18 18"><circle cx="9" cy="9" r="8"/><path d="M5.6 9.3l2.3 2.3 4.6-4.8"/></svg><span>Có ít nhất 1 chữ số</span></li>
        <li><svg viewBox="0 0 18 18"><circle cx="9" cy="9" r="8"/><path d="M5.6 9.3l2.3 2.3 4.6-4.8"/></svg><span>Có ký tự đặc biệt (@, #, !...)</span></li>
      </ul>
    </div>
    <input id="cpCfPw" type="password" autocomplete="new-password" placeholder="Nhập lại mật khẩu mới" class="reg-input" required>
    <button type="button" id="cpForgotLink" class="text-xs text-blue-400 font-semibold hover:underline">Quên mật khẩu hiện tại? Dùng mã 6 số Gmail</button>
    <button id="cpSaveBtn" type="submit" class="w-full py-2.5 rounded-xl bg-blue-600 hover:bg-blue-500 text-white font-bold text-sm">Cập nhật mật khẩu</button>`;
  ov.append(card); document.body.append(ov);
  const checkStrong = bindStrengthMeter('cpNewPw', 'cpStrengthBox', 'cpPassBars', 'cpPassLvl', 'cpPassRules');
  $('cpForgotLink').onclick = () => { ov.remove(); $('accountCenterModal')?.remove(); openForgotModal(); };
  card.onsubmit = async e => {
    e.preventDefault();
    const oldP = $('cpOldPw').value, newP = $('cpNewPw').value, cfP = $('cpCfPw').value;
    if (!checkStrong()) return showToast('Mật khẩu mới cần 8+ ký tự, có số và ký tự đặc biệt', 'red');
    if (newP !== cfP) return showToast('Mật khẩu nhập lại chưa khớp', 'red');
    $('cpSaveBtn').disabled = true;
    try {
      if (oldP && me.email) {
        await me.reauthenticateWithCredential(firebase.auth.EmailAuthProvider.credential(me.email, oldP));
      }
      await me.updatePassword(newP);
      await root.child(`users/${me.uid}`).update({ hasPassword: true, passwordUpdatedAt: TS });
      ov.remove(); showToast('Đã đổi mật khẩu thành công!', 'emerald');
    } catch (err) {
      if (err.code === 'auth/requires-recent-login') showToast('Hãy nhập mật khẩu hiện tại hoặc bấm Quên mật khẩu để xác nhận qua Gmail', 'amber');
      else fail(err);
    }
    $('cpSaveBtn').disabled = false;
  };
  ov.onclick = e => { if (e.target === ov) ov.remove(); };
}

function openTwoFAModal() {
  $('twoFaModal')?.remove();
  const u = users[me.uid] || {};
  const ov = el('div', 'fixed inset-0 z-[107] bg-black/80 backdrop-blur-sm flex items-center justify-center p-3');
  ov.id = 'twoFaModal';
  const card = el('div', 'glass-card w-full max-w-sm p-5 space-y-4 text-center shadow-2xl');
  card.innerHTML = `
    <div class="flex justify-end"><button type="button" onclick="$('twoFaModal').remove()" class="w-8 h-8 rounded-full bg-[#242526] text-gray-300 text-sm">✕</button></div>
    <div class="w-14 h-14 mx-auto rounded-full ${u.twoFA ? 'bg-emerald-500/20 text-emerald-400' : 'bg-blue-500/20 text-blue-400'} flex items-center justify-center text-2xl"><i class="fas fa-shield-alt"></i></div>
    <h3 class="font-extrabold text-lg">${u.twoFA ? 'Đã bật xác thực 2 yếu tố' : 'Bật xác thực 2 yếu tố'}</h3>
    <p class="text-xs text-gray-400 leading-relaxed">Khi bật, mỗi lần đăng nhập bằng mật khẩu hệ thống sẽ yêu cầu thêm mã 6 số gửi về Gmail <b>${me.email || ''}</b>.</p>
    <button type="button" id="toggle2FABtn" class="w-full py-2.5 rounded-xl ${u.twoFA ? 'bg-[#242526] text-red-400' : 'bg-blue-600 text-white'} font-bold text-sm">${u.twoFA ? 'Tắt xác thực 2 yếu tố' : 'Bật ngay'}</button>`;
  ov.append(card);
  card.querySelector('#toggle2FABtn').onclick = async () => {
    const next = !u.twoFA;
    await root.child(`users/${me.uid}/twoFA`).set(next || null);
    ov.remove(); showToast(next ? 'Đã bật xác thực 2 yếu tố qua Gmail!' : 'Đã tắt xác thực 2 yếu tố', next ? 'emerald' : 'amber');
    if ($('accountCenterModal')) openAccountCenter('security');
  };
  ov.onclick = e => { if (e.target === ov) ov.remove(); }; document.body.append(ov);
}

function openWhereLoggedInModal() {
  $('whereLoginModal')?.remove();
  const curId = localStorage.getItem('schatDeviceId');
  const sessions = Object.entries(users[me.uid]?.loginSessions || {}).sort((a, b) => (b[1].at || 0) - (a[1].at || 0));
  const ov = el('div', 'fixed inset-0 z-[107] bg-black/80 backdrop-blur-sm flex items-center justify-center p-3');
  ov.id = 'whereLoginModal';
  const card = el('div', 'glass-card w-full max-w-md p-5 space-y-3 max-h-[80vh] flex flex-col shadow-2xl');
  card.innerHTML = `<div class="flex items-center justify-between border-b border-white/10 pb-2.5"><h3 class="font-extrabold text-base">Nơi bạn đã đăng nhập</h3><button type="button" onclick="$('whereLoginModal').remove()" class="w-8 h-8 rounded-full bg-[#242526] text-gray-300 text-sm">✕</button></div><p class="text-xs text-gray-400">Xem những thiết bị đã dùng để đăng nhập vào tài khoản của bạn.</p>`;
  const list = el('div', 'space-y-2 overflow-y-auto flex-1');
  if (!sessions.length) list.append(el('div', 'text-xs text-gray-400 py-4 text-center', 'Chỉ có phiên hiện tại đang hoạt động.'));
  sessions.forEach(([sid, s]) => {
    const isThis = sid === curId;
    const r = el('div', 'p-3 rounded-xl bg-[#242526] border border-white/10 flex items-center justify-between gap-2 text-xs');
    const info = el('div', 'min-w-0');
    info.append(el('div', 'font-bold truncate', (s.device || 'Thiết bị') + (isThis ? ' (Thiết bị này)' : '')), el('div', 'text-[11px] text-gray-400', fmtTime(s.at)));
    r.append(info);
    if (!isThis) {
      const rm = el('button', 'px-2.5 py-1 rounded-lg bg-white/10 hover:bg-red-600 text-[11px] font-bold shrink-0', 'Gỡ');
      rm.onclick = async () => { await root.child(`users/${me.uid}/loginSessions/${sid}`).remove(); ov.remove(); openWhereLoggedInModal(); };
      r.append(rm);
    } else r.append(el('span', 'text-emerald-400 font-bold shrink-0', '● Online'));
    list.append(r);
  });
  card.append(list); ov.append(card); ov.onclick = e => { if (e.target === ov) ov.remove(); }; document.body.append(ov);
}

function openSavedLoginsModal() {
  $('savedLoginModal')?.remove();
  const curId = localStorage.getItem('schatDeviceId');
  const sessions = Object.entries(users[me.uid]?.loginSessions || {});
  const ov = el('div', 'fixed inset-0 z-[107] bg-black/80 backdrop-blur-sm flex items-center justify-center p-3');
  ov.id = 'savedLoginModal';
  const card = el('div', 'glass-card w-full max-w-md p-5 space-y-3 max-h-[80vh] flex flex-col shadow-2xl');
  card.innerHTML = `<div class="flex items-center justify-between border-b border-white/10 pb-2.5"><h3 class="font-extrabold text-base">Thông tin đăng nhập đã lưu</h3><button type="button" onclick="$('savedLoginModal').remove()" class="w-8 h-8 rounded-full bg-[#242526] text-gray-300 text-sm">✕</button></div>`;
  const list = el('div', 'space-y-2 overflow-y-auto flex-1');
  sessions.forEach(([sid, s]) => {
    const b = el('button', 'w-full p-3 rounded-xl bg-[#242526] hover:bg-white/10 text-left space-y-0.5');
    b.innerHTML = `<div class="text-xs font-bold">${sid === curId ? 'Trình duyệt này · ' : ''}${s.device || 'Thiết bị'}</div><div class="text-[11px] text-gray-400">Gỡ thông tin đăng nhập đã lưu khỏi thiết bị này</div>`;
    b.onclick = async () => {
      if (await webConfirm('Gỡ phiên đăng nhập đã lưu trên thiết bị này?', 'Gỡ', true)) {
        await root.child(`users/${me.uid}/loginSessions/${sid}`).remove();
        ov.remove(); if (sid === curId) logoutNow(); else openSavedLoginsModal();
      }
    };
    list.append(b);
  });
  card.append(list); ov.append(card); ov.onclick = e => { if (e.target === ov) ov.remove(); }; document.body.append(ov);
}

function openPasskeyModal() {
  $('passkeyModal')?.remove();
  const pks = Object.entries(users[me.uid]?.passkeys || {});
  const ov = el('div', 'fixed inset-0 z-[107] bg-black/80 backdrop-blur-sm flex items-center justify-center p-3');
  ov.id = 'passkeyModal';
  const card = el('div', 'glass-card w-full max-w-sm p-5 space-y-4 shadow-2xl');
  card.innerHTML = `<div class="flex items-center justify-between"><span class="w-8"></span><h3 class="font-extrabold text-base">Mã khóa (Passkey)</h3><button type="button" onclick="$('passkeyModal').remove()" class="w-8 h-8 rounded-full bg-[#242526] text-gray-300 text-sm">✕</button></div><p class="text-xs text-gray-400">Dùng FaceID, vân tay hoặc khóa thiết bị để xác nhận nhanh.</p><div id="pkList" class="space-y-2"></div><button type="button" id="mkPkBtn" class="w-full py-2.5 rounded-xl bg-blue-600 hover:bg-blue-500 text-white font-bold text-sm">+ Tạo mã khóa trên thiết bị này</button>`;
  const list = card.querySelector('#pkList');
  pks.forEach(([id, pk]) => {
    const r = el('div', 'p-3 rounded-xl bg-[#242526] flex items-center justify-between text-xs');
    const info = el('div');
    info.append(el('div', 'font-bold', pk.label || 'Thiết bị đã lưu'), el('div', 'text-[11px] text-gray-400', fmtTime(pk.at)));
    const g = el('button', 'px-2.5 py-1 rounded-full bg-white/10 text-gray-200', 'Gỡ');
    g.onclick = async () => { await root.child(`users/${me.uid}/passkeys/${id}`).remove(); ov.remove(); openPasskeyModal(); };
    r.append(info, g);
    list.append(r);
  });
  card.querySelector('#mkPkBtn').onclick = async () => {
    try {
      if (window.PublicKeyCredential && navigator.credentials) {
        const ch = new Uint8Array(16); crypto.getRandomValues(ch);
        await navigator.credentials.create({ publicKey: { challenge: ch, rp: { name: 'S-Chat Social' }, user: { id: new TextEncoder().encode(me.uid), name: me.email || me.uid, displayName: users[me.uid]?.name || 'User' }, pubKeyCredParams: [{ type: 'public-key', alg: -7 }], timeout: 30000 } });
      }
      await root.child(`users/${me.uid}/passkeys`).push({ label: navigator.userAgent.includes('iPhone') ? 'Chuỗi khóa iCloud' : 'Khóa bảo mật thiết bị', at: TS });
      ov.remove(); openPasskeyModal(); showToast('Đã tạo mã khóa thành công!', 'emerald');
    } catch (err) { showToast('Không thể tạo mã khóa trên trình duyệt này', 'amber'); }
  };
  ov.append(card); ov.onclick = e => { if (e.target === ov) ov.remove(); }; document.body.append(ov);
}

/* XÓA TÀI KHOẢN VĨNH VIỄN (YÊU CẦU MÃ 6 SỐ TỪ GMAIL) */
function openDeleteAccountModal() {
  $('deleteAccModal')?.remove();
  const email = me.email || users[me.uid]?.email;
  if (!email) return showToast('Tài khoản chưa có email để nhận mã xác nhận', 'red');

  const ov = el('div', 'fixed inset-0 z-[112] bg-black/85 backdrop-blur-sm flex items-center justify-center p-4');
  ov.id = 'deleteAccModal';
  const card = el('div', 'glass-card w-full max-w-sm p-5 space-y-4 u405-box shadow-2xl');
  card.style.animation = 'popIn .18s var(--ux-spring)';
  card.innerHTML = `
    <span id="delPlane" class="u405-plane" aria-hidden="true"><svg viewBox="0 0 30 30"><path class="p1" d="M3 14.2 27 4l-7.6 21.6-5.4-6.2z"/><path class="p2" d="M14 19.4 27 4 11.2 17.6l1.6 6.4z"/></svg></span>
    <div class="flex items-center justify-between border-b border-white/10 pb-2.5">
      <h3 class="font-extrabold text-base text-red-400">Xóa tài khoản vĩnh viễn</h3>
      <button type="button" onclick="$('deleteAccModal').remove()" class="w-8 h-8 rounded-full bg-[#242526] text-gray-300 text-sm">✕</button>
    </div>
    <div id="delStep1" class="space-y-3 text-xs sm:text-sm">
      <div class="p-3 rounded-xl bg-red-500/10 border border-red-500/30 text-red-300 text-xs leading-relaxed">
        <b>Cảnh báo:</b> Toàn bộ bài viết, tin 24h, bạn bè và tài khoản của bạn sẽ bị xóa vĩnh viễn và <b>không thể khôi phục</b>.
      </div>
      <p class="text-xs text-gray-300">Để tiếp tục, hệ thống sẽ gửi mã xác nhận 6 số về Gmail <b>${email}</b>.</p>
      <button type="button" id="delSendBtn" class="w-full py-2.5 rounded-xl bg-red-600 hover:bg-red-500 text-white font-bold text-sm">Gửi mã xác nhận xóa tài khoản</button>
    </div>
    <div id="delStep2" class="hidden text-center space-y-2.5">
      <div class="text-sm font-bold text-red-400">Nhập mã 6 số từ Gmail để xóa vĩnh viễn</div>
      <div class="text-xs text-gray-400">Đã gửi tới <b>${email}</b></div>
      <div id="delOtpWrap"></div>
      <p id="delOtpErr" class="text-xs text-rose-400 font-semibold hidden"></p>
      <button type="button" id="delResendBtn" class="u405-re" disabled><span class="u405-ring"><svg viewBox="0 0 26 26"><circle class="tr" cx="13" cy="13" r="10"/><circle class="pr" cx="13" cy="13" r="10"/></svg><em>20</em><i></i></span><span class="u405-rl">Gửi lại mã</span></button>
    </div>`;
  ov.append(card); document.body.append(ov);

  let challenge = '', delOtpBox = null;
  const sendCode = async () => {
    const res = await callOtpApi({ action: 'send', purpose: 'delete', email });
    challenge = res.challenge;
    card.querySelector('#delStep1').classList.add('hidden');
    card.querySelector('#delStep2').classList.remove('hidden');
    if (!delOtpBox) {
      delOtpBox = createOtpBox('delOtpWrap', async code => {
        try {
          await callOtpApi({ action: 'verify-otp', purpose: 'delete', email, challenge, code });
          const uid = me.uid;
          await Promise.allSettled([
            ...Object.entries(posts).filter(([, p]) => p.uid === uid).map(([pid]) => root.child('posts/' + pid).remove()),
            ...Object.entries(stories).filter(([, s]) => s.uid === uid).map(([sid]) => root.child('stories/' + sid).remove())
          ]);
          await callOtpApi({ action: 'verify-delete', purpose: 'delete', email, challenge, code });
          showToast('Tài khoản đã được xóa vĩnh viễn.', 'amber');
          localStorage.removeItem('schatSignedIn');
          setTimeout(() => auth.signOut().then(() => { location.href = location.protocol === 'file:' ? location.href.split('#')[0] : '/'; }), 900);
          return true;
        } catch (err) {
          card.querySelector('#delOtpErr').textContent = err.message;
          card.querySelector('#delOtpErr').classList.remove('hidden');
          return false;
        }
      });
    } else delOtpBox.reset();
    setTimeout(() => delOtpBox.focus(), 180);
    startResendCooldown(card.querySelector('#delResendBtn'), 20);
  };

  card.querySelector('#delSendBtn').onclick = async () => {
    const btn = card.querySelector('#delSendBtn'); btn.disabled = true;
    flyPlane(card.querySelector('#delPlane'), btn);
    try { await sendCode(); showToast('Đã gửi mã xác nhận tới ' + email, 'amber'); } catch (err) { fail(err); }
    btn.disabled = false;
  };
  card.querySelector('#delResendBtn').onclick = async () => {
    if (card.querySelector('#delResendBtn').disabled) return;
    flyPlane(card.querySelector('#delPlane'), card.querySelector('#delResendBtn'));
    try { await sendCode(); } catch (err) { fail(err); }
  };
  ov.onclick = e => { if (e.target === ov) ov.remove(); };
}

/* ================== 7. MESSENGER MEDIA VIEWER & PHOTO EDITOR ================== */
function dataUrlToBlobSync(dataUrl) {
  const [head, b64] = String(dataUrl || '').split(',');
  const mime = (head.match(/:(.*?);/) || [])[1] || 'application/octet-stream';
  const bin = atob(b64 || ''), len = bin.length, u8 = new Uint8Array(len);
  for (let i = 0; i < len; i++) u8[i] = bin.charCodeAt(i);
  return new Blob([u8], { type: mime });
}

function saveMediaFile(dataUrl, isVideo, onSaved) {
  try {
    const blob = dataUrlToBlobSync(dataUrl);
    const ext = isVideo ? 'mp4' : 'jpg';
    const name = `schat-${Date.now()}.${ext}`;
    const isIOS = /iPad|iPhone|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
    const file = new File([blob], name, { type: blob.type || (isVideo ? 'video/mp4' : 'image/jpeg') });

    if (isIOS && navigator.share && navigator.canShare?.({ files: [file] })) {
      navigator.share({ files: [file] })
        .then(() => { onSaved && onSaved(); })
        .catch(err => { if (err?.name !== 'AbortError') showToast('Hãy chọn "Lưu hình ảnh" trong bảng chia sẻ', 'amber'); });
      return;
    }
    if (isIOS && !isVideo) {
      const m = el('div', 'fixed inset-0 z-[230] bg-black/90 flex flex-col items-center justify-center p-4 gap-3 text-white');
      m.innerHTML = `<div class="text-xs font-bold text-center">Nhấn giữ vào ảnh bên dưới → chọn "Lưu vào Ảnh"</div><img src="${dataUrl}" class="max-w-full max-h-[75vh] rounded-2xl"><button type="button" class="px-5 py-2 rounded-full bg-white/15 text-xs font-bold">Đóng</button>`;
      m.querySelector('button').onclick = () => m.remove();
      document.body.append(m);
      return;
    }

    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url; a.download = name;
    document.body.append(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 4000);
    onSaved && onSaved();
  } catch (err) {
    fail(err);
  }
}

function openChatMediaViewer(startMid, ctx) {
  $('chatMediaViewer')?.remove();
  const entries = (Array.isArray(ctx?.mediaEntries) && ctx.mediaEntries.length) ? ctx.mediaEntries : [];
  let idx = Math.max(0, entries.findIndex(([id]) => id === startMid));
  if (!entries.length) return;

  let uiHidden = false, reactOpen = false, curUnsub = null, curVidEl = null, vidMuted = false, zoomed = false;

  const ov = el('div', 'fixed inset-0 z-[190] bg-black flex flex-col justify-between overflow-hidden select-none text-white');
  ov.id = 'chatMediaViewer';

  const bgLayer = el('div', 'absolute inset-0 pointer-events-none overflow-hidden');
  const stage = el('div', 'relative z-10 flex-1 min-h-0 flex items-center justify-center overflow-hidden px-1 sm:px-14');

  const topBar = el('div', 'cmv-top relative z-20 px-3.5 pb-2 flex items-center justify-between gap-2 bg-gradient-to-b from-black/75 via-black/30 to-transparent transition-opacity duration-200');
  const closeB = el('button', 'w-10 h-10 rounded-full bg-black/50 hover:bg-white/20 backdrop-blur-md border border-white/15 flex items-center justify-center text-base');
  closeB.type = 'button'; closeB.innerHTML = '<i class="fas fa-times"></i>';

  const topRight = el('div', 'flex items-center gap-2');
  const editB = el('button', 'w-10 h-10 rounded-full bg-black/50 hover:bg-white/20 backdrop-blur-md border border-white/15 flex items-center justify-center text-sm');
  editB.type = 'button'; editB.title = 'Chỉnh sửa ảnh'; editB.innerHTML = '<i class="fas fa-pen"></i>';
  const dlB = el('button', 'w-10 h-10 rounded-full bg-black/50 hover:bg-white/20 backdrop-blur-md border border-white/15 flex items-center justify-center text-sm');
  dlB.type = 'button'; dlB.title = 'Lưu về máy'; dlB.innerHTML = '<i class="fas fa-arrow-down text-sky-400"></i>';
  const moreB = el('button', 'w-10 h-10 rounded-full bg-black/50 hover:bg-white/20 backdrop-blur-md border border-white/15 flex items-center justify-center text-sm');
  moreB.type = 'button'; moreB.innerHTML = '<i class="fas fa-ellipsis-h"></i>';
  topRight.append(editB, dlB, moreB);
  topBar.append(closeB, topRight);

  const savedToast = el('div', 'hidden fixed left-1/2 -translate-x-1/2 top-24 z-30 px-4 py-2 rounded-full bg-[#242526]/95 border border-white/15 text-xs font-bold shadow-xl', 'Đã lưu');

  const prevArrow = el('button', 'hidden sm:flex absolute left-3 top-1/2 -translate-y-1/2 z-20 w-10 h-10 rounded-full bg-black/55 hover:bg-white/20 border border-white/15 items-center justify-center');
  prevArrow.type = 'button'; prevArrow.innerHTML = '<i class="fas fa-chevron-left"></i>';
  const nextArrow = el('button', 'hidden sm:flex absolute right-3 top-1/2 -translate-y-1/2 z-20 w-10 h-10 rounded-full bg-black/55 hover:bg-white/20 border border-white/15 items-center justify-center');
  nextArrow.type = 'button'; nextArrow.innerHTML = '<i class="fas fa-chevron-right"></i>';

  const vidBar = el('div', 'hidden relative z-20 px-4 pb-2 flex items-center gap-2.5 transition-opacity duration-200');
  const vPlayB = el('button', 'w-8 h-8 rounded-full bg-black/50 flex items-center justify-center text-xs shrink-0'); vPlayB.type = 'button';
  const vRng = el('input', 'cmv-vid-rng flex-1 min-w-0'); vRng.type = 'range'; vRng.min = 0; vRng.max = 1000; vRng.value = 0;
  const vMuteB = el('button', 'w-8 h-8 rounded-full bg-black/50 flex items-center justify-center text-xs shrink-0'); vMuteB.type = 'button';
  vidBar.append(vPlayB, vRng, vMuteB);

  const botWrap = el('div', 'cmv-bot relative z-20 px-3.5 pt-2 bg-gradient-to-t from-black/80 via-black/35 to-transparent space-y-2.5 transition-opacity duration-200');
  const reactBadgeRow = el('div', 'flex justify-end px-1 min-h-[22px]');
  const reactBar = el('div', 'hidden mx-auto w-fit px-2.5 py-1.5 rounded-full bg-[#242526]/95 border border-white/15 shadow-2xl flex items-center gap-1.5');
  const botRow = el('div', 'flex items-center justify-between gap-2');
  const replyB = el('button', 'px-4 py-2.5 rounded-full bg-[#242526]/90 hover:bg-white/15 border border-white/10 text-blue-400 font-bold text-sm flex items-center gap-2');
  replyB.type = 'button'; replyB.innerHTML = '<i class="fas fa-reply"></i><span>Trả lời</span>';
  const reactTogB = el('button', 'w-11 h-11 rounded-full bg-[#242526]/90 hover:bg-white/15 border border-white/10 text-blue-400 flex items-center justify-center text-lg');
  reactTogB.type = 'button';

  botRow.append(replyB, reactTogB);
  botWrap.append(reactBadgeRow, reactBar, botRow);
  ov.append(bgLayer, topBar, savedToast, prevArrow, nextArrow, stage, vidBar, botWrap);
  document.body.append(ov);

  const cleanup = () => {
    if (curUnsub) { curUnsub(); curUnsub = null; }
    if (curVidEl) { curVidEl.pause(); curVidEl = null; }
    document.removeEventListener('keydown', onKey);
    ov.remove();
  };
  const onKey = e => {
    if (e.key === 'Escape') cleanup();
    else if (e.key === 'ArrowLeft' && idx > 0) { idx--; renderCur(); }
    else if (e.key === 'ArrowRight' && idx < entries.length - 1) { idx++; renderCur(); }
  };
  document.addEventListener('keydown', onKey);
  closeB.onclick = cleanup;

  const setChromeVis = hide => {
    uiHidden = hide;
    [topBar, vidBar, botWrap].forEach(n => { n.style.opacity = hide ? '0' : '1'; n.style.pointerEvents = hide ? 'none' : ''; });
    prevArrow.style.opacity = hide ? '0' : '1';
    nextArrow.style.opacity = hide ? '0' : '1';
  };

  function renderCur() {
    if (curUnsub) { curUnsub(); curUnsub = null; }
    if (curVidEl) { curVidEl.pause(); curVidEl = null; }
    zoomed = false; reactOpen = false;
    reactBar.classList.add('hidden');
    reactTogB.innerHTML = '<i class="far fa-smile"></i>';

    const [mid, initMsg] = entries[idx];
    let curM = initMsg;
    const msgRef = ctx.roomRef.child(mid);
    const pic = safeImg(curM.img), vid = (typeof curM.video === 'string' && curM.video.startsWith('data:video/')) ? curM.video : '';

    prevArrow.classList.toggle('!hidden', idx <= 0);
    nextArrow.classList.toggle('!hidden', idx >= entries.length - 1);
    editB.classList.toggle('hidden', !pic);
    vidBar.classList.toggle('hidden', !vid);

    bgLayer.replaceChildren();
    stage.replaceChildren();

    if (pic) {
      const bgIm = el('img', 'w-full h-full object-cover scale-125 opacity-45');
      bgIm.src = pic; bgIm.style.filter = 'blur(42px) saturate(135%)';
      bgLayer.append(bgIm);

      const box = el('div', 'relative max-w-full max-h-full flex items-center justify-center');
      const im = el('img', 'max-w-full max-h-[calc(100dvh-185px)] rounded-2xl object-contain shadow-2xl transition-transform duration-200');
      im.src = pic;
      im.ondblclick = e => { e.stopPropagation(); zoomed = !zoomed; im.style.transform = zoomed ? 'scale(1.85)' : ''; };
      box.append(im);
      if (curM.hd) box.append(el('span', 'absolute top-2.5 right-2.5 px-1.5 py-0.5 rounded bg-black/65 border border-white/25 text-white text-[10px] font-extrabold', 'HD'));
      stage.append(box);
    } else if (vid) {
      const v = el('video', 'max-w-full max-h-[calc(100dvh-215px)] rounded-xl object-contain bg-black');
      v.src = vid; v.playsInline = true; v.autoplay = true; v.muted = vidMuted;
      curVidEl = v;
      stage.append(v);

      const syncV = () => {
        vPlayB.innerHTML = v.paused ? '<i class="fas fa-play"></i>' : '<i class="fas fa-pause"></i>';
        vMuteB.innerHTML = v.muted ? '<i class="fas fa-volume-mute text-rose-400"></i>' : '<i class="fas fa-volume-up"></i>';
      };
      syncV();
      v.play().then(syncV).catch(syncV);
      let draggingRng = false;
      v.ontimeupdate = () => { if (!draggingRng && v.duration) vRng.value = Math.round((v.currentTime / v.duration) * 1000); };
      v.onplay = v.onpause = syncV;
      vPlayB.onclick = () => { if (v.paused) v.play(); else v.pause(); syncV(); };
      vMuteB.onclick = () => { vidMuted = !vidMuted; v.muted = vidMuted; syncV(); };
      vRng.onpointerdown = () => { draggingRng = true; };
      vRng.oninput = () => { if (v.duration) v.currentTime = (vRng.value / 1000) * v.duration; };
      vRng.onpointerup = vRng.onchange = () => { draggingRng = false; };
      v.onclick = e => { e.stopPropagation(); if (v.paused) v.play(); else v.pause(); };
    }

    const syncReacts = mData => {
      curM = mData || curM;
      const reacts = curM?.reactions || {}, vals = Object.values(reacts), myR = reacts[me.uid] || '';
      reactBadgeRow.replaceChildren();
      if (vals.length) {
        const pill = el('button', 'px-2.5 py-0.5 rounded-full bg-[#242526]/90 border border-white/15 text-xs font-bold flex items-center gap-1 shadow');
        pill.type = 'button';
        pill.textContent = `${[...new Set(vals)].slice(0, 3).join('')}${vals.length > 1 ? ' ' + vals.length : ''}`;
        pill.onclick = () => showToast(Object.entries(reacts).map(([u, em]) => `${em} ${users[u]?.name || 'Thành viên'}`).join(' · '), 'blue');
        reactBadgeRow.append(pill);
      }
      reactBar.replaceChildren();
      ['💗', '😆', '😮', '😢', '😡', '❤️'].forEach(em => {
        const on = myR === em;
        const b = el('button', `w-9 h-9 rounded-full text-2xl flex items-center justify-center transition hover:scale-125 ${on ? 'bg-white/20 ring-1 ring-white/40' : ''}`, em);
        b.type = 'button';
        b.onclick = () => { msgRef.child('reactions/' + me.uid).set(on ? null : em).catch(fail); reactOpen = false; reactBar.classList.add('hidden'); reactTogB.innerHTML = '<i class="far fa-smile"></i>'; };
        reactBar.append(b);
      });
      const plus = el('button', 'w-9 h-9 rounded-full bg-white/10 hover:bg-white/20 text-white font-bold text-lg flex items-center justify-center', '+');
      plus.type = 'button';
      plus.onclick = e => {
        e.stopPropagation();
        showEmojiPicker(plus, msgRef, reactTogB);
        document.querySelector('.u477-pk')?.style.setProperty('z-index', '215');
        reactOpen = false; reactBar.classList.add('hidden'); reactTogB.innerHTML = '<i class="far fa-smile"></i>';
      };
      reactBar.append(plus);
    };
    syncReacts(curM);
    const fn = msgRef.on('value', s => { if (s.exists()) syncReacts(s.val()); });
    curUnsub = () => msgRef.off('value', fn);

    dlB.onclick = () => {
      saveMediaFile(pic || vid, !pic, () => {
        savedToast.classList.remove('hidden');
        setTimeout(() => savedToast.classList.add('hidden'), 1800);
      });
    };

    editB.onclick = () => {
      if (!pic || typeof openChatPhotoEditor !== 'function') return;
      cleanup();
      openChatPhotoEditor({
        src: pic,
        onSend: (newImg, hd) => ctx.roomRef.push({ uid: me.uid, img: newImg, hd: hd || null, at: TS }).catch(fail)
      });
    };

    replyB.onclick = () => { cleanup(); replyToMessage(ctx.key, curM); };

    moreB.onclick = e => {
      e.stopPropagation();
      document.querySelectorAll('.chat-menu,.u477-pk').forEach(x => x.remove());
      const menu = el('div', 'chat-menu'); menu.style.zIndex = '210';
      const acts = [
        ...(pic ? [{ icon: 'fa-plus-square', label: 'Thêm vào tin', onClick: async () => { await root.child('stories').push({ uid: me.uid, img: pic, caption: '', privacy: 'public', at: TS }).catch(fail); showToast('Đã chia sẻ lên Tin của bạn!', 'emerald'); } }] : []),
        { icon: 'fa-share-square', label: 'Chia sẻ', onClick: () => {
          try {
            const blob = dataUrlToBlobSync(pic || vid);
            const f = new File([blob], `schat.${pic ? 'jpg' : 'mp4'}`, { type: blob.type });
            if (navigator.share && navigator.canShare?.({ files: [f] })) { navigator.share({ files: [f] }).catch(() => {}); return; }
          } catch (_) {}
          cleanup(); openForwardModal(curM);
        }},
        { icon: 'fa-share', label: 'Chuyển tiếp', onClick: () => { cleanup(); openForwardModal(curM); } },
        ...(pic ? [{ icon: 'fa-copy', label: 'Sao chép', onClick: async () => {
          try {
            const im = new Image(); im.src = pic; await new Promise(r => im.onload = r);
            const c = document.createElement('canvas'); c.width = im.width; c.height = im.height;
            c.getContext('2d').drawImage(im, 0, 0);
            const png = await new Promise(r => c.toBlob(r, 'image/png'));
            await navigator.clipboard.write([new ClipboardItem({ 'image/png': png })]);
            showToast('Đã sao chép ảnh', 'emerald');
          } catch (_) { navigator.clipboard?.writeText(pic); showToast('Đã sao chép ảnh', 'emerald'); }
        }}] : [])
      ];
      acts.forEach(it => {
        const b = el('button', 'chat-menu-item justify-between');
        b.append(el('span', '', it.label), el('i', `fas ${it.icon}`));
        b.onclick = () => { menu.remove(); it.onClick(); };
        menu.append(b);
      });
      positionMenu(menu, moreB.getBoundingClientRect(), false);
      setTimeout(() => document.addEventListener('click', function h(ev) { if (!menu.contains(ev.target)) { menu.remove(); document.removeEventListener('click', h); } }), 40);
    };
  }

  reactTogB.onclick = () => {
    reactOpen = !reactOpen;
    reactBar.classList.toggle('hidden', !reactOpen);
    reactTogB.innerHTML = reactOpen ? '<i class="fas fa-times"></i>' : '<i class="far fa-smile"></i>';
  };

  prevArrow.onclick = () => { if (idx > 0) { idx--; renderCur(); } };
  nextArrow.onclick = () => { if (idx < entries.length - 1) { idx++; renderCur(); } };

  let sx = 0, sy = 0, moved = false;
  stage.onpointerdown = e => { if (e.target.closest('button,input')) return; sx = e.clientX; sy = e.clientY; moved = false; };
  stage.onpointermove = e => { if (sx && (Math.abs(e.clientX - sx) > 10 || Math.abs(e.clientY - sy) > 10)) moved = true; };
  stage.onpointerup = e => {
    if (!sx) return;
    const dx = e.clientX - sx, dy = e.clientY - sy; sx = 0;
    if (Math.abs(dx) > 55 && Math.abs(dx) > Math.abs(dy)) {
      if (dx < 0 && idx < entries.length - 1) { idx++; renderCur(); }
      else if (dx > 0 && idx > 0) { idx--; renderCur(); }
    } else if (dy > 95 && Math.abs(dy) > Math.abs(dx)) {
      cleanup();
    } else if (!moved && !curVidEl) {
      setChromeVis(!uiHidden);
    }
  };

  renderCur();
}

function openChatPhotoEditor({ file = null, src = '', onSend }) {
  $('chatPhotoEditor')?.remove();
  const FILTERS = [
    { id: 'none', name: 'Gốc', br: 100, ct: 100, sat: 100, r: 0, g: 0, b: 0, sepia: 0 },
    { id: 'vivid', name: 'Rực rỡ', br: 104, ct: 114, sat: 142, r: 0, g: 0, b: 0, sepia: 0 },
    { id: 'warm', name: 'Ấm áp', br: 104, ct: 106, sat: 118, r: 20, g: 6, b: -18, sepia: 0.16 },
    { id: 'cool', name: 'Trong trẻo', br: 106, ct: 106, sat: 115, r: -10, g: 6, b: 20, sepia: 0 },
    { id: 'bw', name: 'Đen trắng', br: 102, ct: 118, sat: 0, r: 0, g: 0, b: 0, sepia: 0 },
    { id: 'retro', name: 'Cổ điển', br: 98, ct: 108, sat: 82, r: 10, g: 4, b: -12, sepia: 0.48 }
  ];
  const TEXT_FONTS = [
    { id: 'modern', name: 'Hiện đại', family: 'Inter, system-ui, sans-serif', weight: '800', style: 'normal' },
    { id: 'classic', name: 'Cổ điển', family: 'Georgia, "Times New Roman", serif', weight: '700', style: 'normal' },
    { id: 'mono', name: 'Đánh máy', family: '"Courier New", ui-monospace, monospace', weight: '700', style: 'normal' },
    { id: 'italic', name: 'Nghiêng', family: 'Georgia, serif', weight: '700', style: 'italic' },
    { id: 'strong', name: 'Đậm nét', family: '"Arial Black", Impact, system-ui, sans-serif', weight: '900', style: 'normal' },
    { id: 'light', name: 'Mảnh', family: 'system-ui, sans-serif', weight: '300', style: 'normal' }
  ];
  const COLORS = ['#ffffff', '#111827', '#38bdf8', '#22c55e', '#facc15', '#f97316', '#f43f5e', '#f472b6', '#a855f7', '#6366f1'];

  let mode = 'idle', isHd = true, filterId = 'none', bright = 100, contrast = 100, sat = 100, baseVer = 0;
  let adjSnap = null;
  let strokes = [], curStroke = null, overlays = [], selectedIdx = -1;
  let brushColor = '#ffffff', brushSize = 0.012, isEraser = false;
  let objUrl = '', origImg = new Image(), baseImg = new Image(), _prevBaseCv = null, _prevBaseKey = '';

  const applyAdjustToCanvas = (canvas, w, h) => {
    const fObj = FILTERS.find(x => x.id === filterId) || FILTERS[0];
    if (fObj.id === 'none' && bright === 100 && contrast === 100 && sat === 100) return;
    const cx = canvas.getContext('2d'), imgData = cx.getImageData(0, 0, w, h), d = imgData.data;
    const br = (bright / 100) * (fObj.br / 100), ct = (contrast / 100) * (fObj.ct / 100), sf = (sat / 100) * (fObj.sat / 100);
    const sep = fObj.sepia || 0, ar = fObj.r || 0, ag = fObj.g || 0, ab = fObj.b || 0;
    for (let i = 0; i < d.length; i += 4) {
      let r = d[i] * br + ar, g = d[i + 1] * br + ag, b = d[i + 2] * br + ab;
      if (sep > 0) {
        const sr = r * 0.393 + g * 0.769 + b * 0.189;
        const sg = r * 0.349 + g * 0.686 + b * 0.168;
        const sb = r * 0.272 + g * 0.534 + b * 0.131;
        r = r * (1 - sep) + sr * sep; g = g * (1 - sep) + sg * sep; b = b * (1 - sep) + sb * sep;
      }
      if (sf !== 1) {
        const lum = 0.299 * r + 0.587 * g + 0.114 * b;
        r = lum + (r - lum) * sf; g = lum + (g - lum) * sf; b = lum + (b - lum) * sf;
      }
      if (ct !== 1) {
        r = (r - 128) * ct + 128; g = (g - 128) * ct + 128; b = (b - 128) * ct + 128;
      }
      d[i] = r < 0 ? 0 : (r > 255 ? 255 : r);
      d[i + 1] = g < 0 ? 0 : (g > 255 ? 255 : g);
      d[i + 2] = b < 0 ? 0 : (b > 255 ? 255 : b);
    }
    cx.putImageData(imgData, 0, 0);
  };

  // Thanh trượt dọc chống iOS Safari chặn gesture
  const makeVertSlider = (initial01, onChange01) => {
    const wrap = el('div', 'relative w-12 h-48 flex items-center justify-center select-none cursor-pointer z-30');
    wrap.style.touchAction = 'none';
    const track = el('div', 'w-1.5 h-full rounded-full bg-white/30 relative pointer-events-none');
    const fill = el('div', 'absolute bottom-0 inset-x-0 rounded-full bg-white/90');
    const thumb = el('div', 'w-5 h-5 rounded-full bg-white shadow-lg absolute left-1/2 -translate-x-1/2 translate-y-1/2');
    track.append(fill, thumb); wrap.append(track);
    let val = Math.max(0, Math.min(1, initial01));
    const sync = v => { val = Math.max(0, Math.min(1, v)); const pct = (val * 100) + '%'; fill.style.height = pct; thumb.style.bottom = pct; };
    sync(val);
    const pickY = cy => {
      const r = track.getBoundingClientRect();
      sync(1 - (cy - r.top) / Math.max(1, r.height));
      onChange01(val);
    };
    let activeTouch = false;
    wrap.addEventListener('touchstart', e => {
      e.preventDefault(); e.stopPropagation(); activeTouch = true;
      if (e.touches[0]) pickY(e.touches[0].clientY);
    }, { passive: false });
    wrap.addEventListener('touchmove', e => {
      e.preventDefault(); e.stopPropagation();
      if (activeTouch && e.touches[0]) pickY(e.touches[0].clientY);
    }, { passive: false });
    wrap.addEventListener('touchend', () => { activeTouch = false; });
    wrap.onpointerdown = e => {
      if (e.pointerType === 'touch') return;
      e.stopPropagation(); wrap.setPointerCapture(e.pointerId); pickY(e.clientY);
    };
    wrap.onpointermove = e => {
      if (e.pointerType === 'touch' || !wrap.hasPointerCapture(e.pointerId)) return;
      pickY(e.clientY);
    };
    return wrap;
  };

  const ov = el('div', 'fixed inset-0 z-[195] bg-black flex flex-col justify-between overflow-hidden select-none text-white');
  ov.id = 'chatPhotoEditor';

  const topBar = el('div', 'cmv-top relative z-20 px-3.5 pb-2 flex items-center justify-between gap-2 bg-gradient-to-b from-black/80 to-transparent');
  const stage = el('div', 'relative flex-1 min-h-0 flex items-center justify-center overflow-hidden p-2');
  const canvasWrap = el('div', 'relative inline-flex items-center justify-center max-w-full max-h-full');
  const cv = el('canvas', 'max-w-full max-h-[calc(100dvh-195px)] rounded-xl shadow-2xl touch-none');
  const ovLayer = el('div', 'absolute inset-0 overflow-hidden pointer-events-none');
  canvasWrap.append(cv, ovLayer);
  stage.append(canvasWrap);

  const leftSliderWrap = el('div', 'hidden absolute left-1 top-1/2 -translate-y-1/2 z-30');
  leftSliderWrap.append(makeVertSlider(0.25, v => { brushSize = 0.004 + v * 0.032; }));

  const botPanel = el('div', 'cmv-bot relative z-20 px-3.5 pt-2 bg-gradient-to-t from-black/85 to-transparent space-y-2.5');
  ov.append(topBar, leftSliderWrap, stage, botPanel);
  document.body.append(ov);

  const ctx2 = cv.getContext('2d');
  const hasEdits = () => strokes.length > 0 || overlays.length > 0 || filterId !== 'none' || bright !== 100 || contrast !== 100 || sat !== 100 || baseVer > 0;

  const transformAllCoords = fn => {
    strokes.forEach(st => { st.pts = st.pts.map(pt => fn(pt.x, pt.y)); });
    overlays.forEach(o => { const np = fn(o.x, o.y); o.x = np.x; o.y = np.y; });
  };

  const applyLiveNodeStyle = (node, o, w) => {
    node.style.left = (o.x * 100) + '%';
    node.style.top = (o.y * 100) + '%';
    if (o.kind === 'sticker') node.style.fontSize = Math.round((o.size || 0.16) * w) + 'px';
    else node.style.fontSize = Math.round((o.size || 0.075) * w) + 'px';
  };

  const paint = () => {
    if (!baseImg.naturalWidth) return;
    const maxW = Math.min(760, innerWidth - 16), maxH = Math.min(960, innerHeight - 195);
    const k = Math.min(maxW / baseImg.naturalWidth, maxH / baseImg.naturalHeight);
    const w = Math.max(120, Math.round(baseImg.naturalWidth * k)), h = Math.max(120, Math.round(baseImg.naturalHeight * k));
    if (cv.width !== w || cv.height !== h) { cv.width = w; cv.height = h; _prevBaseKey = ''; }

    const bKey = `${baseVer}|${w}|${h}|${filterId}|${bright}|${contrast}|${sat}`;
    if (_prevBaseKey !== bKey || !_prevBaseCv) {
      _prevBaseKey = bKey;
      _prevBaseCv = document.createElement('canvas'); _prevBaseCv.width = w; _prevBaseCv.height = h;
      _prevBaseCv.getContext('2d').drawImage(baseImg, 0, 0, w, h);
      applyAdjustToCanvas(_prevBaseCv, w, h);
    }
    ctx2.clearRect(0, 0, w, h);
    ctx2.drawImage(_prevBaseCv, 0, 0);

    if (strokes.length || curStroke) {
      const strokeCv = document.createElement('canvas'); strokeCv.width = w; strokeCv.height = h;
      const sCtx = strokeCv.getContext('2d');
      sCtx.lineCap = 'round'; sCtx.lineJoin = 'round';
      [...strokes, ...(curStroke ? [curStroke] : [])].forEach(st => {
        if (!st.pts.length) return;
        sCtx.save();
        sCtx.globalCompositeOperation = st.eraser ? 'destination-out' : 'source-over';
        sCtx.strokeStyle = st.color; sCtx.lineWidth = Math.max(2, st.size * w);
        sCtx.beginPath();
        st.pts.forEach((pt, i) => { if (i === 0) sCtx.moveTo(pt.x * w, pt.y * h); else sCtx.lineTo(pt.x * w, pt.y * h); });
        if (st.pts.length === 1) sCtx.lineTo(st.pts[0].x * w + 0.1, st.pts[0].y * h);
        sCtx.stroke(); sCtx.restore();
      });
      ctx2.drawImage(strokeCv, 0, 0);
    }

    ovLayer.replaceChildren();
    overlays.forEach((o, i) => {
      const isSel = selectedIdx === i && mode === 'idle';
      const node = el('div', `absolute -translate-x-1/2 -translate-y-1/2 pointer-events-auto cursor-move select-none leading-tight ${isSel ? 'ring-1 ring-white/85 rounded-xl px-2 py-1 bg-black/25' : ''}`);
      node.style.touchAction = 'none';
      if (o.kind === 'sticker') {
        node.style.textAlign = 'center';
        node.textContent = o.text;
      } else {
        const fnt = TEXT_FONTS[o.fontIdx || 0] || TEXT_FONTS[0];
        node.style.fontFamily = fnt.family; node.style.fontWeight = fnt.weight; node.style.fontStyle = fnt.style;
        node.style.textAlign = o.align || 'center';
        node.style.color = o.color || '#ffffff';
        node.style.maxWidth = '90%';
        node.style.whiteSpace = 'pre-wrap';
        node.style.wordBreak = 'break-word';
        if (o.bgBox === 1) {
          node.style.background = 'rgba(0,0,0,.68)'; node.style.padding = '6px 12px'; node.style.borderRadius = '12px';
        } else if (o.bgBox === 2) {
          node.style.background = '#ffffff'; node.style.color = o.color === '#ffffff' ? '#111827' : o.color;
          node.style.padding = '6px 12px'; node.style.borderRadius = '12px';
        } else node.style.textShadow = '0 2px 10px rgba(0,0,0,.85)';
        node.textContent = o.text;
      }
      applyLiveNodeStyle(node, o, w);

      if (isSel) {
        const del = el('button', 'absolute -top-3.5 -right-3.5 w-6 h-6 rounded-full bg-red-600 text-white text-[11px] font-bold flex items-center justify-center shadow z-10', '✕');
        del.type = 'button';
        del.onpointerdown = e => e.stopPropagation();
        del.onclick = e => { e.stopPropagation(); overlays.splice(i, 1); selectedIdx = -1; paint(); syncUI(); };

        // Kéo ra khỏi tâm để phóng to, kéo vào gần tâm để thu nhỏ (KHÔNG phá DOM khi kéo!)
        const rsz = el('div', 'absolute -bottom-3.5 -right-3.5 w-7 h-7 rounded-full bg-white text-black text-xs font-bold flex items-center justify-center shadow-lg cursor-nwse-resize z-10', '⤢');
        rsz.style.touchAction = 'none';
        let rCx = 0, rCy = 0, rDist0 = 30, rSize0 = o.size || 0.14;
        const startRsz = (cx, cy) => {
          const cr = node.getBoundingClientRect();
          rCx = cr.left + cr.width / 2; rCy = cr.top + cr.height / 2;
          rDist0 = Math.max(16, Math.hypot(cx - rCx, cy - rCy));
          rSize0 = o.size || (o.kind === 'sticker' ? 0.16 : 0.075);
        };
        const moveRsz = (cx, cy) => {
          const dist1 = Math.max(6, Math.hypot(cx - rCx, cy - rCy));
          o.size = Math.max(0.03, Math.min(0.45, rSize0 * (dist1 / rDist0)));
          applyLiveNodeStyle(node, o, w);
        };
        rsz.addEventListener('touchstart', e => {
          e.preventDefault(); e.stopPropagation();
          if (e.touches[0]) startRsz(e.touches[0].clientX, e.touches[0].clientY);
        }, { passive: false });
        rsz.addEventListener('touchmove', e => {
          e.preventDefault(); e.stopPropagation();
          if (e.touches[0]) moveRsz(e.touches[0].clientX, e.touches[0].clientY);
        }, { passive: false });
        rsz.onpointerdown = e => {
          if (e.pointerType === 'touch') return;
          e.stopPropagation(); rsz.setPointerCapture(e.pointerId); startRsz(e.clientX, e.clientY);
        };
        rsz.onpointermove = e => {
          if (e.pointerType === 'touch' || !rsz.hasPointerCapture(e.pointerId)) return;
          e.stopPropagation(); moveRsz(e.clientX, e.clientY);
        };
        node.append(del, rsz);
      }

      // Kéo di chuyển & Chụm/tách 2 ngón tay trực tiếp trên chữ / nhãn dán (không gọi paint() lúc kéo)
      let sx = 0, sy = 0, ox = o.x, oy = o.y, drag1 = false, pinchD0 = 0, pinchS0 = 0;
      node.addEventListener('touchstart', e => {
        if (mode === 'draw' || e.target.closest('button')) return;
        if (e.touches.length === 2) {
          e.preventDefault(); e.stopPropagation();
          drag1 = false;
          pinchD0 = Math.max(10, Math.hypot(e.touches[0].clientX - e.touches[1].clientX, e.touches[0].clientY - e.touches[1].clientY));
          pinchS0 = o.size || (o.kind === 'sticker' ? 0.16 : 0.075);
        } else if (e.touches.length === 1) {
          e.stopPropagation();
          drag1 = true; sx = e.touches[0].clientX; sy = e.touches[0].clientY; ox = o.x; oy = o.y;
        }
      }, { passive: false });
      node.addEventListener('touchmove', e => {
        if (mode === 'draw') return;
        if (pinchD0 && e.touches.length === 2) {
          e.preventDefault(); e.stopPropagation();
          const d1 = Math.hypot(e.touches[0].clientX - e.touches[1].clientX, e.touches[0].clientY - e.touches[1].clientY);
          o.size = Math.max(0.03, Math.min(0.45, pinchS0 * (d1 / pinchD0)));
          applyLiveNodeStyle(node, o, w);
        } else if (drag1 && e.touches.length === 1) {
          e.preventDefault(); e.stopPropagation();
          const r = cv.getBoundingClientRect();
          o.x = Math.max(0.06, Math.min(0.94, ox + (e.touches[0].clientX - sx) / Math.max(1, r.width)));
          o.y = Math.max(0.06, Math.min(0.94, oy + (e.touches[0].clientY - sy) / Math.max(1, r.height)));
          applyLiveNodeStyle(node, o, w);
        }
      }, { passive: false });
      node.addEventListener('touchend', e => {
        if (pinchD0 && e.touches.length < 2) pinchD0 = 0;
        if (e.touches.length === 0) {
          drag1 = false;
          if (selectedIdx !== i) { selectedIdx = i; paint(); syncUI(); }
        }
      });

      node.onpointerdown = e => {
        if (mode === 'draw' || e.pointerType === 'touch' || e.target.closest('button')) return;
        e.stopPropagation(); sx = e.clientX; sy = e.clientY; ox = o.x; oy = o.y; drag1 = true;
        node.setPointerCapture(e.pointerId);
      };
      node.onpointermove = e => {
        if (!drag1 || e.pointerType === 'touch' || !node.hasPointerCapture(e.pointerId)) return;
        const r = cv.getBoundingClientRect();
        o.x = Math.max(0.06, Math.min(0.94, ox + (e.clientX - sx) / Math.max(1, r.width)));
        o.y = Math.max(0.06, Math.min(0.94, oy + (e.clientY - sy) / Math.max(1, r.height)));
        applyLiveNodeStyle(node, o, w);
      };
      node.onpointerup = e => {
        if (e.pointerType === 'touch') return;
        drag1 = false;
        if (selectedIdx !== i) { selectedIdx = i; paint(); syncUI(); }
      };
      node.ondblclick = e => { e.stopPropagation(); if (o.kind === 'text') openTextCreator(i); };
      ovLayer.append(node);
    });
  };

  const cleanup = () => { if (objUrl) URL.revokeObjectURL(objUrl); ov.remove(); };

  const exportFinal = (hdExport = isHd) => {
    const maxSide = hdExport ? 1440 : 800, q = hdExport ? 0.85 : 0.72;
    const k = Math.min(1, maxSide / Math.max(baseImg.naturalWidth, baseImg.naturalHeight));
    const ew = Math.max(1, Math.round(baseImg.naturalWidth * k)), eh = Math.max(1, Math.round(baseImg.naturalHeight * k));
    const out = document.createElement('canvas'); out.width = ew; out.height = eh;
    const ox = out.getContext('2d');
    ox.drawImage(baseImg, 0, 0, ew, eh);
    applyAdjustToCanvas(out, ew, eh);

    if (strokes.length) {
      const sc = document.createElement('canvas'); sc.width = ew; sc.height = eh;
      const sx2 = sc.getContext('2d');
      sx2.lineCap = 'round'; sx2.lineJoin = 'round';
      strokes.forEach(st => {
        sx2.save();
        sx2.globalCompositeOperation = st.eraser ? 'destination-out' : 'source-over';
        sx2.strokeStyle = st.color; sx2.lineWidth = Math.max(2, st.size * ew);
        sx2.beginPath();
        st.pts.forEach((pt, i) => { if (i === 0) sx2.moveTo(pt.x * ew, pt.y * eh); else sx2.lineTo(pt.x * ew, pt.y * eh); });
        if (st.pts.length === 1) sx2.lineTo(st.pts[0].x * ew + 0.1, st.pts[0].y * eh);
        sx2.stroke(); sx2.restore();
      });
      ox.drawImage(sc, 0, 0);
    }

    overlays.forEach(o => {
      ox.save();
      const px = o.x * ew, py = o.y * eh;
      if (o.kind === 'sticker') {
        ox.font = `${Math.round((o.size || 0.16) * ew)}px "Apple Color Emoji","Segoe UI Emoji",sans-serif`;
        ox.textAlign = 'center'; ox.textBaseline = 'middle';
        ox.fillText(o.text, px, py);
      } else {
        const fnt = TEXT_FONTS[o.fontIdx || 0] || TEXT_FONTS[0];
        const fs = Math.round((o.size || 0.075) * ew);
        ox.font = `${fnt.style === 'italic' ? 'italic ' : ''}${fnt.weight} ${fs}px ${fnt.family}`;
        ox.textAlign = o.align || 'center'; ox.textBaseline = 'middle';
        const lines = String(o.text || '').split('\n');
        lines.forEach((ln, li) => {
          const ly = py + (li - (lines.length - 1) / 2) * (fs * 1.22);
          if (o.bgBox === 1 || o.bgBox === 2) {
            const mw = ox.measureText(ln).width + fs * 0.85;
            const bx = o.align === 'left' ? px - fs * 0.4 : (o.align === 'right' ? px - mw + fs * 0.4 : px - mw / 2);
            ox.fillStyle = o.bgBox === 2 ? '#ffffff' : 'rgba(0,0,0,.68)';
            if (ox.roundRect) { ox.beginPath(); ox.roundRect(bx, ly - fs * 0.68, mw, fs * 1.36, 12); ox.fill(); }
            else ox.fillRect(bx, ly - fs * 0.68, mw, fs * 1.36);
            ox.fillStyle = o.bgBox === 2 && o.color === '#ffffff' ? '#111827' : (o.color || '#ffffff');
          } else {
            ox.shadowColor = 'rgba(0,0,0,.85)'; ox.shadowBlur = 10;
            ox.fillStyle = o.color || '#ffffff';
          }
          ox.fillText(ln, px, ly);
        });
      }
      ox.restore();
    });
    return out.toDataURL('image/jpeg', q);
  };

  const confirmDiscard = () => {
    if (!hasEdits()) { cleanup(); return; }
    const dOv = el('div', 'fixed inset-0 z-[210] bg-black/75 backdrop-blur-sm flex items-center justify-center p-4');
    dOv.innerHTML = `<div class="w-full max-w-xs rounded-3xl bg-[#242526] border border-white/10 p-5 space-y-4 shadow-2xl"><div class="space-y-1.5"><h3 class="font-extrabold text-lg">Bỏ thay đổi?</h3><p class="text-xs text-gray-300 leading-relaxed">Nếu bỏ bây giờ, bạn sẽ mất mọi thay đổi đã thực hiện với ảnh này.</p></div><div class="grid grid-cols-2 gap-2.5"><button type="button" id="cpeKeep" class="py-2.5 rounded-full bg-white/10 hover:bg-white/15 font-bold text-sm">Hủy</button><button type="button" id="cpeDrop" class="py-2.5 rounded-full bg-white/10 hover:bg-red-600/80 font-bold text-sm">Bỏ</button></div></div>`;
    document.body.append(dOv);
    dOv.querySelector('#cpeKeep').onclick = () => dOv.remove();
    dOv.querySelector('#cpeDrop').onclick = () => { dOv.remove(); cleanup(); };
  };

  const openTextCreator = (editIdx = -1) => {
    const ex = editIdx >= 0 ? overlays[editIdx] : null;
    let col = ex?.color || '#ffffff', bgBox = ex?.bgBox || 0, sizePct = ex ? Math.round((ex.size || 0.075) * 100) : 8;
    let fontIdx = ex?.fontIdx || 0, align = ex?.align || 'center', botTab = 'fonts';

    const tOv = el('div', 'fixed inset-0 z-[208] bg-black/80 backdrop-blur-sm flex flex-col justify-between p-4');
    tOv.innerHTML = `
      <div class="cmv-top flex items-center justify-between gap-2">
        <div class="flex items-center gap-2">
          <button type="button" id="cptMode" class="w-9 h-9 rounded-full bg-white/15 font-extrabold text-xs flex items-center justify-center">🎨</button>
          <button type="button" id="cptAlign" class="w-9 h-9 rounded-lg hover:bg-white/15 flex items-center justify-center text-sm"><i class="fas fa-align-center"></i></button>
          <button type="button" id="cptBg" class="w-9 h-9 rounded-lg border border-white/40 font-extrabold text-sm flex items-center justify-center">T</button>
        </div>
        <button type="button" id="cptDone" class="px-4 py-1.5 rounded-full bg-white text-black font-extrabold text-sm">Xong</button>
      </div>
      <div class="flex-1 flex items-center justify-center relative">
        <div id="cptVSlot" class="absolute left-0 z-30"></div>
        <textarea id="cptIn" rows="3" maxlength="120" placeholder="Nhập chữ..." class="w-[74%] bg-transparent outline-none resize-none placeholder-white/50 rounded-xl px-3 py-2"></textarea>
      </div>
      <div id="cptBot" class="cmv-bot space-y-2">
        <div id="cptFonts" class="flex items-center justify-center gap-2 overflow-x-auto no-scrollbar py-0.5"></div>
        <div id="cptCols" class="flex items-center justify-center gap-2 overflow-x-auto no-scrollbar py-0.5"></div>
      </div>`;
    document.body.append(tOv);

    const inp = tOv.querySelector('#cptIn');
    inp.value = ex?.text || '';
    const applyPrevStyle = () => {
      const f = TEXT_FONTS[fontIdx] || TEXT_FONTS[0];
      inp.style.fontFamily = f.family; inp.style.fontWeight = f.weight; inp.style.fontStyle = f.style;
      inp.style.textAlign = align;
      const px = Math.round(14 + ((sizePct - 3) / 19) * 52);
      inp.style.setProperty('font-size', px + 'px', 'important');
      inp.style.background = bgBox === 1 ? 'rgba(0,0,0,.68)' : (bgBox === 2 ? '#ffffff' : 'transparent');
      inp.style.color = (bgBox === 2 && col === '#ffffff') ? '#111827' : col;
      tOv.querySelector('#cptAlign').innerHTML = `<i class="fas fa-align-${align}"></i>`;
      tOv.querySelector('#cptBg').classList.toggle('bg-white', bgBox > 0);
      tOv.querySelector('#cptBg').classList.toggle('text-black', bgBox > 0);
    };

    tOv.querySelector('#cptVSlot').append(makeVertSlider((sizePct - 3) / 19, v => { sizePct = 3 + v * 19; applyPrevStyle(); }));
    const drawPickers = () => {
      const fWrap = tOv.querySelector('#cptFonts'), cWrap = tOv.querySelector('#cptCols');
      fWrap.classList.toggle('hidden', botTab !== 'fonts');
      cWrap.classList.toggle('hidden', botTab !== 'colors');
      tOv.querySelector('#cptMode').textContent = botTab === 'fonts' ? '🎨' : 'Aa';
      fWrap.replaceChildren(...TEXT_FONTS.map((f, i) => {
        const on = fontIdx === i;
        const b = el('button', `px-3 py-1.5 rounded-full text-sm border shrink-0 ${on ? 'bg-white text-black border-white' : 'bg-white/15 text-white border-white/25'}`, 'Aa');
        b.type = 'button'; b.style.fontFamily = f.family; b.style.fontWeight = f.weight; b.style.fontStyle = f.style;
        b.onclick = () => { fontIdx = i; applyPrevStyle(); drawPickers(); };
        return b;
      }));
      cWrap.replaceChildren(...COLORS.map(c => {
        const on = col === c;
        const b = el('button', `w-7 h-7 rounded-full border-2 shrink-0 ${on ? 'border-white scale-110' : 'border-white/40'}`);
        b.type = 'button'; b.style.background = c;
        b.onclick = () => { col = c; applyPrevStyle(); drawPickers(); };
        return b;
      }));
    };
    drawPickers(); applyPrevStyle();

    tOv.querySelector('#cptMode').onclick = () => { botTab = botTab === 'fonts' ? 'colors' : 'fonts'; drawPickers(); };
    tOv.querySelector('#cptAlign').onclick = () => { const a = ['center', 'left', 'right']; align = a[(a.indexOf(align) + 1) % 3]; applyPrevStyle(); };
    tOv.querySelector('#cptBg').onclick = () => { bgBox = (bgBox + 1) % 3; applyPrevStyle(); };
    tOv.querySelector('#cptDone').onclick = () => {
      const txt = inp.value.trim();
      if (txt) {
        const item = { kind: 'text', text: txt, color: col, bgBox, fontIdx, align, size: sizePct / 100, x: ex?.x ?? 0.5, y: ex?.y ?? 0.45 };
        if (editIdx >= 0) overlays[editIdx] = item; else { overlays.push(item); selectedIdx = overlays.length - 1; }
        paint(); syncUI();
      }
      tOv.remove();
    };
    setTimeout(() => inp.focus(), 40);
  };

  const openStickerSheet = () => {
    const sOv = el('div', 'fixed inset-0 z-[208] bg-black/60 flex items-end justify-center');
    const sheet = el('div', 'w-full max-w-md rounded-t-3xl bg-[#18191B] border-t border-white/10 p-4 pb-6 space-y-3 max-h-[65vh] flex flex-col');
    sheet.innerHTML = `<div class="w-10 h-1 rounded-full bg-white/25 mx-auto shrink-0"></div><div class="grid grid-cols-5 gap-2 overflow-y-auto flex-1 py-1" id="cpeStGrid"></div>`;
    sOv.append(sheet); document.body.append(sOv);
    const STKS = '😂 😭 😍 🥰 🔥 ❤️ 👍 💯 🎉 ✨ 🥳 🤩 😎 🤯 🙏 👏 🫶 🦋 🌹 ☕ 🍕 🎮 🏆 ⭐ 💥 👀 🤡 👻 🐶 🐱'.split(' ');
    STKS.forEach(em => {
      const b = el('button', 'h-14 rounded-2xl hover:bg-white/10 text-3xl flex items-center justify-center', em); b.type = 'button';
      b.onclick = () => { overlays.push({ kind: 'sticker', text: em, size: 0.16, x: 0.5, y: 0.5 }); selectedIdx = overlays.length - 1; paint(); syncUI(); sOv.remove(); };
      sheet.querySelector('#cpeStGrid').append(b);
    });
    sOv.onclick = e => { if (e.target === sOv) sOv.remove(); };
  };

  // Trình Cắt / Xoay trái-phải / Lật ngang-dọc + Tỉ lệ khung hình
  const openCropModal = () => {
    let workImg = baseImg, crop = { x: 0, y: 0, w: 1, h: 1 }, ratio = null;
    const cOv = el('div', 'fixed inset-0 z-[208] bg-black flex flex-col justify-between text-white select-none');
    cOv.innerHTML = `
      <div class="cmv-top px-4 pb-2 flex items-center justify-between">
        <button type="button" id="crReset" class="text-sm font-bold text-gray-200">Đặt lại</button>
        <span class="text-xs text-gray-400 font-bold">Cắt & Xoay</span>
        <button type="button" id="crDone" class="text-sm font-extrabold text-blue-400">Xong</button>
      </div>
      <div class="flex-1 min-h-0 flex items-center justify-center p-4 overflow-hidden">
        <div id="crWrap" class="relative inline-flex items-center justify-center max-w-full max-h-full">
          <canvas id="crCv" class="max-w-full max-h-[calc(100dvh-180px)] rounded-lg"></canvas>
          <div id="crMask" class="absolute inset-0 pointer-events-none"></div>
          <div id="crBox" class="absolute border-2 border-white touch-none" style="box-shadow:0 0 0 9999px rgba(0,0,0,.62)">
            <div class="absolute inset-y-0 left-1/3 w-px bg-white/40 pointer-events-none"></div>
            <div class="absolute inset-y-0 left-2/3 w-px bg-white/40 pointer-events-none"></div>
            <div class="absolute inset-x-0 top-1/3 h-px bg-white/40 pointer-events-none"></div>
            <div class="absolute inset-x-0 top-2/3 h-px bg-white/40 pointer-events-none"></div>
            <div data-h="tl" class="cr-h absolute -top-2 -left-2 w-6 h-6 border-t-4 border-l-4 border-white"></div>
            <div data-h="tr" class="cr-h absolute -top-2 -right-2 w-6 h-6 border-t-4 border-r-4 border-white"></div>
            <div data-h="bl" class="cr-h absolute -bottom-2 -left-2 w-6 h-6 border-b-4 border-l-4 border-white"></div>
            <div data-h="br" class="cr-h absolute -bottom-2 -right-2 w-6 h-6 border-b-4 border-r-4 border-white"></div>
          </div>
        </div>
      </div>
      <div class="cmv-bot px-4 pt-2 flex items-center justify-between gap-2">
        <button type="button" id="crRatioBtn" class="w-10 h-10 rounded-xl bg-white/10 hover:bg-white/20 flex items-center justify-center text-base" title="Tỉ lệ khung hình"><i class="fas fa-crop"></i></button>
        <div class="flex items-center gap-2">
          <button type="button" id="crRotL" class="w-10 h-10 rounded-xl bg-white/10 hover:bg-white/20 flex items-center justify-center text-sm" title="Xoay trái 90°"><i class="fas fa-undo"></i></button>
          <button type="button" id="crRotR" class="w-10 h-10 rounded-xl bg-white/10 hover:bg-white/20 flex items-center justify-center text-sm" title="Xoay phải 90°"><i class="fas fa-redo"></i></button>
          <button type="button" id="crFlipH" class="w-10 h-10 rounded-xl bg-white/10 hover:bg-white/20 flex items-center justify-center text-sm" title="Lật đối xứng ngang"><i class="fas fa-arrows-alt-h"></i></button>
          <button type="button" id="crFlipV" class="w-10 h-10 rounded-xl bg-white/10 hover:bg-white/20 flex items-center justify-center text-sm" title="Lật đối xứng dọc"><i class="fas fa-arrows-alt-v"></i></button>
        </div>
      </div>`;
    document.body.append(cOv);

    const crCv = cOv.querySelector('#crCv'), crBox = cOv.querySelector('#crBox');
    const syncCropBox = () => {
      crBox.style.left = (crop.x * 100) + '%'; crBox.style.top = (crop.y * 100) + '%';
      crBox.style.width = (crop.w * 100) + '%'; crBox.style.height = (crop.h * 100) + '%';
    };
    const drawWork = () => {
      const maxW = Math.min(720, innerWidth - 32), maxH = Math.min(900, innerHeight - 190);
      const k = Math.min(maxW / workImg.naturalWidth, maxH / workImg.naturalHeight);
      crCv.width = Math.max(100, Math.round(workImg.naturalWidth * k));
      crCv.height = Math.max(100, Math.round(workImg.naturalHeight * k));
      crCv.getContext('2d').drawImage(workImg, 0, 0, crCv.width, crCv.height);
      syncCropBox();
    };
    drawWork();

    const applyRatio = r => {
      ratio = r;
      cOv.querySelector('#crRatioBtn').classList.toggle('text-blue-400', !!r);
      if (!r) { crop = { x: 0, y: 0, w: 1, h: 1 }; syncCropBox(); return; }
      const imgRatio = workImg.naturalWidth / workImg.naturalHeight;
      let w = 1, h = imgRatio / r;
      if (h > 1) { h = 1; w = r / imgRatio; }
      crop = { x: (1 - w) / 2, y: (1 - h) / 2, w, h };
      syncCropBox();
    };

    const bakeTransform = (modeTr, coordFn) => {
      const c = document.createElement('canvas');
      if (modeTr === 'rotR' || modeTr === 'rotL') { c.width = workImg.naturalHeight; c.height = workImg.naturalWidth; }
      else { c.width = workImg.naturalWidth; c.height = workImg.naturalHeight; }
      const x = c.getContext('2d');
      x.translate(c.width / 2, c.height / 2);
      if (modeTr === 'rotR') x.rotate(Math.PI / 2);
      else if (modeTr === 'rotL') x.rotate(-Math.PI / 2);
      else if (modeTr === 'flipH') x.scale(-1, 1);
      else if (modeTr === 'flipV') x.scale(1, -1);
      x.drawImage(workImg, -workImg.naturalWidth / 2, -workImg.naturalHeight / 2);
      const ni = new Image();
      ni.onload = () => {
        workImg = ni; crop = { x: 0, y: 0, w: 1, h: 1 }; ratio = null;
        transformAllCoords(coordFn);
        drawWork();
      };
      ni.src = c.toDataURL('image/jpeg', 0.94);
    };

    cOv.querySelector('#crRotL').onclick = () => bakeTransform('rotL', (x, y) => ({ x: y, y: 1 - x }));
    cOv.querySelector('#crRotR').onclick = () => bakeTransform('rotR', (x, y) => ({ x: 1 - y, y: x }));
    cOv.querySelector('#crFlipH').onclick = () => bakeTransform('flipH', (x, y) => ({ x: 1 - x, y }));
    cOv.querySelector('#crFlipV').onclick = () => bakeTransform('flipV', (x, y) => ({ x, y: 1 - y }));

    cOv.querySelector('#crRatioBtn').onclick = e => {
      e.stopPropagation();
      document.querySelectorAll('.chat-menu').forEach(x => x.remove());
      const m = el('div', 'chat-menu'); m.style.zIndex = '220';
      const opts = [
        ['Tự do', null], ['Gốc', workImg.naturalWidth / workImg.naturalHeight],
        ['Vừa với màn hình', innerWidth / innerHeight], ['Hình vuông (1:1)', 1],
        ['2:3', 2 / 3], ['3:4', 3 / 4], ['4:5', 4 / 5], ['9:16', 9 / 16]
      ];
      opts.forEach(([lb, r]) => {
        const b = el('button', 'chat-menu-item', lb);
        b.onclick = () => { m.remove(); applyRatio(r); };
        m.append(b);
      });
      positionMenu(m, cOv.querySelector('#crRatioBtn').getBoundingClientRect(), true);
      setTimeout(() => document.addEventListener('click', function h(ev) { if (!m.contains(ev.target)) { m.remove(); document.removeEventListener('click', h); } }), 40);
    };

    let dragKind = '', sx = 0, sy = 0, origC = null;
    crBox.onpointerdown = e => {
      e.stopPropagation();
      dragKind = e.target.dataset.h || 'move';
      sx = e.clientX; sy = e.clientY; origC = { ...crop };
      crBox.setPointerCapture(e.pointerId);
    };
    crBox.onpointermove = e => {
      if (!dragKind || !crBox.hasPointerCapture(e.pointerId)) return;
      const r = crCv.getBoundingClientRect();
      const dx = (e.clientX - sx) / Math.max(1, r.width), dy = (e.clientY - sy) / Math.max(1, r.height);
      const minS = 0.15;
      if (dragKind === 'move') {
        crop.x = Math.max(0, Math.min(1 - origC.w, origC.x + dx));
        crop.y = Math.max(0, Math.min(1 - origC.h, origC.y + dy));
      } else {
        let x1 = origC.x, y1 = origC.y, x2 = origC.x + origC.w, y2 = origC.y + origC.h;
        if (dragKind.includes('l')) x1 = Math.max(0, Math.min(x2 - minS, origC.x + dx));
        if (dragKind.includes('r')) x2 = Math.min(1, Math.max(x1 + minS, origC.x + origC.w + dx));
        if (dragKind.includes('t')) y1 = Math.max(0, Math.min(y2 - minS, origC.y + dy));
        if (dragKind.includes('b')) y2 = Math.min(1, Math.max(y1 + minS, origC.y + origC.h + dy));
        crop = { x: x1, y: y1, w: x2 - x1, h: y2 - y1 };
      }
      syncCropBox();
    };
    crBox.onpointerup = () => { dragKind = ''; };

    cOv.querySelector('#crReset').onclick = () => {
      workImg = origImg; crop = { x: 0, y: 0, w: 1, h: 1 }; ratio = null;
      cOv.querySelector('#crRatioBtn').classList.remove('text-blue-400');
      drawWork();
    };
    cOv.querySelector('#crDone').onclick = () => {
      const sx0 = Math.round(crop.x * workImg.naturalWidth), sy0 = Math.round(crop.y * workImg.naturalHeight);
      const sw = Math.max(20, Math.round(crop.w * workImg.naturalWidth)), sh = Math.max(20, Math.round(crop.h * workImg.naturalHeight));
      const c = document.createElement('canvas'); c.width = sw; c.height = sh;
      c.getContext('2d').drawImage(workImg, sx0, sy0, sw, sh, 0, 0, sw, sh);
      transformAllCoords((x, y) => ({ x: (x - crop.x) / crop.w, y: (y - crop.y) / crop.h }));
      const ni = new Image();
      ni.onload = () => { baseImg = ni; baseVer++; cOv.remove(); paint(); syncUI(); };
      ni.src = c.toDataURL('image/jpeg', 0.94);
    };
  };

  const syncUI = () => {
    topBar.replaceChildren(); botPanel.replaceChildren();
    leftSliderWrap.classList.toggle('hidden', mode !== 'draw');

    if (mode === 'draw') {
      const cB = el('button', 'text-sm font-bold px-2 py-1', 'Hủy'); cB.onclick = () => { mode = 'idle'; syncUI(); paint(); };
      const uB = el('button', 'text-sm font-bold px-2 py-1 text-gray-300', 'Hoàn tác'); uB.onclick = () => { strokes.pop(); paint(); };
      const dB = el('button', 'text-sm font-extrabold px-2 py-1', 'Xong'); dB.onclick = () => { mode = 'idle'; syncUI(); paint(); };
      topBar.append(cB, uB, dB);

      const cRow = el('div', 'flex items-center gap-2.5 overflow-x-auto no-scrollbar py-1');
      const erB = el('button', `w-8 h-8 rounded-lg flex items-center justify-center shrink-0 ${isEraser ? 'bg-white text-black' : 'bg-white/15 text-white'}`);
      erB.innerHTML = '<i class="fas fa-eraser text-sm"></i>';
      erB.onclick = () => { isEraser = !isEraser; syncUI(); };
      cRow.append(erB);
      COLORS.forEach(col => {
        const on = !isEraser && brushColor === col;
        const dot = el('button', `w-7 h-7 rounded-full shrink-0 border-2 ${on ? 'border-white scale-110' : 'border-white/30'}`);
        dot.style.background = col;
        dot.onclick = () => { isEraser = false; brushColor = col; syncUI(); };
        cRow.append(dot);
      });
      botPanel.append(cRow);
      return;
    }

    if (mode === 'filter' || mode === 'adjust') {
      const cB = el('button', 'text-sm font-bold', 'Hủy');
      cB.onclick = () => {
        if (adjSnap) { filterId = adjSnap.filterId; bright = adjSnap.bright; contrast = adjSnap.contrast; sat = adjSnap.sat; adjSnap = null; }
        mode = 'idle'; syncUI(); paint();
      };
      const ttl = el('div', 'text-sm font-extrabold', mode === 'filter' ? 'Bộ lọc' : 'Điều chỉnh');
      const dB = el('button', 'text-sm font-extrabold text-blue-400', 'Xong');
      dB.onclick = () => { adjSnap = null; mode = 'idle'; syncUI(); paint(); };
      topBar.append(cB, ttl, dB);

      if (mode === 'filter') {
        const row = el('div', 'flex items-center gap-2 overflow-x-auto no-scrollbar py-1');
        FILTERS.forEach(f => {
          const on = filterId === f.id;
          const b = el('button', `px-3.5 py-1.5 rounded-full text-xs font-bold shrink-0 ${on ? 'bg-white text-black' : 'bg-white/15 text-white'}`, f.name);
          b.onclick = () => { filterId = f.id; paint(); syncUI(); };
          row.append(b);
        });
        botPanel.append(row);
      } else {
        botPanel.innerHTML = `<div class="space-y-2 text-xs font-bold bg-black/60 p-3 rounded-2xl border border-white/10"><div class="flex items-center gap-3"><span class="w-20">Độ sáng</span><input id="cpeBr" type="range" min="50" max="150" value="${bright}" class="flex-1 accent-blue-500"></div><div class="flex items-center gap-3"><span class="w-20">Tương phản</span><input id="cpeCt" type="range" min="50" max="150" value="${contrast}" class="flex-1 accent-blue-500"></div><div class="flex items-center gap-3"><span class="w-20">Bão hòa</span><input id="cpeSat" type="range" min="0" max="200" value="${sat}" class="flex-1 accent-blue-500"></div></div>`;
        botPanel.querySelector('#cpeBr').oninput = e => { bright = +e.target.value; paint(); };
        botPanel.querySelector('#cpeCt').oninput = e => { contrast = +e.target.value; paint(); };
        botPanel.querySelector('#cpeSat').oninput = e => { sat = +e.target.value; paint(); };
      }
      return;
    }

    const xB = el('button', 'w-10 h-10 rounded-full hover:bg-white/15 flex items-center justify-center text-lg'); xB.innerHTML = '<i class="fas fa-times"></i>';
    xB.onclick = confirmDiscard;
    const tools = el('div', 'flex items-center gap-1 sm:gap-2');
    const mkT = (html, fn) => { const b = el('button', 'w-10 h-10 rounded-full hover:bg-white/15 flex items-center justify-center text-base font-bold'); b.type = 'button'; b.innerHTML = html; b.onclick = fn; return b; };
    const moreT = mkT('<i class="fas fa-ellipsis-h"></i>', e => {
      e.stopPropagation();
      document.querySelectorAll('.chat-menu').forEach(x => x.remove());
      const menu = el('div', 'chat-menu'); menu.style.zIndex = '210';
      [
        ['fa-crop-alt', 'Cắt / Xoay / Lật', openCropModal],
        ['fa-sliders-h', 'Điều chỉnh', () => { adjSnap = { filterId, bright, contrast, sat }; selectedIdx = -1; mode = 'adjust'; syncUI(); paint(); }],
        ['fa-download', 'Lưu', () => saveMediaFile(exportFinal(true), false, () => showToast('Đã lưu ảnh', 'emerald'))]
      ].forEach(([ic, lb, fn]) => {
        const b = el('button', 'chat-menu-item justify-between');
        b.append(el('span', '', lb), el('i', `fas ${ic}`));
        b.onclick = () => { menu.remove(); fn(); }; menu.append(b);
      });
      positionMenu(menu, moreT.getBoundingClientRect(), false);
      setTimeout(() => document.addEventListener('click', function h(ev) { if (!menu.contains(ev.target)) { menu.remove(); document.removeEventListener('click', h); } }), 40);
    });
    tools.append(
      mkT('<i class="fas fa-magic"></i>', () => { adjSnap = { filterId, bright, contrast, sat }; selectedIdx = -1; mode = 'filter'; syncUI(); paint(); }),
      mkT('<i class="fas fa-wave-square"></i>', () => { selectedIdx = -1; mode = 'draw'; syncUI(); paint(); }),
      mkT('<span class="text-lg">Aa</span>', () => openTextCreator(-1)),
      mkT('<i class="far fa-sticky-note"></i>', openStickerSheet),
      moreT
    );
    topBar.append(xB, tools);

    if (selectedIdx >= 0 && overlays[selectedIdx]) {
      const o = overlays[selectedIdx];
      const szBar = el('div', 'mx-auto w-fit px-3 py-1.5 rounded-full bg-[#242526]/95 border border-white/15 flex items-center gap-3 text-xs font-bold shadow-xl');
      const mB = el('button', 'w-7 h-7 rounded-full bg-white/10 hover:bg-white/20 text-sm', '−');
      mB.type = 'button'; mB.onclick = () => { o.size = Math.max(0.03, (o.size || 0.14) - 0.02); paint(); };
      const pB = el('button', 'w-7 h-7 rounded-full bg-white/10 hover:bg-white/20 text-sm', '+');
      pB.type = 'button'; pB.onclick = () => { o.size = Math.min(0.45, (o.size || 0.14) + 0.02); paint(); };
      szBar.append(mB, el('span', 'text-gray-300', o.kind === 'sticker' ? 'Cỡ nhãn dán' : 'Cỡ chữ'), pB);
      if (o.kind === 'text') {
        const eB = el('button', 'px-2.5 py-1 rounded-full bg-blue-600 text-white text-[11px]', 'Sửa');
        eB.type = 'button'; eB.onclick = () => openTextCreator(selectedIdx);
        szBar.append(eB);
      }
      botPanel.append(szBar);
    }

    const botRow = el('div', 'flex items-center justify-between');
    const hdB = el('button', `w-11 h-11 rounded-full border flex items-center justify-center text-xs font-black transition ${isHd ? 'bg-white text-black border-white' : 'bg-[#242526]/90 text-white/75 border-white/20'}`, 'HD');
    hdB.type = 'button'; hdB.onclick = () => { isHd = !isHd; syncUI(); };
    const sendB = el('button', 'px-5 py-2.5 rounded-full bg-white hover:bg-gray-100 text-black font-extrabold text-sm flex items-center gap-2 shadow-xl');
    sendB.type = 'button'; sendB.innerHTML = '<span>Gửi</span><i class="fas fa-paper-plane"></i>';
    sendB.onclick = () => {
      try {
        sendB.disabled = true;
        selectedIdx = -1;
        const dataUrl = exportFinal(isHd);
        cleanup();
        onSend(dataUrl, isHd);
      } catch (err) {
        sendB.disabled = false;
        fail(err);
      }
    };
    botRow.append(hdB, sendB);
    botPanel.append(botRow);
  };

  cv.onpointerdown = e => {
    if (mode !== 'draw') {
      if (selectedIdx >= 0) { selectedIdx = -1; paint(); syncUI(); }
      return;
    }
    const r = cv.getBoundingClientRect();
    curStroke = { color: brushColor, size: brushSize, eraser: isEraser, pts: [{ x: (e.clientX - r.left) / r.width, y: (e.clientY - r.top) / r.height }] };
    cv.setPointerCapture(e.pointerId); paint();
  };
  cv.onpointermove = e => {
    if (mode !== 'draw' || !curStroke) return;
    const r = cv.getBoundingClientRect();
    curStroke.pts.push({ x: (e.clientX - r.left) / r.width, y: (e.clientY - r.top) / r.height });
    paint();
  };
  const endDraw = () => { if (curStroke) { strokes.push(curStroke); curStroke = null; paint(); } };
  cv.onpointerup = endDraw; cv.onpointercancel = endDraw;

  baseImg.onload = () => { if (!origImg.src) origImg = baseImg; paint(); syncUI(); };
  if (file) { objUrl = URL.createObjectURL(file); baseImg.src = objUrl; }
  else baseImg.src = src;
}

/* ================== 8. MESSENGER CHAT REPORT FLOW ================== */
function openChatReportFlow(info, key) {
  $('chatReportModal')?.remove();
  const CATEGORIES = [
    {
      id: 'harassment', title: 'Quấy rối',
      confirm: {
        title: 'Quấy rối',
        desc: 'Tìm hiểu cách nhận biết hành vi quấy rối. Bạn có quyền cảm thấy an toàn cũng như được đối xử theo cách tử tế và tôn trọng.',
        examples: [
          'Ai đó liên tục gửi tin nhắn cho bạn ngay cả khi bạn không trả lời',
          'Mọi người đang giễu cợt bạn trong một đoạn chat',
          'Có người đang đe dọa chia sẻ thông tin riêng tư của bạn'
        ]
      }
    },
    {
      id: 'selfharm', title: 'Tự tử hoặc tự gây thương tích',
      subTitle: 'Câu nào mô tả đúng nhất về vấn đề này?',
      subs: ['Tự tử hoặc tự gây thương tích', 'Ăn uống thất thường'],
      confirm: { title: 'Tự tử hoặc tự gây thương tích', desc: 'Nếu bạn hoặc ai đó đang gặp nguy hiểm khẩn cấp, hãy liên hệ ngay người thân hoặc cơ quan y tế địa phương.', examples: ['Khuyến khích hoặc hướng dẫn tự gây thương tích', 'Chia sẻ nội dung cổ xúy rối loạn ăn uống'] }
    },
    {
      id: 'impersonation', title: 'Giả mạo người khác',
      subTitle: 'Họ đang giả mạo ai?',
      subs: ['Tôi', 'Một người bạn', 'Một người nổi tiếng hoặc người của công chúng'],
      confirm: { title: 'Giả mạo người khác', desc: 'Tài khoản giả mạo danh tính người khác để lừa đảo hoặc bôi nhọ sẽ bị xử lý nghiêm.', examples: ['Sử dụng tên, ảnh đại diện của bạn để nhắn tin lừa bạn bè', 'Mạo danh người quen để vay tiền'] }
    },
    {
      id: 'violence', title: 'Hành vi bạo lực hoặc tổ chức nguy hiểm',
      subTitle: 'Câu nào mô tả đúng nhất về vấn đề này?',
      subs: ['Khủng bố', 'Buôn người', 'Nội dung bạo lực hoặc phản cảm', 'Biểu tượng hoặc ngôn từ gây thù ghét', 'Tội phạm có tổ chức'],
      confirm: { title: 'Hành vi bạo lực hoặc nguy hiểm', desc: 'Chúng tôi nghiêm cấm mọi nội dung đe dọa bạo lực, kích động thù ghét hoặc hoạt động tội phạm.', examples: ['Đe dọa hành hung hoặc gây thương tích', 'Phát tán hình ảnh/video bạo lực cực đoan'] }
    },
    {
      id: 'nudity', title: 'Ảnh khỏa thân hoặc hoạt động tình dục',
      subTitle: 'Câu nào mô tả đúng nhất về vấn đề này?',
      subs: ['Đe dọa chia sẻ ảnh khỏa thân', 'Ảnh khỏa thân hoặc nội dung người lớn', 'Bóc lột tình dục', 'Mại dâm', 'Liên quan đến người dưới 18 tuổi'],
      confirm: { title: 'Ảnh khỏa thân hoặc hoạt động tình dục', desc: 'Nội dung nhạy cảm, khiêu dâm hoặc đe dọa phát tán ảnh riêng tư sẽ bị gỡ bỏ và khóa tài khoản vi phạm.', examples: ['Gửi ảnh/video nhạy cảm không mong muốn', 'Đe dọa tung ảnh riêng tư để tống tiền'] }
    },
    {
      id: 'restricted', title: 'Bán hoặc quảng bá mặt hàng bị hạn chế',
      subTitle: 'Sản phẩm nào được bán hoặc quảng bá?',
      subs: ['Chất cấm, chất gây nghiện', 'Vũ khí', 'Động vật', 'Khác'],
      confirm: { title: 'Bán mặt hàng bị hạn chế', desc: 'Không được phép mua bán chất cấm, vũ khí hoặc hàng hóa trái pháp luật trên S-Chat.', examples: ['Chào bán chất kích thích, vũ khí', 'Quảng bá giao dịch hàng cấm'] }
    },
    {
      id: 'scam', title: 'Lừa đảo hoặc gian lận',
      confirm: {
        title: 'Lừa đảo hoặc gian lận',
        desc: 'Chúng tôi dựa vào đội ngũ kiểm duyệt để xem xét tin nhắn vi phạm. Nếu phát hiện lừa đảo, chúng tôi sẽ xử lý tài khoản mà bạn báo cáo.',
        examples: [
          'Bạn nhận được tin nhắn thông báo rằng bạn đã thắng giải của một cuộc thi mà bạn không tham gia',
          'Ai đó nói rằng mình có rất nhiều tiền và đề nghị mua đồ cho bạn để làm quen',
          'Ai đó đề nghị trả tiền cho bạn để bạn thích bài viết hoặc chuyển khoản nhận hoa hồng'
        ]
      }
    },
    {
      id: 'other', title: 'Khác',
      subTitle: 'Có phải là một trong những vấn đề này không?',
      subs: ['Vấn đề kỹ thuật', 'Spam', 'Bị hack', 'Vấn đề khác'],
      confirm: { title: 'Báo cáo vấn đề khác', desc: 'Mô tả hoặc gửi báo cáo đoạn chat này để quản trị viên S-Chat hỗ trợ kiểm tra.', examples: ['Gửi tin nhắn rác liên tục (Spam)', 'Tài khoản bị chiếm quyền điều khiển gửi link lạ'] }
    }
  ];

  const ov = el('div', 'fixed inset-0 z-[195] bg-[#18191B] text-gray-100 flex flex-col justify-between overflow-hidden');
  ov.id = 'chatReportModal';
  const hd = el('div', 'cmv-top px-4 pb-2 flex items-center justify-between shrink-0');
  const leftBtn = el('button', 'text-sm font-bold text-blue-400 py-1 px-1'); leftBtn.type = 'button';
  hd.append(leftBtn, el('span', 'w-8'));
  const body = el('div', 'flex-1 min-h-0 overflow-y-auto px-4 py-2 space-y-4');
  const foot = el('div', 'cmv-bot hidden px-4 pt-3 border-t border-white/10 space-y-2.5 shrink-0');
  ov.append(hd, body, foot);
  document.body.append(ov);

  const stack = [{ step: 'root' }];
  const draw = () => {
    const cur = stack[stack.length - 1];
    body.replaceChildren(); foot.replaceChildren(); foot.classList.add('hidden');
    if (stack.length === 1) {
      leftBtn.textContent = 'Hủy'; leftBtn.className = 'text-sm font-bold text-blue-400 py-1 px-1';
      leftBtn.onclick = () => ov.remove();
    } else {
      leftBtn.innerHTML = '<i class="fas fa-chevron-left text-lg"></i>'; leftBtn.className = 'w-9 h-9 rounded-full hover:bg-white/10 flex items-center justify-start text-gray-200';
      leftBtn.onclick = () => { stack.pop(); draw(); };
    }

    if (cur.step === 'root') {
      body.innerHTML = `<div class="space-y-2"><h2 class="text-xl font-extrabold">Chọn vấn đề bạn muốn báo cáo</h2><p class="text-xs sm:text-sm text-gray-400 leading-relaxed">Chúng tôi sẽ không cho người đó biết ai đã báo cáo họ. Nếu ai đó đang gặp nguy hiểm, đừng chần chừ mà hãy gọi ngay cho dịch vụ khẩn cấp tại địa phương.</p></div>`;
      const list = el('div', 'divide-y divide-white/10');
      CATEGORIES.forEach(cat => {
        const b = el('button', 'w-full flex items-center justify-between py-4 text-left text-sm sm:text-base font-medium hover:bg-white/5 px-1');
        b.type = 'button';
        b.append(el('span', '', cat.title), el('i', 'fas fa-chevron-right text-xs text-gray-400'));
        b.onclick = () => {
          stack.push(cat.subs ? { step: 'sub', cat } : { step: 'confirm', cat, sub: '' });
          draw();
        };
        list.append(b);
      });
      body.append(list);
    } else if (cur.step === 'sub') {
      body.append(el('h2', 'text-xl font-extrabold pb-1', cur.cat.subTitle || 'Chọn chi tiết vấn đề'));
      const list = el('div', 'divide-y divide-white/10');
      cur.cat.subs.forEach(sub => {
        const b = el('button', 'w-full flex items-center justify-between py-4 text-left text-sm sm:text-base font-medium hover:bg-white/5 px-1');
        b.type = 'button';
        b.append(el('span', '', sub), el('i', 'fas fa-chevron-right text-xs text-gray-400'));
        b.onclick = () => {
          if (sub === 'Vấn đề kỹ thuật' && typeof openReportModal === 'function') { ov.remove(); openReportModal(); return; }
          stack.push({ step: 'confirm', cat: cur.cat, sub });
          draw();
        };
        list.append(b);
      });
      body.append(list);
    } else if (cur.step === 'confirm') {
      const cf = cur.cat.confirm;
      body.innerHTML = `
        <div class="pt-4 pb-2 flex justify-center"><span class="w-16 h-16 rounded-2xl bg-blue-600/20 text-blue-400 flex items-center justify-center text-3xl shadow-lg"><i class="fas fa-comment-dots"></i></span></div>
        <div class="space-y-2">
          <h2 class="text-xl font-extrabold">${cf.title}${cur.sub ? ` · ${cur.sub}` : ''}</h2>
          <p class="text-xs sm:text-sm text-gray-300 leading-relaxed">${cf.desc}</p>
        </div>
        <div class="space-y-3 pt-2">
          <div class="font-bold text-sm">Ví dụ về những gì bạn nên báo cáo:</div>
          <div class="space-y-2.5 text-xs sm:text-sm text-gray-300">${cf.examples.map(ex => `<div class="flex items-start gap-3"><i class="fas fa-check text-gray-400 mt-1"></i><span>${ex}</span></div>`).join('')}</div>
        </div>`;

      foot.classList.remove('hidden');
      foot.append(el('div', 'text-[11px] text-gray-400 text-center leading-snug', 'Gửi các tin nhắn mới đây từ cuộc trò chuyện này cho quản trị viên S-Chat (phicao2kk@gmail.com) xem xét.'));
      const sendB = el('button', 'w-full py-3 rounded-xl bg-[#1877f2] hover:bg-[#166fe5] text-white font-bold text-sm', 'Gửi báo cáo');
      sendB.type = 'button';
      sendB.onclick = async () => {
        sendB.disabled = true; sendB.textContent = 'Đang gửi báo cáo...';
        try {
          const roomRef = info.isGroup ? root.child(`groups/${info.gid}/messages`) : root.child('chats/' + roomOf(info.peerUid));
          const snap = await roomRef.limitToLast(10).once('value');
          const recent = Object.values(snap.val() || {}).filter(m => m && !m.recalled).map(m => `${users[m.uid]?.name || m.uid}: ${m.text || (m.img ? '[Ảnh]' : (m.video ? '[Video]' : '[Tệp]'))}`);
          const payload = {
            reporterUid: me.uid,
            reporterName: users[me.uid]?.name || me.email || 'User',
            targetKey: key,
            targetName: info.title || '',
            targetUid: info.peerUid || null,
            targetGid: info.gid || null,
            category: cur.cat.title,
            subCategory: cur.sub || '',
            recentMessages: recent,
            at: TS
          };
          await root.child('reports').push(payload);
          if (location.protocol !== 'file:') {
            fetch('/api/report', {
              method: 'POST',
              headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
              body: JSON.stringify({
                subject: `[S-Chat Báo cáo vi phạm] ${cur.cat.title}`,
                from_name: payload.reporterName,
                email: me.email || 'no-reply@schat.app',
                message: `Người báo cáo: ${payload.reporterName} (${me.uid})\nĐối tượng bị báo cáo: ${payload.targetName} (${info.peerUid || info.gid})\nLý do: ${cur.cat.title}${cur.sub ? ' -> ' + cur.sub : ''}\n\n10 tin nhắn gần nhất:\n${recent.join('\n') || '(Trống)'}`
              })
            }).catch(() => {});
          }
          ov.remove();
          showToast('Đã gửi báo cáo tới quản trị viên S-Chat', 'emerald');
        } catch (err) {
          sendB.disabled = false; sendB.textContent = 'Gửi báo cáo'; fail(err);
        }
      };
      foot.append(sendB);
    }
  };
  draw();
}

/* ================== 9. ADMIN DASHBOARD (CHỈ HIỆN VỚI phicao2kk@gmail.com) ================== */
function showBannedScreen(reason) {
  if ($('bannedOverlay')) return;
  const ov = el('div', 'fixed inset-0 z-[9998] bg-[#0F1012] text-white flex items-center justify-center p-5 text-center');
  ov.id = 'bannedOverlay';
  ov.innerHTML = `<div class="glass-card w-full max-w-sm p-6 space-y-4 border-red-500/40"><div class="text-4xl">🚫</div><h2 class="text-xl font-extrabold text-red-400">Tài khoản đã bị khóa</h2><p class="text-xs sm:text-sm text-gray-300 leading-relaxed">${reason || 'Tài khoản của bạn đã tạm khóa do vi phạm tiêu chuẩn cộng đồng S-Chat Social.'}</p><button type="button" onclick="logoutNow()" class="w-full py-2.5 rounded-xl bg-red-600 hover:bg-red-500 text-white font-bold text-sm">Đăng xuất</button></div>`;
  document.body.append(ov);
}

function getAllAdminFeedbacks() {
  const arr = [];
  Object.entries(users || {}).forEach(([uid, u]) => {
    Object.entries(u?.feedbackReports || {}).forEach(([fid, f]) => {
      arr.push({ uid, fid, ...f });
    });
  });
  return arr.sort((a, b) => (b.at || 0) - (a.at || 0));
}

function updateAdminReportBadges() {
  if (typeof isAdmin !== 'function' || !isAdmin()) return;
  const repOpen = Object.values(window._adminReports || {}).filter(r => r && r.status !== 'resolved').length;
  const fbCnt = getAllAdminFeedbacks().filter(f => !f.resolved).length;
  const tot = repOpen + fbCnt;
  [$('adminMenuBadge'), $('mobAdminBadge')].forEach(b => {
    if (!b) return;
    b.textContent = tot > 99 ? '99+' : String(tot);
    b.classList.toggle('hidden', tot === 0);
  });
}

function openAdminDashboardModal() {
  if (typeof isAdmin !== 'function' || !isAdmin()) return showToast('Chỉ quản trị viên mới có quyền truy cập', 'red');
  $('adminDashModal')?.remove();
  let tab = 'reports', kw = '';

  const ov = el('div', 'fixed inset-0 z-[196] bg-black/80 backdrop-blur-sm flex items-center justify-center p-0 sm:p-4');
  ov.id = 'adminDashModal';
  const card = el('div', 'glass-card w-full max-w-3xl h-[100dvh] sm:h-[88vh] sm:rounded-2xl rounded-none flex flex-col overflow-hidden shadow-2xl');

  const hd = el('div', 'px-4 py-3.5 border-b border-white/10 flex items-center justify-between shrink-0 bg-[#18191B]');
  hd.innerHTML = `<div class="flex items-center gap-2"><span class="w-8 h-8 rounded-full bg-amber-500/20 text-amber-400 flex items-center justify-center"><i class="fas fa-shield-alt"></i></span><div><h3 class="font-extrabold text-base leading-tight">Bảng Quản trị S-Chat</h3><div class="text-[11px] text-gray-400">Admin: ${me.email}</div></div></div>`;
  const xB = el('button', 'w-8 h-8 rounded-full bg-[#242526] text-gray-300 text-sm', '✕');
  xB.type = 'button'; xB.onclick = () => { window._redrawAdminDash = null; ov.remove(); };
  hd.append(xB);

  const tabs = el('div', 'px-3 pt-2.5 pb-2 border-b border-white/10 flex flex-wrap items-center gap-1.5 text-xs font-bold shrink-0');
  const body = el('div', 'p-4 space-y-3 overflow-y-auto flex-1');

  const draw = () => {
    const repList = Object.entries(window._adminReports || {}).sort((a, b) => (b[1].at || 0) - (a[1].at || 0));
    const fbList = getAllAdminFeedbacks();

    tabs.replaceChildren();
    [
      ['reports', `🚨 Báo cáo chat (${repList.filter(([, r]) => r.status !== 'resolved').length})`],
      ['feedback', `🐛 Sự cố / Góp ý (${fbList.filter(f => !f.resolved).length})`],
      ['users', `👥 User (${Object.keys(users).length})`],
      ['posts', `📝 Bài viết (${Object.keys(posts).length})`]
    ].forEach(([id, lb]) => {
      const b = el('button', `px-3 py-1.5 rounded-full ${tab === id ? 'bg-amber-500 text-black' : 'bg-[#242526] text-gray-300 hover:bg-white/10'}`, lb);
      b.type = 'button'; b.onclick = () => { tab = id; kw = ''; draw(); };
      tabs.append(b);
    });

    body.replaceChildren();

    if (tab === 'reports') {
      if (!repList.length) return body.append(el('div', 'text-xs text-gray-400 text-center py-10', 'Chưa có báo cáo vi phạm đoạn chat nào (hoặc hãy thêm rule "reports" trong Firebase).'));
      repList.forEach(([rid, r]) => {
        const done = r.status === 'resolved';
        const box = el('div', `p-3.5 rounded-2xl bg-[#242526] border ${done ? 'border-white/10 opacity-70' : 'border-rose-500/40'} space-y-2 text-xs`);
        box.innerHTML = `
          <div class="flex items-center justify-between gap-2">
            <span class="px-2 py-0.5 rounded-full font-bold ${done ? 'bg-emerald-500/20 text-emerald-400' : 'bg-rose-500/20 text-rose-400'}">${done ? '✓ Đã xử lý' : '● Chờ xử lý'} · ${r.category || 'Vi phạm'}${r.subCategory ? ' (' + r.subCategory + ')' : ''}</span>
            <span class="text-gray-400">${fmtTime(r.at)}</span>
          </div>
          <div><b>Người báo cáo:</b> ${r.reporterName || r.reporterUid}</div>
          <div><b>Đối tượng bị báo cáo:</b> <span class="text-amber-300 font-bold">${r.targetName || r.targetUid || r.targetGid}</span></div>
          <div class="p-2.5 rounded-xl bg-black/30 border border-white/10 space-y-1 max-h-36 overflow-y-auto">
            <div class="text-[11px] font-bold text-gray-400">10 tin nhắn bằng chứng:</div>
            ${(r.recentMessages || []).map(m => `<div class="text-gray-200">${String(m).replace(/</g, '&lt;')}</div>`).join('') || '<div class="text-gray-500">(Không có tin nhắn)</div>'}
          </div>`;
        const acts = el('div', 'flex flex-wrap gap-1.5 pt-1 font-bold');
        if (r.targetUid) {
          const isBanned = !!users[r.targetUid]?.bannedByAdmin;
          const banB = el('button', `px-3 py-1.5 rounded-lg ${isBanned ? 'bg-emerald-600 text-white' : 'bg-red-600 text-white'}`, isBanned ? '🔓 Mở khóa nick' : '🚫 Khóa tài khoản');
          banB.onclick = async () => {
            await root.child(`users/${r.targetUid}/bannedByAdmin`).set(isBanned ? null : true).catch(fail);
            showToast(isBanned ? 'Đã mở khóa tài khoản' : 'Đã khóa tài khoản vi phạm!', isBanned ? 'emerald' : 'red');
            draw();
          };
          const pfB = el('button', 'px-3 py-1.5 rounded-lg bg-white/10 hover:bg-white/15', '👁️ Trang cá nhân');
          pfB.onclick = () => { ov.remove(); openProfilePage(r.targetUid); };
          acts.append(banB, pfB);
        }
        const aiB = el('button', 'px-3 py-1.5 rounded-lg bg-violet-600 hover:bg-violet-500 text-white', '🤖 AI Phân tích');
        aiB.onclick = async () => {
          aiB.disabled = true; aiB.textContent = '⏳ Đang đọc...';
          try {
            const res = await callAiApi({ action: 'analyze-report', category: r.category, recentMessages: r.recentMessages || [] });
            openWebDialog({ title: '🤖 Kết luận của AI', msg: res.analysis || 'Không phân tích được.', okText: 'Đã hiểu', danger: false });
          } catch (err) { fail(err); }
          aiB.disabled = false; aiB.textContent = '🤖 AI Phân tích';
        };
        acts.append(aiB);
        const resB = el('button', 'px-3 py-1.5 rounded-lg bg-blue-600 text-white', done ? 'Mở lại' : '✅ Đã xử lý');
        resB.onclick = () => root.child(`reports/${rid}/status`).set(done ? null : 'resolved').catch(fail);
        const delB = el('button', 'px-3 py-1.5 rounded-lg bg-white/10 text-red-400', '🗑️ Xóa');
        delB.onclick = () => root.child(`reports/${rid}`).remove().catch(fail);
        acts.append(resB, delB); box.append(acts); body.append(box);
      });
    } else if (tab === 'feedback') {
      if (!fbList.length) return body.append(el('div', 'text-xs text-gray-400 text-center py-10', 'Chưa có báo cáo sự cố / góp ý nào.'));
      fbList.forEach(f => {
        const box = el('div', `p-3.5 rounded-2xl bg-[#242526] border ${f.resolved ? 'border-white/10 opacity-70' : 'border-amber-500/40'} space-y-2 text-xs`);
        box.innerHTML = `
          <div class="flex items-center justify-between gap-2"><b>${String(f.name || 'User').replace(/</g, '&lt;')} (${String(f.email || '').replace(/</g, '&lt;')})</b><span class="text-gray-400 shrink-0">${fmtTime(f.at)}</span></div>
          <div class="p-2.5 rounded-xl bg-black/30 whitespace-pre-wrap text-gray-200">${String(f.detail || '').replace(/</g, '&lt;')}</div>
          <div class="text-[10.5px] text-gray-400 break-all">${String(f.diag || '').replace(/</g, '&lt;')}</div>`;
        if (safeImg(f.img)) {
          const im = el('img', 'w-full max-h-60 object-contain rounded-xl bg-black/50 border border-white/10 cursor-pointer');
          im.src = safeImg(f.img); im.onclick = () => openLightbox(im.src);
          box.append(im);
        }
        const acts = el('div', 'flex gap-1.5 font-bold');
        const chB = el('button', 'px-3 py-1.5 rounded-lg bg-blue-600 text-white', '💬 Nhắn hỗ trợ');
        chB.onclick = () => { ov.remove(); openChat(f.uid); };
        const okB = el('button', 'px-3 py-1.5 rounded-lg bg-emerald-600/25 text-emerald-300', f.resolved ? 'Đã xong' : '✅ Đánh dấu xong');
        okB.onclick = () => root.child(`users/${f.uid}/feedbackReports/${f.fid}/resolved`).set(!f.resolved || null).then(draw).catch(fail);
        const rmB = el('button', 'px-3 py-1.5 rounded-lg bg-red-500/20 text-red-400', 'Xóa');
        rmB.onclick = () => root.child(`users/${f.uid}/feedbackReports/${f.fid}`).remove().then(draw).catch(fail);
        acts.append(chB, okB, rmB); box.append(acts); body.append(box);
      });
    } else if (tab === 'users') {
      const sInp = el('input', 'w-full bg-[#242526] border border-white/15 rounded-full px-4 py-2 text-xs outline-none');
      sInp.placeholder = 'Tìm tên, email hoặc UID...'; sInp.value = kw;
      const list = el('div', 'space-y-2');
      const drawU = () => {
        list.replaceChildren();
        const q = kw.toLowerCase();
        Object.entries(users).filter(([u, v]) => u !== me.uid && (!q || (v.name || '').toLowerCase().includes(q) || (v.email || '').toLowerCase().includes(q) || u.toLowerCase().includes(q))).forEach(([uid, u]) => {
          const banned = !!u.bannedByAdmin;
          const r = el('div', 'p-2.5 rounded-xl bg-[#242526] flex items-center justify-between gap-2 text-xs');
          const l = el('div', 'flex items-center gap-2.5 min-w-0 cursor-pointer'); l.onclick = () => { ov.remove(); openProfilePage(uid); };
          l.append(makeAvatar(uid, 'w-9 h-9 text-xs', false), (() => { const d = el('div', 'min-w-0'); d.append(el('div', 'font-bold truncate', u.name || 'User'), el('div', 'text-[10.5px] text-gray-400 truncate', u.email || uid)); return d; })());
          const b = el('button', `px-3 py-1.5 rounded-lg font-bold shrink-0 ${banned ? 'bg-emerald-600 text-white' : 'bg-red-600/25 text-red-400 hover:bg-red-600 hover:text-white'}`, banned ? '🔓 Mở khóa' : '🚫 Khóa');
          b.onclick = () => root.child(`users/${uid}/bannedByAdmin`).set(banned ? null : true).then(drawU).catch(fail);
          r.append(l, b); list.append(r);
        });
      };
      sInp.oninput = () => { kw = sInp.value.trim(); drawU(); };
      drawU(); body.append(sInp, list);
    } else if (tab === 'posts') {
      Object.entries(posts).reverse().slice(0, 30).forEach(([pid, p]) => {
        const r = el('div', 'p-3 rounded-xl bg-[#242526] flex items-center justify-between gap-2 text-xs');
        const l = el('div', 'min-w-0 flex-1 cursor-pointer'); l.onclick = () => { ov.remove(); openSinglePost(pid, p.uid); };
        l.append(el('div', 'font-bold text-blue-400', `${users[p.uid]?.name || 'User'} · ${fmtTime(p.at)}`), el('div', 'truncate text-gray-200', p.text || '[Bài viết có ảnh]'));
        const del = el('button', 'px-3 py-1.5 rounded-lg bg-red-600/25 text-red-400 font-bold shrink-0', '🗑️ Xóa');
        del.onclick = async () => { if (await webConfirm('Admin xóa bài viết này?', 'Xóa', true)) { await root.child(`posts/${pid}`).remove().catch(fail); draw(); } };
        r.append(l, del); body.append(r);
      });
    }
  };
  window._redrawAdminDash = draw;
  draw();
  card.append(hd, tabs, body); ov.append(card);
  ov.onclick = e => { if (e.target === ov) { window._redrawAdminDash = null; ov.remove(); } };
  document.body.append(ov);
}