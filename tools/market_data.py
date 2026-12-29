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

def report_close(root, today):
    """Accept only matching, dated TEDPIX closes in our log and closing report."""
    log=(root/'daily.html').read_text(encoding='utf-8')
    pattern=r'<tr>\s*<td>\s*<a href="reports/tse-(\d{4}-\d\d-\d\d)\.html">[^<]+</a>[^<]*<br>\s*<small>[^<]+</small></td>\s*<td class="num">([\d,]+(?:\.\d+)?)</td>'
    rows=re.findall(pattern,log)
    dates=re.findall(r'href="reports/tse-(\d{4}-\d\d-\d\d)\.html"',log)
    if not rows or not dates or max(dates)!=max(d for d,_ in rows):
        raise ValueError('No dated closing report')
    day=max(d for d,_ in rows)
    if date.fromisoformat(day)>today or sum(d==day for d,_ in rows)!=1:
        raise ValueError('Invalid or duplicate trading date')
    raw=dict(rows)[day]
    report=(root/'reports'/f'tse-{day}.html').read_text(encoding='utf-8')
    cells=re.findall(r'<tr>\s*<th scope="row">TEDPIX</th>\s*<td>([^<]+)</td>',report)
    if (f'Market close · <time datetime="{day}">' not in report
            or '<th scope="col">Close</th>' not in report or cells!=[raw]
            or not re.fullmatch(r'[1-9]\d{0,2}(?:,\d{3}){2,3}(?:\.\d{1,2})?',raw)):
        raise ValueError('Unconfirmed TEDPIX close')
    italian=(root/'reports'/f'tse-{day}-it.html').read_text(encoding='utf-8')
    localized=re.findall(r'<tr>\s*<th scope="row">TEDPIX</th>\s*<td>([^<]+)</td>',italian)
    if (f'<time datetime="{day}">' not in italian or '<th scope="col">Chiusura</th>' not in italian
            or localized!=[raw.translate(str.maketrans(',.','.,'))]):
        raise ValueError('Italian close does not match')
    return day,number(raw)

def update_index(previous, root, now):
    saved=dict(previous.get('ted',[]))
    meta=dict(previous.get('ted_meta') or {})
    try:
        day,value=report_close(root,now.astimezone(TEHRAN).date())
        if saved and day<=max(saved):
            if day!=max(saved) or value!=saved[day]:
                raise ValueError('Older or conflicting close')
        else:
            saved[day]=value
        if meta.get('session')==day and meta.get('source')=='dapez' and meta.get('read'):
            meta.pop('stale',None)
            return sorted(saved.items()),meta
        meta={'session':day,'source':'dapez','read':now.isoformat(timespec='seconds')}
        # Link the editorial comparison without syndicating third-party tables.
        report=(root/'reports'/f'tse-{day}.html').read_text(encoding='utf-8')
        links=set(re.findall(r'href="https://www\.bourse24\.ir/news/(\d{5,9})(?:/[^"]*)?"',report))
        if len(links)==1:
            meta['comparison']=links.pop()
    except (OSError, ValueError, LookupError, TypeError) as exc:
        if not saved:
            raise
        print(f'TEDPIX: keeping previous close ({exc})')
        meta['stale']=True
    return sorted(saved.items()),meta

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
        if 'ted' in archive:
            series['ted']=archive['ted']  # Preserve the historical series verbatim.
        write_json(old_file,series)
        print('Last dates:',{k:rows[-1][0] for k,rows in series.items()})
    root=opt.samples or Path(__file__).resolve().parents[1]
    tse,meta=update_index(previous,root,datetime.now(timezone.utc))
    try:
        payload=quotes(read(TICK,'q'))
    except (OSError,ValueError,LookupError,TypeError):
        # A delayed currency feed must not prevent a verified index close.
        if previous.get('items') and not opt.samples:
            previous.update(ted=tse,ted_meta=meta)
            write_json(path,previous)
            print('::warning::Currency feed unavailable. Preserved its prior check time.')
            raise SystemExit(0)
        raise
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
    payload['ted_meta']=meta
    payload['ted']=tse
    print('Quotes:',len(payload['items']),'TEDPIX:',tse[-1],'checked:',payload['checked'])
    write_json(DIRECTORY/'quotes.json',payload)
