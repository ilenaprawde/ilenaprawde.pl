#!/usr/bin/env node
// Ile Naprawdę – N388 (decyzja właściciela 22.12.2026): filtry „Na weekend”, wydań specjalnych, „Na ferie” i „W tygodniu” przy 20–40 kartach.
//   node test_filtry.js      (Playwright, 375 px; karty PRÓBNE tworzone w pamięci – dat i plików strony nie zmienia; kod 1 = błąd)
// Sprawdza: pole „Miasto lub gmina” (kolejność, liczby, okolice tylko z listy gmin), dni i rodzaj razem z miastem, „także w: …”, link #miasto=…,
// błędne miasto, pusty wynik, „Pokaż więcej”, link #w-<karta> z obrazka, przeplatanie miast, przypomnienie i „Udostępnij”, brak zapisu w przeglądarce.
'use strict';
const fs = require('fs'), path = require('path');
const SW = require('./strony_weekend.js'), ST = require('./strony_tydzien.js');
const bl = []; let ile = 0;
const ok = (w, o, x) => { ile++; if (!w) { bl.push(o); console.log('BŁĄD ' + o + (x === undefined ? '' : ' → ' + JSON.stringify(x))); } };
const esc = t => String(t == null ? '' : t).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const dz = new Intl.DateTimeFormat('sv-SE', { timeZone: 'Europe/Warsaw' }).format(new Date());
const plus = n => { const d = new Date(dz + 'T12:00:00Z'); d.setUTCDate(d.getUTCDate() + n); return d.toISOString().slice(0, 10); };
const X = SW.miastaWoj('podlaskie');
ok(X.a['Białystok'] && X.a['Białystok'].includes('Wasilków') && !X.a['Białystok'].includes('Suwałki'), 'dane: aglomeracja Białystok z listy fabryki', X.a);
ok(SW.slug('Bielsk Podlaski') === 'bielsk-podlaski' && SW.slug('ŁÓDŹ') === 'lodz' && SW.slug('Żory') === 'zory', 'slug: polskie litery');
const p1 = SW.przeplot(['A1', 'A2', 'A3', 'B1', 'C1', 'B2'], k => k[0], []);
ok(p1.join() === 'A1,B1,C1,A2,B2,A3', 'przeplot: najlepsza pierwsza, potem inne miasta', p1);
ok(SW.przeplot(['A1', 'A2'], k => k[0], []).join() === 'A1,A2' && SW.przeplot(['A1', 'B1'], k => k[0], ['X', 'A']).join() === 'B1,A1', 'przeplot: jedno miasto i ciąg dalszy z poprzedniej sekcji');

let nr = 0;
const k = (miasto, dni, w) => Object.assign({ id: 'proba-' + String(++nr).padStart(2, '0'), woj: 'podlaskie', miasto, t: 'Próba ' + nr, org: 'Org', url: 'https://przyklad.pl/' + nr, kat: 'muzeum', rodzaj: 'darmo', kw: 0, pod: 'wstęp wolny',
  dni: dni.map(n => ({ d: plus(n), od: '10:00', do: '12:00' })), opis: 'Opis próbny.', zrd: dz, stala: true, sek: 2, dla: 'wszyscy', dzieci: false }, w || {});
const T = { rodzaj: 'taniej', kw: 20, zw: 40, proc: 50, sek: 0, dla: 'znajomi', pod: 'za godzinę' };
// 24 karty: Białystok 9 (3 dziś), gminy podmiejskie 4 (Wasilków, Choroszcz ×2, Supraśl), sieć Suwałki + Łomża, reszta gdzie indziej
const L = [k('Białystok', [0, 2], T), k('Białystok', [0, 2], T), k('Białystok', [0], T), ...[1, 2, 3, 4, 5, 6].map(() => k('Białystok', [2])),
  k('Wasilków', [0]), k('Choroszcz', [2]), k('Choroszcz', [2]), k('Supraśl', [3]),
  k('Suwałki', [0, 2], Object.assign({ siec: 'proba-siec' }, T)), k('Łomża', [0, 2], Object.assign({ siec: 'proba-siec' }, T)),
  k('Łomża', [2]), k('Łomża', [2]), k('Łomża', [2]), k('Augustów', [2], { dla: 'dzieci', dzieci: true }), k('Augustów', [2]), k('Hajnówka', [2]), k('Hajnówka', [2]), k('Suwałki', [2]), k('Bielsk Podlaski', [2])];
L.forEach(x => ok(!SW.blKarty(x).length, 'karta próbna poprawna', SW.blKarty(x)));
const O = SW.miejscowosci(L, 'podlaskie');
ok(O[0].n === 'Białystok i okolice' && O[0].ile === 13 && O[1].n === 'Białystok' && O[1].ile === 9, 'miasta: okolice (13), największe miasto (9)', O.slice(0, 2));
const reszta = O.slice(2).map(o => o.n);
ok(reszta.join() === reszta.slice().sort((a, b) => a.localeCompare(b, 'pl')).join() && reszta.length === 8, 'miasta: reszta alfabetycznie, tylko z ofertami', reszta);
ok(!SW.miejscowosci(L.filter(x => ['Białystok', 'Łomża'].includes(x.miasto)), 'podlaskie').some(o => / i okolice/.test(o.n)), 'okolice tylko, gdy ofertę ma gmina podmiejska');
ok(SW.wyborMiasta(L.slice(0, 9), esc, 'podlaskie') === '', 'jedna miejscowość = bez pola miasta');

(async () => {
  let chromium; try { ({ chromium } = require('playwright')); } catch (e) { console.log('test_filtry: brak modułu playwright – część w przeglądarce pominięta'); process.exit(bl.length ? 1 : 0); }
  const h = { esc, ikona: () => '', udostepnij: (a, b) => `<button type="button" ${a}>Udostępnij</button><button type="button" ${b}>Zapisz</button>`, baza: '', okruszki: '' };
  const ferie = { terminy: [], karty: [], zrodlo: null };
  const strona = (tresc, dane) => `<!doctype html><html lang="pl"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><style>${fs.readFileSync(path.join(__dirname, 'proba.css'), 'utf8')}</style></head><body class="dz-abonamenty rkpage okpage wepage"><main class="col nad">${tresc}</main>
<script>window.ILE_WEEKEND=${JSON.stringify(dane)};window.UD=[];window.ILE_OBRAZ={zWeekendu:function(d){return d},wyslij:function(o){UD.push(o.id)},zapisz:function(){}};${SW.JS}</script></body></html>`;
  const kt = L.map(x => Object.assign({}, x, { tyg: [1, 2, 3, 4, 5] }));
  const S = {
    '/w-tygodniu/podlaskie/': strona(ST.stronaWoj('podlaskie', { okres: { od: dz, do: plus(9) }, karty: kt, przerwa: null, ferie, dzis: dz }, h), SW.daneObrazka(kt, false, '/w-tygodniu/', dz)),
    '/weekend/podlaskie/': strona(SW.stronaWoj('podlaskie', { weekend: { sob: dz, nd: plus(9), swieta: true, nazwa: 'Na święta i Nowy Rok' }, wydanie: dz, karty: L, stale: {}, ferie, dzis: dz }, h), SW.daneObrazka(L, true)) };
  const b = await chromium.launch(), ctx = await b.newContext({ viewport: { width: 375, height: 667 }, isMobile: true, hasTouch: true });
  await ctx.route('**/*', r => { const u = new URL(r.request().url()); return S[u.pathname] ? r.fulfill({ contentType: 'text/html; charset=utf-8', body: S[u.pathname] }) : r.abort(); });
  for (const adr of Object.keys(S)) {
    ok((S[adr].match(/<li class="we-k"/g) || []).length === 24, adr + ': wszystkie karty w HTML');
    const p = await ctx.newPage(); p.on('pageerror', e => ok(false, adr + ': błąd JS ' + e.message));
    const idz = async hash => { await p.goto('about:blank'); await p.goto('https://proba.test' + adr + (hash || '')); };
    const st = () => p.evaluate(() => { const W = [...document.querySelectorAll('.we-k')].filter(e => e.getClientRects().length), g = i => document.getElementById(i), wid = e => !!(e && e.getClientRects().length);
      return { m: W.map(e => e.dataset.miasto), id: W.map(e => e.dataset.id), y: W[0] ? W[0].getBoundingClientRect().top + scrollY : 0, pusto: wid(g('we-0f')), wiec: wid(g('we-wiec')) ? g('we-wiec').textContent : '', inf: wid(g('we-inf')) ? g('we-inf').textContent : '',
        opc: [...g('we-msc').options].map(o => o.textContent), msc: g('we-msc').value, dzien: [...document.querySelectorAll('#we-dni [aria-pressed=true]')].map(e => e.textContent).join(), rodz: [...document.querySelectorAll('#we-f button')].map(e => e.textContent).join('|'), hash: location.hash, poziom: document.documentElement.scrollWidth, ls: localStorage.length + sessionStorage.length }; });
    const N = t => adr + ' ' + t;
    await idz(); let s = await st();
    ok(/^Dziś/.test(s.dzien) && s.m.length === 5, N('na wejściu „Dziś”: 5 kart (drugi lokal sieci pod „także w”)'), s);
    ok(s.opc[1] === 'Białystok i okolice (13)' && s.opc[2] === 'Białystok (9)', N('liczby w polu miasta'), s.opc);
    ok(new Set(s.m.slice(0, 2)).size === 2, N('pierwsze dwie karty z różnych miast'), s.m);
    ok(s.poziom <= 375 && s.y < 480, N('niskie filtry (pierwsza karta < 480 px pod nagłówkiem), bez przewijania w bok'), [s.y, s.poziom]);
    await p.selectOption('#we-msc', 'bialystok'); s = await st();
    ok(s.m.length === 9 && s.m.every(m => m === 'Białystok') && s.dzien === 'Wszystkie dni' && s.hash === '#miasto=bialystok', N('miasto: tyle kart, ile w polu wyboru, adres z #miasto'), s);
    ok(/Wszystkie \(9\)/.test(s.rodz) && /Promocje \(3\)/.test(s.rodz), N('liczby rodzajów po wyborze miasta'), s.rodz);
    await p.click('#we-dni button:nth-child(2)'); s = await st();
    ok(s.m.length === 3 && s.opc[1] === 'Białystok i okolice (4)', N('miasto + dzień: karty i liczby w polu miasta'), s);
    await p.click('#we-f [data-f=taniej]'); s = await st(); ok(s.m.length === 3, N('miasto + dzień + rodzaj'), s.m);
    await p.selectOption('#we-msc', 'augustow'); s = await st(); ok(s.m.length === 0 && s.pusto, N('pusty wynik = komunikat'), s);
    await p.click('#we-wsz'); s = await st();
    ok(!s.pusto && s.m.length === 12 && s.msc === '' && s.hash === '' && s.wiec === 'Pokaż więcej (11)', N('„Pokaż wszystkie” → 12 kart + „Pokaż więcej (11)”'), s);
    ok(s.m.slice(4).every((m, i) => m !== s.m[i + 3]), N('kolejność: w „Stałych miejscach” dwie karty z rzędu nigdy z jednego miasta'), s.m);
    await p.click('#we-wiec button'); s = await st(); ok(s.m.length === 23 && !s.wiec, N('„Pokaż więcej” → reszta'), s.m.length);
    await idz('#miasto=bialystok-okolice'); s = await st();
    ok(s.m.length === 12 && s.wiec === 'Pokaż więcej (1)' && s.m.every(m => ['Białystok', 'Wasilków', 'Choroszcz', 'Supraśl'].includes(m)), N('link okolice: miasto i gminy podmiejskie, wszystkie dni'), s);
    await idz('#miasto=suprasl'); s = await st(); ok(s.m.join() === 'Supraśl', N('link: gmina bez oferty dziś i tak ją pokazuje'), s.m);
    await idz('#miasto=' + encodeURIComponent('Łomża')); s = await st();
    ok(s.m.length === 4 && s.id.includes(L[14].id) && s.msc === 'lomza', N('link z polską nazwą; pod Łomżą jest też lokal sieci z „także w”'), s);
    for (const zly of ['#miasto=krakow', '#miasto=%E0%A4%A', '#miasto=']) { await idz(zly); s = await st(); ok(s.m.length === 12 && s.msc === '' && /całe województwo/.test(s.inf), N('błędne miasto ' + zly + ' = wszystkie oferty'), s); }
    await idz('#miasto=suwalki'); await p.click('[data-pokaz]'); s = await st(); ok(s.id.includes(L[14].id) && s.msc === '', N('„także w: Łomża” pokazuje kartę mimo wybranego miasta'), s);
    await idz('#w-' + L[23].id); s = await st(); ok(s.id.includes(L[23].id), N('link z obrazka #w-… pokazuje kartę spoza dzisiejszego dnia i pierwszych 12'), s.id);
    const wK = p.locator('#w-' + L[23].id); await wK.locator('.we-obr').click();
    ok((await p.evaluate(() => UD.join())) === L[23].id, N('„Udostępnij” działa na karcie po filtrach'));
    ok(/\/przypomnij\/.+\.ics$/.test(await wK.locator('.we-ics').getAttribute('href')), N('„Ustaw przypomnienie” ma plik .ics'));
    await p.evaluate(() => { location.hash = '#miasto=hajnowka'; }); await p.waitForTimeout(80); s = await st(); ok(s.m.join() === 'Hajnówka,Hajnówka', N('zmiana adresu po # na otwartej stronie'), s.m);
    ok(s.ls === 0, N('wybór miasta nie zapisuje się w przeglądarce'), s.ls);
    await p.close();
  }
  await b.close();
  console.log(`test_filtry: ${ile} sprawdzeń, błędów ${bl.length}`);
  process.exit(bl.length ? 1 : 0);
})();
