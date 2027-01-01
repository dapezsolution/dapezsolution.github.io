"""Render estimates into static pages, with no client-side requests or dependencies.

Run python3 tools/reading_time.py after adding/editing a bilingual article,
report or list. Both site generators also run this pass. With --check no
files are changed and stale estimates fail the check.
"""
from html.parser import HTMLParser
from pathlib import Path
from urllib.parse import urljoin, urlsplit
import re
import sys

ROOT = Path(__file__).resolve().parents[1]
WPM = 200
# Count contractions, hyphenated words and formatted numbers as one token.
WORD = re.compile(r"\d+(?:[.,]\d+)+|[^\W_]+(?:[’'-][^\W_]+)*")
IGNORE = {'nav','aside','footer','script','style','noscript','template','svg',
          'button','form','details','summary','iframe','canvas'}
EXCLUDE = {'eyebrow','meta','kicker','reading-time','src','source-list','sources',
           'source-ref','legal','actions','read','ask-band','btn','btn-ghost'}
VOID = set('area base br col embed hr img input link meta param source track wbr'.split())


class Body(HTMLParser):
    def __init__(self):
        super().__init__()
        self.skip = None
        self.depth = 0
        self.text = []

    def handle_starttag(self, tag, attrs):
        if tag in VOID:
            return
        data = dict(attrs)
        if self.skip:
            if tag == self.skip:
                self.depth += 1
        elif (tag in IGNORE or 'hidden' in data or 'download' in data
              or data.get('aria-hidden') == 'true'
              or EXCLUDE.intersection((data.get('class') or '').split())):
            self.skip, self.depth = tag, 1

    def handle_endtag(self, tag):
        if tag == self.skip:
            self.depth -= 1
            if not self.depth:
                self.skip = None

    def handle_data(self, text):
        if not self.skip:
            self.text.append(text)


def word_count(fragment):
    body = Body()
    body.feed(fragment)
    body.close()
    return len(WORD.findall(' '.join(body.text)))


def estimate(fragment, it):
    count = word_count(fragment)
    if not count:
        raise ValueError('Missing reading text')
    minutes = (count + WPM - 1) // WPM
    return f'{minutes} min ' + ('di lettura' if it else 'read')


def label(text):
    return f'<span class="reading-time">{text}</span>'


def stamp(meta, text):
    # Keep dates (including <time>) intact and never count an earlier estimate.
    start, rest = meta.split('>', 1)
    contents, end = rest.rsplit('</', 1)
    return f'{start}><span class="reading-meta">{contents}</span> {label(text)}</{end}'


def clean(html):
    return re.sub(r'<span class="reading-meta">(.*?)</span> <span class="reading-time">[^<]*</span>',
                  r'\1', html, flags=re.S)


def build(root=ROOT, check=False):
    paths = [p for folder in ('articles','reports') for p in (root/folder).glob('*.html')]
    lists = [folder/name for folder in (root,root/'it')
             for name in ('index.html','articles.html','research.html','news.html')]
    original = {p.relative_to(root).as_posix(): p.read_text(encoding='utf-8') for p in paths + lists}
    pages = {path: clean(html) for path, html in original.items()}
    # Recompute the story referenced by a card even if its length changed.
    for news in ('news.html', 'it/news.html'):
        pages[news] = re.sub(r'(<div class="kicker">[^<]*<b>[^<]*</b><time[^>]*>[^<]*</time>)'
                             r'<span class="reading-time">[^<]*</span>', r'\1', pages[news])
    times = {}
    eyebrow = r'<p class="eyebrow">.*?</p>'
    for path, html in pages.items():
        if not path.startswith(('articles/', 'reports/')) or 'content="noindex' in html:
            continue
        main = re.search(r'<main\b[^>]*>(.*?)</main>', html, re.S)
        if not main or '<h1' not in main[1]:
            raise ValueError('Missing article body in ' + path)
        times[path] = estimate(main[1], '<html lang="it"' in html)
        title = re.search(eyebrow, main[1], re.S)
        if title:
            pos = main.start(1) + title.start()
            pages[path] = html[:pos] + stamp(title[0], times[path]) + html[pos+len(title[0]):]
        else:
            pos = main.start(1) + main[1].index('<h1')
            pages[path] = html[:pos] + stamp('<p class="eyebrow"></p>', times[path]) + html[pos:]

    # Some article cards point to a specific story, not the whole news page.
    def lookup(path, href):
        url = urlsplit(urljoin('https://dapezsolutions.com/' + path, href))
        if url.hostname != 'dapezsolutions.com':
            return None
        key = url.path.lstrip('/')
        if key in times:
            return times[key]
        if key in ('news.html','it/news.html') and url.fragment:
            story = re.search(r'<article\b[^>]*\bid="' + re.escape(url.fragment) +
                              r'"[^>]*>.*?</article>', pages[key], re.S)
            if not story:
                raise ValueError('Missing linked news story ' + href)
            value = estimate(story[0], key.startswith('it/'))
            kicker = re.search(r'<div class="kicker">.*?</div>', story[0], re.S)
            if kicker and 'class="reading-time"' not in kicker[0]:
                updated = kicker[0][:-6] + label(value) + '</div>'
                pos = story.start() + kicker.start()
                pages[key] = pages[key][:pos] + updated + pages[key][pos+len(kicker[0]):]
            return value
        if key.startswith(('reports/','articles/')) and key.endswith('.html'):
            raise ValueError('Missing published text for ' + href)
        return None  # e.g. the rolling trading log, not an individual report

    for file in lists:
        path = file.relative_to(root).as_posix()
        if path.endswith('news.html'):
            continue
        def card(match):
            block = match[0]
            link = re.search(r'href="([^"]+)"', block)
            value = lookup(path, link[1]) if link else None
            if not value:
                return block
            pattern = eyebrow if block.startswith('<aside') else r'<span class="report-meta">.*?</span>'
            meta = re.search(pattern, block, re.S)
            if not meta:
                raise ValueError('Missing card metadata in ' + path)
            return block[:meta.start()] + stamp(meta[0], value) + block[meta.end():]
        pages[path] = re.sub(r'<a\b[^>]*\bclass="report"[^>]*>.*?</a>|'
                             r'<aside class="market-panel"[^>]*>.*?</aside>', card, pages[path], flags=re.S)
    # Change the cache key only for the existing shared assets on affected pages.
    for path, html in pages.items():
        if 'class="reading-time"' not in html:
            continue
        html = html.replace('assets/style.css?v=20261112b', 'assets/style.css?v=read1')
        html = html.replace('assets/markets/site-frame.css?v=home3', 'assets/markets/site-frame.css?v=read1')
        pages[path] = html.replace('assets/latest-reports.js"', 'assets/latest-reports.js?v=read1"')
    changed = [path for path in pages if pages[path] != original[path]]
    if check and changed:
        raise ValueError('Stale reading times: ' + ', '.join(changed))
    for path in changed:
        (root/path).write_text(pages[path], encoding='utf-8')
    print(f'{len(times)} publications, {len(changed)} pages updated')


if __name__ == '__main__':
    build(check='--check' in sys.argv)
