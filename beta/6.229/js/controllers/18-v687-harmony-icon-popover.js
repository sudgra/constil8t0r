
(()=>{
 const $=id=>document.getElementById(id);
 const button=document.querySelector('[data-quick="harmony"]');
 const canvas=$('sky')?.closest('.stage-center');
 if(!button||!canvas)return;
 const pop=document.createElement('div');pop.className='xy-harmony-mini';pop.hidden=true;
 pop.setAttribute('role','group');pop.setAttribute('aria-label','Chord Shift and Bloom');
 pop.innerHTML='<div class="mini-top">♫ CHORD TRANSITION</div><label>SHIFT <output id="xyHarmonyShiftOut">0.52 s</output><input id="xyHarmonyShift" type="range" min="0" max="500" step="1" aria-label="Chord shift"></label><label>BLOOM <output id="xyHarmonyBloomOut">52%</output><input id="xyHarmonyBloom" type="range" min="0" max="100" step="1" aria-label="Chord bloom"></label>';
 canvas.append(pop);
 const pairs=[['mainChordGlide','xyHarmonyShift','xyHarmonyShiftOut','mainChordGlideO'],['mainChordBloom','xyHarmonyBloom','xyHarmonyBloomOut','mainChordBloomO']];
 const sync=()=>{for(const [source,control,output,readout] of pairs){if(!$(source)||!$(control))continue;$(control).value=$(source).value;$(output).textContent=$(readout)?.textContent||$(source).value;}};
 for(const [source,control] of pairs){$(control).addEventListener('input',()=>{const el=$(source);el.value=$(control).value;el.dispatchEvent(new Event('input',{bubbles:true}));sync();});$(source)?.addEventListener('input',sync);}
 sync();
 // The toolbar's original click would open both floating editors; replace it.
 button.addEventListener('click',e=>{
  e.preventDefault();e.stopImmediatePropagation();
  // Ordinary tap toggles the quick progression launcher; Shift+tap opens the full studio.
  if(!e.shiftKey && window.__toggleHarmonyPresetMini){
   pop.hidden=true;
   window.__toggleHarmonyPresetMini();
   return;
  }
  if(e.shiftKey && window.__closeHarmonyPresetMini)window.__closeHarmonyPresetMini();
  if(e.shiftKey && e.altKey){
   pop.hidden=true;button.setAttribute('aria-expanded','false');
   const panel=$('panel-harmony');
   if(!panel)return;
   const open=!panel.classList.contains('is-hidden')&&!panel.classList.contains('is-collapsed');
   const dockButton=[...document.querySelectorAll('.desktop-dock button')].find(b=>b.textContent.trim()==='Harmony');
   if(dockButton)dockButton.click();
   else panel.classList.toggle('is-hidden',open);
   button.setAttribute('aria-pressed',String(!open));
   if(!open){
    const r=panel.getBoundingClientRect();
    if(r.left<4||r.right>innerWidth-4)panel.style.left=Math.max(8,Math.round((innerWidth-r.width)/2))+'px';
    if(r.top<4||r.top>innerHeight-90)panel.style.top='55px';
    if($('xySpawnPicker'))$('xySpawnPicker').hidden=true;
    if($('xyConstellationPicker'))$('xyConstellationPicker').hidden=true;
   }
   return;
  }
  pop.hidden=!pop.hidden;button.setAttribute('aria-expanded',String(!pop.hidden));
  if(!pop.hidden){if($('xySpawnPicker'))$('xySpawnPicker').hidden=true;if($('xyConstellationPicker'))$('xyConstellationPicker').hidden=true;sync();}
 },true);
 document.addEventListener('pointerdown',e=>{if(!pop.hidden&&!pop.contains(e.target)&&!button.contains(e.target)){pop.hidden=true;button.setAttribute('aria-expanded','false');}},true);
 const dock=document.querySelector('.desktop-dock');
 dock?.addEventListener('click',()=>{pop.hidden=true;button.setAttribute('aria-expanded','false');});
})();
