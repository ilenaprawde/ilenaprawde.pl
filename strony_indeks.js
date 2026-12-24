// Ile Naprawdę – N266: „Indeks Ile Naprawdę” (/indeks/ i archiwum /indeks/RRRR-MM/). Używa zbuduj.js.
// Dane: dane/indeks/RRRR-MM.json (+ .csv do pobrania) – ZAMROŻONE wydanie miesiąca, które zapisuje fabryka/silnik/indeks.py
// (workflow ceny_dzis, 1. dnia miesiąca) z historii cen: tylko potwierdzone odczyty, początek i koniec miesiąca, zmiana w zł i %.
// Tu tylko wygląd: zdanie podsumowania, wykres SVG (bez bibliotek), tabela, pobieranie, licencja CC BY 4.0, metoda, archiwum.
// Wydanie próbne (historia cen nie obejmuje całego miesiąca) = noindex i poza sitemap – jak próbny tygodnik.
// N268: wykresy w czasie z punktów dziennych wydania (`dni` pozycji, `glowne`, `co_ile_dni` – fabryka indeks.py): duży wykres na górze
// (najważniejsze pozycje, zmiana w % od początku miesiąca – jedna oś) + zdanie z wnioskiem + legenda z kwotą i datą, mały wykres przy
// każdej pozycji w tabeli = TEN SAM kod co sparkline na /ceny/ (strony_ceny.js → wykres, odcinki). Brak odczytu = przerwa w linii.
// Wydanie bez `dni` (format sprzed N268) – strona bez wykresów w czasie, reszta jak dawniej.
'use strict';
const fs = require('fs');
const N214 = require('./strony_n214.js');
const { ikona } = N214;
const SC = require('./strony_ceny.js');   // N268: wspólny wykres (sparkline) i dzielenie linii na odcinki przy brakach danych

const esc = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const MIES = ['stycznia', 'lutego', 'marca', 'kwietnia', 'maja', 'czerwca', 'lipca', 'sierpnia', 'września', 'października', 'listopada', 'grudnia'];
const MIANOWNIK = ['styczeń', 'luty', 'marzec', 'kwiecień', 'maj', 'czerwiec', 'lipiec', 'sierpień', 'wrzesień', 'październik', 'listopad', 'grudzień'];
const dataD = iso => `${+iso.slice(8, 10)} ${MIES[+iso.slice(5, 7) - 1]} ${iso.slice(0, 4)}`;
const dm = iso => `${+iso.slice(8, 10)}.${iso.slice(5, 7)}`;
const pl = (x, min = 2, max = 2) => x.toLocaleString('pl-PL', { minimumFractionDigits: min, maximumFractionDigits: max }).replace(/\s/g, ' ');
const cena = (v, j) => (/kWh/.test(j || '') ? pl(v, 4, 4) : pl(v)) + ' ' + (j || 'zł');
const zmZl = (d, j) => (d > 0 ? '+' : d < 0 ? '−' : '') + (/kWh/.test(j || '') ? pl(Math.abs(d), 4, 4) : pl(Math.abs(d))) + ' zł';
const zmPr = p => (p > 0 ? '+' : p < 0 ? '−' : '') + pl(Math.abs(p), 1, 1) + '%';
const dniMiedzy = SC.dniMiedzy;
const odm = (n, a, b, c) => n === 1 ? a : (n % 10 >= 2 && n % 10 <= 4 && (n % 100 < 10 || n % 100 >= 20)) ? b : c;

// N324 (audyt 15.12.2026): wydanie NIEPEŁNE = próbne albo dane z < 20 dni miesiąca (pole niepelne z fabryka indeks.py; starsze pliki – liczymy z okresu).
//   W tytule, nagłówku, opisie i zdaniach – „wydanie próbne – 3 dni (28–30.11.2026)” / „w dniach 28–30.11.2026”, nigdy „w listopadzie 2026” jak za cały miesiąc.
const MIN_DNI = 20;
// N330 (decyzja Pawła 15.12.2026 – ochrona baz danych): na CC BY 4.0 tylko nasze wyliczenia; ceny źródłowe należą do sklepów i serwisów
const LIC_ZDANIE = 'Nasze wyliczenia – CC BY 4.0. Ceny źródłowe należą do sklepów i serwisów, podajemy je z nazwą źródła.';
const dniDanych = W => W.dni_danych || (dniMiedzy(W.okres.od, W.okres.do) + 1);
const niepelne = W => W.niepelne != null ? !!W.niepelne : (!!W.probny || dniDanych(W) < MIN_DNI);
const zakresDat = (W, rok = true) => { const a = W.okres.od, b = W.okres.do, r = rok ? '.' + b.slice(0, 4) : '';
  return a.slice(0, 7) === b.slice(0, 7) ? `${+a.slice(8, 10)}–${+b.slice(8, 10)}.${b.slice(5, 7)}${r}` : `${dm(a)}–${dm(b)}${r}`; };
const etykieta = W => niepelne(W) ? `wydanie próbne – ${dniDanych(W)} ${odm(dniDanych(W), 'dzień', 'dni', 'dni')} (${zakresDat(W)})` : '';
const okrD = W => niepelne(W) ? `dniach ${zakresDat(W)}` : W.w_miesiacu;                          // „w dniach 28–30.11.2026” / „w listopadzie 2026”
const okrK = W => niepelne(W) ? `dniach ${zakresDat(W, false)}` : W.w_miesiacu.replace(/ \d{4}$/, '');   // „w dniach 28–30.11” / „w listopadzie”
const nazwaPelna = W => W.nazwa + (niepelne(W) ? ': ' + etykieta(W) : '');

// wszystkie wydania z dysku (najnowsze pierwsze)
function wydania() {
  let pl_ = [];
  try { pl_ = fs.readdirSync('dane/indeks').filter(f => /^\d{4}-\d{2}\.json$/.test(f)).sort().reverse(); } catch (e) { return []; }
  // N330: strona czyta pełne dane (z cenami źródłowymi) z RRRR-MM-strona.json; RRRR-MM.json = plik do pobrania (same wyliczenia, CC BY 4.0)
  return pl_.map(f => { const fs_ = 'dane/indeks/' + f.replace('.json', '-strona.json');
    try { return JSON.parse(fs.readFileSync(fs.existsSync(fs_) ? fs_ : 'dane/indeks/' + f, 'utf8')); } catch (e) { console.log('UWAGA: zły plik indeksu ' + f); return null; } })
    .filter(W => { if (W && W.pozycje && W.pozycje.length && W.pozycje[0].c0 == null) { console.log('UWAGA: indeks ' + W.miesiac + ' – brak pełnych danych (RRRR-MM-strona.json), pomijam'); return false; } return !!W; });
}

// jedno zdanie podsumowania (też opis SEO): „W listopadzie 2026 potaniały 3 z 13 sprawdzanych cen, nic nie podrożało – najbardziej benzyna 95 (−1,0%).”
function zdanie(W) {
  const L = W.liczby, P = W.pozycje.filter(x => x.proc !== 0).sort((a, b) => Math.abs(b.proc) - Math.abs(a.proc));
  const dol = L.potanialo, gora = L.podrozalo, n = L.pozycje;
  const cz = [];
  cz.push(dol ? `${odm(dol, 'potaniała', 'potaniały', 'potaniało')} ${dol} z ${n} ${odm(n, 'sprawdzanej ceny', 'sprawdzanych cen', 'sprawdzanych cen')}` : `nic nie potaniało (${n} ${odm(n, 'sprawdzana cena', 'sprawdzane ceny', 'sprawdzanych cen')})`);
  cz.push(gora ? `${odm(gora, 'podrożała', 'podrożały', 'podrożało')} ${gora}` : 'nic nie podrożało');
  const naj = P[0] ? ` – najbardziej ${P[0].krotko.charAt(0).toLowerCase() + P[0].krotko.slice(1)} (${zmPr(P[0].proc)})` : '';
  return `W ${okrD(W)} ${cz.join(', ')}${naj}.`;
}

// wykres: zmiana % każdej pozycji – poziome słupki od zera (zielony = potaniało, czerwony = podrożało, szary = bez zmian)
// N284: przy dużym koszyku (> DUZO pozycji) wykres pokazuje NAJWIĘKSZE zmiany (MAX_WYK), reszta w tabelach niżej (zwiniętych po grupach)
const DUZO = 30, MAX_WYK = 15;
const doWykresu = W => W.pozycje.length > DUZO ? [...W.pozycje].filter(x => x.proc !== 0).sort((a, b) => Math.abs(b.proc) - Math.abs(a.proc)).slice(0, MAX_WYK) : W.pozycje;
function wykres(W) {
  const P = doWykresu(W);
  if (!P.length) return '';
  const w = 340, lw = 150, rowH = 26, h = P.length * rowH + 8, half = (w - lw - 62) / 2 - 4, mid = lw + 4 + half;
  const mx = Math.max(1, ...P.map(x => Math.abs(x.proc)));
  const rows = P.map((x, i) => {
    const y = 4 + i * rowH, len = Math.max(x.proc ? 2 : 0, Math.abs(x.proc) / mx * half), kl = x.proc < 0 ? 'dn' : x.proc > 0 ? 'up' : 'eq';
    const bx = x.proc < 0 ? mid - len : mid;
    return `<text x="${lw - 6}" y="${y + 17}" text-anchor="end">${esc(x.krotko.length > 22 ? x.krotko.slice(0, 21) + '…' : x.krotko)}</text>`
      + (len ? `<rect class="${kl}" x="${bx.toFixed(1)}" y="${y + 6}" width="${len.toFixed(1)}" height="14" rx="3"/>` : `<circle class="eq" cx="${mid}" cy="${y + 13}" r="3"/>`)
      + `<text class="${kl}" x="${w - 2}" y="${y + 17}" text-anchor="end">${zmPr(x.proc)}</text>`;   // wartość zawsze w prawej kolumnie – nie nachodzi na nazwy
  }).join('');
  return `<svg class="ix-w" viewBox="0 0 ${w} ${h}" role="img" aria-labelledby="ixw-t"><title id="ixw-t">Zmiana cen w ${esc(okrD(W))} w procentach: ${esc(P.map(x => `${x.krotko} ${zmPr(x.proc)}`).join(', '))}</title>`
    + `<line x1="${mid}" y1="0" x2="${mid}" y2="${h}" class="os"/>${rows}</svg>`;
}

// N268: wspólna oś X małych wykresów = wszystkie dni wydania; przerwa w linii, gdy odstęp > 1,5 × typowy odstęp odczytów
const osDni = W => { const d = W.pozycje.flatMap(x => (x.dni || []).map(p => p[0])).sort(); return d.length ? { od: d[0], do: d[d.length - 1] } : null; };
const maly = (W, x, os) => x.dni && os ? SC.wykres(x.dni, x.proc < 0 ? 'dn' : x.proc > 0 ? 'up' : 'bz', x.krotko, x.j,
  { od: os.od, do: os.do, przerwa: 1.5 * (x.co_ile_dni || 1), okres: 'w ' + okrD(W), min: 2 }) : '';

// N268: duży wykres – najważniejsze pozycje (W.glowne) linią przez cały miesiąc; jedna oś: zmiana w % od ceny na początku (c0),
// bo litr benzyny i kWh prądu mają różne skale. Kolory kategorii w stałej kolejności (sprawdzone walidatorem palety: CVD, kontrast –
// dlatego obok zawsze legenda z nazwą, kwotą i datą + tabela). Brak odczytu = przerwa w linii (odcinki), nie zero.
const KOL = ['ix-s1', 'ix-s2', 'ix-s3', 'ix-s4'];
const glowne = W => (W.glowne || []).map(id => W.pozycje.find(x => x.id === id)).filter(x => x && x.dni && x.dni.some(p => p[1] != null)).slice(0, 4);
const malaLit = t => /^.[a-ząćęłńóśźż]/.test(t) ? t.charAt(0).toLowerCase() + t.slice(1) : t;   // „LPG” zostaje wielkimi
function wniosek(W) {
  const G = glowne(W); if (!G.length) return '';
  const zm = G.filter(x => x.proc !== 0).sort((a, b) => Math.abs(b.proc) - Math.abs(a.proc)), mies = okrK(W);
  const lista = a => a.length > 1 ? a.slice(0, -1).join(', ') + ' i ' + a[a.length - 1] : a[0];
  if (!zm.length) return `W ${mies} ${lista(G.map(x => malaLit(x.krotko)))}: ceny bez zmian.`;
  const n = zm[0], inne = zm.slice(1).map(x => malaLit(x.krotko)), bez = G.filter(x => x.proc === 0).map(x => malaLit(x.krotko));
  return `Największa zmiana w ${mies}: ${malaLit(n.krotko)} – z ${cena(n.c0, n.j)} do ${cena(n.c1, n.j)} (${zmPr(n.proc)})${inne.length ? `, ${lista(inne)} mniej` : ''}${bez.length ? `, ${lista(bez)} bez zmian` : ''}.`;
}
// N273: rysowanie = indeks_wykres.js (ten sam kod w budowie i w przeglądarce). Prerender: wszystkie linie (działa bez JS);
// nad wykresem przyciski-legenda (nazwa + kolor + kwota, aria-pressed), w .ix-dw dane JSON dla przeglądarki (kropki, dymek, oś zł/%).
const IXW = require('./indeks_wykres.js');
function daneDuzy(W) {
  const G = glowne(W), os = osDni(W); if (!G.length || !os) return null;
  return { od: os.od, do: os.do, mies: 'w ' + okrD(W), S: G.map(x => ({ k: x.krotko, j: x.j, c0: x.c0, d0: x.d0, c1: x.c1, d1: x.d1, proc: x.proc, co: x.co_ile_dni || 1, pkt: x.dni })) };
}
function wykresDuzy(W) {
  const D = daneDuzy(W); if (!D) return '';
  const R = IXW.rysuj(D, D.S.map(() => true));
  const leg = D.S.map((x, i) => `<li><button type="button" class="ix-b ${KOL[i]}" data-i="${i}" aria-pressed="true" title="${esc(`${x.k}: ${cena(x.c0, x.j)} (${dm(x.d0)}) → ${cena(x.c1, x.j)} (${dm(x.d1)}), ${zmPr(x.proc)}`)}"><span class="ix-ch" aria-hidden="true"></span><span class="ix-bt"><b>${esc(x.k)}</b><span class="ix-bk">${cena(x.c1, x.j)} · ${zmPr(x.proc)}</span></span></button></li>`).join('');
  return `<p class="ix-pok" id="ixd-pok">Pokaż na wykresie:</p>
<ul class="ix-leg" aria-labelledby="ixd-pok">${leg}</ul>
<div class="ix-dw" tabindex="0" role="group" aria-label="Wykres cen dzień po dniu. Strzałki: w lewo i w prawo – dzień, w górę i w dół – pozycja.">
<script type="application/json" class="ix-dane">${JSON.stringify(D).replace(/</g, '\\u003c')}</script>
<svg class="ix-d" viewBox="0 0 ${R.w} ${R.h}" role="img" aria-labelledby="ixd-t">${R.svg}</svg>
<div class="ix-dym" role="status" aria-live="polite" hidden></div>
</div>
<p class="cz-s ix-s ix-dpod">${esc(R.podpis)}</p>`;
}

// N270: grupa z cenami ze sklepu internetowego – w podpisie tabeli uczciwie: jeden sklep, nie średnia dla Polski
// N343b: H = mapa id → pozycja /ceny/ (tylko nowe wydania – od INDEKS_LINKI): nazwa prowadzi do historii ceny, kalkulator – osobny „Policz →”
function tabela(W, baza, H = null) {
  const os = osDni(W), zwin = W.pozycje.length > DUZO;   // N284: przy dużym koszyku każda grupa zwinięta (nagłówek + liczba zmian)
  return W.grupy.map(g => {
    const P = W.pozycje.filter(x => x.grupa === g);
    const zm = P.filter(x => x.proc !== 0).length;
    return (zwin ? `<details class="ix-gr"><summary><b>${esc(g)}</b> <span class="cz-gs">${P.length} ${odm(P.length, 'cena', 'ceny', 'cen')}${zm ? ` · ${zm} ${odm(zm, 'zmiana', 'zmiany', 'zmian')}` : ''}</span></summary>` : '') + `<table class="ix-tab"><caption>${esc(g)}${P.some(x => x.zrodlo === 'frisco.pl') ? '<small class="ix-sk">Ceny z konkretnego sklepu (Frisco.pl), nie średnia dla Polski.</small>' : ''}</caption><thead><tr><th scope="col">Co</th><th scope="col">${dm(W.okres.od)}</th><th scope="col">${dm(W.okres.do)}</th><th scope="col">Zmiana</th></tr></thead><tbody>${P.map(x => {
      const kl = x.proc < 0 ? 'dn' : x.proc > 0 ? 'up' : '';
      const lnk = x.link ? (x.link.startsWith('/') ? baza + x.link : `${baza}/kalkulatory/${x.link}/`) : null;
      const hp = H && H.get(x.id);
      const naz = hp ? SC.linkHistorii(hp, baza, esc(x.krotko)) + (lnk ? ` <a class="ix-pl" href="${lnk}">Policz →</a>` : '') : lnk ? `<a href="${lnk}">${esc(x.krotko)}</a>` : esc(x.krotko);
      return `<tr><th scope="row">${naz}<small>${esc(x.nazwa)}${x.zrodlo ? ' · ' + esc(x.zrodlo) : ''}</small>${maly(W, x, os)}</th><td>${cena(x.c0, x.j)}</td><td>${cena(x.c1, x.j)}</td><td class="${kl}"><b>${zmPr(x.proc)}</b><small>${zmZl(x.zl, x.j)}</small></td></tr>`;
    }).join('')}</tbody></table>` + (zwin ? '</details>' : '');
  }).join('\n');
}

// N284: zmiany gramatury w miesiącu (indeks.py → W.gramatura) – te pozycje nie są w porównaniu cen (różne opakowania)
function opakIx(W, baza = '', H = null) {
  const G = (W.gramatura || []).filter(g => g.przed && g.po);
  if (!G.length) return '';
  return `<section class="card cz-op" aria-labelledby="ixhop"><h2 id="ixhop">Zmiana wielkości opakowania</h2>
<p class="cz-s ix-s">Ten sam produkt w innym opakowaniu – nie porównujemy jego ceny z początku i końca miesiąca.</p>
<ul class="cz-tl">${G.map(g => { const gg = Object.assign({}, g, { pr: g.przed.cena_za && g.po.cena_za ? (g.po.cena_za - g.przed.cena_za) / g.przed.cena_za * 100 : null }), t = esc(SC.zdOpak(gg)), k = esc(String(g.krotko || '').replace(/ (zł|%)/g, '\u00a0$1')), hp = H && H.get(g.id);
  return `<li class="cz-top ${g.po.ilosc < g.przed.ilosc ? 'up' : 'dn'}"><p>${hp && t.startsWith(k + ':') ? SC.linkHistorii(hp, baza, k) + t.slice(k.length) : t}</p></li>`; }).join('')}</ul></section>
`;
}

function ld(W, url, ORIGIN) {
  // N333: tylko prawdziwe dane – pliki do pobrania zawierają NASZE wyliczenia (zmiany w zł i %, zmiany grup, wartości indeksu, metoda; N330),
  // bez surowych cen sklepów i paliw – i tylko one są na licencji CC BY 4.0 (licencja przy każdym pliku i przy zbiorze)
  const LIC = 'https://creativecommons.org/licenses/by/4.0/deed.pl';
  const plik = (encodingFormat, nazwa, contentUrl) => ({ '@type': 'DataDownload', name: nazwa, encodingFormat, contentUrl, license: LIC });
  return { '@context': 'https://schema.org', '@type': 'Dataset', name: `Indeks Ile Naprawdę – ${nazwaPelna(W)}`,
    description: zdanie(W) + ' Zmiany cen prądu, paliw, abonamentów, serwisów, zakupów i leków między początkiem a końcem ' + (niepelne(W) ? 'okresu' : 'miesiąca') + ' – w złotych i procentach, po grupach i jako indeks (początek = 100). Pliki zawierają nasze wyliczenia, bez cen źródłowych.',
    url, inLanguage: 'pl', isAccessibleForFree: true, license: LIC,
    creator: { '@type': 'Organization', '@id': ORIGIN + '/#org', name: 'Ile Naprawdę', url: ORIGIN + '/' }, publisher: { '@id': ORIGIN + '/#org' },
    temporalCoverage: `${W.okres.od}/${W.okres.do}`, spatialCoverage: { '@type': 'Place', name: 'Polska' }, dateModified: W.zbudowano,
    keywords: ['ceny', 'inflacja', 'koszty życia', 'Polska', 'indeks cen'],
    variableMeasured: ['zmiana ceny w zł', 'zmiana ceny w %', 'zmiana grupy w %', 'wartość indeksu (początek okresu = 100)'],   // N330: bez cen źródłowych
    measurementTechnique: 'Ceny odczytywane automatycznie u źródła (sklepy internetowe, cenniki firm, średnie paliw); nowa cena dopiero po 2 zgodnych odczytach. Porównanie ceny z początku i końca miesiąca dla tych samych produktów; zmiana opakowania wyłączona z porównania. Metoda: ' + ORIGIN + '/jak-liczymy/',
    distribution: [plik('text/csv', 'Zmiany cen (CSV)', `${ORIGIN}/dane/indeks/${W.miesiac}.csv`), plik('application/json', 'Zmiany cen i indeks (JSON)', `${ORIGIN}/dane/indeks/${W.miesiac}.json`),
      ...(osDni(W) ? [plik('text/csv', 'Indeks dzień po dniu (CSV)', `${ORIGIN}/dane/indeks/${W.miesiac}-dni.csv`)] : [])] };
}

// N343b: pierwsze wydanie z linkami do historii ceny (za grudzień 2026, wychodzi 1.01.2027); wcześniejsze wydania bez zmian (bajt w bajt)
const INDEKS_LINKI = '2026-12';
function tresc(W, lista, baza, okr, staly = false, P = null) {   // staly: na /indeks/ – link do stałego adresu tego wydania; P = pozycje /ceny/ (N343b)
  const H = P && W.miesiac >= INDEKS_LINKI ? SC.mapaHistorii(P) : null;
  const pr = W.probny ? `<section class="card ix-pr"><p><span class="cz-pr">Wydanie próbne</span> Historia cen zaczyna się ${dataD(W.start_historii || W.okres.od)}, więc porównujemy ceny z ${dm(W.okres.od)}–${dm(W.okres.do)}, a nie z całego miesiąca. Pierwsze pełne wydanie ukaże się 1 ${MIES[(+W.miesiac.slice(5) + 1) % 12]}: za ${MIANOWNIK[+W.miesiac.slice(5) % 12]} ${+W.miesiac.slice(5) === 12 ? +W.miesiac.slice(0, 4) + 1 : W.miesiac.slice(0, 4)}.</p></section>` : '';
  const inne = lista.filter(Z => Z.miesiac !== W.miesiac);
  const html = `<section class="card rk-glowa">${okr}<p class="cz-data">Indeks Ile Naprawdę · ${esc(nazwaPelna(W))}</p><h1>Co podrożało, co <mark>potaniało</mark> w ${esc(okrK(W))}?</h1>
<p class="pyt">${esc(zdanie(W))}</p></section>
${pr}${glowne(W).length ? `<section class="card" aria-labelledby="ixh0"><h2 id="ixh0">Jak szły ceny w ${esc(okrK(W))}</h2>
<p class="pyt ix-wn">${esc(wniosek(W))}</p>
${wykresDuzy(W)}</section>
` : ''}<section class="card" aria-labelledby="ixh1"><h2 id="ixh1">${W.pozycje.length > DUZO ? `Największe zmiany cen w ${esc(okrD(W))}` : `Zmiana cen w ${esc(okrD(W))}`}</h2>
${wykres(W)}
<p class="cz-s ix-s">Zielone – potaniało, czerwone – podrożało. Ceny z ${dataD(W.okres.od)} i ${dataD(W.okres.do)}.${W.pozycje.length > DUZO ? ` Na wykresie ${doWykresu(W).length} największych zmian – wszystkie ${W.pozycje.length} cen w tabeli niżej.` : ''}</p></section>
${opakIx(W, baza, H)}
<section class="card" aria-labelledby="ixh2"><h2 id="ixh2">Ceny na początku i na końcu</h2>${osDni(W) ? `
<p class="cz-s ix-s ix-s0">Pod nazwą – cena dzień po dniu w ${esc(okrD(W))}.</p>` : ''}
${tabela(W, baza, H)}</section>
<section class="card" aria-labelledby="ixh3"><h2 id="ixh3">Pobierz dane</h2>
${staly ? `<p class="cz-s ix-s">Stały adres tego wydania (do cytowania): <a href="${baza}/indeks/${W.miesiac}/">ilenaprawde.pl/indeks/${W.miesiac}/</a></p>\n` : ''}<p class="rk-l ix-dl"><a href="/dane/indeks/${W.miesiac}.csv" download>${ikona('download', 'tik m')}Zmiany w zł i % (CSV)</a><a href="/dane/indeks/${W.miesiac}.json" download>${ikona('download', 'tik m')}Plik JSON</a>${osDni(W) ? `<a href="/dane/indeks/${W.miesiac}-dni.csv" download>${ikona('download', 'tik m')}Indeks dzień po dniu (CSV)</a>` : ''}</p>
<p class="pyt rk-st"><b>${LIC_ZDANIE}</b> W plikach: zmiana każdej ceny w zł i %, zmiana grup w %, wartości indeksu (początek okresu = 100) i metoda. Licencja <a href="https://creativecommons.org/licenses/by/4.0/deed.pl" rel="license noopener" target="_blank">CC BY 4.0</a> – możesz kopiować, cytować, przerabiać i publikować te liczby (także w mediach i komercyjnie), jeśli podasz źródło, np. „Indeks Ile Naprawdę, ${esc(nazwaPelna(W))}, ilenaprawde.pl”. Samych cen ze sklepów i serwisów nie ma w plikach – są w tabeli wyżej, z nazwą źródła.</p></section>
<section class="card" aria-labelledby="ixh4"><h2 id="ixh4">Jak liczymy</h2>
<p class="pyt rk-st">${esc(W.metoda)} Ceny ze stron sklepów, serwisów i porównywarek, sprawdzane automatem – co i jak często: <a href="${baza}/jak-liczymy/">jak liczymy</a>. Wydanie z ${dataD(W.zbudowano)}; archiwalnych wydań nie zmieniamy. To nie jest porada.</p>
<p class="rk-l cz-nav"><a href="${baza}/ceny/">${ikona('receipt', 'tik m')}Ceny dziś</a><a href="${baza}/tydzien/">${ikona('calendar', 'tik m')}Tygodnik</a></p></section>${inne.length ? `
<section class="card" aria-labelledby="ixh5"><h2 id="ixh5">Poprzednie wydania</h2>
<ol class="cz-arch">${inne.map(Z => `<li><a href="${baza}/indeks/${Z.miesiac}/"><b>${esc(Z.nazwa)}</b>${niepelne(Z) ? ` <span class="cz-pr">${esc(etykieta(Z))}</span>` : ''}<small>${esc(zdanie(Z))}</small></a></li>`).join('')}</ol></section>` : ''}`;
  return H ? SC.zeStylem(html) : html;
}

module.exports = { INDEKS_LINKI, LIC_ZDANIE, wydania, zdanie, niepelne, etykieta, okrD, okrK, nazwaPelna, zakresDat, wykres, wykresDuzy, daneDuzy, wniosek, tresc, ld };
