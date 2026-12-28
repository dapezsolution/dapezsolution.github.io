'use strict';
(()=>{
 const {$,t,it,dateFmt,local,names,format,stats,src,icons,change,percent,timeOf,path}=MarketData;
 const months=[
  ['2026-10-22','Mehr 1405',76.8,88.7,4.4],
  ['2026-11-21','Aban 1405',80.1,91,4.7]
 ];
 const cpi={
  annual:[2,t('Inflation · 12-month average','Inflazione · media su 12 mesi')],
  yoy:[3,t('Inflation · year on year','Inflazione · tendenziale')],
  mom:[4,t('Inflation · month on month','Inflazione · mensile')]
 };
 const sets=[
  [t('Iranian markets','Mercati iraniani'),['usd','eur','gbp','aed','gold','coin','ted']],
  [t('Iranian consumer prices','Prezzi al consumo in Iran'),Object.keys(cpi)],
  ['Forex',MarketData.fx],
  [t('Global markets','Mercati globali'),['xau','brent','btc']]
 ];
 const title=k=>cpi[k]?.[1]||(['usd','eur','gbp','aed'].includes(k)?names[k][0]+' · '+names[k][1]:k==='ted'?'TEDPIX':names[k][0]);
 const params=new URLSearchParams(location.search);
 let symbol='usd',unit=params.get('unit')==='rial'?'rial':'toman';
 let raw=[],visible=[],page=0;
 const size=10,asset=$('asset');
 for(const [label,keys] of sets){
  const g=document.createElement('optgroup');
  g.label=label;
  for(const k of keys)g.append(new Option(title(k),k));
  asset.append(g);
 }
 if([...asset.options].some(o=>o.value===params.get('symbol')))asset.value=params.get('symbol');
 for(const id of ['from','to'])$(id).value=params.get(id)||'';
 const amount=v=>local.has(symbol)&&unit==='toman'?v/10:v;
 const value=v=>cpi[symbol]?format(v,1)+'%':format(amount(v),names[symbol][4]||0);
 const movement=(a,b)=>cpi[symbol]?(b>a?'+':'')+format(b-a,1)+' pp':percent(change(a,b));
 const dateLabel=d=>cpi[symbol]?months.find(row=>row[0]===d)[1]+' · '+dateFmt(d,true):dateFmt(d,true);
 function heading(){
  if(cpi[symbol])return '%';
  if(local.has(symbol))return (unit==='toman'?'Toman':'Rial')+(symbol==='gold'?' / g':'');
  if(symbol==='ted')return t('Points','Punti');
  if(symbol==='brent')return t('USD / barrel','USD / barile');
  if(symbol==='xau')return 'USD / oz t';
  if(symbol==='btc')return 'USD';
  return symbol.slice(3).toUpperCase();
 }
 function table(){
  page=Math.min(page,Math.ceil(visible.length/size)-1);
  page=Math.max(page,0);
  const rows=visible.slice().reverse().slice(page*size,(page+1)*size);
  $('records').innerHTML=rows.map(([d,v,prev])=>'<tr><td>'+dateLabel(d)+'</td><td>'+value(v)+'</td><td class="'+(!prev?'':v>prev?'higher':v<prev?'lower':'')+'">'+(prev?movement(prev,v):'—')+'</td></tr>').join('');
  $('page-num').textContent=(page+1)+' / '+Math.ceil(visible.length/size);
  $('prev').disabled=page===0;
  $('next').disabled=(page+1)*size>=visible.length;
 }
 function plot(){
  if(!visible.length)return;
  const svg=$('archive-plot'),w=svg.clientWidth,h=svg.clientHeight;
  if(!w)return;
  const nums=visible.map(r=>r[1]),lo=Math.min(...nums),hi=Math.max(...nums);
  const x0=timeOf(visible[0][0]),span=timeOf(visible.at(-1)[0])-x0;
  const xy=visible.map(([d,v])=>[span?8+(timeOf(d)-x0)/span*(w-16):w/2,hi>lo?14+(hi-v)/(hi-lo)*(h-28):h/2]);
  const points=path(xy);
  let html='<defs><linearGradient id="archive-fill" x1="0" x2="0" y2="1"><stop stop-color="#4178dc" stop-opacity=".23"/><stop offset="1" stop-color="#4178dc" stop-opacity=".01"/></linearGradient></defs>';
  for(let i=0;i<4;i++)html+='<path d="M8 '+(14+(h-28)*i/3)+'H'+(w-8)+'" stroke="#d9e3f0" stroke-dasharray="4 4"/>';
  html+='<path d="'+points+'V'+h+'H8Z" fill="url(#archive-fill)"/><path d="'+points+'" fill="none" stroke="#245ccc" stroke-linejoin="round" stroke-width="2.25"/>';
  for(const [i,[x,y]] of xy.entries())html+='<circle cx="'+x+'" cy="'+y+'" r="'+(xy.length<25?4:1.2)+'" fill="#235ac2"><title>'+dateLabel(visible[i][0])+' · '+value(visible[i][1])+'</title></circle>';
  svg.innerHTML=html;
  svg.setAttribute('aria-label',title(symbol)+' · '+dateLabel(visible[0][0])+' – '+dateLabel(visible.at(-1)[0]));
 }
 function render(){
  if(!MarketData.current)return;
  symbol=asset.value;
  const monthly=cpi[symbol];
  const data=monthly?months.map(row=>[row[0],row[monthly[0]]]):stats(symbol).points;
  raw=data.map(([d,v],i)=>[d,v,data[i-1]?.[1]]);
  const from=$('from').value,to=$('to').value;
  const search=new URLSearchParams({symbol,unit});
  if(from)search.set('from',from);
  if(to)search.set('to',to);
  document.querySelector('[data-language]').search=search;
  window.history.replaceState(null,'','?'+search);
  visible=raw.filter(([d])=>(!from||d>=from)&&(!to||d<=to));
  $('money').hidden=!local.has(symbol);
  for(const b of document.querySelectorAll('[data-money]'))b.setAttribute('aria-pressed',b.dataset.money===unit);
  $('archive-title').textContent=title(symbol);
  $('length').textContent=visible.length+' '+t('observations','rilevazioni');
  $('price-label').textContent=heading();
  $('provenance').href=monthly?'https://hamedsaghafi.com/fa/iran-inflation-rate/':src(symbol);
  if(symbol==='ted'&&MarketData.tedInfo){
   $('provenance').textContent=MarketData.tedInfo().note+' ↗';
  }else $('provenance').innerHTML=(monthly||symbol==='ted'?'Hamed Saghafi':'TGJU')+' '+icons('out');
  $('explore').hidden=!!monthly;
  $('explore').href='markets.html?symbol='+symbol+'&unit='+unit+'&days=365';
  $('empty').hidden=visible.length>0;
  $('download').disabled=$('found').hidden=!visible.length;
  if(!visible.length){
   $('empty').textContent=(from&&to&&from>to?t('Start date must come first.','La data iniziale deve precedere quella finale.'):t('No observations in this range.','Nessun dato per questo intervallo.'))+' '+t('Available dates','Date disponibili')+' · '+dateLabel(raw[0][0])+' – '+dateLabel(raw.at(-1)[0]);
   return;
  }
  const nums=visible.map(r=>r[1]);
  const metrics=[[t('Last value','Ultimo dato'),value(nums.at(-1))],[t('Low','Minimo'),value(Math.min(...nums))],[t('High','Massimo'),value(Math.max(...nums))],[t('Period change','Variazione'),nums.length===1?'—':movement(nums[0],nums.at(-1))]];
  $('highlights').innerHTML=metrics.map(([label,val])=>'<div>'+label+'<b>'+val+'</b></div>').join('');
  $('first-date').textContent=dateLabel(visible[0][0]);
  $('last-date').textContent=nums.length>1?dateLabel(visible.at(-1)[0]):'';
  $('record-notes').textContent=monthly?t('National CPI for two Iranian months. Dates mark month ends. Changes are in percentage points.','IPC nazionale per due mesi iraniani. Le date indicano la fine del mese. Variazioni in punti percentuali.'):t('Changes compare consecutive available dates. The most recent price may be intraday.','Le variazioni sono calcolate rispetto alla data precedente disponibile. L’ultimo prezzo può essere infragiornaliero.');
  plot();
  table();
 }
 function reset(){page=0;$('from').value=$('to').value='';render()}
 asset.onchange=reset;
 $('clear').onclick=reset;
 for(const id of ['from','to'])$(id).onchange=()=>{page=0;render()};
 for(const b of document.querySelectorAll('[data-money]'))b.onclick=()=>{unit=b.dataset.money;render()};
 for(const id of ['prev','next'])$(id).onclick=()=>{page+=id==='prev'?-1:1;table()};
 $('download').onclick=()=>{
  if(!visible.length)return;
  const rows=[[t('Date','Data'),title(symbol)+' ('+heading()+')']];
  for(const [d,v] of visible)rows.push([d,it?String(amount(v)).replace('.',','):String(amount(v))]);
  const csv=rows.map(row=>row.join(it?';':',')).join('\r\n');
  const link=document.createElement('a');
  link.href=URL.createObjectURL(new Blob(['\uFEFF'+csv],{type:'text/csv;charset=utf-8'}));
  link.download=symbol+'-'+visible[0][0]+'-'+visible.at(-1)[0]+'.csv';
  link.click();setTimeout(()=>URL.revokeObjectURL(link.href),10000);
 };
 new ResizeObserver(plot).observe($('archive-plot'));
 MarketData.start(()=>{
  document.dispatchEvent(new Event('market-data'));
  render();
 });
})();
