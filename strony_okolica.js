// N399 (decyzja właściciela 23.12.2026: „Może lepiej zrobić jako jedność. Każdy może zaznaczyć dni, które go interesują.”): „W okolicy” – JEDNA lista
// wyjść i atrakcji na dowolny dzień zamiast dwóch zakładek „Na weekend” i „W tygodniu”.
// Przełącznik: dane/w_okolicy.json (SW.OKOL). Wyłączony = strona jak dotąd, a ten widok tylko w próbie /proba/w-okolicy/ i /proba/w-okolicy/<woj>/ (noindex).
// Włączony = /weekend/ i /weekend/<woj>/ (adresy kanoniczne, zostają w Google), a /w-tygodniu/… otwiera TĘ SAMĄ listę z zaznaczonymi dniami pon.–pt. (canonical → /weekend/…).
// Dane bez zmian: dane/weekend.json, dane/w_tygodniu.json, dane/ferie.json (zapisuje automat fabryki). Łączenie kart tylko tutaj, przy budowie (polacz).
// Karta, mapa, miasta, kategorie, .ics – ze strony_weekend.js i mapa_polski.js; tu: łączenie, dni, kolejność, jeden skrypt przeglądarki. Test: node test_okolica.js
// N413 (decyzja właściciela 25.12.2026, „wszędzie chcę mieć taki porządek”): nowy układ – h.nowy, przełącznik dane/uklad_okolica.json (NOWY), próba /proba/weekend/ i /proba/weekend/<woj>/:
//   niskie karty (cena, zniżka, miejsce i dzień na wierzchu, reszta po dotknięciu), Cała Polska = wybór województwa, 3 najlepsze oferty i „Pokaż wszystkie” (#wszystkie) z filtrami.
//   Dane, liczby, filtry i adresy po „#” – te same. Kod przeglądarki tylko dla nowego układu: między /*N*/ i /*-N*/ (dawny układ dostaje skrypt bez tych fragmentów). Wygląd: zwarte.css.
'use strict';
const KAF = require('./strony_kafelki.js'), NOWY = () => KAF.WL('uklad_okolica'), PROBA_N = '/proba/weekend/';
const SWI = require('./swieze.js'), SW = require('./strony_weekend.js'), MP = require('./mapa_polski.js'), SA = require('./strony_atrakcje.js');   // N400: atrakcje z OKAZJE (dane.js) jako karty tej listy
const { WOJ, wojNazwa, wMiejscowniku, kwota, dataKr, odmOf, ileOfert, slug, przeplot, wSkrypt, ILE_NARAZ } = SW;
const ADRES = '/weekend/', PROBA = '/proba/w-okolicy/';
const NAZWA = 'W okolicy';

// ---------- funkcje wspólne dla budowy i przeglądarki (wstawiane do skryptu jako tekst – bez zewnętrznych zależności poza sobą nawzajem) ----------
function plusD(d, n) { var x = new Date(d + 'T12:00:00Z'); x.setUTCDate(x.getUTCDate() + n); return x.toISOString().slice(0, 10); }
function dzT(d) { return new Date(d + 'T12:00:00Z').getUTCDay(); }
function krD(d) { return +d.slice(8, 10) + '.' + d.slice(5, 7); }
// najbliższa sobota i niedziela (w niedzielę: tylko dziś) – z dni D, na które są oferty
function weekendD(D, dz) { var w = dzT(dz), s = w ? plusD(dz, 6 - w) : dz; return (w ? [s, plusD(s, 1)] : [s]).filter(function (d) { return D.indexOf(d) >= 0; }); }
function tydzienD(D) { return D.filter(function (d) { return dzT(d) % 6 > 0; }); }
// dni po kolei → „27.12, 29–30.12 i 2–3.01”
function zakresyD(D) {
  var g = [], o = D.map(function (d) { var l = g[g.length - 1]; if (l && plusD(l[1], 1) === d) l[1] = d; else g.push([d, d]); return 0; });
  o = g.map(function (x) { return x[0] === x[1] ? krD(x[0]) : (x[0].slice(5, 7) === x[1].slice(5, 7) ? +x[0].slice(8, 10) : krD(x[0])) + '–' + krD(x[1]); });
  return o.length > 1 ? o.slice(0, -1).join(', ') + ' i ' + o[o.length - 1] : o[0] || '';
}
// przyciski dni: Wszystkie dni · Dziś · Jutro · pojedyncze dni z ofertami (jeden przewijany rząd; każdy dzień raz – bez „Weekend”, decyzja Pawła 25.12.2026; link #dni=weekend działa)
function dniPas(D, dz) {
  var S = ['Nd.', 'Pon.', 'Wt.', 'Śr.', 'Czw.', 'Pt.', 'Sob.'], j = plusD(dz, 1), P = [['', 'Wszystkie dni']];
  if (D.indexOf(dz) >= 0) P.push([dz, 'Dziś ' + krD(dz)]);
  if (D.indexOf(j) >= 0) P.push([j, 'Jutro ' + krD(j)]);
  D.forEach(function (d) { if (d !== dz && d !== j) P.push([d, S[dzT(d)] + ' ' + krD(d)]); });
  return P;
}
// „Wtorek 5.01, 16:00–22:00 · co tydzień: wt. i czw. · także sob. 9.01”. D = dni od dziś, G = godziny na dzień (tablica jak D), tg = dni tygodnia karty „co tydzień” („24”),
// S = wybrane dni ({dzień: true}) – najbliższy dzień liczymy z wybranych. Nic nie zgadujemy: tylko dni i godziny z danych.
function kiedyO(D, G, tg, S) {
  var N = ['niedziela', 'poniedziałek', 'wtorek', 'środa', 'czwartek', 'piątek', 'sobota'], K = ['nd.', 'pon.', 'wt.', 'śr.', 'czw.', 'pt.', 'sob.'], i, d0 = '', g0, t, c, R, T;
  for (i in S || {}) if (S[i]) { d0 = D.filter(function (d) { return S[d]; })[0] || ''; break; }
  d0 = d0 || D[0]; if (!d0) return '';
  function g(d) { return G[D.indexOf(d)] || ''; }
  g0 = g(d0); t = N[dzT(d0)]; t = t.charAt(0).toUpperCase() + t.slice(1) + ' ' + krD(d0) + (g0 ? ', ' + g0 : '');
  R = D.filter(function (d) { return d !== d0; });
  if (tg) {
    if (tg === '7') return t + ' · codziennie';   // N400: oferta na każdy dzień tygodnia
    T = tg.split('').map(Number); c = T.length > 2 && T[T.length - 1] - T[0] === T.length - 1 ? K[T[0]] + '–' + K[T[T.length - 1]] : T.map(function (x) { return K[x]; }).join(', ').replace(/, ([^,]*)$/, ' i $1');
    t += ' · co tydzień' + (T.length === 1 && T[0] === dzT(d0) ? '' : ': ' + c); R = R.filter(function (d) { return T.indexOf(dzT(d)) < 0; });
  }
  if (!R.length) return t;
  var rowne = R.every(function (d) { return g(d) === g0; });
  return t + ' · także ' + (R.length < 3 ? R.map(function (d) { return K[dzT(d)] + ' ' + krD(d) + (rowne || !g(d) ? '' : ', ' + g(d)); }).join(' i ') : zakresyD(R) + (rowne ? '' : ' (godziny w różne dni są różne)'));
}
// N400: karta bez konkretnego dnia (atrakcje): wyp = zakup min. N dni przed wizytą, rok = bilet na sezon, doo = do kiedy kupić
function kiedyB(wyp, rok, doo, dz) {
  if (wyp) return 'Wizyta od ' + krD(plusD(dz, wyp)) + ', jeśli kupisz dziś';
  if (rok < 0) return 'Dzień i godziny sprawdź u organizatora';   // stałe miejsce
  if (rok) return (doo ? 'Kup do ' + krD(doo) + ', wizyty ' : 'Wizyty ') + (dz < rok + '-04-01' ? 'dopiero ' : '') + 'w sezonie ' + rok;
  return 'W dniu, który wybierzesz';
}
// kolejność: najbliższa data (z wybranych dni), w tym samym dniu najlepsze najpierw (K jest w kolejności bazowej), miasta albo województwa na zmianę
function kolej(K, gd, gq, gm, n) {
  var P = {}, ost = [], out = [];
  K.forEach(function (k) { var x = gd(k) + gq(k); (P[x] = P[x] || []).push(k); });
  Object.keys(P).sort().forEach(function (x) { out = out.concat(przeplot(P[x], gm, ost, n)); });
  return out;
}
// N410: te dwie reguły są wspólne dla listy i ramki /osadz/okolica/ (strony_ramka.js)
function zyjeO(k, dz) { return k.D.length > 0 || !!k.n && (!k.n[2] || k.n[2] >= dz); }   // N400: k.n = karta bez dnia [zakup min. N dni przed, sezon, kup do]
function razO(A, odk) { var b = {}; return A.filter(function (k) { if (!k.s || odk[k.id]) return true; if (b[k.s]) return false; return b[k.s] = true; }); }
// N413: krótki dzień na zwiniętej karcie – najbliższy dzień z godzinami, a że są też inne, mówi dopisek; pełne zdanie (kiedyO) jest po rozwinięciu
function krotkoO(t) { var P = t.split(' · '); return P[0].replace(/^(Niedziela|Poniedziałek|Wtorek|Środa|Czwartek|Piątek|Sobota)(?= \d)/, function (d) { return { N: 'Nd.', W: 'Wt.', Ś: 'Śr.', C: 'Czw.', S: 'Sob.' }[d.charAt(0)] || (d === 'Piątek' ? 'Pt.' : 'Pon.'); }) + (P.length < 2 ? '' : P[1] === 'codziennie' ? ' · codziennie' : /^co tydzień/.test(P[1]) ? ' · co tydzień' : ' · też inne dni'); }
// N413: „3 najlepsze oferty” w Całej Polsce. Każde województwo jest tak samo ważne: codziennie trzy kolejne z listy (W), z każdego jego najlepsza darmowa albo promocja
// (K jest w kolejności bazowej: jednorazowe i największe zniżki najpierw) z najbliższych 7 dni; rodzaje na zmianę, sieć raz.
function trzyO(K, W, dz) {
  var n = Math.round(Date.parse(dz + 'T12:00:00Z') / 864e5) * 3, out = [], uz = {}, R = ['darmo', 'taniej', 'darmo'], gr = plusD(dz, 7), i, k;
  function naj(w) { var P = K.filter(function (x) { return x.w === w && x.r !== 'niedroga' && x.D.length && x.D[0] <= gr && !uz[x.s]; }); return P.filter(function (x) { return x.r === R[out.length]; })[0] || P[0]; }
  for (i = 0; i < W.length && out.length < 3; i++) { k = naj(W[(n + i) % W.length]); if (k) { out.push(k); if (k.s) uz[k.s] = 1; } }
  for (i = 0; i < K.length && out.length < 3; i++) if (out.indexOf(K[i]) < 0 && !(K[i].s && uz[K[i].s])) { out.push(K[i]); if (K[i].s) uz[K[i].s] = 1; }
  return out;
}
// 1.01.2027 (prośba właściciela: „kalendarz, a nie przycisk”; 22:21: przechodzenie na luty, marzec): dni jako zawsze widoczny kalendarz, miesiąc po miesiącu. Pierwsza strona od bieżącego tygodnia (pod koniec miesiąca razem z następnym); kilka dni naraz.
// X = { jest(d), ile(d), klik(d), czysc() }; zwraca funkcję odświeżania
function kalendarz(dn, D, dz, X) {
  var M = 'styczeń luty marzec kwiecień maj czerwiec lipiec sierpień wrzesień październik listopad grudzień'.split(' '), MD = 'stycznia lutego marca kwietnia maja czerwca lipca sierpnia września października listopada grudnia'.split(' '), N = ['niedziela', 'poniedziałek', 'wtorek', 'środa', 'czwartek', 'piątek', 'sobota'], str = 0, reka = false, gdzie = '', S = [], ost = D[D.length - 1], k = koniecM(dz, 0);
  function el(t, kl, tx) { var e = document.createElement(t); if (t === 'button') e.type = 'button'; if (kl) e.className = kl; if (tx) e.textContent = tx; return e; }
  function wielka(t) { return t.charAt(0).toUpperCase() + t.slice(1); }
  function mies(d) { return M[+d.slice(5, 7) - 1]; }
  dn.className = 'kal'; dn.setAttribute('aria-label', 'Kalendarz. Wybierz dzień albo kilka dni');
  if (k < plusD(dz, 14)) k = koniecM(dz, 1); S.push([dz, k]); while (k < ost) { var p = plusD(k, 1); k = koniecM(p, 0); S.push([p, k]); }   // strony: [pierwszy dzień, ostatni dzień]
  function rys() { var W0 = !reka && D.filter(X.jest)[0]; if (W0) S.forEach(function (y, i) { if (W0 >= y[0]) str = i; });   // dzień z linku otwiera swój miesiąc; potem rządzi człowiek
    var A = S[str], a = plusD(A[0], -((dzT(A[0]) + 6) % 7)), b = A[1], g = el('div', 'kal-m'), s = el('div', 'kal-s'), x = el('div', 'kal-d'), d, e, t, ile, W = D.filter(X.jest), w, kon = plusD(b, (7 - dzT(b)) % 7);
    dn.textContent = ''; if (S.length > 1) strz('‹', str ? mies(S[str - 1][1]) : 'wcześniej', -1, !str);
    g.appendChild(el('b', '', wielka(mies(A[0]) + (A[0].slice(0, 7) === b.slice(0, 7) ? '' : (A[0].slice(0, 4) === b.slice(0, 4) ? '' : ' ' + A[0].slice(0, 4)) + ' – ' + mies(b)) + ' ' + b.slice(0, 4)))); if (S.length > 1) strz('›', S[str + 1] ? mies(S[str + 1][0]) : 'później', 1, !S[str + 1]);
    function strz(z, n, o, nie) { var q = el('button', 'kal-n', z); q.setAttribute('aria-label', o < 0 ? 'Poprzedni miesiąc: ' + n : 'Następny miesiąc: ' + n); q.disabled = nie; q.onclick = function () { reka = true; str += o; rys(); var c = dn.querySelectorAll('.kal-n')[o < 0 ? 0 : 1]; if (c.disabled) c = dn.querySelector('.kal-n:not(:disabled)'); if (c) c.focus({ preventScroll: true }); }; g.appendChild(q); }
    dn.appendChild(g); w = el('button', 'kal-w', 'Wszystkie dni'); w.setAttribute('aria-pressed', W.length ? 'false' : 'true'); w.onclick = function () { X.czysc(); };
    ['Pn', 'Wt', 'Śr', 'Cz', 'Pt', 'So', 'Nd'].forEach(function (y) { s.appendChild(el('span', '', y)); }); s.setAttribute('aria-hidden', 'true'); dn.appendChild(s);
    for (d = a; d <= kon; d = plusD(d, 1)) { t = N[dzT(d)] + ' ' + +d.slice(8) + ' ' + MD[+d.slice(5, 7) - 1];
      if (d < A[0] && str || d > b) { e = el('span', 'kal-x'); e.setAttribute('aria-hidden', 'true'); }
      else if (D.indexOf(d) < 0) { e = el('span', 'kal-x' + (d < dz ? ' kal-p' : ''), String(+d.slice(8))); e.setAttribute('aria-hidden', 'true'); }
      else { e = el('button', d === dz ? 'kal-dz' : '', String(+d.slice(8))); if (d === dz) e.appendChild(el('small', '', 'dziś')); ile = X.ile(d); e.setAttribute('data-k', d); e.setAttribute('aria-label', (d === dz ? 'dziś, ' : '') + t + ', ' + ile + ' ' + odmO(ile)); e.setAttribute('aria-pressed', X.jest(d) ? 'true' : 'false'); if (!ile && X.zw && X.zw()) { e.className += ' kal-zw'; e.setAttribute('aria-label', (d === dz ? 'dziś, ' : '') + t + ', miejsca w zwykłych cenach'); } else if (!ile && !X.jest(d)) e.className += ' we-zero';
        e.onclick = function () { reka = true; gdzie = this.getAttribute('data-k'); X.klik(gdzie); }; }
      x.appendChild(e); }
    dn.appendChild(x); if (X.ost && A[0] > X.ost) dn.appendChild(el('p', 'kal-u', 'Promocje na ' + mies(A[0]) + ' dodamy ok. 2 tygodnie wcześniej. Na razie są zwykłe ceny.')); dn.appendChild(w);
    if (gdzie) { e = dn.querySelector('[data-k="' + gdzie + '"]'); gdzie = ''; if (e) e.focus({ preventScroll: true }); } }
  return rys;
}
// kalendarz ma każdy dzień do końca miesiąca za dwa miesiące (1.01 → 31.03): dni bez potwierdzonej oferty pokazują zwykłe ceny z dopiskiem „Sprawdź, czy otwarte”
function koniecM(d, n) { var x = new Date(d.slice(0, 7) + '-01T12:00:00Z'); x.setUTCMonth(x.getUTCMonth() + n + 1); return plusD(x.toISOString().slice(0, 10), -1); }
function pelneDni(a, b) { var A = [], d = a; while (d <= b) { A.push(d); d = plusD(d, 1); } return A; }
function odmO(n) { return n === 1 ? 'oferta' : n % 10 >= 2 && n % 10 <= 4 && (n % 100 < 12 || n % 100 > 14) ? 'oferty' : 'ofert'; }
function zdanieO(n, all, f) { return f ? n + ' z ' + all + ' ofert.' : n + ' ' + odmO(n) + ' na najbliższe dni.'; }

// ---------- dane: jedna lista z trzech plików ----------
const bazaId = id => id.replace(/-(tydzien|ferie)$/, '');
const norma = t => String(t || '').toLowerCase().replace(/[^a-ząćęłńóśźż0-9]+/g, ' ').trim();
const CENA = ['rodzaj', 'kw', 'zw', 'co'], pus = v => v == null ? '' : v;
// cena ta sama; gdy tylko jedno źródło podaje dodatkowo cenę rodziny („za osobę” i „za osobę · rodzina 2+2: 40 zł”), łączymy, ale pokazujemy to, co wspólne
const taCena = (a, b) => CENA.every(p => pus(a[p]) === pus(b[p])) && ((pus(a.cr) === pus(b.cr) && pus(a.pod) === pus(b.pod)) || (a.cr == null && b.cr != null && !!a.pod && b.pod.startsWith(a.pod + ' · ')) || (b.cr == null && a.cr != null && !!b.pod && a.pod.startsWith(b.pod + ' · ')));
// to samo miejsce z tą samą ofertą: ta sama cena ORAZ (ten sam kandydat bez końcówki „-tydzien/-ferie” albo ten sam tytuł w tym samym mieście i u tego samego organizatora)
const taSama = (a, b) => a.woj === b.woj && a.miasto === b.miasto && (!a.siec || !b.siec || a.siec === b.siec) && taCena(a, b)
  && (bazaId(a.id) === bazaId(b.id) || (norma(a.t) === norma(b.t) && norma(a.org) === norma(b.org)));
const godz = (k, d) => k.bg ? (k.tyg && k.dop ? k.dop : '') : SW.godziny(d);
// minione daty znikają z opisu i warunków (swieze.js); opis bez reszty zostaje pusty, dane automatu bez zmian
const bezMinionych = (k, dzis) => { const o = { opis: SWI.swieze(k.opis, dzis), war: SWI.swieze(k.war, dzis), rez: SWI.swieze(k.rez, dzis) }; return ['opis', 'war', 'rez'].every(p => (k[p] || '') === o[p]) ? k : Object.assign({}, k, o); };
function polacz(L) {   // L w kolejności ważności (wydanie/ferie → weekend → tydzień): treść karty z pierwszej, dni ze wszystkich, różne warunki = osobno z dniami
  const out = [], G = {}, ids = new Set();
  L.forEach(k => {
    const kl = k.woj + '|' + k.miasto, x = (G[kl] = G[kl] || []).find(y => taSama(y, k)), dni = k.dni.map(d => ({ d: d.d, od: d.od || '', do: d.do || '', g: godz(k, d) }));
    if (!x) {
      let id = k.id; for (let i = 2; ids.has(id); i++) id = k.id.slice(0, 57) + '-' + i;   // ten sam id przy innej cenie = osobna karta
      ids.add(id);
      const n = Object.assign({}, k, { id, dni, al: [], cz: [{ dni: dni.map(d => d.d), war: k.war || '', rez: k.rez || '' }] });
      if (id !== k.id) n.al.push(k.id); G[kl].push(n); out.push(n); return;
    }
    const nowe = dni.filter(d => !x.dni.some(y => y.d === d.d));   // ten sam dzień w dwóch źródłach: godziny z ważniejszego
    x.dni.push(...nowe); x.dni.sort((a, b) => a.d < b.d ? -1 : 1);
    if (k.id !== x.id) x.al.push(k.id);
    if (k.siec) x.siec = k.siec;   // wydanie „Na weekend” nie ma pola siec
    if (k.cr == null && x.cr != null) { x.cr = null; x.pod = k.pod; }
    if (k.tyg) x.tyg = [...new Set((x.tyg || []).concat(k.tyg))].sort();
    if (k.zrd < x.zrd) x.zrd = k.zrd;   // data sprawdzenia: starsza z połączonych (uczciwie)
    if (k.rep && !x.rep) x.rep = k.rep;
    const c = x.cz.find(y => norma(y.war) === norma(k.war) && norma(y.rez) === norma(k.rez));
    if (c) c.dni = [...new Set(c.dni.concat(nowe.map(d => d.d)))].sort(); else if (nowe.length) x.cz.push({ dni: nowe.map(d => d.d), war: k.war || '', rez: k.rez || '' });
  });
  out.forEach(k => { if (k.cz.length > 1) k.war = k.cz.map(c => c.war).filter(Boolean).join(' | '); });
  return out;
}
// karty strony: wydanie/weekend, „Na ferie” (od publikacji do końca ferii województwa) i dni powszednie – tylko dni od dziś
function dane(DW, DT, I) {   // N400: I = window.ILE (dane.js) → także atrakcje z OKAZJE; bez I – tylko trzy pliki
  const dzis = DW.dzis, F = DW.ferie || { terminy: [], karty: [] }, trwa = s => (F.terminy || []).some(t => t.woj.includes(s) && t.pub <= dzis && t.do >= dzis);
  const od = L => (L || []).map(k => Object.assign({}, k, { dni: k.dni.filter(d => d.d >= dzis).sort((a, b) => a.d < b.d ? -1 : 1) })).filter(k => k.dni.length);
  let karty = polacz(od((F.karty || []).filter(k => trwa(k.woj))).concat(od(DW.karty), od(DT.karty)).map(k => bezMinionych(k, dzis)));
  if (I) karty = SA.dodaj(karty, I, dzis, F);
  if (I) karty = zeStalymi(karty, DW.staleW || {}, dzis);
  const wyd = [DW.wydanie, DT.wydanie].filter(d => d && d <= dzis).sort();
  return { karty, okres: karty.length ? 1 : null, dzis, ferie: F, swieta: !!(DW.weekend && DW.weekend.swieta), staleW: DW.staleW || {}, wydanie: wyd[wyd.length - 1] || null };
}
// 1.01.2027 (właściciel: „to też nie powinno być osobno”): stałe miejsca bez znanego dnia to zwykłe karty na końcu listy („Niedrogie” / „Za darmo”), nie osobna sekcja
function zeStalymi(karty, staleW, dzis) {
  const out = karty.slice();
  WOJ.forEach(([wojN, woj]) => stale(woj, { dzis, karty, staleW }).forEach(x => {
    if (!x.miasto || !SW.KAT[x.kat]) return;
    let id = 'stale-' + slug(x.miasto + ' ' + x.t).slice(0, 50).replace(/-+$/, ''); while (out.some(k => k.id === id)) id += '-2';
    const cr = /rodzina 2\+2: (\d+(?:,\d\d)?) zł/.exec(x.pod || ''), darmo = x.kw === 0;
    out.push({ id, woj, wojN, miasto: x.miasto, t: x.t, org: x.org || x.t, url: x.url, kat: x.kat, rodzaj: darmo ? 'darmo' : 'niedroga', kw: x.kw, pod: x.pod || '', cr: cr ? +cr[1].replace(',', '.') : null, co: null,
      dla: 'wszyscy', dzieci: x.kat === 'basen' || x.kat === 'zoo', sek: 2, opis: '', war: '', rez: '', podstawa: '', zrd: x.zrd, stala: true, atr: true, dni: [], al: [], cz: [{ dni: [], war: '', rez: '' }], bezD: { wyp: 0, rok: -1, do: '' } });
  }));
  return out;
}
// „Stałe niedrogie miejsca” – sprawdzone w ostatnich 35 dniach, bez tych, które są już na liście
function stale(s, D) {
  const gr = plusD(D.dzis, -35), jest = new Set(); D.karty.forEach(k => { if (k.woj === s) { jest.add(norma(k.t) + '|' + k.miasto); jest.add(k.url + '|' + k.kw); } });
  return (Array.isArray(D.staleW[s]) ? D.staleW[s] : []).filter(x => x && x.t && /^https?:\/\/[^\s"<>]+$/.test(x.url || '') && typeof x.kw === 'number' && (x.zrd || '') >= gr && !jest.has(norma(x.t) + '|' + x.miasto) && !jest.has(x.url + '|' + x.kw));
}

// ---------- karta ----------
const dniK = k => k.dni.map(d => d.d);
const kluczD = (k, dzis) => k.dni.length ? k.dni[0].d : k.bezD.wyp ? plusD(dzis, k.bezD.wyp) : '9999';   // karta bez dnia: od pierwszej możliwej wizyty, inaczej na końcu
const godzK = k => { const g = k.dni.map(d => d.g); return new Set(g).size === 1 ? g[0] : g.join('|'); };
const tygK = k => (k.tyg || []).join('');
function czescDni(k, c) {   // etykieta dni przy różnych warunkach tej samej karty: „w weekend” / „od 7.01” / „27.12 i 2–3.01”
  const i = k.cz.filter(x => x !== c), W = d => dzT(d) % 6 === 0, in_ = [].concat(...i.map(x => x.dni));
  if (c.dni.every(W) && in_.every(d => !W(d))) return 'w weekend';
  if (!c.dni.some(W) && in_.every(W)) return 'od poniedziałku do piątku';
  if (c.dni[c.dni.length - 1] < in_.slice().sort()[0]) return 'do ' + krD(c.dni[c.dni.length - 1]);
  if (c.dni[0] > in_.slice().sort().pop()) return 'od ' + krD(c.dni[0]);
  return zakresyD(c.dni);
}
let FILM = () => '';   // N400: link do filmu z okazją (jak na /okazje/) – ustawia zbuduj.js (h.film)
const film = k => k.nr ? FILM(k.nr) : '';
function warHtml(k, esc) {
  if (k.atr) return SA.linie(k, esc) + film(k);
  if (k.cz.length < 2) return k.war ? `<p class="we-w"><b>Warunki:</b> ${SW.linie(k.war, esc)}</p>` : '';
  return k.cz.map(c => { const t = [c.war, c.rez && norma(c.rez) !== norma(k.rez) ? 'Rezerwacja: ' + c.rez : ''].filter(Boolean).join(' '); return t ? `<p class="we-w"><b>Warunki ${esc(czescDni(k, c))}:</b> ${SW.linie(t, esc)}</p>` : ''; }).join('');
}
const gdzieO = (k, dzis) => k.bezD ? kiedyB(k.bezD.wyp, k.bezD.rok, k.bezD.do, dzis) : kiedyO(dniK(k), k.dni.map(d => d.g), tygK(k), null);
function haczyki(h, L, dzis) {
  if (h.film) FILM = h.film;   // karta() ze strony_weekend.js z datami, warunkami i atrybutami połączonej karty
  const nr = {}, r = new Map(L.map((k, i) => [k.id, i])), siecInne = {};
  L.filter(k => k.siec).forEach((k, _, A) => { const i = A.filter(y => y.siec === k.siec && y !== k); if (i.length) siecInne[k.id] = i.map(y => [y.id, y.miasto]); });   // „także w: …” na każdym lokalu – widać ten, który pasuje do filtrów
  L.forEach(k => { if (k.siec && !nr[k.siec]) nr[k.siec] = Object.keys(nr).length + 1; });
  return Object.assign({}, h, { siecInne, swieta: true, dzis: '', nr, icsHref: k => h.ics(k),
    kiedyTxt: k => gdzieO(k, dzis), warHtml: k => warHtml(k, h.esc),
    atr: k => ` data-h="${h.esc(godzK(k))}" data-tg="${tygK(k)}" data-gr="${GRK(k)}" data-b="${r.get(k.id)}"${k.siec ? ` data-s="${nr[k.siec]}"` : ''}${k.al.length ? ` data-al="${k.al.join(' ')}"` : ''}${k.bezD ? ` data-n="1" data-wyp="${k.bezD.wyp}" data-rok="${k.bezD.rok}" data-do="${k.bezD.do}"` : ''}` });
}
const obrazek = (L, dzis) => { const o = SW.daneObrazka(L.map(k => k.bezD ? Object.assign({}, k, { dni: [{ d: '2000-01-01' }] }) : k), true); L.forEach(k => { o[k.id].gdzie = `${k.miasto} · ${gdzieO(k, dzis)}`; }); return o; };
const uloz = (L, gm, n, dzis) => kolej(L, k => kluczD(k, dzis), SW.grupaK, gm, n);

// N413: niska karta – te same części co SW.karta (jedno źródło: zmiana karty działa w obu układach), tylko inaczej ułożone
const span = (p, kl) => p.replace(/^<p class="([^"]*)"/, `<span class="${kl || '$1'}"`).replace(/<\/p>$/, '</span>');
function kartaN(k, h) {
  const m = /^(<li [^>]*>)\n (<p class="we-r">.*?<\/p>)\n (<p class="we-kw">.*?<\/p>)\n (<h3 class="we-t">.*?<\/h3>)\n <p class="we-g">(.*?) · <span class="we-kd">(.*?)<\/span><\/p>\n([^]*)<\/li>$/.exec(SW.karta(k, h));
  if (!m) throw new Error(`W okolicy: karta ${k.id} – zmienił się układ SW.karta, popraw kartaN (strony_okolica.js, N413)`);
  const dl = / · /.test(m[6]);
  return `${m[1]}<details><summary>${h.foto ? h.foto(k) : ''}<span class="zw-c">${span(m[3])}${span(m[2])}</span>${m[4]}<span class="we-g">${m[5]} · <span class="we-k1">${krotkoO(m[6])}</span></span></summary>
 <p class="we-w we-ki"${dl ? '' : ' hidden'}><b>Kiedy:</b> <span class="we-kd">${m[6]}</span></p>
${m[7]}</details></li>`;
}
const kartaU = h => h.nowy ? kartaN : SW.karta;

// ---------- filtry (HTML) ----------
function dniHtml(L, dzis) {
  const D = [...new Set([].concat(...L.map(dniK)))].sort();
  return D.length < 2 ? '' : `<div class="ok-sort we-f we-dni ol-dni" id="we-dni" role="group" aria-label="Które dni? Możesz zaznaczyć kilka">${dniPas(D, dzis).map(([v, n]) => `<button type="button" data-d="${v}" aria-pressed="${v ? 'false' : 'true'}">${n}</button>`).join('')}</div>`;
}
function dlaHtml(L) {
  if (L.length < 2 || L.every(k => SW.zDziecmi(k) && SW.zeZnajomymi(k))) return '';
  const s2 = SW.sieci(L).siec2, W = L.filter(k => !s2.has(k.id));
  return `<div class="we-wf"><label for="we-dla">Dla kogo</label><select id="we-dla"><option value="">Dla wszystkich</option><option value="dzieci" data-n="Z dziećmi">Z dziećmi (${W.filter(SW.zDziecmi).length})</option><option value="znajomi" data-n="Ze znajomymi">Ze znajomymi (${W.filter(SW.zeZnajomymi).length})</option></select></div>`;
}
const filtry = (L, D, miasto) => { const f = miasto + dlaHtml(L); return `${dniHtml(L, D.dzis)}${f ? `<div class="we-sel ol-sel">${f}</div>` : ''}${SW.filtry(L)}`; };
// 28.12.2026 (prośba właściciela): „Czego szukasz?” – szuka w tej samej liście (indeks /okazje/szukaj.json i czekam_dopasuj.js, pobierane dopiero po dotknięciu pola); tekst człowieka tylko w polu i w adresie po „#”
const szukajHtml = (L, h) => L.length < 2 || !h.szuk ? '' : `<form class="ol-sz" id="ol-sz" role="search" action="#"><label for="we-q">Czego szukasz?</label><input id="we-q" type="search" autocomplete="off" enterkeyhint="search" maxlength="40" placeholder="np. łyżwy, basen, jarmark" data-i="${h.szuk.i}" data-j="${h.szuk.j}"${h.czekam ? ` data-cz="${h.baza}/okazje/#czekam"` : ''}><p class="pyt" id="we-szi" role="status" aria-live="polite" hidden></p></form>`;
const ileHtml = L => { const n = ileOfert(L); return `<p class="pyt we-d ol-ile" id="we-ile" role="status" aria-live="polite">${zdanieO(n, n, false)}</p>`; };
const swietaHtml = (D, h) => D.swieta ? `<p class="pyt we-ferie">${h.ikona('calendar', 'tik m')}Święta i Nowy Rok: przed wyjściem sprawdź, czy miejsce jest otwarte.</p>` : '';
const NOWE = 'Nowe oferty codziennie po 10:00. Karta znika po swoim dniu.';
const NOTA = SW.NOTA.replace(' Województwo to nie', ' Stałe promocje („co tydzień”) sprawdzamy co tydzień, w święta i ferie codziennie – firmy potrafią je wyłączyć. Województwo to nie') + ' Część miejsc i ich położenie: © autorzy OpenStreetMap (licencja ODbL). Każde z nich sprawdziliśmy na jego własnej stronie.';
const MINELY = '<section class="card" id="we-past" hidden><p class="pyt">Te oferty już minęły. Nowe codziennie po 10:00.</p></section>';
// N435: link do „Na co czekasz?” na /okazje/ (szuka też tutaj) – tylko gdy powiadomienia są włączone; pole i zapis są w jednym miejscu
const formularz = (s, h) => (h.czekam ? `<p class="pyt ol-cz"><a href="${h.baza}/okazje/#czekam">${h.ikona('bell', 'tik m')}Czekasz na konkretne miejsce? Powiadomimy Cię o promocji</a></p>\n` : '') + SW.zglosMiejsce(s, h).replace('Znasz darmowe albo tanie miejsce na weekend?', 'Znasz darmowe albo tanie miejsce?');
const znakProby = h => h.proba ? '<p class="uk-znak ol-znak">Próba: nowa zakładka „W okolicy”</p>' : '';

const pytanie = (s, tydz) => { const w = s ? ' w ' + wMiejscowniku(wojNazwa(s)) : ''; return tydz ? `Co taniej w tygodniu${w}?` : `Co robić${w} w weekend i w tygodniu?`; };
// N413: strona województwa w nowym układzie – filtry jak dotąd, niskie karty, zasady i lista miast zwinięte; linki do innych województw zwinięte na dole (linkiWoj)
const zasady = t => `<details class="zgl we-mst"><summary>Jak wybieramy oferty?</summary><p class="pyt">${t}</p></details>`;
const GRK = k => require('./strony_zwykle.js').grupa(k);   // rodzaj miejsca: lod, bas, muz… (ten sam co kolor na mapie)
const MM = () => require('./strony_mapa.js');   // dopiero przy użyciu (strony_mapa.js korzysta z tego pliku)
function stronaWojN(s, D, h0) {
  const L = D.karty.filter(k => k.woj === s), h = haczyki(h0, SW.bazowa(L), D.dzis), { esc, ikona } = h, wm = esc(wMiejscowniku(wojNazwa(s))), ST = stale(s, D);
  const st1 = x => `<li><b>${x.kw === 0 ? '0\u00a0zł' : kwota(x.kw)}</b> ${esc(x.pod || '')} – <a href="${esc(x.url)}" target="_blank" rel="noopener nofollow">${esc(x.t)}</a> (${esc(x.miasto)}; cennik sprawdzony ${dataKr(x.zrd)})</li>`;
  return `<section class="card rk-glowa">${h.okruszki}
<h1>${esc(pytanie(s, h.tydz))}</h1>
<div class="ol-w"><div class="we-sel ol-1">${SW.wyborWoj(D, h.baza, s, esc, h.sc)}</div><a class="ol-pl" id="ol-pl" href="${h.baza}${h.sc}#polska">Cała Polska</a>${h.proba ? '' : MM().mapkaHtml()}</div>${szukajHtml(L, h)}${L.length ? filtry(L, D, SW.wyborMiasta(L, esc, s)) + ileHtml(L) + swietaHtml(D, h) : `<p class="pyt we-d">Na najbliższe dni nie mamy jeszcze ofert w ${wm}. <b>Nowe oferty codziennie po 10:00.</b></p>`}${SW.INFO}</section>
${SW.wyroznione(s, D, h)}${L.length ? `<div id="we-lista"><ol class="we-l zw-l" id="we-l">\n${uloz(SW.bazowa(L), k => k.miasto, 2, D.dzis).map(k => kartaN(k, h)).join('\n')}\n</ol>${L.length > ILE_NARAZ ? WIEC : ''}</div>
${SW.PUSTO}
${MINELY}` : ''}
${ST.length ? `<section class="card" aria-labelledby="hst"><h2 id="hst">Stałe niedrogie miejsca w ${wm}</h2><p class="pyt">Dzień i godziny sprawdź u organizatora.</p><ul class="we-st">${ST.slice(0, 3).map(st1).join('')}</ul>${ST.length > 3 ? `<details class="zgl we-mst"><summary>Pokaż wszystkie (${ST.length})</summary><ul class="we-st">${ST.slice(3).map(st1).join('')}</ul></details>` : ''}</section>` : ''}
${formularz(s, h)}
<section class="card">${SW.linijkaFerii(s, D, h)}${L.length ? `<p class="pyt we-cz">${ikona('calendar', 'tik m')}<b>${NOWE}</b></p>` : ''}${h.proba ? '' : require('./strony_miasta.js').linki(s, h.baza, esc)}${zasady(esc(NOTA))}${SW.miastaZwin(s, esc)}${linkiWoj(s, h)}${h.proba ? '' : require('./strony_ramka.js').wklejWoj(s, h.baza)}</section>${h.proba ? '' : '\n' + MM().mapkaJs(s, D)}`;
}
// zwykłe linki do wszystkich województw (mapa i lista wyboru działają tylko ze skryptem)
const linkiWoj = (akt, h) => `<details class="zgl we-mst ol-wo"><summary>Wszystkie województwa</summary><p class="pyt">${WOJ.filter(w => w[1] !== akt).map(([n, w]) => `<a href="${h.baza}${h.sc}${w}/">${h.esc(n)}</a>`).join(' · ')}</p></details>`;
// h: { esc, ikona, udostepnij, baza, zglUrl, okruszki, sc (adres listy: /weekend/ albo próba), ics(k) → adres pliku, proba, tydz (strona /w-tygodniu/) }
function stronaWoj(s, D, h0) {
  if (h0.nowy) return stronaWojN(s, D, h0);
  const L = D.karty.filter(k => k.woj === s), h = haczyki(h0, SW.bazowa(L), D.dzis), { esc, ikona } = h, wm = esc(wMiejscowniku(wojNazwa(s))), ST = stale(s, D);
  const st1 = x => `<li><b>${x.kw === 0 ? '0\u00a0zł' : kwota(x.kw)}</b> ${esc(x.pod || '')} – <a href="${esc(x.url)}" target="_blank" rel="noopener nofollow">${esc(x.t)}</a> (${esc(x.miasto)}; cennik sprawdzony ${dataKr(x.zrd)})</li>`;
  return `<section class="card rk-glowa">${h.okruszki}${h.proba ? SW.zakladki('okolica', h.baza, h.sc) : ''}${znakProby(h)}
<h1>${esc(pytanie(s, h.tydz))}</h1>
${swietaHtml(D, h)}<div class="ol-w">${SW.mapaWoj(D, h.baza, s, esc, h.sc)}<a class="ol-pl" id="ol-pl" href="${h.baza}${h.sc}#polska">Cała Polska</a></div>${szukajHtml(L, h)}${L.length ? filtry(L, D, SW.wyborMiasta(L, esc, s)) + ileHtml(L) : `<p class="pyt we-d">Na najbliższe dni nie mamy jeszcze ofert w ${wm}. <b>Nowe oferty codziennie po 10:00.</b></p>`}${SW.INFO}</section>
${SW.wyroznione(s, D, h)}${L.length ? `<div id="we-lista"><ol class="we-l" id="we-l">\n${uloz(SW.bazowa(L), k => k.miasto, 2, D.dzis).map(k => SW.karta(k, h)).join('\n')}\n</ol>${L.length > ILE_NARAZ ? WIEC : ''}</div>
${SW.PUSTO}
${MINELY}` : ''}
${ST.length ? `<section class="card" aria-labelledby="hst"><h2 id="hst">Stałe niedrogie miejsca w ${wm}</h2><p class="pyt">Dzień i godziny sprawdź u organizatora.</p><ul class="we-st">${ST.slice(0, 6).map(st1).join('')}</ul>${ST.length > 6 ? `<details class="zgl we-mst"><summary>Pokaż pozostałe (${ST.length - 6})</summary><ul class="we-st">${ST.slice(6).map(st1).join('')}</ul></details>` : ''}</section>` : ''}
${formularz(s, h)}
<section class="card">${SW.linijkaFerii(s, D, h)}${L.length ? `<p class="pyt we-cz">${ikona('calendar', 'tik m')}<b>${NOWE}</b></p>` : ''}<p class="pyt rk-st">${esc(NOTA)}</p><p class="pyt">Inne województwa: <a href="${h.baza}${h.sc}#polska">Cała Polska</a>, ${WOJ.filter(w => w[1] !== s).map(([n, w]) => `<a href="${h.baza}${h.sc}${w}/">${esc(n)}</a>`).join(', ')}.</p>${SW.miastaZwin(s, esc)}${h.proba ? '' : require('./strony_ramka.js').wklejWoj(s, h.baza)}</section>`;
}
const WIEC = '\n<p class="we-wiec" id="we-wiec" hidden><button type="button" class="cta">Pokaż więcej</button></p>';

// Cała Polska: w HTML 12 kart + skrót wszystkich (filtry, liczby na mapie), treść reszty z pliku karty-<woj>.json dopiero, gdy ma się pokazać
const ZN = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789';
function polska(D, h0) {
  if (!D.karty.length) return null;
  const L = SW.bazowa(D.karty), h = Object.assign(haczyki(h0, L, D.dzis), { polska: true }), W = WOJ.map(w => w[1]), M = [...new Set(L.map(k => k.miasto))];
  const dni = [...new Set([].concat(...L.map(dniK)))].sort().slice(0, ZN.length), ob = obrazek(L, D.dzis), pliki = {}, kd = k => kluczD(k, D.dzis);
  const rek = k => [W.indexOf(k.woj), k.rodzaj[0], (SW.zDziecmi(k) ? 1 : 0) + (SW.zeZnajomymi(k) ? 2 : 0), k.bezD ? [k.bezD.wyp, k.bezD.rok, k.bezD.do] : dniK(k).map(d => ZN[dni.indexOf(d)] || '').join(''), k.siec ? h.nr[k.siec] : 0];
  L.forEach(k => { (pliki[k.woj] = pliki[k.woj] || {})[k.id] = [kartaU(h)(k, h), ob[k.id]]; });
  const b = {}, P = uloz(L.map((k, i) => [k, i]).sort((x, y) => kd(x[0]) < kd(y[0]) ? -1 : kd(x[0]) > kd(y[0]) ? 1 : x[1] - y[1]).map(x => x[0]).filter(k => !k.siec || (!b[k.siec] && (b[k.siec] = 1))), k => k.woj, 8, D.dzis).slice(0, ILE_NARAZ);   // jak w przeglądarce (raz): lokal sieci z najbliższą datą
  if (h.nowy) { const T = trzyO(L.map(k => ({ w: k.woj, r: k.rodzaj, D: dniK(k), s: k.siec || 0, k })), W, D.dzis).map(x => x.k), R = P.filter(k => !T.includes(k)); P.splice(0, P.length, ...T.concat(R).slice(0, ILE_NARAZ)); }   // N413: 3 najlepsze pierwsze
  return { html: `<ol class="we-l${h.nowy ? ' zw-l' : ''}" id="we-l">\n${P.map(k => pliki[k.woj][k.id][0]).join('\n')}\n</ol>${WIEC}`, pierwsze: P, ob: Object.fromEntries(P.map(k => [k.id, ob[k.id]])), pliki,
    skrot: { w: W, d: dni, k: L.map(rek) }, pelny: { w: W, d: dni, m: M, k: L.map(k => rek(k).concat(k.id, M.indexOf(k.miasto), k.al.join(' '), GRK(k))) } };
}
// N413: Cała Polska – najpierw województwo (lista) i mapa miejsc z całej Polski, potem 3 najlepsze oferty; filtry i cała lista po „Pokaż wszystkie” (#wszystkie) albo z linku z filtrem
function stronaPolskaN(D, h) {
  const { esc, ikona } = h, L = D.karty, P = h.pl, n = ileOfert(L);
  return `<section class="card rk-glowa ol-nowa">${h.okruszki}
<h1>${esc(pytanie('', h.tydz))}</h1>
<p class="pyt we-d">Darmowe i tanie wyjścia. Wybierz swoje województwo.</p>
<div class="mp-uk">${h.proba ? '' : `<div>${MM().mapkaHtml()}</div>`}<div class="ol-wyb"><div class="we-sel ol-1">${SW.wyborWoj(D, h.baza, '', esc, h.sc)}</div><p class="pyt we-zap" id="we-zap" hidden></p>${szukajHtml(L, h)}${L.length ? '' : '<p class="pyt we-d">Na najbliższe dni nie mamy jeszcze ofert. <b>Nowe oferty codziennie po 10:00.</b></p>'}${SW.INFO}</div></div></section>
${SW.wyroznione('', D, h)}${P ? `<div id="ol-cz" data-p="3"><section class="card ol-fil" id="ol-fil" aria-labelledby="hfi"><h2 id="hfi">Wszystkie oferty</h2>${filtry(L, D, SW.wyborMiastaPL(L, esc))}${ileHtml(L)}</section>
<div class="ol-3"><h2 class="we-sh" id="h3n">3 najlepsze oferty</h2><p class="pyt">Codziennie z innych trzech województw.</p></div>
<div id="we-lista">${P.html}</div>
<p class="ol-wsz"><a class="wszystkie" id="ol-wsz" href="#wszystkie">Pokaż wszystkie (${n})</a></p></div>
${SW.PUSTO}
${MINELY}
` : ''}${SW.terminyHtml(D, h)}${formularz('', h)}
<section class="card">${swietaHtml(D, h)}${L.length ? `<p class="pyt we-cz">${ikona('calendar', 'tik m')}<b>${NOWE}</b></p>` : ''}${h.proba ? '' : require('./strony_miasta.js').linki('', h.baza, esc)}${zasady(esc(NOTA))}${linkiWoj('', h)}</section>${h.proba ? '' : '\n' + MM().mapkaJs('', D)}`;
}
function stronaPolska(D, h) {
  if (h.nowy) return stronaPolskaN(D, h);
  const { esc, ikona } = h, L = D.karty, P = h.pl;
  return `<section class="card rk-glowa">${h.okruszki}${h.proba ? SW.zakladki('okolica', h.baza, h.sc) : ''}${znakProby(h)}
<h1>${esc(pytanie('', h.tydz))}</h1>
${swietaHtml(D, h)}${L.length ? '' : '<p class="pyt we-d">Na najbliższe dni nie mamy jeszcze ofert. <b>Nowe oferty codziennie po 10:00.</b></p>'}<div class="mp-uk">${SW.mapaPL(D, h.baza, '', esc, h.sc)}<div><div class="we-sel ol-1">${SW.wyborWoj(D, h.baza, '', esc, h.sc)}</div><p class="pyt we-zap" id="we-zap" hidden></p>${szukajHtml(L, h)}${L.length ? filtry(L, D, SW.wyborMiastaPL(L, esc)) + ileHtml(L) : ''}${SW.INFO}</div></div></section>
${SW.wyroznione('', D, h)}${P ? `<div id="we-lista">${P.html}</div>
${SW.PUSTO}
${MINELY}
` : ''}<section class="card" aria-labelledby="hwl"><h2 id="hwl">Województwa</h2><ul class="we-wl">${WOJ.map(([n, s]) => `<li><a href="${h.baza}${h.sc}${s}/">${ikona('map-pin', 'tik m')}<span>${esc(n)}</span></a></li>`).join('')}</ul></section>
${SW.terminyHtml(D, h)}${formularz('', h)}
<section class="card">${L.length ? `<p class="pyt we-cz">${ikona('calendar', 'tik m')}<b>${NOWE}</b></p>` : ''}<p class="pyt rk-st">${esc(NOTA)}</p></section>`;
}

// ---------- przeglądarka ----------
// OP = window.ILE_OKOL: { sc: adres listy, u: przedrostek plików karty-<woj>.json, v: wersja, sk: adres skrótu Polski (strona województwa – liczby na mapie po filtrach), st: 'tydzien' | '', we: 1 = link z posta „na weekend” zaznacza weekend }
function przegladarka(NAR) {
  var KL = 'ile_weekend_woj_v1', OP = window.ILE_OKOL, PL = window.ILE_KARTY, g = function (i) { return document.getElementById(i); }, all = function (q, e) { return [].slice.call((e || document).querySelectorAll(q)); };
  var dz = new Intl.DateTimeFormat('sv-SE', { timeZone: 'Europe/Warsaw' }).format(new Date()), ZN = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789', RR = { d: 'darmo', t: 'taniej', n: 'niedroga' }, RN = { darmo: 'darmo', taniej: 'promocje', niedroga: 'niedrogie' }; /*N*/var ZW = window.ILE_ZW; if (ZW) RN.zwykla = 'zwykle'; /*-N*/
  var s = g('we-woj'), msc = g('we-msc'), dla = g('we-dla'), dn = g('we-dni'), inf = g('we-inf'), nied = g('we-nied'), wc = g('we-wiec'), z0 = g('we-0f'), OL = g('we-l'), zi = g('we-ile'), f = all('#we-f button');
  var kmF = window.ILE_KM || null, fm = null, fg = '', fv = '', fd = '', dS = {}, pin = '', lim = NAR, odk = {}, pliki = {}, tura = 0, SK = null, B = [], byId = {}, akt = s && s.value;
  var wj = '', H1 = document.querySelector('h1'), h10 = H1 && H1.textContent;   // wj = województwo wybrane przez przesunięcie mapy (tylko strona całej Polski)
  var sz = g('we-q'), szi = g('we-szi'), fs = null, fq = '', IX = null/*N*/, KAL = null/*-N*/;   // fs = id kart pasujących do hasła (null = bez szukania)
  function od(D) { return D.filter(function (x) { return x >= dz; }); }
  /*N*/
  var cz = g('ol-cz'), wsz = false;   // Cała Polska: wsz = cała lista z filtrami, inaczej 3 najlepsze; na stronie województwa zawsze cała lista
  function pelny() { return !cz || !PL || wsz || !!pin || !!wj || !!kmF || wyb().length > 0 || !!fv || !!fd || !!fs || !!fg || !!fm || !!(msc && msc.value); }
  function krotki(k) { var a = k.el.querySelector('.we-k1'), b = k.el.querySelector('.we-ki'); if (a && k.kd) { a.textContent = krotkoO(k.kd); b.hidden = k.kd.indexOf(' · ') < 0; } }
  /*-N*/
  function zyje(k) { return zyjeO(k, dz); }
  function wDniu(k, d) { return k.n ? k.n[0] > 0 && d >= plusD(dz, k.n[0]) : k.D.indexOf(d) >= 0; }
  function zSkrotu(P) { return P.k.map(function (x) { var bz = typeof x[3] !== 'string'; return { n: bz ? x[3] : null, w: P.w[x[0]], r: RR[x[1]], z: x[2] & 1, a: x[2] & 2, D: bz ? [] : od(x[3].split('').map(function (c) { return P.d[ZN.indexOf(c)]; })), s: x[4], q: x[1] === 'n' ? 1 : 0, id: x[5], m: P.m && P.m[x[6]], al: x[7] || '', g: x[8] || '', el: null }; }); }
  var EL = all('.we-k'), L = PL ? zSkrotu(PL) : EL.map(function (e) { var d = e.dataset; return { n: d.n ? [+d.wyp, +d.rok, d.do] : null, id: d.id, w: akt, m: d.miasto, r: d.rodzaj, z: +d.z, a: +d.a, q: +d.q, D: od(d.dni.split(' ')), s: +d.s || 0, al: d.al || '', g: d.gr, b: +d.b, el: e }; }).sort(function (a, b) { return a.b - b.b; });
  L.forEach(function (k) { [k.id].concat(k.al ? k.al.split(' ') : []).forEach(function (i) { byId[i] = byId[i] || k; }); }); EL.forEach(function (e) { byId[e.dataset.id].el = e; });
  var ile0 = L.length; L = L.filter(function (k) { if (zyje(k)) return true; if (k.el) k.el.hidden = true; return false; });
  if (PL) SK = L; if (ile0 && !L.length && g('we-past')) { g('we-past').hidden = false; if (zi) zi.hidden = true; }
  var DD = Object.keys(L.reduce(function (a, k) { k.D.forEach(function (d) { a[d] = 1; }); return a; }, {})).sort(), WK = weekendD(DD, dz), TY = tydzienD(DD), DK = DD;
  /*N*/if (OP.kal && DD.length) DK = pelneDni(dz, [koniecM(dz, 2), DD[DD.length - 1]].sort()[1]);/*-N*/
  // --- wybór dni ---
  function wyb() { return DK.filter(function (d) { return dS[d]; }); }
  function takie(A) { var W = wyb(); return A.length > 0 && W.join() === A.join(); }
  function ustaw(A) { dS = {}; A.forEach(function (d) { if (DK.indexOf(d) >= 0) dS[d] = true; }); }
  function dniAdres() { var W = wyb(); return !W.length ? '' : takie(WK) ? 'weekend' : takie(TY) ? 'tydzien' : takie([dz]) ? 'dzis' : takie([plusD(dz, 1)]) ? 'jutro' : W.join(','); }
  function dniZ(v) { return v === 'weekend' ? WK : v === 'tydzien' ? TY : v === 'dzis' ? [dz] : v === 'jutro' ? [plusD(dz, 1)] : v.split(','); }
  // --- warunki, liczby ---
  function maD(k) { var i, a = false; for (i in dS) if (dS[i]) { a = true; if (wDniu(k, i)) return true; } return !a; }
  function maK(k, v) { return !v || (',' + v + ',').indexOf(',' + k.r + ',') >= 0; }   // v = jedna albo kilka kategorii po przecinku (1.01.2027: można zaznaczyć kilka naraz)
  function bezZ(v) { return v.split(',').filter(function (x) { return x !== 'zwykla'; }).join(); }
  function maO(k, v) { return !v || (v === 'dzieci' ? k.z : k.a); }
  function maG(x) { return !fg || (',' + fg + ',').indexOf(',' + x + ',') >= 0; }   // rodzaje miejsc kliknięte w legendzie mapy (1.01.2027)
  function wS(k) { return maG(k.g) && (!fm || !!fm[k.id]) && wT(k); }   // fm = id ofert w widocznej części mapy (null = cała mapa)
  function wT(k) { return !fs || !!fs[k.id] || !!k.al && k.al.split(' ').some(function (i) { return fs[i]; }); }
  function wM(k, o) { return wS(k) && wMi(k, o); }
  function wMi(k, o) { return (!wj || k.w === wj) && (!o || !o.value || ('|' + o.dataset.m + '|').indexOf('|' + k.m + '|') >= 0); }
  function opc() { return msc && msc.value ? msc.options[msc.selectedIndex] : null; }
  function raz(A, bezO) { return razO(A, bezO ? {} : odk); }   // sieć w kilku miastach liczy się raz: pierwszy lokal, który pasuje do filtrów
  function licz(fn) { return raz(L.filter(fn)).length; }
  function mapa() { if (!SK) return; var c = {}, A = SK.filter(function (k) { return wS(k) && maD(k) && maO(k, fd) && maK(k, fv); }), P = {}, n; A.forEach(function (k) { (P[k.w] = P[k.w] || []).push(k); });
    function ileW(w) { return (w === 'polska' ? raz(A, 1).length : raz(P[w] || [], 1).length)/*N*/ + (ZW ? ZW.woj(w, { v: fv, g: fg, fm: fm, kto: fd, q: fs ? fq : '', dni: wyb().length }, akt) : 0)/*-N*/; }
    all('.mp').forEach(function (m) { var T = all('.mp-t text', m); all('svg a', m).forEach(function (a, i) { n = ileW(a.dataset.w); c[a.dataset.w] = n; a.setAttribute('aria-label', a.dataset.n + ', ' + (n ? n + ' ' + odmO(n) : 'oferty wkrótce')); var t = T[i].querySelector('.mp-n'); if (t) t.textContent = n || ''; }); });
    if (s) [].forEach.call(s.options, function (o) { o.textContent = o.textContent.replace(/ \(\d+\)$/, '') + ' (' + ileW(o.value) + ')'; }); }
  function przelicz(n) { var o = opc(), all0 = licz(function (k) { return wMi(k, o); });
    f.forEach(function (b) { var c = licz(function (k) { return wM(k, o) && maD(k) && maO(k, fd) && maK(k, b.dataset.f); }), i = b.querySelector('i'); if (i) i.textContent = '(' + c + ')'; b.classList.toggle('we-zero', !c); });
    if (dla) [].forEach.call(dla.options, function (x) { if (x.value) x.textContent = x.dataset.n + ' (' + licz(function (k) { return wM(k, o) && maD(k) && maO(k, x.value) && maK(k, fv); }) + ')'; });
    if (msc) [].forEach.call(msc.options, function (x) { if (!x.value) return; x.textContent = x.dataset.n + ' (' + licz(function (k) { return wM(k, x) && maD(k) && maO(k, fd) && maK(k, fv); }) + ')'; if (PL) x.hidden = !!wj && !L.some(function (k) { return wMi(k, x); }); });
    B.forEach(function (b) { var v = b.dataset.d, A = v === 'weekend' ? WK : [v]; b.setAttribute('aria-pressed', (v ? A.every(function (d) { return dS[d]; }) : !wyb().length) ? 'true' : 'false');
      if (v) b.classList.toggle('we-zero', !L.some(function (k) { return wM(k, o) && maO(k, fd) && maK(k, bezZ(fv)) && A.some(function (d) { return wDniu(k, d); }); })); });
    if (zi) zi.textContent = zdanieO(n, all0, !!(wyb().length || fv || fd || fs || fg || fm)); if (nied) nied.hidden = fv !== 'niedroga'; mapa(); /*N*/if (KAL) KAL(); /*-N*/}
  /*N*/
  function zwykle(m, pln) { if (ZW) ZW.odswiez({ v: fv, g: fg, fm: fm, kto: fd, q: fs ? fq : '', W: wj, dni: wyb().length, M: opc() ? opc().dataset.m.split('|') : null, m: m, lim: lim, ws: licz(function (k) { return wM(k, opc()) && maD(k) && maO(k, fd); }), all: licz(function (k) { return wMi(k, opc()); }), pln: pln, sa: L.length, PL: !!PL }); }
  /*-N*/
  /*N*/function naMape() { if (!g('mk')) return; var x = {}, o = opc(), w0 = wj, g0 = fg, m0 = fm; fm = null; wj = fg = ''; L.forEach(function (k) { if (wM(k, o) && maD(k) && maO(k, fd) && maK(k, fv)) x[k.id] = 1; }); wj = w0; fg = g0; fm = m0; if (ZW) ZW.na(x); if (!fv && !fd && !fs && !wyb().length) x['*'] = o ? o.dataset.m.split('|') : 1; if (!fs && (!fv || (',' + fv + ',').indexOf(',zwykla,') >= 0)) x['*s'] = o ? o.dataset.m.split('|') : 1; widokInf(); window.ILE_MAPKA_ID = x; window.ILE_MAPKA_G = fg; if (window.ILE_MAPKA) window.ILE_MAPKA.ustaw(x);
    // rodzaj, który mamy tylko na mapie (np. park rozrywki poza sezonem): lista jest pusta, mapa nie
    if (z0) z0.firstElementChild.textContent = fg && window.ILE_MAPKA && window.ILE_MAPKA.ile() ? 'Te miejsca są tylko na mapie.' : 'Brak ofert dla tych filtrów.'; }
  // człowiek przybliżył albo przesunął mapę: lista pokazuje tylko to, co na niej widać (uwaga właściciela 1.01.2027)
  window.ILE_WIDOK = function (x) { var a = fm ? Object.keys(fm).sort().join() : '', b = x ? Object.keys(x).sort().join() : ''; if (!fm === !x && a === b) return; fm = x; odN(); };
  function widokInf() { var p = g('we-wid'), b; if (!p) { if (!fm || !zi) return; p = document.createElement('p'); p.id = 'we-wid'; p.className = 'pyt we-d'; p.appendChild(document.createTextNode('To oferty z widocznej części mapy. ')); b = document.createElement('button'); b.type = 'button'; b.textContent = 'Pokaż całą mapę'; b.addEventListener('click', function () { bezW(); odN(); }); p.appendChild(b); zi.parentNode.insertBefore(p, zi.nextSibling); } p.hidden = !fm; p.firstChild.nodeValue = kmF ? 'Od najbliższego. To oferty z widocznej części mapy. ' : 'To oferty z widocznej części mapy. '; p.lastChild.hidden = !!kmF; }
  // „Blisko mnie”: f(id) = odległość w km (liczy mapa w telefonie), null = zwykła kolejność
  window.ILE_BLISKO = function (x) { kmF = window.ILE_KM = x; if (x && PL) ustawW(''); odN(); };
  function bezW() { if (!fm || kmF) return; fm = null; if (window.ILE_MAPKA) window.ILE_MAPKA.calosc(); }
  window.ILE_ODS = function () { pokaz(); };   // doczytane zwykłe ceny (strony_zwykle.js)
  window.ILE_RODZ = function (x) { var A = fg ? fg.split(',') : [], i = A.indexOf(x); if (!x) A = []; else if (i < 0) A.push(x); else A.splice(i, 1); fg = A.sort().join(); odN(); adres(); };/*-N*/
  /*N*/function ustawW(w) { wj = w; var o = s && [].filter.call(s.options, function (x) { return x.value === (w || 'polska'); })[0]; if (o) s.value = o.value; if (msc && opc() && w && !L.some(function (k) { return wMi(k, opc()); })) msc.value = '';
    if (H1) { var n = w && o ? o.textContent.replace(/ \(\d+\)$/, '').replace(/ie$/, 'im') : ''; H1.textContent = !n ? h10 : /^Co robić/.test(h10) ? h10.replace(/^Co robić/, 'Co robić w ' + n) : h10.replace(/\?$/, ' w ' + n + '?'); } }
  if (PL) window.ILE_WOJ = function (w) { ustawW(w); wsz = true; odN(); adres(); };
  else window.ILE_WOJ_IDZ = function (w, m) { var u = cel0('polska').split('#'); location.href = u[0] + '#' + [w ? 'woj=' + w : 'polska'].concat(hasz(true).slice(1) || []).concat(m).join('&'); };/*-N*/
  // --- treść karty: najbliższy dzień z wybranych (tekst, przypomnienie) ---
  function godziny(k) { var e = k.el.dataset, h = (e.h || '').split('|'), W = e.dni.split(' '); return k.D.map(function (d) { return h.length > 1 ? h[W.indexOf(d)] : h[0]; }); }
  function opisz(k) { var e = k.el.querySelector('.we-kd'); if (k.n) { k.kd = kiedyB(k.n[0], k.n[1], k.n[2], dz); if (e) e.textContent = k.kd; return; } if (e) e.textContent = k.kd = kiedyO(k.D, godziny(k), k.el.dataset.tg, dS);
    var a = k.el.querySelector('.we-ics'), W = wyb(), d = k.D.filter(function (x) { return !W.length || dS[x]; })[0] || k.D[0], m = /(\d{1,2}):(\d\d)(?:–(\d{1,2}):(\d\d))?/.exec(godziny(k)[k.D.indexOf(d)] || ''), p = function (x) { return ('0' + x).slice(-2); }, c = d.replace(/-/g, '');
    if (!a) return; a._d = m ? [c + 'T' + p(m[1]) + m[2] + '00', (m[3] && +(m[3] + m[4]) <= +(m[1] + m[2]) ? plusD(d, 1).replace(/-/g, '') : c) + 'T' + (m[3] ? p(m[3]) + m[4] : p(Math.min(23, +m[1] + 2)) + m[2]) + '00'] : [c, plusD(d, 1).replace(/-/g, '')];
    if (a.dataset.g) a.dataset.g = a.dataset.g.replace(/dates=[^&]*/, 'dates=' + a._d.join('/')); }
  function pobierz(w) { if (!pliki[w]) { pliki[w] = fetch(OP.u + 'karty-' + w + '.json?v=' + OP.v).then(function (r) { if (!r.ok) throw 0; return r.json(); }); pliki[w].catch(function () { delete pliki[w]; }); } return pliki[w]; }
  function pokaz(po) { if (!OL) return; var o = opc(), t = ++tura, wy = wyb(), bl = function (k) { return k.n ? (wy.length ? wy.filter(function (d) { return wDniu(k, d); })[0] : k.n[0] ? plusD(dz, k.n[0]) : '9999') : wy.length ? k.D.filter(function (d) { return dS[d]; })[0] : k.D[0]; };
    var W = raz(L.filter(function (k) { return wM(k, o) && maD(k) && maO(k, fd) && maK(k, fv); }).map(function (k, i) { return [bl(k), i, k]; }).sort(function (a, b) { return a[0] < b[0] ? -1 : a[0] > b[0] ? 1 : a[1] - b[1]; }).map(function (x) { return x[2]; })), m = W.length;
    var kr = PL && !o, U = kolej(W, bl, function (k) { return k.q; }, kr ? function (k) { return k.w; } : function (k) { return k.m; }, kr ? 8 : 2);
    /*N*/if (kmF) U = W.slice().sort(function (a, b) { return kmF(a.id) - kmF(b.id); });/*-N*/
    if (pin) U = U.filter(function (k) { return k.id === pin; }).concat(U.filter(function (k) { return k.id !== pin; }));
    /*N*/
    var pln = pelny(); if (!pln) U = trzyO(L, PL.w, dz);
    /*-N*/
    var V = U.slice(0, lim); przelicz(m);
    function koniec(blad) { /*N*/if (ZW) ZW.wyjmij(); /*-N*/V = V.filter(function (k) { return k.el; }); OL.classList.remove('we-lad'); var od = {}; V.forEach(function (k, j) { od[k.id] = 1; opisz(k); /*N*/krotki(k); /*-N*/if (OL.children[j] !== k.el) OL.insertBefore(k.el, OL.children[j] || null); k.el.hidden = false; });
      [].forEach.call(OL.children, function (e) { if (!od[e.dataset.id]) e.hidden = true; }); if (z0) { z0.hidden = m > 0 || !L.length; pusto(m); }
      if (wc) { wc.hidden = !blad && m <= lim; wc.firstChild.textContent = blad ? 'Spróbuj jeszcze raz' : 'Pokaż więcej (' + (m - lim) + ')'; } if (blad && inf) { inf.textContent = 'Nie udało się wczytać ofert. Sprawdź internet.'; inf.hidden = false; } /*N*/if (cz) { cz.dataset.p = pln ? '' : '3'; if (!pln && wc) wc.hidden = !blad; g('ol-wsz').textContent = 'Pokaż wszystkie (' + m + ')'; } zwykle(m, pln); naMape(); /*-N*/if (po) po(); }
    var br = {}; V.forEach(function (k) { if (!k.el) br[k.w] = 1; }); br = Object.keys(br); if (!br.length) return koniec();
    OL.classList.add('we-lad'); if (wc) wc.firstChild.textContent = 'Wczytuję…';
    Promise.all(br.map(pobierz)).then(function (R) { if (t !== tura) return; V.forEach(function (k) { if (k.el) return; var x = R[br.indexOf(k.w)][k.id]; if (!x) return; var d = document.createElement('ol'); d.innerHTML = x[0]; k.el = d.firstElementChild; (window.ILE_WEEKEND = window.ILE_WEEKEND || {})[k.id] = x[1]; }); koniec(); }).catch(function () { if (t === tura) koniec(true); }); }
  // --- „Czego szukasz?”: hasło nigdzie nie jest wysyłane, dopasowanie w przeglądarce (ten sam kod co „Na co czekasz?”) ---
  function pusto(m) { var p = g('we-0s'), a; if (szi && fs) { szi.textContent = m ? (PL ? 'Lista jest niżej: ' + m + ' ' + odmO(m) + '.' : '') : 'Nic nie znaleźliśmy.'; szi.hidden = !szi.textContent; }
    if (!sz) return; if (!p) { p = document.createElement('p'); p.id = 'we-0s'; p.className = 'pyt'; z0.insertBefore(p, z0.lastElementChild); } p.textContent = ''; p.hidden = !fs || m > 0; if (p.hidden) return;
    if (!PL) { a = document.createElement('a'); a.href = cel0('polska'); a.textContent = 'Szukaj „' + fq + '” w całej Polsce'; p.appendChild(a); }
    if (sz.dataset.cz) { if (!PL) p.appendChild(document.createElement('br')); a = document.createElement('a'); a.href = sz.dataset.cz; a.textContent = 'Powiadom mnie, gdy pojawi się promocja'; p.appendChild(a); } }
  function indeks() { if (!IX) { IX = Promise.all([fetch(sz.dataset.i).then(function (r) { if (!r.ok) throw 0; return r.json(); }), window.ILE_DOPASUJ ? 1 : new Promise(function (ok, zle) { var e = document.createElement('script'); e.src = sz.dataset.j; e.onload = ok; e.onerror = zle; document.head.appendChild(e); })]).then(function (R) { return R[0]; }); IX.catch(function () { IX = null; }); } return IX; }
  function bezS() { fs = null; fq = ''; if (szi) szi.hidden = true; }
  function szuk(zapis) { var q = sz.value.replace(/\s+/g, ' ').trim(); if (q === fq && (fs || !q)) return; if (q.length < 2) { if (fs) { bezS(); odN(); if (zapis) adres(); } return; }
    indeks().then(function (X) { if (sz.value.replace(/\s+/g, ' ').trim() !== q) return; var D = window.ILE_DOPASUJ, W = D.slowa(q), R = D.szukaj(q, X.k, X, dz);
      if (!R.length) R = X.k.filter(function (k) { var T = D.slowa(k.t + ' ' + k.o + ' ' + k.m); return W.length && W.every(function (w) { return T.some(function (x) { return D.toSamo(w, x) || w.length > 3 && x.indexOf(w) === 0; }); }); });
      /*N*/bezW(); /*-N*/fs = {}; fq = q; R.forEach(function (k) { fs[k.i] = 1; }); odN(); if (zapis) adres(); }, function () { szi.textContent = 'Nie udało się wczytać wyszukiwarki. Sprawdź internet i spróbuj jeszcze raz.'; szi.hidden = false; }); }
  function odN() { lim = NAR; pin = ''; if (inf) inf.hidden = true; pokaz(); }
  // --- adres po „#”: miasto, rodzaj, dla, dni (bez zapisu w przeglądarce) ---
  function hasz(bezM) { var h = [], d = dniAdres(); if (!bezM && wj) h.push('woj=' + wj); if (!bezM && msc && msc.value) h.push('miasto=' + msc.value); if (fq) h.push('szukaj=' + encodeURIComponent(fq)); if (fv) h.push('rodzaj=' + fv.split(',').map(function (x) { return RN[x]; }).join()); if (fg) h.push('miejsca=' + fg); if (fd) h.push('dla=' + fd); if (d) h.push('dni=' + d); return h.length ? '#' + h.join('&') : ''; }
  function adres() { try { history.replaceState(null, '', location.pathname + location.search + (hasz() || (start().length ? '#dni=wszystkie' : /*N*/cz ? '#wszystkie' : /*-N*/''))); } catch (e) {} }
  function rodz(v) { fv = v; f.forEach(function (x) { var d = x.dataset.f; x.setAttribute('aria-pressed', (d ? (',' + v + ',').indexOf(',' + d + ',') >= 0 : !v) ? 'true' : 'false'); }); }
  // klik dokłada albo zdejmuje kategorię; wszystkie zaznaczone = „Wszystkie”
  function rodzKlik(d) { if (!d) return rodz(''); var A = f.map(function (x) { return x.dataset.f; }).filter(function (x) { return x && (x === d) !== ((',' + fv + ',').indexOf(',' + x + ',') >= 0); }); rodz(A.length === f.length - 1 ? '' : A.join()); }
  function kto(v) { fd = v; if (dla) dla.value = v; }
  function start() { return OP.st === 'tydzien' ? TY : OP.we && /[?&]z=(fbweekend|tgkanal|organizator|grupa)(&|$)/.test(location.search) ? WK : []; }   // /w-tygodniu/ = dni pon.–pt.; link z posta „na weekend” = najbliższy weekend
  function idz(id) { var k = byId[id]; if (!k || !zyje(k)) return false; dS = {}; fg = ''; /*N*/if (fm && !fm[k.id]) bezW(); /*-N*/odk[k.id] = 1; rodz(''); kto(''); if (sz) { sz.value = ''; bezS(); } if (msc && !wM(k, opc())) msc.value = ''; lim = NAR; pin = k.id; if (inf) inf.hidden = true; mapa(); pokaz(function () { /*N*/var de = k.el && k.el.querySelector('details'); if (de) de.open = true; /*-N*/if (k.el) k.el.scrollIntoView({ block: 'start' }); }); return true; }
  function zAdresu() { var h = location.hash, P = {}, o, v; if (/^#w-/.test(h)) { if (idz(h.slice(3))) return; h = ''; }
    h.slice(1).split('&').forEach(function (x) { var i = x.indexOf('='); if (i > 0) try { v = decodeURIComponent(x.slice(i + 1)); P[x.slice(0, i)] = /^(dni|szukaj|rodzaj|miejsca)$/.test(x.slice(0, i)) ? v : slug(v); } catch (e) { P[x.slice(0, i)] = ''; } });
    var r = (P.rodzaj || '').toLowerCase().split(','), ro = f.map(function (b) { return b.dataset.f; }).filter(function (x) { return x && (r.indexOf(RN[x]) >= 0 || r.indexOf(x) >= 0); }); rodz(ro.length === f.length - 1 ? '' : ro.join()); kto(dla && (P.dla === 'dzieci' || P.dla === 'znajomi') ? P.dla : '');
    /*N*/if (PL) { var nw = P.woj && s && [].some.call(s.options, function (x) { return x.value === P.woj && x.value !== 'polska'; }) ? P.woj : ''; if (nw !== wj || nw) ustawW(nw); if (window.ILE_MAPKA && window.ILE_MAPKA.woj) window.ILE_MAPKA.woj(nw); }/*-N*/
    /*N*/bezW(); /*-N*/fg = (P.miejsca || '').split(',').filter(function (x) { return /^(lod|bas|muz|kin|dzi|kre|zoo|prz|pod|wie|nar|inn)$/.test(x); }).sort().join();
    ustaw('dni' in P ? dniZ(P.dni) : start());
    /*N*/
    wsz = h === '#wszystkie' || /=/.test(h) || start().length > 0;
    /*-N*/
    if (sz) { v = (P.szukaj || '').slice(0, 40); if (v !== fq) { sz.value = v; bezS(); if (v) szuk(); } }
    v = P.miasto; o = msc && v && [].filter.call(msc.options, function (y) { return y.value === v; })[0]; if (msc) msc.value = o ? v : ''; odN();
    if ('miasto' in P && !o && inf && L.length && !L.every(function (k) { return slug(k.m) === v; })) { inf.textContent = PL ? 'Tego miasta nie ma na liście większych miast. Wybierz województwo – tam są też mniejsze miejscowości.' : BRAK_MIASTA; inf.hidden = false; } /*N*/if (cz && h === '#wszystkie') g('ol-fil').scrollIntoView(); /*-N*/}
  // --- zdarzenia ---
  function cel(v) { try { localStorage.setItem(KL, v); } catch (e) {} return cel0(v); }
  function cel0(v) { var q = /[?&](z=[a-z]{2,12})(&|$)/i.exec(location.search); return (document.body.dataset.baza || '') + OP.sc + (v === 'polska' ? '' : v + '/') + (q ? '?' + q[1] : '') + (!L.length ? (/^#[a-z]+=/.test(location.hash) ? location.hash.replace(/([#&])miasto=[^&]*&?/, '$1') : '') : hasz(true) || (start().length ? '#dni=wszystkie' : '')); }
  if (s) s.addEventListener('change', function () { if (s.value) location.href = cel(s.value); });
  all('.mp a').forEach(function (a) { a.addEventListener('click', function () { a.setAttribute('href', cel(a.dataset.w)); }); });
  var zp = g('we-zap'); if (zp) { var w0 = ''; try { w0 = localStorage.getItem(KL) || ''; } catch (e) {} var o0 = s && w0 !== 'polska' && [].filter.call(s.options, function (x) { return x.value === w0; })[0];
    if (o0) { var a0 = document.createElement('a'); a0.href = (document.body.dataset.baza || '') + OP.sc + w0 + '/'; a0.textContent = 'Twoje województwo: ' + o0.textContent.replace(/ \(\d+\)$/, '') + ' →'; zp.textContent = ''; zp.appendChild(a0); zp.hidden = false; a0.addEventListener('click', function () { a0.href = cel(w0); }); } }
  // N409: „Cała Polska” na stronie województwa = wybór człowieka (przy następnym wejściu znów cała Polska); filtry przechodzą
  var pl = g('ol-pl'); if (pl) pl.addEventListener('click', function () { var c = cel('polska'); pl.href = c.indexOf('#') < 0 ? c + '#polska' : c; });
  var mz = document.querySelector('.ol-w .mp-z'); if (mz && OP.sk) mz.addEventListener('toggle', function () { if (mz.open && !SK) fetch(OP.sk).then(function (r) { return r.json(); }).then(function (P) { SK = zSkrotu(P).filter(zyje); mapa(); }).catch(function () {}); });
  if (dn) { if (DD.length < 2) dn.hidden = true; else { dn.innerHTML = ''; dniPas(DD, dz)/*N*/.filter(function () { return !OP.kal; })/*-N*/.forEach(function (x) { var b = document.createElement('button'); b.type = 'button'; b.dataset.d = x[0]; b.textContent = x[1]; dn.appendChild(b); B.push(b);
    b.addEventListener('click', function () { var v = x[0], A = v === 'weekend' ? WK : [v], wl = v && A.every(function (d) { return dS[d]; }); if (!v) dS = {}; else A.forEach(function (d) { dS[d] = !wl; }); odN(); adres(); }); }); /*N*/if (OP.kal) KAL = kalendarz(dn, DK, dz, { ost: DD[DD.length - 1], zw: function () { return [].some.call(document.querySelectorAll('.zc-k'), function (k) { return maG(k.getAttribute('data-g')); }) && (!fv || (',' + fv + ',').indexOf(',zwykla,') >= 0); }, jest: function (d) { return !!dS[d]; }, ile: function (d) { var o = opc(); return licz(function (k) { return wM(k, o) && maO(k, fd) && maK(k, bezZ(fv)) && wDniu(k, d); }); }, klik: function (d) { dS[d] = !dS[d]; odN(); adres(); }, czysc: function () { dS = {}; odN(); adres(); } }); /*-N*/} }
  f.forEach(function (b) { b.addEventListener('click', function () { rodzKlik(b.dataset.f); odN(); adres(); }); });
  if (sz) { var czS = 0; sz.addEventListener('focus', function () { indeks().catch(function () {}); }); sz.addEventListener('input', function () { clearTimeout(czS); czS = setTimeout(function () { szuk(1); }, 350); });
    g('ol-sz').addEventListener('submit', function (e) { e.preventDefault(); clearTimeout(czS); szuk(1); sz.blur(); }); }
  if (dla) dla.addEventListener('change', function () { kto(dla.value); odN(); adres(); });
  if (msc) msc.addEventListener('change', function () { /*N*/bezW(); /*-N*/odN(); adres(); });
  if (wc) wc.firstChild.addEventListener('click', function () { var p = {}; all('.we-k:not([hidden])').forEach(function (e) { p[e.id] = 1; }); if (inf) inf.hidden = true; if (all('.we-k:not([hidden])').length + all('#we-l .zc-k').length >= lim) lim += NAR;
    pokaz(function () { var n = all('.we-k:not([hidden])').filter(function (e) { return !p[e.id]; })[0]; if (n) { n.tabIndex = -1; n.focus({ preventScroll: true }); } }); });
  if (g('we-wsz')) g('we-wsz').addEventListener('click', function () { dS = {}; fg = ''; /*N*/bezW(); /*-N*/rodz(''); kto(''); if (msc) msc.value = ''; if (sz) { sz.value = ''; bezS(); } odN(); adres(); });
  if (OL) OL.addEventListener('click', function (e) { var a = e.target.closest('[data-pokaz]'), c = e.target.closest('.we-ics'), b = e.target.closest('.we-obr,.we-zap');
    if (a) { if (idz(a.dataset.pokaz)) { e.preventDefault(); try { history.replaceState(null, '', location.pathname + location.search + '#w-' + a.dataset.pokaz); } catch (x) {} } return; }
    if (c && c._d && !e.defaultPrevented && !e.ctrlKey && !e.metaKey && window.fetch) { e.preventDefault();   // plik .ics na wybrany dzień (z pliku serwera – ta sama treść, inna data)
      fetch(c.href).then(function (r) { if (!r.ok) throw 0; return r.text(); }).then(function (t) { var d = c._d, x = function (n, v) { t = t.replace(new RegExp('^' + n + '[;:].*$', 'm'), n + (v.length > 8 ? ';TZID=Europe/Warsaw:' : ';VALUE=DATE:') + v); }; x('DTSTART', d[0]); x('DTEND', d[1]);
        t = t.replace(/^TRIGGER:.*$/m, 'TRIGGER:' + (d[0].length > 8 ? '-PT3H' : 'PT8H')); var u = URL.createObjectURL(new Blob([t], { type: 'text/calendar' })), l = document.createElement('a'); l.href = u; l.download = c.getAttribute('download'); document.body.appendChild(l); l.click(); l.remove(); setTimeout(function () { URL.revokeObjectURL(u); }, 4000); }).catch(function () { location.href = c.href; }); return; }
    if (!b) return; var k = byId[b.closest('.we-k').dataset.id], d = (window.ILE_WEEKEND || {})[k.id]; if (!d || !window.ILE_OBRAZ) return;
    var o = window.ILE_OBRAZ.zWeekendu(Object.assign({}, d, { gdzie: k.m + ' · ' + k.kd })), m = { msg: k.el.querySelector('.we-msg'), tekst: 'W okolicy:' }; if (b.classList.contains('we-zap')) window.ILE_OBRAZ.zapisz(o, m); else window.ILE_OBRAZ.wyslij(o, m); });
  if (L.length) { zAdresu(); window.addEventListener('hashchange', zAdresu); }
  FORM(g);
}
// formularz „Znasz darmowe albo tanie miejsce?” → Worker /zgloszenie (rodzaj miejsce) – jak w strony_weekend.js
function FORM(g) { var fw = g('fwe'); if (!fw) return; var t0 = Date.now(), ms = g('we-ms'), bt = g('we-bt');
  fw.addEventListener('submit', function (e) { e.preventDefault(); var d = { rodzaj: 'miejsce', woj: fw.dataset.woj || '', miasto: g('we-mi').value.trim(), nazwa: g('we-na').value.trim(), link: g('we-ln').value.trim(), opis: g('we-op').value.trim(), strona: location.origin + location.pathname, www: g('we-www').value, ms: Date.now() - t0 };
    var zle = !d.miasto ? ['Wpisz miasto albo gminę.', 'we-mi'] : !d.nazwa ? ['Wpisz nazwę miejsca.', 'we-na'] : (!d.link && !d.opis) ? ['Dodaj link albo krótki opis.', 'we-op'] : null;
    if (zle) { ms.textContent = zle[0]; ms.className = 'pmsg zle'; g(zle[1]).focus(); return; } bt.disabled = true; ms.className = 'pmsg'; ms.textContent = 'Wysyłam…';
    fetch(fw.dataset.url, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(d) }).then(function (r) { return r.json().catch(function () { return { ok: false }; }); })
      .then(function (j) { ms.textContent = j.tekst || (j.ok ? 'Dzięki! Sprawdzimy to miejsce.' : 'Nie udało się wysłać.'); ms.className = 'pmsg ' + (j.ok ? 'ok' : 'zle'); if (j.ok) ['we-mi', 'we-na', 'we-ln', 'we-op'].forEach(function (i) { g(i).value = ''; }); bt.disabled = false; })
      .catch(function () { ms.textContent = 'Nie udało się wysłać. Sprawdź internet i spróbuj jeszcze raz.'; ms.className = 'pmsg zle'; bt.disabled = false; }); }); }
const BRAK_MIASTA = 'Nie mamy teraz ofert dla tego miasta. Pokazujemy całe województwo.';   // N410: to samo zdanie w ramce
const zwarty = t => t.replace(/\n\s+/g, '\n').replace(/^\s*\/\/ .*$/gm, '').replace(/\n{2,}/g, '\n');
// N413: dawny układ = skrypt bez fragmentów /*N*/…/*-N*/, nowy = z nimi i z dwiema funkcjami więcej
const bezN = t => t.replace(/\n[ \t]*\/\*N\*\/\n[^]*?\n[ \t]*\/\*-N\*\/(?=\n)/g, '').replace(/\/\*N\*\/[^]*?\/\*-N\*\//g, ''), zN = t => t.replace(/\/\*-?N\*\//g, '');
const skrypt = nowy => `(function(){${[przeplot, plusD, dzT, krD, weekendD, tydzienD, zakresyD, dniPas, kiedyO, kiedyB, kolej, zyjeO, razO, odmO, zdanieO, ...(nowy ? [krotkoO, trzyO, koniecM, pelneDni, kalendarz] : []), FORM, przegladarka].map(f => zwarty((nowy ? zN : bezN)(f.toString()))).join('\n')}\nvar slug=${slug.toString()},BRAK_MIASTA=${JSON.stringify(BRAK_MIASTA)};\nprzegladarka(${ILE_NARAZ});${MP.JS}})()`;
const JS = skrypt(false), JS_N = skrypt(true);

// N409 (decyzja Pawła 25.12.2026): kto wybrał kiedyś województwo (zapis tylko po wyborze), od razu widzi jego listę – także z menu. Przed rysowaniem strony, żeby
// nic nie mignęło. Adres ma pierwszeństwo: strona województwa zostaje, a /weekend/ z miastem, kartą albo #polska nie przekierowuje. Dni i rodzaj przechodzą dalej.
const wroc = (baza, nowy) => `<script>(function(){try{var w=localStorage.getItem('ile_weekend_woj_v1')||'',h=location.hash;if(${JSON.stringify(WOJ.map(x => x[1]))}.indexOf(w)<0||/^#(w-|polska${nowy ? '|wszystkie' : ''})/.test(h)||/[#&](miasto|woj)=/.test(h))return;document.documentElement.style.visibility='hidden';location.replace('${baza}'+location.pathname.replace(/^.*\\/(weekend|w-tygodniu)\\/.*$/,'/$1/')+w+'/'+location.search+h);setTimeout(function(){document.documentElement.style.visibility=''},3000)}catch(e){document.documentElement.style.visibility=''}})()</script>`;

// ---------- SEO ----------
// Adres kanoniczny = /weekend/<woj>/ (jest w Google); tytuł mówi językiem wyszukiwania „co robić w weekend w …”, opis zaczyna się od kwoty i wymienia miasta
const utnij = d => d.length > 155 ? d.slice(0, 152).replace(/\s+\S*$/, '') + '…' : d;
function seo(s, D, tydz) {
  const L = s ? D.karty.filter(k => k.woj === s) : D.karty, n = ileOfert(L), darmo = ileOfert(L.filter(k => k.rodzaj === 'darmo')), M = s ? SW.miastaWoj(s).m.slice(0, 4).join(', ') : '', wm = s ? ' w ' + wMiejscowniku(wojNazwa(s)) : '';
  const t = (tydz ? pytanie(s, true) : `Co robić w weekend${wm}? Tanio i za darmo`) + ' | Ile Naprawdę';
  const ile = darmo ? `Za darmo: ${darmo} z ${n} ofert` : L.some(k => typeof k.kw === 'number') ? `Od ${kwota(Math.min(...L.map(k => k.kw).filter(v => typeof v === 'number'))).replace('\u00a0', ' ')}` : 'Za darmo albo do 20 zł';
  const d = tydz ? `${ile} od poniedziałku do piątku${s ? `${wm} (${M})` : ' w 16 województwach'}: kręgle, kino, muzea, wydarzenia. Sprawdzone u organizatora.`
    : `${ile} na weekend i w tygodniu${s ? `${wm}: ${M}` : ' w 16 województwach'}. Baseny, muzea, kręgle, koncerty – sprawdzone u organizatora.`;
  return { t, d: utnij(d) };
}

module.exports = { haczyki, NOWY, PROBA_N, JS_N, kartaN, krotkoO, trzyO, zyjeO, razO, odmO, plusD, dzT, krD, godzK, zwarty, BRAK_MIASTA, wroc, ADRES, PROBA, NAZWA, dane, polacz, taSama, stale, polska, stronaWoj, stronaPolska, seo, JS, obrazek, pytanie, kiedyO, kiedyB, zakresyD, dniPas, weekendD, tydzienD, kolej, zdanieO, czescDni, wSkrypt };
