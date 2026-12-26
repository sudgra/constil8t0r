
(()=>{
 // A small grip leaves all controls interactive and keeps both panels movable on touch screens.
 function movable(el){if(!el)return;const grip=document.createElement('span');grip.className='constil-drag-grip';grip.textContent='⠿';grip.title='Drag to move this panel';grip.setAttribute('aria-label','Drag to move panel');el.prepend(grip);let drag=null;
  grip.addEventListener('pointerdown',e=>{if(e.button!==0)return;const r=el.getBoundingClientRect();drag={id:e.pointerId,x:e.clientX,y:e.clientY,left:r.left,top:r.top};grip.setPointerCapture(e.pointerId);e.preventDefault()});
  grip.addEventListener('pointermove',e=>{if(!drag||drag.id!==e.pointerId)return;el.style.left=Math.max(0,Math.min(innerWidth-el.offsetWidth,drag.left+e.clientX-drag.x))+'px';el.style.top=Math.max(0,Math.min(innerHeight-el.offsetHeight,drag.top+e.clientY-drag.y))+'px';el.style.right='auto';el.style.bottom='auto'});
  for(const name of ['pointerup','pointercancel'])grip.addEventListener(name,e=>{if(drag?.id===e.pointerId)drag=null});
  window.addEventListener('resize',()=>{if(!el.style.left)return;el.style.left=Math.max(0,Math.min(parseFloat(el.style.left),innerWidth-el.offsetWidth))+'px';el.style.top=Math.max(0,Math.min(parseFloat(el.style.top),innerHeight-el.offsetHeight))+'px'});
 }
 const dock=document.getElementById('constilViewDock'),recorder=document.querySelector('.constil-recorder');movable(document.querySelector('.constil-audio-utility'));movable(recorder);

 // The shortcut map is authoritative for both the tooltip and keyboard handler.
 const quickActions={keys:'keys',morph:'morph',one:'one',cluster:'cluster',constellation:'constellation',thin:'thin',gravity:'gravity',harmony:'harmony',envelope:'envelope',input:'input',fx:'fx',help:'help',freeze:'freeze',select:'select',release:'release',all:'releaseAll'};
 window.__constilQuickShortcut=id=>{const key=actionShortcuts[quickActions[id]];return key?key==='space'?'Space':key.replace('alt+','Alt + ').replace(/([a-z])$/,x=>x.toUpperCase()):''};

})();
