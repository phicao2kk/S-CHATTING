let cpLayout='classic', cpSelectedFiles=[];
function setCpLayout(ly){
  cpLayout=ly||'classic';
  document.querySelectorAll('.cpl-btn').forEach(b=>{
    const on=b.dataset.cpl===cpLayout;
    b.className=`cpl-btn py-2 rounded-xl transition ${on?'bg-blue-600 text-white':'bg-[#242526] text-gray-300 hover:bg-white/10'}`;
  });
  renderPostPreviewGrid();
}
function addPostPhotos(fileList){
  const incoming=[...(fileList||[])].filter(f=>f&&f.type?.startsWith('image/'));
  if(!incoming.length)return;
  incoming.forEach(f=>{
    if(cpSelectedFiles.length<8) cpSelectedFiles.push({file:f,url:URL.createObjectURL(f),caption:'',dataUrl:''});
  });
  if(cpSelectedFiles.length){
    $('postPreviewWrap').classList.remove('hidden');
    setCpLayout(cpLayout);
    syncCpTextWrap();
  }
}
function renderPostPreviewGrid(){
  const grid=$('postPreviewGrid'); if(!grid)return;
  grid.replaceChildren();
  const cnt=cpSelectedFiles.length;
  if(!cnt){ $('postPreviewWrap').classList.add('hidden'); $('cpLayoutPicker')?.classList.add('hidden'); syncCpTextWrap(); return; }
  if($('cpEditPhotosLbl')) $('cpEditPhotosLbl').textContent=cnt>1?`Chỉnh sửa (${cnt})`:'Chỉnh sửa';
  const urls=cpSelectedFiles.map(x=>x.dataUrl||x.url);
  const mkThumb=(src,cls,idx)=>{
    const im=el('img',cls+' cursor-pointer'); im.src=src;
    im.onclick=()=>openCpEditPhotosModal(idx);
    return im;
  };
  if(cnt===1){
    grid.className='grid grid-cols-1 gap-1';
    grid.append(mkThumb(urls[0],'w-full max-h-64 object-contain bg-black/40',0));
  }else if(cpLayout==='columns'&&cnt<=4){
    grid.className=`grid gap-1 ${cnt===3?'grid-cols-3':'grid-cols-2'}`;
    urls.forEach((u,i)=>grid.append(mkThumb(u,'w-full h-44 object-cover',i)));
  }else if(cpLayout==='frame'&&cnt>=3){
    grid.className='space-y-1';
    const top=mkThumb(urls[0],'w-full h-44 object-cover',0);
    const bot=el('div',`grid gap-1 ${cnt===3?'grid-cols-2':'grid-cols-3'}`);
    urls.slice(1,4).forEach((u,i)=>bot.append(mkThumb(u,'w-full h-28 object-cover',i+1)));
    grid.append(top,bot);
  }else if(cnt===3){
    grid.className='grid grid-cols-2 gap-1 h-64';
    grid.append(
      mkThumb(urls[0],'w-full h-full object-cover row-span-2',0),
      mkThumb(urls[1],'w-full h-full object-cover',1),
      mkThumb(urls[2],'w-full h-full object-cover',2)
    );
  }else{
    grid.className='grid grid-cols-2 gap-1';
    urls.slice(0,4).forEach((u,idx)=>{
      const box=el('div','relative h-36 overflow-hidden cursor-pointer');
      box.onclick=()=>openCpEditPhotosModal(idx);
      const im=el('img','w-full h-full object-cover'); im.src=u; box.append(im);
      if(idx===3&&cnt>4) box.append(el('div','absolute inset-0 bg-black/60 text-white font-extrabold text-xl flex items-center justify-center','+'+(cnt-4)));
      grid.append(box);
    });
  }
  $('cpLayoutPicker')?.classList.toggle('hidden',cnt<2);
}
function openCpEditPhotosModal(focusIdx=0){
  $('cpEditPhotosModal')?.remove();
  const ov=el('div','fixed inset-0 z-[120] bg-[#0F1012] sm:bg-black/85 sm:backdrop-blur-sm flex items-center justify-center p-0 sm:p-4');
  ov.id='cpEditPhotosModal';
  const card=el('div','glass-card w-full max-w-lg h-[100dvh] sm:h-[86vh] sm:rounded-2xl rounded-none flex flex-col overflow-hidden shadow-2xl');
  card.innerHTML=`
    <div class="safe-top px-4 py-3 border-b border-white/10 flex items-center justify-between shrink-0 bg-[#18191B]">
      <span class="w-12"></span>
      <h3 class="font-extrabold text-base">Chỉnh sửa (${cpSelectedFiles.length})</h3>
      <button type="button" id="cpeDoneBtn" class="text-sm font-extrabold text-blue-400">Xong</button>
    </div>
    <div id="cpeList" class="p-3 sm:p-4 space-y-4 overflow-y-auto flex-1"></div>`;
  ov.append(card); document.body.append(ov);

  const draw=()=>{
    const list=$('cpeList'); if(!list)return;
    list.replaceChildren();
    card.querySelector('h3').textContent=`Chỉnh sửa (${cpSelectedFiles.length})`;
    if(!cpSelectedFiles.length){ ov.remove(); renderPostPreviewGrid(); return; }
    cpSelectedFiles.forEach((item,idx)=>{
      const box=el('div','rounded-2xl overflow-hidden bg-[#18191B] border border-white/10 space-y-2');
      box.id=`cpeItem_${idx}`;
      const imgWrap=el('div','relative bg-black');
      const im=el('img','w-full max-h-80 object-contain mx-auto'); im.src=item.dataUrl||item.url;
      const topActs=el('div','absolute top-2.5 inset-x-2.5 flex items-center justify-between');
      const edB=el('button','px-3 py-1.5 rounded-xl bg-black/75 hover:bg-black text-white text-xs font-bold border border-white/15 flex items-center gap-1.5');
      edB.type='button'; edB.innerHTML='<i class="fas fa-crop-alt"></i><span>Chỉnh sửa</span>';
      edB.onclick=()=>{
        if(typeof openChatPhotoEditor!=='function') return showToast('Trình chỉnh sửa đang tải','amber');
        openChatPhotoEditor({
          file:item.dataUrl?null:item.file,
          src:item.dataUrl||'',
          onSend:newDataUrl=>{
            cpSelectedFiles[idx].dataUrl=newDataUrl;
            cpSelectedFiles[idx].url=newDataUrl;
            draw(); renderPostPreviewGrid();
          }
        });
      };
      const rmB=el('button','w-8 h-8 rounded-full bg-black/75 hover:bg-red-600 text-white border border-white/15 flex items-center justify-center text-sm','✕');
      rmB.type='button'; rmB.title='Gỡ ảnh này';
      rmB.onclick=()=>{ const rm=cpSelectedFiles.splice(idx,1)[0]; if(rm?.url?.startsWith('blob:'))URL.revokeObjectURL(rm.url); draw(); renderPostPreviewGrid(); };
      topActs.append(edB,rmB);
      imgWrap.append(im,topActs);

      const cap=el('input','w-full bg-transparent px-3.5 py-2.5 text-sm outline-none placeholder-gray-400 border-t border-white/10');
      cap.placeholder='Thêm chú thích...'; cap.maxLength=300; cap.value=item.caption||'';
      cap.oninput=()=>{ item.caption=cap.value; };
      box.append(imgWrap,cap);
      list.append(box);
    });
  };
  draw();
  if(focusIdx>0) setTimeout(()=>$(`cpeItem_${focusIdx}`)?.scrollIntoView({behavior:'smooth',block:'start'}),40);
  $('cpeDoneBtn').onclick=()=>{ ov.remove(); renderPostPreviewGrid(); };
  ov.onclick=e=>{ if(e.target===ov){ ov.remove(); renderPostPreviewGrid(); } };
}
$('postPhoto').onchange=e=>{
  addPostPhotos(e.target.files);
  e.target.value='';
};
function clearPostPhoto(){
  cpLayout='classic';
  cpSelectedFiles.forEach(x=>{ if(x.url&&x.url.startsWith('blob:'))URL.revokeObjectURL(x.url); });
  cpSelectedFiles=[];
  $('postPhoto').value=''; $('postPreviewGrid').replaceChildren();
  $('cpLayoutPicker')?.classList.add('hidden'); $('postPreviewWrap').classList.add('hidden');
  syncCpTextWrap();
}
let currentFeeling='', feelTab='feeling';
const FEELINGS=[['😊','hạnh phúc'],['😇','có phúc'],['🥰','được yêu'],['😔','buồn'],['😍','đáng yêu'],['😁','biết ơn'],['🤩','hào hứng'],['💞','đang yêu'],['🤪','điên'],['😌','cảm kích'],['😄','sung sướng'],['🥳','tuyệt vời'],['😜','khờ khạo'],['🎉','vui vẻ'],['😎','ngầu'],['😴','thư giãn'],['🙂','thú vị'],['💪','tích cực'],['☕','thoải mái']];
const ACTIVITIES=[['🎮','Đang chơi game'],['🏸','Đang chơi cầu lông'],['🎧','Đang nghe nhạc'],['☕','Đang uống cà phê'],['✈️','Đang đi du lịch'],['📚','Đang đọc sách'],['🎬','Đang xem phim'],['💻','Đang làm việc'],['🍜','Đang ăn uống'],['🏃','Đang tập thể dục']];
function openFeelingModal(){ $('feelSearch').value=''; setFeelTab('feeling'); $('feelingModal').classList.remove('hidden'); }
function setFeelTab(t){
  feelTab=t;
  $('feelTabF').className=`pb-2 border-b-2 ${t==='feeling'?'border-blue-500 text-blue-400':'border-transparent text-gray-400'}`;
  $('feelTabA').className=`pb-2 border-b-2 ${t==='activity'?'border-blue-500 text-blue-400':'border-transparent text-gray-400'}`;
  drawFeelGrid();
}
function drawFeelGrid(){
  const kw=$('feelSearch').value.trim().toLowerCase(), list=(feelTab==='feeling'?FEELINGS:ACTIVITIES).filter(([,tx])=>!kw||tx.toLowerCase().includes(kw));
  $('feelGrid').replaceChildren(...list.map(([em,tx])=>{
    const b=el('button','flex items-center gap-2.5 p-2 rounded-xl hover:bg-white/5 text-left text-xs sm:text-sm'); b.type='button';
    b.append(el('span','text-lg w-7 text-center',em),el('span','',tx));
    b.onclick=()=>{
      currentFeeling=feelTab==='feeling'?`đang cảm thấy ${em} ${tx}`:`${em} ${tx}`;
      $('composerFeelingText').textContent='— '+currentFeeling;
      $('composerFeelingBadge').classList.remove('hidden');
      closeModal('feelingModal');
    };
    return b;
  }));
}
$('feelSearch').oninput=drawFeelGrid;
function clearFeeling(){ currentFeeling=''; $('composerFeelingBadge').classList.add('hidden'); }

let postTags=[];
function openTagModal(){ $('tagSearch').value=''; renderTagList(); $('tagModal').classList.remove('hidden'); }
function renderTagList(){
  const wrap=$('tagList'), kw=$('tagSearch').value.trim().toLowerCase(); wrap.replaceChildren();
  Object.keys(users).filter(u=>u!==me.uid&&!isBlocked(u)).forEach(uid=>{
    const name=users[uid].name||'Người dùng'; if(kw&&!name.toLowerCase().includes(kw))return;
    const on=postTags.some(t=>t.uid===uid);
    const row=el('button','w-full flex items-center justify-between p-2 rounded-xl hover:bg-white/5 text-left'); row.type='button';
    const l=el('div','flex items-center gap-3'); l.append(makeAvatar(uid,'w-9 h-9 text-xs'),el('span','text-sm font-medium',name));
    row.append(l,el('span',`w-5 h-5 rounded-md border flex items-center justify-center text-xs ${on?'bg-blue-600 border-blue-600 text-white':'border-gray-500'}`,on?'✓':''));
    row.onclick=()=>{ if(on)postTags=postTags.filter(t=>t.uid!==uid); else postTags.push({uid,name}); updateTagBadge(); renderTagList(); };
    wrap.append(row);
  });
}
$('tagSearch').oninput=renderTagList;
function updateTagBadge(){
  if(!postTags.length){ $('composerTagBadge').classList.add('hidden'); return; }
  $('composerTagText').textContent='cùng với '+postTags.map(t=>t.name).join(', ');
  $('composerTagBadge').classList.remove('hidden');
}
function clearPostTags(){ postTags=[]; updateTagBadge(); }

const CP_BGS=['','linear-gradient(135deg,#1d4ed8,#0ea5e9)','linear-gradient(135deg,#0f172a,#334155)','linear-gradient(135deg,#059669,#14b8a6)','linear-gradient(135deg,#d97706,#ea580c)','linear-gradient(135deg,#be123c,#e11d48)'];
let cpBg='', currentCheckin='', currentMilestone='';

function openCreatePostModal(autoAction=null){
  const u=users[me.uid]||{}, name=u.name||me.displayName||'Bạn';
  $('cpAvatar').replaceChildren(makeAvatar(me.uid,'w-10 h-10 text-sm'));
  $('cpName').textContent=name;
  $('postInput').placeholder=(viewMode==='profile'&&viewingProfileUid&&viewingProfileUid!==me.uid)?`Hãy viết gì đó cho ${users[viewingProfileUid]?.name||'người này'}...`:`${name} ơi, bạn đang nghĩ gì thế?`;
  initCustomSelect('postPrivacySelect');
  toggleCpAddPanel(false);
  $('cpBgSwatches').replaceChildren(...CP_BGS.map(bg=>{
    const b=el('button','w-6 h-6 rounded-full border border-white/40'); b.type='button';
    b.style.background=bg||'#242526'; if(!bg)b.textContent='✕'; b.classList.add('text-[10px]','text-gray-300');
    b.onclick=()=>{ cpBg=bg; syncCpTextWrap(); }; return b;
  }));
  syncCpTextWrap();
  if(!$('cpAiCapBtn')&&$('cpEmoBtn')){
    const aiCap=el('button','text-xs font-bold px-2.5 py-1 rounded-full bg-blue-600/20 hover:bg-blue-600/35 text-blue-400 mr-1.5','✨ Gợi ý AI');
    aiCap.type='button'; aiCap.id='cpAiCapBtn';
    aiCap.onclick=async()=>{
      if(!checkAiCooldown(6000))return;
      aiCap.disabled=true; aiCap.textContent='⏳ Đang viết...';
      try{
        const res=await callAiApi({action:'generate',kind:'caption',hint:$('postInput').value.trim()||currentFeeling||currentCheckin});
        if(res.text){
          $('postInput').value=res.text;
          if($('postAiFlag')&&!$('postAiFlag').checked) toggleCpAi();
        }
      }catch(err){ fail(err); }
      aiCap.disabled=false; aiCap.textContent='✨ Gợi ý AI';
    };
    $('cpEmoBtn').before(aiCap);
  }
  $('createPostModal').classList.remove('hidden');
  if(autoAction==='photo') $('postPhoto').click();
  else if(autoAction==='feeling') openFeelingModal();
  else setTimeout(()=>$('postInput').focus(),60);
}
function toggleCpAddPanel(show){
  $('createPostForm').classList.toggle('hidden',show);
  $('cpAddPanel').classList.toggle('hidden',!show);
  $('cpBackBtn').classList.toggle('hidden',!show);
  $('cpTitleSpacer').classList.toggle('hidden',show);
  $('cpModalTitle').textContent=show?'Thêm vào bài viết của bạn':'Tạo bài viết';
}
function toggleCpAi(){
  const c=$('postAiFlag'); c.checked=!c.checked;
  $('cpAiLbl').textContent=c.checked?'🤖 Có dùng AI':'🤖 Nhãn AI đang tắt';
  $('cpAiBtn').classList.toggle('border-blue-500',c.checked);
}
function syncCpTextWrap(){
  const w=$('cpTextWrap'), i=$('postInput'), hasBg=!!cpBg&&!cpSelectedFiles.length;
  w.style.background=hasBg?cpBg:'transparent';
  w.className=hasBg?'rounded-2xl p-4 min-h-[160px] flex flex-col justify-between transition-all':'rounded-2xl transition-all relative';
  i.className=hasBg?'w-full bg-transparent text-white text-center text-lg font-extrabold outline-none resize-none placeholder-white/70 my-auto':'w-full bg-transparent text-sm sm:text-base outline-none resize-none placeholder-gray-400 p-2';
}
async function pickPostCheckin(){
  const loc=await webPrompt('Bạn đang ở đâu?',users[me.uid]?.hometown||'VD: Quảng Ngãi, Việt Nam');
  if(!loc)return; currentCheckin=loc;
  $('composerCheckinText').textContent='📍 Đang ở '+loc; $('composerCheckinBadge').classList.remove('hidden');
}
function clearCheckin(){ currentCheckin=''; $('composerCheckinBadge').classList.add('hidden'); }
async function pickPostMilestone(){
  const ms=await webPrompt('Nhập cột mốc hoặc sự kiện của bạn:','VD: 🎓 Tốt nghiệp · 💼 Công việc mới');
  if(!ms)return; currentMilestone=ms;
  $('composerMileText').textContent='🚩 Cột mốc: '+ms; $('composerMileBadge').classList.remove('hidden');
}
function clearMilestone(){ currentMilestone=''; $('composerMileBadge').classList.add('hidden'); }
$('cpEmoBtn').onclick=e=>{
  e.stopPropagation();
  document.querySelectorAll('.u477-pk,.chat-menu').forEach(x=>x.remove());
  const pk=el('div','u477-pk space-y-2'), grid=el('div','u477-g');
  EMO_CATS.flatMap(c=>c.list).slice(0,40).forEach(em=>{ const b=el('button','u477-e',em); b.onclick=ev=>{ ev.stopPropagation(); $('postInput').value+=em; pk.remove(); $('postInput').focus(); }; grid.append(b); });
  pk.append(grid); positionMenu(pk,$('cpEmoBtn').getBoundingClientRect(),true);
  setTimeout(()=>document.addEventListener('click',function h(ev){ if(!pk.contains(ev.target)){ pk.remove(); document.removeEventListener('click',h); } }),50);
};

$('createPostForm').onsubmit=async e=>{
  e.preventDefault(); const text=$('postInput').value.trim(), items=cpSelectedFiles.slice(0,8);
  if(!text&&!items.length&&!currentFeeling&&!currentCheckin&&!currentMilestone)return; $('postBtn').disabled=true;
  try{
    const post={uid:me.uid,text,privacy:$('postPrivacySelect')?.value||'public',at:TS};
    if($('postAiFlag')?.checked){ post.ai=true; $('postAiFlag').checked=false; $('cpAiLbl').textContent='🤖 Nhãn AI đang tắt'; }
    if(currentFeeling) post.feeling=currentFeeling;
    if(postTags.length) post.tags=postTags;
    if(currentCheckin) post.checkin=currentCheckin;
    if(currentMilestone) post.milestone=currentMilestone;
    if(cpBg&&!items.length&&text&&text.length<=220) post.bg=cpBg;
    if(items.length>1&&cpLayout!=='classic') post.layout=cpLayout;
    if(items.some(x=>x.caption&&x.caption.trim())) post.photoCaptions=items.map(x=>(x.caption||'').trim());
    if(viewMode==='profile'&&viewingProfileUid&&viewingProfileUid!==me.uid) post.wallUid=viewingProfileUid;
    if(items.length===1) post.img=items[0].dataUrl||await compressImage(items[0].file,900,.7);
    else if(items.length>1) post.imgs=await Promise.all(items.map(x=>x.dataUrl||compressImage(x.file,800,.68)));
    const imgsToCheck=post.img?[post.img]:(post.imgs||[]);
    const mod=await moderateContent({text,img:imgsToCheck[0]||'',source:'Bài viết Bảng tin',alwaysCheckText:true});
    if(!mod.safe){ showToast('🚫 '+mod.reason,'red'); $('postBtn').disabled=false; return; }
    for(let i=1;i<imgsToCheck.length;i++){
      const mImg=await moderateContent({img:imgsToCheck[i],source:`Bài viết Bảng tin (Ảnh ${i+1})`});
      if(!mImg.safe){ showToast(`🚫 Ảnh ${i+1}: ${mImg.reason}`,'red'); $('postBtn').disabled=false; return; }
    }
    await root.child('posts').push(post);
    $('postInput').value=''; cpBg=''; clearPostPhoto(); clearFeeling(); clearPostTags(); clearCheckin(); clearMilestone();
    closeModal('createPostModal'); showToast('Đã đăng bài viết','emerald');
  }catch(err){ fail(err); }
  $('postBtn').disabled=false;
};

/* RANDOM SHUFFLED FEED */
let feedOrder=[];
function shuffleArr(arr){
  for(let i=arr.length-1;i>0;i--){
    const j=Math.floor(Math.random()*(i+1));
    [arr[i],arr[j]]=[arr[j],arr[i]];
  }
  return arr;
}
function shuffleFeedOrder(){
  feedOrder=shuffleArr(Object.keys(posts));
  window._pymkFeedIdx=null;
  window._pymkOrder=null;
}

function openPymkSheet(){
  $('pymkInfoSheet')?.remove();
  const ov=el('div','fixed inset-0 z-[110] bg-black/70 backdrop-blur-sm flex items-end sm:items-center justify-center p-0 sm:p-4');
  ov.id='pymkInfoSheet';
  const sheet=el('div','glass-card w-full max-w-md rounded-b-none sm:rounded-2xl p-4 pb-6 space-y-2.5 shadow-2xl');
  sheet.style.animation='popIn .16s var(--ux-spring)';
  sheet.innerHTML=`
    <div class="w-10 h-1 rounded-full bg-white/25 mx-auto mb-1"></div>
    <div class="p-3 rounded-2xl bg-[#242526] border border-white/10 space-y-1">
      <div class="text-sm font-bold text-blue-400">Tại sao tôi nhìn thấy những gợi ý kết bạn này?</div>
      <div class="text-xs text-gray-300 leading-relaxed">Các bạn có thể có điểm chung, chẳng hạn như chung bạn bè, ở gần nhau qua Rada hoặc cùng tham gia S-Chat Social.</div>
    </div>
    <button type="button" id="pymkHideBtn" class="w-full flex items-center gap-3 p-3 rounded-2xl bg-[#242526] hover:bg-white/10 text-left">
      <span class="w-9 h-9 rounded-full bg-white/10 flex items-center justify-center text-sm shrink-0">✕</span>
      <div><div class="text-sm font-bold">Ẩn những người bạn có thể biết</div><div class="text-xs text-gray-400">Ẩn bớt gợi ý kết bạn trên Bảng tin.</div></div>
    </button>`;
  ov.append(sheet); document.body.append(ov);
  $('pymkHideBtn').onclick=()=>{ sessionStorage.setItem('hidePymkCard','1'); ov.remove(); renderFeed(); showToast('Đã ẩn gợi ý kết bạn trên Bảng tin'); };
  ov.onclick=e=>{ if(e.target===ov)ov.remove(); };
}

function buildPymkFeedCard(){
  if(!me||sessionStorage.getItem('hidePymkCard')==='1') return null;
  const rawCands=Object.keys(users).filter(u=>u!==me.uid&&!friendsMap[me.uid]?.[u]&&!friendReqs[u]&&!isBlocked(u)&&(typeof dismissedSug==='undefined'||!dismissedSug.has(u)));
  if(!rawCands.length) return null;
  if(!window._pymkOrder) window._pymkOrder=shuffleArr([...rawCands]);
  const cands=window._pymkOrder.filter(u=>rawCands.includes(u));
  rawCands.forEach(u=>{ if(!cands.includes(u)) cands.push(u); });

  const card=el('section','glass-card p-3 sm:p-4 space-y-3 w-full min-w-0');
  const hd=el('div','flex items-center justify-between gap-2');
  hd.append(el('h3','font-extrabold text-base sm:text-lg','Những người bạn có thể biết'));
  const acts=el('div','flex items-center gap-1 shrink-0');
  const moreB=el('button','w-8 h-8 rounded-full hover:bg-white/10 text-gray-400 hover:text-white flex items-center justify-center');
  moreB.type='button'; moreB.innerHTML='<i class="fas fa-ellipsis-h text-sm"></i>';
  moreB.onclick=openPymkSheet;
  const closeB=el('button','w-8 h-8 rounded-full hover:bg-white/10 text-gray-400 hover:text-white flex items-center justify-center','✕');
  closeB.type='button'; closeB.onclick=()=>{ sessionStorage.setItem('hidePymkCard','1'); renderFeed(); };
  acts.append(moreB,closeB); hd.append(acts);

  const row=el('div','flex gap-2.5 overflow-x-auto no-scrollbar pb-1');
  cands.slice(0,12).forEach(uid=>{
    const u=users[uid]||{}, item=el('div','shrink-0 w-52 sm:w-56 rounded-2xl bg-[#242526] border border-white/10 overflow-hidden flex flex-col');
    const pic=el('div','w-full h-48 sm:h-52 bg-[#18191B] cursor-pointer overflow-hidden flex items-center justify-center');
    pic.onclick=()=>openProfilePage(uid);
    const avSrc=safeImg(u.avatar);
    if(avSrc){ const im=el('img','w-full h-full object-cover'); im.src=avSrc; pic.append(im); }
    else{ const av=makeAvatar(uid,'w-20 h-20 text-3xl',false); pic.append(av); }

    const body=el('div','p-3 space-y-2 flex-1 flex flex-col justify-between');
    const topInfo=el('div','space-y-1');
    const nm=el('div','font-bold text-sm sm:text-base truncate cursor-pointer hover:underline',u.name||'Người dùng');
    nm.onclick=()=>openProfilePage(uid);
    topInfo.append(nm);
    const mut=typeof makeMutualStack==='function'?makeMutualStack(uid):null;
    if(mut) topInfo.append(mut);
    else if(u.hometown) topInfo.append(el('div','text-xs text-gray-400 truncate',u.hometown));

    const btns=el('div','flex items-center gap-1.5 pt-1');
    const addB=makeFriendButton(uid,'flex-1 min-w-0 py-2 px-2.5 rounded-lg text-xs font-bold whitespace-nowrap');
    if(addB.textContent==='+ Kết bạn') addB.textContent='+ Thêm bạn';
    const rmB=el('button','py-2 px-3.5 rounded-lg bg-white/10 hover:bg-white/15 text-xs font-bold shrink-0','Gỡ');
    rmB.type='button';
    rmB.onclick=()=>{ if(typeof dismissedSug!=='undefined')dismissedSug.add(uid); item.remove(); if(!row.children.length)card.remove(); };
    btns.append(addB,rmB);
    body.append(topInfo,btns);
    item.append(pic,body);
    row.append(item);
  });

  const seeAll=el('button','w-full py-2 rounded-xl hover:bg-white/5 text-xs sm:text-sm font-bold text-gray-300 text-center','Xem tất cả');
  seeAll.type='button';
  seeAll.onclick=()=>{
    friendsPageTab='reqs';
    window._scrollToPymk=true;
    openFriendsPage();
  };

  card.append(hd,row,seeAll);
  return card;
}
function syncFeedOrder(){
  const allKeys=Object.keys(posts), keySet=new Set(allKeys);
  if(!feedOrder.length){
    feedOrder=shuffleArr([...allKeys]);
    return;
  }
  const existing=new Set();
  feedOrder=feedOrder.filter(id=>{ if(keySet.has(id)){ existing.add(id); return true; } return false; });
  allKeys.forEach(id=>{
    if(!existing.has(id)){
      const p=posts[id];
      if(p&&me&&p.uid===me.uid&&(!p.at||Date.now()-p.at<20000)){
        feedOrder.unshift(id);
      }else{
        const idx=Math.floor(Math.random()*(feedOrder.length+1));
        feedOrder.splice(idx,0,id);
      }
    }
  });
}

const getPostImages = p => { const arr=Array.isArray(p.imgs)?p.imgs.map(safeImg).filter(Boolean):[]; if(!arr.length&&safeImg(p.img))arr.push(safeImg(p.img)); return arr; };
function renderPostCard(id,p,inModal=false){
  const card=el('article',inModal?'p-2 sm:p-3 space-y-3 w-full min-w-0':'glass-card p-3 sm:p-4 space-y-3 w-full min-w-0'), ref=root.child('posts/'+id);
  card.dataset.pid=id;
  const likes=p.likes||{}, comments=p.comments||{}, author=(users[p.uid]&&users[p.uid].name)||'Người dùng';
  const isGroupFeedCard=!!(p.communityId&&communities[p.communityId]&&viewMode!=='groups');
  const head=el('div','flex items-center justify-between gap-2'), left=el('div','flex items-center gap-2.5 min-w-0 cursor-pointer');
  if(isGroupFeedCard){
    const cm=communities[p.communityId], isMem=!!cm.members?.[me?.uid], isPend=!!cm.pending?.[me?.uid];
    left.onclick=()=>openCommunityDetail(p.communityId);
    const avBox=el('div','relative shrink-0');
    const gAv=makeGroupAvatar({name:cm.name,avatar:cm.cover},'w-10 h-10 text-sm');
    gAv.classList.remove('rounded-full'); gAv.classList.add('rounded-xl');
    const uAv=makeAvatar(p.uid,'w-5 h-5 text-[9px]',false);
    uAv.classList.add('absolute','-bottom-1','-right-1','ring-2','ring-[#18191B]');
    avBox.append(gAv,uAv);

    const m=el('div','min-w-0'), topL=el('div','text-sm leading-snug flex items-center flex-wrap gap-x-1.5');
    const cmBtn=el('span','font-bold hover:underline truncate max-w-[210px] sm:max-w-xs',cm.name||'Nhóm');
    topL.append(cmBtn);
    if(!isMem){
      const jB=el('button',`font-bold text-xs sm:text-sm hover:underline shrink-0 ${isPend?'text-amber-400':'text-blue-400'}`,isPend?'· Chờ duyệt':'· Tham gia');
      jB.type='button'; jB.onclick=ev=>{ ev.stopPropagation(); joinCommunityQuick(p.communityId); };
      topL.append(jB);
    }
    const sub=el('div','text-[11px] text-gray-400 flex items-center gap-1.5 flex-wrap');
    const aSp=el('span','font-semibold text-gray-300 hover:underline',author);
    aSp.onclick=ev=>{ ev.stopPropagation(); openProfilePage(p.uid); };
    const pIcon=cm.privacy==='private'?'🔒':'🌐';
    sub.append(aSp,el('span','','· '+fmtTime(p.at)+' · '+pIcon));
    if(p.editedAt){
      const ed=el('button','hover:underline text-gray-400','· Đã chỉnh sửa');
      ed.type='button'; ed.onclick=ev=>{ ev.stopPropagation(); openEditHistoryModal(id,p); };
      sub.append(ed);
    }
    m.append(topL,sub);
    left.append(avBox,m);
  }else{
    left.onclick=()=>openProfilePage(p.uid);
    left.append(makeAvatar(p.uid,'w-9 h-9 sm:w-10 sm:h-10 text-sm'), (()=>{
      const m=el('div','min-w-0'), nm=el('div','text-sm leading-snug');
      nm.append(el('span','font-bold hover:underline',author));
      if(p.wallUid&&p.wallUid!==p.uid){
        const wName=(users[p.wallUid]&&users[p.wallUid].name)||'Người dùng';
        const wSp=el('span','font-bold hover:underline',wName); wSp.onclick=ev=>{ ev.stopPropagation(); openProfilePage(p.wallUid); };
        nm.append(el('span','text-gray-400 mx-1','▶'),wSp);
      }
      if(p.actionText) nm.append(el('span','text-gray-400 font-normal',' '+p.actionText));
      if(Array.isArray(p.tags)&&p.tags.length){
        const first=p.tags[0];
        nm.append(el('span','text-gray-400 font-normal',' cùng với '), el('span','font-semibold text-gray-200',first.name+(p.tags.length>1?` và ${p.tags.length-1} người khác`:'')));
      }
      if(p.feeling) nm.append(el('span','text-gray-400 font-normal',' '+p.feeling));
      if(p.checkin) nm.append(el('span','text-gray-400 font-normal',' tại '),el('span','font-semibold text-gray-200','📍 '+p.checkin));
      const sub=el('div','text-[11px] text-gray-400 flex items-center gap-1.5 flex-wrap');
      if(p.ai) sub.append(el('span','text-blue-300 font-medium','🤖 Có dùng AI ·'));
      const pIcon=p.privacy==='onlyme'?'🔒':p.privacy==='friends'?'👥':'🌐';
      sub.append(el('span','',fmtTime(p.at)+' · '+pIcon));
      if(p.editedAt){
        const ed=el('button','hover:underline text-gray-400','· Đã chỉnh sửa');
        ed.type='button'; ed.onclick=ev=>{ ev.stopPropagation(); openEditHistoryModal(id,p); };
        sub.append(ed);
      }
      m.append(nm,sub); return m;
    })());
  }
  head.append(left);
  const rb=el('div','flex items-center gap-0.5 shrink-0');
  const moreB=el('button','w-8 h-8 rounded-full hover:bg-white/10 text-gray-400 hover:text-white flex items-center justify-center');
  moreB.innerHTML='<i class="fas fa-ellipsis-h text-sm"></i>';
  moreB.onclick=e=>{ e.stopPropagation(); showPostMoreMenu(moreB,id,p,ref); };
  rb.append(moreB); head.append(rb); card.append(head);

  if(p.milestone){
    card.append(el('div','px-3.5 py-2.5 rounded-xl bg-blue-500/15 border border-blue-500/25 text-xs sm:text-sm font-bold text-blue-300 flex items-center gap-2','🚩 '+p.milestone));
  }
  if(p.poll&&Array.isArray(p.poll.options)){
    const votes=p.pollVotes||{}, tot=Object.keys(votes).length, myV=votes[me.uid];
    const pBox=el('div','p-3 rounded-xl bg-[#242526] border border-white/10 space-y-2');
    pBox.append(el('div','text-xs font-bold text-amber-400','📊 Thăm dò ý kiến · '+tot+' lượt bình chọn'));
    p.poll.options.forEach((opt,idx)=>{
      const cnt=Object.values(votes).filter(v=>v===idx).length, pct=tot?Math.round((cnt/tot)*100):0, on=myV===idx;
      const b=el('button',`w-full relative overflow-hidden rounded-xl border text-left px-3 py-2 text-xs font-semibold flex items-center justify-between ${on?'border-blue-500':'border-white/10 hover:border-white/25'}`);
      b.type='button';
      const fill=el('span',`absolute inset-y-0 left-0 ${on?'bg-blue-600/30':'bg-white/10'}`); fill.style.width=pct+'%';
      b.append(fill,el('span','relative z-10',`${on?'✓ ':''}${opt}`),el('span','relative z-10 text-[11px] opacity-80',`${cnt} (${pct}%)`));
      b.onclick=()=>ref.child(`pollVotes/${me.uid}`).set(on?null:idx).catch(fail);
      pBox.append(b);
    });
    card.append(pBox);
  }
  if(p.bg&&p.text){
    const bgCard=el('div','rounded-xl p-8 min-h-[190px] flex items-center justify-center text-center text-lg sm:text-xl font-extrabold text-white whitespace-pre-wrap break-words',p.text);
    bgCard.style.background=p.bg; card.append(bgCard);
  }else if(p.text){
    const pEl=el('p','text-sm whitespace-pre-wrap break-words leading-relaxed');
    if(p.text.length>200){
      let exp=false;
      const span=el('span','');
      const syncSpan=()=>{ span.replaceChildren(); appendMentionText(span,exp?p.text+' ':p.text.slice(0,200)+'... '); };
      syncSpan();
      const more=el('button','text-gray-400 hover:text-white font-semibold text-xs','Xem thêm');
      more.onclick=()=>{ exp=!exp; syncSpan(); more.textContent=exp?'Thu gọn':'Xem thêm'; };
      pEl.append(span,more);
    }else appendMentionText(pEl,p.text);
    card.append(pEl);
  }
  const imgs=getPostImages(p), ly=p.layout||'classic';
  const openPhoto=idx=>inModal?openLightbox(imgs[idx],imgs,idx):openPostGalleryModal(id,idx);
  if(imgs.length===1){
    const im=el('img','w-full max-h-[500px] object-contain rounded-xl bg-black/40 cursor-pointer');
    im.src=imgs[0]; im.onclick=()=>openPhoto(0); card.append(im);
  }else if(imgs.length===2){
    const grid=el('div',`grid gap-1 rounded-xl overflow-hidden ${ly==='classic'?'grid-cols-1':'grid-cols-2'}`);
    imgs.forEach((src,idx)=>{ const im=el('img',`w-full ${ly==='classic'?'h-56 sm:h-72':'h-56 sm:h-72'} object-cover cursor-pointer`); im.src=src; im.onclick=()=>openPhoto(idx); grid.append(im); });
    card.append(grid);
  }else if(imgs.length===3){
    if(ly==='columns'){
      const grid=el('div','grid grid-cols-3 gap-1 rounded-xl overflow-hidden');
      imgs.forEach((src,idx)=>{ const im=el('img','w-full h-56 sm:h-72 object-cover cursor-pointer'); im.src=src; im.onclick=()=>openPhoto(idx); grid.append(im); });
      card.append(grid);
    }else if(ly==='frame'){
      const wrap=el('div','space-y-1 rounded-xl overflow-hidden');
      const top=el('img','w-full h-56 sm:h-64 object-cover cursor-pointer'); top.src=imgs[0]; top.onclick=()=>openPhoto(0);
      const bot=el('div','grid grid-cols-2 gap-1');
      imgs.slice(1,3).forEach((src,idx)=>{ const im=el('img','w-full h-40 sm:h-48 object-cover cursor-pointer'); im.src=src; im.onclick=()=>openPhoto(idx+1); bot.append(im); });
      wrap.append(top,bot); card.append(wrap);
    }else{
      const grid=el('div','grid grid-cols-2 gap-1 rounded-xl overflow-hidden h-72 sm:h-96');
      const leftIm=el('img','w-full h-full object-cover row-span-2 cursor-pointer'); leftIm.src=imgs[0]; leftIm.onclick=()=>openPhoto(0);
      const r1=el('img','w-full h-full object-cover cursor-pointer'); r1.src=imgs[1]; r1.onclick=()=>openPhoto(1);
      const r2=el('img','w-full h-full object-cover cursor-pointer'); r2.src=imgs[2]; r2.onclick=()=>openPhoto(2);
      grid.append(leftIm,r1,r2); card.append(grid);
    }
  }else if(imgs.length===4){
    if(ly==='frame'){
      const wrap=el('div','space-y-1 rounded-xl overflow-hidden');
      const top=el('img','w-full h-52 sm:h-64 object-cover cursor-pointer'); top.src=imgs[0]; top.onclick=()=>openPhoto(0);
      const bot=el('div','grid grid-cols-3 gap-1');
      imgs.slice(1,4).forEach((src,idx)=>{ const im=el('img','w-full h-32 sm:h-40 object-cover cursor-pointer'); im.src=src; im.onclick=()=>openPhoto(idx+1); bot.append(im); });
      wrap.append(top,bot); card.append(wrap);
    }else{
      const grid=el('div','grid grid-cols-2 gap-1 rounded-xl overflow-hidden');
      imgs.forEach((src,idx)=>{ const im=el('img','w-full h-44 sm:h-56 object-cover cursor-pointer'); im.src=src; im.onclick=()=>openPhoto(idx); grid.append(im); });
      card.append(grid);
    }
  }else if(imgs.length>=5){
    const wrap=el('div','space-y-1 rounded-xl overflow-hidden');
    const top2=el('div','grid grid-cols-2 gap-1');
    imgs.slice(0,2).forEach((src,idx)=>{ const im=el('img','w-full h-48 sm:h-56 object-cover cursor-pointer'); im.src=src; im.onclick=()=>openPhoto(idx); top2.append(im); });
    const bot3=el('div','grid grid-cols-3 gap-1');
    imgs.slice(2,5).forEach((src,idx)=>{
      const box=el('div','relative h-32 sm:h-40 cursor-pointer overflow-hidden'); box.onclick=()=>openPhoto(idx+2);
      const im=el('img','w-full h-full object-cover'); im.src=src; box.append(im);
      if(idx===2&&imgs.length>5) box.append(el('div','absolute inset-0 bg-black/60 text-white font-extrabold text-xl flex items-center justify-center','+'+(imgs.length-5)));
      bot3.append(box);
    });
    wrap.append(top2,bot3); card.append(wrap);
  }

  if(p.sharedPost){
    const sp=p.sharedPost, box=el('div','border border-white/10 rounded-xl overflow-hidden bg-[#242526] cursor-pointer');
    box.onclick=()=>openSinglePost(sp.id,sp.uid);
    if(safeImg(sp.img)){ const si=el('img','w-full max-h-64 object-cover'); si.src=safeImg(sp.img); box.append(si); }
    const sb2=el('div','p-3 space-y-1');
    sb2.append(el('div','text-xs font-bold text-blue-300',sp.author||'Bài viết được chia sẻ'));
    if(sp.text) sb2.append(el('div','text-xs text-gray-300 line-clamp-3',sp.text));
    box.append(sb2); card.append(box);
  }

  const sharesCount=Object.keys(p.shares||{}).length;
  const likeUids=Object.keys(likes), likeVals=Object.values(likes).map(v=>v===true?'👍':v);
  const lc=likeVals.length, myReact=likes[me.uid]==null?null:(likes[me.uid]===true?'👍':likes[me.uid]);
  const cmtCount=Object.keys(comments).length;
  if(lc||cmtCount||sharesCount){
    const summary=el('div','flex items-center justify-between text-xs text-gray-400 pt-1 gap-2');
    const icons=[...new Set(likeVals)].slice(0,3).join('');
    let whoTxt='';
    if(lc){
      const firstUid=myReact?me.uid:likeUids[0], firstName=firstUid===me.uid?'Bạn':((users[firstUid]&&users[firstUid].name)||'Người dùng');
      whoTxt=lc===1?`${icons} ${firstName}`:`${icons} ${firstName} và ${lc-1} người khác`;
    }
    const rightSum=el('button','shrink-0 hover:underline text-left',`${cmtCount} bình luận · ${sharesCount} chia sẻ`);
    rightSum.type='button';
    if(!inModal) rightSum.onclick=()=>openSinglePost(id,p.uid);
    summary.append(el('span','truncate',whoTxt),rightSum);
    card.append(summary);
  }
  const act=el('div','grid grid-cols-3 gap-1 pt-2 border-t border-white/10 text-xs sm:text-sm');
  const likeWrap=el('div','relative flex items-center justify-center');
  const lb=el('button',`flex-1 flex items-center justify-center gap-1.5 py-1.5 rounded-xl hover:bg-white/5 select-none ${myReact?'text-blue-400 font-semibold':'text-gray-300'}`);
  const reactLabel={'👍':'Thích','❤️':'Yêu thích','😆':'Haha','😮':'Wow','😢':'Buồn','😡':'Phẫn nộ'}[myReact]||'Thích';
  lb.append(el('span','',myReact||'👍'),el('span','',reactLabel));
  let hoverT=0, hideT=0, holdT=0, held=false, curBar=null;
  const closeReactBar=()=>{ clearTimeout(hideT); if(curBar){ curBar.remove(); curBar=null; } };
  const openReactBar=()=>{
    clearTimeout(hideT);
    document.querySelectorAll('.u477-pk,.chat-menu').forEach(x=>x.remove());
    const bar=el('div','u477-pk flex items-center justify-around gap-1.5 w-auto px-2.5 py-1.5');
    ['👍','❤️','😆','😮','😢','😡'].forEach(em=>{
      const active=myReact===em;
      const eb=el('button',`w-9 h-9 rounded-full flex items-center justify-center text-xl transition hover:scale-125 ${active?'bg-blue-500/25 ring-2 ring-blue-400/80 scale-110':''}`,em);
      eb.onclick=ev=>{ ev.stopPropagation(); closeReactBar(); ref.child('likes/'+me.uid).set(active?null:em).catch(fail); };
      bar.append(eb);
    });
    bar.onmouseenter=()=>clearTimeout(hideT);
    bar.onmouseleave=()=>{ hideT=setTimeout(closeReactBar,180); };
    curBar=bar;
    positionMenu(bar,lb.getBoundingClientRect(),true);
    setTimeout(()=>document.addEventListener('click',function h(ev){ if(!bar.contains(ev.target)&&!lb.contains(ev.target)){ closeReactBar(); document.removeEventListener('click',h); } }),50);
  };
  lb.onmouseenter=()=>{ hoverT=setTimeout(openReactBar,650); };
  lb.onmouseleave=()=>{ clearTimeout(hoverT); hideT=setTimeout(closeReactBar,220); };
  lb.addEventListener('pointerdown',e=>{ if(e.pointerType==='mouse')return; held=false; holdT=setTimeout(()=>{ held=true; openReactBar(); },500); });
  lb.addEventListener('pointerup',()=>clearTimeout(holdT));
  lb.addEventListener('pointercancel',()=>clearTimeout(holdT));
  lb.onclick=()=>{ if(held){ held=false; return; } clearTimeout(hoverT); closeReactBar(); ref.child('likes/'+me.uid).set(myReact?null:'👍').catch(fail); };
  likeWrap.append(lb);

  const cb=el('button','flex items-center justify-center gap-1.5 py-1.5 rounded-xl hover:bg-white/5 text-gray-300');
  cb.append(el('i','far fa-comment'),el('span','','Bình luận'));
  const shb=el('button','flex items-center justify-center gap-1.5 py-1.5 rounded-xl hover:bg-white/5 text-gray-300');
  shb.append(el('i','fas fa-share'),el('span','','Chia sẻ'));
  shb.onclick=()=>openShareModal(id,p);
  act.append(likeWrap,cb,shb); card.append(act);

  // Ở Bảng tin chính: bấm Bình luận sẽ mở Popup bài viết giống Facebook
  if(!inModal){
    cb.onclick=()=>openSinglePost(id,p.uid);
    if(cmtCount){
      const viewCmt=el('button','w-full text-left text-xs font-semibold text-gray-400 hover:underline pt-1',`Xem tất cả ${cmtCount} bình luận`);
      viewCmt.type='button'; viewCmt.onclick=()=>openSinglePost(id,p.uid);
      card.append(viewCmt);
    }
    return card;
  }

  // Trong Popup bài viết: lọc bình luận, phản hồi từng bình luận & thả cảm xúc bình luận
  window._cmtSort = window._cmtSort || 'top';
  window._expThreads = window._expThreads || new Set();
  const sortWrap=el('div','flex items-center justify-between pt-1');
  const sortBtn=el('button','text-xs font-bold text-gray-300 hover:text-white flex items-center gap-1'); sortBtn.type='button';
  const sortLabels={top:'Phù hợp nhất',newest:'Mới nhất',all:'Tất cả bình luận'};
  sortBtn.innerHTML=`<span>${sortLabels[window._cmtSort]}</span><i class="fas fa-caret-down"></i>`;
  sortBtn.onclick=e=>{
    e.stopPropagation();
    document.querySelectorAll('.chat-menu,.u477-pk').forEach(x=>x.remove());
    const menu=el('div','chat-menu');
    [
      ['top','Phù hợp nhất','Hiển thị bình luận có nhiều tương tác trước.'],
      ['newest','Mới nhất','Hiển thị bình luận mới nhất lên đầu.'],
      ['all','Tất cả bình luận','Hiển thị tất cả theo thứ tự thời gian.']
    ].forEach(([k,t,d])=>{
      const b=el('button','chat-menu-item flex-col !items-start !gap-0.5');
      b.innerHTML=`<div class="font-bold text-xs ${window._cmtSort===k?'text-blue-400':''}">${t}</div><div class="text-[11px] text-gray-400">${d}</div>`;
      b.onclick=()=>{ window._cmtSort=k; menu.remove(); showPostModalData(id,posts[id]||p); };
      menu.append(b);
    });
    positionMenu(menu,sortBtn.getBoundingClientRect(),false);
    setTimeout(()=>document.addEventListener('click',function h(ev){ if(!menu.contains(ev.target)){ menu.remove(); document.removeEventListener('click',h); } }),40);
  };
  sortWrap.append(sortBtn); card.append(sortWrap);

  const cw=el('div','space-y-2.5');
  const cEntries=Object.entries(comments);
  let topCmts=cEntries.filter(([,c])=>!c.parentId||!comments[c.parentId]);
  if(window._cmtSort==='top') topCmts.sort((a,b)=>Object.keys(b[1].likes||{}).length-Object.keys(a[1].likes||{}).length);
  else if(window._cmtSort==='newest') topCmts.sort((a,b)=>(b[1].at||0)-(a[1].at||0));

  const myName=users[me.uid]?.name||me.displayName||'bạn';
  const buildInlineBox=(placeholder, onSendText, onSendImg, initText='')=>{
    const f=el('form','flex items-center gap-2 min-w-0');
    const pill=el('div','flex-1 min-w-0 flex items-center gap-1.5 bg-[#242526] border border-white/10 rounded-full px-3 py-1.5 focus-within:border-blue-500');
    const inp=el('input','w-0 flex-1 min-w-0 bg-transparent text-xs sm:text-sm outline-none');
    inp.placeholder=placeholder; inp.value=initText;
    const emo=el('button','text-gray-400 hover:text-amber-400 px-1 shrink-0'); emo.type='button'; emo.innerHTML='<i class="far fa-smile text-sm"></i>';
    emo.onclick=e=>{
      e.stopPropagation();
      document.querySelectorAll('.u477-pk,.chat-menu').forEach(x=>x.remove());
      const pk=el('div','u477-pk space-y-2'), grid=el('div','u477-g');
      EMO_CATS.flatMap(c=>c.list).slice(0,40).forEach(em=>{ const b=el('button','u477-e',em); b.onclick=ev=>{ ev.stopPropagation(); inp.value+=em; inp.dispatchEvent(new Event('input')); inp.focus(); pk.remove(); }; grid.append(b); });
      pk.append(grid); positionMenu(pk,emo.getBoundingClientRect(),true);
      setTimeout(()=>document.addEventListener('click',function h(ev){ if(!pk.contains(ev.target)){ pk.remove(); document.removeEventListener('click',h); } }),50);
    };
    const lbl=el('label','text-gray-400 hover:text-emerald-400 cursor-pointer px-1 shrink-0'); lbl.append(el('i','fas fa-camera text-sm'));
    const fi=el('input'); fi.type='file'; fi.accept='image/*'; fi.className='hidden'; lbl.append(fi);
    fi.onchange=async()=>{ const file=fi.files[0]; if(!file)return; try{ const img=await compressImage(file,700,.7); await onSendImg(inp.value.trim(),img); inp.value=''; }catch(err){ fail(err); } fi.value=''; };
    const sb=el('button','text-blue-400 hover:text-blue-300 px-1 text-sm shrink-0'); sb.type='submit'; sb.innerHTML='<i class="fas fa-paper-plane"></i>';
    f.onsubmit=e=>{ e.preventDefault(); const t=inp.value.trim(); if(!t)return; inp.value=''; onSendText(t); };
    const cAv=makeAvatar(me.uid,'w-7 h-7 text-xs cursor-pointer',false); cAv.onclick=()=>openProfilePage(me.uid);
    pill.append(inp,emo,lbl,sb); f.append(cAv,pill);
    return {f,inp};
  };

  const drawOneComment=(cid,c,isReply=false,parentTopId=null,replySlot=null)=>{
    const cName=(users[c.uid]&&users[c.uid].name)||'Người dùng';
    const r=el('div',`flex items-start gap-2 text-xs sm:text-sm min-w-0 ${isReply?'ml-8 pl-2.5 border-l-2 border-white/15':''}`);
    const av=makeAvatar(c.uid,isReply?'w-6 h-6 text-[10px] mt-0.5 cursor-pointer':'w-8 h-8 text-xs mt-0.5 cursor-pointer',false); av.onclick=()=>openProfilePage(c.uid); r.append(av);
    const col=el('div','max-w-[86%] min-w-0');
    const bWrap=el('div','relative inline-block max-w-full');
    const b=el('div','bg-[#242526] rounded-2xl px-3 py-1.5');
    const nm=el('div','font-semibold text-xs text-gray-100 cursor-pointer hover:underline flex items-center gap-1.5',cName);
    nm.onclick=()=>openProfilePage(c.uid);
    if(c.uid===p.uid) nm.append(el('span','text-[10px] px-1.5 rounded bg-blue-500/20 text-blue-400 font-semibold','Tác giả'));
    b.append(nm);
    if(c.text){ const tx=el('div','text-gray-200 break-words whitespace-pre-wrap'); appendMentionText(tx,c.text); b.append(tx); }
    if(safeImg(c.img)){ const im=el('img','max-h-40 rounded-lg mt-1 cursor-pointer'); im.src=safeImg(c.img); im.onclick=()=>openLightbox(im.src); b.append(im); }
    bWrap.append(b);

    const cLikes=c.likes||{}, cLikeVals=Object.values(cLikes).map(v=>v===true?'👍':v), cMyR=cLikes[me.uid]==null?null:(cLikes[me.uid]===true?'👍':cLikes[me.uid]);
    if(cLikeVals.length){
      bWrap.append(el('span','inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded-full bg-[#18191B] border border-white/15 text-[10.5px] shadow ml-1.5 mt-0.5',`${[...new Set(cLikeVals)].slice(0,3).join('')} ${cLikeVals.length}`));
    }

    const meta=el('div','flex items-center gap-3 px-2 mt-0.5 text-[11px] text-gray-400 select-none');
    meta.append(el('span','',fmtTime(c.at)));

    // Thả cảm xúc cho bình luận
    const cReactLbl={'👍':'Thích','❤️':'Yêu thích','😆':'Haha','😮':'Wow','😢':'Buồn','😡':'Phẫn nộ'}[cMyR]||'Thích';
    const cLikeB=el('button',`font-bold hover:underline ${cMyR?'text-blue-400':''}`,cMyR?`${cMyR} ${cReactLbl}`:'Thích'); cLikeB.type='button';
    let chT=0, chdT=0, cHold=0, cHeld=false, cBar=null;
    const closeCBar=()=>{ clearTimeout(chdT); if(cBar){ cBar.remove(); cBar=null; } };
    const openCBar=()=>{
      clearTimeout(chdT);
      document.querySelectorAll('.u477-pk,.chat-menu').forEach(x=>x.remove());
      const bar=el('div','u477-pk flex items-center justify-around gap-1.5 w-auto px-2 py-1');
      ['👍','❤️','😆','😮','😢','😡'].forEach(em=>{
        const actOn=cMyR===em;
        const eb=el('button',`w-8 h-8 rounded-full flex items-center justify-center text-lg transition hover:scale-125 ${actOn?'bg-blue-500/25 ring-2 ring-blue-400':''}`,em);
        eb.onclick=ev=>{ ev.stopPropagation(); closeCBar(); ref.child(`comments/${cid}/likes/${me.uid}`).set(actOn?null:em).catch(fail); };
        bar.append(eb);
      });
      bar.onmouseenter=()=>clearTimeout(chdT); bar.onmouseleave=()=>{ chdT=setTimeout(closeCBar,180); };
      cBar=bar; positionMenu(bar,cLikeB.getBoundingClientRect(),true);
      setTimeout(()=>document.addEventListener('click',function h(ev){ if(!bar.contains(ev.target)&&!cLikeB.contains(ev.target)){ closeCBar(); document.removeEventListener('click',h); } }),40);
    };
    cLikeB.onmouseenter=()=>{ chT=setTimeout(openCBar,500); };
    cLikeB.onmouseleave=()=>{ clearTimeout(chT); chdT=setTimeout(closeCBar,200); };
    cLikeB.addEventListener('pointerdown',e=>{ if(e.pointerType==='mouse')return; cHeld=false; cHold=setTimeout(()=>{ cHeld=true; openCBar(); },450); });
    cLikeB.addEventListener('pointerup',()=>clearTimeout(cHold)); cLikeB.addEventListener('pointercancel',()=>clearTimeout(cHold));
    cLikeB.onclick=()=>{ if(cHeld){ cHeld=false; return; } clearTimeout(chT); closeCBar(); ref.child(`comments/${cid}/likes/${me.uid}`).set(cMyR?null:'👍').catch(fail); };
    meta.append(cLikeB);

    if(canCommentPost(p)){
      const repB=el('button','font-bold hover:underline','Trả lời'); repB.type='button';
      repB.onclick=()=>{
        const targetPid=isReply?(parentTopId||cid):cid;
        window._expThreads.add(targetPid);
        if(replySlot){
          replySlot.classList.remove('hidden');
          const {f,inp}=buildInlineBox(`Trả lời ${cName}...`,
            txt=>{ ref.child('comments').push({uid:me.uid,parentId:targetPid,text:txt,at:TS}).catch(fail); },
            (txt,img)=>{ ref.child('comments').push({uid:me.uid,parentId:targetPid,text:txt,img,at:TS}).catch(fail); },
            `@${cName} `
          );
          replySlot.replaceChildren(f);
          setTimeout(()=>inp.focus(),30);
        }
      };
      meta.append(repB);
    }
    col.append(bWrap,meta); r.append(col);
    return r;
  };

  topCmts.forEach(([cid,c])=>{
    const replies=cEntries.filter(([,rc])=>rc.parentId===cid);
    const threadWrap=el('div','space-y-1.5');
    const inlineReplySlot=el('div','hidden ml-8 pl-2.5 pt-1');
    threadWrap.append(drawOneComment(cid,c,false,cid,inlineReplySlot));
    if(replies.length){
      const isExp=window._expThreads.has(cid)||replies.length<=1;
      const repList=el('div',`space-y-1.5 ${isExp?'':'hidden'}`);
      replies.forEach(([rcid,rc])=>repList.append(drawOneComment(rcid,rc,true,cid,inlineReplySlot)));
      if(!isExp){
        const moreB=el('button','ml-10 text-xs font-bold text-gray-400 hover:underline flex items-center gap-1',`↳ Xem ${replies.length} phản hồi`);
        moreB.type='button';
        moreB.onclick=()=>{ window._expThreads.add(cid); repList.classList.remove('hidden'); moreB.remove(); };
        threadWrap.append(moreB);
      }
      threadWrap.append(repList);
    }
    threadWrap.append(inlineReplySlot);
    cw.append(threadWrap);
  });
  card.append(cw);

  if(canCommentPost(p)){
    const stickyFoot=el('div','sticky bottom-0 pt-2.5 pb-1 mt-2 border-t border-white/10 z-10');
    stickyFoot.style.background='var(--ux-surface)';
    const {f,inp}=buildInlineBox(`Bình luận dưới tên ${myName}...`,
      txt=>{ delete drafts[id]; ref.child('comments').push({uid:me.uid,text:txt,at:TS}).catch(fail); },
      (txt,img)=>{ delete drafts[id]; ref.child('comments').push({uid:me.uid,text:txt,img,at:TS}).catch(fail); },
      drafts[id]||''
    );
    inp.oninput=()=>drafts[id]=inp.value;
    cb.onclick=()=>inp.focus();
    stickyFoot.append(f);
    card.append(stickyFoot);
  }else{
    card.append(el('div','text-xs text-gray-500 pt-1 italic','🔒 Chủ bài viết đã giới hạn người có thể bình luận.'));
  }
  return card;
}

let mutedPosts=JSON.parse(localStorage.getItem('mutedPosts')||'{}'), hiddenPosts=JSON.parse(localStorage.getItem('hiddenPosts')||'{}');
async function joinCommunityQuick(cid){
  const cm=communities[cid]; if(!cm||!me)return;
  if(cm.members?.[me.uid]) return openCommunityDetail(cid);
  if(cm.pending?.[me.uid]){
    await root.child(`communities/${cid}/pending/${me.uid}`).remove().catch(fail);
    return showToast('Đã hủy yêu cầu tham gia');
  }
  if(cm.privacy==='private'||cm.requireApproval){
    await root.child(`communities/${cid}/pending/${me.uid}`).set({at:TS}).catch(fail);
    showToast(`Đã gửi yêu cầu tham gia "${cm.name}"`,'amber');
  }else{
    await root.child(`communities/${cid}/members/${me.uid}`).set(true).catch(fail);
    showToast(`Đã tham gia nhóm "${cm.name}"!`,'emerald');
  }
}

function openPostGalleryModal(pid, startIdx=0){
  $('postGalleryModal')?.remove();
  const pInit=posts[pid]; if(!pInit)return;
  const imgsInit=getPostImages(pInit); if(!imgsInit.length)return;

  // Bài 1 ảnh: giao diện xem ảnh toàn màn hình giống Facebook (có caption + Thích / Bình luận / Chia sẻ bên dưới)
  if(imgsInit.length===1){
    const ov=el('div','fixed inset-0 z-[190] bg-black text-white flex flex-col justify-between overflow-hidden');
    ov.id='postGalleryModal';
    const topBar=el('div','cmv-top px-4 pb-2 flex items-center justify-between shrink-0');
    const closeB=el('button','w-10 h-10 rounded-full bg-white/15 hover:bg-white/25 flex items-center justify-center text-lg'); closeB.type='button'; closeB.innerHTML='<i class="fas fa-times"></i>';
    const moreB=el('button','w-10 h-10 rounded-full bg-white/15 hover:bg-white/25 flex items-center justify-center text-sm'); moreB.type='button'; moreB.innerHTML='<i class="fas fa-ellipsis-h"></i>';
    moreB.onclick=e=>{ e.stopPropagation(); showPostMoreMenu(moreB,pid,posts[pid]||pInit,root.child('posts/'+pid)); };
    topBar.append(closeB,moreB);

    const mid=el('div','flex-1 min-h-0 flex items-center justify-center p-2');
    const im=el('img','max-w-full max-h-full object-contain cursor-pointer'); im.src=imgsInit[0];
    im.onclick=()=>openLightbox(imgsInit[0]);
    mid.append(im);

    const bot=el('div','cmv-bot px-4 pt-3 pb-4 bg-gradient-to-t from-black via-black/85 to-transparent space-y-2.5 shrink-0');
    const pRef=root.child('posts/'+pid);
    const drawBot=cur=>{
      if(!cur)return;
      const likes=cur.likes||{}, vals=Object.values(likes).map(v=>v===true?'👍':v), myR=likes[me.uid]==null?null:(likes[me.uid]===true?'👍':likes[me.uid]);
      const cCnt=Object.keys(cur.comments||{}).length, sCnt=Object.keys(cur.shares||{}).length;
      const author=users[cur.uid]?.name||'Người dùng', pIcon=cur.privacy==='onlyme'?'🔒':cur.privacy==='friends'?'👥':'🌐';
      bot.replaceChildren(
        el('div','font-bold text-sm cursor-pointer hover:underline',author),
        el('div','text-[11px] text-gray-300',`${fmtTime(cur.at)} · ${pIcon}`),
        cur.text?el('div','text-xs sm:text-sm text-gray-100 line-clamp-3 whitespace-pre-wrap',cur.text):el('span','hidden'),
        (vals.length||cCnt||sCnt)?el('div','flex justify-between text-xs text-gray-300 pt-1',`${vals.length?[...new Set(vals)].slice(0,3).join('')+' '+vals.length:''}${cCnt?` · ${cCnt} bình luận`:''}`):el('span','hidden')
      );
      const act=el('div','grid grid-cols-3 gap-1 pt-2 border-t border-white/15 text-xs sm:text-sm font-semibold');
      const lb=el('button',`py-2 rounded-xl hover:bg-white/10 flex items-center justify-center gap-1.5 ${myR?'text-blue-400':''}`,`${myR||'👍'} ${({ '👍':'Thích','❤️':'Yêu thích','😆':'Haha','😮':'Wow','😢':'Buồn','😡':'Phẫn nộ' })[myR]||'Thích'}`);
      lb.onclick=()=>pRef.child('likes/'+me.uid).set(myR?null:'👍').catch(fail);
      const cb=el('button','py-2 rounded-xl hover:bg-white/10 flex items-center justify-center gap-1.5','💬 Bình luận');
      cb.onclick=()=>{ ov.remove(); pRef.off('value',fn); openSinglePost(pid,cur.uid); };
      const sb=el('button','py-2 rounded-xl hover:bg-white/10 flex items-center justify-center gap-1.5','↗ Chia sẻ');
      sb.onclick=()=>openShareModal(pid,cur);
      act.append(lb,cb,sb); bot.append(act);
    };
    const fn=pRef.on('value',s=>drawBot(s.val()||pInit));
    closeB.onclick=()=>{ pRef.off('value',fn); ov.remove(); };
    ov.append(topBar,mid,bot); document.body.append(ov);
    return;
  }

  // Bài nhiều ảnh: Giao diện cuộn dọc từng ảnh giống Facebook ("Bài viết của ...")
  const ov=el('div','fixed inset-0 z-[190] bg-[#0F1012] text-[var(--ux-ink)] flex flex-col overflow-hidden');
  ov.id='postGalleryModal';
  const hd=el('div','safe-top px-3 py-2.5 bg-[var(--ux-surface)] border-b border-white/10 flex items-center justify-between shrink-0');
  const bk=el('button','w-9 h-9 rounded-full hover:bg-white/10 flex items-center justify-center text-lg'); bk.type='button'; bk.innerHTML='<i class="fas fa-chevron-left"></i>';
  const hTitle=el('h3','font-extrabold text-base truncate px-2',`Bài viết của ${users[pInit.uid]?.name||'Người dùng'}`);
  hd.append(bk,hTitle,el('span','w-9'));

  const scrollBody=el('div','flex-1 min-h-0 overflow-y-auto pb-10');
  const pRef=root.child('posts/'+pid);
  const openCmtIdx=new Set();

  const renderAll=(cur)=>{
    if(!cur)return;
    const prevTop=scrollBody.scrollTop;
    const aeId=document.activeElement?.id||'';
    const imgs=getPostImages(cur), author=users[cur.uid]?.name||'Người dùng';
    hTitle.textContent=`Bài viết của ${author}`;
    scrollBody.replaceChildren();

    // Đầu bài viết tổng
    const topCard=el('div','bg-[var(--ux-surface)] p-3.5 sm:p-4 border-b border-white/10 space-y-2.5');
    const hRow=el('div','flex items-center gap-2.5');
    const isG=!!(cur.communityId&&communities[cur.communityId]);
    if(isG){
      const cm=communities[cur.communityId], isMem=!!cm.members?.[me.uid];
      hRow.append(makeGroupAvatar({name:cm.name,avatar:cm.cover},'w-10 h-10 text-sm'));
      const info=el('div','min-w-0 flex-1');
      const l1=el('div','text-sm font-bold flex items-center gap-1.5 flex-wrap');
      const gn=el('span','hover:underline cursor-pointer',cm.name||'Nhóm'); gn.onclick=()=>{ closeFn(); openCommunityDetail(cur.communityId); };
      l1.append(gn);
      if(!isMem){ const jb=el('button','text-blue-400 text-xs font-bold hover:underline','· Tham gia'); jb.onclick=()=>joinCommunityQuick(cur.communityId); l1.append(jb); }
      info.append(l1,el('div','text-xs text-gray-400',`${author} · ${fmtTime(cur.at)}`));
      hRow.append(info);
    }else{
      hRow.append(makeAvatar(cur.uid,'w-10 h-10 text-sm'));
      const info=el('div','min-w-0 flex-1');
      info.append(el('div','font-bold text-sm',author),el('div','text-xs text-gray-400',fmtTime(cur.at)));
      hRow.append(info);
    }
    topCard.append(hRow);
    if(cur.text){ const tx=el('div','text-sm whitespace-pre-wrap break-words'); appendMentionText(tx,cur.text); topCard.append(tx); }
    const pLikes=cur.likes||{}, pVals=Object.values(pLikes).map(v=>v===true?'👍':v), pMyR=pLikes[me.uid]==null?null:(pLikes[me.uid]===true?'👍':pLikes[me.uid]);
    const pCmtCnt=Object.keys(cur.comments||{}).length;
    if(pVals.length||pCmtCnt) topCard.append(el('div','flex justify-between text-xs text-gray-400',`${pVals.length?[...new Set(pVals)].slice(0,3).join('')+' '+pVals.length:''}`,`${pCmtCnt} bình luận`));
    const topAct=el('div','grid grid-cols-3 gap-1 pt-2 border-t border-white/10 text-xs font-semibold');
    const tLk=el('button',`py-1.5 rounded-xl hover:bg-white/5 ${pMyR?'text-blue-400':''}`,`${pMyR||'👍'} Thích`); tLk.onclick=()=>pRef.child('likes/'+me.uid).set(pMyR?null:'👍').catch(fail);
    const tCm=el('button','py-1.5 rounded-xl hover:bg-white/5','💬 Bình luận'); tCm.onclick=()=>{ closeFn(); openSinglePost(pid,cur.uid); };
    const tSh=el('button','py-1.5 rounded-xl hover:bg-white/5','↗ Chia sẻ'); tSh.onclick=()=>openShareModal(pid,cur);
    topAct.append(tLk,tCm,tSh); topCard.append(topAct);
    scrollBody.append(topCard);

    // Từng bức ảnh kèm cảm xúc, bình luận, chia sẻ riêng
    imgs.forEach((src,idx)=>{
      const pm=(cur.photoMeta&&cur.photoMeta[idx])||{};
      const phLikes=pm.likes||{}, phVals=Object.values(phLikes).map(v=>v===true?'👍':v), phMyR=phLikes[me.uid]==null?null:(phLikes[me.uid]===true?'👍':phLikes[me.uid]);
      const phCmts=Object.entries(pm.comments||{});

      const sec=el('div','bg-[var(--ux-surface)] mt-2.5 border-y border-white/10'); sec.id=`pgPhoto_${idx}`;
      const im=el('img','w-full max-h-[75vh] object-contain bg-black cursor-pointer'); im.src=src;
      im.onclick=()=>openLightbox(src,imgs,idx);
      sec.append(im);

      const foot=el('div','p-3 space-y-2');
      const phCap=cur.photoCaptions?.[idx];
      if(phCap){ const cpEl=el('div','text-xs sm:text-sm whitespace-pre-wrap break-words'); appendMentionText(cpEl,phCap); foot.append(cpEl); }
      if(phVals.length||phCmts.length){
        const st=el('div','flex items-center justify-between text-xs text-gray-400');
        st.append(el('span','',phVals.length?`${[...new Set(phVals)].slice(0,3).join('')} ${phVals.length}`:''),el('span','',phCmts.length?`${phCmts.length} bình luận`:''));
        foot.append(st);
      }

      const bar=el('div','grid grid-cols-3 gap-1 pt-1.5 border-t border-white/10 text-xs font-semibold');
      const rLbl={'👍':'Thích','❤️':'Yêu thích','😆':'Haha','😮':'Wow','😢':'Buồn','😡':'Phẫn nộ'}[phMyR]||'Thích';
      const lkB=el('button',`py-1.5 rounded-xl hover:bg-white/5 flex items-center justify-center gap-1 select-none ${phMyR?'text-blue-400':''}`,`${phMyR||'👍'} ${rLbl}`);
      let hvT=0, hdT=0, hldT=0, held=false, pBar=null;
      const closePB=()=>{ clearTimeout(hdT); if(pBar){ pBar.remove(); pBar=null; } };
      const openPB=()=>{
        clearTimeout(hdT); document.querySelectorAll('.u477-pk').forEach(x=>x.remove());
        pBar=el('div','u477-pk flex items-center justify-around gap-1.5 w-auto px-2.5 py-1.5'); pBar.style.zIndex='210';
        ['👍','❤️','😆','😮','😢','😡'].forEach(em=>{
          const actOn=phMyR===em, eb=el('button',`w-8 h-8 rounded-full flex items-center justify-center text-lg hover:scale-125 ${actOn?'bg-blue-500/25 ring-2 ring-blue-400':''}`,em);
          eb.onclick=ev=>{ ev.stopPropagation(); closePB(); pRef.child(`photoMeta/${idx}/likes/${me.uid}`).set(actOn?null:em).catch(fail); };
          pBar.append(eb);
        });
        pBar.onmouseenter=()=>clearTimeout(hdT); pBar.onmouseleave=()=>{ hdT=setTimeout(closePB,180); };
        positionMenu(pBar,lkB.getBoundingClientRect(),true);
      };
      lkB.onmouseenter=()=>{ hvT=setTimeout(openPB,500); };
      lkB.onmouseleave=()=>{ clearTimeout(hvT); hdT=setTimeout(closePB,200); };
      lkB.addEventListener('pointerdown',e=>{ if(e.pointerType==='mouse')return; held=false; hldT=setTimeout(()=>{ held=true; openPB(); },450); });
      lkB.addEventListener('pointerup',()=>clearTimeout(hldT)); lkB.addEventListener('pointercancel',()=>clearTimeout(hldT));
      lkB.onclick=()=>{ if(held){ held=false; return; } clearTimeout(hvT); closePB(); pRef.child(`photoMeta/${idx}/likes/${me.uid}`).set(phMyR?null:'👍').catch(fail); };

      const cmtWrap=el('div',`space-y-2 pt-2 border-t border-white/10 ${openCmtIdx.has(idx)||phCmts.length?'':'hidden'}`);
      const cmB=el('button','py-1.5 rounded-xl hover:bg-white/5 flex items-center justify-center gap-1','💬 Bình luận');
      cmB.onclick=()=>{
        if(openCmtIdx.has(idx)){ openCmtIdx.delete(idx); cmtWrap.classList.add('hidden'); }
        else{ openCmtIdx.add(idx); cmtWrap.classList.remove('hidden'); setTimeout(()=>$(`pgCmtInp_${idx}`)?.focus(),30); }
      };

      const shB=el('button','py-1.5 rounded-xl hover:bg-white/5 flex items-center justify-center gap-1','↗ Chia sẻ');
      shB.onclick=()=>{
        sharingCtx={id:pid,uid:cur.uid,author,text:cur.text||'',img:src};
        openSendToModal('all');
      };
      bar.append(lkB,cmB,shB); foot.append(bar);

      phCmts.forEach(([,c])=>{
        const cr=el('div','flex items-start gap-2 text-xs');
        cr.append(makeAvatar(c.uid,'w-7 h-7 text-[10px]',false),(()=>{
          const b=el('div','bg-[#242526] rounded-2xl px-3 py-1.5 max-w-[85%]');
          b.append(el('div','font-bold',users[c.uid]?.name||'Người dùng'),el('div','text-gray-200 break-words',c.text||''));
          return b;
        })());
        cmtWrap.append(cr);
      });
      const cForm=el('form','flex items-center gap-2');
      const cInp=el('input','flex-1 bg-[#242526] border border-white/10 rounded-full px-3.5 py-1.5 text-xs outline-none focus:border-blue-500');
      cInp.id=`pgCmtInp_${idx}`; cInp.placeholder=`Bình luận ảnh ${idx+1}...`;
      const cSend=el('button','text-blue-400 font-bold text-xs px-2','Gửi'); cSend.type='submit';
      cForm.onsubmit=e=>{
        e.preventDefault(); const t=cInp.value.trim(); if(!t)return;
        cInp.value=''; openCmtIdx.add(idx);
        pRef.child(`photoMeta/${idx}/comments`).push({uid:me.uid,text:t,at:TS}).catch(fail);
      };
      cForm.append(makeAvatar(me.uid,'w-7 h-7 text-[10px]',false),cInp,cSend);
      cmtWrap.append(cForm);
      foot.append(cmtWrap); sec.append(foot); scrollBody.append(sec);
    });

    if(prevTop) scrollBody.scrollTop=prevTop;
    if(aeId&&$(aeId)) $(aeId).focus();
  };

  let first=true;
  const fn=pRef.on('value',s=>{
    renderAll(s.val()||pInit);
    if(first){
      first=false;
      if(startIdx>0) setTimeout(()=>$(`pgPhoto_${startIdx}`)?.scrollIntoView({behavior:'instant',block:'start'}),40);
    }
  });
  const closeFn=()=>{ pRef.off('value',fn); ov.remove(); };
  bk.onclick=closeFn;
  ov.append(hd,scrollBody); document.body.append(ov);
}

const canViewPost=p=>{
  if(p.archived||p.trashed) return false;
  if(p.uid!==me?.uid&&!p.communityId&&users[p.uid]?.profileLocked&&!friendsMap[me?.uid]?.[p.uid]) return false;
  if(p.communityId){
    const cm=communities[p.communityId];
    if(!cm) return false;
    if(p.communityStatus&&p.communityStatus!=='approved'&&p.uid!==me?.uid&&cm.owner!==me?.uid) return false;
    if(cm.privacy==='private'&&!cm.members?.[me?.uid]) return false;
    return true;
  }
  return !p.privacy||p.privacy==='public'||p.uid===me?.uid||(p.privacy==='friends'&&!!friendsMap[me?.uid]?.[p.uid]);
};
const canCommentPost=p=>!p.commentPrivacy||p.commentPrivacy==='public'||p.uid===me?.uid||(p.commentPrivacy==='friends'&&!!friendsMap[me?.uid]?.[p.uid]);

function showPostMoreMenu(anchor,id,p,ref){
  document.querySelectorAll('.chat-menu,.u477-pk').forEach(x=>x.remove());
  const menu=el('div','chat-menu'), isMine=p.uid===me.uid, isPin=users[me.uid]?.pinnedPost===id, isMuted=!!mutedPosts[id];
  const items=[];
  if(isMine) items.push({icon:'fa-thumbtack',label:isPin?'Bỏ ghim bài viết':'Ghim bài viết',onClick:()=>root.child(`users/${me.uid}/pinnedPost`).set(isPin?null:id).then(()=>showToast(isPin?'Đã bỏ ghim bài viết':'Đã ghim bài viết lên trang cá nhân','amber'))});
  if(savedPosts[id]){
    items.push({icon:'fa-folder-plus',label:'Thêm / Đổi bộ sưu tập',onClick:()=>openSaveToColModal(id)});
    items.push({icon:'fa-bookmark',label:'Bỏ lưu bài viết',onClick:()=>{ delete savedPosts[id]; if(typeof savedColMap!=='undefined'){delete savedColMap[id];saveSavedMeta();} savePref('savedPosts',savedPosts); showToast('Đã bỏ lưu'); if(viewMode==='saved')renderSavedPage(); else if(viewMode==='feed')renderFeed(); else renderProfilePage(); }});
  }else{
    items.push({icon:'fa-bookmark',label:'Lưu bài viết',onClick:()=>{ savedPosts[id]=true; savePref('savedPosts',savedPosts); openSaveToColModal(id); }});
  }
  if(isMine){
    items.push({sep:true});
    items.push({icon:'fa-comment-dots',label:'Ai có thể bình luận về bài viết?',onClick:()=>openPostPrivacyModal(id,p,'comment')});
    items.push({icon:'fa-history',label:'Xem lịch sử chỉnh sửa',onClick:()=>openEditHistoryModal(id,p)});
    items.push({icon:'fa-pen',label:'Chỉnh sửa bài viết',onClick:()=>openEditPostModal(id,p)});
    items.push({icon:'fa-cog',label:'Chỉnh sửa đối tượng',onClick:()=>openPostPrivacyModal(id,p,'view')});
  }
  items.push({icon:isMuted?'fa-bell':'fa-bell-slash',label:isMuted?'Nhận thông báo về bài viết này':'Tắt thông báo về bài viết này',onClick:()=>{
    if(mutedPosts[id]) delete mutedPosts[id]; else mutedPosts[id]=1;
    savePref('mutedPosts',mutedPosts);
    showToast(mutedPosts[id]?'Bạn sẽ không nhận được thông báo về bài viết này':'Đã bật thông báo về bài viết này');
  }});
  items.push({icon:'fa-link',label:'Sao chép liên kết',onClick:()=>{ const url=location.protocol==='file:'?(location.href.split('#')[0]+'#post='+id):(location.origin+'/post/'+id); navigator.clipboard?.writeText(url); showToast('Đã sao chép liên kết','emerald'); }});
  if(!isMine){
    items.push({icon:'fa-eye-slash',label:'Ẩn bài viết',onClick:()=>{ hiddenPosts[id]=1; savePref('hiddenPosts',hiddenPosts); showToast('Đã ẩn bài viết'); if($('postViewModal')&&!$('postViewModal').classList.contains('hidden'))closePostView(); if(viewMode==='feed')renderFeed(); else renderProfilePage(); }});
  }
  if(isMine){
    items.push({sep:true});
    items.push({icon:'fa-archive',label:'Chuyển vào kho lưu trữ',onClick:()=>ref.update({archived:true}).then(()=>showToast('Đã chuyển bài viết vào Kho lưu trữ','emerald')).catch(fail)});
    items.push({icon:'fa-trash',label:'Xóa bài viết vĩnh viễn',danger:true,onClick:async()=>{
      if(!(await webConfirm('Xóa vĩnh viễn bài viết này (bao gồm toàn bộ ảnh/video)? Dữ liệu sẽ bị xóa khỏi Firebase và không thể khôi phục.','Xóa vĩnh viễn',true))) return;
      try{
        await ref.remove();
        if(users[me.uid]?.pinnedPost===id) await root.child(`users/${me.uid}/pinnedPost`).remove().catch(()=>{});
        if(savedPosts[id]){ delete savedPosts[id]; savePref('savedPosts',savedPosts); }
        if(typeof savedColMap!=='undefined'&&savedColMap[id]){ delete savedColMap[id]; saveSavedMeta(); }
        feedOrder=feedOrder.filter(x=>x!==id);
        if($('postViewModal')&&!$('postViewModal').classList.contains('hidden')&&window._curViewPid===id) closePostView();
        if(typeof scheduleOfflineSnapshot==='function') scheduleOfflineSnapshot();
        showToast('Đã xóa vĩnh viễn bài viết khỏi Firebase','emerald');
      }catch(err){ fail(err); }
    }});
  }
  items.forEach(it=>{
    if(it.sep){ menu.append(el('div','chat-menu-sep')); return; }
    const b=el('button',`chat-menu-item ${it.danger?'danger':''}`);
    b.append(el('i',`fas ${it.icon}`),el('span','',it.label));
    b.onclick=()=>{ menu.remove(); it.onClick(); };
    menu.append(b);
  });
  positionMenu(menu,anchor.getBoundingClientRect(),false);
  setTimeout(()=>document.addEventListener('click',function h(e){ if(!menu.contains(e.target)){ menu.remove(); document.removeEventListener('click',h); } }),50);
}

let editingPostId=null, ppCtx=null;
function openEditPostModal(id,p){
  editingPostId=id;
  $('epAvatar').replaceChildren(makeAvatar(me.uid,'w-10 h-10 text-sm'));
  $('epName').textContent=users[me.uid]?.name||'Bạn';
  $('epText').value=p.text||'';
  $('epPrivacy').value=p.privacy||'public'; $('epPrivacy')._syncUI?.();
  $('epAiFlag').checked=!!p.ai;
  $('editPostModal').classList.remove('hidden');
}
$('editPostForm').onsubmit=async e=>{
  e.preventDefault(); if(!editingPostId||!posts[editingPostId])return;
  const p=posts[editingPostId], newTxt=$('epText').value.trim();
  try{
    if((p.text||'')!==newTxt){
      await root.child(`posts/${editingPostId}/editHistory`).push({text:p.text||'',at:p.editedAt||p.at||Date.now()});
    }
    await root.child(`posts/${editingPostId}`).update({text:newTxt,privacy:$('epPrivacy').value,ai:$('epAiFlag').checked||null,editedAt:TS});
    closeModal('editPostModal'); showToast('Đã lưu chỉnh sửa bài viết','emerald');
  }catch(err){ fail(err); }
};

function openPostPrivacyModal(id,p,kind){
  ppCtx={id,kind,val:kind==='comment'?(p.commentPrivacy||'public'):(p.privacy||'public')};
  $('ppTitle').textContent=kind==='comment'?'Ai có thể bình luận về bài viết?':'Chọn đối tượng';
  $('ppDesc').textContent=kind==='comment'?'Kiểm soát ai có thể bình luận vào bài viết này.':'Bài viết của bạn có thể hiển thị trên Bảng tin và Trang cá nhân.';
  const opts=[
    {v:'public',ic:'fa-globe-asia',t:'Công khai',d:kind==='comment'?'Bất kỳ ai cũng có thể bình luận':'Bất kỳ ai trên S-Chat Social'},
    {v:'friends',ic:'fa-user-friends',t:'Bạn bè',d:'Chỉ bạn bè của bạn'},
    {v:'onlyme',ic:'fa-lock',t:'Chỉ mình tôi',d:kind==='comment'?'Chỉ bạn mới có thể bình luận':'Chỉ mình bạn xem được'}
  ];
  const draw=()=>{
    $('ppOptions').replaceChildren(...opts.map(o=>{
      const on=ppCtx.val===o.v, row=el('button',`w-full flex items-center justify-between gap-3 p-3 rounded-xl text-left ${on?'bg-blue-600/15 border border-blue-500/40':'hover:bg-white/5 border border-transparent'}`);
      row.type='button';
      const l=el('div','flex items-center gap-3');
      const icS=el('span','w-10 h-10 rounded-full bg-[#242526] flex items-center justify-center text-gray-200'); icS.innerHTML=`<i class="fas ${o.ic}"></i>`;
      l.append(icS, (()=>{const d=el('div'); d.append(el('div','font-bold text-sm',o.t),el('div','text-xs text-gray-400',o.d)); return d;})());
      row.append(l,el('span',`w-5 h-5 rounded-full border-2 flex items-center justify-center ${on?'border-blue-500':'border-gray-500'}`,on?'●':''));
      row.onclick=()=>{ ppCtx.val=o.v; draw(); };
      return row;
    }));
  };
  draw(); $('postPrivacyModal').classList.remove('hidden');
}
async function savePostPrivacyChoice(){
  if(!ppCtx)return;
  const field=ppCtx.kind==='comment'?'commentPrivacy':'privacy';
  try{ await root.child(`posts/${ppCtx.id}/${field}`).set(ppCtx.val); closeModal('postPrivacyModal'); showToast('Đã cập nhật quyền riêng tư','emerald'); }catch(e){ fail(e); }
}

function openEditHistoryModal(id,p){
  const body=$('ehBody'); body.replaceChildren();
  const hist=Object.values(p.editHistory||{}).sort((a,b)=>(a.at||0)-(b.at||0));
  const versions=[...hist,{text:p.text||'',at:p.editedAt||p.at,current:true}];
  if(versions.length<=1&&!p.editedAt){ body.append(el('div','text-sm text-gray-400 py-6 text-center','Bài viết này chưa từng được chỉnh sửa.')); }
  else versions.reverse().forEach(v=>{
    const card=el('div','p-3 rounded-xl bg-[#242526] border border-white/10 space-y-1.5');
    card.append(el('div','text-xs font-bold text-blue-300',fmtTime(v.at)+(v.current?' (Phiên bản hiện tại)':'')), el('div','text-sm text-gray-200 whitespace-pre-wrap',v.text||'(Không có chữ)'));
    body.append(card);
  });
  $('editHistoryModal').classList.remove('hidden');
}

let sharingCtx=null, sendToSelected=new Set(), sendToMode='all';
function openShareModal(postId,p){
  sharingCtx={id:postId,uid:p.uid,author:(users[p.uid]&&users[p.uid].name)||'Người dùng',text:p.text||'',img:getPostImages(p)[0]||''};
  $('shareMyAv').replaceChildren(makeAvatar(me.uid,'w-10 h-10 text-sm'));
  $('shareMyName').textContent=(users[me.uid]&&users[me.uid].name)||'Bạn';
  $('shareNote').value='';
  const qp=$('shareQuickPeers'); qp.replaceChildren();
  Object.keys(users).filter(u=>u!==me.uid&&!isBlocked(u)).slice(0,8).forEach(uid=>{
    const b=el('button','shrink-0 flex flex-col items-center gap-1 w-14'); b.type='button';
    b.append(makeAvatar(uid,'w-11 h-11 text-sm'),el('span','text-[10.5px] text-gray-300 truncate w-full text-center',users[uid].name||'User'));
    b.onclick=async()=>{
      await root.child('chats/'+roomOf(uid)).push({uid:me.uid,text:$('shareNote').value.trim()||null,sharedPost:sharingCtx,at:TS});
      await root.child(`posts/${postId}/shares/${me.uid}`).set(true).catch(()=>{});
      closeModal('shareModal'); showToast('Đã gửi tới '+users[uid].name,'emerald');
    };
    qp.append(b);
  });
  $('shareModal').classList.remove('hidden');
}
async function shareNowToFeed(){
  if(!sharingCtx)return;
  try{
    await root.child('posts').push({uid:me.uid,text:$('shareNote').value.trim(),sharedPost:sharingCtx,at:TS});
    await root.child(`posts/${sharingCtx.id}/shares/${me.uid}`).set(true).catch(()=>{});
    closeModal('shareModal'); showToast('Đã chia sẻ lên Bảng tin','emerald');
  }catch(e){ fail(e); }
}
async function shareToStory(){
  if(!sharingCtx)return;
  try{
    await root.child('stories').push({uid:me.uid,caption:(sharingCtx.text||'Bài viết được chia sẻ').slice(0,150),img:sharingCtx.img||'',at:TS});
    closeModal('shareModal'); showToast('Đã chia sẻ lên Tin của bạn','emerald');
  }catch(e){ fail(e); }
}
function copyPostLink(){
  if(!sharingCtx)return;
  const link=location.protocol==='file:'?`${location.href.split('#')[0]}#post=${sharingCtx.id}`:`${location.origin}/post/${sharingCtx.id}`;
  if(navigator.clipboard) navigator.clipboard.writeText(link);
  showToast('Đã sao chép liên kết bài viết','emerald');
}
function openSendToModal(mode='all'){
  sendToMode=mode; sendToSelected=new Set(); $('sendToSearch').value=''; $('sendToMsg').value='';
  $('sendToTitle').textContent=mode==='groups'?'Gửi đến nhóm chat':'Gửi đến';
  $('sendToSearch').placeholder=mode==='groups'?'Tìm kiếm nhóm chat đã tạo...':'Tìm kiếm người và nhóm...';
  renderSendToList(); $('sendToModal').classList.remove('hidden');
}
function renderSendToList(){
  const list=$('sendToList'), kw=$('sendToSearch').value.trim().toLowerCase(); list.replaceChildren();
  const addRow=(key,avEl,name,sub='')=>{
    if(kw&&!name.toLowerCase().includes(kw))return;
    const chk=sendToSelected.has(key);
    const row=el('button','w-full flex items-center justify-between p-2 rounded-xl hover:bg-white/5 text-left'); row.type='button';
    const l=el('div','flex items-center gap-3 min-w-0');
    const txt=el('div','min-w-0'); txt.append(el('div','text-sm font-medium truncate',name));
    if(sub) txt.append(el('div','text-[11px] text-gray-400',sub));
    l.append(avEl,txt);
    const box=el('span',`w-5 h-5 rounded-md border flex items-center justify-center text-xs shrink-0 ${chk?'bg-blue-600 border-blue-600 text-white':'border-gray-500'}`,chk?'✓':'');
    row.append(l,box);
    row.onclick=()=>{ if(sendToSelected.has(key))sendToSelected.delete(key); else sendToSelected.add(key); renderSendToList(); };
    list.append(row);
  };
  const myGroups=Object.entries(groups).filter(([,g])=>g.members&&g.members[me.uid]);
  if(sendToMode!=='groups'){
    Object.keys(users).filter(u=>u!==me.uid&&!isBlocked(u)).forEach(u=>addRow('u:'+u,makeAvatar(u,'w-9 h-9 text-xs'),users[u].name||'Người dùng'));
  }
  myGroups.forEach(([gid,g])=>addRow('g:'+gid,makeGroupAvatar(g,'w-9 h-9 text-xs'),g.name||'Nhóm',`${Object.keys(g.members||{}).length} thành viên`));
  if(sendToMode==='groups'&&!list.children.length){
    const emp=el('div','text-center py-6 space-y-3');
    emp.append(el('div','text-xs text-gray-400',kw?'Không tìm thấy nhóm chat nào phù hợp.':'Bạn chưa có nhóm chat nào.'));
    if(!kw){
      const mk=el('button','px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-500 text-white text-xs font-bold','+ Tạo nhóm chat');
      mk.type='button'; mk.onclick=()=>{ closeModal('sendToModal'); closeModal('shareModal'); openGroupModal(); };
      emp.append(mk);
    }
    list.append(emp);
  }
}
$('sendToSearch').oninput=renderSendToList;
async function submitSendTo(){
  if(!sendToSelected.size) return showToast('Chọn ít nhất 1 người hoặc nhóm','amber');
  const note=$('sendToMsg').value.trim()||null;
  try{
    await Promise.all([...sendToSelected].map(k=>{
      const r=k.startsWith('g:')?root.child(`groups/${k.slice(2)}/messages`):root.child(`chats/${roomOf(k.slice(2))}`);
      return r.push({uid:me.uid,text:note,sharedPost:sharingCtx,at:TS});
    }));
    await root.child(`posts/${sharingCtx.id}/shares/${me.uid}`).set(true).catch(()=>{});
    closeModal('sendToModal'); closeModal('shareModal');
    showToast(`Đã gửi tới ${sendToSelected.size} cuộc trò chuyện`,'emerald');
  }catch(e){ fail(e); }
}

window._postViewStack=[];
function showPostModalData(pid,p,fromStack=false){
  if(p&&isBlocked(p.uid)) return showToast('Nội dung này không hiển thị','amber');
  const modal=$('postViewModal'), slot=$('postViewSlot');
  if(!fromStack){
    if(!modal.classList.contains('hidden')&&window._curViewPid&&window._curViewPid!==pid){
      window._postViewStack.push({pid:window._curViewPid,scrollTop:slot.scrollTop||0});
    }else if(modal.classList.contains('hidden')){
      window._postViewStack=[];
      window._savedScrollY=window.scrollY;
    }
  }
  window._curViewPid=pid;
  $('pvBackBtn')?.classList.toggle('hidden',!window._postViewStack.length);
  $('pvSpacer')?.classList.toggle('hidden',!!window._postViewStack.length);
  const author=users[p.uid]?.name||'Người dùng';
  if($('pvTitle')) $('pvTitle').textContent=`Bài viết của ${author}`;
  slot.replaceChildren(renderPostCard(pid,p,true));
  modal.classList.remove('hidden');
  if(!fromStack) slot.scrollTop=0;
}
function backPostView(){
  if(!window._postViewStack.length) return closePostView();
  const prev=window._postViewStack.pop(), p=posts[prev.pid];
  if(p){
    showPostModalData(prev.pid,p,true);
    requestAnimationFrame(()=>{ $('postViewSlot').scrollTop=prev.scrollTop||0; });
  }else{
    root.child('posts/'+prev.pid).once('value',s=>{
      if(s.exists()){ showPostModalData(prev.pid,s.val(),true); requestAnimationFrame(()=>{ $('postViewSlot').scrollTop=prev.scrollTop||0; }); }
      else backPostView();
    });
  }
}
function closePostView(){
  window._postViewStack=[];
  window._curViewPid=null;
  closeModal('postViewModal');
  if(location.hash.startsWith('#post=')||location.pathname.startsWith('/post/')){
    if(location.protocol==='file:') history.replaceState(null,'','#');
    else history.replaceState(null,'','/');
  }
  if(window._savedScrollY!=null){
    const sy=window._savedScrollY; window._savedScrollY=null;
    window.scrollTo(0,sy);
  }
}
window._singlePostId=null;
window._singlePostCache=null;
window._singlePostFromChat=null;
window._singlePostStack=[];

function openSharedPostFromChat(pid,fallbackUid,chatKey){
  document.querySelectorAll('.chat-menu,.u477-pk').forEach(x=>x.remove());
  closeModal('postViewModal');
  closeModal('mobileChatModal');
  if(innerWidth<1024 && typeof boxes!=='undefined') Object.values(boxes).forEach(b=>b.close());
  openDedicatedPostPage(pid,fallbackUid,{fromChatKey:chatKey||null});
}

function openDedicatedPostPage(pid,fallbackUid,opts={}){
  if(!pid){
    if(fallbackUid) openProfilePage(fallbackUid);
    else showToast('Bài viết không tồn tại hoặc đã bị xóa','amber');
    return;
  }
  const loadAndShow=pObj=>{
    if(pObj&&isBlocked(pObj.uid)) return showToast('Nội dung này không hiển thị','amber');
    if(opts.pushPrev && window._singlePostId && window._singlePostId!==pid){
      window._singlePostStack.push(window._singlePostId);
    }else if(!opts.keepReturn){
      window._singlePostStack=[];
      window._singlePostFromChat=opts.fromChatKey||null;
    }
    hideAllViews();
    viewMode='post';
    window._singlePostId=pid;
    window._singlePostCache=pObj;
    document.documentElement.classList.add('sp-mob-full');
    if($('appScreen')) $('appScreen').className='w-full min-w-0 pb-0 lg:pb-6';
    $('singlePostLayout')?.classList.remove('hidden');
    if(typeof setRoute==='function') setRoute('/post/'+pid);
    renderSinglePostPage();
    window.scrollTo({top:0,behavior:'instant'});
  };

  if(posts[pid]) loadAndShow(posts[pid]);
  else{
    root.child('posts/'+pid).once('value',s=>{
      if(s.exists()) loadAndShow(s.val());
      else if(fallbackUid) openProfilePage(fallbackUid);
      else showToast('Bài viết không tồn tại hoặc đã bị xóa','amber');
    }).catch(()=>fallbackUid&&openProfilePage(fallbackUid));
  }
}

function backFromDedicatedPost(){
  if(window._singlePostStack.length){
    const prevPid=window._singlePostStack.pop();
    openDedicatedPostPage(prevPid,null,{keepReturn:true});
    return;
  }
  if(window._singlePostFromChat){
    const k=window._singlePostFromChat;
    window._singlePostFromChat=null;
    openMessagesPage(k);
    return;
  }
  goHome('all');
}

function renderSinglePostPage(){
  if(!me||viewMode!=='post'||!window._singlePostId)return;
  const wrap=$('singlePostLayout'); if(!wrap)return;
  const pid=window._singlePostId, p=posts[pid]||window._singlePostCache;
  if(!p){ wrap.replaceChildren(el('div','glass-card p-8 text-center text-sm text-gray-400','Bài viết không tồn tại hoặc đã bị xóa.')); return; }
  window._singlePostCache=p;

  const ae=document.activeElement;
  const keepFocus=ae&&wrap.contains(ae)&&(ae.tagName==='INPUT'||ae.tagName==='TEXTAREA');
  const selPos=keepFocus?ae.selectionStart:null;

  const author=users[p.uid]?.name||'Người dùng', pIcon=p.privacy==='onlyme'?'🔒':p.privacy==='friends'?'👥':'🌐';
  const topBar=el('div','safe-top sticky top-0 z-30 bg-[var(--ux-surface)] border-b border-white/10 px-2.5 sm:px-3 py-2 flex items-center justify-between gap-2 lg:rounded-t-2xl');
  const left=el('div','flex items-center gap-2 min-w-0 flex-1');
  const backBtn=el('button','w-9 h-9 rounded-full hover:bg-white/10 flex items-center justify-center text-lg shrink-0');
  backBtn.type='button'; backBtn.title='Quay lại'; backBtn.innerHTML='<i class="fas fa-chevron-left"></i>';
  backBtn.onclick=()=>{
    if(window._singlePostStack.length){ backFromDedicatedPost(); }
    else goHome('all');
  };
  left.append(backBtn);

  if(window._singlePostFromChat){
    const msgBack=el('button','px-2.5 py-1 rounded-full bg-blue-600/15 hover:bg-blue-600/25 text-blue-400 text-[11px] font-bold flex items-center gap-1 shrink-0');
    msgBack.type='button'; msgBack.innerHTML='<i class="fas fa-comment-dots"></i><span>Tin nhắn</span>';
    msgBack.onclick=()=>{ const k=window._singlePostFromChat; window._singlePostFromChat=null; openMessagesPage(k); };
    left.append(msgBack);
  }

  const authorBtn=el('div','flex items-center gap-2.5 min-w-0 flex-1 cursor-pointer lg:hidden');
  authorBtn.onclick=()=>openProfilePage(p.uid);
  const aMeta=el('div','min-w-0');
  aMeta.append(el('div','font-bold text-sm truncate leading-tight',author),el('div','text-[11px] text-gray-400 truncate',`${fmtTime(p.at)} · ${pIcon}`));
  authorBtn.append(makeAvatar(p.uid,'w-9 h-9 text-xs'),aMeta);

  const pcTitle=el('div','hidden lg:block font-extrabold text-sm truncate',`Bài viết của ${author}`);
  left.append(authorBtn,pcTitle);

  const moreB=el('button','w-9 h-9 rounded-full hover:bg-white/10 text-gray-400 hover:text-white flex items-center justify-center shrink-0 lg:hidden');
  moreB.type='button'; moreB.innerHTML='<i class="fas fa-ellipsis-h"></i>';
  moreB.onclick=e=>{ e.stopPropagation(); showPostMoreMenu(moreB,pid,p,root.child('posts/'+pid)); };
  topBar.append(left,moreB);

  const cardWrap=el('div','bg-[var(--ux-surface)] lg:rounded-b-2xl lg:border lg:border-t-0 lg:border-white/10 overflow-visible');
  cardWrap.append(renderPostCard(pid,p,true));

  wrap.replaceChildren(topBar,cardWrap);
  if(keepFocus){
    const ni=wrap.querySelector('input:not([type=file]),textarea');
    if(ni){ ni.focus(); if(selPos!=null)try{ ni.setSelectionRange(selPos,selPos); }catch(_){} }
  }
}

function openSinglePost(pid,fallbackUid){
  if(viewMode==='messages'){ openDedicatedPostPage(pid,fallbackUid,{fromChatKey:msgPageKey}); return; }
  if(viewMode==='post'){ openDedicatedPostPage(pid,fallbackUid,{pushPrev:true,keepReturn:true}); return; }
  if(pid&&posts[pid]){
    showPostModalData(pid,posts[pid]);
  }else if(pid){
    root.child('posts/'+pid).once('value',s=>{
      if(s.exists()) showPostModalData(pid,s.val());
      else if(fallbackUid) openProfilePage(fallbackUid);
      else showToast('Bài viết không tồn tại hoặc đã bị xóa','amber');
    }).catch(()=>fallbackUid&&openProfilePage(fallbackUid));
  }else if(fallbackUid){
    openProfilePage(fallbackUid);
  }
}
let feedLimit=15;
function renderFeed(){
  if(typeof scheduleOfflineSnapshot==='function') scheduleOfflineSnapshot();
  if(!me||viewMode!=='feed'||!loadedFeed)return;
  syncFeedOrder();
  const list=feedOrder.map(id=>[id,posts[id]]).filter(([id,p])=>{
    if(!p||isBlocked(p.uid)||hiddenPosts[id]||!canViewPost(p))return false;
    if(filterMode==='mine'&&p.uid!==me.uid)return false;
    if(filterMode==='saved'&&!savedPosts[id])return false;
    if(filterMode==='media'&&!getPostImages(p).length)return false;
    if(searchTerm){ const a=((users[p.uid]&&users[p.uid].name)||'').toLowerCase(), b=(p.text||'').toLowerCase(); return a.includes(searchTerm)||b.includes(searchTerm); }
    return true;
  });
  const hasMore=list.length>feedLimit;
  const feedEl=$('feed'), prevCards={};
  [...feedEl.children].forEach(ch=>{ if(ch.dataset?.pid) prevCards[ch.dataset.pid]=ch; });
  const getPostSig=(id,p)=>{
    const u=users[p.uid]||{}, cm=p.communityId?communities[p.communityId]:null;
    return JSON.stringify([p.text,p.at,p.editedAt,p.privacy,p.commentPrivacy,p.likes,p.comments,p.shares,p.pollVotes,p.ai,p.img,p.imgs,savedPosts[id]?1:0,u.name,u.avatar,cm?.name,cm?.members?.[me.uid]?1:0,cm?.pending?.[me.uid]?1:0]);
  };
  const nodes=list.slice(0,feedLimit).map(([id,p])=>{
    const sig=getPostSig(id,p), old=prevCards[id];
    if(old&&old._sig===sig) return old;
    const c=renderPostCard(id,p); c._sig=sig; return c;
  });
  if(filterMode==='all'&&!searchTerm){
    const pymk=buildPymkFeedCard();
    if(pymk){
      if(window._pymkFeedIdx==null) window._pymkFeedIdx=nodes.length?Math.floor(Math.random()*Math.min(4,nodes.length+1)):0;
      nodes.splice(Math.min(window._pymkFeedIdx,nodes.length),0,pymk);
    }
  }
  if(hasMore){
    const moreBtn=el('button','w-full py-3 rounded-2xl glass-card hover:bg-white/5 text-xs sm:text-sm font-bold text-blue-400',`Xem thêm bài viết (${list.length-feedLimit} bài cũ hơn)`);
    moreBtn.type='button';
    moreBtn.onclick=()=>{ feedLimit+=15; renderFeed(); };
    nodes.push(moreBtn);
  }
  if(!nodes.length){ feedEl.replaceChildren(el('div','glass-card p-8 text-center text-gray-400 text-sm','Chưa có bài viết nào phù hợp.')); return; }
  const sameDom=feedEl.children.length===nodes.length&&nodes.every((n,i)=>feedEl.children[i]===n);
  if(!sameDom) feedEl.replaceChildren(...nodes);
}