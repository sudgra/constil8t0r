// This function is serialized into a dedicated AudioWorklet scope.
function spatialProcessor(){
 const N=1024,mask=N-1,pi=Math.PI,win=Float32Array.from({length:N},(_,i)=>.5-.5*Math.cos(2*pi*i/N))
 // Precompute phase lookup for eight concurrent freeze channels.
 const sine=Float32Array.from({length:4096},(_,i)=>Math.sin(2*pi*i/4096))
 function fft(x,y,sign){
  for(let i=1,j=0;i<N;i++){
   let bit=N>>1;for(;j&bit;bit>>=1)j^=bit;j^=bit
   if(i<j){let t=x[i];x[i]=x[j];x[j]=t;t=y[i];y[i]=y[j];y[j]=t}
  }
  for(let n=2;n<=N;n*=2){
   const a=Math.cos(2*pi/n),b=sign*Math.sin(2*pi/n)
   for(let i=0;i<N;i+=n){
    let c=1,s=0
    for(let j=i;j<i+n/2;j++){
     const k=j+n/2,r=c*x[k]-s*y[k],v=s*x[k]+c*y[k],q=c
     x[k]=x[j]-r;y[k]=y[j]-v;x[j]+=r;y[j]+=v;c=c*a-s*b;s=s*a+q*b
    }
   }
  }
 }
 class Receiver{
  constructor(){
   this.mem=new Float32Array(32768);this.x=new Float32Array(N);this.y=new Float32Array(N)
   this.tail=new Float32Array(N);this.mag=new Float32Array(N);this.pos=this.lp=this.lp2=this.phase=this.age=0
   this.trim=this.targetTrim=1;this.last=0;this.transition=0;this.testGain=1;this.level=this.targetLevel=1;this.energy=0;this.mix=0;this.effect='clean';this.test=0
  }
  spectrum(){
   const {x,y,mag,tail,mem,pos}=this
   if(this.age<=N||!this.captured){
    for(let i=0;i<N;i++){x[i]=mem[(pos+i-N)&32767]*win[i];y[i]=0}
    fft(x,y,-1)
    let peak=0
    for(let i=1;i<N/2;i++)peak=Math.max(peak,mag[i]=Math.hypot(x[i],y[i]))
    this.captured=peak>.01
   }
   x[0]=y[0]=x[N/2]=y[N/2]=0
   for(let i=1;i<N/2;i++){
    const angle=(Math.random()*4096)|0
    x[i]=x[N-i]=mag[i]*sine[(angle+1024)&4095];y[i]=-(y[N-i]=mag[i]*sine[angle])
   }
   fft(x,y,1)
   for(let i=0;i<N;i++)tail[(pos+i)&mask]+=x[i]*win[i]/N
  }
  sample(v){
   const p=this.pos,kind=this.effect
   this.mem[p]=v;this.pos=(p+1)&32767
   this.lp+=this.k*(v-this.lp);this.lp2+=this.k*(this.lp-this.lp2)
   if(this.active)this.age++
   this.mix+=.002*(Number(this.active)-this.mix)
   let out=v
   if(kind==='low')out=1.45*this.lp2
   if(kind==='grain'){
    this.phase=(this.phase+1/(sampleRate*.095))%1
    const t=this.phase,u=(t+.5)%1,w=.5-.5*Math.cos(2*pi*t)
    out=.28*v+.72*(w*this.mem[(p-500-Math.floor(t*sampleRate*.028))&32767]+(1-w)*this.mem[(p-2400-Math.floor(u*sampleRate*.032))&32767])
   }
   if(kind==='freeze'){
    if(this.active&&this.age>=N&&this.age%256===0){
     if(this.captured||this.energy>.000001)this.spectrum()
     this.energy=0
    }
    this.energy+=v*v
    out=this.age<N?v:v*.17+this.mix*this.tail[this.pos&mask]
   }
   this.tail[this.pos&mask]=0
   this.level+=(this.targetLevel-this.level)*.003
   out*=this.level
   this.trim+=(this.targetTrim-this.trim)*.003
   out=this.trim*.88*Math.tanh(out/.88)
   if(this.transition>0){
    out+=(this.previous-out)*this.transition/256
    this.transition--
   }
   this.last=out
   if(this.test>0){out+=this.testGain*.026*Math.sin(2*pi*440*this.test/sampleRate)*Math.min(1,this.test/500,(this.length-this.test)/500);this.test--}
   return out
  }
 }
 class Spatial extends AudioWorkletProcessor{
  constructor(){
   super();this.rx=Array.from({length:8},()=>new Receiver());this.g=new Float32Array(84*8);this.target=new Float32Array(84*8)
   // Output permutation changes must leave receiver FFT, grain and filter histories intact.
   this.mapping=Uint8Array.from([0,1,2,3,4,5,6,7])
   this.next=this.mapping.slice();this.pending=this.mapping.slice()
   this.frame=new Float32Array(8);this.ramp=Math.max(1,Math.round(sampleRate*.015))
   this.remaining=0;this.initial=true;this.identity=true
   this.outputPeaks=new Float32Array(8);this.peaks=new Float32Array(8);this.meterSamples=0
   this.loopGain=new Float32Array(16)
   this.loopOut=[0,0]
   this.port.onmessage=({data:d})=>{
    if(d.stop){this.done=true;return}
    if(d.test!=null){const r=this.rx[d.test];r.length=r.test=Math.round(sampleRate*.35);return}
    if(d.loopOut)this.loopOut=d.loopOut
    if(d.outputs){
     for(let i=0;i<8;i++)this.pending[d.outputs[i]-1]=i
     if(this.initial){this.mapping.set(this.pending);this.identity=this.mapping.every((v,i)=>v===i)}
    }
    this.initial=false
    // A port may be reassigned without an empty render block between voices.
    // Start its new feed from zero, leaving other ramps and DSP tails alone.
    if(d.reset)for(const id of d.reset)this.g.fill(0,8*id,8*id+8)
    this.target.set(d.g)
    this.rx.forEach((r,i)=>{
     const a=d.active[i],e=d.fx[i],source=d.sources?.[i]
     if(source!==r.source){
      // Do not feed the previous source's grains or frozen spectrum into a new patch.
      for(let k=i;k<this.g.length;k+=8)this.g[k]=0
      r.mem.fill(0);r.tail.fill(0);r.lp=r.lp2=r.energy=r.age=0;r.captured=false
      r.source=source
     }
     if(e!==r.effect||source!==r.previousSource){
      r.previousSource=source;r.previous=r.last;r.transition=256
     }
     r.testGain=d.testGain??1
     r.targetTrim=d.trims?.[i]??1
     if(!r.k)r.trim=r.targetTrim
     if(e!==r.effect||a&&!r.active){r.age=0;r.captured=false;r.tail.fill(0)}
     r.targetLevel=d.levels?.[i]??1;r.effect=e;r.active=a;r.k=1-Math.exp(-2*pi*185/sampleRate)
    })
   }
  }
  patch(out,size){
   if(!this.remaining){
    let changed=false
    for(let i=0;i<8;i++)if(this.pending[i]!==this.mapping[i]){changed=true;break}
    if(!changed&&this.identity)return
    if(changed){this.next.set(this.pending);this.remaining=this.ramp}
   }
   const values=this.frame,from=this.mapping,to=this.next
   for(let n=0;n<size;n++){
    for(let ch=0;ch<8;ch++)values[ch]=out[ch][n]
    if(this.remaining){
     const t=1-(--this.remaining)/this.ramp
     for(let ch=0;ch<8;ch++){
      const v=values[from[ch]]
      out[ch][n]=v+(values[to[ch]]-v)*t
     }
     if(!this.remaining){
      from.set(to);this.identity=true
      for(let i=0;i<8;i++)if(from[i]!==i)this.identity=false
     }
    }else for(let ch=0;ch<8;ch++)out[ch][n]=values[from[ch]]
   }
  }
  process(inputs,outputs){
   if(this.done)return false;const out=outputs[0],size=out[0].length
   for(let j=0;j<8;j++){
    const y=out[j],r=this.rx[j];if(!r.k)continue
    for(let i=0;i<inputs.length;i++){
     const k=i*8+j,src=inputs[i][0],g=this.g[k],target=this.target[k]
     if(!src){this.g[k]=0;continue}
     if(!target&&g<.00001){this.g[k]=0;continue}
     const delta=(target-g)*.22/size
     for(let n=0;n<size;n++)y[n]+=src[n]*(g+delta*n)
     this.g[k]=g+delta*size
    }
    let peak=this.peaks[j]
    for(let n=0;n<size;n++){
     y[n]=r.sample(y[n])
     const abs=Math.abs(y[n]);if(abs>peak)peak=abs
    }
    this.peaks[j]=peak
   }
   this.patch(out,size)
   // The stereo looper is independent of voice selection and receiver swaps.
   for(let side=0;side<2;side++){
    const src=inputs[80+side]?.[0]
    for(let ch=0;ch<8;ch++){
     const k=8*side+ch,target=Number(this.loopOut[side]===ch+1)
     let gain=this.loopGain[k]
     if(!target&&!gain)continue
     const step=1/this.ramp
     for(let n=0;n<size;n++){
      gain=target?Math.min(1,gain+step):Math.max(0,gain-step)
      if(src)out[ch][n]+=src[n]*gain
     }
     this.loopGain[k]=gain
    }
   }
   // Meter the summed physical buses, including any direct Looper paths.
   for(let ch=0;ch<8;ch++){
    let peak=this.outputPeaks[ch]
    const samples=out[ch]
    for(let n=0;n<size;n++)peak=Math.max(peak,Math.abs(samples[n]))
    this.outputPeaks[ch]=peak
   }
   this.meterSamples+=size
   if(this.meterSamples>=sampleRate/12){
    this.port.postMessage?.({peaks:Array.from(this.peaks),outputPeaks:Array.from(this.outputPeaks)})
    this.outputPeaks.fill(0);this.peaks.fill(0);this.meterSamples=0
   }
   return true
  }
 }
 registerProcessor('constil-spatial',Spatial)
}
