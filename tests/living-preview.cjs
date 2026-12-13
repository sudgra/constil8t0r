// Opt-in full-instrument review. npm ci; npx playwright install; npm run dev.
// Run node tests/living-preview.cjs [chromium|firefox|webkit] [desktop|tablet|phone|landscape|all]
// Separate from the release gate until this prototype has actual browser evidence.
const {chromium,firefox,webkit}=require('playwright');
const assert=require('node:assert/strict');
const fs=require('node:fs/promises');
const engines={chromium,firefox,webkit};
const engineName=process.argv[2]||'chromium',scope=process.argv[3]||'desktop';
const engine=engines[engineName];if(!engine)throw Error('Unknown engine');
const url=process.env.CONSTIL_URL||'http://127.0.0.1:5517/';
const cases=[
 {name:'desktop',width:1440,height:900,touch:false},
 {name:'tablet',width:820,height:1180,touch:true},
 {name:'phone',width:390,height:844,touch:true},
 {name:'landscape',width:844,height:390,touch:true}
];
const selected=cases.filter(x=>scope==='all'||scope===x.name);
if(!selected.length)throw Error('Unknown viewport');
async function geometry(page){
 return page.evaluate(()=>Object.fromEntries(['main>.brand-header','#sky'].map(s=>{
  const r=document.querySelector(s).getBoundingClientRect();
  return [s,[r.x,r.y,r.width,r.height]];
 })));
}
function stable(a,b,label){
 for(const key of Object.keys(a)){
  assert(a[key][2]>0&&a[key][3]>0,label+': zero-size '+key);
  for(let i=0;i<4;i++)assert(Math.abs(a[key][i]-b[key][i])<=2,label+': '+key+' '+a[key]+' -> '+b[key]);
 }
}
async function capacity(page){
 await page.waitForFunction(()=>{
  const d=document.getElementById('livingFieldHUD')?.dataset;
  const live=state.voices.filter(v=>!v.dead&&!v.releaseAt).length;
  const fading=state.voices.filter(v=>!v.dead&&v.releaseAt).length;
  return d&&Number(d.allocated)===state.voices.length&&Number(d.live)===live&&Number(d.fading)===fading&&Number(d.limit)===activeVoiceLimit()&&Number(d.remaining)===Math.max(0,activeVoiceLimit()-state.voices.length);
 },null,{timeout:5000});
 return page.locator('#livingFieldHUD').evaluate(el=>({...el.dataset}));
}
(async()=>{
 const browser=await engine.launch();
 try{
  for(const c of selected){
   if(engineName==='firefox'&&c.touch){console.log('SKIP Firefox mobile emulation: '+c.name);continue;}
   const context=await browser.newContext({viewport:{width:c.width,height:c.height},hasTouch:c.touch,isMobile:c.touch,reducedMotion:'reduce'});
   const page=await context.newPage(),errors=[];
   page.on('pageerror',e=>errors.push(e.message));
   const click=async selector=>{const el=page.locator(selector);if(c.touch)await el.tap();else await el.click();};
   const action=key=>'#livingNav [data-living-action="'+key+'"]';
   const open=key=>page.waitForFunction(k=>document.body.dataset.livingOpen===k,key);
   try{
    await page.goto(url);await page.locator('#constilBegin').waitFor({state:'visible'});
    const before=await geometry(page);
    await click('#constilBegin');
    await page.waitForSelector('body.constil-started',{state:'attached'});await page.locator('#livingFieldHUD').waitFor({state:'visible'});
    const after=await geometry(page);stable(before,after,'Entry');
    const nextId=await page.evaluate(()=>state.nextId);
    if(!c.touch){
     await page.locator(action('create')).hover();await open('create');
     await click(action('create'));
     const field=await page.locator('#sky').boundingBox();
     await page.mouse.move(field.x+field.width*.5,field.y+field.height*.4);
     await page.waitForTimeout(750);await open('create');
     await page.keyboard.press('Escape');
     await page.waitForFunction(()=>!document.body.dataset.livingOpen);
    }
    for(const key of ['create','harmony','motion','sound','perform']){
     await click(action(key));await open(key);
     stable(after,await geometry(page),'Drawer '+key);
     assert.equal(await page.locator(action(key)).getAttribute('aria-expanded'),'true');
     await click(action(key));await page.waitForFunction(()=>!document.body.dataset.livingOpen);
    }
    assert.equal(await page.evaluate(()=>state.nextId),nextId,'Edge controls must not spawn voices');
    await page.evaluate(()=>{
     for(const id of ['xMapping','yMapping']){
      const el=document.getElementById(id);el.value='filter';el.dispatchEvent(new Event('change',{bubbles:true}));
     }
    });
    await page.waitForFunction(()=>document.querySelector('.living-x').textContent.includes('PAN + FILTER')&&document.querySelector('.living-y').textContent.includes('PITCH + FILTER'));
    await capacity(page);
    await click(action('project'));await page.locator('.session-dialog:not([hidden])').waitFor({state:'visible'});
    await click('#sessionClose');
    await click(action('toggle'));await page.waitForFunction(()=>!document.body.classList.contains('living-preview'));
    await click(action('toggle'));await page.waitForFunction(()=>document.body.classList.contains('living-preview'));
    stable(after,await geometry(page),'Return to Living');
    // Direct test setup: add one sustained voice and choose a long enough release for observation.
    await page.evaluate(()=>{state.release=4;if(!voice(60,0,state.nextId,'sine'))throw Error('Test voice allocation failed');});
    await capacity(page);
    await click(action('release'));
    await page.waitForFunction(()=>document.querySelector('#livingFieldHUD').dataset.live==='0'&&Number(document.querySelector('#livingFieldHUD').dataset.fading)>0);
    const released=await capacity(page);
    await fs.mkdir('test-results/living-preview',{recursive:true});
    await page.screenshot({path:'test-results/living-preview/'+engineName+'-'+c.name+'.png'});
    assert.deepEqual(errors,[],'Unhandled application errors');
    console.log(JSON.stringify({engine:engineName,viewport:c.name,before,after,released,passed:true}));
   }finally{await context.close();}
  }
 }finally{await browser.close();}
})().catch(err=>{console.error(err);process.exitCode=1;});
