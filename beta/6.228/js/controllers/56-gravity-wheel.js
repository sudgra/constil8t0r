
(()=>{
 const wheel=document.querySelector('.gravity-wheel'),slider=$('quickGravityAmount');
 if(!wheel||!slider)return;
 const surface=document.createElement('canvas'),pen=surface.getContext('2d');
 if(!pen)return;
 surface.setAttribute('aria-hidden','true');wheel.append(surface);wheel.classList.add('stellar');
 wheel.title='Gravity · Drag or scroll to pull pitches toward harmony · Shift for fine control · Arrow keys ±1%';
 wheel.setAttribute('aria-orientation','vertical');
 const harmony=document.createElement('button');
 harmony.id='orbitHarmony';harmony.title='Harmony · Choose chord and scale';harmony.setAttribute('aria-label','Open Harmony');
 wheel.bindNucleus(harmony);
 harmony.title='Tap for Harmony · Drag or scroll for Gravity';
 function locateNucleus(){harmony.style.top=wheel.offsetTop+h*(.89-.78*state.gravity)-22+'px'}
 // Pointer taps are dispatched once on release. Native keyboard activation has zero detail.
 harmony.onclick=e=>!e.detail&&document.querySelector(document.body.classList.contains('living-preview')?'#livingNav [data-living-action=harmony]':'[data-open-panel="Harmony"]')?.click();
 let h=0,compact=false,dirty=true,last=0,theta=0,prev=.65,impulse=0,budget=1;
 const cloud=[],wake=[],tau=2*Math.PI;
 // Interleaved spherical Fibonacci shells keep angular coverage when detail drops.
 for(let i=0;i<384;i++){
  const y=1-2*((i*149%384)+.5)/384;
  cloud.push([Math.sqrt(1-y*y),y,i*2.39996323,Math.sin(i*31.317)]);
 }
 function resize(){
  const height=wheel.clientHeight;if(!height)return;
  wheel.after(harmony);h=height;compact=h<245||innerWidth<600;
  const d=Math.min(devicePixelRatio||1,2);
  surface.width=100*d;surface.height=(h+30)*d;surface.style.width='100px';surface.style.height=h+30+'px';
  pen.setTransform(d,0,0,d,50*d,15*d);
  harmony.style.left=wheel.offsetLeft+(wheel.offsetWidth-42)/2+'px';
  locateNucleus();
  dirty=true;
 }
 new ResizeObserver(resize).observe(wheel);
 stillSky.addEventListener?.('change',()=>{dirty=true});
 document.addEventListener('living:view',()=>requestAnimationFrame(resize));
 window.addEventListener('resize',()=>requestAnimationFrame(resize));resize();
 function syncOrbit(){
  const active=document.body.classList.contains('living-preview')?document.body.dataset.livingOpen==='harmony':document.querySelector('[data-open-panel="Harmony"]')?.getAttribute('aria-pressed')==='true';
  harmony.setAttribute('aria-expanded',String(active));harmony.setAttribute('aria-label',active?'Close Harmony':'Open Harmony');
 }
 const links=new MutationObserver(syncOrbit);
 links.observe(document.body,{attributes:true,attributeFilter:['data-living-open','class']});
 const dock=document.querySelector('[data-open-panel="Harmony"]');
 if(dock)links.observe(dock,{attributes:true,attributeFilter:['aria-pressed']});
 syncOrbit();
 const center=g=>h*(.89-.78*g);
 let crest=null,lastInput=0,lastG=Number(slider.value)/100;
 slider.addEventListener('input',()=>{
  const now=performance.now(),g=Number(slider.value)/100,dy=center(g)-center(lastG);
  const velocity=clamp(dy/Math.max(10,now-lastInput),-2,2);
  lastG=g;lastInput=now;dirty=true;
  if(stillSky.matches||!dy||!h)return;
  const speed=Math.abs(velocity);
  if(g===1&&dy<0)crest={at:now,force:.16+.54*Math.min(1,speed)};
  impulse=Math.min(1,impulse+speed*.6);
  for(let i=0;i<Math.min(26,3+Math.abs(dy));i++){
   const life=.22+speed*.22+Math.random()*.1;
   wake.push({x:(Math.random()-.5)*17,y:center(g)-dy*Math.random(),vx:(Math.random()-.5)*(10+speed*40),vy:-velocity*(22+Math.random()*90),life,max:life});
  }
  if(wake.length>130)wake.splice(0,wake.length-130);
 });
 function render(t){
  if(document.hidden||!h)return;
  const g=state.gravity,still=stillSky.matches;
  if(!dirty&&g===prev&&(still||t-last<(compact?48:32)))return;
  const dt=clamp((t-last)/1000,0,.07),start=performance.now();
  if(g!==prev){locateNucleus();wheel.setAttribute('aria-valuenow',String(Math.round(g*100)));wheel.querySelector('output').textContent=Math.round(g*100)+'%'}
  prev=g;lastG=g;last=t;dirty=false;
  if(!still)theta+=dt*(.24+g*.84);
  const y=center(g),R=(compact?15:20)*(1.13-.23*g),c=pen;
  c.clearRect(-50,-15,100,h+30);
  c.fillStyle='#92c6bd';c.globalAlpha=.5;
  for(let j=0;j<=20;j++){const w=j%5?2:6;c.fillRect(25-w,center(j/20),w,1)}
  if(!compact){c.font='9px monospace';c.textAlign='center';c.fillText('GRAVITY',0,4)}
  c.globalAlpha=1;
  if(still){wake.length=0;impulse=0}
  for(let i=wake.length-1;i>=0;i--){
   const q=wake[i];q.life-=dt;if(q.life<=0){wake.splice(i,1);continue}
   q.vx+=Math.sin(theta*12+q.y*.1)*dt*55;q.x+=q.vx*dt;q.y+=q.vy*dt;q.vy*=Math.exp(-2*dt);
   c.globalAlpha=q.life/q.max*.88;c.fillStyle=i%4?'#96efdc':'#83afff';c.fillRect(q.x,q.y,1.3,1.8);
  }
  stellarTime+=dt*impulse*2.7;
  impulse*=Math.exp(-dt*3);
  c.save();c.translate(0,y);c.globalAlpha=1;c.globalCompositeOperation='lighter';
  const fog=c.createRadialGradient(-3,-3,1,0,0,R*2.25);
  fog.addColorStop(0,'rgba(61,188,171,'+(.18+.28*g)+')');fog.addColorStop(.46,'rgba(15,100,124,'+(.14+.24*g)+')');fog.addColorStop(1,'rgba(8,51,92,0)');
  c.fillStyle=fog;c.fillRect(-48,-48,96,96);
  const count=Math.floor((compact?200:370)*(.55+.45*g)*budget);
  const tilt=.5+.24*Math.cos(theta*.7),sn=Math.sin(tilt),cs=Math.cos(tilt);
  for(let i=0;i<count;i++){
   const [r,b,a,f]=cloud[i],u=a+theta*(1+.14*b),z=r*Math.sin(u),depth=z*cs+b*sn;
   const pulse=Math.sin(5*u+b*9-theta*3);
   const radius=R*(.91+f*(.29-.22*g)+pulse*(.035+impulse*.09)+(i%9===0?.27:0)) / (1.14-depth*.23);
   const x=r*Math.cos(u)*radius,v=(b*cs-z*sn)*radius;
   const size=(.82+.45*depth)*(compact?.94:1.15);
   c.fillStyle=i%15===0?'#ceab82':depth<0?'#558dc9':'#8de6ca';c.globalAlpha=.46+depth*.29+.12*g;
   c.fillRect(x,v,size,size);
  }
  c.lineWidth=.55;
  for(let i=0;i<6;i++){
   c.beginPath();c.strokeStyle=i%2?'#8bffdf':'#8fbaff';c.globalAlpha=.22+g*.21;
   for(let j=0;j<=48;j++){
    const a=tau*j/48,b=i*1.04+theta*.57,rr=R*(.98+.09*Math.sin(3*a+theta+i)+.06*Math.cos(7*a-theta*2));
    const x=Math.cos(a)*rr,z=Math.sin(a)*rr*Math.sin(b);
    c.lineTo(x*cs-z*sn,z*cs+x*sn);
   }c.stroke();
  }
  c.restore();c.globalAlpha=1;
  budget=clamp(budget+(performance.now()-start>2?-.1:.012),.45,1);
 }
 window.paintNucleus=(t,w,height)=>{
  render(t);
  if(crest){
   const u=clamp((t-crest.at)/950,0,1);
   if(u===1||stillSky.matches)crest=null;
   else{
    const r=wheel.getBoundingClientRect(),f=document.getElementById('sky').getBoundingClientRect();
    cx.save();cx.strokeStyle='#95e8df';cx.globalAlpha=crest.force*(1-u)**2;
    cx.beginPath();cx.arc((r.left+r.width/2-f.left)*w/f.width,(r.top+center(1)-f.top)*height/f.height,20+(1-(1-u)**2)*w*(.16+.42*crest.force),0,tau);cx.stroke();cx.restore();
   }
  }
  if(impulse<.02||stillSky.matches||!wheel.classList.contains('stellar'))return;
  cx.save();cx.strokeStyle='#7edcc9';cx.lineWidth=1;
  // Indicate the pitch component of gravity, never a horizontal pull to the control.
  if(!state.freeze){
   let count=0;
   for(const v of state.voices){
    if(v.dead||v.releaseAt||v.transition||v.constellationLinked||v.liveAdsr||v.singleNoteKey)continue;
    const free=v.pitchMode==='free';
    if(!free&&v.pitchMode!=='shape-drift')continue;
    const pull=clamp(state.gravity*(v.localGravity??1),0,1);
    const anchor=free?v.base+(v.target-v.base)*pull:v.base;
    const x=panX(v.pan),y=midiY(v.midi),dest=midiY(anchor);
    if(!Number.isFinite(dest)||Math.abs(y-dest)<2)continue;
    cx.globalAlpha=.48*impulse*pull;
    cx.beginPath();cx.moveTo(x,y);cx.lineTo(x,dest);cx.moveTo(x-3,dest);cx.lineTo(x+3,dest);cx.stroke();
    if(++count===24)break;
   }
  }
  for(let j=0;j<3;j++){
   cx.globalAlpha=impulse*(.2-j*.045);
   cx.beginPath();cx.ellipse(w-36,height/2+(center(prev)-h/2),40+(1-impulse)*w*.36+j*26,45+j*13,0,0,tau);cx.stroke();
  }
  cx.restore();
 };
})();
