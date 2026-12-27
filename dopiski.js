// Ile Naprawdę – N396: „o co zapytałby znawca” – zdania do „Kiedy wynik będzie inny” (zwinięte „Pokaż wyliczenie”) i pytania z żywymi kwotami.
// Kwoty liczy TEN SAM wzór co kalkulator (ILE.licz) ze zmienioną jedną liczbą – ceny z automatu zmieniają też te zdania. Działa tylko przy budowie strony.
// Zasada: ukryta stała albo pominięty koszt, który zmienia wynik o ≥ 10%, = jedno proste zdanie z kwotą (źródło w opisie kalkulatora albo jawne przeliczenie „gdy…”).
// Nowy kalkulator: wiersz w D; test: node test_zalozenia.js (stałe ze wzorów opisane na stronie) i node test_zdania.js. Zdania ≤ 30 słów, bez żargonu.
'use strict';
// N404: zdanie {gdy, t} = widoczne tylko przy wybranym paliwie (gdy jak przy polach w dane.js); w HTML z budowy są wszystkie, przełącza je nowy.js
const ZIMA = 'Zimą, w mieście i na krótkich trasach auto pali więcej niż na trasie. Najpewniejsza jest liczba z komputera auta albo z tankowań.';
const LPG_START = { gdy: 'pal=3', t: 'Auto na gaz rusza na benzynie i dopiero po rozgrzaniu przechodzi na LPG. Tej benzyny tu nie liczymy – przy krótkich trasach zapłacisz więcej.' };
const D = {
  czuwanie: k => [`Liczymy całą dobę przez cały rok. Telewizor z siecią albo szybkim startem może brać 2 W – wtedy to ${k.z({ w: '2' })} rocznie.`],
  czajnik: k => [`Gotujesz tylko tyle, ile potrzebujesz? Kubek 0,4 l zamiast litra to ${k.z({ l: '0,4' })} rocznie.`],
  pralka: k => [`Liczba z etykiety dotyczy programu Eco. Zwykłe pranie w 60°C bierze ok. 1,15 kWh i 87 l wody (pralka Bosch 9 kg) – wtedy kosztuje ${k.w(/^Jedno pranie/, { e: '1,15', wl: '87' })}.`,
    `Bez środka do prania: proszek to dodatkowo ok. ${k.innyW('kapsulki-czy-proszek', /^Proszek: jedno/)} za pranie, kapsułka ok. ${k.innyW('kapsulki-czy-proszek', /^Kapsułka: jedno/)}.`],
  suszarka: k => ['Odparowanie litra wody zabiera 0,68 kWh ciepła – tak liczymy kaloryfer.', `Gdy grzejesz prądem, a nie gazem, jedno pranie na kaloryferze kosztuje ok. ${k.w(/^Kaloryfer zimą: 1 pranie/, { q: k.pole('p') })}.`],
  lodowka: k => [`Stare lodówki biorą zwykle 300–400 kWh rocznie. Nowa oszczędza wtedy od ${k.z({ a: '300' })} do ${k.z({ a: '400' })} rocznie.`],
  ogrzewanie: k => ['Tona ekogroszku daje u nas 7200 kWh (26 MJ/kg), tona pelletu 5000 kWh (18 MJ/kg), a metr drewna 2000 kWh.',
    `Słabszy ekogroszek (24 MJ/kg) kosztuje ${k.w(/^Ekogroszek/, { ke: '24' })} rocznie, słabszy pellet (16,5 MJ/kg) ${k.w(/^Pellet/, { kp: '16,5' })}.`,
    `Do domu trafia 80% ciepła z ekogroszku. W starym piecu zasypowym tylko ok. 60% – wtedy ekogroszek kosztuje ${k.w(/^Ekogroszek/, { pi: '2' })}.`,
    `Pellet liczymy dla nowego pieca (90%). Przepisy dla świadectw energetycznych przyjmują 70% – wtedy ${k.zlc(k.num0(/^Pellet/) * 0.9 / 0.7)} rocznie.`,
    `Z drewna do domu trafia 70% ciepła. Sosna daje mniej (1700 kWh z metra): ${k.zlc(k.num0(/^Drewno/) * 2000 / 1700)} rocznie.`,
    `Pompa ciepła: przy grzejnikach (wydajność 2,6) ${k.w(/^Pompa/, { sc: '2,6' })}, przy gruntowej z ogrzewaniem podłogowym (4) ${k.w(/^Pompa/, { sc: '4' })}.`,
    `Bez ciepłej wody: w domu 150 m² to jeszcze ok. 3600 kWh rocznie, czyli z ekogroszku ok. ${k.zlc(k.num0(/^Ekogroszek/) * 3600 / 15000)}.`,
    'Bez przeglądów pieca, kominiarza, prądu do pieca i dostawy opału.'],
  docieplenie: k => { const O = z => k.num(/^Oszczędność/, z), K = k.num0(/^Materiały/) + k.num0(/^Robocizna/), lat = o => String(Math.round(K / o)), o = O();
    return ['Przyjmujemy, że przez ściany ucieka 25% ciepła, a na 1 m² domu przypada 1,15 m² ścian.',
      `Poradniki podają 20–30%: oszczędność wynosi wtedy od ${k.zlc(o * 0.8)} do ${k.zlc(o * 1.2)} rocznie, a zwrot trwa od ${lat(o * 1.2)} do ${lat(o * 0.8)} lat.`,
      `Masz stary piec? Oszczędzisz ${k.zlc(O({ pi: '2' }))} rocznie, zwrot po ok. ${lat(O({ pi: '2' }))} latach.`,
      `Ulga termomodernizacyjna: wydatek (do 53 000 zł na osobę) odejmujesz od dochodu. Przy podatku 12% wraca ok. ${k.zlc(K * 0.12)}. Pieniędzy z dotacji nie odliczysz.`,
      'Bez rusztowania, parapetów i obróbek – zapytaj o nie w ofercie.']; },
  airfryer: k => [`Bez ceny urządzenia. Airfryer za 300 zł zwróci się po ok. ${k.dz(300 / k.sv())} roku.`, 'Zużycie jest dla jednej porcji kurczaka – przy dużej ilości jedzenia piekarnik wypada lepiej.'],
  choinka: k => [`Najtańsza jodła za 70 zł? Sztuczna wyjdzie wtedy taniej tylko o ${k.z({ z: '70' })}.`, `Sztuczna posłuży tylko 5 lat? Będzie taniej o ${k.z({ l: '5' })}.`],
  stopien: k => [`Reguła 6% to środek: źródła podają od 5% do 8% na każdy stopień, czyli od ${k.z({ pr: '5' })} do ${k.z({ pr: '8' })} za sezon.`, 'Wpisz koszt samego ogrzewania. Ciepła woda i opłaty stałe z rachunku nie spadną, gdy przykręcisz piec.'],
  pokoj: k => [`Liczymy 6% na każdy stopień poniżej 20°C. Źródła podają 5–8%, czyli od ${k.zlc(k.sv() * 5 / 6)} do ${k.zlc(k.sv() * 8 / 6)} za sezon.`, 'Wpisz koszt samego ogrzewania, bez ciepłej wody i opłat stałych.', 'Cienkie ściany w środku domu? Oszczędzisz mniej, bo sąsiednie pokoje dogrzewają pusty.'],
  wyjazd: k => [`Liczymy 212 dni sezonu i 6% na każdy stopień. Źródła podają 5–8%, czyli najwyżej od ${k.zlc(k.sv() * 5 / 6)} do ${k.zlc(k.sv() * 8 / 6)}.`, 'Wpisz koszt samego ogrzewania, bez ciepłej wody i opłat stałych.', 'Krótki wyjazd daje mniej, bo dom stygnie powoli.'],
  garaz: k => [`Liczymy 5088 godzin sezonu, 20°C w domu i drzwi 1,8 m². Gdy w garażu jest 10°C, ucieka ${k.w(/^Teraz/, { tg: '10' })}.`, 'Kocioł gazowy oddaje do domu 95% ciepła. Droższe paliwo podnosi wynik.'],
  dojazd: k => [{ gdy: 'pal=1', t: `Auta benzynowe palą na drodze średnio o 23,7% więcej niż w katalogu (Komisja Europejska, auta z 2021 r.). Wtedy dojazd kosztuje ${k.z({ sp: k.wiecej('sp', 1.237) })} rocznie.` },
    { gdy: 'pal=2', t: `Diesle palą na drodze średnio o 18,1% więcej niż w katalogu (Komisja Europejska, auta z 2021 r.). Wtedy dojazd kosztuje ${k.z({ pal: '2', spd: k.wiecej('spd', 1.181) })} rocznie.` }, ZIMA, LPG_START, 'Liczymy samo paliwo, bez napraw, opon i ubezpieczenia.'],
  'sto-km': k => [{ gdy: 'pal=1', t: `Auta benzynowe palą na drodze średnio o 23,7% więcej niż w katalogu (Komisja Europejska, auta z 2021 r.). Wtedy 100 km kosztuje ${k.w(/^Na 100 km/, { sp: k.wiecej('sp', 1.237) })}.` },
    { gdy: 'pal=2', t: `Diesle palą na drodze średnio o 18,1% więcej niż w katalogu (Komisja Europejska, auta z 2021 r.). Wtedy 100 km kosztuje ${k.w(/^Na 100 km/, { pal: '2', spd: k.wiecej('spd', 1.181) })}.` }, ZIMA, LPG_START, 'Liczymy samo paliwo, bez napraw, opon i ubezpieczenia.'],
  'auto-czy-bilet': k => [`Płacisz za parking? W Warszawie 2 godziny dziennie w płatnej strefie to ${k.zl(k.num1('pk'))} miesięcznie. Autem wydasz wtedy ${k.z({ pkr: '2' })} więcej rocznie niż z biletem.`,
    k.W0({ os: '2' }) < 0 ? `Jeździcie we dwoje? Dwa bilety kosztują ${k.zl(2 * k.num1('bil'))} miesięcznie, więc autem wydacie ${k.z({ os: '2' })} mniej rocznie.` : 'Jeździcie we dwoje? Każda osoba potrzebuje własnego biletu, a paliwo płacicie raz.',
    { gdy: 'pal=1', t: `Auta benzynowe palą na drodze średnio o 23,7% więcej niż w katalogu (Komisja Europejska, auta z 2021 r.). Wtedy autem wydasz ${k.z({ sp: k.wiecej('sp', 1.237) })} więcej rocznie niż z biletem.` },
    { gdy: 'pal=2', t: `Diesle palą na drodze średnio o 18,1% więcej niż w katalogu (Komisja Europejska, auta z 2021 r.). Wtedy autem wydasz ${k.z({ pal: '2', spd: k.wiecej('spd', 1.181) })} więcej rocznie niż z biletem.` }, ZIMA, LPG_START,
    'Auto liczymy bez napraw, opon i ubezpieczenia – z nimi auto kosztuje więcej.'],
  podroz: () => ['Auto liczymy bez parkowania i napraw. Pociąg i autobus – bez dojazdu na dworzec.', 'Ceny biletów zmieniają się codziennie – wpisz te, które widzisz w sklepie.'],
  opony: k => [`Trwałość opon to nasze założenie: 40 000 km sezonowe i 35 000 km całoroczne. Całoroczne wytrzymają 50 000 km? Wyjdą taniej o ${k.z({ tc: '50000' })}.`,
    `Drugi komplet masz już na felgach? Wymiana kół kosztuje 80 zł zamiast 160 zł. Całoroczne wyjdą wtedy taniej o ${k.zlc(k.sv() - 2 * k.num1('l') * (k.num1('wy') - k.num1('wk')))}.`],
  lpg: k => { const s = k.sv(), c = k.num1('c'); return [`Badanie techniczne auta na gaz kosztuje 245 zł zamiast 149 zł, czyli 96 zł więcej co roku. To już wliczyliśmy.`,
    `Wymiana dwóch filtrów gazu to zwykle 140–260 zł. Z filtrami co rok zostaje od ${k.zlc(s - 260)} do ${k.zlc(s - 140)} rocznie.`,
    `Instalacja zwraca się wtedy po ${k.dz(c / (s - 140))}–${k.dz(c / (s - 260))} latach.`, 'Zimny silnik rusza na benzynie. Przy krótkich trasach zaoszczędzisz mniej.']; },
  silownia: k => { const n = k.num1('n'), e = k.num1('e'), K = k.num0(/^Karnet: rocznie/); return [`Karnet płacisz przez 12 miesięcy, także gdy nie ćwiczysz. Dwa miesiące przerwy? Karnet wyjdzie taniej o ${k.zlc(10 * n * e - K)}, a nie o ${k.zlc(k.sv())}.`]; },
  abonament: () => ['Pakiety internetu są podobne: Play Oferta S 15 GB (+5 GB online), Virgin Mobile S 20 GB (listopad 2026).', 'Ceny są po rabatach za e-fakturę i zgody. Bez nich płacisz więcej.'],
  pizza: () => ['Domową pizzę liczymy bez Twojego czasu, soli, cukru i oregano. Dopłaty i promocje w aplikacji zmieniają się codziennie.'],
  karp: k => { const f = k.num1('f'), c = k.num1('c'); return [`Z kilograma karpia zostaje 43% filetu ze skórą. Bez skóry tylko 36% – cały karp wyjdzie wtedy taniej o ${k.zl(f - c / 0.36)}.`,
    `Bez promocji cały karp kosztuje 31,90 zł za kg. Wtedy taniej wychodzi filet, o ${k.zl(31.9 / 0.43 - f)} na kilogramie.`]; },
  'pensja-netto': k => [`Pracowniczy plan kapitałowy (PPK) zabiera zwykle 2% pensji, czyli ${k.zl(k.num1('b') * 0.02)} miesięcznie.`, 'Bez złożonego PIT-2 zaliczka na podatek jest wyższa o 300 zł. Dojeżdżasz z innej miejscowości? Podatek jest trochę niższy.'],
  'renta-wdowia': k => ['Kwotę na rękę liczymy dla osoby bez innych dochodów. Gdy pracujesz albo masz drugi dochód, podatek może być wyższy.', 'Im niższe Twoje własne świadczenie, tym mniejsza podwyżka. Razem dostaniesz najwyżej trzy najniższe emerytury.'],
  'ulga-na-dziecko': () => ['Ulga jest też na uczące się dziecko do 25. roku życia, jeśli w roku nie zarobiło więcej niż 12 rent socjalnych (art. 6 ust. 4c i 4e ustawy o PIT). Wtedy dolicz je do dzieci.', 'Dziecko urodzone w ciągu roku? Ulga jest za każdy miesiąc osobno.'],
  'bilet-okresowy': k => { const a = k.num1('a'), b = k.num1('b'); return [`Rok liczymy jako 4 × 90 dni. Nie jeździsz przez 2 miesiące wakacji? Zaoszczędzisz ${k.zlc(3 * (3 * a - b))}, a nie ${k.zlc(k.sv())}.`]; },
  'kara-oc': () => ['To sama kara. Kto spowoduje wypadek bez OC, oddaje też całe odszkodowanie wypłacone poszkodowanym (art. 110 ustawy o ubezpieczeniach obowiązkowych).'],
  ferie: k => { const os = k.num1('d') + k.num1('dz'), o = 40 * os * k.num1('n'); return [`Bez dojazdu, obiadów i wypożyczenia nart. Same obiady po 40 zł od osoby to jeszcze ${k.zlc(o)}.`, `Nie jeździcie na nartach? Zostaje sam nocleg: ${k.z({ dn: '0' })}.`]; },
  sylwester: k => ['Wynik pokazuje bal na jedną osobę. Dla pary kwota jest dwa razy większa.', 'Do klubu i na imprezę miejską dolicz jedzenie i powrót do domu.'],
  frytki: k => ['Na pół kilo frytek bierzemy 641 g mrożonych albo 1136 g ziemniaków. Liczymy tylko olej, który wsiąka.',
    `Wylewasz olej po każdym smażeniu? Litr to ${k.zl(k.num1('o'))} – wtedy tańsze są mrożone, o ${k.zlc(Math.abs(k.sv({ ow: '1' })))} rocznie.`],
  woda: k => [`Sama kranówka bez filtra kosztuje tylko ${k.w(/^Sama kranówka/)} rocznie.`, 'Wkład wymieniamy co 4 tygodnie albo co 100 litrów. Po pierwszym roku nie kupujesz już dzbanka.'],
  kawa: k => [`Liczymy 5,7 g kawy na filiżankę, tyle co w kapsułce. Sypiesz 10 g? Zaoszczędzisz ${k.z({ g: '10' })} rocznie.`, 'Bez ceny ekspresu i prądu.'],
  'kapsulki-czy-proszek': k => [`Liczba prań z opakowania zakłada dawkę producenta. Sypiesz dwa razy więcej? Wtedy taniej wychodzą kapsułki, o ${k.zlc(Math.abs(k.sv({ pp: String(k.num1('pp') / 2).replace('.', ',') })))} rocznie.`],
  'swieze-czy-mrozone': k => [`Zjadasz też obraną łodygę brokuła? Zostaje ok. 95% wagi, a świeży wychodzi taniej o ${k.zl(k.sv({ ys: '95' }))} za kilogram.`, 'Świeży, którego nie zdążysz zjeść, jest najdroższy.'],
  'ulga-internet': () => ['Ulga działa tylko, gdy płacisz podatek. Zarabiasz albo dostajesz emeryturę do ok. 2500 zł brutto miesięcznie? Podatek i tak wynosi zero, więc nic nie odzyskasz.', 'Korzystałeś z tej ulgi wcześniej niż za 2025 rok? Drugi raz jej nie dostaniesz.'],
  drukarka: () => ['Liczymy strony czarno-białe, bez papieru i bez tuszu z pudełka. Wydajność podają producenci – w domu bywa niższa.', 'Rzadko drukujesz? Tusz może zaschnąć.']
};
function pomoc(I, c) {
  const L = (cc, z) => I.licz(cc, z), nbsp = t => String(t).replace(/ zł$/, '\u00a0zł');
  const W = (cc, re, z) => I.wrs(L(cc, z).r, re);
  const k = {
    W0: z => { const r = L(c, z).r; return /TAŃSZE/.test(r.sk) ? -r.sv : r.sv; },   // auto czy bilet: < 0 = auto taniej
    sv: z => +L(c, z).r.sv, z: z => nbsp(k.zlok(Math.abs(k.sv(z)))), zlc: x => nbsp(k.zlok(x)), zl: x => nbsp(I.zl(x).replace(/^-/, '').replace(/,00(?= zł)/, '')),
    zlok: x => (Math.abs(x) >= 100 && Math.abs(x - Math.round(x)) >= 0.005 ? 'ok. ' : '') + (Math.abs(x) >= 100 ? I.zlc(x) : I.zl(Math.abs(x))),
    num: (re, z) => W(c, re, z), num0: re => W(c, re), num1: id => I.num(c.in.find(x => x.id === id).v), pole: id => c.in.find(x => x.id === id).v,
    w: (re, z) => k.zlc(W(c, re, z)), innyW: (id, re) => k.zlc(W(I.KALK.find(x => x.id === id), re)),
    wiecej: (id, m) => String(Math.round(k.num1(id) * m * 100) / 100).replace('.', ','), dz: x => (Math.round(x * 10) / 10).toLocaleString('pl-PL', { maximumFractionDigits: 1 })
  };
  return k;
}
// zdania dla kalkulatora; błąd albo „NaN” przerywa budowę (nie pokazujemy zepsutego zdania)
function dopiski(I, c) {
  if (!D[c.id]) return [];
  const o = D[c.id](pomoc(I, c)).map(z => (z.t ? { gdy: z.gdy, t: popraw(z.t) } : popraw(z)));
  const zle = o.map(z => z.t || z).find(t => /NaN|undefined|Infinity|∞/.test(t));
  if (zle) throw new Error(`dopiski.js: ${c.id}: ${zle}`);
  return o;
}
const popraw = t => t.replace(/\bod ok\. /g, 'od ').replace(/\bdo ok\. /g, 'do ').replace(/ok\. (ok\. )+/g, 'ok. ').replace(/–ok\. /g, '–').replace(/(\d)[ \u202f](?=\d{3}(?!\d))/g, '$1\u00a0').replace(/(\d) (?=(?:zł|kWh|MJ|kg|l|m²|g)(?![\p{L}]))/gu, '$1\u00a0').replace(/\bok\. /g, 'ok.\u00a0');
// N408: odpowiedzi w „Pytaniach” z kwotami, które zależą od cen z automatu – liczone TYM SAMYM wzorem co wynik (dawniej wpisane ręcznie i starzały się po zmianie ceny).
// Klucz = dokładne pytanie z pola faq w dane.js; {dat} = data ostatniego odczytu. Test: node test_zgodnosc.js (G, H).
const Z = {
  woda: (k, dat) => { const b = k.num(/^Butelki: woda/), ka = k.num(/^Butelki: kaucja/, { ok: '0' }) || 365; return {
    'Ile kosztuje woda z butelek przez rok?': `Dla 2 osób po 1,5 l dziennie (1095 l) to 730 butelek 1,5 l. Przy PRIMAVERA 6 × 1,5 l za ${k.zl(k.num1('b'))} (Frisco.pl, ${dat}): ${k.zl(b)} rocznie, jeśli oddajesz butelki. Wyrzucane butelki: dodatkowo ${k.zl(ka)} kaucji, razem ${k.zl(b + ka)}.`,
    'Ile kosztuje dzbanek z filtrem przez rok?': `${k.zl(k.num(/^Dzbanek z filtrem razem/))} w pierwszym roku dla 2 osób: dzbanek BRITA Marella z 3 wkładami ${k.zl(k.num1('dz'))}, 10 kolejnych wkładów po ${k.zl(k.num1('wk'))} (Frisco.pl, ${dat}) i 1095 l wody z kranu za ${k.zl(k.num(/^Woda z kranu do dzbanka/))}. Wkład wymieniasz co 4 tygodnie (producent).` }; },
  fajerwerki: (k, dat) => ({
    'Ile kosztuje minuta pokazu fajerwerków?': `W naszym przykładzie ${k.zl(k.num(/^Za minutę pokazu/))}: Surex Ultra Energy (100 strzałów, ok. ${k.pole('t')} sekundy) za ${k.zl(k.num1('c'))} (pyrotechshop.pl, ${dat}). Krótsza bateria zwykle wychodzi drożej za minutę, dłuższa – taniej.`,
    'Co zmienia wynik?': 'Liczba strzałów, czas pokazu, kaliber i efekty. Większy kaliber kosztuje więcej. Przed sylwestrem ceny rosną. Miejskie imprezy sylwestrowe mają wstęp bezpłatny.' }),
  'kapsulki-czy-proszek': (k, dat) => ({
    'Ile kosztuje środek do jednego prania?': `PERSIL kapsułki Power 60 szt. – ${k.zl(k.num(/^Kapsułka: jedno/))}, PERSIL proszek 80 prań – ${k.zl(k.num(/^Proszek: jedno/))} (Frisco.pl, ${dat}; liczba prań z opakowania). Dla porównania 1.12.2026: BRYZA proszek 70 prań – 0,91 zł, BRYZA kapsułki 50 szt. – 1,28 zł za pranie.`,
    'Ile zaoszczędzę na proszku zamiast kapsułek?': `Ta sama marka (PERSIL) przy 4 praniach w tygodniu: ${k.zl(k.num(/^Proszek taniej rocznie/))} rocznie (208 prań).` }),
  pizza: k => ({
    'Ile kosztuje pizza zrobiona w domu?': `2 duże margherity: składniki ${k.zl(k.num1('ds'))} (mąka 500 g, drożdże 30 g, passata ok. 190 g, 2 mozzarelle po 125 g, oliwa ok. 35 ml; ceny regularne Frisco.pl) + prąd ${k.zl(k.num1('de'))} (1,0 kWh – założenie, nie pomiar) = ${k.zl(k.num(/^W domu: jedno/))}, czyli ok. ${k.zl(Math.round(k.num(/^W domu: jedno/) * 50 + 1e-6) / 100)} za pizzę. Bez soli, cukru i oregano (koszt pomijalny) i bez Twojego czasu.` }),
  frytki: (k, dat) => { const p = k.num(/^Mrożone z piekarnika: porcja/), d = k.num(/^Domowe smażone: porcja/), a = k.num(/^Mrożone z airfryera: porcja/, { s: '1' }); return {
    'Ile kosztuje porcja frytek?': `Pół kilo gotowych frytek (ceny regularne Frisco.pl, ${dat}): mrożone z piekarnika ${k.zl(p)}, mrożone z airfryera ${k.zl(a)}, domowe z ziemniaków smażone w garnku ${k.zl(d)}.${p >= 2 * d ? ' Domowe są ponad 2 razy tańsze.' : ''}`,
    'Ile oleju zużywają domowe frytki?': `Liczymy olej, który wsiąka: ok. 13 g w 100 g frytek (USDA FoodData Central), czyli ok. 72 ml na pół kilo – ${k.zl(k.num(/olej, który wsiąka/))} przy ${k.zl(k.num1('o'))} za litr. Reszta oleju zostaje w garnku.` }; },
  kawa: (k, dat) => ({
    'Ile kosztuje kawa z kapsułki?': `W przykładzie ${k.zl(k.num(/^Kapsułka: jedna kawa/))}: MK CAFE Espresso, 10 kapsułek do ekspresów Nespresso za ${k.zl(k.num1('k'))} (Frisco.pl, cena regularna, ${dat}). Na początku grudnia 2026 to samo opakowanie kosztowało 14,99 zł – cena mocno się zmienia, więc wpisz swoją.`,
    'Ile kosztuje kawa z kawy mielonej?': `${k.zl(k.num(/^Kawa mielona: jedna/))}, gdy weźmiesz tyle kawy co w kapsułce (5,7 g): JACOBS Krönung 500 g za ${k.zl(k.num1('m'))} (Frisco.pl, cena regularna, ${dat}). Do kawiarki albo ekspresu przelewowego ludzie sypią często więcej – wpisz swoją ilość w ustawieniach.`,
    'Ile zaoszczędzę na kawie w rok?': `Przy 2 kawach dziennie ${k.zl(k.num(/^Mielona taniej rocznie/))}: ${k.zl(k.num(/^Różnica na jednej/))} różnicy na każdej filiżance × 730 kaw. Nie liczymy ceny ekspresu ani prądu – do obu sposobów potrzebny jest ekspres albo kawiarka.` }),
  'swieze-czy-mrozone': (k, dat) => { const s = k.num(/^Świeże: kilogram na talerzu/), m = k.num(/^Mrożone: kilogram na talerzu/); return {
    'Co taniej zimą: świeży czy mrożony brokuł?': `${s <= m ? 'Świeży' : 'Mrożony'}. W sklepie: ${k.zl(k.num(/^Świeże: kilogram w sklepie/))}/kg (FRISCO FRESH 0,5 kg za ${k.zl(k.num1('cs'))}) wobec ${k.zl(k.num(/^Mrożone: kilogram w sklepie/))}/kg (HORTEX 450 g za ${k.zl(k.num1('cm'))}). Na talerzu ${k.zl(s)} wobec ${k.zl(m)} za kg (Frisco.pl, ${dat}).${s <= m ? ' Mrożony wygrywa, gdy świeży wyrzucasz.' : ''}` }; },
  'bilet-okresowy': (k, dat) => { const a = k.num1('a'), b = k.num1('b'); return {
    'Ile kosztuje bilet 30-dniowy i 90-dniowy w Warszawie?': `Bilet imienny normalny, strefa 1: 30-dniowy ${k.zl(a)}, 90-dniowy ${k.zl(b)} (${dat}); ulgowe o połowę taniej. Strefa 1+2: 180 zł i 460 zł (wtp.waw.pl, 1.12.2026).`,
    'Ile zaoszczędzę na bilecie 90-dniowym?': `W strefie 1: ${k.zl(3 * a - b)} na każde 90 dni (3 × ${k.zl(a)} = ${k.zl(3 * a)} zamiast ${k.zl(b)}), czyli ${k.zl(4 * (3 * a - b))} rocznie przy 4 biletach 90-dniowych zamiast 12 biletów 30-dniowych. W strefie 1+2: 80 zł na 90 dni.` }; },
  'auto-czy-bilet': (k, dat, I) => { const b = k.num1('bil'), a = k.num(/^Auto miesięcznie/), d = k.W0({ os: '2' }); return {
    'Czy parking jest doliczony?': `Nie, bo każdy ma inny: firmowy, darmowy albo płatny. Zaznacz „Płacę za godziny” albo „Płacę co miesiąc”. Przykład: 2 godziny dziennie w płatnej strefie w Warszawie przez 22 dni to ${k.zl(k.num1('pk'))} miesięcznie.`,
    'Jeździmy we dwoje jednym autem. Co taniej?': `${d < 0 ? 'W przykładzie auto' : 'W przykładzie nadal bilety'}. Dwa bilety kosztują ${k.zl(2 * b)} miesięcznie, a paliwo na 500 km ${k.zl(a)}. Liczbę osób zmienisz pod polami, w „${require('./uklad_dane.js').nazwaZaaw(I.KALK.find(x => x.id === 'auto-czy-bilet'))}”.` }; },
  'podzial-abonamentu': k => { const o = n => k.zl(k.num(/^Na osobę: miesięcznie/, { n: String(n) })); return {
    'Dlaczego przy mniejszej liczbie osób wychodzi drożej?': `Cena planu jest stała, więc dzielisz ją przez mniej osób. Family za ${k.zl(k.num1('c'))} to ${o(6)} na osobę przy 6 osobach, ${o(4)} przy 4 i ${o(3)} przy 3.` }; },
  'allegro-smart': (k, dat) => ({
    'Od jakiej kwoty jest darmowa dostawa ze Smart?': `Od 49,90 zł u jednego sprzedającego (allegro.pl/smart, 25.11.2026); darmowe są też zwroty. Smart roczny kosztuje ${k.zl(k.num1('r'))}, miesięczny ${k.zl(k.num1('m'))} (${dat}).` }),
  dostawa: k => { const p = k.num1('p'), d = k.num1('d'); return {
    'Kiedy dorzucenie do darmowej dostawy się opłaca?': `Gdy dorzucona rzecz kosztuje mniej niż dostawa. Przykład: masz w koszyku ${k.zl(p - 9)} i dorzucasz rzecz za 9 zł – płacisz ${k.zl(p)} zamiast ${k.zl(p - 9)} + ${k.zl(d)} = ${k.zl(p - 9 + d)}, czyli ${k.zl(d - 9)} mniej.` }; },
  suszarka: (k, dat, I) => ({
    'Czy suszenie na kaloryferze jest za darmo?': `Nie: odparowanie 1 l wody zabiera ok. 0,68 kWh ciepła z domu. Koszt tego ciepła zależy od źródła: gaz ok. ${k.zl(Math.round(k.num1('q') * 100) / 100)}/kWh, pompa ciepła ok. ${k.zl(Math.round(I.num(I.PRAD.v) / 3 * 100) / 100)}/kWh, grzejnik elektryczny ok. ${k.zl(Math.round(I.num(I.PRAD.v) * 100) / 100)}/kWh (Tauron G11).` })
};
// pytania z żywymi kwotami – dokładane do c.faq przy budowie (raz)
function pytania(I) {
  Object.keys(Z).forEach(id => { const c = I.KALK.find(x => x.id === id); if (!c || c._zywe) return; c._zywe = new Set();
    const w = Z[id](pomoc(I, c), I.przykladPodstaw(c, '{data}'), I);
    Object.entries(w).forEach(([q, a]) => { if (/NaN|undefined|Infinity/.test(a)) throw new Error(`dopiski.js: ${id} „${q}”: ${a}`);
      const p = (c.faq || []).find(f => f[0] === q); if (!p) throw new Error(`dopiski.js: ${id} – nie ma pytania „${q}” w faq (dane.js)`); p[1] = popraw(a); c._zywe.add(q); }); });
  const c = I.KALK.find(x => x.id === 'ogrzewanie'); if (!c || c._dop) return; c._dop = 1;
  const k = pomoc(I, c);
  c.faq.splice(1, 0, ['Czy kalkulator uwzględnia kaloryczność opału?', `Tak. Ekogroszek liczymy po 26 MJ/kg, pellet po 18 MJ/kg. Dla domu z przykładu ekogroszek 24 MJ/kg to ${k.w(/^Ekogroszek/, { ke: '24' })} rocznie, a 28 MJ/kg – ${k.w(/^Ekogroszek/, { ke: '28' })}. Pellet 16,5 MJ/kg to ${k.w(/^Pellet/, { kp: '16,5' })}, a 19 MJ/kg – ${k.w(/^Pellet/, { kp: '19' })}. Swoją liczbę z worka wpiszesz pod polami, w „${require('./uklad_dane.js').nazwaZaaw(c)}”.`]);
}
module.exports = { D, dopiski, pytania };
