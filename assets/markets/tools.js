'use strict';
(()=>{
 const {$,loadData}=MarketData;
 function menu(open){
  $('hamb').setAttribute('aria-expanded',String(open));
  $('nav').classList.toggle('open',open);
 }
 $('hamb').onclick=()=>menu(!$('nav').classList.contains('open'));
 document.addEventListener('keydown',e=>{if(e.key==='Escape')menu(false)});
 document.addEventListener('click',e=>{if(!e.target.closest('header'))menu(false)});
 if($('refresh'))$('refresh').onclick=loadData;
})();
