
(()=>{
 const $=id=>document.getElementById(id);
 const grid=document.querySelector('.performance-grid');
 if(!grid)return;
 const panels=[['left',grid.querySelector('.performance-rail.left')],['right',grid.querySelector('.performance-rail.right')]];
 // Independent ambient fields stay behind the respective rail; scrolling steers the light.
 const wheelFX={};
 for(const [side] of panels){
  const layer=document.createElement('div');layer.className='spatial-wheel '+side;
  layer.setAttribute('aria-hidden','true');layer.innerHTML='<span class="wheel-vignette"></span><span class="wheel-caption">'+(side==='left'?'FORM':'PROCESSES')+'</span>';
  grid.prepend(layer);wheelFX[side]={layer,impulse:0,shift:0,sway:0,last:0};
 }
 // The outside margins are real input surfaces, not narrow faux scrollbars.
 for(const [side] of panels){
  const wing=document.createElement('div');wing.className='outer-nebula '+side;
  wing.tabIndex=0;wing.setAttribute('role','region');
  wing.setAttribute('aria-label',(side==='left'?'Form':'Processes')+' spatial scroll wheel');
  wing.setAttribute('aria-description','Scroll or drag vertically to navigate '+(side==='left'?'Form':'Processes'));
  wing.innerHTML='<span class="nebula-vignette"></span><span class="nebula-word">'+(side==='left'?'FORM':'PROCESSES')+'</span>';
  document.body.append(wing);wheelFX[side].wing=wing;
 }
 const reduceMotion=window.matchMedia?.('(prefers-reduced-motion: reduce)');
 let wheelFrame=0;
 function animateWheels(){
  let alive=false;
  for(const entry of Object.values(wheelFX)){
   entry.impulse*=.86;entry.shift*=.91;entry.sway*=.89;
   if(Math.abs(entry.impulse)>0.003||Math.abs(entry.shift)>.07||Math.abs(entry.sway)>.07)alive=true;
   entry.layer.style.setProperty('--wheel-bright',String(Math.min(.95,.36+Math.abs(entry.impulse)*.50)));
   entry.layer.style.setProperty('--wheel-shift',entry.shift.toFixed(2)+'px');
   entry.layer.style.setProperty('--wheel-sway',entry.sway.toFixed(2)+'px');
   if(entry.wing){entry.wing.style.setProperty('--wheel-bright',String(Math.min(.95,.36+Math.abs(entry.impulse)*.50)));entry.wing.style.setProperty('--wheel-shift',entry.shift.toFixed(2)+'px');entry.wing.style.setProperty('--wheel-sway',entry.sway.toFixed(2)+'px');}
  }
  wheelFrame=alive?requestAnimationFrame(animateWheels):0;
 }
 function lightScroll(side,delta){
  if(reduceMotion?.matches)return;
  const entry=wheelFX[side];if(!entry)return;
  entry.impulse=Math.min(1.15,entry.impulse+Math.abs(delta)/180);
  entry.shift=Math.max(-65,Math.min(65,entry.shift-delta*.36));
  entry.sway=Math.max(-14,Math.min(14,entry.sway+(side==='left'?-1:1)*Math.sign(delta)*3));
  if(!wheelFrame)wheelFrame=requestAnimationFrame(animateWheels);
 }

 for(const [side,panel] of panels){
  if(!panel)continue;
  const wing=wheelFX[side].wing;
  // The gutter between outer nebula and the rail is also a scroll surface.
  // It sits entirely in the existing 31px grid padding, never over a control.
  const gutter=document.createElement('div');
  gutter.className='gap-scroll-zone '+side;
  gutter.tabIndex=0;
  gutter.setAttribute('role','region');
  gutter.setAttribute('aria-label',(side==='left'?'Form':'Processes')+' side-menu scroll area');
  gutter.title='Scroll or drag to move '+(side==='left'?'Form':'Processes')+' controls';
  grid.append(gutter);
  const scrollFromGutter=e=>{e.preventDefault();panel.scrollTop+=e.deltaY;lightScroll(side,e.deltaY)};
  gutter.addEventListener('wheel',scrollFromGutter,{passive:false});
  let gutterDrag=null;
  gutter.addEventListener('pointerdown',e=>{if(e.button!==0)return;e.preventDefault();gutterDrag={id:e.pointerId,y:e.clientY};gutter.setPointerCapture(e.pointerId)});
  gutter.addEventListener('pointermove',e=>{if(!gutterDrag||e.pointerId!==gutterDrag.id)return;const d=(gutterDrag.y-e.clientY)*1.6;gutterDrag.y=e.clientY;panel.scrollTop+=d;lightScroll(side,d)});
  const gutterEnd=e=>{if(gutterDrag?.id===e.pointerId){gutterDrag=null;if(gutter.hasPointerCapture(e.pointerId))gutter.releasePointerCapture(e.pointerId)}};
  gutter.addEventListener('pointerup',gutterEnd);gutter.addEventListener('pointercancel',gutterEnd);
  gutter.addEventListener('keydown',e=>{if(!['ArrowDown','ArrowUp','PageDown','PageUp'].includes(e.key))return;e.preventDefault();const d=e.key==='ArrowDown'?65:e.key==='ArrowUp'?-65:e.key==='PageDown'?panel.clientHeight*.65:-panel.clientHeight*.65;panel.scrollTop+=d;lightScroll(side,d)});
  if(wing){
   wing.addEventListener('wheel',e=>{e.preventDefault();panel.scrollTop+=e.deltaY;lightScroll(side,e.deltaY);},{passive:false});
   let drag=null;
   wing.addEventListener('pointerdown',e=>{if(e.button!==0)return;e.preventDefault();drag={id:e.pointerId,y:e.clientY};wing.setPointerCapture(e.pointerId)});
   wing.addEventListener('pointermove',e=>{if(!drag||drag.id!==e.pointerId)return;const d=drag.y-e.clientY;drag.y=e.clientY;panel.scrollTop+=d*1.6;lightScroll(side,d*1.6)});
   const stop=e=>{if(drag?.id===e.pointerId){drag=null;if(wing.hasPointerCapture(e.pointerId))wing.releasePointerCapture(e.pointerId)}};
   wing.addEventListener('pointerup',stop);wing.addEventListener('pointercancel',stop);
   wing.addEventListener('keydown',e=>{if(!['ArrowDown','ArrowUp','PageDown','PageUp'].includes(e.key))return;e.preventDefault();const d=e.key==='ArrowDown'?65:e.key==='ArrowUp'?-65:e.key==='PageDown'?panel.clientHeight*.65:-panel.clientHeight*.65;panel.scrollTop+=d;lightScroll(side,d)});
  }
  panel.addEventListener('wheel',e=>{lightScroll(side,e.deltaY*.60)},{passive:true});
  const encoder=document.createElement('div');encoder.className='cosmic-encoder '+side;
  encoder.tabIndex=0;encoder.setAttribute('role','scrollbar');encoder.setAttribute('aria-label',(side==='left'?'Left':'Right')+' control panel encoder');
  encoder.setAttribute('aria-controls','cosmic-'+side);encoder.title='Drag up/down, scroll or use arrow keys to navigate '+side+' controls';
  panel.id='cosmic-'+side;
  encoder.innerHTML='<span class="encoder-track"></span><span class="encoder-ticks"></span><span class="encoder-thumb"></span><span class="encoder-label">'+(side==='left'?'SOURCE / FORM':'PROCESS / FX')+'</span>';
  grid.append(encoder);
  const thumb=encoder.querySelector('.encoder-thumb');
  const sync=()=>{
   const max=Math.max(0,panel.scrollHeight-panel.clientHeight);
   const track=Math.max(20,encoder.clientHeight-24);
   const thumbHeight=max>1?Math.max(28,Math.min(track,track*panel.clientHeight/Math.max(1,panel.scrollHeight))):track;
   thumb.style.height=thumbHeight+'px';
   thumb.style.top=(12+(max>0?(panel.scrollTop/max)*(track-thumbHeight):0))+'px';
   encoder.setAttribute('aria-valuenow',String(Math.round(max?panel.scrollTop/max*100:0)));
   encoder.setAttribute('aria-valuemin','0');encoder.setAttribute('aria-valuemax','100');
  };
  const seek=e=>{
   const rect=encoder.getBoundingClientRect();const max=Math.max(0,panel.scrollHeight-panel.clientHeight);
   const relative=Math.max(0,Math.min(1,(e.clientY-rect.top-12)/(Math.max(1,rect.height-24))));
   panel.scrollTop=relative*max;
   sync();
  };
  encoder.addEventListener('pointerdown',e=>{
   if(e.button!==0)return;
   e.preventDefault();encoder.setPointerCapture(e.pointerId);encoder.classList.add('dragging');seek(e);
  });
  encoder.addEventListener('pointermove',e=>{if(encoder.hasPointerCapture(e.pointerId))seek(e)});
  const end=e=>{encoder.classList.remove('dragging');if(encoder.hasPointerCapture(e.pointerId))encoder.releasePointerCapture(e.pointerId)};
  encoder.addEventListener('pointerup',end);encoder.addEventListener('pointercancel',end);
  encoder.addEventListener('wheel',e=>{e.preventDefault();panel.scrollTop+=e.deltaY;sync()},{passive:false});
  encoder.addEventListener('keydown',e=>{
   if(!['ArrowUp','ArrowDown','PageUp','PageDown','Home','End'].includes(e.key))return;
   e.preventDefault();
   const delta=e.key==='ArrowDown'?64:e.key==='ArrowUp'?-64:e.key==='PageDown'?panel.clientHeight*.8:e.key==='PageUp'?-panel.clientHeight*.8:0;
   if(e.key==='Home')panel.scrollTop=0;else if(e.key==='End')panel.scrollTop=panel.scrollHeight;else panel.scrollTop+=delta;
   sync();
  });
  let dragStart=null;
  panel.addEventListener('pointerdown',e=>{
   if(e.button!==0||e.target.closest('button,input,select,label,summary,a,textarea,[role="slider"],[contenteditable="true"]'))return;
   dragStart={id:e.pointerId,y:e.clientY,scroll:panel.scrollTop};
   panel.setPointerCapture(e.pointerId);
  });
  panel.addEventListener('pointermove',e=>{if(dragStart&&e.pointerId===dragStart.id){panel.scrollTop=dragStart.scroll+(dragStart.y-e.clientY)*1.45;}});
  const stopDrag=e=>{if(dragStart&&e.pointerId===dragStart.id){dragStart=null;if(panel.hasPointerCapture(e.pointerId))panel.releasePointerCapture(e.pointerId)}};
  panel.addEventListener('pointerup',stopDrag);panel.addEventListener('pointercancel',stopDrag);
  panel.addEventListener('scroll',()=>{const previous=wheelFX[side].last;wheelFX[side].last=panel.scrollTop;lightScroll(side,panel.scrollTop-previous);sync()},{passive:true});window.addEventListener('resize',sync);
  if(typeof ResizeObserver!=='undefined')new ResizeObserver(()=>requestAnimationFrame(sync)).observe(panel);
  requestAnimationFrame(sync);
 }
 // Proxy original controls: all behavior stays in the original event handlers.
 const pairs=[['consoleAudio','start'],['consoleSpawn','cluster'],['consoleFreeze','freeze']];
 for(const [proxyId,originalId] of pairs){$(proxyId)?.addEventListener('click',()=>$(originalId)?.click())}
 const updateTransport=()=>{
  const audio=$('consoleAudio'),freeze=$('consoleFreeze');if(!audio||!freeze)return;
  const running=$('start')?.textContent?.includes('Audio On');
  audio.textContent=running?'♫ Audio On':'▶ Audio';audio.classList.toggle('audio-running',!!running);
  freeze.textContent=$('freeze')?.textContent?.includes('Unfreeze')?'▶ Resume':'❄ Freeze';
 };
 if(typeof MutationObserver!=='undefined')for(const id of ['start','freeze']){const el=$(id);if(el)new MutationObserver(updateTransport).observe(el,{childList:true,subtree:true,characterData:true})}
 updateTransport();
 const help=document.createElement('div');help.className='shortcut-help-overlay';help.hidden=true;
 help.innerHTML=`<section class="shortcut-help-dialog" role="dialog" aria-modal="true" aria-labelledby="helpTitle">
  <header><h2 id="helpTitle">⌨ INSTRUMENT GUIDE</h2><button class="help-close" type="button" aria-label="Close help">×</button></header>
  <div class="help-quiet">Play the constellation with computer keys or MIDI. Open Mapping to change action shortcuts.</div>
  <div class="help-keyboard" aria-label="Computer note keys"></div>
  <div class="help-shortcuts">
   <div><kbd>Tab</kbd><span>Play / Studio</span></div><div><kbd>Shift+Tab</kbd><span>Start focus navigation · Esc to finish</span></div>
   <div><kbd>A–K</kbd><span>Play notes / chords</span></div><div><kbd>Z / X</kbd><span>Octave down / up</span></div>
   <div><kbd>Space</kbd><span>Freeze / resume</span></div><div><kbd>R</kbd><span>Release selected</span></div><div><kbd>Alt + R</kbd><span>Release All</span></div>
   <div><kbd>Q</kbd><span>Reshuffle voices</span></div><div><kbd>P</kbd><span>Scatter pitches</span></div>
   <div><kbd>V / B</kbd><span>Select / Spawn tools</span></div><div><kbd>⌘ A</kbd><span>Select all voices</span></div>
   <div><kbd>Shift</kbd><span>Click to add selection</span></div><div><kbd>Shift + drag</kbd><span>Select rectangle</span></div>
   <div><kbd>Double click</kbd><span>Spawn while selecting</span></div><div><kbd>Delete</kbd><span>Release selected voices</span></div>
  </div><p class="help-quiet">Action keys may differ if remapped in Mapping. Select a planet to drag it. Both outer encoder rails can scroll the control banks.</p>
  <button type="button" class="help-open-mapping">Edit key mappings ↗</button>
 </section>`;
 document.body.append(help);
 const keys=help.querySelector('.help-keyboard');
 for(const letter of 'qwertyuiopasdfghjklzxc'){
  const key=document.createElement('kbd');key.textContent=letter.toUpperCase();
  if('awsedftgyhujk'.includes(letter))key.className='playkey';
  if(letter==='z'||letter==='x')key.className='octavekey';
  keys.append(key);
 }
 const open=()=>{help.hidden=false;help.querySelector('.help-close').focus()};
 const close=()=>{help.hidden=true;$('consoleHelp')?.focus()};
 $('consoleHelp')?.addEventListener('click',open);
 help.querySelector('.help-close').addEventListener('click',close);
 help.addEventListener('pointerdown',e=>{if(e.target===help)close()});
 help.querySelector('.help-open-mapping').addEventListener('click',()=>{
  close();[...document.querySelectorAll('.desktop-dock button')].find(x=>x.textContent.trim()==='Mapping')?.click();
 });
 document.addEventListener('keydown',e=>{if(e.key==='Escape'&&!help.hidden){e.preventDefault();e.stopImmediatePropagation();close()}},true);
})();
