
(()=>{
 const body=document.body,main=document.querySelector('main'),sky=document.getElementById('sky');
 // Borrow existing controls only while their inspector is open. Retain all events
 // and restore each original position for Studio and its tutorial.
 const performancePane=document.createElement('section');
 performancePane.id='livingPerformance';performancePane.setAttribute('aria-label','Performance and recording');
 performancePane.hidden=true;body.append(performancePane);
 const capacity=document.createElement('label');
 capacity.id='capacityRow';capacity.textContent='Voice limit';
 const limitMenu=document.createElement('select');limitMenu.id='capacityMode';
 for(const [count,label] of [[64,'64 · Standard'],[76,'76 · Extended']])limitMenu.add(new Option(label,count));
 capacity.append(limitMenu);
 limitMenu.onchange=()=>{
  const desired=Number(limitMenu.value);
  if(desired===128&&!confirm('128 voices can cause dropouts. Enable for this session?')){limitMenu.value=String(activeVoiceLimit());return}
  window.__extended76=desired===76;window.__experimental128=desired===128;
  document.dispatchEvent(new Event('living:capacity'));
  setStatus(desired+' voice limit · existing voices keep playing');
 };
 document.addEventListener('living:capacity',()=>{limitMenu.value=String(activeVoiceLimit())});
 const homes=new Map();
 function dockPerformance(show){
  if(show===!performancePane.hidden)return;
  performancePane.hidden=!show;
  if(!show){
   for(const [el,marker] of homes)marker.replaceWith(el);
   homes.clear();return;
  }
  for(const selector of ['#livingLoopTouch','.constil-recorder','.stage-footer','.desktop-dock','.constil-audio-utility']){
   const el=document.querySelector(selector);if(!el)continue;
   const marker=document.createComment('Studio control');el.before(marker);
   homes.set(el,marker);performancePane.append(el);
  }
  if(supportsHighPolyphony()){limitMenu.value=String(activeVoiceLimit());performancePane.append(capacity)}
  else capacity.remove();
  performancePane.querySelectorAll('.performLabel').forEach(n=>n.remove());
  for(const [what,label] of [['.constil-recorder','Recording · Loops'],['.desktop-dock','Sound · Effects'],['.constil-audio-utility','Output']]){
   const h=document.createElement('h3');h.className='performLabel';h.textContent=label;performancePane.querySelector(what)?.before(h);
  }
  const output=performancePane.querySelector('.constil-audio-utility');
  if(output){
   const master=document.createElement('button');master.className='performLabel';master.textContent='Master Out ↗';
   master.onclick=()=>{$('directLoops').click();requestAnimationFrame(()=>{$('masterVolume').scrollIntoView({block:'center'});$('masterVolume').focus({preventScroll:true})})};
   output.before(master);
  }
  performancePane.scrollTop=0;
 }
 const cosmos=document.getElementById('orion163');
 if(cosmos){
  let seed=83171;
  const random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
  const layers=[0,1].map(depth=>{
   const layer=document.createElement('canvas'),ctx=layer.getContext('2d');
   layer.className='star-sheet';layer.width=1280;layer.height=800;
   if(!ctx)return layer;
   if(!depth){
    ctx.save();ctx.translate(600,415);ctx.rotate(-.29);ctx.scale(1,.27);
    const haze=ctx.createRadialGradient(0,0,0,0,0,770);
    haze.addColorStop(0,'rgba(87,144,153,.18)');
    haze.addColorStop(.58,'rgba(69,91,136,.12)');
    haze.addColorStop(1,'rgba(44,76,103,0)');
    ctx.fillStyle=haze;ctx.fillRect(-780,-780,1560,1560);ctx.restore();
   }
   for(let i=0;i<(depth?125:1050);i++){
    const x=random()*1280,y=i%3?random()*800:590-x*.29+(random()+random()-1)*190;
    const r=(depth?.55:.25)+random()**3*(depth?.72:.58);
    ctx.globalAlpha=(depth?.19:.09)+random()*.38;
    ctx.fillStyle=i%6?'#aed3de':'#f1cb98';
    ctx.beginPath();ctx.arc(x,y,r,0,Math.PI*2);ctx.fill();
   }
   cosmos.append(layer);return layer;
  });
  const quiet=matchMedia('(prefers-reduced-motion:reduce)');
  let last=0;
  sky.addEventListener('pointermove',e=>{
   if(quiet.matches||!visualDetail.on||e.timeStamp-last<65||state.voices.length>64||!body.classList.contains('living-preview')||!body.classList.contains('orion163-visible'))return;
   last=e.timeStamp;
   const x=e.offsetX/sky.clientWidth-.5,y=e.offsetY/sky.clientHeight-.5;
   layers.forEach((layer,i)=>{const shift=i?18:6;layer.style.transform='translate3d('+(-x*shift)+'px,'+(-y*shift)+'px,0)'});
  },{passive:true});
 }
 const targets=new Set(['create','harmony','motion','sound','perform']);
 if(!main||!sky||!document.querySelector('.stage-center>.canvaswrap'))return;
 const glyphs={"one": "<circle cx=\"12\" cy=\"12\" r=\"2.5\"/>", "cluster": "<circle cx=\"8\" cy=\"9\" r=\"1.7\"/><circle cx=\"16\" cy=\"9\" r=\"1.7\"/><circle cx=\"12\" cy=\"16\" r=\"1.7\"/>", "constellation": "<path d=\"M4 16L9 5 19 8 16 19 4 16 19 8\"/><circle cx=\"9\" cy=\"5\" r=\"1.5\"/><circle cx=\"19\" cy=\"8\" r=\"1.5\"/><circle cx=\"16\" cy=\"19\" r=\"1.5\"/>", "select": "<path d=\"M5 3l14 11-7 1-3 6z\"/>", "freeze": "<path d=\"M9 5v14M15 5v14\"/>", "release": "<path d=\"M5 5l14 14m-11 0h11V8\"/>", "keys": "<rect x=\"3\" y=\"5\" width=\"18\" height=\"14\"/><path d=\"M8 5v14M12 5v14M16 5v14M10 5v8M14 5v8\"/>", "create": "<path d=\"M2 12h4l3-7 6 14 3-7h4\"/>", "harmony": "<path d=\"M5 18V8M12 18V4M19 18V11\"/><circle cx=\"5\" cy=\"8\" r=\"2\"/><circle cx=\"12\" cy=\"4\" r=\"2\"/><circle cx=\"19\" cy=\"11\" r=\"2\"/>", "motion": "<path d=\"M4 12a8 8 0 1 1 8 8M4 12l-2-4m2 4 4-2\"/>", "sound": "<path d=\"M4 18V6M12 18V6M20 18V6M1 10h6M9 15h6M17 8h6\"/>", "perform": "<path d=\"M4 5h16v14H4zM8 9h8M8 13h8\"/>", "loops": "<rect x=\"2\" y=\"5\" width=\"20\" height=\"14\" rx=\"2\"/><circle cx=\"7.5\" cy=\"10.5\" r=\"2.5\"/><circle cx=\"16.5\" cy=\"10.5\" r=\"2.5\"/><path d=\"M7 16h10l-2-3H9zM10 10.5h4\"/>", "project": "<path d=\"M4 6h6l2 3h8v11H4z\"/>", "all": "<path d=\"M3 9v6m4-10v14m4-12v10m4-8v6m4-4v2m3-1h.1\"/>"};
 glyphs.morph='<g transform="rotate(-24 12 12)"><circle cx="12" cy="12" r="7.1"/><path d="M5.2 9.9C-8 13.7 32 13.7 18.8 9.9"/><path d="M8 9a5 5 0 0 1 4-2" stroke-width="1.25"/></g>';
 glyphs.sequence='<path d="M3 5v14l11-7zM18 5v14m3-14v14"/>';
 glyphs.header='<path d="M3 5h18v14H3zM3 10h18"/>';
 glyphs.panels='<path d="M2 12Q12 -3 22 12Q12 27 2 12Z"/><circle cx="12" cy="12" r="3"/>';
 function icon(b,k){
  if(!glyphs[k])return;
  b.classList.add('deskIcon');
  b.setAttribute('aria-label',b.getAttribute('aria-label')||b.textContent);
  b.insertAdjacentHTML('afterbegin','<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round">'+glyphs[k]+'</svg>');
 }
 window.deckIcon=b=>icon(b,'loops');
 const nav=document.createElement('nav');nav.id='livingNav';nav.setAttribute('aria-label','Play controls');main.append(nav);
 const buttons=new Map();let open=null,pinned=false;
 // One owner for focus, pinning and the scroll boundary. Move live nodes so
 // listeners, current values and transport state survive a change of view.
 const inspector=document.createElement('aside');
 inspector.id='livingInspector';inspector.hidden=true;inspector.setAttribute('aria-labelledby','inspectTitle');
 inspector.innerHTML='<header><button id="inspectBack" hidden>‹ Back</button><strong id="inspectTitle"></strong><button id="inspectPin" aria-pressed="false">Pin</button><button id="inspectClose" aria-label="Close inspector (Esc)">×</button></header><div id="inspectContent"></div>';
 body.append(inspector);
 const content=inspector.lastElementChild,pinButton=inspector.querySelector('#inspectPin'),back=inspector.querySelector('#inspectBack');
 const borrowed=new Map();
 for(const button of document.querySelectorAll('.desktop-dock button')){
  if(button.textContent.trim()==='Harmony')button.dataset.openPanel='Harmony';
 }
 let detail='',section='Chord';
 function borrow(selector,parent=content){
  const node=document.querySelector(selector);
  if(!node)return;
  const marker=document.createComment('Inspector home');
  node.before(marker);borrowed.set(node,marker);parent.append(node);
 }
 function restore(){
  clearEdgeSections();
  for(const [node,marker] of borrowed){
   if(node.matches('#xySpawnPicker,#xyConstellationPicker'))node.hidden=true;
   marker.replaceWith(node);
  }
  borrowed.clear();content.replaceChildren();dockPerformance(false);
 }
 function harmony(){
  borrow('#harmonyStripContent .workhead');
  const tabs=document.createElement('div');tabs.className='inspectTabs';content.append(tabs);
  for(const name of ['Chord','Sequencer']){
   const tab=document.createElement('button');tab.textContent=name;tabs.append(tab);
   tab.setAttribute('aria-pressed',String(section===name));
   tab.onclick=()=>{section=name;render();content.querySelector('.inspectTabs [aria-pressed=true]').focus({preventScroll:true})};
  }
  if(section==='Chord')borrow('.studio-chord-column .section');
  else{
   ensureStarterSequence();
   borrow('.studio-seq-column .section');
   borrow('.transport-console');
   for(const id of ['#harmonyQuickPause','#harmonyQuickStop'])borrow(id,content.querySelector('.transport-console'));
   window.__harmonyQuickRefresh?.();
   borrow('#transportSteps');borrow('#inlineStepEditor');borrow('.studio-sequence-macros');
  }
 }
 const edgeTitles=new Map(),edgeSections=new Map(),edgeRemember=new Map();
 function clearEdgeSections(){
  for(const [el,title] of edgeTitles)el.setAttribute('title',title);
  edgeTitles.clear();
  edgeSections.cleanup?.();edgeSections.cleanup=null;
  for(const [group,button] of edgeSections){button.remove();delete group.dataset.edgeSectionKey;group.classList.remove('edge-section-folded','edge-section','edge-excluded','edge-fixed-open','edge-force-visible');}
  edgeSections.clear();
 }
 function setupEdgeSections(){
  const rail=content.querySelector('.performance-rail');if(!rail)return;
  for(const el of rail.querySelectorAll('[title]')){edgeTitles.set(el,el.title);el.removeAttribute('title');}
  const groups=[...rail.querySelectorAll(':scope > .rail-group')];
  for(const [i,group] of groups.entries()){
   const heading=group.querySelector('.rail-title');
   const name=heading?.childNodes[0]?.textContent.trim()||heading?.textContent.trim()||'Controls';
   const key=open+':'+i;
   const button=document.createElement('button');button.type='button';button.className='edge-section-toggle';button.textContent=name;button.setAttribute('aria-expanded','false');
   group.prepend(button);group.classList.add('edge-section');edgeSections.set(group,button);
   const set=expanded=>{group.classList.toggle('edge-section-folded',!expanded);button.setAttribute('aria-expanded',String(expanded));};
   set(false);
   button.onclick=()=>{const expand=button.getAttribute('aria-expanded')!=='true';for(const [other,b] of edgeSections){if(other.classList.contains('edge-fixed-open'))continue;other.classList.add('edge-section-folded');b.setAttribute('aria-expanded','false');}set(expand);if(expand)edgeRemember.set(open,key);else edgeRemember.delete(open);content.scrollTop=0;};
   group.dataset.edgeSectionKey=key;
  }
  const reveal=()=>{
 const page=rail.querySelector('.rail-pages button[aria-pressed=true]')?.textContent.trim();
 const left=open==='edgeTone';
 for(const [g,b] of edgeSections){
 const osc=!!g.querySelector('.wave-console'),gravity=!!g.querySelector('.gravity-console'),release=g.matches('.rail-release');
 const fixed=left||page==='Field'||(page==='Effects'&&!!g.querySelector('.fx-console'));
 const allowed=!left||(page==='Create'?osc:gravity||release);
 g.classList.toggle('edge-excluded',!allowed);g.classList.toggle('edge-force-visible',left&&allowed);g.classList.toggle('edge-fixed-open',fixed);
 const expanded=fixed||(page!=='Effects'&&!g.classList.contains('page-inactive'))||g.dataset.edgeSectionKey===edgeRemember.get(open);
 g.classList.toggle('edge-section-folded',!expanded);b.setAttribute('aria-expanded',String(expanded));b.disabled=fixed;
 }content.scrollTop=0;
 };
  reveal();
  // Delegated listener is removed with the temporary inspector session.
  const nav=rail.querySelector('.rail-pages');if(nav){const listener=()=>reveal();nav.addEventListener('click',listener);edgeSections.cleanup=()=>nav.removeEventListener('click',listener);}
 }
 function render(){
  restore();inspector.hidden=!open;
  if(!open)return;
  back.hidden=!detail||isEdge(open);
  inspector.querySelector('strong').textContent=detail||open[0].toUpperCase()+open.slice(1);
  if(detail==='Grain field')borrow('.proximity-panel');
  else if(isEdge(open)){borrow('.performance-rail.'+(open==='edgeFX'?'right':'left'));setupEdgeSections();}
  else if(detail)borrow('#panel-'+detail.toLowerCase());
  else if(open==='perform'){dockPerformance(true);borrow('#livingPerformance')}
  else if(open==='harmony')harmony();
  else if(open==='create'&&matchMedia('(pointer:coarse)').matches){
   borrow('#mobile159');
   borrow('#touchPalette .rail-group:has(.wave-console)');
   borrow('#xySpawnPicker');borrow('#xyConstellationPicker');
  }
  else{
   if(open==='create')borrow('.xy-tools');
   borrow('.performance-rail.'+(open==='sound'?'right':'left'));

  }
  content.scrollTop=0;
 }
 function setPin(value){
  pinned=value;pinButton.textContent=value?'Pinned':'Pin';
  pinButton.setAttribute('aria-pressed',String(value));
  pinButton.title=value?'Unpin to dismiss on the next field tap':'Keep open while playing';
 }
 function choose(key,pin=false,sub=''){
  const changed=open!==key||detail!==sub;
  if(isEdge(open)&&key!==open){previousFX=null;clearTimeout(edgeClose);edgeClose=0;edgeFade=0;if(edgeAnimation){edgeAnimation.onfinish=null;edgeAnimation.cancel();edgeAnimation=null;}edgeAuto=false;edgeDrag=false;}
  inspector.classList.remove('edgeDissolve');
  if(key==='edgeFX'||open==='edgeFX')inspector.querySelector('header').title=key==='edgeFX'?'Studio effects':'Drag to move · Double-click to dock';
  inspector.classList.toggle('edgeFX',key==='edgeFX');
  inspector.classList.toggle('edgeTone',key==='edgeTone');
  for(const trigger of [fxEdge,fxTouch])trigger.setAttribute('aria-expanded',String(key==='edgeFX'));
  if(changed&&detail==='Grain field')grain.hidden=true;
  open=key;detail=sub;setPin(!!key&&pin);
  if(key)gallery(false)
  if(key&&body.dataset.livingPhraseOpen)document.dispatchEvent(new Event('living:phrase-dismiss'));
  if(key)body.dataset.livingOpen=key;else delete body.dataset.livingOpen;
  for(const [name,b] of buttons)if(targets.has(name))b.setAttribute('aria-expanded',String(name===key));
  if(changed){render();if(isEdge(key))animateEdge(true);}
 }
 pinButton.onclick=()=>setPin(!pinned);
 const grain=document.querySelector('.proximity-panel');
 if(grain)new MutationObserver(()=>{
  if(!body.classList.contains('living-preview'))return;
  if(!grain.hidden)choose('sound',true,'Grain field');
  else if(detail==='Grain field')choose('sound',true);
 }).observe(grain,{attributes:true,attributeFilter:['hidden']});
 back.onclick=()=>{
  if(detail==='Grain field'){choose('sound',true);document.getElementById('performanceMorphToggle')?.focus();return}
  const name=detail;choose('perform',true);[...content.querySelectorAll('.desktop-dock button')].find(b=>b.textContent.trim()===name)?.focus()};
 inspector.querySelector('#inspectClose').onclick=()=>{closeInspector()};
 document.addEventListener('click',e=>{
  if(!body.classList.contains('living-preview'))return;
  const btn=e.target.closest('.desktop-dock button,#harmonyStripToggle,[data-quick=harmony]');
  if(!btn)return;
  const name=btn.matches('#harmonyStripToggle,[data-quick=harmony]')?'Harmony':btn.textContent.trim();
  if(!document.getElementById('panel-'+name.toLowerCase()))return;
  e.preventDefault();e.stopImmediatePropagation();
  if(name==='Harmony')choose('harmony',true);
  else{choose('perform',true,name);back.focus({preventScroll:true})}
 },true);
 let viewMistAnimation;
 function mode(on){
  const switching=body.classList.contains('constil-started')&&body.classList.contains('living-preview')!==on;
  if(switching&&!matchMedia('(prefers-reduced-motion: reduce)').matches){
   let mist=document.getElementById('view211Mist');
   if(!mist){mist=document.createElement('div');mist.id='view211Mist';mist.setAttribute('aria-hidden','true');body.append(mist);}
   viewMistAnimation?.cancel();
   viewMistAnimation=mist.animate([{opacity:.85,transform:'scale(1.015)',backdropFilter:'blur(8px)'},{opacity:.4,offset:.35,backdropFilter:'blur(3px)'},{opacity:0,transform:'scale(1)',backdropFilter:'blur(0px)'}],{duration:420,easing:'ease-out'});
  }
  dismissMenu();gallery(false);
  for(const id of ['constellationChooser','xyConstellationPicker','xySpawnPicker']){
   const panel=$(id);if(panel)panel.hidden=true;
  }
  document.querySelectorAll('.xy-performance-bar [aria-expanded=true]').forEach(b=>b.setAttribute('aria-expanded','false'));
  if(on)document.dispatchEvent(new Event('tour:exit'));choose(null);body.classList.toggle('living-preview',on);document.dispatchEvent(new Event('living:view'));const b=buttons.get('toggle');b.textContent=on?'Studio':'Play';b.dataset.current=on?'Play':'Studio';b.title='Switch to '+b.textContent+' (Tab)'+(on?' · Full instrument controls':' · Immersive field');b.setAttribute('aria-label',b.dataset.current+' workspace · '+b.title);requestAnimationFrame(()=>{if(typeof resizeConstellation==='function')resizeConstellation()});}
 function button(key,label,handler){const b=document.createElement('button');b.type='button';b.textContent=label;b.dataset.livingAction=key;icon(b,key==='release'?'all':key);b.addEventListener('click',handler);nav.append(b);buttons.set(key,b);return b;}
 // The field keeps its own tools. No simulated clicks on hidden Studio launchers.
 const tools=document.createElement('section');
 tools.id='playTools';tools.setAttribute('aria-label','Playing tools');
 tools.innerHTML='<button id="playGrip" title="Drag to move · Double-click to reset" aria-label="Move toolbar">⠿</button><div id="playActions"></div><button id="playFold" aria-controls="playActions" aria-expanded="true" aria-label="Collapse toolbar">−</button>';
 body.append(tools);
 const actions=tools.children[1],grip=tools.firstElementChild,fold=tools.lastElementChild;
 const shapes=document.createElement('div');shapes.id='playShapes';shapes.hidden=true;body.append(shapes);
 renderConstellationPicker(shapes);
 function quick(key,label,hint,fn){
  const b=document.createElement('button');b.type='button';b.textContent=label;b.title=hint;b.dataset.play=key;
  b.setAttribute('aria-label',label);b.dataset.symbol=({one:'●',cluster:'✦',constellation:'✧',select:'⛶',freeze:'❄',release:'↘'})[key]||'';
  icon(b,key);b.onclick=()=>{if(key!=='shapes')gallery(false);fn();syncTools()};
  actions.append(b);return b;
 }
 function arm(mode){
  spawnPreview.gesture=null;spawnPreview.offset=null;
  setXYTool('spawn');setSpawnMode(mode);
  setStatus(mode==='one'?'Tap to place · Hold and drag for attack':'Hold and drag to resize · Tap to place');
 }
 for(const [key,name] of [['one','Solo'],['cluster','Cluster'],['constellation','Constellation']]){
  quick(key,name,key==='one'?'Place one voice · Hold and drag for attack':'Hold and drag to resize, then tap to place',()=>arm(key));
 }
 const picker=quick('shapes','▾','Choose a constellation',()=>gallery(shapes.hidden));
 picker.setAttribute('aria-controls',shapes.id);picker.setAttribute('aria-expanded','false');
 quick('select','Select','Select and move voices (V)',()=>{setXYTool('select');setStatus('Drag voices · Double-tap empty space to add Solo')});
 quick('freeze','Freeze','Hold or resume movement (Space)',toggleFreeze);
 quick('release','Release','Release selected voices (R)',()=>{if(state.selected.size)releaseSelected();else setStatus('Choose Select, then tap a voice to release')});
 function syncTools(){
  const mode=state.xyTool==='spawn'?state.spawnMode:state.xyTool;
  for(const b of actions.children){
   const key=b.dataset.play;
   if(key==='shapes'||key==='keys'||key==='release')continue;
   const on=key==='freeze'?$('freeze').classList.contains('active'):mode===key;
   if(b.getAttribute('aria-pressed')!==String(on))b.setAttribute('aria-pressed',String(on));
  }
  const shape=chosenConstellation();
  if(picker.dataset.shape!==shape.name){
   picker.dataset.shape=shape.name;picker.innerHTML=shapeSvg(shape);
   picker.append(document.createTextNode(shape.name+' ▾'));
   picker.setAttribute('aria-label','Shape gallery · '+shape.name);
  }
 }
 function gallery(show){
  if(show)arm('constellation')
  shapes.hidden=!show;picker.setAttribute('aria-expanded',String(show));
  if(!show)return;
  const r=tools.getBoundingClientRect(),width=shapes.offsetWidth;
  shapes.style.left=clamp(r.left,8,innerWidth-width-8)+'px';
  // The workspace switch and dock stay reachable even after dragging the toolbar.
  const field=sky.getBoundingClientRect();
  const up=r.top-field.top,down=field.bottom-r.bottom;
  const above=up>=down;
  const space=Math.max(up,down)-12;
  const overlay=space<80;
  shapes.style.maxHeight=(overlay?field.height-12:space)+'px';
  shapes.style.top=(overlay?field.top+6:above?r.top-shapes.offsetHeight-6:r.bottom+6)+'px';
 }
 shapes.onclick=e=>{if(e.target.closest('button')){arm('constellation');gallery(false);syncTools();picker.focus({preventScroll:true})}};
 document.addEventListener('keydown',e=>{if(e.key==='Escape'&&!e.target.closest?.('[data-seconds]')&&!shapes.hidden){gallery(false);picker.focus();e.preventDefault();e.stopImmediatePropagation()}},true);
 document.addEventListener('pointerdown',e=>{
  if(!shapes.hidden&&!shapes.contains(e.target)&&!tools.contains(e.target)){
   gallery(false);
   if(e.target===sky){e.preventDefault();e.stopImmediatePropagation()}
  }
 },true);
 // Use an explicit touch launcher so holding a placement still adjusts attack or size.
 glyphs.spawn='<path d="M12 3v18M3 12h18"/><circle cx="12" cy="12" r="5"/>';
 glyphs.shapes='<circle cx="7" cy="7" r="3"/><path d="M17 3l4 7h-8zM4 14h6v6H4zM17 13l4 4-4 4-4-4z"/>';
 const context=document.createElement('div');context.id='fieldContext';context.hidden=true;
 context.setAttribute('role','toolbar');context.setAttribute('aria-label','Placement tools');body.append(context);
 const menuButton=document.createElement('button');menuButton.textContent='⋯';menuButton.id='fieldMenu';
 menuButton.title='Placement tools · right-click the field';menuButton.setAttribute('aria-label','Placement tools');
 tools.insertBefore(menuButton,fold);
 const studioMenu=menuButton.cloneNode(true);studioMenu.id='studioFieldMenu';
 (matchMedia('(pointer:coarse)').matches?$('mobile159'):document.querySelector('.xy-performance-bar'))?.append(studioMenu);
 const menuKey=()=>body.classList.contains('living-preview')?menuButton:studioMenu;
 function dismissMenu(){context.hidden=true;menuKey().setAttribute('aria-expanded','false')}
 function menuAt(x,y){
  const spawning=state.xyTool==='spawn';
  spawnHere.setAttribute('aria-pressed',String(spawning));
  for(const b of context.querySelectorAll('[data-tool]'))b.setAttribute('aria-pressed',String(b.dataset.tool===(spawning?state.spawnMode:state.xyTool)));
  if(body.classList.contains('living-preview')&&matchMedia('(any-pointer:coarse)').matches)context.append(fxTouch);
  else fxTouch.remove();
  gallery(false);context.hidden=false;menuKey().setAttribute('aria-expanded','true');
  context.style.left=clamp(x,6,innerWidth-context.offsetWidth-6)+'px';
  context.style.top=clamp(y,Math.min(innerHeight-context.offsetHeight-6,Math.max(6,sky.getBoundingClientRect().top)),innerHeight-context.offsetHeight-6)+'px';
  context.firstElementChild.focus({preventScroll:true});
 }
 for(const k of ['select','one','cluster','constellation','shapes']){
  const target=actions.querySelector('[data-play="'+k+'"]');
  const b=document.createElement('button');b.title=target.title;b.setAttribute('aria-label',k==='shapes'?'Shapes':target.getAttribute('aria-label'));
  b.dataset.tool=k;icon(b,k);b.title=b.getAttribute('aria-label')+' · '+b.title;
  b.onclick=()=>{
   dismissMenu();
   if(k==='shapes'&&!body.classList.contains('living-preview')){arm('constellation');$('clickConstellation').click();return}
   target.click()
  };context.append(b);
 }
 const morphSource=document.querySelector('[data-quick="morph"]');
 morphSource.textContent='';icon(morphSource,'morph');
 const fieldMorph=button('morph','Field Morph',()=>morphSource.click());
 fieldMorph.title='Field Morph · Proximity grain (Alt+G)';
 const spawnHere=document.createElement('button');spawnHere.setAttribute('aria-label','Spawn');icon(spawnHere,'spawn');spawnHere.title='Spawn · Arm current placement tool (B)';
 spawnHere.onclick=()=>{dismissMenu();arm(state.spawnMode);syncTools()};context.prepend(spawnHere);
 const menuMorph=fieldMorph.cloneNode(true);menuMorph.removeAttribute('data-living-action');menuMorph.textContent='';icon(menuMorph,'morph');
 menuMorph.onclick=()=>{dismissMenu();fieldMorph.click()};context.append(menuMorph);
 // The edge is observed, never covered by an invisible hit target.
 glyphs.effects='<path d="M3 7h4m4 0h10M3 17h10m4 0h4M7 4h4v6H7zM13 14h4v6h-4z"/>';
 function fxTrigger(id,parent){
  const b=document.createElement('button');b.type='button';b.id=id;b.title='FX · Studio effects';
  b.setAttribute('aria-label','Studio effects');b.setAttribute('aria-controls',inspector.id);
  b.setAttribute('aria-expanded','false');icon(b,'effects');parent.append(b);
  b.onclick=()=>{
   dismissMenu();
   fxEdge.classList.toggle('mouseEntry',b===fxEdge);
   if(open==='edgeFX'){closeInspector();return}
   edgeAuto=false;
   previousFX=open&&detail!=='Grain field'?[open,pinned,detail,content.scrollTop]:null;
   choose('edgeFX',true,'Sound & routing');
   inspector.querySelector('#inspectClose').focus({preventScroll:true});
  };
  return b;
 }
 function isEdge(key){return key==='edgeFX'||key==='edgeTone'}
 let previousFX=null,edgeTimer=0,edgeY=0,edgeAuto=false,edgeDrag=false,edgeClose=0,edgeFade=0,edgePending=null,edgeAnimation=null;
 const fxEdge=fxTrigger('fxEdge',body),fxTouch=fxTrigger('fxTouch',document.createDocumentFragment());
 function closeInspector(immediate=false){
  if(isEdge(open)&&!immediate){cancelClose();animateEdge(false);return;}
  if(!isEdge(open)){const b=buttons.get(open);choose(null);b?.focus();return}
  const prior=previousFX;
  cancelClose();edgeAuto=false;edgeDrag=false;
  choose(prior?.[0]||null,prior?.[1],prior?.[2]);
  if(prior)content.scrollTop=prior[3];
  if(fxEdge.classList.contains('revealed')&&!edgeAuto)fxEdge.focus({preventScroll:true});
 }
 function leaveEdge(){
  clearTimeout(edgeTimer);edgeTimer=0;edgePending=null;fxEdge.classList.remove('revealed');
 }
 function canReveal(){
  return previewReady()&&body.classList.contains('living-preview')&&!body.classList.contains('panels-muted')&&
   !document.querySelector('dialog[open],.session-dialog:not([hidden]),.shortcut-help-overlay:not([hidden]),.guide148-tip:not([hidden])');
 }
 function cancelClose(){clearTimeout(edgeClose);edgeClose=0;if(edgeFade){edgeFade=0;animateEdge(true);}}
 function animateEdge(show){
  const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;
  const opacity=edgeAnimation?getComputedStyle(inspector).opacity:(show?'0':'1');
  const filter=edgeAnimation?getComputedStyle(inspector).filter:(show?'blur(7px)':'blur(0px)');
  if(edgeAnimation){edgeAnimation.onfinish=null;edgeAnimation.cancel();edgeAnimation=null;}
  if(reduced){if(!show)closeInspector(true);return;}
  edgeFade=show?0:1;
  const animation=inspector.animate([{opacity,filter},{opacity:show?1:0,filter:show?'blur(0px)':'blur(7px)'}],{duration:280,easing:'ease-in-out',fill:'both'});
  edgeAnimation=animation;
  animation.onfinish=()=>{if(edgeAnimation!==animation)return;edgeAnimation=null;edgeFade=0;if(!show)closeInspector(true);animation.cancel();};
 }
 function scheduleClose(){if(edgeClose||edgeFade||!edgeAuto||!isEdge(open)||edgeDrag)return;edgeClose=setTimeout(()=>{edgeClose=0;if(!edgeAuto||!isEdge(open)||edgeDrag)return;animateEdge(false)},650);}
 window.addEventListener('pointermove',e=>{
  if(e.pointerType==='touch')return;
  const wheel=document.querySelector('.gravity-wheel').getBoundingClientRect();
  const field=sky.getBoundingClientRect();
  const within=e.clientY>=field.top&&e.clientY<=field.bottom;
  const side=within?(e.clientX>=Math.max(wheel.right,innerWidth-24)?'edgeFX':e.clientX<=24?'edgeTone':null):null;
  if(isEdge(open)){
   if(side===open||inspector.contains(e.target)||edgeDrag)cancelClose();else scheduleClose();
   return;
  }
  if(!side||e.buttons||!canReveal()){leaveEdge();return;}
  if(edgeTimer&&edgePending===side)return;
  leaveEdge();edgePending=side;
  edgeTimer=setTimeout(()=>{edgeTimer=0;edgePending=null;if(!canReveal()||isEdge(open))return;
   previousFX=open&&detail!=='Grain field'?[open,pinned,detail,content.scrollTop]:null;
   edgeAuto=true;choose(side,true,side==='edgeFX'?'Sound & routing':'Voice & performance');
  },120);
 },{passive:true});
 inspector.addEventListener('pointerenter',cancelClose);
 inspector.addEventListener('pointerdown',()=>{if(isEdge(open)){edgeDrag=true;cancelClose()}});
 for(const event of ['pointerup','pointercancel'])window.addEventListener(event,e=>{if(!edgeDrag)return;edgeDrag=false;if(!inspector.contains(e.target))scheduleClose()});
 document.documentElement.addEventListener('pointerleave',()=>{leaveEdge();scheduleClose()});
 window.addEventListener('blur',()=>{leaveEdge();edgeDrag=false;scheduleClose()});
 document.addEventListener('living:view',()=>{leaveEdge();cancelClose();edgeAuto=false;edgeDrag=false});
 const reflectMorph=()=>{for(const b of [fieldMorph,menuMorph])b.setAttribute('aria-pressed',String(!!state.morph.enabled))};
 new MutationObserver(reflectMorph).observe(morphSource,{attributes:true,attributeFilter:['aria-pressed']});reflectMorph();
 // The launchers support a sustained touch without stealing field attack gestures.
 for(const launcher of [menuButton,studioMenu]){
  let timer,held=false;
  launcher.addEventListener('pointerdown',e=>{
   held=false;clearTimeout(timer);
   if(e.pointerType==='touch')timer=setTimeout(()=>{if(context.hidden){launcher.click();held=true}},520);
  });
  for(const type of ['pointerup','pointercancel','pointerleave','lostpointercapture'])launcher.addEventListener(type,()=>clearTimeout(timer));
  launcher.addEventListener('click',e=>{if(held&&e.detail){held=false;e.preventDefault();e.stopImmediatePropagation()}},true);
 }
 studioMenu.onclick=menuButton.onclick=()=>{const r=menuKey().getBoundingClientRect();context.hidden?menuAt(r.x-110,r.y-64):dismissMenu()};
 document.addEventListener('contextmenu',e=>{
  if(!e.target.closest?.('.morph-orb')||!state.morph.enabled||!previewReady())return;
  e.preventDefault();e.stopPropagation();menuAt(e.clientX,e.clientY);
 },true);
 sky.addEventListener('contextmenu',e=>{
  if(!previewReady())return;
  e.preventDefault();if(e.pointerType==='touch'||spawnPreview.gesture)return;
  menuAt(e.clientX,e.clientY);
 });
 window.addEventListener('pointerdown',e=>{
  if(!context.hidden&&!context.contains(e.target)&&!menuKey().contains(e.target)){
   dismissMenu();
   if(e.target===sky){e.preventDefault();e.stopImmediatePropagation();return}
  }
  if(e.target===sky&&previewReady()&&e.ctrlKey&&e.button===0){
   e.preventDefault();e.stopImmediatePropagation();menuAt(e.clientX,e.clientY);
  }
 },true);
 window.addEventListener('keydown',e=>{
  if(e.key==='Escape'&&!document.dispatchEvent(new Event('loop:cancel-holds',{cancelable:true}))){
   e.preventDefault();e.stopImmediatePropagation();return;
  }
  if(e.key!=='Escape'||e.target.closest?.('input,textarea,select,[contenteditable=true],dialog')||(!body.classList.contains('living-preview')&&context.hidden))return;
  if(!context.hidden){dismissMenu();menuKey().focus()}
  else if(!shapes.hidden){gallery(false);picker.focus()}
  else if(body.classList.contains('panels-muted'))setMuted(false);
  else if(!strip.hidden&&!document.querySelector('dialog[open],.session-dialog:not([hidden]),.shortcut-help-overlay:not([hidden]),.guide148-tip:not([hidden])')&&
    [inspector,$('livingLoopPanel')].every(p=>p.hidden||Number(strip.style.zIndex)>Number(p.style.zIndex))){
   showKeys(false);keysButton.focus({preventScroll:true})
  }
  else if(state.xyTool==='spawn'&&shapes.hidden&&!open&&strip.hidden&&!body.dataset.livingPhraseOpen&&!document.querySelector('.session-dialog:not([hidden]),.shortcut-help-overlay:not([hidden])')){
   setXYTool('select');syncTools();
  }else return;
  e.preventDefault();e.stopImmediatePropagation();
 },true);
 window.addEventListener('resize',dismissMenu);
 document.addEventListener('living:view',dismissMenu);
 const tip=document.createElement('div');tip.id='toolHint';tip.hidden=true;tip.setAttribute('role','tooltip');body.append(tip);
 let hold;
 function untip(){clearTimeout(hold);tip.hidden=true}
 function describe(e){
  const b=e.target.closest?.('#playTools button,#livingNav button,#fieldKeysLaunch,#fieldContext button,#loopMonitor button');
  if(!b)return;
  untip();
  const id=b.dataset.play||b.dataset.livingAction;
  const action=id==='release'&&b.dataset.livingAction?'releaseAll':id;
  const shortcut=window.__constilQuickShortcut?.(action);
  const title=(b.title||b.getAttribute('aria-label')||b.textContent).replace(/ ?\((Space|Alt\+R|V|R|M)\)/,'');
  hold=setTimeout(()=>{
   tip.textContent=title+(shortcut?' ('+shortcut+')':'');tip.hidden=false;
   const r=b.getBoundingClientRect();
   const side=id==='toggle'&&r.right+tip.offsetWidth+12<=innerWidth;
   tip.style.left=clamp(side?r.right+6:r.left+r.width/2-tip.offsetWidth/2,4,innerWidth-tip.offsetWidth-4)+'px';
   tip.style.top=clamp(side?r.top+(r.height-tip.offsetHeight)/2:r.top>tip.offsetHeight+12?r.top-tip.offsetHeight-7:r.bottom+7,4,innerHeight-tip.offsetHeight-4)+'px';
  },e.type==='focusin'?150:430);
 }
 document.addEventListener('pointerover',e=>{if(e.pointerType==='mouse')describe(e)});
 document.addEventListener('pointerdown',e=>{untip();if(e.pointerType==='touch')describe(e)},true);
 document.addEventListener('focusin',e=>{if(e.target.matches(':focus-visible'))describe(e)});
 for(const name of ['pointerout','pointerup','pointercancel','focusout','keydown'])document.addEventListener(name,untip,true);

 let grab=null;
 function moveTools(x,y){
  const field=sky.getBoundingClientRect(),r=tools.getBoundingClientRect();
  tools.style.left=clamp(x,10,Math.max(10,innerWidth-r.width-10))+'px';
  tools.style.top=clamp(y,field.top+4,Math.max(field.top+4,field.bottom-r.height-4))+'px';
  tools.style.bottom='auto';
 }
 function fitTools(){gallery(false);if(tools.style.top&&tools.offsetWidth){const r=tools.getBoundingClientRect();moveTools(r.x,r.y)}}
 grip.onpointerdown=e=>{
  if(e.button!==0)return;
  const r=tools.getBoundingClientRect();grab={id:e.pointerId,x:e.clientX-r.left,y:e.clientY-r.top};
  grip.setPointerCapture(e.pointerId);gallery(false);
 };
 grip.onpointermove=e=>{if(grab?.id===e.pointerId)moveTools(e.clientX-grab.x,e.clientY-grab.y)};
 grip.onlostpointercapture=()=>{grab=null};
 grip.ondblclick=()=>tools.removeAttribute('style');
 grip.onclick=e=>{if(!e.detail)tools.removeAttribute('style')};
 grip.onkeydown=e=>{
  if(!e.key.startsWith('Arrow'))return;
  e.preventDefault();e.stopPropagation();const r=tools.getBoundingClientRect();
  moveTools(r.x+16*((e.key==='ArrowRight')-(e.key==='ArrowLeft')),r.y+16*((e.key==='ArrowDown')-(e.key==='ArrowUp')));
 };
 fold.onclick=()=>{
  tools.removeAttribute('data-auto-fold');
  actions.hidden=!actions.hidden;fold.textContent=actions.hidden?'Tools +':'−';
  fold.setAttribute('aria-label',actions.hidden?'Expand toolbar':'Collapse toolbar');
  fold.setAttribute('aria-expanded',String(!actions.hidden));fitTools();
 };
 window.addEventListener('resize',fitTools);
 if(typeof ResizeObserver!=='undefined')new ResizeObserver(()=>{
  if(tools.offsetWidth&&tools.style.top){const r=tools.getBoundingClientRect();moveTools(r.x,r.y)}
 }).observe(tools);
 document.addEventListener('living:view',fitTools);
 // Lend the real keyboard to the field. Closing the strip never stops a sequence.
 const piano=document.querySelector('.keys [data-key]').parentElement;
 for(const [key,x] of Object.entries({w:8,e:20,t:44,y:56,u:68}))piano.querySelector('[data-key="'+key+'"]').style.setProperty('--offset',x+'%');
 const pianoHome=document.createComment('Studio keys');piano.before(pianoHome);
 const strip=document.createElement('section');strip.id='fieldKeys';strip.hidden=true;
 strip.innerHTML='<div><button data-mode="chord">Chords</button><button data-mode="single">Notes</button><button data-mode="adsr">ADSR</button><button title="Capture current voice positions as the Shape reference" id="typeKeys">Capture</button><button aria-label="Close keyboard">×</button></div>';
 body.append(strip);
 const keysButton=document.createElement('button');keysButton.dataset.play='keys';keysButton.id='fieldKeysLaunch';
 keysButton.title='Show or hide keyboard';keysButton.setAttribute('aria-label','Keyboard');
 keysButton.onclick=()=>{gallery(false);showKeys(strip.hidden)};actions.append(keysButton);
 keysButton.innerHTML='<svg width="32" height="20" viewBox="0 0 32 20" aria-hidden="true"><rect x="1" y="1" width="30" height="18" rx="2" fill="currentColor"/><path stroke="#102328" d="M7 1v18M13 1v18M19 1v18M25 1v18"/><path stroke="#102328" stroke-width="3.5" d="M7 1v11M13 1v11M25 1v11"/></svg>';
 const keysFold=document.createElement('button');
 keysFold.id='foldKeys';keysFold.title='Collapse keyboard';keysFold.textContent='−';
 strip.firstChild.lastChild.before(keysFold);
 function collapse(on){
  strip.classList.toggle('folded',on);keysFold.textContent=on?'+':'−';
  keysFold.title=on?'Expand keyboard':'Collapse keyboard';keysFold.setAttribute('aria-expanded',String(!on));
 }
 collapse(false);keysFold.onclick=()=>collapse(!strip.classList.contains('folded'));
 document.addEventListener('keys:perform',()=>{if(strip.hidden)showKeys(true);if(strip.classList.contains('folded'))collapse(false)});
 const shortcut=document.querySelector('.xy-performance-bar [data-quick="keys"]');
 shortcut?.addEventListener('click',e=>{
  if(body.classList.contains('living-preview'))return;
  e.stopImmediatePropagation();showKeys(strip.hidden);
 },true);
 const result=document.createElement('output');result.id='keyResult';result.title='Current chord';result.hidden=true;
 strip.firstChild.prepend(result);
 const scope=document.createElement('button');scope.title='Keyboard scope · All voices or selection';
 scope.onclick=()=>{changeKeyboardScope(state.keyboard.scope==='all'?'selected':'all');reflectKeys()};
 $('typeKeys').before(scope);
 const behaviour=document.createElement('button');behaviour.title='Switch between Shape Drift and Smart chords';
 $('typeKeys').before(behaviour);
 behaviour.onclick=()=>{const el=$('harmonicMode');el.value=el.value==='shape'?'smart':'shape';el.dispatchEvent(new Event('change',{bubbles:true}));reflectKeys()};

 keysButton.setAttribute('aria-controls',strip.id);
 function alignKeys(){
  if(!body.classList.contains('living-preview')||strip.hidden||strip.style.getPropertyPriority("top"))return;
  const r=keysButton.getBoundingClientRect();
  strip.style.right=(innerWidth-r.right)+'px';
  strip.style.top=Math.max(4,r.top-strip.offsetHeight-6)+'px';
 }
 const envelope=$('adsrSculpture'),origin=document.createComment('ADSR editor home');
 envelope.before(origin);
 let envelopeOpen=true;
 const melody=document.createElement('label');
 melody.id='melodyLevel';
 melody.innerHTML='Melody <input type="range" min="-24" max="6" step="1" value="0" aria-label="ADSR melody level in decibels"><output>0 dB</output><button type="button" title="Reset melody to 0 dB" aria-label="Reset melody level">↺</button>';
 const trim=melody.querySelector('input');
 trim.oninput=()=>{melodyGain=10**(Number(trim.value)/20);melody.querySelector('output').value=(+trim.value>0?'+':'')+trim.value+' dB'};
 melody.querySelector('button').onclick=()=>{trim.value=0;trim.oninput()};
 envelope.append(melody);
 function attachEnvelope(){
  const show=envelopeOpen&&!strip.hidden&&state.keyboard.inputMode==='adsr';
  const trigger=strip.querySelector('[data-mode=adsr]');
  trigger.setAttribute('aria-expanded',String(show));trigger.setAttribute('aria-controls',envelope.id);
  trigger.title=show?'Hide envelope · Keep playing ADSR':'Play ADSR and edit envelope';
  const attached=envelope.parentNode===strip;
  if(show===attached)return;
  envelope.getAnimations().filter(a=>a.id==='fieldEnvelope').forEach(a=>a.cancel());
  if(show){
   strip.insertBefore(envelope,piano);
   if(!matchMedia('(prefers-reduced-motion: reduce)').matches){
    const a=envelope.animate([{opacity:0},{opacity:1}],{duration:180,easing:'ease-out'});a.id='fieldEnvelope';
   }
  }else origin.after(envelope);
  document.dispatchEvent(new Event('fieldkeys:layout'));
 }
 function reflectKeys(){
  attachEnvelope();
  scope.textContent=state.keyboard.scope==='all'?'All':'Selected';
  scope.setAttribute('aria-pressed',String(state.keyboard.scope==='selected'));
  keysButton.setAttribute('aria-pressed',String(state.keyboard.enabled));
  behaviour.textContent=state.keyboard.mode==='shape'?'Shape':'Smart';
  for(const b of strip.querySelectorAll('[data-mode]'))b.setAttribute('aria-pressed',String(b.dataset.mode===state.keyboard.inputMode));
  const k=state.keyboard;
  behaviour.setAttribute('aria-pressed',String(k.mode==='smart'));
  behaviour.title=k.mode==='shape'?'Shape transposes captured intervals. Switch to Smart for scale chords.':'Smart maps keys to chords. Switch to Shape for captured intervals.';
  $('typeKeys').hidden=behaviour.hidden=k.inputMode!=='chord';
  $('typeKeys').hidden||=k.mode!=='shape';
  const display=$('keyResult');
  display.textContent=k.active&&k.playedChord?chordSymbol(k.playedChord.root,k.playedChord.quality):'';
  display.hidden=!display.textContent;
  updateKeyCaptions();
 }
 function showKeys(on,restoring=false){
  shortcut?.setAttribute('aria-expanded',String(on&&!body.classList.contains('living-preview')));
  if(!restoring){if(on&&body.classList.contains('panels-muted'))setMuted(false);collapse(false)}
  strip.hidden=!on;body.classList.toggle('piano-open',on);keysButton.setAttribute('aria-expanded',String(on));
  if(on){strip.append(piano);reflectKeys();alignKeys()}
  else if(strip.contains(piano)){pianoHome.after(piano);attachEnvelope()}
 }
 strip.querySelectorAll('[data-mode]').forEach(b=>b.onclick=()=>{
  if(b.dataset.mode==='adsr'&&state.keyboard.inputMode==='adsr'){envelopeOpen=!envelopeOpen;attachEnvelope();return}
  envelopeOpen=true;setInputMode(b.dataset.mode);reflectKeys()
 });
 $('typeKeys').onclick=()=>{captureShape(true);updateKeyboardStatus()};
 strip.querySelector('[aria-label="Close keyboard"]').onclick=()=>showKeys(false);
 document.addEventListener('keydown',e=>{if(e.key==='Escape'&&!e.target.closest?.('[data-seconds]')&&!strip.hidden&&(!open||Number(strip.style.zIndex)>Number(inspector.style.zIndex))){showKeys(false);(body.classList.contains('living-preview')?keysButton:shortcut)?.focus({preventScroll:true});e.stopPropagation()}},true);
 const keyboardLayouts=new Map();
 let workspace=body.classList.contains('living-preview');
 document.addEventListener('living:view',()=>{
  const next=body.classList.contains('living-preview');if(workspace===next)return;
  keyboardLayouts.set(workspace,{open:!strip.hidden,folded:strip.classList.contains('folded')});
  workspace=next;const layout=keyboardLayouts.get(next);
  collapse(!!layout?.folded);showKeys(!!layout?.open,true);
 });
 document.addEventListener('living:phrase-open',()=>gallery(false));
 document.addEventListener('keys:sync',reflectKeys);reflectKeys();
 new MutationObserver(alignKeys).observe(tools,{attributes:true,attributeFilter:['style']});
 window.addEventListener('resize',alignKeys);

 // One suggestion at a time, based only on what the player has actually tried.
 const seen=new Set(),hints=['select','shapes','keys','harmony','cluster','freeze','release','sound','loops'];
 let placed=false,beforePlacement=0,suggestion=null,timer;
 const targetsForHint=k=>k==='keys'?keysButton:k==='gravity'?document.querySelector('.gravity-wheel'):k==='loops'?$('directLoops'):actions.querySelector('[data-play="'+k+'"]')||buttons.get(k);
 function hint(){
  clearTimeout(timer);suggestion?.classList.remove('discover');
  if(!placed||!body.classList.contains('living-preview')||open||!strip.hidden||!shapes.hidden||body.dataset.livingPhraseOpen||actions.hidden)return;
  const next=hints.find(k=>!seen.has(k)&&!seen.has('hint-'+k)&&(k!=='loops'||seen.has('sound')&&seen.has('keys')));
  if(!next||next==='loops'&&seen.size<8)return;
  suggestion=targetsForHint(next);if(!suggestion)return;
  seen.add('hint-'+next);suggestion.classList.add('discover');
  timer=setTimeout(()=>suggestion.classList.remove('discover'),3200);
 }
 document.addEventListener('pointerdown',e=>{
  if(!body.classList.contains('living-preview'))return;
  const k=hints.find(k=>targetsForHint(k)?.contains(e.target));
  if(e.target.closest('#fieldKeysLaunch'))seen.add('keys');
  if(k){seen.add(k);suggestion?.classList.remove('discover')}
 },true);
 sky.addEventListener('pointerdown',()=>{beforePlacement=state.nextId});
 sky.addEventListener('pointerup',()=>requestAnimationFrame(()=>{
  if(state.nextId!==beforePlacement){placed=true;seen.add(state.spawnMode)}
  if(placed&&state.nextId!==beforePlacement)hint();
 }));
 // Keyboard/switch access enters existing controls, rather than duplicating them.
 function drawerControls(key){
  const found=new Set();
  for(const root of [content]){
   for(const el of root.querySelectorAll('button,input,select,textarea,a[href],[tabindex]')){
    if(el.tabIndex<0||el.matches(':disabled')||el.closest('[hidden],[inert],[aria-hidden="true"]'))continue;
    const rect=el.getBoundingClientRect(),style=getComputedStyle(el);
    if(!rect.width||!rect.height||style.visibility!=='visible'||style.display==='none')continue;
    if(rect.bottom<=0||rect.right<=0||rect.top>=innerHeight||rect.left>=innerWidth)continue;
    found.add(el);
   }
  }
  return [...found];
 }
 function enterDrawer(key){
  choose(key,true);
  // Layout is read after the CSS reveal. No timer or synthetic click/spawn.
  const next=drawerControls(key)[0];
  if(next)next.focus({preventScroll:true});
  return !!next;
 }
 for(const [key,label] of [['create','Create'],['harmony','Harmony'],['motion','Motion'],['sound','Sound'],['perform','Perform']]){
  const b=button(key,label,e=>{if(open===key)choose(null);else if(e.detail===0)enterDrawer(key);else choose(key,true)});
  b.setAttribute('aria-expanded','false');
  b.setAttribute('aria-keyshortcuts','ArrowDown');
  const hints={create:'Oscillators, spread and attack',harmony:'Chords and sequencer',motion:'Gravity, movement and release',sound:'Effects, filters and input',perform:'Looper, recording and keyboard'};
  b.title=label+' · '+hints[key]+' · Click to pin · Esc to close';
  b.setAttribute('aria-controls',inspector.id);
  b.addEventListener('keydown',e=>{if(e.key==='ArrowDown'&&!e.altKey&&!e.ctrlKey&&!e.metaKey&&!e.shiftKey){e.preventDefault();e.stopPropagation();enterDrawer(key);}});

 }
 const releaseSource=document.querySelector('.xy-performance-bar [data-quick="all"]');
 const projectSource=document.getElementById('sessionOpen');
 const transport=button('sequence','Play sequence',()=>{
  const k=state.keyboard;
  if(k.playing)stopSequence();
  else if(k.sequence.length)toggleSequence();
  else {if(open!=='harmony')choose('harmony',true);inspector.querySelector('.inspectTabs button:last-child')?.click()}
 });
 const refreshTransport=()=>{
  const k=state.keyboard;
  const title=k.playing?'Stop sequence':k.sequence.length?'Play sequence':'Open Harmony to add steps';
  transport.title=title;transport.setAttribute('aria-label',title);
  transport.setAttribute('aria-pressed',String(k.playing));
  transport.dataset.running=String(k.playing&&!k.paused&&!state.freeze);
 };
 document.addEventListener('keys:sync',refreshTransport);refreshTransport();
 const eye=button('panels','Hide panels',()=>setMuted(!body.classList.contains('panels-muted')));
 function setMuted(on){
  body.classList.toggle('panels-muted',on);
  eye.title=on?'Show panels':'Hide panels';
  eye.setAttribute('aria-label',eye.title);
  eye.setAttribute('aria-pressed',String(on));
  untip();
 }
 setMuted(false);
 document.addEventListener('living:view',()=>setMuted(false));
 document.addEventListener('click',e=>{
  if(body.classList.contains('panels-muted')&&e.target.closest?.('#livingNav button:not([data-living-action=panels]),#fieldKeysLaunch,#orbitHarmony'))setMuted(false);
 },true);
 const releaseButton=button('release','Release all',()=>releaseSource?.click());
 releaseButton.title='Release all voices (Alt+R)';const projectButton=button('project','Project',()=>{document.dispatchEvent(new Event('living:phrase-dismiss'));choose(null);projectSource?.click()});
 document.addEventListener('living:phrase-open',()=>{if(body.classList.contains('living-preview'))choose(null)});
 const projectNote=document.createElement('small');projectNote.hidden=true;projectButton.append(projectNote);
 function mirrorEssential(){
  const status=projectSource?.dataset.status||'';
  const warning=status.startsWith('Autosave unavailable');
  projectButton.classList.toggle('living-recovery',!!warning);
  projectNote.hidden=!warning;projectNote.textContent=warning?'Save needed':'';
  projectButton.title=status||'Save or open project';
  projectButton.setAttribute('aria-label',status?'Project · '+status:'Save or open project');
  releaseButton.classList.toggle('living-release-guide',!!releaseSource?.classList.contains('release-pulse147'));
 }
 const essentialObserver=new MutationObserver(mirrorEssential);
 if(projectSource)essentialObserver.observe(projectSource,{attributes:true,attributeFilter:['class','data-status']});
 if(releaseSource)essentialObserver.observe(releaseSource,{attributes:true,attributeFilter:['class']});
 mirrorEssential();
 button('toggle','Studio',()=>mode(!body.classList.contains('living-preview')));
 let navigating=false;
 window.addEventListener('pointerdown',()=>{navigating=false},true);
 window.addEventListener('keydown',e=>{
  if(e.key==='Escape')navigating=false;
  if(e.key!=='Tab'||e.ctrlKey||e.altKey||e.metaKey||e.isComposing||e.defaultPrevented||!previewReady())return;
  if(e.shiftKey){navigating=true;return}
  if(navigating||e.target.isContentEditable||e.target.closest?.('input,textarea,select,[role=spinbutton],[role=textbox],[role=dialog],[data-seconds]'))return;
  if([...document.querySelectorAll('dialog[open],[aria-modal=true],.guide148-tip,#confirmErase,#replaceProgression')].some(n=>n.getClientRects().length))return;
  e.preventDefault();e.stopImmediatePropagation();
  if(!e.repeat)buttons.get('toggle').click();
 },true);
 const headerKey=button('header','−',()=>{
  const hidden=body.classList.toggle('field-expanded');fitTools();requestAnimationFrame(()=>resizeConstellation());
  headerKey.title=hidden?'Show logo':'Hide logo · Expand the field';
  headerKey.setAttribute('aria-label',headerKey.title);
  headerKey.textContent='';icon(headerKey,'header');
  headerKey.setAttribute('aria-pressed',String(hidden));
 });
 headerKey.click();
 document.addEventListener('pointerdown',e=>{
  if(open&&!pinned&&!body.classList.contains('panels-muted')&&e.target===sky){
   choose(null);e.preventDefault();e.stopImmediatePropagation();
  }
 },true);
 document.addEventListener('keydown',e=>{if(e.key==='Escape'&&!e.target.closest?.('[data-seconds]')&&open&&body.classList.contains('living-preview')&&!document.querySelector('.session-dialog:not([hidden]),.shortcut-help-overlay:not([hidden]),.guide148-tip:not([hidden])')){closeInspector();e.preventDefault();e.stopImmediatePropagation()}},true);

 // Read-only field feedback. Count allocations exactly as the allocator does.
 // Keep this helper pure so release-tail accounting can be tested independently.
 function fieldCapacity(voices,limit){
  const allocated=voices.length;
  let live=0,fading=0;
  for(const v of voices){if(v.dead)continue;if(v.releaseAt)fading++;else live++;}
  return {allocated,live,fading,limit,remaining:availableVoiceSlots()};
 }
 // Predict capacity without generating new random preview offsets or touching voices.
 function placementCapacity(mode,remaining,clusterCount,constellationCount){
  const wanted=mode==='constellation'?constellationCount:mode==='cluster'?Math.max(1,Number(clusterCount)||4):1;
  const fits=Math.min(wanted,Math.max(0,remaining));
  return {wanted,fits,fit:fits===0?'full':fits<wanted?'partial':'ready'};
 }
 const hud=document.createElement('div');hud.id='livingFieldHUD';hud.setAttribute('aria-label','Playing field information');main.append(hud);
 function hudPart(cls){const el=document.createElement('span');el.className=cls;hud.append(el);return el;}
 const hy=hudPart('living-y'),hx=hudPart('living-x'),hc=hudPart('living-count'),hm=hudPart('living-mode'),hs=hudPart('living-status');
 hs.setAttribute('role','status');hs.hidden=true;
 function write(el,value){if(el.textContent!==value)el.textContent=value;}
 const sx=document.createElement('span'),sy=document.createElement('span');
 sx.className='studio-axis axisX';sy.className='studio-axis axisY';
 sky.parentElement.append(sx,sy);
 hx.classList.add('axisX');hy.classList.add('axisY');
 const xNames={pan:'PAN',filter:'PAN + FILTER',width:'PAN + PULSE WIDTH',level:'PAN + LEVEL',shimmer:'PAN + SHIMMER',grain:'PAN + GRAIN'};
 const yNames={pitch:'PITCH',filter:'PITCH + FILTER',level:'PITCH + LEVEL',shimmer:'PITCH + SHIMMER',grain:'PITCH + GRAIN'};
 let lastStatus=document.getElementById('status')?.textContent||'',statusAt=0;
 function syncField(){
  if(document.hidden||!body.classList.contains('constil-started'))return;
  for(const el of [sx,hx])write(el,xNames[state.xMapping]||'PAN');
  for(const el of [sy,hy])write(el,yNames[state.yMapping]||'PITCH');
  const c=fieldCapacity(state.voices,activeVoiceLimit());
  const near=c.remaining<=Math.max(3,Math.floor(c.limit/8));
  tools.classList.toggle('low-capacity',near);
  for(const el of [hc,$('voiceCount')]){
   const tag=[c.live,c.allocated,c.limit,c.remaining].join('/');
   if(el.dataset.capacity===tag)continue;
   el.dataset.capacity=tag;el.dataset.near=String(near);
   el.style.setProperty('--sounding',Math.min(100,c.live*100/c.limit)+'%');
   el.style.setProperty('--allocated',Math.min(100,c.allocated*100/c.limit)+'%');
   el.title=c.live+' active · '+c.fading+' fading · '+c.remaining+' available';
  }
  for(const [key,value] of Object.entries(c))if(hud.dataset[key]!==String(value))hud.dataset[key]=String(value);
  write(hc,c.live+'/'+c.limit);
  if(hc.getAttribute('aria-label')!==hc.title)hc.setAttribute('aria-label',hc.title);
  hc.dataset.full=String(c.remaining===0);
  hc.setAttribute('aria-label',c.live+' live, '+c.fading+' fading, '+c.allocated+' allocated of '+c.limit+' voices');
  syncTools();

  const tool=state.xyTool;
  const shape=chosenConstellation();
  const modeName=state.spawnMode==='one'?'Solo':state.spawnMode==='cluster'?'Cluster':shape.name;
  if(tool==='spawn'){
   const next=placementCapacity(state.spawnMode,c.remaining,document.getElementById('count').value,shape.points.length);
   hm.dataset.fit=next.fit;hm.dataset.wanted=String(next.wanted);hm.dataset.fits=String(next.fits);
   write(hm,'Spawn · '+modeName+' · '+(next.fit==='ready'?next.wanted+(next.wanted===1?' voice':' voices'):next.fit==='full'?(state.selected.size?'Release selection to add more':'Select voices to release'):next.fits+'/'+next.wanted+' fit')+(spawnMix.length?' · Mix '+spawnMix.length:''));
   hm.title=next.fit==='full'?'No free slots. Release tails continue to occupy slots until they end.':next.fit==='partial'?'Only '+next.fits+' of '+next.wanted+' voices fit. The preview and placement use the available slots.':'Next placement: '+next.wanted+' voices';
  }else{
   delete hm.dataset.fit;delete hm.dataset.wanted;delete hm.dataset.fits;hm.removeAttribute('title');
   write(hm,tool==='select'?'Select · '+(state.selected.size?state.selected.size+' selected':'double-tap empty space for Solo'):tool==='delete'?'Delete · release a voice':'Spawn · '+modeName);
  }
  const message=document.getElementById('status')?.textContent||'';
  if(message!==lastStatus){lastStatus=message;statusAt=performance.now();write(hs,message);}
  hs.hidden=!message||!statusAt||performance.now()-statusAt>3400;
  if(!hs.hidden&&body.classList.contains('living-preview')){
   const r=hs.getBoundingClientRect();
   for(const el of [strip,$('voiceMiniEdit'),$('loopMonitor')]){
    if(!el||el.hidden||!el.offsetWidth||getComputedStyle(el).visibility==='hidden')continue;
    const b=el.getBoundingClientRect();
    if(r.left<b.right&&r.right>b.left&&r.top<b.bottom&&r.bottom>b.top){hs.hidden=true;break}
   }
  }
 }
 // No audio graph changes, no per-frame instrumentation, no polling in hidden tabs.
 setInterval(syncField,400);
 document.addEventListener('visibilitychange',syncField);

 // The existing tutorial requires original targets; switch to Studio before it opens.
 document.getElementById('constilTutorial')?.addEventListener('click',()=>mode(false),true);
 document.addEventListener('tour:starting',()=>{if(body.classList.contains('living-preview'))mode(false)});

 // Explicit Studio entry for comparison and original-control regression tests.
 mode(new URLSearchParams(location.search).get('view')!=='studio');
})();
