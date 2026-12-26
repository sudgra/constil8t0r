
(()=>{
  // Owner configuration: paste your verified HTTPS contribution page here. Leave blank for feedback-only beta.
  const contributionURL = window.CONSTIL_RELEASE.donationURL;
  function safeContributionURL(raw){try{const u=new URL(raw);return u.protocol==='https:'&&u.hostname&&!u.username&&!u.password?u.href:null}catch{return null}}
  const feedback=document.getElementById('play211Feedback');
  if(!feedback)return;
  const community=document.createElement('div');community.id='betaCommunity';
  feedback.before(community);community.append(feedback);
  const button=document.createElement('button');button.type='button';button.className='beta-support';button.textContent='Donate';button.setAttribute('aria-haspopup','dialog');button.setAttribute('aria-controls','betaSupportDialog');community.append(button);
  const dialog=document.createElement('dialog');dialog.id='betaSupportDialog';dialog.setAttribute('aria-labelledby','betaSupportTitle');
  dialog.innerHTML='<h2 id="betaSupportTitle">Support independent sound experiments</h2><p>constil8t0R is an independently developed instrument exploring sound, interaction and emergent musical systems.</p><p>If you enjoy it, you can help support its continued development. Keep exploring for free.</p><div id="betaSupportDestination"></div><button type="button" autofocus>Close</button>';
  const destination=dialog.querySelector('#betaSupportDestination'),url=safeContributionURL(contributionURL);
  if(url){const link=document.createElement('a');link.href=url;link.target='_blank';link.rel='noopener noreferrer';link.textContent='Leave a small contribution';destination.append(link)}
  else{const note=document.createElement('p');note.textContent='Support through the itch.io project page using its optional payment feature. If you opened the instrument elsewhere, the donation link will be available when the itch.io page is published. Feedback is always welcome.';destination.append(note)}
  document.body.append(dialog);
  button.addEventListener('click',()=>{if(!dialog.open)dialog.showModal()});
  dialog.querySelector('button').addEventListener('click',()=>dialog.close());
  dialog.addEventListener('close',()=>button.focus());
  for(const name of ['keydown','keyup','keypress'])dialog.addEventListener(name,e=>e.stopPropagation());
})();
