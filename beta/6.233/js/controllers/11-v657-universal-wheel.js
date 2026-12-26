
/* Shared wheel/trackpad adjustment for controls not already owning a wheel gesture.
   Never bind to scroll containers; use delegated events for dynamically generated sliders.
   Wheel over empty panel space still scrolls normally. */
(()=>{
 'use strict';
 const skip='[data-main-wave], .gravity-wheel, .step-dial, .outer-nebula, .cosmic-encoder, .mobile-bloom-track, .wheel-value-toast';
 const exclude='[hidden], [disabled], .mapping-row select, #audioInputDevice';
 const tuned={
  spawnAttack:.05,mobileAttack:.05,quickReleaseTime:.2,releaseSec:.2,
  mainChordGlide:2,keyboardGlide:2,mainChordBloom:1,keyboardBloom:1,
  djFilter:1,perfDelayMix:1,perfDelayFeedback:1,quickGravityAmount:1,gravity:1,
  mainBpm:1,spawnSpread:1,selectionSpread:1,
  audioInputGap:20,audioInputHold:20,audioInputThreshold:1,
  sweepTailAmount:1,sweepTailFeedback:1
 };
 const toast=document.createElement('div');toast.className='wheel-value-toast';toast.setAttribute('aria-hidden','true');document.body.appendChild(toast);
 let hideTimer=0;
 function info(el){
  const context=el.closest('label,.drag-value,.dj-filter,.delay-controls,.sweep-tail-controls,.gravity-range,.fx-console,.section');
  const label=el.getAttribute('aria-label')||context?.querySelector('label.field span,.drag-value label span')?.textContent?.trim()||el.id.replace(/([a-z])([A-Z])/g,'$1 $2');
  let value='';
  if(el.tagName==='SELECT')value=el.selectedOptions?.[0]?.textContent?.trim()||el.value;
  else if(el.matches('[data-fx-fader]'))value=el.getAttribute('aria-valuenow')+'%';
  else if(el.id==='tempoWheel')value=el.getAttribute('aria-valuenow')+' BPM';
  else if(el.type==='range'||el.type==='number'){
   const output=el.closest('label')?.querySelector('output')||el.parentElement?.querySelector('output');
   value=(output?.textContent||'').trim();
   if(!value||value===label)value=el.value;
  } else value=el.value||'';
  return (label?label+': ':'')+value;
 }
 function show(el){
  const r=el.getBoundingClientRect();
  const x=Math.min(window.innerWidth-65,Math.max(65,r.left+r.width/2));
  const y=Math.max(36,r.top-5);
  toast.textContent=info(el);toast.style.left=x+'px';toast.style.top=y+'px';toast.classList.add('visible');
  clearTimeout(hideTimer);hideTimer=setTimeout(()=>toast.classList.remove('visible'),660);
 }
 const accum=new WeakMap();
 const defaults=new WeakMap();
 function numeric(el,e){
  const min=el.min===''?0:Number(el.min),max=el.max===''?100:Number(el.max);
  if(!Number.isFinite(min)||!Number.isFinite(max)||max<=min)return false;
  const baseStep=el.step==='any'?0.01:Math.max(Number(el.step)||1,0.000001);
  const range=max-min;
  // Use native increments for fine ranges. Larger ranges never jump more than ~1% per notch.
  const natural=range<=1?.01:range<=10?.05:range<=50?.25:range<=150?1:range<=300?1:Math.max(1,range/150);
  const target=tuned[el.id]||Math.max(baseStep,natural);
  const fine=e.shiftKey?Math.max(baseStep,target/5):target;
  const coarse=e.altKey?Math.max(baseStep,target*4):fine;
  const step=Math.max(baseStep,coarse);
  const normalized=(e.deltaMode===1?e.deltaY*15:e.deltaMode===2?e.deltaY*450:e.deltaY);
  const previous=accum.get(el)||0;
  const next=previous+(-normalized/85);
  const units=next>0?Math.floor(next):Math.ceil(next);
  accum.set(el,Math.max(-1,Math.min(1,next-units)));
  if(!units)return true;
  const current=Number(el.value);
  if(!Number.isFinite(current))return true;
  const precision=Math.min(6,Math.max(0,((String(baseStep).split('.')[1]||'').length)));
  const desired=Math.max(min,Math.min(max,current+Math.max(-4,Math.min(4,units))*step));
  // Align to the actual HTML input grid to ensure Chrome/Safari agree.
  const aligned=Math.max(min,Math.min(max,Math.round((desired-min)/baseStep)*baseStep+min));
  const val=Number(aligned.toFixed(precision));
  if(Math.abs(val-current)>baseStep/1000){
   el.value=String(val);
   el.dispatchEvent(new Event('input',{bubbles:true}));
   el.dispatchEvent(new Event('change',{bubbles:true}));
   show(el);
  }
  return true;
 }
 function select(el,e){
  const options=Array.from(el.options).filter(o=>!o.disabled&&!o.hidden);
  if(options.length<2)return false;
  const normalized=e.deltaMode===1?e.deltaY*15:e.deltaMode===2?e.deltaY*450:e.deltaY;
  const next=(accum.get(el)||0)+normalized/85;
  const units=next>0?Math.floor(next):Math.ceil(next);
  accum.set(el,Math.max(-1,Math.min(1,next-units)));
  if(!units)return true;
  const i=options.findIndex(o=>o.value===el.value);
  const nextIndex=Math.max(0,Math.min(options.length-1,Math.max(0,i)+Math.sign(units)));
  if(options[nextIndex].value!==el.value){
   el.value=options[nextIndex].value;
   el.dispatchEvent(new Event('input',{bubbles:true}));
   el.dispatchEvent(new Event('change',{bubbles:true}));show(el);
  }
  return true;
 }
 // An FX fader already supports drag and arrows, but not the wheel.
 function fx(el,e){
  if(typeof setFxAmount!=='function')return false;
  const n=e.deltaMode===1?e.deltaY*15:e.deltaMode===2?e.deltaY*450:e.deltaY;
  const total=(accum.get(el)||0)-n/85;
  const steps=total>0?Math.floor(total):Math.ceil(total);
  accum.set(el,Math.max(-1,Math.min(1,total-steps)));
  if(steps){setFxAmount(el.dataset.fxFader,Number(el.getAttribute('aria-valuenow'))+Math.max(-4,Math.min(4,steps))*(e.shiftKey?.2:e.altKey?4:1));show(el)}
  return true;
 }
 function tempo(el,e){
  const bp=document.getElementById('mainBpm');if(!bp)return false;
  const n=e.deltaMode===1?e.deltaY*15:e.deltaMode===2?e.deltaY*450:e.deltaY;
  const total=(accum.get(el)||0)-n/85;const steps=total>0?Math.floor(total):Math.ceil(total);
  accum.set(el,Math.max(-1,Math.min(1,total-steps)));
  if(steps){bp.value=String(Math.max(30,Math.min(240,(Number(bp.value)||90)+Math.max(-4,Math.min(4,steps))*(e.shiftKey?1:e.altKey?5:1))));bp.dispatchEvent(new Event('input',{bubbles:true}));bp.dispatchEvent(new Event('change',{bubbles:true}));document.getElementById('tempoWheelText').textContent=bp.value;el.setAttribute('aria-valuenow',bp.value);show(el)}
  return true;
 }
 document.addEventListener('wheel',e=>{
  if(e.ctrlKey||e.metaKey||!e.target.closest||e.target.closest(skip))return;
  const el=e.target.closest('input[type="range"],input[type="number"],select,[data-fx-fader],#tempoWheel');
  if(!el||el.closest(exclude)||el.disabled||el.getClientRects().length===0)return;
  // Clicking/dragging the main scroll area continues to scroll; only hovering a control edits it.
  const eligible=el.matches('[data-fx-fader]')||el.id==='tempoWheel'||el.matches('select')||el.matches('input[type="range"],input[type="number"]');
  if(!eligible)return;
  e.preventDefault();e.stopPropagation();
  if(el.matches('[data-fx-fader]'))fx(el,e);
  else if(el.id==='tempoWheel')tempo(el,e);
  else if(el.tagName==='SELECT')select(el,e);
  else numeric(el,e);
 },{passive:false});
 // Option+double click restores a slider's startup value. Ordinary double click still acts normally.
 document.addEventListener('pointerover',e=>{
  const el=e.target.closest?.('input[type="range"]');if(el&&!defaults.has(el))defaults.set(el,el.defaultValue||el.value);
 },{passive:true});
 document.addEventListener('dblclick',e=>{
  const el=e.target.closest?.('input[type="range"]');if(!e.altKey||!el||!defaults.has(el)||el.id==='djFilter')return;
  e.preventDefault();el.value=defaults.get(el);el.dispatchEvent(new Event('input',{bubbles:true}));el.dispatchEvent(new Event('change',{bubbles:true}));show(el);
 });
})();
