
(()=>{
 const redButtons=[document.querySelector('[data-quick="all"]'),document.getElementById('releaseAll'),document.querySelector('[data-quick="release"]'),document.getElementById('release')].filter(Boolean);
 const selectedButton=b=>b.id==="release"||b.dataset.quick==="release";
 const main=document.getElementById('releaseSec'),quick=document.getElementById('quickReleaseTime');
 if(!redButtons.length||!main)return;
 const hud=document.createElement('div');hud.className='xy-release-hold-hud';hud.hidden=true;hud.setAttribute('role','status');
 hud.innerHTML='<div class="release-hud-label">GLOBAL RELEASE</div><div class="release-hud-time">12.0 s</div><div class="release-hud-help">Drag ↑ longer · ↓ shorter</div>';
 document.body.append(hud);
 const fmt=v=>v.toFixed(1)+' s';
 const update=v=>{
  const value=Math.min(60,Math.max(1,Math.round(v*10)/10));
  main.value=String(Math.max(Number(main.min)||1,value));
  main.dispatchEvent(new Event('input',{bubbles:true}));
  // The other release slider historically updates state without synchronizing the main field.
  // Keep the new gesture's chosen duration visible in both controls where possible.
  if(quick){quick.value=String(Math.min(Number(quick.max)||30,value));quick.dispatchEvent(new Event('input',{bubbles:true}));}
  // For releases beyond the quick control's range, restore the requested master duration.
  if(value>Number(quick?.max||60)){main.value=String(value);main.dispatchEvent(new Event('input',{bubbles:true}));}
  hud.querySelector('.release-hud-time').textContent=fmt(value);
  return value;
 };
 let session=null,hideTimer=null;
 const hide=()=>{hud.hidden=true};
 const show=(b)=>{clearTimeout(hideTimer);hud.querySelector('.release-hud-label').textContent=selectedButton(b)?'SELECTED RELEASE':'GLOBAL RELEASE';hud.dataset.releaseKind=selectedButton(b)?'selected':'all';if(selectedButton(b)){const c=getComputedStyle(b);hud.style.setProperty('--selected-release-color',c.color);hud.style.setProperty('--selected-release-border',c.borderColor);hud.style.setProperty('--selected-release-bg',c.backgroundColor==='rgba(0, 0, 0, 0)'?'#192d30':c.backgroundColor);}hud.hidden=false;const r=b.getBoundingClientRect();hud.style.left=Math.max(72,Math.min(innerWidth-72,r.left+r.width/2))+'px';hud.style.top=Math.max(76,r.top-9)+'px';};
 const finish=(performRelease=false)=>{if(!session)return;const wasActive=session.active,selected=selectedButton(session.button);clearTimeout(session.timer);session.button.classList.remove('release-holding');if(wasActive){hideTimer=setTimeout(hide,650);}else hide();session=null;if(wasActive&&performRelease){if(selected)releaseSelected();else releaseAll();}};
 for(const button of redButtons){
  button.title+=' · hold / drag to set release (1–60 s), let go to release';
  button.addEventListener('pointerdown',e=>{
   if(e.button!==0||session)return;
   clearTimeout(hideTimer);
   const startVal=Number(main.value)||12;
   session={button,pointerId:e.pointerId,startY:e.clientY,startVal,active:false,timer:null};
   const current=session;
   current.timer=setTimeout(()=>{if(session!==current)return;current.active=true;try{button.setPointerCapture(current.pointerId)}catch(_){}button.classList.add('release-holding');show(button);hud.querySelector('.release-hud-time').textContent=fmt(startVal);},360);
  },true);
  button.addEventListener('pointermove',e=>{
   if(!session||session.button!==button||e.pointerId!==session.pointerId)return;
   if(!session.active){if(Math.abs(e.clientY-session.startY)<9)return;clearTimeout(session.timer);session.active=true;try{button.setPointerCapture(session.pointerId)}catch(_){}button.classList.add('release-holding');show(button);}
   e.preventDefault();update(session.startVal+(session.startY-e.clientY)*.18);
  },true);
  button.addEventListener('pointerup',e=>{
   if(!session||session.button!==button)return;
   if(session.active){button.dataset.releaseSuppress='1';setTimeout(()=>{if(button.dataset.releaseSuppress==='1')button.dataset.releaseSuppress='';},0);e.preventDefault();}
   finish(true);
  },true);
  button.addEventListener('pointercancel',()=>finish(false),true);
  button.addEventListener('click',e=>{if(button.dataset.releaseSuppress==='1'){button.dataset.releaseSuppress='';e.preventDefault();e.stopImmediatePropagation();}},true);
  button.addEventListener('keydown',e=>{if(e.key==='ArrowUp'||e.key==='ArrowDown'){e.preventDefault();show(button);update((Number(main.value)||12)+(e.key==='ArrowUp'?.5:-.5));hideTimer=setTimeout(hide,900);}},true);
 }
})();
