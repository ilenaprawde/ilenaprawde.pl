// Ile Naprawdę – N409: wspólny kawałek testów w przeglądarce (test_liczby.js, test_film.js, test_powrot.js): serwer zbudowanej strony z dysku + telefon 375 × 667 bez sieci.
'use strict';
const fs = require('fs'), path = require('path'), http = require('http');
const MIME = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.svg': 'image/svg+xml', '.png': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp', '.woff2': 'font/woff2' };
module.exports = async (opcje = {}) => {
  let chromium; try { ({ chromium } = require('playwright')); } catch (e) { console.log('brak modułu playwright – test pominięty'); process.exit(0); }
  const KOR = process.cwd(), srv = http.createServer((q, r) => { let f = path.join(KOR, decodeURIComponent(q.url.split('?')[0])); if (!f.startsWith(KOR)) { r.writeHead(403).end(); return; }
    if (fs.existsSync(f) && fs.statSync(f).isDirectory()) f = path.join(f, 'index.html'); if (!fs.existsSync(f)) { r.writeHead(404).end(); return; }
    r.writeHead(200, { 'content-type': MIME[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(r); });
  await new Promise(r => srv.listen(0, '127.0.0.1', r));
  const B = `http://127.0.0.1:${srv.address().port}`, b = await chromium.launch(), wyslane = [];
  const nowy = async () => { const ctx = await b.newContext(Object.assign({ viewport: { width: 375, height: 667 }, isMobile: true, hasTouch: true, reducedMotion: 'reduce', permissions: ['clipboard-read', 'clipboard-write'] }, opcje));
    await ctx.route('**/*', r => { const u = r.request().url(); if (u.startsWith(B)) { wyslane.push(u); return r.continue(); } wyslane.push(u + ' ' + (r.request().postData() || '')); return /^(blob|data):/.test(u) ? r.continue() : r.abort(); });
    const p = await ctx.newPage(); p.bledyJs = []; p.on('pageerror', e => p.bledyJs.push(String(e)));
    p.idz = async u => { const [a, h] = u.split('#'); await p.goto('about:blank'); await p.goto(B + a + (/test=1/.test(a) ? '' : (a.includes('?') ? '&' : '?') + 'test=1') + (h ? '#' + h : ''), { waitUntil: 'load' }); await p.waitForTimeout(120); };
    p.ls = () => p.evaluate(() => { const o = {}; for (let i = 0; i < localStorage.length; i++) { const k = localStorage.key(i); o[k] = localStorage.getItem(k); } return o; });
    return p; };
  const bl = []; let n = 0; const ok = (w, t, d) => { n++; if (!w) { bl.push(t); console.log('  BŁĄD  ' + t + (d !== undefined ? ' → ' + (typeof d === 'string' ? d : JSON.stringify(d)) : '')); } };
  const koniec = async nazwa => { await b.close(); srv.close(); console.log(`${nazwa}: ${n} sprawdzeń, błędów: ${bl.length}`); process.exit(bl.length ? 1 : 0); };
  return { B, nowy, ok, koniec, wyslane };
};
