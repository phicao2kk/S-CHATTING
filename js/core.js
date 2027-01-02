const firebaseConfig = {
  apiKey: "AIzaSyCtGBNx3fW7l5_Du0aWaxNGACT2DabMmOs",
  authDomain: location.protocol === 'file:' ? "fir-s-schatting.firebaseapp.com" : location.host,
  databaseURL: "https://fir-s-schatting-default-rtdb.asia-southeast1.firebasedatabase.app",
  projectId: "fir-s-schatting",
  storageBucket: "fir-s-schatting.firebasestorage.app",
  messagingSenderId: "172028367515",
  appId: "1:172028367515:web:6d390de21478e8d619ec3e",
  measurementId: "G-X92H76HWJT"
};
const fb = firebase.initializeApp(firebaseConfig);
const auth = fb.auth();
const root = fb.database().ref('social');
const TS = firebase.database.ServerValue.TIMESTAMP;

function getRtcIceServers(){
  const base=[
    {urls:'stun:stun.l.google.com:19302'},
    {urls:'stun:stun1.l.google.com:19302'},
    {urls:'stun:stun2.l.google.com:19302'},
    {urls:'stun:stun.cloudflare.com:3478'}
  ];
  return Array.isArray(window.SCHAT_TURN_SERVERS)?[...base,...window.SCHAT_TURN_SERVERS]:base;
}
async function loadTurnServers(){
  if(location.protocol==='file:'||window._turnLoaded||!me||me.isOfflineMock)return;
  window._turnLoaded=true;
  try{
    const headers={};
    if(typeof me.getIdToken==='function') headers.Authorization='Bearer '+await me.getIdToken();
    const r=await fetch('/api/turn',{headers});
    if(!r.ok)return;
    const j=await r.json().catch(()=>({}));
    if(Array.isArray(j.iceServers)&&j.iceServers.length) window.SCHAT_TURN_SERVERS=j.iceServers;
  }catch(_){}
}
function touchChatRoom(uid){
  if(!me||!uid||uid===me.uid)return;
  const rk=[me.uid,uid].sort().join('_');
  (chatReads[rk]||(chatReads[rk]={}))[me.uid]=Date.now();
  root.child(`chatRead/${rk}/${me.uid}`).set(TS).catch(()=>{});
}

const VN_PROVINCES = [
  'Hà Nội', 'TP. Hồ Chí Minh', 'Đà Nẵng', 'Hải Phòng', 'Cần Thơ',
  'An Giang', 'Bà Rịa - Vũng Tàu', 'Bắc Giang', 'Bắc Kạn', 'Bạc Liêu',
  'Bắc Ninh', 'Bến Tre', 'Bình Định', 'Bình Dương', 'Bình Phước',
  'Bình Thuận', 'Cà Mau', 'Cao Bằng', 'Đắk Lắk', 'Đắk Nông',
  'Điện Biên', 'Đồng Nai', 'Đồng Tháp', 'Gia Lai', 'Hà Giang',
  'Hà Nam', 'Hà Tĩnh', 'Hải Dương', 'Hậu Giang', 'Hòa Bình',
  'Hưng Yên', 'Khánh Hòa', 'Kiên Giang', 'Kon Tum', 'Lai Châu',
  'Lâm Đồng', 'Lạng Sơn', 'Lào Cai', 'Long An', 'Nam Định',
  'Nghệ An', 'Ninh Bình', 'Ninh Thuận', 'Phú Thọ', 'Phú Yên',
  'Quảng Bình', 'Quảng Nam', 'Quảng Ngãi', 'Quảng Ninh', 'Quảng Trị',
  'Sóc Trăng', 'Sơn La', 'Tây Ninh', 'Thái Bình', 'Thái Nguyên',
  'Thanh Hóa', 'Thừa Thiên Huế', 'Tiền Giang', 'Trà Vinh', 'Tuyên Quang',
  'Vĩnh Long', 'Vĩnh Phúc', 'Yên Bái'
];
const SCHOOL_PRESETS = ['Học sinh THPT', 'Sinh viên Đại học / Cao đẳng', 'Học sinh THCS', 'Đã tốt nghiệp Đại học', 'Đã tốt nghiệp THPT'];
const LANGUAGE_PRESETS = ['Tiếng Việt', 'Tiếng Anh', 'Tiếng Việt, Tiếng Anh', 'Tiếng Nhật', 'Tiếng Hàn', 'Tiếng Trung'];

function bindSelectWithCustom(sel, customInp, options, curVal = '', placeholder = '-- Chọn --') {
  if (!sel) return;
  sel.replaceChildren();
  const def = document.createElement('option');
  def.value = ''; def.textContent = placeholder;
  sel.append(def);
  options.forEach(v => {
    const o = document.createElement('option');
    o.value = v; o.textContent = v;
    sel.append(o);
  });
  if (customInp) {
    const cus = document.createElement('option');
    cus.value = '__custom__'; cus.textContent = '✏️ Khác (tự nhập)...';
    sel.append(cus);
  }
  const clean = String(curVal || '').trim();
  if (!clean) {
    sel.value = '';
    customInp?.classList.add('hidden');
  } else if (options.includes(clean)) {
    sel.value = clean;
    customInp?.classList.add('hidden');
  } else if (customInp) {
    sel.value = '__custom__';
    customInp.value = clean;
    customInp.classList.remove('hidden');
  } else {
    const o = document.createElement('option');
    o.value = clean; o.textContent = clean;
    sel.append(o); sel.value = clean;
  }
  if (customInp) {
    sel.onchange = () => {
      const isC = sel.value === '__custom__';
      customInp.classList.toggle('hidden', !isC);
      if (isC) setTimeout(() => customInp.focus(), 20);
    };
  }
  sel._syncUI?.();
}
function readSelectOrCustom(sel, customInp) {
  if (!sel) return '';
  return sel.value === '__custom__' ? (customInp?.value || '').trim() : sel.value.trim();
}

const $ = id => document.getElementById(id);
const el = (tag, cls, text) => { const n=document.createElement(tag); if(cls)n.className=cls; if(text!=null)n.textContent=text; return n; };
const safeImg = s => (typeof s==='string' && s.startsWith('data:image/')) ? s : '';
const fmtTime = t => { if(!t)return'Vừa xong'; const d=Date.now()-t; if(d<60000)return'Vừa xong'; if(d<3600000)return Math.floor(d/60000)+' phút trước'; if(d<86400000)return Math.floor(d/3600000)+' giờ trước'; return new Date(t).toLocaleDateString('vi-VN'); };

const postFormEl = $('postForm');
function parkPostForm(){
  const slot=$('feedComposerSlot');
  if(slot && postFormEl && !slot.contains(postFormEl)) slot.append(postFormEl);
}

let me=null, users={}, posts={}, stories={}, groups={}, communities={}, friendsMap={}, friendReqs={}, chatReads={}, typingMap={};
let boxes={}, watched={}, drafts={}, replyState={}, loadedFeed=false;
let viewMode='feed', filterMode='all', searchTerm='', viewingProfileUid=null, profileTab='all', profilePostView='list';
let pendingName='', pendingRegProfile=null, pendingAvatarData='', pendingGroupAvatar='';
let savedPosts = JSON.parse(localStorage.getItem('savedPosts')||'{}');
let chatMeta = JSON.parse(localStorage.getItem('chatMeta')||'{}');

let _lastPrefsSig='', _migratedPrefs=false;
function savePref(key, val){
  localStorage.setItem(key, JSON.stringify(val));
  if(me){
    root.child(`users/${me.uid}/prefs`).update({[key]:val,[`_has/${key}`]:true}).catch(()=>{});
  }
}
function applySyncedPrefs(myU){
  if(!me||!myU) return;
  const p=myU.prefs||{}, has=p._has||{};
  const sig=JSON.stringify(p);
  if(sig===_lastPrefsSig) return;
  _lastPrefsSig=sig;

  const syncObj=(key, curVal, assign)=>{
    if(has[key]){
      const v=(p[key]&&typeof p[key]==='object'&&!Array.isArray(p[key]))?p[key]:{};
      assign(v); localStorage.setItem(key, JSON.stringify(v));
    }else if(!_migratedPrefs && Object.keys(curVal||{}).length){
      savePref(key, curVal);
    }
  };
  const syncArr=(key, curVal, assign)=>{
    if(has[key]){
      const raw=p[key];
      const v=Array.isArray(raw)?raw:(raw&&typeof raw==='object'?Object.values(raw):[]);
      assign(v); localStorage.setItem(key, JSON.stringify(v));
    }else if(!_migratedPrefs && Array.isArray(curVal) && curVal.length){
      savePref(key, curVal);
    }
  };

  syncObj('savedPosts', savedPosts, v=>{ savedPosts=v; });
  if(typeof savedCols!=='undefined'){
    if(has.savedCols){
      const raw=p.savedCols, v=Array.isArray(raw)?raw:(raw&&typeof raw==='object'?Object.values(raw):[]);
      savedCols=v; localStorage.setItem('savedCols', JSON.stringify(v));
    }else if(!_migratedPrefs && localStorage.getItem('savedCols')) savePref('savedCols', savedCols);
  }
  if(typeof savedColMap!=='undefined') syncObj('savedColMap', savedColMap, v=>{ savedColMap=v; });
  if(typeof notifRead!=='undefined') syncObj('notifRead', notifRead, v=>{ notifRead=v; });
  if(typeof notifTimes!=='undefined') syncObj('notifTimes', notifTimes, v=>{ notifTimes=v; });
  syncObj('chatMeta', chatMeta, v=>{ chatMeta=v; });
  if(typeof hiddenPosts!=='undefined') syncObj('hiddenPosts', hiddenPosts, v=>{ hiddenPosts=v; });
  if(typeof mutedPosts!=='undefined') syncObj('mutedPosts', mutedPosts, v=>{ mutedPosts=v; });
  if(typeof recentSearches!=='undefined') syncArr('recentSearches', recentSearches, v=>{ recentSearches=v; });
  const prevDtKeys=typeof dtPassed!=='undefined'?Object.keys(dtPassed).sort().join(','):'';
  if(typeof dtPassed!=='undefined') syncObj('dtPassed', dtPassed, v=>{ dtPassed=v; });
  const dtPassedChanged=typeof dtPassed!=='undefined'&&Object.keys(dtPassed).sort().join(',')!==prevDtKeys;
  if(has.savedStorySongs){
    const raw=p.savedStorySongs, v=Array.isArray(raw)?raw:(raw&&typeof raw==='object'?Object.values(raw):[]);
    localStorage.setItem('savedStorySongs', JSON.stringify(v));
  }else if(!_migratedPrefs){
    const locSongs=JSON.parse(localStorage.getItem('savedStorySongs')||'[]');
    if(locSongs.length) savePref('savedStorySongs', locSongs);
  }
  _migratedPrefs=true;

  if(typeof updateNotifBadge==='function') updateNotifBadge();
  if(typeof updateChatBadges==='function') updateChatBadges();
  if(typeof renderFriends==='function') renderFriends();
  if(typeof refreshPcChatMenu==='function') refreshPcChatMenu();
  if(viewMode==='feed'&&typeof renderFeed==='function') renderFeed();
  if(viewMode==='saved'&&typeof renderSavedPage==='function') renderSavedPage();
  if(viewMode==='messages'&&!msgPageKey&&typeof renderMessagesPage==='function') renderMessagesPage();
  if(dtPassedChanged&&viewMode==='dating'&&$('datingMain')&&!$('datingMain').classList.contains('hidden')&&typeof buildDatingDeck==='function') buildDatingDeck();
}
let theme = localStorage.getItem('theme')||'dark';
let authMode='login', groupSelected=new Set(), callStream=null, callTimer=null, callMuted=false, forwardPayload=null;
let recentEmojis = JSON.parse(localStorage.getItem('recentEmojis')||'["👍","😂","❤️","🎉","🙏","🔥","😍"]');

function applyTheme(){
  const resolved=theme==='auto'?(matchMedia('(prefers-color-scheme:dark)').matches?'dark':'light'):theme;
  document.documentElement.setAttribute('data-theme',resolved);
  document.documentElement.classList.toggle('is-compact',localStorage.getItem('compactMode')==='1');
  const acc=localStorage.getItem('accentColor');
  const isCustom=!!acc&&acc!=='#1877F2';
  document.documentElement.classList.toggle('has-accent',isCustom);
  if(isCustom){
    document.documentElement.style.setProperty('--ux-accent',acc);
    document.documentElement.style.setProperty('--ux-accent-soft',`color-mix(in srgb, ${acc} 16%, transparent)`);
  }else{
    document.documentElement.style.removeProperty('--ux-accent');
    document.documentElement.style.removeProperty('--ux-accent-soft');
  }
  const ic=resolved==='dark'?'fas fa-moon':'fas fa-sun';
  if($('authThemeIcon')) $('authThemeIcon').className=ic+' text-sm';
  if($('accThemeIcon')) $('accThemeIcon').className=ic;
  if(typeof boxes!=='undefined'&&typeof applyChatThemeToBox==='function'){
    Object.values(boxes).forEach(b=>applyChatThemeToBox(b,b.themeId||'default'));
    if(window._fullChatBox) applyChatThemeToBox(window._fullChatBox,window._fullChatBox.themeId||'default');
  }
}
function toggleTheme(){ theme=document.documentElement.getAttribute('data-theme')==='dark'?'light':'dark'; localStorage.setItem('theme',theme); applyTheme(); }
applyTheme();

function openAppThemeColorModal(){
  $('appThemeColorModal')?.remove();
  const COLORS=[
    ['#1877F2','Xanh S-Chat mặc định'],
    ['#6A57F2','Tím kính (Lucian)'],
    ['#7C3AED','Tím thạch anh'],
    ['#DB2777','Hồng hoa đăng'],
    ['#DC2626','Đỏ cherry'],
    ['#059669','Xanh cỏ ba lá'],
    ['#0EA5E9','Xanh da trời'],
    ['#D97706','Hổ phách']
  ];
  const ov=el('div','fixed inset-0 z-[110] bg-black/75 backdrop-blur-sm flex items-center justify-center p-3');
  ov.id='appThemeColorModal';
  const card=el('div','glass-card w-full max-w-sm p-4 space-y-3 shadow-2xl max-h-[85vh] overflow-y-auto');
  card.style.animation='popIn .18s var(--ux-spring)';

  const hd=el('div','flex items-center justify-between border-b border-white/10 pb-2.5');
  const closeB=el('button','w-8 h-8 rounded-full bg-[#242526] text-gray-300 text-sm','✕'); closeB.type='button'; closeB.onclick=()=>ov.remove();
  hd.append(el('h3','font-extrabold text-base','Đổi màu giao diện'),closeB);

  const modeRow=el('div','grid grid-cols-3 gap-1.5 text-xs font-bold');
  const list=el('div','space-y-1.5');
  const draw=()=>{
    modeRow.replaceChildren();
    [['dark','🌙 Tối'],['light','☀️ Sáng'],['auto','⚙️ Tự động']].forEach(([m,lb])=>{
      const b=el('button',`py-2 rounded-xl border ${theme===m?'bg-blue-600 text-white border-blue-500':'bg-[#242526] border-white/10 text-gray-300'}`,lb);
      b.type='button'; b.onclick=()=>{ theme=m; localStorage.setItem('theme',m); applyTheme(); draw(); };
      modeRow.append(b);
    });
    const cur=localStorage.getItem('accentColor')||'#1877F2';
    list.replaceChildren();
    COLORS.forEach(([hex,name])=>{
      const on=cur.toUpperCase()===hex.toUpperCase();
      const r=el('button',`w-full flex items-center justify-between p-2.5 rounded-xl border text-left text-xs sm:text-sm font-bold ${on?'bg-blue-600/15 border-blue-500':'bg-[#242526] border-white/10 hover:bg-white/5'}`);
      r.type='button';
      const l=el('div','flex items-center gap-3');
      const dot=el('span','w-6 h-6 rounded-full shrink-0 border border-white/25'); dot.style.background=hex;
      l.append(dot,el('span','',name));
      r.append(l,el('span','text-blue-400 font-extrabold',on?'✓':''));
      r.onclick=()=>{ localStorage.setItem('accentColor',hex); applyTheme(); draw(); showToast('Đã đổi màu giao diện: '+name,'emerald'); };
      list.append(r);
    });
  };
  draw();
  card.append(hd,el('div','text-xs font-bold text-gray-400','Chế độ nền'),modeRow,el('div','text-xs font-bold text-gray-400 pt-1','Màu chủ đề'),list);
  ov.append(card);
  ov.onclick=e=>{ if(e.target===ov)ov.remove(); };
  document.body.append(ov);
}

const TOAST_BG={violet:'#242526',blue:'#1877F2',red:'#dc2626',emerald:'#059669',amber:'#d97706'};
function showToast(msg,color='blue'){
  const t=$('toast'), m=$('toastMsg'); if(!t||!m)return;
  m.textContent=msg; t.style.background=TOAST_BG[color]||TOAST_BG.blue;
  t.style.zIndex='9999'; document.body.append(t);
  t.classList.remove('hidden'); clearTimeout(t._t); t._t=setTimeout(()=>t.classList.add('hidden'),3200);
}
const fail = err => showToast('Lỗi: '+(err&&err.message?err.message:err),'red');

function openWebDialog({title='Xác nhận',msg='',okText='Đồng ý',danger=false,isPrompt=false,placeholder=''}){
  return new Promise(resolve=>{
    const m=$('webDialogModal'), inp=$('wdInput'), ok=$('wdOk'), cancel=$('wdCancel'), ic=$('wdIcon');
    $('wdTitle').textContent=title; $('wdMsg').textContent=msg;
    ok.textContent=okText;
    ok.className=`px-4 py-2 rounded-xl text-xs sm:text-sm font-semibold text-white ${danger?'bg-red-600 hover:bg-red-500':'bg-blue-600 hover:bg-blue-500'}`;
    ic.className=`w-10 h-10 rounded-full flex items-center justify-center shrink-0 ${danger?'bg-red-500/15 text-red-400':'bg-blue-500/15 text-blue-400'}`;
    ic.innerHTML=`<i class="fas ${isPrompt?'fa-envelope':danger?'fa-triangle-exclamation':'fa-circle-question'}"></i>`;
    inp.classList.toggle('hidden',!isPrompt); inp.value=''; inp.placeholder=placeholder;
    m.style.zIndex='9000'; document.body.append(m);
    m.classList.remove('hidden');
    if(isPrompt) setTimeout(()=>inp.focus(),30); else setTimeout(()=>ok.focus(),30);

    const done=val=>{
      m.classList.add('hidden');
      document.removeEventListener('keydown',onKey);
      m.onclick=null; cancel.onclick=null; $('webDialogForm').onsubmit=null;
      resolve(val);
    };
    const onKey=e=>{ if(e.key==='Escape') done(isPrompt?null:false); };
    document.addEventListener('keydown',onKey);
    m.onclick=e=>{ if(e.target===m) done(isPrompt?null:false); };
    cancel.onclick=()=>done(isPrompt?null:false);
    $('webDialogForm').onsubmit=e=>{ e.preventDefault(); done(isPrompt?inp.value.trim():true); };
  });
}
const webConfirm=(msg,okText='Xóa',danger=true)=>openWebDialog({title:'Xác nhận thao tác',msg,okText,danger});
const webPrompt=(msg,placeholder='')=>openWebDialog({title:'Nhập thông tin',msg,okText:'Tiếp tục',danger:false,isPrompt:true,placeholder});

function positionMenu(menu,anchorRect,preferUp=false,edgeGap=12){
  menu.style.visibility='hidden'; menu.style.top='0px'; menu.style.left='0px'; menu.style.maxHeight='';
  const isMobileNotif = innerWidth<640 && menu.classList.contains('u074-pan');
  if(isMobileNotif) menu.style.width=(innerWidth-24)+'px';
  document.body.append(menu);
  const isIOS=/iPad|iPhone|iPod/.test(navigator.userAgent)||(navigator.platform==='MacIntel'&&navigator.maxTouchPoints>1);
  const probe=document.createElement('div');
  probe.style.cssText='position:fixed;top:0;height:var(--sat,0px);padding-bottom:var(--sab,0px);width:0;pointer-events:none;visibility:hidden';
  document.body.append(probe);
  const pcs=getComputedStyle(probe), satPx=parseFloat(pcs.height)||0, sabPx=parseFloat(pcs.paddingBottom)||0;
  probe.remove();
  const pad=innerWidth>=640?Math.max(edgeGap,16):12, gap=isMobileNotif?12:8;
  const minTop=Math.max(pad,satPx+10,(innerWidth<768&&isIOS)?58:0);
  const botPad=Math.max(pad,sabPx+(innerWidth<1024&&menu.classList.contains('u074-pan')?88:16),(innerWidth<768&&isIOS)?28:0);
  const r0=menu.getBoundingClientRect();
  const left=isMobileNotif?12:Math.min(Math.max(pad,anchorRect.left+anchorRect.width/2-r0.width/2),Math.max(pad,innerWidth-r0.width-pad));
  menu.style.left=left+'px';
  const r=menu.getBoundingClientRect();
  const belowTop=Math.max(minTop,anchorRect.bottom+gap);
  const spaceBelow=innerHeight-botPad-belowTop, spaceAbove=(anchorRect.top-gap)-minTop;
  let top;
  if(preferUp){
    if(r.height<=spaceAbove||spaceAbove>=spaceBelow){ top=Math.max(minTop,anchorRect.top-gap-r.height); menu.style.maxHeight=Math.max(160,anchorRect.top-gap-minTop)+'px'; }
    else{ top=belowTop; menu.style.maxHeight=Math.max(160,spaceBelow)+'px'; }
  }else{
    if(r.height<=spaceBelow||spaceBelow>=spaceAbove){ top=belowTop; menu.style.maxHeight=Math.max(160,innerHeight-botPad-top)+'px'; }
    else{ top=Math.max(minTop,anchorRect.top-gap-r.height); menu.style.maxHeight=Math.max(160,anchorRect.top-gap-minTop)+'px'; }
  }
  menu.style.top=top+'px'; menu.style.visibility='visible';
}
window.addEventListener('scroll',e=>{
  if(e.target===document||e.target===document.scrollingElement){
    document.querySelectorAll('.u477-pk,.chat-menu,.search-pop,.u130-menu').forEach(x=>x.remove());
    document.querySelectorAll('.u130-btn').forEach(b=>b.setAttribute('aria-expanded','false'));
  }
},{passive:true});

let _u130Seq=0;
function makeSelectLabelNode(rawText){
  const t=String(rawText||'').trim();
  const wrap=el('span','inline-flex items-center gap-1.5 min-w-0 truncate');
  if(t.startsWith('♂ ')){
    wrap.innerHTML='<i class="fas fa-mars text-sky-400 text-xs shrink-0"></i>';
    wrap.append(el('span','truncate',t.slice(2)));
  }else if(t.startsWith('♀ ')){
    wrap.innerHTML='<i class="fas fa-venus text-pink-400 text-xs shrink-0"></i>';
    wrap.append(el('span','truncate',t.slice(2)));
  }else if(t.startsWith('⇄ ')){
    wrap.innerHTML='<i class="fas fa-venus-mars text-violet-300 text-xs shrink-0"></i>';
    wrap.append(el('span','truncate',t.slice(2)));
  }else{
    wrap.append(el('span','truncate',t));
  }
  return wrap;
}
function initCustomSelect(selOrId,fullW=false){
  const sel=typeof selOrId==='string'?$(selOrId):selOrId;
  if(!sel||sel.tagName!=='SELECT')return;
  if(!sel.id) sel.id='u130_'+(++_u130Seq);
  const selId=sel.id;
  const isFull=fullW||sel.classList.contains('w-full')||sel.classList.contains('reg-select')||sel.classList.contains('reg-wheel-sel');
  const isTall=sel.classList.contains('reg-select')||sel.classList.contains('reg-wheel-sel');
  sel.dataset.u130Init='1';
  sel.classList.add('hidden');
  let btn=document.querySelector(`.u130-btn[data-for="${selId}"]`);
  if(!btn){
    btn=el('button',`u130-btn ${isFull?(isTall?'w-full py-2.5':'w-full py-2'):''}`);
    btn.type='button'; btn.dataset.for=selId;
    sel.after(btn);
  }
  const sync=()=>{
    const opt=sel.options[sel.selectedIndex]||sel.options[0];
    btn.replaceChildren(makeSelectLabelNode(opt?opt.text:''),el('i','fas fa-chevron-down text-[10px] opacity-65 shrink-0'));
  };
  sel._syncUI=sync;
  if(!sel._u130Obs){
    sel._u130Obs=new MutationObserver(sync);
    sel._u130Obs.observe(sel,{childList:true});
  }
  btn.onclick=e=>{
    e.stopPropagation();
    const wasOpen=btn.getAttribute('aria-expanded')==='true';
    document.querySelectorAll('.u130-menu,.chat-menu,.u477-pk').forEach(x=>x.remove());
    document.querySelectorAll('.u130-btn').forEach(b=>b.setAttribute('aria-expanded','false'));
    if(wasOpen)return;
    btn.setAttribute('aria-expanded','true');
    const menu=el('div','u130-menu space-y-0.5');
    [...sel.options].forEach(o=>{
      const item=el('button',`u130-opt ${o.value===sel.value?'is-on':''}`); item.type='button';
      item.append(makeSelectLabelNode(o.text),o.value===sel.value?el('i','fas fa-check text-[11px] shrink-0'):el('span'));
      item.onclick=ev=>{ ev.stopPropagation(); sel.value=o.value; sel.dispatchEvent(new Event('change')); sync(); menu.remove(); btn.setAttribute('aria-expanded','false'); };
      menu.append(item);
    });
    menu.style.minWidth=Math.max(165,btn.offsetWidth)+'px';
    positionMenu(menu,btn.getBoundingClientRect(),false);
    setTimeout(()=>document.addEventListener('click',function h(ev){ if(!menu.contains(ev.target)&&ev.target!==btn){ menu.remove(); btn.setAttribute('aria-expanded','false'); document.removeEventListener('click',h); } }),40);
  };
  sync();
}
function upgradeAllSelects(rootNode=document){
  rootNode.querySelectorAll('select:not([data-u130-init])').forEach(s=>initCustomSelect(s));
}
if(document.body){
  upgradeAllSelects(document);
  new MutationObserver(muts=>{
    muts.forEach(m=>m.addedNodes.forEach(n=>{
      if(n.nodeType!==1)return;
      if(n.tagName==='SELECT'&&!n.dataset.u130Init) initCustomSelect(n);
      else if(n.getElementsByTagName&&n.getElementsByTagName('select').length) upgradeAllSelects(n);
    }));
  }).observe(document.body,{childList:true,subtree:true});
}

const isBlockedByMe = uid => !!(me && uid && users[me.uid]?.blocked?.[uid]);
const isBlockedMe = uid => !!(me && uid && users[uid]?.blocked?.[me.uid]);
const isBlocked = uid => isBlockedByMe(uid) || isBlockedMe(uid);
const isAdmin = () => !!(me && me.email && me.email.toLowerCase() === 'phicao2kk@gmail.com');

let isNetOnline=navigator.onLine, offlineQueue=[];
function saveOfflineQueue(){
  if(!me)return;
  try{
    const slim=offlineQueue.map(x=>({qid:x.qid,key:x.key,roomKey:x.roomKey,isGroup:!!x.isGroup,gid:x.gid||null,uid:x.uid||null,payload:x.payload}));
    localStorage.setItem('schatOfflineQueue_'+me.uid,JSON.stringify(slim));
  }catch(_){}
}
function loadOfflineQueue(){
  if(!me)return;
  try{
    const arr=JSON.parse(localStorage.getItem('schatOfflineQueue_'+me.uid)||'[]');
    if(Array.isArray(arr)) offlineQueue=arr.map((x,i)=>({...x,qid:x.qid||('oq_'+i+'_'+Date.now())}));
  }catch(_){}
}
function syncQueuedChatUIs(){
  if(typeof boxes!=='undefined') Object.values(boxes).forEach(b=>b.renderQueued&&b.renderQueued());
  window._fullChatBox?.renderQueued?.();
  window._refreshMsgListSnippets?.();
  if(typeof renderFriends==='function')renderFriends();
}
function pushOfflineQueue(item){
  if(!item.qid) item.qid='oq_'+Date.now()+'_'+Math.random().toString(36).slice(2,6);
  offlineQueue.push(item);
  saveOfflineQueue();
}
function cancelOfflineMsg(qid){
  const idx=offlineQueue.findIndex(x=>x.qid===qid);
  if(idx<0)return;
  offlineQueue.splice(idx,1);
  saveOfflineQueue();
  syncQueuedChatUIs();
  showToast('Đã hủy tin nhắn đang chờ');
}
async function retryOfflineMsg(qid){
  if(!me||me.isOfflineMock||(!isNetOnline&&!navigator.onLine)) return showToast('Chưa có kết nối Internet — sẽ tự gửi khi có mạng','amber');
  const idx=offlineQueue.findIndex(x=>x.qid===qid);
  if(idx<0)return;
  const item=offlineQueue.splice(idx,1)[0];
  saveOfflineQueue();
  syncQueuedChatUIs();
  const targetRef=item.ref||(item.isGroup?root.child(`groups/${item.gid}/messages`):root.child('chats/'+item.roomKey));
  try{
    await targetRef.push(item.payload);
    syncQueuedChatUIs();
  }catch(err){
    offlineQueue.push(item); saveOfflineQueue(); syncQueuedChatUIs(); fail(err);
  }
}
function flushOfflineQueue(){
  if(!me||me.isOfflineMock||!isNetOnline||!offlineQueue.length)return;
  const q=offlineQueue.splice(0,offlineQueue.length);
  saveOfflineQueue();
  q.forEach((item,idx)=>{
    const targetRef=item.ref||(item.isGroup?root.child(`groups/${item.gid}/messages`):root.child('chats/'+item.roomKey));
    setTimeout(()=>targetRef.push(item.payload).then(()=>{
      syncQueuedChatUIs();
    }).catch(err=>{
      offlineQueue.push(item); saveOfflineQueue(); syncQueuedChatUIs(); fail(err);
    }),idx*120);
  });
}
function isUserOnline(uid){
  if(!uid)return false;
  if(me&&uid!==me.uid&&isBlocked(uid)) return false;
  if(me&&users[me.uid]?.hidePresence) return false;
  if(me&&uid===me.uid) return isNetOnline;
  if(users[uid]?.hidePresence) return false;
  const pr=users[uid]?.presence;
  if(!pr||!pr.online)return false;
  return !pr.lastSeen||(Date.now()-pr.lastSeen<130000);
}
function getPresenceInfo(uid){
  if(me&&uid!==me.uid&&isBlocked(uid)) return {online:false,text:''};
  if(isUserOnline(uid)) return {online:true,text:'Đang hoạt động'};
  const last=users[uid]?.presence?.lastSeen;
  if(!last) return {online:false,text:'Không hoạt động'};
  const diff=Math.max(1,Date.now()-last), mins=Math.floor(diff/60000);
  if(mins<1) return {online:false,text:'Vừa hoạt động'};
  if(mins<60) return {online:false,text:`Hoạt động ${mins} phút trước`};
  const hrs=Math.floor(mins/60);
  if(hrs<24) return {online:false,text:`Hoạt động ${hrs} giờ trước`};
  const days=Math.floor(hrs/24);
  if(days<=30) return {online:false,text:`Hoạt động ${days} ngày trước`};
  return {online:false,text:'Không hoạt động'};
}
function makeAvatar(uid,size='w-10 h-10 text-sm',showDot=true){
  const u=users[uid]||{}, name=u.name||'U', img=safeImg(u.avatar);
  let core;
  if(img){ core=el('img',`${size} aspect-square rounded-full object-cover border border-white/15 shrink-0 block`); core.src=img; core.alt=name; }
  else{
    const colors=['bg-blue-600','bg-emerald-600','bg-amber-600','bg-rose-600','bg-slate-600'];
    const idx=(uid||'').split('').reduce((a,c)=>a+c.charCodeAt(0),0)%colors.length;
    core=el('div',`${size} aspect-square ${colors[idx]} rounded-full flex items-center justify-center font-bold text-white shrink-0 select-none`,name.charAt(0).toUpperCase());
  }
  if(!showDot||!isUserOnline(uid)) return core;
  const wrap=el('div',`relative inline-flex shrink-0 ${size.includes('w-full')?'w-full h-full':''}`);
  wrap.append(core, el('span','online-dot'));
  return wrap;
}
function makeGroupAvatar(g,size='w-10 h-10 text-sm'){
  const img=safeImg(g.avatar);
  if(img){ const i=el('img',`${size} rounded-full object-cover border border-white/15 shrink-0`); i.src=img; return i; }
  return el('div',`group-avatar ${size} shrink-0`,(g.name||'G').charAt(0).toUpperCase());
}
async function compressImage(file,maxSide=900,q=.72){
  const bmp=await createImageBitmap(file), k=Math.min(1,maxSide/Math.max(bmp.width,bmp.height));
  const c=document.createElement('canvas'); c.width=Math.max(1,Math.round(bmp.width*k)); c.height=Math.max(1,Math.round(bmp.height*k));
  c.getContext('2d').drawImage(bmp,0,0,c.width,c.height); return c.toDataURL('image/jpeg',q);
}
let lbGallery=[], lbIdx=0;
function openLightbox(src,gallery=null,idx=0){
  if(!src)return;
  const lb=$('lightboxModal');
  if(lb&&!lb.dataset.swipeBound){
    lb.dataset.swipeBound='1';
    let sx=0, sy=0;
    lb.addEventListener('touchstart',e=>{ if(e.touches[0]){ sx=e.touches[0].clientX; sy=e.touches[0].clientY; } },{passive:true});
    lb.addEventListener('touchend',e=>{
      const t=e.changedTouches?.[0]; if(!t)return;
      const dx=t.clientX-sx, dy=t.clientY-sy;
      if(Math.abs(dx)>50&&Math.abs(dx)>Math.abs(dy)&&lbGallery.length>1) stepLightbox(dx<0?1:-1);
      else if(dy>95&&Math.abs(dy)>Math.abs(dx)) closeModal('lightboxModal');
    },{passive:true});
  }
  lbGallery=Array.isArray(gallery)&&gallery.length>1?gallery:[];
  lbIdx=idx;
  $('lightboxImg').src=src;
  $('lbPrev').classList.toggle('hidden',lbGallery.length<=1);
  $('lbNext').classList.toggle('hidden',lbGallery.length<=1);
  lb.classList.remove('hidden');
}
function stepLightbox(d){
  if(!lbGallery.length)return;
  lbIdx=(lbIdx+d+lbGallery.length)%lbGallery.length;
  $('lightboxImg').src=lbGallery[lbIdx];
}
function movePill(pillEl,btn){
  if(!pillEl||!btn)return;
  pillEl.style.setProperty('--x',btn.offsetLeft+'px');
  pillEl.style.setProperty('--w',btn.offsetWidth+'px');
}
window.addEventListener('resize',()=>{
  const aBtn=document.querySelector('#authScreen [aria-selected="true"]'); if(aBtn)movePill($('authPill'),aBtn);
  const fBtn=document.querySelector('[data-ff][aria-selected="true"]'); if(fBtn)movePill($('feedPill'),fBtn);
});
function closeModal(id){ $(id).classList.add('hidden'); }

function appendPlainWithHashtags(container, seg){
  if(!seg) return;
  const re=/(^|[\s(\[{,.;:!?])(#[0-9A-Za-z_\u00C0-\u024F\u1E00-\u1EFF]+)/g;
  let last=0, m;
  while((m=re.exec(seg))!==null){
    const preEnd=m.index+m[1].length;
    if(preEnd>last) container.append(document.createTextNode(seg.slice(last,preEnd)));
    const tag=m[2];
    const btn=el('button','mention-link',tag);
    btn.type='button';
    btn.onclick=e=>{
      e.stopPropagation();
      if($('postViewModal')&&!$('postViewModal').classList.contains('hidden')&&typeof closePostView==='function') closePostView();
      $('postGalleryModal')?.remove();
      if(typeof openSearchPage==='function') openSearchPage(tag);
    };
    container.append(btn);
    last=preEnd+tag.length;
  }
  if(last<seg.length) container.append(document.createTextNode(seg.slice(last)));
}

function appendMentionText(container, text){
  if(!text) return;
  const entries=Object.entries(users||{})
    .map(([uid,u])=>({uid,name:(u&&u.name||'').trim(),low:(u&&u.name||'').trim().toLowerCase()}))
    .filter(x=>x.name.length>=2)
    .sort((a,b)=>b.name.length-a.name.length);
  if(!entries.length){ appendPlainWithHashtags(container, text); return; }

  const lowText=text.toLowerCase();
  let i=0;
  while(i<text.length){
    const atIdx=text.indexOf('@',i);
    if(atIdx===-1){ appendPlainWithHashtags(container,text.slice(i)); break; }
    const validPre=(atIdx===0||/[\s(\[{,.;:!?]/.test(text[atIdx-1]));
    let hit=null;
    if(validPre){
      const afterLow=lowText.slice(atIdx+1);
      hit=entries.find(u=>{
        if(!afterLow.startsWith(u.low)) return false;
        const ch=text[atIdx+1+u.name.length];
        return !ch||/[\s.,!?:;)\]}'"-]/.test(ch);
      });
    }
    if(hit){
      if(atIdx>i) appendPlainWithHashtags(container,text.slice(i,atIdx));
      const rawMention=text.slice(atIdx,atIdx+1+hit.name.length);
      const a=el('button','mention-link',rawMention);
      a.type='button';
      a.onclick=e=>{
        e.stopPropagation();
        if($('postViewModal')&&!$('postViewModal').classList.contains('hidden')&&typeof closePostView==='function') closePostView();
        $('postGalleryModal')?.remove();
        openProfilePage(hit.uid);
      };
      container.append(a);
      i=atIdx+1+hit.name.length;
    }else{
      appendPlainWithHashtags(container,text.slice(i,atIdx+1));
      i=atIdx+1;
    }
  }
}

// Khóa zoom (iOS Safari gesture, chạm 2 ngón, Ctrl + cuộn / phím +/-)
['gesturestart','gesturechange','gestureend'].forEach(ev=>{
  document.addEventListener(ev,e=>e.preventDefault(),{passive:false});
});
document.addEventListener('touchstart',e=>{ if(e.touches.length>1)e.preventDefault(); },{passive:false});
document.addEventListener('touchmove',e=>{ if(e.touches.length>1)e.preventDefault(); },{passive:false});
document.addEventListener('wheel',e=>{ if(e.ctrlKey||e.metaKey)e.preventDefault(); },{passive:false});
document.addEventListener('keydown',e=>{ if((e.ctrlKey||e.metaKey)&&['+','-','=','_','0'].includes(e.key))e.preventDefault(); });

function ensureGlassPill(bar){
  let pill=bar.querySelector(':scope > .u041-pill');
  if(!pill){
    pill=document.createElement('span');
    pill.className='u041-pill';
    pill.setAttribute('aria-hidden','true');
    pill.innerHTML='<i></i>';
    bar.prepend(pill);
  }
  return pill;
}
function moveGlassPill(bar, targetBtn, animate=true){
  if(!bar||!targetBtn||!targetBtn.offsetWidth) return;
  const pill=ensureGlassPill(bar);
  if(!animate) pill.style.transition='none';
  pill.style.setProperty('--x', targetBtn.offsetLeft+'px');
  pill.style.setProperty('--w', targetBtn.offsetWidth+'px');
  if(!animate){ void pill.offsetWidth; pill.style.transition=''; }
}
function bindLiquidGlassNav(bar, selector, onPick, dragStateKey=null){
  if(!bar) return;
  const pill=ensureGlassPill(bar);
  if(bar.dataset.glassBound==='1') return;
  bar.dataset.glassBound='1';
  const getTabs=()=>[...bar.querySelectorAll(selector)];
  const findNearest=clientX=>{
    const tabs=getTabs(); if(!tabs.length)return null;
    let best=tabs[0], bestD=Infinity;
    tabs.forEach(t=>{ const r=t.getBoundingClientRect(), d=Math.abs(clientX-(r.left+r.width/2)); if(d<bestD){ bestD=d; best=t; } });
    return best;
  };
  const setPillAtX=(clientX, w)=>{
    const br=bar.getBoundingClientRect(), pw=w||pill.offsetWidth||56;
    const x=Math.max(4, Math.min(br.width-pw-4, clientX-br.left-pw/2));
    pill.style.setProperty('--x', x.toFixed(1)+'px');
    pill.style.setProperty('--w', pw+'px');
    if(dragStateKey) window[dragStateKey]=x;
  };
  let down=false, dragging=false, moved=false, sx=0, sy=0, holdT=0, blockClickUntil=0, hoverBtn=null;
  bar.addEventListener('pointerdown',e=>{
    if(e.button!==0&&e.pointerType==='mouse')return;
    const cur=bar.querySelector(selector+'.is-cur')||getTabs()[0];
    down=true; dragging=false; moved=false; sx=e.clientX; sy=e.clientY; hoverBtn=cur;
    holdT=setTimeout(()=>{ if(!down)return; dragging=true; bar.classList.add('is-drag'); if(cur) setPillAtX(sx, cur.offsetWidth); },110);
  });
  bar.addEventListener('pointermove',e=>{
    if(!down)return;
    const dx=e.clientX-sx, dy=e.clientY-sy;
    if(!moved&&Math.abs(dx)>6&&Math.abs(dx)>=Math.abs(dy)*0.7){
      moved=true; clearTimeout(holdT);
      if(!dragging){ dragging=true; bar.classList.add('is-drag'); try{bar.setPointerCapture(e.pointerId);}catch(_){} }
    }
    if(dragging){
      const near=findNearest(e.clientX);
      setPillAtX(e.clientX, near?near.offsetWidth:undefined);
      if(near&&near!==hoverBtn){ hoverBtn=near; getTabs().forEach(t=>t.classList.toggle('is-hover',t===near)); }
    }
  });
  const end=e=>{
    if(!down)return;
    down=false; clearTimeout(holdT);
    const wasDrag=dragging; dragging=false;
    bar.classList.remove('is-drag');
    getTabs().forEach(t=>t.classList.remove('is-hover'));
    if(wasDrag&&moved){
      blockClickUntil=Date.now()+260;
      const target=findNearest(e.clientX);
      if(target){ moveGlassPill(bar,target,true); onPick(target); }
    }else if(dragStateKey){
      delete window[dragStateKey];
    }
  };
  bar.addEventListener('pointerup',end);
  bar.addEventListener('pointercancel',end);
  bar.addEventListener('click',e=>{ if(Date.now()<blockClickUntil){ e.preventDefault(); e.stopPropagation(); } },true);
  new MutationObserver(()=>{
    if(bar.classList.contains('hidden')||bar.classList.contains('is-drag')) return;
    const cur=bar.querySelector(selector+'.is-cur');
    if(cur) moveGlassPill(bar,cur,true);
  }).observe(bar,{attributes:true,subtree:true,attributeFilter:['class']});
  window.addEventListener('resize',()=>{
    const cur=bar.querySelector(selector+'.is-cur');
    if(cur&&!bar.classList.contains('hidden')) moveGlassPill(bar,cur,false);
  });
}
function animateViewSlide(elNode, dir){
  if(!elNode||!dir||!elNode.animate||window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  elNode.animate([{transform:`translateX(${dir*36}%)`,opacity:0},{transform:'translateX(0)',opacity:1}],{duration:420,easing:'cubic-bezier(.34,1.18,.64,1)'});
}

/* BROWSER TAB BADGE & TITLE (FACEBOOK STYLE) */
const BASE_TITLE='S-Chat Social', BASE_FAVICON='LOGO%20S-CHATTING.png';
let _tabAlertText='', _tabAlertCall=false, _tabBlinkTimer=0, _tabBlinkOn=true;
let _tabFavImg=null, _tabFavLoaded=false, _lastFavBadge=null;

function setTabIconBadge(showBadge){
  const links=[...document.querySelectorAll('link[rel="icon"], link[rel="shortcut icon"]')];
  if(!links.length)return;
  if(!showBadge){
    if(_lastFavBadge===false)return;
    _lastFavBadge=false;
    links.forEach(l=>{ l.href=BASE_FAVICON; });
    return;
  }
  const render=()=>{
    if(_lastFavBadge===true)return;
    try{
      const c=document.createElement('canvas'); c.width=64; c.height=64;
      const ctx=c.getContext('2d');
      ctx.drawImage(_tabFavImg,0,0,64,64);
      ctx.beginPath(); ctx.arc(49,15,14.5,0,Math.PI*2); ctx.fillStyle='#FFFFFF'; ctx.fill();
      ctx.beginPath(); ctx.arc(49,15,11.5,0,Math.PI*2); ctx.fillStyle='#FA3E3E'; ctx.fill();
      const dataUrl=c.toDataURL('image/png');
      _lastFavBadge=true;
      links.forEach(l=>{ l.href=dataUrl; });
    }catch(_){}
  };
  if(_tabFavLoaded){ render(); return; }
  if(!_tabFavImg){
    _tabFavImg=new Image();
    _tabFavImg.onload=()=>{ _tabFavLoaded=true; render(); };
    _tabFavImg.src=BASE_FAVICON;
  }
}

function setTabAlert(msg,isCall=false){
  _tabAlertText=msg||''; _tabAlertCall=!!isCall; _tabBlinkOn=true;
  syncTabIndicator();
}

function clearTabAlert(onlyCall=false){
  if(onlyCall&&!_tabAlertCall)return;
  _tabAlertText=''; _tabAlertCall=false;
  syncTabIndicator();
}

function syncTabIndicator(){
  const chatsCnt=window._unreadChatCnt||0, notifsCnt=window._unreadNotifCnt||0;
  const total=chatsCnt+notifsCnt, hasBadge=total>0||!!_tabAlertText;
  setTabIconBadge(hasBadge);
  clearInterval(_tabBlinkTimer); _tabBlinkTimer=0;
  if(!hasBadge){ document.title=BASE_TITLE; return; }
  const countTitle=total>0?`(${total}) ${BASE_TITLE}`:BASE_TITLE;
  if(_tabAlertText&&(document.hidden||_tabAlertCall)){
    document.title=_tabBlinkOn?_tabAlertText:countTitle;
    _tabBlinkTimer=setInterval(()=>{
      if(!document.hidden&&!_tabAlertCall){ clearInterval(_tabBlinkTimer); _tabBlinkTimer=0; document.title=countTitle; return; }
      _tabBlinkOn=!_tabBlinkOn;
      document.title=_tabBlinkOn?_tabAlertText:countTitle;
    },1300);
  }else document.title=countTitle;
}

document.addEventListener('visibilitychange',()=>{
  if(!document.hidden&&!_tabAlertCall) _tabAlertText='';
  syncTabIndicator();
});
window.addEventListener('focus',()=>{
  if(!_tabAlertCall){ _tabAlertText=''; syncTabIndicator(); }
});

/* === OFFLINE SNAPSHOT + ICON WIFI GẠCH CHÉO + ẨN/HIỆN HEADER/FOOTER KHI VUỐT === */
const WIFI_SLASH_SVG = `<svg class="w-4 h-4 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M2 2l20 20M8.5 16.5a5 5 0 0 1 7 0M5 13a10 10 0 0 1 5.2-2.6M15.8 11.2A10 10 0 0 1 19 13M2 9.5a14.5 14.5 0 0 1 5.3-3.1M12.5 5.1A14.5 14.5 0 0 1 22 9.5"/><circle cx="12" cy="19.5" r="1" fill="currentColor" stroke="none"/></svg>`;

function syncOfflineUI(online){
  let pill=$('globalOfflinePill');
  if(!pill){
    pill=el('div','offline-pill hidden'); pill.id='globalOfflinePill';
    pill.innerHTML=WIFI_SLASH_SVG+'<span>Bạn đang offline.</span>';
    document.body.append(pill);
  }
  const inApp=$('appScreen')&&!$('appScreen').classList.contains('hidden');
  pill.classList.toggle('hidden',online||!inApp);
  document.querySelectorAll('.msg-off-bar').forEach(b=>b.classList.toggle('hidden',online));
}

let _snapT=0;
function scheduleOfflineSnapshot(){
  if(!me||!isNetOnline)return;
  clearTimeout(_snapT);
  _snapT=setTimeout(()=>{
    try{
      const slimUsers={};
      Object.entries(users||{}).forEach(([u,v])=>{
        if(!v)return;
        slimUsers[u]={name:v.name||'',avatar:v.avatar||'',bio:v.bio||'',work:v.work||'',address:v.address||'',hometown:v.hometown||'',gender:v.gender||'',note:v.note||null,presence:v.presence||null,blocked:v.blocked||null};
      });
      const postEntries=Object.entries(posts||{}).slice(-25);
      const slimPosts=Object.fromEntries(postEntries);
      const slimStories=Object.fromEntries(Object.entries(stories||{}).slice(-20));
      let payload={at:Date.now(),me:{uid:me.uid,displayName:me.displayName||'',email:me.email||''},users:slimUsers,posts:slimPosts,stories:slimStories,groups:groups||{},friends:friendsMap[me.uid]||{},lastRoomMsgs:lastRoomMsgs||{}};
      let raw=JSON.stringify(payload);
      if(raw.length>3600000){
        const lighterPosts={};
        postEntries.forEach(([k,v],idx)=>{ lighterPosts[k]=idx>=postEntries.length-8?v:{...v,img:'',imgs:null}; });
        payload.posts=lighterPosts; raw=JSON.stringify(payload);
      }
      localStorage.setItem('schatOfflineSnap',raw);
    }catch(_){}
  },1800);
}

function restoreOfflineSnapshot(){
  try{
    const raw=localStorage.getItem('schatOfflineSnap'); if(!raw)return false;
    const d=JSON.parse(raw); if(!d||!d.me?.uid)return false;
    me={uid:d.me.uid,displayName:d.me.displayName||'Người dùng',email:d.me.email||'',isOfflineMock:true,updateProfile:async()=>{}};
    users=d.users||{}; posts=d.posts||{}; stories=d.stories||{}; groups=d.groups||{};
    friendsMap={[me.uid]:d.friends||{}};
    if(typeof lastRoomMsgs!=='undefined'&&d.lastRoomMsgs) lastRoomMsgs=d.lastRoomMsgs;
    loadedFeed=true; isNetOnline=false;
    document.documentElement.classList.remove('auth-checking');
    $('authScreen')?.classList.add('hidden');
    $('appScreen')?.classList.remove('hidden');
    $('mobileBottomNav')?.classList.remove('hidden');
    renderMyChrome(); renderStories(); renderFriends(); renderFeed();
    syncOfflineUI(false);
    return true;
  }catch(_){ return false; }
}

let _chromeP=0, _lastScrollY=0, _scrollStopT=0, _chromeHoldUntil=0;
function setChromeProgress(p){
  _chromeP=Math.max(0,Math.min(1,p));
  document.documentElement.style.setProperty('--chrome-p',_chromeP.toFixed(3));
}
function resetScrollChrome(holdMs=0){
  document.documentElement.classList.remove('chrome-scrolling');
  clearTimeout(_scrollStopT);
  _lastScrollY=Math.max(0,window.scrollY);
  if(holdMs) _chromeHoldUntil=Date.now()+holdMs;
  setChromeProgress(0);
}
window.addEventListener('scroll',()=>{
  if(innerWidth>=1024||viewMode==='messages'||(viewMode==='litchat'&&(lcActiveRoomId||lcActiveMatchId))){
    if(_chromeP!==0) resetScrollChrome();
    return;
  }
  if($('mobileSearchBar')&&!$('mobileSearchBar').classList.contains('hidden')){
    resetScrollChrome(); return;
  }
  const y=Math.max(0,window.scrollY), dy=y-_lastScrollY;
  _lastScrollY=y;
  if(Date.now()<_chromeHoldUntil){ setChromeProgress(0); return; }
  if(y<=18){ document.documentElement.classList.remove('chrome-scrolling'); setChromeProgress(0); return; }
  document.documentElement.classList.add('chrome-scrolling');
  clearTimeout(_scrollStopT);
  _scrollStopT=setTimeout(()=>{
    document.documentElement.classList.remove('chrome-scrolling');
    if(_chromeP>0&&_chromeP<1) setChromeProgress(_chromeP>=0.45?1:0);
  },110);
  if(Math.abs(dy)>0.5){
    setChromeProgress(_chromeP + (dy>0 ? dy/60 : dy/42));
  }
},{passive:true});

document.addEventListener('touchstart',e=>{
  if(innerWidth<1024&&_chromeP>0&&e.touches?.[0]&&e.touches[0].clientY>=innerHeight-42){
    resetScrollChrome(450);
  }
},{passive:true});
['blur','pagehide','pageshow','focus'].forEach(ev=>window.addEventListener(ev,()=>resetScrollChrome(450)));
document.addEventListener('visibilitychange',()=>resetScrollChrome(450));

/* ================== AI HELPER & 2-LAYER MODERATION ================== */
let _lastAiCallAt = 0;
function checkAiCooldown(ms = 10000) {
  const left = Math.ceil((_lastAiCallAt + ms - Date.now()) / 1000);
  if (left > 0) { showToast(`⏳ Chờ ${left} giây nữa rồi gọi AI tiếp nhé!`, 'amber'); return false; }
  _lastAiCallAt = Date.now();
  return true;
}

async function callAiApi(payload) {
  const headers = { 'Content-Type': 'application/json' };
  if (me && typeof me.getIdToken === 'function') {
    try { headers.Authorization = 'Bearer ' + await me.getIdToken(); } catch (_) {}
  }
  const r = await fetch('/api/ai', {
    method: 'POST',
    headers,
    body: JSON.stringify(payload)
  });
  const j = await r.json().catch(() => ({}));
  if (!r.ok || j.ok === false) throw new Error(j.error || `AI HTTP ${r.status}`);
  return j;
}

const _BAD_RE = /(?:^|[\s,.;:!?'"()\[\]\-_\/])(địt|đụ|lồn|cặc|buồi|đéo|đĩ|đm|đkm|đmm|vcl|vkl|chó má|chó đẻ|đồ chó|óc chó|súc vật|mẹ mày|má mày|bố mày|cha mày|mất dạy|khốn nạn|cave|fuck|bitch|shit|dick|pussy|asshole|motherfucker|lừa đảo|clip nóng|khỏa thân|18\+|xxx)(?=$|[\s,.;:!?'"()\[\]\-_\/])/i;
const _SUSPICIOUS_RE = /(địt|đụ|lồn|cặc|buồi|đéo|chó má|fuck|[đd][.\s_*!-]*[mmd]|[vc][.\s_*!-]*[cl]|l[ồo0]n|c[ặa]c|b[uư][oồ]i|https?:\/\/|stk|tài khoản ngân hàng|chuyển tiền|momo|thẻ cào|18\+|nude|sexy)/i;

async function downscaleDataUrl(dataUrl, maxSide = 384, q = 0.55) {
  if (!safeImg(dataUrl)) return '';
  try {
    const im = new Image(); im.src = dataUrl;
    await new Promise((res, rej) => { im.onload = res; im.onerror = rej; });
    const k = Math.min(1, maxSide / Math.max(im.width || 1, im.height || 1));
    const c = document.createElement('canvas');
    c.width = Math.max(1, Math.round(im.width * k));
    c.height = Math.max(1, Math.round(im.height * k));
    c.getContext('2d').drawImage(im, 0, 0, c.width, c.height);
    return c.toDataURL('image/jpeg', q);
  } catch (_) { return dataUrl; }
}

async function moderateContent({ text = '', img = '', source = 'Nội dung', alwaysCheckText = false } = {}) {
  const clean = String(text || '').trim();
  const hasImg = !!safeImg(img);
  if (!clean && !hasImg) return { safe: true };

  // Lớp 1: Chặn ngay từ tục rõ ràng (0ms, không cần đợi AI)
  const hitBad = _BAD_RE.test(clean), hitSus = _SUSPICIOUS_RE.test(clean);
  if (hitBad) return { safe: false, reason: 'Nội dung chứa từ ngữ thô tục hoặc vi phạm quy định S-Chat.' };
  if (!hasImg && !alwaysCheckText && !hitSus) return { safe: true, skipped: true };

  // Lớp 2: Gọi AI kiểm duyệt ngữ cảnh / ảnh 18+
  try {
    const smallImg = hasImg ? await downscaleDataUrl(img, 384, 0.55) : '';
    const res = await callAiApi({ action: 'moderate', text: clean, img: smallImg });
    if (res && res.safe === false) {
      if (me && res.severity === 'high') {
        root.child('reports').push({
          reporterUid: me.uid,
          reporterName: '🤖 Robot Kiểm duyệt AI (' + (users[me.uid]?.name || me.uid) + ')',
          targetKey: source,
          targetName: users[me.uid]?.name || me.email || me.uid,
          targetUid: me.uid,
          category: `AI chặn (${res.category || 'vi phạm'})`,
          subCategory: source,
          recentMessages: [clean || '[Không có chữ]', hasImg ? '[Ảnh vi phạm 18+/nhạy cảm đã bị AI chặn]' : ''].filter(Boolean),
          at: TS
        }).catch(() => {});
      }
      return { safe: false, reason: res.reason || 'Nội dung vi phạm tiêu chuẩn cộng đồng S-Chat.' };
    }
    return { safe: true };
  } catch (_) {
    // Nếu AI hết quota/mạng lỗi -> vẫn chặn các từ tục rõ ràng ở Lớp 1
    if (hitBad) return { safe: false, reason: 'Nội dung chứa từ ngữ không phù hợp trên S-Chat.' };
    return { safe: true };
  }
}
