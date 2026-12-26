
(()=>{
 const original=document.getElementById('xySizeToggle');if(!original)return;
 const exit=document.createElement('button');exit.id='xyExpandReturn';exit.type='button';exit.textContent='⤡ Normal';exit.setAttribute('aria-label','Return XY to normal size');
 exit.addEventListener('click',()=>original.click());document.body.appendChild(exit);
})();
