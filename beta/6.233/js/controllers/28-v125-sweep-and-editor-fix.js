
(()=>{
 const old=document.getElementById('djAutoReturn');if(!old)return;
 const controls=document.createElement('div');controls.id='filterSweepControls';
 controls.innerHTML='<button type="button" class="sweep-left" title="Sweep toward low-pass · click again to stop">◀ CLOSE</button><div class="sweep-time-wrap"><input id="filterSweepSeconds" type="text" inputmode="numeric" role="spinbutton" aria-valuemin="1" aria-valuemax="120" aria-valuenow="12" value="12" aria-label="Filter sweep duration in seconds" title="Scroll or drag vertically · arrows for ±1 second"/><span class="sweep-unit">sec</span></div><button type="button" class="sweep-right" title="Sweep toward high-pass · click again to stop">OPEN ▶</button>';
 old.replaceWith(controls);const left=controls.querySelector('.sweep-left'),right=controls.querySelector('.sweep-right'),duration=controls.querySelector('input');
 let frame=0;const limit=n=>Math.max(1,Math.min(120,Number(n)||12));
 manualFilter($('djFilter'),()=>!!frame,()=>window.__stopFilterSweep(),()=>state.performance.filter);
 window.__stopFilterSweep=()=>{if(frame)cancelAnimationFrame(frame);frame=0;window.__filterSweepRunning=false;window.__refreshFilterSweep?.();};
 window.__refreshFilterSweep=()=>{const v=state.performance.filter;left.textContent=window.__filterSweepRunning?'■ STOP':'◀ CLOSE';right.textContent=window.__filterSweepRunning?'■ STOP':'OPEN ▶';left.disabled=!window.__filterSweepRunning&&v<=-100;right.disabled=!window.__filterSweepRunning&&v>=100;left.title=v>0?'Close high-pass toward flat':'Close low-pass';right.title=v<0?'Open low-pass toward flat':'Open high-pass';};
 function sweep(direction){if(window.__filterSweepRunning){window.__stopFilterSweep();return}const from=state.performance.filter,target=filterDestination(from,direction);if(from===target)return;const start=performance.now(),dur=limit(duration.value)*1000;duration.value=String(limit(duration.value));window.__filterSweepRunning=true;window.__refreshFilterSweep();
  const run=t=>{if(!window.__filterSweepRunning)return;const u=Math.min(1,(t-start)/dur),ease=u*u*(3-2*u);state.performance.filter=from+(target-from)*ease;refreshPerformanceAudio();refreshPerformanceUI();if(u<1)frame=requestAnimationFrame(run);else{frame=0;window.__stopFilterSweep();}};frame=requestAnimationFrame(run);
 }
 left.addEventListener('click',()=>sweep(-1));right.addEventListener('click',()=>sweep(1));
 // The duration dial is intentionally separate from an ongoing sweep: edits affect the NEXT sweep only.
 window.bindSweepDuration=duration=>{
 const setDuration=v=>{const n=Math.round(limit(v));duration.value=String(n);duration.setAttribute('aria-valuenow',String(n));};
 let scrollAccumulator=0,scrollDirection=0,lastWheel=0;
 duration.addEventListener('wheel',e=>{e.preventDefault();const now=performance.now();if(now-lastWheel>360)scrollAccumulator=0;lastWheel=now;const direction=Math.sign(e.deltaY);if(direction!==scrollDirection)scrollAccumulator=0;scrollDirection=direction;scrollAccumulator+=Math.min(110,Math.abs(e.deltaY)*(e.deltaMode===1?16:e.deltaMode===2?150:1));if(scrollAccumulator>=65){setDuration(Number(duration.value)-(direction||0));scrollAccumulator=0;}},{passive:false});
 let saved=duration.value,drag=null;
 duration.inputMode='numeric';duration.dataset.seconds='';
 const commit=()=>setDuration(Number(duration.value)||Number(saved));
 duration.addEventListener('focus',()=>{saved=duration.value;duration.select()});
 duration.addEventListener('blur',commit);
 duration.addEventListener('keydown',e=>{
  e.stopPropagation();
  if(e.key==='Escape'||e.key==='Enter'){
   e.preventDefault();if(e.key==='Escape')duration.value=saved;duration.blur();
  }else if(e.key==='ArrowUp'||e.key==='ArrowDown'){
   e.preventDefault();setDuration(Number(duration.value)+(e.key==='ArrowUp'?1:-1)*(e.shiftKey?5:1));
  }
 });
 duration.addEventListener('pointerdown',e=>{
  if(e.button!==0)return;
  drag={id:e.pointerId,y:e.clientY,value:Number(duration.value),focus:document.activeElement!==duration};
  // Stop WebKit's first mouse press from placing a caret after focus selects the value.
  // Leave subsequent presses native so selection and caret movement still work.
  if(drag.focus)e.preventDefault();else{drag=null;return}
  duration.setPointerCapture(e.pointerId);
 });
 duration.addEventListener('pointermove',e=>{
  if(drag?.id!==e.pointerId||Math.abs(drag.y-e.clientY)<6)return;
  drag.focus=false;setDuration(drag.value+Math.round((drag.y-e.clientY)/13));
 });
 duration.addEventListener('pointerup',e=>{if(drag?.focus){duration.focus();duration.select()}drag=null});
 duration.addEventListener('pointercancel',()=>drag=null);
 };
 window.bindSweepDuration(duration);
 window.__refreshFilterSweep();
 // The existing voice editor uses style.left/right while CSS has !important;
 // mirror those styles into overridable CSS properties instead.
 const mini=document.getElementById('voiceMiniEdit');if(!mini)return;
 const stage=mini.parentElement;
 const sync=()=>{
  if(mini.style.left&&mini.style.left!=='auto'){
   mini.style.setProperty('--voice-edit-left',mini.style.left);
   mini.style.setProperty('--voice-edit-right','auto');
  }
  if(mini.style.top)mini.style.setProperty('--voice-edit-top',mini.style.top);
  if(mini.style.width)mini.style.setProperty('--voice-edit-width',mini.style.width);
  const r=mini.getBoundingClientRect(),s=stage.getBoundingClientRect();
  if(r.right>s.right-3&&mini.style.left&&mini.style.left!=='auto')mini.style.setProperty('--voice-edit-left',Math.max(4,s.width-r.width-6)+'px');
  if(r.top<s.top&&mini.style.top)mini.style.setProperty('--voice-edit-top','4px');
  // Minimize and resize must never strand the title bar outside its stage.
  const maxTop=Math.max(4,s.height-Math.min(r.height,mini.classList.contains('is-minimized')?38:320)-8);
  const currentTop=parseFloat(mini.style.getPropertyValue('--voice-edit-top'));
  if(Number.isFinite(currentTop)&&currentTop>maxTop)mini.style.setProperty('--voice-edit-top',maxTop+'px');
 };
 mini.querySelector('header')?.addEventListener('pointermove',sync);
 document.getElementById('voiceMiniMinimize')?.addEventListener('click',()=>requestAnimationFrame(sync));
 window.addEventListener('resize',()=>requestAnimationFrame(sync));
})();
