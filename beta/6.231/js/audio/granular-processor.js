'use strict';
// AudioWorklet granular engine: preserves the last rolling buffer on Hold.
// This is *time-domain grain freeze* (not an FFT/spectral freeze).
// One processor definition, two hosts. Keep the compatibility engine's
// original random source, shimmer delay and ring duration for existing music.
function defineGrains(AudioWorkletProcessor,registerProcessor,sampleRate,compat=false){
class NoiseyGrain extends AudioWorkletProcessor {
 constructor(o){super(); const sr=sampleRate;this.size=Math.ceil(sr*(compat?3:2.7));this.ring=[new Float32Array(this.size),new Float32Array(this.size)];this.write=0;this.frames=0;this.hold=false;this.base=0;this.rate=o.processorOptions.rate||1;this.grain=Math.max(compat?0:1500,Math.floor(sr*(o.processorOptions.grain||.14)));this.density=Math.max(2,Math.min(5,o.processorOptions.density||2));this.oldGrain=this.grain;this.oldRate=this.rate;this.grainFade=0;this.pendingGrain=null;this.pendingRate=null;this.port.onmessage=e=>{const d=e.data||{};if(d.type==='density'){this.density=Math.max(2,Math.min(5,Math.round(d.value||2)));}if(d.type==='hold'){this.hold=!!d.on;this.base=this.write;} else if(d.type==='grain'){const next=Math.max(800,Math.floor(sr*d.sec));if(this.grainFade>0)this.pendingGrain=next;else if(next!==this.grain){this.oldGrain=this.grain;this.oldRate=this.rate;this.grain=next;this.grainFade=Math.round(sr*.025);}}else if(d.type==='rate'){const next=Math.max(.25,Math.min(4,d.rate));if(this.grainFade>0)this.pendingRate=next;else if(next!==this.rate){this.oldGrain=this.grain;this.oldRate=this.rate;this.rate=next;this.grainFade=Math.round(sr*.025);}}};}
 sample(channel,pos){const size=this.size;let p=((pos%size)+size)%size;const i=p|0;const k=p-i;const a=this.ring[channel][i],b=this.ring[channel][(i+1)%size];return compat?a*(1-k)+b*k:a+(b-a)*k;}
 process(inputs,outputs){const input=inputs[0]||[],out=outputs[0];if(!out)return true;
 const n=out[0].length,sr=sampleRate;for(let i=0;i<n;i++){
  const pos=this.write;const a=input[0]?.[i]||0,b=input[1]?.[i]??a;
  if(!this.hold){this.ring[0][pos]=a;this.ring[1][pos]=b;this.write=(pos+1)%this.size;}
  // Keep the entire grain behind the capture head even at high pitch rates.
  const base=(this.hold?this.base:this.write)-this.grain*Math.max(compat?2.15:2.1,this.rate+.02);
  const frame=this.frames++,phase=(frame%this.grain)/this.grain;
  let l=0,r=0,w=0,oldL=0,oldR=0,oldW=0;
  for(let k=0;k<this.density;k++){const ph=(phase+k/this.density)%1;const hann=.5-.5*Math.cos(ph*2*Math.PI);const rp=base+ph*this.grain*this.rate;
   l+=this.sample(0,rp)*hann;r+=this.sample(1,rp)*hann;w+=hann;
   if(this.grainFade>0){const oldPhase=((frame%this.oldGrain)/this.oldGrain+k/this.density)%1,oldWin=.5-.5*Math.cos(oldPhase*2*Math.PI),oldPos=(this.hold?this.base:this.write)-this.oldGrain*Math.max(compat?2.15:2.1,this.oldRate+.02)+oldPhase*this.oldGrain*this.oldRate;oldL+=this.sample(0,oldPos)*oldWin;oldR+=this.sample(1,oldPos)*oldWin;oldW+=oldWin;}}
  let left=l/Math.max(.5,w),right=r/Math.max(.5,w);if(this.grainFade>0){const mix=1-this.grainFade/Math.max(1,Math.round(sr*.025));left=oldL/Math.max(.5,oldW)*(1-mix)+left*mix;right=oldR/Math.max(.5,oldW)*(1-mix)+right*mix;this.grainFade--;if(!this.grainFade&&(this.pendingGrain!==null||this.pendingRate!==null)){const next=this.pendingGrain??this.grain,nextRate=this.pendingRate??this.rate;this.pendingGrain=this.pendingRate=null;if(next!==this.grain||nextRate!==this.rate){this.oldGrain=this.grain;this.oldRate=this.rate;this.grain=next;this.rate=nextRate;this.grainFade=Math.round(sr*.025);}}}
  out[0][i]=left;if(out[1])out[1][i]=right;
 }
 return true;
 }
}
registerProcessor('noisey-grain',NoiseyGrain);

// A stochastic, overlap-add processor for the proximity field. The independent
// grain clocks avoid periodic retriggers when changing size/rate. Every grain
// starts and ends at zero via a Hann window; no square splices.
class ConstellationCloud extends AudioWorkletProcessor {
 constructor(){super();this.size=Math.ceil(sampleRate*4);this.ring=[new Float32Array(this.size),new Float32Array(this.size)];
  this.write=0;this.recorded=0;this.grains=[];this.clock=0;this.sizeSec=.23;this.rate=1;
  this.density=3;this.jitter=.26;this.activity=1;this.freeze=false;this.frozenWrite=0;this.spread=.35;
  this.resumeLeft=0;this.resumeFrom=[0,0];this.randState=4711;this.normLevel=1;this.outputFade=1;this.fadeMode=0;this.holdPending=null;this.fx2Mode=false;this.dcPrevIn=[0,0];this.dcPrevOut=[0,0];this.port.onmessage=e=>{const d=e.data||{};
   if(d.type==='grain')this.sizeSec=Math.max(.035,Math.min(1.7,+d.sec||.23));
   if(d.type==='density')this.density=Math.max(1,Math.min(7,+d.value||3));
   if(d.type==='rate')this.rate=Math.max(.20,Math.min(2.4,+d.rate||1));
   if(d.type==='jitter')this.jitter=Math.max(0,Math.min(1,+d.value||0));
   if(d.type==='activity')this.activity=Math.max(.15,Math.min(1,+d.value||0));
   if(d.type==='spread')this.spread=Math.max(0,Math.min(1,+d.value||0));
   if(d.type==='hold'){this.holdPending=!!d.on;if(this.holdPending!==this.freeze)this.fadeMode=1;else if(this.fadeMode===1)this.fadeMode=2;}
   if(d.type==='fx2mode')this.fx2Mode=!!d.on;
  };
 }
 random(){if(compat)return Math.random();this.randState=(1664525*this.randState+1013904223)>>>0;return this.randState/4294967296}
 sample(ch,p){const ix=((Math.floor(p)%this.size)+this.size)%this.size;const frac=p-Math.floor(p);
  return this.ring[ch][ix]*(1-frac)+this.ring[ch][(ix+1)%this.size]*frac;}
 startGrain(){if(this.recorded<sampleRate*.075||this.random()>this.activity)return;
  let len=Math.max(128,Math.round(this.sizeSec*sampleRate*(.82+this.random()*.36)));
  len=Math.min(len,Math.max(256,Math.floor((this.recorded-256)/Math.max(1.3,this.rate*1.4))));
  // Read at a variable distance behind the write cursor, never from unrecorded space.
  const back=Math.min(this.recorded-128,this.size-128-Math.ceil(len*Math.max(0,1-this.rate*.74)),Math.max(len*Math.max(1.25,this.rate*1.35),Math.min(this.size*.78,len*(1.9+this.random()*this.jitter*5))));
  const base=(this.freeze?this.frozenWrite:this.write)-back;
  if(compat&&this.grains.length>=10)return;
  const flavor=this.fx2Mode?this.random():1;
  const fx2Ratio=this.fx2Mode?(flavor<.18?.75:flavor<.29?1.125:1):1;
  const rate=this.rate*fx2Ratio*(1+(this.random()-.5)*this.jitter*.012);
  const pan=(this.random()-.5)*this.spread*.70;
  if(this.grains.length>=10)return; // Never steal an unfinished window: it causes audible clicks.
  this.grains.push({base,rate,len,age:0,pan,wl:Math.sqrt(Math.max(0,1-pan)),wr:Math.sqrt(Math.max(0,1+pan))});
 }
 process(inputs,outputs){const input=inputs[0]||[],out=outputs[0];if(!out)return true;
  for(let i=0;i<out[0].length;i++){
   if(this.fadeMode===1){this.outputFade=Math.max(0,this.outputFade-1/(sampleRate*.014));
    if(this.outputFade<=0){this.grains.length=0;this.clock=0;this.freeze=this.holdPending;if(this.freeze)this.frozenWrite=this.write;else{const last=(this.write+this.size-1)%this.size;this.resumeFrom=[this.ring[0][last],this.ring[1][last]];this.resumeLeft=Math.max(1,Math.round(sampleRate*.014));}this.fadeMode=2;}
   }else if(this.fadeMode===2){this.outputFade=Math.min(1,this.outputFade+1/(sampleRate*.032));if(this.outputFade>=1)this.fadeMode=0;}
   const l=input[0]?.[i]||0,r=input[1]?.[i]??l;
   if(!this.freeze){const blend=this.resumeLeft>0?1-this.resumeLeft/Math.max(1,Math.round(sampleRate*.014)):1;this.ring[0][this.write]=this.resumeFrom[0]+(l-this.resumeFrom[0])*blend;this.ring[1][this.write]=this.resumeFrom[1]+(r-this.resumeFrom[1])*blend;if(this.resumeLeft>0)this.resumeLeft--;this.write=(this.write+1)%this.size;this.recorded=Math.min(this.size,this.recorded+1);}
   this.clock--;
   if(this.clock<=0){this.startGrain();const nominal=this.sizeSec*sampleRate/Math.max(1.0,this.density);
    this.clock=Math.max(100,nominal*(1+(this.random()-.5)*this.jitter*.9));}
   let sumL=0,sumR=0,total=0;
   for(let j=this.grains.length-1;j>=0;j--){const g=this.grains[j];
    if(g.age>=g.len){this.grains.splice(j,1);continue;}
    const phase=g.age/g.len,window=.5-.5*Math.cos(2*Math.PI*phase);
    const p=g.base+g.age*g.rate;
    const a=this.sample(0,p),b=this.sample(1,p),mid=.5*(a+b),side=.5*(a-b);
    const wl=g.wl,wr=g.wr;
    sumL+=(mid+side*.82)*window*wl;sumR+=(mid-side*.82)*window*wr;total+=window;g.age++;
   }
   // Controlled normalization: stable loudness as density changes, soft saturation.
   const desiredNorm=1/Math.max(1.0,Math.sqrt(Math.max(1,total)));
   this.normLevel+=(desiredNorm-this.normLevel)*.0009;
   // Switching capture/freeze only happens at silence after a short ramp.
   // DC rejection suppresses offsets without removing high frequency details.
   const srcL=Math.tanh(sumL*this.normLevel*.82)*this.outputFade;
   const srcR=Math.tanh(sumR*this.normLevel*.82)*this.outputFade;
   const hpL=srcL-this.dcPrevIn[0]+.996*this.dcPrevOut[0];
   const hpR=srcR-this.dcPrevIn[1]+.996*this.dcPrevOut[1];
   this.dcPrevIn[0]=srcL;this.dcPrevIn[1]=srcR;
   this.dcPrevOut[0]=hpL;this.dcPrevOut[1]=hpR;
   out[0][i]=hpL;
   if(out[1])out[1][i]=hpR;
  }
  return true;
 }
}
registerProcessor('constil-proximity-cloud',ConstellationCloud);
}
