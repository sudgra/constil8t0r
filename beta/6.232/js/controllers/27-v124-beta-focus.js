
(()=>{
 const canvas=document.querySelector('.canvaswrap');const tools=document.querySelector('.xy-performance-bar');if(!canvas||!tools)return;
 const toggle=document.createElement('button');toggle.id='betaFocusToggle';toggle.type='button';toggle.textContent='Focus';toggle.title='Simplified performance view · click for full controls';
 const full=document.getElementById('xyFullscreenToggle'); if(full?.parentElement)full.parentElement.insertBefore(toggle,full);else tools.append(toggle);
 const savedFocus=readPreference('constil8tor-beta-focus');
 let focus=savedFocus==='1'||(savedFocus!=='0'&&matchMedia('(max-width: 650px)').matches);
 function sync(){document.body.classList.toggle('beta-focus',focus);toggle.textContent=focus?'Studio':'Focus';toggle.setAttribute('aria-pressed',String(focus));requestAnimationFrame(()=>{if(typeof resizeConstellation==='function')resizeConstellation()})}
 toggle.addEventListener('click',()=>{focus=!focus;try{localStorage.setItem('constil8tor-beta-focus',focus?'1':'0')}catch(_){}sync()});
 sync();
})();
