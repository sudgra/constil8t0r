(()=>{const logo=document.querySelector('.brand-lockup'), toggle=document.getElementById('xySizeToggle');if(logo&&toggle){const living=()=>document.body.classList.contains('living-preview');
const sync=()=>{
 const active=document.body.classList.contains('constil-started')&&(living()||matchMedia('(pointer:fine) and (min-width:760px)').matches);
 if(!active){for(const k of ['aria-pressed','aria-label','role','tabindex','title'])logo.removeAttribute(k);return}
 const expanded=living()?document.body.classList.contains('field-expanded'):!document.body.classList.contains('compact-view');
 logo.setAttribute('role','button');logo.tabIndex=0;logo.setAttribute('aria-pressed',String(expanded));
 logo.title=living()?'Hide logo':expanded?'Restore Studio size':'Expand Studio';
 logo.setAttribute('aria-label',logo.title);
};
function act(e){
 if(!logo.hasAttribute('role'))return;
 e.preventDefault();e.stopPropagation();
 if(living()){
  const key=document.querySelector('[data-living-action=header]');
  key.click();if(e.type==='keydown')key.focus();
 }else toggle.click();
}
logo.addEventListener('click',act);
logo.addEventListener('keydown',e=>{if(!e.repeat&&(e.key==='Enter'||e.key===' '))act(e)});
new MutationObserver(sync).observe(document.body,{attributes:true,attributeFilter:['class']});
window.addEventListener('resize',sync);sync()}
const notice=document.createElement('div');notice.id='voiceLimit166';notice.hidden=true;notice.setAttribute('role','status');document.getElementById('sky')?.parentElement.append(notice);let timer;window.__voiceLimitNotice166=limit=>{notice.textContent=limit+' voice limit reached. Release voices and allow their tails to finish.';notice.hidden=false;clearTimeout(timer);timer=setTimeout(()=>notice.hidden=true,4500)}})();