
(()=>{
 'use strict';
 // Experimental, page-only free-time stereo phrases. No persistent schema,
 // overdub, clock sync or graph nodes until explicitly recording/playing.
 const recorder=document.querySelector('.constil-recorder'),mobile=document.getElementById('mobile159');
 if(!recorder)return;
 const slots=Array.from({length:4},()=>({buffer:null,frames:0,source:null,gain:null,level:.85,drift:true,filter:0,nodes:null}));
 let capture=null,observed=null;
 function frameLimit(rate){return Math.min(Math.floor(rate*12),576000)}
 // Fold the first 30 ms into the tail, then begin at the next contiguous
 // sample. Raised cosine weights sum to unity even for correlated material.
 function joinPhrase(buffer,frames){
  const n=Math.min(Math.round(buffer.sampleRate*.030),Math.floor(frames/4));
  for(let ch=0;ch<buffer.numberOfChannels;ch++){
   const data=buffer.getChannelData(ch);
   for(let i=0;i<n;i++){
    const t=.5-.5*Math.cos(Math.PI*i/(n-1));
    data[frames-n+i]=data[frames-n+i]*(1-t)+data[i]*t;
   }
   data.copyWithin(0,n,frames);
   data.fill(0,frames-n,frames);
  }
  return frames-n;
 }
 function applyLevel(s){
  if(s.gain&&!s.clearing)s.gain.gain.setTargetAtTime(s.level,s.gain.context.currentTime,.012);
 }
 // Export exactly the played frames, not the preallocated silent capacity.
 function phraseWav(buffer,frames){
  if(!Number.isInteger(frames)||frames<1||frames>buffer.length||frames>576000||buffer.numberOfChannels!==2)throw Error('Invalid phrase buffer');
  const rate=buffer.sampleRate,out=new ArrayBuffer(44+frames*4),v=new DataView(out);
  const tag=(offset,str)=>{for(let i=0;i<str.length;i++)v.setUint8(offset+i,str.charCodeAt(i));};
  tag(0,'RIFF');v.setUint32(4,36+frames*4,true);tag(8,'WAVE');tag(12,'fmt ');v.setUint32(16,16,true);
  v.setUint16(20,1,true);v.setUint16(22,2,true);v.setUint32(24,rate,true);v.setUint32(28,rate*4,true);v.setUint16(32,4,true);v.setUint16(34,16,true);
  tag(36,'data');v.setUint32(40,frames*4,true);
  const left=buffer.getChannelData(0),right=buffer.getChannelData(1);
  const pcm=x=>Math.round(Math.max(-1,Math.min(1,Number.isFinite(x)?x:0))*32767);
  for(let i=0;i<frames;i++){v.setInt16(44+i*4,pcm(left[i]),true);v.setInt16(46+i*4,pcm(right[i]),true);}
  return out;
 }
 function exportPhrase(i){
  const s=slots[i];if(!s.buffer||capture||slots.some(x=>x.source))return;
  let url=null,a=null;
  try{
   const blob=new Blob([phraseWav(s.buffer,s.frames)],{type:'audio/wav'});
   url=URL.createObjectURL(blob);a=document.createElement('a');a.href=url;a.download='constil8tor-phrase-'+(i+1)+'-'+Date.now()+'.wav';document.body.append(a);a.click();
   announce('WAV export requested for slot '+(i+1)+'.');
  }catch(err){announce('Loop export failed; the slot is retained.');console.warn('Loop export',err);}
  finally{a?.remove();if(url){const savedUrl=url;setTimeout(()=>URL.revokeObjectURL(savedUrl),60000);}}
 }
 const panel=document.createElement('section');panel.id='livingLoopPanel';panel.hidden=true;panel.setAttribute('aria-label','Performance deck');
 const header=document.createElement('header'),title=document.createElement('strong');title.textContent='Looper';header.append(title);panel.append(header);
 function makeButton(text,fn,parent){const b=document.createElement('button');b.type='button';b.textContent=text;b.addEventListener('click',fn);parent.append(b);return b;}
 const size=makeButton('Compact',()=>{
  const small=panel.classList.toggle('smallDeck');size.textContent=small?'Expand':'Compact';
  size.setAttribute('aria-pressed',String(small));bank(false);foldDeck(false);panel.scrollTop=0;
 },header);
 size.id='deckSize';size.title='Toggle compact performance mixer';
 const jump=makeButton('Master',()=>{
  const back=jump.textContent==='Live';
  panel.scrollTop=back?0:panel.scrollTop+masterRow.getBoundingClientRect().top-header.getBoundingClientRect().bottom-5;
 },header);
 jump.id='deckJump';
 panel.addEventListener('scroll',()=>{
  jump.textContent=panel.scrollTop>60&&masterRow.getBoundingClientRect().top<panel.getBoundingClientRect().bottom?'Live':'Master';
 },{passive:true});
 const fold=makeButton('−',()=>foldDeck(!panel.classList.contains('folded')),header);
 fold.id='deckFold';fold.setAttribute('aria-expanded','true');fold.setAttribute('aria-label','Collapse deck');
 function foldDeck(on){
  panel.classList.toggle('folded',on);
  fold.textContent=on?'+':'−';fold.setAttribute('aria-expanded',String(!on));
  fold.setAttribute('aria-label',on?'Expand deck':'Collapse deck');
  syncScopes();
 }
 const minimize=makeButton('−',()=>{hide(false);revealMonitor();monitor.querySelector('button').focus({preventScroll:true})},header);minimize.id='livingLoopMinimize';minimize.title='Minimize to compact looper';minimize.setAttribute('aria-label',minimize.title);
 const close=makeButton('×',()=>{hide(true);monitor.dataset.dismissed='true';monitor.hidden=true;paintMonitor()},header);close.id='livingLoopClose';close.title='Close mixer';close.setAttribute('aria-label','Close mixer');
 const description=document.createElement('p');description.textContent='Only live sound is captured. Up to 12 s · session only.';panel.append(description);
  // Each channel uses the live filter curve, with its own position and sweep.
 function filterStrip(s,i,row){
  const strip=document.createElement('div');strip.className='channelFilter';
  const position=document.createElement('output');position.className='cutoff';strip.append(position);
  const range=document.createElement('input');range.type='range';range.min=-100;range.max=100;range.value=0;
  range.setAttribute('aria-label',(i<0?'Master Out':'Loop '+(i+1))+' low pass to high pass');strip.append(range);
  if(i<0)range.id='masterFilter';
  const left=makeButton('Close',()=>sweep(-1),strip);
  const seconds=document.createElement('input');seconds.type='number';seconds.min=1;seconds.max=120;seconds.value=12;
  seconds.setAttribute('aria-label',(i<0?'Master Out':'Loop '+(i+1))+' sweep seconds');
  const duration=document.createElement('label');duration.title='Sweep seconds · Drag vertically or scroll';duration.append(seconds,'s');strip.append(duration);
  window.bindSweepDuration(seconds);
  seconds.onchange=()=>seconds.value=clamp(Math.round(+seconds.value||12),1,120);
  const right=makeButton('Open',()=>sweep(1),strip);
  row.append(strip);
  let frame=0;
  function paint(){
   left.disabled=!frame&&s.filter<=-100;right.disabled=!frame&&s.filter>=100;
   left.textContent=frame?'Stop':'Close';right.textContent=frame?'Stop':'Open';
   position.textContent=s.filter?(s.filter<0?'LP ':'HP ')+Math.round(Math.abs(s.filter)):'Flat';
   range.value=s.filter;
  }
  function set(value){
   s.filter=value;
   if(s.nodes)applyFilterCurve(s.nodes,s.nodes.bus.context.currentTime,value);
   paint();
  }
  function halt(){cancelAnimationFrame(frame);frame=0;paint()}
  function sweep(direction){
   if(frame){halt();return}
   const start=performance.now(),from=s.filter,to=filterDestination(from,direction);
   const length=clamp(+seconds.value||12,1,120)*1000;
   function tick(t){
    const u=clamp((t-start)/length,0,1);
    frame=u<1?requestAnimationFrame(tick):0;
    set(from+(to-from)*u*u*(3-2*u));
   }
   tick(start);
  }
  manualFilter(range,()=>!!frame,halt,()=>s.filter);
  range.oninput=()=>{const v=+range.value;halt();set(v)};
  range.ondblclick=()=>{halt();set(0)};
  s.reset=()=>{halt();set(0);seconds.value=12};
  s.halt=halt;paint();
 }
 const rows=slots.map((_,i)=>{
  const row=document.createElement('div');row.className='loop-slot';row.dataset.slot=String(i+1);
  const label=document.createElement('span');row.append(label);
  const action=makeButton('Record',()=>activate(i),row);action.id='livingLoopSlot'+(i+1);
  const clear=makeButton('Clear',()=>clearTake(i),row);clear.id='livingLoopClear'+(i+1);
  const save=makeButton('WAV',()=>exportPhrase(i),row);save.id='livingLoopWav'+(i+1);save.setAttribute('aria-label','Export slot '+(i+1)+' as WAV');
  const volume=document.createElement('input'),readout=document.createElement('output');
  volume.type='range';volume.min=0;volume.max=100;volume.value=85;volume.id='loopVolume'+(i+1);
  volume.setAttribute('aria-label','Loop '+(i+1)+' volume');readout.htmlFor.value=volume.id;readout.value='85%';
  volume.oninput=()=>{slots[i].level=Number(volume.value)/100;readout.value=volume.value+'%';applyLevel(slots[i]);showGain(i)};
  const level=document.createElement('label');level.className='loopLevel';level.title='Loop volume · Independent level';level.append(volume,readout);
  const canvas=document.createElement('canvas');canvas.width=400;canvas.height=100;canvas.setAttribute('aria-hidden','true');
  row.append(canvas,action,level);filterStrip(slots[i],i,row);
  const files=document.createElement('div');files.className='slotFiles';const drift=makeButton('Drift',()=>{
   const s=slots[i];s.drift=!s.drift;drift.setAttribute('aria-pressed',String(s.drift));
   if(s.depth)s.depth.gain.setTargetAtTime(s.drift?.085:0,s.depth.context.currentTime,.09);
  },files);
  drift.title='Slow stereo movement · loop '+(i+1);drift.setAttribute('aria-pressed','true');
  direction(i,files);files.append(drift,clear,save);row.append(files);
  panel.append(row);return {label,action,clear,save,canvas};
 });
 const shortcuts=document.createElement('label'),keys=document.createElement('input');keys.type='checkbox';keys.id='livingLoopKeys';
 keys.checked=true;
 shortcuts.append(keys,document.createTextNode('1–4 audio · hold 3 s to clear'));shortcuts.title='Turn off for gesture shortcuts. Custom mappings take priority.';panel.append(shortcuts);
 makeButton('Stop all loops',()=>{stopAll();announce('Loops stopped. Saved slots retained.');},panel).id='livingLoopStop';
 const status=document.createElement('p');status.id='livingLoopStatus';status.setAttribute('role','status');status.textContent='Stop playback to export WAVs.';panel.append(status);document.body.append(panel);
 const gestures=phraseBank.strip;gestures.hidden=true;
 gestures.querySelector('.rail-title').textContent='Gestures';
 const bankTabs=document.createElement('div');bankTabs.className='inspectTabs';
 const audioBank=document.createElement('div');audioBank.id='audioDeck';
 while(header.nextSibling)audioBank.append(header.nextSibling);
 const channels=document.createElement('div');channels.id='channels';
 channels.append(...audioBank.querySelectorAll('.loop-slot'));
 description.after(channels);
 // Store uncompressed stereo WAVs in a standard ZIP without any online dependency.
 function downloadAll(){
  const local=[],central=[];let offset=0,size=0,count=0;
  const table=Uint32Array.from({length:256},(_,c)=>{
   for(let j=0;j<8;j++)c=(c>>>1)^((c&1)?0xedb88320:0);
   return c;
  });
  slots.forEach((s,i)=>{
   if(!s.buffer)return;
   const data=new Uint8Array(phraseWav(s.buffer,s.frames)),name=new TextEncoder().encode('Loop-'+(i+1)+'.wav');
   let crc=-1;for(let j=0;j<data.length;j++)crc=(crc>>>8)^table[(crc^data[j])&255];
   const header=new DataView(new ArrayBuffer(30)),entry=new DataView(new ArrayBuffer(46));
   header.setUint32(0,0x04034b50,true);header.setUint16(4,20,true);header.setUint16(12,33,true);
   header.setUint32(14,~crc,true);header.setUint32(18,data.length,true);header.setUint32(22,data.length,true);header.setUint16(26,name.length,true);
   entry.setUint32(0,0x02014b50,true);entry.setUint16(4,20,true);
   new Uint8Array(entry.buffer).set(new Uint8Array(header.buffer,4),6);entry.setUint32(42,offset,true);
   local.push(header,name,data);central.push(entry,name);
   offset+=30+name.length+data.length;size+=46+name.length;count++;
  });
  const end=new DataView(new ArrayBuffer(22));end.setUint32(0,0x06054b50,true);
  end.setUint16(8,count,true);end.setUint16(10,count,true);end.setUint32(12,size,true);end.setUint32(16,offset,true);
  const a=document.createElement('a');a.download='constil8t0R-loops.zip';
  a.href=URL.createObjectURL(new Blob([...local,...central,end],{type:'application/zip'}));
  document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(a.href),60000);
  announce('Exported '+count+' WAVs');
 }
 const manage=document.createElement('div');manage.id='loopManage';audioBank.append(manage);
 manage.append(audioBank.querySelector('#livingLoopStop'));
 const download=makeButton('Download all · ZIP',downloadAll,manage);
 // Native blocking dialogs can suspend Web Audio during a performance.
 const confirmErase=document.createElement('dialog');confirmErase.id='confirmErase';
 confirmErase.innerHTML='<p>Permanently clear all recorded loops?</p><small>Export a ZIP first to keep your takes.</small>';
 document.body.append(confirmErase);
 const eraseAll=makeButton('Clear all loops',()=>confirmErase.showModal(),manage);
 makeButton('Cancel',()=>confirmErase.close(),confirmErase).autofocus=true;
 makeButton('Clear takes',()=>{
  confirmErase.close();
  if(capture)return;
  slots.forEach((s,i)=>{if(s.buffer)rows[i].clear.click()});
  announce(slots.some(s=>s.clearing)?'Fading playing loops · 3 s':'Audio loops cleared');
 },confirmErase);
 manage.append(status);
 const guide=document.createElement('p');
 guide.textContent='Gestures replay chord changes and Shape Drift keys on your current voices. Tap a pad, play A S D, then tap it again to repeat. Uncheck 1–4 audio to control pads with numbers. Audio loops keep the original sound.';
 const more=document.createElement('details');
 more.innerHTML='<summary aria-label="About Gestures" title="About Gestures">ⓘ</summary>';
 guide.textContent+=' Gestures are saved in the project. Export audio takes separately.';
 more.append(guide);gestures.querySelector('.rail-title').after(more);
 const mix=document.createElement('div'),recHome=document.createComment('Recorder home');
 mix.id='mixBus';mix.textContent='Record mix';
 const bar=document.createElement('div');bar.id='deckOptions';bar.append(bankTabs,shortcuts);
 panel.append(bar,audioBank,mix);
 // The monitor reads the same four slots as the mixer. Cache stereo peak bins
 // once per take, appending only newly captured frames during recording.
 const monitor=document.createElement('section');
 monitor.id='loopMonitor';monitor.hidden=true;
 monitor.innerHTML='<header><strong>Looper</strong><button title="Expand to mixer" aria-label="Expand to mixer">Mixer ↗</button><button aria-label="Close looper">×</button></header>';
 document.body.append(monitor);
 const clips=slots.map((s,i)=>{
  const box=document.createElement('div'),action=makeButton('',()=>activate(i),box);
  action.innerHTML='<span></span>';
  const canvas=document.createElement('canvas'),volume=$('loopVolume'+(i+1));
  canvas.width=144;canvas.height=44;canvas.tabIndex=0;
  canvas.title='Loop '+(i+1)+' gain · Drag vertically or scroll';
  for(const [k,v] of Object.entries({role:'slider','aria-label':'Loop '+(i+1)+' waveform gain','aria-valuemin':0,'aria-valuemax':100,'aria-valuenow':volume.value}))canvas.setAttribute(k,v);
  box.append(canvas);
  const reverse=direction(i,box),erase=makeButton('×',()=>rows[i].clear.click(),box);
  erase.title='Clear loop '+(i+1);erase.setAttribute('aria-label',erase.title);
  monitor.append(box);
  function adjust(v){if(s.clearing)return;volume.value=String(v);volume.dispatchEvent(new Event('input',{bubbles:true}))}
  let drag,acc=0;
  canvas.onpointerdown=e=>{
   if(e.button)return;
   drag={id:e.pointerId,y:e.clientY,value:+volume.value};canvas.setPointerCapture(e.pointerId);showGain(i);
  };
  canvas.onpointermove=e=>{if(drag?.id===e.pointerId)adjust(drag.value+Math.round((drag.y-e.clientY)/2))};
  canvas.onlostpointercapture=()=>drag=null;
  canvas.addEventListener('wheel',e=>{
   e.preventDefault();e.stopPropagation();
   if(acc*e.deltaY<0)acc=0;
   acc+=Math.sign(e.deltaY)*Math.min(1,Math.abs(e.deltaY)*(e.deltaMode?1:.05));
   if(Math.abs(acc)>=1){adjust(+volume.value-Math.sign(acc));acc=0}
  },{passive:false});
  canvas.onkeydown=e=>{
   const step={ArrowUp:1,ArrowRight:1,ArrowDown:-1,ArrowLeft:-1}[e.key];
   if(step){e.preventDefault();e.stopPropagation();adjust(+volume.value+step)}
  };
  return {box,action,canvas,reverse,erase};
 });
 function showGain(i){
  const c=clips[i],pct=$('loopVolume'+(i+1)).value;
  c.canvas.setAttribute('aria-valuenow',pct);
  c.percent=pct+'%';clearTimeout(c.timer);c.timer=setTimeout(()=>{c.percent='';paintMonitor()},850);
  paintMonitor();
 }

 function revealMonitor(){delete monitor.dataset.dismissed;monitor.hidden=false;paintMonitor()}
 monitor.querySelector('button').onclick=()=>{
  if(!panel.hidden){hide(true);return}
  const launch=document.body.classList.contains('living-preview')?$('directLoops'):$('studioLoops');(launch||$('directLoops')).click();
  if(panel.classList.contains('folded'))foldDeck(false);
  bank(false);panel.scrollTop=0;panel.querySelector('header button').focus({preventScroll:true});
 };
 monitor.querySelector('button:last-child').onclick=()=>{monitor.dataset.dismissed='true';monitor.hidden=true;clearTimeout(clipClock)};
 let clipClock;
 function paintMonitor(){
  clearTimeout(clipClock);
  const visible=!monitor.hidden&&!document.hidden&&monitor.offsetWidth>0;
  clips.forEach(({box,action,canvas},i)=>{
   const s=slots[i],rec=capture?.index===i?capture:null;
   const mode=rec?'recording':s.clearing?'clearing':s.source?'playing':s.buffer?'ready':'empty';
   if(mode!==box.dataset.mode){
    box.dataset.mode=mode;action.title=['Record','Finish','Stop','Play'][['empty','recording','playing','ready'].indexOf(mode)]+' loop '+(i+1);
    action.setAttribute('aria-label',action.title);
    if(visible&&!matchMedia('(prefers-reduced-motion:reduce)').matches)action.animate([{backgroundColor:'#75cbac66'},{}],{duration:270});
   }
   if(!visible)return;
   const data=rec||s,total=rec?rec.max:s.frames,frames=data.frames||0;
   const c=canvas.getContext('2d'),w=canvas.width,h=canvas.height;
   c.clearRect(0,0,w,h);
   const elapsed=frames?frames/data.buffer.sampleRate:0;
   action.firstChild.textContent=clips[i].percent||(i+1)+' '+({empty:'● Rec',recording:'■',playing:'■',ready:'▶'})[mode]+(frames?' '+elapsed.toFixed(1)+'s':'');
   action.disabled=!!capture&&!rec&&!s.buffer;
   canvas.style.opacity=s.clearing?String(.12+.88*clamp((s.clearing.end-s.source.context.currentTime)/3,0,1)):'';
   if(s.clearing){
    box.dataset.mode='clearing';action.disabled=true;action.firstChild.textContent=(i+1)+' Fade';
    action.title='Clearing loop '+(i+1);action.setAttribute('aria-label',action.title);
   }
   if(!frames)return;
   if(data.cache!==data.buffer){data.cache=data.buffer;data.bins=new Float32Array(w);data.scanned=0}
   const l=data.buffer.getChannelData(0),r=data.buffer.getChannelData(1);
   for(let j=data.scanned;j<frames;j++){
    const x=Math.floor(j*w/total);
    data.bins[x]=Math.max(data.bins[x],Math.abs(l[j]),Math.abs(r[j]));
   }
   data.scanned=frames;
   const gain=(h-4)*s.level/Math.max(.003,...data.bins);
   c.fillStyle=rec?'#ffac80':s.source?'#8fdfc2':'#778e92';
   for(let x=0;x<w;x++){const a=data.bins[x]*gain;c.fillRect(x,(h-a)/2,1,a)}
   if(rec||s.source){
    const t=rec?frames/total:phaseAt(s);
    c.fillStyle='#fffbda';c.fillRect(Math.floor(t*(w-2)),0,2,h);
   }
  });
  if(visible&&(capture||slots.some(s=>s.source)))clipClock=setTimeout(paintMonitor,80);
 }
 function phaseAt(s){
  const pos=((s.source.context.currentTime-s.started)/s.source.loopEnd)%1;
  return s.reverse?1-pos:pos;
 }
 new ResizeObserver(paintMonitor).observe(monitor);
 document.addEventListener('visibilitychange',paintMonitor);
 // A parallel, unconnected analyser never changes the playback path.
 let scopeTimer=0;
 function disconnectScope(s){
  if(!s.tap)return;
  try{s.tap.disconnect(s.probe)}catch(_){}
  s.tap=s.probe=null;
 }
 function drawScopes(){
  let live=false;
  rows.forEach(({canvas},i)=>{
   const s=slots[i],rec=capture?.index===i?capture:null;
   const ctx=canvas.getContext('2d'),w=canvas.width,h=canvas.height;
   const signal=s.trace||(s.trace=new Float32Array(512));
   if(s.tap!==s.gain)disconnectScope(s);
   let phase=0;
   if(s.gain){
    if(!s.tap){s.probe=s.gain.context.createAnalyser();s.probe.fftSize=signal.length;s.gain.connect(s.probe);s.tap=s.gain}
    s.probe.getFloatTimeDomainData(signal);
    phase=phaseAt(s);
   }else if(rec){
    signal.fill(0);signal.set(rec.buffer.getChannelData(0).subarray(Math.max(0,rec.frames-signal.length),rec.frames));
    phase=rec.frames/rec.max;
   }else signal.fill(0);
   live=live||!!s.gain||!!rec;
   ctx.clearRect(0,0,w,h);
   ctx.fillStyle='#80939777';
   for(let x=0;x<w;x+=w/16)ctx.fillRect(x,h-8,1,6);
   ctx.strokeStyle=rec?'#ff9585':s.gain?'#98f8dc':'#526668';
   ctx.lineWidth=1.6;ctx.beginPath();
   for(let j=0;j<signal.length;j++)ctx.lineTo(j*w/(signal.length-1),h*.44-h*.42*Math.tanh(signal[j]*15));
   ctx.stroke();
   if(rec||s.gain){
    ctx.fillStyle=ctx.strokeStyle;ctx.fillRect(0,h-4,w*phase,3);ctx.fillRect(w*phase,2,2,h-4);
   }
  });
  scopeTimer=live?setTimeout(drawScopes,65):0;
 }
 function syncScopes(){
  clearTimeout(scopeTimer);scopeTimer=0;
  if(panel.hidden||panel.classList.contains('folded')||audioBank.hidden||document.hidden){slots.forEach(disconnectScope);return}
  drawScopes();
 }
 document.addEventListener('visibilitychange',syncScopes);

 const audioTab=makeButton('Audio',()=>bank(false),bankTabs),gestureTab=makeButton('Gestures',()=>bank(true),bankTabs);
 function bank(showGestures){
  showGestures=false;
  audioBank.hidden=showGestures;
  panel.classList.toggle('showGestures',showGestures);
  audioTab.setAttribute('aria-pressed',String(!showGestures));
  gestureTab.setAttribute('aria-pressed',String(showGestures));syncScopes();
 }
 bank(false);
 keys.onchange=()=>{refresh();(audioBank.hidden?gestureTab:audioTab).focus()};


 function locateGestures(){
  gestures.hidden=true;
  if(!panel.hidden||document.body.classList.contains('living-preview'))mix.before(gestures);
  else if(matchMedia('(pointer:coarse)').matches)$('touchPalette').append(gestures);
  else document.querySelector('.rail-perform').before(gestures);
 }
 locateGestures();
 document.addEventListener('living:view',locateGestures);
 const masterFilter=$('djFilter').parentElement,home=document.createComment('Live filter home');
 masterFilter.before(home);
 const filterTitle=document.createElement('div');filterTitle.className='liveFilterLabel';filterTitle.textContent='Live Synth';
 const live=document.createElement('div');live.id='liveBus';live.append(filterTitle,description);
 description.remove();live.title='Record this sound into a loop. Loops never feed into new takes.';
 const masterRow=document.createElement('div');masterRow.id='masterBus';
 const label=document.createElement('strong');label.textContent='Master Out';masterRow.append(label);
 const masterChannel={filter:0};filterStrip(masterChannel,-1,masterRow);
 function fader(parent,id,name,value,node){
  const el=document.createElement('label'),range=document.createElement('input'),readout=document.createElement('output');
  el.className='busVolume';range.id=id;range.type='range';range.min=0;range.max=100;range.value=value;range.setAttribute('aria-label',name+' volume');
  readout.value=value+'%';range.oninput=()=>{
   readout.value=range.value+'%';const gain=node();if(gain)gain.gain.setTargetAtTime(+range.value/100,gain.context.currentTime,.015);
  };
  el.append(range,readout);parent.append(el);return range;
 }
 const liveVolume=fader(live,'liveVolume','Live Synth',100,()=>state.performance.liveLevel);
 const masterVolume=fader(masterRow,'masterVolume','Master Out',80,()=>state.performance.output?.level);
 function linkDeck(){
  if(!state.performance.output)return;
  masterChannel.nodes=state.performance.output.filter;
  applyFilterCurve(masterChannel.nodes,state.audio.currentTime,masterChannel.filter,true);
  liveVolume.oninput();masterVolume.oninput();
 }
 document.addEventListener('deck:ready',linkDeck);linkDeck();
 audioBank.prepend(live);channels.after(masterRow);

 const launchers=[];let opener=null;
 function launcher(id,parent){const b=makeButton('Looper',()=>{if(panel.hidden){delete monitor.dataset.dismissed;monitor.hidden=true;opener=b;live.append(masterFilter);panel.hidden=false;locateGestures();panel.scrollTop=0;document.body.dataset.livingPhraseOpen='true';document.dispatchEvent(new Event('living:phrase-open'));recorder.before(recHome);mix.append(recorder);close.focus({preventScroll:true});}else{hide(false);revealMonitor()}refresh()},parent);b.id=id;b.setAttribute('aria-controls',panel.id);launchers.push(b);return b;}
 launcher('livingLoopLaunch',recorder);
 launcher('directLoops',document.getElementById('livingNav'));window.deckIcon($('directLoops'));
 const studioBar=document.querySelector('.xy-performance-bar');
 const cassette=launcher('studioLoops',studioBar);
 window.deckIcon(cassette);cassette.lastChild.remove();
 studioBar.querySelector('[data-quick="keys"]')?.after(cassette);
 const dock=$('livingNav');dock.insertBefore($('directLoops'),dock.querySelector('[data-living-action=perform]'));
 if(mobile)launcher('livingLoopTouch',mobile);
 function hide(focus){recHome.replaceWith(recorder);home.after(masterFilter);panel.hidden=true;foldDeck(false);locateGestures();delete document.body.dataset.livingPhraseOpen;refresh();if(focus){const edge=document.body.classList.contains('living-preview')?document.querySelector('#livingNav [data-living-action=perform]'):null;const b=opener?.getClientRects().length?opener:edge||launchers.find(x=>x.getClientRects().length&&getComputedStyle(x).visibility==='visible');b?.focus({preventScroll:true});}}
 document.addEventListener('living:phrase-dismiss',()=>{if(!panel.hidden)hide(false)});
 function announce(text){status.textContent=text;}
 function refresh(){
  paintMonitor();syncScopes();
  const playing=slots.filter(x=>x.source).length;
  eraseAll.disabled=!!capture||!slots.some(x=>x.buffer);download.disabled=eraseAll.disabled||playing>0;
  download.title='Stop audio loops first';eraseAll.title='Fade and clear all takes…';
  rows.forEach(({label,action,clear,save},i)=>{
   const s=slots[i],rec=capture?.index===i,mode=rec?'recording':s.source?'playing':s.buffer?'ready':'empty';
   for(const b of [clips[i].reverse,action.closest('.loop-slot').querySelector('.direction')]){
    b.disabled=!s.buffer||!!s.clearing;b.textContent=s.reverse?'←':'→';b.setAttribute('aria-pressed',String(!!s.reverse));
   }
   action.closest('.loop-slot').dataset.transport=mode;action.dataset.state=mode;action.textContent=rec?'Finish':s.source?'Stop':s.buffer?'Play':'Record';
   action.setAttribute('aria-label','Slot '+(i+1)+' '+action.textContent);
   action.disabled=!!capture&&!rec&&!s.buffer;
   clips[i].erase.disabled=clear.disabled=!s.buffer||rec||!!s.clearing;
   const lane=action.closest('.loop-slot');
   lane.classList.toggle('clearing',!!s.clearing);
   $('loopVolume'+(i+1)).disabled=!!s.clearing;
   if(s.clearing){
    lane.dataset.transport=action.dataset.state='clearing';
    action.textContent='Fading…';action.setAttribute('aria-label','Clearing loop '+(i+1));action.disabled=true;
   }
   save.disabled=!s.buffer||!!capture||playing>0;
   const digit=document.createElement('kbd');digit.textContent=String(i+1);
   const mapped=Object.entries(actionShortcuts).some(([name,key])=>key===digit.textContent&&(!name.startsWith('phrase')||defaultShortcuts[name]!==key));
   digit.classList.toggle('assigned',keys.checked&&!mapped);
   label.replaceChildren(digit,rec?' REC '+(capture.frames/capture.ctx.sampleRate).toFixed(1)+' s':s.buffer?' '+(s.frames/s.buffer.sampleRate).toFixed(1)+' s':'');
   if(keys.checked&&!mapped)action.setAttribute('aria-keyshortcuts',digit.textContent);else action.removeAttribute('aria-keyshortcuts');
  });
  const active=capture?'REC '+(capture.index+1):playing?playing+' playing':'';
  for(const b of launchers){if(!b.classList.contains('deskIcon'))b.textContent=active?'Looper · '+active:'Looper';b.setAttribute('aria-expanded',String(!panel.hidden));}
  for(const direct of [$('directLoops'),cassette]){
   direct.dataset.active=String(!!active);direct.setAttribute('aria-label',active?'Looper · '+active:'Looper');
   direct.title='Looper · Record or play slots 1–4';
  }
  const perform=document.querySelector('#livingNav [data-living-action=perform]');
  if(perform){perform.setAttribute('aria-label',active?'Perform controls · '+active:'Perform');perform.dataset.loopActive=String(!!active);}
 }
 function disconnectCapture(item){
  item.processor.onaudioprocess=null;
  try{item.output.disconnect(item.processor)}catch(_){}
  try{item.processor.disconnect();item.mute.disconnect()}catch(_){}
 }
 function finish(keep=true){
  if(!capture)return;const item=capture;capture=null;disconnectCapture(item);
  if(keep&&item.frames>=Math.ceil(item.ctx.sampleRate*.25)){
   item.frames=joinPhrase(item.buffer,item.frames);
   Object.assign(slots[item.index],{buffer:item.buffer,frames:item.frames});
   play(item.index,item.ctx);if(+amount.value)applyTexture();
  }else announce(keep?'Loop too short; record at least 0.25 s.':'Recording cancelled.');
  refresh();
 }
 // Clear follows audio time. Only the reader that owns this take may dispose of it.
 function discardTake(s){
  s.reset();s.reverse=false;s.texture=s.backwards=s.buffer=s.cache=s.bins=null;
  s.frames=0;s.clearing=null;s.reader=null;
 }
 function clearTake(i){
  const s=slots[i];
  if(s.clearing||!s.buffer||capture?.index===i)return;
  if(!s.source){discardTake(s);announce('Slot '+(i+1)+' cleared.');refresh();return}
  const a=s.source.context,now=a.currentTime,g=s.gain.gain;
  s.halt();
  const level=g.value;
  if(g.cancelAndHoldAtTime)g.cancelAndHoldAtTime(now);
  else g.cancelScheduledValues(now);
  g.setValueAtTime(level,now);
  g.linearRampToValueAtTime(0,now+3);
  s.clearing={reader:s.source,end:now+3};
  s.source.stop(now+3.01);
  announce('Fading loop '+(i+1)+' · 3 s');refresh();
 }
 function stop(i){
  const s=slots[i];if(!s.source||s.clearing)return;
  const src=s.source,gain=s.gain,a=src.context,now=a.currentTime;
  s.source=null;s.nodes=null;s.gain=null;s.depth=null;s.reader=null;
  try{gain.gain.cancelScheduledValues(now);gain.gain.setTargetAtTime(0,now,.006);src.stop(now+.03)}catch(_){try{src.disconnect();gain.disconnect()}catch(__){}}
 }
 function stopAll(){if(capture)finish(false);for(let i=0;i<slots.length;i++){slots[i].halt();stop(i)}refresh();}
 window.__livingLoopStopAll=stopAll;
 function watch(a){
  if(observed===a)return;
  if(observed)observed.removeEventListener('statechange',interrupted);
  observed=a;a.addEventListener('statechange',interrupted);
 }
 function interrupted(){if(observed?.state!=='running'){stopAll();announce('Audio interrupted; loops stopped. Resume audio to play again.');}}
 function record(i,a){
  if(capture){announce('Finish the current take before recording another.');return;}
  if(!a.createScriptProcessor){announce('Loop capture is not supported in this browser.');return;}
  const output=state.performance?.liveLevel;if(!output){announce('Audio output not ready.');return;}
  let item=null;
  try{
   const max=frameLimit(a.sampleRate),buffer=a.createBuffer(2,max,a.sampleRate),processor=a.createScriptProcessor(1024,2,2),mute=a.createGain();mute.gain.value=0;
   item={index:i,ctx:a,output,buffer,processor,mute,frames:0,max};
   capture=item;
   processor.onaudioprocess=e=>{
    if(capture!==item)return;
    const b=e.inputBuffer,n=Math.min(item.max-item.frames,b.length);
    for(let ch=0;ch<2;ch++)item.buffer.getChannelData(ch).set(b.getChannelData(Math.min(ch,b.numberOfChannels-1)).subarray(0,n),item.frames);
    item.frames+=n;if(item.frames>=item.max)finish();else if(item.frames-(item.lastDisplay||0)>=a.sampleRate*.25){item.lastDisplay=item.frames;rows[i].label.lastChild.textContent=' REC '+(item.frames/a.sampleRate).toFixed(1)+' s';}
   };
   output.connect(processor);processor.connect(mute);mute.connect(a.destination);
   announce('Recording slot '+(i+1)+' · tap again to finish.');refresh();
  }catch(err){if(item)disconnectCapture(item);capture=null;announce('Loop capture failed.');refresh();console.warn('Loop capture',err);}
 }
 // Keep the track bus, fader and Drift LFO alive while changing tape direction.
function renderClipTexture(channels,rate,amount){
 if(!amount)return channels;
 const n=channels[0].length;
 const count=Math.max(4,Math.round(n/(rate*(.105-.082*amount))));
 const hop=n/count,span=Math.floor(Math.min(n*.48,rate*(.015+.82*amount*amount)));
 let seed=76200;
 const random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
 // Find one stereo offset per grain. Prefer local phase agreement over
 // arbitrary offsets. Uniformly spaced centres include the wrap interval.
 const offsets=new Int32Array(count);
 for(let i=0;i<count;i++){
  const center=Math.round(i*hop),offset=Math.round(span*(2*random()-1));
  let best=-Infinity;
  for(let k=0;k<15;k++){
   const shift=offset+Math.round(rate*.009*(k/14-.5));
   let ab=0,aa=0,bb=0;
   for(let j=0;j<28;j++){
    const x=(n+center+Math.round((j/27-.5)*hop))%n,y=(x+shift+n)%n;
    for(let c=0;c<2;c++){
     const a=channels[c][x],b=channels[c][y];ab+=a*b;aa+=a*a;bb+=b*b;
    }
   }
   const score=ab/Math.sqrt(1e-20+aa*bb);
   if(score>best){best=score;offsets[i]=shift}
  }
 }
 const out=[new Float32Array(n),new Float32Array(n)];
 let dryPower=0,power=0,peak=0,dryPeak=0;
 for(let j=0;j<n;j++){
  const u=j*count/n,i=Math.floor(u),mix=.5-.5*Math.cos(Math.PI*(u-i));
  const x=(n+j+offsets[i])%n,y=(n+j+offsets[(i+1)%count])%n;
  for(let c=0;c<2;c++){
   const ch=channels[c],d=ch[j],wet=ch[x]*(1-mix)+ch[y]*mix;
   const v=d+(wet-d)*amount;
   out[c][j]=v;dryPower+=d*d;power+=v*v;peak=Math.max(peak,Math.abs(v));dryPeak=Math.max(dryPeak,Math.abs(d));
  }
 }
 // The raised cosines sum to one, but decorrelated signals lose power.
 // Match measured pair energy only where the original peak leaves room.
 if(power>1e-12){
  const trim=Math.min(Math.sqrt(dryPower/power),dryPeak/peak,1.35);
  for(const ch of out)for(let i=0;i<n;i++)ch[i]*=trim;
 }
 return out;
}

 // Build one deterministic circular texture per take off the UI and audio threads.
 // The real transport remains an AudioBufferSource, even in reverse.
 const morph=document.createElement('label');
 morph.id='textureControl';
 morph.innerHTML='<span>Loop Morph</span><input type="range" min="0" max="100" value="0" aria-label="Granular loop morph"><output>0%</output>';
 audioBank.prepend(morph);
 const amount=morph.querySelector('input'),meter=morph.querySelector('output');
 let job=null,debounce=0;
 function stopTextureJob(){if(job){job.terminate();job=null}}
 function applyTexture(){
  clearTimeout(debounce);stopTextureJob();
  const depth=Number(amount.value)/100;
  meter.value=amount.value+'%';
  amount.style.setProperty('--loop-morph-fill',amount.value+'%');
  const queue=[];
  for(const [i,s] of slots.entries()){
   if(!s.buffer)continue;
   if(!depth){if(s.texture)replaceReader(i,!!s.reverse,null);continue}
   if(s.texture?.depth!==depth)queue.push([i,s.buffer]);
  }
  if(!queue.length)return;
  function fallback(){
   stopTextureJob();amount.value='0';applyTexture();
   announce('Granular rendering unavailable. Standard playback restored.');
  }
  try{
   const code=renderClipTexture.toString()+';onmessage=({data:d})=>{const out=renderClipTexture(d.channels,d.rate,d.depth);postMessage(out,out.map(c=>c.buffer))}';
   const url=URL.createObjectURL(new Blob([code],{type:'text/javascript'}));
   try{job=new Worker(url)}finally{URL.revokeObjectURL(url)}
   const active=job;
   job.onerror=()=>{if(job===active)fallback()};
   function next(){
    if(job!==active)return;
    const item=queue.shift();
    if(!item){stopTextureJob();meter.value=amount.value+'%';return}
    const [i,original]=item,s=slots[i];
    if(s.buffer!==original){next();return}
    const channels=[0,1].map(ch=>original.getChannelData(ch).slice(0,s.frames));
    meter.value=amount.value+'%';
    active.onmessage=({data})=>{
     if(job!==active)return;
     try{
      if(s.buffer===original){
       const b=state.audio.createBuffer(2,s.frames,original.sampleRate);
       data.forEach((v,c)=>b.copyToChannel(v,c));
       replaceReader(i,!!s.reverse,{depth,buffer:b});
      }
      next();
     }catch(_){fallback()}
    };
    active.postMessage({channels,rate:original.sampleRate,depth},channels.map(ch=>ch.buffer));
   }
   next();
  }catch(_){fallback()}
 }
 amount.oninput=()=>{
  amount.style.setProperty('--loop-morph-fill',amount.value+'%');
  stopTextureJob();clearTimeout(debounce);
  if(!Number(amount.value)){applyTexture();return}
  meter.value=amount.value+'%';debounce=setTimeout(applyTexture,90);
 };
 function setDirection(i){const s=slots[i];replaceReader(i,!s.reverse,s.texture)}
 function readBuffer(s,a,reverse,texture=s.texture){
  const take=texture||s;
  if(!reverse)return take.buffer;
  if(!take.backwards){
   const b=a.createBuffer(2,s.frames,s.buffer.sampleRate);
   for(let c=0;c<2;c++){
    const d=b.getChannelData(c);d.set(take.buffer.getChannelData(c).subarray(0,s.frames));d.reverse();
   }
   take.backwards=b;
  }
  return take.backwards;
 }
 function replaceReader(i,reverse,texture){
  const s=slots[i];if(!s.buffer||s.clearing)return;

  if(s.source){
   const old=s.source,a=old.context;
   try{
    const buffer=readBuffer(s,a,reverse,texture),next=a.createBufferSource(),mix=a.createGain();
    const length=old.loopEnd,now=a.currentTime;
    const position=(now-s.started)%length;
    const offset=reverse===!!s.reverse?position:(length-position)%length;
    next.buffer=buffer;next.loop=true;next.loopEnd=length;
    next.connect(mix).connect(s.nodes.bus);
    mix.gain.setValueAtTime(0,now);mix.gain.linearRampToValueAtTime(1,now+.025);
    next.start(now,offset);
    const previous=s.reader;
    previous.gain.cancelScheduledValues(now);
    previous.gain.setValueAtTime(Math.min(1,(now-s.changed)/.025),now);
    previous.gain.linearRampToValueAtTime(0,now+.025);
    next.onended=old.onended;
    old.onended=()=>{old.disconnect();previous.disconnect()};
    s.source=next;s.reader=mix;s.started=now-offset;s.changed=now;
    old.stop(now+.03);
   }catch(e){announce('Reader change failed. Original playback retained.');return}
  }
  s.reverse=reverse;s.texture=texture;refresh();
 }
 function direction(i,parent){
  const b=makeButton('→',()=>setDirection(i),parent);
  b.className='direction';b.title='Reverse loop '+(i+1);b.setAttribute('aria-label',b.title);return b;
 }
 function play(i,a){

  const s=slots[i];let source=null,gain=null;
  try{
   source=a.createBufferSource();gain=a.createGain();source.buffer=readBuffer(s,a,s.reverse);source.loop=true;source.loopEnd=s.frames/s.buffer.sampleRate;
   const nodes=loopFilter(a,s);
   gain.gain.value=0;
   s.reader=a.createGain();s.changed=-1;source.connect(s.reader).connect(nodes.bus);
   const pan=a.createStereoPanner(),lfo=a.createOscillator(),depth=a.createGain();
   const phase=i*Math.PI/2;
   lfo.setPeriodicWave(a.createPeriodicWave(new Float32Array([0,Math.sin(phase)]),new Float32Array([0,Math.cos(phase)])));
   lfo.frequency.value=1/(23+i*6);depth.gain.value=s.drift?.085:0;s.depth=depth;
   lfo.connect(depth).connect(pan.pan);lfo.start();
   nodes.filterEndGain.connect(pan).connect(gain);gain.connect(state.performance.loopReturn);
   source.onended=function(){try{lfo.stop();lfo.disconnect();depth.disconnect();pan.disconnect();this.disconnect();nodes.filterEndGain.disconnect();gain.disconnect()}catch(_){}if(s.source===this){
    s.source=null;s.nodes=null;s.gain=null;s.depth=null;
    if(s.clearing?.reader===this){discardTake(s);announce('Loop '+(i+1)+' cleared.')}
    refresh();
   }};
   s.started=a.currentTime;source.start(s.started);
   s.source=source;s.gain=gain;s.nodes=nodes;applyLevel(s);announce('Playing slot '+(i+1)+'.');refresh();
  }catch(err){try{source?.stop()}catch(_){}try{source?.disconnect();gain?.disconnect()}catch(_){}announce('Loop playback failed.');console.warn('Loop playback',err);}
 }
 function activate(i){
  revealMonitor();const a=state.audio,s=slots[i];if(s.clearing)return;if(capture?.index===i){finish();return;}if(s.source){stop(i);refresh();return;}
  if(!a||a.state!=='running'||!state.running){announce('Start or resume instrument audio first.');return;}
  watch(a);if(s.buffer)play(i,a);else record(i,a);
 }
 // A tap is committed on release. Once the hold indicator appears, releasing
 // cancels without transport. A hold can only clear the original recorded take.
 const holds=new Map();
 function cancelHold(code){
  const h=holds.get(code);if(!h)return;
  clearTimeout(h.timer);h.cue?.remove();holds.delete(code);
 }
 function cancelHolds(){for(const code of holds.keys())cancelHold(code)}
 window.addEventListener('keydown',e=>{if(['Shift','Alt','Control','Meta'].includes(e.key))cancelHolds()},true);
 function shortcutBlocked(el){
  return el?.closest?.('input:not([type=range]):not([type=checkbox]):not([type=button]),textarea,select,[contenteditable]:not([contenteditable=false]),[role=textbox]')||
   document.querySelector('dialog[open],.session-dialog:not([hidden]),.shortcut-help-overlay:not([hidden]),.guide148-tip:not([hidden])');
 }
 function sameTake(h){
  const slot=slots[h.i];
  return keys.checked&&!document.hidden&&!shortcutBlocked(document.activeElement)&&
   !slot.clearing&&slot.buffer===h.buffer&&(capture?.index===h.i)===h.recording;
 }
 function beginHold(e){
  const code=e.code||e.key,i=Number(e.key)-1;
  if(holds.has(code)||slots[i].clearing)return;
  const h={i,buffer:slots[i].buffer,recording:capture?.index===i,start:performance.now()};
  holds.set(code,h);
  if(!h.buffer||h.recording)return;
  const cue=h.cue=document.createElement('span');
  cue.className='loopHold';cue.textContent='Clear '+(i+1)+' · Esc cancels';
  cue.style.setProperty('--slot',i);document.body.append(cue);
  h.timer=setTimeout(()=>{
   if(holds.get(code)!==h)return;
   cancelHold(code);if(sameTake(h))clearTake(i);
  },3000);
 }
 window.addEventListener('keyup',e=>{
  const code=e.code||e.key,h=holds.get(code);if(!h)return;
  cancelHold(code);e.preventDefault();e.stopImmediatePropagation();
  if(!sameTake(h)||e.altKey||e.ctrlKey||e.metaKey||e.shiftKey)return;
  const elapsed=performance.now()-h.start;
  if(elapsed<500)activate(h.i);
  else if(elapsed>=3000&&h.buffer&&!h.recording)clearTake(h.i);
 },true);
 for(const name of ['blur','pagehide','pointerdown','focusout'])window.addEventListener(name,cancelHolds,true);
 for(const name of ['visibilitychange','living:view'])document.addEventListener(name,cancelHolds);
 keys.addEventListener('change',cancelHolds);
 // Both workspaces share one shortcut bank. Preserve typing and custom assignments.
 window.addEventListener('keydown',e=>{
  if(e.defaultPrevented||!document.body.classList.contains('constil-started'))return;
  if(e.key==='Escape'&&!e.target.closest?.('[data-seconds]')&&!panel.hidden&&!document.querySelector('dialog[open],.session-dialog:not([hidden]),.shortcut-help-overlay:not([hidden]),.guide148-tip:not([hidden])')){hide(true);e.preventDefault();e.stopImmediatePropagation();return;}
  if(!keys.checked||e.repeat||e.isComposing||e.altKey||e.ctrlKey||e.metaKey||e.shiftKey||!['1','2','3','4'].includes(e.key))return;
  if(shortcutBlocked(e.target))return;
  if(Object.entries(actionShortcuts).some(([name,key])=>key===e.key&&(!name.startsWith("phrase")||defaultShortcuts[name]!==key))||(state.keyboard.enabled&&reservedKeys.has(e.key)))return;
  e.preventDefault();e.stopImmediatePropagation();beginHold(e);
 },true);
 document.addEventListener('loop:cancel-holds',e=>{if(holds.size){cancelHolds();e.preventDefault()}});
 // A phrase panel replaces (rather than stacks on) the Perform drawer.
 // Explicit drawer selection or changing view dismisses controls, not playback.
 document.addEventListener('living:view',()=>{if(!panel.hidden)hide(false)});
 refresh();
})();
