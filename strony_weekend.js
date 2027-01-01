// N339 (decyzja właściciela 16.12.2026): „Na weekend w Twoim województwie” – /weekend/ (wybór województwa) i /weekend/<woj>/ (16 stron),
// zakładka „Na weekend” obok „Okazje” na /okazje/. Dane: dane/weekend.json – zapisuje automat fabryki (silnik/weekend.py, czwartek ok. 10–12),
// ręcznie nie edytuj. Karty minionego weekendu znikają same (przy budowie i w przeglądarce); karta z błędnymi danymi jest POMIJANA (budowa strony
// nigdy nie pada przez dane weekendu – kontrola: node strony_weekend.js --sprawdz dane/weekend.json, krok w fabryce przed zapisem).
// Trzy rodzaje kart (uczciwe, bez fikcyjnych oszczędności): Za darmo · Taniej niż zwykle · Niedroga atrakcja. Cena przed opisem.
// N371: karta `bg: true` (+ `dop`, np. „codziennie”) = miejsce stałe bez godzin na stronie organizatora → „Godziny i ewentualne zamknięcia sprawdź przed wyjściem”.
// N368: karta `reczna: true` = strona organizatora blokuje automaty – sprawdził właściciel (zrd = data potwierdzenia) → „sprawdzone ręcznie DD.MM”.
// N373 (decyzje właściciela 20.12.2026): „Na weekend” dla wszystkich (rodziny, nastolatki, znajomi, pary); pole karty `dla` (dzieci | znajomi | wszyscy)
// → filtry Wszystkie · Za darmo · Promocje · Z dziećmi · Ze znajomymi; karta `taniej` z `zw` + `proc` → „180 zł zamiast 260 zł (−30%)”; bez limitu kart,
// kolejność sekcji (`sek`): Najlepsze → Wydarzenia i promocje → Stałe miejsca; przy dużej liczbie kart wybór miasta. Wydanie specjalne
// (weekend.swieta + nazwa, np. „Na święta i Nowy Rok” 26.12–6.01): nagłówki z nazwą, daty z dniem tygodnia („29.12 (wtorek)”), dopisywanie codziennie.
// N375 (decyzje właściciela 20.12.2026): FILTRY DNI – wydanie świąteczne: przyciski z datami („Sob 26.12”, „Pon 28.12” … – tylko dni z kartami),
// wiele naraz, domyślnie „Dziś” (gdy dziś w okresie i są karty), inaczej najbliższy dzień z kartami; zwykły weekend: Sobota · Niedziela (domyślnie
// wszystkie dni); zakładka „W tygodniu” (strony_tydzien.js): Dziś · Jutro · najbliższe dni powszednie (domyślnie Dziś, w weekend najbliższy poniedziałek).
// Filtry dni działają razem z miastem i rodzajem; wybór dnia NIE jest zapisywany. Sieci (pole `siec`): w województwie pierwszy lokal widać od razu,
// pozostałe po wyborze miasta albo kliknięciu „także w: …” (sieć nie zalewa listy). Karta stała „co tydzień” (`tyg`) – najbliższa data + „co tydzień”.
// N382 (decyzja właściciela 22.12.2026): wydanie „Na ferie” – dane/ferie.json (fabryka: silnik/ferie.py): terminy ferii 16 województw (MEN) i karty.
// Województwo w czasie swoich ferii (od czwartkowej publikacji) ma widok jak wydanie świąteczne – karty na każdy dzień, filtr dni; pozostałe zwykły
// weekend. Widok województwa zawsze przez widok(woj, D). Weekend tuż przed feriami i ferie razem; to samo miejsce = jedna karta. Na każdej stronie
// województwa do końca jego ferii jedna linijka „Ferie w podlaskim: 18–31 stycznia 2027”.
// N388 (decyzja właściciela 22.12.2026 „dostosuj filtry: województwo, gmina, miasto. Wedle potrzeby”): przy 20–40 kartach w województwie – dwa pola obok
// siebie (województwo · „Miasto lub gmina” z liczbą ofert, od 2 miejscowości), „Białystok i okolice” WYŁĄCZNIE z listy gmin fabryki (dane/weekend.json →
// miasta.<woj>.a), dni i rodzaj po jednym rzędzie, 12 kart + „Pokaż więcej” (wszystkie w HTML), kolejność przeplatana miastami (przeplot).
// Miasto tylko w adresie po „#” (/weekend/podlaskie/#miasto=bialystok, „…=bialystok-okolice”), bez zapisu i bez lokalizacji telefonu; błędne = wszystkie oferty.
// N391 (decyzje właściciela 22.12.2026 „3 kategorie są lepsze. Widz powinien móc zobaczyć wszystkie razem”, „W filtrach województw powinien być też wybór
// Cała Polska”): kategoria = Wszystkie · Za darmo · Promocje · Niedrogie (suma trzech = Wszystkie), „Dla kogo” to osobne pytanie (łączy się z kategorią);
// JEDNA lista bez sekcji: darmowe i promocje na zmianę, potem niedrogie (bazowa, uloz), na każdej karcie znaczek z nazwą kategorii. Link: #miasto=bialystok&rodzaj=darmo&dla=dzieci.
// „Cała Polska” = /weekend/ i /w-tygodniu/: w HTML 12 kart + skrót danych wszystkich kart (daneKart), treść reszty z /weekend/karty.json dopiero po kliknięciu.
// Bez ofert: kiedy będą (planWydan + zapowiedz – z dane/weekend_wydania.json i ferie.json; przeglądarka przelicza zdanie na dziś) i link do „W tygodniu”.
'use strict';

const WOJ = [['dolnośląskie', 'dolnoslaskie'], ['kujawsko-pomorskie', 'kujawsko-pomorskie'], ['lubelskie', 'lubelskie'], ['lubuskie', 'lubuskie'],
  ['łódzkie', 'lodzkie'], ['małopolskie', 'malopolskie'], ['mazowieckie', 'mazowieckie'], ['opolskie', 'opolskie'], ['podkarpackie', 'podkarpackie'],
  ['podlaskie', 'podlaskie'], ['pomorskie', 'pomorskie'], ['śląskie', 'slaskie'], ['świętokrzyskie', 'swietokrzyskie'],
  ['warmińsko-mazurskie', 'warminsko-mazurskie'], ['wielkopolskie', 'wielkopolskie'], ['zachodniopomorskie', 'zachodniopomorskie']];
// miasta, z których zbieramy propozycje (fabryka: silnik/weekend_zrodla.json → miasta) – do wyszukiwarki i opisu strony województwa
const MIASTA = { dolnoslaskie: ['Wrocław', 'Wałbrzych'], 'kujawsko-pomorskie': ['Bydgoszcz', 'Toruń'], lubelskie: ['Lublin', 'Zamość'], lubuskie: ['Zielona Góra', 'Gorzów Wielkopolski'],
  lodzkie: ['Łódź', 'Piotrków Trybunalski'], malopolskie: ['Kraków', 'Tarnów'], mazowieckie: ['Warszawa', 'Radom'], opolskie: ['Opole', 'Kędzierzyn-Koźle'],
  podkarpackie: ['Rzeszów', 'Przemyśl'], podlaskie: ['Białystok', 'Suwałki'], pomorskie: ['Gdańsk', 'Gdynia'], slaskie: ['Katowice', 'Częstochowa'],
  swietokrzyskie: ['Kielce', 'Ostrowiec Świętokrzyski'], 'warminsko-mazurskie': ['Olsztyn', 'Elbląg'], wielkopolskie: ['Poznań', 'Kalisz'], zachodniopomorskie: ['Szczecin', 'Koszalin'] };
// N370: od 20.12.2026 lista miast przychodzi z danych (dane/weekend.json → miasta: {woj: {m: miasta, g: gminy podmiejskie}}); MIASTA = zapas
let MIASTA_D = null;
function miastaWoj(s) {   // -> {m: [...], g: [...]}
  if (MIASTA_D === null) { try { const D = JSON.parse(require('fs').readFileSync('dane/weekend.json', 'utf8')); MIASTA_D = D && D.miasta && typeof D.miasta === 'object' ? D.miasta : {}; } catch (e) { MIASTA_D = {}; } }
  const x = MIASTA_D[s], ok = a => Array.isArray(a) ? a.filter(v => typeof v === 'string' && v.length <= 60) : [];
  // N388: a = {nazwa aglomeracji: [miasto, gminy podmiejskie…]} – tylko z listy miast fabryki, bez zgadywania odległości
  const a = {};
  if (x && x.a && typeof x.a === 'object') Object.entries(x.a).forEach(([n, l]) => { if (n.length <= 60 && ok(l).length > 1) a[n] = ok(l); });
  return x && ok(x.m).length ? { m: ok(x.m), g: ok(x.g), a } : { m: MIASTA[s] || [], g: [], a: {} };
}
// N375: lista miast zwinięta (długie zdanie na wierzchu – test_zdania, max 30 słów)
const miastaZwin = (s, esc) => `<details class="zgl we-mst"><summary>W jakich miastach szukamy?</summary><p class="pyt">${esc(miastaTekst(s))}.</p></details>`;
const miastaTekst = s => { const x = miastaWoj(s); return x.m.join(', ') + (x.g.length ? `; gminy podmiejskie: ${x.g.join(', ')}` : ''); };
// N370 (decyzja Pawła 20.12.2026): „Znasz darmowe albo tanie miejsce na weekend? Daj znać” – zwinięty formularz pod listą kart;
// Worker POST /zgloszenie (rodzaj miejsce: woj, miasto, nazwa, link albo opis) → stan/zgloszenia.json + 📨 Od ludzi. Bez imienia, maila i cookies.
function zglosMiejsce(s, h) {
  const { esc } = h, url = esc(h.zglUrl || 'https://ilenaprawde-bot.ilenaprawde.workers.dev/zgloszenie');
  return `<details class="zgl we-zgl" id="we-zgl"><summary>Znasz darmowe albo tanie miejsce na weekend? Daj znać</summary>
<form id="fwe" data-woj="${esc(s)}" data-url="${url}" novalidate><label for="we-mi">Miasto albo gmina</label><input type="text" id="we-mi" maxlength="60" autocomplete="off" placeholder="Np. Łomianki">
<label for="we-na">Nazwa miejsca</label><input type="text" id="we-na" maxlength="100" autocomplete="off" placeholder="Np. lodowisko miejskie, basen MOSiR">
<label for="we-ln">Link do strony organizatora (jeśli znasz)</label><input type="text" id="we-ln" maxlength="200" inputmode="url" autocomplete="off" placeholder="https://…">
<label for="we-op">Co tam jest i ile kosztuje? (krótko)</label><textarea id="we-op" maxlength="300" rows="2" placeholder="Np. wstęp wolny w weekendy, łyżwy płatne"></textarea>
<input class="sr" tabindex="-1" autocomplete="off" id="we-www" aria-hidden="true"><button class="cta" type="submit" id="we-bt">Wyślij</button>
<p class="pmsg" id="we-ms" role="status" aria-live="polite"></p><p class="pinf">Nie wpisuj danych osobowych ani maila. Sprawdzimy miejsce u organizatora.</p></form></details>`;
}
const RODZAJ = { darmo: 'Za darmo', taniej: 'Promocja', niedroga: 'Niedrogo' };   // N391: słowo na znaczku karty; „Niedrogo” = zwykły cennik, nigdy oszczędność
const NIEDROGIE = 'Niedrogie = zwykły bilet do 20\u00a0zł za osobę albo 60\u00a0zł za rodzinę 2+2.';
const KAT = { basen: ['Basen', 'swimming'], muzeum: ['Muzeum', 'building-bank'], lodowisko: ['Lodowisko', 'ice-skating'], dom_kultury: ['Dom kultury', 'masks-theater'],
  wydarzenie: ['Wydarzenie', 'confetti'], kino: ['Kino', 'movie'], teatr: ['Teatr i muzyka', 'masks-theater'], zoo: ['Zoo i nauka', 'trees'], biblioteka: ['Biblioteka', 'books'],
  spa: ['Sauna i SPA', 'flame'], rozrywka: ['Rozrywka', 'users-group'], koncert: ['Koncerty i kluby', 'music'] };   // N373: prywatne miejsca
const DLA = { dzieci: 'z dziećmi', znajomi: 'ze znajomymi', wszyscy: '' };   // N373
const ILE_NARAZ = 12;   // N388: tyle kart od razu, reszta po „Pokaż więcej” (strony województw mają w HTML wszystkie, Cała Polska – tylko te)
const DNI = ['niedziela', 'poniedziałek', 'wtorek', 'środa', 'czwartek', 'piątek', 'sobota'];
const MIES = ['', 'stycznia', 'lutego', 'marca', 'kwietnia', 'maja', 'czerwca', 'lipca', 'sierpnia', 'września', 'października', 'listopada', 'grudnia'];

const wojNazwa = s => (WOJ.find(w => w[1] === s) || [s])[0];
const wMiejscowniku = n => n.replace(/ie$/, 'im');   // podlaskie → w podlaskim, warmińsko-mazurskie → w warmińsko-mazurskim
const dzienTyg = iso => DNI[new Date(iso + 'T12:00:00Z').getUTCDay()];
const dataKr = iso => +iso.slice(8, 10) + '.' + iso.slice(5, 7);
const dataSl = iso => +iso.slice(8, 10) + ' ' + MIES[+iso.slice(5, 7)];
const zakresWeekendu = w => w ? (w.sob.slice(5, 7) === w.nd.slice(5, 7) ? `${+w.sob.slice(8, 10)}–${dataSl(w.nd)}` : `${dataSl(w.sob)} – ${dataSl(w.nd)}`) : '';
const kwota = v => { v = +v || 0; return (Number.isInteger(v) ? String(v) : v.toFixed(2).replace('.', ',')) + '\u00a0zł'; };

// ---------- dane ----------
function blKarty(k) {
  const bl = [];
  if (!k || typeof k !== 'object') return ['karta nie jest obiektem'];
  ['id', 'woj', 'miasto', 't', 'org', 'url', 'kat', 'rodzaj', 'opis', 'zrd'].forEach(p => { if (!k[p] || typeof k[p] !== 'string') bl.push('brak ' + p); });
  if (k.id && !/^[a-z0-9-]{4,60}$/.test(k.id)) bl.push('id');
  if (k.woj && !WOJ.some(w => w[1] === k.woj)) bl.push('woj ' + k.woj);
  if (k.rodzaj && !RODZAJ[k.rodzaj]) bl.push('rodzaj ' + k.rodzaj);
  if (k.kat && !KAT[k.kat]) bl.push('kat ' + k.kat);
  if (k.url && !/^https?:\/\/[^\s"<>]+$/.test(k.url)) bl.push('url');
  if (typeof k.kw !== 'number' || k.kw < 0 || (k.rodzaj === 'darmo' && k.kw !== 0)) bl.push('kw');
  if (!Array.isArray(k.dni) || !k.dni.length || k.dni.some(d => !d || !/^\d{4}-\d{2}-\d{2}$/.test(d.d) || (d.od && !/^\d{1,2}:\d{2}$/.test(d.od)) || (d.do && !/^\d{1,2}:\d{2}$/.test(d.do)))) bl.push('dni');
  if (k.zrd && !/^\d{4}-\d{2}-\d{2}$/.test(k.zrd)) bl.push('zrd');
  if (k.bg !== undefined && typeof k.bg !== 'boolean') bl.push('bg');
  if (k.dop !== undefined && (typeof k.dop !== 'string' || k.dop.length > 40)) bl.push('dop');
  if (Array.isArray(k.dni) && !k.bg && k.dni.some(d => d && !d.od)) bl.push('dni bez godziny (tylko karta bg – N371)');
  if (k.dla !== undefined && !Object.prototype.hasOwnProperty.call(DLA, k.dla)) bl.push('dla ' + k.dla);   // N373
  if (k.sek !== undefined && ![0, 1, 2].includes(k.sek)) bl.push('sek');
  if (k.zw !== undefined && (typeof k.zw !== 'number' || k.zw <= k.kw)) bl.push('zw (zwykła cena > kwota)');
  if (k.proc !== undefined && (typeof k.proc !== 'number' || k.proc < 0 || k.proc > 100)) bl.push('proc');
  return bl;
}

// dane strony: karty bieżącego weekendu (bez ukrytych i niepoprawnych), stałe niedrogie miejsca na strony bez kart
function wczytaj(fs, dzis, log = () => {}) {
  let D = null;
  try { D = JSON.parse(fs.readFileSync('dane/weekend.json', 'utf8')); } catch (e) { D = null; }
  const ferie = wczytajFerie(fs, dzis, log);
  const wydania = wczytajWydania(fs, dzis);
  const pusto = { weekend: null, wydanie: null, karty: [], stale: {}, ferie, wydania, dzis };
  if (!D) return pusto;
  const w = D.weekend && /^\d{4}-\d{2}-\d{2}$/.test(D.weekend.sob || '') && /^\d{4}-\d{2}-\d{2}$/.test(D.weekend.nd || '') ? D.weekend : null;
  const aktualny = w && w.nd >= dzis;
  const karty = aktualny ? (D.karty || []).filter(k => { if (k && k.ukryta) return false; const bl = blKarty(k); if (bl.length) log(`UWAGA: dane/weekend.json – karta ${k && k.id} pominięta (${bl.join(', ')})`); return !bl.length && k.dni.some(d => d.d >= dzis); }) : [];
  const stale = {};
  Object.entries(D.stale || {}).forEach(([s, l]) => { if (WOJ.some(x => x[1] === s) && Array.isArray(l)) stale[s] = l.filter(x => x && x.t && x.url && /^https?:/.test(x.url) && typeof x.kw === 'number').slice(0, 3); });
  return { staleW: D.stale || {}, weekend: aktualny ? w : null, wydanie: aktualny ? D.wydanie : null, karty, stale, ferie, wydania, dzis };
}
// N391: wydania specjalne dla całej Polski (dane/weekend_wydania.json); brak albo błąd pliku = zwykłe czwartki
function wczytajWydania(fs, dzis) {
  let W = [];
  try { W = JSON.parse(fs.readFileSync('dane/weekend_wydania.json', 'utf8')).wydania || []; } catch (e) { W = []; }
  const dt = d => /^\d{4}-\d{2}-\d{2}$/.test(d || '');
  return W.filter(x => x && dt(x.od) && dt(x.do) && dt(x.pub) && x.nazwa && x.do >= dzis);
}
// N391: najbliższe wydania dla województwa s ('' = cała Polska) → [{p: dzień publikacji, n: „na święta i Nowy Rok”, k: ostatni dzień wydania z dopisywaniem codziennym}].
// Zwykły weekend = każdy czwartek, chyba że tę sobotę obejmuje wydanie specjalne albo ferie województwa.
function planWydan(s, D) {
  const plus = (iso, n) => { const x = new Date(iso + 'T12:00:00Z'); x.setUTCDate(x.getUTCDate() + n); return x.toISOString().slice(0, 10); };
  const S = (D.wydania || []).concat(((D.ferie || {}).terminy || []).filter(t => s && t.woj.includes(s)));
  const P = S.filter(x => x.do >= D.dzis).map(x => ({ p: x.pub, n: (x.nazwa || 'Na ferie').replace(/^Na /, 'na '), k: x.do }));
  for (let i = 0; i < 42; i++) {
    const c = plus(D.dzis, i), sob = plus(c, 2);
    if (new Date(c + 'T12:00:00Z').getUTCDay() === 4 && !S.some(x => x.od <= sob && sob <= x.do)) P.push({ p: c, n: 'na weekend ' + zakresWeekendu({ sob, nd: plus(sob, 1) }), k: '' });
  }
  return P.sort((a, b) => a.p < b.p ? -1 : a.p > b.p ? 1 : (b.k ? 1 : 0) - (a.k ? 1 : 0)).slice(0, 6);
}
// Zdanie „kiedy będą oferty” na dzień dz i godzinę g – ta sama funkcja działa przy budowie i w przeglądarce, więc po minięciu daty tekst nie kłamie.
function zapowiedz(P, dz, g) {
  var DB = ['w niedzielę', 'w poniedziałek', 'we wtorek', 'w środę', 'w czwartek', 'w piątek', 'w sobotę'], i, x;
  for (i = 0; i < P.length; i++) {
    x = P[i];
    if (x.p > dz) return 'Oferty ' + x.n + ' pojawią się ' + DB[new Date(x.p + 'T12:00:00Z').getUTCDay()] + ' ' + (+x.p.slice(8, 10)) + '.' + x.p.slice(5, 7) + ' po 10:00.';
    if (x.p === dz && g < 13) return 'Oferty ' + x.n + ' pojawią się dziś po 10:00.';
    if (x.k && dz <= x.k) return 'Nowe oferty ' + x.n + ' dochodzą codziennie po 10:00.';
  }
  return 'Nowe oferty na weekend pojawiają się w czwartki po 10:00.';
}
const zapHtml = (s, D, esc) => { const P = planWydan(s, D); return `<b class="we-kd2" data-plan="${esc(JSON.stringify(P))}">${esc(zapowiedz(P, D.dzis, 0))}</b>`; };
// N382: dane/ferie.json → {terminy, karty, zrodlo}; błędna karta pominięta, brak pliku = bez ferii (budowa nie pada)
function wczytajFerie(fs, dzis, log = () => {}) {
  let F = null;
  try { F = JSON.parse(fs.readFileSync('dane/ferie.json', 'utf8')); } catch (e) { F = null; }
  const dt = d => /^\d{4}-\d{2}-\d{2}$/.test(d || '');
  const terminy = ((F && F.terminy) || []).filter(t => t && dt(t.od) && dt(t.do) && dt(t.pub) && Array.isArray(t.woj) && t.do >= dzis);
  const karty = ((F && F.karty) || []).filter(k => { if (!k || k.ukryta) return false; const bl = blKarty(k); if (bl.length) log(`UWAGA: dane/ferie.json – karta ${k.id} pominięta (${bl.join(', ')})`); return !bl.length && k.dni.some(d => d.d >= dzis); });
  return { terminy, karty, zrodlo: (F && F.zrodlo) || null };
}
const terminFerii = (s, D) => ((D.ferie && D.ferie.terminy) || []).find(t => t.woj.includes(s)) || null;
// N382: co widać na stronie województwa – zwykły weekend / wydanie świąteczne / „Na ferie” (od publikacji do końca ferii tego województwa)
function widok(s, D) {
  const L = D.karty.filter(k => k.woj === s), t = terminFerii(s, D);
  const zwykly = { weekend: D.weekend, karty: L, ferie: null, termin: t };
  if (!t || t.pub > D.dzis || (D.weekend && D.weekend.swieta)) return zwykly;
  const F = D.ferie.karty.filter(k => k.woj === s);
  if (t.od > D.dzis && !F.length) return zwykly;
  const baza = id => id.replace(/-ferie$/, ''), karty = F.map(k => Object.assign({}, k, { dni: k.dni.slice() }));
  L.forEach(k => {   // to samo miejsce w weekend przed feriami i w ferie = jedna karta z dniami z obu
    const f = karty.find(x => baza(x.id) === baza(k.id) || (x.url === k.url && x.kw === k.kw && x.t === k.t));
    if (!f) { karty.push(k); return; }
    k.dni.forEach(d => { if (!f.dni.some(x => x.d === d.d)) f.dni.push(d); });
    f.dni.sort((a, b) => a.d < b.d ? -1 : 1);
  });
  karty.sort((a, b) => sekK(a) - sekK(b) || (b.proc || 0) - (a.proc || 0));
  return { weekend: { sob: L.length && D.weekend && D.weekend.sob < t.od ? D.weekend.sob : t.od, nd: t.do, swieta: true, nazwa: t.nazwa || 'Na ferie' }, karty, ferie: t, termin: t };
}
const wszystkieKarty = D => [].concat(...WOJ.map(([, s]) => widok(s, D).karty));
const zakresFerii = t => zakresWeekendu({ sob: t.od, nd: t.do });
// jedna linijka z terminem ferii województwa (MEN) – do końca jego ferii
function linijkaFerii(s, D, h) {
  const t = terminFerii(s, D), z = (D.ferie || {}).zrodlo;
  if (!t) return '';
  return `<p class="pyt we-ferie">${h.ikona('calendar', 'tik m')}Ferie w ${h.esc(wMiejscowniku(wojNazwa(s)))}: ${zakresFerii(t)} ${t.do.slice(0, 4)}${z && z.url ? ` (<a href="${h.esc(z.url)}" target="_blank" rel="noopener">MEN</a>, sprawdzone ${dataKr(z.data)})` : ''}.</p>`;
}

// ---------- HTML ----------
function godziny(d) { return d.od ? (d.do ? `${d.od}–${d.do}` : `od ${d.od}`) : ''; }
// N373: wydanie specjalne (sw) – „29.12 (wtorek), 18:00”; ponad 3 dni – zakres pierwszy–ostatni + liczba dni (godziny na stronie organizatora albo w .ics)
function kiedy(k, sw) {
  const dz = (k.bg && k.dop ? k.dop + ': ' : '');
  if (sw) {
    const L = k.dni.slice().sort((a, b) => a.d < b.d ? -1 : 1);
    if (L.length > 3) { const g = new Set(L.map(godziny)); return dz + `${dataKr(L[0].d)} (${dzienTyg(L[0].d)}) – ${dataKr(L[L.length - 1].d)} (${dzienTyg(L[L.length - 1].d)}), ${L.length} dni${g.size === 1 && godziny(L[0]) ? ', ' + godziny(L[0]) : ''}`; }
    return dz + L.map(d => `${dataKr(d.d)} (${dzienTyg(d.d)})${godziny(d) ? ', ' + godziny(d) : ''}`).join(' · ');
  }
  return dz + k.dni.map(d => `${dzienTyg(d.d)} ${dataKr(d.d)}${godziny(d) ? ', ' + godziny(d) : ''}`).join(' · ');
}
// N375: karta stała „co tydzień” (zakładka W tygodniu) – najbliższa data z dniem tygodnia + „co tydzień” (przeglądarka przestawia ją co dzień)
const DUZE = s => s.charAt(0).toUpperCase() + s.slice(1);
function kiedyTyg(k, dzis) {
  const L = k.dni.map(d => d.d).sort(), d0 = L.find(d => d >= (dzis || '')) || L[0], x = k.dni.find(d => d.d === d0);
  const g = k.bg ? (k.dop || '') : godziny(x);
  return `${DUZE(dzienTyg(d0))} ${dataKr(d0)}${g ? ', ' + g : ''} · co tydzień`;
}
// 24.12.2026 (decyzja Pawła): cała oferta tylko dla dorosłych → znaczek „Od 18 lat”. Liczy się osobne zdanie/człon warunków („…; tylko dla pełnoletnich; …”),
// nie ograniczenie jednej strefy („Strefa SPA tylko dla pełnoletnich”) ani „zapytaj klub”.
const dorosli = k => /(?:^|[.;]\s*)tylko dla (?:osób )?(?:pełnoletnich|dorosłych|od 18)/i.test(k.war || '');
const dlaK = k => (k.dla && DLA[k.dla] !== undefined) ? k.dla : (k.dzieci ? 'dzieci' : 'wszyscy');
// N391: oferta dla wszystkich pasuje do „Z dziećmi” i „Ze znajomymi”, chyba że warunki temu przeczą (18+, tylko seniorzy; bilet tylko dla dzieci)
const tekstW = k => [k.t, k.war].filter(Boolean).join(' | ');
const DOROSLI = /\b1[68]\s?\+|\bod 1[68]\.? (lat|roku)|ukończon\S* 1[68]|pełnoletni|tylko dla dorosłych|tylko dorośli/i;
const tylkoSenior = k => { const t = tekstW(k); return !/uczni|uczeń|student|młodzie|nie tylko senior|dziec/i.test(t) && (/\bdla (senior|emeryt)|(osób|osoby) (od|po|powyżej) [5-7]\d\b/i.test(t) || /senior(zy|a|ów)\b/i.test(k.t)); };
const TYLKO_DZIECI = /(^|\| )(tylko )?(dla )?dzieci od \d+ do \d+ lat|tylko dla dzieci/i;
const zDziecmi = k => dlaK(k) === 'dzieci' || (dlaK(k) === 'wszyscy' && !DOROSLI.test([tekstW(k), k.opis].join(' ')) && !tylkoSenior(k));
const zeZnajomymi = k => dlaK(k) === 'znajomi' || (dlaK(k) === 'wszyscy' && !TYLKO_DZIECI.test(tekstW(k)));
const sekK = k => [0, 1, 2].includes(k.sek) ? k.sek : (k.stala ? 2 : (k.rodzaj === 'darmo' ? 0 : 1));
// N371 (decyzja właściciela 20.12.2026): miejsce stałe/sezonowe bez godzin na stronie organizatora (bg: true) – zamiast godzin jedna linijka z linkiem
const BEZ_GODZIN = 'Godziny i ewentualne zamknięcia sprawdź przed wyjściem', SEANSE = 'Godziny seansów sprawdź w repertuarze';

// N388: długie warunki albo wyliczenie (> 28 słów) – każda część po średniku w osobnej linii (czytelniej na telefonie; test_zdania max 30 słów)
const linie = (t, esc) => t.split(/\s+/).length > 28 ? t.split(/;\s+/).map(esc).join(';<br>') : esc(t);

// N373: promocja – „180 zł zamiast 260 zł (−30%)”, pod spodem za co (np. za tor na godzinę, do 6 osób). N410: ta sama cena na karcie i w ramce /osadz/okolica/
function cenaK(k) {
  const zaCo = (k.pod || '').replace(/\s*zamiast .*$/, '');
  return { kw: k.kwT || (k.kw === 0 ? '0\u00a0zł' : kwota(k.kw)), pod: k.zw != null ? `zamiast ${kwota(k.zw)}${zaCo ? ' · ' + zaCo : ''}` : k.pod || (k.rodzaj === 'darmo' ? 'wstęp wolny' : '') };
}
const SIEC_MAX = 15;   // N391: w Całej Polsce sieć bywa w kilkudziesięciu miastach
function karta(k, h) {
  const { esc, ikona, udostepnij } = h;
  const [katN, katIk] = KAT[k.kat];
  const dom = k.url.replace(/^https?:\/\/(www\.)?/, '').split('/')[0];
  const ics = h.icsHref ? h.icsHref(k) : `${h.sc || '/weekend'}/przypomnij/${k.id}.ics`;   // N399: haczyki h.icsHref, h.atr, h.kiedyTxt, h.warHtml – tylko „W okolicy” (strony_okolica.js); bez nich karta jak dotąd
  const dla = dlaK(k), sw = !!h.swieta, dniS = k.dni.map(d => d.d).sort();
  const inne = (h.siecInne || {})[k.id] || [];   // N375: ta sama promocja sieci w innych miastach województwa
  const C = cenaK(k), pod = esc(C.pod);
  return `<li class="we-k" id="w-${k.id}" data-id="${k.id}" data-rodzaj="${k.rodzaj}" data-z="${zDziecmi(k) ? 1 : 0}" data-a="${zeZnajomymi(k) ? 1 : 0}" data-q="${grupaK(k)}" data-miasto="${esc(k.miasto)}" data-dni="${dniS.join(' ')}"${(h.siec2 || new Set()).has(k.id) ? ' data-siec2="1"' : ''}${k.tyg ? ` data-tyg="1" data-g="${esc(k.bg ? (k.dop || '') : godziny(k.dni[0]))}"` : ''}${h.atr ? h.atr(k) : ''}>
 <p class="we-r"><b class="we-zn we-${k.rodzaj}">${esc(RODZAJ[k.rodzaj])}${k.rodzaj === 'taniej' && k.proc ? ` −${k.proc}%` : ''}</b>${dorosli(k) ? ' <b class="we-zn we-18">Od 18 lat</b>' : ''}${dorosli(k) ? '' : DLA[dla] ? ' ' + DLA[dla] : (k.dzieci ? ' z dziećmi' : '')}</p>
 <p class="we-kw"><b>${esc(C.kw)}</b><span>${pod}</span></p>
 <h3 class="we-t">${esc(k.t)}</h3>
 <p class="we-g">${ikona('map-pin', 'tik m')}${esc(k.miasto)}${h.polska ? ', ' + esc(wojNazwa(k.woj)) : ''} · <span class="we-kd">${esc(h.kiedyTxt ? h.kiedyTxt(k) : k.tyg ? kiedyTyg(k, h.dzis) : kiedy(k, sw))}</span></p>
${k.opis ? ` <p class="we-o">${esc(k.opis)}</p>` : ''}${k.bg ? (k.rep ? `\n <p class="we-w we-bg">${SEANSE}: <a href="${esc(k.rep)}" target="_blank" rel="noopener nofollow">repertuar kina</a>.</p>` : `\n <p class="we-w we-bg">${BEZ_GODZIN}: <a href="${esc(k.url)}" target="_blank" rel="noopener nofollow">strona organizatora</a>.</p>`) : ''}${inne.length ? `\n <p class="we-w we-siec">Ta sama promocja także w: ${inne.slice(0, SIEC_MAX).map(([id, m]) => `<a href="#w-${id}" data-pokaz="${id}">${esc(m)}</a>`).join(', ')}${inne.length > SIEC_MAX ? ` i jeszcze ${inne.length - SIEC_MAX} – wybierz województwo` : ''}.</p>` : ''}
 ${k.osz && k.rodzaj !== 'niedroga' ? `<p class="we-w"><b>Taniej o:</b> ${kwota(k.osz)} ${k.za === 'rodzina' ? 'na rodzinę 2+2' : k.za === 'grupa' ? 'na grupę' : k.za === 'brak' ? 'niż zwykle' : 'na osobę'}.</p>` : ''}
 ${h.warHtml ? h.warHtml(k) : k.war ? `<p class="we-w"><b>Warunki:</b> ${linie(k.war, esc)}</p>` : ''}
 ${k.rez ? `<p class="we-w"><b>Rezerwacja:</b> ${esc(k.rez)}</p>` : ''}
 ${k.cr != null && k.podstawa ? `<p class="we-w"><b>Jak liczymy:</b> ${linie(k.podstawa, esc)}</p>` : ''}
 <p class="we-z">Organizator: <a href="${esc(k.url)}" target="_blank" rel="noopener nofollow">${esc(k.org)}</a> (${esc(dom)}), ${k.reczna ? 'sprawdzone ręcznie' : 'sprawdzone'} ${dataKr(k.zrd)}.</p>
 <div class="we-b">${k.bezD && !k.bezD.ics ? '' : `<a class="cta we-ics" href="${ics}" download="${k.id}.ics" data-g="${esc(require('./przypomnij.js').icsNaGoogle(k.bezD ? k.bezD.ics : module.exports.ics(k, '')))}">${ikona('bell', 'tik m')}Ustaw przypomnienie</a>`}${udostepnij('class="obr we-obr"', 'class="zap-obr we-zap"')}<p class="msg we-msg" role="status"></p></div>
</li>`;
}

function zakladki(akt, baza, ok) {   // N400: w próbie zakładka „Okazje” = /proba/okazje/   // N375: trzecia zakładka „W tygodniu” (bez nowej pozycji w menu); N399: ok = adres „W okolicy” → dwie zakładki
  const z = ok || OKOL() ? [['okazje', /^\/proba\//.test(ok || '') ? '/proba/okazje/' : '/okazje/', 'Okazje'], ['okolica', ok || '/weekend/', 'W okolicy']] : [['okazje', '/okazje/', 'Okazje'], ['weekend', '/weekend/', 'Na weekend'], ['tydzien', '/w-tygodniu/', 'W tygodniu']];
  return `<nav class="we-tab" aria-label="Okazje">${z.map(([id, u, n]) => `<a href="${baza}${u}"${akt === id ? ' aria-current="page"' : ''}>${n}</a>`).join('')}</nav>`;
}

// N399: JEDEN przełącznik „W okolicy” – dane/w_okolicy.json {"wlaczone": true|false} (czyta go też fabryka: silnik/weekend.py → okolica_wl)
let OKOL_W = null;
const OKOL = () => { if (OKOL_W === null) { try { OKOL_W = JSON.parse(require('fs').readFileSync(require('path').join(__dirname, 'dane/w_okolicy.json'), 'utf8')).wlaczone === true; } catch (e) { OKOL_W = false; } } return OKOL_W; };
const MP = require('./mapa_polski.js');   // N398: mapa Polski
// N391: liczba ofert = karty widoczne na liście (sieć w kilku miastach liczy się raz) – ta sama w „Województwo”, zdaniu pod tytułem i „Wszystkie (N)”
const ileOfert = L => L.length - sieci(L).siec2.size;
const odmOf = n => n === 1 ? 'oferta' : (n % 10 >= 2 && n % 10 <= 4 && (n % 100 < 12 || n % 100 > 14)) ? 'oferty' : 'ofert';
const POLSKA = 'polska';   // wartość „Cała Polska” w polu Województwo i w pamięci przeglądarki
function wyborWoj(D, baza, akt, esc, sc) {
  const ile = L => D.weekend || D.okres || L.length ? ` (${ileOfert(L)})` : '';
  return `<div class="we-wf"><label for="we-woj">Województwo</label><select id="we-woj" data-baza="${baza}" data-sc="${sc || '/weekend/'}"><option value="${POLSKA}"${akt ? '' : ' selected'}>Cała Polska${ile(D.karty)}</option>${WOJ.map(([n, s]) => `<option value="${s}"${s === akt ? ' selected' : ''}>${esc(n)}${ile(D.karty.filter(k => k.woj === s))}</option>`).join('')}</select></div>`;
}

// N398: mapa – te same liczby co lista „Województwo” (ileOfert tych samych kart); na stronie ogólnopolskiej duża, na stronie województwa zwinięta (mała mapka + „Zmień województwo”)
function mapaDane(D, baza, akt, esc, sc) {
  const c = {}; WOJ.forEach(([, s]) => { c[s] = ileOfert(D.karty.filter(k => k.woj === s)); });
  return { akt, esc, href: s => baza + (sc || '/weekend/') + s + '/', polska: baza + (sc || '/weekend/'), ile: s => c[s], czyt: s => c[s] ? `${c[s]} ${odmOf(c[s])}` : 'oferty wkrótce' };
}
const mapaPL = (...a) => MP.mapa(mapaDane(...a)), mapaWoj = (...a) => MP.zwinieta(mapaDane(...a), wyborWoj(...a));

const NOTA = 'Propozycje wybieramy sami, bez prowizji. Cenę, dzień i godziny sprawdzamy na stronie organizatora. Rodzina 2+2 = dwoje dorosłych i dzieci w wieku 7 i 10 lat, ulgi z cennika. ' + NIEDROGIE + ' Województwo to nie odległość – sprawdź dojazd. Przed wyjściem zajrzyj na stronę organizatora.';

// N373: tytuł i zdanie pod tytułem – zwykły weekend albo wydanie specjalne („Na święta i Nowy Rok 26 grudnia – 6 stycznia”)
const okresNazwa = w => w && w.swieta ? (w.nazwa || 'Na święta i Nowy Rok') : '';
const okresW = w => w && w.swieta ? okresNazwa(w).replace(/^Na /, 'na ') : 'w ten weekend';
const odmPom = n => n === 1 ? 'pomysł' : (n % 10 >= 2 && n % 10 <= 4 && (n % 100 < 12 || n % 100 > 14)) ? 'pomysły' : 'pomysłów';

// N391: kategoria – Wszystkie · Za darmo · Promocje · Niedrogie, zawsze wszystkie cztery (suma trzech = Wszystkie); przeglądarka przelicza liczby po wyborze miasta, dnia i „dla kogo”
const KATEG = [['', 'Wszystkie'], ['darmo', 'Za darmo'], ['taniej', 'Promocje'], ['niedroga', 'Niedrogie']];
function filtry(L) {
  if (L.length < 2) return '';
  const s2 = sieci(L).siec2, W = L.filter(k => !s2.has(k.id));
  return `<div class="ok-sort we-f we-rz" id="we-f" role="group" aria-label="Kategoria">${KATEG.map(([v, n], i) => `<button type="button" data-f="${v}" aria-pressed="${i ? 'false' : 'true'}">${n} <i>(${W.filter(k => !v || k.rodzaj === v).length})</i></button>`).join('')}</div><p class="pyt we-nied" id="we-nied" hidden>${NIEDROGIE}</p>`;
}
// N391: „Dla kogo” – małe pole obok zdania z liczbą ofert (bez osobnego rzędu); tylko gdy coś zmienia
function wyborDla(L) {
  if (L.length < 2 || L.every(k => zDziecmi(k) && zeZnajomymi(k))) return '';
  const s2 = sieci(L).siec2, W = L.filter(k => !s2.has(k.id));
  return `<select class="we-dla" id="we-dla" aria-label="Dla kogo"><option value="">Dla wszystkich</option><option value="dzieci" data-n="Z dziećmi">Z dziećmi (${W.filter(zDziecmi).length})</option><option value="znajomi" data-n="Ze znajomymi">Ze znajomymi (${W.filter(zeZnajomymi).length})</option></select>`;
}
// N375: filtr dni – tryb weekend (Sobota · Niedziela), swieta (daty „Sob 26.12”), tydzien (Dziś · Jutro · najbliższe dni powszednie);
// przyciski tylko dla dni z kartami; przeszłe dni, „Dziś/Jutro” i domyślny wybór ustawia przeglądarka (strona jest statyczna)
const DKR = ['Nd', 'Pon', 'Wt', 'Śr', 'Czw', 'Pt', 'Sob'];
function filtrDni(L, tryb) {
  const D = [...new Set([].concat(...L.map(k => k.dni.map(d => d.d))))].sort();
  if (D.length < 2) return '';
  const et = d => { const w = new Date(d + 'T12:00:00Z').getUTCDay(); return tryb === 'weekend' ? (w === 6 ? 'Sobota' : w === 0 ? 'Niedziela' : DUZE(DNI[w])) : `${DKR[w]} ${dataKr(d)}`; };
  return `<div class="ok-sort we-f we-dni" id="we-dni" role="group" aria-label="Dzień" data-tryb="${tryb}"><button type="button" data-d="" aria-pressed="true">Wszystkie dni</button>${D.map(d => `<button type="button" data-d="${d}" aria-pressed="false">${et(d)}</button>`).join('')}</div>`;
}
// N375: sieci (pole `siec`, np. MK Bowling, Crazy Carts) – w liście województwa pierwszy lokal sieci widać od razu, pozostałe po wyborze miasta
// albo po kliknięciu „Ta sama promocja także w: …” → {siecInne: {id: [[id, miasto], …]}, siec2: Set(id lokali schowanych)}
function sieci(L) {
  const G = {};
  L.forEach(k => { if (k.siec) (G[k.siec] = G[k.siec] || []).push(k); });
  const siecInne = {}, siec2 = new Set();
  Object.values(G).filter(g => g.length > 1).forEach(g => { siecInne[g[0].id] = g.slice(1).map(k => [k.id, k.miasto]); g.slice(1).forEach(k => siec2.add(k.id)); });
  return { siecInne, siec2 };
}
// N388: „Miasto lub gmina” – tylko miejscowości z ofertami (≥ 2), z liczbą; „<miasto> i okolice” (gdy oferty ma choć jedna gmina podmiejska z listy fabryki),
// największe miasto (pierwsze na liście fabryki), reszta alfabetycznie. Wartość opcji = to, co po „#miasto=”; data-m = miejscowości opcji.
const slug = t => String(t).toLowerCase().replace(/ł/g, 'l').normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '');
function miejscowosci(L, s) {   // -> [{v, n, m: [miejscowości], ile}]
  const M = [...new Set(L.map(k => k.miasto))], X = miastaWoj(s), ile = l => L.filter(k => l.includes(k.miasto)).length;
  if (M.length < 2) return [];
  const naj = X.m.find(m => M.includes(m));
  M.sort((a, b) => (b === naj) - (a === naj) || a.localeCompare(b, 'pl'));
  const okol = Object.entries(X.a).map(([n, l]) => [n, l.filter(m => M.includes(m))]).filter(([, l]) => l.length > 1);
  return okol.map(([n, l]) => ({ v: slug(n) + '-okolice', n: n + ' i okolice', m: l, ile: ile(l) })).concat(M.map(m => ({ v: slug(m), n: m, m: [m], ile: ile([m]) })));
}
function wyborMiasta(L, esc, s) {
  const O = miejscowosci(L, s);
  return O.length ? `<div class="we-wf"><label for="we-msc">Miasto lub gmina</label><select id="we-msc"><option value="">Wszystkie</option>${O.map(o => `<option value="${o.v}" data-n="${esc(o.n)}" data-m="${esc(o.m.join('|'))}">${esc(o.n)} (${o.ile})</option>`).join('')}</select></div>` : '';
}
// N391: Cała Polska – jedna prosta lista większych miast (z listy fabryki: miasta > ok. 50 tys.) z ofertami; mniejsze miejscowości po wyborze województwa
function wyborMiastaPL(L, esc) {
  const duze = new Set([].concat(...WOJ.map(([, s]) => miastaWoj(s).m))), M = [...new Set(L.map(k => k.miasto))].filter(m => duze.has(m)).sort((a, b) => a.localeCompare(b, 'pl'));
  return M.length > 1 ? `<div class="we-wf"><label for="we-msc">Większe miasto</label><select id="we-msc"><option value="">Wszystkie</option>${M.map(m => `<option value="${slug(m)}" data-n="${esc(m)}" data-m="${esc(m)}">${esc(m)} (${L.filter(k => k.miasto === m).length})</option>`).join('')}<option value="" disabled>Mniejsze: wybierz województwo</option></select></div>` : '';
}
// N388: kolejność – najlepsze najpierw jak dotąd, ale następna karta z innej miejscowości niż dwie poprzednie (gdy się nie da – niż poprzednia).
// Ta sama funkcja działa w przeglądarce na kartach widocznych po filtrach. gm = miejscowość karty, ost = ostatnie miejscowości z poprzedniej sekcji.
// N391: n = z ilu poprzednich ma się różnić (miasta: 2, Cała Polska – województwa: 8; gdy się nie da, mniej).
function przeplot(K, gm, ost, n) {
  var R = K.slice(), out = [], i, w, o;
  while (R.length) {
    for (w = n || 2, i = R.length; w > 0 && i === R.length; w--) { o = ost.slice(-w); for (i = 0; i < R.length && o.indexOf(gm(R[i])) >= 0; i++); }
    if (i === R.length) i = 0;
    ost.push(gm(R[i])); out.push(R.splice(i, 1)[0]);
  }
  return out;
}
// N391: dwie grupy na jednej liście: 0 = darmowe i promocje (na zmianę, każde od najlepszych: jednorazowe i duże zniżki, wydarzenia, stałe miejsca), 1 = niedrogie
const grupaK = k => k.rodzaj === 'niedroga' ? 1 : 0;
function bazowa(L) {
  const poSek = l => l.sort((a, b) => sekK(a) - sekK(b) || (b.proc || 0) - (a.proc || 0));
  const A = poSek(L.filter(k => k.rodzaj === 'darmo')), B = poSek(L.filter(k => k.rodzaj === 'taniej')), out = [];
  for (let i = 0; i < Math.max(A.length, B.length); i++) { if (A[i]) out.push(A[i]); if (B[i]) out.push(B[i]); }
  return out.concat(L.filter(grupaK).sort((a, b) => sekK(a) - sekK(b)));
}
// kolejność kart K (już w kolejności bazowej): grupa po grupie, w grupie na zmianę miastami (albo województwami) – ta sama funkcja w przeglądarce
function uloz(K, gq, gm, n) {
  var ost = [], g = function (q) { return przeplot(K.filter(function (k) { return gq(k) === q; }), gm, ost, n); };
  return g(0).concat(g(1));
}
// MIEJSCE NA PRZYSZŁOŚĆ (pomysł właściciela 20.12.2026, NIC NIE WŁĄCZONE): przy dużym ruchu NAD listą osobna sekcja „Wyróżnione – płatne”
// (zawsze oznaczona „Wyróżnione – płatne” / „Reklama”, linki rel="sponsored", osobne miejsce – ranking organiczny poniżej bez zmian; wtedy też
// zmiana zdania „Okazje wybieramy sami. Nie dostajemy prowizji.”). Dziś funkcja zwraca pusty tekst – żadnych płatnych wpisów.
function wyroznione() { return ''; }
// N391: jedna lista (sekcje „Najlepsze / Wydarzenia i promocje / Stałe miejsca” z N373 myliły się z trzema kategoriami) – kategorię mówi znaczek na karcie
const WIEC = '\n<p class="we-wiec" id="we-wiec" hidden><button type="button" class="cta">Pokaż więcej</button></p>';   // N388
function listaKart(L, h0) {
  const h = Object.assign({}, h0, sieci(L));
  return `<ol class="we-l" id="we-l">\n${uloz(bazowa(L), grupaK, k => k.miasto, 2).map(k => karta(k, h)).join('\n')}\n</ol>${L.length > ILE_NARAZ ? WIEC : ''}`;
}
// N391: „Cała Polska” → {html: 12 kart jak na wejściu (domyślny dzień), pierwsze, skrot: dane wszystkich kart do filtrów, plik: {id: [html, obrazek]}}
const ZN = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789';   // dzień = jeden znak
function polska(L0, h0, tryb, sw) {
  const L = bazowa(L0), h = Object.assign({}, h0, sieci(L), { polska: true });
  const dni = [...new Set([].concat(...L.map(k => k.dni.map(d => d.d))))].filter(d => d >= h.dzis).sort().slice(0, ZN.length), W = WOJ.map(w => w[1]), M = [...new Set(L.map(k => k.miasto))];
  const kart = {}, hK = k => Object.assign({}, h, { swieta: sw(k) });
  L.forEach(k => { kart[k.id] = [karta(k, hK(k)), daneObrazka([k], sw(k), h.sc ? h.sc + '/' : '', h.dzis)[k.id]]; });
  const d0 = tryb !== 'weekend' && dni[0], pierwsze = uloz(L.filter(k => !h.siec2.has(k.id) && (!d0 || k.dni.some(d => d.d === d0))), grupaK, k => k.woj, 8).slice(0, ILE_NARAZ);
  const skrot = { w: W, m: M, d: dni, k: L.map(k => [k.id, W.indexOf(k.woj), M.indexOf(k.miasto), k.rodzaj[0], (zDziecmi(k) ? 1 : 0) + (zeZnajomymi(k) ? 2 : 0), grupaK(k), k.dni.map(d => ZN[dni.indexOf(d.d)] || '').join(''), ...(h.siec2.has(k.id) ? [1] : [])]) };
  return { html: `<ol class="we-l" id="we-l">\n${pierwsze.map(k => kart[k.id][0]).join('\n')}\n</ol>${WIEC}`, pierwsze, skrot, plik: kart };
}
// N388: pusty wynik filtrów i komunikat przy linku z miastem bez ofert
const PUSTO = `<section class="card" id="we-0f" hidden><p class="pyt">Brak ofert dla tych filtrów.</p><button type="button" class="cta" id="we-wsz">Pokaż wszystkie</button></section>`;
const INFO = '<p class="pyt we-inf" id="we-inf" role="status" hidden></p>';

// N391: strona bez ofert – konkretnie kiedy będą i co jest już teraz; h.tyg(s) = liczba ofert „W tygodniu” (s = '' – cała Polska)
function linkTydzien(s, h) {
  const n = h.tyg ? h.tyg(s) : 0;
  return n ? `<p class="we-teraz"><a class="cta" href="${h.baza}/w-tygodniu/${s ? s + '/' : ''}">W tygodniu ${s ? 'w ' + h.esc(wMiejscowniku(wojNazwa(s))) : 'w całej Polsce'}: ${n} ${odmOf(n)} →</a></p>` : '';
}
const glowaDla = (zdanie, L) => { const d = wyborDla(L); return d ? `<div class="we-gd"><p class="pyt we-d">${zdanie}</p>${d}</div>` : `<p class="pyt we-d">${zdanie}</p>`; };

// strona /weekend/<woj>/ – treść <main>
function stronaWoj(s, D0, h0) {
  const V = widok(s, D0), D = Object.assign({}, D0, { weekend: V.weekend, karty: V.karty });   // N382
  const h = Object.assign({}, h0, { swieta: !!(D.weekend && D.weekend.swieta) });
  const { esc, ikona } = h, n = wojNazwa(s), L = D.karty.filter(k => k.woj === s), ile = ileOfert(L);
  const stale = (D.stale[s] || []);
  const sw = h.swieta, W = Object.assign({}, D0, { karty: wszystkieKarty(D0) });
  return `<section class="card rk-glowa">${h.okruszki}${zakladki('weekend', h.baza)}
<h1>${sw ? `Co taniej ${esc(okresW(D.weekend))} w ${esc(wMiejscowniku(n))}?` : `Co taniej w ten weekend w ${esc(wMiejscowniku(n))}?`}</h1>
${L.length ? glowaDla(`${sw ? esc(zakresWeekendu(D.weekend)) : `Weekend ${esc(zakresWeekendu(D.weekend))}`}: ${ile} ${odmOf(ile)}.`, L)
    : `<p class="pyt we-d">${D.weekend ? `${esc(DUZE(sw ? okresW(D.weekend) : 'na weekend ' + zakresWeekendu(D.weekend)))} nie mamy jeszcze ofert w ${esc(wMiejscowniku(n))}. ` : ''}${zapHtml(s, D0, esc)}</p>${linkTydzien(s, h)}`}
<div class="we-sel">${mapaWoj(W, h.baza, s, esc)}${wyborMiasta(L, esc, s)}</div>${filtrDni(L, sw ? 'swieta' : 'weekend')}${filtry(L)}${INFO}</section>
${wyroznione(s, D, h)}${L.length ? `<div id="we-lista">${listaKart(L, h)}</div>
${PUSTO}
<section class="card" id="we-past" hidden><p class="pyt">${sw ? 'Te oferty już minęły.' : 'Ten weekend już minął.'} ${zapHtml(s, D0, esc)}</p>${linkTydzien(s, h)}</section>` : ''}
${!L.length && stale.length ? `<section class="card" aria-labelledby="hst"><h2 id="hst">Stałe niedrogie miejsca w ${esc(wMiejscowniku(n))}</h2><ul class="we-st">${stale.map(x => `<li><b>${x.kw === 0 ? '0\u00a0zł' : kwota(x.kw)}</b> ${esc(x.pod || '')} – <a href="${esc(x.url)}" target="_blank" rel="noopener nofollow">${esc(x.t)}</a> (${esc(x.miasto)}; cennik sprawdzony ${dataKr(x.zrd)} – dzień i godziny sprawdź u organizatora)</li>`).join('')}</ul></section>` : ''}
${zglosMiejsce(s, h)}
<section class="card">${linijkaFerii(s, D0, h)}${L.length ? `<p class="pyt we-cz">${ikona('calendar', 'tik m')}${zapHtml(s, D0, esc)}</p>` : ''}<p class="pyt rk-st">${esc(NOTA)}</p><p class="pyt">Inne województwa: <a href="${h.baza}/weekend/">Cała Polska</a>, ${WOJ.filter(w => w[1] !== s).map(([wn, ws]) => `<a href="${h.baza}/weekend/${ws}/">${esc(wn)}</a>`).join(', ')}.</p>${miastaZwin(s, esc)}</section>`;
}

// N382: /weekend/ – które województwa mają teraz wydanie „Na ferie” + zwinięta tabela terminów (MEN)
function ferieWybor(D, h) {
  return ((D.ferie || {}).terminy || []).map(t => [t, WOJ.filter(([, s]) => t.woj.includes(s) && widok(s, D).ferie)]).filter(([t, W]) => W.length).map(([t, W]) => {
    const n = W.reduce((x, [, s]) => x + widok(s, D).karty.length, 0);
    return n ? `<p class="pyt we-ferie">${h.ikona('calendar', 'tik m')}Na ferie, na każdy dzień do ${dataSl(t.do)}: ${n} ${odmPom(n)} (${W.map(([nz, s]) => `<a href="${h.baza}/weekend/${s}/">${h.esc(nz)}</a>`).join(', ')}).</p>` : '';
  }).join('');
}
function terminyHtml(D, h) {
  const T = (D.ferie || {}).terminy || [], z = (D.ferie || {}).zrodlo;
  if (!T.length) return '';
  return `<section class="card"><details class="zgl we-mst"><summary>Kiedy ferie w Twoim województwie?</summary><ul class="we-st">${T.map(t => `<li><b>${zakresFerii(t)} ${t.do.slice(0, 4)}</b> – ${WOJ.filter(([, s]) => t.woj.includes(s)).map(([n]) => h.esc(n)).join(', ')}</li>`).join('')}</ul>${z && z.url ? `<p class="pyt rk-st">Źródło: <a href="${h.esc(z.url)}" target="_blank" rel="noopener">${h.esc(z.nazwa)}</a>, sprawdzone ${dataKr(z.data)}.</p>` : ''}</details></section>
`;
}

// strona /weekend/ – N391: „Cała Polska” (ta sama lista i filtry), niżej linki do 16 województw. h.pl = wynik polskaDane
function polskaDane(D, h) {   // karty wszystkich województw; w czasie ferii części województw – razem zwykły weekend i „Na ferie”
  const L = wszystkieKarty(D), sw = {}; WOJ.forEach(([, s]) => { const w = widok(s, D).weekend; sw[s] = !!(w && w.swieta); });
  const tryb = L.some(k => sw[k.woj]) ? 'swieta' : 'weekend';
  return L.length ? Object.assign({ L, tryb }, polska(L, Object.assign({}, h, { dzis: D.dzis }), tryb, k => sw[k.woj])) : null;
}
function stronaWybor(D, h) {
  const { esc, ikona } = h, P = h.pl, L = P ? P.L : [], ile = ileOfert(L);
  const w = D.weekend, swieta = !!(w && w.swieta), wF = WOJ.filter(([, s]) => widok(s, D).ferie).length;
  const okres = w ? `${swieta ? '' : 'Weekend '}${esc(zakresWeekendu(w))}: ` : '';
  return `<section class="card rk-glowa">${h.okruszki}${zakladki('weekend', h.baza)}
<h1>${swieta ? `Co taniej ${esc(okresW(w))}?` : wF && L.length ? 'Co taniej w weekend i w ferie?' : 'Co taniej w ten weekend?'}</h1>
${L.length ? '' : `<p class="pyt we-d">${zapHtml('', D, esc)}</p>`}<div class="mp-uk">${mapaPL({ karty: L }, h.baza, '', esc)}<div>${L.length ? glowaDla(`${okres}${ile} ${odmOf(ile)}.`, L) : linkTydzien('', h)}
<div class="we-sel">${wyborWoj(Object.assign({}, D, { karty: L }), h.baza, '', esc)}${wyborMiastaPL(L, esc)}</div><p class="pyt we-zap" id="we-zap" hidden></p>${filtrDni(L, P ? P.tryb : 'weekend')}${filtry(L)}${INFO}</div></div></section>
${wyroznione('', D, h)}${P ? `<div id="we-lista">${P.html}</div>
${PUSTO}
<section class="card" id="we-past" hidden><p class="pyt">Te oferty już minęły. ${zapHtml('', D, esc)}</p>${linkTydzien('', h)}</section>
` : ''}<section class="card" aria-labelledby="hwl"><h2 id="hwl">Województwa</h2><ul class="we-wl">${WOJ.map(([n, s]) => { const c = ileOfert(L.filter(k => k.woj === s)); return `<li><a href="${h.baza}/weekend/${s}/">${ikona('map-pin', 'tik m')}<span>${esc(n)}</span><small>${c ? `${c} ${odmOf(c)}` : 'wkrótce'}</small></a></li>`; }).join('')}</ul>${ferieWybor(D, h)}</section>
${terminyHtml(D, h)}${zglosMiejsce('', h)}
<section class="card">${L.length ? `<p class="pyt we-cz">${ikona('calendar', 'tik m')}${zapHtml('', D, esc)}</p>` : ''}<p class="pyt rk-st">${esc(NOTA)}</p></section>`;
}

// skrypt przeglądarki: województwo (zapis TYLKO po wyborze, także „Cała Polska”), miasto, dzień, kategoria i „dla kogo” (bez zapisu – tylko adres po „#”), sieci,
// karty po terminie znikają, „Udostępnij”. Jeden opis karty R = {id, m miasto, w województwo, r kategoria, z dzieci, a znajomi, q grupa, D dni, s2, el}:
// strona województwa – z kart w HTML; Cała Polska (window.ILE_KARTY) – ze skrótu, a treść karty (el) z pliku karty.json dopiero, gdy ma się pokazać.
function przegladarka(NAR) {
  var K = 'ile_weekend_woj_v1', g = function (i) { return document.getElementById(i); }, all = function (q, e) { return [].slice.call((e || document).querySelectorAll(q)); };
  var T = new Date(), dz = new Intl.DateTimeFormat('sv-SE', { timeZone: 'Europe/Warsaw' }).format(T), gd = +new Intl.DateTimeFormat('en-GB', { timeZone: 'Europe/Warsaw', hour: '2-digit', hourCycle: 'h23' }).format(T);
  all('[data-plan]').forEach(function (e) { try { e.textContent = zapowiedz(JSON.parse(e.dataset.plan), dz, gd); } catch (x) {} });
  var s = g('we-woj'), SC = s && s.dataset.sc || '/weekend/', PL = window.ILE_KARTY, RN = { darmo: 'darmo', taniej: 'promocje', niedroga: 'niedrogie' };
  var fv = '', fd = '', dS = {}, auto = false, pin = '', lim = NAR, odk = {}, plik = null, tura = 0;
  function cel(v) { try { localStorage.setItem(K, v); } catch (e) {} var q = /[?&](z=[a-z]{2,12})(&|$)/i.exec(location.search); return (s && s.dataset.baza || '') + SC + (v === 'polska' ? '' : v + '/') + (q ? '?' + q[1] : '') + hasz(true); }   // N398: znacznik ?z= i filtry zostają
  if (s) s.addEventListener('change', function () { if (s.value) location.href = cel(s.value); });
  all('.mp a').forEach(function (a) { a.addEventListener('click', function () { a.setAttribute('href', cel(a.dataset.w)); }); });
  var z = g('we-zap'); if (z) { var w = ''; try { w = localStorage.getItem(K) || ''; } catch (e) {}
    var o0 = s && w !== 'polska' && [].filter.call(s.options, function (x) { return x.value === w; })[0];
    if (o0) { var a0 = document.createElement('a'); a0.href = (s.dataset.baza || '') + SC + w + '/'; a0.textContent = 'Twoje województwo: ' + o0.textContent + ' →'; z.textContent = ''; z.appendChild(a0); z.hidden = false; } }
  var DN = ['niedziela', 'poniedziałek', 'wtorek', 'środa', 'czwartek', 'piątek', 'sobota']; function kr(d) { return +d.slice(8, 10) + '.' + d.slice(5, 7); }
  function nast(d) { var x = new Date(d + 'T12:00:00Z'); x.setUTCDate(x.getUTCDate() + 1); return x.toISOString().slice(0, 10); }
  function dniOd(D) { return D.filter(function (x) { return x >= dz; }); }
  function data(k) { var e = k.el.querySelector('.we-kd'); if (!k.el.dataset.tyg || !e || !k.D[0]) return; var t = DN[new Date(k.D[0] + 'T12:00:00Z').getUTCDay()]; e.textContent = t.charAt(0).toUpperCase() + t.slice(1) + ' ' + kr(k.D[0]) + (k.el.dataset.g ? ', ' + k.el.dataset.g : '') + ' · co tydzień'; }
  var EL = all('.we-k'), OL = g('we-l'), L, byId = {};
  if (PL) { var ZN = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789', RR = { d: 'darmo', t: 'taniej', n: 'niedroga' };
    L = PL.k.map(function (x) { return { id: x[0], w: PL.w[x[1]], m: PL.m[x[2]], r: RR[x[3]], z: x[4] & 1, a: x[4] & 2, q: x[5], D: dniOd(x[6].split('').map(function (c) { return PL.d[ZN.indexOf(c)]; })), s2: !!x[7], el: null }; });
  } else L = EL.map(function (e) { var d = e.dataset; return { id: d.id, m: d.miasto, r: d.rodzaj, z: +d.z, a: +d.a, q: +d.q, D: dniOd((d.dni || '').split(' ')), s2: d.siec2 === '1', el: e }; });
  L.forEach(function (k) { byId[k.id] = k; }); if (PL) EL.forEach(function (e) { if (byId[e.dataset.id]) byId[e.dataset.id].el = e; });
  var ile0 = L.length; L = L.filter(function (k) { if (k.D.length) { if (k.el) data(k); return true; } if (k.el) k.el.hidden = true; delete byId[k.id]; return false; });
  if (ile0 && !L.length && g('we-past')) g('we-past').hidden = false;
  var f = all('#we-f button'), B = all('#we-dni button'), z0 = g('we-0f'), msc = g('we-msc'), dla = g('we-dla'), inf = g('we-inf'), nied = g('we-nied'), wc = g('we-wiec');
  function dAkt() { for (var x in dS) if (dS[x]) return true; return false; }
  function maD(k, d) { return k.D.some(function (x) { return d ? x === d : dS[x]; }); }
  function maK(k, v) { return !v || k.r === v; }
  function maO(k, v) { return !v || (v === 'dzieci' ? k.z : k.a); }
  function wM(k, o) { return !o || !o.value || ('|' + o.dataset.m + '|').indexOf('|' + k.m + '|') >= 0; }
  function opc() { return msc && msc.value ? msc.options[msc.selectedIndex] : null; }
  function jest(k, o) { return wM(k, o) && !(k.s2 && !o && !odk[k.id]); }
  function ile(fn) { return L.filter(fn).length; }
  function licz() { var o = opc(), dA = dAkt(), J = L.filter(function (k) { return jest(k, o); }), JD = J.filter(function (k) { return !dA || maD(k); });
    f.forEach(function (b) { var c = JD.filter(function (k) { return maO(k, fd) && maK(k, b.dataset.f); }).length, i = b.querySelector('i'); if (i) i.textContent = '(' + c + ')'; b.classList.toggle('we-zero', !c); });
    if (dla) [].forEach.call(dla.options, function (x) { if (x.value) x.textContent = x.dataset.n + ' (' + JD.filter(function (k) { return maO(k, x.value) && maK(k, fv); }).length + ')'; });
    B.forEach(function (b) { var d = b.dataset.d; b.setAttribute('aria-pressed', d ? (dS[d] ? 'true' : 'false') : (dA ? 'false' : 'true')); if (d) b.classList.toggle('we-zero', !J.some(function (k) { return maD(k, d) && maO(k, fd) && maK(k, fv); })); });
    if (msc) [].forEach.call(msc.options, function (x) { if (x.value) x.textContent = x.dataset.n + ' (' + ile(function (k) { return jest(k, x) && (auto || !dA || maD(k)) && maO(k, fd) && maK(k, fv); }) + ')'; }); }
  function rysuj(V, m) { var od = {}; V.forEach(function (k, j) { od[k.id] = 1; if (OL.children[j] !== k.el) OL.insertBefore(k.el, OL.children[j] || null); k.el.hidden = false; });
    [].forEach.call(OL.children, function (e) { if (!od[e.dataset.id]) e.hidden = true; });
    if (z0) z0.hidden = m > 0 || !L.length; if (wc) { wc.hidden = m <= lim; wc.firstChild.textContent = 'Pokaż więcej (' + (m - lim) + ')'; } }
  function pobierz() { if (!plik) { plik = fetch(PL.u).then(function (r) { if (!r.ok) throw 0; return r.json(); }); plik.catch(function () { plik = null; }); } return plik; }
  function pokaz(po) { var o = opc(), dA = dAkt(), W = L.filter(function (k) { return jest(k, o) && (!dA || maD(k)) && maO(k, fd) && maK(k, fv); }), m = W.length, t = ++tura;
    if (!m && auto) { auto = false; dS = {}; return pokaz(po); }
    var U = uloz(W, function (k) { return k.q; }, PL && !o ? function (k) { return k.w; } : function (k) { return k.m; }, PL && !o ? 8 : 2);
    if (pin) U = U.filter(function (k) { return k.id === pin; }).concat(U.filter(function (k) { return k.id !== pin; }));
    var V = U.slice(0, lim), koniec = function () { OL.classList.remove('we-lad'); rysuj(V, m); if (po) po(); }; licz(); if (nied) nied.hidden = fv !== 'niedroga';
    if (V.every(function (k) { return k.el; })) return koniec();
    OL.classList.add('we-lad'); if (wc) wc.firstChild.textContent = 'Wczytuję…';
    pobierz().then(function (P) { if (t !== tura) return; V.forEach(function (k) { var x = P[k.id]; if (k.el || !x) return; var d = document.createElement('ol'); d.innerHTML = x[0]; k.el = d.firstElementChild; data(k); (window.ILE_WEEKEND = window.ILE_WEEKEND || {})[k.id] = x[1]; });
      V = V.filter(function (k) { return k.el; }); koniec();
    }).catch(function () { if (t !== tura) return; V = V.filter(function (k) { return k.el; }); koniec(); wc.hidden = false; wc.firstChild.textContent = 'Spróbuj jeszcze raz'; if (inf) { inf.textContent = 'Nie udało się wczytać ofert. Sprawdź internet.'; inf.hidden = false; } }); }
  function od() { lim = NAR; pin = ''; if (inf) inf.hidden = true; pokaz(); }
  function hasz(bezM) { var h = []; if (!bezM && msc && msc.value) h.push('miasto=' + msc.value); if (fv) h.push('rodzaj=' + RN[fv]); if (fd) h.push('dla=' + fd); return h.length ? '#' + h.join('&') : ''; }
  function adres() { try { history.replaceState(null, '', location.pathname + location.search + hasz()); } catch (e) {} }
  function rodz(v) { fv = v; f.forEach(function (x) { x.setAttribute('aria-pressed', x.dataset.f === v ? 'true' : 'false'); }); }
  function kto(v) { fd = v; if (dla) dla.value = v; }
  function idz(id) { var k = byId[id]; if (!k) return false; auto = false; dS = {}; odk[id] = 1; rodz(''); kto(''); if (msc && !wM(k, opc())) msc.value = ''; lim = NAR; pin = id; if (inf) inf.hidden = true;
    pokaz(function () { if (k.el) k.el.scrollIntoView({ block: 'start' }); }); return true; }
  function zAdresu() { var h = location.hash, P = {}, v = '', o; if (/^#w-/.test(h)) { idz(h.slice(3)); return; }
    h.slice(1).split('&').forEach(function (x) { var i = x.indexOf('='); if (i > 0) try { P[x.slice(0, i)] = slug(decodeURIComponent(x.slice(i + 1))); } catch (e) { P[x.slice(0, i)] = ''; } });
    if (!('miasto' in P || 'rodzaj' in P || 'dla' in P)) return;
    var r = P.rodzaj || ''; for (var x in RN) if (RN[x] === r) r = x; rodz(f.length && RN[r] ? r : ''); kto(dla && (P.dla === 'dzieci' || P.dla === 'znajomi') ? P.dla : '');
    if (!('miasto' in P)) { if (msc) msc.value = ''; od(); return; }
    auto = false; dS = {}; v = P.miasto; o = msc && v && [].filter.call(msc.options, function (y) { return y.value === v; })[0]; if (msc) msc.value = o ? v : ''; od();
    if (!o && inf && L.length && !L.every(function (k) { return slug(k.m) === v; })) { inf.textContent = PL ? 'Tego miasta nie ma na liście większych miast. Wybierz województwo – tam są też mniejsze miejscowości.' : 'Nie mamy teraz ofert dla tego miasta. Pokazujemy całe województwo.'; inf.hidden = false; } }
  f.forEach(function (b) { b.addEventListener('click', function () { rodz(b.dataset.f); od(); adres(); }); });
  if (dla) dla.addEventListener('change', function () { kto(dla.value); od(); adres(); });
  if (msc) msc.addEventListener('change', function () { if (auto) { auto = false; dS = {}; } od(); adres(); });
  if (wc) wc.firstChild.addEventListener('click', function () { var p = {}; all('.we-k:not([hidden])').forEach(function (e) { p[e.id] = 1; }); if (inf) inf.hidden = true; if (all('.we-k:not([hidden])').length >= lim) lim += NAR;
    pokaz(function () { var n = all('.we-k:not([hidden])').filter(function (e) { return !p[e.id]; })[0]; if (n) { n.tabIndex = -1; n.focus({ preventScroll: true }); } }); });
  if (g('we-wsz')) g('we-wsz').addEventListener('click', function () { auto = false; dS = {}; rodz(''); kto(''); if (msc) msc.value = ''; od(); adres(); });
  var dn = g('we-dni'); if (dn) { var tr = dn.dataset.tryb, jt = nast(dz), sn = {}, ld = 0;
    B.forEach(function (b) { var d = b.dataset.d; if (!d) return; if (d < dz || !L.some(function (k) { return maD(k, d); })) { b.hidden = true; return; }
      if (tr === 'tydzien') { var w = new Date(d + 'T12:00:00Z').getUTCDay(); if (sn[w] || ld >= 5) { b.hidden = true; return; } sn[w] = 1; ld++; }
      if (tr !== 'weekend') { if (d === dz) b.textContent = 'Dziś ' + kr(d); else if (d === jt) b.textContent = 'Jutro ' + kr(d); } });
    var V0 = B.filter(function (b) { return b.dataset.d && !b.hidden; }); if (V0.length < 2) dn.hidden = true;
    if (tr !== 'weekend' && V0.length) { dS[(V0.filter(function (b) { return b.dataset.d === dz; })[0] || V0[0]).dataset.d] = true; auto = true; }
    B.forEach(function (b) { b.addEventListener('click', function () { var d = b.dataset.d; auto = false; if (!d) dS = {}; else dS[d] = !dS[d]; od(); }); }); }
  if (OL) OL.addEventListener('click', function (e) { var a = e.target.closest('[data-pokaz]'), b = e.target.closest('.we-obr,.we-zap');
    if (a) { if (idz(a.dataset.pokaz)) { e.preventDefault(); adres(); } return; } if (!b) return;
    var k = b.closest('.we-k'), d = (window.ILE_WEEKEND || {})[k.dataset.id]; if (!d || !window.ILE_OBRAZ) return;
    var o = window.ILE_OBRAZ.zWeekendu(d), m = { msg: k.querySelector('.we-msg'), tekst: d.sc === '/w-tygodniu/' ? 'W tygodniu:' : 'Na weekend:' }; if (b.classList.contains('we-zap')) window.ILE_OBRAZ.zapisz(o, m); else window.ILE_OBRAZ.wyslij(o, m); });
  if (L.length) { if (/^#(w-|miasto=|rodzaj=|dla=)/.test(location.hash)) { licz(); zAdresu(); if (!tura) pokaz(); } else pokaz(); window.addEventListener('hashchange', zAdresu); }
  var fw = g('fwe'); if (fw) { var t0 = Date.now(), ms = g('we-ms'), bt = g('we-bt');
    fw.addEventListener('submit', function (e) { e.preventDefault(); var d = { rodzaj: 'miejsce', woj: fw.dataset.woj || '', miasto: g('we-mi').value.trim(), nazwa: g('we-na').value.trim(), link: g('we-ln').value.trim(), opis: g('we-op').value.trim(), strona: location.origin + location.pathname, www: g('we-www').value, ms: Date.now() - t0 };
      var zle = !d.miasto ? ['Wpisz miasto albo gminę.', 'we-mi'] : !d.nazwa ? ['Wpisz nazwę miejsca.', 'we-na'] : (!d.link && !d.opis) ? ['Dodaj link albo krótki opis.', 'we-op'] : null;
      if (zle) { ms.textContent = zle[0]; ms.className = 'pmsg zle'; g(zle[1]).focus(); return; } bt.disabled = true; ms.className = 'pmsg'; ms.textContent = 'Wysyłam…';
      fetch(fw.dataset.url, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(d) }).then(function (r) { return r.json().catch(function () { return { ok: false }; }); })
        .then(function (j) { ms.textContent = j.tekst || (j.ok ? 'Dzięki! Sprawdzimy to miejsce.' : 'Nie udało się wysłać.'); ms.className = 'pmsg ' + (j.ok ? 'ok' : 'zle'); if (j.ok) ['we-mi', 'we-na', 'we-ln', 'we-op'].forEach(function (i) { g(i).value = ''; }); bt.disabled = false; })
        .catch(function () { ms.textContent = 'Nie udało się wysłać. Sprawdź internet i spróbuj jeszcze raz.'; ms.className = 'pmsg zle'; bt.disabled = false; }); }); }
}
const zwarty = t => t.replace(/\n\s+/g, '\n');   // bez wcięć – mniej bajtów na każdej stronie
const JS = `(function(){${[przeplot, uloz, zapowiedz, przegladarka].map(f => zwarty(f.toString())).join('\n')}\nvar slug=${slug.toString()};\nprzegladarka(${ILE_NARAZ});${MP.JS}})()`;
// N391: JSON w <script>
const wSkrypt = o => JSON.stringify(o).replace(/</g, '\\u003c');

// dane do obrazka „Udostępnij” (bez liczb użytkownika – tylko to, co na karcie)
function daneObrazka(L, sw, sc, dzis) {
  const o = {};
  L.forEach(k => { o[k.id] = { id: k.id, ...(sc ? { sc } : {}), t: k.t, kk: k.kwT ? k.kwT.replace('\u00a0', ' ') : k.kw === 0 ? '0 zł' : kwota(k.kw).replace('\u00a0', ' '), pod: k.zw != null ? `zamiast ${kwota(k.zw).replace('\u00a0', ' ')}${k.proc ? ` (−${k.proc}%)` : ''}` : (k.pod || ''), rodzaj: RODZAJ[k.rodzaj], gdzie: `${k.miasto} · ${k.tyg ? kiedyTyg(k, dzis) : kiedy(k, sw)}`, woj: k.woj }; });
  return o;
}

// plik kalendarza (.ics) na dzień wydarzenia – przypomina kalendarz telefonu, my nic nie wysyłamy
function ics(k, teraz) {
  const d = k.dni[0], dt = (iso, g) => iso.replace(/-/g, '') + 'T' + (g || '10:00').replace(':', '').padStart(4, '0') + '00';
  const kon = d.do || (d.od ? String((+d.od.split(':')[0] + 2) % 24).padStart(2, '0') + ':' + d.od.split(':')[1] : '12:00');
  const e = s => String(s).replace(/\\/g, '\\\\').replace(/;/g, '\\;').replace(/,/g, '\\,').replace(/\r?\n/g, '\\n');
  const zawin = l => { const out = []; let s = l; while (Buffer.byteLength(s, 'utf8') > 73) { let i = 73; while (Buffer.byteLength(s.slice(0, i), 'utf8') > 73) i--; out.push(s.slice(0, i)); s = ' ' + s.slice(i); } out.push(s); return out.join('\r\n'); };
  const opis = `${k.kw === 0 ? '0 zł' : kwota(k.kw).replace('\u00a0', ' ')} ${k.pod || ''}.${k.opis ? ' ' + k.opis : ''}${k.war ? ' Warunki: ' + k.war : ''}${k.bg ? ' ' + BEZ_GODZIN + '.' : ''} Sprawdź u organizatora: ${k.url}`;
  // N371: karta bez godzin = wydarzenie całodniowe w pierwszym dniu weekendu z karty (zwykle sobota), przypomnienie o 8:00 tego dnia
  const nast = iso => { const x = new Date(iso + 'T12:00:00Z'); x.setUTCDate(x.getUTCDate() + 1); return x.toISOString().slice(0, 10).replace(/-/g, ''); };
  const czas = k.bg ? [`DTSTART;VALUE=DATE:${d.d.replace(/-/g, '')}`, `DTEND;VALUE=DATE:${nast(d.d)}`] : [`DTSTART;TZID=Europe/Warsaw:${dt(d.d, d.od)}`, `DTEND;TZID=Europe/Warsaw:${dt(d.d, kon)}`];
  return ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Ile Naprawde//Na weekend//PL', 'CALSCALE:GREGORIAN', 'BEGIN:VEVENT', `UID:${k.id}@ilenaprawde.pl`,
    `DTSTAMP:${teraz}`, ...czas, `SUMMARY:${e(k.t)}`, `LOCATION:${e(k.miasto)}`,
    `DESCRIPTION:${e(opis)}`, `URL:${k.url}`, 'BEGIN:VALARM', k.bg ? 'TRIGGER:PT8H' : 'TRIGGER:-PT3H', 'ACTION:DISPLAY', `DESCRIPTION:${e(k.t)}`, 'END:VALARM', 'END:VEVENT', 'END:VCALENDAR']
    .map(zawin).join('\r\n') + '\r\n';
}

// SEO: tytuł i opis (opis zaczyna się od odpowiedzi z kwotą – N226)
function seoWoj(s, D0) {
  const V = widok(s, D0), D = Object.assign({}, D0, { weekend: V.weekend, karty: V.karty });   // N382
  const n = wojNazwa(s), L = D.karty.filter(k => k.woj === s), wm = wMiejscowniku(n);
  const t = `Co taniej w ten weekend w ${wm}? | Ile Naprawdę`;
  const darmo = L.filter(k => k.rodzaj === 'darmo').length;
  const naj = L.length ? Math.min(...L.map(k => k.kw)) : null;
  const naC = D.weekend && D.weekend.swieta ? `${okresW(D.weekend)} (${zakresWeekendu(D.weekend)})` : `na weekend ${zakresWeekendu(D.weekend)}`;   // N373
  let d = L.length ? `${darmo ? `Za darmo: ${darmo} z ${L.length}` : `Od ${kwota(naj).replace('\u00a0', ' ')}`} – pomysły ${naC} w ${wm}: ${miastaWoj(s).m.slice(0, 4).join(', ')}. Ceny i godziny sprawdzone u organizatora.`
    : `Za darmo albo do 20 zł na osobę – pomysły na weekend w ${wm} (${miastaWoj(s).m.slice(0, 4).join(', ')}). Nowe oferty co tydzień, sprawdzone u organizatora.`;
  if (d.length > 155) d = d.slice(0, 152).replace(/\s+\S*$/, '') + '…';
  return { t, d };
}

// kontrola pliku danych (fabryka, przed zapisem): JSON, weekend, karty – kod 1 przy błędach
if (require.main === module) {
  const fs = require('fs'), p = process.argv[process.argv.indexOf('--sprawdz') + 1] || 'dane/weekend.json';
  let D, bl = [];
  try { D = JSON.parse(fs.readFileSync(p, 'utf8')); } catch (e) { console.log('BŁĄD ' + p + ': ' + e.message); process.exit(1); }
  if (D.weekend && !(/^\d{4}-\d{2}-\d{2}$/.test(D.weekend.sob) && /^\d{4}-\d{2}-\d{2}$/.test(D.weekend.nd))) bl.push('weekend: {sob, nd} RRRR-MM-DD');
  if (!Array.isArray(D.karty)) bl.push('karty: lista');
  const ids = new Set();
  (D.karty || []).forEach(k => { const b = blKarty(k); if (ids.has(k && k.id)) b.push('id powtórzone'); ids.add(k && k.id); if (b.length) bl.push(`${k && k.id}: ${b.join(', ')}`); });
  if (D.terminy) {   // N382: dane/ferie.json – 16 województw, każde w jednym terminie
    const w = [].concat(...D.terminy.map(t => t.woj || []));
    if (w.length !== 16 || WOJ.some(x => !w.includes(x[1])) || D.terminy.some(t => !/^\d{4}-\d{2}-\d{2}$/.test(t.od) || !(t.od < t.do) || !(t.pub <= t.od))) bl.push('terminy ferii: 16 województw, od < do, pub ≤ od');
  }
  bl.forEach(b => console.log('BŁĄD ' + b));
  console.log(`${p}: kart ${(D.karty || []).length}, błędów ${bl.length}`);
  process.exit(bl.length ? 1 : 0);
}

module.exports = { cenaK, SEANSE, kwota, tylkoSenior, TYLKO_DZIECI, tekstW, dorosli, OKOL, terminyHtml, mapaDane, linie, godziny, DUZE, KATEG, DLA, widok, wszystkieKarty, wczytajFerie, terminFerii, zakresFerii, miastaZwin, mapaPL, mapaWoj, filtrDni, sieci, kiedyTyg, listaKart, filtry, wyborMiasta, wyborWoj, wyroznione, NOTA, odmPom, dataKr, dataSl, dzienTyg, BEZ_GODZIN, NIEDROGIE, POLSKA, zDziecmi, zeZnajomymi, ileOfert, odmOf, wyborDla, wyborMiastaPL, glowaDla, bazowa, uloz, grupaK, polska, polskaDane, planWydan, zapowiedz, zapHtml, okresW, okresNazwa, slug, miejscowosci, przeplot, wSkrypt, PUSTO, INFO, linijkaFerii, ILE_NARAZ, WOJ, MIASTA, miastaWoj, miastaTekst, zglosMiejsce, RODZAJ, KAT, wojNazwa, wMiejscowniku, zakresWeekendu, wczytaj, blKarty, karta, stronaWoj, stronaWybor, zakladki, JS, daneObrazka, ics, seoWoj, kwota };
