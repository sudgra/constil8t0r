
(()=>{
 'use strict';
 const $=id=>document.getElementById(id);
 const button=document.querySelector('[data-quick="harmony"]');
 const stage=$('sky')?.closest('.stage-center');
 const main=$('harmonyQuickPreset');
 if(!button||!stage||!main)return;
 const pop=document.createElement('section');pop.className='xy-harmony-launcher';pop.hidden=true;
 pop.setAttribute('aria-label','Quick chord progression launcher');
 pop.innerHTML=`<div class="launch-head"><span>♫ QUICK PROGRESSION</span><button type="button" class="launch-close" title="Close">✕</button></div>
 <select class="launch-select" aria-label="Chord progression preset"></select>
 <div class="launch-hint">Scroll over preset to browse · launch instantly</div>
 <div class="launch-actions"><button type="button" class="launch-play">▶ Load &amp; Play</button><button type="button" class="launch-pause">Ⅱ</button><button type="button" class="launch-stop">■</button></div>
 <div class="launch-footer"><span class="launch-state" role="status">Ready</span><button type="button" class="launch-studio" title="Open full Harmony Studio">Open Studio ↗</button></div>`;
 stage.append(pop);
 const select=pop.querySelector('.launch-select');
 const play=pop.querySelector('.launch-play'),pause=pop.querySelector('.launch-pause'),stop=pop.querySelector('.launch-stop'),status=pop.querySelector('.launch-state');
 select.innerHTML=main.innerHTML;
 const sync=()=>{if(select.value!==main.value&&pop.hidden)select.value=main.value;
  const k=state.keyboard;
  pause.disabled=!k.playing;stop.disabled=!k.playing;
  pause.textContent=k.paused?'▶':'Ⅱ';
  play.textContent=k.paused?'▶ Resume':'▶ Load & Play';
 };
 function position(){
  if(pop.hidden)return;
  // Position beside the actual toolbar button, not fixed pixels, for Normal, XL and Fullscreen.
  const s=stage.getBoundingClientRect(),b=button.getBoundingClientRect();
  const width=pop.offsetWidth||295,height=pop.offsetHeight||184;
  const cx=b.left+b.width/2-s.left;
  const x=Math.max(7,Math.min(s.width-width-7,cx-width/2));
  const spaceAbove=b.top-s.top;
  const spaceBelow=s.bottom-b.bottom;
  let y=spaceAbove>=height+12 ? spaceAbove-height-9 : (spaceBelow>=height+12 ? b.bottom-s.top+9 : Math.max(7,Math.min(s.height-height-7,spaceAbove-height-9)));
  y=Math.max(6,Math.min(Math.max(6,s.height-height-6),y));
  pop.style.left=Math.round(x)+'px';pop.style.top=Math.round(y)+'px';
 }
 function close(){pop.hidden=true;button.setAttribute('aria-expanded','false');button.setAttribute('aria-pressed','false');}
 function toggle(){
  if(!pop.hidden){close();return;}
  // Keep the large studio closed while using the lightweight launcher.
  const panel=$('panel-harmony');
  if(panel&&!panel.classList.contains('is-hidden')&&!panel.classList.contains('is-collapsed')){
   const dockButton=[...document.querySelectorAll('.desktop-dock button')].find(b=>b.textContent.trim()==='Harmony');
   if(dockButton)dockButton.click();else panel.classList.add('is-hidden');
  }
  select.value=main.value;
  for(const id of ['xySpawnPicker','xyConstellationPicker'])if($(id))$(id).hidden=true;
  pop.hidden=false;button.setAttribute('aria-expanded','true');button.setAttribute('aria-pressed','true');sync();requestAnimationFrame(position);
 }
 window.__toggleHarmonyPresetMini=toggle;window.__closeHarmonyPresetMini=close;
 pop.querySelector('.launch-close').onclick=close;
 select.onchange=()=>{status.textContent='Ready · '+select.selectedOptions[0]?.textContent;};
 let wheelSum=0,lastWheel=0;
 select.addEventListener('wheel',e=>{
  e.preventDefault();e.stopPropagation();
  const now=performance.now();if(now-lastWheel>260)wheelSum=0;lastWheel=now;
  wheelSum+=e.deltaY;
  if(Math.abs(wheelSum)<23)return;
  const dir=Math.sign(wheelSum);wheelSum=0;
  select.selectedIndex=(select.selectedIndex+dir+select.options.length)%select.options.length;
  select.dispatchEvent(new Event('change',{bubbles:true}));
 },{passive:false});
 play.onclick=()=>{
  // Reuse the same, tested transport as Harmony Studio, including its loaded-preset tracking.
  if(state.keyboard.paused&&main.value===select.value)pauseSequence();
  else requestTemplate(select.value,true);
  status.textContent=state.keyboard.playing?'Playing':'Ready';sync();
 };
 pause.onclick=()=>{$('harmonyQuickPause')?.click();status.textContent=state.keyboard.paused?'Paused':'Playing';sync()};
 stop.onclick=()=>{$('harmonyQuickStop')?.click();status.textContent='Stopped';sync()};
 pop.querySelector('.launch-studio').onclick=()=>{
  close();
  const panel=$('panel-harmony');if(!panel)return;
  const visible=!panel.classList.contains('is-hidden')&&!panel.classList.contains('is-collapsed');
  if(!visible){const dockButton=[...document.querySelectorAll('.desktop-dock button')].find(b=>b.textContent.trim()==='Harmony');if(dockButton)dockButton.click();else panel.classList.remove('is-hidden');}
 };
 document.addEventListener('pointerdown',e=>{if(!pop.hidden&&!pop.contains(e.target)&&!button.contains(e.target))close()},true);
 stage.querySelectorAll('.xy-performance-bar [data-quick]:not([data-quick="harmony"])').forEach(el=>el.addEventListener('click',close));
 document.querySelectorAll('.desktop-dock button').forEach(el=>el.addEventListener('click',close));
 window.addEventListener('resize',()=>requestAnimationFrame(position),{passive:true});
 document.addEventListener('fullscreenchange',()=>requestAnimationFrame(position));
 $('xySizeToggle')?.addEventListener('click',()=>requestAnimationFrame(()=>requestAnimationFrame(position)));
 if('ResizeObserver'in window)new ResizeObserver(()=>requestAnimationFrame(position)).observe(stage);
 if('MutationObserver'in window)new MutationObserver(sync).observe($('mainPlay'),{childList:true,subtree:true,characterData:true});
})();
