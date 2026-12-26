
(()=>{
 'use strict';
 const control=document.createElement('aside');control.className='constil-recorder';control.setAttribute('aria-label','Stereo mix recorder');
 control.innerHTML='<button class="rec-button" type="button" title="Record the final stereo output including effects">● REC</button><select aria-label="Recording format" title="Select before recording"><option value="wav">WAV stereo</option><option value="webm">WebM · 320k target</option></select><span class="rec-elapsed" aria-live="off">00:00</span><span class="rec-status">Ready</span>';
 document.body.append(control);
 const button=control.querySelector('button'),format=control.querySelector('select'),elapsed=control.querySelector('.rec-elapsed'),status=control.querySelector('.rec-status');
 let ctx=null,output=null,active=null,ticker=null,started=0;
 function display(){const n=Math.max(0,Math.floor((performance.now()-started)/1000));elapsed.textContent=String(Math.floor(n/60)).padStart(2,'0')+':'+String(n%60).padStart(2,'0')}
 function download(blob,extension){const link=document.createElement('a');const url=URL.createObjectURL(blob);link.href=url;link.download='constil8t0r-'+new Date().toISOString().replace(/[:.]/g,'-')+'.'+extension;document.body.append(link);link.click();link.remove();setTimeout(()=>URL.revokeObjectURL(url),60000)}
 function writeWav(chunks,length,sampleRate){const buffer=new ArrayBuffer(44),view=new DataView(buffer);let pos=0;const string=x=>{for(let i=0;i<x.length;i++)view.setUint8(pos++,x.charCodeAt(i))};const u16=x=>{view.setUint16(pos,x,true);pos+=2};const u32=x=>{view.setUint32(pos,x,true);pos+=4};
 string('RIFF');u32(36+length*4);string('WAVE');string('fmt ');u32(16);u16(1);u16(2);u32(sampleRate);u32(sampleRate*4);u16(4);u16(16);string('data');u32(length*4);
 return new Blob([buffer,...chunks],{type:'audio/wav'})}
 // Encode once at capture. Bound memory even at 96 kHz and never concatenate
 // a second full take of floating point samples on Stop.
 function encodeStereo(left,right){
  const pcm=new DataView(new ArrayBuffer(left.length*4));
  for(let i=0;i<left.length;i++){
   pcm.setInt16(i*4,Math.round(clamp(left[i],-1,1)*32767),true);
   pcm.setInt16(i*4+2,Math.round(clamp(right[i],-1,1)*32767),true);
  }
  return pcm.buffer;
 }
 // The source is tapped AFTER the limiter: dry mix, sends, reverb and echoes are captured together.
 window.constilRecorderAttach=(audio,node)=>{ctx=audio;output=node;};
 async function start(){
  if(!ctx||!output){document.getElementById('consoleAudio')?.click();await new Promise(r=>setTimeout(r,80))}
  if(!ctx||!output){status.textContent='Start audio first';return}
  await ctx.resume();const choice=format.value;
  if(choice==='webm'){
   const types=['audio/webm;codecs=opus','audio/webm'];
   const mime=ctx.createMediaStreamDestination&&types.find(x=>window.MediaRecorder?.isTypeSupported?.(x));
   if(!mime){format.value='wav';status.textContent='WebM unavailable · press REC for WAV';return}
   const tap=ctx.createMediaStreamDestination();output.connect(tap);const chunks=[];
   let recorder;try{recorder=new MediaRecorder(tap.stream,{mimeType:mime,audioBitsPerSecond:320000})}catch(err){output.disconnect(tap);tap.stream.getTracks().forEach(t=>t.stop());format.value='wav';status.textContent='Encoder failed · retry WAV';return}
   recorder.ondataavailable=e=>{if(e.data.size)chunks.push(e.data)};
   recorder.onstop=()=>{try{download(new Blob(chunks,{type:recorder.mimeType||mime}),'webm');status.textContent='Saved WebM'}finally{try{output.disconnect(tap)}catch(_){ }tap.stream.getTracks().forEach(x=>x.stop())}};
   recorder.onerror=()=>{status.textContent='Recording error'};
   try{recorder.start(1000)}catch(_){output.disconnect(tap);tap.stream.getTracks().forEach(t=>t.stop());format.value='wav';status.textContent='Encoder failed · retry WAV';return}active={kind:'webm',recorder};
  }else{
   if(!ctx.createScriptProcessor){status.textContent='WAV capture unsupported';return}
   const chunks=[];let frames=0;
   const limit=Math.min(ctx.sampleRate*60*25,Math.floor(288000000/4));
   const processor=ctx.createScriptProcessor(4096,2,2),mute=ctx.createGain();mute.gain.value=0;
   processor.onaudioprocess=e=>{
    if(active?.processor!==processor)return;
    const b=e.inputBuffer,n=Math.min(limit-frames,b.length);
    chunks.push(encodeStereo(b.getChannelData(0).subarray(0,n),b.getChannelData(Math.min(1,b.numberOfChannels-1)).subarray(0,n)));
    frames+=n;
    if(frames>=limit){stop();status.textContent='Saved WAV · recording limit reached'}
   };
   output.connect(processor);processor.connect(mute);mute.connect(ctx.destination);
   active={kind:'wav',processor,mute,chunks,getFrames:()=>frames,rate:ctx.sampleRate};
  }
  started=performance.now();display();ticker=setInterval(display,250);control.classList.add('recording');button.textContent='■ STOP';format.disabled=true;status.textContent='Recording stereo';
 }
 function stop(){if(!active)return;const item=active;active=null;clearInterval(ticker);control.classList.remove('recording');button.textContent='● REC';format.disabled=false;status.textContent='Saving…';
  if(item.kind==='webm'){if(item.recorder.state!=='inactive')item.recorder.stop();return}
  item.processor.onaudioprocess=null;try{output.disconnect(item.processor)}catch(_){}item.processor.disconnect();item.mute.disconnect();
  const frames=item.getFrames();
  if(frames){download(writeWav(item.chunks,frames,item.rate),'wav');status.textContent='Saved WAV'}else{status.textContent='No audio recorded'}
 }
 button.addEventListener('click',async()=>{
  if(active){stop();return}
  button.disabled=true;
  try{await start()}catch(e){status.textContent='Recording failed';console.warn(e)}
  finally{button.disabled=false}
 });
 window.addEventListener('beforeunload',e=>{if(active){e.preventDefault();e.returnValue='Recording in progress: press STOP to save'}});
})();
