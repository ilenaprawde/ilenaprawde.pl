#!/usr/bin/env node
// Ile Naprawdę – N328: test „Co Cię dotyczy?” i sumy „Moja lista” na /oszczednosci/. Uruchom po budowie:  node test_dotyczy.js
// Sprawdza (Playwright, telefon 375 × 667, bez sieci):
//  1) wiersz kafelków (2–6, jeden niski wiersz ≤ 60 px) nad rankingiem; bez kliknięcia NIC nie zapisujemy w przeglądarce;
//  2) nic nie zaznaczone = kolejność i numery jak w HTML, bez „Pokaż pozostałe”;
//  3) „Palę” → „Rzuć palenie” na górze, porady bez tagu zostają, porady tylko dla innych (auto, streaming…) pod „Pokaż pozostałe (N)”,
//     numery po kolei; zapis ile_dotyczy_v1 dopiero po kliknięciu, po przeładowaniu wybór wraca;
//  4) adres #r-<porada schowana> rozwija „pozostałe”; 5) „Wyczyść” = kolejność jak w HTML + zapis skasowany;
//  6) „Moja lista”: Wigilia w domu + cały karp (gs) i dwie pizze (g) nie liczą się podwójnie – suma = suma porad, które zostały.
// Kod wyjścia 1 przy błędzie. Opis: fabryka docs/ARCHITEKTURA.md §2a.
'use strict';
const fs = require('fs'), path = require('path'), http = require('http');
const bledy = [], ok = t => console.log('  ok  ' + t), blad = t => { bledy.push(t); console.log('  BŁĄD  ' + t); };
(async () => {
  let chromium; try { ({ chromium } = require('playwright')); } catch (e) { console.log('test_dotyczy: brak modułu playwright – pominięty'); return; }
  global.window = {}; require('./dane.js'); const I = global.window.ILE;
  const tagi = id => (I.RANKING.find(p => p.id === id) || {}).dla || [];
  const KOR = process.cwd();
  const MIME = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.svg': 'image/svg+xml', '.png': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp', '.woff2': 'font/woff2' };
  const srv = http.createServer((q, r) => { let f = path.join(KOR, decodeURIComponent(q.url.split('?')[0])); if (!f.startsWith(KOR)) { r.writeHead(403).end(); return; }
    if (fs.existsSync(f) && fs.statSync(f).isDirectory()) f = path.join(f, 'index.html'); if (!fs.existsSync(f)) { r.writeHead(404).end(); return; }
    r.writeHead(200, { 'content-type': MIME[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(r); });
  await new Promise(r => srv.listen(0, '127.0.0.1', r));
  const B = `http://127.0.0.1:${srv.address().port}`, U = B + '/oszczednosci/?test=1';
  const b = await chromium.launch(), ctx = await b.newContext({ viewport: { width: 375, height: 667 }, isMobile: true, hasTouch: true, reducedMotion: 'reduce' });
  await ctx.route('**/*', r => r.request().url().startsWith(B) ? r.continue() : r.abort());
  const p = await ctx.newPage();
  const stan = () => p.evaluate(() => {
    const ids = sel => Array.from(document.querySelectorAll(sel)).map(li => li.classList.contains('rk-grp') ? 'grp:' + li.querySelector('.rk').dataset.id : li.dataset.id);
    const nr = sel => Array.from(document.querySelectorAll(sel)).map(li => (li.querySelector(':scope > .rk-gh .rk-n, :scope > .rk-r .rk-n') || {}).textContent);
    let z = null; try { z = localStorage.getItem('ile_dotyczy_v1'); } catch (e) { }
    return { gora: ids('#rk-lista > li'), reszta: ids('#rk-reszta > li'), nrG: nr('#rk-lista > li'), nrR: nr('#rk-reszta > li'), pozUkryte: document.getElementById('dt-poz').hidden,
      resztaUkryta: document.getElementById('rk-reszta').hidden, n: document.getElementById('dt-n').textContent, zapis: z, ls: Object.keys(localStorage) };
  });
  try {
    await p.goto(U, { waitUntil: 'load' }); await p.waitForTimeout(200);
    const html = fs.readFileSync('oszczednosci/index.html', 'utf8');
    const kolHTML = await p.evaluate(h => Array.from(new DOMParser().parseFromString(h, 'text/html').querySelectorAll('#rk-lista > li')).map(li => li.classList.contains('rk-grp') ? 'grp:' + li.querySelector('.rk').dataset.id : li.dataset.id), html);
    // 1) wiersz
    const w = await p.evaluate(() => { const d = document.getElementById('dt'), l = document.getElementById('rk-lista'); const r = d.getBoundingClientRect(); return { widoczny: !d.hidden, h: r.height, nad: r.bottom <= l.getBoundingClientRect().top + 1, k: d.querySelectorAll('.dt-k').length, sw: document.documentElement.scrollWidth }; });
    if (!w.widoczny) blad('wiersz „Co Cię dotyczy?” niewidoczny'); else ok(`wiersz „Co Cię dotyczy?”: ${w.k} kafelków, ${Math.round(w.h)} px`);
    if (w.k < 2 || w.k > 6) blad(`kafelków ${w.k} (ma być 2–6)`);
    if (w.h > 60) blad(`wiersz kafelków za wysoki: ${Math.round(w.h)} px (ma być jeden niski wiersz)`);
    if (!w.nad) blad('wiersz kafelków nie stoi nad rankingiem');
    if (w.sw > 375) blad(`strona szersza niż telefon (${w.sw} px) – wiersz kafelków ma się przewijać w bok`);
    let s = await stan();
    // 2) bez wyboru
    if (s.ls.length) blad('coś zapisane w przeglądarce bez kliknięcia: ' + s.ls.join(', '));
    if (JSON.stringify(s.gora) !== JSON.stringify(kolHTML) || s.reszta.length || !s.pozUkryte) blad('bez wyboru kolejność inna niż w HTML albo widać „Pokaż pozostałe”');
    else ok(`bez wyboru: ${s.gora.length} pozycji jak w HTML, numery ${s.nrG[0]}…${s.nrG[s.nrG.length - 1]}`);
    // 3) „Palę”
    await p.click('.dt-k[data-t="pale"]'); s = await stan();
    const oczR = s.gora.concat(s.reszta).filter(id => !id.startsWith('grp:') && tagi(id).length && !tagi(id).includes('pale'));
    if (s.gora[0] !== 'papierosy') blad(`„Palę”: na górze ${s.gora[0]}, nie „papierosy”`); else ok('„Palę” → „Rzuć palenie” na górze');
    if (s.gora.some(id => !id.startsWith('grp:') && tagi(id).length && !tagi(id).includes('pale'))) blad('„Palę”: porada tylko dla innych została na liście');
    if (s.reszta.length !== oczR.length || !s.reszta.length || s.pozUkryte || s.n !== String(s.reszta.length) || !s.resztaUkryta) blad(`„Palę”: „Pokaż pozostałe (${s.n})” – reszta ${s.reszta.join(',')}`);
    else ok(`„Pokaż pozostałe (${s.n})”: ${s.reszta.join(', ')}`);
    if (s.gora.length + s.reszta.length !== kolHTML.length) blad('„Palę”: zginęła porada');
    const nry = s.nrG.concat(s.nrR).map(x => parseInt(x, 10)); if (nry.some((x, i) => x !== i + 1)) blad('numery nie idą po kolei: ' + nry.join(',')); else ok('numery po kolei 1…' + nry.length);
    if (!s.zapis || JSON.parse(s.zapis).t.join() !== 'pale') blad('brak zapisu ile_dotyczy_v1 po kliknięciu'); else ok('zapis po kliknięciu: ' + s.zapis);
    await p.click('#dt-pok'); s = await stan(); if (s.resztaUkryta) blad('„Pokaż pozostałe” nie rozwija'); else ok('„Pokaż pozostałe” rozwija');
    // reload – wybór wraca; 4) kotwica do schowanej porady
    await p.goto(B + '/oszczednosci/?test=1#r-opony', { waitUntil: 'load' }); await p.waitForTimeout(200); s = await stan();
    if (s.gora[0] !== 'papierosy') blad('po przeładowaniu wybór nie wrócił'); else ok('po przeładowaniu wybór wraca');
    if (s.resztaUkryta || !(await p.$eval('#r-opony', e => e.classList.contains('otw')))) blad('#r-opony (schowana) – nie rozwinęło pozostałych / porady'); else ok('#r-opony rozwija pozostałe i poradę');
    // 5) Wyczyść
    await p.click('#dt-wy'); s = await stan();
    if (JSON.stringify(s.gora) !== JSON.stringify(kolHTML) || s.reszta.length || s.zapis !== null) blad('„Wyczyść”: kolejność nie wróciła albo zapis został'); else ok('„Wyczyść”: ranking jak w HTML, zapis skasowany');
    if (JSON.stringify(s.nrG.filter(Boolean)) !== JSON.stringify(s.nrG.filter(Boolean).map((x, i) => (i + 1) + '.'))) blad('„Wyczyść”: numery nie wróciły');
    // 6) Moja lista – bez podwójnego liczenia
    const kw = id => (I.RANKING.find(x => x.id === id) ? +(html.match(new RegExp(`id="r-${id}" data-id="${id}" data-kw="([\\d.]+)"`)) || [])[1] : NaN);
    const suma = () => p.$eval('#mo-d', e => parseFloat(e.textContent.replace(/[^\d,]/g, '').replace(',', '.')));
    await p.click('#r-wigilia .dod'); await p.click('#r-karp .dod');
    let dod = await p.$$eval('.rk .dod[aria-pressed=true]', a => a.map(b => b.closest('.rk').dataset.id));
    let sm = await suma();
    if (dod.join() !== 'karp' || Math.abs(sm - Math.round(kw('karp'))) > 1) blad(`Wigilia + karp: dodane ${dod.join()}, suma ${sm} (karp ${kw('karp')})`); else ok(`Wigilia + karp: liczy się jedno (${sm} zł)`);
    const m = await p.$eval('#mo-msg', e => e.textContent); if (!/liczy się jedno/.test(m)) blad('brak komunikatu „W sumie liczy się jedno”');
    await p.click('#r-pizza-dom .dod'); await p.click('#r-pizza-aplikacja .dod'); await p.click('#r-led .dod');
    dod = await p.$$eval('.rk .dod[aria-pressed=true]', a => a.map(b => b.closest('.rk').dataset.id)).then(a => a.sort());
    sm = await suma(); const oczS = ['karp', 'led', 'pizza-aplikacja'].reduce((a, id) => a + kw(id), 0);
    if (dod.join() !== 'karp,led,pizza-aplikacja' || Math.abs(sm - oczS) > 1.5) blad(`dwie pizze: dodane ${dod.join()}, suma ${sm} (oczekiwana ok. ${oczS.toFixed(2)})`); else ok(`dwie pizze: liczy się jedna; suma ${sm} zł = suma pozycji`);
    // stary zapis z obiema wykluczającymi się – przy wczytaniu zostaje pierwsza
    await p.evaluate(() => localStorage.setItem('ile_lista_v1', JSON.stringify({ l: ['wigilia', 'karp', 'led'] })));
    await p.reload({ waitUntil: 'load' }); await p.waitForTimeout(150);
    dod = await p.$$eval('.rk .dod[aria-pressed=true]', a => a.map(b => b.closest('.rk').dataset.id)).then(a => a.sort());
    if (dod.join() !== 'led,wigilia') blad('wczytanie zapisu z Wigilią i karpiem: ' + dod.join()); else ok('zapis z Wigilią i karpiem → zostaje pierwsza');
  } catch (e) { blad('wyjątek: ' + e.message); }
  await b.close(); srv.close();
  console.log(bledy.length ? `test_dotyczy: ${bledy.length} błędów` : 'test_dotyczy: 0 błędów');
  process.exit(bledy.length ? 1 : 0);
})();
