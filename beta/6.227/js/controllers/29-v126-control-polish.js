
(()=>{
 const bar=document.querySelector('.xy-performance-bar');
 const buttons=[['release','RELEASE SELECTED'],['all','RELEASE ALL']];
 for(const [id,label] of buttons){const b=bar?.querySelector('[data-quick="'+id+'"]');if(!b)continue;b.replaceChildren();const a=document.createElement('span');a.textContent='↘';const text=document.createElement('span');text.className='hover-label';text.textContent=label;b.append(a,text);b.setAttribute('aria-label',label);}
 const input=document.getElementById('audioInputDetails'),group=document.getElementById('audioInputGroup');
 if(input&&group){const highlight=()=>group.classList.toggle('mic-focused',!!input.open);input.addEventListener('toggle',highlight);highlight();
  document.querySelector('[data-quick="input"]')?.addEventListener('click',()=>{input.open=true;highlight();});}
})();
