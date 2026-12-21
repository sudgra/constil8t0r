
(()=>{
 const lock=document.querySelector('.brand-lockup'),mark=lock?.querySelector('.graffiti-mark');if(!mark)return;
 const reduced=window.matchMedia('(prefers-reduced-motion: reduce)');if(reduced.matches)return;
 let tx=0,ty=0,cx=0,cy=0,active=false;
 window.addEventListener('pointermove',ev=>{tx=Math.max(-7,Math.min(7,(ev.clientX/Math.max(1,innerWidth)-.5)*12));ty=Math.max(-5,Math.min(5,(ev.clientY/Math.max(1,innerHeight)-.5)*9));active=true;},{passive:true});
 window.addEventListener('pointerleave',()=>{tx=0;ty=0;active=false},{passive:true});
 const update=()=>{if(document.hidden)return;cx+=(tx-cx)*.052;cy+=(ty-cy)*.052;lock.style.setProperty('--tag-shadow-x',(cx*.67).toFixed(2)+'px');lock.style.setProperty('--tag-shadow-y',(2.4+cy*.58).toFixed(2)+'px');lock.style.setProperty('--tag-glow-x',(-cx*.35).toFixed(2)+'px');lock.style.setProperty('--tag-glow-y',(-cy*.21).toFixed(2)+'px');};
 let last=0;
 function frame(t){if(t-last>32){last=t;update()}requestAnimationFrame(frame)}requestAnimationFrame(frame);
})();
