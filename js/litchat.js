/* ================== LITCHAT MODULE (LITMATCH ROOM + 2M/7M MATCH + WATCH + GAMES + ANON FEED) ================== */
const LC_CATS = ['Tất cả', 'Đang theo dõi', 'Hot', 'Mới', 'Nói Chuyện', 'Giải Trí', 'Kết Bạn', 'Âm Nhạc', 'Trò Chơi', 'Chia Sẻ', 'Cảm Xúc', 'Địa phương'];
const LC_REGIONS = ['Tất cả', 'Miền Bắc', 'Miền Trung', 'Miền Nam'];
const LC_STATUSES = [
  ['🤭', 'Muốn chat'],
  ['🎮', 'Tìm chơi game cùng'],
  ['💘', 'Tìm mối quan hệ'],
  ['🫂', 'Ghét ở một mình'],
  ['😆', 'Vui vẻ!!'],
  ['🌧️', 'Mệt mỏi'],
  ['😐', 'Buồn chán'],
  ['📅', 'Bận rộn'],
  ['🤔', 'Suy nghĩ vu vơ...'],
  ['😡', 'Tức giận']
];
const LC_AVATARS = [
  ['🦊', 'linear-gradient(135deg,#f97316,#ef4444)'],
  ['🐱', 'linear-gradient(135deg,#ec4899,#8b5cf6)'],
  ['🐼', 'linear-gradient(135deg,#334155,#0f172a)'],
  ['🦄', 'linear-gradient(135deg,#a855f7,#ec4899)'],
  ['🐸', 'linear-gradient(135deg,#22c55e,#0d9488)'],
  ['🦁', 'linear-gradient(135deg,#f59e0b,#d97706)'],
  ['🐰', 'linear-gradient(135deg,#fb7185,#f472b6)'],
  ['🐙', 'linear-gradient(135deg,#6366f1,#3b82f6)'],
  ['🦋', 'linear-gradient(135deg,#06b6d4,#3b82f6)'],
  ['👾', 'linear-gradient(135deg,#7c3aed,#2563eb)'],
  ['🤖', 'linear-gradient(135deg,#0ea5e9,#14b8a6)'],
  ['🌸', 'linear-gradient(135deg,#f43f5e,#fb923c)']
];
const LC_ROOM_BGS = [
  { id: 'default', name: 'Mặc định tím', css: 'radial-gradient(circle at 50% 0%,rgba(124,58,237,.36),#110d1c 65%)' },
  { id: 'cosmos', name: 'Vũ trụ sao', css: 'radial-gradient(circle at 20% 20%,rgba(56,189,248,.22),transparent 45%),radial-gradient(circle at 80% 30%,rgba(168,85,247,.25),transparent 45%),#0b0d17' },
  { id: 'stage', name: 'Sân khấu nhạc', css: 'radial-gradient(circle at 50% 10%,rgba(236,72,153,.35),rgba(76,29,149,.55) 45%,#0f0a1a 85%)' },
  { id: 'sunset', name: 'Hoàng hôn chill', css: 'linear-gradient(180deg,#4c1d95 0%,#831843 52%,#18181b 100%)' },
  { id: 'ocean', name: 'Đêm đại dương', css: 'linear-gradient(180deg,#0c4a6e 0%,#0f172a 65%,#090d16 100%)' }
];
const LC_TRUTHS = [
  'Điều điên rồ nhất bạn từng làm lúc nửa đêm là gì?',
  'Lần gần nhất bạn khóc là vì chuyện gì?',
  'Bạn có đang thầm thích ai không? Mô tả chữ cái đầu tên người đó!',
  'Nếu có 1 điều ước ngay bây giờ, bạn ước gì?',
  'Thói quen kỳ lạ nhất của bạn khi ở một mình là gì?'
];
const LC_DARES = [
  'Gửi ngay 1 câu hát bất kỳ lên mic hoặc vào khung chat!',
  'Đổi trạng thái 24h thành "Muốn chat" trong 5 phút!',
  'Khen người ngồi ghế đầu tiên trong phòng một câu thật lòng!',
  'Kể nhanh 1 câu chuyện cười trong 15 giây!'
];

let lcProfiles = {}, lcRooms = {}, lcPosts = {};
let lcNotifRead = JSON.parse(localStorage.getItem('lcNotifRead') || '{}');
let lcTab = 'rooms', lcCat = 'Tất cả', lcActiveRoomId = null, lcMinRoomId = null, lcActiveMatchId = null;
let lcFilterGender = localStorage.getItem('lcFilterGender') || 'Cả hai';
let lcFilterRegion = localStorage.getItem('lcFilterRegion') || 'Tất cả';
let lcMatchTimer = 0, lcRoomSpeakerMute = false, lcMatchSpeakerMute = false;
let lcVoicePeers = {}, lcLocalVoiceStream = null, lcVoiceSignalsUnsub = null;
let lcInitialized = false, _lcBootCleaned = false, _lcNotifInit = false;
const _lcPreJoinMsgIds = {}, _lcWelcomedRoom = {}, _lcSeenNotifs = new Set();

function getLcNotifItems() {
  if (!me) return [];
  const list = [], myLow = '@' + getLcProfile(me.uid).anonAlias.toLowerCase();
  Object.entries(lcPosts).forEach(([pid, p]) => {
    if (!p) return;
    const cmts = p.comments || {};
    if (p.uid === me.uid) {
      Object.entries(p.likes || {}).forEach(([uid, v]) => {
        if (uid === me.uid) return;
        const em = v === true ? '👍' : v;
        list.push({ id: `lcp_${pid}_${uid}_${em}`, pid, fromUid: uid, emoji: em, text: `đã thả cảm xúc ${em} vào bài viết ẩn danh của bạn.`, at: p.at || 0 });
      });
    }
    Object.entries(cmts).forEach(([cid, c]) => {
      if (!c) return;
      if (c.uid === me.uid) {
        Object.entries(c.likes || {}).forEach(([uid, v]) => {
          if (uid === me.uid) return;
          const em = v === true ? '👍' : v;
          list.push({ id: `lccl_${pid}_${cid}_${uid}_${em}`, pid, fromUid: uid, emoji: em, text: `đã thả cảm xúc ${em} vào bình luận ẩn danh của bạn.`, at: c.at || p.at || 0 });
        });
        return;
      }
      const isReplyToMe = !!(c.parentId && cmts[c.parentId]?.uid === me.uid);
      const isTagMe = (c.text || '').toLowerCase().includes(myLow);
      if (isReplyToMe) {
        list.push({ id: `lcr_${pid}_${cid}`, pid, fromUid: c.uid, emoji: '↩️', text: c.text ? `đã trả lời bình luận ẩn danh của bạn: "${c.text.slice(0, 50)}"` : 'đã trả lời bình luận của bạn.', at: c.at || 0 });
      } else if (isTagMe) {
        list.push({ id: `lct_${pid}_${cid}`, pid, fromUid: c.uid, emoji: '🏷️', text: `đã nhắc đến bạn trong một bình luận ẩn danh: "${(c.text || '').slice(0, 50)}"`, at: c.at || 0 });
      } else if (p.uid === me.uid) {
        list.push({ id: `lcc_${pid}_${cid}`, pid, fromUid: c.uid, emoji: '💬', text: c.text ? `đã bình luận ẩn danh: "${c.text.slice(0, 50)}"` : 'đã bình luận bằng ảnh.', at: c.at || 0 });
      }
    });
  });
  return list.sort((a, b) => (b.at || 0) - (a.at || 0)).slice(0, 35);
}

function checkLcPostNotifs() {
  const items = getLcNotifItems();
  if (!_lcNotifInit) {
    items.forEach(n => _lcSeenNotifs.add(n.id));
    _lcNotifInit = true;
    return;
  }
  items.forEach(n => {
    if (_lcSeenNotifs.has(n.id)) return;
    _lcSeenNotifs.add(n.id);
    if (!lcNotifRead[n.id]) {
      showToast(`${n.emoji || '🔔'} ${getLcProfile(n.fromUid).anonAlias} ${n.text}`, 'violet');
      if (typeof playRingtoneId === 'function') playRingtoneId('default');
    }
  });
}

function pushLcNotif() {}
let _lcYtPlayer = null, _lcYtRid = null, _lcYtVid = null, _lcYtSyncApplying = false, _lcYtLastSyncTs = 0, _lcYtWatchTimer = 0, _lcYtLastAdminTime = 0;

function syncLcMobileViewport() {
  const wrap = $('litChatLayout');
  if (!wrap || viewMode !== 'litchat' || innerWidth >= 768) return;
  if (!lcActiveRoomId && !lcActiveMatchId) return;
  const vv = window.visualViewport;
  if (vv) {
    wrap.style.setProperty('top', vv.offsetTop + 'px', 'important');
    wrap.style.setProperty('height', vv.height + 'px', 'important');
  }
}
if (window.visualViewport) {
  window.visualViewport.addEventListener('resize', syncLcMobileViewport);
  window.visualViewport.addEventListener('scroll', syncLcMobileViewport);
}

function destroyLcYtPlayer() {
  clearInterval(_lcYtWatchTimer); _lcYtWatchTimer = 0;
  if (_lcYtPlayer) { try { _lcYtPlayer.destroy(); } catch (_) {} _lcYtPlayer = null; }
  _lcYtRid = null; _lcYtVid = null; _lcYtLastSyncTs = 0;
}

const lcEsc = s => String(s || '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

function isLcRoomOnline(r) {
  if (!r || !r.members) return false;
  if (r.members[r.hostUid]) return true;
  return Object.keys(r.deputies || {}).some(du => !!r.members[du]);
}

function ensureLcStyles() {
  if ($('lcExtraStyles')) return;
  const st = el('style'); st.id = 'lcExtraStyles';
  st.textContent = `
    .lc-stage-dots{background-image:radial-gradient(rgba(255,255,255,.075) 1px,transparent 1px);background-size:18px 18px}
    .lc-flag-admin{display:inline-flex;align-items:center;gap:3px;padding:1px 6px;border-radius:999px;background:rgba(168,85,247,.22);color:#d8b4fe;border:1px solid rgba(168,85,247,.45);font-size:10px;font-weight:800;line-height:1.3;flex:none}
    .lc-flag-deputy{display:inline-flex;align-items:center;gap:3px;padding:1px 6px;border-radius:999px;background:rgba(34,197,94,.2);color:#86efac;border:1px solid rgba(34,197,94,.45);font-size:10px;font-weight:800;line-height:1.3;flex:none}
    .lc-chat-scroll::-webkit-scrollbar{width:5px}
    .lc-chat-scroll::-webkit-scrollbar-thumb{background:rgba(255,255,255,.18);border-radius:999px}
    .lc-eq{display:flex;align-items:flex-end;justify-content:center;gap:2.5px;height:14px}
    .lc-eq i{width:3px;border-radius:999px;background:#fbbf24;animation:lcEq .85s ease-in-out infinite}
    .lc-eq i:nth-child(2){animation-delay:.2s;height:12px}
    .lc-eq i:nth-child(3){animation-delay:.4s;height:8px}
    @keyframes lcEq{0%,100%{height:5px}50%{height:14px}}
  `;
  document.head.append(st);
}

function cleanupStaleLcPresence() {
  if (!me || lcActiveRoomId || lcMinRoomId) return;
  Object.entries(lcRooms).forEach(([rid, r]) => {
    if (!r) return;
    if (r.members?.[me.uid]) root.child(`litchat/rooms/${rid}/members/${me.uid}`).remove().catch(() => {});
    if (r.seats) {
      Object.entries(r.seats).forEach(([idx, s]) => {
        if (s && s.uid === me.uid) root.child(`litchat/rooms/${rid}/seats/${idx}`).remove().catch(() => {});
      });
    }
  });
}

function initLitChatListeners() {
  if (lcInitialized || !me) return;
  lcInitialized = true;
  ensureLcStyles();
  root.child('litchat/profiles').on('value', s => {
    lcProfiles = s.val() || {};
    if (viewMode === 'litchat') renderLitChatPage();
    if (lcMinRoomId) renderLcFloatingBubble();
  });
  root.child('litchat/rooms').on('value', s => {
    lcRooms = s.val() || {};
    if (!_lcBootCleaned) {
      _lcBootCleaned = true;
      cleanupStaleLcPresence();
    }
    const liveRid = lcActiveRoomId || lcMinRoomId;
    if (liveRid) syncLcRoomAudioMesh(liveRid);
    if (lcMinRoomId) renderLcFloatingBubble();
    if (typeof refreshSharedLcRoomCards === 'function') refreshSharedLcRoomCards();
    if (viewMode === 'litchat') renderLitChatPage();
  });
  root.child('litchat/posts').limitToLast(50).on('value', s => {
    lcPosts = s.val() || {};
    checkLcPostNotifs();
    if (viewMode === 'litchat' && !lcActiveRoomId && !lcActiveMatchId) renderLitChatPage();
  });
  const _lcSeenMatchInv = new Set();
  root.child('litchat/matchInvites/' + me.uid).on('value', s => {
    const val = s.val() || {};
    Object.entries(val).forEach(([mid, inv]) => {
      if (!inv || !inv.fromUid || isBlocked(inv.fromUid)) {
        root.child(`litchat/matchInvites/${me.uid}/${mid}`).remove().catch(() => {});
        return;
      }
      if (!inv.at || Date.now() - inv.at > 120000 || lcActiveMatchId === mid) {
        if (Date.now() - (inv.at || 0) > 120000 || lcActiveMatchId === mid) {
          root.child(`litchat/matchInvites/${me.uid}/${mid}`).remove().catch(() => {});
        }
        return;
      }
      if (_lcSeenMatchInv.has(mid)) return;
      _lcSeenMatchInv.add(mid);
      openLcReceiveMatchInviteModal(mid, inv);
    });
    const activeModal = $('lcMatchInvModal');
    if (activeModal && activeModal.dataset.mid && !val[activeModal.dataset.mid]) {
      activeModal.remove();
    }
  });
  const quickExit = () => {
    const rid = lcActiveRoomId || lcMinRoomId;
    if (!me || !rid) return;
    const r = lcRooms[rid];
    root.child(`litchat/rooms/${rid}/members/${me.uid}`).remove().catch(() => {});
    if (r?.seats) {
      Object.entries(r.seats).forEach(([idx, s]) => {
        if (s && s.uid === me.uid) root.child(`litchat/rooms/${rid}/seats/${idx}`).remove().catch(() => {});
      });
    }
  };
  window.addEventListener('beforeunload', quickExit);
  document.addEventListener('visibilitychange', () => {
    const rid = lcActiveRoomId || lcMinRoomId;
    if (!document.hidden && rid) {
      document.querySelectorAll('#lcAudioPool audio').forEach(a => { a.play().catch(() => {}); });
      syncLcRoomAudioMesh(rid);
    }
  });
}

const LC_ANON_NAMES = ['Cáo nhỏ', 'Mèo con', 'Gấu trúc', 'Kỳ lân', 'Ếch xanh', 'Sư tử', 'Thỏ bông', 'Bạch tuộc', 'Bướm xanh', 'Người bí ẩn', 'Robot nhỏ', 'Hoa anh đào'];
function getLcAnonSeed(uid) {
  let h = 0;
  for (let i = 0; i < (uid || '').length; i++) h = (h * 31 + uid.charCodeAt(i)) >>> 0;
  const idx = h % LC_AVATARS.length;
  return {
    av: LC_AVATARS[idx],
    alias: LC_ANON_NAMES[idx] || 'Người bí ẩn'
  };
}

function getLcProfile(uid) {
  const p = lcProfiles[uid] || {}, u = users[uid] || {}, seed = getLcAnonSeed(uid);
  return {
    alias: p.alias || u.name || 'Người dùng',
    anonAlias: p.alias || seed.alias,
    emoji: p.emoji || '',
    bg: p.bg || '',
    gender: p.gender || u.gender || '',
    region: p.region || u.hometown || u.address || '',
    statusEmoji: p.statusEmoji || '',
    statusText: p.statusText || '',
    statusAt: p.statusAt || 0,
    voiceCard: p.voiceCard || '',
    followingRooms: p.followingRooms || {}
  };
}

function getLcRole(r, uid) {
  if (!r || !uid) return 'member';
  if (uid === r.hostUid) return 'admin';
  if (r.deputies?.[uid]) return 'deputy';
  return 'member';
}

function makeLcRoleBadge(role, compact = false) {
  if (role === 'admin') {
    const sp = el('span', 'lc-flag-admin');
    sp.innerHTML = `<i class="fas fa-flag"></i>${compact ? '' : '<span>Admin</span>'}`;
    return sp;
  }
  if (role === 'deputy') {
    const sp = el('span', 'lc-flag-deputy');
    sp.innerHTML = `<i class="fas fa-flag"></i>${compact ? '' : '<span>Phó</span>'}`;
    return sp;
  }
  return null;
}

function makeLcAvatar(uid, size = 'w-11 h-11 text-xl', showGender = true, forceAnon = false) {
  const p = getLcProfile(uid), seed = getLcAnonSeed(uid);
  const em = p.emoji || (forceAnon ? seed.av[0] : '');
  const bg = p.bg || seed.av[1];
  let d;
  if (em) {
    d = el('div', `${size} rounded-full flex items-center justify-center shrink-0 relative shadow border border-white/20 select-none`, em);
    d.style.background = bg;
  } else {
    const wrap = el('div', 'relative inline-flex shrink-0 rounded-full');
    wrap.append(makeAvatar(uid, size.replace(/text-\S+/, 'text-sm'), false));
    d = wrap;
  }
  if (showGender && (p.gender === 'Nữ' || p.gender === 'Nam')) {
    const isF = p.gender === 'Nữ';
    const gBadge = el('span', `absolute -bottom-0.5 -right-0.5 w-[17px] h-[17px] rounded-full text-white flex items-center justify-center border-[1.5px] border-[#18191B] shadow ${isF ? 'bg-pink-500' : 'bg-sky-500'}`);
    gBadge.innerHTML = isF
      ? '<svg viewBox="0 0 16 16" class="w-2.5 h-2.5 block" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round"><circle cx="8" cy="6" r="3.3"/><path d="M8 9.3v4.7M5.7 12h4.6"/></svg>'
      : '<svg viewBox="0 0 16 16" class="w-2.5 h-2.5 block" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><circle cx="6.6" cy="9.4" r="3.3"/><path d="M9 7l4.2-4.2M9.8 2.8h3.4v3.4"/></svg>';
    d.append(gBadge);
  }
  return d;
}

let _lcLocationSlug = '', _lcLocationName = '';

function toLcLocationSlug(loc) {
  return String(loc || '')
    .normalize('NFD').replace(/[\u0300-\u036f]/g, '')
    .replace(/đ/g, 'd').replace(/Đ/g, 'D')
    .toLowerCase().trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

function resolveLcLocationName(slug) {
  if (_lcLocationName && toLcLocationSlug(_lcLocationName) === slug) return _lcLocationName;
  const hit = Object.values(lcPosts).find(p => p && p.location && toLcLocationSlug(p.location) === slug);
  if (hit) return hit.location.trim();
  return slug.split('-').map(w => w ? w.charAt(0).toUpperCase() + w.slice(1) : '').join(' ');
}

function getLcLocationsSummary() {
  const map = {};
  Object.entries(lcPosts).forEach(([pid, p]) => {
    if (!p || !p.location || _lcHiddenPosts[pid] || !canViewLcPost(p)) return;
    const slug = toLcLocationSlug(p.location);
    if (!slug) return;
    if (!map[slug]) map[slug] = { slug, name: p.location.trim(), count: 0, lastAt: 0 };
    map[slug].count++;
    if ((p.at || 0) > map[slug].lastAt) {
      map[slug].lastAt = p.at || 0;
      map[slug].name = p.location.trim();
    }
  });
  return Object.values(map).sort((a, b) => b.count - a.count || b.lastAt - a.lastAt);
}

function openLcLocationPage(locOrSlug, isSlug = false) {
  const slug = isSlug ? String(locOrSlug || '').replace(/^\/+|\/+$/g, '') : toLcLocationSlug(locOrSlug);
  if (!slug) return openLitChatPage();
  _lcLocationSlug = slug;
  _lcLocationName = isSlug ? '' : String(locOrSlug || '').trim();
  _lcHashtagFilter = '';
  lcTab = 'feed';
  lcActiveRoomId = null;
  lcActiveMatchId = null;
  hideAllViews();
  viewMode = 'litchat';
  initLitChatListeners();
  $('litChatLayout').classList.remove('hidden');
  $('navLitChat')?.classList.add('text-blue-400');
  moveRail(10);
  if (typeof setRoute === 'function') setRoute('/' + slug + '/');
  renderLitChatPage();
  window.scrollTo({ top: 0, behavior: 'smooth' });
}

function exitLcLocationPage() {
  _lcLocationSlug = '';
  _lcLocationName = '';
  _lcHashtagFilter = '';
  lcTab = 'feed';
  if (typeof setRoute === 'function') setRoute('/litchat/');
  renderLitChatPage();
  window.scrollTo({ top: 0, behavior: 'smooth' });
}

function openLitChatPage() {
  _lcLocationSlug = '';
  _lcLocationName = '';
  hideAllViews(); viewMode = 'litchat';
  initLitChatListeners();
  $('litChatLayout').classList.remove('hidden');
  $('navLitChat')?.classList.add('text-blue-400');
  moveRail(10);
  if (typeof setRoute === 'function') setRoute('/litchat/');
  renderLitChatPage();
  window.scrollTo({ top: 0, behavior: 'smooth' });
}

function renderLitChatPage() {
  if (!me || viewMode !== 'litchat') return;
  ensureLcStyles();
  const wrap = $('litChatLayout'); if (!wrap) return;

  const applyLcChrome = isMatch => {
    $('mobileBottomNav')?.classList.add('hidden');
    if (innerWidth < 768) {
      document.documentElement.classList.add('msg-mob-lock');
      $('appHeader')?.classList.add('hidden');
      wrap.className = 'fixed inset-0 z-30 w-full bg-[#120d1e] m-0 overflow-hidden msg-mob-shell';
      syncLcMobileViewport();
    } else {
      document.documentElement.classList.remove('msg-mob-lock');
      $('appHeader')?.classList.remove('hidden');
      wrap.style.cssText = '';
      wrap.className = isMatch
        ? 'w-full max-w-3xl mx-auto px-3 sm:px-4 py-2 sm:py-3 pb-2'
        : 'w-full max-w-4xl mx-auto px-3 sm:px-4 py-2 sm:py-3 pb-2';
    }
  };
  if (!window._lcResizeBound) {
    window._lcResizeBound = true;
    window.addEventListener('resize', () => {
      if (viewMode === 'litchat' && (lcActiveMatchId || (lcActiveRoomId && lcRooms[lcActiveRoomId]))) {
        const w = $('litChatLayout'); if (!w) return;
        if (innerWidth < 768) {
          document.documentElement.classList.add('msg-mob-lock');
          $('appHeader')?.classList.add('hidden');
          w.className = 'fixed inset-0 z-30 w-full bg-[#120d1e] m-0 overflow-hidden msg-mob-shell';
          syncLcMobileViewport();
        } else {
          document.documentElement.classList.remove('msg-mob-lock');
          $('appHeader')?.classList.remove('hidden');
          w.style.cssText = '';
          w.className = lcActiveMatchId ? 'w-full max-w-3xl mx-auto px-3 sm:px-4 py-2 sm:py-3 pb-2' : 'w-full max-w-4xl mx-auto px-3 sm:px-4 py-2 sm:py-3 pb-2';
        }
      }
    });
  }
  if (lcActiveMatchId) {
    destroyLcYtPlayer();
    applyLcChrome(true);
    return renderLcMatchRoom(wrap, lcActiveMatchId);
  }
  if (lcActiveRoomId && lcRooms[lcActiveRoomId]) {
    removeLcFloatingBubble();
    applyLcChrome(false);
    return renderLcGroupRoom(wrap, lcActiveRoomId);
  }

  lcActiveRoomId = null;
  if (lcMinRoomId && lcRooms[lcMinRoomId]) renderLcFloatingBubble();
  else { lcMinRoomId = null; removeLcFloatingBubble(); }
  destroyLcYtPlayer();
  document.documentElement.classList.remove('msg-mob-lock');
  $('appHeader')?.classList.remove('hidden');
  $('mobileBottomNav')?.classList.remove('hidden');
  wrap.style.cssText = '';
  wrap.className = 'w-full max-w-5xl mx-auto px-3 sm:px-4 py-4 pb-24 space-y-4';
  wrap._lcRoomId = null; wrap._lcMatchId = null;
  cleanupStaleLcPresence();

  wrap.replaceChildren();

  const top = el('div', 'glass-card p-3 sm:p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3');
  const brandRow = el('div', 'flex items-center justify-between gap-2 min-w-0');
  const brand = el('div', 'flex items-center gap-2.5 min-w-0');
  brand.innerHTML = `<span class="w-10 h-10 rounded-2xl bg-gradient-to-br from-violet-600 to-fuchsia-500 text-white flex items-center justify-center text-lg shadow-lg shrink-0"><i class="fas fa-headset"></i></span><div class="min-w-0"><h2 class="font-black text-lg leading-tight">LitChat</h2><div class="text-[11px] text-gray-400 truncate">Phòng nói chuyện · Ghép đôi 2p & 7p · Xem chung</div></div>`;

  const unLcNotifs = getLcNotifItems().filter(n => !lcNotifRead[n.id]).length;
  const bellB = el('button', 'relative w-9 h-9 rounded-full bg-violet-600/20 hover:bg-violet-600/35 border border-violet-500/35 text-violet-300 flex items-center justify-center shrink-0');
  bellB.type = 'button'; bellB.title = 'Thông báo ẩn danh LitChat';
  bellB.innerHTML = `<i class="fas fa-bell text-sm"></i>${unLcNotifs ? `<span class="absolute -top-1 -right-1 min-w-[18px] h-[18px] px-1 rounded-full bg-rose-500 text-white text-[10px] font-extrabold flex items-center justify-center">${unLcNotifs > 9 ? '9+' : unLcNotifs}</span>` : ''}`;
  bellB.onclick = e => { e.stopPropagation(); openLcNotifModal(bellB); };
  brandRow.append(brand, bellB);

  const tabs = el('div', 'grid grid-cols-3 gap-1 w-full sm:w-auto bg-[#242526] p-1 rounded-2xl sm:rounded-full border border-white/10 text-[11px] sm:text-xs font-bold');
  [
    ['rooms', '🎙️ Phòng Chat', '🎙️ Phòng Chat'],
    ['discover', '✨ Phát hiện', '✨ Phát hiện'],
    ['feed', '📝 Bảng tin', '📝 Bảng tin & Avatar']
  ].forEach(([id, mobLb, pcLb]) => {
    const b = el('button', `px-2 sm:px-3.5 py-2 sm:py-1.5 rounded-xl sm:rounded-full transition truncate text-center ${lcTab === id ? 'bg-violet-600 text-white shadow' : 'text-gray-300 hover:bg-white/5'}`);
    b.type = 'button';
    b.innerHTML = `<span class="sm:hidden">${mobLb}</span><span class="hidden sm:inline">${pcLb}</span>`;
    b.onclick = () => {
      lcTab = id;
      if (_lcLocationSlug) {
        _lcLocationSlug = '';
        _lcLocationName = '';
        if (typeof setRoute === 'function') setRoute('/litchat/');
      }
      renderLitChatPage();
    };
    tabs.append(b);
  });
  top.append(brandRow, tabs);
  wrap.append(top);

  if (lcTab === 'rooms') renderLcRoomsTab(wrap);
  else if (lcTab === 'discover') renderLcDiscoverTab(wrap);
  else renderLcFeedAndAvatarTab(wrap);
}

/* ================== TAB 1: PHÒNG CHAT NHÓM ================== */
function renderLcRoomsTab(wrap) {
  const banner = el('div', 'rounded-2xl p-4 bg-gradient-to-r from-violet-700 via-purple-600 to-pink-600 text-white flex items-center justify-between gap-3 shadow-lg');
  banner.innerHTML = `<div class="space-y-0.5"><div class="text-xs font-bold uppercase tracking-wider text-white/80">Phòng Nói Chuyện Trực Tiếp</div><div class="font-extrabold text-base sm:text-lg">Lên ghế bật mic · Dưới mic chỉ nghe</div></div><button type="button" id="lcCreateRoomTop" class="px-4 py-2 rounded-xl bg-white text-violet-700 font-extrabold text-xs sm:text-sm shadow shrink-0 hover:bg-gray-100">+ Mở phòng</button>`;
  wrap.append(banner);
  $('lcCreateRoomTop').onclick = openCreateLcRoomModal;

  const catBar = el('div', 'flex items-center gap-2 overflow-x-auto no-scrollbar py-1');
  LC_CATS.forEach(c => {
    const on = lcCat === c;
    const b = el('button', `px-3.5 py-1.5 rounded-full text-xs font-bold shrink-0 ${on ? 'bg-violet-600 text-white' : 'bg-[#242526] text-gray-300 hover:bg-white/10'}`, c);
    b.type = 'button';
    b.onclick = () => { lcCat = c; renderLitChatPage(); };
    catBar.append(b);
  });
  wrap.append(catBar);

  const myProf = getLcProfile(me.uid);
  const list = Object.entries(lcRooms).filter(([rid, r]) => {
    if (!r) return false;
    if (lcCat === 'Tất cả') return true;
    if (lcCat === 'Đang theo dõi') return !!myProf.followingRooms?.[rid];
    if (lcCat === 'Hot') return Object.keys(r.members || {}).length >= 2 || Object.keys(r.seats || {}).length >= 1;
    if (lcCat === 'Mới') return !r.at || Date.now() - r.at < 3600000;
    if (lcCat === 'Địa phương') return r.region === myProf.region;
    return r.cat === lcCat;
  }).sort((a, b) => (isLcRoomOnline(b[1]) ? 1 : 0) - (isLcRoomOnline(a[1]) ? 1 : 0) || Object.keys(b[1].members || {}).length - Object.keys(a[1].members || {}).length || (b[1].at || 0) - (a[1].at || 0));

  const grid = el('div', 'grid grid-cols-1 sm:grid-cols-2 gap-3');
  if (!list.length) {
    const emp = el('div', 'sm:col-span-2 glass-card p-8 text-center space-y-3');
    emp.append(el('div', 'text-3xl', '🎙️'), el('div', 'font-bold text-sm', 'Chưa có phòng nào ở mục này.'), (() => {
      const b = el('button', 'px-4 py-2 rounded-xl bg-violet-600 text-white text-xs font-bold', '+ Mở phòng nói chuyện ngay');
      b.onclick = openCreateLcRoomModal; return b;
    })());
    grid.append(emp);
  }
  list.forEach(([rid, r]) => {
    const online = isLcRoomOnline(r);
    const memCnt = Object.keys(r.members || {}).length;
    const modeIc = r.mode === 'watch' ? '🎬 Xem chung' : (r.mode === 'game' ? '🎮 Mini-game' : '🎤 Phòng Thoại');
    const card = el('div', `glass-card p-3.5 flex items-center justify-between gap-3 cursor-pointer transition ${online ? 'hover:border-violet-500/60' : 'opacity-50 grayscale'}`);
    card.onclick = () => joinLcRoom(rid);
    const l = el('div', 'flex items-center gap-3 min-w-0');
    l.append(makeLcAvatar(r.hostUid, 'w-12 h-12 text-2xl'));
    const info = el('div', 'min-w-0 space-y-1');
    info.append(el('div', 'font-bold text-sm truncate', (r.pass ? '🔒 ' : '') + (r.name || 'Phòng nói chuyện')));
    const tags = el('div', 'flex items-center gap-1.5 flex-wrap text-[10.5px]');
    tags.append(
      el('span', 'px-2 py-0.5 rounded-full bg-white/10 text-gray-300 font-semibold', r.cat || 'Nói Chuyện'),
      online
        ? el('span', 'px-2 py-0.5 rounded-full bg-violet-500/20 text-violet-300 font-semibold', modeIc)
        : el('span', 'px-2 py-0.5 rounded-full bg-zinc-500/25 text-gray-400 font-semibold', '⚫ Chủ phòng vắng mặt')
    );
    info.append(tags); l.append(info);
    const right = el('div', `flex items-center gap-1 text-xs font-bold shrink-0 ${online ? 'text-violet-400' : 'text-gray-500'}`);
    right.innerHTML = `<i class="fas ${online ? 'fa-signal' : 'fa-moon'}"></i><span>${memCnt}</span>`;
    card.append(l, right);
    grid.append(card);
  });
  wrap.append(grid);

  const fl = el('div', 'flex justify-center pt-2');
  const pill = el('div', 'inline-flex items-center rounded-full bg-[#242526] border border-white/15 p-1.5 shadow-xl text-xs font-bold');
  const myB = el('button', 'px-4 py-2 rounded-full hover:bg-white/10 flex items-center gap-1.5', '🏠 Của tôi');
  myB.onclick = () => {
    const mine = Object.entries(lcRooms).find(([, r]) => r.hostUid === me.uid);
    if (mine) joinLcRoom(mine[0]); else openCreateLcRoomModal();
  };
  const rndB = el('button', 'px-4 py-2 rounded-full hover:bg-white/10 flex items-center gap-1.5', '🎲 Ngẫu nhiên');
  rndB.onclick = () => {
    const pub = Object.entries(lcRooms).filter(([, r]) => !r.pass && isLcRoomOnline(r));
    if (!pub.length) return showToast('Chưa có phòng công khai nào đang mở — hãy tạo phòng mới!', 'amber');
    const pick = pub[Math.floor(Math.random() * pub.length)];
    joinLcRoom(pick[0]);
  };
  pill.append(myB, el('span', 'text-white/20 px-1', '|'), rndB);
  fl.append(pill); wrap.append(fl);
}

function openCreateLcRoomModal() {
  $('lcCreateModal')?.remove();
  const ov = el('div', 'fixed inset-0 z-[110] bg-black/80 backdrop-blur-sm flex items-center justify-center p-3');
  ov.id = 'lcCreateModal';
  const card = el('form', 'glass-card w-full max-w-md p-5 space-y-3.5 shadow-2xl');
  card.innerHTML = `
    <div class="flex items-center justify-between border-b border-white/10 pb-2.5"><h3 class="font-extrabold text-base">🎙️ Mở phòng LitChat</h3><button type="button" id="lccClose" class="w-8 h-8 rounded-full bg-[#242526] text-gray-300 text-sm">✕</button></div>
    <input id="lccName" maxlength="60" required placeholder="Tên phòng (VD: Mít đặc, Tâm sự đêm khuya...)" class="w-full bg-[#242526] border border-white/15 rounded-xl px-3.5 py-2.5 text-sm outline-none focus:border-violet-500">
    <div class="grid grid-cols-2 gap-2.5">
      <div><label class="text-xs text-gray-400">Chủ đề</label><select id="lccCat" class="w-full mt-1 bg-[#242526] border border-white/15 rounded-xl px-3 py-2 text-xs outline-none"></select></div>
      <div><label class="text-xs text-gray-400">Bố cục ghế</label><select id="lccSeats" class="w-full mt-1 bg-[#242526] border border-white/15 rounded-xl px-3 py-2 text-xs outline-none"><option value="10">Chế độ 1 (10 ghế)</option><option value="8">Chế độ 2 (8 ghế)</option></select></div>
    </div>
    <div class="grid grid-cols-2 gap-2.5">
      <div><label class="text-xs text-gray-400">Khu vực</label><select id="lccReg" class="w-full mt-1 bg-[#242526] border border-white/15 rounded-xl px-3 py-2 text-xs outline-none"><option>Toàn quốc</option><option>Miền Bắc</option><option>Miền Trung</option><option>Miền Nam</option></select></div>
      <div><label class="text-xs text-gray-400">Mã PIN phòng (4 số)</label><input id="lccPass" maxlength="4" inputmode="numeric" placeholder="Trống nếu công khai" class="w-full mt-1 bg-[#242526] border border-white/15 rounded-xl px-3 py-2 text-xs outline-none"></div>
    </div>
    <button type="submit" class="w-full py-2.5 rounded-xl bg-violet-600 hover:bg-violet-500 text-white font-bold text-sm">Mở phòng ngay</button>`;
  ov.append(card); document.body.append(ov);
  LC_CATS.slice(4).forEach(c => { const o = el('option', '', c); o.value = c; $('lccCat').append(o); });
  $('lccClose').onclick = () => ov.remove();
  card.onsubmit = async e => {
    e.preventDefault();
    const name = $('lccName').value.trim(); if (!name) return;
    const ref = root.child('litchat/rooms').push();
    await ref.set({
      name, cat: $('lccCat').value, mode: 'voice', seatCount: +$('lccSeats').value || 10,
      region: $('lccReg').value, pass: $('lccPass').value.trim() || null,
      hostUid: me.uid, roomBg: 'default', showAudienceBar: true,
      greeting: 'Chào mừng {name} đến với phòng nói chuyện! Lên ghế để giao lưu nhé ✨',
      seats: {}, deputies: {}, members: { [me.uid]: true }, at: TS
    }).catch(fail);
    ov.remove();
    joinLcRoom(ref.key);
  };
  ov.onclick = e => { if (e.target === ov) ov.remove(); };
}

async function joinLcRoom(rid) {
  let r = lcRooms[rid];
  if (!r) {
    try {
      const snap = await root.child('litchat/rooms/' + rid).once('value');
      if (snap.exists()) { r = snap.val(); lcRooms[rid] = r; }
    } catch (_) {}
  }
  if (!r) return showToast('Phòng LitChat không tồn tại hoặc đã đóng!', 'amber');
  if (r.banned && r.banned[me.uid]) return showToast('Bạn đã bị cấm vào phòng này!', 'red');
  if (r.hostUid !== me.uid && !isLcRoomOnline(r)) {
    return showToast('Chủ phòng hiện không có trong phòng. Chưa thể vào lúc này!', 'amber');
  }
  if (r.pass && r.hostUid !== me.uid) {
    const pw = await webPrompt('Phòng riêng tư — Nhập mã PIN (4 số):', 'VD: 2006');
    if (pw !== r.pass) return showToast('Mật khẩu phòng không đúng!', 'red');
  }
  if (lcMinRoomId === rid) {
    lcMinRoomId = null; lcActiveRoomId = rid; removeLcFloatingBubble();
    if (typeof setRoute === 'function') setRoute('/litchat/room/' + rid + '/');
    renderLitChatPage(); syncLcRoomAudioMesh(rid); return;
  }
  if (lcMinRoomId && lcMinRoomId !== rid) await leaveLcRoom(lcMinRoomId, true);

  // Ghi nhận các tin nhắn đã có trước khi vào để người mới vào KHÔNG thấy tin nhắn cũ
  _lcPreJoinMsgIds[rid] = new Set(Object.keys(r.messages || {}));
  lcActiveRoomId = rid;
  lcMinRoomId = null;
  removeLcFloatingBubble();
  if (typeof setRoute === 'function') setRoute('/litchat/room/' + rid + '/');

  const memRef = root.child(`litchat/rooms/${rid}/members/${me.uid}`);
  memRef.onDisconnect().remove().catch(() => {});
  await memRef.set(true).catch(() => {});

  const myAlias = getLcProfile(me.uid).alias;
  const myRole = getLcRole(r, me.uid);
  await root.child(`litchat/rooms/${rid}/messages`).push({
    uid: me.uid,
    sysJoin: true,
    alias: myAlias,
    role: myRole,
    at: TS
  }).catch(() => {});

  // User bình thường / phó phòng vào phòng -> Admin tự động @tên và chào theo nội dung tùy chỉnh
  const lastW = _lcWelcomedRoom[rid] || 0;
  if (me.uid !== r.hostUid && Date.now() - lastW > 12000) {
    _lcWelcomedRoom[rid] = Date.now();
    const tpl = (r.greeting || 'Chào mừng {name} đến với phòng nói chuyện!').trim();
    const mention = '@' + myAlias;
    const text = tpl.includes('{name}') ? tpl.replace(/\{name\}/g, mention) : `${mention} ${tpl}`;
    await root.child(`litchat/rooms/${rid}/messages`).push({
      uid: r.hostUid,
      autoWelcome: true,
      mention,
      targetUid: me.uid,
      text,
      at: TS
    }).catch(() => {});
  }

  renderLitChatPage();
  syncLcRoomAudioMesh(rid);
}

async function joinLcRoomFromInvite(rid) {
  if (!rid || !me) return;
  let r = lcRooms[rid];
  if (!r) {
    try {
      const snap = await root.child('litchat/rooms/' + rid).once('value');
      if (snap.exists()) { r = snap.val(); lcRooms[rid] = r; }
    } catch (_) {}
  }
  if (!r) return showToast('Phòng LitChat này không tồn tại hoặc đã đóng!', 'amber');
  if (r.banned && r.banned[me.uid]) return showToast('Bạn đã bị cấm vào phòng này!', 'red');
  if (r.hostUid !== me.uid && !isLcRoomOnline(r)) {
    return showToast('Chủ phòng hiện đang vắng mặt. Hãy thử lại sau!', 'amber');
  }
  closeModal('mobileChatModal');
  closeModal('postViewModal');
  hideAllViews();
  viewMode = 'litchat';
  initLitChatListeners();
  $('litChatLayout').classList.remove('hidden');
  $('navLitChat')?.classList.add('text-blue-400');
  moveRail(10);
  await joinLcRoom(rid);
}

function removeLcFloatingBubble() {
  $('lcFloatBubble')?.remove();
  $('lcFloatExitBar')?.remove();
}

function minimizeLcRoom(rid, silent = false) {
  const target = rid || lcActiveRoomId;
  if (!target || !lcRooms[target]) return;
  lcMinRoomId = target;
  lcActiveRoomId = null;
  renderLcFloatingBubble();
  if (!silent) {
    if (typeof setRoute === 'function') setRoute('/litchat/');
    renderLitChatPage();
    showToast('🎧 Đã thu nhỏ phòng — Kéo bong bóng xuống dưới để thoát', 'violet');
  }
}

function restoreLcRoom() {
  if (!lcMinRoomId) return;
  const rid = lcMinRoomId;
  if (!lcRooms[rid]) { lcMinRoomId = null; removeLcFloatingBubble(); return showToast('Phòng đã đóng!', 'amber'); }
  window._lcOpening = true;
  hideAllViews();
  window._lcOpening = false;
  viewMode = 'litchat';
  lcActiveRoomId = rid;
  lcMinRoomId = null;
  removeLcFloatingBubble();
  $('litChatLayout').classList.remove('hidden');
  $('navLitChat')?.classList.add('text-blue-400');
  moveRail(10);
  if (typeof setRoute === 'function') setRoute('/litchat/room/' + rid + '/');
  renderLitChatPage();
}

function renderLcFloatingBubble() {
  const rid = lcMinRoomId, r = rid && lcRooms[rid];
  if (!me || !rid || !r || r.banned?.[me.uid]) {
    if (lcMinRoomId) { lcMinRoomId = null; stopLcVoice(); }
    removeLcFloatingBubble();
    return;
  }
  const memCnt = Object.keys(r.members || {}).length;
  const mySeat = Object.values(r.seats || {}).find(s => s && s.uid === me.uid);
  const micOn = !!(mySeat && !mySeat.muted);

  let bub = $('lcFloatBubble');
  if (!bub) {
    bub = el('div', 'fixed z-[140] w-[58px] p-1.5 rounded-full bg-[#1d172b]/95 border border-violet-400/40 shadow-2xl backdrop-blur-md flex flex-col items-center gap-1 select-none cursor-grab active:cursor-grabbing text-white');
    bub.id = 'lcFloatBubble';
    bub.style.touchAction = 'none';
    const pos = window._lcBubPos || { left: Math.max(12, innerWidth - 72), top: Math.max(90, innerHeight - 175) };
    bub.style.left = Math.min(Math.max(8, pos.left), Math.max(8, innerWidth - 66)) + 'px';
    bub.style.top = Math.min(Math.max(60, pos.top), Math.max(60, innerHeight - 120)) + 'px';

    let exitBar = $('lcFloatExitBar');
    if (!exitBar) {
      exitBar = el('div', 'hidden fixed inset-x-0 bottom-0 z-[139] h-20 bg-rose-600/95 text-white font-extrabold text-sm flex items-center justify-center gap-2 shadow-2xl transition-all pointer-events-none safe-bot');
      exitBar.id = 'lcFloatExitBar';
      exitBar.innerHTML = '<i class="fas fa-sign-out-alt text-base"></i><span>Thả ra để thoát</span>';
      document.body.append(exitBar);
    }

    let down = false, moved = false, sx = 0, sy = 0, ox = 0, oy = 0;
    bub.onpointerdown = e => {
      if (e.button !== 0 && e.pointerType === 'mouse') return;
      down = true; moved = false;
      sx = e.clientX; sy = e.clientY;
      const rc = bub.getBoundingClientRect(); ox = rc.left; oy = rc.top;
      bub.style.transition = 'none';
      bub.setPointerCapture(e.pointerId);
    };
    bub.onpointermove = e => {
      if (!down) return;
      const dx = e.clientX - sx, dy = e.clientY - sy;
      if (!moved && Math.hypot(dx, dy) > 6) {
        moved = true;
        exitBar.classList.remove('hidden');
      }
      if (moved) {
        const nx = Math.max(4, Math.min(innerWidth - 62, ox + dx));
        const ny = Math.max(48, Math.min(innerHeight - 86, oy + dy));
        bub.style.left = nx + 'px';
        bub.style.top = ny + 'px';
        const inExit = e.clientY >= innerHeight - 88;
        exitBar.className = `fixed inset-x-0 bottom-0 z-[139] h-20 text-white font-extrabold text-sm flex items-center justify-center gap-2 shadow-2xl transition-all pointer-events-none safe-bot ${inExit ? 'bg-rose-500 scale-[1.03]' : 'bg-rose-600/90'}`;
      }
    };
    const endDrag = e => {
      if (!down) return;
      down = false;
      exitBar.classList.add('hidden');
      if (!moved) { restoreLcRoom(); return; }
      if (e.clientY >= innerHeight - 88) {
        leaveLcRoom(lcMinRoomId);
        return;
      }
      const rc = bub.getBoundingClientRect();
      const snapX = (rc.left + rc.width / 2 < innerWidth / 2) ? 10 : Math.max(10, innerWidth - rc.width - 10);
      const snapY = Math.max(60, Math.min(innerHeight - 110, rc.top));
      bub.style.transition = 'left .28s var(--ux-spring), top .28s var(--ux-spring)';
      bub.style.left = snapX + 'px';
      bub.style.top = snapY + 'px';
      window._lcBubPos = { left: snapX, top: snapY };
    };
    bub.onpointerup = endDrag;
    bub.onpointercancel = endDrag;
    document.body.append(bub);
  }

  bub.replaceChildren();
  const avBox = el('div', 'relative rounded-full overflow-hidden shrink-0');
  avBox.append(makeLcAvatar(r.hostUid, 'w-11 h-11 text-lg', false));
  const eq = el('div', 'absolute inset-0 bg-black/35 flex items-center justify-center');
  eq.innerHTML = '<span class="lc-eq"><i></i><i></i><i></i></span>';
  avBox.append(eq);
  if (micOn) avBox.append(el('span', 'absolute bottom-0 right-0 w-3 h-3 rounded-full bg-emerald-400 border-2 border-[#1d172b]'));

  const cntRow = el('div', 'flex items-center gap-1 text-[11px] font-extrabold text-white/90 pb-0.5');
  cntRow.innerHTML = `<i class="fas fa-user text-[9px] opacity-80"></i><span>${memCnt}</span>`;
  bub.append(avBox, cntRow);
}

async function leaveLcRoom(rid, silent = false) {
  stopLcVoice();
  const r = lcRooms[rid];
  if (r && r.seats) {
    for (const [idx, s] of Object.entries(r.seats)) {
      if (s && s.uid === me.uid) {
        const sr = root.child(`litchat/rooms/${rid}/seats/${idx}`);
        sr.onDisconnect().cancel().catch(() => {});
        await sr.remove().catch(() => {});
      }
    }
  }
  const mr = root.child(`litchat/rooms/${rid}/members/${me.uid}`);
  mr.onDisconnect().cancel().catch(() => {});
  await mr.remove().catch(() => {});
  delete _lcPreJoinMsgIds[rid];
  if (lcActiveRoomId === rid) lcActiveRoomId = null;
  if (lcMinRoomId === rid) lcMinRoomId = null;
  removeLcFloatingBubble();
  if (!silent) {
    if (typeof setRoute === 'function') setRoute('/litchat/');
    renderLitChatPage();
  }
}

/* ================== YOUTUBE SYNC PLAYER ================== */
function loadYtIframeApi() {
  if (window.YT && window.YT.Player) return Promise.resolve();
  if (window._lcYtApiProm) return window._lcYtApiProm;
  window._lcYtApiProm = new Promise(res => {
    const prev = window.onYouTubeIframeAPIReady;
    window.onYouTubeIframeAPIReady = () => { prev && prev(); res(); };
    const sc = document.createElement('script');
    sc.src = 'https://www.youtube.com/iframe_api';
    document.head.append(sc);
  });
  return window._lcYtApiProm;
}

async function initLcYtPlayer(rid, vid, isHost, initialSync) {
  if (_lcYtPlayer && _lcYtRid === rid && _lcYtVid === vid) return;
  destroyLcYtPlayer();
  _lcYtRid = rid; _lcYtVid = vid;
  await loadYtIframeApi();
  const hostEl = $('lcYtPlayerDiv'); if (!hostEl || _lcYtRid !== rid || _lcYtVid !== vid) return;

  const pushSync = state => {
    if (!isHost || !_lcYtPlayer?.getCurrentTime) return;
    const t = _lcYtPlayer.getCurrentTime() || 0;
    _lcYtLastAdminTime = t;
    root.child(`litchat/rooms/${rid}/watchSync`).set({ videoId: vid, state, time: t, updatedAt: TS, by: me.uid }).catch(() => {});
  };

  _lcYtPlayer = new YT.Player('lcYtPlayerDiv', {
    videoId: vid,
    width: '100%',
    height: '100%',
    playerVars: { autoplay: 1, playsinline: 1, rel: 0, controls: isHost ? 1 : 0, modestbranding: 1 },
    events: {
      onReady: () => {
        if (initialSync && initialSync.videoId === vid) syncLcYtFromRoom(lcRooms[rid]);
        if (isHost) {
          clearInterval(_lcYtWatchTimer);
          _lcYtWatchTimer = setInterval(() => {
            if (!_lcYtPlayer?.getCurrentTime || lcActiveRoomId !== rid) return;
            const st = _lcYtPlayer.getPlayerState?.();
            const cur = _lcYtPlayer.getCurrentTime() || 0;
            const diff = Math.abs(cur - _lcYtLastAdminTime);
            // Phát hiện Admin tua nhanh trên thanh video
            if (diff > 3.2) pushSync(st === 2 ? 'paused' : 'playing');
            else _lcYtLastAdminTime = cur;
          }, 1200);
        }
      },
      onStateChange: e => {
        if (!isHost || _lcYtSyncApplying) return;
        if (e.data === 1) pushSync('playing');
        else if (e.data === 2) pushSync('paused');
      }
    }
  });
}

function syncLcYtFromRoom(r) {
  if (!r || !_lcYtPlayer || !_lcYtPlayer.getPlayerState) return;
  const ws = r.watchSync;
  if (!ws || ws.videoId !== _lcYtVid || r.hostUid === me.uid) return;
  const stamp = `${ws.state}_${ws.time}_${ws.updatedAt}`;
  if (stamp === _lcYtLastSyncTs) return;
  _lcYtLastSyncTs = stamp;

  _lcYtSyncApplying = true;
  try {
    const cur = _lcYtPlayer.getCurrentTime?.() || 0;
    const elapsed = ws.state === 'playing' && ws.updatedAt ? Math.max(0, Math.min(45, (Date.now() - ws.updatedAt) / 1000)) : 0;
    const target = (ws.time || 0) + elapsed;
    if (Math.abs(cur - target) > 1.8) _lcYtPlayer.seekTo?.(target, true);
    if (ws.state === 'playing') _lcYtPlayer.playVideo?.();
    else if (ws.state === 'paused') _lcYtPlayer.pauseVideo?.();
  } catch (_) {}
  setTimeout(() => { _lcYtSyncApplying = false; }, 400);
}

/* ================== BÊN TRONG PHÒNG LITCHAT (CHỐNG GIẬT DOM, ĐỒNG BỘ ADMIN, GHẾ LITMATCH) ================== */
function renderLcGroupRoom(wrap, rid) {
  const r = lcRooms[rid];
  if (!r || (r.banned && r.banned[me.uid])) {
    if (r?.banned?.[me.uid]) showToast('Bạn đã bị mời khỏi phòng (Danh sách đen)!', 'red');
    stopLcVoice(); lcActiveRoomId = null; return renderLitChatPage();
  }

  const isHost = r.hostUid === me.uid;
  const isDep = !!r.deputies?.[me.uid];
  const canMod = isHost || isDep;
  const roomMode = r.mode || 'voice';
  const seats = r.seats || {};
  const seatCount = r.seatCount === 8 ? 8 : 10;
  const mySeat = Object.entries(seats).find(([, s]) => s && s.uid === me.uid);
  const seatedUids = new Set(Object.values(seats).filter(Boolean).map(s => s.uid));
  const membersAll = Object.keys(r.members || {});
  const underMicList = membersAll.filter(u => !seatedUids.has(u));
  const bgObj = LC_ROOM_BGS.find(b => b.id === r.roomBg) || LC_ROOM_BGS[0];
  const shortId = (rid || '').slice(-8);

  // Chỉ dựng khung phòng 1 lần để không bao giờ bị giật khi chat/chơi game/đổi trạng thái
  if (wrap._lcRoomId !== rid || !$('lcRoomShell')) {
    wrap._lcRoomId = rid;
    wrap._lcSigs = {};
    wrap._lcRenderedMids = new Set();
    wrap.replaceChildren();

    const roomShell = el('div', 'sm:rounded-2xl overflow-hidden flex flex-col text-white shadow-2xl border border-white/10 h-full sm:h-[calc(100dvh-96px)] sm:min-h-[540px] relative');
    roomShell.id = 'lcRoomShell';

    const hd = el('div', 'px-3.5 sm:px-4 pt-3 pb-2 flex items-center justify-between gap-2 shrink-0');
    const hLeft = el('div', 'flex items-center gap-2.5 min-w-0 flex-1');
    const bk = el('button', 'w-9 h-9 rounded-full bg-white/10 hover:bg-white/20 flex items-center justify-center text-sm shrink-0');
    bk.title = 'Thu nhỏ phòng (Treo ở góc)';
    bk.innerHTML = '<i class="fas fa-compress-alt"></i>'; bk.onclick = () => minimizeLcRoom(rid);
    const titleBtn = el('button', 'text-left min-w-0'); titleBtn.id = 'lcRmTitleBtn';
    titleBtn.onclick = () => openLcRoomInfoModal(rid);
    hLeft.append(bk, titleBtn);

    const hRight = el('div', 'flex items-center gap-2 shrink-0');
    const invBtn = el('button', 'w-8 h-8 rounded-full bg-white/15 hover:bg-white/25 flex items-center justify-center text-xs');
    invBtn.type = 'button'; invBtn.title = 'Mời bạn bè vào phòng';
    invBtn.innerHTML = '<i class="fas fa-user-plus"></i>';
    invBtn.onclick = () => openLcInviteModal(rid);
    const memBtn = el('button', 'h-8 px-3.5 rounded-full bg-white/15 hover:bg-white/25 text-xs font-extrabold flex items-center gap-1.5');
    memBtn.id = 'lcRmMemBtn'; memBtn.onclick = () => openLcMembersModal(rid);
    const moreB = el('button', 'w-8 h-8 rounded-full bg-white/15 hover:bg-white/25 flex items-center justify-center text-sm');
    moreB.innerHTML = '<i class="fas fa-ellipsis-h"></i>';
    moreB.onclick = e => { e.stopPropagation(); openLcRoomOptionsMenu(moreB, rid); };
    hRight.append(invBtn, memBtn, moreB);
    hd.append(hLeft, hRight);

    const subBar = el('div', 'px-3.5 sm:px-4 pb-2 flex items-center justify-between gap-2 text-[11px] font-bold shrink-0');
    subBar.id = 'lcRmSubBar';

    const seatWrap = el('div', 'px-3 sm:px-5 py-2.5 lc-stage-dots shrink-0');
    const seatGrid = el('div', 'grid gap-x-2 gap-y-3'); seatGrid.id = 'lcRmSeatGrid';
    seatWrap.append(seatGrid);

    const modeHost = el('div', 'shrink-0'); modeHost.id = 'lcRmModeHost';

    const chatBox = el('div', 'flex-1 min-h-0 overflow-y-auto lc-chat-scroll px-3.5 py-2 space-y-2');
    chatBox.id = 'lcRmChatBox';
    const greet = el('div', 'p-2.5 rounded-2xl bg-black/30 border border-white/10 text-xs space-y-1');
    greet.id = 'lcRmGreet';
    const msgList = el('div', 'space-y-2'); msgList.id = 'lcRmMsgList';
    chatBox.append(greet, msgList);

    const bot = el('div', 'px-3 py-2 bg-black/55 border-t border-white/10 flex items-center gap-2 shrink-0 msg-safe-bot');
    bot.id = 'lcRmBot';
    const spkB = el('button', 'w-9 h-9 rounded-full flex items-center justify-center text-sm shrink-0'); spkB.id = 'lcRmSpk'; spkB.type = 'button';
    const micB = el('button', 'w-9 h-9 rounded-full flex items-center justify-center text-sm shrink-0'); micB.id = 'lcRmMic'; micB.type = 'button';

    const cForm = el('form', 'flex-1 min-w-0 flex items-center bg-white/10 rounded-full px-3.5 py-1.5 gap-1.5');
    const cInp = el('input', 'w-0 flex-1 bg-transparent text-xs sm:text-sm outline-none placeholder-white/50');
    cInp.id = 'lcRoomChatInp';
    cForm.onsubmit = async e => {
      e.preventDefault();
      const cr = lcRooms[rid];
      const locked = !!cr?.chatLocked && cr.hostUid !== me.uid && !cr.deputies?.[me.uid];
      const t = cInp.value.trim(); if (!t || locked) return;
      cInp.value = '';
      const mod = await moderateContent({ text: t, source: 'Phòng thoại LitChat' });
      if (!mod.safe) return showToast('🚫 ' + mod.reason, 'red');
      await root.child(`litchat/rooms/${rid}/messages`).push({ uid: me.uid, text: t, at: TS });
      if (/^@ai\b/i.test(t) && checkAiCooldown(10000)) {
        const q = t.replace(/^@ai\s*/i, '').trim() || 'Chào cả phòng!';
        callAiApi({ action: 'chat', prompt: q, system: 'Bạn là MC S-Chat AI trong phòng nói chuyện LitChat. Trả lời tiếng Việt vui vẻ, lịch sự, tối đa 3 câu.' })
          .then(res => { if (res.reply) root.child(`litchat/rooms/${rid}/messages`).push({ uid: me.uid, sys: true, text: '🤖 S-Chat AI: ' + res.reply, at: TS }); })
          .catch(fail);
      }
    };
    const emoB = el('button', 'text-white/75 hover:text-amber-300 text-sm shrink-0 px-1'); emoB.type = 'button'; emoB.innerHTML = '<i class="far fa-smile"></i>';
    emoB.onclick = e => {
      e.stopPropagation();
      const cr = lcRooms[rid];
      const locked = !!cr?.chatLocked && cr.hostUid !== me.uid && !cr.deputies?.[me.uid];
      if (locked) return;
      const seatedNow = Object.values(cr?.seats || {}).some(s => s && s.uid === me.uid);
      document.querySelectorAll('.u477-pk').forEach(x => x.remove());
      const pk = el('div', 'u477-pk space-y-2'); pk.style.zIndex = '130';
      const funRow = el('div', `flex items-center gap-1.5 pb-1.5 border-b border-white/10 text-xs font-bold ${!seatedNow ? 'opacity-45' : ''}`);
      const sendFun = txt => {
        if (!seatedNow) { pk.remove(); return showToast('🎧 Dưới ghế không chơi được! Bấm vào ghế "Lên Mic" để chơi.', 'amber'); }
        pk.remove(); root.child(`litchat/rooms/${rid}/messages`).push({ uid: me.uid, text: txt, at: TS });
      };
      const f1 = el('button', 'flex-1 py-1.5 rounded-lg bg-emerald-600/25 text-emerald-300 hover:bg-emerald-600/40', '🎲 Xúc xắc');
      f1.onclick = () => sendFun(`🎲 Tung được ${1 + Math.floor(Math.random() * 6)} điểm!`);
      const f2 = el('button', 'flex-1 py-1.5 rounded-lg bg-amber-600/25 text-amber-300 hover:bg-amber-600/40', '✌️ Oẳn tù tì');
      f2.onclick = () => sendFun(`Ra ${['✌️ Kéo', '✊ Búa', '🖐️ Bao'][Math.floor(Math.random() * 3)]}!`);
      const f3 = el('button', 'flex-1 py-1.5 rounded-lg bg-violet-600/25 text-violet-300 hover:bg-violet-600/40', '🎰 Quay số');
      f3.onclick = () => sendFun(`🎰 Trúng số ${1 + Math.floor(Math.random() * 10)}!`);
      funRow.append(f1, f2, f3);

      const grid = el('div', 'u477-g');
      EMO_CATS.flatMap(c => c.list).slice(0, 32).forEach(em => {
        const b = el('button', 'u477-e', em);
        b.onclick = ev => { ev.stopPropagation(); cInp.value += em; cInp.focus(); pk.remove(); };
        grid.append(b);
      });
      pk.append(funRow, grid); positionMenu(pk, emoB.getBoundingClientRect(), true);
      setTimeout(() => document.addEventListener('click', function h(ev) { if (!pk.contains(ev.target)) { pk.remove(); document.removeEventListener('click', h); } }), 40);
    };
    cForm.append(cInp, emoB);

    const gridB = el('button', 'hidden w-9 h-9 rounded-full bg-violet-600/80 hover:bg-violet-500 flex items-center justify-center text-sm shrink-0');
    gridB.id = 'lcRmModeBtn'; gridB.type = 'button'; gridB.title = 'Quản lý chế độ phòng (Admin)';
    gridB.innerHTML = '<i class="fas fa-th-large"></i>';
    gridB.onclick = () => openLcRoomModeModal(rid);

    bot.append(spkB, micB, cForm, gridB);
    roomShell.append(hd, subBar, seatWrap, modeHost, chatBox, bot);
    wrap.append(roomShell);
  }

  const sigs = wrap._lcSigs;
  const shell = $('lcRoomShell');
  shell.style.background = bgObj.css;

  // 1. Header update (chỉ sửa khi thay đổi)
  const headSig = `${r.name}|${!!r.pass}|${membersAll.length}|${isHost}`;
  if (sigs.head !== headSig) {
    sigs.head = headSig;
    $('lcRmTitleBtn').innerHTML = `<div class="font-extrabold text-base truncate flex items-center gap-1.5">${r.pass ? '🔒 ' : ''}<span class="truncate">${lcEsc(r.name || 'Phòng nói chuyện')}</span>${isHost ? '<i class="fas fa-pen text-[10px] text-white/60"></i>' : ''}</div><div class="text-[11px] text-white/55 font-mono">ID:${shortId}</div>`;
    $('lcRmMemBtn').innerHTML = `<i class="fas fa-user text-[10px] opacity-80"></i><span>${membersAll.length}</span>`;
  }

  // 2. Sub-bar update
  const subSig = `${r.cat}|${roomMode}|${!!mySeat}|${isHost}`;
  if (sigs.sub !== subSig) {
    sigs.sub = subSig;
    const sb = $('lcRmSubBar'); sb.replaceChildren();
    const badgeL = el('div', 'flex items-center gap-2 flex-wrap');
    const modeLabel = roomMode === 'watch' ? '🎬 Xem chung' : (roomMode === 'game' ? '🎮 Mini-game' : '🎙️ Phòng Thoại');
    badgeL.append(
      el('span', 'px-2.5 py-1 rounded-full bg-purple-500/20 text-purple-200 border border-purple-400/35', `🏳️ ${r.cat || 'Nói Chuyện'}`),
      el('span', 'px-2.5 py-1 rounded-full bg-white/10 text-white/85', modeLabel),
      el('span', 'px-2.5 py-1 rounded-full bg-white/10 text-white/75 hidden sm:inline', mySeat ? '🎙️ Đang trên ghế' : '🎧 Chỉ nghe')
    );
    sb.append(badgeL);
    if (isHost) {
      const modePill = el('button', 'px-3 py-1 rounded-full bg-violet-600/80 hover:bg-violet-500 text-white flex items-center gap-1.5 shadow shrink-0');
      modePill.innerHTML = `<i class="fas ${roomMode === 'watch' ? 'fa-tv' : (roomMode === 'game' ? 'fa-gamepad' : 'fa-sliders-h')}"></i><span>${roomMode === 'voice' ? 'Chế độ phòng ▾' : 'Đổi chế độ ▾'}</span>`;
      modePill.onclick = () => openLcRoomModeModal(rid);
      sb.append(modePill);
    }
  }

  // 3. Ghế Mic update (chỉ vẽ lại khi ghế / khóa ghế / mute / phó phòng đổi)
  const seatSig = JSON.stringify({ s: seats, c: seatCount, d: r.deputies || {}, l: r.lockedSeats || {}, sm: r.seatMuted || {}, h: r.hostUid });
  if (sigs.seats !== seatSig) {
    sigs.seats = seatSig;
    const seatGrid = $('lcRmSeatGrid');
    seatGrid.className = `grid ${seatCount === 10 ? 'grid-cols-5' : 'grid-cols-4'} gap-x-2 gap-y-3`;
    seatGrid.replaceChildren();

    for (let i = 0; i < seatCount; i++) {
      const s = seats[i], isLocked = !!r.lockedSeats?.[i], slotMuted = !!r.seatMuted?.[i];
      const slot = el('button', 'flex flex-col items-center gap-1.5 group min-w-0');
      slot.type = 'button';

      if (s && s.uid) {
        const sp = getLcProfile(s.uid), isMuted = !!s.muted || slotMuted, role = getLcRole(r, s.uid);
        const av = makeLcAvatar(s.uid, 'w-12 h-12 sm:w-14 sm:h-14 text-xl', false);
        av.classList.add('ring-2', isMuted ? 'ring-white/20' : 'ring-emerald-400');
        const micBadge = el('span', `absolute -bottom-0.5 -right-0.5 w-5 h-5 rounded-full flex items-center justify-center text-[9px] border-2 border-[#120d1e] shadow ${isMuted ? 'bg-zinc-800 text-rose-400' : 'bg-emerald-500 text-white'}`);
        micBadge.innerHTML = `<i class="fas ${isMuted ? 'fa-microphone-slash' : 'fa-microphone'}"></i>`;
        av.append(micBadge);

        const nameLine = el('div', 'flex items-center justify-center gap-1 max-w-full px-0.5');
        const flag = makeLcRoleBadge(role, true);
        if (flag) nameLine.append(flag);
        nameLine.append(el('span', 'text-[11px] font-bold truncate text-white/95', sp.alias));

        slot.append(av, nameLine);
        slot.onclick = () => {
          if (s.uid === me.uid) {
            openLcMySeatSheet(rid, i, s);
          } else if (canMod && s.uid !== r.hostUid && (isHost || !r.deputies?.[s.uid])) {
            openLcOccupiedSeatSheet(rid, i, s.uid, sp.alias, !!s.muted);
          } else {
            const roleTxt = role === 'admin' ? 'Admin phòng' : (role === 'deputy' ? 'Phó phòng' : 'Thành viên');
            showToast(`${sp.alias} (${roleTxt}) · Ghế ${i + 1}`);
          }
        };
      } else {
        const chair = el('div', `w-12 h-12 sm:w-14 sm:h-14 rounded-full border flex items-center justify-center text-base transition ${isLocked ? 'bg-black/40 border-rose-500/35 text-rose-300/80' : 'bg-white/[0.08] group-hover:bg-violet-500/30 border-white/15 text-white/50'}`);
        chair.innerHTML = isLocked ? '<i class="fas fa-lock"></i>' : (slotMuted ? '<i class="fas fa-microphone-slash text-rose-300/80"></i>' : '<i class="fas fa-chair"></i>');
        slot.append(chair, el('span', 'text-[11px] font-semibold text-white/55', isLocked ? 'Đã khóa' : 'Lên Mic'));
        slot.onclick = () => {
          if (canMod) {
            openLcEmptySeatSheet(rid, i);
          } else {
            if (isLocked) return showToast('🔒 Ghế này đã bị khóa!', 'amber');
            if (!mySeat) sitOnLcSeat(rid, i, !slotMuted);
            else openLcSwitchSeatSheet(rid, i, !slotMuted);
          }
        };
      }
      seatGrid.append(slot);
    }
  }

  // 4. Mode Area update (KHÔNG reload YouTube iframe khi chỉ có tin nhắn mới!)
  const modeHost = $('lcRmModeHost');
  const ytMatch = (r.watchUrl || '').match(/(?:v=|youtu\.be\/|embed\/|shorts\/)([A-Za-z0-9_-]{6,})/);
  const ytId = ytMatch ? ytMatch[1] : '';
  const modeKey = roomMode === 'watch'
    ? `watch:${ytId}:${isHost}`
    : (roomMode === 'game' ? `game:${!!mySeat}` : `aud:${r.showAudienceBar !== false}:${underMicList.join(',')}`);

  if (modeHost.dataset.modeKey !== modeKey) {
    modeHost.dataset.modeKey = modeKey;
    modeHost.replaceChildren();
    if (roomMode !== 'watch') destroyLcYtPlayer();

    if (roomMode === 'watch') {
      const wBox = el('div', 'mx-3 sm:mx-4 mb-2 p-2 sm:p-2.5 rounded-2xl bg-black/45 border border-white/15 space-y-2');
      const vid = el('div', 'w-full h-48 sm:h-72 md:h-80 rounded-xl overflow-hidden bg-black flex items-center justify-center relative');
      if (ytId) {
        const pDiv = el('div', 'w-full h-full'); pDiv.id = 'lcYtPlayerDiv';
        vid.append(pDiv);
        setTimeout(() => initLcYtPlayer(rid, ytId, isHost, r.watchSync), 20);
      } else {
        vid.innerHTML = `<div class="text-xs text-white/65 text-center p-4">${isHost ? '🎬 Dán link YouTube bên dưới để cả phòng cùng xem rộng full khung!' : '🎬 Đang chờ Admin phòng mở video YouTube...'}</div>`;
      }
      wBox.append(vid);

      if (isHost) {
        const ctrlRow = el('div', 'flex flex-wrap items-center gap-1.5 text-[11px] font-bold');
        const sendSync = (st, delta = 0) => {
          if (!_lcYtPlayer?.getCurrentTime) return;
          const nt = Math.max(0, (_lcYtPlayer.getCurrentTime() || 0) + delta);
          if (delta) _lcYtPlayer.seekTo?.(nt, true);
          if (st === 'playing') _lcYtPlayer.playVideo?.();
          if (st === 'paused') _lcYtPlayer.pauseVideo?.();
          _lcYtLastAdminTime = nt;
          root.child(`litchat/rooms/${rid}/watchSync`).set({ videoId: ytId, state: st, time: nt, updatedAt: TS, by: me.uid }).catch(() => {});
        };
        if (ytId) {
          const bBack = el('button', 'px-2.5 py-1.5 rounded-lg bg-white/10 hover:bg-white/20', '⏪ -10s'); bBack.onclick = () => sendSync('playing', -10);
          const bPlay = el('button', 'px-2.5 py-1.5 rounded-lg bg-emerald-600/80 hover:bg-emerald-500', '▶️ Phát'); bPlay.onclick = () => sendSync('playing');
          const bPause = el('button', 'px-2.5 py-1.5 rounded-lg bg-amber-600/80 hover:bg-amber-500', '⏸️ Dừng'); bPause.onclick = () => sendSync('paused');
          const bFwd = el('button', 'px-2.5 py-1.5 rounded-lg bg-white/10 hover:bg-white/20', '⏩ +10s'); bFwd.onclick = () => sendSync('playing', 10);
          ctrlRow.append(bBack, bPlay, bPause, bFwd);
        }
        const uForm = el('form', 'flex-1 min-w-[180px] flex gap-1.5');
        const uIn = el('input', 'flex-1 bg-white/10 border border-white/15 rounded-full px-3 py-1.5 text-xs outline-none');
        uIn.placeholder = 'Dán link YouTube...'; uIn.value = r.watchUrl || '';
        const uBtn = el('button', 'px-3.5 py-1.5 rounded-full bg-violet-600 text-white text-xs font-bold shrink-0', 'Phát');
        uForm.onsubmit = async e => {
          e.preventDefault();
          const url = uIn.value.trim();
          const m = url.match(/(?:v=|youtu\.be\/|embed\/|shorts\/)([A-Za-z0-9_-]{6,})/);
          await root.child(`litchat/rooms/${rid}`).update({ watchUrl: url, watchSync: m ? { videoId: m[1], state: 'playing', time: 0, updatedAt: TS, by: me.uid } : null });
        };
        uForm.append(uIn, uBtn); ctrlRow.append(uForm);
        wBox.append(ctrlRow);
      } else if (ytId) {
        const memRow = el('div', 'flex items-center justify-between text-[11px] text-white/75 px-1');
        memRow.append(el('span', '', '🎬 Đang đồng bộ Phát / Dừng / Tua theo Admin'));
        const unmuteB = el('button', 'px-2.5 py-1 rounded-lg bg-white/15 hover:bg-white/25 font-bold text-white', '🔊 Bật tiếng');
        unmuteB.onclick = () => { _lcYtPlayer?.unMute?.(); _lcYtPlayer?.playVideo?.(); };
        memRow.append(unmuteB); wBox.append(memRow);
      }
      modeHost.append(wBox);
    } else if (roomMode === 'game') {
      const gs = r.gameState || { title: '🎲 Admin đã mở Mini-game! Lên ghế để tham gia nhé!' };
      const gBox = el('div', 'mx-3.5 mb-2 p-3 rounded-2xl bg-black/40 border border-violet-400/30 text-center space-y-2');
      const gTitle = el('div', 'text-xs font-bold text-violet-200', gs.title); gTitle.id = 'lcGameTitle';
      const btns = el('div', `flex flex-wrap justify-center gap-2 text-[11px] font-bold ${!mySeat ? 'opacity-50' : ''}`);
      const setG = (topTitle, chatText) => {
        const seatedNow = Object.values(lcRooms[rid]?.seats || {}).some(s => s && s.uid === me.uid);
        if (!seatedNow) return showToast('🎧 Dưới ghế không chơi được! Hãy bấm vào ghế "Lên Mic" để chơi.', 'amber');
        const myAlias = getLcProfile(me.uid).alias;
        root.child(`litchat/rooms/${rid}/gameState`).set({ title: topTitle(myAlias), by: myAlias, at: TS }).catch(() => {});
        root.child(`litchat/rooms/${rid}/messages`).push({ uid: me.uid, text: chatText, at: TS }).catch(() => {});
      };
      const b1 = el('button', 'px-3 py-1.5 rounded-xl bg-sky-600 hover:bg-sky-500', '💬 Thật');
      b1.onclick = async () => {
        let q = LC_TRUTHS[Math.floor(Math.random() * LC_TRUTHS.length)];
        if (checkAiCooldown(4000)) { try { const r = await callAiApi({ action: 'generate', kind: 'truth' }); if (r.text) q = r.text; } catch (_) {} }
        setG(a => `💬 ${a} chọn THẬT: ${q}`, `💬 THẬT: ${q}`);
      };
      const b2 = el('button', 'px-3 py-1.5 rounded-xl bg-rose-600 hover:bg-rose-500', '🔥 Thách');
      b2.onclick = async () => {
        let d = LC_DARES[Math.floor(Math.random() * LC_DARES.length)];
        if (checkAiCooldown(4000)) { try { const r = await callAiApi({ action: 'generate', kind: 'dare' }); if (r.text) d = r.text; } catch (_) {} }
        setG(a => `🔥 ${a} chọn THÁCH: ${d}`, `🔥 THÁCH: ${d}`);
      };
      const b3 = el('button', 'px-3 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-500', '🎲 Xúc xắc');
      b3.onclick = () => { const n = 1 + Math.floor(Math.random() * 6); setG(a => `🎲 ${a} tung được ${n} điểm!`, `🎲 Tung xúc xắc được ${n} điểm!`); };
      const b4 = el('button', 'px-3 py-1.5 rounded-xl bg-amber-600 hover:bg-amber-500', '✌️ Oẳn tù tì');
      b4.onclick = () => { const rps = ['✌️ Kéo', '✊ Búa', '🖐️ Bao'][Math.floor(Math.random() * 3)]; setG(a => `🎮 ${a} ra ${rps}!`, `Ra ${rps}!`); };
      const b5 = el('button', 'px-3 py-1.5 rounded-xl bg-violet-600 hover:bg-violet-500', '🎰 Quay số');
      b5.onclick = () => { const s = 1 + Math.floor(Math.random() * 10); setG(a => `🎰 ${a} quay trúng số ${s}!`, `🎰 Quay trúng số ${s}!`); };
      btns.append(b1, b2, b3, b4, b5);
      gBox.append(gTitle, btns);
      modeHost.append(gBox);
    } else if (r.showAudienceBar !== false && underMicList.length) {
      const aud = el('div', 'mx-3.5 mb-1.5 px-3 py-2 rounded-2xl bg-black/30 border border-white/10 flex items-center justify-between gap-2');
      const avRow = el('div', 'flex items-center gap-2 overflow-x-auto no-scrollbar');
      avRow.append(el('span', 'text-[11px] text-white/60 font-semibold shrink-0', `Dưới mic (${underMicList.length}):`));
      underMicList.forEach(u => {
        const chip = el('div', 'flex items-center gap-1.5 px-2 py-0.5 rounded-full bg-white/10 text-[11px] shrink-0');
        const rb = makeLcRoleBadge(getLcRole(r, u), true);
        chip.append(makeLcAvatar(u, 'w-5 h-5 text-[10px]', false));
        if (rb) chip.append(rb);
        chip.append(el('span', '', getLcProfile(u).alias));
        avRow.append(chip);
      });
      aud.append(avRow);
      if (isHost) {
        const cls = el('button', 'text-white/55 hover:text-white text-[11px] shrink-0 px-1', '✕');
        cls.onclick = () => root.child(`litchat/rooms/${rid}/showAudienceBar`).set(false);
        aud.append(cls);
      }
      modeHost.append(aud);
    }
  } else if (roomMode === 'watch') {
    syncLcYtFromRoom(r);
  } else if (roomMode === 'game' && $('lcGameTitle')) {
    $('lcGameTitle').textContent = r.gameState?.title || '🎲 Admin đã mở Mini-game! Lên ghế để tham gia nhé!';
  }

  // 5. Lời chào tự động (cập nhật khi text đổi)
  const greetSig = `${r.greeting || ''}|${isHost}`;
  if (sigs.greet !== greetSig) {
    sigs.greet = greetSig;
    const gEl = $('lcRmGreet');
    gEl.className = `p-2.5 rounded-2xl bg-black/30 border border-white/10 text-xs space-y-1 ${isHost ? 'cursor-pointer hover:bg-black/40' : ''}`;
    gEl.innerHTML = `
      <div class="font-bold text-purple-300 flex items-center justify-between">
        <span><i class="fas fa-flag mr-1.5 text-purple-400"></i>Lời chào tự động của Admin</span>
        ${isHost ? '<span class="text-[11px] text-white/70"><i class="fas fa-edit mr-1"></i>Tùy chỉnh</span>' : ''}
      </div>
      <div class="text-white/80 leading-relaxed">${lcEsc(r.greeting || 'Chào mừng {name} đến với phòng nói chuyện!')}</div>`;
    gEl.onclick = isHost ? async () => {
      const g = await webPrompt('Tùy chỉnh lời chào tự động (dùng {name} để tự @tên):', r.greeting || 'Chào mừng {name} đến với phòng nói chuyện!');
      if (g != null) root.child(`litchat/rooms/${rid}/greeting`).set(g);
    } : null;
  }

  // 6. Chỉ nối thêm tin nhắn mới (KHÔNG xóa chatBox cũ -> 0% giật!)
  const chatBox = $('lcRmChatBox'), msgList = $('lcRmMsgList');
  const preIds = _lcPreJoinMsgIds[rid], rendered = wrap._lcRenderedMids;
  const nearBottom = chatBox.scrollHeight - chatBox.scrollTop - chatBox.clientHeight < 90;
  let addedAny = false;

  Object.entries(r.messages || {}).filter(([mid]) => (!preIds || !preIds.has(mid)) && !rendered.has(mid)).slice(-50).forEach(([mid, m]) => {
    rendered.add(mid); addedAny = true;
    if (m.sysJoin) {
      const pill = el('div', 'px-3.5 py-2 rounded-2xl bg-black/45 border border-white/10 text-xs font-bold text-white/95 w-fit max-w-full flex items-center gap-1.5');
      const rb = makeLcRoleBadge(m.role || getLcRole(r, m.uid), true);
      pill.append(el('span', '', '🎀'));
      if (rb) pill.append(rb);
      pill.append(el('span', 'text-sky-200', m.alias || getLcProfile(m.uid).alias), el('span', 'text-white/85 font-semibold', 'đang vào!'));
      msgList.append(pill);
      return;
    }
    if (m.sys) {
      msgList.append(el('div', 'px-3 py-1.5 rounded-xl bg-white/[0.08] text-[11.5px] text-sky-300 font-semibold w-fit max-w-full', m.text));
      return;
    }
    const p = getLcProfile(m.uid), role = getLcRole(r, m.uid);
    const row = el('div', 'flex items-start gap-2.5 max-w-[92%]');
    row.append(makeLcAvatar(m.uid, 'w-8 h-8 text-sm mt-0.5', false));
    const col = el('div', 'min-w-0 space-y-1');
    const nameRow = el('div', 'flex items-center gap-1.5 flex-wrap');
    const badge = makeLcRoleBadge(role);
    if (badge) nameRow.append(badge);
    nameRow.append(el('span', `text-xs font-bold ${role === 'admin' ? 'text-purple-300' : (role === 'deputy' ? 'text-emerald-300' : 'text-white/85')}`, p.alias));

    const bub = el('div', `px-3.5 py-2 rounded-2xl rounded-tl-sm text-xs sm:text-[13px] w-fit max-w-full break-words leading-relaxed ${m.autoWelcome ? 'bg-black/50 border border-purple-400/35' : 'bg-black/40 border border-white/10'}`);
    const rawTxt = String(m.text || '');
    if (m.mention && rawTxt.includes(m.mention)) {
      const parts = rawTxt.split(m.mention);
      parts.forEach((pt, idx) => {
        if (pt) bub.append(document.createTextNode(pt));
        if (idx < parts.length - 1) bub.append(el('span', 'inline-block bg-[#1877F2] text-white font-bold px-2.5 py-0.5 rounded-full text-[11.5px] mx-0.5 shadow-sm', m.mention));
      });
    } else {
      bub.append(document.createTextNode(rawTxt));
    }
    col.append(nameRow, bub); row.append(col);
    msgList.append(row);
  });
  while (msgList.children.length > 80) msgList.firstChild.remove();
  if (addedAny && nearBottom) setTimeout(() => { chatBox.scrollTop = chatBox.scrollHeight; }, 10);

  // 7. Thanh điều khiển dưới cùng (chỉ cập nhật trạng thái)
  const spkB = $('lcRmSpk');
  spkB.className = `w-9 h-9 rounded-full flex items-center justify-center text-sm shrink-0 ${lcRoomSpeakerMute ? 'bg-red-500/25 text-red-400' : 'bg-white/10 text-white'}`;
  spkB.innerHTML = `<i class="fas ${lcRoomSpeakerMute ? 'fa-volume-mute' : 'fa-volume-up'}"></i>`;
  spkB.onclick = () => {
    lcRoomSpeakerMute = !lcRoomSpeakerMute;
    document.querySelectorAll('#lcAudioPool audio').forEach(a => a.muted = lcRoomSpeakerMute);
    renderLcGroupRoom(wrap, rid);
  };

  const micB = $('lcRmMic');
  const myMuted = !mySeat || mySeat[1].muted || !!r.seatMuted?.[mySeat[0]];
  micB.className = `w-9 h-9 rounded-full flex items-center justify-center text-sm shrink-0 ${!mySeat ? 'bg-white/5 text-white/30 cursor-not-allowed' : (myMuted ? 'bg-red-500/25 text-red-400' : 'bg-emerald-500 text-white shadow')}`;
  micB.innerHTML = `<i class="fas ${myMuted ? 'fa-microphone-slash' : 'fa-microphone'}"></i>`;
  micB.onclick = async () => {
    if (!mySeat) return showToast('🎧 Bạn đang ở dưới mic (chỉ nghe)! Bấm vào ghế "Lên Mic" để bật mic.', 'amber');
    const wantUnmute = !!mySeat[1].muted;
    if (wantUnmute && r.seatMuted?.[mySeat[0]]) return showToast('🔇 Ghế này đang bị Admin/Phó phòng tắt mic!', 'amber');
    if (wantUnmute && !lcLocalVoiceStream) {
      const ok = await acquireLcLocalMic();
      if (!ok) return;
      syncLcRoomAudioMesh(rid);
    }
    if (lcLocalVoiceStream) lcLocalVoiceStream.getAudioTracks().forEach(t => t.enabled = wantUnmute);
    await root.child(`litchat/rooms/${rid}/seats/${mySeat[0]}/muted`).set(!wantUnmute);
  };

  const chatLocked = !!r.chatLocked && !canMod;
  const cInp = $('lcRoomChatInp');
  cInp.placeholder = chatLocked ? 'Admin đã tắt trò chuyện' : 'Nhập tin nhắn...';
  cInp.disabled = chatLocked;
  $('lcRmModeBtn').classList.toggle('hidden', !isHost);

  // 8. Kiểm tra lời mời lên mic từ Admin / Phó phòng
  const inv = r.invites?.[me.uid];
  if (inv && !mySeat && !$('lcSeatInvModal')) {
    openLcReceiveSeatInviteModal(rid, inv);
  }
}

/* ================== THAO TÁC GHẾ NGỒI (LITCHAT CHUẨN) ================== */
async function sitOnLcSeat(rid, seatIdx, allowUnmuted = true) {
  const r = lcRooms[rid]; if (!r) return;
  const mySeat = Object.entries(r.seats || {}).find(([, s]) => s && s.uid === me.uid);
  const wasSeated = !!mySeat;
  if (mySeat) {
    const prevRef = root.child(`litchat/rooms/${rid}/seats/${mySeat[0]}`);
    prevRef.onDisconnect().cancel().catch(() => {});
    await prevRef.remove();
  }
  const micOk = allowUnmuted ? await acquireLcLocalMic() : false;
  const seatRef = root.child(`litchat/rooms/${rid}/seats/${seatIdx}`);
  seatRef.onDisconnect().remove().catch(() => {});
  await seatRef.set({ uid: me.uid, muted: !micOk });
  if (!wasSeated) {
    await root.child(`litchat/rooms/${rid}/messages`).push({ uid: me.uid, sys: true, text: `${getLcProfile(me.uid).alias} đang ở trên mic.`, at: TS }).catch(() => {});
  }
  syncLcRoomAudioMesh(rid);
}

function openLcMySeatSheet(rid, seatIdx, seatData) {
  $('lcMySeatSheet')?.remove();
  const ov = el('div', 'fixed inset-0 z-[115] bg-black/75 backdrop-blur-sm flex items-end sm:items-center justify-center p-0 sm:p-4');
  ov.id = 'lcMySeatSheet';
  const sheet = el('div', 'glass-card w-full max-w-sm rounded-b-none sm:rounded-2xl p-4 space-y-2');
  sheet.innerHTML = `<div class="w-10 h-1 rounded-full bg-white/25 mx-auto mb-1"></div>`;
  const mk = (ic, txt, cls, fn) => {
    const b = el('button', `w-full flex items-center gap-3 p-3.5 rounded-xl hover:bg-white/10 text-left font-bold text-sm ${cls}`);
    b.type = 'button'; b.innerHTML = `<i class="fas ${ic} w-5 text-center"></i><span>${txt}</span>`;
    b.onclick = () => { ov.remove(); fn(); }; return b;
  };
  sheet.append(
    mk(seatData.muted ? 'fa-microphone' : 'fa-microphone-slash', seatData.muted ? 'Bật mic của tôi' : 'Tắt mic của tôi', '', () => $('lcRmMic')?.click()),
    mk('fa-arrow-down', 'Xuống dưới mic (Chỉ nghe)', 'text-amber-300', async () => {
      const sr = root.child(`litchat/rooms/${rid}/seats/${seatIdx}`);
      sr.onDisconnect().cancel().catch(() => {});
      await sr.remove();
      stopLcLocalMicOnly(); syncLcRoomAudioMesh(rid);
    }),
    mk('fa-times', 'Hủy', 'text-gray-400 justify-center mt-1 bg-white/5', () => {})
  );
  ov.append(sheet); document.body.append(ov);
  ov.onclick = e => { if (e.target === ov) ov.remove(); };
}

function openLcSwitchSeatSheet(rid, seatIdx, allowUnmuted) {
  $('lcSwitchSeatSheet')?.remove();
  const ov = el('div', 'fixed inset-0 z-[115] bg-black/75 backdrop-blur-sm flex items-end sm:items-center justify-center p-0 sm:p-4');
  ov.id = 'lcSwitchSeatSheet';
  const sheet = el('div', 'glass-card w-full max-w-sm rounded-b-none sm:rounded-2xl p-4 space-y-2');
  sheet.innerHTML = `<div class="w-10 h-1 rounded-full bg-white/25 mx-auto mb-1"></div>`;
  const b1 = el('button', 'w-full flex items-center gap-3 p-3.5 rounded-xl hover:bg-white/10 text-left font-bold text-sm');
  b1.innerHTML = '<i class="fas fa-hand-paper w-5 text-center"></i><span>Cầm mic này</span>';
  b1.onclick = () => { ov.remove(); sitOnLcSeat(rid, seatIdx, allowUnmuted); };
  const b2 = el('button', 'w-full py-3 rounded-xl bg-white/5 font-bold text-sm text-gray-300', 'Hủy');
  b2.onclick = () => ov.remove();
  sheet.append(b1, b2); ov.append(sheet); document.body.append(ov);
  ov.onclick = e => { if (e.target === ov) ov.remove(); };
}

function openLcEmptySeatSheet(rid, seatIdx) {
  const r = lcRooms[rid]; if (!r) return;
  const isLocked = !!r.lockedSeats?.[seatIdx], isMuted = !!r.seatMuted?.[seatIdx];
  $('lcEmptySeatSheet')?.remove();
  const ov = el('div', 'fixed inset-0 z-[115] bg-black/75 backdrop-blur-sm flex items-end sm:items-center justify-center p-0 sm:p-4');
  ov.id = 'lcEmptySeatSheet';
  const sheet = el('div', 'glass-card w-full max-w-sm rounded-b-none sm:rounded-2xl p-4 space-y-1.5');
  sheet.innerHTML = `<div class="w-10 h-1 rounded-full bg-white/25 mx-auto mb-2"></div>`;
  const mk = (ic, txt, cls, fn) => {
    const b = el('button', `w-full flex items-center gap-3.5 p-3.5 rounded-xl hover:bg-white/10 text-left font-bold text-sm ${cls}`);
    b.type = 'button'; b.innerHTML = `<i class="fas ${ic} w-5 text-center text-base"></i><span>${txt}</span>`;
    b.onclick = () => { ov.remove(); fn(); }; return b;
  };
  sheet.append(
    mk('fa-hand-paper', 'Cầm mic này', '', () => sitOnLcSeat(rid, seatIdx, !isMuted)),
    mk('fa-user-plus', 'Lời mời lên mic', '', () => openLcInviteToSeatModal(rid, seatIdx)),
    mk(isMuted ? 'fa-microphone' : 'fa-microphone-slash', isMuted ? 'Mở mic này' : 'Tắt mic này', isMuted ? 'text-emerald-300' : '', () => root.child(`litchat/rooms/${rid}/seatMuted/${seatIdx}`).set(isMuted ? null : true)),
    mk(isLocked ? 'fa-unlock' : 'fa-lock', isLocked ? 'Mở khóa mic này' : 'Khóa mic này', isLocked ? 'text-emerald-300' : 'text-amber-300', () => root.child(`litchat/rooms/${rid}/lockedSeats/${seatIdx}`).set(isLocked ? null : true)),
    (() => { const c = el('button', 'w-full py-3 mt-1 rounded-full bg-white/10 hover:bg-white/15 font-bold text-sm', 'Hủy'); c.onclick = () => ov.remove(); return c; })()
  );
  ov.append(sheet); document.body.append(ov);
  ov.onclick = e => { if (e.target === ov) ov.remove(); };
}

function openLcInviteToSeatModal(rid, seatIdx) {
  const r = lcRooms[rid]; if (!r) return;
  const seated = new Set(Object.values(r.seats || {}).filter(Boolean).map(s => s.uid));
  const listeners = Object.keys(r.members || {}).filter(u => !seated.has(u) && u !== me.uid);
  $('lcInvSeatModal')?.remove();
  const ov = el('div', 'fixed inset-0 z-[115] bg-black/75 backdrop-blur-sm flex items-end sm:items-center justify-center p-0 sm:p-4');
  ov.id = 'lcInvSeatModal';
  const sheet = el('div', 'glass-card w-full max-w-md rounded-b-none sm:rounded-2xl p-4 space-y-3 max-h-[65vh] flex flex-col');
  sheet.innerHTML = `<div class="w-10 h-1 rounded-full bg-white/25 mx-auto"></div><h3 class="font-extrabold text-base">Mời lên Ghế ${seatIdx + 1}</h3><div id="lcisBody" class="space-y-2 overflow-y-auto flex-1"></div>`;
  ov.append(sheet); document.body.append(ov);
  const body = $('lcisBody');
  if (!listeners.length) body.append(el('div', 'text-xs text-gray-400 text-center py-8', 'Hiện không có người nào đang ở dưới mic.'));
  listeners.forEach(u => {
    const p = getLcProfile(u), row = el('div', 'flex items-center justify-between p-2.5 rounded-xl bg-[#242526]');
    const l = el('div', 'flex items-center gap-2.5'); l.append(makeLcAvatar(u, 'w-9 h-9 text-base', false), el('span', 'text-sm font-bold', p.alias));
    const b = el('button', 'px-3.5 py-1.5 rounded-full bg-violet-600 text-white text-xs font-bold', 'Mời lên');
    b.onclick = async () => {
      await root.child(`litchat/rooms/${rid}/invites/${u}`).set({ seatIdx, byName: getLcProfile(me.uid).alias, at: TS });
      ov.remove(); showToast(`Đã gửi lời mời lên mic tới ${p.alias}`, 'emerald');
    };
    row.append(l, b); body.append(row);
  });
  ov.onclick = e => { if (e.target === ov) ov.remove(); };
}

function openLcReceiveSeatInviteModal(rid, inv) {
  $('lcSeatInvModal')?.remove();
  const ov = el('div', 'fixed inset-0 z-[118] bg-black/75 backdrop-blur-sm flex items-center justify-center p-4');
  ov.id = 'lcSeatInvModal';
  ov.innerHTML = `<div class="glass-card w-full max-w-xs p-5 text-center space-y-4 shadow-2xl"><div class="text-3xl">🎙️</div><h3 class="font-extrabold text-base">Lời mời lên mic</h3><p class="text-xs text-gray-300"><b>${lcEsc(inv.byName || 'Quản trị phòng')}</b> mời bạn lên nói chuyện ở <b>Ghế ${(inv.seatIdx || 0) + 1}</b>.</p><div class="grid grid-cols-2 gap-2"><button type="button" id="lcsiNo" class="py-2.5 rounded-xl bg-[#242526] text-xs font-bold">Từ chối</button><button type="button" id="lcsiOk" class="py-2.5 rounded-xl bg-violet-600 text-white text-xs font-bold">Lên Mic ngay</button></div></div>`;
  document.body.append(ov);
  $('lcsiNo').onclick = () => { root.child(`litchat/rooms/${rid}/invites/${me.uid}`).remove(); ov.remove(); };
  $('lcsiOk').onclick = async () => {
    await root.child(`litchat/rooms/${rid}/invites/${me.uid}`).remove();
    ov.remove();
    await sitOnLcSeat(rid, inv.seatIdx || 0, true);
  };
}

function openLcOccupiedSeatSheet(rid, seatIdx, targetUid, alias, isMuted) {
  const r = lcRooms[rid]; if (!r) return;
  const isHost = r.hostUid === me.uid, isDep = !!r.deputies?.[targetUid];
  $('lcSeatSheet')?.remove();
  const ov = el('div', 'fixed inset-0 z-[115] bg-black/75 backdrop-blur-sm flex items-end sm:items-center justify-center p-0 sm:p-4');
  ov.id = 'lcSeatSheet';
  const sheet = el('div', 'glass-card w-full max-w-sm rounded-b-none sm:rounded-2xl p-4 space-y-2');
  sheet.innerHTML = `<div class="w-10 h-1 rounded-full bg-white/25 mx-auto"></div><div class="text-center font-extrabold text-base pb-1">${lcEsc(alias)} · Ghế ${seatIdx + 1}</div>`;
  const mk = (ic, txt, cls, fn) => {
    const b = el('button', `w-full flex items-center gap-3 p-3 rounded-xl hover:bg-white/10 text-left font-bold text-xs sm:text-sm ${cls}`);
    b.type = 'button'; b.innerHTML = `<i class="fas ${ic} w-5 text-center"></i><span>${txt}</span>`;
    b.onclick = () => { ov.remove(); fn(); }; return b;
  };
  if (isHost) {
    sheet.append(mk('fa-flag', isDep ? 'Gỡ quyền Phó phòng (Cờ xanh)' : 'Ủy quyền Phó phòng (Cờ xanh)', isDep ? 'text-amber-300' : 'text-emerald-300', () => toggleLcDeputy(rid, targetUid, alias)));
  }
  sheet.append(
    mk(isMuted ? 'fa-microphone' : 'fa-microphone-slash', isMuted ? 'Bật mic người này' : 'Tắt mic người này', '', () => root.child(`litchat/rooms/${rid}/seats/${seatIdx}/muted`).set(!isMuted)),
    mk('fa-arrow-down', 'Mời xuống dưới mic', 'text-amber-300', () => root.child(`litchat/rooms/${rid}/seats/${seatIdx}`).remove()),
    mk('fa-ban', 'Mời ra khỏi phòng (Danh sách đen)', 'text-red-400', async () => {
      await root.child(`litchat/rooms/${rid}/banned/${targetUid}`).set(true);
      await root.child(`litchat/rooms/${rid}/seats/${seatIdx}`).remove();
      await root.child(`litchat/rooms/${rid}/deputies/${targetUid}`).remove();
      await root.child(`litchat/rooms/${rid}/members/${targetUid}`).remove();
      await root.child(`litchat/rooms/${rid}/messages`).push({ uid: me.uid, sys: true, text: `🚫 ${alias} đã bị mời ra khỏi phòng (Danh sách đen).`, at: TS }).catch(() => {});
    }),
    (() => { const c = el('button', 'w-full py-2.5 mt-1 rounded-full bg-white/10 font-bold text-xs sm:text-sm', 'Hủy'); c.onclick = () => ov.remove(); return c; })()
  );
  ov.append(sheet); document.body.append(ov);
  ov.onclick = e => { if (e.target === ov) ov.remove(); };
}

async function toggleLcDeputy(rid, targetUid, alias) {
  const r = lcRooms[rid]; if (!r || r.hostUid !== me.uid) return;
  const isDep = !!r.deputies?.[targetUid];
  await root.child(`litchat/rooms/${rid}/deputies/${targetUid}`).set(isDep ? null : true).catch(fail);
  await root.child(`litchat/rooms/${rid}/messages`).push({
    uid: me.uid, sys: true,
    text: isDep ? `Admin đã gỡ quyền Phó phòng của ${alias}.` : `🏳️ Admin đã ủy quyền Phó phòng (Cờ xanh) cho ${alias}!`,
    at: TS
  }).catch(() => {});
  showToast(isDep ? `Đã gỡ Phó phòng của ${alias}` : `Đã cấp Cờ xanh Phó phòng cho ${alias}`, 'emerald');
}

function openLcRoomOptionsMenu(anchor, rid) {
  const r = lcRooms[rid]; if (!r) return;
  const isHost = r.hostUid === me.uid, isDep = !!r.deputies?.[me.uid];
  document.querySelectorAll('.chat-menu').forEach(x => x.remove());
  const menu = el('div', 'chat-menu'); menu.style.zIndex = '130';
  const items = [
    { icon: 'fa-user-plus', label: 'Mời bạn bè', onClick: () => openLcInviteModal(rid) },
    ...(isHost ? [
      { icon: 'fa-th-large', label: 'Chế độ phòng (10 ghế / 8 ghế / Xem chung)', onClick: () => openLcRoomModeModal(rid) },
      { icon: 'fa-magic', label: 'Trang trí phông nền', onClick: () => openLcDecorModal(rid) },
      { icon: r.pass ? 'fa-unlock' : 'fa-lock', label: r.pass ? 'Mở khóa phòng (Đổi PIN)' : 'Khóa phòng (Đặt PIN 4 số)', onClick: () => openLcLockModal(rid) },
      { icon: 'fa-comment-slash', label: r.chatLocked ? 'Mở trò chuyện' : 'Chặn trò chuyện', onClick: () => root.child(`litchat/rooms/${rid}/chatLocked`).set(!r.chatLocked || null) },
      { icon: 'fa-couch', label: r.showAudienceBar === false ? 'Mở thanh dưới mic' : 'Đóng thanh dưới mic', onClick: () => root.child(`litchat/rooms/${rid}/showAudienceBar`).set(r.showAudienceBar === false ? true : false) }
    ] : []),
    ...(!isHost && isDep ? [
      { icon: 'fa-comment-slash', label: r.chatLocked ? 'Mở trò chuyện' : 'Chặn trò chuyện', onClick: () => root.child(`litchat/rooms/${rid}/chatLocked`).set(!r.chatLocked || null) }
    ] : []),
    { icon: 'fa-compress-alt', label: 'Thu nhỏ phòng (Treo ở góc)', onClick: () => minimizeLcRoom(rid) },
    { sep: true },
    { icon: 'fa-sign-out-alt', label: 'Thoát phòng', danger: true, onClick: () => leaveLcRoom(rid) }
  ];
  items.forEach(it => {
    if (it.sep) { menu.append(el('div', 'chat-menu-sep')); return; }
    const b = el('button', `chat-menu-item ${it.danger ? 'danger' : ''}`);
    b.append(el('i', `fas ${it.icon}`), el('span', '', it.label));
    b.onclick = () => { menu.remove(); it.onClick(); };
    menu.append(b);
  });
  positionMenu(menu, anchor.getBoundingClientRect(), false);
  setTimeout(() => document.addEventListener('click', function h(e) { if (!menu.contains(e.target)) { menu.remove(); document.removeEventListener('click', h); } }), 40);
}

function openLcRoomModeModal(rid) {
  const r = lcRooms[rid]; if (!r || r.hostUid !== me.uid) return showToast('Chỉ Admin phòng mới được đổi chế độ phòng!', 'amber');
  const curMode = r.mode || 'voice';
  $('lcModeModal')?.remove();
  const ov = el('div', 'fixed inset-0 z-[115] bg-black/75 backdrop-blur-sm flex items-end sm:items-center justify-center p-0 sm:p-4');
  ov.id = 'lcModeModal';
  const sheet = el('div', 'glass-card w-full max-w-md rounded-b-none sm:rounded-2xl p-5 space-y-4');
  sheet.innerHTML = `<div class="w-10 h-1 rounded-full bg-white/25 mx-auto"></div><div class="text-center"><h3 class="font-extrabold text-lg">Chế độ phòng (Admin)</h3><p class="text-xs text-gray-400">Mọi thành viên trong phòng sẽ tự động đồng bộ theo chế độ bạn chọn</p></div><div class="grid grid-cols-2 gap-2.5 text-xs font-bold" id="lcmGrid"></div>`;
  ov.append(sheet); document.body.append(ov);
  [
    ['voice', 10, '🪑 Chế độ 1 (10 ghế)', '2 hàng × 5 ghế nói chuyện'],
    ['voice', 8, '🪑 Chế độ 2 (8 ghế)', '2 hàng × 4 ghế rộng rãi'],
    ['watch', r.seatCount || 10, '🎬 Xem chung YouTube', 'Cả phòng cùng xem đồng bộ'],
    ['game', r.seatCount || 10, '🎮 Mini-game phòng', 'Thật hay Thách · Tung Xúc Xắc']
  ].forEach(([mode, seats, title, sub]) => {
    const on = curMode === mode && (mode !== 'voice' || (r.seatCount || 10) === seats);
    const b = el('button', `p-3.5 rounded-2xl border text-left space-y-1 ${on ? 'bg-violet-600/25 border-violet-500' : 'bg-[#242526] border-white/10 hover:bg-white/5'}`);
    b.innerHTML = `<div class="text-sm">${title}</div><div class="text-[11px] font-normal text-gray-400">${sub}</div>`;
    b.onclick = async () => {
      await root.child(`litchat/rooms/${rid}`).update({ mode, seatCount: seats }).catch(fail);
      await root.child(`litchat/rooms/${rid}/messages`).push({ uid: me.uid, sys: true, text: `🏳️ Admin đã chuyển phòng sang: ${title}`, at: TS }).catch(() => {});
      ov.remove(); renderLitChatPage();
    };
    $('lcmGrid').append(b);
  });
  ov.onclick = e => { if (e.target === ov) ov.remove(); };
}

function openLcDecorModal(rid) {
  const r = lcRooms[rid]; if (!r || r.hostUid !== me.uid) return;
  $('lcDecorModal')?.remove();
  const ov = el('div', 'fixed inset-0 z-[115] bg-black/75 backdrop-blur-sm flex items-end sm:items-center justify-center p-0 sm:p-4');
  ov.id = 'lcDecorModal';
  const sheet = el('div', 'glass-card w-full max-w-md rounded-b-none sm:rounded-2xl p-5 space-y-4');
  sheet.innerHTML = `<div class="w-10 h-1 rounded-full bg-white/25 mx-auto"></div><h3 class="font-extrabold text-base">Trang trí phông nền phòng</h3><div class="grid grid-cols-3 gap-2.5" id="lcdGrid"></div>`;
  ov.append(sheet); document.body.append(ov);
  LC_ROOM_BGS.forEach(bg => {
    const on = (r.roomBg || 'default') === bg.id;
    const b = el('button', `h-24 rounded-2xl p-2 flex items-end justify-center text-[11px] font-bold text-white border-2 ${on ? 'border-violet-400' : 'border-white/10'}`, bg.name);
    b.style.background = bg.css;
    b.onclick = async () => { await root.child(`litchat/rooms/${rid}/roomBg`).set(bg.id); ov.remove(); };
    $('lcdGrid').append(b);
  });
  ov.onclick = e => { if (e.target === ov) ov.remove(); };
}

function openLcLockModal(rid) {
  const r = lcRooms[rid]; if (!r || r.hostUid !== me.uid) return;
  $('lcLockModal')?.remove();
  const ov = el('div', 'fixed inset-0 z-[115] bg-black/80 backdrop-blur-sm flex items-center justify-center p-4');
  ov.id = 'lcLockModal';
  const card = el('div', 'glass-card w-full max-w-xs p-5 text-center space-y-4');
  card.innerHTML = `
    <div class="flex justify-end"><button type="button" id="lclClose" class="text-gray-400 text-sm">✕</button></div>
    <h3 class="font-extrabold text-lg">Tình Trạng Phòng: ${r.pass ? 'Riêng tư' : 'Công khai'}</h3>
    <div class="text-xs text-gray-400">${r.pass ? 'Mật khẩu hiện tại (4 số)' : 'Đặt mật khẩu 4 số để khóa phòng'}</div>
    <input id="lclPin" maxlength="4" inputmode="numeric" value="${lcEsc(r.pass || '')}" placeholder="2006" class="w-40 mx-auto text-center tracking-[0.5em] font-extrabold text-2xl bg-[#242526] border border-white/15 rounded-2xl py-2.5 outline-none focus:border-violet-500">
    <div class="grid grid-cols-2 gap-2">
      <button type="button" id="lclUnlock" class="py-2.5 rounded-full bg-[#242526] text-xs font-bold">Mở khóa (Tắt PIN)</button>
      <button type="button" id="lclSave" class="py-2.5 rounded-full bg-violet-600 text-white text-xs font-bold">Lưu mật khẩu</button>
    </div>`;
  ov.append(card); document.body.append(ov);
  $('lclClose').onclick = () => ov.remove();
  $('lclUnlock').onclick = async () => { await root.child(`litchat/rooms/${rid}/pass`).remove(); ov.remove(); showToast('Đã mở khóa phòng công khai', 'emerald'); };
  $('lclSave').onclick = async () => {
    const pin = $('lclPin').value.replace(/\D/g, '').slice(0, 4);
    if (pin.length !== 4) return showToast('Nhập đủ 4 chữ số PIN', 'amber');
    await root.child(`litchat/rooms/${rid}/pass`).set(pin); ov.remove(); showToast('🔒 Đã khóa phòng với mã ' + pin, 'emerald');
  };
  ov.onclick = e => { if (e.target === ov) ov.remove(); };
}

function openLcMembersModal(rid) {
  const r = lcRooms[rid]; if (!r) return;
  const isHost = r.hostUid === me.uid, canMod = isHost || !!r.deputies?.[me.uid];
  $('lcMemModal')?.remove();
  let tab = 'online';
  const ov = el('div', 'fixed inset-0 z-[115] bg-black/75 backdrop-blur-sm flex items-end sm:items-center justify-center p-0 sm:p-4');
  ov.id = 'lcMemModal';
  const sheet = el('div', 'glass-card w-full max-w-md rounded-b-none sm:rounded-2xl p-4 space-y-3 h-[72vh] flex flex-col');
  sheet.innerHTML = `<div class="w-10 h-1 rounded-full bg-white/25 mx-auto shrink-0"></div><div class="flex items-center justify-center gap-3 text-[11px] font-bold shrink-0"><span class="lc-flag-admin"><i class="fas fa-flag"></i> Admin (Cờ tím)</span><span class="lc-flag-deputy"><i class="fas fa-flag"></i> Phó phòng (Cờ xanh)</span></div><div class="grid grid-cols-2 border-b border-white/10 text-sm font-bold shrink-0"><button type="button" id="lcmTOn" class="py-2 border-b-2 border-white">Người dùng trực tuyến</button><button type="button" id="lcmTBan" class="py-2 border-b-2 border-transparent text-gray-400">Danh sách đen</button></div><div id="lcmBody" class="space-y-2 overflow-y-auto flex-1"></div>`;
  ov.append(sheet); document.body.append(ov);

  const draw = () => {
    const cr = lcRooms[rid] || r, body = $('lcmBody'); body.replaceChildren();
    $('lcmTOn').className = `py-2 border-b-2 ${tab === 'online' ? 'border-white text-white' : 'border-transparent text-gray-400'}`;
    $('lcmTBan').className = `py-2 border-b-2 ${tab === 'ban' ? 'border-white text-white' : 'border-transparent text-gray-400'}`;
    if (tab === 'online') {
      Object.keys(cr.members || {}).forEach(u => {
        const p = getLcProfile(u), role = getLcRole(cr, u), isDep = role === 'deputy';
        const row = el('div', 'flex items-center justify-between gap-2 p-2.5 rounded-xl bg-[#242526]');
        const l = el('div', 'flex items-center gap-2.5 min-w-0');
        const info = el('div', 'min-w-0');
        const nmRow = el('div', 'flex items-center gap-1.5');
        const rb = makeLcRoleBadge(role); if (rb) nmRow.append(rb);
        nmRow.append(el('span', 'text-sm font-bold truncate', p.alias));
        info.append(nmRow, el('div', 'text-[11px] text-gray-400 truncate', p.region || 'Thành viên'));
        l.append(makeLcAvatar(u, 'w-10 h-10 text-lg'), info);
        row.append(l);
        if (canMod && u !== me.uid && u !== cr.hostUid && (isHost || !isDep)) {
          const acts = el('div', 'flex items-center gap-1.5 shrink-0');
          if (isHost) {
            const depB = el('button', `px-2.5 py-1.5 rounded-lg text-xs font-bold ${isDep ? 'bg-amber-500/20 text-amber-300' : 'bg-emerald-500/20 text-emerald-300'}`, isDep ? 'Gỡ Phó' : '🏳️ Phó phòng');
            depB.onclick = async () => { await toggleLcDeputy(rid, u, p.alias); draw(); };
            acts.append(depB);
          }
          const banB = el('button', 'px-2.5 py-1.5 rounded-lg bg-red-500/20 text-red-400 text-xs font-bold', 'Cấm');
          banB.onclick = async () => {
            await root.child(`litchat/rooms/${rid}/banned/${u}`).set(true);
            for (const [si, sv] of Object.entries(cr.seats || {})) {
              if (sv && sv.uid === u) await root.child(`litchat/rooms/${rid}/seats/${si}`).remove();
            }
            await root.child(`litchat/rooms/${rid}/deputies/${u}`).remove();
            await root.child(`litchat/rooms/${rid}/members/${u}`).remove();
            draw();
          };
          acts.append(banB);
          row.append(acts);
        }
        body.append(row);
      });
    } else {
      const banned = Object.keys(cr.banned || {});
      if (!banned.length) body.append(el('div', 'text-xs text-gray-400 text-center py-12', 'Danh sách đen trống'));
      banned.forEach(u => {
        const row = el('div', 'flex items-center justify-between p-2.5 rounded-xl bg-[#242526]');
        row.append(el('span', 'text-sm font-bold', getLcProfile(u).alias), canMod ? (() => { const ub = el('button', 'px-2.5 py-1 rounded-lg bg-white/10 text-xs', 'Gỡ khỏi danh sách đen'); ub.onclick = async () => { await root.child(`litchat/rooms/${rid}/banned/${u}`).remove(); draw(); }; return ub; })() : el('span'));
        body.append(row);
      });
    }
  };
  $('lcmTOn').onclick = () => { tab = 'online'; draw(); };
  $('lcmTBan').onclick = () => { tab = 'ban'; draw(); };
  draw(); ov.onclick = e => { if (e.target === ov) ov.remove(); };
}

function openLcRoomInfoModal(rid) {
  const r = lcRooms[rid]; if (!r) return;
  const isHost = r.hostUid === me.uid;
  $('lcInfoModal')?.remove();
  const ov = el('div', 'fixed inset-0 z-[115] bg-black/75 backdrop-blur-sm flex items-end sm:items-center justify-center p-0 sm:p-4');
  ov.id = 'lcInfoModal';
  const sheet = el('div', 'glass-card w-full max-w-md rounded-b-none sm:rounded-2xl p-5 space-y-3');
  sheet.innerHTML = `<div class="w-10 h-1 rounded-full bg-white/25 mx-auto"></div><h3 class="font-extrabold text-base">Thông tin phòng</h3><div class="text-xs text-gray-400">Tên phòng</div><input id="lciName" ${isHost ? '' : 'disabled'} value="${lcEsc(r.name || '')}" class="w-full bg-[#242526] border border-white/10 rounded-xl px-3.5 py-2 text-sm outline-none"><div class="text-xs text-gray-400">Lời chào tự động (dùng <code class="text-sky-400">{name}</code> để tự @tên user khi vào)</div><textarea id="lciGreet" ${isHost ? '' : 'disabled'} rows="2" class="w-full bg-[#242526] border border-white/10 rounded-xl px-3.5 py-2 text-xs outline-none resize-none">${lcEsc(r.greeting || '')}</textarea>${isHost ? '<button type="button" id="lciSave" class="w-full py-2.5 rounded-full bg-violet-600 text-white font-bold text-sm">Lưu thông tin</button>' : ''}`;
  ov.append(sheet); document.body.append(ov);
  if ($('lciSave')) $('lciSave').onclick = async () => { await root.child(`litchat/rooms/${rid}`).update({ name: $('lciName').value.trim() || r.name, greeting: $('lciGreet').value.trim() }); ov.remove(); showToast('Đã cập nhật phòng', 'emerald'); };
  ov.onclick = e => { if (e.target === ov) ov.remove(); };
}

function openLcInviteModal(rid) {
  const r = lcRooms[rid]; if (!r) return;
  $('lcInvModal')?.remove();

  const recKey = 'lcRecentInvites_' + me.uid;
  let recentUids = [];
  try { recentUids = JSON.parse(localStorage.getItem(recKey) || '[]'); } catch (_) {}
  const saveRecent = uid => {
    recentUids = [uid, ...recentUids.filter(x => x !== uid)].slice(0, 20);
    localStorage.setItem(recKey, JSON.stringify(recentUids));
  };

  // Chỉ lấy người quen: đã từng nhắn tin HOẶC bạn bè HOẶC nhóm chat (loại bỏ người lạ)
  const chatPeers = Object.keys(users)
    .filter(u => u !== me.uid && !isBlocked(u) && !!getVisibleLastMsg(roomOf(u)))
    .sort((a, b) => (getVisibleLastMsg(roomOf(b))?.at || 0) - (getVisibleLastMsg(roomOf(a))?.at || 0));

  const friendPeers = Object.keys(friendsMap[me.uid] || {})
    .filter(u => u !== me.uid && users[u] && !isBlocked(u))
    .sort((a, b) => (isUserOnline(b) ? 1 : 0) - (isUserOnline(a) ? 1 : 0));

  const myGroups = Object.entries(groups)
    .filter(([, g]) => g && g.members && g.members[me.uid])
    .sort((a, b) => (getVisibleLastMsg('g_' + b[0])?.at || 0) - (getVisibleLastMsg('g_' + a[0])?.at || 0));

  const recentValid = recentUids.filter(u => u !== me.uid && users[u] && !isBlocked(u) && (friendsMap[me.uid]?.[u] || getVisibleLastMsg(roomOf(u))));

  let tab = recentValid.length ? 'recent' : (chatPeers.length ? 'chats' : (friendPeers.length ? 'friends' : (myGroups.length ? 'groups' : 'recent')));
  const sentSet = new Set();

  const roomUrl = location.protocol === 'file:'
    ? `${location.href.split('#')[0]}#/litchat/room/${rid}/`
    : `${location.origin}/?lcroom=${encodeURIComponent(rid)}`;

  const ov = el('div', 'fixed inset-0 z-[115] bg-black/75 backdrop-blur-sm flex items-end sm:items-center justify-center p-0 sm:p-4');
  ov.id = 'lcInvModal';
  const sheet = el('div', 'glass-card w-full max-w-md rounded-b-none sm:rounded-2xl p-4 space-y-3 h-[76vh] flex flex-col');
  sheet.style.animation = 'popIn .16s var(--ux-spring)';
  sheet.innerHTML = `
    <div class="w-10 h-1 rounded-full bg-white/25 mx-auto shrink-0"></div>
    <div class="flex items-center justify-between shrink-0">
      <h3 class="font-extrabold text-base">Mời tham gia phòng</h3>
      <button type="button" id="lciClose" class="w-8 h-8 rounded-full bg-[#242526] text-gray-300 text-sm">✕</button>
    </div>
    <div class="flex items-center gap-5 px-1 py-1 shrink-0 overflow-x-auto no-scrollbar text-[11px] font-semibold text-gray-300">
      <button type="button" id="lciCopyBtn" class="flex flex-col items-center gap-1.5 shrink-0 w-16">
        <span class="w-11 h-11 rounded-full bg-white/10 hover:bg-white/20 flex items-center justify-center text-base text-white"><i class="fas fa-link"></i></span>
        <span class="truncate w-full text-center">Sao chép link</span>
      </button>
      <button type="button" id="lciShareAppBtn" class="flex flex-col items-center gap-1.5 shrink-0 w-16">
        <span class="w-11 h-11 rounded-full bg-blue-600/25 hover:bg-blue-600/35 flex items-center justify-center text-base text-blue-400"><i class="fas fa-share-alt"></i></span>
        <span class="truncate w-full text-center">Chia sẻ ngoài</span>
      </button>
      <button type="button" id="lciFeedBtn" class="flex flex-col items-center gap-1.5 shrink-0 w-16">
        <span class="w-11 h-11 rounded-full bg-violet-600/25 hover:bg-violet-600/35 flex items-center justify-center text-base text-violet-300"><i class="fas fa-newspaper"></i></span>
        <span class="truncate w-full text-center">Lên Bảng tin</span>
      </button>
    </div>
    <div id="lciTabs" class="flex items-center gap-4 border-b border-white/10 text-xs sm:text-sm font-bold shrink-0 overflow-x-auto no-scrollbar"></div>
    <input id="lciSearch" placeholder="Tìm trong bạn bè & đoạn chat..." class="w-full bg-[#242526] border border-white/10 rounded-full px-3.5 py-2 text-xs outline-none shrink-0">
    <div id="lciList" class="space-y-1.5 overflow-y-auto flex-1"></div>`;
  ov.append(sheet); document.body.append(ov);

  $('lciClose').onclick = () => ov.remove();
  $('lciCopyBtn').onclick = () => {
    navigator.clipboard?.writeText(roomUrl);
    showToast('Đã sao chép liên kết phòng LitChat!', 'emerald');
  };
  $('lciShareAppBtn').onclick = () => {
    if (navigator.share) {
      navigator.share({ title: `Phòng LitChat: ${r.name}`, text: `Vào phòng nói chuyện "${r.name}" trên S-Chat cùng mình nhé!`, url: roomUrl }).catch(() => {});
    } else {
      navigator.clipboard?.writeText(roomUrl);
      showToast('Đã sao chép link phòng để gửi qua ứng dụng khác!', 'emerald');
    }
  };
  $('lciFeedBtn').onclick = async () => {
    if (!(await webConfirm(`Đăng lời mời vào phòng "${r.name}" lên Bảng tin S-Chat của bạn?`, 'Đăng ngay', false))) return;
    await root.child('posts').push({
      uid: me.uid,
      text: `🎙️ Ai rảnh vào phòng LitChat "${r.name}" giao lưu cùng mình nhé!\n👉 Vào ngay: ${roomUrl}`,
      privacy: 'public',
      at: TS
    }).catch(fail);
    ov.remove();
    showToast('Đã đăng lời mời lên Bảng tin!', 'emerald');
  };

  const buildCardPayload = () => ({
    uid: me.uid,
    sharedLcRoom: {
      rid,
      name: r.name || 'Phòng nói chuyện',
      hostUid: r.hostUid,
      cat: r.cat || 'Nói Chuyện',
      hasPass: !!r.pass,
      memberCount: Object.keys(r.members || {}).length
    },
    at: TS
  });

  const drawTabs = () => {
    const tWrap = $('lciTabs'); tWrap.replaceChildren();
    [
      ['recent', 'Gần đây'],
      ['chats', `Trò chuyện (${chatPeers.length})`],
      ['friends', `Bạn bè (${friendPeers.length})`],
      ['groups', `Nhóm (${myGroups.length})`]
    ].forEach(([id, lb]) => {
      const on = tab === id;
      const b = el('button', `pb-2 border-b-2 whitespace-nowrap transition ${on ? 'border-violet-500 text-violet-400' : 'border-transparent text-gray-400 hover:text-gray-200'}`, lb);
      b.type = 'button';
      b.onclick = () => { tab = id; drawTabs(); drawList(); };
      tWrap.append(b);
    });
  };

  const drawList = () => {
    const listEl = $('lciList'), kw = ($('lciSearch')?.value || '').trim().toLowerCase();
    listEl.replaceChildren();

    if (tab === 'groups') {
      const items = myGroups.filter(([, g]) => !kw || (g.name || '').toLowerCase().includes(kw));
      if (!items.length) {
        listEl.innerHTML = `<div class="py-12 text-center space-y-2 text-gray-400"><div class="text-3xl">👥</div><div class="text-xs font-semibold">${kw ? 'Không tìm thấy nhóm nào.' : 'Bạn chưa tham gia nhóm chat nào.'}</div></div>`;
        return;
      }
      items.forEach(([gid, g]) => {
        const key = 'g:' + gid, sent = sentSet.has(key);
        const row = el('div', 'flex items-center justify-between gap-2.5 p-2 rounded-xl hover:bg-white/5');
        const l = el('div', 'flex items-center gap-2.5 min-w-0 flex-1');
        const info = el('div', 'min-w-0');
        info.append(el('div', 'text-sm font-bold truncate', g.name || 'Nhóm chat'), el('div', 'text-[11px] text-gray-400', `${Object.keys(g.members || {}).length} thành viên`));
        l.append(makeGroupAvatar(g, 'w-10 h-10 text-xs'), info);
        const b = el('button', `w-11 h-8 rounded-full flex items-center justify-center text-xs font-bold shrink-0 ${sent ? 'bg-emerald-600/25 text-emerald-400' : 'bg-violet-600 hover:bg-violet-500 text-white'}`);
        b.type = 'button'; b.disabled = sent;
        b.innerHTML = sent ? '✓' : '<i class="fas fa-paper-plane"></i>';
        b.onclick = async () => {
          sentSet.add(key); drawList();
          await root.child(`groups/${gid}/messages`).push(buildCardPayload()).catch(fail);
          showToast(`Đã gửi thẻ mời vào nhóm "${g.name || 'Nhóm'}"`, 'emerald');
        };
        row.append(l, b); listEl.append(row);
      });
      return;
    }

    const pool = tab === 'recent' ? recentValid : (tab === 'chats' ? chatPeers : friendPeers);
    const items = pool.filter(u => !kw || (users[u]?.name || '').toLowerCase().includes(kw));

    if (!items.length) {
      const msg = kw
        ? 'Không tìm thấy người quen nào khớp từ khóa.'
        : (tab === 'recent'
          ? 'Đi mời bạn bè nhé!'
          : (tab === 'chats' ? 'Bạn chưa nhắn tin với ai gần đây. Hãy chuyển sang tab Bạn bè hoặc Sao chép link!' : 'Bạn chưa kết bạn với ai trên S-Chat. Hãy sao chép link phòng ở trên để gửi cho bạn bè!'));
      listEl.innerHTML = `<div class="py-12 text-center space-y-2 text-gray-400"><div class="text-3xl">✍️</div><div class="text-xs font-semibold px-4">${msg}</div></div>`;
      return;
    }

    items.forEach(u => {
      const key = 'u:' + u, inRoom = !!r.members?.[u], sent = sentSet.has(key);
      const row = el('div', 'flex items-center justify-between gap-2.5 p-2 rounded-xl hover:bg-white/5');
      const l = el('div', 'flex items-center gap-2.5 min-w-0 flex-1');
      const info = el('div', 'min-w-0');
      const pr = getPresenceInfo(u);
      info.append(
        el('div', 'text-sm font-bold truncate', users[u]?.name || 'Người dùng'),
        el('div', `text-[11px] truncate ${inRoom ? 'text-emerald-400 font-semibold' : 'text-gray-400'}`, inRoom ? 'Đang ở trong phòng' : (pr.text || 'Bạn bè'))
      );
      l.append(makeAvatar(u, 'w-10 h-10 text-xs'), info);

      if (inRoom) {
        row.append(l, el('span', 'text-[11px] font-bold text-emerald-400 px-2 shrink-0', 'Trong phòng'));
      } else {
        const b = el('button', `w-11 h-8 rounded-full flex items-center justify-center text-xs font-bold shrink-0 ${sent ? 'bg-emerald-600/25 text-emerald-400' : 'bg-violet-600 hover:bg-violet-500 text-white'}`);
        b.type = 'button'; b.disabled = sent;
        b.innerHTML = sent ? '✓' : '<i class="fas fa-paper-plane"></i>';
        b.onclick = async () => {
          sentSet.add(key); saveRecent(u); drawList();
          await root.child('chats/' + roomOf(u)).push(buildCardPayload()).catch(fail);
          showToast(`Đã gửi thẻ mời vào phòng tới ${users[u]?.name || 'bạn bè'}`, 'emerald');
        };
        row.append(l, b);
      }
      listEl.append(row);
    });
  };

  $('lciSearch').oninput = drawList;
  drawTabs(); drawList();
  ov.onclick = e => { if (e.target === ov) ov.remove(); };
}

/* ================== WEBRTC VOICE TRONG PHÒNG (LÊN GHẾ NÓI, DƯỚI CHỈ NGHE) ================== */
async function acquireLcLocalMic() {
  if (lcLocalVoiceStream) return true;
  try {
    lcLocalVoiceStream = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true } });
    return true;
  } catch (_) {
    showToast('Vui lòng cấp quyền Micro để nói chuyện trên ghế!', 'amber');
    return false;
  }
}
function stopLcLocalMicOnly() {
  if (lcLocalVoiceStream) { lcLocalVoiceStream.getTracks().forEach(t => t.stop()); lcLocalVoiceStream = null; }
}
function stopLcVoice() {
  stopLcLocalMicOnly();
  Object.values(lcVoicePeers).forEach(pc => { try { pc.close(); } catch (_) {} });
  lcVoicePeers = {};
  if (lcVoiceSignalsUnsub) { lcVoiceSignalsUnsub(); lcVoiceSignalsUnsub = null; }
  $('lcAudioPool')?.replaceChildren();
  const mAu = $('lcMatchRemoteAudio');
  if (mAu) { try { mAu.pause(); mAu.srcObject = null; } catch (_) {} mAu.remove(); }
}

function ensureLcAudioPool() {
  let pool = $('lcAudioPool');
  if (!pool) { pool = el('div', 'hidden'); pool.id = 'lcAudioPool'; document.body.append(pool); }
  return pool;
}

function syncLcRoomAudioMesh(rid) {
  const r = lcRooms[rid]; if (!r || !me) return;
  const seats = r.seats || {}, seated = Object.values(seats).filter(Boolean).map(s => s.uid);
  const amSeated = seated.includes(me.uid);
  const targetPeers = amSeated ? Object.keys(r.members || {}).filter(u => u !== me.uid) : seated.filter(u => u !== me.uid);
  const sigRef = root.child(`litchat/rooms/${rid}/signals`);

  const ensurePeer = pUid => {
    const existing = lcVoicePeers[pUid];
    if (existing && existing._amSeated === amSeated && existing.connectionState !== 'closed' && existing.connectionState !== 'failed') return existing;
    if (existing) { try { existing.close(); } catch (_) {} delete lcVoicePeers[pUid]; }

    const pc = new RTCPeerConnection({ iceServers: typeof getRtcIceServers === 'function' ? getRtcIceServers() : [{ urls: 'stun:stun.l.google.com:19302' }] });
    pc._amSeated = amSeated;
    pc._iceQ = [];
    lcVoicePeers[pUid] = pc;

    if (amSeated && lcLocalVoiceStream) {
      lcLocalVoiceStream.getTracks().forEach(t => pc.addTrack(t, lcLocalVoiceStream));
    } else {
      try { pc.addTransceiver('audio', { direction: 'recvonly' }); } catch (_) {}
    }

    pc.ontrack = e => {
      const pool = ensureLcAudioPool();
      let au = $('lcAu_' + pUid);
      if (!au) { au = el('audio'); au.id = 'lcAu_' + pUid; au.autoplay = true; au.playsInline = true; pool.append(au); }
      au.muted = lcRoomSpeakerMute;
      au.srcObject = e.streams[0];
      au.play().catch(() => {});
    };
    pc.onicecandidate = e => {
      if (!e.candidate) return;
      const rSig = sigRef.push({ from: me.uid, to: pUid, ice: e.candidate.toJSON(), at: Date.now() });
      rSig.onDisconnect().remove().catch(() => {});
    };
    return pc;
  };

  if (!lcVoiceSignalsUnsub) {
    const seen = new Set(), joinTs = Date.now() - 8000;
    const fn = sigRef.on('value', async s => {
      const nowMs = Date.now();
      for (const [sid, item] of Object.entries(s.val() || {})) {
        if (!item) continue;
        if (item.at && nowMs - item.at > 45000 && (item.from === me.uid || r.hostUid === me.uid)) {
          sigRef.child(sid).remove().catch(() => {});
          continue;
        }
        if (item.to !== me.uid || seen.has(sid)) continue;
        if (item.at && item.at < joinTs) { seen.add(sid); sigRef.child(sid).remove().catch(() => {}); continue; }
        seen.add(sid);
        setTimeout(() => sigRef.child(sid).remove().catch(() => {}), 4000);
        let pc = lcVoicePeers[item.from];
        if (!pc && item.offer) pc = ensurePeer(item.from);
        if (!pc) continue;
        try {
          if (item.offer) {
            if (pc.signalingState !== 'stable') pc = ensurePeer(item.from);
            await pc.setRemoteDescription(new RTCSessionDescription(item.offer));
            while (pc._iceQ?.length) pc.addIceCandidate(new RTCIceCandidate(pc._iceQ.shift())).catch(() => {});
            const ans = await pc.createAnswer(); await pc.setLocalDescription(ans);
            const rAns = sigRef.push({ from: me.uid, to: item.from, answer: { type: ans.type, sdp: ans.sdp }, at: Date.now() });
            rAns.onDisconnect().remove().catch(() => {});
          } else if (item.answer && pc.signalingState === 'have-local-offer') {
            await pc.setRemoteDescription(new RTCSessionDescription(item.answer));
            while (pc._iceQ?.length) pc.addIceCandidate(new RTCIceCandidate(pc._iceQ.shift())).catch(() => {});
          } else if (item.ice) {
            if (pc.remoteDescription) pc.addIceCandidate(new RTCIceCandidate(item.ice)).catch(() => {});
            else pc._iceQ.push(item.ice);
          }
        } catch (_) {}
      }
    });
    lcVoiceSignalsUnsub = () => sigRef.off('value', fn);
  }

  targetPeers.forEach(async pUid => {
    const hadPc = lcVoicePeers[pUid];
    const needOffer = !hadPc || hadPc._amSeated !== amSeated || hadPc.connectionState === 'closed' || hadPc.connectionState === 'failed';
    const pc = ensurePeer(pUid);
    if (needOffer && me.uid < pUid) {
      try {
        const offer = await pc.createOffer();
        await pc.setLocalDescription(offer);
        const rOff = sigRef.push({ from: me.uid, to: pUid, offer: { type: offer.type, sdp: offer.sdp }, at: Date.now() });
        rOff.onDisconnect().remove().catch(() => {});
      } catch (_) {}
    }
  });
}

/* ================== TAB 2: PHÁT HIỆN (GHÉP ĐÔI 2P / GỌI 7P / TRẠNG THÁI) ================== */
function renderLcDiscoverTab(wrap) {
  const myProf = getLcProfile(me.uid);
  const bar = el('div', 'glass-card p-3.5 flex flex-wrap items-center justify-between gap-2');
  const filterB = el('button', 'px-3.5 py-2 rounded-full bg-[#242526] border border-white/10 text-xs font-bold flex items-center gap-2 hover:border-violet-500');
  filterB.innerHTML = `<i class="fas fa-sliders-h text-violet-400"></i><span>Bộ lọc: ${lcFilterGender} · ${lcFilterRegion}</span>`;
  filterB.onclick = openLcFilterModal;

  const stB = el('button', 'px-3.5 py-2 rounded-full bg-violet-600/20 border border-violet-500/40 text-violet-300 text-xs font-bold flex items-center gap-1.5');
  stB.innerHTML = `<i class="fas fa-plus"></i><span>${myProf.statusText ? (myProf.statusEmoji + ' ' + myProf.statusText) : 'Trạng thái 24h'}</span>`;
  stB.onclick = openLcStatusModal;
  bar.append(filterB, stB);
  wrap.append(bar);

  const matchCards = el('div', 'grid grid-cols-1 sm:grid-cols-2 gap-3');
  const c2m = el('button', 'p-4 rounded-2xl bg-gradient-to-br from-violet-600 to-indigo-600 text-white text-left space-y-1.5 shadow-xl hover:scale-[1.01] transition');
  c2m.type = 'button';
  c2m.innerHTML = `<div class="flex items-center justify-between"><span class="text-2xl">💬</span><span class="px-2.5 py-0.5 rounded-full bg-white/20 text-[11px] font-extrabold">⏱️ 2 PHÚT</span></div><div class="font-extrabold text-base">Ghép đôi nhắn tin ẩn danh</div><div class="text-xs text-white/85">Trò chuyện ngẫu nhiên trong 2 phút. Cả hai nhấn ❤️ Thích để mở khóa!</div>`;
  c2m.onclick = () => startLcMatch('text');

  const c7m = el('button', 'p-4 rounded-2xl bg-gradient-to-br from-pink-600 to-rose-500 text-white text-left space-y-1.5 shadow-xl hover:scale-[1.01] transition');
  c7m.type = 'button';
  c7m.innerHTML = `<div class="flex items-center justify-between"><span class="text-2xl">📞</span><span class="px-2.5 py-0.5 rounded-full bg-white/20 text-[11px] font-extrabold">⏱️ 7 PHÚT</span></div><div class="font-extrabold text-base">Gọi thoại ngẫu nhiên</div><div class="text-xs text-white/85">Trò chuyện bằng giọng nói trong 7 phút với người phù hợp bộ lọc.</div>`;
  c7m.onclick = () => startLcMatch('voice');

  matchCards.append(c2m, c7m);
  wrap.append(matchCards);

  const listCard = el('div', 'glass-card p-4 space-y-3');
  const onlineCount = Object.keys(users).filter(u => isUserOnline(u)).length;
  const hdL = el('div', 'flex items-center justify-between');
  hdL.innerHTML = `<span class="font-extrabold text-sm">✨ Đang hoạt động (${onlineCount} trực tuyến)</span><span class="text-[11px] text-violet-400 font-semibold">Nghe Thẻ giọng nói & Chat</span>`;
  listCard.append(hdL);

  const peers = Object.keys(users).filter(uid => {
    if (uid === me.uid || isBlocked(uid)) return false;
    const p = getLcProfile(uid);
    if (lcFilterGender !== 'Cả hai' && p.gender !== lcFilterGender) return false;
    if (lcFilterRegion !== 'Tất cả' && p.region !== lcFilterRegion) return false;
    return true;
  });

  if (!peers.length) listCard.append(el('div', 'text-xs text-gray-400 text-center py-6', 'Không có thành viên nào khớp bộ lọc hiện tại.'));
  peers.slice(0, 20).forEach(uid => {
    const p = getLcProfile(uid), hasSt = p.statusText && (!p.statusAt || Date.now() - p.statusAt < 86400000);
    const row = el('div', 'flex items-center justify-between gap-3 p-2.5 rounded-xl hover:bg-white/5');
    const l = el('div', 'flex items-center gap-3 min-w-0');
    l.append(makeLcAvatar(uid, 'w-11 h-11 text-xl'));
    const info = el('div', 'min-w-0');
    info.append(
      el('div', 'font-bold text-sm truncate', p.alias + (p.region ? ` · ${p.region}` : '')),
      el('div', 'text-xs text-gray-400 truncate', hasSt ? `${p.statusEmoji} ${p.statusText}` : getPresenceInfo(uid).text)
    );
    l.append(info);
    const acts = el('div', 'flex items-center gap-1.5 shrink-0');
    if (p.voiceCard) {
      const vb = el('button', 'w-9 h-9 rounded-full bg-violet-500/20 text-violet-300 text-xs flex items-center justify-center');
      vb.innerHTML = '<i class="fas fa-volume-up"></i>'; vb.title = 'Nghe thẻ giọng nói';
      vb.onclick = () => { new Audio(p.voiceCard).play().catch(() => {}); };
      acts.append(vb);
    }
    const chB = el('button', 'px-3 py-1.5 rounded-full bg-violet-600 hover:bg-violet-500 text-white text-xs font-bold', 'Chat 2p');
    chB.onclick = () => createDirectLcMatch(uid, 'text', true);
    acts.append(chB);
    row.append(l, acts); listCard.append(row);
  });
  wrap.append(listCard);
}

function openLcStatusModal() {
  $('lcStatusModal')?.remove();
  const ov = el('div', 'fixed inset-0 z-[112] bg-black/75 backdrop-blur-sm flex items-end sm:items-center justify-center p-0 sm:p-4');
  ov.id = 'lcStatusModal';
  const card = el('div', 'glass-card w-full max-w-md rounded-b-none sm:rounded-2xl p-5 space-y-3 max-h-[82vh] overflow-y-auto');
  card.innerHTML = `<div class="flex items-center justify-between"><div><h3 class="font-extrabold text-lg">Bây giờ bạn đang nghĩ gì?</h3><p class="text-xs text-gray-400">Hiển thị với mọi người trong 24 giờ</p></div><button type="button" id="lcsClose" class="w-8 h-8 rounded-full bg-[#242526] text-gray-300 text-sm">✕</button></div><div id="lcsList" class="space-y-2"></div>`;
  ov.append(card); document.body.append(ov);
  const cur = getLcProfile(me.uid);
  LC_STATUSES.forEach(([em, tx]) => {
    const on = cur.statusText === tx;
    const b = el('button', `w-full flex items-center justify-between p-3 rounded-2xl border text-left ${on ? 'bg-violet-600/20 border-violet-500' : 'bg-[#242526] border-white/10 hover:bg-white/5'}`);
    b.innerHTML = `<div class="flex items-center gap-3"><span class="text-2xl">${em}</span><span class="font-bold text-sm">${tx}</span></div><span class="w-5 h-5 rounded-full border-2 flex items-center justify-center text-[10px] ${on ? 'border-violet-500 text-violet-400' : 'border-gray-500'}">${on ? '●' : ''}</span>`;
    b.onclick = async () => {
      await root.child(`litchat/profiles/${me.uid}`).update({ statusEmoji: em, statusText: tx, statusAt: TS });
      ov.remove(); showToast(`Đã đặt trạng thái: ${em} ${tx}`, 'emerald');
    };
    $('lcsList').append(b);
  });
  $('lcsClose').onclick = () => ov.remove();
  ov.onclick = e => { if (e.target === ov) ov.remove(); };
}

function openLcFilterModal() {
  $('lcFilterModal')?.remove();
  let tg = lcFilterGender, tr = lcFilterRegion;
  const ov = el('div', 'fixed inset-0 z-[112] bg-black/75 backdrop-blur-sm flex items-end sm:items-center justify-center p-0 sm:p-4');
  ov.id = 'lcFilterModal';
  const card = el('div', 'glass-card w-full max-w-md rounded-b-none sm:rounded-2xl p-5 space-y-4');
  card.innerHTML = `<div class="flex items-center justify-between"><h3 class="font-extrabold text-lg">Bộ lọc ghép đôi</h3><button type="button" id="lcfClose" class="w-8 h-8 rounded-full bg-[#242526] text-gray-300 text-sm">✕</button></div><div class="space-y-2"><div class="text-xs font-bold text-gray-400">Giới tính</div><div id="lcfG" class="grid grid-cols-3 gap-2"></div></div><div class="space-y-2"><div class="text-xs font-bold text-gray-400">Tùy chọn khu vực</div><div id="lcfR" class="grid grid-cols-2 gap-2"></div></div><button type="button" id="lcfSave" class="w-full py-3 rounded-full bg-violet-600 hover:bg-violet-500 text-white font-extrabold text-sm">Hoàn thành</button>`;
  ov.append(card); document.body.append(ov);
  const draw = () => {
    $('lcfG').replaceChildren(...['Nam', 'Nữ', 'Cả hai'].map(g => {
      const b = el('button', `py-3 rounded-xl text-xs font-bold border inline-flex items-center justify-center gap-1.5 ${tg === g ? 'bg-violet-600/20 border-violet-500 text-violet-300' : 'bg-[#242526] border-white/10'}`);
      b.innerHTML = g === 'Nam' ? '<i class="fas fa-mars text-sky-400"></i><span>Nam</span>' : (g === 'Nữ' ? '<i class="fas fa-venus text-pink-400"></i><span>Nữ</span>' : '<i class="fas fa-venus-mars text-violet-300"></i><span>Cả hai</span>');
      b.onclick = () => { tg = g; draw(); }; return b;
    }));
    $('lcfR').replaceChildren(...LC_REGIONS.map(r => {
      const b = el('button', `py-2.5 rounded-xl text-xs font-bold border ${tr === r ? 'bg-violet-600/20 border-violet-500 text-violet-300' : 'bg-[#242526] border-white/10'}`, r);
      b.onclick = () => { tr = r; draw(); }; return b;
    }));
  };
  draw();
  $('lcfClose').onclick = () => ov.remove();
  $('lcfSave').onclick = () => {
    lcFilterGender = tg; lcFilterRegion = tr;
    localStorage.setItem('lcFilterGender', tg); localStorage.setItem('lcFilterRegion', tr);
    ov.remove(); renderLitChatPage();
  };
  ov.onclick = e => { if (e.target === ov) ov.remove(); };
}

/* ================== GHÉP ĐÔI 2 PHÚT & GỌI THOẠI 7 PHÚT ================== */
function openLcReceiveMatchInviteModal(mid, inv) {
  $('lcMatchInvModal')?.remove();
  const isKnown = !!inv.direct, p = getLcProfile(inv.fromUid);
  const senderName = isKnown ? p.alias : p.anonAlias;
  const isVoice = inv.type === 'voice';

  if (typeof playRingtoneFor === 'function') playRingtoneFor(inv.fromUid);
  if (typeof fireBrowserNotif === 'function') {
    fireBrowserNotif('LitChat · Lời mời mới', `${senderName} mời bạn ${isVoice ? 'gọi thoại 7 phút' : 'nhắn tin 2 phút'}`, true);
  }

  const ov = el('div', 'fixed inset-0 z-[122] bg-black/80 backdrop-blur-sm flex items-center justify-center p-4');
  ov.id = 'lcMatchInvModal';
  ov.dataset.mid = mid;

  const card = el('div', 'glass-card w-full max-w-xs p-5 text-center space-y-4 shadow-2xl border border-violet-500/40');
  card.style.animation = 'popIn .18s var(--ux-spring)';
  const avBox = el('div', 'flex justify-center');
  avBox.append(makeLcAvatar(inv.fromUid, 'w-16 h-16 text-3xl', isKnown, !isKnown));

  const title = el('h3', 'font-extrabold text-base', isVoice ? '📞 Lời mời gọi thoại 7 phút' : '💬 Lời mời trò chuyện 2 phút');
  const desc = el('p', 'text-xs text-gray-300', `${senderName} muốn kết nối với bạn trên LitChat.`);
  const btns = el('div', 'grid grid-cols-2 gap-2 pt-1');
  const noB = el('button', 'py-2.5 rounded-xl bg-[#242526] hover:bg-white/10 text-xs font-bold', 'Từ chối');
  const okB = el('button', 'py-2.5 rounded-xl bg-violet-600 hover:bg-violet-500 text-white text-xs font-bold', 'Tham gia ngay');
  btns.append(noB, okB);

  card.append(avBox, title, desc, btns);
  ov.append(card);
  document.body.append(ov);

  const invRef = root.child(`litchat/matchInvites/${me.uid}/${mid}`);
  noB.onclick = async () => {
    ov.remove();
    await invRef.remove().catch(() => {});
    await root.child(`litchat/matches/${mid}`).update({ closedBy: me.uid }).catch(() => {});
  };
  okB.onclick = async () => {
    okB.disabled = true;
    await invRef.remove().catch(() => {});
    const snap = await root.child(`litchat/matches/${mid}`).once('value').catch(() => null);
    const m = snap?.val();
    ov.remove();
    if (!m || m.closedBy || m.callEnded) return showToast('Lời mời đã hết hiệu lực hoặc đối phương đã rời phòng!', 'amber');
    if (typeof closeModal === 'function') { closeModal('mobileChatModal'); closeModal('postViewModal'); }
    hideAllViews();
    viewMode = 'litchat';
    initLitChatListeners();
    $('litChatLayout').classList.remove('hidden');
    $('navLitChat')?.classList.add('text-blue-400');
    moveRail(10);
    lcActiveMatchId = mid;
    renderLitChatPage();
  };
}

async function createDirectLcMatch(peerUid, type, isKnown = false) {
  const mid = 'lcm_' + [me.uid, peerUid].sort().join('_') + '_' + Date.now();
  const durMs = type === 'voice' ? 420000 : 120000;
  await root.child(`litchat/matches/${mid}`).set({ type, u1: me.uid, u2: peerUid, direct: isKnown ? true : null, expiresAt: Date.now() + durMs, at: TS });
  const invRef = root.child(`litchat/matchInvites/${peerUid}/${mid}`);
  invRef.onDisconnect().remove().catch(() => {});
  await invRef.set({ fromUid: me.uid, type, direct: isKnown ? true : null, at: TS }).catch(() => {});
  lcActiveMatchId = mid;
  renderLitChatPage();
}

async function startLcMatch(type) {
  $('lcWaitModal')?.remove();
  const myP = getLcProfile(me.uid), durMs = type === 'voice' ? 420000 : 120000;
  const qRef = root.child(`litchat/matchQueue/${type}`);
  const snap = await qRef.once('value');
  const q = snap.val() || {};
  const cands = Object.entries(q).filter(([uid, item]) => {
    if (!item || uid === me.uid || item.matchedRoomId || isBlocked(uid)) return false;
    if (item.at && Date.now() - item.at > 90000) return false;
    if (lcFilterGender !== 'Cả hai' && item.gender !== lcFilterGender) return false;
    if (lcFilterRegion !== 'Tất cả' && item.region !== lcFilterRegion) return false;
    return true;
  });

  for (let i = cands.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [cands[i], cands[j]] = [cands[j], cands[i]];
  }
  for (const [pUid] of cands) {
    const mid = 'lcm_' + [me.uid, pUid].sort().join('_') + '_' + Date.now();
    const tx = await qRef.child(pUid).transaction(cur => {
      if (!cur || cur.matchedRoomId) return;
      return { ...cur, matchedRoomId: mid, peerUid: me.uid };
    }).catch(() => ({ committed: false }));
    if (tx && tx.committed) {
      await root.child(`litchat/matches/${mid}`).set({ type, u1: pUid, u2: me.uid, expiresAt: Date.now() + durMs, at: TS });
      lcActiveMatchId = mid;
      renderLitChatPage();
      return;
    }
  }

  const ov = el('div', 'fixed inset-0 z-[115] bg-black/80 backdrop-blur-sm flex items-center justify-center p-4');
  ov.id = 'lcWaitModal';
  ov.innerHTML = `<div class="glass-card w-full max-w-xs p-6 text-center space-y-4"><div class="w-16 h-16 mx-auto rounded-full bg-violet-600/20 text-violet-400 flex items-center justify-center text-3xl animate-pulse">${type === 'voice' ? '📞' : '💬'}</div><h3 class="font-extrabold text-base">${type === 'voice' ? 'Đang tìm bạn gọi 7 phút...' : 'Đang ghép đôi nhắn tin 2 phút...'}</h3><p class="text-xs text-gray-400">Hệ thống đang dò người phù hợp với bộ lọc (${lcFilterGender} · ${lcFilterRegion})</p><button type="button" id="lcWaitCancel" class="w-full py-2.5 rounded-xl bg-[#242526] text-xs font-bold">Hủy tìm kiếm</button></div>`;
  document.body.append(ov);

  const myRef = qRef.child(me.uid);
  myRef.onDisconnect().remove().catch(() => {});
  await myRef.set({ uid: me.uid, gender: myP.gender, region: myP.region, at: Date.now() });
  const fn = myRef.on('value', s => {
    const v = s.val();
    if (v && v.matchedRoomId) {
      myRef.off('value', fn); myRef.remove().catch(() => {}); ov.remove();
      lcActiveMatchId = v.matchedRoomId; renderLitChatPage();
    }
  });
  $('lcWaitCancel').onclick = () => {
    myRef.off('value', fn); myRef.remove().catch(() => {}); ov.remove();
  };
}

function renderLcMatchRoom(wrap, mid) {
  if (wrap._lcMatchId === mid && $('lcMatchShell')) return;
  wrap._lcMatchId = mid;
  clearInterval(lcMatchTimer);
  const mRef = root.child(`litchat/matches/${mid}`);
  wrap.replaceChildren(el('div', 'glass-card p-8 text-center text-xs text-gray-400', 'Đang kết nối...'));

  let mounted = false, renderedMsgs = new Set(), isFirstSnap = true, notifiedPeerLike = false, notifiedClosed = false;
  let voiceStarted = false, voiceChatOpen = false, matchMicMuted = false, voiceUnread = 0, lastPeerMsgTxt = '', curPeerUid = null;

  const endAndExitMatch = async () => {
    clearInterval(lcMatchTimer);
    mRef.off('value', onVal);
    stopLcVoice();
    if (curPeerUid) root.child(`litchat/matchInvites/${curPeerUid}/${mid}`).remove().catch(() => {});
    await mRef.update({ callEnded: true, closedBy: me.uid }).catch(() => {});
    lcActiveMatchId = null;
    renderLitChatPage();
  };

  const onVal = mRef.on('value', s => {
    const m = s.val();
    if (!m || viewMode !== 'litchat' || lcActiveMatchId !== mid) { mRef.off('value', onVal); return; }
    const peerUid = m.u1 === me.uid ? m.u2 : m.u1;
    curPeerUid = peerUid;
    const pProf = getLcProfile(peerUid);
    const iLiked = !!m.likes?.[me.uid], peerLiked = !!m.likes?.[peerUid];
    const unlocked = !!m.unlocked || (iLiked && peerLiked);
    if (iLiked && peerLiked && !m.unlocked) mRef.child('unlocked').set(true).catch(() => {});
    const peerClosed = !!m.closedBy && m.closedBy !== me.uid;
    const isVoiceCall = m.type === 'voice' && !m.callEnded && !peerClosed;
    if (peerClosed && !notifiedClosed) {
      notifiedClosed = true;
      stopLcVoice();
      clearInterval(lcMatchTimer);
      showToast('👋 Đối phương đã kết thúc cuộc trò chuyện!', 'amber');
    }

    if (peerLiked && !notifiedPeerLike) {
      notifiedPeerLike = true;
      if (!iLiked) {
        showToast('💘 Đối phương vừa nhấn ❤️ Thích bạn!', 'blue');
        if (typeof playRingtoneId === 'function') playRingtoneId('crystal');
      }
    }

    if (!mounted) {
      mounted = true;
      wrap.replaceChildren();
      const shell = el('div', 'sm:rounded-2xl overflow-hidden flex flex-col text-white shadow-2xl border border-white/10 h-full sm:h-[calc(100dvh-96px)] sm:min-h-[540px] relative');
      shell.id = 'lcMatchShell';
      shell.style.background = isVoiceCall ? 'linear-gradient(180deg,#2e1065 0%,#4c1d95 50%,#1e1b4b 100%)' : '#120d1e';

      const hd = el('div', 'px-3.5 py-3 border-b border-white/10 flex items-center justify-between gap-2 bg-black/25 shrink-0');
      const l = el('div', 'flex items-center gap-2.5 min-w-0 flex-1 overflow-hidden');
      const exitB = el('button', 'w-9 h-9 rounded-full bg-white/10 hover:bg-white/20 flex items-center justify-center text-sm shrink-0');
      exitB.innerHTML = '<i class="fas fa-arrow-left"></i>';
      exitB.onclick = endAndExitMatch;
      const avSlot = el('div', 'shrink-0'); avSlot.id = 'lcmAvSlot';
      const info = el('div', 'min-w-0 flex-1');
      info.innerHTML = `<div id="lcmName" class="font-extrabold text-sm truncate"></div><div id="lcmSub" class="text-[11px] text-violet-300 font-bold truncate"></div>`;
      l.append(exitB, avSlot, info);

      const r = el('div', 'flex items-center gap-2 shrink-0');
      const clock = el('span', 'px-2.5 py-1 rounded-full bg-amber-500/20 text-amber-300 text-xs font-extrabold tabular-nums'); clock.id = 'lcmClock';
      const likeB = el('button', 'px-3 py-1.5 rounded-full text-xs font-bold transition'); likeB.id = 'lcmLikeBtn';
      r.append(clock, likeB);
      hd.append(l, r);

      const banner = el('div', 'hidden px-3.5 py-2 text-xs font-bold text-center shrink-0'); banner.id = 'lcmBanner';

      // Giao diện Gọi thoại 7 phút chuẩn Litmatch
      const voiceStage = el('div', 'hidden flex-1 flex flex-col items-center justify-between p-6 text-center'); voiceStage.id = 'lcmVoiceStage';
      voiceStage.innerHTML = `
        <div class="px-4 py-1.5 rounded-full bg-pink-500/25 border border-pink-400/40 text-pink-200 text-xs font-bold">
          7 phút trò chuyện · Cả hai nhấn ❤️ Thích để mở khóa kết nối
        </div>
        <div class="flex items-center justify-center gap-6 sm:gap-10 py-4">
          <div class="flex flex-col items-center gap-2 w-28">
            <div id="lcmMyCallAv" class="rounded-full ring-4 ring-violet-400/50 shadow-2xl"></div>
            <span class="text-xs font-bold text-white/85 truncate max-w-full">Bạn</span>
          </div>
          <div class="flex flex-col items-center gap-2 w-28">
            <div id="lcmPeerCallAv" class="rounded-full ring-4 ring-pink-400/50 shadow-2xl"></div>
            <span id="lcmPeerCallName" class="text-xs font-bold text-white/85 truncate max-w-full"></span>
          </div>
        </div>
        <div class="space-y-4 w-full max-w-xs">
          <div class="px-4 py-2 rounded-2xl bg-white/10 text-xs text-white/85">Sau khi gác máy, bạn sẽ chuyển sang nhắn tin</div>
          <div class="flex items-center justify-center gap-6">
            <button type="button" id="lcmCallMic" class="w-14 h-14 rounded-full bg-white/15 hover:bg-white/25 text-white text-lg flex items-center justify-center shadow-lg"><i class="fas fa-microphone"></i></button>
            <button type="button" id="lcmCallHang" class="w-16 h-16 rounded-full bg-gradient-to-tr from-rose-600 to-pink-500 hover:brightness-110 text-white text-xl flex items-center justify-center shadow-xl"><i class="fas fa-phone-slash"></i></button>
            <button type="button" id="lcmCallSpk" class="w-14 h-14 rounded-full bg-white/15 hover:bg-white/25 text-white text-lg flex items-center justify-center shadow-lg"><i class="fas fa-volume-up"></i></button>
          </div>
          <button type="button" id="lcmMsgPreview" class="hidden w-full py-2 px-3 rounded-2xl bg-sky-500/25 border border-sky-400/50 text-xs font-bold text-sky-100 truncate animate-pulse"></button>
          <button type="button" id="lcmToggleChat" class="text-xs font-bold text-violet-200 hover:underline pt-1">💬 Mở khung nhắn tin trong khi gọi</button>
        </div>`;

      // Khung chat full chiều cao (không cụt ngũn)
      const chatWrap = el('div', 'flex-1 min-h-0 flex flex-col'); chatWrap.id = 'lcmChatWrap';
      const msgBox = el('div', 'flex-1 min-h-0 overflow-y-auto lc-chat-scroll p-3.5 space-y-2'); msgBox.id = 'lcmMsgBox';
      const form = el('form', 'p-2.5 border-t border-white/10 flex items-center gap-2 bg-[#18191B] shrink-0 msg-safe-bot');
      const inp = el('input', 'flex-1 bg-[#242526] border border-white/10 rounded-full px-4 py-2 text-xs sm:text-sm outline-none');
      inp.id = 'lcmInp'; inp.placeholder = 'Nhắn tin...';
      const sb = el('button', 'w-9 h-9 rounded-full bg-violet-600 text-white flex items-center justify-center text-sm shrink-0');
      sb.type = 'submit'; sb.innerHTML = '<i class="fas fa-paper-plane"></i>';
      form.onsubmit = e => {
        e.preventDefault(); const t = inp.value.trim(); if (!t) return;
        const curUnlocked = $('lcmLikeBtn').dataset.unlocked === '1';
        if (!curUnlocked && Date.now() >= m.expiresAt) return showToast('⏱️ Đã hết thời gian! Cả hai nhấn ❤️ Thích để tiếp tục.', 'amber');
        inp.value = ''; mRef.child('messages').push({ uid: me.uid, text: t, at: TS });
      };
      form.append(inp, sb);
      chatWrap.append(msgBox, form);

      shell.append(hd, banner, voiceStage, chatWrap);
      wrap.append(shell);

      $('lcmMyCallAv').replaceChildren(makeLcAvatar(me.uid, 'w-20 h-20 sm:w-24 sm:h-24 text-3xl', false, true));
      $('lcmCallMic').onclick = () => {
        matchMicMuted = !matchMicMuted;
        if (lcLocalVoiceStream) lcLocalVoiceStream.getAudioTracks().forEach(t => t.enabled = !matchMicMuted);
        $('lcmCallMic').innerHTML = matchMicMuted ? '<i class="fas fa-microphone-slash text-rose-400"></i>' : '<i class="fas fa-microphone"></i>';
      };
      $('lcmCallSpk').onclick = () => {
        lcMatchSpeakerMute = !lcMatchSpeakerMute;
        const au = $('lcMatchRemoteAudio'); if (au) au.muted = lcMatchSpeakerMute;
        $('lcmCallSpk').innerHTML = lcMatchSpeakerMute ? '<i class="fas fa-volume-mute text-rose-400"></i>' : '<i class="fas fa-volume-up"></i>';
      };
      const syncVoiceChatBadge = () => {
        const pv = $('lcmMsgPreview'), tg = $('lcmToggleChat');
        if (!pv || !tg) return;
        if (voiceUnread > 0 && !voiceChatOpen) {
          pv.textContent = `💬 Đối phương nhắn: "${lastPeerMsgTxt || 'Tin nhắn mới'}"`;
          pv.classList.remove('hidden');
          tg.innerHTML = `💬 Mở khung nhắn tin <span class="ml-1 px-1.5 py-0.5 rounded-full bg-rose-500 text-white text-[10px]">${voiceUnread} mới</span>`;
        } else {
          pv.classList.add('hidden');
          tg.textContent = '💬 Mở khung nhắn tin trong khi gọi';
        }
      };
      $('lcmMsgPreview').onclick = () => $('lcmToggleChat').click();
      $('lcmCallHang').onclick = endAndExitMatch;
      $('lcmToggleChat').onclick = () => {
        voiceChatOpen = !voiceChatOpen;
        if (voiceChatOpen) voiceUnread = 0;
        syncVoiceChatBadge();
        $('lcmVoiceStage').classList.toggle('hidden', voiceChatOpen);
        $('lcmChatWrap').classList.toggle('hidden', !voiceChatOpen);
        if (voiceChatOpen) {
          if (!$('lcmBackToCall')) {
            const b = el('button', 'py-1.5 bg-violet-600/30 text-violet-200 text-xs font-bold text-center border-b border-white/10', '← Quay lại màn hình Gọi thoại');
            b.id = 'lcmBackToCall';
            b.onclick = () => $('lcmToggleChat').click();
            $('lcmChatWrap').prepend(b);
          }
          const mb = $('lcmMsgBox');
          if (mb) setTimeout(() => { mb.scrollTop = mb.scrollHeight; $('lcmInp')?.focus(); }, 20);
        }
      };
      wrap._syncVoiceChatBadge = syncVoiceChatBadge;

      if (!unlocked) {
        const tick = () => {
          const left = Math.max(0, Math.ceil((m.expiresAt - Date.now()) / 1000));
          clock.textContent = `${String(Math.floor(left / 60)).padStart(2, '0')}:${String(left % 60).padStart(2, '0')}`;
          if (left <= 0) {
            clearInterval(lcMatchTimer);
            inp.disabled = true;
            inp.placeholder = 'Hết giờ! Nhấn ❤️ Thích để mở kết nối...';
            const bn = $('lcmBanner');
            if (bn && bn.classList.contains('hidden')) {
              bn.className = 'px-3.5 py-2 bg-amber-500/20 border-b border-amber-400/35 text-xs text-amber-200 font-bold flex items-center justify-between gap-2 shrink-0';
              const acts = el('div', 'flex items-center gap-1.5 shrink-0');
              const lk = el('button', 'px-2.5 py-1 rounded-lg bg-rose-600 text-white', '❤️ Thích');
              lk.onclick = () => mRef.child(`likes/${me.uid}`).set(true);
              const lv = el('button', 'px-2.5 py-1 rounded-lg bg-white/15 text-white', 'Rời phòng');
              lv.onclick = endAndExitMatch;
              acts.append(lk, lv);
              bn.replaceChildren(el('span', '', '⏱️ Đã hết thời gian!'), acts);
            }
          }
        };
        tick(); lcMatchTimer = setInterval(tick, 1000);
      }
    }

    const showDirect = !unlocked && !!m.direct;
    const peerAvNode = (sz, dot = false) => unlocked ? makeAvatar(peerUid, sz, dot) : makeLcAvatar(peerUid, sz, showDirect, !showDirect);
    const peerDispName = unlocked ? (users[peerUid]?.name || pProf.alias) : (showDirect ? pProf.alias : pProf.anonAlias);

    // Cập nhật trạng thái header & thông báo Thích 1 bên / 2 bên
    $('lcmAvSlot').replaceChildren(peerAvNode('w-10 h-10 text-xl', showDirect || unlocked));
    $('lcmName').textContent = peerDispName;
    $('lcmSub').textContent = unlocked ? '💖 Đã kết nối!' : (isVoiceCall ? '📞 Gọi thoại 7p' : '💬 Nhắn tin 2p');

    const likeB = $('lcmLikeBtn');
    likeB.dataset.liked = iLiked ? '1' : '0';
    likeB.dataset.unlocked = unlocked ? '1' : '0';
    likeB.className = `px-3 py-1.5 rounded-full text-xs font-bold transition ${iLiked ? 'bg-rose-600 text-white' : 'bg-white/10 hover:bg-rose-600/30 text-rose-300'}`;
    likeB.textContent = iLiked ? '❤️ Đã thích' : '❤️ Thích';
    likeB.onclick = () => mRef.child(`likes/${me.uid}`).set(iLiked ? null : true);

    const banner = $('lcmBanner');
    const isExpired = !unlocked && Date.now() >= m.expiresAt;
    if (peerClosed && !unlocked) {
      banner.className = 'px-3.5 py-2.5 bg-red-500/20 border-b border-red-400/40 text-xs text-red-200 font-bold flex items-center justify-between gap-2 shrink-0';
      banner.replaceChildren(el('span', '', '👋 Đối phương đã từ chối hoặc rời phòng.'), (() => {
        const b = el('button', 'px-3 py-1 rounded-lg bg-white/15 hover:bg-white/25 text-white shrink-0', 'Rời phòng');
        b.onclick = endAndExitMatch; return b;
      })());
      if ($('lcmInp')) { $('lcmInp').disabled = true; $('lcmInp').placeholder = 'Cuộc trò chuyện đã kết thúc'; }
    } else if (unlocked) {
      clearInterval(lcMatchTimer);
      $('lcmClock').textContent = '∞';
      if ($('lcmInp')) { $('lcmInp').disabled = false; $('lcmInp').placeholder = 'Nhắn tin...'; }
      banner.className = 'px-3.5 py-2 bg-emerald-500/20 border-b border-emerald-500/35 text-xs text-emerald-300 font-bold flex items-center justify-between gap-2 shrink-0';
      banner.replaceChildren(el('span', '', m.direct ? '🎉 Cả hai cùng thích nhau! Đã mở khóa trò chuyện không giới hạn.' : '🎉 Cả hai cùng thích nhau! Đã mở khóa danh tính.'), (() => {
        const b = el('button', 'px-3 py-1 rounded-lg bg-emerald-600 text-white shrink-0', '💬 Qua Đoạn chat');
        b.onclick = () => { clearInterval(lcMatchTimer); mRef.off('value', onVal); stopLcVoice(); lcActiveMatchId = null; openChat(peerUid); };
        return b;
      })());
    } else if (peerLiked) {
      banner.className = 'px-3.5 py-2 bg-rose-500/25 border-b border-rose-400/40 text-xs text-rose-200 font-bold text-center shrink-0 animate-pulse';
      banner.textContent = '💘 Đối phương vừa nhấn ❤️ Thích bạn! Nhấn ❤️ Thích lại để mở khóa trò chuyện!';
    } else if (iLiked) {
      banner.className = 'px-3.5 py-2 bg-violet-500/20 border-b border-violet-400/30 text-xs text-violet-200 font-bold text-center shrink-0';
      banner.textContent = '💖 Bạn đã nhấn Thích — Đang chờ đối phương phản hồi...';
    } else if (isExpired) {
      banner.className = 'px-3.5 py-2 bg-amber-500/20 border-b border-amber-400/35 text-xs text-amber-200 font-bold flex items-center justify-between gap-2 shrink-0';
      const acts = el('div', 'flex items-center gap-1.5 shrink-0');
      const lk = el('button', 'px-2.5 py-1 rounded-lg bg-rose-600 text-white', '❤️ Thích');
      lk.onclick = () => mRef.child(`likes/${me.uid}`).set(true);
      const lv = el('button', 'px-2.5 py-1 rounded-lg bg-white/15 text-white', 'Rời phòng');
      lv.onclick = endAndExitMatch;
      acts.append(lk, lv);
      banner.replaceChildren(el('span', '', '⏱️ Đã hết thời gian!'), acts);
      if ($('lcmInp')) { $('lcmInp').disabled = true; $('lcmInp').placeholder = 'Hết giờ! Nhấn ❤️ Thích để mở kết nối...'; }
    } else {
      banner.className = 'hidden';
    }

    // Chuyển qua lại giữa Màn hình Gọi thoại 7p & Nhắn tin
    $('lcmPeerCallAv').replaceChildren(peerAvNode('w-20 h-20 sm:w-24 sm:h-24 text-3xl', false));
    $('lcmPeerCallName').textContent = peerDispName;
    $('lcmMyCallAv').replaceChildren(unlocked ? makeAvatar(me.uid, 'w-20 h-20 sm:w-24 sm:h-24 text-3xl', false) : makeLcAvatar(me.uid, 'w-20 h-20 sm:w-24 sm:h-24 text-3xl', showDirect, !showDirect));
    $('lcmVoiceStage').classList.toggle('hidden', !isVoiceCall || voiceChatOpen);
    $('lcmChatWrap').classList.toggle('hidden', isVoiceCall && !voiceChatOpen);

    if (isVoiceCall && !voiceStarted) {
      voiceStarted = true;
      startLcMatchVoice(mid, peerUid, m.u1 === me.uid);
    }

    // Nối thêm tin nhắn mới + báo tin nhắn mới khi đang gọi 7p
    const msgBox = $('lcmMsgBox');
    let added = false;
    Object.entries(m.messages || {}).forEach(([k, msg]) => {
      if (renderedMsgs.has(k)) return;
      renderedMsgs.add(k); added = true;
      const isMe = msg.uid === me.uid;
      if (!isFirstSnap && !isMe && isVoiceCall && !voiceChatOpen) {
        voiceUnread++;
        lastPeerMsgTxt = msg.text || '';
        const sender = unlocked ? (users[peerUid]?.name || pProf.alias) : (showDirect ? pProf.alias : pProf.anonAlias);
        showToast(`💬 ${sender}: ${lastPeerMsgTxt}`, 'blue');
        if (typeof playRingtoneId === 'function') playRingtoneId('default');
      }
      const row = el('div', `flex ${isMe ? 'justify-end' : 'justify-start'}`);
      row.append(el('div', `max-w-[78%] px-3.5 py-2 rounded-2xl text-xs sm:text-sm ${isMe ? 'bg-violet-600 text-white' : 'bg-[#242526]'}`, msg.text || ''));
      msgBox.append(row);
    });
    while (msgBox.children.length > 100) msgBox.firstChild.remove();
    isFirstSnap = false;
    wrap._syncVoiceChatBadge?.();
    if (added) setTimeout(() => { msgBox.scrollTop = msgBox.scrollHeight; }, 10);
  });
}

async function startLcMatchVoice(mid, peerUid, isCaller) {
  try {
    lcLocalVoiceStream = await navigator.mediaDevices.getUserMedia({ audio: true });
    const pc = new RTCPeerConnection({ iceServers: typeof getRtcIceServers === 'function' ? getRtcIceServers() : [{ urls: 'stun:stun.l.google.com:19302' }] });
    lcVoicePeers[mid] = pc;
    lcLocalVoiceStream.getTracks().forEach(t => pc.addTrack(t, lcLocalVoiceStream));
    pc.ontrack = e => {
      let au = $('lcMatchRemoteAudio');
      if (!au) { au = el('audio', 'hidden'); au.id = 'lcMatchRemoteAudio'; au.autoplay = true; document.body.append(au); }
      au.muted = lcMatchSpeakerMute;
      au.srcObject = e.streams[0]; au.play().catch(() => {});
    };
    const sigRef = root.child(`litchat/matches/${mid}/signals`);
    pc.onicecandidate = e => { if (e.candidate) sigRef.push({ uid: me.uid, ice: e.candidate.toJSON() }); };
    if (isCaller) {
      const offer = await pc.createOffer(); await pc.setLocalDescription(offer);
      await sigRef.push({ uid: me.uid, offer: { type: offer.type, sdp: offer.sdp } });
    }
    const fn = sigRef.on('value', async s => {
      for (const item of Object.values(s.val() || {})) {
        if (!item || item.uid === me.uid) continue;
        if (item.offer && !isCaller && !pc.remoteDescription) {
          await pc.setRemoteDescription(new RTCSessionDescription(item.offer));
          const ans = await pc.createAnswer(); await pc.setLocalDescription(ans);
          await sigRef.push({ uid: me.uid, answer: { type: ans.type, sdp: ans.sdp } });
        } else if (item.answer && isCaller && !pc.remoteDescription) {
          await pc.setRemoteDescription(new RTCSessionDescription(item.answer));
        } else if (item.ice && pc.remoteDescription) {
          pc.addIceCandidate(new RTCIceCandidate(item.ice)).catch(() => {});
        }
      }
    });
    lcVoiceSignalsUnsub = () => sigRef.off('value', fn);
  } catch (_) { showToast('Hãy cấp quyền Micro để nói chuyện trong cuộc gọi 7 phút!', 'amber'); }
}

/* ================== TAB 3: BẢNG TIN & AVATAR ẨN DANH (CẢM XÚC, TAG @TÊN, TRẢ LỜI, THÔNG BÁO) ================== */
const _lcOpenCmtPids = new Set(), _lcCmtDrafts = {}, _lcExpThreads = new Set(), _lcReplyState = {}, _lcRepDrafts = {};
let _lcHiddenPosts = JSON.parse(localStorage.getItem('lcHiddenPosts') || '{}'), _lcFeedPostDraft = '';

function canViewLcPost(p) {
  if (!p) return false;
  if (p.uid === me?.uid) return true;
  if (!p.privacy || p.privacy === 'public') return true;
  if (p.privacy === 'friends') return !!friendsMap[me?.uid]?.[p.uid];
  return false;
}

let _lcHashtagFilter = '';

function openLcPostMenuSheet(pid, p, pRef) {
  $('lcPostSheet')?.remove();
  const isMine = p.uid === me.uid;
  const ov = el('div', 'fixed inset-0 z-[115] bg-black/75 backdrop-blur-sm flex items-end sm:items-center justify-center p-0 sm:p-4');
  ov.id = 'lcPostSheet';
  const sheet = el('div', 'glass-card w-full max-w-md rounded-b-none sm:rounded-2xl p-4 pb-6 space-y-1.5');
  sheet.innerHTML = `<div class="w-10 h-1 rounded-full bg-white/25 mx-auto mb-2"></div>`;
  const mk = (ic, txt, cls, fn) => {
    const b = el('button', `w-full flex items-center gap-3.5 p-3.5 rounded-xl hover:bg-white/10 text-left font-bold text-sm ${cls}`);
    b.type = 'button'; b.innerHTML = `<i class="fas ${ic} w-5 text-center text-base"></i><span>${txt}</span>`;
    b.onclick = () => { ov.remove(); fn(); }; return b;
  };
  if (isMine) {
    sheet.append(
      mk('fa-globe', 'Chỉnh sửa ai có thể xem', '', () => openLcPostPrivacySheet(pid, p, pRef)),
      mk('fa-trash-alt', 'Xóa', 'text-rose-400', () => openLcPostDeleteSheet(pid, p, pRef))
    );
  } else {
    sheet.append(
      mk('fa-heart-broken', 'Không thích', '', () => openLcDislikeSheet(pid)),
      mk('fa-comment-dots', 'Báo cáo', 'text-amber-300', () => showToast('Cảm ơn bạn! Đã gửi báo cáo ẩn danh tới quản trị viên.', 'emerald'))
    );
  }
  const cancel = el('button', 'w-full py-3 mt-2 rounded-full bg-white/10 hover:bg-white/15 font-bold text-sm', 'Hủy');
  cancel.onclick = () => ov.remove();
  sheet.append(cancel);
  ov.append(sheet); document.body.append(ov);
  ov.onclick = e => { if (e.target === ov) ov.remove(); };
}

function openLcPostDeleteSheet(pid, p, pRef) {
  $('lcPostDelSheet')?.remove();
  const ov = el('div', 'fixed inset-0 z-[116] bg-black/75 backdrop-blur-sm flex items-end sm:items-center justify-center p-0 sm:p-4');
  ov.id = 'lcPostDelSheet';
  const sheet = el('div', 'glass-card w-full max-w-md rounded-b-none sm:rounded-2xl p-4 pb-6 space-y-1.5');
  sheet.innerHTML = `<div class="w-10 h-1 rounded-full bg-white/25 mx-auto mb-2"></div>`;
  const mk = (ic, txt, cls, fn) => {
    const b = el('button', `w-full flex items-center gap-3.5 p-3.5 rounded-xl hover:bg-white/10 text-left font-bold text-sm ${cls}`);
    b.type = 'button'; b.innerHTML = `<i class="fas ${ic} w-5 text-center text-base"></i><span>${txt}</span>`;
    b.onclick = () => { ov.remove(); fn(); }; return b;
  };
  sheet.append(
    mk('fa-edit', 'Xóa và chỉnh sửa', '', async () => {
      _lcFeedPostDraft = p.text || '';
      await pRef.remove().catch(fail);
      openLcCreatePostModal(p);
    }),
    mk('fa-trash-alt', 'Xác nhận xóa', 'text-rose-400', async () => {
      await pRef.remove().catch(fail);
      showToast('Đã xóa bài viết ẩn danh');
    }),
    mk('fa-lock', 'Chỉ mình tôi', '', async () => {
      await pRef.child('privacy').set('onlyme').catch(fail);
      showToast('🔒 Đã chuyển bài viết sang chế độ Chỉ mình tôi', 'emerald');
    })
  );
  const cancel = el('button', 'w-full py-3 mt-2 rounded-full bg-white/10 hover:bg-white/15 font-bold text-sm', 'Hủy');
  cancel.onclick = () => ov.remove();
  sheet.append(cancel);
  ov.append(sheet); document.body.append(ov);
  ov.onclick = e => { if (e.target === ov) ov.remove(); };
}

function openLcPostPrivacySheet(pid, p, pRef) {
  $('lcPostPrivSheet')?.remove();
  const cur = p.privacy || 'public';
  const ov = el('div', 'fixed inset-0 z-[116] bg-black/75 backdrop-blur-sm flex items-end sm:items-center justify-center p-0 sm:p-4');
  ov.id = 'lcPostPrivSheet';
  const sheet = el('div', 'glass-card w-full max-w-md rounded-b-none sm:rounded-2xl p-5 space-y-3');
  sheet.innerHTML = `<div class="w-10 h-1 rounded-full bg-white/25 mx-auto"></div><h3 class="font-extrabold text-base text-center">Ai có thể xem bài đăng này?</h3>`;
  [
    ['public', 'fa-globe', 'Công khai', 'Mọi người trên LitChat'],
    ['friends', 'fa-user', 'Bạn bè', 'Chỉ bạn bè trên S-Chat'],
    ['onlyme', 'fa-lock', 'Riêng tư', 'Chỉ tôi']
  ].forEach(([val, ic, title, sub]) => {
    const on = cur === val;
    const b = el('button', `w-full flex items-center justify-between gap-3 p-3.5 rounded-2xl border text-left ${on ? 'bg-violet-600/20 border-violet-500' : 'bg-[#242526] border-white/10 hover:bg-white/5'}`);
    b.type = 'button';
    b.innerHTML = `<div class="flex items-center gap-3.5"><i class="fas ${ic} text-lg w-6 text-center text-gray-300"></i><div><div class="font-bold text-sm">${title}</div><div class="text-xs text-gray-400">${sub}</div></div></div><span class="w-6 h-6 rounded-full flex items-center justify-center text-xs font-bold ${on ? 'bg-violet-600 text-white' : 'border border-gray-500 text-transparent'}">✓</span>`;
    b.onclick = async () => {
      await pRef.child('privacy').set(val).catch(fail);
      ov.remove();
      showToast(`Đã đổi quyền xem: ${title}`, 'emerald');
    };
    sheet.append(b);
  });
  ov.append(sheet); document.body.append(ov);
  ov.onclick = e => { if (e.target === ov) ov.remove(); };
}

function openLcDislikeSheet(pid) {
  $('lcDislikeSheet')?.remove();
  const ov = el('div', 'fixed inset-0 z-[116] bg-black/75 backdrop-blur-sm flex items-end sm:items-center justify-center p-0 sm:p-4');
  ov.id = 'lcDislikeSheet';
  const sheet = el('div', 'glass-card w-full max-w-md rounded-b-none sm:rounded-2xl p-5 space-y-2.5');
  sheet.innerHTML = `<div class="w-10 h-1 rounded-full bg-white/25 mx-auto"></div><h3 class="font-extrabold text-base text-center pb-1">Lý do không thích</h3>`;
  ['Nội dung nhạy cảm', 'Nội dung rõ ràng', 'Ngôn ngữ xúc phạm', 'Nội dung lặp lại', 'Không có lý do'].forEach(reason => {
    const b = el('button', 'w-full flex items-center gap-3 p-3.5 rounded-2xl bg-[#242526] hover:bg-violet-600/20 border border-white/10 text-left text-sm font-bold');
    b.type = 'button';
    b.innerHTML = `<span class="w-5 h-5 rounded-full bg-white/10 text-[10px] flex items-center justify-center text-gray-300">✓</span><span>${reason}</span>`;
    b.onclick = () => {
      _lcHiddenPosts[pid] = 1;
      localStorage.setItem('lcHiddenPosts', JSON.stringify(_lcHiddenPosts));
      ov.remove();
      renderLitChatPage();
      showToast('Đã ẩn bài viết khỏi bảng tin ẩn danh của bạn', 'violet');
    };
    sheet.append(b);
  });
  ov.append(sheet); document.body.append(ov);
  ov.onclick = e => { if (e.target === ov) ov.remove(); };
}
const LC_REACTS = ['👍', '❤️', '😆', '😮', '😢', '😡'];
const LC_REACT_LBL = { '👍': 'Thích', '❤️': 'Yêu thích', '😆': 'Haha', '😮': 'Wow', '😢': 'Buồn', '😡': 'Phẫn nộ' };

let _lcNotifTab = 'all';
function openLcNotifModal(anchor) {
  const existing = document.querySelector('.lc-notif-pan');
  document.querySelectorAll('.u074-pan,.chat-menu,.u477-pk').forEach(x => x.remove());
  if (existing) return;
  if (typeof closeAccountMenu === 'function') closeAccountMenu();

  const pan = el('div', 'u074-pan lc-notif-pan !border-violet-500/35');
  const head = el('div', 'p-3.5 pb-2 space-y-2.5 border-b border-violet-500/20 shrink-0');
  const topRow = el('div', 'flex items-center justify-between gap-2');
  topRow.append(el('h3', 'font-extrabold text-lg text-violet-300', 'Thông báo ẩn danh'));
  const markAll = el('button', 'text-xs font-semibold text-violet-400 hover:underline shrink-0', 'Đánh dấu đã đọc');
  markAll.type = 'button';
  topRow.append(markAll);

  const tabs = el('div', 'flex gap-2');
  const tAll = el('button', 'px-3 py-1 rounded-full text-xs font-bold', 'Tất cả'); tAll.type = 'button';
  const tUn = el('button', 'px-3 py-1 rounded-full text-xs font-bold', 'Chưa đọc'); tUn.type = 'button';
  const syncTabs = () => {
    tAll.className = `px-3 py-1 rounded-full text-xs font-bold ${_lcNotifTab === 'all' ? 'bg-violet-600/30 text-violet-300' : 'text-gray-400 hover:bg-white/5'}`;
    tUn.className = `px-3 py-1 rounded-full text-xs font-bold ${_lcNotifTab === 'unread' ? 'bg-violet-600/30 text-violet-300' : 'text-gray-400 hover:bg-white/5'}`;
  };
  tabs.append(tAll, tUn);
  head.append(topRow, tabs);

  const body = el('div', 'p-2 overflow-y-auto no-scrollbar space-y-1 flex-1');
  pan.append(head, body);

  function drawList() {
    body.replaceChildren();
    const items = getLcNotifItems().filter(n => _lcNotifTab === 'all' || !lcNotifRead[n.id]);
    if (!items.length) {
      body.append(el('div', 'text-xs text-gray-400 py-8 text-center', _lcNotifTab === 'unread' ? 'Bạn đã đọc hết thông báo ẩn danh.' : 'Chưa có thông báo ẩn danh nào.'));
      return;
    }
    items.forEach(n => {
      const unread = !lcNotifRead[n.id];
      const row = el('div', `flex items-start gap-3 p-2.5 rounded-xl hover:bg-violet-500/10 cursor-pointer transition ${unread ? 'bg-violet-500/10' : 'opacity-75'}`);
      const avW = el('div', 'relative shrink-0');
      avW.append(makeLcAvatar(n.fromUid, 'w-11 h-11 text-lg', false, true));
      if (n.emoji) avW.append(el('span', 'absolute -bottom-0.5 -right-0.5 w-5 h-5 rounded-full bg-[#18191B] border border-violet-400/30 text-[11px] flex items-center justify-center shadow', n.emoji));

      const txt = el('div', 'flex-1 min-w-0 text-xs leading-snug');
      const line = el('div', 'break-words');
      line.append(el('b', 'font-bold text-violet-200', getLcProfile(n.fromUid).anonAlias), ' ', el('span', 'text-gray-300', n.text || ''));
      txt.append(line, el('div', `text-[11px] mt-1 ${unread ? 'text-violet-400 font-semibold' : 'text-gray-500'}`, fmtTime(n.at)));

      row.append(avW, txt);
      if (unread) row.append(el('span', 'w-2.5 h-2.5 rounded-full bg-violet-500 shrink-0 self-center'));
      row.onclick = () => {
        lcNotifRead[n.id] = 1; localStorage.setItem('lcNotifRead', JSON.stringify(lcNotifRead));
        pan.remove();
        if (n.pid) {
          lcTab = 'feed'; _lcOpenCmtPids.add(n.pid);
          renderLitChatPage();
          setTimeout(() => document.querySelector(`[data-lc-pid="${n.pid}"]`)?.scrollIntoView({ behavior: 'smooth', block: 'center' }), 80);
        }
      };
      body.append(row);
    });
  }

  tAll.onclick = e => { e.stopPropagation(); _lcNotifTab = 'all'; syncTabs(); drawList(); };
  tUn.onclick = e => { e.stopPropagation(); _lcNotifTab = 'unread'; syncTabs(); drawList(); };
  markAll.onclick = e => {
    e.stopPropagation();
    getLcNotifItems().forEach(n => { lcNotifRead[n.id] = 1; });
    localStorage.setItem('lcNotifRead', JSON.stringify(lcNotifRead));
    drawList();
    renderLitChatPage();
  };

  syncTabs(); drawList();
  const rect = anchor ? anchor.getBoundingClientRect() : { left: innerWidth - 48, right: innerWidth - 16, top: 80, bottom: 116, width: 36 };
  positionMenu(pan, rect, false, 16);
  setTimeout(() => document.addEventListener('click', function h(e) {
    if (!document.body.contains(pan)) { document.removeEventListener('click', h); return; }
    if (!pan.contains(e.target) && (!anchor || !anchor.contains(e.target))) {
      pan.remove();
      document.removeEventListener('click', h);
    }
  }), 50);
}

function appendLcPlainWithHashtags(container, seg) {
  if (!seg) return;
  const re = /(#[A-Za-z0-9_\u00C0-\u1EF9]+)/g;
  let last = 0, m;
  while ((m = re.exec(seg)) !== null) {
    if (m.index > last) container.append(document.createTextNode(seg.slice(last, m.index)));
    const tag = m[1], btn = el('button', 'text-violet-400 hover:underline font-bold inline p-0 bg-transparent border-0', tag);
    btn.type = 'button';
    btn.onclick = e => { e.stopPropagation(); _lcHashtagFilter = tag.toLowerCase(); renderLitChatPage(); };
    container.append(btn);
    last = re.lastIndex;
  }
  if (last < seg.length) container.append(document.createTextNode(seg.slice(last)));
}

function appendLcAnonText(container, text, anonPool) {
  if (!text) return;
  const list = [...anonPool].sort((a, b) => b.name.length - a.name.length);
  if (!list.length) { appendLcPlainWithHashtags(container, text); return; }
  const low = text.toLowerCase();
  let i = 0;
  while (i < text.length) {
    const at = text.indexOf('@', i);
    if (at === -1) { appendLcPlainWithHashtags(container, text.slice(i)); break; }
    const after = low.slice(at + 1);
    const hit = list.find(u => after.startsWith(u.low) && (!text[at + 1 + u.name.length] || /[\s.,!?:;)\]}'"-]/.test(text[at + 1 + u.name.length])));
    if (hit) {
      if (at > i) appendLcPlainWithHashtags(container, text.slice(i, at));
      container.append(el('span', 'text-violet-300 font-extrabold bg-violet-500/20 px-1.5 py-0.2 rounded-md', text.slice(at, at + 1 + hit.name.length)));
      i = at + 1 + hit.name.length;
    } else {
      appendLcPlainWithHashtags(container, text.slice(i, at + 1));
      i = at + 1;
    }
  }
}

function attachLcReactionPicker(btn, curReact, onPick) {
  let hvT = 0, hdT = 0, holdT = 0, held = false, bar = null;
  const close = () => { clearTimeout(hdT); if (bar) { bar.remove(); bar = null; } };
  const open = () => {
    clearTimeout(hdT);
    document.querySelectorAll('.u477-pk,.chat-menu').forEach(x => x.remove());
    bar = el('div', 'u477-pk flex items-center justify-around gap-1.5 w-auto px-2.5 py-1.5');
    bar.style.zIndex = '130';
    LC_REACTS.forEach(em => {
      const active = curReact === em;
      const eb = el('button', `w-9 h-9 rounded-full flex items-center justify-center text-xl transition hover:scale-125 ${active ? 'bg-violet-500/30 ring-2 ring-violet-400 scale-110' : ''}`, em);
      eb.type = 'button';
      eb.onclick = ev => { ev.stopPropagation(); close(); onPick(active ? null : em); };
      bar.append(eb);
    });
    bar.onmouseenter = () => clearTimeout(hdT);
    bar.onmouseleave = () => { hdT = setTimeout(close, 180); };
    positionMenu(bar, btn.getBoundingClientRect(), true);
    setTimeout(() => document.addEventListener('click', function h(ev) { if (bar && !bar.contains(ev.target) && !btn.contains(ev.target)) { close(); document.removeEventListener('click', h); } }), 40);
  };
  btn.onmouseenter = () => { hvT = setTimeout(open, 520); };
  btn.onmouseleave = () => { clearTimeout(hvT); hdT = setTimeout(close, 220); };
  btn.addEventListener('pointerdown', e => { if (e.pointerType === 'mouse') return; held = false; holdT = setTimeout(() => { held = true; open(); }, 450); });
  btn.addEventListener('pointerup', () => clearTimeout(holdT));
  btn.addEventListener('pointercancel', () => clearTimeout(holdT));
  btn.onclick = () => { if (held) { held = false; return; } clearTimeout(hvT); close(); onPick(curReact ? null : '👍'); };
}

function renderLcFeedAndAvatarTab(wrap) {
  const activeId = document.activeElement?.id || '';
  const myP = getLcProfile(me.uid);
  const allLocs = getLcLocationsSummary();

  const feedEntries = Object.entries(lcPosts)
    .filter(([pid, p]) => {
      if (_lcHiddenPosts[pid] || !canViewLcPost(p)) return false;
      if (_lcLocationSlug && (!p.location || toLcLocationSlug(p.location) !== _lcLocationSlug)) return false;
      if (_lcHashtagFilter && !(p.text || '').toLowerCase().includes(_lcHashtagFilter)) return false;
      return true;
    })
    .sort((a, b) => (b[1].at || 0) - (a[1].at || 0));

  if (_lcLocationSlug) {
    const locName = resolveLcLocationName(_lcLocationSlug);
    const authorsCount = new Set(feedEntries.map(([, p]) => p.uid)).size;
    const reactCount = feedEntries.reduce((sum, [, p]) => sum + Object.keys(p.likes || {}).length + Object.keys(p.comments || {}).length, 0);

    const hero = el('div', 'glass-card p-4 sm:p-5 space-y-3 border-violet-500/35 bg-gradient-to-br from-violet-900/25 via-transparent to-fuchsia-900/20');
    const topRow = el('div', 'flex items-center justify-between gap-2');
    const bk = el('button', 'px-3 py-1.5 rounded-full bg-[#242526] hover:bg-white/10 text-xs font-bold flex items-center gap-1.5');
    bk.type = 'button'; bk.innerHTML = '<i class="fas fa-arrow-left"></i><span>Tất cả bảng tin</span>';
    bk.onclick = exitLcLocationPage;
    const urlBadge = el('span', 'text-[11px] font-mono px-2.5 py-1 rounded-full bg-violet-500/20 text-violet-300 border border-violet-500/30', `/${_lcLocationSlug}/`);
    topRow.append(bk, urlBadge);

    const infoRow = el('div', 'flex flex-col sm:flex-row sm:items-center justify-between gap-3');
    const leftInfo = el('div', 'flex items-center gap-3 min-w-0');
    leftInfo.innerHTML = `<span class="w-12 h-12 rounded-2xl bg-gradient-to-br from-violet-600 to-fuchsia-500 text-white flex items-center justify-center text-xl shadow-lg shrink-0"><i class="fas fa-map-marker-alt"></i></span><div class="min-w-0"><h2 class="font-extrabold text-lg sm:text-xl truncate">${lcEsc(locName)}</h2><div class="text-xs text-gray-400">${feedEntries.length} bài viết · ${authorsCount} người ẩn danh · ${reactCount} tương tác</div></div>`;
    const postHereBtn = el('button', 'px-4 py-2 rounded-xl bg-violet-600 hover:bg-violet-500 text-white text-xs sm:text-sm font-bold shrink-0 shadow', `+ Đăng tại ${locName}`);
    postHereBtn.type = 'button';
    postHereBtn.onclick = () => openLcCreatePostModal(null, null, locName);
    infoRow.append(leftInfo, postHereBtn);
    hero.append(topRow, infoRow);

    if (allLocs.length > 1) {
      const locSwitch = el('div', 'flex items-center gap-1.5 overflow-x-auto no-scrollbar pt-2 border-t border-white/10');
      locSwitch.append(el('span', 'text-[11px] text-gray-400 font-bold shrink-0 mr-1', 'Tỉnh/thành khác:'));
      allLocs.forEach(item => {
        const on = item.slug === _lcLocationSlug;
        const pill = el('button', `px-3 py-1 rounded-full text-[11px] font-bold shrink-0 transition ${on ? 'bg-violet-600 text-white' : 'bg-[#242526] hover:bg-white/10 text-gray-300'}`, `📍 ${item.name} (${item.count})`);
        pill.type = 'button';
        pill.onclick = () => openLcLocationPage(item.name);
        locSwitch.append(pill);
      });
      hero.append(locSwitch);
    }
    wrap.append(hero);
  } else {
    const profCard = el('div', 'glass-card p-4 space-y-3 border-violet-500/20');
    const pTop = el('div', 'flex items-center justify-between gap-3');
    const pLeft = el('div', 'flex items-center gap-3 min-w-0');
    pLeft.append(makeLcAvatar(me.uid, 'w-14 h-14 text-2xl', true, true), (() => {
      const d = el('div', 'min-w-0');
      d.append(el('div', 'font-extrabold text-sm truncate', myP.anonAlias), el('div', 'text-xs text-gray-400 truncate', `${myP.gender || 'Ẩn'} · ${myP.region || 'Việt Nam'} (Danh tính ẩn danh)`));
      return d;
    })());
    const editB = el('button', 'px-3.5 py-2 rounded-xl bg-violet-600/20 hover:bg-violet-600/30 text-violet-300 text-xs font-bold shrink-0', '🎨 Đổi Avatar & Tên');
    editB.onclick = openLcAvatarModal;
    pTop.append(pLeft, editB);
    profCard.append(pTop);
    wrap.append(profCard);

    const comp = el('div', 'glass-card p-3.5 space-y-2.5');
    const cTop = el('div', 'flex items-center gap-2.5');
    const cTrig = el('button', 'flex-1 text-left bg-[#242526] hover:bg-white/10 border border-white/10 rounded-full px-4 py-2.5 text-xs sm:text-sm text-gray-400 truncate');
    cTrig.type = 'button';
    cTrig.textContent = _lcFeedPostDraft ? `Nháp: ${_lcFeedPostDraft}` : `${myP.anonAlias} ơi, bạn đang nghĩ gì?`;
    cTrig.onclick = () => openLcCreatePostModal();
    const cPostGo = el('button', 'px-3.5 py-2 rounded-full bg-violet-600 hover:bg-violet-500 text-white text-xs font-bold shrink-0', '+ Đăng');
    cPostGo.type = 'button'; cPostGo.onclick = () => openLcCreatePostModal();
    cTop.append(makeLcAvatar(me.uid, 'w-10 h-10 text-lg', false, true), cTrig, cPostGo);

    const cQuick = el('div', 'grid grid-cols-4 gap-1 pt-2 border-t border-white/10 text-[11px] font-bold text-gray-300');
    [
      ['🖼️ Ảnh', 'photo'],
      ['🎙️ Ghi âm', 'voice'],
      ['🎵 Nhạc', 'music'],
      ['📊 Hỏi / Aa', 'tools']
    ].forEach(([lb, act]) => {
      const b = el('button', 'py-1.5 rounded-xl hover:bg-white/5 truncate', lb); b.type = 'button';
      b.onclick = () => openLcCreatePostModal(null, act);
      cQuick.append(b);
    });
    comp.append(cTop, cQuick);
    wrap.append(comp);

    if (allLocs.length) {
      const locBar = el('div', 'glass-card px-3.5 py-2.5 flex items-center gap-2 overflow-x-auto no-scrollbar');
      locBar.append(el('span', 'text-[11px] font-bold text-gray-400 shrink-0', '📍 Tỉnh thành:'));
      allLocs.forEach(item => {
        const b = el('button', 'px-3 py-1 rounded-full bg-[#242526] hover:bg-violet-600/25 border border-white/10 hover:border-violet-500/40 text-xs font-bold text-violet-300 shrink-0 transition', `${item.name} (${item.count})`);
        b.type = 'button';
        b.onclick = () => openLcLocationPage(item.name);
        locBar.append(b);
      });
      wrap.append(locBar);
    }
  }

  if (_lcHashtagFilter) {
    const fBar = el('div', 'glass-card px-4 py-2.5 flex items-center justify-between text-xs border-violet-500/40');
    fBar.innerHTML = `<span>Đang lọc theo <b class="text-violet-400">${lcEsc(_lcHashtagFilter)}</b></span>`;
    const clr = el('button', 'text-gray-300 hover:text-white font-bold', '✕ Bỏ lọc');
    clr.onclick = () => { _lcHashtagFilter = ''; renderLitChatPage(); };
    fBar.append(clr);
    wrap.append(fBar);
  }

  if (_lcLocationSlug && !feedEntries.length) {
    const locName = resolveLcLocationName(_lcLocationSlug);
    const emp = el('div', 'glass-card p-8 text-center space-y-3');
    emp.append(
      el('div', 'text-3xl', '📍'),
      el('div', 'font-bold text-sm', `Chưa có bài viết nào được ghim tại ${locName}.`),
      (() => {
        const b = el('button', 'px-4 py-2 rounded-xl bg-violet-600 text-white text-xs font-bold', `+ Đăng bài đầu tiên tại ${locName}`);
        b.onclick = () => openLcCreatePostModal(null, null, locName);
        return b;
      })()
    );
    wrap.append(emp);
  }

  feedEntries.forEach(([pid, p]) => {
    const pRef = root.child(`litchat/posts/${pid}`);
    const ap = getLcProfile(p.uid);
    const likes = p.likes || {}, likeVals = Object.values(likes).map(v => v === true ? '👍' : v);
    const myReact = likes[me.uid] == null ? null : (likes[me.uid] === true ? '👍' : likes[me.uid]);
    const cmts = p.comments || {}, cEntries = Object.entries(cmts);
    const cmtOpen = _lcOpenCmtPids.has(pid) || cEntries.length > 0;

    const participantUids = new Set([p.uid, ...cEntries.map(([, c]) => c.uid)]);
    const anonPool = [...participantUids].map(u => {
      const nm = getLcProfile(u).anonAlias;
      return { uid: u, name: nm, low: nm.toLowerCase() };
    });

    const card = el('div', 'glass-card p-4 space-y-2.5');
    card.dataset.lcPid = pid;

    const hd = el('div', 'flex items-center justify-between');
    const l = el('div', 'flex items-center gap-2.5');
    const privTag = p.privacy === 'onlyme' ? ' · 🔒 Riêng tư' : (p.privacy === 'friends' ? ' · 👥 Bạn bè' : '');
    l.append(makeLcAvatar(p.uid, 'w-9 h-9 text-base', true, true), (() => {
      const d = el('div');
      d.append(el('div', 'font-bold text-sm text-violet-200', ap.anonAlias), el('div', 'text-[11px] text-gray-400', `${ap.region || 'Ẩn danh'} · ${fmtTime(p.at)}${privTag}`));
      return d;
    })());
    const moreBtn = el('button', 'w-8 h-8 rounded-full hover:bg-white/10 text-gray-400 hover:text-white flex items-center justify-center text-sm shrink-0');
    moreBtn.type = 'button'; moreBtn.innerHTML = '<i class="fas fa-ellipsis-v"></i>';
    moreBtn.onclick = () => openLcPostMenuSheet(pid, p, pRef);
    hd.append(l, moreBtn);
    card.append(hd);

    if (p.bg && p.text) {
      const bgBox = el('div', 'rounded-2xl p-6 min-h-[150px] flex items-center justify-center text-center text-base sm:text-lg font-extrabold text-white whitespace-pre-wrap break-words');
      bgBox.style.background = p.bg;
      appendLcAnonText(bgBox, p.text, anonPool);
      card.append(bgBox);
    } else if (p.text) {
      const tx = el('div', 'text-sm whitespace-pre-wrap break-words leading-relaxed');
      appendLcAnonText(tx, p.text, anonPool);
      card.append(tx);
    }
    if (p.location) {
      const locBtn = el('button', 'inline-flex items-center gap-1.5 text-xs font-bold text-violet-400 hover:text-violet-300 hover:underline w-fit cursor-pointer', `📍 ${p.location}`);
      locBtn.type = 'button';
      locBtn.title = `Xem tổng hợp bài viết tại ${p.location}`;
      locBtn.onclick = e => { e.stopPropagation(); openLcLocationPage(p.location); };
      card.append(locBtn);
    }
    if (safeImg(p.img)) { const im = el('img', 'max-h-72 rounded-xl object-contain bg-black/30 cursor-pointer'); im.src = safeImg(p.img); im.onclick = () => openLightbox(im.src); card.append(im); }
    if (p.audio) { const au = el('audio', 'w-full h-9'); au.controls = true; au.src = p.audio; card.append(au); }
    if (p.music && p.music.title) {
      const mc = el('div', 'p-2.5 rounded-xl bg-[#242526] border border-white/10 flex items-center justify-between gap-2.5');
      const ml = el('div', 'flex items-center gap-2.5 min-w-0');
      const art = el('img', 'w-10 h-10 rounded-lg object-cover shrink-0'); art.src = p.music.art || 'LOGO%20S-CHATTING.png';
      const mi = el('div', 'min-w-0'); mi.append(el('div', 'text-xs font-bold truncate', p.music.title), el('div', 'text-[11px] text-gray-400 truncate', p.music.artist || ''));
      ml.append(art, mi);
      const mp = el('button', 'w-8 h-8 rounded-full bg-violet-600 text-white text-xs flex items-center justify-center shrink-0');
      mp.type = 'button'; mp.innerHTML = '<i class="fas fa-play"></i>';
      mp.onclick = () => {
        if (window._lcFeedAu && window._lcFeedAu._pid === pid) {
          if (window._lcFeedAu.paused) { window._lcFeedAu.play(); mp.innerHTML = '<i class="fas fa-pause"></i>'; }
          else { window._lcFeedAu.pause(); mp.innerHTML = '<i class="fas fa-play"></i>'; }
          return;
        }
        if (window._lcFeedAu) window._lcFeedAu.pause();
        const au = new Audio(p.music.previewUrl); au._pid = pid; window._lcFeedAu = au;
        au.onended = () => { mp.innerHTML = '<i class="fas fa-play"></i>'; };
        au.play().then(() => { mp.innerHTML = '<i class="fas fa-pause"></i>'; }).catch(() => {});
      };
      mc.append(ml, mp); card.append(mc);
    }
    if (p.poll && Array.isArray(p.poll.options)) {
      const votes = p.pollVotes || {}, tot = Object.keys(votes).length, myV = votes[me.uid];
      const pBox = el('div', 'p-3 rounded-2xl bg-[#242526] border border-white/10 space-y-2');
      pBox.append(el('div', 'text-[11px] font-bold text-violet-300', `📊 Cái này hay cái kia? · ${tot} lượt chọn`));
      p.poll.options.forEach((opt, idx) => {
        const cnt = Object.values(votes).filter(v => v === idx).length, pct = tot ? Math.round((cnt / tot) * 100) : 0, on = myV === idx;
        const b = el('button', `w-full relative overflow-hidden rounded-xl border text-left px-3 py-2 text-xs font-bold flex items-center justify-between ${on ? 'border-violet-500' : 'border-white/10 hover:border-white/25'}`);
        b.type = 'button';
        const fill = el('span', `absolute inset-y-0 left-0 ${on ? 'bg-violet-600/35' : 'bg-white/10'}`); fill.style.width = pct + '%';
        b.append(fill, el('span', 'relative z-10', `${on ? '✓ ' : ''}${opt}`), el('span', 'relative z-10 text-[11px] opacity-80', `${cnt} (${pct}%)`));
        b.onclick = () => pRef.child(`pollVotes/${me.uid}`).set(on ? null : idx).catch(fail);
        pBox.append(b);
      });
      card.append(pBox);
    }

    if (likeVals.length || cEntries.length) {
      const sum = el('div', 'flex items-center justify-between text-xs text-gray-400 pt-1');
      const icons = [...new Set(likeVals)].slice(0, 3).join('');
      sum.append(el('span', '', likeVals.length ? `${icons} ${likeVals.length}` : ''), el('span', '', cEntries.length ? `${cEntries.length} bình luận` : ''));
      card.append(sum);
    }

    const isMine = p.uid === me.uid;
    const ft = el('div', `grid ${isMine ? 'grid-cols-2' : 'grid-cols-3'} gap-1 pt-2 border-t border-white/10 text-xs`);
    const lkB = el('button', `py-1.5 rounded-xl hover:bg-white/5 flex items-center justify-center gap-1.5 select-none ${myReact ? 'text-violet-400 font-bold' : 'text-gray-300'}`);
    lkB.type = 'button';
    lkB.append(el('span', '', myReact || '👍'), el('span', '', LC_REACT_LBL[myReact] || 'Thích'));
    attachLcReactionPicker(lkB, myReact, async em => {
      await pRef.child(`likes/${me.uid}`).set(em).catch(fail);
      if (em) pushLcNotif(p.uid, { type: 'postReact', pid, emoji: em, text: `đã thả cảm xúc ${em} vào bài viết ẩn danh của bạn.` });
    });

    const cmtWrap = el('div', `pt-2.5 border-t border-white/10 space-y-2.5 ${cmtOpen ? '' : 'hidden'}`);
    const cmB = el('button', `py-1.5 rounded-xl hover:bg-white/5 flex items-center justify-center gap-1.5 font-semibold ${cmtOpen ? 'text-violet-300' : 'text-gray-300'}`);
    cmB.type = 'button'; cmB.innerHTML = '<i class="far fa-comment"></i><span>Bình luận</span>';
    cmB.onclick = () => {
      if (_lcOpenCmtPids.has(pid)) { _lcOpenCmtPids.delete(pid); cmtWrap.classList.add('hidden'); }
      else { _lcOpenCmtPids.add(pid); cmtWrap.classList.remove('hidden'); setTimeout(() => $(`lcCmtInp_${pid}`)?.focus(), 30); }
    };

    ft.append(lkB, cmB);
    if (!isMine) {
      const chB = el('button', 'py-1.5 rounded-xl hover:bg-white/5 flex items-center justify-center gap-1 font-bold text-violet-400', '✨ Chat 2p');
      chB.type = 'button';
      chB.onclick = () => createDirectLcMatch(p.uid, 'text');
      ft.append(chB);
    }
    card.append(ft);

    // Helper tạo ô nhập bình luận / trả lời (có Emoji + Ảnh + Gợi ý tag @Tên ẩn danh)
    const buildLcCmtBox = (inpId, ph, initVal, onDraft, onSubmit) => {
      const box = el('div', 'relative space-y-1.5');
      const sugPop = el('div', 'hidden absolute bottom-full left-9 mb-1 z-30 glass-card p-1.5 min-w-[180px] max-h-40 overflow-y-auto space-y-0.5 shadow-2xl border border-violet-500/35');
      const f = el('form', 'flex items-center gap-2 min-w-0');
      f.append(makeLcAvatar(me.uid, 'w-7 h-7 text-xs', false, true));
      const pill = el('div', 'flex-1 min-w-0 flex items-center gap-1.5 bg-[#242526] border border-white/10 rounded-full px-3 py-1.5 focus-within:border-violet-500');
      const inp = el('input', 'w-0 flex-1 min-w-0 bg-transparent text-xs outline-none');
      inp.id = inpId; inp.placeholder = ph; inp.value = initVal;

      const updateMentionSug = () => {
        const val = inp.value, m = val.match(/(?:^|\s)@([^\s@]*)$/);
        if (!m) { sugPop.classList.add('hidden'); return; }
        const q = m[1].toLowerCase(), hits = anonPool.filter(u => u.uid !== me.uid && (!q || u.low.includes(q)));
        if (!hits.length) { sugPop.classList.add('hidden'); return; }
        sugPop.replaceChildren(...hits.map(u => {
          const b = el('button', 'w-full flex items-center gap-2 px-2.5 py-1.5 rounded-lg hover:bg-violet-600/25 text-left text-xs font-bold text-violet-200');
          b.type = 'button';
          b.append(makeLcAvatar(u.uid, 'w-5 h-5 text-[10px]', false, true), el('span', 'truncate', u.name));
          b.onclick = () => {
            inp.value = val.replace(/@([^\s@]*)$/, '@' + u.name + ' ');
            onDraft(inp.value); sugPop.classList.add('hidden'); inp.focus();
          };
          return b;
        }));
        sugPop.classList.remove('hidden');
      };
      inp.oninput = () => { onDraft(inp.value); updateMentionSug(); };

      const emo = el('button', 'text-gray-400 hover:text-amber-400 px-1 shrink-0 text-xs'); emo.type = 'button'; emo.innerHTML = '<i class="far fa-smile"></i>';
      emo.onclick = e => {
        e.stopPropagation();
        document.querySelectorAll('.u477-pk,.chat-menu').forEach(x => x.remove());
        const pk = el('div', 'u477-pk space-y-2'), grid = el('div', 'u477-g'); pk.style.zIndex = '130';
        EMO_CATS.flatMap(c => c.list).slice(0, 32).forEach(em => { const b = el('button', 'u477-e', em); b.onclick = ev => { ev.stopPropagation(); inp.value += em; onDraft(inp.value); inp.focus(); pk.remove(); }; grid.append(b); });
        pk.append(grid); positionMenu(pk, emo.getBoundingClientRect(), true);
        setTimeout(() => document.addEventListener('click', function h(ev) { if (!pk.contains(ev.target)) { pk.remove(); document.removeEventListener('click', h); } }), 40);
      };

      const lbl = el('label', 'text-gray-400 hover:text-emerald-400 cursor-pointer px-1 shrink-0 text-xs'); lbl.innerHTML = '<i class="fas fa-camera"></i>';
      const cfi = el('input'); cfi.type = 'file'; cfi.accept = 'image/*'; cfi.className = 'hidden'; lbl.append(cfi);
      cfi.onchange = async () => { const f0 = cfi.files[0]; if (!f0) return; const img = await compressImage(f0, 700, .7); await onSubmit(inp.value.trim(), img); inp.value = ''; onDraft(''); cfi.value = ''; };

      const sb = el('button', 'text-violet-400 hover:text-violet-300 px-1 text-xs shrink-0'); sb.type = 'submit'; sb.innerHTML = '<i class="fas fa-paper-plane"></i>';
      f.onsubmit = async e => { e.preventDefault(); const t = inp.value.trim(); if (!t) return; inp.value = ''; onDraft(''); sugPop.classList.add('hidden'); await onSubmit(t, ''); };
      pill.append(inp, emo, lbl, sb); f.append(pill);
      box.append(sugPop, f);
      return box;
    };

    const sendLcComment = async (text, img, parentId = null, replyToUid = null) => {
      _lcOpenCmtPids.add(pid);
      if (parentId) _lcExpThreads.add(parentId);
      const taggedUids = new Set(anonPool.filter(u => text.includes('@' + u.name)).map(u => u.uid));
      await pRef.child('comments').push({ uid: me.uid, text, img: img || null, parentId: parentId || null, at: TS }).catch(fail);

      // Thông báo về chủ bài viết, chủ bình luận & người bị tag @Tên (vẫn ẩn danh 100%)
      if (p.uid !== me.uid && !taggedUids.has(p.uid) && p.uid !== replyToUid) {
        pushLcNotif(p.uid, { type: 'cmt', pid, emoji: '💬', text: text ? `đã bình luận ẩn danh: "${text.slice(0, 50)}"` : 'đã bình luận bằng một ảnh.' });
      }
      if (replyToUid && replyToUid !== me.uid) {
        pushLcNotif(replyToUid, { type: 'reply', pid, emoji: '↩️', text: text ? `đã trả lời bình luận ẩn danh của bạn: "${text.slice(0, 50)}"` : 'đã trả lời bình luận của bạn bằng ảnh.' });
      }
      taggedUids.forEach(tUid => {
        if (tUid !== me.uid && tUid !== replyToUid) {
          pushLcNotif(tUid, { type: 'tag', pid, emoji: '🏷️', text: `đã nhắc đến bạn trong một bình luận ẩn danh: "${text.slice(0, 50)}"` });
        }
      });
    };

    // Vẽ bình luận cha & phản hồi con
    const drawCommentNode = (cid, c, isReply = false, topCid = null) => {
      const cp = getLcProfile(c.uid);
      const cLikes = c.likes || {}, cVals = Object.values(cLikes).map(v => v === true ? '👍' : v);
      const cMyR = cLikes[me.uid] == null ? null : (cLikes[me.uid] === true ? '👍' : cLikes[me.uid]);
      const r = el('div', `flex items-start gap-2 text-xs ${isReply ? 'ml-8 pl-2.5 border-l-2 border-violet-500/35' : ''}`);
      r.append(makeLcAvatar(c.uid, isReply ? 'w-6 h-6 text-[10px] mt-0.5' : 'w-7 h-7 text-xs mt-0.5', false, true));

      const col = el('div', 'flex-1 min-w-0');
      const bub = el('div', 'relative inline-block max-w-full bg-[#242526] rounded-2xl px-3 py-1.5');
      const topC = el('div', 'flex items-center gap-1.5 flex-wrap');
      topC.append(el('span', 'font-bold text-violet-300', cp.anonAlias));
      if (c.uid === p.uid) topC.append(el('span', 'text-[9.5px] px-1.5 rounded bg-violet-500/20 text-violet-300 font-bold', 'Tác giả'));
      bub.append(topC);

      if (c.text) {
        const tx = el('div', 'text-gray-200 whitespace-pre-wrap break-words mt-0.5');
        appendLcAnonText(tx, c.text, anonPool);
        bub.append(tx);
      }
      if (safeImg(c.img)) {
        const im = el('img', 'max-h-36 rounded-lg mt-1 cursor-pointer'); im.src = safeImg(c.img); im.onclick = () => openLightbox(im.src);
        bub.append(im);
      }
      if (cVals.length) {
        bub.append(el('span', 'inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded-full bg-[#18191B] border border-white/15 text-[10px] shadow ml-1.5 mt-0.5', `${[...new Set(cVals)].slice(0, 3).join('')} ${cVals.length}`));
      }

      const meta = el('div', 'flex items-center gap-3 px-2 mt-0.5 text-[10.5px] text-gray-400 select-none');
      meta.append(el('span', '', fmtTime(c.at)));

      const cLkB = el('button', `font-bold hover:underline ${cMyR ? 'text-violet-400' : ''}`, cMyR ? `${cMyR} ${LC_REACT_LBL[cMyR] || 'Thích'}` : 'Thích');
      cLkB.type = 'button';
      attachLcReactionPicker(cLkB, cMyR, async em => {
        await pRef.child(`comments/${cid}/likes/${me.uid}`).set(em).catch(fail);
        if (em) pushLcNotif(c.uid, { type: 'cmtReact', pid, emoji: em, text: `đã thả cảm xúc ${em} vào bình luận ẩn danh của bạn.` });
      });

      const repB = el('button', 'font-bold hover:underline hover:text-violet-300', 'Trả lời');
      repB.type = 'button';
      repB.onclick = () => {
        const targetParent = isReply ? (topCid || cid) : cid;
        _lcExpThreads.add(targetParent);
        _lcReplyState[pid] = { parentCid: targetParent, uid: c.uid, name: cp.anonAlias };
        _lcRepDrafts[`${pid}_${targetParent}`] = `@${cp.anonAlias} `;
        renderLitChatPage();
        setTimeout(() => $(`lcRepInp_${pid}_${targetParent}`)?.focus(), 30);
      };
      meta.append(cLkB, repB);

      if (c.uid === me.uid || p.uid === me.uid) {
        const dc = el('button', 'hover:text-red-400 font-bold', 'Xóa');
        dc.type = 'button';
        dc.onclick = () => pRef.child(`comments/${cid}`).remove();
        meta.append(dc);
      }
      col.append(bub, meta);
      r.append(col);
      return r;
    };

    const topCmts = cEntries.filter(([, c]) => !c.parentId || !cmts[c.parentId]);
    topCmts.forEach(([cid, c]) => {
      const replies = cEntries.filter(([, rc]) => rc.parentId === cid);
      const thread = el('div', 'space-y-1.5');
      thread.append(drawCommentNode(cid, c, false, cid));
      if (replies.length) {
        const isExp = _lcExpThreads.has(cid) || replies.length <= 1;
        const repList = el('div', `space-y-1.5 ${isExp ? '' : 'hidden'}`);
        replies.forEach(([rcid, rc]) => repList.append(drawCommentNode(rcid, rc, true, cid)));
        if (!isExp) {
          const moreB = el('button', 'ml-9 text-[11px] font-bold text-violet-400 hover:underline', `↳ Xem ${replies.length} phản hồi`);
          moreB.type = 'button';
          moreB.onclick = () => { _lcExpThreads.add(cid); repList.classList.remove('hidden'); moreB.remove(); };
          thread.append(moreB);
        }
        thread.append(repList);
      }
      if (_lcReplyState[pid]?.parentCid === cid) {
        const repKey = `${pid}_${cid}`, repBox = el('div', 'ml-8 pl-2.5 border-l-2 border-violet-500/40 pt-1');
        repBox.append(buildLcCmtBox(
          `lcRepInp_${repKey}`,
          `Trả lời ${_lcReplyState[pid].name}...`,
          _lcRepDrafts[repKey] || '',
          v => { _lcRepDrafts[repKey] = v; },
          async (t, img) => {
            const targetUid = _lcReplyState[pid]?.uid;
            delete _lcReplyState[pid];
            await sendLcComment(t, img, cid, targetUid);
          }
        ));
        thread.append(repBox);
      }
      cmtWrap.append(thread);
    });

    cmtWrap.append(buildLcCmtBox(
      `lcCmtInp_${pid}`,
      `Bình luận ẩn danh dưới tên "${myP.anonAlias}" (gõ @ để tag)...`,
      _lcCmtDrafts[pid] || '',
      v => { _lcCmtDrafts[pid] = v; },
      (t, img) => sendLcComment(t, img, null, null)
    ));

    card.append(cmtWrap);
    wrap.append(card);
  });

  if (activeId && $(activeId)) {
    const elFocus = $(activeId);
    elFocus.focus();
    const len = elFocus.value?.length || 0;
    try { elFocus.setSelectionRange(len, len); } catch (_) {}
  }
}

const LC_POST_BGS = ['', 'linear-gradient(135deg,#7c3aed,#ec4899)', 'linear-gradient(135deg,#4f46e5,#0ea5e9)', 'linear-gradient(135deg,#059669,#14b8a6)', 'linear-gradient(135deg,#ea580c,#f59e0b)', 'linear-gradient(135deg,#1e1b4b,#312e81)'];

function openLcCreatePostModal(editSrc = null, autoAction = null, defaultLoc = '') {
  $('lcCreatePostModal')?.remove();
  const myP = getLcProfile(me.uid);
  let pickedImg = editSrc?.img || '', pickedAudio = editSrc?.audio || '', pickedDur = editSrc?.dur || 0;
  let pickedMusic = editSrc?.music || null, pickedLoc = editSrc?.location || defaultLoc || (_lcLocationSlug ? resolveLcLocationName(_lcLocationSlug) : ''), pickedBg = editSrc?.bg || '';
  let pickedPoll = editSrc?.poll?.options ? [...editSrc.poll.options] : [], privacy = editSrc?.privacy || 'public';

  const ov = el('div', 'fixed inset-0 z-[115] bg-black/80 backdrop-blur-sm flex items-end sm:items-center justify-center p-0 sm:p-4');
  ov.id = 'lcCreatePostModal';
  const card = el('div', 'glass-card w-full max-w-lg h-[100dvh] sm:h-[88vh] sm:rounded-2xl rounded-none flex flex-col overflow-hidden shadow-2xl');

  card.innerHTML = `
    <div class="px-4 py-3 border-b border-white/10 flex items-center justify-between shrink-0 bg-[#18191B]">
      <button type="button" id="lcpClose" class="w-9 h-9 rounded-full hover:bg-white/10 text-gray-300 text-lg">✕</button>
      <div class="font-extrabold text-base">Đăng bài ẩn danh</div>
      <button type="button" id="lcpSend" class="px-4 py-1.5 rounded-full bg-violet-600 hover:bg-violet-500 text-white font-bold text-xs sm:text-sm">Gửi</button>
    </div>
    <div class="p-4 space-y-3 overflow-y-auto flex-1">
      <div class="flex items-start gap-3">
        <button type="button" id="lcpPlusPhoto" class="w-16 h-16 rounded-2xl bg-[#242526] hover:bg-white/10 border border-white/10 flex items-center justify-center text-2xl text-gray-400 shrink-0">+</button>
        <div id="lcpImgPrevWrap" class="hidden relative w-20 h-20 rounded-2xl overflow-hidden border border-white/15 shrink-0">
          <img id="lcpImgPrev" class="w-full h-full object-cover">
          <button type="button" id="lcpImgDel" class="absolute top-1 right-1 w-5 h-5 rounded-full bg-black/80 text-white text-[10px]">✕</button>
        </div>
        <div class="min-w-0 pt-1">
          <div class="font-bold text-sm text-violet-300">${lcEsc(myP.anonAlias)}</div>
          <div class="text-[11px] text-gray-400">Đăng ẩn danh trên Bảng tin LitChat</div>
        </div>
      </div>

      <div id="lcpTxtBox" class="rounded-2xl transition-all">
        <textarea id="lcpTxt" rows="5" maxlength="1000" placeholder="Bạn đang nghĩ gì?" class="w-full bg-transparent text-sm sm:text-base outline-none resize-none placeholder-gray-400"></textarea>
      </div>

      <div id="lcpHashSugs" class="hidden space-y-1 p-2 rounded-xl bg-[#242526] border border-white/10"></div>
      <div id="lcpExtras" class="space-y-2"></div>

      <div class="flex items-center justify-between pt-2">
        <button type="button" id="lcpLocBtn" class="px-3 py-1.5 rounded-full bg-[#242526] hover:bg-white/10 border border-white/10 text-xs font-bold flex items-center gap-1.5">
          <i class="fas fa-map-marker-alt text-violet-400"></i><span id="lcpLocLbl">Thêm vị trí</span>
        </button>
        <span id="lcpCount" class="text-xs text-gray-400">0/1000</span>
      </div>
    </div>

    <div id="lcpDrawer" class="hidden px-4 py-3 border-t border-white/10 bg-[#18191B] shrink-0"></div>

    <div class="px-3 py-2.5 border-t border-white/10 bg-[#18191B] flex items-center justify-between gap-2 shrink-0 msg-safe-bot">
      <div class="flex items-center gap-1 sm:gap-2 text-lg text-gray-300">
        <button type="button" id="lcpToolEmo" class="w-9 h-9 rounded-full hover:bg-white/10 flex items-center justify-center" title="Emoji"><i class="far fa-smile"></i></button>
        <button type="button" id="lcpToolMic" class="w-9 h-9 rounded-full hover:bg-white/10 flex items-center justify-center" title="Ghi âm"><i class="fas fa-microphone"></i></button>
        <button type="button" id="lcpToolImg" class="w-9 h-9 rounded-full hover:bg-white/10 flex items-center justify-center" title="Ảnh"><i class="far fa-image"></i></button>
        <button type="button" id="lcpToolPoll" class="w-9 h-9 rounded-full hover:bg-white/10 flex items-center justify-center" title="Cái này hay cái kia? / Nền chữ"><i class="fas fa-sliders-h"></i></button>
        <button type="button" id="lcpToolMus" class="w-9 h-9 rounded-full hover:bg-white/10 flex items-center justify-center" title="Thêm nhạc"><i class="fas fa-music"></i></button>
        <button type="button" id="lcpToolHash" class="w-9 h-9 rounded-full hover:bg-white/10 flex items-center justify-center font-extrabold text-base" title="Hashtag">#</button>
      </div>
      <button type="button" id="lcpPrivBtn" class="px-3 py-1.5 rounded-full bg-[#242526] border border-white/10 text-xs font-bold flex items-center gap-1 shrink-0">
        <span id="lcpPrivLbl">Công khai</span><i class="fas fa-chevron-right text-[10px] opacity-60"></i>
      </button>
    </div>`;
  ov.append(card); document.body.append(ov);

  const txtEl = $('lcpTxt'); txtEl.value = _lcFeedPostDraft || editSrc?.text || '';
  const syncCount = () => { $('lcpCount').textContent = `${txtEl.value.length}/1000`; _lcFeedPostDraft = txtEl.value; };
  syncCount();

  const syncExtras = () => {
    const hasImg = !!pickedImg;
    $('lcpImgPrevWrap').classList.toggle('hidden', !hasImg);
    if (hasImg) $('lcpImgPrev').src = pickedImg;
    $('lcpPlusPhoto').classList.toggle('hidden', hasImg);

    const box = $('lcpTxtBox');
    if (pickedBg && !hasImg) {
      box.style.background = pickedBg;
      box.className = 'rounded-2xl p-5 min-h-[150px] flex items-center transition-all';
      txtEl.className = 'w-full bg-transparent text-white text-center text-lg font-extrabold outline-none resize-none placeholder-white/70';
    } else {
      box.style.background = 'transparent';
      box.className = 'rounded-2xl transition-all';
      txtEl.className = 'w-full bg-transparent text-sm sm:text-base outline-none resize-none placeholder-gray-400';
    }

    $('lcpLocLbl').textContent = pickedLoc || 'Thêm vị trí';
    $('lcpPrivLbl').textContent = privacy === 'onlyme' ? 'Chỉ mình tôi' : (privacy === 'friends' ? 'Bạn bè' : 'Công khai');

    const ex = $('lcpExtras'); ex.replaceChildren();
    if (pickedMusic) {
      const m = el('div', 'p-2.5 rounded-xl bg-[#242526] border border-white/10 flex items-center justify-between gap-2 text-xs');
      m.innerHTML = `<div class="flex items-center gap-2 min-w-0"><img src="${lcEsc(pickedMusic.art || 'LOGO%20S-CHATTING.png')}" class="w-9 h-9 rounded-lg object-cover"><div class="min-w-0"><div class="font-bold truncate">🎵 ${lcEsc(pickedMusic.title)}</div><div class="text-[11px] text-gray-400 truncate">${lcEsc(pickedMusic.artist)}</div></div></div>`;
      const x = el('button', 'text-gray-400 hover:text-white px-2', '✕'); x.onclick = () => { pickedMusic = null; syncExtras(); };
      m.append(x); ex.append(m);
    }
    if (pickedAudio) {
      const a = el('div', 'p-2.5 rounded-xl bg-[#242526] border border-white/10 flex items-center justify-between gap-2 text-xs');
      a.innerHTML = `<span>🎙️ Đã ghi âm (${pickedDur}s)</span>`;
      const x = el('button', 'text-gray-400 hover:text-white px-2', '✕'); x.onclick = () => { pickedAudio = ''; pickedDur = 0; syncExtras(); };
      a.append(x); ex.append(a);
    }
    if (pickedPoll.length) {
      const pw = el('div', 'p-3 rounded-xl bg-[#242526] border border-white/10 space-y-2');
      const phd = el('div', 'flex items-center justify-between text-xs font-bold text-violet-300');
      phd.innerHTML = '<span>📊 Cái này hay cái kia?</span>';
      const px = el('button', 'text-gray-400 hover:text-white', '✕'); px.onclick = () => { pickedPoll = []; syncExtras(); };
      phd.append(px); pw.append(phd);
      pickedPoll.forEach((v, idx) => {
        const inp = el('input', 'w-full bg-[#18191B] border border-white/15 rounded-lg px-3 py-1.5 text-xs outline-none');
        inp.placeholder = `Lựa chọn ${idx + 1}`; inp.value = v; inp.oninput = () => { pickedPoll[idx] = inp.value; };
        pw.append(inp);
      });
      ex.append(pw);
    }
  };
  syncExtras();

  const updateHashtagSugs = (forceShow = false) => {
    const val = txtEl.value, m = val.match(/(?:^|\s)#([^\s#]*)$/), wrapSug = $('lcpHashSugs');
    if (!m && !forceShow) { wrapSug.classList.add('hidden'); return; }
    const q = (m ? m[1] : '').toLowerCase();
    const baseTags = ['xuhuong', 'tamsu', 'timban', 'litchat', 'noichuyen', 'giaitri', 'muonchat'];
    Object.values(lcPosts).forEach(p => { (p.text || '').match(/#([A-Za-z0-9_\u00C0-\u1EF9]+)/g)?.forEach(t => { const clean = t.slice(1).toLowerCase(); if (!baseTags.includes(clean)) baseTags.push(clean); }); });
    const hits = baseTags.filter(t => !q || t.includes(q)).slice(0, 6);
    if (!hits.length) { wrapSug.classList.add('hidden'); return; }
    wrapSug.replaceChildren(...hits.map(t => {
      const b = el('button', 'w-full text-left px-3 py-2 rounded-lg hover:bg-violet-600/20 text-xs font-bold flex items-center gap-1.5');
      b.type = 'button'; b.innerHTML = `<span class="text-gray-400">#</span><span class="text-violet-400">${lcEsc(t)}</span>`;
      b.onclick = () => {
        txtEl.value = m ? val.replace(/#([^\s#]*)$/, '#' + t + ' ') : (val + (val && !val.endsWith(' ') ? ' ' : '') + '#' + t + ' ');
        syncCount(); wrapSug.classList.add('hidden'); txtEl.focus();
      };
      return b;
    }));
    wrapSug.classList.remove('hidden');
  };
  txtEl.oninput = () => { syncCount(); updateHashtagSugs(); };

  $('lcpImgDel').onclick = () => { pickedImg = ''; syncExtras(); };
  $('lcpToolHash').onclick = () => { if (!/(?:^|\s)#[^\s#]*$/.test(txtEl.value)) txtEl.value += (txtEl.value && !txtEl.value.endsWith(' ') ? ' ' : '') + '#'; syncCount(); updateHashtagSugs(true); txtEl.focus(); };

  const openPhotoSheet = () => {
    const sh = el('div', 'fixed inset-0 z-[118] bg-black/70 flex items-end sm:items-center justify-center p-0 sm:p-4');
    const c = el('div', 'glass-card w-full max-w-md rounded-b-none sm:rounded-2xl p-4 pb-6 space-y-2');
    c.innerHTML = `<div class="w-10 h-1 rounded-full bg-white/25 mx-auto mb-1"></div>`;
    const mk = (ic, lb, cap) => {
      const l = el('label', 'w-full flex items-center gap-3 p-3.5 rounded-xl hover:bg-white/10 font-bold text-sm cursor-pointer');
      l.innerHTML = `<i class="fas ${ic} w-5 text-center"></i><span>${lb}</span>`;
      const fi = el('input'); fi.type = 'file'; fi.accept = 'image/*'; if (cap) fi.capture = 'environment'; fi.className = 'hidden';
      fi.onchange = async () => { const f = fi.files[0]; if (!f) return; pickedImg = await compressImage(f, 900, .72); pickedBg = ''; sh.remove(); syncExtras(); };
      l.append(fi); return l;
    };
    const cancel = el('button', 'w-full py-3 rounded-full bg-white/10 font-bold text-sm', 'Hủy'); cancel.onclick = () => sh.remove();
    c.append(mk('fa-images', 'Chọn từ thư viện', false), mk('fa-camera', 'Chụp ảnh', true), cancel);
    sh.append(c); sh.onclick = e => { if (e.target === sh) sh.remove(); }; document.body.append(sh);
  };
  $('lcpPlusPhoto').onclick = $('lcpToolImg').onclick = openPhotoSheet;

  $('lcpToolEmo').onclick = () => {
    const dr = $('lcpDrawer');
    if (dr.dataset.mode === 'emo' && !dr.classList.contains('hidden')) { dr.classList.add('hidden'); return; }
    dr.dataset.mode = 'emo'; dr.classList.remove('hidden');
    const g = el('div', 'grid grid-cols-8 gap-1.5 max-h-40 overflow-y-auto');
    EMO_CATS.flatMap(c => c.list).slice(0, 48).forEach(em => {
      const b = el('button', 'h-9 rounded-lg hover:bg-white/10 text-xl', em); b.type = 'button';
      b.onclick = () => { txtEl.value += em; syncCount(); };
      g.append(b);
    });
    dr.replaceChildren(g);
  };

  $('lcpToolMic').onclick = () => {
    const dr = $('lcpDrawer');
    if (dr.dataset.mode === 'mic' && !dr.classList.contains('hidden')) { dr.classList.add('hidden'); return; }
    dr.dataset.mode = 'mic'; dr.classList.remove('hidden');
    let mr = null, chunks = [], t0 = 0;
    dr.innerHTML = `<div class="py-3 flex flex-col items-center gap-2"><button type="button" id="lcpRecBtn" class="w-16 h-16 rounded-full bg-violet-600 hover:bg-violet-500 text-white text-2xl flex items-center justify-center shadow-xl"><i class="fas fa-microphone"></i></button><span id="lcpRecLbl" class="text-xs text-gray-300 font-bold">Nhấn để ghi âm</span></div>`;
    $('lcpRecBtn').onclick = async () => {
      if (mr && mr.state === 'recording') { mr.stop(); return; }
      try {
        const st = await navigator.mediaDevices.getUserMedia({ audio: true });
        mr = new MediaRecorder(st); chunks = []; t0 = Date.now();
        mr.ondataavailable = e => { if (e.data.size) chunks.push(e.data); };
        mr.onstop = () => {
          st.getTracks().forEach(t => t.stop());
          pickedDur = Math.max(1, Math.round((Date.now() - t0) / 1000));
          const r = new FileReader(); r.onload = () => { pickedAudio = r.result; dr.classList.add('hidden'); syncExtras(); };
          r.readAsDataURL(new Blob(chunks, { type: mr.mimeType || 'audio/webm' }));
        };
        mr.start(); $('lcpRecBtn').classList.add('bg-rose-600', 'animate-pulse'); $('lcpRecLbl').textContent = 'Đang ghi... Nhấn để dừng';
      } catch (_) { showToast('Hãy cấp quyền Micro để ghi âm', 'amber'); }
    };
  };

  $('lcpToolPoll').onclick = () => {
    const dr = $('lcpDrawer');
    if (dr.dataset.mode === 'tools' && !dr.classList.contains('hidden')) { dr.classList.add('hidden'); return; }
    dr.dataset.mode = 'tools'; dr.classList.remove('hidden');
    dr.innerHTML = `
      <div class="grid grid-cols-2 gap-3 text-center text-xs font-bold py-1">
        <button type="button" id="lcpPickPoll" class="p-3 rounded-2xl bg-[#242526] hover:bg-white/10 space-y-1.5"><div class="w-10 h-10 mx-auto rounded-xl bg-sky-500/20 text-sky-400 flex items-center justify-center text-lg"><i class="fas fa-poll"></i></div><div>Cái này hay cái kia?</div></button>
        <button type="button" id="lcpPickBg" class="p-3 rounded-2xl bg-[#242526] hover:bg-white/10 space-y-1.5"><div class="w-10 h-10 mx-auto rounded-xl bg-amber-500/20 text-amber-400 flex items-center justify-center text-base font-extrabold">Aa</div><div>Biểu mẫu màu nền</div></button>
      </div>
      <div id="lcpBgRow" class="hidden flex items-center justify-center gap-2 pt-2"></div>`;
    $('lcpPickPoll').onclick = () => { if (!pickedPoll.length) pickedPoll = ['', '']; dr.classList.add('hidden'); syncExtras(); };
    $('lcpPickBg').onclick = () => {
      const r = $('lcpBgRow'); r.classList.toggle('hidden');
      r.replaceChildren(...LC_POST_BGS.map(bg => {
        const b = el('button', 'w-7 h-7 rounded-full border border-white/40 text-[10px]'); b.type = 'button';
        b.style.background = bg || '#242526'; if (!bg) b.textContent = '✕';
        b.onclick = () => { pickedBg = bg; syncExtras(); };
        return b;
      }));
    };
  };

  $('lcpToolMus').onclick = () => {
    const sh = el('div', 'fixed inset-0 z-[118] bg-black/80 backdrop-blur-sm flex items-end sm:items-center justify-center p-0 sm:p-4');
    const c = el('div', 'glass-card w-full max-w-md rounded-b-none sm:rounded-2xl p-4 space-y-3 h-[75vh] flex flex-col');
    c.innerHTML = `<div class="flex items-center justify-between"><h3 class="font-extrabold text-base">🎵 Thêm nhạc</h3><button type="button" id="lcmClose" class="w-8 h-8 rounded-full bg-[#242526] text-gray-300 text-sm">✕</button></div><input id="lcmQ" placeholder="Tìm tên bài hát, ca sĩ..." class="w-full bg-[#242526] border border-white/10 rounded-full px-4 py-2 text-xs outline-none"><div id="lcmRes" class="space-y-1.5 overflow-y-auto flex-1"></div>`;
    sh.append(c); document.body.append(sh);
    let pAu = null;
    const stopA = () => { if (pAu) { pAu.pause(); pAu = null; } };
    const loadM = async q => {
      $('lcmRes').innerHTML = '<div class="text-xs text-gray-400 text-center py-6">Đang tìm nhạc...</div>';
      try {
        const res = await fetch(`https://itunes.apple.com/search?term=${encodeURIComponent(q)}&media=music&entity=song&country=vn&limit=15`);
        const j = await res.json();
        const tracks = (j.results || []).filter(x => x.previewUrl).map(x => ({ id: String(x.trackId), title: x.trackName, artist: x.artistName, previewUrl: x.previewUrl, art: x.artworkUrl100 }));
        $('lcmRes').replaceChildren(...tracks.map(tr => {
          const row = el('div', 'flex items-center justify-between gap-2 p-2 rounded-xl hover:bg-white/5 cursor-pointer');
          row.innerHTML = `<div class="flex items-center gap-2.5 min-w-0 flex-1"><img src="${lcEsc(tr.art)}" class="w-10 h-10 rounded-lg object-cover shrink-0"><div class="min-w-0"><div class="text-xs font-bold truncate">${lcEsc(tr.title)}</div><div class="text-[11px] text-gray-400 truncate">${lcEsc(tr.artist)}</div></div></div>`;
          const pb = el('button', 'w-8 h-8 rounded-full bg-white/10 text-xs shrink-0', '▶'); pb.type = 'button';
          pb.onclick = e => { e.stopPropagation(); stopA(); pAu = new Audio(tr.previewUrl); pAu.play().catch(() => {}); };
          row.append(pb);
          row.onclick = () => { stopA(); pickedMusic = tr; sh.remove(); syncExtras(); };
          return row;
        }));
      } catch (_) { $('lcmRes').innerHTML = '<div class="text-xs text-gray-400 text-center py-6">Không tải được danh sách nhạc.</div>'; }
    };
    let tmr = 0; $('lcmQ').oninput = () => { clearTimeout(tmr); tmr = setTimeout(() => loadM($('lcmQ').value.trim() || 'nhạc trẻ vpop'), 350); };
    $('lcmClose').onclick = () => { stopA(); sh.remove(); };
    sh.onclick = e => { if (e.target === sh) { stopA(); sh.remove(); } };
    loadM('nhạc trẻ vpop');
  };

  $('lcpLocBtn').onclick = () => {
    const sh = el('div', 'fixed inset-0 z-[118] bg-black/75 flex items-end sm:items-center justify-center p-0 sm:p-4');
    const c = el('div', 'glass-card w-full max-w-md rounded-b-none sm:rounded-2xl p-4 pb-6 space-y-2');
    c.innerHTML = `<div class="w-10 h-1 rounded-full bg-white/25 mx-auto"></div><h3 class="font-extrabold text-base text-center pb-1">Thêm vị trí</h3>`;
    const gpsB = el('button', 'w-full flex items-center gap-3 p-3.5 rounded-xl bg-[#242526] hover:bg-white/10 text-left text-sm font-bold', '📍 Lấy vị trí GPS hiện tại');
    gpsB.onclick = () => {
      if (!navigator.geolocation) return showToast('Trình duyệt không hỗ trợ GPS', 'amber');
      gpsB.textContent = '⏳ Đang lấy vị trí...';
      navigator.geolocation.getCurrentPosition(async pos => {
        try {
          const r = await fetch(`https://nominatim.openstreetmap.org/reverse?format=json&lat=${pos.coords.latitude}&lon=${pos.coords.longitude}&accept-language=vi`);
          const d = await r.json(), a = d.address || {};
          pickedLoc = a.city || a.state || a.province || a.county || 'Việt Nam';
        } catch (_) { pickedLoc = users[me.uid]?.hometown || 'Việt Nam'; }
        sh.remove(); syncExtras();
      }, () => { showToast('Chưa cấp quyền GPS', 'amber'); sh.remove(); }, { timeout: 8000 });
    };
    const hideB = el('button', 'w-full flex items-center gap-3 p-3.5 rounded-xl hover:bg-white/10 text-left text-sm font-bold text-gray-300', '⊘ Ẩn vị trí');
    hideB.onclick = () => { pickedLoc = ''; sh.remove(); syncExtras(); };
    c.append(gpsB, hideB); sh.append(c); sh.onclick = e => { if (e.target === sh) sh.remove(); }; document.body.append(sh);
  };

  $('lcpPrivBtn').onclick = () => {
    const order = ['public', 'friends', 'onlyme'];
    privacy = order[(order.indexOf(privacy) + 1) % order.length];
    syncExtras();
  };

  $('lcpClose').onclick = () => ov.remove();
  $('lcpSend').onclick = async () => {
    const t = txtEl.value.trim(), cleanPoll = pickedPoll.map(x => x.trim()).filter(Boolean);
    if (!t && !pickedImg && !pickedAudio && !pickedMusic && cleanPoll.length < 2) return showToast('Hãy viết nội dung hoặc thêm ảnh / nhạc / ghi âm!', 'amber');
    $('lcpSend').disabled = true;
    const mod = await moderateContent({ text: t, img: pickedImg || '', source: 'Bảng tin ẩn danh LitChat', alwaysCheckText: true });
    if (!mod.safe) { $('lcpSend').disabled = false; return showToast('🚫 ' + mod.reason, 'red'); }
    await root.child('litchat/posts').push({
      uid: me.uid, text: t, img: pickedImg || null, audio: pickedAudio || null, dur: pickedDur || null,
      music: pickedMusic || null, location: pickedLoc || null, bg: (pickedBg && !pickedImg) ? pickedBg : null,
      poll: cleanPoll.length >= 2 ? { options: cleanPoll } : null, privacy, at: TS
    }).catch(fail);
    _lcFeedPostDraft = '';
    ov.remove();
    showToast('Đã đăng lên Bảng tin ẩn danh!', 'emerald');
  };
  ov.onclick = e => { if (e.target === ov) ov.remove(); };
  if (autoAction === 'photo') setTimeout(openPhotoSheet, 40);
  else if (autoAction === 'voice') setTimeout(() => $('lcpToolMic').click(), 40);
  else if (autoAction === 'music') setTimeout(() => $('lcpToolMus').click(), 40);
  else if (autoAction === 'tools') setTimeout(() => $('lcpToolPoll').click(), 40);
  else setTimeout(() => txtEl.focus(), 40);
}

function openLcAvatarModal() {
  $('lcAvModal')?.remove();
  const cur = getLcProfile(me.uid);
  let selEm = cur.emoji, selBg = cur.bg, voiceData = cur.voiceCard || '';
  let vcMr = null, vcChunks = [], vcStream = null, vcTimer = 0, vcSec = 0, vcPreviewAu = null;

  const stopVcResources = () => {
    clearInterval(vcTimer);
    if (vcMr && vcMr.state === 'recording') { try { vcMr.onstop = null; vcMr.stop(); } catch (_) {} }
    if (vcStream) { vcStream.getTracks().forEach(t => t.stop()); vcStream = null; }
    if (vcPreviewAu) { vcPreviewAu.pause(); vcPreviewAu = null; }
  };

  const ov = el('div', 'fixed inset-0 z-[115] bg-black/80 backdrop-blur-sm flex items-center justify-center p-3');
  ov.id = 'lcAvModal';
  const card = el('div', 'glass-card w-full max-w-md p-5 space-y-4 shadow-2xl max-h-[85vh] overflow-y-auto');
  card.innerHTML = `
    <div class="flex items-center justify-between border-b border-white/10 pb-2"><h3 class="font-extrabold text-base">🎨 Tùy biến Avatar ẩn danh</h3><button type="button" id="lcaClose" class="w-8 h-8 rounded-full bg-[#242526] text-gray-300 text-sm">✕</button></div>
    <div id="lcaGrid" class="grid grid-cols-6 gap-2"></div>
    <input id="lcaAlias" maxlength="24" placeholder="Biệt danh ẩn danh..." class="w-full bg-[#242526] border border-white/15 rounded-xl px-3.5 py-2 text-sm outline-none">
    <div class="grid grid-cols-2 gap-2.5">
      <select id="lcaGen" class="bg-[#242526] border border-white/15 rounded-xl px-3 py-2 text-xs outline-none"><option>Nam</option><option>Nữ</option><option>Khác</option></select>
      <select id="lcaReg" class="bg-[#242526] border border-white/15 rounded-xl px-3 py-2 text-xs outline-none"><option>Miền Bắc</option><option>Miền Trung</option><option>Miền Nam</option></select>
    </div>
    <div class="p-3 rounded-2xl bg-[#242526] border border-white/10 space-y-2">
      <div class="text-xs font-bold text-gray-300 flex items-center justify-between">
        <span>🎙️ Thẻ giọng nói (hiển thị ở Phát hiện)</span>
        <span id="lcaVcState" class="text-[11px] text-violet-400"></span>
      </div>
      <div class="flex items-center gap-2">
        <button type="button" id="lcaVcRec" class="flex-1 py-2 rounded-xl bg-violet-600/25 hover:bg-violet-600/40 text-violet-200 text-xs font-bold">🎙️ Ghi âm (tối đa 15s)</button>
        <button type="button" id="lcaVcPlay" class="hidden px-3.5 py-2 rounded-xl bg-emerald-600/25 hover:bg-emerald-600/40 text-emerald-300 text-xs font-bold">▶ Nghe thử</button>
        <button type="button" id="lcaVcDel" class="hidden px-3 py-2 rounded-xl bg-red-500/20 hover:bg-red-500/30 text-red-400 text-xs font-bold">Xóa</button>
      </div>
    </div>
    <button type="button" id="lcaSave" class="w-full py-2.5 rounded-xl bg-violet-600 text-white font-bold text-sm">Lưu hồ sơ ẩn danh</button>`;
  ov.append(card); document.body.append(ov);

  $('lcaAlias').value = cur.alias; $('lcaGen').value = cur.gender; $('lcaReg').value = cur.region;
  $('lcaGen')._syncUI?.(); $('lcaReg')._syncUI?.();

  const syncVcUI = () => {
    const isRec = !!(vcMr && vcMr.state === 'recording');
    $('lcaVcRec').textContent = isRec ? `⏹️ Dừng (${vcSec}s / 15s)` : (voiceData ? '🎙️ Ghi lại' : '🎙️ Ghi âm (tối đa 15s)');
    $('lcaVcRec').className = `flex-1 py-2 rounded-xl text-xs font-bold ${isRec ? 'bg-rose-600 text-white animate-pulse' : 'bg-violet-600/25 hover:bg-violet-600/40 text-violet-200'}`;
    $('lcaVcPlay').classList.toggle('hidden', !voiceData || isRec);
    $('lcaVcDel').classList.toggle('hidden', !voiceData || isRec);
    $('lcaVcState').textContent = isRec ? 'Đang thu âm...' : (voiceData ? '✓ Đã có thẻ giọng nói' : 'Chưa ghi');
  };
  syncVcUI();

  $('lcaVcRec').onclick = async () => {
    if (vcMr && vcMr.state === 'recording') {
      clearInterval(vcTimer);
      vcMr.stop();
      return;
    }
    if (vcPreviewAu) { vcPreviewAu.pause(); vcPreviewAu = null; }
    try {
      vcStream = await navigator.mediaDevices.getUserMedia({ audio: true });
      vcMr = new MediaRecorder(vcStream); vcChunks = []; vcSec = 0;
      vcMr.ondataavailable = e => { if (e.data.size) vcChunks.push(e.data); };
      vcMr.onstop = () => {
        if (vcStream) { vcStream.getTracks().forEach(t => t.stop()); vcStream = null; }
        const r = new FileReader();
        r.onload = () => { voiceData = r.result; syncVcUI(); };
        r.readAsDataURL(new Blob(vcChunks, { type: vcMr.mimeType || 'audio/webm' }));
      };
      vcMr.start();
      syncVcUI();
      vcTimer = setInterval(() => {
        vcSec++; syncVcUI();
        if (vcSec >= 15 && vcMr && vcMr.state === 'recording') { clearInterval(vcTimer); vcMr.stop(); }
      }, 1000);
    } catch (_) { showToast('Vui lòng cấp quyền Micro để ghi Thẻ giọng nói', 'amber'); }
  };

  $('lcaVcPlay').onclick = () => {
    if (!voiceData) return;
    if (vcPreviewAu) { vcPreviewAu.pause(); vcPreviewAu = null; $('lcaVcPlay').textContent = '▶ Nghe thử'; return; }
    vcPreviewAu = new Audio(voiceData);
    $('lcaVcPlay').textContent = '⏸ Dừng';
    vcPreviewAu.onended = () => { vcPreviewAu = null; if ($('lcaVcPlay')) $('lcaVcPlay').textContent = '▶ Nghe thử'; };
    vcPreviewAu.play().catch(() => {});
  };

  $('lcaVcDel').onclick = () => {
    if (vcPreviewAu) { vcPreviewAu.pause(); vcPreviewAu = null; }
    voiceData = ''; syncVcUI();
  };

  const draw = () => {
    $('lcaGrid').replaceChildren(...LC_AVATARS.map(([em, bg]) => {
      const b = el('button', `h-11 rounded-full flex items-center justify-center text-xl border-2 ${selEm === em ? 'border-white scale-110' : 'border-transparent'}`, em);
      b.type = 'button'; b.style.background = bg;
      b.onclick = () => { selEm = em; selBg = bg; draw(); };
      return b;
    }));
  };
  draw();

  const closeModalAll = () => { stopVcResources(); ov.remove(); };
  $('lcaClose').onclick = closeModalAll;
  $('lcaSave').onclick = async () => {
    stopVcResources();
    await root.child(`litchat/profiles/${me.uid}`).update({
      alias: $('lcaAlias').value.trim() || cur.alias,
      emoji: selEm,
      bg: selBg,
      gender: $('lcaGen').value,
      region: $('lcaReg').value,
      voiceCard: voiceData || null
    });
    ov.remove(); showToast('Đã cập nhật hồ sơ LitChat!', 'emerald');
  };
  ov.onclick = e => { if (e.target === ov) closeModalAll(); };
}