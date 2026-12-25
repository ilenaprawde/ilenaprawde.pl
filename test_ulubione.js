#!/usr/bin/env node
// Ile Naprawdę – N329: test „Ulubione” i „Ostatnio używane” (ulubione.js). Uruchom po budowie:  node test_ulubione.js
// Sprawdza (Playwright, telefon 375 × 667, bez sieci):
//  1) kalkulator: gwiazdka przy tytule widoczna, nie przesuwa wyniku (ta sama pozycja kwoty co bez JS-owej gwiazdki), bez kliknięcia NIC w pamięci przeglądarki;
//  2) zmiana pola BEZ zgody „Pamiętaj ostatnie” nic nie zapisuje; klik gwiazdki → ile_ulubione_v1 = [id], „★ W ulubionych”;
//  3) /kalkulatory/: wiersz „Twoje kalkulatory” widoczny, niski (≤ 110 px), ulubiony kalkulator jako przycisk; „Pamiętaj ostatnie” → zgoda;
//  4) po zgodzie: zmiana pola w 5 kalkulatorach → najwyżej 4 ostatnie, najnowszy pierwszy; w pamięci same identyfikatory (bez liczb użytkownika);
//     samo otwarcie kalkulatora (bez zmiany pola) nic nie dopisuje;
//  5) główna: wiersz widoczny tylko, gdy coś zapisane; pierwszy ekran telefonu – wyszukiwarka nadal widoczna; „Wyczyść” kasuje wszystko (3 klucze);
//  6) główna bez zapisów: wiersza nie ma.
// Kod wyjścia 1 przy błędzie. Opis: fabryka docs/ARCHITEKTURA.md §2i.
'use strict';
const fs = require('fs'), path = require('path'), http = require('http');
const bledy = [], ok = t => console.log('  ok  ' + t), blad = t => { bledy.push(t); console.log('  BŁĄD  ' + t); };
(async () => {
  let chromium; try { ({ chromium } = require('playwright')); } catch (e) { console.log('test_ulubione: brak modułu playwright – pominięty'); return; }
  global.window = {}; require('./dane.js'); const I = global.window.ILE;
  const K = I.KALK.filter(c => !c.bezListy && !c.lista).map(c => c.id);
  const KOR = process.cwd();
  const MIME = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.svg': 'image/svg+xml', '.png': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp', '.woff2': 'font/woff2' };
  const srv = http.createServer((q, r) => { let f = path.join(KOR, decodeURIComponent(q.url.split('?')[0])); if (!f.startsWith(KOR)) { r.writeHead(403).end(); return; }
    if (fs.existsSync(f) && fs.statSync(f).isDirectory()) f = path.join(f, 'index.html'); if (!fs.existsSync(f)) { r.writeHead(404).end(); return; }
    r.writeHead(200, { 'content-type': MIME[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(r); });
  await new Promise(r => srv.listen(0, '127.0.0.1', r));
  const B = `http://127.0.0.1:${srv.address().port}`;
  const b = await chromium.launch(), ctx = await b.newContext({ viewport: { width: 375, height: 667 }, isMobile: true, hasTouch: true, reducedMotion: 'reduce' });
  await ctx.route('**/*', r => r.request().url().startsWith(B) ? r.continue() : r.abort());
  const p = await ctx.newPage();
  const ls = () => p.evaluate(() => { const o = {}; for (let i = 0; i < localStorage.length; i++) { const k = localStorage.key(i); o[k] = localStorage.getItem(k); } return o; });
  const idz = async u => { await p.goto(B + u + (u.includes('?') ? '&' : '?') + 'test=1', { waitUntil: 'load' }); await p.waitForTimeout(150); };
  const zmienPole = () => p.evaluate(() => { const i = document.querySelector('#cf input:not([type=hidden]):not([type=checkbox])'); if (i) { i.value = String((parseFloat(i.value.replace(',', '.')) || 1) + 1).replace('.', ','); i.dispatchEvent(new Event('input', { bubbles: true })); return 'input'; }
    const bt = document.querySelector('#cf .kchips button[aria-pressed=false]'); if (bt) { bt.click(); return 'chip'; } return ''; });
  try {
    const k0 = K.includes('pizza') ? 'pizza' : K[0];
    // 1) gwiazdka
    await idz(`/kalkulatory/${k0}/`);
    const g = await p.evaluate(() => { const b = document.getElementById('ul-gw'), sv = document.getElementById('sv'), h = document.getElementById('h1');
      const rb = b.getBoundingClientRect(), rh = document.querySelector('.hero .dzial').getBoundingClientRect();
      return { wid: !b.hidden && rb.width > 0, t: b.textContent.trim(), aria: b.getAttribute('aria-pressed'), sv: sv.getBoundingClientRect().bottom, nakl: !(rb.bottom <= rh.top || rb.top >= rh.bottom) && rb.left < rh.right - 34 + 1 && rb.right > rh.left, h1: h.textContent, sw: document.documentElement.scrollWidth }; });
    if (!g.wid) blad('kalkulator: brak gwiazdki'); else ok(`gwiazdka: „${g.t}”`);
    if (/ulubion|☆|★/.test(g.h1)) blad('gwiazdka wpadła do H1 (obrazek i SEO czytają H1)'); else ok('H1 bez gwiazdki');
    if (g.sw > 375) blad('przewijanie w bok: ' + g.sw);
    const bezGw = await p.evaluate(() => { const b = document.getElementById('ul-gw'); b.remove(); return document.getElementById('sv').getBoundingClientRect().bottom; });
    if (Math.abs(bezGw - g.sv) > 0.5) blad(`gwiazdka przesuwa wynik (${g.sv} vs ${bezGw})`); else ok('gwiazdka nie przesuwa wyniku (kwota do ' + Math.round(g.sv) + ' px)');
    await idz(`/kalkulatory/${k0}/`);
    if (Object.keys(await ls()).length) blad('zapis bez kliknięcia: ' + JSON.stringify(await ls())); else ok('bez kliknięcia pamięć pusta');
    // 2) zmiana pola bez zgody, potem gwiazdka
    await zmienPole();
    if (Object.keys(await ls()).length) blad('zmiana pola bez zgody coś zapisała'); else ok('zmiana pola bez „Pamiętaj ostatnie” – nic');
    await p.click('#ul-gw');
    await p.waitForTimeout(80); let z = await ls();
    if (z.ile_ulubione_v1 !== JSON.stringify([k0])) blad('ulubione po kliknięciu: ' + z.ile_ulubione_v1); else ok('ulubione: ' + z.ile_ulubione_v1);
    if (!/W ulubionych/.test(await p.textContent('#ul-gw'))) blad('napis po kliknięciu'); else ok('„★ W ulubionych”');
    { const L = JSON.parse(z.ile_liczby_v1 || '{}'); if (Object.keys(L).join() !== k0 || Object.keys((L[k0] || {}).v || {}).length !== 1) blad('N409: gwiazdka ma zapisać tylko zmienione pole: ' + z.ile_liczby_v1); else ok('N409: gwiazdka pamięta też zmienioną liczbę (test_liczby.js)'); await p.evaluate(() => localStorage.removeItem('ile_liczby_v1')); }
    // 3) /kalkulatory/
    await idz('/kalkulatory/');
    const w = await p.evaluate(() => { const s = document.getElementById('ul'), r = s.getBoundingClientRect(); return { wid: !s.hidden, h: r.height, chipy: Array.from(s.querySelectorAll('.ul-c')).map(a => a.getAttribute('href')), zg: !document.getElementById('ul-zg').hidden, sw: document.documentElement.scrollWidth }; });
    if (!w.wid) blad('/kalkulatory/: brak wiersza'); else if (w.h > 120) blad('/kalkulatory/: wiersz za wysoki ' + w.h)   // N332: przyciski ≥ 44 px (było 110); else ok(`/kalkulatory/: wiersz ${Math.round(w.h)} px`);
    if (!w.chipy.some(h => h.endsWith(`/kalkulatory/${k0}/`))) blad('brak ulubionego w wierszu'); else ok('ulubiony w wierszu');
    if (!w.zg) blad('brak „Pamiętaj ostatnie”'); if (w.sw > 375) blad('/kalkulatory/: przewijanie w bok ' + w.sw);
    await p.click('#ul-zg');
    z = await ls(); if (z.ile_ostatnie_zgoda_v1 !== '1') blad('brak zgody po kliknięciu'); else ok('„Pamiętaj ostatnie” – zgoda zapisana');
    // 4) ostatnie
    const piec = K.filter(x => x !== k0).slice(0, 5);
    await idz(`/kalkulatory/${piec[0]}/`); z = await ls(); if (z.ile_ostatnie_v1) blad('samo otwarcie dopisało do ostatnich'); else ok('samo otwarcie – nic');
    for (const id of piec) { await idz(`/kalkulatory/${id}/`); const co = await zmienPole(); if (!co) blad('nie umiem zmienić pola w ' + id); }
    z = await ls(); const O = JSON.parse(z.ile_ostatnie_v1 || '[]'), oczek = piec.slice().reverse().slice(0, 4);
    if (JSON.stringify(O) !== JSON.stringify(oczek)) blad(`ostatnie: ${JSON.stringify(O)} ≠ ${JSON.stringify(oczek)}`); else ok('ostatnie (max 4, najnowszy pierwszy): ' + O.join(', '));
    const tylkoId = Object.entries(z).every(([k, v]) => k === 'ile_ostatnie_zgoda_v1' ? v === '1' : JSON.parse(v).every(x => K.includes(x)));
    if (!tylkoId) blad('w pamięci coś poza identyfikatorami: ' + JSON.stringify(z)); else ok('w pamięci same identyfikatory: ' + Object.keys(z).join(', '));
    // 5) główna
    await idz('/');
    const gl = await p.evaluate(() => { const s = document.getElementById('ul'), q = document.getElementById('q').getBoundingClientRect(); return { wid: !s.hidden, n: s.querySelectorAll('.ul-c').length, zg: !!document.getElementById('ul-zg'), q: q.bottom, h: s.getBoundingClientRect().height }; });
    if (!gl.wid || gl.n !== 5) blad(`główna: wiersz ${gl.wid}, przycisków ${gl.n} (oczekiwane 5 = 1 ulubiony + 4 ostatnie)`); else ok(`główna: wiersz z ${gl.n} przyciskami, ${Math.round(gl.h)} px`);
    if (gl.zg) blad('główna: „Pamiętaj ostatnie” nie powinno tu być'); if (gl.q > 667) blad('główna: wyszukiwarka poza pierwszym ekranem');
    await p.click('#ul-wy');
    z = await ls(); if (Object.keys(z).some(k => /^ile_(ulubione|ostatnie)/.test(k))) blad('„Wyczyść” nie skasował: ' + JSON.stringify(z)); else ok('„Wyczyść” – pamięć pusta');
    if (!(await p.evaluate(() => document.getElementById('ul').hidden))) blad('główna: wiersz po „Wyczyść” widoczny'); else ok('główna: po „Wyczyść” wiersza nie ma');
    // 6) główna bez zapisów
    await idz('/'); if (!(await p.evaluate(() => document.getElementById('ul').hidden))) blad('główna bez zapisów: wiersz widoczny'); else ok('główna bez zapisów: bez wiersza');
  } catch (e) { blad('wyjątek: ' + (e && e.stack || e)); }
  await b.close(); srv.close();
  console.log(`\nUlubione i ostatnie: błędów: ${bledy.length}`);
  process.exit(bledy.length ? 1 : 0);
})();
