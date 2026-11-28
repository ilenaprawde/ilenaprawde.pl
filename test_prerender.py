#!/usr/bin/env python
"""Test zgodności (N185): wynik w statycznym HTML kalkulatora (prerender) = wynik po załadowaniu JS.
Edge headless ładuje stronę kalkulatora w ramce (z JS), strona-uprząż odczytuje #sk/#sv/#kw/#za/#zb po wykonaniu skryptów i odsyła je POST-em
do tego skryptu; porównujemy z wartościami ze statycznego HTML. Użycie: python test_prerender.py [id ...]  (domyślnie wszystkie kalkulatory)"""
import html, http.server, json, os, re, subprocess, sys, tempfile, threading, shutil, time
from pathlib import Path

KOR = Path(__file__).resolve().parent
PRZ = [r'C:\Program Files (x86)\Microsoft\Edge\Application\msedge.exe', r'C:\Program Files\Microsoft\Edge\Application\msedge.exe']
PORT = 8197
WYNIKI = {}

UPRZAZ = """<!doctype html><meta charset="utf-8"><body><iframe id="f" style="width:1000px;height:800px"></iframe><script>
var id=new URLSearchParams(location.search).get('id'),f=document.getElementById('f');
f.onload=function(){setTimeout(function(){var d=f.contentDocument,o={};
['sk','sv','kw','za','zb'].forEach(function(k){var e=d.getElementById(k);o[k]=e?e.textContent:null});
o.cl=d.querySelectorAll('#cl .line').length;o.mini=d.querySelectorAll('#mini a').length;
fetch('/wynik?id='+id,{method:'POST',body:JSON.stringify(o)})},2500)};
f.src='/kalkulatory/'+id+'/?nieliczmnie=1&test=1';
</script>"""


class H(http.server.SimpleHTTPRequestHandler):
    def __init__(self, *a, **k):
        super().__init__(*a, directory=str(KOR), **k)

    def log_message(self, fmt, *a):
        if os.environ.get('TP_DEBUG'):
            print('  req', fmt % a)

    def do_GET(self):
        if self.path.startswith('/_t.html'):
            b = UPRZAZ.encode('utf-8')
            self.send_response(200); self.send_header('Content-Type', 'text/html; charset=utf-8'); self.send_header('Content-Length', str(len(b))); self.end_headers(); self.wfile.write(b)
        else:
            super().do_GET()

    def do_POST(self):
        n = int(self.headers.get('Content-Length', 0))
        WYNIKI[re.search(r'id=([\w-]+)', self.path).group(1)] = json.loads(self.rfile.read(n).decode('utf-8'))
        self.send_response(204); self.end_headers()


def pola(h):
    out = {}
    for k in ('sk', 'sv', 'kw', 'za', 'zb'):
        m = re.search(r'id="%s"[^>]*>(.*?)</(?:span|b)>' % k, h, flags=re.S)
        out[k] = html.unescape(re.sub(r'<[^>]+>', '', m.group(1))).replace('\u00a0', ' ').strip() if m else None
    out['cl'] = len(re.findall(r'<div class="line">', h.split('id="cl">', 1)[1].split('id="psuma"', 1)[0])) if 'id="cl">' in h else 0
    out['mini'] = len(re.findall(r'<a href="[^"]*/kalkulatory/', h.split('id="mini">', 1)[1].split('</section>', 1)[0])) if 'id="mini">' in h else 0
    return out


def main():
    ids = sys.argv[1:] or sorted(p.parent.name for p in (KOR / 'kalkulatory').glob('*/index.html'))
    prz = next(p for p in PRZ if os.path.exists(p))
    srv = http.server.ThreadingHTTPServer(('127.0.0.1', PORT), H)
    threading.Thread(target=srv.serve_forever, daemon=True).start()
    zle = 0
    for i in ids:
        stat = pola((KOR / 'kalkulatory' / i / 'index.html').read_text(encoding='utf-8'))
        tmp = tempfile.mkdtemp(prefix='tp_')
        png = os.path.join(tmp, 'x.png')
        try:
            subprocess.run([prz, '--headless=new', '--disable-gpu', '--force-prefers-reduced-motion', '--log-level=3', f'--user-data-dir={tmp}',
                            '--window-size=1100,900', '--virtual-time-budget=12000', f'--screenshot={png}', f'http://127.0.0.1:{PORT}/_t.html?id={i}'],
                           capture_output=True, timeout=120)
            for _ in range(120):                      # Edge oddaje sterowanie od razu – czekamy na zrzut (koniec ładowania) i wynik z uprzęży
                if os.path.exists(png) and i in WYNIKI:
                    break
                time.sleep(0.5)
            time.sleep(0.5)
        finally:
            shutil.rmtree(tmp, ignore_errors=True)
        js = WYNIKI.get(i)
        # JS przelicza i przerysowuje; porównujemy to, co użytkownik widzi
        ok = bool(js) and all(stat[k] == (js[k] or '').replace('\u00a0', ' ').strip() for k in ('sk', 'sv', 'kw', 'za', 'zb')) and stat['sv'] and stat['cl'] == js['cl'] and stat['mini'] == js['mini']
        print(('OK    ' if ok else 'RÓŻNICA ') + i + ' | HTML: ' + json.dumps({k: stat[k] for k in ('sk', 'sv', 'kw')}, ensure_ascii=False) + ('' if ok else ' | JS: ' + json.dumps(js, ensure_ascii=False) + ' | stat: ' + json.dumps(stat, ensure_ascii=False)))
        zle += 0 if ok else 1
    srv.shutdown()
    print(f'\nZgodność HTML = JS: {len(ids) - zle}/{len(ids)}')
    return 1 if zle else 0


if __name__ == '__main__':
    sys.exit(main())
