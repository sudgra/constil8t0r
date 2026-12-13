const {test,expect}=require('@playwright/test');
const fs=require('node:fs/promises');
const action=(p,key)=>p.locator('#livingNav [data-living-action="'+key+'"]');
const allocated=p=>p.evaluate(()=>state.voices.length);
async function geometry(p){
 return p.evaluate(()=>Object.fromEntries(['main>.brand-header','#sky'].map(s=>{
 const r=document.querySelector(s).getBoundingClientRect();return [s,[r.x,r.y,r.width,r.height]];
 })));
}
function stable(a,b){
 for(const k of Object.keys(a)){
  expect(a[k][2],k+' width').toBeGreaterThan(0);
  expect(a[k][3],k+' height').toBeGreaterThan(0);
  for(let i=0;i<4;i++)expect(Math.abs(a[k][i]-b[k][i]),k+' geometry '+i).toBeLessThanOrEqual(2);
 }
}
async function begin(p){
 const response=await p.goto('/');
 expect(response?.status(),'Standalone entry HTTP status').toBe(200);
 await expect(p.locator('#constilBegin')).toBeVisible();
 const before=await geometry(p);
 const warnings=[];
 const capture=msg=>{if(['warning','error'].includes(msg.type()))warnings.push(msg.text())};
 p.on('console',capture);
 try{
  await p.locator('#constilBegin').click();
  await expect(p.locator('body')).toHaveClass(/constil-started/,{timeout:15000});
 }catch(err){
  const startup=await p.evaluate(()=>({notice:document.querySelector('#audioNotice')?.textContent,begin:document.querySelector('#constilBegin')?.textContent,disabled:document.querySelector('#constilBegin')?.disabled,body:document.body.className,audio:typeof state==='undefined'?null:state.audio?.state,running:typeof state==='undefined'?null:state.running}));
  console.log('Living startup diagnostic',JSON.stringify({startup,warnings}));
  throw err;
 }finally{p.off('console',capture)}
 await expect(p.locator('#livingFieldHUD')).toBeVisible();
 await expect.poll(()=>allocated(p)).toBeGreaterThan(0);
 stable(before,await geometry(p));
 return before;
}
test('Living entry, contextual controls, real spawn, and Studio return',async({page})=>{
 // Five hover/pin/close sequences plus real spawn and two view transitions.
 // Keep individual locator assertions unchanged; allow the full scenario more time.
 test.setTimeout(60000);
 const errors=[];page.on('pageerror',e=>errors.push(e.message));
 const before=await begin(page),initial=await allocated(page);
 for(const key of ['create','harmony','motion','sound','perform']){
  const b=action(page,key);
  await b.hover();await expect(b).toHaveAttribute('aria-expanded','true');
  await b.click();await expect(b).toHaveAttribute('aria-expanded','true');
  stable(before,await geometry(page));
  await page.keyboard.press('Escape');
  await expect(b).toHaveAttribute('aria-expanded','false');
 }
 expect(await allocated(page)).toBe(initial);
 const field=await page.locator('#sky').boundingBox();
 await page.mouse.click(field.x+field.width*.25,field.y+field.height*.65);
 await expect.poll(()=>allocated(page)).toBeGreaterThan(initial);
 await action(page,'toggle').click();await expect(page.locator('body')).not.toHaveClass(/living-preview/);
 await expect(page.locator('#sessionOpen')).toBeVisible();
 await action(page,'toggle').click();await expect(page.locator('body')).toHaveClass(/living-preview/);
 stable(before,await geometry(page));
 expect(errors).toEqual([]);
});
test('Living Project exports, warns on reload, and recovers',async({page})=>{
 const errors=[];page.on('pageerror',e=>errors.push(e.message));
 await begin(page);
 await action(page,'project').click();await expect(page.locator('#sessionExport')).toBeVisible();
 await page.locator('#sessionName').fill('Living recovery check');
 const download=page.waitForEvent('download');await page.locator('#sessionExport').click();
 const saved=JSON.parse(await fs.readFile(await (await download).path(),'utf8'));
 expect(saved.voices.length).toBeGreaterThan(0);
 await page.reload();await page.locator('#constilBegin').click();
 await expect(action(page,'project')).toHaveClass(/living-recovery/,{timeout:15000});
 await expect(action(page,'project')).toHaveAttribute('aria-label',/Autosave paused/);
 await action(page,'project').click();await expect(page.locator('#sessionRecover')).toBeEnabled();
 await page.locator('#sessionRecover').click();await expect(page.locator('.session-dialog')).toBeHidden();
 await expect.poll(()=>page.evaluate(()=>state.voices.filter(v=>!v.dead&&!v.releaseAt).length)).toBe(saved.voices.length);
 await action(page,'release').click();
 await expect.poll(()=>page.evaluate(()=>state.voices.filter(v=>!v.dead&&!v.releaseAt).length)).toBe(0);
 expect(errors).toEqual([]);
});
for(const [name,width,height] of [['tablet',820,1180],['phone',390,844],['landscape',844,390]]){
 test('Living touch '+name+' contextual navigation',async({browser,browserName})=>{
  test.skip(browserName==='firefox','Firefox does not support Playwright mobile emulation');
  const ctx=await browser.newContext({viewport:{width,height},hasTouch:true,isMobile:true,reducedMotion:'reduce'});
  const p=await ctx.newPage(),errors=[];p.on('pageerror',e=>errors.push(e.message));
  try{
   const before=await begin(p),initial=await allocated(p);
   for(const key of ['create','harmony','motion','sound','perform']){
    const b=action(p,key),box=await b.boundingBox();
    expect(box.height).toBeGreaterThanOrEqual(44);
    await b.tap();await expect(b).toHaveAttribute('aria-expanded','true');
    stable(before,await geometry(p));
    await b.tap();await expect(b).toHaveAttribute('aria-expanded','false');
   }
   expect(await allocated(p)).toBe(initial);
   await action(p,'project').tap();await expect(p.locator('#sessionExport')).toBeVisible();
   await p.locator('#sessionClose').tap();
   await action(p,'toggle').tap();await expect(p.locator('body')).not.toHaveClass(/living-preview/);
   await action(p,'toggle').tap();await expect(p.locator('body')).toHaveClass(/living-preview/);
   stable(before,await geometry(p));
   expect(errors).toEqual([]);
  }finally{await ctx.close()}
 });
}

test('Living keyboard drawer entry, focus and return without spawning',async({page})=>{
 test.setTimeout(60000);
 const errors=[];page.on('pageerror',e=>errors.push(e.message));
 const before=await begin(page),initial=await allocated(page);
 for(const key of ['create','harmony','motion','sound','perform']){
  const b=action(page,key);
  const controlled=await b.getAttribute('aria-controls');
  expect(controlled).toBeTruthy();
  await b.focus();
  await expect(b).toBeFocused();
  await page.keyboard.press('ArrowDown');
  await expect(b).toHaveAttribute('aria-expanded','true');
  await expect.poll(()=>b.evaluate(el=>el.getAttribute('aria-controls').split(' ').some(id=>document.getElementById(id)?.contains(document.activeElement)))).toBe(true);
  stable(before,await geometry(page));
  await page.keyboard.press('Escape');
  await expect(b).toHaveAttribute('aria-expanded','false');
  await expect(b).toBeFocused();
 }
 const create=action(page,'create');
 await create.focus();
 await page.keyboard.press('Enter');
 await expect(create).toHaveAttribute('aria-expanded','true');
 await expect.poll(()=>create.evaluate(el=>el.getAttribute('aria-controls').split(' ').some(id=>document.getElementById(id)?.contains(document.activeElement)))).toBe(true);
 await page.keyboard.press('Escape');
 await expect(create).toBeFocused();
 expect(await allocated(page)).toBe(initial);
 expect(errors).toEqual([]);
});
