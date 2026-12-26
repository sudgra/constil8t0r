
(()=>{
 'use strict';
 const $=id=>document.getElementById(id);
 const panel=$('panel-harmony'),studio=panel?.querySelector('.harmony-studio-layout');
 if(panel&&studio&&$('progressionPreset')&&$('loadPreset')&&$('playSequence')){
  const strip=document.createElement('div');strip.className='harmony-play-strip';
  strip.innerHTML='<label>PROGRESSION<select id="harmonyQuickPreset" aria-label="Choose a chord progression"></select></label><button type="button" id="harmonyQuickLoad" title="Load preset">Load</button><button type="button" class="play-now" id="harmonyQuickPlay">▶ Play</button><button type="button" id="harmonyQuickPause">Ⅱ Pause</button><button type="button" id="harmonyQuickStop">■ Stop</button><span class="play-status" id="harmonyQuickStatus" role="status">Choose a progression and press Play.</span>';
  panel.querySelector(':scope > .panel-body').insertBefore(strip,studio);
  const presets=$('progressionPreset'),quick=$('harmonyQuickPreset');
  quick.innerHTML=presets.innerHTML;quick.value=presets.value;
  const status=$('harmonyQuickStatus');
  $('harmonyQuickLoad').onclick=()=>requestTemplate(quick.value);
  $('harmonyQuickPlay').onclick=()=>{
   const k=state.keyboard;
   if(!k.sequence.length)requestTemplate(quick.value,true);
   else if(!k.playing||k.paused)toggleSequence();
  };
  $('harmonyQuickPause').onclick=()=>{if(state.keyboard.playing){pauseSequence();status.textContent=state.keyboard.paused?'Paused':'Playing';}};
  $('harmonyQuickStop').onclick=()=>{stopSequence();status.textContent='Stopped · pattern retained';};
  quick.onchange=()=>{presets.value=quick.value;requestTemplate(quick.value)};
  presets.addEventListener('change',()=>{quick.value=presets.value;requestTemplate(presets.value)});
  const refresh=()=>{
    const k=state.keyboard;
    status.textContent=(k.paused?'Paused':k.playing?'Playing':'Ready')+' · '+k.sequence.length+' steps';
    $('harmonyQuickPause').disabled=!k.playing;
    $('harmonyQuickPause').textContent=k.paused?'▶ Resume':'Ⅱ Pause';
    $('harmonyQuickStop').disabled=!k.playing;
    // The main transport toggles Play/Stop, or Resume while paused.
    // Only expose the extra Stop key while Resume occupies its place.
    $('harmonyQuickStop').classList.toggle('paused-stop',!!k.paused);
    $('harmonyQuickPlay').textContent=k.paused?'▶ Resume':k.playing?'▶ Playing':'▶ Play';
  };
  // Shared sequencer state drives every transport surface.
  const previousUpdate=window.__harmonyQuickRefresh;
  window.__harmonyQuickRefresh=()=>{previousUpdate?.();refresh();};
  new MutationObserver(refresh).observe($('mainPlay'),{childList:true,characterData:true,subtree:true});refresh();
 }
 // Correct the dragged XY toolbar's coordinates whenever the XY field changes size.
 const stage=$('sky')?.closest('.stage-center');
 const bar=stage?.querySelector('.xy-performance-bar');
 const grip=bar?.querySelector('.xy-bar-grip');
 if(!stage||!bar||!grip)return;
 let stored=null,raf=0;
 function saveRelative(){
  if(bar.style.top==='')return; // factory centered placement should remain centered
  const r=stage.getBoundingClientRect(),b=bar.getBoundingClientRect();
  if(r.width<1||r.height<1)return;
  stored={x:(b.left-r.left+b.width/2)/r.width,y:(b.top-r.top+b.height/2)/r.height};
 }
 function keepVisible(){
  raf=0;
  const r=stage.getBoundingClientRect();
  if(r.width<1||r.height<1)return;
  const w=Math.min(bar.offsetWidth,r.width-8),h=bar.offsetHeight;
  if(stored){
   const left=Math.max(4,Math.min(r.width-w-4,stored.x*r.width-w/2));
   const top=Math.max(4,Math.min(r.height-h-42,stored.y*r.height-h/2));
   bar.style.left=left+'px';bar.style.top=top+'px';bar.style.bottom='auto';bar.style.transform='none';
  }else if(bar.style.top!==''){
   const left=Math.max(4,Math.min(r.width-w-4,parseFloat(bar.style.left)||4));
   const top=Math.max(4,Math.min(r.height-h-42,parseFloat(bar.style.top)||4));
   bar.style.left=left+'px';bar.style.top=top+'px';bar.style.bottom='auto';bar.style.transform='none';
  }
  // Close menus outside the XY bounds instead of leaving invisible active popovers.
  const spawn=$('xySpawnPicker'),pattern=$('xyConstellationPicker'),harmony=stage.querySelector('.xy-harmony-mini');
  for(const pop of [spawn,pattern,harmony]){
   if(!pop||pop.hidden)continue;
   const bounds=pop.getBoundingClientRect();
   if(bounds.right>r.right-4)pop.style.left=Math.max(6,r.width-bounds.width-6)+'px';
   if(bounds.left<r.left+4)pop.style.left='6px';
   if(bounds.bottom>r.bottom-4)pop.style.top=Math.max(6,r.height-bounds.height-6)+'px';
  }
 }
 const schedule=()=>{if(!raf)raf=requestAnimationFrame(keepVisible)};
 grip.addEventListener('pointerup',()=>{requestAnimationFrame(()=>{saveRelative();schedule();})});
 grip.addEventListener('dblclick',()=>{stored=null;schedule()});
 // Preserve relative placement through Normal/XL and fullscreen changes.
 const toggle=$('xySizeToggle');
 toggle?.addEventListener('click',()=>{saveRelative();requestAnimationFrame(()=>requestAnimationFrame(schedule));},true);
 document.addEventListener('fullscreenchange',()=>{saveRelative();requestAnimationFrame(schedule)});
 window.addEventListener('resize',schedule,{passive:true});
 if('ResizeObserver' in window)new ResizeObserver(schedule).observe(stage);
 if('MutationObserver' in window)new MutationObserver(schedule).observe(document.body,{attributes:true,attributeFilter:['class']});
 schedule();
})();
