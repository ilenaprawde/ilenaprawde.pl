#!/usr/bin/env node
// Ile Naprawdę – test „wzory i liczby bez zmian” (N225; zasada N171 pkt 4). Używaj ZAWSZE, gdy zmieniasz etykiety, kolejność pól,
// pola zwinięte (ZAAW), pytania albo zdania wyniku – a wzory mają zostać takie same.
// Porównuje dwie wersje dane.js: dla każdego kalkulatora wynik (sk, sv, svt, kolor, dopisek, „kiedy”) i WSZYSTKIE wiersze rachunku –
// dla wartości domyślnych, gotowych przykładów (pre), parametrów odcinków, przykładów z rankingu i „dziś” oraz dla każdego pola z osobna
// (×0,5, ×1,5, +1, każda opcja, ptaszek). Sprawdza też, że pola mają te same identyfikatory, wartości domyślne, jednostki i opcje.
// Użycie:  git show HEAD:dane.js > /tmp/dane_przed.js   (wersja sprzed zmian)
//          --liczby  – tylko liczby (N287: poprawki odmiany w wierszach rachunku); zwykły tryb = ścisły
//          node test_wzory.js /tmp/dane_przed.js [dane.js]      → kod wyjścia 1, gdy cokolwiek się różni
'use strict';
const path = require('path'), vm = require('vm'), fs = require('fs');
const PLIKI = process.argv.slice(2).filter(a => !a.startsWith('--'));
if (!PLIKI[0]) { console.log('Użycie: node test_wzory.js <dane_przed.js> [dane_po.js] [--cicho]'); process.exit(2); }
const wczytaj = f => { const w = {}; vm.runInNewContext(fs.readFileSync(f, 'utf8'), { window: w, Intl, Date, Math, Number, String, Object, Array, JSON, RegExp, console, parseFloat, isNaN }); return w.ILE; };
const A = wczytaj(path.resolve(PLIKI[0])), B = wczytaj(path.resolve(PLIKI[1] || path.join(__dirname, 'dane.js')));
// N287: --liczby = porównuj tylko LICZBY (wynik, kolor i wszystkie liczby z wierszy, dopisku i nagłówka) – do zmian samej odmiany słów
// w wierszach rachunku („2 lat” → „2 lata”, „2,5 lat” → „2,5 roku”). Bez flagi test jest ścisły (tekst też musi być identyczny).
const LICZBY = process.argv.includes('--liczby');
const tylkoL = t => (String(t == null ? '' : t).replace(/[\s\u00a0\u202f]/g, '').match(/\d+(?:[.,]\d+)?/g) || []).map(x => x.replace(',', '.')).join(' ');
const rdz = r => LICZBY
  ? JSON.stringify({ sk: tylkoL(r.sk), sv: r.sv, svt: tylkoL(r.svt), kol: r.kol, pod: tylkoL(r.pod), kiedy: tylkoL(r.kiedy), l: (r.l || []).map(w => w.map(tylkoL)) })
  : JSON.stringify({ sk: r.sk, sv: r.sv, svt: r.svt, kol: r.kol, pod: r.pod, kiedy: r.kiedy, l: r.l });
const pola = c => c.in.map(x => [x.id, x.v, x.u || '', x.opt ? JSON.stringify(x.opt) : '', !!x.chk, !!x.opc, x.gdy || ''].join('|')).sort().join(';');
let testow = 0, zle = 0; const raport = [];
for (const ca of A.KALK) {
  const cb = B.KALK.find(c => c.id === ca.id);
  if (!cb) { console.log('BRAK po zmianie: ' + ca.id); zle++; continue; }
  let n = 0, z = 0;
  const por = (opis, ra, rb) => { n++; testow++; if (rdz(ra) !== rdz(rb)) { z++; zle++; if (z <= 3) console.log(`RÓŻNICA ${ca.id} [${opis}]\n  przed: ${rdz(ra).slice(0, 400)}\n  po:    ${rdz(rb).slice(0, 400)}`); } };
  // 1) tak, jak liczy strona: licz(c, zm)
  const zestawy = [['domyślne', undefined]];
  if (!ca.lista) (ca.pre || []).forEach(([l, s]) => zestawy.push(['pre ' + l, s]));
  A.ODCINKI.filter(o => o.id === ca.id && o.params).forEach(o => zestawy.push(['odc. #' + o.nr, o.params]));
  (A.RANKING || []).filter(x => x.k === ca.id).forEach(x => { if (x.zm) zestawy.push(['ranking ' + x.id, x.zm]); (x.ab || []).forEach((q, i) => zestawy.push([`ranking ${x.id} ab${i}`, q])); });
  Object.entries(A.DZIS || {}).forEach(([nr, d]) => { const o = A.ODCINKI.find(q => String(q.nr) === String(nr)); if (o && o.id === ca.id) { if (d.zm) zestawy.push(['dziś #' + nr, Object.assign({}, o.params, d.zm)]); (d.ab || []).forEach((q, i) => zestawy.push([`dziś #${nr} ab${i}`, Object.assign({}, o.params, q)])); } });
  zestawy.forEach(([op, zm]) => por(op, A.licz(ca, zm).r, B.licz(cb, zm).r));
  // 2) sam wzór: każde pole z osobna zmienione
  const va = A.wartosciDomyslne(ca), vb = B.wartosciDomyslne(cb);
  for (const x of ca.in) {
    const warianty = x.opt ? x.opt.map(o => A.num(o[1])) : x.chk ? [0, 1] : x.txt ? [] : [A.num(x.v) * 0.5, A.num(x.v) * 1.5, A.num(x.v) + 1];
    for (const w of warianty) {
      let ra, rb;
      try { ra = ca.f(Object.assign({}, va, { [x.id]: w })); } catch (e) { ra = { sk: 'BŁĄD ' + e.message, l: [] }; }
      try { rb = cb.f(Object.assign({}, vb, { [x.id]: w })); } catch (e) { rb = { sk: 'BŁĄD ' + e.message, l: [] }; }
      por(`pole ${x.id}=${w}`, ra, rb);
    }
  }
  // 3) te same pola (id, wartość domyślna, jednostka, opcje, warunek), ten sam wzór i źródła
  n++; testow++; if (pola(ca) !== pola(cb)) { z++; zle++; console.log(`RÓŻNICA pól ${ca.id}\n  przed: ${pola(ca)}\n  po:    ${pola(cb)}`); }
  n++; testow++; if ((ca.w || '') !== (cb.w || '') || (ca.s || '') !== (cb.s || '')) { z++; zle++; console.log(`RÓŻNICA opisu wzoru albo źródeł: ${ca.id}`); }
  raport.push([ca.id, n, z]);
}
B.KALK.filter(c => !A.KALK.some(a => a.id === c.id)).forEach(c => console.log('NOWY kalkulator (bez porównania): ' + c.id));
if (!process.argv.includes('--cicho')) console.log(raport.map(([i, n, z]) => `${z ? 'RÓŻNICA' : 'OK     '} ${i} (${n} porównań)`).join('\n'));
console.log(`\nWzory: ${raport.length} kalkulatorów, ${testow} porównań, różnic: ${zle}`);
process.exit(zle ? 1 : 0);
