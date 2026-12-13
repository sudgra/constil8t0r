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
   // Phrase inspector replaces Perform, and its close returns to the edge.
   await action(p,'perform').tap();
   await p.locator('#livingLoopTouch').tap();
   await expect(p.locator('#livingLoopPanel')).toBeVisible();
   await expect(action(p,'perform')).toHaveAttribute('aria-expanded','false');
   stable(before,await geometry(p));
   await p.locator('#livingLoopClose').tap();
   await expect(p.locator('#livingLoopPanel')).toBeHidden();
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


test('experimental phrase slots capture stereo, play, interlock and stop safely',async({page,browserName})=>{
 test.skip(browserName!=='chromium','Initial audio capture diagnostic on Chromium; native Safari and Firefox phrase capture remain unverified');
 test.setTimeout(60000);
 const errors=[];page.on('pageerror',e=>errors.push(e.message));
 const before=await begin(page),initial=await allocated(page);
 await action(page,'perform').click();
 await page.locator('#livingLoopLaunch').click();
 const panel=page.locator('#livingLoopPanel'),slot=page.locator('#livingLoopSlot1'),wav=page.locator('#livingLoopWav1');
 await expect(wav).toBeDisabled();
 await expect(panel).toBeVisible();
 await expect(action(page,'perform')).toHaveAttribute('aria-expanded','false');
 await expect(page.locator('#livingLoopClose')).toBeFocused();
 stable(before,await geometry(page));
 // Observe the actual AudioBufferSource created for playback, not a fake graph.
 await page.evaluate(()=>{
  const a=state.audio,original=a.createBufferSource.bind(a);
  a.createBufferSource=()=>{const node=original();window.__phraseTestSource=node;return node;};
 });
 await slot.click();await expect(slot).toHaveAttribute('data-state','recording');
 await expect(wav).toBeDisabled();
 await expect(page.locator('#livingLoopSlot2')).toBeDisabled();
 await expect(action(page,'perform')).toHaveAttribute('data-loop-active','true');
 await page.locator('#livingLoopClose').click();
 await expect(panel).toBeHidden();
 await expect(action(page,'perform')).toBeFocused();
 await expect(action(page,'perform')).toHaveAttribute('aria-label',/REC 1/);
 // Audio-clock wait rather than assuming real-time playback on CI.
 const started=await page.evaluate(()=>state.audio.currentTime);
 await expect.poll(()=>page.evaluate(()=>state.audio.currentTime),{timeout:25000}).toBeGreaterThan(started+1);
 // The capture processor may lag the audio clock; allow its own frame count.
 await action(page,'perform').click();
 await page.locator('#livingLoopLaunch').click();
 await expect.poll(()=>panel.locator('[data-slot="1"] span').textContent(),{timeout:10000}).toMatch(/REC [1-9]|REC 0\.[5-9]/);
 await slot.click();await expect(slot).toHaveAttribute('data-state','ready');
 await expect(wav).toBeEnabled();
 const downloadPromise=page.waitForEvent('download');await wav.click();const download=await downloadPromise;
 expect(download.suggestedFilename()).toMatch(/^constil8tor-phrase-1-\d+\.wav$/);
 const pcm=await fs.readFile(await download.path());
 expect(pcm.toString('ascii',0,4)).toBe('RIFF');expect(pcm.toString('ascii',8,12)).toBe('WAVE');expect(pcm.toString('ascii',36,40)).toBe('data');
 expect(pcm.readUInt16LE(20)).toBe(1);expect(pcm.readUInt16LE(22)).toBe(2);expect(pcm.readUInt16LE(34)).toBe(16);
 expect(pcm.readUInt32LE(4)).toBe(pcm.length-8);expect(pcm.readUInt32LE(40)).toBe(pcm.length-44);
 await slot.click();await expect(slot).toHaveAttribute('data-state','playing');await expect(wav).toBeDisabled();
 const audio=await page.evaluate(()=>{
  const src=window.__phraseTestSource,b=src.buffer,n=Math.round(src.loopEnd*b.sampleRate);
  let peak=0;for(let ch=0;ch<b.numberOfChannels;ch++){const d=b.getChannelData(ch);for(let i=0;i<n;i++)peak=Math.max(peak,Math.abs(d[i]));}
  return {loop:src.loop,channels:b.numberOfChannels,frames:n,capacity:b.length,rate:b.sampleRate,peak,first:b.getChannelData(0)[0],last:b.getChannelData(0)[n-1]};
 });
 console.log('PHRASE_CI',JSON.stringify(audio));
 expect(audio.loop).toBe(true);expect(audio.channels).toBe(2);expect(audio.frames).toBeGreaterThanOrEqual(audio.rate*.25);
 expect(audio.capacity).toBeLessThanOrEqual(576000);expect(audio.peak).toBeGreaterThan(0);expect(audio.first).toBe(0);expect(audio.last).toBe(0);
 expect(pcm.readUInt32LE(24)).toBe(audio.rate);expect(pcm.length).toBe(44+audio.frames*4);
 const samples=await page.evaluate(()=>{const b=window.__phraseTestSource.buffer,n=Math.round(window.__phraseTestSource.loopEnd*b.sampleRate);return [0,Math.floor(n/3),Math.floor(n/2),n-1].map(i=>[i,b.getChannelData(0)[i],b.getChannelData(1)[i]]);});
 for(const [i,l,r] of samples){expect(pcm.readInt16LE(44+4*i)).toBe(Math.round(Math.max(-1,Math.min(1,l))*32767)||0);expect(pcm.readInt16LE(46+4*i)).toBe(Math.round(Math.max(-1,Math.min(1,r))*32767)||0);}
 await expect(page.locator('#livingLoopSlot2')).toBeDisabled();
 await expect(page.locator('#livingLoopClear1')).toBeDisabled();
 expect(await allocated(page)).toBe(initial);
 await action(page,'release').click();
 await expect(slot).toHaveAttribute('data-state','ready');
 await expect(action(page,'perform')).toHaveAttribute('data-loop-active','false');
 await expect.poll(()=>page.evaluate(()=>state.voices.filter(v=>!v.dead&&!v.releaseAt).length)).toBe(0);
 await page.locator('#livingLoopKeys').check();
 await page.locator('#livingLoopClose').click();
 await page.keyboard.press('1');await expect(slot).toHaveAttribute('data-state','playing');
 await page.keyboard.press('1');await expect(slot).toHaveAttribute('data-state','ready');
 await action(page,'perform').click();
 await page.locator('#livingLoopLaunch').click();
 await page.locator('#livingLoopClear1').click();
 await expect(slot).toHaveAttribute('data-state','empty');
 await expect(wav).toBeDisabled();
 stable(before,await geometry(page));
 expect(errors).toEqual([]);
});

test('fixed additive waves reuse context-local tables without changing offline samples',async({page})=>{
 await page.goto('/');
 const result=await page.evaluate(async()=>{
  async function render(kind,cached){
   const a=new OfflineAudioContext(1,4096,44100);
   const real=new Float32Array(33),imag=new Float32Array(33);
   if(kind==='softsaw'){for(let n=1;n<33;n++)imag[n]=Math.pow(.68,n-1)/n;}
   else{for(const [n,g] of [[1,1],[2,.52],[3,.23],[4,.20],[6,.10],[8,.06]])imag[n]=g;}
   const wave=cached?additiveWave(a,kind):a.createPeriodicWave(real,imag,{disableNormalization:false});
   const reuse=!cached||additiveWave(a,kind)===wave;
   const osc=a.createOscillator();osc.frequency.value=220;osc.setPeriodicWave(wave);osc.connect(a.destination);osc.start(0);
   return {reuse,data:(await a.startRendering()).getChannelData(0),wave};
  }
  const rows=[];
  for(const kind of ['softsaw','organ']){
   const a=await render(kind,false),b=await render(kind,true),c=await render(kind,true);
   let max=0,peak=0;for(let i=0;i<a.data.length;i++){max=Math.max(max,Math.abs(a.data[i]-b.data[i]));peak=Math.max(peak,Math.abs(b.data[i]));}
   rows.push({kind,max,peak,reuse:b.reuse&&c.reuse,separate:b.wave!==c.wave});
  }
  return rows;
 });
 for(const row of result){expect(row.reuse).toBe(true);expect(row.separate).toBe(true);expect(row.peak).toBeGreaterThan(0);expect(row.max).toBeLessThan(1e-6);}
});

test('Living phrase inspector replaces drawer, restores focus and keeps field stable',async({page})=>{
 test.setTimeout(60000);
 const errors=[];page.on('pageerror',e=>errors.push(e.message));
 const before=await begin(page),initial=await allocated(page);
 const perform=action(page,'perform'),create=action(page,'create'),panel=page.locator('#livingLoopPanel');
 async function openPhrase(){
  await perform.click();await expect(perform).toHaveAttribute('aria-expanded','true');
  await page.locator('#livingLoopLaunch').click();await expect(panel).toBeVisible();
  await expect(perform).toHaveAttribute('aria-expanded','false');
  await expect(page.locator('#livingLoopClose')).toBeFocused();
  stable(before,await geometry(page));
 }
 await openPhrase();
 await create.hover();await expect(panel).toBeVisible();await expect(create).toHaveAttribute('aria-expanded','false');
 await page.keyboard.press('Escape');await expect(panel).toBeHidden();await expect(perform).toBeFocused();
 await openPhrase();
 await create.click();await expect(panel).toBeHidden();await expect(create).toHaveAttribute('aria-expanded','true');
 await create.click();await openPhrase();
 await action(page,'project').click();await expect(panel).toBeHidden();await expect(page.locator('#sessionExport')).toBeVisible();
 await page.locator('#sessionClose').click();await openPhrase();
 await action(page,'toggle').click();await expect(panel).toBeHidden();await expect(page.locator('body')).not.toHaveClass(/living-preview/);
 await action(page,'toggle').click();stable(before,await geometry(page));
 expect(await allocated(page)).toBe(initial);expect(errors).toEqual([]);
});
