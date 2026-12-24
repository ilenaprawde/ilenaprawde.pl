#!/usr/bin/env node
// Ile Naprawdę – N332: ZGODNOŚĆ KWOT. Uruchom po `node zbuduj.js`:  node test_zgodnosc.js   (kod wyjścia 1 = błąd; --lista = wypisz też OK)
// Każda kwota pokazywana POZA kalkulatorem ma pochodzić z tego samego wzoru co kalkulator albo być z nim automatycznie porównana:
//   A) /oszczednosci/ (RANKING) – kwota liczona ILE.licz (strony_n214.ranking), dane strony (#rk-dane) = te same liczby; z nich rysuje obrazek
//      „Udostępnij” (obrazek.js) i post FB „Porada dnia” (fabryka silnik/fb_porady_obrazki.js – ten sam ILE.licz na stronie);
//   B) Moje rachunki – każda pozycja w sumie ma kontrolę z kalkulatorem (`spr`, 0 uwag budowy); w sumie nie ma dwóch pozycji liczonych
//      od tego samego punktu wyjścia (ten sam kalkulator, porada albo grupa `gs`, jak N328); pozycje zależne od sytuacji – `sum:false`;
//   C) „W filmie #N wyszło” / „Według dzisiejszych cen” (DZIS) – kalkulator z polami filmu odtwarza wynik filmu (różnica ≤ 30%);
//   D) /okazje/ – zysk z OFERTY_START liczony wzorem okazja(); karta z ręcznym `zysk` przy ofercie z OFERTY_START = ta sama kwota;
//      główna „Najlepsze okazje” (N327) – kwoty jak na kartach /okazje/;
//   E) opisy SEO (meta description kalkulatorów, z żywymi liczbami z seo_frazy.js) – każda kwota jest w wyniku/rachunku kalkulatora,
//      w jego polach, przykładzie, źródłach albo w danych filmu;
//   F) kafelki filmów (główna „Nowe odcinki”, /odcinki/) – każda kwota na kafelku jest na okładce filmu (dane/okladki.json), JEDNA linijka kwoty.
//   G) N408: kafelki kalkulatorów i wyszukiwarka – kwota z kalkulatora, nie z filmu; H) N408: ręczne kwoty w pytaniach i opisach nie zależą od cen z automatu.
'use strict';
const fs = require('fs'), path = require('path');
const KOR = __dirname, LISTA = process.argv.includes('--lista');
global.window = {};
require(path.join(KOR, 'dane.js'));
const I = window.ILE, N214 = require(path.join(KOR, 'strony_n214.js'));
const bledy = [], info = []; let ile = 0;
const ok = (w, opis) => { ile++; if (!w) bledy.push(opis); else if (LISTA) info.push('OK ' + opis); };
const czyt = f => { try { return fs.readFileSync(path.join(KOR, f), 'utf8'); } catch (e) { return ''; } };
const json = (f, d) => { try { return JSON.parse(czyt(f)); } catch (e) { return d; } };
const tekst = h => String(h).replace(/<script[\s\S]*?<\/script>|<style[\s\S]*?<\/style>/g, ' ').replace(/<[^>]+>/g, ' ').replace(/&nbsp;|&#160;/g, ' ')
  .replace(/&amp;/g, '&').replace(/&quot;/g, '"').replace(/&#39;|&#x27;/g, "'").replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/\s+/g, ' ').trim();
const { kwotyTekstu: kwoty, zgodneKwoty: zg } = N214;
const jest = (a, zb) => zb.some(b => zg(a, b));

// ---------- A. RANKING → /oszczednosci/ ----------
const RK = N214.ranking(I);
ok(!RK.uwagi.length, 'A: ranking – porada bez kwoty z kalkulatora: ' + RK.uwagi.join(' | '));
{
  const m = /id="rk-dane">([^<]+)</.exec(czyt('oszczednosci/index.html'));
  const D = m ? JSON.parse(m[1]) : null;
  ok(D && D.p && D.p.length === RK.pozycje.length, 'A: /oszczednosci/ – brak danych #rk-dane albo inna liczba porad niż w rankingu (zbuduj stronę)');
  (D && D.p || []).forEach(x => { const r = RK.pozycje.find(p => p.id === x.id);
    ok(r && zg(x.kw, r.kw), `A: /oszczednosci/ ${x.id} – kwota na stronie ${x.kw} ≠ kalkulator ${r && r.kw}`); });
  RK.pozycje.forEach(p => ok(typeof p.rok === 'function' || p.ab || !p.kwota, `A: ${p.id} – ręcznie wpisana kwota w RANKING (pole kwota) – licz z kalkulatora`));
}

// ---------- B. Moje rachunki ----------
{
  const SC = require(path.join(KOR, 'strony_ceny.js')), SR = require(path.join(KOR, 'strony_rachunki.js'));
  const dzis = new Intl.DateTimeFormat('sv-SE', { timeZone: 'Europe/Warsaw' }).format(new Date());
  const P = SC.pozycje(I, json('dane/ceny_dzis.json', { pozycje: [] }), json('dane/ceny_sprawdzone.json', {}), dzis).P;
  const { uwagi } = SR.modele(I, { P, AB: json('dane/abonamenty.json', null), dzis });
  ok(!uwagi.length, 'B: Moje rachunki – model ≠ kalkulator: ' + uwagi.join(' | '));
  const wSumie = I.RACHUNKI.filter(r => r.sum !== false && !r.info);
  I.RACHUNKI.forEach(r => ok(r.sum === false || r.info || r.spr || r.u, `B: Moje rachunki ${r.id} – w sumie bez kontroli z kalkulatorem (spr) – dodaj spr albo sum:false`));
  const klucz = r => { const rk = I.RANKING.find(x => x.id === r.rk); return [r.k && 'k:' + r.k, r.rk && 'rk:' + r.rk, rk && rk.gs && 'gs:' + rk.gs, rk && rk.g && 'g:' + rk.g].filter(Boolean); };
  const widz = {};
  wSumie.forEach(r => klucz(r).forEach(k => { ok(!widz[k], `B: Moje rachunki – ${r.id} i ${widz[k]} liczone od tego samego punktu (${k}) – suma liczyłaby oszczędność podwójnie`); widz[k] = r.id; }));
  // pozycja w sumie, której wynik zależy od sytuacji człowieka (warunek „Tylko gdy…”, „Zależy od tego, ile…”) – ma być „Warto sprawdzić”
  wSumie.forEach(r => ok(!/^(Tylko gdy|Zależy od tego, (ile|czy|jak)\b.*(zużywasz|mieszkasz|masz|chodzisz|jeździsz))/i.test(r.war || ''),
    `B: Moje rachunki ${r.id} – wynik zależy od sytuacji („${String(r.war).slice(0, 60)}…”), a pozycja jest w sumie – ustaw sum:false`));
}

// ---------- C. DZIS / „W filmie #N wyszło” ----------
Object.keys(I.DZIS).forEach(nr => {
  const o = I.ODCINKI.find(x => String(x.nr) === String(nr));
  if (!o || typeof o.kwota !== 'number') return ok(false, `C: DZIS ${nr} – brak odcinka z kwotą filmu`);
  let v = null; try { v = I.wynikDzis(o); } catch (e) { v = null; }
  ok(v != null && isFinite(v), `C: DZIS #${nr} – kalkulator ${o.id} nie zwraca wyniku dla pól filmu`);
  if (v != null && isFinite(v)) ok(Math.abs(v - o.kwota) / Math.abs(o.kwota) <= 0.3,
    `C: DZIS #${nr} – kalkulator ${o.id} z polami filmu daje ${v.toFixed(2)} zł, film ${o.kwota} zł (> 30%) – pola filmu (params/zm) albo wzór nie odtwarzają filmu`);
});

// ---------- D. /okazje/ i „Najlepsze okazje” na głównej ----------
{
  I.OKAZJE.filter(o => o.s && o.zysk != null && !o.stan).forEach(o => {
    const s = I.OFERTY_START.find(x => x[0] === o.s); if (!s) return;
    const bez = Object.assign({}, o); delete bez.zysk; const w = I.okazja(bez);
    ok(!w || zg(o.zysk, w.zysk), `D: okazja ${o.id} – ręczny zysk ${o.zysk} zł ≠ ${w && w.zysk} zł z OFERTY_START (${o.s})`);
  });
  const okH = czyt('okazje/index.html'), gl = czyt('index.html');
  for (const m of gl.matchAll(/<a class="gl-ok-a" href="[^"]*#o-([^"]+)"[^>]*>([\s\S]*?)<\/a>/g)) {
    const karta = new RegExp(`id="o-${m[1].replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}"[\\s\\S]*?(?=id="o-|$)`).exec(okH);
    const kk = karta ? kwoty(tekst(karta[0]).slice(0, 1500)) : [];
    kwoty(tekst(m[2])).forEach(a => ok(jest(a, kk), `D: główna „Najlepsze okazje” ${m[1]} – kwota ${a} zł nie ma jej na karcie /okazje/`));
  }
}

// ---------- E. opisy SEO kalkulatorów ----------
const kwotyKalk = c => {
  const zb = [];
  const dodT = t => kwoty(t).forEach(x => zb.push(x));
  const dodWynik = (zm) => {
    try { const { r, v } = I.licz(c, zm || {});
      if (isFinite(r.sv)) zb.push(Math.abs(r.sv)); (r.l || []).forEach(([a, b]) => dodT(a + ' ' + b)); dodT(r.svt || '');
      try { const z = I.zdanie(c, r, v); if (typeof z.k === 'number') zb.push(Math.abs(z.k)); dodT([z.a, z.k, z.b].join(' ')); } catch (e) { /* */ }
      Object.values(v).forEach(x => typeof x === 'number' && zb.push(Math.abs(x)));
    } catch (e) { /* */ }
  };
  dodWynik();
  I.ODCINKI.filter(o => o.id === c.id).forEach(o => { if (typeof o.kwota === 'number') zb.push(o.kwota); dodT([o.tytul, o.nazwa, o.podpis].join(' ')); if (o.params) dodWynik(o.params);
    const okl = json('dane/okladki.json', { okladki: {} }).okladki[o.nr]; if (okl) dodT([okl.big, okl.sub, okl.stamp].join(' ')); });
  dodT([c.s, c.i, c.d, c.p, c.krot, c.t].filter(x => typeof x === 'string').join(' '));
  const pz = I.PRZYKLADY && I.PRZYKLADY[c.id]; if (pz) dodT(JSON.stringify(pz));
  (c.in || []).forEach(x => { if (x && x.v != null) zb.push(Math.abs(I.num(x.v))); if (x && x.opt) x.opt.forEach(o => zb.push(Math.abs(I.num(o[1])))); });
  return zb.filter(isFinite);
};
// opis-funkcja z seo_frazy.js: kwoty z wywołań TEGO SAMEGO wzoru (ILE.licz, WIGILIA.licz) przy innych polach też się liczą
// (np. „Starszy sprzęt (10 W): ok. 85 zł” = licz(czuwanie, {w:10})); różnice wierszy o tej samej nazwie między wywołaniami
// (tusz rocznie = koszt po 2 latach − po 1 roku; ulga na 3. dziecko = ulga przy 3 − przy 2) – też. Osobny wzór w opisie = błąd.
const SEOF = require(path.join(KOR, 'seo_frazy.js')).SEO;
const zWywolan = c => {
  const s = SEOF[c.id]; if (!s || typeof s.sd !== 'function') return [];
  const zap = [], L0 = I.licz, W0 = I.WIGILIA && I.WIGILIA.licz;
  const zapisz = r => { try { (r.l || []).forEach(([a, b]) => zap.push([String(a).replace(/\s*\([^)]*\)/g, ''), kwoty(b)])); if (isFinite(r.sv)) zap.push(['', [Math.abs(r.sv)]]); if (isFinite(r.suma)) zap.push(['', [r.suma]]); } catch (e) { /* */ } };
  I.licz = function () { const w = L0.apply(this, arguments); zapisz(w.r); return w; };
  const Z0 = I.zappsZl; I.zappsZl = n => { const x = Z0(n); zap.push(['', [Math.round(x * 100) / 100]]); return x; };   // N393: wartość żappsów – wspólna funkcja i stała kalkulatora (sprawdzona niżej)
  if (W0) I.WIGILIA.licz = function () { const w = W0.apply(this, arguments); zapisz(w); return w; };
  try { const { v, r } = L0(c); const wiersz = e => { const l = r.l.find(l => (e instanceof RegExp ? e.test(l[0]) : l[0] === e)); return [l[0], String(l[1])]; };
    s.sd({ c, v, r, wiersz, w: e => wiersz(e)[1] }); } catch (e) { /* */ } finally { I.licz = L0; I.zappsZl = Z0; if (W0) I.WIGILIA.licz = W0; }
  const out = zap.flatMap(x => x[1]);
  zap.forEach(([a, ka]) => zap.forEach(([b, kb]) => { if (a && a === b && ka.length && kb.length) out.push(Math.abs(ka[0] - kb[0]), 2 * ka[0] - kb[0]); }));
  return out;
};
{ const z = I.licz(I.KALK.find(k => k.id === 'zappsy')), hd = I.wrs(z.r, /^Darmowe hot dogi/) || Number((z.r.l.find(l => /^Darmowe hot dogi/.test(l[0])) || [])[1]);
  ok(Math.abs(I.zappsZl(z.v.p) * hd - z.r.sv) < 0.01, 'N393: zappsZl ≠ wartość hot dogów w kalkulatorze żappsów'); }
I.KALK.forEach(c => {
  const h = czyt(`kalkulatory/${c.id}/index.html`); if (!h) return;
  const d = (/<meta name="description" content="([^"]*)"/.exec(h) || [])[1]; if (!d) return;
  const zb = kwotyKalk(c).concat(zWywolan(c));
  kwoty(tekst(d)).forEach(a => ok(jest(a, zb), `E: opis SEO /kalkulatory/${c.id}/ – kwota ${a} zł nie wynika z kalkulatora (wynik, rachunek, pola, przykład, film) – „${tekst(d).slice(0, 90)}…”`));
});

// ---------- F. kafelki filmów ----------
{
  const OKL = json('dane/okladki.json', { okladki: {} }).okladki;
  const kafelki = [];
  for (const m of czyt('index.html').replace(/<script[\s\S]*?<\/script>/g, '').matchAll(/<a class="film3" data-nr="(\d+)"[^>]*>([\s\S]*?)<\/a>/g)) kafelki.push(['główna', m[1], m[2]]);
  for (const m of czyt('odcinki/index.html').matchAll(/<article class="oc" id="odc-(\d+)">([\s\S]*?)<\/article>/g)) kafelki.push(['/odcinki/', m[1], m[2].replace(/<div class="oc-btn"[\s\S]*$/, '')]);
  ok(kafelki.length >= 3, 'F: brak kafelków filmów w zbudowanej stronie (index.html, odcinki/index.html)');
  kafelki.forEach(([gdzie, nr, h]) => {
    const okl = OKL[nr]; if (!okl) return;
    const t = tekst(h.replace(/<small>Odc\. #\d+<\/small>|<span class="oc-nr">[^<]*<\/span>|<time[^>]*>[^<]*<\/time>|<span class="oc-kalk">[^<]*<\/span>/g, ' '));
    // kwota na kafelku = duża kwota okładki (big, zdanie sub); kwota z pieczątki (stamp) tylko obok dużej kwoty (objaśniona różnica)
    const duze = kwoty([okl.big, okl.sub].join(' ')), piecz = kwoty(okl.stamp || ''), kt = kwoty(t), obokDuzej = kt.some(a => jest(a, duze));
    kt.forEach(a => ok(jest(a, duze) || (obokDuzej && jest(a, piecz)), `F: kafelek #${nr} (${gdzie}) – kwota ${a} zł, a na okładce duża kwota „${okl.big}” – czytelnik widzi dwie różne kwoty (podpis bez objaśnienia)`));
    const lin = (/<(?:em class="wyn[^"]*"|p class="oc-kw[^"]*")>([\s\S]*?)<\/(?:em|p)>/.exec(h) || [])[1];
    ok(lin != null, `F: kafelek #${nr} (${gdzie}) – brak linijki z kwotą`);
  });
}

// ---------- G. N408: kafelki kalkulatorów i wyszukiwarka – kwota z TEGO SAMEGO wzoru co wynik na stronie (nigdy z filmu) ----------
const dokl = (a, b) => Math.abs(a - b) < 0.006 || (a >= 10 && Math.abs(a - Math.round(a)) < 1e-9 && Math.abs(a - b) <= 0.5 + 1e-9);
{
  global.window.ILE_SZUKAJ = null; let S = null; try { S = require(path.join(KOR, 'szukaj_indeks.js')); } catch (e) { S = null; }
  ok(S && S.e, 'G: brak szukaj_indeks.js');
  const kat = I.KATEGORIE.map(k => czyt(`kategoria/${k.id}/index.html`)).join('\n') + czyt('kalkulatory/index.html');
  I.KALK.filter(c => !c.bezListy).forEach(c => {
    const { r, v } = I.licz(c), q = I.zdanie(c, r, v), zb = kwoty((r.l || []).map(x => x.join(' ')).join(' ; ')).concat(kwoty([q.a, q.k, q.b].join(' ')));
    if (typeof q.k === 'number') zb.push(Math.abs(q.k)); if (isFinite(r.sv)) zb.push(Math.abs(r.sv));
    if (c.kafel && c.kafel.kw) zb.push(Math.abs(c.kafel.kw(r, v)));
    const spr = (gdzie, t) => { const k = kwoty(t); ok(k.length && k.every(a => zb.some(b => dokl(a, b))), `G: ${gdzie} ${c.id} – „${t}” ≠ wynik kalkulatora (${[q.a, typeof q.k === 'number' ? I.zlc(q.k) : q.k, q.b].filter(Boolean).join(' ')})`); };
    const e = S && S.e.find(x => x.typ === 'kalk' && x.u === `/kalkulatory/${c.id}/`); if (e) spr('wyszukiwarka', String(e.w).split(' · ')[0]);
    for (const m of kat.matchAll(new RegExp(`<a class="kt [^"]*" href="/kalkulatory/${c.id}/">([\\s\\S]*?)</a>`, 'g'))) { const w = /<em class="(?:osz|kos)">([^<]*)</.exec(m[1]); if (w) spr('kafelek', tekst(w[1])); }
  });
}
// ---------- H. N408: pytania (FAQ), opisy i podpowiedzi – żadna ręcznie wpisana kwota nie może zależeć od ceny z automatu ----------
// Zmieniamy ceny, które utrzymuje automat (pola z „i”), i patrzymy, które kwoty wyniku się ruszają. Taka kwota wpisana na stałe w dane.js zestarzeje się po
// najbliższej zmianie ceny → licz ją w dopiski.js (Z) albo w seo_frazy.js (funkcja). Odpowiedzi z Z są puste w dane.js i wypełnia je budowa.
{
  const SI = require(path.join(KOR, 'strony_info.js')), CD = json('dane/ceny_dzis.json', {});
  const kw2 = t => [...String(t || '').replace(/\u00a0|\u202f/g, ' ').matchAll(/(\d[\d ]*(?:,\d+)?)\s*(zł|gr)(?![a-ząćęłńóśźż])/g)].map(m => [parseFloat(m[1].replace(/ /g, '').replace(',', '.')) / (m[2] === 'gr' ? 100 : 1), m[0]]);
  const war = (c, zm) => { const { r } = I.licz(c, zm), o = isFinite(r.sv) ? [Math.abs(r.sv)] : []; (r.l || []).forEach(([, b]) => kw2(b).forEach(x => o.push(x[0]))); c.in.forEach(x => { if (/zł/.test(x.u || '')) o.push(I.num(zm && zm[x.id] != null ? zm[x.id] : x.v)); }); return o; };
  const BEZ = new Set(['lek-dawka', 'zamiennik']);   // teksty liczone w dane.js z tych samych pól (I.LEKI / leki_przyklady) – kontrola: test_leki.js
  let spr = 0;
  I.KALK.filter(c => !BEZ.has(c.id)).forEach(c => {
    const P = SI.polaI(c, { I, CD }), ids = Object.keys(P); if (!ids.length) return;
    const zm = {}; ids.forEach((i, n) => { zm[i] = String(I.num(P[i].v) * (1.07 + 0.031 * n)).replace('.', ','); });
    const po = war(c, zm), zywe = war(c).filter(b => b > 0 && !po.some(x => Math.abs(x - b) < 0.004));
    const T = (c.faq || []).map(([q, a]) => ['pytanie „' + q + '”', a]); if (!(SEOF[c.id] && typeof SEOF[c.id].sd === 'function')) T.push(['opis SEO (sd)', c.sd]);
    T.push(['zdanie pod tytułem', c.i], ['„Kiedy wynik będzie inny”', c.inny]); c.in.forEach(x => T.push(['podpowiedź pola ' + x.id, x.h], ['nazwa pola ' + x.id, x.l]));
    T.forEach(([gdzie, t]) => { spr++; const z = kw2(t).filter(([a]) => zywe.some(b => dokl(a, b))); ok(!z.length, `H: ${c.id}, ${gdzie} – kwota wpisana ręcznie (${z.map(x => x[1]).join(', ')}) zależy od ceny z automatu; licz ją w dopiski.js (Z) albo seo_frazy.js`); });
    const h = tekst(czyt(`kalkulatory/${c.id}/index.html`).replace(/^[\s\S]*?<body/, '<body')); (c.faq || []).filter(f => !f[1]).forEach(f => ok(!/\?\s*(?:$|<)/.test(f[1]) && h.includes(f[0]), `H: ${c.id} – pytanie „${f[0]}” bez odpowiedzi po budowie`));
  });
  ok(spr > 50, 'H: za mało sprawdzonych tekstów – brak pola_auto w dane/ceny_dzis.json?');
}

if (LISTA) console.log(info.join('\n'));
bledy.forEach(b => console.log('BŁĄD ' + b));
console.log(`test_zgodnosc: ${ile} sprawdzeń, błędów ${bledy.length}`);
process.exit(bledy.length ? 1 : 0);
