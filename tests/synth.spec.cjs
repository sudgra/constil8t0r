const {test, expect} = require('@playwright/test');
const fs = require('node:fs/promises');
const storageKey='constil8t0r.session.v1';
const count=page=>page.evaluate(()=>state.voices.filter(v=>!v.dead&&!v.releaseAt).length);
async function begin(page){
  await page.goto('/');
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
let errors;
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
  await page.goto('/');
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
