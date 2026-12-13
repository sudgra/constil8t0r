// Opt-in: use a local checkout, start npm run dev, then node tests/capacity-profile.cjs chromium 42
// Each load gets a fresh page/context; separate steady and release-tail samples.
// Do not use this as a native mobile performance or sound-quality certification.
const {chromium,firefox,webkit}=require('playwright');
const engines={chromium,firefox,webkit};
const engineName=process.argv[2]||'chromium',seed=Number(process.argv[3]||42)>>>0;
const engine=engines[engineName];if(!engine)throw Error('Unknown engine');
const url=process.env.CONSTIL_URL||'http://127.0.0.1:5517/';
const sampleMs=Number(process.env.CONSTIL_SAMPLE_MS||3000);
if(!Number.isFinite(sampleMs)||sampleMs<1000||sampleMs>20000)throw Error('Sample range 1000..20000 ms');
let rnd=seed;
const random=()=>{rnd=(Math.imul(rnd,1664525)+1013904223)>>>0;return rnd/4294967296;};
const order=[12,24,64,128];
for(let i=order.length-1;i>0;i--){const j=Math.floor(random()*(i+1));[order[i],order[j]]=[order[j],order[i]];}
async function sample(page,ms){
 return page.evaluate(async ms=>{
  const a=state.audio,start=a.currentTime,t0=performance.now();
  const underruns=()=>Number.isFinite(a.playbackStats?.underrunEvents)?a.playbackStats.underrunEvents:null;
  const u0=underruns(),times=[],paint=[],advance=[];
  const oldPaint=paintScene,oldAdvance=advanceScene;
  paintScene=(...args)=>{const t=performance.now();oldPaint(...args);times.push(t);paint.push(performance.now()-t);};
  advanceScene=(...args)=>{const t=performance.now();oldAdvance(...args);advance.push(performance.now()-t);};
  try{await new Promise(r=>setTimeout(r,ms));}finally{paintScene=oldPaint;advanceScene=oldAdvance;}
  const wall=(performance.now()-t0)/1000,audio=a.currentTime-start,u1=underruns();
  const p95=x=>x.length?x.sort((a,b)=>a-b)[Math.min(x.length-1,Math.floor(x.length*.95))]:null;
  const live=state.voices.filter(v=>!v.dead&&!v.releaseAt).length;
  const fading=state.voices.filter(v=>!v.dead&&v.releaseAt).length;
  const allocated=state.voices.length,limit=activeVoiceLimit();
  return {live,fading,allocated,limit,remaining:Math.max(0,limit-allocated),engine:state.fx.engine,
   sampleRate:a.sampleRate,contextState:a.state,wallSeconds:+wall.toFixed(3),audioSeconds:+audio.toFixed(3),
   audioWallRatio:+(audio/wall).toFixed(3),underrunDelta:u0===null||u1===null?null:Math.max(0,u1-u0),
   fps:+(times.length/wall).toFixed(1),paintP95ms:p95(paint),advanceP95ms:p95(advance),
   gapP95ms:p95(times.slice(1).map((t,i)=>t-times[i]))};
 },ms);
}
(async()=>{
 const browser=await engine.launch();
 try{
  console.log(JSON.stringify({engine:engineName,version:browser.version(),platform:process.platform,arch:process.arch,seed,order,sampleMs}));
  for(const n of order){
   const context=await browser.newContext({viewport:{width:1440,height:900},reducedMotion:'reduce'});
   const page=await context.newPage(),errors=[];
   page.on('pageerror',e=>errors.push(e.message));
   try{
    await page.goto(url);await page.locator('#constilBegin').click();await page.waitForSelector('body.constil-started',{state:'attached'});
    await page.waitForFunction(()=>state.running&&state.fx.ready);
    // Remove only the startup formation in this fresh benchmark context.
    await page.evaluate(()=>{const release=state.release;state.release=.25;releaseAll();state.release=release;});
    await page.waitForFunction(()=>state.voices.length===0,null,{timeout:10000});
    const allocation=await page.evaluate(n=>{
     window.__experimental128=n===128;
     if(activeVoiceLimit()<n)throw Error('Target is not available on this viewport');
     for(let i=0;i<n;i++)if(!voice(42+i%45,(i%13-6)/7,i+1,SPAWN_WAVES[i%SPAWN_WAVES.length]))throw Error('Allocation failed at '+i);
     return {target:n,allocated:state.voices.length,limit:activeVoiceLimit(),waveMix:Object.fromEntries(SPAWN_WAVES.map(w=>[w,state.voices.filter(v=>v.wave===w).length]))};
    },n);
    await page.waitForTimeout(1200);
    const steady=await sample(page,sampleMs);
    const tailStart=await page.evaluate(()=>{
     const release=state.release;state.release=12;
     const live=state.voices.filter(v=>!v.dead&&!v.releaseAt);
     for(const v of live.slice(0,Math.floor(live.length/2)))releaseVoice(v);
     state.release=release;updateCount();
     const allocated=state.voices.length,limit=activeVoiceLimit();
     // At the actual cap, demonstrate whether a new voice can be allocated while tails are still sounding.
     const rejectedAtCap=allocated>=limit?voice(60,0,state.nextId,'sine')===null:null;
     return {allocated,limit,rejectedAtCap};
    });
    const tail=await sample(page,sampleMs);
    console.log(JSON.stringify({allocation,steady,tailStart,tail,errors}));
    if(errors.length)process.exitCode=1;
   }finally{await context.close();}
  }
 }finally{await browser.close();}
})().catch(err=>{console.error(err);process.exitCode=1;});
