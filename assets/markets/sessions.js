'use strict';
(()=>{
 const panel=document.querySelector('#sessions');
 const zone=panel.querySelector('select');
 const it=document.documentElement.lang==='it';
 const locale=it?'it-IT':'en-GB';
 // Natural Earth 1:110m land (public domain), simplified equirectangular projection.
 function worldClocks(){
  const old=document.querySelector('.banner .zones');
  if(!old||!panel)return;
  const cities=[
   ['Sydney','Australia/Sydney',151.21,-33.87,1040,405],
   ['Tokyo','Asia/Tokyo',139.69,35.68,1000,74],
   [it?'Teheran':'Tehran','Asia/Tehran',51.39,35.69,742,227],
   [it?'Roma':'Rome','Europe/Rome',12.5,41.9,633,54],
   [it?'Londra':'London','Europe/London',-.13,51.51,462,46],
   ['New York','America/New_York',-74.01,40.71,375,202]
  ];
  const land='M337,417 345,419 332,421 316,414 327,417 332,413ZM364,408 366,411 356,411ZM751,404 746,404 747,401ZM976,377 985,378 984,385 978,386 974,378ZM1059,378 1063,379 1059,387 1048,395 1040,394ZM1064,363 1070,369 1076,368 1066,380 1061,374 1064,367 1058,359ZM1075,307 1076,309 1072,309ZM690,296 691,302 681,330 672,330 670,321 673,315 673,304 683,299 688,291ZM971,296 976,300 979,312 987,316 999,333 999,350 990,367 979,372 975,369 971,371 962,369 954,362 955,358 950,361 953,354 948,360 943,353 934,349 894,360 885,358 887,350 880,333 883,334 880,328 882,320 883,323 903,314 917,298 929,300 932,293 938,291 937,288 949,291 947,300 961,308 966,288ZM913,285 910,286 912,283 922,280ZM894,279 897,281 890,282ZM866,275 872,274 887,280 865,278 856,276 858,273ZM996,271 991,274 985,272 992,271 995,268 997,268ZM931,264 933,267 924,265ZM942,258 946,265 955,260 974,267 983,273 982,277 992,287 984,285 974,278 968,283 953,280 956,277 954,271 941,266 939,267 936,263 941,262 932,258ZM916,251 911,254 901,254 903,259 910,257 905,261 909,271 904,269 903,263 901,272 898,271 896,263 900,253ZM926,252 924,258 923,250ZM857,273 848,268 826,239 832,239 852,255 850,257 858,264ZM894,250 897,252 893,253 888,267 871,264 867,256 869,249 879,246 890,234 898,239 892,245ZM919,230 916,238 911,231 906,233 916,226ZM784,236 780,235 780,226 785,232ZM357,225 354,225 357,222ZM912,224 909,228 907,226 909,222 910,224 912,221ZM896,227 892,230 899,221ZM906,219 909,220 906,224ZM917,219 914,225 913,217ZM905,216 904,218 901,215ZM904,199 908,204 905,212 912,214 912,217 900,210ZM322,195 335,199 318,201 317,199 323,199 320,196ZM871,199 866,199 866,197 872,195ZM73,198 72,194 76,196ZM301,187 317,194 307,195 309,194 304,190 295,187 285,189 293,185ZM904,187 902,189 900,184 904,179ZM309,175 308,177 307,174ZM587,140 585,145 577,142ZM568,131 569,137 566,138 564,132ZM963,144 961,150 947,155 945,151 933,153 936,156 934,161 931,161 928,155 938,149 947,148 950,143 958,140 961,131 964,131 966,135ZM569,129 568,131 566,128 568,126ZM972,122 976,122 977,125 960,130 966,118ZM372,103 370,106 380,107 381,115 377,112 374,114 362,112 368,103 372,100ZM142,93 145,93 146,98ZM971,103 974,108 970,107 968,111 971,117 966,117 965,95 968,92ZM520,98 510,100 511,93 520,89 523,91ZM578,88 576,91 573,88ZM81,84 76,83 82,81ZM531,79 528,82 534,82 531,87 545,97 544,101 524,105 530,101 524,99 527,98 526,95 531,93 523,89 522,85 525,79ZM285,58 300,64 278,64ZM496,56 499,60 484,65 472,63 475,62 468,60 473,59 467,58ZM312,54 308,52 312,50 315,52ZM15,55 30,57 22,59 21,62 4,57 0,60 0,48ZM253,48 241,47 245,45ZM4,42 0,40 7,41ZM268,47 268,50 272,47 278,53 283,45 292,46 296,48 296,52 283,55 278,61 261,69 256,78 260,79 263,84 293,90 294,95 300,101 304,97 301,91 310,85 304,79 308,75 306,68 318,68 331,72 332,78 337,80 346,74 355,86 368,91 373,99 360,104 341,104 327,115 345,107 347,109 345,111 347,116 355,117 358,114 361,117 344,124 342,122 347,119 339,120 328,126 330,130 319,132 324,132 318,133 315,138 313,137 312,143 311,138 309,140 313,148 296,161 299,179 288,165 272,164 270,168 258,166 250,170 246,188 251,197 257,201 264,199 269,192 279,190 273,207 290,209 289,222 296,229 301,226 309,229 315,222 325,218 325,228 330,219 335,223 354,223 353,225 369,237 378,238 386,242 390,250 389,255 405,260 406,263 420,264 433,270 436,277 424,294 417,321 397,330 393,341 379,358 371,360 365,357 370,366 362,371 353,371 352,378 345,378 350,383 338,392 337,394 343,397 342,399 333,407 336,412 327,414 327,416 315,412 313,401 318,396 313,395 317,387 320,388 322,382 317,385 319,366 326,352 330,314 326,307 312,299 301,277 296,273 301,263 297,262 297,258 309,243 305,230 301,228 297,233 283,225 278,215 229,200 224,195 222,187 198,160 196,160 196,165 212,185 210,187 203,181 203,177 195,172 198,169 188,156 178,151 167,134 166,110 172,114 171,108 158,103 156,98 138,81 99,72 85,78 88,71 65,87 46,92 67,82 69,78 54,79 54,76 42,70 46,66 58,64 55,62 58,61 45,62 36,58 55,57 40,50 70,41 130,48 156,44 213,53 217,51 214,50 215,49 222,49 236,52 247,49 252,50 252,53 257,48 251,45 254,39ZM197,36 210,36 215,40 215,36 220,36 237,46 232,46 233,49 192,47 188,45 203,44 186,43 192,41 182,40ZM280,36 283,37 293,34 298,39 307,37 323,40 336,45 339,47 334,49 354,54 348,60 336,56 346,65 345,67 334,64 342,69 315,61 307,62 304,61 306,59 318,59 321,52 303,44 274,44 269,38 275,34 283,34ZM239,33 248,34 246,36 250,37 250,40 232,37 239,37 235,35ZM260,37 254,39 252,35 268,33ZM179,41 171,42 162,39 168,34 165,32 187,32 193,35ZM975,28 957,31 951,29 956,27ZM244,25 246,30 232,28 232,26ZM215,26 222,27 221,30 199,32 205,30 187,29 194,26 213,29 209,26ZM713,43 695,41 707,30 747,25 715,32 706,38ZM256,24 300,30 263,30 258,26 249,25ZM191,22 189,25 171,27ZM861,24 882,27 868,32 910,36 910,34 921,34 934,43 937,39 960,41 957,38 961,36 1017,42 1023,47 1044,46 1049,49 1052,48 1051,45 1076,47 1080,48 1080,60 1072,61 1078,67 1061,70 1051,75 1031,75 1026,80 1030,82 1026,90 1010,102 1008,85 1031,72 1033,67 1020,73 1018,70 1010,71 1003,76 1005,78 967,78 945,91 960,92 964,98 955,116 945,125 937,125 923,136 928,145 927,150 919,152 918,145 921,144 914,141 916,136 903,138 905,132 894,137 897,143 907,143 897,150 906,160 905,170 888,187 872,191 871,194 866,190 858,196 868,215 868,220 855,229 855,225 840,215 838,227 849,238 853,251 844,247 840,236 835,232 836,221 831,204 823,207 823,200 814,187 801,191 799,195 781,207 780,224 773,231 761,207 758,191 751,192 739,179 712,178 709,174 704,176 695,171 690,165 684,165 692,181 695,178 695,183 702,183 709,176 711,182 719,188 706,203 670,217 668,205 644,171 645,166 642,172 637,165 651,189 652,199 670,218 668,220 674,224 693,219 693,223 683,242 658,269 662,299 644,314 647,326 638,332 637,341 617,357 599,359 595,357 595,350 586,336 583,321 575,309 581,287 576,270 566,258 568,244 566,241 558,242 553,236 534,241 513,241 490,218 487,211 492,201 489,189 497,176 511,165 512,157 522,148 533,149 544,145 569,143 573,144 571,154 597,164 605,156 627,162 641,162 648,145 623,145 619,137 641,129 655,132 665,129 650,119 657,113 645,116 649,120 642,122 637,119 640,117 632,115 623,127 626,132 608,134 612,142 609,141 607,146 598,134 599,130 579,118 578,123 595,134 591,134 588,141 586,135 567,122 549,126 549,129 542,132 540,139 534,145 524,147 513,144 512,126 536,123 536,117 526,109 535,109 534,106 544,105 554,96 564,94 566,84 572,82 573,86 569,89 573,93 599,92 604,89 605,83 612,84 613,80 610,77 627,75 609,75 604,73 605,65 616,60 607,58 594,67 591,71 596,75 590,79 588,87 579,89 571,77 565,80 557,79 555,69 584,52 614,42 624,41 634,44 630,44 633,46 661,51 663,55 660,56 640,55 644,57 645,62 651,63 652,60 659,61 666,56 672,57 674,55 670,49 679,50 680,52 677,54 679,55 701,48 720,50 723,48 722,45 746,51 748,49 741,47 740,42 748,36 758,37 756,41 761,50 754,56 757,56 765,52 761,46 763,43 759,41 764,37 769,42 768,39 773,38 785,40 782,34 800,33 798,32 802,30 842,26 853,22ZM240,20 224,20 227,19 224,17ZM855,20 838,21 846,17ZM595,16 605,18 588,25 571,16ZM616,14 622,15 609,17 592,14ZM840,18 814,14 828,11 841,16ZM279,16 283,17 268,20 250,15 263,11ZM334,6 354,8 309,17 314,19 298,26 272,26 277,23 275,21 285,22 276,20 285,17 279,14 294,14 277,13 265,9ZM459,4 477,7 446,9 503,11 480,14 487,15 481,19 485,24 475,25 480,27 481,29 478,30 482,32 469,35 473,38 466,38 475,43 463,41 461,44 473,45 421,59 412,67 410,75 395,72 385,64 378,53 387,45 376,46 377,43 386,43 372,40 376,37 364,28 334,27 326,24 340,23 320,21 343,17 336,15 352,10 389,8 406,10 400,7 410,5Z';
  const section=document.createElement('section');
  section.className='panel world-time';
  section.setAttribute('aria-labelledby','world-heading');
  const markers=cities.map(([name,,lon,lat,a,b],i)=>{
   const x=(180+lon)*3,y=(85-lat)*3;
   return '<g><path d="M'+x+' '+y+' L'+a+' '+b+'" stroke="#235880" stroke-width="3"/>'+
    '<circle cx="'+x+'" cy="'+y+'" r="10" fill="#00796f" stroke="white" stroke-width="4"/>'+
    '<circle cx="'+a+'" cy="'+b+'" r="27" fill="#133e63"/>'+
    '<text x="'+a+'" y="'+(b+12)+'" fill="white" font-size="36" font-weight="700" text-anchor="middle">'+(i+1)+'</text></g>';
  }).join('');
  section.innerHTML='<style>'+
   '.world-time.panel{display:grid;grid-template-columns:1.35fr 1fr;gap:16px;align-items:center;margin:14px 0;padding:16px;min-width:0}'+
   '.world-time svg{width:100%;height:auto;display:block;max-height:230px;background:#f1f7fb;border-radius:12px}'+
   '.world-time h2{font-size:19px;margin:0 0 10px}.world-time ol{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));list-style:none;padding:0;margin:0;gap:12px 6px}'+
   '.world-time li{font-size:14px;white-space:nowrap}.world-time i{display:inline-block;background:#133e63;color:white;border-radius:50%;font:600 12px/19px sans-serif;text-align:center;width:19px;margin-right:4px}'+
   '.world-time b{display:block;font:600 clamp(19px,2vw,25px)/1.3 system-ui;font-variant-numeric:tabular-nums}'+
   '@media(max-width:820px){.world-time.panel{grid-template-columns:minmax(0,1fr);padding:10px;gap:10px}.world-time li{font-size:13px}.world-time h2{font-size:17px}}'+
   '@media(max-width:365px){.world-time ol{grid-template-columns:repeat(2,minmax(0,1fr))}}'+
   '</style><svg viewBox="0 0 1080 440" aria-hidden="true"><path fill="#b8d1df" d="'+land+'"/>'+markers+'</svg>'+
   '<div><h2 id="world-heading">'+(it?'Ora nel mondo':'World clocks')+'</h2><ol>'+
   cities.map(([name,zone],i)=>'<li><i aria-hidden="true">'+(i+1)+'</i>'+name+'<b data-zone="'+zone+'"></b></li>').join('')+'</ol></div>';
  const now=new Date();
  for(const el of section.querySelectorAll('[data-zone]')){
   el.textContent=now.toLocaleTimeString('en-GB',{timeZone:el.dataset.zone,hour:'2-digit',minute:'2-digit',hourCycle:'h23'});
  }
  panel.before(section);
  old.remove();
  // market-kit.js updates all data-zone clocks every ten seconds.
 }
 worldClocks();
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
  const selected=zone.value;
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
 zone.addEventListener('change',()=>{offset=0;tick(true)});
 document.addEventListener('visibilitychange',()=>tick(true));
 tick(true);
 setInterval(()=>{if(!document.hidden)tick()},1000);
})();
