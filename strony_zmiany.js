// Ile Naprawdę – N239, N379: „Co drożeje od stycznia RRRR?” (do N379: „Co zdrożeje od 1 stycznia RRRR?”) (/ceny/zmiany-RRRR/, dział Ceny). Używa zbuduj.js.
// Dane: dane/zmiany_RRRR.json – TYLKO zmiany potwierdzone oficjalnym dokumentem (link + data sprawdzenia). Na górze suma „Typowy dom
// zapłaci X zł więcej” – WYŁĄCZNIE z pozycji grupy „kazdy” (dotyczą każdego domu); reszta osobno („Jeśli Cię dotyczy”, „Więcej w portfelu”).
// Kwoty sprawdzamy przy budowie tym samym kalkulatorem (spr) albo prostym rachunkiem (licz) – rozjazd = budowa się przerywa.
// N379: przy każdej pozycji „Było → Będzie” (bylo, bedzie) i skutek w zł na MIESIĄC (N286; liczy strona: kwota roczna ÷ 12) – albo na butelce / jednorazowo;
//   od = inna data niż 1 stycznia (RRRR-MM-DD), kd = krótki dopisek zamiast skutku miesięcznego (np. zwrot podatku raz w roku).
//  • wczytaj()            – lista plików dane/zmiany_RRRR.json (rok → dane)
//  • sprawdz(I, Z)        – kontrola danych i kwot (zwraca listę błędów)
//  • licz(Z)              – suma „każdy dom”, 3 największe podwyżki roczne (obrazek), opis SEO
//  • tresc(Z, I, baza, …) – HTML treści strony
'use strict';
const fs = require('fs');
const N214 = require('./strony_n214.js');
const { ikona, dataPL } = N214;

const esc = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const r2 = x => Math.round(x * 100 + 1e-9) / 100;
// kwota na stronie: całe złote bez groszy („48 zł”), inaczej z groszami („557,60 zł”); twarda spacja przed „zł”
const zl = x => { const v = r2(Math.abs(x)); const t = Number.isInteger(v) ? String(v) : v.toFixed(2).replace('.', ','); return (t.split(',')[0].length > 4 ? t.replace(/\B(?=(\d{3})+(?!\d))/, ' ') : t) + ' zł'; };
const adres = rok => `/ceny/zmiany-${rok}/`;
const GRUPY = [['kazdy', 'Każdy dom', 'home'], ['jesli', 'Jeśli Cię dotyczy', 'list'], ['portfel', 'Więcej w portfelu', 'coins']];
const OKRES = { rok: 'rocznie', 'miesiąc': 'co miesiąc', butelka: 'na butelce', raz: 'jednorazowo' };
const zlGr = x => { const v = r2(Math.abs(x)); return v > 0 && v < 1 ? Math.round(v * 100) + ' gr' : zl(v); };   // N379: poniżej złotówki w groszach („44 gr”)
const TYTUL = rok => `Co drożeje od stycznia ${rok}?`;   // N379: jedno miejsce – H1, tytuł, wyszukiwarka, link z /ceny/, /dla-mediow/

function wczytaj() {
  let pl = [];
  try { pl = fs.readdirSync('dane').filter(n => /^zmiany_\d{4}\.json$/.test(n)).sort(); } catch (e) { return []; }
  return pl.map(n => { const Z = JSON.parse(fs.readFileSync('dane/' + n, 'utf8')); Z.plik = 'dane/' + n; Z.adres = adres(Z.rok); return Z; });
}

// wartość z kalkulatora: wynik (sv) albo wiersz rachunku; minus = pola „przed zmianą” → różnica
function zKalk(I, s) {
  const c = I.KALK.find(k => k.id === s.k);
  if (!c) return { blad: `nieznany kalkulator ${s.k}` };
  const war = zm => { const { r } = I.licz(c, zm || {}); if (!s.wiersz) return r.sv; const w = (r.l || []).find(l => l[0] === s.wiersz); return w ? I.num(String(w[1]).replace(/[^\d,.-]/g, '')) : NaN; };
  const a = war(s.zm), b = s.minus ? war(Object.assign({}, s.zm || {}, s.minus)) : 0;
  return { v: r2(a - b) };
}

function sprawdz(I, Z) {
  const bl = [], ids = new Set();
  if (!(Z.rok >= 2026) || !/^\d{4}-\d{2}-\d{2}$/.test(Z.sprawdzono || '')) bl.push('brak roku albo daty sprawdzenia');
  (Z.pozycje || []).forEach(p => {
    const n = `pozycja ${p.id}`;
    if (!p.id || ids.has(p.id)) bl.push(`${n}: brak id albo powtórzone`); ids.add(p.id);
    if (!GRUPY.some(g => g[0] === p.grupa)) bl.push(`${n}: zła grupa „${p.grupa}”`);
    if (!/\{kw\}/.test(p.zd || '')) bl.push(`${n}: zdanie bez {kw}`);
    if (!(p.kw >= 0)) bl.push(`${n}: brak kwoty`);
    if (!OKRES[p.okres]) bl.push(`${n}: zły okres „${p.okres}”`);
    if (!p.bylo || !p.bedzie) bl.push(`${n}: brak „bylo” albo „bedzie” (N379)`);
    if (p.od && !(new RegExp(`^${Z.rok}-01-\\d{2}$`)).test(p.od)) bl.push(`${n}: „od” poza styczniem ${Z.rok}`);
    if (!p.krotko || p.krotko.trim().split(/\s+/).length > 8) bl.push(`${n}: krotko puste albo > 8 słów (N235)`);
    if (!(p.zrodla || []).length || p.zrodla.some(z => !z.n || !/^https:\/\//.test(z.u || ''))) bl.push(`${n}: brak oficjalnego źródła z linkiem`);
    if (p.k && !I.KALK.some(k => k.id === p.k)) bl.push(`${n}: nieznany kalkulator ${p.k}`);
    if (!p.spr && !p.licz) bl.push(`${n}: brak kontroli kwoty (spr albo licz)`);
    if (p.spr) { const w = zKalk(I, p.spr); if (w.blad) bl.push(`${n}: ${w.blad}`); else if (!(Math.abs(w.v - p.kw) < 0.006)) bl.push(`${n}: kwota ${p.kw} ≠ kalkulator ${p.spr.k} (${w.v})`); }
    if (p.licz) {   // N239b: litry = to samo założenie co kalkulator (sto-km: spalanie × km ÷ 100 z pól domyślnych), stawka za 1000 l
      const L = p.licz; let ile = L.ile;
      if (L.litry) { const c = I.KALK.find(k => k.id === L.litry); if (!c) bl.push(`${n}: nieznany kalkulator ${L.litry}`); else { const { v } = I.licz(c); ile = v.sp * v.km / 100 / 1000; } }
      // N356: sk = kilka składników tej samej pozycji (np. prąd: cena za kWh niższa, opłata stała wyższa) – suma (nowa − stara) × ile × vat
      const v = L.sk ? r2(L.sk.reduce((a, x) => a + (x.nowa - x.stara) * x.ile * (x.vat || 1), 0)) : r2((L.nowa - L.stara) * ile * (L.vat || 1)); if (!(Math.abs(v - p.kw) <= 0.006)) bl.push(`${n}: kwota ${p.kw} ≠ rachunek (${v})`);
    }
    if (p.dla != null && (!String(p.dla).trim() || String(p.dla).trim().split(/\s+/).length > 5)) bl.push(`${n}: „dla” puste albo dłuższe niż 5 słów`);
    if (p.top && !p.dla) bl.push(`${n}: pozycja na obrazku bez „dla” (dla kogo – N239b)`);
    if (p.top && p.okres !== 'rok') bl.push(`${n}: top tylko dla kwot rocznych`);
  });
  if (!(Z.pozycje || []).some(p => p.grupa === 'kazdy')) bl.push('brak pozycji „kazdy” – nie ma z czego liczyć sumy');
  if ((Z.faq || []).length < 1) bl.push('brak pytań (FAQ) – N333: min. 1 prawdziwe pytanie');
  return bl;
}

function licz(Z) {
  const P = Z.pozycje;
  const suma = r2(P.filter(p => p.grupa === 'kazdy').reduce((s, p) => s + p.kw, 0));
  const top = P.filter(p => p.top && p.kw > 0).sort((a, b) => b.kw - a.kw).slice(0, 3);
  const sumaZd = Z.suma.zd.replace('{kw}', zl(suma)).replace('{rok}', Z.rok);
  // opis SEO: zaczyna się od odpowiedzi z kwotą (N226), ≤ 155 znaków – tyle zdań, ile się mieści
  const co = P.filter(p => p.grupa === 'kazdy' && p.kw > 0).map(p => p.t);
  const zd = [co.length ? sumaZd.replace(/\.$/, `. – ${co.map(t => /^.[a-ząćęłńóśźż]/.test(t) ? t[0].toLowerCase() + t.slice(1) : t).join(', ')}.`) : sumaZd, ...top.filter(p => p.grupa !== 'kazdy').map(p => p.zd.replace('{kw}', zl(p.kw))), 'Lista zmian ze źródłami.'];
  let sd = '';
  zd.forEach(z => { const n = sd ? sd + ' ' + z : z; if (n.length <= 155) sd = n; });
  return { suma, top, sumaZd, sd };
}

// na karcie: zdanie od dwukropka (tytuł karty już mówi, co się zmienia) – kwota na początku zdania
const zdKarty = p => { const t = p.zd.includes(': ') ? p.zd.slice(p.zd.indexOf(': ') + 2) : p.zd; return t[0].toUpperCase() + t.slice(1); };
const nb = t => t.replace(/ (?=zł|gr$)/g, '&nbsp;');
// N379: skutek na miesiąc („4 zł więcej co miesiąc (48 zł przez rok).”); pozycje bez kwoty rocznej albo z „kd” – zdanie z danych
const zdanieHtml = p => p.okres === 'rok' && p.kw > 0 && !p.kd ? `<b>${nb(zlGr(p.kw / 12))}</b> więcej ${p.czego ? esc(p.czego) + ' ' : ''}co miesiąc (${nb(zl(p.kw))} przez rok).` : esc(zdKarty(p)).replace('{kw}', `<b>${nb(zl(p.kw))}</b>`);
const byloHtml = p => p.bylo === p.bedzie ? `Bez zmian: ${esc(p.bedzie)}.` : `Było: ${esc(p.bylo)} → <b>będzie: ${esc(p.bedzie)}</b>${p.od ? ` (od ${dataPL(p.od)})` : ''}.`;
const zrodlaHtml = (p, Z) => p.zrodla.map(z => `<a href="${esc(z.u)}" target="_blank" rel="noopener nofollow">${esc(z.n)}</a>`).join(', ') + `, sprawdzone ${dataPL(p.sprawdzono || Z.sprawdzono)}`;

function karta(p, Z, baza) {
  const kl = p.grupa === 'portfel' ? 'dn' : p.kw > 0 ? 'up' : '';
  return `<li class="cz zm ${kl}" id="z-${p.id}">
 <div class="cz-g">${ikona(p.ik, 'tik cz-i')}<div class="cz-t"><h3>${esc(p.t)}${p.dla ? ` <small class="zm-dla">(${esc(p.dla)})</small>` : ''}</h3><p class="zm-zd">${zdanieHtml(p)}</p></div></div>
 <p class="zm-bb">${byloHtml(p)}</p>
 <p class="cz-s zm-prz">Przykład: ${esc(p.krotko)}</p>
 <p class="cz-s">Źródło: ${zrodlaHtml(p, Z)}${p.k ? ` · <a href="${baza}/kalkulatory/${p.k}/">Sprawdź swoje →</a>` : p.link ? ` · <a href="${baza}${p.link[1]}">${esc(p.link[0])} →</a>` : ''}</p>
</li>`;
}

// udostepnij = helper z zbuduj.js (ten sam przycisk „Udostępnij” + „Zapisz obrazek w telefonie” co wszędzie)
function tresc(Z, W, baza, okr, udostepnij) {
  const P = Z.pozycje;
  const sekcje = GRUPY.map(([g, nazwa]) => {
    const w = P.filter(p => p.grupa === g);
    if (!w.length) return '';
    const dop = g === 'kazdy' ? 'Te zmiany liczymy do sumy na górze.' : g === 'jesli' ? 'Poza sumą – zależą od tego, co kupujesz i czym jeździsz.' : 'Zmiany na plus – poza sumą.';
    return `<section class="card zm-gr" aria-labelledby="zg-${g}"><h2 id="zg-${g}">${esc(nazwa)}</h2><p class="cz-s zm-dop">${dop}</p>
<ul class="cz-l">
${w.map(p => karta(p, Z, baza)).join('\n')}
</ul></section>`;
  }).join('\n');
  const czek = (Z.czekamy || []).length ? `<section class="card zm-gr" aria-labelledby="zg-czek"><h2 id="zg-czek">Jeszcze nie wiadomo</h2>
<p class="cz-s zm-dop">Czekamy na urzędową decyzję. Dopiszemy kwoty, gdy zostanie ogłoszona.</p>
<ul class="cz-l">
${Z.czekamy.map(c => `<li class="cz"><div class="cz-g">${ikona(c.ik, 'tik cz-i')}<div class="cz-t"><h3>${esc(c.t)}</h3><p class="cz-s zm-cz">${esc(c.zd)}</p></div></div></li>`).join('\n')}
</ul></section>` : '';
  return `<section class="card rk-glowa zm-glowa" aria-labelledby="h1">${okr}<h1 id="h1">Co drożeje od stycznia <mark>${Z.rok}</mark>?</h1>
<p class="pyt">Ile było, ile będzie i ile to złotych miesięcznie. Tylko zmiany od 1 stycznia ${Z.rok} r. z oficjalnych dokumentów.</p>
<div class="zm-suma"><p class="mr-zd" id="zm-zd">${esc(W.sumaZd).replace(zl(W.suma), `<b>${zl(W.suma).replace(' ', '&nbsp;')}</b>`)}</p>
<p class="mr-zp zm-prz">To ok. ${nb(zlGr(W.suma / 12))} miesięcznie. Przykład: ${esc(Z.suma.krotko)}</p>
<p class="mr-zp">${esc(Z.suma.uwaga)}</p>
<div class="akcje mr-akcje">${udostepnij('class="obr" id="zm-obr"', 'class="zap-obr" id="zm-zap"')}<p class="msg" id="zm-msg" role="status"></p></div></div></section>
${sekcje}
${czek}
<section class="card faq" aria-labelledby="hf"><h2 id="hf">Pytania</h2>
${Z.faq.map(([q, a]) => ` <details><summary>${esc(q)}</summary><p>${esc(a)}</p></details>`).join('\n')}
</section>
<section class="card"><p class="pyt rk-st">Każda zmiana pochodzi z oficjalnego dokumentu (Dziennik Ustaw, Monitor Polski, Urząd Regulacji Energetyki, ZUS) – link przy pozycji, sprawdzone ${dataPL(Z.sprawdzono)}. Kwoty liczymy wzorami naszych kalkulatorów, z VAT. Ceny w sklepach i na stacjach ustalają sprzedawcy – mogą wzrosnąć mniej albo bardziej. To nie jest porada finansowa ani prawna.</p>
<p class="rk-mr"><a href="${baza}/ceny/">Co potaniało, co podrożało dziś? →</a></p></section>`;
}

// dane obrazka „Udostępnij”: suma + 3 największe podwyżki roczne (obrazek.js → ILE_OBRAZ.zZmian)
const obrazekDane = (Z, W) => ({ rok: Z.rok, a: 'Typowy dom zapłaci', kw: W.suma, b: `więcej w ${Z.rok} r.`, kr: Z.suma.krotko, sc: Z.adres,
  lista: W.top.map(p => [p.obr || p.t, p.kw, p.dla || '']) });

module.exports = { TYTUL, wczytaj, sprawdz, licz, tresc, obrazekDane, adres, zl };
