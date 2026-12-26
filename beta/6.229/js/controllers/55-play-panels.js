
(()=>{
 const by=id=>document.getElementById(id);
 const field=by('sky'),voice=by('voiceMiniEdit'),keys=by('fieldKeys'),deck=by('livingLoopPanel'),monitor=by('loopMonitor'),inspector=by('livingInspector');
 const panels=[keys,inspector,deck,monitor,voice];
 const rect=n=>n.getBoundingClientRect();
 const layouts=[new Map(),new Map()],front=panels.slice();
 let manual=layouts[Number(document.body.classList.contains('living-preview'))];
 function raise(el){
  front.splice(front.indexOf(el),1);front.push(el);
  front.forEach((p,i)=>{if(p!==voice||play())p.style.setProperty('z-index',String(124+i),'important')});
 }
 const play=()=>document.body.classList.contains('living-preview');
 const bound=(v,a,b)=>Math.max(a,Math.min(v,b));
 function place(p,x,y){
  const r=rect(p),f=rect(field);
  x=bound(x,6,innerWidth-r.width-6);
  // A short editor can use the space between the two HUD labels. Reserve
  // only the labels it crosses, including when a user drags it to an edge.
  let low=play()?f.top+(p===inspector||p===deck?43:6):5;
  if(play()&&p===voice)for(const label of document.querySelectorAll('.living-y,.living-count')){
   const b=rect(label);
   if(x<b.right+6&&x+r.width>b.left-6)low=Math.max(low,b.bottom+6);
  }
  y=bound(y,low,(play()?f.bottom-5:innerHeight-5)-r.height);
  for(const [k,v] of Object.entries({left:x+'px',top:y+'px',bottom:'auto',right:'auto',margin:'0'}))p.style.setProperty(k,v,'important');
 }
 function layout(){
  const f=rect(field);
  // A full envelope needs the same space as the landscape toolbar. Preserve
  // manual folding and allow the player to expand it during this layout.
  const tools=by('playTools'),fold=by('playFold');
  const short=play()&&innerHeight<=500&&!keys.hidden&&!keys.classList.contains('folded')&&keys.contains(by('adsrSculpture'));
  if(short&&!layout.wasShort&&!by('playActions').hidden){
   fold.click();tools.dataset.autoFold='true';
  }else if(!short&&tools.dataset.autoFold)fold.click();
  layout.wasShort=short;
  // Keep the sequencer on its chosen side through editor and progress resizes.
  // Manual positions take precedence. Recompute on viewport changes or reopening.
  const sequencing=play()&&!inspector.hidden&&inspector.contains(by('transportSteps'));
  const viewport=[f.x,f.y,f.width,f.height].join(',');
  if(!sequencing||layout.viewport!==viewport)layout.sequenceAnchor=null;
  layout.viewport=viewport;
  const occupied=[by('playTools'),by('fieldKeysLaunch'),document.querySelector('.living-x'),document.querySelector('.living-y'),document.querySelector('.gravity-wheel'),document.querySelector('.living-count')].filter(Boolean).map(rect).filter(r=>r.width);
  for(const p of [...panels].sort((a,b)=>Number(manual.has(b))-Number(manual.has(a)))){
   if(p.hidden||!p.offsetWidth||p===voice&&(!play()||!p.classList.contains("context149-open")))continue;
   if(!manual.has(p)&&p!==keys)for(const k of ['left','right','top','bottom','margin'])p.style.removeProperty(k);
   if(p===voice&&play()){
    const k=rect(keys),bar=rect(tools);
    // Keep the header reachable after rotating with an expanded editor.
    const shortGap=short&&deck.hidden?bar.top-f.top-50:0;
    const narrowGap=innerWidth<=680&&k.width&&deck.hidden?bar.top-k.bottom-14:0;
    const gap=shortGap||narrowGap;
    if(gap>60&&!p.classList.contains('is-minimized')&&!manual.has(p))
     p.style.setProperty('--editor-space',Math.floor(gap)+'px');
    else p.style.removeProperty('--editor-space');
   }
   const r=rect(p),w=r.width,h=r.height;
   const right=f.right-w-85,left=f.left+12,top=f.top+12,bottom=f.bottom-h-78;
   let x=r.left,y=r.top;
   if(p===deck&&play()){x=Math.max(8,right);y=innerHeight<=500?top:top+26}
   if(p===keys){x=Math.max(8,f.right-w-85);y=rect(by('playTools')).top-h-8;if(innerHeight<=500)x=left}
   if(p===monitor){
    x=Math.max(8,right);y=rect(by('playTools')).top-h-8;
    if(!play()){
     x=f.left+10;y=f.bottom-h-80;
     if(!keys.hidden){
      const k=rect(keys);
      if(k.left>=w+16){x=k.left-w-10;y=k.bottom-h}
      else if(k.right+w+16<=innerWidth){x=k.right+10;y=k.bottom-h}
      else {x=k.left;y=k.top-h-8}
     }
    }
   }
   if(!play()&&p===keys){
    const bar=rect(document.querySelector('.xy-performance-bar'));
    const edit=document.querySelector('#panel-harmony:not(.is-hidden)');
    const end=edit?.offsetWidth?Math.min(f.right,rect(edit).left-8):f.right;
    x=Math.min((f.left+f.right-w)/2,end-w);
    y=Math.min(f.bottom-60,bar.width?bar.top:f.bottom-60,innerHeight-65)-h-24;
   }
   if(p===voice){x=right;y=top+26;if(innerHeight<=500&&p.classList.contains('is-minimized')){x=innerWidth/2-w/2;y=top}}
   if(p===inspector&&p.matches('.edgeFX,.edgeTone')){
    x=p.classList.contains('edgeTone')?left:Math.min(right,rect(document.querySelector('.gravity-wheel')).left-w-8);
    y=Math.max(f.top+58,rect(document.querySelector('.living-count')).bottom+10);
    let end=f.bottom-8;
    for(const n of [tools,keys,monitor]){
     const b=rect(n);
     if(b.width&&b.left<x+w&&b.right>x&&b.top>y+115)end=Math.min(end,b.top-8);
    }
    p.style.setProperty('--fx-space',Math.floor(end-y)+'px');
   }else if(manual.has(p))[x,y]=manual.get(p);
   else if(play()&&p!==keys){
    const candidates=[[x,y],[left,rect(by('playTools')).top-h-8],[right,rect(by('playTools')).top-h-8],[left,f.bottom-h-8],[right,f.bottom-h-8],[right,top+30],[left,top+30],[right,top],[left,top],[left,bottom],[right,bottom],[(f.left+f.right-w)/2,bottom]];
    for(const o of occupied)candidates.push([o.left-w-8,y],[x,o.top-h-8],[x,o.bottom+8],[o.right+8,y]);
    const cost=([a,b])=>occupied.reduce((v,o,i)=>v+(i<2?20:1)*Math.max(0,Math.min(a+w,o.right+6)-Math.max(a,o.left-6))*Math.max(0,Math.min(b+h,o.bottom+6)-Math.max(b,o.top-6)),0);
    for(const o of occupied){
     for(const a of [left,right,x,8,innerWidth-w-8])candidates.push([a,o.top-h-8],[a,o.bottom+8]);
    }
    const safe=candidates.filter(([a,b])=>a>=5&&a+w<innerWidth-4&&b>=f.top+4&&b+h<=f.bottom-4);
    if(safe.length){
     const score=point=>cost(point)+(p===deck?Math.abs(point[0]-x)*18:0);
     [x,y]=safe.sort((a,b)=>score(a)-score(b))[0];
    }
    if(innerHeight<=500&&p===keys&&!deck.hidden)x=8;
    if(short&&p===keys&&deck.hidden){x=right;y=top}
    if(p===voice&&deck.hidden&&!keys.hidden){
     const k=rect(keys);
     if(short&&left+w+8<k.left){x=left;y=f.top+40}
     else if(innerWidth<=680&&k.bottom+h+12<=rect(tools).top&&!monitor.offsetWidth){x=left;y=k.bottom+6}
    }
    if(innerHeight<=500&&p===deck){x=innerWidth-w-78;y=top+31}
    if(innerWidth<=680&&p===monitor){x=8;y=rect(by('playTools')).top-h-8}
    if(innerWidth<=680&&p===deck){x=8;y=top+26}
    if(innerWidth<=680&&p===keys&&!deck.hidden){x=10;y=rect(by('playTools')).top-h-8}
   }
   if(p===inspector&&sequencing&&!manual.has(p)&&!p.matches('.edgeFX,.edgeTone')){
    layout.sequenceAnchor??=[x,y];
    [x,y]=layout.sequenceAnchor;
   }
   if(p===keys&&!manual.has(p)&&play()){
    const bottomAnchor=Math.min(f.bottom-5,rect(tools).top-8);
    y=Math.max(f.top+6,bottomAnchor-h);
   }
   place(p,x,y);occupied.push(rect(p));
  }
 }
 let frame;
 function queue(){cancelAnimationFrame(frame);frame=requestAnimationFrame(layout)}
 document.addEventListener('fieldkeys:layout',()=>{cancelAnimationFrame(frame);layout()});
 const edit=by('panel-harmony');
 if(edit)new ResizeObserver(queue).observe(edit);
 new ResizeObserver(queue).observe(field);
 for(const p of panels){
  const handle=p===keys?p.firstElementChild:p.querySelector('header');
  handle.classList.add('panelHandle');handle.title='Drag to move · Double-click to dock';
  const reset=()=>{manual.delete(p);if(p===inspector)layout.sequenceAnchor=null;queue()};
  handle.addEventListener('dblclick',e=>{if(!p.matches('.edgeFX,.edgeTone')&&!e.target.closest('button'))reset()});
  p.addEventListener('pointerdown',()=>raise(p),true);
  p.addEventListener('focusin',()=>raise(p));
  let drag;
  const grip=p===keys?p:handle;
  grip.addEventListener('pointerdown',e=>{
   if(p.matches('.edgeFX,.edgeTone'))return;
   if(p===keys&&e.target!==p&&!handle.contains(e.target))return;
   if(e.button||e.target.closest('button,input,select,textarea,a,[contenteditable=true]')||p===voice&&!play())return;
   const r=rect(p);drag=[e.pointerId,e.clientX-r.left,e.clientY-r.top];
   handle.setPointerCapture(e.pointerId);e.preventDefault();e.stopImmediatePropagation();
  },true);
  handle.addEventListener('pointermove',e=>{
   if(drag?.[0]!==e.pointerId)return;
   const xy=[e.clientX-drag[1],e.clientY-drag[2]];manual.set(p,xy);place(p,...xy);
  });
  handle.addEventListener('lostpointercapture',()=>drag=null);
  new ResizeObserver(queue).observe(p);
  new MutationObserver(()=>{if(!p.hidden)raise(p);queue()}).observe(p,{attributes:true,attributeFilter:['hidden']});
 }
 document.addEventListener('living:view',()=>{
  manual=layouts[Number(play())];
  if(!play())for(const k of ['left','right','top','bottom','margin','z-index'])voice.style.removeProperty(k);
  queue();
 });
 window.addEventListener('resize',queue);queue();
})();
