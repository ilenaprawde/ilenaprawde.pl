// Ile Naprawdę – N215: „Ceny dziś” (/ceny/) i tygodnik (/tydzien/RRRR-MM-DD/). Używa zbuduj.js.
// Dane: dane/ceny_dzis.json (fabryka/silnik/ceny_dzis.py z historii cen: tylko POTWIERDZONE odczyty, ostatni w dniu) + wartości z dane.js
// (gdy historia pozycji jest jeszcze pusta). Skutek zmiany w zł liczymy TYM SAMYM kalkulatorem (ILE.licz) z ceną starą i nową albo różnica × x.
//  • pozycje(I, D, SPR, dzis)  – lista pozycji z ceną dziś, poprzednią ceną, datą zmiany, zmianą tygodnia i skutkiem w zł
//  • top(P)                    – 3–5 największych zmian tygodnia (wg skutku w zł)
//  • kalkZmiany(I, P, dzis)    – kalkulatory, których cena zmieniła się w ostatnich 30 dniach → link „Zobacz zmiany cen”
//  • tydzien*(…)               – tygodnik: zrzut danych w niedzielę (dane/tydzien/RRRR-MM-DD.json), strona z zrzutu, archiwum
'use strict';
const fs = require('fs');
const N214 = require('./strony_n214.js');
const { ikona, kwota, dataPL } = N214;

const TYDZIEN_START = '2026-12-06';            // pierwszy tygodnik (próbny), potem co niedzielę
const TYDZIEN_PROBNE = ['2026-12-06'];          // wydania próbne: noindex, poza mapą strony
const esc = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const dodajDni = (iso, n) => { const t = new Date(iso + 'T12:00:00Z'); t.setUTCDate(t.getUTCDate() + n); return t.toISOString().slice(0, 10); };
const dm = iso => `${+iso.slice(8, 10)}.${iso.slice(5, 7)}`;
const MIES = ['stycznia', 'lutego', 'marca', 'kwietnia', 'maja', 'czerwca', 'lipca', 'sierpnia', 'września', 'października', 'listopada', 'grudnia'];
const dlugaData = iso => `${+iso.slice(8, 10)} ${MIES[+iso.slice(5, 7) - 1]} ${iso.slice(0, 4)}`;
const procent = p => { const a = Math.abs(p); return (a < 10 ? a.toLocaleString('pl-PL', { maximumFractionDigits: 1 }) : String(Math.round(a))) + '%'; };
const nbsp = s => s.replace(/ (zł|%)/g, ' $1');

// cena z jednostką: zł/kWh – 4 miejsca (0,9741), od 1000 bez groszy, reszta 2 miejsca
function cena(v, j) {
  const kwh = /kWh/.test(j || '');
  const t = kwh ? v.toLocaleString('pl-PL', { minimumFractionDigits: 4, maximumFractionDigits: 4 })
    : v >= 1000 || Math.abs(v - Math.round(v)) < 0.005 ? Math.round(v).toLocaleString('pl-PL') : v.toLocaleString('pl-PL', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  return (t + ' ' + (j || 'zł')).replace(/\s/g, ' ').replace(/ (?=zł)/, ' ');
}
const roznica = (d, j) => { const kwh = /kWh/.test(j || ''); return (kwh ? Math.abs(d).toLocaleString('pl-PL', { minimumFractionDigits: 4, maximumFractionDigits: 4 }) : Math.abs(d).toLocaleString('pl-PL', { minimumFractionDigits: 2, maximumFractionDigits: 2 })).replace(/\s/g, ' ') + ' zł'; };

const gid = g => g.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/ł/g, 'l').replace(/[^a-z0-9]+/g, '-');
const WSPOLNE = { '@PRAD': ['PRAD', 'g12'], '@PALIWO': ['PALIWO', 'tankowanie'], '@WIGC': ['WIGC', 'wigilia'] };   // N266: WIGC = ceny dodatkowych potraw wigilijnych (pole = klucz)   // wspólna stała dane.js → kalkulator, z którego bierzemy datę cen
const RE_DATA = /(?:Ceny|Kwoty) w polach domyślnych \(stan na (\d{2})\.(\d{2})\.(\d{4})\)/;

// wartość i data z dane.js (gdy w historii nie ma jeszcze odczytu)
function zDane(I, p, SPR) {
  if (!p.kalk) return null;
  let x = null, idDaty = p.kalk;
  if (WSPOLNE[p.kalk]) { x = I[WSPOLNE[p.kalk][0]]; idDaty = WSPOLNE[p.kalk][1]; if (x && p.pole && x[p.pole] && x[p.pole].v != null) x = x[p.pole]; }
  else { const c = I.KALK.find(k => k.id === p.kalk); x = c && c.in.find(f => f.id === p.pole); }
  if (!x) return null;
  const v = I.num(x.v), c = I.KALK.find(k => k.id === idDaty), m = c && RE_DATA.exec(c.s || '');
  const data = SPR[idDaty] || (m ? `${m[3]}-${m[2]}-${m[1]}` : null);
  return isFinite(v) ? { v, data } : null;
}

// N286: skutek zmiany ceny w zł – w skali MIESIĄCA albo na JEDNYM opakowaniu (nigdy rocznie: ceny w ciągu roku się wahają – decyzja Pawła 3.12.2026).
//  • wzór M (miesiąc): {x, zal}      – x = ilość w roku (jak dotąd), kwota = różnica ceny × x ÷ 12; zal = założenie ilości („przy 2 litrach tygodniowo”, może być "")
//  • wzór J (jedna sztuka): {za, x?} – kwota = różnica ceny × (x || 1); za = biernik („butelkę”, „pełny bak (45 l)”)
//                           {k, pole, zm, za} – ten sam kalkulator z ceną starą i nową (różnica wyniku, np. pełny bak)
const wzor = s => s && (s.za != null ? 'j' : s.zal != null ? 'm' : null);
function skutek(I, p, stara, nowa) {
  const s = p.skutek, w = wzor(s);
  if (!w || stara == null || nowa == null) return null;
  if (!s.k) return (nowa - stara) * (s.x || 1) / (w === 'm' ? 12 : 1);
  const c = I.KALK.find(k => k.id === s.k);
  if (!c) return null;
  try {
    const zm = Object.assign({}, s.zm || {});
    zm[s.pole] = String(stara); const a = I.licz(c, zm).r.sv;
    zm[s.pole] = String(nowa); const b = I.licz(c, zm).r.sv;
    return isFinite(a) && isFinite(b) ? (b - a) / (w === 'm' ? 12 : 1) : null;
  } catch (e) { return null; }
}

const CZAS = { m: ['potaniał', 'podrożał'], z: ['potaniała', 'podrożała'], n: ['potaniało', 'podrożało'], mn: ['potaniały', 'podrożały'] };
// kwota skutku: poniżej 1 zł w groszach („40 gr”), do 10 zł z groszami („4,80 zł”), wyżej pełne złote; < 1 gr = brak skutku (null)
const kwotaSk = v => { const a = Math.abs(v); if (a < 0.995) { const g = Math.round(a * 100); return g ? `${g} gr` : null; } return kwota(a); };
// „ok.” przy kwocie miesięcznej z założonej ilości (tygodnie, ogrzewanie, przeciętny rachunek); bez „ok.” tylko 1 sztuka co miesiąc (abonament, serwis)
const okSk = s => wzor(s) === 'm' && s.x !== 12;
// fragment po myślniku: „przy 2 litrach tygodniowo to ok. 0,87 zł więcej w miesiącu” / „40 gr taniej za butelkę”
function frazaSk(s, zl) {
  const k = zl == null ? null : kwotaSk(zl);
  if (!k) return '';
  return wzor(s) === 'm' ? `${s.zal ? s.zal + ' ' : ''}to ${okSk(s) ? 'ok. ' : ''}${k} ${zl < 0 ? 'mniej' : 'więcej'} w miesiącu`
    : `${k} ${zl < 0 ? 'taniej' : 'drożej'} za ${s.za}`;
}
// „Mleko podrożało o 5% – przy 2 litrach tygodniowo to ok. 0,87 zł więcej w miesiącu.” / „Płyn do naczyń potaniał o 4,4% – 40 gr taniej za butelkę.”
function zdanie(p, z) {
  const cz = (CZAS[p.r] || CZAS.m)[z.d > 0 ? 1 : 0];
  const f = p.skutek ? frazaSk(p.skutek, z.zl) : '';
  return nbsp(`${p.krotko} ${cz} o ${procent(z.pr)}${f ? ' – ' + f : ''}.`);
}
const maSkutek = z => z && z.zl != null && !!kwotaSk(z.zl);

function pozycje(I, D, SPR, dzis) {
  const uwagi = [];
  const P = (D && D.pozycje || []).map(p => {
    const odc = (p.odczyty || []).map(([d, c]) => ({ d, c }));
    let teraz = null, data = null, zDanych = false;
    if (odc.length) { teraz = odc[odc.length - 1].c; data = odc[odc.length - 1].d; }
    else { const w = zDane(I, p, SPR); if (w) { teraz = w.v; data = w.data; zDanych = true; } }
    if (teraz == null) { if (!p.woj) uwagi.push(`ceny: ${p.id} – brak ceny (ani w historii, ani w dane.js)`); return null; }   // N285: województwo bez zgłoszeń – po prostu brak wiersza
    // ostatnia zmiana: od kiedy obecna cena i jaka była poprzednia
    let prev = null, od = odc.length ? odc[0].d : data;
    for (let k = odc.length - 2; k >= 0; k--) if (Math.abs(odc[k].c - teraz) > 1e-9) { prev = odc[k].c; od = odc[k + 1].d; break; }
    // zmiana tygodnia: cena dziś vs ostatni odczyt sprzed 7 dni (albo pierwszy odczyt w historii)
    let tyg = null;
    if (odc.length >= 2) {
      const gr = dodajDni(dzis, -7), baza = [...odc].reverse().find(o => o.d <= gr) || odc[0];
      if (Math.abs(baza.c - teraz) > 1e-9 && od > baza.d) tyg = { stara: baza.c, od: baza.d };
    }
    const mk = (stara) => { const d = teraz - stara; return { d, pr: d / stara * 100, zl: skutek(I, p, stara, teraz) }; };
    let link = null;
    if (p.link) {
      if (p.link.startsWith('/')) link = p.link;
      else if (I.KALK.some(k => k.id === p.link)) link = `/kalkulatory/${p.link}/`;
      else uwagi.push(`ceny: ${p.id} – nieznany kalkulator ${p.link}`);
    }
    if (p.skutek && p.skutek.k && !I.KALK.some(k => k.id === p.skutek.k)) uwagi.push(`ceny: ${p.id} – nieznany kalkulator skutku ${p.skutek.k}`);
    return Object.assign({}, p, { teraz, data, zDanych, odc, prev, od, link, wyk: punkty30(odc, dzis),
      zmiana: prev != null ? mk(prev) : null, tydzien: tyg ? Object.assign(mk(tyg.stara), tyg) : null });
  }).filter(Boolean);
  return { P, uwagi };
}

// 3–5 największych zmian tygodnia (tylko ze skutkiem w zł), od największego skutku (N286: skutek miesięczny albo na jednym opakowaniu)
// N285: ceny w województwach nie idą do „W tym tygodniu” ani do Tygodnika (tylko średnie krajowe); „film”: false (atrakcje) → bf (nie do filmu)
// N319: pozycja, której 2 ostatnie odczyty z rzędu się nie udały (bledy ≥ 2 – np. paliwa 11–12.12.2026), nie idzie do zmian tygodnia ani do Tygodnika/filmu:
// „teraz” to wtedy stara potwierdzona cena – nie podajemy jej jako nowej (na /ceny/ zostaje z dopiskiem „Nie udało się sprawdzić ceny ostatnio…”)
const top = (P, n = 5) => P.filter(p => !p.woj && p.skutek && maSkutek(p.tydzien) && !((p.bledy || 0) >= 2))
  .sort((a, b) => Math.abs(b.tydzien.zl) - Math.abs(a.tydzien.zl)).slice(0, n)
  .map(p => ({ id: p.id, ik: p.ik, zd: zdanie(p, p.tydzien), link: p.link, zl: Math.round(p.tydzien.zl * 100) / 100, gora: p.tydzien.d > 0,
    // N215b: pola do automatu filmu „Tygodnik” (fabryka silnik/tygodnik_film.py) – te same liczby co w zdaniu
    krotko: p.krotko, r: p.r || 'm', ...(p.film === false ? { bf: true } : {}), pr: Math.round(p.tydzien.pr * 10) / 10, t: p.skutek.zal != null ? p.skutek.zal : p.skutek.za, w: wzor(p.skutek), ...(okSk(p.skutek) ? { ok: true } : {}), j: p.j,   // N286: w = 'm' (miesiąc) | 'j' (jedna sztuka)
    stara: p.tydzien.stara, nowa: p.teraz, od: p.tydzien.od,
    wyk: p.wyk && p.wyk.length >= 3 ? p.wyk : undefined }));   // N262: punkty wykresu (30 dni) do tygodnika – zrzut nie zmienia się później

// kalkulatory, których cena zmieniła się w ostatnich 30 dniach: id kalkulatora → id pozycji na /ceny/
function kalkZmiany(I, P, dzis) {
  const out = {}, gr = dodajDni(dzis, -30);
  P.filter(p => !p.woj && p.zmiana && p.od >= gr).forEach(p => {   // N285: link z kalkulatora prowadzi do średniej krajowej
    const ids = new Set();
    const w = WSPOLNE[p.wspolne] || WSPOLNE[p.kalk];   // wspólna stała (prąd, paliwo) – wszystkie kalkulatory, które jej używają
    if (w) { const st = I[w[0]]; I.KALK.filter(c => c.in.includes(st)).forEach(c => ids.add(c.id)); }
    if (p.kalk && !WSPOLNE[p.kalk]) ids.add(p.kalk);
    if (p.skutek && p.skutek.k) ids.add(p.skutek.k);
    if (p.link && !p.link.startsWith('/')) ids.add(p.link);
    ids.forEach(id => { if (!out[id]) out[id] = p.id; });
  });
  return out;
}

// N262: mały wykres (sparkline) – ostatnie 30 dni, dla WSZYSTKICH pozycji ten sam zakres. SVG przy budowie (bez JS i bibliotek).
// Tylko przy ≥ 3 odczytach z różnych dni w tych 30 dniach (mniej → nic). Oś X = daty (odczyty co tydzień też rozłożone uczciwie),
// oś Y = od najniższej do najwyższej ceny; bez osi, siatki i liczb; kropka na ostatnim punkcie. Kolor jak zmiana w wierszu:
// potaniało = zielony (dn), podrożało = czerwony (up), cena bez zmian w 30 dniach = szara płaska linia.
const WYKRES_DNI = 30, WYK_W = 80, WYK_H = 24;
function punkty30(odc, dzis) {
  const gr = dodajDni(dzis, -WYKRES_DNI), m = new Map();
  (odc || []).forEach(o => { const c = Array.isArray(o) ? o[1] : o.c, d = Array.isArray(o) ? o[0] : o.d; if (d && d > gr && d <= dzis && typeof c === 'number' && isFinite(c)) m.set(d, c); });   // błędy odczytu (bez ceny) pomijamy; jeden odczyt na dzień
  return [...m.entries()].sort((a, b) => a[0].localeCompare(b[0]));
}
// N268: ten sam wykres w Indeksie (/indeks/ – ceny dzień po dniu w miesiącu). Opcje `o` (bez nich – jak na /ceny/ od N262):
//   od/do – wspólna oś X (RRRR-MM-DD) dla wszystkich pozycji; przerwa – najdłuższy odstęp w dniach, który łączymy linią (dłuższa luka
//   albo dzień bez odczytu = przerwa w linii, NIGDY zero; pojedynczy punkt między przerwami = kropka); okres – tekst do opisu
//   („w listopadzie 2026”); min – najmniej punktów (domyślnie 3). Punkty: [data, cena|null] – null = brak odczytu.
const { dniMiedzy, odcinki } = require('./indeks_wykres.js');   // N273: jeden kod dzielenia linii na odcinki (też duży wykres Indeksu – w przeglądarce)
function wykres(pkt, kier, nazwa, j, o = {}) {
  const pelne = (pkt || []).filter(x => x[1] != null && isFinite(x[1]));
  if (pelne.length < (o.min || 3)) return '';
  const v = pelne.map(x => x[1]), mn = Math.min(...v), mx = Math.max(...v), plaska = mx - mn < 1e-9;
  const t0 = Date.parse(o.od || pelne[0][0]), dt = Date.parse(o.do || pelne[pelne.length - 1][0]) - t0 || 1, P = 3;
  const r1 = x => String(Math.round(x * 2) / 2);   // współrzędne co 0,5 px – mały plik
  const xy = ([d, c]) => [r1(P + (Date.parse(d) - t0) / dt * (WYK_W - 2 * P)), r1(plaska ? WYK_H / 2 : WYK_H - P - (c - mn) / (mx - mn) * (WYK_H - 2 * P))];
  const kl = plaska ? 'bz' : kier === 'dn' ? 'dn' : kier === 'up' ? 'up' : 'bz';
  const teraz = v[v.length - 1];
  const okres = o.okres || `w ostatnich ${WYKRES_DNI} dniach`, kon = o.okres ? `na koniec ${cena(teraz, j)} (${dm(pelne[pelne.length - 1][0])})` : `teraz ${cena(teraz, j)}`;
  const OD = odcinki(pkt, o.przerwa == null ? Infinity : o.przerwa), luki = OD.length - 1;
  const opis = nbsp(`${nazwa} ${okres}: ${plaska ? `bez zmian, ${cena(teraz, j)}` : `od ${cena(mn, j)} do ${cena(mx, j)}, ${kon}`}${luki ? `; ${luki === 1 ? 'jedna przerwa' : luki + ' przerwy'} w odczytach` : ''}.`).replace(/\.\.$/, '.');   // „zł/mies.” – bez podwójnej kropki
  const ost = xy(pelne[pelne.length - 1]);
  const linie = OD.map(sg => sg.length > 1 ? `<path d="M${sg.map(p => xy(p).join(' ')).join('L')}" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round" stroke-linecap="round"/>`
    : sg[0] !== pelne[pelne.length - 1] ? `<circle cx="${xy(sg[0])[0]}" cy="${xy(sg[0])[1]}" r="1.5" fill="currentColor"/>` : '').join('');
  return `<svg class="cz-w ${kl}" viewBox="0 0 ${WYK_W} ${WYK_H}" width="${WYK_W}" height="${WYK_H}" role="img" aria-label="${esc(opis)}"><title>${esc(opis)}</title>${linie}<circle cx="${ost[0]}" cy="${ost[1]}" r="2.5" fill="currentColor"/></svg>`;
}

function wiersz(p, baza) {
  const z = p.zmiana, kl = z ? (z.d < 0 ? 'dn' : 'up') : '';
  const zm = z ? `<p class="cz-z ${kl}"><b>${z.d < 0 ? '▼' : '▲'} ${roznica(z.d, p.j)} (${z.d < 0 ? '−' : '+'}${procent(z.pr)})</b> od ${dm(p.od)}</p>`
    : p.odc.length ? `<p class="cz-z">bez zmian od ${dm(p.odc[0].d)}</p>` : '';
  const zr = p.url ? `<a href="${esc(p.url)}" target="_blank" rel="noopener nofollow">${esc(p.zrodlo || p.url.replace(/^https?:\/\/(www\.)?/, '').split('/')[0])}</a>` : esc(p.zrodlo || '');
  const bl = p.bledy >= 2 ? `<p class="cz-b">Nie udało się sprawdzić ceny ostatnio (${p.bledy} razy z rzędu) – pokazujemy ostatnią potwierdzoną.</p>` : '';
  return `<li class="cz" id="c-${p.id}">
 <div class="cz-g">${ikona(p.ik, 'tik cz-i')}<div class="cz-t"><h3>${esc(p.nazwa)}</h3><p class="cz-c"><b>${cena(p.teraz, p.j)}</b>${p.opak && p.opak.cena_za && p.opak.j !== 'szt.' ? `<small class="cz-op1">${esc(opakT(p.opak))} · ${esc(cena(p.opak.cena_za, p.opak.j_za))}</small>` : ''}${wykres(p.wyk, kl, p.krotko || p.nazwa, p.j)}</p></div></div>
 ${zm}${bl}
 <p class="cz-s">Źródło: ${zr}${p.data ? `, sprawdzone ${dataPL(p.data)}` : ''}${p.zDanych ? ' (cena w kalkulatorze)' : ''}${p.link ? ` · <a href="${baza}${p.link}">${p.link.startsWith('/kalkulatory/') ? 'Kalkulator' : 'Porównaj'}</a>` : ''}</p>
</li>`;
}

// N284: gramatura (koszyk Frisco.pl) – „200 g”, „1,5 l”, „8 szt.”; cena za kg/l jak w sklepie
const liczbaPL = (v, m = 2) => v.toLocaleString('pl-PL', { maximumFractionDigits: m }).replace(/\s/g, ' ');
const opakT = o => !o ? '' : (o.j === 'kg' || o.j === 'l') && o.ilosc < 1 ? `${liczbaPL(o.ilosc * 1000, 1)} ${o.j === 'kg' ? 'g' : 'ml'}` : `${liczbaPL(o.ilosc, 3)} ${o.j}`;
const zaJ = o => o && o.j_za ? o.j_za.split('/')[1] : '';
// N284: „Mniej w opakowaniu” – zmiany gramatury tego samego produktu z ostatnich `dni` dni (tylko mniejsze opakowania); brak = nic
function mniejWOpak(P, dzis, dni = 30) {
  const gr = dodajDni(dzis, -dni);
  return P.flatMap(p => (p.gramatura || []).filter(g => g.data > gr && g.data <= dzis && g.przed && g.po && g.po.j === g.przed.j && g.po.ilosc < g.przed.ilosc)
    .map(g => ({ id: p.id, ik: p.ik, krotko: p.krotko || p.nazwa, nazwa: p.nazwa, data: g.data, przed: g.przed, po: g.po,
      pr: g.przed.cena_za && g.po.cena_za ? (g.po.cena_za - g.przed.cena_za) / g.przed.cena_za * 100 : null }))).sort((a, b) => b.data.localeCompare(a.data));
}
// „Masło: 180 g zamiast 200 g (od 3.12) – kilogram drożej o 11%: 34,94 zł zamiast 31,45 zł.”
const zdOpak = g => nbsp(`${g.krotko}: ${opakT(g.po)} zamiast ${opakT(g.przed)} (od ${dm(g.data)})` + (g.pr != null && Math.abs(g.pr) >= 0.05
  ? ` – ${zaJ(g.po) === 'kg' ? 'kilogram' : zaJ(g.po) === 'l' ? 'litr' : 'sztuka'} ${g.pr > 0 ? 'drożej' : 'taniej'} o ${procent(g.pr)}: ${roznica(g.po.cena_za, '').trim()} zamiast ${roznica(g.przed.cena_za, '').trim()}.` : '.'));
const sekcjaOpak = (L, baza, h = 'hop') => L.length ? `<section class="card cz-op" aria-labelledby="${h}"><h2 id="${h}">Mniej w opakowaniu</h2>
<p class="cz-s">Ten sam produkt, mniejsze opakowanie – to nie jest zmiana ceny na półce, ale za kilogram płacisz więcej.</p>
<ul class="cz-tl">
${L.map(g => `<li class="cz-top up">${ikona('package', 'tik cz-ti')}<p>${esc(zdOpak(g))} <a href="${baza}/ceny/#c-${g.id}">Zobacz →</a></p></li>`).join('\n')}
</ul></section>` : '';

// zW = N262: wykres 30 dni pod zdaniem (tylko tygodnik – na /ceny/ wykres jest przy pozycji niżej)
const zdTop = (t, baza, zW) => `<li class="cz-top ${t.gora ? 'up' : 'dn'}">${ikona(t.gora ? 'trending-up' : 'trending-down', 'tik cz-ti')}<p>${esc(t.zd).replace(/(\d[\d \u00a0]*(?:,\d+)?[ \u00a0](?:zł|gr)) (mniej|więcej|taniej|drożej)/, '<b>$1 $2</b>')}${t.link ? ` <a href="${baza}${t.link}">Policz →</a>` : ''}${zW && t.wyk ? wykres(t.wyk, t.gora ? 'up' : 'dn', t.krotko || '', t.j) : ''}</p></li>`;

// N270: przy 70+ cenach – na górze tylko zmiany („W tym tygodniu”), niżej „Wszystkie ceny”: każda grupa zwinięta (nagłówek + ile cen i zmian),
// w środku najpierw ceny zmienione w ostatnich 30 dniach. Link „#c-<id>” (kalkulator → „Zobacz zmiany cen”) sam rozwija swoją grupę.
const lCen = n => `${n} ${n === 1 ? 'cena' : n % 10 >= 2 && n % 10 <= 4 && (n % 100 < 10 || n % 100 >= 20) ? 'ceny' : 'cen'}`;
const lZm = n => `${n} ${n === 1 ? 'zmiana' : n % 10 >= 2 && n % 10 <= 4 && (n % 100 < 10 || n % 100 >= 20) ? 'zmiany' : 'zmian'}`;
const SKLEP = { 'frisco.pl': 'Frisco.pl', 'rossmann.pl': 'Rossmann' };   // N284: + Rossmann (tabletki Finish w „Chemii gospodarczej”)   // N270: uczciwie – koszyk z jednego sklepu internetowego, nie średnia dla Polski
const notaSklep = w => { const s = [...new Set(w.map(p => p.zrodlo).filter(z => SKLEP[z]))]; return s.length ? `<p class="cz-s cz-sk">Ceny z ${s.length > 1 ? 'konkretnych sklepów' : 'konkretnego sklepu'} (${s.map(z => SKLEP[z]).join(', ')}), nie średnia dla Polski.${s.every(z => z === 'frisco.pl') ? ' Cena regularna, bez promocji.' : ''}</p>` : ''; };
// N284: przy ~200 cenach dwa działy: „Rachunki i usługi” (prąd, paliwa, abonamenty…) i „Zakupy w sklepie” (grupy z cenami Frisco.pl – 17 kategorii)
const GRUPA_ATR = 'Atrakcje dla rodzin';
// N296: tylko napis na /ceny/ (id grupy i dane bez zmian) – „Zakupy” (Allegro Smart!, dostawa, Castorama) myliło się z działem „Zakupy w sklepie”
const NAPIS_GR = { 'Zakupy': 'Dostawa i inne zakupy' };   // N296: osobny dział na końcu /ceny/
const sklepowa = (P, g) => P.some(p => p.grupa === g && SKLEP[p.zrodlo]);
// ---------- N285: paliwa według województw ----------
// Pozycje z „woj” (16 województw × Pb95, ON, LPG; autocentrum.pl – średnia ze zgłoszeń kierowców z 24 h) są w grupie „Paliwa”, ale bez wyboru
// NIE widać ich (pierwszy ekran i liczby na /ceny/ bez zmian). Wybór „Twoje województwo” (wygląd jak na /okazje/, N282) w grupie Paliwa:
// zamiast średniej krajowej pokazuje cenę w województwie + jedno zdanie z różnicą do średniej w Polsce. Cena starsza niż WOJ_DNI dni
// (brak zgłoszeń) – nie pokazujemy jej, zostaje średnia krajowa. localStorage tylko po wyborze; nic nie wysyłamy.
const WOJ_DNI = 3;
const wojMsc = w => w.split('-').map(x => x[0].toUpperCase() + x.slice(1)).join('-').replace(/e$/, 'em');   // podlaskie → Podlaskiem
// „Benzyna 95 w Podlaskiem 6,12 zł – 9 gr taniej niż średnio w Polsce.”
function zdWoj(x, kraj) {
  const d = Math.round((x.teraz - kraj.teraz) * 100) / 100, a = Math.abs(d);
  const ile = a < 1 ? `${Math.round(a * 100)} gr` : roznica(a, x.j);
  return nbsp(`${x.krotko} ${x.teraz.toLocaleString('pl-PL', { minimumFractionDigits: 2, maximumFractionDigits: 2 })} zł – ${a < 0.005 ? 'tyle samo co średnio w Polsce' : `${ile} ${d < 0 ? 'taniej' : 'drożej'} niż średnio w Polsce`}.`);
}
function wojWiersze(P, g, dzis) {
  const gr = dodajDni(dzis, -WOJ_DNI);
  return P.filter(p => p.grupa === g && p.woj && p.data && p.data >= gr).map(x => {
    const k = P.find(p => p.id === x.krajowa);
    return k ? Object.assign({}, x, { wzd: zdWoj(x, k) }) : null;
  }).filter(Boolean);
}
const WOJ16 = ['dolnośląskie', 'kujawsko-pomorskie', 'lubelskie', 'lubuskie', 'łódzkie', 'małopolskie', 'mazowieckie', 'opolskie', 'podkarpackie', 'podlaskie', 'pomorskie', 'śląskie', 'świętokrzyskie', 'warmińsko-mazurskie', 'wielkopolskie', 'zachodniopomorskie'];
// wszystkie 16 województw zawsze na liście (przewidywalnie); bez świeżej ceny w województwie zostaje średnia w Polsce (napis pod listą)
const wojWybor = W => { const L = WOJ16;
  return `<div class="ok-wf cz-wf"><label for="cz-woj">${ikona('map-pin', 'tik m')}Twoje województwo</label><select id="cz-woj"><option value="">Cała Polska (średnia)</option>${L.map(w => `<option value="${esc(w)}">${esc(w)}</option>`).join('')}</select></div>
<p class="cz-s cz-wfp">Ceny w województwie: średnia ze zgłoszeń kierowców z ostatniej doby (autocentrum.pl). Brak świeżej ceny – pokazujemy średnią w Polsce.</p>`; };
const WOJ_JS = "(function(){var s=document.getElementById('cz-woj');if(!s)return;var K='ile_ceny_woj_v1',w='';try{w=localStorage.getItem(K)||''}catch(e){}"
  + "function pokaz(){[].forEach.call(document.querySelectorAll('.cz-woj'),function(l){l.hidden=!w||l.dataset.woj!==w});"
  + "[].forEach.call(document.querySelectorAll('[data-kraj]'),function(l){l.hidden=!!w&&!!document.querySelector('.cz-woj[data-woj=\"'+w+'\"][data-krajowa=\"'+l.dataset.kraj+'\"]')})}"
  + "if(w&&![].some.call(s.options,function(o){return o.value===w}))w='';s.value=w;pokaz();"
  + "s.addEventListener('change',function(){w=s.value;try{if(w)localStorage.setItem(K,w);else localStorage.removeItem(K)}catch(e){}pokaz()})})()";

function trescCeny(P, grupy, dzis, baza, tygodniki) {
  const T = top(P), gr30 = dodajDni(dzis, -30), OP = mniejWOpak(P, dzis);
  const wszG = (grupy || []).concat([...new Set(P.map(p => p.grupa))].filter(g => !(grupy || []).includes(g)));
  // N296: dział = nagłówek na tle strony (bez białej karty) + JEDNA ramka z grupami jako niskie wiersze oddzielone cienką linią
  const dzial = (G, tytul, opis) => { const w = P.filter(p => !p.woj && G.includes(p.grupa)); return G.length && w.length ? `<section class="cz-dz" aria-labelledby="hdz-${gid(tytul)}"><h2 id="hdz-${gid(tytul)}">${esc(tytul)} <span class="cz-dn">${lCen(w.length)}</span></h2><p class="cz-do">${opis}</p>
<div class="card cz-dl">
${G.map(g => sekcja(g, G.length === 1 && g === tytul ? 'Zobacz wszystkie ceny' : '')).join('\n')}
</div></section>` : ''; };
  const sekcja = (g, etyk) => {
    const w = P.filter(p => p.grupa === g && !p.woj), W = wojWiersze(P, g, dzis);
    if (!w.length) return '';
    const zm = w.filter(p => p.zmiana && p.od >= gr30).sort((a, b) => (b.od || '').localeCompare(a.od || '')), bez = w.filter(p => !zm.includes(p));
    return `<details class="cz-gr" id="g-${gid(g)}"><summary><h3 class="cz-gt">${esc(etyk || NAPIS_GR[g] || g)}</h3><span class="cz-gs">${lCen(w.length)}${zm.length ? ` · <b>${lZm(zm.length)}</b> w 30 dni` : ''}</span></summary>
${notaSklep(w)}${W.length ? wojWybor(W) : ''}<ul class="cz-l">\n${zm.concat(bez).map(p => { const ww = W.filter(x => x.krajowa === p.id);   // N285: wiersze województwa zaraz pod średnią krajową, którą zastępują
  return (ww.length ? wiersz(p, baza).replace('<li class="cz"', `<li class="cz" data-kraj="${p.id}"`) : wiersz(p, baza))
    + ww.map(x => '\n' + wiersz(x, baza).replace('<li class="cz"', `<li class="cz cz-woj" data-woj="${esc(x.woj)}" data-krajowa="${x.krajowa}" hidden`).replace('<div class="cz-g">', `<p class="cz-wz">${esc(x.wzd)}</p>\n <div class="cz-g">`)).join(''); }).join('\n')}\n</ul>
</details>`;
  };
  // N296: trzy działy, od najważniejszego dla zwykłego człowieka: rachunki i paliwo → zakupy w sklepie → atrakcje dla rodzin
  const gA = wszG.filter(g => g === GRUPA_ATR), gS = wszG.filter(g => !gA.includes(g) && sklepowa(P, g)), gR = wszG.filter(g => !gS.includes(g) && !gA.includes(g));
  const sekcje = gS.length || gA.length
    ? dzial(gR, 'Rachunki i paliwo', 'Prąd, gaz, paliwo, bilety, abonamenty, apteka. Dotknij grupy, żeby zobaczyć ceny.') + '\n'
      + dzial(gS, 'Zakupy w sklepie', 'Jedzenie, chemia, higiena – ceny regularne z konkretnego sklepu internetowego (prawie wszystkie z Frisco.pl), nie średnia dla Polski.') + '\n'
      + dzial(gA, 'Atrakcje dla rodzin', 'Bilety do parków wodnych, zoo, wesołych miasteczek, parków trampolin – z oficjalnych cenników.')
    : dzial(wszG, 'Wszystkie ceny', 'Dotknij grupy, żeby zobaczyć ceny.');
  const ost = tygodniki.length ? tygodniki[0] : null;
  return `<section class="card cz-tyg" aria-labelledby="htg"><h2 id="htg">W tym tygodniu</h2>
${T.length ? `<ol class="cz-tl">\n${T.map(t => zdTop(t, baza)).join('\n')}\n</ol>` : '<p class="pyt">W tym tygodniu żadna ze śledzonych cen się nie zmieniła.</p>'}
<p class="cz-tyd"><a href="${baza}/tydzien/${ost ? ost + '/' : ''}">${ikona('calendar', 'tik m')}${ost ? 'Tygodnik: co niedzielę 5 zmian' : `Tygodnik w każdą niedzielę – pierwszy ${dm(TYDZIEN_START)}`} →</a></p>
</section>
${sekcjaOpak(OP, baza)}${sekcje}
${P.some(p => p.woj) ? `<script>${WOJ_JS}</script>` : ''}
<script>(function(){function o(){var h=location.hash.slice(1),e=h&&document.getElementById(decodeURIComponent(h)),d=e&&e.closest('details');if(d&&!d.open){d.open=true;e.scrollIntoView()}}o();addEventListener('hashchange',o)})()</script>`;
}

// ---------- N327: strona główna – „Co się zmieniło w tym tygodniu” ----------
// Świeżość: cena potwierdzona przez automat w ciągu ostatnich dni wg częstotliwości źródła (pole co z fabryka silnik/ceny_dzis.py):
// codziennie → 3 dni, co tydzień → 9 dni; ceny wpisywane ręcznie (bez automatu) na głównej się nie pokazują – nie wiemy, czy są aktualne.
const SWIEZE_DNI = co => /codziennie/.test(co || '') ? 3 : /tydzie/.test(co || '') ? 9 : 0;
const swieza = (p, dzis) => { const n = SWIEZE_DNI(p.co), d = p.ostatni_ok || (p.odc && p.odc.length ? p.odc[p.odc.length - 1].d : null); return !!(n && d && d >= dodajDni(dzis, -n) && d <= dzis); };
// 3 największe zmiany tygodnia (top – ta sama kolejność i to samo zdanie ze skutkiem w zł co „W tym tygodniu” na /ceny/), tylko świeże ceny;
// bez linków przy zdaniach (na głównej ten sam link najwyżej raz – N234); brak zmian → '' (blok się nie pokazuje)
function glownaZmiany(P, dzis, baza, n = 3) {
  const T = top(P.filter(p => swieza(p, dzis)), n);
  if (!T.length) return '';
  const sk = T.map(t => !!SKLEP[(P.find(p => p.id === t.id) || {}).zrodlo]);
  const nota = sk.every(Boolean) ? 'Ceny z konkretnego sklepu, nie średnia dla Polski.' : sk.some(Boolean) ? 'Ceny zakupów z konkretnego sklepu, nie średnia dla Polski.' : '';
  return `<section class="card gl-zm" aria-labelledby="hgz" data-poza-szukaniem><h2 id="hgz">Co się zmieniło w tym tygodniu</h2>
<ol class="cz-tl">${T.map(t => zdTop(Object.assign({}, t, { link: null, zd: t.zd.replace(/(\d) (l|ml|kg|g|szt\.)(?=[ ).,])/g, '$1\u00a0$2') }), baza)).join('')}</ol>${nota ? `<p class="cz-s gl-nota">${nota}</p>` : ''}<a class="wszystkie" href="${baza}/ceny/#htg">Wszystkie zmiany →</a></section>`;
}

// ---------- tygodnik ----------
const niedziela = dzis => { const d = new Date(dzis + 'T12:00:00Z').getUTCDay(); return dodajDni(dzis, -d); };   // ostatnia niedziela ≤ dziś
const tygodnikiNaDysku = () => { try { return fs.readdirSync('dane/tydzien').filter(n => /^\d{4}-\d{2}-\d{2}\.json$/.test(n)).map(n => n.slice(0, 10)).sort().reverse(); } catch (e) { return []; } };

// zrzut tygodnika: 5 zmian tygodnia + 1 dobra okazja + 1 porada z rankingu (porada co tydzień inna – kolejna z rankingu)
function tydzienZrzut(I, P, RANK, d, dzisBud) {
  const ok = N214.wyroznione(N214.okazje(I, dzisBud)).wyr[0] || null, R = RANK.pozycje;   // N252: pierwsza z „Najlepsze teraz” na /okazje/
  const okZd = ok && I.okazjaZdanie ? I.okazjaZdanie(ok, kwota) : null;
  const nrTyg = Math.max(0, Math.round((Date.parse(d) - Date.parse(TYDZIEN_START)) / (7 * 864e5)));
  const por = R.length ? R[nrTyg % R.length] : null;
  return {
    _info: 'N215: tygodnik – zrzut danych z dnia wydania (generuje zbuduj.js w niedzielę; nie zmienia się później). Nie edytuj ręcznie.',
    data: d, zbudowano: dzisBud, probny: TYDZIEN_PROBNE.includes(d),
    zmiany: top(P), bez_zmian: P.filter(p => !p.woj && !p.tydzien).length, wszystkie: P.filter(p => !p.woj).length,   // N285: bez cen w województwach
    ...(mniejWOpak(P, d, 7).length ? { opak: mniejWOpak(P, d, 7) } : {}),   // N284: „Mniej w opakowaniu” z tygodnia (tylko gdy wykryto)
    okazja: ok ? Object.assign({ id: ok.id, t: ok.t, ik: ok.ik, zysk: ok.zysk, dla: ok.dla, do: ok.do || '' }, okZd ? { rodzaj: ok.rodzaj, za: okZd.a, kk: okZd.k, zb: okZd.b, start: !!okZd.start } : {}) : null,   // N252: zdanie wg rodzaju (tylko strona; mowa filmu bez zmian)
    porada: por ? { id: por.id, t: por.t, ik: por.ik, kw: por.kw, zal: por.zal, url: por.url } : null
  };
}

// N215b: zrzut tygodnika za ostatnią niedzielę ≤ dzis (od TYDZIEN_START), jeśli jeszcze go nie ma – zbuduj.js i tydzien_zrzut.js (fabryka, niedziela rano)
function zrzutJesliBrak(I, P, RANK, dzis) {
  const nd = niedziela(dzis), plik = `dane/tydzien/${nd}.json`;
  if (nd < TYDZIEN_START) return { nd, plik: null, nowy: false };
  fs.mkdirSync('dane/tydzien', { recursive: true });
  if (fs.existsSync(plik)) return { nd, plik, nowy: false };
  fs.writeFileSync(plik, JSON.stringify(tydzienZrzut(I, P, RANK, nd, dzis), null, 1) + '\n');
  return { nd, plik, nowy: true };
}

function trescTydzien(Z, baza, okr = '') {   // N234: okr = okruszki (HTML) na górze pierwszej karty
  const ok = Z.okazja, por = Z.porada;
  return `<section class="card rk-glowa">${okr}<p class="cz-data">${Z.probny ? '<span class="cz-pr">Wydanie próbne</span> ' : ''}Niedziela, ${dlugaData(Z.data)}</p><h1>Co <mark>potaniało</mark>, co podrożało?</h1>
<p class="pyt">5 zmian cen z tego tygodnia, jedna dobra okazja i jedna porada. Każda zmiana przeliczona na złotówki.</p></section>
<section class="card cz-tyg" aria-labelledby="h5"><h2 id="h5">${Z.zmiany.length ? (Z.zmiany.length === 1 ? 'Zmiana tygodnia' : `${Z.zmiany.length} zmian${Z.zmiany.length <= 4 ? 'y' : ''} tygodnia`) : 'Zmiany tygodnia'}</h2>
${Z.zmiany.length ? `<ol class="cz-tl">\n${Z.zmiany.map(t => zdTop(t, baza, true)).join('\n')}\n</ol>` : '<p class="pyt">W tym tygodniu żadna ze śledzonych cen się nie zmieniła.</p>'}
${Z.zmiany.some(t => t.wyk) ? `<p class="cz-s">Wykresy: ostatnie ${WYKRES_DNI} dni.</p>` : ''}
${Z.bez_zmian ? `<p class="cz-s">Bez zmian: ${Z.bez_zmian} z ${Z.wszystkie} śledzonych cen.</p>` : ''}
</section>
${sekcjaOpak(Z.opak || [], baza, 'hopt')}
${ok ? `<section class="card cz-x" aria-labelledby="hok"><h2 id="hok">Dobra okazja</h2>
<div class="rk-g">${ikona(ok.ik, 'tik rk-i')}<div class="rk-tt"><h3 class="rk-t">${esc(ok.t)}</h3><p class="rk-kw ok-zd">${ok.za || ok.zb ? `${ok.za ? esc(ok.za) + ' ' : ''}<b>${ok.kk || kwota(ok.zysk)}</b>${ok.start ? '' : ok.zb ? ' ' + esc(ok.zb) : '.'}` : `<b>${kwota(ok.zysk)}</b> <small>zostaje w kieszeni</small>`}</p>${ok.start && ok.zb && (ok.za || ok.zb) ? `<p class="ok-nc">${esc(ok.zb)}</p>` : ''}</div></div>
<p class="ok-w"><b>Dla kogo:</b> ${esc(ok.dla)}</p>${ok.do ? `<p class="ok-w"><b>Do kiedy:</b> ${dataPL(ok.do)}</p>` : ''}
<p class="rk-l"><a href="${baza}/okazje/${ok.id ? '#o-' + ok.id : ''}">${ikona('sparkles', 'tik m')}${ok.id ? 'Szczegóły i przypomnienie' : 'Wszystkie okazje'}</a></p></section>` : ''}
${por ? `<section class="card cz-x" aria-labelledby="hpo"><h2 id="hpo">Porada tygodnia</h2>
<div class="rk-g">${ikona(por.ik, 'tik rk-i')}<div class="rk-tt"><h3 class="rk-t">${esc(por.t)}</h3><p class="rk-kw"><b>${kwota(por.kw)}</b> <small>na rok</small></p></div></div>
<p class="rk-z">${esc(por.zal)}</p>
<p class="rk-l"><a href="${baza}${por.url}">${ikona('calculator', 'tik m')}Kalkulator</a><a href="${baza}/oszczednosci/">${ikona('pig-money', 'tik m')}Ranking oszczędności</a></p></section>` : ''}
<section class="card"><p class="rk-l cz-nav"><a href="${baza}/ceny/">${ikona('receipt', 'tik m')}Wszystkie ceny dziś</a><a href="${baza}/tydzien/">${ikona('calendar', 'tik m')}Poprzednie tygodniki</a></p>
<p class="pyt rk-st">Stan cen z ${dataPL(Z.zbudowano)}. Zmiany liczymy tylko z potwierdzonych odczytów ze stron sklepów i serwisów. To nie jest porada.</p></section>`;
}

function trescArchiwum(lista, baza, okr = '') {
  return `<section class="card rk-glowa">${okr}<h1>Wszystkie <mark>wydania</mark></h1>
<p class="pyt">W każdą niedzielę: 5 zmian cen z tygodnia, jedna dobra okazja i jedna porada.</p></section>
${lista.length ? `<ol class="cz-arch">\n${lista.map(Z => `<li class="card"><a href="${baza}/tydzien/${Z.data}/"><b>${dlugaData(Z.data)}</b>${Z.probny ? ' <span class="cz-pr">próbny</span>' : ''}<small>${esc(Z.zmiany[0] ? Z.zmiany[0].zd : 'Ceny bez zmian.')}</small></a></li>`).join('\n')}\n</ol>`
    : `<section class="card"><p class="pyt">Pierwszy tygodnik: niedziela, ${dlugaData(TYDZIEN_START)}. Do tego czasu zobacz <a href="${baza}/ceny/">ceny dziś</a>.</p></section>`}`;
}

module.exports = { glownaZmiany, swieza, wzor, frazaSk, kwotaSk, okSk, mniejWOpak, zdOpak, opakT, wykres, odcinki, dniMiedzy, WYKRES_DNI, TYDZIEN_START, TYDZIEN_PROBNE, pozycje, top, kalkZmiany, trescCeny, niedziela, tygodnikiNaDysku, tydzienZrzut, zrzutJesliBrak, trescTydzien, trescArchiwum, zdanie, cena, dodajDni };
