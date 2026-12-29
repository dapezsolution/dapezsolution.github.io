'use strict';
(() => {
  const root = document.querySelector('[data-calendar]');
  if (!root) return;
  const base = new URL('.', document.currentScript.src);
  const {t, locale, flag} = MarketData;
  const mode = root.dataset.calendar, full = mode === 'full', home = mode === 'home';
  const title = t('Economic calendar', 'Calendario economico');
  const url = 'economic-calendar.html';
  const zones = {'Asia/Tehran':t('Tehran','Teheran'), 'Europe/Rome':t('Rome','Roma'),
    'Europe/London':t('London','Londra'), 'America/New_York':'New York', 'Asia/Tokyo':'Tokyo', 'Australia/Sydney':'Sydney', UTC:'UTC'};
  const countries = {
    IRR:['IR','Iran'], USD:['US',t('United States','Stati Uniti')], EUR:['EU',t('Euro area / EU','Area euro / UE')],
    GBP:['GB',t('United Kingdom','Regno Unito')], JPY:['JP',t('Japan','Giappone')]
  };
  const impact = ['',t('Low','Basso'),t('Medium','Medio'),t('High','Alto')];
  const assets = {
    rates:t('Interest rate expectations can move currencies, gold and equity indices.','Le attese sui tassi possono muovere valute, oro e indici azionari.'),
    iran:t('Changes in bank funding conditions can affect the rial and Tehran stocks.','Le condizioni di finanziamento delle banche possono influire sul rial e sulla Borsa di Teheran.'),
    prices:t('Inflation can change expectations for interest rates and exchange rates.','L’inflazione può cambiare le attese sui tassi di interesse e sui cambi.'),
    activity:t('A change in demand or output can affect currency and equity markets.','Le variazioni della domanda o della produzione possono influire su valute e azioni.'),
    jobs:t('Labour market data can shift rate expectations and affect currencies and gold.','I dati sul lavoro possono cambiare le attese sui tassi e incidere su valute e oro.'),
    oil:t('Changes in US crude stocks can affect WTI, Brent and energy shares.','Le variazioni delle scorte USA possono incidere su WTI, Brent e titoli energetici.')
  };
  const types = {};
  function define(code,group,items) {
    for (const [kind,[level,en,it,unit]] of Object.entries(items)) types[kind]={code,level,name:t(en,it),group,unit};
  }
  define('IRR','iran',{
    repo:[3,'Minimum accepted repo rate','Tasso repo minimo accettato','%'],
    omo:[2,'Open market operations · repo volume','Operazioni di mercato aperto · volume repo','tn'],
    policy:[2,'Monetary policy operations','Operazioni di politica monetaria'],
    auction:[2,'Government sukuk auction','Asta di sukuk di Stato'],
    auctionResult:[2,'Government sukuk auction results','Esito dell’asta di sukuk di Stato'],
    liquidity:[2,'Money supply growth','Crescita della massa monetaria'],
    monetary:[2,'Monetary and economic indicators','Indicatori monetari ed economici'],
    iranCpi:[3,'Inflation report','Rapporto sull’inflazione'],iranGdp:[3,'GDP growth report','Rapporto sulla crescita del PIL']
  });
  define('USD','rates',{
    fed:[3,'Fed interest rate decision','Decisione della Fed sui tassi'],
    minutes:[3,'FOMC meeting minutes','Verbali della riunione del FOMC'],
    balance:[2,'Federal Reserve balance sheet','Bilancio della Federal Reserve','B']
  });
  define('USD','jobs',{
    jobs:[3,'Nonfarm payrolls · monthly change','Occupati non agricoli · variazione mensile','K'],
    jolts:[3,'JOLTS job openings','Posti vacanti JOLTS','K'],earnings:[1,'Real earnings','Retribuzioni reali'],
    metro:[1,'Metro area employment and unemployment','Occupazione e disoccupazione nelle aree metropolitane'],
    costs:[2,'Employment cost index','Indice del costo del lavoro']
  });
  define('USD','prices',{
    cpi:[3,'Consumer prices · YoY','Prezzi al consumo · annui','%'],
    pce:[3,'PCE inflation · YoY','Inflazione PCE · annua','%'],
    ppi:[3,'Producer prices · MoM','Prezzi alla produzione · mensili','%'],
    imports:[1,'Import and export prices','Prezzi all’importazione e all’esportazione']
  });
  define('USD','activity',{gdp:[3,'Gross domestic product','Prodotto interno lordo'],trade:[2,'Trade in goods and services','Scambi di beni e servizi'],industrial:[2,'Industrial production','Produzione industriale']});
  define('USD','oil',{oil:[3,'Crude oil inventories · weekly change','Scorte di greggio · variazione settimanale','M']});
  define('EUR','prices',{flash:[3,'Euro area inflation · flash estimate','Inflazione dell’area euro · stima flash'],hicp:[3,'Harmonised consumer prices','Prezzi al consumo armonizzati'],euPpi:[2,'Industrial producer prices','Prezzi alla produzione industriale'],house:[1,'House prices','Prezzi delle abitazioni']});
  define('EUR','jobs',{euJobs:[2,'Unemployment','Disoccupazione']});
  define('EUR','activity',{retail:[2,'Retail trade','Commercio al dettaglio'],euIndustry:[2,'Industrial production','Produzione industriale'],euTrade:[2,'International trade in goods','Commercio internazionale di beni'],euGdp:[3,'GDP · preliminary flash estimate','PIL · stima flash preliminare'],debt:[1,'Government debt','Debito pubblico'],deficit:[1,'Government deficit','Disavanzo pubblico']});
  define('EUR','rates',{ecb:[3,'ECB interest rate decision','Decisione della BCE sui tassi']});
  define('GBP','rates',{boe:[3,'Bank of England rate decision','Decisione della Bank of England sui tassi']});
  define('JPY','rates',{
    boj:[3,'Bank of Japan policy decision','Decisione di politica monetaria della BoJ'],
    opinions:[2,'BoJ summary of opinions','Sintesi delle opinioni della BoJ'],
    loans:[1,'Average interest rates on loans','Tassi medi sui prestiti'],payments:[1,'Payment and settlement statistics','Statistiche sui pagamenti e regolamenti'],
    base:[2,'Monetary base','Base monetaria'],accounts:[1,'Bank of Japan accounts','Conti della Banca del Giappone'],
    money:[2,'Money stock','Massa monetaria'],bojMinutes:[2,'BoJ meeting minutes','Verbali della BoJ']
  });
  define('JPY','prices',{cgpi:[2,'Corporate goods prices','Prezzi dei beni aziendali'],sppi:[2,'Services producer prices','Prezzi alla produzione dei servizi']});
  define('JPY','activity',{tankan:[3,'Tankan business survey','Indagine Tankan']});

  const icons={
    refresh:'M21 11a9 9 0 1 0-2 7M21 4v7h-7',
    zone:'M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0M2 12h20M12 2c-6 5-6 15 0 20 6-5 6-15 0-20',
    down:'m6 9 6 6 6-6',prev:'m15 6-6 6 6 6',next:'m9 6 6 6-6 6',
    options:'M3 6h4m4 0h10M3 18h10m4 0h4M11 6a2 2 0 1 1-4 0 2 2 0 1 1 4 0M17 18a2 2 0 1 1-4 0 2 2 0 1 1 4 0',
    date:'M3 5h18v16H3zM7 3v5m10-5v5M3 11h18M7 15h2m4 0h2',
    time:'M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0M12 6v6l4 2',
    arrow:'M3 12h17m-7-7 7 7-7 7',info:'M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0M12 11v6m0-10v.4'
  };
  const icon=k=>'<svg class="ec-icon" aria-hidden="true" viewBox="0 0 24 24"><path d="'+icons[k]+'"/></svg>';
  const esc=v=>String(v).replace(/[&<>"']/g,s=>'&#'+s.charCodeAt(0)+';');
  const link=(href,label)=>String(href).startsWith('https://')?'<a href="'+esc(href)+'" target="_blank" rel="noopener noreferrer">'+esc(label)+' ↗</a>':'';
  const storage='dapez.cal.1';
  const defaults={zone:t('Asia/Tehran','Europe/Rome'),auto:true,home:true,markets:true,count:true,iran:true,global:true,full:true};
  function prefs(){
    try {return {...defaults,...JSON.parse(localStorage.getItem(storage))};}catch{return {...defaults};}
  }
  let state=prefs(), settings={}, data, fetching=false, failed=false, display=false, focusDay='', currency='', level=0, range=full?'week':'today', group='all', expanded='', lastDay, lastEvent, onlyUpcoming=false;
  const zone=()=>zones[state.zone]?state.zone:defaults.zone;
  const format=(when,opt,tz=zone())=>new Intl.DateTimeFormat(locale,{timeZone:tz,...opt}).format(new Date(when));
  const day=(d=Date.now())=>new Intl.DateTimeFormat('sv-SE',{timeZone:zone()}).format(new Date(d));
  const time=d=>format(d,{hour:'2-digit',minute:'2-digit',hourCycle:'h23'});
  const dated=(d,opts={})=>format(d,{day:'numeric',month:'short',...opts},'UTC');
  const plus=(d,n)=>new Date(Date.parse(d)+86400000*n).toISOString().slice(0,10);
  const dates={today:t('Today','Oggi'),tomorrow:t('Tomorrow','Domani'),week:t('This week','Questa settimana'),next:t('Next week','Prossima settimana'),all:t('All dates','Tutte le date')};
  const strings={actual:t('Actual','Effettivo'),forecast:t('Forecast','Previsione'),previous:t('Previous','Precedente')};
  const groups={all:t('All','Tutti'),iran:'Iran',global:t('Global','Mondo')};
  const key=e=>e.kind+e.at;
  function windowDates(){
    const today=day(), monday=plus(today,-((new Date(today).getUTCDay()+6)%7));
    if(range==='all')return [null,null];
    if(range==='month'){
      const end=new Date(focusDay);
      end.setUTCMonth(end.getUTCMonth()+1,0);
      return [focusDay,end.toISOString().slice(0,10)];
    }
    const first={today,tomorrow:plus(today,1),week:monday,next:plus(monday,7),custom:focusDay}[range];
    return [first,plus(first,['week','next'].includes(range)?6:0)];
  }
  function events(){
    const today=day(), now=Date.now();
    return (data?.events||[]).filter(e=>Object.hasOwn(types,e.kind)).map(e=>{
      const fixed=e.at.length>10;
      const date=fixed?day(e.at):e.at;
      const past=fixed?Date.parse(e.at)<=now:date<today;
      return {...e,...types[e.kind],date,fixed,past};
    }).filter(e=>{
      const region=e.code==='IRR'?'iran':'global';
      return settings[region]!==false && state[region] && (group==='all'||group===region) &&
        (!currency||currency===e.code) && (!level||level===e.level) && !(onlyUpcoming && e.past);
    }).sort((a,b)=>a.date.localeCompare(b.date)||Number(b.fixed)-Number(a.fixed)||a.at.localeCompare(b.at));
  }
  function select(id,label,options,value) {
    return '<select data-select="'+id+'" aria-label="'+label+'">'+Object.entries(options).map(([k,v])=>'<option value="'+k+'" '+(k===String(value)?'selected':'')+'>'+v+'</option>').join('')+'</select>';
  }
  function button(action,label,content,attr=''){
    return '<button type="button" data-action="'+action+'" title="'+label+'" aria-label="'+label+'" '+attr+'>'+content+'</button>';
  }
  const toggle=(id,name)=>button('toggle-'+id,name,'<i></i>'+name,'class="ec-toggle" role="switch" aria-checked="'+!!state[id]+'"');
  function segment(id,items,current) {
    return '<div class="ec-seg">'+Object.entries(items).map(([k,v])=>button(id+'-'+k,v,v,'aria-pressed="'+(current===k)+'"')).join('')+'</div>';
  }
  const zoneSelect=()=>'<label class="ec-zone">'+icon('zone')+select('zone',t('Time zone','Fuso orario'),zones,zone())+'</label>';
  const money=code=>'<span class="ec-money" title="'+countries[code][1]+'">'+flag(countries[code][0])+code+'</span>';
  const bars=n=>'<span role="img" title="'+impact[n]+'" aria-label="'+impact[n]+'" class="ec-bars ec-l'+n+'"><i></i><i></i><i></i></span>';
  function value(e,k){
    const num=e[k];
    if(!Number.isFinite(num))return '<span class="ec-na">—</span>';
    const v=num.toLocaleString(locale,{maximumFractionDigits:3,minimumFractionDigits:e.kind==='repo'||k==='forecast'?2:0});
    return v+({K:t('K',' mila'),M:t('M',' mln'),'%':'%'}[e.unit]||'');
  }
  function clock(e){
    return e.fixed?time(e.at):'<abbr title="'+t('Time not specified','Orario non indicato')+'">'+t('TBA','N/D')+'</abbr>';
  }
  function remaining(at){
    let sec=Math.max(0,Math.ceil((Date.parse(at)-Date.now())/1000));
    const days=Math.floor(sec/86400);
    return (days?days+t('d ','g '):'')+[Math.floor(sec/3600)%24,Math.floor(sec/60)%60,sec%60].map(x=>String(x).padStart(2,'0')).join(':');
  }
  function status(e){
    if(e.past)return e.released||e.actual!=null?t('Released','Pubblicato'):t('Past','Passato');
    return e.fixed?t('Scheduled','In programma'):t('Time not specified','Orario non indicato');
  }
  const countdown=e=>e.fixed&&!e.past&&state.count?'<span data-at="'+esc(e.at)+'">'+remaining(e.at)+'</span>':status(e);
  function details(e){
    const units={B:t('Billions of US dollars','Miliardi di dollari USA'),K:t('Thousands of jobs','Migliaia di posti'),M:t('Million barrels, excluding the strategic reserve','Milioni di barili, riserva strategica esclusa'),tn:t('Trillion rials','Migliaia di miliardi di rial')};
    const updated=e.modelDate?dated('2000-'+e.modelDate.split('/').map(x=>x.padStart(2,'0')).join('-')):'';
    const ref=e.period?(e.period.length===7?format(e.period+'-01',{month:'long',year:'numeric'},'UTC'):dated(e.period,{year:'numeric'})):'';
    return '<div class="ec-detail"><div><strong>'+status(e)+' · '+t(impact[e.level]+' impact','Impatto '+impact[e.level].toLowerCase())+'</strong>'+
      (ref?' · '+(e.kind==='oil'?t('Week ending ','Settimana al '):'')+ref:'')+(units[e.unit]?' · '+units[e.unit]:'')+
      '<p>'+assets[e.group]+'</p><div class="ec-sources">'+link(e.url,e.source)+(e.valueUrl?link(e.valueUrl,t('Data series','Serie storica')):'')+
      (e.modelUrl?link(e.modelUrl,t('Cleveland Fed model · ','Modello Fed di Cleveland · ')+updated):'')+'</div></div>'+
      '<div class="ec-end">'+(e.fixed&&!e.past&&state.count?icon('time')+countdown(e):'')+
      (!e.past?button('export',t('Save event','Salva evento'),icon('date')+' .ics'):'')+'</div></div>';
  }
  function row(e,nearest){
    const open=expanded===key(e);
    const cells=Object.entries(strings).map(([k,name])=>'<span class="ec-num ec-'+k+'"><small>'+name+'</small>'+value(e,k)+(k==='forecast'&&e.modelUrl?'*':'')+'</span>').join('');
    const unit=!home&&({tn:t('Trillion rials','Migliaia di miliardi di rial'),B:t('Billion US dollars','Miliardi di dollari USA')})[e.unit];
    const lead=home?'<span class="ec-date">'+dated(e.date)+'</span>':'';
    const cols=lead+'<span class="ec-time">'+clock(e)+'</span>'+money(e.code)+bars(e.level)+'<span class="ec-name">'+e.name+(unit?'<small>'+unit+'</small>':'')+'</span>'+
      (home?'<span class="ec-remaining">'+countdown(e)+'</span>':cells)+icon('down');
    return '<div class="ec-entry '+(nearest?'ec-near':'')+' '+(open?'ec-open':'')+'"><button class="ec-grid" type="button" data-action="row" data-key="'+esc(key(e))+'" aria-expanded="'+open+'">'+cols+'</button>'+(open?details(e):'')+'</div>';
  }
  function table(list,next){
    if(!list.length)return '<div class="ec-empty">'+icon('date')+t('No matching events for this period.','Nessun evento per questo periodo.')+
      (full?button('reset',t('Show all','Mostra tutto'),t('Show all dates','Mostra tutte le date')):'<a href="'+url+'">'+title+' →</a>')+'</div>';
    let last='';
    return '<div class="ec-table">'+(!home?'<div class="ec-grid ec-head"><span>'+t('Time','Ora')+'</span><span>'+t('Currency','Valuta')+'</span><span>'+t('Impact','Impatto')+'</span><span>'+t('Event','Evento')+'</span>'+Object.values(strings).map(x=>'<span>'+x+'</span>').join('')+'<span></span></div>':'')+
    list.map(e=>{
      const sep=(full||range==='month')&&last!==e.date?'<div class="ec-day">'+dated(e.date,{weekday:'long',month:'long'})+(e.date===day()?'<b>'+dates.today+'</b>':'')+'</div>':'';
      last=e.date;
      return sep+row(e,e===next);
    }).join('')+'</div>';
  }
  function monthSelect(){
    const available=new Set((data?.events||[]).filter(e=>Object.hasOwn(types,e.kind))
      .map(e=>(e.at.length>10?day(e.at):e.at).slice(0,7)));
    const options={'':full?t('Choose month','Scegli mese'):dates.today};
    for(const key of [...available].sort()){
      options[key]=format(key+'-01',{month:'long',year:'numeric'},'UTC');
    }
    const value=range==='month'?focusDay.slice(0,7):'';
    if(value&&!available.has(value))options[value]=value+' · '+t('No events','Nessun evento');
    return select('month',t('Month and year','Mese e anno'),options,value);
  }
  function controls() {
    const countryOptions={'':t('Country / currency','Paese / valuta')};
    for(const [code,[,name]] of Object.entries(countries))countryOptions[code]=name+' · '+code;
    const filters=select('currency',countryOptions[''],countryOptions,currency)+select('level',t('Impact','Impatto'),[t('Impact','Impatto'),...impact.slice(1)],level);
    const [first,end]=windowDates();
    const caption=first?dated(first,{year:'numeric'})+(end!==first?' – '+dated(end,{year:'numeric'}):''):dates.all;
    return '<div class="ec-filters">'+segment('range',dates,range)+'<div class="ec-pick">'+monthSelect()+
      '<label>'+icon('date')+t('Day','Giorno')+'<input aria-label="'+t('Select date','Scegli data')+'" type="date" value="'+(first||day())+'"></label></div></div>'+
      '<p class="ec-meta">'+caption+'</p>'+
      '<div class="ec-filters">'+segment('group',groups,group)+filters+
      '<label class="ec-only"><input type="checkbox" data-select="upcoming" '+(onlyUpcoming?'checked':'')+'>'+t('Upcoming only','Solo futuri')+'</label>'+
      '<div class="ec-legend">'+impact.map((v,n)=>n?bars(n)+v:'').join('')+'</div></div>';
  }
  function options(){
    const options={count:t('Countdown','Conto alla rovescia'),iran:'Iran',global:groups.global,home:t('Home preview','Riquadro in home'),markets:t('Markets preview','Riquadro nei mercati'),full:title};
    return '<div class="ec-options">'+Object.entries(options).map(([k,v])=>settings[k]!==false?toggle(k,v):'').join('')+
      '<small>'+t('Saved on this device for both languages.','Preferenze salvate su questo dispositivo per entrambe le lingue.')+'</small></div>';
  }
  function notice() {
    const refresh=failed||!data||Date.now()-Date.parse(data.checked)>2*3600000;
    const messages=[];
    if(settings.automatic===false||!state.auto)messages.push(t('Automatic refresh off','Aggiornamenti automatici disattivati'));
    if(data&&refresh)messages.push(t('Saved calendar · check the original releases','Calendario salvato · verifica le fonti originali'));
    if(data?.errors?.length)messages.push(t('Some feeds unavailable','Alcune fonti non disponibili')+' ('+esc([...new Set(data.errors.map(k=>k.startsWith('bls')||['jobs','cpi','jolts','ppi'].includes(k)?'BLS':['oil','eia'].includes(k)?'EIA':k))].join(', '))+')');
    if(!data)messages.push(fetching?t('Loading calendar…','Caricamento…'):t('Data unavailable. Use refresh to retry.','Dati non disponibili. Riprova con Aggiorna.'));
    return messages.length?'<div class="ec-note" role="status">'+icon('info')+messages.join(' · ')+'</div>':'';
  }
  function summary(next){
    if(!next)return '';
    return '<div class="ec-lead"><div class="ec-label">'+icon('time')+t('Next timed event','Prossimo evento con orario')+'</div>'+
      money(next.code)+'<strong>'+next.name+'</strong><span class="ec-meta">'+dated(next.date)+' · '+time(next.at)+'</span>'+
      (state.count?'<b>'+countdown(next)+'</b>':'')+'</div>';
  }
  function info(list){
    const c=data.values?.inflation;
    const months='Farvardin Ordibehesht Khordad Tir Mordad Shahrivar Mehr Aban Azar Dey Bahman Esfand'.split(' ');
    return '<div class="ec-info">'+(list.some(e=>e.modelUrl)?'<p>* '+t('Cleveland Fed model estimate, not a market consensus.','Stima del modello della Fed di Cleveland, non consenso di mercato.')+'</p>':'')+
      '<p>'+t('A dash means no verified figure. Previous shows the last available reading. TBA means no confirmed time. Impact levels are editorial estimates.','Un trattino indica un dato non disponibile. Precedente indica l’ultimo valore disponibile. N/D indica un orario non confermato. L’impatto è una stima redazionale.')+'</p>'+
      (c&&state.iran&&settings.iran&&group!=='global'&&(!currency||currency==='IRR')?'<p><b>'+t('Iran · annual inflation','Iran · inflazione annua')+'</b> · '+months[c.month]+' '+esc(c.year)+' · '+value({...c,unit:'%'},'actual')+' ('+strings.previous+' '+value({...c,unit:'%'},'previous')+') · '+link(c.url,t('Central Bank of Iran','Banca centrale iraniana'))+'</p>':'')+
      '<details><summary>'+t('Sources and methodology','Fonti e metodologia')+'</summary><p>'+t('Selected releases from the Central Bank of Iran, Federal Reserve, BLS, BEA, EIA, Eurostat, ECB, Bank of England and Bank of Japan. Expand any row for its source. Iranian notices appear when published or when an auction date is confirmed. Dates without a time stay in the source’s local calendar. Weeks begin on Monday.','Pubblicazioni selezionate di Banca centrale iraniana, Federal Reserve, BLS, BEA, EIA, Eurostat, BCE, Bank of England e Banca del Giappone. Apri una riga per vedere la fonte. Gli avvisi iraniani appaiono alla pubblicazione o alla conferma dell’asta. Le date senza orario restano nel calendario locale della fonte. La settimana inizia di lunedì.')+
      '</p><p>'+t('The calendar refreshes about every 30 minutes. BLS and EIA schedules are checked daily, with an additional check for weekly oil releases. Selected US labour and price series are checked every six hours. Figures can be revised. Elapsed times alone do not confirm publication.','Il calendario si aggiorna circa ogni 30 minuti. I calendari di BLS ed EIA sono verificati ogni giorno, con un controllo aggiuntivo per i dati settimanali sul petrolio. Alcune serie USA su lavoro e prezzi vengono controllate ogni sei ore. I dati possono essere rivisti. Il solo trascorrere del tempo non conferma la pubblicazione.')+'</p></details></div>';
  }
  function render(){
    const active=root.contains(document.activeElement)?document.activeElement:null;
    const saved=active?.dataset;
    const disclosure=root.querySelector('details')?.open;
    const available=settings.enabled!==false&&settings[mode]!==false;
    document.querySelector('[data-calendar-link]').hidden=settings.enabled===false;
    root.hidden=!available&&!full;
    if(!available) {
      root.innerHTML=full?'<h1>'+title+'</h1><p>'+t('Calendar currently disabled.','Calendario disattivato.')+'</p>':'';
      return;
    }
    if(!state[mode]){
      root.innerHTML='<div class="ec-closed">'+icon('date')+title+toggle(mode,t('Show','Mostra'))+'</div>';
      return;
    }
    const today=day(), [from,to]=windowDates();
    const all=events();
    const list=home?all.filter(e=>!e.past).slice(0,5):all.filter(e=>!from||e.date>=from&&e.date<=to);
    const next=list.find(e=>!e.past&&e.fixed);
    lastDay=today;
    lastEvent=all.find(e=>!e.past&&e.fixed)?.at;
    const label=home?t('Next five events','Prossimi cinque eventi'):t('Today’s events','Eventi di oggi');
    const stamp=data?format(data.checked,{day:'numeric',month:'short',hour:'2-digit',minute:'2-digit'}):'';
    const updated=stamp?t('Checked ','Verificato ')+stamp+' · '+zones[zone()]:'';
    root.innerHTML='<div class="ec-shell"><div class="ec-top"><div>'+
      (full?'<p class="ec-kicker">'+t('Iran & global markets','Iran e mercati globali')+'</p><h1>'+title+'</h1>':
      '<h2><a href="'+url+'">'+title+'</a></h2><p>'+(range==='month'?format(focusDay,{month:'long',year:'numeric'},'UTC'):label+(home?'':' · '+dated(today)))+'</p>')+'</div>'+
      '<div class="ec-tools">'+(!full?segment('group',groups,group):'')+
      (mode==='markets'&&data?monthSelect():'')+
      (sharedZone?'<a class="ec-meta" href="#sessions">'+zones[zone()]+' ↑</a>':zoneSelect())+
      (settings.automatic===false?'':toggle('auto',t('Auto refresh','Auto')))+
      button('refresh',t('Refresh now','Aggiorna ora'),icon('refresh'),fetching?'disabled':'')+
      button('options',t('Display settings','Opzioni di visualizzazione'),icon('options'),'aria-expanded="'+display+'"')+
      (!full?button('toggle-'+mode,t('Hide','Nascondi'),'×','class="ec-hide"'):'')+'</div></div>'+
      (display?options():'')+notice()+
      (data?(full?summary(next)+controls():'')+table(list,next):'')+
      '<div class="ec-foot"><span aria-live="polite">'+(fetching?t('Refreshing…','Aggiornamento…'):updated)+'</span>'+
      (full?'<span>'+list.length+' '+t('events','eventi')+'</span>':'<a href="'+url+'">'+t('Full calendar','Calendario completo')+icon('arrow')+'</a>')+'</div>'+
      (full&&data?info(list):'')+'</div>';
    if(disclosure&&root.querySelector('details'))root.querySelector('details').open=true;
    if(saved) {
      const matches=[...root.querySelectorAll('button,select,input')].find(el=>el.tagName===active.tagName&&el.dataset.select===saved.select&&el.dataset.action===saved.action&&el.dataset.key===saved.key);
      matches?.focus({preventScroll:true});
    }
  }
  function saveEvent(){
    const e=events().find(x=>key(x)===expanded);
    if(!e)return;
    const utc=d=>new Date(d).toISOString().replace(/[-:]/g,'').split('.')[0]+'Z';
    const dateProp=e.fixed?'DTSTART:'+utc(e.at):'DTSTART;VALUE=DATE:'+e.at.replaceAll('-','');
    const fields=['BEGIN:VCALENDAR','VERSION:2.0','PRODID:-//DapezSolution//Calendar//EN','BEGIN:VEVENT',
      'UID:'+e.kind+'-'+e.at.replace(/[^0-9]/g,'')+'@dapezsolutions.com','DTSTAMP:'+utc(Date.now()),dateProp,
      'SUMMARY:'+e.code+' - '+e.name,'URL:'+e.url,'END:VEVENT','END:VCALENDAR',''];
    const file=URL.createObjectURL(new Blob([fields.join('\r\n')],{type:'text/calendar;charset=utf-8'}));
    const a=document.createElement('a');a.href=file;a.download=e.kind+'.ics';a.click();setTimeout(()=>URL.revokeObjectURL(file),2000);
  }
  function reset(){
    group='all';currency='';level=0;onlyUpcoming=false;
  }
  root.addEventListener('click',ev=>{
    const b=ev.target.closest('button[data-action]');
    if(!b)return;
    const [action,k]=b.dataset.action.split('-');
    if(action==='refresh')return update(true);
    if(action==='export')return saveEvent();
    if(action==='row')expanded=expanded===b.dataset.key?'':b.dataset.key;
    if(action==='options')display=!display;
    if(action==='group'){group=k;currency='';if(k!=='all'&&!state[k]){state[k]=true;persist();}}
    if(action==='range')range=k;
    if(action==='reset'){reset();range='all';state.iran=state.global=true;persist();}
    if(action==='toggle'){
      state[k]=!state[k];persist();
      if(k==='iran'||k==='global')reset();
      if(k===mode)display=false;
      if((k==='auto'||k===mode)&&state[k])return update(true);
    }
    render();
  });
  root.addEventListener('change',({target:el})=>{
    if(el.dataset.select==='month'){
      focusDay=el.value?el.value+'-01':'';
      range=el.value?'month':full?'week':'today';
    }
    if(el.type==='date'&&el.value){focusDay=el.value;range='custom';}
    if(el.dataset.select==='zone'){state.zone=el.value;persist();}
    if(el.dataset.select==='currency'){currency=el.value;group='all';if(currency){state[currency==='IRR'?'iran':'global']=true;persist();}}
    if(el.dataset.select==='level')level=Number(el.value);
    if(el.dataset.select==='upcoming')onlyUpcoming=el.checked;
    render();
  });
  function persist(){try{localStorage.setItem(storage,JSON.stringify(state));}catch{}}
  const sharedZone=mode==='markets'&&document.querySelector('.world-time');
  function restoreZone(){
    if(sharedZone)window.dispatchEvent(new CustomEvent('dapez:restore-zone',{detail:zone()}));
  }
  if(sharedZone){
    restoreZone();
    window.addEventListener('dapez:zone',({detail})=>{
      if(!Object.hasOwn(zones,detail))return;
      state.zone=detail;
      persist();
      render();
    });
  }
  window.addEventListener('storage',e=>{if(e.key===storage){state=prefs();restoreZone();render();}});
  const hosted=['dapezsolutions.com','www.dapezsolutions.com','dapezsolution.github.io'].includes(location.hostname);
  const remote='https://raw.githubusercontent.com/dapezsolution/dapezsolution.github.io/calendar-data/events.json';
  async function get(path){
    const response=await fetch(new URL(path,base),{cache:'no-store',credentials:'omit',referrerPolicy:'no-referrer',signal:AbortSignal.timeout(12000)});
    if(!response.ok)throw Error(response.status);
    return response.json();
  }
  async function update(manual=false){
    if(fetching)return;
    fetching=true;
    if(manual||!data)render();
    try {
      settings=await get('settings.json');
      if(settings.enabled===false||settings[mode]===false||!state[mode])return;
      const load=async path=>{
        const fresh=await get(path);
        if(!Array.isArray(fresh.events)||!Number.isFinite(Date.parse(fresh.checked)))throw Error('calendar');
        if(!data||Date.parse(fresh.checked)>=Date.parse(data.checked))data=fresh;
      };
      if(!hosted)await load('events.json');
      else {
        try{await load(remote);}
        catch(error){if(!data)await load('events.json');throw error;}
      }
      failed=false;
    } catch {
      failed=true;
      if(!data&&settings.enabled===undefined)try{const backup=await get('events.json');if(Array.isArray(backup.events)&&Number.isFinite(Date.parse(backup.checked)))data=backup;}catch{}
    } finally {fetching=false;render();}
  }
  setInterval(()=>{
    if(document.hidden||root.hidden||!state[mode]||!data)return;
    if(lastDay!==day()||(lastEvent&&Date.parse(lastEvent)<=Date.now()))render();
    root.querySelectorAll('[data-at]').forEach(x=>x.textContent=remaining(x.dataset.at));
  },1000);
  setInterval(()=>{if(!document.hidden&&state.auto&&state[mode]&&settings.automatic!==false)update();},300000);
  document.addEventListener('visibilitychange',()=>{if(!document.hidden){render();if(state.auto&&state[mode]&&settings.automatic!==false)update();}});
  update();
})();
