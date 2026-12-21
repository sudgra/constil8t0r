
(()=>{const curtain=document.getElementById('constilBootCurtain');const body=document.body;let started=false;
const next=()=>new Promise(resolve=>requestAnimationFrame(resolve));
const delay=ms=>new Promise(resolve=>setTimeout(resolve,ms));
async function reveal(){if(started)return;started=true;
try{if(document.fonts)await Promise.race([document.fonts.ready,delay(800)]);await next();await next();body.classList.remove('constil-preflight');await next();}finally{body.classList.remove('constil-preflight');curtain.classList.add('is-ready');setTimeout(()=>curtain.remove(),1400);}}
if(document.readyState==='complete')reveal();else window.addEventListener('load',reveal,{once:true});
setTimeout(reveal,2500);
})();
