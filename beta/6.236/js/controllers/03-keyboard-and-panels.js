
(()=>{
  const quick=document.getElementById('quickKeyboard');
  const original=document.getElementById('keyboardToggle');
  if(!quick||!original)return;
  const refresh=()=>{
    const running=original.classList.contains('active') || original.textContent.toLowerCase().includes('keyboard on');
    quick.setAttribute('aria-pressed',String(running));
    quick.textContent=running?'⌨ Keyboard ON':'⌨ Enable keys';
  };
  quick.addEventListener('click',()=>{original.click();refresh();});
  original.addEventListener('click',()=>requestAnimationFrame(refresh));
  document.addEventListener('keydown',e=>{if(e.key==='Escape')requestAnimationFrame(refresh);});
  refresh();
  // Slot and window states remain driven by the existing synth and floating panel controls.
})();

// v6.13 selection-only quick editor; uses the same authoritative per-voice parameters as Voices.
(()=>{
 const panel=$('voiceMiniEdit');
 const knobs=[
  {id:'voiceMiniMotion',label:'voiceMiniMotionValue',get:v=>v.driftDepth*100,set:(v,n)=>{v.driftDepth=n/100;v.constellationLinked=false}},
  {id:'voiceMiniGravity',label:'voiceMiniGravityValue',get:v=>(v.localGravity??1)*100,set:(v,n)=>{v.localGravity=n/100;v.constellationLinked=false}},
  {id:'voiceMiniLevel',label:'voiceMiniLevelValue',get:v=>v.level*100,set:(v,n)=>{v.level=n/100}},
  {id:'voiceMiniSend',label:'voiceMiniSendValue',get:v=>(v.shimmer+v.grain)*50,set:(v,n)=>{v.shimmer=n/100;v.grain=n/100}}
 ];
 function current(){return state.voices.filter(v=>state.selected.has(v.id)&&!v.dead&&!v.releaseAt)}
 function refresh(){
  const arr=current();panel.hidden=!arr.length;
  const spreadWrap=$('voiceMiniSpreadWrap');
  spreadWrap.hidden=arr.length<3;
  if(!arr.length)return;
  if(arr.length>=3){
   const mainSpread=$('selectionSpread'),miniSpread=$('voiceMiniSpread');
   if(document.activeElement!==miniSpread)miniSpread.value=mainSpread.value;
   $('voiceMiniSpreadValue').textContent=miniSpread.value+'%';
  }
  $('voiceMiniTitle').textContent=arr.length===1?'1 VOICE':arr.length+' VOICES';
  for(const knob of knobs){
   const input=$(knob.id);
   if(document.activeElement===input)continue;
   const n=Math.round(arr.reduce((sum,v)=>sum+knob.get(v),0)/arr.length);
   input.value=String(n);$(knob.label).textContent=n+'%';
  }
 }
 for(const knob of knobs){
  const input=$(knob.id);
  input.addEventListener('input',()=>{
   const n=Number(input.value);
   for(const v of current())knob.set(v,n);
   $(knob.label).textContent=Math.round(n)+'%';
   // Synchronize detail-panel readings from same voice state, never duplicate storage.
   updateWorkstation();
  });
  input.addEventListener('pointerup',()=>{input.blur();refresh()});
 }
 // Delegate to the existing selection pitch-spread engine, preserving its
 // snapshot and reset logic. Both sliders remain views of the same value.
 const miniSpread=$('voiceMiniSpread'),mainSpread=$('selectionSpread');
 miniSpread.addEventListener('input',()=>{
  if(current().length<3)return;
  mainSpread.value=miniSpread.value;
  mainSpread.dispatchEvent(new Event('input',{bubbles:true}));
  $('voiceMiniSpreadValue').textContent=miniSpread.value+'%';
 });
 mainSpread.addEventListener('input',()=>{
  if(document.activeElement!==miniSpread)miniSpread.value=mainSpread.value;
  $('voiceMiniSpreadValue').textContent=mainSpread.value+'%';
 });
 $('voiceMiniClose').addEventListener('click',()=>{state.selected.clear();updateCount();});
 // The existing selection changes all flow through updateCount() or updateWorkstation().
 const existingCount=updateCount;
 updateCount=function(){existingCount();refresh()};
 const existingWorkstation=updateWorkstation;
 updateWorkstation=function(){existingWorkstation();refresh()};
 refresh();
})();

// Compact wave illustrations: visual-only SVG, native waveform buttons and handlers preserved.
(()=>{
 const paths={pulse:'M0 25 H11 V7 H28 V25 H45 V7 H62 V25 H79',pwm:'M0 26 H8 V6 H17 V26 H38 V6 H60 V26 H79',square:'M0 25 V8 H19 V25 H40 V8 H61 V25 H79',sawtooth:'M0 27 L19 7 V27 L39 7 V27 L59 7 V27 L79 7',softsaw:'M0 26 Q8 21 17 7 Q19 18 19 26 Q27 21 37 7 Q39 18 39 26 Q47 21 57 7 Q59 18 59 26 L79 8',triangle:'M0 26 L20 7 L40 26 L60 7 L79 26',sine:'M0 17 Q10 -4 20 17 T40 17 T60 17 T80 17',organ:'M0 22 C9 2 15 3 21 20 S34 33 41 17 S54 5 61 19 S71 25 79 15',fm:'M0 18 Q6 -2 12 17 T24 17 Q28 -2 32 17 T44 17 Q51 34 56 15 T68 15 Q73 30 79 14'};
 const labels={pulse:'Pulse',pwm:'PWM',square:'Square',sawtooth:'Saw',softsaw:'Soft Saw',triangle:'Triangle',sine:'Sine',organ:'Organ',fm:'FM'};
 const ns='http://www.w3.org/2000/svg';
 for(const button of document.querySelectorAll('.wave-console button[data-main-wave]')){
  const type=button.dataset.mainWave;if(!paths[type])continue;
  const svg=document.createElementNS(ns,'svg');svg.setAttribute('viewBox','0 0 80 36');svg.setAttribute('preserveAspectRatio','none');svg.setAttribute('class','osc-glyph');svg.setAttribute('aria-hidden','true');
  const track=document.createElementNS(ns,'g');track.setAttribute('class','osc-wave-track');track.setAttribute('transform','translate(0 0)');
  for(let i=-1;i<=2;i++){
   const path=document.createElementNS(ns,'path');path.setAttribute('d',paths[type]);path.setAttribute('transform',`translate(${i*80} 0)`);path.setAttribute('stroke','currentColor');path.setAttribute('stroke-width','2.3');path.setAttribute('fill','none');path.setAttribute('stroke-linecap','round');path.setAttribute('stroke-linejoin','round');track.append(path);
  }
  svg.append(track);
  const label=document.createElement('span');label.className='osc-label';label.textContent=labels[type];button.replaceChildren(svg,label);
  button.setAttribute('aria-label',labels[type]+' oscillator');
 }
})();
// Float and collapse the quick edit without interfering with canvas pointer capture.
(()=>{
 const mini=$('voiceMiniEdit'),head=mini.querySelector('header'),toggle=$('voiceMiniMinimize'),stage=mini.parentElement;
 if(window.innerWidth<=850){mini.classList.add('is-minimized');toggle.textContent='+';toggle.setAttribute('aria-label','Expand voice editor');}
 let dragging=null;
 function keepToolsVisible(){
  if(mini.hidden)return;const sr=stage.getBoundingClientRect(),r=mini.getBoundingClientRect(),maxX=Math.max(0,stage.clientWidth-r.width),maxY=Math.max(0,stage.clientHeight-r.height),left=clamp(r.left-sr.left,0,maxX),top=clamp(r.top-sr.top,0,maxY),pad=5;
  const obs=[...stage.querySelectorAll('.xy-tools,.session-tools,.xy-performance-bar')].map(e=>e.getBoundingClientRect()).filter(b=>b.width&&b.height).map(b=>({x:b.left-sr.left,y:b.top-sr.top,w:b.width,h:b.height}));
  const overlap=(x,y,b)=>x<b.x+b.w+pad&&x+r.width>b.x-pad&&y<b.y+b.h+pad&&y+r.height>b.y-pad;
  if(!obs.some(b=>overlap(left,top,b)))return;
  const xs=[left,0,maxX],ys=[top,0,maxY];for(const b of obs){xs.push(b.x-r.width-pad,b.x+b.w+pad);ys.push(b.y-r.height-pad,b.y+b.h+pad)}
  const candidates=[];for(const x of xs)for(const y of ys)if(x>=0&&x<=maxX&&y>=0&&y<=maxY&&!obs.some(b=>overlap(x,y,b)))candidates.push([x,y]);
  candidates.sort((a,b)=>Math.hypot(a[0]-left,a[1]-top)-Math.hypot(b[0]-left,b[1]-top));
  if(candidates.length){const [x,y]=candidates[0];mini.style.left=x+'px';mini.style.top=y+'px';mini.style.right='auto';mini.style.setProperty('--voice-edit-left',x+'px');mini.style.setProperty('--voice-edit-right','auto');mini.style.setProperty('--voice-edit-top',y+'px');}
 }
 new MutationObserver(()=>requestAnimationFrame(keepToolsVisible)).observe(mini,{attributes:true,attributeFilter:['hidden']});window.addEventListener('resize',()=>requestAnimationFrame(keepToolsVisible));
 toggle.addEventListener('click',()=>{const before=toggle.getBoundingClientRect();const minimized=mini.classList.toggle('is-minimized');toggle.textContent=minimized?'+':'−';toggle.setAttribute('aria-label',minimized?'Expand voice editor':'Minimize voice editor');const after=toggle.getBoundingClientRect(),r=mini.getBoundingClientRect(),s=stage.getBoundingClientRect();const left=clamp(r.left-s.left+before.left-after.left,0,Math.max(0,stage.clientWidth-mini.offsetWidth));mini.style.left=left+'px';mini.style.right='auto';mini.style.setProperty('--voice-edit-left',left+'px');mini.style.setProperty('--voice-edit-right','auto');requestAnimationFrame(keepToolsVisible);});
 head.addEventListener('pointerdown',e=>{
  if(e.button!==0||e.target.closest('button'))return;
  const stageRect=stage.getBoundingClientRect(),rect=mini.getBoundingClientRect();
  mini.style.right='auto';mini.style.left=(rect.left-stageRect.left)+'px';mini.style.top=(rect.top-stageRect.top)+'px';
  dragging={id:e.pointerId,x:e.clientX,y:e.clientY,left:rect.left-stageRect.left,top:rect.top-stageRect.top};head.setPointerCapture(e.pointerId);e.preventDefault();
 });
 head.addEventListener('pointermove',e=>{if(!dragging||e.pointerId!==dragging.id)return;
  const maxX=Math.max(0,stage.clientWidth-mini.offsetWidth),maxY=Math.max(0,stage.clientHeight-mini.offsetHeight);
  let left=clamp(dragging.left+e.clientX-dragging.x,0,maxX);
  let top=clamp(dragging.top+e.clientY-dragging.y,0,maxY);
  // Avoid hiding the main tool strip (including Morph) beneath a tall editor.
  const bar=stage.querySelector('.xy-performance-bar');if(bar){
   const sr=stage.getBoundingClientRect(),br=bar.getBoundingClientRect();
   const bx=br.left-sr.left,by=br.top-sr.top;
   if(left<bx+br.width+5&&left+mini.offsetWidth>bx-5&&top<by+br.height+6&&top+mini.offsetHeight>by-6){
    const above=by-mini.offsetHeight-9,below=by+br.height+9;
    top=above>=0?Math.min(top,above):(below<=maxY?Math.max(top,below):top);
   }
  }
  mini.style.left=left+'px';mini.style.top=top+'px';mini.style.setProperty('--voice-edit-left',left+'px');mini.style.setProperty('--voice-edit-right','auto');mini.style.setProperty('--voice-edit-top',top+'px');keepToolsVisible();
 });
 const end=e=>{if(dragging&&e.pointerId===dragging.id)dragging=null;};
 head.addEventListener('pointerup',end);head.addEventListener('pointercancel',end);
})();

// Optional analysis-only audio input: separate stable-note and attack detectors.
(()=>{
 const ui={start:$('audioInputStart'),stop:$('audioInputStop'),device:$('audioInputDevice'),meter:$('audioInputMeter'),pitch:$('audioInputPitchMode'),spawn:$('audioInputSpawn'),sensitivity:$('audioInputThreshold'),gap:$('audioInputGap'),hold:$('audioInputHold'),octave:$('audioInputOctave'),fallback:$('audioInputFallback'),manual:$('audioInputManual'),auto:$('audioInputAuto'),status:$('audioInputStatus'),indicator:$('audioInputIndicator'),stable:$('audioInputStable'),triggerInfo:$('audioInputTriggerInfo')};
 let stream=null,source=null,analyser=null,frame=0,lastHit=0,envelope=0,fastEnergy=0,slowEnergy=0,noiseFloor=.002,gateReady=true,autoEnabled=true;
 let candidateNote=null,candidateSince=0,lastStableNote=null,lastPitchCheck=0,latestDetected=null,lastDetectedAt=0,lastTriggerPitch=null;
 const pitchHistory=[],fft=new Float32Array(4096);
 const writeStatus=s=>{ui.status.textContent=s;};
 function currentRms(data){let sum=0;for(let i=0;i<data.length;i++)sum+=data[i]*data[i];return Math.sqrt(sum/data.length);}
 // YIN-like difference function with refined lag; pitch estimation is display-only until stable.
 function estimatePitch(data,sampleRate){
  const decimation=2,n=Math.floor(data.length/decimation),rate=sampleRate/decimation;
  const minLag=Math.max(15,Math.floor(rate/1000)),maxLag=Math.min(Math.floor(rate/70),Math.floor(n/2)-1);
  if(maxLag<=minLag)return null;
  const mean=new Float32Array(maxLag+1);let cumulative=0,bestLag=0,bestScore=1;
  for(let tau=1;tau<=maxLag;tau++){
   let difference=0;
   for(let j=0;j<n-maxLag;j+=2){const delta=data[j*decimation]-data[(j+tau)*decimation];difference+=delta*delta;}
   cumulative+=difference;
   mean[tau]=tau===1?1:difference*tau/Math.max(1e-10,cumulative);
  }
  for(let tau=minLag;tau<=maxLag;tau++){
   const score=mean[tau];
   if(score<.19){let candidate=tau;while(candidate+1<=maxLag&&mean[candidate+1]<mean[candidate])candidate++;bestLag=candidate;bestScore=mean[candidate];break;}
   if(score<bestScore){bestScore=score;bestLag=tau;}
  }
  if(!bestLag||bestScore>.25)return null;
  const left=mean[Math.max(1,bestLag-1)],middle=mean[bestLag],right=mean[Math.min(maxLag,bestLag+1)];
  const delta=.5*(left-right)/(left-2*middle+right||1);
  const hz=rate/(bestLag+clamp(delta,-.5,.5));
  if(!Number.isFinite(hz)||hz<70||hz>1000)return null;
  return {midi:clamp(hzMidi(hz),minMidi,maxMidi),confidence:clamp(1-bestScore,0,1)};
 }
 function resetTracking(){candidateNote=null;candidateSince=0;lastStableNote=null;pitchHistory.length=0;latestDetected=null;lastDetectedAt=0;gateReady=true;lastHit=0;lastPitchCheck=0;fastEnergy=slowEnergy=0;noiseFloor=.002;}
 function stopInput(){
  if(frame)cancelAnimationFrame(frame);frame=0;
  if(source){try{source.disconnect()}catch(_){}}source=null;
  if(stream)stream.getTracks().forEach(t=>t.stop());stream=null;analyser=null;
  ui.start.disabled=false;ui.stop.disabled=true;ui.indicator.textContent='OFF';ui.meter.style.width='0%';
  $('audioInputDetected').textContent='Pitch —';$('audioInputConfidence').textContent='Listening level —';ui.stable.textContent='Input stopped';writeStatus('Input stopped');resetTracking();
 }
 async function devices(){
  if(!navigator.mediaDevices?.enumerateDevices)return;
  const old=ui.device.value;
  try{const items=(await navigator.mediaDevices.enumerateDevices()).filter(d=>d.kind==='audioinput');
   ui.device.replaceChildren(new Option('Default microphone',''));
   for(const [i,d] of items.entries())ui.device.add(new Option(d.label||('Audio input '+(i+1)),d.deviceId));
   if([...ui.device.options].some(o=>o.value===old))ui.device.value=old;
  }catch(_){/* Device enumeration can be unavailable until permission is granted. */}
 }
 function fallbackPitch(){
  switch(ui.fallback.value){
   case 'random': return 48+Math.round(Math.random()*24);
   case 'near': return clamp((Number.isFinite(lastTriggerPitch)?lastTriggerPitch:60)+(Math.random()-.5)*18,minMidi,maxMidi);
   default: return Number(ui.fallback.value)||60;
  }
 }
 function trigger(pitch,kind='auto'){
  if(!state.audio)return;
  const sourcePitch=Number.isFinite(pitch)?pitch:fallbackPitch();
  const midi=clamp(sourcePitch+(Number.isFinite(pitch)?Number(ui.octave.value):0),minMidi,maxMidi);
  const pan=clamp((Math.random()-.5)*.8,-1,1);
  const count=ui.spawn.value==='cluster'?Math.max(1,Number($('count').value)||5):1;
  const group=state.nextId,spread=state.spawnSpread,created=[];
  for(let i=0;i<count;i++){
   const fraction=count<2?0:(i-(count-1)/2)/Math.max(1,(count-1)/2);
   const p=clamp(midi+(count>1?fraction*(.15+spread*10)+(Math.random()-.5)*spread*2:0),minMidi,maxMidi);
   const x=clamp(pan+(count>1?fraction*spread*.5:0),-1,1);
   const v=voice(p,x,group);if(v)created.push(v);
  }
  if(created.length){
   lastTriggerPitch=midi;
   state.ripples.push({x:panX(pan),y:midiY(midi),t:performance.now()});
   ui.triggerInfo.textContent=kind+' · '+midiName(midi)+' · '+created.length+' voices';
   writeStatus((ui.spawn.value==='cluster'?'Cluster':'Voice')+' · '+midiName(midi)+' · '+created.length+' voices');
  }
 }
 function tick(now){
  if(!analyser)return;
  analyser.getFloatTimeDomainData(fft);
  const rms=currentRms(fft);envelope=.78*envelope+.22*rms;
  fastEnergy=.35*fastEnergy+.65*rms;slowEnergy=.96*slowEnergy+.04*rms;
  const level=Math.min(100,Math.sqrt(Math.max(0,envelope))*300);ui.meter.style.width=level.toFixed(1)+'%';
  const sensitivity=Number(ui.sensitivity.value)/100;
  // Sensitivity maps to both the amplitude gate and the attack prominence threshold.
  const threshold=.0025+.070*Math.pow(1-sensitivity,2.25);
  const prominence=1.95-1.10*sensitivity;
  const gap=Number(ui.gap.value),pitched=ui.pitch.value==='sing';
  const minHold=Number(ui.hold.value);
  if(pitched){
   if(now-lastPitchCheck>=60){
    lastPitchCheck=now;
    const result=envelope>Math.max(.003,threshold*.36)?estimatePitch(fft,state.audio.sampleRate):null;
    if(result&&result.confidence>.76){
     pitchHistory.push(result.midi);if(pitchHistory.length>6)pitchHistory.shift();
     const ordered=[...pitchHistory].sort((a,b)=>a-b),median=ordered[Math.floor(ordered.length/2)];
     const spread=Math.max(...pitchHistory)-Math.min(...pitchHistory);
     $('audioInputDetected').textContent='Pitch '+midiName(median);
     $('audioInputConfidence').textContent=Math.round(result.confidence*100)+'% confidence';
     if(spread<.85&&pitchHistory.length>=3){
      latestDetected=median;lastDetectedAt=now;
      const note=Math.round(median);
      if(candidateNote===null||candidateNote!==note){candidateNote=note;candidateSince=now;}
      const held=now-candidateSince;
      ui.stable.textContent=held>=minHold?'Stable · '+midiName(median):'Holding '+midiName(median)+' · '+Math.round(Math.min(100,100*held/minHold))+'%';
      if(autoEnabled&&held>=minHold&&lastStableNote!==note&&now-lastHit>=gap){
       trigger(median,'Auto');lastHit=now;lastStableNote=note;
      }
     }else{ui.stable.textContent='Stabilizing pitch…';}
    }else{
     pitchHistory.length=0;candidateNote=null;candidateSince=0;
     $('audioInputDetected').textContent=latestDetected&&now-lastDetectedAt<1200?'Last '+midiName(latestDetected):'Pitch —';
     $('audioInputConfidence').textContent=envelope<threshold*.36?'Waiting for sound':'Unstable pitch';
     ui.stable.textContent='Waiting for stable note';
    }
    // Need a real rest before the exact same sung note is eligible again.
    if(envelope<threshold*.28){lastStableNote=null;pitchHistory.length=0;candidateNote=null;candidateSince=0;}
   }
  }else{
   $('audioInputDetected').textContent='Transient mode';
   $('audioInputConfidence').textContent='Level '+Math.round(level)+'%';
   ui.stable.textContent='Attack ratio '+(fastEnergy/Math.max(.0005,slowEnergy)).toFixed(1)+'×';
   // Track a quiet baseline, and insist on both absolute energy and a transient increase.
   if(rms<slowEnergy*1.1)noiseFloor=.98*noiseFloor+.02*rms;
   const absolute=Math.max(threshold,noiseFloor*(1.15+.9*(1-sensitivity)));
   const rising=fastEnergy>absolute&&fastEnergy>Math.max(.0005,slowEnergy)*prominence;
   if(fastEnergy<absolute*.57)gateReady=true;
   if(autoEnabled&&rising&&gateReady&&now-lastHit>=gap){trigger(null,'Transient');lastHit=now;gateReady=false;}
  }
  frame=requestAnimationFrame(tick);
 }
 async function startInput(){
  if(stream)return;
  if(!navigator.mediaDevices?.getUserMedia){writeStatus('Microphone input requires HTTPS and a supported browser');return;}
  ui.start.disabled=true;
  try{
   startAudio();if(!state.audio)throw Error('Audio unavailable');
   const id=ui.device.value;
   const constraints={audio:{echoCancellation:false,noiseSuppression:false,autoGainControl:false,...(id?{deviceId:{exact:id}}:{})},video:false};
   const s=await navigator.mediaDevices.getUserMedia(constraints);
   stream=s;source=state.audio.createMediaStreamSource(s);analyser=state.audio.createAnalyser();
   analyser.fftSize=4096;analyser.smoothingTimeConstant=0;
   source.connect(analyser); // Never connect microphone to destination or synth output.
   ui.stop.disabled=false;ui.indicator.textContent='LISTENING';writeStatus('Listening · Singing holds stable pitches; Transients uses attacks · input is not monitored');
   await devices();envelope=0;resetTracking();frame=requestAnimationFrame(tick);
   stream.getAudioTracks().forEach(track=>track.addEventListener('ended',stopInput,{once:true}));
  }catch(e){stopInput();writeStatus('Input unavailable: '+(e?.name==='NotAllowedError'?'permission denied':e?.message||'device error'));}
 }
 ui.start.addEventListener('click',startInput);ui.stop.addEventListener('click',stopInput);
 ui.device.addEventListener('change',()=>{if(stream){stopInput();writeStatus('Device changed · press Enable input to listen');}});
 ui.sensitivity.addEventListener('input',()=>{$('audioInputThresholdO').textContent=ui.sensitivity.value+'%'});
 ui.gap.addEventListener('input',()=>{$('audioInputGapO').textContent=ui.gap.value+' ms'});
 ui.hold.addEventListener('input',()=>{$('audioInputHoldO').textContent=ui.hold.value+' ms'});
 ui.auto.addEventListener('click',()=>{autoEnabled=!autoEnabled;ui.auto.textContent='Auto: '+(autoEnabled?'ON':'OFF');ui.auto.classList.toggle('active',autoEnabled);ui.auto.setAttribute('aria-pressed',String(autoEnabled));});
 ui.manual.addEventListener('click',()=>{
  if(!state.audio)startAudio();
  const now=performance.now();
  trigger(latestDetected!==null&&now-lastDetectedAt<1800?latestDetected:null,'Manual');
 });
 ui.pitch.addEventListener('change',()=>{resetTracking();ui.stable.textContent='Waiting for input';writeStatus(ui.pitch.value==='sing'?'Singing: hold a clear note until its pitch stabilizes':'Transients: tap, clap or drum to spawn')});
 document.addEventListener('visibilitychange',()=>{if(document.hidden&&stream)stopInput();});
 devices();
})();
