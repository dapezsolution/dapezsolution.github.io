"""Rebuild the bilingual calendar from public agency releases (Python 3.11+).
Only structured dates, numeric observations and links go to the site.
All event descriptions and impact assessments are local editorial copy.
"""
import argparse
import calendar
import concurrent.futures
import html
import json
import re
import sys
import urllib.request
import xml.etree.ElementTree as ET
from datetime import date, datetime, timedelta, timezone
from email.utils import parsedate_to_datetime
from pathlib import Path
from urllib.parse import urlencode
from zoneinfo import ZoneInfo

BASE = Path(__file__).resolve().parents[1] / 'assets/calendar'
NOW = datetime.now(timezone.utc).replace(microsecond=0)
DAY = timedelta(days=1)
TODAY = NOW.astimezone(ZoneInfo('Asia/Tehran')).date()
START, END = TODAY - 45*DAY, TODAY + 95*DAY
NY = 'America/New_York'
CBI = 'https://www.cbi.ir/'
BLS = 'https://www.bls.gov/schedule/'
PCE='https://www.bea.gov/data/personal-consumption-expenditures-price-index'
BALANCE='https://www.federalreserve.gov/releases/h41/current/'
MODEL = 'https://www.clevelandfed.org/indicators-and-data/inflation-nowcasting'
OIL = 'https://www.eia.gov/dnav/pet/hist/LeafHandler.ashx?n=PET&s=WCESTUS1&f=W'
SERIES = {'jobs':'CES0000000001', 'jolts':'JTS000000000000000JOL',
          'cpi':'CUUR0000SA0', 'ppi':'WPSFD4'}

def read(url):
    req = urllib.request.Request(url,headers={'User-Agent':'Mozilla/5.0 (compatible; DapezSolution Calendar/1.0)'})
    with urllib.request.urlopen(req,timeout=20) as r:
        return r.read(4000000).decode('utf-8-sig',errors='replace')

def plain(raw):
    return ' '.join(html.unescape(re.sub('<[^>]+>',' ',raw)).split())

def fa(raw):
    return plain(raw).translate(str.maketrans('۰۱۲۳۴۵۶۷۸۹٠١٢٣٤٥٦٧٨٩كي٫','01234567890123456789کی.')).replace('\u200c',' ')

def stamp(day, clock, zone=NY):
    return datetime.combine(day,datetime.strptime(clock,'%H:%M').time(),ZoneInfo(zone))

def event(kind, when, source, url, **extra):
    # A date without an hour stays on the source's calendar date in every zone.
    iso = when.astimezone(timezone.utc).isoformat() if isinstance(when,datetime) else when.isoformat()
    return dict(kind=kind, at=iso, source=source, url=url, **extra)

def shift(period, months):
    y,m = divmod(period.year*12 + period.month-1 + months,12)
    return date(y,m+1,1)

def period_of(s):
    match=re.search(r"((?:"+"|".join(calendar.month_name[1:])+r") \d{4})$",s)
    return datetime.strptime(match[1],'%B %Y').date().isoformat()[:7] if match else None

def calendar_months():
    m=START.replace(day=1)
    while m<=END:
        yield m
        m=shift(m,1)

def bls(m):
    url=BLS+f'{m:%Y/%m}_sched.htm'
    kinds={'Job Openings and Labor Turnover Survey':'jolts','Employment Situation':'jobs',
           'Consumer Price Index':'cpi','Producer Price Index':'ppi','Real Earnings':'earnings',
           'U.S. Import and Export Price Indexes':'imports','Metropolitan Area Employment and Unemployment (Monthly)':'metro',
           'Employment Cost Index':'costs'}
    data=read(url)
    for day,cell in re.findall(r'<td id="d'+m.strftime('%m')+r'(\d\d)">(.*?)</td>',data,re.S):
        for title,period,hour in re.findall(r'<strong>(.*?)</strong>(.*?)<br\s*/?>(\d+:\d+ [AP]M)',cell,re.S):
            kind=kinds.get(plain(title))
            if kind:
                clock=datetime.strptime(hour,'%I:%M %p').strftime('%H:%M')
                yield event(kind,stamp(m.replace(day=int(day)),clock),'BLS',url,period=period_of(plain(period)))

def bea():
    url='https://www.bea.gov/news/schedule/ics/online-calendar-subscription.ics'
    for block in re.sub(r'\r?\n[ \t]','',read(url)).split('BEGIN:VEVENT')[1:]:
        title=re.search(r'SUMMARY:(.+)',block)[1].strip()
        dt=re.search(r'DTSTART[^:]*:(\d+T\d+Z)',block)
        kind=next((v for k,v in [('GDP (','gdp'),('Gross Domestic Product (','gdp'),
                  ('Personal Income and Outlays','pce'),('U.S. International Trade in Goods and Services','trade')]
                  if title.startswith(k)),None)
        if dt and kind:
            yield event(kind,datetime.strptime(dt[1],'%Y%m%dT%H%M%SZ').replace(tzinfo=timezone.utc),
                        'BEA','https://www.bea.gov/news/schedule',period=period_of(title))

def fomc():
    url='https://www.federalreserve.gov/monetarypolicy/fomccalendars.htm'
    parts=re.split(r'(\d{4}) FOMC Meetings',read(url))
    for year,section in zip(parts[1::2],parts[2::2]):
        if int(year)<START.year: continue
        for month,day in re.findall(r'fomc-meeting__month[^>]*><strong>([^<]+)</strong>.*?fomc-meeting__date[^>]*>\d+-(\d+)',section,re.S):
            dt=datetime.strptime(year+month.split('/')[-1][:3]+day,'%Y%b%d').date()
            yield event('fed',stamp(dt,'14:00'),'Federal Reserve',url)

def fed_month(m):
    url=f'https://www.federalreserve.gov/newsevents/{m:%Y}-{m.strftime("%B").lower()}.htm'
    for row in read(url).split('<div class="row">'):
        line=plain(row.split('</div>\n                            </div>')[0][:780])
        match=re.match(r'(\d+:\d+) ([ap])\.m\. (FOMC Minutes|G\.17 - Industrial Production and Capacity Utilization|H\.4\.1 - Factors Affecting Reserve Balances) (?:Meeting of .*? )?(\d+(?:, \d+)*)(?: |$)',line)
        if not match: continue
        clock=datetime.strptime(match[1]+match[2]+'m','%I:%M%p').strftime('%H:%M')
        kind={'FOMC':'minutes','G.17':'industrial','H.4.1':'balance'}[match[3].split()[0]]
        if kind=='minutes':
            days=re.findall(r'col-xs-3">\s*<p>(\d+)</p>',row)[:1]
        else:
            days=match[4].split(', ')
        for d in days:
            yield event(kind,stamp(m.replace(day=int(d)),clock),'Federal Reserve',url)

def eia():
    url='https://www.eia.gov/petroleum/supply/weekly/schedule.php'
    raw=read(url)
    if '10:30 a.m. eastern time on Wednesday' not in raw:
        raise ValueError('check publication hour')
    changes={}
    for row in re.findall('<tr>(.*?)</tr>',raw,re.S):
        cells=[plain(c) for c in re.findall(r'<t[hd][^>]*>(.*?)</t[hd]>',row,re.S)]
        if len(cells)>=4 and re.match(r'\w+ \d+, 20\d\d',cells[0]):
            week,release=[datetime.strptime(d,'%B %d, %Y').date() for d in cells[:2]]
            changes[week]=stamp(release,datetime.strptime(cells[3].replace('.',''),'%I:%M %p').strftime('%H:%M'))
    if not changes: raise ValueError('unreadable exceptions')
    week=START-7*DAY
    while week<END:
        if week.weekday()==4 and week.year<=max(changes).year:
            yield event('oil',changes.get(week,stamp(week+5*DAY,'10:30')),'EIA',url,period=week.isoformat())
        week+=DAY

def oil_values():
    data=read(OIL)
    values={}
    for year,row in re.findall(r'(20\d\d)-\w{3}</td>(.*?)</tr>',data,re.S):
        for md,n in re.findall(r'>(\d\d/\d\d)&nbsp;</td>\s*<td[^>]+>([\d,]+)&',row):
            d=datetime.strptime(year+md,'%Y%m/%d').date()
            values[d.isoformat()]=int(n.replace(',',''))
    if not values: raise ValueError('no stocks')
    return {k:round((v-values[(date.fromisoformat(k)-7*DAY).isoformat()])/1000,3)
            for k,v in values.items() if (date.fromisoformat(k)-7*DAY).isoformat() in values and k>=(START-28*DAY).isoformat()}

def eu():
    url='https://ec.europa.eu/eurostat/web/main/news/release-calendar'
    def param(d): return stamp(d,'00:00','Europe/Luxembourg').isoformat()
    query=urlencode({'start':param(START),'end':param(END+DAY)})
    records=json.loads(read('https://ec.europa.eu/eurostat/o/calendars/eventsJson?'+query))
    kinds={'Flash estimate inflation euro area':'flash','Inflation (HICP)':'hicp','Retail trade':'retail',
           'Unemployment':'euJobs','Industrial production':'euIndustry','International trade in goods':'euTrade',
           'Industrial producer prices, domestic market':'euPpi','Preliminary flash estimate GDP - EU and euro area':'euGdp',
           'Government debt':'debt','Government deficit':'deficit','House price index':'house'}
    for rec in records:
        kind=kinds.get(rec['title'])
        if kind and rec['euroind'] and not rec.get('preliminary'):
            # Eurostat marks these as all-day. Do not reinterpret its placeholder hour as UTC.
            yield event(kind,date.fromisoformat(rec['start'][:10]),'Eurostat',url,period=period_of(rec.get('period','')))

def ecb():
    url='https://www.ecb.europa.eu/press/calendars/mgcgc/html/index.en.html'
    for d,desc in re.findall(r'<dt>\s*([\d/]+)\s*</dt>\s*<dd>(.*?)</dd>',read(url),re.S):
        if 'monetary policy meeting' in desc and 'Day 2' in desc:
            yield event('ecb',stamp(datetime.strptime(d,'%d/%m/%Y').date(),'14:15','Europe/Berlin'),'ECB',url)

def boe():
    url='https://www.bankofengland.co.uk/monetary-policy/upcoming-mpc-dates'
    for year,table in re.findall(r'(20\d\d) confirmed dates</h2>(.*?)</table>',read(url),re.S):
        for day in re.findall(r'Thursday (\d+ [A-Z][a-z]+)',plain(table)):
            yield event('boe',stamp(datetime.strptime(day+year,'%d %B%Y').date(),'12:00','Europe/London'),'Bank of England',url)

def boj():
    url='https://www.boj.or.jp/en/mopo/mpmsche_minu/index.htm'
    for y,table in re.findall(r'<h2 id="p(20\d\d)">.*?<tbody>(.*?)</tbody>',read(url),re.S):
        for cell in re.findall(r'<tr>\s*<td>(.*?)</td>',table,re.S):
            m=re.match(r'(\w{3})\w*\.? \d+ \([^)]+\), (\d+) ',plain(cell))
            if m: yield event('boj',datetime.strptime(y+m[1]+m[2],'%Y%b%d').date(),'BoJ',url)

def boj_releases():
    url='https://www.boj.or.jp/en/about/calendar/index.htm'
    raw=read(url)
    anchor=datetime.strptime(re.search(r'last update: (\w+ \d+, \d{4})',raw)[1],'%B %d, %Y').date()
    names={'Summary of Opinions':'opinions','Average Contract Interest Rates':'loans','Payment and Settlement Statistics':'payments',
           'Monetary Base (':'base','Bank of Japan Accounts':'accounts','Money Stock':'money','Corporate Goods Price Index':'cgpi',
           'Minutes of the Monetary Policy Meeting':'bojMinutes','Tankan (':'tankan','Services Producer Price Index':'sppi'}
    d=None
    for row in re.findall(r'<tr>(.*?)</tr>',raw.split('id="p01"')[-1].split('</tbody>')[0],re.S):
        cells=[plain(x) for x in re.findall(r'<td[^>]*>(.*?)</td>',row,re.S)]
        if len(cells)!=3: continue
        day,hour,title=cells
        if day:
            if day.isdigit() and d: d=d.replace(day=int(day))
            else:
                match=re.fullmatch(r'(\w{3})\w*\.? (\d+)',day)
                if not match:
                    d=None
                    continue
                d=datetime.strptime(str(anchor.year)+match[1]+match[2],'%Y%b%d').date()
                if d<anchor-90*DAY: d=d.replace(year=d.year+1)
        kind=next((v for k,v in names.items() if title.startswith(k)),None)
        if d and kind and re.fullmatch(r'\d+:\d+',hour):
            yield event(kind,stamp(d,hour,'Asia/Tokyo'),'BoJ',url)

MONTHS='فروردین اردیبهشت خرداد تیر مرداد شهریور مهر آبان آذر دی بهمن اسفند'.split()
# March equinox dates for the Iranian civil calendar. Fail closed outside this interval.
NEW_YEAR={1404:21,1405:21,1406:21,1407:20,1408:20,1409:21,1410:21}

def auction_date(body):
    m=re.search(r'تاریخ برگزاری حراج[^0-9]{0,22}(\d{1,2})\s+('+'|'.join(MONTHS)+r')\s*(?:ماه)?\s*(14\d\d)',body)
    if m:
        day,month,year=int(m[1]),MONTHS.index(m[2]),int(m[3])
        if year in NEW_YEAR and 1<=day<=(31 if month<6 else 30):
            return date(year+621,3,NEW_YEAR[year])+DAY*(month*30+min(month,6)+day-1)

def operations(when,url):
    body=fa(read(url))
    rate=re.search(r'حداقل نرخ توافق بازخرید مورد پذیرش \(درصد\) (\d+(?:\.\d+)?)',body)
    value=re.search(r'توافق بازخرید به مبلغ ([\d,.]+) هزار میلیارد ریال',body)
    if rate: yield event('repo',when,'CBI',url,actual=float(rate[1]))
    if value: yield event('omo',when,'CBI',url,actual=float(value[1].replace(',','')))
    if not (value or rate): yield event('policy',when,'CBI',url,released=True)

def history_iran(known):
    # Keep date-only releases on the Persian publication date. Never invent a time.
    raw=read(CBI+'category/news.aspx')
    articles=re.findall(r'''ContentDate" dir="ltr">([^<]+)</span>.*?href='(\/showitem/\d+\.aspx)'>([^<]+)''',raw,re.S)
    if not articles: raise ValueError('no archive')
    for jalali,path,headline in articles:
        y,m,d=map(int,fa(jalali).split('/'))
        if y not in NEW_YEAR: continue
        when=date(y+621,3,NEW_YEAR[y])+DAY*(30*(m-1)+min(m-1,6)+d-1)
        url=CBI+path[1:]
        if url in known or not START<=when<TODAY: continue
        title=fa(headline)
        if title.startswith('گزارش عملیات اجرایی سیاست پولی'):
            yield from operations(when,url)
        elif title.startswith('نتیجه') and 'حراج اوراق مالی اسلامی دولتی' in title:
            yield event('auctionResult',when,'CBI',url,released=True)
        elif title.startswith('رشد نقدینگی در'):
            yield event('liquidity',when,'CBI',url,released=True)

def iran():
    feed=ET.fromstring(read(CBI+'NewsRss.aspx?ln=fa'))
    if not feed.findall('.//item'): raise ValueError('empty RSS')
    for item in feed.findall('.//item'):
        title=fa(item.findtext('title',''))
        path=re.fullmatch(r'https?://www\.cbi\.ir/(showitem/\d+\.aspx)',item.findtext('link',''))
        if not path: continue
        url=CBI+path[1]
        when=parsedate_to_datetime(item.findtext('pubDate'))
        if 'گزارش عملیات اجرایی سیاست پولی' in title:
            yield from operations(when,url)
        elif 'حراج' in title and 'اوراق مالی اسلامی دولتی' in title and 'خرید قطعی' not in title:
            if 'نتیجه' in title or 'نتایج' in title:
                yield event('auctionResult',when,'CBI',url,released=True)
            day=auction_date(fa(read(url)))
            if day and abs((day-when.date()).days)<32:
                yield event('auction',day,'CBI',url)
        elif re.search(r'^گزارش (?:تحولات|گزیده آمارهای) اقتصادی',title):
            yield event('monetary',when,'CBI',url,released=True)
        elif re.search(r'^نرخ تورم در .*ماه',title):
            yield event('iranCpi',when,'CBI',url,released=True)
        elif 'رشد اقتصادی' in title and 'درصد' in title and 'گزارش' in title:
            yield event('iranGdp',when,'CBI',url,released=True)

def inflation():
    url=CBI+'Inflation/Inflation_FA.aspx'
    line=fa(read(url))
    m=re.search(r'(14\d\d) ماه نرخ تورم (\S+) ([\d.]+) (\S+) ([\d.]+)',line)
    if not m: raise ValueError('no inflation series')
    return dict(url=url,year=m[1],month=MONTHS.index(m[2]),actual=float(m[3]),previous=float(m[5]))

def pce_values():
    raw=read(PCE).split('Change From Month One Year Ago')[1].split('</tbody>')[0]
    vals={period_of(p):float(n) for p,n in re.findall(r'<td>(\w+ \d{4})</td><td>([+\-\d.]+)%',raw)}
    if not vals: raise ValueError('PCE index')
    return vals

def balance_values():
    raw=plain(read(BALANCE))
    report=re.search(r'H\.4\.1 - (\w+ \d+, 20\d\d)',raw)[1]
    amount=re.search(r'Total assets \(0\) ([\d,]+)',raw)[1]
    return {datetime.strptime(report,'%B %d, %Y').date().isoformat():round(int(amount.replace(',',''))/1000,3)}

def models():
    table=read(MODEL).split('Inflation, year-over-year percent change')[1].split('</tbody>')[0]
    result={}
    for row in re.findall('<tr>(.*?)</tr>',table,re.S):
        vals=re.findall('<td>(.*?)</td>',row)
        if len(vals)!=6: continue
        period=period_of(vals[0])
        for i,key in [(1,'cpi'),(3,'pce')]:
            if re.fullmatch(r'-?\d+\.\d+',vals[i]):
                result[key+period]=dict(forecast=float(vals[i]),modelDate=vals[-1],modelUrl=MODEL)
    return result

def us_series(kind):
    url='https://api.bls.gov/publicAPI/v2/timeseries/data/'+SERIES[kind]
    series=json.loads(read(url))['Results']['series'][0]
    if series['seriesID']!=SERIES[kind]: raise ValueError(kind)
    values={date(int(row['year']),int(row['period'][1:]),1):float(row['value']) for row in series['data']
            if re.match('M(0[1-9]|1[012])$',row['period']) and row['value']!='-'}
    result={}
    for d,val in values.items():
        prev=values.get(shift(d,-12 if kind=='cpi' else -1))
        if kind=='jolts': result[d.isoformat()[:7]]=val
        elif prev:
            result[d.isoformat()[:7]]=round(val-prev if kind=='jobs' else (val/prev-1)*100,1)
    if not result: raise ValueError(kind)
    return result

def refresh(old, supplement=False):
    tasks={'iran':iran,'ecb':ecb,'eurostat':eu,'fomc':fomc,'eia':eia,'boj':boj,
           'japan':boj_releases,'uk':boe,'bea':bea}
    for m in calendar_months():
        for label,fn in [('fed',fed_month),('bls',bls)]:
            tasks[label+str(m)[:7]]=lambda f=fn,m=m:f(m)
    known={r['url'] for r in old.get('events',[]) if r.get('source')=='CBI'}
    tasks['archive']=lambda: history_iran(known)
    numbers={'pce':pce_values,'balance':balance_values,'oil':oil_values,'inflation':inflation,'models':models}
    last=old.get('seriesChecked')
    # BLS calendar pages and the EIA weekly series may be unavailable on
    # hosted runners. Keep distinct successful check times for these sources.
    checks=old.get('sourceChecked',{}).copy()
    def recent(key, hours):
        return key in checks and NOW-datetime.fromisoformat(checks[key]) < timedelta(hours=hours)
    special={k for k in tasks if k.startswith('bls') or k=='eia'}
    if supplement:
        tasks={k:tasks[k] for k in sorted(special)}
        numbers={'oil':oil_values}
    else:
        for k in special:
            if recent(k,26): tasks.pop(k)
        # An oil release is due only once per week. Refresh immediately after
        # the scheduled release even if today's earlier check succeeded.
        due=any(r['kind']=='oil' and r['at']<=NOW.isoformat()
                and r['at']>checks.get('oil','') and 'actual' not in r for r in old.get('events',[]))
        if recent('oil',26) and not due: numbers.pop('oil')
    if supplement or not last or (NOW-datetime.fromisoformat(last)).total_seconds()>=6*3600:
        numbers.update({k:lambda k=k:us_series(k) for k in SERIES})
    errors=[name for name in old.get('errors',[]) if name not in tasks and name not in numbers
            and (supplement or name in SERIES)]
    rows={}
    for r in old.get('events',[]):
        if START.isoformat()<=r['at'][:10]<=END.isoformat():
            rows[(r['kind'],r['at'])]=r
    values=old.get('values',{})
    success=set()
    with concurrent.futures.ThreadPoolExecutor(5) as pool:
        jobs={k:pool.submit(lambda f=f:list(f())) for k,f in tasks.items()}
        jobs.update({k:pool.submit(f) for k,f in numbers.items()})
        for k,future in jobs.items():
            try:
                batch=future.result()
                if k in numbers:
                    if k=='balance': batch={**values.get(k,{}),**batch}
                    values[k]=batch
                    checks[k]=NOW.isoformat()
                    continue
                if not batch and k not in ('iran','archive'): raise ValueError('no dates')
                success.add(k)
                checks[k]=NOW.isoformat()
                # Replace upcoming schedules only after a successful read. RSS and BoJ
                # are rolling windows. Preserve published releases when they disappear.
                if k not in ('iran','archive'):
                    rows={key:r for key,r in rows.items() if r['feed']!=k or r['at'][:10]<TODAY.isoformat()}
                for item in batch:
                    if START.isoformat()<=item['at'][:10]<=END.isoformat():
                        item['feed']=k
                        if k=='archive' and any(r['url']==item['url'] and r['feed']=='iran' for r in rows.values()): continue
                        if k=='iran':
                            rows={key:r for key,r in rows.items() if r['feed']!='archive' or r['url']!=item['url']}
                        key=item['kind'],item['at']
                        rows[key]={**rows.get(key,{}),**item}
            except Exception as e:
                print(k,str(e),file=sys.stderr)
                errors.append(k)
    if 'jobs' in numbers:
        last=NOW.isoformat()
    if (not supplement and len(success)<4) or not rows:
        raise RuntimeError('insufficient sources; retaining previous file')
    if supplement and not any(checks.get(k)==NOW.isoformat() for k in (*tasks,*numbers)):
        raise RuntimeError('Supplement unavailable; retaining previous file')
    events=sorted(rows.values(),key=lambda r:(r['at'],r['kind']))
    prior={}
    for r in events:
        kind=r['kind']
        period=r.get('period')
        if kind in ('repo','omo'):
            if kind in prior: r['previous']=prior[kind]
            prior[kind]=r.get('actual')
        if kind=='balance':
            series=values.get('balance',{})
            if r['at'][:10] in series:
                r['actual']=series[r['at'][:10]]
                r['valueUrl']=BALANCE
            if 'balance' in prior:
                r['previous']=prior['balance']
                r['valueUrl']=BALANCE
            prior.pop('balance',None)
            if 'actual' in r: prior['balance']=r['actual']
        if not period: continue
        if kind in SERIES or kind in ('oil','pce'):
            prev=(date.fromisoformat(period)-7*DAY).isoformat() if kind=='oil' else shift(date.fromisoformat(period+'-01'),-1).isoformat()[:7]
            for key,p in [('actual',period),('previous',prev)]:
                if key=='actual' and datetime.fromisoformat(r['at'])>NOW: continue
                if p in values.get(kind,{}):
                    r[key]=values[kind][p]
                    r['valueUrl']=OIL if kind=='oil' else PCE if kind=='pce' else 'https://data.bls.gov/timeseries/'+SERIES[kind]
        if kind in ('cpi','pce') and datetime.fromisoformat(r['at'])>NOW:
            r.update(values.get('models',{}).get(kind+period,{}))
    return dict(checked=old['checked'] if supplement else NOW.isoformat(),seriesChecked=last,
                sourceChecked=checks,values=values,events=events,errors=errors)

if __name__=='__main__':
    args=argparse.ArgumentParser()
    args.add_argument('output',type=Path,nargs='?',default=BASE/'events.json')
    args.add_argument('--manual',action='store_true')
    args.add_argument('--supplement',action='store_true',
                      help='Refresh BLS and EIA observations in an existing calendar-data checkout')
    opts=args.parse_args()
    settings=json.loads((BASE/'settings.json').read_text())
    if not opts.manual and not (settings['enabled'] and settings['automatic']): sys.exit()
    path=opts.output
    seed=path if path.exists() else BASE/'events.json'
    if opts.supplement and (not path.exists() or path.resolve()==BASE/'events.json'):
        raise ValueError('Expected a separate existing calendar feed')
    old=json.loads(seed.read_text()) if seed.exists() else {}
    result=refresh(old,opts.supplement)
    if opts.supplement:
        before={(r['kind'],r['at']) for r in old['events'] if r['at'][:10]>=START.isoformat()}
        after={(r['kind'],r['at']) for r in result['events']}
        removed=before-after
        if any(at[:10]<TODAY.isoformat() for kind,at in removed) or len(removed)>5:
            raise RuntimeError('Unexpected changes to previous events; check before publishing')
    path.parent.mkdir(parents=True,exist_ok=True)
    tmp=path.with_suffix('.tmp')
    tmp.write_text(json.dumps(result,separators=(',',':'),ensure_ascii=False)+'\n')
    tmp.replace(path)
    print(len(result['events']),'events. Unavailable feeds:',result['errors'])
