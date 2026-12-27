
(()=>{
 const panel=document.getElementById('voiceMiniEdit'),bar=document.querySelector('.xy-performance-bar');if(!panel||!bar)return;
 const button=document.createElement('button');button.type='button';button.id='voiceContext149';button.textContent='Voices';button.title='Show or hide selected voice controls; click to pin open';button.setAttribute('aria-pressed','false');bar.append(button);
 let manual=null,lastTool=state.xyTool,lastSelection='',overview=false;
 function sync(){const selection=state.voices.filter(v=>state.selected.has(v.id)&&!v.dead&&!v.releaseAt).map(v=>v.id).join(',');const tool=state.xyTool;
 if(tool!==lastTool){if(manual!==true)manual=null;lastTool=tool;}
 if(selection!==lastSelection){if(manual===false)manual=null;lastSelection=selection;}
 const show=document.body.classList.contains('constil-started')&&!!selection&&(manual===true||(manual!==false&&tool==='select'));
 panel.classList.toggle('context149-hidden',!show);panel.classList.toggle('context149-open',show);button.setAttribute('aria-pressed',String(show));button.title=show?'Hide voice controls':'Show selected voice controls (pinned until closed)';}
 button.addEventListener('click',()=>{if(!lastSelection){setXYTool('select');setStatus('Select a voice or cluster to edit');return;}manual=button.getAttribute('aria-pressed')!=='true';sync();});
 const count=updateCount;updateCount=function(){count();sync()};const workstation=updateWorkstation;updateWorkstation=function(){workstation();sync()};const tool=setXYTool;setXYTool=function(value){tool(value);sync()};
 new MutationObserver(sync).observe(document.body,{attributes:true,attributeFilter:['class']});sync();
 function clear(){overview=false;document.body.classList.remove('overview149');}
 window.addEventListener('keydown',e=>{if(e.code!=='Space'||!e.shiftKey||e.ctrlKey||e.metaKey||e.altKey||!document.body.classList.contains('constil-started')||e.target.closest?.('input,textarea,select,button,[contenteditable=true]'))return;e.preventDefault();e.stopImmediatePropagation();if(!overview){overview=true;document.body.classList.add('overview149');}},true);
 window.addEventListener('keyup',e=>{if(overview&&(e.code==='Space'||e.key==='Shift')){e.preventDefault();e.stopImmediatePropagation();clear();}},true);window.addEventListener('blur',clear);document.addEventListener('visibilitychange',()=>{if(document.hidden)clear()});
 const grid=document.querySelector('.guide148-grid');if(grid){const note=document.createElement('p');note.textContent='Hold Shift + Space for a clear view of the XY field. Release to restore panels. Space alone still freezes motion.';note.style.cssText='font-size:11px;line-height:1.5;grid-column:1/-1;color:inherit';grid.append(note);}
})();