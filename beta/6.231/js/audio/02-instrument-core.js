
'use strict';
const $=id=>document.getElementById(id); const sky=$('sky'),cx=sky.getContext('2d');

// v6.32: wordmark motion is decorative CSS; no pointer-tracking lens or JS timers.
const NOTES=['C','C♯','D','E♭','E','F','F♯','G','A♭','A','B♭','B'];
for(let i=0;i<12;i++){const o=document.createElement('option');o.value=i;o.textContent=NOTES[i];$('root').append(o)}
$('root').value='0';
const oscCharacters={pulse:.35,sawtooth:.35,triangle:.35,sine:.35,square:.35,softsaw:.35,organ:.35,pwm:.50,fm:.38};
const state={visualChordAt:-5000,chordLife:.18,audio:null,master:null,voices:[],selected:new Set(),freeze:false,gravity:.65,motion:.45,wander:.19,bright:.48,volume:.35,release:12,edgeEchoOn:true,edgeEchoAmount:.18,root:0,quality:'minor',nextId:1,drag:null,ripples:[],running:false,lastTime:0,keyboard:{enabled:true,active:false,shape:[],transposition:0,octave:4,lastKey:null,playedChord:null,glide:.52,bloom:.52,autoShuffle:true,heldKeys:new Set(),shuffleRange:1,sequence:[],record:false,recordLastAt:null,recordHeld:new Map(),playing:false,reverseVisual:false,loopHoldKey:null,loopGateDone:false,timer:null,stepIndex:0,seconds:3,mode:'shape',scope:'all'}, marquee:null, morph:{enabled:false,x:.5,y:.34,mix:.56,nextGroup:1}, spawnMode:'constellation', spawnSpread:.35, xMapping:'pan', yMapping:'pitch',xDepth:1,yDepth:1, performance:{filter:0,delayMix:.24,delayFeedback:.42,division:.5,sweepTailAmount:.58,sweepTailFeedback:.76}, fx:{shimmer:true,grain:true,shimmerAmount:.10,grainAmount:.08,grainLength:.30,shimmerPitch:1,reverbAmount:.16,reverbDecay:11,shimmerCutoff:1350,grainCutoff:1450,delayCutoff:1350,feedback:.40,preDelay:.08,subAmount:.18,rootSubAmount:0,ready:false,hold:false},envelope:{attack:10,triggerOn:false,gap:0.06,triggerAttack:.28},transport:{bpm:90,beats:4,selected:-1,stepStarted:0,nextAt:0,raf:0,editor:-1,dragged:-1}};
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v)); const midiHz=m=>440*Math.pow(2,(m-69)/12); const hzMidi=f=>69+12*Math.log2(f/440);
const midiName=m=>NOTES[((Math.round(m)%12)+12)%12]+(Math.floor(Math.round(m)/12)-1);
const minMidi=36,maxMidi=96;
function readPreference(key){
 try{return localStorage.getItem(key)}catch(_){return null}
}
state.polyphony={enabled:true,gain:1};

function midiY(m){return 25+(maxMidi-m)/(maxMidi-minMidi)*(sky.height-50)}
function yMidi(y){return clamp(maxMidi-(y-25)/(sky.height-50)*(maxMidi-minMidi),minMidi,maxMidi)}
function panX(p){return 30+(p+1)/2*(sky.width-60)}
function xPan(x){return clamp((x-30)/(sky.width-60)*2-1,-1,1)}
const toneTable={major:[0,4,7],minor:[0,3,7],penta:[0,2,4,7,9],fifths:[0,7],maj7:[0,4,7,11],min7:[0,3,7,10],sus2:[0,2,7],sus4:[0,5,7],dim:[0,3,6]};
const KEYBOARD={a:0,w:1,s:2,e:3,d:4,f:5,t:6,g:7,y:8,h:9,u:10,j:11,k:12,l:13};
const KEY_LABELS={a:'C',w:'C♯',s:'D',e:'E♭',d:'E',f:'F',t:'F♯',g:'G',y:'A♭',h:'A',u:'B♭',j:'B',k:'C+',l:'C♯+'};
function chordNotes(){const pcs=toneTable[state.quality].map(i=>(i+state.root)%12);const arr=[];for(let m=minMidi;m<=maxMidi;m++){if(pcs.includes(m%12))arr.push(m)}return arr}
function nearestNote(m){return chordNotes().reduce((a,b)=>Math.abs(b-m)<Math.abs(a-m)?b:a,chordNotes()[0])}
function randomChord(){state.root=Math.floor(Math.random()*12);state.quality=Math.random()<.5?'minor':'major';$('root').value=state.root;$('quality').value=state.quality;if(state.keyboard.record&&state.voices.some(v=>!v.dead&&!v.releaseAt)){playSmartChord(state.root,state.quality,false)}else applyHarmony()}
const GRAIN_PROCESSOR='('+defineGrains.toString()+')(AudioWorkletProcessor,registerProcessor,sampleRate);';
function compatibilityGrain(ctx,name,processorOptions={}){
 const classes={};
 class LocalProcessor{
  constructor(){this.port={postMessage:data=>this.port.onmessage({data})}}
 }
 defineGrains(LocalProcessor,(id,C)=>classes[id]=C,ctx.sampleRate,true);
 const processor=new classes[name]({processorOptions});
 const node=ctx.createScriptProcessor(1024,2,2);
 node.port=processor.port;
 node.onaudioprocess=e=>{
  const stereo=buffer=>[buffer.getChannelData(0),buffer.getChannelData(1)];
  processor.process([stereo(e.inputBuffer)],[stereo(e.outputBuffer)]);
 };
 return node;
}
function fallbackGrainNode(ctx,rate,grainSeconds){
 return compatibilityGrain(ctx,'noisey-grain',{rate,grain:grainSeconds});
}
function fallbackProximityCloud(ctx){
 return compatibilityGrain(ctx,'constil-proximity-cloud');
}
function refreshFxParameters(){const fx=state.fx,a=state.audio;if(!a)return;
 for(const node of [fx.grainNode,fx.shimmerNode])if(node?.port)node.port.postMessage({type:'grain',sec:fx.grainLength});
 fx.shimmerNode?.port?.postMessage({type:'rate',rate:fx.shimmerPitch});
 if(fx.grainWet)fx.grainWet.gain.setTargetAtTime(fx.hold?.9:.75,a.currentTime,.12);
 if(fx.shimmerWet)fx.shimmerWet.gain.setTargetAtTime(.82,a.currentTime,.12);
 if(fx.shimmerFilter)fx.shimmerFilter.frequency.setTargetAtTime(fx.shimmerCutoff,a.currentTime,.15);
 if(fx.grainFilter)fx.grainFilter.frequency.setTargetAtTime(fx.grainCutoff,a.currentTime,.15);
 if(fx.delayFilter)fx.delayFilter.frequency.setTargetAtTime(fx.delayCutoff,a.currentTime,.15);
 if(fx.shimmerFeedback)fx.shimmerFeedback.gain.setTargetAtTime(Math.min(.79,fx.feedback+.07),a.currentTime,.12);
 if(fx.shimmerSoften)fx.shimmerSoften.gain.setTargetAtTime(-2-4*Math.pow(clamp(fx.shimmerAmount,0,1),1.3),a.currentTime,.15);
 if(fx.reverbPre)fx.reverbPre.delayTime.setTargetAtTime(fx.preDelay,a.currentTime,.1);
 // Plate send is per-voice. Do not attenuate the convolver input globally: its tail must keep ringing.
 if(fx.reverbSend)fx.reverbSend.gain.setTargetAtTime(1,a.currentTime,.12);
}
function makeImpulse(ctx,seconds){const length=Math.floor(ctx.sampleRate*seconds),buffer=ctx.createBuffer(2,length,ctx.sampleRate);
 for(let ch=0;ch<2;ch++){const d=buffer.getChannelData(ch);for(let i=0;i<length;i++){const t=i/length;d[i]=(Math.random()*2-1)*Math.pow(1-t,2.4)*.44;}}
 return buffer;}
function initReverb(ctx,limiter){const fx=state.fx,input=ctx.createGain(),pre=ctx.createDelay(.4),rev=ctx.createConvolver(),damper=ctx.createBiquadFilter(),wet=ctx.createGain();
 rev.buffer=makeImpulse(ctx,fx.reverbDecay);input.gain.value=1;pre.delayTime.value=fx.preDelay;
 damper.type='lowpass';damper.frequency.value=3700;wet.gain.value=.78;
 input.connect(pre);pre.connect(rev);rev.connect(damper);damper.connect(wet);wet.connect(limiter);
 Object.assign(fx,{reverbSend:input,reverbNode:rev,reverbWet:wet,reverbDamp:damper,reverbPre:pre});}


function connectProximity(v){
 const a=state.audio;
 if(!v.proximitySend){v.proximitySend=a.createGain();v.proximitySend.gain.value=0;v.panner.connect(v.proximitySend)}
 if(state.fx.proximityGrain&&!v.proximityConnected){v.proximitySend.connect(state.fx.proximityGrain);v.proximityConnected=true}
}
function connectVoiceFx(v){if(!state.audio)return;
 const a=state.audio;
 if(!v.shimmerSend){v.shimmerSend=a.createGain();v.shimmerSend.gain.value=0;v.gain.connect(v.shimmerSend)}
 if(!v.grainSend){v.grainSend=a.createGain();v.grainSend.gain.value=0;v.gain.connect(v.grainSend)}
 if(!v.reverbSend){v.reverbSend=a.createGain();v.reverbSend.gain.value=0;v.gain.connect(v.reverbSend);if(state.fx.reverbSend)v.reverbSend.connect(state.fx.reverbSend)}
 if(state.morph.enabled||v.proximitySend)connectProximity(v);
 if(state.fx.ready){try{v.shimmerSend.connect(state.fx.shimmerNode);v.grainSend.connect(state.fx.grainNode)}catch(e){console.warn('FX send',e)}}
}
function setGranularHold(held){if(state.fx.grainNode){state.fx.grainNode.port.postMessage({type:'hold',on:held})}
 if(state.fx.grainWet&&state.audio){state.fx.grainWet.gain.setTargetAtTime(held?1.0:.75,state.audio.currentTime,.22)}
}
async function initGranularAudio(ctx,limiter){
 let g,shimmer,engine='AudioWorklet';
 try{
  if(!ctx.audioWorklet)throw Error('AudioWorklet unavailable');
  const url=URL.createObjectURL(new Blob([GRAIN_PROCESSOR],{type:'text/javascript'}));
  try{await ctx.audioWorklet.addModule(url)}finally{URL.revokeObjectURL(url)}
  g=new AudioWorkletNode(ctx,'constil-proximity-cloud',{numberOfInputs:1,numberOfOutputs:1,outputChannelCount:[2]});
  g.port.postMessage({type:'fx2mode',on:true});g.port.postMessage({type:'jitter',value:.32});g.port.postMessage({type:'density',value:3.5});
  shimmer=new AudioWorkletNode(ctx,'noisey-grain',{numberOfInputs:1,numberOfOutputs:1,outputChannelCount:[2],processorOptions:{rate:state.fx.shimmerPitch,grain:.11}});
 }catch(err){console.warn('AudioWorklet blocked; switching to fallback grain engine',err);
  if(!ctx.createScriptProcessor){$('fxStatus').textContent='Granular synthesis unavailable (reverb and delay still work)';return;}
  engine='compatibility fallback';g=fallbackProximityCloud(ctx);g.port.postMessage({type:'fx2mode',on:true});g.port.postMessage({type:'jitter',value:.32});g.port.postMessage({type:'density',value:3.5});shimmer=fallbackGrainNode(ctx,state.fx.shimmerPitch,.11);
 }
 const gainG=ctx.createGain(),gainS=ctx.createGain(),d=ctx.createDelay(3),fb=ctx.createGain(),cloudDelay=ctx.createDelay(2),cloudFeedback=ctx.createGain(),cloudDamp=ctx.createBiquadFilter();
 const grainFilter=ctx.createBiquadFilter(),shimmerFilter=ctx.createBiquadFilter(),delayFilter=ctx.createBiquadFilter();
 grainFilter.type='lowpass';grainFilter.frequency.value=state.fx.grainCutoff;
 shimmerFilter.type='lowpass';shimmerFilter.Q.value=-3;shimmerFilter.frequency.value=state.fx.shimmerCutoff;
 const shimmerSoften=ctx.createBiquadFilter();shimmerSoften.type='peaking';shimmerSoften.frequency.value=2600;shimmerSoften.Q.value=.65;shimmerSoften.gain.value=-2;
 delayFilter.type='lowpass';delayFilter.frequency.value=state.fx.delayCutoff;
 gainG.gain.value=.66;gainS.gain.value=.65;d.delayTime.value=.72;fb.gain.value=Math.min(.79,state.fx.feedback+.07);cloudDelay.delayTime.value=.67;cloudFeedback.gain.value=.22;cloudDamp.type='lowpass';cloudDamp.frequency.value=1700;
 g.connect(grainFilter);grainFilter.connect(gainG);gainG.connect(limiter);gainG.connect(cloudDelay);cloudDelay.connect(cloudDamp);cloudDamp.connect(cloudFeedback);cloudFeedback.connect(cloudDelay);cloudDelay.connect(limiter);
 shimmer.connect(shimmerFilter);shimmerFilter.connect(shimmerSoften);shimmerSoften.connect(gainS);gainS.connect(d);d.connect(limiter);
 d.connect(delayFilter);delayFilter.connect(fb);fb.connect(d);
 Object.assign(state.fx,{ready:true,engine,grainNode:g,shimmerNode:shimmer,grainWet:gainG,shimmerWet:gainS,shimmerDelay:d,shimmerFeedback:fb,shimmerSoften,grainFilter,shimmerFilter,delayFilter,cloudDelay,cloudFeedback,cloudDamp});
 // Separate proximity grain processor: audio is sourced only from nearby voices.
 // Its rolling window is independent of the regular FX2 grain buffer.
 try{
  const prox=engine==='AudioWorklet'?new AudioWorkletNode(ctx,'constil-proximity-cloud',{numberOfInputs:1,numberOfOutputs:1,outputChannelCount:[2]}):fallbackProximityCloud(ctx);
  const proxFilter=ctx.createBiquadFilter(),proxWet=ctx.createGain();
  proxFilter.type='lowpass';proxFilter.frequency.value=5500;proxWet.gain.value=0;
  const proxSafety=ctx.createDynamicsCompressor();proxSafety.threshold.value=-29;proxSafety.knee.value=12;proxSafety.ratio.value=7;proxSafety.attack.value=.004;proxSafety.release.value=.38;
  prox.connect(proxFilter);proxFilter.connect(proxSafety);proxSafety.connect(proxWet);proxWet.connect(limiter);
  const proxPlate=ctx.createGain(),proxShimmer=ctx.createGain(),proxGrainSend=ctx.createGain();
  proxPlate.gain.value=0;proxShimmer.gain.value=0;proxGrainSend.gain.value=0;
  proxWet.connect(proxPlate);proxWet.connect(proxShimmer);proxWet.connect(proxGrainSend);
  if(state.fx.reverbSend)proxPlate.connect(state.fx.reverbSend);
  if(state.fx.shimmerNode)proxShimmer.connect(state.fx.shimmerNode);
  if(state.fx.grainNode)proxGrainSend.connect(state.fx.grainNode);
  Object.assign(state.fx,{proximityGrain:prox,proximityWet:proxWet,proximityFilter:proxFilter,proximitySafety:proxSafety,proximityPlateSend:proxPlate,proximityShimmerSend:proxShimmer,proximityGrainSend:proxGrainSend,proximityRateAt:0});
 }catch(err){console.warn('Proximity grain unavailable',err)}
 $('fxStatus').textContent='Granular FX active · '+engine;
 for(const v of state.voices)connectVoiceFx(v);
 if(state.fx.hold)setGranularHold(true);
 refreshFxParameters();
 setStatus('Audio ready · granular cloud + shimmer ('+engine+')');
}
// Catch an automated fader where it is. Native track clicks would jump to the pointer.
function manualFilter(range,running,cancel,current){
 let grab=null;
 range.style.touchAction='none';
 // Touch range controls can still apply an absolute native seek after pointerdown.
 for(const type of ['touchstart','touchmove'])range.addEventListener(type,e=>{
  if(grab&&e.cancelable)e.preventDefault();
 },{passive:false});
 range.addEventListener('pointerdown',e=>{
  if(e.button!==0||!running())return;
  const start=current();cancel();e.preventDefault();range.focus({preventScroll:true});
  grab={id:e.pointerId,x:e.clientX,start,width:Math.max(1,range.getBoundingClientRect().width-16)};
  range.setPointerCapture(e.pointerId);
 });
 range.addEventListener('pointermove',e=>{
  if(!grab||e.pointerId!==grab.id)return;
  range.value=grab.start+(e.clientX-grab.x)*200/grab.width;
  range.dispatchEvent(new Event('input',{bubbles:true}));
 });
 for(const type of ['pointerup','pointercancel','lostpointercapture'])range.addEventListener(type,e=>{if(grab?.id===e.pointerId)grab=null});
 range.addEventListener('keydown',e=>{if(/^(Arrow|Page|Home|End)/.test(e.key))cancel()});
}
 function loopFilter(a,s){
  const bus=a.createGain(),out=a.createGain(),straight=a.createGain();
  const low=a.createBiquadFilter(),low2=a.createBiquadFilter(),high=a.createBiquadFilter(),high2=a.createBiquadFilter();
  const lowGain=a.createGain(),highGain=a.createGain();
  low.type=low2.type='lowpass';high.type=high2.type='highpass';
  low2.Q.value=high2.Q.value=.5;
  bus.connect(straight).connect(out);
  bus.connect(low).connect(low2).connect(lowGain).connect(out);
  bus.connect(high).connect(high2).connect(highGain).connect(out);
  const nodes={bus,straight,low,low2,high,high2,lowGain,highGain,filterEndGain:out};
  applyFilterCurve(nodes,a.currentTime,s.filter,true);
  return nodes;
 }

// Linear to -1.94 dBFS, then a soft knee. Fixed scaling gives the shaper
// eight units of input range. No envelope follower or track-count compensation.
function masterOutput(a,sum){
 const filter=loopFilter(a,{filter:0}),level=a.createGain(),scale=a.createGain(),out=a.createWaveShaper();
 const curve=new Float32Array(32769);
 for(let i=0;i<curve.length;i++){
  const x=(i-16384)/2048;
  curve[i]=Math.abs(x)<=.8?x:Math.sign(x)*(.8+.19*Math.tanh((Math.abs(x)-.8)/.19));
 }
 out.curve=curve;scale.gain.value=.125;level.gain.value=.8;
 sum.connect(filter.bus);filter.filterEndGain.connect(level).connect(scale).connect(out);
 out.connect(a.destination);
 return {filter,level,out};
}
function filterDestination(from,direction){return direction<0?(from>0?0:-100):(from<0?0:100)}
function applyFilterCurve(p,now,value,initial=false){
 const x=clamp(value/100,-1,1);
 const write=(param,v,t)=>{if(initial)param.value=v;else param.setTargetAtTime(v,now,t)};
 const endT=Math.max(0,Math.min(1,(Math.abs(x)-.85)/.15));
 const endGain=1-endT*endT*(3-2*endT);
 write(p.filterEndGain.gain,endGain,.035);
 const lowMix=Math.pow(Math.max(0,-x),.91),highMix=Math.pow(Math.max(0,x),.91),mid=1-Math.max(lowMix,highMix);
 // Curve frequency, never close the filters completely.
 // Two cascaded filter poles let the end stops cut nearly all the way out.
 const loFreq=19500*Math.pow(26/19500,Math.pow(Math.max(0,-x),1.22)),hiFreq=22*Math.pow(19000/22,Math.pow(Math.max(0,x),1.22));
 const resonance=.65+.22*Math.sin(Math.PI*Math.min(1,Math.abs(x)));write(p.low.Q,resonance,.08);write(p.high.Q,resonance,.08);
 write(p.low.frequency,loFreq,.035);write(p.high.frequency,hiFreq,.035);
 write(p.low2.frequency,Math.min(20000,loFreq*2.7),.05);write(p.high2.frequency,Math.max(15,hiFreq/2.7),.05);
 write(p.lowGain.gain,lowMix*1.10,.035);write(p.highGain.gain,highMix,.035);write(p.straight.gain,mid,.035);
 }
function refreshPerformanceAudio(){
 const p=state.performance,a=state.audio;if(!p?.filterEndGain||!a)return;const now=a.currentTime,x=clamp(p.filter/100,-1,1);
 applyFilterCurve(p,now,p.filter);
 const time=Math.max(.08,Math.min(2.5,60/state.transport.bpm*p.division));
 p.djDelay.delayTime.setTargetAtTime(time,now,.045);p.djSend.gain.setTargetAtTime(p.delayMix,now,.06);p.djFeedback.gain.setTargetAtTime(p.delayFeedback,now,.09);
 // The separate sweep send is post-filter. Only the INPUT fades at centre:
 // the delay's stored material and its feedback keep decaying independently.
 p.sweepSend.gain.setTargetAtTime(Math.pow(Math.abs(x),1.45)*p.sweepTailAmount*.85,now,.07);
 p.sweepFeedback.gain.setTargetAtTime(p.sweepTailFeedback,now,.07);
 p.sweepDelay.delayTime.setTargetAtTime(Math.max(.12,Math.min(1.2,time*1.5)),now,.08);
}
function refreshPerformanceUI(){
 const p=state.performance||{filter:0,delayMix:.24,delayFeedback:.42,division:.5},v=Math.round(p.filter);
 $('djFilterValue').textContent=v===0?'FLAT':v<0?'LP '+Math.abs(v)+'%':'HP '+v+'%';
 $('djFilter').value=v;window.__refreshFilterSweep?.();$('perfDelayValue').textContent=Math.round(p.delayMix*100)+'%';$('perfDelayMix').value=Math.round(p.delayMix*100);
 $('perfDelayFeedback').value=Math.round(p.delayFeedback*100);$('perfDelayDivision').value=String(p.division);$('sweepTailAmount').value=Math.round(p.sweepTailAmount*100);$('sweepTailFeedback').value=Math.round(p.sweepTailFeedback*100);$('sweepTailValue').textContent=Math.round(p.sweepTailAmount*100)+'%';
 const ms=Math.round(60000/state.transport.bpm*p.division);
 const label=$('perfDelayDivision').selectedOptions[0].textContent;
 $('perfDelayTime').textContent=label+' · '+ms+' ms at '+state.transport.bpm+' BPM';
}
// Build the dry graph synchronously in the user gesture. All callers share
// one unlock attempt. Only a running context can advance past the intro.
let unlocking=null,unlockedContext=null;
function audioStatus(running,message){
 state.running=running;
 const label=running?'♫ Audio On':'Retry audio';
 for(const id of ['start','mobileAudio'])$(id).textContent=label;
 $('consoleAudio')?.setAttribute('aria-label',running?'Audio running':'Resume audio');
 const notice=$('audioNotice');
 if(notice)notice.textContent=running?'':message;
 setStatus(message);
 return running;
}
function startAudio(){
 if(unlocking)return unlocking;
 if(state.audio?.state==='running'&&state.running)return Promise.resolve(true);
 const Ctx=window.AudioContext||window.webkitAudioContext;
 if(!Ctx)return Promise.resolve(audioStatus(false,'Web Audio unavailable. Open in a browser with audio support.'));
 if(!state.audio){
  const previous={master:state.master,rootSub:state.rootSub,echo:state.echo,fx:state.fx,performance:state.performance};
  try{
   const a=new Ctx();
   state.audio=a;
   if(!a.createStereoPanner)throw Error('Stereo panning unavailable');
   state.fx={...previous.fx};
   buildAudioGraph(a);
   a.addEventListener('statechange',()=>{
    if(state.audio!==a||unlocking||unlockedContext!==a)return;
    const running=a.state==='running';
    if(running!==state.running)audioStatus(running,running?'Audio running':'Audio interrupted. Tap Audio to resume.');
   });
  }catch(err){
   const failed=state.audio;
   Object.assign(state,previous,{audio:null});
   failed?.close().catch(()=>{ /* already closed */ });
   console.warn('Audio setup failed',err);
   return Promise.resolve(audioStatus(false,'Audio setup failed. Tap to retry.'));
  }
 }
 const ctx=state.audio;
 unlocking=(async()=>{
  let timer;
  try{
   await Promise.race([ctx.resume(),new Promise((_,reject)=>{timer=setTimeout(()=>reject(Error('Unlock timeout')),4000)})]);
   if(ctx.state!=='running')throw Error('Audio still suspended');
   unlockedContext=ctx;
   return audioStatus(true,'Audio running');
  }catch(err){
   console.warn('Audio unavailable',err);
   return audioStatus(false,'Audio paused. Tap to retry.');
  }finally{clearTimeout(timer)}
 })().finally(()=>{unlocking=null});
 return unlocking;
}
function buildAudioGraph(a){
const master=a.createGain();master.gain.value=state.volume*.65;const limiter=a.createDynamicsCompressor();limiter.threshold.value=-16;limiter.knee.value=12;limiter.ratio.value=8;limiter.attack.value=.004;limiter.release.value=.25;const performanceBus=a.createGain(),low=a.createBiquadFilter(),low2=a.createBiquadFilter(),high=a.createBiquadFilter(),high2=a.createBiquadFilter(),lowGain=a.createGain(),highGain=a.createGain(),straight=a.createGain();
low.type=low2.type='lowpass';high.type=high2.type='highpass';low.frequency.value=low2.frequency.value=19000;high.frequency.value=high2.frequency.value=22;
low.Q.value=high.Q.value=.65;low2.Q.value=high2.Q.value=.5;lowGain.gain.value=0;highGain.gain.value=0;straight.gain.value=1;
performanceBus.connect(straight);straight.connect(limiter);performanceBus.connect(low);low.connect(low2);low2.connect(lowGain);lowGain.connect(limiter);performanceBus.connect(high);high.connect(high2);high2.connect(highGain);highGain.connect(limiter);
const masterWarmth=a.createBiquadFilter(),masterAir=a.createBiquadFilter();
masterWarmth.type='lowshelf';masterWarmth.frequency.value=230;masterWarmth.gain.value=.7;
masterAir.type='highshelf';masterAir.frequency.value=5600;masterAir.gain.value=-1.6;
master.connect(masterWarmth);masterWarmth.connect(masterAir);masterAir.connect(performanceBus);
// Dedicated root sub: one quiet oscillator for the whole chord, not one per voice.
// A filtered harmonic adds translation on smaller speakers; both are routed through
// the existing master / performance filter / limiter and never bypass the master.
const rootSubOsc=a.createOscillator(),rootSubOver=a.createOscillator(),rootSubLow=a.createBiquadFilter(),rootSubGain=a.createGain(),rootSubOverGain=a.createGain();
rootSubOsc.type='sine';rootSubOver.type='triangle';rootSubLow.type='lowpass';rootSubLow.frequency.value=235;rootSubLow.Q.value=.55;
rootSubOsc.frequency.value=midiHz(24+state.root);rootSubOver.frequency.value=midiHz(36+state.root);
rootSubGain.gain.value=0;rootSubOverGain.gain.value=.24;
rootSubOsc.connect(rootSubLow);rootSubOver.connect(rootSubOverGain);rootSubOverGain.connect(rootSubLow);rootSubLow.connect(rootSubGain);rootSubGain.connect(master);
rootSubOsc.start();rootSubOver.start();state.rootSub={osc:rootSubOsc,over:rootSubOver,gain:rootSubGain};
const filterEndGain=a.createGain();filterEndGain.gain.value=1;limiter.connect(filterEndGain);
// Phrase capture taps only Live Synth. The recorder taps the protected stereo output.
const liveLevel=a.createGain(),finalMix=a.createGain();
filterEndGain.connect(liveLevel).connect(finalMix);
// Keep the loop return separate from capture, with a unity tap for MC.
const loopReturn=a.createGain()
loopReturn.connect(finalMix)
const output=masterOutput(a,finalMix);
state.master=master;state.performance={...state.performance,bus:performanceBus,low,low2,high,high2,lowGain,highGain,straight,filterEndGain,liveLevel,loopReturn,finalMix,output,limiter};
document.dispatchEvent(new Event('deck:ready'));
// DJ-style post-mix tempo delay: filtered sound into the delay, wet return to the final limiter.
const djSend=a.createGain(),djDelay=a.createDelay(3),djDamp=a.createBiquadFilter(),djFeedback=a.createGain(),djWet=a.createGain();
djDamp.type='lowpass';djDamp.frequency.value=2600;djSend.gain.value=.24;djFeedback.gain.value=.42;djWet.gain.value=.75;
performanceBus.connect(djSend);djSend.connect(djDelay);djDelay.connect(djWet);djWet.connect(limiter);djDelay.connect(djDamp);djDamp.connect(djFeedback);djFeedback.connect(djDelay);
Object.assign(state.performance,{djSend,djDelay,djDamp,djFeedback,djWet});
// DJ sweep tail: capture *filtered* low/high branches, not the pre-filter bus.
// This delayed path bypasses the moving filter and is disconnected from the dry input once centred.
const sweepInput=a.createGain(),sweepSend=a.createGain(),sweepDelay=a.createDelay(2),sweepDamp=a.createBiquadFilter(),sweepFeedback=a.createGain(),sweepWet=a.createGain();
sweepSend.gain.value=0;sweepDelay.delayTime.value=.48;sweepDamp.type='lowpass';sweepDamp.frequency.value=1700;sweepFeedback.gain.value=.76;sweepWet.gain.value=.62;
lowGain.connect(sweepInput);highGain.connect(sweepInput);sweepInput.connect(sweepSend);sweepSend.connect(sweepDelay);
sweepDelay.connect(sweepWet);sweepWet.connect(limiter);
sweepDelay.connect(sweepDamp);sweepDamp.connect(sweepFeedback);sweepFeedback.connect(sweepDelay);
Object.assign(state.performance,{sweepSend,sweepDelay,sweepDamp,sweepFeedback,sweepWet});
refreshPerformanceAudio();
// One feedback delay bus shared by the voices. Voice-specific sends get louder at stereo edges.
const echo=a.createDelay(1.5),feedback=a.createGain(),echoWet=a.createGain();
echo.delayTime.value=.34;feedback.gain.value=.29;echoWet.gain.value=.37;
echo.connect(feedback);feedback.connect(echo);echo.connect(echoWet);echoWet.connect(master);
state.echo={input:echo,feedback,wet:echoWet};
// v6.52.3: Gently control the combined FX return before it rejoins the performance mix.
// This does not attenuate the dry voices, change the sends or interrupt existing FX tails.
// Soft knee and moderate release preserve lush tails while managing dense FX peaks.
const fxReturn=a.createGain(),fxLeveler=a.createDynamicsCompressor();
fxLeveler.threshold.value=-19;
fxLeveler.knee.value=18;
fxLeveler.ratio.value=2.4;
fxLeveler.attack.value=.012;
fxLeveler.release.value=.35;
fxReturn.connect(fxLeveler);fxLeveler.connect(performanceBus);
state.fx.returnBus=fxReturn;state.fx.returnLeveler=fxLeveler;
initReverb(a,fxReturn);
window.constilRecorderAttach?.(a,output.out);
initGranularAudio(a,fxReturn).catch(err=>{
 if(state.audio!==a)return;
 console.warn('Granular initialization failed',err);
 $('fxStatus').textContent='Granular effects unavailable · dry voices, delay and reverb remain active';
});
}
function setStatus(s){$('status').textContent=s;if($('nowChord'))updateWorkstation()}
const pulseWaveCache=new WeakMap();
function periodicPulse(a,width=.39){let cache=pulseWaveCache.get(a);if(!cache){cache=new Map();pulseWaveCache.set(a,cache)}const rounded=Math.round(clamp(width,.04,.96)*28)/28;if(cache.has(rounded))return cache.get(rounded);width=rounded;let real=new Float32Array(49),imag=new Float32Array(49);for(let n=1;n<49;n++){real[n]=2/(Math.PI*n)*Math.sin(Math.PI*n*width)*Math.cos(Math.PI*n*width);imag[n]=2/(Math.PI*n)*Math.sin(Math.PI*n*width)*Math.sin(Math.PI*n*width)}const wave=a.createPeriodicWave(real,imag,{disableNormalization:false});cache.set(rounded,wave);return wave}
const additiveWaveCache=new WeakMap();
function additiveWave(a,kind){
 // Small, intentionally band-limited additive palettes for ambient clusters.
 // A PeriodicWave is immutable and belongs to its AudioContext. Reuse only
 // these two fixed coefficient tables; never share waves across contexts.
 let cache=additiveWaveCache.get(a);
 if(!cache){cache=new Map();additiveWaveCache.set(a,cache);}
 if(cache.has(kind))return cache.get(kind);
 const real=new Float32Array(33),imag=new Float32Array(33);
 if(kind==='softsaw'){for(let n=1;n<33;n++)imag[n]=Math.pow(.68,n-1)/n;}
 else if(kind==='organ'){for(const [n,g] of [[1,1],[2,.52],[3,.23],[4,.20],[6,.10],[8,.06]])imag[n]=g;}
 const wave=a.createPeriodicWave(real,imag,{disableNormalization:false});
 if(kind==='softsaw'||kind==='organ')cache.set(kind,wave);
 return wave;
}
// Shuffle-bag randomizer: each new voice in a cluster receives its own waveform,
// cycling through all nine types before repeating. The manual selection is retained.
const SPAWN_WAVES=['pulse','sawtooth','triangle','sine','square','softsaw','organ','pwm','fm'];
let waveBag=[],spawnMix=[];
function restorePalette(project){
 spawnMix=(project.wavePalette||[]).slice();
 waveBag=[];
 syncMainWaveButtons();
}
function chooseSpawnWave(){
 if(!spawnMix.length&&!document.getElementById('randomOsc')?.checked)return $('wave').value;
 if(!waveBag.length){
  waveBag=(spawnMix.length?spawnMix:SPAWN_WAVES).slice();
  for(let i=waveBag.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[waveBag[i],waveBag[j]]=[waveBag[j],waveBag[i]];}
 }
 return waveBag.pop();
}
function supportsHighPolyphony(){return matchMedia('(pointer:fine) and (min-width:951px)').matches}
let checkedUnderrunsAt=0,previousUnderruns=0;
function monitorAudio(t){
 if(t-checkedUnderrunsAt<1000||!state.audio)return;
 checkedUnderrunsAt=t;
 const count=state.audio.playbackStats?.underrunEvents;
 if(!Number.isFinite(count))return;
 const warning=$('dropoutNotice');
 if(state.voices.length<=64){warning?.remove();state.warnedForLoad=false}
 else if(count>previousUnderruns&&!warning&&!state.warnedForLoad){
  state.warnedForLoad=true;
  const b=document.createElement('button');b.id='dropoutNotice';b.type='button';
  b.textContent='Audio dropouts detected · Release some voices  ×';
  b.onclick=()=>b.remove();(document.fullscreenElement||document.body).append(b);
 }
 previousUnderruns=count;
}
function activeVoiceLimit(){
 if(matchMedia('(pointer:coarse) and (max-width: 950px) and (max-height: 950px)').matches)return 24;
 if(!supportsHighPolyphony())return 64;
 return window.__experimental128?128:window.__extended76?76:64;
}
// Keep a bounded reserve for natural fades on the standard desktop profile.
function availableVoiceSlots(){
 const limit=activeVoiceLimit(),allocated=state.voices.length;
 const reserve=limit===64&&supportsHighPolyphony()?12:0;
 if(!reserve)return Math.max(0,limit-allocated);
 const live=state.voices.reduce((n,v)=>n+(!v.dead&&!v.releaseAt?1:0),0);
 return Math.max(0,Math.min(limit-live,limit+reserve-allocated));
}
function voice(midi,pan,group=0,restoredWave=null){if(!state.running)startAudio();if(!state.audio)return null;const limit=activeVoiceLimit();if(!availableVoiceSlots()){setStatus(limit+' voice limit reached');window.__voiceLimitNotice166?.(limit);return null}const a=state.audio,now=a.currentTime,osc=a.createOscillator(),filter=a.createBiquadFilter(),gain=a.createGain(),panner=a.createStereoPanner();let wave=restoredWave&&SPAWN_WAVES.includes(restoredWave)?restoredWave:chooseSpawnWave();
if(wave==='pulse'||wave==='pwm'){osc.setPeriodicWave(periodicPulse(a,wave==='pulse'?.14+oscCharacters.pulse*.68:.5))}else if(wave==='fm'){osc.type='sine'}else if(wave==='softsaw'||wave==='organ'){osc.setPeriodicWave(additiveWave(a,wave))}else osc.type=wave;
osc.frequency.value=midiHz(midi);filter.type='lowpass';filter.frequency.value=2400;filter.Q.value=.3;gain.gain.setValueAtTime(0,now);panner.pan.value=pan;osc.connect(filter);filter.connect(gain);gain.connect(panner);const dryGate=a.createGain();dryGate.gain.value=1;panner.connect(dryGate);dryGate.connect(state.master);osc.start(now);
// Frequency modulation is a separate audio-rate oscillator, not a detuned duplicate voice.
let fmOsc=null,fmGain=null;if(wave==='fm'){fmOsc=a.createOscillator();fmGain=a.createGain();fmOsc.type='sine';fmOsc.frequency.value=midiHz(midi)*1.5;fmGain.gain.value=midiHz(midi)*(.08+oscCharacters.fm*1.35);fmOsc.connect(fmGain);fmGain.connect(osc.frequency);fmOsc.start(now)}
// Optional soft sub: a dedicated octave-down sine follows each voice's audible pitch.
const subOsc=a.createOscillator(),subFilter=a.createBiquadFilter(),subGain=a.createGain();
subOsc.type='sine';subOsc.frequency.value=midiHz(midi-12);subFilter.type='lowpass';subFilter.frequency.value=165;
subGain.gain.value=0;subOsc.connect(subFilter);subFilter.connect(subGain);subGain.connect(panner);subOsc.start(now);
const echoSend=a.createGain();echoSend.gain.value=0;gain.connect(echoSend);echoSend.connect(state.echo.input);
const v={dryGate,morphGroup:1,fmOsc,fmGain,character:oscCharacters[wave]??.35,pwmUpdateAt:0,driftDepth:1,localGravity:1,driftSpeed:1,driftPath:'orbit',echoSend,subOsc,subGain,id:state.nextId++,osc,filter,gain,panner,midi,base:midi,pan,basePan:pan,target:nearestNote(midi),keyboardTarget:null,phase:Math.random()*Math.PI*2,phase2:Math.random()*Math.PI*2,spd:.65+Math.random()*.7,group,trail:[],dead:false,releaseAt:null,createdAt:now,visualBornAt:performance.now(),attackDuration:state.envelope.attack,wave,level:1,tone:1,width:.43,shimmer:.5,grain:.5,pitchMode:'free',transition:null,positionMode:'free'};
state.voices.push(v);$('launchMessage').classList.add('hidden');connectVoiceFx(v);updateCount();return v}
// Exactly one per-voice visual attack clock. AudioContext time is authoritative
// while running; performance time is a fallback for a temporarily suspended context.
// This also prevents UI redraw/reflow from restarting the visual envelope.
function morphLevelPreview(v){const x=clamp(Number.isFinite(state.morphMixLive)?state.morphMixLive:state.morph.x,0,1);return .06+.94*((v.morphGroup||1)===2?Math.sin(x*Math.PI/2):Math.cos(x*Math.PI/2));}
function voiceAttackProgress(v){
 const historyGain=v.historyArrival&&state.audio?clamp((state.audio.currentTime-v.historyArrival.start)/v.historyArrival.duration,0,1):1;
 const duration=Math.max(.005,v.attackDuration??state.envelope.attack);
 const elapsed=state.audio&&state.audio.state==='running'
  ?Math.max(0,state.audio.currentTime-v.createdAt)
  :Math.max(0,(performance.now()-(v.visualBornAt??performance.now()))/1000);
 return clamp(elapsed/duration,0,1)*historyGain;
}
// All pitch and position writes funnel through the voice controller.
// v.base is the *persistent* harmonic centre. v.midi is the actual oscillator pitch.
// Keyboard transitions temporarily control pitch; Shape releases back into free drift.
function retargetVoice(v,pitch,mode='shape'){
 v.centerRetune=null;
 v.shapeDriftMix=0;
 // A single, shared timbral articulation starts for both instant and gliding
 // chord transitions; no separate oscillator retrigger and no pitch override.
 if(state.audio&&state.keyboard.bloom>0){
   v.bloomAt=state.audio.currentTime;
   v.bloomDuration=.13+5.25*Math.pow(state.keyboard.bloom,1.7);
   v.bloomDepth=Math.min(.88,state.keyboard.bloom*.85);
   // The new chord waits briefly for the outgoing chord to soften.
   // FX returns remain outside this articulation and keep their tails.
   v.bloomHandoff=.025+.50*Math.pow(state.keyboard.bloom,1.5);
 }else{v.bloomAt=null;v.bloomDuration=0;v.bloomDepth=0;v.bloomHandoff=0;}
 const p=clamp(pitch,minMidi,maxMidi),character=$('transitionStyle').value;
 const stagger=character==='bloom'?((v.id%7)*55):0;
 if(state.keyboard.glide<=0 && !v.bloomHandoff){v.midi=p;v.base=p;v.target=p;v.transition=null;v.pitchMode=mode==='shape'?(v.singleNoteKey||state.keyboard.heldKeys.size?'shape-held':'shape-drift'):'smart-chord';v.keyboardTarget=null;return;}
 v.transition={from:v.midi,to:p,start:performance.now()+stagger+(v.bloomHandoff||0)*1000,ms:Math.max(1,state.keyboard.glide*1000*(character==='soft'?1.65:1)),mode,character};
 v.pitchMode='transition';v.target=p;
}
function motionPitch(v,dt,t){
 if(state.freeze)return;
 if(v.historyPanTransition){
  const tr=v.historyPanTransition,p=clamp((t-tr.start)/tr.ms,0,1),ease=p*p*(3-2*p);
  v.basePan=tr.from+(tr.to-tr.from)*ease;
  if(p>=1){v.basePan=tr.to;v.historyPanTransition=null;}
 }
 if(v.centerRetune){
  const rt=v.centerRetune,p=clamp((t-rt.start)/rt.ms,0,1);
  const ease=p*p*(3-2*p);
  v.base=rt.from+(rt.to-rt.from)*ease;
  v.target=v.base;
  if(p>=1){v.base=rt.to;v.target=rt.to;v.centerRetune=null;}
 }
 const k=state.keyboard;
 const speed=v.spd*v.driftSpeed*(.15+state.motion*2.9);
 // Integrate motion phase independently of speed: changing a slider must not jump the path.
 // dt is in seconds; old formulas used performance.now() milliseconds.
 v.motionClock=(v.motionClock??0)+Math.max(0,Math.min(dt,.1))*1000*speed;
 const travel=v.motionClock;
 const driftShape=v.driftPath==='wander'?(Math.sin(travel*.00013+v.phase)*2.1+Math.sin(travel*.00031+v.phase2)*1.5):(Math.sin(travel*.00020+v.phase)*2.7+Math.sin(travel*.00013+v.phase2)*.9);
 const precision=v.spawnInitialSpread==null?1:Math.min(1,v.spawnInitialSpread+(1-v.spawnInitialSpread)*Math.pow(clamp((t-v.spawnPrecisionAt-1000)/8500,0,1),2));
 const drift=driftShape*state.wander*v.driftDepth*precision;
 if(v.transition){
   const tr=v.transition,progress=clamp((t-tr.start)/tr.ms,0,1);
   let ease=progress*progress*progress*(progress*(6*progress-15)+10);
   if(tr.character==='spring'&&progress<1)ease=1-Math.exp(-6*progress)*Math.cos(2.4*Math.PI*progress);
   if(tr.character==='soft')ease=(1-Math.cos(Math.PI*progress))/2;
   v.midi=tr.from+(tr.to-tr.from)*ease;
   if(progress>=1){v.base=tr.to;v.midi=tr.to;v.transition=null;v.pitchMode=tr.mode==='shape'?(v.singleNoteKey?'shape-held':k.heldKeys.size?'shape-held':'shape-drift'):'smart-chord';v.keyboardTarget=null;}
 }else{
   let destination;
   if(v.pitchMode==='shape-held'&&!v.liveAdsr&&!v.singleNoteKey&&!k.heldKeys.size){v.pitchMode='shape-drift';v.shapeDriftMix=0;}
   if(v.pitchMode==='shape-held'){v.shapeDriftMix=0;destination=v.base;}
   else if(v.pitchMode==='shape-drift'){
     // Release opens the drift field gradually; gravity retains the played pitch.
     v.shapeDriftMix=Math.min(1,(v.shapeDriftMix||0)+dt/.8);
     const mix=v.shapeDriftMix*v.shapeDriftMix*(3-2*v.shapeDriftMix);
     const pull=state.gravity>=.9999?1:clamp(state.gravity*(v.localGravity??1),0,1);
     // Released keyboard voices no longer inherit the spawn precision restraint.
     // Preserve zero wander and local depth; expand the useful low-wander range.
     const releasedDrift=driftShape*Math.sqrt(Math.max(0,state.wander))*v.driftDepth*2;
     destination=v.base+releasedDrift*mix*(1-pull);
   }
   else if(v.pitchMode==='smart-chord'){
     destination=v.base+drift*state.chordLife*($('lockChord').checked?.37:1.0); // central chord remains tuned; small independent oscillator wander returns after arrival
   }else{
     const gravityPull=clamp(state.gravity*(v.localGravity??1),0,1);
     destination=v.base*(1-gravityPull)+v.target*gravityPull+drift*(1-gravityPull*.85);
   }
   v.midi+=(destination-v.midi)*clamp(dt*(v.pitchMode==='shape-drift'?3.5+state.motion*2:.4+state.motion*1.4),0,1);
 }
 // Formation: hold the star-map geometry, then gradually give voices back to
 // the normal gravity and drift engine. A manual edit still detaches immediately.
 const formation=v.constellationLinked&&v.constellationId?constellationGroups.get(v.constellationId):null;
 let formationMix=0;
 if(formation){
  const age=Math.max(0,(t-formation.created)*.001);
  const hold=formation.holdSeconds??10;
  const handoff=hold<0?0:clamp((age-hold)/(formation.releaseSeconds||4),0,1);
  formationMix=hold<0?1:1-handoff*handoff*(3-2*handoff);
  if(formationMix<=.00001){v.constellationLinked=false;formationMix=0;}
  else if(!v.transition&&v.pitchMode==='free'&&!v.centerRetune){
   const unifiedPitch=.30*Math.sin(age*.22+formation.phase)+.13*Math.sin(age*.11+formation.phase*1.3);
   const localPitch=.055*Math.sin(age*.33+v.constellationNode*1.73);
   const anchoredPitch=clamp(v.constellationAnchorMidi+unifiedPitch+localPitch,minMidi,maxMidi);
   const targetMidi=v.midi*(1-formationMix)+anchoredPitch*formationMix;
   v.midi+=(targetMidi-v.midi)*clamp(dt*7.2,0,1);
  }
 }
 const panMovement=v.driftPath==='wander'?(.16*Math.sin(travel*.00031+v.phase)+.10*Math.sin(travel*.000071+v.phase2)):.23*Math.sin(travel*.00015+v.phase2);
 const sharedFloat=v.constellationId?Math.sin(t*.00019+v.constellationId*.17)*.055:0;
 // Let a Solo arrive under the pointer before introducing lateral drift.
 const arrival=v.spawnPrecisionAt==null?1:clamp((t-v.spawnPrecisionAt-550)/1200,0,1);
 const freePan=clamp(v.basePan+panMovement*v.driftDepth*precision*arrival+sharedFloat,-1,1);
 const linkedPan=formation?clamp(v.constellationAnchorPan+.043*Math.sin(t*.00022+formation.phase)+.016*Math.sin(t*.00012+formation.phase*2)+.006*Math.sin(t*.00034+v.constellationNode),-1,1):freePan;
 const panTarget=freePan*(1-formationMix)+linkedPan*formationMix;
 v.pan+=(panTarget-v.pan)*clamp(dt*1.2,0,1);
}
function updatePolyphonyHeadroom(dt){
 const active=state.voices.filter(v=>!v.dead&&!v.releaseAt).reduce((n,v)=>n+Math.min(1,Math.max(0,(state.audio.currentTime-v.createdAt)/Math.max(.05,v.attackDuration||.8))),0);
 // No gain change up to 5 voices; approximately -6 dB for 20 voices, -9 dB for 40.
 const desired=state.polyphony.enabled?Math.min(1,Math.pow(5/Math.max(5,active),.50)):1;
 state.polyphony.gain+=(desired-state.polyphony.gain)*Math.min(1,dt*2.7);
 const meter=document.getElementById('headroomValue');if(meter)meter.textContent=(20*Math.log10(Math.max(.0001,state.polyphony.gain))).toFixed(1)+' dB';
}
function liveAdsrEnvelope(v,now){
 const g=v.liveAdsr;if(!g)return 1;
 if(g.releasedAt!=null)return Math.max(0,g.releaseFrom*(1-(now-g.releasedAt)/g.release));
 const elapsed=Math.max(0,now-g.startedAt);
 if(elapsed<g.attack)return elapsed/Math.max(.005,g.attack);
 if(elapsed<g.attack+g.decay){const p=(elapsed-g.attack)/Math.max(.01,g.decay);return 1-(1-g.sustain)*p;}
 return g.sustain;
}
// An unchanged target continues its exponential ramp in Web Audio.
function sendLevel(send,value,now,seconds){
 if(!send||send.lastLevel===value)return;
 send.gain.setTargetAtTime(value,now,seconds);
 send.lastLevel=value;
}
// Identical pitch targets continue their existing glide, including during Freeze.
// Use this path for release tails as well so their last target stays current.
function schedulePitch(v,now){
 if(v.scheduledMidi!==v.midi){
  v.scheduledMidi=v.midi;
  v.scheduledHz=midiHz(clamp(v.midi,35,100));
  v.osc.frequency.setTargetAtTime(v.scheduledHz,now,.045);
  if(v.fmOsc)v.fmOsc.frequency.setTargetAtTime(v.scheduledHz*1.5,now,.075);
  if(v.subOsc)v.subOsc.frequency.setTargetAtTime(midiHz(clamp(v.midi-12,23,88)),now,.05);
 }
 return v.scheduledHz;
}
function soundVoice(v,dt,cloudVoices){if(v.dead)return;if(!state.polyphony.lastAt||performance.now()-state.polyphony.lastAt>14){updatePolyphonyHeadroom(dt);state.polyphony.lastAt=performance.now();}
 const now=state.audio.currentTime,t=performance.now();
 motionPitch(v,dt,t);
 const baseHz=schedulePitch(v,now);
 if(v.fmOsc){v.fmGain.gain.setTargetAtTime(baseHz*(.08+v.character*1.35)*(.85+.15*Math.sin(t*.0008+v.phase)),now,.12)}
 if(v.wave==='pwm'&&t>=v.pwmUpdateAt){v.pwmUpdateAt=t+185;v.osc.setPeriodicWave(periodicPulse(state.audio,clamp(.5+(.04+.40*v.character)*Math.sin(t*.0011*v.driftSpeed+v.phase),.05,.95)))}

 const edgeWet=state.edgeEchoOn?Math.pow(Math.abs(v.pan),1.45)*state.edgeEchoAmount:0;
 sendLevel(v.echoSend,edgeWet*.34*Math.cos((state.morphPresence||0)*(state.morph.mix??.5)*Math.PI/2),now,.16);
 const brightness=250*Math.pow(2,state.bright*5.2);
 // Bloom is a timbral macro only. The pitch controller and gravity keep full
 // ownership of tuning. Each voice's volume/filter reopen after its trigger.
 let bloomGain=1,bloomFilter=1;
 if(v.bloomAt!=null){
   const progress=clamp((now-v.bloomAt)/Math.max(.01,v.bloomDuration),0,1);
   // Quickly attenuate the outgoing note before the pitch move, then
   // reopen gradually on the arriving chord. No wet-return attenuation.
   const handoff=Math.max(.018,v.bloomHandoff||.018);
   const elapsed=Math.max(0,now-v.bloomAt);
   const duckProgress=clamp(elapsed/handoff,0,1);
   const reopening=clamp((elapsed-handoff)/Math.max(.015,v.bloomDuration-handoff),0,1);
   const easedReopen=reopening*reopening*(3-2*reopening);
   const duck=v.bloomDepth*(duckProgress<1?duckProgress:(1-easedReopen));
   bloomGain=1-duck;
   bloomFilter=1-.86*duck;
   if(progress>=1){v.bloomAt=null;v.bloomDepth=0;v.bloomHandoff=0;}
 }
 v.filter.frequency.setTargetAtTime(clamp(brightness*v.tone*bloomFilter*(1+(.05+v.character*.65)*Math.sin(t*.00015+v.phase)),100,15000),now,.035);
 const high=clamp((v.midi-60)/30,0,1),attack=clamp((now-v.createdAt)/Math.max(.005,v.attackDuration??state.envelope.attack),0,1);
 let articulation=1;
 if(v.triggerAt!=null){const elapsed=now-v.triggerAt;
   if(elapsed<state.envelope.gap)articulation=0;
   else articulation=clamp((elapsed-state.envelope.gap)/Math.max(.01,state.envelope.triggerAttack),0,1);
   if(elapsed>state.envelope.gap+state.envelope.triggerAttack)v.triggerAt=null;
 }
 const liveAmp=v.liveAdsr?liveAdsrEnvelope(v,now)*melodyGain:1;
 // History restores bloom back in without resetting the original 10s spawn attack.
 // This is a gate on top of the sound envelope, not another oscillator trigger.
 const historyGain=v.historyArrival?clamp((now-v.historyArrival.start)/v.historyArrival.duration,0,1):1;
 if(v.historyArrival&&historyGain>=1)v.historyArrival=null;
 const morphPresence=state.morphPresence||0;
 v.visualEnvelope=attack*articulation*bloomGain*liveAmp*historyGain;
 // Proximity Grain: separate dry gain and dedicated wet send, allowing a true
 // sonic handoff to the grain cloud without rebuilding the oscillator.
 const level=.072*v.level*(1-.45*high)*attack*articulation*bloomGain*liveAmp*state.polyphony.gain*historyGain;
 if(!v.releaseAt)v.gain.gain.setTargetAtTime(level,now,v.liveAdsr&&now-v.liveAdsr.startedAt<Math.max(.06,v.liveAdsr.attack+.025)? .003 : .045);
 if(v.subGain)v.subGain.gain.setTargetAtTime(level*state.fx.subAmount*.65,now,v.liveAdsr&&now-v.liveAdsr.startedAt<Math.max(.06,v.liveAdsr.attack+.025)? .006 : .12);
 // Local proximity influence, with a smoothing clock per voice. All voices can respond,
 // including overlapping constellations or scenes imported from the old A/B format.
 const m=state.morph;
 const morphX=state.proximityLive?.x??m.x, morphY=state.proximityLive?.y??m.y;
 const dx=clamp((v.pan+1)/2,0,1)-clamp(morphX,0,1);
 const dy=clamp((maxMidi-v.midi)/(maxMidi-minMidi),0,1)-(1-clamp(morphY,0,1));
 // Circle in visual-pixel space, normalized to the shorter XY dimension.
 const aspect=sky.width/Math.max(1,sky.height);
 const distance=Math.hypot(dx*aspect,dy);
 const radius=.07+clamp(m.radius??.36,0,1)*.86;
 const u=clamp(distance/radius,0,1);
 const proximity=(1-u*u)*(1-u*u); // zero at the radius, no hard boundary
 const desired=clamp(proximity*Math.pow(Math.max(0,m.strength??.75),.57)*morphPresence,0,1);
 const decay=Math.min(.09,Math.max(.015,dt||.032));
 v.proxInfluence=(v.proxInfluence||0)+(desired-(v.proxInfluence||0))*(1-Math.exp(-decay/.20));
 const influence=v.proxInfluence;
 // Outside the orb, live dry voices recede; nearby voices feed a shared
 // granular texture. Every movement is smoothed in the audio graph.
 const wetness=clamp(morphY,0,1);
 const field=clamp(morphPresence*Math.pow(Math.max(0,m.strength??.75),.57),0,1);
 // The MIX fader only starts noticeably reducing the original voice above 50%.
 // Outside the field, silence can be stronger; fade over ~.6 s, including enable/disable.
 const mix=clamp(m.mix??.5,0,1),activeMix=clamp(morphPresence*mix,0,1);
 // Equal-power global crossfade: at 0 dry only, at .5 both, at 1 cloud only.
 // Normal FX sends remain independent; existing echoes are allowed to decay.
 const dryOut=Math.cos(activeMix*Math.PI/2);
 sendLevel(v.dryGate,dryOut,now,.36);
 // Individual proximity controls which voices enter the shared grain cloud.
 // Normalize source contributions for dense constellations, preventing a loud pile-up.
 const sendTrim=.29/Math.sqrt(Math.max(1,cloudVoices/4));
 if(influence>0&&!v.proximitySend)connectProximity(v);
 sendLevel(v.proximitySend,influence*sendTrim,now,.18);
 // Small temporary stereo push; never changes base pan, pitch or constellation geometry.
 const push=clamp(dx*influence*.075,-.035,.035);
 v.panner.pan.setTargetAtTime(clamp(v.pan+push,-1,1),now,.11);
 // Existing FX stay available; high orbit increases three layers sequentially.
 const rise=(from,to)=>{const a=clamp((wetness-from)/(to-from),0,1);return a*a*(3-2*a)};
 sendLevel(v.shimmerSend,(state.fx.shimmer?state.fx.shimmerAmount:0)*v.shimmer*.72*dryOut*(1+influence*1.35*rise(.34,.75)),now,.18);
 sendLevel(v.grainSend,(state.fx.grain?state.fx.grainAmount:0)*v.grain*.72*dryOut*(1+influence*1.05*rise(.65,1)),now,.18);
 sendLevel(v.reverbSend,state.fx.reverbAmount*dryOut*(.60+(1-Math.abs(v.pan))*.20)*(1+influence*1.6*rise(.10,.51)),now,.18);
 // FX + Color uses mild filter movement, never changes pitch/gravity.
 if(m.mode==='color'&&influence>.001){
  const hue=1+influence*(.12+.27*rise(.25,.85))*Math.sin(now*.47+v.phase*.7);
  v.filter.frequency.setTargetAtTime(clamp(brightness*v.tone*bloomFilter*(1+(.05+v.character*.65)*Math.sin(t*.00015+v.phase))*hue,100,15000),now,.10);
 }
}
function releaseVoice(v){if(v.dead||v.releaseAt)return;const now=state.audio.currentTime;v.releaseAt=now;v.releaseDuration=state.release;v.releaseLevel=v.visualEnvelope??1;v.gain.gain.cancelScheduledValues(now);v.gain.gain.setTargetAtTime(0,now,Math.max(.15,state.release/5));const duration=state.release;v.osc.stop(now+duration+1);if(v.fmOsc)v.fmOsc.stop(now+duration+1);if(v.subOsc){v.subGain.gain.setTargetAtTime(0,now,Math.max(.15,state.release/5));v.subOsc.stop(now+duration+1)}v.osc.onended=()=>{v.dead=true;state.selected.delete(v.id);state.voices=state.voices.filter(x=>x!==v);if(!state.voices.some(x=>x.group===v.group)){constellationGroups.delete(v.group);morphGroupByCluster.delete(v.group)}updateCount()}}
function releaseSelected(){state.voices.filter(v=>state.selected.has(v.id)).forEach(releaseVoice);state.selected.clear();updateCount()}
function releaseSelectedClusters(){
 const groups=new Set(state.voices.filter(v=>state.selected.has(v.id)&&!v.dead&&!v.releaseAt).map(v=>v.group));
 if(!groups.size){setStatus('Select a voice in a cluster first · Shift-click or Cmd-drag');return}
 const chosen=state.voices.filter(v=>groups.has(v.group)&&!v.dead&&!v.releaseAt);
 chosen.forEach(releaseVoice);state.selected.clear();updateCount();
 setStatus('Released '+groups.size+' cluster'+(groups.size!==1?'s':'')+' · '+chosen.length+' voices');
}
function releaseAll(){phraseBank.stop();state.voices.forEach(releaseVoice);state.selected.clear();updateCount();updateKeyboardStatus()}
function updateCount(){const live=state.voices.filter(v=>!v.dead&&!v.releaseAt).length;
 const fading=state.voices.length-live;
 $('voiceCount').textContent=live+'/'+activeVoiceLimit()+' voices'+(fading?' · '+fading+' fading':'');const selectionEl=$('xySelectionStatus'),moodEl=$('gravityMood');if(selectionEl&&moodEl){const selected=state.selected.size>0;selectionEl.hidden=!selected;moodEl.hidden=selected;if(selected)selectionEl.textContent=state.selected.size+' selected · drag or release';}if($('voiceInspector'))updateWorkstation()}
function spawnCluster(){startAudio();const total=Number($('count').value);const center=60+Math.random()*12,px=(Math.random()-.5)*.8,group=state.nextId;for(let i=0;i<total;i++){voice(clamp(center+(Math.random()-.5)*17,minMidi,maxMidi),clamp(px+(Math.random()-.5)*.65,-1,1),group)}if(state.keyboard.enabled)captureShape(false);setStatus('Cluster spawned · '+total+' voices')}
// The mouse click sets the precise cluster centre; the individual voices
// are created around it in pitch (Y) and pan (X), while preserving wave and FX defaults.
// Geometric constellations: coordinates and line topology are presentation templates,
// not astronomical measurements. Every point uses the normal voice() audio engine.
const constellationTemplates=[
 {name:'Orion',points:[[.31,.10],[.69,.13],[.38,.42],[.50,.46],[.61,.48],[.29,.81],[.72,.84],[.50,.67]],edges:[[0,2],[1,4],[2,3],[3,4],[2,5],[4,6],[3,7]]},
 {name:'Ursa Major',points:[[.08,.72],[.24,.57],[.40,.41],[.57,.48],[.76,.36],[.90,.57],[.69,.73]],edges:[[0,1],[1,2],[2,3],[3,4],[4,5],[5,6],[6,3]]},
 {name:'Cassiopeia',points:[[.06,.23],[.28,.72],[.49,.33],[.71,.69],[.94,.18]],edges:[[0,1],[1,2],[2,3],[3,4]]},
 {name:'Cygnus',points:[[.49,.06],[.50,.29],[.51,.56],[.51,.93],[.14,.47],[.88,.45]],edges:[[0,1],[1,2],[2,3],[4,2],[2,5]]},
 {name:'Lyra',points:[[.15,.12],[.36,.34],[.72,.31],[.82,.77],[.37,.84]],edges:[[0,1],[1,2],[2,3],[3,4],[4,1]]},
 {name:'Aries',points:[[.11,.75],[.40,.50],[.66,.25],[.85,.30]],edges:[[0,1],[1,2],[2,3]]},
 {name:'Taurus',points:[[.07,.20],[.38,.43],[.70,.13],[.55,.59],[.28,.88],[.85,.82],[.50,.39]],edges:[[0,1],[1,2],[1,3],[3,4],[3,5],[1,6]]},
 {name:'Gemini',points:[[.25,.13],[.68,.17],[.24,.35],[.66,.43],[.14,.70],[.34,.92],[.59,.70],[.87,.91]],edges:[[0,2],[2,4],[2,5],[1,3],[3,6],[3,7],[2,3]]},
 {name:'Cancer',points:[[.16,.83],[.39,.58],[.62,.39],[.80,.12],[.69,.84]],edges:[[0,1],[1,2],[2,3],[2,4]]},
 {name:'Leo',points:[[.17,.73],[.32,.48],[.26,.24],[.49,.10],[.62,.35],[.87,.49],[.76,.83],[.44,.85]],edges:[[0,1],[1,2],[2,3],[3,4],[4,1],[4,5],[5,6],[6,7],[7,1]]},
 {name:'Virgo',points:[[.10,.44],[.28,.36],[.45,.53],[.58,.27],[.78,.10],[.67,.66],[.91,.86],[.48,.88],[.22,.77]],edges:[[0,1],[1,2],[2,3],[3,4],[3,5],[5,6],[5,7],[7,8],[8,2]]},
 {name:'Libra',points:[[.20,.20],[.79,.23],[.49,.49],[.27,.85],[.80,.85]],edges:[[0,1],[0,2],[1,2],[2,3],[2,4]]},
 {name:'Scorpius',points:[[.12,.13],[.23,.25],[.37,.30],[.49,.46],[.60,.63],[.74,.81],[.89,.63],[.83,.43]],edges:[[0,1],[1,2],[2,3],[3,4],[4,5],[5,6],[6,7]]},
 {name:'Sagittarius',points:[[.13,.32],[.39,.21],[.64,.33],[.80,.15],[.86,.50],[.66,.51],[.56,.80],[.31,.72],[.19,.88]],edges:[[0,1],[1,2],[2,3],[3,4],[4,5],[5,6],[6,7],[7,1],[1,5],[7,8],[0,7]]},
 {name:'Capricornus',points:[[.08,.30],[.32,.41],[.53,.61],[.78,.79],[.93,.36],[.66,.18],[.43,.30]],edges:[[0,1],[1,2],[2,3],[3,4],[4,5],[5,6],[6,0]]},
 {name:'Aquarius',points:[[.12,.28],[.28,.38],[.44,.25],[.57,.41],[.76,.36],[.90,.62],[.68,.79],[.48,.67],[.30,.84]],edges:[[0,1],[1,2],[2,3],[3,4],[4,5],[5,6],[6,7],[7,8],[3,7]]},
 {name:'Pisces',points:[[.12,.32],[.24,.16],[.40,.31],[.28,.51],[.60,.56],[.79,.35],[.93,.53],[.83,.78],[.66,.75]],edges:[[0,1],[1,2],[2,3],[3,0],[3,4],[4,5],[5,6],[6,7],[7,8],[8,5]]},
 {name:'Draco',points:[[.12,.18],[.29,.10],[.39,.26],[.26,.42],[.43,.60],[.65,.53],[.78,.71],[.89,.57],[.84,.85],[.62,.88]],edges:[[0,1],[1,2],[2,3],[3,4],[4,5],[5,6],[6,7],[7,8],[8,9]]}
]
// Append seasonal formations so indices in existing projects remain stable.
constellationTemplates.push(
 {name:'Christmas Tree',points:[[.50,.03],[.30,.32],[.41,.32],[.20,.57],[.34,.57],[.09,.82],[.43,.82],[.43,.96],[.57,.96],[.57,.82],[.91,.82],[.66,.57],[.80,.57],[.59,.32],[.70,.32]],edges:[[0,1],[1,2],[2,3],[3,4],[4,5],[5,6],[6,7],[7,8],[8,9],[9,10],[10,11],[11,12],[12,13],[13,14],[14,0],[6,9],[2,13],[4,11]]},
 {name:'Reindeer',points:[[.07,.42],[.22,.55],[.54,.55],[.68,.29],[.85,.29],[.94,.39],[.76,.44],[.65,.72],[.80,.92],[.54,.70],[.37,.70],[.19,.94],[.25,.67],[.55,.14],[.53,.03],[.68,.08],[.84,.06]],edges:[[0,1],[1,2],[2,3],[3,4],[4,5],[5,6],[6,7],[7,8],[7,9],[9,10],[10,11],[10,12],[12,1],[3,13],[13,14],[13,15],[4,16]]},
 {name:'3D Present',points:[[.12,.34],[.49,.18],[.88,.34],[.51,.52],[.12,.75],[.51,.95],[.88,.75],[.30,.43],[.30,.84],[.70,.43],[.70,.85],[.49,.35],[.32,.08],[.67,.08]],edges:[[0,1],[1,2],[2,3],[3,0],[0,4],[4,5],[5,6],[6,2],[3,5],[7,8],[9,10],[7,11],[9,11],[11,12],[12,1],[1,13],[13,11]]}
);
const constellationGroups=new Map();const morphGroupByCluster=new Map();let constellationIndex=4;
function chosenConstellation(){return constellationTemplates[constellationIndex]}
function shapeSvg(shape){
 const coords=shape.points.map(([x,y])=>[6+x*52,4+y*29]);
 return '<svg viewBox="0 0 64 37" aria-hidden="true">'+shape.edges.map(([a,b])=>'<path d="M'+coords[a].join(' ')+' L'+coords[b].join(' ')+'" stroke="#8edbd1" stroke-width="1" opacity=".8" fill="none"/>').join('')+coords.map(([x,y])=>'<circle cx="'+x+'" cy="'+y+'" r="1.7" fill="#c0f9ee"/>').join('')+'</svg>';
}
function chooseConstellationShape(index){
 constellationIndex=(index+constellationTemplates.length)%constellationTemplates.length;
 const shape=chosenConstellation();$('constellationCurrent').textContent=shape.name;
 document.querySelectorAll('[data-constellation-index]').forEach(b=>b.classList.toggle('active',Number(b.dataset.constellationIndex)===constellationIndex));
}
function renderConstellationPicker(node){if(!node)return;node.replaceChildren();const fragment=document.createDocumentFragment();constellationTemplates.forEach((shape,i)=>{const b=document.createElement('button');b.type='button';b.dataset.constellationIndex=i;b.innerHTML=shapeSvg(shape)+'<span>'+shape.name+'</span>';b.title='Place '+shape.name+' · '+shape.points.length+' stars';b.addEventListener('click',()=>{chooseConstellationShape(i);setXYTool('spawn');setSpawnMode('constellation')});fragment.append(b)});node.append(fragment);chooseConstellationShape(constellationIndex)}
let spawnPreview={p:null,angle:0,scale:1,alpha:0,gesture:null,cluster:null,solo:null,readyAt:0,offset:null};
function previewReady(){return document.body.classList.contains('constil-started')&&!document.body.classList.contains('constil-first-reveal')}
function previewOffsets(mode){
 const spread=state.spawnSpread, a=spawnPreview.angle, scale=spawnPreview.scale, c=Math.cos(a),sn=Math.sin(a);
 let points;
 if(mode==='constellation')points=chosenConstellation().points.map(([x,y])=>[(x-.5)*(.13+spread*.42)*2,(.5-y)*(4.5+spread*10)*2]);
 else if(mode==='cluster'){
 const n=Math.max(1,Number($('count').value)||4);
 if(!spawnPreview.cluster||spawnPreview.cluster.length!==n)spawnPreview.cluster=Array.from({length:n},(_,i)=>[Math.random(),Math.random()]);
 points=spawnPreview.cluster.map(([r,q],i)=>[(i%2===0?1:-1)*(.18+.82*r)*spread*.46,(n===1?0:(i-(n-1)/2)/Math.max(1,(n-1)/2))*(.15+spread*12)+(q-.5)*spread*2.7]);
 }else{
  return [[0,0]];
 }
 const px=Math.max(1,sky.width-60)/2,py=Math.max(1,sky.height-50)/60;
 return points.map(([pan,midi])=>[(pan*px*c+midi*py*sn)*scale/px,(midi*py*c-pan*px*sn)*scale/py]);
}
function placementPoints(p,mode){
 const count=availableVoiceSlots();
 return previewOffsets(mode).slice(0,count).map(([dx,dy])=>({
  pan:clamp(xPan(p.x)+dx,-1,1),pitch:clamp(yMidi(p.y)+dy,minMidi,maxMidi)
 }));
}
let firstFormation=true,arrivalCue=null;
let stellarTime=0;
const stillSky=matchMedia('(prefers-reduced-motion: reduce)');
let cursorPoint=null,lastPointer=null;
const fieldWake=Array.from({length:72},()=>({end:0}));
let wakeIndex=0,wakeUntil=0;
sky.addEventListener('pointermove',e=>{
 if(!e.isPrimary||document.hidden)return;
 const r=sky.getBoundingClientRect(),t=performance.now();
 const q={x:(e.clientX-r.left)*sky.width/r.width,y:(e.clientY-r.top)*sky.height/r.height,t};
 if(e.pointerType!=='touch')cursorPoint=q;
 const p=lastPointer;lastPointer=q;
 if(!p||t-p.t>110||stillSky.matches||!previewReady())return;
 const dx=q.x-p.x,dy=q.y-p.y,d=Math.hypot(dx,dy);
 if(d<1)return;
 const speed=Math.min(2,d/Math.max(8,t-p.t)),n=visualDetail.on?Math.min(5,Math.ceil(d/6)):1;
 const mode=state.xyTool;
 for(let i=0;i<n;i++){
  const a=i/n,life=125+speed*155;
  Object.assign(fieldWake[wakeIndex++%fieldWake.length],{x:p.x+dx*a,y:p.y+dy*a,
   vx:dx/d,vy:dy/d,speed,life,end:t+life,twist:Math.random()-.5,mode});
  wakeUntil=Math.max(wakeUntil,t+life);
 }
});
function clearPointer(){cursorPoint=lastPointer=null}
sky.addEventListener('pointerleave',clearPointer);
sky.addEventListener('pointercancel',clearPointer);
sky.addEventListener('pointerup',e=>{if(e.pointerType==='touch')clearPointer()});
document.addEventListener('living:view',clearPointer);
function drawWake(t){
 if(t>wakeUntil||stillSky.matches||document.hidden)return;
 cx.save();
 for(const q of fieldWake){
  if(q.end<=t)continue;
  const f=(q.end-t)/q.life,u=1-f,drift=q.speed*15*u*(1+f),bend=q.twist*(6+12*q.speed)*Math.sin(u*3.4);
  cx.globalAlpha=f*f*(q.mode==='select'?.3:.68);
  cx.fillStyle=q.mode==='delete'?'#ff9688':q.twist>0?'#abf8df':'#8abeea';
  cx.fillRect(q.x+q.vx*drift-q.vy*bend,q.y+q.vy*drift+q.vx*bend,1.6,1.6);
 }
 cx.restore();
}
function previewLabel(p,pts,width){
 const xs=pts.map(q=>q[0]),ys=pts.map(q=>q[1]);
 const left=Math.min(p.x-15,...xs),right=Math.max(p.x+15,...xs);
 const top=Math.min(p.y-15,...ys),bottom=Math.max(p.y+15,...ys);
 const x=clamp(p.x-width/2,8,sky.width-width-8),y=clamp(p.y+4,18,sky.height-10);
 if(top>=40)return [x,top-18];
 if(bottom<sky.height-36)return [x,bottom+26];
 if(right+width+28<sky.width)return [right+18,y];
 if(left>width+28)return [left-width-18,y];
 return [x,p.y>sky.height/2?18:sky.height-10];
}
function orbitalCursor(x,y,mode,t){
 const select=mode==='select',single=mode==='one',radius=select?12:single?15:23;
 const angle=stillSky.matches?0:t*.0015;
 cx.save();cx.translate(x,y);cx.strokeStyle=select?'#ffde9a':'#a2e7d8';cx.lineWidth=1;
 for(let i=0;i<(mode==='cluster'?3:1);i++){
  cx.rotate(i*2.09);cx.beginPath();cx.ellipse(0,0,radius,mode==='cluster'?10:radius,-.45,angle,angle+Math.PI*1.52);cx.stroke();
 }
 if(!select){
  cx.fillStyle='#beffee';
  for(let i=0;i<6;i++){const a=angle-.17*i;cx.globalAlpha*=.78;cx.beginPath();cx.arc(radius*Math.cos(a),radius*Math.sin(a),2-i*.23,0,Math.PI*2);cx.fill()}
 }else{cx.beginPath();cx.moveTo(-4,0);cx.lineTo(4,0);cx.moveTo(0,-4);cx.lineTo(0,4);cx.stroke()}
 cx.restore();
}
function drawSpawnPreview(t,dt){
 drawWake(t);
 if(cursorPoint&&state.xyTool==='delete'){
  const {x,y}=cursorPoint;cx.save();cx.strokeStyle='#ffae99';cx.beginPath();
  cx.moveTo(x-6,y-6);cx.lineTo(x+6,y+6);cx.moveTo(x+6,y-6);cx.lineTo(x-6,y+6);cx.stroke();cx.restore();
 }
 const ready=previewReady();if(!ready)spawnPreview.readyAt=0;else if(!spawnPreview.readyAt)spawnPreview.readyAt=t;
 const mode=state.spawnMode;
 if(ready&&state.xyTool==='select'&&cursorPoint&&!state.marquee)orbitalCursor(cursorPoint.x,cursorPoint.y,'select',t);
 const guide=firstFormation&&!state.voices.length&&mode==='constellation'&&document.body.classList.contains('living-preview');
 const p=spawnPreview.p||(guide?{x:sky.width/2,y:sky.height/2}:null);
 const show=ready&&t-spawnPreview.readyAt>150&&p&&state.xyTool==='spawn'&&!state.drag&&!state.marquee&&!hit(p);
 spawnPreview.alpha+=(Number(!!show)-spawnPreview.alpha)*(1-Math.exp(-dt*9));
 if(!p||spawnPreview.alpha<.005)return;
 const pts=placementPoints(p,mode).map(({pan,pitch})=>[panX(pan),midiY(pitch)]);
 const still=matchMedia('(prefers-reduced-motion: reduce)').matches,wave=still?0:Math.sin(t*.0018);
 cx.save();cx.globalAlpha=spawnPreview.alpha*.65;cx.strokeStyle='#a5d9cd';cx.fillStyle='#c1e9df';cx.lineWidth=1;
 if(mode!=='constellation')orbitalCursor(p.x,p.y,mode,t);
 else{
  const edges=chosenConstellation().edges;
  const links=edges.length?edges:pts.slice(1).map((_,i)=>[i,i+1]);
  let phase=0;
  for(const [a,b] of links){
   if(!pts[a]||!pts[b])continue;
   const [x,y]=pts[a],[X,Y]=pts[b],u=(t*.00027+phase++*.382)%1;
   cx.beginPath();cx.moveTo(x,y);cx.lineTo(X,Y);cx.stroke();
   if(still||!visualDetail.on)continue;
   cx.save();cx.globalAlpha*=Math.sin(Math.PI*u);
   cx.beginPath();cx.arc(x+(X-x)*u,y+(Y-y)*u,1.8,0,Math.PI*2);cx.fill();cx.restore();
  }
 }
 for(const [x,y] of pts){cx.beginPath();cx.arc(x,y,3+.4*wave,0,Math.PI*2);cx.fill();cx.beginPath();cx.arc(x,y,8+wave*1.5,0,Math.PI*2);cx.stroke()}
 const name=mode==='one'?'Solo':mode==='cluster'?'Cluster':chosenConstellation().name;
 const pan=Math.round(xPan(p.x)*100);
 const note=Math.round(yMidi(p.y)),pitch=['C','C♯','D','E♭','E','F','F♯','G','A♭','A','B♭','B'][note%12]+(Math.floor(note/12)-1);
 const adjusting=mode==='one'&&spawnPreview.gesture&&performance.now()-spawnPreview.gesture.start>=220;
 const text=guide&&!spawnPreview.p?'Place '+name+' anywhere':adjusting?'Attack '+state.envelope.attack.toFixed(2)+' s · Drag vertically':pts.length?name+' · '+pts.length+'  /  '+pitch+' · '+(Math.abs(pan)<2?'Centre':Math.abs(pan)+(pan<0?' L':' R')):'Voice limit';
 cx.save();cx.globalAlpha=spawnPreview.alpha*.26;cx.setLineDash([2,5]);
 cx.beginPath();cx.moveTo(6,p.y);cx.lineTo(p.x,p.y);cx.lineTo(p.x,sky.height-6);cx.stroke();cx.restore();
 cx.globalAlpha=spawnPreview.alpha*(.84+.10*wave);cx.font='500 12px system-ui';
 const pos=previewLabel(p,pts,cx.measureText(text).width);
 cx.textAlign='left';cx.fillText(text,...pos,sky.width-16);
 cx.restore();
}
function spawnConstellation(p){
 const template=chosenConstellation();const centerPitch=yMidi(p.y),centerPan=xPan(p.x),group=state.nextId;
 const points=placementPoints(p,'constellation');
 if(!points.length){window.__voiceLimitNotice166?.(activeVoiceLimit());return}
 const holdSeconds=formationHoldSeconds;
 const created=[];constellationGroups.set(group,{kind:'constellation',name:template.name,ids:[],edges:template.edges.map(pair=>pair.slice()),created:performance.now(),centerMidi:centerPitch,centerPan:centerPan,holdSeconds,releaseSeconds:4,phase:Math.random()*6.283});
 for(const {pan,pitch:midi} of points){
  const v=voice(midi,pan,group);
  if(v){v.constellationId=group;v.constellationNode=created.length;v.constellationLinked=true;v.constellationAnchorMidi=midi;v.constellationAnchorPan=pan;v.driftDepth=.24;v.driftSpeed=.65;created.push(v);constellationGroups.get(group).ids.push(v.id)}
 }
 if(!created.length)constellationGroups.delete(group);
 state.selected.clear();created.forEach(v=>state.selected.add(v.id));
 state.ripples.push({x:p.x,y:p.y,t:performance.now(),attackDuration:state.envelope.attack});
 if(state.keyboard.enabled&&created.length)captureShape(false);
 updateCount();setStatus(template.name+' · '+created.length+' stars');return created.length;
}
renderConstellationPicker($('constellationShapes'));
$('clickConstellation').addEventListener('click',()=>{setXYTool('spawn');if(state.spawnMode==='constellation'){$('constellationChooser').hidden=!$('constellationChooser').hidden;}else{setSpawnMode('constellation');$('constellationChooser').hidden=false;}});
$('clickConstellation').addEventListener('wheel',e=>{e.preventDefault();e.stopPropagation();setXYTool('spawn');chooseConstellationShape(constellationIndex+(e.deltaY>0?1:-1));setSpawnMode('constellation')},{passive:false});
function spawnAtPoint(p, single=false){
 if(!single&&state.spawnMode==='constellation'){if(spawnConstellation(p)){
   if(firstFormation){
    firstFormation=false;
    arrivalCue={ids:new Set(state.selected),start:performance.now(),still:matchMedia('(prefers-reduced-motion: reduce)').matches};
   }
   setXYTool('select');
  }
  return;}
 const cluster=!single&&state.spawnMode==='cluster',spread=state.spawnSpread;
 const points=placementPoints(p,cluster?'cluster':'one');
 if(!points.length){window.__voiceLimitNotice166?.(activeVoiceLimit());return}
 const group=state.nextId,created=[];
 if(cluster)constellationGroups.set(group,{kind:'cluster',ids:[],edges:[]});
 spawnPreview.cluster=null;spawnPreview.solo=null;
 for(const {pitch,pan} of points){
   const v=voice(pitch,pan,group);
   if(v){if(!cluster){v.spawnInitialSpread=spread;v.spawnPrecisionAt=performance.now();}created.push(v);if(cluster)constellationGroups.get(group).ids.push(v.id)}
 }
 state.selected.clear();created.forEach(v=>state.selected.add(v.id));
 state.ripples.push({x:p.x,y:p.y,t:performance.now(),attackDuration:state.envelope.attack});
 if(state.keyboard.enabled&&created.length)captureShape(false);
 updateCount();
 // Spawn feedback is already shown through the constellation, selection and live voice count.
 $('status').textContent='';
}
function setSpawnMode(mode){
 state.spawnMode=mode;
 // A shape menu is relevant only while placing constellations.
 if(mode!=='constellation'){
  const formPicker=$('constellationChooser'),xyPicker=$('xyConstellationPicker');
  if(formPicker)formPicker.hidden=true;
  if(xyPicker)xyPicker.hidden=true;
 }
 for(const [id,active] of [['clickOne',mode==='one'],['clickCluster',mode==='cluster'],['clickConstellation',mode==='constellation']]){
  const b=$(id);b.classList.toggle('active',active);b.setAttribute('aria-pressed',String(active));
 }
 $('clickModeHelp').textContent=mode==='one'?'Single voice':mode==='constellation'?chosenConstellation().name+' · '+formationHoldLabel():'Cluster';
 updateClusterCountUI();
}
// Formation hold is shared by the FORM and XY constellation controls.
// Value 1..30 is seconds; -1 is the final (31st) step: until edited.
let formationHoldSeconds=10;
const formationHoldDial=$('constellationHold');
const holdDials=[formationHoldDial];
let editingHoldDial=null;
function formationHoldLabel(){return formationHoldSeconds<0?'∞ Until edited':formationHoldSeconds+' s';}
function clampFormationHold(value){
 const n=Number(value);
 if(!Number.isFinite(n))return formationHoldSeconds;
 if(n<0||n>30)return -1;
 return Math.max(1,Math.min(30,Math.round(n)));
}
function setFormationHold(seconds){
 formationHoldSeconds=clampFormationHold(seconds);
 holdDials.forEach(dial=>{
  if(!dial)return;
  if(dial!==editingHoldDial)dial.value=formationHoldLabel();
  dial.dataset.seconds=String(formationHoldSeconds);
  dial.setAttribute('aria-valuenow',String(formationHoldSeconds<0?31:formationHoldSeconds));
  dial.setAttribute('aria-valuetext',formationHoldSeconds<0?'Until edited':formationHoldSeconds+' seconds');
 });
 if(state.spawnMode==='constellation')$('clickModeHelp').textContent=chosenConstellation().name+' · '+formationHoldLabel();
 formationHoldDial.dispatchEvent(new Event('formation-hold-change'));
}
function adjustFormationHold(step){
 const current=formationHoldSeconds<0?31:formationHoldSeconds;
 const next=Math.max(1,Math.min(31,current+step));
 setFormationHold(next===31?-1:next);
}
function editFormationHold(dial){
 if(!dial)return;
 if(editingHoldDial&&editingHoldDial!==dial)finishHoldEdit(editingHoldDial,true);
 editingHoldDial=dial;
 dial.readOnly=false;
 dial.inputMode='numeric';
 dial.classList.add('hold-typing');
 dial.value=formationHoldSeconds<0?'∞':String(formationHoldSeconds);
 dial.focus();dial.select();
}
function finishHoldEdit(dial,commit=true){
 if(editingHoldDial!==dial)return;
 if(commit){
  const raw=dial.value.trim().toLowerCase();
  if(raw==='∞'||raw==='inf'||raw==='infinity'||raw==='until edited'||raw==='hold')setFormationHold(-1);
  else{const num=Number(raw.replace(/\s*(s|sec|seconds?)\s*$/,''));if(raw&&Number.isFinite(num))setFormationHold(num);}
 }
 editingHoldDial=null;
 dial.readOnly=true;
 dial.inputMode='none';
 dial.classList.remove('hold-typing');
 setFormationHold(formationHoldSeconds);
}
function installHoldControl(dial,editButton){
 if(!dial)return;
 let dragging=null;
 dial.addEventListener('wheel',e=>{
  if(editingHoldDial===dial)return;
  e.preventDefault();e.stopPropagation();
  adjustFormationHold(e.deltaY<0?1:-1);
 },{passive:false});
 dial.addEventListener('pointerdown',e=>{
  if(e.button!==0||editingHoldDial===dial)return;
  dragging={id:e.pointerId,startY:e.clientY,start:formationHoldSeconds<0?31:formationHoldSeconds,moved:false};
  dial.setPointerCapture(e.pointerId);
  e.preventDefault();
 });
 dial.addEventListener('pointermove',e=>{
  if(!dragging||dragging.id!==e.pointerId)return;
  const delta=dragging.startY-e.clientY;
  if(Math.abs(delta)>3)dragging.moved=true;
  if(!dragging.moved)return;
  const raw=Math.max(1,Math.min(31,dragging.start+Math.round(delta/12)));
  setFormationHold(raw===31?-1:raw);
 });
 const endDrag=e=>{
  if(!dragging||dragging.id!==e.pointerId)return;
  dragging=null;
  if(dial.hasPointerCapture(e.pointerId))dial.releasePointerCapture(e.pointerId);
 };
 dial.addEventListener('pointerup',endDrag);
 dial.addEventListener('pointercancel',endDrag);
 dial.addEventListener('keydown',e=>{
  if(editingHoldDial===dial){
   if(e.key==='Enter'){finishHoldEdit(dial,true);e.preventDefault();}
   if(e.key==='Escape'){finishHoldEdit(dial,false);e.preventDefault();}
   e.stopPropagation();return;
  }
  if(e.key==='ArrowUp'||e.key==='ArrowRight'){adjustFormationHold(1);e.preventDefault();}
  if(e.key==='ArrowDown'||e.key==='ArrowLeft'){adjustFormationHold(-1);e.preventDefault();}
  if(e.key==='Home'){setFormationHold(1);e.preventDefault();}
  if(e.key==='End'){setFormationHold(-1);e.preventDefault();}
  if(e.key==='Enter'){editFormationHold(dial);e.preventDefault();}
 });
 dial.addEventListener('dblclick',e=>{editFormationHold(dial);e.preventDefault();});
 dial.addEventListener('blur',()=>{if(editingHoldDial===dial)finishHoldEdit(dial,true)});
 editButton?.addEventListener('click',()=>editFormationHold(dial));
}
installHoldControl(formationHoldDial,$('constellationHoldEdit'));
formationHoldDial.addEventListener('set-formation-hold',e=>setFormationHold(e.detail));
formationHoldDial.addEventListener('type-formation-hold',e=>{const raw=String(e.detail||'').trim().toLowerCase();if(['∞','inf','infinity','until edited','hold'].includes(raw))setFormationHold(-1);else{const n=Number(raw.replace(/\s*(s|sec|seconds?)\s*$/,''));if(raw&&Number.isFinite(n))setFormationHold(n);}});

setFormationHold(10);
setSpawnMode('constellation'); // Startup mode: preserve default constellation formation.
$('constellationChooser').hidden=true; // Open on demand from the named shape control.
function updateClusterCountUI(){
 const count=Number($('count').value)||5;
 const button=$('clickCluster');
 $('clusterCountValue').textContent=count;
 $('clusterCountFill').style.width=(count/16*100)+'%';
 button.setAttribute('aria-label','Cluster mode, '+count+' voices. Click to select; while active drag vertically to adjust count.');
 button.title='Click to select Cluster · drag UP for more voices, DOWN for fewer ('+count+')';
}
function changeClusterCount(delta){
 if(state.spawnMode!=='cluster')return;
 setXYTool('spawn');
 const next=Math.max(1,Math.min(16,(Number($('count').value)||5)+delta));
 $('count').value=String(next);updateClusterCountUI();
}
let countDrag=null;
let suppressClusterClick=false;
const clusterCountButton=$('clickCluster');
clusterCountButton.addEventListener('pointerdown',e=>{
 if(e.button!==0||state.spawnMode!=='cluster')return;
 setXYTool('spawn');
 countDrag={id:e.pointerId,y:e.clientY,start:Number($('count').value)||5,moved:false};
 clusterCountButton.setPointerCapture(e.pointerId);
});
clusterCountButton.addEventListener('pointermove',e=>{
 if(!countDrag||countDrag.id!==e.pointerId||state.spawnMode!=='cluster')return;
 const delta=countDrag.y-e.clientY;
 if(Math.abs(delta)>4)countDrag.moved=true;
 if(!countDrag.moved)return;
 e.preventDefault();
 const next=Math.max(1,Math.min(16,countDrag.start+Math.round(delta/11)));
 if(next!==Number($('count').value)){$('count').value=String(next);updateClusterCountUI();}
});
function endCountDrag(e){
 if(!countDrag||countDrag.id!==e.pointerId)return;
 if(countDrag.moved)suppressClusterClick=true;
 countDrag=null;
}
clusterCountButton.addEventListener('pointerup',endCountDrag);
clusterCountButton.addEventListener('pointercancel',endCountDrag);
clusterCountButton.addEventListener('lostpointercapture',()=>{countDrag=null;});
clusterCountButton.addEventListener('keydown',e=>{
 if(e.key==='ArrowUp'||e.key==='ArrowRight'){e.preventDefault();e.stopPropagation();changeClusterCount(1);}
 else if(e.key==='ArrowDown'||e.key==='ArrowLeft'){e.preventDefault();e.stopPropagation();changeClusterCount(-1);}
});
$('count').addEventListener('change',updateClusterCountUI);
for(const id of ['spawnSpread','spawnAttack','mobileAttack','count']){
 $(id).addEventListener('input',e=>{if(e.isTrusted&&state.xyTool!=='spawn')setXYTool('spawn')});
}
$('clickOne').onclick=()=>{setXYTool('spawn');setSpawnMode('one')};
$('clickCluster').onclick=()=>{if(suppressClusterClick){suppressClusterClick=false;return;}setXYTool('spawn');setSpawnMode('cluster');};
updateClusterCountUI();
$('spawnSpread').addEventListener('input',e=>{state.spawnSpread=Number(e.target.value)/100;$('spawnSpreadReadout').textContent=e.target.value+'%'});
function setSpawnAttack(value,source){
 const attack=clamp(Number(value),.01,12);state.envelope.attack=attack;
 for(const id of ['spawnAttack','mobileAttack'])$(id).value=String(attack);
 for(const id of ['spawnAttackReadout','mobileAttackReadout'])$(id).textContent=attack.toFixed(2)+' s';
 const detail=$('envAttack');if(detail&&source!=='detail'){detail.value=String(attack);detail.dispatchEvent(new Event('input',{bubbles:false}));}
}
$('spawnAttack').addEventListener('input',e=>setSpawnAttack(e.target.value));
$('mobileAttack').addEventListener('input',e=>setSpawnAttack(e.target.value));
$('mobileAudio').onclick=()=>$('start').click();
$('mobileOne').onclick=()=>$('clickOne').click();
$('mobileCluster').onclick=()=>$('clickCluster').click();
function updateMobileSpawn(){for(const [id,active] of [['mobileOne',state.spawnMode==='one'],['mobileCluster',state.spawnMode==='cluster']]){$(id).classList.toggle('active',active);$(id).setAttribute('aria-pressed',String(active));}}
$('clickOne').addEventListener('click',updateMobileSpawn);
$('clickCluster').addEventListener('click',updateMobileSpawn);
updateMobileSpawn();

$('quickReleaseTime').addEventListener('input',e=>{state.release=Number(e.target.value);$('quickReleaseReadout').textContent=state.release.toFixed(1)+' s'});

function applyHarmony(recordSelection=false){if(recordSelection)phraseBank.capture({root:state.root,quality:state.quality,mode:"smart"});if(recordSelection&&state.keyboard.record&&!state.keyboard.playing)recordStep({root:state.root,quality:state.quality,mode:'smart'});state.visualChordAt=performance.now();if(state.keyboard.playing)stopSequence();state.voices.forEach(v=>{v.target=nearestNote(v.base);if(!v.transition)v.pitchMode='free'});setStatus('Attracting to '+NOTES[state.root]+' '+state.quality);updateWorkstation()}
function retuneCenters(){
 const active=state.voices.filter(v=>!v.dead&&!v.releaseAt);
 if(!active.length){setStatus('No active voices to retune');return;}
 const now=performance.now();let updated=0;
 for(const v of active){
  // Respect an active chord transition and a held tuned note.
  if(v.transition||v.pitchMode==='shape-held')continue;
  const pitch=nearestNote(v.midi);
  v.centerRetune={from:v.base,to:pitch,start:now,ms:1150};
  updated++;
 }
 state.visualChordAt=now;
 setStatus('Gliding '+updated+' pitch centers into tune');
 updateWorkstation();
}
$('quickRetune').onclick=retuneCenters;
function scatterPitches(){
 const selected=state.voices.filter(v=>!v.dead&&!v.releaseAt&&state.selected.has(v.id));
 const voices=selected.length?selected:state.voices.filter(v=>!v.dead&&!v.releaseAt);
 if(!voices.length){setStatus('Spawn or select some voices first');return}
 const t=performance.now();
 for(const v of voices){
  const from=v.base;
  // Spread the centers over approximately +/- two octaves, preserving free detuning.
  const jump=(Math.random()>.5?1:-1)*(3+Math.random()*21);
  const to=clamp(v.base+jump,minMidi,maxMidi);
  v.transition=null;v.keyboardTarget=null;v.pitchMode='free';
  v.centerRetune={from,to,start:t,ms:950+Math.random()*850};
  v.target=nearestNote(to);
 }
 state.visualChordAt=t;setStatus('Scattering '+voices.length+' pitch centers · free drift');updateWorkstation();
}
$('pitchScatter').onclick=scatterPitches;

function reshuffle(){if(!state.voices.length){spawnCluster();return}const notes=chordNotes();const sorted=state.voices.filter(v=>!v.releaseAt).slice().sort((a,b)=>a.midi-b.midi);const offset=Math.floor(Math.random()*notes.length);sorted.forEach((v,i)=>{const slot= Math.floor((i+.5)*notes.length/Math.max(1,sorted.length));let idx=clamp((slot+Math.round((Math.random()-.5)*3)+offset)%notes.length,0,notes.length-1);v.target=notes[idx];v.base=v.target;v.transition=null;v.pitchMode='free';v.basePan=clamp(v.basePan+(Math.random()-.5)*.7,-1,1)});setStatus('Voices reshuffled within '+NOTES[state.root]+' '+state.quality)}
function synchronizeFreezeTransport(wasFrozen){
 const now=performance.now(),tr=state.transport;
 if(!wasFrozen&&state.freeze){tr.freezeAt=now;}
 else if(wasFrozen&&!state.freeze){
   const delta=now-(tr.freezeAt||now);
   for(const v of state.voices){if(v.transition)v.transition.start+=delta}
   if(state.keyboard.playing)tr.stepStarted+=delta;
   tr.freezeAt=0;
 }
}
function toggleFreeze(){
 const mode=$('freezeMode').value,wasFrozen=state.freeze;
 const on=!(mode==='pitch'?state.freeze:mode==='grain'?state.fx.hold:(state.freeze||state.fx.hold));
 if(mode==='pitch'||mode==='both')state.freeze=on;
 if(mode==='grain'||mode==='both'){state.fx.hold=on;setGranularHold(on)}
 synchronizeFreezeTransport(wasFrozen);
 $('freeze').classList.toggle('active',on);
 $('freeze').textContent=on?'▶ Unfreeze':'❄ Freeze';
 setStatus(on?(mode==='pitch'?'Pitch held':mode==='grain'?'Granular texture held':'Pitch and grain held'):'Movement resumed');
}
// The internal drawing coordinate system must match the displayed element's aspect ratio.
// A fixed 900x580 backing bitmap stretched to fit the window made the XY pad misleading.
function resizeConstellation(){
 const rect=sky.parentElement.getBoundingClientRect();
 const w=Math.max(300,Math.round(rect.width)),h=Math.max(230,Math.round(rect.height));
 if(sky.width===w&&sky.height===h)return;
 const oldW=sky.width,oldH=sky.height;
 // Existing movement trails are pixel paths; discard on resize instead of stretching them.
 state.voices.forEach(v=>v.trail=[]);state.ripples=[];
 sky.width=w;sky.height=h;
}
if(typeof ResizeObserver!=='undefined'){new ResizeObserver(()=>requestAnimationFrame(resizeConstellation)).observe(sky.parentElement)}
window.addEventListener('resize',resizeConstellation);requestAnimationFrame(resizeConstellation);
function canvasPt(e){const r=sky.getBoundingClientRect();return {x:(e.clientX-r.left)*sky.width/r.width,y:(e.clientY-r.top)*sky.height/r.height}}
function hit(p){let best=null,dist=22;for(const v of state.voices){if(v.dead||v.releaseAt)continue;const d=Math.hypot(panX(v.pan)-p.x,midiY(v.midi)-p.y);if(d<dist){best=v;dist=d}}return best}
sky.addEventListener('pointerleave',()=>{if(!spawnPreview.gesture){spawnPreview.offset=null;spawnPreview.p=null}});
sky.addEventListener('pointerup',e=>{
 const q=spawnPreview.gesture;
 if(!q||q.id!==e.pointerId)return;
 spawnPreview.gesture=null;
 const end=canvasPt(e),held=performance.now()-q.start>=220;
 if(held&&q.mode==='one'){
  spawnPreview.offset=null;spawnPreview.p=null;
  setStatus('Attack '+state.envelope.attack.toFixed(2)+' s · Tap to place');
  return;
 }
 if(!held&&!q.moved&&Math.hypot(end.x-q.down.x,end.y-q.down.y)<9&&state.xyTool==='spawn'&&state.spawnMode===q.mode)spawnAtPoint(q.p);
 spawnPreview.offset=held?{x:q.p.x-end.x,y:q.p.y-end.y,last:end}:null;
 spawnPreview.p=held?q.p:e.pointerType==='touch'?null:end;
});
sky.addEventListener('pointercancel',()=>{spawnPreview.gesture=null;spawnPreview.p=null;spawnPreview.offset=null});
sky.addEventListener('wheel',e=>{if(!previewReady()||state.xyTool!=='spawn'||state.spawnMode==='one'||e.ctrlKey||e.metaKey)return;e.preventDefault();spawnPreview.offset=null;spawnPreview.angle+=clamp(e.deltaY*(e.deltaMode===1?16:1),-100,100)*.003;spawnPreview.p=canvasPt(e);},{passive:false});
state.xyTool='spawn';
function setXYTool(tool){
 if(tool!=='spawn'){spawnPreview.gesture=null;spawnPreview.p=null;spawnPreview.offset=null}
 state.xyTool=tool;
 document.querySelectorAll('[data-xy-tool]').forEach(b=>{const active=b.dataset.xyTool===tool;b.classList.toggle('active',active);b.setAttribute('aria-pressed',String(active));});
 sky.style.cursor=tool==='delete'?'crosshair':tool==='select'?'crosshair':'default';
}
document.querySelectorAll('[data-xy-tool]').forEach(b=>b.addEventListener('click',()=>setXYTool(b.dataset.xyTool)));
// v6.84: Deliberate one-step wheel-cycle the XY tool selector. Scrolling chooses a mode only;
// it NEVER releases a voice. Deletion still requires an explicit canvas click.
const xyToolBar=document.querySelector('.xy-tools');
if(xyToolBar){
 const xyToolOrder=['spawn','select','delete'];
 // One intentional wheel/trackpad gesture changes only one tool.
 // Momentum events are ignored until the wheel has been quiet for 240 ms.
 let wheelAccum=0;
 let lastWheelAt=0;
 let wheelGestureUsed=false;
 xyToolBar.addEventListener('wheel',e=>{
  // Leave native scrolling alone over unrelated controls, if introduced later.
  if(e.target.closest('button:not([data-xy-tool]),input,select,textarea'))return;
  if(e.ctrlKey||e.metaKey)return;
  e.preventDefault();e.stopPropagation();
  const now=performance.now();
  if(now-lastWheelAt>240){wheelAccum=0;wheelGestureUsed=false;}
  lastWheelAt=now;
  if(wheelGestureUsed)return;
  const amount=e.deltaMode===1?e.deltaY*16:e.deltaMode===2?e.deltaY*240:e.deltaY;
  wheelAccum+=amount;
  // Trackpad micro-movements should not accidentally change tools.
  if(Math.abs(wheelAccum)<48)return;
  const direction=wheelAccum>0?1:-1;
  wheelGestureUsed=true;
  wheelAccum=0;
  const current=xyToolOrder.indexOf(state.xyTool);
  setXYTool(xyToolOrder[((current<0?0:current)+direction+xyToolOrder.length)%xyToolOrder.length]);
 },{passive:false});
 xyToolBar.title='Gentle scroll: one step per gesture · Spawn / Select / Delete';
 for(const toolButton of xyToolBar.querySelectorAll('[data-xy-tool]')){
  toolButton.title+=(toolButton.title?' · ':'')+'Scroll gently: one tool change per gesture';
 }
}

$('xySelectAll').onclick=()=>{$('selectAll').click();setXYTool('select')};
$('xyClear').onclick=()=>{state.selected.clear();updateCount()};
const spreadControl=$('selectionSpread'),spreadText=$('selectionSpreadValue');
let spreadSnapshot=null;
function selectedForSpread(){return state.voices.filter(v=>state.selected.has(v.id)&&!v.dead&&!v.releaseAt).sort((a,b)=>a.id-b.id)}
function spreadSelectionKey(){return selectedForSpread().map(v=>v.id).join(',')}
function adjustSelectedPitchSpread(value){
 const ratio=clamp(Number(value)/100,0,2),arr=selectedForSpread();
 if(arr.length<2){spreadText.textContent=arr.length===1?'1 VOICE':'SELECT 2+';return;}
 const ids=arr.map(v=>v.id).join(',');
 if(!spreadSnapshot||spreadSnapshot.ids!==ids){
  const pitch=arr.map(v=>({id:v.id,pitch:v.centerRetune?.to??v.base}));
  spreadSnapshot={ids,pitch,center:pitch.reduce((n,x)=>n+x.pitch,0)/pitch.length};
 }
 const {center,pitch}=spreadSnapshot;
 for(const v of arr){
  const original=pitch.find(x=>x.id===v.id).pitch;
  const to=clamp(center+(original-center)*ratio,minMidi,maxMidi);
  // Pitch centers remain sourced from the original formation, even after 0%.
  v.centerRetune={from:v.base,to,start:performance.now(),ms:260};
  v.target=nearestNote(to);v.pitchMode='free';v.keyboardTarget=null;v.transition=null;
 }
 spreadControl.value=String(Math.round(ratio*100));
 spreadText.textContent=Math.round(ratio*100)+'%';
}
spreadControl.addEventListener('input',e=>adjustSelectedPitchSpread(e.target.value));
function resetPitchSpread(){spreadSnapshot=null;spreadControl.value='100';spreadText.textContent=state.selected.size>1?'100%':'SELECT 2+';}
const oldUpdateCountForSpread=updateCount;
updateCount=function(){oldUpdateCountForSpread();const ids=spreadSelectionKey();if(ids!==updateCount.lastSpreadIds){resetPitchSpread();updateCount.lastSpreadIds=ids;}};
updateCount.lastSpreadIds=spreadSelectionKey();
// Pinch is deliberately scoped to the Select tool: no accidental note creation.
const touchPoints=new Map();let pinchGesture=null;
sky.addEventListener('pointerdown',e=>{
 if(e.pointerType!=='touch')return;
 touchPoints.set(e.pointerId,{x:e.clientX,y:e.clientY});
 if(touchPoints.size===2&&state.xyTool==='select'&&selectedForSpread().length>=2){
  const pts=[...touchPoints.values()];
  pinchGesture={distance:Math.max(8,Math.hypot(pts[0].x-pts[1].x,pts[0].y-pts[1].y)),initial:Number(spreadControl.value)};
  state.marquee=null;state.drag=null;
  try{sky.setPointerCapture(e.pointerId)}catch(_){}
  e.preventDefault();e.stopImmediatePropagation();
 }
},true);
sky.addEventListener('pointermove',e=>{
 if(e.pointerType!=='touch'||!touchPoints.has(e.pointerId))return;
 touchPoints.set(e.pointerId,{x:e.clientX,y:e.clientY});
 if(pinchGesture&&touchPoints.size>=2){
  const pts=[...touchPoints.values()],distance=Math.max(8,Math.hypot(pts[0].x-pts[1].x,pts[0].y-pts[1].y));
  adjustSelectedPitchSpread(clamp(pinchGesture.initial*distance/pinchGesture.distance,0,200));
  e.preventDefault();e.stopImmediatePropagation();
 }
},true);
function finishPinchPointer(e){if(e.pointerType!=='touch')return;touchPoints.delete(e.pointerId);if(pinchGesture){state.marquee=null;state.drag=null;if(touchPoints.size<2)pinchGesture=null;e.stopImmediatePropagation();}}
sky.addEventListener('pointerup',finishPinchPointer,true);
sky.addEventListener('pointercancel',finishPinchPointer,true);
sky.addEventListener('pointerdown',e=>{
  if(!previewReady()||e.button!==0||!e.isPrimary&&state.xyTool==='spawn')return;
  const p=canvasPt(e);sky.setPointerCapture(e.pointerId);
  const h=hit(p),selecting=state.xyTool==='select';
  if((e.metaKey||e.ctrlKey)||(e.shiftKey&&!h)||(selecting&&!h)){
    state.marquee={start:p,end:p,ptr:e.pointerId,additive:e.shiftKey};
    state.drag=null;updateCount();return;
  }
  if(state.xyTool==='delete'){
    if(h){releaseVoice(h);state.selected.delete(h.id);setStatus('Released voice');}
    state.drag=null;updateCount();return;
  }
  if(h){if(e.shiftKey){if(state.selected.has(h.id))state.selected.delete(h.id);else state.selected.add(h.id)}else if(!state.selected.has(h.id)){state.selected.clear();state.selected.add(h.id)}
    state.drag=e.shiftKey?null:{id:h.id,last:p,ptr:e.pointerId,group:[...state.selected]};
  }else if(!selecting){
   // Resize and placement are mutually exclusive, including on touch and pen.
   const anchor=spawnPreview.offset&&spawnPreview.p&&e.pointerType==='mouse'?spawnPreview.p:p;
   spawnPreview.offset=null;spawnPreview.p=anchor;
   spawnPreview.gesture={id:e.pointerId,mode:state.spawnMode,attack:state.envelope.attack,down:p,p:anchor,start:performance.now(),scale:spawnPreview.scale};
   state.drag=null;
  }
  updateCount()
});
sky.addEventListener('pointermove',e=>{
 const p=canvasPt(e);
 const q=spawnPreview.gesture;
 if(q&&q.id===e.pointerId){
  const dx=p.x-q.down.x,dy=p.y-q.down.y;
  if(Math.hypot(dx,dy)>8)q.moved=true;
  if(performance.now()-q.start>=220){
   if(q.mode==='one')setSpawnAttack(q.attack-dy*12/Math.min(320,sky.height));
   else spawnPreview.scale=clamp(q.scale+(dx-dy)/120,.35,2.4);
  }
  return;
 }
 if(e.pointerType!=='touch'){
  const offset=spawnPreview.offset;
  if(offset){
   // Mouse events at unchanged coordinates must not shift a held preview.
   const distance=Math.hypot(p.x-offset.last.x,p.y-offset.last.y);
   const decay=Math.exp(-distance/65);
   offset.x*=decay;offset.y*=decay;offset.last=p;
   spawnPreview.p={x:p.x+offset.x,y:p.y+offset.y};
   if(Math.hypot(offset.x,offset.y)<.2)spawnPreview.offset=null;
  }else spawnPreview.p=p;
 }
 if(state.marquee&&state.marquee.ptr===e.pointerId){state.marquee.end=p;return}
 if(!state.drag||state.drag.ptr!==e.pointerId)return;
 const old=state.drag.last,dx=xPan(p.x)-xPan(old.x),dy=yMidi(p.y)-yMidi(old.y);
 const xNorm=clamp((p.x-30)/Math.max(1,sky.width-60),0,1);
 const yNorm=clamp(1-(p.y-25)/Math.max(1,sky.height-50),0,1);
 const draggingIds=new Set(state.drag.group);
 const movingConstellationGroups=new Set();
 for(const v of state.voices.filter(v=>draggingIds.has(v.id)&&v.constellationLinked)){
  const bonded=state.voices.filter(w=>w.constellationId===v.constellationId&&!w.dead&&!w.releaseAt&&w.constellationLinked);
  if(bonded.every(w=>draggingIds.has(w.id)))movingConstellationGroups.add(v.constellationId);
 }
 for(const v of state.voices.filter(v=>state.drag.group.includes(v.id))){
    if(v.constellationLinked){
      if(movingConstellationGroups.has(v.constellationId)){
        v.constellationAnchorMidi=clamp(v.constellationAnchorMidi+dy,minMidi,maxMidi);
        v.constellationAnchorPan=clamp(v.constellationAnchorPan+dx,-1,1);
      }else v.constellationLinked=false; // Individual override
    }
    // The constellation's position is *always* pitch & pan. Extra mappings layer on top.
    v.base=clamp(v.base+dy,minMidi,maxMidi);
    v.target=nearestNote(v.base);
    v.midi=clamp(v.midi+dy,minMidi,maxMidi);
    v.transition=null;v.pitchMode='free';v.keyboardTarget=null;
    v.basePan=clamp(v.basePan+dx,-1,1);v.pan=clamp(v.pan+dx,-1,1);
    if(!e.altKey){applyGesture(v,state.xMapping,.5+(xNorm-.5)*state.xDepth);applyGesture(v,state.yMapping,.5+(yNorm-.5)*state.yDepth);}
 }
 state.drag.last=p;updateWorkstation();
});
function applyGesture(v,mode,amount){
 if(mode==='pan'||mode==='pitch')return;
 if(mode==='filter')v.tone=.14*Math.pow(36,amount);
 else if(mode==='level')v.level=.06+1.6*amount;
 else if(mode==='width'&&v.wave==='pulse'){
   v.width=.08+.84*amount;v.osc.setPeriodicWave(periodicPulse(state.audio,v.width));
 }else if(mode==='shimmer')v.shimmer=amount;
 else if(mode==='grain')v.grain=amount;
}
function endPointer(e){
  if(state.marquee&&state.marquee.ptr===e.pointerId){const a=state.marquee.start,b=state.marquee.end,left=Math.min(a.x,b.x),right=Math.max(a.x,b.x),top=Math.min(a.y,b.y),bottom=Math.max(a.y,b.y);
    if(!state.marquee.additive)state.selected.clear();for(const v of state.voices){if(v.dead||v.releaseAt)continue;const x=panX(v.pan),y=midiY(v.midi);if(x>=left&&x<=right&&y>=top&&y<=bottom)state.selected.add(v.id)}
    state.marquee=null;updateCount();return
  }
  if(state.drag&&state.drag.ptr===e.pointerId&&state.keyboard.enabled&& !state.keyboard.active)captureShape(false);
  state.drag=null;
}
sky.addEventListener('pointerup',endPointer);sky.addEventListener('pointercancel',endPointer);
// Windows begins with lower visual load; the existing Visual control can restore detail.
const visualDetail={on:!document.documentElement.classList.contains('constil-windows')};
if(!visualDetail.on){$('visualQuiet').setAttribute('aria-pressed','false');$('visualQuiet').textContent='· minimal'}
$('visualQuiet').onclick=()=>{visualDetail.on=!visualDetail.on;$('visualQuiet').setAttribute('aria-pressed',String(visualDetail.on));$('visualQuiet').textContent=visualDetail.on?'✧ visual':'· minimal'};
function atmosphericField(t,W,H){
 if(!visualDetail.on)return;
 const secs=t*.001,active=state.voices.filter(v=>!v.dead&&!v.releaseAt);
 // Repaint-only ambient light. Three slow moving volumes and faint field arcs;
 // no visual displacement of notes, no filters or costly canvas shadow blur.
 if(!window.matchMedia('(prefers-reduced-motion: reduce)').matches){
  cx.save();
  for(let j=0;j<3;j++){
   const a=secs*(.075+j*.019)+j*2.15;
   const px=W*(.49+.40*Math.sin(a)), py=H*(.51+.36*Math.cos(a*.81+j));
   const radius=Math.min(W,H)*(.43+j*.085);
   const glow=cx.createRadialGradient(px,py,0,px,py,radius);
   const tone=j===1?'164,177,218':'77,190,166';
   glow.addColorStop(0,'rgba('+tone+','+(.037+j*.005)+')');
   glow.addColorStop(.52,'rgba('+tone+',.014)');
   glow.addColorStop(1,'rgba('+tone+',0)');
   cx.fillStyle=glow;cx.fillRect(Math.max(0,px-radius),Math.max(0,py-radius),radius*2,radius*2);
  }
  // Subpixel-slow field curves: an atmospheric texture, not a second pitch grid.
  for(let k=0;k<4;k++){
   const anchor=H*(.19+k*.205);
   cx.beginPath();
   for(let p=0;p<=24;p++){
    const x=W*p/24;
    const y=anchor+Math.sin(p*.37+secs*.14+k*1.7)*7+Math.sin(p*.13-secs*.095+k)*9;
    if(p===0)cx.moveTo(x,y);else cx.lineTo(x,y);
   }
   cx.strokeStyle='rgba(114,178,180,'+(.022+k*.004)+')';cx.lineWidth=.8;cx.stroke();
  }
  cx.restore();
 }
 // A wide, nearly stationary background illumination breathes under the whole field.
 // Two canvas gradients are inexpensive and do not affect musical XY positioning.
 if(!window.matchMedia('(prefers-reduced-motion: reduce)').matches){
  const slow=t*.00012;
  cx.save();
  const bloom=cx.createRadialGradient(W*(.48+.08*Math.sin(slow)), H*(.52+.07*Math.cos(slow*.83)),0,W*.5,H*.5,Math.max(W,H)*.65);
  bloom.addColorStop(0,'rgba(87,173,169,'+(.018+.018*(.5+.5*Math.sin(slow*1.6))).toFixed(4)+')');
  bloom.addColorStop(.54,'rgba(57,114,142,.012)');bloom.addColorStop(1,'rgba(57,114,142,0)');
  cx.fillStyle=bloom;cx.fillRect(0,0,W,H);cx.restore();
 }
 // Draw a few low-opacity moving lens contours. Do not warp actual XY coordinates.
 const limit=Math.min(active.length,18);
 cx.save();
 for(let i=0;i<limit;i++){
  const v=active[i],x=panX(v.pan),y=midiY(clamp(v.midi,minMidi,maxMidi));
  const rad=23+Math.min(17,(v.driftDepth||0)*13);
  const sx=1+.09*Math.sin(secs*.34+(v.phase||0)),sy=.63+.08*Math.cos(secs*.3+(v.phase||0));
  cx.translate(x,y);cx.rotate(.21*Math.sin(secs*.22+i));cx.beginPath();cx.ellipse(0,0,rad*sx,rad*sy,0,.2,Math.PI*1.72);
  cx.strokeStyle='rgba(117,204,202,'+(0.042+0.013*(i%3))+')';cx.lineWidth=.85;cx.stroke();cx.setTransform(1,0,0,1,0,0);
 }
 cx.restore();
 // Gravity's Harmony/Chaos identity now lives in the status strip below the canvas.
 // Keeping typography out of the particle layer prevents collisions with planets,
 // constellation lines, voice telemetry and the floating selection editors.

}
const labelBoxes=[],pendingLabels=[];
function drawFieldLabels(t){
 labelBoxes.length=0;
 // Played notes can use spare label space but cannot change the persistent layout.
 const persistentCount=state.voices.reduce((n,v)=>n+(!v.liveAdsr),0);
 pendingLabels.sort((a,b)=>Number(!!a.v.liveAdsr)-Number(!!b.v.liveAdsr)||b.priority-a.priority);
 for(const q of pendingLabels)planetTelemetry(q.v,q.x,q.y,t,q.priority>0,q.v.liveAdsr?state.voices.length:persistentCount,q.alpha);
 pendingLabels.length=0;
}

function planetTelemetry(v,x,y,t,selected,count,visibility=1){
 if(!visualDetail.on||visibility<.014)return;
 // A compact readout follows the actual fractional pitch, not the nearest fixed chord tone.
 const note=midiName(v.midi),hz=midiHz(v.midi),cents=Math.round((v.midi-Math.round(v.midi))*100);
 const centsText=(cents>=0?'+':'')+cents.toString()+'c';
 const compact=count>18&&!selected;
 const text=compact?note+' '+hz.toFixed(1):note+' '+centsText+' · '+hz.toFixed(1)+'Hz';
 cx.save();cx.textAlign='center';cx.font=(selected?'10':'9')+'px ui-monospace,SFMono-Regular,Consolas,monospace';
 const side=((Number(v.id)||0)%2===0)?-1:1;
 const alpha=(selected?.90:count>22?.34:.62)*visibility;
 cx.fillStyle='rgba(183,225,222,'+alpha+')';cx.shadowColor='rgba(45,235,201,.24)';cx.shadowBlur=(selected?5:1)*visibility;
 const half=cx.measureText(text).width/2+3;
 const center=clamp(x,half+3,sky.width-half-3);
 for(const offset of [19,-19,34,-34,49,-49]){
  const line=y+side*offset;
  if(line<14||line>sky.height-9||labelBoxes.some(b=>Math.abs(center-b.x)<half+b.half&&Math.abs(line-b.y)<13))continue;
  labelBoxes.push({x:center,y:line,half});cx.fillText(text,center,line);break;
 }
 cx.restore();
}
// A localized, visual-only gravity lens. A compact Gaussian falloff bends
// nearby guide lines, but leaves musical pitch, panning and note mapping intact.
function gravityLens(x,y,t,planets,strength){
 // A hybrid field: isolated planets retain the original round magnifying lens;
 // nearby neighbors switch the local curvature to small, rippling waveforms.
 // Each sample is owned by a nearest planet, so densely packed voices cannot
 // accumulate a single inflated bulge. Visual-only: never changes note pitch.
 if(strength<=0||!planets.length)return {x,y};
 let nearest=null,nearestD2=Infinity,second=null,secondD2=Infinity;
 for(const p of planets){
  const dx=x-p.x,dy=y-p.y,d2=dx*dx+dy*dy;
  if(d2<nearestD2){second=nearest;secondD2=nearestD2;nearest=p;nearestD2=d2}
  else if(d2<secondD2){second=p;secondD2=d2}
 }
 const dx=x-nearest.x,dy=y-nearest.y,r=Math.sqrt(nearestD2+12);
 const reach=27+nearest.radius*.5;
 const falloff=1/(1+Math.pow(r/reach,3.55));
 // Nearest neighbor distance is cached once per frame (not per grid vertex).
 const crowd=nearest.crowd||0;
 const rippleTime=t*.00054+nearest.seed;
 const round=42*strength*falloff*Math.min(1,r/10);
 const roundX=dx/r*round,roundY=dy/r*round;
 // Fine wavetable-style folds stay local to individual clustered planets.
 const fold=35*strength*falloff*Math.min(1,r/8);
 const waveX=(dx/r*.41+Math.sin(dy*.105+rippleTime)*.72)*fold;
 const waveY=(dy/r*.30+Math.sin(dx*.10-rippleTime*.85)*.76)*fold;
 let vx=roundX*(1-crowd)+waveX*crowd;
 let vy=roundY*(1-crowd)+waveY*crowd;
 if(second){
  const separation=Math.abs(Math.sqrt(secondD2)-Math.sqrt(nearestD2));
  const seam=.12*Math.exp(-separation/10);
  const sx=x-second.x,sy=y-second.y,sr=Math.sqrt(secondD2+12);
  const sf=1/(1+Math.pow(sr/(27+second.radius*.5),3.55));
  const sw=35*strength*sf*Math.min(1,sr/8);
  const wx=(sx/sr*.41+Math.sin(sy*.105+t*.00054+second.seed)*.72)*sw;
  const wy=(sy/sr*.30+Math.sin(sx*.10-t*.00046-second.seed)*.76)*sw;
  vx=vx*(1-seam)+wx*seam;vy=vy*(1-seam)+wy*seam;
 }
 return {x:x+Math.max(-46,Math.min(46,vx)),y:y+Math.max(-46,Math.min(46,vy))};
}
// Simulation is independent of canvas state. Keep the established foreground
// cadence and hidden-tab pause while isolating exceptions in optional visuals.
function advanceScene(t,dt){
// Slow, reversible atmosphere and audio handoff. This value is intentionally not saved in project history.
state.morphPresence=clamp((state.morphPresence||0)+(Number(!!state.morph.enabled)-(state.morphPresence||0))*(1-Math.exp(-dt/1.65)),0,1);
// Proximity is spatial per voice: no group centroids, no A/B balance state.
// Legacy group tags remain in saved files but have no effect on the mix.
// Chord-following sub, with smooth tuning and gentle entrance/exit. Never
// generate bass when there are no sounding voices.
if(state.rootSub&&state.audio){
 const rn=Number(state.keyboard.playedChord?.root??state.root),root=((rn%12)+12)%12;
 const hz=midiHz(24+root),now=state.audio.currentTime;
 state.rootSub.osc.frequency.setTargetAtTime(hz,now,.14);
 state.rootSub.over.frequency.setTargetAtTime(hz*2,now,.14);
 const live=state.voices.some(v=>!v.dead&&!v.releaseAt);
 const presence=live?1:0;
 state.rootSub.gain.gain.setTargetAtTime((state.fx.rootSubAmount||0)*.145*presence,now,.22);
}
const active=state.audio&&state.running;
// Compute once per frame: every active voice uses the same cloud normalization.
const cloudVoices=active?Math.max(1,state.voices.filter(q=>!q.dead&&!q.releaseAt).length):1;
for(const v of state.voices){if(v.dead)continue;
if(active&&!v.releaseAt)soundVoice(v,dt,cloudVoices);
else if(active&&v.releaseAt&&!state.freeze){
 // Keep the visual trajectory and the releasing oscillator together.
 motionPitch(v,dt,t);
 const audioNow=state.audio.currentTime;
 schedulePitch(v,audioNow);
 v.panner.pan.setTargetAtTime(v.pan,audioNow,.08);
}

}
transportTick(t);
}
function paintScene(t,dt){
const subHorizon=document.getElementById('subHorizon');if(subHorizon)subHorizon.style.setProperty('--sub-opacity',String((state.fx.rootSubAmount||0)*.72*(state.voices.some(v=>!v.dead&&!v.releaseAt)?1:.12)));
const W=sky.width,H=sky.height;cx.fillStyle=document.body.dataset.instrumentStyle==='monograph'?'#111111':'#14191e';cx.fillRect(0,0,W,H);
if(document.body.classList.contains('orion163-ready')){cx.clearRect(0,0,W,H);}
if(document.body.classList.contains('firstSky')){
 if(!state.voices.length&&state.xyTool==='spawn'&&document.body.classList.contains('living-preview')){
  cx.fillStyle='#080e14';cx.fillRect(0,0,W,H);
  drawSpawnPreview(t,dt);return;
 }
 if(previewReady()){
  document.body.classList.remove('firstSky');
  if(!stillSky.matches)sky.animate([{opacity:.32},{opacity:1}],{duration:850,easing:'ease-out'});
 }
}
// Compute each visual planet once per frame, rather than filtering all voices
// for every grid sample. Fades smoothly back to flat without any voices.
const lensPlanets=(!document.documentElement.classList.contains('constil-windows')||visualDetail.on?state.voices:[]).filter(v=>!v.dead&&!v.releaseAt).slice(0,64).map(v=>({
 x:panX(v.pan),y:midiY(clamp(v.midi,minMidi,maxMidi)),
 radius:9+Math.min(8,(v.driftDepth||0)*5),seed:(Number(v.id)||0)*.39
}));
// Cache the local crowding once for all guide-line samples this frame.
// A voice isolated by 80px or more gets the rounded lens; below ~45px it
// gradually gains the more detailed folding response.
for(let i=0;i<lensPlanets.length;i++){
 let nearest=Infinity;
 for(let j=0;j<lensPlanets.length;j++){
  if(i===j)continue;
  const dx=lensPlanets[i].x-lensPlanets[j].x,dy=lensPlanets[i].y-lensPlanets[j].y;
  nearest=Math.min(nearest,Math.hypot(dx,dy));
 }
 const u=Math.max(0,Math.min(1,(85-nearest)/52));
 lensPlanets[i].crowd=u*u*(3-2*u);
}
const lensStrength=Math.max(0,Math.min(1,state.gravity||0));
const introGrid=state.introBirth==null?(document.body.classList.contains("constil-started")?1:0):clamp((t-state.introBirth)/4200,0,1);
cx.save();cx.globalAlpha=introGrid*introGrid*(3-2*introGrid);
const frameChordNotes=new Set(chordNotes());
for(let m=48;m<=90;m++){
 const y=midiY(m),ch=frameChordNotes.has(m),oct=m%12===0;
 cx.strokeStyle=ch?'rgba(161,195,185,.24)':oct?'rgba(166,180,190,.16)':'rgba(104,132,161,.025)';
 cx.lineWidth=ch?1.2:.7;cx.beginPath();cx.moveTo(20,y);
 if(lensPlanets.length && lensStrength>.005){
  for(let px=28;px<W-15;px+=22){const q=gravityLens(px,y,t,lensPlanets,lensStrength);cx.lineTo(q.x,q.y)}
 }
 cx.lineTo(W-15,y);cx.stroke();
 if(oct||ch){cx.font=oct?'14px system-ui':'11px system-ui';cx.fillStyle=oct?'#b4d2da':'#5f988b';cx.fillText(midiName(m),document.body.classList.contains('living-preview')?28:43,y-5)}
}
for(const x of [W*.25,W*.5,W*.75]){
 cx.strokeStyle='rgba(100,134,157,.12)';cx.beginPath();cx.moveTo(x,10);
 if(lensPlanets.length&&lensStrength>.005){for(let py=18;py<H-10;py+=24){const q=gravityLens(x,py,t,lensPlanets,lensStrength);cx.lineTo(q.x,q.y)}}
 cx.lineTo(x,H-10);cx.stroke();
}
cx.restore();
// Atmosphere is composited behind the canvas; avoid duplicate per-frame gradients.
// Quiet cosmic dust moves freely at low gravity and settles toward softly
// organized lanes as harmonic gravity rises. It never creates audio voices.
if(visualDetail.on){
 const g=Math.max(0,Math.min(1,state.gravity||0));
 const secs=t*.001+stellarTime,reduceMotion=window.matchMedia('(prefers-reduced-motion: reduce)').matches;
 cx.save();
 for(let i=0;i<18;i++){
  const seed=i*12.9898,random=n=>{const f=Math.sin(seed+n*78.233)*43758.5453;return f-Math.floor(f)};
  const x0=random(1)*W,y0=random(2)*H,rate=(2.6+random(3)*5.1);
  const driftX=reduceMotion?0:(Math.sin(secs*.31+seed)*14*(1-g)+Math.sin(secs*.12+seed)*9*g);
  const tx=((x0+driftX)%W+W)%W;
  // Always travel, even in Harmony: gravity aligns the particles to softly vibrating lanes.
  const freeY=reduceMotion?y0:((y0-secs*rate)%H+H)%H;
  const lane=H*(.12+.76*Math.round(random(4)*9)/9);
  const align=g*g*.88;
  const yy=freeY*(1-align)+lane*align+ (reduceMotion?0:Math.sin(secs*.48+seed)*((1-g)*11+3));
  const radius=.55+random(5)*1.25;
  const glow=.18+.17*(.5+.5*Math.sin(secs*.67+seed))+.06*g;
  cx.beginPath();cx.arc(tx,yy,radius,0,Math.PI*2);
  cx.fillStyle='rgba(158,225,209,'+glow.toFixed(3)+')';cx.fill();
 }
 cx.restore();
}
// Living harmonic connections: follow actual voice positions, not the fixed pitch ruler.
// Connect adjacent voices only within each cluster, so dense constellations stay readable.
const groupedLinks=new Map();
for(const v of state.voices){
 if(v.dead||v.releaseAt)continue;
 const key=v.group;
 if(!groupedLinks.has(key))groupedLinks.set(key,[]);
 groupedLinks.get(key).push(v);
}
cx.save();
for(const nodes of groupedLinks.values()){
 if(nodes.length<2)continue;
 const constellation=constellationGroups.get(nodes[0].group);
 if(constellation?.edges?.length){
  const byId=new Map(nodes.map(v=>[v.id,v]));
  for(const [ia,ib] of constellation.edges){
   const a=byId.get(constellation.ids[ia]),b=byId.get(constellation.ids[ib]);
   if(!a||!b)continue; // thinning simply removes edges involving released stars
   const x1=panX(a.pan),y1=midiY(clamp(a.midi,minMidi,maxMidi));
   const x2=panX(b.pan),y2=midiY(clamp(b.midi,minMidi,maxMidi));
   const breathe=.5+.5*Math.sin(t*.0012+ia*1.7+ib);
   const birth=Math.max(0,1-(t-constellation.created)/4200);
   const ageSeconds=Math.max(0,(t-constellation.created)/1000);
   const handoff=constellation.holdSeconds<0?0:clamp((ageSeconds-(constellation.holdSeconds??10))/(constellation.releaseSeconds||4),0,1);
   const lineMix=constellation.holdSeconds<0?1:1-.78*handoff*handoff*(3-2*handoff);
   const audioNow=state.audio?.currentTime;
   const bornVisibility=v=>voiceAttackProgress(v);
   const lineAttack=Math.min(bornVisibility(a),bornVisibility(b));
   // Lines soften as the formation joins normal gravity; no new edges are invented.
   cx.beginPath();cx.moveTo(x1,y1);cx.lineTo(x2,y2);
   cx.strokeStyle='rgba(66,206,191,'+((.18+.21*birth)*lineMix*lineAttack).toFixed(3)+')';cx.lineWidth=3.0+birth*1.5;cx.stroke();
   cx.strokeStyle='rgba(181,255,235,'+((.48+.25*birth+.08*breathe)*lineMix*lineAttack).toFixed(3)+')';cx.lineWidth=1.12+birth*.48;cx.stroke();
  }
  continue;
 }
 nodes.sort((a,b)=>a.midi-b.midi);
 for(let i=1;i<nodes.length;i++){
  const a=nodes[i-1],b=nodes[i];
  const x1=panX(a.pan),y1=midiY(clamp(a.midi,minMidi,maxMidi));
  const x2=panX(b.pan),y2=midiY(clamp(b.midi,minMidi,maxMidi));
  const d=Math.hypot(x2-x1,y2-y1);
  if(d>Math.max(W,H)*.8)continue;
  const selected=state.selected.has(a.id)||state.selected.has(b.id);
  const chordPulse=Math.max(0,1-(t-state.visualChordAt)/1250);
  const breathe=.5+.5*Math.sin(t*.00065+(Number(a.id)||0)*.31);
  const alpha=(selected?.29:.085)+breathe*(selected?.075:.03)+chordPulse*chordPulse*.20;
  const lineAttack=Math.min(voiceAttackProgress(a),voiceAttackProgress(b));
  cx.beginPath();cx.moveTo(x1,y1);
  // Slightly curved links lend a fluid orbital feel without hiding pitch motion.
  const bend=Math.min(24,d*.085)*Math.sin(t*.00027+(Number(b.id)||0)*.24);
  cx.quadraticCurveTo((x1+x2)/2+bend,(y1+y2)/2-bend,x2,y2);
  cx.strokeStyle='rgba(151,192,185,'+(alpha*lineAttack).toFixed(3)+')';cx.lineWidth=(selected?1.15:.7)+chordPulse*.65;cx.stroke();if(visualDetail.on&&d<75){const close=(1-d/75),shimmer=.5+.5*Math.sin(t*.0025+i*1.7);cx.beginPath();cx.arc((x1+x2)/2,(y1+y2)/2,1.3+close*2.7+shimmer,0,Math.PI*2);cx.fillStyle='rgba(152,225,207,'+(.055+close*shimmer*.25).toFixed(3)+')';cx.fill();}
 }
}
cx.restore();
for(const v of state.voices){if(v.dead)continue;
const freezeBreathe=state.freeze?(0.75*Math.sin(t*.00077+(Number(v.id)||0)*1.6)):0;const x=panX(v.pan)+freezeBreathe,y=midiY(clamp(v.midi,minMidi,maxMidi))+(state.freeze?.65*Math.cos(t*.00068+(Number(v.id)||0)*.91):0);if(!state.freeze&&Math.random()<.28){v.trail.push({x,y});if(v.trail.length>34)v.trail.shift()}
// Draw the WHOLE star (core, glow, selection ring, trails, telemetry)
// through the same envelope used by the voice gain. A newly selected star
// should not flash into existence before its attack becomes audible.
const attackVisible=voiceAttackProgress(v);
const linkedAudioEnvelope=clamp(v.visualEnvelope??attackVisible,0,1);
const visualFade=clamp(Math.min(attackVisible,linkedAudioEnvelope),0,1);
cx.save();cx.globalAlpha=Math.pow(visualFade,1.15);
if(v.trail.length>1){cx.beginPath();v.trail.forEach((p,i)=>{if(!i)cx.moveTo(p.x,p.y);else cx.lineTo(p.x,p.y)});const trailFade=v.releaseAt==null?1:Math.exp(-Math.max(0,(state.audio?.currentTime||0)-v.releaseAt)/Math.max(.05,(v.releaseDuration||state.release)/5));cx.strokeStyle=state.selected.has(v.id)?'rgba(238,211,148,'+(.28*trailFade).toFixed(3)+')':'rgba(102,219,192,'+(.16*trailFade).toFixed(3)+')';cx.lineWidth=1.6;cx.stroke()}
const selected=state.selected.has(v.id);
// Newly spawned stars grow into view over the same envelope as their audio.
// No new opacity floor: a 10-second attack starts almost invisible.
const spawnVisible=visualFade;
// Sound-linked appearance: core radiance reflects voice level & articulation.
// Halo size represents individual movement depth (not chord gravity).
const releaseAge=v.releaseAt==null?0:Math.max(0,(state.audio?.currentTime||0)-v.releaseAt);
const releaseVisual=v.releaseAt==null?1:Math.exp(-releaseAge/Math.max(.05,(v.releaseDuration||state.release)/5));
const ampVisual=clamp(Math.sqrt(Math.max(0,v.level)*Math.max(0,v.visualEnvelope??1)*releaseVisual),0,1.6);
const luminance=clamp(.08+.76*ampVisual,0,1);
const motionVisual=clamp((v.driftDepth||0)*(.25+.75*state.motion),0,2.2);
const r=selected?7.2:5.7;
const chordGlow=clamp(1-(t-state.visualChordAt)/1150,0,1);if(chordGlow>0&&!v.releaseAt){cx.beginPath();cx.arc(x,y,r+8+12*(1-chordGlow),0,Math.PI*2);cx.strokeStyle='rgba(163,221,202,'+(chordGlow*chordGlow*.35).toFixed(3)+')';cx.lineWidth=1.2;cx.stroke()}// Soft planetary atmosphere: wider/brighter for more motion, quiet at zero drift.
if(motionVisual>.015){const ringR=r+4+motionVisual*9,oscillation=.85+.15*Math.sin(t*.0011+v.phase);cx.beginPath();cx.arc(x,y,ringR,0,2*Math.PI);cx.strokeStyle='rgba(134,191,195,'+(clamp(.035+motionVisual*.08,0,.24)*oscillation*releaseVisual).toFixed(3)+')';cx.lineWidth=1+motionVisual*1.6;cx.stroke();}
cx.beginPath();cx.arc(x,y,r+8,0,2*Math.PI);cx.fillStyle=selected?'rgba(239,197,122,'+(.055+.09*releaseVisual).toFixed(3)+')':'rgba(130,195,193,'+(luminance*.11*releaseVisual).toFixed(3)+')';cx.fill();cx.beginPath();cx.arc(x,y,r,0,2*Math.PI);const planetColor=(WAVE_COLORS[v.wave]||WAVE_COLORS.pulse);
// The oscillator hue survives even at modest voice levels; the atmospheric halo stays gentle.
cx.save();cx.globalAlpha*=clamp((.10+.25*luminance)*releaseVisual,0,.4);cx.shadowColor=planetColor;cx.shadowBlur=0;cx.fillStyle=planetColor;cx.beginPath();cx.arc(x,y,r+1.4,0,Math.PI*2);cx.fill();cx.restore();
cx.save();cx.globalAlpha*=clamp(.65+.35*luminance,0,1)*releaseVisual;cx.fillStyle=planetColor;cx.beginPath();cx.arc(x,y,r,0,Math.PI*2);cx.fill();cx.restore();
if(selected){cx.beginPath();cx.arc(x,y,r+4,0,Math.PI*2);cx.strokeStyle='rgba(255,240,204,'+releaseVisual.toFixed(3)+')';cx.lineWidth=1.2;cx.stroke();}if(visualDetail.on&&visualFade>.01)pendingLabels.push({v,x,y,selected,alpha:cx.globalAlpha*releaseVisual,
 priority:cursorPoint&&Math.hypot(cursorPoint.x-x,cursorPoint.y-y)<14?2:selected?1:0});
// Only nearby voices glow: shape and radius follow the moving morph orb.
const morphGlow=(v.proxInfluence||0)*visualFade*releaseVisual;
if(morphGlow>.004){
 const wobble=.90+.10*Math.sin(t*.00065+v.phase);
 const alpha=.24*morphGlow*wobble;
 cx.beginPath();cx.arc(x,y,r+10+2*Math.sin(t*.00048+v.phase),0,Math.PI*2);
 cx.strokeStyle='rgba(137,231,211,'+alpha.toFixed(3)+')';cx.lineWidth=1.1;cx.stroke();
}
cx.restore();
}
drawFieldLabels(t);
if(state.marquee){const a=state.marquee.start,b=state.marquee.end;cx.fillStyle='rgba(104,218,191,.10)';cx.strokeStyle='rgba(124,239,210,.85)';cx.lineWidth=1.5;cx.setLineDash([6,5]);cx.fillRect(a.x,a.y,b.x-a.x,b.y-a.y);cx.strokeRect(a.x,a.y,b.x-a.x,b.y-a.y);cx.setLineDash([])}
state.ripples=state.ripples.filter(r=>t-r.t<850);for(const r of state.ripples){
 const p=clamp((t-r.t)/850,0,1);
 const rise=r.attackDuration?clamp((t-r.t)/(1000*Math.max(.005,r.attackDuration)),0,1):1;
 cx.beginPath();cx.arc(r.x,r.y,6+55*p,0,2*Math.PI);
 cx.strokeStyle=`rgba(133,232,218,${(.6*(1-p)*rise).toFixed(4)})`;
 cx.lineWidth=2;cx.stroke();
}
// Outline placement independently of the amplitude envelope. A slow attack
// still grows at the chosen musical rate, even after this guide disappears.
if(arrivalCue){
 const elapsed=(t-arrivalCue.start)/1800;
 if(elapsed>=1)arrivalCue=null;
 else{
  cx.save();cx.lineWidth=1.2;cx.strokeStyle='#affae1';cx.globalAlpha=.85*(1-elapsed);
  for(const v of state.voices)if(arrivalCue.ids.has(v.id)&&!v.dead&&!v.releaseAt){
   cx.beginPath();cx.arc(panX(v.pan),midiY(v.midi),arrivalCue.still?8:7+6*Math.sin(elapsed*Math.PI),0,Math.PI*2);cx.stroke();
  }
  cx.restore();
 }
}
drawSpawnPreview(t,dt);
}
// A single pulse source per document. Drop delayed pulses instead of replaying a backlog.
const musicClock=(()=>{
 const jobs=new Set();let worker,interval;
 function tick(){for(const job of jobs)try{job()}catch(e){console.error(e)}}
 function sync(){
  clearInterval(interval);worker?.terminate();worker=null;
  if(!jobs.size)return;
  if(document.hidden)try{
   const url=URL.createObjectURL(new Blob(['let busy=false;onmessage=()=>busy=false;setInterval(()=>{if(!busy){busy=true;postMessage(0)}},25)'],{type:'text/javascript'}));
   try{worker=new Worker(url)}finally{URL.revokeObjectURL(url)}
   const owner=worker;
   worker.onmessage=()=>{if(owner===worker&&document.hidden){worker.postMessage(0);tick()}};
   worker.onerror=()=>{if(worker!==owner)return;owner.terminate();worker=null;clearInterval(interval);interval=setInterval(tick,25)};
   return;
  }catch{}
  interval=setInterval(tick,25)
 }
 document.addEventListener('visibilitychange',sync);
 return {add(fn){jobs.add(fn);if(jobs.size===1)sync();return fn},remove(fn){jobs.delete(fn);if(!jobs.size)sync()}}
})();

musicClock.add(()=>{
 if(!document.hidden||state.audio?.state!=='running')return;
 const t=performance.now(),dt=state.lastTime?Math.min(.08,(t-state.lastTime)/1000):.025;
 state.lastTime=t;advanceScene(t,dt)
});
function draw(t){
 requestAnimationFrame(draw);
 if(document.hidden)return;
 if(state.lastVisualFrame&&t-state.lastVisualFrame<32)return;
 state.lastVisualFrame=t;
 const dt=state.lastTime?Math.min(.08,(t-state.lastTime)/1000):.016;state.lastTime=t;
 advanceScene(t,dt);
 monitorAudio(t);
 paintScene(t,dt);
 window.paintNucleus?.(t,sky.width,sky.height);
}
requestAnimationFrame(draw);
// Snapshot the current constellation as a transposable chord shape. A=C maps to the untransposed shape.
function captureShape(notify=true){
  const k=state.keyboard;
  const quantize=$('quantizeShape').checked;
k.shape=state.voices.filter(v=>!v.dead&&!v.releaseAt&&!v.liveAdsr&&(k.scope==='all'||state.selected.has(v.id))).map(v=>({id:v.id,midi:quantize?Math.round(v.midi):v.midi,pan:v.basePan}));
  k.active=false;k.transposition=0;k.lastKey=null;k.playedChord=null;k.heldKeys.clear();
  for(const v of state.voices.filter(v=>k.shape.some(sh=>sh.id===v.id))){v.keyboardTarget=null;if(v.transition){v.base=v.midi;v.transition=null;}v.pitchMode='free';}
  if(notify)setStatus('Shape captured: '+k.shape.length+' voices. A plays the original shape.');
  updateKeyboardStatus();return k.shape.length;
}
function syncKeyboardScope(){
 const k=state.keyboard;
 const active=state.voices.filter(v=>!v.dead&&!v.releaseAt&&!v.liveAdsr&&(k.scope==='all'||state.selected.has(v.id)));
 const ids=new Set(active.map(v=>v.id));
 if(ids.size===k.shape.length && k.shape.every(sh=>ids.has(sh.id)))return;
 const quantize=$('quantizeShape').checked;
 k.shape=active.map(v=>({id:v.id,midi:quantize?Math.round(v.midi):v.midi,pan:v.basePan}));
}
function changeKeyboardScope(scope){
 const k=state.keyboard;if(scope!=='all'&&scope!=='selected')return;
 k.scope=scope;k.heldKeys.clear();k.lastKey=null;k.active=false;
 for(const id of [...soloNotes.keys()])stopSingleNote(id);soloLeadVoiceId=null;soloGroupShape=null;
 // Only voices previously owned by the keyboard are released to free drift.
 for(const v of state.voices){if(v.pitchMode==='shape-held'||v.pitchMode==='smart-chord'){v.pitchMode='free';v.base=v.midi;v.target=nearestNote(v.base)}}
 k.shape=[];syncKeyboardScope();updateKeyboardStatus();setStatus(scope==='selected'?'Keyboard now targets selected voices only':'Keyboard targets all voices');
}
document.querySelectorAll('[data-kb-scope]').forEach(button=>button.addEventListener('click',()=>changeKeyboardScope(button.dataset.kbScope)));
function setKeyboardEnabled(on){if(!on)phraseBank.stop();const k=state.keyboard;k.enabled=on;if(on){if(!k.shape.length)captureShape(false);setStatus('Keyboard mode ON · A S D F G H J to play')}else{k.active=false;k.lastKey=null;k.playedChord=null;k.heldKeys.clear();stopSequence();for(const v of state.voices){v.keyboardTarget=null;v.transition=null;v.base=v.midi;v.target=nearestNote(v.midi);v.pitchMode='free'}setStatus('Keyboard mode OFF · gravity and drawing restored')}updateKeyboardStatus()}
function assignKeyboardTarget(v,next,mode='smart'){retargetVoice(v,next,mode)}
function shuffledOctave(midi,range){if(!range)return 0;const candidates=[];for(let n=-range;n<=range;n++){const val=midi+n*12;if(val>=minMidi&&val<=maxMidi)candidates.push(n*12)}return candidates.length?candidates[Math.floor(Math.random()*candidates.length)]:0}
// Two playable harmonic approaches:
// Shape transpose preserves the drawn intervals. Smart chord assigns each persistent voice
// to the selected chord quality, with octave-aware voice leading.
function nearestDegreeTone(reference,root,degree){
  const pc=(root+degree)%12;let best=60,bestCost=Infinity;
  for(let m=minMidi;m<=maxMidi;m++)if(m%12===pc){const cost=Math.abs(m-reference);if(cost<bestCost){best=m;bestCost=cost}}
  return best;
}
// Four monophonic harmony phrases. Capture gestures in beats, never PCM.
// A separate playhead keeps the musician's existing sequencer intact.
const phraseBank=(()=>{
 let slots=[[],[],[],[]],slot=-1,recording=false,step=0,last=0,next=0,gate=0,held=null;
 const strip=document.createElement('section');
 strip.className='rail-group phrase-bank';
 strip.innerHTML='<div class="rail-title">PHRASES</div><div class="pads"></div><div class="phrase-hint" role="status"></div><button type="button" class="erase">Clear gesture</button>';
 const pads=strip.querySelector('.pads'),hint=strip.querySelector('.phrase-hint'),erase=strip.querySelector('.erase');
 const home=document.querySelector('.rail-perform');
 home.before(strip);
 const clock=()=>state.audio.currentTime*1000;
 const beat=()=>60000/state.transport.bpm;
 function refresh(){
  Array.from(pads.children).forEach((b,i)=>{
   const n=slots[i].length,active=slot===i;
   b.dataset.state=active?(recording?'rec':'play'):n?'ready':'empty';
   b.setAttribute('aria-pressed',String(active));
   b.textContent=(i+1)+' '+(active?(recording?'Rec':'Stop'):n?'Play':'+');
   b.title=(n?n+' steps':'Record a gesture')+' ('+(window.__constilQuickShortcut?.('phrase'+i)||'unmapped')+')';
  });
  hint.textContent=slot<0?'Record chord changes and shape gestures.':recording?(slots[slot].length?'Tap Rec to loop · '+slots[slot].length+' steps':'Play your first chord'):'Loop '+(slot+1)+' · '+slots[slot].length+' steps';
  erase.hidden=slot<0||recording;
 }
 function release(){
  if(!held)return;
  releaseKeyboardKey(held);held=null;state.keyboard.loopHoldKey=null;
 }
 function finish(now){
  const item=slots[slot].at(-1);
  if(item)item.beats=clamp((now-last)/beat(),.125,32);
 }
 function stop(){
  if(slot<0)return;
  if(recording)finish(clock());
  release();slot=-1;recording=false;refresh();
 }
 function tick(){
  if(slot<0||recording||!state.running)return;
  const now=clock();
  if(state.freeze){next=now;return}
  if(held&&now>=gate)release();
  if(now<next)return;
  release();
  const list=slots[slot],item=list[step];
  if(!item){stop();return}
  const start=Math.max(next,now-45);
  triggerSequenceStep(item,true);
  held=state.keyboard.loopHoldKey;
  gate=start+(item.heldBeats??item.beats)*beat();
  next=start+item.beats*beat();step=(step+1)%list.length;
 }
 function press(i){
  if(!window.constilGesturesEnabled)return;
  if(!document.body.classList.contains('constil-started')||!state.running)return;
  if(state.keyboard.record){hint.textContent='Finish chord recording first';return}
  if(slot===i&&!recording){stop();return}
  if(recording&&slot!==i){hint.textContent='Finish phrase '+(slot+1)+' first';return}
  const done=recording;
  stop();
  if(done&&!slots[i].length)return;
  if(state.keyboard.playing)stopSequence();
  if(!state.keyboard.enabled)setKeyboardEnabled(true);
  slot=i;recording=!slots[i].length;step=0;next=clock();
  tick();refresh();
 }
 function capture(item){
  if(!recording)return;
  const list=slots[slot],now=clock();
  if(list.length===64){hint.textContent='64 steps · tap Rec to loop';return}
  finish(now);last=now;
  list.push({...item,beats:state.transport.beats});refresh();
 }
 function keyUp(key){
  if(!recording)return;
  const item=slots[slot].at(-1);
  if(item?.key===key)item.heldBeats=clamp((clock()-last)/beat(),.05,32);
 }
 for(let i=0;i<4;i++){
  const b=document.createElement('button');b.type='button';b.onclick=()=>press(i);pads.append(b);
 }
 erase.onclick=()=>{
  if(slot<0||recording)return;
  const i=slot;stop();slots[i]=[];refresh();
 };
 function restore(data){stop();slots=structuredClone(data||[[],[],[],[]]);refresh()}
 refresh();
 return {press,capture,keyUp,tick,stop,refresh,strip,restore,snapshot:()=>structuredClone(slots)};
})();
function playSmartChord(root,quality,fromLoop=false){
  state.visualChordAt=performance.now();
  const k=state.keyboard;
  if(!state.voices.some(v=>!v.dead&&!v.releaseAt)){setStatus('Draw or spawn voices first');return}
  syncKeyboardScope();
  if(!k.shape.length){setStatus('No voices in keyboard scope');return;}
  k.active=true;k.playedChord={root,quality};
  const active=k.shape.map(sh=>({sh,v:state.voices.find(v=>v.id===sh.id&&!v.dead&&!v.releaseAt)})).filter(item=>item.v);
  active.sort((a,b)=>a.sh.midi-b.sh.midi);const intervals=toneTable[quality]||toneTable.minor;
  const chordBase=12*(k.octave+1)+root, assigned=[];
  active.forEach(({sh,v},i)=>{
    const degree=intervals[i%intervals.length];const nominal=chordBase+degree+12*Math.floor(i/intervals.length);
    // Voice-leading cost favors movement within an octave of its captured position,
    // but discourages all voices accumulating on the same note.
    let best=clamp(nominal,minMidi,maxMidi),bestCost=Infinity;
    for(let n=minMidi;n<=maxMidi;n++)if(n%12===(root+degree)%12){
      const repeated=assigned.some(a=>Math.abs(a-n)<3)?16:0;
      const spreadPenalty=assigned.length&&n<assigned[assigned.length-1]?12:0;
      const cost=Math.abs(n-(sh.midi+12*(k.octave-4)))*.55+Math.abs(n-nominal)*.5+repeated+spreadPenalty;
      if(cost<bestCost){bestCost=cost;best=n}
    }
    if(k.autoShuffle)best=clamp(best+shuffledOctave(best,k.shuffleRange),minMidi,maxMidi);
    // Avoid accidental unison pile-ups after octave reshuffling.
    const alternatives=[best,best+12,best-12,best+24,best-24].filter(n=>n>=minMidi&&n<=maxMidi);
    alternatives.sort((a,b)=>((assigned.some(n=>Math.abs(a-n)<1)?100:0)+Math.abs(a-best))-((assigned.some(n=>Math.abs(b-n)<1)?100:0)+Math.abs(b-best)));
    best=alternatives[0]??best;
    assigned.push(best);assignKeyboardTarget(v,best,'smart');
    v.basePan=clamp(sh.pan+(k.autoShuffle?(Math.random()-.5)*.5:0),-1,1);
  });
  if(state.envelope.triggerOn){for(const sh of k.shape){const v=state.voices.find(x=>x.id===sh.id);if(v&&!v.dead&&!v.releaseAt)v.triggerAt=state.audio.currentTime}}
 if(!fromLoop)phraseBank.capture({root,quality,mode:'smart'});
 if(k.record&&!fromLoop)recordStep({root,quality,mode:'smart',keyOrigin:arguments[3]||null});
  setStatus(NOTES[root]+' '+quality+' · smart chord · '+assigned.length+' voices');updateKeyboardStatus();
}
function recordStep(step){
 const k=state.keyboard, now=performance.now(), beatMs=60000/state.transport.bpm;
 if(k.recordLastAt!==null && k.sequence.length){
  // Inter-onset time becomes the preceding step's length, preserving the performance rhythm.
  k.sequence[k.sequence.length-1].beats=clamp((now-k.recordLastAt)/beatMs,.125,32);
 }
 const item={...step,beats:state.transport.beats,heldBeats:state.transport.beats};
 k.sequence.push(item);if(k.sequence.length>64)k.sequence.shift();
 k.recordLastAt=now;
 if(step.mode==='shape'&&step.key)k.recordHeld.set(step.key,{item,at:now,beatMs});
 if(step.mode==='smart'&&step.keyOrigin)k.recordHeld.set(step.keyOrigin,{item,at:now,beatMs});
 updateSequenceUI();
}
// Smart chord keys: A S D F G H J K are SCALE DEGREES, so a minor key
// plays i, ii°, III, iv, V, VI, VII, i. The accidentals are chromatic options.
const WHITE_DEGREES={a:0,s:1,d:2,f:3,g:4,h:5,j:6,k:7,l:8};
function smartHarmonyForKey(key){
  const rule=$('smartRule').value,scale=$('smartScale').value,tonic=state.root;
  if(rule==='fixed')return {root:((tonic+KEYBOARD[key])%12+12)%12,quality:state.quality};
  const white=WHITE_DEGREES[key];
  if(white!==undefined){
    const steps=scale==='major'?[0,2,4,5,7,9,11,12,14]:[0,2,3,5,7,8,10,12,14];
    const qualities=scale==='major'?['major','minor','minor','major','major','minor','dim','major','minor']:['minor','dim','major','minor','major','major','major','minor','dim'];
    return {root:(tonic+steps[white])%12,quality:qualities[white]};
  }
  return {root:(tonic+KEYBOARD[key])%12,quality:scale==='minor'?'minor':'major'};
}
function changeKeyboardOctave(amount){
 const k=state.keyboard;k.octave=clamp(k.octave+amount,2,6);$('octave').value=String(k.octave);
 updateKeyboardStatus();
 setStatus('Keyboard register C'+k.octave+' · press a chord key to play at this octave');
}
function triggerKey(key,fromLoop=false,step=null){
 state.visualChordAt=performance.now();
 const k=state.keyboard;if(!Object.hasOwn(KEYBOARD,key))return;
 startAudio();if(!state.audio)return;if(!k.enabled)setKeyboardEnabled(true);
 syncKeyboardScope();if(!k.shape.length){setStatus(k.scope==='selected'?'Select one or more voices for the keyboard first':'Draw or spawn a few voices first');return}
 if(!step&&k.mode==='smart'){
   const result=smartHarmonyForKey(key);
   playSmartChord(result.root,result.quality,fromLoop,key);
   k.lastKey=key;updateKeyboardStatus();return;
 }
 const delta=KEYBOARD[key]+((step?.octave??k.octave)-4)*12;
 k.playedChord=null;
 k.active=true;k.lastKey=key;k.transposition=delta;
 let count=0;
 for(const shape of k.shape){const v=state.voices.find(x=>x.id===shape.id&&!x.dead&&!x.releaseAt);if(!v)continue;
   const desired=shape.midi+delta;
   const octave=k.autoShuffle?shuffledOctave(desired,k.shuffleRange):0;
   assignKeyboardTarget(v,quantizePerformanceNote(desired+octave),'shape');
   v.basePan=clamp(shape.pan+(k.autoShuffle?(Math.random()-.5)*.5:0),-1,1);
   count++;
 }
 if(state.envelope.triggerOn){for(const sh of k.shape){const v=state.voices.find(x=>x.id===sh.id);if(v&&!v.dead&&!v.releaseAt)v.triggerAt=state.audio.currentTime}}
 if(!fromLoop)phraseBank.capture({key,octave:k.octave,mode:'shape'});
 if(k.record&&!fromLoop)recordStep({key,octave:k.octave,mode:'shape'});
 state.ripples.push({x:sky.width*.5,y:sky.height*.5,t:performance.now()});
 setStatus(KEY_LABELS[key]+(k.octave)+' · '+count+' sustained voices'+(k.autoShuffle?' · voicing shuffled':''));
 updateKeyboardStatus();
}
function chordSymbol(root,quality){
 const suffix={major:'',minor:'m',penta:'p',fifths:'5',maj7:'Δ7',min7:'m7',sus2:'s2',sus4:'s4',dim:'°'};
 return NOTES[root]+(suffix[quality]??quality);
}
function keyCaption(key,k){
 if(k.inputMode!=='chord')return midiName(clamp(quantizePerformanceNote(12*(k.octave+1)+KEYBOARD[key]),minMidi,maxMidi));
 if(k.mode==='smart'){
  const chord=smartHarmonyForKey(key);return chordSymbol(chord.root,chord.quality);
 }
 // A free shape may not name a chord. Match the actual snapped pitch classes
 // or show the interval instead of suggesting an unrelated harmonic quality.
 const delta=KEYBOARD[key]+(k.octave-4)*12;
 const pcs=new Set(k.shape.map(v=>Math.round(clamp(quantizePerformanceNote(v.midi+delta),minMidi,maxMidi))%12));
 for(const root of pcs)for(const [quality,notes] of Object.entries(toneTable)){
  if(pcs.size===notes.length&&notes.every(n=>pcs.has((root+n)%12)))return chordSymbol(root,quality);
 }
 return (delta>0?'+':'')+delta;
}
function updateKeyCaptions(){
 const k=state.keyboard;
 for(const el of document.querySelectorAll('.keys [data-key]')){
  const span=el.querySelector('span');if(!span)continue;
  const name=keyCaption(el.dataset.key,k);
  if(span.textContent!==name)span.textContent=name;
  el.setAttribute('aria-label',el.dataset.key.toUpperCase()+' · '+name+(/^[+-]?\d+$/.test(name)?' semitones':''));
 }
}
function updateKeyboardStatus(){
 document.dispatchEvent(new Event('keys:sync'));
  const k=state.keyboard;
  $('keyboardToggle').textContent=k.enabled?'⌨ Keyboard ON':'⌨ Enable Keyboard';
  $('keyboardToggle').classList.toggle('active',k.enabled);
  $('keyboardState').textContent=k.enabled?(k.lastKey?'Playing '+KEY_LABELS[k.lastKey]+k.octave+' · ': 'Ready · ')+k.shape.length+' voices · '+k.mode:'Keyboard off · draw your constellation first';
  $('shapeCount').textContent=k.shape.length+' captured';document.querySelectorAll('[data-kb-scope]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.kbScope===k.scope)));$('scopeHint').textContent=k.scope==='selected'?('Keyboard: '+state.voices.filter(v=>state.selected.has(v.id)&&!v.dead&&!v.releaseAt).length+' selected voices · others stay free'):'Keyboard uses all voices · selected voices take priority for single notes';
  const diatonic=$('smartRule').value==='diatonic';
  const isMinor=$('smartScale').value==='minor';
  $('smartReadout').textContent=diatonic?(isMinor?'A–K: i · ii° · III · iv · V · VI · VII · i':'A–K: I · ii · iii · IV · V · vi · vii° · I')+' · tonic '+NOTES[state.root]:'Fixed quality: '+(QUALITY_NAMES[state.quality]||state.quality)+' for every key';
  $('smartScale').disabled=!diatonic;
  updateKeyCaptions();
  document.querySelectorAll('[data-key]').forEach(el=>el.classList.toggle('lit',k.enabled&&k.inputMode==='chord'&&el.dataset.key===k.lastKey));
  $('recSequence').classList.toggle('active',k.record);
  $('recSequence').textContent=k.record?'● Recording chords':'● Record chords';
  $('playSequence').classList.toggle('active',k.playing);
  $('playSequence').textContent=k.paused?'▶ Resume loop':k.playing?'■ Stop loop':'▶ Play loop';
  updateSequenceUI();updateWorkstation();
}
function formatStep(step){const name=step.mode==='shape'&&step.key?('Key '+step.key.toUpperCase()):step.key&&!('root' in step)?('Key '+step.key.toUpperCase()):NOTES[step.root]+' '+(QUALITY_NAMES[step.quality]||step.quality);return name+(step.beats?' · '+(+step.beats.toFixed(2))+'b':'')+(Number.isFinite(step.heldBeats)?' (hold '+(+step.heldBeats.toFixed(2))+'b)':'')}
function reorderStep(from,to){const seq=state.keyboard.sequence;if(from===to||from<0||to<0||from>=seq.length||to>=seq.length)return;
 const [entry]=seq.splice(from,1);seq.splice(to,0,entry);
 if(state.keyboard.playing){stopSequence()}updateSequenceUI();updateWorkstation();setStatus('Chord steps reordered');
}
function openStepEditor(index){const s=state.keyboard.sequence[index];if(!s)return;
 state.transport.editor=index;const panel=$('inlineStepEditor');
 $('editStepRoot').value=String(s.root??state.root);$('editStepQuality').value=s.quality||state.quality;
 $('editStepBeats').value=String(s.beats??state.transport.beats);$('editStepHold').value=String(s.heldBeats??s.beats??state.transport.beats);updateStepDurationReadout();
 panel.hidden=false;updateWorkstation();
}
function updateSequenceUI(){const k=state.keyboard,elem=$('sequenceSteps');elem.classList.toggle('reverse-playback',!!k.reverseVisual);elem.replaceChildren();if(!k.sequence.length){elem.textContent='No recorded chords yet';return}
 k.sequence.forEach((s,i)=>{const b=document.createElement('button');b.className='step-tag'+(k.playing&&i===((k.stepIndex-1+k.sequence.length)%k.sequence.length)?' current':'');const stepNumber=document.createElement('small');stepNumber.textContent=String(i+1);b.append(stepNumber,document.createTextNode(formatStep(s)));b.title='Audition '+formatStep(s)+' · '+chordSeconds(s).toFixed(2)+' s';b.onclick=()=>triggerSequenceStep(s,true);elem.append(b)});
}
function triggerSequenceStep(step,fromLoop=true){
 if(!state.keyboard.enabled)setKeyboardEnabled(true);
 const k=state.keyboard;
 if(step.mode==='shape' || (step.key&&!('root' in step))){
  // Sequence steps own their interpretation, never the player's mode or register.
  if(fromLoop){k.heldKeys.add(step.key);k.loopHoldKey=step.key;k.loopGateDone=false;}
  triggerKey(step.key,fromLoop,step);
 }else{
  k.lastKey=null;
  playSmartChord(step.root,step.quality,fromLoop);
 }
}
function chordSeconds(step=null){const beats=step&&Number.isFinite(step.beats)?step.beats:state.transport.beats;return Math.max(.125,beats)*60/state.transport.bpm}
function updateTempoUI(){
 const sec=chordSeconds();state.keyboard.seconds=sec;
 $('tempoReadout').textContent=state.transport.bpm+' BPM · '+sec.toFixed(2)+' s/step';
 $('stepSecondsO').textContent=sec.toFixed(2)+' s/step';
 if($('mainBpm').value!==String(state.transport.bpm))$('mainBpm').value=String(state.transport.bpm);
 if($('mainBeats').value!==String(state.transport.beats))$('mainBeats').value=String(state.transport.beats);
 if(state.performance?.djDelay){refreshPerformanceAudio();refreshPerformanceUI();}
}
function stopSequence(){
 const k=state.keyboard;k.playing=false;k.paused=false;k.pausedElapsed=0;k.timer=null;if(k.loopHoldKey){releaseKeyboardKey(k.loopHoldKey);k.loopHoldKey=null}state.transport.stepStarted=0;state.transport.nextAt=0;
 $('transportCountdown').textContent='—';updateKeyboardStatus();
}
function sequenceAdvance(){
 const k=state.keyboard;if(!k.playing||k.paused||!k.sequence.length){stopSequence();return}
 const index=k.stepIndex%k.sequence.length,step=k.sequence[index];
 if(k.loopHoldKey){releaseKeyboardKey(k.loopHoldKey);k.loopHoldKey=null;}
 state.transport.selected=index;k.stepIndex=index+1;
 state.transport.stepStarted=performance.now();state.transport.nextAt=state.transport.stepStarted+chordSeconds(step)*1000;
 triggerSequenceStep(step,true);updateKeyboardStatus();
}
function pauseSequence(){
 const k=state.keyboard;if(!k.playing)return;
 if(k.paused){k.paused=false;state.transport.stepStarted=performance.now()-(k.pausedElapsed||0);state.transport.nextAt=state.transport.stepStarted+chordSeconds(k.sequence[(k.stepIndex-1+k.sequence.length)%k.sequence.length])*1000;k.pausedElapsed=0;setStatus('Sequence resumed');}
 else{k.pausedElapsed=Math.max(0,performance.now()-state.transport.stepStarted);k.paused=true;setStatus('Sequence paused');}
 updateKeyboardStatus();
}
function toggleSequence(){phraseBank.stop();
 const k=state.keyboard;if(k.playing){stopSequence();return}
 if(!k.sequence.length){ensureStarterSequence();if(!k.sequence.length){setStatus('Add or record chords first');return}}
 if(!k.enabled)setKeyboardEnabled(true);
 k.playing=true;k.paused=false;k.pausedElapsed=0;k.stepIndex=0;sequenceAdvance();
}
function transportTick(t){
 phraseBank.tick();
 const k=state.keyboard,tr=state.transport;
 if(k.playing){
  if(k.paused){$('transportCountdown').textContent='Ⅱ Paused';return}
  if(state.freeze){$('transportCountdown').textContent='❄ Held';return}
  const current=k.sequence[(k.stepIndex-1+k.sequence.length)%k.sequence.length];
  const dur=chordSeconds(current)*1000,elapsed=t-tr.stepStarted;
  if(k.loopHoldKey&&!k.loopGateDone){const gate=Math.min(dur,Math.max(0,Number(current?.heldBeats??current?.beats??state.transport.beats))*60000/state.transport.bpm);if(elapsed>=gate){releaseKeyboardKey(k.loopHoldKey);k.loopHoldKey=null;k.loopGateDone=true;}}
  if(elapsed>=dur){sequenceAdvance();}
  else if(!tr.lastDisplay||t-tr.lastDisplay>95){
   $('transportCountdown').textContent=Math.max(0,(dur-elapsed)/1000).toFixed(1)+(k.reverseVisual?' s ← next':' s → next');
   tr.lastDisplay=t;
  }
 }
}
$('keyboardToggle').onclick=()=>setKeyboardEnabled(!state.keyboard.enabled);
$('harmonicMode').onchange=e=>{state.keyboard.mode=e.target.value;document.querySelectorAll('[data-quick-harmony]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.quickHarmony===e.target.value)));const smart=e.target.value==='smart';$('modeHelp').textContent=smart?'Smart: A–K play harmonies in the selected key, or use one fixed chord quality. Z/X change octaves.':'Shape Drift: transpose captured intervals; hold to stay tuned, release to drift. Select voice scope on main screen.';state.keyboard.active=false;state.voices.forEach(v=>v.keyboardTarget=null);updateKeyboardStatus()};
document.querySelectorAll('[data-quick-harmony]').forEach(button=>button.addEventListener('click',()=>{$('harmonicMode').value=button.dataset.quickHarmony;$('harmonicMode').dispatchEvent(new Event('change',{bubbles:true}));}));
document.querySelectorAll('[data-quick-harmony]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.quickHarmony===state.keyboard.mode)));
$('xMapping').onchange=e=>{state.xMapping=e.target.value;updateWorkstation()};$('yMapping').onchange=e=>{state.yMapping=e.target.value;$('yMappingStatus').textContent=e.target.options[e.target.selectedIndex].text;updateWorkstation()};
for(const axis of ['x','y']){$(axis+'Depth').oninput=e=>{state[axis+'Depth']=Number(e.target.value)/100;$(axis+'DepthO').textContent=e.target.value+'%'}};

const WAVE_COLORS={pulse:'#4fffd3',sawtooth:'#ffac38',triangle:'#b68bff',sine:'#46b7ff',square:'#ff728c',softsaw:'#e3db80',organ:'#8ed5ff',pwm:'#72f36b',fm:'#ef82f5'};
const QUALITY_NAMES={minor:'Minor',major:'Major',penta:'Pentatonic',fifths:'Fifths',maj7:'Major 7',min7:'Minor 7',sus2:'Sus2',sus4:'Sus4',dim:'Diminished'};
for(let m=0;m<12;m++){const o=document.createElement('option');o.value=String(m);o.textContent=NOTES[m];$('editStepRoot').append(o)}
for(const key of Object.keys(QUALITY_NAMES)){const o=document.createElement('option');o.value=key;o.textContent=QUALITY_NAMES[key];$('editStepQuality').append(o)}
const instant=$('stepInstant');
instant.checked=readPreference('constil.stepInstant')!=='0';
$('stepSave').hidden=instant.checked;
instant.onchange=()=>{
 $('stepSave').hidden=instant.checked;
 try{localStorage.setItem('constil.stepInstant',instant.checked?'1':'0')}catch(_){/* session only */}
 if(instant.checked)applyLiveStepEdit();
};
$('stepSave').onclick=()=>{applyLiveStepEdit();$('inlineStepEditor').hidden=true;updateKeyboardStatus()};
function updateStepDurationReadout(){const beats=Number($('editStepBeats').value)||0,hold=Number($('editStepHold').value)||0,bpm=state.transport.bpm; $('editStepTime').textContent=(beats*60/bpm).toFixed(2)+'s total · '+(Math.min(hold,beats)*60/bpm).toFixed(2)+'s held';}
for(const id of ['editStepBeats','editStepHold'])$(id).addEventListener('input',updateStepDurationReadout);
// Live step edits update the sequence without restarting transport.
// A newly selected root/quality takes effect on the next trigger of that step.
function applyLiveStepEdit(){
 const i=state.transport.editor,seq=state.keyboard.sequence;
 if(i<0||i>=seq.length)return;
 const step=seq[i],beats=clamp(Number($('editStepBeats').value)||state.transport.beats,.125,32);
 const hold=clamp(Number($('editStepHold').value)||0,0,beats);
 step.beats=beats;step.heldBeats=hold;
 const root=Number($('editStepRoot').value),quality=$('editStepQuality').value;
 if(root!==(step.root??state.root)||quality!==(step.quality??state.quality)){
  step.root=root;step.quality=quality;step.mode='smart';delete step.keyOrigin;
 }
 updateSequenceUI();updateStepDurationReadout();
}
for(const id of ['editStepBeats','editStepHold','editStepRoot','editStepQuality']){
 $(id).addEventListener(id.startsWith('editStep')&&['editStepRoot','editStepQuality'].includes(id)?'change':'input',()=>{if(instant.checked)applyLiveStepEdit()});
}

$('stepRemove').onclick=()=>{const i=state.transport.editor;if(i>=0){state.keyboard.sequence.splice(i,1);if(state.keyboard.playing)stopSequence();}
 $('inlineStepEditor').hidden=true;updateKeyboardStatus();};
$('stepClose').onclick=()=>{$('inlineStepEditor').hidden=true};
$('mainX').onclick=()=>{const opts=['pan','filter','width','level','shimmer','grain'];const n=opts[(opts.indexOf(state.xMapping)+1)%opts.length];$('xMapping').value=n;$('xMapping').dispatchEvent(new Event('change'))};
$('mainY').onclick=()=>{const opts=['pitch','filter','level','shimmer','grain'];const n=opts[(opts.indexOf(state.yMapping)+1)%opts.length];$('yMapping').value=n;$('yMapping').dispatchEvent(new Event('change'))};
const MAP_LABELS={pan:'PAN',filter:'PAN + FILTER',width:'PAN + PULSE WIDTH',level:'PAN + LEVEL',shimmer:'PAN + SHIMMER',grain:'PAN + GRAIN'};
const mapMapHelp={pan:'Move dots left/right for stereo position.',filter:'Pan + per-voice filter, dark to bright.',width:'Pan + Pulse width (only Pulse voices).',level:'Pan + individual level.',shimmer:'Pan + shimmer send.',grain:'Pan + granular cloud send.'};
function buttonsFromOptions(selectId,targetId,labels,colors){const select=$(selectId),area=$(targetId);area.replaceChildren();for(const o of select.options){const b=document.createElement('button');b.type='button';b.dataset.value=o.value;b.textContent=labels?.[o.value]||o.textContent;b.style.setProperty('--sel',colors?.[o.value]||'#7edfd1');b.title=o.textContent;b.onclick=()=>{select.value=o.value;select.dispatchEvent(new Event('change',{bubbles:true}));updateWorkstation()};area.appendChild(b)}}
buttonsFromOptions('wave','waveButtons',{pulse:'● Pulse',sawtooth:'◢ Saw',triangle:'△ Triangle',sine:'∿ Sine',square:'▣ Square',softsaw:'▱ Soft Saw',organ:'♮ Organ',pwm:'≋ PWM',fm:'◈ FM'},WAVE_COLORS);
buttonsFromOptions('xMapping','mapButtons',{pan:'↔ Pan',filter:'◐ Filter',width:'≈ Width',level:'↕ Level',shimmer:'✧ Shimmer',grain:'◌ Grain'},{pan:'#7dddc1',filter:'#f3b77b',width:'#aa9aff',level:'#79c1fe',shimmer:'#ebacdf',grain:'#a2d0fc'});
buttonsFromOptions('quality','qualityButtons',QUALITY_NAMES,{minor:'#aa9aff',major:'#75e0bd',penta:'#efc178',fifths:'#75bfff',maj7:'#75e0bd',min7:'#aa9aff',sus2:'#f3b77b',sus4:'#f3b77b',dim:'#f18eaa'});
function activeNoteList(root,quality){return (toneTable[quality]||toneTable.minor).map(d=>NOTES[(root+d)%12]);}
function updateWorkstation(){
 window.__keyboardHarmony167?.();
 const k=state.keyboard;
 document.querySelectorAll('#waveButtons button').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.value===$('wave').value)));
 document.querySelectorAll('#qualityButtons button').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.value===state.quality)));
 document.querySelectorAll('#mapButtons button').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.value===state.xMapping)));
 $('xAxisLegend').textContent='↔ '+MAP_LABELS[state.xMapping]+'   ·   ↕ PITCH'+(state.yMapping==='pitch'?'':' + '+state.yMapping.toUpperCase());
 $('mainX').textContent='X · '+state.xMapping.toUpperCase();$('mainY').textContent='Y · '+state.yMapping.toUpperCase();
 $('mappingHelp').textContent=mapMapHelp[state.xMapping];
 let root=state.root,quality=state.quality;
 if(k.active&&!k.playedChord){$('nowChord').textContent='Drawn Shape · '+(k.lastKey?KEY_LABELS[k.lastKey]:`+${k.transposition}`);$('nowNotes').textContent='Transposed shape · then independent pitch drift · '+k.shape.length+' voices';}
 else{if(k.enabled&&k.active&&k.playedChord){root=k.playedChord.root;quality=k.playedChord.quality;} $('nowChord').textContent=NOTES[root]+' '+QUALITY_NAMES[quality];$('nowNotes').textContent=activeNoteList(root,quality).join(' · ')+' · '+state.voices.filter(v=>!v.dead&&!v.releaseAt).length+' sounding voices';}
 const stepCount=k.sequence.length;
 $('nowStep').textContent=k.paused?'PAUSED · '+(((k.stepIndex-1+stepCount)%stepCount)+1):k.playing?('STEP '+(((k.stepIndex-1+stepCount)%stepCount)+1)+' / '+stepCount):k.record?'● RECORDING':'MANUAL';
 $('nowMode').textContent=k.paused?'Loop paused':k.playing?'Loop running':k.enabled?(k.mode==='smart'?'Smart chord keyboard':'Drawn-shape keyboard'):'Keyboard off';
 const sequence=$('transportSteps');sequence.classList.toggle('reverse-playback',!!k.reverseVisual);sequence.setAttribute('aria-label',k.reverseVisual?'Chord sequence plays from right to left':'Chord sequence plays from left to right');sequence.replaceChildren();
 if(stepCount){k.sequence.forEach((s,i)=>{
  const chip=document.createElement('button');chip.className='step-pill'+(k.playing&&i===((k.stepIndex-1+stepCount)%stepCount)?' is-playing':'')+(state.transport.editor===i&&!$('inlineStepEditor').hidden?' selected-step':'');
  chip.setAttribute('aria-current',chip.classList.contains('is-playing')?'step':'false');
  chip.textContent=(i+1)+' · '+formatStep(s);
  
  chip.title=formatStep(s)+' · '+chordSeconds(s).toFixed(2)+' s · Drag to reorder · click to edit'+(Number.isFinite(s.heldBeats)?' · held '+s.heldBeats.toFixed(2)+' beats':'');chip.draggable=true;
  chip.onclick=()=>openStepEditor(i);
  chip.ondragstart=e=>{state.transport.dragged=i;e.dataTransfer.setData('text/plain',String(i));e.dataTransfer.effectAllowed='move'};
  chip.ondragover=e=>{e.preventDefault();chip.classList.add('drop-hover')};
  chip.ondragleave=()=>chip.classList.remove('drop-hover');
  chip.ondrop=e=>{e.preventDefault();chip.classList.remove('drop-hover');const from=Number(e.dataTransfer.getData('text/plain'));reorderStep(from,i)};
  sequence.append(chip);
 })}else{const chip=document.createElement('span');chip.className='step-pill';chip.textContent='Empty · ＋ Step, Record, or load a template';sequence.append(chip)}
 $('mainPlay').dataset.symbol=k.playing&&!k.paused?'■':'▶';
 $('mainPlay').title=k.paused?'Resume sequence':k.playing?'Stop sequence':'Play sequence';
 $('mainPlay').setAttribute('aria-pressed',String(k.playing&&!k.paused));
 $('mainRecord').setAttribute('aria-pressed',String(k.record));
 for(const [id,label,mark] of [['mainPlay',$('mainPlay').title,$('mainPlay').dataset.symbol],['mainRecord',k.record?'End chord recording':'Record chords','●'],['mainAdd','Add current chord','＋'],['sequenceReverse','Reverse sequence','⇄'],['sequenceShuffle','Shuffle steps','⤨'],['harmonyQuickPause',k.paused?'Resume sequence':'Pause sequence',k.paused?'▶':'Ⅱ'],['harmonyQuickStop','Stop sequence','■']]){
  const el=$(id);if(!el)continue;
  el.setAttribute('aria-label',label);el.dataset.symbol=mark;el.title=label;
  if(id==='sequenceReverse'||id==='sequenceShuffle')el.disabled=k.sequence.length<2;
 }
 $('mainPlay').textContent=k.paused?'▶ Resume':k.playing?'■ Stop':'▶ Play';$('mainPlay').classList.toggle('active',k.playing);window.__harmonyQuickRefresh?.();
 $('mainRecord').classList.toggle('active',k.record);$('mainRecord').title='Chord changes, durations and key holds only; voice placement and motion are not recorded';$('mainRecord').textContent=k.record?'● CHORD REC ON':'● Chord Rec';
 $('motionOwner').textContent=state.freeze?'Pitch paused':k.active?'Keyboard chord · settle / drift':'Pitch: gravity + organic drift';
 const selected=state.voices.filter(v=>state.selected.has(v.id)&&!v.dead&&!v.releaseAt);
 const first=selected[0];
 if(first&&document.activeElement?.tagName!=='INPUT'){
  const values={sculptLevel:first.level*100,sculptFilter:first.tone*100,sculptWidth:first.width*100,sculptShimmer:first.shimmer*100,sculptGrain:first.grain*100,sculptDriftDepth:first.driftDepth*100,sculptDriftSpeed:first.driftSpeed*100};
  for(const [id,val] of Object.entries(values)){const input=$(id);if(input){input.value=String(Math.round(val));const out=input.closest('.drag-value')?.querySelector('output');if(out)out.textContent=Math.round(val)+'%';}}
 }
 document.querySelectorAll('[data-motion-path]').forEach(b=>b.classList.toggle('active',!!first&&selected.every(v=>v.driftPath===b.dataset.motionPath)));
 const ins=$('voiceInspector');ins.replaceChildren();const info=[['Selection',selected.length+' voice'+(selected.length===1?'':'s')],['Waveforms',[...new Set(selected.map(v=>v.wave))].map(w=>w==='sawtooth'?'Saw':w).join(', ')||'—'],['Pitch',selected.length===1?midiName(selected[0].midi):selected.length?'Multiple notes':'—'],['Level',selected.length===1?selected[0].level.toFixed(2):selected.length?'Mixed':'—'],['Filter',selected.length===1?selected[0].tone.toFixed(2)+'×':selected.length?'Mixed':'—'],['X gesture',MAP_LABELS[state.xMapping]],['Pan',selected.length===1?selected[0].pan.toFixed(2):selected.length?'Mixed':'—'],['Pulse width',selected.length===1?(selected[0].wave==='pulse'?selected[0].width.toFixed(2):'Not Pulse'):selected.length?'Mixed':'—'],['Shimmer send',selected.length===1?Math.round(selected[0].shimmer*100)+'%':selected.length?'Mixed':'—'],['Granular send',selected.length===1?Math.round(selected[0].grain*100)+'%':selected.length?'Mixed':'—'],['Drift depth',selected.length===1?Math.round(selected[0].driftDepth*100)+'%':selected.length?'Mixed':'—'],['Drift speed',selected.length===1?Math.round(selected[0].driftSpeed*100)+'%':selected.length?'Mixed':'—'],['Movement',selected.length===1?selected[0].driftPath:selected.length?'Mixed':'—'],['Pitch engine',selected.length===1?selected[0].pitchMode:selected.length?'Multiple':'—'],['Anchor note',selected.length===1?midiName(selected[0].base):selected.length?'Multiple':'—']];for(const [a,b] of info){const box=document.createElement('div');box.className='inspector-item';const small=document.createElement('small');small.textContent=a;const strong=document.createElement('strong');strong.textContent=b;box.append(small,strong);ins.appendChild(box)}
}
function thinVoices(arr){const live=arr.filter(v=>!v.dead&&!v.releaseAt).sort((a,b)=>a.midi-b.midi);if(live.length<=1){setStatus('Nothing to thin');return}live.filter((v,i)=>i%2===1).forEach(releaseVoice);setStatus('Thinned '+Math.floor(live.length/2)+' voices · long release');updateWorkstation()}
$('selectAll').onclick=()=>{state.voices.filter(v=>!v.dead&&!v.releaseAt).forEach(v=>state.selected.add(v.id));updateCount()};
$('selectCluster').onclick=()=>{const v=state.voices.find(v=>state.selected.has(v.id));if(!v){setStatus('Select a voice first');return}state.voices.filter(x=>x.group===v.group&&!x.dead&&!x.releaseAt).forEach(x=>state.selected.add(x.id));updateCount()};
$('clearSelection').onclick=()=>{state.selected.clear();updateCount()};
$('thinSelected').onclick=()=>thinVoices(state.voices.filter(v=>state.selected.has(v.id)));
function thinAllClustersRandomly(){
 const groups=new Map();
 for(const v of state.voices){
  if(v.dead||v.releaseAt)continue;
  if(!groups.has(v.group))groups.set(v.group,[]);
  groups.get(v.group).push(v);
 }
 let released=0,affected=0;
 for(const group of groups.values()){
  if(group.length<1)continue;
  if(group.length===1&&!constellationGroups.has(group[0].group))continue;
  // Keep thinning right down to the last voice, with the normal release fade.
  const shuffled=group.slice();
  for(let i=shuffled.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[shuffled[i],shuffled[j]]=[shuffled[j],shuffled[i]]}
  const n=Math.max(1,Math.ceil(shuffled.length/2));
  for(let i=0;i<n;i++){releaseVoice(shuffled[i]);released++}
  affected++;
 }
 setStatus(released?'Randomly thinned '+released+' voices across '+affected+' clusters':'No active voices to thin');
 updateCount();updateWorkstation();
}
$('quickThinCluster').onclick=thinAllClustersRandomly;
$('thinClusters').onclick=thinAllClustersRandomly;
$('wave').onchange=updateWorkstation;
$('edgeEcho').onchange=e=>{state.edgeEchoOn=e.target.checked;updateWorkstation()};
$('freezeMode').onchange=()=>{const wasFrozen=state.freeze;state.freeze=false;state.fx.hold=false;setGranularHold(false);synchronizeFreezeTransport(wasFrozen);$('freeze').textContent='❄ Freeze';$('freeze').classList.remove('active')};
function updateFxFaderUI(){
 const slots=[['fx1Slot',state.fx.shimmer?state.fx.shimmerAmount:0],['fx2Slot',state.fx.grain?state.fx.grainAmount:0],['plateSlot',state.fx.reverbAmount],['fx4Slot',state.fx.rootSubAmount||0]];
 for(const [id,val] of slots){const el=$(id);if(!el)continue;const pct=Math.round(Math.max(0,Math.min(1,val))*100);el.style.setProperty('--fill',pct+'%');el.setAttribute('aria-valuenow',String(pct));el.querySelector('.fx-pct').textContent=pct+'%';}
}
function setFxAmount(slot,percentage){
 const value=Math.max(0,Math.min(1,percentage/100));
 if(slot==='sub'){state.fx.rootSubAmount=value; if(state.rootSub&&state.audio)state.rootSub.gain.gain.setTargetAtTime(value*.145*(state.voices.some(v=>!v.dead&&!v.releaseAt)?1:0),state.audio.currentTime,.22);}
 else if(slot==='shimmer'){
  state.fx.shimmerAmount=value;state.fx.shimmer=value>0;
  $('shimmerOn').checked=state.fx.shimmer;$('shimmerAmount').value=Math.round(value*100);$('shimmerAmountO').textContent=Math.round(value*100)+'%';
 }else if(slot==='grain'){
  state.fx.grainAmount=value;state.fx.grain=value>0;
  $('grainOn').checked=state.fx.grain;$('grainAmount').value=Math.round(value*100);$('grainAmountO').textContent=Math.round(value*100)+'%';
 }else{
  state.fx.reverbAmount=value;const inPanel=$('reverbMix');if(inPanel){inPanel.value=Math.round(value*100);inPanel.dispatchEvent(new Event('input'))}else refreshFxParameters();
 }
 updateFxFaderUI();
}
for(const el of document.querySelectorAll('[data-fx-fader]')){
 const slot=el.dataset.fxFader;
 const move=e=>{const r=el.getBoundingClientRect();setFxAmount(slot,(e.clientX-r.left)/r.width*100)};
 el.addEventListener('pointerdown',e=>{if(e.button!==0)return;el.setPointerCapture(e.pointerId);move(e);e.preventDefault()});
 el.addEventListener('pointermove',e=>{if(el.hasPointerCapture(e.pointerId))move(e)});
 el.addEventListener('keydown',e=>{const old=Number(el.getAttribute('aria-valuenow'));const delta=(e.key==='ArrowRight'||e.key==='ArrowUp')? (e.shiftKey?10:2):(e.key==='ArrowLeft'||e.key==='ArrowDown')?-(e.shiftKey?10:2):null;if(delta!==null){e.preventDefault();setFxAmount(slot,old+delta)}else if(e.key==='Home'||e.key==='End'){e.preventDefault();setFxAmount(slot,e.key==='Home'?0:100)}});
}
// v6.86 · make DRY a one-way, repeatable zeroing action, not an FX bypass or mute.
$('fxDryAll').addEventListener('click',()=>{
 for(const name of ['shimmer','grain','plate','sub'])setFxAmount(name,0);
 const resetInput=(id,value)=>{const el=$(id);if(!el)return;el.value=String(value);el.dispatchEvent(new Event('input',{bubbles:true}));};
 resetInput('djFilter',0);
 resetInput('perfDelayMix',0);
 resetInput('sweepTailAmount',0);
 // Edge echo is also an effect; disable its send without changing other tonal parameters.
 resetInput('echoAmount',0);
 state.edgeEchoAmount=0;
 refreshPerformanceAudio();refreshPerformanceUI();refreshFxParameters();updateFxFaderUI();
 setStatus('DRY · effect sends and performance echoes at zero (existing tails fade)');
});
$('djFilter').oninput=e=>{window.__stopFilterSweep?.();state.performance.filter=Number(e.target.value);refreshPerformanceAudio();refreshPerformanceUI()};
$('djFilter').ondblclick=()=>{window.__stopFilterSweep?.();state.performance.filter=0;refreshPerformanceAudio();refreshPerformanceUI()};
$('perfDelayMix').oninput=e=>{state.performance.delayMix=Number(e.target.value)/100;refreshPerformanceAudio();refreshPerformanceUI()};
$('perfDelayFeedback').oninput=e=>{state.performance.delayFeedback=Number(e.target.value)/100;refreshPerformanceAudio();refreshPerformanceUI()};
$('perfDelayDivision').onchange=e=>{state.performance.division=Number(e.target.value);refreshPerformanceAudio();refreshPerformanceUI()};
$('sweepTailAmount').oninput=e=>{state.performance.sweepTailAmount=Number(e.target.value)/100;refreshPerformanceAudio();refreshPerformanceUI()};
$('sweepTailFeedback').oninput=e=>{state.performance.sweepTailFeedback=Number(e.target.value)/100;refreshPerformanceAudio();refreshPerformanceUI()};
$('mainBpm').addEventListener('change',()=>{refreshPerformanceAudio();refreshPerformanceUI()});
refreshPerformanceUI();
$('shimmerOn').onchange=e=>{state.fx.shimmer=e.target.checked;if(state.fx.shimmer&&state.fx.shimmerAmount===0){state.fx.shimmerAmount=.10;$('shimmerAmount').value=10;$('shimmerAmountO').textContent='10%'}updateFxFaderUI()};
$('grainOn').onchange=e=>{state.fx.grain=e.target.checked;if(state.fx.grain&&state.fx.grainAmount===0){state.fx.grainAmount=.08;$('grainAmount').value=8;$('grainAmountO').textContent='8%'}updateFxFaderUI()};
$('shimmerAmount').oninput=e=>{state.fx.shimmerAmount=Number(e.target.value)/100;state.fx.shimmer=state.fx.shimmerAmount>0;$('shimmerOn').checked=state.fx.shimmer;$('shimmerAmountO').textContent=e.target.value+'%';updateFxFaderUI()};
$('grainAmount').oninput=e=>{state.fx.grainAmount=Number(e.target.value)/100;state.fx.grain=state.fx.grainAmount>0;$('grainOn').checked=state.fx.grain;$('grainAmountO').textContent=e.target.value+'%';updateFxFaderUI()};
state.fx.shimmer=$('shimmerOn').checked;state.fx.grain=$('grainOn').checked;state.fx.plateOn=true;updateFxFaderUI();
$('echoAmount').oninput=e=>{state.edgeEchoAmount=Number(e.target.value)/100;$('echoAmountO').textContent=e.target.value+'%'};
$('quantizeShape').onchange=()=>{if(state.keyboard.shape.length){captureShape(false)}setStatus($('quantizeShape').checked?'Drawn shapes quantized to semitones':'Microtonal shape intervals preserved')};
$('lockChord').onchange=()=>{setStatus($('lockChord').checked?'Smart chords locked to notes':'Expressive smart chord drift enabled');updateWorkstation()};
const progressionTemplates={
 epic:{name:'Epic ascent',degrees:[0,8,3,10],qualities:['minor','major','major','major'],description:'Wide cinematic minor progression: i – VI – III – VII'},
 heroic:{name:'Heroic lift',degrees:[0,7,9,5],qualities:['major','major','minor','major'],description:'An uplifting hook: I – V – vi – IV'},
 dark:{name:'Dark resolve',degrees:[0,5,8,7],qualities:['minor','minor','major','major'],description:'Tension and dramatic pull: i – iv – VI – V'},
 dream:{name:'Floating dream',degrees:[0,4,9,5],qualities:['maj7','min7','min7','maj7'],description:'Shimmering extended chords: Imaj7 – iii7 – vi7 – IVmaj7'},
 suspense:{name:'Suspense',degrees:[0,1,0,7],qualities:['minor','major','minor','major'],description:'A half-step surprise: i – ♭II – i – V'},
 modal:{name:'Wide horizon',degrees:[0,10,8,10],qualities:['minor','major','major','major'],description:'A spacious modal minor palette: i – ♭VII – ♭VI – ♭VII'},
 nebula:{name:'Nebula orbit',degrees:[0,5,10,3],qualities:['min7','maj7','major','maj7'],description:'Open orbit with hazy seventh chords: i7 – IVmaj7 – ♭VII – ♭IIImaj7'},
 dusk:{name:'Dusk spiral',degrees:[0,8,5,7],qualities:['minor','maj7','minor','major'],description:'Descending minor colors and a dominant turnaround'},
 glass:{name:'Glass cathedral',degrees:[0,7,5,0],qualities:['sus2','sus4','maj7','maj7'],description:'Suspended fifths landing on a luminous major seventh'},
 eclipse:{name:'Eclipse',degrees:[0,1,6,7],qualities:['minor','major','major','major'],description:'Chromatic lift and tritone tension'},
 drift:{name:'Slow drift',degrees:[0,3,10,5],qualities:['min7','maj7','major','sus2'],description:'Ambient minor sevenths with a suspended exit'},
 sunrise:{name:'First light',degrees:[0,5,2,7],qualities:['maj7','maj7','minor','sus4'],description:'Warm major sevenths and spacious suspension'},
 pulse:{name:'Pulse engine',degrees:[0,7,8,7,5,7],qualities:['minor','minor','major','minor','minor','major'],description:'Six-step repeating pulse with a minor center'},
 starlit:{name:'Starlit waltz',degrees:[0,9,5,7,4,5],qualities:['major','minor','major','major','minor','major'],description:'Six-step nocturnal major progression'},
 gravitywell:{name:'Gravity well',degrees:[0,6,1,7],qualities:['minor','major','major','major'],description:'Dark chromatic and tritone pulls'},
 home:{name:'Long way home',degrees:[0,4,5,7,9,5,7,0],qualities:['major','minor','maj7','sus4','minor','major','major','major'],description:'Eight-chord journey through a gentle major center'}
};
for(let i=0;i<12;i++){const o=document.createElement('option');o.value=i;o.textContent=NOTES[i];$('presetRoot').append(o)}
// All template entry points use the same replacement gate. Compare both
// identity and contents so importing a project invalidates a prior clean load.
let templateSnapshot=null;
const replaceDialog=document.createElement('dialog');
replaceDialog.id='replaceProgression';
replaceDialog.innerHTML='<form method="dialog"><p id="replacementQuestion"></p><button value="keep" autofocus>Keep sequence</button> <button value="replace">Replace steps</button></form>';
replaceDialog.setAttribute('aria-labelledby','replacementQuestion');document.body.append(replaceDialog);
function requestTemplate(key,play=false){
 const k=state.keyboard,steps=k.sequence,signature=JSON.stringify(steps);
 const tonic=$('presetRoot').value;
 const apply=()=>{
  $('progressionPreset').value=key;
  if($('harmonyQuickPreset'))$('harmonyQuickPreset').value=key;
  loadTemplate(key,Number(tonic));
  templateSnapshot={steps:k.sequence,signature:JSON.stringify(k.sequence)};
  if(play)toggleSequence();
 };
 if(replaceDialog.open)return;
 if(!k.record&&(!steps.length||(!k.playing&&templateSnapshot?.steps===steps&&templateSnapshot.signature===signature))){apply();return}
 $('replacementQuestion').textContent='Replace '+steps.length+' steps with '+progressionTemplates[key].name+' in '+NOTES[Number(tonic)]+'?';
 replaceDialog.returnValue='keep';
 replaceDialog.onclose=()=>{
  if(replaceDialog.returnValue!=='replace')return;
  if(steps!==k.sequence||signature!==JSON.stringify(steps)){setStatus('Sequence changed · choose the template again');return}
  apply();
 };
 replaceDialog.showModal();
}
$('loadPreset').onclick=()=>requestTemplate($('progressionPreset').value);
$('presetRoot').title='Tonic for the next template load · current steps stay unchanged';
let starterSequenceConsidered=false;
function ensureStarterSequence(){if(starterSequenceConsidered)return;starterSequenceConsidered=true;if(!state.keyboard.sequence.length&&!state.keyboard.record)requestTemplate('epic');}
function loadTemplate(key,root){const t=progressionTemplates[key],k=state.keyboard;stopSequence();k.record=false;k.recordHeld.clear();state.transport.editor=-1;$('inlineStepEditor').hidden=true;k.sequence=t.degrees.map((d,i)=>({root:(root+d)%12,quality:t.qualities[i]}));if(k.reverseVisual)k.sequence.reverse();k.stepIndex=0;updateKeyboardStatus();$('templateDescription').textContent=t.description+' · loaded '+k.sequence.length+' steps. Press Play loop.';setStatus(t.name+' progression loaded')};
$('progressionPreset').onchange=()=>{$('templateDescription').textContent=progressionTemplates[$('progressionPreset').value].description};
$('addStep').onclick=()=>{recordStep({root:state.root,quality:state.quality});setStatus('Added '+NOTES[state.root]+' '+state.quality+' to progression')};
$('captureShape').onclick=()=>captureShape(true);
$('recSequence').onclick=()=>{phraseBank.stop();const k=state.keyboard,kWasRecording=k.record;k.record=!k.record;
 if(k.record){stopSequence();k.recordLastAt=null;k.recordHeld.clear()}
 else if(kWasRecording){
  const now=performance.now(), beatMs=60000/state.transport.bpm;
  if(k.recordLastAt!==null&&k.sequence.length){k.sequence[k.sequence.length-1].beats=clamp((now-k.recordLastAt)/beatMs,.125,32)}
  for(const [key,hold] of k.recordHeld){hold.item.heldBeats=clamp((now-hold.at)/hold.beatMs,.05,32)}
  k.recordLastAt=null;k.recordHeld.clear();updateSequenceUI();
 }updateKeyboardStatus()};
$('playSequence').onclick=toggleSequence;$('mainPlay').onclick=toggleSequence;$('mainRecord').onclick=()=>{$('recSequence').click()};$('mainAdd').onclick=()=>{$('addStep').click()};
// Rearrange upcoming chords without restarting an active transport clock.
function permuteSequence(mode){
 const k=state.keyboard,seq=k.sequence;if(seq.length<2){setStatus('Add at least two chord steps');return;}
 const current=k.playing?seq[(k.stepIndex-1+seq.length)%seq.length]:null;
 if(mode==='reverse'){seq.reverse();k.reverseVisual=!k.reverseVisual;}else{
   for(let i=seq.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[seq[i],seq[j]]=[seq[j],seq[i]];}
 }
 state.transport.editor=-1;$('inlineStepEditor').hidden=true;
 if(current){const i=seq.indexOf(current);k.stepIndex=(i+1)%seq.length;state.transport.selected=i;}
 else{k.stepIndex=0;state.transport.selected=-1;}
 updateKeyboardStatus();$('sequenceReverse').classList.toggle('active',!!k.reverseVisual);$('sequenceReverse').setAttribute('aria-pressed',String(!!k.reverseVisual));$('sequenceReverse').textContent=k.reverseVisual?'← Reverse ON':'⇄ Reverse';setStatus(mode==='reverse'?(k.reverseVisual?'Reverse playback · right to left':'Forward playback · left to right'):'Chord order shuffled');
}
$('sequenceReverse').onclick=()=>permuteSequence('reverse');
$('sequenceShuffle').onclick=()=>permuteSequence('shuffle');
$('clearSequence').onclick=()=>{stopSequence();state.keyboard.sequence=[];state.keyboard.record=false;state.keyboard.recordLastAt=null;state.keyboard.recordHeld.clear();state.transport.editor=-1;$('inlineStepEditor').hidden=true;updateKeyboardStatus();setStatus('All chord steps cleared')};$('mainClearSequence').onclick=()=>{$('clearSequence').click()};
$('octave').onchange=e=>{state.keyboard.octave=Number(e.target.value);updateKeyboardStatus()};
$('smartRule').onchange=updateKeyboardStatus;$('smartScale').onchange=updateKeyboardStatus;
$('shuffleOnKey').onchange=e=>{state.keyboard.autoShuffle=e.target.checked;updateKeyboardStatus()};
$('shuffleRange').onchange=e=>{state.keyboard.shuffleRange=Number(e.target.value)};
function setChordBloom(value){
 const amount=clamp(Number(value)||0,0,100);
 state.keyboard.bloom=amount/100;
 $('mainChordBloom').value=String(amount);
 $('keyboardBloom').value=String(amount);
 const label=amount===0?'OFF':amount+'%';
 $('mainChordBloomO').textContent=label;
 $('keyboardBloomO').textContent=label;
 $('mobileBloom').value=String(amount);$('mobileBloomReadout').textContent=label;
 const track=$('mobileBloomTrack');
 if(track){$('mobileBloomFill').style.width=amount+'%';$('mobileBloomThumb').style.left=amount+'%';track.setAttribute('aria-valuenow',String(amount));track.setAttribute('aria-valuetext',label);}
}
$('mainChordBloom').addEventListener('input',e=>setChordBloom(e.target.value));
$('keyboardBloom').addEventListener('input',e=>setChordBloom(e.target.value));
// The mobile control uses a dedicated touch-friendly track; the hidden input keeps legacy synchronization.
const bloomTrack=$('mobileBloomTrack');
function mobileBloomAt(clientX){const rect=bloomTrack.getBoundingClientRect();if(rect.width>0)setChordBloom(Math.round(Math.max(0,Math.min(1,(clientX-rect.left)/rect.width))*100));}
let bloomDragging=false;
bloomTrack.addEventListener('pointerdown',e=>{bloomDragging=true;try{bloomTrack.setPointerCapture(e.pointerId)}catch(_){}mobileBloomAt(e.clientX);e.preventDefault()});
bloomTrack.addEventListener('pointermove',e=>{if(bloomDragging)mobileBloomAt(e.clientX)});
for(const type of ['pointerup','pointercancel','lostpointercapture'])bloomTrack.addEventListener(type,()=>{bloomDragging=false});
// Older iOS Safari builds sometimes do not deliver pointer events reliably on dragged controls.
let bloomTouch=false;
bloomTrack.addEventListener('touchstart',e=>{bloomTouch=true;if(e.touches.length)mobileBloomAt(e.touches[0].clientX);e.preventDefault()},{passive:false});
bloomTrack.addEventListener('touchmove',e=>{if(bloomTouch&&e.touches.length)mobileBloomAt(e.touches[0].clientX);e.preventDefault()},{passive:false});
for(const type of ['touchend','touchcancel'])bloomTrack.addEventListener(type,()=>{bloomTouch=false});
bloomTrack.addEventListener('keydown',e=>{let v=Number($('mobileBloom').value)||0;if(e.key==='ArrowRight'||e.key==='ArrowUp')v+=2;else if(e.key==='ArrowLeft'||e.key==='ArrowDown')v-=2;else if(e.key==='Home')v=0;else if(e.key==='End')v=100;else return;setChordBloom(v);e.preventDefault()});
setChordBloom(52);
function setChordTransition(value){
 const ticks=clamp(Number(value),0,500);
 state.keyboard.glide=ticks/100;
 $('keyboardGlide').value=String(ticks);
 $('mainChordGlide').value=String(ticks);
 const time=ticks===0?'INSTANT':state.keyboard.glide.toFixed(2)+' s';
 $('keyboardGlideO').textContent=time;
 $('mainChordGlideO').textContent=time;
}
$('keyboardGlide').oninput=e=>setChordTransition(e.target.value);
$('mainChordGlide').oninput=e=>setChordTransition(e.target.value);
setChordTransition(state.keyboard.glide*100);
$('mainBpm').oninput=e=>{state.transport.bpm=clamp(Number(e.target.value)||90,30,240);updateTempoUI()};$('mainBeats').onchange=e=>{state.transport.beats=Number(e.target.value);updateTempoUI()};updateTempoUI();
// Trackpad-first tempo wheel: vertical movement changes BPM; click opens exact numeric typing.
(()=>{const wheel=$('tempoWheel'),entry=$('mainBpm'),value=$('tempoWheelText');let gesture=null;
 const setBpm=n=>{state.transport.bpm=Math.round(clamp(n,30,240));updateTempoUI();};
 const paint=()=>{value.textContent=String(state.transport.bpm);wheel.setAttribute('aria-valuenow',String(state.transport.bpm));};
 const originalUpdate=updateTempoUI; // Existing BPM and synced FX updates share one source.
 wheel.addEventListener('pointerdown',e=>{if(e.button!==0)return;gesture={y:e.clientY,bpm:state.transport.bpm,dragged:false};wheel.setPointerCapture(e.pointerId);e.preventDefault();});
 wheel.addEventListener('pointermove',e=>{if(!gesture||!wheel.hasPointerCapture(e.pointerId))return;const delta=gesture.y-e.clientY;if(Math.abs(delta)>3)gesture.dragged=true;if(gesture.dragged){setBpm(gesture.bpm+delta*(e.shiftKey?.2:1));paint();}});
 wheel.addEventListener('pointerup',e=>{if(!gesture)return;const clicked=!gesture.dragged;gesture=null;if(clicked){entry.hidden=false;wheel.hidden=true;entry.value=state.transport.bpm;entry.focus();entry.select();}});
 wheel.addEventListener('pointercancel',()=>gesture=null);
 wheel.addEventListener('keydown',e=>{if(e.key==='ArrowUp'||e.key==='ArrowDown'){e.preventDefault();setBpm(state.transport.bpm+(e.key==='ArrowUp'?1:-1)*(e.shiftKey?10:1));paint()}else if(e.key==='Enter'||e.key===' '){e.preventDefault();entry.hidden=false;wheel.hidden=true;entry.focus();entry.select();}});
 entry.addEventListener('input',paint);
 const close=()=>{entry.hidden=true;wheel.hidden=false;paint()};
 entry.addEventListener('change',()=>{setBpm(Number(entry.value)||90);close()});
 entry.addEventListener('blur',close);entry.addEventListener('keydown',e=>{if(e.key==='Enter'){entry.blur()}else if(e.key==='Escape'){entry.value=state.transport.bpm;entry.blur()}});
 // Paint the BPM readout during sequencer and preset changes too.
 new MutationObserver(paint).observe($('tempoReadout'),{childList:true,characterData:true,subtree:true});paint();
})();
document.querySelectorAll('[data-key]').forEach(button=>{
 button.addEventListener('pointerdown',()=>{const key=button.dataset.key;if(state.keyboard.inputMode==='adsr')playLiveAdsr(60+KEYBOARD[key]+(state.keyboard.octave-4)*12,'kbd'+key);else if(state.keyboard.inputMode==='single')playSingleNote(60+KEYBOARD[key]+(state.keyboard.octave-4)*12,'kbd'+key);else{state.keyboard.heldKeys.add(key);triggerKey(key)}});
 const up=()=>{const key=button.dataset.key;if(state.keyboard.inputMode==='adsr')stopLiveAdsr('kbd'+key);else if(state.keyboard.inputMode==='single')stopSingleNote('kbd'+key);else releaseKeyboardKey(key)};
 button.addEventListener('pointerup',up);button.addEventListener('pointercancel',up);button.addEventListener('pointerleave',up);
});
// The key cap marks the finger. Dots follow the sounding pitches after scale snap.
const playedKeys=new Set();
document.addEventListener('keys:perform',e=>playedKeys.add(e.detail));
window.addEventListener('keyup',e=>playedKeys.delete(e.key.toLowerCase()),true);
window.addEventListener('blur',()=>playedKeys.clear());
const keyCaps=[...document.querySelectorAll('.keys [data-key]')];
for(const cap of keyCaps){
 cap.addEventListener('pointerdown',()=>playedKeys.add(cap.dataset.key));
 for(const name of ['pointerup','pointercancel','pointerleave'])cap.addEventListener(name,()=>playedKeys.delete(cap.dataset.key));
}
setInterval(()=>{
 if(document.hidden||!keyCaps[0]?.getClientRects().length)return;
 const k=state.keyboard,pitches=new Set(),ids=new Set();
 const members=k.inputMode==='chord'&&k.active&&k.playedChord?new Set(toneTable[k.playedChord.quality].map(n=>(n+k.playedChord.root)%12)):null;
 for(const x of soloNotes.values())for(const id of x.ids)ids.add(id);
 for(const list of liveAdsrNotes.values())for(const id of list)ids.add(id);
 for(const v of state.voices)if(!v.dead&&!v.releaseAt&&(ids.has(v.id)||k.inputMode==='chord'&&k.active))pitches.add(Math.round(v.midi));
 for(const cap of keyCaps){
  const key=cap.dataset.key,n=KEYBOARD[key]+k.octave*12+12;
  cap.classList.toggle('pressedNote',playedKeys.has(key)||midiHeld(key));
  cap.classList.toggle('soundingNote',pitches.has(n));
  cap.classList.toggle('memberNote',!!members?.has(n%12));
 }
},60);
const soloNotes=new Map();
let soloLeadVoiceId=null;
let soloGroupShape=null;
const liveAdsrNotes=new Map();
let melodyGain=1; // session performance trim, upstream of the existing smoothed voice gains
const liveAdsrSettings={voicing:'notes',attack:.15,decay:.65,sustain:.80,release:2.5};
// Optional performance keyboard scale lock (OFF on launch).
// Scale snap is read from the live control, and remains OFF until enabled.
function performanceScale(){
 const kind=$('smartRule')?.value==='diatonic'?$('smartScale')?.value:(['major','maj7','sus2','sus4'].includes(state.quality)?'major':state.quality);
 return kind==='major'?[0,2,4,5,7,9,11]:kind==='penta'?[0,2,4,7,9]:[0,2,3,5,7,8,10];
}
function quantizePerformanceNote(midi){
 if(!$('keyboardScaleLock')?.checked)return midi;
 const scale=performanceScale();let best=midi,dist=Infinity;
 for(let m=minMidi;m<=maxMidi;m++)if(scale.includes(((m-state.root)%12+12)%12)&&Math.abs(m-midi)<dist){best=m;dist=Math.abs(m-midi)}
 return best;
}
function adsrChordPitches(midi,offsets,locked){
 const span=Math.max(...offsets)-Math.min(...offsets);
 let root=midi;while(root+span>maxMidi&&root-12>=minMidi)root-=12;
 const used=new Set(),out=[];
 for(const offset of offsets){const desired=root+offset;let m=desired;
 if(locked){const candidates=[];for(let n=minMidi;n<=maxMidi;n++)if(performanceScale().includes(((n-state.root)%12+12)%12))candidates.push(n);
 candidates.sort((a,b)=>(Math.abs(a-desired)+(used.has(a)?100:0))-(Math.abs(b-desired)+(used.has(b)?100:0)));m=candidates[0];}
 else if(m<minMidi||m>maxMidi){while(m>maxMidi)m-=12;while(m<minMidi)m+=12;}
 if(Number.isFinite(m)){used.add(m);out.push(m);}}
 return out;
}
function playLiveAdsr(note,keyId,velocity=1){
 note=quantizePerformanceNote(note);
 if(liveAdsrNotes.has(keyId))return;
 startAudio();if(!state.audio)return;if(!state.keyboard.enabled)setKeyboardEnabled(true);
 const midi=clamp(note,minMidi,maxMidi);
 let offsets=[0];
 if(liveAdsrSettings.voicing==='chord'){
   const selected=state.voices.filter(v=>state.selected.has(v.id)&&!v.dead&&!v.releaseAt&&!v.liveAdsr);
   if(selected.length>1){const values=selected.map(v=>v.midi).sort((a,b)=>a-b);offsets=values.map(n=>n-values[0]);}
   else{offsets=(toneTable[state.quality]||toneTable.major).slice();}
 }
 const pitches=adsrChordPitches(midi,offsets,!!$('keyboardScaleLock')?.checked);
 const ids=[],a=state.audio,panMid=(Math.random()-.5)*.6,group=state.nextId;
 for(let i=0;i<pitches.length;i++){
   if(!availableVoiceSlots())break;
   const m=pitches[i];
   const pan=clamp(panMid+(pitches.length===1?0:Math.sin(i*2.399963+group)*(.25+.35*Math.random())),-1,1);
   const v=voice(m,pan,group);
   if(!v)continue;
   v.level=clamp(velocity*1.08,.12,1.08);v.shimmer*=.62;v.grain*=.68;v.tone=.96;v.base=m;v.target=m;v.midi=m;
   v.pitchMode='shape-held';v.attackDuration=.005;
   v.liveAdsr={startedAt:a.currentTime,attack:liveAdsrSettings.attack,decay:liveAdsrSettings.decay,sustain:liveAdsrSettings.sustain,release:liveAdsrSettings.release,releasedAt:null,releaseFrom:null};
   v.driftDepth=0; // A played note stays in tune; the surrounding constellation still drifts.
   ids.push(v.id);state.ripples.push({x:panX(v.pan),y:midiY(v.midi),t:performance.now()});
 }
 if(ids.length)liveAdsrNotes.set(keyId,ids);
 setStatus('Live ADSR · '+midiName(midi)+' · '+ids.length+' temporary voice'+(ids.length===1?'':'s'));
}
function stopLiveAdsr(keyId){
 const ids=liveAdsrNotes.get(keyId);if(!ids)return;
 liveAdsrNotes.delete(keyId);
 if(!state.audio)return;
 const now=state.audio.currentTime;
 for(const id of ids){
   const v=state.voices.find(x=>x.id===id);
   if(!v||v.dead||!v.liveAdsr||v.liveAdsr.releasedAt!=null)continue;
   const g=v.liveAdsr;
   g.releaseFrom=liveAdsrEnvelope(v,now);g.releasedAt=now;
   const stopAt=now+g.release+.22;
   try{v.osc.stop(stopAt);v.fmOsc?.stop(stopAt);v.subOsc?.stop(stopAt)}catch(_){}
   v.osc.onended=()=>{v.dead=true;state.selected.delete(v.id);state.voices=state.voices.filter(x=>x!==v);updateCount()};
 }
}
function setLiveAdsrVoicing(kind){liveAdsrSettings.voicing=kind;
 document.querySelectorAll('[data-adsr-voices]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.adsrVoices===kind)));
}
document.querySelectorAll('[data-adsr-voices]').forEach(b=>b.addEventListener('click',()=>setLiveAdsrVoicing(b.dataset.adsrVoices)));
for(const [name,convert,format] of [['Attack',v=>v,v=>v.toFixed(2)+' s'],['Decay',v=>v,v=>v.toFixed(2)+' s'],['Sustain',v=>v/100,v=>Math.round(v)+'%'],['Release',v=>v,v=>v.toFixed(2)+' s']]){
 const input=$('adsr'+name),output=$('adsr'+name+'Value');
 input.addEventListener('input',()=>{const v=Number(input.value);liveAdsrSettings[name.toLowerCase()]=convert(v);output.textContent=format(v);drawAdsrShape()});
}
// v6.27: visual ADSR editor edits exactly the same four inputs as the keyboard panel.
const adsrHandles=['attack','decay','sustain','release'];
const adsrSvgNS='http://www.w3.org/2000/svg';
let adsrDragging=null;
function adsrPoints(){
 const g=liveAdsrSettings;
 // A perceptual time scale preserves readable handles even with 20s attack / 45s release.
 const widths=[Math.sqrt(g.attack+.08),Math.sqrt(g.decay+.08),Math.sqrt(g.release+.08)];
 const sum=widths.reduce((a,b)=>a+b,0);
 const available=216,base=16;
 const aw=base+available*widths[0]/sum,dw=base+available*widths[1]/sum,rw=base+available*widths[2]/sum;
 const x0=12,x1=x0+aw,x2=x1+dw,x3=308-rw;
 const yy=96-79*g.sustain;
 return [{x:x0,y:96},{x:x1,y:17,key:'attack'},{x:x2,y:yy,key:'decay'},{x:x3,y:yy,key:'sustain'},{x:308,y:96,key:'release'}];
}
function drawAdsrShape(){
 const svg=$('adsrShape');if(!svg)return;
 const p=adsrPoints();
 const d='M'+p.map(v=>v.x.toFixed(2)+','+v.y.toFixed(2)).join(' L');
 $('adsrShapeLine').setAttribute('d',d);$('adsrShapeFill').setAttribute('d',d+' L308,96 L12,96 Z');
 const points={attack:p[1],decay:p[2],sustain:p[3],release:p[4]};
 const handles=$('adsrHandles');
 for(const name of adsrHandles){
  let c=handles.querySelector('[data-adsr-point="'+name+'"]');
  if(!c){c=document.createElementNS(adsrSvgNS,'circle');c.dataset.adsrPoint=name;c.classList.add('adsr-point');c.setAttribute('r','6.5');c.setAttribute('tabindex','0');c.setAttribute('role','slider');c.setAttribute('aria-label',name+' envelope control');handles.appendChild(c);}
  c.setAttribute('cx',points[name].x);c.setAttribute('cy',points[name].y);
  c.setAttribute('aria-valuenow',name==='sustain'?String(Math.round(liveAdsrSettings.sustain*100)):String(liveAdsrSettings[name]));
 }
 const g=liveAdsrSettings;
 $('adsrQuickTime').textContent='A '+g.attack.toFixed(2)+'s · R '+g.release.toFixed(1)+'s';
 $('adsrShapeValues').textContent='A '+g.attack.toFixed(2)+'s  ·  D '+g.decay.toFixed(2)+'s  ·  S '+Math.round(g.sustain*100)+'%  ·  R '+g.release.toFixed(1)+'s';
}
function changeAdsrHandle(name,dx,dy){
 const input=$('adsr'+name[0].toUpperCase()+name.slice(1));if(!input)return;
 let v=Number(input.value);
 if(name==='sustain')v-=dy*.75;
 else{const rate=name==='attack'?0.024:name==='decay'?0.025:0.023;v=(v+.08)*Math.exp(dx*rate)-.08}
 v=clamp(v,Number(input.min),Number(input.max));
 input.value=v;input.dispatchEvent(new Event('input',{bubbles:true}));
}
$('adsrShape').addEventListener('pointerdown',e=>{
 const svg=$('adsrShape'),r=svg.getBoundingClientRect();const handle=e.target.closest('[data-adsr-point]')||[...svg.querySelectorAll('[data-adsr-point]')].sort((a,b)=>{const dist=c=>Math.hypot(Number(c.getAttribute('cx'))-(e.clientX-r.left)*320/r.width,Number(c.getAttribute('cy'))-(e.clientY-r.top)*116/r.height);return dist(a)-dist(b)})[0];if(!handle)return;
 e.preventDefault();
 const name=handle.dataset.adsrPoint;
 adsrDragging={name,x:e.clientX,y:e.clientY};
 $('adsrShape').setPointerCapture(e.pointerId);
});
$('adsrShape').addEventListener('pointermove',e=>{
 if(!adsrDragging)return;
 e.preventDefault();
 const bounds=$('adsrShape').getBoundingClientRect();
 const scaleX=320/Math.max(1,bounds.width),scaleY=116/Math.max(1,bounds.height);
 const dx=(e.clientX-adsrDragging.x)*scaleX,dy=(e.clientY-adsrDragging.y)*scaleY;
 changeAdsrHandle(adsrDragging.name,dx,dy);
 adsrDragging.x=e.clientX;adsrDragging.y=e.clientY;
});
for(const type of ['pointerup','pointercancel','lostpointercapture'])$('adsrShape').addEventListener(type,()=>{adsrDragging=null});
$('adsrShape').addEventListener('keydown',e=>{
 const name=e.target.dataset?.adsrPoint;if(!name||!['ArrowLeft','ArrowRight','ArrowUp','ArrowDown'].includes(e.key))return;
 e.preventDefault();const step=e.shiftKey?14:4;
 changeAdsrHandle(name,(e.key==='ArrowRight'?step:e.key==='ArrowLeft'?-step:0),(e.key==='ArrowDown'?step:e.key==='ArrowUp'?-step:0));
});
drawAdsrShape();
function playSingleNote(note,keyId,velocity=1){
 note=quantizePerformanceNote(note);
 if(!Number.isFinite(note))return;
 startAudio();if(!state.audio)return;if(!state.keyboard.enabled)setKeyboardEnabled(true);
 if(soloNotes.has(keyId))return;
 const midi=clamp(note,minMidi,maxMidi);
 if(state.keyboard.noteAction==='spawn'){
   const pan=clamp((Math.random()-.5)*1.3,-1,1);
   const v=voice(midi,pan,state.nextId);
   if(v){v.level=clamp(velocity,.15,1);v.base=midi;v.target=midi;v.pitchMode='free';soloNotes.set(keyId,{ids:[v.id],spawned:true});
     state.ripples.push({x:panX(v.pan),y:midiY(v.midi),t:performance.now()});}
 }else{
   const live=state.voices.filter(v=>!v.dead&&!v.releaseAt);
   const selected=live.filter(v=>state.selected.has(v.id));
   // Explicit selection owns its assigned voices even in All mode. No voice
   // outside the selection is borrowed while the selection is active.
   const scoped=state.keyboard.scope==='selected'?selected:(selected.length?selected:live);
   if(!scoped.length){setStatus(state.keyboard.scope==='selected'?'Select one or more voices first, or choose All Voices':'No voices available · use Spawn New');return;}
   if(selected.length>1){
     // Capture interval offsets once per selection. Repeated notes preserve the
     // original formation even when earlier glides have not yet finished.
     const groupSignature=selected.map(v=>v.id).sort((a,b)=>a-b).join(',');
     if(!soloGroupShape||soloGroupShape.signature!==groupSignature){
       const orderedShape=selected.slice().sort((a,b)=>a.midi-b.midi);
       const lowest=orderedShape[0].midi;
       soloGroupShape={signature:groupSignature,offsets:new Map(orderedShape.map(v=>[v.id,v.midi-lowest]))};
     }
     // A selected formation behaves as a MONOPHONIC chord-shape instrument:
     // each new key moves every selected voice, keeping their intervals.
     // We intentionally avoid polyphonic note stealing between simultaneous keys.
     for(const [heldKey,entry] of [...soloNotes]){
       if(!entry.spawned){soloNotes.delete(heldKey);for(const id of entry.ids){const old=state.voices.find(v=>v.id===id);if(old&&old.singleNoteKey===heldKey)old.singleNoteKey=null;}}
     }
     const ordered=selected.slice().sort((a,b)=>a.midi-b.midi);
     const ids=[];
     for(const v of ordered){
       v.singleNoteKey=keyId;
       retargetVoice(v,clamp(midi+soloGroupShape.offsets.get(v.id),minMidi,maxMidi),'shape');
       ids.push(v.id);
     }
     soloLeadVoiceId=null;
     soloNotes.set(keyId,{ids,spawned:false,group:true});
     setStatus(midiName(midi)+' · '+ids.length+' selected voices transposed together');
   }else{
     const usedIds=new Set([...soloNotes.values()].flatMap(x=>x.ids||[]));
     const available=scoped.filter(v=>!usedIds.has(v.id));
     // A single selection remains a stable melody voice across octaves.
     let v=available.find(v=>v.id===soloLeadVoiceId);
     if(!v)v=available.slice().sort((a,b)=>Math.abs(a.midi-midi)-Math.abs(b.midi-midi))[0];
     if(!v){setStatus('No free eligible voices · release a key or choose Spawn New');return;}
     if(!soloNotes.size || selected.length===1)soloLeadVoiceId=v.id;
     v.singleNoteKey=keyId;retargetVoice(v,midi,'shape');
     soloNotes.set(keyId,{ids:[v.id],spawned:false});
     setStatus('Single note '+midiName(midi)+' · Retune Existing');
   }
 }
 updateKeyboardStatus();
}
function stopSingleNote(keyId){
 const entry=soloNotes.get(keyId);if(!entry)return;
 soloNotes.delete(keyId);
 if(!entry.spawned){
  for(const id of entry.ids||[]){
   const v=state.voices.find(x=>x.id===id);
   if(v&&v.singleNoteKey===keyId){v.singleNoteKey=null;if(v.pitchMode==='shape-held')v.pitchMode='shape-drift';}
  }
 }
 // Spawned notes persist intentionally and begin free motion on release.
}
function setInputMode(mode){
 const oldMode=state.keyboard.inputMode;
 if(oldMode!==mode)releaseMidi();
 if(oldMode==='adsr'&&mode!=='adsr')for(const key of [...liveAdsrNotes.keys()])stopLiveAdsr(key);
 for(const id of [...soloNotes.keys()])stopSingleNote(id);
 state.keyboard.inputMode=mode;
 soloLeadVoiceId=null;soloGroupShape=null;
 const single=mode==='single',adsr=mode==='adsr';
 document.querySelector('.rail-perform')?.classList.toggle('is-adsr',adsr);
 $('noteActionArea').hidden=!single;
 $('liveAdsrPanel').hidden=!adsr;
 $('liveAdsrQuick').hidden=!adsr;
 document.querySelectorAll('[data-quick-note-actions]').forEach(el=>el.hidden=!single);
 document.querySelectorAll('[data-quick-input]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.quickInput===mode)));
 $('liveInputHelp').textContent=adsr?'ADSR: play temporary notes over your constellation.':single?'Notes: select one voice for melody, or several to transpose their shape.':'Chords: transpose or reharmonize the chosen voices.';
 for(const [id,active] of [['inputChordMode',mode==='chord'],['inputSingleMode',single],['inputAdsrMode',adsr]]){$(id).classList.toggle('active',active);$(id).setAttribute('aria-pressed',String(active));}
 $('modeHelp').textContent=adsr?'A–K play temporary notes with an ADSR envelope; Z/X change register.':single?'A–K play notes. One selected voice = melody; several = move together. Z/X change register.':(state.keyboard.mode==='smart'?'Smart: A–K play chords in the selected key.':'Shape: A–K transpose the captured constellation.');
 updateKeyCaptions();document.dispatchEvent(new Event('keys:sync'));
 setStatus(adsr?'Live ADSR · temporary synth over the constellation':single?'Single-note mode · play A–K or MIDI':'Chord performance mode');
}

function setNoteAction(action){state.keyboard.noteAction=action;
 document.querySelectorAll('[data-quick-action]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.quickAction===action)));
 for(const [id,active] of [['noteReuse',action==='reuse'],['noteSpawn',action==='spawn']]){$(id).classList.toggle('active',active);$(id).setAttribute('aria-pressed',String(active));}
}
$('inputChordMode').onclick=()=>setInputMode('chord');$('inputSingleMode').onclick=()=>setInputMode('single');$('inputAdsrMode').onclick=()=>setInputMode('adsr');
$('noteReuse').onclick=()=>setNoteAction('reuse');$('noteSpawn').onclick=()=>setNoteAction('spawn');
document.querySelectorAll('[data-quick-input]').forEach(b=>b.addEventListener('click',()=>setInputMode(b.dataset.quickInput)));
document.querySelectorAll('[data-quick-action]').forEach(b=>b.addEventListener('click',()=>setNoteAction(b.dataset.quickAction)));

state.keyboard.inputMode='chord';state.keyboard.noteAction='reuse';
$('headroomOn').onchange=e=>{state.polyphony.enabled=e.target.checked;setStatus(e.target.checked?'Adaptive headroom ON':'Adaptive headroom OFF · watch output level')};
// MIDI is connected only after explicit user interaction, with no SysEx permission.
let midiAccess=null;
const midiInputSelect=$('midiInput'),midiStatus=$('midiStatus');
const chromaticKeys=['a','w','s','e','d','f','t','g','y','h','u','j'];
// Versioned MIDI learn mappings. No SysEx, no background polling, no external service.
const MIDI_STORAGE_KEY='constil8t0r.midi-learn.v1';
const midiLearnTargets=[
 ['gravity','Gravity','quickGravityAmount'],['motion','Movement','motion'],['attack','Spawn Attack','spawnAttack'],['release','Global Release','releaseSec'],
 ['fx1','FX1 Shimmer',null],['fx2','FX2 Grain',null],['fx3','FX3 Space',null],
 ['filter','DJ Filter','djFilter'],['shift','Chord Shift','mainChordGlide'],['bloom','Chord Bloom','mainChordBloom'],
 ['bpm','Sequencer BPM','mainBpm'],['play','Sequence Play',null],['pause','Sequence Pause / Resume',null],['stop','Sequence Stop',null],
 ['thin','Thin Cluster',null],['clear','Release All',null]
];
const midiLearnDefs=Object.fromEntries(midiLearnTargets.map(([id,label,control])=>[id,{label,control}]));
let midiLearnMappings={};let midiLearningTarget=null;let midiLastCC=new Map();
function midiLoadMappings(){try{const m=JSON.parse(localStorage.getItem(MIDI_STORAGE_KEY)||'{}');if(m&&typeof m==='object')midiLearnMappings=Object.fromEntries(Object.entries(m).filter(([id,v])=>midiLearnDefs[id]&&v&&['cc','note'].includes(v.type)&&Number.isInteger(v.number)&&v.number>=0&&v.number<128).map(([id,v])=>[id,{type:v.type,number:v.number,channel:Number(v.channel)||0,mode:v.mode==='relative'?'relative':'absolute'}]));}catch(_){midiLearnMappings={}}}
function midiSaveMappings(){try{localStorage.setItem(MIDI_STORAGE_KEY,JSON.stringify(midiLearnMappings))}catch(_){}}
function midiRenderLearnRows(){const container=$('midiLearnRows');if(!container)return;container.replaceChildren();for(const [id,label] of midiLearnTargets){const row=document.createElement('div');row.className='midi-learn-row';const name=document.createElement('span');name.className='midi-name';name.textContent=label;const assignment=document.createElement('span');assignment.className='midi-assignment';const m=midiLearnMappings[id];assignment.textContent=m?`${m.type==='cc'?'CC':'N'}${m.number} · ch${m.channel+1}${m.mode==='relative'?' rel':''}`:'—';const learn=document.createElement('button');learn.type='button';learn.textContent=midiLearningTarget===id?'Listening…':'Learn';learn.classList.toggle('learning',midiLearningTarget===id);learn.addEventListener('click',()=>{midiLearningTarget=midiLearningTarget===id?null:id;$('midiLearnStatus').textContent=midiLearningTarget?'Move a knob, fader or press a pad for '+label:'MIDI learn cancelled';midiRenderLearnRows()});const clear=document.createElement('button');clear.type='button';clear.className='midi-clear';clear.textContent='×';clear.title='Unmap '+label;clear.disabled=!m;clear.addEventListener('click',()=>{delete midiLearnMappings[id];midiSaveMappings();midiRenderLearnRows()});row.append(name,assignment,learn,clear);container.append(row)}}
function midiApplyValue(id,value,mode){const def=midiLearnDefs[id];if(!def)return;const input=def.control?$(def.control):null;
 if(input){const min=Number(input.min||0),max=Number(input.max||100),step=Number(input.step||1)||1;let newValue;if(mode==='relative')newValue=Number(input.value)+(value*step*(max-min>150?3:1));else newValue=min+(max-min)*value/127;newValue=Math.max(min,Math.min(max,newValue));newValue=Math.round(newValue/step)*step;input.value=String(newValue);input.dispatchEvent(new Event('input',{bubbles:true}));if(input.id==='gravity')$('quickGravityAmount').value=input.value;return;}
 if(id==='fx1'||id==='fx2'||id==='fx3'){setFxAmount(id==='fx1'?'shimmer':id==='fx2'?'grain':'plate',Math.max(0,Math.min(100,mode==='relative'?Number($(id==='fx1'?'fx1Slot':id==='fx2'?'fx2Slot':'plateSlot').getAttribute('aria-valuenow'))+value*2:value/127*100)));return}
 const pressed=mode==='relative'?value>0:value>63;if(!pressed)return;
 if(id==='play'){if(!state.keyboard.playing)toggleSequence();else if(state.keyboard.paused)pauseSequence()}
 else if(id==='pause'){if(state.keyboard.playing)pauseSequence()}
 else if(id==='stop'){if(state.keyboard.playing)stopSequence()}
 else if(id==='thin')$('quickThinCluster').click();else if(id==='clear')releaseAll();
}
function midiMappedEvent(data){if(!data||data.length<3)return false;const command=data[0]&0xf0,channel=data[0]&15,n=data[1],v=data[2];if(command!==0xb0&&command!==0x90)return false;
 if(midiLearningTarget){if(command===0x90&&v===0)return true;const id=midiLearningTarget;const mode=command===0xb0?$('midiEncoderMode').value:'absolute';const type=command===0xb0?'cc':'note';for(const [key,m] of Object.entries(midiLearnMappings))if(m.type===type&&m.channel===channel&&m.number===n)delete midiLearnMappings[key];midiLearnMappings[id]={type,number:n,channel,mode};midiLearningTarget=null;midiSaveMappings();midiRenderLearnRows();$('midiLearnStatus').textContent=midiLearnDefs[id].label+' assigned to '+(type==='cc'?'CC ':'Note ')+n;return true}
 for(const [id,m] of Object.entries(midiLearnMappings)){if(m.channel!==channel||m.number!==n||m.type!==(command===0xb0?'cc':'note'))continue;
  if(command===0x90&&v===0)return true;
  if(command===0xb0&&m.mode==='relative'){const delta=v===64?0:v<64?v:v-128;if(delta!==0)midiApplyValue(id,delta,'relative')}
  else midiApplyValue(id,v,'absolute');return true;
 }return false;
}
midiLoadMappings();midiRenderLearnRows();
$('midiClearMappings').onclick=()=>{if(!confirm('Clear all MIDI assignments?'))return;midiLearnMappings={};midiLearningTarget=null;midiSaveMappings();midiRenderLearnRows();$('midiLearnStatus').textContent='Mappings cleared'};
window.constilMidiMappings={get:()=>JSON.parse(JSON.stringify(midiLearnMappings)),set:(data)=>{if(!data||typeof data!=='object')return;midiLearnMappings={};for(const [id,m] of Object.entries(data))if(Object.hasOwn(midiLearnDefs,id)&&m&&['cc','note'].includes(m.type)&&Number.isInteger(m.number)&&m.number>=0&&m.number<128)midiLearnMappings[id]={type:m.type,number:m.number,channel:Math.max(0,Math.min(15,Number(m.channel)||0)),mode:m.mode==='relative'?'relative':'absolute'};midiSaveMappings();midiRenderLearnRows()}};
// Keep ownership through pedal holds and mode changes. Releasing MIDI must
// never silence a key still held by the player on the computer keyboard.
const midiNotes=new Map(),pedals=new Set();
let midiPort=null;
const midiChannel=document.createElement('select'),panicMidi=document.createElement('button');
midiChannel.id='midiChannel';midiChannel.setAttribute('aria-label','MIDI channel');
midiChannel.add(new Option('All channels','all'));
for(let i=0;i<16;i++)midiChannel.add(new Option('Channel '+(i+1),String(i)));
panicMidi.type='button';panicMidi.textContent='Release MIDI';panicMidi.id='releaseMidi';
midiStatus.before(midiChannel,panicMidi);
function midiHeld(key){
 for(const n of midiNotes.values())if(n.mode==='chord'&&n.key===key)return true;
 return false;
}
function endMidi(id){
 const n=midiNotes.get(id);if(!n)return;
 midiNotes.delete(id);
 if(n.mode==='adsr')stopLiveAdsr(id);
 else if(n.mode==='single')stopSingleNote(id);
 else if(!playedKeys.has(n.key))releaseKeyboardKey(n.key);
}
function releaseMidi(channel){
 if(channel==null)pedals.clear();else pedals.delete(channel);
 for(const [id,n] of midiNotes)if(channel==null||channel===n.channel)endMidi(id);
}
panicMidi.onclick=midiChannel.onchange=()=>releaseMidi();
window.addEventListener('blur',()=>releaseMidi());
document.addEventListener('visibilitychange',()=>{if(document.hidden)releaseMidi()});
function onMidiMessage(e){
 const data=e.data;if(!data||data.length<3||document.hidden)return;
 const [status,note,vel]=data,cmd=status&240,channel=status&15;
 if(midiChannel.value!=='all'&&Number(midiChannel.value)!==channel)return;
 const id='midi'+channel+'-'+note;
 if(cmd===128||cmd===144&&!vel){
  if(pedals.has(channel)&&midiNotes.has(id))midiNotes.get(id).deferred=true;
  else endMidi(id);
  return;
 }
 if(cmd===176&&(note===120||note===123)){releaseMidi(channel);return}
 if(midiMappedEvent(data))return;
 if(cmd===176&&note===64){
  if(vel>=64)pedals.add(channel);
  else{
   pedals.delete(channel);
   for(const [key,n] of midiNotes)if(n.channel===channel&&n.deferred)endMidi(key);
  }
  return;
 }
 if(cmd!==144)return;
 endMidi(id);
 const mode=state.keyboard.inputMode,key=chromaticKeys[note%12];
 midiNotes.set(id,{mode,channel,key,deferred:false});
 if(mode==='adsr')playLiveAdsr(note,id,vel/127);
 else if(mode==='single')playSingleNote(note,id,vel/127);
 else{
  state.keyboard.octave=clamp(Math.floor(note/12)-1,2,6);$('octave').value=state.keyboard.octave;
  state.keyboard.heldKeys.add(key);triggerKey(key);
 }
}
function selectMidi(port){
 if(port!==midiPort){
  if(midiPort)midiPort.onmidimessage=null;
  releaseMidi();midiPort=port;
  if(port)port.onmidimessage=onMidiMessage;
 }
 midiStatus.textContent=port?'Connected · '+(port.name||'MIDI keyboard'):'Select a connected MIDI keyboard';
}
function populateMidiInputs(initial=false){
 const inputs=[...midiAccess.inputs.values()].filter(i=>i.state!=='disconnected');
 const port=inputs.find(i=>i.id===midiPort?.id)||(initial&&inputs.length===1?inputs[0]:null);
 midiInputSelect.replaceChildren(new Option('Choose input',''));
 for(const input of inputs)midiInputSelect.add(new Option(input.name||'MIDI Input',input.id));
 midiInputSelect.hidden=!inputs.length;midiInputSelect.value=port?.id||'';
 selectMidi(port);
 if(!inputs.length)midiStatus.textContent='No MIDI inputs found · connect a keyboard';
}
midiInputSelect.onchange=()=>selectMidi(midiAccess?.inputs.get(midiInputSelect.value)||null);
if(!navigator.requestMIDIAccess){
 midiStatus.textContent='Web MIDI unavailable · use the on-screen keyboard';
 $('midiConnect').disabled=true;
}
$('midiConnect').onclick=async()=>{
 if(midiAccess){
  midiAccess.onstatechange=null;midiAccess=null;selectMidi(null);midiInputSelect.hidden=true;
  midiStatus.textContent='MIDI disconnected';$('midiConnect').textContent='Connect MIDI';return;
 }
 $('midiConnect').disabled=true;
 try{
  startAudio();midiAccess=await navigator.requestMIDIAccess({sysex:false});
  populateMidiInputs(true);midiAccess.onstatechange=()=>populateMidiInputs();
  $('midiConnect').textContent='Disconnect MIDI';
 }catch(e){midiStatus.textContent='MIDI access not granted · check browser permissions'}
 finally{$('midiConnect').disabled=false}
};
function releaseKeyboardKey(key){if(midiHeld(key))return;phraseBank.keyUp(key);const k=state.keyboard;if(k.record){const hold=k.recordHeld.get(key);if(hold){hold.item.heldBeats=clamp((performance.now()-hold.at)/hold.beatMs,.05,32);k.recordHeld.delete(key);updateSequenceUI()}}k.heldKeys.delete(key);
 if(!k.heldKeys.size){for(const v of state.voices)if(v.pitchMode==='shape-held'&&!v.liveAdsr&&!v.singleNoteKey){v.pitchMode='shape-drift';v.shapeDriftMix=0;}}
 updateKeyboardStatus();}

// Cluster count belongs to Voices & Clusters; keep Waveform inside Tone & Modulation.
const countLabel=$('count').closest('label');const voicePanel=$('xMapping').closest('.section');voicePanel.insertBefore(countLabel,voicePanel.querySelector('.wave-legend'));
updateKeyboardStatus();
$('start').onclick=startAudio;$('cluster').onclick=spawnCluster;$('reshuffle').onclick=reshuffle;$('freeze').onclick=toggleFreeze;$('release').onclick=releaseSelected;$('releaseCluster').onclick=releaseSelectedClusters;$('releaseAll').onclick=releaseAll;$('applyChord').onclick=applyHarmony;$('chordNext').onclick=randomChord;
$('root').onchange=e=>{state.root=Number(e.target.value);applyHarmony(true)};$('quality').onchange=e=>{state.quality=e.target.value;applyHarmony(true)};
for(const [id,k,fmt] of [['gravity','gravity',v=>Math.round(v*100)+'%'],['motion','motion',v=>Math.round(v*100)+'%'],['wander','wander',v=>Math.round(v*100)+'%'],['brightness','bright',v=>Math.round(v*100)+'%'],['master','volume',v=>Math.round(v*100)+'%'],['releaseSec','release',v=>v+' s']]){const e=$(id);function update(){const val=Number(e.value);state[k]=k==='release'?val:val/100;$(id+'O').textContent=fmt(state[k]);if(k==='volume'&&state.master){state.master.gain.setTargetAtTime(state.volume*.65,state.audio.currentTime,.07)}}e.addEventListener('input',update);update()}
updateWorkstation();

// Extra performance controls: retained live for all new and existing voices.
function makeRange(id,label,min,max,value,step,display){const wrap=document.createElement('div');wrap.className='drag-value';
 wrap.innerHTML='<label class="field" for="'+id+'"><span>'+label+'</span><output id="'+id+'O">'+display(value)+'</output></label>';
 const input=document.createElement('input');Object.assign(input,{id,type:'range',min:String(min),max:String(max),step:String(step),value:String(value)});wrap.append(input);
 // The numeric readout can also be dragged vertically (trackpad/mouse), useful on stage.
 const out=wrap.querySelector('output');let origin=null;out.title='Drag up/down to adjust';out.style.cursor='ns-resize';out.style.touchAction='none';out.addEventListener('pointerdown',e=>{origin={y:e.clientY,value:Number(input.value)};out.setPointerCapture(e.pointerId)});
 out.addEventListener('pointermove',e=>{if(!origin)return;const next=clamp(origin.value+(origin.y-e.clientY)*(max-min)/220,min,max);input.value=String(Math.round(next/step)*step);input.dispatchEvent(new Event('input',{bubbles:true}))});
 out.addEventListener('pointerup',()=>origin=null);out.addEventListener('pointercancel',()=>origin=null);
 return {wrap,input,out};}
const tonePanel=document.querySelectorAll('aside.controls>.panel')[1];
const movementSection=tonePanel.querySelector('.section');
const lifeControl=makeRange('chordLife','Chord life · drift after arrival',0,100,26,1,v=>v+'%');movementSection.append(lifeControl.wrap);
lifeControl.input.oninput=e=>{state.chordLife=Number(e.target.value)/100;lifeControl.out.textContent=e.target.value+'%'};
const voicesPanel=document.querySelectorAll('aside.controls>.panel')[2];
const editSection=[...voicesPanel.querySelectorAll('.section')].find(x=>x.querySelector('h3')?.textContent==='Voice & cluster editing');
const voiceEdit=document.createElement('div');voiceEdit.className='voice-sculpt';voiceEdit.innerHTML='<h3>Selected voice sculpting</h3><p class="tiny">Select one or several dots, then adjust all selected voices together. Existing releases are preserved.</p>';
editSection.append(voiceEdit);
const editSpecs=[['sculptLevel','Voice level',0,200,100,v=>v+'%',(v,n)=>v.level=n/100],['sculptFilter','Filter tone',10,300,100,v=>v+'%',(v,n)=>v.tone=n/100],['sculptWidth','Pulse width',5,95,43,v=>v+'%',(v,n)=>{if(v.wave==='pulse'){v.width=n/100;v.osc.setPeriodicWave(periodicPulse(state.audio,v.width))}}],['sculptShimmer','Shimmer send',0,100,50,v=>v+'%',(v,n)=>v.shimmer=n/100],['sculptGrain','Grain send',0,100,50,v=>v+'%',(v,n)=>v.grain=n/100]];
// Global motion settings remain the source of the base motion; these are per-voice multipliers.
editSpecs.push(['sculptDriftDepth','Drift range · per voice',0,200,100,n=>n+'%',(v,n)=>{v.driftDepth=n/100;v.constellationLinked=false}]);
editSpecs.push(['sculptDriftSpeed','Movement speed · per voice',0,300,100,n=>n+'%',(v,n)=>{v.driftSpeed=n/100;v.constellationLinked=false}]);
const movementChoices=document.createElement('div');movementChoices.className='movement-choices';movementChoices.innerHTML='<div class="tiny">MOTION PATH · selected voices</div><div class="row"><button type="button" data-motion-path="orbit">◌ ORBIT</button><button type="button" data-motion-path="wander">⌁ WANDER</button></div><p class="tiny">Global Drift sets the overall intensity; selected-voice adjustments multiply it. Choose several dots to edit them together.</p>';
voiceEdit.append(movementChoices);
movementChoices.querySelectorAll('button').forEach(button=>button.addEventListener('click',()=>{for(const v of state.voices)if(state.selected.has(v.id)&&!v.dead&&!v.releaseAt){v.driftPath=button.dataset.motionPath;v.constellationLinked=false;}updateWorkstation();}));
for(const [id,label,lo,hi,val,display,apply] of editSpecs){const c=makeRange(id,label,lo,hi,val,1,display);voiceEdit.append(c.wrap);c.input.oninput=()=>{const n=Number(c.input.value);c.out.textContent=display(n);for(const v of state.voices)if(state.selected.has(v.id)&&!v.dead&&!v.releaseAt)apply(v,n);updateWorkstation()};}
// All selection changes share the same state and will be reflected by the existing inspector.
// Rearrange the existing functional sections into a movable workstation.
function initFloatingDesk(){
 const aside=document.querySelector('aside.controls');
 const harmony=aside.querySelector('.panel');
 const tone=aside.querySelectorAll('.panel')[1];
 const voices=aside.querySelectorAll('.panel')[2];
 const keyboardSection=document.querySelector('.keyboard-panel');
 const keyboardPanel=document.createElement('div');keyboardPanel.className='panel floating-keyboard';keyboardPanel.id='panel-keyboard';
 keyboardPanel.innerHTML='<div class="panelhead"><h2>⌨ Keyboard</h2><span class="tiny">Z / X octave · no retrigger</span></div><div class="panel-body"></div>';
 keyboardPanel.querySelector('.panel-body').append(keyboardSection);
 aside.prepend(keyboardPanel);
 // Separate sequencer from the playable keyboard and FX from sound controls.
 const sequencePanel=document.createElement('div');sequencePanel.className='panel';sequencePanel.id='panel-sequencer';
 sequencePanel.innerHTML='<div class="panelhead"><h2>◷ Sequencer</h2><span class="tiny">Patterns · tempo · arrange</span></div><div class="panel-body"><div class="section"></div><p class="tiny">CHORD RECORD ONLY: capture keyboard chord changes, onset timing and held notes. Drawing, moving and spawning voices are NOT recorded. Loops follow the global BPM.</p></div>';
 const seqSection=sequencePanel.querySelector('.section');
 const progressionHead=[...keyboardSection.querySelectorAll('h3')].find(e=>e.textContent==='Progression studio');
 if(progressionHead){let current=progressionHead;while(current){const next=current.nextSibling;seqSection.append(current);current=next;}}
 aside.prepend(sequencePanel);
 // v6.86 · shared compact chord-transition macros in both harmony and sequencer editors.
 const installHarmonyMacros=(panel,prefix)=>{
  if(!panel)return;
  const wrap=document.createElement('div');wrap.className='harmony-mini-macros';
  wrap.innerHTML='<div class="macro-row"><label for="'+prefix+'Shift">CHORD SHIFT</label><input id="'+prefix+'Shift" type="range" min="0" max="500" step="1" aria-label="Chord Shift duration in seconds"><output id="'+prefix+'ShiftValue"></output></div><div class="macro-row"><label for="'+prefix+'Bloom">CHORD BLOOM</label><input id="'+prefix+'Bloom" type="range" min="0" max="100" step="1" aria-label="Chord Bloom percent"><output id="'+prefix+'BloomValue"></output></div>';
  const body=panel.querySelector('.panel-body')||panel.querySelector('.section')||panel;
  body.insertBefore(wrap,body.firstChild);
  const shift=wrap.querySelector('#'+prefix+'Shift'),bloom=wrap.querySelector('#'+prefix+'Bloom');
  shift.addEventListener('input',()=>{const src=$('mainChordGlide');src.value=shift.value;src.dispatchEvent(new Event('input',{bubbles:true}));});
  bloom.addEventListener('input',()=>{const src=$('mainChordBloom');src.value=bloom.value;src.dispatchEvent(new Event('input',{bubbles:true}));});
  const paint=()=>{
   shift.value=$('mainChordGlide').value;
   bloom.value=$('mainChordBloom').value;
   wrap.querySelector('#'+prefix+'ShiftValue').textContent=$('mainChordGlideO').textContent;
   wrap.querySelector('#'+prefix+'BloomValue').textContent=$('mainChordBloomO').textContent;
  };
  $('mainChordGlide').addEventListener('input',paint);
  $('mainChordBloom').addEventListener('input',paint);
  $('keyboardGlide').addEventListener('input',paint);
  $('keyboardBloom').addEventListener('input',paint);
  paint();
 };
 installHarmonyMacros(harmony,'harmonyMini');
 // The sequencer now shares the Harmony Studio window; only one macro pair is needed.

 const fxPanel=document.createElement('div');fxPanel.className='panel';fxPanel.id='panel-fx';fxPanel.innerHTML='<div class="panelhead"><h2>✧ FX</h2><span class="tiny">Grains · shimmer · reverb · feedback</span></div><div class="panel-body"><div class="section"><h3>Texture & space</h3></div></div>';
 const fxSection=fxPanel.querySelector('.section');
 const soundSection=[...tone.querySelectorAll('.section')].find(x=>x.querySelector('h3')?.textContent==='Sound');
 const beginFx=$('shimmerOn').closest('label'),endFx=$('releaseSec').closest('label');
 if(soundSection&&beginFx){let item=beginFx;while(item&&item!==endFx){const next=item.nextSibling;fxSection.append(item);item=next;}}
 const addFx=(id,title,min,max,value,step,fmt,callback)=>{const c=makeRange(id,title,min,max,value,step,fmt);fxSection.append(c.wrap);c.input.addEventListener('input',()=>{c.out.textContent=fmt(Number(c.input.value));callback(Number(c.input.value))});};
 addFx('reverbMix','Plate reverb · send',0,100,16,1,v=>v+'%',v=>{state.fx.reverbAmount=v/100;refreshFxParameters();updateFxFaderUI()});
 addFx('reverbTime','Plate decay',1,18,11,.1,v=>Number(v).toFixed(1)+' s',v=>{state.fx.reverbDecay=v;if(state.audio&&state.fx.reverbNode)state.fx.reverbNode.buffer=makeImpulse(state.audio,v)});
 addFx('platePre','Plate pre-delay',0,170,80,5,v=>v+' ms',v=>{state.fx.preDelay=v/1000;refreshFxParameters()});
 addFx('grainLength','Grain size',40,600,300,10,v=>v+' ms',v=>{state.fx.grainLength=v/1000;refreshFxParameters()});
 addFx('shimmerPitch','Pitch shift · 0.5× = octave down',.25,4,1,.05,v=>Number(v).toFixed(2)+'×',v=>{state.fx.shimmerPitch=v;refreshFxParameters()});
 addFx('shimmerCutoff','FX1 shimmer low-pass',250,9500,1350,50,v=>v+' Hz',v=>{state.fx.shimmerCutoff=v;refreshFxParameters()});
 addFx('grainCutoff','FX2 cloud low-pass',150,8000,1200,50,v=>v+' Hz',v=>{state.fx.grainCutoff=v;refreshFxParameters()});
 addFx('delayCutoff','Feedback damping',300,6500,1350,50,v=>v+' Hz',v=>{state.fx.delayCutoff=v;refreshFxParameters()});
 addFx('subAmount','Sub octave support',0,100,18,1,v=>v+'%',v=>{state.fx.subAmount=v/100});
 addFx('delayFeedback','Feedback amount',0,75,28,1,v=>v+'%',v=>{state.fx.feedback=v/100;if(state.audio){state.echo.feedback.gain.setTargetAtTime(v/100,state.audio.currentTime,.12);refreshFxParameters()}});
 fxSection.insertAdjacentHTML('beforeend','<p class="tiny">Grain Hold captures the live rolling texture. This is grain freeze, not FFT spectral freeze. Effects work best after a few seconds of accumulated audio.</p>');
 aside.prepend(fxPanel);
 // Drift / Movement: its own workstation panel, preserving the original sliders and their handlers.
 const driftPanel=document.createElement('div');driftPanel.className='panel';driftPanel.id='panel-drift';
 driftPanel.innerHTML='<div class="panelhead"><h2>◌ Drift / Movement</h2><span class="tiny">Movement · chord life</span></div><div class="panel-body"><div class="section"><h3>Voice movement</h3></div></div>';
 const driftBody=driftPanel.querySelector('.section');
 const moveHead=[...tone.querySelectorAll('.section')].find(x=>x.querySelector('h3')?.textContent==='Movement');
 if(moveHead){while(moveHead.firstChild)driftBody.append(moveHead.firstChild);moveHead.remove();}
 driftBody.insertAdjacentHTML('beforeend','<p class="tiny">Movement continues after releasing a Shape key. Hold the key to sustain exact pitch after chord arrival.</p>');
 aside.prepend(driftPanel);
 const envPanel=document.createElement('div');envPanel.className='panel';envPanel.id='panel-envelope';
 envPanel.innerHTML='<div class="panelhead"><h2>⌁ Envelope</h2><span class="tiny">Attacks · chord articulation</span></div><div class="panel-body"><div class="section"><h3>Voice envelope</h3><p class="tiny">Attack applies to newly spawned voices. Optional chord articulation briefly ducks the sounding voices when a new chord arrives.</p></div></div>';
 const envBody=envPanel.querySelector('.section');
 const envAdd=(id,label,min,max,val,step,unit,fn)=>{const c=makeRange(id,label,min,max,val,step,v=>Number(v).toFixed(step<1?2:0)+unit);envBody.append(c.wrap);c.input.addEventListener('input',()=>{c.out.textContent=Number(c.input.value).toFixed(step<1?2:0)+unit;fn(Number(c.input.value))});};
 envAdd('envAttack','Spawn attack',0.01,12,10,.01,' s',v=>setSpawnAttack(v,'detail'));
 const envToggle=document.createElement('label');envToggle.className='toggle';envToggle.innerHTML='<input id="articulationOn" type="checkbox"> Articulate keyboard / sequencer chords';envBody.append(envToggle);envToggle.querySelector('input').onchange=e=>state.envelope.triggerOn=e.target.checked;
 envAdd('envGap','Brief gap at chord trigger',0,.6,.06,.01,' s',v=>state.envelope.gap=v);
 envAdd('envChordAttack','Chord fade-in',0.02,6,.28,.01,' s',v=>state.envelope.triggerAttack=v);
 envBody.insertAdjacentHTML('beforeend','<p class="tiny">The chord gap affects audio level, not pitch or sequencing. OFF by default for continuous drones.</p>');
 aside.prepend(envPanel);
 const mappingPanel=document.createElement('div');mappingPanel.className='panel';mappingPanel.id='panel-mapping';
 mappingPanel.innerHTML='<div class="panelhead"><h2>⌨ Mapping</h2><span class="tiny">Keyboard shortcuts</span></div><div class="panel-body"><div class="section"><h3>Keyboard mapping</h3><p class="tiny">Assign single keys to workstation actions. Spawn / Select / Delete can also be chosen by scrolling over the XY tool buttons (scroll only changes the tool; deleting a voice still requires a click). Live keyboard notes A–K and octave Z/X keep priority while playing.</p><div id="shortcutMappingRows" class="mapping-rows"></div><button id="shortcutReset" type="button">Reset shortcuts</button><p class="tiny" id="shortcutMappingStatus" role="status">Mappings apply immediately and are saved in this browser.</p></div></div>';
 aside.prepend(mappingPanel);
 // Keep all user MIDI configuration next to keyboard shortcut mappings.
 const midiSection=document.createElement('div');midiSection.className='section midi-mapping-section';
 midiSection.innerHTML='<h3>MIDI controller</h3>';
 midiSection.append($('midiConnect').closest('.midi-connect'),$('midiLearnDetails'));
 mappingPanel.querySelector('.panel-body').append(midiSection);
 $('midiLearnDetails').open=true;
 const entries=[{el:keyboardPanel,name:'Keyboard',x:.99,y:70,w:610},
 {el:harmony,name:'Harmony',x:.98,y:65,w:980},
 {el:voices,name:'Voices',x:.58,y:490,w:510},
 {el:tone,name:'Tone',x:.58,y:85,w:510},
 {el:driftPanel,name:'Drift',x:.4,y:110,w:480},
 {el:envPanel,name:'Envelope',x:.4,y:240,w:480},
 {el:fxPanel,name:'FX',x:.58,y:85,w:560},
 {el:mappingPanel,name:'Mapping',x:.98,y:270,w:415}];
 const dock=document.createElement('nav');dock.className='desktop-dock';dock.setAttribute('aria-label','Open workstation windows');document.body.append(dock);
 let topZ=30;
 for(const ent of entries){
   const el=ent.el;el.id=el.id||'panel-'+ent.name.toLowerCase();
   const head=el.querySelector('.panelhead');let body=el.querySelector(':scope > .panel-body');
   if(!body){body=document.createElement('div');body.className='panel-body';while(head.nextSibling)body.append(head.nextSibling);el.append(body)}
   const buttons=document.createElement('div');buttons.className='winbuttons';
   const minimize=document.createElement('button');minimize.type='button';minimize.textContent='−';minimize.title='Collapse panel';
   const hide=document.createElement('button');hide.type='button';hide.textContent='×';hide.title='Hide panel (reopen from dock)';
   buttons.append(minimize,hide);head.append(buttons);
   minimize.onclick=()=>{el.classList.toggle('is-collapsed');const collapsed=el.classList.contains('is-collapsed');minimize.textContent=collapsed?'+':'−';dockBtn.setAttribute('aria-pressed',String(!collapsed&&!el.classList.contains('is-hidden')))};
   hide.onclick=()=>{el.classList.add('is-hidden');dockBtn.setAttribute('aria-pressed','false')};
   const dockBtn=document.createElement('button');dockBtn.type='button';dockBtn.textContent=ent.name;dockBtn.setAttribute('aria-pressed','false');
   dockBtn.onclick=()=>{const isOpen=!el.classList.contains('is-hidden')&&!el.classList.contains('is-collapsed');if(isOpen){el.classList.add('is-hidden');dockBtn.setAttribute('aria-pressed','false')}else{el.classList.remove('is-hidden','is-collapsed');minimize.textContent='−';el.style.zIndex=String(++topZ);dockBtn.setAttribute('aria-pressed','true')}};dock.append(dockBtn);
   if(window.innerWidth>850){el.style.width=ent.w+'px';el.style.left=Math.max(10,Math.round(window.innerWidth*ent.x-ent.w-12))+'px';el.style.top=ent.y+'px'}
   el.classList.add('is-hidden');dockBtn.setAttribute('aria-pressed','false')
   el.style.zIndex=String(++topZ);
   el.addEventListener('pointerdown',()=>{el.style.zIndex=String(++topZ)});
   head.addEventListener('pointerdown',e=>{
      if(e.button!==0||e.target.closest('button'))return;if(window.innerWidth<=850)return;
      const bounds=el.getBoundingClientRect(),startX=e.clientX,startY=e.clientY,startL=bounds.left,startT=bounds.top;
      head.setPointerCapture(e.pointerId);
      function moving(ev){const dx=ev.clientX-startX,dy=ev.clientY-startY;el.style.left=clamp(startL+dx,4,Math.max(4,window.innerWidth-100))+'px';el.style.top=clamp(startT+dy,4,Math.max(4,window.innerHeight-44))+'px'}
      function stop(ev){head.removeEventListener('pointermove',moving);head.removeEventListener('pointerup',stop);head.removeEventListener('pointercancel',stop);try{head.releasePointerCapture(ev.pointerId)}catch(_){}}
      head.addEventListener('pointermove',moving);head.addEventListener('pointerup',stop);head.addEventListener('pointercancel',stop);
   });
 }
 // v6.87 · one real Harmony Studio workspace, instead of two overlapping windows.
 const harmonyBody=harmony.querySelector(':scope > .panel-body');
 const harmonyHead=harmony.querySelector('.panelhead h2');
 if(harmonyHead)harmonyHead.textContent='◫ Harmony Studio · Sequencer';
 const existingHarmonySections=[...harmonyBody.children].filter(x=>x!==seqSection);
 const studio=document.createElement('div');studio.className='harmony-studio-layout';
 const chordColumn=document.createElement('div');chordColumn.className='studio-chord-column';
 const seqColumn=document.createElement('div');seqColumn.className='studio-seq-column';
 const subhead=document.createElement('div');subhead.className='studio-column-title';subhead.innerHTML='<strong>◈ HARMONY</strong><span>Chord tuning · transitions</span>';
 const seqHead=document.createElement('div');seqHead.className='studio-column-title';seqHead.innerHTML='<strong>◷ SEQUENCER</strong><span>Patterns · progression · transport</span>';
 chordColumn.append(subhead);
 for(const el of existingHarmonySections)chordColumn.append(el);
 seqColumn.append(seqHead,seqSection);
 studio.append(chordColumn,seqColumn);harmonyBody.append(studio);
 // No second floating sequencer: retain the unused shell to avoid breaking old references.
 sequencePanel.classList.add('is-hidden');sequencePanel.hidden=true;
 const hints=document.createElement('div');hints.className='keyboard-shortcuts';hints.innerHTML='<span>Play A–K</span><strong>Z ↓ octave · X ↑ octave</strong><span>Keyboard stays armed after clicking controls</span>';
 keyboardSection.append(hints);
 // No persistent focus is required to play notes; keyboard listeners are global.
 document.addEventListener('pointerdown',e=>{if(state.keyboard.enabled&&e.target.closest('button,select,input')){state.keyboard.enabled=true}},true);
}
initFloatingDesk();
// Keep the main stage and Harmony panel tied to one gravity state.
// A single quick-toggle remembers the last useful nonzero strength.
let lastQuickGravity=Math.max(0.01,state.gravity||0.65);
function syncQuickGravity(){
 const value=Math.max(0,Math.min(1,state.gravity));
 const on=value>0.0001;
 const amount=Math.round(value*100);
 $('quickGravityAmount').value=String(amount);
 $('quickGravityGaugeText').textContent=amount+'%';
 $('quickGravityGauge').style.background='conic-gradient(#75ddbd 0 '+amount+'%, #314956 '+amount+'% 100%)';
 const toggle=$('quickGravityToggle');
 toggle.setAttribute('aria-pressed',String(on));
 toggle.textContent=on?'◉ ON':'○ OFF';
 const existing=$('gravity');
 if(existing){existing.value=String(amount);$('gravityO').textContent=amount+'%'}
}
$('quickGravityToggle').addEventListener('click',()=>{
 if(state.gravity>0.0001){lastQuickGravity=state.gravity;state.gravity=0}
 else state.gravity=lastQuickGravity||.65;
 syncQuickGravity();
 setStatus(state.gravity>0?'Gravity on · '+Math.round(state.gravity*100)+'%':'Gravity off · free pitch drift');
});
$('quickGravityAmount').addEventListener('input',e=>{
 state.gravity=Number(e.target.value)/100;
 if(state.gravity>0)lastQuickGravity=state.gravity;
 syncQuickGravity();
});
// Harmony slider remains editable while its floating panel is open.
$('gravity').addEventListener('input',()=>{
 if(state.gravity>0)lastQuickGravity=state.gravity;
 syncQuickGravity();
});
$('quickAttract').addEventListener('click',()=>{
 applyHarmony();
 const btn=$('quickAttract');btn.classList.remove('gravity-pulse');void btn.offsetWidth;btn.classList.add('gravity-pulse');
});
syncQuickGravity();
// One shared palette for the desktop rail and the touch instrument.
const waveGroup=$('randomOsc').closest('.rail-group');
const waveModes=document.createElement('div');
waveModes.className='wave-modes';
waveModes.setAttribute('role','group');
waveModes.setAttribute('aria-label','Oscillators for new voices');
waveGroup.querySelector('.rail-title').after(waveModes);
$('randomOsc').closest('label').style.setProperty('display','none','important');
for(const [mode,label,hint] of [
 ['single','Single','Use one oscillator for new voices'],
 ['mix','Mix','Choose several waves. Each plays once per shuffled cycle.'],
 ['all','Random','Cycle through all nine waves in random order']
]){
 const button=document.createElement('button');
 button.type='button';button.dataset.palette=mode;button.textContent=label;button.title=hint;
 button.onclick=()=>{
  spawnMix=mode==='mix'?(spawnMix.length?spawnMix:[$('wave').value]):[];
  $('randomOsc').checked=mode==='all';waveBag=[];syncMainWaveButtons();
 };
 waveModes.append(button);
}
function syncMainWaveButtons(){

 const mixed=spawnMix.length>0,random=!mixed&&$('randomOsc').checked;
 const mode=mixed?'mix':random?'all':'single';
 waveGroup.classList.toggle('osc-random-active',random);
 for(const button of waveModes.children)button.setAttribute('aria-pressed',String(button.dataset.palette===mode));
 for(const button of waveGroup.querySelectorAll('[data-main-wave]')){
  const w=button.dataset.mainWave;
  const active=mixed?spawnMix.includes(w):!random&&w===$('wave').value;
  button.setAttribute('aria-pressed',String(active));button.classList.toggle('active',active);
 }
 $('paletteHint').textContent=mixed?(spawnMix.length===1?'Tap another wave to blend':spawnMix.length+' waves · equal rotation'):'Drag a wave to shape its tone';
}
const paletteHint=document.createElement('div');paletteHint.id='paletteHint';paletteHint.setAttribute('aria-live','polite');waveGroup.append(paletteHint);
$('randomOsc').addEventListener('change',()=>{spawnMix=[];waveBag=[];syncMainWaveButtons()});
$('wave').addEventListener('change',()=>{spawnMix=[];waveBag=[];$('randomOsc').checked=false;syncMainWaveButtons()});
for(const button of waveGroup.querySelectorAll('[data-main-wave]'))button.addEventListener('click',()=>{
 const w=button.dataset.mainWave;
 if(spawnMix.length){
  if(!spawnMix.includes(w))spawnMix.push(w);
  else if(spawnMix.length>1)spawnMix=spawnMix.filter(x=>x!==w);
  waveBag=[];syncMainWaveButtons();return;
 }
 $('wave').value=w;
 $('wave').dispatchEvent(new Event('change',{bubbles:true}));
});
syncMainWaveButtons();
// Oscillator character: a drag on the same button adjusts only future voices.
// Pointer movement suppresses the button click; a tap continues selecting the oscillator.
(()=>{
 const buttons=document.querySelectorAll('.wave-console button[data-main-wave]');
 // One continuous phase for each waveform: wheel events add momentum without
 // restarting a CSS animation (which caused visible jumps on Mac trackpads).
 const rolls=new WeakMap();
 const animateRoll=(b)=>{
  const r=rolls.get(b);if(!r)return;
  const track=b.querySelector('.osc-wave-track');if(!track){r.frame=0;return;}
  const now=performance.now(),dt=Math.min(48,now-r.last||16.7);r.last=now;
  r.phase=((r.phase+r.velocity*dt/16.7+40)%80+80)%80-40;
  // Three identical 80-unit wave segments: wrap seamlessly within -80..0.
  track.setAttribute('transform',`translate(${r.phase.toFixed(3)} 0)`);
  r.velocity*=Math.pow(.89,dt/16.7);
  if(Math.abs(r.velocity)>.012){r.frame=requestAnimationFrame(()=>animateRoll(b))}
  else{r.velocity=0;r.frame=0;}
 };
 const nudge=(b,direction)=>{
  let r=rolls.get(b);
  if(!r){r={phase:0,velocity:0,last:performance.now(),frame:0};rolls.set(b,r)}
  r.velocity=Math.max(-4,Math.min(4,r.velocity+direction*.46));
  if(!r.frame){r.last=performance.now();r.frame=requestAnimationFrame(()=>animateRoll(b))}
 };
 const refresh=(changedButton=null,direction=1)=>buttons.forEach(b=>{
  if(b===changedButton)nudge(b,direction);
  const n=Math.round(100*(oscCharacters[b.dataset.mainWave]??.35));
  b.style.setProperty('--char-level',n);
  let label=b.querySelector('.osc-char-value');
  if(!label){label=document.createElement('span');label.className='osc-char-value';b.append(label)}
  label.textContent=n+'%';
  b.title=(b.getAttribute('aria-label')||b.dataset.mainWave)+' · click to select · drag up/down for character ('+n+'%)';
 });
 buttons.forEach(b=>{
  let drag=null,suppress=false;
  b.addEventListener('pointerdown',e=>{
   if(e.button!==0)return; suppress=false;
   drag={id:e.pointerId,y:e.clientY,value:oscCharacters[b.dataset.mainWave]??.35,moved:false};
   b.setPointerCapture?.(e.pointerId);
  });
  // Wheel over a waveform adjusts its character, rather than scrolling the rail.
  // Scroll outside these waveform buttons continues navigating the FORM menu.
  b.addEventListener('wheel',e=>{
   if(e.ctrlKey||e.metaKey)return;
   e.preventDefault();e.stopPropagation();
   const delta=e.deltaY===0?0:Math.sign(e.deltaY);
   oscCharacters[b.dataset.mainWave]=clamp((oscCharacters[b.dataset.mainWave]??.35)-delta*(e.shiftKey?.002:.008),0,1);
   refresh(b,-delta);
  },{passive:false});
  b.addEventListener('pointermove',e=>{
   if(!drag||drag.id!==e.pointerId)return;
   const delta=drag.y-e.clientY;
   if(Math.abs(delta)>5)drag.moved=true;
   if(!drag.moved)return;
   oscCharacters[b.dataset.mainWave]=clamp(drag.value+delta/360,0,1);
   b.classList.add('char-dragging');refresh(b,Math.sign(delta)||1);
  });
  const finish=e=>{
   if(!drag||drag.id!==e.pointerId)return;
   suppress=drag.moved;drag=null;b.classList.remove('char-dragging');
  };
  b.addEventListener('pointerup',finish);b.addEventListener('pointercancel',finish);
  b.addEventListener('click',e=>{if(suppress){e.preventDefault();e.stopImmediatePropagation();suppress=false}},true);
 });
 refresh();
})();
// Shortcut buttons invoke existing dock toggles; do not create duplicate panel state.
document.querySelectorAll('[data-open-panel]').forEach(button=>{
 const title=button.dataset.openPanel;
 const dock=[...document.querySelectorAll('.desktop-dock button')].find(x=>x.textContent.trim()===title);
 if(!dock){button.disabled=true;return;}
 const update=()=>button.setAttribute('aria-pressed',dock.getAttribute('aria-pressed')||'false');
 button.addEventListener('click',()=>{dock.click();update()});
 new MutationObserver(update).observe(dock,{attributes:true,attributeFilter:['aria-pressed']});update();
});
// Fold the sequencer transport without disabling playback or readouts.
const harmonyToggle=$('harmonyStripToggle'),harmonyContent=$('harmonyStripContent');
harmonyToggle.addEventListener('click',event=>{
 const expand=harmonyToggle.getAttribute('aria-expanded')!=='true';
 harmonyToggle.setAttribute('aria-expanded',String(expand));harmonyContent.hidden=!expand;
 if(!expand&&event.detail>0)harmonyToggle.blur();
 // The strip owns transport. Only the Harmony launchers open the editor.
 document.querySelector('[data-quick="harmony"]')?.setAttribute('aria-pressed',String(expand));
 requestAnimationFrame(()=>resizeConstellation());
});
const summaryChord=$('harmonySummaryChord');
if(typeof MutationObserver!=='undefined'){
 new MutationObserver(()=>{summaryChord.textContent=$('nowChord').textContent||'Harmony';}).observe($('nowChord'),{subtree:true,characterData:true,childList:true});
}
// Simple, reassignable action shortcuts. The original handler remains the
// source of truth for keyboard notes, octave, and text-entry protection.
const defaultShortcuts={phrase0:'1',phrase1:'2',phrase2:'3',phrase3:'4',release:'r',reshuffle:'q',scatter:'p',freeze:'space',select:'v',spawn:'b',deleteTool:'n',all:'',releaseAll:'alt+r',keys:'m',morph:'alt+g',one:'alt+q',cluster:'alt+w',constellation:'alt+c',thin:'alt+t',gravity:'alt+o',harmony:'alt+h',envelope:'alt+e',input:'alt+i',fx:'alt+x',help:'alt+/',view:'alt+1',size:'alt+2',fullscreen:'alt+3',visual:'alt+4',project:'alt+5'};
let actionShortcuts={...defaultShortcuts};
try{const saved=JSON.parse(localStorage.getItem('constil8t0r.shortcuts')||'null');if(saved&&typeof saved==='object')for(const [a,k] of Object.entries(saved)){if(a in actionShortcuts&&typeof k==='string')actionShortcuts[a]=k;}}catch(_){}
if(actionShortcuts.keys==='alt+k'&&!Object.entries(actionShortcuts).some(([a,k])=>a!=='keys'&&k==='m'))actionShortcuts.keys='m';
if(!Object.entries(actionShortcuts).some(([a,k])=>a!=='releaseAll'&&k==='alt+r'))actionShortcuts.releaseAll='alt+r';
window.__constilQuickShortcut=id=>{const action=id==='all'?'releaseAll':id;const key=actionShortcuts[action];return key?key==='space'?'Space':key.replace('alt+','Alt + ').replace(/([a-z])$/,x=>x.toUpperCase()):'';};
const shortcutActions=[['release','Release selected'],['reshuffle','Reshuffle'],['scatter','Scatter pitches'],['freeze','Freeze'],['select','Select tool'],['spawn','Spawn tool'],['deleteTool','Delete tool (click a voice)'],['all','Select all'],['releaseAll','Release All'],['keys','Show or hide keyboard'],['morph','Granular field'],['one','Single voice'],['cluster','Cluster'],['constellation','Constellation shapes'],['thin','Thin clusters'],['gravity','Gravity'],['harmony','Harmony'],['envelope','Envelope'],['input','Microphone input'],['fx','Effects'],['help','Help'],['view','Focus / Studio'],['size','Expand canvas'],['fullscreen','Fullscreen'],['visual','Visual detail'],['project','Project']];
const shortcutTargets={...Object.fromEntries([0,1,2,3].map(i=>['phrase'+i,()=>phraseBank.press(i)])),release:()=>releaseSelected(),reshuffle:()=>reshuffle(),scatter:()=>scatterPitches(),freeze:()=>toggleFreeze(),select:()=>setXYTool('select'),spawn:()=>setXYTool('spawn'),deleteTool:()=>setXYTool('delete'),all:()=>{$('xySelectAll').click()},releaseAll:()=>{const button=document.querySelector('[data-quick="all"]');if(button){button.click();}else{releaseAll();}},keys:()=>document.getElementById('fieldKeysLaunch')?.click(),...Object.fromEntries(['morph','one','cluster','constellation','thin','gravity','harmony','envelope','input','fx','help'].map(id=>[id,()=>document.querySelector('[data-quick="'+id+'"]')?.click()])),view:()=>document.querySelector('[data-view-id="betaFocusToggle"]')?.click(),size:()=>document.querySelector('[data-view-id="xySizeToggle"]')?.click(),fullscreen:()=>document.querySelector('[data-view-id="xyFullscreenToggle"]')?.click(),visual:()=>$('visualQuiet')?.click(),project:()=>$('sessionOpen')?.click()};
// Compact, live shortcut legends: respect users' custom Mapping choices.
function setProjectLabel(button){
 const label=button.dataset.status||'Save / open project',key=button.dataset.shortcut;
 button.title=label+(key?' ('+key+')':'');
 button.setAttribute('aria-label',button.title);
}
function updateXYToolLegends(){
 phraseBank.refresh();
 const viewMap={betaFocusToggle:'view',xySizeToggle:'size',xyFullscreenToggle:'fullscreen',visualQuiet:'visual'};
 const display=k=>k?(k==='space'?'Space':k.replace('alt+','Alt+').replace(/([a-z])$/,x=>x.toUpperCase())):'';
 for(const [id,action] of Object.entries(viewMap)){const el=document.querySelector('[data-view-id="'+id+'"]');if(el){const labels={view:'Focus or Studio',size:'Expand canvas',fullscreen:'Fullscreen',visual:'Visual detail'};const key=display(actionShortcuts[action]);el.title=labels[action]+(key?' ('+key+')':'');}}
 const key=display(actionShortcuts.keys),quick=document.getElementById('quickKeyboard');if(quick)quick.title='Enable or disable keyboard performance';const project=document.getElementById('sessionOpen'),projectKey=display(actionShortcuts.project);if(project){project.dataset.shortcut=projectKey;setProjectLabel(project)}
 for(const [tool,action] of [['spawn','spawn'],['select','select'],['delete','deleteTool']]){
  const button=document.querySelector('[data-xy-tool="'+tool+'"]');
  if(!button)continue;
  let legend=button.querySelector('.tool-key');
  if(!legend){legend=document.createElement('span');legend.className='tool-key';legend.setAttribute('aria-hidden','true');button.append(legend);}
  const shortcut=actionShortcuts[action];
  legend.textContent=shortcut ? (shortcut==='space'?'␣':shortcut.toUpperCase()) : '—';
  legend.hidden=!shortcut;
 }
}
updateXYToolLegends();
const mapRows=$('shortcutMappingRows');
const reservedKeys=new Set([...Object.keys(KEYBOARD),'z','x']);
function renderShortcutRows(){mapRows.replaceChildren();for(const [action,label] of shortcutActions){
 const row=document.createElement('label');row.className='mapping-row';const title=document.createElement('span');title.textContent=label;
 const input=document.createElement('select');input.setAttribute('aria-label','Shortcut for '+label);
 for(const val of ['',...'1234567890abcdefghijklmnopqrstuvwxyz','space',...'1234567890abcdefghijklmnopqrstuvwxyz/'.split('').map(k=>'alt+'+k)]){
  const option=document.createElement('option');option.value=val;option.textContent=val?val==='space'?'Space':val.replace('alt+','Alt+').toUpperCase().replace('ALT+','Alt+'):'— Unassigned —';input.append(option);
 }
 input.value=actionShortcuts[action]||'';
 input.addEventListener('change',()=>{
  const key=input.value;
  if(key&&!key.startsWith('alt+')&&reservedKeys.has(key)){$('shortcutMappingStatus').textContent='That key is reserved for keyboard notes or octaves. Choose another.';renderShortcutRows();return;}
  for(const name of Object.keys(actionShortcuts))if(name!==action&&actionShortcuts[name]===key&&key)actionShortcuts[name]='';
  actionShortcuts[action]=key;
  try{localStorage.setItem('constil8t0r.shortcuts',JSON.stringify(actionShortcuts))}catch(_){}
  $('shortcutMappingStatus').textContent='Shortcut saved for '+label;renderShortcutRows();updateXYToolLegends();
 });row.append(title,input);mapRows.append(row);
}}
$('shortcutReset').onclick=()=>{actionShortcuts={...defaultShortcuts};try{localStorage.setItem('constil8t0r.shortcuts',JSON.stringify(actionShortcuts))}catch(_){}renderShortcutRows();$('shortcutMappingStatus').textContent='Default shortcuts restored.';updateXYToolLegends();};
renderShortcutRows();
window.addEventListener('keydown',e=>{
 if(e.altKey&&!e.ctrlKey&&!e.metaKey&&!e.shiftKey&&(e.code==='KeyR'||e.key.toLowerCase()==='r')&&!e.isComposing&&!e.target.closest?.('input:not([type=range]):not([type=checkbox]),textarea,select,[contenteditable=true]')){e.preventDefault();e.stopImmediatePropagation();if(!e.repeat){releaseAll();document.querySelector('[data-quick="all"]')?.classList.remove('release-pulse147');}return;}
 if(e.repeat||e.metaKey||e.ctrlKey||e.shiftKey||e.isComposing)return;
 if(e.target.closest?.('input:not([type=range]):not([type=checkbox]),textarea,[contenteditable=true]')||(!/^[1-4m]$/i.test(e.key)&&e.target.closest?.('input,select')))return;
 const physical=e.code?.startsWith('Key')?e.code.slice(3).toLowerCase():e.code?.startsWith('Digit')?e.code.slice(5):e.code==='Slash'?'/':e.key.toLowerCase();
 const key=e.altKey?'alt+'+physical:e.key===' '?'space':e.key.toLowerCase();
 if(e.target instanceof HTMLSelectElement)return;
 if(!e.altKey&&state.keyboard.enabled&&(reservedKeys.has(key)||key==='space'&&state.keyboard.heldKeys.has(key)))return;
 const action=Object.keys(actionShortcuts).find(k=>actionShortcuts[k]===key)||(key==='alt+k'?'keys':null);
 if(action?.startsWith('phrase')&&($('livingLoopKeys')?.checked&&defaultShortcuts[action]===key||document.querySelector('dialog[open],.session-dialog:not([hidden]),.shortcut-help-overlay:not([hidden])')))return;
 if(action==='keys'&&!document.body.classList.contains('constil-started'))return;
 if(!action)return;
 e.preventDefault();e.stopImmediatePropagation();shortcutTargets[action]?.();
},true);
// Intro runs once per page load; no sound or interaction is gated.

const shapePhysicalKeys=new Map();
window.addEventListener('keydown',e=>{
 if((e.metaKey||e.ctrlKey)&&e.key.toLowerCase()==='a'&&!(e.target instanceof HTMLInputElement)&&!(e.target instanceof HTMLTextAreaElement)&&!(e.target instanceof HTMLSelectElement)){e.preventDefault();state.selected.clear();state.voices.filter(v=>!v.dead&&!v.releaseAt).forEach(v=>state.selected.add(v.id));updateCount();return;}
 if(e.metaKey||e.ctrlKey||e.altKey)return;
 const key=e.key.toLowerCase();
 const typing=e.target instanceof HTMLTextAreaElement||(e.target instanceof HTMLInputElement&&e.target.type!=='range'&&e.target.type!=='checkbox');
 if(typing||e.target.isContentEditable||e.target instanceof HTMLSelectElement)return;
 // Keyboard mode is global: clicking a slider, button or dropdown doesn't disarm it.
 if(state.keyboard.enabled&&(key==='z'||key==='x')){e.preventDefault();if(!e.repeat)changeKeyboardOctave(key==='z'?-1:1);return}
 if(Object.hasOwn(KEYBOARD,key)&&document.body.classList.contains('constil-started')&&!e.shiftKey&&!e.isComposing&&!e.defaultPrevented&&!e.target.isContentEditable&&!document.querySelector('dialog[open],.session-dialog:not([hidden]),.shortcut-help-overlay:not([hidden])')){
  if(!state.keyboard.enabled)setKeyboardEnabled(true);
  if(!e.repeat)document.dispatchEvent(new CustomEvent('keys:perform',{detail:key}));
  e.preventDefault();if(!e.repeat){if(state.keyboard.inputMode==='adsr')playLiveAdsr(60+KEYBOARD[key]+(state.keyboard.octave-4)*12,'kbd'+key);else if(state.keyboard.inputMode==='single')playSingleNote(60+KEYBOARD[key]+(state.keyboard.octave-4)*12,'kbd'+key);else{if(e.code)shapePhysicalKeys.set(e.code,key);state.keyboard.heldKeys.add(key);triggerKey(key)}}return
 }
 if(e.target instanceof HTMLSelectElement||e.target instanceof HTMLInputElement)return;
 if(key==='r'&&!e.repeat&&actionShortcuts.release==='r'){e.preventDefault();releaseSelected();return}
 if(key==='q'&&!e.repeat&&actionShortcuts.reshuffle==='q'){e.preventDefault();reshuffle();return}
 if(key==='p'&&!e.repeat&&actionShortcuts.scatter==='p'){e.preventDefault();scatterPitches();return}
 if(e.key==='Escape'){if(document.fullscreenElement||!document.body.classList.contains('compact-view')||window.__constilViewHistory?.length)return;state.selected.clear();updateCount();setXYTool('spawn');return}
 if((e.key==='Delete'||e.key==='Backspace')&&!e.defaultPrevented&&!e.isComposing&&!e.shiftKey&&state.selected.size&&
   !document.querySelector('dialog[open],.session-dialog:not([hidden]),.shortcut-help-overlay:not([hidden])')){
   e.preventDefault();if(!e.repeat)releaseSelected();return
 }
 if(e.target instanceof HTMLButtonElement)return;
 if(e.code==='Space'&&actionShortcuts.freeze==='space'){e.preventDefault();if(!e.repeat)toggleFreeze()}

});
window.addEventListener('keyup',e=>{const held=shapePhysicalKeys.get(e.code);shapePhysicalKeys.delete(e.code);if(held){releaseKeyboardKey(held);return;}const key=e.key.toLowerCase();if(Object.hasOwn(KEYBOARD,key)){if(state.keyboard.inputMode==='adsr')stopLiveAdsr('kbd'+key);else if(state.keyboard.inputMode==='single')stopSingleNote('kbd'+key);else releaseKeyboardKey(key)}},true);
window.addEventListener('blur',()=>{shapePhysicalKeys.clear();for(const key of [...state.keyboard.heldKeys])releaseKeyboardKey(key);for(const k of [...soloNotes.keys()])if(k.startsWith('kbd'))stopSingleNote(k);for(const k of [...liveAdsrNotes.keys()])if(k.startsWith('kbd'))stopLiveAdsr(k)});

// v6.33 · viewport-aware XY size + Select-mode double-click / double-tap deployment.
(function(){
 const toggle=document.getElementById('xySizeToggle');
 let compact=readPreference('constil8t0r-xy-size')!=='full';
 const paint=()=>{document.body.classList.toggle('compact-view',compact);toggle.textContent=compact?'⤢ XL':'⤡ Normal';toggle.title=compact?'Make the XY field extra large':'Return XY field to normal size';toggle.setAttribute('aria-pressed',String(!compact));requestAnimationFrame(()=>{if(typeof resizeConstellation==='function')resizeConstellation();});};
 toggle.addEventListener('click',()=>{compact=!compact;try{localStorage.setItem('constil8t0r-xy-size',compact?'compact':'full');}catch(_){}paint();});
 paint();
 const touchTap={last:-Infinity,accepted:-Infinity,x:0,y:0,pointer:null,downX:0,downY:0};
 sky.addEventListener('pointerdown',e=>{if(e.pointerType==='touch'){touchTap.pointer=e.pointerId;touchTap.downX=e.clientX;touchTap.downY=e.clientY;}},true);
 sky.addEventListener('pointerup',e=>{
  if(e.pointerType!=='touch'||e.pointerId!==touchTap.pointer||state.xyTool!=='select'||touchPoints.size>1||pinchGesture)return;
  if(Math.hypot(e.clientX-touchTap.downX,e.clientY-touchTap.downY)>16){touchTap.last=-Infinity;return;}
  const p=canvasPt(e);if(hit(p)){touchTap.last=-Infinity;return;}
  const now=performance.now();
  if(now-touchTap.last<370&&Math.hypot(e.clientX-touchTap.x,e.clientY-touchTap.y)<34){
   touchTap.last=-Infinity;touchTap.accepted=now;spawnAtPoint(p,true);e.preventDefault();
  }else{touchTap.last=now;touchTap.x=e.clientX;touchTap.y=e.clientY;}
 },false);
 sky.addEventListener('dblclick',e=>{
  if(state.xyTool!=='select'||performance.now()-touchTap.accepted<500||e.sourceCapabilities?.firesTouchEvents)return;
  const p=canvasPt(e);if(hit(p))return;
  e.preventDefault();spawnAtPoint(p,true);
 });
})();
