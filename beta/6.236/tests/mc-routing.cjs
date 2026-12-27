const vm=require('vm'),fs=require('fs'),assert=require('assert')
const elements={}
class El{
 constructor(){this.children=[];this.style={setProperty(){}};this.classList={toggle(){},contains(){return false}};this.dataset={}}
 append(...a){this.children.push(...a)}after(){}
 querySelector(k){return elements[k]??=new El}
 setAttribute(){} setPointerCapture(){}
 getBoundingClientRect(){return this===elements[".xy-performance-bar"]?{left:40,top:375,width:640,height:44}:{width:720,height:440,left:0,top:0}}
}
const edges=[];class Audio{gain={value:.7,setTargetAtTime(x){this.value=x}};connect(n,...ports){edges.push({from:this,to:n,ports});return n}disconnect(n){for(let i=edges.length-1;i>=0;i--)if(edges[i].from===this&&(!n||edges[i].to===n))edges.splice(i,1)}}
let packet,tick,download
const a={currentTime:0,destination:{maxChannelCount:2,channelCount:2},createGain:()=>new Audio,createChannelSplitter:()=>new Audio,createChannelMerger:()=>new Audio,resume:async()=>{},audioWorklet:{addModule:async()=>{}}}
let voice={pan:0,midi:66,id:1,gain:new Audio}
El.prototype.click=function(){download=this.href};const doc=new El;doc.body=new El;doc.createElement=()=>new El
const ctx={document:doc,window:{addEventListener(){}},$:()=>new El,clamp:(v,a,b)=>Math.min(b,Math.max(v,a)),state:{audio:a,running:true,voices:[voice],master:new Audio,fx:{returnLeveler:new Audio},performance:{loopReturn:new Audio,liveLevel:new Audio,output:{out:new Audio,level:new Audio}}},sky:new El,innerWidth:1280,innerHeight:900,musicClock:{add(f){tick=f}},AudioWorkletNode:class extends Audio{port={postMessage(x){packet=x}}},maxMidi:96,minMidi:36,URL,Blob,setTimeout}
for(const name of ['Out','Count'])elements['#mc'+name]=Object.assign(new El,{type:'number',id:'mc'+name})
vm.runInNewContext(fs.readFileSync('js/audio/spatial.js','utf8')+'\n'+fs.readFileSync('js/controllers/61-spatial.js','utf8'),ctx)
;(async()=>{
 const run=async v=>{doc.querySelector('#mcRoute').value=v;await elements['#mcRoute'].onchange();console.log(elements['#mcStatus'].textContent)}
 await run('Discrete');assert.equal(elements['#mcRoute'].value,'Stereo')
 let attempts=0
 a.audioWorklet.addModule=async()=>{throw Error('blocked')}
 await run('Preview')
 assert.equal(elements['#mcRoute'].value,'Stereo')
 assert(!elements['#mcRoute'].disabled)
 a.audioWorklet.addModule=async url=>{
  attempts++
  if(url.startsWith('blob:'))throw Error('blob blocked')
  assert(url.startsWith('data:'))
  let registered=false
  vm.runInNewContext(decodeURIComponent(url.slice(url.indexOf(',')+1)),{AudioWorkletProcessor:class{},sampleRate:48000,registerProcessor(name){registered=name==='constil-spatial'}})
  assert(registered)
 }
 await run('Preview')
 assert.equal(attempts,2)
 const preview=edges.find(e=>e.from===voice.gain).to
 await run('Discrete')
 assert.equal(elements['#mcRoute'].value,'Preview')
 assert.equal(edges.find(e=>e.from===voice.gain).to,preview)
 const second={...voice,id:2,gain:new Audio}
 ctx.state.voices=[second];tick();assert.deepEqual([...packet.reset],[0])
 tick();assert.equal(packet.reset.length,0)
 ctx.state.voices=[voice];tick();assert.deepEqual([...packet.reset],[0])
 console.log('Unsupported Discrete preserved Preview and replacement voices reset only their own inputs')
 for(let j=0;j<=1000;j++){
  voice.pan=2*j/1000-1;tick()
  assert(Math.abs(packet.g.reduce((s,x)=>s+x*x,0)-1)<.0001)
 }
 elements['#mcMode'].id='mcMode';elements['#mcMode'].value='Fields';elements['#mcMode'].onchange();voice.pan=0;tick();assert(packet.g.every(x=>x===0))
 voice.midi=88;tick();assert(packet.g[0]>0)
 await run('Stereo');a.destination.maxChannelCount=8;await run('Discrete');assert.equal(a.destination.channelCount,8);await run('Stereo');assert.equal(a.destination.channelCount,2)
 const change=(id,value)=>{const n=elements['#mc'+id];n.id='mc'+id;n.value=value;n.onchange()}
 const output=elements['#mcOut']
 Object.assign(output,{type:'number',id:'mcOut',min:1,max:8,step:1})
 Object.defineProperty(output,'valueAsNumber',{get(){return +this.value}})
 await run('Discrete')
 const processor=edges.find(e=>e.from===voice.gain).to
 change('Out',8);assert.deepEqual([...packet.outputs],[8,2,3,4,5,6,7,1])
 await run('Discrete');assert.equal(edges.find(e=>e.from===voice.gain).to,processor)
 change('Out',1);assert.deepEqual([...packet.outputs],[1,2,3,4,5,6,7,8])
 await run('Stereo')
 console.log('Live swap and reapply preserved the worklet')
 const save=async()=>{elements['#mcSave'].onclick();return (await fetch(download)).json()}
 const load=async p=>elements['#mcFile'].onchange({target:{files:[{size:1024,text:async()=>JSON.stringify(p)}]}})
 change('Source','Slot 1');change('Mode','Orbit');a.currentTime=1;tick();a.currentTime+=.1;tick()
 const saved=await save();assert(saved.phase>0)
 change('Source','Off');await load(saved);assert.deepEqual(await save(),saved)
 for(let k=1;k<=8;k++){saved.inputs.Orbit[0]=saved.receivers[0].source='Slot '+k;await load(saved);assert.deepEqual(await save(),saved)}
 for(let bad of [{source:'Slot 9'},{level:105},{out:2},{r:0},{fx:'missing'}]){
  const o=structuredClone(saved);Object.assign(o.receivers[0],bad);await load(o);assert.deepEqual(await save(),saved)
 }
 console.log('All eight slot patches, orbit phase and five invalid patches passed')
 const legacy=structuredClone(saved);delete legacy.inputs
 await load(legacy);assert.equal((await save()).receivers[0].source,'Slot 8')
 change('Mode','Linear');change('Source','Loop L');await run('Preview')
 const performance=ctx.state.performance
 assert.equal(edges.filter(e=>e.from===performance.loopReturn).length,1)
 assert.equal(edges.filter(e=>e.from===ctx.state.fx.returnLeveler).length,1)
 performance.liveLevel.gain.value=0
 for(const [source,L,R,F,G] of [['Loop L',1,0,0,0],['Loop R',0,1,0,0],['Loop mono',.5,.5,0,0],['FX L',0,0,1,0],['FX R',0,0,0,1],['FX mono',0,0,.5,.5]]){
  change('Source',source);tick()
  assert.deepEqual([80,81,82,83].map(i=>packet.g[i*8]),[L,R,F,G])
  assert.equal(packet.g[0],0)
  assert.equal(packet.trims[0],source.startsWith('Loop')?1:0)
 }
 change('Mode','Orbit');tick();assert.equal(packet.sources[0],'Slot 8')
 change('Mode','Linear');tick();assert.equal(packet.sources[0],'FX mono')
 const testMaps=await save()
 await load({...testMaps,inputs:{Orbit:['invalid']}});assert.deepEqual(await save(),testMaps)
 await load(testMaps);assert.deepEqual(await save(),testMaps)
 await run('Discrete');await run('Preview');await run('Stereo')
 assert.equal(edges.filter(e=>[performance.loopReturn,ctx.state.fx.returnLeveler].includes(e.from)).length,0)
 console.log('6 fixed returns, legacy and multi-layout recall, repeated route teardown passed')
 const field=doc.body.children[0],pivot=field.children.find(b=>b.id==='mcPivot'),grip=field.children.find(b=>b.id==='mcRadiusHandle')
 const point=(x,y,id=3)=>({clientX:x*720,clientY:y*440,button:0,pointerId:id,preventDefault(){},stopPropagation(){}})
 const old=await save();delete old.station;delete old.inputs
 await load(old);assert.deepEqual((await save()).station,{x:50,y:50,size:100})
 doc.body.children[1].hidden=false;field.hidden=false;change('Mode','Orbit')
 pivot.onpointerdown(point(.5,.5));pivot.onpointermove(point(.29,.37,99));assert.equal((await save()).station.x,50)
 pivot.onpointermove(point(.29,.37));pivot.onpointercancel(point(.29,.37));assert.equal((await save()).station.x,50)
 pivot.onpointerdown(point(.5,.5));pivot.onpointermove(point(.29,.37));pivot.onpointerup(point(.29,.37))
 pivot.onwheel({preventDefault(){},deltaY:1})
 const moved=await save();assert.deepEqual(moved.station,{x:29,y:37,size:98})
 for(let j=0;j<250;j++){
  a.currentTime+=.1;tick()
  for(const b of field.children.slice(0,8)){
   const x=parseFloat(b.style.left)/720,y=parseFloat(b.style.top)/440
   assert(x>=-1e-8&&x<=1+1e-8&&y>=-1e-8&&y<=1+1e-8)
   assert(Math.abs(Math.hypot(x-.29,y-.37)-.29)<1e-6)
  }
 }
 elements['#mcHome'].onclick();await load(moved);assert.match(elements['#mcStatus'].textContent,/Patch loaded/);assert.deepEqual(await save(),moved)
 await load({...moved,station:{x:-1,y:10,size:25}});assert.deepEqual(await save(),moved)
 change('Mode','Fields');const dot=field.children[0]
 dot.onpointerdown(point(.5,.13));dot.onpointermove(point(.3,.3));dot.onpointerup(point(.3,.3))
 grip.onpointerdown(point(.5,.5));grip.onpointermove(point(.3,.55));grip.onpointerup(point(.3,.55))
 assert(Math.abs((await save()).receivers[0].r-.25)<1e-6)
 dot.onpointerdown(point(.3,.3));dot.onpointermove(point(.4,.6));dot.onlostpointercapture(point(.4,.6))
 assert.equal((await save()).receivers[0].x,.3)
 console.log('Orbit bounds, phase, center, resize, pointer ownership, cancellation and legacy patch passed')
 const count=elements['#mcCount']
 Object.assign(count,{type:'number',id:'mcCount',min:2,max:8,step:1})
 Object.defineProperty(count,'valueAsNumber',{get(){return +this.value}})
 change('Count',4);a.destination.maxChannelCount=4;await run('Discrete')
 const original=edges.find(e=>e.from===voice.gain).to
 change('Count',8);assert.equal((await save()).count,4);assert.equal(count.value,4)
 assert.equal(edges.find(e=>e.from===voice.gain).to,original)
 assert.equal(elements['#mcTest'].disabled,false)
 output.onpointerdown(point(0,.2));output.onpointermove(point(0,.1,77));assert.equal(output.value,1)
 output.onpointermove(point(0,.1));assert.equal(output.value,4)
 output.onpointercancel(point(0,.1));assert.equal((await save()).receivers[0].out,1)
 output.onpointerdown(point(0,.2));output.onpointermove(point(0,.1));output.onlostpointercapture(point(0,.1))
 assert.equal((await save()).receivers[0].out,4)
 await run('Stereo');assert.equal(elements['#mcTest'].disabled,true)
 console.log('Unsupported speaker expansion, numeric pointer ownership, limits, cancellation and Test button passed')
 const custom=await save()
 change('Count',3);change('Count',8)
 assert.deepEqual((await save()).receivers.map(r=>[r.x,r.y,r.r]),custom.receivers.map(r=>[r.x,r.y,r.r]))
 elements['#mcReset'].onclick()
 for(let n=2;n<=8;n++){change('Count',n);const q=await save();for(let i=0;i<n;i++){const r=q.receivers[i],angle=2*Math.PI*i/n;assert(Math.abs(r.x-.5-.37*Math.sin(angle))<1e-6);assert(Math.abs(r.y-.5+.37*Math.cos(angle))<1e-6)}}
 elements['#mcLeft'].onchange({target:{value:'7'}});elements['#mcRight'].onchange({target:{value:'8'}});const loopPatch=await save();assert.deepEqual(loopPatch.loopOut,[7,8]);change('Count',3);assert.deepEqual((await save()).loopOut,[0,0]);await load(loopPatch);assert.deepEqual((await save()).loopOut,[7,8])
 change('Mode','Linear');change('Source','Selected');voice.pan=-1
 ctx.state.selected=new Set()
 await run('Preview');tick();assert.equal(packet.g[0],0)
 ctx.state.selected.add(voice.id);tick();assert.equal(packet.g[0],1)
 ctx.state.selected.clear();tick();assert.equal(packet.g[0],0)
 await run('Stereo')
 const panel=doc.body.children[1]
 panel.hidden=true
 await run('Preview')
 assert.equal(elements['#mcRoute'].value,'Preview')
 assert(field.inert&&!field.hidden);assert(field.style.clipPath.startsWith("path(evenodd"))
 for(const layout of ['Linear','Fields','Orbit']){
  change('Mode',layout)
  for(const n of [2,7,8]){
   change('Count',n)
   await new Promise(resolve=>setTimeout(resolve,55))
   assert.equal((await save()).count,n)
   assert(field.inert)
  }
 }
 await run('Stereo')
 assert(field.hidden&&elements['#mcRoute'].value==='Stereo')
 console.log('Routing controls, crossfades, fields and restoration passed')
})()
