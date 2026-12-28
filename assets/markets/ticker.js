'use strict';
(()=>{
 const {t,$,stats,stamps,format,percent,spark,majors}=MarketData;
 const tickers={
  iran: majors,
  global:['eurusd','gbpusd','usdjpy','xau']
 };
 const titles={
  usd:'USD / Toman',eur:'EUR / Toman',gold:t('18K gold / g','Oro 18 kt / g'),ted:'TEDPIX',
  eurusd:'EUR/USD',gbpusd:'GBP/USD',usdjpy:'USD/JPY',xau:'XAU/USD'
 };
 const market=document.querySelector('.market-link').getAttribute('href');
 let group='iran';
 function update(){
  const list=$('tape-list');
  const active=[...list.children].indexOf(document.activeElement);
  list.innerHTML=tickers[group].map(k=>{
   const {v,chg}=stats(k);
   const iran=group==='iran',digits=iran?0:['xau','usdjpy'].includes(k)?2:4;
   const price=format(iran&&k!=='ted'?v/10:v,digits);
   const name=titles[k]+(k==='gold'?' · Toman':'');
   const title=k==='ted'&&MarketData.tedInfo?MarketData.tedInfo().note:stamps(k)+' '+t('Tehran','Teheran');
   return '<a href="'+market+'?symbol='+k+'" title="'+name+' · '+title+'"><span>'+name+'</span><b>'+price+'</b><em class="'+(chg>0?'rise':chg<0?'fall':'')+'">'+percent(chg)+'</em><small>'+stamps(k)+'</small>'+spark(k,false)+'</a>';
  }).join('');
  if(active!==-1)list.children[active].focus({preventScroll:true});
 }
 for(const b of document.querySelectorAll('[data-tape]')){
  b.addEventListener('click',()=>{
   group=b.dataset.tape;
   for(const x of document.querySelectorAll('[data-tape]'))x.setAttribute('aria-pressed',x===b);
   if(MarketData.current)update();
  });
 }
 if(document.querySelector('.dashboard'))document.addEventListener('market-data',update);
 else MarketData.start(update);
})();
