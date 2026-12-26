
(()=>{
 const panel=document.getElementById('panel-harmony');if(!panel)return;
 const heading=panel.querySelector('.panelhead');
 const toggle=document.createElement('button');toggle.type='button';toggle.className='harmony-details-toggle';toggle.textContent='♫ Chord tools';toggle.setAttribute('aria-pressed','false');
 toggle.title='Show or hide the detailed chord tools; sequence controls stay visible';
 const buttons=heading?.querySelector('.winbuttons');if(buttons)heading.insertBefore(toggle,buttons);else heading?.append(toggle);
 toggle.onclick=()=>{const show=panel.classList.toggle('harmony-show-chords');toggle.setAttribute('aria-pressed',String(show));toggle.textContent=show?'− Chord tools':'♫ Chord tools';};
 // The studio always docks to the right in desktop layouts, whether opened by the dock or the XY icon.
 const position=()=>{if(innerWidth<=850||panel.dataset.userMoved==='true')return;panel.style.left='auto';panel.style.right='12px';panel.style.top='56px';};
 heading?.addEventListener('pointerdown',e=>{if(e.button!==0||e.target.closest('button,input,select'))return;const r=panel.getBoundingClientRect();panel.dataset.userMoved='true';panel.style.left=r.left+'px';panel.style.top=r.top+'px';panel.style.right='auto';},{capture:true});
 document.querySelectorAll('[data-open-panel="Harmony"], [data-quick="harmony"], .desktop-dock button').forEach(button=>button.addEventListener('click',()=>requestAnimationFrame(position)));
 window.addEventListener('resize',position,{passive:true});position();
})();
