"""Build consistent canonical links, English/Italian alternates and a public sitemap."""
from pathlib import Path
import re
from xml.sax.saxutils import escape

ROOT = Path(__file__).resolve().parents[1]
SITE = "https://" + (ROOT / "CNAME").read_text().strip() + "/"


def url(page):
    return SITE + page.as_posix().removesuffix("index.html")


def pair(page):
    if page.parent.name in ("reports", "articles"):
        stem = page.stem.removesuffix("-it")
        return page.with_name(stem + ".html"), page.with_name(stem + "-it.html")
    return Path(page.name), Path("it") / page.name


def build():
    from navigation import render
    pages = {}
    for folder in ("", "it", "reports", "articles"):
        for file in sorted((ROOT / folder).glob("*.html")):
            text = file.read_text()
            if 'content="noindex' not in text:
                pages[file.relative_to(ROOT)] = text
    links = []
    for page, original in pages.items():
        en, it = pair(page)
        if page not in (en, it) or en not in pages or it not in pages:
            raise ValueError(f"Missing language pair for {page}")
        language = "it" if page == it else "en"
        if f'<html lang="{language}"' not in original:
            raise ValueError(f"Review page language for {page}")
        alternatives = [("en", en), ("it", it), ("x-default", en)]
        tags = [f'<link rel="canonical" href="{url(page)}">']
        tags.extend(f'<link rel="alternate" hreflang="{lang}" href="{url(target)}">'
                    for lang, target in alternatives)
        html = re.sub(r'<link rel="(?:canonical|alternate" hreflang="[^"]+)"[^>]*>\n?', '', original)
        html = html.replace('</title>', '</title>\n' + '\n'.join(tags), 1)
        (ROOT / page).write_text(render(page, html))
        links.append(f'  <url><loc>{escape(url(page))}</loc></url>')
    (ROOT / 'sitemap.xml').write_text(
        '<?xml version="1.0" encoding="UTF-8"?>\n'
        '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n'
        + '\n'.join(links) + '\n</urlset>\n')
    from reading_time import build as reading_times
    reading_times(ROOT)
    print(f'{len(links)} indexable pages, {len(links)//2} language pairs')


if __name__ == '__main__':
    build()
