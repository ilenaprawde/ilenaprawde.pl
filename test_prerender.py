#!/usr/bin/env python3
"""Test zgodności (N185, N202): wynik w statycznym HTML kalkulatora (prerender) = wynik po załadowaniu JS.
Playwright/Chromium ładuje stronę kalkulatora z lokalnego serwera (z JS) i odczytuje #sk/#sv/#kw/#za/#zb oraz liczbę wierszy rachunku i kafelków;
porównujemy z wartościami ze statycznego HTML. Działa w chmurze i w Actions (Linux) oraz na Windowsie (pip install playwright).
N259: to samo dla wersji do wklejenia /osadz/<id>/ (wynik = statyczny HTML kalkulatora, tyle samo pól co na stronie kalkulatora,
żadnych zapytań poza stronę, brak błędów JS) + raz: ramka na obcej stronie dostaje wysokość przez postMessage.
Użycie: python3 test_prerender.py [id ...] [--bez-osadz]  (domyślnie wszystkie kalkulatory)"""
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
  o.cl = document.querySelectorAll('#cl .line').length; o.mini = document.querySelectorAll('#mini a').length;
  o.pola = document.querySelectorAll('#cf .f').length; return o }"""
GOSPODARZ = """<!doctype html><html><body><p>Obca strona</p>%s<script>window.__w=[];addEventListener('message',function(e){window.__w.push(e.data)})</script></body></html>"""


def main():
    arg = [a for a in sys.argv[1:] if not a.startswith('--')]
    osadz = '--bez-osadz' not in sys.argv
    ids = arg or sorted(p.parent.name for p in (KOR / 'kalkulatory').glob('*/index.html'))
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
            if osadz:   # N259: wersja do wklejenia – ten sam wynik, te same pola, nic spoza strony
                plik = KOR / 'osadz' / i / 'index.html'
                if not plik.exists():
                    print('BRAK  osadz/' + i); zle += 1; continue
                h = plik.read_text(encoding='utf-8')
                pg = b.new_page(viewport={'width': 420, 'height': 800}, reduced_motion='reduce')
                obce, bl = [], []
                pg.on('request', lambda r: obce.append(r.url) if not r.url.startswith(f'http://127.0.0.1:{PORT}/') and not r.url.startswith('data:') else None)
                pg.on('pageerror', lambda e: bl.append(str(e)))
                try:
                    pg.goto(f'http://127.0.0.1:{PORT}/osadz/{i}/', wait_until='load'); pg.wait_for_timeout(1500)
                    jo = pg.evaluate(JS)
                except Exception as e:
                    jo = None; bl.append(str(e))
                finally:
                    pg.close()
                bez = []
                if not jo: bez.append('nie załadowała się')
                else:
                    bez += [f'{k}: „{(jo[k] or "").strip()}” ≠ „{stat[k]}”' for k in ('sk', 'sv', 'kw', 'za', 'zb') if stat[k] != (jo[k] or '').replace('\u00a0', ' ').strip()]
                    if js and jo['pola'] != js['pola']: bez.append(f'pól {jo["pola"]} (kalkulator: {js["pola"]})')
                    if not jo['pola']: bez.append('brak pól')
                if 'noindex' not in h or f'<link rel="canonical" href="https://ilenaprawde.pl/kalkulatory/{i}/">' not in h: bez.append('brak noindex/canonical')
                if '?z=osadz' not in h: bez.append('brak linku ?z=osadz')
                if obce: bez.append('zapytania poza stronę: ' + ', '.join(obce[:3]))
                if bl: bez.append('błąd JS: ' + bl[0][:120])
                print(('OK    ' if not bez else 'RÓŻNICA ') + 'osadz/' + i + ('' if not bez else ' | ' + '; '.join(bez)))
                zle += 1 if bez else 0
        if osadz and ids:   # N259: ramka na obcej stronie – wysokość przychodzi przez postMessage
            pg = b.new_page(viewport={'width': 420, 'height': 900})
            pg.set_content(GOSPODARZ % f'<iframe src="http://127.0.0.1:{PORT}/osadz/{ids[0]}/" style="width:100%;height:200px;border:0"></iframe>')
            pg.wait_for_timeout(2500)
            w = pg.evaluate('window.__w')
            pg.close()
            wys = [x for x in w if isinstance(x, dict) and x.get('ilenaprawde') == 'wysokosc' and x.get('id') == ids[0]]
            ok = bool(wys) and wys[-1].get('h', 0) > 300
            print(('OK    ' if ok else 'BŁĄD  ') + f'ramka osadz/{ids[0]} na obcej stronie: wysokość {wys[-1]["h"] if wys else "–"} px (postMessage)')
            zle += 0 if ok else 1
        b.close()
    srv.shutdown()
    print(f'\nZgodność HTML = JS: {len(ids) - zle}/{len(ids)}')
    return 1 if zle else 0


if __name__ == '__main__':
    sys.exit(main())
