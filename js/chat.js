/* CHAT + CALL WEBRTC + SEEN AVATARS + #450 SCROLL + SEARCH + FULLSCREEN /messages/ */
const roomOf = uid => [me.uid,uid].sort().join('_');
function saveMeta(){ savePref('chatMeta',chatMeta); }
function metaOf(k){ return chatMeta[k]||(chatMeta[k]={}); }

function openChat(uid){
  if(isBlocked(uid)&&!getVisibleLastMsg(roomOf(uid)))return showToast(isBlockedByMe(uid)?'Bạn đang chặn người này':'Không thể nhắn tin cho tài khoản này','amber');
  if(viewMode==='messages'||innerWidth<768){ openMessagesPage('u:'+uid); return; }
  openOrCreateBox('u:'+uid,{type:'dm',uid});
}
function openGroupChat(gid){
  if(!groups[gid])return;
  if(viewMode==='messages'||innerWidth<768){ openMessagesPage('g:'+gid); return; }
  openOrCreateBox('g:'+gid,{type:'group',gid});
}

function openOrCreateBox(key,opts){
  if(boxes[key]){ boxes[key].body.classList.remove('hidden'); boxes[key].input.focus(); markRead(key,opts); return; }
  const openKeys=Object.keys(boxes), maxBoxes=innerWidth<1100?1:2;
  if(openKeys.length>=maxBoxes) boxes[openKeys[0]].close();
  if(opts.type==='dm'&&watched[opts.uid]){ watched[opts.uid].hasNew=false; renderFriends(); }
  buildChatBox(key,opts);
}
let lastRoomMsgs = {};
function getVisibleLastMsg(rk){
  const m=lastRoomMsgs[rk];
  if(!m) return null;
  const clearedAt=users[me?.uid]?.clearedAt?.[rk]||0;
  if(clearedAt&&(!m.at||m.at<=clearedAt)) return null;
  return m;
}
function isConvUnread(key, roomKey){
  if(!me) return false;
  if(key.startsWith('u:')&&isBlocked(key.slice(2))) return false;
  if(boxes[key]){
    const b=boxes[key];
    if(!b.box.classList.contains('hidden') && !b.body.classList.contains('hidden')) return false;
  }
  if(viewMode==='messages' && msgPageKey===key) return false;
  if(metaOf(key).unread>0) return true;
  const last=getVisibleLastMsg(roomKey);
  if(!last || last.uid===me.uid || !last.at) return false;
  const myRead=chatReads[roomKey]?.[me.uid]||0;
  return last.at>myRead;
}
function fmtShortChatTime(ts){
  if(!ts) return '';
  const d=Date.now()-ts;
  if(d<60000) return 'Vừa xong';
  if(d<3600000) return Math.floor(d/60000)+' phút';
  if(d<86400000) return Math.floor(d/3600000)+' giờ';
  return Math.floor(d/86400000)+' ngày';
}
function getLastMsgSnippet(roomKey, isGroup=false){
  const qPending=[...offlineQueue].reverse().find(x=>x.roomKey===roomKey);
  if(qPending) return {text:'Đang gửi...',time:''};
  const m=getVisibleLastMsg(roomKey);
  if(!m) return null;
  const pre=m.uid===me.uid?'Bạn: ':(isGroup?((users[m.uid]?.name?.split(' ').pop()||'TV')+': '):'');
  const txt=m.recalled?'Đã xóa một tin nhắn':(m.sysType==='poll'?('📊 '+(m.poll?.title||'Cuộc thăm dò ý kiến')):(m.location?'📍 Đã chia sẻ vị trí':(m.event?('📅 '+(m.event.title||'Sự kiện mới')):(m.sharedLcRoom?('🎙️ Mời vào phòng: '+(m.sharedLcRoom.name||'LitChat')):(m.text||(m.img?'Đã gửi một ảnh':(m.video?'Đã gửi một video':(m.audio?'Đã gửi tin nhắn thoại':(m.file?'Đã gửi một file':(m.sharedPost?'Đã chia sẻ bài viết':''))))))))));
  return {text:pre+txt, time:fmtShortChatTime(m.at)};
}
function shouldShowInChatList(uid, activeKey = null){
  if(!me||!uid||uid===me.uid) return false;
  if(activeKey==='u:'+uid) return true;
  const rk=roomOf(uid), vis=getVisibleLastMsg(rk), clearedAt=users[me.uid]?.clearedAt?.[rk]||0;
  if(isBlocked(uid)) return !!vis;
  if(clearedAt&&!vis) return false;
  if(friendsMap[me.uid]?.[uid]) return true;
  return !!vis;
}
function getGroupPendCount(gid){
  const g=groups[gid];
  return (me&&g&&g.owner===me.uid&&g.pending)?Object.keys(g.pending).length:0;
}
let _grpPendInit=false, _seenGrpPends=new Set();
function watchGroupPendingRequests(){
  if(!me) return;
  const curKeys=[];
  Object.entries(groups).forEach(([gid,g])=>{
    if(!g||g.owner!==me.uid||!g.pending) return;
    Object.keys(g.pending).forEach(puid=>{
      const k=`${gid}_${puid}`;
      curKeys.push(k);
      if(_grpPendInit&&!_seenGrpPends.has(k)){
        const reqName=users[puid]?.name||'Ai đó', grpName=g.name||'Nhóm chat';
        showToast(`🔔 ${reqName} yêu cầu tham gia nhóm "${grpName}"`,'amber');
        if(typeof playRingtoneId==='function') playRingtoneId('important');
        fireBrowserNotif(`Yêu cầu tham gia "${grpName}"`,`${reqName} muốn tham gia nhóm chat này`,true);
      }
    });
  });
  _seenGrpPends=new Set(curKeys);
  _grpPendInit=true;
}
function updateChatBadges(){
  if(!me) return;
  let cnt=0;
  Object.keys(users).forEach(uid=>{ if(uid!==me.uid&&!isBlocked(uid)&&isConvUnread('u:'+uid,roomOf(uid))) cnt++; });
  Object.entries(groups).forEach(([gid,g])=>{ if(g.members&&g.members[me.uid]&&(isConvUnread('g:'+gid,'g_'+gid)||getGroupPendCount(gid)>0)) cnt++; });
  const lbl=cnt>9?'9+':String(cnt);
  [$('mobChatBadge'),$('pcChatBadge')].forEach(b=>{ if(b){ b.textContent=lbl; b.classList.toggle('hidden',cnt===0); } });
  window._unreadChatCnt=cnt;
  if(typeof syncTabIndicator==='function') syncTabIndicator();
}
function markRead(key,opts){
  if(typeof clearTabAlert==='function') clearTabAlert(false);
  const m=metaOf(key); if(m.unread){ m.unread=0; saveMeta(); }
  const room=opts.type==='group'?'g_'+opts.gid:roomOf(opts.uid);
  (chatReads[room]||(chatReads[room]={}))[me.uid]=Date.now()+2000;
  root.child(`chatRead/${room}/${me.uid}`).set(TS).catch(()=>{});
  updateChatBadges(); renderFriends();
}
function getTypingTextForRoom(rk, isGroup=false){
  const rt=typingMap[rk]||{};
  const typers=Object.entries(rt).filter(([u,ts])=>u!==me.uid&&!isBlocked(u)&&ts&&(Date.now()-ts<4500)).map(([u])=>u);
  if(!typers.length) return '';
  return isGroup?`${getShortName(typers[0])} đang nhập...`:'Đang nhập...';
}
let _typCheckT=0, _lastOuterTypSig='';
function updateTypingIndicators(){
  clearTimeout(_typCheckT);
  let anyTyping=false;
  [...Object.values(boxes), window._fullChatBox].filter(Boolean).forEach(b=>{
    if(!b.typEl)return;
    const roomTyping=typingMap[b.roomKey]||{};
    const typers=Object.entries(roomTyping).filter(([u,ts])=>u!==me.uid&&!isBlocked(u)&&ts&&(Date.now()-ts<4500)).map(([u])=>u);
    b.typEl.classList.toggle('hidden',!typers.length);
    if(!typers.length){ b.typEl.dataset.sig=''; return; }
    anyTyping=true;
    const sig=typers.join(',');
    if(b.typEl.dataset.sig!==sig){
      b.typEl.dataset.sig=sig;
      b.typEl.replaceChildren();
      const avs=el('div','flex items-center -space-x-1.5 shrink-0');
      typers.slice(0,3).forEach(u=>{
        const av=makeAvatar(u,'w-6 h-6 text-[10px]',false);
        av.classList.add('ring-2','ring-[#18191B]');
        avs.append(av);
      });
      const dots=el('div','u078-ty'); dots.innerHTML='<i></i><i></i><i></i>';
      b.typEl.append(avs,dots);
      if(b.type==='group'){
        const names=typers.map(u=>getShortName(u)).slice(0,2).join(', ')+(typers.length>2?` +${typers.length-2}`:'');
        b.typEl.append(el('span','text-[11px] font-medium text-gray-400 truncate',`${names} đang nhập...`));
      }
    }
    if(b.msgs&&(b.msgs.scrollHeight-b.msgs.scrollTop-b.msgs.clientHeight<110)){
      b.msgs.scrollTop=b.msgs.scrollHeight;
    }
  });
  const outerSig=Object.entries(typingMap||{}).map(([rk,mp])=>{
    const us=Object.entries(mp||{}).filter(([u,ts])=>u!==me?.uid&&!isBlocked(u)&&ts&&(Date.now()-ts<4500)).map(([u])=>u);
    if(us.length) anyTyping=true;
    return us.length?`${rk}:${us.join(',')}`:'';
  }).filter(Boolean).sort().join('|');
  if(outerSig!==_lastOuterTypSig){
    _lastOuterTypSig=outerSig;
    if(viewMode==='messages') window._refreshMsgListSnippets?.();
    renderFriends();
    if(typeof refreshPcChatMenu==='function') refreshPcChatMenu();
  }
  if(anyTyping) _typCheckT=setTimeout(updateTypingIndicators,1500);
}
function handleNetChange(online){
  const prev=isNetOnline; isNetOnline=online;
  if(typeof syncOfflineUI==='function') syncOfflineUI(online);
  renderMyChrome(); refreshOpenBoxPresence();
  [...Object.values(boxes), window._fullChatBox].filter(Boolean).forEach(b=>b.syncNetBanner&&b.syncNetBanner(prev));
  if(online&&typeof flushOfflineQueue==='function') flushOfflineQueue();
}
function refreshOpenBoxPresence(){
  Object.values(boxes).forEach(b=>{ b.syncHeader&&b.syncHeader(); b.syncBlockState&&b.syncBlockState(); });
  window._fullChatBox?.syncHeader?.();
  window._fullChatBox?.syncBlockState?.();
}

function fmtSeenClock(ts){
  if(!ts)return'';
  const d=new Date(ts), now=new Date();
  const hhmm=`${String(d.getHours()).padStart(2,'0')}:${String(d.getMinutes()).padStart(2,'0')}`;
  if(d.toDateString()===now.toDateString()) return hhmm;
  return `${hhmm} ${String(d.getDate()).padStart(2,'0')}/${String(d.getMonth()+1).padStart(2,'0')}`;
}

function openSeenListModal(seenList){
  $('seenListModal')?.remove();
  const ov=el('div','fixed inset-0 z-[112] bg-black/75 backdrop-blur-sm flex items-center justify-center p-3');
  ov.id='seenListModal';
  const card=el('div','glass-card w-full max-w-sm overflow-hidden shadow-2xl');
  card.style.animation='popIn .18s var(--ux-spring)';
  const hd=el('div','px-4 py-3.5 border-b border-white/10 flex items-center justify-between');
  const xB=el('button','w-8 h-8 rounded-full bg-[#242526] hover:bg-white/15 text-gray-300 text-sm','✕'); xB.type='button'; xB.onclick=()=>ov.remove();
  hd.append(el('span','w-8'),el('h3','font-extrabold text-base','Người đã xem tin nhắn'),xB);
  const body=el('div','p-3 space-y-1.5 max-h-[60vh] overflow-y-auto');
  seenList.forEach(({uid,at})=>{
    const u=users[uid]||{}, row=el('button','w-full flex items-center gap-3 p-2 rounded-xl hover:bg-white/5 text-left');
    row.type='button';
    const d=el('div','min-w-0 flex-1');
    d.append(el('div','font-bold text-sm truncate',u.name||'Người dùng'),el('div','text-xs text-gray-400',fmtSeenClock(at)));
    row.append(makeAvatar(uid,'w-10 h-10 text-sm',false),d);
    row.onclick=()=>{ ov.remove(); openProfilePage(uid); };
    body.append(row);
  });
  card.append(hd,body); ov.append(card);
  ov.onclick=e=>{ if(e.target===ov)ov.remove(); };
  document.body.append(ov);
}

function buildSeenCluster(list){
  const wrap=el('div','seen-row');
  list.slice(0,6).forEach(({uid,at})=>{
    const u=users[uid]||{}, name=u.name||'Người dùng';
    const btn=el('button','seen-av-btn'); btn.type='button';
    const im=safeImg(u.avatar);
    if(im){ const img=el('img','w-full h-full rounded-full object-cover'); img.src=im; img.onerror=()=>{ img.remove(); btn.append(el('span','w-full h-full rounded-full bg-blue-600 text-[8px] font-bold text-white flex items-center justify-center',name.charAt(0).toUpperCase())); }; btn.append(img); }
    else btn.append(el('span','w-full h-full rounded-full bg-blue-600 text-[8px] font-bold text-white flex items-center justify-center',name.charAt(0).toUpperCase()));
    btn.append(el('span','seen-tip',`${name} đã xem lúc ${fmtSeenClock(at)}`));
    btn.onclick=e=>{ e.stopPropagation(); openSeenListModal(list); };
    wrap.append(btn);
  });
  if(list.length>6){
    const more=el('button','text-[10px] font-bold text-gray-400 hover:text-white px-1',`+${list.length-6}`);
    more.type='button'; more.onclick=e=>{ e.stopPropagation(); openSeenListModal(list); };
    wrap.append(more);
  }
  return wrap;
}

function mountChatRoom(container, key, opts, mode='popup'){
  const isGroup=opts.type==='group', g=isGroup?(groups[opts.gid]||{}):null, uid=opts.uid;
  const roomKey=isGroup?'g_'+opts.gid:roomOf(uid);
  const title=isGroup?(g.name||'Nhóm chat'):((users[uid]&&users[uid].name)||'Người dùng');
  const ref=isGroup?root.child('groups/'+opts.gid+'/messages'):root.child('chats/'+roomOf(uid));
  const isFull=mode==='full';

  const box=el('div',isFull?'chat-box-themed flex flex-col h-full min-h-0 relative overflow-hidden':'chat-box-themed pointer-events-auto w-[calc(100vw-16px)] sm:w-80 glass-card rounded-2xl md:rounded-b-none flex flex-col shadow-2xl overflow-hidden');
  const head=el('div','chat-head px-3 py-2.5 bg-[#242526] border-b border-white/10 flex items-center justify-between gap-2 shrink-0');
  const tw=el('div','flex items-center gap-2 min-w-0 flex-1 cursor-pointer');
  tw.onclick=()=>{ if(isGroup)openGroupMembersModal(opts.gid); else openProfilePage(uid); };
  const headAv=el('div','shrink-0');
  const nameRow=el('div','flex flex-col justify-center min-w-0 flex-1 leading-tight');
  const nameEl=el('span','text-sm font-bold truncate',title);
  const statusEl=el('span','text-[11px] font-medium opacity-75 truncate mt-0.5');
  nameRow.append(nameEl,statusEl);

  if(isFull&&opts.onBack){
    const bk=el('button','md:hidden w-8 h-8 rounded-full hover:bg-white/10 flex items-center justify-center shrink-0 mr-1');
    bk.type='button'; bk.innerHTML='<i class="fas fa-arrow-left text-sm"></i>';
    bk.onclick=e=>{ e.stopPropagation(); opts.onBack(); };
    head.append(bk);
  }
  tw.append(headAv,nameRow);

  const syncHeader=()=>{
    const cg=isGroup?(groups[opts.gid]||g):null;
    nameEl.textContent=isGroup?(cg?.name||'Nhóm chat'):((users[uid]&&users[uid].name)||'Người dùng');
    headAv.replaceChildren(isGroup?makeGroupAvatar(cg,'w-9 h-9 text-xs'):makeAvatar(uid,'w-9 h-9 text-xs'));
    let txt='';
    if(isGroup){
      const isOn=Object.keys(cg?.members||{}).some(m=>m!==me.uid&&isUserOnline(m));
      const pendCnt=cg?.owner===me.uid?Object.keys(cg?.pending||{}).length:0;
      txt=pendCnt?`⏳ ${pendCnt} yêu cầu chờ duyệt`:(isOn?'Đang hoạt động':`${Object.keys(cg?.members||{}).length} thành viên`);
    }else txt=getPresenceInfo(uid).text;
    statusEl.textContent=txt;
  };
  syncHeader();

  const btns=el('div','chat-head-acts flex items-center gap-1 text-gray-400 shrink-0');
  const callB=el('button','hover:opacity-80 px-1.5 py-1 text-xs'); callB.type='button'; callB.title='Gọi thoại'; callB.innerHTML='<i class="fas fa-phone"></i>';
  callB.onclick=()=>startCall(key,{isGroup,gid:opts.gid,peerUid:uid,title},false);
  const vidB=el('button','hover:opacity-80 px-1.5 py-1 text-xs'); vidB.type='button'; vidB.title='Gọi video'; vidB.innerHTML='<i class="fas fa-video"></i>';
  vidB.onclick=()=>startCall(key,{isGroup,gid:opts.gid,peerUid:uid,title},true);
  const srchTrig=el('button','hover:opacity-80 px-1.5 py-1 text-xs'); srchTrig.type='button'; srchTrig.title='Tìm trong đoạn chat'; srchTrig.innerHTML='<i class="fas fa-search"></i>';
  const moreBtn=el('button','hover:opacity-80 px-2 py-1','⋯'); moreBtn.type='button';

  if(isFull){
    const infoB=el('button','hover:opacity-80 px-1.5 py-1 text-xs'); infoB.type='button'; infoB.title='Thông tin đoạn chat'; infoB.innerHTML='<i class="fas fa-info-circle text-sm"></i>';
    infoB.onclick=()=>opts.onToggleInfo&&opts.onToggleInfo();
    btns.append(callB,vidB,srchTrig,moreBtn,infoB);
  }else{
    const minBtn=el('button','hover:opacity-80 px-1','—'), closeBtn=el('button','hover:opacity-80 px-1','✕');
    btns.append(callB,vidB,moreBtn,minBtn,closeBtn);
    minBtn.onclick=()=>body.classList.toggle('hidden');
    closeBtn.onclick=()=>close();
  }
  head.append(tw,btns);

  const body=el('div',isFull?'flex flex-col flex-1 min-h-0 relative':'flex flex-col relative');
  const netWrap=el('div','u091-bn'), netIn=el('div','u091-bi'), netCard=el('div','u091-bc');
  netIn.append(netCard); netWrap.append(netIn);
  const syncNetBanner=(prevOnline=true)=>{
    const qCnt=offlineQueue.filter(x=>x.key===key).length;
    if(!isNetOnline){
      netCard.className='u091-bc';
      netCard.innerHTML=`${WIFI_SLASH_SVG}<div class="min-w-0"><b>Không có kết nối Internet</b><div class="text-[10.5px] opacity-80">${qCnt?qCnt+' tin đang chờ · tự gửi khi có mạng':'Tin nhắn sẽ tự gửi khi có mạng'}</div></div>`;
      netWrap.classList.add('show');
    }else if(prevOnline===false){
      netCard.className='u091-bc back';
      netCard.innerHTML=`<i class="fas fa-check-circle"></i><div><b>Đã kết nối lại</b><div class="text-[10.5px] opacity-85">Tin nhắn đã được đồng bộ</div></div>`;
      netWrap.classList.add('show'); setTimeout(()=>netWrap.classList.remove('show'),2200);
    }else netWrap.classList.remove('show');
  };
  syncNetBanner(true);

  const searchBar=el('div','hidden px-2.5 py-2 bg-[#242526] border-b border-white/10 flex items-center gap-1.5 text-xs shrink-0');
  const searchInp=el('input','flex-1 min-w-0 bg-[#18191B] border border-white/10 rounded-full px-3 py-1 text-xs outline-none focus:border-blue-500');
  searchInp.placeholder='Tìm kiếm trong tin nhắn...';
  const searchCnt=el('span','text-[11px] text-gray-400 font-semibold shrink-0','');
  const srPrev=el('button','w-6 h-6 rounded-full hover:bg-white/10 text-xs','▲'); srPrev.type='button';
  const srNext=el('button','w-6 h-6 rounded-full hover:bg-white/10 text-xs','▼'); srNext.type='button';
  const srClose=el('button','w-6 h-6 rounded-full hover:bg-white/10 text-xs','✕'); srClose.type='button';
  searchBar.append(searchInp,searchCnt,srPrev,srNext,srClose);

  const pinBar=el('div','hidden px-3 py-2 bg-[#242526] border-b border-white/10 flex items-center justify-between gap-2 text-xs shrink-0 cursor-pointer hover:bg-white/5');
  const pinLeft=el('div','flex items-center gap-2 min-w-0 flex-1');
  const pinIcon=el('span','w-7 h-7 rounded-full bg-white/10 flex items-center justify-center text-[11px] shrink-0','📌');
  const pinTxt=el('div','min-w-0');
  pinTxt.append(el('div','font-bold truncate','Tin nhắn đáng chú ý, nhấp để xem'),el('div','text-[11px] text-gray-400 truncate',''));
  pinLeft.append(pinIcon,pinTxt);
  const pinChev=el('span','text-gray-400 px-1 shrink-0','▾');
  pinBar.append(pinLeft,pinChev);
  const pendBar=el('div','hidden px-3 py-2 bg-amber-500/15 border-b border-amber-500/35 flex items-center justify-between gap-2 text-xs text-amber-300 shrink-0 cursor-pointer');
  const pendTxt=el('span','font-bold truncate');
  const pendAct=el('button','px-2.5 py-1 rounded-lg bg-amber-500 hover:bg-amber-400 text-black font-extrabold text-[11px] shrink-0','Xem & Duyệt');
  pendAct.type='button';
  pendBar.append(pendTxt,pendAct);
  const syncPendingBar=()=>{
    if(!isGroup){ pendBar.classList.add('hidden'); return; }
    const cg=groups[opts.gid]||g, pUids=(cg&&cg.owner===me.uid&&cg.pending)?Object.keys(cg.pending):[];
    if(!pUids.length){ pendBar.classList.add('hidden'); return; }
    const names=pUids.map(u=>users[u]?.name||'Thành viên').slice(0,2).join(', ');
    pendTxt.textContent=`🔔 Có ${pUids.length} yêu cầu tham gia nhóm mới (${names}${pUids.length>2?'...':''})`;
    pendBar.classList.remove('hidden');
  };
  pendBar.onclick=pendAct.onclick=e=>{ e.stopPropagation(); openGroupMembersModal(opts.gid); };
  syncPendingBar();
  const msgs=el('div',isFull?'chat-themed-box flex-1 min-h-0 overflow-y-auto overflow-x-hidden p-3 sm:p-4 flex flex-col gap-0.5':'chat-themed-box h-64 sm:h-80 max-h-[52dvh] overflow-y-auto overflow-x-hidden p-3 flex flex-col gap-0.5');

  const downBtn=el('button','u450-down is-hide'); downBtn.type='button'; downBtn.setAttribute('aria-label','Xuống tin nhắn mới nhất');
  downBtn.innerHTML='<svg class="rg" viewBox="0 0 44 44" aria-hidden="true"><circle class="tr" cx="22" cy="22" r="17.5"/><circle class="pr" cx="22" cy="22" r="17.5"/></svg><svg class="ar" viewBox="0 0 18 18" aria-hidden="true"><path d="M9 3.5V14M4.5 10 9 14.5 13.5 10"/></svg>';
  downBtn.onclick=()=>{
    downBtn.classList.remove('is-fly'); void downBtn.offsetWidth; downBtn.classList.add('is-fly');
    msgs.scrollTo({top:msgs.scrollHeight,behavior:'smooth'});
    setTimeout(()=>downBtn.classList.remove('is-fly'),650);
  };

  let hlMatches=[], hlCur=0;
  const clearHighlights=()=>{
    msgs.querySelectorAll('.msg-txt-node').forEach(n=>{
      if(n.dataset.orig!=null) n.textContent=n.dataset.orig;
    });
    hlMatches=[]; hlCur=0; searchCnt.textContent='';
  };
  const focusHl=idx=>{
    if(!hlMatches.length)return;
    hlCur=(idx+hlMatches.length)%hlMatches.length;
    hlMatches.forEach((m,i)=>m.classList.toggle('is-cur',i===hlCur));
    hlMatches[hlCur].scrollIntoView({behavior:'smooth',block:'center'});
    searchCnt.textContent=`${hlCur+1}/${hlMatches.length}`;
  };
  const applySearchHighlights=()=>{
    const kw=searchInp.value.trim().toLowerCase();
    clearHighlights();
    if(!kw)return;
    msgs.querySelectorAll('.msg-txt-node').forEach(node=>{
      const raw=node.dataset.orig??node.textContent;
      node.dataset.orig=raw;
      const lower=raw.toLowerCase();
      if(!lower.includes(kw))return;
      node.replaceChildren();
      let pos=0, idx;
      while((idx=lower.indexOf(kw,pos))!==-1){
        if(idx>pos) node.append(document.createTextNode(raw.slice(pos,idx)));
        const mk=el('mark','chat-hl',raw.slice(idx,idx+kw.length));
        node.append(mk); hlMatches.push(mk);
        pos=idx+kw.length;
      }
      if(pos<raw.length) node.append(document.createTextNode(raw.slice(pos)));
    });
    if(hlMatches.length) focusHl(hlMatches.length-1);
    else searchCnt.textContent='0/0';
  };
  searchInp.oninput=applySearchHighlights;
  searchInp.onkeydown=e=>{ if(e.key==='Enter'){ e.preventDefault(); focusHl(e.shiftKey?hlCur-1:hlCur+1); } };
  srPrev.onclick=()=>focusHl(hlCur-1);
  srNext.onclick=()=>focusHl(hlCur+1);
  srClose.onclick=()=>{ searchInp.value=''; clearHighlights(); searchBar.classList.add('hidden'); };
  srchTrig.onclick=()=>{ searchBar.classList.toggle('hidden'); if(!searchBar.classList.contains('hidden')) searchInp.focus(); else srClose.click(); };

  let upStreak=0, lastTop=0;
  msgs.onscroll=()=>{
    const dist=msgs.scrollHeight-msgs.scrollTop-msgs.clientHeight;
    const maxS=Math.max(1,msgs.scrollHeight-msgs.clientHeight);
    downBtn.style.setProperty('--p',Math.max(0.08,Math.min(1,1-(dist/maxS))).toFixed(3));
    downBtn.classList.toggle('is-hide',dist<70);
    if(msgs.scrollTop<lastTop) upStreak+=(lastTop-msgs.scrollTop);
    else if(dist<40) upStreak=0;
    lastTop=msgs.scrollTop;
    if((upStreak>240&&dist>180)||dist>420) searchBar.classList.remove('hidden');
    else if(dist<35&&!searchInp.value.trim()&&document.activeElement!==searchInp) searchBar.classList.add('hidden');
  };

  const typEl=el('div','hidden mt-1.5 mb-0.5 flex items-center gap-1.5 shrink-0');
  const recBar=el('div','hidden px-3 py-2 bg-rose-600/15 border-t border-rose-500/30 flex items-center justify-between text-xs');
  const recInfo=el('span','text-rose-400 font-bold flex items-center gap-2');
  const recBtns=el('div','flex gap-1.5');
  const recCancel=el('button','px-2.5 py-1 rounded-lg bg-[#242526] text-gray-300','Hủy'); recCancel.type='button';
  const recSend=el('button','px-2.5 py-1 rounded-lg bg-rose-600 text-white font-semibold','Gửi voice'); recSend.type='button';
  recBtns.append(recCancel,recSend); recBar.append(recInfo,recBtns);

  const replyBar=el('div','hidden px-3 py-1.5 bg-[#242526] border-t border-white/10 flex items-center justify-between text-xs text-gray-300');
  const replyTxt=el('span','truncate'), replyCancel=el('button','text-gray-400 hover:text-white px-1','✕');
  replyCancel.onclick=()=>{ delete replyState[key]; replyBar.classList.add('hidden'); };
  replyBar.append(replyTxt,replyCancel);

  const form=el('form',`chat-foot u333-form p-2 ${isFull?'msg-safe-bot':''} bg-[#18191B] border-t border-white/10 flex items-center gap-1.5 min-w-0 shrink-0`);
  const recOv=el('div','u333-rec-ov');
  recOv.innerHTML='<i class="u333-dot"></i><span class="u333-tm">0:00</span><div class="u333-wv"></div><span class="u333-cx">‹ Vuốt hủy</span>';
  const trashOv=el('span','u333-trash');
  trashOv.innerHTML='<svg viewBox="0 0 28 30"><path class="bd" d="M6 11h16l-1.3 14.2a2 2 0 0 1-2 1.8H9.3a2 2 0 0 1-2-1.8z"/><path d="M11.5 15v8M16.5 15v8"/><g class="lid"><path d="M3.5 8h21M10.5 8V5.8a1 1 0 0 1 1-1h5a1 1 0 0 1 1 1V8"/></g></svg>';
  const blobOv=el('span','u333-bl');
  form.append(recOv,trashOv,blobOv);
  const plusBtn=el('button','w-7 h-7 rounded-full bg-blue-600 text-white flex items-center justify-center text-xs shrink-0 transition'); plusBtn.type='button'; plusBtn.title='Tiện ích mở rộng'; plusBtn.innerHTML='<i class="fas fa-plus"></i>';
  const micBtn=el('button','u333-mic chat-foot-ic text-sky-400 hover:opacity-80 px-1 shrink-0'); micBtn.type='button'; micBtn.title='Giữ để ghi âm, vuốt trái để hủy'; micBtn.innerHTML='<i class="fas fa-microphone"></i>';
  const imgLabel=el('label','chat-foot-ic text-emerald-400 hover:opacity-80 cursor-pointer px-1 shrink-0'); imgLabel.title='Gửi ảnh, video hoặc file'; imgLabel.append(el('i','fas fa-paperclip'));
  const imgInput=el('input'); imgInput.type='file'; imgInput.accept='image/*,video/*,.pdf,.doc,.docx,.xls,.xlsx,.ppt,.pptx,.zip,.rar,.txt'; imgInput.className='hidden'; imgLabel.append(imgInput);
  const input=el('input','chat-foot-inp w-0 flex-1 min-w-0 bg-[#242526] border border-white/10 rounded-full px-3 py-1.5 text-sm outline-none focus:border-blue-500'); input.placeholder='Aa'; input.maxLength=2000;
  const emoBtn=el('button','chat-foot-ic text-amber-400 hover:opacity-80 px-1 shrink-0'); emoBtn.type='button'; emoBtn.innerHTML='<i class="far fa-smile"></i>';
  const sendBtn=el('button','u005-btn is-emo shrink-0'); sendBtn.type='submit';
  const plusDrawer=el('div','hidden bg-[#18191B] border-t border-white/10 px-3 py-3 shrink-0');

  const _localMeta=(()=>{try{return JSON.parse(localStorage.getItem('schatMeta_'+roomKey)||'{}');}catch(_){return{};}})();
  const _userMeta=users[me.uid]?.chatSettings?.[roomKey]||{};
  let roomEmoji=(isGroup?g.emoji:null)||_userMeta.emoji||_localMeta.emoji||'👍';
  let themeId=(isGroup?g.theme:null)||_userMeta.theme||_localMeta.theme||'default';
  const quickIco=()=> roomEmoji==='👍' ? '<i class="fas fa-thumbs-up text-lg"></i>' : `<span class="text-xl leading-none">${roomEmoji}</span>`;
  const planeIco='<svg class="pl w-4 h-4" viewBox="0 0 24 24" fill="currentColor"><path d="M2 21l21-9L2 3v7l15 2-15 2z"/></svg>';
  const syncSendBtn=()=>{
    if(input.value.trim()){ sendBtn.classList.remove('is-emo'); sendBtn.innerHTML=planeIco; }
    else{ sendBtn.classList.add('is-emo'); sendBtn.innerHTML=quickIco(); }
  };
  syncSendBtn();

  form.append(plusBtn,imgLabel,input,micBtn,emoBtn,sendBtn);
  const greetBar=el('div','hidden px-3 py-2.5 bg-[#18191B] border-t border-white/10 space-y-2 shrink-0');
  const blockBar=el('div','hidden px-3 py-3 bg-[#18191B] border-t border-white/10 text-center space-y-1.5 shrink-0 msg-safe-bot');
  let greetDismissed=false;
  body.append(netWrap,searchBar,pinBar,pendBar,msgs,downBtn,recBar,replyBar,greetBar,form,blockBar,plusDrawer);

  const syncBlockState=()=>{
    if(isGroup){ blockBar.classList.add('hidden'); return; }
    const blkMe=isBlockedByMe(uid), blkPeer=isBlockedMe(uid), blk=blkMe||blkPeer;
    callB.classList.toggle('hidden',blk);
    vidB.classList.toggle('hidden',blk);
    form.classList.toggle('hidden',blk);
    if(blk){
      greetBar.classList.add('hidden');
      plusDrawer.classList.add('hidden');
      replyBar.classList.add('hidden');
      recBar.classList.add('hidden');
      typEl.classList.add('hidden');
      blockBar.replaceChildren();
      if(blkMe){
        const peerNm=users[uid]?.name||'người dùng này';
        blockBar.append(
          el('div','text-xs font-bold text-gray-200',`Bạn đã chặn ${peerNm}`),
          el('div','text-[11px] text-gray-400','Bạn không thể nhắn tin hoặc gọi điện cho tài khoản này trên S-Chat.'),
          (()=>{
            const ub=el('button','mt-1 px-4 py-1.5 rounded-xl bg-[#242526] hover:bg-white/15 border border-white/10 text-xs font-bold text-blue-400','Bỏ chặn');
            ub.type='button'; ub.onclick=()=>toggleBlock(uid);
            return ub;
          })()
        );
      }else{
        blockBar.append(
          el('div','text-xs font-bold text-gray-200','Bạn không thể trả lời cuộc trò chuyện này.'),
          el('div','text-[11px] text-gray-400','Người nhận hiện không có mặt hoặc đã hạn chế liên hệ với bạn.')
        );
      }
      blockBar.classList.remove('hidden');
    }else{
      blockBar.classList.add('hidden');
    }
  };
  syncBlockState();

  const actItems=[
    {ic:'fa-camera',bg:'bg-white/10 text-gray-200',lb:'Camera / Ảnh',fn:()=>{ const fi=document.createElement('input'); fi.type='file'; fi.accept='image/*'; fi.capture='environment'; fi.onchange=async()=>{ const f=fi.files[0]; if(!f)return; if(typeof openChatPhotoEditor==='function') openChatPhotoEditor({file:f,onSend:(img,hd)=>ref.push({uid:me.uid,img,hd:hd||null,at:TS}).catch(fail)}); else{ const img=await compressImage(f,800,.72); await ref.push({uid:me.uid,img,at:TS}).catch(fail); } }; fi.click(); }},
    {ic:'fa-poll',bg:'bg-amber-500/20 text-amber-400',lb:'Cuộc thăm dò',fn:()=>openChatPollModal(ref)},
    {ic:'fa-location-dot',bg:'bg-sky-500/20 text-sky-400',lb:'Vị trí',fn:()=>sendChatLocation(ref)},
    {ic:'fa-file-alt',bg:'bg-indigo-500/20 text-indigo-400',lb:'File / Video',fn:()=>imgInput.click()},
    {ic:'fa-magic',bg:'bg-fuchsia-500/20 text-fuchsia-400',lb:'Hình ảnh AI',fn:()=>openChatAiImgModal(ref)},
    {ic:'fa-calendar-plus',bg:'bg-rose-500/20 text-rose-400',lb:'Sự kiện',fn:()=>openChatEventModal(ref)},
    {ic:'fa-microphone',bg:'bg-blue-500/20 text-blue-400',lb:'Clip âm thanh',fn:()=>{ micBtn.dispatchEvent(new PointerEvent('pointerdown',{bubbles:true,clientX:0})); setTimeout(()=>micBtn.dispatchEvent(new PointerEvent('pointerup',{bubbles:true})),40); }}
  ];
  const toggleDrawer=(force=null)=>{
    const open=force!=null?force:plusDrawer.classList.contains('hidden');
    plusDrawer.classList.toggle('hidden',!open);
    plusBtn.innerHTML=open?'<i class="fas fa-times"></i>':'<i class="fas fa-plus"></i>';
    if(open){
      const row=el('div','flex items-center gap-3 overflow-x-auto no-scrollbar pb-1');
      actItems.forEach(it=>{
        const b=el('button','shrink-0 flex flex-col items-center gap-1.5 w-16 text-center'); b.type='button';
        b.innerHTML=`<span class="w-12 h-12 rounded-2xl ${it.bg} flex items-center justify-center text-lg shadow">${`<i class="fas ${it.ic}"></i>`}</span><span class="text-[11px] font-semibold text-gray-300 truncate w-full">${it.lb}</span>`;
        b.onclick=()=>{ toggleDrawer(false); it.fn(); };
        row.append(b);
      });
      plusDrawer.replaceChildren(row);
    }
  };
  plusBtn.onclick=e=>{
    e.stopPropagation();
    if(isFull){ toggleDrawer(); return; }
    document.querySelectorAll('.chat-menu,.u477-pk').forEach(x=>x.remove());
    const menu=el('div','chat-menu');
    actItems.forEach(it=>{
      const b=el('button','chat-menu-item');
      b.innerHTML=`<i class="fas ${it.ic} text-blue-400"></i><span>${it.lb}</span>`;
      b.onclick=()=>{ menu.remove(); it.fn(); };
      menu.append(b);
    });
    positionMenu(menu,plusBtn.getBoundingClientRect(),true);
    setTimeout(()=>document.addEventListener('click',function h(ev){ if(!menu.contains(ev.target)){ menu.remove(); document.removeEventListener('click',h); } }),50);
  };
  box.append(head,body); container.append(box);

  let mr=null, recChunks=[], recTimer=0, recSec=0, recStream=null, recAc=null, recBars=[];
  let recDown=false, recCanceled=false, recLocked=false, recT0=0, recSx=0, recStarting=false, recUpEarly=false;
  const tmEl=recOv.querySelector('.u333-tm'), wvEl=recOv.querySelector('.u333-wv'), cxEl=recOv.querySelector('.u333-cx');
  const fmtRec=s=>{ s=Math.floor(s); return Math.floor(s/60)+':'+String(s%60).padStart(2,'0'); };
  const stopRecStream=()=>{
    clearInterval(recTimer);
    if(recAc){ try{recAc.close();}catch(_){} recAc=null; }
    if(recStream){ recStream.getTracks().forEach(t=>t.stop()); recStream=null; }
    form.classList.remove('is-rec'); form.style.setProperty('--dx','0px');
    recBar.classList.add('hidden'); recDown=false; recLocked=false;
  };
  const sendRecorded=()=>{
    if(!mr||mr.state!=='recording') return stopRecStream();
    const dur=Math.max(1,Math.round((performance.now()-recT0)/1000));
    const wave=[];
    for(let i=0;i<18;i++) wave.push(Math.round((recBars[Math.floor(i/18*recBars.length)]||0.28)*100)/100);
    mr.onstop=()=>{
      const blob=new Blob(recChunks,{type:mr.mimeType||'audio/webm'}), r=new FileReader();
      r.onload=()=>{ ref.push({uid:me.uid,audio:r.result,dur,wave,at:TS}).catch(fail); };
      r.readAsDataURL(blob);
    };
    mr.stop(); stopRecStream();
  };
  const cancelRec333=()=>{
    if(recCanceled)return;
    recCanceled=true;
    if(mr&&mr.state==='recording'){ mr.onstop=null; mr.stop(); }
    stopRecStream();
    const rm=window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if(!rm&&trashOv.animate){
      trashOv.animate([{opacity:0,transform:'translateY(24px)'},{opacity:1,transform:'none',offset:.18},{opacity:1,transform:'none',offset:.6},{opacity:1,transform:'rotate(-8deg)',offset:.66},{opacity:1,transform:'rotate(7deg)',offset:.73},{opacity:1,transform:'none',offset:.84},{opacity:0,transform:'translateY(24px)'}],{duration:1150,easing:'ease-out'});
      trashOv.querySelector('.lid')?.animate([{transform:'none'},{transform:'rotate(-40deg)',offset:.22},{transform:'rotate(-40deg)',offset:.52},{transform:'none',offset:.64}],{duration:1150});
      blobOv.animate([{opacity:0,transform:'translate(120px,0) scale(1.15)'},{opacity:1,transform:'translate(105px,-14px) scale(1.1) rotate(-8deg)',offset:.14},{opacity:1,transform:'translate(56px,-46px) scale(.9) rotate(-20deg)',offset:.52},{opacity:0,transform:'translate(2px,0) scale(.3) rotate(-40deg)'}],{duration:580,delay:120,easing:'cubic-bezier(.3,0,.6,1)'});
    }
    showToast('Đã hủy ghi âm');
  };
  micBtn.onpointerdown=async e=>{
    e.preventDefault();
    if(!isGroup&&isBlocked(uid))return showToast('Không thể gửi tin nhắn thoại khi đang chặn','amber');
    if(recStarting||(mr&&mr.state==='recording'))return;
    recStarting=true; recUpEarly=false; recDown=true; recCanceled=false; recLocked=false; recSx=e.clientX;
    try{ micBtn.setPointerCapture(e.pointerId); }catch(_){}
    try{
      recStream=await navigator.mediaDevices.getUserMedia({audio:{echoCancellation:true,noiseSuppression:true,autoGainControl:false}});
      recStarting=false;
      if(recCanceled){
        if(recStream){ recStream.getTracks().forEach(t=>t.stop()); recStream=null; }
        return;
      }
      const MR=window.MediaRecorder;
      const mime=MR?.isTypeSupported?.('audio/webm;codecs=opus')?'audio/webm;codecs=opus':(MR?.isTypeSupported?.('audio/webm')?'audio/webm':(MR?.isTypeSupported?.('audio/mp4')?'audio/mp4':''));
      mr=mime?new MediaRecorder(recStream,{mimeType:mime,audioBitsPerSecond:64000}):new MediaRecorder(recStream);
      recChunks=[]; recSec=0; recBars=[]; recT0=performance.now();
      wvEl.replaceChildren();
      let analyser=null, freqData=null;
      try{
        const AC=window.AudioContext||window.webkitAudioContext;
        if(AC){ recAc=new AC(); const src=recAc.createMediaStreamSource(recStream); analyser=recAc.createAnalyser(); analyser.fftSize=64; src.connect(analyser); freqData=new Uint8Array(analyser.frequencyBinCount); }
      }catch(_){}
      mr.ondataavailable=ev=>{ if(ev.data.size>0)recChunks.push(ev.data); };
      mr.start();
      if(recUpEarly){ recLocked=true; recBar.classList.remove('hidden'); recInfo.innerHTML='<span class="w-2 h-2 rounded-full bg-rose-500 animate-pulse"></span> 0:00'; }
      else{ form.classList.add('is-rec'); form.style.setProperty('--dx','0px'); cxEl.style.setProperty('--o','1'); }
      recTimer=setInterval(()=>{
        const sec=(performance.now()-recT0)/1000; recSec=Math.floor(sec);
        tmEl.textContent=fmtRec(sec);
        if(recLocked) recInfo.innerHTML=`<span class="w-2 h-2 rounded-full bg-rose-500 animate-pulse"></span> ${fmtRec(sec)}`;
        let lv=0.25+Math.random()*0.55;
        if(analyser&&freqData){ analyser.getByteFrequencyData(freqData); let sum=0; for(let j=0;j<freqData.length;j++)sum+=freqData[j]; lv=Math.min(1,Math.max(0.15,(sum/Math.max(1,freqData.length))/95)); }
        micBtn.style.setProperty('--lv',lv.toFixed(2));
        recBars.push(lv);
        const b=document.createElement('b'); b.style.height=Math.max(3,Math.round(lv*22))+'px';
        wvEl.append(b); while(wvEl.children.length>45) wvEl.firstChild.remove();
        if(sec>=45) sendRecorded();
      },75);
    }catch(_){ recStarting=false; recDown=false; showToast('Hãy cấp quyền Micro để ghi âm','amber'); }
  };
  micBtn.onpointermove=e=>{
    if(!recDown||recCanceled||recLocked)return;
    const dx=Math.min(0,e.clientX-recSx);
    form.style.setProperty('--dx',Math.max(-110,dx).toFixed(0)+'px');
    cxEl.style.setProperty('--o',Math.max(0,1+dx/80).toFixed(2));
    if(dx<-85) cancelRec333();
  };
  const onMicUp=()=>{
    if(!recDown)return;
    recDown=false;
    if(recStarting){ recUpEarly=true; return; }
    if(recCanceled||recLocked)return;
    const heldMs=performance.now()-recT0;
    if(heldMs<420){
      recLocked=true; form.classList.remove('is-rec'); form.style.setProperty('--dx','0px');
      recBar.classList.remove('hidden');
      recInfo.innerHTML=`<span class="w-2 h-2 rounded-full bg-rose-500 animate-pulse"></span> ${fmtRec(heldMs/1000)}`;
    }else sendRecorded();
  };
  micBtn.onpointerup=onMicUp;
  micBtn.onpointercancel=()=>{ if(recDown){ recDown=false; if(!recCanceled&&!recLocked) cancelRec333(); } };
  recCancel.onclick=()=>{ if(mr&&mr.state==='recording'){ mr.onstop=null; mr.stop(); } stopRecStream(); };
  recSend.onclick=sendRecorded;
  emoBtn.onclick=e=>{
    e.stopPropagation();
    document.querySelectorAll('.u477-pk,.chat-menu').forEach(x=>x.remove());
    const pk=el('div','u477-pk space-y-2'), grid=el('div','u477-g');
    EMO_CATS.flatMap(c=>c.list).slice(0,40).forEach(em=>{ const b=el('button','u477-e',em); b.onclick=ev=>{ ev.stopPropagation(); input.value+=em; syncSendBtn(); input.focus(); pk.remove(); }; grid.append(b); });
    pk.append(grid); positionMenu(pk,emoBtn.getBoundingClientRect(),true);
    setTimeout(()=>document.addEventListener('click',function h(ev){ if(!pk.contains(ev.target)){ pk.remove(); document.removeEventListener('click',h); } }),50);
  };
  moreBtn.onclick=e=>{ e.stopPropagation(); showChatHeaderMenu(moreBtn,key,{isGroup,gid:opts.gid,peerUid:uid,title}); };

  watchChatReadRoom(roomKey);
  watchTypingRoom(roomKey);
  const renderQueued=()=>{
    msgs.querySelectorAll('[data-qid]').forEach(n=>n.remove());
    const mine=offlineQueue.filter(x=>x.roomKey===roomKey);
    if(!mine.length){ syncNetBanner(isNetOnline); return; }
    mine.forEach(item=>{
      const qRow=el('div','flex justify-end mt-1.5'); qRow.dataset.qid=item.qid;
      const qb=el('div','u078-bub u091-q px-3 py-2 rounded-2xl text-sm bg-blue-600/30 text-white max-w-[78%] space-y-1.5');
      qb.append(el('div','whitespace-pre-wrap break-words',item.payload?.text||'Tin nhắn'));
      const act=el('div','flex items-center justify-between gap-2 text-[10.5px] text-blue-200 pt-0.5');
      act.append(el('span','opacity-85','Đang chờ mạng'));
      const btns=el('div','flex items-center gap-1.5 shrink-0');
      const reB=el('button','px-2 py-0.5 rounded-md bg-blue-500/40 hover:bg-blue-500 text-white font-bold','↻ Gửi lại');
      reB.type='button'; reB.onclick=e=>{ e.stopPropagation(); retryOfflineMsg(item.qid); };
      const cxB=el('button','px-2 py-0.5 rounded-md bg-red-500/35 hover:bg-red-500 text-white font-bold','✕ Hủy');
      cxB.type='button'; cxB.onclick=e=>{ e.stopPropagation(); cancelOfflineMsg(item.qid); };
      btns.append(reB,cxB); act.append(btns); qb.append(act); qRow.append(qb);
      if(typEl.parentNode===msgs) msgs.insertBefore(qRow,typEl);
      else msgs.append(qRow);
    });
    syncNetBanner(isNetOnline);
  };
  let latestData={}, lastMarkedAt=0, lastSeenSig='', forceScrollBot=false, lastLastMid=null, firstSnapDone=false, didInitialScroll=false;
  const renderData=(data, fromSnap=false)=>{
    latestData=data;
    lastSeenSig=JSON.stringify(chatReads[roomKey]||{});
    const myHidden=users[me.uid]?.hiddenMsgs||{}, clearedAt=users[me.uid]?.clearedAt?.[roomKey]||0;
    let metaTh=null, metaEm=null, metaAt=0;
    Object.values(data).forEach(m=>{
      if(m&&m.sysType==='chatMeta'){
        if(m.theme) metaTh=m.theme;
        if(m.emoji) metaEm=m.emoji;
        if(m.at) metaAt=m.at;
      }
    });
    const curUM=users[me.uid]?.chatSettings?.[roomKey]||{};
    const finalTheme=(curUM.at>metaAt&&curUM.theme)?curUM.theme:(metaTh||curUM.theme||themeId);
    const finalEmoji=(curUM.at>metaAt&&curUM.emoji)?curUM.emoji:(metaEm||curUM.emoji||roomEmoji);
    if(finalTheme!==themeId||finalEmoji!==roomEmoji){
      themeId=finalTheme; roomEmoji=finalEmoji;
      ctrl.themeId=themeId; ctrl.roomEmoji=roomEmoji;
      if(typeof applyChatThemeToBox==='function') applyChatThemeToBox(ctrl,themeId);
      syncSendBtn();
    }

    const visibleEntries=Object.entries(data).filter(([mid,m])=>!myHidden[mid]&&m.sysType!=='webrtc'&&(!clearedAt||!m.at||m.at>clearedAt));
    const pinnedList=visibleEntries.filter(([,m])=>m.pinned&&!m.recalled&&m.sysType!=='chatMeta'&&m.sysType!=='callSignal').reverse();
    if(pinnedList.length){
      const [pinId,pm]=pinnedList[0];
      pinTxt.children[0].textContent=pinnedList.length>1?`Tin nhắn đáng chú ý (${pinnedList.length}), nhấp để xem`:'Tin nhắn đáng chú ý, nhấp để xem';
      pinTxt.children[1].textContent=pm.text||(pm.img?'[Hình ảnh]':(pm.sysType==='poll'?'📊 Cuộc thăm dò ý kiến':'Tin đã ghim'));
      pinBar.onclick=()=>{
        if(pinnedList.length===1){
          const target=msgs.querySelector(`[data-mid="${pinId}"]`);
          if(target){ target.scrollIntoView({behavior:'smooth',block:'center'}); target.classList.add('ring-2','ring-amber-400','rounded-2xl'); setTimeout(()=>target.classList.remove('ring-2','ring-amber-400','rounded-2xl'),1600); }
        }else openPinnedListModal(pinnedList,ref,msgs);
      };
      pinBar.classList.remove('hidden');
    }else pinBar.classList.add('hidden');

    const isCallEntry=x=>x&&(x.sysType==='callSignal'||(!x.recalled&&(x.text==='📞 Đã bắt đầu cuộc gọi thoại'||x.text==='📹 Đã bắt đầu chat video')));
    const isNormal=x=>x&&x.sysType!=='chatMeta'&&!isCallEntry(x);
    const msgIndices=[];
    visibleEntries.forEach(([,m],i)=>{ if(isNormal(m)) msgIndices.push(i); });
    const readers=Object.entries(chatReads[roomKey]||{}).filter(([u,at])=>u!==me.uid&&at>0);
    const seenAtIdx={};
    readers.forEach(([ruid,rAt])=>{
      let targetIdx=-1;
      for(let k=msgIndices.length-1;k>=0;k--){
        const idx=msgIndices[k], mAt=visibleEntries[idx][1].at||0;
        if(mAt&&rAt>=mAt){ targetIdx=idx; break; }
      }
      if(targetIdx>=0)(seenAtIdx[targetIdx]||(seenAtIdx[targetIdx]=[])).push({uid:ruid,at:rAt});
    });

    const curLastMid=visibleEntries.length?visibleEntries[visibleEntries.length-1][0]:null;
    const curLastUid=visibleEntries.length?visibleEntries[visibleEntries.length-1][1]?.uid:null;
    const sentNewByMe=firstSnapDone&&fromSnap&&curLastMid&&curLastMid!==lastLastMid&&curLastUid===me.uid;
    lastLastMid=curLastMid;
    if(fromSnap) firstSnapDone=true;
    const prevDist=msgs.scrollHeight-msgs.scrollTop-msgs.clientHeight;
    msgs.replaceChildren();
    const doneCallIds=new Set();
    visibleEntries.forEach(([,m])=>{ if(m?.sysType==='callSignal'&&(m.status==='accepted'||m.status==='ended'||m.status==='rejected')) doneCallIds.add(m.callId); });
    let lastOutgoingIdx=-1;
    visibleEntries.forEach(([,m],i)=>{ if(m.uid===me.uid&&!m.recalled&&isNormal(m)&&!m.sysType) lastOutgoingIdx=i; });
    visibleEntries.forEach(([mid,m],i)=>{
      if(m.sysType==='chatMeta'){
        if(m.text){
          const sysEl=el('div','chat-ts text-[11px] text-center my-1.5 px-3 opacity-85 select-none leading-snug');
          sysEl.append(document.createTextNode(m.text+' '));
          if(m.pollMid){
            const lk=el('button','font-bold text-blue-400 hover:underline','Xem cuộc thăm dò ý kiến');
            lk.type='button';
            lk.onclick=()=>{ const live=latestData[m.pollMid]; if(live) openVotePollModal(m.pollMid,ref.child(m.pollMid),live); else showToast('Cuộc thăm dò này đã bị xóa','amber'); };
            sysEl.append(lk);
          }
          msgs.append(sysEl);
        }
        return;
      }
      if(m.sysType==='poll'){
        renderChatPollCard(mid,m,ref.child(mid),ref,msgs);
        return;
      }
      if(m.sysType==='callSignal'){
        if(m.status==='ended'||m.status==='rejected'||(m.status==='ringing'&&!doneCallIds.has(m.callId)&&m.at&&Date.now()-m.at<45000)) renderCallCard(m,msgs,{key,isGroup});
        return;
      }
      const prev=i>0&&isNormal(visibleEntries[i-1][1])?visibleEntries[i-1][1]:null;
      const next=i<visibleEntries.length-1&&isNormal(visibleEntries[i+1][1])?visibleEntries[i+1][1]:null;
      const curAt=m.at||0, prevAt=prev?.at||0, nextAt=next?.at||0;
      const needTime=!prev||(curAt&&prevAt&&(curAt-prevAt>=900000||new Date(curAt).toDateString()!==new Date(prevAt).toDateString()));
      if(needTime&&curAt) msgs.append(el('div','chat-ts text-[11px] font-semibold text-center my-2 select-none opacity-85',fmtChatDivider(curAt)));
      const samePrev=!!prev&&!needTime&&!prev.recalled&&!m.recalled&&prev.uid===m.uid&&(curAt-prevAt<180000);
      const nextNeedTime=!next||(nextAt&&curAt&&(nextAt-curAt>=900000||new Date(nextAt).toDateString()!==new Date(curAt).toDateString()));
      const sameNext=!!next&&!nextNeedTime&&!next.recalled&&!m.recalled&&next.uid===m.uid&&(nextAt-curAt<180000);
      const seenList=seenAtIdx[i]||[];
      const mediaEntries=visibleEntries.filter(([,x])=>x&&!x.recalled&&(safeImg(x.img)||(typeof x.video==='string'&&x.video.startsWith('data:video/'))));
      renderMessage(mid,m,ref.child(mid),msgs,{isGroup,isFull,key,roomRef:ref,mediaEntries,samePrev,sameNext,showReceipt:i===lastOutgoingIdx&&!seenList.length,seenList});
      if(seenList.length) msgs.append(buildSeenCluster(seenList));
    });
    if(!visibleEntries.length&&!isGroup&&!isBlocked(uid)){
      const shortN=getShortName(uid), peerU=users[uid]||{};
      const isFr=!!friendsMap[me.uid]?.[uid], isInc=!!friendReqs[uid], isSent=!!users[me.uid]?.sentReqs?.[uid];
      const emptyBox=el('div','my-auto py-6 px-4 flex flex-col items-center text-center gap-2 select-none');
      emptyBox.append(
        makeAvatar(uid,'w-24 h-24 text-3xl',true),
        el('div','font-extrabold text-xl mt-1',peerU.name||'Người dùng'),
        el('div','text-xs text-gray-400 leading-relaxed',isFr?'Các bạn là bạn bè trên S-Chat Social':'Các bạn chưa phải là bạn bè trên S-Chat Social'),
        peerU.address||peerU.hometown?el('div','text-xs text-gray-400',`Sống tại ${peerU.address||peerU.hometown}`):el('span','hidden'),
        (()=>{
          const actRow=el('div','flex items-center justify-center gap-6 pt-3 pb-2');
          const mkCircle=(ic,lb,fn)=>{
            const w=el('button','flex flex-col items-center gap-1.5 text-xs font-semibold text-gray-300 hover:text-white');
            w.type='button';
            w.innerHTML=`<span class="w-11 h-11 rounded-full bg-[#242526] border border-white/10 flex items-center justify-center text-base"><i class="fas ${ic}"></i></span><span>${lb}</span>`;
            w.onclick=fn; return w;
          };
          const frIc=isFr?'fa-user-check':(isInc?'fa-user-check':(isSent?'fa-user-clock':'fa-user-plus'));
          const frLb=isFr?'Bạn bè':(isInc?'Chấp nhận':(isSent?'Đã gửi':'Thêm bạn bè'));
          actRow.append(
            mkCircle(frIc,frLb,async()=>{
              if(isFr) openProfilePage(uid);
              else if(isInc) await acceptFriend(uid);
              else if(isSent) await cancelFriendReq(uid);
              else await sendFriendReq(uid);
              renderData(latestData,false);
            }),
            mkCircle('fa-user','Trang cá nhân',()=>openProfilePage(uid))
          );
          return actRow;
        })(),
        el('div','text-[11.5px] text-gray-400 max-w-[290px] leading-relaxed pt-2',`🔒 Cuộc trò chuyện riêng tư trên S-Chat. Chỉ bạn và ${peerU.name||'người này'} mới có thể đọc hoặc chia sẻ nội dung trong đoạn chat này.`)
      );
      msgs.append(emptyBox);

      if(!greetDismissed){
        greetBar.replaceChildren();
        const gHead=el('div','flex items-center justify-between');
        const gClose=el('button','w-6 h-6 rounded-full bg-[#242526] hover:bg-white/15 text-gray-400 text-xs flex items-center justify-center','✕');
        gClose.type='button'; gClose.onclick=()=>{ greetDismissed=true; greetBar.classList.add('hidden'); };
        gHead.append(el('span','text-xs font-bold','Nói xin chào'),gClose);
        const chips=el('div','flex items-center gap-2 overflow-x-auto no-scrollbar pb-0.5');
        ['Ê 👋',`Chào ${shortN}!`,`Xin chào ${shortN}!`].forEach(txt=>{
          const b=el('button','shrink-0 px-3.5 py-1.5 rounded-full bg-[#242526] hover:bg-white/15 border border-white/10 text-xs font-semibold',txt);
          b.type='button'; b.onclick=()=>{ forceScrollBot=true; ref.push({uid:me.uid,text:txt,at:TS}).catch(fail); };
          chips.append(b);
        });
        greetBar.append(gHead,chips);
        greetBar.classList.remove('hidden');
      }
    }else{
      greetBar.classList.add('hidden');
    }
    msgs.append(typEl);
    renderQueued();
    if(searchInp.value.trim()) applySearchHighlights();
    if((!didInitialScroll&&visibleEntries.length)||forceScrollBot||sentNewByMe||prevDist<120){
      if(visibleEntries.length&&!didInitialScroll){
        didInitialScroll=true;
        requestAnimationFrame(()=>{ msgs.scrollTop=msgs.scrollHeight; });
        setTimeout(()=>{ msgs.scrollTop=msgs.scrollHeight; },90);
      }
      msgs.scrollTop=msgs.scrollHeight;
      forceScrollBot=false;
      downBtn.classList.add('is-hide');
      upStreak=0;
      if(!searchInp.value.trim()&&document.activeElement!==searchInp) searchBar.classList.add('hidden');
    }
    lastTop=msgs.scrollTop;
    if(fromSnap&&!body.classList.contains('hidden')){
      const newestAt=visibleEntries.reduce((mx,[,m])=>Math.max(mx,m?.at||0),0);
      if(newestAt>lastMarkedAt){ lastMarkedAt=newestAt; markRead(key,opts); }
    }
  };

  if(!isNetOnline){
    try{
      const cached=JSON.parse(localStorage.getItem('schatRoomCache_'+roomKey)||'null');
      if(cached) renderData(cached,false);
    }catch(_){}
  }
  const q=ref.limitToLast(80);
  const onVal=q.on('value',snap=>{
    const val=snap.val()||{};
    try{
      const slim={};
      Object.entries(val).slice(-25).forEach(([k,v])=>{
        if(v&&!v.video&&!v.audio&&!v.file) slim[k]=v;
      });
      localStorage.setItem('schatRoomCache_'+roomKey,JSON.stringify(slim));
    }catch(_){}
    renderData(val,true);
  },fail);

  const close=()=>{
    if(mr&&mr.state==='recording'){ mr.onstop=null; mr.stop(); }
    stopRecStream();
    q.off('value',onVal);
    root.child(`typing/${roomKey}/${me.uid}`).remove();
    box.remove();
    if(!isFull) delete boxes[key];
  };

  let typT=0;
  input.oninput=()=>{
    syncSendBtn();
    root.child(`typing/${roomKey}/${me.uid}`).set(Date.now()).catch(()=>{});
    clearTimeout(typT); typT=setTimeout(()=>root.child(`typing/${roomKey}/${me.uid}`).remove(),3000);
  };
  imgInput.onchange=async()=>{
    if(!isGroup&&isBlocked(uid)){ imgInput.value=''; return showToast('Không thể gửi tệp khi đang chặn','amber'); }
    const f=imgInput.files[0]; if(!f)return;
    try{
      if(f.type.startsWith('image/')){
        if(typeof openChatPhotoEditor==='function') openChatPhotoEditor({file:f,onSend:(img,hd)=>ref.push({uid:me.uid,img,hd:hd||null,at:TS}).catch(fail)});
        else{ const img=await compressImage(f,800,.72); await ref.push({uid:me.uid,img,at:TS}); }
      }else if(f.type.startsWith('video/')){
        if(f.size>3*1024*1024) return showToast('Video gửi trực tiếp tối đa 3 MB','amber');
        const r=new FileReader(); r.onload=()=>ref.push({uid:me.uid,video:r.result,fileName:f.name,at:TS}).catch(fail); r.readAsDataURL(f);
      }else{
        if(f.size>2.5*1024*1024) return showToast('Tệp đính kèm tối đa 2.5 MB','amber');
        const r=new FileReader(); r.onload=()=>ref.push({uid:me.uid,file:{name:f.name,size:f.size,type:f.type,data:r.result},at:TS}).catch(fail); r.readAsDataURL(f);
      }
    }catch(err){ fail(err); }
    imgInput.value='';
  };
  form.onsubmit=e=>{
    e.preventDefault();
    if(!isGroup&&isBlocked(uid))return showToast('Không thể gửi tin nhắn khi đang chặn','amber');
    forceScrollBot=true; const t=input.value.trim()||roomEmoji; input.value=''; syncSendBtn();
    root.child(`typing/${roomKey}/${me.uid}`).remove();
    sendBtn.classList.add('fly');
    setTimeout(()=>{ sendBtn.classList.remove('fly'); sendBtn.classList.add('done'); setTimeout(()=>sendBtn.classList.remove('done'),350); },250);
    const payload={uid:me.uid,text:t,at:TS};
    if(replyState[key]){ payload.replyTo=replyState[key]; delete replyState[key]; replyBar.classList.add('hidden'); }
    if(!isNetOnline){
      if(typeof pushOfflineQueue==='function') pushOfflineQueue({key,roomKey,isGroup,gid:opts.gid||null,uid:uid||null,ref,payload});
      else offlineQueue.push({qid:'oq_'+Date.now(),key,roomKey,ref,payload});
      renderQueued(); msgs.scrollTop=msgs.scrollHeight; syncNetBanner(false);
      window._refreshMsgListSnippets?.(); renderFriends();
    }else{
      if(!isGroup&&uid){
        if(!users[me.uid]?.dmPeers?.[uid]){
          ((users[me.uid]||(users[me.uid]={})).dmPeers||(users[me.uid].dmPeers={}))[uid]=Date.now();
          root.child(`users/${me.uid}/dmPeers/${uid}`).set(TS).catch(()=>{});
        }
        root.child(`users/${uid}/dmPeers/${me.uid}`).set(TS).catch(()=>{});
      }
      ref.push(payload).catch(fail);
      if(/^@ai\b/i.test(t)&&checkAiCooldown(10000)){
        const q=t.replace(/^@ai\s*/i,'').trim()||'Chào bạn!';
        const ctx=Object.values(latestData||{}).filter(x=>x&&x.text&&!x.recalled&&!x.sysType).slice(-8).map(x=>`${users[x.uid]?.name||'Thành viên'}: ${x.text}`).join('\n');
        callAiApi({action:'chat',prompt:q,context:ctx}).then(res=>{
          if(res.reply) ref.push({uid:me.uid,text:'🤖 S-Chat AI:\n'+res.reply,at:TS}).catch(()=>{});
        }).catch(fail);
      }
    }
  };

  const ctrl={
    key,box,input,body,close,msgs,replyBar,replyTxt,ref,type:opts.type,roomKey,typEl,
    syncHeader,syncPendingBar,syncNetBanner,syncBlockState,renderQueued,themeId,roomEmoji,
    refreshSeen:()=>{
      const sig=JSON.stringify(chatReads[roomKey]||{});
      if(sig===lastSeenSig)return;
      lastSeenSig=sig;
      renderData(latestData,false);
    },
    setRoomEmoji:em=>{roomEmoji=em||'👍';ctrl.roomEmoji=roomEmoji;syncSendBtn();}
  };
  if(typeof applyChatThemeToBox==='function') applyChatThemeToBox(ctrl,themeId);
  if(!isFull||innerWidth>=768) input.focus();
  markRead(key,opts);
  return ctrl;
}

function buildChatBox(key,opts){
  boxes[key]=mountChatRoom($('chatDock'),key,opts,'popup');
}

function fmtChatDivider(ts){
  const d=new Date(ts), now=new Date();
  const hhmm=`${String(d.getHours()).padStart(2,'0')}:${String(d.getMinutes()).padStart(2,'0')}`;
  if(d.toDateString()===now.toDateString()) return hhmm;
  const dayIdx=(now.getDay()+6)%7;
  const weekStart=new Date(now.getFullYear(),now.getMonth(),now.getDate()-dayIdx).getTime();
  if(ts>=weekStart&&ts<=Date.now()) return `${hhmm} ${['CN','T2','T3','T4','T5','T6','T7'][d.getDay()]}`;
  return `${hhmm}, ${String(d.getDate()).padStart(2,'0')}/${String(d.getMonth()+1).padStart(2,'0')}/${d.getFullYear()}`;
}
const getShortName = uid => {
  const raw=(users[uid]&&users[uid].name||'').trim();
  if(!raw) return 'Thành viên';
  const parts=raw.split(/\s+/);
  return parts[parts.length-1];
};
function renderMessage(mid,m,msgRef,msgs,ctx){
  const isMe=m.uid===me.uid, samePrev=!!ctx.samePrev, sameNext=!!ctx.sameNext;
  const row=el('div',`msg-row flex items-end gap-1.5 ${isMe?'justify-end':'justify-start'} ${samePrev?'':'mt-1.5'} ${sameNext?'':'mb-0.5'}`);
  row.dataset.mid=mid;
  let senderName='';
  if(!isMe){
    if(ctx.isGroup&&!samePrev) senderName=getShortName(m.uid);
    if(!sameNext) row.append(makeAvatar(m.uid,'w-6 h-6 text-[11px] mb-0.5',false));
    else row.append(el('span','w-6 shrink-0'));
  }
  const bw=el('div',`relative min-w-0 ${ctx.isFull?'max-w-[82%] md:max-w-[74%]':'max-w-[76%]'} flex flex-col ${isMe?'items-end':'items-start'}`);
  if(senderName) bw.append(el('div','text-[11px] font-medium text-gray-400 mb-0.5 px-1',senderName));
  const cornerCls=isMe
    ?(samePrev&&sameNext?'rounded-2xl rounded-r-md':samePrev?'rounded-2xl rounded-tr-md':sameNext?'rounded-2xl rounded-br-md':'rounded-2xl')
    :(samePrev&&sameNext?'rounded-2xl rounded-l-md':samePrev?'rounded-2xl rounded-tl-md':sameNext?'rounded-2xl rounded-bl-md':'rounded-2xl');
  const bubble=el('div',`u078-bub msg-bub-hold min-w-0 max-w-full px-2.5 py-1 ${cornerCls} text-[13px] leading-[1.35] break-words relative ${isMe?'msg-me bg-blue-600 text-white':'msg-peer bg-[#242526] text-gray-100'}`);
  if(!m.recalled&&(m.text==='📞 Đã bắt đầu cuộc gọi thoại'||m.text==='📹 Đã bắt đầu chat video')){
    renderCallCard(m,msgs,ctx); return;
  }
  if(m.recalled){
    bubble.className='px-3 py-1.5 rounded-2xl text-xs italic opacity-70 bg-transparent border border-white/15 text-gray-400';
    bubble.textContent=isMe?'Bạn đã xóa một tin nhắn':`${getShortName(m.uid)} đã xóa một tin nhắn`;
  }else{
    if(m.location){
      const loc=m.location, isLive=!!loc.live, isStopped=!!loc.stopped||(isLive&&loc.expiresAt&&Date.now()>loc.expiresAt);
      const locCard=el('div',`mt-0.5 p-2 rounded-xl bg-black/25 border border-white/15 space-y-1.5 ${ctx.isFull?'min-w-[165px]':'min-w-[140px]'} w-full max-w-full`);
      if(isLive&&isStopped){
        const stopT=fmtSeenClock(loc.stoppedAt||loc.expiresAt||m.at);
        locCard.innerHTML=`<div class="font-bold text-xs">Đã dừng chia sẻ vị trí</div><div class="text-[11px] opacity-80">Lần cập nhật gần nhất: ${stopT}</div>`;
      }else{
        const sub=isLive?(isMe?'Bạn đã bắt đầu chia sẻ':'Đang chia sẻ vị trí trực tiếp'):(loc.label||`📍 ${Number(loc.lat).toFixed(4)}, ${Number(loc.lon).toFixed(4)}`);
        locCard.innerHTML=`<div class="flex items-center gap-2.5"><span class="w-8 h-8 rounded-full bg-blue-600 text-white flex items-center justify-center text-xs shrink-0"><i class="fas fa-paper-plane"></i></span><div class="min-w-0"><div class="font-bold text-xs">${isLive?'Vị trí trực tiếp':'Vị trí đã ghim'}</div><div class="text-[11px] opacity-80 truncate">${sub}</div></div></div>`;
        const viewB=el('button','w-full py-1.5 rounded-lg bg-white/15 hover:bg-white/25 text-xs font-bold','Xem vị trí');
        viewB.type='button'; viewB.onclick=e=>{ e.stopPropagation(); openLiveLocationViewer(mid,msgRef,m); };
        locCard.append(viewB);
      }
      bubble.append(locCard);
    }
    if(m.event){
      const rsvp=m.rsvp||{}, goCnt=Object.values(rsvp).filter(v=>v==='go').length, myR=rsvp[me.uid];
      const evCard=el('div','mt-1 p-2.5 rounded-xl bg-black/25 border border-white/15 space-y-2 min-w-[200px]');
      evCard.innerHTML=`<div class="text-[10.5px] font-bold uppercase text-rose-300">📅 Sự kiện nhóm</div><div class="font-extrabold text-sm">${m.event.title}</div><div class="text-[11px] opacity-85">🕒 ${m.event.time||'Sắp diễn ra'} · ${goCnt} người tham gia</div>`;
      const evBtns=el('div','grid grid-cols-2 gap-1.5 pt-1 text-xs font-bold');
      const gB=el('button',`py-1.5 rounded-lg ${myR==='go'?'bg-emerald-500 text-white':'bg-white/15 hover:bg-white/25'}`,myR==='go'?'✓ Sẽ tham gia':'Tham gia');
      gB.onclick=e=>{ e.stopPropagation(); msgRef.child(`rsvp/${me.uid}`).set(myR==='go'?null:'go').catch(fail); };
      const nB=el('button',`py-1.5 rounded-lg ${myR==='no'?'bg-red-500/80 text-white':'bg-white/15 hover:bg-white/25'}`,'Không đi');
      nB.onclick=e=>{ e.stopPropagation(); msgRef.child(`rsvp/${me.uid}`).set(myR==='no'?null:'no').catch(fail); };
      evBtns.append(gB,nB); evCard.append(evBtns); bubble.append(evCard);
    }
    if(m.aiImg){
      const im=el('img','max-h-56 w-full object-cover rounded-lg mt-1 cursor-pointer bg-black'); im.src=m.aiImg; im.onclick=()=>openLightbox(m.aiImg);
      bubble.append(im,el('div','text-[10px] opacity-75 mt-1','✨ Hình ảnh AI'));
    }
    if(m.replyTo){ const rq=el('div','text-[11px] bg-black/25 rounded-lg px-2 py-1 mb-1 border-l-2 border-white/40 opacity-90'); rq.textContent=`${m.replyTo.name}: ${m.replyTo.text}`; bubble.append(rq); }
    if(m.forwarded) bubble.append(el('div','text-[10px] opacity-70 mb-1','↪ Đã chuyển tiếp'));
    if(m.text){
      const tx=el('div','msg-txt-node whitespace-pre-wrap'); appendMentionText(tx,m.text); bubble.append(tx);
      const jcMatch=m.text.match(/[?&]joinchat=([A-Za-z0-9_-]+)/);
      if(jcMatch){
        const jGid=jcMatch[1], jg=groups[jGid];
        const jCard=el('div','mt-1.5 p-2.5 rounded-xl bg-black/25 border border-white/15 flex items-center gap-2.5 cursor-pointer hover:bg-black/35');
        jCard.onclick=()=>jg?(jg.members?.[me.uid]?openGroupChat(jGid):openJoinChatInviteModal(jGid,jg)):showToast('Nhóm không tồn tại hoặc đã bị xóa','amber');
        const jAv=jg?makeGroupAvatar(jg,'w-10 h-10 text-sm'):el('div','group-avatar w-10 h-10 text-sm','G');
        const jInfo=el('div','min-w-0 flex-1');
        jInfo.append(
          el('div','text-xs font-extrabold truncate',jg?(jg.name||'Nhóm chat'):'Lời mời nhóm chat S-Chat'),
          el('div','text-[10.5px] opacity-80 truncate',jg?`🔒 ${Object.keys(jg.members||{}).length} thành viên · Bấm để ${jg.members?.[me.uid]?'mở chat':'tham gia'}`:'Bấm để xem thông tin nhóm')
        );
        jCard.append(jAv,jInfo);
        bubble.append(jCard);
      }
    }
    const pic=safeImg(m.img);
    if(pic){
      const isOnlyImg=!m.text&&!m.replyTo&&!m.forwarded&&!m.location&&!m.event&&!m.sharedPost&&!m.sharedStory;
      if(isOnlyImg) bubble.className=`u078-bub msg-bub-hold min-w-0 max-w-full p-0 overflow-hidden ${cornerCls} relative bg-transparent`;
      const wrap=el('div',`relative overflow-hidden cursor-pointer ${isOnlyImg?cornerCls:'rounded-xl mt-1'}`);
      const im=el('img',`${isOnlyImg?'max-h-72 max-w-[230px] sm:max-w-[270px]':'max-h-48'} w-full object-cover block`);
      im.src=pic;
      wrap.onclick=()=>typeof openChatMediaViewer==='function'?openChatMediaViewer(mid,ctx):openLightbox(pic);
      wrap.append(im);
      if(m.hd) wrap.append(el('span','absolute top-2 right-2 px-1.5 py-0.5 rounded bg-black/65 border border-white/25 text-white text-[9px] font-extrabold tracking-wide','HD'));
      bubble.append(wrap);
    }
    if(typeof m.video==='string'&&m.video.startsWith('data:video/')){
      const isOnlyVid=!m.text&&!m.replyTo&&!m.forwarded&&!m.location&&!m.event&&!m.sharedPost&&!m.sharedStory;
      if(isOnlyVid) bubble.className=`u078-bub msg-bub-hold min-w-0 max-w-full p-0 overflow-hidden ${cornerCls} relative bg-black`;
      const wrap=el('div',`relative overflow-hidden cursor-pointer bg-black ${isOnlyVid?cornerCls:'rounded-xl mt-1'}`);
      const v=el('video',`${isOnlyVid?'max-h-72 w-[220px] sm:w-[260px]':'max-h-52 w-full'} object-cover block pointer-events-none`);
      v.preload='metadata'; v.muted=true; v.playsInline=true; v.src=m.video;
      const playOv=el('div','absolute inset-0 flex items-center justify-center bg-black/20');
      playOv.innerHTML='<span class="w-11 h-11 rounded-full bg-black/55 backdrop-blur-sm text-white flex items-center justify-center text-sm shadow-lg border border-white/20"><i class="fas fa-play ml-0.5"></i></span>';
      const durTag=el('span','absolute bottom-2 right-2 px-1.5 py-0.5 rounded-md bg-black/70 text-white text-[10px] font-bold tabular-nums','0:00');
      v.onloadedmetadata=()=>{ const s=Math.max(1,Math.round(v.duration||0)); durTag.textContent=`${Math.floor(s/60)}:${String(s%60).padStart(2,'0')}`; };
      wrap.onclick=()=>typeof openChatMediaViewer==='function'?openChatMediaViewer(mid,ctx):null;
      wrap.append(v,playOv,durTag);
      if(m.hd) wrap.append(el('span','absolute top-2 right-2 px-1.5 py-0.5 rounded bg-black/65 border border-white/25 text-white text-[9px] font-extrabold','HD'));
      bubble.append(wrap);
    }
    if(m.file&&m.file.data){
      const sz=m.file.size>1048576?(m.file.size/1048576).toFixed(1)+' MB':Math.max(1,Math.round((m.file.size||0)/1024))+' KB';
      const fa=el('a','mt-1 flex items-center gap-2.5 p-2 rounded-xl bg-black/25 hover:bg-black/40 border border-white/15');
      fa.href=m.file.data; fa.download=m.file.name||'file';
      fa.append(el('i','fas fa-file-alt text-base shrink-0'),(()=>{const d=el('div','min-w-0');d.append(el('div','text-xs font-bold truncate',m.file.name||'Tài liệu'),el('div','text-[10px] opacity-75',sz+' · Tải xuống'));return d;})());
      bubble.append(fa);
    }
    if(typeof m.audio==='string'&&m.audio.startsWith('data:audio/')){
      const wrap=el('div',`u333-vm ${ctx.isFull?'min-w-[175px]':'min-w-[138px]'}`);
      const playBtn=el('button','w-6 h-6 rounded-full bg-white/20 hover:bg-white/30 flex items-center justify-center shrink-0 text-[9px]');
      playBtn.type='button'; playBtn.innerHTML='<i class="fas fa-play"></i>';
      const wv=el('span','w');
      const waveData=Array.isArray(m.wave)&&m.wave.length?m.wave:[0.3,0.6,0.9,0.45,0.8,0.5,0.7,1,0.4,0.65,0.85,0.5,0.35,0.75,0.6,0.4,0.55,0.3];
      const bars=waveData.slice(0,18).map(v=>{ const b=document.createElement('b'); b.style.height=Math.max(4,Math.round(v*18))+'px'; wv.append(b); return b; });
      const fmtSec=sec=>`0:${String(Math.max(0,Math.round(sec))).padStart(2,'0')}`, durLbl=el('span','text-[10.5px] font-bold tabular-nums shrink-0 opacity-90',fmtSec(m.dur||1));
      let au=null;
      const ensureAu=()=>{
        if(au)return au;
        au=new Audio(m.audio); au.defaultPlaybackRate=1; au.playbackRate=1; au.preservesPitch=true;
        au.onpause=()=>{ playBtn.innerHTML='<i class="fas fa-play"></i>'; };
        au.ontimeupdate=()=>{ const total=(isFinite(au.duration)&&au.duration>0)?au.duration:(m.dur||1); const lit=Math.round((au.currentTime/total)*bars.length); bars.forEach((b,k)=>b.classList.toggle('on',k<lit)); durLbl.textContent=fmtSec(au.currentTime); };
        au.onended=()=>{ playBtn.innerHTML='<i class="fas fa-play"></i>'; bars.forEach(b=>b.classList.remove('on')); durLbl.textContent=fmtSec(m.dur||1); };
        return au;
      };
      const togglePlay=e=>{ e.stopPropagation(); const a=ensureAu(); if(a.paused){ if(window._curVoice&&window._curVoice!==a)window._curVoice.pause(); window._curVoice=a; a.play().catch(()=>showToast('Trình duyệt không phát được định dạng voice này','amber')); playBtn.innerHTML='<i class="fas fa-pause"></i>'; }else a.pause(); };
      playBtn.onclick=togglePlay; wv.onclick=togglePlay;
      wrap.append(playBtn,wv,durLbl); bubble.append(wrap);
    }
    if(m.sharedStory){
      const ss=m.sharedStory, targetName=getShortName(ss.uid);
      const wrap=el('div',`mb-1 flex flex-col ${isMe?'items-end':'items-start'} gap-1`);
      wrap.append(el('div','text-[10.5px] text-gray-400 px-1',isMe?`Bạn đã trả lời tin của ${targetName}`:`Đã trả lời tin của bạn`));
      const stBox=el('div','w-20 h-28 rounded-2xl overflow-hidden border border-white/15 cursor-pointer relative bg-black shadow-md opacity-90 hover:opacity-100 transition');
      stBox.onclick=()=>{ const live=stories[ss.id]; if(live) viewStory(ss.id,live); else viewStory(ss.id,ss,[[ss.id,ss]],0); };
      if(safeImg(ss.img)){ const si=el('img','w-full h-full object-cover'); si.src=safeImg(ss.img); stBox.append(si); }
      else{ const d=el('div','w-full h-full p-2 flex items-center justify-center text-[10px] font-bold text-white text-center',ss.caption||'Tin 24h'); d.style.background=ss.bg||'linear-gradient(135deg,#1d4ed8,#0ea5e9)'; stBox.append(d); }
      wrap.append(stBox); bw.append(wrap);
    }
    if(m.sharedPost){
      const sp=m.sharedPost, sc=el('div','mt-1.5 rounded-xl overflow-hidden bg-black/30 border border-white/15 cursor-pointer hover:brightness-110 transition');
      sc.onclick=()=>typeof openSharedPostFromChat==='function'?openSharedPostFromChat(sp.id,sp.uid,ctx.key):openSinglePost(sp.id,sp.uid);
      if(safeImg(sp.img)){ const si=el('img','w-full max-h-36 object-cover'); si.src=safeImg(sp.img); sc.append(si); }
      const st=el('div','p-2 text-xs space-y-0.5'); st.append(el('div','font-bold truncate',sp.author||'Bài viết')); if(sp.text)st.append(el('div','opacity-80 line-clamp-2',sp.text));
      sc.append(st); bubble.append(sc);
    }
    if(m.sharedLcRoom){
      const sr=m.sharedLcRoom, live=(typeof lcRooms!=='undefined'&&lcRooms[sr.rid])||null;
      const online=live&&typeof isLcRoomOnline==='function'?isLcRoomOnline(live):true;
      const memCnt=live?Object.keys(live.members||{}).length:(sr.memberCount||1);
      const rName=(live&&live.name)||sr.name||'Phòng nói chuyện';
      const shortId=String(sr.rid||'').slice(-8);

      const lcCard=el('div',`rounded-2xl overflow-hidden bg-[var(--ux-surface)] text-[var(--ux-ink)] border border-white/15 shadow-lg max-w-full cursor-pointer hover:brightness-105 transition ${ctx.isFull?'w-[255px] sm:w-[275px]':'w-[205px]'}`);
      lcCard.dataset.lcCardRid=sr.rid||'';
      lcCard.onclick=e=>{ e.stopPropagation(); if(typeof joinLcRoomFromInvite==='function') joinLcRoomFromInvite(sr.rid); };

      const topH=el('div','px-2.5 pt-2 pb-1 text-[11px] font-bold flex items-center justify-between gap-1.5');
      const stBadge=el('span',`lc-card-st text-[10px] px-2 py-0.5 rounded-full font-extrabold shrink-0 ${online?'bg-emerald-500/20 text-emerald-400':'bg-zinc-500/25 text-gray-400'}`,online?'● Đang mở':'⚫ Vắng');
      const headLbl=isMe?(ctx.isFull?'Bạn đã mời vào phòng chat!':'Mời vào phòng!'):(ctx.isFull?'Tôi tìm được một phòng chat!':'Mời vào phòng!');
      topH.append(
        el('span','truncate min-w-0',headLbl),
        stBadge
      );

      const mid=el('div','px-2.5 py-2 flex items-center gap-2.5');
      const avNode=typeof makeLcAvatar==='function'?makeLcAvatar(sr.hostUid,ctx.isFull?'w-12 h-12 text-2xl':'w-10 h-10 text-xl',false):makeAvatar(sr.hostUid,'w-10 h-10 text-sm',false);
      const rMeta=el('div','min-w-0 flex-1');
      const nameNode=el('div','lc-card-name font-extrabold text-xs sm:text-sm truncate',(sr.hasPass?'🔒 ':'')+rName);
      rMeta.append(nameNode,el('div','text-[10.5px] opacity-70 truncate',sr.cat||'Phòng nói chuyện'));
      mid.append(avNode,rMeta);

      const foot=el('div','px-2.5 py-2 border-t border-white/10 flex items-center justify-between gap-1.5 text-[10.5px] opacity-90');
      const cntSpan=el('span','lc-card-cnt truncate min-w-0',ctx.isFull?`👤 ${memCnt} · ID: ${shortId}`:`👤 ${memCnt} · ${shortId}`);
      foot.append(
        cntSpan,
        (()=>{ const jb=el('button','px-2.5 py-1 rounded-full bg-violet-600 hover:bg-violet-500 text-white font-bold text-[10.5px] shrink-0 whitespace-nowrap',ctx.isFull?'Vào phòng →':'Vào →'); jb.type='button'; jb.onclick=e=>{ e.stopPropagation(); if(typeof joinLcRoomFromInvite==='function') joinLcRoomFromInvite(sr.rid); }; return jb; })()
      );
      lcCard.append(topH,mid,foot);
      bubble.className=`u078-bub msg-bub-hold min-w-0 max-w-full p-0 overflow-hidden ${cornerCls} relative bg-transparent`;
      bubble.append(lcCard);
    }
  }
  let hasReacts=false;
  if(m.reactions){ const vals=Object.values(m.reactions); if(vals.length){ hasReacts=true; bubble.append(el('div','msg-reaction-badge',`${[...new Set(vals)].slice(0,3).join('')} ${vals.length>1?vals.length:''}`)); } }
  const acts=el('div','msg-actions hidden md:flex shrink-0');
  const more=el('button','msg-act-btn','⋯'); more.onclick=e=>{ e.stopPropagation(); showMsgMenu(more,mid,m,msgRef); };
  const reply=el('button','msg-act-btn','↩'); reply.onclick=e=>{ e.stopPropagation(); replyToMessage(ctx.key,m); };
  const react=el('button','msg-act-btn','☺'); react.onclick=e=>{ e.stopPropagation(); showEmojiPicker(react,msgRef,bubble); };
  acts.append(more,reply,react);
  acts.style.pointerEvents='auto';
  const bLine=el('div',`msg-bline flex items-center gap-1.5 min-w-0 max-w-full ${hasReacts?'mb-2':''}`);
  if(isMe) bLine.append(acts,bubble); else bLine.append(bubble,acts);
  bw.append(bLine);
  if(isMe&&!m.recalled&&ctx.showReceipt){ bw.append(el('div','chat-ts text-[10px] mt-0.5 px-1 text-right opacity-80','Đã gửi')); }
  row.append(bw);

  let lpTimer=0, sx=0, sy=0, dx=0, down=false, swiping=false, lpOpened=false, skipClick=false;
  bubble.addEventListener('pointerdown',e=>{
    if(e.button!==0&&e.pointerType==='mouse') return;
    if(e.target.closest('button,a,video,audio')) return;
    sx=e.clientX; sy=e.clientY; dx=0; down=true; swiping=false; lpOpened=false; skipClick=false;
    clearTimeout(lpTimer);
    lpTimer=setTimeout(()=>{
      lpOpened=true; skipClick=true; down=false; swiping=false;
      bubble.classList.remove('drag'); bubble.style.setProperty('--dx','0px');
      navigator.vibrate?.(12);
      openMsgContextMenu(mid,m,msgRef,bubble,ctx);
    },420);
  });
  bubble.addEventListener('pointermove',e=>{
    if(!down||lpOpened) return;
    const mx=e.clientX-sx, my=e.clientY-sy;
    if(Math.hypot(mx,my)>8) clearTimeout(lpTimer);
    if(!isMe&&!m.recalled&&(swiping||(mx>10&&Math.abs(mx)>Math.abs(my)))){
      swiping=true; bubble.classList.add('drag');
      dx=Math.max(0,Math.min(70,mx)); bubble.style.setProperty('--dx',dx+'px');
    }
  });
  const endHold=()=>{
    clearTimeout(lpTimer);
    if(!down) return;
    down=false; bubble.classList.remove('drag'); bubble.style.setProperty('--dx','0px');
    if(!lpOpened&&swiping&&dx>=50) replyToMessage(ctx.key,m);
    swiping=false;
  };
  bubble.addEventListener('pointerup',endHold);
  bubble.addEventListener('pointercancel',endHold);
  bubble.addEventListener('click',e=>{ if(skipClick){ skipClick=false; e.preventDefault(); e.stopPropagation(); } },true);
  bubble.oncontextmenu=e=>{ e.preventDefault(); openMsgContextMenu(mid,m,msgRef,bubble,ctx); };
  if(m.pinned) row.classList.add('msg-pinned');
  bubble.ondblclick=()=>toggleMsgReaction(msgRef,'❤️',bubble);
  msgs.append(row);
}

function openMsgContextMenu(mid, m, msgRef, bubbleEl, ctx){
  $('msgCtxOverlay')?.remove();
  const isMe=m.uid===me.uid, myReact=m.reactions?.[me.uid]||'';
  const ov=el('div','mcx-ov'); ov.id='msgCtxOverlay';
  const bd=el('div','mcx-bd');
  const box=el('div',`mcx-box ${isMe?'items-end':'items-start'}`);
  box.style.visibility='hidden';

  const close=()=>{ document.removeEventListener('keydown',onEsc); ov.remove(); };
  const onEsc=e=>{ if(e.key==='Escape'){ e.preventDefault(); close(); } };
  document.addEventListener('keydown',onEsc);
  bd.onclick=close;

  if(!m.recalled){
    const reacts=el('div','mcx-reacts');
    ['❤️','😆','😮','😢','😡','👍'].forEach(em=>{
      const b=el('button',`mcx-rb ${myReact===em?'is-on':''}`,em); b.type='button';
      b.onclick=()=>{ close(); toggleMsgReaction(msgRef,em); };
      reacts.append(b);
    });
    const plus=el('button','mcx-rb is-plus','+'); plus.type='button';
    plus.onclick=()=>{ close(); showEmojiPicker(bubbleEl,msgRef,bubbleEl); };
    reacts.append(plus);
    box.append(reacts);
  }

  const clone=bubbleEl.cloneNode(true);
  clone.style.transform=''; clone.style.transition=''; clone.style.margin='0';
  clone.classList.remove('drag');
  clone.classList.add('mcx-bub');
  box.append(clone);

  const menu=el('div','mcx-menu');
  const addItem=(lbl,ic,fn,danger=false)=>{
    const b=el('button',`mcx-it ${danger?'del':''}`); b.type='button';
    b.innerHTML=`<span>${lbl}</span><i class="fas ${ic}"></i>`;
    b.onclick=e=>{ e.stopPropagation(); fn(); };
    menu.append(b);
  };
  const showRecallMenu=()=>{
    menu.className='mcx-recall';
    menu.replaceChildren();
    const bAll=el('button','mcx-rc','Thu hồi với mọi người'); bAll.type='button';
    bAll.onclick=async()=>{
      close();
      await msgRef.set({uid:me.uid,recalled:true,at:m.at||TS});
      if(typeof scheduleOfflineSnapshot==='function') scheduleOfflineSnapshot();
      showToast('Đã thu hồi và xóa vĩnh viễn khỏi hệ thống','emerald');
    };
    const bMe=el('button','mcx-rc','Thu hồi với bạn'); bMe.type='button';
    bMe.onclick=async()=>{
      close();
      await root.child(`users/${me.uid}/hiddenMsgs/${mid}`).set(true);
      document.querySelectorAll(`[data-mid="${mid}"]`).forEach(r=>r.remove());
      showToast('Đã xóa tin nhắn ở phía bạn','emerald');
    };
    menu.append(bAll,bMe);
  };

  if(!m.recalled){
    addItem('Trả lời','fa-reply',()=>{ close(); replyToMessage(ctx.key,m); });
    if(m.text) addItem('Sao chép','fa-copy',()=>{ close(); navigator.clipboard?.writeText(m.text||''); showToast('Đã sao chép','emerald'); });
    addItem('Chuyển tiếp','fa-share',()=>{ close(); openForwardModal(m); });
    addItem(m.pinned?'Bỏ ghim':'Ghim','fa-thumbtack',async()=>{ close(); await msgRef.child('pinned').set(m.pinned?null:true); showToast(m.pinned?'Đã bỏ ghim':'Đã ghim','amber'); });
  }
  if(isMe&&!m.recalled){
    addItem('Thu hồi','fa-trash-alt',showRecallMenu,true);
  }else{
    addItem('Xóa ở phía bạn','fa-trash-alt',async()=>{
      close();
      await root.child(`users/${me.uid}/hiddenMsgs/${mid}`).set(true);
      document.querySelectorAll(`[data-mid="${mid}"]`).forEach(r=>r.remove());
      showToast('Đã xóa tin nhắn ở phía bạn','emerald');
    },true);
  }

  box.append(menu);
  ov.append(bd,box);
  document.body.append(ov);

  const rect=bubbleEl.getBoundingClientRect(), bh=box.offsetHeight||280;
  const top=Math.max(14,Math.min(rect.top-58,innerHeight-bh-14));
  box.style.top=top+'px';
  box.style.visibility='visible';
}

const EMO_CATS=[
  {ic:'😀',list:'😀 😃 😄 😁 😆 😅 😂 🤣 😊 😉 😍 🥰 😘 😋 😎 🤩 🥳 🤔 😮 😢 😭 😴'.split(' ')},
  {ic:'👍',list:'👍 👎 👏 🙌 🙏 👋 🤝 ✌️ 🤞 👌 🤙 👊 💪 👀 🙋 🤦 🙇'.split(' ')},
  {ic:'❤️',list:'❤️ 🧡 💛 💚 💙 💜 💖 💔 💯 ✨ 🔥 ⭐ ✅ ❗ ❓ 🎵'.split(' ')},
  {ic:'🍔',list:'🍎 🍓 🍉 🥑 🍕 🍔 🍟 🌮 🍣 🍜 🍗 🍰 🍩 🍫 🍦 ☕ 🧋 🍺'.split(' ')},
  {ic:'🎉',list:'🎉 🎊 🎁 🎂 🎈 🏆 ⚽ 🏀 🎮 🎧 📷 🎬 💻 ✈️ 🏖️ 🌙'.split(' ')}
];
function flyEmoji(emoji,fromEl,toEl){
  if(!fromEl||!toEl||!document.body.animate)return;
  const f=fromEl.getBoundingClientRect(), t=toEl.getBoundingClientRect(), sp=el('span','u477-fly',emoji);
  sp.style.left=f.left+'px'; sp.style.top=f.top+'px'; document.body.append(sp);
  sp.animate([{transform:'translate(0,0) scale(1.4)'},{transform:`translate(${t.left-f.left+20}px,${t.top-f.top}px) scale(.9)`}],{duration:480,easing:'cubic-bezier(.34,1.3,.5,1)'}).onfinish=()=>sp.remove();
}
function showEmojiPicker(anchor,msgRef,bubbleEl){
  document.querySelectorAll('.u477-pk,.chat-menu').forEach(x=>x.remove());
  const pk=el('div','u477-pk space-y-2'), q=el('input','w-full bg-[#242526] border border-white/10 rounded-lg px-2.5 py-1 text-xs outline-none'); q.placeholder='Tìm emoji...';
  const recRow=el('div','flex items-center gap-1 pb-1.5 border-b border-white/10 overflow-x-auto no-scrollbar');
  recentEmojis.forEach(em=>{ const b=el('button','u477-e w-7 shrink-0',em); b.onclick=async e=>{ e.stopPropagation(); flyEmoji(em,b,bubbleEl); await toggleMsgReaction(msgRef,em); pk.remove(); }; recRow.append(b); });
  const tabs=el('div','flex gap-1'), grid=el('div','u477-g');
  const drawGrid=list=>{
    grid.replaceChildren();
    list.forEach(em=>{
      const b=el('button','u477-e',em);
      b.onclick=async e=>{ e.stopPropagation(); recentEmojis=[em,...recentEmojis.filter(x=>x!==em)].slice(0,8); localStorage.setItem('recentEmojis',JSON.stringify(recentEmojis)); flyEmoji(em,b,bubbleEl); await toggleMsgReaction(msgRef,em); pk.remove(); };
      grid.append(b);
    });
  };
  EMO_CATS.forEach((c,i)=>{ const t=el('button',`flex-1 py-1 rounded-lg text-sm ${i===0?'bg-blue-600/25':''}`,c.ic); t.onclick=e=>{ e.stopPropagation(); [...tabs.children].forEach(x=>x.classList.remove('bg-blue-600/25')); t.classList.add('bg-blue-600/25'); drawGrid(c.list); }; tabs.append(t); });
  q.oninput=()=>{ const s=q.value.trim(); drawGrid(s?EMO_CATS.flatMap(c=>c.list).filter(x=>x.includes(s)):EMO_CATS[0].list); };
  drawGrid(EMO_CATS[0].list); pk.append(q,recRow,tabs,grid);
  positionMenu(pk,anchor.getBoundingClientRect(),true);
  setTimeout(()=>document.addEventListener('click',function h(e){ if(!pk.contains(e.target)){ pk.remove(); document.removeEventListener('click',h); } }),50);
}
async function toggleMsgReaction(msgRef,emoji){
  const snap=await msgRef.once('value'), m=snap.val()||{}, reactions=m.reactions||{};
  if(reactions[me.uid]===emoji) await msgRef.child('reactions/'+me.uid).remove();
  else await msgRef.child('reactions/'+me.uid).set(emoji);
}

function showMsgMenu(anchor,mid,m,msgRef){
  document.querySelectorAll('.chat-menu,.u477-pk').forEach(x=>x.remove());
  const menu=el('div','chat-menu'), items=[];
  if(!m.recalled){
    items.push({icon:'fa-share',label:'Chuyển tiếp',onClick:()=>openForwardModal(m)});
    items.push({icon:'fa-thumbtack',label:m.pinned?'Bỏ ghim':'Ghim tin nhắn',onClick:async()=>{ await msgRef.child('pinned').set(m.pinned?null:true); showToast(m.pinned?'Đã bỏ ghim':'Đã ghim','amber'); }});
    if(m.text) items.push({icon:'fa-copy',label:'Sao chép',onClick:()=>{ if(navigator.clipboard)navigator.clipboard.writeText(m.text||''); showToast('Đã sao chép','emerald'); }});
    items.push({sep:true});
  }
  if(m.uid===me.uid&&!m.recalled){
    items.push({icon:'fa-rotate-left',label:'Thu hồi với mọi người',danger:true,onClick:async()=>{
      if(await webConfirm('Tin nhắn này (bao gồm ảnh/video/tệp nếu có) sẽ bị thu hồi và xóa vĩnh viễn khỏi Firebase, không thể khôi phục.','Thu hồi & Xóa',true)){
        await msgRef.set({uid:me.uid,recalled:true,at:m.at||TS});
        if(typeof scheduleOfflineSnapshot==='function') scheduleOfflineSnapshot();
        showToast('Đã thu hồi và xóa vĩnh viễn khỏi hệ thống','emerald');
      }
    }});
  }
  items.push({icon:'fa-trash',label:'Xóa ở phía bạn',danger:true,onClick:async()=>{
    if(await webConfirm('Tin nhắn này chỉ bị xóa khỏi màn hình của bạn. Đối phương vẫn xem được bình thường.','Xóa ở phía bạn',true)){
      await root.child(`users/${me.uid}/hiddenMsgs/${mid}`).set(true);
      document.querySelectorAll(`[data-mid="${mid}"]`).forEach(elRow=>elRow.remove());
      if(window._fullChatBox&&window._fullChatBox.msgs===msgRef.parent) window._fullChatBox.refreshSeen?.();
      showToast('Đã xóa tin nhắn ở phía bạn','emerald');
    }
  }});
  items.forEach(it=>{ if(it.sep){ menu.append(el('div','chat-menu-sep')); return; } const b=el('button',`chat-menu-item ${it.danger?'danger':''}`); b.append(el('i',`fas ${it.icon}`),el('span','',it.label)); b.onclick=()=>{ menu.remove(); it.onClick(); }; menu.append(b); });
  positionMenu(menu,anchor.getBoundingClientRect(),true);
  setTimeout(()=>document.addEventListener('click',function h(e){ if(!menu.contains(e.target)){ menu.remove(); document.removeEventListener('click',h); } }),50);
}

async function summarizeChatRoom(key,rk,info){
  if(!checkAiCooldown(10000))return;
  showToast('🤖 Đang đọc & tóm tắt tin nhắn gần đây...','blue');
  try{
    const ref=info.isGroup?root.child(`groups/${info.gid}/messages`):root.child('chats/'+roomOf(info.peerUid));
    const snap=await ref.limitToLast(45).once('value');
    const lines=Object.values(snap.val()||{}).filter(m=>m&&m.text&&!m.recalled&&!m.sysType).map(m=>`${users[m.uid]?.name||'Thành viên'}: ${m.text}`);
    if(lines.length<3) return showToast('Đoạn chat chưa đủ tin nhắn để tóm tắt','amber');
    const res=await callAiApi({action:'summarize',messages:lines});
    openWebDialog({title:'✨ Tóm tắt: '+(info.title||'Đoạn chat'),msg:res.summary||'Không có nội dung tóm tắt.',okText:'Đóng',danger:false});
  }catch(err){ fail(err); }
}

function showChatHeaderMenu(anchor,key,info){
  document.querySelectorAll('.chat-menu,.u477-pk').forEach(x=>x.remove());
  const menu=el('div','chat-menu'), m=metaOf(key);
  const rk = info.isGroup ? 'g_'+info.gid : roomOf(info.peerUid);
  const memCnt = info.isGroup ? Object.keys(groups[info.gid]?.members||{}).length : 0;
  const items=[
    ...(innerWidth>=768&&viewMode!=='messages'?[{icon:'fa-expand',label:'Mở trong giao diện Tin nhắn',onClick:()=>{ boxes[key]&&boxes[key].close(); openMessagesPage(key); }}]:[]),
    ...(info.isGroup?[{icon:'fa-users',label:`Thành viên nhóm (${memCnt})`,onClick:()=>openGroupMembersModal(info.gid)}]:[]),
    {icon:'fa-palette',label:'Chủ đề đoạn chat',onClick:()=>openChatThemeModal(key,rk,info)},
    {icon:'fa-smile',label:'Biểu tượng cảm xúc',onClick:()=>openChatEmojiModal(key,rk,info)},
    {icon:'fa-wand-magic-sparkles',label:'Tóm tắt đoạn chat (AI)',onClick:()=>summarizeChatRoom(key,rk,info)},
    {icon:'fa-photo-video',label:'File phương tiện và file',onClick:()=>openChatMediaModal(key,rk,info)},
    {icon:'fa-bell',label:'Nhạc chuông thông báo',onClick:()=>openRingtoneModal(info.isGroup?'g_'+info.gid:info.peerUid)},
    {sep:true},
    {icon:m.unread?'fa-envelope-open':'fa-envelope',label:m.unread?'Đánh dấu là đã đọc':'Đánh dấu là chưa đọc',onClick:()=>{ m.unread=m.unread?0:1; saveMeta(); renderFriends(); }},
    {icon:'fa-bell',label:m.muted?'Bật lại thông báo':'Tắt thông báo',onClick:()=>{ m.muted=!m.muted; saveMeta(); renderFriends(); showToast(m.muted?'Đã tắt thông báo':'Đã bật thông báo','blue'); }},
    {icon:'fa-thumbtack',label:m.pinned?'Bỏ ghim đoạn chat':'Ghim đoạn chat',onClick:()=>{ m.pinned=!m.pinned; saveMeta(); renderFriends(); }},
    ...(info.peerUid?[{icon:'fa-user',label:'Xem trang cá nhân',onClick:()=>openProfilePage(info.peerUid)}]:[]),
    {sep:true},
    {icon:'fa-phone',label:'Gọi thoại',onClick:()=>startCall(key,info,false)},
    {icon:'fa-video',label:'Chat video',onClick:()=>startCall(key,info,true)},
    ...(info.peerUid?[{icon:'fa-ban',label:isBlockedByMe(info.peerUid)?'Bỏ chặn':'Chặn',onClick:()=>toggleBlock(info.peerUid)}]:[]),
    {icon:'fa-box-archive',label:'Lưu trữ đoạn chat',onClick:()=>{ m.archived=!m.archived; saveMeta(); renderFriends(); boxes[key]&&boxes[key].close(); }},
    {sep:true},
    {icon:'fa-trash',label:'Xóa đoạn chat (ở phía bạn)',danger:true,onClick:async()=>{
      if(await webConfirm('Lịch sử đoạn chat này sẽ bị xóa ở phía bạn. Đối phương vẫn giữ tin nhắn của họ.','Xóa ở phía bạn',true)){
        const rk=info.isGroup?'g_'+info.gid:roomOf(info.peerUid);
        await root.child(`users/${me.uid}/clearedAt/${rk}`).set(TS);
        ((users[me.uid]||(users[me.uid]={})).clearedAt||(users[me.uid].clearedAt={}))[rk]=Date.now();
        delete lastRoomMsgs[rk];
        boxes[key]&&boxes[key].close();
        if(viewMode==='messages'){ if(msgPageKey===key) msgPageKey=null; renderMessagesPage(); }
        renderFriends(); refreshPcChatMenu(); updateChatBadges();
        showToast('Đã xóa đoạn chat ở phía bạn','emerald');
      }
    }},
    {icon:'fa-triangle-exclamation',label:'Báo cáo',danger:true,onClick:()=>typeof openChatReportFlow==='function'?openChatReportFlow(info,key):openReportModal()}
  ];
  items.forEach(it=>{ if(it.sep){ menu.append(el('div','chat-menu-sep')); return; } const b=el('button',`chat-menu-item ${it.danger?'danger':''}`); b.append(el('i',`fas ${it.icon}`),el('span','',it.label)); b.onclick=()=>{ menu.remove(); it.onClick(); }; menu.append(b); });
  positionMenu(menu,anchor.getBoundingClientRect(),true);
  setTimeout(()=>document.addEventListener('click',function h(e){ if(!menu.contains(e.target)){ menu.remove(); document.removeEventListener('click',h); } }),50);
}

function replyToMessage(key,m){
  const box=boxes[key]||((window._fullChatBox&&window._fullChatBox.key===key)?window._fullChatBox:null); if(!box)return;
  const name=(users[m.uid]&&users[m.uid].name)||'Người dùng', snippet=m.text||(m.img?'[Ảnh]':'');
  replyState[key]={name,text:snippet.slice(0,80)};
  box.replyTxt.textContent=`↩ Đang trả lời ${name}: ${replyState[key].text}`;
  box.replyBar.classList.remove('hidden'); box.input.focus();
}

/* ================== WEBRTC CALL + INCOMING RINGING & NOTIFICATION ================== */
let activeCall=null, incomingCall=null, callRingTimer=0, callNoAnswerTimer=0, incTimeoutTimer=0, handledCallIds=new Set();
function unlockCallAudio(){
  try{
    const AC=window.AudioContext||window.webkitAudioContext;
    if(!AC)return;
    if(!window._audioCtx) window._audioCtx=new AC();
    if(window._audioCtx.state==='suspended') window._audioCtx.resume();
  }catch(_){}
}
function playCallRingLoop(){
  stopCallRingLoop();
  const beep=()=>{ if(typeof playRingtoneId==='function') playRingtoneId('important'); };
  beep();
  callRingTimer=setInterval(beep,2400);
}
function stopCallRingLoop(){ clearInterval(callRingTimer); callRingTimer=0; }
function playBusyBeep(){
  try{
    unlockCallAudio();
    const ctx=window._audioCtx; if(!ctx)return;
    const t0=ctx.currentTime;
    [0, 0.45, 0.9, 1.35].forEach(offset=>{
      const osc=ctx.createOscillator(), g=ctx.createGain();
      osc.type='sine'; osc.frequency.setValueAtTime(425, t0+offset);
      g.gain.setValueAtTime(0.001, t0+offset);
      g.gain.exponentialRampToValueAtTime(0.22, t0+offset+0.02);
      g.gain.exponentialRampToValueAtTime(0.001, t0+offset+0.25);
      osc.connect(g); g.connect(ctx.destination);
      osc.start(t0+offset); osc.stop(t0+offset+0.27);
    });
  }catch(_){}
}
function speakBusyNotice(text){
  try{
    if('speechSynthesis' in window){
      window.speechSynthesis.cancel();
      const u=new SpeechSynthesisUtterance(text);
      u.lang='vi-VN'; u.rate=1;
      window.speechSynthesis.speak(u);
    }
  }catch(_){}
}

function getCallMediaConstraints(withVideo){
  return {
    audio:{echoCancellation:true,noiseSuppression:true,autoGainControl:true},
    video:withVideo?{facingMode:'user',width:{ideal:640,max:960},height:{ideal:480,max:720},frameRate:{ideal:24,max:30}}:false
  };
}
function tuneCallStreamAndSenders(pc, stream){
  if(!pc||!stream)return;
  stream.getTracks().forEach(t=>{
    if(t.kind==='video'&&'contentHint' in t) t.contentHint='motion';
    const sender=pc.addTrack(t,stream);
    if(t.kind==='video'&&sender?.getParameters&&sender?.setParameters){
      try{
        const p=sender.getParameters()||{};
        if(!p.encodings||!p.encodings.length) p.encodings=[{}];
        p.encodings[0].maxBitrate=650000;
        p.encodings[0].maxFramerate=24;
        p.degradationPreference='maintain-framerate';
        sender.setParameters(p).catch(()=>{});
      }catch(_){}
    }
  });
}
function createCallPC(ref, callId, withVideo){
  const pc=new RTCPeerConnection({
    iceServers:typeof getRtcIceServers==='function'?getRtcIceServers():[{urls:'stun:stun.l.google.com:19302'}],
    iceCandidatePoolSize:2
  });
  const fallbackStream=new MediaStream();
  pc.onicecandidate=e=>{
    if(!e.candidate)return;
    const rIce=ref.push({uid:me.uid,sysType:'webrtc',callId,ice:e.candidate.toJSON(),at:TS});
    rIce.onDisconnect().remove().catch(()=>{});
  };
  pc.ontrack=e=>{
    if(e.receiver&&'playoutDelayHint' in e.receiver) e.receiver.playoutDelayHint=0.04;
    const stream=(e.streams&&e.streams[0])?e.streams[0]:(fallbackStream.addTrack(e.track),fallbackStream);
    if(withVideo && $('callRemoteVideo')){
      const rv=$('callRemoteVideo');
      if(rv.srcObject!==stream){ rv.srcObject=stream; rv.play().catch(()=>{}); }
      rv.classList.toggle('no-mirror',!!activeCall?.remoteNoMirror);
      $('callVideoStage')?.classList.remove('hidden');
    }else if($('callRemoteAudio')){
      const ra=$('callRemoteAudio');
      if(ra.srcObject!==stream){ ra.srcObject=stream; ra.play().catch(()=>{}); }
    }
  };
  return pc;
}

function attachCallSignalListener(ref, callId){
  const q=ref.limitToLast(60), iceQ=[], seenIce=new Set();
  const flushIce=()=>{
    if(!activeCall?.pc?.remoteDescription)return;
    while(iceQ.length) activeCall.pc.addIceCandidate(new RTCIceCandidate(iceQ.shift())).catch(()=>{});
  };
  const fn=q.on('value',snap=>{
    if(!activeCall||activeCall.callId!==callId)return;
    const entries=Object.entries(snap.val()||{});
    entries.forEach(([,m])=>{
      if(!m||m.uid===me.uid||m.callId!==callId)return;
      if(m.sysType==='callSignal'){
        if(m.status==='accepted'&&!activeCall.connected){
          activeCall.connected=true; clearTimeout(callNoAnswerTimer); stopCallRingLoop();
          if(m.answer&&activeCall.pc) activeCall.pc.setRemoteDescription(new RTCSessionDescription(m.answer)).then(flushIce).catch(()=>{});
          startCallClock();
        }else if(m.status==='rejected'){
          const ctx={key:activeCall.key,info:activeCall.info,ref:activeCall.ref,withVideo:activeCall.withVideo};
          cleanupCallUI();
          showCallRejectedOverlay(ctx);
        }else if(m.status==='ended'){
          const wasConn=!!activeCall.connected, durSec=activeCall.sec||0, ctx={key:activeCall.key,info:activeCall.info,ref:activeCall.ref,withVideo:activeCall.withVideo};
          cleanupCallUI();
          if(wasConn) showCallEndedOverlay(ctx,durSec);
          else showToast('Cuộc gọi đã kết thúc');
        }
      }
    });
    entries.forEach(([mid,m])=>{
      if(!m||m.uid===me.uid||m.callId!==callId||m.sysType!=='webrtc'||seenIce.has(mid))return;
      seenIce.add(mid);
      if(m.camFlip){
        if(activeCall) activeCall.remoteNoMirror=!!m.noMirror;
        $('callRemoteVideo')?.classList.toggle('no-mirror',!!m.noMirror);
        setTimeout(()=>ref.child(mid).remove().catch(()=>{}),1500);
        return;
      }
      if(!m.ice)return;
      if(activeCall?.pc?.remoteDescription) activeCall.pc.addIceCandidate(new RTCIceCandidate(m.ice)).catch(()=>{});
      else iceQ.push(m.ice);
      setTimeout(()=>ref.child(mid).remove().catch(()=>{}),4000);
    });
  });
  return ()=>{ try{ q.off('value',fn); }catch(_){} iceQ.length=0; seenIce.clear(); };
}

function startCallClock(){
  let sec=0; clearInterval(callTimer);
  callTimer=setInterval(()=>{
    sec++; if(activeCall) activeCall.sec=sec;
    $('callStatus').textContent=`${String(Math.floor(sec/60)).padStart(2,'0')}:${String(sec%60).padStart(2,'0')}`;
  },1000);
}

async function startCall(key,info,withVideo){
  if(!info.isGroup&&isBlocked(info.peerUid))return showToast('Không thể gọi cho người này khi đang chặn','amber');
  unlockCallAudio();
  if(activeCall&&$('callModal').classList.contains('hidden')) cleanupCallUI();
  if(activeCall)return showToast('Bạn đang trong một cuộc gọi khác','amber');
  const ref=info.isGroup?root.child('groups/'+info.gid+'/messages'):root.child('chats/'+roomOf(info.peerUid));
  const callId='c_'+Date.now()+'_'+Math.random().toString(36).slice(2,6);
  handledCallIds.add(callId);

  $('callAvatar').replaceChildren(info.isGroup?makeGroupAvatar(groups[info.gid],'w-20 h-20 text-2xl'):makeAvatar(info.peerUid,'w-20 h-20 text-2xl'));
  $('callPeerName').textContent=info.title;
  $('callStatus').className='text-xs text-blue-400 mt-1';
  $('callStatus').textContent=withVideo?'Đang mở camera & đổ chuông...':'Đang đổ chuông...';
  $('callCamBtn')?.classList.toggle('hidden',!withVideo);
  $('callFlipBtn')?.classList.toggle('hidden',!withVideo);
  $('callVideoStage')?.classList.toggle('hidden',!withVideo);
  $('callModal').classList.remove('hidden');

  try{
    callStream=await navigator.mediaDevices.getUserMedia(getCallMediaConstraints(withVideo));
    if(withVideo){ $('callVideoPreview').srcObject=callStream; $('callVideoPreview').classList.remove('hidden'); }
    else $('callVideoPreview').classList.add('hidden');
  }catch(_){
    showToast('Không truy cập được Micro/Camera','amber');
    $('callVideoPreview').classList.add('hidden');
    cleanupCallUI();
    return;
  }

  let pc=null, offerPayload=null;
  try{
    pc=createCallPC(ref,callId,withVideo);
    tuneCallStreamAndSenders(pc,callStream);
    const offer=await pc.createOffer();
    await pc.setLocalDescription(offer);
    offerPayload={type:offer.type,sdp:offer.sdp};
  }catch(_){}

  activeCall={callId,key,info,ref,withVideo,pc,sec:0,connected:false,unsub:attachCallSignalListener(ref,callId)};
  playCallRingLoop();
  clearTimeout(callNoAnswerTimer);
  callNoAnswerTimer=setTimeout(()=>{
    if(!activeCall||activeCall.callId!==callId||activeCall.connected)return;
    stopCallRingLoop();
    playBusyBeep();
    const msg='Hiện tại người nhận không liên lạc được, xin vui lòng gọi lại sau.';
    $('callStatus').className='text-xs text-amber-400 font-bold mt-1 px-3';
    $('callStatus').textContent=msg;
    showToast(msg,'amber');
    speakBusyNotice(msg);
    ref.push({uid:me.uid,sysType:'callSignal',callId,kind:withVideo?'video':'audio',status:'rejected',durText:'Không liên lạc được',text:`📵 Cuộc gọi ${withVideo?'video':'thoại'} nhỡ`,at:TS}).catch(()=>{});
    setTimeout(()=>{
      if(activeCall&&activeCall.callId===callId){
        const ctx={key:activeCall.key,info:activeCall.info,ref:activeCall.ref,withVideo:activeCall.withVideo};
        cleanupCallUI();
        showCallRejectedOverlay(ctx);
      }
    },2200);
  },30000);
  await ref.push({uid:me.uid,sysType:'callSignal',callId,kind:withVideo?'video':'audio',status:'ringing',offer:offerPayload,at:TS}).catch(fail);
}

function showIncomingCallModal(data){
  if(isBlocked(data.callerUid))return;
  if(activeCall&&$('callModal').classList.contains('hidden')) cleanupCallUI();
  if(activeCall||incomingCall||handledCallIds.has(data.callId))return;
  handledCallIds.add(data.callId);
  incomingCall=data;
  const caller=users[data.callerUid]||{};
  $('incCallAvatar').replaceChildren(makeAvatar(data.callerUid,'w-20 h-20 text-2xl',false));
  $('incCallName').textContent=caller.name||'Người dùng';
  $('incCallType').textContent=data.withVideo?'📹 Cuộc gọi video đến...':'📞 Cuộc gọi thoại đến...';
  $('incomingCallModal').classList.remove('hidden');
  playCallRingLoop();
  clearTimeout(incTimeoutTimer);
  incTimeoutTimer=setTimeout(()=>{
    if(incomingCall&&incomingCall.callId===data.callId){
      incomingCall=null; $('incomingCallModal').classList.add('hidden'); stopCallRingLoop();
    }
  },32000);
  if(typeof setTabAlert==='function') setTabAlert(`📞 ${caller.name||'Ai đó'} đang gọi...`,true);
  fireBrowserNotif(data.withVideo?'📹 Cuộc gọi video đến':'📞 Cuộc gọi thoại đến',`${caller.name||'Ai đó'} đang gọi cho bạn...`,true);
}

async function answerIncomingCall(){
  if(!incomingCall)return;
  const d=incomingCall; incomingCall=null;
  clearTimeout(incTimeoutTimer);
  $('incomingCallModal').classList.add('hidden');
  stopCallRingLoop();
  if(typeof clearTabAlert==='function') clearTabAlert(true);

  const caller=users[d.callerUid]||{};
  $('callAvatar').replaceChildren(makeAvatar(d.callerUid,'w-20 h-20 text-2xl'));
  $('callPeerName').textContent=caller.name||'Người dùng';
  $('callStatus').textContent='Đang kết nối...';
  $('callCamBtn')?.classList.toggle('hidden',!d.withVideo);
  $('callFlipBtn')?.classList.toggle('hidden',!d.withVideo);
  $('callVideoStage')?.classList.toggle('hidden',!d.withVideo);
  $('callModal').classList.remove('hidden');

  try{
    callStream=await navigator.mediaDevices.getUserMedia(getCallMediaConstraints(d.withVideo));
    if(d.withVideo){ $('callVideoPreview').srcObject=callStream; $('callVideoPreview').classList.remove('hidden'); }
    else $('callVideoPreview').classList.add('hidden');
  }catch(_){ $('callVideoPreview').classList.add('hidden'); }

  let pc=null, answerPayload=null;
  const isGrp=d.ref.toString().includes('/groups/'), grpId=isGrp?d.ref.parent.key:null;
  const ansKey=isGrp?('g:'+grpId):('u:'+d.callerUid);
  const ansInfo={isGroup:isGrp,gid:grpId,peerUid:isGrp?null:d.callerUid,title:isGrp?(groups[grpId]?.name||'Nhóm'):(users[d.callerUid]?.name||'Người dùng')};
  try{
    pc=createCallPC(d.ref,d.callId,d.withVideo);
    activeCall={callId:d.callId,key:ansKey,info:ansInfo,ref:d.ref,withVideo:d.withVideo,pc,sec:0,connected:true,unsub:null};
    activeCall.unsub=attachCallSignalListener(d.ref,d.callId);
    tuneCallStreamAndSenders(pc,callStream);
    if(d.offer){
      await pc.setRemoteDescription(new RTCSessionDescription(d.offer));
      const ans=await pc.createAnswer();
      await pc.setLocalDescription(ans);
      answerPayload={type:ans.type,sdp:ans.sdp};
    }
  }catch(_){}

  if(!activeCall) activeCall={callId:d.callId,ref:d.ref,withVideo:d.withVideo,pc,sec:0,connected:true,unsub:attachCallSignalListener(d.ref,d.callId)};
  startCallClock();
  await d.ref.push({uid:me.uid,sysType:'callSignal',callId:d.callId,status:'accepted',answer:answerPayload,at:TS}).catch(()=>{});
}

async function rejectIncomingCall(){
  if(!incomingCall)return;
  const d=incomingCall; incomingCall=null;
  clearTimeout(incTimeoutTimer);
  $('incomingCallModal').classList.add('hidden');
  stopCallRingLoop();
  if(typeof clearTabAlert==='function') clearTabAlert(true);
  await d.ref.push({uid:me.uid,sysType:'callSignal',callId:d.callId,kind:d.withVideo?'video':'audio',status:'rejected',durText:'Đã từ chối',text:`📵 Cuộc gọi ${d.withVideo?'video':'thoại'} nhỡ`,at:TS}).catch(()=>{});
}

function toggleCallMute(){
  callMuted=!callMuted;
  if(callStream) callStream.getAudioTracks().forEach(t=>t.enabled=!callMuted);
  $('callMuteBtn').innerHTML=callMuted?'<i class="fas fa-microphone-slash text-red-400"></i>':'<i class="fas fa-microphone"></i>';
}
function renderCallCard(m,msgs,ctx){
  const isMe=m.uid===me.uid, isVid=m.kind==='video'||(m.text&&m.text.includes('📹'))||(m.text&&m.text.includes('video'));
  const missed=m.status==='rejected'||(m.text&&m.text.includes('nhỡ'));
  const ringing=m.status==='ringing'&&!isMe&&m.at&&(Date.now()-m.at<32000);
  const row=el('div',`flex items-end gap-1.5 ${isMe?'justify-end':'justify-start'} my-1`);
  if(!isMe) row.append(makeAvatar(m.uid,'w-6 h-6 text-[11px] mb-0.5',false));
  const col=el('div','flex flex-col max-w-[76%]');
  if(ctx.isGroup&&!isMe) col.append(el('div','text-[11px] font-medium text-gray-400 mb-0.5 px-1',getShortName(m.uid)));
  const card=el('div',`px-2.5 py-1.5 rounded-2xl border border-white/10 flex items-center gap-2 shadow-sm ${isMe?'msg-me bg-blue-600 text-white':'msg-peer bg-[#242526] text-gray-100'}`);
  const icWrap=el('span',`w-7 h-7 rounded-full flex items-center justify-center shrink-0 ${missed?'bg-red-500/20 text-red-400':ringing?'bg-emerald-500/20 text-emerald-400':'bg-black/20'}`);
  icWrap.innerHTML=`<i class="fas ${isVid?'fa-video':'fa-phone'} text-xs"></i>`;
  const info=el('div','min-w-0 flex-1');
  const titleTxt=missed?(isVid?'Cuộc gọi video nhỡ':'Cuộc gọi thoại nhỡ'):(ringing?'Đang gọi...':(isVid?'Cuộc gọi video':'Cuộc gọi thoại'));
  const subTxt=m.durText||(missed?'Nhấn để gọi lại':(isMe?'Đã gọi':'Đã kết thúc'));
  info.append(el('div','text-xs font-bold leading-tight',titleTxt),el('div','text-[10px] opacity-80',subTxt));
  const btnCls=ringing?'bg-emerald-500 hover:bg-emerald-400 text-white':(isMe?'bg-white/25 hover:bg-white/35 text-white':'bg-blue-600 hover:bg-blue-500 text-white');
  const btn=el('button',`px-2.5 py-1 rounded-lg text-[11px] font-bold shrink-0 cursor-pointer relative z-10 ${btnCls}`,ringing?'Nghe':'Gọi lại');
  btn.type='button';
  btn.onclick=e=>{
    e.stopPropagation();
    unlockCallAudio();
    const isGrp=ctx.key.startsWith('g:'), gid=isGrp?ctx.key.slice(2):null, pUid=!isGrp?ctx.key.slice(2):null;
    if(ringing){
      clearTimeout(incTimeoutTimer);
      if(!incomingCall){
        incomingCall={callId:m.callId,callerUid:m.uid,withVideo:isVid,offer:m.offer,ref:isGrp?root.child(`groups/${gid}/messages`):root.child('chats/'+roomOf(pUid))};
        $('incCallAvatar').replaceChildren(makeAvatar(m.uid,'w-20 h-20 text-2xl',false));
        $('incCallName').textContent=users[m.uid]?.name||'Người dùng';
        $('incCallType').textContent=isVid?'📹 Cuộc gọi video đến...':'📞 Cuộc gọi thoại đến...';
        $('incomingCallModal').classList.remove('hidden');
        playCallRingLoop();
      }
      answerIncomingCall();
    }else{
      const ttl=isGrp?(groups[gid]?.name||'Nhóm'):(users[pUid]?.name||'Người dùng');
      startCall(ctx.key,{isGroup:isGrp,gid,peerUid:pUid,title:ttl},isVid);
    }
  };
  card.append(icWrap,info,btn); col.append(card); row.append(col); msgs.append(row);
}

let callCamOff=false, callFacing='user';
function toggleCallCam(){
  callCamOff=!callCamOff;
  if(callStream) callStream.getVideoTracks().forEach(t=>t.enabled=!callCamOff);
  if($('callCamBtn')) $('callCamBtn').innerHTML=callCamOff?'<i class="fas fa-video-slash text-red-400"></i>':'<i class="fas fa-video"></i>';
}
async function toggleCallFlip(){
  if(!callStream)return;
  callFacing=callFacing==='user'?'environment':'user';
  try{
    const newSt=await navigator.mediaDevices.getUserMedia({audio:false,video:{facingMode:callFacing,width:{ideal:640,max:960},height:{ideal:480,max:720},frameRate:{ideal:24,max:30}}});
    const newTrack=newSt.getVideoTracks()[0], oldTrack=callStream.getVideoTracks()[0];
    if(oldTrack){ callStream.removeTrack(oldTrack); oldTrack.stop(); }
    if(newTrack){
      if('contentHint' in newTrack) newTrack.contentHint='motion';
      callStream.addTrack(newTrack);
      newTrack.enabled=!callCamOff;
      const sender=activeCall?.pc?.getSenders?.().find(s=>s.track&&s.track.kind==='video');
      if(sender) await sender.replaceTrack(newTrack);
    }
    const isRear=callFacing!=='user';
    $('callVideoPreview')?.classList.toggle('no-mirror',isRear);
    if(activeCall?.ref) activeCall.ref.push({uid:me.uid,sysType:'webrtc',callId:activeCall.callId,camFlip:true,noMirror:isRear,at:TS}).catch(()=>{});
  }catch(_){ showToast('Thiết bị chỉ có 1 camera','amber'); callFacing='user'; }
}

function cleanupCallUI(){
  stopCallRingLoop();
  if(typeof clearTabAlert==='function') clearTabAlert(true);
  clearInterval(callTimer);
  clearTimeout(callNoAnswerTimer);
  clearTimeout(incTimeoutTimer);
  if(activeCall){
    activeCall.unsub&&activeCall.unsub();
    try{ activeCall.pc&&activeCall.pc.close(); }catch(_){}
    activeCall=null;
  }
  if(callStream){ callStream.getTracks().forEach(t=>t.stop()); callStream=null; }
  callMuted=false; callCamOff=false; callFacing='user';
  if($('callMuteBtn')) $('callMuteBtn').innerHTML='<i class="fas fa-microphone"></i>';
  if($('callCamBtn')) $('callCamBtn').innerHTML='<i class="fas fa-video"></i>';
  $('callVideoPreview')?.classList.remove('no-mirror');
  $('callRemoteVideo')?.classList.remove('no-mirror');
  $('callVideoPreview')?.classList.add('hidden');
  $('callVideoStage')?.classList.add('hidden');
  if($('callRemoteVideo')) $('callRemoteVideo').srcObject=null;
  if($('callRemoteAudio')) $('callRemoteAudio').srcObject=null;
  $('callModal').classList.add('hidden');
  $('incomingCallModal')?.classList.add('hidden');
}

function endCall(){
  const cur=activeCall;
  if(cur){
    const m=Math.floor((cur.sec||0)/60), s=(cur.sec||0)%60;
    const durText=cur.connected?(m?`${m} phút ${s} giây`:`${Math.max(1,s)} giây`):'Không trả lời';
    const status=cur.connected?'ended':'rejected';
    const txt=cur.connected?`${cur.withVideo?'📹 Cuộc gọi video':'📞 Cuộc gọi thoại'} · ${durText}`:`📵 Cuộc gọi ${cur.withVideo?'video':'thoại'} nhỡ`;
    cur.ref.push({uid:me.uid,sysType:'callSignal',callId:cur.callId,kind:cur.withVideo?'video':'audio',status,durText,text:txt,at:TS}).catch(()=>{});
  }
  cleanupCallUI();
  if(cur&&cur.connected&&cur.info){
    showCallEndedOverlay({key:cur.key,info:cur.info,ref:cur.ref,withVideo:cur.withVideo},cur.sec||0);
  }
}

function showCallEndedOverlay(ctx, durSec=0){
  $('postCallOverlay')?.remove();
  const info=ctx?.info||{};
  const mm=String(Math.floor(durSec/60)).padStart(2,'0'), ss=String(durSec%60).padStart(2,'0');
  const ov=el('div','fixed inset-0 z-[138] bg-[#303134] text-white flex flex-col justify-between p-6 text-center safe-top safe-bot');
  ov.id='postCallOverlay';
  ov.style.animation='fadeIn .18s ease';

  const topRow=el('div','flex justify-end pt-1');
  const closeX=el('button','w-10 h-10 rounded-full hover:bg-white/10 flex items-center justify-center text-xl');
  closeX.type='button'; closeX.innerHTML='<i class="fas fa-times"></i>';
  closeX.onclick=()=>ov.remove();
  topRow.append(closeX);

  const center=el('div','flex flex-col items-center gap-3 my-auto');
  const av=info.isGroup?makeGroupAvatar(groups[info.gid]||{},'w-24 h-24 text-3xl'):makeAvatar(info.peerUid,'w-24 h-24 text-3xl',false);
  center.append(
    av,
    el('h3','text-2xl font-extrabold mt-2','Cuộc gọi đã kết thúc'),
    el('div','text-sm font-semibold text-gray-300 tabular-nums',`${mm}:${ss}`),
    el('div','text-sm font-semibold text-gray-200 mt-10','Bạn thấy chất lượng cuộc gọi như thế nào?')
  );

  const rateRow=el('div','flex items-center justify-center gap-10 mt-3');
  const mkRate=(ic,lbl,val)=>{
    const w=el('button','flex flex-col items-center gap-2 group'); w.type='button';
    w.innerHTML=`<span class="w-12 h-12 rounded-full bg-[#45474a] group-hover:bg-blue-600 flex items-center justify-center text-lg transition"><i class="fas ${ic}"></i></span><span class="text-xs font-semibold text-gray-200">${lbl}</span>`;
    w.onclick=()=>{
      w.querySelector('span').classList.add('!bg-blue-600');
      showToast(val==='good'?'Cảm ơn bạn! Cuộc gọi đạt chất lượng tốt.':'Đã ghi nhận góp ý chất lượng cuộc gọi.',val==='good'?'emerald':'blue');
      setTimeout(()=>ov.remove(),480);
    };
    return w;
  };
  rateRow.append(mkRate('fa-thumbs-up','Tốt','good'),mkRate('fa-thumbs-down','Không tốt','bad'));
  center.append(rateRow);

  const foot=el('p','text-[11px] text-gray-400 max-w-xs mx-auto leading-relaxed pb-2','Đánh giá của bạn giúp S-Chat Social cải thiện chất lượng cuộc gọi thoại & video tốt hơn.');
  ov.append(topRow,center,foot);
  document.body.append(ov);
}

function showCallRejectedOverlay(ctx){
  $('postCallOverlay')?.remove();
  const info=ctx?.info||{}, isVid=!!ctx?.withVideo;
  let recStream=null, mr=null, recTimer=0, chunks=[];
  const stopMedia=()=>{
    clearInterval(recTimer);
    if(mr&&mr.state==='recording'){ try{ mr.onstop=null; mr.stop(); }catch(_){} }
    if(recStream){ recStream.getTracks().forEach(t=>t.stop()); recStream=null; }
  };
  const closeOv=()=>{ stopMedia(); ov.remove(); };

  const ov=el('div','fixed inset-0 z-[138] bg-[#303134] text-white flex flex-col justify-between p-6 text-center safe-top safe-bot');
  ov.id='postCallOverlay';
  ov.style.animation='fadeIn .18s ease';

  const top=el('div','flex flex-col items-center gap-2 pt-10');
  const av=info.isGroup?makeGroupAvatar(groups[info.gid]||{},'w-24 h-24 text-3xl'):makeAvatar(info.peerUid,'w-24 h-24 text-3xl',false);
  top.append(av,el('h3','text-2xl font-extrabold mt-2',info.title||'Người dùng'),el('div','text-sm text-gray-300','Không trả lời'));

  const midSlot=el('div','flex-1 flex flex-col items-center justify-center py-4');
  const bot=el('div','grid grid-cols-3 items-start gap-4 max-w-sm w-full mx-auto pb-4');

  const mkAct=(btnCls,ic,lbl,fn)=>{
    const b=el('button','flex flex-col items-center gap-2.5 group'); b.type='button';
    b.innerHTML=`<span class="w-16 h-16 rounded-full ${btnCls} flex items-center justify-center text-2xl shadow-xl transition group-active:scale-90"><i class="fas ${ic}"></i></span><span class="text-xs font-semibold text-gray-200 leading-tight max-w-[96px]">${lbl}</span>`;
    b.onclick=fn; return b;
  };

  const cancelBtn=mkAct('bg-white text-gray-900','fa-times','Hủy',closeOv);

  const midBtn=mkAct('bg-[#1c1d1f] text-white border border-white/10',isVid?'fa-camera':'fa-microphone',isVid?'Quay tin nhắn video':'Ghi âm tin nhắn thoại',async()=>{
    if(!isVid){
      try{
        recStream=await navigator.mediaDevices.getUserMedia({audio:{echoCancellation:true,noiseSuppression:true}});
        const mime=MediaRecorder.isTypeSupported('audio/webm;codecs=opus')?'audio/webm;codecs=opus':(MediaRecorder.isTypeSupported('audio/mp4')?'audio/mp4':'');
        mr=mime?new MediaRecorder(recStream,{mimeType:mime,audioBitsPerSecond:64000}):new MediaRecorder(recStream);
        chunks=[]; let sec=0; const t0=Date.now();
        mr.ondataavailable=e=>{ if(e.data.size) chunks.push(e.data); };
        mr.start();
        midSlot.innerHTML=`<div class="px-5 py-3 rounded-2xl bg-black/35 border border-white/15 flex items-center gap-3 text-sm font-bold"><span class="w-3 h-3 rounded-full bg-rose-500 animate-pulse"></span><span id="pcRecTm">0:00</span><button type="button" id="pcRecSend" class="ml-2 px-4 py-1.5 rounded-full bg-blue-600 text-white text-xs font-bold">Gửi voice</button></div>`;
        recTimer=setInterval(()=>{
          sec=Math.floor((Date.now()-t0)/1000);
          if($('pcRecTm')) $('pcRecTm').textContent=`${Math.floor(sec/60)}:${String(sec%60).padStart(2,'0')}`;
          if(sec>=30) $('pcRecSend')?.click();
        },250);
        $('pcRecSend').onclick=()=>{
          const dur=Math.max(1,Math.round((Date.now()-t0)/1000));
          mr.onstop=()=>{
            const blob=new Blob(chunks,{type:mr.mimeType||'audio/webm'}), r=new FileReader();
            r.onload=()=>{ ctx.ref.push({uid:me.uid,audio:r.result,dur,at:TS}).then(()=>{ showToast('Đã gửi tin nhắn thoại','emerald'); closeOv(); }).catch(fail); };
            r.readAsDataURL(blob);
          };
          clearInterval(recTimer); mr.stop();
          if(recStream){ recStream.getTracks().forEach(t=>t.stop()); recStream=null; }
        };
      }catch(_){ showToast('Hãy cấp quyền Micro để ghi âm','amber'); }
      return;
    }

    try{
      recStream=await navigator.mediaDevices.getUserMedia({audio:true,video:{facingMode:'user',width:{ideal:480},height:{ideal:640},frameRate:{ideal:24}}});
      midSlot.innerHTML=`<div class="w-56 space-y-3"><video id="pcVidPrev" autoplay muted playsinline class="w-56 h-72 rounded-2xl object-cover bg-black border border-white/20 shadow-2xl" style="transform:scaleX(-1)"></video><div class="flex items-center justify-center gap-3"><span id="pcVidTm" class="text-xs font-bold px-3 py-1 rounded-full bg-rose-600">🔴 0:00</span><button type="button" id="pcVidSend" class="px-4 py-1.5 rounded-full bg-blue-600 text-white text-xs font-bold">Gửi video</button></div></div>`;
      $('pcVidPrev').srcObject=recStream;
      const mime=MediaRecorder.isTypeSupported('video/webm;codecs=vp8')?'video/webm;codecs=vp8':(MediaRecorder.isTypeSupported('video/mp4')?'video/mp4':'');
      mr=mime?new MediaRecorder(recStream,{mimeType:mime,videoBitsPerSecond:650000,audioBitsPerSecond:64000}):new MediaRecorder(recStream);
      chunks=[]; const t0=Date.now();
      mr.ondataavailable=e=>{ if(e.data.size) chunks.push(e.data); };
      mr.start(250);
      recTimer=setInterval(()=>{
        const sec=Math.floor((Date.now()-t0)/1000);
        if($('pcVidTm')) $('pcVidTm').textContent=`🔴 ${Math.floor(sec/60)}:${String(sec%60).padStart(2,'0')}`;
        if(sec>=12) $('pcVidSend')?.click();
      },250);
      $('pcVidSend').onclick=()=>{
        mr.onstop=()=>{
          const blob=new Blob(chunks,{type:mr.mimeType||'video/webm'});
          if(blob.size>3*1024*1024){ showToast('Video vượt quá 3 MB, hãy quay ngắn hơn','amber'); return; }
          const r=new FileReader();
          r.onload=()=>{ ctx.ref.push({uid:me.uid,video:r.result,fileName:`video-${Date.now()}.webm`,at:TS}).then(()=>{ showToast('Đã gửi tin nhắn video','emerald'); closeOv(); }).catch(fail); };
          r.readAsDataURL(blob);
        };
        clearInterval(recTimer); mr.stop();
        if(recStream){ recStream.getTracks().forEach(t=>t.stop()); recStream=null; }
      };
    }catch(_){
      const fi=document.createElement('input'); fi.type='file'; fi.accept='video/*'; fi.capture='user';
      fi.onchange=()=>{
        const f=fi.files[0]; if(!f)return;
        if(f.size>3*1024*1024) return showToast('Video gửi tối đa 3 MB','amber');
        const r=new FileReader(); r.onload=()=>{ ctx.ref.push({uid:me.uid,video:r.result,fileName:f.name,at:TS}).then(()=>{ showToast('Đã gửi tin nhắn video','emerald'); closeOv(); }).catch(fail); }; r.readAsDataURL(f);
      };
      fi.click();
    }
  });

  const retryBtn=mkAct('bg-[#22c55e] text-white',isVid?'fa-video':'fa-phone','Gọi lại',()=>{
    closeOv();
    startCall(ctx.key,ctx.info,isVid);
  });

  bot.append(cancelBtn,midBtn,retryBtn);
  ov.append(top,midSlot,bot);
  document.body.append(ov);
}

/* ================== GROUP MEMBERS & FRIEND-ONLY CREATION ================== */
function openGroupMembersModal(gid){
  const g=groups[gid]; if(!g)return;
  $('groupMembersModal')?.remove();
  const ov=el('div','fixed inset-0 z-[106] bg-black/80 backdrop-blur-sm flex items-center justify-center p-3');
  ov.id='groupMembersModal';
  const card=el('div','glass-card w-full max-w-md max-h-[86vh] flex flex-col overflow-hidden shadow-2xl');
  card.style.animation='popIn .18s var(--ux-spring)';

  const hd=el('div','px-4 py-3.5 border-b border-white/10 flex items-center justify-between shrink-0');
  const xB=el('button','w-8 h-8 rounded-full bg-[#242526] text-gray-300 text-sm','✕'); xB.type='button'; xB.onclick=()=>ov.remove();
  hd.append(el('span','w-8'),el('h3','font-extrabold text-base truncate',`Nhóm chat riêng tư · ${g.name||'Nhóm'}`),xB);

  const body=el('div','p-4 space-y-3 overflow-y-auto flex-1');
  const draw=()=>{
    const cg=groups[gid]||g, mems=Object.keys(cg.members||{}), isOwner=cg.owner===me.uid, reqApp=!!cg.requireApproval;
    const inviteUrl=(location.protocol==='file:'?location.href.split('#')[0]:location.origin)+`/?joinchat=${gid}`;
    body.replaceChildren();

    const top=el('div','flex items-center gap-3 p-3 rounded-2xl bg-[#242526] border border-white/10');
    top.append(makeGroupAvatar(cg,'w-12 h-12 text-lg'),(()=>{const d=el('div');d.append(el('div','font-extrabold text-sm',cg.name||'Nhóm'),el('div','text-xs text-gray-400',`🔒 Nhóm chat riêng tư · ${mems.length} thành viên`));return d;})());
    body.append(top);

    // Link mời vào nhóm chat
    const invBox=el('div','p-3 rounded-2xl bg-[#242526] border border-white/10 space-y-2');
    invBox.append(el('div','text-xs font-bold','🔗 Link mời tham gia đoạn chat'),el('div','text-[11px] text-gray-400','Chỉ người được mời hoặc có link này mới có thể vào nhóm chat.'));
    const invRow=el('div','flex gap-2');
    const cpB=el('button','flex-1 py-2 rounded-xl bg-blue-600/20 hover:bg-blue-600/30 text-blue-400 text-xs font-bold','📋 Sao chép link mời');
    cpB.type='button'; cpB.onclick=()=>{ navigator.clipboard?.writeText(inviteUrl); showToast('Đã sao chép link mời nhóm chat','emerald'); };
    invRow.append(cpB); invBox.append(invRow);

    if(isOwner){
      const tog=el('label','u433-row w-full justify-between pt-2 border-t border-white/10 text-xs');
      tog.innerHTML=`<div><div class="font-bold">Phê duyệt thành viên mới</div><div class="text-[11px] text-gray-400">${reqApp?'Bật: Quản trị viên duyệt mới được vào':'Tắt: Có link hoặc được mời là vào ngay'}</div></div><input type="checkbox" ${reqApp?'checked':''} class="u433-in"><span class="u433-sw"></span>`;
      tog.querySelector('input').onchange=async e=>{
        await root.child(`groups/${gid}/requireApproval`).set(e.target.checked||null).catch(fail);
        showToast(e.target.checked?'Đã bật duyệt thành viên mới':'Đã tắt duyệt thành viên mới');
        draw();
      };
      invBox.append(tog);
    }
    body.append(invBox);

    // Danh sách chờ duyệt (nếu bật duyệt)
    const pendEntries=Object.entries(cg.pending||{});
    if(isOwner&&pendEntries.length){
      body.append(el('div','text-xs font-bold text-amber-400 pt-1',`⏳ Yêu cầu tham gia chờ duyệt (${pendEntries.length})`));
      pendEntries.forEach(([puid])=>{
        const r=el('div','flex items-center justify-between gap-2 p-2.5 rounded-xl bg-amber-500/10 border border-amber-500/25');
        const l=el('div','flex items-center gap-2 min-w-0'); l.append(makeAvatar(puid,'w-8 h-8 text-xs',false),el('span','text-xs font-bold truncate',users[puid]?.name||'Người dùng'));
        const btns=el('div','flex gap-1.5 shrink-0');
        const ok=el('button','px-2.5 py-1 rounded-lg bg-blue-600 text-white text-xs font-bold','Duyệt');
        ok.onclick=async()=>{
          const memNm=users[puid]?.name||'Thành viên', admNm=users[me.uid]?.name||me.displayName||'Quản trị viên';
          await root.child(`groups/${gid}/members/${puid}`).set(true);
          await root.child(`groups/${gid}/pending/${puid}`).remove();
          await root.child(`groups/${gid}/messages`).push({uid:me.uid,sysType:'chatMeta',text:`${memNm} đã được ${admNm} thêm vào nhóm.`,at:TS}).catch(()=>{});
          showToast('Đã duyệt thành viên','emerald'); draw();
        };
        const no=el('button','px-2.5 py-1 rounded-lg bg-white/10 text-xs font-bold','Từ chối');
        no.onclick=async()=>{ await root.child(`groups/${gid}/pending/${puid}`).remove(); draw(); };
        btns.append(ok,no); r.append(l,btns); body.append(r);
      });
    }

    const myFriends=Object.keys(friendsMap[me.uid]||{}).filter(u=>!cg.members?.[u]&&!cg.pending?.[u]&&!isBlocked(u));
    if(myFriends.length){
      body.append(el('div','text-xs font-bold text-gray-400 pt-1','Mời bạn bè vào nhóm'));
      const addWrap=el('div','flex flex-wrap gap-1.5');
      myFriends.forEach(fid=>{
        const b=el('button','member-chip hover:border-blue-500'); b.type='button';
        b.append(makeAvatar(fid,'w-6 h-6 text-[10px]',false),el('span','',`+ ${users[fid]?.name||'Bạn bè'}`));
        b.onclick=async()=>{
          if(reqApp&&!isOwner){
            await root.child(`groups/${gid}/pending/${fid}`).set({at:TS,by:me.uid});
            showToast(`Đã gửi yêu cầu thêm ${users[fid]?.name||'bạn'} chờ quản trị viên duyệt`,'amber');
          }else{
            const memNm=users[fid]?.name||'Thành viên', admNm=users[me.uid]?.name||me.displayName||'Thành viên';
            await root.child(`groups/${gid}/members/${fid}`).set(true);
            await root.child(`groups/${gid}/messages`).push({uid:me.uid,sysType:'chatMeta',text:`${memNm} đã được ${admNm} thêm vào nhóm.`,at:TS}).catch(()=>{});
            showToast(`Đã thêm ${memNm} vào nhóm`,'emerald');
          }
          draw();
        };
        addWrap.append(b);
      });
      body.append(addWrap);
    }

    body.append(el('div','text-xs font-bold text-gray-400 pt-2',`Danh sách thành viên (${mems.length})`));
    mems.forEach(uid=>{
      const u=users[uid]||{}, isAdm=cg.owner===uid, r=el('div','flex items-center justify-between gap-2 p-2.5 rounded-xl bg-[#242526]');
      const l=el('div','flex items-center gap-2.5 min-w-0 cursor-pointer'); l.onclick=()=>{ ov.remove(); openProfilePage(uid); };
      const info=el('div','min-w-0');
      info.append(el('div','text-sm font-bold truncate',u.name||'Người dùng'),el('div','text-[11px] text-gray-400',isAdm?'👑 Quản trị viên':getPresenceInfo(uid).text));
      l.append(makeAvatar(uid,'w-10 h-10 text-sm'),info);
      const act=el('div','flex items-center gap-1.5 shrink-0');
      if(uid!==me.uid){
        const msgB=el('button','px-2.5 py-1 rounded-lg bg-blue-600 text-white text-xs font-semibold','Nhắn');
        msgB.onclick=()=>{ ov.remove(); openChat(uid); };
        act.append(msgB);
        if(isOwner){
          const rm=el('button','px-2 py-1 rounded-lg bg-red-500/20 text-red-400 text-xs font-bold','Xóa');
          rm.onclick=async()=>{
            const memNm=users[uid]?.name||'Thành viên', admNm=users[me.uid]?.name||me.displayName||'Quản trị viên';
            await root.child(`groups/${gid}/members/${uid}`).remove();
            await root.child(`groups/${gid}/messages`).push({uid:me.uid,sysType:'chatMeta',text:`${memNm} đã bị ${admNm} xóa khỏi nhóm.`,at:TS}).catch(()=>{});
            draw();
          };
          act.append(rm);
        }
      }
      r.append(l,act); body.append(r);
    });

    const leaveB=el('button','w-full py-2.5 mt-2 rounded-xl bg-red-500/15 hover:bg-red-500/25 text-red-400 font-bold text-xs border border-red-500/30','Rời khỏi nhóm chat');
    leaveB.onclick=async()=>{
      if(await webConfirm('Bạn chắc chắn muốn rời nhóm chat này?','Rời nhóm',true)){
        const myNm=users[me.uid]?.name||me.displayName||'Thành viên';
        await root.child(`groups/${gid}/messages`).push({uid:me.uid,sysType:'chatMeta',text:`${myNm} đã rời khỏi nhóm.`,at:TS}).catch(()=>{});
        await root.child(`groups/${gid}/members/${me.uid}`).remove();
        ov.remove(); boxes['g:'+gid]?.close();
        if(viewMode==='messages') openMessagesPage();
        showToast('Đã rời nhóm chat');
      }
    };
    body.append(leaveB);
  };
  draw();
  window._refreshGroupMembersModal=()=>{ if($('groupMembersModal')) draw(); };
  card.append(hd,body); ov.append(card);
  const closeGm=()=>{ window._refreshGroupMembersModal=null; ov.remove(); };
  xB.onclick=closeGm;
  ov.onclick=e=>{ if(e.target===ov)closeGm(); };
  document.body.append(ov);
}

function renderForwardList(){
  const list=$('forwardList'), kw=$('forwardSearch').value.trim().toLowerCase(); list.replaceChildren();
  const hlName = name => {
    const idx=name.toLowerCase().indexOf(kw);
    if(!kw||idx<0) return el('span','text-sm',name);
    const sp=el('span','text-sm'); sp.append(name.slice(0,idx),el('mark','bg-blue-500/30 text-blue-200 rounded px-0.5',name.slice(idx,idx+kw.length)),name.slice(idx+kw.length));
    return sp;
  };
  Object.keys(users).filter(uid=>uid!==me.uid&&!isBlocked(uid)).forEach(uid=>{
    const name=users[uid].name||'Người dùng'; if(kw&&!name.toLowerCase().includes(kw))return;
    const row=el('button','w-full flex items-center gap-3 p-2 rounded-xl hover:bg-white/5 text-left');
    row.append(makeAvatar(uid,'w-8 h-8 text-xs'),hlName(name));
    row.onclick=async()=>{ await root.child('chats/'+roomOf(uid)).push({uid:me.uid,text:forwardPayload.text||null,img:forwardPayload.img||null,at:TS,forwarded:true}); closeModal('forwardModal'); showToast('Đã chuyển tiếp','emerald'); };
    list.append(row);
  });
  Object.entries(groups).forEach(([gid,g])=>{
    if(!g.members||!g.members[me.uid])return; const name=g.name||'Nhóm'; if(kw&&!name.toLowerCase().includes(kw))return;
    const row=el('button','w-full flex items-center gap-3 p-2 rounded-xl hover:bg-white/5 text-left');
    row.append(makeGroupAvatar(g,'w-8 h-8 text-xs'),hlName(name));
    row.onclick=async()=>{ await root.child('groups/'+gid+'/messages').push({uid:me.uid,text:forwardPayload.text||null,img:forwardPayload.img||null,at:TS,forwarded:true}); closeModal('forwardModal'); showToast('Đã chuyển tiếp','emerald'); };
    list.append(row);
  });
}
$('forwardSearch').oninput=renderForwardList;
function openForwardModal(m){ forwardPayload=m; $('forwardSearch').value=''; renderForwardList(); $('forwardModal').classList.remove('hidden'); }

function openGroupModal(){ groupSelected=new Set(); pendingGroupAvatar=''; $('groupName').value=''; $('groupAvatarPreview').textContent='G'; renderGroupMemberPicker(); $('groupModal').classList.remove('hidden'); }
function renderGroupMemberPicker(){
  const wrap=$('groupMembers'); wrap.replaceChildren();
  const myFriends=friendsMap[me.uid]||{};
  const friendUids=Object.keys(users).filter(uid=>uid!==me.uid&&!isBlocked(uid)&&!!myFriends[uid]);
  if(!friendUids.length){
    wrap.append(el('div','text-xs text-amber-400 py-3 leading-relaxed','⚠️ Bạn chỉ có thể tạo nhóm với bạn bè. Hãy kết bạn trước rồi tạo nhóm nhé!'));
  }
  friendUids.forEach(uid=>{
    const u=users[uid], chip=el('button',`member-chip ${groupSelected.has(uid)?'selected':''}`); chip.type='button';
    chip.append(makeAvatar(uid,'w-6 h-6 text-xs'),el('span','',u.name||'User'));
    chip.onclick=()=>{ if(groupSelected.has(uid))groupSelected.delete(uid); else groupSelected.add(uid); renderGroupMemberPicker(); };
    wrap.append(chip);
  });
  $('groupMemberCount').textContent=groupSelected.size;
}
$('groupAvatarFile').onchange=e=>{ const f=e.target.files[0]; if(!f)return; e.target.value=''; openAvatarCropModal(f,dataUrl=>{ pendingGroupAvatar=dataUrl; const i=el('img','w-14 h-14 rounded-full object-cover'); i.src=dataUrl; $('groupAvatarPreview').replaceChildren(i); }); };
$('groupForm').onsubmit=async e=>{
  e.preventDefault(); const name=$('groupName').value.trim(); if(!name)return showToast('Nhập tên nhóm','red');
  const myFriends=friendsMap[me.uid]||{};
  const valid=[...groupSelected].filter(uid=>!!myFriends[uid]);
  if(valid.length<1)return showToast('Chỉ được chọn bạn bè vào nhóm (ít nhất 1 người)','red');
  const members={}; members[me.uid]=true; valid.forEach(uid=>members[uid]=true);
  try{ const ref=root.child('groups').push(); await ref.set({name,avatar:pendingGroupAvatar||'',owner:me.uid,members,at:TS}); closeModal('groupModal'); showToast('Đã tạo nhóm','emerald'); setTimeout(()=>openGroupChat(ref.key),300); }catch(err){ fail(err); }
};

function openPeek(it,key){
  $('peekAv').replaceChildren(it.type==='dm'?makeAvatar(it.id,'w-9 h-9 text-xs'):makeGroupAvatar(groups[it.id],'w-9 h-9 text-xs'));
  $('peekName').textContent=it.name;
  const msgWrap=$('peekMsgs'); msgWrap.replaceChildren(el('div','text-gray-400','Đang tải...'));
  const ref=it.type==='dm'?root.child('chats/'+roomOf(it.id)):root.child('groups/'+it.id+'/messages');
  const rk=it.type==='dm'?roomOf(it.id):'g_'+it.id;
  ref.limitToLast(8).once('value',s=>{
    const myHidden=users[me.uid]?.hiddenMsgs||{}, clearedAt=users[me.uid]?.clearedAt?.[rk]||0;
    const vals=Object.entries(s.val()||{}).filter(([mid,m])=>!myHidden[mid]&&m.sysType!=='webrtc'&&(!clearedAt||!m.at||m.at>clearedAt)).map(([,m])=>m).slice(-4);
    msgWrap.replaceChildren();
    if(!vals.length) msgWrap.append(el('div','text-gray-400','Chưa có tin nhắn.'));
    else vals.forEach(m=>{ const txt=m.recalled?'Tin nhắn đã thu hồi':(m.text||(m.img?'[Ảnh]':'')); const d=el('div',`px-2.5 py-1.5 rounded-xl max-w-[85%] ${m.uid===me.uid?'ml-auto bg-blue-600 text-white':'bg-[#242526] text-gray-200'}`,txt); msgWrap.append(d); });
  });
  $('peekOpenBtn').onclick=()=>{ closePeek(); it.type==='dm'?openChat(it.id):openGroupChat(it.id); };
  $('peekPinBtn').textContent=metaOf(key).pinned?'Bỏ ghim':'Ghim';
  $('peekPinBtn').onclick=()=>{ metaOf(key).pinned=!metaOf(key).pinned; saveMeta(); renderFriends(); closePeek(); };
  $('peekBackdrop').classList.remove('hidden');
}
function closePeek(){ $('peekBackdrop').classList.add('hidden'); }

function openChatPeek358(c, fromEl){
  $('chatPeek358')?.remove();
  const ov=el('div','u358-ov'); ov.id='chatPeek358';
  const bd=el('div','u358-bd');
  const cd=el('div','u358-cd'); cd.setAttribute('role','button'); cd.tabIndex=0;
  const ch=el('div','u358-ch');
  ch.append(c.type==='dm'?makeAvatar(c.id,'w-8 h-8 text-xs',true):makeGroupAvatar(groups[c.id],'w-8 h-8 text-xs'),el('b','',c.name));
  const th=el('div','u358-th');
  th.append(el('span','','Đang tải tin nhắn...'));
  cd.append(ch,th);

  const mn=el('div','u358-mn'); mn.setAttribute('role','menu');
  const m=metaOf(c.key), isUn=isConvUnread(c.key,c.rk), isPin=!!m.pinned, isMuted=!!m.muted;
  const closePeek358=()=>{
    window._u358Move=null; window._u358Release=null;
    document.removeEventListener('keydown',onEsc);
    ov.remove();
  };
  const onEsc=e=>{ if(e.key==='Escape'){ e.preventDefault(); closePeek358(); } };
  document.addEventListener('keydown',onEsc);

  const openTarget=()=>{
    closePeek358();
    msgPageKey=c.key;
    if(typeof setRoute==='function') setRoute(`/messages/${c.key}/`);
    renderMessagesPage();
  };
  cd.onclick=openTarget;
  bd.onclick=closePeek358;

  const ACT=[
    {lbl:'Trả lời',d:'M3 9l5-5v3c6 0 9 3 9 9-2-3-5-4-9-4v3z',fn:openTarget},
    {lbl:isPin?'Bỏ ghim':'Ghim lên đầu',d:'M12.5 2.5l5 5-2.5 1-3 3 .5 3.5-1.5 1.5-7-7L5.5 7l3.5.5 3-3zM6.5 13.5 2.5 17.5',fn:()=>{
      m.pinned=!isPin; saveMeta(); closePeek358(); renderFriends(); renderMessagesPage();
      showToast(m.pinned?`Đã ghim "${c.name}"`:`Đã bỏ ghim "${c.name}"`,'amber');
    }},
    {lbl:isUn?'Đánh dấu đã đọc':'Đánh dấu chưa đọc',d:'M3 10l4 4 10-10',fn:()=>{
      if(isUn) markRead(c.key,c.type==='group'?{type:'group',gid:c.id}:{type:'dm',uid:c.id});
      else{ m.unread=1; saveMeta(); updateChatBadges(); renderFriends(); }
      closePeek358(); renderMessagesPage();
    }},
    {lbl:isMuted?'Bật thông báo':'Tắt thông báo',d:'M10 2.5a4.5 4.5 0 0 0-4.5 4.5v3.2L4 13h12l-1.5-2.8V7A4.5 4.5 0 0 0 10 2.5zm-2 12.5a2 2 0 0 0 4 0',fn:()=>{
      m.muted=!isMuted; saveMeta(); closePeek358(); renderFriends(); renderMessagesPage();
      showToast(m.muted?'Đã tắt thông báo':'Đã bật thông báo','blue');
    }},
    {lbl:'Xóa đoạn chat',del:true,d:'M4 6h12M8 6V4h4v2M6 6l1 11h6l1-11',fn:async()=>{
      closePeek358();
      if(await webConfirm('Lịch sử đoạn chat này sẽ bị xóa ở phía bạn.','Xóa',true)){
        await root.child(`users/${me.uid}/clearedAt/${c.rk}`).set(TS);
        ((users[me.uid]||(users[me.uid]={})).clearedAt||(users[me.uid].clearedAt={}))[c.rk]=Date.now();
        delete lastRoomMsgs[c.rk];
        if(msgPageKey===c.key) msgPageKey=null;
        renderFriends(); renderMessagesPage(); updateChatBadges(); showToast('Đã xóa đoạn chat ở phía bạn','emerald');
      }
    }}
  ];

  const actBtns=ACT.map(a=>{
    const b=el('button',`u358-ac ${a.del?'del':''}`); b.type='button'; b.setAttribute('role','menuitem');
    b.innerHTML=`<span></span><svg viewBox="0 0 20 20" aria-hidden="true"><path d="${a.d}"/></svg>`;
    b.querySelector('span').textContent=a.lbl;
    b.onclick=e=>{ e.stopPropagation(); a.fn(); };
    mn.append(b); return b;
  });

  ov.append(bd,cd,mn);
  document.body.append(ov);

  if(fromEl&&cd.animate&&!window.matchMedia('(prefers-reduced-motion:reduce)').matches){
    const r=fromEl.getBoundingClientRect(), cr=cd.getBoundingClientRect();
    if(cr.width&&cr.height){
      cd.animate([
        {transform:`translate(${r.left-cr.left}px,${r.top-cr.top}px) scale(${r.width/cr.width},${r.height/cr.height})`,opacity:.55},
        {transform:'none',opacity:1}
      ],{duration:420,easing:'cubic-bezier(.3,1.3,.5,1)'});
    }
  }

  window._u358Move=(cx,cy)=>{
    actBtns.forEach(b=>{
      const r=b.getBoundingClientRect();
      b.classList.toggle('hl',cx>=r.left&&cx<=r.right&&cy>=r.top&&cy<=r.bottom);
    });
  };
  window._u358Release=()=>{
    const hit=actBtns.findIndex(b=>b.classList.contains('hl'));
    if(hit>=0) ACT[hit].fn();
  };

  const ref=c.type==='dm'?root.child('chats/'+c.rk):root.child('groups/'+c.id+'/messages');
  ref.limitToLast(10).once('value',s=>{
    if(!$('chatPeek358')) return;
    const myHidden=users[me.uid]?.hiddenMsgs||{}, clearedAt=users[me.uid]?.clearedAt?.[c.rk]||0;
    const vals=Object.entries(s.val()||{})
      .filter(([mid,msg])=>msg&&!myHidden[mid]&&msg.sysType!=='webrtc'&&msg.sysType!=='chatMeta'&&msg.sysType!=='callSignal'&&(!clearedAt||!msg.at||msg.at>clearedAt))
      .map(([,msg])=>msg).slice(-4);
    th.replaceChildren();
    if(!vals.length){ th.append(el('span','','Chưa có tin nhắn.')); return; }
    vals.forEach(msg=>{
      const txt=msg.recalled?'Tin nhắn đã thu hồi':(msg.sysType==='poll'?('📊 '+(msg.poll?.title||'Thăm dò ý kiến')):(msg.location?'📍 Vị trí':(msg.event?('📅 '+(msg.event.title||'Sự kiện')):(msg.sharedLcRoom?('🎙️ Mời vào phòng: '+(msg.sharedLcRoom.name||'LitChat')):(msg.text||(msg.img?'🖼️ [Hình ảnh]':(msg.video?'🎬 [Video]':(msg.audio?'🎙️ [Tin nhắn thoại]':(msg.file?'📎 [Tệp đính kèm]':'Tin nhắn')))))))));
      th.append(el('span',msg.uid===me.uid?'is-me':'',txt));
    });
  });
}

/* ================== FULL-SCREEN MESSENGER (/messages/) ================== */
window._fullChatBox=null;
let msgPageKey=null, msgPageFilter='all', msgPageInfoOpen=innerWidth>=1024, _msgStripOrder=[], msgMobTab='chats', _msgMobPeopleTab='online', _msgMenuSub='main';

function refreshSharedLcRoomCards(){
  document.querySelectorAll('[data-lc-card-rid]').forEach(card=>{
    const rid=card.dataset.lcCardRid; if(!rid)return;
    const live=(typeof lcRooms!=='undefined'&&lcRooms[rid])||null;
    const online=!!(live&&typeof isLcRoomOnline==='function'&&isLcRoomOnline(live));
    const memCnt=live?Object.keys(live.members||{}).length:0;
    const st=card.querySelector('.lc-card-st'), cnt=card.querySelector('.lc-card-cnt'), nm=card.querySelector('.lc-card-name');
    if(st){
      st.className=`lc-card-st text-[10px] px-2 py-0.5 rounded-full font-extrabold shrink-0 ${online?'bg-emerald-500/20 text-emerald-400':'bg-zinc-500/25 text-gray-400'}`;
      st.textContent=online?'● Đang mở':'⚫ Vắng';
    }
    if(cnt) cnt.textContent=card.classList.contains('w-[205px]')?`👤 ${memCnt} · ${rid.slice(-8)}`:`👤 ${memCnt} · ID: ${rid.slice(-8)}`;
    if(nm&&live&&live.name) nm.textContent=(live.pass?'🔒 ':'')+live.name;
  });
}

function syncMobileMsgViewport(){
  const lay=$('messagesLayout');
  if(!lay||viewMode!=='messages'||innerWidth>=768){
    document.documentElement.style.removeProperty('--vv-h');
    document.documentElement.style.removeProperty('--vv-top');
    return;
  }
  const vv=window.visualViewport;
  if(vv){
    document.documentElement.style.setProperty('--vv-top',vv.offsetTop+'px');
    document.documentElement.style.setProperty('--vv-h',vv.height+'px');
    lay.style.setProperty('top',vv.offsetTop+'px','important');
    lay.style.setProperty('height',vv.height+'px','important');
    const box=window._fullChatBox;
    if(box&&box.msgs&&vv.height<innerHeight*0.85){
      requestAnimationFrame(()=>{ box.msgs.scrollTop=box.msgs.scrollHeight; });
    }
  }
}
if(window.visualViewport){
  window.visualViewport.addEventListener('resize',syncMobileMsgViewport);
  window.visualViewport.addEventListener('scroll',syncMobileMsgViewport);
}
document.addEventListener('focusin',e=>{
  if(viewMode==='messages'&&innerWidth<768&&e.target?.closest?.('#messagesLayout')){
    setTimeout(syncMobileMsgViewport,80);
    setTimeout(syncMobileMsgViewport,300);
  }
});
document.addEventListener('focusout',e=>{
  if(viewMode==='messages'&&innerWidth<768&&e.target?.closest?.('#messagesLayout')){
    setTimeout(syncMobileMsgViewport,120);
  }
});

function syncMessagesLayoutChrome(){
  const lay=$('messagesLayout'); if(!lay||viewMode!=='messages')return;
  $('mobileBottomNav')?.classList.add('hidden');
  if(innerWidth<768){
    document.documentElement.classList.add('msg-mob-lock');
    $('appHeader')?.classList.add('hidden');
    lay.className='fixed inset-0 z-30 w-full bg-[#18191B] m-0 overflow-hidden msg-mob-shell';
    syncMobileMsgViewport();
  }else{
    document.documentElement.classList.remove('msg-mob-lock');
    lay.style.top=''; lay.style.height='';
    $('appHeader')?.classList.remove('hidden');
    lay.className='w-full max-w-7xl mx-auto px-4 py-3 h-[calc(100dvh-58px)]';
  }
}

let _lastChatW=innerWidth, _chatResizeT=0;
window.addEventListener('resize',()=>{
  clearTimeout(_chatResizeT);
  _chatResizeT=setTimeout(()=>{
    const wasMob=_lastChatW<768, isMob=innerWidth<768;
    _lastChatW=innerWidth;
    if(isMob) Object.values(boxes).forEach(b=>b.close());
    else if(innerWidth<1100){ const ks=Object.keys(boxes); while(ks.length>1) boxes[ks.shift()]?.close(); }
    if(viewMode==='messages'){
      syncMessagesLayoutChrome();
      if(wasMob!==isMob){
        if(!isMob&&msgPageInfoOpen&&innerWidth<1024) msgPageInfoOpen=false;
        renderMessagesPage();
      }
    }
  },100);
});

function openMessagesPage(initialKey=null){
  hideAllViews(); viewMode='messages';
  if($('appScreen')) $('appScreen').className='w-full min-w-0 pb-0';
  $('messagesLayout').classList.remove('hidden');
  syncMessagesLayoutChrome();
  $('navMessages')?.classList.add('text-blue-400');
  moveRail(9);
  _msgStripOrder=[]; msgMobTab='chats'; _msgMenuSub='main';
  msgPageKey=initialKey;
  if(innerWidth<1024&&msgPageInfoOpen&&!initialKey) msgPageInfoOpen=false;
  if(typeof setRoute==='function') setRoute(msgPageKey?`/messages/${msgPageKey}/`:'/messages/');
  renderMessagesPage();
}

function renderMessagesPage(){
  if(!me||viewMode!=='messages')return;
  const shell=$('messagesShell'); if(!shell)return;
  if(window._fullChatBox){ window._fullChatBox.close(); window._fullChatBox=null; }
  shell.replaceChildren();
  if((typeof _usersLoaded!=='undefined'&&!_usersLoaded)&&!users[me.uid]){
    shell.append(el('div','col-span-full flex-1 flex items-center justify-center text-xs text-gray-400 p-8','Đang tải đoạn chat...'));
    return;
  }

  const allConvs=[], convs=[];
  Object.keys(users).forEach(uid=>{
    if(uid===me.uid) return;
    const vis=getVisibleLastMsg(roomOf(uid));
    if(isBlocked(uid)&&!vis&&msgPageKey!=='u:'+uid) return;
    const item={type:'dm',id:uid,key:'u:'+uid,rk:roomOf(uid),name:users[uid].name||'Người dùng'};
    if(!isBlocked(uid)||vis||msgPageKey==='u:'+uid) allConvs.push(item);
    if(shouldShowInChatList(uid,msgPageKey)) convs.push(item);
  });
  Object.entries(groups).forEach(([gid,g])=>{
    if(g.members&&g.members[me.uid]){
      const item={type:'group',id:gid,key:'g:'+gid,rk:'g_'+gid,name:g.name||'Nhóm'};
      allConvs.push(item);
      const gClear=users[me.uid]?.clearedAt?.['g_'+gid]||0;
      if(!gClear||getVisibleLastMsg('g_'+gid)||msgPageKey==='g:'+gid) convs.push(item);
    }
  });
  convs.sort((a,b)=>{
    const pa=a.type==='group'?getGroupPendCount(a.id):0, pb=b.type==='group'?getGroupPendCount(b.id):0;
    if((pb>0)!==(pa>0)) return pb>0?1:-1;
    const pina=metaOf(a.key).pinned?1:0, pinb=metaOf(b.key).pinned?1:0;
    if(pinb!==pina) return pinb-pina;
    return (getVisibleLastMsg(b.rk)?.at||0)-(getVisibleLastMsg(a.rk)?.at||0);
  });
  if(!msgPageKey&&convs.length&&innerWidth>=768) msgPageKey=convs[0].key;
  const activeConv=allConvs.find(c=>c.key===msgPageKey)||null;

  // 1. LEFT SIDEBAR
  const leftCol=el('aside',`relative md:col-span-4 lg:col-span-3 border-r border-white/10 flex flex-col min-h-0 h-full bg-[#18191B] ${activeConv?'hidden md:flex':'flex'}`);
  const lHead=el('div','p-3.5 pb-2 space-y-2.5 shrink-0');
  const lTop=el('div','flex items-center justify-between gap-2');
  const lTitleWrap=el('div','flex items-center gap-2 min-w-0');
  const mobBackHome=el('button','md:hidden w-9 h-9 rounded-full bg-[#242526] hover:bg-white/10 flex items-center justify-center text-sm shrink-0');
  mobBackHome.type='button'; mobBackHome.title='Quay lại S-Chat'; mobBackHome.innerHTML='<i class="fas fa-arrow-left"></i>';
  mobBackHome.onclick=()=>goHome('all');
  const titleH2=el('h2','font-black text-xl tracking-tight flex items-center gap-1.5 truncate');
  titleH2.innerHTML='<span class="md:hidden text-blue-500">S-Chat</span><span class="md:hidden text-xs font-bold text-gray-400">· Tin nhắn</span><span class="hidden md:inline">Đoạn chat</span>';
  lTitleWrap.append(mobBackHome,titleH2);

  const lRightActs=el('div','flex items-center gap-1.5 shrink-0');
  const mkGrpB=el('button','w-9 h-9 md:w-auto md:h-auto md:px-2.5 md:py-1 rounded-full bg-[#242526] md:bg-blue-600/20 text-gray-200 md:text-blue-400 text-xs font-bold flex items-center justify-center gap-1');
  mkGrpB.innerHTML='<i class="fas fa-edit text-sm md:hidden"></i><span class="hidden md:inline">+ Nhóm</span>';
  mkGrpB.title='Tạo nhóm chat'; mkGrpB.onclick=openGroupModal;
  const goFbB=el('button','md:hidden px-3 py-1.5 rounded-full bg-blue-600/15 text-blue-400 text-xs font-bold flex items-center gap-1.5');
  goFbB.type='button'; goFbB.innerHTML='<i class="fas fa-home"></i><span>Bảng tin</span>';
  goFbB.onclick=()=>goHome('all');
  lRightActs.append(mkGrpB,goFbB);
  lTop.append(lTitleWrap,lRightActs);

  const lSearchWrap=el('div','schat-search-wrap');
  const lSearchIc=el('i','fas fa-search');
  const lSearch=el('input','schat-search-in');
  lSearch.placeholder='Tìm kiếm đoạn chat hoặc bạn bè...';
  lSearchWrap.append(lSearchIc,lSearch);

  // Hàng Avatar bạn bè ngẫu nhiên + vòng tròn xanh sáng khi có Story
  const makeStripNote=(text,empty=false)=>{
    const w=el('span','msg-strip-note');
    w.append(el('span',`msg-strip-note-pill ${empty?'is-empty':''}`,text),el('span','msg-strip-note-d1'),el('span','msg-strip-note-d2'));
    return w;
  };
  const strip=el('div','flex items-start gap-3 overflow-x-auto no-scrollbar pt-7 pb-1.5 px-1');
  const myStBtn=el('button','shrink-0 w-16 flex flex-col items-center gap-1.5 relative text-center'); myStBtn.type='button';
  const activeNoteOf=u=>(u?.note&&u.note.text&&(!u.note.at||Date.now()-u.note.at<86400000))?u.note:null;
  const myActiveNote=activeNoteOf(users[me.uid]);
  const myAvBox=el('div','relative inline-flex');
  myAvBox.append(
    makeStripNote(myActiveNote?myActiveNote.text:'Ghi chú...',!myActiveNote),
    makeAvatar(me.uid,'w-14 h-14 text-lg',false),
    el('span','absolute -bottom-0.5 -right-0.5 w-5 h-5 rounded-full bg-blue-600 border-2 border-[#18191B] text-white text-[11px] font-bold flex items-center justify-center','+')
  );
  myStBtn.append(myAvBox,el('span','text-[11px] font-medium text-gray-400 truncate w-full',myActiveNote?'Ghi chú của bạn':'Thêm ghi chú'));
  myStBtn.onclick=()=>openNoteModal();
  strip.append(myStBtn);

  const candUids=Object.keys(users).filter(u=>u!==me.uid&&!isBlocked(u));
  if(!_msgStripOrder.length){
    const arr=[...candUids];
    for(let i=arr.length-1;i>0;i--){ const j=Math.floor(Math.random()*(i+1)); [arr[i],arr[j]]=[arr[j],arr[i]]; }
    _msgStripOrder=arr;
  }
  const stripUids=[...new Set([..._msgStripOrder,...candUids])].filter(u=>users[u]&&!isBlocked(u));
  stripUids.sort((a,b)=>{
    const sa=typeof getUserActiveStories==='function'&&getUserActiveStories(a).some(([id])=>!isStoryViewed(id))?1:0;
    const sb=typeof getUserActiveStories==='function'&&getUserActiveStories(b).some(([id])=>!isStoryViewed(id))?1:0;
    if(sb!==sa) return sb-sa;
    const na=activeNoteOf(users[a])?1:0, nb=activeNoteOf(users[b])?1:0;
    if(nb!==na) return nb-na;
    return (isUserOnline(b)?1:0)-(isUserOnline(a)?1:0);
  });
  stripUids.slice(0,18).forEach(uid=>{
    const u=users[uid]||{}, noteObj=activeNoteOf(u), stList=typeof getUserActiveStories==='function'?getUserActiveStories(uid):[];
    const hasSt=stList.length>0, hasUnseen=stList.some(([id])=>!isStoryViewed(id)), isOn=isUserOnline(uid);
    const item=el('button','shrink-0 w-16 flex flex-col items-center gap-1.5 relative text-center'); item.type='button';
    const avWrap=el('div','relative inline-flex');
    if(noteObj) avWrap.append(makeStripNote(noteObj.text,false));
    const avCore=makeAvatar(uid,'w-14 h-14 text-lg',false);
    if(hasSt){
      const ring=el('div',`msg-story-ring ${hasUnseen?'':'seen'} inline-flex`);
      const pad=el('div','rounded-full p-[2px] bg-[#18191B] inline-flex'); pad.append(avCore); ring.append(pad);
      avWrap.append(ring);
    }else avWrap.append(avCore);
    if(isOn){
      avWrap.append(el('span','online-dot !w-3.5 !h-3.5'));
    }else if(u.presence?.lastSeen){
      const mins=Math.max(1,Math.floor((Date.now()-u.presence.lastSeen)/60000));
      if(mins<60) avWrap.append(el('span','absolute -bottom-0.5 right-0 px-1.5 py-0.5 rounded-full bg-emerald-950 text-emerald-300 border border-emerald-500/40 text-[9px] font-bold leading-none',`${mins} phút`));
    }
    item.append(avWrap,el('span','text-[11px] font-semibold truncate w-full',u.name||'Người dùng'));
    item.onclick=()=>{
      if(noteObj) openFriendNoteSheet(uid,noteObj,hasSt);
      else if(hasSt) openUserStories(uid);
      else{ msgPageKey='u:'+uid; if(typeof setRoute==='function')setRoute(`/messages/u:${uid}/`); renderMessagesPage(); }
    };
    strip.append(item);
  });

  const lTabs=el('div','flex gap-1.5 text-xs font-bold');
  [['all','Tất cả'],['unread','Chưa đọc'],['group','Nhóm']].forEach(([v,lb])=>{
    const b=el('button',`px-3 py-1 rounded-full ${msgPageFilter===v?'bg-blue-600/25 text-blue-400':'bg-[#242526] text-gray-300'}`,lb);
    b.onclick=()=>{ msgPageFilter=v; renderMessagesPage(); };
    lTabs.append(b);
  });
  const offBar=el('div',`msg-off-bar ${isNetOnline?'hidden':''} flex items-center justify-center gap-2 py-1 text-xs font-semibold text-gray-300`);
  offBar.innerHTML=WIFI_SLASH_SVG+'<span>Không có kết nối Internet</span>';
  lHead.append(lTop,lSearchWrap,offBar,strip,lTabs);

  const lList=el('div','p-2 pb-24 md:pb-2 space-y-1 overflow-y-auto flex-1');
  const drawConvs=()=>{
    lList.replaceChildren();
    const kw=lSearch.value.trim().toLowerCase();
    const source=kw?allConvs:convs;
    const list=source.filter(c=>{
      if(!kw&&metaOf(c.key).archived)return false;
      if(kw&&!c.name.toLowerCase().includes(kw))return false;
      const isNew=isConvUnread(c.key,c.rk);
      if(msgPageFilter==='unread'&&!isNew)return false;
      if(msgPageFilter==='group'&&c.type!=='group')return false;
      return true;
    });
    if(!list.length) lList.append(el('div','text-xs text-gray-400 text-center py-8','Không có đoạn chat nào.'));
    list.forEach(c=>{
      const rk=c.type==='dm'?roomOf(c.id):'g_'+c.id, meta=metaOf(c.key);
      const on=c.key===msgPageKey, isNew=isConvUnread(c.key,rk), pendCnt=c.type==='group'?getGroupPendCount(c.id):0;
      const typTxt=getTypingTextForRoom(rk,c.type==='group'), snip=getLastMsgSnippet(rk,c.type==='group');
      const subTxt=typTxt?`✍️ ${typTxt}`:(pendCnt?`🔔 Có ${pendCnt} yêu cầu tham gia nhóm mới`:(snip?`${snip.text}${snip.time?' · '+snip.time:''}`:(c.type==='dm'?getPresenceInfo(c.id).text:`${Object.keys(groups[c.id]?.members||{}).length} thành viên`)));
      const rowCls=on?'bg-blue-600/15':(pendCnt?'bg-amber-500/15 border border-amber-500/35 hover:bg-amber-500/20':'hover:bg-white/5');
      const row=el('button',`u358-row w-full flex items-center justify-between gap-2.5 p-2.5 rounded-xl text-left ${rowCls}`);
      const l=el('div','flex items-center gap-3 min-w-0 flex-1');
      l.append(c.type==='dm'?makeAvatar(c.id,'w-12 h-12 text-base'):makeGroupAvatar(groups[c.id],'w-12 h-12 text-base'));
      const info=el('div','min-w-0 flex-1');
      info.append(el('div','font-bold text-sm truncate',c.name),el('div',`text-xs truncate ${typTxt?'text-blue-400 font-bold':(pendCnt?'text-amber-300 font-bold':(isNew?'text-blue-400 font-bold':'text-gray-400'))}`,subTxt));
      l.append(info); row.append(l);
      const rIcons=el('div','flex items-center gap-1.5 shrink-0');
      if(meta.muted) rIcons.append(el('span','text-[11px] text-gray-500','🔕'));
      if(meta.pinned) rIcons.append(el('span','text-[11px] text-amber-400','📌'));
      if(pendCnt) rIcons.append(el('span','px-1.5 py-0.5 rounded-full bg-amber-500 text-black text-[10px] font-extrabold',String(pendCnt)));
      else if(isNew) rIcons.append(el('span','w-2.5 h-2.5 rounded-full bg-blue-500'));
      row.append(rIcons);

      let holdT=0, sx=0, sy=0, opened=false, skipClick=false;
      row.addEventListener('pointerdown',e=>{
        if(e.button!==0&&e.pointerType==='mouse') return;
        sx=e.clientX; sy=e.clientY; opened=false; skipClick=false;
        row.classList.add('is-press');
        clearTimeout(holdT);
        holdT=setTimeout(()=>{
          opened=true; skipClick=true;
          row.classList.remove('is-press');
          navigator.vibrate?.(12);
          openChatPeek358(c,row);
        },460);
      });
      row.addEventListener('pointermove',e=>{
        if(!opened){
          if(Math.hypot(e.clientX-sx,e.clientY-sy)>8){ clearTimeout(holdT); row.classList.remove('is-press'); }
          return;
        }
        window._u358Move?.(e.clientX,e.clientY);
      });
      row.addEventListener('touchmove',e=>{ if(opened&&e.cancelable) e.preventDefault(); },{passive:false});
      const endHold=()=>{
        clearTimeout(holdT); row.classList.remove('is-press');
        if(opened){ opened=false; window._u358Release?.(); }
      };
      row.addEventListener('pointerup',endHold);
      row.addEventListener('pointercancel',endHold);
      row.oncontextmenu=e=>{ e.preventDefault(); };
      row.onclick=()=>{ if(skipClick){ skipClick=false; return; } msgPageKey=c.key; if(typeof setRoute==='function')setRoute(`/messages/${c.key}/`); renderMessagesPage(); };
      lList.append(row);
    });
  };
  lSearch.oninput=drawConvs;
  window._refreshMsgListSnippets=()=>{ if(viewMode==='messages'&&!activeConv&&msgMobTab==='chats') drawConvs(); else if(viewMode==='messages'&&innerWidth>=768) drawConvs(); };
  const chatBadgeCnt=(()=>{ let c=0; Object.keys(users).forEach(u=>{if(u!==me.uid&&!isBlocked(u)&&isConvUnread('u:'+u,roomOf(u)))c++;}); Object.entries(groups).forEach(([gId,g])=>{if(g.members?.[me.uid]&&(isConvUnread('g:'+gId,'g_'+gId)||getGroupPendCount(gId)>0))c++;}); return c; })();
  const reqBadgeCnt=Object.keys(friendReqs||{}).length;
  const notifBadgeCnt=typeof getNotifItems==='function'?getNotifItems().filter(x=>!notifRead[x.id]).length:0;

  if(innerWidth<768&&!activeConv&&msgMobTab==='people'){
    titleH2.innerHTML='<span class="text-xl font-extrabold">Mọi người</span>';
    lSearchWrap.classList.add('hidden'); strip.classList.add('hidden'); lTabs.classList.add('hidden');
    lList.className='p-3 pb-24 space-y-3 overflow-y-auto flex-1'; lList.replaceChildren();
    if(typeof buildPeopleHubBody==='function') buildPeopleHubBody(lList,_msgMobPeopleTab,t=>{_msgMobPeopleTab=t;renderMessagesPage();},uid=>{msgPageKey='u:'+uid;renderMessagesPage();});
  }else if(innerWidth<768&&!activeConv&&msgMobTab==='notifs'){
    titleH2.innerHTML='<span class="text-xl font-extrabold">Thông báo</span>';
    lSearchWrap.classList.add('hidden'); strip.classList.add('hidden'); lTabs.classList.add('hidden');
    const rdAll=el('button','text-xs font-bold text-blue-400 px-2 py-1','Đọc hết');
    rdAll.onclick=()=>{ markAllNotifsRead(); renderMessagesPage(); };
    lRightActs.prepend(rdAll);
    lList.className='p-3 pb-24 space-y-2 overflow-y-auto flex-1'; lList.replaceChildren();
    if(typeof buildNotifsHubBody==='function') buildNotifsHubBody(lList,k=>{msgPageKey=k;renderMessagesPage();});
  }else if(innerWidth<768&&!activeConv&&msgMobTab==='menu'){
    lSearchWrap.classList.add('hidden'); strip.classList.add('hidden'); lTabs.classList.add('hidden');
    lList.className='p-3 pb-24 space-y-3 overflow-y-auto flex-1'; lList.replaceChildren();
    buildMessengerMenuTab(lList,titleH2,mobBackHome,lRightActs);
  }else{
    drawConvs();
  }

  const MSG_TABS=['chats','people','notifs','menu'];
  const prevIdx=MSG_TABS.indexOf(window._prevMsgMobTab||'chats'), curIdx=MSG_TABS.indexOf(msgMobTab);
  const msgDir=prevIdx>=0&&curIdx>=0&&prevIdx!==curIdx?(curIdx>prevIdx?1:-1):0;
  window._prevMsgMobTab=msgMobTab;

  const switchMsgTab=nextTab=>{
    if(nextTab===msgMobTab){ if(nextTab==='menu'&&_msgMenuSub!=='main'){_msgMenuSub='main';renderMessagesPage();} return; }
    window._prevMsgMobTab=msgMobTab;
    msgMobTab=nextTab;
    if(nextTab==='menu') _msgMenuSub='main';
    renderMessagesPage();
  };

  const mobMessFoot=el('div','md:hidden msg-glass-nav grid-cols-4 gap-1 text-[10px] font-bold');
  const mkFootB=(ic,lb,active,badge,fn)=>{
    const b=el('button',`msg-glass-tab ${active?'is-cur':''}`);
    b.type='button'; b.innerHTML=`<i class="fas ${ic} text-base"></i><span>${lb}</span>${badge?`<span class="absolute top-0.5 right-3 min-w-[16px] h-4 px-1 rounded-full bg-red-500 text-white text-[9px] font-bold flex items-center justify-center">${badge>99?'99+':badge}</span>`:''}`;
    b.onclick=fn; return b;
  };
  mobMessFoot.append(
    mkFootB('fa-comment','Đoạn chat',msgMobTab==='chats',chatBadgeCnt,()=>switchMsgTab('chats')),
    mkFootB('fa-user-friends','Mọi người',msgMobTab==='people',reqBadgeCnt,()=>switchMsgTab('people')),
    mkFootB('fa-bell','Thông báo',msgMobTab==='notifs',notifBadgeCnt,()=>switchMsgTab('notifs')),
    mkFootB('fa-bars','Menu',msgMobTab==='menu',0,()=>switchMsgTab('menu'))
  );
  leftCol.append(lHead,lList,mobMessFoot);
  shell.append(leftCol);

  if(typeof bindLiquidGlassNav==='function'){
    const btns=[...mobMessFoot.querySelectorAll('.msg-glass-tab')];
    btns.forEach((b,i)=>{ b.dataset.mtab=MSG_TABS[i]; });
    bindLiquidGlassNav(mobMessFoot,'.msg-glass-tab',b=>switchMsgTab(b.dataset.mtab),'_dragMsgPillX');
    const pill=mobMessFoot.querySelector('.u041-pill');
    const startBtn=btns[prevIdx>=0?prevIdx:curIdx];
    const endBtn=btns[curIdx>=0?curIdx:0];
    if(pill&&endBtn){
      if(window._dragMsgPillX!=null){
        pill.style.transition='none';
        pill.style.setProperty('--x',window._dragMsgPillX+'px');
        pill.style.setProperty('--w',(endBtn.offsetWidth||72)+'px');
        delete window._dragMsgPillX;
        void pill.offsetWidth; pill.style.transition='';
      }else if(msgDir!==0&&startBtn){
        moveGlassPill(mobMessFoot,startBtn,false);
      }else{
        moveGlassPill(mobMessFoot,endBtn,false);
      }
      requestAnimationFrame(()=>moveGlassPill(mobMessFoot,endBtn,true));
    }
  }
  if(msgDir!==0&&innerWidth<768&&!activeConv&&typeof animateViewSlide==='function') animateViewSlide(lList,msgDir);

  // 2. CENTER CHAT PANEL
  const centerSpan=msgPageInfoOpen&&activeConv?'md:col-span-5 lg:col-span-6':'md:col-span-8 lg:col-span-9';
  const showMobInfo=innerWidth<768&&msgPageInfoOpen&&activeConv;
  const centerCol=el('section',`${centerSpan} flex flex-col min-h-0 h-full ${activeConv&&!showMobInfo?'flex':'hidden md:flex'}`);
  shell.append(centerCol);
  if(!activeConv){
    centerCol.append(el('div','flex-1 flex flex-col items-center justify-center text-gray-400 gap-2 p-6 text-center','Chọn một đoạn chat để bắt đầu nhắn tin 💬'));
  }else{
    const opts=activeConv.type==='group'?{type:'group',gid:activeConv.id}:{type:'dm',uid:activeConv.id};
    opts.onBack=()=>{ msgPageKey=null; msgPageInfoOpen=false; renderMessagesPage(); };
    opts.onToggleInfo=()=>{ msgPageInfoOpen=!msgPageInfoOpen; renderMessagesPage(); };
    window._fullChatBox=mountChatRoom(centerCol,activeConv.key,opts,'full');
  }

  // 3. RIGHT INFO PANEL
  if(activeConv&&msgPageInfoOpen){
    const isGroup=activeConv.type==='group', rk=isGroup?'g_'+activeConv.id:roomOf(activeConv.id);
    const infoCol=el('aside',`md:col-span-3 border-l border-white/10 bg-[#18191B] p-4 overflow-y-auto space-y-4 ${showMobInfo?'block h-full':'hidden md:block'}`);
    if(showMobInfo){
      const bk=el('button','flex items-center gap-2 text-xs font-bold text-blue-400 pb-2');
      bk.innerHTML='<i class="fas fa-arrow-left"></i> Quay lại đoạn chat';
      bk.onclick=()=>{ msgPageInfoOpen=false; renderMessagesPage(); };
      infoCol.append(bk);
    }
    const top=el('div','text-center space-y-2 pt-2');
    const av=isGroup?makeGroupAvatar(groups[activeConv.id],'w-20 h-20 text-2xl mx-auto'):makeAvatar(activeConv.id,'w-20 h-20 text-2xl');
    const avWrap=el('div','flex justify-center'); avWrap.append(av);
    top.append(avWrap,el('div','font-extrabold text-base',activeConv.name),el('div','text-xs text-gray-400',isGroup?`${Object.keys(groups[activeConv.id]?.members||{}).length} thành viên`:getPresenceInfo(activeConv.id).text));

    const quickRow=el('div','flex justify-center gap-4 pt-2 text-xs');
    const mkQuick=(ic,lbl,fn)=>{
      const w=el('button','flex flex-col items-center gap-1 text-gray-300 hover:text-white');
      w.innerHTML=`<span class="w-9 h-9 rounded-full bg-[#242526] flex items-center justify-center"><i class="fas ${ic}"></i></span><span>${lbl}</span>`;
      w.onclick=fn; return w;
    };
    if(!isGroup) quickRow.append(mkQuick('fa-user','Trang cá nhân',()=>openProfilePage(activeConv.id)));
    else quickRow.append(mkQuick('fa-users','Thành viên',()=>openGroupMembersModal(activeConv.id)));
    const m=metaOf(activeConv.key);
    quickRow.append(mkQuick(m.muted?'fa-bell-slash':'fa-bell',m.muted?'Bật thông báo':'Tắt thông báo',()=>{ m.muted=!m.muted; saveMeta(); renderMessagesPage(); }));

    const sec1=el('div','space-y-1 pt-2 border-t border-white/10');
    sec1.append(el('div','text-xs font-bold text-gray-400 px-2 pb-1','Tùy chỉnh đoạn chat'));
    const mkItem=(ic,txt,fn,danger=false)=>{
      const b=el('button',`w-full flex items-center gap-3 px-2.5 py-2 rounded-xl hover:bg-white/5 text-left text-xs font-semibold ${danger?'text-red-400':''}`);
      b.innerHTML=`<i class="fas ${ic} w-4 text-center"></i><span>${txt}</span>`; b.onclick=fn; return b;
    };
    const infoOpts={isGroup,gid:isGroup?activeConv.id:null,peerUid:isGroup?null:activeConv.id,title:activeConv.name};
    sec1.append(
      mkItem('fa-palette','Đổi chủ đề',()=>openChatThemeModal(activeConv.key,rk,infoOpts)),
      mkItem('fa-smile','Thay đổi biểu tượng cảm xúc',()=>openChatEmojiModal(activeConv.key,rk,infoOpts)),
      mkItem('fa-bell','Nhạc chuông thông báo',()=>openRingtoneModal(isGroup?'g_'+activeConv.id:activeConv.id)),
      ...(isGroup?[mkItem('fa-users','Xem & thêm thành viên nhóm',()=>openGroupMembersModal(activeConv.id))]:[])
    );

    const sec2=el('div','space-y-1 pt-2 border-t border-white/10');
    sec2.append(el('div','text-xs font-bold text-gray-400 px-2 pb-1','File phương tiện và file'));
    sec2.append(mkItem('fa-photo-video','File phương tiện, video, voice & file',()=>openChatMediaModal(activeConv.key,rk,infoOpts)));

    const sec3=el('div','space-y-1 pt-2 border-t border-white/10');
    sec3.append(el('div','text-xs font-bold text-gray-400 px-2 pb-1','Quyền riêng tư & hỗ trợ'));
    if(!isGroup) sec3.append(mkItem('fa-ban',isBlockedByMe(activeConv.id)?'Bỏ chặn':'Chặn',()=>toggleBlock(activeConv.id),true));
    sec3.append(mkItem('fa-trash','Xóa đoạn chat (ở phía bạn)',async()=>{
      if(await webConfirm('Lịch sử đoạn chat này sẽ bị xóa ở phía bạn.','Xóa',true)){
        await root.child(`users/${me.uid}/clearedAt/${rk}`).set(TS);
        ((users[me.uid]||(users[me.uid]={})).clearedAt||(users[me.uid].clearedAt={}))[rk]=Date.now();
        delete lastRoomMsgs[rk];
        msgPageKey=null; msgPageInfoOpen=false;
        renderFriends(); renderMessagesPage(); updateChatBadges();
      }
    },true));

    infoCol.append(top,quickRow,sec1,sec2,sec3);
    shell.append(infoCol);
  }
}

let pcChatTab='all', _pcChatDraw=null;
function refreshPcChatMenu(){ if(typeof _pcChatDraw==='function') _pcChatDraw(); }
function togglePcChatMenu(anchor){
  const existing=document.querySelector('.pc-chat-pan');
  if(existing){ existing.remove(); _pcChatDraw=null; return; }
  document.querySelectorAll('.u074-pan,.chat-menu,.u477-pk').forEach(x=>x.remove());

  const pan=el('div','u074-pan pc-chat-pan');
  const hd=el('div','p-3.5 pb-2 space-y-2.5 border-b border-white/10 shrink-0');
  const topRow=el('div','flex items-center justify-between');
  topRow.append(el('h3','font-extrabold text-xl','Đoạn chat'));
  const hdBtns=el('div','flex items-center gap-1');
  const expB=el('button','w-8 h-8 rounded-full hover:bg-white/10 text-gray-300 text-xs flex items-center justify-center'); expB.title='Mở toàn màn hình'; expB.innerHTML='<i class="fas fa-expand-alt"></i>';
  expB.onclick=()=>{ pan.remove(); _pcChatDraw=null; openMessagesPage(); };
  const grpB=el('button','w-8 h-8 rounded-full hover:bg-white/10 text-gray-300 text-xs flex items-center justify-center'); grpB.title='Tạo nhóm chat'; grpB.innerHTML='<i class="fas fa-edit"></i>';
  grpB.onclick=()=>{ pan.remove(); _pcChatDraw=null; openGroupModal(); };
  hdBtns.append(expB,grpB); topRow.append(hdBtns);

  const sr=el('input','w-full bg-[#242526] border border-white/10 rounded-full px-3.5 py-1.5 text-xs outline-none'); sr.placeholder='Tìm kiếm trên Messenger...';
  const tabs=el('div','flex gap-1.5 text-xs font-bold');
  [['all','Tất cả'],['unread','Chưa đọc'],['group','Nhóm']].forEach(([v,lb])=>{
    const b=el('button',`px-3 py-1 rounded-full ${pcChatTab===v?'bg-blue-600/25 text-blue-400':'hover:bg-white/5 text-gray-300'}`,lb);
    b.onclick=e=>{ e.stopPropagation(); pcChatTab=v; [...tabs.children].forEach((x,i)=>x.className=`px-3 py-1 rounded-full ${['all','unread','group'][i]===v?'bg-blue-600/25 text-blue-400':'hover:bg-white/5 text-gray-300'}`); draw(); };
    tabs.append(b);
  });
  hd.append(topRow,sr,tabs);

  const body=el('div','p-2 overflow-y-auto no-scrollbar space-y-1 flex-1');
  const foot=el('button','py-2.5 border-t border-white/10 text-xs font-bold text-blue-400 hover:bg-white/5 shrink-0 text-center','Xem tất cả trong Tin nhắn');
  foot.onclick=()=>{ pan.remove(); _pcChatDraw=null; openMessagesPage(); };

  function draw(){
    body.replaceChildren();
    const kw=sr.value.trim().toLowerCase(), convs=[];
    Object.keys(users).forEach(uid=>{
      if(uid===me.uid) return;
      const vis=getVisibleLastMsg(roomOf(uid));
      if(isBlocked(uid)&&!vis) return;
      if((kw&&!isBlocked(uid)) || shouldShowInChatList(uid)) convs.push({type:'dm',id:uid,key:'u:'+uid,rk:roomOf(uid),name:users[uid].name||'Người dùng'});
    });
    Object.entries(groups).forEach(([gid,g])=>{
      if(g.members&&g.members[me.uid]){
        const gClear=users[me.uid]?.clearedAt?.['g_'+gid]||0;
        if(kw||!gClear||getVisibleLastMsg('g_'+gid)) convs.push({type:'group',id:gid,key:'g:'+gid,rk:'g_'+gid,name:g.name||'Nhóm'});
      }
    });
    convs.sort((a,b)=>(getVisibleLastMsg(b.rk)?.at||0)-(getVisibleLastMsg(a.rk)?.at||0));

    const filtered=convs.filter(c=>{
      if(kw&&!c.name.toLowerCase().includes(kw)) return false;
      const un=isConvUnread(c.key,c.rk);
      if(pcChatTab==='unread'&&!un) return false;
      if(pcChatTab==='group'&&c.type!=='group') return false;
      return true;
    });
    if(!filtered.length) return body.append(el('div','text-xs text-gray-400 py-8 text-center',pcChatTab==='unread'?'Không có tin nhắn chưa đọc.':'Không có đoạn chat nào.'));
    filtered.forEach(c=>{
      const un=isConvUnread(c.key,c.rk), pendCnt=c.type==='group'?getGroupPendCount(c.id):0, typTxt=getTypingTextForRoom(c.rk,c.type==='group'), snip=getLastMsgSnippet(c.rk,c.type==='group');
      const subTxt=typTxt?`✍️ ${typTxt}`:(pendCnt?`🔔 Có ${pendCnt} yêu cầu tham gia nhóm mới`:(snip?`${snip.text}${snip.time?' · '+snip.time:''}`:(c.type==='dm'?getPresenceInfo(c.id).text:`${Object.keys(groups[c.id]?.members||{}).length} thành viên`)));
      const row=el('button',`w-full flex items-center justify-between gap-2.5 p-2 rounded-xl text-left ${pendCnt?'bg-amber-500/15 border border-amber-500/35 hover:bg-amber-500/20':'hover:bg-white/5'}`);
      const l=el('div','flex items-center gap-3 min-w-0 flex-1');
      l.append(c.type==='dm'?makeAvatar(c.id,'w-12 h-12 text-base'):makeGroupAvatar(groups[c.id],'w-12 h-12 text-base'));
      const info=el('div','min-w-0 flex-1');
      info.append(el('div',`text-sm truncate ${un||pendCnt?'font-extrabold text-gray-100':'font-semibold text-gray-200'}`,c.name),el('div',`text-xs truncate ${typTxt?'text-blue-400 font-bold':(pendCnt?'text-amber-300 font-bold':(un?'text-blue-400 font-bold':'text-gray-400'))}`,subTxt));
      l.append(info); row.append(l);
      const rIcons=el('div','flex items-center gap-1.5 shrink-0');
      if(metaOf(c.key).muted) rIcons.append(el('span','text-xs text-gray-500','🔕'));
      if(pendCnt) rIcons.append(el('span','px-1.5 py-0.5 rounded-full bg-amber-500 text-black text-[10px] font-extrabold',String(pendCnt)));
      else if(un) rIcons.append(el('span','w-2.5 h-2.5 rounded-full bg-blue-500'));
      row.append(rIcons);
      row.onclick=()=>{ pan.remove(); _pcChatDraw=null; c.type==='dm'?openChat(c.id):openGroupChat(c.id); };
      body.append(row);
    });
  }
  sr.oninput=draw; draw(); _pcChatDraw=draw;
  pan.append(hd,body,foot);
  positionMenu(pan,anchor.getBoundingClientRect(),false,16);
  setTimeout(()=>document.addEventListener('click',function h(e){ if(!pan.contains(e.target)&&!anchor.contains(e.target)){ pan.remove(); _pcChatDraw=null; document.removeEventListener('click',h); } }),50);
}

const _watchedReadRooms={}, _watchedTypingRooms={};
function watchChatReadRoom(rk){
  if(!me||!rk||_watchedReadRooms[rk])return;
  _watchedReadRooms[rk]=1;
  root.child('chatRead/'+rk).on('value',s=>{
    chatReads[rk]=s.val()||{};
    Object.values(boxes).forEach(b=>{ if(b.roomKey===rk) b.refreshSeen&&b.refreshSeen(); });
    if(window._fullChatBox?.roomKey===rk) window._fullChatBox.refreshSeen?.();
    if(typeof updateChatBadges==='function') updateChatBadges();
    renderFriends();
    if(viewMode==='messages'&&!msgPageKey) renderMessagesPage();
    if(typeof refreshPcChatMenu==='function') refreshPcChatMenu();
  },()=>{});
}
function watchTypingRoom(rk){
  if(!me||!rk||_watchedTypingRooms[rk])return;
  _watchedTypingRooms[rk]=1;
  root.child('typing/'+rk).on('value',s=>{
    typingMap[rk]=s.val()||{};
    updateTypingIndicators();
  },()=>{});
}

let _chatWatchBootAt = 0;
function watchChatItem(it){
  if(!_chatWatchBootAt) _chatWatchBootAt = Date.now();
  const key=it.type==='dm'?'u:'+it.id:'g:'+it.id, rk=it.type==='dm'?roomOf(it.id):'g_'+it.id;
  watchChatReadRoom(rk); watchTypingRoom(rk);
  const watchKey=it.type==='dm'?it.id:'g:'+it.id;
  if(watched[watchKey]) return;
  watched[watchKey]={hasNew:false,lastMsgId:null};
  let firstLoad=true;
  const discoveredAfterBoot = (Date.now() - _chatWatchBootAt) > 6000;
  const roomRef=it.type==='group'?root.child(`groups/${it.id}/messages`):root.child('chats/'+roomOf(it.id));
  roomRef.limitToLast(5).on('value',s=>{
    const entries=Object.entries(s.val()||{});
    const myHidden=users[me.uid]?.hiddenMsgs||{};
    const normal=entries.filter(([mid,m])=>m&&!myHidden[mid]&&m.sysType!=='webrtc'&&m.sysType!=='chatMeta');
    const lastPair=normal[normal.length-1];

    if(lastPair){
      lastRoomMsgs[rk]=lastPair[1];
      const [lastId,lastMsg]=lastPair;
      const isFreshDiscovery = firstLoad && discoveredAfterBoot && lastMsg.at && (Date.now() - lastMsg.at < 20000);
      const isBrandNew=(!firstLoad || isFreshDiscovery) && watched[watchKey].lastMsgId!==lastId;
      watched[watchKey].lastMsgId=lastId;
      if(isBrandNew && lastMsg.uid!==me.uid && !isBlocked(lastMsg.uid) && !(it.type==='dm'&&isBlocked(it.id)) && lastMsg.sysType!=='callSignal' && !metaOf(key).muted){
        const openBox=boxes[key]&&!boxes[key].body.classList.contains('hidden');
        const openFull=viewMode==='messages'&&msgPageKey===key;
        if(document.hidden||(!openBox&&!openFull)){
          const rtId=it.type==='group'?((typeof getRingtoneFor==='function'&&typeof defaultRingtone!=='undefined'&&getRingtoneFor('g_'+it.id)!==defaultRingtone)?'g_'+it.id:lastMsg.uid):it.id;
          if(typeof playRingtoneFor==='function') playRingtoneFor(rtId);
          const senderName=it.type==='group'?`${users[lastMsg.uid]?.name||'Thành viên'} (${it.name})`:(users[it.id]?.name||'Tin nhắn mới');
          fireBrowserNotif(senderName,lastMsg.text||(lastMsg.video?'Đã gửi 1 video':(lastMsg.file?'Đã gửi 1 file':'Đã gửi 1 ảnh')));
          const shortSender=getShortName(lastMsg.uid);
          if(typeof setTabAlert==='function') setTabAlert(it.type==='group'?`${shortSender} đã nhắn vào ${it.name}`:`${shortSender} đã nhắn tin cho bạn`);
        }
      }
    }
    const lastSig=[...entries].reverse().map(([,m])=>m).find(m=>m&&m.sysType==='callSignal');
    if(!firstLoad && lastSig){
      if(lastSig.uid!==me.uid && lastSig.status==='ringing' && lastSig.at && Date.now()-lastSig.at<45000){
        showIncomingCallModal({callId:lastSig.callId,callerUid:lastSig.uid,withVideo:lastSig.kind==='video',offer:lastSig.offer,ref:roomRef});
      }else if(incomingCall && incomingCall.callId===lastSig.callId && (lastSig.status==='accepted'||lastSig.status==='ended'||lastSig.status==='rejected')){
        clearTimeout(incTimeoutTimer);
        incomingCall=null;
        $('incomingCallModal').classList.add('hidden');
        stopCallRingLoop();
        if(lastSig.uid===me.uid && lastSig.status==='accepted') showToast('Đã bắt máy trên thiết bị khác','blue');
        else if(lastSig.uid===me.uid && lastSig.status==='rejected') showToast('Đã từ chối trên thiết bị khác','amber');
        else showToast('Cuộc gọi nhỡ','amber');
      }
    }
    firstLoad=false;
    updateChatBadges();
    renderFriends();
    if(viewMode==='messages'&&!msgPageKey) renderMessagesPage();
    refreshPcChatMenu();
  });
}

function renderFriends(){
  if(!me)return; const listEl=$('friendsList'), mobEl=$('mobileFriends'); if(!listEl)return;
  const items=[];
  Object.keys(users).forEach(uid=>{
    if(uid===me.uid) return;
    const rk=roomOf(uid), hasInteract=!!(friendsMap[me.uid]?.[uid]||users[me.uid]?.dmPeers?.[uid]||chatReads[rk]||lastRoomMsgs[rk]||watched[uid]);
    const it={type:'dm',id:uid,name:users[uid].name||'Người dùng'};
    if(hasInteract) watchChatItem(it);
    if(!shouldShowInChatList(uid)) return;
    items.push(it);
  });
  Object.entries(groups).forEach(([gid,g])=>{
    if(!g.members||!g.members[me.uid]) return;
    const it={type:'group',id:gid,name:g.name||'Nhóm'};
    watchChatItem(it);
    items.push(it);
  });
  items.sort((a,b)=>{ const ka=a.type==='dm'?'u:'+a.id:'g:'+a.id, kb=b.type==='dm'?'u:'+b.id:'g:'+b.id; const pa=metaOf(ka).pinned?1:0, pb=metaOf(kb).pinned?1:0; return pa!==pb?pb-pa:a.name.localeCompare(b.name); });
  $('userCount').textContent=`${items.length} mục`; listEl.replaceChildren(); mobEl?.replaceChildren();

  if(mobEl){
    const addG=el('button','shrink-0 flex flex-col items-center gap-1 w-14'); addG.onclick=openGroupModal;
    addG.append(el('div','w-11 h-11 rounded-full bg-blue-600 flex items-center justify-center text-white text-base','👥'),el('span','text-[10.5px] text-gray-300 truncate w-full text-center','Tạo nhóm'));
    mobEl.append(addG);
  }

  items.forEach(it=>{
    const key=it.type==='dm'?'u:'+it.id:'g:'+it.id, rk=it.type==='dm'?roomOf(it.id):'g_'+it.id, meta=metaOf(key); if(meta.archived)return;
    const isNew=isConvUnread(key,rk), pendCnt=it.type==='group'?getGroupPendCount(it.id):0;
    const btn=el('div',`w-full flex items-center justify-between gap-2 p-2 rounded-xl text-left group cursor-pointer ${pendCnt?'bg-amber-500/15 border border-amber-500/35 hover:bg-amber-500/20':'hover:bg-white/5'}`);
    let holdT=0, held=false;
    btn.onpointerdown=()=>{ held=false; holdT=setTimeout(()=>{ held=true; openPeek(it,key); },450); };
    btn.onpointerup=btn.onpointercancel=()=>clearTimeout(holdT);
    btn.onclick=()=>{ if(held)return; it.type==='dm'?openChat(it.id):openGroupChat(it.id); };

    const left=el('div','flex items-center gap-2.5 min-w-0');
    left.append(it.type==='dm'?makeAvatar(it.id,'w-9 h-9 text-xs'):makeGroupAvatar(groups[it.id],'w-9 h-9 text-xs'));
    const nw=el('div','min-w-0'), typTxt=getTypingTextForRoom(rk,it.type==='group');
    nw.append(el('span',`text-sm truncate block ${pendCnt?'font-bold text-amber-300':(isNew?'font-bold text-blue-400':'font-medium')}`,it.name));
    if(typTxt) nw.append(el('span','text-[10.5px] font-bold text-blue-400 block truncate',`✍️ ${typTxt}`));
    else if(pendCnt) nw.append(el('span','text-[10.5px] font-bold text-amber-300 block truncate',`🔔 ${pendCnt} yêu cầu vào nhóm`));
    if(meta.muted) nw.append(el('span','text-[10px] text-gray-500','🔕'));
    left.append(nw);
    const right=el('div','flex items-center gap-1');
    if(pendCnt) right.append(el('span','px-1.5 py-0.5 rounded-full bg-amber-500 text-black text-[10px] font-extrabold',String(pendCnt)));
    else if(isNew) right.append(el('span','w-2.5 h-2.5 rounded-full bg-blue-500'));
    if(meta.pinned) right.append(el('span','text-[10px] text-amber-400','📌'));
    const dotBtn=el('button','opacity-0 group-hover:opacity-100 text-gray-400 hover:text-white px-1.5 py-1 rounded-lg'); dotBtn.innerHTML='<i class="fas fa-ellipsis-h text-xs"></i>';
    dotBtn.onclick=e=>{ e.stopPropagation(); showChatHeaderMenu(dotBtn,key,{isGroup:it.type==='group',gid:it.id,peerUid:it.type==='dm'?it.id:null,title:it.name}); };
    right.append(dotBtn); btn.append(left,right); listEl.append(btn);

    const mBtn=el('button','shrink-0 flex flex-col items-center gap-1 w-14 relative'); mBtn.onclick=()=>it.type==='dm'?openChat(it.id):openGroupChat(it.id);
    mBtn.append(it.type==='dm'?makeAvatar(it.id,'w-11 h-11 text-sm'):makeGroupAvatar(groups[it.id],'w-11 h-11 text-sm'));
    if(isNew) mBtn.append(el('span','absolute top-0 right-1.5 w-2.5 h-2.5 rounded-full bg-blue-500'));
    mBtn.append(el('span',`text-[10.5px] truncate w-full text-center ${isNew?'text-blue-400 font-bold':'text-gray-300'}`,it.name));
    mobEl?.append(mBtn);
    watchChatItem(it);
  });
  updateChatBadges();
}

/* ================== MESSENGER POLL, LOCATION, EVENT, AI IMAGE & PIN LIST ================== */
function openPinnedListModal(pinnedList,ref,msgs){
  $('pinnedListModal')?.remove();
  const ov=el('div','fixed inset-0 z-[112] bg-black/75 backdrop-blur-sm flex items-center justify-center p-3');
  ov.id='pinnedListModal';
  const card=el('div','glass-card w-full max-w-md max-h-[75vh] flex flex-col overflow-hidden shadow-2xl');
  card.innerHTML=`<div class="px-4 py-3.5 border-b border-white/10 flex items-center justify-between"><span class="w-8"></span><h3 class="font-extrabold text-base">📌 Tin nhắn đã ghim (${pinnedList.length})</h3><button type="button" id="plClose" class="w-8 h-8 rounded-full bg-[#242526] text-gray-300 text-sm">✕</button></div><div id="plBody" class="p-3 space-y-2 overflow-y-auto flex-1"></div>`;
  ov.append(card); document.body.append(ov);
  const body=$('plBody');
  pinnedList.forEach(([pid,m])=>{
    const r=el('div','p-3 rounded-xl bg-[#242526] border border-white/10 flex items-center justify-between gap-2 cursor-pointer hover:bg-white/10');
    const info=el('div','min-w-0 flex-1');
    info.append(el('div','text-xs font-bold text-blue-400',users[m.uid]?.name||'Thành viên'),el('div','text-xs truncate',m.text||(m.img?'[Ảnh]':'Tin nhắn đã ghim')));
    const unp=el('button','px-2.5 py-1 rounded-lg bg-white/10 text-[11px] font-bold shrink-0','Bỏ ghim');
    unp.onclick=e=>{ e.stopPropagation(); ref.child(`${pid}/pinned`).remove(); ov.remove(); };
    r.onclick=()=>{
      ov.remove();
      const t=msgs.querySelector(`[data-mid="${pid}"]`);
      if(t){ t.scrollIntoView({behavior:'smooth',block:'center'}); t.classList.add('ring-2','ring-amber-400','rounded-2xl'); setTimeout(()=>t.classList.remove('ring-2','ring-amber-400','rounded-2xl'),1600); }
    };
    r.append(info,unp); body.append(r);
  });
  $('plClose').onclick=()=>ov.remove(); ov.onclick=e=>{ if(e.target===ov)ov.remove(); };
}

function openChatPollModal(ref){
  $('chatPollModal')?.remove();
  let opts=['',''], multi=true, allowAdd=true;
  const ov=el('div','fixed inset-0 z-[112] bg-black/80 backdrop-blur-sm flex items-center justify-center p-3');
  ov.id='chatPollModal';
  const card=el('div','glass-card w-full max-w-md max-h-[85vh] flex flex-col overflow-hidden shadow-2xl');
  card.innerHTML=`
    <div class="px-4 py-3.5 border-b border-white/10 flex items-center justify-between shrink-0">
      <button type="button" id="cpMClose" class="w-8 h-8 rounded-full bg-[#242526] text-gray-300 text-sm">✕</button>
      <h3 class="font-extrabold text-base">Cuộc thăm dò ý kiến</h3>
      <span class="w-8"></span>
    </div>
    <div class="p-4 space-y-3 overflow-y-auto flex-1">
      <div><div class="text-xs font-bold text-gray-400 mb-1">Câu hỏi</div><input id="cpMQ" placeholder="Đặt câu hỏi (VD: 30/12 19h đánh cầu?)" maxlength="120" class="w-full bg-[#242526] border border-white/15 rounded-xl px-3.5 py-2.5 text-sm outline-none focus:border-blue-500"></div>
      <div class="space-y-2"><div class="text-xs font-bold text-gray-400">Lựa chọn</div><div id="cpMOpts" class="space-y-2"></div><button type="button" id="cpMAdd" class="w-full py-2 rounded-xl bg-[#242526] hover:bg-white/10 text-xs font-bold text-blue-400">+ Thêm lựa chọn</button></div>
      <label class="u433-row w-full justify-between pt-2 text-xs"><span>Cho phép mọi người chọn nhiều đáp án</span><input id="cpMMulti" type="checkbox" checked class="u433-in"><span class="u433-sw"></span></label>
      <label class="u433-row w-full justify-between text-xs"><span>Cho phép người khác thêm lựa chọn mới</span><input id="cpMAllowAdd" type="checkbox" checked class="u433-in"><span class="u433-sw"></span></label>
    </div>
    <div class="p-3.5 border-t border-white/10 shrink-0"><button type="button" id="cpMSend" class="w-full py-2.5 rounded-xl bg-[#1877f2] hover:bg-[#166fe5] text-white font-bold text-sm">Tạo cuộc thăm dò ý kiến</button></div>`;
  ov.append(card); document.body.append(ov);

  const draw=()=>{
    const w=$('cpMOpts'); w.replaceChildren();
    opts.forEach((v,i)=>{
      const r=el('div','flex items-center gap-2');
      const inp=el('input','flex-1 bg-[#242526] border border-white/15 rounded-xl px-3.5 py-2 text-sm outline-none');
      inp.placeholder=`Lựa chọn ${i+1}`; inp.value=v; inp.oninput=()=>opts[i]=inp.value;
      r.append(inp);
      if(opts.length>2){
        const d=el('button','w-8 h-8 rounded-full bg-[#242526] text-gray-400 text-xs','✕'); d.type='button';
        d.onclick=()=>{ opts.splice(i,1); draw(); }; r.append(d);
      }
      w.append(r);
    });
  };
  draw();
  $('cpMAdd').onclick=()=>{ if(opts.length<8){ opts.push(''); draw(); } };
  $('cpMClose').onclick=()=>ov.remove();
  $('cpMSend').onclick=async()=>{
    const title=$('cpMQ').value.trim(), clean=opts.map(x=>x.trim()).filter(Boolean);
    if(!title) return showToast('Vui lòng nhập câu hỏi','amber');
    if(clean.length<2) return showToast('Nhập ít nhất 2 lựa chọn','amber');
    const pRef=await ref.push({uid:me.uid,sysType:'poll',poll:{title,options:clean,multi:$('cpMMulti').checked,allowAdd:$('cpMAllowAdd').checked},at:TS});
    const myNm=users[me.uid]?.name||me.displayName||'Ai đó';
    await ref.push({uid:me.uid,sysType:'chatMeta',pollMid:pRef.key,text:`${myNm} đã tạo một cuộc thăm dò ý kiến: ${title}.`,at:TS}).catch(()=>{});
    ov.remove();
  };
  ov.onclick=e=>{ if(e.target===ov)ov.remove(); };
}

function renderChatPollCard(mid,m,msgRef,roomRef,msgs){
  const p=m.poll||{}; if(!Array.isArray(p.options))return;
  const votes=m.votes||{}, totalVotes=Object.keys(votes).length;
  const card=el('div','poll-card my-2 mx-auto w-[88%] max-w-[290px] rounded-2xl p-3.5 space-y-2.5 shadow');
  card.dataset.mid=mid;
  card.append(el('div','font-extrabold text-sm text-center break-words',p.title||'Cuộc thăm dò ý kiến'));

  p.options.forEach((opt,idx)=>{
    const voters=Object.entries(votes).filter(([,arr])=>Array.isArray(arr)?arr.includes(idx):arr===idx).map(([u])=>u);
    const pct=totalVotes?Math.round((voters.length/totalVotes)*100):0;
    const optWrap=el('div','space-y-1 cursor-pointer');
    optWrap.onclick=()=>openVotePollModal(mid,msgRef,roomRef,m);
    const top=el('div','flex items-center justify-between gap-2 text-xs');
    top.append(el('span','font-semibold truncate',opt));
    const avWrap=el('div','flex items-center gap-1.5 shrink-0');
    const avs=el('div','flex items-center -space-x-1.5');
    voters.slice(0,2).forEach(u=>{ const av=makeAvatar(u,'w-5 h-5 text-[9px]',false); av.classList.add('ring-2','ring-[#242526]'); avs.append(av); });
    avWrap.append(avs);
    if(voters.length) avWrap.append(el('span','px-1.5 py-0.5 rounded-full bg-white/10 text-[10px] font-bold',voters.length>2?`+${voters.length}`:String(voters.length)));
    top.append(avWrap);
    const bar=el('div','poll-track h-1.5 rounded-full overflow-hidden'), fill=el('div','h-full bg-blue-500 rounded-full transition-all');
    fill.style.width=pct+'%'; bar.append(fill);
    optWrap.append(top,bar); card.append(optWrap);
  });

  const voteBtn=el('button','poll-btn w-full py-2 rounded-xl font-bold text-xs sm:text-sm','Bình chọn');
  voteBtn.type='button';
  voteBtn.onclick=()=>openVotePollModal(mid,msgRef,roomRef,m);
  card.append(voteBtn);
  if(m.pinned) card.classList.add('ring-2','ring-amber-400');
  msgs.append(card);
}

function openVotePollModal(mid,msgRef,roomRef,m){
  $('votePollModal')?.remove();
  const p=m.poll||{}, curVotes=m.votes||{};
  let mySel=new Set(Array.isArray(curVotes[me.uid])?curVotes[me.uid]:(curVotes[me.uid]!=null?[curVotes[me.uid]]:[]));
  const origSel=new Set(mySel);
  const opts=[...(p.options||[])];

  const ov=el('div','fixed inset-0 z-[112] bg-black/80 backdrop-blur-sm flex items-center justify-center p-3');
  ov.id='votePollModal';
  const card=el('div','glass-card w-full max-w-md max-h-[85vh] flex flex-col overflow-hidden shadow-2xl');
  card.innerHTML=`
    <div class="px-4 py-3.5 border-b border-white/10 flex items-center justify-between shrink-0">
      <button type="button" id="vpClose" class="w-8 h-8 rounded-full bg-[#242526] text-gray-300 text-sm">✕</button>
      <h3 class="font-extrabold text-base">Cuộc thăm dò ý kiến</h3>
      <span class="w-8"></span>
    </div>
    <div class="p-4 space-y-3 overflow-y-auto flex-1">
      <div class="font-extrabold text-lg text-center">${p.title||'Thăm dò ý kiến'}</div>
      <div id="vpOpts" class="space-y-2"></div>
      <div id="vpAddWrap" class="${p.allowAdd!==false?'':'hidden'} flex gap-2 pt-2">
        <input id="vpNewOpt" placeholder="Thêm lựa chọn..." maxlength="60" class="flex-1 bg-[#242526] border border-white/15 rounded-xl px-3 py-2 text-xs outline-none">
        <button type="button" id="vpAddBtn" class="px-3.5 py-2 rounded-xl bg-blue-600/20 text-blue-400 text-xs font-bold">+ Thêm</button>
      </div>
    </div>
    <div class="p-3.5 border-t border-white/10 shrink-0"><button type="button" id="vpSave" class="w-full py-2.5 rounded-xl bg-[#1877f2] hover:bg-[#166fe5] text-white font-bold text-sm">Gửi bình chọn</button></div>`;
  ov.append(card); document.body.append(ov);

  const draw=()=>{
    const w=$('vpOpts'); w.replaceChildren();
    opts.forEach((opt,idx)=>{
      const on=mySel.has(idx);
      const voters=Object.entries(curVotes).filter(([u,arr])=>u!==me.uid&&(Array.isArray(arr)?arr.includes(idx):arr===idx)).map(([u])=>u);
      if(on) voters.unshift(me.uid);
      const row=el('button',`w-full p-3 rounded-xl border text-left space-y-2 ${on?'bg-blue-600/15 border-blue-500':'bg-[#242526] border-white/10 hover:bg-white/5'}`);
      row.type='button';
      const top=el('div','flex items-center justify-between gap-2');
      top.append(el('span','font-bold text-sm',opt),el('span',`w-5 h-5 rounded-full border-2 flex items-center justify-center text-xs ${on?'bg-blue-600 border-blue-600 text-white':'border-gray-500'}`,on?'✓':''));
      row.append(top);
      if(voters.length){
        const vRow=el('div','flex items-center gap-1.5 flex-wrap text-[11px] text-gray-400');
        voters.slice(0,5).forEach(u=>vRow.append(makeAvatar(u,'w-5 h-5 text-[9px]',false)));
        vRow.append(el('span','',voters.map(u=>getShortName(u)).slice(0,3).join(', ')+(voters.length>3?` và ${voters.length-3} người khác`:'')));
        row.append(vRow);
      }
      row.onclick=()=>{
        if(p.multi===false){ mySel=on?new Set():new Set([idx]); }
        else{ if(on)mySel.delete(idx); else mySel.add(idx); }
        draw();
      };
      w.append(row);
    });
  };
  draw();

  $('vpAddBtn').onclick=()=>{
    const nv=$('vpNewOpt').value.trim(); if(!nv)return;
    opts.push(nv); mySel.add(opts.length-1); $('vpNewOpt').value=''; draw();
  };
  $('vpClose').onclick=()=>ov.remove();
  $('vpSave').onclick=async()=>{
    const newArr=[...mySel];
    if(opts.length!==(p.options||[]).length) await msgRef.child('poll/options').set(opts).catch(fail);
    await msgRef.child(`votes/${me.uid}`).set(newArr.length?newArr:null).catch(fail);
    const myNm=getShortName(me.uid);
    const added=newArr.filter(x=>!origSel.has(x)), removed=[...origSel].filter(x=>!mySel.has(x));
    for(const idx of added){
      await roomRef.push({uid:me.uid,sysType:'chatMeta',pollMid:mid,text:`${myNm} đã bình chọn cho "${opts[idx]}" trong cuộc thăm dò ý kiến.`,at:TS}).catch(()=>{});
    }
    for(const idx of removed){
      await roomRef.push({uid:me.uid,sysType:'chatMeta',pollMid:mid,text:`${myNm} đã gỡ bình chọn cho "${opts[idx]}" trong cuộc thăm dò ý kiến.`,at:TS}).catch(()=>{});
    }
    ov.remove();
  };
  ov.onclick=e=>{ if(e.target===ov)ov.remove(); };
}

function ensureLeafletLoaded(){
  if(window.L) return Promise.resolve(window.L);
  return new Promise((res,rej)=>{
    if(!document.querySelector('link[href*="leaflet.css"]')){
      const ln=document.createElement('link'); ln.rel='stylesheet'; ln.href='https://unpkg.com/leaflet@1.9.4/dist/leaflet.css'; document.head.append(ln);
    }
    const sc=document.createElement('script'); sc.src='https://unpkg.com/leaflet@1.9.4/dist/leaflet.js';
    sc.onload=()=>res(window.L); sc.onerror=rej; document.head.append(sc);
  });
}
window._liveLocWatches=window._liveLocWatches||{};
function startLiveLocationTracking(msgRef,expiresAt){
  if(!navigator.geolocation)return;
  const k=msgRef.toString();
  if(window._liveLocWatches[k]) navigator.geolocation.clearWatch(window._liveLocWatches[k]);
  let lastPush=0;
  const wid=navigator.geolocation.watchPosition(pos=>{
    if(Date.now()>=expiresAt){ navigator.geolocation.clearWatch(wid); delete window._liveLocWatches[k]; return; }
    if(Date.now()-lastPush<8000)return;
    lastPush=Date.now();
    msgRef.child('location').update({lat:pos.coords.latitude,lon:pos.coords.longitude,updatedAt:Date.now()}).catch(()=>{});
  },()=>{},{enableHighAccuracy:true,maximumAge:5000});
  window._liveLocWatches[k]=wid;
}
function makeMapAvatarIcon(L,uid){
  const u=users[uid]||{}, av=safeImg(u.avatar);
  const inner=av?`<img src="${av}" style="width:100%;height:100%;object-fit:cover;border-radius:50%">`:`<div style="width:100%;height:100%;border-radius:50%;background:#1877F2;color:#fff;font-weight:800;display:flex;align-items:center;justify-content:center;font-size:14px">${(u.name||'U').charAt(0).toUpperCase()}</div>`;
  return L.divIcon({className:'',iconSize:[44,44],iconAnchor:[22,22],html:`<div style="width:44px;height:44px;border-radius:50%;padding:3px;background:#fff;box-shadow:0 0 0 6px rgba(24,119,242,.28),0 4px 14px rgba(0,0,0,.45)">${inner}</div>`});
}
async function sendChatLocation(ref){
  $('locMapModal')?.remove();
  const ov=el('div','fixed inset-0 z-[115] bg-black/80 backdrop-blur-sm flex items-end sm:items-center justify-center p-0 sm:p-4');
  ov.id='locMapModal';
  const card=el('div','glass-card w-full max-w-lg h-[90dvh] sm:h-[82vh] rounded-b-none sm:rounded-2xl flex flex-col overflow-hidden shadow-2xl');
  card.innerHTML=`
    <div class="px-4 py-3 border-b border-white/10 flex items-center justify-between shrink-0">
      <button type="button" id="lmClose" class="text-xs font-bold text-gray-300">Hủy</button>
      <h3 class="font-extrabold text-base">Vị trí</h3>
      <button type="button" id="lmDone" class="text-xs font-extrabold text-blue-400">Gửi vị trí</button>
    </div>
    <div class="p-3 pb-2 shrink-0"><div class="relative"><i class="fas fa-search absolute left-3.5 top-1/2 -translate-y-1/2 text-gray-400 text-xs"></i><input id="lmSearch" placeholder="Tìm địa điểm hoặc địa chỉ" class="w-full bg-[#242526] border border-white/10 rounded-xl pl-9 pr-3 py-2 text-xs sm:text-sm outline-none focus:border-blue-500"></div><div id="lmSearchRes" class="hidden mt-1.5 max-h-36 overflow-y-auto rounded-xl bg-[#242526] border border-white/10 divide-y divide-white/10 text-xs"></div></div>
    <div class="relative flex-1 min-h-0">
      <div id="lmMapBox" class="w-full h-full bg-[#101113]"></div>
      <div class="absolute right-3 bottom-4 z-[500] flex flex-col gap-2">
        <button type="button" id="lmPinToggle" class="w-10 h-10 rounded-full bg-[#18191B]/90 text-blue-400 border border-white/15 shadow-lg flex items-center justify-center" title="Ghim vị trí tùy chọn"><i class="fas fa-map-pin"></i></button>
        <button type="button" id="lmRecenter" class="w-10 h-10 rounded-full bg-[#18191B]/90 text-blue-400 border border-white/15 shadow-lg flex items-center justify-center" title="Về vị trí của tôi"><i class="fas fa-location-arrow"></i></button>
      </div>
    </div>
    <div class="p-3.5 border-t border-white/10 shrink-0"><button type="button" id="lmShareLive" class="w-full py-3 rounded-xl bg-[#1877f2] hover:bg-[#166fe5] text-white font-extrabold text-sm">Bắt đầu chia sẻ vị trí trực tiếp</button></div>`;
  ov.append(card); document.body.append(ov);

  let map=null, marker=null, myLat=users[me.uid]?.geo?.lat||15.1205, myLon=users[me.uid]?.geo?.lon||108.7923, pickLabel='', pinMode=false;
  const closeAll=()=>{ ov.remove(); if(map)map.remove(); };
  $('lmClose').onclick=closeAll;

  try{
    const L=await ensureLeafletLoaded();
    const isDark=document.documentElement.getAttribute('data-theme')!=='light';
    map=L.map('lmMapBox',{zoomControl:false}).setView([myLat,myLon],15);
    if(isDark) map.getContainer().classList.add('leaflet-dark');
    L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png',{maxZoom:19,attribution:'© OpenStreetMap'}).addTo(map);
    marker=L.marker([myLat,myLon],{icon:makeMapAvatarIcon(L,me.uid)}).addTo(map);

    const recenter=()=>{
      if(!navigator.geolocation)return;
      navigator.geolocation.getCurrentPosition(pos=>{
        myLat=pos.coords.latitude; myLon=pos.coords.longitude; pickLabel=''; pinMode=false;
        $('lmShareLive').textContent='Bắt đầu chia sẻ vị trí trực tiếp';
        map.setView([myLat,myLon],16); marker.setLatLng([myLat,myLon]);
        root.child(`users/${me.uid}/geo`).set({lat:myLat,lon:myLon,at:TS}).catch(()=>{});
      },()=>showToast('Chưa cấp quyền GPS','amber'),{enableHighAccuracy:true,timeout:8000});
    };
    recenter();
    $('lmRecenter').onclick=recenter;
    $('lmPinToggle').onclick=()=>{ pinMode=!pinMode; $('lmPinToggle').classList.toggle('bg-blue-600',pinMode); $('lmPinToggle').classList.toggle('text-white',pinMode); showToast(pinMode?'Chạm lên bản đồ để ghim vị trí':'Đã tắt chế độ ghim tay'); };
    map.on('click',e=>{
      if(!pinMode)return;
      myLat=e.latlng.lat; myLon=e.latlng.lng; pickLabel='Vị trí đã ghim trên bản đồ';
      marker.setLatLng([myLat,myLon]); $('lmShareLive').textContent='Gửi vị trí đã ghim';
    });

    let sT=0;
    $('lmSearch').oninput=()=>{
      clearTimeout(sT); const q=$('lmSearch').value.trim(), resBox=$('lmSearchRes');
      if(!q){ resBox.classList.add('hidden'); return; }
      sT=setTimeout(async()=>{
        try{
          const r=await fetch(`https://nominatim.openstreetmap.org/search?format=json&q=${encodeURIComponent(q)}&accept-language=vi&limit=5`);
          const arr=await r.json(); resBox.replaceChildren();
          if(!arr.length){ resBox.classList.add('hidden'); return; }
          arr.forEach(it=>{
            const b=el('button','w-full p-2.5 text-left hover:bg-white/10 truncate',it.display_name); b.type='button';
            b.onclick=()=>{
              myLat=parseFloat(it.lat); myLon=parseFloat(it.lon); pickLabel=it.display_name.split(',').slice(0,2).join(','); pinMode=true;
              map.setView([myLat,myLon],16); marker.setLatLng([myLat,myLon]);
              $('lmShareLive').textContent='Gửi vị trí đã chọn'; resBox.classList.add('hidden');
            };
            resBox.append(b);
          });
          resBox.classList.remove('hidden');
        }catch(_){}
      },420);
    };
  }catch(_){ showToast('Không tải được bản đồ','amber'); }

  $('lmDone').onclick=async()=>{
    await ref.push({uid:me.uid,location:{lat:myLat,lon:myLon,live:false,label:pickLabel},at:TS}).catch(fail);
    closeAll();
  };
  $('lmShareLive').onclick=async()=>{
    if(pinMode){
      await ref.push({uid:me.uid,location:{lat:myLat,lon:myLon,live:false,label:pickLabel},at:TS}).catch(fail);
      closeAll(); return;
    }
    const exp=Date.now()+60*60*1000;
    const msgRef=await ref.push({uid:me.uid,location:{lat:myLat,lon:myLon,live:true,expiresAt:exp,updatedAt:Date.now()},at:TS});
    startLiveLocationTracking(msgRef,exp);
    closeAll();
  };
  ov.onclick=e=>{ if(e.target===ov)closeAll(); };
}

async function openLiveLocationViewer(mid,msgRef,m){
  $('locViewModal')?.remove();
  const loc=m.location||{}, isMine=m.uid===me.uid, isLive=!!loc.live;
  const ov=el('div','fixed inset-0 z-[115] bg-black/80 backdrop-blur-sm flex items-end sm:items-center justify-center p-0 sm:p-4');
  ov.id='locViewModal';
  const card=el('div','glass-card w-full max-w-lg h-[88dvh] sm:h-[80vh] rounded-b-none sm:rounded-2xl flex flex-col overflow-hidden shadow-2xl');
  card.innerHTML=`
    <div class="px-4 py-3 border-b border-white/10 flex items-center justify-between shrink-0">
      <h3 class="font-extrabold text-base truncate">${isLive?`Vị trí trực tiếp · ${getShortName(m.uid)}`:'Vị trí đã chia sẻ'}</h3>
      <div class="flex items-center gap-2"><a id="lvGmap" target="_blank" rel="noopener" class="text-xs font-bold text-blue-400 hover:underline">Google Maps ↗</a><button type="button" id="lvClose" class="w-8 h-8 rounded-full bg-[#242526] text-gray-300 text-sm">✕</button></div>
    </div>
    <div id="lvMapBox" class="flex-1 min-h-0 bg-[#101113]"></div>
    <div id="lvFoot" class="p-3.5 border-t border-white/10 shrink-0 ${isMine&&isLive&&!loc.stopped?'':'hidden'}">
      <button type="button" id="lvStopBtn" class="w-full py-2.5 rounded-xl bg-red-600/20 hover:bg-red-600/30 border border-red-500/35 text-red-400 font-extrabold text-sm">Dừng chia sẻ vị trí <div id="lvLeft" class="text-[11px] font-normal"></div></button>
    </div>`;
  ov.append(card); document.body.append(ov);

  let map=null, marker=null, unsub=null, tk=0;
  const closeAll=()=>{ clearInterval(tk); if(unsub)msgRef.child('location').off('value',unsub); ov.remove(); if(map)map.remove(); };
  $('lvClose').onclick=closeAll;

  try{
    const L=await ensureLeafletLoaded();
    const isDark=document.documentElement.getAttribute('data-theme')!=='light';
    map=L.map('lvMapBox',{zoomControl:false}).setView([loc.lat,loc.lon],16);
    if(isDark) map.getContainer().classList.add('leaflet-dark');
    L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png',{maxZoom:19,attribution:'© OpenStreetMap'}).addTo(map);
    marker=L.marker([loc.lat,loc.lon],{icon:makeMapAvatarIcon(L,m.uid)}).addTo(map);
    $('lvGmap').href=`https://www.google.com/maps?q=${loc.lat},${loc.lon}`;

    unsub=msgRef.child('location').on('value',s=>{
      const nl=s.val(); if(!nl)return;
      if(nl.stopped){ $('lvFoot').classList.add('hidden'); return; }
      marker.setLatLng([nl.lat,nl.lon]); map.panTo([nl.lat,nl.lon]);
      $('lvGmap').href=`https://www.google.com/maps?q=${nl.lat},${nl.lon}`;
    });
    if(isMine&&isLive&&loc.expiresAt){
      const upd=()=>{ const mLeft=Math.max(0,Math.ceil((loc.expiresAt-Date.now())/60000)); $('lvLeft').textContent=mLeft?`Còn ${mLeft} phút`:'Đã hết hạn'; };
      upd(); tk=setInterval(upd,15000);
    }
  }catch(_){}

  if($('lvStopBtn')) $('lvStopBtn').onclick=async()=>{
    const k=msgRef.toString();
    if(window._liveLocWatches[k]){ navigator.geolocation.clearWatch(window._liveLocWatches[k]); delete window._liveLocWatches[k]; }
    await msgRef.child('location').update({stopped:true,stoppedAt:Date.now()}).catch(fail);
    closeAll(); showToast('Đã dừng chia sẻ vị trí');
  };
  ov.onclick=e=>{ if(e.target===ov)closeAll(); };
}

async function openChatEventModal(ref){
  const title=await webPrompt('Tên sự kiện nhóm:','VD: Đánh cầu lông tối nay 19h');
  if(!title)return;
  const time=await webPrompt('Thời gian & địa điểm:','VD: 19:00 hôm nay tại Sân 2')||'Sắp diễn ra';
  await ref.push({uid:me.uid,event:{title,time},at:TS}).catch(fail);
}

async function openChatAiImgModal(ref){
  const prompt=await webPrompt('Mô tả hình ảnh AI muốn tạo:','VD: Chú mèo phi hành gia phong cách 3D');
  if(!prompt)return;
  showToast('Đang tạo hình ảnh AI...','blue');
  const url=`https://image.pollinations.ai/prompt/${encodeURIComponent(prompt)}?width=640&height=640&nologo=true`;
  await ref.push({uid:me.uid,text:`✨ Ảnh AI: ${prompt}`,aiImg:url,at:TS}).catch(fail);
}

function openNoteModal(prefillText=''){
  $('noteModal')?.remove();
  const cur=users[me.uid]?.note, hasCur=cur&&cur.text&&(!cur.at||Date.now()-cur.at<86400000);
  const ov=el('div','fixed inset-0 z-[115] bg-black/85 backdrop-blur-sm flex items-center justify-center p-4');
  ov.id='noteModal';
  const card=el('div','glass-card w-full max-w-sm p-5 space-y-4 text-center shadow-2xl');
  card.innerHTML=`
    <div class="flex items-center justify-between">
      <button type="button" id="ntClose" class="text-xs font-bold text-gray-400">Hủy</button>
      <div class="font-extrabold text-base">Ghi chú mới</div>
      <button type="button" id="ntShare" class="text-xs font-extrabold text-blue-400">Chia sẻ</button>
    </div>
    <div class="py-3 flex flex-col items-center">
      <div class="relative z-20 flex flex-col items-start max-w-[230px] -translate-x-4 -mb-2">
        <textarea id="ntInput" rows="1" maxlength="60" placeholder="Chia sẻ suy nghĩ..." class="w-48 sm:w-52 text-center bg-[#2D2E30] text-white placeholder-gray-400 border border-white/15 rounded-3xl px-4 py-2.5 text-sm font-bold outline-none resize-none overflow-hidden shadow-2xl leading-snug"></textarea>
        <span class="w-3 h-3 rounded-full bg-[#2D2E30] border border-white/15 shadow" style="margin-left:34px;margin-top:-4px"></span>
        <span class="w-2 h-2 rounded-full bg-[#2D2E30] border border-white/15 shadow" style="margin-left:44px;margin-top:2px"></span>
      </div>
      <div id="ntAv" class="relative z-10"></div>
    </div>
    <div class="flex justify-center gap-2 text-lg" id="ntEmoRow"></div>
    <div class="text-[11px] text-gray-400">Hiển thị trên Trang cá nhân & Messenger trong 24 giờ</div>
    ${hasCur?'<div class="pt-2 border-t border-white/10"><button type="button" id="ntDel" class="w-full py-2.5 rounded-xl bg-red-500/15 hover:bg-red-500/25 text-red-400 text-xs font-bold">Xóa ghi chú</button></div>':''}`;
  ov.append(card); document.body.append(ov);
  $('ntAv').replaceChildren(makeAvatar(me.uid,'w-24 h-24 text-3xl ring-2 ring-white/40',false));
  const inp=$('ntInput');
  const autoFit=()=>{ inp.style.height='auto'; inp.style.height=Math.min(84,inp.scrollHeight)+'px'; };
  if(prefillText) inp.value=String(prefillText).slice(0,60);
  else if(hasCur) inp.value=cur.text;
  autoFit();
  inp.oninput=autoFit;
  inp.onkeydown=e=>{ if(e.key==='Enter'){ e.preventDefault(); $('ntShare').click(); } };

  ['😊','🔥','☕','🎧','❤️','🏸'].forEach(em=>{
    const b=el('button','w-9 h-9 rounded-full bg-[#242526] hover:bg-white/15',em); b.type='button';
    b.onclick=()=>{ inp.value=(inp.value+' '+em).trim().slice(0,60); autoFit(); inp.focus(); };
    $('ntEmoRow').append(b);
  });

  const refreshAfterNote=()=>{
    if(viewMode==='messages') renderMessagesPage();
    if(viewMode==='profile') renderProfilePage();
    if(typeof renderStories==='function') renderStories();
  };

  $('ntClose').onclick=()=>ov.remove();
  if($('ntDel')) $('ntDel').onclick=async()=>{
    await root.child(`users/${me.uid}/note`).remove().catch(()=>{});
    if(users[me.uid]) delete users[me.uid].note;
    if(cur?.storyId) await root.child(`stories/${cur.storyId}`).remove().catch(()=>{});
    ov.remove(); refreshAfterNote(); showToast('Đã xóa ghi chú');
  };
  $('ntShare').onclick=async()=>{
    const txt=inp.value.trim(); if(!txt)return showToast('Nhập ghi chú của bạn','amber');
    $('ntShare').disabled=true;
    try{
      if(cur?.storyId) await root.child(`stories/${cur.storyId}`).remove().catch(()=>{});
      const stRef=root.child('stories').push();
      await stRef.set({uid:me.uid,caption:txt,isNoteStory:true,bg:'linear-gradient(135deg,#1e293b,#0f172a)',privacy:'public',at:TS});
      await root.child(`users/${me.uid}/note`).set({text:txt,storyId:stRef.key,at:TS});
      (users[me.uid]||(users[me.uid]={})).note={text:txt,storyId:stRef.key,at:Date.now()};
      ov.remove(); refreshAfterNote(); showToast('Đã chia sẻ ghi chú lên Trang cá nhân & Messenger!','emerald');
    }catch(err){ fail(err); $('ntShare').disabled=false; }
  };
  setTimeout(()=>{ inp.focus(); inp.setSelectionRange(inp.value.length,inp.value.length); },60);
  ov.onclick=e=>{ if(e.target===ov)ov.remove(); };
}

function openMessengerNoteSheet(uid,noteObj,hasSt){
  $('friendNoteSheet')?.remove();
  const u=users[uid]||{};
  const ov=el('div','fixed inset-0 z-[115] bg-black/55 flex items-end justify-center');
  ov.id='friendNoteSheet';

  const sheet=el('div','w-full max-w-md rounded-t-3xl bg-[#242526] border-t border-white/10 px-4 pt-2.5 pb-6 space-y-5 shadow-2xl');
  sheet.style.animation='popIn .16s var(--ux-spring)';

  const handle=el('div','w-10 h-1 rounded-full bg-white/30 mx-auto');

  const hd=el('div','flex items-center justify-between gap-2');
  const author=el('div','flex items-center gap-2.5 min-w-0 cursor-pointer');
  author.onclick=()=>{ ov.remove(); openProfilePage(uid); };
  const meta=el('div','min-w-0');
  meta.append(el('div','font-bold text-sm truncate',u.name||'Người dùng'),el('div','text-xs text-gray-400',fmtTime(noteObj.at)));
  author.append(makeAvatar(uid,'w-10 h-10 text-sm',false),meta);

  const hdActs=el('div','flex items-center gap-2 shrink-0');
  const moreB=el('button','w-9 h-9 rounded-full bg-[#3A3B3C] hover:bg-white/15 flex items-center justify-center text-sm');
  moreB.type='button'; moreB.innerHTML='<i class="fas fa-ellipsis-h"></i>';
  moreB.onclick=e=>{
    e.stopPropagation();
    document.querySelectorAll('.chat-menu').forEach(x=>x.remove());
    const menu=el('div','chat-menu'); menu.style.zIndex='125';
    [
      {icon:'fa-expand',label:'Xem dạng Story toàn màn hình',onClick:()=>{ ov.remove(); openFriendNoteSheet(uid,noteObj,hasSt,true); }},
      ...(hasSt?[{icon:'fa-play-circle',label:'Xem Story 24h',onClick:()=>{ ov.remove(); openUserStories(uid); }}]:[]),
      {icon:'fa-comment-dots',label:'Mở đoạn chat',onClick:()=>{ ov.remove(); msgPageKey='u:'+uid; renderMessagesPage(); }},
      {icon:'fa-user',label:'Xem trang cá nhân',onClick:()=>{ ov.remove(); openProfilePage(uid); }},
      {icon:'fa-copy',label:'Sao chép vào ghi chú của bạn',onClick:()=>{ ov.remove(); openNoteModal(noteObj.text); }}
    ].forEach(it=>{
      const b=el('button','chat-menu-item'); b.append(el('i',`fas ${it.icon}`),el('span','',it.label));
      b.onclick=()=>{ menu.remove(); it.onClick(); }; menu.append(b);
    });
    positionMenu(menu,moreB.getBoundingClientRect(),false);
    setTimeout(()=>document.addEventListener('click',function h(ev){ if(!menu.contains(ev.target)){ menu.remove(); document.removeEventListener('click',h); } }),40);
  };
  const addB=el('button','w-9 h-9 rounded-full bg-white text-gray-900 hover:bg-gray-200 flex items-center justify-center text-base font-bold');
  addB.type='button'; addB.title='Tạo ghi chú mới'; addB.innerHTML='<i class="fas fa-plus"></i>';
  addB.onclick=()=>{ ov.remove(); openNoteModal(); };
  hdActs.append(moreB,addB);
  hd.append(author,hdActs);

  const center=el('div','py-2 flex flex-col items-center');
  const bubbleWrap=el('div','flex flex-col items-center max-w-[88%]');
  const bubble=el('div','px-4 py-2.5 rounded-3xl bg-[#3A3B3C] text-sm font-bold text-center shadow-md break-words',noteObj.text);
  const tip=el('span','w-3 h-3 bg-[#3A3B3C] rotate-45 -mt-1.5');
  bubbleWrap.append(bubble,tip);
  const bigAv=el('div','mt-1.5 cursor-pointer');
  bigAv.append(makeAvatar(uid,'w-24 h-24 text-3xl',false));
  bigAv.onclick=()=>{ ov.remove(); openProfilePage(uid); };
  center.append(bubbleWrap,bigAv);

  const sendReply=async txt=>{
    await root.child('chats/'+roomOf(uid)).push({uid:me.uid,text:`💬 Trả lời ghi chú "${noteObj.text}": ${txt}`,at:TS}).catch(fail);
    ov.remove(); showToast('Đã gửi tới '+(u.name||'người dùng'),'emerald');
  };

  const bot=el('div','flex items-center gap-2.5 overflow-x-auto no-scrollbar pt-1');
  const form=el('form','flex items-center bg-[#3A3B3C] rounded-full pl-4 pr-1.5 py-1.5 min-w-[215px] flex-1 shrink-0 gap-2');
  const inp=el('input','w-0 flex-1 bg-transparent text-sm outline-none placeholder-gray-400');
  inp.placeholder='Gửi tin nhắn'; inp.maxLength=300;
  const emoB=el('button','w-7 h-7 rounded-full bg-[#1877F2] text-white flex items-center justify-center text-sm shrink-0');
  emoB.type='button'; emoB.innerHTML='<i class="fas fa-smile"></i>';
  emoB.onclick=e=>{
    e.stopPropagation();
    document.querySelectorAll('.u477-pk').forEach(x=>x.remove());
    const pk=el('div','u477-pk space-y-2'), grid=el('div','u477-g'); pk.style.zIndex='130';
    EMO_CATS.flatMap(c=>c.list).slice(0,32).forEach(em=>{ const b=el('button','u477-e',em); b.type='button'; b.onclick=ev=>{ ev.stopPropagation(); inp.value+=em; inp.focus(); pk.remove(); }; grid.append(b); });
    pk.append(grid); positionMenu(pk,emoB.getBoundingClientRect(),true);
    setTimeout(()=>document.addEventListener('click',function h(ev){ if(!pk.contains(ev.target)){ pk.remove(); document.removeEventListener('click',h); } }),40);
  };
  form.onsubmit=e=>{ e.preventDefault(); const t=inp.value.trim(); if(t)sendReply(t); };
  form.append(inp,emoB);

  const reacts=el('div','flex items-center gap-2 shrink-0');
  ['❤️','😆','😮','😢','😡','👍'].forEach(em=>{
    const b=el('button','w-9 h-9 rounded-full flex items-center justify-center text-[28px] leading-none hover:scale-110 transition shrink-0',em);
    b.type='button'; b.onclick=()=>sendReply(em);
    reacts.append(b);
  });

  bot.append(form,reacts);
  sheet.append(handle,hd,center,bot);
  ov.append(sheet);
  ov.onclick=e=>{ if(e.target===ov)ov.remove(); };
  document.body.append(ov);
}

function openFriendNoteSheet(uid,noteObj,hasSt,forceFull=false){
  if(!forceFull&&viewMode==='messages') return openMessengerNoteSheet(uid,noteObj,hasSt);
  $('friendNoteSheet')?.remove();
  const u=users[uid]||{}, avSrc=safeImg(u.avatar);
  const ov=el('div','fixed inset-0 z-[115] bg-black flex items-center justify-center sm:p-4');
  ov.id='friendNoteSheet';

  const card=el('div','relative w-full max-w-[420px] h-[100dvh] sm:h-[88vh] sm:rounded-3xl overflow-hidden flex flex-col justify-between bg-[#141518] text-white shadow-2xl');
  card.style.animation='popIn .18s var(--ux-spring)';

  const bgLayer=el('div','absolute inset-0 pointer-events-none overflow-hidden');
  if(avSrc){
    const bgImg=el('img','w-full h-full object-cover scale-125 opacity-60');
    bgImg.src=avSrc; bgImg.style.filter='blur(44px) saturate(140%)';
    bgLayer.append(bgImg);
  }else{
    const orb=el('div','w-full h-full');
    orb.style.background='radial-gradient(circle at 50% 42%,rgba(120,126,138,.78),rgba(20,21,24,.96) 72%)';
    bgLayer.append(orb);
  }
  const shade=el('div','absolute inset-0 pointer-events-none');
  shade.style.background='linear-gradient(180deg,rgba(0,0,0,.35) 0%,rgba(0,0,0,.05) 38%,rgba(0,0,0,.55) 100%)';

  const topArea=el('div','relative z-20 px-3.5 pt-3 space-y-2.5');
  topArea.innerHTML=`
    <div class="h-0.5 w-full rounded-full bg-white/30 overflow-hidden"><div class="h-full w-full bg-white/85 rounded-full"></div></div>
    <div class="flex items-center justify-between gap-2">
      <div id="fnsAuthor" class="flex items-center gap-2.5 min-w-0 cursor-pointer">
        <div id="fnsAv"></div>
        <div class="flex items-center gap-1.5 min-w-0">
          <span id="fnsName" class="font-bold text-sm truncate"></span>
          <span class="text-xs text-white/75 shrink-0">${fmtTime(noteObj.at)}</span>
        </div>
      </div>
      <div class="flex items-center gap-2 shrink-0">
        <button type="button" id="fnsMore" class="w-8 h-8 rounded-full hover:bg-white/15 flex items-center justify-center text-base"><i class="fas fa-ellipsis-h"></i></button>
        <button type="button" id="fnsClose" class="w-8 h-8 rounded-full hover:bg-white/15 flex items-center justify-center text-lg"><i class="fas fa-times"></i></button>
      </div>
    </div>
    <div class="flex items-center gap-2">
      <span class="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-black/45 backdrop-blur-md text-[11px] font-bold text-white/95"><i class="fas fa-comment-dots text-[10px]"></i><span>Ghi chú</span></span>
      ${hasSt?'<button type="button" id="fnsSt" class="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-emerald-500/80 hover:bg-emerald-500 text-[11px] font-bold text-white">✨ Xem Story</button>':''}
    </div>`;

  const centerArea=el('div','relative z-10 flex-1 flex flex-col items-center justify-center px-6 pb-8');
  const thoughtWrap=el('div','relative z-20 flex flex-col items-start max-w-[78%] -translate-x-5 -mb-3');
  const bubble=el('div','px-5 py-3 rounded-3xl bg-white text-gray-900 font-bold text-sm sm:text-base text-center shadow-2xl break-words');
  bubble.textContent=noteObj.text;
  thoughtWrap.append(
    bubble,
    el('span','w-3.5 h-3.5 rounded-full bg-white shadow-md ml-8 -mt-1.5'),
    el('span','w-2 h-2 rounded-full bg-white shadow-md ml-11 mt-0.5')
  );
  const bigAv=el('div','mt-1 cursor-pointer rounded-full ring-2 ring-white/85 shadow-2xl');
  bigAv.append(makeAvatar(uid,'w-36 h-36 sm:w-40 sm:h-40 text-5xl',false));
  bigAv.onclick=()=>{ ov.remove(); openProfilePage(uid); };
  centerArea.append(thoughtWrap,bigAv);

  const copyBtn=el('button','absolute right-3.5 bottom-36 z-20 flex flex-col items-center group');
  copyBtn.type='button';
  const copyLbl=el('div','px-3 py-1.5 rounded-2xl bg-[#242526]/90 backdrop-blur-md text-[11px] font-bold text-white leading-tight text-left shadow-xl border border-white/10 mb-1.5 max-w-[112px]','Sao chép vào ghi...');
  const myAvWrap=el('div','relative');
  myAvWrap.append(makeAvatar(me.uid,'w-14 h-14 text-lg ring-2 ring-white/40 shadow-xl',false));
  const repIc=el('span','absolute -bottom-0.5 -right-0.5 w-6 h-6 rounded-full bg-[#242526] border border-white/25 flex items-center justify-center text-[10px] text-white shadow');
  repIc.innerHTML='<i class="fas fa-sync-alt"></i>';
  myAvWrap.append(repIc);
  copyBtn.append(copyLbl,myAvWrap);
  copyBtn.onclick=()=>{ ov.remove(); openNoteModal(noteObj.text); };

  const botArea=el('div','relative z-20 px-3 pb-5 pt-2 space-y-3 bg-gradient-to-t from-black/85 via-black/45 to-transparent');
  const quickRow=el('div','flex items-center justify-center gap-2','');
  const sendReply=async txt=>{
    await root.child('chats/'+roomOf(uid)).push({uid:me.uid,text:`💬 Trả lời ghi chú "${noteObj.text}": ${txt}`,at:TS}).catch(fail);
    ov.remove(); showToast('Đã gửi tới '+(u.name||'người dùng'),'emerald');
  };
  ['👏','😮','🔥','🙏','😭'].forEach(em=>{
    const b=el('button','px-3 py-1.5 rounded-full bg-white/15 hover:bg-white/25 backdrop-blur-md text-xl transition hover:scale-110 shadow',em);
    b.type='button'; b.onclick=()=>sendReply(em);
    quickRow.append(b);
  });

  const bar=el('div','flex items-center gap-2 overflow-x-auto no-scrollbar py-0.5');
  const addB=el('button','w-10 h-10 rounded-full bg-[#242526]/90 hover:bg-white/20 flex items-center justify-center text-white text-base shrink-0');
  addB.type='button'; addB.title='Tạo ghi chú mới'; addB.innerHTML='<i class="fas fa-plus-circle"></i>';
  addB.onclick=()=>{ ov.remove(); openNoteModal(); };

  const form=el('form','flex-1 min-w-[175px] shrink-0');
  const inp=el('input','w-full bg-[#242526]/90 border border-white/10 rounded-full px-4 py-2.5 text-sm text-white placeholder-white/60 outline-none focus:border-blue-500');
  inp.placeholder='Gửi tin nhắn...'; inp.maxLength=300;
  form.onsubmit=e=>{ e.preventDefault(); const t=inp.value.trim(); if(t)sendReply(t); };
  form.append(inp);

  const rRow=el('div','flex items-center gap-1.5 shrink-0');
  const heartB=el('button','w-10 h-10 rounded-full bg-gradient-to-tr from-rose-600 to-pink-500 flex items-center justify-center shadow hover:scale-110 transition shrink-0');
  heartB.type='button'; heartB.innerHTML='<i class="fas fa-heart text-white text-base"></i>';
  heartB.onclick=()=>sendReply('❤️');

  const likeB=el('button','w-10 h-10 rounded-full bg-[#1877F2] flex items-center justify-center shadow hover:scale-110 transition shrink-0');
  likeB.type='button'; likeB.innerHTML='<i class="fas fa-thumbs-up text-white text-base"></i>';
  likeB.onclick=()=>sendReply('👍');

  rRow.append(heartB,likeB);
  ['😆','🥰','😮','😢','😡'].forEach(em=>{
    const b=el('button','w-10 h-10 rounded-full flex items-center justify-center text-[32px] leading-none hover:scale-110 transition shrink-0',em);
    b.type='button'; b.onclick=()=>sendReply(em);
    rRow.append(b);
  });

  bar.append(addB,form,rRow);
  botArea.append(quickRow,bar);
  card.append(bgLayer,shade,topArea,centerArea,copyBtn,botArea);
  ov.append(card); document.body.append(ov);

  $('fnsAv').replaceChildren(makeAvatar(uid,'w-9 h-9 text-xs',false));
  $('fnsName').textContent=u.name||'Người dùng';
  $('fnsAuthor').onclick=()=>{ ov.remove(); openProfilePage(uid); };
  $('fnsClose').onclick=()=>ov.remove();
  if($('fnsSt')) $('fnsSt').onclick=()=>{ ov.remove(); openUserStories(uid); };
  $('fnsMore').onclick=e=>{
    e.stopPropagation();
    document.querySelectorAll('.chat-menu').forEach(x=>x.remove());
    const menu=el('div','chat-menu'); menu.style.zIndex='125';
    [
      {icon:'fa-comment-dots',label:'Mở đoạn chat',onClick:()=>{ ov.remove(); msgPageKey='u:'+uid; renderMessagesPage(); }},
      {icon:'fa-user',label:'Xem trang cá nhân',onClick:()=>{ ov.remove(); openProfilePage(uid); }},
      {icon:'fa-copy',label:'Sao chép vào ghi chú của bạn',onClick:()=>{ ov.remove(); openNoteModal(noteObj.text); }}
    ].forEach(it=>{
      const b=el('button','chat-menu-item'); b.append(el('i',`fas ${it.icon}`),el('span','',it.label));
      b.onclick=()=>{ menu.remove(); it.onClick(); }; menu.append(b);
    });
    positionMenu(menu,$('fnsMore').getBoundingClientRect(),false);
    setTimeout(()=>document.addEventListener('click',function h(ev){ if(!menu.contains(ev.target)){ menu.remove(); document.removeEventListener('click',h); } }),40);
  };
  ov.onclick=e=>{ if(e.target===ov)ov.remove(); };
}

function buildMessengerMenuTab(body,titleH2,backBtn,rightActs){
  const u=users[me.uid]||{}, sub=_msgMenuSub||'main';
  const goSub=s=>{ _msgMenuSub=s; renderMessagesPage(); };
  const mkGroup=(rows)=>{
    const box=el('div','rounded-2xl bg-[#242526] border border-white/10 divide-y divide-white/10 overflow-hidden');
    rows.forEach(r=>box.append(r)); return box;
  };
  const mkRow=(ic,title,subTxt,rightVal,onClick,danger=false)=>{
    const b=el('button',`w-full flex items-center justify-between gap-3 px-3.5 py-3 hover:bg-white/5 text-left ${danger?'text-red-400':''}`);
    b.type='button';
    const l=el('div','flex items-center gap-3 min-w-0 flex-1');
    if(ic){
      const iconS=el('span','w-8 h-8 rounded-full bg-white/10 flex items-center justify-center text-sm shrink-0');
      iconS.innerHTML=`<i class="fas ${ic}"></i>`;
      l.append(iconS);
    }
    const d=el('div','min-w-0');
    d.append(el('div','text-sm font-bold truncate',title));
    if(subTxt) d.append(el('div','text-[11px] text-gray-400 truncate mt-0.5',subTxt));
    l.append(d);
    const rt=el('div','flex items-center gap-2 shrink-0 text-xs text-gray-400');
    if(rightVal) rt.append(el('span','font-semibold',rightVal));
    rt.append(el('i','fas fa-chevron-right text-[11px]'));
    b.append(l,rt); b.onclick=onClick; return b;
  };

  if(sub==='main'){
    titleH2.innerHTML='<span class="text-2xl font-extrabold">Menu</span>';
    const profCard=el('div','rounded-2xl bg-[#242526] border border-white/10 divide-y divide-white/10 overflow-hidden');
    const pRow=el('button','w-full flex items-center justify-between gap-3 px-3.5 py-3 hover:bg-white/5 text-left'); pRow.type='button';
    const pl=el('div','flex items-center gap-3 min-w-0');
    pl.append(makeAvatar(me.uid,'w-10 h-10 text-sm',false),(()=>{const d=el('div','min-w-0');d.append(el('div','font-bold text-sm truncate',u.name||'Bạn'),el('div','text-xs text-gray-400 truncate','Xem trang cá nhân S-Chat'));return d;})());
    pRow.append(pl,el('i','fas fa-chevron-right text-xs text-gray-400'));
    pRow.onclick=()=>openProfilePage(me.uid);
    profCard.append(pRow,mkRow('fa-cog','Cài đặt','', '',()=>goSub('settings')));
    body.append(
      profCard,
      mkGroup([
        mkRow('fa-users','Nhóm cộng đồng','', '',()=>openGroupsPage()),
        mkRow('fa-archive','Kho lưu trữ đoạn chat','', '',()=>goSub('archived'))
      ]),
      mkGroup([
        mkRow('fa-user-plus','Lời mời kết bạn','',Object.keys(friendReqs||{}).length?String(Object.keys(friendReqs||{}).length):'',()=>{msgMobTab='people';_msgMobPeopleTab='reqs';renderMessagesPage();}),
        mkRow('fa-heart','Hẹn hò trên S-Chat','', '',()=>openDatingPage()),
        mkRow('fa-satellite-dish','Rada bạn gần','', '',()=>openRadarPage()),
        mkRow('fa-home','Bảng tin S-Chat','', '',()=>goHome('all'))
      ])
    );
    return;
  }

  backBtn.onclick=()=>goSub(sub==='settings'?'main':'settings');
  rightActs.replaceChildren();
  const homeB=el('button','px-3 py-1.5 rounded-full bg-blue-600/15 text-blue-400 text-xs font-bold flex items-center gap-1.5');
  homeB.innerHTML='<i class="fas fa-home"></i><span>Bảng tin</span>'; homeB.onclick=()=>goHome('all');
  rightActs.append(homeB);

  if(sub==='settings'){
    titleH2.innerHTML='<span class="text-xl font-extrabold">Cài đặt</span>';
    const top=el('div','flex flex-col items-center gap-2 py-2 text-center');
    const avW=el('div','relative cursor-pointer'); avW.append(makeAvatar(me.uid,'w-20 h-20 text-2xl',false),el('span','absolute bottom-0 right-0 w-7 h-7 rounded-full bg-[#242526] border border-white/15 flex items-center justify-center text-xs','📷'));
    avW.onclick=()=>openProfileModal('main');
    const vPf=el('button','px-3.5 py-1 rounded-full bg-[#242526] border border-white/10 text-xs font-bold','Xem trang cá nhân');
    vPf.onclick=()=>openProfilePage(me.uid);
    top.append(avW,el('div','font-extrabold text-lg',u.name||'Bạn'),vPf);

    const accBtn=el('div','rounded-2xl bg-[#242526] border border-white/10 overflow-hidden');
    accBtn.append(mkRow('fa-user-shield','Trung tâm tài khoản S-Chat','Mật khẩu, bảo mật, thiết bị đăng nhập','',()=>{ if(typeof openAccountCenter==='function')openAccountCenter('home'); }));

    const darkLbl=theme==='dark'?'Bật':(theme==='light'?'Tắt':'Hệ thống');
    const actLbl=u.hidePresence?'Tắt':'Bật';
    body.append(
      top,
      el('div','text-xs font-bold text-gray-400 px-1','Tài khoản của bạn'),
      accBtn,
      mkGroup([
        mkRow('fa-circle','Trạng thái hoạt động','',actLbl,()=>goSub('activity')),
        mkRow('fa-moon','Chế độ tối','',darkLbl,()=>goSub('dark')),
        mkRow('fa-palette','Giao diện','Màu chủ đề ứng dụng','',()=>goSub('theme')),
        mkRow('fa-universal-access','Trợ năng','Chế độ thu gọn','',()=>goSub('accessibility')),
        mkRow('fa-shield-alt','Quyền riêng tư và an toàn','Thiết bị đăng nhập, chặn, bảo mật','',()=>goSub('privacy'))
      ]),
      el('div','text-xs font-bold text-gray-400 px-1','Tùy chọn & Hỗ trợ'),
      mkGroup([
        mkRow('fa-bell','Thông báo & âm thanh','','Bật',()=>openSettingsPage('notifs')),
        mkRow('fa-exclamation-circle','Báo cáo sự cố','','',()=>{ if(typeof openReportModal==='function')openReportModal(); }),
        mkRow('fa-sign-out-alt','Đăng xuất','','',()=>logoutNow(),true)
      ])
    );
  }else if(sub==='activity'){
    titleH2.innerHTML='<span class="text-lg font-extrabold">Trạng thái hoạt động</span>';
    const isOn=!u.hidePresence;
    const row=el('label','p-4 rounded-2xl bg-[#242526] border border-white/10 flex items-center justify-between gap-3 cursor-pointer');
    row.innerHTML=`<span class="text-sm font-bold">Hiển thị khi bạn đang hoạt động</span><input type="checkbox" ${isOn?'checked':''} class="u433-in"><span class="u433-sw"></span>`;
    row.querySelector('input').onchange=async e=>{
      const on=e.target.checked;
      await root.child(`users/${me.uid}`).update({hidePresence:on?null:true}).catch(fail);
      await root.child(`users/${me.uid}/presence`).update({online:on,lastSeen:TS}).catch(()=>{});
      showToast(on?'Đã bật trạng thái hoạt động':'Đã tắt trạng thái hoạt động');
      renderMessagesPage();
    };
    body.append(row,el('p','text-xs text-gray-400 px-1 leading-relaxed','Khi tắt, bạn bè sẽ không thấy chấm xanh đang hoạt động của bạn trên S-Chat và Tin nhắn.'));
  }else if(sub==='dark'){
    titleH2.innerHTML='<span class="text-xl font-extrabold">Chế độ tối</span>';
    const box=el('div','rounded-2xl bg-[#242526] border border-white/10 divide-y divide-white/10 overflow-hidden');
    [['dark','Bật'],['light','Tắt'],['auto','Hệ thống']].forEach(([v,lb])=>{
      const r=el('button','w-full flex items-center justify-between px-4 py-3.5 hover:bg-white/5 text-sm font-bold'); r.type='button';
      r.append(el('span','',lb),el('span','text-blue-400',theme===v?'✓':''));
      r.onclick=()=>{ setThemeMode(v); renderMessagesPage(); };
      box.append(r);
    });
    body.append(box);
  }else if(sub==='theme'){
    titleH2.innerHTML='<span class="text-lg font-extrabold">Chủ đề của ứng dụng</span>';
    const curAcc=localStorage.getItem('accentColor')||'#1877F2';
    const COLORS=[['#1877F2','Xanh S-Chat mặc định'],['#6A57F2','Tím kính (Lucian)'],['#7C3AED','Tím thạch anh'],['#DB2777','Hồng hoa đăng'],['#DC2626','Đỏ cherry'],['#059669','Xanh cỏ ba lá'],['#0EA5E9','Xanh da trời'],['#D97706','Hổ phách']];
    const box=el('div','rounded-2xl bg-[#242526] border border-white/10 divide-y divide-white/10 overflow-hidden');
    COLORS.forEach(([hex,name])=>{
      const r=el('button','w-full flex items-center justify-between px-4 py-3 hover:bg-white/5 text-sm font-bold'); r.type='button';
      const l=el('div','flex items-center gap-3'); const dot=el('span','w-6 h-6 rounded-full'); dot.style.background=hex;
      l.append(dot,el('span','',name)); r.append(l,el('span','text-blue-400',curAcc===hex?'✓':''));
      r.onclick=()=>{ localStorage.setItem('accentColor',hex); applyTheme(); renderMessagesPage(); showToast('Đã đổi màu chủ đề','emerald'); };
      box.append(r);
    });
    body.append(box);
  }else if(sub==='accessibility'){
    titleH2.innerHTML='<span class="text-xl font-extrabold">Trợ năng</span>';
    const cmp=localStorage.getItem('compactMode')==='1';
    const row=el('label','p-4 rounded-2xl bg-[#242526] border border-white/10 flex items-center justify-between gap-3 cursor-pointer');
    row.innerHTML=`<div><div class="text-sm font-bold">Chế độ thu gọn</div><div class="text-xs text-gray-400">Hiển thị nhiều đoạn chat và nội dung hơn</div></div><input type="checkbox" ${cmp?'checked':''} class="u433-in"><span class="u433-sw"></span>`;
    row.querySelector('input').onchange=e=>{ setCompactMode(e.target.checked); renderMessagesPage(); };
    body.append(row);
  }else if(sub==='privacy'){
    titleH2.innerHTML='<span class="text-lg font-extrabold">Quyền riêng tư và an toàn</span>';
    const blkCnt=Object.keys(u.blocked||{}).length;
    body.append(
      el('div','text-xs font-bold text-gray-400 px-1','Bảo mật'),
      mkGroup([
        mkRow('fa-laptop','Nơi bạn đăng nhập','Xem thiết bị đã đăng nhập','',()=>{ if(typeof openWhereLoggedInModal==='function')openWhereLoggedInModal(); }),
        mkRow('fa-shield-alt','Kiểm tra bảo mật','Bảo vệ tài khoản S-Chat','',()=>{ if(typeof openSecurityCheckModal==='function')openSecurityCheckModal(); }),
        mkRow('fa-key','Đổi mật khẩu','','',()=>{ if(typeof openChangePasswordModal==='function')openChangePasswordModal(); })
      ]),
      el('div','text-xs font-bold text-gray-400 px-1','Người có thể liên hệ với bạn'),
      mkGroup([
        mkRow('fa-ban','Trang cá nhân đã chặn','',String(blkCnt),()=>openSettingsPage('blocking')),
        mkRow('fa-circle','Trạng thái hoạt động','',u.hidePresence?'Tắt':'Bật',()=>goSub('activity'))
      ])
    );
  }else if(sub==='archived'){
    titleH2.innerHTML='<span class="text-lg font-extrabold">Kho lưu trữ đoạn chat</span>';
    const archKeys=Object.keys(chatMeta||{}).filter(k=>chatMeta[k]?.archived);
    if(!archKeys.length) return body.append(el('div','glass-card p-8 text-center text-xs text-gray-400','Chưa có đoạn chat nào được lưu trữ.'));
    archKeys.forEach(k=>{
      const isG=k.startsWith('g:'), id=k.slice(2), nm=isG?(groups[id]?.name||'Nhóm'):(users[id]?.name||'Người dùng');
      const r=el('div','p-3 rounded-2xl bg-[#242526] border border-white/10 flex items-center justify-between gap-2');
      const l=el('div','flex items-center gap-2.5 min-w-0'); l.append(isG?makeGroupAvatar(groups[id]||{},'w-10 h-10 text-xs'):makeAvatar(id,'w-10 h-10 text-xs'),el('span','text-sm font-bold truncate',nm));
      const b=el('button','px-3 py-1.5 rounded-xl bg-blue-600/20 text-blue-400 text-xs font-bold shrink-0','Bỏ lưu trữ');
      b.onclick=()=>{ delete chatMeta[k].archived; saveMeta(); renderFriends(); renderMessagesPage(); };
      r.append(l,b); body.append(r);
    });
  }
}