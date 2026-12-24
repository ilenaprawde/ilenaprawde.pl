#!/usr/bin/env node
// Test wyszukiwarki „Czego szukasz?” (N219): ta sama funkcja co w przeglądarce (szukaj.js) na indeksie z budowy (szukaj_indeks.js).
// Uruchom po `node zbuduj.js`:  node test_szukaj.js   (kod wyjścia 1 = błąd)
// Każdy przypadek: zapytanie → oczekiwany adres w pierwszych N wynikach (domyślnie 3); „brak” = brak wyników (komunikat „Nie mamy jeszcze…”).
'use strict';
global.window = {};
const I = require('./szukaj_indeks.js');
const { znajdz } = require('./szukaj.js');

const K = id => `/kalkulatory/${id}/`, KAT = id => `/kategoria/${id}/`;
const PRZYPADKI = [
  ['prąd', KAT('prad'), 1],
  ['prad', KAT('prad'), 1],            // bez polskich znaków
  ['PRĄD', KAT('prad'), 1],            // wielkie litery
  ['rachunek za prąd', KAT('prad')],
  ['rachunek', KAT('prad')],
  ['netflix', K('streaming'), 1],
  ['Netflixa', K('streaming'), 1],      // odmiana
  ['hbo max', K('streaming')],
  ['tabletki', KAT('apteka')],
  ['tabletki do zmywarki', K('opakowanie'), 1],   // #24 (N219b: wraca do list i wyszukiwarki)
  ['zmywarka', K('opakowanie'), 1],
  ['promocja 2+1', K('cena-jednostkowa'), 1],
  ['3 za 2', K('cena-jednostkowa'), 1],
  ['paracetamol', K('lek-dawka'), 1],
  ['ibuprofen', K('zamiennik'), 1],
  ['paczka', KAT('paczki-i-dostawy')],
  ['paczkomat', K('paczki')],
  ['benzyna', K('tankowanie')],
  ['ile kosztuje tankowanie', K('tankowanie'), 1],
  ['ropa', K('tankowanie')],              // synonim
  ['ile kosztuje 100 km dieslem', K('sto-km'), 2],   // N404
  ['100 km na lpg', K('sto-km'), 2],
  ['czajnik', K('czajnik'), 1],
  ['ile prądu zużywa czajnik', K('czajnik'), 1],
  ['lodowka', K('lodowka'), 1],
  ['żarówka', K('led'), 1],
  ['pompa ciepła', K('ogrzewanie'), 1],
  ['kaloryfer', KAT('ogrzewanie-i-dom')],
  ['spotify', K('podzial-abonamentu')],
  ['abonament play', K('abonament')],
  ['siłownia', K('silownia'), 1],
  ['wigilia', K('wigilia'), 1],
  ['wigilia na 10 osób', K('wigilia'), 1],   // N266
  ['ile kosztuje 12 potraw', K('wigilia'), 3],   // N266
  ['ryba po grecku', K('wigilia'), 3],   // N266
  ['choinka', K('choinka'), 1],
  ['black friday', K('obnizka'), 1],
  ['allegro smart', K('allegro-smart'), 1],
  ['booking', K('booking'), 1],
  ['pociąg', K('podroz'), 1],
  ['opony zimowe', K('opony'), 1],
  ['lpg', K('lpg'), 1],
  ['pizza', K('pizza')],
  ['żabka', K('zappsy'), 1],
  ['raty', K('bnpl'), 1],
  ['pralka', K('pralka'), 1],
  ['telewizor', K('czuwanie'), 1],
  ['ceny dziś', '/ceny/', 1],
  ['ceny paliw dziś', '/ceny/paliwa/'],   // N330: działy cen
  ['ceny w sklepie spożywczym', '/ceny/zywnosc/'],
  ['cena biletu do zoo', '/ceny/atrakcje/'],
  ['indeks cen', '/indeks/', 1],   // N266
  ['co podrożało w listopadzie', '/indeks/', 3],   // N266
  ['raport bilety miesięczne', '/raporty/bilety-miesieczne-2027-01/', 1],   // N364: dział Raporty
  ['ranking biletów miesięcznych miasta', '/raporty/bilety-miesieczne-2027-01/', 3],   // N364
  ['co zdrożeje od stycznia', '/ceny/zmiany-2027/', 1],   // N239
  ['co drożeje od stycznia 2027', '/ceny/zmiany-2027/', 1],   // N379
  ['podwyżki 2027', '/ceny/zmiany-2027/'],
  ['ogrzewanie gazem', K('ogrzewanie'), 1],
  ['ocieplenie domu koszt', K('docieplenie'), 1],   // N258
  ['docieplenie opłaca się', K('docieplenie'), 1],
  ['styropian ile kosztuje ocieplenie', K('docieplenie'), 1],
  ['termomodernizacja', K('docieplenie'), 1],   // odmiana krótkiego słowa (gaz → gazem)
  ['leki na katar', K('zamiennik'), 1],
  ['herbata', K('czajnik'), 1],
  ['prąd w nocy', K('g12'), 1],
  ['karp', K('karp'), 1],                 // #40 (N220)
  ['filet z karpia', K('karp'), 1],
  ['prąd w święta', K('prad-swieta'), 1],  // #41
  ['ile prądu na święta', K('prad-swieta')],
  ['sylwester', K('sylwester'), 1],       // #42
  ['bal sylwestrowy', K('sylwester'), 1],
  ['impreza sylwestrowa w klubie', K('sylwester')],
  ['zwrot paczki', K('paczki')],          // #46 → paczki
  ['płaca minimalna', K('pensja-netto'), 1],        // #47 (N221)
  ['ile na rękę', K('pensja-netto'), 1],
  ['najniższa krajowa 2027', K('pensja-netto')],
  ['renta wdowia', K('renta-wdowia'), 1],           // #48
  ['renta po mężu', K('renta-wdowia')],
  ['opłata mocowa', K('oplata-mocowa'), 1],         // #49
  ['ulga na internet', K('ulga-internet'), 1],      // #50
  ['pit internet', K('ulga-internet')],
  ['akcyza', K('akcyza-alkohol'), 1],               // kalkulator bez filmu (N221b)
  ['fajerwerki', K('fajerwerki'), 1],               // #51 (N221b)
  ['ile kosztują fajerwerki', K('fajerwerki'), 1],
  ['petardy', K('fajerwerki')],
  ['ile zdrożeje wódka', K('akcyza-alkohol')],
  ['szampan', K('akcyza-alkohol')],
  ['abonament rtv', K('abonament-rtv'), 1],         // #52
  ['papierosy', K('papierosy'), 1],                 // #53
  ['rzucam palenie', K('papierosy'), 1],
  ['frytki', K('frytki'), 1],                       // #54 (N223)
  ['frytki mrożone', K('frytki'), 1],
  ['domowe frytki', K('frytki'), 1],
  ['woda butelkowana', K('woda'), 1],               // #55 (N223)
  ['dzbanek z filtrem', K('woda'), 1],
  ['kaucja za butelki', K('woda'), 1],
  ['kranówka', K('woda'), 1],
  ['ulga na dziecko', K('ulga-na-dziecko'), 1],     // N230 (kalkulator bez filmu, sezon PIT)
  ['ulga na dzieci', K('ulga-na-dziecko'), 1],
  ['ulga prorodzinna', K('ulga-na-dziecko'), 1],
  ['zwrot podatku na dzieci', K('ulga-na-dziecko')],
  ['wspólne rozliczenie', K('wspolne-rozliczenie'), 1], // N230
  ['rozliczenie z żoną', K('wspolne-rozliczenie'), 1],
  ['pit z mężem', K('wspolne-rozliczenie')],
  ['kara za brak oc', K('kara-oc'), 1],            // N245 (kalkulator sezonowy bez filmu)
  ['brak oc', K('kara-oc'), 1],
  ['wezwanie z ufg', K('kara-oc')],
  ['ferie', K('ferie'), 1],                       // N245
  ['ile kosztują ferie w górach', K('ferie'), 1],
  ['karnet narciarski', K('ferie')],
  ['narty zakopane', K('ferie')],
  ['kawa z kapsułek', K('kawa'), 1],                // #60 (N247)
  ['kapsułki nespresso', K('kawa')],
  ['kawa mielona', K('kawa')],
  ['kapsułki do prania', K('kapsulki-czy-proszek'), 1],   // #65 (N247)
  ['proszek do prania', K('kapsulki-czy-proszek'), 1],
  ['brokuł mrożony', K('swieze-czy-mrozone'), 1],   // #67 (N247)
  ['mrożonki', K('swieze-czy-mrozone')],
  ['l4', K('zwolnienie-lekarskie'), 1],             // #66 (N247)
  ['zwolnienie lekarskie', K('zwolnienie-lekarskie'), 1],
  ['ile płacą za chorobowe', K('zwolnienie-lekarskie')],
  ['koc elektryczny', K('koc-elektryczny'), 1],    // #64 (N247; N250: własna strona klastra prądu)
  ['koc grzewczy', K('koc-elektryczny')],
  ['farelka', K('farelka'), 1],                     // #57 (N250)
  ['grzejnik olejowy', K('farelka'), 1],
  ['termowentylator', K('farelka')],
  ['kalkulator zużycia prądu', K('urzadzenie'), 1], // N250: hub klastra
  ['ile prądu zużywa komputer', K('urzadzenie')],
  ['bilet 90-dniowy', K('bilet-okresowy'), 1],     // #69 (N247)
  ['bilet kwartalny', K('bilet-okresowy')],
  ['zasiłek pogrzebowy', K('zasilek-pogrzebowy'), 1],   // #70 (N255)
  ['ile zus daje na pogrzeb', K('zasilek-pogrzebowy')],
  ['dodatek pielęgnacyjny', K('dodatek-pielegnacyjny'), 1],   // #71 (N255)
  ['zasilek pielegnacyjny', K('dodatek-pielegnacyjny')],
  ['trzynastka', K('trzynasta-emerytura'), 1],   // #72 (N255)
  ['14 emerytura na reke', K('trzynasta-emerytura')],
  ['cinema city unlimited', K('kino-unlimited'), 1],   // #74 (N260)
  ['abonament kinowy', K('kino-unlimited'), 1],
  ['bilet do kina', K('kino-unlimited'), 1],
  ['kino', K('kino-unlimited'), 1],
  ['kinowa środa', K('kino-unlimited')],
  ['multikino', K('kino-unlimited')],
  ['czternastka', K('trzynasta-emerytura')],
  ['świadczenia', KAT('swiadczenia-i-emerytury')],   // N257: 10. kategoria
  ['emerytura', KAT('swiadczenia-i-emerytury')],
  ['zus emerytura renta', KAT('swiadczenia-i-emerytury')],
  ['senior 75 lat', K('dodatek-pielegnacyjny')],
  ['moje rachunki', '/moje-rachunki/', 1],          // N227
  ['ile przepłacam', '/moje-rachunki/', 1],
  ['rachunki', '/moje-rachunki/'],
  ['jak płacić mniej za rachunki', '/moje-rachunki/'],
  ['19', K('lek-dawka') + '?ac=2%2C99&as=20&bc=10%2C99&bs=24&cc=12%2C20&cs=16&k=12', 1],   // N395: pola z filmu (ceny w kalkulatorze zmienia automat)                      // N234: numer filmu → kalkulator z odcinka
  ['#2', K('czajnik'), 1],
  ['odcinek 18', K('streaming'), 1],
  ['film 8', '/abonamenty/', 1],                    // odcinek z własnym adresem (href)
  ['basen białystok weekend', '/weekend/podlaskie/', 1],   // N339: Na weekend w województwie
  ['co robić w weekend za darmo', '/weekend/', 3],
  ['weekend kraków z dziećmi', '/weekend/malopolskie/', 2],
  ['zajęcia w ferie białystok', '/weekend/podlaskie/', 1],   // N382: wydanie „Na ferie”
  ['ile kosztują ferie', K('ferie'), 1],
  ['kręgle taniej w tygodniu', '/w-tygodniu/', 3],   // N375: W tygodniu
  ['co taniej w tygodniu mazowieckie', '/w-tygodniu/mazowieckie/', 2],
  ['3 za 2', K('cena-jednostkowa'), 1],             // liczby w zwykłym pytaniu dalej szukają normalnie
  ['999', 'brak'],
  ['pies', 'brak'],
  ['xyz', 'brak'],
];

let zle = 0;
// N399: przy włączonym „W okolicy” obie dawne zakładki to jedna strona /weekend/…
if (require('./strony_weekend.js').OKOL()) PRZYPADKI.push(['w okolicy', '/weekend/', 1], ['co robić dziś białystok', '/weekend/podlaskie/', 2], ['atrakcje dla rodzin', '/weekend/', 3], ...require('./strony_atrakcje.js').aktywne(window.ILE || (require('./dane.js'), window.ILE), new Date().toISOString().slice(0, 10)).filter(o => o.id === 'suntago-online-14-dni').map(() => ['suntago', '/weekend/mazowieckie/', 1]), ...PRZYPADKI.filter(x => /^\/w-tygodniu\//.test(x[1])).map(x => { x[1] = x[1].replace('/w-tygodniu/', '/weekend/'); return ['tanio ' + x[0], x[1], 3]; }));
for (const [q, cel, n = 3] of PRZYPADKI) {
  const w = znajdz(I, q, 8).map(e => e.u);
  const ok = cel === 'brak' ? w.length === 0 : w.slice(0, n).includes(cel);
  if (!ok) zle++;
  console.log(`${ok ? 'OK   ' : 'BŁĄD '} „${q}” → ${cel}${cel === 'brak' ? '' : ` (w pierwszych ${n})`} | wyniki: ${w.slice(0, 4).join(', ') || '(brak)'}`);
}
// N343: pytanie o cenę produktu w „Czego szukasz?” → JEDEN kafelek „Ceny dziś: …” (/ceny/?q=…); bez słowa o cenie – tylko gdy nie ma kalkulatora
const { cenaKafel, znajdzCeny } = require('./szukaj.js');
const KAFEL = [
  ['cena masła', '/ceny/?q=mas%C5%82o', true], ['ile kosztuje mleko', '/ceny/?q=mleko'], ['ceny kawy', '/ceny/?q=kawa', true],
  ['mleko', '/ceny/?q=mleko'], ['cena benzyny', '/ceny/?q=benzyna', true], ['ile kosztuje netflix', '/ceny/?q=Netflix'],
  ['ile prądu zużywa czajnik', null], ['ogrzewanie gazem', null], ['netflix', '/ceny/?q=Netflix'], ['ceny dziś', null], ['ile kosztuje tankowanie', null], ['prąd w nocy', null], ['xyz', null], ['pies', null],
];
for (const [q, cel, pierwszy] of KAFEL) {
  const k = cenaKafel(I, q, znajdz(I, q, 8).length);
  const ok = cel ? !!k && k.u === cel && (!pierwszy || k.pierwszy) : !k;
  if (!ok) zle++;
  console.log(`${ok ? 'OK   ' : 'BŁĄD '} kafelek cen „${q}” → ${cel || '(brak)'}${pierwszy ? ' na początku' : ''} | ${k ? k.h + ' ' + k.u + (k.pierwszy ? ' (pierwszy)' : '') : '(brak)'}`);
}
// N343: „Szukaj ceny” na /ceny/ – indeks z HTML strony (ten sam, który czyta przeglądarka)
{
  const fs = require('fs'), h = fs.readFileSync('ceny/index.html', 'utf8'), m = /<script type="application\/json" id="czsz">([\s\S]*?)<\/script>/.exec(h);
  if (!m) { zle++; console.log('BŁĄD  /ceny/: brak indeksu „Szukaj ceny” (#czsz)'); }
  else {
    const C = JSON.parse(m[1]); C.e = C.e.map(x => ({ h: x[0], n: x[1], s: x[2], u: `/ceny/${C.dz[x[4]][0]}/#c-${x[3]}`, w: x[9] }));
    const CENY = [['mleko', '/ceny/zywnosc/#c-mleko', 1], ['maslo', '/ceny/zywnosc/#c-maslo', 1], ['cena masła', '/ceny/zywnosc/#c-maslo', 1],
      ['benzyna', '/ceny/paliwa/#c-pb95', 1], ['paliwo', '/ceny/paliwa/#c-on', 3], ['netflix', '/ceny/abonamenty/#c-netflix', 1], ['kawa', '/ceny/zywnosc/#c-kawa-mielona', 5],
      ['jajka', '/ceny/zywnosc/#c-jajka', 1], ['prąd', '/ceny/energia/#c-prad', 1], ['xyz', 'brak']];
    // województwa: tylko te, które strona dziś pokazuje (świeże) – przypadek z danych („benzyna pomorskie” ≠ kujawsko-pomorskie)
    const wojPb = C.e.filter(e => e.w && /#c-pb95-/.test(e.u));
    wojPb.slice(0, 3).forEach(e => CENY.push([`benzyna ${e.w}`, e.u, 1]));
    if (!wojPb.length) console.log('uwaga Szukaj ceny: dziś brak świeżych cen benzyny w województwach – przypadki województw pominięte');
    // N347: bilet miesięczny w mieście – „bilet miesięczny gdańsk” → wiersz tego miasta (dla każdego, nie cena dla mieszkańca) wśród 2 pierwszych
    [['bilet miesięczny gdańsk', '/ceny/transport/#c-bilet-gdansk'], ['bilet miesięczny kraków', '/ceny/transport/#c-bilet-krakow'], ['bilet miesięczny szczecin', '/ceny/transport/#c-bilet-szczecin'],
     // N348: kolejne miasta (adresy od GPT sprawdzone automatem)
     ['bilet miesięczny wrocław', '/ceny/transport/#c-bilet-wroclaw'], ['bilet miesięczny lublin', '/ceny/transport/#c-bilet-lublin'], ['bilet miesięczny bielsko-biała', '/ceny/transport/#c-bilet-bielsko'],
     // N349: Lublin i Rybnik mają też cenę dla mieszkańca – wiersz „dla każdego” nadal pierwszy
     ['bilet miesięczny rybnik', '/ceny/transport/#c-bilet-rybnik']]
      .forEach(([q, u]) => { if (C.e.some(e => e.u === u)) CENY.push([q, u, 2]); else console.log(`uwaga Szukaj ceny: brak pozycji ${u} w indeksie – przypadek „${q}” pominięty`); });
    for (const [q, cel, n = 3] of CENY) {
      const w = znajdzCeny(C, q).map(e => e.u);
      let ok = cel === 'brak' ? w.length === 0 : w.slice(0, n).includes(cel) && (!/#c-pb95-/.test(cel) || w.length === 1);   // województwo: dokładnie to jedno
      if (ok && !C.e.some(e => e.w && q.includes(e.w)) && C.e.some(e => e.w && w.includes(e.u))) ok = false;   // bez nazwy województwa – tylko średnie w Polsce
      if (!ok) zle++;
      console.log(`${ok ? 'OK   ' : 'BŁĄD '} Szukaj ceny „${q}” → ${cel} | ${w.length} wyników: ${w.slice(0, 3).join(', ') || '(brak)'}`);
    }
  }
}
console.log(`\nWyszukiwarka: ${PRZYPADKI.length + KAFEL.length - zle}/${PRZYPADKI.length + KAFEL.length} zapytań „Czego szukasz?” z oczekiwanym wynikiem (+ „Szukaj ceny”)`);
process.exit(zle ? 1 : 0);
