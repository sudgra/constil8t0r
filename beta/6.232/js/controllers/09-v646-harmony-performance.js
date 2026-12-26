
(()=>{
 const $=id=>document.getElementById(id);
 // The existing root select + chord-quality buttons are authoritative.
 const root=$('root'),quality=$('quality'),qualityButtons=$('qualityButtons');
 if(root&&qualityButtons){
  const piano=document.createElement('div');piano.className='harmony-piano';piano.setAttribute('role','group');piano.setAttribute('aria-label','Select harmony root');
  const names=['C','C♯','D','E♭','E','F','F♯','G','A♭','A','B♭','B'];
  names.forEach((name,i)=>{const b=document.createElement('button');b.type='button';b.textContent=name;b.classList.toggle('sharp',[1,3,6,8,10].includes(i));b.title='Root '+name;b.setAttribute('aria-pressed',String(root.value===String(i)));b.onclick=()=>{root.value=String(i);root.dispatchEvent(new Event('change',{bubbles:true}));sync()};piano.append(b)});
  qualityButtons.before(piano);
  const sync=()=>piano.querySelectorAll('button').forEach((b,i)=>b.setAttribute('aria-pressed',String(root.value===String(i))));
  root.addEventListener('change',sync);quality.addEventListener('change',sync);
  // Programmatic sequencer chord changes update the keyboard selection as well.
  const summary=$('harmonySummaryChord');if(summary)new MutationObserver(sync).observe(summary,{childList:true,subtree:true});sync();
 }
 // Gravity spatial controller is directly linked to the existing global gravity slider.
 const stage=document.querySelector('.stage-center'),source=$('quickGravityAmount');
 if(stage&&source){
  const wheel=document.createElement('div');wheel.className='gravity-wheel';wheel.tabIndex=0;wheel.setAttribute('role','slider');wheel.setAttribute('aria-label','Global gravity');wheel.setAttribute('aria-valuemin','0');wheel.setAttribute('aria-valuemax','100');wheel.title='';
  wheel.innerHTML='<span class="gravity-track"></span><span class="gravity-fill"></span><span class="gravity-caption">GRAVITY</span><output>65%</output>';
  stage.append(wheel);
  const sync=()=>{const v=Number(source.value);wheel.style.setProperty('--gravity-level',(Math.max(0,v)*.86)+'%');stage.style.setProperty('--gravity-glow',String(v/100));wheel.style.setProperty('--gravity-glow',String(v/100));wheel.querySelector('output').textContent=v+'%';wheel.dataset.fieldMode=v>=75?'harmony':v<=25?'chaos':'transition';wheel.setAttribute('aria-valuenow',String(v));
   const mood=document.getElementById('gravityMood');if(mood){
    const g=Math.max(0,Math.min(1,v/100));
    // Smoothly emphasize one end; keep the opposite word barely perceptible.
    mood.style.setProperty('--chaos-alpha',(.12+.78*Math.pow(1-g,1.7)).toFixed(3));mood.querySelector('.mood-spectrum')?.style.setProperty('--gravity-balance',g.toFixed(3));
    mood.style.setProperty('--harmony-alpha',(.12+.78*Math.pow(g,1.7)).toFixed(3));
    mood.setAttribute('aria-label','Gravity '+v+' percent: '+(v>55?'Harmony':v<45?'Chaos':'Balanced'));
   }};
  let writing=false;
  const set=v=>{
   writing=true;
   try{source.value=String(v);source.dispatchEvent(new Event('input',{bubbles:true}))}
   finally{writing=false}
  };
  // The visual wake carries inertia. Musical input updates synchronously.
  let target=Number(source.value);
  function glide(v){
   target=clamp(v,0,100);
   const rounded=Math.round(target);
   if(Number(source.value)!==rounded)set(rounded);
  }
  let wheelAccum=0;
  let gesture=null;
  function bindGravitySurface(surface){
  surface.addEventListener('wheel',e=>{
   e.preventDefault();e.stopPropagation();
   if(gesture)gesture.tap=false;
   // Trackpad delta can be tiny; accumulate fine movements while keeping
   // rapid scrolling expressive rather than stepping a fixed amount.
   const motion=Math.min(80,Math.abs(e.deltaY));
   const accel=1+Math.min(2.4,motion/32);
   wheelAccum+=(-e.deltaY/125)*accel*(e.shiftKey?.28:1);
   if(Math.abs(wheelAccum)>=.14){glide(target+wheelAccum);wheelAccum=0}
  },{passive:false});
  surface.addEventListener('keydown',e=>{
   if(surface===wheel&&e.key==='Enter'){e.preventDefault();document.getElementById('orbitHarmony')?.click();return}
   if(['ArrowUp','ArrowDown','Home','End'].includes(e.key)){
    e.preventDefault();glide(e.key==='Home'?0:e.key==='End'?100:target+(e.key==='ArrowUp'?1:-1));
   }
  });

  surface.addEventListener('pointerdown',e=>{
   if(e.button!==0)return;e.preventDefault();e.stopPropagation();
   if(gesture)return;target=Number(source.value);gesture={id:e.pointerId,y:e.clientY,x:e.clientX,tap:surface!==wheel};
   wheel.focus({preventScroll:true});wheel.classList.add('engaged');surface.setPointerCapture(e.pointerId);
  });
  surface.addEventListener('pointermove',e=>{
   if(!gesture||gesture.id!==e.pointerId)return;
   if(gesture.tap&&Math.hypot(e.clientX-gesture.x,e.clientY-gesture.y)<5)return;
   gesture.tap=false;
   const delta=gesture.y-e.clientY;
   const gain=(e.shiftKey?.2:1)*100/(wheel.clientHeight*.78);
   glide(target+delta*gain);
   gesture.y=e.clientY;
  });
  const finish=e=>{
   if(gesture?.id!==e.pointerId)return;
   const tap=gesture.tap&&e.type==='pointerup'&&Math.hypot(e.clientX-gesture.x,e.clientY-gesture.y)<5;
   gesture=null;wheel.classList.remove('engaged');
   if(surface.hasPointerCapture(e.pointerId))surface.releasePointerCapture(e.pointerId);
   if(tap)surface.click();
  };
  surface.addEventListener('pointerup',finish);surface.addEventListener('pointercancel',finish);
  surface.addEventListener('lostpointercapture',finish);
  }
  bindGravitySurface(wheel);
  wheel.bindNucleus=bindGravitySurface;
  function followGravity(){
   if(!writing){
    target=Number(source.value);
   }
   sync();
  }
  source.addEventListener('input',followGravity);
  $('quickGravityToggle').addEventListener('click',followGravity);
  $('gravity').addEventListener('input',followGravity);
  document.addEventListener('living:view',followGravity);
  sync();
 }
 // Move the existing live keyboard controls (not clones) into a popover while armed.
 const perform=document.querySelector('.rail-perform'),quick=$('quickKeyboard'),original=$('keyboardToggle');
 if(stage&&perform&&quick&&original){
  const placeholder=document.createComment('Original live keyboard location');perform.before(placeholder);
  const pop=document.createElement('section');pop.className='keyboard-popover';pop.hidden=true;pop.setAttribute('aria-label','Live keyboard performance controls');
  const head=document.createElement('div');head.className='keyboard-popover-head';head.innerHTML='<span>⌨ LIVE KEYBOARD</span><button type="button" title="Close keyboard controls">×</button>';pop.append(head);stage.append(pop);
  let dismissed=true;
  const open=()=>{if(perform.parentNode!==pop)pop.append(perform);pop.hidden=false;dismissed=false};
  const close=()=>{pop.hidden=true;if(perform.parentNode===pop)placeholder.after(perform)};
  const sync=()=>{const enabled=quick.getAttribute('aria-pressed')==='true';if(enabled&&!dismissed&&!document.body.classList.contains('living-preview'))open();else close()};
  head.querySelector('button').onclick=()=>{dismissed=true;close()};
  // Drag the LIVE KEYBOARD popover by its header while playing.
  let keyboardDrag=null;
  head.addEventListener('pointerdown',ev=>{
   if(ev.button!==0||ev.target.closest('button'))return;
   const rect=pop.getBoundingClientRect(),parent=stage.getBoundingClientRect();
   keyboardDrag={id:ev.pointerId,x:ev.clientX,y:ev.clientY,left:rect.left-parent.left,top:rect.top-parent.top};
   pop.style.bottom='auto';pop.style.left=keyboardDrag.left+'px';pop.style.top=keyboardDrag.top+'px';
   head.setPointerCapture(ev.pointerId);ev.preventDefault();
  });
  head.addEventListener('pointermove',ev=>{if(!keyboardDrag||ev.pointerId!==keyboardDrag.id)return;
   const w=stage.clientWidth,h=stage.clientHeight;
   pop.style.left=clamp(keyboardDrag.left+ev.clientX-keyboardDrag.x,0,Math.max(0,w-pop.offsetWidth))+'px';
   pop.style.top=clamp(keyboardDrag.top+ev.clientY-keyboardDrag.y,0,Math.max(0,h-pop.offsetHeight))+'px';
  });
  const endKeyboardDrag=ev=>{if(keyboardDrag?.id===ev.pointerId){keyboardDrag=null;try{head.releasePointerCapture(ev.pointerId)}catch(_){}}};
  head.addEventListener('pointerup',endKeyboardDrag);head.addEventListener('pointercancel',endKeyboardDrag);
  quick.addEventListener('click',()=>requestAnimationFrame(()=>{dismissed=false;sync()}));
  original.addEventListener('click',()=>requestAnimationFrame(()=>{dismissed=false;sync()}));
  // Toolbar button still calls the same original keyboard toggle.
  const bar=stage.querySelector('.xy-performance-bar');bar?.querySelector('[data-quick="keys"]')?.addEventListener('click',()=>requestAnimationFrame(()=>{dismissed=false;sync()}));
  // Auto-enable from sequencer: observe keyboard's existing status state.
  document.addEventListener('living:view',()=>{dismissed=true;sync()});
  new MutationObserver(sync).observe(quick,{attributes:true,attributeFilter:['aria-pressed']});sync();
 }
})();
