
(()=>{
 const body=document.body, dock=document.getElementById('constilViewDock'), menu=document.getElementById('constilStyleMenu');
 let enabled=true;
 function sync(){const reveal=body.classList.contains('constil-voices-emerging')||body.classList.contains('constil-first-reveal')||body.classList.contains('constil-started');body.classList.toggle('orion163-visible',enabled&&reveal);}
 body.classList.add('orion163-ready');
 if(menu){const settings=document.createElement('div');settings.id='orion162-settings';const toggle=document.createElement('button');toggle.type='button';toggle.textContent='Atmosphere: On';toggle.setAttribute('aria-pressed','true');toggle.onclick=e=>{e.stopPropagation();enabled=!enabled;toggle.textContent='Atmosphere: '+(enabled?'On':'Off');toggle.setAttribute('aria-pressed',String(enabled));sync();};settings.append(toggle);const high=document.createElement('button');high.type='button';const syncHigh=()=>{high.textContent='Experimental 128 voices: '+(window.__experimental128?'On':'Off');high.setAttribute('aria-pressed',String(!!window.__experimental128));};high.title='Desktop only. Higher CPU load; may cause audio dropouts. Resets on reload.';high.onclick=()=>{if(!window.__experimental128&&!window.confirm('Enable experimental 128 voices? This may cause audio dropouts or high CPU load.'))return;window.__experimental128=!window.__experimental128;window.__extended76=false;syncHigh();document.dispatchEvent(new Event('living:capacity'));};document.addEventListener('living:capacity',syncHigh);syncHigh();if(supportsHighPolyphony())settings.append(high);menu.append(settings);}
 new MutationObserver(sync).observe(body,{attributes:true,attributeFilter:['class']});sync();
})();
