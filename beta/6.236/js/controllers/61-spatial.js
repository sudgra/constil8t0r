;(()=>{
const returns=['Loop L','Loop R','Loop mono','FX L','FX R','FX mono']
const sources=['All','Selected','Odd','Even','Off',...returns,...Array.from({length:8},(_,i)=>'Slot '+(i+1))]
const effects=['clean','grain','freeze','low'],modes=['Linear','Fields','Orbit'],tau=Math.PI*2
const initial=i=>({x:.5+.37*Math.sin(tau*i/8),y:.5-.37*Math.cos(tau*i/8),r:.34,fx:'clean',out:i+1,source:'All',level:85})
let count=8,mode='Linear',hz=.04,angle=0,last=0,selected=0,receivers=Array.from({length:8},(_,i)=>initial(i))
// Inputs 0–79 are live voices. Two independent stereo taps occupy 80–83.
let loopOut=[0,0],moved=false
const taps=[],inputMaps={}
const snapshotInputs=()=>receivers.map(r=>r.source)
function switchLayout(next){
 if(next===mode)return
 inputMaps[mode]=snapshotInputs()
 mode=next
 if(inputMaps[mode])receivers.forEach((r,i)=>r.source=inputMaps[mode][i])
}
const home=()=>({x:50,y:50,size:100})
let station=home()
const pivot=document.createElement('button')
pivot.id='mcPivot';pivot.textContent='⊕';pivot.title='Move orbit center · scroll for size · double-click to center'
pivot.setAttribute('aria-label','Move orbit center')
const radiusHandle=document.createElement('button')
radiusHandle.id='mcRadiusHandle';radiusHandle.title='Drag to resize the selected speaker field'
radiusHandle.setAttribute('aria-label','Resize speaker field')
let node,a,split,merger,volume,gate,route='Stereo',busy=false,original,oldInterpretation,loaded,drag,slots=new Map(),paths=[],lastActive=[]
const field=document.createElement('div'),panel=document.createElement('section')
field.id='mcField';panel.id='mcPanel';panel.hidden=field.hidden=true
panel.setAttribute('aria-label','Multichannel settings')
document.body.append(field,panel)
const el=id=>panel.querySelector('#mc'+id)
const options=xs=>xs.map(x=>'<option>'+x+'</option>').join('')
const num=(id,min,max,step)=>'<input type="number" id="mc'+id+'" min="'+min+'" max="'+max+'" step="'+step+'">'
panel.innerHTML=`<header><strong>Multichannel</strong><button id="mcFold" aria-label="Fold spatial controls" aria-expanded="true" title="Fold">−</button><button id="mcClose" title="Finish editing and keep output">Done</button></header>
<div class="mcBody"><div class="mcLine"><select aria-label="Output mode" id="mcRoute"><option value="Stereo">Stereo</option><option value="Preview">Preview · L/R</option><option value="Discrete">Discrete · device</option></select><button id="mcTest">Test</button></div>
<details><summary>Output help</summary><small>Stereo turns MC off. Preview mixes the virtual outputs to stereo. Discrete sends each output to its own device channel. Changes are immediate. WAV captures the original stereo mix.<br>Looper L/R adds playback directly to outputs, bypassing speaker effects. Leave both off when using Loop inputs.</small><small id="mcHint"></small><small id="mcSourceNote"></small></details>
<div class="mcLine"><label>Layout<select id="mcMode">${options(modes)}</select></label><label>Speakers<select id="mcCount">${options([2,3,4,5,6,7,8])}</select></label></div>
<label id="mcRate"><span>Orbit Speed (Hz) <output id="mcSpeed"></output></span><input type="range" id="mcHz" min="-2" max="2" step=".01" title="Left reverses · double-click to stop"></label>
<div class="mcLine" id="mcStation"><label>Center X %${num('CenterX',10,90,1)}</label><label>Center Y %${num('CenterY',10,90,1)}</label><label>Orbit size %${num('Size',10,100,1)}</label><button id="mcHome" title="Recenter and restore orbit size">Center</button></div>
<div id="mcStrip"></div>
<strong id="mcSelected"></strong><div class="mcLine"><label>Effect<select id="mcFx"><option value="clean">Clean</option><option value="grain">Grain morph</option><option value="freeze">Freeze</option><option value="low">Low response</option></select></label>
<label>Input<select id="mcSource">${options(sources)}</select></label><label>Out${num('Out',1,8,1)}</label></div>
<div class="mcLine"><label>Level %${num('Level',0,100,1)}</label><div class="mcLine" id="mcGeometry"><label>Radius %${num('R',3,150,1)}</label><label>X %${num('X',0,100,1)}</label><label>Y %${num('Y',0,100,1)}</label></div>
</div><div class="mcLine"><label>Looper L<select id="mcLeft"></select></label><label>Looper R<select id="mcRight"></select></label></div>
<div class="mcLine"><button id="mcReset">Arrange</button><button id="mcLoad">Load patch</button><button id="mcSave">Save patch</button><input hidden type="file" accept=".json" id="mcFile"></div>
<output id="mcStatus" aria-live="polite"></output></div>`
const status=s=>{el('Status').textContent=s;if(!panel.hidden)place(panel.offsetLeft,panel.offsetTop)}
// Use one scale for the entire station. A moving center may shorten the orbit,
// but it must never squash the ring against one edge or move a receiver offstage.
function orbitScale(){
 let reach=.001
 for(let i=0;i<count;i++)reach=Math.max(reach,Math.min(.5,Math.hypot(receivers[i].x-.5,receivers[i].y-.5)))
 return Math.min(station.size/100,Math.min(station.x,100-station.x,station.y,100-station.y)/(100*reach))
}
function layout(i){
 const r=receivers[i]
 if(mode==='Linear')return [i/(count-1),.5]
 if(mode==='Fields')return [r.x,r.y]
 const scale=Math.max(1,2*Math.hypot(r.x-.5,r.y-.5))/orbitScale(),x=(r.x-.5)/scale,y=(r.y-.5)/scale
 return [station.x/100+x*Math.cos(angle)-y*Math.sin(angle),station.y/100+x*Math.sin(angle)+y*Math.cos(angle)]
}
function arrange(){
 for(let i=0;i<count;i++)Object.assign(receivers[i],{x:.5+.37*Math.sin(tau*i/count),y:.5-.37*Math.cos(tau*i/count)})
 angle=0;sync()
}
const keys=['Fx','Source','Out','Level','R','X','Y']
const launchers=[]
function sync(){
 const on=route!=='Stereo'
 field.hidden=panel.hidden&&!on
 document.body.classList.toggle('spatialOn',on)
 document.body.classList.toggle('spatialXY',on)
 field.inert=panel.hidden
 field.classList.toggle('passive',panel.hidden)
 field.classList.toggle('linear',mode==='Linear')
 for(const b of launchers){
  b.title='Edit MC · '+(on?route+' · '+count+' speakers':'Off · Stereo')
  b.setAttribute('aria-label',b.title)
  b.setAttribute('aria-expanded',String(!panel.hidden))
 }
 el('Selected').textContent='Speaker '+(selected+1)+' → Out '+receivers[selected].out
 el('Speed').textContent=(hz>0?'↻ +':hz<0?'↺ ':'')+hz.toFixed(2)
 el('Hz').style.setProperty('--edge',(50+hz*25)+'%')
 ;['Left','Right'].forEach((key,i)=>{
  const n=el(key)
  if(n.dataset.count!=count){
   n.innerHTML='<option value="0">Off</option>'+Array.from({length:count},(_,k)=>'<option value="'+(k+1)+'">Out '+(k+1)+'</option>').join('')
   n.dataset.count=count
  }
  n.value=loopOut[i]
 })

 const r=receivers[selected]
 radiusHandle.hidden=mode==='Linear'
 el('Station').hidden=pivot.hidden=mode!=='Orbit'
 el('CenterX').value=station.x;el('CenterY').value=station.y;el('Size').value=station.size
 el('Count').value=count;el('Hz').value=hz;el('Mode').value=mode;el('Rate').hidden=mode!=='Orbit'
 keys.forEach(k=>{let n=el(k);n.value=['X','Y','R'].includes(k)?Math.round(100*r[k.toLowerCase()]):r[k.toLowerCase()];n.disabled=mode==='Linear'&&['X','Y','R'].includes(k)})
 el('Out').max=count
 el('Test').disabled=route==='Stereo'||busy
 el('Test').title='350 ms tone · Out '+r.out+' · follows master volume'
 el('SourceNote').textContent=returns.includes(r.source)?'Fixed '+(r.source.startsWith('Loop')?'Looper':'shared effects')+' return · bypasses field position.':r.source.startsWith('Slot ')?'Slots follow the current live voice order.':'Inputs are remembered per layout. Loop and FX are fixed returns.'
 el('Geometry').hidden=el('Reset').hidden=mode==='Linear'
 el('Hint').textContent=mode==='Linear'?'Pan left to right across '+count+' outputs · equal power':mode==='Fields'?'Drag a speaker · drag the square or scroll for radius':'Drag ⊕ to move · signed Hz sets direction · 0 holds'
 el('Selected').title=el('SourceNote').textContent
 el('Mode').title=el('Hint').textContent
 el('Reset').textContent='Ring'
 // Re-clamp when the station controls expand near the bottom of the viewport.
 if(!panel.hidden)place(panel.offsetLeft,panel.offsetTop)
 for(let i=0;i<8;i++){
  const b=el('Strip').children[i];b.title='Receiver '+(i+1)+' → Out '+receivers[i].out+' · '+receivers[i].fx
  b.setAttribute('aria-label',b.title)
  b.dataset.output='→'+receivers[i].out;b.hidden=i>=count;b.setAttribute('aria-pressed',i===selected)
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
 let baseline=box.height-34
 // Mask the draggable toolbar even across separate stacking contexts.
 const bar=document.querySelector('.xy-performance-bar')?.getBoundingClientRect()
 let clip=''
 if(bar?.width && bar.height && !document.body.classList.contains('living-preview')){
  const x=bar.left-box.left-2,y=bar.top-box.top-2,w=bar.width+4,h=bar.height+4
  const W=box.width+56,H=box.height+44
  if(x<box.width+28 && x+w>-28 && y<box.height+22 && y+h>-22){
   const l=Math.max(-28,x),t=Math.max(-22,y),r=Math.min(W-28,x+w),b=Math.min(H-22,y+h)
   clip="path(evenodd, 'M-28 -22h"+W+"v"+H+"h-"+W+"Z M"+l+" "+t+"H"+r+"V"+b+"H"+l+"Z')"
   if(y<baseline+18 && y+h>baseline-18 && y>36)baseline=y-20
  }
 }
 if(field.style.clipPath!==clip)field.style.clipPath=clip
 if(mode==='Linear'){
  const nav=$('livingNav').getBoundingClientRect()
  if(nav.height&&nav.top>box.top+box.height*.5)baseline=Math.min(baseline,nav.top-box.top-22)
 }
 if(mode==='Orbit'){pivot.style.left=station.x+'%';pivot.style.top=station.y+'%'}
 for(let i=0;i<count;i++){
  const b=field.children[i],[x,y]=layout(i)
  if(i===selected&&mode!=='Linear'){
   const radius=receivers[i].r
   // Keep the grip on an accessible part of the ellipse, even near corners.
   const cx=x<.5?1-x:x,cy=y<.5?1-y:y,reach=Math.hypot(cx,cy)
   radiusHandle.hidden=radius>reach
   const ux=(x<.5?1:-1)*cx/reach,uy=(y<.5?1:-1)*cy/reach
   radiusHandle.style.left=(x+ux*radius)*box.width+'px'
   radiusHandle.style.top=(y+uy*radius)*box.height+'px'
  }
  b.style.left=x*box.width+'px';b.style.top=(mode==='Linear'?Math.max(0,baseline):y*box.height)+'px';b.style.setProperty('--diam',mode==='Linear'?'32px':receivers[i].r*200+'%')
  b.style.setProperty('--w',mode==='Linear'?'32px':receivers[i].r*2*box.width+'px')
  b.style.setProperty('--h',mode==='Linear'?'32px':receivers[i].r*2*box.height+'px')
  b.classList.toggle('picked',selected===i);b.classList.toggle('lit',!!lastActive[i])
 }
}
function tick(initializing=false){
 if(busy&&volume===null)return;
 const t=(a||state.audio)?.currentTime??performance.now()/1000
 if(mode==='Orbit'&&drag==null&&last)angle=(angle+tau*hz*Math.max(0,t-last))%tau
 last=t
 if(!document.hidden&&!field.hidden)paint()
 if(!node||route==='Stereo'||busy&&!initializing)return
 const live=state.voices.filter(v=>!v.dead),present=new Set(live)
 for(const [v,id] of slots)if(!present.has(v)){for(const n of [v.gain,v.subGain])try{n?.disconnect(node,0,id)}catch{}slots.delete(v)}
 const reset=[],taken=new Set(slots.values()),g=new Float32Array(84*8),active=Array(8).fill(false),positions=receivers.map((_,i)=>layout(i))
 for(const v of live){
  if(!slots.has(v)){
   let id=0;while(taken.has(id))id++;if(id>=80)continue
   v.gain.connect(node,0,id);v.subGain?.connect(node,0,id);slots.set(v,id);taken.add(id);reset.push(id)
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
 node.port.postMessage({loopOut,g,reset,active,trims,outputs:receivers.map(r=>r.out),sources:snapshotInputs(),testGain:liveGain,levels:receivers.map(r=>r.level/100),fx:receivers.map(r=>r.fx)})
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
 const controls=['Count','Mode','Route','Test']
 for(const k of controls)el(k).disabled=true
 try{
  if(target!=='Stereo'&&(!state.audio||!state.running))await startAudio()
  a=state.audio;if(!a)throw Error('Start audio first')
  // Check capabilities before the fade. Failed requests must keep a playing Preview intact.
  if(target==='Discrete'&&a.destination.maxChannelCount<count){
   status('Device exposes '+a.destination.maxChannelCount+' channels. '+(route==='Preview'?'Preview stays active.':'Choose Preview. · '+route))
   return
  }
  if(target!=='Stereo'){
   await a.resume()
   if(loaded!==a){
    if(!a.audioWorklet){status('MC needs a supported browser on HTTPS.');return}
    const code='('+spatialProcessor.toString()+')()'
    const inline='data:text/javascript;charset=utf-8,'+encodeURIComponent(code)
    let blob
    const local=typeof location!=='undefined'&&location.origin==='null'
    const loadBlob=()=>{
     blob=URL.createObjectURL(new Blob([code],{type:'text/javascript'}))
     return a.audioWorklet.addModule(blob)
    }
    const loadInline=()=>a.audioWorklet.addModule(inline)
    try{
     try{await (local?loadInline:loadBlob)()}
     catch{await (local?loadBlob:loadInline)()}
     loaded=a
    }catch{
     status('MC unavailable · '+route+' retained. Try the HTTPS version.')
     return
    }finally{if(blob)URL.revokeObjectURL(blob)}
   }
  }
  if(volume&&a.state==='running'){volume.gain.setTargetAtTime(0,a.currentTime,.005);await new Promise(r=>setTimeout(r,32))}
  detach()
  const dest=a.destination
  if(target!=='Stereo'){
   original=dest.channelCount;oldInterpretation=dest.channelInterpretation
   dest.channelCount=target==='Discrete'?count:2;dest.channelInterpretation='discrete'
   if(!gate){gate=a.createGain();const out=state.performance.output.out;out.disconnect(dest);out.connect(gate).connect(dest)}
   node=new AudioWorkletNode(a,'constil-spatial',{numberOfInputs:84,numberOfOutputs:1,outputChannelCount:[8],channelCount:1,channelCountMode:'explicit'})
   node.onprocessorerror=()=>{detach();el('Route').value='Stereo';sync();status('DSP stopped · stereo restored')}
   for(const [bus,base] of [[state.performance.loopReturn,80],[state.fx.returnLeveler,82]]){
    const tap=a.createChannelSplitter(2)
    taps.push([bus,tap]);bus.connect(tap)
    tap.connect(node,0,base);tap.connect(node,1,base+1)
   }
   node.port.onmessage=({data})=>{
    if(!data.peaks)return
    // The strip is ordered by speaker. The meter stream is ordered by output.
    const signals=receivers.map((r,i)=>data.outputPeaks?.[r.out-1]??data.peaks[i])
    lastActive=signals.map(v=>v>.0001)
    if(!panel.hidden)for(let i=0;i<count;i++){
     const value=clamp(1+Math.log10(Math.max(signals[i],.00001))/3,0,1)
     el('Strip').children[i].style.setProperty('--signal',value*100+'%')
    }
   }
   split=a.createChannelSplitter(8);node.connect(split)
   merger=a.createChannelMerger(dest.channelCount);volume=a.createGain();volume.gain.value=0
   for(let i=0;i<count;i++){
    const n=i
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
 finally{busy=false;for(const k of controls)el(k).disabled=false;el('Route').value=route;sync()}
}
function finishSpatialDrag(cancel=false){
 if(!drag)return
 const d=drag;drag=null
 if(cancel){Object.assign(d.target,d.before);sync()}
}
function spatialDrag(button,index){
 button.onpointerdown=e=>{
  if(e.button!==0||drag||busy)return
  e.preventDefault();e.stopPropagation()
  moved=false;if(index>=0)selected=index
  sync()
  if(mode==='Linear')return
  const target=index===-2?receivers[selected]:index===-1?station:receivers[index]
  drag={x0:e.clientX,y0:e.clientY,id:e.pointerId,index,target,before:{...target},scale:orbitScale()}
  button.setPointerCapture(e.pointerId)
 }
 button.onpointermove=e=>{
  if(!drag||drag.index!==index||drag.id!==e.pointerId)return
  if(!moved&&Math.hypot(e.clientX-drag.x0,e.clientY-drag.y0)<4)return
  moved=true
  const r=field.getBoundingClientRect()
  if(!r.width||!r.height)return
  let x=(e.clientX-r.left)/r.width,y=(e.clientY-r.top)/r.height
  if(index===-2){
   const [cx,cy]=layout(selected)
   drag.target.r=clamp(Math.hypot(x-cx,y-cy),.03,1.5)
  }else if(index<0){
   station.x=clamp(Math.round(x*100),10,90);station.y=clamp(Math.round(y*100),10,90)
  }else if(mode==='Orbit'){
   x=(x-station.x/100)/drag.scale;y=(y-station.y/100)/drag.scale
   const scale=Math.max(1,2*Math.hypot(x,y))
   receivers[index].x=clamp(.5+(x*Math.cos(angle)+y*Math.sin(angle))/scale,0,1)
   receivers[index].y=clamp(.5+(y*Math.cos(angle)-x*Math.sin(angle))/scale,0,1)
  }else{receivers[index].x=clamp(x,0,1);receivers[index].y=clamp(y,0,1)}
  sync()
 }
 const owns=e=>drag?.index===index&&drag.id===e.pointerId
 button.onpointerup=e=>{if(owns(e))finishSpatialDrag()}
 button.onpointercancel=button.onlostpointercapture=e=>{if(owns(e))finishSpatialDrag(true)}
}
function changed(){if(route!=='Stereo'&&!busy)apply(route)}
for(let i=0;i<8;i++){
 const b=document.createElement('button'),dot=document.createElement('button')
 b.textContent=dot.textContent=i+1;b.title=dot.title='Receiver '+(i+1)
 el('Strip').append(b);field.append(dot)
 b.onclick=()=>{selected=i;sync()}
 dot.onclick=dot.oncontextmenu=e=>{
  e.preventDefault();e.stopPropagation()
  if(e.type==='click'&&e.detail&&moved)return
  selected=i
  if(panel.hidden)toggle()
  if(panel.querySelector('.mcBody').hidden)el('Fold').click()
  sync()
  const rect=dot.getBoundingClientRect()
  place(rect.right+panel.offsetWidth+12<innerWidth?rect.right+12:rect.left-panel.offsetWidth-12,rect.top-100)
  el('Fx').focus({preventScroll:true})
 }
 spatialDrag(dot,i)
 dot.onwheel=e=>{if(mode==='Linear')return;e.preventDefault();selected=i;receivers[i].r=clamp(receivers[i].r-Math.sign(e.deltaY)*.02,.03,1.5);sync()}
}
field.append(radiusHandle);spatialDrag(radiusHandle,-2)
radiusHandle.onkeydown=e=>{
 if(!['ArrowUp','ArrowDown','ArrowLeft','ArrowRight'].includes(e.key))return
 e.stopPropagation();e.preventDefault()
 const r=receivers[selected]
 r.r=clamp(r.r+(['ArrowUp','ArrowRight'].includes(e.key)?1:-1)*(e.shiftKey?.05:.01),.03,1.5);sync()
}
field.append(pivot);spatialDrag(pivot,-1)
pivot.onwheel=e=>{e.preventDefault();station.size=clamp(station.size-2*Math.sign(e.deltaY),10,100);sync()}
pivot.ondblclick=el('Home').onclick=()=>{finishSpatialDrag();station=home();sync()}
pivot.onkeydown=e=>{
 const d=e.shiftKey?5:1
 if(!['ArrowLeft','ArrowRight','ArrowUp','ArrowDown'].includes(e.key))return
 e.preventDefault();e.stopPropagation()
 station.x=clamp(station.x+d*((e.key==='ArrowRight')-(e.key==='ArrowLeft')),10,90)
 station.y=clamp(station.y+d*((e.key==='ArrowDown')-(e.key==='ArrowUp')),10,90)
 sync()
}
function commit(n){
 if(busy){sync();return}
 const k=n.id.slice(2),r=receivers[selected]
 let v=n.value
 if(n.type==='number'){
  if(!Number.isFinite(n.valueAsNumber)){sync();return}
  v=clamp(+(Math.round(n.valueAsNumber/+n.step)*+n.step).toFixed(6),+n.min,+n.max)
 }
 if(k==='Count'||k==='Hz')v=+v
 if(k==='CenterX')station.x=v
 else if(k==='CenterY')station.y=v
 else if(k==='Size')station.size=v
 else if(k==='Mode')switchLayout(v)
 else if(k==='Count'){
  if(route==='Discrete'&&v>a.destination.maxChannelCount){
   status('Only '+a.destination.maxChannelCount+' outputs · use Preview for '+v+' speakers');sync();return
  }
  if(count!==v){
   const ring=receivers.slice(0,count).every((r,i)=>
    Math.hypot(r.x-.5-.37*Math.sin(tau*i/count),r.y-.5+.37*Math.cos(tau*i/count))<1e-6)
   count=+v;loopOut=loopOut.map(x=>x>count?0:x);selected=Math.min(selected,count-1)
   for(let i=0;i<count;i++)if(receivers[i].out>count){
    const other=receivers.slice(count).find(r=>r.out<=count)
    ;[receivers[i].out,other.out]=[other.out,receivers[i].out]
   }
   if(ring)arrange()
   changed()
  }
 }else if(k==='Hz')hz=v
 else if(k==='Out'){if(v===r.out)return sync();const other=receivers.find(x=>x.out===v);if(other)other.out=r.out;r.out=v
  if(node)tick()
  status('Receiver '+(selected+1)+' → Out '+v+' · '+route)}
 else r[k.toLowerCase()]=['X','Y','R'].includes(k)?v/100:v
 sync()
}
for(const k of ['Mode','Count','Hz','CenterX','CenterY','Size',...keys]){
 const n=el(k);n.onchange=()=>commit(n)
 if(n.type==='number'){
  n.onwheel=e=>{if(n.disabled)return;e.preventDefault();if(e.deltaY>0)n.stepDown();else n.stepUp();commit(n)}
  let start
  n.onpointerdown=e=>{if(e.button||start||busy||!Number.isFinite(n.valueAsNumber))return;start=[e.clientY,n.valueAsNumber,e.pointerId];n.setPointerCapture(e.pointerId)}
  n.onpointermove=e=>{if(!start||start[2]!==e.pointerId||!start.drag&&Math.abs(start[0]-e.clientY)<4)return;start.drag=true;e.preventDefault();n.value=clamp(+(start[1]+Math.round((start[0]-e.clientY)/(e.shiftKey?12:4))*Number(n.step)).toFixed(6),+n.min,+n.max);if(!['Count','Out'].includes(k))commit(n)}
  n.onpointercancel=e=>{if(start?.[2]!==e.pointerId)return;if(start.drag){n.value=start[1];commit(n)}start=null;sync()}
  n.onlostpointercapture=e=>{if(start?.[2]!==e.pointerId)return;if(start.drag&&n.valueAsNumber!==start[1])commit(n);start=null}
 }
}
el('Count').onwheel=e=>{e.preventDefault();if(!busy&&e.deltaY){el('Count').value=clamp(count-Math.sign(e.deltaY),2,8);commit(el('Count'))}}
el('Hz').oninput=()=>commit(el('Hz'))
el('Hz').ondblclick=()=>{hz=0;sync()}
;['Left','Right'].forEach((key,i)=>el(key).onchange=e=>{
 loopOut[i]=+e.target.value
 status(route==='Stereo'?'Choose Preview or Discrete to hear loops':route+' · Looper '+loopOut.map(v=>v||'off').join(' / '))
})
el('Route').onchange=()=>{
 const target=el('Route').value
 if(target===route){status(route+' · already active');return}
 return apply(target)
}
el('Test').onclick=()=>{if(!node||busy)return status('Choose Preview or Discrete first');node.port.postMessage({test:selected});status('Test · output '+receivers[selected].out)}
el('Reset').onclick=arrange
el('Save').onclick=()=>{
 const link=document.createElement('a')
 link.href=URL.createObjectURL(new Blob([JSON.stringify({format:'constil-mc-1',count,mode,hz,phase:angle,loopOut,station,receivers,inputs:{...inputMaps,[mode]:snapshotInputs()}},null,2)],{type:'application/json'}))
 link.download='constil8t0R-'+mode+'-'+count+'.json';link.click();setTimeout(()=>URL.revokeObjectURL(link.href),2000)
}
el('Load').onclick=()=>el('File').click()
el('File').onchange=async e=>{
 try{
 const f=e.target.files[0];if(!f||f.size>65536)throw Error()
 const p=JSON.parse(await f.text()),valid=(v,min,max)=>Number.isFinite(v)&&v>=min&&v<=max
 if(busy||p.format!=='constil-mc-1'||!Number.isInteger(p.count)||!valid(p.count,2,8)||!modes.includes(p.mode)||!valid(p.hz,-2,2)||!valid(p.phase??0,-tau,tau)||!Array.isArray(p.receivers)||p.receivers.length!==8||new Set(p.receivers.map(r=>r.out)).size!==8||p.receivers.some((r,i)=>!valid(r.x,0,1)||!valid(r.y,0,1)||!valid(r.r,.03,1.5)||!valid(r.level,0,100)||!effects.includes(r.fx)||!sources.includes(r.source)||!Number.isInteger(r.out)||!valid(r.out,1,i<p.count?p.count:8)))throw Error()
 const outs=p.loopOut??[0,0]
 if(!Array.isArray(outs)||outs.length!==2||outs.some(v=>!Number.isInteger(v)||v<0||v>p.count))throw Error()
 const center=p.station===undefined?home():p.station
 if(!center||!valid(center.x,10,90)||!valid(center.y,10,90)||!valid(center.size,10,100))throw Error()
 const maps=p.inputs??{}
 if(typeof maps!=='object'||Array.isArray(maps)||Object.entries(maps).some(([key,list])=>!modes.includes(key)||!Array.isArray(list)||list.length!==8||list.some(x=>!sources.includes(x))))throw Error()
 if(route!=='Stereo')await apply('Stereo')
 for(const key of modes)delete inputMaps[key]
 finishSpatialDrag();loopOut=outs;station={x:center.x,y:center.y,size:center.size};Object.assign(inputMaps,maps);
 ({count,mode,hz,receivers}=p);el('Route').value='Stereo';selected=0;angle=p.phase??0;sync();status('Patch loaded · choose output')
 }catch{status('Invalid or busy · patch unchanged')}finally{e.target.value=''}
}
panel.querySelector('details').ontoggle=()=>{if(!panel.hidden)place(panel.offsetLeft,panel.offsetTop)}
const header=panel.querySelector('header')
let move
function place(x,y){panel.style.left=clamp(x,0,Math.max(0,innerWidth-panel.offsetWidth))+'px';panel.style.top=clamp(y,0,Math.max(0,innerHeight-panel.offsetHeight))+'px'}
header.onpointerdown=e=>{if(move||e.button!==0||e.target.closest('button'))return;move=[e.clientX-panel.offsetLeft,e.clientY-panel.offsetTop,e.pointerId];header.setPointerCapture(e.pointerId)}
header.onpointermove=e=>{if(move?.[2]===e.pointerId)place(e.clientX-move[0],e.clientY-move[1])}
header.onlostpointercapture=e=>{if(move?.[2]===e.pointerId)move=null}
el('Fold').onclick=()=>{const body=panel.querySelector('.mcBody');body.hidden=!body.hidden;const b=el('Fold');b.textContent=body.hidden?'+':'−';b.title=body.hidden?'Expand':'Fold';b.setAttribute('aria-label',b.title+' spatial controls');b.setAttribute('aria-expanded',String(!body.hidden));place(panel.offsetLeft,panel.offsetTop)}
function toggle(){
 finishSpatialDrag(true);move=null;panel.hidden=!panel.hidden;sync()
 if(!panel.hidden){panel.querySelector('details').open=false;sync();place(panel.offsetLeft,panel.offsetTop);status(route+' · '+(state.audio?.destination.maxChannelCount??'Start audio for')+' device channels')}
}
el('Close').onclick=toggle
window.addEventListener('keydown',e=>{if(drag&&e.key==='Escape'){e.stopImmediatePropagation();e.preventDefault();finishSpatialDrag(true)}},true)
panel.onkeydown=e=>{e.stopPropagation();if(e.key==='Escape')toggle();if(e.key==='Enter'&&e.target.type==='number')e.target.blur()}
panel.onkeyup=e=>e.stopPropagation()
window.addEventListener('blur',()=>{finishSpatialDrag(true);move=null})
window.addEventListener('resize',()=>{if(!panel.hidden)place(panel.offsetLeft,panel.offsetTop)})
for(const parent of [document.querySelector('.quick-links'),$('livingNav'),$('consoleHelp')]){
 if(!parent)continue
 const button=document.createElement('button');launchers.push(button);button.type='button';button.title='Multichannel settings and patches';button.setAttribute('aria-label','Multichannel settings');button.innerHTML='<span class="mcMark">MC</span>';button.dataset.uiGlyph='MC';button.className='mcLaunch deskIcon';button.onclick=e=>{e.stopPropagation();toggle()};if(parent.id==='consoleHelp'){button.className='console-help mcLaunch';parent.after(button)}else parent.append(button)
}
sync();musicClock.add(tick)
})()
