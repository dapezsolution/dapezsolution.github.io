'use strict';
(()=>{
 const {$,t,it,locale,format,flag,mark,stats,stamps,names,icons,spark,percent}=MarketData;
 const foreign=['usd','eur','gbp','aed'];
 const symbols={usd:'USD',eur:'EUR',gbp:'GBP',aed:'AED',toman:'Toman',rial:'IRR'};
 const currencies=Object.keys(symbols);
 const labels={toman:t('Iranian toman','Toman iraniano'),rial:t('Iranian rial','Rial iraniano')};
 const dedicated=location.pathname.endsWith('/forex-calculator.html');
 const params=new URLSearchParams(location.search);
 let mode=dedicated?'forex':['currency','gold','return','forex'].includes(params.get('mode'))?params.get('mode'):'currency';
 const field=(id,label,value,unit='')=>'<label class="calc-field"><span>'+label+'</span><span class="field-body"><input id="'+id+'" value="'+value+'" type="text" inputmode="decimal" maxlength="30" spellcheck="false" autocomplete="off">'+(unit?'<em>'+unit+'</em>':'')+'</span></label>';
 const picker=(id,label,chosen)=>'<label class="calc-field currency-pick"><span>'+label+'</span><span class="field-body"><span id="'+id+'-flag"></span><select id="'+id+'">'+currencies.map(code=>'<option value="'+code+'" '+(chosen===code?'selected':'')+'>'+symbols[code]+' · '+(labels[code]||names[code][1])+'</option>').join('')+'</select>'+icons('down')+'</span></label>';
 function number(id){
  const input=$(id);
  let raw=input.value.trim().replace(/[۰-۹]/g,d=>d.charCodeAt(0)-1776).replace(/[٠-٩]/g,d=>d.charCodeAt(0)-1632).replace(/٫/g,it?',':'.').replace(/٬/g,it?'.':',');
  const negative=id==='move'&&/^[-−]/.test(raw);
  if(negative)raw=raw.slice(1);
  const valid=it?/^(?:\d{1,3}(?:\.\d{3})+|\d+)(?:,\d{1,10})?$/:/^(?:\d{1,3}(?:,\d{3})+|\d+)(?:\.\d{1,10})?$/;
  const value=valid.test(raw)?Number(it?raw.replace(/\./g,'').replace(',','.'):raw.replace(/,/g,'')):NaN;
  const ok=Number.isFinite(value)&&value<=Number.MAX_SAFE_INTEGER&&(id!=='buy'||value>0)&&(id!=='fee'||value<=100);
  input.setAttribute('aria-invalid',String(!ok));
  if(!ok)throw new Error(id==='move'?t('Enter a number of pips.','Inserisci il numero di pip.'):id==='fee'?t('Enter a fee from 0 to 100%.','Inserisci una commissione tra 0 e 100%.'):id==='buy'?t('The purchase price must be positive.','Il prezzo di acquisto deve essere positivo.'):t('Enter a non-negative amount, such as 1,250.50.','Inserisci un importo positivo o zero, ad esempio 1.250,50.'));
  return negative?-value:value;
 }
 const renderNumber=(v,digits=2)=>v.toLocaleString(locale,{maximumFractionDigits:Math.abs(v)>0&&Math.abs(v)<.01?10:digits});
 function unitValue(k){
  if(k==='toman')return 10;
  if(k==='rial')return 1;
  if(!MarketData.current)throw new Error(t('Waiting for market prices…','In attesa delle quotazioni…'));
  return stats(k).v;
 }
 const rateString=(amount,k)=>renderNumber(amount)+ ' '+symbols[k];
 const instruments=[
  [t('Metals','Metalli'),[['xau',t('Gold','Oro')+' · XAU/USD','USD','oz',100],['xag',t('Silver','Argento')+' · XAG/USD','USD','oz',5000]]],
  [t('Oil','Petrolio'),[['brent','Brent','USD','bbl',1000],['wti','WTI · West Texas Intermediate','USD','bbl',1000]]],
  [t('US indices','Indici USA'),[['spx','S&P 500','USD'],['ndx','Nasdaq 100','USD'],['dji','Dow Jones 30','USD'],['rut','Russell 2000','USD']]],
  [t('European indices','Indici europei'),[['sx5e','EURO STOXX 50','EUR'],['dax','DAX 40','EUR'],['cac','CAC 40','EUR'],['ftse','FTSE 100','GBP'],['mib','FTSE MIB','EUR'],['ibex','IBEX 35','EUR'],['smi','SMI','CHF']]],
  [t('Japanese indices','Indici giapponesi'),[['n225','Nikkei 225','JPY'],['topix','TOPIX','JPY']]]
 ];
 const contracts=new Map(instruments.flatMap(([,rows])=>rows.map(([id,label,currency,unit,size])=>[id,{currency,unit,size}])));
 const tvSymbols={
  xag:'OANDA:XAGUSD',wti:'TVC:USOIL',spx:'SP:SPX',ndx:'NASDAQ:NDX',dji:'DJ:DJI',
  rut:'TVC:RUT',sx5e:'TVC:SX5E',dax:'XETR:DAX',cac:'EURONEXT:PX1',ftse:'TVC:UKX',
  mib:'TVC:FTMIB',ibex:'BME:IBC',smi:'SIX:SMI',n225:'TVC:NI225',topix:'TSE:TOPIX'
 };
 const quoteFile='calculator-prices.json';
 const bundled=new URL(quoteFile,document.currentScript.src);
 const published=new URL(quoteFile,'https://raw.githubusercontent.com/dapezsolution/dapezsolution.github.io/market-data/assets/markets/');
 const references=new Map();
 let autoEntry=true,loading=false;
 function fresh(row){
  if(!row||!Number.isFinite(row.value)||row.value<=0||!/^\d{4}-\d{2}-\d{2}$/.test(row.date)||!/^[a-z0-9-]+$/.test(row.profile))return false;
  const age=Date.now()-Date.parse(row.date+'T00:00:00+03:30');
  return age>=0&&age<5*86400000;
 }
 async function loadReferences(){
  if(loading||(mode!=='forex'&&!$('rate-group'))||document.hidden)return;
  loading=true;
  const urls=['dapezsolutions.com','www.dapezsolutions.com','dapezsolution.github.io'].includes(location.hostname)?[bundled,published]:[bundled];
  try{
   await Promise.allSettled(urls.map(async url=>{
    const response=await fetch(url,{cache:'no-store',credentials:'omit',signal:AbortSignal.timeout(9000)});
    if(!response.ok)return;
    const rows=await response.json();
    for(const key of Object.keys(tvSymbols)){
     const row=rows[key],old=references.get(key);
     if(fresh(row)&&(!old||row.date>old.date||(row.date===old.date&&url===published)))references.set(key,row);
    }
    if(mode==='forex')forexOutput();
   }));
  }finally{
   loading=false;
   internationalRates();
   if(mode==='forex')forexOutput();
  }
 }
 setInterval(loadReferences,60000);
 document.addEventListener('visibilitychange',loadReferences);
 function applyReference(pair){
  const row=references.get(pair),input=$('opening'),source=$('quote-time');
  const rate=$('use-rate');
  rate.hidden=false;
  rate.disabled=!fresh(row);
  source.replaceChildren();
  if(rate.disabled){
   if(autoEntry)input.value='';
   rate.textContent=loading?t('Checking prices…','Verifica prezzi…'):t('No recent price available','Nessun prezzo recente disponibile');
   return;
  }
  const value=renderNumber(row.value,6);
  if(autoEntry)input.value=value;
  const broker={rut:'OANDA US2000',mib:'IC Markets IT40',ftse:'Pepperstone UK100'}[pair];
  const link=document.createElement('a');
  link.href='https://www.tgju.org/profile/'+row.profile;
  link.target='_blank';
  link.rel='noopener';
  link.textContent='TGJU · '+(broker?broker+' · ':'')+row.date;
  source.append(link);
  rate.textContent=(autoEntry?t('Auto entry','Prezzo automatico'):t('Restore automatic price','Ripristina prezzo automatico'))+' · '+value;
 }
 function showTradingView(){
  const key=$('pair').value;
  const comparison={spx:'FOREXCOM:SPXUSD',ndx:'FOREXCOM:NSXUSD',dji:'FOREXCOM:DJI',
   rut:'OANDA:US2000USD',sx5e:'OANDA:EU50EUR',ftse:'OANDA:UK100GBP',
   mib:'ICMARKETS:IT40',n225:'OANDA:JP225USD'}[key];
  const symbol=comparison||tvSymbols[key];
  const host=$('tv-price');
  host.replaceChildren();
  host.hidden=!symbol;
  if(!symbol)return;
  const container=document.createElement('div');
  container.className='tradingview-widget-container';
  const widget=document.createElement('div');
  widget.className='tradingview-widget-container__widget';
  const credit=document.createElement('div');
  credit.className='tradingview-widget-copyright';
  const link=document.createElement('a');
  link.href='https://www.tradingview.com/symbols/'+symbol.replace(':','-')+'/';
  link.target='_blank';
  link.rel='noopener nofollow';
  link.textContent=symbol+' '+t('on TradingView','su TradingView')+' ↗';
  credit.append(link);
  const script=document.createElement('script');
  script.src='https://s3.tradingview.com/external-embedding/embed-widget-single-quote.js';
  script.async=true;
  script.textContent=JSON.stringify({symbol,width:'100%',isTransparent:true,
   colorTheme:matchMedia('(prefers-color-scheme: dark)').matches?'dark':'light',locale:it?'it':'en'});
  const note=document.createElement('small');
  note.textContent=t('TradingView is for display. Entry uses the latest available TGJU daily reference, which may differ. Check the date.',
   'TradingView è solo per la consultazione. Il prezzo di apertura usa il dato giornaliero TGJU e può differire. Controlla la data.');
  if(key==='topix'){
   host.append(link);
   note.textContent=t('TOPIX opens on TradingView. Entry uses the dated TGJU reference.',
    'TOPIX si apre su TradingView. Il prezzo di apertura usa il dato giornaliero di TGJU.');
   host.append(document.createElement('br'),note);
   return;
  }
  if(comparison)note.textContent=t('Broker CFD for comparison only. ','CFD del broker a scopo di confronto. ')+note.textContent;
  container.append(widget,credit);
  host.append(container,note);
  container.append(script);
 }
 const extraPairs=['nzdusd','eurgbp','eurjpy','gbpjpy','eurchf','audjpy','cadjpy','gbpchf','euraud','eurcad','audnzd','chfjpy','nzdjpy'];
 const otherPairs=['usdcnh','usdhkd','usdsgd'];
 const manual=new Set([...extraPairs,...otherPairs]);
 const pipSize=currency=>currency==='JPY'?0.01:0.0001;
 function quickOutput(pair,spec,currency){
  $('quote-time').textContent='';
  $('contract-note').hidden=$('open-chart').hidden=$('use-rate').hidden=true;
  $('validation').hidden=true;
  $('result-label').textContent=t('Value','Valore')+' · '+currency;
  $('result').textContent='—';
  $('equation').textContent='';
  const base=pair.slice(0,3).toUpperCase();
  $('pip-info').textContent=spec?
   t('Example settings. Check pip size and contract with your broker.','Valori di esempio. Verifica pip e contratto con il broker.'):
   '1 '+t('lot','lotto')+' = '+renderNumber(100000)+' '+base+' · 1 pip = '+renderNumber(pipSize(currency),6)+' '+currency;
  $('formula').textContent=t('Gross result in quote currency = signed pips × pip size × lots × contract size.','Risultato lordo nella valuta quotata = pip con segno × dimensione del pip × lotti × contratto.');
  try{
   const lots=number('lots'),count=number('move'),size=spec?number('multiplier'):100000;
   const pip=spec?number('pip-size'):pipSize(currency);
   if(Math.min(lots,size,pip)<=0)throw Error(t('Lots, contract and pip size must be positive.','Lotti, contratto e dimensione del pip devono essere positivi.'));
   const value=pip*lots*size;
   const amount=value*count;
   if(Math.max(value,Math.abs(amount))>Number.MAX_SAFE_INTEGER)throw Error(t('Value too large.','Valore troppo grande.'));
   const fmt=n=>n&&Math.abs(n)<1e-8?n.toExponential(3):renderNumber(n||0,8);
   const answer=fmt(amount)+' '+currency;
   $('result').textContent=answer;
   $('result').classList.toggle('compact',answer.length>19);
   $('equation').textContent='1 pip = '+fmt(pip)+' · '+fmt(value)+' '+currency+'/pip';
  }catch(e){
   $('validation').textContent=e.message;
   $('validation').hidden=false;
  }
 }
 function forexForm(){
  if(!$('fx-visibility')){
   const style=document.createElement('style');
   style.id='fx-visibility';
   style.textContent='#calc-form [hidden]{display:none!important}#entry .fx-inputs>*{min-width:0}#entry .fx-inputs select{max-width:100%}#result{overflow-wrap:anywhere}';
   document.head.append(style);
  }
  const pairs=MarketData.fx;
  const select=(id,label,options)=>'<label class="calc-field">'+label+'<span class="field-body"><select id="'+id+'">'+options+'</select>'+icons('down')+'</span></label>';
  const pairOptions=list=>list.map(k=>'<option value="'+k+'">'+k.slice(0,3).toUpperCase()+'/'+k.slice(3).toUpperCase()+(k==='usdcnh'?t(' · Offshore yuan',' · Yuan offshore'):'')+'</option>').join('');
  const options=pairOptions([...pairs,...extraPairs])+'</optgroup><optgroup label="'+t('Other important pairs','Altre coppie importanti')+'">'+pairOptions(otherPairs);
  $('entry').innerHTML='<div class="two-fields fx-inputs">'+
   select('pair',t('Instrument','Strumento'),'<optgroup label="Forex">'+options+'</optgroup>'+instruments.map(([group,rows])=>'<optgroup label="'+group+'">'+rows.map(([key,label])=>'<option value="'+key+'">'+label+'</option>').join('')+'</optgroup>').join(''))+
   select('side',t('Position','Posizione'),'<option value="long">'+t('Buy','Acquisto')+'</option><option value="short">'+t('Sell','Vendita')+'</option>')+
   '<div id="tv-price" style="grid-column:1/-1;min-width:0" hidden></div>'+
   field('opening',t('Entry price','Prezzo di apertura'),'')+
   field('closing',t('Exit price','Prezzo di chiusura'),'')+
   field('lots',t('Standard lots','Lotti standard'),'1')+
   field('multiplier','','1')+
   field('costs',t('Total costs','Costi totali'),'0')+'</div><small id="contract-note" hidden>'+t('Example contract size. Adjust it to match your broker before using the result.','Dimensione del contratto di esempio. Adattala alle specifiche del broker prima di usare il risultato.')+'</small><button id="use-rate"  type="button" disabled></button>';
  $('formula').textContent=t('One standard lot is 100,000 base currency units. Net P/L is the signed price change times units, less costs in the quote currency. One pip is 0.01 for JPY quotes and 0.0001 otherwise. The exit price is hypothetical.','Un lotto standard equivale a 100.000 unità della valuta base. Il risultato netto è la variazione di prezzo, con segno in base alla posizione, moltiplicata per le unità, meno i costi nella valuta quotata. Un pip vale 0,01 per le coppie quotate in JPY e 0,0001 per le altre coppie. Il prezzo di chiusura è ipotetico.');
  const btn=(id,label)=>'<button type="button" id="'+id+'" style="flex:1;min-width:0;min-height:44px;padding:7px;border:1px solid #7592b0;border-radius:8px;cursor:pointer;font:inherit">'+label+'</button>';
  const row=items=>'<div style="display:flex;gap:6px;grid-column:1/-1">'+items+'</div>';
  $('entry').insertAdjacentHTML('afterbegin',row(btn('prices',t('Entry & exit','Apertura e chiusura'))+btn('quick-pip',t('Quick pip calculator','Calcolo rapido pip'))));
  $('lots').closest('label').insertAdjacentHTML('afterend',
   field('move',t('Move (pips)','Movimento (pip)'),'50')+
   '<small style="grid-column:1/-1" id="pip-info"></small>'+
   field('pip-size',t('Price change per pip','Variazione per pip'),''));
  function press(id,on){
   const b=$(id);
   b.setAttribute('aria-pressed',String(on));
   b.style.background=on?'#164873':'#f0f5fa';
   b.style.color=on?'white':'#15334c';
  }
  function switchView(quick){
   press('prices',!quick);
   press('quick-pip',quick);
   for(const id of ['opening','closing','side','costs'])$(id).closest('label').hidden=quick;
   $('move').closest('label').hidden=!quick;
   $('pip-info').hidden=!quick;
   $('pip-size').closest('label').hidden=!quick||!contracts.has($('pair').value);
   $('tv-price').style.display=quick?'none':'';
   if(!quick)$('formula').textContent=priceFormula;
  }
  let priceFormula;
  for(const id of ['prices','quick-pip'])$(id).onclick=()=>{switchView(id==='quick-pip');forexOutput()};
  const fxFormula=$('formula').textContent;
  function configure(){
   autoEntry=true;
   showTradingView();
   const spec=contracts.get($('pair').value);
   const size=$('multiplier');
   size.closest('label').hidden=!spec;
   $('pip-size').value=renderNumber(spec?.unit?( $('pair').value==='xag'?0.001:0.01):1,5);
   size.value=String(spec?.size||1);
   $('lots').closest('label').firstChild.textContent=spec?t('Lots / contracts','Lotti / contratti'):t('Standard lots','Lotti standard');
   if(!spec){$('formula').textContent=fxFormula;return}
   size.closest('label').firstChild.textContent=spec.unit==='oz'?t('Troy ounces per lot','Once troy per lotto'):spec.unit==='bbl'?t('Barrels per lot','Barili per lotto'):spec.currency+t(' per point per lot',' per punto per lotto');
   $('formula').textContent=t('Net result = signed price change × lots × contract multiplier − costs. The multiplier is an example. Check your broker’s contract before calculating.','Risultato netto = variazione di prezzo con segno × lotti × moltiplicatore − costi. Il moltiplicatore è un esempio. Verifica le condizioni del contratto con il broker.');
  }
  if(dedicated&&(pairs.includes(params.get('pair'))||manual.has(params.get('pair'))||contracts.has(params.get('pair')))){
   $('pair').value=params.get('pair');
   document.querySelector('[data-language]').search='?pair='+$('pair').value;
  }
  configure();
  priceFormula=$('formula').textContent;
  switchView(false);
  $('pair').onchange=()=>{
   configure();
   priceFormula=$('formula').textContent;
   switchView($('quick-pip').getAttribute('aria-pressed')==='true');
   $('opening').value=$('closing').value='';
   $('costs').value='0';
   forexOutput();
  };
  $('opening').oninput=()=>{autoEntry=false};
  loadReferences();
  $('use-rate').onclick=()=>{
   if(tvSymbols[$('pair').value]){autoEntry=true;forexOutput();return}
   $('opening').value=renderNumber(stats($('pair').value).v,6);
   forexOutput();
  };
 }
 function forexOutput(){
  const pair=$('pair').value, spec=contracts.get(pair), currency=spec?.currency||pair.slice(3).toUpperCase();
  if($('quick-pip').getAttribute('aria-pressed')==='true')return quickOutput(pair,spec,currency);
  const pip=pipSize(currency);
  const supported=(!spec&&!manual.has(pair))||pair==='xau'||pair==='brent';
  const quote=supported&&MarketData.current?stats(pair).v:null;
  const rate=$('use-rate');
  rate.hidden=!supported;
  rate.disabled=!(quote>0);
  $('contract-note').hidden=!spec;
  rate.textContent=rate.disabled?t('Enter prices manually','Inserisci i prezzi manualmente'):t('Use as entry price','Usa come prezzo di apertura')+' · '+renderNumber(quote,6);
  $('quote-time').textContent=quote?stamps(pair):'';
  if(manual.has(pair)){
   rate.hidden=false;
   $('quote-time').textContent=t('Manual prices only','Solo prezzi manuali');
   $('open-chart').removeAttribute('href');
  }else if(!supported)applyReference(pair);
  $('open-chart').hidden=!supported;
  if(supported)$('open-chart').href='markets.html?symbol='+pair;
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
   const multiplier=spec?number('multiplier'):100000;
   if(!multiplier)throw new Error(t('Enter a positive multiplier.','Inserisci un moltiplicatore positivo.'));
   const units=lots*multiplier;
   const net=delta*units-costs;
   const answer=renderNumber(Math.abs(net)<1e-8?0:net)+' '+currency;
   $('result').textContent=answer;
   $('result').classList.toggle('compact',answer.length>19);
   $('equation').textContent=spec?renderNumber(delta,6)+' × '+renderNumber(units,6)+' − '+renderNumber(costs,6)+' '+currency:renderNumber(delta/pip)+' pip · '+renderNumber(units*pip,4)+' '+currency+'/pip';
  }catch(err){
   $('validation').textContent=err.message;
   $('validation').hidden=false;
  }
 }
 function output(){
  if(mode==='forex'){
   if(dedicated)return forexOutput();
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
 const favoriteKey='dapez.international.favorites.v1';
 let favorites=new Set(), memoryOnly=false, lastRates=null;
 function readFavorites(){
  if(memoryOnly)return;
  try{
   const ids=JSON.parse(localStorage.getItem(favoriteKey)||'[]');
   if(Array.isArray(ids))favorites=new Set(ids.filter(id=>typeof id==='string'));
  }catch{memoryOnly=true;}
 }
 function internationalRates(){
  const group=$('rate-group');
  if(!group)return;
  const selected=group.value;
  const note=selected==='favorites'?t('Indicative quotes · Tehran time where shown · links marked Chart open TradingView.','Quotazioni indicative · ora di Teheran se indicata · Grafico apre TradingView.'):
   selected==='bonds'?t('US Treasury yields (%) · TradingView charts only','Rendimenti Treasury USA (%) · solo grafici TradingView'):
   selected==='crypto'?t('BTC reference · TGJU · Tehran time. TradingView charts only.','BTC indicativo · TGJU · ora di Teheran. Solo grafici TradingView.'):
   t('Indicative TGJU quotes · Tehran time where available · may be delayed','Quotazioni indicative TGJU · ora di Teheran se disponibile · possibili ritardi');
  $('rate-source').textContent=note+(memoryOnly?t(' · Favorites only on this page',' · Preferiti solo in questa pagina'):'');
  const groups={
   fx:[...MarketData.fx,...manual].map(id=>[id,id.slice(0,3).toUpperCase()+'/'+id.slice(3).toUpperCase()+(id==='usdcnh'?' · Offshore':'')]),
   indices:instruments.slice(2).flatMap(([,rows])=>rows),
   metals:instruments[0][1],energy:instruments[1][1],
   bonds:[['US02Y',t('US 2-year yield','Rendimento USA 2 anni')],['US10Y',t('US 10-year yield','Rendimento USA 10 anni')]],
   crypto:[['btc','BTC/USD'],['eth','ETH/USD']]
  };
  const missing=t('Quote unavailable','Prezzo non disponibile');
  const rows=Object.entries(groups).flatMap(([kind,list])=>
   list.map(([id,label])=>({id,label,kind,saved:favorites.has(id)})))
   .filter(row=>selected==='favorites'?row.saved:row.kind===selected)
   .sort((a,b)=>Number(b.saved)-Number(a.saved));
  const html=rows.map(({id,label,kind,saved})=>{
   const chart=kind==='bonds'||kind==='crypto';
   const spec=contracts.get(id);
   let price,stamp;
   if(tvSymbols[id]){
    const row=references.get(id);
    if(fresh(row)){price=row.value;stamp=row.date;}
   }else if(MarketData.current&&(MarketData.fx.includes(id)||['xau','brent','btc'].includes(id))){
    const {v,date}=stats(id);
    const clock=stamps(id).split(' · ')[1];
    if(Number.isFinite(v)&&v>0&&date){price=v;stamp=date+(clock?' · '+clock:'');}
   }
   const unit=kind==='bonds'?t('Yield %','Rendimento %'):kind==='indices'?t('points','punti'):
    spec?.unit==='oz'?t('USD / troy oz','USD / oncia troy'):spec?.unit==='bbl'?t('USD / barrel','USD / barile'):
    kind==='crypto'?'USD / '+id.toUpperCase():id.slice(3).toUpperCase()+' / '+id.slice(0,3).toUpperCase();
   const symbol=kind==='crypto'?id.toUpperCase()+'USD':id;
   const href=chart?'https://www.tradingview.com/symbols/'+symbol+'/':'forex-calculator.html?pair='+id;
   const star='<button type="button" data-favorite="'+id+'" aria-pressed="'+saved+'" aria-label="'+t('Favorite: ','Preferito: ')+label+'"><span aria-hidden="true">'+(saved?'★':'☆')+'</span></button>';
   return '<div class="international-row">'+star+'<a class="rate" style="grid-template-columns:minmax(0,1fr) auto;min-height:60px;overflow-wrap:anywhere" href="'+href+'"'+(chart?' target="_blank" rel="noopener"':'')+'>'+
    '<span>'+label+'<small>'+(stamp||(kind==='bonds'?'TradingView':missing))+'</small></span>'+
    '<b>'+(price?renderNumber(price,6):chart?t('Chart','Grafico'):'—')+'<small>'+unit+' ↗</small></b></a></div>';
  }).join('');
  const box=$('global-rates');
  if(lastRates===html)return;
  const active=document.activeElement;
  const focused=box.contains(active)&&active.closest('.international-row');
  const pos=box.scrollTop;
  const index=focused?Array.from(box.children).indexOf(focused):-1;
  const key=focused&&focused.firstElementChild.dataset.favorite;
  lastRates=html;
  box.innerHTML=html||'<p>'+t('Select a star in any category to add a favorite.','Seleziona una stella in una categoria per aggiungere un preferito.')+'</p>';
  box.scrollTop=pos;
  if(focused){
   const match=Array.from(box.children).find(row=>row.firstElementChild?.dataset.favorite===key);
   const row=match||box.children[Math.min(index,rows.length-1)];
   const target=row?.querySelector(active.tagName)||box;
   target.focus({preventScroll:true});
   if(row){
    if(row.offsetTop<box.scrollTop)box.scrollTop=row.offsetTop;
    else if(row.offsetTop+row.offsetHeight>box.scrollTop+box.clientHeight)
     box.scrollTop=row.offsetTop+row.offsetHeight-box.clientHeight;
   }
  }
 }
 function refresh(){
  if(dedicated)return output();
  internationalRates();
  $('presets').innerHTML=[...foreign,'gold'].map(k=>{
   const {v,chg}=stats(k);
   return '<button type="button" class="rate" data-preset="'+k+'">'+mark(k)+'<span>'+names[k][0]+(k==='gold'?' / g':'')+'<small>'+stamps(k)+'</small></span>'+spark(k,false)+'<b>'+format(v/10)+'<small class="'+(chg<0?'loss':'gain')+'">'+percent(chg)+'</small></b></button>';
  }).join('');
  output();
 }
 for(const b of document.querySelectorAll('[data-mode]'))b.onclick=()=>{if(b.dataset.mode!==mode)setup(b.dataset.mode)};
 $('entry').addEventListener('input',output);
 $('calc-form').onsubmit=e=>{e.preventDefault();output()};
 if(!dedicated)$('presets').onclick=e=>{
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
 if($('rate-group')){
  const group=$('rate-group');
  readFavorites();
  const box=$('global-rates');
  group.onchange=()=>{internationalRates();box.scrollTop=0;};
  box.addEventListener('click',e=>{
   const star=e.target.closest('button[data-favorite]');
   if(!star)return;
   const id=star.dataset.favorite;
   if(favorites.has(id))favorites.delete(id);else favorites.add(id);
   if(!memoryOnly){
    try{localStorage.setItem(favoriteKey,JSON.stringify([...favorites]));}
    catch{memoryOnly=true;}
   }
   internationalRates();
  });
  function restoreFavorites(){readFavorites();internationalRates();}
  window.addEventListener('storage',e=>{if(e.key===favoriteKey||e.key===null)restoreFavorites();});
  window.addEventListener('pageshow',restoreFavorites);
  internationalRates();
  loadReferences();
 }
 MarketData.start(()=>{
  document.dispatchEvent(new Event('market-data'));
  refresh();
 });
})();
