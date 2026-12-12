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
