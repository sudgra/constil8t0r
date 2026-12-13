// Local, isolated Chromium performance. No permissions, external samples or audio inputs.
const {chromium}=require('playwright');
const fs=require('node:fs/promises');
const assert=require('node:assert/strict');
const out=process.argv[2]||'test-results/audition';
(async()=>{
  await fs.mkdir(out,{recursive:true});
  const browser=await chromium.launch();
  try{
    const page=await browser.newPage({viewport:{width:1440,height:900},reducedMotion:'no-preference'});
    const errors=[];
    page.on('pageerror',err=>errors.push(err.message));
    page.on('console',msg=>{if(msg.type()==='error')errors.push(msg.text())});
    await page.goto('http://127.0.0.1:5517/');
    await page.locator('#constilBegin').click();
    await page.waitForFunction(()=>document.body.classList.contains('constil-started')&&state.fx.ready&&state.voices.length);
    const rec=page.locator('.rec-button');
    await rec.click();
    await page.waitForTimeout(6200);
    await page.screenshot({path:out+'/performance.png'});
    const params=values=>page.evaluate(values=>{
      for(const [id,value] of Object.entries(values)){
        const control=document.getElementById(id);
        if(control.type==='checkbox'){
          if(control.checked!==value)control.click();
        }else{
          control.value=value;
          control.dispatchEvent(new Event('input',{bubbles:true}));
        }
      }
    },values);
    await params({morphEnabled:true,morphRadius:85,morphMix:64,morphCharacter:22});
    await page.waitForTimeout(3000);
    await params({morphCharacter:82,morphMix:86});
    await page.waitForTimeout(3200);
    const stats=await page.evaluate(()=>({engine:state.fx.engine,voices:state.voices.length,
      wet:state.fx.proximityWet?.gain.value,underruns:state.audio.playbackStats?.underrunEvents??null}));
    console.log(JSON.stringify(stats));
    assert.ok(stats.wet>0);
    await params({morphEnabled:false});
    await page.waitForTimeout(3000);
    const pending=page.waitForEvent('download');
    await rec.click();
    const file=out+'/grain-field.wav';
    await (await pending).saveAs(file);
    const wav=await fs.readFile(file);
    assert.equal(wav.readUInt16LE(22),2);
    assert.equal(wav.readUInt16LE(34),16);
    const rate=wav.readUInt32LE(24);
    let peak=0,step=0,frame=0,clipped=0;
    for(let i=44;i<wav.length;i+=2){
      const x=wav.readInt16LE(i);
      if(Math.abs(x)>=32767)clipped++;
      peak=Math.max(peak,Math.abs(x));
      const delta=i<48?0:Math.abs(x-wav.readInt16LE(i-4));
      if(delta>step){step=delta;frame=Math.floor((i-44)/4)}
    }
    const seconds=(wav.length-44)/4/rate;
    console.log(JSON.stringify({rate,seconds,peak:peak/32768,clipped,maxStep:step/32768,at:frame/rate}));
    assert.ok(seconds>13&&peak>0);
    if(process.argv[3]){
      const project=JSON.parse(await fs.readFile(process.argv[3],'utf8'));
      await page.locator('#sessionOpen').click();
      await page.locator('#sessionFile').setInputFiles(process.argv[3]);
      await page.locator('.session-dialog').waitFor({state:'hidden',timeout:3000});
      const n=await page.evaluate(()=>state.voices.filter(v=>!v.dead&&!v.releaseAt).length);
      assert.equal(n,project.voices.length);
      console.log('Legacy load passed with',n,'voices');
    }
    assert.deepEqual(errors,[]);
  }finally{await browser.close()}
})().catch(err=>{console.error(err);process.exitCode=1});
