// Diagnostic cases, not native-device performance certification.
// Original release-gate assertions remain in synth.spec.cjs and living.spec.cjs.
const {test,expect}=require('@playwright/test');

test('Firefox bare AudioContext activation probe (no instrument graph)',async({page,browserName})=>{
 test.skip(browserName!=='firefox','Firefox startup investigation');
 await page.route('**/audio-probe',r=>r.fulfill({status:200,contentType:'text/html',body:'<!doctype html><meta charset=utf-8><title>Audio activation probe</title><button id="probe">Start audio</button>'}));
 await page.goto('/audio-probe');
 await page.evaluate(()=>{
  document.getElementById('probe').addEventListener('click',async e=>{
   const result={trusted:e.isTrusted,activation:navigator.userActivation?.isActive??null};
   const start=performance.now();let audio,timer;
   try{
    audio=new AudioContext();result.initial=audio.state;result.sampleRate=audio.sampleRate;
    const oscillator=audio.createOscillator(),gain=audio.createGain();gain.gain.value=0;
    oscillator.connect(gain);gain.connect(audio.destination);oscillator.start();
    await Promise.race([audio.resume(),new Promise((_,reject)=>{timer=setTimeout(()=>reject(Error('Bare resume timed out')),4000)})]);
    result.state=audio.state;const t=audio.currentTime;
    await new Promise(resolve=>setTimeout(resolve,200));
    result.clockDelta=audio.currentTime-t;
   }catch(err){result.error=String(err?.message||err);result.state=audio?.state??null;}
   finally{clearTimeout(timer);result.elapsedMs=Math.round(performance.now()-start);window.__bareAudioResult=result;audio?.close().catch(()=>{});}
  },{once:true});
 });
 await page.locator('#probe').click();
 await page.waitForFunction(()=>window.__bareAudioResult!=null,null,{timeout:10000});
 const result=await page.evaluate(()=>window.__bareAudioResult);
 console.log('FIREFOX_BARE_AUDIO '+JSON.stringify(result));
 // This verifies the probe ran, NOT that Firefox audio passed.
 // The unmodified original startup assertions remain required.
 expect(result.trusted).toBe(true);
 expect(result.state==='running'||typeof result.error==='string').toBe(true);
});

async function start(page){
 await page.goto('/');
 await page.locator('#constilBegin').click();
 await expect(page.locator('body')).toHaveClass(/constil-started/,{timeout:15000});
 await page.waitForFunction(()=>state.running&&state.fx.ready,null,{timeout:15000});
}
async function fill(page,target){
 return page.evaluate(target=>{
  let attempts=0;
  while(state.voices.length<target&&attempts++<target+16){
   const i=state.voices.length;
   if(!voice(42+i%45,(i%13-6)/7,state.nextId,SPAWN_WAVES[i%SPAWN_WAVES.length]))throw Error('Allocation failed at '+i);
  }
  return state.voices.length;
 },target);
}
async function sample(page){
 return page.evaluate(async()=>{
  const a=state.audio,start=a.currentTime,t0=performance.now();
  const underruns=()=>Number.isFinite(a.playbackStats?.underrunEvents)?a.playbackStats.underrunEvents:null;
  const u0=underruns();
  await new Promise(r=>setTimeout(r,2000));
  const wall=(performance.now()-t0)/1000,elapsed=a.currentTime-start,u1=underruns();
  return {allocated:state.voices.length,limit:activeVoiceLimit(),fading:state.voices.filter(v=>!v.dead&&v.releaseAt).length,
   engine:state.fx.engine,context:a.state,sampleRate:a.sampleRate,wallSeconds:wall,audioSeconds:elapsed,
   audioWallRatio:elapsed/wall,underrunDelta:u0===null||u1===null?null:Math.max(0,u1-u0)};
 });
}

test('Chromium actual 64 and experimental 128 allocation, partial formation and fading slots',async({page,browserName})=>{
 test.skip(browserName!=='chromium','Targeted allocation diagnostic; native profiling remains separate');
 test.setTimeout(90000);
 const errors=[];page.on('pageerror',err=>errors.push(err.message));
 await start(page);
 const hud=page.locator('#livingFieldHUD'),mode=hud.locator('.living-mode');
 expect(await page.evaluate(()=>activeVoiceLimit())).toBe(64);
 const requested=await page.evaluate(()=>{setSpawnMode('constellation');setXYTool('spawn');return chosenConstellation().points.length;});
 expect(requested).toBeGreaterThan(1);
 expect(await fill(page,63)).toBe(63);
 await expect(mode).toHaveAttribute('data-fit','partial');
 await expect(mode).toHaveAttribute('data-wanted',String(requested));
 await expect(mode).toHaveAttribute('data-fits','1');
 expect(await page.evaluate(()=>placementPoints({x:sky.width*.5,y:sky.height*.5},'constellation').length)).toBe(1);
 await page.evaluate(()=>spawnConstellation({x:sky.width*.5,y:sky.height*.5}));
 await expect(hud).toHaveAttribute('data-allocated','64');
 await expect(mode).toHaveAttribute('data-fit','full');
 expect(await page.evaluate(()=>voice(60,0,state.nextId,'sine')===null)).toBe(true);
 const at64=await sample(page);
 await page.evaluate(()=>{
  const original=state.release;state.release=12;
  for(const v of state.voices.filter(v=>!v.dead&&!v.releaseAt).slice(0,32))releaseVoice(v);
  state.release=original;updateCount();
 });
 await expect(hud).toHaveAttribute('data-fading','32');
 await expect(hud).toHaveAttribute('data-allocated','64');
 expect(await page.evaluate(()=>voice(60,0,state.nextId,'sine')===null)).toBe(true);
 await page.evaluate(()=>{window.__experimental128=true;});
 expect(await page.evaluate(()=>activeVoiceLimit())).toBe(128);
 expect(await fill(page,128)).toBe(128);
 await expect(hud).toHaveAttribute('data-allocated','128');
 await expect(mode).toHaveAttribute('data-fit','full');
 expect(await page.evaluate(()=>voice(60,0,state.nextId,'sine')===null)).toBe(true);
 const at128=await sample(page);
 console.log('CAPACITY_CI '+JSON.stringify({note:'Contended headless CI; not a native performance or listening result',at64,at128}));
 expect(errors).toEqual([]);
});
