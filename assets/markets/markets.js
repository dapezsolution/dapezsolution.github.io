'use strict';
(() => {
const {it,t,locale,$,icons,profile,indexSource,flag,mark,majors,fx,groups,local,names,day,timeOf,dateFmt,format,percent,change,delta,src,stamps,series,stats,path,spark,lineData,loadData}=MarketData;
const query=new URLSearchParams(location.search);
let key=Object.hasOwn(names,query.get('symbol'))?query.get('symbol'):'usd';
let unit=query.get('unit')==='rial'?'rial':'toman';
let range=[7,30,90,180,365].includes(+query.get('days'))?+query.get('days'):90;
let group=groups.iran.includes(key)?'iran':'global',drawn=null;
const currency=()=>unit==='rial'?'Rial':'Toman';
const price=(n,k=key)=>format(local.has(k)&&unit==='toman'?n/10:n,names[k][4]||0);
const caption=k=>k==='gold'?names[k][0]+' / g':k==='ted'?t('Tehran index','Indice di Teheran'):local.has(k)&&k!=='coin'?names[k][0]+' / '+currency():names[k][0];
const label=k=>k==='ted'?'TEDPIX':k==='gold'||k==='coin'?names[k][1]:caption(k);
const measure=k=>local.has(k)?(k==='gold'?currency()+t(' per gram',' al grammo'):k==='coin'?currency():t('Free market','Mercato libero')+' · '+currency()+' / '+names[k][0]):k==='ted'?t('Index points','Punti indice'):fx.includes(k)?t('Ask price','Prezzo lettera'):k==='xau'?t('USD per troy ounce','USD per oncia troy'):k==='brent'?t('USD per barrel','USD al barile'):'USD';
function update(id,html){
 const el=$(id),target=el.contains(document.activeElement)?document.activeElement:null;
 const symbol=target?.dataset?.key,interval=target?.dataset?.days;
 el.innerHTML=html;
 if(symbol||interval)el.querySelector(symbol?'[data-key="'+symbol+'"]':'[data-days="'+interval+'"]')?.focus({preventScroll:true});
}
function renderTables(){
 update('quotes',majors.map(k=>{
  const {v,chg,date}=stats(k);
  return '<button class="quote" data-key="'+k+'" aria-pressed="'+(k===key)+'" title="'+names[k][1]+' · '+measure(k)+' · '+(k==='ted'&&MarketData.tedInfo?MarketData.tedInfo().note:dateFmt(date,true))+'"><span class="quote-head">'+mark(k)+caption(k)+'</span><strong>'+price(v,k)+'</strong><span class="quote-foot">'+delta(chg)+'<time datetime="'+date+'">'+(k==='ted'?stamps(k):dateFmt(date))+'</time></span>'+spark(k,true)+'</button>';
 }).join(''));
 function table(keys,isFx){
  const head='<div class="row"><span>'+(isFx?t('Pair','Coppia'):t('Market','Mercato'))+'</span>'+(isFx?'<span>'+t('Trend','Trend')+'</span>':'')+'<span>'+(isFx?t('Ask','Lettera'):t('Price','Prezzo'))+'</span><span>'+t('Change','Var.')+'</span></div>';
  return head+keys.map(k=>{
   const {v,chg}=stats(k),stamp=stamps(k);
   const time=isFx?stamp:(local.has(k)?currency():'USD')+' · '+stamp;
   return '<button class="row" data-key="'+k+'" aria-pressed="'+(key===k)+'" title="'+measure(k)+' · '+stamp+' ('+t('Tehran time','ora di Teheran')+')"><span class="symbol">'+mark(k)+'<span>'+names[k][0]+'<span class="rowtime">'+time+'</span></span></span>'+(isFx?'<span>'+spark(k,false)+'</span>':'')+'<span>'+price(v,k)+'</span>'+delta(chg)+'</button>';
  }).join('');
 }
 update('pairs',table(fx,true));
 update('others',table(groups[group],false));
 for(const el of document.querySelectorAll('[data-group]'))el.setAttribute('aria-pressed',el.dataset.group===group);
 for(const el of document.querySelectorAll('[data-unit]'))el.setAttribute('aria-pressed',el.dataset.unit===unit);
}
function macro(){
 const rows=[
  [t('Inflation measure','Indicatore'),t('Mehr','Mehr'),t('Aban','Aban'),t('Change','Var.')],
  [t('12-month average','Media su 12 mesi'),76.8,80.1],
  [t('Year on year','Su base annua'),88.7,91],
  [t('Month on month','Su base mensile'),4.4,4.7]];
 $('macro').innerHTML=rows.map(([name,a,b,c],i)=>'<div class="macro-grid"><span>'+name+'</span>'+(i?'<span>'+format(a,1)+'%</span><span><b>'+format(b,1)+'%</b></span><span class="rise">+'+format(b-a,1)+' pp</span>':'<span>'+a+'</span><span>'+b+'</span><span>'+c+'</span>')+'</div>').join('');
}

const periodNames = [[7,t('1W','1S')],[30,'1M'],[90,'3M'],[180,'6M'],[365,t('1Y','1A')]];
const language=document.querySelector('[data-language]');
let selected=[],pointerIndex=-1;
function renderChart(){
 const {points,v,date}=stats(key);
 const duration=(timeOf(date)-timeOf(points[0][0]))/day;
 const intervals=periodNames.filter(([n])=>n<=duration);
 if(duration<365)intervals.push([0,t('All','Tutto')]);
 const n=range>duration?0:range;
 const available=n?points.filter(([d])=>timeOf(d)>=timeOf(date)-n*day):points;
 selected=available.length>1?available:points.slice(-2);
 const first=selected[0][1];
 $('chart-id').innerHTML=mark(key)+label(key);
 $('plot-value').textContent=price(v);
 $('performance').innerHTML=delta(change(first,v));
 $('measure').textContent=measure(key)+' · '+t('Period change','Variazione nel periodo');
 update('periods',intervals.map(([days,label])=>'<button aria-pressed="'+(n===days)+'" data-days="'+days+'">'+label+'</button>').join(''));
 const values=selected.map(row=>row[1]);
 const rows=[
  [t('Initial value','Valore iniziale'),first],
  [t('Period low','Minimo'),Math.min(...values)],
  [t('Period high','Massimo'),Math.max(...values)]
 ];
 $('summary').classList.toggle('long',values.some(v=>price(v).length>11));
 $('summary').innerHTML=rows.map(([text,num])=>'<div><dt>'+text+'</dt><dd>'+price(num)+'</dd></div>').join('');
 const stamp=stamps(key);
 if(key==='ted'&&MarketData.tedInfo){
  const info=MarketData.tedInfo(),box=$('chart-source');
  const link=(url,label)=>{
   const a=document.createElement('a');
   a.href=url;a.textContent=label+' ↗';a.target='_blank';a.rel='noopener';
   return a;
  };
  const note=document.createElement('span');
  note.textContent=info.note;
  box.replaceChildren(link(info.url,t('Latest close','Ultima chiusura')),note);
  if(info.compare)box.append(link(info.compare,t('Compare with Bourse24','Confronta con Bourse24')+(info.compare.endsWith('/375546')?' · 16:59 '+t('Tehran','Teheran'):'')));
 }else $('chart-source').innerHTML='<a target="_blank" rel="noopener" href="'+src(key)+'">'+(key==='ted'?'Hamed Saghafi':'TGJU')+' '+icons('out')+'</a><span>'+t('Last quote','Ultimo dato')+' · '+stamp+(stamp.includes('·')?' '+t('Tehran','Teheran'):' '+date.slice(0,4))+'</span>';
 const params=new URLSearchParams({symbol:key,unit,days:range});
 language.search=params;
 const dest='?'+params;
 if(location.search!==dest)window.history.replaceState(null,'',dest+location.hash);
 draw();
}
function hideTip(){
 $('tip').hidden=$('cross').hidden=true;
 pointerIndex=-1;
}
function draw(){
 hideTip();
 const plot=$('plot'),graph=$('graph');
 const w=plot.clientWidth,h=plot.clientHeight;
 if(!w||!selected.length)return;
 const values=selected.map(row=>row[1]),lo=Math.min(...values),hi=Math.max(...values);
 const pad=Math.max((hi-lo)*.10,hi*.00005,2*10**-(names[key][4]||0)),min=lo-pad,max=hi+pad;
 const left=3,top=13,right=w-15-price(max).length*(w<400?6.1:6.8),bottom=h-33;
 const x0=timeOf(selected[0][0]),x1=timeOf(selected.at(-1)[0]);
 drawn=selected.map(([d,v])=>[left+(timeOf(d)-x0)/(x1-x0)*(right-left),top+(max-v)/(max-min)*(bottom-top)]);
 let svg='<defs><linearGradient id="tint" x1="0" y1="0" x2="0" y2="1"><stop stop-color="#477fe2" stop-opacity=".30"/><stop offset="1" stop-color="#6398fd" stop-opacity=".025"/></linearGradient></defs>';
 const text=(x,y,anchor,str)=>'<text x="'+x+'" y="'+y+'" fill="#63748c" font-size="'+(w<400?10:11.5)+'" text-anchor="'+anchor+'">'+str+'</text>';
 // Place grid lines at round price levels in the selected currency.
 const scale=local.has(key)&&unit==='toman'?10:1;
 const rough=(max-min)/scale/(h>390?7:4.9);
 const order=10**Math.floor(Math.log10(rough));
 const step=([1,1.5,2,2.5,3,4,5,6,8,10].find(m=>m*order>=rough)||10)*order;
 const interval=Math.max(10**-(names[key][4]||0),step)*scale;
 for(let i=Math.ceil(min/interval);i*interval<=max;i++){
  const gridValue=i*interval;
  const y=top+(max-gridValue)/(max-min)*(bottom-top);
  svg+='<path d="M'+left+' '+y+'H'+right+'" stroke="#dce4ef" stroke-dasharray="4 4"/>'+text(w,y+4,'end',price(gridValue));
 }
 const steps=Math.max(2,Math.min(7,Math.floor((right-left)/78),Math.round((x1-x0)/day)));
 for(let i=0;i<=steps;i++){
  const f=i/steps,d=new Date(x0+Math.round((x1-x0)/day*f)*day).toISOString();
  svg+=text(left+(right-left)*f,h-7,!i?'start':i===steps?'end':'middle',dateFmt(d));
 }
 const d=path(drawn);
 const [x,y]=drawn.at(-1);
 svg+='<path d="'+d+'V'+bottom+'H'+left+'Z" fill="url(#tint)"/>';
 svg+='<path d="'+d+'" fill="none" stroke="#245ccc" stroke-width="2.45" stroke-linejoin="round" stroke-linecap="round"/>';
 svg+='<circle cx="'+x+'" cy="'+y+'" r="9" fill="#3269d6" opacity=".13"/><circle cx="'+x+'" cy="'+y+'" r="5.1" stroke="#fff" stroke-width="2" fill="#205acb"/>';
 graph.setAttribute('viewBox','0 0 '+w+' '+h);
 graph.setAttribute('aria-label',label(key)+' · '+dateFmt(selected[0][0],true)+' – '+dateFmt(selected.at(-1)[0],true));
 graph.innerHTML=svg;
}
function showTip(index){
 if(!drawn)return;
 pointerIndex=index;
 const [x,y]=drawn[index],[date,val]=selected[index],tip=$('tip'),cross=$('cross');
 tip.hidden=cross.hidden=false;
 tip.innerHTML=dateFmt(date,true)+'<strong>'+price(val)+'</strong>';
 cross.style.left=x+'px';
 cross.style.setProperty('--y',y-16+'px');
 tip.style.top=(y<80?y+15:y-tip.offsetHeight-12)+'px';
 tip.style.left=Math.max(0,Math.min(x-tip.offsetWidth/2,$('plot').clientWidth-tip.offsetWidth))+'px';
}
function focusPoint(e){
 if(!drawn)return;
 const x=e.clientX-$('plot').getBoundingClientRect().left;
 const idx=drawn.reduce((i,[px],j)=>Math.abs(x-px)<Math.abs(x-drawn[i][0])?j:i,0);
 if(idx!==pointerIndex)showTip(idx);
}
new ResizeObserver(draw).observe($('plot'));
$('plot').addEventListener('pointermove',focusPoint);
$('plot').addEventListener('pointerdown',focusPoint);
$('plot').addEventListener('pointerleave',e=>{if(e.pointerType!=='touch')hideTip()});
$('plot').addEventListener('blur',hideTip);
$('tip').setAttribute('aria-live','polite');
$('plot').addEventListener('keydown',e=>{
 if(!drawn||!['Home','End','ArrowLeft','ArrowRight'].includes(e.key))return;
 e.preventDefault();
 const last=drawn.length-1;
 if(e.key==='Home')showTip(0);
 else if(e.key==='End')showTip(last);
 else if(e.key==='ArrowLeft')showTip(pointerIndex<0?last:Math.max(0,pointerIndex-1));
 else showTip(Math.min(last,pointerIndex+1));
});
function download(){
 const sep=it?';':',';
 const rows=[[t('Date','Data'),label(key)+' ('+measure(key)+')']];
 for(const [date,v] of selected){
  const value=String(local.has(key)&&unit==='toman'?v/10:v);
  rows.push([date,it?value.replace('.',','):value]);
 }
 const content=rows.map(row=>row.join(sep)).join('\r\n');
 const a=document.createElement('a');
 a.href=URL.createObjectURL(new Blob(['\uFEFF'+content],{type:'text/csv;charset=utf-8;'}));
 a.download='DapezSolution-'+key+'-'+selected.at(-1)[0]+'.csv';
 a.click();
 setTimeout(()=>URL.revokeObjectURL(a.href),10000);
}


function openDialog(title,body){
 $('dialog-title').textContent=title;
 $('dialog-content').innerHTML=body;
 $('modal').showModal();
 $('modal').scrollTop=0;
}
function choose(){
 const keys=[...majors,...fx,...groups.iran,...groups.global];
 openDialog(t('Choose a market','Scegli un mercato'),keys.map(k=>
  '<button class="selector-row '+(k===key?'selected':'')+'" data-key="'+k+'">'+mark(k)+label(k)+'<b>'+price(stats(k).v,k)+'</b></button>'
 ).join(''));
}
function about(type){
 const fxText=t(
  'This page checks for a newer market snapshot every minute while visible. We request new reference prices from TGJU about every 15 minutes. The check time is in UTC. Each market shows its own latest quote in Tehran time. Quotes may be delayed, including when a market is closed. Currency pairs show ask prices.',
  'La pagina visibile verifica ogni minuto se sono disponibili nuovi dati di mercato. Richiediamo nuove quotazioni di riferimento a TGJU ogni 15 minuti circa. L’ora del controllo è in UTC. Le singole quotazioni riportano l’ora di Teheran. I dati possono subire ritardi, anche a mercati chiusi. Per il forex mostriamo i prezzi lettera.');
 const daily=t(
  'Cards and tables compare the latest quote with the previous available day. Mini charts cover up to 22 observations. The main chart compares the first and last values in the selected period. Its high and low use daily observations, not intraday extremes.',
  'Schede e tabelle confrontano l’ultimo dato con il giorno precedente disponibile. I minigrafici mostrano fino a 22 rilevazioni. Il grafico principale confronta il primo e l’ultimo valore del periodo. Minimo e massimo si basano sui valori giornalieri e non sugli estremi intragiornalieri.');
 const cpi=t(
  'National consumer prices from the Statistical Centre of Iran, reported by Hamed Saghafi. This monthly snapshot compares Mehr (September–October) and Aban (October–November) 1405 in the Iranian calendar. Changes are in percentage points (pp).',
  'Prezzi al consumo nazionali del Centro statistico iraniano, riportati da Hamed Saghafi. I dati mensili confrontano Mehr (settembre–ottobre) e Aban (ottobre–novembre) del 1405 nel calendario iraniano. Le variazioni sono in punti percentuali (pp).');
 const sources=[
  ['forex',t('Forex & pricing','Forex e quotazioni'),fxText,'https://www.tgju.org/','TGJU'],
  ['forex',t('Price changes','Variazioni dei prezzi'),daily],
  ['iran',t('Iranian markets','Mercati iraniani'),t('One toman equals ten Iranian rials. Foreign currencies use free-market rates. Gold is priced per gram of 18-karat gold. TEDPIX is the Tehran Stock Exchange index, shown at its last available close.','Un toman equivale a dieci rial iraniani. I cambi si riferiscono al mercato libero. L’oro è quotato per grammo a 18 carati. Il TEDPIX è l’indice della Borsa di Teheran, all’ultima chiusura disponibile.'),src('ted'),'TEDPIX'],
  ['macro',t('Inflation','Inflazione'),cpi,'https://hamedsaghafi.com/fa/iran-inflation-rate/','Hamed Saghafi']
 ];
 const html=sources.filter(([tag])=>type==='all'||type===tag).map(([,head,p,url,name])=>'<h3>'+head+'</h3><p>'+p+(url?' <a href="'+url+'" target="_blank" rel="noopener">'+name+' '+icons('out')+'</a>':'')+'</p>').join('');
 openDialog(t('Sources & methodology','Fonti e metodologia'),'<div class="notes">'+html+'</div>');
}
function expand(on){
 const title=on?t('Close expanded view','Chiudi vista estesa'):t('Expand chart','Espandi grafico');
 $('trend').classList.toggle('enlarged',on);
 $('expand').innerHTML=icons(on?'close':'expand');
 $('expand').title=title;
 $('expand').setAttribute('aria-label',title);
 for(const child of document.querySelectorAll('header,.site-alert,.ds-strip,.gtape,.ds-links,.banner,.desk-tools,#quotes,.board>section:not(.trend),.sources,footer'))child.inert=on;
 $('expand').focus({preventScroll:true});
}
function menu(on){
 $('nav').classList.toggle('open',on);
 $('hamb').setAttribute('aria-expanded',on);
}
function render(){
 document.dispatchEvent(new Event('market-data'));
 $('board').hidden=false;
 renderTables();
 renderChart();
}
document.addEventListener('click',e=>{
 if(!e.target.closest('header'))menu(false);
 if(!e.target.closest('#plot'))hideTip();
 const b=e.target.closest('button');
 if(!b)return;
 const d=b.dataset;
 if(d.about)return about(d.about);
 if(b.id==='hamb')return menu(!$('nav').classList.contains('open'));
 if(b.id==='close')return $('modal').close();
 if(b.id==='refresh')return loadData();
 if(d.unit){
  unit=d.unit;
  if(MarketData.current)render();
  else for(const el of document.querySelectorAll('[data-unit]'))el.setAttribute('aria-pressed',el.dataset.unit===unit);
  return;
 }
 if(!MarketData.current)return;
 if(d.key){
  key=d.key;
  if($('modal').open)$('modal').close();
  if(groups.iran.includes(key)||groups.global.includes(key))group=groups.iran.includes(key)?'iran':'global';
  render();
  const box=$('trend').getBoundingClientRect();
  if(!$('trend').classList.contains('enlarged')&&(box.top<0||box.top>innerHeight*.55||box.bottom>innerHeight+75)){
   $('trend').scrollIntoView({behavior:matchMedia('(prefers-reduced-motion:reduce)').matches?'instant':'smooth'});
  }
 }else if(d.days!==undefined){
  range=Number(d.days)||365;
  renderChart();
 }else if(d.group){
  group=d.group;
  renderTables();
 }else if(b.id==='expand')expand(!$('trend').classList.contains('enlarged'));
 else if(b.id==='csv')download();
 else if(b.id==='chooser')choose();
});
document.addEventListener('keydown',e=>{
 if(e.key!=='Escape'||$('modal').open)return;
 if($('trend').classList.contains('enlarged'))expand(false);
 else menu(false);
 hideTip();
});
$('modal').addEventListener('click',e=>{
 const r=$('modal').getBoundingClientRect();
 if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)$('modal').close();
});
macro();
MarketData.start(render);
})();
