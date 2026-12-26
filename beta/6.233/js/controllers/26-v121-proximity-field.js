
(()=>{
 'use strict';
 const g=id=>document.getElementById(id);
 const m=state.morph;
 // Old A/B project files remain readable. Default to the new proximity engine.
 m.radius=Number.isFinite(+m.radius)?Math.max(.04,Math.min(1,+m.radius)):.36;
 m.strength=Number.isFinite(+m.strength)?Math.max(0,Math.min(1,+m.strength)):.75;
 m.drift=!!m.drift;
 m.mode=m.mode==='color'?'color':'fx';
 m.grainSize=Number.isFinite(+m.grainSize)?Math.max(.055,Math.min(.48,+m.grainSize)):.20;
 m.density=Number.isFinite(+m.density)?Math.max(2,Math.min(5,Math.round(+m.density))):3;
 m.texture=Number.isFinite(+m.texture)?Math.max(0,Math.min(1,+m.texture)):.5;
 m.wet=Number.isFinite(+m.wet)?Math.max(0,Math.min(1,+m.wet)):.7;
 m.mix=Number.isFinite(+m.mix)?Math.max(0,Math.min(1,+m.mix)):.56;
 m.sync=!!m.sync;
 m.character=Number.isFinite(+m.character)?Math.max(0,Math.min(1,+m.character)):.25;
 const wrap=document.querySelector('.canvaswrap');if(!wrap)return;
 const lane=document.createElement('div');lane.className='morph-lanes proximity-haze';wrap.append(lane);
 const threads=document.createElement('canvas');threads.className='morph-threads';threads.setAttribute('aria-hidden','true');wrap.append(threads);
 const orb=document.createElement('button');orb.className='morph-orb';orb.type='button';orb.title='Proximity Morph · drag to influence nearby voices';orb.setAttribute('aria-label','Drag Proximity Morph field');wrap.append(orb);
 const panel=document.createElement('section');panel.className='morph-panel proximity-panel';
 panel.hidden=true;
 panel.innerHTML=`
  <div class="morph-row prox-header"><h3>✺ GRAIN FIELD</h3><div class="prox-actions"><button type="button" class="prox-collapse" title="Advanced grain settings" aria-expanded="false">☷</button><button type="button" class="prox-close" aria-label="Close field controls">×</button></div></div>
  <div class="morph-row"><span>ACTIVE</span><label class="toggle"><input id="morphEnabled" type="checkbox" aria-label="Enable proximity grain field"> ON</label></div>
  <label>RADIUS <output id="morphRadiusValue">36%</output><input id="morphRadius" type="range" min="4" max="100" value="36" aria-label="Field radius"></label>
  <label>MIX <output id="morphMixValue">56%</output><input id="morphMix" type="range" min="0" max="100" value="56" aria-label="Dry to granular balance"></label>
  <label>TEXTURE <output id="morphCharacterValue">25%</output><input id="morphCharacter" type="range" min="0" max="100" value="25" aria-label="Texture from slow cloud to rhythmic and glitchy freeze"></label>
  <label>VOLUME <output id="morphOutputValue">0 dB</output><input id="morphOutput" type="range" min="-24" max="3" step="1" value="0" aria-label="Grain field output volume"></label>
  <div class="prox-extra" hidden>
   <div class="prox-divider"></div>
   <label>STRENGTH <output id="morphStrengthValue">75%</output><input id="morphStrength" type="range" min="0" max="100" value="75" aria-label="Field strength"></label>
   <div class="morph-row"><span>BPM SYNC</span><label class="toggle"><input id="morphSync" type="checkbox" aria-label="Sync rhythmic grains to tempo"></label></div>
   <label>GRAIN SIZE <output id="morphGrainSizeValue">200 ms</output><input id="morphGrainSize" type="range" min="55" max="480" step="5" value="200" aria-label="Granular grain size"></label>
   <label>DENSITY <output id="morphDensityValue">3 layers</output><input id="morphDensity" type="range" min="2" max="5" step="1" value="3" aria-label="Granular overlap density"></label>
   <label>TEXTURE <output id="morphTextureValue">50%</output><input id="morphTexture" type="range" min="0" max="100" value="50" aria-label="Granular texture"></label>
   <div class="morph-row"><span>CURSOR LATCH</span><label class="toggle"><input id="morphLatch" type="checkbox" aria-label="Orb follows cursor until switched off"></label></div>
   <div class="morph-row"><span>AUTO DRIFT</span><label class="toggle"><input id="morphDrift" type="checkbox" aria-label="Enable organic morph drift"></label></div>
   <div class="morph-row"><span title="Adds gentle filter movement to voices near the field; pitch stays unchanged.">COLOR ⓘ</span><label class="toggle" title="Adds gentle filter movement to voices near the field; pitch stays unchanged."><input id="morphColor" type="checkbox" aria-label="Color: add gentle filter movement to nearby voices without changing pitch"></label></div>
  </div>`
 wrap.append(panel);
 const btn=document.createElement('button');btn.type='button';btn.className='morph-quick-toggle';btn.textContent='✺';btn.title='Toggle Granular Morph (right-click for controls)';btn.setAttribute('aria-label','Toggle Granular Morph');btn.dataset.quick='morph';
 document.querySelector('.xy-performance-bar')?.append(btn);
 function sync(){
  if(m.mode!=='color')m.mode='fx';
  m.outputDb=Math.max(-24,Math.min(3,Number(m.outputDb)||0));g('morphOutput').value=m.outputDb;g('morphOutputValue').textContent=(m.outputDb>0?'+':'')+m.outputDb+' dB';
  g('morphEnabled').checked=!!m.enabled;g('morphDrift').checked=!!m.drift;g('morphColor').checked=m.mode==='color';g('morphSync').checked=!!m.sync;g('morphLatch').checked=!!latch;
  g('morphRadius').value=Math.round(m.radius*100);g('morphStrength').value=Math.round(m.strength*100);g('morphMix').value=Math.round(m.mix*100);g('morphCharacter').value=Math.round(m.character*100);
  g('morphRadiusValue').textContent=Math.round(m.radius*100)+'%';g('morphStrengthValue').textContent=Math.round(m.strength*100)+'%';g('morphMixValue').textContent=Math.round(m.mix*100)+'%';g('morphCharacterValue').textContent=(m.character<.30?'CLOUD':m.character<.69?'PULSE':'GLITCH')+' · '+Math.round(m.character*100)+'%';
  for(const [id,val] of [['morphGrainSize',Math.round(m.grainSize*1000)],['morphDensity',m.density],['morphTexture',Math.round(m.texture*100)]])g(id).value=val;
  g('morphGrainSizeValue').textContent=Math.round(m.grainSize*1000)+' ms';g('morphDensityValue').textContent=m.density+' layers';g('morphTextureValue').textContent=Math.round(m.texture*100)+'%';
  btn.setAttribute('aria-pressed',String(!!m.enabled));btn.classList.toggle('active',!!m.enabled);const pm=g('performanceMorphToggle');if(pm){pm.setAttribute('aria-pressed',String(!!m.enabled));pm.textContent='✺ GRANULAR MORPH · '+(m.enabled?'ON':'OFF');}
  if(!m.drift||!m.enabled){target.x=m.x;target.y=m.y;state.proximityLive={x:m.x,y:m.y}}
  lane.style.opacity=m.enabled?'1':'0';orb.style.display='block';orb.style.pointerEvents=m.enabled?'auto':'none';orb.style.opacity=m.enabled?'1':'0';
 }
 let latch=false;let pinnedPanel=false, userMovedPanel=false, panelGrab=null;
 const target={x:m.x,y:m.y},visual={x:m.x,y:m.y,vx:0,vy:0};
 state.proximityLive={x:m.x,y:m.y};
 window.__constilMorphRefresh=sync;
 g('performanceMorphToggle')?.addEventListener('click',()=>{m.enabled=!m.enabled;panel.hidden=!m.enabled;if(!m.enabled)latch=false;sync()});
 btn.onclick=e=>{m.enabled=!m.enabled;if(!m.enabled){latch=false;panel.hidden=true;}else{panel.hidden=!document.body.classList.contains('living-preview');}sync()};
 btn.addEventListener('contextmenu',e=>{e.preventDefault();if(!m.enabled)m.enabled=true;panel.hidden=!panel.hidden;sync()});
 let textureRotation=0,textureWheel=0;
 orb.addEventListener('wheel',e=>{
  if(!m.enabled||e.ctrlKey)return;
  e.preventDefault();e.stopPropagation();
  textureWheel+=e.deltaY*(e.deltaMode===1?16:e.deltaMode===2?120:1);
  const steps=Math.trunc(textureWheel/24);if(!steps)return;textureWheel-=steps*24;
  const control=g('morphCharacter');
  const next=Math.max(0,Math.min(100,Number(control.value)-steps*2));
  if(next===Number(control.value))return;
  textureRotation-=steps*8;orb.style.setProperty('--morph-scroll-angle',textureRotation+'deg');
  control.value=String(next);control.dispatchEvent(new Event('input',{bubbles:true}));
 },{passive:false});
 orb.addEventListener('dblclick',e=>{e.preventDefault();e.stopPropagation();panel.hidden=!panel.hidden});
 panel.querySelector('.prox-close').onclick=()=>panel.hidden=true;
 g('morphLatch').addEventListener('change',e=>{latch=e.target.checked;if(latch){m.enabled=true;m.drift=false;panel.hidden=false}sync()});
 wrap.addEventListener('pointermove',e=>{if(!latch||!m.enabled||grabbed)return;
  if(e.target.closest('button,input,select,.morph-panel,.xy-performance-bar,.session-tools,.xy-tools'))return;
  const r=wrap.getBoundingClientRect();target.x=m.x=Math.min(1,Math.max(0,(e.clientX-r.left)/r.width));target.y=m.y=Math.min(1,Math.max(0,1-(e.clientY-r.top)/r.height));
 });
 // Dragging a header pins the small menu; a header double-click reattaches it to the orb.
 panel.querySelector('.prox-header').addEventListener('pointerdown',e=>{if(e.button!==0||e.target.closest('button'))return;const r=wrap.getBoundingClientRect(),pr=panel.getBoundingClientRect();
  panelGrab={id:e.pointerId,x:e.clientX,y:e.clientY,left:pr.left-r.left,top:pr.top-r.top};pinnedPanel=true;userMovedPanel=true;panel.querySelector('.prox-header').setPointerCapture(e.pointerId);e.preventDefault();});
 panel.querySelector('.prox-header').addEventListener('pointermove',e=>{if(!panelGrab||e.pointerId!==panelGrab.id)return;
  const left=Math.max(5,Math.min(wrap.clientWidth-panel.offsetWidth-5,panelGrab.left+e.clientX-panelGrab.x));
  const top=Math.max(5,Math.min(wrap.clientHeight-panel.offsetHeight-5,panelGrab.top+e.clientY-panelGrab.y));
  panel.style.left=left+'px';panel.style.top=top+'px';});
 for(const evt of ['pointerup','pointercancel'])panel.querySelector('.prox-header').addEventListener(evt,e=>{if(panelGrab?.id===e.pointerId)panelGrab=null});
 panel.querySelector('.prox-header').addEventListener('dblclick',e=>{if(!e.target.closest('button')){userMovedPanel=false;pinnedPanel=false;}});
 panel.querySelector('.prox-collapse').onclick=()=>{const extra=panel.querySelector('.prox-extra');extra.hidden=!extra.hidden;panel.querySelector('.prox-collapse').setAttribute('aria-expanded',String(!extra.hidden));};
 g('morphEnabled').addEventListener('change',e=>{m.enabled=e.target.checked;if(m.enabled)panel.hidden=false;sync()});
 g('morphSync').addEventListener('change',e=>{m.sync=e.target.checked;sync()});
 g('morphDrift').addEventListener('change',e=>{if(!e.target.checked&&state.proximityLive){m.x=state.proximityLive.x;m.y=state.proximityLive.y}m.drift=e.target.checked;sync()});
 g('morphColor').addEventListener('change',e=>{m.mode=e.target.checked?'color':'fx';sync()});
 for(const [id,key] of [['morphRadius','radius'],['morphStrength','strength'],['morphMix','mix'],['morphCharacter','character'],['morphTexture','texture']])g(id).addEventListener('input',e=>{m[key]=Number(e.target.value)/100;sync()});
 g('morphGrainSize').addEventListener('input',e=>{m.grainSize=Number(e.target.value)/1000;sync()});
 g('morphOutput').addEventListener('input',e=>{m.outputDb=Number(e.target.value);sync()});
 g('morphDensity').addEventListener('input',e=>{m.density=Number(e.target.value);sync()});
 // Keep access to original snap-to-scale checkboxes if they exist.
 const lock=document.createElement('label');lock.className='toggle';lock.style.cssText='display:flex;align-items:center;gap:6px;padding:7px 10px;font-size:11px;color:#b0d7d0';
 lock.innerHTML='<input id="keyboardScaleLock" checked type="checkbox"> ♮ SNAP TO SCALE';document.querySelector('.rail-perform')?.prepend(lock);
 const lockWindow=document.createElement('label');lockWindow.className='toggle';lockWindow.style.cssText='display:flex;align-items:center;gap:7px;padding:7px 10px;font-size:11px;color:#b0d7d0';
 lockWindow.innerHTML='<input id="keyboardScaleLockWindow" checked type="checkbox"> ♮ SNAP TO SCALE';
 document.getElementById('panel-keyboard')?.querySelector('.panel-body')?.prepend(lockWindow);
 ['keyboardScaleLock','keyboardScaleLockWindow'].forEach(id=>g(id)?.addEventListener('change',e=>{const other=g(id==='keyboardScaleLock'?'keyboardScaleLockWindow':'keyboardScaleLock');if(other)other.checked=e.target.checked;updateKeyCaptions()}));
 let grabbed=null;
 const clamp01=v=>Math.max(0,Math.min(1,v));
 // Grab offset is measured against the actual rendered orb, not an outdated target.
 orb.addEventListener('pointerdown',e=>{if(e.button!==0)return;e.preventDefault();e.stopPropagation();
  grabbed={id:e.pointerId,x:e.clientX,y:e.clientY,originX:visual.x,originY:visual.y};
  target.x=visual.x;target.y=visual.y;m.x=visual.x;m.y=visual.y;
  state.proximityLive={x:m.x,y:m.y};
  orb.setPointerCapture(e.pointerId);
 });
 orb.addEventListener('pointermove',e=>{if(!grabbed||grabbed.id!==e.pointerId)return;const r=wrap.getBoundingClientRect();
  m.x=clamp01(grabbed.originX+(e.clientX-grabbed.x)/Math.max(1,r.width*.92));
  m.y=clamp01(grabbed.originY-(e.clientY-grabbed.y)/Math.max(1,r.height*.92));
  target.x=m.x;target.y=m.y;state.proximityLive={x:m.x,y:m.y};
 });
 const finish=e=>{if(grabbed?.id!==e.pointerId)return;grabbed=null;try{orb.releasePointerCapture(e.pointerId)}catch(_){}};
 orb.addEventListener('pointerup',finish);orb.addEventListener('pointercancel',finish);
 const tc=threads.getContext('2d');const tail=[];let last=0;let freezeState=false;let freezeLast=0;let grainRandomPhase=0;let emptyFieldMs=0;
 const slow=(a,b,k)=>a+(b-a)*k;
 function paint(t){requestAnimationFrame(paint);if(t-last<32)return;const dt=Math.min(.06,Math.max(.016,(t-last)/1000||.033));last=t;
  const rect=wrap.getBoundingClientRect();const w=rect.width,h=rect.height;if(!w||!h)return;
  // Autonomous drift seeks musical activity. If unconnected for a few seconds,
  // it slowly returns toward active voices (or the center if the scene is empty).
  if(m.enabled&&m.drift&&!grabbed&&!latch){
   const time=t*.00012;
   target.x=clamp01(target.x+Math.sin(time*1.13+Math.cos(time*.41)*2)*dt*.025);
   target.y=clamp01(target.y+Math.cos(time*.91+Math.sin(time*.49))*dt*.025);
   const active=state.voices.filter(v=>!v.dead&&!v.releaseAt);
   let nearby=false,sx=0,sy=0;
   for(const v of active){
    const vx=clamp01((v.pan+1)/2),vy=clamp01((maxMidi-v.midi)/(maxMidi-minMidi));
    sx+=vx;sy+=vy;
    if(Math.hypot((vx-target.x)*1.0,(vy-target.y)*.9)<Math.max(.09,m.radius||.36)*.9)nearby=true;
   }
   if(nearby)emptyFieldMs=0;else emptyFieldMs+=dt*1000;
   const cx=active.length?sx/active.length:.5,cy=active.length?sy/active.length:.5;
   const edge=Math.max(0,.1-target.x)+Math.max(0,target.x-.9);
   const edgeY=Math.max(0,.11-target.y)+Math.max(0,target.y-.89);
   const attraction=emptyFieldMs>3300?.20:.022;
   target.x=clamp01(target.x+(cx-target.x)*dt*attraction+(target.x<.08?.10:target.x>.92?-.10:0)*dt);
   target.y=clamp01(target.y+(cy-target.y)*dt*attraction+(target.y<.08?.10:target.y>.92?-.10:0)*dt);
  }else if(!m.drift){emptyFieldMs=0;}
  if(grabbed){visual.x=target.x;visual.y=target.y;visual.vx=0;visual.vy=0;}else{const spring=1-Math.exp(-dt*15);visual.vx=slow(visual.vx,(target.x-visual.x)*12,spring);visual.vy=slow(visual.vy,(target.y-visual.y)*12,spring);visual.x=clamp01(visual.x+visual.vx*dt);visual.y=clamp01(visual.y+visual.vy*dt);}
  const px=(.04+.92*visual.x)*w,py=(.04+.92*(1-visual.y))*h;
  state.proximityLive={x:visual.x,y:visual.y};
  if(state.audio&&state.fx.proximityGrain&&t-(state.fx.proximityRateAt||0)>130){
   state.fx.proximityRateAt=t;
   // Single continuously interpolated macro: sustained grains -> pulse -> glitch.
   // No hard mode switches. Rate stays nearly 1x, leaving the instrument's
   // existing chord/glide engine in control of pitch.
   const char=clamp(m.character||0,0,1),bp=Math.max(45,Math.min(220,state.transport.bpm||90));
   const smooth=x=>{x=clamp(x,0,1);return x*x*(3-2*x)};
   const blend=(a,b,u)=>a+(b-a)*smooth(u);
   const first=smooth(char/.52),second=smooth((char-.52)/.48);
   const beat=60/bp;
   const cloudSec=1.38, pulseSec=m.sync?beat*.25:.23, glitchSec=.055;
   const nominal=blend(blend(cloudSec,pulseSec,first),glitchSec,second);
   const sizeBias=.77+clamp(m.grainSize||.2,.055,.48)*1.12;
   const grainSec=clamp(nominal*sizeBias,.035,1.7);
   // Small constant overlap correction, rather than a hard 3 -> 5 voice jump.
   const density=Math.max(3,Math.min(6,Math.round(m.density||4)));
   const rate=m.mode==='color'?1+Math.sin(t*.00019)*.006:1;
   const jitter=blend(blend(.07,.25,first),.88,second)*(.70+.30*clamp(m.texture||.5,0,1));
   // Sparse at the start of the glitch region: fragments and actual rests,
   // then gradually fills in as Texture approaches its maximum.
   // This is a per-grain probability, not a hard step or pitch modulation.
   const glitchArrival=smooth((char-.70)/.16);
   const glitchFill=smooth((char-.84)/.16);
   const activity=1-glitchArrival*(.67-.46*glitchFill);
   // Longer, irregular freezes in the cloudy region; very short, irregular
   // catches in glitch. As the fader moves, the same smooth threshold evolves.
   const freezePeriod=blend(blend(6200,2400,first),780,second);
   const wave=Math.sin(t*Math.PI*2/freezePeriod+Math.sin(t*.00017)*1.67);
   const freezeThreshold=blend(blend(.85,.985,first),.67,second);
   const shouldHold=!!m.enabled && wave>freezeThreshold;
   const minHold=blend(blend(1900,950,first),360,second);
   if(shouldHold!==freezeState&&t-freezeLast>minHold){
    freezeState=shouldHold;freezeLast=t;
    try{state.fx.proximityGrain.port?.postMessage({type:'hold',on:freezeState})}catch(_){}
   }
   const post=state.fx.proximityGrain.port;
   try{post?.postMessage({type:'grain',sec:grainSec});post?.postMessage({type:'rate',rate});post?.postMessage({type:'density',value:density});post?.postMessage({type:'jitter',value:jitter});post?.postMessage({type:'activity',value:activity});post?.postMessage({type:'spread',value:.27+visual.x*.47})}catch(_){}
   const mix=clamp(m.mix||0,0,1);
   // Audibly present at half Mix; compensate sparse grains a little without
   // permitting the upper end to overpower the master. Compressor follows this.
   const makeup=.95+.22*smooth(char/.7);
   const wetGain=(state.morphPresence||0)*Math.pow(Math.sin(mix*Math.PI/2),.78)*.365*makeup*Math.pow(10,Math.max(-24,Math.min(3,Number(m.outputDb)||0))/20);
   state.fx.proximityWet?.gain.setTargetAtTime(wetGain,state.audio.currentTime,.25);
   // Granular output can be sent into regular FX1–FX3; faders remain the source of truth.
   // Small sends preserve headroom and avoid excessive recursive-sounding texture.
   state.fx.proximityPlateSend?.gain.setTargetAtTime(Math.max(0,state.fx.reverbAmount||0)*.20,state.audio.currentTime,.15);
   state.fx.proximityShimmerSend?.gain.setTargetAtTime(Math.max(0,state.fx.shimmerAmount||0)*.14,state.audio.currentTime,.15);
   state.fx.proximityGrainSend?.gain.setTargetAtTime(Math.max(0,state.fx.grainAmount||0)*.08,state.audio.currentTime,.15);
  }
  orb.style.left=px+'px';orb.style.top=py+'px';
  // Stable compact panel: moving the orb must never pull the controls over the voice editor.
  const docked=panel.parentElement?.id==='inspectContent';
  if(!docked&&!panel.hidden&&!userMovedPanel&&(m.drift||latch)){
   panel.style.left='8px';panel.style.top=Math.min(Math.max(54,h*.18),Math.max(7,h-panel.offsetHeight-7))+'px';
  }else if(!docked&&!panel.hidden&&!pinnedPanel){
   const pw=panel.offsetWidth||175,ph=panel.offsetHeight||160;const gap=26;
   let left=px+gap;if(left+pw>w-8)left=px-pw-gap;
   left=Math.max(6,Math.min(Math.max(6,w-pw-6),left));
   const top=Math.max(6,Math.min(Math.max(6,h-ph-6),py-ph*.55));
   panel.style.left=left+'px';panel.style.top=top+'px';
  }
  lane.style.setProperty('--field-x',(100*px/w).toFixed(2)+'%');lane.style.setProperty('--field-y',(100*py/h).toFixed(2)+'%');
  const ratio=Math.min(2,window.devicePixelRatio||1),cw=Math.round(w*ratio),ch=Math.round(h*ratio);
  if(threads.width!==cw||threads.height!==ch){threads.width=cw;threads.height=ch}
  tc.setTransform(ratio,0,0,ratio,0,0);tc.clearRect(0,0,w,h);
  const alpha=state.morphPresence||0;if(alpha<.006){tail.length=0;return}
  if(!tail.length||Math.hypot(tail[tail.length-1].x-px,tail[tail.length-1].y-py)>1.2)tail.push({x:px,y:py,t});
  while(tail.length>25||(tail.length&&t-tail[0].t>3100))tail.shift();
  for(let i=1;i<tail.length;i++){const a=tail[i-1],b=tail[i];tc.beginPath();tc.moveTo(a.x,a.y);tc.lineTo(b.x,b.y);tc.strokeStyle='rgba(156,232,218,'+(.065*alpha*i/tail.length).toFixed(3)+')';tc.lineWidth=.85;tc.stroke()}
  const nearby=[];for(const v of state.voices){if(v.dead||v.releaseAt)continue;
   const x=(30+(v.pan+1)/2*(sky.width-60))/sky.width*w;
   const y=(25+(maxMidi-v.midi)/(maxMidi-minMidi)*(sky.height-50))/sky.height*h;
   const d=Math.hypot(x-px,y-py);if((v.proxInfluence||0)>.015)nearby.push({x,y,v,d});
  }
  nearby.sort((a,b)=>(b.v.proxInfluence||0)-(a.v.proxInfluence||0));
  for(const [i,p] of nearby.slice(0,12).entries()){
   const a=alpha*(p.v.proxInfluence||0)*.62*(1-i/18);
   const cx=(px+p.x)/2+Math.sin(t*.006+i*2)*12,cy=(py+p.y)/2+Math.cos(t*.005+i)*12;
   tc.beginPath();tc.moveTo(px,py);tc.quadraticCurveTo(cx,cy,p.x,p.y);
   tc.strokeStyle='rgba(138,230,215,'+a.toFixed(3)+')';tc.lineWidth=.65+1.15*(p.v.proxInfluence||0);tc.stroke();tc.beginPath();tc.arc(p.x,p.y,5+7*p.v.proxInfluence,0,Math.PI*2);tc.strokeStyle='rgba(153,233,218,'+Math.min(.6,a*.8).toFixed(3)+')';tc.lineWidth=.7;tc.stroke();
  }
  const radius=(.07+(m.radius??.36)*.86)*h;
  tc.beginPath();tc.arc(px,py,radius,0,Math.PI*2);tc.strokeStyle='rgba(118,205,192,'+(.075*alpha).toFixed(3)+')';tc.lineWidth=.8;tc.setLineDash([2,10]);tc.stroke();tc.setLineDash([]);
  for(let i=0;i<15;i++){const ang=t*.00017+i*2.399,rr=7+(i%5)*4+Math.sin(t*.00048+i)*2;
   tc.beginPath();tc.arc(px+Math.cos(ang)*rr,py+Math.sin(ang)*rr,.5+(i%3)*.3,0,Math.PI*2);
   tc.fillStyle='rgba(182,241,222,'+(.12+.46*alpha).toFixed(3)+')';tc.fill();}
 }
 requestAnimationFrame(paint);sync();
})();
