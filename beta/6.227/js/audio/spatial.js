// This function is serialized into a dedicated AudioWorklet scope.
function spatialProcessor(){
 const N=1024,mask=N-1,pi=Math.PI,win=Float32Array.from({length:N},(_,i)=>.5-.5*Math.cos(2*pi*i/N))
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
   this.level=this.targetLevel=1;this.mix=0;this.effect='clean';this.test=0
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
    const angle=Math.random()*2*pi
    x[i]=x[N-i]=mag[i]*Math.cos(angle);y[i]=-(y[N-i]=mag[i]*Math.sin(angle))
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
    if(this.active&&this.age>=N&&this.age%256===0)this.spectrum()
    out=this.age<N?v:v*.17+this.mix*this.tail[this.pos&mask]
   }
   this.tail[this.pos&mask]=0
   this.level+=(this.targetLevel-this.level)*.003
   out*=this.level
   if(this.test>0){out+=.026*Math.sin(2*pi*440*this.test/sampleRate)*Math.min(1,this.test/500,(this.length-this.test)/500);this.test--}
   return out
  }
 }
 class Spatial extends AudioWorkletProcessor{
  constructor(){
   super();this.rx=Array.from({length:8},()=>new Receiver());this.g=new Float32Array(640);this.target=new Float32Array(640)
   this.port.onmessage=({data:d})=>{
    if(d.stop){this.done=true;return}
    if(d.test!=null){const r=this.rx[d.test];r.length=r.test=Math.round(sampleRate*.35);return}
    this.target.set(d.g)
    this.rx.forEach((r,i)=>{
     const a=d.active[i],e=d.fx[i]
     if(e!==r.effect||a&&!r.active){r.age=0;r.captured=false;r.tail.fill(0)}
     r.targetLevel=d.levels?.[i]??1;r.effect=e;r.active=a;r.k=1-Math.exp(-2*pi*185/sampleRate)
    })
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
    for(let n=0;n<size;n++)y[n]=.88*Math.tanh(r.sample(y[n])/.88)
   }
   return true
  }
 }
 registerProcessor('constil-spatial',Spatial)
}
