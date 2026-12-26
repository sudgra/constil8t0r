;(()=>{
const returns=['Loop L','Loop R','Loop mono','FX L','FX R','FX mono']
const sources=['All','Selected','Odd','Even','Off',...returns,...Array.from({length:8},(_,i)=>'Slot '+(i+1))]
const effects=['clean','grain','freeze','low'],modes=['Linear','Fields','Orbit'],tau=Math.PI*2
const initial=i=>({x:.5+.37*Math.sin(tau*i/8),y:.5-.37*Math.cos(tau*i/8),r:.34,fx:'clean',out:i+1,source:'All',level:85})
let count=8,mode='Linear',hz=.04,angle=0,last=0,selected=0,receivers=Array.from({length:8},(_,i)=>initial(i))
// Inputs 0–79 are live voices. Two independent stereo taps occupy 80–83.
const taps=[],inputMaps={}
const snapshotInputs=()=>receivers.map(r=>r.source)
function switchLayout(next){
 if(next===mode)return
 inputMaps[mode]=snapshotInputs()
 mode=next
 if(inputMaps[mode])receivers.forEach((r,i)=>r.source=inputMaps[mode][i])
}
let node,a,split,merger,volume,gate,route='Stereo',busy=false,original,oldInterpretation,loaded,drag,slots=new Map(),paths=[],lastActive=[]
const field=document.createElement('div'),panel=document.createElement('section')
field.id='mcField';panel.id='mcPanel';panel.hidden=field.hidden=true
panel.setAttribute('aria-label','Multichannel settings')
document.body.append(field,panel)
const el=id=>panel.querySelector('#mc'+id)
const options=xs=>xs.map(x=>'<option>'+x+'</option>').join('')
const num=(id,min,max,step)=>'<input type="number" id="mc'+id+'" min="'+min+'" max="'+max+'" step="'+step+'">'
panel.innerHTML=`<header><strong>◌ &nbsp; Spatial</strong><button id="mcFold" title="Fold">−</button><button id="mcClose" title="Close">×</button></header>
<div class="mcBody">
<div class="mcLine"><label>Layout<select id="mcMode">${options(modes)}</select></label><label>Speakers${num('Count',2,8,1)}</label><label id="mcRate">Orbit Hz${num('Hz',-2,2,.01)}</label></div>
<small id="mcHint"></small><div id="mcStrip"></div>
<div class="mcLine"><label>Processing<select id="mcFx"><option value="clean">D · Clean</option><option value="grain">A · Grain morph</option><option value="freeze">B · Spectral freeze</option><option value="low">C · Low response</option></select></label>
<label>Input<select id="mcSource">${options(sources)}</select></label><label>Out${num('Out',1,8,1)}</label></div>
<div class="mcLine"><label>Level %${num('Level',0,100,1)}</label><div class="mcLine" id="mcGeometry"><label>Radius %${num('R',3,150,1)}</label><label>X %${num('X',0,100,1)}</label><label>Y %${num('Y',0,100,1)}</label></div>
</div><div class="mcLine"><button id="mcReset">Arrange</button><button id="mcLoad">Load patch</button><button id="mcSave">Save patch</button><input hidden type="file" accept=".json" id="mcFile"></div>
<div class="mcLine"><select aria-label="Output mode" id="mcRoute">${options(['Stereo','Preview','Discrete'])}</select><button id="mcTest">Test</button><button id="mcApply">Apply</button></div>
<output id="mcStatus" aria-live="polite"></output><small id="mcSourceNote"></small><small>Preview folds to stereo. Recording stays on the stereo mix.</small></div>`
const status=s=>el('Status').textContent=s
function layout(i){
 const r=receivers[i]
 if(mode==='Linear')return [i/(count-1),.5]
 if(mode==='Fields')return [r.x,r.y]
 const scale=Math.max(1,2*Math.hypot(r.x-.5,r.y-.5)),x=(r.x-.5)/scale,y=(r.y-.5)/scale
 return [.5+x*Math.cos(angle)-y*Math.sin(angle),.5+x*Math.sin(angle)+y*Math.cos(angle)]
}
function arrange(){
 for(let i=0;i<count;i++)Object.assign(receivers[i],{x:.5+.37*Math.sin(tau*i/count),y:.5-.37*Math.cos(tau*i/count)})
 angle=0;sync()
}
const keys=['Fx','Source','Out','Level','R','X','Y']
function sync(){
 const r=receivers[selected]
 el('Count').value=count;el('Hz').value=hz;el('Mode').value=mode;el('Rate').hidden=mode!=='Orbit'
 keys.forEach(k=>{let n=el(k);n.value=['X','Y','R'].includes(k)?Math.round(100*r[k.toLowerCase()]):r[k.toLowerCase()];n.disabled=mode==='Linear'&&['X','Y','R'].includes(k)})
 el('Out').max=count
 el('SourceNote').textContent=returns.includes(r.source)?'Fixed '+(r.source.startsWith('Loop')?'Looper':'shared effects')+' return · bypasses field position.':r.source.startsWith('Slot ')?'Slots follow the current live voice order.':'Inputs are remembered per layout. Loop and FX are fixed returns.'
 el('Geometry').hidden=el('Reset').hidden=mode==='Linear'
 el('Hint').textContent=mode==='Linear'?'Pan left to right across '+count+' outputs · equal power':mode==='Fields'?'Drag a speaker · scroll to resize its field':'Signed Hz sets direction · 0 holds the orbit'
 el('Reset').textContent='Ring'
 for(let i=0;i<8;i++){
  const b=el('Strip').children[i];b.title='Receiver '+(i+1)+' → Out '+receivers[i].out+' · '+receivers[i].fx;b.hidden=i>=count;b.setAttribute('aria-pressed',i===selected)
  field.children[i].hidden=i>=count
 }
 paint()
}
function paint(){
 if(field.hidden)return
 const bounds=sky.getBoundingClientRect()
 const dx=sky.width>60?30*bounds.width/sky.width:0,dy=sky.height>50?25*bounds.height/sky.height:0
 const box={left:bounds.left+dx,top:bounds.top+dy,width:bounds.width-2*dx,height:bounds.height-2*dy}
 Object.assign(field.style,{left:box.left+'px',top:box.top+'px',width:box.width+'px',height:box.height+'px'})
 for(let i=0;i<count;i++){
  const b=field.children[i],[x,y]=layout(i)
  b.style.left=x*box.width+'px';b.style.top=y*box.height+'px';b.style.setProperty('--diam',mode==='Linear'?'32px':receivers[i].r*200+'%')
  b.style.setProperty('--w',mode==='Linear'?'32px':receivers[i].r*2*box.width+'px')
  b.style.setProperty('--h',mode==='Linear'?'32px':receivers[i].r*2*box.height+'px')
  b.classList.toggle('picked',selected===i);b.classList.toggle('lit',!!lastActive[i])
 }
}
function tick(initializing=false){
 if(busy&&volume===null)return;
 const t=a?.currentTime??performance.now()/1000
 if(mode==='Orbit'&&drag==null&&last)angle=(angle+tau*hz*clamp(t-last,0,.25))%tau
 last=t
 if(!document.hidden&&!field.hidden)paint()
 if(!node||route==='Stereo'||busy&&!initializing)return
 const live=state.voices.filter(v=>!v.dead),present=new Set(live)
 for(const [v,id] of slots)if(!present.has(v)){for(const n of [v.gain,v.subGain])try{n?.disconnect(node,0,id)}catch{}slots.delete(v)}
 const taken=new Set(slots.values()),g=new Float32Array(84*8),active=Array(8).fill(false),positions=receivers.map((_,i)=>layout(i))
 for(const v of live){
  if(!slots.has(v)){
   let id=0;while(taken.has(id))id++;if(id>=80)continue
   v.gain.connect(node,0,id);v.subGain?.connect(node,0,id);slots.set(v,id);taken.add(id)
  }
  const offset=slots.get(v)*8,x=clamp((v.pan+1)/2,0,1),y=clamp((maxMidi-v.midi)/(maxMidi-minMidi),0,1)
  let power=0
  for(let i=0;i<count;i++){
   const r=receivers[i],s=r.source
   if(returns.includes(s)||s.startsWith('Slot ')&&live[Number(s.slice(5))-1]!==v||s==='Off'||s==='Selected'&&!state.selected.has(v.id)||s==='Odd'&&v.id%2===0||s==='Even'&&v.id%2!==0)continue
   const d=mode==='Linear'?Math.abs(x*(count-1)-i):Math.hypot(x-positions[i][0],y-positions[i][1])/r.r
   const w=d>=1?0:Math.cos(d*Math.PI/2)
   g[offset+i]=w;power+=w*w;if(w>.001)active[i]=true
  }
  for(let i=0;i<count;i++)g[offset+i]/=Math.sqrt(Math.max(1,power))
 }
 const p=state.performance,liveGain=clamp(state.master.gain.value*p.liveLevel.gain.value,0,1)
 const trims=receivers.map((r,i)=>{
  const k=returns.indexOf(r.source)
  if(k<0||i>=count)return liveGain
  const base=k<3?80:82,side=k%3
  // Fixed returns bypass the spatial weight, but follow receiver processing and routing.
  g[base*8+i]=side===2?.5:Number(side===0)
  g[(base+1)*8+i]=side===2?.5:Number(side===1)
  active[i]=true
  return k<3?1:clamp(p.liveLevel.gain.value,0,1)
 })
 volume.gain.setTargetAtTime(clamp(p.output.level.gain.value,0,1),a.currentTime,.014)
 node.port.postMessage({g,active,trims,sources:snapshotInputs(),testGain:liveGain,levels:receivers.map(r=>r.level/100),fx:receivers.map(r=>r.fx)})
}
function detach(){
 for(const [bus,tap] of taps){try{bus.disconnect(tap)}catch{}tap.disconnect()}
 taps.length=0
 if(node){node.onprocessorerror=null;node.port.onmessage=null}
 for(const [v,id] of slots)for(const n of [v.gain,v.subGain])try{n?.disconnect(node,0,id)}catch{}
 node?.port.postMessage({stop:true});slots.clear();for(const n of [node,split,merger,volume,...paths])n?.disconnect()
 node=split=merger=volume=null;paths=[];lastActive=[];for(const b of el('Strip').children)b.style.setProperty('--signal','0%')
 if(a&&original){a.destination.channelCount=original;a.destination.channelInterpretation=oldInterpretation;original=0}
 if(gate)gate.gain.setTargetAtTime(1,a.currentTime,.01)
 route='Stereo'
}
async function apply(target){
 if(busy)return
 busy=true
 try{
  if(target!=='Stereo'&&(!state.audio||!state.running))await startAudio()
  a=state.audio;if(!a)throw Error('Start audio first')
  if(target!=='Stereo')await a.resume()
  if(volume&&a.state==='running'){volume.gain.setTargetAtTime(0,a.currentTime,.005);await new Promise(r=>setTimeout(r,32))}
  detach()
  const dest=a.destination
  if(target!=='Stereo'){
   if(target==='Discrete'&&dest.maxChannelCount<count)throw Error('Device exposes '+dest.maxChannelCount+' channels. Choose Preview.')
   if(!a.audioWorklet)throw Error('Use HTTPS or localhost for spatial audio.')
   if(!loaded){
    const url=URL.createObjectURL(new Blob(['('+spatialProcessor.toString()+')()'],{type:'text/javascript'}))
    try{await a.audioWorklet.addModule(url);loaded=true}finally{URL.revokeObjectURL(url)}
   }
   original=dest.channelCount;oldInterpretation=dest.channelInterpretation
   dest.channelCount=target==='Discrete'?count:2;dest.channelInterpretation='discrete'
   if(!gate){gate=a.createGain();const out=state.performance.output.out;out.disconnect(dest);out.connect(gate).connect(dest)}
   node=new AudioWorkletNode(a,'constil-spatial',{numberOfInputs:84,numberOfOutputs:1,outputChannelCount:[8],channelCount:1,channelCountMode:'explicit'})
   node.onprocessorerror=()=>{detach();el('Route').value='Stereo';status('DSP stopped · stereo restored')}
   for(const [bus,base] of [[state.performance.loopReturn,80],[state.fx.returnLeveler,82]]){
    const tap=a.createChannelSplitter(2)
    taps.push([bus,tap]);bus.connect(tap)
    tap.connect(node,0,base);tap.connect(node,1,base+1)
   }
   node.port.onmessage=({data})=>{
    if(!data.peaks)return
    lastActive=data.peaks.map(v=>v>.0001)
    if(!panel.hidden)for(let i=0;i<count;i++){
     const value=clamp(1+Math.log10(Math.max(data.peaks[i],.00001))/3,0,1)
     el('Strip').children[i].style.setProperty('--signal',value*100+'%')
    }
   }
   split=a.createChannelSplitter(8);node.connect(split)
   merger=a.createChannelMerger(dest.channelCount);volume=a.createGain();volume.gain.value=0
   for(let i=0;i<count;i++){
    const n=receivers[i].out-1
    if(target==='Discrete')split.connect(merger,i,n)
    else for(let side=0;side<2;side++){
     const gain=a.createGain();paths.push(gain);gain.gain.value=(side?Math.sin:Math.cos)(n/(count-1)*Math.PI/2)/Math.sqrt(count/2)
     split.connect(gain,i);gain.connect(merger,0,side)
    }
   }
   merger.connect(volume).connect(dest)
   route=target;gate.gain.setTargetAtTime(0,a.currentTime,.012);tick(true)
  }
  status(route+' · '+dest.maxChannelCount+' device channels available')
 }catch(e){detach();status(e.message+' · Stereo')}
 finally{busy=false;el('Route').value=route}
}
function changed(){if(route!=='Stereo'&&!busy)apply(route)}
for(let i=0;i<8;i++){
 const b=document.createElement('button'),dot=document.createElement('button')
 b.textContent=dot.textContent=i+1;b.title=dot.title='Receiver '+(i+1)
 el('Strip').append(b);field.append(dot)
 b.onclick=dot.onclick=()=>{selected=i;sync()}
 dot.onpointerdown=e=>{e.preventDefault();e.stopPropagation();selected=i;sync()
 if(mode!=='Linear'){dot.setPointerCapture(e.pointerId);drag=i}}
 dot.onpointermove=e=>{
  if(drag!==i)return
  const r=field.getBoundingClientRect(),x=(e.clientX-r.left)/r.width-.5,y=(e.clientY-r.top)/r.height-.5,t=mode==='Orbit'?-angle:0
  receivers[i].x=clamp(.5+x*Math.cos(t)-y*Math.sin(t),0,1);receivers[i].y=clamp(.5+x*Math.sin(t)+y*Math.cos(t),0,1);sync()
 }
 dot.onlostpointercapture=()=>drag=null
 dot.onwheel=e=>{if(mode==='Linear')return;e.preventDefault();selected=i;receivers[i].r=clamp(receivers[i].r-Math.sign(e.deltaY)*.02,.03,1.5);sync()}
}
function commit(n){
 if(busy){sync();return}
 const k=n.id.slice(2),r=receivers[selected]
 let v=n.value
 if(n.type==='number'){
  if(!Number.isFinite(n.valueAsNumber)){sync();return}
  v=clamp(Math.round(n.valueAsNumber/+n.step)*+n.step,+n.min,+n.max)
 }
 if(k==='Mode')switchLayout(v)
 else if(k==='Count'){
  if(count!==v){
   count=v;selected=Math.min(selected,count-1)
   for(let i=0;i<count;i++)if(receivers[i].out>count){
    const other=receivers.slice(count).find(r=>r.out<=count)
    ;[receivers[i].out,other.out]=[other.out,receivers[i].out]
   }
   changed()
  }
 }else if(k==='Hz')hz=v
 else if(k==='Out'){if(v===r.out)return sync();const other=receivers.find(x=>x.out===v);if(other)other.out=r.out;r.out=v;changed()}
 else r[k.toLowerCase()]=['X','Y','R'].includes(k)?v/100:v
 sync()
}
for(const k of ['Mode','Count','Hz',...keys]){
 const n=el(k);n.onchange=()=>commit(n)
 if(n.type==='number'){
  n.onwheel=e=>{if(n.disabled)return;e.preventDefault();if(e.deltaY>0)n.stepDown();else n.stepUp();commit(n)}
  let start
  n.onpointerdown=e=>{if(e.button)return;start=[e.clientY,n.valueAsNumber];n.setPointerCapture(e.pointerId)}
  n.onpointermove=e=>{if(!start||!start.drag&&Math.abs(start[0]-e.clientY)<4)return;start.drag=true;e.preventDefault();n.value=start[1]+Math.round((start[0]-e.clientY)/(e.shiftKey?12:4))*Number(n.step);if(!['Count','Out'].includes(k))commit(n)}
  n.onpointercancel=()=>{if(start?.drag){n.value=start[1];commit(n)}start=null;sync()}
  n.onlostpointercapture=()=>{if(start&&n.valueAsNumber!==start[1])commit(n);start=null}
 }
}
el('Apply').onclick=()=>apply(el('Route').value)
el('Test').title='350 ms tone on the selected output, follows master volume';el('Test').onclick=()=>{if(!node||busy)return status('Apply Preview or Discrete first');node.port.postMessage({test:selected});status('Test · output '+receivers[selected].out)}
el('Reset').onclick=arrange
el('Save').onclick=()=>{
 const link=document.createElement('a')
 link.href=URL.createObjectURL(new Blob([JSON.stringify({format:'constil-mc-1',count,mode,hz,phase:angle,receivers,inputs:{...inputMaps,[mode]:snapshotInputs()}},null,2)],{type:'application/json'}))
 link.download='constil8t0R-'+mode+'-'+count+'.json';link.click();setTimeout(()=>URL.revokeObjectURL(link.href),2000)
}
el('Load').onclick=()=>el('File').click()
el('File').onchange=async e=>{
 try{
 const f=e.target.files[0];if(!f||f.size>65536)throw Error()
 const p=JSON.parse(await f.text()),valid=(v,min,max)=>Number.isFinite(v)&&v>=min&&v<=max
 if(busy||p.format!=='constil-mc-1'||!Number.isInteger(p.count)||!valid(p.count,2,8)||!modes.includes(p.mode)||!valid(p.hz,-2,2)||!valid(p.phase??0,-tau,tau)||!Array.isArray(p.receivers)||p.receivers.length!==8||new Set(p.receivers.map(r=>r.out)).size!==8||p.receivers.some((r,i)=>!valid(r.x,0,1)||!valid(r.y,0,1)||!valid(r.r,.03,1.5)||!valid(r.level,0,100)||!effects.includes(r.fx)||!sources.includes(r.source)||!Number.isInteger(r.out)||!valid(r.out,1,i<p.count?p.count:8)))throw Error()
 const maps=p.inputs??{}
 if(typeof maps!=='object'||Array.isArray(maps)||Object.entries(maps).some(([key,list])=>!modes.includes(key)||!Array.isArray(list)||list.length!==8||list.some(x=>!sources.includes(x))))throw Error()
 if(route!=='Stereo')await apply('Stereo')
 for(const key of modes)delete inputMaps[key]
 Object.assign(inputMaps,maps)
 ({count,mode,hz,receivers}=p);el('Route').value='Stereo';selected=0;angle=p.phase??0;sync();status('Patch loaded · choose output and apply')
 }catch{status('Invalid or busy · patch unchanged')}finally{e.target.value=''}
}
const header=panel.querySelector('header')
let move
function place(x,y){panel.style.left=clamp(x,0,Math.max(0,innerWidth-panel.offsetWidth))+'px';panel.style.top=clamp(y,0,Math.max(0,innerHeight-panel.offsetHeight))+'px'}
header.onpointerdown=e=>{if(e.target.closest('button'))return;move=[e.clientX-panel.offsetLeft,e.clientY-panel.offsetTop];header.setPointerCapture(e.pointerId)}
header.onpointermove=e=>{if(move)place(e.clientX-move[0],e.clientY-move[1])}
header.onlostpointercapture=()=>move=null
el('Fold').onclick=()=>{const body=panel.querySelector('.mcBody');body.hidden=!body.hidden;el('Fold').textContent=body.hidden?'+':'−';place(panel.offsetLeft,panel.offsetTop)}
function toggle(){
 drag=null;move=null;panel.hidden=field.hidden=!panel.hidden
 if(!panel.hidden){sync();place(panel.offsetLeft,panel.offsetTop);status(route+' · '+(state.audio?.destination.maxChannelCount??'Start audio for')+' device channels')}
}
el('Close').onclick=toggle
panel.onkeydown=e=>{e.stopPropagation();if(e.key==='Escape')toggle();if(e.key==='Enter'&&e.target.type==='number')e.target.blur()}
panel.onkeyup=e=>e.stopPropagation()
window.addEventListener('blur',()=>{drag=null;move=null})
window.addEventListener('resize',()=>{if(!panel.hidden)place(panel.offsetLeft,panel.offsetTop)})
for(const parent of [document.querySelector('.quick-links'),$('livingNav'),$('consoleHelp')]){
 if(!parent)continue
 const button=document.createElement('button');button.type='button';button.title='Multichannel settings and patches';button.setAttribute('aria-label','Multichannel settings');button.textContent='◌ MC';button.dataset.uiGlyph='◌';button.className='mcLaunch deskIcon';button.onclick=e=>{e.stopPropagation();toggle()};if(parent.id==='consoleHelp'){button.className='console-help mcLaunch';parent.after(button)}else parent.append(button)
}
musicClock.add(tick)
})()
