
(()=>{
 'use strict';
 const dock=document.querySelector('.desktop-dock');
 const panels=[...document.querySelectorAll('.controls>.panel, .floating-keyboard')].filter(p=>p.id.startsWith('panel-'));
 if(!dock||!panels.length)return;
 const byId=new Map(panels.map(p=>[p.id,p]));
 const dockFor=p=>[...dock.querySelectorAll('button')].find(b=>b.textContent.trim().toLowerCase()===p.id.replace('panel-',''));
 const visible=p=>p&&!p.classList.contains('is-hidden')&&!p.classList.contains('is-collapsed');
 const harmonyPair=new Set(['panel-harmony']);
 const groupFor=id=>harmonyPair.has(id)?['panel-harmony','panel-sequencer']:[id];
 const initialOpen=()=>panels.filter(visible).map(p=>p.id);
 let previous=initialOpen(),history=[],paused=false,working=false,scheduled=false,closingForRestore=false;
 const toggle=document.createElement('button');toggle.type='button';toggle.className='window-auto-toggle';toggle.textContent='◫ Auto';toggle.title='Auto windows: keep the XY view clear. Click to allow multiple floating windows.';
 toggle.setAttribute('aria-label','Automatic floating window management');toggle.setAttribute('aria-pressed','true');
 dock.prepend(toggle);
 function setShown(p,show){if(!p)return;p.classList.toggle('is-hidden',!show);if(show)p.classList.remove('is-collapsed');const b=dockFor(p);if(b)b.setAttribute('aria-pressed',String(show));const minus=p.querySelector('.winbuttons button');if(minus)minus.textContent='−';}
 function syncHarmonyStrip(open){const button=document.getElementById('harmonyStripToggle'),content=document.getElementById('harmonyStripContent');if(!button||!content)return;button.title=open?'Collapse chord guide and sequencer':'Expand chord guide and sequencer';button.setAttribute('aria-expanded',String(open));content.hidden=!open;const quick=document.querySelector('[data-quick="harmony"]');quick?.setAttribute('aria-pressed',String(open));}
 function dismissKeyboardPopover(){const pop=document.querySelector('.keyboard-popover');if(pop&&!pop.hidden){pop.querySelector('.keyboard-popover-head button')?.click();}}
 function flush(){
  scheduled=false;if(working||paused)return;
  working=true;
  try{
   let current=initialOpen();
   const newlyOpened=current.filter(id=>!previous.includes(id));
   if(newlyOpened.length){
    const opened=newlyOpened[newlyOpened.length-1];const allowed=new Set(groupFor(opened));
    // Harmony and Sequencer are an intentional paired workspace.
    if(harmonyPair.has(opened))for(const id of harmonyPair)if(current.includes(id))allowed.add(id);
    const toHide=current.filter(id=>!allowed.has(id));
    if(toHide.length){history.push(toHide);if(history.length>8)history.shift();}
    for(const id of toHide)setShown(byId.get(id),false);
    if(!harmonyPair.has(opened)){
     syncHarmonyStrip(false);
     dismissKeyboardPopover();
    }
    current=initialOpen();
   }else if(previous.length&&!current.length&&!closingForRestore){
    // Restore only the last *automatically hidden* workspace; closing a window never opens unrelated panels.
    const saved=history.pop();
    if(saved?.length){closingForRestore=true;for(const id of saved)setShown(byId.get(id),true);if(saved.includes('panel-harmony')&&saved.includes('panel-sequencer'))syncHarmonyStrip(true);closingForRestore=false;current=initialOpen();}
   }
   previous=current;
  }finally{working=false;}
 }
 function schedule(){if(scheduled||working)return;scheduled=true;setTimeout(flush,0);}
 const observer=new MutationObserver(schedule);
 for(const p of panels)observer.observe(p,{attributes:true,attributeFilter:['class']});
 toggle.addEventListener('click',()=>{
  paused=!paused;toggle.setAttribute('aria-pressed',String(!paused));
  toggle.title=paused?'Auto windows off: floating windows may overlap. Click to re-enable.':'Auto windows on: one floating workspace at a time.';
  history=[];previous=initialOpen();
  if(!paused){const open=initialOpen();if(open.length>1){const last=open[open.length-1];const keep=new Set(groupFor(last));for(const p of panels)if(!keep.has(p.id))setShown(p,false);previous=initialOpen();}}
 });
 // A keyboard popover is another overlay. Opening it clears other floating editors, but does not stop audio or keyboard input.
 const keyboardPopover=document.querySelector('.keyboard-popover');
 if(keyboardPopover){
  new MutationObserver(()=>{
   if(paused||keyboardPopover.hidden)return;
   const open=initialOpen();if(open.length){history.push(open);for(const id of open)setShown(byId.get(id),false);syncHarmonyStrip(false);previous=initialOpen();}
  }).observe(keyboardPopover,{attributes:true,attributeFilter:['hidden']});
 }
 // Manual dock opening should remain possible even if an auto-restore had been scheduled.
 dock.addEventListener('click',e=>{if(e.target===toggle)return;schedule();},false);
 // Collapsing a panel is an explicit dismissal, just like closing it.
 previous=initialOpen();
})();
