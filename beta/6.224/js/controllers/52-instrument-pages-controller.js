
(()=>{
 // Group real controls by their function. Never duplicate parameters or listeners.
 const pages=[];
 function rail(side,groups){
  const host=document.querySelector('.performance-rail.'+side);
  const nav=document.createElement('nav');nav.className='rail-pages';nav.setAttribute('aria-label',side==='left'?'Voice creation and performance':'Sound and routing');
  host.prepend(nav);
  const items=Object.entries(groups).map(([name,selectors])=>{
   const button=document.createElement('button');button.textContent=name;button.type='button';nav.append(button);
   const blocks=selectors.map(selector=>document.querySelector(selector)?.closest('.rail-group')).filter(Boolean);
   return {button,blocks};
  });
  for(const item of items){
   item.button.onclick=()=>{
    for(const entry of items){
     entry.button.setAttribute('aria-pressed',String(item===entry));
     for(const block of entry.blocks)block.classList.toggle('page-inactive',entry!==item);
    }
    host.scrollTop=0;
   };
   pages.push(item);
  }
  items[0].button.click();
 }
 rail('left',{Create:['.wave-console','.spawn-console'],Perform:['.rail-release','.rail-perform','.phrase-bank']});
 const midiBox=document.createElement('section'),connection=document.querySelector('.midi-connect');
 midiBox.className='rail-group';midiBox.id='midiBox';
 midiBox.innerHTML='<div class="rail-title">MIDI input</div><p>Chords follow Harmony. Notes move or spawn voices. ADSR plays temporary notes. Use Mapping for MIDI Learn.</p>';
 const mapping=document.getElementById('panel-mapping');
 const mappingHome=connection.parentElement;
 document.querySelector('.performance-rail.right').prepend(midiBox);
 function placeMidi(){
  if(!mapping.classList.contains('is-hidden')&&mapping.getClientRects().length){
   if(connection.parentElement!==mappingHome)mappingHome.insertBefore(connection,document.getElementById('midiLearnDetails'));
  }else if(connection.parentElement!==midiBox)midiBox.querySelector('p').before(connection);
 }
 new MutationObserver(placeMidi).observe(mapping,{attributes:true,attributeFilter:['class','hidden']});
 document.addEventListener('living:view',placeMidi);placeMidi();
 rail('right',{Effects:['.fx-console','.master-performance'],Field:['.axis-console','.quick-links'],Input:['#midiBox','#audioInputGroup']});
 const mq=matchMedia('(pointer:coarse)'),home=document.createComment('Oscillator home');
 waveGroup.before(home);
 const touch=document.createElement('details'),summary=document.createElement('summary');
 touch.id='touchPalette';summary.textContent='Oscillators & live phrases';touch.append(summary);
 $('mobile159').after(touch);
 function adapt(){
  touch.hidden=!mq.matches;
  if(mq.matches)touch.append(waveGroup);else home.after(waveGroup);
  if(!document.body.classList.contains('living-preview')&&!document.querySelector('#livingLoopPanel:not([hidden])')){
   if(mq.matches)touch.append(phraseBank.strip);else document.querySelector('.rail-perform').before(phraseBank.strip)
  }
 }
 adapt();mq.addEventListener('change',adapt);
 window.revealInstrumentControl=selector=>{
  if(!selector)return;
  const target=document.querySelector(selector);
  if(!target)return;
  if(mq.matches){if(touch.contains(target))touch.open=true;return}
  pages.find(item=>item.blocks.some(b=>b.contains(target)))?.button.click();
 };
 const panel=$('voiceMiniEdit'),row=document.createElement('div');
 row.className='voice-transforms';
 panel.querySelector('header').after(row);
 for(const [label,step] of [['−12',-12],['−1',-1],['+1',1],['+12',12],['Mirror',0]]){
  const b=document.createElement('button');b.type='button';b.textContent=label;
  b.title=step?'Transpose selection by '+step+' semitones':'Mirror selected voices across stereo centre';
  b.onclick=()=>{
   const voices=selectedForSpread(),start=performance.now();
   if(!voices.length)return;
   const targets=voices.map(v=>(v.centerRetune?.to??v.base)+step);
   if(step&&targets.some(n=>n<minMidi||n>maxMidi)){setStatus('Selection would leave the pitch range');return}
   for(const [i,v] of voices.entries()){
    if(step){
     v.centerRetune={from:v.base,to:targets[i],start,ms:260};
     v.target=nearestNote(targets[i]);v.pitchMode='free';v.keyboardTarget=null;v.transition=null;
    }else v.historyPanTransition={from:v.basePan,to:-(v.historyPanTransition?.to??v.basePan),start,ms:400};
   }
   resetPitchSpread();updateWorkstation();
  };
  row.append(b);
 }
})();
