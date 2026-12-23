#!/usr/bin/env node
// Ile Naprawdę – N394 (decyzja Pawła 22.12.2026): leki tylko jako substancja – bez nazw handlowych w tekstach strony + notatka przy kalkulatorach leków.
// Uruchom po budowie:  node test_leki.js
// 1) żadna strona HTML (tekst, tytuł, opis, JSON-LD, adresy), llms.txt, sitemap ani plik danych w dane/ nie ma nazwy handlowej leku ani nazwy/linku apteki;
// 2) notatka zatwierdzona przez Pawła – dokładnie ten tekst, raz, widoczna bez rozwijania: /kalkulatory/ i /osadz/ (zamiennik, lek-dawka) oraz /kategoria/apteka/;
// 3) wyszukiwarka: nazwa wpisana przez człowieka dalej prowadzi do kalkulatora, ale nie jest pokazywana (tylko ukryte słowa `s`);
// 4) pierwsza para w dane/leki_przyklady.json = wartości domyślne kalkulatora; zdania wyniku bez zachęty.
// Nowa nazwa na rynku → dopisz do MARKI.
'use strict';
const fs = require('fs'), path = require('path');
const MARKI = ['apap', 'ibuprom', 'nurofen', 'efferalgan', 'zentiva', 'aurovitas', 'ibutrixen', 'ibumax', 'ibum', 'ibufen', 'panadol', 'codipar', 'gripex', 'theraflu', 'fervex', 'coldrex', 'febrisan', 'aspiryna', 'aspirin',
  'polopiryna', 'etopiryna', 'pyralgina?', 'ketonal', 'voltaren', 'no-spa', 'nospa', 'rutinoscorbin', 'otrivin', 'xylometazolin wzf', 'sudafed', 'cirrus', 'claritine', 'zyrtec', 'allertec', 'espumisan', 'stoperan', 'controloc', 'polprazol', 'strepsils',
  'cholinex', 'tantum verde', 'metafen', 'solpadeine', 'saridon', 'olimp labs', 'paracetamol (?:olimp|hasco|biofarm|aflofarm)', 'ibuprofen (?:hasco|aflofarm|max)'];
const APTEKI = ['doz\\.pl', 'gemini\\.pl', 'wapteka', 'gdziepolek', 'lekinfo24', 'ziko apteka', 'apteka gemini'];
const RE = new RegExp('(?<![\\p{L}\\p{N}])(' + MARKI.concat(APTEKI).join('|') + ')(?![\\p{L}\\p{N}])', 'giu');
const UKRYTE = new Set(['szukaj_indeks.js']);   // słowa wyszukiwarki – sprawdzane osobno
const NOTA = 'Nie podajemy marek ze względu na przepisy o reklamie leków. O tańszy odpowiednik zapytaj farmaceutę.';
const bledy = [], blad = t => { bledy.push(t); console.log('  BŁĄD  ' + t); }, ok = (w, t) => w ? console.log('  ok  ' + t) : blad(t);
const POMIN = new Set(['.git', 'node_modules', 'img', 'fonts', 'thumbs']);
let plikow = 0;
(function idz(k) {
  for (const n of fs.readdirSync(k)) {
    if (POMIN.has(n)) continue; const f = path.join(k, n);
    if (fs.statSync(f).isDirectory()) { idz(f); continue; }
    if (UKRYTE.has(f) || !(/\.(html|txt|xml|webmanifest|csv)$/.test(n) || (/\.json$/.test(n) && f.startsWith('dane' + path.sep)))) continue;
    plikow++; const t = fs.readFileSync(f, 'utf8'), z = [...t.matchAll(RE)];
    if (z.length) blad(`${f}: „${[...new Set(z.map(m => m[1]))].join('”, „')}” – np. …${t.slice(Math.max(0, z[0].index - 50), z[0].index + 60).replace(/\s+/g, ' ')}…`);
  }
})('.');
ok(plikow > 300, `przejrzane pliki: ${plikow}`);
for (const f of ['kalkulatory/zamiennik', 'kalkulatory/lek-dawka', 'osadz/zamiennik', 'osadz/lek-dawka', 'kategoria/apteka']) {
  const t = fs.readFileSync(f + '/index.html', 'utf8'), i = t.indexOf(NOTA), przed = t.slice(0, i);
  ok(i > 0 && t.split(NOTA).length === 2, `${f}: notatka jest i tylko raz`);
  ok((przed.match(/<details/g) || []).length === (przed.match(/<\/details>/g) || []).length, `${f}: notatka poza zwiniętą sekcją`);
  if (!f.startsWith('kategoria')) ok(/<div id="cf" class="pola2"><\/div><p class="nota-l">/.test(t) || (/class="[^"]*\buk\b/.test((/<body[^>]*>/.exec(t) || [''])[0]) && /<\/div><p class="nota-l">(?:(?!<\/section>)[\s\S])*id="przyk"/.test(t.split('<div id="cf" class="pola2">')[1] || '')), `${f}: notatka tuż pod polami`);   // N401: nowy układ ma pola już w HTML – notatka zaraz po nich, przed linijką „Przykład” (dokładnie: test_uklad.js)
}
global.window = {}; require('./dane.js'); const I = window.ILE, K = id => I.KALK.find(k => k.id === id);
{ // wszystko, co kalkulatory pokazują w przeglądarce (dane.js poza ukrytymi słowami wyszukiwarki)
  const widoczne = I.KALK.map(c => JSON.stringify([c.t, c.h1, c.st, c.sd, c.i, c.krot, c.haslo, c.s, c.w, c.faq, c.in, c.prz, c.zaawT, c.pre])).concat(JSON.stringify([I.ODCINKI, I.RANKING, I.RANKING_POMIN, I.OKAZJE, I.KATEGORIE, I.PRZYKLADY]));
  const z = widoczne.flatMap(t => [...t.matchAll(RE)].map(m => m[1])); ok(!z.length, 'dane.js: teksty widoczne bez nazw handlowych' + (z.length ? ': ' + z.join(', ') : ''));
  for (const id of ['zamiennik', 'lek-dawka']) { const c = K(id), { r, v } = I.licz(c), d = I.zdanie(c, r, v), t = [d.a, d.b, d.p, r.sk, r.pod, JSON.stringify(r.l)].join(' ');
    ok(/^Różnica w cenie to/.test(d.a) && !/zaoszcz|oszczęd|najlepsz|poproś/i.test(t) && !RE.test(t), `${id}: zdanie neutralne – „${d.a} ${I.zlc(d.k)} ${d.b}”`); RE.lastIndex = 0; }
}
{ // N395: „Znana marka” / „Zamiennik”, wynik na jednym opakowaniu (nie rocznie); ranking = kalkulator przy 2 opakowaniach z jawnym założeniem
  const c = K('zamiennik'), z = zm => { const { r, v } = I.licz(c, zm || {}), d = I.zdanie(c, r, v); return `${d.a} ${d.k} ${d.b}`.replace(/\u00a0/g, ' '); }, h = fs.readFileSync('kalkulatory/zamiennik/index.html', 'utf8') + fs.readFileSync('osadz/zamiennik/index.html', 'utf8');
  ok(c.in.map(x => x.l).join('|') === 'Znana marka|Zamiennik|Ile opakowań' && c.in[2].v === '1', 'zamiennik: pola „Znana marka”, „Zamiennik”, „Ile opakowań” = 1');
  ok(/^Różnica w cenie to \d+,\d\d zł na opakowaniu$/.test(z()), `zamiennik: „${z()}”`); ok(/ zł przy 2 opakowaniach$/.test(z({ n: '2' })) && / przy 5 opakowaniach$/.test(z({ n: '5' })), `zamiennik: „${z({ n: '2' })}”`);
  ok(!/roczn|w roku|(?:Droższe|Tańsze) opakowanie/i.test(JSON.stringify([c.t, c.h1, c.st, c.i, c.s, c.w, c.faq, c.in, c.prz, c.zaawT, I.licz(c).r])), 'zamiennik: bez „rocznie”, „w roku” i dawnych nazw pól'); ok(!/Różnica w cenie to[^<]{0,40}roczn/i.test(h), 'zamiennik: HTML bez „rocznie”');
  const R = I.RANKING.find(x => x.id === 'zamiennik'), kw = Math.abs(I.licz(c, { n: '2' }).r.sv), J = JSON.parse(fs.readFileSync('dane/oszczednosci.json', 'utf8')), w = (J.pozycje || J.porady || Object.values(J).find(Array.isArray)).find(x => x.id === 'zamiennik');
  ok(Math.abs(w.zl_rok - kw) < 0.01 && /2 opakowaniach w roku/.test(R.krotko) && /2 opakowaniach w roku/.test(R.prz), `ranking: ${w.zl_rok} zł = kalkulator przy 2 opakowaniach, z założeniem`); }
{ const P = JSON.parse(fs.readFileSync('dane/leki_przyklady.json', 'utf8')).pary, p = P[0], c = K('zamiennik'), v = id => I.num(c.in.find(x => x.id === id).v);
  ok(v('m') === p.do && v('z') === p.od, 'pierwsza para = wartości domyślne kalkulatora');
  ok(c.s.includes(`(stan na ${p.odczyt.split('-').reverse().join('.')})`), 'data pierwszej pary = data w opisie źródeł');
  ok(P.every(x => x.substancja && x.dawka && x.postac && x.sztuk > 0 && /^\d{4}-\d\d-\d\d$/.test(x.odczyt)), 'każda para: substancja, dawka, postać, liczba sztuk, data'); }
{ global.window = {}; require('./szukaj_indeks.js'); const S = window.ILE_SZUKAJ, pokaz = JSON.stringify(S, (k, x) => k === 's' ? undefined : x); const z = [...pokaz.matchAll(RE)].map(m => m[1]);
  ok(!z.length, 'wyszukiwarka: nazwy handlowe tylko w ukrytych słowach' + (z.length ? ': ' + z.join(', ') : '')); ok(/ibuprom/.test(JSON.stringify(S)), 'wyszukiwarka: „ibuprom” dalej prowadzi do kalkulatora'); }
console.log(`\nLeki bez marek: błędów: ${bledy.length}`); process.exit(bledy.length ? 1 : 0);
