
(()=>{
 'use strict';
 const STORAGE_KEY='constil8t0r.session.v1';
 function createRecoveryGuard(read,write){
 let observed=null,pending=true,available=false,writeFailed=false;
 try{observed=read();available=true;pending=observed!==null}catch(_){}
 function check(){
  try{const current=read();if(current!==observed){observed=current;pending=true;writeFailed=false}available=true;return current}
  catch(err){available=false;pending=true;throw err}
 }
 return {
  check,
  get pending(){return pending},
  get available(){return available},
  get writeFailed(){return writeFailed},
  get hasRecovery(){return available&&observed!==null},
  adopt(expected){try{if(check()!==expected)return false;pending=false;return true}catch(_){return false}},
  persist(makeValue){
   try{
    const expected=check();
    if(pending)return false;
    const next=makeValue();
    if(check()!==expected||pending)return false;
    write(next);observed=next;writeFailed=false;return true;
   }catch(_){
    // A readable last save can still be recovered after quota or serialization failure.
    writeFailed=available;pending=true;return false;
   }
  }
 };
}
 const MAX_HISTORY=36;
 const byId=id=>document.getElementById(id);
 const panel=document.querySelector('.stage-center .canvaswrap') || document.querySelector('.stage-center .xy-tools') || document.querySelector('.xy-tools');
 if(!panel || typeof state==='undefined' || typeof voice!=='function')return;
 const tools=document.createElement('div');tools.className='session-tools';tools.setAttribute('role','group');tools.setAttribute('aria-label','Project and history tools');
 tools.innerHTML='<button class="session-open" id="sessionOpen" type="button" title="Save / Open performance project" aria-label="Save or open project">💾</button><button id="sessionUndo" type="button" title="Undo · Ctrl/Cmd+Z" aria-label="Undo">↶</button><button id="sessionRedo" type="button" title="Redo · Ctrl/Cmd+Shift+Z" aria-label="Redo">↷</button>';
 panel.append(tools);
 const overlay=document.createElement('div');overlay.className='session-dialog';overlay.hidden=true;
 overlay.innerHTML='<div class="session-card" role="dialog" aria-modal="true" aria-labelledby="sessionTitle"><button class="session-close" id="sessionClose" type="button">✕ Close</button><h2 id="sessionTitle">💾 PERFORMANCE FILE</h2><p>Save the whole musical scene as one portable project. Open it later, or recover an automatically saved session after a refresh.</p><input type="text" id="sessionName" aria-label="Performance name" value="Untitled constellation" maxlength="90"/><div class="session-actions"><button class="session-primary" type="button" id="sessionExport">↓ Save project</button><button type="button" id="sessionImport">↑ Open project</button><button type="button" id="sessionRecover">⟲ Recover last session</button><button type="button" id="sessionFresh">✧ New / clear</button></div><p class="session-note">Files use .constil8tor.json · recovery stays in this browser · imported sounds resume only after you start audio.</p><p id="sessionRecoveryHint" role="status"></p><button id="sessionResume" type="button" hidden>Resume autosave for this performance</button><p id="sessionMessage" role="status">Ready</p><input id="sessionFile" type="file" accept=".json,.constil8tor.json,application/json" hidden/></div>';
 document.body.append(overlay);
 let restoring=false,undoStack=[],redoStack=[],baseline=null,pendingAction=null,gestureSnapshot=null,autosaveTimer=0,historyEpoch=0;
 const recovery=createRecoveryGuard(()=>localStorage.getItem(STORAGE_KEY),value=>localStorage.setItem(STORAGE_KEY,value));
 function updateRecoveryUI(){
  const open=byId('sessionOpen'),hint=byId('sessionRecoveryHint');
  byId('sessionRecover').disabled=!recovery.hasRecovery;
  open.classList.toggle('recovery-pending',recovery.pending);
  open.dataset.status=!recovery.available||recovery.writeFailed?'Autosave unavailable · Save project':recovery.pending?'Autosave paused · Open project options':'';
  setProjectLabel(open);
  byId('sessionResume').hidden=!recovery.available||!recovery.pending;
  const message=!recovery.available?'Browser storage unavailable. Save a project file to keep your work.':
    recovery.writeFailed?'Autosave failed. Save a project file before retrying.':
    recovery.pending?(recovery.hasRecovery?'Autosave paused. Recover the previous session or resume with this performance.':'Autosave paused after a storage change.'):
    'Autosave active in this browser.';
  if(hint.textContent!==message)hint.textContent=message;
 }
 function checkRecovery(){try{recovery.check()}catch(_){}updateRecoveryUI()}
 function adoptRecovery(raw){recovery.adopt(raw);updateRecoveryUI()}
 const clone=x=>JSON.parse(JSON.stringify(x));
 const numeric=(x,backup=0)=>Number.isFinite(Number(x))?Number(x):backup;
 const vFields=['id','group','midi','base','pan','basePan','target','wave','character','driftDepth','localGravity','driftSpeed','driftPath','level','tone','width','shimmer','grain','phase','phase2','spd','pitchMode','positionMode','constellationId','constellationNode','constellationLinked','constellationAnchorMidi','constellationAnchorPan','spawnInitialSpread','attackDuration','singleNoteKey','morphGroup'];
 const groupFields=['kind','name','ids','edges','centerMidi','centerPan','holdSeconds','releaseSeconds','phase'];
 const uiIgnore=new Set(['midiInput','midiChannel','liveVolume','masterVolume','masterFilter','capacityMode','livingLoopKeys','stepInstant','audioInputDevice','sessionFile','sessionName','editStepBeats','editStepHold','editStepRoot','editStepQuality','mainPlay','stepSeconds','morphEnabled','morphMixSlider','morphFxSlider']);
 // Only user-controlled, portable parameters cross the project boundary.
 // Keep audio nodes, timer handles and frame clocks out of files and undo.
 const sceneKeys='gravity motion wander bright volume release edgeEchoOn edgeEchoAmount root quality nextId spawnMode spawnSpread xMapping yMapping xDepth yDepth chordLife freeze'.split(' ');
 const keyboardKeys='enabled shape transposition octave glide bloom autoShuffle shuffleRange sequence record reverseVisual seconds mode scope inputMode'.split(' ');
 const sections={
  morph:'enabled x y mix nextGroup radius strength drift mode grainSize density texture wet sync character outputDb',
  envelope:'attack triggerOn gap triggerAttack',
  performance:'filter delayMix delayFeedback division sweepTailAmount sweepTailFeedback',
  fx:'shimmer grain shimmerAmount grainAmount grainLength shimmerPitch reverbAmount reverbDecay shimmerCutoff grainCutoff delayCutoff feedback preDelay subAmount rootSubAmount hold plateOn'
 };
 for(const name in sections)sections[name]=sections[name].split(' ');
 const pick=(obj,keys)=>Object.fromEntries(keys.filter(k=>Object.hasOwn(obj,k)).map(k=>[k,obj[k]]));
 function applyParameters(sf){
  Object.assign(state,pick(sf,sceneKeys));
  for(const name in sections)Object.assign(state[name],pick(sf[name]||{},sections[name]));
 }
 function validateProject(p){
  const check=(ok,where)=>{if(!ok)throw Error('Invalid '+where+'. Current performance kept.')};
  const obj=x=>x!==null&&typeof x==='object'&&!Array.isArray(x);
  const number=(x,min=-1e9,max=1e9)=>Number.isFinite(x)&&x>=min&&x<=max;
  const id=x=>Number.isSafeInteger(x)&&x>=0&&x<Number.MAX_SAFE_INTEGER;
  const short=x=>typeof x==='string'&&x.length<=256;
  const list=(x,n)=>Array.isArray(x)&&x.length<=n;
  const has=(map,k)=>short(k)&&Object.hasOwn(map,k);
  function scalars(data,template,keys){
   check(obj(data),'settings');
   for(const [key,value] of Object.entries(pick(data,keys))){
    check(typeof value===typeof template[key]&&(number(value)||short(value)||typeof value==='boolean'),key);
   }
  }
  check(obj(p)&&p.format==='constil8tor-performance'&&p.version===1&&obj(p.state)&&obj(p.keyboard),'project format');
  if(p.wavePalette!==undefined)check(list(p.wavePalette,9)&&new Set(p.wavePalette).size===p.wavePalette.length&&p.wavePalette.every(w=>SPAWN_WAVES.includes(w)),'oscillator palette');
  check(Array.isArray(p.voices)&&list(p.constellations,4096),'scene');
  if(p.voices.length>activeVoiceLimit())throw Error('This project needs '+p.voices.length+' voices. Current limit is '+activeVoiceLimit()+'.');
  check(p.name===undefined||short(p.name),'project name');
  const sf=p.state,k=p.keyboard;
  scalars(sf,state,sceneKeys);
  for(const name in sections)if(sf[name]!==undefined)scalars(sf[name],state[name],sections[name]);
  for(const key of ['volume','gravity','motion','wander','bright','edgeEchoAmount','spawnSpread'])if(key in sf)check(number(sf[key],0,1),key);
  for(const [name,keys] of Object.entries({fx:['shimmerAmount','grainAmount','reverbAmount','feedback','subAmount','rootSubAmount'],performance:['delayMix','delayFeedback','sweepTailAmount','sweepTailFeedback'],morph:['mix','wet','texture','strength','character']})){
   for(const key of keys)if(sf[name]?.[key]!==undefined)check(number(sf[name][key],0,1),key);
  }
  if(sf.fx?.grainLength!==undefined)check(number(sf.fx.grainLength,.01,1),'grain size');
  if(sf.fx?.shimmerPitch!==undefined)check(number(sf.fx.shimmerPitch,.25,4),'shimmer pitch');
  if(sf.morph?.outputDb!==undefined)check(number(sf.morph.outputDb,-90,12),'output level');
  if(sf.volume!==undefined)check(sf.volume<=.7,'volume');
  if(sf.fx?.reverbDecay!==undefined)check(number(sf.fx.reverbDecay,.1,18),'decay');
  if('nextId' in sf)check(id(sf.nextId),'next voice');
  if('spawnMode' in sf)check(['one','cluster','constellation'].includes(sf.spawnMode),'spawn mode');
  const root=x=>Number.isInteger(x)&&x>=0&&x<12;
  if('root' in sf)check(root(sf.root),'root');
  if('quality' in sf)check(has(toneTable,sf.quality),'harmony');
  scalars(k,state.keyboard,keyboardKeys.filter(key=>!['shape','sequence'].includes(key)));
  check(list(k.shape??[],128)&&list(k.sequence??[],256),'keyboard');
  if('shape' in k)check(Array.isArray(k.shape),'keyboard shape');
  if('sequence' in k)check(Array.isArray(k.sequence),'sequence');
  for(const sh of k.shape||[])check(obj(sh)&&id(sh.id)&&number(sh.midi)&&number(sh.pan),'keyboard shape');
  if(p.phrases!==undefined){
   check(list(p.phrases,4)&&p.phrases.length===4,'phrase bank');
   for(const phrase of p.phrases){
    check(list(phrase,64),'phrase length');
    for(const item of phrase)check(obj(item)&&number(item.beats,.125,32)&&(item.mode==='shape'?has(KEYBOARD,item.key)&&Number.isInteger(item.octave)&&number(item.octave,0,9):item.mode==='smart'&&root(item.root)&&has(toneTable,item.quality)),'phrase step');
   }
  }
  for(const s of [...(k.sequence||[]),...(p.phrases||[]).flat()]){
   check(obj(s)&&(!('mode' in s)||['shape','smart'].includes(s.mode)),'step mode');
   if('key' in s)check(has(KEYBOARD,s.key),'step key');
   if(s.keyOrigin!=null)check(has(KEYBOARD,s.keyOrigin),'key origin');
   if('root' in s||'quality' in s||!s.key)check(root(s.root)&&has(toneTable,s.quality),'step chord');
   for(const key of ['beats','heldBeats','octave'])if(key in s)check(number(s[key],0,128),'step timing');
  }
  if('transport' in p){
   check(obj(p.transport),'transport');
   for(const key of ['bpm','beats'])if(key in p.transport)check(number(p.transport[key],.01,1000),key);
  }
  if('formationSeconds' in p)check(number(p.formationSeconds),'formation time');
  if('constellationIndex' in p)check(id(p.constellationIndex)&&p.constellationIndex<constellationTemplates.length,'formation');
  const seen=new Set();
  for(const v of p.voices){
   check(obj(v)&&id(v.id)&&!seen.has(v.id)&&number(v.base??v.midi)&&number(v.basePan??v.pan)&&SPAWN_WAVES.includes(v.wave),'voice');
   seen.add(v.id);
   for(const key of [...vFields,'ageSeconds'])if(key in v){
    if(['wave','driftPath','pitchMode','positionMode','singleNoteKey'].includes(key))check(short(v[key]),key);
    else if(key==='constellationLinked')check(typeof v[key]==='boolean',key);
    else check(number(v[key]),key);
   }
   for(const key of ['level','tone','width','shimmer','grain','character'])if(key in v)check(number(v[key],0,key==='tone'?6:4),key);
  }
  if('selected' in p)check(list(p.selected,128)&&p.selected.every(id),'selection');
  seen.clear();
  for(const g of p.constellations){
   check(obj(g)&&id(g.id)&&!seen.has(g.id)&&list(g.ids,128)&&g.ids.every(id)&&list(g.edges,512),'formation');
   seen.add(g.id);
   for(const pair of g.edges)check(list(pair,2)&&pair.length===2&&pair.every(i=>id(i)&&i<128),'formation link');
   for(const key of ['ageMs','centerMidi','centerPan','holdSeconds','releaseSeconds','phase'])if(key in g)check(number(g[key]),key);
   for(const key of ['name','kind'])if(key in g)check(short(g[key]),key);
  }
  for(const key of ['oscCharacters','ui','mappings','midiLearn'])if(key in p)check(obj(p[key]),key);
  for(const x of Object.values(p.oscCharacters||{}))check(number(x,0,1),'oscillator');
  for(const x of Object.values(p.ui||{}))check(short(x)||typeof x==='boolean','control');
  for(const x of Object.values(p.mappings||{}))check(short(x),'shortcut');
  for(const x of Object.values(p.midiLearn||{}))check(obj(x)&&['cc','note'].includes(x.type)&&id(x.number)&&x.number<128&&(x.channel===undefined||number(x.channel,0,15)),'MIDI assignment');
  return p;
 }
 function serialize(){
  const now=performance.now();
  const ui={};for(const e of document.querySelectorAll('input[id],select[id]')){
   if(e.id.startsWith('loopVolume')||uiIgnore.has(e.id)||e.type==='file'||e.type==='hidden'||e.type==='button'||e.type==='radio'||e.id.startsWith('session')||e.disabled&&e.id==='audioInputDevice')continue;
   if(e.type==='checkbox')ui[e.id]=!!e.checked;else ui[e.id]=String(e.value);
  }
  const live=state.voices.filter(v=>!v.dead&&!v.releaseAt);
  const voices=live.map(v=>{const out={};for(const k of vFields)if(v[k]!==undefined&&typeof v[k]!=='function'&&typeof v[k]!=='object')out[k]=v[k];
   if(v.centerRetune)out.base=v.centerRetune.to;
   if(v.historyPanTransition)out.basePan=v.historyPanTransition.to;
   out.ageSeconds=state.audio?Math.max(0,state.audio.currentTime-v.createdAt):0;
   return out;});
  const constellations=[];for(const [id,g] of constellationGroups){const out={id,ageMs:Math.max(0,now-(g.created||now))};for(const k of groupFields)if(g[k]!==undefined)out[k]=clone(g[k]);constellations.push(out)}
  const stateFields=pick(state,sceneKeys);
  for(const [name,keys] of Object.entries(sections))stateFields[name]=pick(state[name],keys);
  const keyboard=clone(pick(state.keyboard,keyboardKeys));
  keyboard.playing=false;keyboard.paused=false;
  return {format:'constil8tor-performance',version:1,phrases:phraseBank.snapshot(),wavePalette:spawnMix.slice(),savedAt:new Date().toISOString(),name:byId('sessionName')?.value||'Untitled constellation',state:stateFields,keyboard,transport:{bpm:state.transport.bpm,beats:state.transport.beats},voices,constellations,selected:[...state.selected].filter(id=>live.some(v=>v.id===id)),ui,mappings:typeof actionShortcuts!=='undefined'?clone(actionShortcuts):{},constellationIndex:typeof constellationIndex==='number'?constellationIndex:0,formationSeconds:formationHoldSeconds,oscCharacters:clone(oscCharacters),midiLearn:window.constilMidiMappings?.get?.()||{}};
 }
 // Structural signatures exclude the autonomous drift animation: only intentional changes make history entries.
 function signature(s){const a=clone(s);delete a.savedAt;
  // Allocator counters are bookkeeping, not a user-visible musical edit.
  // Never create history entries just because an oscillator ID was consumed.
  if(a.state){delete a.state.nextId;delete a.state.root;delete a.state.quality;}
  if(a.keyboard)delete a.keyboard.shape; // The sequencer changes the active chord automatically.
  for(const v of a.voices||[]){delete v.ageSeconds;delete v.midi;delete v.pan;delete v.target;}
  for(const g of a.constellations||[])delete g.ageMs;
  delete a.selected;
  return JSON.stringify(a);
 }
 function historyButtons(){byId('sessionUndo').disabled=!undoStack.length;byId('sessionRedo').disabled=!redoStack.length;}
 function mark(message){byId('sessionMessage').textContent=message;if(typeof setStatus==='function')setStatus(message)}
 function persist(){if(restoring)return;recovery.persist(()=>JSON.stringify(serialize()));updateRecoveryUI()}
 function saveSoon(){if(restoring||recovery.pending)return;clearTimeout(autosaveTimer);autosaveTimer=setTimeout(persist,1200)}
 function commit(before){
  if(restoring||!before)return;
  const after=serialize(),prior=signature(before),next=signature(after);
  if(prior!==next){
   // A gesture, synthetic change and delayed poll may all see the same action.
   // Store the starting scene just once; never add a duplicate Undo checkpoint.
   if(!undoStack.length||signature(undoStack[undoStack.length-1])!==prior){
    undoStack.push(before);if(undoStack.length>MAX_HISTORY)undoStack.shift();
   }
   redoStack=[];historyButtons();saveSoon();
  }
  baseline=after;
 }
 // A placement is one musical action, not an assortment of DOM events.
 // Commit it synchronously once all its stars have been constructed. This also
 // covers placement by double-click and MIDI-triggered spawn paths.
 const originalSpawnAtPoint=spawnAtPoint;
 spawnAtPoint=function(...args){
  if(restoring)return originalSpawnAtPoint(...args);
  const before=gestureSnapshot||serialize();
  const result=originalSpawnAtPoint(...args);
  gestureSnapshot=null; // Do not commit the same placement again on pointerup.
  commit(before);
  return result;
 };
 // Voice-only undo is a surgical edit: do not restart the entire audio graph,
 // sequencer or unchanged voices when a cluster has merely been thinned.
 function voiceOnlySignature(project){
  const a=clone(project);delete a.savedAt;delete a.name;
  delete a.voices;delete a.constellations;delete a.selected;delete a.phrases;
  if(a.state){delete a.state.nextId;delete a.state.root;delete a.state.quality;delete a.state.morph;}
  if(a.keyboard)delete a.keyboard.shape;
  if(a.ui){
   delete a.ui.root;delete a.ui.quality;
   // These specify the waveform for FUTURE voices. They must never force
   // destruction/recreation of currently sounding oscillators on Undo/Redo.
   delete a.ui.wave;delete a.ui.randomOsc;delete a.wavePalette;
  }
  // Sequencer progression and live chord projection must not force a full
  // oscillator rebuild during a constellation-only Undo.
  // Transport runtime counters are deliberately not persisted.
  return JSON.stringify(a);
 }
 // Retiring notes leave the active voice array immediately. Their existing audio
 // nodes finish a short fade independently; this avoids 64-voice-limit failures
 // during very fast Undo/Redo traversal. Never interrupt unaffected oscillators.
 const retiring=[];
 const HISTORY_FADE=.36;
 function retireHistoryVoice(v){
  if(v.dead)return;
  const a=state.audio,now=a?.currentTime||0;
  v.dead=true;state.selected.delete(v.id);
  // The old release callback must not remove selection/group state of a new voice with the same ID.
  try{v.osc.onended=null}catch(_){}
  state.voices=state.voices.filter(x=>x!==v);
  try{v.gain.gain.cancelScheduledValues(now);v.gain.gain.setTargetAtTime(0,now,.075)}catch(_){}
  try{v.subGain?.gain.cancelScheduledValues(now);v.subGain?.gain.setTargetAtTime(0,now,.075)}catch(_){}
  for(const node of [v.echoSend,v.shimmerSend,v.grainSend,v.reverbSend,v.proximitySend])try{node?.gain?.setTargetAtTime(0,now,.06)}catch(_){}
  for(const osc of [v.osc,v.fmOsc,v.subOsc])try{osc?.stop(now+HISTORY_FADE+.055)}catch(_){}
  retiring.push(v);
  if(retiring.length>64){const old=retiring.shift();for(const osc of [old.osc,old.fmOsc,old.subOsc])try{osc?.stop()}catch(_){}}
  setTimeout(()=>{const i=retiring.indexOf(v);if(i>=0)retiring.splice(i,1)},1000);
 }
 function restoreVoiceOnly(project,{silent=false}={}){
  if(!project || !Array.isArray(project.voices) || !Array.isArray(project.constellations))return false;
  const current=serialize();
  if(current.name!==project.name||voiceOnlySignature(current)!==voiceOnlySignature(project))return false;
  const wanted=new Map(project.voices.map(v=>[v.id,v]));
  const present=new Map(state.voices.filter(v=>!v.dead&&!v.releaseAt).map(v=>[v.id,v]));
  let changed=false;
  // One fade per removed voice. Do not use global Release All duration here.
  for(const [id,v] of present)if(!wanted.has(id)){retireHistoryVoice(v);changed=true}
  for(const [id,data] of wanted){
   const existing=present.get(id);
   if(existing){
    // Undo of manual movement / local gravity edits: glide only intentional
    // center edits. Leave autonomous pitch, motion phase and position alive.
    if(Number.isFinite(data.base)&&Math.abs(existing.base-data.base)>.001){
     existing.centerRetune={from:existing.base,to:clamp(data.base,minMidi,maxMidi),start:performance.now(),ms:540};
     changed=true;
    }
    if(Number.isFinite(data.basePan)&&Math.abs(existing.basePan-data.basePan)>.001){
     existing.historyPanTransition={from:existing.basePan,to:clamp(data.basePan,-1,1),start:performance.now(),ms:540};
     changed=true;
    }
    // Non-positional voice controls can safely update in place. Gravity and
    // other continuous audio parameters already use smoothing in soundVoice().
    for(const key of ['level','tone','width','shimmer','grain','driftDepth','localGravity','driftSpeed','driftPath','pitchMode','positionMode','constellationLinked','constellationAnchorMidi','constellationAnchorPan','morphGroup']){
     if(data[key]!==undefined&&existing[key]!==data[key]){existing[key]=data[key];changed=true}
    }
    continue;
   }
   // A previous release may still have an oscillator scheduled to stop.
   // Do not cancel or re-use that source; a new gated oscillator crossfades in.
   const stale=state.voices.find(v=>v.id===id&&!v.dead);
   if(stale)retireHistoryVoice(stale);
   const midi=clamp(numeric(data.midi,data.base),minMidi,maxMidi);
   const pan=clamp(numeric(data.pan,data.basePan),-1,1);
   const v=voice(midi,pan,numeric(data.group),data.wave);
   if(!v)continue;
   for(const key of vFields){if(key==='wave'||key==='group')continue;
    if(data[key]!==undefined&&typeof data[key]!=='object')v[key]=data[key];}
   v.id=id;
   // Keep the historical spawn attack mature, then apply our short history fade.
   const age=Math.max(numeric(data.ageSeconds),numeric(data.attackDuration,0));
   v.createdAt=state.audio.currentTime-age;
   v.visualBornAt=performance.now()-age*1000;
   v.historyArrival={start:state.audio.currentTime,duration:HISTORY_FADE};
   v.transition=null;v.keyboardTarget=null;v.releaseAt=null;v.dead=false;v.trail=[];
   if(v.wave==='pulse'&&v.width!==undefined)try{v.osc.setPeriodicWave(periodicPulse(state.audio,v.width))}catch(_){}
   changed=true;
  }
  // A group topology/hold edit can matter even if its roster did not change.
  // Reconcile constellation metadata in place instead of falling back to a
  // destructive full-scene rebuild that snaps every oscillator.
  const normGroups=arr=>JSON.stringify(arr.map(g=>{const x=clone(g);delete x.ageMs;return x}));
  const groupChanged=normGroups(current.constellations)!==normGroups(project.constellations);
  // A waveform-palette edit affects only FUTURE spawns. It may be a separate
  // Undo step, or share a checkpoint with a placement gesture. Restore it in
  // place rather than rebuilding the currently playing audio graph.
  const paletteChanged=JSON.stringify(current.wavePalette)!==JSON.stringify(project.wavePalette)||['wave','randomOsc'].some(id=>
   project.ui?.[id]!==undefined && current.ui?.[id]!==project.ui[id]);
  const morphChanged=JSON.stringify(current.state.morph)!==JSON.stringify(project.state.morph);
  if(JSON.stringify(current.phrases)!==JSON.stringify(project.phrases)){
   phraseBank.restore(project.phrases);
   if(!changed&&!groupChanged&&!paletteChanged&&!morphChanged)return true;
  }
  if(!changed&&!groupChanged&&!paletteChanged&&!morphChanged)return false;
  if(morphChanged&&project.state.morph){Object.assign(state.morph,project.state.morph);window.__constilMorphRefresh?.();}
  if(paletteChanged){
   byId('randomOsc').checked=!!project.ui.randomOsc;
   byId('wave').value=project.ui.wave;
   restorePalette(project);
  }
  // Do not reset a living group's motion clock for palette-only Undo/Redo.
  if(groupChanged){
   constellationGroups.clear();
   const now=performance.now();
   for(const g of project.constellations){
    if(!Number.isFinite(Number(g.id)))continue;
    const item={created:now-Math.max(0,numeric(g.ageMs))};
    for(const k of groupFields)if(g[k]!==undefined)item[k]=clone(g[k]);
    constellationGroups.set(Number(g.id),item);
   }
  }
  state.nextId=Math.max(numeric(project.state?.nextId,1),...state.voices.map(v=>v.id+1),1);
  morphGroupByCluster.clear();for(const v of state.voices)if(!v.dead&&!v.releaseAt&&v.group>0)morphGroupByCluster.set(v.group,v.morphGroup||1);
  window.__constilMorphRefresh?.();
  state.selected=new Set((project.selected||[]).filter(id=>state.voices.some(v=>v.id===id&&!v.dead&&!v.releaseAt)));
  if(typeof updateCount==='function')updateCount();
  if(typeof updateWorkstation==='function')updateWorkstation();
  baseline=serialize();
  if(!silent)mark('Musical edit restored');
  return true;
 }
 function deepRestore(project,{silent=false}={}){
  if(project.voices.length>activeVoiceLimit())throw Error('Increase the voice limit to restore this scene');
  // Surgical musical edits keep unrelated audio voices and transport alive.
  if(silent && restoreVoiceOnly(project,{silent}))return;
  // Global gravity/motion edits are continuous controls: do not replace voices.
  if(silent){
   const cur=serialize(),a=clone(cur),b=clone(project);
   for(const x of [a,b]){
    delete x.savedAt;delete x.name;delete x.voices;delete x.selected;delete x.constellations;
    for(const key of ['gravity','motion','wander'])delete x.state[key];
    for(const key of ['gravity','motion','wander'])delete x.ui[key];
   }
   if(JSON.stringify(a)===JSON.stringify(b)){
    restoring=true;
    try{
     for(const key of ['gravity','motion','wander'])if(Number.isFinite(project.state[key]))state[key]=project.state[key];
     for(const id of ['gravity','motion','wander']){
      const control=byId(id);if(control&&project.ui[id]!=null){control.value=project.ui[id];control.dispatchEvent(new Event('input',{bubbles:true}));}
     }
     baseline=serialize();
    }finally{restoring=false}
    return;
   }
  }
  // Keep the old graph playing until the candidate and its controls are complete.
  const before=serialize(),old=state.voices,selection=state.selected;
  const groups=new Map(constellationGroups),morphGroups=new Map(morphGroupByCluster);
  const transport={...state.transport},keyboard={...state.keyboard,heldKeys:new Set(state.keyboard.heldKeys)};
  let success=false;
  restoring=true;clearTimeout(autosaveTimer);
  try{
   state.voices=[];state.selected=new Set();
   constellationGroups.clear();
   const sf=project.state;
   applyParameters(sf);
   Object.assign(state.keyboard,clone(pick(project.keyboard,keyboardKeys)));
   Object.assign(state.transport,{bpm:numeric(project.transport?.bpm,90),beats:numeric(project.transport?.beats,4),selected:-1,stepStarted:0,nextAt:0,editor:-1});
   Object.assign(oscCharacters,pick(project.oscCharacters||{},SPAWN_WAVES));
   if(typeof constellationIndex==='number'&&Number.isInteger(project.constellationIndex))chooseConstellationShape(project.constellationIndex);
   if(Number.isFinite(project.formationSeconds))setFormationHold(project.formationSeconds);
   // Only restore controls that are also exported by this build.
   for(const [id,val] of Object.entries(project.ui||{})){
    if(!Object.hasOwn(before.ui,id))continue;
    const e=byId(id);
    if(e.type==='checkbox')e.checked=!!val;else if([...e.options||[]].length&&!([...e.options].some(o=>o.value===String(val))))continue;else e.value=String(val);
   }
   // Do not simulate gestures during restore. The model owns gain and timing.
   for(const [key,control] of Object.entries({gravity:'gravity',motion:'motion',wander:'wander',bright:'brightness',volume:'master',release:'releaseSec',spawnSpread:'spawnSpread'})){
    const value=key==='release'?state[key]:Math.round(state[key]*100);
    byId(control).value=value;
    const label=byId(control+'O');if(label)label.textContent=value+(key==='release'?' s':'%');
   }
   byId('root').value=state.root;byId('quality').value=state.quality;
   restorePalette(project);
   const now=performance.now();for(const g of project.constellations){if(!Number.isFinite(Number(g.id)))continue;const restored={created:now-Math.max(0,numeric(g.ageMs))};for(const key of groupFields)if(g[key]!==undefined)restored[key]=clone(g[key]);constellationGroups.set(Number(g.id),restored)}
   morphGroupByCluster.clear();
   if(project.voices.length&&!state.audio)throw Error('Start audio before opening a performance');
   for(const data of project.voices){
    const midi=clamp(numeric(data.base,data.midi),minMidi,maxMidi),pan=clamp(numeric(data.basePan,data.pan),-1,1);
    const v=voice(midi,pan,numeric(data.group),data.wave);if(!v)throw Error('Could not construct voice');
    for(const key of vFields){if(['wave','group'].includes(key))continue;if(data[key]!==undefined&&typeof data[key]!=='object')v[key]=data[key];}
    v.createdAt=state.audio.currentTime-Math.max(0,numeric(data.ageSeconds));v.visualBornAt=performance.now()-Math.max(0,numeric(data.ageSeconds))*1000;
    v.transition=null;v.keyboardTarget=null;v.releaseAt=null;v.dead=false;v.trail=[];
    if(v.wave==='pulse'&&v.width!==undefined)try{v.osc.setPeriodicWave(periodicPulse(state.audio,v.width))}catch(_){}
   }
   state.nextId=Math.max(numeric(sf.nextId,1),...state.voices.map(v=>v.id+1),1);
   morphGroupByCluster.clear();for(const v of state.voices)if(v.group>0)morphGroupByCluster.set(v.group,v.morphGroup||1);
   refreshRestoredAudio();
   window.__constilMorphRefresh?.();
   state.selected=new Set((project.selected||[]).filter(id=>state.voices.some(v=>v.id===id)));
   Object.assign(state.keyboard,{playing:false,paused:false,loopHoldKey:null,heldKeys:new Set(),recordHeld:new Map(),recordLastAt:null,playedChord:null,stepIndex:0});
   byId('transportCountdown').textContent='—';
   if(typeof setSpawnMode==='function')setSpawnMode(state.spawnMode);
   if(typeof refreshPerformanceAudio==='function')refreshPerformanceAudio();
   if(typeof refreshPerformanceUI==='function')refreshPerformanceUI();
   if(typeof updateFxFaderUI==='function')updateFxFaderUI();
   if(typeof updateTempoUI==='function')updateTempoUI();
   if(typeof updateKeyboardStatus==='function')updateKeyboardStatus();
   if(typeof updateCount==='function')updateCount();
   if(typeof updateWorkstation==='function')updateWorkstation();
   byId('sessionName').value=project.name||'Untitled constellation';
   if(byId('keyboardScaleLock')&&byId('keyboardScaleLockWindow'))byId('keyboardScaleLockWindow').checked=byId('keyboardScaleLock').checked;
   if(!silent)mark('Performance loaded · '+state.voices.length+' voices · sequencer ready (stopped)');
   if(project.mappings){
    Object.assign(actionShortcuts,pick(project.mappings,Object.keys(actionShortcuts)));
    renderShortcutRows();updateXYToolLegends();
   }
   if(project.midiLearn)window.constilMidiMappings?.set?.(project.midiLearn);
   phraseBank.restore(project.phrases);
   baseline=serialize();
   if(project.mappings)try{localStorage.setItem('constil8t0r.shortcuts',JSON.stringify(actionShortcuts))}catch(_){/* session-only */}
   success=true;

   for(const v of old)fadeDetached(v);
  }catch(error){
   for(const v of state.voices)fadeDetached(v);
   state.voices=old;state.selected=selection;
   for(const [map,copy] of [[constellationGroups,groups],[morphGroupByCluster,morphGroups]]){
    map.clear();for(const [id,g] of copy)map.set(id,g);
   }
   applyParameters(before.state);Object.assign(state.keyboard,keyboard);Object.assign(state.transport,transport);
   Object.assign(oscCharacters,before.oscCharacters);Object.assign(actionShortcuts,before.mappings);
   chooseConstellationShape(before.constellationIndex);setFormationHold(before.formationSeconds);
   for(const [id,value] of Object.entries(before.ui)){
    const el=byId(id);if(el)el[el.type==='checkbox'?'checked':'value']=value;
   }
   restorePalette(before);byId('sessionName').value=before.name;
   setSpawnMode(state.spawnMode);refreshPerformanceAudio();refreshRestoredAudio();
   updateCount();updateKeyboardStatus();updateWorkstation();
   throw error;
  }finally{restoring=false;if(success)saveSoon()}
 }
 function refreshRestoredAudio(){
  if(!state.audio)return;
  state.master.gain.setTargetAtTime(state.volume*.65,state.audio.currentTime,.07);
  refreshFxParameters();setGranularHold(!!state.fx.hold);
 }
 function fadeDetached(v){
  v.dead=true;
  const t=state.audio?.currentTime||0;
  for(const node of [v.gain,v.subGain])try{node?.gain.cancelScheduledValues(t);node?.gain.setTargetAtTime(0,t,.01)}catch(_){/* detached */}
  for(const osc of [v.osc,v.fmOsc,v.subOsc])try{if(osc){osc.onended=null;osc.stop(t+.06)}}catch(_){/* already stopped */}

 }
 function step(direction){
  // Resolve any unfinished gesture before navigating the history. Timed event
  // callbacks must not add another checkpoint after an Undo has completed.
  gestureSnapshot=null;historyEpoch++;
  const to=direction==='undo'?undoStack:redoStack;
  const from=direction==='undo'?redoStack:undoStack;
  if(!to.length)return;
  const current=serialize(),currentSig=signature(current);
  // Old projects could already have redundant checkpoints. Skip those in one
  // press so a quick series of constellations always means one Undo per spawn.
  while(to.length&&signature(to[to.length-1])===currentSig)to.pop();
  if(!to.length){historyButtons();return;}
  const target=to.pop();
  from.push(current);if(from.length>MAX_HISTORY)from.shift();
  try{
   deepRestore(target,{silent:true});
   baseline=serialize();
   mark(direction==='undo'?'Undo · smooth restore':'Redo · smooth restore');
  }catch(e){from.pop();to.push(target);mark('History restore failed: '+e.message)}
  historyButtons();
 }
 byId('sessionUndo').addEventListener('click',()=>step('undo'));
 byId('sessionRedo').addEventListener('click',()=>step('redo'));
 const close=()=>overlay.hidden=true;
 byId('sessionOpen').addEventListener('click',()=>{overlay.hidden=false;byId('sessionName').focus();checkRecovery()});
 byId('sessionClose').onclick=close;
 overlay.addEventListener('pointerdown',e=>{if(e.target===overlay)close()});
 document.addEventListener('keydown',e=>{if(!overlay.hidden&&e.key==='Escape'){e.preventDefault();close();return}if(e.repeat||!((e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==='z')||e.target.closest?.('input,textarea,[contenteditable=true]'))return;e.preventDefault();e.stopImmediatePropagation();step(e.shiftKey?'redo':'undo')},true);
 byId('sessionExport').onclick=()=>{
  try{const p=serialize();const blob=new Blob([JSON.stringify(p,null,2)],{type:'application/json'});const url=URL.createObjectURL(blob);const a=document.createElement('a');a.href=url;a.download=(p.name||'constil8tor').replace(/[^a-z0-9 _-]/gi,'').trim().replace(/ +/g,'_').slice(0,50)+'.constil8tor.json';document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),2000);persist();mark('Performance file saved · '+p.voices.length+' voices')}catch(e){mark('Save failed: '+e.message)}
 };
 byId('sessionResume').onclick=()=>{
  checkRecovery();
  if(!recovery.available||!recovery.pending)return;
  try{
   const expected=recovery.check();
   if(expected!==null&&!confirm('Replace the saved recovery with this performance and resume autosaving?'))return;
   if(!recovery.adopt(expected)){mark('Recovery changed. Review it before retrying.');return}
   persist();
   mark(recovery.pending?'Autosave still paused. Save a project file.':'Current performance saved in this browser.');
  }catch(_){mark('Storage unavailable. Save a project file.')}
  finally{updateRecoveryUI()}
 };
 byId('sessionImport').onclick=()=>byId('sessionFile').click();
 byId('sessionFile').addEventListener('change',async e=>{const f=e.target.files?.[0];if(!f)return;try{if(f.size>2e6)throw Error('File is too large');const p=validateProject(JSON.parse(await f.text()));checkRecovery();const raw=recovery.available?recovery.check():null;if(recovery.pending&&recovery.hasRecovery&&!confirm('Opening a project replaces the protected recovery when loading succeeds. Continue?'))return;const before=serialize();deepRestore(p);adoptRecovery(raw);persist();undoStack.push(before);if(undoStack.length>MAX_HISTORY)undoStack.shift();redoStack=[];historyButtons();close()}catch(err){mark('Open failed: '+err.message)}finally{e.target.value=''}});
 byId('sessionRecover').onclick=()=>{try{const raw=recovery.check();if(!raw)throw Error('No recovery available');const before=serialize();deepRestore(validateProject(JSON.parse(raw)));adoptRecovery(raw);persist();undoStack.push(before);if(undoStack.length>MAX_HISTORY)undoStack.shift();redoStack=[];historyButtons();close()}catch(e){mark('Recovery failed: '+e.message)}};
 byId('sessionFresh').onclick=()=>{checkRecovery();const raw=recovery.available?recovery.check():null;if(!confirm('Start a new empty performance and replace any protected recovery? Your current scene remains available through Undo.'))return;const before=serialize();if(state.keyboard.playing)stopSequence();state.voices.slice().forEach(v=>{try{v.osc.stop();v.fmOsc?.stop();v.subOsc?.stop()}catch(_){}v.dead=true});state.voices=[];constellationGroups.clear();state.selected.clear();state.keyboard.sequence=[];phraseBank.restore();updateCount();updateKeyboardStatus();commit(before);adoptRecovery(raw);persist();close();mark('New empty performance')};
 // One history step per completed gesture or button action; never per audio/animation frame.
 // Capture before the event; compare once the app's own pointer/slider handlers have settled.
 const isOurUI=e=>!!e.target.closest?.('.session-dialog,.session-tools');
 const editTarget=e=>e.target.closest?.('button,input,select,canvas,.xy-performance-bar,.fx-fader,.stage-footer,.performance-rail,.controls,.panel');
 const holdTracking=e=>e.target.closest?.('input[type="range"],canvas,.fx-fader,.xy-bar-grip,[role="slider"],.panelhead');
 const transientIds=new Set(['start','mobileAudio','sessionOpen','sessionClose','sessionExport','sessionImport','sessionRecover','sessionUndo','sessionRedo']);
 document.addEventListener('pointerdown',e=>{
  if(restoring||isOurUI(e)||!editTarget(e)||transientIds.has(e.target.id))return;
  if(!gestureSnapshot)gestureSnapshot=serialize();
 },true);
 document.addEventListener('pointerup',()=>{
  if(!gestureSnapshot)return;const before=gestureSnapshot;gestureSnapshot=null;
  const epoch=historyEpoch;
  setTimeout(()=>{if(epoch===historyEpoch)commit(before)},25);
 },true);
 document.addEventListener('pointercancel',()=>{gestureSnapshot=null},true);
 document.addEventListener('change',e=>{if(restoring||isOurUI(e))return;const before=baseline||serialize();const epoch=historyEpoch;setTimeout(()=>{if(epoch===historyEpoch)commit(before)},15)},true);
 document.addEventListener('input',e=>{if(restoring||isOurUI(e))return;saveSoon()},true);
 // Keyboard actions (e.g. Delete, movement shortcuts and sequencer edits) can also modify the scene.
 document.addEventListener('keydown',e=>{if(restoring||isOurUI(e)||e.repeat||e.metaKey||e.ctrlKey||e.altKey||e.target.matches?.('input,textarea,select'))return;const before=serialize(),epoch=historyEpoch;setTimeout(()=>{if(epoch===historyEpoch)commit(before)},30)},true);
 // Commit a stable checkpoint for audio-triggered spawn/edit actions at a moderate cadence.
 // Autosave without creating Undo entries. Sequencer clock, animation and MIDI
 // can change state between checks; none of those is a deliberate edit.
 setInterval(()=>{if(!restoring&&!gestureSnapshot)persist()},10000);
 window.addEventListener('pagehide',persist);
 window.addEventListener('beforeunload',persist);
 historyButtons();baseline=serialize();
 checkRecovery();
 window.addEventListener('storage',e=>{if(e.key===STORAGE_KEY||e.key===null)checkRecovery()});
})();
