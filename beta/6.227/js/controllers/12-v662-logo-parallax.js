
(() => {
  const lockup = document.querySelector('.brand-lockup');
  if (!lockup) return;
  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)');
  let x=0,y=0,tx=0,ty=0,raf=0,active=false;
  const tick=()=>{
    raf=0;
    if (reduce.matches) return;
    x+=(tx-x)*.12; y+=(ty-y)*.12;
    lockup.style.setProperty('--logo-x',x.toFixed(2));
    lockup.style.setProperty('--logo-y',y.toFixed(2));
    lockup.style.setProperty('--logo-sun-x',(x*-3).toFixed(2));
    lockup.style.setProperty('--logo-sun-y',(y*-2).toFixed(2));
    if (Math.abs(tx-x)+Math.abs(ty-y)>.025 || active)raf=requestAnimationFrame(tick);
  };
  const update=(e)=>{
    if(reduce.matches)return;
    const r=lockup.getBoundingClientRect();
    tx=Math.max(-4,Math.min(4,((e.clientX-r.left)/Math.max(1,r.width)-.5)*8));
    ty=Math.max(-3,Math.min(3,((e.clientY-r.top)/Math.max(1,r.height)-.5)*6));
    active=true;if(!raf)raf=requestAnimationFrame(tick);
  };
  lockup.addEventListener('pointermove',update,{passive:true});
  lockup.addEventListener('pointerleave',()=>{active=false;tx=0;ty=0;if(!raf)raf=requestAnimationFrame(tick)},{passive:true});
  document.addEventListener('visibilitychange',()=>{if(document.hidden){active=false;tx=0;ty=0;}},{passive:true});
})();
