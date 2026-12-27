(()=>{
const mq=matchMedia('(pointer:coarse)');const wrap=document.querySelector('.stage-center>.canvaswrap'),wheel=document.querySelector('.gravity-wheel'),bar=document.getElementById('mobile159');if(!wrap||!wheel||!bar)return;const parent=wheel.parentNode,next=wheel.nextSibling;
const session=document.querySelector('.session-tools');
function layout(){
 if(session){
  if(mq.matches)bar.append(session);else wrap.append(session);
  document.getElementById('sessionOpen').textContent=mq.matches?'Project':'💾';
 }
 bar.hidden=!mq.matches;
 if(mq.matches||document.body.classList.contains('living-preview')){
  if(wheel.parentNode!==wrap)wrap.append(wheel);
 }else if(wheel.parentNode!==parent)parent.insertBefore(wheel,next&&next.parentNode===parent?next:null);
 requestAnimationFrame(()=>resizeConstellation());}
const add=(label,key,fn)=>{if(bar.querySelector('[data-action="'+key+'"]'))return;const b=document.createElement('button');b.type='button';b.textContent=label;b.dataset.action=key;b.onclick=fn;bar.insertBefore(b,bar.querySelector('.mobile159-note'));};
add('Release','release',()=>document.querySelector('.xy-performance-bar [data-quick="release"]')?.click());add('Keyboard','keys',()=>document.querySelector('.xy-performance-bar [data-quick="keys"]')?.click());add('Spawn','spawn',()=>setXYTool('spawn'));add('Delete','delete',()=>setXYTool('delete'));
const tone=bar.querySelector('[data-action="tone"]');if(tone)tone.onclick=()=>{const b=[...document.querySelectorAll('.desktop-dock button')].find(x=>/^(tone|oscillators|sound)$/i.test(x.textContent.trim()));if(b)b.click();else document.querySelector('.performance-rail.left .rail-group')?.scrollIntoView();};
document.addEventListener('living:view',layout);
if(mq.addEventListener)mq.addEventListener('change',layout);else mq.addListener(layout);layout();
})();