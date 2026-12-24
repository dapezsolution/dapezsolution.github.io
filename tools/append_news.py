"""Pipe a JSON list of {date,topic,url,source,en:[title,summary],it:[title,summary]}."""
import json
import re
import sys
from datetime import date, datetime
from html import escape, unescape
from pathlib import Path
from urllib.parse import urlsplit
from zoneinfo import ZoneInfo

root = Path(__file__).resolve().parents[1]
files = [root / 'news.html', root / 'it/news.html']
pages = [p.read_text() for p in files]
marker = '<div class="stories">'
labels = dict(business=('Business','Imprese'), energy=('Energy','Energia'),
              policy=('Policy','Politica economica'), prices=('Prices','Prezzi'))
months = ['Jan Feb Mar Apr May Jun Jul Aug Sep Oct Nov Dec'.split(),
          'gen feb mar apr mag giu lug ago set ott nov dic'.split()]

def key(url):
    u = urlsplit(unescape(url))
    return (u.hostname.removeprefix('www.'), u.path.rstrip('/'))

def links(page):
    return [key(url) for url in re.findall(r'class="read" href="([^"]+)"',page)]

def norm(title):
    return ' '.join(unescape(title).casefold().split())

seen = links(pages[0])
if not seen or seen != links(pages[1]) or any(p.count(marker)!=1 or p.count('data-topic=')!=len(seen) for p in pages):
    sys.exit('Check archive structure and language parity')
titles = {norm(t) for p in pages for t in re.findall('<h2>(.*?)</h2>',p)}
cards = [[],[]]
today = datetime.now(ZoneInfo('Asia/Tehran')).date()
for item in sorted(json.load(sys.stdin), key=lambda x:x['date'], reverse=True):
    day = date.fromisoformat(item['date'])
    url = item['url']
    u = urlsplit(url)
    if day > today or u.scheme!='https' or not u.hostname or u.username or not item['source'].strip():
        sys.exit('Invalid date or source')
    topic = item['topic']
    pair = [item['en'],item['it']]
    if key(url) in seen or any(norm(x[0]) in titles for x in pair):
        continue
    seen.append(key(url))
    for i,(title,body) in enumerate(pair):
        if not title.strip() or not body.strip():
            sys.exit('Incomplete translation')
        titles.add(norm(title))
        stamp = f'{day.day} {months[i][day.month-1]} {day.year}'
        credit = ['Persian source','Fonte in persiano'][i]
        cards[i].append(f'<article class="panel story" data-topic="{topic}">'
            f'<div class="kicker"><b>{labels[topic][i]}</b><time datetime="{day}">{stamp}</time></div>'
            f'<h2>{escape(title)}</h2><p>{escape(body)}</p>'
            f'<a class="read" href="{escape(url)}" hreflang="fa" target="_blank" rel="noopener">'
            f'{escape(item["source"])} · {credit} <svg class="icon" aria-hidden="true">'
            '<use href="#i-out"/></svg></a></article>')
if cards[0]:
    for path,page,new in zip(files,pages,cards):
        path.write_text(page.replace(marker,marker+'\n '+'\n '.join(new),1))
print(len(cards[0]),'added per language')
