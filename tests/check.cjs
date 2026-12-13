// Run the same checks against the working instrument or a specific release file.
const fs=require('node:fs');
const path=require('node:path');
const crypto=require('node:crypto');
const {spawnSync}=require('node:child_process');
const explicit=!!process.argv[2];
const candidate=path.resolve(process.argv[2]||'index.html');
const env={...process.env,CONSTIL_HTML:candidate};
if(explicit){
  // Never reuse a development server which might serve a different file.
  env.LOCAL_SERVER='0';
  env.CONSTIL_PORT='5518';
}
const hash=()=>crypto.createHash('sha256').update(fs.readFileSync(candidate)).digest('hex');
const original=hash();
function run(command,args){
  const result=spawnSync(command,args,{stdio:'inherit',env});
  if(result.error)throw result.error;
  if(result.status!==0)process.exit(result.status||1);
}
run('python3',['validate-html.py',candidate]);
run(process.execPath,['tests/dsp.cjs']);
run(process.execPath,[require.resolve('@playwright/test/cli'),'test','--workers=3']);
if(hash()!==original)throw Error('Candidate changed during validation');
console.log('Verified SHA-256',original);
