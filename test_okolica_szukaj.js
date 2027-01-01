#!/usr/bin/env node
// Ile Naprawdę – „Czego szukasz?” na /weekend/ (28.12.2026). Uruchom po `node zbuduj.js`: node test_okolica_szukaj.js (kod 1 = błąd; wymaga Playwright).
// Sprawdza zbudowaną stronę: wynik = karty z indeksu, filtry razem z hasłem, adres po „#”, brak wyników, czyszczenie, przejście do całej Polski, hasło nigdzie nie wysyłane.
'use strict';
const fs = require('fs'), path = require('path'), http = require('http'), { chromium } = require('playwright');
let ile = 0; const bl = [], ok = (w, o, x) => { ile++; if (!w) { bl.push(o); console.log('BŁĄD ' + o + (x === undefined ? '' : ' → ' + JSON.stringify(x).slice(0, 400))); } };
const typ = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.png': 'image/png', '.svg': 'image/svg+xml' };
const S = http.createServer((q, r) => { let p = path.join(__dirname, decodeURIComponent(q.url.split('?')[0])); if (p.endsWith('/')) p += 'index.html'; fs.readFile(p, (e, d) => { r.writeHead(e ? 404 : 200, { 'content-type': typ[path.extname(p)] || 'text/plain' }); r.end(e ? '' : d); }); });
const IX = JSON.parse(fs.readFileSync(path.join(__dirname, 'okazje/szukaj.json'), 'utf8')), wW = w => IX.k.filter(k => k.w === w);
{ // 28.12.2026 (uwaga właściciela): „sauna” pokazywała tężnię – rodzaj miejsca tylko z tytułu, kategorii o jednym znaczeniu albo „na miejscu” (x)
  const D = require('./czekam_dopasuj.js'), K = [['a', 'Tężnia solankowa w Siedlcach – 14 zł', 'spa', 'Park Wodny Siedlce', 'Siedlce'], ['b', 'Sauny miejskie – 20 zł', 'spa', 'MOSiR', 'Siedlce'], ['c', 'Basen miejski – 15 zł', 'basen', 'MOSiR', 'Siedlce', ['sauna']], ['d', 'Kręgle od pon. do czw.', 'rozrywka', 'Park Wodny Siedlce', 'Siedlce'], ['e', 'Skansen – 10 zł', 'zoo', 'Muzeum Wsi', 'Siedlce'], ['f', 'Zoo zimą – 20 zł', 'zoo', 'Miasto', 'Siedlce']].map(([i, t, k, o, m, x]) => ({ i, t, k, o, m, w: 'mazowieckie', x })), X = { m: ['Siedlce'], us: [] }, sz = q => D.szukaj(q, K, X).map(k => k.i).sort().join('');
  ok(sz('sauna') === 'bc', 'sauna: bez tężni, z basenem, który ma saunę', sz('sauna')); ok(sz('basen') === 'c', 'basen: bez kręgli i tężni z parku wodnego', sz('basen')); ok(sz('zoo') === 'f', 'zoo: bez skansenu', sz('zoo')); ok(sz('kręgle') === 'd' && sz('tężnia') === 'a', 'kręgle, tężnia');
  ok(!D.pasuje('sauna Siedlce', K[0], X) && !D.pasuje('sauna Siedlce', K[2], X) && D.pasuje('sauna Siedlce', K[1], X), 'powiadomienie o saunie tylko, gdy sauna jest w tytule');
}
(async () => {
  await new Promise(r => S.listen(0, r)); const A = `http://localhost:${S.address().port}`, b = await chromium.launch(), p = await b.newPage({ viewport: { width: 375, height: 667 } }), adresy = [];
  p.on('pageerror', e => ok(false, 'błąd skryptu', e.message)); p.on('request', r => adresy.push(r.url()));
  await p.route(u => !u.href.startsWith(A), r => r.abort());
  const stan = () => p.evaluate(() => ({ id: [...document.querySelectorAll('#we-l>li.we-k:not([hidden])')].map(x => x.dataset.id), n: +document.getElementById('we-ile').textContent.split(' ')[0], puste: !document.getElementById('we-0f').hidden, h: decodeURIComponent(location.hash), l: [...document.querySelectorAll('#we-0s a')].map(a => a.getAttribute('href')) }));
  const wpisz = async t => { await p.fill('#we-q', t); await p.press('#we-q', 'Enter'); await p.waitForTimeout(700); return stan(); };
  const w = ['mazowieckie', 'malopolskie', 'slaskie'].find(x => wW(x).some(k => k.k === 'muzeum') && wW(x).some(k => k.k === 'kino')) || 'mazowieckie';
  await p.goto(`${A}/weekend/${w}/`); await p.waitForTimeout(300); const s0 = await stan();
  ok(!adresy.some(u => /szukaj\.json/.test(u)), 'indeks pobrany dopiero po dotknięciu pola');
  let s = await wpisz('muzeum'); const byl = new Set(wW(w).map(k => k.i));
  ok(s.n > 0 && s.n < s0.n && s.id.length && s.id.every(i => byl.has(i)), 'muzeum: mniej ofert niż wszystkich, z tego województwa', s); ok(/szukaj=muzeum/.test(s.h), 'hasło w adresie po „#”', s.h);
  const n1 = s.n; await p.click('#we-f button[data-f="darmo"]'); await p.waitForTimeout(200); s = await stan(); ok(s.n <= n1 && /rodzaj=darmo/.test(s.h) && /szukaj=muzeum/.test(s.h), 'hasło działa razem z „Za darmo”', s);
  await p.click('#we-f button[data-f=""]'); const a = await wpisz('LODOWISKO'), c = await wpisz('łyżwy'), d = await wpisz('lyzwy'); ok(a.n === c.n && c.n === d.n, 'łyżwy = lyzwy = LODOWISKO', [a.n, c.n, d.n]);
  s = await wpisz('qwertyuiop'); ok(s.n === 0 && s.puste && s.l.some(x => /#szukaj=qwertyuiop$/.test(x)), 'brak wyników: przycisk do całej Polski', s);
  await p.click('#we-0s a'); await p.waitForTimeout(900); ok(/\/weekend\/#szukaj=qwertyuiop$/.test(p.url()), 'przejście do całej Polski z hasłem', p.url());
  s = await wpisz('jarmark łyżwy basen kino'.split(' ').find(x => x === 'kino')); ok(s.n > 0 && s.id.length > 0, 'cała Polska: kino', s);
  s = await wpisz(''); ok(s.n > n1 && !/szukaj=/.test(s.h), 'wyczyszczone pole = wszystkie oferty', s);
  await p.goto(`${A}/weekend/${w}/#szukaj=muzeum`); await p.waitForTimeout(900); s = await stan(); ok(s.n === n1 && await p.inputValue('#we-q') === 'muzeum', 'link z hasłem otwiera ten sam wynik', [s.n, n1]);
  await p.fill('#we-q', '<img src=x onerror=alert(1)>'); await p.press('#we-q', 'Enter'); await p.waitForTimeout(600); ok(!(await p.$('#we-0f img')), 'tekst człowieka nigdy jako HTML');
  ok(!adresy.some(u => /muzeum|qwerty|kino/i.test(u.replace(/#.*$/, '').replace(A, '')) && /\?|\/l\b/.test(u)), 'hasło nigdzie nie jest wysyłane'); ok(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth), 'bez przewijania w bok na 375 px');
  await b.close(); S.close(); console.log(`\n${ile} sprawdzeń, błędów: ${bl.length}`); process.exit(bl.length ? 1 : 0);
})();
