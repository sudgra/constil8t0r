
(()=>{
 const $=id=>document.getElementById(id);
 const canvas=$('sky')?.closest('.stage-center');if(!canvas)return;
 const releaseGroup=document.querySelector('.rail-release');
 const dock=document.querySelector('.desktop-dock');
 if(releaseGroup&&$('consoleFreeze'))releaseGroup.insertBefore($('consoleFreeze'),releaseGroup.querySelector('.quick-release'));
 if(dock&&$('consoleHelp')){dock.appendChild($('consoleHelp'));$('consoleHelp').textContent='ⓘ Help';$('consoleHelp').title='Shortcuts and controls';}
 const toolbar=document.createElement('nav');toolbar.className='xy-performance-bar';toolbar.setAttribute('aria-label','Constellation quick performance tools');
 const actions=[
 ['one','●','Single voice placement','clickOne','action'],['cluster','✦','Cluster placement','clickCluster','action'],['constellation','✧','Constellation shapes',null,'action'],
 ['sep1'],['select','▧','Select voice tool',null,'action'],['thin','◌','Thin clusters, including last voice','quickThinCluster','action'],
 ['release','↘','Release selected voices','release','action'],['all','↘ RELEASE ALL','Fade out every voice · hold and drag to adjust release time','releaseAll','action'],
 ['sep2'],['gravity','◎','Toggle global gravity','quickGravityToggle','action'],['freeze','❄','Freeze / resume','consoleFreeze','action'],
 ['keys','⌨','Keyboard on / off','quickKeyboard','action'],['harmony','♫','Harmony and sequencer',null,'action'],
 ['sep3'],['envelope','ADSR','Toggle visual ADSR editor',null,'jump','panel-envelope'],['input','MIC','Microphone audio trigger','audioInputDetails','jump','audioInputGroup'],['fx','FX','Toggle FX editor',null,'jump','panel-fx'],['help','ⓘ','Open shortcuts help','consoleHelp','action']
 ];
 function jump(target){
  if(!target)return;
  const parent=target.closest('.performance-rail');
  if(parent){
   const delta=target.getBoundingClientRect().top-parent.getBoundingClientRect().top;
   parent.scrollTo({top:Math.max(0,parent.scrollTop+delta-14),behavior:window.matchMedia('(prefers-reduced-motion:reduce)').matches?'auto':'smooth'});
  }else if(target.classList.contains('panel')||target.closest('.panel')){
   const panel=target.classList.contains('panel')?target:target.closest('.panel');
   const name=panel.id.replace('panel-','');
   const dockButton=[...document.querySelectorAll('.desktop-dock button')].find(b=>b.textContent.trim().toLowerCase()===name);
   if(panel.classList.contains('is-hidden')&&dockButton)dockButton.click();
  }
  if(target.tagName==='DETAILS')target.open=true;
 }
 const grip=document.createElement('button');grip.type='button';grip.className='xy-bar-grip';grip.textContent='⠿';grip.title='Drag to move the XY toolbar · double-click to reset';grip.setAttribute('aria-label','Drag toolbar');toolbar.append(grip);
 for(const a of actions){
  if(a[0].startsWith('sep')){const div=document.createElement('span');div.className='xy-divider';div.setAttribute('aria-hidden','true');toolbar.append(div);continue;}
  const [id,glyph,label,targetId,kind,altId]=a;
  const button=document.createElement('button');button.type='button';button.textContent=glyph;button.title=label;button.setAttribute('aria-label',label);button.dataset.quick=id;
  if(id==='all')button.classList.add('xy-danger');
  button.onclick=()=>{
   if(['one','cluster','constellation'].includes(id))setXYTool('spawn');
   if(id==='one'||id==='cluster'){
    const picker=$('xySpawnPicker');
    if(picker){
     const wasOpen=!picker.hidden&&picker.dataset.mode===id;
     // A second click on the same icon closes the popup; changing icon opens it.
     $(targetId)?.click();
     $('xyConstellationPicker').hidden=true;
     picker.dataset.mode=id;
     picker.querySelector('#xySpawnTitle').textContent=id==='one'?'● ONE VOICE':'✦ CLUSTER';
     picker.querySelector('#xySpawnHint').textContent=id==='one'?'Spread also controls initial drift for precisely placed single voices.':'Spread controls the initial cluster size.';
     picker.hidden=wasOpen;
     button.setAttribute('aria-expanded',String(!picker.hidden));
     if(!picker.hidden)positionSpawnPopover(picker,button);
    }
    return;
   }
   if(id==='constellation'){
    $('xySpawnPicker').hidden=true;
    const picker=$('xyConstellationPicker');
    if(picker){
     const wasOpen=!picker.hidden;
     setXYTool('spawn');setSpawnMode('constellation');
     picker.hidden=wasOpen;
     $('constellationChooser').hidden=true;
     button.setAttribute('aria-expanded',String(!picker.hidden));
     if(!picker.hidden)positionSpawnPopover(picker,button);
    }
    return;
   }
   if(id==='harmony'){$('harmonyStripToggle')?.click();button.setAttribute('aria-pressed',$('harmonyStripToggle')?.getAttribute('aria-expanded')||'false');return;}
   if(id==='select'){$('xySelectAll')?.closest('.xy-tools')?.querySelector('[data-xy-tool="select"]')?.click();return;}
   if(kind==='jump'){
    if(id==='input'){
     if(document.body.classList.contains('living-preview'))document.querySelector('[data-living-action="toggle"]')?.click()
     Array.from(document.querySelectorAll('.performance-rail.right .rail-pages button')).find(b=>b.textContent==='Input')?.click()
     $('audioInputDetails').open=true
     requestAnimationFrame(()=>$('audioInputGroup').scrollIntoView({block:'center'}))
     return
    }
    if(id==='envelope'||id==='fx'){
     const name=id==='envelope'?'Envelope':'FX';
     const dockButton=[...document.querySelectorAll('.desktop-dock button')].find(b=>b.textContent.trim()===name);
     dockButton?.click();
     button.setAttribute('aria-pressed',String(dockButton?.getAttribute('aria-pressed')==='true'));
     return;
    }
    const el=$(altId)||$(targetId)||document.querySelector('.rail-perform');
    jump(el);return;
   }
   $(targetId)?.click();
  };
  toolbar.append(button);
 }
 canvas.append(toolbar);
 // Reposition toolbar without changing the XY canvas' pointer/voice interaction.
 let barDrag=null;
 grip.addEventListener('pointerdown',e=>{
  if(e.button!==0)return;e.preventDefault();e.stopPropagation();
  const parent=canvas.getBoundingClientRect(),r=toolbar.getBoundingClientRect();
  barDrag={id:e.pointerId,offsetX:e.clientX-r.left,offsetY:e.clientY-r.top};
  grip.setPointerCapture(e.pointerId);
 });
 grip.addEventListener('pointermove',e=>{
  if(!barDrag||barDrag.id!==e.pointerId)return;
  e.preventDefault();const p=canvas.getBoundingClientRect();
  const x=Math.max(4,Math.min(p.width-toolbar.offsetWidth-4,e.clientX-p.left-barDrag.offsetX));
  const y=Math.max(4,Math.min(p.height-toolbar.offsetHeight-4,e.clientY-p.top-barDrag.offsetY));
  toolbar.style.left=x+'px';toolbar.style.top=y+'px';toolbar.style.bottom='auto';toolbar.style.transform='none';
 });
 const endDrag=e=>{if(barDrag&&e.pointerId===barDrag.id)barDrag=null;};
 grip.addEventListener('pointerup',endDrag);grip.addEventListener('pointercancel',endDrag);
 grip.addEventListener('dblclick',e=>{e.preventDefault();toolbar.style.left='50%';toolbar.style.top='';toolbar.style.bottom='64px';toolbar.style.transform='translateX(-50%)';});
 const patternPicker=document.createElement('div');patternPicker.id='xyConstellationPicker';patternPicker.className='xy-constellation-picker';patternPicker.hidden=true;
 patternPicker.innerHTML='<div class="picker-head"><span>✧ CONSTELLATION</span><button type="button" id="closeConstellationPicker" title="Close">×</button></div><div class="shape-grid" id="xyConstellationShapes"></div><div class="constellation-mini-controls"><label class="mini-control-row"><span>SIZE</span><input id="xyConstellationSize" type="range" min="0" max="100" step="1" value="35" title="Adjust size of new constellations"><output id="xyConstellationSizeValue">35%</output></label><div class="mini-control-row"><span>HOLD</span><input id="xyConstellationHold" type="text" readonly inputmode="none" role="spinbutton" aria-valuemin="1" aria-valuemax="31" title="Scroll/drag: 1–30 s then infinity; pencil to enter value" value="10 s"><button type="button" id="xyConstellationHoldEdit" class="hold-edit-button" title="Type hold duration">✎</button><span class="hold-hint">1–30 → ∞</span></div></div>';
 canvas.append(patternPicker);
 const spawnPicker=document.createElement('div');spawnPicker.id='xySpawnPicker';spawnPicker.className='xy-spawn-picker';spawnPicker.hidden=true;
 spawnPicker.innerHTML='<div class="picker-head"><span id="xySpawnTitle">● ONE VOICE</span><button type="button" id="xySpawnClose" title="Close">×</button></div><label class="xy-spawn-control"><span>ATTACK</span><input id="xySpawnAttack" type="range" min="0.01" max="12" step="0.01" aria-label="Spawn attack in seconds"><output id="xySpawnAttackValue">10.00 s</output></label><label class="xy-spawn-control"><span>SPREAD</span><input id="xySpawnSpread" type="range" min="0" max="100" step="1" aria-label="Spawn spread percentage"><output id="xySpawnSpreadValue">35%</output></label><div class="xy-spawn-hint" id="xySpawnHint">Spread also controls initial drift for precisely placed single voices.</div>';
 canvas.append(spawnPicker);
 // Anchor the compact menu above (or below) its own icon, never over the icon.
 // This also works when the user has dragged the toolbar elsewhere on the XY pad.
 function positionSpawnPopover(picker,button){
  if(!picker||picker.hidden||!button)return;
  const area=canvas.getBoundingClientRect();
  const trigger=button.getBoundingClientRect();
  const margin=8;
  const gap=10;
  const popupWidth=picker.offsetWidth;
  const popupHeight=picker.offsetHeight;
  const x=Math.max(margin,Math.min(area.width-popupWidth-margin,trigger.left-area.left+(trigger.width-popupWidth)/2));
  const above=trigger.top-area.top-popupHeight-gap;
  const below=trigger.bottom-area.top+gap;
  const y=above>=margin?above:below+popupHeight<=area.height-margin?below:Math.max(margin,Math.min(area.height-popupHeight-margin,above));
  picker.style.left=x+'px';
  picker.style.top=y+'px';
  picker.style.bottom='auto';
 }
 function repositionVisibleSpawnPopover(){
  if(!spawnPicker.hidden)positionSpawnPopover(spawnPicker,toolbar.querySelector('[data-quick="'+spawnPicker.dataset.mode+'"]'));
  if(!patternPicker.hidden)positionSpawnPopover(patternPicker,toolbar.querySelector('[data-quick="constellation"]'));
 }
 window.addEventListener('resize',repositionVisibleSpawnPopover);
 // When the toolbar is moved, its open popup follows without covering its icon.
 grip.addEventListener('pointermove',()=>requestAnimationFrame(repositionVisibleSpawnPopover));
 grip.addEventListener('dblclick',()=>requestAnimationFrame(repositionVisibleSpawnPopover));
 $('xySpawnClose').onclick=()=>{spawnPicker.hidden=true;toolbar.querySelector('[data-quick="'+spawnPicker.dataset.mode+'"]')?.setAttribute('aria-expanded','false')};

 // Press-and-hold + vertical drag adjusts the shared spawn attack for single,
 // cluster and constellation placements. Quick clicks keep their normal action.
 // All three spawn modes already use state.envelope.attack at voice creation.
 const attackPeek=document.createElement('div');attackPeek.id='xyAttackPeek';attackPeek.className='xy-attack-peek';attackPeek.hidden=true;
 attackPeek.innerHTML='<div class="peek-caption">SPAWN ATTACK</div><div class="peek-value" id="xyAttackPeekValue">0.80 s</div><div class="peek-hint">↑ Longer · ↓ Shorter</div>';
 canvas.append(attackPeek);
 for(const mode of ['one','cluster','constellation']){
  const spawnButton=toolbar.querySelector('[data-quick="'+mode+'"]');
  if(!spawnButton)continue;
  spawnButton.title+=' · Hold and drag vertically to adjust attack';
  spawnButton.setAttribute('aria-description','Press and hold, then drag up or down to adjust attack of new voices.');
  let press=null,blockClick=false;
  const reveal=()=>{
   if(!press||press.active)return;
   press.active=true;
   const canvasRect=canvas.getBoundingClientRect(),buttonRect=spawnButton.getBoundingClientRect();
   attackPeek.style.left=Math.max(8,Math.min(canvasRect.width-158,buttonRect.left-canvasRect.left-30))+'px';
   attackPeek.hidden=false;
   $('xyAttackPeekValue').textContent=Number($('spawnAttack').value).toFixed(2)+' s';
   // Clear any other temporary picker so the adjuster stays visible.
   $('xySpawnPicker').hidden=true;$('xyConstellationPicker').hidden=true;
  };
  spawnButton.addEventListener('pointerdown',e=>{
   if(e.button!==0||press)return;
   // Selecting a spawn icon must also select its mode when the gesture becomes
   // an Attack adjustment. Do it on press so release can go straight to XY deploy.
   setXYTool('spawn');
   if(state.spawnMode!==mode){
    setSpawnMode(mode);
    $('xySpawnPicker').hidden=true;
    $('xyConstellationPicker').hidden=true;
    for(const id of ['one','cluster','constellation']){
     toolbar.querySelector('[data-quick="'+id+'"]')?.setAttribute('aria-pressed',String(id===mode));
    }
   }
   press={id:e.pointerId,startY:e.clientY,lastY:e.clientY,startValue:Number($('spawnAttack').value),active:false,timer:null};
   press.timer=setTimeout(()=>{if(press)reveal()},280);
   try{spawnButton.setPointerCapture(e.pointerId)}catch(_e){}
  });
  spawnButton.addEventListener('pointermove',e=>{
   if(!press||e.pointerId!==press.id)return;
   press.lastY=e.clientY;
   if(!press.active&&Math.abs(press.startY-e.clientY)>=9){clearTimeout(press.timer);reveal()}
   if(!press.active)return;
   // 40px gives roughly one second; quarter-second precision on drag.
   const value=Math.max(.01,Math.min(12,Math.round((press.startValue+(press.startY-e.clientY)/40)*20)/20));
   $('spawnAttack').value=String(value);
   $('spawnAttack').dispatchEvent(new Event('input',{bubbles:true}));
   $('xyAttackPeekValue').textContent=value.toFixed(2)+' s';
   e.preventDefault();
  });
  const finish=(e,cancel)=>{
   if(!press||e.pointerId!==press.id)return;
   clearTimeout(press.timer);
   if(press.active){
    blockClick=true;
    attackPeek.hidden=true;
   }
   press=null;
   if(spawnButton.hasPointerCapture(e.pointerId))try{spawnButton.releasePointerCapture(e.pointerId)}catch(_e){}
  };
  spawnButton.addEventListener('pointerup',e=>finish(e,false));
  spawnButton.addEventListener('pointercancel',e=>finish(e,true));
  // Cancel the synthetic click following a hold/drag; do not cancel quick clicks.
  spawnButton.addEventListener('click',e=>{
   if(!blockClick)return;
   blockClick=false;e.preventDefault();e.stopImmediatePropagation();
  },true);
 }
 const quickAttack=$('xySpawnAttack'),quickSpread=$('xySpawnSpread'),masterAttack=$('spawnAttack'),masterSpread=$('spawnSpread');
 const syncSpawnControls=()=>{
  quickAttack.value=masterAttack.value;quickSpread.value=masterSpread.value;
  $('xySpawnAttackValue').textContent=Number(masterAttack.value).toFixed(2)+' s';
  $('xySpawnSpreadValue').textContent=masterSpread.value+'%';
 };
 for(const [quick,master] of [[quickAttack,masterAttack],[quickSpread,masterSpread]]){
  quick.addEventListener('input',()=>{master.value=quick.value;master.dispatchEvent(new Event('input',{bubbles:true}));});
  master.addEventListener('input',syncSpawnControls);
 }
 syncSpawnControls();
 // The mode picker only survives while its corresponding spawn mode stays selected.
 for(const id of ['clickOne','clickCluster','clickConstellation'])$(id)?.addEventListener('click',()=>{
   const mode=id==='clickOne'?'one':id==='clickCluster'?'cluster':'constellation';
   if(spawnPicker.dataset.mode!==mode)spawnPicker.hidden=true;
 });

 if(typeof renderConstellationPicker==='function')renderConstellationPicker($('xyConstellationShapes'));
 // XY Size is another face of the existing FORM Spread, never a separate value.
 const miniSize=$('xyConstellationSize'),mainSize=$('spawnSpread');
 const syncMiniSize=()=>{if(!mainSize)return;miniSize.value=mainSize.value;$('xyConstellationSizeValue').textContent=mainSize.value+'%'};
 miniSize.addEventListener('input',()=>{mainSize.value=miniSize.value;mainSize.dispatchEvent(new Event('input',{bubbles:true}));});
 mainSize?.addEventListener('input',syncMiniSize);
 syncMiniSize();
 // The hold dial shares a single value with the FORM dial via events on that dial.
 const miniHold=$('xyConstellationHold'),mainHold=$('constellationHold');
 miniHold.addEventListener('wheel',e=>{e.preventDefault();e.stopPropagation();mainHold.dispatchEvent(new WheelEvent('wheel',{deltaY:e.deltaY,bubbles:true,cancelable:true}));},{passive:false});
 let miniHoldDrag=null;
 miniHold.addEventListener('pointerdown',e=>{if(e.button!==0||!miniHold.readOnly)return;miniHoldDrag={id:e.pointerId,startY:e.clientY,start:Number(mainHold.dataset.seconds)<0?31:Number(mainHold.dataset.seconds)};miniHold.setPointerCapture(e.pointerId);e.preventDefault();});
 miniHold.addEventListener('pointermove',e=>{if(!miniHoldDrag||miniHoldDrag.id!==e.pointerId)return;const next=Math.max(1,Math.min(31,miniHoldDrag.start+Math.round((miniHoldDrag.startY-e.clientY)/12)));mainHold.dispatchEvent(new CustomEvent('set-formation-hold',{detail:next===31?-1:next}));});
 const endMiniDrag=e=>{if(!miniHoldDrag||miniHoldDrag.id!==e.pointerId)return;miniHoldDrag=null;if(miniHold.hasPointerCapture(e.pointerId))miniHold.releasePointerCapture(e.pointerId);};
 miniHold.addEventListener('pointerup',endMiniDrag);miniHold.addEventListener('pointercancel',endMiniDrag);
 function updateMiniHold(){miniHold.value=mainHold.value;miniHold.setAttribute('aria-valuenow',mainHold.getAttribute('aria-valuenow')||'10');miniHold.setAttribute('aria-valuetext',mainHold.getAttribute('aria-valuetext')||'10 seconds');}
 mainHold.addEventListener('formation-hold-change',updateMiniHold);updateMiniHold();
 function finishMiniEdit(commit){if(miniHold.readOnly)return;const value=miniHold.value.trim();miniHold.readOnly=true;miniHold.inputMode='none';miniHold.classList.remove('hold-typing');if(commit)mainHold.dispatchEvent(new CustomEvent('type-formation-hold',{detail:value}));updateMiniHold();}
 function startMiniEdit(){miniHold.readOnly=false;miniHold.inputMode='numeric';miniHold.classList.add('hold-typing');miniHold.value=Number(mainHold.dataset.seconds)<0?'∞':mainHold.dataset.seconds;miniHold.focus();miniHold.select();}
 $('xyConstellationHoldEdit').onclick=startMiniEdit;
 miniHold.addEventListener('dblclick',startMiniEdit);
 miniHold.addEventListener('keydown',e=>{if(!miniHold.readOnly){if(e.key==='Enter'){finishMiniEdit(true);e.preventDefault();}else if(e.key==='Escape'){finishMiniEdit(false);e.preventDefault();}e.stopPropagation();return;}let val=Number(mainHold.dataset.seconds)<0?31:Number(mainHold.dataset.seconds);if(e.key==='ArrowUp'||e.key==='ArrowRight')val++;else if(e.key==='ArrowDown'||e.key==='ArrowLeft')val--;else if(e.key==='Home')val=1;else if(e.key==='End')val=31;else if(e.key==='Enter'){startMiniEdit();e.preventDefault();return;}else return;val=Math.max(1,Math.min(31,val));mainHold.dispatchEvent(new CustomEvent('set-formation-hold',{detail:val===31?-1:val}));e.preventDefault();});
 miniHold.addEventListener('blur',()=>{if(!miniHold.readOnly)finishMiniEdit(true)});

 $('closeConstellationPicker').onclick=()=>{patternPicker.hidden=true;toolbar.querySelector('[data-quick="constellation"]')?.setAttribute('aria-expanded','false')};
 // Double-click the blank header surface to dismiss the constellation picker.
 // Do not capture the X button's clicks or the shape/size/hold controls.
 patternPicker.querySelector('.picker-head')?.addEventListener('dblclick',e=>{
  if(e.target.closest('button,input,select'))return;
  $('closeConstellationPicker').click();
 });
 const sync=()=>{
  const state={one:$('clickOne')?.getAttribute('aria-pressed'),cluster:$('clickCluster')?.getAttribute('aria-pressed'),constellation:$('clickConstellation')?.getAttribute('aria-pressed'),gravity:$('quickGravityToggle')?.getAttribute('aria-pressed')};
  for(const [id,value] of Object.entries(state))toolbar.querySelector('[data-quick="'+id+'"]')?.setAttribute('aria-pressed',String(value==='true'));
  toolbar.querySelector('[data-quick="harmony"]')?.setAttribute('aria-pressed',$('harmonyStripToggle')?.getAttribute('aria-expanded')||'false');
  const f=toolbar.querySelector('[data-quick="freeze"]');if(f)f.setAttribute('aria-pressed',String(($('freeze')?.textContent||'').includes('Unfreeze')));
 };
 ['clickOne','clickCluster','clickConstellation','quickGravityToggle','quickKeyboard','consoleFreeze'].forEach(id=>$(id)?.addEventListener('click',()=>requestAnimationFrame(sync)));
 sync();
})();
