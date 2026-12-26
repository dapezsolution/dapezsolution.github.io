'use strict';
(()=>{
 const panel=document.querySelector('#sessions');
 const zone=panel.querySelector('select');
 const it=document.documentElement.lang==='it';
 const locale=it?'it-IT':'en-GB';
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
 function render(){
  const now=Date.now();
  const day=new Intl.DateTimeFormat(locale,{timeZone:zone.value,weekday:'short',day:'numeric',month:'short'});
  const clock=new Intl.DateTimeFormat(locale,{timeZone:zone.value,hour:'2-digit',minute:'2-digit',hourCycle:'h23'});
  panel.querySelector('.session-list').innerHTML=sessions.map(([name,city,start])=>{
   const date=new Date(wallTime(now,city));
   date.setUTCHours(start,0,0,0);
   while([0,6].includes(date.getUTCDay())||instant(+date+9*3600000,city)<=now){
    date.setUTCDate(date.getUTCDate()+1);
   }
   const open=instant(+date,city);
   const close=instant(+date+9*3600000,city);
   const active=now>=open;
   const label=active?(it?'Aperta':'Open'):(it?'Chiusa':'Closed');
   const endDay=day.format(open)===day.format(close)?'':' (+1)';
   return '<div><strong>'+name+'</strong><span class="session-state'+(active?' live':'')+'">'+label+'</span>'+
    '<small>'+day.format(open)+'</small><b>'+clock.format(open)+' – '+clock.format(close)+endDay+'</b></div>';
  }).join('');
 }
 zone.addEventListener('change',render);
 document.addEventListener('visibilitychange',render);
 render();
 setInterval(render,10000);
})();
