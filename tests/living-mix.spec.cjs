const {test,expect}=require('@playwright/test');
async function enter(p){
 await p.goto('/');
 await p.locator('#constilBegin').click();
 await expect(p.locator('body')).toHaveClass(/constil-started/,{timeout:15000});
 await expect(p.locator('#livingFieldHUD')).toBeVisible();
}
async function configure(p,launcher,touch=false){
 const click=async locator=>touch?locator.tap():locator.click();
 await click(p.locator('#livingNav [data-living-action=create]'));
 await click(p.locator(launcher));
 const d=p.locator('#livingMixDialog');
 await expect(d).toBeVisible();
 await expect(d.locator('#livingMixApply')).toBeDisabled();
 await click(d.locator('label').filter({hasText:'Raw Pulse'}));
 await click(d.locator('label').filter({hasText:'Organ'}));
 await expect(d.locator('#livingMixApply')).toBeEnabled();
 await click(d.locator('#livingMixApply'));
 await expect(d).toBeHidden();
 await expect(p.locator(launcher)).toHaveAttribute('data-mixed','true');
}
test('selectable mix allocates only selected waves, without retuning existing voices',async({page})=>{
 test.setTimeout(60000);
 await enter(page);
 const before=await page.evaluate(()=>state.voices.map(v=>[v.id,v.wave]));
 await configure(page,'#livingMixLaunch');
 expect(await page.evaluate(()=>state.voices.map(v=>[v.id,v.wave]))).toEqual(before);
 await page.locator('#livingNav [data-living-action=create]').click();
 await page.evaluate(()=>{setSpawnMode('cluster');document.getElementById('count').value='4';setXYTool('spawn')});
 const box=await page.locator('#sky').boundingBox();
 await page.mouse.click(box.x+box.width*.5,box.y+box.height*.55);
 await expect.poll(()=>page.evaluate(()=>state.voices.length)).toBe(before.length+4);
 const waves=await page.evaluate(n=>state.voices.slice(n).map(v=>v.wave).sort(),before.length);
 expect(waves).toEqual(['organ','organ','pulse','pulse']);
 expect(await page.evaluate(n=>state.voices.slice(0,n).map(v=>[v.id,v.wave]),before.length)).toEqual(before);
 await page.locator('#livingNav [data-living-action=create]').click();
 await page.locator('#livingMixLaunch').click();
 await page.locator('#livingMixReset').click();
 await expect(page.locator('#livingMixLaunch')).toHaveAttribute('data-mixed','false');
});
test('touch mix dialog is reachable and cancel does not change palette',async({browser,browserName})=>{
 test.skip(browserName==='firefox','Firefox lacks Playwright mobile emulation');
 test.setTimeout(60000);
 const ctx=await browser.newContext({viewport:{width:390,height:844},hasTouch:true,isMobile:true,reducedMotion:'reduce'});
 try{
  const p=await ctx.newPage();await enter(p);
  const count=await p.evaluate(()=>state.voices.length);
  await configure(p,'#livingMixTouch',true);
  expect(await p.evaluate(()=>state.voices.length)).toBe(count);
  await p.locator('#livingMixTouch').tap();
  await p.locator('#livingMixDialog label').filter({hasText:'Organ'}).tap();
  await p.locator('#livingMixCancel').tap();
  await expect(p.locator('#livingMixTouch')).toHaveAttribute('data-mixed','true');
  expect(await p.evaluate(()=>spawnMix.slice())).toEqual(['pulse','organ']);
  expect(await p.evaluate(()=>state.voices.length)).toBe(count);
 }finally{await ctx.close()}
});
