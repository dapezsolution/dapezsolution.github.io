"""Regenerate static, crawlable navigation after pairing new translations."""
from pathlib import Path
import re
from hashlib import sha256
from urllib.parse import urlsplit

ROOT=Path(__file__).resolve().parents[1]
VERSIONS={name:sha256((ROOT/'assets'/name).read_bytes()).hexdigest()[:12]
          for name in ('navigation.css','navigation.js')}
# Bind the drawer as soon as its markup is parsed, ahead of all deferred scripts.
MENU_CORE=(ROOT/'tools/menu-core.js').read_text().strip()
GLOBE='<svg aria-hidden="true" viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.6"><circle cx="12" cy="12" r="10"/><ellipse cx="12" cy="12" rx="4.4" ry="10"/><path d="M2 12h20"/></svg>'
LINKS=[
 ('markets','Market overview','Panoramica dei mercati'),('calculator','Calculator','Calcolatore'),
 ('forex-calculator','Forex','Forex'),('economic-calendar','Economic calendar','Calendario economico'),
 ('history','Market history','Dati storici'),('tse','Tehran Stock Exchange','Borsa di Teheran'),
 ('daily','Daily log','Diario di mercato'),('news','News','Notizie economiche iraniane'),
 ('research','Reports','Rapporti'),('articles','Articles','Articoli'),('services','Services','Servizi'),
 ('about','About us','Chi siamo'),('contact','Contact','Contatti'),('newsletter','Newsletter','Newsletter'),
 ('methodology','Methodology','Metodologia'),('legal','Legal &amp; Privacy','Note legali e privacy')]

INSTAGRAM = ('<a href="https://www.instagram.com/dapezsolution/" title="Instagram @dapezsolution" '
             'aria-label="Instagram @dapezsolution" target="_blank" rel="noopener">'
             '<svg viewBox="0 0 24 24" aria-hidden="true"><g fill="none" stroke="currentColor" stroke-width="2">'
             '<rect x="2.5" y="2.5" width="19" height="19" rx="5"/><circle cx="12" cy="12" r="4.5"/>'
             '</g><circle cx="17.7" cy="6.4" r="1.2" fill="currentColor"/></svg></a>')


def render(page,html):
    footer=re.search(r'<footer.*?<div class="soc">(.*?)</div>',html,re.S)[1]
    icons=dict(re.findall(r'(<a href="([^"]+)"[^>]*>.*?</a>)',footer,re.S))
    social=''.join(next(a for a,url in icons.items() if url.startswith(prefix))
                   for prefix in ('mailto:', 'https://www.linkedin.com/', 'https://x.com/'))+INSTAGRAM

    it='<html lang="it"' in html
    def t(en,italian):return italian if it else en
    base=t('/','/it/')
    path='/'+page.as_posix().removesuffix('index.html')
    def link(href,label,attrs=''):
        current=' aria-current="page"' if href==path else ''
        return f'<a href="{href}"{attrs}{current}>{label}</a>'
    langs=''
    for lang,label,home in [('en','English','/'),('it','Italiano','/it/')]:
        alt=re.search(f'<link rel="alternate" hreflang="{lang}" href="([^"]+)"',html)
        href=urlsplit(alt[1]).path if alt else home
        attrs=f' lang="{lang}" hreflang="{lang}"'
        if lang!=t('en','it'):attrs+=' data-language'
        langs+=link(href,label,attrs)
    globe=f'<details class="ds-locale"><summary aria-label="{t("Language","Lingua")}">{GLOBE}</summary><div>{langs}</div></details>'
    brand=re.search(r'<a class="brand".*?</a>',html,re.S)[0]
    brand=re.sub(r'<a [^>]*>',f'<a class="brand" href="{base}" aria-label="DapezSolution · Home">',brand,count=1)
    links=[link(base+slug+'.html',t(a,b)) for slug,a,b in LINKS]
    links[0]=links[0].replace('<a ','<a class="market-link" ')
    menu=t('Menu','Menù')
    cta=base+'newsletter.html'
    header=f'''<header class="site-header ds-top">
  <div class="wrap">{brand}
    {globe}
    <button type="button" id="hamb" aria-haspopup="dialog" aria-expanded="false" aria-controls="nav">{menu}<svg width="20" height="18" viewBox="0 0 20 18" aria-hidden="true"><path stroke="currentColor" stroke-width="2" d="M0 2h20M0 9h20M0 16h20"/></svg></button>
  </div>
  <dialog id="nav" aria-labelledby="ds-title">
    <div class="ds-sheet">
      <div class="ds-cap"><strong id="ds-title">{menu}</strong><button type="button" autofocus aria-label="{t("Close menu","Chiudi menù")}">×</button></div>
      <nav aria-label="{t("Main","Principale")}">
        <details class="ds-markets">
          <summary>{t('Markets','Mercati')}</summary>
          <div class="ds-tools">{''.join(links[:7])}</div>
        </details>
        {links[7]}
        {''.join(links[8:11]+links[12:14])}
        <details class="ds-about">
          <summary>{t('About','Chi siamo')}</summary>
          <div class="ds-tools">{links[11]}{''.join(links[14:])}</div>
        </details>
      </nav>
      <div class="ds-end"><a href="{cta}">{t("Subscribe","Iscriviti")}</a><div class="ds-social">{social}</div>{globe.replace('data-language','data-mirror')}</div>
    </div>
  </dialog>
  <script>{MENU_CORE}</script>
  <noscript><style>.ds-top #hamb,#nav .ds-cap,#nav .ds-end{{display:none}}.site-header.ds-top{{position:static}}#nav:not([open]){{display:block;position:static;width:100%;height:auto;box-shadow:none}}</style></noscript>
</header>'''
    html,n=re.subn(r'<header class="site-header(?: ds-top)?">.*?</header>',lambda _:header,html,count=1,flags=re.S)
    assert n,page
    if '/assets/navigation.css' not in html:
        html=html.replace('</head>','<link rel="stylesheet" href="/assets/navigation.css">\n<script defer src="/assets/navigation.js"></script>\n</head>',1)
    for name,version in VERSIONS.items():
        html=re.sub(r'/assets/'+re.escape(name)+r'(?:\?v=[\w.-]+)?(?=")',
                    f'/assets/{name}?v={version}',html)
    html=re.sub(r'<a class="ds-sub"[^>]*>.*?</a>','',html)
    def with_instagram(match):
        row=match[1]
        if 'instagram.com/dapezsolution/' not in row:
            row+=INSTAGRAM
        return row+'</div>'
    html=re.sub(r'(<div class="soc">.*?)</div>',with_instagram,html,flags=re.S)
    sub=f'<a class="ds-sub" href="{cta}">{t("Subscribe","Iscriviti")}</a>'
    html,n=re.subn(r'(<footer\b.*?<div class="soc">.*?)</div>',lambda m:m[1]+sub+'</div>',html,count=1,flags=re.S)
    assert n,page
    return html

if __name__=='__main__':
    for file in ROOT.rglob('*.html'):
        old=file.read_text()
        if 'class="site-header' in old:
            file.write_text(render(file.relative_to(ROOT),old))
    from reading_time import build as reading_times
    reading_times(ROOT)
