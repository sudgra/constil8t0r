
(()=>{
 const MIN={editStepBeats:.125,editStepHold:0},MAX=32;
 for(const id of ['editStepBeats','editStepHold']){
  const el=document.getElementById(id);if(!el)return;
  const low=MIN[id];
  const sync=()=>{const v=Math.max(low,Math.min(MAX,Number(el.value)||0));el.value=String(Number(v.toFixed(3)));el.setAttribute('aria-valuenow',el.value);el.dispatchEvent(new Event('input',{bubbles:true}));};
  const change=(delta)=>{let v=Number(el.value)||0;v=Math.max(low,Math.min(MAX,Math.round((v+delta)*8)/8));el.value=String(v);sync();};
  el.addEventListener('wheel',e=>{e.preventDefault();e.stopPropagation();change((e.deltaY<0?1:-1)*(e.shiftKey?.5:.125));},{passive:false});
  el.addEventListener('keydown',e=>{if(['ArrowUp','ArrowDown','PageUp','PageDown','Home','End'].includes(e.key)){e.preventDefault();if(e.key==='Home')el.value=String(low);else if(e.key==='End')el.value='32';else change((e.key==='ArrowUp'||e.key==='PageUp'?1:-1)*(e.key.startsWith('Page')?1:e.shiftKey?.5:.125));sync();}});
  el.addEventListener('pointerdown',e=>{if(e.button!==0)return;e.preventDefault();const startY=e.clientY,startVal=Number(el.value)||0;el.setPointerCapture(e.pointerId);
   const move=ev=>{const delta=(startY-ev.clientY)/(ev.shiftKey?80:36);const value=Math.round((startVal+delta)*8)/8;el.value=String(Math.max(low,Math.min(MAX,value)));sync();};
   const finish=()=>{el.removeEventListener('pointermove',move);el.removeEventListener('pointerup',finish);el.removeEventListener('pointercancel',finish);};
   el.addEventListener('pointermove',move);el.addEventListener('pointerup',finish);el.addEventListener('pointercancel',finish);
  });
  new MutationObserver(()=>{el.setAttribute('aria-valuenow',el.value);}).observe(el,{attributes:true,attributeFilter:['value']});
 }
})();
