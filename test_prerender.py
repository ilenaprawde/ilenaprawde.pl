#!/usr/bin/env python3
"""Test zgodności (N185, N202): wynik w statycznym HTML kalkulatora (prerender) = wynik po załadowaniu JS.
Playwright/Chromium ładuje stronę kalkulatora z lokalnego serwera (z JS) i odczytuje #sk/#sv/#kw/#za/#zb oraz liczbę wierszy rachunku i kafelków;
porównujemy z wartościami ze statycznego HTML. Działa w chmurze i w Actions (Linux) oraz na Windowsie (pip install playwright).
Użycie: python3 test_prerender.py [id ...]  (domyślnie wszystkie kalkulatory)"""
import functools, html, http.server, json, os, re, sys, threading
from pathlib import Path
from playwright.sync_api import sync_playwright

KOR = Path(__file__).resolve().parent
PORT = 8197


def pola(h):
    out = {}
    for k in ('sk', 'sv', 'kw', 'za', 'zb'):
        m = re.search(r'id="%s"[^>]*>(.*?)</(?:span|b)>' % k, h, flags=re.S)
        out[k] = html.unescape(re.sub(r'<[^>]+>', '', m.group(1))).replace('\u00a0', ' ').strip() if m else None
    out['cl'] = len(re.findall(r'<div class="line">', h.split('id="cl">', 1)[1].split('id="psuma"', 1)[0])) if 'id="cl">' in h else 0
    out['mini'] = len(re.findall(r'<a href="[^"]*/kalkulatory/', h.split('id="mini">', 1)[1].split('</section>', 1)[0])) if 'id="mini">' in h else 0
    return out


JS = """() => { const o = {}; ['sk','sv','kw','za','zb'].forEach(k => { const e = document.getElementById(k); o[k] = e ? e.textContent : null });
  o.cl = document.querySelectorAll('#cl .line').length; o.mini = document.querySelectorAll('#mini a').length; return o }"""


def main():
    ids = sys.argv[1:] or sorted(p.parent.name for p in (KOR / 'kalkulatory').glob('*/index.html'))
    class H(http.server.SimpleHTTPRequestHandler):
        def log_message(self, *a):
            pass
    srv = http.server.ThreadingHTTPServer(('127.0.0.1', PORT), functools.partial(H, directory=str(KOR)))
    threading.Thread(target=srv.serve_forever, daemon=True).start()
    zle = 0
    with sync_playwright() as p:
        b = p.chromium.launch()
        for i in ids:
            stat = pola((KOR / 'kalkulatory' / i / 'index.html').read_text(encoding='utf-8'))
            pg = b.new_page(viewport={'width': 1000, 'height': 800}, reduced_motion='reduce')   # jak dawne --force-prefers-reduced-motion (bez animacji liczników)
            try:
                pg.goto(f'http://127.0.0.1:{PORT}/kalkulatory/{i}/?nieliczmnie=1&test=1', wait_until='load')
                pg.wait_for_timeout(2500)          # JS kalkulatora przelicza i przerysowuje
                js = pg.evaluate(JS)
            except Exception as e:
                js = None; print('  błąd ładowania', i, e)
            finally:
                pg.close()
            # JS przelicza i przerysowuje; porównujemy to, co użytkownik widzi
            ok = bool(js) and all(stat[k] == (js[k] or '').replace('\u00a0', ' ').strip() for k in ('sk', 'sv', 'kw', 'za', 'zb')) and stat['sv'] and stat['cl'] == js['cl'] and stat['mini'] == js['mini']
            print(('OK    ' if ok else 'RÓŻNICA ') + i + ' | HTML: ' + json.dumps({k: stat[k] for k in ('sk', 'sv', 'kw')}, ensure_ascii=False) + ('' if ok else ' | JS: ' + json.dumps(js, ensure_ascii=False) + ' | stat: ' + json.dumps(stat, ensure_ascii=False)))
            zle += 0 if ok else 1
        b.close()
    srv.shutdown()
    print(f'\nZgodność HTML = JS: {len(ids) - zle}/{len(ids)}')
    return 1 if zle else 0


if __name__ == '__main__':
    sys.exit(main())
