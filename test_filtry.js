#!/usr/bin/env node
// Ile Naprawdę – N388 (decyzja właściciela 22.12.2026): filtry „Na weekend”, wydań specjalnych, „Na ferie” i „W tygodniu” przy 20–40 kartach.
//   node test_filtry.js      (Playwright, 375 px; karty PRÓBNE tworzone w pamięci – dat i plików strony nie zmienia; kod 1 = błąd)
// Sprawdza: pole „Miasto lub gmina” (kolejność, liczby, okolice tylko z listy gmin), dni i rodzaj razem z miastem, „także w: …”, link #miasto=…,
// błędne miasto, pusty wynik, „Pokaż więcej”, link #w-<karta> z obrazka, przeplatanie miast, przypomnienie i „Udostępnij”, brak zapisu w przeglądarce.
// N391: kategorie (Wszystkie = Za darmo + Promocje + Niedrogie), „Dla kogo”, link #miasto=…&rodzaj=…&dla=…, „Cała Polska” (karty dociągane z pliku), strona bez ofert
// (zapowiedź liczona na dany dzień i godzinę) i zgodność dane/weekend_wydania.json z fabryką (gdy repo fabryki jest obok).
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

// ---------- N391: kategorie, dla kogo, kolejność, zapowiedź wydania ----------
const n1 = k('Łomża', [2], { rodzaj: 'niedroga', kw: 15, pod: 'za osobę', osz: 10 }), hN = { esc, ikona: () => '', udostepnij: () => '', baza: '' };
ok(/we-zn we-niedroga">Niedrogo</.test(SW.karta(n1, hN)) && !/Taniej o|zamiast/.test(SW.karta(n1, hN)), 'karta „Niedrogo” nie sugeruje oszczędności');
ok(/we-taniej">Promocja −50%</.test(SW.karta(L[0], hN)) && /we-darmo">Za darmo</.test(SW.karta(L[3], hN)), 'znaczki „Promocja −50%” i „Za darmo”');
const dk = (w, z, a, o) => { const x = Object.assign({}, L[3], w); ok(SW.zDziecmi(x) === z && SW.zeZnajomymi(x) === a, 'dla kogo: ' + o, [SW.zDziecmi(x), SW.zeZnajomymi(x)]); };
dk({}, true, true, 'oferta dla wszystkich pasuje do obu'); dk({ war: 'Tylko dla osób 18+.' }, false, true, '18+'); dk({ war: 'Tylko dla osób od 60 lat, weź dokument.' }, false, true, 'tylko seniorzy');
dk({ war: 'Dla dzieci, uczniów, studentów do 25 lat, emerytów i rencistów.' }, true, true, 'ulgowy'); dk({ war: 'Tylko dla osób od 8 do 26 lat.' }, true, true, '8–26 lat'); dk({ war: 'Dzieci od 7 do 18 lat.' }, true, false, 'bilet dziecięcy');
dk({ war: 'Dzieci do 7 lat wchodzą za darmo.' }, true, true, 'dopisek o małych dzieciach'); dk({ dla: 'dzieci' }, true, false, 'dla dzieci'); dk({ dla: 'znajomi' }, false, true, 'dla znajomych'); dk({ t: 'Wykład o mózgu seniora', war: 'Dla każdego, nie tylko seniorów.' }, true, true, 'nie tylko seniorzy');
const wR = SW.uloz(SW.bazowa([n1].concat(L)), SW.grupaK, x => x.miasto, 2); ok(wR[wR.length - 1] === n1 && wR.length === 25, 'kolejność: niedrogie na końcu');
const FP = { terminy: [{ od: '2027-01-18', do: '2027-01-31', pub: '2027-01-14', nazwa: 'Na ferie', woj: ['podlaskie'] }], karty: [] }, WS = [{ od: '2026-12-26', do: '2027-01-06', pub: '2026-12-24', nazwa: 'Na święta i Nowy Rok' }];
const zp = (s, d, g, w) => SW.zapowiedz(SW.planWydan(s, { dzis: w || d, wydania: WS.filter(x => x.do >= (w || d)), ferie: FP }), d, g);
[['podlaskie', '2026-12-22', 16, 'Oferty na święta i Nowy Rok pojawią się w czwartek 24.12 po 10:00.'], ['podlaskie', '2026-12-24', 8, 'Oferty na święta i Nowy Rok pojawią się dziś po 10:00.'], ['podlaskie', '2026-12-24', 14, 'Nowe oferty na święta i Nowy Rok dochodzą codziennie po 10:00.'],
  ['podlaskie', '2026-12-31', 9, 'Nowe oferty na święta i Nowy Rok dochodzą codziennie po 10:00.', '2026-12-22'], ['podlaskie', '2027-01-07', 9, 'Oferty na weekend 9–10 stycznia pojawią się dziś po 10:00.', '2026-12-22'], ['podlaskie', '2027-01-07', 15, 'Oferty na ferie pojawią się w czwartek 14.01 po 10:00.'],
  ['mazowieckie', '2027-01-07', 15, 'Oferty na weekend 16–17 stycznia pojawią się w czwartek 14.01 po 10:00.'], ['podlaskie', '2027-01-25', 9, 'Nowe oferty na ferie dochodzą codziennie po 10:00.'], ['', '2027-01-20', 9, 'Oferty na weekend 23–24 stycznia pojawią się w czwartek 21.01 po 10:00.'],
  ['podlaskie', '2027-06-01', 9, 'Nowe oferty na weekend pojawiają się w czwartki po 10:00.', '2026-12-22']].forEach(([s, d, g, t, w]) => ok(zp(s, d, g, w) === t, `zapowiedź ${s || 'Cała Polska'} ${d} ${g}:00${w ? ' (strona zbudowana ' + w + ')' : ''}`, zp(s, d, g, w)));
{
  const D0 = { weekend: null, karty: [], stale: {}, ferie: FP, wydania: WS, dzis: '2026-12-22' }, h0 = Object.assign({ okruszki: '', tyg: s => s ? 24 : 438 }, hN), t = SW.stronaWoj('podlaskie', D0, h0), p = SW.stronaWybor(D0, h0);
  ok(/w czwartek 24\.12 po 10:00/.test(t) && /href="\/w-tygodniu\/podlaskie\/">W tygodniu w podlaskim: 24 oferty →/.test(t) && !/id="we-f"/.test(t), 'strona bez ofert: data wydania i link do W tygodniu z liczbą');
  ok(/w czwartek 24\.12 po 10:00/.test(p) && /W tygodniu w całej Polsce: 438 ofert →/.test(p), 'Cała Polska bez ofert: data i link');
  const T0 = { okres: null, karty: [], przerwa: null, ferie: FP, dzis: '2026-12-22' };
  ok(/Nowe oferty codziennie po 10:00/.test(ST.stronaWoj('podlaskie', T0, Object.assign({}, h0, { wk: { D: D0, ile: () => 0 } }))) && /Na weekend w podlaskim: 3 oferty →/.test(ST.stronaWoj('podlaskie', T0, Object.assign({}, h0, { wk: { D: D0, ile: () => 3 } }))), 'W tygodniu bez ofert: codziennie po 10:00 i link do Na weekend');
  ['strony_weekend.js', 'strony_tydzien.js'].forEach(f => ok(!/przypadkowych/.test(fs.readFileSync(f, 'utf8')), f + ': bez zdania o dwóch dobrych i pięciu przypadkowych'));
  const fw = path.join(__dirname, '..', 'fabryka', 'silnik', 'weekend.py');   // te same wydania co w fabryce
  if (fs.existsSync(fw)) { const src = fs.readFileSync(fw, 'utf8'), b = src.slice(src.indexOf('WYDANIA_SPECJALNE = ['), src.indexOf('FERIE_ZRODLO')), F = [...b.matchAll(/\{"od": "([\d-]+)", "do": "([\d-]+)", "publikacja": "([\d-]+)",(?: "zbieranie": "[\d-]+",)? "nazwa": "([^"]+)"[^}]*\}/g)].filter(m => !/"woj"/.test(m[0])).map(m => m.slice(1, 5).join('|'));
    const J = JSON.parse(fs.readFileSync('dane/weekend_wydania.json', 'utf8')).wydania.map(x => [x.od, x.do, x.pub, x.nazwa].join('|')); ok(F.length && F.join() === J.join(), 'dane/weekend_wydania.json = WYDANIA_SPECJALNE fabryki', { F, J }); }
}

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
        opc: [...g('we-msc').options].map(o => o.textContent), msc: g('we-msc').value, dzien: [...document.querySelectorAll('#we-dni [aria-pressed=true]')].map(e => e.textContent).join(), rodz: [...document.querySelectorAll('#we-f button')].map(e => e.textContent).join('|'), suma: [...document.querySelectorAll('#we-f i')].map(e => +e.textContent.slice(1, -1)), dla: g('we-dla') ? [...g('we-dla').options].map(o => o.textContent).join('|') : '', r: W.map(e => e.dataset.rodzaj), zap: g('we-zap') && !g('we-zap').hidden ? g('we-zap').textContent : '', hash: location.hash, poziom: document.documentElement.scrollWidth, ls: localStorage.length + sessionStorage.length }; });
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
    ok(s.m.slice(4).every((m, i) => m !== s.m[i + 3]), N('kolejność: dwie karty z rzędu nigdy z jednego miasta'), s.m);
    ok(s.suma[0] === 23 && s.suma[1] + s.suma[2] + s.suma[3] === 23, N('suma trzech kategorii = Wszystkie'), s.suma);
    await p.click('#we-wiec button'); s = await st(); ok(s.m.length === 23 && !s.wiec, N('„Pokaż więcej” → reszta'), s.m.length);
    await p.click('#we-f [data-f=taniej]'); await p.selectOption('#we-dla', 'dzieci'); s = await st();
    ok(s.pusto && s.hash === '#rodzaj=promocje&dla=dzieci', N('kategoria i „Dla kogo” łączą się i są w adresie'), s);
    await p.click('#we-f [data-f=darmo]'); s = await st(); ok(s.r.every(x => x === 'darmo') && /Wszystkie \(19\)\|Za darmo \(19\)\|Promocje \(0\)/.test(s.rodz), N('Za darmo + Z dziećmi: także oferty dla wszystkich'), s);
    await idz('#miasto=bialystok&rodzaj=darmo'); s = await st(); ok(s.m.length === 6 && s.msc === 'bialystok' && s.r.every(x => x === 'darmo') && /Wszystkie \(9\)/.test(s.rodz), N('link #miasto=bialystok&rodzaj=darmo'), s);
    await idz('#rodzaj=promocje&miasto=bialystok&dla=znajomi'); s = await st(); ok(s.m.length === 3 && s.r.every(x => x === 'taniej'), N('link: miasto + rodzaj + dla'), s);
    await idz('#rodzaj=bzdura'); s = await st(); ok(s.suma[0] > 0 && !s.pusto, N('nieznany rodzaj w linku = wszystkie'), s);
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
  // ---------- N391: „Cała Polska” ----------
  const miasta = { podlaskie: 'Białystok', mazowieckie: 'Warszawa', malopolskie: 'Kraków', slaskie: 'Katowice', pomorskie: 'Gdańsk', lodzkie: 'Łódź', lubelskie: 'Lublin', opolskie: 'Opole', wielkopolskie: 'Poznań', dolnoslaskie: 'Wrocław' };
  const PLK = [];
  Object.entries(miasta).forEach(([w, m]) => { PLK.push(k(m, [0, 2], Object.assign({}, T, { woj: w, siec: w === 'opolskie' || w === 'lubelskie' ? 'siec-pl' : undefined })), k(m, [0], { woj: w }), k(m, [2], { woj: w, rodzaj: 'niedroga', kw: 15, pod: 'za osobę' }), k(m === 'Białystok' ? 'Supraśl' : m, [2], { woj: w, dla: 'dzieci', dzieci: true })); });
  PLK.forEach(x => { if (!x.siec) delete x.siec; });
  const tyg = PLK.map(x => Object.assign({}, x, { tyg: [1, 2, 3, 4, 5] })), Dt = { okres: { od: dz, do: plus(9) }, karty: tyg, przerwa: null, ferie, dzis: dz }, Dw = { weekend: { sob: dz, nd: plus(9), swieta: true, nazwa: 'Na święta i Nowy Rok' }, wydanie: dz, karty: PLK, stale: {}, ferie, dzis: dz };
  const Pt = ST.polskaDane(Dt, h), Pw = SW.polskaDane(Dw, h), pl = (tresc, P, u) => strona(tresc, Object.fromEntries(P.pierwsze.map(x => [x.id, P.plik[x.id][1]]))).replace('window.UD=[]', () => 'window.ILE_KARTY=' + SW.wSkrypt(Object.assign({ u }, P.skrot)) + ';window.UD=[]');
  const C = { '/w-tygodniu/': pl(ST.stronaWybor(Dt, Object.assign({ pl: Pt }, h)), Pt, '/w-tygodniu/karty.json'), '/weekend/': pl(SW.stronaWybor(Dw, Object.assign({ pl: Pw }, h)), Pw, '/weekend/karty.json') };
  const J = { '/w-tygodniu/karty.json': Pt.plik, '/weekend/karty.json': Pw.plik }; let pobr = 0, awaria = false;
  const c2 = await b.newContext({ viewport: { width: 375, height: 667 }, isMobile: true, hasTouch: true });
  await c2.route('**/*', r => { const u = new URL(r.request().url()).pathname; if (J[u]) { pobr++; return awaria ? r.abort() : r.fulfill({ contentType: 'application/json', body: JSON.stringify(J[u]) }); }
    return r.fulfill({ contentType: 'text/html; charset=utf-8', body: C[u] || S[u] || '<!doctype html><title>x</title>' }); });
  for (const adr of Object.keys(C)) {
    const N = t => 'Cała Polska ' + adr + ' ' + t, p = await c2.newPage(); p.on('pageerror', e => ok(false, N('błąd JS ' + e.message)));
    const st = async () => { await p.waitForFunction(() => !document.querySelector('.we-lad')); return p.evaluate(() => { const W = [...document.querySelectorAll('.we-k')].filter(e => e.getClientRects().length), g = i => document.getElementById(i), wid = e => !!(e && e.getClientRects().length);
      return { id: W.map(e => e.dataset.id), m: W.map(e => e.dataset.miasto), gdzie: W.map(e => e.querySelector('.we-g').textContent), r: W.map(e => e.dataset.rodzaj), suma: [...document.querySelectorAll('#we-f i')].map(e => +e.textContent.slice(1, -1)), woj: g('we-woj').options[0].textContent, wybr: g('we-woj').value, inf: wid(g('we-inf')) ? g('we-inf').textContent : '', wiec: wid(g('we-wiec')) ? g('we-wiec').textContent : '', zap: wid(g('we-zap')) ? g('we-zap').textContent : '',
        opc: [...g('we-msc').options].map(o => o.textContent), hash: location.hash, ls: localStorage.getItem('ile_weekend_woj_v1'), sw: document.documentElement.scrollWidth, y: W[0] ? W[0].getBoundingClientRect().top + scrollY : 0 }; }); };
    pobr = 0; await p.goto('https://proba.test' + adr); let s = await st();
    ok((C[adr].match(/<li class="we-k"/g) || []).length === 12 && s.id.length === 12 && pobr === 0, N('12 kart w HTML, nic nie dociąga na wejściu'), [s.id.length, pobr]);
    ok(s.woj === 'Cała Polska (39)' && s.wybr === 'polska' && s.suma[0] === 19 && s.suma[1] + s.suma[2] + s.suma[3] === 19 && !s.zap, N('pierwsza pozycja z liczbą (sieć raz), suma kategorii'), s);
    ok(new Set(s.m.slice(0, 9)).size === 9 && /, (podlaskie|mazowieckie|malopolskie|małopolskie|śląskie|pomorskie|łódzkie|lubelskie|opolskie|wielkopolskie|dolnośląskie) · /.test(s.gdzie[0]), N('karty z różnych województw, na karcie miasto i województwo'), s.gdzie);
    ok(s.sw <= 375 && s.y < 700, N('N398: mapa u góry, pierwsza karta < 700 px, bez przewijania w bok'), [s.y, s.sw]);
    ok(s.opc.includes('Białystok (3)') && !s.opc.some(o => /Supraśl/.test(o)), N('tylko większe miasta'), s.opc);
    await p.click('#we-wiec button'); s = await st(); ok(s.id.length === 19 && pobr === 1 && !s.wiec, N('„Pokaż więcej” dociąga resztę jednym plikiem'), [s.id.length, pobr]);
    await p.click('#we-dni button'); await p.click('#we-f [data-f=niedroga]'); s = await st(); ok(s.id.length === 10 && s.r.every(x => x === 'niedroga') && s.suma[0] === 39 && pobr === 1, N('wszystkie dni + Niedrogie'), s.suma);
    await p.selectOption('#we-dla', 'znajomi'); s = await st(); ok(s.suma[0] === 29 && s.hash === '#rodzaj=niedrogie&dla=znajomi', N('+ Ze znajomymi'), s);
    await p.click('#we-f [data-f=darmo]'); await p.selectOption('#we-dla', 'dzieci'); s = await st(); const nw = s.id.find(i => !Pt.pierwsze.concat(Pw.pierwsze).some(x => x.id === i));
    await p.click('#w-' + nw + ' .we-obr'); ok((await p.evaluate(() => UD.join())) === nw, N('„Udostępnij” działa na dociągniętej karcie'), nw);
    await p.goto('about:blank'); await p.goto('https://proba.test' + adr + '#miasto=bialystok&rodzaj=darmo'); s = await st(); ok(s.id.length === 1 && s.m[0] === 'Białystok', N('link miasto + rodzaj'), s);
    await p.goto('about:blank'); await p.goto('https://proba.test' + adr + '#miasto=suprasl'); s = await st(); ok(s.id.length === 12 && /Wybierz województwo/.test(s.inf), N('link z małą miejscowością'), s.inf);
    awaria = true; await p.goto('about:blank'); await p.goto('https://proba.test' + adr); await p.click('#we-wiec button'); s = await st(); ok(s.id.length === 12 && /Nie udało się wczytać/.test(s.inf) && s.wiec === 'Spróbuj jeszcze raz', N('brak internetu: komunikat i przycisk'), s);
    awaria = false; await p.click('#we-wiec button'); s = await st(); ok(s.id.length === 19 && !s.inf, N('ponowienie po błędzie'), [s.id.length, s.inf]);
    await p.click('#we-f [data-f=darmo]'); await p.selectOption('#we-woj', 'podlaskie'); await p.waitForURL('**' + adr + 'podlaskie/#rodzaj=darmo'); ok(await p.evaluate(() => localStorage.getItem('ile_weekend_woj_v1')) === 'podlaskie', N('wybór województwa zapamiętany, kategoria przechodzi'));
    await p.goto('https://proba.test' + adr); s = await st(); ok(/^Twoje województwo: podlaskie/.test(s.zap), N('link do zapamiętanego województwa'), s.zap);
    await p.goto('https://proba.test' + adr + 'podlaskie/'); await p.click('.mp-z summary'); await p.selectOption('#we-woj', 'polska'); await p.waitForURL('https://proba.test' + adr); s = await st(); ok(s.ls === 'polska' && !s.zap, N('„Cała Polska” też się zapamiętuje'), s);
    await p.evaluate(() => localStorage.clear()); await p.close();
  }
  await b.close();
  console.log(`test_filtry: ${ile} sprawdzeń, błędów ${bl.length}`);
  process.exit(bl.length ? 1 : 0);
})();
