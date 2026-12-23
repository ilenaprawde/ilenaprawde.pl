#!/usr/bin/env node
// Ile Naprawdę – N396: test „ukryte założenia”. Każda liczba na stałe wpisana we wzór kalkulatora (sprawność, wydajność, przelicznik, stawka, ubytek…)
// musi być opisana na stronie kalkulatora (opis wzoru, źródła, podpowiedzi, „Kiedy wynik będzie inny”, pytania) albo stać na liście WYJATKI z powodem.
// Jak działa: bierze tekst wzoru `f` + stałych z ILE.STALE_WZOROW, do których wzór się odwołuje, usuwa napisy, sprawdzanie danych („SPRAWDŹ…”) i liczby
// ogólne (0–12, 100, 1000, 24 h, 30 dni, 365 dni, 52 tygodnie, 3600 s…), a resztę szuka w zbudowanym HTML (też jako procent: 0,95 = 95%).
// Użycie: node zbuduj.js && node test_zalozenia.js [id]      (--lista = co znaleziono)
'use strict';
const fs = require('fs'), path = require('path');
global.window = {}; require('./dane.js'); const I = window.ILE;
// ogólne: kalendarz, zaokrąglenia, procenty, jednostki – nie są założeniem o świecie
const OGOLNE = new Set([...Array(13).keys(), 24, 30, 52, 60, 100, 365, 1000, 3600, 8760, 1e4, 1e5, 1e6, 1e-9, 1e-6, 0.005, 0.5, 0.05]);
// liczby techniczne albo opisane inaczej: id → { liczba: powód }. „*” = wszystkie kalkulatory. Wpis bez użycia = błąd (lista się nie starzeje).
const WYJATKI = JSON.parse(fs.readFileSync(path.join(__dirname, 'test_zalozenia_wyjatki.json'), 'utf8'));
// nazwy wielkimi literami we wzorach, które nie są tabelą liczb (kwoty urzędowe mają własny test_urzedowe.js, reszta to funkcje i listy opcji)
const ZNANE = new Set(['OGRZ_POLA', 'OGRZ_PALIWA', 'WIGILIA', 'CJ_JED', 'CJ_PROMO']);

// usuwa napisy '…', "…", `…` i wyrażenia regularne; z szablonów zostają tylko części ${…}
function bezNapisow(s) {
  let o = '', i = 0;
  while (i < s.length) {
    const c = s[i];
    if (c === "'" || c === '"') { i++; while (i < s.length && s[i] !== c) i += s[i] === '\\' ? 2 : 1; i++; o += ' '; continue; }
    if (c === '`') { i++; while (i < s.length && s[i] !== '`') { if (s[i] === '$' && s[i + 1] === '{') { let g = 1, j = i + 2; while (j < s.length && g) { if (s[j] === '{') g++; else if (s[j] === '}') g--; j++; } o += ' ' + bezNapisow(s.slice(i + 2, j - 1)) + ' '; i = j; } else i += s[i] === '\\' ? 2 : 1; } i++; continue; }
    if (c === '/' && s[i + 1] === '*') { i = s.indexOf('*/', i) + 2; continue; }
    if (c === '/' && s[i + 1] === '/') { const k = s.indexOf('\n', i); i = k < 0 ? s.length : k; continue; }
    if (c === '/' && /[(,=:[!&|?{};]\s*$/.test(o)) { i++; while (i < s.length && s[i] !== '/') i += s[i] === '\\' ? 2 : 1; i++; while (/[a-z]/.test(s[i] || '')) i++; o += ' '; continue; }
    o += c; i++;
  }
  return o;
}
// usuwa „if(…)return{l:[],sk:'SPRAWDŹ…'}” i „if(…)return bad(…)” – granice wpisywanych liczb, nie założenia
function bezKontroli(s) {
  const para = (t, i, a, b) => { let g = 0, q = ''; for (; i < t.length; i++) { const c = t[i]; if (q) { if (c === '\\') i++; else if (c === q) q = ''; continue; } if (c === "'" || c === '"' || c === '`') { q = c; continue; } if (c === a) g++; else if (c === b && --g === 0) return i + 1; } return t.length; };
  let o = '', i = 0;
  while (i < s.length) {
    if (/^if\s*\(/.test(s.slice(i, i + 5)) && !/\w/.test(s[i - 1] || '')) {
      const k = para(s, s.indexOf('(', i), '(', ')'), r = s.slice(k);
      const m = /^\s*return\s*(bad\s*\(|\{l:\[\],sk:['"](?:SPRAWDŹ|PRAWDZIWY))/.exec(r);
      if (m) { const p = k + r.search(/[({]/); i = para(s, p, s[p], s[p] === '(' ? ')' : '}'); continue; }
    }
    o += s[i++];
  }
  return o;
}
const zrodlo = x => typeof x === 'function' ? x.toString() : JSON.stringify(x, (k, y) => typeof y === 'function' ? '@@' + y.toString() : y).replace(/"(?:[^"\\]|\\.)*"(?=:)/g, '0').replace(/"@@((?:[^"\\]|\\.)*)"/g, (m, t) => JSON.parse('"' + t + '"'));
const liczby = s => (bezNapisow(bezKontroli(s)).match(/(?<![\w$.])(?:\d+\.?\d*|\.\d+)(?:e[-+]?\d+)?(?![\w$])/gi) || []).map(Number).filter(Number.isFinite);
function stale(c) {
  const S = I.STALE_WZOROW || {}, wid = new Set(), brak = new Set(); let zb = [];
  const idz = src => { zb.push(...liczby(src)); for (const n of new Set(bezNapisow(src).match(/(?<![\w$.])[A-Za-z_$][\w$]*/g) || [])) {
    if (S[n] !== undefined) { if (!wid.has(n)) { wid.add(n); idz(zrodlo(S[n])); } }
    else if (/^[A-Z][A-Z0-9]*_[A-Z0-9_]+$|^[A-Z]{5,}[0-9]*$/.test(n) && !ZNANE.has(n) && !new RegExp(`(?:const|let|,)\\s*${n}\\s*=`).test(src)) brak.add(n); } };
  idz(c.f.toString());
  return { l: [...new Set(zb)].filter(x => !OGOLNE.has(x)), brak: [...brak] };
}
const tekstStrony = id => ' ' + fs.readFileSync(path.join(__dirname, 'kalkulatory', id, 'index.html'), 'utf8')
  .replace(/<div id="cf" class="pola2"><div class="uk-gr">[\s\S]*?(?=<p class="przyk")/, ' ')   // N402: w nowym układzie pola są w HTML – napis na polu albo przycisku to nie opis założenia
  .replace(/<script[\s\S]*?<\/script>|<style[\s\S]*?<\/style>/g, ' ').replace(/<[^>]+>/g, ' ')
  .replace(/&nbsp;|[\u00a0\u202f]/g, ' ').replace(/(\d) (?=\d{3}(?!\d))/g, '$1') + ' ';
const jestW = (t, x) => {
  const f = n => String(Math.round(n * 1e6) / 1e6).replace('.', ','), W = new Set([f(x), x.toFixed(2).replace('.', ',')]);
  const P = x > 0 && x < 1 ? [f(x * 100), f((1 - x) * 100)] : [];
  return [...W].some(w => +w.replace(',', '.') === Math.round(x * 1e6) / 1e6 && new RegExp(`(?<![\\d,.])${w}(?![\\d]|,\\d)`).test(t)) || P.some(w => new RegExp(`(?<![\\d,])${w}\\s?(?:%|procent|dag)|(?<![\\d,])${w}[–-]\\d+(?:,\\d+)?\\s?%`).test(t));
};
function sprawdz(c, tekst, uzyte) {
  const { l, brak } = stale(c), W = Object.assign({}, WYJATKI['*'], WYJATKI[c.id]), zle = [];
  for (const x of l) { if (jestW(tekst, x)) continue; const k = String(x); if (W[k]) { uzyte.add((WYJATKI[c.id] && WYJATKI[c.id][k] ? c.id : '*') + ':' + k); continue; } zle.push(`liczba ${k.replace('.', ',')} we wzorze nie jest opisana na stronie`); }
  brak.forEach(n => zle.push(`stała ${n} – dopisz do STALE_WZOROW w dane.js (albo ZNANE w teście, jeśli to nie liczby)`));
  return { zle, l };
}
if (require.main === module) {
  const tylko = process.argv.slice(2).find(a => !a.startsWith('--')), uzyte = new Set(); let bl = 0, n = 0;
  for (const c of I.KALK) {
    if (tylko && c.id !== tylko) continue;
    const r = sprawdz(c, tekstStrony(c.id), uzyte); n += r.l.length;
    if (process.argv.includes('--lista')) console.log(c.id.padEnd(24), r.l.join(' '));
    r.zle.forEach(z => { bl++; console.log(`BŁĄD ${c.id}: ${z}`); });
  }
  if (!tylko) for (const [id, w] of Object.entries(WYJATKI)) for (const [k, p] of Object.entries(w)) {
    if (!String(p).trim()) { bl++; console.log(`BŁĄD wyjątek ${id} ${k}: brak powodu`); }
    if (!uzyte.has(id + ':' + k)) { bl++; console.log(`BŁĄD wyjątek ${id} ${k}: niepotrzebny (liczby nie ma we wzorze albo jest już opisana) – usuń`); }
  }
  // próba kontrolna: test musi złapać nową ukrytą stałą i nieznaną tabelę
  const pr = Object.assign({}, I.KALK[0], { f: v => { const KATALOG_X = 0; return v.w * 0.737 + KATALOG_X; } });
  if (!sprawdz(pr, ' ', new Set()).zle.some(z => /0,737/.test(z))) { bl++; console.log('BŁĄD: próba kontrolna – test nie wykrył ukrytej liczby 0,737'); }
  console.log(`Założenia: ${tylko ? 1 : I.KALK.length} kalkulatorów, ${n} stałych liczb we wzorach, błędów: ${bl}`);
  process.exit(bl ? 1 : 0);
}
module.exports = { stale, sprawdz };
