
(()=>{
 const mini=document.getElementById('voiceMiniEdit');
 const stage=mini?.parentElement;
 const overhint=stage?.querySelector('.overhint');
 // Keep the bottom of the inspector exactly at the XY canvas edge as the hint strip resizes.
 const updateHint=()=>{if(stage&&overhint)stage.style.setProperty('--xy-overhint-height',`${Math.ceil(overhint.getBoundingClientRect().height)}px`);};
 updateHint();
 if(overhint&&'ResizeObserver' in window)new ResizeObserver(()=>requestAnimationFrame(updateHint)).observe(overhint);
 window.addEventListener('resize',updateHint,{passive:true});
 // Leave a user-dragged inspector where they put it; the default position is bottom-aligned.
 const full=document.getElementById('xyFullscreenToggle');
 const root=document.querySelector('main');
 if(!full||!root)return;
 const floating=full.cloneNode(true);floating.id='xyFullscreenFloat';floating.addEventListener('click',()=>full.click());root.append(floating);
 const sync=()=>{const on=!!document.fullscreenElement;for(const b of [full,floating]){b.textContent=on?'⛶ Exit Fullscreen':'⛶ Fullscreen';b.title=on?'Exit fullscreen performance mode':'Enter fullscreen performance mode (Esc to exit)';b.setAttribute('aria-pressed',String(on));}};
 full.addEventListener('click',async()=>{try{if(document.fullscreenElement)await document.exitFullscreen();else if(root.requestFullscreen)await root.requestFullscreen();else throw new Error('Fullscreen not supported');}catch(err){const status=document.getElementById('status');if(status)status.textContent='Fullscreen unavailable in this browser';}sync();});
 document.addEventListener('fullscreenchange',()=>{sync();updateHint();requestAnimationFrame(()=>{if(typeof resizeConstellation==='function')resizeConstellation();});});
 sync();
})();
