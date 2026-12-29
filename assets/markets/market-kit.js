'use strict';
window.MarketData=(()=>{
const it=document.documentElement.lang==='it';
const t=(en,italian)=>it?italian:en;
const locale=t('en-GB','it-IT');
const $=id=>document.getElementById(id);
const folder=new URL('.',document.currentScript.src);
const profile='https://www.tgju.org/profile/';
const indexSource='https://hamedsaghafi.com/fa/tse-index/';
const icons=name=>'<svg class="icon" aria-hidden="true"><use href="#i-'+name+'"/></svg>';
const inline=(view,body)=>'<svg aria-hidden="true" viewBox="0 0 '+view+'">'+body+'</svg>';
const color=(name,fill)=>'<rect width="32" height="32" fill="'+fill+'"/>'+name;
const star=(x,y,size=1)=>'<path transform="translate('+x+' '+y+') scale('+size+')" fill="currentColor" d="M0-1.7 .38-.47 1.65-.47 .65.3 1 1.45 0 .76-1 1.45-.65.3-1.65-.47-.38-.47Z"/>';
const uk=color('<path d="M-5 4 37 28M-5 28 37 4" stroke="white" stroke-width="6"/><path d="M-5 4 37 28M-5 28 37 4" stroke="#ce2145" stroke-width="2.3"/><path d="M0 16H32M16 0V32" stroke="white" stroke-width="10"/><path d="M0 16H32M16 0V32" stroke="#d5193c" stroke-width="5.5"/>','#10388a');
const artwork={
 IR:color('<path fill="#15905c" d="M0 0h32v10H0z"/><path fill="#d73342" d="M0 22h32v10H0z"/><path d="M16 12v8m-3-7q-3 5 3 6 6-1 3-6" fill="none" stroke="#d73342" stroke-width="1.5"/>','#fff'),
 US:color('<path stroke="#d52f41" stroke-width="2.48" d="M0 1H32M0 6H32M0 11H32M0 16H32M0 21H32M0 26H32M0 31H32"/><path fill="#20418b" d="M0 0H17V17H0Z"/><g color="#fff">'+Array.from({length:16},(_,i)=>star(3+(i%4)*4,3+Math.floor(i/4)*4,.53)).join('')+'</g>','#fff'),
 EU:color('<g color="#ffdf36">'+Array.from({length:12},(_,i)=>star(16+9.5*Math.cos(i*Math.PI/6),16+9.5*Math.sin(i*Math.PI/6),1.02)).join('')+'</g>','#0a46a0'),
 GB:uk,JP:color('<circle cx="16" cy="16" r="8" fill="#d02040"/>','#fff'),
 CH:color('<path stroke="#fff" stroke-width="6" d="M6 16H26M16 6V26"/>','#e62b3e'),
 CA:color('<path fill="#ed263b" d="M0 0h8v32H0ZM24 0h8v32H24ZM16 7l2 4 2-1-1 6 3-3v2l2 1-4 4 1 2-4.5-1 .2 5h-1.4l.2-5-4.5 1 1-2-4-4 2-1v-2l3 3-1-6 2 1Z"/>','#fff'),
 AU:color('<g transform="scale(.52)">'+uk+'</g><g color="white">'+star(10,22,1.75)+star(24,7)+star(21,15)+star(28,13)+star(24,24)+star(25,18,.6)+'</g>','#12387d'),
 AE:color('<path fill="#16945a" d="M0 0H32V11H0Z"/><path fill="#171e2e" d="M0 21H32V32H0Z"/><path fill="#e43a45" d="M0 0h10v32H0Z"/>','white'),
 gold:color('<path d="M5 18h9l2 7H3zm13 0h9l2 7H16zM11 9h10l2 7H9z" fill="#e7a420"/><path d="M5 18h9l1 3H4zm13 0h9l1 3H17zm-7-9h10l1 3H10z" fill="#ffd864"/><path d="M14 18l2 7h-3zm13 0l2 7h-3zM21 9l2 7h-3z" fill="#b37918"/>','#fff3cc'),
 coin:color('<circle cx="16" cy="16" r="11" fill="#ffdd75" stroke="#bd8120"/><circle cx="16" cy="16" r="8" fill="none" stroke="#d4981e" stroke-width="2" stroke-dasharray="2 1"/><path d="m16 10 2 4 4 2-4 2-2 4-2-4-4-2 4-2Z" fill="#bc8216"/>','#fff4ce'),
 brent:color('<path d="M16 5C12 12 8.5 15.4 8.5 19a7.5 7.5 0 0 0 15 0C23.5 15 19 10 16 5" fill="#194179"/><path d="M12 19q0 3 3 3" fill="none" stroke="#fff" stroke-width="1.5"/>','#e4eefc'),
 btc:color('<path d="M11.5 8.5h6c6 0 6 7 0 7h-6 7c6 0 6 7 0 7h-7zm2.7 0V6m4 2.5V6m-4 17v2.5m4-2.5v2.5" stroke="white" transform="rotate(13 16 16)" fill="none" stroke-width="2.4"/>','#f69c21')
};
const flag=key=>key==='bank'?'<span class="token blue">'+icons('bank')+'</span>':'<span class="flag">'+inline('32 32',artwork[key])+'</span>';
const majors=['usd','eur','gold','ted'],fx=['eurusd','gbpusd','usdjpy','usdchf','usdcad','audusd'];
const groups={iran:['gbp','aed','coin'],global:['xau','brent','btc']};
const local=new Set(['usd','eur','gold','gbp','aed','coin']);
const names={
 usd:['USD',t('US dollar','Dollaro USA'),'US','price_dollar_rl'],
 eur:['EUR','Euro','EU','price_eur'],
 gold:[t('18K gold','Oro 18 kt'),t('18K gold','Oro 18 kt'),'gold','geram18'],
 ted:['TEDPIX',t('Tehran Stock Exchange','Borsa di Teheran'),'bank',''],
 gbp:['GBP',t('Pound sterling','Sterlina britannica'),'GB','price_gbp'],
 aed:['AED',t('UAE dirham','Dirham EAU'),'AE','price_aed'],
 coin:[t('Emami coin','Moneta Emami'),t('Emami gold coin','Moneta d’oro Emami'),'coin','sekee'],
 xau:[t('Spot gold','Oro spot'),'XAU/USD','gold','ons',2],
 brent:[t('Brent crude','Petrolio Brent'),t('Brent crude oil','Petrolio Brent'),'brent','oil_brent',2],
 btc:['Bitcoin','BTC/USD','btc','crypto-bitcoin',2]
};
for(const key of fx){
 const symbol=key.slice(0,3).toUpperCase()+'/'+key.slice(3).toUpperCase();
 names[key]=[symbol,symbol,[key.slice(0,2).toUpperCase(),key.slice(3,5).toUpperCase()],symbol.toLowerCase().replace('/','-')+'-ask',key==='usdjpy'?2:4];
}
const mark=key=>Array.isArray(names[key][2])?'<span class="flagpack">'+names[key][2].map(flag).join('')+'</span>':flag(names[key][2]);
const day=86400000, timeOf=d=>Date.parse(d+'T00:00:00Z');
const dateFmt=(s,year=false)=>new Intl.DateTimeFormat(locale,{day:'numeric',month:'short',...(year?{year:'numeric'}:{}),timeZone:'UTC'}).format(timeOf(s.slice(0,10)));
const format=(n,digits=0)=>n.toLocaleString(locale,{minimumFractionDigits:digits,maximumFractionDigits:digits});
const percent=n=>(n>0?'+':n<0?'−':'')+format(Math.abs(n),2)+'%';
const change=(a,b)=>100*(b/a-1);
const delta=n=>'<span class="change '+(n<0?'down':n>0?'up':'')+'">'+(n?icons('out'):'')+percent(n)+'</span>';
// Only the current close is attributed to the dated report. Older data stays intact.
let indexOffline=false;
function tedInfo(){
 const session=data.ted.at(-1)[0], meta=data.ted_meta;
 const read=Date.parse(meta?.read);
 const report=meta?.session===session && meta.source==='dapez' && Number.isFinite(read);
 const now=Date.now(), localNow=new Date(now+3.5*3600000);
 const cutoff=new Date(localNow);
 // Expect the daily report at 14:15 Tehran, Saturday through Wednesday.
 if(cutoff.getUTCHours()*60+cutoff.getUTCMinutes()<855)cutoff.setUTCDate(cutoff.getUTCDate()-1);
 while([4,5].includes(cutoff.getUTCDay()))cutoff.setUTCDate(cutoff.getUTCDate()-1);
 const stale=indexOffline||!report||meta.stale||session<cutoff.toISOString().slice(0,10)||read>now+600000;
 const name=report?'DapezSolution':'Hamed Saghafi';
 const url=report?'/reports/tse-'+session+(it?'-it':'')+'.html':indexSource;
 const checked=report?t('Read ','Lettura ')+dateFmt(meta.read,true)+' '+new Date(read).toISOString().slice(11,16)+' UTC':'';
 const note=[t('Close ','Chiusura ')+dateFmt(session,true),name,checked,stale?t('Saved close · check for updates','Chiusura salvata · verificare aggiornamenti'):''].filter(Boolean).join(' · ');
 const id=session==='2026-12-28'?'375546':meta?.comparison;
 const compare=report&&/^\d{5,9}$/.test(id)?'https://www.bourse24.ir/news/'+id:'';
 return {name,url,note,stale,compare};
}
function indexCredit(){
 const el=document.querySelector('.ds-links .wrap > span:last-child');
 if(!el||!data||!el.textContent.includes('TGJU'))return;
 const info=tedInfo();
 const a=document.createElement('a');
 a.href=info.url;
 a.textContent='TEDPIX · '+info.name;
 a.style.display='inline';
 a.title=info.note;
 el.replaceChildren('TGJU · ',a,' · '+t('Tehran time','Ora di Teheran'));
}
const src=k=>k==='ted'?(data?tedInfo().url:indexSource):profile+names[k][3];
const stamps=k=>{
 if(k==='ted')return (tedInfo().stale?'⚠ ':'')+dateFmt(data.ted.at(-1)[0]);
 const ts=data.items[k]?.time;
 if(!ts||ts.includes('T00:00:00'))return dateFmt(series(k).at(-1)[0]);
 return ts.slice(0,10)<history[k].at(-1)[0]?dateFmt(history[k].at(-1)[0]):dateFmt(ts)+' · '+ts.slice(11,16);
};
function series(k){
 if(k==='ted')return data.ted;
 const tick=data.items[k], daily=history[k];
 if(!tick||tick.time.slice(0,10)<daily.at(-1)[0])return daily;
 const d=tick.time.slice(0,10);
 return [...daily.filter(([dt])=>dt<d),[d,tick.value]];
}
function stats(k){
 const points=series(k), [date,v]=points.at(-1);
 return {points,date,v,chg:change(points.at(-2)[1],v)};
}
function lineData(seq,width,height,pad=2){
 const values=seq.map(x=>x[1]),min=Math.min(...values),max=Math.max(...values);
 return values.map((v,i)=>[(i/(values.length-1))*(width-2*pad)+pad, (max===min?.5:(max-v)/(max-min))*(height-2*pad)+pad]);
}
const path=coords=>coords.map(([x,y],i)=>(i?'L':'M')+x.toFixed(2)+' '+y.toFixed(2)).join(' ');
function spark(k,mini){
 const seq=series(k).slice(-22);
 const d=path(lineData(seq,108,36,2));
 const c=seq.at(-1)[1]>=seq[0][1]?'#0b9a75':'#df5964';
 const id='s-'+k;
 return '<svg aria-hidden="true" class="'+(mini?'mini':'spark')+'" viewBox="0 0 108 36" preserveAspectRatio="none"><defs><linearGradient id="'+id+'" x2="0" y2="1"><stop stop-color="'+c+'" stop-opacity=".22"/><stop offset="1" stop-color="'+c+'" stop-opacity=".01"/></linearGradient></defs><path d="'+d+'V36H2Z" fill="url(#'+id+')"/><path d="'+d+'" stroke-linejoin="round" stroke-linecap="round" fill="none" stroke="'+c+'" stroke-width="1.7" vector-effect="non-scaling-stroke"/></svg>';
}
let history={}, data=null, fetching=false, render=()=>{};
function clocks(){
 const date=new Date();
 for(const el of document.querySelectorAll('[data-zone]')){
  el.textContent=date.toLocaleTimeString('en-GB',{timeZone:el.dataset.zone,hour:'2-digit',minute:'2-digit'});
 }
}
// Pages serves the bundled snapshot. Only the separate market-data branch changes intraday.
const feedURL=new URL('https://raw.githubusercontent.com/dapezsolution/dapezsolution.github.io/market-data/assets/markets/');
const hosted=['dapezsolutions.com','www.dapezsolutions.com','dapezsolution.github.io'].includes(location.hostname);
let historyDay='';
async function get(file,base){
 const controller=new AbortController();
 const timeout=setTimeout(()=>controller.abort(),base===folder?12000:5500);
 try{
  const res=await fetch(new URL(file,base),{cache:'no-store',credentials:'omit',referrerPolicy:'no-referrer',signal:controller.signal});
  if(!res.ok)throw new Error('Feed unavailable');
  return await res.json();
 }finally{clearTimeout(timeout)}
}
function status(ok){
 const checked=Date.parse(data?.checked);
 const fresh=ok&&Math.abs(Date.now()-checked)<35*60000;
 if(!$('dot'))return;
 $('dot').classList.toggle('ok',fresh);
 $('status').textContent=!data?t('Unavailable','Non disponibile'):fresh?t('Checked ','Verifica ')+new Date(checked).toISOString().slice(11,16)+' UTC':t('Saved data','Dati salvati');
 if(!$('error'))return;
 $('error').hidden=fresh;
 if(!fresh)$('error').textContent=!data?t('Prices are unavailable. Tap refresh to retry.','Quotazioni non disponibili. Tocca Aggiorna per riprovare.'):t('Showing saved quotes. Last successful check on ','Dati salvati. Ultimo controllo riuscito il ')+dateFmt(data.checked,true)+' · '+new Date(checked).toISOString().slice(11,16)+' UTC.';
}
async function readSnapshot(base){
 const next=await get('quotes.json',base);
 const checked=Date.parse(next.checked);
 if(!next.items||!Number.isFinite(checked)||checked>Date.now()+600000||!Array.isArray(next.ted)||next.ted.length<2)throw new Error('Incomplete feed');
 if(data&&checked<Date.parse(data.checked))throw new Error('Older snapshot');
 const stamp=base.href+(next.history_checked||next.checked.slice(0,10));
 const daily=stamp===historyDay?history:await get('history.json',base);
 const validRows=rows=>Array.isArray(rows)&&rows.length>=2&&rows.every(([d,v],i)=>
  /^\d{4}-\d{2}-\d{2}$/.test(d)&&Number.isFinite(timeOf(d))&&Number.isFinite(v)&&v>0&&(!i||d>rows[i-1][0]));
 if(!validRows(next.ted))throw new Error('Invalid index');
 for(const k of Object.keys(names)){
  if(k!=='ted'&&!validRows(daily[k]))throw new Error('Invalid series');
  const item=next.items[k];
  if(item&&(!Number.isFinite(Date.parse(item.time))||!Number.isFinite(item.value)||item.value<=0))throw new Error('Invalid quote');
 }
 if(daily.ted&&validRows(daily.ted)){
  const combined=new Map([...daily.ted,...next.ted]);
  next.ted=[...combined].sort(([a],[b])=>a.localeCompare(b));
 }
 if(data&&(next.ted.at(-1)[0]<data.ted.at(-1)[0]||(next.ted.at(-1)[0]===data.ted.at(-1)[0]&&data.ted_meta?.read&&!data.ted_meta.stale&&!(Date.parse(next.ted_meta?.read)>=Date.parse(data.ted_meta.read))))){
  next.ted=data.ted;
  next.ted_meta={...data.ted_meta,stale:true};
 }
 indexOffline=base===folder&&hosted;
 data=next;
 history=daily;
 historyDay=stamp;
}
// When the remote feed fails, recover only missing TEDPIX sessions from our
// same-origin closing log. Never change the shared quotes file or its timestamp.
async function recoverClose(snapshot){
 const response=await fetch(new URL('/daily.html',folder),{credentials:'omit',signal:AbortSignal.timeout(6500)});
 if(!response.ok)return;
 const html=await response.text();
 const rows=[...html.matchAll(/<tr>\s*<td>\s*<a href="reports\/tse-(\d{4}-\d\d-\d\d)\.html">[^<]+<\/a>[^<]*<br>\s*<small>[^<]+<\/small><\/td>\s*<td class="num">([1-9]\d{0,2}(?:,\d{3}){2,3}(?:\.\d{1,2})?)<\/td>/g)];
 const today=new Date(Date.now()+12600000).toISOString().slice(0,10);
 const last=snapshot.ted.at(-1)[0];
 const missing=rows.filter(([,d])=>d>last).map(([,d,v])=>[d,Number(v.replaceAll(',',''))]).reverse();
 if(!missing.length||missing.some(([d,v],i)=>!Number.isFinite(timeOf(d))||new Date(timeOf(d)).toISOString().slice(0,10)!==d||d>today||v<=0||(i&&d<=missing[i-1][0])))return;
 const [session,value]=missing.at(-1);
 const report=await fetch('/reports/tse-'+session+'.html',{credentials:'omit',signal:AbortSignal.timeout(6500)});
 if(!report.ok)return;
 const text=await report.text();
 const matches=[...text.matchAll(/<tr>\s*<th scope="row">TEDPIX<\/th>\s*<td>([\d,.]+)<\/td>/g)];
 if(!text.includes('Market close · <time datetime="'+session+'">')||!text.includes('<th scope="col">Close</th>')||matches.length!==1||Number(matches[0][1].replaceAll(',',''))!==value)return;
 if(data!==snapshot)return;
 snapshot.ted.push([session,value]);
 snapshot.ted_meta={session,source:'dapez',read:new Date().toISOString(),stale:true};
 indexCredit();
 render();
}
async function loadData(){
 if(fetching)return;
 fetching=true;
 if($('refresh'))$('refresh').disabled=true;
 try{
  try{
   await readSnapshot(hosted?feedURL:folder);
   status(!data.cached);
  }catch(err){
   if(!hosted||data)throw err;
   await readSnapshot(folder);
   status(false);
  }
  indexCredit();
  render();
  if(tedInfo().stale)recoverClose(data).catch(()=>{});
 }catch(e){
  status(false);
  if(data&&!indexOffline){
   indexOffline=true;
   indexCredit();
   render();
  }
  if(data)recoverClose(data).catch(()=>{});
  console.warn('Market dashboard',e.message);
 }finally{
  fetching=false;
  if($('refresh'))$('refresh').disabled=false;
 }
}
function start(onUpdate){
 render=onUpdate;
clocks();
loadData();
setInterval(clocks,10000);
setInterval(()=>{if(!document.hidden)loadData()},60000);
document.addEventListener('visibilitychange',()=>{if(!document.hidden){clocks();loadData()}});
}
return {tedInfo,it,t,locale,$,icons,profile,indexSource,flag,mark,majors,fx,groups,local,names,day,timeOf,dateFmt,format,percent,change,delta,src,stamps,series,stats,path,spark,lineData,loadData,start,get current(){return data}};
})();
