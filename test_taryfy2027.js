#!/usr/bin/env node
// Ile Naprawdę – N356: taryfy URE na 2027 r. (TARYFY_2027 w dane.js). 31.12.2026 = ceny 2026, 1.01.2027 = ceny z taryf 2027
// (tylko gdy w polu nadal stoi stara liczba – inaczej wygrywa automat cen). Sprawdza pola, opisy źródeł, linijki przykładów i wyniki.
// Użycie: node test_taryfy2027.js   (0 błędów = kod 0)
'use strict';
const vm = require('vm'), fs = require('fs'), path = require('path');
const kod = fs.readFileSync(path.join(__dirname, 'dane.js'), 'utf8');
const laduj = (d) => { const w = { ILE_DZIS: d }; vm.runInNewContext(kod, { window: w, Intl, Date, Math, Number, String, Object, Array, JSON, RegExp, console, parseFloat, isNaN }); return w.ILE; };
let bl = 0; const zle = (t) => { bl++; console.log('BŁĄD  ' + t); }, ok = (t) => console.log('OK    ' + t);
const A = laduj('2026-12-31'), B = laduj('2027-01-01'), T = A.TARYFY_2027;
const k = (I, id) => I.KALK.find((c) => c.id === id), pole = (I, id, p) => k(I, id).in.find((x) => x.id === p);
const wyn = (I, id, v) => I.licz(k(I, id), v || {}).r;
// prąd
if (A.PRAD.v === T.prad[0] || A.PRAD.v === T.prad[1]) {
  if (A.PRAD.v !== T.prad[0]) zle(`31.12.2026: PRAD ${A.PRAD.v}, oczekiwane ${T.prad[0]}`);
  if (B.PRAD.v !== T.prad[1]) zle(`1.01.2027: PRAD ${B.PRAD.v}, oczekiwane ${T.prad[1]}`);
  else ok(`prąd G11: ${A.PRAD.v} → ${B.PRAD.v} zł/kWh od 1.01.2027`);
  const pre = ['farelka', 'koc-elektryczny', 'czajnik', 'urzadzenie', 'lampki', 'pralka'];
  for (const id of pre) { const p = pole(B, id, 'p'); if (p && p.v !== T.prad[1]) zle(`${id}: pole prądu ${p.v} po 1.01`); }
  const f = [wyn(A, 'farelka'), wyn(B, 'farelka')].map((r) => r.l.map((w) => w.join(': ')).join('; '));
  if (f[0] === f[1]) zle('farelka: wynik bez zmian po 1.01'); else ok(`farelka (2000 W, 3 h, 30 dni): ${f[0]} → ${f[1]}`);
  for (const id of ['farelka', 'urzadzenie', 'lampki']) { if (!/od 1\.01\.2027 0,9638 zł\/kWh/.test(k(B, id).s)) zle(`${id}: opis źródeł po 1.01 bez ceny 2027`); if (/od 1\.01\.2027/.test(k(A, id).s)) zle(`${id}: opis 2027 już 31.12`); }
  for (const c of B.KALK) if (c.prz) { const t = B.przykladTekst(c); if (/[{}]|undefined/.test(t)) zle(`${c.id}: przykład „${t}”`); if (/selectra\.pl, \d/.test(t)) zle(`${c.id}: przykład po 1.01 nadal z datą selectra: „${t}”`); }
  ok('przykład czajnika po 1.01: ' + B.przykladTekst(k(B, 'czajnik')));
} else ok(`PRAD = ${A.PRAD.v} – automat wpisał już inną cenę, TARYFY_2027 nie działa (to poprawne)`);
// G12
const g = ['g', 'gt', 'gd'];
if (g.every((p) => pole(A, 'g12', p).v === T.g12[p][0])) {
  for (const p of g) if (pole(B, 'g12', p).v !== T.g12[p][1]) zle(`g12.${p} po 1.01: ${pole(B, 'g12', p).v}`);
  if (!/stan na 01\.01\.2027\): G11 0,9638 zł\/kWh, G12 tańsze godziny 0,6347 zł\/kWh, droższe 1,0694 zł\/kWh \(Tauron 2027/.test(k(B, 'g12').s)) zle('g12: opis źródeł po 1.01 – ' + k(B, 'g12').s.slice(-330));
  const r = [wyn(A, 'g12').svt, wyn(B, 'g12').svt]; ok(`G12 zamiast G11 (2000 kWh, 40%): ${r[0]} → ${r[1]}`);
} else ok('g12: automat wpisał już inne ceny – TARYFY_2027 nie działa');
// gaz – opłaty stałe
if (A.OGRZ_POLA.gs.v === T.gs[0]) {
  if (B.OGRZ_POLA.gs.v !== T.gs[1]) zle(`gaz – opłaty stałe po 1.01: ${B.OGRZ_POLA.gs.v}`);
  if (pole(B, 'ogrzewanie', 'gs').v !== T.gs[1]) zle('ogrzewanie: pole gs po 1.01');
  if (!/82,70 zł\/mies\./.test(k(B, 'ogrzewanie').s) || !/stan na 01\.01\.2027/.test(k(B, 'ogrzewanie').s)) zle('ogrzewanie: opis źródeł po 1.01');
  if (A.OGRZ_POLA.g.v !== B.OGRZ_POLA.g.v) zle('cena gazu za kWh zmieniła się – nie powinna (ustawa podpisana 22.12.2026 zostawia cenę z 2026 r.)');
  const og = (I) => I.licz(k(I, 'ogrzewanie'), {}).r.l.find((w) => /^Gaz/.test(w[0]));
  ok(`ogrzewanie domu gazem (150 m²): ${og(A)[1]} → ${og(B)[1]}`);
} else ok('gaz: automat wpisał już inne opłaty stałe – TARYFY_2027 nie działa');
// reszta kalkulatorów bez zmian
const pr = new Set(['g12', 'ogrzewanie', 'docieplenie', 'suszarka', 'pizza']);   // N408: pizza liczy prąd wspólną ceną (PIZZA_PRAD)
 let rozne = [];
for (const c of A.KALK) { const uzywa = (c.in || []).some((x) => x.id === 'p' && x.u === 'zł/kWh' || x.id === 'pr'); if (uzywa || pr.has(c.id)) continue;
  if (JSON.stringify(wyn(A, c.id)) !== JSON.stringify(wyn(B, c.id)) && !['zwolnienie-lekarskie', 'akcyza-alkohol', 'papierosy'].includes(c.id)) rozne.push(c.id); }
if (rozne.length) zle('na przełomie roku zmienia się wynik kalkulatorów bez prądu i gazu: ' + rozne.join(', ')); else ok('pozostałe kalkulatory: bez zmian przez TARYFY_2027');
console.log(bl ? `\n${bl} błędów` : '\nWSZYSTKIE TESTY OK'); process.exit(bl ? 1 : 0);
