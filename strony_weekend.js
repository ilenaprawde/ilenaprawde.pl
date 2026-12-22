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
const RODZAJ = { darmo: 'Za darmo', taniej: 'Taniej niż zwykle', niedroga: 'Niedroga atrakcja' };
const KAT = { basen: ['Basen', 'swimming'], muzeum: ['Muzeum', 'building-bank'], lodowisko: ['Lodowisko', 'ice-skating'], dom_kultury: ['Dom kultury', 'masks-theater'],
  wydarzenie: ['Wydarzenie', 'confetti'], kino: ['Kino', 'movie'], teatr: ['Teatr i muzyka', 'masks-theater'], zoo: ['Zoo i nauka', 'trees'], biblioteka: ['Biblioteka', 'books'],
  spa: ['Sauna i SPA', 'flame'], rozrywka: ['Rozrywka', 'users-group'], koncert: ['Koncerty i kluby', 'music'] };   // N373: prywatne miejsca
const DLA = { dzieci: 'z dziećmi', znajomi: 'ze znajomymi', wszyscy: '' };   // N373
const SEK = [['najlepsze', 'Najlepsze'], ['wydarzenia', 'Wydarzenia i promocje'], ['stale', 'Stałe miejsca']];   // N373: kolejność na liście
const ILE_NARAZ = 12;   // N388: tyle kart od razu, reszta po „Pokaż więcej” (w HTML są wszystkie)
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
  const pusto = { weekend: null, wydanie: null, karty: [], stale: {}, ferie, dzis };
  if (!D) return pusto;
  const w = D.weekend && /^\d{4}-\d{2}-\d{2}$/.test(D.weekend.sob || '') && /^\d{4}-\d{2}-\d{2}$/.test(D.weekend.nd || '') ? D.weekend : null;
  const aktualny = w && w.nd >= dzis;
  const karty = aktualny ? (D.karty || []).filter(k => { if (k && k.ukryta) return false; const bl = blKarty(k); if (bl.length) log(`UWAGA: dane/weekend.json – karta ${k && k.id} pominięta (${bl.join(', ')})`); return !bl.length && k.dni.some(d => d.d >= dzis); }) : [];
  const stale = {};
  Object.entries(D.stale || {}).forEach(([s, l]) => { if (WOJ.some(x => x[1] === s) && Array.isArray(l)) stale[s] = l.filter(x => x && x.t && x.url && /^https?:/.test(x.url) && typeof x.kw === 'number').slice(0, 3); });
  return { weekend: aktualny ? w : null, wydanie: aktualny ? D.wydanie : null, karty, stale, ferie, dzis };
}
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
const dlaK = k => (k.dla && DLA[k.dla] !== undefined) ? k.dla : (k.dzieci ? 'dzieci' : 'wszyscy');
const zDziecmi = k => dlaK(k) === 'dzieci' || (dlaK(k) === 'wszyscy' && !!k.dzieci);
const sekK = k => [0, 1, 2].includes(k.sek) ? k.sek : (k.stala ? 2 : (k.rodzaj === 'darmo' ? 0 : 1));
// N371 (decyzja właściciela 20.12.2026): miejsce stałe/sezonowe bez godzin na stronie organizatora (bg: true) – zamiast godzin jedna linijka z linkiem
const BEZ_GODZIN = 'Godziny i ewentualne zamknięcia sprawdź przed wyjściem';

// N388: długie warunki albo wyliczenie (> 28 słów) – każda część po średniku w osobnej linii (czytelniej na telefonie; test_zdania max 30 słów)
const linie = (t, esc) => t.split(/\s+/).length > 28 ? t.split(/;\s+/).map(esc).join(';<br>') : esc(t);

function karta(k, h) {
  const { esc, ikona, udostepnij } = h;
  const [katN, katIk] = KAT[k.kat];
  const dom = k.url.replace(/^https?:\/\/(www\.)?/, '').split('/')[0];
  const ics = `${h.sc || '/weekend'}/przypomnij/${k.id}.ics`;
  const dla = dlaK(k), sw = !!h.swieta, dniS = k.dni.map(d => d.d).sort();
  const inne = (h.siecInne || {})[k.id] || [];   // N375: ta sama promocja sieci w innych miastach województwa
  // N373: promocja – „180 zł zamiast 260 zł (−30%)”, pod spodem za co (np. za tor na godzinę, do 6 osób)
  const zaCo = (k.pod || '').replace(/\s*zamiast .*$/, '');
  const pod = k.zw != null ? `zamiast ${kwota(k.zw)}${k.proc ? ` (−${k.proc}%)` : ''}${zaCo ? ' · ' + esc(zaCo) : ''}` : esc(k.pod || (k.rodzaj === 'darmo' ? 'wstęp wolny' : ''));
  return `<li class="we-k" id="w-${k.id}" data-id="${k.id}" data-rodzaj="${k.rodzaj}" data-dzieci="${zDziecmi(k) ? 1 : 0}" data-dla="${dla}" data-miasto="${esc(k.miasto)}" data-nd="${dniS[dniS.length - 1]}" data-dni="${dniS.join(' ')}"${(h.siec2 || new Set()).has(k.id) ? ' data-siec2="1"' : ''}${k.tyg ? ` data-tyg="1" data-g="${esc(k.bg ? (k.dop || '') : godziny(k.dni[0]))}"` : ''}>
 <p class="we-kw"><b>${k.kw === 0 ? '0\u00a0zł' : kwota(k.kw)}</b><span>${pod}</span></p>
 <p class="we-r we-${k.rodzaj}">${esc(RODZAJ[k.rodzaj])}${DLA[dla] ? ' · ' + DLA[dla] : (k.dzieci ? ' · z dziećmi' : '')}</p>
 <h3 class="we-t">${esc(k.t)}</h3>
 <p class="we-g">${ikona('map-pin', 'tik m')}${esc(k.miasto)} · <span class="we-kd">${esc(k.tyg ? kiedyTyg(k, h.dzis) : kiedy(k, sw))}</span></p>
 <p class="we-o">${esc(k.opis)}</p>${k.bg ? (k.rep ? `\n <p class="we-w we-bg">Godziny seansów sprawdź w repertuarze: <a href="${esc(k.rep)}" target="_blank" rel="noopener nofollow">repertuar kina</a>.</p>` : `\n <p class="we-w we-bg">${BEZ_GODZIN}: <a href="${esc(k.url)}" target="_blank" rel="noopener nofollow">strona organizatora</a>.</p>`) : ''}${inne.length ? `\n <p class="we-w we-siec">Ta sama promocja także w: ${inne.map(([id, m]) => `<a href="#w-${id}" data-pokaz="${id}">${esc(m)}</a>`).join(', ')}.</p>` : ''}
 ${k.osz ? `<p class="we-w"><b>Taniej o:</b> ${kwota(k.osz)} ${k.za === 'rodzina' ? 'na rodzinę 2+2' : k.za === 'grupa' ? 'na grupę' : 'na osobę'}.</p>` : ''}
 ${k.war ? `<p class="we-w"><b>Warunki:</b> ${linie(k.war, esc)}</p>` : ''}
 ${k.rez ? `<p class="we-w"><b>Rezerwacja:</b> ${esc(k.rez)}</p>` : ''}
 ${k.cr != null && k.podstawa ? `<p class="we-w"><b>Jak liczymy:</b> ${linie(k.podstawa, esc)}</p>` : ''}
 <p class="we-z">Organizator: <a href="${esc(k.url)}" target="_blank" rel="noopener nofollow">${esc(k.org)}</a> (${esc(dom)}), ${k.reczna ? 'sprawdzone ręcznie' : 'sprawdzone'} ${dataKr(k.zrd)}.</p>
 <div class="we-b"><a class="cta we-ics" href="${ics}" download="${k.id}.ics" data-g="${esc(require('./przypomnij.js').icsNaGoogle(module.exports.ics(k, '')))}">${ikona('bell', 'tik m')}Ustaw przypomnienie</a>${udostepnij('class="obr we-obr"', 'class="zap-obr we-zap"')}<p class="msg we-msg" role="status"></p></div>
</li>`;
}

function zakladki(akt, baza) {   // N375: trzecia zakładka „W tygodniu” (bez nowej pozycji w menu)
  const z = [['okazje', '/okazje/', 'Okazje'], ['weekend', '/weekend/', 'Na weekend'], ['tydzien', '/w-tygodniu/', 'W tygodniu']];
  return `<nav class="we-tab" aria-label="Okazje">${z.map(([id, u, n]) => `<a href="${baza}${u}"${akt === id ? ' aria-current="page"' : ''}>${n}</a>`).join('')}</nav>`;
}

function wyborWoj(D, baza, akt, esc, sc) {
  const ile = s => D.karty.filter(k => k.woj === s).length;
  return `<div class="we-wf"><label for="we-woj">${akt ? 'Województwo' : 'Twoje województwo'}</label><select id="we-woj" data-baza="${baza}" data-sc="${sc || '/weekend/'}"><option value="">Wybierz…</option>${WOJ.map(([n, s]) => `<option value="${s}"${s === akt ? ' selected' : ''}>${esc(n)}${(D.weekend || D.okres) && s !== akt ? ` (${ile(s)})` : ''}</option>`).join('')}</select></div>`;
}

const NOTA = 'Propozycje wybieramy sami, bez prowizji. Cenę, dzień i godziny sprawdzamy na stronie organizatora. Rodzina 2+2 = dwoje dorosłych i dzieci w wieku 7 i 10 lat, ulgi z cennika. Województwo to nie odległość – sprawdź dojazd. Przed wyjściem zajrzyj na stronę organizatora.';

// N373: tytuł i zdanie pod tytułem – zwykły weekend albo wydanie specjalne („Na święta i Nowy Rok 26 grudnia – 6 stycznia”)
const okresNazwa = w => w && w.swieta ? (w.nazwa || 'Na święta i Nowy Rok') : '';
const okresW = w => w && w.swieta ? okresNazwa(w).replace(/^Na /, 'na ') : 'w ten weekend';
const odmPom = n => n === 1 ? 'pomysł' : (n % 10 >= 2 && n % 10 <= 4 && (n % 100 < 12 || n % 100 > 14)) ? 'pomysły' : 'pomysłów';
const NOWE_KIEDY = D => D.weekend && D.weekend.swieta ? `Nowe propozycje dochodzą codziennie do ${dataSl(D.weekend.nd)}.` : 'Nowe propozycje w każdy czwartek.';

// filtry (N373): Wszystkie · Za darmo · Promocje · Z dziećmi · Ze znajomymi – tylko te, które coś pokażą; N388: z liczbą kart (przeglądarka aktualizuje ją po wyborze miasta i dnia)
function filtry(L) {
  const F = [['', 'Wszystkie', () => true], ['darmo', 'Za darmo', k => k.rodzaj === 'darmo'], ['taniej', 'Promocje', k => k.rodzaj === 'taniej'],
    ['dzieci', 'Z dziećmi', zDziecmi], ['znajomi', 'Ze znajomymi', k => ['znajomi', 'wszyscy'].includes(dlaK(k))]].map(([v, n, f]) => [v, n, L.filter(f).length]).filter(f => f[2]);
  return L.length > 1 && F.length > 1 ? `<div class="ok-sort we-f we-rz" id="we-f" role="group" aria-label="Pokaż">${F.map(([v, n, c], i) => `<button type="button" data-f="${v}" aria-pressed="${i ? 'false' : 'true'}">${n} <i>(${c})</i></button>`).join('')}</div>` : '';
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
// N388: kolejność – najlepsze najpierw jak dotąd, ale następna karta z innej miejscowości niż dwie poprzednie (gdy się nie da – niż poprzednia).
// Ta sama funkcja działa w przeglądarce na kartach widocznych po filtrach. gm = miejscowość karty, ost = ostatnie miejscowości z poprzedniej sekcji.
function przeplot(K, gm, ost) {
  var R = K.slice(), out = [], i, j;
  while (R.length) {
    for (i = 0; i < R.length && ost.slice(-2).indexOf(gm(R[i])) >= 0; i++);
    if (i === R.length) for (i = 0; i < R.length && gm(R[i]) === ost[ost.length - 1]; i++);
    j = i < R.length ? i : 0;
    ost.push(gm(R[j])); out.push(R.splice(j, 1)[0]);
  }
  return out;
}
// MIEJSCE NA PRZYSZŁOŚĆ (pomysł właściciela 20.12.2026, NIC NIE WŁĄCZONE): przy dużym ruchu NAD listą osobna sekcja „Wyróżnione – płatne”
// (zawsze oznaczona „Wyróżnione – płatne” / „Reklama”, linki rel="sponsored", osobne miejsce – ranking organiczny poniżej bez zmian; wtedy też
// zmiana zdania „Okazje wybieramy sami. Nie dostajemy prowizji.”). Dziś funkcja zwraca pusty tekst – żadnych płatnych wpisów.
function wyroznione() { return ''; }
// lista kart w sekcjach (N373): Najlepsze → Wydarzenia i promocje → Stałe miejsca; pusta sekcja się nie pokazuje
function listaKart(L, h0) {
  const h = Object.assign({}, h0, sieci(L)), { esc } = h;
  const ost = [], sek = SEK.map(([id, n], i) => [id, n, przeplot(L.filter(k => sekK(k) === i), k => k.miasto, ost)]).filter(x => x[2].length);
  const wiec = L.length > ILE_NARAZ ? '\n<p class="we-wiec" id="we-wiec" hidden><button type="button" class="cta">Pokaż więcej</button></p>' : '';   // N388
  if (sek.length === 1) return `<ol class="we-l" id="we-l">\n${sek[0][2].map(k => karta(k, h)).join('\n')}\n</ol>${wiec}`;
  return sek.map(([id, n, K]) => `<section class="we-sek" id="we-s-${id}" aria-labelledby="hws-${id}"><h2 class="we-sh" id="hws-${id}">${h.ikona(id === 'najlepsze' ? 'sparkles' : id === 'stale' ? 'map-pin' : 'calendar', 'tik')}${esc(n)}</h2><ol class="we-l">\n${K.map(k => karta(k, h)).join('\n')}\n</ol></section>`).join('\n') + wiec;
}
// N388: pusty wynik filtrów i komunikat przy linku z miastem bez ofert
const PUSTO = `<section class="card" id="we-0f" hidden><p class="pyt">Brak ofert dla tych filtrów.</p><button type="button" class="cta" id="we-wsz">Pokaż wszystkie</button></section>`;
const INFO = '<p class="pyt we-inf" id="we-inf" role="status" hidden></p>';

// strona /weekend/<woj>/ – treść <main>
function stronaWoj(s, D0, h0) {
  const V = widok(s, D0), D = Object.assign({}, D0, { weekend: V.weekend, karty: V.karty });   // N382
  const h = Object.assign({}, h0, { swieta: !!(D.weekend && D.weekend.swieta) });
  const { esc, ikona } = h, n = wojNazwa(s), L = D.karty.filter(k => k.woj === s);
  const stale = (D.stale[s] || []);
  const sw = h.swieta;
  return `<section class="card rk-glowa">${h.okruszki}${zakladki('weekend', h.baza)}
<h1>${sw ? `Co taniej ${esc(okresW(D.weekend))} w ${esc(wMiejscowniku(n))}?` : `Co taniej w ten weekend w ${esc(wMiejscowniku(n))}?`}</h1>
<p class="pyt we-d">${D.weekend ? `${sw ? esc(zakresWeekendu(D.weekend)) : `Weekend ${esc(zakresWeekendu(D.weekend))}`}: ${L.length ? `${L.length} ${odmPom(L.length)}` : 'jeszcze bez sprawdzonych propozycji'}.` : 'Nowe propozycje w każdy czwartek.'}</p>
<div class="we-sel">${wyborWoj(Object.assign({}, D0, { karty: wszystkieKarty(D0) }), h.baza, s, esc)}${wyborMiasta(L, esc, s)}</div>${filtrDni(L, sw ? 'swieta' : 'weekend')}${filtry(L)}${INFO}</section>
${wyroznione(s, D, h)}${L.length ? `<div id="we-lista">${listaKart(L, h)}</div>
${PUSTO}`
    : `<section class="card"><p class="pyt">${V.ferie ? 'Na ferie' : sw ? 'Na ten okres' : 'W tym tygodniu'} nie mamy jeszcze sprawdzonych propozycji w ${esc(wMiejscowniku(n))}. Wolimy pokazać dwie dobre niż pięć przypadkowych.${V.ferie ? ` Zajrzyj też do zakładki <a href="${h.baza}/w-tygodniu/${s}/">W tygodniu</a>.` : ''}</p></section>`}
<section class="card" id="we-past" hidden><p class="pyt">${sw ? 'Te propozycje już minęły.' : 'Ten weekend już minął.'} Nowe propozycje w czwartek.</p></section>
${!L.length && stale.length ? `<section class="card" aria-labelledby="hst"><h2 id="hst">Stałe niedrogie miejsca w ${esc(wMiejscowniku(n))}</h2><ul class="we-st">${stale.map(x => `<li><b>${x.kw === 0 ? '0\u00a0zł' : kwota(x.kw)}</b> ${esc(x.pod || '')} – <a href="${esc(x.url)}" target="_blank" rel="noopener nofollow">${esc(x.t)}</a> (${esc(x.miasto)}; cennik sprawdzony ${dataKr(x.zrd)} – dzień i godziny sprawdź u organizatora)</li>`).join('')}</ul></section>` : ''}
${zglosMiejsce(s, h)}
<section class="card">${linijkaFerii(s, D0, h)}<p class="pyt we-cz">${ikona('calendar', 'tik m')}<b>${NOWE_KIEDY(D)}</b></p><p class="pyt rk-st">${esc(NOTA)}</p><p class="pyt">Inne województwa: ${WOJ.filter(w => w[1] !== s).map(([wn, ws]) => `<a href="${h.baza}/weekend/${ws}/">${esc(wn)}</a>`).join(', ')}.</p>${miastaZwin(s, esc)}</section>`;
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

// strona /weekend/ – wybór województwa
function stronaWybor(D, h) {
  const { esc, ikona } = h;
  const ile = s => widok(s, D).karty.length;   // N382: w feriach – karty wydania „Na ferie”
  const darmo = D.karty.filter(k => k.rodzaj === 'darmo').length;
  return `<section class="card rk-glowa">${h.okruszki}${zakladki('weekend', h.baza)}
<h1>${D.weekend && D.weekend.swieta ? `Co taniej ${esc(okresW(D.weekend))}?` : 'Co taniej w ten weekend?'}</h1>
<p class="pyt we-d">${D.weekend ? `${D.weekend.swieta ? esc(zakresWeekendu(D.weekend)) : `Weekend ${esc(zakresWeekendu(D.weekend))}`}: ${D.karty.length} ${odmPom(D.karty.length)} w ${new Set(D.karty.map(k => k.woj)).size} województwach${darmo ? `, w tym ${darmo} za darmo` : ''}.` : 'Tanie pomysły na sobotę i niedzielę – baseny, muzea, koncerty, zajęcia dla dzieci.'} Wybierz województwo.</p>
${ferieWybor(D, h)}${wyborWoj(Object.assign({}, D, { karty: wszystkieKarty(D) }), h.baza, '', esc)}
<p class="pyt we-zap" id="we-zap" hidden></p></section>
<section class="card" aria-labelledby="hwl"><h2 id="hwl">Województwa</h2><ul class="we-wl">${WOJ.map(([n, s]) => `<li><a href="${h.baza}/weekend/${s}/">${ikona('map-pin', 'tik m')}<span>${esc(n)}</span><small>${D.weekend ? (ile(s) ? `${ile(s)} ${odmPom(ile(s))}` : (D.weekend.swieta ? 'wkrótce' : 'w czwartek')) : 'w czwartek'}</small></a></li>`).join('')}</ul></section>
${terminyHtml(D, h)}${zglosMiejsce('', h)}
<section class="card"><p class="pyt we-cz">${ikona('calendar', 'tik m')}<b>${NOWE_KIEDY(D)}</b></p><p class="pyt rk-st">${esc(NOTA)}</p></section>`;
}

// skrypt przeglądarki: wybór województwa (zapis TYLKO po wyborze), filtry (rodzaj, miasto, N375: dni – bez zapisu), sieci, karty po terminie znikają, „Udostępnij”
// N375: poprawka – formularz nadpisywał zmienną wyboru miasta (ms), przez co filtr miasta nie działał (teraz msc)
const JS = `(function(){var K='ile_weekend_woj_v1',s=document.getElementById('we-woj'),dz=new Intl.DateTimeFormat('sv-SE',{timeZone:'Europe/Warsaw'}).format(new Date());
var SC=s&&s.dataset.sc||'/weekend/';
if(s)s.addEventListener('change',function(){if(!s.value)return;try{localStorage.setItem(K,s.value)}catch(e){}location.href=(s.dataset.baza||'')+SC+s.value+'/'});
var z=document.getElementById('we-zap');if(z){var w='';try{w=localStorage.getItem(K)||''}catch(e){}var o=s&&[].filter.call(s.options,function(x){return x.value===w})[0];if(o){z.innerHTML='';var a=document.createElement('a');a.href=(s.dataset.baza||'')+SC+w+'/';a.textContent='Twoje województwo: '+o.textContent.replace(/ \\(\\d+\\)$/,'')+' →';z.appendChild(a);z.hidden=false}}
var L=[].slice.call(document.querySelectorAll('.we-k')),n=0;L.forEach(function(k){if(k.dataset.nd<dz)k.hidden=true;else n++});
var past=document.getElementById('we-past');if(past&&L.length&&!n)past.hidden=false;
var DN=['niedziela','poniedziałek','wtorek','środa','czwartek','piątek','sobota'];function kr(d){return +d.slice(8,10)+'.'+d.slice(5,7)}
function nast(d){var x=new Date(d+'T12:00:00Z');x.setUTCDate(x.getUTCDate()+1);return x.toISOString().slice(0,10)}
L.forEach(function(k){if(!k.dataset.tyg)return;var d=(k.dataset.dni||'').split(' ').filter(function(x){return x>=dz})[0],e=k.querySelector('.we-kd');if(!d||!e)return;var t=DN[new Date(d+'T12:00:00Z').getUTCDay()];e.textContent=t.charAt(0).toUpperCase()+t.slice(1)+' '+kr(d)+(k.dataset.g?', '+k.dataset.g:'')+' · co tydzień'});
var f=[].slice.call(document.querySelectorAll('#we-f button')),z0=document.getElementById('we-0f'),msc=document.getElementById('we-msc'),inf=document.getElementById('we-inf'),
 wc=document.getElementById('we-wiec'),B=[].slice.call(document.querySelectorAll('#we-dni button')),fv='',dS={},odk={},auto=false,lim=${ILE_NARAZ};
var sl=${slug.toString()},pp=${przeplot.toString()},OL=[].slice.call(document.querySelectorAll('.we-l')).map(function(o){return[o,[].slice.call(o.children)]});
function dAkt(){for(var x in dS)if(dS[x])return true;return false}
function maD(k,d){var a=(k.dataset.dni||'').split(' ');for(var i=0;i<a.length;i++)if(a[i]>=dz&&(d?a[i]===d:dS[a[i]]))return true;return false}
function maF(k,v){var d=k.dataset.dla;return !v||k.dataset.rodzaj===v||(v==='dzieci'&&k.dataset.dzieci==='1')||(v==='znajomi'&&(d==='znajomi'||d==='wszyscy'))}
function wM(k,o){return !o||!o.value||('|'+o.dataset.m+'|').indexOf('|'+k.dataset.miasto+'|')>=0}
function opc(){return msc&&msc.value?msc.options[msc.selectedIndex]:null}
function jest(k,o){return k.dataset.nd>=dz&&wM(k,o)&&!(k.dataset.siec2==='1'&&!o&&!odk[k.dataset.id])}
function licz(){var o=opc();
 f.forEach(function(b){var c=L.filter(function(k){return jest(k,o)&&(!dAkt()||maD(k))&&maF(k,b.dataset.f)}).length,i=b.querySelector('i');if(i)i.textContent='('+c+')';b.classList.toggle('we-zero',!c)});
 B.forEach(function(b){var d=b.dataset.d;b.setAttribute('aria-pressed',d?(dS[d]?'true':'false'):(dAkt()?'false':'true'));if(d)b.classList.toggle('we-zero',!L.some(function(k){return jest(k,o)&&maD(k,d)&&maF(k,fv)}))});
 if(msc)[].forEach.call(msc.options,function(x){if(x.value)x.textContent=x.dataset.n+' ('+L.filter(function(k){return jest(k,x)&&(auto||!dAkt()||maD(k))&&maF(k,fv)}).length+')'})}
function pokaz(){var o=opc(),W=function(k){return jest(k,o)&&(!dAkt()||maD(k))&&maF(k,fv)},m=L.filter(W).length,i=0,ost=[];
 if(!m&&auto){auto=false;dS={};return pokaz()}
 OL.forEach(function(x){var w=x[1].filter(W);pp(w,function(k){return k.dataset.miasto},ost).concat(x[1].filter(function(k){return !W(k)})).forEach(function(k,j){if(x[0].children[j]!==k)x[0].insertBefore(k,x[0].children[j]||null);k.hidden=j>=w.length||i++>=lim})});
 [].forEach.call(document.querySelectorAll('.we-sek'),function(s){s.hidden=!s.querySelector('.we-k:not([hidden])')});if(z0)z0.hidden=m>0||!n;
 if(wc){wc.hidden=m<=lim;wc.firstChild.textContent='Pokaż więcej ('+(m-lim)+')'}licz()}
function od(){lim=${ILE_NARAZ};if(inf)inf.hidden=true;pokaz()}
function adres(){try{history.replaceState(null,'',location.pathname+location.search+(msc&&msc.value?'#miasto='+msc.value:''))}catch(e){}}
function rodz(v){fv=v;f.forEach(function(x){x.setAttribute('aria-pressed',x.dataset.f===v?'true':'false')})}
function idz(id){var el=document.getElementById('w-'+id);if(!el||el.dataset.nd<dz)return false;auto=false;dS={};odk[id]=1;rodz('');
 if(msc&&!wM(el,opc()))msc.value='';lim=L.length;if(inf)inf.hidden=true;pokaz();el.scrollIntoView({block:'start'});return true}
function zAdresu(){var h=location.hash,x=/^#miasto=(.*)$/.exec(h),v='';if(/^#w-/.test(h)){idz(h.slice(3));return}if(!x)return;
 try{v=sl(decodeURIComponent(x[1]))}catch(e){}auto=false;dS={};rodz('');var o=msc&&v&&[].filter.call(msc.options,function(y){return y.value===v})[0];if(msc)msc.value=o?v:'';od();
 if(!o&&inf&&n&&!(L.every(function(k){return sl(k.dataset.miasto)===v}))){inf.textContent='Nie mamy teraz ofert dla tego miasta. Pokazujemy całe województwo.';inf.hidden=false}}
f.forEach(function(b){b.addEventListener('click',function(){rodz(b.dataset.f);od()})});
if(msc)msc.addEventListener('change',function(){if(auto){auto=false;dS={}}od();adres()});
if(wc)wc.firstChild.addEventListener('click',function(){var p=L.filter(function(k){return k.hidden});lim+=${ILE_NARAZ};pokaz();p=[].filter.call(document.querySelectorAll('.we-k:not([hidden])'),function(k){return p.indexOf(k)>=0})[0];if(p){p.tabIndex=-1;p.focus({preventScroll:true})}});
var wz=document.getElementById('we-wsz');if(wz)wz.addEventListener('click',function(){auto=false;dS={};rodz('');if(msc)msc.value='';od();adres()});
[].forEach.call(document.querySelectorAll('[data-pokaz]'),function(a){a.addEventListener('click',function(e){if(idz(a.dataset.pokaz)){e.preventDefault();adres()}})});
var dn=document.getElementById('we-dni');if(dn){var tr=dn.dataset.tryb,jt=nast(dz),sn={},ile=0;
 B.forEach(function(b){var d=b.dataset.d;if(!d)return;if(d<dz||!L.some(function(k){return maD(k,d)})){b.hidden=true;return}
  if(tr==='tydzien'){var w=new Date(d+'T12:00:00Z').getUTCDay();if(sn[w]||ile>=5){b.hidden=true;return}sn[w]=1;ile++}
  if(tr!=='weekend'){if(d===dz)b.textContent='Dziś '+kr(d);else if(d===jt)b.textContent='Jutro '+kr(d)}});
 var V=B.filter(function(b){return b.dataset.d&&!b.hidden});
 if(V.length<2)dn.hidden=true;
 if(tr!=='weekend'&&V.length){var b0=V.filter(function(b){return b.dataset.d===dz})[0]||V[0];dS[b0.dataset.d]=true;auto=true}
 B.forEach(function(b){b.addEventListener('click',function(){var d=b.dataset.d;auto=false;if(!d)dS={};else dS[d]=!dS[d];od()})})}
if(L.length){pokaz();zAdresu();window.addEventListener('hashchange',zAdresu)}
var fw=document.getElementById('fwe');if(fw){var t0=Date.now(),g=function(i){return document.getElementById(i)},ms=g('we-ms'),bt=g('we-bt');
fw.addEventListener('submit',function(e){e.preventDefault();var d={rodzaj:'miejsce',woj:fw.dataset.woj||'',miasto:g('we-mi').value.trim(),nazwa:g('we-na').value.trim(),link:g('we-ln').value.trim(),opis:g('we-op').value.trim(),strona:location.origin+location.pathname,www:g('we-www').value,ms:Date.now()-t0};
 var zle=!d.miasto?['Wpisz miasto albo gminę.','we-mi']:!d.nazwa?['Wpisz nazwę miejsca.','we-na']:(!d.link&&!d.opis)?['Dodaj link albo krótki opis.','we-op']:null;
 if(zle){ms.textContent=zle[0];ms.className='pmsg zle';g(zle[1]).focus();return}bt.disabled=true;ms.className='pmsg';ms.textContent='Wysyłam…';
 fetch(fw.dataset.url,{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify(d)}).then(function(r){return r.json().catch(function(){return{ok:false}})})
 .then(function(j){ms.textContent=j.tekst||(j.ok?'Dzięki! Sprawdzimy to miejsce.':'Nie udało się wysłać.');ms.className='pmsg '+(j.ok?'ok':'zle');if(j.ok)['we-mi','we-na','we-ln','we-op'].forEach(function(i){g(i).value=''});bt.disabled=false})
 .catch(function(){ms.textContent='Nie udało się wysłać. Sprawdź internet i spróbuj jeszcze raz.';ms.className='pmsg zle';bt.disabled=false})})}
document.querySelectorAll('.we-obr,.we-zap').forEach(function(b){b.addEventListener('click',function(){var k=b.closest('.we-k'),d=(window.ILE_WEEKEND||{})[k.dataset.id];if(!d||!window.ILE_OBRAZ)return;
 var o=window.ILE_OBRAZ.zWeekendu(d),m={msg:k.querySelector('.we-msg'),tekst:d.sc==='/w-tygodniu/'?'W tygodniu:':'Na weekend:'};if(b.classList.contains('we-zap'))window.ILE_OBRAZ.zapisz(o,m);else window.ILE_OBRAZ.wyslij(o,m)})})})()`;

// dane do obrazka „Udostępnij” (bez liczb użytkownika – tylko to, co na karcie)
function daneObrazka(L, sw, sc, dzis) {
  const o = {};
  L.forEach(k => { o[k.id] = { id: k.id, ...(sc ? { sc } : {}), t: k.t, kk: k.kw === 0 ? '0 zł' : kwota(k.kw).replace('\u00a0', ' '), pod: k.zw != null ? `zamiast ${kwota(k.zw).replace('\u00a0', ' ')}${k.proc ? ` (−${k.proc}%)` : ''}` : (k.pod || ''), rodzaj: RODZAJ[k.rodzaj], gdzie: `${k.miasto} · ${k.tyg ? kiedyTyg(k, dzis) : kiedy(k, sw)}`, woj: k.woj }; });
  return o;
}

// plik kalendarza (.ics) na dzień wydarzenia – przypomina kalendarz telefonu, my nic nie wysyłamy
function ics(k, teraz) {
  const d = k.dni[0], dt = (iso, g) => iso.replace(/-/g, '') + 'T' + (g || '10:00').replace(':', '').padStart(4, '0') + '00';
  const kon = d.do || (d.od ? String((+d.od.split(':')[0] + 2) % 24).padStart(2, '0') + ':' + d.od.split(':')[1] : '12:00');
  const e = s => String(s).replace(/\\/g, '\\\\').replace(/;/g, '\\;').replace(/,/g, '\\,').replace(/\r?\n/g, '\\n');
  const zawin = l => { const out = []; let s = l; while (Buffer.byteLength(s, 'utf8') > 73) { let i = 73; while (Buffer.byteLength(s.slice(0, i), 'utf8') > 73) i--; out.push(s.slice(0, i)); s = ' ' + s.slice(i); } out.push(s); return out.join('\r\n'); };
  const opis = `${k.kw === 0 ? '0 zł' : kwota(k.kw).replace('\u00a0', ' ')} ${k.pod || ''}. ${k.opis}${k.war ? ' Warunki: ' + k.war : ''}${k.bg ? ' ' + BEZ_GODZIN + '.' : ''} Sprawdź u organizatora: ${k.url}`;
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
    : `Za darmo albo do 20 zł na osobę – pomysły na weekend w ${wm} (${miastaWoj(s).m.slice(0, 4).join(', ')}). Nowe w każdy czwartek, sprawdzone u organizatora.`;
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

module.exports = { widok, wszystkieKarty, wczytajFerie, terminFerii, zakresFerii, miastaZwin, filtrDni, sieci, kiedyTyg, listaKart, filtry, wyborMiasta, wyborWoj, wyroznione, NOTA, odmPom, dataKr, dataSl, dzienTyg, BEZ_GODZIN, DLA, SEK, okresW, okresNazwa, slug, miejscowosci, przeplot, PUSTO, INFO, linijkaFerii, ILE_NARAZ, WOJ, MIASTA, miastaWoj, miastaTekst, zglosMiejsce, RODZAJ, KAT, wojNazwa, wMiejscowniku, zakresWeekendu, wczytaj, blKarty, karta, stronaWoj, stronaWybor, zakladki, JS, daneObrazka, ics, seoWoj, kwota };
