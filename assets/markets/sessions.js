'use strict';
(()=>{
 const panel=document.querySelector('#sessions');
 const zone=panel.querySelector('select');
 const it=document.documentElement.lang==='it';
 const locale=it?'it-IT':'en-GB';
 const cities=[
  ['Sydney','Australia/Sydney'],['Tokyo','Asia/Tokyo'],
  [it?'Teheran':'Tehran','Asia/Tehran'],[it?'Roma':'Rome','Europe/Rome'],
  [it?'Londra':'London','Europe/London'],['New York','America/New_York'],['UTC','UTC']
 ];
 const strip=document.createElement('div');
 strip.className='world-time';
 strip.setAttribute('role','group');
 strip.setAttribute('aria-label',it?'Fuso orario per sessioni e calendario':'Time zone for sessions and calendar');
 strip.innerHTML=cities.map(([name,id])=>
  '<button type="button" data-city="'+id+'">'+name+'<b data-zone="'+id+'"></b></button>'
 ).join('');
 const selectedCity=document.createElement('small');
 zone.closest('label').replaceWith(selectedCity);
 panel.querySelector('.panel-title').after(strip);
 document.querySelector('.banner .zones')?.remove();
 const clocks=[...strip.children];
 for(const el of strip.querySelectorAll('b')){
  el.textContent=new Date().toLocaleTimeString('en-GB',{timeZone:el.dataset.zone,hour:'2-digit',minute:'2-digit'});
 }
 function choose(id){
  const index=cities.findIndex(city=>city[1]===id);
  if(index<0)return;
  selectedCity.textContent=(it?'Fuso orario · ':'Time zone · ')+cities[index][0];
  const current=document.createElement('b');
  current.dataset.zone=id;
  current.textContent=clocks[index].querySelector('b').textContent;
  selectedCity.append(' · ',current);
  clocks.forEach((el,i)=>el.setAttribute('aria-pressed',String(i===index)));
  selectedZone=id;
  revealCity();
 }
 function revealCity(){
  const active=strip.querySelector('[aria-pressed=true]');
  if(active)strip.scrollLeft+=active.getBoundingClientRect().left-strip.getBoundingClientRect().left-(strip.clientWidth-active.offsetWidth)/2;
 }
 let selectedZone=zone.value;
 choose(selectedZone);
 if(window.ResizeObserver)new ResizeObserver(revealCity).observe(strip);
 strip.addEventListener('click',event=>{
  const button=event.target.closest('button');
  if(!button)return;
  choose(button.dataset.city);
  offset=0;
  tick(true);
  window.dispatchEvent(new CustomEvent('dapez:zone',{detail:selectedZone}));
 });
 strip.addEventListener('keydown',event=>{
  const i=clocks.indexOf(event.target);
  const next={ArrowRight:i+1,ArrowLeft:i-1,Home:0,End:clocks.length-1}[event.key];
  if(next===undefined)return;
  event.preventDefault();
  clocks[Math.max(0,Math.min(clocks.length-1,next))].focus();
 });
 window.addEventListener('dapez:restore-zone',event=>{
  choose(event.detail);
  offset=0;
  tick(true);
 });
 const sessions=[
  ['Sydney','Australia/Sydney',7],
  ['Tokyo','Asia/Tokyo',9],
  [it?'Londra':'London','Europe/London',8],
  ['New York','America/New_York',8]
 ];
 const formatters=new Map();
 function wallTime(time,city){
  if(!formatters.has(city)){
   formatters.set(city,new Intl.DateTimeFormat('en-GB',{timeZone:city,year:'numeric',month:'numeric',day:'numeric',hour:'numeric',hourCycle:'h23',minute:'numeric'}));
  }
  const parts=Object.fromEntries(formatters.get(city).formatToParts(time).map(p=>[p.type,+p.value]));
  return Date.UTC(parts.year,parts.month-1,parts.day,parts.hour,parts.minute);
 }
 // Convert a weekday business hour using the offset on the target date.
 function instant(local,city){
  let guess=local;
  for(let i=0;i<2;i++)guess+=local-wallTime(guess,city);
  return guess;
 }
 const hour=3600000;
 const dayMs=24*hour;
 const list=panel.querySelector('.session-list');
 const t=(en,italian)=>it?italian:en;
 const pad=n=>String(n).padStart(2,'0');
 let offset=0;
 let initialView=true;
 let refreshAt=0;

 function intervals(city,start,from,to){
  const date=new Date(wallTime(from,city));
  date.setUTCHours(start,0,0,0);
  const rows=[];
  for(;date.getTime()<=to+dayMs;date.setUTCDate(date.getUTCDate()+1)){
   if([0,6].includes(date.getUTCDay()))continue;
   const open=instant(+date,city);
   const close=instant(+date+9*hour,city);
   if(close>from&&open<to)rows.push({open,close});
  }
  return rows;
 }

 function draw(now){
  const selected=selectedZone;
  const day=new Intl.DateTimeFormat(locale,{timeZone:selected,weekday:'short',day:'numeric',month:'short'});
  const clock=new Intl.DateTimeFormat(locale,{timeZone:selected,hour:'2-digit',minute:'2-digit',hourCycle:'h23'});
  const stamp=time=>day.format(time)+' '+clock.format(time);
  const range=(a,b)=>clock.format(a)+'–'+(day.format(a)===day.format(b)?'':day.format(b)+' ')+clock.format(b);
  const midnight=instant(Math.floor(wallTime(now,selected)/dayMs)*dayMs,selected);
  const left=midnight+offset*dayMs;
  const right=left+dayMs;
  const pct=time=>(time-left)*100/dayMs+'%';
  const rows=sessions.map(([name,city,start])=>{
   const current=intervals(city,start,now,now+4*dayMs)[0];
   const bars=intervals(city,start,left,right);
   return {name,current,bars};
  });
  const overlaps=[];
  for(const [i,row] of rows.entries()){
   for(const other of rows.slice(i+1)){
    for(const a of row.bars)for(const b of other.bars){
     const open=Math.max(left,a.open,b.open);
     const close=Math.min(right,a.close,b.close);
     if(close>open)overlaps.push({open,close,label:row.name+' + '+other.name});
    }
   }
  }
  overlaps.sort((a,b)=>a.open-b.open);
  const band=({open,close},kind)=>{
   const a=Math.max(left,open),b=Math.min(right,close);
   return '<i class="'+kind+'" style="left:'+pct(a)+';width:'+(b-a)*100/dayMs+'%" title="'+range(a,b)+'"></i>';
  };
  const marker=now>=left&&now<right?'<i class="now-mark" style="left:'+pct(now)+'"></i>':'';
  const ticks=Array.from({length:9},(_,i)=>'<span>'+clock.format(left+i*3*hour).slice(0,2)+'</span>').join('');
  const shading=overlaps.map(o=>band(o,'shared')).join('');
  const first=rows.map(r=>r.current.open).sort((a,b)=>a-b)[0];
  const empty=rows.every(r=>!r.bars.length);
  const nextOpening=Math.floor((first-midnight)/dayMs);
  if(initialView){
   initialView=false;
   if(empty&&nextOpening>0){
    offset=nextOpening;
    return draw(now);
   }
  }
  const buttons=panel.querySelector('.session-nav');
  buttons.querySelector('strong').textContent=stamp(left)+' – '+stamp(right);
  buttons.querySelector('[data-step="next"]').hidden=!empty;
  buttons.querySelector('[data-step="next"]').dataset.offset=nextOpening;
  buttons.querySelector('[data-step="0"]').textContent=t('Now ','Ora ')+clock.format(now);
  refreshAt=Math.floor(now/60000)*60000+60000;
  list.innerHTML='<div class="session-axis">'+ticks+'</div>'+rows.map(({name,current,bars})=>{
   const active=current.open<=now;
   const end=active?current.close:current.open;
   const label=active?t('Open','Aperta'):t('Closed','Chiusa');
   const action=active?t('Closes in','Chiude tra'):t('Opens in','Apre tra');
   return '<div class="session-line"><div><strong>'+name+'</strong> <span class="session-state'+(active?' live':'')+'">'+label+'</span>'+
    '<small>'+day.format(current.open)+' · '+range(current.open,current.close)+'</small></div>'+
    '<div class="session-track">'+bars.map(b=>band(b,'trading')).join('')+shading+marker+'</div>'+
    '<div class="deadline">'+action+' <b data-end="'+end+'"></b></div></div>';
  }).join('')+'<div class="overlaps"><strong>'+t('Overlaps','Sovrapposizioni')+'</strong>'+
   (overlaps.length?overlaps.map(o=>'<span>'+o.label+' <b>'+range(o.open,o.close)+'</b></span>').join(''):t('None in this period','Nessuna in questo periodo'))+'</div>';
 }

 function tick(force=false){
  const now=Date.now();
  if(force||now>=refreshAt)draw(now);
  for(const el of list.querySelectorAll('[data-end]')){
   const seconds=Math.max(0,Math.ceil((Number(el.dataset.end)-now)/1000));
   el.textContent=[Math.floor(seconds/3600),Math.floor(seconds/60)%60,seconds%60].map(pad).join(':');
  }
 }
 const nav=document.createElement('div');
 nav.className='session-nav';
 nav.innerHTML='<strong></strong><button data-step="-1" aria-label="'+t('Previous 24 hours','24 ore precedenti')+'">←</button>'+
  '<button data-step="0"></button><button data-step="1" aria-label="'+t('Next 24 hours','24 ore successive')+'">→</button>'+
  '<button data-step="next">'+t('Next opening','Prossima apertura')+'</button>';
 list.before(nav);
 nav.onclick=event=>{
  const {step,offset:next}=event.target.dataset;
  if(!step)return;
  offset=step==='next'?Number(next):step==='0'?0:offset+Number(step);
  tick(true);
 };
 document.addEventListener('visibilitychange',()=>tick(true));
 tick(true);
 setInterval(()=>{if(!document.hidden)tick()},1000);
})();
