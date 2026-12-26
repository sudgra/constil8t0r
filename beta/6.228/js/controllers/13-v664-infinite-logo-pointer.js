
(() => {
 const lock=document.querySelector('.brand-lockup');
 const svg=lock?.querySelector('.infinite-block-mark');
 if(!svg)return;
 const slices=[...svg.querySelectorAll('.infinity-slice')];
 const echo=svg.querySelector('#monolineEcho');
 const reduced=window.matchMedia('(prefers-reduced-motion: reduce)');
 let x=11,y=13,tx=11,ty=13,shine=0,targetShine=0,raf=0;
 function paint(){raf=0;
   if(reduced.matches)return;
   x+=(tx-x)*.14; y+=(ty-y)*.14;shine+=(targetShine-shine)*.09;
   slices.forEach((element,i)=>{
     const d=(slices.length-i)/slices.length;
     element.setAttribute('transform',`translate(${(x*d).toFixed(2)} ${(y*d).toFixed(2)})`);
   });
   if(echo)echo.setAttribute('transform',`translate(${(x*.80).toFixed(2)} ${(y*.80).toFixed(2)})`);
   svg.style.setProperty('--beam-x',shine.toFixed(2)+'px');
   svg.style.setProperty('--beam-intensity',Math.min(1,Math.hypot(x,y)/75+.28).toFixed(2));
   if(Math.abs(x-tx)+Math.abs(y-ty)+Math.abs(shine-targetShine)>.1)raf=requestAnimationFrame(paint);
 }
 function move(e){if(reduced.matches)return;
   // Track whole viewport, including XY and control panels; front faces remain stationary.
   const nx=Math.max(-1,Math.min(1,(e.clientX/window.innerWidth-.5)*2));
   const ny=Math.max(-1,Math.min(1,(e.clientY/window.innerHeight-.5)*2));
   tx=12+nx*55;ty=15+ny*39;
   targetShine=nx*105;
   if(!raf)raf=requestAnimationFrame(paint);
 }
 window.addEventListener('pointermove',move,{passive:true});
 window.addEventListener('blur',()=>{tx=11;ty=13;targetShine=0;if(!raf)raf=requestAnimationFrame(paint)});
 document.addEventListener('visibilitychange',()=>{if(document.hidden){tx=11;ty=13;targetShine=0;if(!raf)raf=requestAnimationFrame(paint)}});
 paint();
})();
