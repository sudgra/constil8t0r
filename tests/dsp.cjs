// Compare each adapter to the pre-refactor v6.190 processor in the same JS VM.
// No floating point hashes across different hardware or JS runtimes.
const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const reference=fs.readFileSync('tests/fixtures/grains-6.190.txt','utf8');
const candidate=fs.readFileSync(process.env.CONSTIL_HTML||'index.html','utf8').split('// This is *time-domain grain freeze*')[1].split('function refreshFxParameters')[0].split('\n').slice(1).join('\n');
function render(src,name,fallback,sr){
 let seed=4711;
 const MathSeed=Object.create(Math);
 MathSeed.random=()=>((seed=(1664525*seed+1013904223)>>>0)/4294967296);
 const classes={};
 const c=vm.createContext({sampleRate:sr,Float32Array,Math:MathSeed,AudioWorkletProcessor:class{constructor(){this.port={}}},registerProcessor:(name,C)=>classes[name]=C});
 vm.runInContext(src+'\nthis.source=GRAIN_PROCESSOR',c);
 vm.runInContext(c.source,c);
 const ctx={sampleRate:sr,createScriptProcessor:()=>({})};
 const cloud=name==='constil-proximity-cloud';
 const node=fallback?(cloud?c.fallbackProximityCloud(ctx):c.fallbackGrainNode(ctx,1,.11)):new classes[name]({processorOptions:{rate:1,grain:.11}});
 const send=d=>fallback?node.port.postMessage(d):node.port.onmessage({data:d});
 const n=fallback?1024:128;
 const result=new Float32Array(Math.ceil(sr*6/n)*n*2);
 const input=[new Float32Array(n),new Float32Array(n)];
 send({type:'fx2mode',on:true});
 for(let f=0;f<result.length/2;f+=n){
  if(f===49152||f===50176||f===51200){
   send({type:'grain',sec:f===50176?.18:.3});
   send({type:'rate',rate:f===49152?1.5:1.125});
  }
  if(cloud&&(f===98304||f===147456))send({type:'hold',on:f===98304});
  for(let i=0;i<n;i++){
   input[0][i]=.32*Math.sin((i+f)*2*Math.PI*223.13/sr);
   input[1][i]=.28*Math.sin((i+f)*2*Math.PI*317.3/sr);
  }
  const out=[result.subarray(f,f+n),result.subarray(result.length/2+f,result.length/2+f+n)];
  if(fallback)node.onaudioprocess({inputBuffer:{getChannelData:i=>input[i]},outputBuffer:{length:n,getChannelData:i=>out[i]}});
  else node.process([input],[out]);
 }
 return result;
}
for(const sr of [44100,48000])for(const name of ['noisey-grain','constil-proximity-cloud'])for(const fallback of [false,true]){
 const old=render(reference,name,fallback,sr),now=render(candidate,name,fallback,sr);
 let error=0,peak=0,step=0,dc=0;
 for(let i=0;i<now.length;i++){
  error=Math.max(error,Math.abs(now[i]-old[i]));
  peak=Math.max(peak,Math.abs(now[i]));dc+=now[i];
  if(i&&i!==now.length/2)step=Math.max(step,Math.abs(now[i]-now[i-1]));
 }
 dc/=now.length;
 console.log(sr,name,fallback?'fallback':'worklet',{error,peak,step,dc});
 assert(error<1e-6&&peak>.01&&peak<1&&step<.1&&Math.abs(dc)<.01);
}
