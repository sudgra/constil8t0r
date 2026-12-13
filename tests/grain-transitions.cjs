// Opt-in deterministic discontinuity investigation, not a listening or realtime test.
// Run: node tests/grain-transitions.cjs [--strict]
// Exact processor source, deterministic low-frequency three-harmonic stereo input.
// Worklet-sized and compatibility-sized blocks; no host audio graph or browser timing.
// --strict reports a failure if this fixture exceeds 0.05 full-scale adjacent-sample step.
// This is a conservative fixture threshold, not a universal audibility criterion.
const fs=require('node:fs');
const src=fs.readFileSync(process.env.CONSTIL_HTML||'index.html','utf8').split('// This is *time-domain grain freeze*')[1].split('function refreshFxParameters')[0].split('\n').slice(1).join('\n');
function render(src,name,compat,sr){
 let seed=4711;const M=Object.create(Math);M.random=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
 const classes={};const setup=new Function('Math',src+'\nreturn defineGrains;')(M);setup(class{constructor(){this.port={}}},(name,C)=>classes[name]=C,sr,compat);
 const n=compat?1024:128,proc=new classes[name]({processorOptions:{rate:1,grain:.11}});
 const events=[[1,'density',{value:5}],[1.5,'rate',{rate:2.4}],[1.52,'grain',{sec:.035}],[2.25,'hold',{on:true}],[2.55,'hold',{on:false}],[3.3,'rate',{rate:1}],[4.4,'grain',{sec:.23}],[5.3,'hold',{on:true}],[5.6,'hold',{on:false}]].map(([t,type,p])=>({frame:Math.ceil(t*sr/n)*n,type,...p,peak:0,peakFrame:null}));
 const input=[new Float32Array(n),new Float32Array(n)],out=[new Float32Array(n),new Float32Array(n)];const prior=[0,0];let peak=0,maxStep=0,frameAt=0,channelAt=0,wraps=[],nonfinite=0;
 proc.port.onmessage({data:{type:'fx2mode',on:true}});
 for(let f=0;f<sr*7;f+=n){
  for(const e of events)if(e.frame===f)proc.port.onmessage({data:e});
  for(let i=0;i<n;i++)for(let ch=0;ch<2;ch++){const t=(f+i)/sr,a=2*Math.PI*(ch?117:83)*t;input[ch][i]=.18*Math.sin(a)+.045*Math.sin(3*a)+.02*Math.sin(5*a);}
  const w=proc.write;proc.process([input],[out]);if(proc.write<w)wraps.push(f);
  for(let i=0;i<n;i++)for(let ch=0;ch<2;ch++){const v=out[ch][i],d=Math.abs(v-prior[ch]);prior[ch]=v;if(!Number.isFinite(v))nonfinite++;peak=Math.max(peak,Math.abs(v));if(d>maxStep){maxStep=d;frameAt=f+i;channelAt=ch;}for(const e of events)if(f+i>=e.frame&&f+i<e.frame+Math.round(.05*sr)&&d>e.peak){e.peak=d;e.peakFrame=f+i;}}
 }
 return {name,compat,sr,peak,maxStep,frameAt,channelAt,wraps,nonfinite,events:events.map(({type,frame,peak,peakFrame})=>({type,frame,peak,peakFrame}))};
}
for(const sr of [44100,48000])for(const name of ['noisey-grain','constil-proximity-cloud'])for(const compat of [false,true]){
 const r=render(src,name,compat,sr);
 console.log(JSON.stringify({...r,largeStep:r.maxStep>.05}));
 if(r.nonfinite||r.peak<=0||r.peak>=1||!r.wraps.length||(process.argv.includes('--strict')&&r.maxStep>.05))process.exitCode=1;
}
