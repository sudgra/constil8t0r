
(()=>{
 const launch=document.getElementById('launchMessage'),field=document.getElementById('sky'),body=document.body;
 if(!launch||!field)return;
 body.append(launch);body.classList.add('constil-await-begin');
 const inner=launch.querySelector('.launchinner');inner.innerHTML='<button type="button" class="constil-intro-start" id="constilBegin">Click to begin</button><button type="button" id="constilTutorial">Tutorial</button><a id="motta-space-portfolio" href="https://motta-space.github.io/" target="_blank" rel="noopener noreferrer">Portfolio ↗</a><span id="audioNotice" role="status"></span>';
 const mark=document.querySelector('.brand-lockup svg.graffiti-mark');
 if(mark&&inner){const wrap=document.createElement('div');wrap.id='entryMark';wrap.setAttribute('aria-hidden','true');const clone=mark.cloneNode(true);const ids=new Map();clone.querySelectorAll('[id]').forEach(n=>{ids.set(n.id,'labintro-'+n.id);n.id='labintro-'+n.id});for(const n of [clone,...clone.querySelectorAll('*')])for(const a of [...n.attributes]){let v=a.value;for(const [old,id] of ids){v=v.replaceAll('url(#'+old+')','url(#'+id+')');if(v==='#'+old)v='#'+id}if(v!==a.value)n.setAttribute(a.name,v)}wrap.append(clone);inner.prepend(wrap);
 const line=document.createElement('span');line.id='entryLine';line.innerHTML='<span>SPATIAL HARMONIC SYNTHESIZER</span><i></i>';line.lastChild.textContent=document.title.split(' ')[1]+' BETA';wrap.after(line);
 const center=()=>{wrap.style.left='0px';const face=clone.querySelector('.tag-main-face').getBoundingClientRect(),box=inner.querySelector('#constilBegin').getBoundingClientRect();wrap.style.left='0px';
 if(face.width)wrap.style.left=(box.left+box.width/2-face.left-face.width/2)+'px'};
 new ResizeObserver(center).observe(clone);center()}
 const button=document.getElementById('constilBegin'),tutorial=document.getElementById('constilTutorial');let phase=0,tutorialRequested=false; tutorial.addEventListener('click',()=>{tutorialRequested=true;button.click();});
 const atmosphere=document.createElement('canvas');atmosphere.className='intro-atmosphere142';atmosphere.setAttribute('aria-hidden','true');launch.prepend(atmosphere);
 const ink=atmosphere.getContext('2d');let frame=0,px=0,py=0,mx=0,my=0,last=0;
 const move=e=>{const r=launch.getBoundingClientRect();if(r.width&&r.height){mx=(e.clientX-r.left)/r.width-.5;my=(e.clientY-r.top)/r.height-.5;}};
 const quiet=matchMedia('(prefers-reduced-motion: reduce)').matches;
 function optical(t){if(!atmosphere.isConnected||phase!==0)return;frame=requestAnimationFrame(optical);if(t-last<33)return;last=t;const r=atmosphere.getBoundingClientRect(),w=Math.round(r.width),h=Math.round(r.height);if(!w||!h||!ink)return;if(atmosphere.width!==w||atmosphere.height!==h){atmosphere.width=w;atmosphere.height=h;}px+=(mx-px)*.045;py+=(my-py)*.045;const time=quiet?0:t*.00016;ink.clearRect(0,0,w,h);const scale=Math.min(w,h);ink.lineWidth=.65;
 for(let j=0;j<68;j++){const v=(j-33.5)/34;ink.beginPath();for(let i=0;i<=150;i++){const u=i/150*2-1;const envelope=Math.exp(-u*u*2.4);const wave=Math.sin(u*5.2+v*3.1+time)*.10+Math.sin(u*9-v*2.4-time*.7)*.035;const x=w*.5+u*w*.47+px*scale*.11*envelope;const y=h*.5+scale*(v*.27+wave*envelope+py*.13*envelope+u*.10);if(i===0)ink.moveTo(x,y);else ink.lineTo(x,y);}ink.strokeStyle=j%11===0?'rgba(196,174,128,.34)':'rgba(169,185,191,.19)';ink.stroke();}
 }
 launch.addEventListener('pointermove',move,{passive:true});frame=requestAnimationFrame(optical);


 const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;
 const wait=(fn,ms)=>setTimeout(fn,reduced?0:ms);
 function finish(){body.classList.remove('constil-first-reveal','constil-voices-emerging');body.classList.add('constil-started');atmosphere.remove();launch.removeEventListener('pointermove',move);phase=3;if(tutorialRequested)window.__constilStartTutorial?.();}
 function reveal(){body.classList.remove('constil-await-cluster');body.classList.add('constil-first-reveal');wait(finish,900);}
 button.addEventListener('click',async e=>{
  e.preventDefault();e.stopPropagation();if(phase!==0||button.disabled)return;
  button.disabled=tutorial.disabled=true;
  if(!await startAudio()){
   button.disabled=tutorial.disabled=false;button.textContent='Retry audio';
   tutorialRequested=false;return;
  }
  phase=1;cancelAnimationFrame(frame);button.disabled=true;tutorial.disabled=true;body.classList.add('constil-button-leaving');
  wait(()=>{launch.classList.add('hidden');launch.style.setProperty('display','none','important');body.classList.replace('constil-await-begin','constil-await-cluster');body.classList.remove('constil-button-leaving');
   wait(()=>{try{setXYTool('spawn');
    body.classList.toggle('firstSky',!tutorialRequested);
    if(tutorialRequested)spawnConstellation({x:field.width*.5,y:field.height*.5});
    else{
     const pool=constellationTemplates.map((c,i)=>[i,c.points.length]).filter(([,n])=>n>=5&&n<=12);
     chooseConstellationShape(pool[Math.floor(Math.random()*pool.length)][0]);
    }}catch(err){console.error('Intro constellation',err);}finally{phase=2;requestAnimationFrame(()=>requestAnimationFrame(()=>{body.classList.add('constil-voices-emerging');wait(reveal,350);}));}},100);
  },quiet?0:680);
 });
})();
