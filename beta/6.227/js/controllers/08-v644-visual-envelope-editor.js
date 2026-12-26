
(()=>{
 'use strict';
 const $=id=>document.getElementById(id);
 const panel=$('panel-envelope'),section=panel?.querySelector('.panel-body>.section');
 if(!panel||!section||!$('adsrShape'))return;
 const advanced=document.createElement('details');advanced.className='envelope-advanced';
 const heading=document.createElement('summary');heading.textContent='Spawn & chord articulation · advanced';
 advanced.append(heading);section.parentElement.insertBefore(advanced,section);advanced.append(section);
 // The old articulation settings remain intact, but are no longer the main editor.
 const intro=document.createElement('p');intro.className='env-intro';intro.textContent='Drag anywhere near the curve to sculpt live ADSR. Same envelope as keyboard ADSR mode.';
 panel.querySelector('.panel-body').insertBefore(intro,advanced);
 const sculpt=document.createElement('div');sculpt.className='adsr-sculpture';sculpt.innerHTML=`
  <div class="adsr-sculpture-top"><span class="env-shape-title">⌁ ENVELOPE · LIVE ADSR</span><span class="adsr-sculpture-time" id="envLiveTime">A .15 · R 2.5s</span></div>
  <svg id="envelopeEditorSvg" viewBox="0 0 320 116" preserveAspectRatio="none" role="group" tabindex="0" aria-label="Drag ADSR curve: attack, decay, sustain, release">
    <path class="adsr-grid" d="M8 16H312 M8 54H312 M8 96H312"/>
    <path class="adsr-fill" id="envLiveFill"/>
    <path class="adsr-curve" id="envLiveLine"/>
    <g id="envLiveHandles"></g>
  </svg>
  <div class="adsr-sculpture-values" id="envLiveReadout">A .15s · D .65s · S 80% · R 2.5s</div>
  <div class="env-value-note"><span>DRAG CURVE / POINTS</span><b>ATTACK · DECAY · SUSTAIN · RELEASE</b></div>`;
 panel.querySelector('.panel-body').insertBefore(sculpt,intro);
 const svg=$('envelopeEditorSvg'),ns='http://www.w3.org/2000/svg';
 const names=['attack','decay','sustain','release'];
 const circles={};
 for(const name of names){const c=document.createElementNS(ns,'circle');c.classList.add('adsr-point');c.dataset.envPart=name;c.setAttribute('r','7.5');c.setAttribute('tabindex','0');c.setAttribute('role','slider');c.setAttribute('aria-label',name+' envelope');$('envLiveHandles').append(c);circles[name]=c;}
 function render(){
  if(typeof adsrPoints!=='function')return;
  const p=adsrPoints();const path='M'+p.map(v=>v.x.toFixed(2)+','+v.y.toFixed(2)).join(' L');
  $('envLiveLine').setAttribute('d',path);$('envLiveFill').setAttribute('d',path+' L308,96 L12,96 Z');
  const coords={attack:p[1],decay:p[2],sustain:p[3],release:p[4]};
  for(const name of names){const c=circles[name];c.setAttribute('cx',coords[name].x);c.setAttribute('cy',coords[name].y);}
  $('envLiveReadout').textContent=$('adsrShapeValues')?.textContent||'';
  $('envLiveTime').textContent=$('adsrQuickTime')?.textContent||'';
 }
 // Original SVG edits and panel edits are both views of the same ADSR settings.
 const origin=$('adsrShapeLine');if(origin&&typeof MutationObserver!=='undefined')new MutationObserver(render).observe(origin,{attributes:true,attributeFilter:['d']});
 let drag=null;
 function pos(e){const r=svg.getBoundingClientRect();return{x:(e.clientX-r.left)*320/Math.max(1,r.width),y:(e.clientY-r.top)*116/Math.max(1,r.height)};}
 function closestPart(e){const own=e.target.closest?.('[data-env-part]');if(own)return own.dataset.envPart;
  const pt=pos(e),p=adsrPoints();const nodes={attack:p[1],decay:p[2],sustain:p[3],release:p[4]};
  return names.reduce((best,name)=>Math.hypot(nodes[name].x-pt.x,nodes[name].y-pt.y)<Math.hypot(nodes[best].x-pt.x,nodes[best].y-pt.y)?name:best,'attack');
 }
 svg.addEventListener('pointerdown',e=>{if(e.button!==0)return;e.preventDefault();drag={part:closestPart(e),x:e.clientX,y:e.clientY,id:e.pointerId};svg.setPointerCapture(e.pointerId)});
 svg.addEventListener('pointermove',e=>{if(!drag||e.pointerId!==drag.id)return;e.preventDefault();const r=svg.getBoundingClientRect();const dx=(e.clientX-drag.x)*320/Math.max(1,r.width),dy=(e.clientY-drag.y)*116/Math.max(1,r.height);changeAdsrHandle(drag.part,dx,dy);drag.x=e.clientX;drag.y=e.clientY;render()});
 for(const event of ['pointerup','pointercancel','lostpointercapture'])svg.addEventListener(event,()=>drag=null);
 svg.addEventListener('keydown',e=>{if(!['ArrowUp','ArrowDown','ArrowLeft','ArrowRight'].includes(e.key))return;e.preventDefault();const part=e.target.dataset?.envPart||'sustain';const d=e.shiftKey?16:5;changeAdsrHandle(part,e.key==='ArrowRight'?d:e.key==='ArrowLeft'?-d:0,e.key==='ArrowDown'?d:e.key==='ArrowUp'?-d:0);render()});
 render();
 // This icon is a real toggle and stays consistent when dock or close buttons are used.
 const quick=document.querySelector('[data-quick="envelope"]'),dock=[...document.querySelectorAll('.desktop-dock button')].find(b=>b.textContent.trim()==='Envelope');
 const sync=()=>quick?.setAttribute('aria-pressed',String(dock?.getAttribute('aria-pressed')==='true'));
 dock?.addEventListener('click',()=>requestAnimationFrame(sync));panel.querySelectorAll('.winbuttons button').forEach(b=>b.addEventListener('click',()=>requestAnimationFrame(sync)));sync();
 const fx=document.querySelector('[data-quick="fx"]'),fxDock=[...document.querySelectorAll('.desktop-dock button')].find(b=>b.textContent.trim()==='FX');
 const syncFX=()=>fx?.setAttribute('aria-pressed',String(fxDock?.getAttribute('aria-pressed')==='true'));
 fxDock?.addEventListener('click',()=>requestAnimationFrame(syncFX));$('panel-fx')?.querySelectorAll('.winbuttons button').forEach(b=>b.addEventListener('click',()=>requestAnimationFrame(syncFX)));syncFX();
 // Clear keyboard feedback for mouse-controlled performance.
 const key=document.querySelector('[data-quick="keys"]');
 if(key){
  key.setAttribute('aria-label','Show or hide keyboard');key.setAttribute('aria-controls','fieldKeys');
  key.setAttribute('aria-expanded','false');key.removeAttribute('aria-pressed');key.removeAttribute('title');
 }
})();
