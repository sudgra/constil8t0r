
(()=>{
 const panel=document.getElementById('panel-harmony');
 const seq=panel?.querySelector('.studio-seq-column');
 const header=seq?.querySelector('.studio-column-title');
 if(!seq||!header)return;
 const container=document.createElement('div');container.className='studio-sequence-macros';
 container.innerHTML='<label>TRANSITION <output id="studioTransitionTimeOut">0.52 s</output><input id="studioTransitionTime" type="range" min="0" max="500" step="1" value="52" aria-label="Chord transition time seconds"></label><label>CHORD BLOOM <output id="studioChordBloomOut">52%</output><input id="studioChordBloom" type="range" min="0" max="100" step="1" value="52" aria-label="Chord bloom percentage"></label>';
 // Keep sequence macros next to the always-visible progression launcher,
 // not inside the optional chord-tools section or down the scrolling editor.
 const quickStrip=panel.querySelector('.harmony-play-strip');
 if(quickStrip) quickStrip.after(container); else header.after(container);
 const time=container.querySelector('#studioTransitionTime');
 const bloom=container.querySelector('#studioChordBloom');
 const outTime=container.querySelector('#studioTransitionTimeOut');
 const outBloom=container.querySelector('#studioChordBloomOut');
 const mainTime=document.getElementById('mainChordGlide');
 const mainBloom=document.getElementById('mainChordBloom');
 if(!mainTime||!mainBloom)return;
 const sync=()=>{
   if(document.activeElement!==time)time.value=mainTime.value;
   if(document.activeElement!==bloom)bloom.value=mainBloom.value;
   outTime.textContent=Number(mainTime.value)===0?'INSTANT':(Number(mainTime.value)/100).toFixed(2)+' s';
   outBloom.textContent=Number(mainBloom.value)===0?'OFF':mainBloom.value+'%';
 };
 time.addEventListener('input',()=>{mainTime.value=time.value;mainTime.dispatchEvent(new Event('input',{bubbles:true}));sync();});
 bloom.addEventListener('input',()=>{mainBloom.value=bloom.value;mainBloom.dispatchEvent(new Event('input',{bubbles:true}));sync();});
 for(const source of [mainTime,mainBloom,document.getElementById('keyboardGlide'),document.getElementById('keyboardBloom')])source?.addEventListener('input',sync);
 time.addEventListener('change',sync);bloom.addEventListener('change',sync);sync();
})();
