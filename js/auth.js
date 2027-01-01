/* AUTH */
document.querySelectorAll('.u403-f').forEach(f=>{
  const inp=f.querySelector('.u403-in'); if(!inp)return;
  const sync=()=>f.classList.toggle('is-up',f.classList.contains('is-f')||!!inp.value);
  inp.addEventListener('focus',()=>{ f.classList.add('is-f'); sync(); });
  inp.addEventListener('blur',()=>{ f.classList.remove('is-f'); sync(); });
  inp.addEventListener('input',()=>{ f.classList.remove('is-err','is-shake'); $('authErrMsg')?.classList.remove('is-on'); sync(); });
  sync();
});

function switchAuthTab(mode,btn){
  authMode=mode;
  if(mode==='register'){ openRegFlow(); return; }
  ['tabLogin','tabRegister','tabMagic'].forEach(id=>$(id).setAttribute('aria-selected','false'));
  if(btn)btn.setAttribute('aria-selected','true');
  movePill($('authPill'),btn||$('tabLogin'));
  const isMagic=mode==='magic';
  $('authForm').classList.toggle('hidden',isMagic);
  $('magicForm').classList.toggle('hidden',!isMagic);
  $('authTitle').textContent=isMagic?'Đăng nhập bằng mã 6 số':'Đăng nhập S-Chat Social';
  $('authSubtitle').textContent=isMagic?'Nhập Gmail để nhận mã OTP 6 số':'Chào mừng bạn quay lại!';
}

function togglePassVisibility(){ const i=$('authPass'), b=$('passEyeBtn'), show=i.type==='password'; i.type=show?'text':'password'; b.setAttribute('aria-pressed',String(show)); }
function toggleRegPass(id,btn){
  const i=$(id), show=i.type==='password';
  i.type=show?'text':'password';
  btn.innerHTML=show?'<i class="fas fa-eye-slash"></i>':'<i class="fas fa-eye"></i>';
}
const PW_LV=['','Yếu','Trung bình','Mạnh','Rất mạnh'];
function bindStrengthMeter(inpId,boxId,barsId,lvlId,rulesId){
  const inp=$(inpId), box=$(boxId), bars=[...($(barsId)?.children||[])], lvl=$(lvlId), rules=[...($(rulesId)?.children||[])];
  if(!inp||!box)return()=>true;
  const checks=[v=>v.length>=8, v=>/\d/.test(v), v=>/[^A-Za-z0-9\s]/.test(v)];
  const sync=()=>{
    const v=inp.value, okAll=checks.every(fn=>fn(v));
    const lv=v?Math.max(1,(v.length>=8)+/\d/.test(v)+/[^A-Za-z0-9\s]/.test(v)+(v.length>=12||(/[a-z]/.test(v)&&/[A-Z]/.test(v)))):0;
    box.setAttribute('data-lv',lv);
    bars.forEach((b,k)=>b.classList.toggle('is-on',k<lv));
    if(lvl) lvl.textContent=PW_LV[lv];
    rules.forEach((r,k)=>r.classList.toggle('is-ok',checks[k](v)));
    return okAll;
  };
  inp.addEventListener('input',sync); sync(); return sync;
}
const checkRegStrong=bindStrengthMeter('regPass','regStrengthBox','regPassBars','regPassLvl','regPassRules');
const checkMobRegStrong=bindStrengthMeter('mobRegPass','mobRegStrengthBox','mobRegPassBars','mobRegPassLvl','mobRegPassRules');
const checkFgStrong=bindStrengthMeter('fgNewPass','fgStrengthBox','fgPassBars','fgPassLvl','fgPassRules');

/* REGISTRATION DOB PICKERS & VALIDATION */
const nowYear=new Date().getFullYear();
function openCalendarDobPicker({day=14,month=8,year=nowYear-18,minYear=1920,maxYear=nowYear,onPick}){
  $('u431Modal')?.remove();
  let selD=+day||14, selM=+month||8, selY=+year||(nowYear-18);
  let viewM=selM, viewY=selY, pane='days';
  const rm=window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const WD=['CN','T2','T3','T4','T5','T6','T7'];

  const ov=el('div','fixed inset-0 z-[130] bg-black/75 backdrop-blur-sm flex items-center justify-center p-3');
  ov.id='u431Modal';
  const card=el('div','u431-c space-y-2.5');
  card.style.animation='popIn .18s var(--ux-spring)';
  card.innerHTML=`
    <div class="u431-hd">
      <div class="flex items-center gap-1.5">
        <button type="button" id="u431MonBtn" class="u431-ym-btn"></button>
        <button type="button" id="u431YrBtn" class="u431-ym-btn"></button>
      </div>
      <div class="flex items-center gap-0.5">
        <button type="button" id="u431Prev" class="u431-nav" aria-label="Tháng trước"><svg viewBox="0 0 24 24"><path d="m14.5 6-6 6 6 6"/></svg></button>
        <button type="button" id="u431Next" class="u431-nav" aria-label="Tháng sau"><svg viewBox="0 0 24 24"><path d="m9.5 6 6 6-6 6"/></svg></button>
      </div>
    </div>
    <div id="u431DaysPane">
      <div class="u431-wk">${WD.map(w=>`<span>${w}</span>`).join('')}</div>
      <div class="u431-gw"><i id="u431Sel" class="u431-sel"></i><div id="u431Grid" class="u431-g"></div></div>
    </div>
    <div id="u431YmPane" class="hidden u431-ym-grid"></div>
    <div class="pt-2 border-t border-white/10 flex items-center justify-between gap-2 text-xs">
      <span id="u431AgeLbl" class="font-bold text-gray-300"></span>
      <div class="flex gap-1.5">
        <button type="button" id="u431Cancel" class="px-3 py-1.5 rounded-lg bg-[#242526] text-gray-300 font-bold">Hủy</button>
        <button type="button" id="u431Ok" class="px-4 py-1.5 rounded-lg bg-blue-600 text-white font-bold">Xong</button>
      </div>
    </div>`;
  ov.append(card); document.body.append(ov);

  const monB=$('u431MonBtn'), yrB=$('u431YrBtn'), grid=$('u431Grid'), selEl=$('u431Sel');
  const syncAge=()=>{
    const age=calcAge(selD,selM,selY);
    $('u431AgeLbl').textContent=`${selD}/${selM}/${selY} · ${age} tuổi`;
    $('u431AgeLbl').className=`font-bold ${age<13?'text-rose-400':'text-blue-400'}`;
  };
  const moveSel=(jump)=>{
    const b=(viewY===selY&&viewM===selM)?grid.querySelector(`[data-day="${selD}"]`):null;
    selEl.classList.toggle('is-jump',!!jump);
    if(b){ selEl.style.setProperty('--sx',b.offsetLeft+'px'); selEl.style.setProperty('--sy',b.offsetTop+'px'); }
    selEl.style.setProperty('--ss',b?1:0);
    if(jump){ void selEl.offsetWidth; selEl.classList.remove('is-jump'); }
  };
  const drawDays=(dir=0)=>{
    pane='days';
    $('u431DaysPane').classList.remove('hidden'); $('u431YmPane').classList.add('hidden');
    monB.classList.remove('is-on'); yrB.classList.remove('is-on');
    monB.innerHTML=`<span>Tháng ${viewM}</span><i class="fas fa-caret-down text-[10px] opacity-70"></i>`;
    yrB.innerHTML=`<span>${viewY}</span><i class="fas fa-caret-down text-[10px] opacity-70"></i>`;
    const off=new Date(viewY,viewM-1,1).getDay(), n=new Date(viewY,viewM,0).getDate();
    let html='';
    for(let i=0;i<42;i++){
      const d=i-off+1;
      if(d<1||d>n){ html+='<span></span>'; continue; }
      const isS=(viewY===selY&&viewM===selM&&d===selD);
      html+=`<button type="button" class="u431-d" data-day="${d}" aria-selected="${isS}">${d}</button>`;
    }
    grid.innerHTML=html;
    $('u431Prev').disabled=(viewY===minYear&&viewM===1);
    $('u431Next').disabled=(viewY===maxYear&&viewM===12);
    grid.classList.remove('is-l','is-r');
    if(dir&&!rm){ void grid.offsetWidth; grid.classList.add(dir>0?'is-l':'is-r'); }
    requestAnimationFrame(()=>moveSel(true));
    syncAge();
  };
  const drawMonths=()=>{
    pane='months';
    $('u431DaysPane').classList.add('hidden'); $('u431YmPane').classList.remove('hidden');
    monB.classList.add('is-on'); yrB.classList.remove('is-on');
    const ym=$('u431YmPane'); ym.className='u431-ym-grid !grid-cols-3'; ym.replaceChildren();
    for(let m=1;m<=12;m++){
      const b=el('button',`u431-ym-it ${m===viewM?'is-cur':''}`,`Tháng ${m}`); b.type='button';
      b.onclick=()=>{ viewM=m; selM=m; selD=Math.min(selD,new Date(viewY,viewM,0).getDate()); drawDays(0); };
      ym.append(b);
    }
  };
  const drawYears=()=>{
    pane='years';
    $('u431DaysPane').classList.add('hidden'); $('u431YmPane').classList.remove('hidden');
    yrB.classList.add('is-on'); monB.classList.remove('is-on');
    const ym=$('u431YmPane'); ym.className='u431-ym-grid'; ym.replaceChildren();
    let curBtn=null;
    for(let y=maxYear;y>=minYear;y--){
      const b=el('button',`u431-ym-it ${y===viewY?'is-cur':''}`,String(y)); b.type='button';
      if(y===viewY) curBtn=b;
      b.onclick=()=>{ viewY=y; selY=y; selD=Math.min(selD,new Date(viewY,viewM,0).getDate()); drawDays(0); };
      ym.append(b);
    }
    if(curBtn) requestAnimationFrame(()=>curBtn.scrollIntoView({block:'center'}));
  };

  monB.onclick=()=>pane==='months'?drawDays(0):drawMonths();
  yrB.onclick=()=>pane==='years'?drawDays(0):drawYears();
  $('u431Prev').onclick=()=>{ if(viewM===1){ if(viewY>minYear){viewY--;viewM=12;} }else viewM--; drawDays(-1); };
  $('u431Next').onclick=()=>{ if(viewM===12){ if(viewY<maxYear){viewY++;viewM=1;} }else viewM++; drawDays(1); };
  grid.onclick=e=>{
    const b=e.target.closest('.u431-d'); if(!b)return;
    selD=+b.dataset.day; selM=viewM; selY=viewY;
    grid.querySelectorAll('.u431-d').forEach(x=>x.setAttribute('aria-selected',String(+x.dataset.day===selD)));
    moveSel(false); syncAge();
  };
  $('u431Cancel').onclick=()=>ov.remove();
  $('u431Ok').onclick=()=>{ ov.remove(); onPick&&onPick({day:selD,month:selM,year:selY}); };
  ov.onclick=e=>{ if(e.target===ov)ov.remove(); };
  drawDays(0);
}

function fillDobSelects(dayId,monthId,yearId,onChange){
  const dSel=$(dayId), mSel=$(monthId), ySel=$(yearId);
  if(!dSel||!mSel||!ySel)return;
  const syncDays=()=>{
    const cur=+(dSel.value||14), m=+(mSel.value||8), y=+(ySel.value||2000);
    const maxD=new Date(y,m,0).getDate();
    dSel.replaceChildren();
    for(let d=1;d<=maxD;d++){ const o=document.createElement('option'); o.value=d; o.textContent=d; dSel.append(o); }
    dSel.value=Math.min(cur,maxD);
    dSel._syncUI?.();
    onChange&&onChange();
  };
  mSel.replaceChildren();
  for(let m=1;m<=12;m++){ const o=document.createElement('option'); o.value=m; o.textContent='Tháng '+m; mSel.append(o); }
  ySel.replaceChildren();
  for(let y=nowYear;y>=1920;y--){ const o=document.createElement('option'); o.value=y; o.textContent=y; ySel.append(o); }
  mSel.value=8; ySel.value=nowYear-18; syncDays(); dSel.value=14;
  dSel._syncUI?.(); mSel._syncUI?.(); ySel._syncUI?.();
  mSel.onchange=syncDays; ySel.onchange=syncDays; dSel.onchange=()=>onChange&&onChange();

  const gridWrap=dSel.closest('.grid');
  if(gridWrap&&!gridWrap.previousElementSibling?.classList?.contains('dob-cal-btn')){
    gridWrap.classList.add('hidden');
    const trig=el('button','dob-cal-btn w-full flex items-center justify-between gap-2 px-3.5 py-2.5 rounded-xl bg-[var(--ux-surface-2)] border border-white/15 hover:border-blue-500 text-sm font-bold text-left');
    trig.type='button';
    const syncTrig=()=>{
      const d=+(dSel.value||14), m=+(mSel.value||8), y=+(ySel.value||(nowYear-18)), age=calcAge(d,m,y);
      trig.innerHTML=`<span class="inline-flex items-center gap-2"><i class="fas fa-calendar-alt text-blue-400"></i><span>${d} tháng ${m}, ${y}</span></span><span class="text-xs font-semibold ${age<13?'text-rose-400':'text-gray-400'}">${age} tuổi ▾</span>`;
    };
    trig.onclick=()=>openCalendarDobPicker({
      day:+dSel.value, month:+mSel.value, year:+ySel.value,
      onPick:({day,month,year})=>{
        ySel.value=year; mSel.value=month; syncDays(); dSel.value=day;
        dSel._syncUI?.(); mSel._syncUI?.(); ySel._syncUI?.();
        syncTrig(); onChange&&onChange();
      }
    });
    syncTrig();
    gridWrap.before(trig);
  }
}
function calcAge(d,m,y){
  const t=new Date(); let age=t.getFullYear()-y;
  if(t.getMonth()+1<m||(t.getMonth()+1===m&&t.getDate()<d)) age--;
  return age;
}
fillDobSelects('regDay','regMonth','regYear');
fillDobSelects('mobRegDay','mobRegMonth','mobRegYear',()=>{
  const age=calcAge(+$('mobRegDay').value,+$('mobRegMonth').value,+$('mobRegYear').value);
  $('mobRegAgeText').textContent=age+' tuổi';
  $('mobRegAgeText').className=`text-center text-sm font-bold ${age<13?'text-red-400':'text-gray-300'}`;
});

document.querySelectorAll('input[name="regGender"]').forEach(r=>r.addEventListener('change',()=>{
  $('regCustomGender').classList.toggle('hidden',r.value!=='Tùy chỉnh'||!r.checked);
}));
document.querySelectorAll('input[name="mobRegGender"]').forEach(r=>r.addEventListener('change',()=>{
  $('mobRegCustomGender').classList.toggle('hidden',r.value!=='Tùy chỉnh'||!r.checked);
}));

let mobRegStep=0;
const MOB_REG_TITLES=['Tạo tài khoản','Tên','Ngày sinh','Giới tính','Email & Mật khẩu'];
function openRegFlow(){
  if(innerWidth<900){
    $('regDesktopModal').classList.add('hidden');
    $('regMobileWizard').classList.remove('hidden');
    mobRegGo(0);
  }else{
    $('regMobileWizard').classList.add('hidden');
    $('regDesktopModal').classList.remove('hidden');
  }
}
function closeRegFlow(){
  $('regDesktopModal').classList.add('hidden');
  $('regMobileWizard').classList.add('hidden');
  switchAuthTab('login',$('tabLogin'));
}
function mobRegGo(step){
  mobRegStep=step;
  $('mobRegHeader').textContent=MOB_REG_TITLES[step]||'Tạo tài khoản';
  document.querySelectorAll('.reg-step-pane').forEach(p=>p.classList.toggle('hidden',+p.dataset.regStep!==step));
}
function mobRegBack(){
  if(mobRegStep<=0) closeRegFlow();
  else mobRegGo(mobRegStep-1);
}
function mobRegNextFromName(){
  const f=$('mobRegFirstName').value.trim(), l=$('mobRegLastName').value.trim();
  if(!f||!l) return showToast('Vui lòng nhập đầy đủ Tên và Họ','red');
  mobRegGo(2);
}
function mobRegNextFromDob(){
  const age=calcAge(+$('mobRegDay').value,+$('mobRegMonth').value,+$('mobRegYear').value);
  if(age<13) return showToast('Bạn cần đủ 13 tuổi trở lên để tạo tài khoản','red');
  mobRegGo(3);
}
function mobRegNextFromGender(){
  const picked=document.querySelector('input[name="mobRegGender"]:checked');
  if(!picked) return showToast('Vui lòng chọn giới tính','red');
  mobRegGo(4);
}

let regOtpPending=null, regOtpBox=null;
async function sendRegisterOtp(email){
  const res=await callOtpApi({action:'send',purpose:'register',email});
  regOtpPending.challenge=res.challenge;
  $('regOtpTo').textContent=email;
  $('regOtpErr').classList.add('hidden');
  $('regOtpModal').classList.remove('hidden');
  if(!regOtpBox){
    regOtpBox=createOtpBox('regOtpWrap',async code=>{
      try{
        const d=regOtpPending;
        const v=await callOtpApi({action:'verify-register',purpose:'register',email:d.email,challenge:d.challenge,code,password:d.pass,displayName:d.fullName});
        pendingName=d.fullName;
        pendingRegProfile={name:d.fullName,firstName:d.firstName,lastName:d.lastName,birthday:d.birthday,gender:d.gender,hasPassword:true,needsOnboarding:true,bio:'',avatar:''};
        await auth.signInWithCustomToken(v.customToken);
        $('regOtpModal').classList.add('hidden');
        $('regDesktopModal').classList.add('hidden');
        $('regMobileWizard').classList.add('hidden');
        showToast('Xác nhận Email thành công! Hãy hoàn tất hồ sơ của bạn','emerald');
        return true;
      }catch(err){ $('regOtpErr').textContent=err.message; $('regOtpErr').classList.remove('hidden'); return false; }
    });
  }else regOtpBox.reset();
  setTimeout(()=>regOtpBox.focus(),180);
  startResendCooldown($('regOtpResendBtn'),20);
}
if($('regOtpResendBtn')) $('regOtpResendBtn').onclick=async()=>{
  if($('regOtpResendBtn').disabled||!regOtpPending)return;
  flyPlane($('regOtpPlane'),$('regOtpResendBtn'));
  try{ await sendRegisterOtp(regOtpPending.email); showToast('Đã gửi lại mã 6 số','emerald'); }catch(err){ fail(err); }
};

async function completeRegistration({firstName,lastName,email,pass,confirm,day,month,year,gender,customGender,submitBtn}){
  if(!firstName||!lastName) return showToast('Vui lòng nhập đầy đủ Họ và Tên','red');
  if(!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return showToast('Email không hợp lệ','red');
  if(pass.length<8||!/\d/.test(pass)||!/[^A-Za-z0-9\s]/.test(pass)) return showToast('Mật khẩu cần 8+ ký tự, có ít nhất 1 số và 1 ký tự đặc biệt','red');
  if(pass!==confirm) return showToast('Mật khẩu nhập lại chưa khớp','red');
  if(calcAge(+day,+month,+year)<13) return showToast('Bạn cần đủ 13 tuổi trở lên để đăng ký','red');
  if(!gender) return showToast('Vui lòng chọn giới tính','red');

  const finalGender=gender==='Tùy chỉnh'?(customGender||'Tùy chỉnh'):gender;
  const fullName=`${lastName} ${firstName}`.trim();
  const birthday=`${day} tháng ${month}, ${year}`;
  regOtpPending={firstName,lastName,fullName,birthday,gender:finalGender,email:email.trim().toLowerCase(),pass,challenge:''};

  if(submitBtn) submitBtn.disabled=true;
  try{
    await sendRegisterOtp(regOtpPending.email);
    showToast('Đã gửi mã xác nhận 6 số tới '+email,'emerald');
  }catch(err){ fail(err); }
  finally{ if(submitBtn) submitBtn.disabled=false; }
}

$('regDesktopForm').onsubmit=e=>{
  e.preventDefault();
  const g=document.querySelector('input[name="regGender"]:checked');
  completeRegistration({
    firstName:$('regFirstName').value.trim(),
    lastName:$('regLastName').value.trim(),
    email:$('regEmail').value.trim(),
    pass:$('regPass').value,
    confirm:$('regConfirm').value,
    day:$('regDay').value,
    month:$('regMonth').value,
    year:$('regYear').value,
    gender:g?g.value:'',
    customGender:$('regCustomGender').value.trim(),
    submitBtn:$('regDesktopSubmit')
  });
};

$('mobRegFinishForm').onsubmit=e=>{
  e.preventDefault();
  const g=document.querySelector('input[name="mobRegGender"]:checked');
  completeRegistration({
    firstName:$('mobRegFirstName').value.trim(),
    lastName:$('mobRegLastName').value.trim(),
    email:$('mobRegEmail').value.trim(),
    pass:$('mobRegPass').value,
    confirm:$('mobRegConfirm').value,
    day:$('mobRegDay').value,
    month:$('mobRegMonth').value,
    year:$('mobRegYear').value,
    gender:g?g.value:'',
    customGender:$('mobRegCustomGender').value.trim(),
    submitBtn:$('mobRegSubmitBtn')
  });
};

/* #406 OTP WIDGET */
function createOtpBox(containerId, onComplete){
  const wrap=$(containerId); if(!wrap)return null;
  wrap.innerHTML='<div class="u406-wrap"><div class="u406-row" role="group"><input class="u406-master" type="tel" inputmode="numeric" pattern="[0-9]*" maxlength="6" autocomplete="one-time-code" aria-label="Mã 6 số"></div><svg class="u406-ck" viewBox="0 0 60 60"><circle cx="30" cy="30" r="30"/><path d="M18 30.5l8 8L42.5 22"/></svg></div>';
  const row=wrap.querySelector('.u406-row'), master=wrap.querySelector('.u406-master'), bs=[], gs=[];
  let busy=false, prev='';
  for(let k=0;k<6;k++){
    const b=document.createElement('div');
    b.className='u406-b'; b.style.setProperty('--i',k); b.style.setProperty('--mx',((2.5-k)*48)+'px'); b.style.setProperty('--d',Math.abs(2.5-k)*2);
    b.innerHTML='<span class="u406-g"></span>';
    row.appendChild(b); bs.push(b); gs.push(b.querySelector('.u406-g'));
  }
  const render=(codeStr, focused)=>{
    for(let j=0;j<6;j++){
      const ch=codeStr[j]||'';
      bs[j].classList.toggle('is-fill',!!ch);
      bs[j].classList.toggle('is-cur',!busy&&focused&&j===Math.min(5,codeStr.length));
      if(gs[j].textContent!==ch){
        gs[j].textContent=ch;
        if(ch){ gs[j].classList.remove('is-pop'); void gs[j].offsetWidth; gs[j].classList.add('is-pop'); }
      }
    }
  };
  const submitOtp=async code=>{
    busy=true; master.disabled=true; render(code,false); row.classList.add('is-busy');
    const ok=await onComplete(code);
    row.classList.remove('is-busy');
    if(ok){ row.classList.add('is-merge'); }
    else{
      row.classList.add('is-err'); row.classList.remove('is-shake'); void row.offsetWidth; row.classList.add('is-shake');
      setTimeout(()=>{ prev=''; master.value=''; master.disabled=false; row.classList.remove('is-err'); busy=false; master.focus({preventScroll:true}); render('',true); },650);
    }
  };
  master.addEventListener('focus',()=>render(prev,true));
  master.addEventListener('blur',()=>render(prev,false));
  master.addEventListener('input',()=>{
    if(busy)return;
    const clean=master.value.replace(/\D/g,'').slice(0,6);
    if(master.value!==clean) master.value=clean;
    if(clean===prev)return;
    prev=clean; row.classList.remove('is-err'); render(clean,true);
    if(clean.length===6){ master.blur(); submitOtp(clean); }
  });
  return {
    reset(){ busy=false; prev=''; master.value=''; master.disabled=false; row.classList.remove('is-merge','is-err','is-busy'); render('',false); },
    focus(){ master.focus({preventScroll:true}); render(prev,true); }
  };
}

function flyPlane(planeEl, fromEl){
  if(!planeEl||!fromEl||!planeEl.animate)return;
  const box=planeEl.parentElement, r=fromEl.getBoundingClientRect(), bb=box.getBoundingClientRect();
  const x=r.left+r.width/2-bb.left-bb.width/2, y=r.top+r.height/2-bb.top-bb.height/2;
  planeEl.animate([
    {opacity:0,transform:`translate(${x}px,${y}px) rotate(10deg) scale(.6)`},
    {opacity:1,transform:`translate(${x+10}px,${y-18}px) rotate(-6deg) scale(1.1)`,offset:.2},
    {opacity:1,transform:`translate(${x+70}px,${y-70}px) rotate(-18deg) scale(1)`,offset:.6},
    {opacity:0,transform:`translate(${x+140}px,${y-140}px) rotate(-30deg) scale(.55)`}
  ],{duration:900,easing:'cubic-bezier(.3,.1,.4,1)'});
}
function startResendCooldown(btn, secs=20){
  clearInterval(btn._tk); let left=secs;
  const pr=btn.querySelector('.pr'), num=btn.querySelector('em');
  btn.disabled=true; btn.classList.remove('is-ready');
  pr.style.transition='none'; pr.style.strokeDashoffset='0'; void pr.offsetWidth; pr.style.transition='';
  num.textContent=left;
  btn._tk=setInterval(()=>{
    left--; pr.style.strokeDashoffset=(62.8*(1-left/secs)).toFixed(1); num.textContent=Math.max(0,left);
    if(left<=0){ clearInterval(btn._tk); btn.disabled=false; btn.classList.add('is-ready'); }
  },1000);
}
async function callOtpApi(payload){
  const r=await fetch('/api/otp',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(payload)});
  const j=await r.json().catch(()=>({}));
  if(!r.ok) throw new Error(j.error||`Lỗi máy chủ (${r.status})`);
  return j;
}

/* #403 LOGIN */
$('authForm').onsubmit=async e=>{
  e.preventDefault();
  const mail=$('authEmail').value.trim(), pass=$('authPass').value, msg=$('authErrMsg');
  msg.classList.remove('is-on');
  if(!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(mail)){ $('fieldEmail').classList.add('is-err','is-shake'); msg.textContent='Vui lòng kiểm tra lại địa chỉ Email'; msg.classList.add('is-on'); return; }
  if(pass.length<6){ $('fieldPass').classList.add('is-err','is-shake'); msg.textContent='Mật khẩu tối thiểu 6 ký tự'; msg.classList.add('is-on'); return; }
  const btn=$('authSubmit'); btn.classList.add('is-busy');
  try{
    const cred=await auth.signInWithEmailAndPassword(mail,pass);
    const snap2fa=await root.child(`users/${cred.user.uid}/twoFA`).once('value');
    if(snap2fa.val()){
      await auth.signOut();
      btn.classList.remove('is-busy');
      switchAuthTab('magic',$('tabMagic'));
      $('magicEmail').value=mail; $('magicField').classList.add('is-up');
      await sendLoginOtp(mail);
      return showToast('Tài khoản đang bật 2FA — hãy nhập mã 6 số vừa gửi về Gmail!','amber');
    }
    btn.classList.remove('is-busy'); btn.classList.add('is-ok');
  }catch(err){
    btn.classList.remove('is-busy');
    $('fieldPass').classList.add('is-err','is-shake');
    msg.textContent='Sai email hoặc mật khẩu'; msg.classList.add('is-on');
  }
};

/* #401 GOOGLE LOGIN (FIX window.open is not a function trên Mobile / PWA) */
auth.getRedirectResult().catch(e=>{ if(e&&e.code!=='auth/popup-closed-by-user') fail(e); });
function loginWithGoogle(){
  const btn=$('googleBtn'); btn.classList.add('is-busy');
  const provider=new firebase.auth.GoogleAuthProvider();
  provider.setCustomParameters({prompt:'select_account'});
  const isMobileOrPwa=/Android|iPhone|iPad|iPod/i.test(navigator.userAgent)||window.matchMedia('(display-mode: standalone)').matches||window.navigator.standalone===true||typeof window.open!=='function';
  if(isMobileOrPwa){
    auth.signInWithRedirect(provider).catch(e=>{ btn.classList.remove('is-busy'); fail(e); });
    return;
  }
  auth.signInWithPopup(provider).then(()=>{ btn.classList.remove('is-busy'); btn.classList.add('is-ok'); }).catch(e=>{
    btn.classList.remove('is-busy');
    if(e.code==='auth/popup-blocked'||e.code==='auth/operation-not-supported-in-this-environment'||(e.message&&e.message.includes('window.open'))){
      auth.signInWithRedirect(provider).catch(fail);
    }
    else if(e.code==='auth/operation-not-allowed') showToast('Hãy bật Google Sign-in trong Firebase Console','amber');
    else if(e.code==='auth/unauthorized-domain') showToast('Hãy thêm '+location.hostname+' vào Authorized domains trong Firebase Auth','amber');
    else if(e.code!=='auth/popup-closed-by-user') fail(e);
  });
}

/* ONBOARDING CHO TẤT CẢ TÀI KHOẢN MỚI */
fillDobSelects('obDay','obMonth','obYear');
const checkObStrong=bindStrengthMeter('obPass','obStrengthBox','obPassBars','obPassLvl','obPassRules');
let obAvatarData='';

function openOnboardingModal(){
  if(!me)return;
  const u=users[me.uid]||{};
  if(!u.needsOnboarding||!$('onboardingModal').classList.contains('hidden'))return;
  const needPass=!u.hasPassword;
  const needBasic=!u.birthday||!u.gender||needPass;
  obAvatarData=u.avatar||me.photoURL||'';

  if(needBasic){
    $('obStepBadge').textContent='Bước 1 / 2 · Thông tin tài khoản';
    $('obTitle').textContent='Bổ sung thông tin & Mật khẩu';
    $('obSub').textContent=needPass
      ?'Vì bạn đăng nhập lần đầu, hãy điền đủ thông tin & tạo mật khẩu cho lần sau.'
      :'Hãy bổ sung đầy đủ thông tin tài khoản của bạn.';
    const rawName=(u.name&&u.name!=='Người dùng')?u.name:(me.displayName||'');
    const parts=rawName.trim().split(/\s+/).filter(Boolean);
    $('obLastName').value=u.lastName||(parts.length>1?parts[0]:'');
    $('obFirstName').value=u.firstName||(parts.length>1?parts.slice(1).join(' '):(parts[0]||''));
    document.querySelectorAll('input[name="obGender"]').forEach(r=>r.checked=(r.value===u.gender));
    $('obStrengthBox').classList.toggle('hidden',!needPass);
    $('obConfirm').classList.toggle('hidden',!needPass);
    $('obBasicForm').classList.remove('hidden');
    $('obProfileForm').classList.add('hidden');
  }else{
    showOnboardingStep2();
  }
  $('onboardingModal').classList.remove('hidden');
}
function showOnboardingStep2(){
  const u=users[me.uid]||{};
  $('obStepBadge').textContent='Bước cuối · Thu thập hồ sơ';
  $('obTitle').textContent='Hoàn thiện trang cá nhân';
  $('obSub').textContent='Thêm ảnh đại diện, địa chỉ, trường học và quê quán của bạn.';
  $('obBasicForm').classList.add('hidden');
  $('obProfileForm').classList.remove('hidden');
  obAvatarData=u.avatar||me.photoURL||'';
  if(safeImg(obAvatarData)){
    const im=el('img','w-full h-full object-cover'); im.src=obAvatarData; $('obAvPreview').replaceChildren(im);
  }else $('obAvPreview').textContent=(u.name||'U').charAt(0).toUpperCase();
  bindSelectWithCustom($('obAddress'),$('obAddressCustom'),VN_PROVINCES,u.address||'','-- Chọn tỉnh / thành phố --');
  bindSelectWithCustom($('obSchoolSel'),$('obSchool'),SCHOOL_PRESETS,u.school||'','-- Chọn trình độ / trường --');
  bindSelectWithCustom($('obHometown'),$('obHometownCustom'),VN_PROVINCES,u.hometown||'','-- Chọn quê quán --');
}
if($('obAvFile')) $('obAvFile').onchange=e=>{
  const f=e.target.files[0]; if(!f)return; e.target.value='';
  openAvatarCropModal(f,dataUrl=>{
    obAvatarData=dataUrl;
    const im=el('img','w-full h-full object-cover'); im.src=dataUrl;
    $('obAvPreview').replaceChildren(im);
  });
};
if($('obBasicForm')) $('obBasicForm').onsubmit=async e=>{
  e.preventDefault();
  const u=users[me.uid]||{}, needPass=!u.hasPassword;
  const fn=$('obFirstName').value.trim(), ln=$('obLastName').value.trim(), pw=$('obPass').value, cf=$('obConfirm').value;
  const g=document.querySelector('input[name="obGender"]:checked');
  const d=$('obDay').value, m=$('obMonth').value, y=$('obYear').value;
  if(!fn||!ln) return showToast('Vui lòng nhập đầy đủ Họ và Tên','red');
  if(calcAge(+d,+m,+y)<13) return showToast('Bạn cần đủ 13 tuổi trở lên','red');
  if(!g) return showToast('Vui lòng chọn giới tính','red');
  if(needPass){
    if(!checkObStrong()) return showToast('Mật khẩu cần 8+ ký tự, có số và ký tự đặc biệt','red');
    if(pw!==cf) return showToast('Mật khẩu nhập lại chưa khớp','red');
  }
  $('obBasicNextBtn').disabled=true;
  try{
    const fullName=`${ln} ${fn}`.trim(), email=me.email||u.email||loginOtpState.email;
    if(needPass&&email){
      try{
        const cred=firebase.auth.EmailAuthProvider.credential(email,pw);
        await me.linkWithCredential(cred);
      }catch(err){
        if(err.code==='auth/provider-already-linked'||err.code==='auth/credential-already-in-use'||err.code==='auth/email-already-in-use'){
          await me.updatePassword(pw).catch(()=>{});
        }
      }
    }
    await me.updateProfile({displayName:fullName}).catch(()=>{});
    await root.child('users/'+me.uid).update({name:fullName,firstName:fn,lastName:ln,birthday:`${d} tháng ${m}, ${y}`,gender:g.value,hasPassword:true});
    showOnboardingStep2();
  }catch(err){ fail(err); }
  $('obBasicNextBtn').disabled=false;
};
if($('obProfileForm')) $('obProfileForm').onsubmit=async e=>{
  e.preventDefault();
  const addr=readSelectOrCustom($('obAddress'),$('obAddressCustom')), sch=readSelectOrCustom($('obSchoolSel'),$('obSchool')), home=readSelectOrCustom($('obHometown'),$('obHometownCustom'));
  if(!addr||!sch||!home) return showToast('Vui lòng điền Địa chỉ, Trường học và Quê quán','red');
  $('obFinishBtn').disabled=true;
  try{
    await root.child('users/'+me.uid).update({
      avatar:obAvatarData||'',
      address:addr,
      school:sch,
      hometown:home,
      needsOnboarding:null,
      profileCompleted:true
    });
    closeModal('onboardingModal');
    goHome('all');
    if (typeof checkJoinChatLink === 'function') checkJoinChatLink();
    showToast('🎉 Chào mừng bạn đến với S-Chat Social!','emerald');
    if(typeof showInitialNotifModal==='function') setTimeout(showInitialNotifModal,500);
  }catch(err){ fail(err); }
  $('obFinishBtn').disabled=false;
};

/* MÃ EMAIL 6 SỐ ĐĂNG NHẬP */
let loginOtpState={email:'',challenge:''}, loginOtpBox=null;
async function sendLoginOtp(email){
  const res=await callOtpApi({action:'send',purpose:'login',email});
  loginOtpState={email,challenge:res.challenge};
  $('magicEnvTo').textContent=email;
  $('magicStepSend').classList.add('hidden');
  $('magicStepOtp').classList.remove('hidden');
  $('magicForm').classList.add('is-sent');
  $('magicOtpErr').classList.add('hidden');
  if(!loginOtpBox){
    loginOtpBox=createOtpBox('magicOtpWrap',async code=>{
      try{
        const v=await callOtpApi({action:'verify-login',purpose:'login',email:loginOtpState.email,challenge:loginOtpState.challenge,code});
        pendingName=loginOtpState.email.split('@')[0];
        if(v.isNewUser){
          pendingRegProfile={name:pendingName,email:loginOtpState.email,needsOnboarding:true,bio:'',avatar:''};
        }
        await auth.signInWithCustomToken(v.customToken);
        showToast(v.isNewUser?'Xác nhận Email thành công! Hãy hoàn tất hồ sơ của bạn':'Đăng nhập thành công!','emerald');
        return true;
      }catch(err){ $('magicOtpErr').textContent=err.message; $('magicOtpErr').classList.remove('hidden'); return false; }
    });
  }else loginOtpBox.reset();
  setTimeout(()=>loginOtpBox.focus(),180);
  startResendCooldown($('magicResendBtn'),20);
}
$('magicStepSend').onsubmit=async e=>{
  e.preventDefault(); const email=$('magicEmail').value.trim();
  if(!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return $('magicField').classList.add('is-err','is-shake');
  $('magicSendBtn').disabled=true; flyPlane($('magicPlane'),$('magicSendBtn'));
  try{ await sendLoginOtp(email); showToast('Đã gửi mã 6 số tới '+email,'emerald'); }catch(err){ fail(err); }
  $('magicSendBtn').disabled=false;
};
$('magicResendBtn').onclick=async()=>{
  if($('magicResendBtn').disabled)return;
  flyPlane($('magicPlane'),$('magicResendBtn'));
  try{ await sendLoginOtp(loginOtpState.email); showToast('Đã gửi lại mã 6 số','emerald'); }catch(err){ fail(err); }
};
$('magicChgBtn').onclick=()=>{
  clearInterval($('magicResendBtn')._tk);
  $('magicForm').classList.remove('is-sent');
  $('magicStepOtp').classList.add('hidden'); $('magicStepSend').classList.remove('hidden');
};

/* QUÊN MẬT KHẨU: MÃ 6 SỐ -> TẠO MK MỚI */
let fgState={email:'',challenge:'',code:''}, fgOtpBox=null;
function openForgotModal(){
  $('fgStage1').classList.remove('hidden'); $('fgStage2').classList.add('hidden'); $('fgStage3').classList.add('hidden');
  $('fgStage2').parentElement.classList.remove('is-sent');
  $('fgEmail').value=$('authEmail').value.trim();
  $('fgEmailField').classList.toggle('is-up',!!$('fgEmail').value);
  $('forgotModal').classList.remove('hidden');
}
async function sendResetOtp(email){
  const res=await callOtpApi({action:'send',purpose:'reset',email});
  fgState={email,challenge:res.challenge,code:''};
  $('fgEnvTo').textContent=email;
  $('fgStage1').classList.add('hidden'); $('fgStage2').classList.remove('hidden');
  $('fgStage2').parentElement.classList.add('is-sent');
  $('fgOtpErr').classList.add('hidden');
  if(!fgOtpBox){
    fgOtpBox=createOtpBox('fgOtpWrap',async code=>{
      try{
        await callOtpApi({action:'verify-otp',purpose:'reset',email:fgState.email,challenge:fgState.challenge,code});
        fgState.code=code;
        setTimeout(()=>{ $('fgStage2').classList.add('hidden'); $('fgStage3').classList.remove('hidden'); $('fgNewPass').focus(); },900);
        return true;
      }catch(err){ $('fgOtpErr').textContent=err.message; $('fgOtpErr').classList.remove('hidden'); return false; }
    });
  }else fgOtpBox.reset();
  setTimeout(()=>fgOtpBox.focus(),180);
  startResendCooldown($('fgResendBtn'),20);
}
$('fgStage1').onsubmit=async e=>{
  e.preventDefault(); const email=$('fgEmail').value.trim();
  if(!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return $('fgEmailField').classList.add('is-err','is-shake');
  $('fgSendBtn').disabled=true; flyPlane($('fgPlane'),$('fgSendBtn'));
  try{ await sendResetOtp(email); showToast('Đã gửi mã khôi phục 6 số tới '+email,'emerald'); }catch(err){ fail(err); }
  $('fgSendBtn').disabled=false;
};
$('fgResendBtn').onclick=async()=>{
  if($('fgResendBtn').disabled)return; flyPlane($('fgPlane'),$('fgResendBtn'));
  try{ await sendResetOtp(fgState.email); showToast('Đã gửi lại mã 6 số','emerald'); }catch(err){ fail(err); }
};
$('fgChgBtn').onclick=()=>{
  clearInterval($('fgResendBtn')._tk);
  $('fgStage2').parentElement.classList.remove('is-sent');
  $('fgStage2').classList.add('hidden'); $('fgStage1').classList.remove('hidden');
};
$('fgStage3').onsubmit=async e=>{
  e.preventDefault();
  const np=$('fgNewPass').value, cf=$('fgConfirmPass').value;
  if(!checkFgStrong()) return showToast('Mật khẩu mới cần 8+ ký tự, có số và ký tự đặc biệt','red');
  if(np!==cf) return showToast('Mật khẩu nhập lại chưa khớp','red');
  $('fgSaveBtn').disabled=true;
  try{
    const res=await callOtpApi({action:'verify-reset',purpose:'reset',email:fgState.email,challenge:fgState.challenge,code:fgState.code,newPassword:np});
    closeModal('forgotModal');
    if(res.customToken) await auth.signInWithCustomToken(res.customToken);
    showToast('Đã đổi mật khẩu mới & đăng nhập thành công!','emerald');
  }catch(err){ fail(err); }
  $('fgSaveBtn').disabled=false;
};
async function initPendingJoinInvite() {
  const sp = new URLSearchParams(location.search);
  let gid = sp.get('joinchat');
  if (gid) {
    localStorage.setItem('pendingJoinChat', JSON.stringify({ gid, at: Date.now() }));
  } else {
    try {
      const saved = JSON.parse(localStorage.getItem('pendingJoinChat') || 'null');
      if (saved && saved.gid && Date.now() - saved.at < 30 * 60 * 1000) gid = saved.gid;
    } catch (_) {}
  }
  if (!gid) return;

  let info = null;
  try {
    const r = await fetch(`/api/joinchat?info=1&gid=${encodeURIComponent(gid)}`);
    if (r.ok) info = await r.json();
  } catch (_) {}
  if (!info || !info.ok) {
    try {
      const snap = await root.child('groups/' + gid).once('value');
      if (snap.exists()) {
        const g = snap.val();
        info = {
          ok: true, id: gid, name: g.name || 'Nhóm chat',
          memberCount: Object.keys(g.members || {}).length,
          requireApproval: !!g.requireApproval,
          avatar: safeImg(g.avatar)
        };
      }
    } catch (_) {}
  }
  if (!info || !info.ok) return;

  const card = $('authInviteCard'), note = $('authPanelInviteNote');
  if (card) {
    const avHtml = info.avatar
      ? `<img src="${info.avatar}" class="w-14 h-14 rounded-full object-cover border-2 border-white/40 shrink-0">`
      : `<div class="w-14 h-14 rounded-full bg-blue-500 border-2 border-white/40 flex items-center justify-center text-xl font-extrabold text-white shrink-0">${(info.name || 'G').charAt(0).toUpperCase()}</div>`;
    card.innerHTML = `
      <div class="text-[11px] font-bold uppercase tracking-wider text-sky-200">📩 Bạn đang được mời tham gia nhóm chat</div>
      <div class="flex items-center gap-3 pt-0.5">
        ${avHtml}
        <div class="min-w-0 flex-1">
          <div class="font-extrabold text-lg leading-tight truncate">${info.name}</div>
          <div class="text-xs text-white/85 mt-0.5">🔒 Nhóm chat riêng tư · ${info.memberCount} thành viên</div>
        </div>
      </div>
      <div class="text-xs text-white/90 leading-relaxed pt-1 border-t border-white/20">
        ${info.requireApproval ? '⏳ Nhóm có bật phê duyệt thành viên. ' : ''}Đăng nhập hoặc đăng ký tài khoản ở ${innerWidth >= 900 ? 'bên phải' : 'phía dưới'} để vào nhóm ngay!
      </div>`;
    card.classList.remove('hidden');
    $('qrBoxWrap')?.classList.add('hidden');
  }
  if (note) {
    note.textContent = `📩 Đăng nhập hoặc đăng ký để vào nhóm "${info.name}"`;
    note.classList.remove('hidden');
  }
  if ($('authSubtitle')) $('authSubtitle').textContent = `Đăng nhập để tham gia nhóm "${info.name}"`;
}

(function initAuth(){
  if(document.activeElement&&document.activeElement!==document.body){try{document.activeElement.blur();}catch(_){}}
  const qrUrl=`https://api.qrserver.com/v1/create-qr-code/?size=300x300&data=${encodeURIComponent(location.href)}&margin=0`;
  if($('authQrImg')) $('authQrImg').src=qrUrl;
  if($('mobileQrImg')) $('mobileQrImg').src=qrUrl;
  initPendingJoinInvite();
  const syncAuthPill=()=>{ const a=document.querySelector('#authScreen [aria-selected="true"]')||$('tabLogin'); movePill($('authPill'),a); };
  setTimeout(syncAuthPill,100);
  setTimeout(syncAuthPill,350);
  window.addEventListener('load',syncAuthPill);
  document.fonts?.ready?.then(syncAuthPill);

  // Hiệu ứng Lưới Laser + Đèn rọi & Vệt vẽ theo con trỏ chuột (tự tắt khi đã đăng nhập)
  const authEl=$('authScreen'), layer=$('u226Layer'), cv=$('u226Canvas');
  if(!authEl||!layer||!cv) return;
  const cx=cv.getContext('2d'), C=38, COL=['56,189,248','129,140,248','244,114,182'];
  const isMob=/iPhone|iPad|iPod|Android/i.test(navigator.userAgent)||innerWidth<=820;
  let W=0, H=0, B=[], trail=[], acc=0, raf=0, last=0;

  const isAuthActive=()=>!document.hidden&&!document.documentElement.classList.contains('auth-checking')&&!authEl.classList.contains('hidden')&&!matchMedia('(prefers-reduced-motion:reduce)').matches;
  let _authDrawn=false;
  const playAuthDrawIntro=()=>{
    if(window.UXSwarm||document.querySelector('script[src*="swarm.js"]')) return;
    if(_authDrawn||!isAuthActive()) return;
    _authDrawn=true;
    const targets=[...authEl.querySelectorAll('.auth-hero > *:not(.hidden), .auth-panel > div > *')].filter(n=>n.offsetParent!==null&&!n.classList.contains('hidden'));
    const cx0=(W||innerWidth)/2, cy0=(H||innerHeight)/2;
    targets.forEach((node,idx)=>{
      if(!node.animate) return;
      const r=node.getBoundingClientRect();
      const ex=r.left+r.width/2, ey=r.top+r.height/2;
      const dx=Math.max(-85,Math.min(85,(cx0-ex)*0.22)), dy=Math.max(-65,Math.min(65,(cy0-ey)*0.22))+18;
      B.push({v:idx%2===0,l:Math.round((idx%2===0?ex:ey)/C)*C-1,p:(idx%2===0?ey:ex)-150,d:1,sp:380,len:115,c:COL[idx%3]});
      node.animate([
        {opacity:0,transform:`translate(${dx.toFixed(1)}px,${dy.toFixed(1)}px) scale(.86)`,filter:'drop-shadow(0 0 12px rgba(56,189,248,.75))'},
        {opacity:1,transform:'translate(0,0) scale(1.015)',filter:'drop-shadow(0 0 5px rgba(56,189,248,.3))',offset:.72},
        {opacity:1,transform:'none',filter:'none'}
      ],{duration:650,delay:idx*55,easing:'cubic-bezier(.22,1.25,.36,1)',fill:'both'});
    });
  };
  const resize=()=>{
    W=authEl.clientWidth||innerWidth; H=authEl.clientHeight||innerHeight;
    const dpr=isMob?1:Math.min(2,devicePixelRatio||1);
    cv.width=W*dpr; cv.height=H*dpr; cx.setTransform(dpr,0,0,dpr,0,0);
  };
  const spawn=()=>{
    if(!W||!H)return;
    const v=Math.random()<0.5, maxL=Math.max(2,Math.floor((v?W:H)/C));
    const l=(1+Math.floor(Math.random()*(maxL-1)))*C-1, d=Math.random()<0.5?1:-1;
    B.push({v,l,p:d>0?-70:(v?H:W)+70,d,sp:130+Math.random()*110,len:60+Math.random()*55,c:COL[Math.floor(Math.random()*3)]});
  };
  const draw=()=>{
    cx.clearRect(0,0,W,H);
    B.forEach(b=>{
      const x0=b.v?b.l:b.p-b.d*b.len, y0=b.v?b.p-b.d*b.len:b.l, x1=b.v?b.l:b.p, y1=b.v?b.p:b.l;
      const g=cx.createLinearGradient(x0,y0,x1,y1);
      g.addColorStop(0,`rgba(${b.c},0)`); g.addColorStop(1,`rgba(${b.c},.95)`);
      cx.strokeStyle=g; cx.lineWidth=1.6;
      cx.beginPath(); cx.moveTo(x0+.5,y0+.5); cx.lineTo(x1+.5,y1+.5); cx.stroke();
      cx.fillStyle=`rgba(${b.c},.25)`; cx.beginPath(); cx.arc(x1+.5,y1+.5,4.5,0,6.2832); cx.fill();
      cx.fillStyle=`rgba(${b.c},1)`; cx.beginPath(); cx.arc(x1+.5,y1+.5,1.9,0,6.2832); cx.fill();
    });
    if(trail.length>1){
      for(let i=1;i<trail.length;i++){
        const p0=trail[i-1], p1=trail[i], a=Math.max(0,p1.life);
        cx.strokeStyle=`rgba(56,189,248,${(a*.65).toFixed(2)})`;
        cx.lineWidth=Math.max(1,a*3.2); cx.lineCap='round';
        cx.beginPath(); cx.moveTo(p0.x,p0.y); cx.lineTo(p1.x,p1.y); cx.stroke();
      }
    }
  };
  const frame=now=>{
    raf=0;
    if(!isAuthActive()){ cx.clearRect(0,0,W,H); return; }
    const elapsed=now-last;
    if(isMob&&elapsed<32){ raf=requestAnimationFrame(frame); return; }
    const dt=Math.min(0.05,Math.max(0,elapsed/1000)); last=now;
    acc+=dt;
    if(acc>0.35&&B.length<(isMob?5:11)){ acc=0; spawn(); }
    B.forEach(b=>{ b.p+=b.d*b.sp*dt; });
    B=B.filter(b=>{ const lim=(b.v?H:W)+80; return b.d>0?b.p<lim:b.p>-80; });
    trail.forEach(pt=>{ pt.life-=dt*2.4; });
    trail=trail.filter(pt=>pt.life>0);
    draw();
    raf=requestAnimationFrame(frame);
  };
  const run=()=>{ if(!raf&&isAuthActive()){ resize(); last=performance.now(); raf=requestAnimationFrame(frame); } };
  const stop=()=>{ if(raf){ cancelAnimationFrame(raf); raf=0; } cx.clearRect(0,0,W,H); trail=[]; };

  resize();
  for(let i=0;i<6;i++){ spawn(); B[i].p=(B[i].v?H:W)*(0.15+i*0.14); }
  run();
  playAuthDrawIntro();

  const syncAuthFx=()=>{ if(isAuthActive()){ run(); playAuthDrawIntro(); } else stop(); };
  new MutationObserver(syncAuthFx).observe(authEl,{attributes:true,attributeFilter:['class']});
  new MutationObserver(syncAuthFx).observe(document.documentElement,{attributes:true,attributeFilter:['class']});
  window.addEventListener('resize',()=>{ if(isAuthActive()) resize(); });
  document.addEventListener('visibilitychange',()=>{ if(isAuthActive()) run(); else stop(); });
  authEl.addEventListener('pointermove',e=>{
    if(!isAuthActive())return;
    const r=authEl.getBoundingClientRect(), x=e.clientX-r.left, y=e.clientY-r.top;
    layer.style.setProperty('--mx',x.toFixed(0)+'px');
    layer.style.setProperty('--my',y.toFixed(0)+'px');
    trail.push({x,y,life:1});
    if(trail.length>22) trail.shift();
  },{passive:true});
  authEl.addEventListener('pointerleave',()=>{
    layer.style.setProperty('--mx','-300px');
    layer.style.setProperty('--my','-300px');
  });
})();

/* ACCOUNT MENU & RAIL & MOBILE NAV */
function showAccPane(name){
  document.querySelectorAll('.acc-pane').forEach(p=>p.classList.add('hidden'));
  const map={main:'accPaneMain',profiles:'accPaneProfiles',settings:'accPaneSettings',help:'accPaneHelp',display:'accPaneDisplay'};
  $(map[name]||'accPaneMain').classList.remove('hidden');
  if(name==='profiles'&&me){
    const list=$('accProfilesList'); list.replaceChildren();
    const row=el('button','w-full flex items-center justify-between p-2 rounded-xl hover:bg-white/5 text-left');
    row.type='button';
    const l=el('div','flex items-center gap-2.5 min-w-0');
    l.append(makeAvatar(me.uid,'w-9 h-9 text-xs'),(()=>{const d=el('div','min-w-0'); d.append(el('div','font-bold text-sm truncate',users[me.uid]?.name||me.displayName||'Bạn'),el('div','text-[11px] text-blue-400','● Đang đăng nhập')); return d;})());
    row.append(l,el('i','fas fa-check-circle text-blue-500 text-sm'));
    row.onclick=()=>{ closeAccountMenu(); openProfilePage(me.uid); };
    list.append(row);
  }
  if(name==='display'){
    document.querySelectorAll('input[name="accThemeOpt"]').forEach(r=>r.checked=r.value===theme);
    const cmp=localStorage.getItem('compactMode')==='1'?'1':'0';
    document.querySelectorAll('input[name="accCompactOpt"]').forEach(r=>r.checked=r.value===cmp);
  }
}
function setThemeMode(m){ theme=m; localStorage.setItem('theme',m); applyTheme(); }
function setCompactMode(on){ localStorage.setItem('compactMode',on?'1':'0'); applyTheme(); showToast(on?'Đã bật chế độ Thu gọn':'Đã tắt chế độ Thu gọn'); }
let _svAccOpen=false;
function toggleAccountMenu(){ const w=$('accountMenuWrap'); w.classList.toggle('is-open'); if(w.classList.contains('is-open')) showAccPane('main'); }
function openStoryAccMenu(anchor){
  const m=document.querySelector('#accountMenuWrap .u408-m')||$('svFloatingAccMenu');
  if(!m)return;
  if(_svAccOpen){ closeAccountMenu(); return; }
  _svAccOpen=true; m.id='svFloatingAccMenu'; document.body.append(m);
  m.style.position='fixed'; m.style.top='62px'; m.style.right='16px'; m.style.zIndex='120';
  m.style.opacity='1'; m.style.visibility='visible'; m.style.transform='none';
  showAccPane('main');
  setTimeout(()=>document.addEventListener('pointerdown',function h(e){
    if(!m.contains(e.target)&&(!anchor||!anchor.contains(e.target))){ closeAccountMenu(); document.removeEventListener('pointerdown',h); }
  }),40);
}
function closeAccountMenu(){
  $('accountMenuWrap')?.classList.remove('is-open');
  const m=$('svFloatingAccMenu');
  if(m){ _svAccOpen=false; m.id=''; m.style.cssText=''; $('accountMenuWrap')?.append(m); }
}
document.addEventListener('pointerdown',e=>{ if(!_svAccOpen&&!$('accountMenuWrap').contains(e.target)) closeAccountMenu(); });
function logoutNow(){ window._unreadChatCnt=0; window._unreadNotifCnt=0; if(typeof clearTabAlert==='function') clearTabAlert(); localStorage.removeItem('schatSignedIn'); auth.signOut().then(()=>{ location.href = location.protocol==='file:' ? location.href.split('#')[0] : '/'; }); }

function toggleRail(){
  const r=$('leftRail'); r.classList.toggle('is-wide');
  $('railIcon').className=r.classList.contains('is-wide')?'fas fa-chevron-left text-xs':'fas fa-chevron-right text-xs';
}
function moveRail(idx){
  const items=[...document.querySelectorAll('.u040-it')];
  items.forEach(x=>x.classList.remove('is-cur'));
  if(items[idx]){ items[idx].classList.add('is-cur'); $('railHl').style.setProperty('--y',items[idx].parentNode.offsetTop+'px'); }
}
const MB_TAB_ORDER=['home','radar','friends','dating','notifs','menu'];
const MB_VIEW_IDS={home:'feedLayout',radar:'radarLayout',friends:'friendsPageLayout',dating:'datingLayout',notifs:'notifPageLayout',menu:'menuLayout'};
function mbNav(tab){
  const curEl=document.querySelector('#mobileBottomNav .u041-tab.is-cur');
  const prevTab=curEl?curEl.dataset.mb:'home';
  const prevIdx=MB_TAB_ORDER.indexOf(prevTab), nextIdx=MB_TAB_ORDER.indexOf(tab);
  const dir=(prevIdx>=0&&nextIdx>=0&&prevIdx!==nextIdx)?(nextIdx>prevIdx?1:-1):0;
  document.querySelectorAll('.u041-tab').forEach(b=>b.classList.toggle('is-cur',b.dataset.mb===tab));
  if(tab==='home') handleHomeNav();
  else if(tab==='radar') openRadarPage();
  else if(tab==='friends') openFriendsPage();
  else if(tab==='notifs') openNotifsPage();
  else if(tab==='menu') openMenuPage();
  else if(tab==='dating') openDatingPage();
  if(dir&&typeof animateViewSlide==='function') animateViewSlide($(MB_VIEW_IDS[tab]),dir);
}
if($('mobileBottomNav')&&typeof bindLiquidGlassNav==='function'){
  bindLiquidGlassNav($('mobileBottomNav'),'.u041-tab',b=>mbNav(b.dataset.mb));
}
let _lastHomeTap=0;
function handleHomeNav(){
  resetScrollChrome();
  const now=Date.now();
  if(viewMode==='feed'){
    window.scrollTo({top:0,behavior:'smooth'});
    if(now-_lastHomeTap<450){
      if(typeof shuffleFeedOrder==='function') shuffleFeedOrder();
      renderFeed();
    }
    _lastHomeTap=now;
    return;
  }
  _lastHomeTap=now;
  goHome('all');
}
function openMenuPage(){
  hideAllViews(); viewMode='menu';
  const u=users[me.uid]||{};
  $('menuHubAvatar').replaceChildren(makeAvatar(me.uid,'w-11 h-11 text-base'));
  $('menuHubName').textContent=u.name||me.displayName||'Người dùng';
  $('menuLayout').classList.remove('hidden');
  document.querySelectorAll('.u041-tab').forEach(b=>b.classList.toggle('is-cur',b.dataset.mb==='menu'));
  window.scrollTo({top:0,behavior:'smooth'});
}
function openMobileChatList(){
  const wrap=$('mobileChatList'); wrap.replaceChildren();
  const items=[];
  Object.keys(users).forEach(uid=>{ if(uid!==me.uid&&!isBlocked(uid)) items.push({type:'dm',id:uid,name:users[uid].name||'Người dùng'}); });
  Object.entries(groups).forEach(([gid,g])=>{ if(g.members&&g.members[me.uid]) items.push({type:'group',id:gid,name:g.name||'Nhóm'}); });
  if(!items.length) wrap.append(el('div','text-xs text-gray-400 py-8 text-center','Chưa có cuộc trò chuyện nào.'));
  items.forEach(it=>{
    const key=it.type==='dm'?'u:'+it.id:'g:'+it.id, isNew=(it.type==='dm'&&watched[it.id]?.hasNew)||metaOf(key).unread>0;
    if(!wrap.querySelector('.open-full-msg-btn')){
      const fullB=el('button','open-full-msg-btn w-full py-2 mb-1 rounded-xl bg-blue-600/20 text-blue-400 font-bold text-xs flex items-center justify-center gap-2');
      fullB.innerHTML='<i class="fas fa-expand"></i> Mở giao diện Tin nhắn đầy đủ';
      fullB.onclick=()=>{ closeModal('mobileChatModal'); openMessagesPage(); };
      wrap.append(fullB);
    }
    const row=el('button','w-full flex items-center justify-between p-2.5 rounded-xl hover:bg-white/5 text-left');
    const l=el('div','flex items-center gap-3 min-w-0');
    l.append(it.type==='dm'?makeAvatar(it.id,'w-11 h-11 text-sm'):makeGroupAvatar(groups[it.id],'w-11 h-11 text-sm'));
    const info=el('div','min-w-0'); info.append(el('div','text-sm font-bold truncate',it.name));
    if(it.type==='dm'){ const pr=getPresenceInfo(it.id); info.append(el('div',`text-[11px] ${pr.online?'text-emerald-400':'text-gray-400'}`,pr.text)); }
    l.append(info); row.append(l);
    if(isNew) row.append(el('span','w-2.5 h-2.5 rounded-full bg-blue-500 shrink-0'));
    row.onclick=()=>{ closeModal('mobileChatModal'); it.type==='dm'?openChat(it.id):openGroupChat(it.id); };
    wrap.append(row);
  });
  $('mobileChatModal').classList.remove('hidden');
}

/* PUSH NOTIFS */
function checkNotifPrompt(){
  if('Notification' in window&&Notification.permission==='default'){
    $('notifBanner').classList.remove('hidden');
    if(typeof showInitialNotifModal==='function') setTimeout(showInitialNotifModal,700);
  }
}
function dismissNotifPrompt(){ localStorage.setItem('hideNotifPrompt','1'); $('notifBanner').classList.add('hidden'); }
async function enableBrowserNotifs(){
  try{
    const p=await Notification.requestPermission();
    $('notifBanner').classList.add('hidden');
    if(p==='granted'){ showToast('Đã bật thông báo & chuông tin nhắn!','emerald'); if(typeof playRingtoneId==='function')playRingtoneId('default'); }
    else if(p==='denied'){ showToast('Bạn đã chặn thông báo — hãy bật lại trong cài đặt trình duyệt','amber'); }
  }catch(_){ $('notifBanner').classList.add('hidden'); }
}
function fireBrowserNotif(title,body,force=false){
  if(!('Notification' in window)||Notification.permission!=='granted')return;
  if(!force&&!document.hidden)return;
  try{
    const n=new Notification(title,{body,icon:'/LOGO%20S-CHATTING.png',tag:'schat-'+(force?'call':'msg')});
    n.onclick=()=>{ window.focus(); n.close(); };
  }catch(_){
    navigator.serviceWorker?.ready?.then(reg=>reg.showNotification(title,{body,icon:'/LOGO%20S-CHATTING.png'})).catch(()=>{});
  }
}

function renderMyChrome(){
  if(!me)return; const u=users[me.uid]||{}, name=u.name||me.displayName||'Người dùng';
  $('navName').textContent=name; $('accMenuName').textContent=name; $('accMenuMail').textContent=me.email||'';
  $('navAvatar').replaceChildren(makeAvatar(me.uid,'w-8 h-8 text-xs'));
  if($('accMenuAv')) $('accMenuAv').replaceChildren(makeAvatar(me.uid,'w-9 h-9 text-xs'));
  $('composerAvatar').replaceChildren(makeAvatar(me.uid,'w-9 h-9 sm:w-10 sm:h-10 text-sm'));
  if($('composerTriggerText')&&viewMode!=='profile') $('composerTriggerText').textContent=`${name} ơi, bạn đang nghĩ gì thế?`;
  if($('mbMenuAv')) $('mbMenuAv').replaceChildren(makeAvatar(me.uid,'w-5 h-5 text-[9px]',false));
  const adm=typeof isAdmin==='function'&&isAdmin();
  $('adminMenuBtn')?.classList.toggle('hidden',!adm);
  $('mobAdminMenuBtn')?.classList.toggle('hidden',!adm);
}

/* VIEWS */
function hideAllViews(){
  if(typeof lcActiveRoomId!=='undefined'&&lcActiveRoomId&&!window._lcOpening&&typeof minimizeLcRoom==='function'){
    minimizeLcRoom(lcActiveRoomId,true);
  }
  resetScrollChrome();
  parkPostForm();
  if(typeof closeStoryViewer==='function'&&$('storyViewer')&&!$('storyViewer').classList.contains('hidden')) closeStoryViewer();
  document.documentElement.classList.remove('msg-mob-lock','sp-mob-full');
  if($('messagesLayout')){ $('messagesLayout').style.top=''; $('messagesLayout').style.height=''; $('messagesLayout').className='hidden w-full max-w-7xl mx-auto px-0 sm:px-4 py-0 sm:py-3 h-[calc(100dvh-58px)]'; }
  $('appHeader')?.classList.remove('hidden');
  if(me) $('mobileBottomNav')?.classList.remove('hidden');
  if($('appScreen')) $('appScreen').className='w-full min-w-0 pb-28 lg:pb-6';
  $('singlePostLayout')?.classList.add('hidden');
  $('feedLayout').classList.add('hidden');
  $('radarLayout').classList.add('hidden');
  $('profileLayout').classList.add('hidden');
  $('searchLayout').classList.add('hidden');
  $('menuLayout').classList.add('hidden');
  $('datingLayout').classList.add('hidden');
  $('friendsPageLayout').classList.add('hidden');
  $('notifPageLayout').classList.add('hidden');
  $('savedLayout')?.classList.add('hidden');
  $('groupsLayout')?.classList.add('hidden');
  $('settingsLayout')?.classList.add('hidden');
  $('messagesLayout')?.classList.add('hidden');
  $('litChatLayout')?.classList.add('hidden');
  ['navHome','navMessages','navRadar','navGroups','navDating','navSaved','navLitChat'].forEach(id=>$(id)&&$(id).classList.remove('text-blue-400'));
}

function goHome(mode='all'){
  hideAllViews(); viewMode='feed'; filterMode=mode;
  $('feedLayout').classList.remove('hidden');
  $('navHome')?.classList.toggle('text-blue-400',mode==='all');
  $('navSaved')?.classList.toggle('text-blue-400',mode==='saved');
  moveRail(mode==='saved'?3:0);
  document.querySelectorAll('.u041-tab').forEach(b=>b.classList.toggle('is-cur',b.dataset.mb===(mode==='saved'?'saved':'home')));
  const btn=document.querySelector(`[data-ff="${mode}"]`);
  if(btn) setTimeout(()=>setFeedTab(mode,btn),10); else renderFeed();
  window.scrollTo({top:0,behavior:'smooth'});
}
function setFeedTab(mode,btn){
  filterMode=mode;
  document.querySelectorAll('[data-ff]').forEach(b=>b.setAttribute('aria-selected',String(b===btn)));
  movePill($('feedPill'),btn);
  renderFeed();
}
function pullRefresh(){
  const ind=$('ptrInd'); ind.classList.add('show');
  setTimeout(()=>{ ind.classList.remove('show'); if(typeof shuffleFeedOrder==='function')shuffleFeedOrder(); renderFeed(); showToast('Đã làm mới bảng tin','emerald'); },750);
}

let recentSearches=JSON.parse(localStorage.getItem('recentSearches')||'[]');
let searchFilter='all', searchQuery='';
function saveSearchHistory(q){
  q=q.trim(); if(!q)return;
  recentSearches=[q,...recentSearches.filter(x=>x.toLowerCase()!==q.toLowerCase())].slice(0,8);
  savePref('recentSearches',recentSearches);
}
function showSearchDropdown(inputEl){
  document.querySelectorAll('.search-pop').forEach(x=>x.remove());
  const pop=el('div','search-pop fixed z-[86] w-80 max-w-[calc(100vw-24px)] glass-card p-2.5 shadow-2xl space-y-1.5');
  const draw=()=>{
    pop.replaceChildren();
    const q=inputEl.value.trim(), kw=q.toLowerCase();
    if(!q){
      const hd=el('div','flex items-center justify-between px-2 py-1');
      hd.append(el('span','font-bold text-sm','Mới đây'));
      if(recentSearches.length){
        const clr=el('button','text-xs text-blue-400 hover:underline','Xóa tất cả');
        clr.onclick=e=>{ e.stopPropagation(); recentSearches=[]; localStorage.setItem('recentSearches','[]'); draw(); };
        hd.append(clr);
      }
      pop.append(hd);
      if(!recentSearches.length) pop.append(el('div','text-xs text-gray-400 py-4 text-center','Chưa có tìm kiếm gần đây.'));
      recentSearches.forEach(item=>{
        const row=el('div','flex items-center justify-between gap-2 p-2 rounded-xl hover:bg-white/5 cursor-pointer');
        const l=el('div','flex items-center gap-2.5 min-w-0 flex-1');
        l.append(el('span','w-8 h-8 rounded-full bg-[#242526] flex items-center justify-center text-gray-400 text-xs shrink-0','🕒'),el('span','text-sm truncate',item));
        l.onclick=()=>{ pop.remove(); openSearchPage(item); };
        const del=el('button','text-gray-400 hover:text-white px-1.5 text-xs','✕');
        del.onclick=e=>{ e.stopPropagation(); recentSearches=recentSearches.filter(x=>x!==item); savePref('recentSearches',recentSearches); draw(); };
        row.append(l,del); pop.append(row);
      });
    }else{
      Object.keys(users).filter(u=>u!==me.uid&&!isBlocked(u)&&(users[u].name||'').toLowerCase().includes(kw)).slice(0,5).forEach(uid=>{
        const row=el('button','w-full flex items-center gap-2.5 p-2 rounded-xl hover:bg-white/5 text-left');
        row.append(makeAvatar(uid,'w-8 h-8 text-xs'),el('span','text-sm font-medium truncate',users[uid].name||'Người dùng'));
        row.onclick=()=>{ saveSearchHistory(users[uid].name); pop.remove(); openProfilePage(uid); };
        pop.append(row);
      });
      const go=el('button','w-full flex items-center gap-2.5 p-2 rounded-xl bg-blue-600/15 text-blue-300 text-sm font-semibold');
      go.innerHTML=`<i class="fas fa-search text-xs"></i><span class="truncate">Tìm kiếm "${q}"</span>`;
      go.onclick=()=>{ pop.remove(); openSearchPage(q); };
      pop.append(go);
    }
  };
  draw();
  positionMenu(pop, inputEl.getBoundingClientRect(), false, 12);
  inputEl._redrawPop=draw;
  setTimeout(()=>document.addEventListener('click',function h(e){ if(!pop.contains(e.target)&&e.target!==inputEl){ pop.remove(); document.removeEventListener('click',h); } }),50);
}
function openSearchPage(q){
  searchQuery=q.trim(); saveSearchHistory(searchQuery);
  $('searchInput').value=searchQuery; $('mobileSearchInput').value=searchQuery;
  hideAllViews(); viewMode='search'; searchFilter='all';
  $('searchLayout').classList.remove('hidden');
  setSearchFilter('all');
}
function setSearchFilter(f){
  searchFilter=f;
  document.querySelectorAll('.sf-btn').forEach(b=>{
    const on=b.dataset.sf===f;
    b.className=`sf-btn px-3 py-2 rounded-xl text-left text-xs sm:text-sm font-semibold shrink-0 ${on?'bg-blue-600/20 text-blue-400':'text-gray-300 hover:bg-white/5'}`;
  });
  renderSearchPage();
}
function renderSearchPage(){
  if(!me||viewMode!=='search')return;
  const wrap=$('searchResultsBody'); wrap.replaceChildren();
  const kw=searchQuery.toLowerCase();
  const matchUsers=Object.keys(users).filter(uid=>uid!==me.uid&&!isBlocked(uid)&&((users[uid].name||'').toLowerCase().includes(kw)||(users[uid].hometown||'').toLowerCase().includes(kw)));
  const matchGroups=Object.entries(communities).filter(([,g])=>(g.name||'').toLowerCase().includes(kw));
  const sevenDays=Date.now()-7*86400000;
  const tagEsc=kw.startsWith('#')?kw.replace(/[.*+?^${}()|[\]\\]/g,'\\$&'):'';
  const tagRe=tagEsc?new RegExp(`(^|[\\s(\\[{,.;:!?])${tagEsc}(?![0-9A-Za-z_\\u00C0-\\u024F\\u1E00-\\u1EFF])`,'i'):null;
  const matchPosts=Object.entries(posts).reverse().filter(([,p])=>{
    if(isBlocked(p.uid)||!canViewPost(p))return false;
    if($('sfRecent').checked&&(!p.at||p.at<sevenDays))return false;
    if($('sfMedia').checked&&!getPostImages(p).length)return false;
    const txt=(p.text||'')+' '+(Array.isArray(p.photoCaptions)?p.photoCaptions.join(' '):'');
    if(tagRe) return tagRe.test(txt);
    const author=(users[p.uid]?.name||'').toLowerCase();
    return txt.toLowerCase().includes(kw)||author.includes(kw);
  });

  const mobHdr=el('div','flex items-center gap-2 sm:hidden');
  const mBk=el('button','w-9 h-9 rounded-full bg-[#242526] flex items-center justify-center shrink-0'); mBk.type='button'; mBk.innerHTML='<i class="fas fa-chevron-left"></i>';
  mBk.onclick=()=>goHome('all');
  const mIn=el('input','flex-1 bg-[#242526] border border-white/10 rounded-full px-4 py-2 text-sm outline-none');
  mIn.value=searchQuery; mIn.placeholder='Tìm bài viết, #hashtag...';
  mIn.onkeydown=e=>{ if(e.key==='Enter'){ e.preventDefault(); if(mIn.value.trim()) openSearchPage(mIn.value.trim()); } };
  mobHdr.append(mBk,mIn);
  wrap.append(mobHdr);

  if((searchFilter==='all'||searchFilter==='people')&&matchUsers.length){
    const card=el('div','glass-card p-4 space-y-3');
    card.append(el('h3','font-bold text-base','Mọi người'));
    (searchFilter==='all'?matchUsers.slice(0,5):matchUsers).forEach(uid=>{
      const u=users[uid]||{}, mut=getMutualFriends(uid).length;
      const row=el('div','flex items-center justify-between gap-3 p-2 rounded-xl hover:bg-white/5');
      const l=el('div','flex items-center gap-3 min-w-0 cursor-pointer flex-1'); l.onclick=()=>openProfilePage(uid);
      const meta=el('div','min-w-0');
      meta.append(el('div','font-bold text-sm truncate hover:underline',u.name||'Người dùng'));
      const sub=[u.work,u.hometown,mut?`${mut} bạn chung`:''].filter(Boolean).join(' · ');
      if(sub) meta.append(el('div','text-xs text-gray-400 truncate',sub));
      l.append(makeAvatar(uid,'w-12 h-12 text-base'),meta);
      const r=el('div','flex items-center gap-1.5 shrink-0');
      const mB=el('button','px-3 py-1.5 rounded-lg bg-[#242526] text-xs font-semibold hover:bg-white/10','Nhắn'); mB.onclick=()=>openChat(uid);
      r.append(makeFriendButton(uid,'px-3 py-1.5 rounded-lg text-xs font-semibold'),mB);
      row.append(l,r); card.append(row);
    });
    if(searchFilter==='all'&&matchUsers.length>5){
      const allB=el('button','w-full py-2 rounded-xl bg-[#242526] hover:bg-white/10 text-xs font-bold','Xem tất cả mọi người');
      allB.onclick=()=>setSearchFilter('people'); card.append(allB);
    }
    wrap.append(card);
  }

  if((searchFilter==='all'||searchFilter==='groups')&&matchGroups.length){
    const card=el('div','glass-card p-4 space-y-2');
    card.append(el('h3','font-bold text-base','Nhóm'));
    matchGroups.forEach(([cid,g])=>{
      const row=el('div','flex items-center justify-between gap-3 p-2 rounded-xl hover:bg-white/5 cursor-pointer');
      const l=el('div','flex items-center gap-3 min-w-0'); l.append(makeGroupAvatar(g,'w-11 h-11 text-sm'),(()=>{const d=el('div','min-w-0');d.append(el('div','font-bold text-sm truncate',g.name||'Nhóm'),el('div','text-[11px] text-gray-400',`${g.privacy==='private'?'🔒 Riêng tư':'🌐 Công khai'} · ${Object.keys(g.members||{}).length} thành viên`));return d;})());
      const joinB=el('button','px-3 py-1.5 rounded-lg bg-blue-600 text-white text-xs font-semibold shrink-0',g.members?.[me.uid]?'Xem nhóm':'Truy cập');
      row.onclick=()=>openCommunityDetail(cid);
      row.append(l,joinB); card.append(row);
    });
    wrap.append(card);
  }

  if(searchFilter==='all'||searchFilter==='posts'){
    if(matchPosts.length) matchPosts.forEach(([id,p])=>wrap.append(renderPostCard(id,p)));
    else if(searchFilter==='posts') wrap.append(el('div','glass-card p-8 text-center text-sm text-gray-400','Không tìm thấy bài viết nào.'));
  }
  if(!wrap.children.length) wrap.append(el('div','glass-card p-8 text-center text-sm text-gray-400',`Không tìm thấy kết quả cho "${searchQuery}".`));
}

const bindSearch=(inp)=>{
  inp.onfocus=()=>showSearchDropdown(inp);
  inp.oninput=()=>{ if(!document.querySelector('.search-pop'))showSearchDropdown(inp); else inp._redrawPop&&inp._redrawPop(); };
  inp.onkeydown=e=>{ if(e.key==='Enter'){ e.preventDefault(); const q=inp.value.trim(); if(q){ document.querySelectorAll('.search-pop').forEach(x=>x.remove()); openSearchPage(q); } } };
};
bindSearch($('searchInput'));
bindSearch($('mobileSearchInput'));

function renderFeedSkeleton(){
  if(loadedFeed)return;
  const wrap=$('feed'); wrap.replaceChildren();
  for(let i=0;i<2;i++){
    const c=el('div','glass-card p-4 space-y-3');
    c.innerHTML='<div class="flex items-center gap-3"><div class="w-10 h-10 rounded-full u079-sk"></div><div class="space-y-2 flex-1"><div class="h-3 w-32 u079-sk"></div><div class="h-2.5 w-20 u079-sk"></div></div></div><div class="h-44 w-full u079-sk"></div>';
    wrap.append(c);
  }
}

/* NOTIFICATIONS & FRIENDS HUB */
let notifRead = JSON.parse(localStorage.getItem('notifRead')||'{}');
let notifTimes = JSON.parse(localStorage.getItem('notifTimes')||'{}');
let notifTab = 'all';
const _notifInit = {posts:false,stories:false,reqs:false,communities:false};
const _seenNotifIds = new Set();

function getNotifItems(){
  if(!me)return[];
  const list=[];
  const reactLabels={'👍':'Thích','❤️':'Yêu thích','😆':'Haha','😮':'Wow','😢':'Buồn','😡':'Phẫn nộ'};
  Object.keys(friendReqs).forEach(uid=>{
    const id='req_'+uid;
    list.push({id,src:'reqs',type:'req',uid,emoji:'👋',text:'đã gửi lời mời kết bạn cho bạn.',at:notifTimes[id]||Date.now()});
  });
  Object.entries(watched).forEach(([uid,w])=>{
    if(w&&w.hasNew) list.push({id:'msg_'+uid,type:'msg',uid,text:'đã gửi cho bạn một tin nhắn mới.',at:Date.now()});
  });
  Object.entries(posts).forEach(([pid,p])=>{
    if(p.uid!==me.uid||mutedPosts[pid])return;
    Object.entries(p.likes||{}).forEach(([uid,val])=>{
      if(uid!==me.uid){
        const em=val===true?'👍':val;
        const lbl=reactLabels[em]||'';
        const id=`lk_${pid}_${uid}_${em}`;
        list.push({id,src:'posts',type:'like',pid,uid,emoji:em,text:`đã thả cảm xúc ${em}${lbl?' ('+lbl+')':''} vào bài viết của bạn.`,at:notifTimes[id]||p.at||0});
      }
    });
    Object.entries(p.comments||{}).forEach(([cid,c])=>{
      if(c.uid!==me.uid){
        const id=`cm_${pid}_${cid}`;
        list.push({id,src:'posts',type:'cmt',pid,uid:c.uid,text:c.text?`đã bình luận: "${c.text}"`:'đã bình luận bằng một ảnh.',at:c.at||p.at||0});
      }
    });
  });
  Object.entries(stories).forEach(([sid,s])=>{
    if(s.uid!==me.uid)return;
    Object.entries(s.views||{}).forEach(([uid,v])=>{
      if(uid===me.uid||!v)return;
      const reacts=Array.isArray(v.reacts)?v.reacts:(v.react?[v.react]:[]);
      if(reacts.length){
        const em=reacts[reacts.length-1];
        const id=`st_${sid}_${uid}_${reacts.join('')}`;
        list.push({id,src:'stories',type:'storyReact',sid,uid,emoji:em,text:`đã thả cảm xúc ${reacts.join(' ')} vào tin của bạn.`,at:notifTimes[id]||v.at||s.at||0});
      }
    });
  });
  
  Object.entries(communities).forEach(([cid,cm])=>{
    if(!cm||cm.owner!==me.uid||!cm.pending)return;
    Object.entries(cm.pending).forEach(([puid,pv])=>{
      const id=`cmReq_${cid}_${puid}`;
      list.push({id,src:'communities',type:'communityReq',gid:cid,uid:puid,emoji:'👥',text:`đã yêu cầu tham gia nhóm "${cm.name||'Nhóm'}".`,at:notifTimes[id]||pv?.at||cm.at||Date.now()});
    });
  });
  return list.sort((a,b)=>b.at-a.at).slice(0,40);
}

function checkRealtimeNotifs(source){
  if(!me)return;
  const items=getNotifItems().filter(x=>x.src===source);
  if(!_notifInit[source]){
    items.forEach(x=>_seenNotifIds.add(x.id));
    _notifInit[source]=true;
    updateNotifBadge();
    return;
  }
  let changedTime=false;
  items.forEach(it=>{
    if(_seenNotifIds.has(it.id))return;
    _seenNotifIds.add(it.id);
    notifTimes[it.id]=Date.now(); changedTime=true;
    if(!notifRead[it.id]){
      const sender=users[it.uid]?.name||'Ai đó';
      showToast(`${it.emoji||'🔔'} ${sender} ${it.text}`,'blue');
      if(typeof playRingtoneFor==='function') playRingtoneFor(it.uid);
      fireBrowserNotif(sender,it.text);
      if(document.hidden&&typeof setTabAlert==='function') setTabAlert(`${sender} ${it.text}`);
    }
  });
  if(changedTime) savePref('notifTimes',notifTimes);
  updateNotifBadge();
}
function updateNotifBadge(){
  const count=getNotifItems().filter(x=>!notifRead[x.id]).length;
  const b=$('notifBadge'), mbN=$('mbNotifBadge');
  b.textContent=count; b.classList.toggle('hidden',count===0);
  if(mbN){ mbN.textContent=count; mbN.classList.toggle('hidden',count===0); }
  const reqCnt=Object.keys(friendReqs||{}).length, mbF=$('mbFriendBadge');
  if(mbF){ mbF.textContent=reqCnt; mbF.classList.toggle('hidden',reqCnt===0); }
  if(typeof updateChatBadges==='function') updateChatBadges();
  if(count>0){ $('notifBtn')?.classList.remove('ring'); void $('notifBtn')?.offsetWidth; $('notifBtn')?.classList.add('ring'); }
  if(viewMode==='friends') renderFriendsPage();
  if(viewMode==='notifs') renderNotifsPage();
  if(viewMode==='messages'&&!msgPageKey&&typeof msgMobTab!=='undefined'&&msgMobTab!=='chats') renderMessagesPage();
  window._unreadNotifCnt=count;
  if(typeof syncTabIndicator==='function') syncTabIndicator();
}

let friendsPageTab='online', dismissedSug=new Set();
function openFriendsPage(){
  hideAllViews(); viewMode='friends';
  $('friendsPageLayout').classList.remove('hidden');
  document.querySelectorAll('.u041-tab').forEach(b=>b.classList.toggle('is-cur',b.dataset.mb==='friends'));
  renderFriendsPage();
}
function setFriendsPageTab(t){ friendsPageTab=t; renderFriendsPage(); }
function makeMutualStack(uid){
  const muts=getMutualFriends(uid); if(!muts.length)return null;
  const row=el('div','flex items-center gap-1.5 mt-0.5');
  const st=el('div','flex -space-x-1.5');
  muts.slice(0,2).forEach(m=>{ const av=makeAvatar(m,'w-5 h-5 text-[9px]',false); av.classList.add('ring-2','ring-[#0F1012]'); st.append(av); });
  row.append(st,el('span','text-xs text-gray-400',`${muts.length} bạn chung`));
  return row;
}
function buildPeopleHubBody(body, curTab, onTab, onChat, kw=''){
  body.replaceChildren();
  // 1. Hàng Story Cards giống ảnh
  const stBar=el('div','flex gap-2.5 overflow-x-auto no-scrollbar pb-1');
  const addC=el('button','shrink-0 w-28 h-44 rounded-2xl bg-[#242526] border border-white/10 overflow-hidden relative flex flex-col justify-end p-2 text-center');
  addC.type='button';
  const myAv=safeImg(users[me.uid]?.avatar);
  if(myAv){ const im=el('img','absolute inset-0 w-full h-full object-cover'); im.src=myAv; addC.append(im); }
  addC.innerHTML+=`<div class="absolute inset-0 bg-gradient-to-t from-black/80 via-black/15 to-transparent"></div><div class="relative z-10 flex flex-col items-center gap-1.5"><span class="w-9 h-9 rounded-full bg-blue-600 text-white font-bold text-lg flex items-center justify-center shadow">+</span><span class="text-xs font-bold text-white drop-shadow">Thêm vào tin</span></div>`;
  addC.onclick=openStoryModal; stBar.append(addC);

  if(typeof getActiveStoryUsers==='function'){
    getActiveStoryUsers().filter(u=>u!==me.uid).forEach(uid=>{
      const list=getUserActiveStories(uid), latest=list[list.length-1][1], hasUn=list.some(([sid])=>!isStoryViewed(sid));
      const c=el('button','shrink-0 w-28 h-44 rounded-2xl bg-[#242526] border border-white/10 overflow-hidden relative text-left');
      c.type='button';
      const simg=safeImg(latest.img);
      if(simg){ const im=el('img','w-full h-full object-cover'); im.src=simg; c.append(im); }
      else{ const d=el('div','w-full h-full p-2 flex items-center justify-center text-xs font-bold text-white text-center',latest.caption||'Tin'); d.style.background=latest.bg||'linear-gradient(135deg,#1d4ed8,#0ea5e9)'; c.append(d); }
      const ov=el('div','absolute inset-0 bg-gradient-to-t from-black/80 via-transparent to-black/25 p-2 flex flex-col justify-between');
      const top=el('div','flex items-start justify-between');
      const ring=el('div',`rounded-full p-[2px] ${hasUn?'bg-blue-500':'bg-gray-500'} inline-flex`);
      ring.append(makeAvatar(uid,'w-8 h-8 text-xs',false));
      top.append(ring,el('span','px-1.5 py-0.5 rounded-full bg-black/60 text-white text-[10px] font-bold',String(list.length)));
      ov.append(top,el('div','text-xs font-bold text-white leading-tight line-clamp-2',users[uid]?.name||'Người dùng'));
      c.append(ov); c.onclick=()=>openUserStories(uid); stBar.append(c);
    });
  }
  body.append(stBar);

  // 2. 3 nút lọc: ● X đang hoạt động | Tất cả | Lời mời kết bạn
  const allOthers=Object.keys(users).filter(u=>u!==me.uid&&!isBlocked(u)&&(!kw||(users[u]?.name||'').toLowerCase().includes(kw)));
  const onlineList=allOthers.filter(u=>isUserOnline(u));
  const reqUids=Object.keys(friendReqs||{}).filter(u=>!kw||(users[u]?.name||'').toLowerCase().includes(kw));

  const tabs=el('div','flex items-center gap-2 overflow-x-auto no-scrollbar py-1');
  const mkTab=(id,html)=>{
    const on=curTab===id;
    const b=el('button',`px-3.5 py-2 rounded-full text-xs sm:text-sm font-bold shrink-0 flex items-center gap-1.5 ${on?'bg-blue-600 text-white shadow':'bg-[#242526] text-gray-300'}`);
    b.type='button'; b.innerHTML=html; b.onclick=()=>onTab(id); return b;
  };
  tabs.append(
    mkTab('online',`<span class="w-2.5 h-2.5 rounded-full bg-emerald-500 inline-block"></span><span>${onlineList.length} đang hoạt động</span>`),
    mkTab('all','Tất cả'),
    mkTab('reqs',`Lời mời kết bạn${reqUids.length?` <span class="px-1.5 py-0.2 rounded-full bg-red-500 text-white text-[10px]">${reqUids.length}</span>`:''}`)
  );
  body.append(tabs);

  const subOf=(uid,u)=>{
    if(u.work) return 'Làm việc tại '+u.work;
    if(u.address) return 'Sống tại '+u.address;
    if(u.hometown) return 'Từ '+u.hometown;
    return friendsMap[me.uid]?.[uid]?'Bạn bè trên S-Chat':'👋 Thành viên S-Chat';
  };

  if(curTab==='reqs'){
    const hd=el('div','flex items-center justify-between pt-1');
    hd.append(el('div','font-extrabold text-base',`Lời mời kết bạn (${reqUids.length})`));
    body.append(hd);
    if(!reqUids.length) body.append(el('div','glass-card p-6 text-center text-xs text-gray-400','Không có lời mời kết bạn nào.'));
    reqUids.forEach(uid=>{
      const u=users[uid]||{}, row=el('div','flex items-center gap-3 p-2 rounded-2xl hover:bg-white/5');
      const av=makeAvatar(uid,'w-16 h-16 text-xl cursor-pointer'); av.onclick=()=>openProfilePage(uid);
      const col=el('div','flex-1 min-w-0 space-y-1.5');
      const nm=el('div','font-bold text-base truncate cursor-pointer hover:underline',u.name||'Người dùng'); nm.onclick=()=>openProfilePage(uid);
      col.append(nm);
      const mut=makeMutualStack(uid); if(mut)col.append(mut);
      const btns=el('div','grid grid-cols-2 gap-2');
      const ok=el('button','py-2 rounded-xl bg-blue-600 hover:bg-blue-500 text-white font-bold text-sm','Xác nhận'); ok.onclick=()=>acceptFriend(uid);
      const no=el('button','py-2 rounded-xl bg-[#242526] hover:bg-white/10 text-gray-200 font-bold text-sm','Xóa'); no.onclick=()=>root.child(`friendReqs/${me.uid}/${uid}`).remove();
      btns.append(ok,no); col.append(btns); row.append(av,col); body.append(row);
    });
    const sugUids=allOthers.filter(u=>!friendsMap[me.uid]?.[u]&&!friendReqs[u]&&!dismissedSug.has(u));
    if(sugUids.length){
      const pymkHd=el('div','font-extrabold text-base pt-3 border-t border-white/10 scroll-mt-20','Những người bạn có thể biết');
      pymkHd.id='pymkListSection';
      body.append(pymkHd);
      sugUids.forEach(uid=>{
        const u=users[uid]||{}, row=el('div','flex items-center gap-3 p-2 rounded-2xl hover:bg-white/5');
        const av=makeAvatar(uid,'w-14 h-14 text-lg cursor-pointer'); av.onclick=()=>openProfilePage(uid);
        const col=el('div','flex-1 min-w-0 space-y-1.5');
        const nm=el('div','font-bold text-sm truncate cursor-pointer hover:underline',u.name||'Người dùng'); nm.onclick=()=>openProfilePage(uid);
        col.append(nm); const mut=makeMutualStack(uid); if(mut)col.append(mut);
        const btns=el('div','grid grid-cols-2 gap-2');
        btns.append(makeFriendButton(uid,'py-1.5 rounded-xl font-bold text-xs'),(()=>{const rm=el('button','py-1.5 rounded-xl bg-[#242526] text-xs font-bold','Gỡ'); rm.onclick=()=>{dismissedSug.add(uid);onTab('reqs');}; return rm;})());
        col.append(btns); row.append(av,col); body.append(row);
      });
    }
    return;
  }

  const list=curTab==='online'?onlineList:[...allOthers].sort((a,b)=>(friendsMap[me.uid]?.[b]?1:0)-(friendsMap[me.uid]?.[a]?1:0));
  if(!list.length) return body.append(el('div','glass-card p-6 text-center text-xs text-gray-400',curTab==='online'?'Hiện không có ai đang hoạt động.':'Chưa có thành viên nào.'));
  list.forEach(uid=>{
    const u=users[uid]||{}, row=el('div','flex items-center justify-between gap-3 p-2 rounded-2xl hover:bg-white/5 cursor-pointer');
    row.onclick=()=>onChat(uid);
    const l=el('div','flex items-center gap-3 min-w-0 flex-1');
    const txt=el('div','min-w-0');
    txt.append(el('div','font-bold text-sm sm:text-base truncate',u.name||'Người dùng'),el('div','text-xs text-gray-400 truncate',subOf(uid,u)));
    l.append(makeAvatar(uid,'w-13 h-13 w-12 h-12 text-base'),txt);
    row.append(l,friendsMap[me.uid]?.[uid]?el('span','text-xs text-blue-400 font-bold shrink-0','Nhắn tin'):makeFriendButton(uid,'px-3 py-1.5 rounded-xl text-xs font-bold shrink-0'));
    row.lastChild.onclick=e=>{ e.stopPropagation(); if(friendsMap[me.uid]?.[uid]) onChat(uid); };
    body.append(row);
  });
}

function renderFriendsPage(){
  if(!me||viewMode!=='friends')return;
  const kw=($('friendsFilterSearch')?.value||'').trim().toLowerCase();
  const fpRow=$('fpTabAll')?.parentElement;
  if(fpRow) fpRow.classList.add('hidden');
  buildPeopleHubBody($('friendsPageBody'),friendsPageTab,t=>{ friendsPageTab=t; renderFriendsPage(); },uid=>openChat(uid),kw);
  if(window._scrollToPymk){
    window._scrollToPymk=false;
    setTimeout(()=>$('pymkListSection')?.scrollIntoView({behavior:'smooth',block:'start'}),120);
  }
}

function markAllNotifsRead(){ getNotifItems().forEach(x=>notifRead[x.id]=1); savePref('notifRead',notifRead); updateNotifBadge(); }
function buildNotifsHubBody(body, onOpenMessenger=null){
  body.replaceChildren();
  const items=getNotifItems(), fresh=items.filter(x=>!notifRead[x.id]), older=items.filter(x=>notifRead[x.id]);
  const drawGroup=(title,list)=>{
    if(!list.length)return;
    body.append(el('div','font-extrabold text-base pt-2 px-1',title));
    list.forEach(it=>{
      const u=users[it.uid]||{}, unread=!notifRead[it.id];
      const row=el('div',`flex items-start gap-3 p-2.5 rounded-2xl cursor-pointer ${unread?'bg-blue-500/10':'hover:bg-white/5'}`);
      const avWrap=el('div','relative shrink-0'); avWrap.append(makeAvatar(it.uid,'w-14 h-14 text-lg',false));
      const icMap={req:'bg-blue-600 fa-user-plus',communityReq:'bg-cyan-600 fa-users',msg:'bg-sky-500 fa-comment-dots',like:'bg-rose-500 fa-heart',storyReact:'bg-rose-500 fa-heart',cmt:'bg-emerald-500 fa-comment'};
      const badge=el('span',`absolute -bottom-0.5 -right-0.5 w-6 h-6 rounded-full text-[11px] text-white flex items-center justify-center border-2 border-[#0F1012] ${(icMap[it.type]||'bg-blue-600').split(' ')[0]}`);
      if(it.emoji) badge.textContent=it.emoji; else badge.innerHTML=`<i class="fas ${(icMap[it.type]||'fa-bell').split(' ')[1]}"></i>`;
      avWrap.append(badge);
      const txt=el('div','flex-1 min-w-0 text-sm');
      const line=el('div','break-words'); line.append(el('b','font-bold',u.name||'Người dùng'),' ',el('span','text-gray-300',it.text));
      txt.append(line,el('div',`text-xs mt-1 ${unread?'text-blue-400 font-semibold':'text-gray-500'}`,fmtTime(it.at)));
      if(it.type==='req'){
        const btns=el('div','flex gap-2 mt-2');
        const ok=el('button','bg-blue-600 text-white text-xs font-bold px-4 py-1.5 rounded-lg','Xác nhận'); ok.onclick=e=>{ e.stopPropagation(); notifRead[it.id]=1; savePref('notifRead',notifRead); acceptFriend(it.uid); updateNotifBadge(); };
        const no=el('button','bg-[#242526] text-gray-200 text-xs font-bold px-4 py-1.5 rounded-lg','Xóa'); no.onclick=e=>{ e.stopPropagation(); root.child(`friendReqs/${me.uid}/${it.uid}`).remove(); };
        btns.append(ok,no); txt.append(btns);
      }
      row.onclick=()=>{
        notifRead[it.id]=1; savePref('notifRead',notifRead); updateNotifBadge();
        if(it.type==='msg'){ if(onOpenMessenger) onOpenMessenger('u:'+it.uid); else openChat(it.uid); }
        else if(it.type==='communityReq') openCommunityDetail(it.gid,'admin');
        else if(it.type==='storyReact'&&it.sid&&stories[it.sid]) viewStory(it.sid,stories[it.sid]);
        else if(it.pid) openSinglePost(it.pid,me.uid);
        else openProfilePage(it.type==='req'?it.uid:me.uid);
      };
      row.append(avWrap,txt); body.append(row);
    });
  };
  drawGroup('Hôm nay',fresh);

  // Tóm tắt tin nhắn chưa đọc + Hoạt động đăng nhập gần đây
  const sessions=Object.values(users[me.uid]?.loginSessions||{}).sort((a,b)=>(b.at||0)-(a.at||0));
  if(sessions.length){
    const s0=sessions[0], row=el('div','flex items-center gap-3 p-2.5 rounded-2xl hover:bg-white/5 cursor-pointer');
    row.innerHTML=`<span class="w-12 h-12 rounded-full bg-[#242526] flex items-center justify-center text-lg text-gray-300 shrink-0"><i class="fas fa-info-circle"></i></span><div class="min-w-0 flex-1"><div class="text-sm font-bold">Hoạt động đăng nhập gần đây</div><div class="text-xs text-gray-400 truncate">${s0.device||'Trình duyệt'} · ${fmtTime(s0.at)}</div></div>`;
    row.onclick=()=>{ if(typeof openWhereLoggedInModal==='function') openWhereLoggedInModal(); };
    if(!older.length) body.append(el('div','font-extrabold text-base pt-2 px-1','Trước đó'));
    drawGroup('Trước đó',older);
    body.append(row);
  }else{
    drawGroup('Trước đó',older);
  }

  if(!items.length&&!sessions.length) body.append(el('div','glass-card p-6 text-center text-xs text-gray-400','Chưa có thông báo mới.'));

  // Những người bạn có thể biết
  const sugUids=Object.keys(users).filter(u=>u!==me.uid&&!friendsMap[me.uid]?.[u]&&!friendReqs[u]&&!isBlocked(u)).slice(0,8);
  if(sugUids.length){
    body.append(el('div','font-extrabold text-base pt-3 px-1','Những người bạn có thể biết'));
    sugUids.forEach(uid=>{
      const u=users[uid]||{}, mut=getMutualFriends(uid).length;
      const row=el('div','flex items-center justify-between gap-3 p-2 rounded-2xl hover:bg-white/5');
      const l=el('div','flex items-center gap-3 min-w-0 flex-1 cursor-pointer'); l.onclick=()=>openProfilePage(uid);
      const d=el('div','min-w-0'); d.append(el('div','font-bold text-sm truncate',u.name||'Người dùng'));
      if(mut) d.append(el('div','text-xs text-gray-400',`${mut} bạn chung`));
      l.append(makeAvatar(uid,'w-14 h-14 text-lg'),d);
      row.append(l,makeFriendButton(uid,'px-3.5 py-2 rounded-xl text-xs font-bold shrink-0'));
      body.append(row);
    });
  }
}
function openNotifsPage(){
  hideAllViews(); viewMode='notifs';
  $('notifPageLayout').classList.remove('hidden');
  document.querySelectorAll('.u041-tab').forEach(b=>b.classList.toggle('is-cur',b.dataset.mb==='notifs'));
  renderNotifsPage();
}
function renderNotifsPage(){
  if(!me||viewMode!=='notifs')return;
  buildNotifsHubBody($('notifPageBody')); return;
  const items=getNotifItems(), fresh=items.filter(x=>!notifRead[x.id]), older=items.filter(x=>notifRead[x.id]);
  if(!items.length){ body.append(el('div','glass-card p-8 text-center text-sm text-gray-400','Chưa có thông báo nào.')); return; }
  const drawGroup=(title,list)=>{
    if(!list.length)return;
    body.append(el('div','font-extrabold text-base pt-2 px-1',title));
    list.forEach(it=>{
      const u=users[it.uid]||{}, unread=!notifRead[it.id];
      const row=el('div',`flex items-start gap-3 p-2.5 rounded-2xl cursor-pointer ${unread?'bg-blue-500/10':'hover:bg-white/5'}`);
      const avWrap=el('div','relative shrink-0'); avWrap.append(makeAvatar(it.uid,'w-14 h-14 text-lg',false));
      const icMap={req:'bg-blue-600 fa-user-plus',groupReq:'bg-blue-600 fa-users',communityReq:'bg-cyan-600 fa-users',msg:'bg-sky-500 fa-comment-dots',like:'bg-rose-500 fa-heart',storyReact:'bg-rose-500 fa-heart',cmt:'bg-emerald-500 fa-comment'};
      const badge=el('span',`absolute -bottom-0.5 -right-0.5 w-6 h-6 rounded-full text-[11px] text-white flex items-center justify-center border-2 border-[#0F1012] ${(icMap[it.type]||'bg-blue-600').split(' ')[0]}`);
      if(it.emoji) badge.textContent=it.emoji; else badge.innerHTML=`<i class="fas ${(icMap[it.type]||'fa-bell').split(' ')[1]}"></i>`;
      avWrap.append(badge);
      const txt=el('div','flex-1 min-w-0 text-sm');
      const line=el('div','break-words'); line.append(el('b','font-bold',u.name||'Người dùng'),' ',el('span','text-gray-300',it.text));
      txt.append(line,el('div',`text-xs mt-1 ${unread?'text-blue-400 font-semibold':'text-gray-500'}`,fmtTime(it.at)));
      if(it.type==='req'){
        const btns=el('div','flex gap-2 mt-2');
        const ok=el('button','bg-blue-600 text-white text-xs font-bold px-4 py-1.5 rounded-lg','Xác nhận'); ok.onclick=e=>{ e.stopPropagation(); notifRead[it.id]=1; savePref('notifRead',notifRead); acceptFriend(it.uid); updateNotifBadge(); };
        const no=el('button','bg-[#242526] text-gray-200 text-xs font-bold px-4 py-1.5 rounded-lg','Xóa'); no.onclick=e=>{ e.stopPropagation(); root.child(`friendReqs/${me.uid}/${it.uid}`).remove(); };
        btns.append(ok,no); txt.append(btns);
      }else if(it.type==='groupReq'||it.type==='communityReq'){
        const base=it.type==='groupReq'?'groups':'communities';
        const btns=el('div','flex gap-2 mt-2');
        const ok=el('button','bg-blue-600 text-white text-xs font-bold px-4 py-1.5 rounded-lg','Duyệt');
        ok.onclick=async e=>{ e.stopPropagation(); notifRead[it.id]=1; savePref('notifRead',notifRead); await root.child(`${base}/${it.gid}/members/${it.uid}`).set(true); await root.child(`${base}/${it.gid}/pending/${it.uid}`).remove(); showToast('Đã duyệt thành viên vào nhóm','emerald'); updateNotifBadge(); };
        const no=el('button','bg-[#242526] text-gray-200 text-xs font-bold px-4 py-1.5 rounded-lg','Từ chối');
        no.onclick=async e=>{ e.stopPropagation(); await root.child(`${base}/${it.gid}/pending/${it.uid}`).remove(); showToast('Đã từ chối yêu cầu'); updateNotifBadge(); };
        btns.append(ok,no); txt.append(btns);
      }
      row.onclick=()=>{
        notifRead[it.id]=1; savePref('notifRead',notifRead); updateNotifBadge();
        if(it.type==='msg') openChat(it.uid);
        else if(it.type==='groupReq'){ openGroupChat(it.gid); setTimeout(()=>openGroupMembersModal(it.gid),120); }
        else if(it.type==='communityReq') openCommunityDetail(it.gid,'admin');
        else if(it.type==='storyReact'&&it.sid&&stories[it.sid]) viewStory(it.sid,stories[it.sid]);
        else if(it.pid) openSinglePost(it.pid,me.uid);
        else openProfilePage(it.type==='req'?it.uid:me.uid);
      };
      row.append(avWrap,txt); body.append(row);
    });
  };
  drawGroup('Mới',fresh); drawGroup('Hôm nay',older);
}
function toggleNotifMenu(anchor){
  const existing=document.querySelector('.notif-pan');
  document.querySelectorAll('.u074-pan,.chat-menu').forEach(x=>x.remove());
  if(existing) return;
  if(typeof closeAccountMenu==='function') closeAccountMenu();
  const pan=el('div','u074-pan notif-pan');
  const head=el('div','p-3.5 pb-2 space-y-2.5 border-b border-white/10 shrink-0');
  const topRow=el('div','flex items-center justify-between');
  topRow.append(el('h3','font-extrabold text-lg','Thông báo'));
  const markAll=el('button','text-xs font-semibold text-blue-400 hover:underline','Đánh dấu đã đọc');
  markAll.onclick=()=>{ getNotifItems().forEach(x=>notifRead[x.id]=1); savePref('notifRead',notifRead); updateNotifBadge(); drawNotifs(); };
  topRow.append(markAll);

  const tabs=el('div','flex gap-2');
  const tAll=el('button','px-3 py-1 rounded-full text-xs font-bold','Tất cả');
  const tUn=el('button','px-3 py-1 rounded-full text-xs font-bold','Chưa đọc');
  const syncTabs=()=>{
    tAll.className=`px-3 py-1 rounded-full text-xs font-bold ${notifTab==='all'?'bg-blue-600/25 text-blue-300':'text-gray-400 hover:bg-white/5'}`;
    tUn.className=`px-3 py-1 rounded-full text-xs font-bold ${notifTab==='unread'?'bg-blue-600/25 text-blue-300':'text-gray-400 hover:bg-white/5'}`;
  };
  tAll.onclick=e=>{ e.stopPropagation(); notifTab='all'; syncTabs(); drawNotifs(); };
  tUn.onclick=e=>{ e.stopPropagation(); notifTab='unread'; syncTabs(); drawNotifs(); };
  tabs.append(tAll,tUn); head.append(topRow,tabs); pan.append(head);

  const body=el('div','p-2 overflow-y-auto no-scrollbar space-y-1 flex-1');
  pan.append(body);

  function drawNotifs(){
    body.replaceChildren();
    const items=getNotifItems().filter(x=>notifTab==='all'||!notifRead[x.id]);
    if(!items.length){ body.append(el('div','text-xs text-gray-400 py-8 text-center',notifTab==='unread'?'Bạn đã đọc hết thông báo.':'Chưa có thông báo mới.')); return; }
    items.forEach(it=>{
      const u=users[it.uid]||{}, unread=!notifRead[it.id];
      const row=el('div',`flex items-start gap-3 p-2.5 rounded-xl hover:bg-white/5 cursor-pointer transition ${unread?'':'opacity-75'}`);
      const avWrap=el('div','relative shrink-0');
      avWrap.append(makeAvatar(it.uid,'w-11 h-11 text-sm',false));
      const icMap={req:'bg-blue-600 fa-user-plus',groupReq:'bg-blue-600 fa-users',communityReq:'bg-cyan-600 fa-users',msg:'bg-sky-500 fa-comment-dots',like:'bg-rose-500 fa-thumbs-up',storyReact:'bg-rose-500 fa-heart',cmt:'bg-emerald-500 fa-comment'};
      const badge=el('span',`absolute -bottom-0.5 -right-0.5 w-5 h-5 rounded-full text-[10px] text-white flex items-center justify-center border-2 border-[#18191B] ${(icMap[it.type]||'bg-blue-600').split(' ')[0]}`);
      if(it.emoji) badge.textContent=it.emoji; else badge.innerHTML=`<i class="fas ${(icMap[it.type]||'fa-bell').split(' ')[1]}"></i>`;
      avWrap.append(badge);

      const txt=el('div','flex-1 min-w-0 text-xs leading-snug');
      const line=el('div','break-words');
      line.append(el('b','font-bold text-gray-100',u.name||'Người dùng'),' ',el('span','text-gray-300',it.text));
      txt.append(line, el('div',`text-[11px] mt-1 ${unread?'text-blue-400 font-semibold':'text-gray-500'}`,fmtTime(it.at)));

      if(it.type==='req'){
        const btns=el('div','flex gap-1.5 mt-2');
        const ok=el('button','bg-blue-600 hover:bg-blue-500 text-white text-xs font-semibold px-3 py-1 rounded-lg','Xác nhận');
        ok.onclick=e=>{ e.stopPropagation(); notifRead[it.id]=1; savePref('notifRead',notifRead); acceptFriend(it.uid,pan); updateNotifBadge(); };
        const no=el('button','bg-[#242526] hover:bg-white/10 text-gray-300 text-xs font-semibold px-3 py-1 rounded-lg','Xóa');
        no.onclick=e=>{ e.stopPropagation(); root.child(`friendReqs/${me.uid}/${it.uid}`).remove().then(()=>drawNotifs()); };
        btns.append(ok,no); txt.append(btns);
      }else if(it.type==='groupReq'||it.type==='communityReq'){
        const base=it.type==='groupReq'?'groups':'communities';
        const btns=el('div','flex gap-1.5 mt-2');
        const ok=el('button','bg-blue-600 hover:bg-blue-500 text-white text-xs font-semibold px-3 py-1 rounded-lg','Duyệt');
        ok.onclick=async e=>{ e.stopPropagation(); notifRead[it.id]=1; savePref('notifRead',notifRead); await root.child(`${base}/${it.gid}/members/${it.uid}`).set(true); await root.child(`${base}/${it.gid}/pending/${it.uid}`).remove(); showToast('Đã duyệt thành viên vào nhóm','emerald'); updateNotifBadge(); drawNotifs(); };
        const no=el('button','bg-[#242526] hover:bg-white/10 text-gray-300 text-xs font-semibold px-3 py-1 rounded-lg','Từ chối');
        no.onclick=async e=>{ e.stopPropagation(); await root.child(`${base}/${it.gid}/pending/${it.uid}`).remove(); showToast('Đã từ chối yêu cầu'); updateNotifBadge(); drawNotifs(); };
        btns.append(ok,no); txt.append(btns);
      }

      row.onclick=()=>{
        notifRead[it.id]=1; savePref('notifRead',notifRead);
        updateNotifBadge(); pan.remove();
        if(it.type==='msg') openChat(it.uid);
        else if(it.type==='groupReq'){ openGroupChat(it.gid); setTimeout(()=>openGroupMembersModal(it.gid),120); }
        else if(it.type==='communityReq') openCommunityDetail(it.gid,'admin');
        else if(it.type==='storyReact'&&it.sid&&stories[it.sid]) viewStory(it.sid,stories[it.sid]);
        else if(it.pid) openSinglePost(it.pid,me.uid);
        else openProfilePage(it.type==='req'?it.uid:me.uid);
      };
      row.append(avWrap,txt);
      if(unread) row.append(el('span','w-2.5 h-2.5 rounded-full bg-blue-500 shrink-0 self-center'));
      body.append(row);
    });
  }

  syncTabs(); drawNotifs();
  positionMenu(pan, anchor.getBoundingClientRect(), anchor.closest('#mobileBottomNav')!=null, 36);
  setTimeout(()=>document.addEventListener('click',function h(e){
    if(!document.body.contains(pan)){ document.removeEventListener('click',h); return; }
    if(!pan.contains(e.target)&&!anchor.contains(e.target)){ pan.remove(); document.removeEventListener('click',h); }
  }),50);
}