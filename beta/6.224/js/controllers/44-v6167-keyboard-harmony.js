(()=>{
const root=document.getElementById('root'),scale=document.getElementById('smartScale'),rule=document.getElementById('smartRule');if(!root||!scale||!rule)return;
const strips=[];const change=(el,value)=>{if(el.value===value)return;el.value=value;el.dispatchEvent(new Event('change',{bubbles:true}))};
function sync(){for(const x of strips){x.root.value=root.value;x.mode.value=rule.value==='diatonic'?scale.value:'fixed';}}
function install(lock){if(!lock)return;const box=document.createElement('div');box.className='keyboard-harmony167';box.innerHTML='<label><span class="kh-drag">ROOT ↕</span><select aria-label="Keyboard root"></select></label><label><span class="kh-drag">SCALE / MODE ↕</span><select aria-label="Keyboard scale or mode"><option value="minor">Minor</option><option value="major">Major</option><option value="fixed">Fixed quality</option></select></label><span class="kh-note">Scroll or drag labels · shared harmony</span>';
const [r,m]=box.querySelectorAll('select');for(const opt of root.options)r.append(opt.cloneNode(true));strips.push({root:r,mode:m});lock.after(box);
r.addEventListener('change',()=>{change(root,r.value);sync();r.blur()});m.addEventListener('change',()=>{const v=m.value;if(v==='fixed')change(rule,'fixed');else{change(scale,v);change(rule,'diatonic')}sync();m.blur()});
function step(el,d){const n=el.options.length;if(!n)return;el.selectedIndex=(el.selectedIndex+d+n)%n;el.dispatchEvent(new Event('change',{bubbles:true}));}
for(const el of [r,m]){const label=el.previousElementSibling;for(const target of [el,label])target.addEventListener('wheel',e=>{if(!e.deltaY)return;e.preventDefault();e.stopPropagation();step(el,e.deltaY>0?1:-1)},{passive:false});let drag=null;label.addEventListener('pointerdown',e=>{if(e.button!==0)return;drag=e.clientY;label.setPointerCapture(e.pointerId);e.preventDefault()});label.addEventListener('pointermove',e=>{if(drag===null)return;const delta=drag-e.clientY;if(Math.abs(delta)>=18){step(el,delta>0?1:-1);drag=e.clientY}});for(const type of ['pointerup','pointercancel','lostpointercapture'])label.addEventListener(type,()=>drag=null);}
}
for(const id of ['keyboardScaleLock','keyboardScaleLockWindow'])install(document.getElementById(id)?.closest('label'));
window.__keyboardHarmony167=sync;for(const el of [root,scale,rule])el.addEventListener('change',sync);sync();
})();