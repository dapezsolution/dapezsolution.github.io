'use strict';
(()=>{
 const {t,$}=MarketData;
 const buttons=document.querySelectorAll('[data-filter]');
 const stories=document.querySelectorAll('[data-topic]');
 function filter(topic){
  let n=0;
  for(const b of buttons)b.setAttribute('aria-pressed',String(b.dataset.filter===topic));
  for(const story of stories){
   story.hidden=topic!=='all'&&story.dataset.topic!==topic;
   if(!story.hidden)n++;
  }
  document.querySelector('.stories').classList.toggle('solo',n===1);
  $('count').textContent=n+' '+(n===1?t('story','notizia'):t('stories','notizie'));
  const hash=topic==='all'?'':'#'+topic;
  document.querySelector('[data-language]').hash=hash;
  window.history.replaceState(null,'',location.pathname+hash);
 }
 for(const b of buttons)b.onclick=()=>filter(b.dataset.filter);
 filter([...buttons].find(b=>'#'+b.dataset.filter===location.hash)?.dataset.filter||'all');
})();
