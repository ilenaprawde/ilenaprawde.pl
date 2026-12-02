#!/usr/bin/env node
// Ile Naprawdę – test PROSTOTY kalkulatorów (N225; zasada nadrzędna N196: strona dla zwykłych ludzi, telefon, w pośpiechu).
// Sprawdza KAŻDY kalkulator z dane.js w widoku domyślnym:
//   1) pola widoczne: najwyżej 4 (reszta w ZAAW = „Ustawienia zaawansowane”); wyjątki tylko z powodem w WYJATKI_POLA,
//   2) pytanie pod tytułem (pole i): najwyżej 150 znaków (dłuższe spycha wynik poza pierwszy ekran telefonu),
//   3) zdanie wyniku: JEDNO zdanie, kwota najpóźniej po 4 słowach, najwyżej 20 słów,
//   4) bez żargonu w tym, co widać od razu (tytuł, zdanie, etykiety widocznych pól): WLTP, SCOP, RRSO, BNPL, mediana, VAT, netto, akcyza;
//      „brutto” i jednostka kWh tylko z wyjaśnieniem / wskazówką, skąd wziąć liczbę (etykieta, faktura, rachunek…),
//   5) nazwany przykład (PRZYKLADY, N171) i poprawne id w ZAAW,
//   6) N241: kalkulator-koszyk (kosz:true) ma sekcję „Co jest w cenie?” (KOSZYK), a suma pozycji = kwota w kalkulatorze.
// Użycie:  node test_prostota.js            – kontrola (kod wyjścia 1 przy błędzie); tę część uruchamia też node zbuduj.js (wypisuje UWAGA)
//          node test_prostota.js --tabela   – tabela: pola widoczne/zwinięte, zdanie wyniku
//          node test_prostota.js --ekran    – dodatkowo telefon 375 × 667 (Playwright): kwota wyniku widoczna bez przewijania, nic nie wystaje w bok
'use strict';
const path = require('path');

const MAX_POL = 4, MAX_PYT = 150, MAX_SLOW_PRZED = 4, MAX_SLOW = 20, EKRAN = { w: 375, h: 667, kwota: 640 };
// Kalkulatory, w których 5 pól to minimum potrzebne do uczciwego wyniku (porównanie dwóch produktów: cena i ilość każdego + ile zużywasz).
const WYJATKI_POLA = {
  opakowanie: [5, 'dwa opakowania × (cena, ilość) + roczne zużycie – bez żadnego z nich wynik byłby zgadywaniem'],
  'lek-dawka': [5, 'dwa leki × (cena, liczba sztuk) + długość kuracji – jw.']
};
const ZARGON = [/\bWLTP\b/, /\bSCOP\b/, /\bRRSO\b/, /\bBNPL\b/, /\bmedian/i, /\bVAT\b/, /\bnetto\b/i, /\bakcyz/i];
const SKAD = /etykie|faktur|rachunk|instrukcj|pomiar|nie wiesz|przykład|test /i;   // „skąd wziąć liczbę”

// N241: dzisiejsze ceny opakowań z automatu (silnik/ceny_strona.py → dane/koszyk_ceny.json) – te same, których używa budowa
const KOSZ_CENY = () => { try { return JSON.parse(require('fs').readFileSync(path.join(__dirname, 'dane', 'koszyk_ceny.json'), 'utf8')); } catch (e) { return null; } };
function sprawdz(I) {
  const bledy = [], wiersze = [];
  for (const c of I.KALK) {
    const b = t => bledy.push(c.id + ': ' + t);
    const { v, r } = I.licz(c), z = I.zdanie(c, r, v);
    const zaaw = new Set(c.zaaw || []);
    (c.zaaw || []).forEach(id => { if (!c.in.some(x => x.id === id)) b(`ZAAW wskazuje pole „${id}”, którego kalkulator nie ma`); });
    const wid = c.in.filter(x => I.widoczne(x, v) && !zaaw.has(x.id));
    const ile = wid.length + (c.lista ? 3 : 0);   // lista (lampki): nazwa + 3 liczby na pozycję
    const wyj = WYJATKI_POLA[c.id];
    if (ile > (wyj ? wyj[0] : MAX_POL)) b(`${ile} pól widocznych (cel 2–4) – przenieś resztę do ZAAW w dane.js`);
    if ((c.i || '').length > MAX_PYT) b(`pytanie pod tytułem ma ${(c.i || '').length} znaków (max ${MAX_PYT})`);
    // zdanie wyniku
    const kw = typeof z.k === 'number' ? I.zlc(z.k) : (z.k != null ? String(z.k) : '');
    const zd = [z.a, kw, z.b].filter(Boolean).join(' ').replace(/\s+/g, ' ').trim();
    const przed = String(z.a || '').trim().replace(/\s*\b(ok\.|około)$/i, '').split(/\s+/).filter(Boolean).length;   // N257: „ok.” przed kwotą = część kwoty, nie słowo
    if (kw && przed > MAX_SLOW_PRZED) b(`zdanie wyniku: ${przed} słów przed kwotą (max ${MAX_SLOW_PRZED}) – „${zd}”`);
    // N257: w zdaniu wyniku kwoty od 100 zł bez groszy (wyjątki – kwoty urzędowe: GROSZE_ZOSTAJA w dane.js)
    if (!(I.GROSZE_ZOSTAJA || {})[c.id]) { const mg = /(?:^|[^\d,])(\d{1,3}(?:[ \u00a0\u202f]\d{3})+|\d+),(\d{2})\s?zł/.exec(zd); if (mg && +(mg[1].replace(/\D/g, '') + '.' + mg[2]) >= 100 && +mg[2] > 0) b(`zdanie wyniku: kwota od 100 zł z groszami (N257: pełne złote z „ok.”) – „${zd}”`); }
    if (/[.!?]\s+[A-ZĄĆĘŁŃÓŚŹŻ]/.test(zd.replace(/\b(np|ok|tzw|godz|mies|szt|r)\.\s/g, '$1 '))) b(`zdanie wyniku to więcej niż jedno zdanie – „${zd}”`);
    if (zd.split(/\s+/).length > MAX_SLOW) b(`zdanie wyniku ma ${zd.split(/\s+/).length} słów (max ${MAX_SLOW}) – „${zd}”`);
    // żargon w tym, co widać od razu
    const widac = [['tytuł', c.h1 || c.st || c.t], ['zdanie', zd], ['dopisek pod zdaniem', z.p || ''], ['dopisek pod wynikiem', r.pod || ''], ['linijka „Przykład”', c.prz ? I.przykladTekst(c) : ''], ...wid.map(x => ['pole „' + x.l + '”', x.l + ' ' + (x.u || '')])];
    const wyjasnione = re => /akcyz|VAT/.test(re.source) && /podat/i.test(c.i || '');   // nazwa podatku w tytule i w źródle przykładu (ustawa) jest w porządku, gdy pytanie pod tytułem mówi wprost „podatek”
    widac.forEach(([co, t]) => ZARGON.forEach(re => { if (re.test(t) && !((co === 'tytuł' || co === 'linijka „Przykład”') && wyjasnione(re))) b(`żargon (${re.source.replace(/\\b/g, '')}) – ${co}`); }));
    wid.forEach(x => {
      const opis = [x.l, x.h || '', c.i || ''].join(' ');
      if (/kWh/.test(x.u || '') && !SKAD.test(opis)) b(`pole „${x.l}” w kWh bez wskazówki, skąd wziąć liczbę (etykieta, faktura, rachunek…)`);
      if (/brutto/i.test(x.l) && !/przed potrąceniami|czyli|z decyzji/i.test(opis)) b(`pole „${x.l}”: „brutto” bez wyjaśnienia słowami`);
    });
    if (!c.prz) b('brak nazwanego przykładu (PRZYKLADY, N171)');
    // N241: kwota z koszyka produktów = obowiązkowa sekcja „Co jest w cenie?” (KOSZYK w dane.js), a suma pozycji = kwota w kalkulatorze
    const KO = (I.KOSZYK || {})[c.id];
    if (c.kosz && !KO) b('kalkulator oznaczony jako koszyk (kosz:true) bez listy „Co jest w cenie?” (KOSZYK w dane.js, N241)');
    if (KO && !c.kosz) b('lista „Co jest w cenie?” bez znacznika kosz:true w KALK');
    if (KO) {
      let K = null; try { K = I.koszyk(c, KOSZ_CENY()); } catch (e) { b('„Co jest w cenie?”: błąd – ' + e.message); }
      if (K) {
        if (!String(K.zal || '').trim()) b('„Co jest w cenie?”: brak zdania, co obejmuje kwota (zal)');
        if (!String(K.zr || '').trim()) b('„Co jest w cenie?”: brak źródła cen (zr)');
        if (!K.tab.length || K.tab.some(T => !T.poz.length)) b('„Co jest w cenie?”: pusta tabela produktów');
        K.tab.forEach(T => {
          T.poz.forEach(p => { if (!p.nm || /NaN|undefined|null/.test([p.il, p.nm, p.cena, p.dop].join(' ')) || (typeof p.cena === 'number' ? !(p.cena >= 0) : !String(p.cena).trim())) b(`„Co jest w cenie?”: zła pozycja „${p.nm}” (${p.il} / ${p.cena})`); });
          if (T.razem != null && Math.abs(T.suma - T.razem) > 0.004) b(`„Co jest w cenie?” – ${T.t}: suma pozycji ${I.zl(T.suma)} ≠ kwota w kalkulatorze ${I.zl(T.razem)}`);
        });
      }
    }
    wiersze.push({ id: c.id, pola: ile, zaaw: zaaw.size, wszystkie: c.in.length + (c.lista ? 3 : 0), pyt: (c.i || '').length, zd, przed, wyj: wyj ? wyj[1] : '' });
  }
  return { bledy, wiersze };
}

async function ekran(KOR, ids) {
  const http = require('http'), fs = require('fs');
  let chromium; try { ({ chromium } = require('playwright')); } catch (e) { console.log('Brak modułu playwright – pomiar ekranu pominięty.'); return []; }
  const MIME = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.json': 'application/json', '.svg': 'image/svg+xml', '.png': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp', '.woff2': 'font/woff2' };
  const srv = http.createServer((q, r) => { let f = path.join(KOR, decodeURIComponent(q.url.split('?')[0])); if (!f.startsWith(KOR)) { r.writeHead(403).end(); return; } if (fs.existsSync(f) && fs.statSync(f).isDirectory()) f = path.join(f, 'index.html'); if (!fs.existsSync(f)) { r.writeHead(404); r.end(); return; } r.writeHead(200, { 'Content-Type': MIME[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(r); });
  await new Promise(r => srv.listen(0, '127.0.0.1', r));
  const port = srv.address().port, bledy = [];
  const b = await chromium.launch(), ctx = await b.newContext({ viewport: { width: EKRAN.w, height: EKRAN.h }, isMobile: true, hasTouch: true, reducedMotion: 'reduce' });
  for (const id of ids) {
    const p = await ctx.newPage();
    await p.goto(`http://127.0.0.1:${port}/kalkulatory/${id}/?nieliczmnie=1&test=1`, { waitUntil: 'load' }); await p.waitForTimeout(600);
    const m = await p.evaluate(() => { const g = i => document.getElementById(i), kw = g('kw'), zd = g('zd'); const e = kw && !kw.hidden ? kw : zd; return { dol: Math.round(e.getBoundingClientRect().bottom), szer: document.documentElement.scrollWidth, pola: [...document.querySelectorAll('#cf .f')].filter(d => !d.hidden && !d.closest('details:not([open])') && d.getBoundingClientRect().height > 0).length }; });
    await p.close();
    if (m.dol > EKRAN.kwota) bledy.push(`${id}: kwota wyniku kończy się na ${m.dol} px (max ${EKRAN.kwota} przy ekranie ${EKRAN.w} × ${EKRAN.h}) – skróć tytuł albo pytanie`);
    if (m.szer > EKRAN.w) bledy.push(`${id}: strona wystaje w bok (${m.szer} px)`);
    console.log(`  ekran ${id}: kwota do ${m.dol} px, pól na ekranie ${m.pola}`);
  }
  await b.close(); srv.close();
  return bledy;
}

module.exports = { sprawdz };

if (require.main === module) (async () => {
  global.window = {}; require(path.join(__dirname, 'dane.js'));
  const I = window.ILE;
  // tytuły pod frazy z Google (N226) nakłada dopiero budowa – tu to samo, żeby sprawdzać tytuł taki, jaki widzi człowiek
  try { const S = require(path.join(__dirname, 'seo_frazy.js')).SEO || {}; I.KALK.forEach(c => { const s = S[c.id]; if (s && s.st) c.st = s.st; if (s && s.h1) c.h1 = s.h1; }); } catch (e) { /* brak pliku – tytuły z dane.js */ }
  const { bledy, wiersze } = sprawdz(I);
  if (process.argv.includes('--tabela')) wiersze.forEach(w => console.log(`${w.id.padEnd(20)} pola ${w.pola}${w.zaaw ? ' (+' + w.zaaw + ' zwinięte)' : ''}  | ${w.zd}`));
  if (process.argv.includes('--ekran')) bledy.push(...await ekran(__dirname, I.KALK.map(c => c.id)));
  bledy.forEach(x => console.log('BŁĄD  ' + x));
  const wyj = wiersze.filter(w => w.wyj);
  console.log(`\nProstota: ${wiersze.length} kalkulatorów, błędów: ${bledy.length}` + (wyj.length ? `; wyjątki od 4 pól: ${wyj.map(w => w.id + ' (' + w.pola + ')').join(', ')}` : ''));
  process.exit(bledy.length ? 1 : 0);
})();
