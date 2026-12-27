// Ile Naprawdę – N397: nowy układ kalkulatora (pola z ikonami od razu pod wynikiem). JEDEN mechanizm dla wszystkich: dane tutaj, wygląd uklad.css,
// przeglądarka uklad.js, strona zbuduj.js. Wzory i liczby zostają w dane.js – tu są tylko ikony, krótkie nazwy i wariant.
//   NOWY_UKLAD – id kalkulatorów, które mają nowy układ NA ŻYWO pod /kalkulatory/<id>/ (włącza Paweł; N401: pierwsze 5, N402: + 43).
//                COFNIĘCIE: usuń id z tej listy (albo wpisz []), zapisz na main – workflow „przebudowa” rusza sam i wraca dawny układ, nic więcej nie trzeba zmieniać
//   PROBA      – id z próbą pod /proba/<id>/ (noindex, bez sitemap, linków i IndexNow); po decyzji Pawła → usuń id i dopisz do PO_PROBIE
//   PO_PROBIE  – próba skończona: /proba/<id>/ przekierowuje na żywy kalkulator (noindex, poza sitemap)
// UKLAD[id]: ik  = ikona pola (nazwa z ikony_strona.json); pole bez ikony dostaje „pencil”
//            n   = krótka nazwa pola [nazwa, dopisek] zamiast etykiety z dane.js (bez wpisu etykieta dzieli się sama: „Nazwa – dopisek” / „Nazwa (dopisek)”)
//            u   = jednostka w ramce pola zamiast długiej z dane.js („zł/kWh” → „zł”, gdy „za 1 kWh” jest w nazwie)
//            d   = dopisek dokładany do etykiety z dane.js (gdy długa jednostka nie mieści się w ramce, a etykietę z ceną zmienia automat)
//            pal = true: pierwsze zostaje wybór przyciskami (paliwo), choć zwykle pole do wpisania idzie przed nie (N404)
//            z   = N404: co zostaje z dopisku, gdy człowiek wpisze swoją liczbę { pole: tekst } – tylko gdy reguła `zostaje` się myli
//            op  = wariant „porównanie”: wiersz na opcję { p: pole z ceną, ik, n, pod: za co cena, u: jednostka, w: początek wiersza rachunku z wynikiem }
//            dom = nagłówek pól wspólnych, kol = nagłówki kolumn opcji, zaawT = nazwa ustawień zaawansowanych (gdy część pól jest teraz na wierzchu)
// Test: node test_uklad.js (wyniki = żywa strona, pierwsze pole ≤ 600 px na 375 × 667, 320 px, 130% czcionki, klawiatura, czytnik).
'use strict';
const NOWY_UKLAD = [
  'ogrzewanie', 'urzadzenie', 'zamiennik', 'papierosy', 'pensja-netto',   // N401
  'farelka', 'g12', 'telefon', 'stopien', 'pokoj', 'wyjazd', 'drukarka', 'gwarancja', 'dostawa', 'karp', 'wigilia', 'woda', 'kawa', 'kapsulki-czy-proszek',
  'swieze-czy-mrozone', 'fajerwerki', 'allegro-smart', 'streaming', 'podzial-abonamentu', 'sylwester', 'kino-unlimited', 'abonament-rtv', 'ferie', 'dojazd', 'sto-km',
  'bilet-okresowy', 'zwolnienie-lekarskie', 'wspolne-rozliczenie', 'renta-wdowia', 'dodatek-pielegnacyjny', 'trzynasta-emerytura',   // N402, partia A
  'suszarka', 'led', 'silownia', 'lpg', 'auto-czy-bilet', 'kara-oc', 'pralka', 'garaz', 'frytki', 'akcyza-alkohol', 'zasilek-pogrzebowy', 'zappsy',   // N402, partia B
  'lodowka', 'airfryer', 'tankowanie', 'booking', 'paczki', 'pizza', 'podroz', 'opakowanie', 'lek-dawka', 'docieplenie', 'prad-swieta', 'oplata-mocowa', 'ulga-internet', 'ulga-na-dziecko'   // N403
];
const PROBA = [];
const PO_PROBIE = ['ogrzewanie', 'urzadzenie', 'zamiennik', 'papierosy', 'pensja-netto'];
const UKLAD = {
  ogrzewanie: {
    dom: 'Twój dom', kol: ['Twoja cena', 'Koszt na rok'], zaawT: 'Więcej: piec, kaloryczność opału, opłaty stałe',
    ik: { m: 'home', o: 'wall', gs: 'receipt', sc: 'wl-pompa', ke: 'wl-wegiel', kp: 'wl-pellet', pi: 'flame', q: 'checklist' },
    u: { gs: 'zł' }, n: { gs: ['Opłaty stałe za gaz', 'na miesiąc: abonament i dystrybucja'] },
    op: [
      { p: 'ek', ik: 'wl-wegiel', n: 'Ekogroszek', pod: 'za tonę', u: 'zł', w: 'Ekogroszek' },
      { p: 'g', ik: 'flame', n: 'Gaz', pod: 'za 1 kWh z dystrybucją', u: 'zł', w: 'Gaz' },
      { p: 'p', ik: 'wl-pompa', n: 'Pompa ciepła', pod: 'prąd, za 1 kWh', u: 'zł', w: 'Pompa ciepła' },
      { p: 'pe', ik: 'wl-pellet', n: 'Pellet', pod: 'za tonę', u: 'zł', w: 'Pellet' },
      { p: 'dr', ik: 'wl-drewno', n: 'Drewno', pod: 'za metr przestrzenny', u: 'zł', w: 'Drewno' }
    ],
    uw: 'Cenę 1 kWh gazu i prądu weź z faktury – razem z dystrybucją. Opłaty stałe za gaz zmienisz niżej, w „Więcej”.'
  },
  urzadzenie: { ik: { w: 'plug', h: 'clock', dn: 'calendar', p: 'bolt' }, u: { h: 'godz.', p: 'zł' }, n: { h: ['Ile godzin dziennie', 'kwadrans = 0,25'] } },
  zamiennik: { ik: { m: 'pill', z: 'wl-tabletka', n: 'package' }, n: { m: ['Znana marka', 'cena opakowania'], z: ['Zamiennik', 'cena opakowania'] } },
  papierosy: { z: { c: '20 sztuk' }, ik: { c: 'smoking', n: 'calendar' } },
  'pensja-netto': { ik: { b: 'cash', m: 'user' }, n: { b: ['Pensja brutto', 'kwota z umowy, przed potrąceniami'] } }
};
// ---------- KROK 2 (N401 przygotowane, N402 na żywo od 24.12.2026) ----------
// 43 zwykłe kalkulatory (1–4 pola na wierzchu, bez pól znikających i własnych list). Id poza NOWY_UKLAD = dawny układ, dane tutaj wtedy nic nie zmieniają.
// Krótka nazwa (n) tylko tam, gdzie etykieta nie zawiera ceny, produktu ani daty – takie etykiety zmienia automat, więc dzielą się same.
const Z = { p: 'zł' }, PRAD = { p: 'bolt' };   // cena prądu: „za 1 kWh” jest w nazwie, w ramce sama „zł”
const M = 'miesięcznie';
// N404: wybór paliwa – te same ikony, jednostki i krótkie nazwy we wszystkich kalkulatorach z paliwem (pola PAL, SPAL, CENY_PAL w dane.js)
const PALIWA = { ik: { pal: 'gas-station', sp: 'droplet', spd: 'droplet', spg: 'droplet', pb: 'cash', on: 'cash', lpg: 'cash' }, u: { sp: 'l', spd: 'l', spg: 'l', pb: 'zł', on: 'zł', lpg: 'zł' },
  n: { pb: ['Cena za litr', 'średnia w Polsce'], on: ['Cena za litr', 'średnia w Polsce'], lpg: ['Cena za litr', 'średnia w Polsce'] } };
Object.assign(UKLAD, {
  // prąd
  farelka: { ik: { w: 'flame', h: 'clock', dn: 'calendar', ...PRAD }, u: { h: 'godz.', ...Z } },
  pralka: { ik: { tyg: 'calendar', e: 'plug', wl: 'droplet', wm: 'receipt', ...PRAD }, u: { wm: 'zł', ...Z }, n: { wm: ['Cena wody za 1 m³', 'ze ściekami (wodociągi w Warszawie, MPWiK)'] } },
  suszarka: { ik: { c: 'wash-machine', e: 'plug', tyg: 'calendar', n: 'clock', wl: 'droplet', q: 'flame', ms: 'snowflake', ...PRAD }, u: { n: 'lat', q: 'zł', ...Z } },
  g12: { ik: { k: 'receipt', pr: 'clock', g: 'bolt', gt: 'bolt', gd: 'bolt' }, u: { g: 'zł', gt: 'zł', gd: 'zł' }, n: { k: ['Prąd na cały rok', 'liczba kWh z faktury'], pr: ['Ile z tego w tańszych godzinach', 'noc i popołudnie'],
    g: ['G11 – cena 1 kWh', 'jedna cena całą dobę, z opłatą za dystrybucję'], gt: ['G12 – cena w tańszych godzinach', 'za 1 kWh, noc i popołudnie, z opłatą za dystrybucję'], gd: ['G12 – cena w droższych godzinach', 'za 1 kWh, z opłatą za dystrybucję'] } },
  led: { ik: { a: 'bulb', b: 'sparkles', h: 'clock', c: 'cash', ...PRAD }, u: { h: 'godz.', ...Z } },
  telefon: { ik: { mah: 'battery-charging', v: 'bolt', s: 'percentage', d: 'calendar', p: 'receipt' }, u: { ...Z } },
  // ogrzewanie i dom
  stopien: { ik: { k: 'flame', tn: 'thermometer', tp: 'temperature-minus', pr: 'percentage' } },
  pokoj: { ik: { k: 'flame', pd: 'home', pp: 'door', tp: 'temperature-minus' } },
  garaz: { ik: { a: 'wall', us: 'home', ud: 'door', tg: 'thermometer' } },
  wyjazd: { ik: { k: 'flame', d: 'luggage', t: 'temperature-minus' } },
  drukarka: { ik: { n: 'printer', y: 'calendar' }, u: { n: 'str.' }, n: { n: ['Ile stron drukujesz', 'w miesiącu'] } },
  gwarancja: { ik: { c: 'cash', p: 'percentage', kw: 'coin', o: 'calendar', g: 'shield-check', n: 'receipt' }, u: { p: '%' }, n: { p: ['Cena przedłużonej gwarancji', 'jako procent ceny sprzętu'], o: ['Na ile lat ma być ochrona', 'łącznie z gwarancją producenta'] } },
  // zakupy i jedzenie
  dostawa: { ik: { k: 'shopping-cart', p: 'gift', d: 'truck-delivery', x: 'package', pz: 'check' } },
  karp: { ik: { c: 'fish', f: 'fish', m: 'weight' }, u: { c: 'zł', f: 'zł' } },
  wigilia: { ik: { o: 'users', p: 'checklist', k_bar: 'coffee', k_pie: 'tools-kitchen-2', k_kar: 'fish', k_sal: 'salad', k_kap: 'salad', k_mak: 'gift', k_kom: 'bottle', k_gre: 'fish', k_ssm: 'fish', k_sol: 'fish', k_kgr: 'salad', k_kut: 'tools-kitchen-2' } },
  zappsy: { ik: { w: 'shopping-cart', p: 'device-mobile' }, u: { p: 'pkt' }, d: { p: 'cena w żappsach (punktach)' } },
  frytki: { z: { n: 'pół kilo frytek w tygodniu' }, ik: { m: 'wl-frytki', z: 'wl-ziemniak', n: 'calendar', s: 'tools-kitchen-2', o: 'bottle', ow: 'droplet', e: 'plug', ...PRAD }, u: { m: 'zł', z: 'zł', o: 'zł', ...Z } },
  woda: { ik: { os: 'users', l: 'droplet', b: 'bottle', ok: 'arrow-back-up', dz: 'wl-dzbanek', wk: 'package', t: 'wl-kran' }, u: { t: 'zł' }, n: { t: ['Woda z kranu za 1 m³', 'z odprowadzeniem ścieków, z rachunku'] } },
  kawa: { ik: { n: 'coffee', k: 'package', m: 'coffee', ks: 'package', w: 'weight', g: 'weight' } },
  'kapsulki-czy-proszek': { ik: { t: 'wash-machine', k: 'package', p: 'package', ks: 'package', pp: 'calendar' } },
  'swieze-czy-mrozone': { ik: { cs: 'salad', ws: 'weight', cm: 'snowflake', wm: 'weight', ys: 'percentage', ym: 'percentage' } },
  'akcyza-alkohol': { ik: { r: 'bottle', n: 'shopping-cart' } },
  fajerwerki: { ik: { c: 'confetti', t: 'clock' } },
  'allegro-smart': { ik: { n: 'package', k: 'truck-delivery', r: 'ticket', m: 'ticket', mm: 'calendar' }, u: { m: 'zł' }, n: { m: ['Smart! miesięczny', 'cena za miesiąc'] } },
  // abonamenty i rozrywka
  streaming: { ik: { nf: 'movie', hb: 'movie', di: 'movie', pr: 'movie', sk: 'movie', ap: 'movie', in: 'device-tv' }, u: { nf: 'zł', hb: 'zł', di: 'zł', pr: 'zł', sk: 'zł', ap: 'zł', in: 'zł' },
    n: { nf: ['Netflix', M], hb: ['HBO Max', M], di: ['Disney+', M], pr: ['Amazon Prime', M], sk: ['SkyShowtime', M], ap: ['Apple TV', M], in: ['Inny serwis', M] } },
  'podzial-abonamentu': { ik: { c: 'receipt', n: 'users', p: 'user' }, u: { c: 'zł', p: 'zł' } },
  silownia: { ik: { k: 'barbell', w: 'receipt', e: 'ticket', n: 'calendar' } },
  sylwester: { ik: { k: 'ticket', d: 'glass-champagne', n: 'bottle', b: 'tools-kitchen-2' } },
  'kino-unlimited': { n: { n: ['Ile razy chodzisz do kina', 'w miesiącu'] }, ik: { n: 'movie', b: 'ticket', g: 'map-pin', u3: 'ticket', u2: 'ticket', u1: 'ticket', s: 'calendar' } },
  'abonament-rtv': { ik: { o: 'device-tv', m: 'calendar' } },
  ferie: { ik: { d: 'users', dz: 'mood-kid', n: 'bed', c: 'home', zn: 'percentage', dn: 'snowflake', kd: 'ticket', kj: 'ticket' } },
  // auto i dojazdy
  dojazd: { ik: { km: 'map-pin', k: 'car', dn: 'calendar', ...PALIWA.ik }, u: PALIWA.u, n: PALIWA.n },
  'sto-km': { pal: true, ik: { ...PALIWA.ik, km: 'car' }, u: { ...PALIWA.u, km: 'km' }, n: { ...PALIWA.n, km: ['Ile jeździsz rocznie', 'w kilometrach'] } },
  lpg: { ik: { km: 'car', sb: 'gas-station', pb: 'cash', sg: 'flame', pg: 'cash', c: 'receipt', dk: 'shield-check' }, u: { km: 'km', sb: 'l', pb: 'zł', sg: 'l', pg: 'zł' },
    n: { km: ['Ile jeździsz rocznie', 'w kilometrach'], sb: ['Spalanie benzyny', 'litrów na 100 km'], sg: ['Spalanie LPG', 'litrów na 100 km'], pb: ['Benzyna 95 – cena litra', 'średnia w Polsce'], pg: ['LPG – cena litra', 'średnia w Polsce'] } },
  'auto-czy-bilet': { ik: { km: 'car', ...PALIWA.ik, pkr: 'map-pin', ph: 'cash', pg: 'clock', pd: 'calendar', pk: 'receipt', bil: 'bus', os: 'users' }, u: { km: 'km', pg: 'godz.', pd: 'dni', ...PALIWA.u }, n: { ...PALIWA.n, os: ['Ile osób jedzie razem', 'każda kupuje własny bilet'], km: ['Ile jeździsz autem w miesiącu', 'w kilometrach'] } },
  'bilet-okresowy': { ik: { a: 'ticket', b: 'bus' } },
  'kara-oc': { ik: { p: 'car', d: 'calendar' } },
  // pensja, podatki, świadczenia
  'zwolnienie-lekarskie': { ik: { b: 'cash', d: 'calendar', s: 'stethoscope' } },
  'wspolne-rozliczenie': { ik: { a: 'user', b: 'heart-handshake' } },
  'renta-wdowia': { ik: { w: 'old', r: 'heart-handshake' } },
  'zasilek-pogrzebowy': { ik: { kto: 'users', c: 'receipt' } },
  'dodatek-pielegnacyjny': { z: { w: 'np. mama, tata' }, ik: { w: 'old', e: 'cash', o: 'checklist' } },
  'trzynasta-emerytura': { ik: { p: 'cash' } }
});
// ---------- N403 (24.12.2026): 14 kalkulatorów z listy „mały koszt” (raport N402) ----------
// Nazwa z ceną, produktem albo datą dzieli się sama (zmienia ją automat); krótka nazwa (n) tylko dla etykiet stałych.
Object.assign(UKLAD, {
  lodowka: { ik: { a: 'fridge', b: 'sparkles', c: 'cash', ...PRAD }, u: { a: 'kWh', b: 'kWh', ...Z }, n: { a: ['Stara lodówka: prąd na rok', 'ma ok. 10–15 lat'] } },
  airfryer: { ik: { po: 'flame', af: 'tools-kitchen-2', n: 'calendar', ...PRAD }, u: { ...Z }, n: { po: ['Piekarnik', 'prąd na jedną porcję (kurczak)'], af: ['Airfryer', 'prąd na jedną porcję (kurczak)'] } },
  tankowanie: { ik: { r: 'gas-station', l: 'droplet', pb: 'cash', on: 'cash', lpg: 'cash' }, u: { pb: 'zł', on: 'zł', lpg: 'zł' },
    n: { l: ['Ile litrów', 'pełny bak Skody Octavii 1.5 TSI: 45 l'], pb: ['Benzyna 95 – cena litra', 'średnia w Polsce'], on: ['Diesel (ON) – cena litra', 'średnia w Polsce'], lpg: ['LPG – cena litra', 'średnia w Polsce'] } },
  booking: { ik: { b: 'bed', d: 'home', pk: 'info-circle', pr: 'percentage' } },
  paczki: { ik: { w: 'weight', h: 'ruler-measure', k: 'truck-delivery' } },
  pizza: { ik: { pp: 'pizza', po: 'receipt', pd: 'truck-delivery', ap: 'device-mobile', ao: 'package', ad: 'truck-delivery', ds: 'home', de: 'bolt', n: 'calendar' },
    n: { pp: ['Pyszne.pl / Glovo', 'cena pizz w koszyku'], ap: ['Aplikacja sieci', 'cena pizz'], ds: ['W domu', 'składniki'], n: ['Ile razy zamawiasz', 'w miesiącu'] } },
  podroz: { ik: { km: 'map-pin', tz: 'arrow-back-up', ...PALIWA.ik, op: 'receipt', dd: 'users', dz: 'mood-kid', wd: 'train', wk: 'train', bd: 'train', bk: 'train', ad: 'bus', ak: 'bus', ar: 'ticket' }, u: PALIWA.u,
    n: { ...PALIWA.n, sp: ['Spalanie auta', 'litrów na 100 km'], spd: ['Spalanie auta', 'litrów na 100 km'], spg: ['Spalanie auta', 'litrów na 100 km'], dz: ['Ile dzieci jedzie', 'uczniowie, ulga 37%'] } },
  opakowanie: { z: { z: '1 kapsułka dziennie = 365' }, ik: { c1: 'cash', q1: 'package', c2: 'cash', q2: 'package', c3: 'cash', q3: 'package', z: 'calendar' }, u: { q1: 'szt.', q2: 'szt.', q3: 'szt.', z: 'szt.' }, n: { z: ['Ile zużywasz w roku', '1 kapsułka dziennie = 365'] } },
  'lek-dawka': { ik: { ac: 'cash', as: 'wl-tabletka', bc: 'cash', bs: 'wl-tabletka', cc: 'cash', cs: 'droplet', k: 'pill' } },
  docieplenie: { ik: { m: 'home', o: 'wall', pa: 'flame', ek: 'wl-wegiel', g: 'flame', gs: 'receipt', p: 'wl-pompa', sc: 'wl-pompa', pe: 'wl-pellet', dr: 'wl-drewno', ke: 'wl-wegiel', kp: 'wl-pellet', pi: 'flame', ma: 'wall', rb: 'users', sm: 'ruler-measure' },
    u: { ek: 'zł', g: 'zł', gs: 'zł', pe: 'zł', dr: 'zł', ma: 'zł', rb: 'zł', ...Z }, n: { gs: ['Opłaty stałe za gaz', 'na miesiąc: abonament i dystrybucja'], dr: ['Drewno sezonowane', 'cena za metr przestrzenny'] } },
  'prad-swieta': { ik: { h: 'bulb', pk: 'flame', cz: 'coffee', w: 'plug', d: 'calendar', ...PRAD }, u: { h: 'godz.', ...Z }, n: { h: ['Ile godzin dziennie', 'świecą lampki'], pk: ['Ile razy pieczesz', 'w piekarniku, ok. 1 kWh na raz'], cz: ['Ile czajników dla gości', 'pełnych, po 1,7 l'] } },
  'oplata-mocowa': { ik: { z: 'bolt' } },
  'ulga-internet': { z: { w: 'limit ulgi: 760 zł' }, ik: { w: 'wifi', s: 'receipt-tax', o: 'users' } },
  'ulga-na-dziecko': { ik: { d: 'mood-kid', b: 'cash', m: 'user', s: 'heart-handshake' }, n: { m: ['Pensja brutto męża lub żony', '0 – gdy nie pracuje albo nie masz'] } }
});
// N404: dopisek pod nazwą pola po wpisaniu własnej liczby. Jednostka i wyjaśnienie zostają („w kilometrach”, „cena opakowania”), nazwany przykład
// („Skoda Octavia 1.5 TSI”, „średnia w Polsce”) znika – w jego miejscu jest „Twoja cena” / „Twoja liczba”. '' = nic nie zostaje.
const JEDN = /^(za |na miesiąc|w miesiącu|w kilometrach|litrów na|miesięcznie|cena opakowania|cena za|cena w |cena$|cena pizz|składniki|waga|liczba|kwota z|suma rachunków|kwadrans|kilowatogodzinę|z opłatą|z rachunku|z faktury|z etykiety|z pudełka|z opakowania|jako procent|łącznie|prąd, za|prąd na|razem z|z odprowadzeniem|ze ściekami|jedna cena|noc i|0 –|0 =|IC: bilet|Express InterCity: bilet|świecą|w piekarniku|pełnych|kWh, ze|SCOP|masz ją i tak|uczniowie|wszystkie kina|bez Warszawy|mniejsze miasta|od Wigilii|z koszyka|w kasie|z opisu)/;
const zostaje = (p, U, id) => { if (U && U.z && id in U.z) return U.z[id]; const t = String(p || '').replace(/^\d+ szt\.: /, '').replace(/ \([^)]*\)$/, '').replace(/^w kasie [\d,]+ zł · /, '').trim(); return JEDN.test(t) ? t : ''; };
// nazwa zwiniętej sekcji, którą widać na stronie – teksty, które do niej odsyłają, biorą ją stąd (N402)
const nazwaZaaw = c => (NOWY_UKLAD.includes(c.id) && UKLAD[c.id].zaawT) || c.zaawT || 'Ustawienia zaawansowane';
const KROK2 = Object.keys(UKLAD).filter(id => !NOWY_UKLAD.includes(id) && !PO_PROBIE.includes(id));
if (process.env.KROK2) NOWY_UKLAD.push(...KROK2);   // KROK2=1 = włącza wszystkie przygotowane, a wyłączone (tylko do sprawdzenia w kopii repo – workflow tej zmiennej nie ustawiają)
module.exports = { zostaje, NOWY_UKLAD, PROBA, PO_PROBIE, KROK2, UKLAD, nazwaZaaw };
