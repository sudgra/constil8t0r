
(()=>{
 'use strict';
 const audio=document.getElementById('consoleAudio'),status=document.getElementById('status');
 if(audio&&status){
  const utility=document.createElement('aside');utility.className='constil-audio-utility';utility.setAttribute('aria-label','Audio engine');
  utility.innerHTML='<span class="utility-light" aria-hidden="true"></span>';
  utility.append(audio,status);document.body.append(utility);
  audio.textContent=audio.classList.contains('audio-running')?'♫ On':'▶ Audio';
 }
 const descriptions={one:'Place one voice',cluster:'Place a cluster',select:'Select voices',thin:'Thin clusters',release:'Release selection',all:'Release All',gravity:'Harmonic gravity',freeze:'Freeze motion',keys:'Show or hide keyboard',harmony:'Chord guide and sequencer',envelope:'Edit envelope',input:'Microphone trigger',fx:'Effects controls',morph:'Granular proximity field',help:'Shortcuts'};
 const bubble=document.createElement('div');bubble.className='constil-tip';bubble.setAttribute('role','tooltip');document.body.append(bubble);
 let selected=null,delay=0;
 function hide(){clearTimeout(delay);selected=null;bubble.classList.remove('visible')}
 function tipFor(el){if(!el)return'';if(el.dataset.quick){const label=descriptions[el.dataset.quick]||el.title||el.dataset.originalTitle||'';const key=el.dataset.quick==='all'?'Alt + R':window.__constilQuickShortcut?.(el.dataset.quick);return label+(key?' ('+key+')':'');}
  if(el.id==='consoleAudio')return'Audio on / off';
  if(el.id==='xySizeToggle')return'Expand XY';if(el.id==='visualQuiet')return'Visual detail';
  if(el.id==='consoleHelp')return'Keyboard help';
  if(el.closest('.desktop-dock'))return(el.textContent||'').trim().replace(/^[^a-zA-Z]*/,'').slice(0,28);
  return'';}
 function show(el){const description=tipFor(el);if(!description)return;hide();selected=el;delay=setTimeout(()=>{
  if(selected!==el)return;bubble.textContent=description;bubble.classList.remove('visible');
  const rect=el.getBoundingClientRect();bubble.style.left='0px';bubble.style.top='0px';
  const w=bubble.offsetWidth||120,h=bubble.offsetHeight||30;
  const x=Math.max(9,Math.min(innerWidth-w-9,rect.left+rect.width/2-w/2));
  const above=rect.top>h+18;const y=above?rect.top-h-9:rect.bottom+9;
  bubble.style.left=x+'px';bubble.style.top=Math.max(7,Math.min(innerHeight-h-7,y))+'px';bubble.classList.add('visible');
 },430)}
 document.addEventListener('pointerover',e=>{if(e.pointerType==='touch')return;const el=e.target.closest?.('button');if(el&&tipFor(el)){
  if(el.title){el.dataset.originalTitle=el.title;el.removeAttribute('title')}
  if(el!==selected)show(el);
 }else if(selected)hide()});
 document.addEventListener('pointerout',e=>{if(selected&&e.target.closest?.('button')===selected&&!selected.contains(e.relatedTarget))hide()});
 document.addEventListener('pointerdown',hide,{passive:true});document.addEventListener('scroll',hide,true);
 window.addEventListener('blur',hide);window.addEventListener('resize',hide);
})();
