/* PROFILE PAGE + FRIENDS + AVATAR CROPPER + FACEBOOK-STYLE EDIT PROFILE & HIGHLIGHTS */
let profileSearchTerm = '', _viewAsPublic = false, profilePostLimit = 15;

function setOdometer(elNode, num) {
  const s = String(num);
  elNode.replaceChildren(...s.split('').map(ch => {
    const col = el('span', 'u054-col'); col.style.setProperty('--d', ch);
    for (let i = 0; i < 10; i++) col.append(el('span', '', String(i)));
    return col;
  }));
}

function getMutualFriends(uid) {
  const a = friendsMap[me.uid] || {}, b = friendsMap[uid] || {};
  return Object.keys(a).filter(x => b[x]);
}

function makeFriendButton(uid, cls = 'text-xs sm:text-sm font-semibold px-3.5 py-2 rounded-xl') {
  const areFriends = !!(friendsMap[me.uid] && friendsMap[me.uid][uid]);
  const incoming = !!friendReqs[uid];
  const sent = !!(users[me.uid]?.sentReqs?.[uid]);
  const btn = el('button');
  if (areFriends) {
    btn.className = cls + ' bg-[#242526] border border-white/10 text-gray-200 hover:bg-red-500/20 hover:text-red-300';
    btn.textContent = '✓ Bạn bè';
    btn.onclick = async () => { if (await webConfirm('Hủy kết bạn với người này?', 'Hủy kết bạn', true)) unfriend(uid); };
  } else if (incoming) {
    btn.className = cls + ' bg-blue-600 hover:bg-blue-500 text-white';
    btn.textContent = 'Chấp nhận';
    btn.onclick = () => acceptFriend(uid);
  } else if (sent) {
    btn.className = cls + ' bg-amber-500/15 border border-amber-500/30 text-amber-300 hover:bg-red-500/20 hover:text-red-300';
    btn.textContent = 'Hủy lời mời';
    btn.onclick = () => cancelFriendReq(uid);
  } else {
    btn.className = cls + ' bg-blue-600 hover:bg-blue-500 text-white';
    btn.textContent = '+ Kết bạn';
    btn.onclick = () => sendFriendReq(uid);
  }
  return btn;
}

function findUidByUsername(uname) {
  const clean = String(uname || '').replace(/^@/, '').trim().toLowerCase();
  if (!clean) return null;
  const hit = Object.entries(users || {}).find(([, u]) => (u?.username || '').toLowerCase() === clean);
  return hit ? hit[0] : null;
}

window._countedPfVisits = window._countedPfVisits || {};
function recordProfileVisit(targetUid) {
  if (!me || me.isOfflineMock || !targetUid || targetUid === '__not_found__' || targetUid === me.uid || isBlocked(targetUid)) return;
  if (typeof _usersLoaded !== 'undefined' && _usersLoaded && !users[targetUid]) return;
  const now = Date.now();
  if (window._countedPfVisits[targetUid] && now - window._countedPfVisits[targetUid] < 300000) return;
  window._countedPfVisits[targetUid] = now;

  const inc = firebase.database.ServerValue.increment(1);
  const onErr = err => {
    delete window._countedPfVisits[targetUid];
    console.warn('Profile visit write error:', err?.code || err?.message || err);
  };
  root.child(`users/${targetUid}/visitsCount`).set(inc).catch(onErr);
  root.child(`users/${targetUid}/visitsNew`).set(inc).catch(() => {});
  root.child(`users/${targetUid}/recentVisitors/${me.uid}`).set({ at: TS }).catch(() => {});
}

function openVisitorsModal(uid) {
  if (!me || uid !== me.uid) return;
  $('visitorsModal')?.remove();
  const u = users[me.uid] || {};
  if (u.visitsNew) {
    root.child(`users/${me.uid}/visitsNew`).remove().catch(() => {});
    u.visitsNew = 0;
    if ($('pfVisitNewBadge')) $('pfVisitNewBadge').classList.add('hidden');
  }
  const list = Object.entries(u.recentVisitors || {})
    .filter(([vuid]) => vuid !== me.uid && !isBlocked(vuid))
    .sort((a, b) => (b[1]?.at || 0) - (a[1]?.at || 0));
  const totalCount = Math.max(u.visitsCount || 0, list.length);

  const ov = el('div', 'fixed inset-0 z-[115] bg-black/75 backdrop-blur-sm flex items-end sm:items-center justify-center p-0 sm:p-4');
  ov.id = 'visitorsModal';
  const card = el('div', 'glass-card w-full max-w-md rounded-b-none sm:rounded-2xl max-h-[75vh] flex flex-col overflow-hidden shadow-2xl');
  card.style.animation = 'popIn .16s var(--ux-spring)';
  card.innerHTML = `<div class="px-4 py-3.5 border-b border-white/10 flex items-center justify-between"><h3 class="font-extrabold text-base">👣 Khách ghé thăm (${totalCount} lượt)</h3><button type="button" id="visClose" class="w-8 h-8 rounded-full bg-[#242526] text-gray-300 text-sm">✕</button></div><div id="visBody" class="p-3 space-y-1.5 overflow-y-auto flex-1"></div>`;
  ov.append(card); document.body.append(ov);

  const body = $('visBody');
  if (!list.length) body.append(el('div', 'text-xs text-gray-400 py-8 text-center', 'Chưa có ai ghé thăm trang cá nhân của bạn gần đây.'));
  list.forEach(([vuid, info]) => {
    const r = el('div', 'flex items-center justify-between gap-2.5 p-2 rounded-xl hover:bg-white/5');
    const l = el('div', 'flex items-center gap-3 min-w-0 flex-1 cursor-pointer');
    l.onclick = () => { ov.remove(); openProfilePage(vuid); };
    l.append(makeAvatar(vuid, 'w-10 h-10 text-sm'), (() => {
      const d = el('div', 'min-w-0');
      d.append(el('div', 'font-bold text-sm truncate', users[vuid]?.name || 'Người dùng'), el('div', 'text-[11px] text-gray-400', `Đã ghé thăm ${fmtTime(info?.at)}`));
      return d;
    })());
    const msgB = el('button', 'px-3 py-1.5 rounded-xl bg-blue-600/20 text-blue-400 text-xs font-bold shrink-0', 'Nhắn');
    msgB.onclick = () => { ov.remove(); openChat(vuid); };
    r.append(l, msgB); body.append(r);
  });
  $('visClose').onclick = () => ov.remove();
  ov.onclick = e => { if (e.target === ov) ov.remove(); };
}

function openProfilePage(uid) {
  hideAllViews(); viewingProfileUid = uid || me.uid; viewMode = 'profile'; profileTab = 'all'; profileSearchTerm = ''; _viewAsPublic = false; profilePostLimit = 15;
  $('profileLayout').classList.remove('hidden');
  $('navProfile')?.classList.toggle('text-blue-400', viewingProfileUid === me.uid);
  if (viewingProfileUid === me.uid) { moveRail(2); document.querySelectorAll('.u041-tab').forEach(b => b.classList.remove('is-cur')); }
  else recordProfileVisit(viewingProfileUid);
  renderProfilePage(); window.scrollTo({ top: 0, behavior: 'smooth' });
  const targetUid = viewingProfileUid;
  if (me && !me.isOfflineMock && targetUid && targetUid !== '__not_found__') {
    root.child('posts').orderByChild('uid').equalTo(targetUid).limitToLast(50).once('value', snap => {
      const extra = snap.val() || {};
      let added = false;
      Object.entries(extra).forEach(([pid, p]) => {
        if (!posts[pid]) { posts[pid] = p; added = true; }
      });
      if (added && viewMode === 'profile' && viewingProfileUid === targetUid) renderProfilePage();
    }).catch(() => {});
    if (targetUid !== me.uid && !friendsMap[targetUid]) {
      root.child('friends/' + targetUid).once('value', snap => {
        friendsMap[targetUid] = snap.val() || {};
        if (viewMode === 'profile' && viewingProfileUid === targetUid) renderProfilePage();
      }).catch(() => {});
    }
  }
}

function setProfileTab(tab) {
  profileTab = tab;
  ['All', 'About', 'Friends', 'Photos'].forEach(k => $('pfTab' + k).classList.toggle('active', tab === k.toLowerCase()));
  renderProfilePage();
}

async function setCoverDataUrl(cover) {
  if (!cover) return;
  try {
    await root.child('users/' + me.uid).update({ cover });
    await root.child('posts').push({ uid: me.uid, actionText: 'đã cập nhật ảnh bìa.', text: '', img: cover, at: TS });
    showToast('Đã cập nhật ảnh bìa', 'emerald');
    return cover;
  } catch (err) { fail(err); }
}

async function uploadCoverFile(f) {
  if (!f) return;
  try {
    const cover = await compressImage(f, 1200, .72);
    return await setCoverDataUrl(cover);
  } catch (err) { fail(err); }
}

if ($('pfCoverFile')) {
  $('pfCoverFile').onchange = async e => {
    const f = e.target.files[0]; e.target.value = '';
    if (f) await uploadCoverFile(f);
  };
}

function dataUrlToFile(dataUrl, name = 'photo.jpg') {
  const [head, b64] = String(dataUrl || '').split(',');
  const mime = (head.match(/:(.*?);/) || [])[1] || 'image/jpeg';
  const bin = atob(b64 || ''), u8 = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) u8[i] = bin.charCodeAt(i);
  return new File([u8], name, { type: mime });
}

function buildPresetCoverDataUrl(c1, c2, c3, w = 960, h = 540) {
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  const ctx = c.getContext('2d');
  const g = ctx.createLinearGradient(0, 0, w, h);
  g.addColorStop(0, c1); g.addColorStop(0.55, c2); g.addColorStop(1, c3);
  ctx.fillStyle = g; ctx.fillRect(0, 0, w, h);
  ctx.fillStyle = 'rgba(255,255,255,.12)';
  ctx.beginPath(); ctx.arc(w * 0.82, h * 0.24, Math.min(w, h) * 0.34, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,.07)';
  ctx.beginPath(); ctx.arc(w * 0.18, h * 0.82, Math.min(w, h) * 0.42, 0, Math.PI * 2); ctx.fill();
  return c.toDataURL('image/jpeg', 0.86);
}

function openCoverActionSheet() {
  if (!me) return;
  $('coverActionSheet')?.remove();
  const coverSrc = safeImg(users[me.uid]?.cover);
  const ov = el('div', 'fixed inset-0 z-[112] bg-black/65 backdrop-blur-xs flex items-end sm:items-center justify-center p-0 sm:p-4');
  ov.id = 'coverActionSheet';
  const sheet = el('div', 'glass-card w-full max-w-md rounded-b-none sm:rounded-2xl p-4 pb-6 space-y-1.5 shadow-2xl');
  sheet.style.animation = 'popIn .16s var(--ux-spring)';
  sheet.innerHTML = `<div class="w-10 h-1 rounded-full bg-white/25 mx-auto mb-2"></div>`;

  if (coverSrc) {
    const viewB = el('button', 'w-full flex items-center gap-3.5 p-3.5 rounded-xl hover:bg-white/10 text-left font-bold text-sm sm:text-base');
    viewB.type = 'button';
    viewB.innerHTML = '<span class="w-9 h-9 rounded-full bg-[#242526] flex items-center justify-center text-sm shrink-0"><i class="fas fa-image"></i></span><span>Xem ảnh bìa</span>';
    viewB.onclick = () => { ov.remove(); openLightbox(coverSrc); };
    sheet.append(viewB);
  }

  const upLbl = el('label', 'w-full flex items-center gap-3.5 p-3.5 rounded-xl hover:bg-white/10 text-left font-bold text-sm sm:text-base cursor-pointer');
  upLbl.innerHTML = '<span class="w-9 h-9 rounded-full bg-[#242526] flex items-center justify-center text-sm shrink-0"><i class="fas fa-upload"></i></span><span>Tải ảnh lên</span>';
  const upIn = el('input'); upIn.type = 'file'; upIn.accept = 'image/*'; upIn.className = 'hidden';
  upIn.onchange = async () => {
    const f = upIn.files[0]; if (!f) return;
    ov.remove();
    await uploadCoverFile(f);
  };
  upLbl.append(upIn);

  const pickB = el('button', 'w-full flex items-center gap-3.5 p-3.5 rounded-xl hover:bg-white/10 text-left font-bold text-sm sm:text-base');
  pickB.type = 'button';
  pickB.innerHTML = '<span class="w-9 h-9 rounded-full bg-[#242526] flex items-center justify-center text-sm shrink-0"><i class="fas fa-images"></i></span><span>Chọn ảnh bìa</span>';
  pickB.onclick = () => { ov.remove(); openPickProfilePhotoModal('cover'); };

  sheet.append(upLbl, pickB);
  ov.append(sheet);
  ov.onclick = e => { if (e.target === ov) ov.remove(); };
  document.body.append(ov);
}

function openPickProfilePhotoModal(target = 'avatar') {
  if (!me) return;
  $('pickProfilePhotoModal')?.remove();
  const isAv = target === 'avatar';

  const saveAvatar = async dataUrl => {
    await root.child('users/' + me.uid).update({ avatar: dataUrl }).catch(fail);
    await root.child('posts').push({ uid: me.uid, actionText: 'đã cập nhật ảnh đại diện.', text: '', img: dataUrl, at: TS }).catch(() => {});
    showToast('Đã cập nhật ảnh đại diện', 'emerald');
  };

  const handleFile = f => {
    if (!f) return;
    ov.remove();
    if (isAv) openAvatarCropModal(f, saveAvatar);
    else uploadCoverFile(f);
  };

  const handleDataUrl = async src => {
    if (!src) return;
    if (isAv) {
      ov.remove();
      try { openAvatarCropModal(dataUrlToFile(src), saveAvatar); } catch (e) { fail(e); }
    } else {
      ov.remove();
      await setCoverDataUrl(src);
    }
  };

  const ov = el('div', 'fixed inset-0 z-[114] bg-[#0F1012] sm:bg-black/80 sm:backdrop-blur-sm flex items-center justify-center p-0 sm:p-4');
  ov.id = 'pickProfilePhotoModal';
  const card = el('div', 'glass-card w-full max-w-lg h-[100dvh] sm:h-[86vh] sm:rounded-2xl rounded-none flex flex-col overflow-hidden shadow-2xl');

  const hd = el('div', 'safe-top px-4 py-3 border-b border-white/10 flex items-center justify-between shrink-0 bg-[#18191B]');
  const cancelB = el('button', 'text-sm font-bold text-gray-200 hover:text-white', 'Hủy'); cancelB.type = 'button';
  cancelB.onclick = () => ov.remove();
  const camLbl = el('label', 'w-9 h-9 rounded-full hover:bg-white/10 flex items-center justify-center text-base cursor-pointer');
  camLbl.title = 'Chụp ảnh hoặc chọn từ máy'; camLbl.innerHTML = '<i class="fas fa-camera"></i>';
  const camIn = el('input'); camIn.type = 'file'; camIn.accept = 'image/*'; camIn.capture = isAv ? 'user' : 'environment'; camIn.className = 'hidden';
  camIn.onchange = () => handleFile(camIn.files[0]);
  camLbl.append(camIn);
  hd.append(cancelB, el('h3', 'font-extrabold text-base sm:text-lg', 'Chọn ảnh'), camLbl);

  const body = el('div', 'p-4 space-y-5 overflow-y-auto flex-1');

  // Nút tải ảnh từ thiết bị
  const upRow = el('div', 'grid grid-cols-2 gap-2.5');
  const libLbl = el('label', 'py-3 px-3 rounded-2xl bg-blue-600/20 hover:bg-blue-600/30 border border-blue-500/35 text-blue-400 font-bold text-xs sm:text-sm flex items-center justify-center gap-2 cursor-pointer');
  libLbl.innerHTML = '<i class="fas fa-photo-video"></i><span>Tải ảnh từ máy</span>';
  const libIn = el('input'); libIn.type = 'file'; libIn.accept = 'image/*'; libIn.className = 'hidden';
  libIn.onchange = () => handleFile(libIn.files[0]);
  libLbl.append(libIn);

  const capLbl = el('label', 'py-3 px-3 rounded-2xl bg-[#242526] hover:bg-white/10 border border-white/10 font-bold text-xs sm:text-sm flex items-center justify-center gap-2 cursor-pointer');
  capLbl.innerHTML = '<i class="fas fa-camera"></i><span>Chụp ảnh mới</span>';
  const capIn = el('input'); capIn.type = 'file'; capIn.accept = 'image/*'; capIn.capture = isAv ? 'user' : 'environment'; capIn.className = 'hidden';
  capIn.onchange = () => handleFile(capIn.files[0]);
  capLbl.append(capIn);
  upRow.append(libLbl, capLbl);
  body.append(upRow);

  // Thư viện ảnh đã đăng trên S-Chat
  const u = users[me.uid] || {}, seen = new Set(), myPhotos = [];
  const pushImg = s => { const v = safeImg(s); if (v && !seen.has(v)) { seen.add(v); myPhotos.push(v); } };
  pushImg(u.avatar); pushImg(u.cover);
  Object.values(posts).reverse().forEach(p => { if (p && p.uid === me.uid) getPostImages(p).forEach(pushImg); });
  Object.values(stories).reverse().forEach(s => { if (s && s.uid === me.uid) pushImg(s.img); });

  const libSec = el('div', 'space-y-2.5');
  libSec.append(el('div', 'font-extrabold text-base', 'Thư viện ảnh'));
  if (!myPhotos.length) {
    libSec.append(el('div', 'text-xs text-gray-400 p-4 rounded-xl bg-[#242526] text-center', 'Bạn chưa có ảnh nào trên S-Chat — hãy nhấn "Tải ảnh từ máy" ở trên.'));
  } else {
    const gr = el('div', 'grid grid-cols-3 gap-1.5');
    myPhotos.slice(0, 18).forEach(src => {
      const btn = el('button', 'aspect-square rounded-xl overflow-hidden bg-black border border-white/10 hover:opacity-85 transition');
      btn.type = 'button';
      const im = el('img', 'w-full h-full object-cover'); im.src = src; btn.append(im);
      btn.onclick = () => handleDataUrl(src);
      gr.append(btn);
    });
    libSec.append(gr);
  }
  body.append(libSec);

  // Ảnh gợi ý
  const presets = [
    ['#0f172a', '#1d4ed8', '#38bdf8'],
    ['#3b0764', '#9333ea', '#ec4899'],
    ['#064e3b', '#059669', '#34d399'],
    ['#7c2d12', '#ea580c', '#facc15'],
    ['#4c0519', '#be123c', '#fb7185'],
    ['#18181b', '#3f3f46', '#64748b']
  ];
  const sugSec = el('div', 'space-y-2.5 pb-4');
  sugSec.append(el('div', 'font-extrabold text-base', 'Ảnh gợi ý'));
  const sGrid = el('div', 'grid grid-cols-3 gap-1.5');
  presets.forEach(cols => {
    const thumb = buildPresetCoverDataUrl(cols[0], cols[1], cols[2], isAv ? 480 : 960, isAv ? 480 : 540);
    const btn = el('button', 'aspect-square rounded-xl overflow-hidden border border-white/10 hover:scale-[0.98] transition');
    btn.type = 'button';
    const im = el('img', 'w-full h-full object-cover'); im.src = thumb; btn.append(im);
    btn.onclick = () => handleDataUrl(thumb);
    sGrid.append(btn);
  });
  sugSec.append(sGrid);
  body.append(sugSec);

  card.append(hd, body); ov.append(card);
  ov.onclick = e => { if (e.target === ov) ov.remove(); };
  document.body.append(ov);
}

function showProfileMoreMenu(anchor, uid, u) {
  document.querySelectorAll('.chat-menu,.u477-pk').forEach(x => x.remove());
  const menu = el('div', 'chat-menu');
  const mutual = getMutualFriends(uid);
  const items = [
    { icon: 'fa-user-friends', label: `Xem quan hệ bạn bè (${mutual.length} chung)`, onClick: () => setProfileTab('friends') },
    { icon: 'fa-triangle-exclamation', label: 'Báo cáo trang cá nhân', onClick: () => showToast('Đã ghi nhận báo cáo', 'emerald') },
    { sep: true },
    { icon: 'fa-ban', label: isBlockedByMe(uid) ? 'Bỏ chặn ' + (u.name || '') : 'Chặn ' + (u.name || ''), danger: true, onClick: () => toggleBlock(uid) }
  ];
  items.forEach(it => {
    if (it.sep) { menu.append(el('div', 'chat-menu-sep')); return; }
    const b = el('button', `chat-menu-item ${it.danger ? 'danger' : ''}`);
    b.append(el('i', `fas ${it.icon}`), el('span', '', it.label));
    b.onclick = () => { menu.remove(); it.onClick(); };
    menu.append(b);
  });
  positionMenu(menu, anchor.getBoundingClientRect(), false);
  setTimeout(() => document.addEventListener('click', function h(e) { if (!menu.contains(e.target)) { menu.remove(); document.removeEventListener('click', h); } }), 50);
}

function showProfileNotFoundPage() {
  hideAllViews(); viewMode = 'profile'; viewingProfileUid = '__not_found__';
  $('profileLayout').classList.remove('hidden');
  $('profileLayout')?.firstElementChild?.classList.add('hidden');
  const body = $('pfBody'); body.replaceChildren();
  const wrap = el('div', 'min-h-[72vh] flex flex-col items-center justify-center text-center px-4 space-y-3');
  wrap.innerHTML = `<div class="w-16 h-16 rounded-full bg-blue-600/20 text-blue-400 flex items-center justify-center text-2xl"><i class="fas fa-user-slash"></i></div><h2 class="text-xl font-extrabold">Trang này không hiển thị</h2><p class="text-xs sm:text-sm text-gray-400 max-w-sm">Liên kết có thể đã hỏng hoặc tên người dùng không tồn tại trên S-Chat.</p>`;
  const hb = el('button', 'px-5 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-500 text-white text-sm font-bold', 'Đi tới Bảng tin');
  hb.onclick = () => goHome('all');
  wrap.append(hb); body.append(wrap);
}

function renderProfilePage() {
  if (!me || viewMode !== 'profile' || !viewingProfileUid) return;
  parkPostForm();
  if (viewingProfileUid === '__not_found__' || (typeof _usersLoaded !== 'undefined' && _usersLoaded && !users[viewingProfileUid])) {
    return showProfileNotFoundPage();
  }
  const uid = viewingProfileUid, u = users[uid] || {}, isRealMe = uid === me.uid, isMe = isRealMe && !_viewAsPublic;
  const pfTopHead = $('profileLayout')?.firstElementChild;
  if (!isRealMe && isBlocked(uid)) {
    pfTopHead?.classList.add('hidden');
    const body = $('pfBody');
    body.replaceChildren();
    const wrap = el('div', 'min-h-[72vh] flex flex-col items-center justify-center text-center px-4 relative');
    const bk = el('button', 'absolute top-2 left-2 w-10 h-10 rounded-full hover:bg-white/10 flex items-center justify-center text-lg text-gray-200');
    bk.type = 'button'; bk.innerHTML = '<i class="fas fa-chevron-left"></i>';
    bk.onclick = () => goHome('all');
    const icon = el('div', 'mb-4');
    icon.innerHTML = `<svg width="76" height="92" viewBox="0 0 76 92" fill="none"><rect x="4" y="4" width="68" height="84" rx="10" fill="#1877F2"/><circle cx="38" cy="31" r="14" fill="#0B3B8C" opacity=".65"/><path d="M18 53h40" stroke="#93C5FD" stroke-width="5" stroke-linecap="round"/><path d="M24 65h28" stroke="#93C5FD" stroke-width="5" stroke-linecap="round"/></svg>`;
    const ttl = el('h2', 'text-xl sm:text-2xl font-extrabold text-gray-300', 'Nội dung này không hiển thị');
    wrap.append(bk, icon, ttl);
    if (isBlockedByMe(uid)) {
      const ub = el('button', 'mt-5 px-5 py-2 rounded-xl bg-[#242526] hover:bg-white/10 border border-white/10 text-xs sm:text-sm font-bold text-blue-400', 'Bỏ chặn');
      ub.type = 'button'; ub.onclick = () => toggleBlock(uid);
      wrap.append(ub);
    }
    body.append(wrap);
    return;
  }
  pfTopHead?.classList.remove('hidden');
  const isLockedForViewer = !isMe && !!u.profileLocked && (isRealMe ? _viewAsPublic : !friendsMap[me.uid]?.[uid]);
  const coverSrc = safeImg(u.cover), coverImg = $('pfCoverImg');
  if (coverSrc) {
    coverImg.src = coverSrc;
    coverImg.classList.remove('hidden');
    coverImg.onclick = isMe ? openCoverActionSheet : (isLockedForViewer ? () => showToast('🔒 Trang cá nhân đã khóa bảo vệ — chỉ bạn bè mới xem được ảnh đầy đủ', 'amber') : () => openLightbox(coverSrc));
  } else {
    coverImg.classList.add('hidden');
    coverImg.onclick = null;
  }
  $('pfCoverEditBtn').classList.toggle('hidden', !isMe);
  $('pfQuickAvatarBtn').classList.toggle('hidden', !isMe);

  const activeSt = isLockedForViewer ? [] : getUserActiveStories(uid), pfWrap = $('pfAvatarWrap');
  const pfAv = makeAvatar(uid, 'w-24 h-24 sm:w-36 sm:h-36 text-3xl sm:text-4xl', false);
  if (activeSt.length) {
    const hasUnseen = activeSt.some(([sid]) => !isStoryViewed(sid));
    pfWrap.className = `rounded-full pf-story-ring ${hasUnseen ? 'unseen' : 'seen'} cursor-pointer`;
    const inner = el('div', 'rounded-full p-[3px] bg-[#18191B] inline-flex');
    inner.append(pfAv); pfWrap.replaceChildren(inner);
    pfWrap.onclick = () => openUserStories(uid);
  } else {
    pfWrap.className = 'rounded-full p-1 bg-[#18191B]';
    pfWrap.replaceChildren(pfAv);
    const avSrc = safeImg(u.avatar);
    pfWrap.onclick = avSrc ? (isLockedForViewer ? () => showToast('🔒 Trang cá nhân đã khóa bảo vệ — chỉ bạn bè mới xem được ảnh đầy đủ', 'amber') : () => openLightbox(avSrc)) : null;
  }
  const pfDotParent = pfWrap.parentElement;
  pfDotParent?.querySelector('.pf-online-dot')?.remove();
  if (!isMe && isUserOnline(uid) && !isLockedForViewer) {
    pfDotParent?.append(el('span', 'pf-online-dot absolute right-[7%] bottom-[7%] w-4 h-4 sm:w-5 sm:h-5 rounded-full bg-emerald-500 border-[3px] border-[#18191B] pointer-events-none z-20'));
  }
  $('pfName').textContent = u.name || 'Người dùng';

  const myFriends = Object.keys(friendsMap[uid] || {});
  const userPosts = Object.entries(posts).reverse().filter(([, p]) =>
    (isRealMe && _viewAsPublic ? (!p.archived && !p.trashed && (!p.privacy || p.privacy === 'public')) : canViewPost(p))
    && (p.uid === uid || p.wallUid === uid)
    && (!profileSearchTerm || (p.text || '').toLowerCase().includes(profileSearchTerm))
  );
  setOdometer($('pfFriendOd'), myFriends.length);
  setOdometer($('pfPostOd'), userPosts.length);
  const validVisitorsCnt = Object.keys(u.recentVisitors || {}).filter(v => v !== uid && !isBlocked(v)).length;
  if ($('pfVisitOd')) setOdometer($('pfVisitOd'), Math.max(u.visitsCount || 0, validVisitorsCnt));
  if ($('pfVisitNewBadge')) {
    const vn = isRealMe ? (u.visitsNew || 0) : 0;
    $('pfVisitNewBadge').textContent = `+${vn}`;
    $('pfVisitNewBadge').classList.toggle('hidden', !vn);
  }
  if ($('pfVisitBtn')) {
    $('pfVisitBtn').onclick = isRealMe
      ? () => openVisitorsModal(uid)
      : () => showToast('🔒 Chỉ chủ trang cá nhân mới xem được danh sách khách ghé thăm', 'amber');
  }

  const activeNote = (!isLockedForViewer && u.note && u.note.text && (!u.note.at || Date.now() - u.note.at < 86400000)) ? u.note : null;
  pfDotParent?.querySelector('.pf-av-note')?.remove();
  if (activeNote || isMe) {
    const noteWrap = el('button', 'pf-av-note text-left');
    noteWrap.type = 'button';
    const pill = el('span', `pf-av-note-pill line-clamp-2 ${activeNote ? '' : 'is-empty'}`, activeNote ? activeNote.text : 'Tâm trạng hiện tại...');
    noteWrap.append(pill, el('span', 'pf-av-note-d1'), el('span', 'pf-av-note-d2'));
    noteWrap.onclick = e => {
      e.stopPropagation();
      if (isMe) openNoteModal();
      else openFriendNoteSheet(uid, activeNote, activeSt.length > 0, true);
    };
    pfDotParent?.append(noteWrap);
  }

  const tb = $('pfThoughtBubble');
  if (u.bio || u.music) {
    tb.replaceChildren();
    if (u.bio) tb.append(el('div', 'text-xs sm:text-sm text-gray-300 whitespace-pre-wrap', u.bio));
    if (u.music) tb.append(el('div', 'inline-flex items-center gap-1.5 mt-1.5 px-2.5 py-1 rounded-xl bg-[#242526] border border-white/10 text-xs text-blue-300', '🎵 ' + u.music));
    tb.className = 'mt-1 max-w-md ' + (isMe ? 'cursor-pointer' : '');
  } else if (isMe) {
    tb.textContent = '+ Thêm tiểu sử...'; tb.className = 'inline-block text-xs text-gray-400 hover:underline mt-1 cursor-pointer';
  } else tb.classList.add('hidden');
  tb.onclick = isMe ? () => openProfileModal('bio') : null;

  const actWrap = $('pfActionBtns'); actWrap.replaceChildren();
  if (isMe) {
    const b1 = el('button', 'bg-blue-600 hover:bg-blue-500 text-white text-xs sm:text-sm font-semibold px-3.5 py-2 rounded-xl', '+ Thêm vào tin'); b1.onclick = openStoryModal;
    const b2 = el('button', 'bg-[#242526] hover:bg-white/10 border border-white/10 text-xs sm:text-sm font-semibold px-3.5 py-2 rounded-xl', '✎ Chỉnh sửa trang cá nhân'); b2.onclick = () => openProfileModal('main');
    const b3 = el('button', 'bg-[#242526] hover:bg-white/10 border border-white/10 text-xs sm:text-sm font-semibold px-3 py-2 rounded-xl', '⋯'); b3.onclick = () => openMyProfileSettingsModal();
    actWrap.append(b1, b2, b3);
  } else {
    const fBtn = makeFriendButton(uid);
    const msgBtn = el('button', 'bg-blue-600 hover:bg-blue-500 text-white text-xs sm:text-sm font-semibold px-3.5 py-2 rounded-xl', '💬 Nhắn tin'); msgBtn.onclick = () => openChat(uid);
    const srBtn = el('button', 'bg-[#242526] hover:bg-white/10 border border-white/10 text-xs sm:text-sm font-semibold px-3 py-2 rounded-xl', '🔍 Tìm kiếm');
    srBtn.onclick = async () => { const kw = await webPrompt(`Tìm bài viết trên trang của ${u.name || 'người này'}:`, 'Nhập từ khóa...'); if (kw != null) { profileSearchTerm = kw.toLowerCase(); renderProfilePage(); } };
    const moreB = el('button', 'bg-[#242526] hover:bg-white/10 border border-white/10 text-xs sm:text-sm font-semibold px-3 py-2 rounded-xl', '⋯');
    moreB.onclick = e => { e.stopPropagation(); showProfileMoreMenu(moreB, uid, u); };
    actWrap.append(fBtn, msgBtn, srBtn, moreB);
  }

  $('pfLockedBanner')?.remove();
  if (isMe && u.profileLocked) {
    const lb = el('button', 'w-full flex items-center gap-3 mb-2 text-left hover:bg-white/5 rounded-xl p-2 transition');
    lb.id = 'pfLockedBanner'; lb.type = 'button';
    lb.innerHTML = `<span class="w-9 h-9 rounded-full bg-blue-600/20 text-blue-400 flex items-center justify-center shrink-0"><i class="fas fa-user-shield"></i></span><div><div class="font-bold text-sm">Bạn đã khóa bảo vệ trang cá nhân</div><div class="text-xs text-blue-400 font-semibold">Tìm hiểu thêm</div></div>`;
    lb.onclick = () => openMyProfileSettingsModal('lock');
    actWrap.parentElement?.after(lb);
  }

  const body = $('pfBody'); body.replaceChildren();
  $('pfPublicViewBar')?.remove();
  if (isRealMe && _viewAsPublic) {
    const bar = el('div', 'fixed bottom-0 inset-x-0 z-[85] bg-[#18191B]/95 backdrop-blur border-t border-white/15 px-4 py-3 safe-bot space-y-2 shadow-2xl');
    bar.id = 'pfPublicViewBar';
    bar.innerHTML = `<div class="text-xs sm:text-sm text-gray-200">Nội dung này trên trang cá nhân của bạn đang ở chế độ <b>🌐 Công khai</b></div>`;
    const row = el('div', 'flex items-center gap-2');
    const ed = el('button', 'px-4 py-2 rounded-xl bg-[#1877f2] hover:bg-[#166fe5] text-white text-xs sm:text-sm font-bold', 'Chỉnh sửa trang cá nhân');
    ed.onclick = () => { _viewAsPublic = false; bar.remove(); openProfileModal('main'); };
    const ex = el('button', 'px-4 py-2 rounded-xl bg-[#242526] hover:bg-white/10 text-xs sm:text-sm font-bold', 'Thoát chế độ xem');
    ex.onclick = () => { _viewAsPublic = false; bar.remove(); renderProfilePage(); };
    row.append(ed, ex); bar.append(row);
    document.body.append(bar);
  }
  if (isLockedForViewer) {
    const lk = el('div', 'glass-card p-8 text-center space-y-3 max-w-lg mx-auto');
    lk.innerHTML = `<div class="w-16 h-16 mx-auto rounded-full bg-blue-600/20 text-blue-400 flex items-center justify-center text-2xl"><i class="fas fa-user-shield"></i></div><h3 class="font-extrabold text-lg">${u.name || 'Người dùng'} đã khóa bảo vệ trang cá nhân</h3><p class="text-xs sm:text-sm text-gray-400">Chỉ bạn bè mới nhìn thấy các ảnh, bài viết và tin trên trang cá nhân này.</p>`;
    body.append(lk); return;
  }

  const userPhotos = userPosts.flatMap(([, p]) => getPostImages(p));
  if (profileTab === 'about') { body.append(buildFullAboutSection(uid, u, isMe)); return; }
  if (profileTab === 'friends') {
    const mutualCnt = !isMe ? getMutualFriends(uid).length : 0;
    const card = el('div', 'glass-card p-4 sm:p-5 space-y-4');
    const fTop = el('div', 'flex flex-wrap items-center justify-between gap-2');
    fTop.append(el('h3', 'font-bold text-base sm:text-lg', `Bạn bè (${myFriends.length}${mutualCnt ? ` · ${mutualCnt} bạn chung` : ''})`));
    const fSearch = el('input', 'bg-[#242526] border border-white/10 rounded-full px-3.5 py-1.5 text-xs outline-none w-48 max-w-full');
    fSearch.placeholder = 'Tìm kiếm bạn bè...';
    fTop.append(fSearch);
    let fMode = 'all';
    const fTabs = el('div', 'flex gap-2 text-xs font-bold');
    const grid = el('div', 'grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3');
    const drawFr = () => {
      fTabs.replaceChildren();
      [['all', 'Tất cả bạn bè'], ...(!isMe ? [['mutual', `Bạn chung (${mutualCnt})`]] : [])].forEach(([k, lb]) => {
        const b = el('button', `px-3 py-1.5 rounded-full ${fMode === k ? 'bg-blue-600/25 text-blue-400' : 'bg-[#242526] text-gray-300'}`, lb);
        b.onclick = () => { fMode = k; drawFr(); }; fTabs.append(b);
      });
      grid.replaceChildren();
      const kw = fSearch.value.trim().toLowerCase();
      const show = myFriends.filter(fid => {
        if (kw && !(users[fid]?.name || '').toLowerCase().includes(kw)) return false;
        if (fMode === 'mutual' && !friendsMap[me.uid]?.[fid]) return false;
        return true;
      });
      if (!show.length) return grid.append(el('div', 'col-span-full text-sm text-gray-400 py-6 text-center', 'Không tìm thấy bạn bè nào.'));
      show.forEach(fid => {
        const fu = users[fid] || {}, row = el('div', 'flex items-center justify-between gap-2 p-2.5 rounded-xl bg-[#242526] border border-white/10');
        const l = el('div', 'flex items-center gap-3 min-w-0 cursor-pointer'); l.onclick = () => openProfilePage(fid);
        const mut = fid !== me.uid ? getMutualFriends(fid).length : 0;
        const txt = el('div', 'min-w-0'); txt.append(el('div', 'font-bold text-sm truncate hover:underline', fu.name || 'Người dùng'));
        if (mut) txt.append(el('div', 'text-[11px] text-gray-400', `${mut} bạn chung`));
        l.append(makeAvatar(fid, 'w-12 h-12 text-base'), txt); row.append(l);
        if (fid !== me.uid) { const mb = el('button', 'text-xs bg-white/10 hover:bg-blue-600 px-3 py-1.5 rounded-lg shrink-0', 'Nhắn'); mb.onclick = () => openChat(fid); row.append(mb); }
        grid.append(row);
      });
    };
    fSearch.oninput = drawFr; drawFr();
    card.append(fTop, fTabs, grid);
    body.append(card); return;
  }
  if (profileTab === 'photos') {
    const card = el('div', 'glass-card p-4 sm:p-5 space-y-4'); card.append(el('h3', 'font-bold text-base sm:text-lg', `Ảnh (${userPhotos.length})`));
    if (!userPhotos.length) card.append(el('div', 'text-sm text-gray-400 py-6 text-center', 'Chưa có ảnh nào.'));
    else {
      const grid = el('div', 'grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-2');
      userPhotos.forEach(src => { const im = el('img', 'w-full h-36 sm:h-44 object-cover rounded-xl cursor-pointer'); im.src = src; im.onclick = () => openLightbox(src); grid.append(im); });
      card.append(grid);
    }
    body.append(card); return;
  }

  const cols = el('div', 'grid grid-cols-1 lg:grid-cols-12 gap-4 sm:gap-5 items-start');
  const leftCol = el('div', 'lg:col-span-5 space-y-4 min-w-0');
  leftCol.append(buildAboutCard(u, isMe, uid));

  // Highlights Card (Facebook style - NO external X delete button)
  const hlCard = el('div', 'glass-card p-4 space-y-3'), hlHead = el('div', 'flex items-center justify-between');
  hlHead.append(el('h3', 'font-bold text-base', 'Tin nổi bật'));
  if (isMe) {
    const archB = el('button', 'text-xs text-gray-400 hover:text-blue-400 hover:underline', '📦 Kho lưu trữ');
    archB.type = 'button'; archB.onclick = () => openStoryArchiveModal();
    hlHead.append(archB);
  }
  hlCard.append(hlHead);
  const hls = Object.entries(u.highlights || {});
  if (!hls.length && !isMe) hlCard.append(el('div', 'text-xs text-gray-400', 'Chưa có tin nổi bật.'));
  else {
    const hlRow = el('div', 'flex gap-2.5 overflow-x-auto no-scrollbar');
    if (isMe) {
      const addTile = el('button', 'shrink-0 w-24 sm:w-28 space-y-1 text-center group'); addTile.type = 'button';
      addTile.onclick = () => openEditHighlightModal(null);
      addTile.innerHTML = `<div class="w-24 sm:w-28 h-40 sm:h-44 rounded-xl bg-[#242526] border border-white/15 group-hover:border-blue-500 flex items-center justify-center text-2xl text-gray-300">+</div><div class="text-xs font-semibold">Mới</div>`;
      hlRow.append(addTile);
    }
    hls.forEach(([hid, h]) => {
      const item = el('div', 'shrink-0 w-24 sm:w-28 space-y-1 cursor-pointer');
      const firstSt = (h.coverSid && stories[h.coverSid]) || (Array.isArray(h.storyIds) && h.storyIds[0] ? stories[h.storyIds[0]] : null);
      const coverImg = safeImg(h.img || firstSt?.img);
      const box = el('div', 'w-24 sm:w-28 h-40 sm:h-44 rounded-xl overflow-hidden border border-white/15 relative bg-[#242526]');
      if (coverImg) { const im = el('img', 'w-full h-full object-cover'); im.src = coverImg; box.append(im); }
      else { const d = el('div', 'w-full h-full p-2 flex items-center justify-center text-center text-xs font-bold text-white', firstSt?.caption || h.title || 'Tin'); d.style.background = h.bg || firstSt?.bg || 'linear-gradient(135deg,#1d4ed8,#0ea5e9)'; box.append(d); }
      const cnt = Array.isArray(h.storyIds) ? h.storyIds.length : 1;
      if (cnt > 1) box.append(el('span', 'absolute bottom-1.5 left-1.5 px-1.5 py-0.5 rounded bg-black/75 text-white text-[10px] font-bold', '+ ' + (cnt - 1)));
      box.onclick = () => openHighlightViewer(uid, hid, h);
      item.append(box, el('div', 'text-xs font-semibold text-center truncate', h.title || 'Tin nổi bật'));
      hlRow.append(item);
    });
    hlCard.append(hlRow);
    if (isMe && hls.length) {
      const editBtn = el('button', 'w-full py-2 rounded-xl bg-[#242526] hover:bg-white/10 border border-white/10 text-xs sm:text-sm font-bold', 'Chỉnh sửa tin nổi bật');
      editBtn.type = 'button'; editBtn.onclick = () => openManageHighlightsModal();
      hlCard.append(editBtn);
    }
  }
  leftCol.append(hlCard);

  const frCard = el('div', 'glass-card p-4 space-y-3'), frHead = el('div', 'flex items-center justify-between');
  const mutTot = !isMe ? getMutualFriends(uid).length : 0;
  frHead.append((() => {
    const d = el('div');
    d.append(el('h3', 'font-extrabold text-base sm:text-lg leading-tight', 'Bạn bè'), el('div', 'text-xs text-gray-400 mt-0.5', `${myFriends.length} người bạn${mutTot ? ` · ${mutTot} bạn chung` : ''}`));
    return d;
  })());
  const topFrBtn = el('button', 'text-xs sm:text-sm font-semibold text-blue-400 hover:underline', isMe ? 'Tìm bạn bè' : 'Xem tất cả');
  topFrBtn.type = 'button';
  topFrBtn.onclick = () => isMe ? (friendsPageTab = 'reqs', openFriendsPage()) : setProfileTab('friends');
  frHead.append(topFrBtn);
  frCard.append(frHead);

  if (myFriends.length) {
    const fg = el('div', 'grid grid-cols-3 gap-2');
    myFriends.slice(0, 6).forEach(fid => {
      const box = el('div', 'rounded-xl overflow-hidden bg-[#242526] border border-white/10 cursor-pointer flex flex-col hover:brightness-110 transition shadow-sm');
      box.onclick = () => openProfilePage(fid);
      const u2 = users[fid] || {}, im = safeImg(u2.avatar), mut = fid !== me.uid ? getMutualFriends(fid).length : 0;
      const media = el('div', 'w-full aspect-square bg-[#3A3B3C] relative overflow-hidden flex items-center justify-center');
      if (im) {
        const img = el('img', 'w-full h-full object-cover block'); img.src = im; media.append(img);
      } else {
        media.innerHTML = `<svg viewBox="0 0 80 80" class="w-full h-full block" fill="none"><rect width="80" height="80" fill="#D8DADF"/><circle cx="40" cy="30" r="15" fill="#8A8D91"/><path d="M13 78c2-16 14-24 27-24s25 8 27 24" fill="#8A8D91"/></svg>`;
      }
      if (isUserOnline(fid)) media.append(el('span', 'absolute bottom-1.5 right-1.5 w-3 h-3 rounded-full bg-emerald-500 border-2 border-[#242526]'));
      const cap = el('div', 'p-2 flex-1 flex flex-col justify-between gap-0.5');
      cap.append(el('div', 'text-xs font-bold leading-snug line-clamp-2', u2.name || 'Người dùng'));
      if (mut) cap.append(el('div', 'text-[10.5px] text-gray-400 truncate', `${mut} bạn chung`));
      box.append(media, cap);
      fg.append(box);
    });
    const allFrBtn = el('button', 'w-full py-2 rounded-xl bg-[#242526] hover:bg-white/10 border border-white/10 text-xs sm:text-sm font-bold', 'Xem tất cả bạn bè');
    allFrBtn.type = 'button'; allFrBtn.onclick = () => setProfileTab('friends');
    frCard.append(fg, allFrBtn);
  } else {
    frCard.append(el('div', 'text-xs text-gray-400 py-2', 'Chưa có bạn bè nào.'));
  }
  const sug = Object.keys(users).filter(x => x !== me.uid && !friendsMap[me.uid]?.[x] && !isBlocked(x)).slice(0, 3);
  if (isMe && sug.length) {
    frCard.append(el('div', 'text-xs font-bold text-gray-400 pt-2 border-t border-white/10', 'Gợi ý kết bạn'));
    sug.forEach(sid => {
      const r = el('div', 'flex items-center justify-between gap-2');
      const l = el('div', 'flex items-center gap-2 min-w-0 cursor-pointer'); l.onclick = () => openProfilePage(sid);
      l.append(makeAvatar(sid, 'w-8 h-8 text-xs'), el('span', 'text-xs font-semibold truncate', users[sid].name || 'User'));
      r.append(l, makeFriendButton(sid, 'text-[11px] px-2.5 py-1 rounded-full font-semibold shrink-0')); frCard.append(r);
    });
  }
  leftCol.append(frCard);

  const phCard = el('div', 'glass-card p-4 space-y-3'), phHead = el('div', 'flex items-center justify-between');
  phHead.append(el('h3', 'font-bold text-base', 'Ảnh'));
  const seePh = el('button', 'text-xs text-blue-400 hover:underline', 'Xem tất cả'); seePh.onclick = () => setProfileTab('photos'); phHead.append(seePh);
  phCard.append(phHead);
  if (userPhotos.length) {
    const pg = el('div', 'grid grid-cols-3 gap-1.5 rounded-xl overflow-hidden');
    userPhotos.slice(0, 9).forEach(src => { const im = el('img', 'w-full aspect-square object-cover cursor-pointer'); im.src = src; im.onclick = () => openLightbox(src); pg.append(im); });
    phCard.append(pg);
  } else phCard.append(el('div', 'text-xs text-gray-400', 'Chưa có ảnh nào.'));
  leftCol.append(phCard);

  const rightCol = el('div', 'lg:col-span-7 space-y-4 min-w-0');
  const canPostOnWall = isMe || (!_viewAsPublic && u.wallPrivacy !== 'onlyme' && !(u.wallPrivacy === 'friends' && !friendsMap[me.uid]?.[uid]));
  if (postFormEl && canPostOnWall) {
    const ph = isMe ? `${u.name || 'Bạn'} ơi, bạn đang nghĩ gì thế?` : `Hãy viết gì đó cho ${u.name || 'người này'}...`;
    $('postInput').placeholder = ph; if ($('composerTriggerText')) $('composerTriggerText').textContent = ph;
    rightCol.append(postFormEl);
  }
  const bar = el('div', 'glass-card p-3 space-y-2');
  const barHead = el('div', 'flex items-center justify-between');
  barHead.append(el('h3', 'font-bold text-base', 'Bài viết' + (profileSearchTerm ? ` ("${profileSearchTerm}")` : '')));
  if (profileSearchTerm) { const clr = el('button', 'text-xs text-blue-400', 'Xóa lọc'); clr.onclick = () => { profileSearchTerm = ''; renderProfilePage(); }; barHead.append(clr); }
  const sw = el('div', 'grid grid-cols-2 gap-2 pt-2 border-t border-white/10');
  const bList = el('button', `py-1.5 rounded-xl text-xs sm:text-sm font-semibold ${profilePostView === 'list' ? 'bg-blue-600/20 text-blue-400' : 'text-gray-400 hover:bg-white/5'}`, '☰ Danh sách');
  bList.onclick = () => { profilePostView = 'list'; renderProfilePage(); };
  const bGrid = el('button', `py-1.5 rounded-xl text-xs sm:text-sm font-semibold ${profilePostView === 'grid' ? 'bg-blue-600/20 text-blue-400' : 'text-gray-400 hover:bg-white/5'}`, '⊞ Lưới');
  bGrid.onclick = () => { profilePostView = 'grid'; renderProfilePage(); };
  sw.append(bList, bGrid); bar.append(barHead, sw); rightCol.append(bar);

  const pinId = u.pinnedPost;
  const orderedPosts = [...userPosts].sort(([a], [b]) => a === pinId ? -1 : b === pinId ? 1 : 0);
  if (!orderedPosts.length) rightCol.append(el('div', 'glass-card p-8 text-center text-sm text-gray-400', 'Chưa có bài viết nào.'));
  else if (profilePostView === 'list') {
    orderedPosts.slice(0, profilePostLimit).forEach(([id, p]) => {
      if (id === pinId) rightCol.append(el('div', 'text-xs font-bold text-amber-400 px-1 -mb-2', '📌 Bài viết đã ghim'));
      rightCol.append(renderPostCard(id, p));
    });
    if (orderedPosts.length > profilePostLimit) {
      const moreB = el('button', 'w-full py-3 rounded-2xl glass-card hover:bg-white/5 text-xs sm:text-sm font-bold text-blue-400', `Xem thêm bài viết (${orderedPosts.length - profilePostLimit} bài cũ hơn)`);
      moreB.type = 'button';
      moreB.onclick = () => { profilePostLimit += 15; renderProfilePage(); };
      rightCol.append(moreB);
    }
  } else {
    const groupsByMonth = {};
    orderedPosts.forEach(([id, p]) => { const d = p.at ? new Date(p.at) : new Date(), lb = `Tháng ${d.getMonth() + 1} năm ${d.getFullYear()}`; (groupsByMonth[lb] || (groupsByMonth[lb] = [])).push([id, p]); });
    Object.entries(groupsByMonth).forEach(([month, items]) => {
      const sec = el('div', 'glass-card p-3 sm:p-4 space-y-3'); sec.append(el('h4', 'font-bold text-sm sm:text-base', month));
      const grid = el('div', 'grid grid-cols-2 sm:grid-cols-3 gap-2.5');
      items.forEach(([id, p]) => {
        const tile = el('div', 'bg-[#242526] border border-white/10 rounded-xl overflow-hidden flex flex-col cursor-pointer hover:border-blue-500');
        tile.onclick = () => openSinglePost(id, p.uid);
        const imgs = getPostImages(p);
        if (imgs.length) { const im = el('img', 'w-full h-32 object-cover'); im.src = imgs[0]; tile.append(im); }
        else tile.append(el('div', 'w-full h-32 bg-gradient-to-br from-slate-800 to-blue-950 p-3 text-xs flex items-center justify-center text-center', p.text || 'Bài viết'));
        const cap = el('div', 'p-2 space-y-1'); cap.append(el('div', 'text-xs font-medium line-clamp-2', p.text || 'Ảnh'), el('div', 'text-[10px] text-gray-400', fmtTime(p.at)));
        tile.append(cap); grid.append(tile);
      });
      sec.append(grid); rightCol.append(sec);
    });
  }
  cols.append(leftCol, rightCol); body.append(cols);
}

function canViewAboutField(uid, u, key) {
  if (!me || uid === me.uid) return true;
  const p = u?.aboutPrivacy?.[key] || 'public';
  if (p === 'onlyme') return false;
  if (p === 'friends') return !!friendsMap[me.uid]?.[uid];
  return true;
}

function buildAboutCard(u, isMe, uid = viewingProfileUid) {
  const card = el('div', 'glass-card p-4 space-y-3'), head = el('div', 'flex items-center justify-between');
  head.append(el('h3', 'font-bold text-base', 'Chi tiết'));
  if (isMe) { const ed = el('button', 'text-xs text-blue-400 hover:underline', 'Chỉnh sửa'); ed.onclick = () => setProfileTab('about'); head.append(ed); }
  card.append(head);

  const ok = k => isMe || canViewAboutField(uid, u, k);
  const rows = [
    { icon: 'fa-briefcase', v: ok('work') ? u.work : '' },
    { icon: 'fa-graduation-cap', v: ok('college') ? u.college : '' },
    { icon: 'fa-school', v: ok('school') ? u.school : '' },
    { icon: 'fa-home', v: ok('address') ? (u.address ? 'Sống tại ' + u.address : '') : '' },
    { icon: 'fa-map-marker-alt', v: ok('hometown') ? (u.hometown ? 'Đến từ ' + u.hometown : '') : '' },
    { icon: 'fa-heart', v: ok('relationship') ? u.relationship : '' },
    { icon: 'fa-birthday-cake', v: ok('birthday') ? u.birthday : '' },
    { icon: 'fa-user', v: ok('gender') ? u.gender : '' },
    { icon: 'fa-comment-dots', v: ok('language') ? u.language : '' },
    { icon: 'fa-link', v: ok('socialLink') ? u.socialLink : '' }
  ].filter(r => r.v);

  if (!rows.length) card.append(el('div', 'text-xs text-gray-400', isMe ? 'Chạm Chỉnh sửa để thêm công việc, học vấn, quê quán...' : 'Chưa cập nhật thông tin.'));
  else rows.forEach(r => { const row = el('div', 'flex items-center gap-3 text-sm text-gray-200'); row.append(el('i', `fas ${r.icon} text-gray-400 w-5 text-center`), el('span', 'break-words', r.v)); card.append(row); });

  const hobs = Array.isArray(u.hobbies) ? u.hobbies : (u.hobbies ? Object.values(u.hobbies) : []);
  if (hobs.length && ok('hobbies')) {
    const hw = el('div', 'flex flex-wrap gap-1.5 pt-1');
    hobs.forEach(h => hw.append(el('span', 'px-2.5 py-1 rounded-full bg-[#242526] border border-white/10 text-xs font-semibold', h)));
    card.append(hw);
  }
  const moreL = el('button', 'w-full text-left flex items-center gap-2.5 text-xs font-bold text-gray-400 hover:text-blue-400 pt-1', `⋯ Xem thông tin giới thiệu của ${isMe ? 'bạn' : (u.name || 'người này')}`);
  moreL.onclick = () => setProfileTab('about');
  card.append(moreL);
  return card;
}

function openAboutAudienceModal(fieldKey, fieldTitle, onDone) {
  $('aboutAudModal')?.remove();
  let cur = users[me.uid]?.aboutPrivacy?.[fieldKey] || 'public';
  const ov = el('div', 'fixed inset-0 bg-black/75 backdrop-blur-sm flex items-center justify-center p-3');
  ov.id = 'aboutAudModal'; ov.style.zIndex = '112';
  const card = el('div', 'glass-card w-full max-w-sm p-4 space-y-3 shadow-2xl');
  card.innerHTML = `<div class="flex items-center justify-between border-b border-white/10 pb-2.5"><span class="w-8"></span><h3 class="font-extrabold text-base">Chọn đối tượng</h3><button type="button" id="aaClose" class="w-8 h-8 rounded-full bg-[#242526] text-gray-300 text-sm">✕</button></div><div class="text-xs text-gray-400">Ai có thể nhìn thấy <b>${fieldTitle}</b>?</div><div id="aaOpts" class="space-y-1.5"></div><button type="button" id="aaSave" class="w-full py-2.5 rounded-xl bg-[#1877f2] hover:bg-[#166fe5] text-white font-bold text-sm">Xong</button>`;
  ov.append(card); document.body.append(ov);

  const opts = [
    ['public', 'fa-globe-asia', 'Công khai', 'Bất kỳ ai trên S-Chat Social'],
    ['friends', 'fa-user-friends', 'Bạn bè', 'Chỉ bạn bè của bạn'],
    ['onlyme', 'fa-lock', 'Chỉ mình tôi', 'Chỉ mình bạn xem được']
  ];
  const draw = () => {
    $('aaOpts').replaceChildren(...opts.map(([v, ic, t, d]) => {
      const on = cur === v, r = el('button', `w-full flex items-center justify-between p-2.5 rounded-xl text-left ${on ? 'bg-blue-600/15 border border-blue-500/40' : 'hover:bg-white/5 border border-transparent'}`);
      r.type = 'button';
      r.innerHTML = `<div class="flex items-center gap-3"><span class="w-9 h-9 rounded-full bg-[#242526] flex items-center justify-center"><i class="fas ${ic}"></i></span><div><div class="font-bold text-sm">${t}</div><div class="text-[11px] text-gray-400">${d}</div></div></div><span class="w-5 h-5 rounded-full border-2 flex items-center justify-center text-[10px] ${on ? 'border-blue-500 text-blue-400' : 'border-gray-500'}">${on ? '●' : ''}</span>`;
      r.onclick = () => { cur = v; draw(); };
      return r;
    }));
  };
  draw();
  $('aaClose').onclick = () => ov.remove();
  $('aaSave').onclick = async () => {
    await root.child(`users/${me.uid}/aboutPrivacy/${fieldKey}`).set(cur).catch(fail);
    ((users[me.uid] || (users[me.uid] = {})).aboutPrivacy || (users[me.uid].aboutPrivacy = {}))[fieldKey] = cur;
    ov.remove(); onDone && onDone();
    showToast('Đã cập nhật quyền riêng tư', 'emerald');
  };
  ov.onclick = e => { if (e.target === ov) ov.remove(); };
}

const HOBBY_PRESETS = ['🎧 Nghe nhạc', '✈️ Du lịch', '🎬 Xem phim', '⚽ Bóng đá', '🏸 Cầu lông', '🍳 Nấu ăn', '🎤 Ca hát', '📚 Đọc sách', '🎮 Chơi game', '🏃 Chạy bộ', '☕ Cà phê', '📷 Chụp ảnh'];

function buildFullAboutSection(uid, u, isMe) {
  const wrap = el('div', 'glass-card overflow-hidden grid grid-cols-1 md:grid-cols-12');
  const left = el('aside', 'md:col-span-4 border-b md:border-b-0 md:border-r border-white/10 p-3 space-y-1');
  left.append(el('h3', 'font-extrabold text-lg px-2.5 pb-2', 'Giới thiệu'));
  const right = el('section', 'md:col-span-8 p-4 sm:p-5 space-y-4');

  const CATS = [
    ['intro', 'Giới thiệu'],
    ['personal', 'Thông tin cá nhân'],
    ['work', 'Công việc'],
    ['education', 'Trình độ học vấn'],
    ['hobbies', 'Sở thích'],
    ['interests', 'Mối quan tâm'],
    ['contact', 'Thông tin liên hệ'],
    ['name', 'Tên']
  ];
  let curCat = window._aboutCat || 'intro';
  const privMeta = k => {
    const p = u?.aboutPrivacy?.[k] || 'public';
    return p === 'onlyme' ? '🔒 Chỉ mình tôi' : (p === 'friends' ? '👥 Bạn bè' : '🌐 Công khai');
  };

  const renderField = ({ key, label, icon, value, placeholder, selectOpts, allowCustom, onSave }) => {
    if (!isMe && (!canViewAboutField(uid, u, key) || !value)) return null;
    const box = el('div', 'p-3 rounded-2xl bg-[#242526] border border-white/10 space-y-2');
    let editing = false;
    const drawBox = () => {
      box.replaceChildren();
      const top = el('div', 'flex items-start justify-between gap-2');
      const l = el('div', 'flex items-start gap-3 min-w-0 flex-1');
      l.innerHTML = `<span class="w-9 h-9 rounded-full bg-white/10 flex items-center justify-center text-gray-300 shrink-0 mt-0.5"><i class="fas ${icon}"></i></span>`;
      const info = el('div', 'min-w-0 flex-1');
      info.append(el('div', 'text-sm font-bold break-words', value || `Chưa thêm ${label.toLowerCase()}`), el('div', 'text-[11px] text-gray-400', label));
      l.append(info); top.append(l);

      if (isMe) {
        const acts = el('div', 'flex items-center gap-1.5 shrink-0');
        const pBtn = el('button', 'px-2 py-1 rounded-lg bg-white/10 hover:bg-white/15 text-[11px] font-semibold', privMeta(key));
        pBtn.type = 'button'; pBtn.onclick = () => openAboutAudienceModal(key, label, drawRight);
        const eBtn = el('button', 'w-8 h-8 rounded-full hover:bg-white/10 text-xs text-gray-300 flex items-center justify-center');
        eBtn.type = 'button'; eBtn.innerHTML = `<i class="fas ${value ? 'fa-pen' : 'fa-plus'}"></i>`;
        eBtn.onclick = () => {
          if (key === 'birthday' && typeof openCalendarDobPicker === 'function') {
            const p0 = parseViDob(value);
            openCalendarDobPicker({
              day: p0.day, month: p0.month, year: p0.year,
              onPick: async ({ day, month, year }) => {
                await onSave(`${day} tháng ${month}, ${year}`);
                drawRight();
              }
            });
            return;
          }
          editing = !editing; drawBox();
        };
        acts.append(pBtn, eBtn); top.append(acts);
      }
      box.append(top);

      if (editing && isMe) {
        const form = el('div', 'pt-2 border-t border-white/10 space-y-2');
        let inp, cInp = null;
        if (selectOpts) {
          inp = el('select', 'w-full bg-[#18191B] border border-white/15 rounded-xl px-3 py-2 text-sm outline-none');
          if (allowCustom) {
            cInp = el('input', 'hidden w-full bg-[#18191B] border border-white/15 rounded-xl px-3 py-2 text-sm outline-none focus:border-blue-500');
            cInp.placeholder = placeholder || label;
            bindSelectWithCustom(inp, cInp, selectOpts, value || '', '-- Chọn --');
          } else {
            selectOpts.forEach(o => { const opt = el('option', '', o || '-- Chọn --'); opt.value = o; inp.append(opt); });
            if (value) inp.value = value;
          }
        } else {
          inp = el('input', 'w-full bg-[#18191B] border border-white/15 rounded-xl px-3 py-2 text-sm outline-none focus:border-blue-500');
          inp.placeholder = placeholder || label; inp.value = value || '';
        }
        const btns = el('div', 'flex justify-end gap-2 text-xs font-bold');
        const cancelB = el('button', 'px-3 py-1.5 rounded-lg bg-white/10', 'Hủy'); cancelB.type = 'button'; cancelB.onclick = () => { editing = false; drawBox(); };
        const saveB = el('button', 'px-4 py-1.5 rounded-lg bg-[#1877f2] text-white', 'Lưu'); saveB.type = 'button';
        saveB.onclick = async () => {
          const val = cInp ? readSelectOrCustom(inp, cInp) : inp.value.trim();
          await onSave(val); editing = false; drawRight();
        };
        btns.append(cancelB, saveB); form.append(inp);
        if (cInp) form.append(cInp);
        form.append(btns); box.append(form);
        setTimeout(() => inp.focus(), 20);
      }
    };
    drawBox(); return box;
  };

  const drawNav = () => {
    left.querySelectorAll('button').forEach(b => b.remove());
    CATS.forEach(([id, lb]) => {
      const b = el('button', `w-full text-left px-3 py-2 rounded-xl text-xs sm:text-sm font-semibold transition ${curCat === id ? 'bg-blue-600/20 text-blue-400' : 'hover:bg-white/5 text-gray-300'}`, lb);
      b.type = 'button'; b.onclick = () => { curCat = id; window._aboutCat = id; drawNav(); drawRight(); };
      left.append(b);
    });
  };

  const drawRight = () => {
    const cu = users[uid] || {};
    right.replaceChildren();
    const addFields = list => list.map(f => renderField(f)).filter(Boolean).forEach(n => right.append(n));

    if (curCat === 'intro') {
      right.append(el('h4', 'font-extrabold text-base', 'Tiểu sử'));
      addFields([
        { key: 'bio', label: 'Tiểu sử', icon: 'fa-quote-left', value: cu.bio, placeholder: 'Mô tả bản thân...', onSave: v => root.child(`users/${me.uid}/bio`).set(v).then(() => showToast('Đã lưu tiểu sử', 'emerald')) }
      ]);
      right.append(el('h4', 'font-extrabold text-base pt-2', 'Chi tiết đã ghim'));
      addFields([
        { key: 'work', label: 'Công việc', icon: 'fa-briefcase', value: cu.work, onSave: v => root.child(`users/${me.uid}/work`).set(v) },
        { key: 'college', label: 'Trường cao đẳng / đại học', icon: 'fa-graduation-cap', value: cu.college, onSave: v => root.child(`users/${me.uid}/college`).set(v) },
        { key: 'hometown', label: 'Quê quán', icon: 'fa-map-marker-alt', value: cu.hometown, selectOpts: VN_PROVINCES, allowCustom: true, onSave: v => root.child(`users/${me.uid}/hometown`).set(v) }
      ]);
    } else if (curCat === 'personal') {
      right.append(el('h4', 'font-extrabold text-base', 'Thông tin cá nhân'));
      addFields([
        { key: 'address', label: 'Tỉnh/Thành phố hiện tại', icon: 'fa-home', value: cu.address, placeholder: 'Nhập địa chỉ cụ thể...', selectOpts: VN_PROVINCES, allowCustom: true, onSave: v => root.child(`users/${me.uid}/address`).set(v) },
        { key: 'hometown', label: 'Quê quán', icon: 'fa-map-marker-alt', value: cu.hometown, placeholder: 'Nhập quê quán cụ thể...', selectOpts: VN_PROVINCES, allowCustom: true, onSave: v => root.child(`users/${me.uid}/hometown`).set(v) },
        { key: 'birthday', label: 'Ngày sinh', icon: 'fa-birthday-cake', value: cu.birthday, placeholder: 'VD: 14 tháng 8, 2008', onSave: v => root.child(`users/${me.uid}/birthday`).set(v) },
        { key: 'relationship', label: 'Tình trạng mối quan hệ', icon: 'fa-heart', value: cu.relationship, selectOpts: ['', 'Độc thân', 'Đang hẹn hò', 'Đã đính hôn', 'Đã kết hôn', 'Phức tạp'], onSave: v => root.child(`users/${me.uid}/relationship`).set(v) },
        { key: 'gender', label: 'Giới tính', icon: 'fa-user', value: cu.gender, selectOpts: ['', 'Nam', 'Nữ', 'Tùy chỉnh'], onSave: v => root.child(`users/${me.uid}/gender`).set(v) },
        { key: 'pronoun', label: 'Danh xưng', icon: 'fa-id-badge', value: cu.pronoun, selectOpts: ['', 'anh ấy', 'cô ấy', 'họ'], onSave: v => root.child(`users/${me.uid}/pronoun`).set(v) },
        { key: 'language', label: 'Ngôn ngữ', icon: 'fa-comment-dots', value: cu.language, placeholder: 'Nhập ngôn ngữ...', selectOpts: LANGUAGE_PRESETS, allowCustom: true, onSave: v => root.child(`users/${me.uid}/language`).set(v) }
      ]);
    } else if (curCat === 'work') {
      right.append(el('h4', 'font-extrabold text-base', 'Công việc'));
      addFields([
        { key: 'work', label: 'Kinh nghiệm làm việc', icon: 'fa-briefcase', value: cu.work, placeholder: 'VD: Thiết kế đồ họa tại...', onSave: v => root.child(`users/${me.uid}/work`).set(v) }
      ]);
    } else if (curCat === 'education') {
      right.append(el('h4', 'font-extrabold text-base', 'Trình độ học vấn'));
      addFields([
        { key: 'college', label: 'Trường cao đẳng / đại học', icon: 'fa-graduation-cap', value: cu.college, placeholder: 'Tên trường đại học / cao đẳng...', onSave: v => root.child(`users/${me.uid}/college`).set(v) },
        { key: 'school', label: 'Trường trung học / Học vấn', icon: 'fa-school', value: cu.school, placeholder: 'Nhập tên trường cụ thể...', selectOpts: SCHOOL_PRESETS, allowCustom: true, onSave: v => root.child(`users/${me.uid}/school`).set(v) }
      ]);
    } else if (curCat === 'hobbies') {
      const hHead = el('div', 'flex items-center justify-between');
      hHead.append(el('h4', 'font-extrabold text-base', 'Sở thích'));
      if (isMe) {
        const pb = el('button', 'px-2.5 py-1 rounded-lg bg-[#242526] text-xs font-semibold', privMeta('hobbies'));
        pb.onclick = () => openAboutAudienceModal('hobbies', 'Sở thích', drawRight);
        hHead.append(pb);
      }
      right.append(hHead);
      const curH = new Set(Array.isArray(cu.hobbies) ? cu.hobbies : (cu.hobbies ? Object.values(cu.hobbies) : []));
      if (!isMe) {
        if (!curH.size || !canViewAboutField(uid, cu, 'hobbies')) right.append(el('div', 'text-xs text-gray-400', 'Chưa chia sẻ sở thích.'));
        else { const g = el('div', 'flex flex-wrap gap-2'); curH.forEach(h => g.append(el('span', 'px-3 py-1.5 rounded-full bg-[#242526] border border-white/10 text-xs font-bold', h))); right.append(g); }
      } else {
        const g = el('div', 'flex flex-wrap gap-2');
        HOBBY_PRESETS.forEach(h => {
          const on = curH.has(h);
          const b = el('button', `px-3 py-1.5 rounded-full text-xs font-bold border ${on ? 'bg-blue-600 border-blue-500 text-white' : 'bg-[#242526] border-white/10 text-gray-200 hover:bg-white/10'}`, h);
          b.type = 'button';
          b.onclick = async () => {
            if (curH.has(h)) curH.delete(h); else curH.add(h);
            const arr = [...curH];
            await root.child(`users/${me.uid}/hobbies`).set(arr);
            drawRight();
          };
          g.append(b);
        });
        right.append(g);
      }
    } else if (curCat === 'interests') {
      right.append(el('h4', 'font-extrabold text-base', 'Mối quan tâm'));
      addFields([
        { key: 'music', label: 'Âm nhạc yêu thích', icon: 'fa-music', value: cu.music, placeholder: 'Tên bài hát / ca sĩ yêu thích...', onSave: v => root.child(`users/${me.uid}/music`).set(v) },
        { key: 'favGame', label: 'Trò chơi / Thể thao yêu thích', icon: 'fa-gamepad', value: cu.favGame, placeholder: 'VD: Cầu lông, Liên Quân...', onSave: v => root.child(`users/${me.uid}/favGame`).set(v) }
      ]);
    } else if (curCat === 'contact') {
      right.append(el('h4', 'font-extrabold text-base', 'Thông tin liên hệ'));
      addFields([
        { key: 'phone', label: 'Số điện thoại di động', icon: 'fa-phone', value: cu.phone, placeholder: 'VD: 0978...', onSave: v => root.child(`users/${me.uid}/phone`).set(v) },
        { key: 'email', label: 'Email', icon: 'fa-envelope', value: cu.email || (isMe ? me.email : ''), placeholder: 'Email...', onSave: v => root.child(`users/${me.uid}/email`).set(v) },
        { key: 'socialLink', label: 'Trang web / Mạng xã hội', icon: 'fa-link', value: cu.socialLink, placeholder: 'VD: https://facebook.com/...', onSave: v => root.child(`users/${me.uid}/socialLink`).set(v) }
      ]);
    } else if (curCat === 'name') {
      right.append(el('h4', 'font-extrabold text-base', 'Tên & Biệt danh'));
      addFields([
        { key: 'name', label: 'Tên hiển thị', icon: 'fa-user', value: cu.name, placeholder: 'Tên của bạn...', onSave: async v => { if (v) { await me.updateProfile({ displayName: v }); await root.child(`users/${me.uid}/name`).set(v); } } },
        { key: 'nickname', label: 'Biệt danh', icon: 'fa-tag', value: cu.nickname, placeholder: 'Biệt danh thường gọi...', onSave: v => root.child(`users/${me.uid}/nickname`).set(v) }
      ]);
    }

    if (!right.children.length || (right.children.length === 1 && !isMe)) {
      right.append(el('div', 'text-xs text-gray-400 py-4', 'Không có thông tin để hiển thị.'));
    }
  };

  drawNav(); drawRight();
  wrap.append(left, right);
  return wrap;
}

/* ================== FRIEND ACTIONS ================== */
function refreshFriendButtonsUI() {
  if (viewMode === 'profile') renderProfilePage();
  if (viewMode === 'friends' && typeof renderFriendsPage === 'function') renderFriendsPage();
  if (viewMode === 'search' && typeof renderSearchPage === 'function') renderSearchPage();
  if (viewMode === 'radar' && typeof radarScanning !== 'undefined' && !radarScanning && typeof renderRadarBlips === 'function') renderRadarBlips(true);
}

async function sendFriendReq(uid) {
  try {
    ((users[me.uid] || (users[me.uid] = {})).sentReqs || (users[me.uid].sentReqs = {}))[uid] = true;
    refreshFriendButtonsUI();
    await root.child(`friendReqs/${uid}/${me.uid}`).set(true);
    await root.child(`users/${me.uid}/sentReqs/${uid}`).set(true);
    showToast('Đã gửi lời mời kết bạn', 'emerald');
  } catch (e) { fail(e); }
}

async function cancelFriendReq(uid) {
  try {
    if (users[me.uid]?.sentReqs) delete users[me.uid].sentReqs[uid];
    refreshFriendButtonsUI();
    await root.child(`friendReqs/${uid}/${me.uid}`).remove();
    await root.child(`users/${me.uid}/sentReqs/${uid}`).remove();
    showToast('Đã hủy lời mời kết bạn', 'amber');
  } catch (e) { fail(e); }
}

async function acceptFriend(uid, menu) {
  try {
    (friendsMap[me.uid] || (friendsMap[me.uid] = {}))[uid] = true;
    if (friendReqs) delete friendReqs[uid];
    if (users[me.uid]?.sentReqs) delete users[me.uid].sentReqs[uid];
    refreshFriendButtonsUI();
    await root.child(`friends/${me.uid}/${uid}`).set(true);
    await root.child(`friends/${uid}/${me.uid}`).set(true);
    await root.child(`friendReqs/${me.uid}/${uid}`).remove();
    await root.child(`users/${me.uid}/sentReqs/${uid}`).remove();
    if (menu) menu.remove();
    showToast('Đã trở thành bạn bè!', 'emerald');
  } catch (e) { fail(e); }
}

async function unfriend(uid) {
  try {
    if (friendsMap[me.uid]) delete friendsMap[me.uid][uid];
    if (users[me.uid]?.sentReqs) delete users[me.uid].sentReqs[uid];
    refreshFriendButtonsUI();
    await root.child(`friends/${me.uid}/${uid}`).remove();
    await root.child(`friends/${uid}/${me.uid}`).remove();
    await root.child(`users/${me.uid}/sentReqs/${uid}`).remove();
    showToast('Đã hủy kết bạn', 'amber');
  } catch (e) { fail(e); }
}

async function toggleBlock(uid) {
  const cur = isBlockedByMe(uid), nm = users[uid]?.name || 'người dùng này';
  if (!cur && !(await webConfirm(`Khi chặn ${nm}, hai bạn sẽ tự động hủy kết bạn và không thể nhắn tin, gọi điện hay xem trang cá nhân của nhau.`, 'Chặn', true))) return;
  try {
    await root.child(`users/${me.uid}/blocked/${uid}`).set(cur ? null : TS);
    if (!cur) {
      await Promise.allSettled([
        root.child(`friends/${me.uid}/${uid}`).remove(),
        root.child(`friends/${uid}/${me.uid}`).remove(),
        root.child(`friendReqs/${me.uid}/${uid}`).remove(),
        root.child(`friendReqs/${uid}/${me.uid}`).remove(),
        root.child(`users/${me.uid}/sentReqs/${uid}`).remove(),
        root.child(`users/${uid}/sentReqs/${me.uid}`).remove()
      ]);
      if (typeof activeCall !== 'undefined' && activeCall) endCall();
    }
    showToast(cur ? 'Đã bỏ chặn' : 'Đã chặn người dùng', cur ? 'emerald' : 'red');
  } catch (e) { fail(e); }
}

/* ================== AVATAR CROPPER ================== */
function openAvatarCropModal(file, onSave) {
  if (!file) return;
  if (file.size > 20 * 1024 * 1024) return showToast('Ảnh quá nặng (tối đa 20 MB)', 'amber');
  $('u069CropModal')?.remove();

  const ov = el('div', 'fixed inset-0 z-[120] bg-black/80 backdrop-blur-sm flex items-center justify-center p-3');
  ov.id = 'u069CropModal';
  ov.innerHTML = `
    <div class="ux u069" style="animation:popIn .18s var(--ux-spring)">
      <div class="u069-top">
        <span class="u069-me"><img id="u69Mini" alt=""></span>
        <span class="min-w-0 flex-1"><b>Cắt ảnh đại diện</b><small>Kéo, cuộn zoom & căn mặt vào vòng tròn</small></span>
        <button type="button" id="u69Close" class="w-8 h-8 rounded-full bg-[#242526] text-gray-300 text-sm shrink-0">✕</button>
      </div>
      <div class="u069-crop" id="u69Stage" tabindex="0">
        <img id="u69Img" class="u069-img" alt="Crop">
        <span class="u069-shade"></span>
        <span class="u069-grid"></span>
        <span class="u069-ring"></span>
      </div>
      <div class="u069-tools">
        <svg viewBox="0 0 18 18"><circle cx="8" cy="8" r="5"/><path d="M12 12l4 4M6 8h4"/></svg>
        <input id="u69Zoom" class="u069-z" type="range" min="100" max="300" value="100">
        <svg viewBox="0 0 18 18"><circle cx="8" cy="8" r="5"/><path d="M12 12l4 4M6 8h4M8 6v4"/></svg>
        <button id="u69Rot" class="u069-rot" type="button" title="Xoay 90°"><svg viewBox="0 0 18 18"><path d="M14.5 9A5.5 5.5 0 1 1 9 3.5h3M10.5 1.5L12.5 3.5 10.5 5.5"/></svg></button>
      </div>
      <div class="u069-acts">
        <label class="u069-b ghost flex items-center justify-center cursor-pointer">Ảnh khác<input id="u69Other" type="file" accept="image/*" class="hidden"></label>
        <button id="u69Save" class="u069-b main" type="button">Cắt & Lưu</button>
      </div>
    </div>`;
  document.body.append(ov);

  const card = ov.querySelector('.u069'), stage = $('u69Stage'), img = $('u69Img'), mini = $('u69Mini'), zoom = $('u69Zoom'), rot = $('u69Rot'), save = $('u69Save'), meBox = ov.querySelector('.u069-me');
  let x = 0, y = 0, z = 1, r = 0, dispW = 280, dispH = 280, objUrl = '';

  const getDims = () => { const boxW = stage.clientWidth || 280, ringR = boxW * (120 / 280); return { boxW, ringR }; };
  const clamp = () => {
    const { ringR } = getDims(), rotOdd = (Math.abs(r) % 180) !== 0;
    const visW = (rotOdd ? dispH : dispW) * z, visH = (rotOdd ? dispW : dispH) * z;
    const mx = Math.max(0, visW / 2 - ringR), my = Math.max(0, visH / 2 - ringR);
    x = Math.max(-mx, Math.min(mx, x)); y = Math.max(-my, Math.min(my, y));
  };
  const renderExport = (size = 300) => {
    const { ringR } = getDims(), scale = size / (2 * ringR);
    const c = document.createElement('canvas'); c.width = size; c.height = size;
    const ctx = c.getContext('2d');
    ctx.translate(size / 2 + x * scale, size / 2 + y * scale);
    ctx.rotate(r * Math.PI / 180); ctx.scale(z * scale, z * scale);
    ctx.drawImage(img, -dispW / 2, -dispH / 2, dispW, dispH);
    return c.toDataURL('image/jpeg', 0.82);
  };
  let miniT = 0;
  const paint = () => {
    clamp();
    img.style.transform = `translate(calc(-50% + ${x.toFixed(1)}px), calc(-50% + ${y.toFixed(1)}px)) rotate(${r}deg) scale(${z.toFixed(3)})`;
    zoom.value = Math.round(z * 100);
    zoom.style.setProperty('--f', ((z - 1) / 2 * 100).toFixed(1) + '%');
    clearTimeout(miniT);
    miniT = setTimeout(() => { if (img.naturalWidth) mini.src = renderExport(100); }, 45);
  };
  const loadFile = f => {
    if (objUrl) URL.revokeObjectURL(objUrl);
    objUrl = URL.createObjectURL(f);
    img.onload = () => {
      const { boxW } = getDims(), minSide = Math.min(img.naturalWidth, img.naturalHeight), ratio = boxW / minSide;
      dispW = img.naturalWidth * ratio; dispH = img.naturalHeight * ratio;
      img.style.width = dispW + 'px'; img.style.height = dispH + 'px';
      x = 0; y = 0; z = 1; r = 0; paint(); mini.src = renderExport(100);
    };
    img.src = objUrl;
  };
  loadFile(file);

  let sx = 0, sy = 0, ox = 0, oy = 0, down = false;
  stage.addEventListener('pointerdown', e => { if (e.button !== 0 && e.pointerType === 'mouse') return; down = true; sx = e.clientX; sy = e.clientY; ox = x; oy = y; stage.setPointerCapture(e.pointerId); stage.classList.add('drag'); });
  stage.addEventListener('pointermove', e => { if (!down) return; x = ox + (e.clientX - sx); y = oy + (e.clientY - sy); paint(); });
  const up = () => { down = false; stage.classList.remove('drag'); };
  stage.addEventListener('pointerup', up); stage.addEventListener('pointercancel', up);
  stage.addEventListener('wheel', e => { e.preventDefault(); stage.classList.add('now'); z = Math.max(1, Math.min(3, z * (e.deltaY < 0 ? 1.08 : 0.92))); paint(); clearTimeout(stage._t); stage._t = setTimeout(() => stage.classList.remove('now'), 120); }, { passive: false });
  stage.addEventListener('keydown', e => {
    const s = e.shiftKey ? 20 : 6;
    if (e.key === 'ArrowLeft') x += s; else if (e.key === 'ArrowRight') x -= s; else if (e.key === 'ArrowUp') y += s; else if (e.key === 'ArrowDown') y -= s;
    else if (e.key === '+' || e.key === '=') z = Math.min(3, z + 0.1); else if (e.key === '-') z = Math.max(1, z - 0.1); else return;
    e.preventDefault(); paint();
  });
  zoom.addEventListener('input', () => { stage.classList.add('now'); z = zoom.value / 100; paint(); });
  zoom.addEventListener('change', () => stage.classList.remove('now'));
  rot.addEventListener('click', () => { r = (r + 90) % 360; paint(); });
  $('u69Other').onchange = e => { const nf = e.target.files[0]; if (nf) loadFile(nf); e.target.value = ''; };

  const cleanup = () => { if (objUrl) URL.revokeObjectURL(objUrl); ov.remove(); };
  $('u69Close').onclick = cleanup;
  ov.onclick = e => { if (e.target === ov) cleanup(); };

  save.onclick = () => {
    if (!img.naturalWidth || save.disabled) return;
    save.disabled = true;
    const dataUrl = renderExport(300);
    save.classList.add('ok'); save.textContent = 'Đã cắt ✓';
    const { boxW, ringR } = getDims(), rw = ringR * 2, pad = (boxW - rw) / 2;
    const fly = el('img', 'u069-fly'); fly.src = dataUrl;
    fly.style.width = rw + 'px'; fly.style.height = rw + 'px'; fly.style.left = '0'; fly.style.top = '0'; fly.style.transformOrigin = '0 0';
    card.append(fly);
    const fx = stage.offsetLeft + pad, fy = stage.offsetTop + pad, tx = meBox.offsetLeft, ty = meBox.offsetTop, k = meBox.offsetWidth / rw;
    fly.animate([
      { transform: `translate(${fx}px,${fy}px) scale(1)` },
      { transform: `translate(${tx}px,${ty}px) scale(${k})` }
    ], { duration: 480, easing: 'cubic-bezier(.6,0,.2,1)', fill: 'forwards' }).onfinish = () => {
      fly.remove(); cleanup(); onSave(dataUrl);
    };
  };
}

/* ================== CHỈNH SỬA TRANG CÁ NHÂN KIỂU FACEBOOK ================== */
function parseViDob(str) {
  const m = String(str || '').match(/(\d{1,2})\s*(?:tháng|\/|-)\s*(\d{1,2})(?:\s*(?:,|\/|-)\s*(\d{4}))?/i);
  if (m) return { day: Math.max(1, Math.min(31, +m[1])), month: Math.max(1, Math.min(12, +m[2])), year: m[3] ? +m[3] : (new Date().getFullYear() - 18) };
  return { day: 14, month: 8, year: new Date().getFullYear() - 18 };
}

function openProfileModal(initialPane = 'main') {
  closeModal('profileModal');
  $('fbEditPfModal')?.remove();

  const ov = el('div', 'fixed inset-0 bg-black/80 backdrop-blur-sm flex items-center justify-center p-0 sm:p-4');
  ov.id = 'fbEditPfModal'; ov.style.zIndex = '106';
  const card = el('div', 'glass-card w-full max-w-lg h-[100dvh] sm:h-[88vh] sm:rounded-2xl rounded-none flex flex-col overflow-hidden shadow-2xl');

  const hd = el('div', 'safe-top px-4 py-3.5 border-b border-white/10 flex items-center justify-between shrink-0 bg-[#18191B]');
  const backB = el('button', 'w-9 h-9 rounded-full hover:bg-white/10 flex items-center justify-center text-sm');
  backB.type = 'button'; backB.innerHTML = '<i class="fas fa-chevron-left"></i>';
  const titleEl = el('h3', 'font-extrabold text-base sm:text-lg', 'Chỉnh sửa trang cá nhân');
  const rightSlot = el('div', 'w-12 flex justify-end');
  hd.append(backB, titleEl, rightSlot);

  const body = el('div', 'p-4 space-y-5 overflow-y-auto flex-1');
  const stack = [initialPane === 'main' ? 'main' : initialPane];
  if (stack[0] !== 'main') stack.unshift('main');

  const go = pane => { stack.push(pane); draw(); };
  backB.onclick = () => { if (stack.length > 1) { stack.pop(); draw(); } else ov.remove(); };

  const mkSecHead = (title, btnText, onBtn) => {
    const r = el('div', 'flex items-center justify-between');
    r.append(el('h4', 'font-extrabold text-base sm:text-lg', title));
    if (btnText) {
      const b = el('button', 'text-sm font-semibold text-blue-400 hover:underline', btnText);
      b.type = 'button'; b.onclick = onBtn; r.append(b);
    }
    return r;
  };

  function draw() {
    const cur = stack[stack.length - 1], u = users[me.uid] || {};
    body.replaceChildren(); rightSlot.replaceChildren();

    if (cur === 'main') {
      titleEl.textContent = 'Chỉnh sửa trang cá nhân';

      // 1. Ảnh đại diện
      const avSec = el('div', 'space-y-3 pb-4 border-b border-white/10');
      const avPick = () => {
        const fi = document.createElement('input'); fi.type = 'file'; fi.accept = 'image/*';
        fi.onchange = () => {
          const f = fi.files[0]; if (!f) return;
          openAvatarCropModal(f, async dataUrl => {
            await root.child('users/' + me.uid).update({ avatar: dataUrl }).catch(fail);
            await root.child('posts').push({ uid: me.uid, actionText: 'đã cập nhật ảnh đại diện.', text: '', img: dataUrl, at: TS }).catch(() => {});
            showToast('Đã cập nhật ảnh đại diện', 'emerald');
            draw();
          });
        };
        fi.click();
      };
      const avBox = el('div', 'flex justify-center pt-1');
      const avWrap = el('div', 'cursor-pointer rounded-full overflow-hidden hover:opacity-90 transition');
      avWrap.append(makeAvatar(me.uid, 'w-32 h-32 text-4xl', false));
      avWrap.onclick = avPick;
      avBox.append(avWrap);
      avSec.append(mkSecHead('Ảnh đại diện', u.avatar ? 'Chỉnh sửa' : 'Thêm', avPick), avBox);

      // 2. Ảnh bìa
      const cvSec = el('div', 'space-y-3 pb-4 border-b border-white/10');
      const cvPick = () => {
        const fi = document.createElement('input'); fi.type = 'file'; fi.accept = 'image/*';
        fi.onchange = async () => { const f = fi.files[0]; if (f) { await uploadCoverFile(f); draw(); } };
        fi.click();
      };
      const cvBox = el('div', 'w-full h-44 rounded-2xl overflow-hidden bg-[#242526] border border-white/10 flex items-center justify-center cursor-pointer');
      cvBox.onclick = cvPick;
      if (safeImg(u.cover)) {
        const im = el('img', 'w-full h-full object-cover'); im.src = safeImg(u.cover); cvBox.append(im);
      } else {
        cvBox.innerHTML = `<div class="text-center text-gray-400 text-xs space-y-1"><i class="fas fa-image text-2xl block"></i><span>Chọn ảnh bìa</span></div>`;
      }
      cvSec.append(mkSecHead('Ảnh bìa', u.cover ? 'Chỉnh sửa' : 'Thêm', cvPick), cvBox);

      // 3. Tiểu sử & Nhạc
      const bioSec = el('div', 'space-y-2.5 pb-4 border-b border-white/10');
      const bioCard = el('div', 'text-center py-2 px-3 rounded-xl hover:bg-white/5 cursor-pointer space-y-1');
      bioCard.onclick = () => go('bio');
      bioCard.append(el('div', `text-sm whitespace-pre-wrap ${u.bio ? '' : 'text-gray-400'}`, u.bio || 'Mô tả bản thân...'));
      if (u.music) bioCard.append(el('div', 'text-xs text-blue-400 font-semibold', '🎵 ' + u.music));
      bioSec.append(mkSecHead('Tiểu sử', u.bio ? 'Chỉnh sửa' : 'Thêm', () => go('bio')), bioCard);

      // 4. Chi tiết
      const detSec = el('div', 'space-y-2.5 pb-4 border-b border-white/10');
      detSec.append(mkSecHead('Chi tiết', 'Chỉnh sửa', () => go('details')));
      const detRows = [
        { ic: 'fa-user', txt: u.name ? `Tên hiển thị: ${u.name}` : 'Chưa có tên hiển thị' },
        { ic: 'fa-map-marker-alt', txt: u.hometown ? `Đến từ ${u.hometown}` : 'Quê quán', empty: !u.hometown },
        { ic: 'fa-home', txt: u.address ? `Sống tại ${u.address}` : 'Tỉnh/Thành phố hiện tại', empty: !u.address },
        { ic: 'fa-briefcase', txt: u.work || 'Nơi làm việc', empty: !u.work },
        { ic: 'fa-graduation-cap', txt: u.school || 'Học vấn', empty: !u.school },
        { ic: 'fa-heart', txt: u.relationship || 'Tình trạng mối quan hệ', empty: !u.relationship }
      ];
      detRows.forEach(r => {
        const row = el('div', `flex items-center gap-3 text-sm py-0.5 ${r.empty ? 'text-gray-400' : ''}`);
        row.innerHTML = `<i class="fas ${r.ic} w-5 text-center opacity-75"></i><span class="truncate">${r.txt}</span>`;
        detSec.append(row);
      });

      // 5. Nổi bật
      const hlSec = el('div', 'space-y-3 pb-4 border-b border-white/10');
      const hls = Object.entries(u.highlights || {});
      hlSec.append(mkSecHead('Nổi bật', hls.length ? 'Chỉnh sửa' : 'Thêm', () => hls.length ? openManageHighlightsModal() : openEditHighlightModal(null)));
      const hlRow = el('div', 'flex gap-2.5 overflow-x-auto no-scrollbar');
      const addTile = el('button', 'shrink-0 w-24 space-y-1 text-center group'); addTile.type = 'button';
      addTile.onclick = () => openEditHighlightModal(null);
      addTile.innerHTML = `<div class="w-24 h-36 rounded-xl bg-[#242526] border border-white/15 group-hover:border-blue-500 flex items-center justify-center text-2xl text-gray-300">+</div><div class="text-xs font-semibold">Mới</div>`;
      hlRow.append(addTile);
      hls.forEach(([hid, h]) => {
        const item = el('div', 'shrink-0 w-24 space-y-1 cursor-pointer');
        const firstSt = (h.coverSid && stories[h.coverSid]) || (Array.isArray(h.storyIds) && h.storyIds[0] ? stories[h.storyIds[0]] : null);
        const cov = safeImg(h.img || firstSt?.img);
        const bx = el('div', 'w-24 h-36 rounded-xl overflow-hidden bg-[#242526] border border-white/15 relative');
        if (cov) { const im = el('img', 'w-full h-full object-cover'); im.src = cov; bx.append(im); }
        else { const d = el('div', 'w-full h-full p-2 flex items-center justify-center text-center text-[11px] font-bold text-white', h.title || 'Tin'); d.style.background = h.bg || '#1d4ed8'; bx.append(d); }
        const cnt = Array.isArray(h.storyIds) ? h.storyIds.length : 1;
        if (cnt > 1) bx.append(el('span', 'absolute bottom-1.5 left-1.5 px-1.5 py-0.5 rounded bg-black/75 text-white text-[10px] font-bold', '+ ' + (cnt - 1)));
        bx.onclick = () => { ov.remove(); openHighlightViewer(me.uid, hid, h); };
        item.append(bx, el('div', 'text-xs font-semibold text-center truncate', h.title || ''));
        hlRow.append(item);
      });
      hlSec.append(hlRow);

      // 6. Tên người dùng (URL ngắn)
      const urlSec = el('div', 'space-y-2 pb-4 border-b border-white/10');
      const curUname = u.username || '';
      urlSec.append(mkSecHead('Tên người dùng (URL)', curUname ? 'Chỉnh sửa' : 'Thiết lập', () => go('username')));
      const uCard = el('button', 'w-full p-3 rounded-xl bg-[#242526] hover:bg-white/10 border border-white/10 text-left flex items-center justify-between gap-2');
      uCard.type = 'button';
      uCard.innerHTML = `<div class="min-w-0"><div class="text-sm font-bold text-blue-400 truncate">${curUname ? '/@' + curUname : 'Chưa đặt tên người dùng'}</div><div class="text-[11px] text-gray-400 truncate">${curUname ? location.origin + '/@' + curUname : 'Tạo đường dẫn ngắn gọn cho trang cá nhân của bạn'}</div></div><i class="fas fa-chevron-right text-xs text-gray-400 shrink-0"></i>`;
      uCard.onclick = () => go('username');
      urlSec.append(uCard);

      // 7. Nút dưới cùng giống Facebook
      const botBtn = el('button', 'w-full py-2.5 rounded-xl bg-blue-600/20 hover:bg-blue-600/30 text-blue-400 font-bold text-sm flex items-center justify-center gap-2');
      botBtn.type = 'button';
      botBtn.innerHTML = '<i class="fas fa-user-edit"></i><span>Chỉnh sửa thông tin giới thiệu</span>';
      botBtn.onclick = () => go('details');

      body.append(avSec, cvSec, bioSec, detSec, hlSec, urlSec, botBtn);
    } else if (cur === 'username') {
      titleEl.textContent = 'Chỉnh sửa tên người dùng';
      const saveB = el('button', 'text-sm font-extrabold text-blue-400 disabled:opacity-40', 'Lưu'); saveB.type = 'button';
      rightSlot.append(saveB);

      const RESERVED = new Set(['post', 'saved', 'radar', 'groups', 'group', 'messages', 'settings', 'friends', 'notifications', 'dating', 'litchat', 'menu', 'profile', 'api']);
      const isTaken = cand => {
        const low = cand.toLowerCase();
        if (RESERVED.has(low)) return true;
        return Object.entries(users || {}).some(([id, usr]) => id !== me.uid && (usr?.username || '').toLowerCase() === low);
      };
      const toSlug = raw => String(raw || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/đ/g, 'd').replace(/Đ/g, 'D').toLowerCase().replace(/[^a-z0-9._]/g, '');
      const buildUniqueSugs = (baseRaw, count = 3) => {
        let base = toSlug(baseRaw) || toSlug(u.name) || 'user';
        if (base.length < 3) base = base + 'vn';
        base = base.slice(0, 38);
        const dobYear = parseViDob(u.birthday).year;
        const yrTail = String(dobYear).slice(-2);
        const cands = [
          `${base}${yrTail}`, `${base}.${yrTail}`, `${base}_vn`,
          `${base}${Math.floor(10 + Math.random() * 89)}`,
          `${base}.${Math.floor(100 + Math.random() * 899)}`,
          `${base}_${Math.floor(10 + Math.random() * 899)}`
        ];
        const out = [];
        for (const c of cands) {
          if (c.length >= 3 && !isTaken(c) && !out.includes(c)) out.push(c);
          if (out.length >= count) break;
        }
        while (out.length < count) {
          const r = `${base.slice(0, 35)}${Math.floor(100 + Math.random() * 8999)}`;
          if (!isTaken(r) && !out.includes(r)) out.push(r);
        }
        return out;
      };

      const intro = el('p', 'text-xs text-gray-400 leading-relaxed', 'Tên người dùng của bạn phải là duy nhất để tạo liên kết URL ngắn gọn cho trang cá nhân và dễ tìm kiếm.');
      const inpWrap = el('div', 'relative rounded-2xl bg-[#242526] border border-white/15 p-3 transition');
      inpWrap.innerHTML = `<div class="text-[11px] text-gray-400 mb-0.5">Tên người dùng</div>`;
      const inpRow = el('div', 'flex items-center gap-2');
      const inp = el('input', 'flex-1 bg-transparent text-sm sm:text-base font-bold outline-none');
      inp.maxLength = 50; inp.placeholder = 'VD: phicao2kk'; inp.value = u.username || '';
      const clrB = el('button', 'w-6 h-6 rounded-full bg-white/15 text-xs flex items-center justify-center shrink-0', '✕'); clrB.type = 'button';
      clrB.onclick = () => { inp.value = ''; validate(); inp.focus(); };
      inpRow.append(inp, clrB); inpWrap.append(inpRow);

      const metaRow = el('div', 'flex items-center justify-between text-[11px] pt-1');
      const statusMsg = el('span', 'font-bold');
      const cntLbl = el('span', 'text-gray-400', `${inp.value.length}/50`);
      metaRow.append(statusMsg, cntLbl);

      const previewUrl = el('div', 'text-xs text-gray-400 p-3 rounded-xl bg-[#242526]/70 border border-white/10 break-all');
      const sugHeader = el('div', 'flex items-center justify-between pt-1');
      const rndBtn = el('button', 'px-3 py-1.5 rounded-full bg-blue-600/20 hover:bg-blue-600/30 text-blue-400 text-xs font-bold flex items-center gap-1.5', '🎲 Random từ tên này');
      rndBtn.type = 'button';
      sugHeader.append(el('span', 'text-xs font-bold text-gray-400', 'Gợi ý khả dụng'), rndBtn);
      const sugBox = el('div', 'flex flex-wrap gap-2');

      const drawSugs = (seedText) => {
        const list = buildUniqueSugs(seedText, 3);
        sugBox.replaceChildren(...list.map(s => {
          const b = el('button', 'px-3 py-1.5 rounded-full bg-[#242526] hover:bg-blue-600/25 border border-white/15 text-xs font-bold text-blue-300', '@' + s);
          b.type = 'button';
          b.onclick = () => { inp.value = s; validate(); };
          return b;
        }));
      };

      const validate = () => {
        const raw = inp.value.trim(), clean = toSlug(raw);
        if (raw !== clean) inp.value = clean;
        cntLbl.textContent = `${clean.length}/50`;
        clrB.classList.toggle('hidden', !clean);
        previewUrl.innerHTML = `URL trang cá nhân: <b class="text-gray-200">${location.origin}/@${clean || '...'}</b>`;

        if (!clean) {
          inpWrap.style.borderColor = ''; statusMsg.textContent = ''; saveB.disabled = false;
          drawSugs(u.name || 'user');
          return true;
        }
        if (clean.length < 3) {
          inpWrap.style.borderColor = 'var(--ux-danger)';
          statusMsg.className = 'font-bold text-rose-400';
          statusMsg.textContent = '⚠️ Tối thiểu 3 ký tự (a-z, 0-9, ., _)';
          saveB.disabled = true;
          drawSugs(clean);
          return false;
        }
        if (isTaken(clean)) {
          inpWrap.style.borderColor = 'var(--ux-danger)';
          statusMsg.className = 'font-bold text-rose-400';
          statusMsg.textContent = '❌ Tên người dùng này đã có người sử dụng!';
          saveB.disabled = true;
          drawSugs(clean);
          return false;
        }
        inpWrap.style.borderColor = 'var(--ux-mint)';
        statusMsg.className = 'font-bold text-emerald-400';
        statusMsg.textContent = '✓ Tên người dùng hợp lệ & chưa trùng ai';
        saveB.disabled = false;
        drawSugs(clean);
        return true;
      };

      inp.oninput = validate;
      rndBtn.onclick = () => {
        const pick = buildUniqueSugs(inp.value.trim() || u.name, 1)[0];
        if (pick) { inp.value = pick; validate(); }
      };
      saveB.onclick = async () => {
        if (!validate()) return;
        const val = inp.value.trim().toLowerCase();
        (users[me.uid] || (users[me.uid] = {})).username = val || null;
        await root.child(`users/${me.uid}/username`).set(val || null).catch(fail);
        if (typeof setRoute === 'function') setRoute(val ? `/@${val}` : `/profile/${me.uid}/`);
        showToast(val ? `Đã cập nhật URL: /@${val}` : 'Đã gỡ tên người dùng ngắn', 'emerald');
        stack.pop(); draw();
      };

      body.append(intro, inpWrap, metaRow, previewUrl, sugHeader, sugBox);
      validate();
      setTimeout(() => inp.focus(), 40);
    } else if (cur === 'bio') {
      titleEl.textContent = 'Chỉnh sửa tiểu sử';
      const saveB = el('button', 'text-sm font-extrabold text-blue-400', 'Lưu'); saveB.type = 'button';
      rightSlot.append(saveB);

      const bioIn = el('textarea', 'w-full bg-[#242526] border border-white/15 rounded-2xl p-3.5 text-sm outline-none focus:border-blue-500 resize-none');
      bioIn.rows = 4; bioIn.maxLength = 240; bioIn.placeholder = 'Mô tả đôi nét về bản thân bạn...'; bioIn.value = u.bio || '';
      const cntLbl = el('div', 'text-[11px] text-gray-400 text-right', `${(u.bio || '').length}/240`);
      bioIn.oninput = () => cntLbl.textContent = `${bioIn.value.length}/240`;

      const musLbl = el('div', 'text-xs font-bold text-gray-400 pt-2', '🎵 Bài hát yêu thích trên trang cá nhân');
      const musIn = el('input', 'w-full bg-[#242526] border border-white/15 rounded-xl px-3.5 py-2.5 text-sm outline-none focus:border-blue-500');
      musIn.maxLength = 70; musIn.placeholder = 'VD: Viết Tiếp Câu Chuyện Hòa Bình'; musIn.value = u.music || '';

      saveB.onclick = async () => {
        const nb = bioIn.value.trim(), nm = musIn.value.trim();
        Object.assign(users[me.uid] || (users[me.uid] = {}), { bio: nb, music: nm });
        await root.child('users/' + me.uid).update({ bio: nb, music: nm }).catch(fail);
        if (viewMode === 'profile') renderProfilePage();
        showToast('Đã lưu tiểu sử', 'emerald');
        stack.pop(); draw();
      };
      body.append(bioIn, cntLbl, musLbl, musIn);
      setTimeout(() => bioIn.focus(), 40);
    } else if (cur === 'details') {
      titleEl.textContent = 'Chỉnh sửa chi tiết';
      const saveB = el('button', 'text-sm font-extrabold text-blue-400', 'Lưu'); saveB.type = 'button';
      rightSlot.append(saveB);

      const fields = [
        { k: 'name', label: 'Tên hiển thị', ph: 'VD: Cao Phi', max: 40, val: u.name || me.displayName || '' },
        { k: 'work', label: 'Công việc', ph: 'VD: Người sáng tạo nội dung số', max: 70, val: u.work || '' },
        { k: 'school', label: 'Học vấn / Trường học', ph: 'Nhập tên trường cụ thể...', max: 80, val: u.school || '', opts: SCHOOL_PRESETS, custom: true },
        { k: 'address', label: 'Tỉnh / Thành phố hiện tại', ph: 'Nhập địa chỉ cụ thể...', max: 60, val: u.address || '', opts: VN_PROVINCES, custom: true },
        { k: 'hometown', label: 'Quê quán', ph: 'Nhập quê quán cụ thể...', max: 60, val: u.hometown || '', opts: VN_PROVINCES, custom: true },
        { k: 'birthday', label: 'Ngày sinh', ph: 'VD: 14 tháng 8, 2008', max: 40, val: u.birthday || '' },
        { k: 'relationship', label: 'Tình trạng mối quan hệ', max: 50, val: u.relationship || '', opts: ['Độc thân', 'Đang hẹn hò', 'Đã đính hôn', 'Đã kết hôn', 'Phức tạp'] },
        { k: 'gender', label: 'Giới tính', max: 20, val: u.gender || '', opts: ['Nam', 'Nữ', 'Tùy chỉnh'], custom: true },
        { k: 'language', label: 'Ngôn ngữ', ph: 'Nhập ngôn ngữ...', max: 50, val: u.language || '', opts: LANGUAGE_PRESETS, custom: true }
      ];
      const readers = {};
      fields.forEach(f => {
        const w = el('div', 'space-y-1');
        w.append(el('div', 'text-xs font-bold text-gray-400', f.label));
        if (f.k === 'birthday' && typeof openCalendarDobPicker === 'function') {
          let curDob = f.val || '';
          const btn = el('button', 'w-full flex items-center justify-between gap-2 bg-[#242526] border border-white/15 hover:border-blue-500 rounded-xl px-3.5 py-2.5 text-sm font-semibold text-left');
          btn.type = 'button';
          const syncBtn = () => {
            const p0 = parseViDob(curDob);
            const age = curDob && typeof calcAge === 'function' ? calcAge(p0.day, p0.month, p0.year) : null;
            btn.innerHTML = `<span class="inline-flex items-center gap-2"><i class="fas fa-calendar-alt text-blue-400"></i><span>${curDob || 'Chọn ngày sinh...'}</span></span><span class="text-xs text-gray-400">${age != null ? age + ' tuổi ' : ''}▾</span>`;
          };
          btn.onclick = () => {
            const p0 = parseViDob(curDob);
            openCalendarDobPicker({
              day: p0.day, month: p0.month, year: p0.year,
              onPick: ({ day, month, year }) => {
                curDob = `${day} tháng ${month}, ${year}`;
                syncBtn();
              }
            });
          };
          syncBtn();
          w.append(btn);
          readers[f.k] = () => curDob.trim();
        } else if (f.opts) {
          const sel = el('select', 'w-full bg-[#242526] border border-white/15 rounded-xl px-3.5 py-2.5 text-sm outline-none focus:border-blue-500');
          const cInp = f.custom ? el('input', 'hidden w-full bg-[#242526] border border-white/15 rounded-xl px-3.5 py-2 text-sm outline-none focus:border-blue-500 mt-1.5') : null;
          if (cInp) { cInp.maxLength = f.max; cInp.placeholder = f.ph || f.label; }
          bindSelectWithCustom(sel, cInp, f.opts, f.val, '-- Chọn --');
          w.append(sel);
          if (cInp) w.append(cInp);
          readers[f.k] = () => readSelectOrCustom(sel, cInp);
        } else {
          const inp = el('input', 'w-full bg-[#242526] border border-white/15 rounded-xl px-3.5 py-2.5 text-sm outline-none focus:border-blue-500');
          inp.maxLength = f.max; inp.placeholder = f.ph || ''; inp.value = f.val;
          w.append(inp);
          readers[f.k] = () => inp.value.trim();
        }
        body.append(w);
      });

      saveB.onclick = async () => {
        const name = readers.name();
        if (!name) return showToast('Tên hiển thị không được để trống', 'red');
        try {
          const patch = {
            name,
            work: readers.work(),
            school: readers.school(),
            address: readers.address(),
            hometown: readers.hometown(),
            birthday: readers.birthday(),
            relationship: readers.relationship(),
            gender: readers.gender(),
            language: readers.language()
          };
          Object.assign(users[me.uid] || (users[me.uid] = {}), patch);
          await me.updateProfile({ displayName: name });
          await root.child('users/' + me.uid).update(patch);
          if (viewMode === 'profile') renderProfilePage();
          showToast('Đã lưu thông tin cá nhân', 'emerald');
          stack.pop(); draw();
        } catch (err) { fail(err); }
      };
    }
  }

  draw();
  card.append(hd, body);
  ov.append(card);
  ov.onclick = e => { if (e.target === ov) ov.remove(); };
  document.body.append(ov);
}

/* ================== QUẢN LÝ & CHỈNH SỬA TIN NỔI BẬT ================== */
function openManageHighlightsModal() {
  $('manageHlModal')?.remove();
  const ov = el('div', 'fixed inset-0 bg-black/80 backdrop-blur-sm flex items-center justify-center p-0 sm:p-4');
  ov.id = 'manageHlModal'; ov.style.zIndex = '110';
  const card = el('div', 'glass-card w-full max-w-lg h-[100dvh] sm:h-[82vh] sm:rounded-2xl rounded-none flex flex-col overflow-hidden shadow-2xl');
  card.innerHTML = `
    <div class="px-4 py-3.5 border-b border-white/10 flex items-center justify-between shrink-0">
      <span class="w-8"></span>
      <h3 class="font-extrabold text-base sm:text-lg">Chỉnh sửa tin nổi bật</h3>
      <button type="button" id="mhlClose" class="w-8 h-8 rounded-full bg-[#242526] text-gray-300 text-sm">✕</button>
    </div>
    <div id="mhlList" class="p-4 space-y-2.5 overflow-y-auto flex-1"></div>
    <div class="p-3.5 border-t border-white/10 shrink-0">
      <button type="button" id="mhlAdd" class="w-full py-2.5 rounded-xl bg-blue-600/20 hover:bg-blue-600/30 text-blue-400 font-bold text-sm">Thêm mới</button>
    </div>`;
  ov.append(card); document.body.append(ov);

  const draw = () => {
    const list = $('mhlList'); if (!list) return;
    list.replaceChildren();
    const hls = Object.entries(users[me.uid]?.highlights || {});
    if (!hls.length) return list.append(el('div', 'text-xs text-gray-400 text-center py-10', 'Bạn chưa có tin nổi bật nào.'));
    hls.forEach(([hid, h]) => {
      const firstSt = (h.coverSid && stories[h.coverSid]) || (Array.isArray(h.storyIds) && h.storyIds[0] ? stories[h.storyIds[0]] : null);
      const cover = safeImg(h.img || firstSt?.img);
      const cnt = Array.isArray(h.storyIds) ? h.storyIds.length : 1;
      const r = el('div', 'flex items-center justify-between gap-3 p-2.5 rounded-2xl bg-[#242526] border border-white/10');
      const l = el('div', 'flex items-center gap-3 min-w-0 flex-1 cursor-pointer');
      l.onclick = () => { ov.remove(); openEditHighlightModal(hid); };
      const thumb = el('div', 'w-14 h-20 rounded-xl overflow-hidden bg-black shrink-0');
      if (cover) { const im = el('img', 'w-full h-full object-cover'); im.src = cover; thumb.append(im); }
      else { const d = el('div', 'w-full h-full flex items-center justify-center text-[10px] font-bold text-white p-1 text-center', h.title || 'Tin'); d.style.background = h.bg || '#1d4ed8'; thumb.append(d); }
      const info = el('div', 'min-w-0');
      info.append(el('div', 'font-bold text-sm truncate', h.title || 'Tin nổi bật'), el('div', 'text-xs text-gray-400', `${cnt} mục · Cập nhật ${fmtTime(h.at)}`));
      l.append(thumb, info);
      const ed = el('button', 'w-9 h-9 rounded-full hover:bg-white/10 text-gray-300 flex items-center justify-center shrink-0');
      ed.type = 'button'; ed.innerHTML = '<i class="fas fa-pen text-xs"></i>';
      ed.onclick = () => { ov.remove(); openEditHighlightModal(hid); };
      r.append(l, ed); list.append(r);
    });
  };
  draw();
  $('mhlClose').onclick = () => ov.remove();
  $('mhlAdd').onclick = () => { ov.remove(); openEditHighlightModal(null); };
  ov.onclick = e => { if (e.target === ov) ov.remove(); };
}

function openEditHighlightModal(hid = null) {
  $('createHlModal')?.remove();
  const existing = hid ? (users[me.uid]?.highlights?.[hid] || null) : null;
  const myStories = Object.entries(stories)
    .filter(([, s]) => s.uid === me.uid)
    .sort((a, b) => (b[1].at || 0) - (a[1].at || 0));

  const picked = new Set(Array.isArray(existing?.storyIds) ? existing.storyIds.filter(sid => !!stories[sid]) : []);
  let coverSid = (existing?.coverSid && picked.has(existing.coverSid)) ? existing.coverSid : ([...picked][0] || null);

  const ov = el('div', 'fixed inset-0 bg-black/80 backdrop-blur-sm flex items-center justify-center p-0 sm:p-4');
  ov.id = 'createHlModal'; ov.style.zIndex = '112';
  const card = el('div', 'glass-card w-full max-w-lg h-[100dvh] sm:h-[88vh] sm:rounded-2xl rounded-none flex flex-col overflow-hidden shadow-2xl');
  card.innerHTML = `
    <div class="px-4 py-3.5 border-b border-white/10 flex items-center justify-between shrink-0">
      <button type="button" id="chlClose" class="text-xs font-bold text-gray-300">Hủy</button>
      <h3 class="font-extrabold text-base">${existing ? 'Chỉnh sửa tin nổi bật' : 'Tạo tin nổi bật'}</h3>
      <button type="button" id="chlSave" class="text-xs font-extrabold text-blue-400">Lưu</button>
    </div>
    <div class="p-4 space-y-3 overflow-y-auto flex-1">
      <div class="flex flex-col items-center gap-2">
        <div class="text-[11px] font-bold text-gray-400 uppercase">Ảnh bìa</div>
        <div id="chlCoverBox" class="w-24 h-36 rounded-2xl overflow-hidden bg-[#242526] border border-white/15 flex items-center justify-center text-xs text-gray-400 cursor-pointer" title="Bấm để đổi bìa sang tin tiếp theo"></div>
        <button type="button" id="chlCycleCover" class="text-[11px] text-blue-400 hover:underline font-semibold">↻ Đổi ảnh bìa từ tin đã chọn</button>
      </div>
      <div>
        <div class="text-[11px] font-bold text-gray-400 uppercase mb-1">Tiêu đề</div>
        <input id="chlTitle" type="text" maxlength="30" placeholder="Tên tin nổi bật (VD: Du lịch, Cầu lông...)" class="w-full bg-[#242526] border border-white/15 rounded-xl px-4 py-2.5 text-sm outline-none focus:border-blue-500">
      </div>
      <div id="chlCnt" class="text-xs font-bold text-gray-400">Chọn từ các tin (Story) bạn đã đăng:</div>
      <div id="chlGrid" class="grid grid-cols-3 gap-2"></div>
    </div>
    ${existing ? `<div class="p-3.5 border-t border-white/10 shrink-0"><button type="button" id="chlDelete" class="w-full py-2.5 rounded-xl bg-red-600/15 hover:bg-red-600/25 text-red-400 font-bold text-xs sm:text-sm">🗑️ Xóa tin nổi bật này</button></div>` : ''}`;
  ov.append(card); document.body.append(ov);

  if (existing?.title) $('chlTitle').value = existing.title;

  const syncCover = () => {
    const ids = [...picked];
    if (!coverSid || !picked.has(coverSid)) coverSid = ids[0] || null;
    const st = coverSid ? stories[coverSid] : null;
    const img = safeImg(st?.img || (!ids.length ? existing?.img : ''));
    const cBox = $('chlCoverBox');
    cBox.replaceChildren();
    if (img) { const im = el('img', 'w-full h-full object-cover'); im.src = img; cBox.append(im); }
    else if (st) { const d = el('div', 'w-full h-full p-2 flex items-center justify-center text-center text-[11px] font-bold text-white', st.caption || 'Tin'); d.style.background = st.bg || '#1d4ed8'; cBox.append(d); }
    else cBox.textContent = 'Chưa chọn';
  };
  const cycleCover = () => {
    const ids = [...picked];
    if (ids.length < 2) return;
    const idx = ids.indexOf(coverSid);
    coverSid = ids[(idx + 1) % ids.length];
    syncCover();
  };
  $('chlCoverBox').onclick = cycleCover;
  $('chlCycleCover').onclick = cycleCover;

  const grid = $('chlGrid');
  if (!myStories.length) {
    grid.className = 'py-8 text-center space-y-3';
    const b = el('button', 'px-4 py-2 rounded-xl bg-blue-600 text-white text-xs font-bold', '+ Tạo Story ngay');
    b.onclick = () => { ov.remove(); openStoryModal(); };
    grid.append(el('div', 'text-xs text-gray-400', 'Bạn chưa đăng Story nào để thêm vào Tin nổi bật.'), b);
  } else {
    const draw = () => {
      $('chlCnt').textContent = `Đã chọn ${picked.size} tin (từ Story đã đăng)`;
      syncCover();
      grid.replaceChildren();
      myStories.forEach(([sid, s]) => {
        const on = picked.has(sid);
        const tile = el('button', `relative aspect-[9/16] rounded-xl overflow-hidden border-2 transition ${on ? 'border-blue-500 scale-[0.97]' : 'border-white/10'}`);
        tile.type = 'button';
        const img = safeImg(s.img);
        if (img) { const i = el('img', 'w-full h-full object-cover'); i.src = img; tile.append(i); }
        else { const d = el('div', 'w-full h-full p-2 flex items-center justify-center text-center text-[11px] font-bold text-white', s.caption || 'Tin'); d.style.background = s.bg || '#1d4ed8'; tile.append(d); }
        const chk = el('span', `absolute top-1.5 right-1.5 w-6 h-6 rounded-full border-2 flex items-center justify-center text-xs font-bold ${on ? 'bg-blue-600 border-blue-600 text-white' : 'bg-black/50 border-white/70 text-transparent'}`, '✓');
        const dt = el('div', 'absolute bottom-0 inset-x-0 bg-gradient-to-t from-black/85 to-transparent p-1 text-[10px] text-white truncate', fmtTime(s.at));
        tile.append(chk, dt);
        tile.onclick = () => { if (picked.has(sid)) picked.delete(sid); else picked.add(sid); draw(); };
        grid.append(tile);
      });
    };
    draw();
  }

  $('chlClose').onclick = () => ov.remove();
  if ($('chlDelete')) $('chlDelete').onclick = async () => {
    if (await webConfirm('Bạn có chắc muốn xóa tin nổi bật này?', 'Xóa tin nổi bật', true)) {
      await root.child(`users/${me.uid}/highlights/${hid}`).remove().catch(fail);
      ov.remove(); showToast('Đã xóa tin nổi bật');
    }
  };
  $('chlSave').onclick = async () => {
    const title = $('chlTitle').value.trim();
    if (!picked.size && !existing?.img) return showToast('Hãy chọn ít nhất 1 Story đã đăng', 'amber');
    if (!title) return showToast('Hãy nhập tên cho Tin nổi bật', 'amber');
    const ids = [...picked];
    const covSt = (coverSid && stories[coverSid]) || stories[ids[0]] || {};
    const payload = {
      title,
      img: safeImg(covSt.img || existing?.img) || '',
      bg: covSt.bg || existing?.bg || '',
      coverSid: coverSid || null,
      storyIds: ids,
      at: TS
    };
    if (hid) await root.child(`users/${me.uid}/highlights/${hid}`).update(payload).catch(fail);
    else await root.child(`users/${me.uid}/highlights`).push(payload).catch(fail);
    ov.remove();
    showToast(hid ? `Đã cập nhật "${title}"` : `Đã tạo Tin nổi bật "${title}"`, 'emerald');
  };
  ov.onclick = e => { if (e.target === ov) ov.remove(); };
}
const openCreateHighlightModal = () => openEditHighlightModal(null);

/* ================== CÀI ĐẶT TRANG CÁ NHÂN (TRONG DẤU ⋯) ================== */
function openMyProfileSettingsModal(initialView = 'menu') {
  $('myPfSettingsModal')?.remove();
  const ov = el('div', 'fixed inset-0 bg-[#0F1012] sm:bg-black/80 sm:backdrop-blur-sm flex items-center justify-center p-0 sm:p-4');
  ov.id = 'myPfSettingsModal'; ov.style.zIndex = '106';
  const card = el('div', 'glass-card w-full max-w-lg h-[100dvh] sm:h-[86vh] sm:rounded-2xl rounded-none flex flex-col overflow-hidden shadow-2xl');

  const hd = el('div', 'px-4 py-3.5 border-b border-white/10 flex items-center justify-between shrink-0 bg-[#18191B]');
  const backB = el('button', 'w-9 h-9 rounded-full hover:bg-white/10 flex items-center justify-center text-sm');
  backB.type = 'button'; backB.innerHTML = '<i class="fas fa-arrow-left"></i>';
  const titleEl = el('h3', 'font-extrabold text-base sm:text-lg', 'Cài đặt trang cá nhân');
  const rightAct = el('div', 'w-9 flex justify-end');
  hd.append(backB, titleEl, rightAct);

  const body = el('div', 'p-4 space-y-3 overflow-y-auto flex-1');
  const stack = [initialView];

  const go = v => { stack.push(v); draw(); };
  backB.onclick = () => { if (stack.length > 1) { stack.pop(); draw(); } else ov.remove(); };

  const mkMenuRow = (ic, title, sub, fn) => {
    const b = el('button', 'w-full flex items-center gap-3.5 p-3 rounded-xl hover:bg-white/5 text-left transition');
    b.type = 'button';
    const icBox = el('span', 'w-10 h-10 rounded-full bg-[#242526] flex items-center justify-center text-base shrink-0 text-gray-200');
    icBox.innerHTML = `<i class="fas ${ic}"></i>`;
    const txt = el('div', 'min-w-0 flex-1');
    txt.append(el('div', 'text-sm font-bold', title));
    if (sub) txt.append(el('div', 'text-xs text-gray-400 truncate mt-0.5', sub));
    b.append(icBox, txt);
    b.onclick = fn;
    return b;
  };

  function draw() {
    const cur = stack[stack.length - 1], u = users[me.uid] || {};
    body.replaceChildren(); rightAct.replaceChildren();

    if (cur === 'menu') {
      titleEl.textContent = 'Cài đặt trang cá nhân';
      const pfUrl = u.username
        ? (location.protocol === 'file:' ? `${location.href.split('#')[0]}#/@${u.username}` : `${location.origin}/@${u.username}`)
        : (location.protocol === 'file:' ? `${location.href.split('#')[0]}#/profile/${me.uid}` : `${location.origin}/profile/${me.uid}`);
      body.append(
        mkMenuRow('fa-at', 'Chỉnh sửa tên người dùng (URL ngắn)', u.username ? `/@${u.username}` : 'Thiết lập đuôi URL riêng không trùng lặp', () => { ov.remove(); openProfileModal('username'); }),
        mkMenuRow('fa-user-plus', 'Người theo dõi và nội dung công khai', 'Quyền riêng tư bài viết, lọc bình luận phù hợp nhất', () => go('follow')),
        mkMenuRow('fa-shield-alt', 'Trạng thái trang cá nhân', 'Kiểm tra tình trạng tài khoản & đóng góp ý kiến', () => go('status')),
        mkMenuRow('fa-archive', 'Kho lưu trữ', 'Kho lưu trữ bài viết, kho lưu trữ tin & thùng rác', () => go('archive')),
        mkMenuRow('fa-eye', 'Chế độ xem', 'Xem trang cá nhân ở chế độ Công khai', () => { ov.remove(); _viewAsPublic = true; renderProfilePage(); }),
        mkMenuRow('fa-user-lock', 'Khóa bảo vệ trang cá nhân', u.profileLocked ? 'Đang bật · Chỉ bạn bè xem được ảnh và bài viết' : 'Đang tắt · Giữ trang cá nhân riêng tư chỉ trong 1 bước', () => go('lock')),
        mkMenuRow('fa-list-ul', 'Nhật ký hoạt động', 'Quản lý bài viết, bình luận, lượt thích & lịch sử tìm kiếm', () => go('activity')),
        mkMenuRow('fa-tags', 'Trang cá nhân và gắn thẻ', 'Ai có thể đăng lên tường, chia sẻ bài viết lên tin', () => go('tagging')),
        mkMenuRow('fa-user-cog', 'Chỉnh sửa trang cá nhân', 'Ảnh đại diện, ảnh bìa, tiểu sử, chi tiết', () => { ov.remove(); openProfileModal('main'); }),
        mkMenuRow('fa-lock', 'Trung tâm quyền riêng tư', 'Danh sách chặn, đối tượng bài viết, bảo mật', () => { ov.remove(); openSettingsPage('privacy'); }),
        mkMenuRow('fa-search', 'Tìm kiếm trên trang cá nhân', 'Tìm bài viết của bạn theo từ khóa', async () => {
          ov.remove();
          const kw = await webPrompt('Tìm bài viết trên trang cá nhân của bạn:', 'Nhập từ khóa...');
          if (kw != null) { profileSearchTerm = kw.toLowerCase(); renderProfilePage(); }
        }),
        mkMenuRow('fa-share', 'Chia sẻ trang cá nhân', 'Gửi liên kết trang cá nhân của bạn', () => {
          if (navigator.share) navigator.share({ title: u.name || 'S-Chat', url: pfUrl }).catch(() => {});
          else { navigator.clipboard?.writeText(pfUrl); showToast('Đã sao chép liên kết trang cá nhân', 'emerald'); }
        }),
        mkMenuRow('fa-link', 'Sao chép liên kết trang cá nhân', pfUrl, () => { navigator.clipboard?.writeText(pfUrl); showToast('Đã sao chép liên kết trang cá nhân', 'emerald'); })
      );
    } else if (cur === 'follow') {
      titleEl.textContent = 'Cài đặt theo dõi & bình luận';
      const defP = localStorage.getItem('defaultPostPrivacy') || 'public';
      const isTopSort = (window._cmtSort || 'top') === 'top';
      body.append(el('div', 'font-bold text-sm', 'Đối tượng bài viết mặc định'));
      [['public', '🌐 Công khai'], ['friends', '👥 Bạn bè'], ['onlyme', '🔒 Chỉ mình tôi']].forEach(([v, lb]) => {
        const r = el('label', 'acc-rad-row bg-[#242526] rounded-xl px-3.5 py-3 text-sm');
        r.innerHTML = `<span>${lb}</span><input type="radio" name="pfDefP" ${defP === v ? 'checked' : ''}>`;
        r.querySelector('input').onchange = () => {
          localStorage.setItem('defaultPostPrivacy', v);
          if ($('postPrivacySelect')) { $('postPrivacySelect').value = v; $('postPrivacySelect')._syncUI?.(); }
          showToast('Đã lưu đối tượng mặc định', 'emerald');
        };
        body.append(r);
      });
      const tg = el('label', 'u433-row w-full justify-between p-3.5 rounded-xl bg-[#242526] border border-white/10 text-sm mt-2');
      tg.innerHTML = `<div><div class="font-bold">Hiển thị bình luận phù hợp nhất trước tiên</div><div class="text-xs text-gray-400">Ưu tiên bình luận có nhiều lượt thích lên đầu</div></div><input type="checkbox" ${isTopSort ? 'checked' : ''} class="u433-in"><span class="u433-sw"></span>`;
      tg.querySelector('input').onchange = e => { window._cmtSort = e.target.checked ? 'top' : 'newest'; showToast(e.target.checked ? 'Đã bật sắp xếp bình luận phù hợp nhất' : 'Đã chuyển sang mới nhất'); };
      body.append(tg);
    } else if (cur === 'status') {
      titleEl.textContent = 'Trạng thái trang cá nhân';
      const top = el('div', 'text-center space-y-2 py-3');
      const avWrap = el('div', 'relative inline-flex');
      avWrap.append(makeAvatar(me.uid, 'w-20 h-20 text-2xl', false), el('span', 'absolute -bottom-1 -right-1 w-7 h-7 rounded-full bg-emerald-500 text-white flex items-center justify-center border-2 border-[#18191B] text-xs', '✓'));
      top.append(avWrap, el('div', 'font-extrabold text-xl', u.name || 'Người dùng'), el('div', 'text-xs text-emerald-400 font-bold', '✓ Trang cá nhân của bạn không có vi phạm nào'));
      const fbBox = el('div', 'p-4 rounded-2xl bg-[#242526] border border-white/10 space-y-2.5');
      fbBox.innerHTML = `<div class="font-bold text-sm">Hãy cho chúng tôi biết ý kiến của bạn</div><div class="text-xs text-gray-400">Gửi báo cáo sự cố hoặc góp ý cải thiện S-Chat Social trực tiếp tới quản trị viên.</div>`;
      const fbBtn = el('button', 'w-full py-2.5 rounded-xl bg-white/10 hover:bg-white/15 font-bold text-xs sm:text-sm', 'Đóng góp ý kiến');
      fbBtn.onclick = () => { ov.remove(); if (typeof openReportModal === 'function') openReportModal(); };
      fbBox.append(fbBtn);
      body.append(top, fbBox);
    } else if (cur === 'lock') {
      titleEl.textContent = 'Khóa bảo vệ trang cá nhân';
      const locked = !!u.profileLocked;
      const box = el('div', 'space-y-4 py-2');
      const top = el('div', 'text-center space-y-2');
      top.innerHTML = `<div class="w-16 h-16 mx-auto rounded-full ${locked ? 'bg-emerald-500/20 text-emerald-400' : 'bg-blue-600/20 text-blue-400'} flex items-center justify-center text-2xl"><i class="fas ${locked ? 'fa-lock' : 'fa-user-shield'}"></i></div><h4 class="font-extrabold text-lg">${locked ? 'Trang cá nhân đang được khóa bảo vệ' : 'Khóa bảo vệ trang cá nhân'}</h4><p class="text-xs text-gray-400">Giữ cho ảnh và bài viết riêng tư hơn chỉ trong một bước.</p>`;
      const rules = el('div', 'space-y-3 text-xs sm:text-sm text-gray-300 bg-[#242526] p-4 rounded-2xl border border-white/10');
      rules.innerHTML = `
        <div class="flex gap-3"><i class="fas fa-user-friends text-blue-400 mt-0.5 w-5 text-center"></i><span>Chỉ bạn bè mới nhìn thấy các ảnh, bài viết trước đây và sau này trên trang cá nhân của bạn.</span></div>
        <div class="flex gap-3"><i class="fas fa-image text-blue-400 mt-0.5 w-5 text-center"></i><span>Ảnh đại diện và ảnh bìa kích thước đầy đủ sẽ được bảo vệ với người lạ.</span></div>
        <div class="flex gap-3"><i class="fas fa-globe text-blue-400 mt-0.5 w-5 text-center"></i><span>Người khác vẫn có thể tìm thấy tên bạn và gửi lời mời kết bạn.</span></div>`;
      const btn = el('button', `w-full py-3 rounded-xl font-bold text-sm text-white ${locked ? 'bg-red-600 hover:bg-red-500' : 'bg-[#1877f2] hover:bg-[#166fe5]'}`, locked ? 'Mở khóa trang cá nhân' : 'Khóa bảo vệ trang cá nhân');
      btn.onclick = async () => {
        const nextLocked = !locked;
        await root.child(`users/${me.uid}/profileLocked`).set(nextLocked ? true : null).catch(fail);
        draw();
        const sh = el('div', 'fixed inset-0 z-[130] bg-black/75 backdrop-blur-sm flex items-end sm:items-center justify-center p-0 sm:p-4');
        const c = el('div', 'glass-card w-full max-w-md rounded-b-none sm:rounded-2xl p-5 pb-6 text-center space-y-3 shadow-2xl');
        c.innerHTML = `<div class="w-10 h-1 rounded-full bg-white/25 mx-auto"></div><div class="w-14 h-14 mx-auto rounded-full bg-blue-600 text-white flex items-center justify-center text-2xl shadow-lg"><i class="fas fa-user-shield"></i></div><h3 class="font-extrabold text-lg">${nextLocked ? 'Bạn đã khóa bảo vệ trang cá nhân' : 'Bạn đã mở khóa trang cá nhân'}</h3><p class="text-xs sm:text-sm text-gray-300">${nextLocked ? 'Chỉ bạn bè mới xem được ảnh, bài viết và tin trên trang cá nhân của bạn.' : 'Sẽ có thêm nhiều người có thể xem ảnh, bài viết và tin trên trang cá nhân của bạn.'}</p><button type="button" id="lkPopOk" class="w-full py-2.5 rounded-xl bg-[#1877f2] text-white font-bold text-sm">OK</button>`;
        sh.append(c); document.body.append(sh);
        $('lkPopOk').onclick = () => sh.remove();
        sh.onclick = e => { if (e.target === sh) sh.remove(); };
      };
      box.append(top, rules, btn); body.append(box);
    } else if (cur === 'tagging') {
      titleEl.textContent = 'Trang cá nhân và gắn thẻ';
      const wPriv = u.wallPrivacy || 'public', allowStShare = u.allowStoryShare !== false, revTag = !!u.reviewTags;
      body.append(el('div', 'font-extrabold text-sm', 'Xem và chia sẻ'), el('div', 'text-xs text-gray-400', 'Ai có thể đăng lên trang cá nhân của bạn?'));
      [['public', '🌐 Mọi người'], ['friends', '👥 Bạn bè'], ['onlyme', '🔒 Chỉ mình tôi']].forEach(([v, lb]) => {
        const r = el('label', 'acc-rad-row bg-[#242526] rounded-xl px-3.5 py-2.5 text-sm');
        r.innerHTML = `<span>${lb}</span><input type="radio" name="wallPrv" ${wPriv === v ? 'checked' : ''}>`;
        r.querySelector('input').onchange = () => { root.child(`users/${me.uid}/wallPrivacy`).set(v); showToast('Đã lưu cài đặt trang cá nhân', 'emerald'); };
        body.append(r);
      });
      const t1 = el('label', 'u433-row w-full justify-between p-3.5 rounded-xl bg-[#242526] text-xs sm:text-sm');
      t1.innerHTML = `<div><div class="font-bold">Cho phép người khác chia sẻ bài viết lên tin của họ?</div><div class="text-[11px] text-gray-400">Khi bạn tạo bài viết công khai, mọi người có thể chia sẻ lên Story 24h</div></div><input type="checkbox" ${allowStShare ? 'checked' : ''} class="u433-in"><span class="u433-sw"></span>`;
      t1.querySelector('input').onchange = e => root.child(`users/${me.uid}/allowStoryShare`).set(e.target.checked);
      const t2 = el('label', 'u433-row w-full justify-between p-3.5 rounded-xl bg-[#242526] text-xs sm:text-sm');
      t2.innerHTML = `<div><div class="font-bold">Xem lại thẻ mọi người thêm vào bài viết của bạn?</div><div class="text-[11px] text-gray-400">Kiểm soát trước khi thẻ xuất hiện công khai</div></div><input type="checkbox" ${revTag ? 'checked' : ''} class="u433-in"><span class="u433-sw"></span>`;
      t2.querySelector('input').onchange = e => root.child(`users/${me.uid}/reviewTags`).set(e.target.checked || null);
      body.append(el('div', 'font-extrabold text-sm pt-2', 'Gắn thẻ & Xem lại'), t1, t2);
    } else if (cur === 'archive' || cur === 'trash') {
      const isTrash = cur === 'trash';
      titleEl.textContent = isTrash ? 'Thùng rác' : 'Kho lưu trữ';
      const topChips = el('div', 'flex gap-2 pb-1');
      const bSt = el('button', 'px-3.5 py-2 rounded-full bg-[#242526] hover:bg-white/10 text-xs font-bold flex items-center gap-1.5', '🕒 Kho lưu trữ tin');
      bSt.onclick = () => { ov.remove(); openStoryArchiveModal(); };
      const bSw = el('button', 'px-3.5 py-2 rounded-full bg-[#242526] hover:bg-white/10 text-xs font-bold flex items-center gap-1.5', isTrash ? '📦 Kho lưu trữ bài viết' : '🗑️ Thùng rác');
      bSw.onclick = () => go(isTrash ? 'archive' : 'trash');
      topChips.append(bSt, bSw); body.append(topChips);

      const list = Object.entries(posts).reverse().filter(([, p]) => p.uid === me.uid && (isTrash ? p.trashed : p.archived));
      if (!list.length) body.append(el('div', 'text-xs text-gray-400 text-center py-12', isTrash ? 'Không có mục nào trong thùng rác.' : 'Chưa có bài viết nào được lưu trữ.'));
      list.forEach(([pid, p]) => {
        const r = el('div', 'p-3 rounded-2xl bg-[#242526] border border-white/10 space-y-2');
        r.append(el('div', 'text-xs text-gray-400', fmtTime(p.trashedAt || p.at)), el('div', 'text-sm font-medium line-clamp-3', p.text || (getPostImages(p).length ? '[Bài viết có ảnh]' : 'Bài viết')));
        const acts = el('div', 'flex gap-2 pt-1 text-xs font-bold');
        const resB = el('button', 'flex-1 py-2 rounded-xl bg-blue-600/20 text-blue-400 hover:bg-blue-600/30', '↩ Khôi phục lên trang');
        resB.onclick = async () => { await root.child(`posts/${pid}`).update({ archived: null, trashed: null, trashedAt: null }); showToast('Đã khôi phục bài viết', 'emerald'); draw(); };
        const delB = el('button', 'flex-1 py-2 rounded-xl bg-red-600/20 text-red-400 hover:bg-red-600/30', '🗑️ Xóa vĩnh viễn');
        delB.onclick = async () => { if (await webConfirm('Xóa vĩnh viễn bài viết này?', 'Xóa', true)) { await root.child(`posts/${pid}`).remove(); showToast('Đã xóa vĩnh viễn'); draw(); } };
        acts.append(resB, delB); r.append(acts); body.append(r);
      });
    } else if (cur === 'activity') {
      titleEl.textContent = 'Nhật ký hoạt động';
      const intro = el('div', 'p-3.5 rounded-2xl bg-[#242526] border border-white/10 text-xs text-gray-300 space-y-2');
      intro.innerHTML = `<div class="font-extrabold text-sm text-gray-100">Quản lý hoạt động của bạn</div><div>Xem lại bài viết, bình luận, lượt thích và lịch sử tìm kiếm trên S-Chat Social.</div>`;
      const quick = el('div', 'flex gap-2');
      const qb1 = el('button', 'px-3.5 py-2 rounded-full bg-[#242526] hover:bg-white/10 text-xs font-bold', '📦 Kho lưu trữ'); qb1.onclick = () => go('archive');
      const qb2 = el('button', 'px-3.5 py-2 rounded-full bg-[#242526] hover:bg-white/10 text-xs font-bold', '🗑️ Thùng rác'); qb2.onclick = () => go('trash');
      quick.append(qb1, qb2);

      let actTab = 'posts';
      const tabs = el('div', 'flex gap-1.5 overflow-x-auto no-scrollbar text-xs font-bold py-1');
      const listBox = el('div', 'space-y-2');
      const drawAct = () => {
        tabs.replaceChildren();
        [['posts', 'Bài viết'], ['cmts', 'Bình luận của bạn'], ['likes', 'Lượt thích & cảm xúc'], ['search', 'Lịch sử tìm kiếm']].forEach(([k, lb]) => {
          const b = el('button', `px-3.5 py-1.5 rounded-full shrink-0 ${actTab === k ? 'bg-blue-600 text-white' : 'bg-[#242526] text-gray-300'}`, lb);
          b.onclick = () => { actTab = k; drawAct(); };
          tabs.append(b);
        });
        listBox.replaceChildren();
        if (actTab === 'posts') {
          const mine = Object.entries(posts).reverse().filter(([, p]) => p.uid === me.uid && !p.trashed && !p.archived);
          if (!mine.length) return listBox.append(el('div', 'text-xs text-gray-400 text-center py-6', 'Chưa có bài viết nào.'));
          mine.forEach(([pid, p]) => {
            const r = el('div', 'p-3 rounded-xl bg-[#242526] flex items-center justify-between gap-2 text-xs');
            const l = el('div', 'min-w-0 flex-1 cursor-pointer'); l.onclick = () => { ov.remove(); openSinglePost(pid, me.uid); };
            l.append(el('div', 'font-bold truncate', p.text || '[Bài viết có ảnh]'), el('div', 'text-[11px] text-gray-400', fmtTime(p.at)));
            const archB = el('button', 'px-2.5 py-1 rounded-lg bg-white/10 hover:bg-blue-600 shrink-0', 'Lưu trữ');
            archB.onclick = async () => { await root.child(`posts/${pid}/archived`).set(true); showToast('Đã lưu trữ'); drawAct(); };
            const trB = el('button', 'px-2.5 py-1 rounded-lg bg-red-500/20 text-red-400 shrink-0', 'Xóa');
            trB.onclick = async () => {
              if (!(await webConfirm('Xóa vĩnh viễn bài viết này cùng toàn bộ ảnh/video khỏi Firebase?', 'Xóa vĩnh viễn', true))) return;
              await root.child(`posts/${pid}`).remove().catch(fail);
              if (typeof scheduleOfflineSnapshot === 'function') scheduleOfflineSnapshot();
              showToast('Đã xóa vĩnh viễn bài viết'); drawAct();
            };
            r.append(l, archB, trB); listBox.append(r);
          });
        } else if (actTab === 'cmts') {
          const myCmts = [];
          Object.entries(posts).forEach(([pid, p]) => {
            Object.entries(p.comments || {}).forEach(([cid, c]) => { if (c.uid === me.uid) myCmts.push({ pid, cid, c, author: users[p.uid]?.name || 'Người dùng' }); });
          });
          myCmts.sort((a, b) => (b.c.at || 0) - (a.c.at || 0));
          if (!myCmts.length) return listBox.append(el('div', 'text-xs text-gray-400 text-center py-6', 'Bạn chưa bình luận bài viết nào.'));
          myCmts.forEach(it => {
            const r = el('button', 'w-full p-3 rounded-xl bg-[#242526] hover:bg-white/10 text-left text-xs space-y-0.5');
            r.innerHTML = `<div class="font-bold">Bạn đã bình luận bài viết của ${it.author}</div><div class="text-gray-300 truncate">"${it.c.text || '[Ảnh]'}"</div><div class="text-[11px] text-gray-400">${fmtTime(it.c.at)}</div>`;
            r.onclick = () => { ov.remove(); openSinglePost(it.pid, me.uid); };
            listBox.append(r);
          });
        } else if (actTab === 'likes') {
          const myLikes = [];
          Object.entries(posts).forEach(([pid, p]) => {
            if (p.likes && p.likes[me.uid]) myLikes.push({ pid, p, em: p.likes[me.uid] === true ? '👍' : p.likes[me.uid] });
          });
          if (!myLikes.length) return listBox.append(el('div', 'text-xs text-gray-400 text-center py-6', 'Bạn chưa thả cảm xúc bài viết nào.'));
          myLikes.forEach(({ pid, p, em }) => {
            const r = el('button', 'w-full p-3 rounded-xl bg-[#242526] hover:bg-white/10 text-left text-xs space-y-0.5');
            r.innerHTML = `<div class="font-bold">${em} Bạn đã bày tỏ cảm xúc với bài viết của ${users[p.uid]?.name || 'Người dùng'}</div><div class="text-gray-400 truncate">${p.text || '[Bài viết có ảnh]'}</div>`;
            r.onclick = () => { ov.remove(); openSinglePost(pid, p.uid); };
            listBox.append(r);
          });
        } else {
          if (!recentSearches.length) return listBox.append(el('div', 'text-xs text-gray-400 text-center py-6', 'Lịch sử tìm kiếm trống.'));
          const clr = el('button', 'text-xs font-bold text-red-400 hover:underline pb-1', 'Xóa toàn bộ lịch sử tìm kiếm');
          clr.onclick = () => { recentSearches = []; savePref('recentSearches', []); drawAct(); };
          listBox.append(clr);
          recentSearches.forEach(kw => {
            const r = el('div', 'p-2.5 rounded-xl bg-[#242526] flex items-center justify-between text-xs');
            r.append(el('span', '', `🔍 Bạn đã tìm kiếm "${kw}"`), (() => {
              const x = el('button', 'text-gray-400 hover:text-white px-2', '✕');
              x.onclick = () => { recentSearches = recentSearches.filter(k => k !== kw); savePref('recentSearches', recentSearches); drawAct(); };
              return x;
            })());
            listBox.append(r);
          });
        }
      };
      drawAct();
      body.append(intro, quick, tabs, listBox);
    }
  }
  draw();
  card.append(hd, body);
  ov.append(card);
  ov.onclick = e => { if (e.target === ov) ov.remove(); };
  document.body.append(ov);
}