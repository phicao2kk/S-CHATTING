/* STORIES - FACEBOOK/MESSENGER STYLE (PC DESKTOP + MOBILE, STATS, REACTIONS, MUSIC, STICKERS, TEXT, PRIVACY) */
let svCur = { uid: null, list: [], idx: 0 }, svTimer = 0, svElapsed = 0, svPaused = false;
let svAudio = null, svVideoEl = null, svMuted = false, _svHoldBlockTapUntil = 0;
const SV_DUR = 7000;
const safeVid = s => (typeof s === 'string' && s.startsWith('data:video/')) ? s : '';
const _sentStoryReactMsg = {};

const STORY_BGS = [
  'linear-gradient(135deg,#1d4ed8,#0ea5e9)',
  'linear-gradient(135deg,#0f172a,#334155)',
  'linear-gradient(135deg,#059669,#10b981)',
  'linear-gradient(135deg,#ea580c,#f59e0b)',
  'linear-gradient(135deg,#be123c,#e11d48)'
];
const STORY_FILTERS = [
  { id: 'none', name: 'Gốc', css: 'none' },
  { id: 'vivid', name: '8K Rực rỡ', css: 'contrast(1.12) saturate(1.35) brightness(1.04)' },
  { id: 'warm', name: 'Hoàng hôn', css: 'sepia(.25) saturate(1.3) brightness(1.05)' },
  { id: 'soft', name: 'Mịn sáng', css: 'brightness(1.1) contrast(.95) saturate(1.1)' },
  { id: 'bw', name: 'Đen trắng', css: 'grayscale(1) contrast(1.15)' },
  { id: 'retro', name: 'Phim cũ', css: 'sepia(.45) contrast(1.08) brightness(.95)' }
];

let storyCreateMode = 'pick', storyBg = STORY_BGS[0], storyPrivacy = 'public', storyCustomAllow = {};
let storyFilter = 'none', storyMusic = null, storyOverlays = [], storyTags = [], storyAiFlag = false;

function getMutedStoriesMap() {
  if (!me) return {};
  const local = JSON.parse(localStorage.getItem('mutedStories_' + me.uid) || '{}');
  return { ...local, ...(users[me.uid]?.mutedStories || {}) };
}
const isStoryMuted = uid => !!getMutedStoriesMap()[uid];
async function setStoryMuted(uid, mute) {
  if (!me || !uid) return;
  const k = 'mutedStories_' + me.uid, local = JSON.parse(localStorage.getItem(k) || '{}');
  if (mute) local[uid] = 1; else delete local[uid];
  localStorage.setItem(k, JSON.stringify(local));
  await root.child(`users/${me.uid}/mutedStories/${uid}`).set(mute ? true : null).catch(() => {});
  renderStories();
}

const canViewStory = s => {
  if (!s) return false;
  if (s.uid === me?.uid) return true;
  if (!s.privacy || s.privacy === 'public') return true;
  if (s.privacy === 'friends') return !!(friendsMap[me?.uid]?.[s.uid]);
  if (s.privacy === 'custom') return !!(s.customAllow?.[me?.uid]);
  return false;
};

function getActiveNoteAsStory(uid) {
  const n = users[uid]?.note;
  if (!n || !n.text) return null;
  if (n.at && Date.now() - n.at >= 86400000) return null;
  if (n.storyId && stories[n.storyId]) return null;
  return ['note_' + uid, { uid, caption: n.text, isNoteStory: true, privacy: 'public', at: n.at || Date.now() }];
}
function getUserActiveStories(uid) {
  const cutoff = Date.now() - 86400000;
  const list = Object.entries(stories)
    .filter(([, s]) => s.uid === uid && !s.archived && (!s.at || s.at >= cutoff) && canViewStory(s));
  const noteSt = getActiveNoteAsStory(uid);
  if (noteSt) list.push(noteSt);
  return list.sort((a, b) => (a[1].at || 0) - (b[1].at || 0));
}
function getActiveStoryUsers() {
  const cutoff = Date.now() - 86400000, set = new Set();
  Object.values(stories).forEach(s => {
    if (!s.archived && (!s.at || s.at >= cutoff) && !isBlocked(s.uid) && !isStoryMuted(s.uid) && canViewStory(s)) set.add(s.uid);
  });
  Object.keys(users).forEach(uid => {
    if (!isBlocked(uid) && !isStoryMuted(uid) && getActiveNoteAsStory(uid)) set.add(uid);
  });
  return [...set].sort((a, b) => {
    if (a === me?.uid) return -1;
    if (b === me?.uid) return 1;
    const ua = getUserActiveStories(a).some(([id]) => !isStoryViewed(id)) ? 1 : 0;
    const ub = getUserActiveStories(b).some(([id]) => !isStoryViewed(id)) ? 1 : 0;
    return ub - ua;
  });
}
function getViewedStoriesMap() {
  if (!me) return {};
  const local = JSON.parse(localStorage.getItem('viewedStories_' + me.uid) || '{}');
  return { ...local, ...(users[me.uid]?.viewedStories || {}) };
}
function isStoryViewed(sid) { return !!getViewedStoriesMap()[sid]; }
function markStoryViewed(sid) {
  if (!me || !sid || isStoryViewed(sid)) return;
  const k = 'viewedStories_' + me.uid, local = JSON.parse(localStorage.getItem(k) || '{}');
  local[sid] = 1; localStorage.setItem(k, JSON.stringify(local));
  root.child(`users/${me.uid}/viewedStories/${sid}`).set(true).catch(() => {});
  renderStories();
  if (viewMode === 'profile') renderProfilePage();
}

/* ================== STORY CREATOR ================== */
function openStoryModal() {
  storyBg = STORY_BGS[0]; storyPrivacy = 'public'; storyCustomAllow = {};
  storyFilter = 'none'; storyMusic = null; storyOverlays = []; storyTags = []; storyAiFlag = false;
  $('storyForm').reset();
  syncStoryPrivLabel();
  setStoryMode('pick');
  $('storyModal').classList.remove('hidden');
}
function syncStoryPrivLabel() {
  const lbl = storyPrivacy === 'friends' ? '👥 Bạn bè' : (storyPrivacy === 'custom' ? '👤 Tùy chỉnh' : '🌐 Công khai');
  if ($('storyPrivLbl')) $('storyPrivLbl').textContent = lbl;
}
function cycleStoryPrivacy() { openStoryPrivacyModal(null); }

function ensureStoryCreatorTools() {
  const box = $('storyPreviewBox');
  if (!box || box.dataset.enhanced) return;
  box.dataset.enhanced = '1';

  const ovLayer = el('div', 'absolute inset-0 z-10 overflow-hidden pointer-events-none');
  ovLayer.id = 'scOverlayLayer';
  box.append(ovLayer);

  const musPill = el('button', 'hidden absolute top-2.5 left-1/2 -translate-x-1/2 z-20 px-2.5 py-1 rounded-full bg-black/70 border border-white/25 text-[11px] text-white font-bold flex items-center gap-1.5 max-w-[82%] backdrop-blur');
  musPill.type = 'button'; musPill.id = 'scMusicPill';
  box.append(musPill);

  const rail = el('div', 'absolute right-2 top-3 z-20 flex flex-col items-end gap-2');
  rail.id = 'scToolRail';
  const mkT = (ic, lbl, fn) => {
    const b = el('button', 'sv-tool-btn'); b.type = 'button';
    b.innerHTML = `<span class="ic"><i class="fas ${ic}"></i></span><span class="hidden sm:inline">${lbl}</span>`;
    b.onclick = e => { e.stopPropagation(); fn(); };
    return b;
  };
  rail.append(
    mkT('fa-font', 'Văn bản', () => openStoryTextOverlayModal()),
    mkT('fa-sticky-note', 'Nhãn dán', () => openStoryStickerModal()),
    mkT('fa-music', 'Nhạc', () => openStoryMusicModal()),
    mkT('fa-magic', 'Hiệu ứng', () => $('#scFilterRow').classList.toggle('hidden')),
    mkT('fa-user-tag', 'Gắn thẻ', () => openStoryTagModal())
  );
  box.append(rail);

  const fRow = el('div', 'hidden absolute left-2 right-2 bottom-2.5 z-20 flex items-center gap-1.5 overflow-x-auto no-scrollbar p-1.5 rounded-2xl bg-black/70 backdrop-blur border border-white/15');
  fRow.id = 'scFilterRow';
  STORY_FILTERS.forEach(f => {
    const b = el('button', `px-3 py-1.5 rounded-full text-[11px] font-bold shrink-0 transition ${f.id === 'none' ? 'bg-white text-black' : 'bg-white/15 text-white'}`, f.name);
    b.type = 'button';
    b.onclick = e => {
      e.stopPropagation();
      storyFilter = f.id;
      if ($('storyPreviewImg')) $('storyPreviewImg').style.filter = f.css;
      [...fRow.children].forEach(c => { c.className = `px-3 py-1.5 rounded-full text-[11px] font-bold shrink-0 transition ${c === b ? 'bg-white text-black' : 'bg-white/15 text-white'}`; });
    };
    fRow.append(b);
  });
  box.append(fRow);

  const cap = $('storyCaption');
  if (cap) {
    const extra = el('div', 'flex items-center justify-between gap-2 text-xs');
    const leftActs = el('div', 'flex items-center gap-2 min-w-0');
    const aiBtn = el('button', 'px-2.5 py-1.5 rounded-xl bg-[#242526] border border-white/10 font-semibold text-gray-300 shrink-0', '🤖 Nhãn AI: Tắt');
    aiBtn.type = 'button'; aiBtn.id = 'scAiBtn';
    aiBtn.onclick = () => {
      storyAiFlag = !storyAiFlag;
      aiBtn.textContent = storyAiFlag ? '🤖 Nhãn AI: Bật' : '🤖 Nhãn AI: Tắt';
      aiBtn.classList.toggle('border-blue-500', storyAiFlag);
    };
    const tagLbl = el('span', 'text-sky-400 font-semibold truncate', ''); tagLbl.id = 'scTagSummary';
    leftActs.append(aiBtn, tagLbl);
    extra.append(leftActs);
    cap.before(extra);
  }
}

function renderStoryPreviewOverlays() {
  const layer = $('scOverlayLayer'); if (!layer) return;
  layer.replaceChildren();
  storyOverlays.forEach((ov, idx) => {
    const item = el('div', `sv-ov-item pointer-events-auto st-${ov.style || 'classic'}`);
    item.style.left = (ov.x ?? 50) + '%';
    item.style.top = (ov.y ?? 50) + '%';
    item.style.color = ov.color || '#ffffff';
    item.style.fontSize = ov.kind === 'sticker' ? '34px' : '18px';
    if (ov.style === 'bubble' && ov.bg) item.style.background = ov.bg;
    item.textContent = ov.text;

    const del = el('button', 'hidden absolute -top-3 -right-3 w-5 h-5 rounded-full bg-red-600 text-white text-[10px] items-center justify-center', '✕');
    del.type = 'button';
    del.onclick = e => { e.stopPropagation(); storyOverlays.splice(idx, 1); renderStoryPreviewOverlays(); };
    item.append(del);

    let sx = 0, sy = 0, ox = ov.x ?? 50, oy = ov.y ?? 50, moved = false;
    item.onpointerdown = e => {
      e.stopPropagation(); sx = e.clientX; sy = e.clientY; ox = ov.x ?? 50; oy = ov.y ?? 50; moved = false;
      item.setPointerCapture(e.pointerId);
    };
    item.onpointermove = e => {
      if (!item.hasPointerCapture(e.pointerId)) return;
      const box = $('storyPreviewBox').getBoundingClientRect();
      const dx = ((e.clientX - sx) / box.width) * 100, dy = ((e.clientY - sy) / box.height) * 100;
      if (Math.abs(e.clientX - sx) > 3 || Math.abs(e.clientY - sy) > 3) moved = true;
      ov.x = Math.max(10, Math.min(90, ox + dx));
      ov.y = Math.max(12, Math.min(88, oy + dy));
      item.style.left = ov.x + '%'; item.style.top = ov.y + '%';
    };
    item.onclick = e => {
      e.stopPropagation();
      if (!moved) { del.classList.toggle('hidden'); del.classList.toggle('flex'); }
    };
    layer.append(item);
  });

  const mp = $('scMusicPill');
  if (mp) {
    if (storyMusic) {
      mp.innerHTML = `<i class="fas fa-music text-sky-400"></i><span class="truncate">${storyMusic.title} · ${storyMusic.artist}</span><span class="opacity-70">✕</span>`;
      mp.classList.remove('hidden');
      mp.onclick = e => { e.stopPropagation(); storyMusic = null; renderStoryPreviewOverlays(); };
    } else mp.classList.add('hidden');
  }
  if ($('scTagSummary')) $('scTagSummary').textContent = storyTags.length ? `🏷️ ${storyTags.map(t => t.name).join(', ')}` : '';
}

function openStoryTextOverlayModal() {
  $('scTextModal')?.remove();
  let style = 'classic', color = '#ffffff', bubbleBg = 'rgba(24,119,242,.92)';
  const ov = el('div', 'fixed inset-0 bg-black/85 backdrop-blur-sm flex items-center justify-center p-4');
  ov.id = 'scTextModal'; ov.style.zIndex = '112';
  ov.innerHTML = `
    <div class="glass-card w-full max-w-sm p-4 space-y-4">
      <div class="flex items-center justify-between">
        <button type="button" id="stxClose" class="text-xs text-gray-300 font-bold">Hủy</button>
        <div class="flex gap-1.5 text-xs font-bold">
          <button type="button" data-st="classic" class="stx-t px-3 py-1 rounded-full bg-white text-black">Classic</button>
          <button type="button" data-st="deco" class="stx-t px-3 py-1 rounded-full bg-[#242526] text-white">Deco</button>
          <button type="button" data-st="bubble" class="stx-t px-3 py-1 rounded-full bg-[#242526] text-white">Bubble</button>
        </div>
        <button type="button" id="stxDone" class="text-xs text-blue-400 font-extrabold">Xong</button>
      </div>
      <textarea id="stxInput" rows="3" maxlength="120" placeholder="Bắt đầu nhập chữ lên tin..." class="w-full bg-[#242526] border border-white/15 rounded-2xl p-3 text-center text-lg font-bold outline-none resize-none"></textarea>
      <div class="flex items-center justify-center gap-2" id="stxColors"></div>
    </div>`;
  document.body.append(ov);
  const cols = ['#ffffff', '#fde047', '#38bdf8', '#fb7185', '#4ade80', '#111827'];
  const cWrap = ov.querySelector('#stxColors');
  cols.forEach(c => {
    const b = el('button', 'w-7 h-7 rounded-full border-2 border-white/60'); b.type = 'button'; b.style.background = c;
    b.onclick = () => { color = c; $('stxInput').style.color = c; };
    cWrap.append(b);
  });
  ov.querySelectorAll('.stx-t').forEach(b => b.onclick = () => {
    style = b.dataset.st;
    ov.querySelectorAll('.stx-t').forEach(x => { x.className = `stx-t px-3 py-1 rounded-full ${x === b ? 'bg-white text-black' : 'bg-[#242526] text-white'}`; });
  });
  $('stxClose').onclick = () => ov.remove();
  $('stxDone').onclick = () => {
    const t = $('stxInput').value.trim();
    if (t) {
      storyOverlays.push({ kind: 'text', text: t, style, color, bg: bubbleBg, x: 50, y: 45 + (storyOverlays.length * 8) % 30 });
      renderStoryPreviewOverlays();
    }
    ov.remove();
  };
  setTimeout(() => $('stxInput').focus(), 40);
}

function openStoryStickerModal() {
  $('scStickerModal')?.remove();
  const now = new Date();
  const timeStr = `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`;
  const loc = users[me?.uid]?.hometown || users[me?.uid]?.address || 'Việt Nam';
  const chips = [
    { kind: 'text', text: '🕒 ' + timeStr, style: 'bubble', bg: 'rgba(255,255,255,.92)', color: '#111827' },
    { kind: 'text', text: '📍 ' + loc, style: 'bubble', bg: 'rgba(255,255,255,.92)', color: '#e11d48' },
    { kind: 'text', text: '🌤️ 28°C', style: 'bubble', bg: 'rgba(255,255,255,.92)', color: '#0284c7' },
    { kind: 'text', text: '💬 Còn bạn?', style: 'bubble', bg: 'rgba(24,119,242,.95)', color: '#ffffff' }
  ];
  const emojis = ['❤️', '👍', '😂', '😮', '🥰', '🔥', '✨', '🎉', '🎧', '📍', '🥳', '💯', '☕', '🌹', '🫶', '🦋'];

  const ov = el('div', 'fixed inset-0 bg-black/80 backdrop-blur-sm flex items-end sm:items-center justify-center p-0 sm:p-4');
  ov.id = 'scStickerModal'; ov.style.zIndex = '112';
  const card = el('div', 'glass-card w-full max-w-md rounded-b-none sm:rounded-2xl p-4 space-y-4 max-h-[75vh] overflow-y-auto');
  card.innerHTML = `<div class="flex items-center justify-between border-b border-white/10 pb-2"><h3 class="font-extrabold text-base">Nhãn dán</h3><button type="button" onclick="$('scStickerModal').remove()" class="w-8 h-8 rounded-full bg-[#242526] text-gray-300 text-sm">✕</button></div>`;

  const chipWrap = el('div', 'flex flex-wrap gap-2');
  chips.forEach(c => {
    const b = el('button', 'px-3.5 py-2 rounded-full bg-white text-gray-900 font-extrabold text-xs shadow', c.text);
    b.type = 'button';
    b.onclick = () => { storyOverlays.push({ ...c, x: 50, y: 35 + (storyOverlays.length * 10) % 30 }); renderStoryPreviewOverlays(); ov.remove(); };
    chipWrap.append(b);
  });
  const tagChip = el('button', 'px-3.5 py-2 rounded-full bg-white text-blue-600 font-extrabold text-xs shadow', '@ Gắn thẻ');
  tagChip.type = 'button'; tagChip.onclick = () => { ov.remove(); openStoryTagModal(); };
  const musChip = el('button', 'px-3.5 py-2 rounded-full bg-white text-rose-600 font-extrabold text-xs shadow', '🎵 Âm nhạc');
  musChip.type = 'button'; musChip.onclick = () => { ov.remove(); openStoryMusicModal(); };
  chipWrap.append(tagChip, musChip);

  const emoGrid = el('div', 'grid grid-cols-4 gap-2 pt-2');
  emojis.forEach(em => {
    const b = el('button', 'h-14 rounded-2xl bg-[#242526] hover:bg-white/10 text-3xl flex items-center justify-center', em);
    b.type = 'button';
    b.onclick = () => { storyOverlays.push({ kind: 'sticker', text: em, x: 50, y: 50 }); renderStoryPreviewOverlays(); ov.remove(); };
    emoGrid.append(b);
  });
  card.append(chipWrap, emoGrid); ov.append(card);
  ov.onclick = e => { if (e.target === ov) ov.remove(); };
  document.body.append(ov);
}

function openStoryTagModal() {
  $('scTagModal')?.remove();
  const ov = el('div', 'fixed inset-0 bg-black/80 backdrop-blur-sm flex items-end sm:items-center justify-center p-0 sm:p-4');
  ov.id = 'scTagModal'; ov.style.zIndex = '112';
  const card = el('div', 'glass-card w-full max-w-md rounded-b-none sm:rounded-2xl p-4 space-y-3 h-[70vh] flex flex-col');
  card.innerHTML = `<div class="flex items-center justify-between border-b border-white/10 pb-2 shrink-0"><span class="w-10"></span><h3 class="font-extrabold text-base">Gắn thẻ người khác</h3><button type="button" onclick="$('scTagModal').remove()" class="text-xs font-bold text-blue-400 px-2 py-1">Xong</button></div><input id="scTagSearch" placeholder="Tìm kiếm bạn bè..." class="w-full bg-[#242526] border border-white/10 rounded-full px-3.5 py-2 text-xs outline-none shrink-0"><div id="scTagList" class="space-y-1 overflow-y-auto flex-1"></div>`;
  ov.append(card);
  document.body.append(ov);

  const draw = () => {
    const kw = ($('scTagSearch')?.value || '').trim().toLowerCase(), list = $('scTagList');
    if (!list) return;
    list.replaceChildren();
    const peers = Object.keys(users).filter(u => u !== me.uid && !isBlocked(u));
    if (!peers.length) return list.append(el('div', 'text-xs text-gray-400 py-8 text-center', 'Chưa có thành viên nào khác để gắn thẻ.'));
    peers.forEach(uid => {
      const name = users[uid]?.name || 'Người dùng';
      if (kw && !name.toLowerCase().includes(kw)) return;
      const on = storyTags.some(t => t.uid === uid);
      const r = el('button', 'w-full flex items-center justify-between p-2 rounded-xl hover:bg-white/5 text-left');
      r.type = 'button';
      const l = el('div', 'flex items-center gap-3'); l.append(makeAvatar(uid, 'w-9 h-9 text-xs'), el('span', 'text-sm font-semibold', name));
      r.append(l, el('span', `w-5 h-5 rounded-full border flex items-center justify-center text-xs ${on ? 'bg-blue-600 border-blue-600 text-white' : 'border-gray-500'}`, on ? '✓' : ''));
      r.onclick = () => {
        if (on) storyTags = storyTags.filter(t => t.uid !== uid);
        else storyTags.push({ uid, name });
        renderStoryPreviewOverlays(); draw();
      };
      list.append(r);
    });
  };
  $('scTagSearch').oninput = draw; draw();
  ov.onclick = e => { if (e.target === ov) ov.remove(); };
}

function openStoryMusicModal() {
  $('scMusicModal')?.remove();
  let tab = 'forYou', previewAu = null, playingId = null;
  let savedSongs = JSON.parse(localStorage.getItem('savedStorySongs') || '[]');
  const stopPrev = () => { if (previewAu) { previewAu.pause(); previewAu = null; } playingId = null; };

  const ov = el('div', 'fixed inset-0 bg-black/80 backdrop-blur-sm flex items-end sm:items-center justify-center p-0 sm:p-4');
  ov.id = 'scMusicModal'; ov.style.zIndex = '112';
  const card = el('div', 'glass-card w-full max-w-md rounded-b-none sm:rounded-2xl p-4 space-y-3 h-[78vh] flex flex-col');
  card.innerHTML = `
    <div class="flex items-center justify-between shrink-0"><h3 class="font-extrabold text-base">🎵 Chọn nhạc cho tin</h3><button type="button" id="smClose" class="w-8 h-8 rounded-full bg-[#242526] text-gray-300 text-sm">✕</button></div>
    <input id="smSearch" placeholder="Tìm kiếm bài hát, nghệ sĩ (VD: Sơn Tùng, Chillies)..." class="w-full bg-[#242526] border border-white/10 rounded-full px-4 py-2 text-xs sm:text-sm outline-none focus:border-blue-500 shrink-0">
    <div class="flex gap-2 text-xs font-bold shrink-0">
      <button type="button" data-mt="forYou" class="sm-tab px-3.5 py-1.5 rounded-full bg-blue-600/25 text-blue-400">Dành cho bạn</button>
      <button type="button" data-mt="trend" class="sm-tab px-3.5 py-1.5 rounded-full bg-[#242526] text-gray-300">Thịnh hành</button>
      <button type="button" data-mt="saved" class="sm-tab px-3.5 py-1.5 rounded-full bg-[#242526] text-gray-300">Đã lưu</button>
    </div>
    <div id="smList" class="space-y-1.5 overflow-y-auto flex-1 pr-1"><div class="text-xs text-gray-400 text-center py-8">Đang tải danh sách nhạc...</div></div>`;
  ov.append(card);
  document.body.append(ov);

  const drawSongs = list => {
    const wrap = $('smList'); if (!wrap) return; wrap.replaceChildren();
    if (!list.length) return wrap.append(el('div', 'text-xs text-gray-400 text-center py-8', 'Không tìm thấy bài hát phù hợp.'));
    list.forEach(tr => {
      const isSaved = savedSongs.some(s => s.id === tr.id);
      const isPlay = playingId === tr.id;
      const row = el('div', 'flex items-center justify-between gap-2.5 p-2 rounded-xl hover:bg-white/5 cursor-pointer');
      const l = el('div', 'flex items-center gap-3 min-w-0 flex-1');
      const img = el('img', 'w-11 h-11 rounded-lg object-cover bg-[#242526] shrink-0'); img.src = tr.art || 'LOGO%20S-CHATTING.png';
      const info = el('div', 'min-w-0');
      info.append(el('div', 'text-xs sm:text-sm font-bold truncate', tr.title), el('div', 'text-[11px] text-gray-400 truncate', tr.artist));
      l.append(img, info);

      const r = el('div', 'flex items-center gap-1.5 shrink-0');
      const favB = el('button', `w-8 h-8 rounded-full hover:bg-white/10 text-xs ${isSaved ? 'text-blue-400' : 'text-gray-400'}`);
      favB.type = 'button'; favB.innerHTML = `<i class="fas fa-bookmark"></i>`;
      favB.onclick = e => {
        e.stopPropagation();
        if (isSaved) savedSongs = savedSongs.filter(s => s.id !== tr.id);
        else savedSongs.unshift(tr);
        savePref('savedStorySongs', savedSongs.slice(0, 20));
        if (tab === 'saved') drawSongs(savedSongs); else drawSongs(list);
      };
      const playB = el('button', 'w-8 h-8 rounded-full bg-white text-gray-900 text-xs flex items-center justify-center');
      playB.type = 'button'; playB.innerHTML = `<i class="fas ${isPlay ? 'fa-pause' : 'fa-play'}"></i>`;
      playB.onclick = e => {
        e.stopPropagation();
        if (!tr.previewUrl) return showToast('Bài này không có bản nghe thử', 'amber');
        if (isPlay) { stopPrev(); drawSongs(list); }
        else {
          stopPrev(); playingId = tr.id;
          previewAu = new Audio(tr.previewUrl); previewAu.play().catch(() => {});
          previewAu.onended = () => { playingId = null; drawSongs(list); };
          drawSongs(list);
        }
      };
      r.append(favB, playB);
      row.append(l, r);
      row.onclick = () => {
        stopPrev();
        storyMusic = { id: tr.id, title: tr.title, artist: tr.artist, previewUrl: tr.previewUrl, art: tr.art };
        renderStoryPreviewOverlays();
        ov.remove();
        showToast(`Đã gắn nhạc "${tr.title}"`, 'emerald');
      };
      wrap.append(row);
    });
  };

  const fetchTracks = async q => {
    const smList = $('smList'); if (smList) smList.innerHTML = '<div class="text-xs text-gray-400 text-center py-8">Đang tìm nhạc...</div>';
    try {
      const res = await fetch(`https://itunes.apple.com/search?term=${encodeURIComponent(q)}&media=music&entity=song&country=vn&limit=18`);
      const j = await res.json();
      const tracks = (j.results || []).filter(x => x.previewUrl).map(x => ({
        id: String(x.trackId), title: x.trackName, artist: x.artistName, previewUrl: x.previewUrl, art: x.artworkUrl100
      }));
      drawSongs(tracks);
    } catch (_) {
      if ($('smList')) $('smList').innerHTML = '<div class="text-xs text-gray-400 text-center py-8">Không tải được danh sách nhạc (kiểm tra mạng).</div>';
    }
  };

  card.querySelectorAll('.sm-tab').forEach(b => b.onclick = () => {
    tab = b.dataset.mt;
    card.querySelectorAll('.sm-tab').forEach(x => { x.className = `sm-tab px-3.5 py-1.5 rounded-full ${x === b ? 'bg-blue-600/25 text-blue-400' : 'bg-[#242526] text-gray-300'}`; });
    if (tab === 'saved') drawSongs(savedSongs);
    else fetchTracks(tab === 'trend' ? 'nhạc trẻ việt nam hot' : 'chill vpop');
  });
  let sT = 0;
  $('smSearch').oninput = () => {
    clearTimeout(sT);
    const q = $('smSearch').value.trim();
    if (!q) { if (tab === 'saved') drawSongs(savedSongs); else fetchTracks('chill vpop'); return; }
    sT = setTimeout(() => fetchTracks(q), 380);
  };
  const closeAll = () => { stopPrev(); ov.remove(); };
  $('smClose').onclick = closeAll;
  ov.onclick = e => { if (e.target === ov) closeAll(); };
  fetchTracks('chill vpop');
}

function openStoryPrivacyModal(editStoryId = null) {
  $('scPrivacyModal')?.remove();
  const existing = editStoryId ? stories[editStoryId] : null;
  let curP = existing ? (existing.privacy || 'public') : storyPrivacy;
  let curAllow = { ...(existing ? (existing.customAllow || {}) : storyCustomAllow) };
  const wasPaused = svPaused;
  if (editStoryId || !$('storyViewer').classList.contains('hidden')) svPaused = true;

  const ov = el('div', 'fixed inset-0 bg-black/80 backdrop-blur-sm flex items-end sm:items-center justify-center p-0 sm:p-3');
  ov.id = 'scPrivacyModal'; ov.style.zIndex = '112';
  const card = el('div', 'glass-card w-full max-w-md rounded-b-none sm:rounded-2xl max-h-[86vh] flex flex-col overflow-hidden shadow-2xl');
  card.innerHTML = `
    <div class="px-4 py-3.5 border-b border-white/10 flex items-center justify-between shrink-0">
      <button type="button" id="spClose" class="text-xs font-bold text-gray-300">Hủy</button>
      <h3 class="font-extrabold text-base">Quyền riêng tư của tin</h3>
      <button type="button" id="spSave" class="text-xs font-extrabold text-blue-400">Lưu</button>
    </div>
    <div id="spBody" class="p-4 space-y-3 overflow-y-auto flex-1"></div>`;
  ov.append(card);
  document.body.append(ov);

  const draw = () => {
    const body = $('spBody'); if (!body) return;
    body.replaceChildren();
    body.append(el('div', 'font-bold text-sm', 'Ai có thể xem tin của bạn?'), el('div', 'text-xs text-gray-400', 'Tin của bạn sẽ hiển thị trên S-Chat trong 24 giờ.'));
    const opts = [
      { v: 'public', ic: 'fa-globe-asia', t: 'Công khai', d: 'Bất kỳ ai trên S-Chat Social' },
      { v: 'friends', ic: 'fa-user-friends', t: 'Bạn bè', d: 'Chỉ bạn bè của bạn' },
      { v: 'custom', ic: 'fa-user-check', t: 'Tùy chỉnh', d: 'Chọn cụ thể những người có thể nhìn thấy tin' }
    ];
    opts.forEach(o => {
      const on = curP === o.v;
      const r = el('button', `w-full flex items-center justify-between gap-3 p-3 rounded-xl text-left ${on ? 'bg-blue-600/15 border border-blue-500/40' : 'bg-[#242526] border border-white/10'}`);
      r.type = 'button';
      const l = el('div', 'flex items-center gap-3');
      l.innerHTML = `<span class="w-9 h-9 rounded-full bg-white/10 flex items-center justify-center"><i class="fas ${o.ic}"></i></span><div><div class="font-bold text-sm">${o.t}</div><div class="text-xs text-gray-400">${o.d}</div></div>`;
      r.append(l, el('span', `w-5 h-5 rounded-full border-2 flex items-center justify-center text-[10px] ${on ? 'border-blue-500 text-blue-400' : 'border-gray-500'}`, on ? '●' : ''));
      r.onclick = () => { curP = o.v; draw(); };
      body.append(r);
    });

    if (curP === 'custom') {
      body.append(el('div', 'text-xs font-bold text-blue-400 pt-1', 'Chọn người được xem tin:'));
      const fList = el('div', 'space-y-1 max-h-44 overflow-y-auto bg-[#242526] p-2 rounded-xl border border-white/10');
      const peers = Object.keys(users).filter(u => u !== me.uid && !isBlocked(u));
      if (!peers.length) fList.append(el('div', 'text-xs text-gray-400 p-2', 'Chưa có thành viên nào khác.'));
      peers.forEach(uid => {
        const chk = !!curAllow[uid];
        const row = el('button', 'w-full flex items-center justify-between p-1.5 rounded-lg hover:bg-white/5 text-left text-xs');
        row.type = 'button';
        const l = el('div', 'flex items-center gap-2'); l.append(makeAvatar(uid, 'w-7 h-7 text-[10px]', false), el('span', 'font-semibold', users[uid]?.name || 'Người dùng'));
        row.append(l, el('span', `w-5 h-5 rounded border flex items-center justify-center ${chk ? 'bg-blue-600 border-blue-600 text-white' : 'border-gray-500'}`, chk ? '✓' : ''));
        row.onclick = () => { if (curAllow[uid]) delete curAllow[uid]; else curAllow[uid] = true; draw(); };
        fList.append(row);
      });
      body.append(fList);
    }

    const mutedUids = Object.keys(getMutedStoriesMap());
    body.append(el('div', 'text-xs font-bold text-gray-400 pt-3 border-t border-white/10', `Tin bạn đã tắt (${mutedUids.length})`));
    if (!mutedUids.length) body.append(el('div', 'text-xs text-gray-500', 'Bạn chưa tắt tin của ai.'));
    mutedUids.forEach(uid => {
      const r = el('div', 'flex items-center justify-between p-2 rounded-xl bg-[#242526] text-xs');
      const l = el('div', 'flex items-center gap-2'); l.append(makeAvatar(uid, 'w-8 h-8 text-xs', false), el('span', 'font-bold', users[uid]?.name || 'Người dùng'));
      const un = el('button', 'px-3 py-1 rounded-lg bg-blue-600/20 text-blue-400 font-bold', 'Bật lại');
      un.type = 'button'; un.onclick = async () => { await setStoryMuted(uid, false); draw(); showToast('Đã bật lại tin của ' + (users[uid]?.name || 'người này')); };
      r.append(l, un); body.append(r);
    });
  };
  draw();

  const doneClose = () => { ov.remove(); svPaused = wasPaused; };
  $('spClose').onclick = doneClose;
  $('spSave').onclick = async () => {
    if (curP === 'custom' && !Object.keys(curAllow).length) return showToast('Hãy chọn ít nhất 1 người cho mục Tùy chỉnh', 'amber');
    if (editStoryId) {
      await root.child(`stories/${editStoryId}`).update({ privacy: curP, customAllow: curP === 'custom' ? curAllow : null }).catch(fail);
      if (stories[editStoryId]) { stories[editStoryId].privacy = curP; stories[editStoryId].customAllow = curP === 'custom' ? curAllow : null; }
      doneClose();
      if (svCur.list[svCur.idx]) viewStory(editStoryId, stories[editStoryId], svCur.list, svCur.idx);
      showToast('Đã cập nhật quyền riêng tư của tin', 'emerald');
    } else {
      storyPrivacy = curP; storyCustomAllow = curAllow;
      syncStoryPrivLabel(); doneClose();
    }
  };
  ov.onclick = e => { if (e.target === ov) doneClose(); };
}

async function archiveStory(id) {
  if (!id || !stories[id]) return;
  await root.child(`stories/${id}`).update({ archived: true, archivedAt: TS }).catch(fail);
  stories[id].archived = true;
  closeStoryViewer();
  renderStories();
  if (viewMode === 'profile') renderProfilePage();
  showToast('Đã gỡ khỏi tin 24h và lưu vào Kho lưu trữ', 'emerald');
}

function openStoryArchiveModal() {
  $('svArchiveModal')?.remove();
  const wasPaused = svPaused; svPaused = true;
  if (svAudio) svAudio.pause();

  const cutoff = Date.now() - 86400000;
  let tab = 'archived';
  const ov = el('div', 'fixed inset-0 bg-black/80 backdrop-blur-sm flex items-center justify-center p-3');
  ov.id = 'svArchiveModal'; ov.style.zIndex = '112';
  const card = el('div', 'glass-card w-full max-w-lg max-h-[85vh] flex flex-col overflow-hidden shadow-2xl');
  card.innerHTML = `
    <div class="px-4 py-3.5 border-b border-white/10 flex items-center justify-between shrink-0">
      <h3 class="font-extrabold text-base">📦 Kho lưu trữ tin</h3>
      <button type="button" id="saClose" class="w-8 h-8 rounded-full bg-[#242526] text-gray-300 text-sm">✕</button>
    </div>
    <div class="px-4 pt-2.5 flex gap-2 text-xs font-bold shrink-0">
      <button type="button" id="saTabArch" class="px-3.5 py-1.5 rounded-full bg-blue-600/25 text-blue-400">Trong kho lưu trữ</button>
      <button type="button" id="saTabAll" class="px-3.5 py-1.5 rounded-full bg-[#242526] text-gray-300">Tất cả tin của bạn</button>
    </div>
    <div id="saBody" class="p-4 grid grid-cols-2 sm:grid-cols-3 gap-2.5 overflow-y-auto flex-1"></div>`;
  ov.append(card); document.body.append(ov);

  const draw = () => {
    $('saTabArch').className = `px-3.5 py-1.5 rounded-full ${tab === 'archived' ? 'bg-blue-600/25 text-blue-400' : 'bg-[#242526] text-gray-300'}`;
    $('saTabAll').className = `px-3.5 py-1.5 rounded-full ${tab === 'all' ? 'bg-blue-600/25 text-blue-400' : 'bg-[#242526] text-gray-300'}`;
    const body = $('saBody'); body.replaceChildren();
    const mine = Object.entries(stories)
      .filter(([, s]) => s.uid === me.uid && (tab === 'all' || s.archived || (s.at && s.at < cutoff)))
      .sort((a, b) => (b[1].at || 0) - (a[1].at || 0));

    if (!mine.length) {
      return body.append(el('div', 'col-span-full text-xs text-gray-400 text-center py-10', 'Chưa có tin nào trong kho lưu trữ.'));
    }
    mine.forEach(([sid, s]) => {
      const tile = el('div', 'relative aspect-[9/16] rounded-xl overflow-hidden bg-[#242526] border border-white/10 flex flex-col justify-between');
      const media = el('div', 'absolute inset-0 cursor-pointer');
      const img = safeImg(s.img);
      if (img) { const i = el('img', 'w-full h-full object-cover'); i.src = img; media.append(i); }
      else { const d = el('div', 'w-full h-full p-2 flex items-center justify-center text-center text-xs font-bold text-white', s.caption || 'Tin'); d.style.background = s.bg || STORY_BGS[0]; media.append(d); }
      media.onclick = () => { ov.remove(); viewStory(sid, s, [[sid, s]], 0); };

      const topBadge = el('div', 'relative z-10 p-1.5 flex items-center justify-between text-[10px] pointer-events-none');
      const stateTxt = s.archived ? '📦 Đã lưu trữ' : ((s.at && s.at < cutoff) ? '🕒 Đã hết 24h' : '🟢 Đang hiện');
      topBadge.append(el('span', 'px-1.5 py-0.5 rounded bg-black/65 text-white font-semibold', stateTxt));
      const vCnt = getStoryViewersList(s).length;
      if (vCnt) topBadge.append(el('span', 'px-1.5 py-0.5 rounded bg-black/65 text-white font-bold', `👁️ ${vCnt}`));

      const bot = el('div', 'relative z-10 bg-gradient-to-t from-black/95 via-black/70 to-transparent p-1.5 space-y-1.5');
      bot.append(el('div', 'text-[10px] text-gray-200 font-semibold truncate', fmtTime(s.at)));
      const acts = el('div', 'grid grid-cols-3 gap-1 text-[10px] font-bold');
      const reB = el('button', 'py-1 rounded bg-blue-600/85 hover:bg-blue-600 text-white', 'Đăng lại');
      reB.type = 'button';
      reB.onclick = async e => {
        e.stopPropagation();
        await root.child(`stories/${sid}`).update({ archived: null, at: TS }).catch(fail);
        if (stories[sid]) { delete stories[sid].archived; stories[sid].at = Date.now(); }
        renderStories(); draw();
        showToast('Đã đăng lại lên Tin 24h!', 'emerald');
      };
      const hlB = el('button', 'py-1 rounded bg-white/20 hover:bg-amber-500 text-white', '⭐ Bật');
      hlB.type = 'button';
      hlB.onclick = e => { e.stopPropagation(); addStoryToHighlights(s); };
      const delB = el('button', 'py-1 rounded bg-red-600/80 hover:bg-red-600 text-white', 'Xóa');
      delB.type = 'button';
      delB.onclick = async e => {
        e.stopPropagation();
        if (await webConfirm('Xóa vĩnh viễn tin này khỏi kho lưu trữ?', 'Xóa', true)) {
          await root.child(`stories/${sid}`).remove().catch(fail);
          draw(); showToast('Đã xóa vĩnh viễn tin');
        }
      };
      acts.append(reB, hlB, delB); bot.append(acts);
      tile.append(media, topBadge, bot);
      body.append(tile);
    });
  };
  $('saTabArch').onclick = () => { tab = 'archived'; draw(); };
  $('saTabAll').onclick = () => { tab = 'all'; draw(); };
  draw();

  const closeFn = () => { ov.remove(); svPaused = wasPaused; if (!svPaused && svAudio && !svMuted) svAudio.play().catch(() => {}); };
  $('saClose').onclick = closeFn;
  ov.onclick = e => { if (e.target === ov) closeFn(); };
}

let storyVideoDur = 0, _storyObjUrl = '';
function readVideoDuration(file) {
  return new Promise((res, rej) => {
    const v = document.createElement('video'), url = URL.createObjectURL(file);
    v.preload = 'metadata'; v.muted = true; v.playsInline = true;
    v.onloadedmetadata = () => { URL.revokeObjectURL(url); res(v.duration || 0); };
    v.onerror = () => { URL.revokeObjectURL(url); rej(new Error('Không đọc được tệp video')); };
    v.src = url;
  });
}
function fileToDataUrl(file) {
  return new Promise((res, rej) => {
    const r = new FileReader(); r.onload = () => res(r.result); r.onerror = () => rej(new Error('Lỗi đọc file')); r.readAsDataURL(file);
  });
}
async function compressStoryVideo(file, dur) {
  if (!window.MediaRecorder || !HTMLCanvasElement.prototype.captureStream) {
    throw new Error('Video nặng hơn 3.5 MB. Vui lòng chọn video nhẹ hơn!');
  }
  const url = URL.createObjectURL(file), v = document.createElement('video');
  v.muted = true; v.playsInline = true; v.src = url;
  await new Promise((r, j) => { v.onloadeddata = r; v.onerror = j; });
  const k = Math.min(1, 480 / Math.max(v.videoWidth || 480, 1));
  const c = document.createElement('canvas');
  c.width = Math.max(2, Math.round((v.videoWidth || 480) * k) & ~1);
  c.height = Math.max(2, Math.round((v.videoHeight || 854) * k) & ~1);
  const ctx = c.getContext('2d'), stream = c.captureStream(24);
  try {
    const vSt = v.captureStream ? v.captureStream() : (v.mozCaptureStream ? v.mozCaptureStream() : null);
    vSt?.getAudioTracks?.().forEach(t => stream.addTrack(t));
  } catch (_) {}
  const mime = MediaRecorder.isTypeSupported('video/webm;codecs=vp8') ? 'video/webm;codecs=vp8' : (MediaRecorder.isTypeSupported('video/webm') ? 'video/webm' : '');
  const mr = mime ? new MediaRecorder(stream, { mimeType: mime, videoBitsPerSecond: 600000, audioBitsPerSecond: 64000 }) : new MediaRecorder(stream);
  const chunks = [];
  mr.ondataavailable = e => { if (e.data.size) chunks.push(e.data); };
  const done = new Promise(r => { mr.onstop = r; });
  mr.start(250);
  let raf = 0;
  const draw = () => { if (!v.paused && !v.ended) { ctx.drawImage(v, 0, 0, c.width, c.height); raf = requestAnimationFrame(draw); } };
  await v.play(); draw();
  await new Promise(r => {
    const maxMs = Math.min(20000, Math.max(1000, dur * 1000));
    const t = setTimeout(r, maxMs);
    v.onended = () => { clearTimeout(t); r(); };
  });
  cancelAnimationFrame(raf); v.pause(); mr.stop(); await done;
  URL.revokeObjectURL(url);
  const blob = new Blob(chunks, { type: mr.mimeType || 'video/webm' });
  if (blob.size > 4 * 1024 * 1024) throw new Error('Video sau nén vẫn quá nặng (> 4 MB). Hãy chọn video ngắn hơn!');
  return await fileToDataUrl(blob);
}

function setStoryMode(mode) {
  storyCreateMode = mode;
  ensureStoryCreatorTools();
  const isPick = mode === 'pick', isTxt = mode === 'text', isVid = mode === 'video';
  $('storyPickCards').classList.toggle('hidden', !isPick);
  $('storyEditor').classList.toggle('hidden', isPick);
  $('storyBackBtn').classList.toggle('hidden', isPick);
  $('storyBgPicker').classList.toggle('hidden', !isTxt);
  $('storyPreviewImg').classList.toggle('hidden', isTxt || isVid);
  $('storyPreviewVid')?.classList.toggle('hidden', !isVid);
  $('storyPreviewTxt').classList.toggle('hidden', !isTxt);
  if ($('scFilterRow')) $('scFilterRow').classList.add('hidden');

  if (!isVid && $('storyPreviewVid')) { $('storyPreviewVid').pause(); $('storyPreviewVid').removeAttribute('src'); }
  if (isTxt) {
    $('storyFile').value = ''; storyVideoDur = 0;
    $('storyPreviewBox').style.background = storyBg;
    $('storyPreviewTxt').textContent = $('storyCaption').value.trim() || 'Bắt đầu nhập...';
    $('storyBgPicker').replaceChildren(...STORY_BGS.map(bg => {
      const sw = el('button', 'w-7 h-7 rounded-full border-2 border-white/60'); sw.type = 'button'; sw.style.background = bg;
      sw.onclick = () => { storyBg = bg; $('storyPreviewBox').style.background = bg; };
      return sw;
    }));
  } else if (mode === 'photo') {
    $('storyPreviewBox').style.background = '#000';
    $('storyPreviewImg').style.filter = (STORY_FILTERS.find(f => f.id === storyFilter) || STORY_FILTERS[0]).css;
  } else if (isVid) {
    $('storyPreviewBox').style.background = '#000';
  }
  renderStoryPreviewOverlays();
}
$('storyFile').onchange = async () => {
  const f = $('storyFile').files[0]; if (!f) return;
  if (f.type.startsWith('video/')) {
    try {
      const dur = await readVideoDuration(f);
      if (!isFinite(dur) || dur > 20.5) {
        $('storyFile').value = '';
        return showToast('⏱️ Video Story chỉ tối đa 20 giây thôi!', 'red');
      }
      if (f.size > 60 * 1024 * 1024) {
        $('storyFile').value = '';
        return showToast('Video gốc quá lớn (tối đa 60 MB)', 'red');
      }
      storyVideoDur = Math.max(1, Math.min(20, Math.round(dur)));
      if (_storyObjUrl) URL.revokeObjectURL(_storyObjUrl);
      _storyObjUrl = URL.createObjectURL(f);
      $('storyPreviewVid').src = _storyObjUrl;
      setStoryMode('video');
    } catch (err) { $('storyFile').value = ''; fail(err); }
    return;
  }
  storyVideoDur = 0;
  if (_storyObjUrl) URL.revokeObjectURL(_storyObjUrl);
  _storyObjUrl = URL.createObjectURL(f);
  $('storyPreviewImg').src = _storyObjUrl;
  setStoryMode('photo');
};
$('storyCaption').oninput = () => { if (storyCreateMode === 'text') $('storyPreviewTxt').textContent = $('storyCaption').value.trim() || 'Bắt đầu nhập...'; };

$('storyForm').onsubmit = async e => {
  e.preventDefault();
  const f = $('storyFile').files[0], c = $('storyCaption').value.trim();
  if (!f && !c && !storyOverlays.length && !storyMusic) return;
  $('storySubmit').disabled = true;
  $('storySubmit').textContent = f?.type?.startsWith('video/') ? 'Đang xử lý video...' : 'Đang tạo tin...';
  try {
    const it = {
      uid: me.uid, caption: c, privacy: storyPrivacy, at: TS,
      ...(storyPrivacy === 'custom' ? { customAllow: storyCustomAllow } : {}),
      ...(storyFilter !== 'none' ? { filter: storyFilter } : {}),
      ...(storyMusic ? { music: storyMusic } : {}),
      ...(storyOverlays.length ? { overlays: storyOverlays } : {}),
      ...(storyTags.length ? { tags: storyTags } : {}),
      ...(storyAiFlag ? { ai: true } : {})
    };
    if (f && f.type.startsWith('video/')) {
      const dur = await readVideoDuration(f);
      if (!isFinite(dur) || dur > 20.5) throw new Error('Video Story tối đa 20 giây!');
      it.dur = Math.max(1, Math.min(20, Math.round(dur)));
      it.video = f.size <= 3.5 * 1024 * 1024 ? await fileToDataUrl(f) : await compressStoryVideo(f, dur);
    } else if (f) {
      it.img = await compressImage(f, 900, .72);
    } else {
      it.bg = storyBg;
    }
    const mod = await moderateContent({ text: [c, ...storyOverlays.map(o => o.text)].join(' '), img: it.img || '', source: 'Story 24h', alwaysCheckText: true });
    if (!mod.safe) { showToast('🚫 ' + mod.reason, 'red'); $('storySubmit').disabled = false; $('storySubmit').textContent = 'Chia sẻ lên tin'; return; }
    await root.child('stories').push(it);
    $('storyForm').reset();
    closeModal('storyModal');
    showToast('✨ Đã chia sẻ tin!', 'emerald');
  } catch (err) { fail(err); }
  $('storySubmit').disabled = false;
  $('storySubmit').textContent = 'Chia sẻ lên tin';
};

/* ================== STORIES FEED BAR ================== */
function renderStories() {
  if (!me) return;
  const bar = $('storiesBar'), add = el('button', 'shrink-0 w-24 sm:w-28 h-40 sm:h-44 rounded-2xl bg-[#242526] border border-white/10 hover:border-blue-500 overflow-hidden flex flex-col relative');
  add.onclick = openStoryModal;
  const topImg = el('div', 'w-full h-28 sm:h-32 overflow-hidden bg-[#18191B] flex items-center justify-center');
  const myImg = safeImg(users[me.uid]?.avatar);
  if (myImg) { const im = el('img', 'w-full h-full object-cover'); im.src = myImg; topImg.append(im); }
  else topImg.append(makeAvatar(me.uid, 'w-12 h-12 text-lg', false));
  const plus = el('div', 'w-8 h-8 rounded-full bg-blue-600 border-4 border-[#242526] text-white flex items-center justify-center font-bold text-base -mt-4 mx-auto relative z-10', '+');
  const lbl = el('div', 'flex-1 flex items-center justify-center text-[11px] sm:text-xs font-bold text-white pb-1', 'Tạo tin');
  add.append(topImg, plus, lbl);

  const cards = getActiveStoryUsers().map(uid => {
    const list = getUserActiveStories(uid), latest = list[list.length - 1][1], hasUnseen = list.some(([sid]) => !isStoryViewed(sid));
    const b = el('button', 'shrink-0 w-24 sm:w-28 h-40 sm:h-44 rounded-2xl overflow-hidden relative bg-[#242526] border border-white/10 hover:border-blue-500/60');
    b.onclick = () => openUserStories(uid);
    const img = safeImg(latest.img), vid = safeVid(latest.video);
    if (vid) {
      const v = el('video', 'w-full h-full object-cover pointer-events-none bg-black'); v.src = vid; v.muted = true; v.playsInline = true; v.preload = 'metadata';
      v.onloadedmetadata = () => { try { v.currentTime = 0.1; } catch (_) {} };
      b.append(v, el('span', 'absolute top-2 right-2 w-6 h-6 rounded-full bg-black/60 text-white text-[10px] flex items-center justify-center', '▶'));
    } else if (img) {
      const i = el('img', 'w-full h-full object-cover'); i.src = img;
      if (latest.filter) i.style.filter = (STORY_FILTERS.find(f => f.id === latest.filter) || {}).css || 'none';
      b.append(i);
    } else if (latest.isNoteStory) {
      const u = users[uid] || {}, avSrc = safeImg(u.avatar);
      const wrap = el('div', 'relative w-full h-full flex flex-col items-center justify-center p-2 bg-[#18191B] overflow-hidden');
      if (avSrc) {
        const bgIm = el('img', 'absolute inset-0 w-full h-full object-cover scale-125 opacity-75');
        bgIm.src = avSrc; bgIm.style.filter = 'blur(14px) saturate(130%)'; wrap.append(bgIm);
      }
      const cloud = el('div', 'relative z-20 flex flex-col items-start max-w-[88%] -mb-1.5 -translate-x-1.5');
      const bb = el('div', 'px-2.5 py-1.5 rounded-2xl bg-white text-gray-900 text-[10px] font-bold text-center line-clamp-2 shadow-lg', latest.caption || '');
      cloud.append(bb, el('span', 'w-2 h-2 rounded-full bg-white shadow ml-3 -mt-0.5'), el('span', 'w-1.5 h-1.5 rounded-full bg-white shadow ml-4 mt-0.5'));
      const avC = el('div', 'relative z-10'); avC.append(makeAvatar(uid, 'w-11 h-11 text-sm ring-2 ring-white shadow-lg', false));
      wrap.append(cloud, avC); b.append(wrap);
    } else {
      const txtCard = el('div', 'w-full h-full p-2.5 flex items-center justify-center text-xs font-bold text-white text-center break-words', latest.caption || latest.overlays?.[0]?.text || 'Tin');
      txtCard.style.background = latest.bg || STORY_BGS[0];
      b.append(txtCard);
    }
    const ov = el('div', 'absolute inset-0 bg-gradient-to-t from-black/75 via-transparent to-black/20 p-2 flex flex-col justify-between');
    const topRow = el('div', 'flex items-start justify-between');
    const ring = el('div', `rounded-full story-ring ${hasUnseen ? '' : 'seen'} inline-flex`);
    ring.append(makeAvatar(uid, 'w-8 h-8 text-xs'));
    topRow.append(ring);
    if (latest.music) topRow.append(el('span', 'w-5 h-5 rounded-full bg-black/55 text-white text-[9px] flex items-center justify-center', '🎵'));
    ov.append(topRow, el('div', 'text-[11px] font-semibold text-white truncate text-left', (users[uid] && users[uid].name) || 'User'));
    b.append(ov); return b;
  });
  bar.replaceChildren(add, ...cards);
}

/* ================== PC DESKTOP FACEBOOK LAYOUT ENHANCER ================== */
function enhanceDesktopStoryViewer() {
  const sv = $('storyViewer');
  if (!sv || sv.dataset.pcEnhanced) return;
  sv.dataset.pcEnhanced = '1';

  const aside = sv.querySelector('aside');
  if (aside) {
    aside.className = 'hidden md:flex w-[340px] shrink-0 bg-[#18191B] border-r border-white/10 flex-col h-full';
    const topHead = aside.firstElementChild;
    if (topHead) {
      topHead.className = 'px-4 py-3 border-b border-white/10 flex items-center gap-3 shrink-0';
      topHead.innerHTML = `
        <button type="button" onclick="closeStoryViewer()" class="w-10 h-10 rounded-full bg-[#242526] hover:bg-white/15 flex items-center justify-center text-base"><i class="fas fa-times"></i></button>
        <img src="LOGO%20S-CHATTING.png" alt="S-Chat" class="w-10 h-10 rounded-full object-cover border border-white/15">`;
    }
    const scrollWrap = aside.children[1];
    if (scrollWrap) {
      const hdr = el('div', 'space-y-1 pb-2');
      hdr.innerHTML = `
        <h2 class="text-2xl font-extrabold text-gray-100 leading-tight">Tin</h2>
        <div class="text-xs font-semibold text-blue-400 flex items-center gap-1.5">
          <button type="button" id="svPcArchiveBtn" class="hover:underline">Kho lưu trữ</button>
          <span class="text-gray-400">·</span>
          <button type="button" id="svPcSettingsBtn" class="hover:underline">Cài đặt</button>
        </div>`;
      scrollWrap.prepend(hdr);
      $('svPcArchiveBtn').onclick = () => openStoryArchiveModal();
      $('svPcSettingsBtn').onclick = () => openStoryPrivacyModal(null);

      // Ensure "Tin của bạn" text adapts cleanly to light/dark themes
      scrollWrap.querySelectorAll('.text-white').forEach(n => { n.classList.remove('text-white'); n.classList.add('text-gray-100'); });
    }
  }

  const stage = sv.querySelector('section');
  if (stage) {
    // Hide the standalone top-right X on both mobile & PC (we put quick icons + X cleanly)
    stage.querySelectorAll(':scope > button').forEach(b => b.classList.add('!hidden'));

    // Add Facebook PC top-right bar: Menu, Messenger, Notifications, My Avatar
    const pcBar = el('div', 'hidden md:flex absolute top-4 right-4 z-30 items-center gap-2');
    pcBar.id = 'svPcTopBar';
    const mkBtn = (ic, title, fn) => {
      const b = el('button', 'w-10 h-10 rounded-full bg-[#242526] hover:bg-white/20 text-gray-100 flex items-center justify-center text-sm shadow-lg border border-white/10 shrink-0');
      b.type = 'button'; b.title = title; b.innerHTML = `<i class="fas ${ic}"></i>`;
      b.onclick = e => { e.stopPropagation(); fn(b); };
      return b;
    };
    const avBtn = el('button', 'relative w-10 h-10 p-0 border-0 rounded-full flex items-center justify-center shadow-lg shrink-0 hover:brightness-110 transition');
    avBtn.type = 'button'; avBtn.id = 'svPcMyAv'; avBtn.title = 'Tài khoản';
    avBtn.innerHTML = '<span id="svPcMyAvSlot" class="w-10 h-10 rounded-full overflow-hidden flex items-center justify-center"></span><span class="absolute -bottom-0.5 -right-0.5 w-4 h-4 rounded-full bg-[#242526] border-2 border-black text-white text-[8px] flex items-center justify-center pointer-events-none"><i class="fas fa-chevron-down"></i></span>';
    avBtn.onclick = e => { e.stopPropagation(); if (typeof openStoryAccMenu === 'function') openStoryAccMenu(avBtn); };

    pcBar.append(
      mkBtn('fa-th', 'Menu', () => { closeStoryViewer(); openMenuPage(); }),
      mkBtn('fa-comment-dots', 'Tin nhắn', () => { closeStoryViewer(); openMessagesPage(); }),
      mkBtn('fa-bell', 'Thông báo', btn => {
        if (typeof toggleNotifMenu === 'function') {
          toggleNotifMenu(btn);
          const pan = document.querySelector('.u074-pan');
          if (pan) pan.style.zIndex = '115';
        }
      }),
      avBtn
    );
    stage.append(pcBar);
  }

  // Style PC Prev / Next buttons as crisp Facebook circles
  if ($('svPrevBtn')) $('svPrevBtn').className = 'hidden sm:flex w-11 h-11 rounded-full bg-white/90 hover:bg-white text-gray-900 items-center justify-center shrink-0 shadow-xl transition hover:scale-105';
  if ($('svNextBtn')) $('svNextBtn').className = 'hidden sm:flex w-11 h-11 rounded-full bg-white/90 hover:bg-white text-gray-900 items-center justify-center shrink-0 shadow-xl transition hover:scale-105';

  // Add Share button before reply input in #svReactBar
  const rBar = $('svReactBar');
  if (rBar && !$('svShareBtn')) {
    const sh = el('button', 'w-9 h-9 rounded-full hover:bg-white/15 text-white flex items-center justify-center shrink-0 text-sm');
    sh.type = 'button'; sh.id = 'svShareBtn'; sh.title = 'Chia sẻ tin';
    sh.innerHTML = '<i class="fas fa-share"></i>';
    rBar.prepend(sh);
  }
}

/* ================== STORY VIEWER + VIEWER STATS + HOLD TO PAUSE ================== */
function stopStoryAudio() {
  if (svAudio) { svAudio.pause(); svAudio = null; }
  if (svVideoEl) { svVideoEl.pause(); svVideoEl = null; }
}
function stopStoryTimer() { clearInterval(svTimer); svTimer = 0; stopStoryAudio(); }
function closeStoryViewer() {
  stopStoryTimer();
  if (typeof closeAccountMenu === 'function') closeAccountMenu();
  $('svViewersModal')?.remove();
  $('svMoreSheet')?.remove();
  $('svArchiveModal')?.remove();
  $('storyViewer').classList.add('hidden');
}
function svTogglePause() {
  svPaused = !svPaused;
  $('svPauseBtn').innerHTML = svPaused ? '<i class="fas fa-play"></i>' : '<i class="fas fa-pause"></i>';
  if (svAudio) { if (svPaused) svAudio.pause(); else if (!svMuted) svAudio.play().catch(() => {}); }
  if (svVideoEl) { if (svPaused) svVideoEl.pause(); else svVideoEl.play().catch(() => {}); }
}
function openUserStories(uid) {
  const list = getUserActiveStories(uid); if (!list.length) return;
  const firstUnseen = list.findIndex(([sid]) => !isStoryViewed(sid));
  viewStory(list[firstUnseen >= 0 ? firstUnseen : 0][0], list[firstUnseen >= 0 ? firstUnseen : 0][1], list, firstUnseen >= 0 ? firstUnseen : 0);
}
function svGoNext() {
  if (Date.now() < _svHoldBlockTapUntil) return;
  if (svCur.idx < svCur.list.length - 1) {
    const n = svCur.idx + 1; viewStory(svCur.list[n][0], svCur.list[n][1], svCur.list, n, svCur.hlMeta); return;
  }
  if (svCur.hlMeta) { closeStoryViewer(); return; }
  const order = getActiveStoryUsers(), uIdx = order.indexOf(svCur.uid);
  if (uIdx >= 0 && uIdx < order.length - 1) openUserStories(order[uIdx + 1]);
  else closeStoryViewer();
}
function svGoPrev() {
  if (Date.now() < _svHoldBlockTapUntil) return;
  if (svCur.idx > 0) {
    const p = svCur.idx - 1; viewStory(svCur.list[p][0], svCur.list[p][1], svCur.list, p, svCur.hlMeta); return;
  }
  if (svCur.hlMeta) return;
  const order = getActiveStoryUsers(), uIdx = order.indexOf(svCur.uid);
  if (uIdx > 0) {
    const prevList = getUserActiveStories(order[uIdx - 1]);
    if (prevList.length) { const last = prevList.length - 1; viewStory(prevList[last][0], prevList[last][1], prevList, last); }
  }
}

function spawnFloatingStoryEmoji(em, fromBtn) {
  const card = $('svBody')?.parentElement; if (!card) return;
  const cRect = card.getBoundingClientRect();
  const fRect = fromBtn ? fromBtn.getBoundingClientRect() : null;
  const startLeft = fRect ? Math.max(18, Math.min(cRect.width - 42, fRect.left - cRect.left + fRect.width / 2 - 14)) : (cRect.width * 0.7);
  for (let i = 0; i < 3; i++) {
    setTimeout(() => {
      const sp = el('span', 'sv-float-emo', em);
      sp.style.left = (startLeft + (Math.random() * 26 - 13)) + 'px';
      sp.style.setProperty('--sx', `${Math.round(Math.random() * 44 - 22)}px`);
      card.append(sp);
      setTimeout(() => sp.remove(), 1550);
    }, i * 110);
  }
}

function getStoryViewersList(s) {
  if (!s || !s.views) return [];
  return Object.entries(s.views)
    .filter(([uid]) => uid !== s.uid && !isBlocked(uid))
    .map(([uid, v]) => ({ uid, at: v?.at || 0, react: v?.react || '', reacts: Array.isArray(v?.reacts) ? v.reacts : (v?.react ? [v.react] : []) }))
    .sort((a, b) => ((b.reacts.length ? 1 : 0) - (a.reacts.length ? 1 : 0)) || (b.at - a.at));
}

function openStoryViewersModal(storyId) {
  $('svViewersModal')?.remove();
  const s = stories[storyId]; if (!s) return;
  const wasPaused = svPaused;
  svPaused = true;
  if (svAudio) svAudio.pause();

  const list = getStoryViewersList(s);
  const reactedList = list.filter(x => x.reacts.length);
  let curTab = 'all';

  const ov = el('div', 'fixed inset-0 bg-black/75 backdrop-blur-sm flex items-end sm:items-center justify-center p-0 sm:p-4');
  ov.id = 'svViewersModal'; ov.style.zIndex = '112';
  const card = el('div', 'glass-card w-full max-w-md rounded-b-none sm:rounded-2xl overflow-hidden flex flex-col max-h-[78vh] shadow-2xl');
  card.style.animation = 'popIn .18s var(--ux-spring)';

  const hd = el('div', 'px-4 py-3.5 border-b border-white/10 flex items-center justify-between shrink-0');
  const title = el('div', 'flex items-center gap-2 font-extrabold text-base', `👁️ ${list.length} người xem`);
  const closeFn = () => {
    ov.remove();
    svPaused = wasPaused;
    if (!svPaused && svAudio && !svMuted) svAudio.play().catch(() => {});
  };
  const xB = el('button', 'w-8 h-8 rounded-full bg-[#242526] text-gray-300 text-sm', '✕');
  xB.type = 'button'; xB.onclick = closeFn;
  hd.append(title, xB);

  const tabs = el('div', 'px-4 pt-2.5 flex gap-2 text-xs font-bold shrink-0');
  const tAll = el('button', 'px-3.5 py-1.5 rounded-full');
  const tReact = el('button', 'px-3.5 py-1.5 rounded-full');
  tabs.append(tAll, tReact);

  const body = el('div', 'p-3 space-y-1.5 overflow-y-auto flex-1');
  const draw = () => {
    tAll.textContent = `Tất cả (${list.length})`;
    tReact.textContent = `Đã thả cảm xúc (${reactedList.length})`;
    tAll.className = `px-3.5 py-1.5 rounded-full ${curTab === 'all' ? 'bg-blue-600/25 text-blue-400' : 'bg-[#242526] text-gray-300'}`;
    tReact.className = `px-3.5 py-1.5 rounded-full ${curTab === 'react' ? 'bg-rose-500/20 text-rose-400' : 'bg-[#242526] text-gray-300'}`;

    body.replaceChildren();
    const show = curTab === 'react' ? reactedList : list;
    if (!show.length) {
      body.append(el('div', 'text-xs text-gray-400 py-10 text-center', curTab === 'react' ? 'Chưa có ai thả cảm xúc cho tin này.' : 'Chưa có người xem tin này.'));
      return;
    }
    show.forEach(item => {
      const u = users[item.uid] || {};
      const row = el('div', 'flex items-center justify-between gap-3 p-2 rounded-xl hover:bg-white/5');
      const l = el('div', 'flex items-center gap-3 min-w-0 cursor-pointer flex-1');
      l.onclick = () => { ov.remove(); closeStoryViewer(); openProfilePage(item.uid); };

      const avWrap = el('div', 'relative shrink-0');
      avWrap.append(makeAvatar(item.uid, 'w-11 h-11 text-sm'));
      if (item.reacts.length) {
        avWrap.append(el('span', 'absolute -bottom-1 -right-1 px-1 min-w-[20px] h-5 rounded-full bg-[#18191B] border border-white/15 text-xs flex items-center justify-center shadow', item.reacts[item.reacts.length - 1]));
      }
      const meta = el('div', 'min-w-0');
      meta.append(el('div', 'text-sm font-bold truncate', u.name || 'Người dùng'), el('div', 'text-[11px] text-gray-400', fmtTime(item.at)));
      l.append(avWrap, meta);

      const r = el('div', 'flex items-center gap-2 shrink-0');
      if (item.reacts.length) r.append(el('span', 'text-sm tracking-tight', item.reacts.join(' ')));
      const msgB = el('button', 'w-9 h-9 rounded-full bg-[#242526] hover:bg-blue-600 text-gray-200 hover:text-white flex items-center justify-center text-xs');
      msgB.type = 'button'; msgB.title = 'Nhắn tin'; msgB.innerHTML = '<i class="fas fa-comment-dots"></i>';
      msgB.onclick = () => { ov.remove(); closeStoryViewer(); openChat(item.uid); };
      r.append(msgB);
      row.append(l, r); body.append(row);
    });
  };
  tAll.onclick = () => { curTab = 'all'; draw(); };
  tReact.onclick = () => { curTab = 'react'; draw(); };
  draw();

  card.append(hd, tabs, body); ov.append(card);
  ov.onclick = e => { if (e.target === ov) closeFn(); };
  document.body.append(ov);
}

async function downloadStoryImage(s) {
  const img = safeImg(s.img);
  if (img) {
    const a = document.createElement('a'); a.href = img; a.download = `schat-story-${Date.now()}.jpg`; a.click();
    return showToast('Đã lưu ảnh tin về thiết bị', 'emerald');
  }
  const c = document.createElement('canvas'); c.width = 720; c.height = 1280;
  const ctx = c.getContext('2d');
  const g = ctx.createLinearGradient(0, 0, 720, 1280); g.addColorStop(0, '#1d4ed8'); g.addColorStop(1, '#0ea5e9');
  ctx.fillStyle = g; ctx.fillRect(0, 0, 720, 1280);
  ctx.fillStyle = '#ffffff'; ctx.font = 'bold 42px sans-serif'; ctx.textAlign = 'center';
  ctx.fillText((s.caption || s.overlays?.[0]?.text || 'S-Chat Story').slice(0, 32), 360, 640);
  const a = document.createElement('a'); a.href = c.toDataURL('image/jpeg', .9); a.download = `schat-story-${Date.now()}.jpg`; a.click();
  showToast('Đã lưu ảnh tin về thiết bị', 'emerald');
}

async function addStoryToHighlights(s, sid = null) {
  const title = await webPrompt('Đặt tên cho Tin nổi bật:', s.caption ? s.caption.slice(0, 24) : 'Tin nổi bật');
  if (!title) return;
  await root.child(`users/${me.uid}/highlights`).push({
    title,
    img: safeImg(s.img) || '',
    bg: s.bg || '',
    ...(sid ? { storyIds: [sid] } : {}),
    at: TS
  });
  showToast(`Đã lưu vào Tin nổi bật "${title}"`, 'emerald');
}

function openHighlightViewer(uid, hid, h) {
  let list = Array.isArray(h.storyIds) ? h.storyIds.map(sid => [sid, stories[sid]]).filter(([, st]) => !!st) : [];
  if (!list.length) {
    list = [['hl_' + hid, { uid, img: h.img || '', bg: h.bg || STORY_BGS[0], caption: h.title || '', at: h.at || Date.now() }]];
  }
  viewStory(list[0][0], list[0][1], list, 0, { hid, title: h.title || 'Tin nổi bật' });
}

function openStoryMoreMenu(anchor, id, s) {
  $('svMoreSheet')?.remove();
  document.querySelectorAll('.chat-menu,.u477-pk').forEach(x => x.remove());
  const wasPaused = svPaused; svPaused = true;
  if (svAudio) svAudio.pause();
  const resume = () => { svPaused = wasPaused; if (!svPaused && svAudio && !svMuted) svAudio.play().catch(() => {}); };

  const isOwn = s.uid === me.uid, name = users[s.uid]?.name || 'người này';
  const link = location.protocol === 'file:' ? `${location.href.split('#')[0]}#story=${id}` : `${location.origin}/?story=${id}`;
  const hl = svCur.hlMeta;
  const items = (hl && isOwn) ? [
    { icon: 'fa-pen', label: 'Chỉnh sửa tin nổi bật', onClick: () => { closeStoryViewer(); if (typeof openEditHighlightModal === 'function') openEditHighlightModal(hl.hid); } },
    { icon: 'fa-trash', label: 'Xóa tin nổi bật', danger: true, onClick: async () => {
      if (await webConfirm('Bạn có chắc muốn xóa tin nổi bật này?', 'Xóa tin nổi bật', true)) {
        await root.child(`users/${me.uid}/highlights/${hl.hid}`).remove().catch(fail);
        closeStoryViewer(); showToast('Đã xóa tin nổi bật');
      } else resume();
    }},
    { icon: 'fa-bug', label: 'Đã xảy ra lỗi', onClick: () => { closeStoryViewer(); if (typeof openReportModal === 'function') openReportModal(); } }
  ] : isOwn ? [
    { icon: 'fa-pen', label: 'Chỉnh sửa quyền riêng tư của tin', sub: s.privacy === 'friends' ? 'Bạn bè' : (s.privacy === 'custom' ? 'Đối tượng Tùy chỉnh' : 'Công khai'), onClick: () => openStoryPrivacyModal(id) },
    { icon: 'fa-eye', label: `Thống kê người xem (${getStoryViewersList(s).length})`, onClick: () => openStoryViewersModal(id) },
    { icon: 'fa-download', label: 'Lưu ảnh về máy', onClick: () => { downloadStoryImage(s); resume(); } },
    { icon: 'fa-history', label: 'Lưu trữ tin', sub: 'Gỡ khỏi tin và lưu vào kho lưu trữ', onClick: async () => {
      if (await webConfirm('Gỡ khỏi tin 24h hiện tại và lưu vào Kho lưu trữ?', 'Lưu trữ', false)) await archiveStory(id);
      else resume();
    }},
    { icon: 'fa-star', label: 'Lưu vào Tin nổi bật', onClick: () => addStoryToHighlights(s, id).finally(resume) },
    { icon: 'fa-archive', label: 'Mở Kho lưu trữ tin', onClick: () => openStoryArchiveModal() },
    { icon: 'fa-trash', label: 'Xóa khỏi tin của bạn', danger: true, onClick: async () => {
      if (await webConfirm('Xóa tin này khỏi tin của bạn?', 'Xóa', true)) {
        if (String(id).startsWith('note_')) await root.child(`users/${me.uid}/note`).remove().catch(fail);
        else {
          await root.child('stories/' + id).remove().catch(fail);
          if (s.isNoteStory || users[me.uid]?.note?.storyId === id) await root.child(`users/${me.uid}/note`).remove().catch(() => {});
        }
        closeStoryViewer(); renderStories(); showToast('Đã xóa tin');
      } else resume();
    }},
    { icon: 'fa-link', label: 'Sao chép liên kết để chia sẻ tin này', onClick: () => { navigator.clipboard?.writeText(link); showToast('Đã sao chép liên kết tin', 'emerald'); resume(); } },
    { icon: 'fa-bug', label: 'Đã xảy ra lỗi', onClick: () => { closeStoryViewer(); if (typeof openReportModal === 'function') openReportModal(); } }
  ] : [
    { icon: 'fa-link', label: 'Sao chép liên kết để chia sẻ tin này', onClick: () => { navigator.clipboard?.writeText(link); showToast('Đã sao chép liên kết tin', 'emerald'); resume(); } },
    { icon: 'fa-eye-slash', label: `Tắt tin của ${name}`, onClick: async () => { await setStoryMuted(s.uid, true); closeStoryViewer(); showToast(`Đã tắt tin của ${name}`, 'amber'); } },
    { icon: 'fa-exclamation-triangle', label: 'Báo cáo tin / Đã xảy ra lỗi', danger: true, onClick: () => { closeStoryViewer(); if (typeof openReportModal === 'function') openReportModal(); } }
  ];

  if (innerWidth < 768) {
    const ov = el('div', 'fixed inset-0 bg-black/70 backdrop-blur-xs flex items-end justify-center');
    ov.id = 'svMoreSheet'; ov.style.zIndex = '112';
    const sheet = el('div', 'glass-card w-full rounded-b-none rounded-t-3xl p-4 pb-6 space-y-2 max-h-[80vh] overflow-y-auto');
    sheet.style.animation = 'popIn .16s var(--ux-spring)';
    sheet.append(el('div', 'w-10 h-1 rounded-full bg-white/25 mx-auto mb-2'));
    items.forEach(it => {
      const b = el('button', `w-full flex items-center gap-3.5 p-3 rounded-xl hover:bg-white/5 text-left ${it.danger ? 'text-red-400' : ''}`);
      b.type = 'button';
      const ic = el('span', 'w-9 h-9 rounded-full bg-[#242526] flex items-center justify-center shrink-0 text-sm');
      ic.innerHTML = `<i class="fas ${it.icon}"></i>`;
      const txt = el('div', 'min-w-0 flex-1');
      txt.append(el('div', 'text-sm font-bold', it.label));
      if (it.sub) txt.append(el('div', 'text-xs text-gray-400', it.sub));
      b.append(ic, txt);
      b.onclick = () => { ov.remove(); it.onClick(); };
      sheet.append(b);
    });
    ov.append(sheet);
    ov.onclick = e => { if (e.target === ov) { ov.remove(); resume(); } };
    document.body.append(ov);
  } else {
    const menu = el('div', 'chat-menu');
    menu.style.zIndex = '112';
    items.forEach(it => {
      const b = el('button', `chat-menu-item ${it.danger ? 'danger' : ''}`);
      b.append(el('i', `fas ${it.icon}`), el('span', '', it.label));
      b.onclick = () => { menu.remove(); it.onClick(); };
      menu.append(b);
    });
    positionMenu(menu, anchor.getBoundingClientRect(), false);
    setTimeout(() => document.addEventListener('click', function h(e) {
      if (!menu.contains(e.target)) { menu.remove(); document.removeEventListener('click', h); resume(); }
    }), 50);
  }
}

function renderSvSideList() {
  const wrap = $('svSideList'); if (!wrap) return; wrap.replaceChildren();
  getActiveStoryUsers().forEach(uid => {
    const list = getUserActiveStories(uid), latest = list[list.length - 1][1], unseenCnt = list.filter(([sid]) => !isStoryViewed(sid)).length;
    const isCur = uid === svCur.uid;
    const row = el('button', `w-full flex items-center gap-3 p-2.5 rounded-xl text-left transition ${isCur ? 'bg-blue-600/15' : 'hover:bg-white/5'}`);
    const ring = el('div', `rounded-full story-ring ${unseenCnt ? '' : 'seen'} inline-flex shrink-0`);
    ring.append(makeAvatar(uid, 'w-12 h-12 text-sm'));
    const info = el('div', 'min-w-0 flex-1');
    info.append(el('div', 'text-sm font-bold text-gray-100 truncate', (users[uid] && users[uid].name) || 'Người dùng'));
    const sub = unseenCnt ? el('div', 'text-xs text-blue-400 font-semibold truncate', `${unseenCnt} thẻ mới · ${fmtTime(latest.at)}`) : el('div', 'text-xs text-gray-400 truncate', fmtTime(latest.at));
    info.append(sub); row.append(ring, info);
    row.onclick = () => openUserStories(uid);
    wrap.append(row);
  });
}

function viewStory(id, s, list = null, idx = 0, hlMeta = null) {
  enhanceDesktopStoryViewer();
  if (!list) { list = getUserActiveStories(s.uid); idx = Math.max(0, list.findIndex(([sid]) => sid === id)); }
  svCur = { uid: s.uid, list, idx, hlMeta };
  if (!hlMeta) markStoryViewed(id);

  if (s.uid !== me.uid && !String(id).startsWith('note_') && !String(id).startsWith('hl_')) {
    if (!stories[id]) stories[id] = s;
    stories[id].views = stories[id].views || {};
    if (!stories[id].views[me.uid]) stories[id].views[me.uid] = { at: Date.now() };
    root.child(`stories/${id}/views/${me.uid}/at`).set(TS).catch(() => {});
  }
  renderSvSideList();
  if ($('svPcMyAvSlot')) $('svPcMyAvSlot').replaceChildren(makeAvatar(me.uid, 'w-10 h-10 text-sm', false));

  $('svAvatar').replaceChildren(makeAvatar(s.uid, 'w-9 h-9 text-xs'));
  const privIc = s.privacy === 'friends' ? '👥' : (s.privacy === 'custom' ? '👤' : '🌐');
  $('svName').textContent = (users[s.uid] && users[s.uid].name) || 'Người dùng';
  $('svTime').textContent = `${fmtTime(s.at)} ${privIc}`;
  $('svAuthorBtn').onclick = () => { closeStoryViewer(); openProfilePage(s.uid); };

  $('svDelBtn').classList.add('hidden');
  $('svPauseBtn').className = 'hidden md:flex w-8 h-8 rounded-full hover:bg-white/15 text-white items-center justify-center text-xs';

  const ctrlRow = $('svPauseBtn').parentElement;
  let audioBtn = $('svAudioBtn');
  if (!audioBtn) {
    audioBtn = el('button', 'hidden w-8 h-8 rounded-full hover:bg-white/15 text-white flex items-center justify-center text-xs');
    audioBtn.id = 'svAudioBtn'; audioBtn.type = 'button';
    ctrlRow.prepend(audioBtn);
  }
  let moreBtn = $('svMoreBtn');
  if (!moreBtn) {
    moreBtn = el('button', 'w-8 h-8 rounded-full hover:bg-white/15 text-white flex items-center justify-center text-xs');
    moreBtn.id = 'svMoreBtn'; moreBtn.type = 'button'; moreBtn.innerHTML = '<i class="fas fa-ellipsis-h"></i>';
    ctrlRow.append(moreBtn);
  }
  let mobCloseBtn = $('svMobCloseBtn');
  if (!mobCloseBtn) {
    mobCloseBtn = el('button', 'md:hidden w-8 h-8 rounded-full hover:bg-white/15 text-white flex items-center justify-center text-sm');
    mobCloseBtn.id = 'svMobCloseBtn'; mobCloseBtn.type = 'button'; mobCloseBtn.innerHTML = '<i class="fas fa-times"></i>';
    mobCloseBtn.onclick = e => { e.stopPropagation(); closeStoryViewer(); };
    ctrlRow.append(mobCloseBtn);
  }
  moreBtn.onclick = e => { e.stopPropagation(); openStoryMoreMenu(moreBtn, id, stories[id] || s); };

  stopStoryAudio();
  let subMeta = $('svSubMeta');
  if (!subMeta) {
    subMeta = el('div', 'hidden flex flex-wrap items-center gap-1.5 pt-0.5');
    subMeta.id = 'svSubMeta';
    $('svAuthorBtn').parentElement.after(subMeta);
  }
  subMeta.replaceChildren();
  if (s.isNoteStory) {
    const pill = el('button', 'inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-black/50 hover:bg-black/70 backdrop-blur-md text-[11.5px] font-bold text-white shadow cursor-pointer border border-white/10');
    pill.type = 'button'; pill.innerHTML = '<i class="fas fa-comment-dots text-[11px]"></i><span>Khám phá ghi chú</span>';
    pill.onclick = e => { e.stopPropagation(); closeStoryViewer(); if (typeof openNoteModal === 'function') openNoteModal(); };
    subMeta.append(pill);
  }
  const metaParts = [];
  if (hlMeta) metaParts.push(`⭐ Đã thêm vào ${hlMeta.title} ›`);
  if (s.music) metaParts.push(`🎵 ${s.music.title} · ${s.music.artist}`);
  if (Array.isArray(s.tags) && s.tags.length) metaParts.push(`🏷️ ${s.tags.map(t => t.name).join(', ')}`);
  if (s.ai) metaParts.push('🤖 Có dùng AI');
  if (metaParts.length) {
    const tx = el('span', 'text-[11px] text-white/90 font-semibold truncate pl-11', metaParts.join('  •  '));
    if (hlMeta && s.uid === me.uid) {
      tx.classList.add('cursor-pointer');
      tx.onclick = () => { closeStoryViewer(); if (typeof openEditHighlightModal === 'function') openEditHighlightModal(hlMeta.hid); };
    }
    subMeta.append(tx);
  }
  subMeta.classList.toggle('hidden', !subMeta.children.length);

  if (s.music && s.music.previewUrl) {
    audioBtn.classList.remove('hidden');
    const syncMuteIc = () => { audioBtn.innerHTML = svMuted ? '<i class="fas fa-volume-mute text-rose-400"></i>' : '<i class="fas fa-volume-up"></i>'; };
    syncMuteIc();
    svAudio = new Audio(s.music.previewUrl);
    svAudio.loop = true;
    svAudio.muted = svMuted;
    svAudio.play().catch(() => {});
    audioBtn.onclick = e => {
      e.stopPropagation(); svMuted = !svMuted; syncMuteIc();
      if (svAudio) { svAudio.muted = svMuted; if (!svMuted && !svPaused) svAudio.play().catch(() => {}); }
    };
  } else audioBtn.classList.add('hidden');

  const img = safeImg(s.img), vid = safeVid(s.video), body = $('svBody');
  body.replaceChildren();
  if (vid) {
    const v = el('video', 'w-full h-full object-contain');
    v.src = vid; v.playsInline = true; v.autoplay = true; v.muted = svMuted;
    svVideoEl = v;
    audioBtn.classList.remove('hidden');
    const syncVidMute = () => { audioBtn.innerHTML = svMuted ? '<i class="fas fa-volume-mute text-rose-400"></i>' : '<i class="fas fa-volume-up"></i>'; };
    syncVidMute();
    audioBtn.onclick = e => { e.stopPropagation(); svMuted = !svMuted; syncVidMute(); if (svVideoEl) svVideoEl.muted = svMuted; };
    v.play().catch(() => {});
    body.append(v);
  } else if (img) {
    const i = el('img', 'w-full h-full object-contain'); i.src = img;
    if (s.filter) i.style.filter = (STORY_FILTERS.find(f => f.id === s.filter) || {}).css || 'none';
    body.append(i);
  } else if (s.isNoteStory) {
    const u = users[s.uid] || {}, avSrc = safeImg(u.avatar);
    const wrap = el('div', 'relative w-full h-full flex flex-col items-center justify-center px-6 overflow-hidden bg-[#18191B]');
    if (avSrc) {
      const bgIm = el('img', 'absolute inset-0 w-full h-full object-cover scale-125 opacity-80 pointer-events-none');
      bgIm.src = avSrc; bgIm.style.filter = 'blur(30px) saturate(135%) brightness(.92)'; wrap.append(bgIm);
    } else {
      const orb = el('div', 'absolute inset-0 pointer-events-none');
      orb.style.background = 'radial-gradient(circle at 50% 42%,rgba(120,126,138,.78),rgba(20,21,24,.96) 72%)'; wrap.append(orb);
    }
    const tw = el('div', 'relative z-20 flex flex-col items-start max-w-[78%] -translate-x-5 -mb-3');
    const bb = el('div', 'px-5 py-3 rounded-3xl bg-white text-gray-900 font-bold text-sm sm:text-base text-center shadow-2xl break-words', s.caption || '');
    tw.append(
      bb,
      el('span', 'w-3.5 h-3.5 rounded-full bg-white shadow-md ml-8 -mt-1.5'),
      el('span', 'w-2 h-2 rounded-full bg-white shadow-md ml-11 mt-0.5')
    );
    const av = el('div', 'relative z-10 rounded-full ring-2 ring-white/90 shadow-2xl');
    av.append(makeAvatar(s.uid, 'w-36 h-36 text-5xl', false));
    wrap.append(tw, av);
    body.append(wrap);
  } else {
    const d = el('div', 'w-full h-full p-8 text-xl font-bold text-white flex items-center justify-center text-center', s.caption || '');
    d.style.background = s.bg || STORY_BGS[0];
    body.append(d);
  }
  if (Array.isArray(s.overlays) && s.overlays.length) {
    const ovLayer = el('div', 'absolute inset-0 pointer-events-none z-10 overflow-hidden');
    s.overlays.forEach(ov => {
      const item = el('div', `sv-ov-item st-${ov.style || 'classic'}`);
      item.style.left = (ov.x ?? 50) + '%'; item.style.top = (ov.y ?? 50) + '%';
      item.style.color = ov.color || '#ffffff';
      item.style.fontSize = ov.kind === 'sticker' ? '36px' : '19px';
      if (ov.style === 'bubble' && ov.bg) item.style.background = ov.bg;
      item.textContent = ov.text;
      ovLayer.append(item);
    });
    body.append(ovLayer);
  }

  $('svCaption').textContent = s.caption || '';
  $('svCaption').classList.toggle('hidden', !s.caption || (!img && !vid));

  const order = getActiveStoryUsers(), uIdx = order.indexOf(s.uid);
  const atStart = idx === 0 && uIdx <= 0;
  $('svPrevBtn').classList.toggle('invisible', atStart);
  $('svNextBtn').classList.toggle('opacity-60', idx === list.length - 1 && uIdx >= order.length - 1);

  const isOwn = s.uid === me.uid;
  $('svReactBar').classList.toggle('hidden', isOwn);
  if ($('svShareBtn')) {
    $('svShareBtn').onclick = () => {
      const link = location.protocol === 'file:' ? `${location.href.split('#')[0]}#story=${id}` : `${location.origin}/?story=${id}`;
      navigator.clipboard?.writeText(link);
      showToast('Đã sao chép liên kết chia sẻ tin', 'emerald');
    };
  }

  // Mobile Hold-to-Pause & Swipe-up-for-Stats
  const cardWrap = body.parentElement;
  cardWrap.oncontextmenu = e => e.preventDefault();
  let holdTimer = 0, isHolding = false, sx = 0, sy = 0;
  cardWrap.ontouchstart = e => {
    if (e.target.closest('button,input,form')) return;
    sx = e.touches[0].clientX;
    sy = e.touches[0].clientY;
    isHolding = false;
    clearTimeout(holdTimer);
    holdTimer = setTimeout(() => {
      isHolding = true;
      svPaused = true;
      window.getSelection?.()?.removeAllRanges?.();
      if (svAudio) svAudio.pause();
      if (svVideoEl) svVideoEl.pause();
    }, 170);
  };
  cardWrap.ontouchend = e => {
    clearTimeout(holdTimer);
    const dx = (e.changedTouches[0]?.clientX ?? sx) - sx;
    const dy = sy - (e.changedTouches[0]?.clientY ?? sy);
    if (isHolding) {
      isHolding = false;
      svPaused = false;
      if (svAudio && !svMuted) svAudio.play().catch(() => {});
      if (svVideoEl) svVideoEl.play().catch(() => {});
      _svHoldBlockTapUntil = Date.now() + 260;
      return;
    }
    if (Math.abs(dx) > 55 && Math.abs(dx) > Math.abs(dy)) {
      _svHoldBlockTapUntil = Date.now() + 260;
      if (dx < 0) svGoNext(); else svGoPrev();
      return;
    }
    if (isOwn && dy > 55) {
      _svHoldBlockTapUntil = Date.now() + 260;
      openStoryViewersModal(id);
    }
  };
  cardWrap.ontouchcancel = () => {
    clearTimeout(holdTimer);
    if (isHolding) {
      isHolding = false; svPaused = false;
      if (svAudio && !svMuted) svAudio.play().catch(() => {});
      if (svVideoEl) svVideoEl.play().catch(() => {});
    }
  };

  let ownerBar = $('svOwnerBar');
  if (!ownerBar) {
    ownerBar = el('div', 'hidden w-full max-w-[440px] flex items-center justify-between gap-2 pt-2.5 px-1 shrink-0');
    ownerBar.id = 'svOwnerBar';
    $('svReactBar').after(ownerBar);
  }
  ownerBar.classList.toggle('hidden', !isOwn);
  if (isOwn) {
    const drawOwnerBar = (floatReacts = false) => {
      const viewers = getStoryViewersList(stories[id] || s);
      const allReacts = viewers.flatMap(v => v.reacts);
      const uniqueReacts = [...new Set(allReacts)].slice(0, 4).join('');
      const vBtn = el('button', 'flex items-center gap-2 text-left text-white hover:opacity-85 min-w-0 py-1');
      vBtn.type = 'button';
      const avStack = el('div', 'flex -space-x-2 shrink-0');
      viewers.slice(0, 3).forEach(v => { const av = makeAvatar(v.uid, 'w-6 h-6 text-[10px]', false); av.classList.add('ring-2', 'ring-black'); avStack.append(av); });
      const vTxt = el('div', 'min-w-0');
      const reactSummary = allReacts.length ? `<span class="ml-1 text-rose-300 font-bold">· ${uniqueReacts} ${allReacts.length}</span>` : '';
      vTxt.innerHTML = `<div class="text-xs font-extrabold flex items-center gap-1 truncate"><i class="fas fa-chevron-up text-[10px]"></i><span>${viewers.length ? `${viewers.length} người xem` : 'Chưa có người xem'}</span>${reactSummary}</div>`;
      vBtn.append(avStack, vTxt);
      vBtn.onclick = () => openStoryViewersModal(id);

      const acts = el('div', 'flex items-center gap-3 shrink-0 text-[11px] font-semibold text-white');
      const addB = el('button', 'flex flex-col items-center gap-0.5 hover:text-sky-400'); addB.type = 'button';
      addB.innerHTML = '<i class="fas fa-plus-square text-base"></i><span>Thêm tin</span>';
      addB.onclick = () => { closeStoryViewer(); openStoryModal(); };
      const hlB = el('button', 'flex flex-col items-center gap-0.5 hover:text-amber-400'); hlB.type = 'button';
      hlB.innerHTML = '<i class="fas fa-star text-base"></i><span>Nêu bật</span>';
      hlB.onclick = () => { svPaused = true; addStoryToHighlights(stories[id] || s, id).finally(() => { svPaused = false; }); };
      acts.append(addB, hlB);
      ownerBar.replaceChildren(vBtn, acts);

      if (floatReacts && allReacts.length) {
        allReacts.slice(-6).forEach((em, k) => setTimeout(() => spawnFloatingStoryEmoji(em, vBtn), k * 240));
      }
    };
    window._refreshCurStoryOwner = (floatNew = false) => drawOwnerBar(floatNew);
    drawOwnerBar(true);
  } else {
    window._refreshCurStoryOwner = null;
  }

  $('svEmojiRow').replaceChildren(...['👍', '❤️', '🥰', '😆', '😮', '😢', '😡'].map(em => {
    const eb = el('button', 'w-9 h-9 rounded-full hover:bg-white/15 text-xl flex items-center justify-center transition hover:scale-125', em);
    eb.type = 'button';
    eb.onclick = () => {
      spawnFloatingStoryEmoji(em, eb);
      const curView = stories[id]?.views?.[me.uid] || {};
      const reacts = [...new Set([...(curView.reacts || []), em])].slice(-4);
      if (stories[id]) { stories[id].views = stories[id].views || {}; stories[id].views[me.uid] = { at: curView.at || Date.now(), react: em, reacts }; }
      root.child(`stories/${id}/views/${me.uid}`).update({ at: curView.at || TS, react: em, reacts }).catch(fail);

      showToast('Đã thả cảm xúc ' + em, 'emerald');
    };
    return eb;
  }));

  $('svReplyInput').value = '';
  $('svReplyInput').onfocus = () => { svPaused = true; if (svAudio) svAudio.pause(); };
  $('svReplyInput').onblur = () => { svPaused = false; $('svPauseBtn').innerHTML = '<i class="fas fa-pause"></i>'; if (svAudio && !svMuted) svAudio.play().catch(() => {}); };
  $('svReplyForm').onsubmit = async e => {
    e.preventDefault(); const t = $('svReplyInput').value.trim(); if (!t) return;
    $('svReplyInput').value = ''; $('svReplyInput').blur();
    let thumb = '';
    if (safeImg(s.img)) {
      try {
        const im = new Image(); im.src = s.img;
        await new Promise((r, j) => { im.onload = r; im.onerror = j; });
        const k = Math.min(1, 220 / Math.max(im.width, im.height));
        const c = document.createElement('canvas'); c.width = Math.max(1, Math.round(im.width * k)); c.height = Math.max(1, Math.round(im.height * k));
        c.getContext('2d').drawImage(im, 0, 0, c.width, c.height);
        thumb = c.toDataURL('image/jpeg', 0.65);
      } catch (_) { thumb = s.img; }
    }
    const sharedStory = { id, uid: s.uid, caption: (s.caption || '').slice(0, 80), bg: s.bg || '', img: thumb };
    root.child('chats/' + roomOf(s.uid)).push({ uid: me.uid, text: t, sharedStory, at: TS }).catch(fail);
    showToast('Đã gửi trả lời tin', 'emerald');
  };

  const prog = $('svProgress'); prog.replaceChildren();
  const fills = list.map((_, i) => {
    const track = el('div', 'flex-1 h-1 rounded-full bg-white/30 overflow-hidden');
    const fill = el('div', 'h-full bg-white rounded-full');
    fill.style.width = i < idx ? '100%' : '0%';
    track.append(fill); prog.append(track);
    return fill;
  });

  clearInterval(svTimer); svElapsed = 0; svPaused = false;
  $('svPauseBtn').innerHTML = '<i class="fas fa-pause"></i>';
  $('storyViewer').classList.remove('hidden');

  const curDur = vid ? Math.min(20000, Math.max(3000, (s.dur || 10) * 1000)) : SV_DUR;
  svTimer = setInterval(() => {
    if ($('storyViewer').classList.contains('hidden')) return stopStoryTimer();
    if (svPaused) return;
    svElapsed += 50;
    fills[idx].style.width = Math.min(100, (svElapsed / curDur) * 100) + '%';
    if (svElapsed >= curDur) svGoNext();
  }, 50);
}
function refreshActiveStoryOwnerStats() {
  if (!$('storyViewer') || $('storyViewer').classList.contains('hidden')) return;
  if (typeof window._refreshCurStoryOwner === 'function') window._refreshCurStoryOwner(true);
}