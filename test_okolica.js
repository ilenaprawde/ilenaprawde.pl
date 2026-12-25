#!/usr/bin/env node
// Ile Naprawdę – N399 (decyzja właściciela 23.12.2026): „W okolicy” – jedna lista wyjść na dowolny dzień (strony_okolica.js). Uruchom po `node zbuduj.js`:
//   node test_okolica.js [--duzo]     (kod 1 = błąd; część w przeglądarce wymaga Playwright; --duzo = pomiar szybkości na 1500 kartach)
// Karty PRÓBNE w pamięci (plików strony nie zmienia): łączenie kart, dni i godziny, kolejność, przyciski dni, liczby = lista = mapa = województwo, adresy po „#”,
// stare adresy (/w-tygodniu/, #miasto=…-okolice, &rodzaj=, &dla=, #w-<dawne id>, ?z=), przypomnienie na wybrany dzień, puste województwo, wydanie świąteczne, ferie,
// 320 i 375 px, klawiatura, brak zapisu dni. Potem zbudowana strona: przełącznik wyłączony = próba noindex bez linków; włączony = adresy kanoniczne i kopie.
'use strict';
const fs = require('fs'), path = require('path'), http = require('http');
const SW = require('./strony_weekend.js'), SO = require('./strony_okolica.js');
const DUZO = process.argv.includes('--duzo'), OKOL = SW.OKOL(), bl = []; let ile = 0;
const ok = (w, o, x) => { ile++; if (!w) { bl.push(o); console.log('BŁĄD ' + o + (x === undefined ? '' : ' → ' + JSON.stringify(x).slice(0, 700))); } };
const esc = t => String(t == null ? '' : t).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const plus = (d, n) => { const x = new Date(d + 'T12:00:00Z'); x.setUTCDate(x.getUTCDate() + n); return x.toISOString().slice(0, 10); }, dt = d => new Date(d + 'T12:00:00Z').getUTCDay();
let nr = 0;
const k = (miasto, dni, o) => { const woj = (o && o.woj) || 'podlaskie'; return Object.assign({ id: 'proba-karta-' + (++nr), woj, wojN: SW.wojNazwa(woj), miasto, t: 'Próba ' + nr, org: 'Org ' + nr, url: 'https://przyklad.pl/' + nr, kat: 'muzeum', rodzaj: 'darmo', kw: 0, pod: 'wstęp wolny', dni: dni.map(d => typeof d === 'string' ? { d, od: '10:00', do: '12:00' } : d), opis: 'Opis.', zrd: '2027-01-04', stala: false, sek: 1, dla: 'wszyscy', dzieci: false, war: '', rez: '', co: 0, cr: null }, o); };
const ferie0 = { terminy: [], karty: [], zrodlo: null };
const zbior = (dzis, W, T, o) => SO.dane(Object.assign({ dzis, weekend: W.length ? { sob: dzis, nd: plus(dzis, 9) } : null, karty: W, ferie: ferie0, wydania: [], staleW: {}, wydanie: dzis }, o), { karty: T, wydanie: dzis });

// ---------- 1. łączenie: to samo miejsce, ta sama cena = jedna karta ze wszystkimi dniami ----------
{
  const wt = '2027-01-05', czw = '2027-01-07', sob = '2027-01-09', nd = '2027-01-10', w = k('Białystok', [{ d: sob, od: '10:00', do: '18:00' }], { id: 'muzeum-x', t: 'Muzeum X – 12 zł', org: 'Muzeum X', rodzaj: 'niedroga', kw: 12, pod: 'za osobę', co: 12, war: 'Ostatnie wejście o 17:00.' });
  const t = Object.assign({}, w, { id: 'muzeum-x-tydzien', dni: [{ d: wt, od: '16:00', do: '20:00' }, { d: czw, od: '16:00', do: '20:00' }], tyg: [2, 4], zrd: '2027-01-02' });
  let D = zbior(wt, [w], [t]).karty;
  ok(D.length === 1 && D[0].dni.map(d => d.d).join() === [wt, czw, sob].join() && D[0].al.join() === 'muzeum-x-tydzien' && D[0].tyg.join() === '2,4', 'łączenie: weekend + „co tydzień” = jedna karta', D);
  ok(D[0].zrd === '2027-01-02', 'łączenie: data sprawdzenia starsza z dwóch', D[0].zrd);
  ok(SO.kiedyO(D[0].dni.map(d => d.d), D[0].dni.map(d => d.g), '24', null) === 'Wtorek 5.01, 16:00–20:00 · co tydzień: wt. i czw. · także sob. 9.01, 10:00–18:00', 'opis dni: wt., czw. i sob. z godzinami');
  const inna = (zm, o) => { const x = zbior(wt, [w], [Object.assign({}, t, zm)]).karty; ok(x.length === 2 && new Set(x.map(y => y.id)).size === 2, 'osobne karty: ' + o, x.map(y => [y.id, y.kw])); };
  inna({ kw: 15, co: 15 }, 'inna cena'); inna({ cr: 40, pod: 'rodzina 2+2' }, 'inna cena rodzinna');
  { const x = zbior(wt, [Object.assign({}, w, { cr: 40, pod: 'za osobę · rodzina 2+2: 40 zł' })], [t]).karty; ok(x.length === 1 && x[0].cr === null && x[0].pod === 'za osobę', 'cena rodziny tylko w jednym źródle: jedna karta z tym, co wspólne', x.map(y => y.pod)); }
  { const x = zbior(wt, [w], [Object.assign({}, t, { siec: 'mk' })]).karty; ok(x.length === 1 && x[0].siec === 'mk', 'sieć wpisana tylko w jednym pliku = ta sama karta'); } inna({ id: 'muzeum-x', kw: 9, co: 9 }, 'to samo id, inna cena → id bez powtórki');
  inna({ id: 'muzeum-y', t: 'Wieża X – 12 zł' }, 'ten sam adres i cena, inne miejsce (nie zgadujemy)'); inna({ id: 'inny', miasto: 'Łomża' }, 'inne miasto'); inna({ id: 'inny', org: 'Inny organizator' }, 'inny organizator');
  ok(zbior(wt, [w], [Object.assign({}, t, { id: 'cos-innego', url: 'https://przyklad.pl/inna-podstrona' })]).karty.length === 1, 'ta sama nazwa, miasto, organizator i cena – inna podstrona = jedna karta');
  // różne warunki przy tej samej cenie: jedna karta, warunki osobno z dniami
  const h = { esc, ikona: () => '', udostepnij: () => '', baza: '', sc: '/weekend/', okruszki: '', ics: x => x.id }, D2 = zbior(wt, [w], [Object.assign({}, t, { war: 'We wtorki tylko parter.' })]), x2 = D2.karty;
  ok(x2.length === 1 && /<b>Warunki w weekend:<\/b> Ostatnie wejście o 17:00\./.test(SO.stronaWoj('podlaskie', D2, h)) && /<b>Warunki od poniedziałku do piątku:<\/b> We wtorki tylko parter\./.test(SO.stronaWoj('podlaskie', D2, h)), 'różne warunki: jedna karta, warunki z dniami', x2.map(y => y.cz));
  const D3 = zbior(wt, [Object.assign({}, w, { dni: [{ d: wt }, { d: '2027-01-06' }].map(d => Object.assign({ od: '10:00', do: '12:00' }, d)) })], [Object.assign({}, t, { war: 'Inne.', dni: [{ d: czw, od: '16:00', do: '20:00' }] })]);
  ok(/Warunki do 6\.01:/.test(SO.stronaWoj('podlaskie', D3, h)) && /Warunki od 7\.01:/.test(SO.stronaWoj('podlaskie', D3, h)), 'warunki świąteczne do 6.01 i zwykłe od 7.01');
  ok(zbior(wt, [Object.assign({}, w, { dni: [{ d: wt, od: '11:00', do: '13:00' }] })], [t]).karty[0].dni[0].g === '11:00–13:00', 'ten sam dzień w dwóch plikach: godziny z wydania');
  ok(zbior(sob, [w], [t]).karty[0].dni.length === 1, 'minione dni znikają');
  ok(/<li class="we-k"/.test(SO.stronaWoj('podlaskie', D2, h)) && !/undefined|NaN/.test(SO.stronaWoj('podlaskie', D2, h)), 'bez undefined');
}
// ---------- 2. przyciski dni i opisy ----------
{
  const D = ['2026-12-23', '2026-12-24', '2026-12-26', '2026-12-27', '2026-12-28'], n = (d, z) => SO.dniPas(d, z).map(x => x[1]).join('|');
  ok(n(D, '2026-12-23') === 'Wszystkie dni|Dziś 23.12|Jutro 24.12|Sob. 26.12|Nd. 27.12|Pon. 28.12', 'dni w środę', n(D, '2026-12-23'));
  ok(n(D, '2026-12-26').startsWith('Wszystkie dni|Dziś 26.12|Jutro 27.12|') && !/Weekend/.test(n(D, '2026-12-26')), 'dni w sobotę', n(D, '2026-12-26'));
  ok(SO.weekendD(D, '2026-12-27').join() === '2026-12-27' && SO.weekendD(['2026-12-27'], '2026-12-23').join() === '2026-12-27' && !SO.weekendD(['2026-12-28'], '2026-12-27').length, 'weekend: w niedzielę tylko dziś, tylko dni z ofertami');
  ok(SO.zakresyD(['2026-12-27', '2026-12-29', '2026-12-30', '2026-12-31', '2027-01-01']) === '27.12 i 29.12–1.01', 'zakres przez Nowy Rok', SO.zakresyD(['2026-12-27', '2026-12-29', '2026-12-30', '2026-12-31', '2027-01-01']));
  ok(SO.kiedyO(D.slice(2), ['a', 'a', 'b'], '', { '2026-12-28': true }) === 'Poniedziałek 28.12, b · także sob. 26.12, a i nd. 27.12, a', 'opis od wybranego dnia');
  ok(SO.kiedyO(['2026-12-28'], [''], '1', null) === 'Poniedziałek 28.12 · co tydzień' && SO.kiedyO(['2026-12-28'], [''], '12345', null) === 'Poniedziałek 28.12 · co tydzień: pon.–pt.', 'co tydzień');
  ok(SO.zdanieO(1, 1, false) === '1 oferta na najbliższe dni.' && SO.zdanieO(22, 22, false).startsWith('22 oferty') && SO.zdanieO(12, 40, true) === '12 z 40 ofert.', 'odmiana');
}
// ---------- 3. stałe miejsca: tylko świeżo sprawdzone, bez powtórki z listy ----------
{
  const s = (t, zrd, o) => Object.assign({ t, miasto: 'Suwałki', url: 'https://przyklad.pl/s/' + t.length, kw: 10, pod: 'za osobę', zrd }, o), D = zbior('2027-01-20', [], [k('Suwałki', ['2027-01-21'], { t: 'Jest na liście' })], { staleW: { podlaskie: [s('Świeże', '2027-01-02'), s('Za stare', '2026-12-01'), s('Jest na liście', '2027-01-10')] } });
  ok(SO.stale('podlaskie', D).map(x => x.t).join() === 'Świeże' && !SO.stale('opolskie', D).length, 'stałe miejsca: sprawdzone ≤ 35 dni, bez dubla', SO.stale('podlaskie', D));
}
// ---------- 4. ferie części województw i wydanie świąteczne w jednej liście ----------
{
  const T = { od: '2027-01-18', do: '2027-01-31', pub: '2027-01-14', nazwa: 'Na ferie', woj: ['podlaskie'] }, F = [k('Białystok', ['2027-01-19', '2027-01-20']), k('Warszawa', ['2027-02-02'], { woj: 'mazowieckie' })], z = d => zbior(d, [k('Białystok', ['2027-01-16'])], [k('Warszawa', ['2027-01-18'], { woj: 'mazowieckie' })], { ferie: { terminy: [T, { od: '2027-02-01', do: '2027-02-14', pub: '2027-01-28', woj: ['mazowieckie'] }], karty: F, zrodlo: null } });
  ok(z('2027-01-13').karty.length === 2 && z('2027-01-14').karty.length === 3 && z('2027-01-14').karty.filter(x => x.woj === 'podlaskie').length === 2, 'ferie: karty od publikacji, tylko województwo w swojej turze', z('2027-01-14').karty.map(x => x.miasto));
  const h = { esc, ikona: () => '', udostepnij: () => '', baza: '', sc: '/weekend/', okruszki: '', ics: x => x.id };
  const sw = zbior('2026-12-24', [k('Białystok', ['2026-12-26'])], [], { weekend: { sob: '2026-12-26', nd: '2027-01-06', swieta: true, nazwa: 'Na święta i Nowy Rok' } });
  ok(/przed wyjściem sprawdź, czy miejsce jest otwarte/.test(SO.stronaWoj('podlaskie', sw, h)) && !/przed wyjściem sprawdź, czy miejsce jest otwarte/.test(SO.stronaWoj('podlaskie', z('2027-01-14'), h)), 'linijka o świętach tylko w wydaniu świątecznym');
  const p = SO.stronaWoj('opolskie', sw, h); ok(/nie mamy jeszcze ofert w opolskim\. <b>Nowe oferty codziennie po 10:00/.test(p) && !/id="we-dni"|undefined/.test(p), 'puste województwo: uczciwy komunikat, bez filtrów');
  const S = SO.seo('podlaskie', sw, false), S2 = SO.seo('podlaskie', sw, true); ok(/^Co robić w weekend w podlaskim\?/.test(S.t) && /^Za darmo: 1 z 1 ofert/.test(S.d) && S.d.length <= 155 && /^Co taniej w tygodniu w podlaskim\?/.test(S2.t), 'SEO: tytuł i opis', [S, S2]);
}

// ---------- 4b. N400: atrakcje z OKAZJE (dane.js) jako karty listy ----------
const AT = (o) => Object.assign({ rodzaj: 'zakup', zysk: 60, dla: 'Rodziny 2+2.', zr: 'aquapark.przyklad.pl/cennik', zrd: '2027-01-04', kat: 'atrakcje', woj: 'podlaskie', ik: 'swimming', kiedy: 'bez terminu (stały cennik)' }, o);
global.window = global.window || {}; require('./dane.js'); const ILE = Object.assign({}, window.ILE), zA = (...o) => Object.assign({}, ILE, { OKAZJE: o });
{
  const at = (dzis, o, W, F) => SO.dane({ dzis, weekend: null, karty: W || [], ferie: F || ferie0, wydania: [], staleW: {}, wydanie: null }, { karty: [], wydanie: null }, zA(...[].concat(o))).karty, dn = k => k.dni.map(d => d.d);
  const A = AT({ id: 'proba-aqua', t: 'Aqua Próba (Suwałki): rodzina 140 zł', war: 'Cały dzień: 140 zł zamiast 200 zł za 4 bilety.', wtyg: '1234567' }), opis = k => SO.kiedyO(dn(k), k.dni.map(d => d.g), (k.tyg || []).join(''), null), wid = (D, s) => SO.stronaWoj(s, D, { esc, ikona: () => '', udostepnij: () => '', baza: '', sc: '/weekend/', okruszki: '', ics: x => x.id });
  let k = at('2027-01-04', A)[0];
  ok(k.miasto === 'Suwałki' && k.kw === 140 && k.zw === 200 && k.osz === 60 && k.proc === 30 && k.za === 'rodzina' && k.pod === 'rodzina 2+2 zamiast 200 zł', 'atrakcja: miasto z tytułu, cena i zniżka z warunku', k);
  ok(k.dni.length === 13 && !dn(k).includes('2027-01-06') && opis(k) === 'Poniedziałek 4.01 · codziennie', 'atrakcja codziennie: najbliższe dni bez święta', [dn(k), opis(k)]);
  ok(at('2026-12-24', A)[0].dni[0].d === '2026-12-27' && !dn(at('2026-12-24', A)[0]).some(d => /12-(24|25|26|31)|01-(01|06)$/.test(d)), 'atrakcja: nie obiecujemy Wigilii, świąt, sylwestra i Nowego Roku');
  k = at('2027-01-04', AT({ id: 'proba-pnpt', t: 'Termy (Suwałki): 140 zł', war: 'Od poniedziałku do piątku: 140 zł zamiast 200 zł.' }))[0]; ok(dn(k).every(d => dt(d) % 6) && opis(k) === 'Poniedziałek 4.01 · co tydzień: pon.–pt.', 'atrakcja pon.–pt.: tylko dni powszednie', opis(k));
  const sr = AT({ id: 'proba-sroda', t: 'Park (Suwałki): środa', war: 'W środę 2 godziny za 38 zł zamiast 64 zł za osobę – poza świętami, feriami i dniami wolnymi od szkoły.', zysk: 26, dla: 'Każdy od 2 lat.', tydz: 3, kiedy: 'co środę, bez terminu' });
  ok(dn(at('2026-12-24', sr)[0]).join() === '2027-01-13' && dn(at('2027-01-14', sr, [], { terminy: [{ od: '2027-01-18', do: '2027-01-31', pub: '2027-01-14', woj: ['podlaskie'] }], karty: [] })[0]).join() === '2027-02-03', 'środa poza feriami i dniami wolnymi: najbliższa możliwa środa', dn(at('2026-12-24', sr)[0]));
  k = at('2027-01-04', AT({ id: 'proba-14', t: 'Park wodny (Suwałki): 30 zł taniej', war: 'Bilet kupiony online min. 14 dni przed wizytą: 30 zł taniej (pn–pt: 140 zł zamiast 200 zł).' }))[0];
  ok(!k.dni.length && k.bezD.wyp === 14 && k.kw === null && /60/.test(k.kwT) && SO.kiedyB(14, 0, '', '2027-01-04') === 'Wizyta od 18.01, jeśli kupisz dziś', 'zakup z wyprzedzeniem: bez dnia, „nie na dziś”, bez ceny zależnej od dnia', k);
  const sez = AT({ id: 'proba-sezon', t: 'Wesołe miasteczko (Suwałki): bilet lato 2027', war: 'Bilet na cały sezon letni 2027: 159 zł zamiast 219 zł.', zysk: 240, do: '2027-01-10' }); k = at('2027-01-04', sez)[0];
  ok(!k.dni.length && k.bezD.rok === 2027 && SO.kiedyB(0, 2027, '2027-01-10', '2027-01-04') === 'Kup do 10.01, wizyty dopiero w sezonie 2027' && !at('2027-01-11', sez).length, 'bilet na sezon: „dopiero w sezonie”, po terminie znika', k);
  ok(!at('2027-01-04', AT({ id: 'proba-nie-wiem', t: 'Zoo (Suwałki): 140 zł', war: '140 zł zamiast 200 zł.' }))[0].dni.length && SO.kiedyB(0, 0, '', '2027-01-04') === 'W dniu, który wybierzesz', 'niejasne dni: nie zgadujemy');
  ok(dn(at('2026-12-27', Object.assign({}, A, { id: 'proba-rok', kiedy: 'cennik na 2026 r., bez terminu promocji', zrd: '2026-12-27' }))[0]).pop() === '2026-12-30', 'cennik tylko na 2026 r.: bez dni w nowym roku');
  // dubel z „W okolicy”: jedna karta z godzinami, dawny adres atrakcji działa; inna cena = osobno; „❌ Usuń” zdejmuje też dubel
  const kt = (kw, o) => k0('Suwałki', ['2027-01-05'], Object.assign({ id: 'aqua-proba-tydzien', t: 'Aqua Próba – rodzina taniej', org: 'MOSiR', url: 'https://aquapark.przyklad.pl/promocje', rodzaj: 'taniej', kw, zw: 200, co: kw }, o)), k0 = (...a) => { const m = SW.wojNazwa('podlaskie'); return Object.assign({ woj: 'podlaskie', wojN: m, miasto: a[0], kat: 'basen', pod: '', dni: a[1].map(d => ({ d, od: '10:00', do: '12:00' })), opis: 'Opis.', zrd: '2027-01-04', stala: false, sek: 1, dla: 'wszyscy', dzieci: false, war: '', rez: '', cr: null }, a[2]); };
  k = at('2027-01-04', A, [kt(140)]); ok(k.length === 1 && k[0].al.join() === 'proba-aqua' && k[0].dni.length === 1 && k[0].dni[0].g === '10:00–12:00', 'atrakcja i ta sama oferta w „W okolicy” = jedna karta', k);
  ok(at('2027-01-04', A, [kt(120)]).length === 2 && at('2027-01-04', A, [kt(140, { url: 'https://inna.pl/' })]).length === 2 && at('2027-01-04', A, [kt(140, { t: 'Lodowisko – rodzina taniej' })]).length === 2, 'inna cena, inna strona albo inne miejsce = osobne karty');
  ok(!at('2027-01-04', Object.assign({}, A, { stan: 'usunieta_przez_pawla' }), [kt(140)]).length && at('2027-01-04', Object.assign({}, A, { stan: 'wygasla' }), [kt(140)]).length === 1, '„❌ Usuń” na atrakcji zdejmuje też dubel, wygaśnięcie – nie');
  const D = SO.dane({ dzis: '2027-01-04', weekend: null, karty: [], ferie: ferie0, wydania: [], staleW: {} }, { karty: [] }, zA(A, sez)), h = wid(D, 'podlaskie');
  ok(/Nie na dziś:<\/b> kupujesz teraz, a wchodzisz w sezonie 2027/.test(h) && /<b>240 zł<\/b><span>taniej niż zwykle · rodzina 2\+2/.test(h.replace(/\u00a0/g, ' ')) && /Do kiedy:<\/b> 10\.01\.2027/.test(h) && /<b>Taniej o:<\/b> 60 zł na rodzinę 2\+2/.test(h.replace(/\u00a0/g, ' ')) && /Godziny i ewentualne zamknięcia/.test(h) && !/undefined|NaN|null/.test(h) && /podlaskie \(2\)/.test(h), 'karta atrakcji: kwoty, termin, „nie na dziś”, godziny u organizatora, liczba województwa');
  // prawdziwe atrakcje z dane.js: każda ma województwo i miasto, jest dokładnie na jednej karcie, reguła miejsca linku
  const SA = require('./strony_atrakcje.js'), dz = new Intl.DateTimeFormat('sv-SE', { timeZone: 'Europe/Warsaw' }).format(new Date()), R = SO.dane(SW.wczytaj(fs, dz), require('./strony_tydzien.js').wczytaj(fs, dz), ILE).karty, akt = SA.aktywne(ILE, dz);
  akt.forEach(o => { const x = R.filter(y => y.id === o.id || y.al.includes(o.id)); ok(x.length === 1 && x[0].miasto && x[0].wojN === o.woj, `atrakcja ${o.id}: jedna karta z miastem i województwem`, x.map(y => y.id)); ok(SA.miejsce(o, true).sc === `/weekend/${x[0].woj}/` && SA.miejsce(o, false).sc === '/okazje/', `atrakcja ${o.id}: adres`); });
  ok(new Set(R.map(y => y.id)).size === R.length, 'id kart bez powtórek');
}

// ---------- 5. przeglądarka ----------
(async () => {
  let chromium; try { ({ chromium } = require('playwright')); } catch (e) { console.log('test_okolica: brak modułu playwright – część w przeglądarce pominięta'); process.exit(bl.length ? 1 : 0); }
  const dz = new Intl.DateTimeFormat('sv-SE', { timeZone: 'Europe/Warsaw' }).format(new Date()), dni = [...Array(12)].map((_, i) => plus(dz, i)), wk = SO.weekendD(dni, dz), pw = SO.tydzienD(dni), P = { rodzaj: 'taniej', kw: 20, zw: 40, proc: 50, sek: 0, dla: 'znajomi', pod: 'za godzinę', co: 20 };
  const tylkoPw = pw.filter(d => d !== dz && d !== plus(dz, 1)).slice(0, 3);
  // podlaskie: sieć w dwóch miastach, karta połączona (weekend + tydzień), gminy podmiejskie; opolskie: 1 karta; mazowieckie: 14; lubuskie puste
  const W = [k('Białystok', wk, { id: 'zoo-bialystok', t: 'Zoo Białystok – wstęp wolny', org: 'Zoo' }), k('Wasilków', wk), k('Choroszcz', [wk[0]], P), k('Suwałki', wk, Object.assign({ siec: 'proba-siec' }, P)), k('Opole', wk, { woj: 'opolskie' })];
  const T = [k('Białystok', tylkoPw, { id: 'zoo-bialystok-tydzien', t: 'Zoo Białystok – wstęp wolny', org: 'Zoo', tyg: [1, 2, 3, 4, 5] }), k('Łomża', pw.slice(0, 4), Object.assign({ siec: 'proba-siec', tyg: [1, 2, 3, 4, 5] }, P)), k('Augustów', [dz], { dla: 'dzieci', dzieci: true }), k('Białystok', tylkoPw, { rodzaj: 'niedroga', kw: 15, co: 15, pod: 'za osobę' })];
  for (let i = 0; i < 14; i++) T.push(k(i % 3 ? 'Warszawa' : 'Radom', i % 2 ? pw.slice(0, 5) : [pw[i % pw.length]], Object.assign({ woj: 'mazowieckie' }, i % 4 ? {} : P)));
  if (DUZO) for (let i = 0; i < 1500; i++) { const w = SW.WOJ[i % 16][1], m = SW.miastaWoj(w).m; T.push(k(m[(i >> 4) % m.length], [0, 1, 2].map(j => dni[(i + j * 3) % 12]).sort(), Object.assign({ woj: w, opis: 'Dłuższy opis miejsca, który ma mniej więcej tyle słów co prawdziwe karty na stronie.', war: 'Obowiązkowe wypożyczenie obuwia 4 zł za parę; tylko klienci indywidualni; promocje się nie łączą.' }, i % 3 ? {} : P))); }
  const D = zbior(dz, W, T), css = ['proba.css', 'okolica.css'].map(f => fs.readFileSync(path.join(__dirname, f), 'utf8')).join('\n');
  const h = { esc, ikona: () => '', udostepnij: (a, b) => `<button type="button" ${a}>Udostępnij</button><button type="button" ${b}>Zapisz</button>`, baza: '', okruszki: '', sc: '/weekend/', ics: x => `/weekend/przypomnij/${x.id}.ics` }, PLD = SO.polska(D, h), PL = {};
  const html = (s, tydz, we) => { const L = D.karty.filter(x => x.woj === s), hs = Object.assign({}, h, { tydz, pl: PLD }), op = { sc: '/weekend/', u: '/weekend/', v: '1', st: tydz ? 'tydzien' : '', we: we ? 1 : 0, sk: '/weekend/skrot.json' };
    return `<!doctype html><html lang="pl"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><style>${css}</style></head><body class="dz-abonamenty rkpage okpage wepage olpage" data-baza=""><main class="col nad">${s ? SO.stronaWoj(s, D, hs) : SO.stronaPolska(D, hs)}</main>
<script>window.UD=[];window.ILE_OBRAZ={zWeekendu:function(d){return d},wyslij:function(o){UD.push(o)},zapisz:function(){}};window.ILE_OKOL=${SO.wSkrypt(op)};window.ILE_WEEKEND=${SO.wSkrypt(s ? SO.obrazek(L) : PLD.ob)};${s ? '' : `window.ILE_KARTY=${SO.wSkrypt(PLD.pelny)};`}${SO.JS}</script></body></html>`; };
  ['', ...SW.WOJ.map(w => w[1])].forEach(s => { PL['/weekend/' + (s ? s + '/' : '')] = html(s, false, 1); PL['/w-tygodniu/' + (s ? s + '/' : '')] = html(s, true, 1); });
  let pobr = [], awaria = false; const pliki = { '/weekend/skrot.json': PLD.skrot }; Object.entries(PLD.pliki).forEach(([w, x]) => { pliki[`/weekend/karty-${w}.json`] = x; });
  const b = await chromium.launch(), kon = async (w, o) => { const c = await b.newContext(Object.assign({ viewport: { width: w, height: 667 }, isMobile: w < 700, hasTouch: w < 700, reducedMotion: 'reduce', acceptDownloads: true }, o || {}));
    await c.route('**/*', r => { const u = new URL(r.request().url()).pathname; if (PL[u]) return r.fulfill({ contentType: 'text/html; charset=utf-8', body: PL[u] }); if (pliki[u]) { pobr.push(u); return awaria ? r.abort() : r.fulfill({ contentType: 'application/json', body: JSON.stringify(pliki[u]) }); }
      const m = /przypomnij\/(.+)\.ics$/.exec(u), x = m && D.karty.find(y => y.id === m[1]); return x ? r.fulfill({ contentType: 'text/calendar', body: SW.ics(x, '20270101T000000Z') }) : r.abort(); }); return c; };
  const c = await kon(375), p = await c.newPage(); p.on('pageerror', e => ok(false, 'błąd JS ' + e.message));
  const idz = async u => { await p.goto('about:blank'); await p.goto('https://proba.test' + u); return st(); };
  const st = async () => { await p.waitForFunction(() => !document.querySelector('.we-lad')); return p.evaluate(() => { const V = [...document.querySelectorAll('.we-k')].filter(e => e.getClientRects().length), g = i => document.getElementById(i), wid = e => !!(e && e.getClientRects().length), t = e => e ? e.textContent : '';
    return { id: V.map(e => e.dataset.id), m: V.map(e => e.dataset.miasto), kd: V.map(e => t(e.querySelector('.we-kd'))), r: V.map(e => e.dataset.rodzaj), dni: [...document.querySelectorAll('#we-dni [aria-pressed=true]')].map(e => e.dataset.d).join(), naz: [...document.querySelectorAll('#we-dni button')].map(t), kat: [...document.querySelectorAll('#we-f i')].map(e => +e.textContent.slice(1, -1)),
      ile: t(g('we-ile')), wiec: wid(g('we-wiec')) ? t(g('we-wiec')) : '', pusto: wid(g('we-0f')), inf: wid(g('we-inf')) ? t(g('we-inf')) : '', msc: g('we-msc') ? [...g('we-msc').options].map(t) : [], mscV: g('we-msc') && g('we-msc').value, dlaT: g('we-dla') ? [...g('we-dla').options].map(t) : [], woj: Object.fromEntries([...g('we-woj').options].map(o => [o.value, +(/\((\d+)\)$/.exec(o.textContent) || [0, -1])[1]])),
      mapa: Object.fromEntries([...document.querySelectorAll('.mp svg a')].map((a, i) => [a.dataset.w, +(t(document.querySelectorAll('.mp-t text')[i].querySelector('.mp-n')) || 0)])), hash: location.hash, sw: document.documentElement.scrollWidth, ls: Object.keys(localStorage).join(), y: V[0] ? V[0].getBoundingClientRect().top + scrollY : 0 }; }); };
  const zgodne = (s, o) => { ok(s.kat[0] === s.kat[1] + s.kat[2] + s.kat[3], o + ': suma kategorii', s.kat); Object.keys(s.mapa).forEach(w => ok(s.mapa[w] === s.woj[w], `${o}: mapa = lista województw (${w})`, [s.mapa[w], s.woj[w]])); };
  if (!DUZO) {
    // --- województwo ---
    let s = await idz('/weekend/podlaskie/');
    ok(s.dni === '' && s.naz[0] === 'Wszystkie dni' && s.id.length === 6 && s.ile === '6 ofert na najbliższe dni.' && s.m.includes('Łomża') && !s.m.includes('Suwałki'), 'na wejściu wszystkie dni, sieć raz, karta połączona', s); zgodne(s, 'podlaskie');
    ok(s.woj.podlaskie === 6 && s.woj.polska === 6 + 1 + 14 && s.woj.lubuskie === 0, 'liczby województw', s.woj);
    ok(s.sw <= 375 && s.y < 560, 'filtry niskie, bez przewijania w bok', [s.sw, s.y]); ok(s.id.filter(i => /^zoo/.test(i)).join() === 'zoo-bialystok', 'zoo tylko raz');
    ok(/także/.test(s.kd[s.id.indexOf('zoo-bialystok')]), 'karta połączona pokazuje i weekend, i tydzień', s.kd);
    const dat = await p.evaluate(() => [...document.querySelectorAll('.we-k')].filter(e => !e.hidden).map(e => e.dataset.dni.split(' ')[0])); ok(dat.join() === dat.slice().sort().join(), 'kolejność: najbliższa data najpierw', dat);
    for (const d of wk) if (await p.$(`#we-dni [data-d="${d}"]`)) await p.click(`#we-dni [data-d="${d}"]`); s = await st(); ok(s.hash === '#dni=weekend' && s.dni.split(',').length === wk.filter(d => dni.indexOf(d) > 1).length + wk.filter(d => dni.indexOf(d) < 2).length && s.id.length === 4 + (T[1].dni.some(d => wk.includes(d.d)) ? 0 : 0), 'Weekend zaznacza oba dni i filtruje', s); zgodne(s, 'weekend');
    ok(s.ile === '4 z 6 ofert.' && s.m.includes('Suwałki') && s.kat[0] === 4, 'zdanie z liczbą = lista', s.ile); ok(s.kd.every(x => /^(Sobota|Niedziela)/.test(x)), 'karty pokazują wybrany dzień jako pierwszy', s.kd);
    await p.click(`#we-dni [data-d="${tylkoPw[0]}"]`); s = await st(); ok(s.hash === '#dni=' + wk.concat(tylkoPw[0]).sort().join() && s.id.length >= 5, 'kilka dni naraz', s); zgodne(s, 'kilka dni');
    for (const d of wk) if (await p.$(`#we-dni [data-d="${d}"]`)) await p.click(`#we-dni [data-d="${d}"]`); s = await st(); ok(s.dni === tylkoPw[0], 'Weekend drugi raz = odznacza oba', s.dni);
    await p.click('#we-dni button'); s = await st(); ok(s.dni === '' && s.hash === '' && s.id.length === 6, 'Wszystkie dni czyści wybór', s); ok(s.ls === '', 'dni nie są zapisywane', s.ls);
    await p.selectOption('#we-msc', 'bialystok-okolice'); s = await st(); ok(s.id.length === 4 && s.msc.includes('Białystok i okolice (4)') && s.hash === '#miasto=bialystok-okolice', 'miasto i okolice', s);
    await p.click('.ol-w summary'); await p.waitForTimeout(200); s = await st(); ok(pobr.includes('/weekend/skrot.json') && s.mapa.podlaskie === 6, 'mapa po otwarciu: liczby bez filtra miasta', s.mapa); await p.click('.ol-w summary');
    // stare adresy
    s = await idz('/weekend/podlaskie/?z=x#miasto=bialystok-okolice&rodzaj=darmo&dla=dzieci'); ok(s.id.length === 2 && s.r.every(x => x === 'darmo') && s.mscV === 'bialystok-okolice', 'stary link z filtrami', s);
    s = await idz('/weekend/podlaskie/#w-zoo-bialystok-tydzien'); ok(s.id[0] === 'zoo-bialystok', 'dawny link do karty „W tygodniu” otwiera połączoną', s.id);
    s = await idz('/weekend/podlaskie/#w-nie-ma-takiej'); ok(s.id.length === 6 && !s.pusto, 'link do karty, której już nie ma = cała lista');
    s = await idz('/weekend/podlaskie/#dni=2020-01-01'); ok(s.id.length === 6 && s.dni === '', 'miniony dzień w linku = wszystkie dni', s); s = await idz('/weekend/podlaskie/#dni=%E0%A4'); ok(s.id.length === 6, 'zepsuty link = wszystko');
    s = await idz('/weekend/podlaskie/#miasto=krakow'); ok(s.id.length === 6 && /całe województwo/.test(s.inf), 'nieznane miasto');
    s = await idz('/w-tygodniu/podlaskie/'); ok(s.id.length > 0 && s.dni.split(',').every(d => dt(d) % 6 > 0) && s.hash === '' && s.kd.every(x => !/^(Sobota|Niedziela)/.test(x)), '/w-tygodniu/: ta sama lista z dniami pon.–pt.', s);
    await p.click('#we-dni button'); s = await st(); ok(s.id.length === 6 && s.hash === '#dni=wszystkie', '/w-tygodniu/ → Wszystkie dni', s); await p.reload(); s = await st(); ok(s.id.length === 6, 'odświeżenie zachowuje wybór', s.hash);
    s = await idz('/w-tygodniu/podlaskie/#rodzaj=promocje&miasto=lomza'); ok(s.id.length === 1 && s.m[0] === 'Łomża', '/w-tygodniu/ ze starymi filtrami', s);
    s = await idz('/weekend/podlaskie/?z=grupa'); ok(s.id.length === 4 && s.dni === wk.join(), 'link z posta „na weekend” zaznacza weekend', s); s = await idz('/weekend/podlaskie/?z=film'); ok(s.id.length === 6, 'inne ?z= bez zmian');
    s = await idz('/weekend/lubuskie/'); ok(!s.id.length && !s.naz.length, 'puste województwo bez błędów');
    s = await idz('/weekend/lubuskie/#rodzaj=darmo&dni=weekend'); await p.click('.ol-w summary'); await p.click('.mp-pl'); await p.waitForURL('**/weekend/#rodzaj=darmo&dni=weekend'); ok(true, 'filtry przechodzą przez puste województwo');
    // sieć: w wybranym mieście i po „także w”
    s = await idz('/weekend/podlaskie/#miasto=lomza'); ok(s.id.length === 1, 'drugi lokal sieci po wyborze miasta', s); s = await idz('/weekend/podlaskie/'); await p.click('[data-pokaz]'); s = await st(); ok(s.id.length === 7 && s.hash.startsWith('#w-'), '„także w” dokłada lokal', [s.id.length, s.hash, s.ile]);
    // przypomnienie i udostępnij na wybrany dzień
    await idz('/weekend/podlaskie/#dni=' + tylkoPw[1]); const kz = p.locator('#w-zoo-bialystok'); await kz.locator('.we-obr').click(); ok((await p.evaluate(() => UD[0].gdzie)).includes(+tylkoPw[1].slice(8) + '.' + tylkoPw[1].slice(5, 7)), 'obrazek: wybrany dzień', await p.evaluate(() => UD));
    const [dl] = await Promise.all([p.waitForEvent('download'), kz.locator('.we-ics').click()]), ics = fs.readFileSync(await dl.path(), 'utf8'); ok(ics.includes(`DTSTART;TZID=Europe/Warsaw:${tylkoPw[1].replace(/-/g, '')}T100000`) && ics.includes(`DTEND;TZID=Europe/Warsaw:${tylkoPw[1].replace(/-/g, '')}T120000`) && /BEGIN:VALARM[^]*DESCRIPTION/.test(ics), 'przypomnienie na wybrany dzień', ics);
    ok((await kz.locator('.we-ics').getAttribute('data-g')).includes('dates=' + tylkoPw[1].replace(/-/g, '')), 'Kalendarz Google: ten sam dzień');
    // --- Cała Polska ---
    pobr = []; s = await idz('/weekend/'); ok(s.id.length === 12 && !pobr.length && s.ile === '21 ofert na najbliższe dni.' && s.woj.polska === 21, 'Cała Polska: 12 kart, nic nie dociąga', [s.id.length, pobr, s.ile]); zgodne(s, 'Cała Polska'); ok(s.sw <= 375, 'bez przewijania w bok', s.sw);
    ok(s.mapa.mazowieckie === 14 && s.mapa.podlaskie === 6 && s.mapa.opolskie === 1 && s.mapa.lubuskie === 0, 'mapa: liczby', s.mapa);
    await p.click('#we-wiec button'); s = await st(); ok(s.id.length === 21 && pobr.length >= 1 && pobr.every(u => /karty-[a-z-]+\.json$/.test(u)), 'Pokaż więcej dociąga tylko potrzebne województwa', [s.id.length, pobr]);
    for (const d of wk) if (await p.$(`#we-dni [data-d="${d}"]`)) await p.click(`#we-dni [data-d="${d}"]`); s = await st(); ok(s.id.length === 5 && s.mapa.podlaskie === 4 && s.mapa.opolskie === 1 && s.mapa.mazowieckie === 0, 'dni zmieniają mapę, listę województw i karty', [s.id.length, s.mapa]); zgodne(s, 'Polska, weekend');
    await p.click('.mp a[data-w=podlaskie]'); await p.waitForURL('**/weekend/podlaskie/#dni=weekend'); s = await st(); ok(s.id.length === 4 && s.ls === 'ile_weekend_woj_v1', 'klik w mapę: ta sama liczba ofert, dni przechodzą', s);
    s = await idz('/weekend/'); awaria = true; await p.click('#we-wiec button'); s = await st(); ok(/Nie udało się/.test(s.inf) && s.wiec === 'Spróbuj jeszcze raz' && s.id.length >= 12, 'brak internetu', s); awaria = false; await p.click('#we-wiec button'); s = await st(); ok(s.id.length === 21, 'ponowienie', s.id.length);
    s = await idz('/w-tygodniu/'); ok(s.dni.split(',').every(d => dt(d) % 6 > 0) && s.mapa.opolskie === 0, '/w-tygodniu/ Cała Polska: dni pon.–pt.', s.mapa); zgodne(s, '/w-tygodniu/');
    await p.evaluate(() => { location.hash = '#rodzaj=niedrogie'; }); await p.waitForTimeout(100); s = await st(); ok(s.id.length === 1 && s.kat[3] === 1, 'zmiana adresu na otwartej stronie', s);
    // --- N400: atrakcje bez dnia i /okazje/ → „W okolicy” ---
    { const DA = SO.dane({ dzis: dz, weekend: null, karty: [k('Suwałki', dni.concat(plus(dz, 15)), { woj: 'lubuskie' })], ferie: ferie0, wydania: [], staleW: {}, wydanie: null }, { karty: [], wydanie: null }, zA(AT({ id: 'proba-14', woj: 'lubuskie', t: 'Park wodny (Gubin): 30 zł taniej', war: 'Bilet kupiony online min. 14 dni przed wizytą: 30 zł taniej.' }), AT({ id: 'proba-sezon', woj: 'lubuskie', t: 'Park (Gubin): bilet', war: 'Bilet na sezon 2099.' })));
      const PA = SO.polska(DA, h), st = `<style>${css}</style>`, op = JSON.stringify({ sc: '/weekend/', u: '/weekend/', v: '1', st: '', we: 0, sk: '/weekend/skrot.json' }), glowa0 = '<!doctype html><html lang="pl"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">' + st + '</head><body class="rkpage okpage wepage olpage" data-baza=""><main class="col nad">';
      PL['/a/'] = `${glowa0}${SO.stronaWoj('lubuskie', DA, h)}</main><script>window.ILE_OKOL=${op};window.ILE_WEEKEND={};${SO.JS}</script></body></html>`;
      PL['/b/'] = `${glowa0}${SO.stronaPolska(DA, Object.assign({}, h, { pl: PA }))}</main><script>window.ILE_OKOL=${op};window.ILE_WEEKEND={};window.ILE_KARTY=${SO.wSkrypt(PA.pelny)};${SO.JS}</script></body></html>`;
      for (const u of ['/a/', '/b/']) { s = await idz(u); ok(s.id.length === 3 && s.id[2] === 'proba-sezon' && s.woj.lubuskie === 3 && s.kd[s.id.indexOf('proba-14')] === `Wizyta od ${+plus(dz, 14).slice(8)}.${plus(dz, 14).slice(5, 7)}, jeśli kupisz dziś`, u + ' atrakcje bez dnia: na liście i w liczbach, sezon na końcu', s); zgodne(s, u);
        s = await idz(u + '#dni=dzis'); ok(s.id.length === 1 && !s.id.some(i => /^proba-(14|sezon)$/.test(i)) && (u === '/a/' || s.woj.lubuskie === 1), u + ' „Dziś”: bez ofert, które nie są na dziś', s.id); zgodne(s, u + ' dziś');
        s = await idz(u + '#dni=' + plus(dz, 15)); ok(s.id.includes('proba-14') && !s.id.includes('proba-sezon'), u + ' dzień za ponad 14 dni: oferta z wyprzedzeniem pasuje', s.id);
        s = await idz(u + '#w-proba-sezon'); ok(s.id[0] === 'proba-sezon', u + ' link do karty bez dnia', s.id); } }
    // --- telefon 320, dotyk, klawiatura, czytnik ---
    for (const w of [375, 320]) for (const u of ['/weekend/', '/weekend/podlaskie/', '/weekend/mazowieckie/', '/w-tygodniu/podlaskie/']) { const c2 = await kon(w), q = await c2.newPage(); await q.goto('https://proba.test' + u); await q.waitForTimeout(150);
      const r = await q.evaluate(() => { const zle = []; [...document.querySelectorAll('.rk-glowa button,.rk-glowa select,.rk-glowa summary,.we-tab a,.we-b a,.we-obr,#we-wiec button')].filter(e => e.getClientRects().length).forEach(e => { const x = e.getBoundingClientRect(), pb = getComputedStyle(e, '::before'), pa = getComputedStyle(e, '::after'); const dod = [pb, pa].reduce((m, z) => z.position === 'absolute' ? Math.max(m, parseFloat(z.height) || 0) : m, 0); if (Math.max(x.height, dod) < 43.5) zle.push((e.textContent || e.id).trim().slice(0, 20) + ' ' + Math.round(x.height)); }); return { zle, sw: document.documentElement.scrollWidth }; });
      ok(r.sw <= w, `${u} ${w} px: bez przewijania w bok`, r.sw); ok(!r.zle.length, `${u} ${w} px: dotyk ≥ 44 px`, r.zle); await c2.close(); }
    const c3 = await kon(1280), q = await c3.newPage(); await q.goto('https://proba.test/weekend/podlaskie/'); await q.focus('#we-dni button'); await q.keyboard.press('Tab'); await q.keyboard.press('Space'); await q.waitForTimeout(100);
    const kl = await q.evaluate(() => ({ p: document.activeElement.getAttribute('aria-pressed'), h: location.hash, live: document.getElementById('we-ile').getAttribute('aria-live'), gr: document.getElementById('we-dni').getAttribute('aria-label'), lab: ['we-msc', 'we-dla', 'we-woj'].every(i => document.querySelector(`label[for=${i}]`)) })); ok(kl.p === 'true' && /^#dni=/.test(kl.h) && kl.live === 'polite' && kl.gr && kl.lab, 'klawiatura (spacja zaznacza dzień, fokus zostaje) i opisy dla czytnika', kl); await c3.close();
    const c4 = await kon(375, { javaScriptEnabled: false }), q4 = await c4.newPage(); await q4.goto('https://proba.test/weekend/podlaskie/'); ok(await q4.locator('.we-k').count() === 7, 'bez JavaScript: wszystkie karty w HTML'); await c4.close();
  } else {
    const waga = u => Buffer.byteLength(PL[u]), gz = x => require('zlib').gzipSync(x).length, naj = Object.keys(PL).filter(u => /^\/weekend\/./.test(u)).sort((a, b2) => waga(b2) - waga(a))[0];
    console.log(`1500+ kart: Cała Polska ${Math.round(waga('/weekend/') / 1024)} KB (gzip ${Math.round(gz(PL['/weekend/']) / 1024)}), najcięższe województwo ${naj} ${Math.round(waga(naj) / 1024)} KB (gzip ${Math.round(gz(PL[naj]) / 1024)}), pliki kart razem gzip ${Math.round(Object.values(PLD.pliki).reduce((a, x) => a + gz(JSON.stringify(x)), 0) / 1024)} KB, skrót gzip ${Math.round(gz(JSON.stringify(PLD.skrot)) / 1024)} KB`);
    const cdp = await c.newCDPSession(p); await cdp.send('Emulation.setCPUThrottlingRate', { rate: 4 });
    for (const u of ['/weekend/', naj]) { const t0 = Date.now(); await idz(u); const t1 = Date.now() - t0, kl = await p.evaluate(async () => { const t = performance.now(); document.querySelector('#we-dni button:nth-child(2)').click(); await new Promise(r => requestAnimationFrame(() => setTimeout(r, 0))); return performance.now() - t; }); await st(); await p.click('#we-dni button'); await st(); const t2 = Date.now(); await p.click('#we-wiec button'); const s = await st();
      console.log(`  ${u}: wczytanie ${t1} ms, zmiana dnia ${Math.round(kl)} ms, „Pokaż więcej” ${Date.now() - t2} ms (procesor 4× wolniejszy)`); ok(t1 < 4000 && kl < 600 && s.id.length === 24, u + ': szybkość przy 1500 kartach', [t1, kl, s.id.length]); }
  }
  await b.close();
  // ---------- 6. zbudowana strona ----------
  const czyt = f => { try { return fs.readFileSync(path.join(__dirname, f), 'utf8'); } catch (e) { return ''; } }, kan = h => (/<link rel="canonical" href="https:\/\/ilenaprawde\.pl([^"]+)"/.exec(h) || [])[1], mapa = czyt('sitemap.xml');
  for (const s of ['', ...SW.WOJ.map(w => w[1] + '/')]) {
    const pr = czyt(`proba/w-okolicy/${s}index.html`), we = czyt(`weekend/${s}index.html`), wt = czyt(`w-tygodniu/${s}index.html`);
    ok(kan(we) === '/weekend/' + s && mapa.includes(`<loc>https://ilenaprawde.pl/weekend/${s}</loc>`) && !/noindex/.test(we.slice(0, 4000)), `/weekend/${s}: do indeksu, canonical na siebie, w sitemap`);
    if (OKOL) { ok(/window\.ILE_OKOL=/.test(we) && /weekend/.test((/<title>([^<]*)/.exec(we) || [])[1]), `/weekend/${s}: nowy widok, tytuł z „weekend”`); ok(/"st":"tydzien"/.test(wt) && kan(wt) === '/weekend/' + s && !mapa.includes(`/w-tygodniu/${s}<`) && !/noindex/.test(wt.slice(0, 4000)), `/w-tygodniu/${s}: ta sama lista, canonical /weekend/, poza sitemap`); ok(/http-equiv="refresh" content="0;url=\/weekend\//.test(pr), `próba ${s} → przekierowanie`); }
    else { ok(!/ILE_OKOL|okolica\.css|W okolicy/.test(we + wt), `/weekend/${s}, /w-tygodniu/${s}: strona jak dotąd`); ok((pr.match(/<meta name="robots"[^>]*>/g) || []).join() === '<meta name="robots" content="noindex, nofollow">' && kan(pr) === '/weekend/' + s && !/ld\+json|licznik\.js|cloudflareinsights/.test(pr) && /Próba: nowa zakładka/.test(pr), `/proba/w-okolicy/${s}: noindex, bez licznika`); }
    const h0 = OKOL ? we : pr, ids = [...h0.matchAll(/href="([^"]+\.ics)"/g)].map(m => m[1]); ok(ids.every(f => fs.existsSync(path.join(__dirname, f))), `pliki .ics istnieją (${s || 'Polska'})`, ids.filter(f => !fs.existsSync(path.join(__dirname, f))).slice(0, 3)); ok(!/undefined|NaN/.test(h0.replace(/<script[\s\S]*?<\/script>/g, '')), `bez undefined/NaN (${s || 'Polska'})`);
  }
  if (!OKOL) ok(!/w-okolicy/.test(mapa + czyt('llms.txt') + czyt('szukaj_indeks.js') + czyt('index.html') + czyt('okazje/index.html')), 'próba bez linków z żywej strony, sitemap, wyszukiwarki i llms.txt');
  else ok(/W okolicy/.test(czyt('okazje/index.html')) && !/>Na weekend<|>W tygodniu</.test(czyt('okazje/index.html') + czyt('index.html') + czyt('o-nas/index.html')) && /W okolicy/.test(czyt('llms.txt')) && !/\/w-tygodniu\//.test(czyt('szukaj_indeks.js')), 'jedna nazwa „W okolicy”: zakładki, główna, o nas, llms.txt, wyszukiwarka');
  // ---------- 7. N400: /okazje/ bez atrakcji (włączone albo próba) ----------
  { const nowe = OKOL ? 'okazje/index.html' : 'proba/okazje/index.html', o = czyt(nowe), cel = OKOL ? '/weekend/' : '/proba/w-okolicy/', akt = require('./strony_atrakcje.js').aktywne(ILE, dz);
    ok(!/data-kat="atrakcje"|id="ok-woj"|class="mp"|Atrakcje dla rodzin/.test(o.replace(/<script[\s\S]*?<\/script>/g, '')) && o.includes(`href="${cel}"`) && /Szukasz wyjść i atrakcji\? Zobacz „W okolicy”|Wyjścia i atrakcje znajdziesz w zakładce W okolicy/.test(o) && /id="o-spotify-nowi"|class="rk ok/.test(o), nowe + ': bez atrakcji, mapy i listy województw, z linijką do „W okolicy”');
    ok(akt.every(a => !o.includes(`id="o-${a.id}"`)), nowe + ': żadnej karty atrakcji');
    if (!OKOL) { ok(/data-kat="atrakcje"/.test(czyt('okazje/index.html')) === akt.length > 0 && !/W okolicy|ok-wyj/.test(czyt('okazje/index.html')) && !/licznik\.js|cloudflareinsights|ld\+json/.test(o) && /noindex/.test(o.slice(0, 5000)) && kan(o) === '/okazje/', '/okazje/ jak dotąd, próba noindex bez licznika'); }
    else ok(akt.every(a => !czyt('index.html').includes(a.id)), 'główna: „Najlepsze okazje” bez atrakcji');
    const b2 = await chromium.launch(), typ = { html: 'text/html; charset=utf-8', js: 'text/javascript', css: 'text/css', json: 'application/json', png: 'image/png' }, c = await b2.newContext({ viewport: { width: 375, height: 667 } });
    await c.route('**/*', r => { const u = new URL(r.request().url()); if (u.hostname !== 'proba.test') return r.abort(); let f = path.join(__dirname, u.pathname); if (u.pathname.endsWith('/')) f += 'index.html'; return fs.existsSync(f) ? r.fulfill({ contentType: typ[f.split('.').pop()] || 'application/octet-stream', body: fs.readFileSync(f) }) : r.fulfill({ status: 404, body: '' }); });
    const p = await c.newPage(), bj = []; p.on('pageerror', e => bj.push(e.message)); const adr = '/' + nowe.replace('index.html', '');
    await p.goto('https://proba.test' + adr); await p.evaluate(() => { localStorage.setItem('ile_okazje_woj_v1', 'mazowieckie'); localStorage.setItem('ile_okazje_sort_v1', 'now'); }); await p.reload();
    const w = await p.evaluate(() => ({ n: [...document.querySelectorAll('.ok')].filter(e => e.getClientRects().length).length, ile: document.querySelectorAll('.ok').length, ls: localStorage.getItem('ile_okazje_woj_v1'), sw: document.documentElement.scrollWidth })); ok(w.n === w.ile && w.n > 0 && w.ls === (OKOL ? null : 'mazowieckie') && w.sw <= 375, adr + ': dawny zapis województwa nie chowa okazji', w);
    for (const a of akt) { await p.goto('about:blank'); await p.goto(`https://proba.test${adr}?z=fbpost#o-${a.id}`); const W = SW.WOJ.find(x => x[0] === a.woj)[1]; try { await p.waitForURL(`**${cel}${W}/?z=fbpost#w-${a.id}`, { timeout: 8000 }); await p.waitForFunction(() => document.querySelector('.we-k:not([hidden])') && !document.querySelector('.we-lad'));
      const x = await p.evaluate(id => { const e = [...document.querySelectorAll('.we-k')].filter(y => !y.hidden)[0]; return e.dataset.id === id || (e.dataset.al || '').split(' ').includes(id); }, a.id); ok(x, `stary link #o-${a.id} otwiera jej kartę w „W okolicy”`); } catch (e) { ok(false, `stary link #o-${a.id}: ${p.url()}`); } }
    await p.goto('about:blank'); await p.goto(`https://proba.test${adr}#woj=podlaskie`); await p.waitForURL(`**${cel}podlaskie/`); ok(true, 'stary link #woj=podlaskie'); ok(!bj.length, 'bez błędów JavaScript', bj); await b2.close(); }
  console.log(`test_okolica (${OKOL ? 'włączone' : 'wyłączone'}): ${ile} sprawdzeń, błędów ${bl.length}`); process.exit(bl.length ? 1 : 0);
})();
