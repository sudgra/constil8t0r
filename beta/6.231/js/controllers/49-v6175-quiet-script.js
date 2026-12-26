(()=>{
const tip=document.createElement('div');tip.className='quiet175-tip';tip.setAttribute('role','tooltip');document.body.append(tip);let timer,owner;
function hide(){clearTimeout(timer);tip.classList.remove('visible');owner=null}
function attach(target,source,brief){if(!target||!source)return;source.classList.add('quiet175-source');const show=()=>{hide();owner=target;timer=setTimeout(()=>{if(owner!==target)return;tip.textContent=brief||source.textContent.trim();tip.classList.add('visible')},650)};target.addEventListener('pointerenter',show);target.addEventListener('pointerleave',hide);target.addEventListener('focusin',show);target.addEventListener('focusout',hide);target.addEventListener('pointerdown',hide);}
const by=id=>document.getElementById(id);const q=(sel)=>document.querySelector(sel);
attach(q('[data-kb-scope]')?.parentElement,by('scopeHint'),'All voices, or selected voices only. Selection takes priority for single notes.');
attach(q('[data-quick-input]')?.parentElement,by('liveInputHelp'));
attach(by('mainChordBloom'),q('.chord-bloom-hint'),'Softens chord changes with a volume and filter fade.');
attach(by('qualityButtons'),q('.panelcall'),'Apply a chord quality immediately.');
attach(by('clickConstellation'),q('.spawn-console .tiny:not(#clickModeHelp)'),'Formation stays linked until its hold ends or you edit a voice.');
for(const id of ['modeHelp','smartReadout','singleNoteHelp','mappingHelp']){const el=by(id);if(el){const prev=el.previousElementSibling;if(prev)attach(prev,el)}}
for(const el of document.querySelectorAll('p.tiny,p.panelcall,div.tiny,span.hint,.foot-tip')){if(el.classList.contains('quiet175-source')||el.id||el.closest('details,[role=dialog]'))continue;const t=el.textContent.trim();if(t.length<55||el.querySelector('input,button,select,a'))continue;if(!/^(Draw or spawn|Play notes or|Hold for Attack|Reduces voice|0% = original|Choose a progression|Waveform choice|Freeze captures|The constellation always|Thin Selection|Click waveform|Shape mode:)/.test(t))continue;const target=el.previousElementSibling||el.nextElementSibling;if(target)attach(target,el,t.split(/(?<=[.!?])\s/)[0].slice(0,155));}
window.addEventListener('blur',hide);document.addEventListener('keydown',e=>{if(e.key==='Escape')hide()});document.addEventListener('scroll',hide,true);
})();