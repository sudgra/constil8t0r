
(()=>{
 const svg=document.querySelector('.graffiti-mark');
 if(!svg||typeof svg.setCurrentTime!=='function')return;
 const reduced=matchMedia('(prefers-reduced-motion: reduce)');
 const start=performance.now();
 let last=document.body.classList.contains('compact-view');
 function resume(){if(reduced.matches)return;requestAnimationFrame(()=>{if(!svg.getClientRects().length)return;try{svg.setCurrentTime((performance.now()-start)/1000);svg.unpauseAnimations();}catch(e){}});}
 new MutationObserver(()=>{const next=document.body.classList.contains('compact-view');if(next!==last){last=next;resume();}}).observe(document.body,{attributes:true,attributeFilter:['class']});
 document.addEventListener('fullscreenchange',resume);
 document.addEventListener('visibilitychange',()=>{if(!document.hidden)resume();});
})();
