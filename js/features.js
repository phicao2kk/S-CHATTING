/* RADAR (#186) */
let radarScanning=false, radarRangeKm=10, radarMaxBlips=+(localStorage.getItem('radarMaxBlips')||6), radarGender=localStorage.getItem('radarGender')||'all', radarPage=0, radarListLimit=12, radarSearchKw='', radarOnlyOnline=false;
let radarGpsGranted=false, radarUpdatingGps=false;

function setRadarGpsBlocked(blocked, permDenied=false){
  radarGpsGranted=!blocked;
  $('radarGpsGate')?.classList.toggle('hidden',!blocked);
  ['radarControlsRow','radarCircle','radarActionRow','radarStatus','radarResults'].forEach(id=>{
    $(id)?.classList.toggle('hidden',blocked);
  });
  if(blocked){
    $('radarPairDist')?.classList.add('hidden');
    $('radarPagerBar')?.remove();
    const desc=$('radarGpsGateDesc'), btn=$('radarGrantGpsBtn');
    if(desc){
      desc.innerHTML=permDenied
        ?'Trình duyệt đang <b>chặn quyền Vị trí (GPS)</b> nên không thể tự bật thông báo hỏi lại.<br><span class="text-[11px] text-amber-300 block mt-1.5">👉 Cách mở: Bấm vào biểu tượng <b>📍 bị gạch chéo</b> ở góc phải thanh địa chỉ (hoặc 🔒/⚙️ bên trái URL) → chọn <b>Luôn cho phép vị trí</b> → xong bấm nút bên dưới.</span>'
        :'Bạn phải cấp phép quyền truy cập GPS trên trình duyệt mới được sử dụng tính năng Rada quét bạn ở gần.';
    }
    if(btn) btn.querySelector('span').textContent=permDenied?'Đã bật xong — Kiểm tra lại GPS':'Cấp phép quyền GPS';
  }
}

async function openRadarPage(){
  cancelAnimationFrame(_radarRaf);
  hideAllViews(); viewMode='radar'; radarScanning=false;
  $('radarLayout').classList.remove('hidden');
  $('navRadar').classList.add('text-blue-400');
  document.querySelectorAll('.u041-tab').forEach(b=>b.classList.toggle('is-cur',b.dataset.mb==='radar'));
  moveRail(1); updateRadarRangeUI();

  if(!navigator.geolocation){
    setRadarGpsBlocked(true,true);
    if($('radarGpsGateDesc')) $('radarGpsGateDesc').textContent='Thiết bị hoặc trình duyệt này không hỗ trợ GPS nên không thể dùng tính năng Rada.';
    return;
  }

  let permState='prompt';
  try{
    if(navigator.permissions?.query){
      const p=await navigator.permissions.query({name:'geolocation'});
      permState=p.state;
      p.onchange=()=>{
        if(viewMode!=='radar')return;
        if(p.state==='denied'){ radarUpdatingGps=false; setRadarGpsBlocked(true,true); }
        else if(p.state==='granted'){
          $('webDialogModal')?.classList.add('hidden');
          if(!radarUpdatingGps&&!radarScanning&&!radarGpsGranted){ setRadarGpsBlocked(false); startRadarScanWithGps(); }
        }
      };
    }
  }catch(_){}

  if(viewMode!=='radar')return;
  if(permState==='denied'){
    setRadarGpsBlocked(true,true);
    return;
  }
  setRadarGpsBlocked(false);
  renderRadarBlips(false);
  if(permState==='granted'&&users[me.uid]?.geo?.lat!=null){
    runRadarScan();
    if(Date.now()-(users[me.uid].geo.at||0)>60000&&!_bgGeoInFlight) autoGpsAndScan(false,true);
  }else{
    startRadarScanWithGps();
  }
}

function startRadarScanWithGps(){
  if(radarScanning||radarUpdatingGps)return;
  radarUpdatingGps=true;
  const btn=$('radarScanBtn');
  if(btn) btn.disabled=true;
  if($('radarBtnText')) $('radarBtnText').textContent='Đang cập nhật GPS...';
  $('radarCircle')?.querySelectorAll('.u186-dv').forEach(x=>x.remove());
  $('radarLines')?.replaceChildren();
  $('radarPairDist')?.classList.add('hidden');
  $('radarPagerBar')?.remove();
  $('radarResults')?.replaceChildren(el('div','col-span-full py-6 text-center text-xs text-emerald-400/80 font-semibold animate-pulse','📍 Đang cập nhật GPS mới nhất...'));
  autoGpsAndScan(true,false);
}

function requestRadarGpsPermission(){
  if(!navigator.geolocation) return showToast('Trình duyệt không hỗ trợ GPS','red');
  const btn=$('radarGrantGpsBtn'), t0=Date.now();
  if(btn){ btn.disabled=true; btn.querySelector('span').textContent='Đang kiểm tra quyền GPS...'; }
  navigator.geolocation.getCurrentPosition(pos=>{
    if(btn){ btn.disabled=false; btn.querySelector('span').textContent='Cấp phép quyền GPS'; }
    setRadarGpsBlocked(false);
    const acc=Math.round(pos.coords.accuracy||0);
    const geo={lat:pos.coords.latitude,lon:pos.coords.longitude,acc,at:Date.now()};
    if(!users[me.uid]) users[me.uid]={}; users[me.uid].geo=geo;
    root.child(`users/${me.uid}/geo`).set({lat:geo.lat,lon:geo.lon,acc,at:TS}).catch(()=>{});
    showToast('✓ Đã cấp quyền GPS! Đang quét Rada...','emerald');
    startRadarScanWithGps();
  },async err=>{
    if(btn){ btn.disabled=false; btn.querySelector('span').textContent='Đã bật xong — Kiểm tra lại GPS'; }
    if(err&&err.code===1){
      let curPerm='denied';
      try{ if(navigator.permissions?.query) curPerm=(await navigator.permissions.query({name:'geolocation'})).state; }catch(_){}
      if(curPerm==='granted'){ setRadarGpsBlocked(false); startRadarScanWithGps(); return; }
      setRadarGpsBlocked(true,true);
      if(Date.now()-t0<450){
        const retry=await webConfirm('Trình duyệt vẫn đang khóa Vị trí nên chưa thể tự bật hộp thoại hỏi lại.\n\n1. Bấm biểu tượng 📍 (có gạch chéo) ở góc phải thanh địa chỉ hoặc 🔒 bên trái URL.\n2. Chọn "Luôn cho phép vị trí" (hoặc Đặt lại quyền).\n3. Bấm "Kiểm tra lại" bên dưới.','Kiểm tra lại',false);
        if(retry) requestRadarGpsPermission();
      }else{
        showToast('Bạn phải cấp quyền GPS mới được sử dụng Rada!','red');
      }
    }else{
      setRadarGpsBlocked(false);
      startRadarScanWithGps();
    }
  },{enableHighAccuracy:true,timeout:8000,maximumAge:0});
}
function fmtDist(km){
  if(km==null)return'Chưa bật GPS';
  if(km<1)return Math.round(km*1000)+' m';
  return (km<10?km.toFixed(2):km.toFixed(1))+' km';
}
function updateRadarRangeUI(){
  const fmtRng=v=>v>=1?`${v} km`:`${Math.round(v*1000)} m`;
  const txt=radarRangeKm>0?fmtRng(radarRangeKm):'Tất cả';
  if($('radarRangeBadge')) $('radarRangeBadge').textContent=txt;
  if($('radarRangeSelect')){ $('radarRangeSelect').value=String(radarRangeKm); $('radarRangeSelect')._syncUI?.(); }
  if($('radarMaxBadge')) $('radarMaxBadge').textContent=`${radarMaxBlips} người`;
  if($('radarMaxSelect')){ $('radarMaxSelect').value=String(radarMaxBlips); $('radarMaxSelect')._syncUI?.(); }
  if($('radarGenderBadge')) $('radarGenderBadge').textContent=radarGender==='all'?'Cả hai':radarGender;
  if($('radarGenderSelect')){ $('radarGenderSelect').value=radarGender; $('radarGenderSelect')._syncUI?.(); }
  if($('radarOnlineBtn')) $('radarOnlineBtn').className=`px-3.5 py-2.5 rounded-xl border font-bold text-xs sm:text-sm flex items-center gap-1.5 ${radarOnlyOnline?'bg-emerald-600/25 border-emerald-500 text-emerald-300':'bg-[#242526] border-white/10 text-gray-300'}`;
  if($('radarRingOuterLbl')) $('radarRingOuterLbl').textContent=radarRangeKm>0?fmtRng(radarRangeKm):'∞';
  if($('radarRingInnerLbl')) $('radarRingInnerLbl').textContent=radarRangeKm>0?fmtRng(radarRangeKm/2):'';
}
function toggleRadarOnline(){
  radarOnlyOnline=!radarOnlyOnline; radarPage=0; radarListLimit=12;
  updateRadarRangeUI();
  $('radarPairDist')?.classList.add('hidden');
  if(radarGpsGranted&&!radarUpdatingGps&&!radarScanning) renderRadarBlips(true);
}
function setRadarRange(km){
  radarRangeKm=km; radarPage=0; radarListLimit=12;
  updateRadarRangeUI();
  $('radarPairDist')?.classList.add('hidden');
  runRadarScan(true);
}
function setRadarMax(n){
  radarMaxBlips=Math.max(1,n||6); radarPage=0;
  localStorage.setItem('radarMaxBlips',String(radarMaxBlips));
  updateRadarRangeUI();
  runRadarScan(true);
}
function setRadarGender(g){
  radarGender=g||'all'; radarPage=0; radarListLimit=12;
  localStorage.setItem('radarGender',radarGender);
  updateRadarRangeUI();
  $('radarPairDist')?.classList.add('hidden');
  runRadarScan(true);
}
let _geoWatchId=null, _geoBestTimer=0, _bgGeoInFlight=false, _lastBgGeoAt=0;
async function syncBgGpsIfGranted(){
  if(!me||me.isOfflineMock||!navigator.geolocation||_bgGeoInFlight||radarUpdatingGps)return;
  if(Date.now()-_lastBgGeoAt<45000)return;
  let allow=false;
  try{
    if(navigator.permissions?.query){
      const p=await navigator.permissions.query({name:'geolocation'});
      if(p.state==='granted'){ allow=true; localStorage.setItem('schatGpsGranted','1'); }
      else if(p.state==='denied'){ localStorage.removeItem('schatGpsGranted'); radarGpsGranted=false; return; }
      else return;
    }else{
      allow=localStorage.getItem('schatGpsGranted')==='1';
    }
  }catch(_){
    allow=localStorage.getItem('schatGpsGranted')==='1';
  }
  if(!allow)return;
  _bgGeoInFlight=true;
  _lastBgGeoAt=Date.now();
  autoGpsAndScan(false,true);
}
function autoGpsAndScan(forceFresh=false, silentBg=false){
  if(!navigator.geolocation){
    _bgGeoInFlight=false;
    if($('radarScanBtn')) $('radarScanBtn').disabled=false;
    if(!silentBg) setRadarGpsBlocked(true,true);
    return;
  }
  if(_geoWatchId!=null){ navigator.geolocation.clearWatch(_geoWatchId); _geoWatchId=null; }
  clearTimeout(_geoBestTimer);
  if(!silentBg&&$('radarStatus')) $('radarStatus').textContent='Đang cập nhật GPS mới nhất trước khi quét...';

  let bestPos=null, committed=false;
  const commitPos=pos=>{
    if(committed||!pos)return;
    committed=true;
    _bgGeoInFlight=false;
    _lastBgGeoAt=Date.now();
    radarUpdatingGps=false;
    if(_geoWatchId!=null){ navigator.geolocation.clearWatch(_geoWatchId); _geoWatchId=null; }
    clearTimeout(_geoBestTimer);
    if($('radarScanBtn')) $('radarScanBtn').disabled=false;
    localStorage.setItem('schatGpsGranted','1');
    if(viewMode==='radar') setRadarGpsBlocked(false);
    else radarGpsGranted=true;
    const acc=Math.round(pos.coords.accuracy||0);
    const prev=users[me?.uid]?.geo;
    const geo={lat:pos.coords.latitude,lon:pos.coords.longitude,acc,at:Date.now()};
    if(!users[me.uid]) users[me.uid]={}; users[me.uid].geo=geo;
    root.child(`users/${me.uid}/geo`).set({lat:geo.lat,lon:geo.lon,acc,at:TS}).catch(()=>{});
    if(viewMode==='radar'){
      const moved=!prev||haversineKm(prev.lat,prev.lon,geo.lat,geo.lon)>0.01||(prev.acc&&Math.abs(prev.acc-acc)>=15);
      if(!silentBg) runRadarScan();
      else if(moved&&!radarScanning) fetchRadarRoadDistances().finally(()=>{ if(viewMode==='radar'&&!radarScanning)renderRadarBlips(true); });
    }
  };

  const onFail=err=>{
    if(committed)return;
    if(_geoWatchId!=null){ navigator.geolocation.clearWatch(_geoWatchId); _geoWatchId=null; }
    clearTimeout(_geoBestTimer);
    if(bestPos){ commitPos(bestPos); return; }
    if(err&&err.code===1){
      _bgGeoInFlight=false;
      radarUpdatingGps=false;
      if($('radarScanBtn')) $('radarScanBtn').disabled=false;
      localStorage.removeItem('schatGpsGranted');
      if(!silentBg){
        setRadarGpsBlocked(true,true);
        showToast('Bạn phải cấp phép quyền GPS mới được sử dụng Rada!','red');
      }else{
        radarGpsGranted=false;
      }
      return;
    }
    navigator.geolocation.getCurrentPosition(commitPos,e2=>{
      _bgGeoInFlight=false;
      radarUpdatingGps=false;
      if($('radarScanBtn')) $('radarScanBtn').disabled=false;
      if(e2&&e2.code===1){
        localStorage.removeItem('schatGpsGranted');
        if(!silentBg){
          setRadarGpsBlocked(true,true);
          showToast('Bạn phải cấp phép quyền GPS mới được sử dụng Rada!','red');
        }else{
          radarGpsGranted=false;
        }
        return;
      }
      if(silentBg)return;
      if(users[me?.uid]?.geo){
        setRadarGpsBlocked(false);
        showToast('Tín hiệu GPS yếu — đang quét theo vị trí vừa lưu','amber');
        if(viewMode==='radar') runRadarScan();
      }else{
        if($('radarBtnText')) $('radarBtnText').textContent='Quét lại';
        if($('radarStatus')) $('radarStatus').textContent='Chưa bắt được tín hiệu GPS — hãy bật định vị rồi bấm Quét lại.';
      }
    },{enableHighAccuracy:false,timeout:6000,maximumAge:60000});
  };

  _geoBestTimer=setTimeout(()=>{
    if(bestPos) commitPos(bestPos);
    else onFail({code:3});
  }, forceFresh?2500:2200);

  _geoWatchId=navigator.geolocation.watchPosition(pos=>{
    const acc=pos.coords.accuracy||9999;
    if(!bestPos||acc<(bestPos.coords.accuracy||9999)) bestPos=pos;
    if(acc<=18) commitPos(bestPos);
  },onFail,{enableHighAccuracy:true,timeout:8000,maximumAge:0});
}
function haversineKm(lat1,lon1,lat2,lon2){
  const R=6371, dLat=(lat2-lat1)*Math.PI/180, dLon=(lon2-lon1)*Math.PI/180;
  const a=Math.sin(dLat/2)**2+Math.cos(lat1*Math.PI/180)*Math.cos(lat2*Math.PI/180)*Math.sin(dLon/2)**2;
  return R*2*Math.atan2(Math.sqrt(a),Math.sqrt(1-a));
}
function shareMyGeo(){ startRadarScanWithGps(); }
const _roadDistCache={};
function getRoadCacheKey(g1,g2){
  return `${Number(g1.lat).toFixed(4)},${Number(g1.lon).toFixed(4)}|${Number(g2.lat).toFixed(4)},${Number(g2.lon).toFixed(4)}`;
}
async function fetchRadarRoadDistances(){
  const myGeo=users[me?.uid]?.geo; if(!myGeo)return;
  const need=[];
  Object.keys(users).forEach(uid=>{
    if(uid===me.uid||isBlocked(uid))return;
    const ug=users[uid]?.geo; if(!ug)return;
    const air=haversineKm(myGeo.lat,myGeo.lon,ug.lat,ug.lon);
    if(air<0.25||air>1500)return;
    const k=getRoadCacheKey(myGeo,ug);
    if(!_roadDistCache[k]) need.push({uid,ug,k,air});
  });
  need.sort((a,b)=>a.air-b.air);
  const batch=need.slice(0,40);
  if(!batch.length)return;
  const coords=[`${myGeo.lon},${myGeo.lat}`,...batch.map(x=>`${x.ug.lon},${x.ug.lat}`)].join(';');
  const ac=typeof AbortController!=='undefined'?new AbortController():null;
  const abortT=ac?setTimeout(()=>ac.abort(),3500):0;
  try{
    const r=await fetch(`https://router.project-osrm.org/table/v1/driving/${coords}?sources=0&annotations=distance,duration`,ac?{signal:ac.signal}:{});
    clearTimeout(abortT);
    const j=await r.json();
    const dists=j.distances?.[0]||[], durs=j.durations?.[0]||[];
    batch.forEach((x,i)=>{
      const d=dists[i+1], t=durs[i+1];
      if(typeof d==='number'&&isFinite(d)){
        const rKm=d/1000, osrmM=Math.round((t||0)/60), avgSpd=rKm>=3?46:30;
        _roadDistCache[x.k]={km:rKm,min:Math.max(1,osrmM,Math.round((rKm/avgSpd)*60))};
      }
    });
  }catch(_){ clearTimeout(abortT); }
}
function renderRadarBlips(revealAll){
  if(revealAll&&(radarUpdatingGps||!radarGpsGranted))return;
  const circle=$('radarCircle'), lines=$('radarLines'), res=$('radarResults');
  circle.querySelectorAll('.u186-dv').forEach(x=>x.remove()); lines.replaceChildren(); res.replaceChildren();
  $('radarPagerBar')?.remove();
  const myGeo=users[me.uid]?.geo;
  const allOthers=Object.keys(users).filter(uid=>uid!==me.uid&&!isBlocked(uid)&&(radarGender==='all'||(users[uid]?.gender||'')===radarGender)&&(!radarOnlyOnline||isUserOnline(uid))).map(uid=>{
    const u=users[uid];
    if(!myGeo||!u.geo) return {uid,u,km:null,airKm:null,roadMin:null,isRoad:false};
    const airKm=haversineKm(myGeo.lat,myGeo.lon,u.geo.lat,u.geo.lon);
    const hit=airKm>=0.25?_roadDistCache[getRoadCacheKey(myGeo,u.geo)]:null;
    const km=hit?hit.km:airKm;
    return {uid,u,km,airKm,roadMin:hit?.min||null,isRoad:!!hit};
  }).sort((a,b)=>(a.km??999999)-(b.km??999999));

  const inRange=allOthers.filter(o=>o.km!=null&&(radarRangeKm===0||o.km<=radarRangeKm));
  const noGps=allOthers.filter(o=>o.km==null);
  const circlePool=(myGeo&&inRange.length)?inRange:(myGeo?[]:allOthers);
  const maxB=Math.max(1,radarMaxBlips||6);
  const totalPages=Math.max(1,Math.ceil(circlePool.length/maxB));
  if(radarPage>=totalPages) radarPage=0;
  const onCircle=circlePool.slice(radarPage*maxB,(radarPage+1)*maxB);
  const maxShowKm=radarRangeKm>0?radarRangeKm:Math.max(10,...inRange.map(o=>o.km||0));
  const W=circle.clientWidth||290, C=W/2, minCR=C*0.29, maxCR=C*0.76;
  const minD=onCircle.length<=6?54:(onCircle.length<=10?46:38);

  const pts=onCircle.map((item,idx)=>{
    const angle=(idx*137.508+26)*Math.PI/180;
    const ratio=item.km!=null?Math.sqrt(Math.max(0,Math.min(1,item.km/Math.max(0.05,maxShowKm)))):0.55;
    const distR=item.km!=null?(minCR+ratio*(maxCR-minCR)):(minCR+(0.35+((idx*0.23)%0.55))*(maxCR-minCR));
    return {...item,idx,x:C+Math.sin(angle)*distR,y:C-Math.cos(angle)*distR};
  });

  for(let it=0;it<32;it++){
    for(let i=0;i<pts.length;i++){
      for(let j=i+1;j<pts.length;j++){
        let dx=pts[j].x-pts[i].x, dy=pts[j].y-pts[i].y, d=Math.hypot(dx,dy);
        if(d<0.5){ const a=(i+j+1)*1.2; dx=Math.cos(a); dy=Math.sin(a); d=1; }
        if(d<minD){
          const push=(minD-d)*0.52, ux=dx/d, uy=dy/d;
          pts[i].x-=ux*push; pts[i].y-=uy*push;
          pts[j].x+=ux*push; pts[j].y+=uy*push;
        }
      }
      let cdx=pts[i].x-C, cdy=pts[i].y-C, cd=Math.hypot(cdx,cdy);
      if(cd<0.5){ cdx=Math.sin(pts[i].idx+1); cdy=-Math.cos(pts[i].idx+1); cd=1; }
      if(cd<minCR){ pts[i].x=C+(cdx/cd)*minCR; pts[i].y=C+(cdy/cd)*minCR; }
      else if(cd>maxCR){ pts[i].x=C+(cdx/cd)*maxCR; pts[i].y=C+(cdy/cd)*maxCR; }
    }
  }

  const rectOverlap=(a,b,pad=3)=>{
    const ow=Math.max(0,Math.min(a.x+a.w+pad,b.x+b.w)-Math.max(a.x-pad,b.x));
    const oh=Math.max(0,Math.min(a.y+a.h+pad,b.y+b.h)-Math.max(a.y-pad,b.y));
    return ow*oh;
  };
  const centerRect={x:C-23,y:C-23,w:46,h:46};
  const blipRects=pts.map(p=>({x:p.x-16,y:p.y-16,w:32,h:32}));
  const ringLblRects=[{x:C-26,y:4,w:52,h:18},{x:C-26,y:W*0.2,w:52,h:16}];
  const placedLabels=[];

  pts.forEach(({uid,u,km,airKm,roadMin,isRoad,idx,x,y})=>{
    const myAcc=myGeo?.acc||0, uAcc=u.geo?.acc||0, maxAcc=Math.max(myAcc,uAcc);
    const inAccCircle=km!=null&&!isRoad&&maxAcc>=80&&km*1000<=(myAcc+uAcc+50);
    const distText=km==null?'Chưa bật GPS':(km*1000<25?'< 25 m':(inAccCircle?'~'+fmtDist(km):fmtDist(km)));
    const shortNm=(u.name||'User').trim().split(/\s+/).slice(-2).join(' ');
    const gCls=u.gender==='Nam'?'is-male':(u.gender==='Nữ'?'is-female':'');
    const lineCol=u.gender==='Nam'?'#38bdf8':(u.gender==='Nữ'?'#f472b6':'#51CF66');

    const lw=Math.max(64,Math.min(126,(shortNm.length+distText.length+3)*5.7+16)), lh=20;
    const clampX=lx=>Math.max(4,Math.min(W-lw-4,lx));
    const clampY=ly=>Math.max(6,Math.min(W-lh-6,ly));
    const isTop=y<C, isLeft=x<C;
    const cands=[
      {lx:clampX(x-lw/2),  ly:clampY(y+18),      pref:isTop?10:0},
      {lx:clampX(x-lw/2),  ly:clampY(y-18-lh),   pref:isTop?0:10},
      {lx:clampX(x-18-lw), ly:clampY(y-lh/2),    pref:isLeft?18:6},
      {lx:clampX(x+18),    ly:clampY(y-lh/2),    pref:isLeft?6:18},
      {lx:clampX(x-14-lw), ly:clampY(y+16),      pref:24},
      {lx:clampX(x+14),    ly:clampY(y+16),      pref:26},
      {lx:clampX(x-14-lw), ly:clampY(y-16-lh),   pref:28},
      {lx:clampX(x+14),    ly:clampY(y-16-lh),   pref:30}
    ];
    let best=cands[0], bestScore=Infinity;
    cands.forEach(c=>{
      const r={x:c.lx,y:c.ly,w:lw,h:lh};
      let sc=c.pref;
      placedLabels.forEach(pl=>{ sc+=rectOverlap(r,pl,4)*30; });
      blipRects.forEach((br,bi)=>{ sc+=rectOverlap(r,br,2)*(bi===idx?80:25); });
      sc+=rectOverlap(r,centerRect,3)*28;
      ringLblRects.forEach(rl=>{ sc+=rectOverlap(r,rl,2)*6; });
      if(sc<bestScore){ bestScore=sc; best=c; }
    });
    placedLabels.push({x:best.lx,y:best.ly,w:lw,h:lh});

    const blip=el('button',`u186-dv ${gCls} ${revealAll?'seen':''}`);
    blip.type='button';
    blip.style.left=(x/W*100).toFixed(2)+'%'; blip.style.top=(y/W*100).toFixed(2)+'%';
    const lbl=el('span','lbl');
    lbl.append(el('span','nm',shortNm),el('span','dst',`· ${distText}`));
    lbl.style.left=(best.lx-(x-13)).toFixed(1)+'px';
    lbl.style.top=(best.ly-(y-13)).toFixed(1)+'px';
    lbl.style.right='auto';
    lbl.style.transform='none';

    blip.append(makeAvatar(uid,'w-6 h-6 text-[10px]'), lbl);
    blip.onclick=async()=>{
      circle.querySelectorAll('.u186-dv').forEach(b=>b.classList.remove('on'));
      blip.classList.add('on'); drawRadarLine(x/W*290,y/W*290,lineCol);
      const pd=$('radarPairDist');
      if(pd){
        const fmtDur=m=>m>=60?`${Math.floor(m/60)}g ${m%60?String(m%60).padStart(2,'0')+'p':''}`.trim():`${m}p`;
        const gIcon=u.gender==='Nam'?'<i class="fas fa-mars text-sky-400"></i>':(u.gender==='Nữ'?'<i class="fas fa-venus text-pink-400"></i>':'');
        const onBadge=isUserOnline(uid)?'<span class="text-emerald-400">● Online</span> · ':'';
        const gpsTime=u.geo?.at?` · ${fmtTime(u.geo.at)}`:'';
        const accNote=inAccCircle?` (sai số ±${maxAcc} m)`:'';
        const distInfo=km!=null?(isRoad?`${onBadge}🚗 ${distText}${roadMin?` (~${fmtDur(roadMin)})`:''}${gpsTime}`:`${onBadge}📍 ${distText}${accNote}${gpsTime}`):`${onBadge}Chưa bật GPS`;
        pd.className='flex items-center justify-between gap-2 text-left bg-[#242526] border border-white/15 rounded-2xl px-3 py-2.5';
        pd.replaceChildren();
        const l=el('div','flex items-center gap-2.5 min-w-0 flex-1 cursor-pointer'); l.onclick=()=>openProfilePage(uid);
        const txt=el('div','min-w-0');
        const nmRow=el('div','font-bold text-xs sm:text-sm flex items-center gap-1.5 truncate');
        nmRow.innerHTML=`<span class="truncate">${u.name||'Người dùng'}</span>${gIcon}`;
        const subEl=el('div','text-[11px] font-semibold text-emerald-400 leading-snug');
        subEl.innerHTML=distInfo;
        txt.append(nmRow,subEl);
        l.append(makeAvatar(uid,'w-9 h-9 text-xs'),txt);
        const r=el('div','flex items-center gap-1.5 shrink-0');
        if(myGeo&&u.geo){
          const mapB=el('a','px-2.5 py-1.5 rounded-xl bg-white/10 text-xs font-bold','🗺️');
          mapB.href=`https://www.google.com/maps/dir/?api=1&origin=${myGeo.lat},${myGeo.lon}&destination=${u.geo.lat},${u.geo.lon}`;
          mapB.target='_blank'; mapB.rel='noopener'; mapB.title='Xem đường đi Google Maps';
          r.append(mapB);
        }
        const msgB=el('button','px-3 py-1.5 rounded-xl bg-blue-600 text-white text-xs font-bold','Nhắn');
        msgB.type='button'; msgB.onclick=()=>openChat(uid);
        const pfB=el('button','px-2.5 py-1.5 rounded-xl bg-white/10 text-xs font-bold','Hồ sơ');
        pfB.type='button'; pfB.onclick=()=>openProfilePage(uid);
        r.append(msgB,pfB); pd.append(l,r);
        pd.classList.remove('hidden');
      }
    };
    circle.append(blip);
  });

  if(revealAll&&circlePool.length>maxB){
    const pgBar=el('div','flex items-center justify-center gap-2 text-xs'); pgBar.id='radarPagerBar';
    const prevP=el('button','px-2.5 py-1 rounded-lg bg-[#242526] border border-white/10 hover:bg-white/10','◀ Nhóm trước');
    const nextP=el('button','px-2.5 py-1 rounded-lg bg-[#242526] border border-white/10 hover:bg-white/10','Nhóm sau ▶');
    prevP.onclick=()=>{ radarPage=(radarPage-1+totalPages)%totalPages; renderRadarBlips(true); };
    nextP.onclick=()=>{ radarPage=(radarPage+1)%totalPages; renderRadarBlips(true); };
    pgBar.append(prevP,el('span','font-bold text-emerald-400',`Cụm ${radarPage+1}/${totalPages} (${circlePool.length} người)`),nextP);
    circle.after(pgBar);
  }

  if(revealAll){
    const bar=el('div','col-span-full flex flex-wrap items-center gap-2 p-2 rounded-xl bg-[#242526] border border-white/10');
    const sInp=el('input','radar-filter-in flex-1 min-w-[140px] bg-[#18191B] border border-white/10 rounded-lg px-3 py-1.5 text-xs outline-none');
    sInp.placeholder='Lọc theo tên trong phạm vi...'; sInp.value=radarSearchKw;
    const onBtn=el('button',`px-3 py-1.5 rounded-lg text-xs font-bold border ${radarOnlyOnline?'bg-emerald-600/25 border-emerald-500 text-emerald-300':'bg-[#18191B] border-white/10 text-gray-300'}`,'● Chỉ Online');
    bar.append(sInp,onBtn); res.append(bar);

    const gridSlot=el('div','col-span-full grid grid-cols-1 sm:grid-cols-2 gap-2.5');
    res.append(gridSlot);

    const drawCard=({uid,u,km,roadMin,isRoad})=>{
      const myAcc=myGeo?.acc||0, uAcc=u.geo?.acc||0, maxAcc=Math.max(myAcc,uAcc);
      const inAcc=km!=null&&!isRoad&&maxAcc>=80&&km*1000<=(myAcc+uAcc+50);
      const distText=km!=null&&km*1000<25?'< 25 m':fmtDist(km);
      const card=el('div','p-3 rounded-xl bg-[#242526] border border-white/10 flex items-center justify-between gap-2');
      const l=el('div','flex items-center gap-2.5 min-w-0 cursor-pointer'); l.onclick=()=>openProfilePage(uid);
      const fmtDur=m=>m>=60?`${Math.floor(m/60)}g ${m%60?String(m%60).padStart(2,'0')+'p':''}`.trim():`${m}p`;
      const onTxt=isUserOnline(uid)?'🟢 Online · ':'';
      const subLbl=onTxt+(km!=null?(isRoad?`🚗 Đường bộ ${distText}${roadMin?` (~${fmtDur(roadMin)})`:''}`:(inAcc?`📍 Rất gần (~${distText}, ±${maxAcc} m)`:`📍 Cách bạn ${distText}`)):'📍 Chưa bật GPS');
      l.append(makeAvatar(uid,'w-10 h-10 text-sm'), (()=>{const m=el('div','min-w-0'); m.append(el('div','text-sm font-bold truncate',u.name||'Người dùng'),el('div',`text-[11px] font-semibold ${km!=null?'text-emerald-400':'text-gray-400'}`,subLbl)); return m;})());
      const btns=el('div','flex gap-1.5 shrink-0');
      const chatB=el('button','px-2.5 py-1.5 rounded-lg bg-blue-600 text-white text-xs font-semibold','Nhắn'); chatB.onclick=()=>openChat(uid);
      btns.append(makeFriendButton(uid,'px-2.5 py-1.5 rounded-lg text-xs font-semibold'),chatB); card.append(l,btns); gridSlot.append(card);
    };

    const drawCards=()=>{
      gridSlot.replaceChildren();
      const kw=radarSearchKw.trim().toLowerCase();
      const match=o=>(!kw||(o.u.name||'').toLowerCase().includes(kw))&&(!radarOnlyOnline||isUserOnline(o.uid));
      const filteredIn=inRange.filter(match), filteredNoGps=noGps.filter(match);
      filteredIn.slice(0,radarListLimit).forEach(drawCard);
      if(filteredIn.length>radarListLimit){
        const moreB=el('button','col-span-full py-2.5 rounded-xl bg-[#242526] hover:bg-white/10 border border-white/10 text-xs font-bold text-blue-400',`Xem thêm (+${filteredIn.length-radarListLimit} người nữa)`);
        moreB.onclick=()=>{ radarListLimit+=12; drawCards(); };
        gridSlot.append(moreB);
      }
      if(myGeo&&!filteredIn.length){
        const empty=el('div','col-span-full p-4 rounded-xl bg-[#242526] border border-white/10 text-center space-y-2');
        empty.append(el('div','text-xs text-gray-300',kw||radarOnlyOnline?'Không có ai khớp bộ lọc hiện tại.':`Không có thành viên nào bật GPS trong phạm vi ${radarRangeKm} km.`));
        if(!kw&&!radarOnlyOnline&&radarRangeKm>0&&radarRangeKm<50){
          const exp=el('button','px-3 py-1.5 rounded-lg bg-emerald-600 text-white text-xs font-bold','Mở rộng quét 50 km');
          exp.onclick=()=>setRadarRange(50); empty.append(exp);
        }
        gridSlot.append(empty);
      }
      if(filteredNoGps.length){
        gridSlot.append(el('div','col-span-full text-[11px] font-bold text-gray-400 pt-2 border-t border-white/10',`Thành viên chưa bật GPS (${filteredNoGps.length})`));
        filteredNoGps.slice(0,6).forEach(drawCard);
      }
    };
    sInp.oninput=()=>{ radarSearchKw=sInp.value; radarListLimit=12; drawCards(); };
    onBtn.onclick=toggleRadarOnline;
    drawCards();

    const rangeTxt=radarRangeKm>0?`trong phạm vi ${radarRangeKm>=1?radarRangeKm+' km':Math.round(radarRangeKm*1000)+' m'}`:'ở mọi khoảng cách';
    const myAccTxt=myGeo?.acc?(myGeo.acc>100?` (Wi-Fi/PC ±${myGeo.acc} m)`:` (±${myGeo.acc} m)`):'';
    $('radarStatus').textContent=myGeo?`Đã định vị${myAccTxt} · Quét ${rangeTxt}: tìm thấy ${inRange.length} người`:`Chưa có GPS của bạn · Tìm thấy ${allOthers.length} thành viên (bật GPS để đo mét/km)`;
  }
}
function drawRadarLine(x,y,color='#51CF66'){
  const ln=document.createElementNS('http://www.w3.org/2000/svg','line');
  ln.setAttribute('x1',145); ln.setAttribute('y1',145); ln.setAttribute('x2',x); ln.setAttribute('y2',y);
  ln.setAttribute('stroke',color); ln.setAttribute('stroke-width','2'); ln.setAttribute('stroke-dasharray','4 4');
  $('radarLines').replaceChildren(ln);
}
let _radarRaf=0;
function runRadarScan(fast=false){
  if(!radarGpsGranted){ setRadarGpsBlocked(true,false); return; }
  cancelAnimationFrame(_radarRaf);
  radarScanning=true;
  const box=$('radarBox'), sw=$('radarSweep');
  $('radarCircle')?.querySelectorAll('.u186-dv').forEach(x=>x.remove());
  $('radarLines')?.replaceChildren();
  $('radarPairDist')?.classList.add('hidden');
  $('radarPagerBar')?.remove();
  $('radarResults')?.replaceChildren(el('div','col-span-full py-6 text-center text-xs text-emerald-400/80 font-semibold animate-pulse','📡 Đang quét tín hiệu xung quanh...'));
  box.classList.add('is-scan'); $('radarBtnText').textContent='Đang quét...';
  const gTxt=radarGender==='all'?'':` (${radarGender})`;
  $('radarStatus').textContent=`Đang quét${gTxt} trong phạm vi ${radarRangeKm>0?radarRangeKm+' km':'toàn bộ'}...`;
  const roadProm=fetchRadarRoadDistances();
  const t0=performance.now(), maxDeg=fast?360:720, dur=fast?900:1400;
  (function frame(now){
    if(viewMode!=='radar'){ radarScanning=false; box.classList.remove('is-scan'); return; }
    const deg=((now-t0)/dur)*360; sw.style.transform=`rotate(${deg%360}deg)`;
    if(deg<maxDeg) _radarRaf=requestAnimationFrame(frame);
    else{
      roadProm.finally(()=>{
        if(viewMode!=='radar')return;
        radarScanning=false; box.classList.remove('is-scan'); $('radarBtnText').textContent='Quét lại'; renderRadarBlips(true);
      });
    }
  })(t0);
}

/* DATING SWIPE (#053) */
const DT_GRADS=[
  ['linear-gradient(160deg,#FFB547,#FF6B8B)','linear-gradient(140deg,#FFE2B8,#FF8A65)'],
  ['linear-gradient(160deg,#2563EB,#0EA5E9)','linear-gradient(140deg,#93C5FD,#2563EB)'],
  ['linear-gradient(160deg,#22C3A6,#0E7490)','linear-gradient(140deg,#A5F2D3,#14B8A6)'],
  ['linear-gradient(160deg,#334155,#0F172A)','linear-gradient(140deg,#94A3B8,#334155)']
];
let dtCards=[], dtItems=[], dtIdx=0, dtHist=[], dtSaved=0, dtPassed=JSON.parse(localStorage.getItem('dtPassed')||'{}');
let dtStep=0, dtDraft={}, _usersLoaded=false, _datingWaitUsers=false;

function openDatingPage(){
  hideAllViews(); viewMode='dating';
  $('datingLayout').classList.remove('hidden');
  $('navDating')?.classList.add('text-blue-400');
  document.querySelectorAll('.u041-tab').forEach(b=>b.classList.toggle('is-cur',b.dataset.mb==='dating'));
  moveRail(6);
  if(!_usersLoaded && !users[me.uid]){
    _datingWaitUsers=true;
    $('datingMain').classList.add('hidden');
    $('datingOnboard').classList.remove('hidden');
    $('datingOnboard').innerHTML='<div class="glass-card p-8 text-center text-xs text-gray-400">Đang tải hồ sơ Hẹn hò...</div>';
  }else{
    _datingWaitUsers=false;
    if(!users[me.uid]?.datingProfile?.active) openDatingWizard(0);
    else{ $('datingOnboard').classList.add('hidden'); $('datingMain').classList.remove('hidden'); buildDatingDeck(); renderDatingMatches(); }
  }
  window.scrollTo({top:0,behavior:'smooth'});
}
function openDatingWizard(step=0){
  const u=users[me.uid]||{}, dp=u.datingProfile||{};
  dtDraft={
    name:dp.name||u.name||'Bạn', age:dp.age||19, gender:dp.gender||u.gender||'Nam',
    city:dp.city||u.hometown||'Việt Nam', hideFriends:dp.hideFriends!==false,
    lookingFor:dp.lookingFor||'Mọi người', height:dp.height||170,
    kids:dp.kids||'', edu:dp.edu||'', photo:dp.photo||u.avatar||''
  };
  dtStep=step; $('datingMain').classList.add('hidden'); $('datingOnboard').classList.remove('hidden');
  renderDatingWizard();
}
function renderDatingWizard(){
  const wrap=$('datingOnboard'), total=9, pct=Math.min(100,Math.round((dtStep/total)*100));
  if(dtStep===0){
    wrap.innerHTML=`<div class="rounded-3xl bg-gradient-to-b from-slate-800 via-slate-900 to-blue-950 p-6 sm:p-8 text-white space-y-6 shadow-2xl border border-white/10">
      <div class="flex items-center justify-between"><button type="button" onclick="goHome('all')" class="w-9 h-9 rounded-full bg-white/15 flex items-center justify-center"><i class="fas fa-chevron-left text-xs"></i></button><span class="font-bold">Hẹn hò</span><span class="w-9"></span></div>
      <h2 class="text-2xl font-extrabold leading-tight">Chào mừng bạn đến với Hẹn hò trên S-Chat</h2>
      <div id="dtWizAv" class="flex justify-center"></div>
      <div class="space-y-4 text-sm">
        <div class="flex gap-3 items-start"><i class="fas fa-heart text-rose-400 text-lg mt-0.5 w-6"></i><div><div class="font-bold">Cách hẹn hò mới</div><div class="text-xs text-white/75">Quẹt thẻ tìm kiếm đối tượng phù hợp với bạn.</div></div></div>
        <div class="flex gap-3 items-start"><i class="fas fa-gift text-sky-300 text-lg mt-0.5 w-6"></i><div><div class="font-bold">Miễn phí hoàn toàn</div><div class="text-xs text-white/75">Không bao giờ yêu cầu trả phí cho bất kỳ tính năng nào.</div></div></div>
        <div class="flex gap-3 items-start"><i class="fas fa-user-shield text-emerald-300 text-lg mt-0.5 w-6"></i><div><div class="font-bold">Ưu tiên quyền riêng tư</div><div class="text-xs text-white/75">Không thông báo lên Bảng tin và mặc định ẩn với bạn bè hiện tại.</div></div></div>
      </div>
      <button type="button" onclick="dtStep=1;renderDatingWizard()" class="w-full py-3 rounded-xl bg-white text-gray-900 font-extrabold text-sm hover:bg-gray-100">Bắt đầu</button>
    </div>`;
    const av=makeAvatar(me.uid,'w-28 h-28 text-3xl',false); av.classList.add('ring-4','ring-white');
    $('dtWizAv').append(av); return;
  }

  const card=el('div','glass-card p-5 sm:p-6 space-y-5 min-h-[460px] flex flex-col justify-between');
  const top=el('div','space-y-4'), nav=el('div','flex items-center justify-between');
  const back=el('button','w-9 h-9 rounded-full bg-[#242526] flex items-center justify-center text-gray-300'); back.innerHTML='<i class="fas fa-chevron-left text-xs"></i>';
  back.onclick=()=>{ dtStep--; renderDatingWizard(); }; nav.append(back);
  if(dtStep>=4&&dtStep<=6){
    const sk=el('button','text-xs font-bold text-blue-400','Bỏ qua'); sk.onclick=()=>{ dtStep++; renderDatingWizard(); }; nav.append(sk);
  }else if(dtStep===1){
    const priv=el('button','text-xs font-bold text-blue-400','Cài đặt quyền riêng tư');
    priv.onclick=()=>{ dtDraft.hideFriends=!dtDraft.hideFriends; renderDatingWizard(); showToast(dtDraft.hideFriends?'Đã bật: Ẩn với bạn bè hiện tại':'Đã tắt: Gợi ý cả bạn bè'); };
    nav.append(priv);
  }
  top.append(nav);

  const bot=el('div','space-y-3 pt-2');
  const nextBtn=el('button','w-full py-3 rounded-xl bg-blue-600 hover:bg-blue-500 text-white font-bold text-sm',dtStep===9?'Xác nhận':'Tiếp');
  const prog=el('div','h-1 rounded-full bg-white/10 overflow-hidden'), bar=el('div','h-full bg-blue-500 transition-all');
  bar.style.width=pct+'%'; prog.append(bar);
  const drawPills=(items,key)=>{
    const w=el('div','flex flex-wrap gap-2');
    items.forEach(v=>{
      const on=dtDraft[key]===v, b=el('button',`px-4 py-2.5 rounded-full text-xs sm:text-sm font-semibold border ${on?'bg-blue-600 border-blue-500 text-white':'bg-[#242526] border-white/10 text-gray-200'}`,v);
      b.onclick=()=>{ dtDraft[key]=v; renderDatingWizard(); }; w.append(b);
    });
    return w;
  };

  if(dtStep===1){
    top.append(el('h3','text-xl font-extrabold','Không gian hẹn hò'),el('p','text-xs text-gray-400','Chúng tôi không chia sẻ hoạt động hẹn hò của bạn ra ngoài Bảng tin.'),el('div','py-8 flex flex-col items-center gap-3',null));
    top.lastChild.innerHTML='<div class="w-28 h-28 rounded-full bg-rose-500/20 flex items-center justify-center text-5xl">💖🔒</div>';
    const tog=el('label','u433-row w-full justify-between p-3 rounded-xl bg-[#242526] border border-white/10 text-xs sm:text-sm');
    tog.innerHTML=`<span>Ẩn hồ sơ với bạn bè hiện tại</span><input type="checkbox" ${dtDraft.hideFriends?'checked':''} class="u433-in"><span class="u433-sw"></span>`;
    tog.querySelector('input').onchange=e=>dtDraft.hideFriends=e.target.checked; top.append(tog);
  }else if(dtStep===2){
    top.append(el('h3','text-xl font-extrabold','Bắt đầu tạo hồ sơ Hẹn hò'));
    const f=el('div','space-y-3 text-sm');
    f.innerHTML=`
      <div><label class="text-xs text-gray-400">Tên hiển thị</label><input id="dwName" class="w-full mt-1 bg-[#242526] border border-white/10 rounded-xl px-3.5 py-2 outline-none"></div>
      <div class="grid grid-cols-2 gap-2.5">
        <div><label class="text-xs text-gray-400">Độ tuổi</label><input id="dwAge" type="number" min="18" max="99" class="w-full mt-1 bg-[#242526] border border-white/10 rounded-xl px-3.5 py-2 outline-none"></div>
        <div><label class="text-xs text-gray-400">Giới tính</label><select id="dwGender"><option>Nam</option><option>Nữ</option><option>Khác</option></select></div>
      </div>
      <div><label class="text-xs text-gray-400">Quê quán</label><input id="dwCity" class="w-full mt-1 bg-[#242526] border border-white/10 rounded-xl px-3.5 py-2 outline-none"></div>`;
    top.append(f);
    setTimeout(()=>{
      if($('dwName')) $('dwName').value=dtDraft.name;
      if($('dwAge')) $('dwAge').value=dtDraft.age;
      if($('dwGender')) $('dwGender').value=dtDraft.gender;
      if($('dwCity')) $('dwCity').value=dtDraft.city;
      initCustomSelect('dwGender',true);
    },0);
    nextBtn.onclick=()=>{ dtDraft.name=$('dwName').value.trim()||dtDraft.name; dtDraft.age=Math.max(18,+$('dwAge').value||19); dtDraft.gender=$('dwGender').value; dtDraft.city=$('dwCity').value.trim(); dtStep++; renderDatingWizard(); };
  }else if(dtStep===3){
    top.append(el('h3','text-xl font-extrabold','Bạn muốn hẹn hò với ai?'),drawPills(['Nữ','Nam','Mọi người'],'lookingFor'));
  }else if(dtStep===4){
    top.append(el('h3','text-xl font-extrabold','Hãy cho biết chiều cao của bạn?'));
    const box=el('div','py-6 text-center space-y-4'), lbl=el('div','text-3xl font-extrabold text-blue-400',dtDraft.height+' cm');
    const rng=el('input','w-full accent-blue-500'); rng.type='range'; rng.min=140; rng.max=210; rng.value=dtDraft.height;
    rng.oninput=()=>{ dtDraft.height=+rng.value; lbl.textContent=dtDraft.height+' cm'; };
    box.append(lbl,rng); top.append(box);
  }else if(dtStep===5){
    top.append(el('h3','text-xl font-extrabold','Bạn có con chưa?'),drawPills(['Không, tôi chưa có con','Có, tôi có con','Không muốn tiết lộ'],'kids'));
  }else if(dtStep===6){
    top.append(el('h3','text-xl font-extrabold','Trình độ học vấn của bạn?'),drawPills(['Bằng trung học','Bằng cao đẳng/đại học','Bằng cao học','Không muốn tiết lộ'],'edu'));
  }else if(dtStep===7){
    top.append(el('h3','text-xl font-extrabold','Bạn đang hẹn hò ở đâu?'),el('p','text-xs text-gray-400','Bấm lấy GPS để tự động nhận diện tỉnh/thành phố hoặc tự nhập.'));
    const inp=el('input','w-full bg-[#242526] border border-white/10 rounded-xl px-4 py-2.5 text-sm outline-none'); inp.value=dtDraft.city; inp.oninput=()=>dtDraft.city=inp.value;
    const gpsBtn=el('button','w-full py-2.5 rounded-xl bg-emerald-600/20 border border-emerald-500/40 text-emerald-300 font-bold text-xs flex items-center justify-center gap-2 hover:bg-emerald-600/30');
    gpsBtn.type='button'; gpsBtn.innerHTML='<i class="fas fa-location-dot"></i> <span>Lấy vị trí GPS hiện tại</span>';
    gpsBtn.onclick=()=>fetchDatingGPS(inp,gpsBtn); top.append(inp,gpsBtn);
  }else if(dtStep===8){
    top.append(el('h3','text-xl font-extrabold','Ảnh nào đẹp nhất nhỉ?'),el('p','text-xs text-gray-400','Dùng ảnh đại diện hiện tại hoặc chọn ảnh khác.'));
    const box=el('div','w-56 mx-auto rounded-2xl overflow-hidden bg-[#242526] border border-white/10');
    const im=el('img','w-full h-64 object-cover'); im.src=safeImg(dtDraft.photo)||'data:image/svg+xml,<svg xmlns="http://www.w3.org/2000/svg"/>';
    if(!safeImg(dtDraft.photo)) im.classList.add('hidden');
    const chg=el('label','block py-2.5 text-center text-xs font-bold bg-white/10 hover:bg-white/15 cursor-pointer','Thay đổi ảnh');
    const fi=el('input'); fi.type='file'; fi.accept='image/*'; fi.className='hidden';
    fi.onchange=async()=>{ const f=fi.files[0]; if(!f)return; const pic=await compressImage(f,800,.75); const mod=await moderateContent({img:pic,source:'Ảnh hồ sơ Hẹn hò'}); if(!mod.safe){ fi.value=''; return showToast('🚫 '+mod.reason,'red'); } dtDraft.photo=pic; im.src=dtDraft.photo; im.classList.remove('hidden'); };
    chg.append(fi); box.append(im,chg); top.append(box);
  }else if(dtStep===9){
    top.append(el('h3','text-xl font-extrabold','Xác nhận hồ sơ Hẹn hò'));
    const sum=el('div','flex items-center gap-3 p-3.5 rounded-2xl bg-[#242526] border border-white/10');
    const av=safeImg(dtDraft.photo)?(()=>{const i=el('img','w-16 h-16 rounded-xl object-cover'); i.src=dtDraft.photo; return i;})():makeAvatar(me.uid,'w-16 h-16 text-xl',false);
    const meta=el('div','text-xs space-y-0.5');
    meta.append(el('div','font-extrabold text-base',`${dtDraft.name}, ${dtDraft.age}`),el('div','text-gray-300',dtDraft.gender),el('div','text-gray-400',[dtDraft.city,dtDraft.height+' cm',dtDraft.edu].filter(Boolean).join(' · ')));
    sum.append(av,meta); top.append(sum,el('p','text-xs text-gray-400','Bất kỳ thay đổi nào ở đây không làm thay đổi trang cá nhân chính của bạn.'));
    nextBtn.onclick=async()=>{
      const dp={...dtDraft,active:true,at:Date.now()};
      await root.child(`users/${me.uid}/datingProfile`).set({...dtDraft,active:true,at:TS});
      if(!users[me.uid]) users[me.uid]={};
      users[me.uid].datingProfile=dp;
      $('datingOnboard').classList.add('hidden'); $('datingMain').classList.remove('hidden');
      buildDatingDeck(); renderDatingMatches(); showToast('Đã kích hoạt hồ sơ Hẹn hò!','emerald');
    };
  }
  if(!nextBtn.onclick) nextBtn.onclick=()=>{ dtStep++; renderDatingWizard(); };
  bot.append(nextBtn,prog); card.append(top,bot); wrap.replaceChildren(card);
}

function resetDatingDeck(){ dtPassed={}; savePref('dtPassed',dtPassed); buildDatingDeck(); }
function fetchDatingGPS(inp,btn){
  if(!navigator.geolocation) return showToast('Trình duyệt không hỗ trợ GPS','amber');
  btn.innerHTML='<i class="fas fa-spinner fa-spin"></i> <span>Đang dò vị trí...</span>';
  navigator.geolocation.getCurrentPosition(async pos=>{
    const lat=pos.coords.latitude, lon=pos.coords.longitude;
    root.child(`users/${me.uid}/geo`).set({lat,lon,at:TS}).catch(()=>{});
    try{
      const res=await fetch(`https://nominatim.openstreetmap.org/reverse?format=json&lat=${lat}&lon=${lon}&accept-language=vi`);
      const data=await res.json(), a=data.address||{};
      const place=[a.suburb||a.town||a.city_district||a.county,a.city||a.state||a.province,a.country].filter(Boolean).slice(0,2).join(', ');
      if(place){ dtDraft.city=place; inp.value=place; showToast('Đã cập nhật vị trí: '+place,'emerald'); }
    }catch(_){ showToast('Đã lưu tọa độ GPS — bạn có thể gõ tên tỉnh/thành phố','emerald'); }
    btn.innerHTML='<i class="fas fa-check"></i> <span>Đã lấy vị trí GPS</span>';
  },()=>{ btn.innerHTML='<i class="fas fa-location-dot"></i> <span>Thử lấy lại GPS</span>'; showToast('Chưa cấp quyền GPS (hãy nhập tay tên khu vực)','amber'); },{enableHighAccuracy:true,timeout:8000});
}

let datingTab='deck';
function setDatingTab(t){
  datingTab=t;
  [['Deck','deck'],['Admirers','admirers'],['Matches','matches']].forEach(([k,v])=>{
    $('dtTab'+k).className=`py-2 rounded-xl ${t===v?'bg-blue-600 text-white':'text-gray-300 hover:bg-white/5'}`;
    $('dtPane'+k).classList.toggle('hidden',t!==v);
  });
  renderDatingMatches();
}
function renderDatingMatches(){
  if(!me)return;
  const myLikes=users[me.uid]?.datingLikes||{};
  const likesMe=Object.keys(users).filter(u=>u!==me.uid&&!isBlocked(u)&&users[u]?.datingLikes?.[me.uid]);
  const matches=likesMe.filter(u=>myLikes[u]);
  const waiting=Object.keys(myLikes).filter(u=>!users[u]?.datingLikes?.[me.uid]&&!isBlocked(u));
  const admirers=likesMe.filter(u=>!myLikes[u]);

  $('dtAdmCnt').textContent=admirers.length?`(${admirers.length})`:'';
  $('dtLikCnt').textContent=(matches.length+waiting.length)?`(${matches.length+waiting.length})`:'';
  $('dtMatchCnt').textContent=matches.length?`${matches.length} người`:'';

  const admWrap=$('dtPaneAdmirers'); admWrap.replaceChildren();
  if(!admirers.length) admWrap.append(el('div','glass-card p-6 text-center text-xs text-gray-400','Chưa có ai thích bạn mới — hãy cập nhật ảnh & giới thiệu thật cuốn nhé!'));
  admirers.forEach(uid=>{
    const u=users[uid]||{}, row=el('div','glass-card p-3 flex items-center justify-between gap-3');
    const l=el('div','flex items-center gap-3 min-w-0 cursor-pointer'); l.onclick=()=>openProfilePage(uid);
    l.append(makeAvatar(uid,'w-12 h-12 text-base'),(()=>{const d=el('div','min-w-0'); d.append(el('div','font-bold text-sm truncate',u.name||'Người dùng'),el('div','text-xs text-rose-400','💘 Đã thích hồ sơ của bạn')); return d;})());
    const btns=el('div','flex gap-1.5 shrink-0');
    const ok=el('button','px-3 py-1.5 rounded-xl bg-rose-600 hover:bg-rose-500 text-white text-xs font-bold','❤️ Thích lại');
    ok.onclick=async()=>{
      await root.child(`users/${me.uid}/datingLikes/${uid}`).set(true);
      $('dtMatchText').textContent=`Bạn và ${u.name||'người ấy'} đã thích nhau!`;
      $('dtMatchAvs').replaceChildren(makeAvatar(me.uid,'w-16 h-16 text-xl',false),makeAvatar(uid,'w-16 h-16 text-xl',false));
      $('dtMatchChatBtn').onclick=()=>{ closeModal('datingMatchModal'); openChat(uid); };
      $('datingMatchModal').classList.remove('hidden'); renderDatingMatches(); buildDatingDeck();
    };
    btns.append(ok); row.append(l,btns); admWrap.append(row);
  });

  const mWrap=$('datingMatches'), wWrap=$('datingLikedList');
  mWrap.replaceChildren(); wWrap.replaceChildren();
  if(!matches.length) mWrap.append(el('div','text-xs text-gray-400 py-2','Chưa có tương hợp nào — khi cả hai cùng thích nhau sẽ hiện ở đây.'));
  matches.forEach(uid=>{
    const u=users[uid]||{}, row=el('div','flex items-center justify-between gap-2 p-2 rounded-xl bg-[#242526]');
    const l=el('div','flex items-center gap-2.5 min-w-0 cursor-pointer'); l.onclick=()=>openProfilePage(uid);
    l.append(makeAvatar(uid,'w-10 h-10 text-sm'),el('span','font-bold text-sm truncate',u.name||'User'));
    const cb=el('button','px-3 py-1.5 rounded-xl bg-blue-600 text-white text-xs font-bold shrink-0','💬 Nhắn tin'); cb.onclick=()=>openChat(uid);
    row.append(l,cb); mWrap.append(row);
  });
  if(!waiting.length) wWrap.append(el('div','text-xs text-gray-400 py-2','Chưa có ai đang chờ phản hồi.'));
  waiting.forEach(uid=>{
    const u=users[uid]||{}, row=el('div','flex items-center justify-between gap-2 p-2 rounded-xl bg-[#242526]');
    const l=el('div','flex items-center gap-2.5 min-w-0 cursor-pointer'); l.onclick=()=>openProfilePage(uid);
    l.append(makeAvatar(uid,'w-10 h-10 text-sm'),el('span','font-bold text-sm truncate',u.name||'User'));
    const r=el('div','flex gap-1.5 shrink-0');
    const hi=el('button','px-2.5 py-1.5 rounded-lg bg-blue-600 text-white text-xs font-semibold','👋 Chào');
    hi.onclick=()=>{ openChat(uid); root.child('chats/'+roomOf(uid)).push({uid:me.uid,text:'💘 Chào bạn, mình thấy hồ sơ Hẹn hò của bạn rất thú vị!',at:TS}); };
    const un=el('button','px-2.5 py-1.5 rounded-lg bg-white/10 text-gray-300 text-xs','Bỏ thích');
    un.onclick=async()=>{ await root.child(`users/${me.uid}/datingLikes/${uid}`).remove(); renderDatingMatches(); buildDatingDeck(); };
    r.append(hi,un); row.append(l,r); wWrap.append(row);
  });
}

async function setDatingGenderFilter(g){
  if(!me)return;
  if(!users[me.uid]) users[me.uid]={};
  if(!users[me.uid].datingProfile) users[me.uid].datingProfile={active:true};
  users[me.uid].datingProfile.lookingFor=g;
  const deck=$('datingDeck');
  if(deck){ deck.style.transition='opacity .16s'; deck.style.opacity='0.35'; }
  root.child(`users/${me.uid}/datingProfile/lookingFor`).set(g).catch(()=>{});
  setTimeout(()=>{
    buildDatingDeck();
    if(deck) deck.style.opacity='1';
    const lbl=g==='Mọi người'?'Cả hai':`Tìm ${g}`;
    showToast(`💘 Đang hiển thị: ${lbl} (${dtItems.length} hồ sơ)`,'blue');
  },160);
}
function buildDatingDeck(){
  const deck=$('datingDeck'), myLikes=users[me.uid]?.datingLikes||{}, myDp=users[me.uid]?.datingProfile||{}, myGeo=users[me.uid]?.geo;
  const wantG=myDp.lookingFor||'Mọi người';
  document.querySelectorAll('#dtGenderFilterBar [data-dtg]').forEach(b=>{
    const on=b.dataset.dtg===wantG;
    b.className=`px-3.5 py-1.5 rounded-full inline-flex items-center justify-center gap-1.5 transition ${on?'bg-blue-600 text-white shadow':'bg-[#242526] text-gray-300 hover:bg-white/10'}`;
  });
  deck.querySelectorAll('.u053-c').forEach(x=>x.remove());
  dtItems=Object.keys(users).filter(uid=>{
    if(uid===me.uid||isBlocked(uid)||myLikes[uid]||dtPassed[uid])return false;
    if(myDp.hideFriends!==false&&friendsMap[me.uid]?.[uid])return false;
    const og=users[uid]?.datingProfile?.gender||users[uid]?.gender||'';
    if(wantG!=='Mọi người'&&og!==wantG)return false;
    return true;
  }).map((uid,i)=>{
    const u=users[uid]||{}, dp=u.datingProfile||{}, pr=getPresenceInfo(uid), g=DT_GRADS[i%DT_GRADS.length];
    const km=(myGeo&&u.geo)?haversineKm(myGeo.lat,myGeo.lon,u.geo.lat,u.geo.lon):null;
    const dist=km!=null?(km<1?`📍 Cách ${Math.round(km*1000)} m`:`📍 Cách ${km.toFixed(1)} km`):'';
    const tags=[dist,dp.city||u.hometown,dp.height?dp.height+' cm':'',dp.edu,dp.kids,u.work].filter(Boolean).slice(0,3);
    return {uid,u,dp,pr,g,tags};
  });
  dtIdx=0; dtHist=[]; dtSaved=0;
  dtCards=dtItems.map(it=>{
    const c=el('article','u053-c'); c.style.setProperty('--g',it.g[0]); c.style.setProperty('--s',it.g[1]);
    const av=safeImg(it.dp.photo||it.u.avatar);
    if(av){ const im=el('img','absolute inset-0 w-full h-full object-cover pointer-events-none'); im.src=av; c.append(im); }
    else c.append(el('span','u053-shape'));
    c.append(el('span','u053-st u053-yes','THÍCH'),el('span','u053-st u053-no','BỎ QUA'));
    const info=el('div','u053-info'), dispName=(it.dp.name||it.u.name||'Người dùng')+(it.dp.age?`, ${it.dp.age}`:'');
    info.append(el('small','',it.pr.online?'🟢 Đang hoạt động':it.pr.text),el('b','',dispName));
    if(it.u.bio) info.append(el('div','text-xs text-white/85 mt-1 line-clamp-2',it.u.bio));
    if(it.tags.length){ const sp=el('span'); it.tags.forEach(t=>sp.append(el('em','',t))); info.append(sp); }
    c.append(info); deck.append(c); return c;
  });
  layoutDatingDeck();
}
function layoutDatingDeck(){
  const end=$('datingEnd');
  dtCards.forEach((c,i)=>{ const d=i-dtIdx; if(d<0)return; c.style.setProperty('--d',Math.min(d,2)); c.style.zIndex=10-d; c.classList.toggle('hide',d>2); c.classList.toggle('top',d===0); });
  const done=dtIdx>=dtCards.length; end.classList.toggle('on',done);
  $('datingSavedCnt').textContent=`Đã thích ${dtSaved} người`;
  $('dtUndoBtn').setAttribute('aria-disabled',String(!dtHist.length));
  $('dtNoBtn').setAttribute('aria-disabled',String(done));
  $('dtYesBtn').setAttribute('aria-disabled',String(done));
}
function dtStamps(c,x){ c.querySelector('.u053-yes').style.opacity=Math.max(0,Math.min(1,x/85)); c.querySelector('.u053-no').style.opacity=Math.max(0,Math.min(1,-x/85)); }
function dtFling(dir, fromDrag=false){
  const c=dtCards[dtIdx], item=dtItems[dtIdx]; if(!c||!item)return;
  clearTimeout(c._flingT);
  dtHist.push({dir,uid:item.uid}); if(dir>0)dtSaved++; dtIdx++;
  c.classList.remove('drag','top');
  c.style.zIndex='20';
  dtStamps(c,dir*120);
  const flyOut=()=>{
    c.style.transition='transform .52s cubic-bezier(.22,.75,.36,1),opacity .3s ease .18s';
    c.style.transform=`translate(${dir*480}px,-65px) rotate(${dir*28}deg)`;
    c.style.opacity='0';
    layoutDatingDeck();
  };
  if(fromDrag){
    flyOut();
  }else{
    c.style.transition='transform .12s cubic-bezier(.2,.8,.2,1)';
    c.style.transform=`translate(${dir*28}px,-8px) rotate(${dir*6}deg) scale(1.02)`;
    c._flingT=setTimeout(flyOut,95);
  }
  if(dir>0){
    root.child(`users/${me.uid}/datingLikes/${item.uid}`).set(true).catch(()=>{});
    if(users[item.uid]?.datingLikes?.[me.uid]){
      $('dtMatchText').textContent=`Bạn và ${item.u.name||'người ấy'} đã thích nhau!`;
      $('dtMatchAvs').replaceChildren(makeAvatar(me.uid,'w-16 h-16 text-xl',false),makeAvatar(item.uid,'w-16 h-16 text-xl',false));
      $('dtMatchChatBtn').onclick=()=>{ closeModal('datingMatchModal'); openChat(item.uid); };
      $('datingMatchModal').classList.remove('hidden');
    }
    renderDatingMatches();
  }else{ dtPassed[item.uid]=1; savePref('dtPassed',dtPassed); }
}
function dtUndo(){
  if(!dtHist.length)return;
  const last=dtHist.pop(); if(last.dir>0){ dtSaved--; root.child(`users/${me.uid}/datingLikes/${last.uid}`).remove().catch(()=>{}); renderDatingMatches(); }
  else{ delete dtPassed[last.uid]; savePref('dtPassed',dtPassed); }
  dtIdx--; const c=dtCards[dtIdx];
  clearTimeout(c._flingT);
  c.style.transition='transform .55s var(--ux-spring),opacity .28s ease'; c.style.transform=''; c.style.opacity=''; dtStamps(c,0);
  layoutDatingDeck(); setTimeout(()=>{ c.style.transition=''; },600);
}
(function initDatingEvents(){
  const deck=$('datingDeck'); let sx=0, sy=0, lx=0, vx=0, act=null;
  deck.addEventListener('pointerdown',e=>{ const c=dtCards[dtIdx]; if(!c||!c.contains(e.target)||(e.pointerType==='mouse'&&e.button!==0))return; act=c; sx=lx=e.clientX; sy=e.clientY; vx=0; c.classList.add('drag'); c.setPointerCapture(e.pointerId); });
  deck.addEventListener('pointermove',e=>{ if(!act)return; const x=e.clientX-sx, y=e.clientY-sy; vx=e.clientX-lx; lx=e.clientX; act.style.transform=`translate(${x}px,${y*.4}px) rotate(${x*.07}deg)`; dtStamps(act,x); });
  const release=e=>{ if(!act)return; const c=act, x=e.clientX-sx; act=null; c.classList.remove('drag'); if(Math.abs(x)>100||Math.abs(vx)>12)dtFling(x+vx*6>0?1:-1,true); else{ c.style.transform=''; dtStamps(c,0); } };
  deck.addEventListener('pointerup',release); deck.addEventListener('pointercancel',release);
  deck.addEventListener('keydown',e=>{ if(e.key==='ArrowRight'){e.preventDefault();dtFling(1);} else if(e.key==='ArrowLeft'){e.preventDefault();dtFling(-1);} else if(e.key==='Backspace'||(e.key==='z'&&(e.metaKey||e.ctrlKey))){e.preventDefault();dtUndo();} });
  $('dtYesBtn').onclick=()=>dtFling(1); $('dtNoBtn').onclick=()=>dtFling(-1); $('dtUndoBtn').onclick=dtUndo;
})();

/* ROUTE MANAGER */
let _navFromPop=false;
function setRoute(path){
  if(_navFromPop)return;
  if(location.protocol==='file:'){ const h='#'+(path.startsWith('/')?path:'/'+path); if(location.hash!==h) history.pushState(null,'',h); }
  else if(location.pathname!==path) history.pushState(null,'',path);
}
function getRoutePath(){
  const raw=location.protocol==='file:'?(location.hash.slice(1)||'/'):location.pathname;
  return raw.replace(/\/+$/,'')||'/';
}
function applyRouteFromUrl(){
  if(!me)return;
  _navFromPop=true;
  const sp=new URLSearchParams(location.search);
  const lcRoomParam=sp.get('lcroom');
  const hashPost=location.hash.startsWith('#post=')?location.hash.slice(6).split('&')[0]:'';
  const p=getRoutePath();
  if(lcRoomParam){
    history.replaceState(null,'',location.pathname+location.hash);
    if(typeof joinLcRoomFromInvite==='function') joinLcRoomFromInvite(lcRoomParam);
  }
  else if(hashPost){ openDedicatedPostPage(hashPost); }
  else if(p.startsWith('/post/')){ openDedicatedPostPage(p.split('/')[2]); }
  else if(p==='/saved') openSavedPage();
  else if(p==='/radar') openRadarPage();
  else if(p==='/groups') openGroupsPage();
  else if(p.startsWith('/group/')) openCommunityDetail(p.split('/')[2]);
  else if(p==='/messages'||p.startsWith('/messages/')) openMessagesPage(p.split('/')[2]||null);
  else if(p==='/settings') openSettingsPage('main');
  else if(p==='/friends') openFriendsPage();
  else if(p==='/notifications') openNotifsPage();
  else if(p==='/dating') openDatingPage();
  else if(p==='/litchat') openLitChatPage();
  else if(p.startsWith('/litchat/room/')&&typeof joinLcRoomFromInvite==='function') joinLcRoomFromInvite(p.split('/')[3]);
  else if(p.startsWith('/litchat/')) openLcLocationPage(p.slice(9), true);
  else if(p==='/menu') openMenuPage();
  else if(!_usersLoaded&&(p.startsWith('/@')||p.startsWith('/profile/')||/^\/[a-z0-9._-]+$/i.test(p))){
    window._pendingUserRoute=p;
    _navFromPop=false;
    return;
  }
  else if(p.startsWith('/@')){
    const target=typeof findUidByUsername==='function'?findUidByUsername(p.slice(2)):null;
    if(target) openProfilePage(target);
    else if(typeof showProfileNotFoundPage==='function') showProfileNotFoundPage(p);
    else goHome('all');
  }
  else if(p.startsWith('/profile/')){
    const pid=p.split('/')[2]||me.uid;
    if(users[pid]) openProfilePage(pid);
    else if(typeof showProfileNotFoundPage==='function') showProfileNotFoundPage(p);
    else goHome('all');
  }
  else if(p==='/profile') openProfilePage(me.uid);
  else if(/^\/[a-z0-9._-]+$/i.test(p)){
    const target=typeof findUidByUsername==='function'?findUidByUsername(p.slice(1)):null;
    if(target) openProfilePage(target);
    else if(/^\/[a-z0-9-]+$/.test(p)) openLcLocationPage(p.slice(1), true);
    else if(typeof showProfileNotFoundPage==='function') showProfileNotFoundPage(p);
    else goHome('all');
  }
  else goHome('all');
  _navFromPop=false;
}
window.addEventListener('popstate',applyRouteFromUrl);
window.addEventListener('hashchange',applyRouteFromUrl);

const _goHome=goHome; goHome=(m='all')=>{ if(m==='saved'){ openSavedPage(); return; } _goHome(m); setRoute('/'); };
const _openRadar=openRadarPage; openRadarPage=()=>{ _openRadar(); setRoute('/radar/'); };
const _openFriends=openFriendsPage; openFriendsPage=()=>{ _openFriends(); setRoute('/friends/'); };
const _openNotifs=openNotifsPage; openNotifsPage=()=>{ _openNotifs(); setRoute('/notifications/'); };
const _openDating=openDatingPage; openDatingPage=()=>{ _openDating(); setRoute('/dating/'); };
const _openMenu=openMenuPage; openMenuPage=()=>{ _openMenu(); setRoute('/menu/'); };
const _openProfile=openProfilePage; openProfilePage=uid=>{
  _openProfile(uid);
  const uname=users[uid||me.uid]?.username;
  setRoute(uname?`/@${uname}`:'/profile/'+(uid||me.uid)+'/');
};

/* AUTH STATE BOOTSTRAP */
if(!navigator.onLine&&localStorage.getItem('schatSignedIn')==='1') setTimeout(()=>{ if(!me) restoreOfflineSnapshot(); },50);
auth.onAuthStateChanged(user=>{
  if(!user&&!navigator.onLine&&localStorage.getItem('schatSignedIn')==='1'){
    if(!me) restoreOfflineSnapshot();
    return;
  }
  if(user) localStorage.setItem('schatSignedIn','1');
  else{ localStorage.removeItem('schatSignedIn'); localStorage.removeItem('schatOfflineSnap'); }
  document.documentElement.classList.remove('auth-checking');
  $('authScreen').classList.toggle('hidden',!!user);
  $('appScreen').classList.toggle('hidden',!user);
  $('mobileBottomNav').classList.toggle('hidden',!user);
  if(!user||(me&&!me.isOfflineMock))return; me=user;
  checkNotifPrompt();
  syncBgGpsIfGranted();
  if(!window._bgGeoVisBound){
    window._bgGeoVisBound=true;
    document.addEventListener('visibilitychange',()=>{ if(!document.hidden) syncBgGpsIfGranted(); });
    window.addEventListener('pageshow',()=>{ syncBgGpsIfGranted(); });
  }
  const fallbackName=user.displayName||pendingName||(user.email?user.email.split('@')[0]:'Người dùng');
  const myRef=root.child('users/'+me.uid);
  const needsSetup=u=>!u||(!u.profileCompleted&&(!u.birthday||!u.gender||!u.hasPassword||!u.address||!u.school||!u.hometown));
  myRef.once('value').then(s=>{
    if(!s.exists()){
      const initProfile={name:fallbackName,email:user.email||'',bio:'',avatar:user.photoURL||'',needsOnboarding:true,...(pendingRegProfile||{})};
      pendingRegProfile=null;
      return myRef.update(initProfile).then(()=>{ if(typeof openOnboardingModal==='function')openOnboardingModal(); });
    }
    const cur=s.val()||{};
    if(needsSetup(cur)){
      return myRef.update({needsOnboarding:true,email:cur.email||user.email||''}).then(()=>{ if(typeof openOnboardingModal==='function')openOnboardingModal(); });
    }
  }).catch(fail);

  renderFeedSkeleton();
  _usersLoaded=false;
  let _prevUsersSig='';
  if(typeof loadOfflineQueue==='function') loadOfflineQueue();
  if(typeof loadTurnServers==='function') loadTurnServers();
  root.child('users').on('value',s=>{
    _usersLoaded=true;
    users=s.val()||{};
    if(window._pendingUserRoute){
      window._pendingUserRoute=null;
      setTimeout(applyRouteFromUrl,0);
    }
    if(typeof applySyncedPrefs==='function') applySyncedPrefs(users[me.uid]);
    renderMyChrome();
    refreshOpenBoxPresence();
    if(typeof checkRealtimeNotifs==='function') checkRealtimeNotifs('dating');
    if(users[me.uid]?.bannedByAdmin&&!(typeof isAdmin==='function'&&isAdmin())){
      if(typeof showBannedScreen==='function') showBannedScreen(users[me.uid]?.banReason);
      return;
    }
    if(typeof isAdmin==='function'&&isAdmin()&&!window._adminReportWatch){
      window._adminReportWatch=true;
      root.child('reports').on('value',rs=>{
        window._adminReports=rs.val()||{};
        if(typeof updateAdminReportBadges==='function') updateAdminReportBadges();
        if($('adminDashModal')&&typeof window._redrawAdminDash==='function') window._redrawAdminDash();
      },()=>{});
    }
    if(typeof updateAdminReportBadges==='function') updateAdminReportBadges();
    if(typeof openOnboardingModal==='function')openOnboardingModal();
    const sig=Object.entries(users).map(([u,v])=>`${u}|${v.name||''}|${v.username||''}|${v.bio||''}|${v.music||''}|${(v.avatar||'').length}|${(v.cover||'').length}|${v.work||''}|${v.school||''}|${v.address||''}|${v.hometown||''}|${v.birthday||''}|${v.relationship||''}|${v.gender||''}|${v.language||''}|${v.visitsCount||0}|${v.visitsNew||0}|${Object.entries(v.recentVisitors||{}).map(([k,x])=>k+':'+(x?.at||0)).join(',')}|${v.note?.at||''}|${v.note?.text||''}|${Object.keys(v.blocked||{}).join(',')}|${Object.keys(v.sentReqs||{}).join(',')}|${Object.keys(v.dmPeers||{}).join(',')}|${Object.keys(v.highlights||{}).length}|${v.profileLocked?1:0}`).join(';');
    const changed=sig!==_prevUsersSig;
    _prevUsersSig=sig;
    if(changed){
      renderFriends();
      renderStories();
      if(viewMode==='feed')renderFeed();
      if(viewMode==='profile')renderProfilePage();
      if(viewMode==='saved')renderSavedPage();
      if(viewMode==='post'&&typeof renderSinglePostPage==='function')renderSinglePostPage();
      if(viewMode==='messages'){
        if(!window._fullChatBox) renderMessagesPage();
        else{ window._refreshMsgListSnippets?.(); window._fullChatBox.syncHeader?.(); window._fullChatBox.syncBlockState?.(); }
      }
      if(!$('postViewModal').classList.contains('hidden')&&window._curViewPid&&posts[window._curViewPid]) showPostModalData(window._curViewPid,posts[window._curViewPid]);
    }else if(viewMode==='messages'){
      window._fullChatBox?.syncHeader?.();
      window._fullChatBox?.syncBlockState?.();
    }
    if(viewMode==='radar'&&!radarScanning)renderRadarBlips(true);
    if(viewMode==='dating'){
      if(_datingWaitUsers) openDatingPage();
      else if(!$('datingMain').classList.contains('hidden')){
        if(!dtCards.length) buildDatingDeck();
        renderDatingMatches();
      }
    }
  },fail);

  const ua=navigator.userAgent, devOs=/iPhone|iPad|iPod/i.test(ua)?'iPhone / iOS':(/Android/i.test(ua)?'Android':(/Windows/i.test(ua)?'Máy tính Windows':(/Mac/i.test(ua)?'Máy tính Mac':'Thiết bị web')));
  const devBr=/CriOS|Chrome/i.test(ua)?'Chrome':(/Safari/i.test(ua)?'Safari':(/Edg/i.test(ua)?'Edge':'Trình duyệt'));
  const devId=localStorage.getItem('schatDeviceId')||(localStorage.setItem('schatDeviceId','d_'+Math.random().toString(36).slice(2,10)),localStorage.getItem('schatDeviceId'));
  root.child(`users/${me.uid}/loginSessions/${devId}`).set({device:`${devBr} trên ${devOs}`,at:TS}).catch(()=>{});
  const presRef=root.child(`users/${me.uid}/presence`);
  fb.database().ref('.info/connected').on('value',s=>{
    const conn=!!s.val(); handleNetChange(conn);
    if(conn){ presRef.onDisconnect().set({online:false,lastSeen:TS}); presRef.set({online:true,lastSeen:TS}); if(typeof flushOfflineQueue==='function')flushOfflineQueue(); }
  });
  setInterval(()=>{ if(me&&isNetOnline) presRef.update({online:true,lastSeen:TS}).catch(()=>{}); refreshOpenBoxPresence(); },45000);
  window.addEventListener('online',()=>handleNetChange(true));
  window.addEventListener('offline',()=>handleNetChange(false));
  root.child('posts').limitToLast(80).on('value',s=>{ posts=s.val()||{}; loadedFeed=true; if(typeof syncFeedOrder==='function')syncFeedOrder(); if(viewMode==='feed')renderFeed(); if(viewMode==='profile')renderProfilePage(); if(viewMode==='saved')renderSavedPage(); if(viewMode==='post'&&typeof renderSinglePostPage==='function')renderSinglePostPage(); if(!$('postViewModal').classList.contains('hidden')&&window._curViewPid&&posts[window._curViewPid]) showPostModalData(window._curViewPid,posts[window._curViewPid]); if(typeof checkRealtimeNotifs==='function')checkRealtimeNotifs('posts'); },fail);
  root.child('stories').limitToLast(40).on('value',s=>{ stories=s.val()||{}; renderStories(); if(viewMode==='profile')renderProfilePage(); if(typeof refreshActiveStoryOwnerStats==='function')refreshActiveStoryOwnerStats(); if(typeof checkRealtimeNotifs==='function')checkRealtimeNotifs('stories'); },fail);
  root.child('groups').on('value',s=>{
    groups=s.val()||{}; _groupsLoaded=true; renderFriends();
    refreshOpenBoxPresence();
    Object.values(boxes).forEach(b=>b.syncPendingBar&&b.syncPendingBar());
    window._fullChatBox?.syncPendingBar?.();
    if(typeof watchGroupPendingRequests==='function') watchGroupPendingRequests();
    if(typeof updateChatBadges==='function') updateChatBadges();
    if(viewMode==='messages'&&!msgPageKey) renderMessagesPage();
    if(typeof refreshPcChatMenu==='function') refreshPcChatMenu();
    if(typeof window._refreshGroupMembersModal==='function') window._refreshGroupMembersModal();
    if(typeof checkJoinChatLink==='function') checkJoinChatLink();
  },fail);
  root.child('communities').on('value',s=>{
    communities=s.val()||{};
    if(viewMode==='groups') renderGroupsPage();
    if(viewMode==='feed') renderFeed();
    if(typeof checkRealtimeNotifs==='function') checkRealtimeNotifs('communities');
  },fail);
  root.child('friends/'+me.uid).on('value',s=>{ friendsMap[me.uid]=s.val()||{}; renderFriends(); if(typeof updateChatBadges==='function')updateChatBadges(); if(viewMode==='profile')renderProfilePage(); if(viewMode==='messages'&&(!msgPageKey||!window._fullChatBox))renderMessagesPage(); if(typeof refreshPcChatMenu==='function')refreshPcChatMenu(); if(viewMode==='radar'&&!radarScanning)renderRadarBlips(true); },fail);
  root.child('friendReqs/'+me.uid).on('value',s=>{ friendReqs=s.val()||{}; if(typeof checkRealtimeNotifs==='function')checkRealtimeNotifs('reqs'); else updateNotifBadge(); if(viewMode==='profile')renderProfilePage(); if(viewMode==='radar'&&!radarScanning)renderRadarBlips(true); },fail);
  if(!localStorage.getItem('schatPeersMigrated_'+me.uid)){
    root.child('chatRead').once('value',s=>{
      const allCr=s.val()||{}, patch={};
      Object.entries(allCr).forEach(([rk,v])=>{
        if(v&&rk.includes(me.uid)&&!rk.startsWith('g_')){
          chatReads[rk]=v;
          const other=rk.split('_').find(x=>x&&x!==me.uid);
          if(other) patch[other]=v[other]||v[me.uid]||Date.now();
        }
      });
      if(Object.keys(patch).length) root.child(`users/${me.uid}/dmPeers`).update(patch).catch(()=>{});
      localStorage.setItem('schatPeersMigrated_'+me.uid,'1');
      renderFriends();
    },()=>{});
  }
  if(typeof initLitChatListeners==='function') initLitChatListeners();
  setTimeout(()=>{ movePill($('feedPill'),document.querySelector('[data-ff="all"]')); applyRouteFromUrl(); },120);
});

document.addEventListener('keydown',e=>{
  if(e.key==='Escape'){
    document.querySelectorAll('.chat-menu,.u477-pk,.u074-pan,.u130-menu').forEach(x=>x.remove());
    closePeek(); closeAccountMenu();
    if($('storyViewer')&&!$('storyViewer').classList.contains('hidden')) closeStoryViewer();
    if($('postViewModal')&&!$('postViewModal').classList.contains('hidden')) closePostView();
    ['postGalleryModal','chatThemeModal','chatEmojiModal','chatMediaModal','ringtoneModal','cpEditPhotosModal','pickProfilePhotoModal','coverActionSheet','saveToColModal','seenListModal','visitorsModal'].forEach(id=>{
      const m=$(id); if(m){ const x=m.querySelector('button'); if(id==='postGalleryModal'&&x)x.click(); else m.remove(); }
    });
    document.querySelectorAll('.fixed').forEach(m=>{ if(m.id&&m.id.endsWith('Modal')) m.classList.add('hidden'); });
  }
});

/* SAVED PAGE */
let savedCols=JSON.parse(localStorage.getItem('savedCols')||'[{"id":"fav","name":"Yêu thích"},{"id":"study","name":"Học tập"}]');
let savedColMap=JSON.parse(localStorage.getItem('savedColMap')||'{}');
let curSavedCol='all';

function saveSavedMeta(){
  savePref('savedCols',savedCols);
  savePref('savedColMap',savedColMap);
}
function openSavedPage(){
  hideAllViews(); viewMode='saved';
  $('savedLayout').classList.remove('hidden');
  $('navSaved')?.classList.add('text-blue-400');
  moveRail(3); setRoute('/saved/');
  document.querySelectorAll('.u041-tab').forEach(b=>b.classList.remove('is-cur'));
  renderSavedPage();
  window.scrollTo({top:0,behavior:'smooth'});
}
function setSavedCollection(cid){ curSavedCol=cid; renderSavedPage(); }
function makeSavedColThumb(colId,size='w-11 h-11'){
  const firstPid=Object.keys(savedPosts).find(pid=>posts[pid]&&savedColMap[pid]===colId&&getPostImages(posts[pid]).length);
  if(firstPid){
    const im=el('img',`${size} rounded-lg object-cover shrink-0 border border-white/10`);
    im.src=getPostImages(posts[firstPid])[0];
    return im;
  }
  return el('span',`${size} rounded-lg bg-[#242526] border border-white/10 flex items-center justify-center shrink-0 text-gray-300`,'📁');
}
function openSaveToColModal(pid){
  $('saveToColModal')?.remove();
  let picked=savedColMap[pid]||'';
  const ov=el('div','fixed inset-0 z-[96] bg-black/75 backdrop-blur-sm flex items-center justify-center p-3');
  ov.id='saveToColModal';
  const card=el('div','glass-card w-full max-w-md overflow-hidden shadow-2xl');
  card.style.animation='popIn .18s var(--ux-spring)';

  const hd=el('div','px-4 py-3.5 border-b border-white/10 flex items-center justify-between');
  const closeFn=()=>{ ov.remove(); if(viewMode==='saved')renderSavedPage(); };
  hd.append(el('span','w-8'),el('h3','font-extrabold text-lg','Lưu vào'),(()=>{const x=el('button','w-8 h-8 rounded-full bg-[#242526] hover:bg-white/15 text-gray-300 flex items-center justify-center text-sm','✕'); x.type='button'; x.onclick=closeFn; return x;})());

  const list=el('div','p-2 space-y-1 max-h-72 overflow-y-auto no-scrollbar');
  const draw=()=>{
    list.replaceChildren();
    savedCols.forEach(c=>{
      const on=picked===c.id;
      const row=el('button','w-full flex items-center justify-between gap-3 p-2 rounded-xl hover:bg-white/5 text-left');
      row.type='button';
      const l=el('div','flex items-center gap-3 min-w-0');
      const info=el('div','min-w-0');
      info.append(el('div','text-sm font-bold truncate',c.name),el('div','text-xs text-gray-400','🔒 Chỉ mình tôi'));
      l.append(makeSavedColThumb(c.id,'w-11 h-11'),info);
      const rad=el('span',`w-5 h-5 rounded-full border-2 flex items-center justify-center shrink-0 ${on?'border-blue-500':'border-gray-500'}`);
      if(on) rad.append(el('span','w-2.5 h-2.5 rounded-full bg-blue-500'));
      row.append(l,rad);
      row.onclick=()=>{ picked=(picked===c.id?'':c.id); draw(); };
      list.append(row);
    });
  };
  draw();

  const ft=el('div','p-3 pt-1 space-y-2.5');
  const mk=el('button','w-full flex items-center gap-3 p-2 rounded-xl hover:bg-white/5 text-left font-bold text-sm');
  mk.type='button';
  mk.append(el('span','w-11 h-11 rounded-lg bg-[#242526] flex items-center justify-center text-lg shrink-0','+'),el('span','','Bộ sưu tập mới'));
  mk.onclick=async()=>{
    const name=await webPrompt('Tên bộ sưu tập mới:','VD: Học, Game, PhotoShop...');
    if(!name)return;
    const id='c_'+Date.now();
    savedCols.push({id,name}); picked=id; saveSavedMeta(); draw();
  };

  const done=el('button','w-full py-2.5 rounded-xl bg-[#1877f2] hover:bg-[#166fe5] text-white font-bold text-sm','Xong');
  done.type='button';
  done.onclick=()=>{
    if(picked) savedColMap[pid]=picked; else delete savedColMap[pid];
    saveSavedMeta(); ov.remove();
    if(viewMode==='saved')renderSavedPage();
    const colName=savedCols.find(c=>c.id===picked)?.name;
    showToast(colName?`Đã lưu vào bộ sưu tập "${colName}"`:'Đã lưu vào Mục đã lưu','emerald');
  };
  ft.append(mk,done);

  card.append(hd,list,ft); ov.append(card);
  ov.onclick=e=>{ if(e.target===ov) closeFn(); };
  document.body.append(ov);
}
async function createSavedCollection(){
  const name=await webPrompt('Tên bộ sưu tập mới:','VD: Công thức nấu ăn, Mẹo hay...');
  if(!name)return;
  const id='c_'+Date.now();
  savedCols.push({id,name}); saveSavedMeta(); curSavedCol=id; renderSavedPage();
  showToast('Đã tạo bộ sưu tập "'+name+'"','emerald');
}
function showAssignCollectionMenu(anchor,pid){
  document.querySelectorAll('.chat-menu,.u477-pk').forEach(x=>x.remove());
  const menu=el('div','chat-menu');
  savedCols.forEach(c=>{
    const on=savedColMap[pid]===c.id;
    const b=el('button','chat-menu-item justify-between');
    b.append(el('span','',`📁 ${c.name}`),on?el('i','fas fa-check text-blue-400'):el('span'));
    b.onclick=()=>{ if(on)delete savedColMap[pid]; else savedColMap[pid]=c.id; saveSavedMeta(); menu.remove(); renderSavedPage(); showToast(on?'Đã gỡ khỏi bộ sưu tập':'Đã thêm vào '+c.name,'emerald'); };
    menu.append(b);
  });
  menu.append(el('div','chat-menu-sep'));
  const addB=el('button','chat-menu-item');
  addB.append(el('i','fas fa-plus'),el('span','','Tạo bộ sưu tập mới'));
  addB.onclick=()=>{ menu.remove(); createSavedCollection(); };
  menu.append(addB);
  positionMenu(menu,anchor.getBoundingClientRect(),false);
  setTimeout(()=>document.addEventListener('click',function h(e){ if(!menu.contains(e.target)){ menu.remove(); document.removeEventListener('click',h); } }),50);
}
function renderSavedPage(){
  if(!me||viewMode!=='saved')return;
  const isAll=curSavedCol==='all';
  $('savedAllBtn').className=`w-full flex items-center gap-3 p-2.5 rounded-xl font-bold text-sm text-left ${isAll?'bg-blue-600/20 text-blue-400':'hover:bg-white/5 text-gray-200'}`;
  const colsEl=$('savedCollectionsList'); colsEl.replaceChildren();
  savedCols.forEach(c=>{
    const on=curSavedCol===c.id, cnt=Object.keys(savedPosts).filter(pid=>posts[pid]&&savedColMap[pid]===c.id).length;
    const r=el('button',`w-full flex items-center justify-between gap-2 p-2 rounded-xl text-left ${on?'bg-blue-600/20 text-blue-400':'hover:bg-white/5 text-gray-200'}`);
    r.type='button';
    const l=el('div','flex items-center gap-2.5 min-w-0');
    l.append(makeSavedColThumb(c.id,'w-9 h-9'),(()=>{const d=el('div','min-w-0'); d.append(el('div','text-xs sm:text-sm font-bold truncate',c.name),el('div','text-[11px] text-gray-400',`🔒 Chỉ mình tôi · ${cnt} mục`)); return d;})());
    r.append(l); r.onclick=()=>setSavedCollection(c.id);
    colsEl.append(r);
  });

  const colObj=savedCols.find(c=>c.id===curSavedCol);
  $('savedViewTitle').textContent=isAll?'Tất cả':(colObj?.name||'Bộ sưu tập');
  const fType=$('savedFilterType')?.value||'all';
  const items=Object.keys(savedPosts).reverse().filter(pid=>{
    const p=posts[pid]; if(!p||isBlocked(p.uid))return false;
    if(!isAll&&savedColMap[pid]!==curSavedCol)return false;
    const hasImg=getPostImages(p).length>0;
    if(fType==='media'&&!hasImg)return false;
    if(fType==='text'&&hasImg)return false;
    return true;
  });

  const body=$('savedItemsBody'); body.replaceChildren();
  if(!items.length){
    const emp=el('div','glass-card p-10 text-center space-y-2');
    emp.append(el('div','text-3xl','🔖'),el('div','font-bold text-base','Chưa có mục nào được lưu'),el('div','text-xs text-gray-400','Nhấn vào dấu ⋯ trên bất kỳ bài viết nào ở Bảng tin và chọn "Lưu bài viết".'));
    body.append(emp); return;
  }
  items.forEach(pid=>{
    const p=posts[pid], imgs=getPostImages(p), author=users[p.uid]?.name||'Người dùng';
    const colName=savedCols.find(c=>c.id===savedColMap[pid])?.name;
    const card=el('div','glass-card p-3 sm:p-4 flex flex-col sm:flex-row gap-3.5 items-stretch');
    const thumb=el('div','w-full sm:w-40 h-40 sm:h-32 rounded-xl overflow-hidden bg-[#242526] shrink-0 cursor-pointer flex items-center justify-center');
    thumb.onclick=()=>openSinglePost(pid,p.uid);
    if(imgs.length){ const im=el('img','w-full h-full object-cover'); im.src=imgs[0]; thumb.append(im); }
    else{ const tx=el('div','p-3 text-xs font-bold text-center text-white/90 line-clamp-4',p.text||'Bài viết'); tx.style.background=p.bg||'linear-gradient(135deg,#1e3a8a,#0f172a)'; tx.classList.add('w-full','h-full','flex','items-center','justify-center'); thumb.append(tx); }

    const info=el('div','flex-1 min-w-0 flex flex-col justify-between gap-2');
    const top=el('div','space-y-1 cursor-pointer'); top.onclick=()=>openSinglePost(pid,p.uid);
    top.append(el('div','font-bold text-sm sm:text-base line-clamp-2 hover:underline',p.text||'Bài viết có hình ảnh'));
    const sub=el('div','flex items-center gap-2 text-xs text-gray-400');
    sub.append(makeAvatar(p.uid,'w-5 h-5 text-[9px]',false),el('span','truncate',`Đã lưu từ bài viết của ${author}${colName?` · 📁 ${colName}`:''}`));
    top.append(sub);

    const acts=el('div','flex flex-wrap items-center gap-2 pt-1');
    const addCol=el('button','px-3.5 py-2 rounded-lg bg-[#242526] hover:bg-white/10 text-xs font-bold','Thêm vào bộ sưu tập');
    addCol.onclick=e=>{ e.stopPropagation(); showAssignCollectionMenu(addCol,pid); };
    const sh=el('button','w-9 h-9 rounded-lg bg-[#242526] hover:bg-white/10 text-xs flex items-center justify-center'); sh.innerHTML='<i class="fas fa-share"></i>';
    sh.onclick=()=>openShareModal(pid,p);
    const unsave=el('button','px-3 py-2 rounded-lg bg-[#242526] hover:bg-red-500/20 hover:text-red-300 text-xs font-bold','Bỏ lưu');
    unsave.onclick=()=>{ delete savedPosts[pid]; delete savedColMap[pid]; savePref('savedPosts',savedPosts); saveSavedMeta(); renderSavedPage(); showToast('Đã bỏ lưu bài viết'); };
    acts.append(addCol,sh,unsave);
    info.append(top,acts); card.append(thumb,info); body.append(card);
  });
}

/* GROUPS HUB - FACEBOOK COMMUNITY GROUPS (TÁCH BIỆT HOÀN TOÀN VỚI NHÓM CHAT MESSENGER) */
let groupsTab='feed', activeCommunityId=null, activeCommunitySubTab='discussion';
let communityMeta=JSON.parse(localStorage.getItem('communityMeta')||'{}');
function saveCommunityMeta(){ savePref?savePref('communityMeta',communityMeta):localStorage.setItem('communityMeta',JSON.stringify(communityMeta)); }
function cmMeta(cid){ return communityMeta[cid]||(communityMeta[cid]={}); }

let _handledJoinChat=false, _groupsLoaded=false;
async function checkJoinChatLink(explicitGid=null){
  if(!me||!_groupsLoaded) return;
  if($('onboardingModal')&&!$('onboardingModal').classList.contains('hidden')) return;
  if(users[me.uid]?.needsOnboarding) return;

  const sp=new URLSearchParams(location.search);
  let gid=explicitGid||sp.get('joinchat');
  if(!gid){
    try{
      const saved=JSON.parse(localStorage.getItem('pendingJoinChat')||'null');
      if(saved&&saved.gid&&Date.now()-saved.at<30*60*1000) gid=saved.gid;
    }catch(_){}
  }
  if(!gid) return;
  if(!explicitGid&&_handledJoinChat) return;
  _handledJoinChat=true;

  localStorage.removeItem('pendingJoinChat');
  if(sp.has('joinchat')) history.replaceState(null,'',location.pathname+location.hash);

  const g=groups[gid];
  if(!g) return showToast('Liên kết mời nhóm không tồn tại hoặc nhóm đã bị xóa','amber');
  if(g.members?.[me.uid]){ openGroupChat(gid); return; }
  openJoinChatInviteModal(gid,g);
}

function openJoinChatInviteModal(gid,g){
  $('joinChatInviteModal')?.remove();
  const memCount=Object.keys(g.members||{}).length;
  const ov=el('div','fixed inset-0 z-[110] bg-black/80 backdrop-blur-sm flex items-center justify-center p-4');
  ov.id='joinChatInviteModal';
  const card=el('div','glass-card w-full max-w-sm p-5 text-center space-y-4 shadow-2xl');
  card.style.animation='popIn .18s var(--ux-spring)';

  const avWrap=el('div','flex justify-center');
  avWrap.append(makeGroupAvatar(g,'w-20 h-20 text-2xl'));

  const info=el('div','space-y-1');
  info.append(
    el('div','text-xs font-bold text-blue-400 uppercase tracking-wide','📩 Lời mời tham gia nhóm chat'),
    el('h3','text-xl font-extrabold truncate',g.name||'Nhóm chat'),
    el('div','text-xs text-gray-400',`🔒 Nhóm chat riêng tư · ${memCount} thành viên`)
  );
  if(g.requireApproval){
    info.append(el('div','text-[11px] text-amber-400 pt-1','⏳ Nhóm này yêu cầu quản trị viên phê duyệt trước khi vào.'));
  }

  const btns=el('div','flex flex-col gap-2 pt-1');
  const joinBtn=el('button','w-full py-2.5 rounded-xl bg-[#1877f2] hover:bg-[#166fe5] text-white font-bold text-sm',
    g.requireApproval?'Gửi yêu cầu tham gia':'Tham gia nhóm chat');
  joinBtn.type='button';
  joinBtn.onclick=async()=>{
    joinBtn.disabled=true;
    try{
      if(g.requireApproval){
        await root.child(`groups/${gid}/pending/${me.uid}`).set({at:TS,by:'link'});
        ov.remove();
        showToast('Đã gửi yêu cầu tham gia — chờ quản trị viên duyệt','amber');
      }else{
        await root.child(`groups/${gid}/members/${me.uid}`).set(true);
        const myNm=users[me.uid]?.name||me.displayName||'Thành viên';
        await root.child(`groups/${gid}/messages`).push({uid:me.uid,sysType:'chatMeta',text:`${myNm} đã tham gia nhóm.`,at:TS}).catch(()=>{});
        ov.remove();
        showToast(`Đã tham gia nhóm chat "${g.name||''}"`,'emerald');
        openGroupChat(gid);
      }
    }catch(err){ fail(err); joinBtn.disabled=false; }
  };
  const skipBtn=el('button','w-full py-2 rounded-xl bg-[#242526] hover:bg-white/10 text-xs font-semibold text-gray-300','Bỏ qua');
  skipBtn.type='button';
  skipBtn.onclick=()=>ov.remove();

  btns.append(joinBtn,skipBtn);
  card.append(avWrap,info,btns);
  ov.append(card);
  ov.onclick=e=>{ if(e.target===ov)ov.remove(); };
  document.body.append(ov);
}

function openGroupsPage(){
  hideAllViews(); viewMode='groups'; activeCommunityId=null;
  $('groupsLayout').classList.remove('hidden');
  $('navGroups')?.classList.add('text-blue-400');
  moveRail(7); setRoute('/groups/');
  setGroupsTab(groupsTab);
  window.scrollTo({top:0,behavior:'smooth'});
}
function openCommunityDetail(cid, subTab='discussion'){
  if(!communities[cid]&&!loadedFeed){ setTimeout(()=>openCommunityDetail(cid,subTab),300); return; }
  hideAllViews(); viewMode='groups'; activeCommunityId=cid; activeCommunitySubTab=subTab;
  $('groupsLayout').classList.remove('hidden');
  $('navGroups')?.classList.add('text-blue-400');
  moveRail(7); setRoute(`/group/${cid}/`);
  renderGroupsPage();
  window.scrollTo({top:0,behavior:'smooth'});
}
function setGroupsTab(t){
  groupsTab=t; activeCommunityId=null;
  document.querySelectorAll('.gt-btn').forEach(b=>{
    const on=b.dataset.gt===t;
    b.className=`gt-btn w-full flex items-center gap-2.5 px-3 py-2 rounded-xl ${on?'bg-blue-600/20 text-blue-400':'hover:bg-white/5 text-gray-300'}`;
  });
  setRoute('/groups/');
  renderGroupsPage();
}

function openGroupsHubSettings(){
  $('grpHubSetModal')?.remove();
  const ov=el('div','fixed inset-0 bg-black/80 backdrop-blur-sm flex items-center justify-center p-3');
  ov.id='grpHubSetModal'; ov.style.zIndex='110';
  const card=el('div','glass-card w-full max-w-md max-h-[82vh] flex flex-col overflow-hidden shadow-2xl');
  card.innerHTML=`<div class="px-4 py-3.5 border-b border-white/10 flex items-center justify-between"><h3 class="font-extrabold text-base">Cài đặt & Quản lý nhóm</h3><button type="button" id="ghsClose" class="w-8 h-8 rounded-full bg-[#242526] text-gray-300 text-sm">✕</button></div><div id="ghsBody" class="p-4 space-y-3 overflow-y-auto flex-1"></div>`;
  ov.append(card); document.body.append(ov);

  const draw=()=>{
    const body=$('ghsBody'); body.replaceChildren();
    const joined=Object.entries(communities).filter(([,g])=>g.members?.[me.uid]);
    body.append(el('div','text-xs font-bold text-gray-400 uppercase',`Quản lý nhanh nhóm đã tham gia (${joined.length})`));
    if(!joined.length) body.append(el('div','text-xs text-gray-400 py-6 text-center','Bạn chưa tham gia nhóm cộng đồng nào.'));
    joined.forEach(([cid,g])=>{
      const m=cmMeta(cid);
      const r=el('div','p-3 rounded-2xl bg-[#242526] border border-white/10 flex items-center justify-between gap-2');
      const l=el('div','flex items-center gap-2.5 min-w-0 cursor-pointer'); l.onclick=()=>{ ov.remove(); openCommunityDetail(cid); };
      l.append(makeGroupAvatar(g,'w-10 h-10 text-xs'),(()=>{const d=el('div','min-w-0');d.append(el('div','text-sm font-bold truncate',g.name||'Nhóm'),el('div','text-[11px] text-gray-400',`${Object.keys(g.members||{}).length} thành viên`));return d;})());
      const btns=el('div','flex items-center gap-1.5 shrink-0 text-xs font-bold');
      const pinB=el('button',`px-2.5 py-1.5 rounded-lg ${m.pinned?'bg-blue-600 text-white':'bg-white/10 text-gray-300'}`,m.pinned?'📌 Đã ghim':'Ghim');
      pinB.onclick=()=>{ m.pinned=!m.pinned; localStorage.setItem('communityMeta',JSON.stringify(communityMeta)); draw(); renderGroupsPage(); };
      const lvB=el('button','px-2.5 py-1.5 rounded-lg bg-red-500/20 text-red-400','Rời');
      lvB.onclick=async()=>{ if(await webConfirm(`Rời khỏi "${g.name}"?`,'Rời nhóm',true)){ await root.child(`communities/${cid}/members/${me.uid}`).remove(); draw(); renderGroupsPage(); } };
      btns.append(pinB,lvB); r.append(l,btns); body.append(r);
    });
  };
  draw(); $('ghsClose').onclick=()=>ov.remove(); ov.onclick=e=>{ if(e.target===ov)ov.remove(); };
}

function openCreateCommunityModal(){
  $('createCommModal')?.remove();
  let name='', desc='', privacy='public', mobPrev=false, invited=new Set();
  const ov=el('div','fixed inset-0 bg-black/85 backdrop-blur-sm flex items-center justify-center p-0 sm:p-4');
  ov.id='createCommModal'; ov.style.zIndex='108';
  const card=el('div','glass-card w-full max-w-4xl h-[100dvh] sm:h-[86vh] sm:rounded-2xl rounded-none grid grid-cols-1 md:grid-cols-12 overflow-hidden shadow-2xl');

  const left=el('div','md:col-span-4 border-b md:border-b-0 md:border-r border-white/10 p-4 flex flex-col justify-between gap-3 bg-[#18191B] overflow-y-auto');
  left.innerHTML=`
    <div class="space-y-3">
      <div class="flex items-center gap-2.5">
        <button type="button" id="ccClose" class="w-9 h-9 rounded-full bg-[#242526] text-gray-300 text-sm">✕</button>
        <div><div class="text-[11px] text-gray-400">Nhóm › Tạo nhóm</div><h3 class="font-extrabold text-lg leading-tight">Tạo nhóm</h3></div>
      </div>
      <div class="flex items-center gap-2.5 py-1"><div id="ccMyAv"></div><div><div id="ccMyName" class="font-bold text-sm"></div><div class="text-[11px] text-gray-400">Quản trị viên</div></div></div>
      <input id="ccName" type="text" maxlength="60" placeholder="Tên nhóm" class="w-full bg-[#242526] border border-white/15 rounded-xl px-3.5 py-2.5 text-sm outline-none focus:border-blue-500">
      <textarea id="ccDesc" rows="2" maxlength="200" placeholder="Mô tả ngắn về nhóm..." class="w-full bg-[#242526] border border-white/15 rounded-xl px-3.5 py-2 text-xs sm:text-sm outline-none resize-none"></textarea>
      <div class="space-y-1.5">
        <div class="text-xs font-bold text-gray-400">Chọn quyền riêng tư</div>
        <select id="ccPriv" class="w-full bg-[#242526] border border-white/15 rounded-xl px-3.5 py-2.5 text-sm outline-none">
          <option value="public">🌐 Công khai — Bất kỳ ai đều xem được bài viết</option>
          <option value="private">🔒 Riêng tư — Chỉ thành viên mới xem được</option>
        </select>
      </div>
      <div class="space-y-1.5">
        <div class="text-xs font-bold text-gray-400">Mời bạn bè (không bắt buộc)</div>
        <div id="ccInvList" class="flex flex-wrap gap-1.5 max-h-28 overflow-y-auto"></div>
      </div>
    </div>
    <button type="button" id="ccSubmit" class="w-full py-2.5 rounded-xl bg-[#1877f2] hover:bg-[#166fe5] text-white font-bold text-sm">Tạo</button>`;

  const right=el('div','hidden md:flex md:col-span-8 p-6 bg-black/25 flex-col items-center justify-center overflow-y-auto');
  const prevBox=el('div','w-full glass-card overflow-hidden transition-all shadow-xl');
  right.append(prevBox);
  card.append(left,right); ov.append(card); document.body.append(ov);

  $('ccMyAv').replaceChildren(makeAvatar(me.uid,'w-9 h-9 text-xs',false));
  $('ccMyName').textContent=users[me.uid]?.name||'Bạn';

  const drawInv=()=>{
    const w=$('ccInvList'); w.replaceChildren();
    Object.keys(friendsMap[me.uid]||{}).forEach(fid=>{
      const on=invited.has(fid), ch=el('button',`member-chip ${on?'selected':''}`); ch.type='button';
      ch.append(makeAvatar(fid,'w-5 h-5 text-[9px]',false),el('span','',users[fid]?.name||'Bạn'));
      ch.onclick=()=>{ if(on)invited.delete(fid); else invited.add(fid); drawInv(); };
      w.append(ch);
    });
    if(!w.children.length) w.append(el('span','text-xs text-gray-500','Kết bạn để mời thêm thành viên.'));
  };
  drawInv();

  const drawPrev=()=>{
    prevBox.className=`${mobPrev?'max-w-[340px]':'w-full max-w-2xl'} glass-card overflow-hidden transition-all shadow-xl`;
    prevBox.innerHTML=`
      <div class="px-4 py-2.5 border-b border-white/10 flex items-center justify-between text-xs font-bold">
        <span>${mobPrev?'Xem trước trên di động':'Xem trước trên máy tính'}</span>
        <div class="flex gap-1"><button type="button" id="cpPC" class="w-8 h-8 rounded-lg ${!mobPrev?'bg-blue-600/25 text-blue-400':'bg-[#242526]'}"><i class="fas fa-desktop"></i></button><button type="button" id="cpMob" class="w-8 h-8 rounded-lg ${mobPrev?'bg-blue-600/25 text-blue-400':'bg-[#242526]'}"><i class="fas fa-mobile-alt"></i></button></div>
      </div>
      <div class="h-36 bg-gradient-to-br from-blue-700 via-sky-600 to-cyan-500 flex items-center justify-center text-white/30 text-5xl"><i class="fas fa-users"></i></div>
      <div class="p-4 space-y-3">
        <div><div class="text-xl font-extrabold">${name||'Tên nhóm'}</div><div class="text-xs text-gray-400">${privacy==='private'?'🔒 Nhóm Riêng tư':'🌐 Nhóm Công khai'} · ${1+invited.size} thành viên</div></div>
        <div class="flex gap-4 border-t border-white/10 pt-2 text-xs font-bold text-gray-400"><span>Giới thiệu</span><span class="text-blue-400">Bài viết</span><span>Thành viên</span><span>Sự kiện</span></div>
        <div class="p-3 rounded-xl bg-[#242526] text-xs text-gray-400">${desc||'Giới thiệu về nhóm sẽ hiển thị tại đây...'}</div>
      </div>`;
    $('cpPC').onclick=()=>{ mobPrev=false; drawPrev(); };
    $('cpMob').onclick=()=>{ mobPrev=true; drawPrev(); };
  };
  drawPrev();

  $('ccName').oninput=()=>{ name=$('ccName').value.trim(); drawPrev(); };
  $('ccDesc').oninput=()=>{ desc=$('ccDesc').value.trim(); drawPrev(); };
  $('ccPriv').onchange=()=>{ privacy=$('ccPriv').value; drawPrev(); };
  $('ccClose').onclick=async()=>{
    if(name||desc){ if(!(await webConfirm('Nếu rời bây giờ, bạn sẽ không lưu được tiến độ tạo nhóm.','Rời khỏi trang',true))) return; }
    ov.remove();
  };
  $('ccSubmit').onclick=async()=>{
    if(!name) return showToast('Vui lòng nhập tên nhóm','red');
    $('ccSubmit').disabled=true;
    const members={[me.uid]:true}; invited.forEach(u=>members[u]=true);
    try{
      const ref=root.child('communities').push();
      await ref.set({name,desc,privacy,owner:me.uid,members,at:TS});
      ov.remove(); showToast(`Đã tạo nhóm "${name}"!`,'emerald');
      openCommunityDetail(ref.key);
    }catch(err){ fail(err); $('ccSubmit').disabled=false; }
  };
}

function openCommunityMenu(anchor, cid, g){
  document.querySelectorAll('.chat-menu,.u477-pk').forEach(x=>x.remove());
  const menu=el('div','chat-menu'), m=cmMeta(cid), isMem=!!g.members?.[me.uid];
  const items=[
    ...(isMem?[{icon:'fa-file-alt',label:'Nội dung của bạn trong nhóm',onClick:()=>openCommunityDetail(cid,'mycontent')}]:[]),
    {icon:'fa-share',label:'Chia sẻ nhóm',onClick:()=>openShareCommunityModal(cid,g)},
    ...(isMem?[{icon:'fa-bell',label:'Quản lý thông báo',onClick:()=>openCommunityNotifModal(cid,g)}]:[]),
    {icon:'fa-thumbtack',label:m.pinned?'Bỏ ghim nhóm':'Ghim nhóm',onClick:()=>{ m.pinned=!m.pinned; localStorage.setItem('communityMeta',JSON.stringify(communityMeta)); renderGroupsPage(); showToast(m.pinned?'Đã ghim nhóm':'Đã bỏ ghim'); }},
    {icon:'fa-exclamation-triangle',label:'Báo cáo nhóm',onClick:()=>{ if(typeof openReportModal==='function')openReportModal(); }},
    ...(isMem&&g.owner!==me.uid?[{sep:true},{icon:'fa-sign-out-alt',label:'Rời nhóm',danger:true,onClick:async()=>{
      if(await webConfirm(`Bạn có muốn rời khỏi ${g.name||'nhóm này'} không?`,'Rời khỏi nhóm',true)){
        await root.child(`communities/${cid}/members/${me.uid}`).remove();
        renderGroupsPage(); showToast('Đã rời khỏi nhóm');
      }
    }}]:[])
  ];
  items.forEach(it=>{ if(it.sep){ menu.append(el('div','chat-menu-sep')); return; } const b=el('button',`chat-menu-item ${it.danger?'danger':''}`); b.append(el('i',`fas ${it.icon}`),el('span','',it.label)); b.onclick=()=>{ menu.remove(); it.onClick(); }; menu.append(b); });
  positionMenu(menu,anchor.getBoundingClientRect(),false);
  setTimeout(()=>document.addEventListener('click',function h(e){ if(!menu.contains(e.target)){ menu.remove(); document.removeEventListener('click',h); } }),50);
}

function openCommunityNotifModal(cid, g){
  $('cmNotifModal')?.remove();
  const m=cmMeta(cid); let cur=m.notif||'highlights';
  const ov=el('div','fixed inset-0 bg-black/80 backdrop-blur-sm flex items-center justify-center p-3');
  ov.id='cmNotifModal'; ov.style.zIndex='112';
  const card=el('div','glass-card w-full max-w-sm p-5 space-y-4 shadow-2xl');
  card.innerHTML=`<div class="flex items-center justify-between border-b border-white/10 pb-2.5"><span class="w-8"></span><h3 class="font-extrabold text-base">Cài đặt thông báo</h3><button type="button" id="cnClose" class="w-8 h-8 rounded-full bg-[#242526] text-gray-300 text-sm">✕</button></div><div class="space-y-1.5" id="cnOpts"></div><button type="button" id="cnSave" class="w-full py-2.5 rounded-xl bg-blue-600 text-white font-bold text-sm">Lưu</button>`;
  ov.append(card); document.body.append(ov);
  const opts=[['all','Tất cả bài viết','Mọi bài viết trong nhóm'],['highlights','Tin nổi bật','Bài viết của bạn bè và gợi ý'],['friends','Bài viết của bạn bè','Chỉ bài viết của bạn bè'],['off','Tắt','Chỉ nhận cập nhật quan trọng']];
  const draw=()=>$('cnOpts').replaceChildren(...opts.map(([v,t,d])=>{
    const r=el('label','acc-rad-row bg-[#242526] rounded-xl px-3 py-2.5');
    r.innerHTML=`<div><div class="font-bold text-sm">${t}</div><div class="text-[11px] text-gray-400">${d}</div></div><input type="radio" name="cnR" ${cur===v?'checked':''}>`;
    r.querySelector('input').onchange=()=>{ cur=v; }; return r;
  }));
  draw(); $('cnClose').onclick=()=>ov.remove();
  $('cnSave').onclick=()=>{ m.notif=cur; localStorage.setItem('communityMeta',JSON.stringify(communityMeta)); ov.remove(); showToast('Đã lưu cài đặt thông báo nhóm','emerald'); };
  ov.onclick=e=>{ if(e.target===ov)ov.remove(); };
}

function openInviteCommunityModal(cid, g){
  $('cmInviteModal')?.remove();
  const sel=new Set();
  const ov=el('div','fixed inset-0 bg-black/80 backdrop-blur-sm flex items-center justify-center p-3');
  ov.id='cmInviteModal'; ov.style.zIndex='112';
  const card=el('div','glass-card w-full max-w-md max-h-[82vh] flex flex-col overflow-hidden shadow-2xl');
  card.innerHTML=`<div class="px-4 py-3.5 border-b border-white/10 flex items-center justify-between"><span class="w-8"></span><h3 class="font-extrabold text-base">Mời bạn bè tham gia nhóm này</h3><button type="button" id="ciClose" class="w-8 h-8 rounded-full bg-[#242526] text-gray-300 text-sm">✕</button></div><div class="p-3 border-b border-white/10 flex items-center justify-between gap-2"><input id="ciSearch" placeholder="Tìm bạn bè theo tên..." class="flex-1 bg-[#242526] border border-white/10 rounded-full px-3.5 py-1.5 text-xs outline-none"><span id="ciCnt" class="text-xs font-bold text-blue-400 shrink-0">ĐÃ CHỌN 0</span></div><div id="ciList" class="p-3 space-y-1 overflow-y-auto flex-1"></div><div class="p-3 border-t border-white/10 flex justify-end gap-2"><button type="button" id="ciCancel" class="px-4 py-2 rounded-xl bg-[#242526] text-xs font-bold">Hủy</button><button type="button" id="ciSend" class="px-5 py-2 rounded-xl bg-[#1877f2] text-white text-xs font-bold">Gửi lời mời</button></div>`;
  ov.append(card); document.body.append(ov);

  const draw=()=>{
    $('ciCnt').textContent=`ĐÃ CHỌN ${sel.size} NGƯỜI BẠN`;
    const kw=($('ciSearch').value||'').trim().toLowerCase(), list=$('ciList');
    list.replaceChildren();
    const cands=Object.keys(friendsMap[me.uid]||{}).filter(u=>!g.members?.[u]&&(!kw||(users[u]?.name||'').toLowerCase().includes(kw)));
    if(!cands.length) return list.append(el('div','text-xs text-gray-400 py-8 text-center','Tất cả bạn bè đều đã ở trong nhóm hoặc chưa có gợi ý.'));
    cands.forEach(uid=>{
      const on=sel.has(uid), r=el('button','w-full flex items-center justify-between p-2 rounded-xl hover:bg-white/5 text-left'); r.type='button';
      const l=el('div','flex items-center gap-2.5'); l.append(makeAvatar(uid,'w-9 h-9 text-xs',false),el('span','text-sm font-semibold',users[uid]?.name||'Bạn'));
      r.append(l,el('span',`w-5 h-5 rounded border flex items-center justify-center text-xs ${on?'bg-blue-600 border-blue-600 text-white':'border-gray-500'}`,on?'✓':''));
      r.onclick=()=>{ if(on)sel.delete(uid); else sel.add(uid); draw(); };
      list.append(r);
    });
  };
  $('ciSearch').oninput=draw; draw();
  $('ciClose').onclick=$('ciCancel').onclick=()=>ov.remove();
  $('ciSend').onclick=async()=>{
    if(!sel.size) return showToast('Chọn ít nhất 1 bạn bè','amber');
    await Promise.all([...sel].map(uid=>root.child(`communities/${cid}/members/${uid}`).set(true)));
    ov.remove(); renderGroupsPage(); showToast(`Đã mời ${sel.size} bạn bè vào nhóm!`,'emerald');
  };
  ov.onclick=e=>{ if(e.target===ov)ov.remove(); };
}

function openShareCommunityModal(cid, g){
  const url=location.protocol==='file:'?`${location.href.split('#')[0]}#/group/${cid}/`:`${location.origin}/group/${cid}/`;
  sharingCtx={id:'',uid:g.owner,author:`Nhóm: ${g.name}`,text:g.desc||`Tham gia nhóm ${g.name} trên S-Chat`,img:safeImg(g.cover)||''};
  openSendToModal('all');
  if($('sendToMsg')) $('sendToMsg').value=`Mời bạn tham gia nhóm "${g.name}": ${url}`;
}

function openGroupPostComposer(cid, g, initType='text'){
  $('grpPostModal')?.remove();
  let files=[], pollOpts=['',''];
  const ov=el('div','fixed inset-0 bg-black/80 backdrop-blur-sm flex items-center justify-center p-3');
  ov.id='grpPostModal'; ov.style.zIndex='112';
  const card=el('div','glass-card w-full max-w-lg p-4 space-y-3 shadow-2xl max-h-[90vh] overflow-y-auto');
  card.innerHTML=`
    <div class="flex items-center justify-between border-b border-white/10 pb-2.5"><span class="w-8"></span><h3 class="font-extrabold text-base">Tạo bài viết trong ${g.name}</h3><button type="button" id="gpClose" class="w-8 h-8 rounded-full bg-[#242526] text-gray-300 text-sm">✕</button></div>
    <textarea id="gpText" rows="4" maxlength="3000" placeholder="Bạn viết gì đi..." class="w-full bg-[#242526] border border-white/10 rounded-xl p-3 text-sm outline-none resize-none"></textarea>
    <div id="gpPollBox" class="hidden space-y-2 p-3 rounded-xl bg-[#242526] border border-white/10">
      <div class="text-xs font-bold text-amber-400">📊 Các lựa chọn thăm dò</div>
      <div id="gpPollOpts" class="space-y-1.5"></div>
      <button type="button" id="gpAddOpt" class="text-xs text-blue-400 font-bold">+ Thêm lựa chọn</button>
    </div>
    <div id="gpPrev" class="grid grid-cols-3 gap-2"></div>
    <div class="flex items-center gap-2">
      <label class="px-3 py-2 rounded-xl bg-[#242526] hover:bg-white/10 text-xs font-bold cursor-pointer"><i class="fas fa-images text-emerald-400 mr-1"></i> Ảnh<input id="gpFiles" type="file" accept="image/*" multiple class="hidden"></label>
      <button type="button" id="gpTogglePoll" class="px-3 py-2 rounded-xl bg-[#242526] hover:bg-white/10 text-xs font-bold"><i class="fas fa-poll text-amber-400 mr-1"></i> Thăm dò ý kiến</button>
    </div>
    <button type="button" id="gpSubmit" class="w-full py-2.5 rounded-xl bg-[#1877f2] hover:bg-[#166fe5] text-white font-bold text-sm">Đăng bài</button>`;
  ov.append(card); document.body.append(ov);

  const drawPoll=()=>{
    const w=$('gpPollOpts'); w.replaceChildren();
    pollOpts.forEach((v,i)=>{
      const inp=el('input','w-full bg-[#18191B] border border-white/15 rounded-lg px-3 py-1.5 text-xs outline-none');
      inp.placeholder=`Lựa chọn ${i+1}`; inp.value=v; inp.oninput=()=>pollOpts[i]=inp.value; w.append(inp);
    });
  };
  if(initType==='poll'){ $('gpPollBox').classList.remove('hidden'); drawPoll(); }
  $('gpTogglePoll').onclick=()=>{ $('gpPollBox').classList.toggle('hidden'); if(!$('gpPollBox').classList.contains('hidden')) drawPoll(); };
  $('gpAddOpt').onclick=()=>{ if(pollOpts.length<6){ pollOpts.push(''); drawPoll(); } };
  $('gpFiles').onchange=e=>{
    files=[...e.target.files].slice(0,6);
    $('gpPrev').replaceChildren(...files.map(f=>{ const im=el('img','w-full h-24 object-cover rounded-lg'); im.src=URL.createObjectURL(f); return im; }));
  };
  $('gpClose').onclick=()=>ov.remove();
  $('gpSubmit').onclick=async()=>{
    const text=$('gpText').value.trim(), cleanPoll=!$('gpPollBox').classList.contains('hidden')?pollOpts.map(x=>x.trim()).filter(Boolean):[];
    if(!text&&!files.length&&cleanPoll.length<2) return showToast('Nhập nội dung hoặc thêm ảnh / ít nhất 2 lựa chọn','amber');
    $('gpSubmit').disabled=true;
    try{
      const needApp=g.postApproval&&g.owner!==me.uid;
      const post={uid:me.uid,text,communityId:cid,communityStatus:needApp?'pending':'approved',privacy:'public',at:TS};
      if(cleanPoll.length>=2) post.poll={options:cleanPoll};
      if(files.length===1) post.img=await compressImage(files[0],900,.7);
      else if(files.length>1) post.imgs=await Promise.all(files.map(f=>compressImage(f,800,.68)));
      await root.child('posts').push(post);
      ov.remove();
      showToast(needApp?'Bài viết đã gửi — đang chờ quản trị viên nhóm duyệt':'Đã đăng bài viết vào nhóm!','emerald');
    }catch(err){ fail(err); $('gpSubmit').disabled=false; }
  };
  ov.onclick=e=>{ if(e.target===ov)ov.remove(); };
}

function renderGroupsPage(){
  if(!me||viewMode!=='groups')return;
  if($('groupsAside')) $('groupsAside').classList.toggle('hidden',innerWidth<768&&!!activeCommunityId);
  const kw=($('groupsSearchInp')?.value||'').trim().toLowerCase();
  const allC=Object.entries(communities).filter(([,g])=>!kw||(g.name||'').toLowerCase().includes(kw));
  const managed=allC.filter(([,g])=>g.owner===me.uid);
  const joined=allC.filter(([,g])=>g.members&&g.members[me.uid]).sort((a,b)=>(cmMeta(b[0]).pinned?1:0)-(cmMeta(a[0]).pinned?1:0));

  const drawSide=(elNode,list,emptyTxt)=>{
    elNode.replaceChildren();
    if(!list.length){ elNode.append(el('div','text-xs text-gray-500 px-2 py-1',emptyTxt)); return; }
    list.forEach(([cid,g])=>{
      const r=el('button',`w-full flex items-center justify-between gap-2 p-2 rounded-xl text-left ${activeCommunityId===cid?'bg-blue-600/15':'hover:bg-white/5'}`); r.type='button';
      const l=el('div','flex items-center gap-2.5 min-w-0');
      l.append(makeGroupAvatar({name:g.name,avatar:g.cover},'w-9 h-9 text-xs'),(()=>{const d=el('div','min-w-0'); d.append(el('div','text-xs font-bold truncate',g.name||'Nhóm'),el('div','text-[10.5px] text-gray-400',`${Object.keys(g.members||{}).length} thành viên`)); return d;})());
      r.append(l);
      if(cmMeta(cid).pinned) r.append(el('span','text-[10px] text-blue-400','📌'));
      r.onclick=()=>openCommunityDetail(cid);
      elNode.append(r);
    });
  };
  drawSide($('groupsManagedList'),managed,'Bạn chưa quản lý nhóm nào.');
  drawSide($('groupsJoinedList'),joined,'Chưa tham gia nhóm nào.');

  const body=$('groupsMainBody'); body.replaceChildren();

  // CHI TIẾT MỘT NHÓM CỘNG ĐỒNG
  if(activeCommunityId){
    const mobBk=el('button','md:hidden flex items-center gap-2 text-xs font-bold text-blue-400 pb-1');
    mobBk.type='button'; mobBk.innerHTML='<i class="fas fa-chevron-left"></i><span>Tất cả nhóm</span>';
    mobBk.onclick=()=>setGroupsTab(groupsTab);
    body.append(mobBk);
    const cid=activeCommunityId, g=communities[cid];
    if(!g){ body.append(el('div','glass-card p-8 text-center text-sm text-gray-400','Nhóm này không tồn tại hoặc đã bị xóa.')); return; }
    const isMem=!!g.members?.[me.uid], isOwner=g.owner===me.uid, mems=Object.keys(g.members||{}), isPend=!!g.pending?.[me.uid];

    const headerCard=el('div','glass-card overflow-hidden');
    const coverWrap=el('div','relative h-44 sm:h-64 bg-gradient-to-br from-blue-700 via-sky-600 to-cyan-500 flex items-center justify-center');
    if(safeImg(g.cover)){ const im=el('img','w-full h-full object-cover cursor-pointer'); im.src=safeImg(g.cover); im.onclick=()=>openLightbox(im.src); coverWrap.append(im); }
    else coverWrap.innerHTML='<i class="fas fa-users text-white/25 text-6xl"></i>';
    if(isOwner){
      const covLbl=el('label','absolute bottom-3 right-3 px-3 py-1.5 rounded-xl bg-black/70 hover:bg-black text-white text-xs font-bold cursor-pointer flex items-center gap-1.5');
      covLbl.innerHTML='<i class="fas fa-camera"></i> Chỉnh sửa ảnh bìa';
      const fi=el('input'); fi.type='file'; fi.accept='image/*'; fi.className='hidden';
      fi.onchange=async()=>{ const f=fi.files[0]; if(!f)return; const cov=await compressImage(f,1100,.72); await root.child(`communities/${cid}/cover`).set(cov).catch(fail); showToast('Đã cập nhật ảnh bìa nhóm','emerald'); };
      covLbl.append(fi); coverWrap.append(covLbl);
    }

    const headInfo=el('div','p-4 sm:p-5 space-y-3');
    const topRow=el('div','flex flex-col sm:flex-row sm:items-center justify-between gap-3');
    const titleBox=el('div','space-y-1');
    titleBox.append(el('h2','text-xl sm:text-2xl font-extrabold',g.name||'Nhóm'),el('div','text-xs text-gray-400',`${g.privacy==='private'?'🔒 Nhóm Riêng tư':'🌐 Nhóm Công khai'} · ${mems.length} thành viên`));
    const avRow=el('div','flex -space-x-1.5 pt-1');
    mems.slice(0,10).forEach(u=>{ const av=makeAvatar(u,'w-7 h-7 text-[10px]',false); av.classList.add('ring-2','ring-[#18191B]'); avRow.append(av); });
    titleBox.append(avRow);

    const actBtns=el('div','flex flex-wrap items-center gap-2');
    if(isMem){
      const invB=el('button','px-3.5 py-2 rounded-xl bg-[#1877f2] hover:bg-[#166fe5] text-white text-xs font-bold','+ Mời'); invB.onclick=()=>openInviteCommunityModal(cid,g);
      const shB=el('button','px-3.5 py-2 rounded-xl bg-[#242526] hover:bg-white/10 text-xs font-bold','↪ Chia sẻ'); shB.onclick=()=>openShareCommunityModal(cid,g);
      const stB=el('button','px-3.5 py-2 rounded-xl bg-[#242526] hover:bg-white/10 text-xs font-bold','✓ Đã tham gia ▾');
      stB.onclick=e=>{ e.stopPropagation(); openCommunityMenu(stB,cid,g); };
      actBtns.append(invB,shB,stB);
    }else{
      const jB=el('button',`px-4 py-2 rounded-xl text-xs font-bold ${isPend?'bg-amber-500/20 text-amber-300':'bg-[#1877f2] text-white'}`,isPend?'⏳ Chờ duyệt tham gia':'Tham gia nhóm');
      jB.onclick=async()=>{
        if(isPend){ await root.child(`communities/${cid}/pending/${me.uid}`).remove(); showToast('Đã hủy yêu cầu'); return; }
        if(g.privacy==='private'||g.requireApproval){ await root.child(`communities/${cid}/pending/${me.uid}`).set({at:TS}); showToast('Đã gửi yêu cầu tham gia nhóm','emerald'); }
        else{ await root.child(`communities/${cid}/members/${me.uid}`).set(true); showToast(`Đã tham gia nhóm "${g.name}"!`,'emerald'); }
      };
      actBtns.append(jB);
    }
    topRow.append(titleBox,actBtns); headInfo.append(topRow);

    const subTabs=el('div','flex items-center gap-1 overflow-x-auto no-scrollbar border-t border-white/10 pt-2');
    const TABS=[['intro','Giới thiệu'],['discussion','Thảo luận'],['members','Mọi người'],['events','Sự kiện'],['media','File phương tiện'],['files','File'],...(isOwner?[['admin','Quản trị']]:[])];
    TABS.forEach(([k,lb])=>{
      const b=el('button',`profile-tab-btn ${activeCommunitySubTab===k?'active':''}`,lb);
      b.onclick=()=>{ activeCommunitySubTab=k; renderGroupsPage(); };
      subTabs.append(b);
    });
    headInfo.append(subTabs); headerCard.append(coverWrap,headInfo); body.append(headerCard);

    if(g.privacy==='private'&&!isMem){
      body.append(el('div','glass-card p-8 text-center text-sm text-gray-400','🔒 Đây là nhóm riêng tư. Hãy tham gia nhóm để xem bài viết và thành viên.'));
      return;
    }

    const gPosts=Object.entries(posts).reverse().filter(([,p])=>p.communityId===cid&&!p.trashed&&!p.archived&&(!p.communityStatus||p.communityStatus==='approved'));
    if(activeCommunitySubTab==='discussion'){
      const grid=el('div','grid grid-cols-1 lg:grid-cols-12 gap-4 items-start');
      const mainCol=el('div','lg:col-span-8 space-y-4 min-w-0');
      if(isMem){
        const comp=el('div','glass-card p-3.5 space-y-3');
        const r1=el('div','flex items-center gap-2.5');
        const trig=el('button','flex-1 text-left bg-[#242526] hover:bg-white/10 border border-white/10 rounded-full px-4 py-2 text-xs sm:text-sm text-gray-400','Bạn viết gì đi...');
        trig.onclick=()=>openGroupPostComposer(cid,g,'text');
        r1.append(makeAvatar(me.uid,'w-9 h-9 text-xs',false),trig);
        const r2=el('div','grid grid-cols-3 gap-1 pt-2 border-t border-white/10 text-xs font-semibold');
        const b1=el('button','py-1.5 rounded-xl hover:bg-white/5','🖼️ Ảnh/video'); b1.onclick=()=>openGroupPostComposer(cid,g,'text');
        const b2=el('button','py-1.5 rounded-xl hover:bg-white/5','📊 Thăm dò ý kiến'); b2.onclick=()=>openGroupPostComposer(cid,g,'poll');
        const b3=el('button','py-1.5 rounded-xl hover:bg-white/5','📝 Nội dung của bạn'); b3.onclick=()=>{ activeCommunitySubTab='mycontent'; renderGroupsPage(); };
        r2.append(b1,b2,b3); comp.append(r1,r2); mainCol.append(comp);
      }
      if(!gPosts.length) mainCol.append(el('div','glass-card p-8 text-center text-sm text-gray-400','Chưa có bài viết nào trong nhóm này.'));
      gPosts.forEach(([pid,p])=>mainCol.append(renderPostCard(pid,p)));

      const sideCol=el('div','lg:col-span-4 space-y-4');
      const ab=el('div','glass-card p-4 space-y-2 text-xs sm:text-sm');
      ab.append(el('h4','font-bold text-base','Giới thiệu'),el('p','text-gray-300',g.desc||'Chào mừng bạn đến với nhóm!'),el('div','text-xs text-gray-400',g.privacy==='private'?'🔒 Nhóm Riêng tư':'🌐 Nhóm Công khai · Ai cũng tìm thấy nhóm này'));
      sideCol.append(ab);
      const medImgs=gPosts.flatMap(([,p])=>getPostImages(p)).slice(0,4);
      if(medImgs.length){
        const mc=el('div','glass-card p-4 space-y-2.5');
        mc.append(el('h4','font-bold text-base','File phương tiện mới đây'));
        const mg=el('div','grid grid-cols-2 gap-1.5 rounded-xl overflow-hidden');
        medImgs.forEach(src=>{ const im=el('img','w-full aspect-square object-cover cursor-pointer'); im.src=src; im.onclick=()=>openLightbox(src); mg.append(im); });
        mc.append(mg); sideCol.append(mc);
      }
      grid.append(mainCol,sideCol); body.append(grid);
    }else if(activeCommunitySubTab==='intro'){
      const c=el('div','glass-card p-5 space-y-3 text-sm');
      c.append(el('h3','font-extrabold text-base','Giới thiệu về nhóm này'),el('p','text-gray-300',g.desc||'Nhóm cộng đồng trên S-Chat Social.'),el('div','text-xs text-gray-400',`${g.privacy==='private'?'🔒 Nhóm Riêng tư':'🌐 Nhóm Công khai'} · Tạo ${fmtTime(g.at)} · Tổng cộng ${mems.length} thành viên`));
      body.append(c);
    }else if(activeCommunitySubTab==='members'){
      const c=el('div','glass-card p-4 space-y-3');
      c.append(el('h3','font-extrabold text-base',`Thành viên · ${mems.length}`));
      const ms=el('input','w-full bg-[#242526] border border-white/10 rounded-full px-3.5 py-2 text-xs outline-none'); ms.placeholder='Tìm thành viên...';
      const ml=el('div','space-y-2');
      const drawM=()=>{
        const mkw=ms.value.trim().toLowerCase(); ml.replaceChildren();
        mems.filter(u=>!mkw||(users[u]?.name||'').toLowerCase().includes(mkw)).forEach(u=>{
          const r=el('div','flex items-center justify-between p-2.5 rounded-xl bg-[#242526]');
          const l=el('div','flex items-center gap-2.5 cursor-pointer'); l.onclick=()=>openProfilePage(u);
          l.append(makeAvatar(u,'w-10 h-10 text-sm'),(()=>{const d=el('div');d.append(el('div','font-bold text-sm',users[u]?.name||'Thành viên'),el('div','text-[11px] text-gray-400',u===g.owner?'👑 Quản trị viên':'Thành viên'));return d;})());
          r.append(l,u!==me.uid?makeFriendButton(u,'px-3 py-1.5 rounded-lg text-xs font-bold'):el('span'));
          ml.append(r);
        });
      };
      ms.oninput=drawM; drawM(); c.append(ms,ml); body.append(c);
    }else if(activeCommunitySubTab==='events'){
      const c=el('div','glass-card p-4 space-y-3');
      const eh=el('div','flex items-center justify-between');
      eh.append(el('h3','font-extrabold text-base','Sự kiện'));
      if(isMem){
        const mkE=el('button','px-3.5 py-1.5 rounded-xl bg-[#1877f2] text-white text-xs font-bold','+ Tạo sự kiện');
        mkE.onclick=async()=>{
          const t=await webPrompt('Tên sự kiện (kèm ngày giờ):','VD: Giao lưu cuối tuần - 19h Thứ 7');
          if(!t) return;
          await root.child(`communities/${cid}/events`).push({title:t,uid:me.uid,at:TS}).catch(fail);
          showToast('Đã tạo sự kiện','emerald');
        };
        eh.append(mkE);
      }
      c.append(eh);
      const evs=Object.values(g.events||{}).reverse();
      if(!evs.length) c.append(el('div','text-xs text-gray-400 py-6 text-center','Chưa có sự kiện nào diễn ra.'));
      evs.forEach(ev=>{ c.append(el('div','p-3 rounded-xl bg-[#242526] border border-white/10 text-sm font-bold',`📅 ${ev.title} · Tạo bởi ${users[ev.uid]?.name||'Thành viên'}`)); });
      body.append(c);
    }else if(activeCommunitySubTab==='media'){
      const imgs=gPosts.flatMap(([,p])=>getPostImages(p));
      const c=el('div','glass-card p-4 space-y-3'); c.append(el('h3','font-extrabold text-base',`File phương tiện (${imgs.length})`));
      if(!imgs.length) c.append(el('div','text-xs text-gray-400 py-6 text-center','Chưa có ảnh nào trong nhóm.'));
      else{ const gr=el('div','grid grid-cols-3 sm:grid-cols-4 gap-2'); imgs.forEach(s=>{ const i=el('img','w-full aspect-square object-cover rounded-xl cursor-pointer'); i.src=s; i.onclick=()=>openLightbox(s); gr.append(i); }); c.append(gr); }
      body.append(c);
    }else if(activeCommunitySubTab==='files'){
      const c=el('div','glass-card p-4 space-y-3'), fh=el('div','flex items-center justify-between');
      fh.append(el('h3','font-extrabold text-base','File'));
      if(isMem){
        const upL=el('label','px-3.5 py-1.5 rounded-xl bg-blue-600/20 text-blue-400 text-xs font-bold cursor-pointer','Tải file lên');
        const fi=el('input'); fi.type='file'; fi.className='hidden';
        fi.onchange=()=>{ const f=fi.files[0]; if(!f)return; if(f.size>2.5*1024*1024)return showToast('File tối đa 2.5 MB','amber'); const r=new FileReader(); r.onload=()=>root.child(`communities/${cid}/files`).push({name:f.name,size:f.size,data:r.result,uid:me.uid,at:TS}).then(()=>showToast('Đã tải file lên nhóm','emerald')).catch(fail); r.readAsDataURL(f); };
        upL.append(fi); fh.append(upL);
      }
      c.append(fh);
      const fls=Object.values(g.files||{}).reverse();
      if(!fls.length) c.append(el('div','text-xs text-gray-400 py-6 text-center','Chưa có tài liệu nào được tải lên.'));
      fls.forEach(f=>{ const a=el('a','flex items-center justify-between p-3 rounded-xl bg-[#242526] hover:bg-white/10 text-xs font-bold'); a.href=f.data; a.download=f.name; a.append(el('span','','📄 '+f.name),el('span','text-blue-400','Tải xuống')); c.append(a); });
      body.append(c);
    }else if(activeCommunitySubTab==='mycontent'){
      const c=el('div','glass-card p-4 space-y-3'); c.append(el('h3','font-extrabold text-base','Nội dung của bạn trong nhóm'));
      const mine=Object.entries(posts).reverse().filter(([,p])=>p.communityId===cid&&p.uid===me.uid);
      if(!mine.length) c.append(el('div','text-xs text-gray-400 py-6 text-center','Bạn chưa có bài viết nào trong nhóm này.'));
      mine.forEach(([pid,p])=>c.append(renderPostCard(pid,p)));
      body.append(c);
    }else if(activeCommunitySubTab==='admin'&&isOwner){
      const c=el('div','glass-card p-4 space-y-4');
      c.append(el('h3','font-extrabold text-base','Quản trị nhóm'));
      const togM=el('label','u433-row w-full justify-between p-3 rounded-xl bg-[#242526] text-xs');
      togM.innerHTML=`<span>Bật phê duyệt thành viên mới</span><input type="checkbox" ${g.requireApproval?'checked':''} class="u433-in"><span class="u433-sw"></span>`;
      togM.querySelector('input').onchange=e=>root.child(`communities/${cid}/requireApproval`).set(e.target.checked||null);
      const togP=el('label','u433-row w-full justify-between p-3 rounded-xl bg-[#242526] text-xs');
      togP.innerHTML=`<span>Bật phê duyệt bài viết trước khi đăng</span><input type="checkbox" ${g.postApproval?'checked':''} class="u433-in"><span class="u433-sw"></span>`;
      togP.querySelector('input').onchange=e=>root.child(`communities/${cid}/postApproval`).set(e.target.checked||null);
      c.append(togM,togP);

      const pendM=Object.keys(g.pending||{});
      c.append(el('div','text-xs font-bold text-amber-400',`Thành viên chờ duyệt (${pendM.length})`));
      pendM.forEach(puid=>{
        const r=el('div','flex items-center justify-between p-2 rounded-xl bg-[#242526] text-xs');
        r.append(el('span','font-bold',users[puid]?.name||'Người dùng'),(()=>{const d=el('div','flex gap-1.5');const ok=el('button','px-2.5 py-1 rounded-lg bg-blue-600 text-white','Duyệt');ok.onclick=async()=>{await root.child(`communities/${cid}/members/${puid}`).set(true);await root.child(`communities/${cid}/pending/${puid}`).remove();};const no=el('button','px-2.5 py-1 rounded-lg bg-white/10','Từ chối');no.onclick=()=>root.child(`communities/${cid}/pending/${puid}`).remove();d.append(ok,no);return d;})());
        c.append(r);
      });
      const pendP=Object.entries(posts).filter(([,p])=>p.communityId===cid&&p.communityStatus==='pending');
      c.append(el('div','text-xs font-bold text-amber-400',`Bài viết chờ duyệt (${pendP.length})`));
      pendP.forEach(([pid,p])=>{
        const r=el('div','p-3 rounded-xl bg-[#242526] space-y-2 text-xs');
        r.append(el('div','font-bold',`${users[p.uid]?.name||'Thành viên'}: ${p.text||'[Ảnh]'}`));
        const ok=el('button','px-3 py-1 rounded-lg bg-blue-600 text-white mr-2','Phê duyệt'); ok.onclick=()=>root.child(`posts/${pid}/communityStatus`).set('approved');
        const no=el('button','px-3 py-1 rounded-lg bg-red-500/20 text-red-400','Từ chối'); no.onclick=()=>root.child(`posts/${pid}/communityStatus`).set('rejected');
        r.append(ok,no); c.append(r);
      });
      body.append(c);
    }
    return;
  }

  // DANH SÁCH NHÓM CỘNG ĐỒNG (FEED / KHÁM PHÁ / NHÓM CỦA BẠN)
  if(groupsTab==='feed'){
    body.append(el('div','text-sm font-bold text-gray-400 px-1','Hoạt động mới đây trong nhóm của bạn'));
    const joinedSet=new Set(joined.map(([cid])=>cid));
    const feedPosts=Object.entries(posts).reverse().filter(([,p])=>p.communityId&&joinedSet.has(p.communityId)&&canViewPost(p));
    if(!feedPosts.length){
      const emp=el('div','glass-card p-8 text-center space-y-3');
      emp.append(el('div','text-sm text-gray-400','Chưa có bài viết nào trong các nhóm bạn đã tham gia.'),(()=>{const b=el('button','px-4 py-2 rounded-xl bg-blue-600 text-white text-xs font-bold','Khám phá nhóm ngay'); b.onclick=()=>setGroupsTab('discover'); return b;})());
      body.append(emp);
    }else feedPosts.forEach(([pid,p])=>body.append(renderPostCard(pid,p)));
  }else if(groupsTab==='discover'){
    body.append(el('div','font-extrabold text-lg px-1','Khám phá nhóm'));
    if(!allC.length){
      const emp=el('div','glass-card p-8 text-center space-y-3');
      emp.append(el('div','text-sm text-gray-400','Chưa có nhóm cộng đồng nào.'),(()=>{const b=el('button','px-4 py-2 rounded-xl bg-[#1877f2] text-white text-xs font-bold','+ Tạo nhóm mới'); b.onclick=openCreateCommunityModal; return b;})());
      body.append(emp); return;
    }
    const grid=el('div','grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3');
    allC.forEach(([cid,g])=>{
      const isMem=!!g.members?.[me.uid], isPend=!!g.pending?.[me.uid];
      const card=el('div','glass-card overflow-hidden flex flex-col justify-between');
      const top=el('div','cursor-pointer'); top.onclick=()=>openCommunityDetail(cid);
      const cov=el('div','h-32 bg-gradient-to-br from-blue-700 to-cyan-500 flex items-center justify-center');
      if(safeImg(g.cover)){ const i=el('img','w-full h-full object-cover'); i.src=safeImg(g.cover); cov.append(i); }
      else cov.innerHTML='<i class="fas fa-users text-white/30 text-4xl"></i>';
      const inf=el('div','p-3 space-y-1');
      inf.append(el('div','font-bold text-sm truncate',g.name||'Nhóm'),el('div','text-xs text-gray-400',`${Object.keys(g.members||{}).length} thành viên · ${g.privacy==='private'?'Riêng tư':'Công khai'}`));
      top.append(cov,inf);
      const btn=el('button',`mx-3 mb-3 py-2 rounded-xl text-xs font-bold ${isMem?'bg-blue-600/20 text-blue-400':(isPend?'bg-amber-500/20 text-amber-300':'bg-[#242526] hover:bg-blue-600 hover:text-white')}`,isMem?'Truy cập vào nhóm':(isPend?'⏳ Chờ duyệt':'Tham gia nhóm'));
      btn.onclick=async()=>{
        if(isMem) openCommunityDetail(cid);
        else if(g.privacy==='private'||g.requireApproval){ await root.child(`communities/${cid}/pending/${me.uid}`).set({at:TS}); showToast('Đã gửi yêu cầu tham gia','emerald'); }
        else{ await root.child(`communities/${cid}/members/${me.uid}`).set(true); showToast(`Đã tham gia "${g.name}"`,'emerald'); openCommunityDetail(cid); }
      };
      card.append(top,btn); grid.append(card);
    });
    body.append(grid);
  }else{
    body.append(el('div','font-extrabold text-lg px-1',`Tất cả các nhóm bạn đã tham gia (${joined.length})`));
    if(!joined.length){
      const emp=el('div','glass-card p-8 text-center space-y-3');
      emp.append(el('div','text-sm text-gray-400','Bạn chưa tham gia nhóm nào.'),(()=>{const b=el('button','px-4 py-2 rounded-xl bg-blue-600 text-white text-xs font-bold','Khám phá nhóm'); b.onclick=()=>setGroupsTab('discover'); return b;})());
      body.append(emp); return;
    }
    const grid=el('div','grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3');
    joined.forEach(([cid,g])=>{
      const card=el('div','glass-card p-3 space-y-3');
      const top=el('div','flex items-center gap-3 cursor-pointer'); top.onclick=()=>openCommunityDetail(cid);
      top.append(makeGroupAvatar({name:g.name,avatar:g.cover},'w-12 h-12 text-base'),(()=>{const d=el('div','min-w-0');d.append(el('div','font-bold text-sm truncate',g.name||'Nhóm'),el('div','text-xs text-gray-400',`${Object.keys(g.members||{}).length} thành viên`));return d;})());
      const bot=el('div','flex items-center gap-2');
      const viewB=el('button','flex-1 py-2 rounded-xl bg-blue-600/20 hover:bg-blue-600/30 text-blue-400 text-xs font-bold','Xem nhóm'); viewB.onclick=()=>openCommunityDetail(cid);
      const moreB=el('button','w-9 h-9 rounded-xl bg-[#242526] hover:bg-white/10 text-xs','⋯'); moreB.onclick=e=>{ e.stopPropagation(); openCommunityMenu(moreB,cid,g); };
      bot.append(viewB,moreB); card.append(top,bot); grid.append(card);
    });
    body.append(grid);
  }
}

/* SETTINGS & PRIVACY PAGE */
let curSettingSection='main';
const SETTINGS_MENU=[
  {sec:'Công cụ và nguồn lực',items:[
    {id:'privacy',ic:'fa-user-lock',title:'Kiểm tra quyền riêng tư'},
    {id:'audience',ic:'fa-globe',title:'Cài đặt đối tượng mặc định'}
  ]},
  {sec:'Tùy chọn',items:[
    {id:'notifs',ic:'fa-bell',title:'Chuông & Thông báo'},
    {id:'lang',ic:'fa-language',title:'Ngôn ngữ và khu vực'},
    {id:'dark',ic:'fa-moon',title:'Chế độ tối & Thu gọn'}
  ]},
  {sec:'Đối tượng và chế độ hiển thị',items:[
    {id:'profileInfo',ic:'fa-id-card',title:'Thông tin trên trang cá nhân'},
    {id:'blocking',ic:'fa-ban',title:'Chặn'}
  ]},
  {sec:'Hoạt động của bạn',items:[
    {id:'activity',ic:'fa-list-ul',title:'Nhật ký hoạt động'},
    {id:'report',ic:'fa-exclamation-circle',title:'Báo cáo sự cố / Gửi phản hồi'}
  ]}
];
let settingsMobDetail=false;
function syncSettingsMobileLayout(){
  const aside=$('settingsAside'), right=$('settingsRightBody');
  if(!aside||!right)return;
  if(innerWidth<768){
    aside.classList.toggle('hidden',settingsMobDetail);
    right.classList.toggle('hidden',!settingsMobDetail);
  }else{
    aside.classList.remove('hidden');
    right.classList.remove('hidden');
  }
}
function backToSettingsMenu(){
  settingsMobDetail=false;
  syncSettingsMobileLayout();
  window.scrollTo({top:0,behavior:'smooth'});
}
window.addEventListener('resize',()=>{
  if(viewMode==='settings') syncSettingsMobileLayout();
  if(viewMode==='groups'&&$('groupsAside')) $('groupsAside').classList.toggle('hidden',innerWidth<768&&!!activeCommunityId);
});

function openSettingsPage(sec='main'){
  hideAllViews(); viewMode='settings'; curSettingSection=sec;
  settingsMobDetail=sec!=='main';
  $('settingsLayout').classList.remove('hidden');
  moveRail(8); setRoute('/settings/');
  syncSettingsMobileLayout();
  filterSettingsSidebar(); renderSettingsBody();
  window.scrollTo({top:0,behavior:'smooth'});
}
function filterSettingsSidebar(){
  const wrap=$('settingsNavList'), kw=($('settingsSearchInp')?.value||'').trim().toLowerCase();
  wrap.replaceChildren();
  SETTINGS_MENU.forEach(group=>{
    const matched=group.items.filter(it=>!kw||it.title.toLowerCase().includes(kw));
    if(!matched.length)return;
    wrap.append(el('div','text-xs font-extrabold text-gray-400 pt-3 pb-1 px-2',group.sec));
    matched.forEach(it=>{
      const on=curSettingSection===it.id;
      const b=el('button',`w-full flex items-center justify-between gap-3 px-2.5 py-2.5 rounded-xl text-left text-xs sm:text-sm font-semibold ${on&&innerWidth>=768?'bg-blue-600/20 text-blue-400':'hover:bg-white/5 text-gray-200'}`);
      b.type='button';
      const l=el('div','flex items-center gap-3 min-w-0'); l.append(el('i',`fas ${it.ic} w-5 text-center text-gray-400`),el('span','truncate',it.title));
      b.append(l,el('i','fas fa-chevron-right text-[11px] text-gray-500 md:hidden'));
      b.onclick=()=>{
        if(it.id==='report')openReportModal();
        else if(it.id==='profileInfo')openProfileModal();
        else{
          curSettingSection=it.id; settingsMobDetail=true;
          syncSettingsMobileLayout(); filterSettingsSidebar(); renderSettingsBody();
          window.scrollTo({top:0,behavior:'smooth'});
        }
      };
      wrap.append(b);
    });
  });
}
function renderSettingsBody(){
  const body=$('settingsRightBody'); body.replaceChildren();
  const secTitles={main:'Cài đặt chung',privacy:'Kiểm tra quyền riêng tư',audience:'Cài đặt đối tượng mặc định',notifs:'Thông báo & Chuông',lang:'Ngôn ngữ và khu vực',dark:'Màn hình và trợ năng',blocking:'Danh sách chặn',activity:'Nhật ký hoạt động'};
  const mobHdr=el('div','md:hidden flex items-center gap-3 pb-1');
  const bk=el('button','w-9 h-9 rounded-full bg-[#242526] hover:bg-white/10 flex items-center justify-center text-sm shrink-0');
  bk.type='button'; bk.innerHTML='<i class="fas fa-chevron-left"></i>';
  bk.onclick=backToSettingsMenu;
  mobHdr.append(bk,el('h2','font-extrabold text-xl truncate',secTitles[curSettingSection]||'Cài đặt'));
  body.append(mobHdr);
  if(curSettingSection==='main'||curSettingSection==='privacy'){
    const top=el('div','glass-card p-4 sm:p-5 space-y-4');
    top.append(el('h3','font-extrabold text-base','Cài đặt được truy cập nhiều nhất'));
    const cards=el('div','grid grid-cols-1 sm:grid-cols-3 gap-3');
    const mkCard=(ic,col,t,d,fn)=>{
      const c=el('button','p-4 rounded-2xl bg-[#242526] hover:bg-white/10 border border-white/10 text-left space-y-2 transition'); c.type='button';
      const iconBox=el('div',`w-11 h-11 rounded-full ${col} flex items-center justify-center text-xl`);
      iconBox.append(el('i',`fas ${ic}`));
      c.append(iconBox,el('div','font-bold text-sm',t),el('div','text-[11px] text-gray-400 leading-snug',d));
      c.onclick=fn; return c;
    };
    cards.append(
      mkCard('fa-user-slash','bg-amber-500/20 text-amber-400','Chặn','Xem lại những người bạn đã chặn hoặc bỏ chặn.',()=>{curSettingSection='blocking';filterSettingsSidebar();renderSettingsBody();}),
      mkCard('fa-pen-alt','bg-orange-500/20 text-orange-400','Nhật ký hoạt động','Xem và quản lý bài viết, tin đã đăng trên S-Chat.',()=>{curSettingSection='activity';filterSettingsSidebar();renderSettingsBody();}),
      mkCard('fa-lightbulb','bg-yellow-500/20 text-yellow-300','Chế độ tối','Bật/tắt giao diện tối hoặc chế độ thu gọn.',()=>{curSettingSection='dark';filterSettingsSidebar();renderSettingsBody();})
    );
    top.append(cards); body.append(top);
  }
  if(curSettingSection==='blocking'){
    const card=el('div','glass-card p-4 sm:p-5 space-y-3');
    card.append(el('h3','font-extrabold text-base','Quản lý danh sách chặn'),el('p','text-xs text-gray-400','Người bị chặn sẽ không thể xem bài viết hoặc nhắn tin cho bạn.'));
    const blocked=Object.keys(users[me.uid]?.blocked||{});
    if(!blocked.length) card.append(el('div','text-xs text-gray-400 py-6 text-center bg-[#242526] rounded-xl','Bạn chưa chặn ai.'));
    else blocked.forEach(uid=>{
      const r=el('div','flex items-center justify-between p-2.5 rounded-xl bg-[#242526]');
      const l=el('div','flex items-center gap-2.5'); l.append(makeAvatar(uid,'w-9 h-9 text-xs'),el('span','text-sm font-bold',users[uid]?.name||'Người dùng'));
      const ub=el('button','px-3 py-1.5 rounded-lg bg-white/10 hover:bg-emerald-600 text-xs font-bold','Bỏ chặn');
      ub.onclick=async()=>{ await toggleBlock(uid); renderSettingsBody(); };
      r.append(l,ub); card.append(r);
    });
    body.append(card);
  }else if(curSettingSection==='activity'){
    const card=el('div','glass-card p-4 sm:p-5 space-y-3');
    card.append(el('h3','font-extrabold text-base','Nhật ký hoạt động của bạn'));
    const mine=Object.entries(posts).reverse().filter(([,p])=>p.uid===me.uid).slice(0,20);
    if(!mine.length) card.append(el('div','text-xs text-gray-400 py-6 text-center','Chưa có hoạt động nào.'));
    else mine.forEach(([pid,p])=>{
      const r=el('div','flex items-center justify-between gap-2 p-2.5 rounded-xl bg-[#242526] cursor-pointer hover:bg-white/10');
      r.onclick=()=>openSinglePost(pid,me.uid);
      r.append(el('div','text-xs truncate',`📝 Bạn đã đăng: "${p.text||(p.img?'[Ảnh]':'Bài viết')}"`),el('span','text-[11px] text-gray-400 shrink-0',fmtTime(p.at)));
      card.append(r);
    });
    body.append(card);
  }else if(curSettingSection==='dark'){
    const card=el('div','glass-card p-4 sm:p-5 space-y-3');
    card.append(el('h3','font-extrabold text-base','Màn hình và trợ năng'));
    const curCmp=localStorage.getItem('compactMode')==='1';
    const box=el('div','space-y-1.5 text-sm');
    box.innerHTML=`
      <div class="font-bold text-xs text-gray-400 uppercase">Chế độ tối</div>
      <label class="acc-rad-row"><span>Tắt (Giao diện sáng)</span><input type="radio" name="stTheme" ${theme==='light'?'checked':''} onchange="setThemeMode('light')"></label>
      <label class="acc-rad-row"><span>Bật (Giao diện tối)</span><input type="radio" name="stTheme" ${theme==='dark'?'checked':''} onchange="setThemeMode('dark')"></label>
      <label class="acc-rad-row"><span>Tự động theo hệ thống</span><input type="radio" name="stTheme" ${theme==='auto'?'checked':''} onchange="setThemeMode('auto')"></label>
      <div class="font-bold text-xs text-gray-400 uppercase pt-2">Chế độ Thu gọn</div>
      <label class="acc-rad-row"><span>Tắt</span><input type="radio" name="stCmp" ${!curCmp?'checked':''} onchange="setCompactMode(false)"></label>
      <label class="acc-rad-row"><span>Bật (Hiển thị nhiều nội dung hơn)</span><input type="radio" name="stCmp" ${curCmp?'checked':''} onchange="setCompactMode(true)"></label>`;
    card.append(box);
    body.append(card);
  }else if(curSettingSection==='audience'||curSettingSection==='privacy'){
    const card=el('div','glass-card p-4 sm:p-5 space-y-3');
    card.append(el('h3','font-extrabold text-base','Đối tượng mặc định khi đăng bài'));
    const def=localStorage.getItem('defaultPostPrivacy')||'public';
    [['public','🌐 Công khai'],['friends','👥 Bạn bè'],['onlyme','🔒 Chỉ mình tôi']].forEach(([v,lbl])=>{
      const r=el('label','acc-rad-row text-sm');
      r.innerHTML=`<span>${lbl}</span><input type="radio" name="defPriv" value="${v}" ${def===v?'checked':''}>`;
      r.querySelector('input').onchange=()=>{ localStorage.setItem('defaultPostPrivacy',v); if($('postPrivacySelect')){$('postPrivacySelect').value=v;$('postPrivacySelect')._syncUI?.();} showToast('Đã lưu đối tượng mặc định','emerald'); };
      card.append(r);
    });
    body.append(card);
  }else if(curSettingSection==='notifs'){
    const card=el('div','glass-card p-4 sm:p-5 space-y-4');
    card.append(el('h3','font-extrabold text-base','Chuông & Thông báo'));
    const perm=('Notification' in window)?Notification.permission:'unsupported';
    const permRow=el('div','p-3 rounded-xl bg-[#242526] flex items-center justify-between gap-3 text-xs sm:text-sm');
    permRow.append(el('span','',`Thông báo trình duyệt: ${perm==='granted'?'✅ Đã bật':(perm==='denied'?'❌ Đang bị chặn':'⚠️ Chưa cấp quyền')}`));
    if(perm!=='granted'&&perm!=='unsupported'){
      const b=el('button','px-3 py-1.5 rounded-lg bg-blue-600 text-white font-bold text-xs','Bật ngay'); b.onclick=()=>enableBrowserNotifs().then(renderSettingsBody); permRow.append(b);
    }
    const defRt=RINGTONES.find(r=>r.id===defaultRingtone)||RINGTONES[0];
    const defRow=el('div','p-3 rounded-xl bg-[#242526] flex items-center justify-between gap-3 text-xs sm:text-sm');
    defRow.append(el('span','',`Nhạc chuông mặc định: ${defRt.name}`),(()=>{const b=el('button','px-3 py-1.5 rounded-lg bg-white/10 hover:bg-blue-600 font-bold text-xs','Đổi chuông');b.onclick=()=>openRingtoneModal(null);return b;})());
    card.append(permRow,defRow,el('div','text-xs font-bold text-gray-400 pt-1','Nhạc chuông riêng cho người quan trọng'));
    const peers=Object.keys(users).filter(u=>u!==me.uid&&!isBlocked(u));
    peers.forEach(uid=>{
      const rtId=getRingtoneFor(uid), rt=RINGTONES.find(r=>r.id===rtId)||RINGTONES[0], isCustom=rtId!==defaultRingtone;
      const r=el('div','flex items-center justify-between gap-2 p-2.5 rounded-xl bg-[#242526]');
      const l=el('div','flex items-center gap-2.5 min-w-0'); l.append(makeAvatar(uid,'w-9 h-9 text-xs'),(()=>{const d=el('div','min-w-0');d.append(el('div','text-xs sm:text-sm font-bold truncate',users[uid].name||'Người dùng'),el('div',`text-[11px] ${isCustom?'text-blue-400 font-semibold':'text-gray-400'}`,rt.name+(isCustom?' (Riêng)':'')));return d;})());
      const btn=el('button','px-3 py-1.5 rounded-lg bg-white/10 hover:bg-blue-600 text-xs font-bold shrink-0','Đổi chuông'); btn.onclick=()=>openRingtoneModal(uid);
      r.append(l,btn); card.append(r);
    });
    body.append(card);
  }else if(curSettingSection==='lang'){
    const card=el('div','glass-card p-4 sm:p-5 space-y-2');
    card.append(el('h3','font-extrabold text-base','Ngôn ngữ và khu vực'),(()=>{const d=el('div','p-3 rounded-xl bg-[#242526] text-sm flex items-center justify-between'); d.innerHTML='<span>Ngôn ngữ hiển thị</span><b class="text-blue-400">Tiếng Việt</b>'; return d;})());
    body.append(card);
  }
}

/* REPORT / FEEDBACK -> phicao2kk@gmail.com */
const ADMIN_EMAIL='phicao2kk@gmail.com';
const FORMSUBMIT_TARGET='d27810930be6174610bf3397ee68cf9a';

let repDiag=true, repFiles=[], repCapTimer=0;
function showRepStep(n){
  clearTimeout(repCapTimer);
  ['repStep1','repStep2','repStep3'].forEach((id,i)=>$(id)?.classList.toggle('hidden',i+1!==n));
}
function openReportModal(){
  repDiag=true; repFiles=[]; if($('repDetailTxt'))$('repDetailTxt').value=''; $('repThumbs')?.replaceChildren();
  showRepStep(1); $('reportModal')?.classList.remove('hidden');
}
function loadHtml2Canvas(){
  if(window.html2canvas) return Promise.resolve(window.html2canvas);
  return new Promise((res,rej)=>{
    const s=document.createElement('script');
    s.src='https://cdnjs.cloudflare.com/ajax/libs/html2canvas/1.4.1/html2canvas.min.js';
    s.onload=()=>res(window.html2canvas); s.onerror=rej;
    document.head.append(s);
  });
}
async function takeRealScreenshot(){
  try{
    const h2c=await loadHtml2Canvas();
    const bg=getComputedStyle(document.body).backgroundColor||'#0F1012';
    const canvas=await h2c(document.body,{
      useCORS:true, allowTaint:false, logging:false, scale:Math.min(1,devicePixelRatio||1), backgroundColor:bg,
      ignoreElements:n=>n.id==='reportModal'||n.id==='reportDiscardModal'||n.id==='toast'
    });
    const blob=await new Promise(r=>canvas.toBlob(r,'image/jpeg',0.8));
    if(!blob) return false;
    const file=new File([blob],`screenshot-${Date.now()}.jpg`,{type:'image/jpeg'});
    repFiles.push({file,url:URL.createObjectURL(blob)});
    renderRepThumbs();
    return true;
  }catch(e){
    console.warn('Screenshot failed:',e);
    return false;
  }
}
async function startReportCapture(withDiag){
  repDiag=withDiag; showRepStep(2);
  const bar=$('repCapBar'); if(bar){ bar.style.width='0%'; setTimeout(()=>bar.style.width='92%',30); }
  const minWait=new Promise(r=>setTimeout(r,800));
  if(withDiag) await Promise.all([takeRealScreenshot(),minWait]);
  else await minWait;
  if(!$('reportModal').classList.contains('hidden')){ showRepStep(3); $('repDetailTxt')?.focus(); }
}
function renderRepThumbs(){
  const wrap=$('repThumbs'); if(!wrap)return; wrap.replaceChildren();
  repFiles.forEach((item,idx)=>{
    const box=el('div','relative w-20 h-20 rounded-xl overflow-hidden border border-white/15 bg-black');
    const im=el('img','w-full h-full object-cover'); im.src=item.url;
    im.onclick=()=>openLightbox(item.url);
    const x=el('button','absolute top-1 right-1 w-5 h-5 rounded-full bg-black/80 text-white text-[10px] flex items-center justify-center','✕');
    x.type='button'; x.onclick=()=>{ repFiles.splice(idx,1); renderRepThumbs(); };
    box.append(im,x); wrap.append(box);
  });
}
async function captureStateNote(){
  showToast('Đang chụp ảnh màn hình...','blue');
  const ok=await takeRealScreenshot();
  if(ok) showToast('Đã chụp ảnh màn hình!','emerald');
  else showToast('Không thể chụp tự động — hãy dùng nút Thêm ảnh hoặc Ctrl+V','amber');
}
if($('repImgFile')) $('repImgFile').onchange=e=>{
  const f=e.target.files[0]; if(!f)return;
  repFiles.push({file:f,url:URL.createObjectURL(f)});
  renderRepThumbs(); e.target.value='';
};
if($('repDetailTxt')) $('repDetailTxt').addEventListener('paste',e=>{
  const item=[...(e.clipboardData?.items||[])].find(i=>i.type.startsWith('image/'));
  if(!item)return;
  const f=item.getAsFile(); if(!f)return;
  repFiles.push({file:f,url:URL.createObjectURL(f)}); renderRepThumbs();
});
function attemptCloseReport(){
  if(($('repDetailTxt')?.value||'').trim()||repFiles.length) $('reportDiscardModal')?.classList.remove('hidden');
  else $('reportModal')?.classList.add('hidden');
}
function forceCloseReport(){
  $('reportDiscardModal')?.classList.add('hidden');
  $('reportModal')?.classList.add('hidden');
}

function sendFeedbackIframeForm(fields,fileObj){
  let fr=$('repHiddenFrame');
  if(!fr){ fr=document.createElement('iframe'); fr.name='repHiddenFrame'; fr.id='repHiddenFrame'; fr.className='hidden'; document.body.append(fr); }
  const f=document.createElement('form');
  f.method='POST'; f.action=`https://formsubmit.co/${FORMSUBMIT_TARGET}`; f.target='repHiddenFrame';
  f.enctype='multipart/form-data'; f.className='hidden';
  Object.entries(fields).forEach(([k,v])=>{
    const inp=document.createElement('input'); inp.type='hidden'; inp.name=k; inp.value=v; f.append(inp);
  });
  if(fileObj){
    const fi=document.createElement('input'); fi.type='file'; fi.name='attachment';
    const dt=new DataTransfer(); dt.items.add(fileObj); fi.files=dt.files;
    f.append(fi);
  }
  document.body.append(f); f.submit(); setTimeout(()=>f.remove(),4000);
}

if($('repStep3')) $('repStep3').onsubmit=async e=>{
  e.preventDefault();
  const detail=($('repDetailTxt')?.value||'').trim();
  if(!detail) return showToast('Vui lòng nhập chi tiết phản hồi trước khi gửi','red');
  const btn=$('repSubmitBtn'); if(btn){ btn.disabled=true; btn.textContent='Đang gửi...'; }
  const senderName=users[me?.uid]?.name||me?.displayName||'User';
  const senderMail=me?.email||'no-reply@schat.app';
  const diagInfo=repDiag?`View: ${viewMode} | Theme: ${theme} | Screen: ${innerWidth}x${innerHeight} | URL: ${location.href}`:'No diagnostic data';
  let repImg='';
  if(repFiles[0]?.file){ try{ repImg=await compressImage(repFiles[0].file,900,.72); }catch(_){} }

  if(me) root.child(`users/${me.uid}/feedbackReports`).push({name:senderName,email:senderMail,detail,diag:diagInfo,img:repImg||null,at:TS}).catch(()=>{});

  try{
    if(location.protocol!=='file:'){
      const r=await fetch('/api/report',{
        method:'POST',
        headers:{'Content-Type':'application/json','Accept':'application/json'},
        body:JSON.stringify({
          subject:`[S-Chat Social] Phản hồi từ ${senderName}`,
          from_name:senderName,
          email:senderMail,
          message:`${detail}\n\n---\nNgười gửi: ${senderName} (${senderMail})\nUID: ${me?.uid||''}\n${diagInfo}\nẢnh đính kèm: ${repFiles[0]?.file?'Đã gửi kèm ở email FormSubmit':'Không có'}`
        })
      });
      const j=await r.json().catch(()=>({}));
      if(r.ok&&j.ok){
        if(repFiles[0]?.file){
          sendFeedbackIframeForm({_subject:`[S-Chat Ảnh] Từ ${senderName}`,_captcha:'false',name:senderName,email:senderMail,message:detail},repFiles[0].file);
        }
        $('reportModal')?.classList.add('hidden');
        return showToast(`Đã gửi phản hồi tức thì tới ${ADMIN_EMAIL}!`,'emerald');
      }
      throw new Error(j.message||'Web3Forms error');
    }

    const res=await fetch(`https://formsubmit.co/ajax/${FORMSUBMIT_TARGET}`,{
      method:'POST',
      headers:{'Content-Type':'application/json','Accept':'application/json'},
      body:JSON.stringify({
        name:senderName,
        email:senderMail,
        _subject:`[S-Chat Social] Feedback from ${senderName}`,
        _captcha:'false',
        message:detail,
        diagnostic:diagInfo
      })
    });
    const data=await res.json().catch(()=>({}));
    console.log('FormSubmit:',res.status,data);

    if(data.message&&String(data.message).toLowerCase().includes('activat')){
      $('reportModal')?.classList.add('hidden');
      return showToast(`FormSubmit vừa gửi thư Activate tới ${ADMIN_EMAIL} — mở Gmail bấm Activate 1 lần!`,'amber');
    }
    if(res.ok&&(data.success==='true'||data.success===true)){
      if(repFiles[0]?.file) sendFeedbackIframeForm({_subject:`[S-Chat] Screenshot from ${senderName}`,_captcha:'false',name:senderName,email:senderMail,message:detail},repFiles[0].file);
      $('reportModal')?.classList.add('hidden');
      return showToast(`Đã gửi phản hồi thẳng về email ${ADMIN_EMAIL}!`,'emerald');
    }
    throw new Error(data.message||`HTTP ${res.status}`);
  }catch(err){
    console.error('Send email failed:',err);
    const goMail=await webConfirm(`Máy chủ FormSubmit trả lỗi (${err.message}). Bạn có muốn mở ứng dụng Email / Gmail gửi thẳng tới ${ADMIN_EMAIL} không?`,'Mở Email',false);
    if(goMail){
      const sub=encodeURIComponent(`[S-Chat Social] Phản hồi từ ${senderName}`);
      const body=encodeURIComponent(`${detail}\n\n---\nNgười gửi: ${senderName} (${senderMail})\n${diagInfo}`);
      window.open(`mailto:${ADMIN_EMAIL}?subject=${sub}&body=${body}`,'_blank');
    }
    $('reportModal')?.classList.add('hidden');
  }finally{
    if(btn){ btn.disabled=false; btn.textContent='Gửi báo cáo'; }
  }
};

document.addEventListener('keydown',e=>{
  if((e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==='b'&&me){ e.preventDefault(); openReportModal(); }
});