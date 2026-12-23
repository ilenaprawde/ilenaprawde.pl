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

// ---------- N330: aktualność ceny (wg częstotliwości źródła – pole „co” z fabryka silnik/ceny_dzis.py) ----------
// „Sprawdzono dziś” / „Odczyt sprzed N dni” / „Brak aktualnej ceny” – ostatni POTWIERDZONY odczyt starszy niż limit dla częstotliwości:
// codziennie → 3 dni, co tydzień → 9 dni, raz w miesiącu → 35 dni, ręcznie → 45 dni. Cena bez aktualnego odczytu zostaje na liście
// (z dopiskiem), ale NIE idzie do „W tym tygodniu”, Tygodnika, filmu ani na główną.
const LIMIT_DNI = co => /codziennie/.test(co || '') ? 3 : /tydzie/.test(co || '') ? 9 : /miesi/.test(co || '') ? 35 : /ręcznie/.test(co || '') ? 45 : 9;
const dniOd = (d, dzis) => Math.round((Date.parse(dzis + 'T12:00:00Z') - Date.parse(d + 'T12:00:00Z')) / 864e5);
function aktualnosc(p, dzis) {
  const d = p.ostatni_ok || (p.odc && p.odc.length ? p.odc[p.odc.length - 1].d : null) || p.data;
  if (!d) return { st: 'brak', dni: null, d: null };
  const n = Math.max(0, dniOd(d, dzis));
  return { st: n > LIMIT_DNI(p.co) ? 'brak' : n === 0 ? 'dzis' : 'stary', dni: n, d };
}
const aktualna = p => !p.akt || p.akt.st !== 'brak';
const dniPL = n => `${n} ${n === 1 ? 'dnia' : 'dni'}`;
const aktTekst = a => a.st === 'dzis' ? 'Sprawdzono dziś' : a.st === 'stary' ? `Odczyt sprzed ${dniPL(a.dni)}` : `Brak aktualnej ceny${a.d ? ` – ostatni odczyt ${dm(a.d)}` : ''}`;
const aktHtml = a => a ? `<p class="cz-a ${a.st}">${a.st === 'dzis' ? ikona('check', 'tik') : a.st === 'brak' ? ikona('alert-triangle', 'tik') : ikona('clock', 'tik')}${aktTekst(a)}</p>` : '';

// ---------- N330: działy /ceny/<id>/ – podział długiej strony (decyzja Pawła 15.12.2026) ----------
// Każda grupa z ceny_dzis.json należy do DOKŁADNIE jednego działu. Grupy sklepowe (ceny z Frisco.pl itd.) + Apteka → „zywnosc”;
// grupa spoza listy (nowa) → dział „transport” (Dostawa i bilety) + uwaga w budowie.
const DZIALY = [
  { id: 'zywnosc', nazwa: 'Jedzenie i chemia', bn: 'w sklepie', ik: 'shopping-cart', st: 'Co podrożało w sklepie spożywczym?', h1: ['Co podrożało w ', 'sklepie', '?'],
    pyt: 'Chleb, mleko, mięso, owoce, chemia, higiena i apteka – ceny regularne z konkretnego sklepu internetowego.', grupy: ['Apteka'], sklepowe: true },
  { id: 'paliwa', nazwa: 'Paliwa', bn: 'paliw', ik: 'gas-station', st: 'Ile kosztuje paliwo dziś?', h1: ['Ile kosztuje ', 'paliwo', ' dziś?'],
    pyt: 'Benzyna 95, olej napędowy i LPG – średnio w Polsce i w Twoim województwie.', grupy: ['Paliwa'] },
  { id: 'energia', nazwa: 'Prąd, gaz, opał i śmieci', bn: 'prądu i gazu', ik: 'bolt', st: 'Ile kosztuje prąd i gaz?', h1: ['Ile kosztuje ', 'prąd', ' i gaz?'],
    pyt: 'Prąd (G11 i G12) i gaz dla domu, drewno opałowe z nadleśnictw i opłata za śmieci – z oficjalnych cenników.', grupy: ['Prąd', 'Gaz', 'Opał', 'Wywóz śmieci'] },   // N347: Opał, Wywóz śmieci
  { id: 'abonamenty', nazwa: 'Abonamenty i serwisy', bn: 'abonamentów', ik: 'device-mobile', st: 'Ile kosztują abonamenty i serwisy?', h1: ['Ile kosztują ', 'abonamenty', '?'],
    pyt: 'Abonamenty na telefon, Netflix, HBO Max, Disney+, Spotify i inne serwisy – ceny z oficjalnych stron.', grupy: ['Abonamenty na telefon', 'Serwisy i subskrypcje'] },
  { id: 'transport', nazwa: 'Dostawa i bilety', bn: 'dostawy', ik: 'bus', st: 'Ile kosztuje dostawa i bilet?', h1: ['Ile kosztuje ', 'dostawa', ' i bilet?'],
    pyt: 'Bilet miesięczny w Twoim mieście, bilety komunikacji miejskiej, dostawa paczek, Allegro Smart! i materiały budowlane.', grupy: ['Komunikacja miejska', 'Zakupy'], reszta: true },
  { id: 'atrakcje', nazwa: 'Atrakcje dla rodzin', bn: 'atrakcji', ik: 'ticket', st: 'Ile kosztują bilety do atrakcji?', h1: ['Ile kosztują ', 'bilety', ' do atrakcji?'],
    pyt: 'Parki wodne, termy, zoo, parki rozrywki i trampoliny – bilety z oficjalnych cenników.', grupy: ['Atrakcje dla rodzin'] },
];
// id działu dla grupy (P – wszystkie pozycje: grupa sklepowa = ma ceny z SKLEP)
function dzialGrupy(g, P) {
  const d = DZIALY.find(x => x.grupy.includes(g)) || (sklepowa(P, g) ? DZIALY.find(x => x.sklepowe) : null) || DZIALY.find(x => x.reszta);
  return d.id;
}
const urlPoz = (p, baza = '') => `${baza}/ceny/${p.dz || 'zywnosc'}/#c-${p.id}`;

// ---------- N343b: JEDNO zachowanie „nazwa produktu → historia ceny” ----------
// Link /ceny/<dział>/#c-<id> → strona działu sama rozwija grupę i „Historię ceny” (HASH_JS niżej, duży wykres N340) i przewija do ceny.
// Link TYLKO dla ceny, którą naprawdę śledzimy: średnia krajowa / produkt z działem i ≥ 2 odczytami (jest co pokazać w historii). Inaczej zwykły tekst.
const maHistorie = p => !!p && !p.woj && !!p.dz && (p.odc || []).length >= 2;
// html = już bezpieczny HTML (nazwa po esc); kl = klasa linku
const linkHistorii = (p, baza, html, kl = 'cz-hl') => maHistorie(p) ? `<a class="${kl}" href="${urlPoz(p, baza)}">${html}</a>` : html;
// mały link „historia ceny →” (tabele, karta kategorii) – pusty, gdy ceny nie śledzimy
const malyHistorii = (p, baza, tekst = 'historia ceny →') => maHistorie(p) ? `<a class="cz-hm" href="${urlPoz(p, baza)}">${tekst}</a>` : '';
// wygląd linków (inline – proba.css bez zmian, żeby archiwalne wydania /tydzien/ i /indeks/ zostały bajt w bajt): nazwa podkreślona, mały link pogrubiony
const HL_CSS = 'a.cz-hl,.ix-tab th[scope=row] a.cz-hl{font-weight:700;text-decoration:underline;text-decoration-thickness:1px;text-underline-offset:3px}.cz-hm,.ix-tab th[scope=row] a.ix-pl{font-size:14px;font-weight:700;white-space:nowrap}';
const zeStylem = html => /class="cz-h[lm]"/.test(html) ? html + `<style>${HL_CSS}</style>` : html;
const mapaHistorii = P => { const M = new Map(); P.forEach(p => { if (maHistorie(p)) M.set(p.id, p); }); return M; };
// pole kalkulatora (obiekt z dane.js), z którego pozycja /ceny/ bierze cenę – ta sama logika co zDane (wspólne stałe @PRAD, @PALIWO, @WIGC)
function polePozycji(I, kalk, pole) {
  if (!kalk) return null;
  if (WSPOLNE[kalk]) { const x = I[WSPOLNE[kalk][0]]; return x && pole && x[pole] && x[pole].v != null ? x[pole] : x || null; }
  const c = I.KALK.find(k => k.id === kalk); return (c && c.in.find(f => f.id === pole)) || null;
}
// klucze historii w tabelach kalkulatora („Co jest w cenie?”, „Ceny w przykładzie”): 'fr:<id produktu w sklepie>' albo '<kalk>:<pole>' (także '@WIGC:mi').
// Dopasowanie po kluczu: produkt sklepu = pole fr pozycji (eksport fabryki: jedna pozycja = jeden produkt), pole = TEN SAM obiekt pola co pozycja.
// Zwraca { url(klucz) → adres|null, mapa(klucze) → {klucz: adres} }.
function historiaKluczy(I, P, baza = '') {
  const M = [...mapaHistorii(P).values()], fr = new Map(), pola = new Map();
  M.forEach(p => { (p.fr || []).forEach(x => { if (!fr.has(x)) fr.set(x, p); }); const o = polePozycji(I, p.kalk, p.pole); if (o && !pola.has(o)) pola.set(o, p); });
  const poz = k => { if (!k) return null; const i = k.indexOf(':'); if (i < 0) return null;
    if (k.slice(0, i) === 'fr') return fr.get(k.slice(i + 1)) || null;
    const o = polePozycji(I, k.slice(0, i), k.slice(i + 1)); return (o && pola.get(o)) || null; };
  const url = k => { const p = poz(k); return p ? urlPoz(p, baza) : null; };
  return { poz, url, mapa: K => { const o = {}; K.forEach(k => { const u = url(k); if (u) o[k] = u; }); return o; } };
}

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
  // N330: aktualność odczytu i dział (/ceny/<dział>/) każdej pozycji
  P.forEach(p => { p.akt = aktualnosc(p, dzis); p.dz = dzialGrupy(p.grupa, P); });
  [...new Set(P.map(p => p.grupa))].filter(g => !DZIALY.some(d => d.grupy.includes(g)) && !sklepowa(P, g)).forEach(g => uwagi.push(`ceny: grupa „${g}” bez działu w DZIALY (strony_ceny.js) – trafia do /ceny/transport/`));
  return { P, uwagi };
}

// 3–5 największych zmian tygodnia (tylko ze skutkiem w zł), od największego skutku (N286: skutek miesięczny albo na jednym opakowaniu)
// N285: ceny w województwach nie idą do „W tym tygodniu” ani do Tygodnika (tylko średnie krajowe); „film”: false (atrakcje) → bf (nie do filmu)
// N319: pozycja, której 2 ostatnie odczyty z rzędu się nie udały (bledy ≥ 2 – np. paliwa 11–12.12.2026), nie idzie do zmian tygodnia ani do Tygodnika/filmu:
// „teraz” to wtedy stara potwierdzona cena – nie podajemy jej jako nowej (na /ceny/ zostaje z dopiskiem „Nie udało się sprawdzić ceny ostatnio…”)
const top = (P, n = 5) => P.filter(p => !p.woj && !p.miasto && p.skutek && maSkutek(p.tydzien) && !((p.bledy || 0) >= 2) && aktualna(p))   // N330: bez cen nieaktualnych
  .sort((a, b) => Math.abs(b.tydzien.zl) - Math.abs(a.tydzien.zl)).slice(0, n)
  .map(p => ({ id: p.id, ik: p.ik, zd: zdanie(p, p.tydzien), link: p.link, zl: Math.round(p.tydzien.zl * 100) / 100, gora: p.tydzien.d > 0,
    // N215b: pola do automatu filmu „Tygodnik” (fabryka silnik/tygodnik_film.py) – te same liczby co w zdaniu
    krotko: p.krotko, r: p.r || 'm', ...(p.film === false ? { bf: true } : {}), pr: Math.round(p.tydzien.pr * 10) / 10, t: p.skutek.zal != null ? p.skutek.zal : p.skutek.za, w: wzor(p.skutek), ...(okSk(p.skutek) ? { ok: true } : {}), j: p.j,   // N286: w = 'm' (miesiąc) | 'j' (jedna sztuka)
    stara: p.tydzien.stara, nowa: p.teraz, od: p.tydzien.od,
    wyk: p.wyk && p.wyk.length >= 3 ? p.wyk : undefined }));   // N262: punkty wykresu (30 dni) do tygodnika – zrzut nie zmienia się później

// kalkulatory, których cena zmieniła się w ostatnich 30 dniach: id kalkulatora → id pozycji na /ceny/
function kalkZmiany(I, P, dzis) {
  const out = {}, kand = {}, gr = dodajDni(dzis, -30);
  P.filter(p => !p.woj && p.zmiana && p.od >= gr).forEach(p => {   // N285: link z kalkulatora prowadzi do średniej krajowej
    const ids = new Set();
    const w = WSPOLNE[p.wspolne] || WSPOLNE[p.kalk];   // wspólna stała (prąd, paliwo) – wszystkie kalkulatory, które jej używają
    if (w) { const st = I[w[0]]; I.KALK.filter(c => c.in.includes(st)).forEach(c => ids.add(c.id)); }
    if (p.kalk && !WSPOLNE[p.kalk]) ids.add(p.kalk);
    if (p.skutek && p.skutek.k) ids.add(p.skutek.k);
    if (p.link && !p.link.startsWith('/')) ids.add(p.link);
    ids.forEach(id => { (kand[id] = kand[id] || []).push(p); });
  });
  // N343b: kilka zmienionych cen jednego kalkulatora → ta z największym skutkiem w zł (ta sama kolejność co karta kategorii), potem najnowsza zmiana
  Object.entries(kand).forEach(([id, L]) => { out[id] = L.slice().sort((a, b) => Math.abs(b.zmiana.zl || 0) - Math.abs(a.zmiana.zl || 0) || Math.abs(b.zmiana.pr) - Math.abs(a.zmiana.pr) || (b.od || '').localeCompare(a.od || ''))[0].id; });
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

// N333: rodzaj liczby przy każdej cenie – średnia podana przez źródło (paliwa: kraj / województwo) / cena w jednym sklepie / cena u źródła
// (cennik firmy, taryfa) / cena z kalkulatora sprawdzona ręcznie; sam rodzaj, bez ocen
// N340: co ile dni automat sprawdza cenę (pole co z fabryki) – wykres: przerwa w linii po dłuższej luce, linia schodkowa przy odczytach co tydzień / co miesiąc
const CO_DNI = co => /codziennie/.test(co || '') ? 1 : /tydzie/.test(co || '') ? 7 : /miesi/.test(co || '') ? 30 : 7;
// N340: wygląd dużego wykresu w „Historii ceny” (tylko /ceny/<dział>/ – nie w proba.css, żeby /indeks/ i /tydzien/ się nie zmieniały)
const CZW_CSS = '.cz-t h3 a.cz-nz{display:inline-block;padding:12px 0;margin:-12px 0;color:inherit}.cz-t h3 a.cz-nz:focus-visible{outline:3px solid var(--akc);outline-offset:2px}.cz-h[open]{margin-left:0}.cz-h summary{min-height:44px}.cz-h[open] summary{margin-left:46px}.cz-h ul{margin-left:46px}'
  + '.czw{margin:4px 0 10px}.czw-z{display:flex;gap:6px;flex-wrap:wrap;margin:0 0 8px}'
  + '.czw-z button{min-height:44px;padding:0 14px;border:2px solid var(--linia);border-radius:22px;background:var(--karta);color:var(--tekst);font:inherit;font-size:14px;font-weight:700;cursor:pointer;-webkit-tap-highlight-color:transparent}'
  + '.czw-z button[aria-pressed=true]{background:var(--tekst);border-color:var(--tekst);color:var(--karta)}.czw-z button:focus-visible,.czw-b:focus-visible{outline:3px solid var(--akc);outline-offset:2px}'
  + '.czw-wn{margin:0 0 4px;font-size:15px;line-height:1.4;color:var(--tekst)}.czw-b{position:relative;border-radius:8px;padding-left:12px}'
  + '.czw .ix-d{max-width:none;font-size:12.5px;overflow:visible}.czw .ix-d.czw-g g circle:not(.kon){display:none}.czw .ix-d .czw-gr{stroke:var(--mut);stroke-width:1.5;stroke-dasharray:4 3}'
  + '.czw-p{margin:4px 0 0;font-size:13px;line-height:1.4;color:var(--mut)}';
const rodzajCeny = p => p.woj ? 'Średnia w województwie' : /średni/i.test(p.nazwa || '') ? 'Średnia w Polsce' : SKLEP[p.zrodlo] ? 'Cena w jednym sklepie'
  : p.zDanych ? 'Cena sprawdzona ręcznie' : 'Cena u źródła';
// N351: nazwa produktu na karcie działu = link do jego „Historii ceny” (ten sam adres i HASH_JS co N343b; bez JS – zwykła kotwica na tej samej stronie).
// Cena w województwie (karta widoczna po wyborze) też – ma własną kartę z historią; < 2 odczyty = zwykły tekst.
const nazwaHistorii = (p, baza) => linkHistorii(p.woj ? Object.assign({}, p, { woj: '' }) : p, baza, esc(p.nazwa), 'cz-hl cz-nz');
function wiersz(p, baza) {
  const z = p.zmiana, kl = z ? (z.d < 0 ? 'dn' : 'up') : '';
  const zm = z ? `<p class="cz-z ${kl}"><b>${z.d < 0 ? '▼' : '▲'} ${roznica(z.d, p.j)} (${z.d < 0 ? '−' : '+'}${procent(z.pr)})</b> od ${dm(p.od)}</p>`
    : p.odc.length && !(p.akt && p.akt.st === 'brak') ? `<p class="cz-z">bez zmian od ${dm(p.odc[0].d)}</p>` : '';   // N330: przy „Brak aktualnej ceny” bez trzeciej daty
  const zr = p.url ? `<a href="${esc(p.url)}" target="_blank" rel="noopener nofollow">${esc(p.zrodlo || p.url.replace(/^https?:\/\/(www\.)?/, '').split('/')[0])}</a>` : esc(p.zrodlo || '');
  const bl = p.bledy >= 2 && !(p.akt && p.akt.st === 'brak') ? `<p class="cz-b">Nie udało się sprawdzić ceny ostatnio (${p.bledy} razy z rzędu) – pokazujemy ostatnią potwierdzoną.</p>` : '';
  // N330: historia – zmiany ceny z ostatnich 120 dni (najnowsze pierwsze, do 8), tylko gdy cena się zmieniała
  // N340: „Historia ceny” przy KAŻDEJ cenie z ≥ 2 odczytami; po rozwinięciu duży wykres z filtrem 30 dni · 90 dni · Rok (ceny_wykres.js,
  // dane /dane/ceny_historia/<id>.json); bez JS – ta sama lista zmian co dotąd
  const hist = []; (p.odc || []).forEach(o => { if (!hist.length || Math.abs(hist[hist.length - 1].c - o.c) > 1e-9) hist.push(o); });
  const hi = (p.odc || []).length >= 2 ? `<details class="cz-h" data-h="${esc(p.id)}" data-j="${esc(p.j || 'zł')}" data-k="${esc(p.krotko || p.nazwa)}" data-co="${CO_DNI(p.co)}"><summary>Historia ceny</summary><ul>${hist.slice(-8).reverse().map((o, k) => `<li>od ${dm(o.d)}: <b>${cena(o.c, p.j)}</b></li>`).join('')}</ul></details>` : '';
  return `<li class="cz" id="c-${p.id}">
 <div class="cz-g">${ikona(p.ik, 'tik cz-i')}<div class="cz-t"><h3>${nazwaHistorii(p, baza)}</h3><p class="cz-c"><b>${cena(p.teraz, p.j)}</b>${p.opak && p.opak.cena_za && p.opak.j !== 'szt.' ? `<small class="cz-op1">${esc(opakT(p.opak))} · ${esc(cena(p.opak.cena_za, p.opak.j_za))}</small>` : ''}${wykres(p.wyk, kl, p.krotko || p.nazwa, p.j)}</p></div></div>
 ${zm}${aktHtml(p.akt)}${bl}${hi}
 <p class="cz-s">${rodzajCeny(p)} · źródło: ${zr}${p.data ? `, sprawdzone ${dataPL(p.data)}` : ''}${p.zDanych ? ' (cena w kalkulatorze)' : ''}${p.link ? ` · <a href="${baza}${p.link}">${p.link.startsWith('/kalkulatory/') ? 'Kalkulator' : 'Porównaj'}</a>` : ''}</p>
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
    .map(g => ({ id: p.id, dz: p.dz, ik: p.ik, krotko: p.krotko || p.nazwa, nazwa: p.nazwa, data: g.data, przed: g.przed, po: g.po,
      pr: g.przed.cena_za && g.po.cena_za ? (g.po.cena_za - g.przed.cena_za) / g.przed.cena_za * 100 : null }))).sort((a, b) => b.data.localeCompare(a.data));
}
// „Masło: 180 g zamiast 200 g (od 3.12) – kilogram drożej o 11%: 34,94 zł zamiast 31,45 zł.”
const zdOpak = g => nbsp(`${g.krotko}: ${opakT(g.po)} zamiast ${opakT(g.przed)} (od ${dm(g.data)})` + (g.pr != null && Math.abs(g.pr) >= 0.05
  ? ` – ${zaJ(g.po) === 'kg' ? 'kilogram' : zaJ(g.po) === 'l' ? 'litr' : 'sztuka'} ${g.pr > 0 ? 'drożej' : 'taniej'} o ${procent(g.pr)}: ${roznica(g.po.cena_za, '').trim()} zamiast ${roznica(g.przed.cena_za, '').trim()}.` : '.'));
const zdOpakHtml = (g, baza, H) => { const t = esc(zdOpak(g)), k = esc(nbsp(g.krotko)), p = H && H.get(g.id);
  return p && t.startsWith(k + ':') ? linkHistorii(p, baza, k) + t.slice(k.length) : t; };
const sekcjaOpak = (L, baza, h = 'hop', H = null) => L.length ? `<section class="card cz-op" aria-labelledby="${h}"><h2 id="${h}">Mniej w opakowaniu</h2>
<p class="cz-s">Ten sam produkt, mniejsze opakowanie – to nie jest zmiana ceny na półce, ale za kilogram płacisz więcej.</p>
<ul class="cz-tl">
${L.map(g => `<li class="cz-top up">${ikona('package', 'tik cz-ti')}<p>${H ? zdOpakHtml(g, baza, H) : `${esc(zdOpak(g))} <a href="${baza}/ceny/${g.dz || 'zywnosc'}/#c-${g.id}">Zobacz →</a>`}</p></li>`).join('\n')}
</ul></section>` : '';

// zW = N262: wykres 30 dni pod zdaniem (tylko tygodnik – na /ceny/ wykres jest przy pozycji niżej)
// N343b: H = mapa id → pozycja (mapaHistorii) – nazwa na początku zdania prowadzi do historii ceny; bez H (główna, archiwalne tygodniki) – jak dawniej
const zdNazwa = (t, baza, H) => { const z = esc(t.zd), k = esc(nbsp(t.krotko || '')), p = H && H.get(t.id);
  return p && k && z.startsWith(k + ' ') ? linkHistorii(p, baza, k) + z.slice(k.length) : z; };
const zdTop = (t, baza, zW, H) => `<li class="cz-top ${t.gora ? 'up' : 'dn'}">${ikona(t.gora ? 'trending-up' : 'trending-down', 'tik cz-ti')}<p>${zdNazwa(t, baza, H).replace(/(\d[\d \u00a0]*(?:,\d+)?[ \u00a0](?:zł|gr)) (mniej|więcej|taniej|drożej)/, '<b>$1 $2</b>')}${t.link ? ` <a href="${baza}${t.link}">Policz →</a>` : ''}${zW && t.wyk ? wykres(t.wyk, t.gora ? 'up' : 'dn', t.krotko || '', t.j) : ''}</p></li>`;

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
  + "function zH(){var h=location.hash.slice(1),t=h&&document.getElementById(decodeURIComponent(h));if(t&&t.dataset.woj){w=t.dataset.woj;s.value=w;pokaz()}}"   // N343: wynik „Szukaj ceny” w województwie → pokaż to województwo (bez zapisu)
  + "if(w&&![].some.call(s.options,function(o){return o.value===w}))w='';s.value=w;pokaz();zH();addEventListener('hashchange',zH);"
  + "s.addEventListener('change',function(){w=s.value;try{if(w)localStorage.setItem(K,w);else localStorage.removeItem(K)}catch(e){}pokaz()})})()";

// ---------- N347: bilet miesięczny w miastach ----------
// Pozycje z „miasto” (bilet miesięczny / 30-dniowy normalny z oficjalnej strony przewoźnika; „mieszkaniec” = cena dla mieszkańca) w grupie
// „Komunikacja miejska”. Bez wyboru widać tylko jedno zdanie „od X zł (miasto) do Y zł (miasto)” (ceny dla każdego, z aktualnym odczytem);
// wybór „Twoje miasto” (jak województwa – N285) pokazuje wiersze tego miasta. localStorage tylko po wyborze; nic nie wysyłamy.
// Nie idą do „W tym tygodniu”, Tygodnika ani filmu (top() pomija „miasto”); w Indeksie – osobna grupa (fabryka silnik/indeks.py).
const lMiast = n => `${n} ${n === 1 ? 'mieście' : 'miastach'}`;
const miastaL = M => [...new Set(M.map(p => p.miasto))].sort((a, b) => a.localeCompare(b, 'pl'));
const zl0 = v => `${Number(v).toLocaleString('pl-PL', { maximumFractionDigits: 2 })} zł`;
function zdMiasta(M) {
  const L = M.filter(p => !p.mieszkaniec && aktualna(p) && p.teraz != null).sort((a, b) => a.teraz - b.teraz);
  if (L.length < 2) return '';
  const a = L[0], b = L[L.length - 1];
  return nbsp(`Bilet miesięczny normalny w ${lMiast(L.length)}: od ${zl0(a.teraz)} (${a.miasto}) do ${zl0(b.teraz)} (${b.miasto}). Ceny z oficjalnych stron przewoźników; okres i zasięg biletu są różne – szczegóły przy cenie.`);
}
// N364: link do najnowszego raportu o biletach (dział Raporty) pod zdaniem „od X zł do Y zł” – ustawia zbuduj.js (ustawRaport)
let RAPORT_B = null;
const ustawRaport = r => { RAPORT_B = r; };
const miastaBlok = (M, baza) => `<div class="ok-wf cz-wf"><label for="cz-mia">${ikona('map-pin', 'tik m')}Twoje miasto</label><select id="cz-mia"><option value="">Wybierz miasto</option>${miastaL(M).map(m => `<option value="${esc(m)}">${esc(m)}</option>`).join('')}</select></div>
<p class="cz-s cz-wfp">${esc(zdMiasta(M))}</p>
${RAPORT_B ? `<p class="cz-s cz-rap"><a href="${baza}${RAPORT_B.u}">Raport: ${esc(RAPORT_B.t)} →</a></p>\n` : ''}<ul class="cz-l">\n${[...M].sort((a, b) => a.miasto.localeCompare(b.miasto, 'pl') || (a.mieszkaniec ? 1 : 0) - (b.mieszkaniec ? 1 : 0)).map(p => wiersz(p, baza).replace('<li class="cz"', `<li class="cz cz-mia" data-mia="${esc(p.miasto)}" hidden`)).join('\n')}\n</ul>`;
const MIA_JS = "(function(){var s=document.getElementById('cz-mia');if(!s)return;var K='ile_ceny_miasto_v1',w='';try{w=localStorage.getItem(K)||''}catch(e){}"
  + "function pokaz(){[].forEach.call(document.querySelectorAll('.cz-mia'),function(l){l.hidden=!w||l.dataset.mia!==w})}"
  + "function zH(){var h=location.hash.slice(1),t=h&&document.getElementById(decodeURIComponent(h));if(t&&t.dataset.mia){w=t.dataset.mia;s.value=w;pokaz()}}"   // wynik „Szukaj ceny” → pokaż to miasto (bez zapisu)
  + "if(w&&![].some.call(s.options,function(o){return o.value===w}))w='';s.value=w;pokaz();zH();addEventListener('hashchange',zH);"
  + "s.addEventListener('change',function(){w=s.value;try{if(w)localStorage.setItem(K,w);else localStorage.removeItem(K)}catch(e){}pokaz()})})()";

// N330: jedna grupa jako zwijana sekcja (lista: najpierw ceny zmienione w 30 dniach; wiersze województwa pod średnią krajową – N285)
function sekcjaGrupy(P, g, dzis, baza, otwarta) {
  const gr30 = dodajDni(dzis, -30), w = P.filter(p => p.grupa === g && !p.woj && !p.miasto), W = wojWiersze(P, g, dzis), M = P.filter(p => p.grupa === g && p.miasto);
  if (!w.length && !M.length) return '';
  const zm = w.filter(p => p.zmiana && p.od >= gr30).sort((a, b) => (b.od || '').localeCompare(a.od || '')), bez = w.filter(p => !zm.includes(p));
  return `<details class="cz-gr" id="g-${gid(g)}"${otwarta ? ' open' : ''}><summary><h3 class="cz-gt">${esc(NAPIS_GR[g] || g)}</h3><span class="cz-gs">${w.length ? lCen(w.length) : ''}${M.length ? `${w.length ? ' · ' : ''}bilet miesięczny w ${lMiast(miastaL(M).length)}` : ''}${zm.length ? ` · <b>${lZm(zm.length)}</b> w 30 dni` : ''}</span></summary>
${notaSklep(w)}${W.length ? wojWybor(W) : ''}<ul class="cz-l">\n${zm.concat(bez).map(p => { const ww = W.filter(x => x.krajowa === p.id);
  return (ww.length ? wiersz(p, baza).replace('<li class="cz"', `<li class="cz" data-kraj="${p.id}"`) : wiersz(p, baza))
    + ww.map(x => '\n' + wiersz(x, baza).replace('<li class="cz"', `<li class="cz cz-woj" data-woj="${esc(x.woj)}" data-krajowa="${x.krajowa}" hidden`).replace('<div class="cz-g">', `<p class="cz-wz">${esc(x.wzd)}</p>\n <div class="cz-g">`)).join(''); }).join('\n')}\n</ul>
${M.length ? miastaBlok(M, baza) : ''}</details>`;
}
// N343: kotwica #c-<id> (też z „Szukaj ceny”) otwiera grupę i od razu „Historię ceny” z wykresem (N340)
// N343b: też klik w link do ceny na TEJ SAMEJ stronie, gdy adres się nie zmienia (ta sama kotwica, historia zwinięta ręcznie) – wspólne dla wszystkich linków #c-<id>
// N351: klik w nazwę produktu (i każdy link #c-<id> na tej samej stronie) – bez przeładowania: history.replaceState(#c-<id>) + o(); Ctrl/Cmd/Shift = zwykłe zachowanie przeglądarki.
const HASH_JS = "(function(){function o(h){h=h||location.hash.slice(1);var e=h&&document.getElementById(decodeURIComponent(h));if(!e)return;var d=e.closest('details');while(d){d.open=true;d=d.parentElement&&d.parentElement.closest('details')}"
  + "var hh=e.classList.contains('cz')&&e.querySelector('.cz-h');if(hh)hh.open=true;e.scrollIntoView()}o();addEventListener('hashchange',function(){o()});"
  + "document.addEventListener('click',function(v){var a=v.target.closest&&v.target.closest('a[href*=\"#c-\"]');if(!a||a.pathname!==location.pathname||v.ctrlKey||v.metaKey||v.shiftKey)return;v.preventDefault();if(a.hash!==location.hash)try{history.replaceState(null,'',a.hash)}catch(x){location.hash=a.hash;return}o(a.hash.slice(1))})})()";
// grupy działu w kolejności z ceny_dzis.json (potem nowe)
const grupyDzialu = (D, P, grupy) => { const wsz = (grupy || []).concat([...new Set(P.map(p => p.grupa))].filter(g => !(grupy || []).includes(g)));
  const G = wsz.filter(g => P.some(p => p.grupa === g && p.dz === D.id));
  return D.sklepowe ? G.filter(g => !D.grupy.includes(g)).concat(G.filter(g => D.grupy.includes(g))) : G; };   // Apteka na końcu „Jedzenia i chemii”
const zmiany30 = (L, dzis) => L.filter(p => !p.woj && !p.miasto && p.zmiana && p.od >= dodajDni(dzis, -30)).length;

// ---------- N343: „Szukaj ceny” na /ceny/ i /ceny/<dział>/ ----------
// Jedna logika z „Czego szukasz?” (szukaj.js: znajdzCeny). Indeks budowany TU, wstawiany w HTML strony jako <script type="application/json" id="czsz">
// (nie z /dane/ceny_dzis.json – zablokowany dla robotów, N340b): ceny tylko z nazwą źródła przy każdym wyniku (N330). Nic nie wysyłamy, nic nie zapisujemy.
// Zwięzły zapis (strona i tak jest długa): e = [h krótka nazwa, n pełna nazwa (bez „(Frisco.pl)”), s słowa do szukania (grupa, województwo;
// znormalizowane, bez słów z nazw), id, numer działu w dz, c cena dziś, z zmiana („▲ 3% od 12.12”) albo „brak aktualnej ceny”, k up|dn|'',
// numer źródła w r, w województwo ('' = średnia w Polsce)]. Przeglądarka (szukaj.js) zamienia wiersze na obiekty i buduje adres /ceny/<dział>/#c-<id>.
const SYN_CENY = [['olej napędowy', 'diesel', 'ropa'], ['benzyna', 'pb95', 'bezołowiowa'], ['lpg', 'autogaz'], ['jajka', 'jaja'], ['ziemniaki', 'kartofle'], ['pieluchy', 'pieluszki']];
function indeksSzukaj(P, syn, norm, dzis) {   // dzis: ceny w województwach tylko te, które strona pokazuje (świeże – jak wojWiersze)
  const R = [], gr = dodajDni(dzis, -WOJ_DNI);
  const e = P.filter(p => !p.woj || (p.data && p.data >= gr && P.some(k => k.id === p.krajowa))).map(p => {
    const z = p.zmiana, br = p.akt && p.akt.st === 'brak', zr = SKLEP[p.zrodlo] || p.zrodlo || '';
    if (!R.includes(zr)) R.push(zr);
    const h = p.krotko || p.nazwa, n = p.nazwa.replace(/\s*\((Frisco\.pl|Rossmann)\)\s*$/i, '').replace(/\s*\([^)]*VAT[^)]*\)/g, ''), tyt = new Set(norm(`${h} ${n}`).split(' '));
    const s = [...new Set(norm([p.grupa, NAPIS_GR[p.grupa] || '', p.woj || '', p.miasto ? `${p.miasto} bilet miesięczny 30-dniowy okresowy` : ''].join(' ')).split(' '))].filter(w => w && !tyt.has(w)).join(' ');
    return [h, n === h ? '' : n, s, p.id, DZIALY.findIndex(x => x.id === p.dz), cena(p.teraz, p.j),
      br ? 'brak aktualnej ceny' : z ? `${z.d < 0 ? '▼' : '▲'} ${procent(z.pr)} od ${dm(p.od)}` : '', !br && z ? (z.d < 0 ? 'dn' : 'up') : '', R.indexOf(zr), p.woj || '',
      // N343c (widok „Wszystkie A–Z”): [10] zmiana w zł („0,20 zł”), [11] aktualność (0 = dziś, N = dni, -1 = brak), [12] id średniej krajowej (wiersz województwa)
      !br && z ? roznica(z.d, p.j) : '', !p.akt || p.akt.st === 'brak' ? -1 : p.akt.st === 'dzis' ? 0 : p.akt.dni, p.woj ? p.krajowa || '' : '',
      // N381 (strzałki ↑ ↓): [13] ta sama zmiana w % bez zaokrąglenia do sortowania; 0 = bez zmiany albo poza sortowaniem: nieaktualna (N330),
      // 2 nieudane odczyty z rzędu (N319 – jak w „W tym tygodniu”), cena w województwie. Zmiany gramatury nie są zmianą ceny (N284) – nie ma ich w p.zmiana.
      !br && z && !p.woj && !((p.bledy || 0) >= 2) ? Math.round(z.pr * 100) / 100 : 0];
  });
  return { syn: SYN_CENY.concat(syn || []), dz: DZIALY.map(D => [D.id, D.nazwa]), r: R, e };
}
// ---------- N343c: /ceny/ – przełącznik widoku „Po działach” (domyślnie) / „Wszystkie A–Z” ----------
// Lista A–Z rysuje przeglądarka (szukaj.js) z TEGO SAMEGO indeksu w HTML (#czsz) – bez drugiej kopii cen w treści (Google widzi tylko widok po działach,
// bez duplikatu), bez plików /dane/ (N340b). Bez JS przełącznik i sekcja zostają ukryte (hidden) – zwykły widok po działach. Zapis widoku TYLKO po kliknięciu.
// N381 (decyzja Pawła 22.12.2026): dwie strzałki obok przełącznika – ↑ „najbardziej podrożało”, ↓ „najbardziej potaniało” (sekcja #czso, też rysowana z #czsz;
// ponowne dotknięcie wraca do poprzedniego widoku; nic nie zapisujemy). Kolor nie jest jedyną informacją: kierunek strzałki + podpis.
const strzalka = (k, d, podpis) => `<button type="button" class="str-${k}" data-sort="${k}" aria-pressed="false" aria-label="Najbardziej ${podpis}" title="Najbardziej ${podpis}"><svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="${d}"/></svg><span>${podpis}</span></button>`;
const widokAZ = () => `<div class="czv" id="czv" role="group" aria-label="Jak pokazać ceny" hidden><button type="button" data-w="dz" aria-pressed="true">Po działach</button><button type="button" data-w="az" aria-pressed="false">Wszystkie A–Z</button><span class="cz-str">${strzalka('up', 'M12 20v-16M5 11l7 -7l7 7', 'podrożało')}${strzalka('dn', 'M12 4v16M5 13l7 7l7 -7', 'potaniało')}</span></div>
<section class="card cz-az" id="czaz" aria-labelledby="haz" hidden><h2 id="haz">Wszystkie ceny A–Z</h2><p class="cz-s" id="czaz-n"></p><nav class="az-lit" id="czaz-lit" aria-label="Skocz do litery"></nav><div id="czaz-l"></div></section>
<section class="card cz-az" id="czso" aria-labelledby="hso" hidden><h2 id="hso">Największe zmiany cen</h2><p class="cz-s" id="czso-n" aria-live="polite"></p><ol id="czso-l"></ol></section>`;
const formSzukaj = (I, baza = '') => `<form class="card szukaj czs" id="czf" role="search" action="${baza}/ceny/" method="get"><label class="sz-l" for="czq">${ikona('search', 'tik')}Szukaj ceny</label><input id="czq" name="q" type="search" placeholder="Szukaj: mleko, masło, benzyna…" autocomplete="off" enterkeyhint="search"><div class="sz-w czs-w" id="czw" aria-live="polite" hidden></div></form>
<script type="application/json" id="czsz">${JSON.stringify(I).replace(/</g, '\\u003c')}</script>`;

// /ceny/ – krótkie podsumowanie: „W tym tygodniu” (5 największych zmian ze skutkiem w zł, tylko ceny aktualne) + kafelki działów.
// Stare kotwice /ceny/#c-<id> i /ceny/#g-<grupa> (linki z FB, obrazków, Google) → przekierowanie do działu (bez 404, bez pustej strony).
function trescCeny(P, grupy, dzis, baza, tygodniki) {
  const T = top(P), ost = tygodniki.length ? tygodniki[0] : null;
  const kafle = DZIALY.map(D => { const L = P.filter(p => p.dz === D.id && !p.woj && !p.miasto); if (!L.length) return '';
    const zm = zmiany30(L, dzis), ak = L.filter(p => p.akt && p.akt.st === 'dzis').length, br = L.filter(p => p.akt && p.akt.st === 'brak').length;
    const podp = `${lCen(L.length)}${zm ? ` · ${lZm(zm)} w 30 dni` : ''}${ak ? ` · ${ak === L.length ? 'wszystkie' : ak} sprawdzone dziś` : ''}${br ? ` · ${br === L.length ? 'brak aktualnych cen' : br + ' bez aktualnej ceny'}` : ''}`;
    return `<li><a class="kat-w" href="${baza}/ceny/${D.id}/">${ikona(D.ik, 'ico')}<span class="kat-t"><span class="kat-n"><b>${esc(D.nazwa)}</b></span><span class="kat-p">${podp}</span></span><span class="kat-ile" aria-hidden="true">›</span></a></li>`; }).filter(Boolean);
  const kotw = {}; P.forEach(p => { kotw['c-' + p.id] = p.dz; kotw['g-' + gid(p.grupa)] = p.dz; });
  return zeStylem(`<section class="card cz-tyg" aria-labelledby="htg"><h2 id="htg">${ikona('trending-up', 'tik')}W tym tygodniu</h2>
${T.length ? `<ol class="cz-tl">\n${T.map(t => zdTop(t, baza, false, mapaHistorii(P))).join('\n')}\n</ol>` : '<p class="pyt">W tym tygodniu żadna ze śledzonych cen się nie zmieniła.</p>'}
<p class="cz-tyd"><a href="${baza}/tydzien/${ost ? ost + '/' : ''}">${ikona('calendar', 'tik m')}${ost ? 'Tygodnik: co niedzielę 5 zmian' : `Tygodnik w każdą niedzielę – pierwszy ${dm(TYDZIEN_START)}`} →</a></p>
</section>
<section class="card cz-kaf" aria-labelledby="hgr"><h2 id="hgr">${ikona('category', 'tik')}Ceny według grup</h2>
<ul class="kat-lista" style="--wr:${Math.ceil(kafle.length / 2)}">${kafle.join('')}</ul>
<p class="cz-s cz-kafs">Przy każdej cenie piszemy, kiedy ją sprawdziliśmy. Ceny bez aktualnego odczytu nie wchodzą do zmian tygodnia.</p></section>
<script>(function(){var K=${JSON.stringify(kotw)},h=location.hash.slice(1);if(h&&K[h])location.replace('${baza}/ceny/'+K[h]+'/#'+h)})()</script>`);
}

// /ceny/<dział>/ – zmiany tygodnia w dziale (zdanie ze skutkiem w zł), „Mniej w opakowaniu”, wszystkie ceny z aktualnością i historią
function trescDzial(D, P, grupy, dzis, baza) {
  const L = P.filter(p => p.dz === D.id), G = grupyDzialu(D, P, grupy), n = L.filter(p => !p.woj && !p.miasto).length;
  const T = top(L, 10), OP = mniejWOpak(L, dzis), otw = G.length === 1 || n <= 30, H = mapaHistorii(P);
  const brak = L.filter(p => !p.woj && !p.miasto && p.akt && p.akt.st === 'brak').length;
  return `<section class="card cz-tyg" aria-labelledby="htg"><h2 id="htg">${ikona('trending-up', 'tik')}Zmiany w tym tygodniu</h2>
${T.length ? `<ol class="cz-tl">\n${T.map(t => zdTop(t, baza, false, H)).join('\n')}\n</ol>` : brak === n ? '<p class="pyt">Nie mamy aktualnych odczytów cen w tej grupie – zmian tygodnia nie liczymy. Ostatnie ceny są niżej, z datą odczytu.</p>' : '<p class="pyt">W tym tygodniu ceny w tej grupie się nie zmieniły.</p>'}
${brak && brak < n ? `<p class="cz-s">Bez aktualnego odczytu: ${lCen(brak)} – takich cen nie liczymy do zmian tygodnia.</p>` : ''}
</section>
${sekcjaOpak(OP, baza, 'hop', H)}<section class="cz-dz" aria-labelledby="hwsz"><h2 id="hwsz">Wszystkie ceny <span class="cz-dn">${lCen(n)}</span></h2><p class="cz-do">${G.length > 1 && !otw ? 'Dotknij grupy, żeby zobaczyć ceny. ' : ''}Przy każdej cenie: kiedy ją sprawdziliśmy, źródło i zmiany.</p>
<div class="card cz-dl">
${G.map(g => sekcjaGrupy(P, g, dzis, baza, otw)).join('\n')}
</div></section>
<style>${CZW_CSS}${HL_CSS}</style>
${L.some(p => p.woj) ? `<script>${WOJ_JS}</script>` : ''}${L.some(p => p.miasto) ? `<script>${MIA_JS}</script>` : ''}
<script>${HASH_JS}</script>`;
}

// ---------- N327: strona główna – „Co się zmieniło w tym tygodniu” ----------
// Świeżość: cena potwierdzona przez automat w ciągu ostatnich dni wg częstotliwości źródła (pole co z fabryka silnik/ceny_dzis.py):
// codziennie → 3 dni, co tydzień → 9 dni; ceny wpisywane ręcznie (bez automatu) na głównej się nie pokazują – nie wiemy, czy są aktualne.
// N330: ta sama aktualność co na /ceny/ (aktualnosc), a do tego tylko ceny sprawdzane automatem (ręcznie wpisanych na głównej nie pokazujemy)
const swieza = (p, dzis) => !!p.co && !/ręcznie/.test(p.co) && aktualnosc(p, dzis).st !== 'brak';
// 3 największe zmiany tygodnia (top – ta sama kolejność i to samo zdanie ze skutkiem w zł co „W tym tygodniu” na /ceny/), tylko świeże ceny;
// bez linków przy zdaniach (na głównej ten sam link najwyżej raz – N234); brak zmian → '' (blok się nie pokazuje)
function glownaZmiany(P, dzis, baza, n = 3) {
  const T = top(P.filter(p => swieza(p, dzis)), n);
  if (!T.length) return '';
  const sk = T.map(t => !!SKLEP[(P.find(p => p.id === t.id) || {}).zrodlo]);
  const nota = sk.every(Boolean) ? 'Ceny z konkretnego sklepu, nie średnia dla Polski.' : sk.some(Boolean) ? 'Ceny zakupów z konkretnego sklepu, nie średnia dla Polski.' : '';
  return `<section class="card gl-zm" aria-labelledby="hgz" data-poza-szukaniem><h2 id="hgz">${ikona('trending-up', 'tik')}Co się zmieniło w tym tygodniu</h2>
<ol class="cz-tl">${T.map(t => zdTop(Object.assign({}, t, { link: null, zd: t.zd.replace(/(\d) (l|ml|kg|g|szt\.)(?=[ ).,])/g, '$1\u00a0$2') }), baza)).join('')}</ol>${nota ? `<p class="cz-s gl-nota">${nota}</p>` : ''}<a class="wszystkie" href="${baza}/ceny/#htg">Wszystkie zmiany →</a></section>`;
}

// ---------- tygodnik ----------
const niedziela = dzis => { const d = new Date(dzis + 'T12:00:00Z').getUTCDay(); return dodajDni(dzis, -d); };   // ostatnia niedziela ≤ dziś
const tygodnikiNaDysku = () => { try { return fs.readdirSync('dane/tydzien').filter(n => /^\d{4}-\d{2}-\d{2}\.json$/.test(n)).map(n => n.slice(0, 10)).sort().reverse(); } catch (e) { return []; } };

// zrzut tygodnika: 5 zmian tygodnia + 1 dobra okazja + 1 porada z rankingu (porada co tydzień inna – kolejna z rankingu)
function tydzienZrzut(I, P, RANK, d, dzisBud) {
  const ok = N214.wyroznione(N214.naOkazjach(N214.okazje(I, dzisBud))).wyr[0] || null, R = RANK.pozycje;   // N252: pierwsza z „Najlepsze teraz” na /okazje/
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

// N343b: TYDZIEN_LINKI = pierwsze wydanie z linkami „nazwa → historia ceny”; wcześniejsze wydania bez zmian (bajt w bajt)
const TYDZIEN_LINKI = '2026-12-20';
function trescTydzien(Z, baza, okr = '', P = null) {   // N234: okr = okruszki (HTML) na górze pierwszej karty; P = pozycje /ceny/ (N343b – linki do historii)
  const H = P && Z.data >= TYDZIEN_LINKI ? mapaHistorii(P) : null;
  const ok = Z.okazja, por = Z.porada;
  const html = `<section class="card rk-glowa">${okr}<p class="cz-data">${Z.probny ? '<span class="cz-pr">Wydanie próbne</span> ' : ''}Niedziela, ${dlugaData(Z.data)}</p><h1>Co <mark>potaniało</mark>, co podrożało?</h1>
<p class="pyt">5 zmian cen z tego tygodnia, jedna dobra okazja i jedna porada. Każda zmiana przeliczona na złotówki.</p></section>
<section class="card cz-tyg" aria-labelledby="h5"><h2 id="h5">${Z.zmiany.length ? (Z.zmiany.length === 1 ? 'Zmiana tygodnia' : `${Z.zmiany.length} zmian${Z.zmiany.length <= 4 ? 'y' : ''} tygodnia`) : 'Zmiany tygodnia'}</h2>
${Z.zmiany.length ? `<ol class="cz-tl">\n${Z.zmiany.map(t => zdTop(t, baza, true, H)).join('\n')}\n</ol>` : '<p class="pyt">W tym tygodniu żadna ze śledzonych cen się nie zmieniła.</p>'}
${Z.zmiany.some(t => t.wyk) ? `<p class="cz-s">Wykresy: ostatnie ${WYKRES_DNI} dni.</p>` : ''}
${Z.bez_zmian ? `<p class="cz-s">Bez zmian: ${Z.bez_zmian} z ${Z.wszystkie} śledzonych cen.</p>` : ''}
</section>
${sekcjaOpak(Z.opak || [], baza, 'hopt', H)}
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
  return H ? zeStylem(html) : html;
}

function trescArchiwum(lista, baza, okr = '') {
  return `<section class="card rk-glowa">${okr}<h1>Wszystkie <mark>wydania</mark></h1>
<p class="pyt">W każdą niedzielę: 5 zmian cen z tygodnia, jedna dobra okazja i jedna porada.</p></section>
${lista.length ? `<ol class="cz-arch">\n${lista.map(Z => `<li class="card"><a href="${baza}/tydzien/${Z.data}/"><b>${dlugaData(Z.data)}</b>${Z.probny ? ' <span class="cz-pr">próbny</span>' : ''}<small>${esc(Z.zmiany[0] ? Z.zmiany[0].zd : 'Ceny bez zmian.')}</small></a></li>`).join('\n')}\n</ol>`
    : `<section class="card"><p class="pyt">Pierwszy tygodnik: niedziela, ${dlugaData(TYDZIEN_START)}. Do tego czasu zobacz <a href="${baza}/ceny/">ceny dziś</a>.</p></section>`}`;
}

// N330: opis SEO działu (≤ 155 znaków, od odpowiedzi z kwotą): 3 pierwsze aktualne ceny działu + liczba cen
function opisDzialu(D, P) {
  const L0 = P.filter(p => p.dz === D.id && !p.woj), L = D.sklepowe ? L0.filter(p => !D.grupy.includes(p.grupa)).concat(L0.filter(p => D.grupy.includes(p.grupa))) : L0, A = (L.some(aktualna) ? L.filter(aktualna) : L).slice(0, 3);   // brak aktualnych – ostatnie ceny z datą odczytu
  const pocz = A.map(p => nbsp(`${p.krotko || p.nazwa} ${cena(p.teraz, p.j)}${aktualna(p) || !p.akt.d ? '' : ` (${dm(p.akt.d)})`}`)).join(', ');
  const kr = pocz.length > 95 ? pocz.split(', ')[0] : pocz;
  let o = `${kr ? (kr + '.').replace(/\.\.$/, '.') + ' ' : ''}${D.nazwa}: ${lCen(L.length)} ze źródłem, datą sprawdzenia i zmianami.`;
  if (o.length > 155) o = `${(kr.split(', ').slice(0, 2).join(', ') + '.').replace(/\.\.$/, '.')} ${lCen(L.length)} ze źródłem i datą.`;
  return o.length > 155 ? o.slice(0, 154).replace(/[ ,]+\S*$/, '') + '.' : o;
}
module.exports = { LIMIT_DNI, ustawRaport, widokAZ, maHistorie, linkHistorii, malyHistorii, zeStylem, HL_CSS, mapaHistorii, historiaKluczy, TYDZIEN_LINKI, indeksSzukaj, formSzukaj, SYN_CENY, opisDzialu, lCen, DZIALY, trescDzial, aktualnosc, urlPoz, glownaZmiany, swieza, wzor, frazaSk, kwotaSk, okSk, mniejWOpak, zdOpak, opakT, wykres, odcinki, dniMiedzy, WYKRES_DNI, TYDZIEN_START, TYDZIEN_PROBNE, pozycje, top, kalkZmiany, trescCeny, niedziela, tygodnikiNaDysku, tydzienZrzut, zrzutJesliBrak, trescTydzien, trescArchiwum, zdanie, cena, dodajDni };
