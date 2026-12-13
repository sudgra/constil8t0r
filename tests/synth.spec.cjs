const {test, expect} = require('@playwright/test');
const fs = require('node:fs/promises');
const storageKey='constil8t0r.session.v1';
// Keep original-control assertions in Studio; Living has its own integration suite.
const count=page=>page.evaluate(()=>state.voices.filter(v=>!v.dead&&!v.releaseAt).length);
async function begin(page){
  await page.goto('/?view=studio');
  await page.locator('#constilBegin').click();
  await page.waitForSelector('body.constil-started');
  await expect.poll(()=>count(page)).toBeGreaterThan(0);
}
async function load(page,data){
  await page.locator('#sessionFile').setInputFiles({name:'scene.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify(data))});
}
async function save(page){
  await page.locator('#sessionOpen').click();
  const download=page.waitForEvent('download');
  await page.locator('#sessionExport').click();
  return JSON.parse(await fs.readFile(await (await download).path(),'utf8'));
}
let errors=[];
test.beforeEach(({page})=>{
  errors=[];
  page.on('pageerror',err=>errors.push(err.message));
  page.on('console',msg=>{if(msg.type()==='error')errors.push(msg.text())});
});
test.afterEach(()=>expect(errors).toEqual([]));
test('rejected project leaves the playing scene intact',async({page})=>{
  await begin(page);
  const n=await count(page);
  const scene=await save(page);
  await load(page,{...scene,constellations:[null]});
  await expect(page.locator('#sessionMessage')).toContainText('failed');
  expect(await count(page)).toBe(n);
});
test('recovery survives a reload and the periodic save',async({page})=>{
  await begin(page);
  await page.locator('#sessionOpen').click();
  await page.locator('#sessionName').fill('Solstice');
  await page.reload();
  await page.waitForTimeout(11000);
  expect(await page.evaluate(k=>JSON.parse(localStorage.getItem(k))?.name,storageKey)).toBe('Solstice');
});
test('round trip a performance download and undo',async({page})=>{
  await begin(page);
  await page.evaluate(()=>document.getElementById('loadPreset').click());
  const scene=await save(page);
  await load(page,{...scene,name:'Returned'});
  await expect(page.locator('.session-dialog')).toBeHidden();
  await expect(page.locator('#sessionName')).toHaveValue('Returned');
  expect(await count(page)).toBe(scene.voices.length);
  await page.locator('#sessionUndo').click();
  expect(await count(page)).toBe(scene.voices.length);
});
test('invalid nested data and a failed audio allocation preserve the original oscillators',async({page})=>{
  await begin(page);
  const scene=await save(page);
  const key=storageKey;
  await page.evaluate(k=>{window.original=state.voices.slice();window.raw=localStorage.getItem(k)},key);
  for(const patch of [
    {keyboard:{sequence:[{root:0,quality:'<b>invalid</b>'}]}},
    {keyboard:{sequence:[{key:'invalid',mode:'shape'}]}},
    {voices:[null]}, {state:{quality:'constructor'}}, {selected:{}},
    {constellations:[{id:1,ids:[1],edges:[null]}]}, {keyboard:{sequence:null}},
    {voices:Array(129).fill(scene.voices[0])}, {transport:{beats:0}},
    {ui:{wave:{}}}, {midiLearn:{bad:null}}, {state:{fx:{feedback:10}}}
  ]){
    await page.evaluate(()=>document.querySelector('#sessionMessage').textContent='');
    await load(page,{...scene,...patch});
    await expect(page.locator('#sessionMessage')).toContainText('failed');
  }
  await page.evaluate(()=>{
    const real=state.audio.createOscillator.bind(state.audio);
    let calls=0;
    state.audio.createOscillator=()=>{
      if(++calls===4){state.audio.createOscillator=real;throw Error('test allocation failure')}
      return real();
    };
  });
  await load(page,scene);
  await expect(page.locator('#sessionMessage')).toContainText('test allocation failure');
  expect(await page.evaluate(k=>window.original.every((v,i)=>!v.dead&&v===state.voices[i])&&localStorage.getItem(k)===window.raw,key)).toBe(true);
});
test('failed graph and rejected unlock can be retried',async({page})=>{
  await page.addInitScript(()=>{
    const C=window.AudioContext||window.webkitAudioContext;
    for(const key of ['createGain','resume']){
      const original=C.prototype[key];
      C.prototype[key]=function(...args){
        C.prototype[key]=original;
        if(key==='resume')return Promise.reject(Error('test blocked resume'));
        throw Error('test graph failure');
      };
    }
  });
  await page.goto('/?view=studio');
  const button=page.locator('#constilBegin');
  await button.click();
  await expect(page.locator('#audioNotice')).toContainText('setup failed');
  expect(await page.evaluate(()=>state.audio===null)).toBe(true);
  await button.click();
  await expect(page.locator('#audioNotice')).toContainText('paused');
  expect(await count(page)).toBe(0);
  await button.click();
  await page.waitForSelector('body.constil-started');
  expect(await page.evaluate(()=>state.running&&state.audio.state==='running')).toBe(true);
});
test('record real stereo samples, stop and download WAV',async({page})=>{
  await begin(page);
  await page.waitForFunction(()=>state.fx.ready);
  const rec=page.locator('.rec-button');
  await rec.click();
  await expect(rec).toContainText('STOP');
  await page.waitForTimeout(1400);
  const pending=page.waitForEvent('download');
  await rec.click();
  const wav=await fs.readFile(await (await pending).path());
  expect(wav.toString('ascii',0,4)).toBe('RIFF');
  expect(wav.readUInt32LE(40)).toBe(wav.length-44);
  expect(wav.readUInt16LE(22)).toBe(2);
  expect(wav.subarray(44).some(b=>b!==0)).toBe(true);
});
test('worklet denial uses fallback and simulation advances independently of paint',async({page})=>{
  await page.addInitScript(()=>{
    if(window.AudioWorklet)AudioWorklet.prototype.addModule=()=>Promise.reject(Error('test worklet unavailable'));
    else Object.defineProperty((window.AudioContext||window.webkitAudioContext).prototype,'audioWorklet',{get:()=>undefined});
  });
  await begin(page);
  await page.waitForFunction(()=>state.fx.ready);
  expect(await page.evaluate(()=>state.fx.engine)).toBe('compatibility fallback');
  expect(await page.evaluate(()=>{
    const paint=paintScene;
    try{
      paintScene=()=>{throw Error('Paint should be independent')};
      state.morph.enabled=true;
      const before=state.morphPresence;
      advanceScene(performance.now(),.033);
      return state.morphPresence>before;
    }finally{paintScene=paint}
  })).toBe(true);
});
test('rotate and resize without placement, click once, undo, redo',async({page})=>{
  await begin(page);
  const n=await count(page);
  const r=await page.locator('#sky').boundingBox();
  const x=Math.round(r.x+r.width*.28),y=Math.round(r.y+r.height*.54);
  await page.mouse.move(x,y);
  await page.mouse.wheel(0,90);
  await page.waitForFunction(()=>spawnPreview.angle!==0);
  await page.mouse.down();
  await page.waitForTimeout(260);
  await page.mouse.move(x+18,y-25,{steps:4});
  await page.mouse.up();
  expect(await count(page)).toBe(n);
  expect(await page.evaluate(()=>spawnPreview.scale)).toBeGreaterThan(1);
  const points=await page.evaluate(()=>placementPoints(spawnPreview.p,state.spawnMode));
  await page.mouse.click(x+18,y-25);
  expect(await count(page)).toBe(n+points.length);
  const actual=await page.evaluate(n=>state.voices.slice(n).map(v=>({pan:v.constellationAnchorPan,pitch:v.constellationAnchorMidi})),n);
  expect(actual).toEqual(points);
  await page.locator('#sessionUndo').click();
  await expect.poll(()=>count(page)).toBe(n);
  await page.locator('#sessionRedo').click();
  await expect.poll(()=>count(page)).toBe(n+points.length);
});
test('view preferences survive reload, escape restores a previous view',async({page})=>{
  await begin(page);
  const view=page.locator('[data-view-id=betaFocusToggle]'),size=page.locator('[data-view-id=xySizeToggle]');
  await view.click();
  await size.click();
  await page.keyboard.press('Escape');
  await expect(size).toHaveAttribute('aria-pressed','false');
  await size.click();
  await page.locator('#constilViewDock').getByText('Style',{exact:true}).click();
  await page.getByText('Monograph',{exact:true}).click();
  await page.reload();
  await expect(page.locator('body')).toHaveAttribute('data-instrument-style','monograph');
  await expect(view).toHaveAttribute('aria-pressed','true');
  await expect(size).toHaveAttribute('aria-pressed','true');
});
test('seasonal formations use valid edges, preserve Lyra, and fit in a file',async({page})=>{
  await begin(page);
  const shapes=await page.evaluate(()=>{
    const list=constellationTemplates.slice(-3);
    const names=[chosenConstellation().name];
    for(const shape of list){
      if(!shape.edges.every(pair=>pair.every(i=>shape.points[i])))throw Error('Missing star');
      chooseConstellationShape(constellationTemplates.indexOf(shape));
      spawnAtPoint({x:sky.width*.5,y:sky.height*.5});
      names.push(chosenConstellation().name);
    }
    return names;
  });
  expect(shapes).toEqual(['Lyra','Christmas Tree','Reindeer','3D Present']);
  const scene=await save(page);
  expect(scene.voices.length).toBe(51);
  await load(page,scene);
  await expect(page.locator('.session-dialog')).toBeHidden();
  expect(await count(page)).toBe(51);
});
test('manual edits wait for Apply and instant edits target the chosen step',async({page})=>{
  await begin(page);
  const result=await page.evaluate(()=>{
    const el=id=>document.getElementById(id);
    el('loadPreset').click();
    openStepEditor(1);
    const seq=state.keyboard.sequence,old=seq[1].root;
    el('stepInstant').click();
    const set=value=>{el('editStepRoot').value=value;el('editStepRoot').dispatchEvent(new Event('change'))};
    set(5);
    const untouched=seq[1].root===old;
    el('stepSave').click();
    const saved=seq[1].root;
    openStepEditor(1);
    el('stepInstant').click();set(7);
    return [untouched,saved,seq[1].root,seq[0].root];
  });
  expect(result).toEqual([true,5,7,0]);
});
test('touch placement, project controls and orientation changes',async({browser,browserName})=>{
  const context=await browser.newContext({hasTouch:true,viewport:{width:810,height:1080},reducedMotion:'reduce',
    ...(browserName==='chromium'?{userAgent:'Mozilla/5.0 (Linux; Android 14) AppleWebKit/537.36 Chrome/130 Mobile Safari/537.36'}:{})});
  const p=await context.newPage();
  p.on('pageerror',err=>errors.push(err.message));
  try{
    await begin(p);
    for(const [width,height] of [[810,1080],[1080,810],[390,844],[844,390]]){
      await p.setViewportSize({width,height});
      await expect.poll(async()=> (await p.locator('#sky').boundingBox()).height).toBeGreaterThan(220);
      await expect(p.locator('#sessionOpen')).toBeVisible();
      expect(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1)).toBe(true);
    }
    await p.setViewportSize({width:390,height:844});
    const n=await count(p);
    await p.locator('#sky').tap({position:{x:70,y:140}});
    await expect.poll(()=>count(p)).toBeGreaterThan(n);
    await p.locator('#sessionOpen').tap();
    await expect(p.locator('#sessionExport')).toBeVisible();
    await p.locator('#sessionClose').tap();
  }finally{await context.close()}
});
test('tutorial keeps initial target clear and walks the first steps',async({page})=>{
  await page.goto('/?view=studio');
  await page.locator('#constilTutorial').click();
  const tip=page.locator('.guide148-tip');
  await expect(tip).toBeVisible();
  for(let i=0;i<5;i++){
    const [target,box]=await Promise.all([page.locator('.guide148-target').boundingBox(),tip.boundingBox()]);
    const overlap=Math.max(0,Math.min(target.x+target.width,box.x+box.width)-Math.max(target.x,box.x))*
      Math.max(0,Math.min(target.y+target.height,box.y+box.height)-Math.max(target.y,box.y));
    expect(overlap).toBe(0);
    await tip.getByText('Next tip',{exact:false}).click();
  }
  await page.keyboard.press('Escape');
  await expect(tip).toBeHidden();
});
test('native fullscreen on supporting engines returns from dock',async({page})=>{
  await begin(page);
  const full=page.locator('[data-view-id=xyFullscreenToggle]');
  if(!await page.evaluate(()=>document.fullscreenEnabled)){
    await expect(full).toHaveCount(0);return;
  }
  await full.click();
  await expect.poll(()=>page.evaluate(()=>!!document.fullscreenElement)).toBe(true);
  await full.click();
  await expect.poll(()=>page.evaluate(()=>!!document.fullscreenElement)).toBe(false);
});
test('recover explicitly, detect other tab changes, preserve protected storage',async({page,context})=>{
  await begin(page);
  const scene=await save(page);
  await page.reload();
  await page.locator('#constilBegin').click();
  await page.waitForSelector('body.constil-started');
  await page.locator('#sessionOpen').click();
  await page.locator('#sessionRecover').click();
  await expect(page.locator('.session-dialog')).toBeHidden();
  expect(await count(page)).toBe(scene.voices.length);
  const other=await context.newPage();
  await other.goto('/?view=studio');
  await other.evaluate(({key,scene})=>localStorage.setItem(key,JSON.stringify({...scene,name:'Another performance'})),{key:storageKey,scene});
  await expect(page.locator('#sessionOpen')).toHaveClass(/recovery-pending/);
  await save(page);
  expect(await page.evaluate(k=>JSON.parse(localStorage.getItem(k)).name,storageKey)).toBe('Another performance');
  await other.close();
});
test('quota failure keeps the last save readable and allows a deliberate retry',async({page})=>{
  await begin(page);
  await save(page);
  const old=await page.evaluate(key=>{
    const set=Storage.prototype.setItem;
    Storage.prototype.setItem=function(k,v){
      if(k===key)throw new DOMException('Full','QuotaExceededError');
      return set.call(this,k,v);
    };
    window.restoreStorage=()=>Storage.prototype.setItem=set;
    return localStorage.getItem(key);
  },storageKey);
  expect(old).toBeTruthy();
  await page.locator('#sessionName').fill('Current take');
  const download=page.waitForEvent('download');
  await page.locator('#sessionExport').click();
  expect(JSON.parse(await fs.readFile(await (await download).path(),'utf8')).name).toBe('Current take');
  await page.locator('#sessionClose').click();
  await page.locator('#sessionOpen').click();
  await expect(page.locator('#sessionRecoveryHint')).toContainText('Autosave failed');
  await expect(page.locator('#sessionRecover')).toBeEnabled();
  await page.evaluate(()=>window.restoreStorage());
  page.once('dialog',d=>d.dismiss());
  await page.locator('#sessionResume').click();
  expect(await page.evaluate(k=>localStorage.getItem(k),storageKey)).toBe(old);
  page.once('dialog',d=>d.accept());
  await page.locator('#sessionResume').click();
  await expect(page.locator('#sessionRecoveryHint')).toContainText('Autosave active');
  expect(await page.evaluate(k=>JSON.parse(localStorage.getItem(k)).name,storageKey)).toBe('Current take');
});
test('missing Web Audio leaves a readable error and no half-started voices',async({page})=>{
  await page.addInitScript(()=>{
    for(const name of ['AudioContext','webkitAudioContext'])Object.defineProperty(window,name,{value:undefined});
  });
  await page.goto('/?view=studio');
  await page.locator('#constilBegin').click();
  await expect(page.locator('#audioNotice')).toContainText('Web Audio unavailable');
  await expect(page.locator('#constilBegin')).toBeEnabled();
  expect(await count(page)).toBe(0);
});
