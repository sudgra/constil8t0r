
(()=>{
 const dock=document.createElement('nav');dock.id='constilViewDock';dock.setAttribute('aria-label','View options');
 const refreshers=[],viewHistory=[];window.__constilViewHistory=viewHistory;
 const buttons=[['betaFocusToggle','Focus','Focus or Studio'],['xySizeToggle','XL','Normal or XL XY size'],['xyFullscreenToggle','Full','Browser fullscreen'],['visualQuiet','Visual','Visual detail']];
 for(const [id,label,tip] of buttons){const original=document.getElementById(id);if(!original)continue;
  if(id==='xyFullscreenToggle'&&!document.fullscreenEnabled)continue;
  const b=document.createElement('button');b.type='button';b.textContent=label;b.title=tip;b.dataset.viewId=id;
  b.addEventListener('click',async()=>{if(id!=='xyFullscreenToggle'){if(id==='betaFocusToggle'||id==='xySizeToggle')viewHistory.push({id,value:document.body.classList.contains(id==='betaFocusToggle'?'beta-focus':'compact-view')});original.click();return}try{if(document.fullscreenElement)await document.exitFullscreen();else await document.querySelector('main').requestFullscreen();}catch(err){const status=document.getElementById('status');if(status)status.textContent='Fullscreen unavailable in this browser';}});dock.append(b);
  const refresh=()=>{if(id==='betaFocusToggle'){b.textContent=document.body.classList.contains('beta-focus')?'Studio':'Focus';b.setAttribute('aria-pressed',String(document.body.classList.contains('beta-focus')))}
   if(id==='xySizeToggle'){b.textContent=document.body.classList.contains('compact-view')?'Expand':'Esc';b.setAttribute('aria-pressed',String(!document.body.classList.contains('compact-view')))}
   if(id==='xyFullscreenToggle'){b.textContent=document.fullscreenElement?'Esc':'Full';b.setAttribute('aria-pressed',String(!!document.fullscreenElement))}
   if(id==='visualQuiet'){b.textContent='Detail '+(original.getAttribute('aria-pressed')==='true'?'on':'off');b.setAttribute('aria-pressed',original.getAttribute('aria-pressed')||'false')}};
  refreshers.push(refresh);b.addEventListener('click',()=>requestAnimationFrame(refresh));
  if(id==='xyFullscreenToggle')document.addEventListener('fullscreenchange',refresh);
  refresh();
 }
 const utility=document.querySelector('.constil-audio-utility');(utility||document.body).append(dock);updateXYToolLegends();
 document.addEventListener('fullscreenchange',()=>{
  const host=document.fullscreenElement||document.body;
  host.append(utility||dock);
  for(const el of document.querySelectorAll('.session-dialog,.constil-recorder,.guide148-tip,.shortcut-help-overlay'))host.append(el);
 });
 window.addEventListener('keydown',e=>{if(e.key!=='Escape'||e.defaultPrevented||e.target.closest?.('input:not([type=range]):not([type=checkbox]),textarea,[contenteditable="true"]'))return;if(document.querySelector('.session-dialog:not([hidden]),.shortcut-help-overlay:not([hidden])'))return;if(document.fullscreenElement){e.preventDefault();document.exitFullscreen().catch(()=>{});return}const prior=viewHistory.pop();if(prior){const current=document.body.classList.contains(prior.id==='betaFocusToggle'?'beta-focus':'compact-view');if(current!==prior.value){e.preventDefault();document.getElementById(prior.id)?.click()}}else if(!document.body.classList.contains('compact-view')){e.preventDefault();document.getElementById('xySizeToggle')?.click()}},false);
 // Maintain state even when a view mode is changed through a keyboard shortcut.
 const observer=new MutationObserver(()=>{
  for(const refresh of refreshers)refresh();
 });
 observer.observe(document.body,{attributes:true,attributeFilter:['class']});
})();
