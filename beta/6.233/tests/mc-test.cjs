const vm=require('vm'),fs=require('fs'),assert=require('assert')
let Processor
const ctx={AudioWorkletProcessor:class{port={}},registerProcessor:(name,c)=>Processor=c,sampleRate:48000}
vm.runInNewContext(fs.readFileSync('js/audio/spatial.js','utf8')+';spatialProcessor()',ctx)
for(let fx of ['clean','low','grain','freeze']){
 const p=new Processor(),out=Array.from({length:8},()=>new Float32Array(128)),input=new Float32Array(128)
 const g=new Float32Array(640);g[7]=1
 p.port.onmessage({data:{g,active:Array(8).fill(true),fx:Array(8).fill(fx)}})
 let total=0,tail=0
 for(let k=0;k<180;k++){
  for(let i=0;i<128;i++)input[i]=k<90?.1*Math.sin(2*Math.PI*220*(k*128+i)/48000):0
  out.forEach(v=>v.fill(0));p.process([[input]],[out])
  assert(out.slice(0,7).every(a=>a.every(x=>x===0)))
  for(let x of out[7]){assert(Number.isFinite(x)&&Math.abs(x)<1);total+=x*x;if(k>150)tail+=x*x}
 }
 assert(total>1);if(fx==='freeze')assert(tail>1)
 p.port.onmessage({data:{stop:true}});assert.equal(p.process([],[]),false)
 console.log(fx,total.toFixed(2),tail.toFixed(2))
}
const p=new Processor(),out=Array.from({length:8},()=>new Float32Array(128)),input=new Float32Array(128)
const g=new Float32Array(640).fill(.11),levels=Array(8).fill(1)
function send(){p.port.onmessage({data:{g,levels,active:Array(8).fill(true),fx:Array(8).fill('freeze')}})}
send()
let start=performance.now(),energy=new Float64Array(8)
for(let i=0;i<375;i++){
 if(i===170){levels[2]=0;send()}
 input.forEach((_,j)=>input[j]=i>=40&&i<120?.01*Math.sin((128*i+j)*.04):0)
 out.forEach(x=>x.fill(0))
 p.process(Array(64).fill([input]),[out])
 if(i>300)out.forEach((x,k)=>x.forEach(v=>energy[k]+=v*v))
}
console.log('1 s synthetic 64 inputs, eight freezes, elapsed ms',Math.round(performance.now()-start))
energy.forEach((x,k)=>assert(k===2?x<1e-9:x>.01))
console.log('Delayed onset and individual frozen output mute passed')
// Discrete render using both channels of both fixed return taps, including mono.
for(const sr of [44100,48000,96000]){
 ctx.sampleRate=sr
 const dsp=new Processor(),bus=Array.from({length:84},()=>[]),routing=new Float32Array(84*8)
 const vals=[.1,-.03,.12,-.04]
 vals.forEach((x,i)=>{bus[80+i]=[new Float32Array(128).fill(x)];routing[(80+i)*8+i]=1;routing[(80+i)*8+4+(i>>1)]=.5})
 let meters
 dsp.port.postMessage=d=>meters=d.peaks
 const send=()=>dsp.port.onmessage({data:{g:routing,active:Array(8).fill(true),sources:['Loop L','Loop R','FX L','FX R','Loop mono','FX mono','Off','Off'],trims:Array(8).fill(1),fx:Array(8).fill('clean')}})
 const run=blocks=>{for(let n=0;n<blocks;n++){out.forEach(x=>x.fill(0));dsp.process(bus,[out])}}
 send();run(100)
 ;[...vals,.035,.04,0,0].forEach((x,i)=>{assert(Math.abs(out[i][127]-.88*Math.tanh(x/.88))<1e-5);assert((meters[i]>0)===(i<6))})
 dsp.port.onmessage({data:{g:new Float32Array(672),active:Array(8).fill(false),sources:Array(8).fill('Off'),fx:Array(8).fill('clean')}})
 run(4);assert(out.every(a=>a.every(x=>x===0)))
 console.log(sr,'Hz · discrete returns, mono sums, meters and Off silence passed')
}
// Swap two outputs during a freeze and make sure the captured spectrum survives.
{
 ctx.sampleRate=48000
 const proc=new Processor(),signals=[new Float32Array(128).fill(.2),new Float32Array(128).fill(-.1)]
 const gains=new Float32Array(672);gains[0]=gains[9]=1
 const map=[1,2,3,4,5,6,7,8],fx=Array(8).fill('clean')
 const update=()=>proc.port.onmessage({data:{g:gains,active:Array(8).fill(true),fx,outputs:map}})
 const render=()=>{out.forEach(b=>b.fill(0));proc.process(signals.map(a=>[a]),[out])}
 update();for(let k=0;k<90;k++)render()
 let prev=out[0][127];assert(prev>.18)
 map[0]=2;map[1]=1;update()
 for(let k=0;k<8;k++){render();for(const y of out[0]){assert(Math.abs(y-prev)<.001);prev=y}}
 assert(prev<-.09&&out[1][127]>.18)
 fx[0]='freeze';update()
 for(let k=0;k<50;k++){signals[0].forEach((x,i)=>signals[0][i]=.12*Math.sin(.032*(128*k+i)));render()}
 assert(proc.rx[0].captured)
 const mag=proc.rx[0].mag.slice();signals[0].fill(0)
 map[0]=8;map[7]=2;update()
 for(let k=0;k<25;k++)render()
 assert.deepEqual(proc.rx[0].mag,mag);assert(out[7].some(v=>Math.abs(v)>.001))
 assert(out[1].every(v=>v===0))
 map.reverse();update();render();map.reverse();update()
 for(let k=0;k<20;k++)render()
 assert.equal(proc.mapping[7],0)
 console.log('Live output swaps: continuous ramp, frozen spectrum, channel isolation and rapid remap passed')
}
// Two unrelated voices can occupy the same worklet port on consecutive ticks.
{
 const p=new Processor(),input=new Float32Array(128).fill(.25)
 const render=()=>{const out=Array.from({length:8},()=>new Float32Array(128));p.process([[input]],[out]);return out}
 const g=new Float32Array(672),send=reset=>p.port.onmessage({data:{g,reset,fx:Array(8).fill('clean'),active:Array(8).fill(true)}})
 g[0]=1;send([]);for(let k=0;k<40;k++)render()
 assert(render()[0][127]>.15)
 g[0]=0;g[7]=1;send([0])
 const out=render()
 assert(out[0].every(v=>v===0),'reused port sent new voice to previous speaker')
 assert(out[7][127]>0)
 send([]);assert(render()[7][0]>0,'continuing voice lost its ramp')
 console.log('Reused input isolation and continuing voice ramp passed')
}
{
 const p=new Processor(),inputs=Array.from({length:84},()=>[])
 inputs[80]=[new Float32Array(128).fill(.25)]
 inputs[81]=[new Float32Array(128).fill(-.125)]
 for(let i=0;i<=8;i++){
  const loopOut=[i,i?9-i:0]
  p.port.onmessage({data:{loopOut,g:new Float32Array(672),active:Array(8).fill(false),fx:Array(8).fill('clean')}})
  for(let block=0;block<8;block++){
   const out=Array.from({length:8},()=>new Float32Array(128))
   p.process(inputs,[out])
   if(block===7)out.forEach((buf,j)=>assert(buf.every(v=>v===(j+1===i?.25:j+1===loopOut[1]?-.125:0))))
  }
 }
 console.log('Independent Looper L/R, Off and outputs 1–8 passed')
}
{
 const p=new Processor(),inputs=Array.from({length:84},()=>[])
 const bus=new Float32Array(128).fill(.25)
 inputs[80]=[bus];inputs[81]=[bus]
 let meter
 p.port.postMessage=m=>meter=m
 p.port.onmessage({data:{loopOut:[8,8],outputs:[8,2,3,4,5,6,7,1],g:new Float32Array(672),active:Array(8).fill(false),fx:Array(8).fill('clean')}})
 for(let i=0;i<48;i++)p.process(inputs,[Array.from({length:8},()=>new Float32Array(128))])
 assert(meter.peaks.every(v=>!v))
 assert.deepEqual([...meter.outputPeaks],[0,0,0,0,0,0,0,.5])
 console.log('Post-patch metering includes summed direct returns')
}
