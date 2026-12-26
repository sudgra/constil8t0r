
(()=>{
 const ua=navigator.userAgent||'', platform=navigator.userAgentData?.platform||navigator.platform||'';
 const appleMobile=/iPhone|iPad|iPod/i.test(ua)||(/Mac/i.test(platform)&&navigator.maxTouchPoints>1);
 const isWindows=!appleMobile&&(/Windows/i.test(ua)||/^Win/i.test(platform));
 if(isWindows)document.documentElement.classList.add('constil-windows');
})();
