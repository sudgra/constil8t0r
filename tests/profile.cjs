// Run separately to avoid contention with regression tests. Start npm run dev first.
const {firefox,chromium}=require('playwright');
const {execFileSync}=require('node:child_process');
const os=require('node:os');
function usage(){
 const rows=execFileSync('ps',['-axo','pid=,ppid=,%cpu=,rss='],{encoding:'utf8'}).trim().split('\n').map(l=>l.trim().split(/\s+/).map(Number));
 const children=new Set([process.pid]);
 let size;
 do{size=children.size;for(const [pid,parent] of rows)if(children.has(parent))children.add(pid)}while(size!==children.size);
 let cpu=0,rss=0;
 for(const [pid,,pct,kb] of rows)if(children.has(pid)&&pid!==process.pid){cpu+=pct;rss+=kb}
 return {cpu:Math.round(cpu),rssMiB:Math.round(rss/1024)};
}
(async()=>{
 for(const engine of [firefox,chromium]){
  const browser=await engine.launch();
  try{
   console.log(os.platform(),os.arch(),engine.name(),browser.version());
   const page=await browser.newPage({viewport:{width:1440,height:900},reducedMotion:'reduce'});
   page.on('pageerror',err=>console.error(err.message));
   await page.goto('http://127.0.0.1:5517/');
   await page.locator('#constilBegin').click();
   await page.waitForSelector('body.constil-started');
   await page.waitForFunction(()=>state.fx.ready);
   for(const n of [12,24,64,128]){
    await page.evaluate(n=>{
     if(n===128)window.__experimental128=true;
     if(activeVoiceLimit()<n)throw Error('Insufficient test capacity');
     while(state.voices.length<n){
      const i=state.voices.length;
      if(!voice(42+i%45,(i%13-6)/7,i+1,SPAWN_WAVES[i%SPAWN_WAVES.length]))throw Error('Voice creation failed');
     }
    },n);
    await page.waitForTimeout(1200);
    const metrics=await page.evaluate(async()=>{
     const times=[],costs=[],a=state.audio,start=a.currentTime,t0=performance.now();
     const original=paintScene;
     paintScene=(...args)=>{const t=performance.now();original(...args);times.push(t);costs.push(performance.now()-t)};
     await new Promise(resolve=>setTimeout(resolve,3000));
     paintScene=original;
     const duration=(performance.now()-t0)/1000;
     const p95=x=>x.sort((a,b)=>a-b)[Math.floor(x.length*.95)];
     return {voices:state.voices.length,fx:state.fx.engine,fps:+(times.length/duration).toFixed(1),paintP95ms:p95(costs),gapP95ms:p95(times.slice(1).map((t,i)=>t-times[i])),audioSeconds:+(a.currentTime-start).toFixed(2),underruns:a.playbackStats?.underrunEvents??null};
    });
    console.log(JSON.stringify({...metrics,...usage()}));
   }
  }finally{await browser.close()}
 }
})().catch(err=>{console.error(err);process.exitCode=1});
