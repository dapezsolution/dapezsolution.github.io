'use strict';
(()=>{
 const {$,t,it,locale,format,flag,mark,stats,stamps,names,icons,spark,percent}=MarketData;
 const foreign=['usd','eur','gbp','aed'];
 const symbols={usd:'USD',eur:'EUR',gbp:'GBP',aed:'AED',toman:'Toman',rial:'IRR'};
 const currencies=Object.keys(symbols);
 const labels={toman:t('Iranian toman','Toman iraniano'),rial:t('Iranian rial','Rial iraniano')};
 const params=new URLSearchParams(location.search);
 let mode=['currency','gold','return','forex'].includes(params.get('mode'))?params.get('mode'):'currency';
 const field=(id,label,value,unit='')=>'<label class="calc-field"><span>'+label+'</span><span class="field-body"><input id="'+id+'" value="'+value+'" type="text" inputmode="decimal" maxlength="30" spellcheck="false" autocomplete="off">'+(unit?'<em>'+unit+'</em>':'')+'</span></label>';
 const picker=(id,label,chosen)=>'<label class="calc-field currency-pick"><span>'+label+'</span><span class="field-body"><span id="'+id+'-flag"></span><select id="'+id+'">'+currencies.map(code=>'<option value="'+code+'" '+(chosen===code?'selected':'')+'>'+symbols[code]+' · '+(labels[code]||names[code][1])+'</option>').join('')+'</select>'+icons('down')+'</span></label>';
 function number(id){
  const input=$(id);
  let raw=input.value.trim().replace(/[۰-۹]/g,d=>d.charCodeAt(0)-1776).replace(/[٠-٩]/g,d=>d.charCodeAt(0)-1632).replace(/٫/g,it?',':'.').replace(/٬/g,it?'.':',');
  const valid=it?/^(?:\d{1,3}(?:\.\d{3})+|\d+)(?:,\d{1,10})?$/:/^(?:\d{1,3}(?:,\d{3})+|\d+)(?:\.\d{1,10})?$/;
  const value=valid.test(raw)?Number(it?raw.replace(/\./g,'').replace(',','.'):raw.replace(/,/g,'')):NaN;
  const ok=Number.isFinite(value)&&value<=Number.MAX_SAFE_INTEGER&&(id!=='buy'||value>0)&&(id!=='fee'||value<=100);
  input.setAttribute('aria-invalid',String(!ok));
  if(!ok)throw new Error(id==='fee'?t('Enter a fee from 0 to 100%.','Inserisci una commissione tra 0 e 100%.'):id==='buy'?t('The purchase price must be positive.','Il prezzo di acquisto deve essere positivo.'):t('Enter a non-negative amount, such as 1,250.50.','Inserisci un importo positivo o zero, ad esempio 1.250,50.'));
  return value;
 }
 const renderNumber=(v,digits=2)=>v.toLocaleString(locale,{maximumFractionDigits:Math.abs(v)>0&&Math.abs(v)<.01?10:digits});
 function unitValue(k){
  if(k==='toman')return 10;
  if(k==='rial')return 1;
  if(!MarketData.current)throw new Error(t('Waiting for market prices…','In attesa delle quotazioni…'));
  return stats(k).v;
 }
 const rateString=(amount,k)=>renderNumber(amount)+ ' '+symbols[k];
 function forexForm(){
  const pairs=MarketData.fx;
  const select=(id,label,options)=>'<label class="calc-field">'+label+'<span class="field-body"><select id="'+id+'">'+options+'</select>'+icons('down')+'</span></label>';
  const options=pairs.map(k=>'<option value="'+k+'">'+k.slice(0,3).toUpperCase()+'/'+k.slice(3).toUpperCase()+'</option>').join('');
  $('entry').innerHTML='<div class="two-fields fx-inputs">'+
   select('pair',t('Currency pair','Coppia valutaria'),options)+
   select('side',t('Position','Posizione'),'<option value="long">'+t('Buy','Acquisto')+'</option><option value="short">'+t('Sell','Vendita')+'</option>')+
   field('opening',t('Entry price','Prezzo di apertura'),'')+
   field('closing',t('Exit price','Prezzo di chiusura'),'')+
   field('lots',t('Standard lots','Lotti standard'),'1')+
   field('costs',t('Total costs','Costi totali'),'0')+'</div><button id="use-rate" type="button" disabled></button>';
  $('formula').textContent=t('One standard lot is 100,000 base currency units. Net P/L is the signed price change times units, less costs in the quote currency. One pip is 0.01 for USD/JPY and 0.0001 otherwise. The exit price is hypothetical.','Un lotto standard equivale a 100.000 unità della valuta base. Il risultato netto è la variazione di prezzo, con segno in base alla posizione, moltiplicata per le unità, meno i costi nella valuta quotata. Un pip vale 0,01 per USD/JPY e 0,0001 per le altre coppie. Il prezzo di chiusura è ipotetico.');
  $('pair').onchange=()=>{
   $('opening').value=$('closing').value='';
   $('costs').value='0';
   forexOutput();
  };
  $('use-rate').onclick=()=>{
   $('opening').value=renderNumber(stats($('pair').value).v,6);
   forexOutput();
  };
 }
 function forexOutput(){
  const pair=$('pair').value, currency=pair.slice(3).toUpperCase();
  const pip=currency==='JPY'?0.01:0.0001;
  const quote=MarketData.current?stats(pair).v:null;
  const rate=$('use-rate');
  rate.disabled=!(quote>0);
  rate.textContent=rate.disabled?t('Quote unavailable','Quotazione non disponibile'):t('Use as entry price','Usa come prezzo di apertura')+' · '+renderNumber(quote,6);
  $('quote-time').textContent=quote?stamps(pair):'';
  $('open-chart').hidden=false;
  $('open-chart').href='markets.html?symbol='+pair;
  $('result-label').textContent=t('Net profit or loss','Utile o perdita netti')+' · '+currency;
  $('costs').closest('label').firstChild.textContent=t('Total costs','Costi totali')+' ('+currency+')';
  $('validation').hidden=true;
  $('result').textContent='—';
  $('equation').textContent='';
  if(!$('opening').value||!$('closing').value){
   $('equation').textContent=t('Enter entry and exit prices to calculate the result.','Inserisci i prezzi di apertura e chiusura per calcolare il risultato.');
   return;
  }
  try{
   const start=number('opening'),end=number('closing'),lots=number('lots'),costs=number('costs');
   if(Math.min(start,end,lots)<=0)throw new Error(t('Prices and lots must be positive.','Prezzi e lotti devono essere positivi.'));
   const delta=(end-start)*($('side').value==='long'?1:-1);
   const units=lots*100000;
   const net=delta*units-costs;
   const answer=renderNumber(Math.abs(net)<1e-8?0:net)+' '+currency;
   $('result').textContent=answer;
   $('result').classList.toggle('compact',answer.length>19);
   $('equation').textContent=renderNumber(delta/pip)+' pip · '+renderNumber(units*pip,4)+' '+currency+'/pip';
  }catch(err){
   $('validation').textContent=err.message;
   $('validation').hidden=false;
  }
 }
 function output(){
  if(mode==='forex'){
   document.querySelector('[data-language]').search='?mode=forex';
   if(location.search!=='?mode=forex')window.history.replaceState(null,'','?mode=forex');
   return forexOutput();
  }
  const src=mode==='currency'?$('from').value:'gold';
  const dst=mode!=='return'?$('to').value:null;
  const refs=mode==='return'?[]:[...new Set([src,dst].filter(k=>k==='gold'||foreign.includes(k)))];
  const currencyMode=mode==='currency';
  const qp=new URLSearchParams({mode});
  if(currencyMode)qp.set('from',src);
  if(dst)qp.set('to',dst);
  document.querySelector('[data-language]').search=qp;
  if(location.search!=='?'+qp)window.history.replaceState(null,'','?'+qp);
  for(const select of $('entry').querySelectorAll('select')){
   const k=select.value;
   $(select.id+'-flag').innerHTML=foreign.includes(k)?mark(k):flag('IR');
  }
  const chart=$('open-chart');
  chart.hidden=!refs.length;
  if(refs.length)chart.href='markets.html?symbol='+refs[0]+'&unit='+([src,dst].includes('rial')?'rial':'toman');
  $('validation').hidden=true;
  $('result-label').textContent=currencyMode?t('Estimated amount received','Importo stimato'):mode==='gold'?t('Estimated metal value','Valore stimato del metallo'):t('Net profit or loss','Utile o perdita netti');
  $('quote-time').textContent=MarketData.current?refs.map(k=>names[k][0]+' · '+stamps(k)).join('  /  '):'';
  try{
   let answer,detail;
   if(mode==='return'){
    const buy=number('buy'),sell=number('sell'),units=number('quantity'),fee=number('expenses');
    const invested=buy*units;
    if(!invested)throw new Error(t('Quantity must be positive.','La quantità deve essere positiva.'));
    const net=(sell-buy)*units-fee;
    answer=renderNumber(net);
    detail=t('Net return','Rendimento netto')+'  '+percent(100*net/invested)+'  ·  '+t('Initial cost','Costo iniziale')+'  '+renderNumber(invested);
   }else{
    const amount=number('amount');
    const fee=currencyMode?number('fee'):0;
    const rate=unitValue(src)/unitValue(dst);
    const gross=amount*rate;
    answer=rateString(gross*(1-fee/100),dst);
    detail='1 '+(currencyMode?symbols[src]:t('g of 18K gold','g di oro 18 kt'))+' = '+rateString(rate,dst);
    if(fee)detail+='  ·  '+t('Fee','Commissione')+' '+rateString(gross*fee/100,dst);
   }
   $('result').textContent=answer;
   $('result').classList.toggle('compact',answer.length>19);
   $('equation').textContent=detail;
  }catch(err){
   $('result').textContent='—';
   $('equation').textContent='';
   $('validation').textContent=err.message;
   $('validation').hidden=false;
  }
 }
 function setup(next,from='usd',to='toman'){
  mode=next;
  for(const b of document.querySelectorAll('[data-mode]'))b.setAttribute('aria-pressed',b.dataset.mode===mode);
  const entry=$('entry');
  if(mode==='forex'){forexForm()}else if(mode==='currency'){
   entry.innerHTML=field('amount',t('Amount','Importo'),'100')+'<div class="from-to">'+picker('from',t('From','Da'),from)+'<button id="swap" type="button" aria-label="'+t('Swap currencies','Inverti valute')+'"><svg class="icon" viewBox="0 0 24 24" aria-hidden="true"><path d="M3 7h17l-4-4M21 17H4l4 4"/></svg></button>'+picker('to',t('To','A'),to)+'</div><div class="fee">'+field('fee',t('Exchange fee','Commissione di cambio'),'0','%')+'</div>';
   $('swap').onclick=()=>{const prev=$('from').value;$('from').value=$('to').value;$('to').value=prev;output()};
   $('formula').textContent=t('Each currency is valued in Iranian rials at Tehran’s free-market rate. We divide the two rates and deduct your fee from the converted amount.','Usiamo i cambi in rial sul mercato libero di Teheran. Dividiamo i due tassi e sottraiamo la commissione dall’importo convertito.');
  }else if(mode==='gold'){
   entry.innerHTML=field('amount',t('Weight of 18K gold','Peso dell’oro 18 kt'),'10','g')+picker('to',t('Show value in','Mostra valore in'),to);
   $('formula').textContent=t('We multiply the weight by Tehran’s 18K price per gram. The estimate excludes dealer margins, workmanship and taxes.','Moltiplichiamo il peso per la quotazione al grammo dell’oro a 18 kt a Teheran. La stima esclude margini, lavorazione e imposte.');
  }else{
   entry.innerHTML='<div class="two-fields">'+field('buy',t('Buy price per unit','Prezzo di acquisto'),'100')+field('sell',t('Sell price per unit','Prezzo di vendita'),'120')+field('quantity',t('Quantity','Quantità'),'10')+field('expenses',t('Total fees','Spese totali'),'0')+'</div>';
   $('formula').textContent=t('Use one currency throughout. We subtract total fees from the price difference times quantity, then divide by the initial purchase cost for the return.','Usa la stessa valuta per tutti gli importi. Sottraiamo le spese alla differenza di prezzo moltiplicata per la quantità e dividiamo il risultato per il costo iniziale.');
  }
  output();
 }
 function refresh(){
  $('presets').innerHTML=[...foreign,'gold'].map(k=>{
   const {v,chg}=stats(k);
   return '<button type="button" class="rate" data-preset="'+k+'">'+mark(k)+'<span>'+names[k][0]+(k==='gold'?' / g':'')+'<small>'+stamps(k)+'</small></span>'+spark(k,false)+'<b>'+format(v/10)+'<small class="'+(chg<0?'loss':'gain')+'">'+percent(chg)+'</small></b></button>';
  }).join('');
  output();
 }
 for(const b of document.querySelectorAll('[data-mode]'))b.onclick=()=>{if(b.dataset.mode!==mode)setup(b.dataset.mode)};
 $('entry').addEventListener('input',output);
 $('calc-form').onsubmit=e=>{e.preventDefault();output()};
 $('presets').onclick=e=>{
  const b=e.target.closest('[data-preset]');
  if(!b)return;
  const k=b.dataset.preset;
  if(k==='gold')setup('gold');
  else if(mode!=='currency')setup('currency',k);
  else{$('from').value=k;$('to').value='toman';output()}
  if(innerWidth<940)$('calc-form').scrollIntoView({block:'center'});
 };
 const valid=(k,d)=>currencies.includes(params.get(k))?params.get(k):d;
 setup(mode,valid('from','usd'),valid('to','toman'));
 MarketData.start(()=>{
  document.dispatchEvent(new Event('market-data'));
  refresh();
 });
})();
