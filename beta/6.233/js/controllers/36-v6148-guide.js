(()=>{
const help=document.querySelector('.shortcut-help-overlay');if(!help)return;const grid=document.createElement('div');grid.className='guide148-grid';const tip=document.createElement('aside');tip.className='guide148-tip';tip.hidden=true;tip.setAttribute('role','status');document.body.append(tip);let target=null;
const visible=e=>e&&e.getClientRects().length&&getComputedStyle(e).visibility!=='hidden';
const find=q=>{
 const match=Array.from(document.querySelectorAll(q)).find(visible);
 if(match)return match;
 const action=q.match(/data-quick="([^"]+)"/)?.[1];
 if(!action)return null;
 const alternative=document.querySelector('#mobile159 [data-action="'+action+'"]');
 if(visible(alternative))return alternative;
 if(action==='select')return document.querySelector('[data-xy-tool="select"]');
 return null;
};
const dock=name=>Array.from(document.querySelectorAll('.desktop-dock button')).find(e=>visible(e)&&e.textContent.trim()===name);
const topics=[
['Release All','In Play, tap the field to place your first constellation. Alt+R fades voices. Audio loops keep playing.','[data-quick="all"]'],
['Quick toolbar','Play keeps tools near the field. Right-click or tap ⋯ in either workspace to select, spawn or toggle Field Morph.','.xy-bar-grip'],
['Create','A voice is an individual sounding oscillator voice in the XY field. Left and right place sound in stereo. Higher means higher pitch. Scroll to rotate a formation, hold and drag to resize, then click to place.','#sky'],
['One voice','Click the filled circle to choose single-voice placement and open its settings. Click the XY field to place one voice.','[data-quick="one"]'],
['Cluster','Choose Cluster and tap to place a group. Keep tapping to layer clusters until you choose Select.','[data-quick="cluster"]'],
['Constellation','Choose a shape and tap once to place it. Select returns automatically. Pick another shape to spawn again.','[data-quick="constellation"]'],
['Constellation shapes','Choose a shape such as Lyra, Aries or Taurus. Scroll over the shape name to cycle; Formation Hold controls how long the shape stays together.','#clickConstellation'],
['Spread','Adjust spacing in Cluster mode, formation size in Constellation mode, or initial position variation in One voice mode.','#spawnSpread'],
['Hold to shape attack','Choose Solo. Hold and drag vertically in the field to change attack. Lift, then tap to place.','[data-quick="one"]'],
['Select & move','Click this icon or press V to enter Select mode. Click an existing voice to select it, or drag it to move it. Selected voices can be edited in the Voices panel. B returns to Spawn.','[data-quick="select"]'],
['Release selected','Try selecting a voice using Select mode (V), then click this icon or press R to fade only the selected voices out.','[data-quick="release"]'],
['Release Cluster','Select a voice belonging to a cluster, then use Release Cluster to fade its entire group, not just that voice.','#releaseCluster,[data-quick="release"]'],
['Release duration','Hold Release All and drag vertically: up for a longer fade, down for a shorter fade. Let go to release every voice.','[data-quick="all"]'],
['Thin clusters','Click the dotted circle to randomly thin clusters, removing roughly half their voices. Repeated clicks can clear the remaining voices.','[data-quick="thin"]'],
['Freeze','Space holds pitch and sequence time in pitch mode. Audio loops keep running. Grain-only freeze holds the grain effect.','[data-quick="freeze"]'],
['Gravity','Tap the moving star for Harmony. Drag or scroll vertically for Gravity. Higher values pull pitches toward chord tones.','.gravity-wheel'],
['Gravity toggle','The ring icon toggles global gravity on or off. Use the right-hand gravity control to adjust its strength.','[data-quick="gravity"]'],
['Harmony','Choose a key and chord to set harmonic targets. Snap to Scale constrains newly played pitches to the selected scale.','[data-quick="harmony"]','Harmony'],
['Keyboard mode','M shows or hides the piano. In Chords, Smart maps chords. Shape transposes voice positions saved by Capture.','[data-quick="keys"]','Keyboard'],
['Quick progression','Choose a template, then press Play. Edited steps need confirmation before replacement. Tonic applies on the next load.','#harmonyQuickPreset,.xy-harmony-launcher .launch-select,[data-quick="harmony"]','Harmony'],
['Chord sequencer','Record chord changes, then play. Reverse and shuffle change step order. The Play workspace transport stops steps without clearing loops.','#mainPlay','Harmony'],
['Chord time','Adjust the hold of a chord step in beats by dragging or scrolling its Hold control. This determines how long that chord lasts.','#editStepHold,#mainPlay','Harmony'],
['Glide / transition','Short transitions change pitch quickly; longer transitions let voices glide between harmonic targets.','#mainChordGlide,#studioTransitionTime,#keyboardGlide','Harmony'],
['Chord Bloom','At zero, chord changes use pitch transition alone. Higher Bloom adds a gentler, longer volume and low-pass filter opening as the new harmony arrives.','#mainChordBloom,#studioChordBloom,#keyboardBloom','Harmony'],
['Tone & voices','Shape individual voices or use Tone to change the oscillator character.','#voiceMiniEdit,#voiceContext149','Tone'],
['Envelope','On the piano, choose ADSR. Edit the curve and trim Melody. Tap ADSR again to hide the editor while keeping the same note mode.','[data-quick="envelope"]','Envelope'],
['Grain Field','Field Morph moves a grain cloud through live voices. Loop Morph changes playback texture independently.','[data-quick="morph"]'],
['Microphone input','The MIC shortcut opens audio input controls for microphone-triggered interaction. Microphone access requires browser permission.','[data-quick="input"]'],
['Effects','Studio FX shapes sends and the live filter. Use Input for MIDI devices, channel selection and Learn.','[data-quick="fx"]','FX'],
['Performance filter','CLOSE sweeps toward low-pass; OPEN sweeps toward high-pass. Adjust seconds by scrolling or dragging the duration; click again to stop.','#filterSweepControls'],
['Shortcuts','Mapping assigns keys. MIDI uses Input on supported browsers. M toggles piano, V selects and R releases selected voices.','#shortcutMappingRows select','Mapping'],
['Record','Tap 1–4 to record or finish loops. Hold 3 seconds to clear. Mixer adjusts each channel. REC saves the full performance.','.constil-recorder'],
['Help shortcut','The information icon opens this guide and the shortcut reference whenever you need them. Exit the tour at any time.','[data-quick="help"],#consoleHelp'],
['View','Press Tab to switch Play and Studio without stopping audio. Shift+Tab starts focus navigation. Escape ends it. Project exports a session or restores recovery. Save loop WAV files separately.','#constilViewDock']
];
const tray=document.createElement('section');tray.id='tourControl';tray.hidden=true;document.body.append(tray);
let origin=null;
function clear(){
 document.querySelectorAll('.guide148-target').forEach(el=>el.classList.remove('guide148-target'));
 if(origin){origin.replaceWith(target);origin=null}
 tray.hidden=true;target=null;tip.hidden=true;
 document.body.classList.remove('tour-active');
}
function expose(el){
 // A compact workspace can omit an entire rail. Borrow the real input for this
 // step only and put it back before changing pages or switching workspace.
 if(origin||el.id==='sky')return;
 origin=document.createComment('Tutorial control');el.before(origin);
 tray.replaceChildren(el);tray.hidden=false;
}
function place(){
 if(tip.hidden||!target)return;
 if(!origin&&target.id!=='sky'){
  const r=target.getBoundingClientRect();
  const hit=document.elementFromPoint(r.left+r.width/2,r.top+r.height/2);
  if(!visible(target)||!target.contains(hit)||r.bottom>innerHeight||r.top<0||r.right>innerWidth||r.left<0)expose(target);
 }
 const r=(origin?tray:target).getBoundingClientRect(),gap=10;
 const w=tip.offsetWidth,h=tip.offsetHeight;
 const x=r.left+(r.width-w)/2,y=r.top+(r.height-h)/2;
 const candidates=[[x,r.bottom+gap],[x,r.top-h-gap],[r.right+gap,y],[r.left-w-gap,y],[innerWidth-w-gap,gap],[gap,innerHeight-h-gap]];
 const toggle=document.querySelector('#livingNav [data-living-action=toggle]')?.getBoundingClientRect();
 for(const [a,b] of candidates){
  const left=clamp(a,gap,innerWidth-w-gap),top=clamp(b,gap,innerHeight-h-gap);
  const hits=t=>t&&left<t.right+4&&left+w>t.left-4&&top<t.bottom+4&&top+h>t.top-4;
  if(hits(r)||hits(toggle))continue;
  tip.style.left=left+'px';tip.style.top=top+'px';return;
 }
 if(!origin&&target.id!=='sky'){expose(target);place();return}
 // Short landscape viewports reserve a scrollable strip above the canvas.
 const above=r.top,below=innerHeight-r.bottom;
 tip.style.left=innerWidth-w-gap+'px';
 tip.style.maxHeight=Math.max(50,Math.max(above,below)-2*gap)+'px';
 tip.style.top=(above>below?gap:r.bottom+gap)+'px';
}
function reveal(topic,trigger){
 const touch=matchMedia('(pointer:coarse)').matches;
 const mobile={
 'Quick toolbar':'#mobile159 [data-action=one]',
 'Constellation shapes':'#mobile159 [data-action=constellation]',
 'Thin clusters':'#thinClusters','Gravity':'#mobile159 [data-action=gravity]',
 'Tone & voices':'#mobile159 [data-action=tone]',
 'Microphone input':'#audioInputDetails',
 'Glide / transition':'#studioTransitionTime','Chord Bloom':'#studioChordBloom'
 };
 const selector=(touch&&mobile[topic[0]])||topic[2];
 window.revealInstrumentControl?.(selector);
 const el=find(selector)||document.querySelector(selector)||trigger;
 if(!el)return;
 target=el;el.classList.add('guide148-target');
 if(visible(el))el.scrollIntoView({block:'nearest',inline:'nearest',behavior:'instant'});
 else expose(el);
}
let opened=null,active=false,initialOpen=new Set();
function closeOwned(){if(opened&&opened.getAttribute('aria-pressed')==='true'&&!initialOpen.has(opened))opened.click();opened=null;}
function exitTour(toHelp=false){clear();closeOwned();active=false;help.hidden=!toHelp;document.querySelector('.release-pulse147')?.classList.remove('release-pulse147');}
function show(topic){document.dispatchEvent(new Event('tour:starting'));if(!active){active=true;initialOpen=new Set([...document.querySelectorAll('.desktop-dock button[aria-pressed=true]')]);}clear();help.hidden=true;const index=topics.indexOf(topic);help.dispatchEvent(new CustomEvent('guide153-page',{detail:index<15?0:index<24?1:2}));const trigger=topic[3]?dock(topic[3]):null;if(opened!==trigger)closeOwned();if(trigger&&trigger.getAttribute('aria-pressed')!=='true'){trigger.click();opened=trigger;}document.body.classList.add('tour-active');tip.style.maxHeight='';reveal(topic,trigger);tip.replaceChildren();const count=document.createElement('div');count.className='guide152-count';count.textContent=`${index+1} / ${topics.length} · ${topic[0]}`;const text=document.createElement('div');text.textContent=topic[1];const actions=document.createElement('div');actions.className='guide152-actions';function btn(label,fn){const b=document.createElement('button');b.type='button';b.textContent=label;b.onclick=fn;return b;}const exit=btn('Exit',()=>exitTour());const back=btn('‹',()=>show(topics[index-1]));back.disabled=index===0;back.setAttribute('aria-label','Previous tip');const next=btn(index===topics.length-1?'Finish':'Next tip →',()=>{if(index===topics.length-1){exitTour();return;}show(topics[index+1]);});actions.append(exit,back,next);if(matchMedia('(pointer:coarse)').matches){
 const hints={'Create':'Tap the field to play. Higher means higher pitch. Move left or right to pan.', 'Quick toolbar':'Tap a tool below the field to choose what happens on your next touch.','Hold to shape attack':'Choose One, then hold an empty spot in the field. Drag vertically to set attack. Lift, then tap to place.','Gravity':'Tap Gravity to toggle pull. Drag the star to adjust it or tap the star for Harmony.','Constellation shapes':'Tap Shape and choose a formation. Tap the field to place it.'};
 text.textContent=hints[topic[0]]||topic[1];
}
tip.append(count,text,actions);tip.hidden=false;if(target){place();requestAnimationFrame(place)}else{tip.style.left='12px';tip.style.top='12px';}}
document.addEventListener('tour:exit',()=>{if(active)exitTour()});
window.__constilStartTutorial=()=>show(topics[0]);
for(const topic of topics){const b=document.createElement('button');b.type='button';const title=document.createElement('strong');title.textContent=topic[0];const sub=document.createElement('small');sub.textContent=topic[1];b.append(title,sub);b.onclick=()=>show(topic);grid.append(b);}help.querySelector('header').after(grid);window.addEventListener('resize',place);window.addEventListener('scroll',place,true);document.addEventListener('keydown',e=>{if(tip.hidden)return;if(e.key==='Escape'){exitTour();e.preventDefault();e.stopImmediatePropagation();return;}if((e.key==='ArrowLeft'||e.key==='ArrowRight')&&!e.altKey&&!e.ctrlKey&&!e.metaKey&&!e.shiftKey&&!e.target.closest?.('input,textarea,select,[contenteditable]:not([contenteditable="false"]),[role="textbox"]')){e.preventDefault();e.stopImmediatePropagation();if(e.repeat)return;const buttons=tip.querySelectorAll('.guide152-actions button');const button=e.key==='ArrowLeft'?buttons[1]:buttons[2];if(button&&!button.disabled)button.click();}},true);document.addEventListener('pointerdown',e=>{if(!tip.hidden&&!tip.contains(e.target)){/* Keep the guide available during exploration. */}},true);document.getElementById('consoleHelp')?.addEventListener('click',()=>{if(active)exitTour(true)});
})();