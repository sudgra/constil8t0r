(()=>{
 const mq=matchMedia('(pointer:coarse)');
 const bar=document.getElementById('mobile159'),body=document.querySelector('#panel-fx .panel-body');
 const groups=[document.querySelector('.performance-rail.right .fx-console')?.closest('.rail-group'),document.querySelector('.performance-rail.right .master-performance')].filter(Boolean);
 if(!bar||!body||groups.length!==2)return;
 const homes=groups.map(el=>{const marker=document.createComment('mobile FX home');el.before(marker);return marker});
 const add=(label,key,handler)=>{const b=document.createElement('button');b.type='button';b.textContent=label;b.dataset.action=key;b.onclick=handler;bar.insertBefore(b,bar.querySelector('.mobile159-note'));};
 add('Release Cluster','releaseCluster',()=>document.getElementById('releaseCluster')?.click());
 add('Grain Field','morph',()=>document.querySelector('.xy-performance-bar [data-quick="morph"]')?.click());
 function layout(){if(mq.matches&&!document.body.classList.contains('living-preview')){for(const el of groups){el.classList.add('mobile-fx-group');body.insertBefore(el,body.querySelector('.section'));}}else{groups.forEach((el,i)=>{homes[i].after(el);el.classList.remove('mobile-fx-group')})}}
 document.addEventListener('living:view',layout);
 if(mq.addEventListener)mq.addEventListener('change',layout);else mq.addListener(layout);layout();
})();