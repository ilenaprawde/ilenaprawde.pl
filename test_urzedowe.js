#!/usr/bin/env node
// Ile Naprawdę – test kwot urzędowych z datą obowiązywania (N311). URZ w dane.js: wartość „na dziś” wybiera się sama.
// Sprawdza: (1) tabela URZ – daty rosnąco, źródło i link przy każdej kwocie; (2) 31.12.2026 = kwoty sprzed zmiany, 1.01.2027 = nowe
// (płaca minimalna → najniższa podstawa L4), a kalkulatory bez zmiany przepisów liczą tak samo; (3) kwota obowiązująca dziś (i każda
// przyszła z tabeli) jest w opisie źródeł kalkulatora; (4) kwoty, którym minął termin „do” bez nowego wiersza – „czeka na ogłoszenie”
// (ostrzeżenie; z --scisle błąd). Użycie: node test_urzedowe.js [--dzien RRRR-MM-DD] [--scisle]
'use strict';
const vm = require('vm'), fs = require('fs'), path = require('path');
const arg = (n) => { const i = process.argv.indexOf(n); return i > 0 ? process.argv[i + 1] : null; };
const SCISLE = process.argv.includes('--scisle');
const w = {}; vm.runInNewContext(fs.readFileSync(path.join(__dirname, 'dane.js'), 'utf8'), { window: w, Intl, Date, Math, Number, String, Object, Array, JSON, RegExp, console, parseFloat, isNaN });
const I = w.ILE; let bl = 0, ostrz = 0;
const zle = (t) => { bl++; console.log('BŁĄD  ' + t); }, ok = (t) => console.log('OK    ' + t);
const naDzien = (d, fn) => { const s = w.ILE_DZIS; w.ILE_DZIS = d; try { return fn(); } finally { w.ILE_DZIS = s; } };
const kalk = (id) => I.KALK.find((k) => k.id === id);
const wynik = (id, zm) => { const r = I.licz(kalk(id), zm || {}); return JSON.stringify({ svt: r.r.svt, l: r.r.l, z: r.r.z }); };
// które kalkulatory biorą kwotę z URZ (opis źródeł `s` musi ją zawierać)
const UZYCIE = { placa_min: ['zwolnienie-lekarskie'], najnizsza_emerytura: ['renta-wdowia', 'trzynasta-emerytura'], dodatek_pielegnacyjny: ['dodatek-pielegnacyjny'], zasilek_pielegnacyjny: ['dodatek-pielegnacyjny'], zasilek_pogrzebowy: ['zasilek-pogrzebowy'], cena_paczki: ['papierosy'] };
const kw = (v) => String(v).replace('.', ',');

// (1) tabela
for (const [k, e] of Object.entries(I.URZ)) {
  const ds = e.w.map((x) => x.od);
  if (ds.join() !== [...ds].sort().join()) zle(`${k}: daty „od” nie rosną`);
  e.w.forEach((x) => { if (!/^\d{4}-\d{2}-\d{2}$/.test(x.od) || !(x.v > 0) || !x.zr || !/^https:\/\//.test(x.url || '')) zle(`${k} od ${x.od}: brak daty, kwoty, źródła albo linku`); });
  if (!e.czeka || !e.do) zle(`${k}: brak „do” albo „czeka” (kto i kiedy ogłasza następną kwotę)`);
  if (!UZYCIE[k]) zle(`${k}: nie wiadomo, który kalkulator jej używa – dopisz do UZYCIE w test_urzedowe.js`);
}
if (!bl) ok(`tabela URZ: ${Object.keys(I.URZ).length} kwot, daty, źródła i linki`);

// (2) przełom roku
const S = '2026-12-31', N = '2027-01-01';
const pm = [naDzien(S, () => I.urz('placa_min')), naDzien(N, () => I.urz('placa_min'))];
if (pm[0] !== 4806 || pm[1] !== 4950) zle(`płaca minimalna 31.12 / 1.01 = ${pm.join(' / ')} (oczekiwane 4806 / 4950)`); else ok('płaca minimalna: 31.12.2026 → 4806 zł, 1.01.2027 → 4950 zł');
const l4 = [naDzien(S, () => I.licz(kalk('zwolnienie-lekarskie'), { b: '4806' }).r), naDzien(N, () => I.licz(kalk('zwolnienie-lekarskie'), { b: '4806' }).r)];
if (!(l4[0].svt === '152,10 zł' && l4[1].svt === '134,02 zł')) zle(`L4 przy 4806 zł brutto: 31.12 ${l4[0].svt}, 1.01 ${l4[1].svt} (oczekiwane 152,10 zł i 134,02 zł – od 1.01 wyższa najniższa podstawa)`);
else ok('L4 (4806 zł brutto, 7 dni): 31.12.2026 → 152,10 zł mniej, 1.01.2027 → 134,02 zł mniej (najniższa podstawa z 4950 zł)');
const l4d = [naDzien(S, () => wynik('zwolnienie-lekarskie')), naDzien(N, () => wynik('zwolnienie-lekarskie'))];
if (l4d[0] !== l4d[1]) zle('L4 – przykład z odc. #66 (4950 zł) zmienia się na przełomie roku'); else ok('L4 – przykład z odc. #66 (4950 zł) bez zmian: 157,41 zł');
const ak = [naDzien(S, () => I.licz(kalk('akcyza-alkohol'), {}).r.z.a), naDzien(N, () => I.licz(kalk('akcyza-alkohol'), {}).r.z.a)];
if (ak[0] !== 'Podatek rośnie o' || ak[1] !== 'Podatek wzrósł o') zle(`akcyza – zdanie: „${ak[0]}” / „${ak[1]}”`); else ok('akcyza: „Podatek rośnie o” do 31.12, „Podatek wzrósł o” od 1.01');
// N379: papierosy – cena paczki w polu i teksty przełączają się przy wczytaniu dane.js (jak TARYFY_2027), dlatego wczytujemy dwa razy
{ const kod = fs.readFileSync(path.join(__dirname, 'dane.js'), 'utf8');
  const dnia = (d) => { const x = { ILE_DZIS: d }; vm.runInNewContext(kod, { window: x, Intl, Date, Math, Number, String, Object, Array, JSON, RegExp, console, parseFloat, isNaN }); const J = x.ILE, c = J.KALK.find((k) => k.id === 'papierosy'); return { v: c.in[0].v, r: J.licz(c, {}).r.sv, t: [c.sd, JSON.stringify(c.faq), J.przykladTekst(c), J.RANKING.find((r) => r.id === 'papierosy').prz].join(' '), film: J.wynikDzis(J.ODCINKI.find((o) => o.nr === 53)) }; };
  const a = dnia(S), b = dnia(N);
  if (a.v !== '20,63' || a.r !== 7529.95 || b.v !== '24,54' || b.r !== 8957.1) zle(`papierosy: 31.12 ${a.v} zł / ${a.r}, 1.01 ${b.v} zł / ${b.r} (oczekiwane 20,63 / 7529,95 i 24,54 / 8957,1)`);
  else if (/24,54|8957/.test(a.t) || /20,63|7529|1273/.test(b.t) || !/24,54/.test(b.t)) zle('papierosy: teksty (sd, FAQ, przykład, ranking) nie zgadzają się z ceną dnia');
  else if (a.film !== 8957.1 || b.film !== 8957.1) zle(`papierosy: wynik filmu #53 zmienia się (${a.film} / ${b.film})`);
  else ok('papierosy: 31.12.2026 → 20,63 zł (7529,95 zł/rok), 1.01.2027 → 24,54 zł (8957,10 zł/rok); wynik filmu #53 (cena 2027, N383) bez zmian'); }
// pozostałe kalkulatory: na przełomie roku liczą tak samo (zmiana w przepisach od 1.01 jest już w nich wpisana jako porównanie 2026/2027)
let rozne = [];
for (const c of I.KALK) { if (['zwolnienie-lekarskie', 'akcyza-alkohol'].includes(c.id)) continue; const a = naDzien(S, () => wynik(c.id)), b = naDzien(N, () => wynik(c.id)); if (a !== b) rozne.push(c.id); }
if (rozne.length) zle('na przełomie roku zmienia się wynik: ' + rozne.join(', ')); else ok(`pozostałe ${I.KALK.length - 2} kalkulatorów: 31.12.2026 = 1.01.2027`);
// 1.03.2027 – bez nowego komunikatu ZUS kwoty zostają (nie zgadujemy)
const mar = naDzien('2027-03-01', () => I.urz('najnizsza_emerytura'));
ok(`1.03.2027: najniższa emerytura ${kw(mar)} zł ${I.URZ.najnizsza_emerytura.w.length > 1 ? '(nowa kwota z tabeli)' : '(czeka na komunikat ZUS – zostaje kwota z 2026 r.)'}`);

// (3) kwota „na dziś” i przyszłe są w opisie źródeł kalkulatora
const dzis = arg('--dzien') || I.dzisURZ();
for (const [k, ids] of Object.entries(UZYCIE)) {
  const e = I.URZ[k]; if (!e) continue; const ter = naDzien(dzis, () => I.urzW(k));
  const do_spr = e.w.filter((x) => x.od >= ter.od);
  for (const id of ids) { const c = kalk(id); if (!c) { zle(`${k}: brak kalkulatora ${id}`); continue; }
    for (const x of do_spr) if (!String(c.s).includes(kw(x.v))) zle(`${id}: opis źródeł nie podaje kwoty ${kw(x.v)} zł (${e.n}, od ${x.od}) – popraw tekst „s” (i FAQ/sd)`); }
}
if (!bl) ok(`opisy źródeł zgodne z kwotami na ${dzis} i późniejszymi`);

// (4) czeka na ogłoszenie
for (const [k, e] of Object.entries(I.URZ)) {
  const ost = e.w[e.w.length - 1];
  if (dzis > e.do) { ostrz++; const t = `${e.n}: kwota ${kw(ost.v)} zł obowiązywała do ${e.do} – czeka na ogłoszenie (${e.czeka})`; if (SCISLE) zle(t); else console.log('UWAGA ' + t); }
}
console.log(`\nKwoty urzędowe: ${bl} błędów${ostrz ? `, ${ostrz} do aktualizacji` : ''}.`);
process.exit(bl ? 1 : 0);
