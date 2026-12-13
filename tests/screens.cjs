const {chromium,webkit,devices}=require('playwright');
const fs=require('node:fs');
const out=process.argv[2]||'test-results/screens';
fs.mkdirSync(out,{recursive:true});
(async()=>{
 for(const [name,engine,device,sizes] of [
  ['desktop',chromium,'Desktop Chrome',[[1440,900],[1024,768]]],
  ['ipad',webkit,'iPad (gen 7)',[[810,1080],[1080,810]]],
  ['phone',webkit,'iPhone 13',[[390,844],[844,390]]],
  ['android',chromium,'Pixel 5',[[393,851],[851,393]]],
  ['windows',chromium,'Desktop Chrome',[[1280,720]]]
 ]){
  const browser=await engine.launch();
  try{
   const page=await browser.newPage({...devices[device],deviceScaleFactor:name==='windows'?1.5:1,reducedMotion:'reduce'});
   page.on('pageerror',err=>console.error(name,err.message));
   for(const [width,height] of sizes){
    await page.setViewportSize({width,height});
    await page.goto('http://127.0.0.1:5517/');
    const shot=stage=>page.screenshot({path:out+'/'+name+width+'-'+stage+'.png',scale:'css'});
    await page.waitForSelector('#constilBootCurtain',{state:'hidden'});
    await shot('intro');
    await page.locator('#constilBegin').click({timeout:5000});
    await page.waitForSelector('body.constil-started',{timeout:6500});
    await page.waitForTimeout(950);
    await shot('play');
    const info=await page.evaluate(()=>{
     const visible=e=>e&&e.offsetWidth&&getComputedStyle(e).visibility!=='hidden';
     const box=e=>{if(!visible(e))return null;const r=e.getBoundingClientRect();return [r.left,r.top,r.width,r.height].map(Math.round)};
     const controls=[...document.querySelectorAll('button,select,input')].filter(visible);
     return {width:document.documentElement.scrollWidth,field:box(sky),dock:box(document.querySelector('.constil-audio-utility')),voices:state.voices.length,limit:activeVoiceLimit(),engine:state.fx.engine,controls:controls.length,small:controls.filter(e=>Math.min(e.offsetHeight,e.offsetWidth)<24).length};
    });
    console.log(name,width,JSON.stringify(info));
   }
  }finally{await browser.close()}
 }
})().catch(err=>{console.error(err);process.exitCode=1});
