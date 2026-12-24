"""Compile the private dashboard's public market data. No tokens or user inputs."""
import argparse
import json
import math
import re
from concurrent.futures import ThreadPoolExecutor
from datetime import datetime, timedelta, timezone, date
from pathlib import Path
from urllib.request import urlopen, Request
from zoneinfo import ZoneInfo

DIRECTORY = Path(__file__).resolve().parents[1] / 'assets' / 'markets'
TEHRAN = ZoneInfo('Asia/Tehran')
PROFILE = 'https://www.tgju.org/profile/'
TICK = 'https://call1.tgju.org/ajax.json'
TEPIX = 'https://hamedsaghafi.com/fa/tse-index/'
TEPIX_DAILY = 'https://hamedsaghafi.com/api/tse/index?keys=tepix&days=365'
SERIES = {
    'usd': 'price_dollar_rl', 'eur': 'price_eur', 'gold': 'geram18',
    'gbp': 'price_gbp', 'aed': 'price_aed', 'coin': 'sekee',
    'eurusd': 'eur-usd-ask', 'gbpusd': 'gbp-usd-ask', 'usdjpy': 'usd-jpy-ask',
    'usdchf': 'usd-chf-ask', 'usdcad': 'usd-cad-ask', 'audusd': 'aud-usd-ask',
    'xau': 'ons', 'brent': 'oil_brent', 'btc': 'crypto-bitcoin',
}

def fetch(url):
    with urlopen(Request(url, headers={'User-Agent': 'DapezSolution market data preview/1.0'}), timeout=9) as res:
        return res.read(3_000_000).decode()

def number(s):
    n = float(str(s).replace(',', '').replace('٬',''))
    if not math.isfinite(n) or n <= 0:
        raise ValueError('Invalid price')
    return int(n) if n.is_integer() else round(n,6)

def quotes(text):
    data = json.loads(text)['current']
    out = {}
    for key, slug in SERIES.items():
        try:
            row = data[slug]
            dt = datetime.strptime(row['ts'], '%Y-%m-%d %H:%M:%S').replace(tzinfo=TEHRAN)
            if dt > datetime.now(TEHRAN) + timedelta(minutes=10):
                continue
            price = number(row['p'])
            lo,hi=number(row['l']),number(row['h'])
            if lo <= price <= hi:
                out[key] = {'time':dt.isoformat(), 'value':price,'low':lo,'high':hi}
        except (KeyError, ValueError, TypeError):
            continue
    if len(out)<8:
        raise ValueError('Quote feed incomplete')
    return {'checked':datetime.now(timezone.utc).isoformat(timespec='seconds'),'items':out}

def daily(text):
    sequences = [json.loads(raw) for raw in re.findall(r'chartData:\s*(\[\[.*?\]\])',text)]
    def span(series):
        return series[-1][0]-series[0][0]
    series = max(sequences,key=span)
    if span(series) < 100*86400000:
        raise ValueError('Daily history unavailable')
    byday = {datetime.fromtimestamp(t/1000, TEHRAN).date().isoformat():number(v) for t,v in series}
    return sorted(byday.items())

def persian_day(text):
    months='فروردین اردیبهشت خرداد تیر مرداد شهریور مهر آبان آذر دی بهمن اسفند'.split()
    d,month,year=text.split()[-3:]
    # Nowruz dates for the years covered by the daily market feed
    start={1404:date(2025,3,21),1405:date(2026,3,21),1406:date(2027,3,21),1407:date(2028,3,20)}[int(year)]
    m=months.index(month)
    return (start+timedelta(days=30*m+min(m,6)+int(d)-1)).isoformat()

def tehran_index(text):
    table = text.split('gp-table--history">',1)[1].split('</table>')[0]
    dates={}
    for row in re.findall(r'<tr[^>]*>(.*?)</tr>',table,re.S):
        label=re.search(r'<th scope="row">(.*?)</th>',row)
        nums=re.findall(r'<span class="tnum">([\d٬,]+)</span>',row)
        if label and len(nums)>=2:
            day=persian_day(label[1])
            # 1 Dey was a market closure. The source repeats the prior close.
            if day != '2026-12-22':
                dates[day]=number(nums[0])
    if len(dates)<4:
        raise ValueError('TEDPIX data unavailable')
    return sorted(dates.items())

def write_json(path, obj):
    tmp=path.with_suffix('.tmp')
    tmp.write_text(json.dumps(obj,ensure_ascii=False,separators=(',',':'))+'\n')
    tmp.replace(path)

if __name__=='__main__':
    cli=argparse.ArgumentParser()
    cli.add_argument('--samples',type=Path,help='Optional folder of previously downloaded public data')
    cli.add_argument('--history',action='store_true')
    cli.add_argument('--directory',type=Path,default=DIRECTORY)
    cli.add_argument('--daily-if-needed',action='store_true')
    opt=cli.parse_args()
    DIRECTORY=opt.directory
    path=DIRECTORY/'quotes.json'
    previous=json.loads(path.read_text()) if path.exists() else {}
    if opt.daily_if_needed:
        today=datetime.now(TEHRAN).date().isoformat()
        opt.history=previous.get('history_checked') != today
    def read(url,name):
        return (opt.samples/(name+'.raw')).read_text() if opt.samples else fetch(url)
    if opt.history:
        old_file=DIRECTORY/'history.json'
        archive=json.loads(old_file.read_text()) if old_file.exists() else {}
        def one(k):
            slug=SERIES[k]
            try:
                seq=daily(read(PROFILE+slug,'dollar' if k=='usd' else slug))
                merged=dict(archive.get(k,[]))
                merged.update(seq)
                return k,sorted(merged.items())
            except (OSError, ValueError, LookupError, TypeError) as e:
                if k not in archive:
                    raise
                print(f'{k}: keeping the previous series ({e})')
                return k,archive[k]
        with ThreadPoolExecutor(max_workers=3) as pool:
            series=dict(pool.map(one,SERIES))
        index=dict(archive.get('ted',[]))
        try:
            rows=json.loads(read(TEPIX_DAILY,'tse-hist'))['series']['tepix']
            index.update({date.fromisoformat(d).isoformat(): round(number(v))
                          for d,v in rows if d!='2026-12-22'})
        except (OSError, LookupError, TypeError, ValueError) as e:
            print(f'TEDPIX history: {e}')
        if index:
            series['ted']=sorted(index.items())
        write_json(old_file,series)
        print('Last dates:',{k:rows[-1][0] for k,rows in series.items()})
    tse=dict(previous.get('ted',[]))
    try:
        tse.update(tehran_index(read(TEPIX,'ted')))
    except (OSError, ValueError, LookupError, TypeError) as e:
        if not tse:
            raise
        print(f'TEDPIX: keeping previous closes ({e})')
    tse=sorted(tse.items())
    payload=quotes(read(TICK,'q'))
    if not opt.samples:
        for key,tick in previous.get('items',{}).items():
            if key not in payload['items'] or payload['items'][key]['time'] < tick['time']:
                payload['items'][key]=tick
    if opt.samples:
        # The cached copy was collected within seconds of the response date.
        from email.utils import parsedate_to_datetime
        dt=re.findall('^date: (.*)$',(opt.samples/'q.headers').read_text(),re.M|re.I)[-1]
        payload['checked']=parsedate_to_datetime(dt).isoformat()
    if opt.daily_if_needed:
        payload['history_checked']=today
    payload['ted']=tse
    print('Quotes:',len(payload['items']),'TEDPIX:',tse[-1],'checked:',payload['checked'])
    write_json(DIRECTORY/'quotes.json',payload)
