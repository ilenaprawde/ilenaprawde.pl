// Ile Naprawdę – dane i wzory kalkulatorów (JEDEN plik). Nowy odcinek = 1 wpis w ODCINKI, nowy kalkulator = 1 obiekt w KALK + 1 wiersz w KATALOG (kategoria, ikona, hasło, słowa do wyszukiwarki – N219).
// Po zmianach uruchom: node zbuduj.js (generuje /kalkulatory/<id>/, /1…/N/, sitemap.xml, robots.txt).
(()=>{
const num=s=>{const v=parseFloat(String(s).replace(/\s/g,'').replace(',','.'));return Number.isFinite(v)?v:NaN};
const f2=v=>v.toLocaleString('pl-PL',{minimumFractionDigits:2,maximumFractionDigits:2});
const f1=v=>v.toLocaleString('pl-PL',{maximumFractionDigits:1});
const lat=n=>{const i=Math.round(n);return i!==n?f1(n)+' lat':i===1?'1 rok':(i%10>=2&&i%10<=4&&(i%100<12||i%100>14))?i+' lata':i+' lat'};   // okres w etykiecie: „1 rok / 2 lata / 5 lat”
const zl=v=>f2(v)+' zł', kwh=v=>f2(v)+' kWh';
const yrs=m=>m<24?f1(m)+' mies.':f1(m/12)+' lat';
const PRAD={id:'p',l:'Cena prądu za 1 kWh (kilowatogodzinę) – z rachunku, razem z dystrybucją',v:'0,9741',u:'zł/kWh'};   // N172: Tauron G11 brutto z dystrybucją, selectra.pl – co tydzień ceny_strona (prad-g11)
// Pb95: średnia krajowa z autocentrum.pl (N128); od N215 aktualizacja CODZIENNA (workflow ceny_dzis w fabryce) + poniedziałkowa (ceny_strona); konfiguracja: fabryka/silnik/ceny_strona.json (paliwo-pb95)
const PALIWO={id:'pb',l:'Cena paliwa (benzyna 95 – średnia w Polsce)',v:'5,65',u:'zł/l'};
// działy (N143): 0 Prąd · 1 Dom i ogrzewanie · 2 Auto i podróże · 3 Zakupy · 4 Abonamenty · 5 Apteka
// N219: KATEGORIE – proste kategorie strony (N221: 9. kategoria „Pensja i podatki” – potwierdzona przez właściciela w N221b) (/kategoria/<id>/, siatka na głównej, /kalkulatory/, wyszukiwarka). Kolejność = kolejność na stronie.
// Pola: id (adres /kategoria/<id>/), nazwa, ik (ikona Tabler z ikony_strona.json), dz (kolor: klasa dz-… w proba.css), zd (1 zdanie pod nagłówkiem),
//   h1 (nagłówek strony kategorii), st (tytuł SEO ≤ 45 znaków – fraza z Google; + „ | Ile Naprawdę”), sd (opis SEO ≤ 155 znaków), slowa (synonimy kategorii do wyszukiwarki).
// N251: top = stała kolejność 3 kafelków kategorii na /kalkulatory/ (po kalkulatorach sezonowych i – jeśli są – po wejściach z 30 dni; dane/wejscia_30d.json)
const KATEGORIE=[
 {id:'prad',top:['urzadzenie','czajnik','g12'],nazwa:'Prąd',ik:'bolt',dz:'dz-prad',zd:'Ile kosztuje prąd dla czajnika, lodówki czy telewizora – w zł.',h1:'Ile kosztuje prąd w domu?',st:'Ile kosztuje prąd: czajnik, lodówka, TV',sd:'Ile prądu zużywa czajnik, lodówka, telewizor w czuwaniu, pralka i ładowarka? Proste kalkulatory: wynik w zł na rok, wzór i źródło ceny prądu.',slowa:'prąd energia elektryczność kwh rachunek za prąd licznik gniazdko'},
 {id:'ogrzewanie-i-dom',top:['ogrzewanie','stopien','pokoj'],nazwa:'Ogrzewanie i dom',ik:'home',dz:'dz-dom',zd:'Ile kosztuje ogrzewanie i ile da się na nim oszczędzić.',h1:'Ogrzewanie i dom: ile to kosztuje?',st:'Ile kosztuje ogrzewanie domu? Kalkulatory',sd:'Ile kosztuje ogrzewanie domu gazem, pelletem albo pompą ciepła? Ile daje 1°C mniej i przykręcony kaloryfer? Proste kalkulatory z wynikiem w zł.',slowa:'dom mieszkanie ogrzewanie grzanie ciepło kaloryfer grzejnik piec gaz'},
 {id:'zakupy-i-jedzenie',top:['cena-jednostkowa','pizza','opakowanie'],nazwa:'Zakupy i jedzenie',ik:'shopping-cart',dz:'dz-zakupy',zd:'Czy promocja naprawdę się opłaca i gdzie przepłacasz.',h1:'Zakupy i jedzenie: gdzie przepłacasz?',st:'Zakupy: czy promocja naprawdę się opłaca?',sd:'Czy promocja 2+1 się opłaca, czy duże opakowanie jest tańsze, pizza z dowozu czy z domu? Proste kalkulatory zakupów z wynikiem w zł.',slowa:'zakupy sklep jedzenie spożywcze promocja rabat market'},
 {id:'apteka',top:['zamiennik','lek-dawka'],nazwa:'Apteka',ik:'pill',dz:'dz-apteka',zd:'Ile płacisz za tabletkę i ile zostaje przy zamienniku.',h1:'Apteka: ile płacisz za lek?',st:'Tańszy lek: cena za tabletkę i zamiennik',sd:'Ile kosztuje jedna tabletka leku i ile oszczędzasz na zamienniku z tą samą substancją? Proste kalkulatory z cenami z aptek internetowych.',slowa:'apteka lek leki lekarstwo tabletki tabletka pigułki'},
 {id:'abonamenty-i-serwisy',top:['streaming','abonament','promocja-start'],nazwa:'Abonamenty i serwisy',ik:'device-tv',dz:'dz-abonamenty',zd:'Ile naprawdę płacisz za serwisy, telefon i karnety.',h1:'Abonamenty i serwisy: ile płacisz?',st:'Netflix, Spotify, abonament: ile płacisz?',sd:'Netflix, HBO Max, Disney+, Spotify, abonament komórkowy i siłownia: ile naprawdę płacisz w roku i jak płacić mniej. Ceny z oficjalnych stron.',slowa:'abonament abonamenty subskrypcja subskrypcje serwis serwisy miesięcznie'},
 {id:'paczki-i-dostawy',top:['paczki','dostawa','allegro-smart'],nazwa:'Paczki i dostawy',ik:'package',dz:'dz-paczki',zd:'Jak taniej wysłać paczkę i zamówić z dostawą.',h1:'Paczki i dostawy: ile zapłacisz?',st:'Ile kosztuje wysłanie paczki? Kalkulatory',sd:'Paczkomat, punkt czy kurier? Dorzucić do darmowej dostawy? Kiedy zwraca się Allegro Smart!? Proste kalkulatory z cennikami przewoźników.',slowa:'paczka paczki przesyłka wysyłka dostawa kurier'},
 {id:'auto-i-podroze',top:['sto-km','tankowanie','lpg'],nazwa:'Auto i podróże',ik:'car',dz:'dz-auto',zd:'Ile kosztuje paliwo, auto i podróż.',h1:'Auto i podróże: ile to kosztuje?',st:'Ile kosztuje tankowanie i 100 km jazdy?',sd:'Ile kosztuje tankowanie, 100 km jazdy i dojazd do pracy? LPG czy benzyna, opony, auto czy bilet, nocleg. Kalkulatory z dzisiejszą ceną paliwa.',slowa:'auto samochód transport podróż jazda paliwo wyjazd'},
 {id:'swieta-i-okazje',top:['wigilia','karp','choinka'],nazwa:'Święta i okazje',ik:'gift',dz:'dz-swieta',zd:'Ile kosztują święta i czy rabat jest prawdziwy.',h1:'Święta i okazje: ile naprawdę?',st:'Ile kosztuje Wigilia, choinka i lampki?',sd:'Wigilia w domu czy catering, choinka żywa czy sztuczna, lampki choinkowe, dojazd na święta i prawdziwy rabat w Black Friday – wszystko w zł.',slowa:'święta boże narodzenie gwiazdka okazja okazje prezent prezenty'},
 {id:'pensja-i-podatki',top:['pensja-netto','ulga-na-dziecko','wspolne-rozliczenie'],nazwa:'Pensja i podatki',ik:'coins',dz:'dz-pensja',zd:'Ile dostajesz na rękę i ile oddaje urząd.',h1:'Pensja i podatki: ile zostaje?',st:'Ile na rękę? Pensja, renta, ulgi w PIT',sd:'Płaca minimalna 2027 na rękę, renta wdowia po zmianie z 15% na 25%, ulga na internet w PIT. Proste kalkulatory: wynik w zł i źródło w Dzienniku Ustaw.',slowa:'pensja wypłata zarobki wynagrodzenie podatek podatki pit emerytura renta zus urząd skarbowy ulga'}
];
const CATS=KATEGORIE.map(k=>k.nazwa);   // nazwy kategorii (indeks = c.cat); do N219 było 6 działów
// strony bez kalkulatora, pokazywane jako karta w dziale (N152)
// kat = id kategorii (KATEGORIE), ik = ikona (N219); dzial = główne miejsce strony w mapie (N234, fabryka docs/MAPA_STRONY.md): 'okazje' | 'kalk' (okruszki, karta na /okazje/)
const STRONY=[{href:'/promocje-pizza/',nazwa:'Promocje na pizzę dziś',kat:'zakupy-i-jedzenie',dzial:'okazje',ik:'pizza',tag:'codziennie',am:"Domino's · T-Pizza",szukaj:'pizza promocje domino tpizza t-pizza telepizza jedzenie dostawa'},
 {href:'/abonamenty/',nazwa:'Porównywarka abonamentów',kat:'abonamenty-i-serwisy',dzial:'kalk',ik:'device-sim',tag:'codziennie',am:'Play · Orange · T-Mobile · Plus',szukaj:'porównanie abonamentów najtańszy abonament sieć komórkowa play orange t-mobile plus nju virgin mobile plush red bull mobile'}];
STRONY.forEach(x=>{x.cat=KATEGORIE.findIndex(k=>k.id===x.kat)});
// ODCINKI: nr, id kalkulatora, wynik z filmu: typ ('roznica' = ile można zyskać → zielone „−620 zł / 2 lata”; 'procent' → zielone „−77%”; 'koszt' → neutralne „96 zł / rok”), kwota (liczba), okres ('rok' | '2 lata' | 'sezon' …; zawsze widoczny), procent (opcjonalnie, liczba bez znaku), podpis pod kwotą,
// kalkulatory bez odcinka: typ/okres wynikają z etykiety wyniku (sk), można je nadpisać polami typ/okres w KALK,
// tytul = krótki tytuł odcinka (zalecane ≤70 znaków, hasło w pierwszych słowach) pod przyciskiem filmu; yt = ID filmu na YouTube, pa = data publikacji (ISO ze strefą) – przycisk „OBEJRZYJ FILM” pojawia się dopiero od pa (miniatura: /thumbs/odcNN.jpg);
// zapowiedź bez kalkulatora: {nr,plan:true,pa,nazwa} – karta „wkrótce – DD.MM” bez linku (po powstaniu kalkulatora zamień na zwykły wpis z id);
// opcjonalnie: href (inny cel niż kalkulator, np. '/abonamenty/'), nazwa (inna niż krot kalkulatora) i params (wartości pól w linku, np. {m:'26,59',z:'13,79'}) – /nr otwiera kalkulator z tymi wartościami.
// nazwa (tytuł karty na stronie głównej i w listach) – krótko, hasło na początku, BEZ pytań typu „ile/co taniej”, zalecane ≤40 znaków (wyjątkowo dłużej, gdy wymieniamy kilka opcji, np. sieci czy sposoby ogrzewania); tytul (pod przyciskiem filmu) – pełne pytanie z wynikiem.
const ODCINKI=[
{nr:1,id:'czuwanie',yt:'uru9NgthJB4',pa:'2026-11-11T12:00:00+01:00',nazwa:'Tryb czuwania TV',tytul:'Tryb czuwania TV: ile zjada czerwona dioda? (96 zł)',typ:'koszt',kwota:4.82,okres:'rok',podpis:'starszy sprzęt nawet 96 zł'},
{nr:2,id:'czajnik',yt:'Jy7j-4YCH3s',pa:'2026-11-12T19:00:00+01:00',nazwa:'Pełny czajnik na jedną herbatę',tytul:'Pełny czajnik na jedną herbatę: ile przepłacasz?',typ:'roznica',kwota:211,okres:'rok',podpis:'rocznie w parę'},
{nr:3,id:'zamiennik',yt:'aHd9EIZBv8s',pa:'2026-11-13T19:00:00+01:00',tytul:'Ibuprofen: ile płacisz za markę? (−77%)',nazwa:'Ibuprofen: marka czy zamiennik',typ:'procent',procent:77,podpis:'ten sam ibuprofen'},
{nr:4,id:'zamiennik',yt:'FDqv7ivoM6A',pa:'2026-11-14T19:00:00+01:00',tytul:'Krople do nosa: ile płacisz za markę? (−48%)',nazwa:'Krople do nosa: marka czy zamiennik',typ:'procent',procent:48,podpis:'ta sama substancja',params:{m:'26,59',z:'13,79',n:'2'}},
{nr:5,id:'telefon',yt:'M6WJQECgtIg',pa:'2026-11-15T19:00:00+01:00',nazwa:'Ładowanie telefonu przez rok',tytul:'Ładowanie telefonu przez rok: 9,66 zł',typ:'koszt',kwota:9.66,okres:'rok',podpis:'za cały rok'},
{nr:6,id:'lpg',yt:'VS2NXSWgz3g',pa:'2026-11-16T19:00:00+01:00',nazwa:'LPG czy benzyna',tytul:'LPG czy benzyna: ile oszczędzasz? (2 558 zł)',typ:'roznica',kwota:2558,okres:'rok',procent:39,podpis:'rocznie w kieszeni'},
{nr:7,id:'ogrzewanie',yt:'48EevVKBYPA',pa:'2026-11-17T19:00:00+01:00',nazwa:'Ogrzewanie domu: gaz, węgiel, pellet, pompa ciepła',tytul:'Ogrzewanie domu: co najtaniej? (3 427 zł)',typ:'roznica',kwota:3427,okres:'rok',procent:47,podpis:'różnicy rocznie'},
{nr:8,id:'abonament',yt:'WCxyY4WAMB8',pa:'2026-11-18T19:00:00+01:00',href:'/abonamenty/',tytul:'Play, Orange, T-Mobile, Plus: ile przepłacasz? (do 660 zł)',nazwa:'Play, Orange, T-Mobile, Plus',typ:'roznica',kwota:660,okres:'2 lata',procent:37,podpis:'T-Mobile → Red Bull'},
{nr:10,id:'lampki',yt:'9tTl2HM42kQ',pa:'2026-11-20T19:00:00+01:00',nazwa:'Lampki choinkowe całą dobę',tytul:'Lampki choinkowe całą dobę: ile kosztują? (27 zł)',typ:'roznica',kwota:20.30,okres:'sezon',procent:75,podpis:'dom, całą dobę, sezon',params:{w:'27,7',n:'1',h:'24',d:'37'}},
{nr:12,id:'airfryer',yt:'2l1yRRDC_9g',pa:'2026-11-22T19:00:00+01:00',nazwa:'Airfryer czy piekarnik',tytul:'Airfryer czy piekarnik: co tańsze? (160 zł)',typ:'roznica',kwota:160,okres:'rok',procent:70,podpis:'4 razy w tygodniu'},
{nr:9,id:'opony',yt:'fs1JL1UXHpc',pa:'2026-11-19T19:00:00+01:00',nazwa:'Opony całoroczne czy sezonowe',tytul:'Opony całoroczne czy sezonowe: co taniej? (2013 zł)',typ:'roznica',kwota:2013,okres:'5 lat',procent:50,podpis:'całoroczne vs zimowe + letnie'},
{nr:11,id:'choinka',yt:'aPxKQ7POt2o',pa:'2026-11-21T19:00:00+01:00',nazwa:'Choinka żywa czy sztuczna',tytul:'Choinka żywa czy sztuczna: co taniej? (1040 zł)',typ:'roznica',kwota:1040,okres:'10 lat',procent:80,podpis:'przez 10 lat'},
{nr:13,id:'obnizka',yt:'_1sTdNgNmFE',pa:'2026-11-23T19:00:00+01:00',nazwa:'Black Friday: prawdziwy rabat',tytul:'Black Friday: prawdziwy rabat z najniższej ceny z 30 dni',typ:'procent',procent:5,podpis:'zamiast reklamowanych −49%'},
{nr:14,id:'bnpl',yt:'svLr6UJ1E8c',pa:'2026-11-24T19:00:00+01:00',nazwa:'Zapłać później: Allegro Pay, PayPo, BLIK',tytul:'Kup teraz, zapłać później (Allegro Pay, PayPo, BLIK): ile kosztuje?',typ:'koszt',znak:'+',kwota:640,okres:'30 rat',podpis:'tyle kosztują raty przy 2259 zł'},
{nr:15,id:'stopien',yt:'e1-Py2yQLH0',pa:'2026-11-25T19:00:00+01:00',nazwa:'1°C mniej w domu: oszczędność',tytul:'Ile daje 1°C mniej w domu? (294 zł)',typ:'roznica',kwota:294,okres:'sezon',procent:6,podpis:'mniej w sezonie za 1°C'},
{nr:16,id:'gwarancja',yt:'RCeH2r-fcig',pa:'2026-11-26T19:00:00+01:00',nazwa:'Przedłużona gwarancja: opłacalność',tytul:'Czy przedłużona gwarancja się opłaca? (400 zł)',typ:'koszt',kwota:400,okres:'lata 3–5',podpis:'przedłużona gwarancja przy pralce 2000 zł'},
{nr:17,id:'dostawa',yt:'WfXkGxeCeb0',pa:'2026-11-27T19:00:00+01:00',nazwa:'Darmowa dostawa zamówienia: dorzucić czy zapłacić',tytul:'Dorzucić do darmowej dostawy? (+24 zł)',typ:'koszt',znak:'+',kwota:24,okres:'zakup',podpis:'tyle przepłacasz, dorzucając 39 zł'},
{nr:18,id:'streaming',yt:'ZaeC3fsvHs4',pa:'2026-11-28T19:00:00+01:00',nazwa:'Netflix, HBO, Disney+, Prime: naraz?',tytul:'Netflix, HBO Max, Disney+ i Prime: naraz czy po kolei? (1057 zł)',typ:'roznica',kwota:1057,okres:'rok',procent:75,podpis:'różnicy rocznie: rotacja zamiast 4 naraz'},
{nr:19,id:'lek-dawka',yt:'sh6KSPJdO3E',pa:'2026-11-29T19:00:00+01:00',nazwa:'Ten sam lek, 5× drożej: paracetamol',tytul:'Ten sam lek, 5× drożej: paracetamol zwykły czy musujący?',typ:'razy',razy:5.11,podpis:'musujący drożej niż zwykły za 12 tabletek'},
{nr:20,id:'suszarka',yt:'A-3HErWIPiA',pa:'2026-11-30T19:00:00+01:00',nazwa:'Suszarka do ubrań: czy się zwróci?',tytul:'Suszarka do ubrań z pompą ciepła: czy się zwróci? (293 zł/rok)',typ:'koszt',kwota:293,okres:'rok',podpis:'prąd suszarki przy 4 praniach w tygodniu'},
{nr:21,id:'g12',yt:'SB5Djd_ecGI',pa:'2026-12-01T19:00:00+01:00',nazwa:'Taryfa nocna G12: opłaca się?',tytul:'G11 czy G12: kiedy taryfa nocna się opłaca? (−147 zł)',typ:'roznica',kwota:147,okres:'rok',podpis:'mniej w G12 przy 40% prądu w tanich godzinach'},
{nr:22,id:'podroz',pa:'2026-12-02T19:00:00+01:00',nazwa:'Na święta: auto, pociąg czy FlixBus?',tytul:'Dojazd na święta: auto, pociąg czy FlixBus? (od 163 zł)',typ:'koszt',kwota:163,okres:'tam i z powrotem',podpis:'wolniejszy pociąg dla 4 osób, Warszawa–Kraków'},
{nr:23,id:'allegro-smart',pa:'2026-12-03T19:00:00+01:00',nazwa:'Allegro Smart!: kiedy się zwraca?',tytul:'Allegro Smart!: przy ilu paczkach się zwraca? (6. paczka)',typ:'roznica',kwota:72,okres:'rok',podpis:'oszczędności przy 12 paczkach rocznie'},
{nr:24,id:'opakowanie',pa:'2026-12-04T19:00:00+01:00',nazwa:'Tabletki do zmywarki: małe czy duże?',tytul:'Tabletki do zmywarki: dopłać 5 zł, oszczędź 171 zł rocznie',typ:'roznica',kwota:171,okres:'rok',podpis:'mniej rocznie za tabletki z dużego opakowania'},
{nr:25,id:'pizza',pa:'2026-12-05T19:00:00+01:00',nazwa:'Pizza: aplikacja, Pyszne.pl czy w domu?',tytul:'Pizza: aplikacja, Pyszne.pl czy w domu? (−81 zł)',typ:'roznica',kwota:81.47,okres:'zamówienie',procent:84,podpis:'mniej za 2 pizze zrobione w domu niż z Pyszne.pl'},
{nr:26,id:'booking',pa:'2026-12-06T19:00:00+01:00',nazwa:'Booking.com czy bezpośrednio?',tytul:'Booking.com czy telefon bezpośrednio do obiektu?',typ:'roznica',kwota:4200,okres:'tydzień',procent:38,podpis:'mniej za ten sam dom na tydzień – rezerwacja bezpośrednio'},
{nr:27,id:'paczki',pa:'2026-12-07T19:00:00+01:00',nazwa:'Paczka: automat, punkt czy kurier?',tytul:'Paczka na święta: Paczkomat, kurier czy Poczta Polska?',typ:'roznica',kwota:17.8,okres:'paczka',podpis:'więcej za kuriera z domu niż za nadanie w automacie'},
{nr:28,id:'promocja-start',pa:'2026-12-08T19:00:00+01:00',nazwa:'Spotify Premium za 0 zł przez 3 miesiące',tytul:'Spotify Premium za 0 zł przez 3 miesiące (81 zł w kieszeni)',typ:'roznica',kwota:80.97,okres:'3 mies.',podpis:'zostaje w kieszeni: Premium za 0 zł przez 3 miesiące',params:{c:'0',m:'3',p:'26,99',t:'0'}},
{nr:29,id:'podzial-abonamentu',pa:'2026-12-09T19:00:00+01:00',nazwa:'Spotify Family: ile płaci każdy?',tytul:'Spotify Family na 6 osób: 7,67 zł zamiast 26,99 zł',typ:'roznica',kwota:231.9,okres:'rok',podpis:'mniej na osobę: Family na 6 osób zamiast Individual'},
{nr:30,id:'led',pa:'2026-12-10T19:00:00+01:00',nazwa:'Żarówka LED czy stara: kiedy się zwraca',tytul:'Żarówka LED czy stara: kiedy się zwraca? (60 dni)',typ:'roznica',kwota:54.93,okres:'rok',podpis:'mniej za prąd z 1 żarówki LED; zwrot po 60 dniach'},
{nr:31,id:'pokoj',pa:'2026-12-11T19:00:00+01:00',nazwa:'Nieużywany pokój: przykręcić kaloryfer?',tytul:'Nieużywany pokój: zakręcić kaloryfer i zamknąć drzwi? (117 zł)',typ:'roznica',kwota:117.48,okres:'sezon',podpis:'mniej: pokój 12 m² przykręcony z 20 do 16°C'},
{nr:32,id:'garaz',pa:'2026-12-12T19:00:00+01:00',nazwa:'Garaż przy domu: grzać czy ocieplić?',tytul:'Garaż przy domu: grzać czy nie? (678 zł)',typ:'roznica',kwota:677.65,okres:'sezon',podpis:'mniej strat do garażu po ociepleniu ściany i drzwi (szacunek)'},
{nr:33,id:'zappsy',pa:'2026-12-13T19:00:00+01:00',nazwa:'Żappsy: ile zł rocznie?',tytul:'Żappka: ile naprawdę dają żappsy?',typ:'koszt',kwota:48.93,okres:'rok',podpis:'w żappsach (7 hot dogów) przy 50 zł tygodniowo w Żabce'},
{nr:34,id:'silownia',pa:'2026-12-14T19:00:00+01:00',nazwa:'Siłownia: gdzie karnet najtańszy?',tytul:'Siłownia: Zdrofit, Xtreme Fitness Gyms, Well Fitness, CityFit – gdzie karnet najtańszy?',typ:'koszt',kwota:1759.35,okres:'rok',podpis:'najtańszy karnet: CityFit z umową na rok, 8 treningów w miesiącu'},
{nr:35,id:'drukarka',pa:'2026-12-15T19:00:00+01:00',nazwa:'Drukarka: tusz, tank czy laser?',tytul:'Drukarka: tusz, z tankiem czy laser? (290 zł)',typ:'koszt',kwota:290.18,okres:'rok',podpis:'za tusz do drukarki za 200 zł przy 50 stronach miesięcznie (tank: 3,20 zł)'},
{nr:36,id:'wigilia',pa:'2026-12-16T19:00:00+01:00',nazwa:'Wigilia: gotować czy zamówić?',tytul:'Wigilia: gotować czy catering? (−304 zł)',typ:'roznica',kwota:303.91,okres:'Wigilia',podpis:'mniej za 7 potraw dla 4 osób ugotowanych w domu niż zestaw z dostawą'},
{nr:37,id:'obnizka',pa:'2026-12-17T19:00:00+01:00',nazwa:'Prezent: teraz czy po świętach?',tytul:'Prezent: kupić teraz czy na wyprzedaży po świętach?'},
{nr:38,id:'wyjazd',pa:'2026-12-18T19:00:00+01:00',nazwa:'Wyjazd zimą: przykręcić piec?',tytul:'Wyjazd na święta: przykręcić piec czy nie? (28 zł)',typ:'roznica',kwota:27.71,okres:'4 dni',podpis:'najwyżej mniej za gaz: dom z 21 na 16°C na 4 dni wyjazdu'},
{nr:39,id:'abonament',pa:'2026-12-19T19:00:00+01:00',nazwa:'Dobra okazja: T-Mobile na kartę',tytul:'T-Mobile na kartę: pierwszy miesiąc za 0 zł (35 zł w kieszeni)',typ:'roznica',kwota:35,okres:'1. miesiąc',podpis:'zostaje w kieszeni: pakiet GO! M przez pierwsze 30 dni za 0 zł'},
{nr:40,id:'karp',pa:'2026-12-20T19:00:00+01:00',nazwa:'Karp: cały czy filet?',tytul:'Karp: cały czy filet? Ile płacisz za kilogram mięsa',typ:'roznica',kwota:30.6,okres:'kg mięsa',podpis:'mniej za kilogram mięsa z całego karpia w promocji niż za filet'},
{nr:41,id:'prad-swieta',pa:'2026-12-21T19:00:00+01:00',nazwa:'Prąd w święta: ile więcej?',tytul:'Prąd w święta: ile więcej na rachunku? (10,69 zł)',typ:'koszt',znak:'+',kwota:10.69,okres:'14 dni świąt',podpis:'więcej za prąd: lampki 8 h dziennie, 6 pieczeń, 10 czajników dla gości'},
{nr:42,id:'sylwester',pa:'2026-12-22T19:00:00+01:00',nazwa:'Sylwester: impreza miejska, klub czy bal?',tytul:'Sylwester poza domem: impreza miejska, klub czy bal? (0 / 186 / 499 zł)',typ:'koszt',kwota:499,okres:'osoba',podpis:'bal w restauracji (środkowa cena z 5 ofert); klub z 3 drinkami 186 zł, impreza miejska 0 zł'},
{nr:43,href:'/oszczednosci/',pa:'2026-12-23T19:00:00+01:00',nazwa:'5 prostych zmian na nowy rok',tytul:'Ile zaoszczędzisz w nowym roku? 5 prostych zmian (952 zł)'},
{nr:44,id:'wigilia',pa:'2026-12-24T19:00:00+01:00',nazwa:'Dodatkowe nakrycie na Wigilię',tytul:'Dodatkowe nakrycie na Wigilię: ile kosztuje? (34 zł)',typ:'koszt',kwota:33.77,okres:'osoba',podpis:'na osobę: 7 potraw ugotowanych w domu (z gotowego zestawu z dostawą 109,75 zł)'},
{nr:45,href:'/okazje/',pa:'2026-12-25T19:00:00+01:00',nazwa:'Dobra okazja: ostatni tydzień',tytul:'Ostatni tydzień: Spotify Premium i T-Mobile na kartę za 0 zł (116 zł)'},
{nr:46,id:'paczki',pa:'2026-12-26T19:00:00+01:00',nazwa:'Zwrot prezentu: ile kosztuje odesłanie?',tytul:'Nietrafiony prezent z internetu: ile kosztuje zwrot? (0–27 zł)',typ:'koszt',kwota:16.49,okres:'zwrot',podpis:'odesłanie małej paczki w Paczkomacie InPost (ORLEN Paczka 13,49 zł, kurier z odbiorem 27,29 zł)'},
{nr:47,id:'pensja-netto',pa:'2026-12-27T19:00:00+01:00',nazwa:'Płaca minimalna 2027: ile na rękę?',tytul:'Płaca minimalna 2027: ile na rękę? (3703,93 zł)',typ:'koszt',kwota:3703.93,okres:'miesiąc',podpis:'na rękę z płacy minimalnej od 1.01.2027 (4950 zł brutto) – o 98,08 zł więcej niż w 2026 r.'},
{nr:48,id:'renta-wdowia',pa:'2026-12-28T19:00:00+01:00',nazwa:'Renta wdowia 2027: ile więcej?',tytul:'Renta wdowia 2027: ile więcej od stycznia? (366 zł)',typ:'koszt',znak:'+',kwota:366.25,okres:'miesiąc',podpis:'więcej od 1.01.2027: 25% zamiast 15% drugiego świadczenia (przykład na średnich emeryturach ZUS)'},
{nr:49,id:'oplata-mocowa',pa:'2026-12-29T19:00:00+01:00',nazwa:'Opłata mocowa 2027: ile płacisz?',tytul:'Opłata mocowa 2027: ile płacisz na rachunku za prąd? (63–355 zł)',typ:'koszt',kwota:354.98,okres:'rok',podpis:'opłata mocowa przy zużyciu ponad 2800 kWh rocznie (próg niżej: 253,58 zł) – stawki 2027 bez zmian'},
{nr:50,id:'ulga-internet',pa:'2026-12-30T19:00:00+01:00',nazwa:'Ulga na internet: ile odzyskasz?',tytul:'Ulga na internet znika: ile jeszcze odzyskasz? (91 zł)',typ:'roznica',kwota:91.2,okres:'rok',podpis:'mniej podatku: 760 zł za internet odliczone w zeznaniu za 2026 r. (podatek 12%)'},
{nr:51,id:'fajerwerki',pa:'2026-12-31T19:00:00+01:00',nazwa:'Fajerwerki: ile kosztuje minuta?',tytul:'Fajerwerki w domu: ile kosztuje minuta pokazu? (250 zł)',typ:'koszt',kwota:249.97,okres:'minuta pokazu',podpis:'minuta pokazu z baterii 100 strzałów za 308,30 zł, która strzela 74 sekundy (4,17 zł za sekundę)'},
{nr:52,id:'abonament-rtv',pa:'2027-01-01T19:00:00+01:00',nazwa:'Dobra okazja: abonament RTV z góry',tytul:'Abonament RTV za cały rok z góry: 10% taniej (41,40 zł w kieszeni)',typ:'roznica',kwota:41.4,okres:'rok',podpis:'zostaje w kieszeni: abonament RTV za cały 2027 r. z góry (372,60 zł zamiast 414 zł), wpłata do 25.01.2027'},
{nr:53,id:'papierosy',pa:'2027-01-02T19:00:00+01:00',nazwa:'Paczka papierosów dziennie: ile rocznie?',tytul:'Paczka papierosów dziennie: ile to kosztuje przez rok? (7530 zł)',typ:'koszt',kwota:7529.95,okres:'rok',podpis:'paczka papierosów dziennie w średniej cenie 20,63 zł (Ministerstwo Finansów, średnia na 2026 r.)'},
{nr:54,id:'frytki',pa:'2027-01-03T19:00:00+01:00',nazwa:'Frytki: mrożone czy domowe?',tytul:'Frytki mrożone czy domowe z ziemniaków: co taniej? (4,48 zł zamiast 10,37 zł)',typ:'roznica',kwota:305.85,okres:'rok',podpis:'porcja frytek (500 g) raz w tygodniu: domowe smażone 4,48 zł zamiast mrożonych z piekarnika 10,37 zł'},
{nr:55,id:'woda',pa:'2027-01-04T19:00:00+01:00',nazwa:'Woda: butelki czy dzbanek z filtrem?',tytul:'Woda z butelek czy z dzbanka z filtrem: co taniej? (1191 zł rocznie)',typ:'roznica',kwota:1190.81,okres:'rok',podpis:'2 osoby po 1,5 l dziennie: dzbanek z filtrem 407,89 zł zamiast wody z butelek 1598,70 zł (kaucja oddana)'},
{nr:56,id:'auto-czy-bilet',pa:'2027-01-05T19:00:00+01:00',nazwa:'Dojazd do pracy: auto czy bilet?',tytul:'Dojazd do pracy: auto czy bilet miesięczny? (3240 zł rocznie)',typ:'roznica',kwota:3239.58,okres:'rok',podpis:'500 km autem w miesiącu po Warszawie z płatnym parkowaniem: 379,97 zł zamiast biletu 110 zł'},
{nr:57,id:'farelka',pa:'2027-01-06T19:00:00+01:00',nazwa:'Farelka czy grzejnik olejowy?',tytul:'Farelka czy grzejnik olejowy: który grzeje taniej? (1,95 zł za godzinę)',typ:'koszt',kwota:177.77,okres:'miesiąc',podpis:'grzejnik 2000 W (farelka albo olejowy) 3 godziny dziennie: 1,95 zł za godzinę',params:{w:'2000',h:'3'}},
{nr:58,id:'sto-km',pa:'2027-01-07T19:00:00+01:00',nazwa:'Zimą auto pali więcej: ile za 100 km?',tytul:'Zimą auto pali więcej: ile kosztuje 100 km? (38 zł zamiast 32 zł)',typ:'koszt',kwota:38.18,okres:'100 km',podpis:'100 km po mieście zimą (6,71 l/100 km zamiast 5,7 l): 38,18 zł zamiast 32,43 zł latem',params:{sp:'6,71'}},
{nr:59,id:'lodowka',pa:'2027-01-08T19:00:00+01:00',nazwa:'Stara lodówka: wymienić czy trzymać?',tytul:'Stara lodówka: wymienić czy trzymać? (zwrot po 17 latach)',typ:'roznica',kwota:183.13,okres:'rok',podpis:'nowa lodówka (162 kWh) zamiast starej (350 kWh): 183,13 zł mniej za prąd rocznie – zakup 3099 zł zwraca się po 16,9 roku'},
{nr:60,id:'kawa',pa:'2027-01-09T19:00:00+01:00',nazwa:'Kawa: kapsułki czy mielona?',tytul:'Kawa z kapsułek czy mielona: ile za filiżankę? (778 zł rocznie)',typ:'roznica',kwota:778.12,okres:'rok',podpis:'2 kawy dziennie: kawa mielona 0,43 zł zamiast kapsułki 1,50 zł za filiżankę'},
{nr:61,id:'ferie',pa:'2027-01-10T19:00:00+01:00',nazwa:'Ferie w górach: ile kosztują?',tytul:'Ferie w górach: ile kosztuje tydzień dla 2+2? (7230 zł)',typ:'koszt',kwota:7230,okres:'ferie',podpis:'6 dni ferii w Zakopanem dla 2 dorosłych i 2 dzieci (8–11 lat): nocleg ze śniadaniem 3780 zł + karnety na 5 dni 3450 zł'},
{nr:62,id:'pralka',pa:'2027-01-11T19:00:00+01:00',nazwa:'Ile kosztuje jedno pranie?',tytul:'Ile kosztuje jedno pranie? Prąd czy woda (1,22 zł)',typ:'koszt',kwota:253.04,okres:'rok',podpis:'4 prania w tygodniu: 1,22 zł za pranie (woda ze ściekami 0,77 zł + prąd 0,45 zł), bez proszku'},
{nr:63,id:'ulga-na-dziecko',pa:'2027-01-12T19:00:00+01:00',nazwa:'Ulga na dziecko: ile wróci?',tytul:'Ulga na dziecko w PIT za 2026: ile wróci? (2224 zł)',typ:'roznica',kwota:2224.08,okres:'rok',podpis:'ulga na dwoje dzieci za 2026 r. przy płacy minimalnej: 2011,80 zł mniej podatku + 212,28 zł zwrotu'},
{nr:64,id:'koc-elektryczny',pa:'2027-01-13T19:00:00+01:00',nazwa:'Koc elektryczny: ile prądu bierze?',tytul:'Koc elektryczny: ile kosztuje 8 godzin grzania? (1,25 zł)',typ:'koszt',kwota:1.25,okres:'noc',podpis:'koc elektryczny 160 W przez 8 godzin (miesiąc nocy: 37,92 zł; farelka 2000 W przez tę samą noc: 15,59 zł)',params:{w:'160',h:'8'}},
{nr:65,id:'kapsulki-czy-proszek',pa:'2027-01-14T19:00:00+01:00',nazwa:'Kapsułki do prania czy proszek?',tytul:'Kapsułki do prania czy proszek: ile za pranie? (91 zł rocznie)',typ:'roznica',kwota:90.99,okres:'rok',podpis:'4 prania w tygodniu: proszek PERSIL 1,06 zł zamiast kapsułek PERSIL 1,50 zł za pranie'},
{nr:66,id:'zwolnienie-lekarskie',pa:'2027-01-15T19:00:00+01:00',nazwa:'Tydzień na L4: ile mniej?',tytul:'Tydzień na L4: ile mniej na rękę? (157 zł)',typ:'koszt',kwota:157.41,okres:'tydzień',podpis:'tyle mniej na rękę za 7 dni zwolnienia lekarskiego przy płacy minimalnej 2027 (4950 zł brutto): 3546,52 zł zamiast 3703,93 zł'},
{nr:67,id:'swieze-czy-mrozone',pa:'2027-01-16T19:00:00+01:00',nazwa:'Brokuł: świeży czy mrożony?',tytul:'Brokuł świeży czy mrożony: co taniej zimą? (21 zł za kilo na talerzu)',typ:'roznica',kwota:2.95,okres:'kg',podpis:'kilogram brokuła na talerzu: świeży 20,67 zł zamiast mrożonego 23,62 zł (po odpadzie i gotowaniu)'},
{nr:68,id:'wspolne-rozliczenie',pa:'2027-01-17T19:00:00+01:00',nazwa:'Wspólne rozliczenie PIT: ile zyskacie?',tytul:'Wspólne rozliczenie PIT: ile zyskacie? (2012 zł)',typ:'roznica',kwota:2011.8,okres:'rok',podpis:'mniej podatku za 2026 r. wspólnie z mężem lub żoną, gdy jedno zarabia płacę minimalną, a drugie nie pracuje'},
{nr:69,id:'bilet-okresowy',pa:'2027-01-18T19:00:00+01:00',nazwa:'Bilet 90-dniowy czy 30-dniowy?',tytul:'Bilet 90-dniowy czy 30-dniowy: ile zostaje? (200 zł rocznie)',typ:'roznica',kwota:200,okres:'rok',podpis:'Warszawa, strefa 1: 4 bilety 90-dniowe (1120 zł) zamiast 12 biletów 30-dniowych (1320 zł)'}
];
// ceny opon za sztukę [zimowe, letnie, całoroczne]: mediana oponeo.pl 15.11.2026 (N058b)
const OPONY_KLASY=[[268,225,252],[358,251,314],[420,338,397]];
// N171: nazwy opakowań z przykładu (odc. #24, Rossmann.pl) – w etykietach pól i w rachunku
const OPAK_NAZ=['Finish 39 szt.','Finish 55 szt.','Finish Plus 35 szt.'];
// N196: kalkulator „Czy promocja 2+1 się opłaca?” – przyciski promocji i ich liczenie (N szt. za M × cena)
// N200: oferty „na start” (kalkulator promocja-start): [id, etykieta przycisku, cena za cały okres promocji, miesięcy, cena potem zł/mies., opis „za co”, kiedy znów, źródło, data odczytu, data końca oferty (opcjonalnie)]
// Tylko oferty faktycznie odczytane z oficjalnych stron (fabryka/raporty/N200…); ceny trafiają też do historii cen (stan/historia_cen, id start.*). Oferta „z reklamy” bez potwierdzenia na stronie – opisana wprost.
const OFERTY_START=[
 ["spotify-nowi","Spotify – nowi (3 mies. za 0 zł)","0","3","26,99","","Tylko dla osób, które nie korzystały jeszcze z Premium. Oferta do 31.12.2026.","https://www.spotify.com/pl/premium/","2026-12-01","2026-12-31"],
 ["spotify-powrot","Spotify – powracający (2 mies. za 13 zł)","13","2","26,99","bez reklam","Dostaniesz ją, jeśli nie masz Premium od ponad 30 dni i nie korzystałeś z takiej oferty w ciągu ostatnich 24 miesięcy.","baner Spotify (zrzut Pawła)","2026-11-29"],
 ["spotify-student","Spotify – student (1 mies. za 0 zł)","0","1","14,49","","Tylko dla studentów zatwierdzonych uczelni; niedostępna dla osób, które korzystały już z Premium.","https://www.spotify.com/pl/premium/","2026-12-01"],
 ["apple-music","Apple Music – nowi (1 mies. za 0 zł)","0","1","26,99","","Tylko dla nowych subskrybentów. Odnawia się sama, dopóki nie anulujesz.","https://www.apple.com/pl/apple-music/","2026-12-01"],
 ["empik-go-flex","Empik Go Flex – 4 mies. po 14,99 zł","59,96","4","24,99","","Tylko dla nowych klientów Empik Go.","https://www.empik.com/go","2026-11-29"],
 ["bookbeat","BookBeat – 14 dni za 0 zł","0","0,47","22,99","","Z darmowego okresu próbnego skorzystasz tylko raz. Obowiązuje też, gdy przez ostatnie 6 miesięcy nie miałeś aktywnej subskrypcji.","https://www.bookbeat.com/pl","2026-12-01"],
 ["hbo-max","HBO Max – 12 mies. po 14,99 zł","179,88","12","29,99","","Tylko dla nowych subskrybentów, tylko na hbomax.com. Oferta do 30.11.2026 (Black Friday). Kończy się po anulowaniu, zmianie pakietu lub pauzie.","https://www.hbomax.com/pl/pl","2026-11-29","2026-11-30"],
 ["prime","Amazon Prime – 30 dni za 0 zł","0","1","15,50","","Strona nie podaje, komu przysługuje okres próbny – sprawdź w Amazon przed zapisem.","https://www.amazon.pl/prime","2026-11-29"],
 ["player","Player – 3 mies. w cenie 2","30","3","15","","Black Week. Strona oferty nie podaje, komu przysługuje ani do kiedy trwa – sprawdź na player.pl.","https://promocja.player.pl/black-week-3-miesiace-w-cenie-2-promocja","2026-11-29"]];
// Data końca oferty (10. element, włącznie): po tej dacie oferta sama znika z przycisków i z „Kiedy znów” (strona przebudowuje się codziennie, a przeglądarka liczy datę przy otwarciu).
const dzisPL=()=>new Intl.DateTimeFormat('sv-SE',{timeZone:'Europe/Warsaw'}).format(new Date());   // RRRR-MM-DD, czas polski
const ofertaAktualna=o=>!o[9]||o[9]>=dzisPL();
const PROMO_PRE=OFERTY_START.filter(ofertaAktualna).map(o=>[o[1],{c:o[2],m:o[3],p:o[4]}]);
const promoOferta=v=>OFERTY_START.filter(ofertaAktualna).find(o=>num(o[2])===v.c&&num(o[3])===v.m&&num(o[4])===v.p)||null;
const zk=x=>(Math.abs(x-Math.round(x))<.005?String(Math.round(x)):f2(x))+' zł';   // 13 zł, 26,99 zł
const miesPL=n=>{if(n<1)return Math.round(n*30)+' dni';if(n!==Math.round(n))return f1(n)+' miesiąca';const i=Math.round(n);return i===1?'1 miesiąc':(i%10>=2&&i%10<=4&&(i%100<12||i%100>14))?i+' miesiące':i+' miesięcy'};
const CJ_PROMO=[['2+1 (3 za 2)','1'],['1+1','4'],['druga sztuka −50%','3']];   // 2+1 i 3 za 2 to ta sama promocja (N196)
const CJ_PR={1:{nm:'2+1 (3 za 2)',N:3,M:2},2:{nm:'3 za 2',N:3,M:2},3:{nm:'druga −50%',N:2,M:1.5},4:{nm:'1+1',N:2,M:1}};
// N196: pola jednego opakowania w zwiniętym „Porównaj dwa różne opakowania” (widoczne po zaznaczeniu po)
const CJ_PROD=(L,A,nm,c,q)=>[{id:'n'+L,l:A+': nazwa',v:nm,txt:true,gdy:'po'},{id:'c'+L,l:A+': cena',v:c,u:'zł',gdy:'po'},{id:'q'+L,l:A+': ilość w opakowaniu',v:q,u:'',gdy:'po'},{id:'j'+L,l:A+': jednostka z opakowania',v:'7',opt:CJ_UNIT,gdy:'po'}];
const CJ_JED={1:['g','kilogram',1000,'m'],2:['kg','kilogram',1,'m'],3:['ml','litr',1000,'v'],4:['l','litr',1,'v'],5:['szt.','sztukę',1,'5'],6:['prań','pranie',1,'6'],7:['tabletek','tabletkę',1,'7'],8:['porcji','porcję',1,'8']};
const CJ_UNIT=[['g','1'],['kg','2'],['ml','3'],['l','4'],['szt.','5'],['prania','6'],['tabletki','7'],['porcje','8']];
// N230: PIT za 2026 r. dla pensji z umowy o pracę (ustawa o PIT, Dz.U. 2026 poz. 592): koszty 250 zł/mies. (art. 22 ust. 2 pkt 1), składki na ZUS 13,71% (art. 26 ust. 1 pkt 2),
// skala z art. 27 ust. 1 (12% − 3600 zł do 120 000 zł, 10 800 zł + 32% nadwyżki), składka zdrowotna 9% (limit zwrotu ulgi na dzieci, art. 27f ust. 9). Kalkulatory: ulga-na-dziecko, wspolne-rozliczenie.
const PIT_SKALA=x=>Math.round((x<=120000?Math.max(0,x*.12-3600):10800+(x-120000)*.32)*100)/100;
const PIT26=b=>{const r2=x=>Math.round(x*100+1e-9)/100,sm=r2(r2(b*.0976)+r2(b*.015)+r2(b*.0245)),P=r2(b*12),sp=r2(sm*12),zd=r2(r2((b-sm)*.09)*12),doch=r2(P-Math.min(3000,P)),dl=r2(Math.max(0,doch-sp)),pb=Math.round(dl);
 return{P,sp,zd,doch,dl,pb,pod:PIT_SKALA(pb)}};
// N250: wspólny wzór „moc × czas × cena prądu” – Dowolne urządzenie i strony konkretnych urządzeń (klaster „kalkulator zużycia prądu”); nazwy 3 wierszy rachunku
const MOC_F=(g,d,m)=>v=>{const ph=v.w/1000*v.p,y=ph*v.h*v.dn;return{l:[[g,zl(ph)],[d,zl(ph*v.h)],[m,zl(y/12)]],sk:'ROCZNIE',sv:y}};
const KALK=[
{id:'czuwanie',rel:['urzadzenie','led','g12'],krot:'Tryb czuwania',st:"Ile prądu zjada tryb czuwania – koszt w zł",faq:[["Jaki jest limit mocy w trybie czuwania?","Unijne przepisy o ekoprojekcie ograniczają tryb czuwania do 0,5 W. Starszy sprzęt może pobierać więcej, a roczny koszt liczymy wzorem: moc [W] × 8 760 h ÷ 1000 × cena kWh."]],t:'Tryb czuwania: ile kosztuje „czerwona dioda”',k:'czuwanie standby telewizor tv dekoder konsola dioda',
 i:'Ile kosztuje urządzenie, które tylko czeka na włączenie? Nowy sprzęt bierze najwyżej 0,5 W – tak mówi przepis UE.',
 in:[{id:'w',l:'Moc w czuwaniu (nowy telewizor: 0,5 W)',v:'0,5',u:'W'},PRAD,{id:'n',l:'Ile takich urządzeń',v:'1',u:''}],
 pre:[['TV nowy · 0,5 W',{w:'0,5'}],['szybki start / sieć · 2 W',{w:'2'}],['starszy sprzęt · 10 W',{w:'10'}]],
 f:v=>{const e=v.w*8760/1000*v.n,y=e*v.p;return{l:[['Godzin w roku','8 760 h'],['Zużycie w roku',kwh(e)],['Przez 10 lat',zl(y*10)]],sk:'ROCZNIE',sv:y}},
 w:'moc [W] × 8 760 h ÷ 1000 × cena kWh',s:'Limit 0,5 W: unijne przepisy o ekoprojekcie dla trybu czuwania.'},
{id:'czajnik',rel:['urzadzenie','kawa','woda'],krot:'Czajnik',st:"Ile kosztuje gotowanie wody w czajniku",faq:[["Dlaczego liczymy sprawność czajnika?","Część ciepła nie trafia do wody, więc wzór dzieli energię przez sprawność: litry × 4,186 × (100 − temp.) ÷ 3600 ÷ sprawność × cena kWh. Sprawność w polu to przykład."]],t:'Czajnik: ile kosztuje jedno gotowanie wody',k:'czajnik woda herbata kawa gotowanie kuchnia',
 i:'Ile prądu idzie na zagotowanie wody? Liczymy ciepło potrzebne do ogrzania wody i straty czajnika.',
 in:[{id:'l',l:'Ile wody gotujesz na raz',v:'1',u:'l'},{id:'t0',l:'Temperatura wody z kranu',v:'15',u:'°C'},{id:'e',l:'Sprawność czajnika (ile ciepła trafia do wody)',v:'90',u:'%'},PRAD,{id:'d',l:'Ile gotowań dziennie',v:'4',u:''}],
 pre:[['szklanka · 0,25 l',{l:'0,25'}],['kubek · 0,4 l',{l:'0,4'}],['pełny · 1,7 l',{l:'1,7'}]],
 f:v=>{const e=v.l*4.186*(100-v.t0)/3600/(v.e/100),one=e*v.p,y=one*v.d*365;return{l:[['Energia na raz',kwh(e)],['Jedno gotowanie',zl(one)],['Miesięcznie',zl(y/12)]],sk:'ROCZNIE',sv:y}},
 w:'litry × 4,186 × (100 − temp.) ÷ 3600 ÷ sprawność × cena kWh',s:'Ciepło właściwe wody 4,186 kJ/(kg·°C). Sprawność czajnika to przykład.'},
{id:'urzadzenie',rel:['farelka','koc-elektryczny','czajnik'],hub:['farelka','koc-elektryczny','czajnik','pralka','suszarka','lodowka','czuwanie','telefon','airfryer','led','lampki','prad-swieta','g12','oplata-mocowa'],h1:"Ile kosztuje prąd dla Twojego urządzenia?",krot:'Kalkulator zużycia prądu',st:"Kalkulator zużycia prądu – koszt urządzenia",t:'Dowolne urządzenie: koszt godziny i roku pracy',k:'suszarka farelka grzejnik klimatyzacja komputer konsola pc gry odkurzacz żelazko piekarnik moc',
 i:'Wpisz moc urządzenia z tabliczki i czas pracy. Tabliczka podaje maksimum, więc wynik to górna granica.',
 in:[{id:'w',l:'Moc urządzenia (czajnik Philips HD9350/90)',v:'2200',u:'W'},{id:'h',l:'Ile godzin dziennie (kwadrans = 0,25)',v:'0,25',u:''},PRAD,{id:'dn',l:'Ile dni w roku',v:'365',u:''}],
 pre:[['suszarka do włosów · 2000 W',{w:'2000',h:'0,25'}],['farelka · 2000 W',{w:'2000',h:'3'}],['komputer do gier · 400 W',{w:'400',h:'3'}],['koc elektryczny · 160 W',{w:'160',h:'8'}]],
 f:MOC_F('Godzina pracy','Dziennie','Miesięcznie'),
 w:'moc [W] ÷ 1000 × godziny × dni × cena kWh',s:'Moc w przykładzie: czajnik Philips HD9350/90, 2200 W (karta produktu w MediaMarkt, sprawdzone 27.11.2026); moce w przyciskach to przykłady typowych urządzeń – sprawdź swoją tabliczkę. Cena prądu: Tauron G11 z dystrybucją (selectra.pl), aktualizowana co tydzień. To nie jest porada.'},
{id:'farelka',nowe:true,rel:['koc-elektryczny','urzadzenie','pokoj'],krot:'Farelka i grzejnik olejowy',t:'Farelka i grzejnik olejowy: koszt godziny grzania',
 k:'farelka termowentylator grzejnik olejowy olejak grzejnik elektryczny dmuchawa ciepła 2000 W 2 kW ile prądu bierze farelka ogrzewanie prądem koszt grzania prądem',
 faq:[["Czy grzejnik olejowy zużywa mniej prądu niż farelka?","Nie. Przy tej samej mocy oba zużywają tyle samo: 2000 W to 2 kWh na każdą godzinę pracy na pełnej mocy – każdy grzejnik elektryczny zamienia prąd w ciepło w 100%. Grzejnik olejowy po wyłączeniu dłużej oddaje ciepło, farelka szybciej nagrzewa powietrze – to różnica w odczuciu, nie w rachunku."],["Od czego zależy, ile prądu weźmie farelka?","Od mocy z tabliczki (najczęściej 2000 W, w sklepie 1500–2200 W) i od czasu pracy. Z termostatem grzałka wyłącza się po nagrzaniu pokoju, więc realnie bierze mniej niż pełną moc przez cały czas – wynik kalkulatora to górna granica. 3 godziny dziennie to założenie z filmu #57."],["Ile kosztują farelka i grzejnik olejowy?","W MediaMarkt.pl (odczyt 1.12.2026): termowentylatory 1500–2200 W od 49,99 zł do 499,99 zł, grzejniki olejowe 1500–2500 W od 209 zł do 799 zł. W przykładzie: Termowentylator RAVANSON FH-2000RW za 49,99 zł i Grzejnik olejowy RAVANSON OH-09 2000 W za 219,99 zł."],["Co grzeje taniej niż farelka?","Klimatyzator z funkcją grzania (pompa ciepła) daje kilka razy więcej ciepła z 1 kWh prądu, ale kosztuje więcej na start – zakup i montaż w tej samej wyszukiwarce MediaMarkt.pl od ok. 1449 zł (1.12.2026). Przy krótkim, doraźnym grzaniu farelka albo grzejnik olejowy wystarczą."]],
 i:'Wpisz moc z tabliczki (zwykle 2000 W) i ile godzin dziennie grzejesz. Farelka i grzejnik olejowy o tej samej mocy kosztują tyle samo.',
 in:[{id:'w',l:'Moc grzejnika (Termowentylator RAVANSON FH-2000RW)',v:'2000',u:'W'},{id:'h',l:'Ile godzin dziennie grzejesz',v:'3',u:''},PRAD,{id:'dn',l:'Ile dni w roku',v:'365',u:''}],
 pre:[['grzejnik olejowy RAVANSON OH-09 · 2000 W',{w:'2000',h:'3'}],['farelka 1 godzina dziennie',{w:'2000',h:'1'}],['farelka 8 godzin dziennie',{w:'2000',h:'8'}]],
 f:MOC_F('Godzina grzania','Dziennie','Miesięcznie'),
 w:'moc [W] ÷ 1000 × godziny × dni × cena kWh (miesiąc = rok ÷ 12)',s:'Przykład z odc. #57 (MediaMarkt.pl, odczyt 1.12.2026): Termowentylator RAVANSON FH-2000RW – maks. wydajność ogrzewania 2 kW, 49,99 zł; Grzejnik olejowy RAVANSON OH-09 2000 W – 219,99 zł. Liczymy pełną moc przez cały czas pracy – z termostatem wyjdzie mniej. Cena prądu: Tauron G11 z dystrybucją (selectra.pl), aktualizowana co tydzień. To nie jest porada.'},
{id:'koc-elektryczny',nowe:true,rel:['farelka','stopien','urzadzenie'],krot:'Koc elektryczny',t:'Koc elektryczny: koszt prądu',
 k:'koc elektryczny koc grzewczy podgrzewany koc koc z grzaniem poduszka elektryczna mata grzewcza ile prądu bierze koc elektryczny',
 faq:[["Ile prądu zużywa koc elektryczny przez noc?","Koc CONCEPT DV7420 ma moc maksymalną 160 W: 8 godzin na pełnej mocy to 1,28 kWh. Na niższym ustawieniu i z wyłącznikiem czasowym bierze mniej – wynik kalkulatora to górna granica."],["Czy koc elektryczny jest tańszy od farelki?","Tak, kilkanaście razy: przez tę samą noc (8 godzin) koc 160 W zużywa 1,28 kWh, a farelka 2000 W – 16 kWh, czyli 12,5 razy więcej. Koc grzeje osobę, nie pokój – nie zastąpi ogrzewania domu."],["Od czego zależy koszt koca elektrycznego?","Od mocy (na tabliczce albo w instrukcji – koce mają zwykle kilkadziesiąt do ok. 160 W), od ustawienia grzania i od tego, ile godzin jest włączony. Korzystaj zgodnie z instrukcją producenta."],["Ile kosztuje koc elektryczny?","W przykładzie z odc. #64: Koc elektryczny CONCEPT DV7420 – 189 zł (MediaMarkt.pl, odczyt 1.12.2026)."]],
 i:'Wpisz moc koca (na metce albo w instrukcji) i ile godzin jest włączony. Liczymy pełną moc – na niższym ustawieniu wyjdzie mniej.',
 in:[{id:'w',l:'Moc koca (CONCEPT DV7420)',v:'160',u:'W'},{id:'h',l:'Ile godzin na noc',v:'8',u:''},PRAD,{id:'dn',l:'Ile nocy w roku',v:'365',u:''}],
 pre:[['4 godziny (włączony przed snem)',{w:'160',h:'4'}],['cała noc · 8 godzin',{w:'160',h:'8'}],['koc 100 W · 8 godzin',{w:'100',h:'8'}]],
 f:MOC_F('Godzina pracy','Jedna noc','Miesiąc nocy'),
 w:'moc [W] ÷ 1000 × godziny × noce × cena kWh (miesiąc = rok ÷ 12)',s:'Przykład z odc. #64 (MediaMarkt.pl, odczyt 1.12.2026): Koc elektryczny CONCEPT DV7420 – moc maksymalna 160 W, 189 zł. Liczymy moc maksymalną przez cały czas – na niższym ustawieniu i z wyłącznikiem czasowym koc bierze mniej. Cena prądu: Tauron G11 z dystrybucją (selectra.pl), aktualizowana co tydzień. To nie jest porada.'},
{id:'pralka',rel:['kapsulki-czy-proszek','suszarka','g12'],krot:'Pralka',st:"Koszt jednego prania – prąd i woda w zł",t:'Pralka: ile kosztuje jedno pranie',k:'pralka pranie woda prąd łazienka',
 i:'Ile kosztuje jedno pranie: prąd plus woda? Zużycie znajdziesz na etykiecie pralki.',
 in:[{id:'tyg',l:'Ile prań w tygodniu',v:'4',u:''},{id:'e',l:'Prąd na jedno pranie – z etykiety pralki (Bosch WAN2823APL)',v:'0,46',u:'kWh'},{id:'wl',l:'Woda na jedno pranie – z etykiety pralki (Bosch WAN2823APL)',v:'47',u:'l'},PRAD,{id:'wm',l:'Cena wody ze ściekami (wodociągi w Warszawie, MPWiK)',v:'16,35',u:'zł/m³'}],
 f:v=>{const pr=v.e*v.p,wo=v.wl/1000*v.wm,one=pr+wo,y=one*v.tyg*52;return{l:[['Prąd na pranie',zl(pr)],['Woda na pranie',zl(wo)],['Jedno pranie',zl(one)]],sk:'ROCZNIE',sv:y}},
 w:'kWh × cena prądu + litry ÷ 1000 × cena m³, razy prania w roku',s:'Pralka w przykładzie: Bosch WAN2823APL, 8 kg, klasa A – 46 kWh na 100 cykli i 47 l na cykl w programie Eco 40-60 (karta produktu wg sklepów MediaMarkt i Morele, 27.11.2026). Woda ze ściekami: MPWiK Warszawa, taryfa od 11.07.2026 – woda 6,48 zł/m³ + ścieki 9,87 zł/m³ brutto = 16,35 zł/m³ (mpwik.com.pl); w innych gminach inaczej. Cena prądu: Tauron G11 z dystrybucją (selectra.pl). To nie jest porada.'},
{id:'suszarka',rel:['pralka','g12','urzadzenie'],krot:'Suszarka do ubrań',tk:'Suszarka do ubrań z pompą ciepła',st:"Suszarka do ubrań: koszt prądu i zwrot",faq:[["Czy suszenie na kaloryferze jest za darmo?","Nie: odparowanie 1 l wody zabiera ok. 0,68 kWh ciepła z domu. Koszt tego ciepła zależy od źródła: gaz ok. 0,33 zł/kWh, pompa ciepła ok. 0,97÷3, grzejnik elektryczny ok. 0,97 zł/kWh (Tauron G11)."]],sl:"^(Suszarka: prąd na rok|Kaloryfer zimą: ciepło na sezon|Sznurek latem)",nr:20,t:'Suszarka do ubrań z pompą ciepła: czy się zwróci',k:'suszarka do ubrań pompa ciepła pranie suszenie prąd kaloryfer sznurek bęben kwh',
 i:'Ile kosztuje prąd do suszarki? Dla porównania: pranie na kaloryferze zimą i na sznurku latem.',
 in:[{id:'c',l:'Cena suszarki (Electrolux 600 GentleCare, 8 kg)',v:'2000',u:'zł'},{id:'e',l:'Prąd na 1 suszenie – z etykiety',v:'1,28',u:'kWh',h:'Na etykiecie jest zużycie na 100 suszeń, np. 128 kWh – wpisz 1,28.'},PRAD,{id:'tyg',l:'Ile prań w tygodniu',v:'4',u:''},{id:'n',l:'Ile lat posłuży suszarka',v:'10',u:''},{id:'wl',l:'Kaloryfer: woda w praniu po wirowaniu',v:'4',u:'l'},{id:'q',l:'Kaloryfer: koszt 1 kWh ciepła w domu',v:'0,33',u:'zł/kWh'},{id:'ms',l:'Kaloryfer: miesiące sezonu grzewczego',v:'6',u:''}],
 f:v=>{const one=v.e*v.p,rok=one*v.tyg*52,raz=v.c+rok*v.n,kal=v.wl*0.68*v.q,kr=kal*v.tyg*52*v.ms/12,d=Math.round((kal-one)*100)/100;
  return{l:[['Suszarka: 1 suszenie',zl(one)],['Suszarka: prąd na rok',zl(rok)],['Suszarka: razem z zakupem przez '+f1(v.n)+' lat',zl(raz)],['Kaloryfer zimą: 1 pranie',zl(kal)],['Kaloryfer zimą: ciepło na sezon',zl(kr)],['Sznurek latem, balkon','0,00 zł'],['Różnica na 1 pranie: kaloryfer zamiast suszarki',(d<0?'−':d>0?'+':'')+zl(Math.abs(d))]],sk:'PRĄD SUSZARKI ROCZNIE',sv:rok,pod:'Suszarka nigdy się nie zwraca w złotówkach – kupujesz wygodę i miejsce.'}},
 w:'kWh × cena prądu × prania × 52 tygodnie; kaloryfer: litry × 0,68 kWh × koszt ciepła',s:'Odparowanie 1 l wody zabiera ok. 0,68 kWh ciepła. Wilgotność po wirowaniu zależy od obrotów pralki (ok. 45–55%). Suszysz w domu – wietrz. Koszt ciepła: gaz ok. 0,31÷0,95 = 0,33 zł/kWh, pompa ciepła ok. 0,97÷3, grzejnik elektryczny ok. 0,97 zł/kWh (Tauron G11).'},
{id:'g12',rel:['oplata-mocowa','urzadzenie','pralka'],h1:"Taryfa nocna G12: czy Ci się opłaca?",krot:'G11 czy G12',tk:'G11 czy G12: taryfa nocna',st:"G11 czy G12: czy taryfa nocna się opłaca",faq:[["Od jakiego udziału tanich godzin G12 się opłaca?","Próg liczymy wzorem (droższa − G11) ÷ (droższa − tańsza); kalkulator pokazuje go dla wpisanych stawek. Tańsze godziny zależą od operatora (np. Tauron: 22–6 i 13–15)."]],op:"^Próg",sl:"^Koszt w G1",nr:21,t:'G11 czy G12: kiedy taryfa nocna się opłaca',k:'g11 g12 taryfa nocna prąd tauron dystrybucja strefa tańsze godziny kwh rachunek',
 i:'Taryfa G12 to tańszy prąd w nocy i po południu, a droższy w pozostałych godzinach. Sprawdź, czy Ci się opłaca.',
 in:[{id:'k',l:'Ile prądu zużywasz przez rok (z faktury)',v:'2000',u:'kWh'},{id:'pr',l:'Ile z tego w tańszych godzinach (noc i popołudnie)',v:'40',u:'%'},{id:'g',l:'G11 (jedna cena całą dobę) – z opłatą za dystrybucję',v:'0,9741',u:'zł/kWh'},{id:'gt',l:'G12, tańsze godziny (noc i popołudnie) – z opłatą za dystrybucję',v:'0,6362',u:'zł/kWh'},{id:'gd',l:'G12, droższe godziny – z opłatą za dystrybucję',v:'1,0769',u:'zł/kWh'}],
 f:v=>{if(!(v.k>0)||v.pr<0||v.pr>100||!(v.g>0)||!(v.gt>0)||!(v.gd>0))return{l:[],sk:'SPRAWDŹ DANE',sv:0,svt:'–',kol:'red',podKol:'red',pod:'Wpisz zużycie, ceny większe od zera i udział prądu w tańszych godzinach od 0 do 100%.'};
  const p=v.pr/100,g11=v.k*v.g,g12=v.k*(p*v.gt+(1-p)*v.gd),d=Math.round((g12-g11)*100)/100,pr=v.gd>v.g&&v.gd>v.gt?(v.gd-v.g)/(v.gd-v.gt)*100:null;
  return{l:[['Koszt w G11',zl(g11)],['Koszt w G12',zl(g12)],['G12 opłaca się od',pr==null?'–':f1(pr)+' %']],sk:'RÓŻNICA G12 ZAMIAST G11, ROCZNIE',sv:d,svt:(d<0?'−':d>0?'+':'')+zl(Math.abs(d)),kol:d<0?'green':d>0?'red':undefined,pod:d<0?'Z G12 płacisz mniej, bo '+f1(v.pr)+' % prądu zużywasz w tańszych godzinach. Opłaca się od '+(pr==null?'brak':f1(pr)+' % prądu w tańszych godzinach')+'.':d>0?'Z G12 płacisz więcej: zużywasz za mało prądu w tańszych godzinach.':'Koszt taki sam w obu taryfach.'}},
 w:'G11: kWh × cena; G12: kWh × (udział × cena tańsza + (1 − udział) × cena droższa); próg = (droższa − G11) ÷ (droższa − tańsza)',s:'Przykład Taurona. Tańsze godziny zależą od operatora (np. Tauron: 22–6 i 13–15). Opłaty stałe w G11 i G12 u Taurona są takie same – u innych sprawdź na fakturze. Ceny w polach domyślnych (stan na 25.11.2026): G11 0,9741 zł/kWh, G12 tańsze godziny 0,6362 zł/kWh, droższe 1,0769 zł/kWh (Tauron 2026, brutto z dystrybucją, selectra.pl). To nie jest porada.'},
{id:'led',rel:['lampki','czuwanie','urzadzenie'],h1:"Żarówka LED zamiast zwykłej: ile oszczędzisz?",krot:'Żarówka LED',st:"Żarówka LED a zwykła – ile oszczędzisz",op:"^Zwrot",sl:"^(Stara żarówka|LED) rocznie",t:'Żarówka zwykła czy LED: ile oszczędzasz',k:'żarówka led oświetlenie lampa światło',
 i:'Porównanie dwóch żarówek, które świecą tak samo jasno. Zobaczysz, ile oszczędzasz i kiedy LED się zwraca.',
 in:[{id:'a',l:'Moc starej żarówki (tradycyjna 60 W)',v:'60',u:'W'},{id:'b',l:'Moc LED (Osram Value Classic A60 – świeci jak 60 W)',v:'8,5',u:'W'},{id:'h',l:'Godzin świecenia dziennie',v:'3',u:''},PRAD,{id:'c',l:'Cena LED (Osram Value Classic A60)',v:'8,99',u:'zł'}],
 f:v=>{const s=(v.a-v.b)/1000*v.h*365*v.p;return{l:[['Stara żarówka rocznie',zl(v.a/1000*v.h*365*v.p)],['LED rocznie',zl(v.b/1000*v.h*365*v.p)],['Zwrot zakupu LED',s>0?yrs(v.c/s*12):'brak']],sk:'OSZCZĘDNOŚĆ/ROK',sv:s}},
 w:'(moc stara − moc LED) ÷ 1000 × godziny × 365 × cena kWh',s:'LED w przykładzie: Osram Value Classic A60 8,5 W, 806 lm, E27, odpowiednik 60 W – 8,99 zł w MediaMarkt (wg wyszukiwarki, 27.11.2026; cena na stronie ładowana skryptem, nie odczytana automatem). Tradycyjna żarówka 60 W daje podobne ok. 806 lm (odpowiednik z opakowania). 3 h dziennie – założenie. Cena prądu: Tauron G11 z dystrybucją (selectra.pl). To nie jest porada.'},
{id:'lodowka',rel:['urzadzenie','czuwanie','oplata-mocowa'],krot:'Lodówka',st:"Stara czy nowa lodówka – kiedy się zwraca",op:"^Zwrot",sl:"^(Stara|Nowa) rocznie",t:'Lodówka stara czy nowa: kiedy wymiana się zwraca',k:'lodówka chłodziarka zamrażarka wymiana agd etykieta',
 i:'Zużycie prądu lodówki jest na jej etykiecie (kWh na rok). Starą lodówkę możesz zmierzyć miernikiem prądu.',
 in:[{id:'a',l:'Stara lodówka: prąd na rok (sprzed ok. 10–15 lat)',v:'350',u:'kWh/rok'},{id:'b',l:'Nowa lodówka: prąd na rok – z etykiety (Bosch KGN392LCF)',v:'162',u:'kWh/rok'},PRAD,{id:'c',l:'Cena nowej lodówki (Bosch KGN392LCF)',v:'3099',u:'zł'}],
 f:v=>{const s=(v.a-v.b)*v.p;return{l:[['Stara rocznie',zl(v.a*v.p)],['Nowa rocznie',zl(v.b*v.p)],['Zwrot zakupu',s>0?yrs(v.c/s*12):'brak']],sk:'OSZCZĘDNOŚĆ/ROK',sv:s}},
 w:'(kWh stara − kWh nowa) × cena kWh; zwrot = cena ÷ oszczędność',s:'Nowa: Bosch KGN392LCF – 162 kWh/rok (bosch-home.pl, karta produktu), cena ok. 3099 zł (okazje.info.pl, oferta Ole Ole!, odczyt 27.11.2026; cena się zmienia). Stara: 350 kWh/rok – środek przedziału 300–400 kWh, który producent Haier podaje dla starszych urządzeń; sprawdź tabliczkę albo zmierz zużycie. Cena prądu: Tauron G11 z dystrybucją (selectra.pl). To nie jest porada.'},
{id:'telefon',rel:['urzadzenie','czuwanie','abonament'],h1:"Ile kosztuje ładowanie telefonu przez rok?",krot:'Ładowanie telefonu',st:"Ile kosztuje ładowanie telefonu rocznie",faq:[["Jak policzyć koszt ładowania telefonu?","Wzór: mAh × V ÷ 1 000 000 ÷ (1 − straty) × ładowania × 365 × cena kWh. Straty ładowania w polu to przykład."]],t:'Ładowanie telefonu: ile kosztuje przez rok',k:'telefon smartfon ładowarka ładowanie bateria',
 i:'Ile kosztuje prąd na ładowanie telefonu przez cały rok?',
 in:[{id:'mah',l:'Pojemność baterii – z pudełka albo z ustawień telefonu',v:'5000',u:'mAh'},{id:'v',l:'Napięcie baterii',v:'3,85',u:'V'},{id:'s',l:'Straty ładowania',v:'20',u:'%'},PRAD,{id:'d',l:'Ile pełnych ładowań dziennie',v:'1',u:''}],
 f:v=>{const e=v.mah*v.v/1e6/(1-v.s/100),y=e*v.d*365*v.p;return{l:[['Energia na ładowanie',f2(e*1000)+' Wh'],['Jedno ładowanie',zl(e*v.p)],['Przez 10 lat',zl(y*10)]],sk:'ROCZNIE',sv:y}},
 w:'mAh × V ÷ 1 000 000 ÷ (1 − straty) × ładowania × 365 × cena kWh',s:'Straty ładowania to przykład.'},
{id:'ogrzewanie',rel:['stopien','pokoj','garaz'],h1:"Czym najtaniej ogrzać dom?",krot:'Ogrzewanie domu',st:"Najtańsze ogrzewanie domu – porównanie w zł",faq:[["Jak liczymy koszt ogrzewania drewnem?","Drewno: kWh ciepła × cena za mp ÷ (2000 kWh z 1 mp × sprawność 70%). 1 mp suchego drewna liściastego to ok. 2000 kWh, sprawność pieca lub kominka z płaszczem 70%."]],sl:" rocznie$",nr:7,t:'Ogrzewanie domu: co najtańsze',k:'ogrzewanie dom gaz pompa ciepła pellet ekogroszek węgiel kocioł opał drewno kominek drzewo',
 i:'Ile rocznie kosztuje to samo ciepło z różnych źródeł? Wpisz, ile ciepła potrzebuje dom, i ceny u siebie.',
 in:[{id:'q',l:'Ile ciepła potrzebuje dom przez rok',v:'15000',u:'kWh',h:'Nie wiesz? Zostaw 15 000 kWh – to przykład z filmu #7.'},{id:'ek',l:'Ekogroszek – cena za tonę',v:'1500',u:'zł/t'},{id:'pe',l:'Pellet – cena za tonę',v:'2200',u:'zł/t'},{id:'dr',l:'Drewno sezonowane – cena za metr przestrzenny',v:'500',u:'zł/mp',opc:true},{id:'g',l:'Cena gazu za 1 kWh – z opłatą za dystrybucję',v:'0,31',u:'zł/kWh'},{id:'pr',l:'Cena prądu za 1 kWh – z opłatą za dystrybucję',v:'1,26',u:'zł/kWh'},{id:'sc',l:'Wydajność pompy ciepła (SCOP: ile ciepła z 1 kWh prądu)',v:'3',u:''}],
 f:v=>{const ek=v.q*v.ek/(7200*0.8),ga=v.q*v.g/0.95,po=v.sc>0?v.q*v.pr/v.sc:Infinity,pe=v.q*v.pe/(5000*0.9),dr=v.dr>0?v.q*v.dr/(2000*0.7):Infinity;
  const all=[ek,ga,po,pe,dr].filter(Number.isFinite),m=all.length?Math.min(...all):0,z=x=>Number.isFinite(x)?zl(x):'brak';
  return{l:[['Ekogroszek rocznie',z(ek)],['Gaz rocznie',z(ga)],['Pompa ciepła rocznie',z(po)],['Pellet rocznie',z(pe)],['Drewno rocznie',z(dr)]],sk:'NAJTANIEJ/ROK',sv:m}},
 w:'cena paliwa ÷ (kWh w paliwie × sprawność) × kWh ciepła; drewno: kWh ciepła × cena za mp ÷ (2000 kWh z 1 mp × sprawność 70%)',s:'Ceny przykładowe: listopad 2026 (kb.pl, taryfa ORLEN + PSG, średnia G11). Drewno 500 zł/mp – środek przedziału 450–800 zł/mp za sezonowane liściaste ze składu (kb.pl, Murator, listopad 2026); w nadleśnictwie ok. 160–270 zł/m³, ale mokre. 1 mp suchego drewna liściastego ≈ 2000 kWh, sprawność pieca/kominka z płaszczem 70%. Wpisz aktualne ceny ze swojej okolicy. Bez kosztów instalacji.',uw:'Drewno dodane po filmie, na prośbę widzów.'},
{id:'lampki',rel:['prad-swieta','choinka','fajerwerki'],krot:'Lampki świąteczne',st:"Ile prądu biorą lampki choinkowe – koszt",faq:[["Skąd bierze się moc lampek w kalkulatorze?","Moc wg opisów produktów: LED 100 diod 6 W (MediaMarkt), kurtyna 500 LED 21,7 W i 16 żarówek × 3 W (Murator Dom). Zużycie zależy od konkretnych lampek."]],nr:10,t:'Lampki świąteczne: ile kosztuje ich świecenie',k:'lampki choinkowe świąteczne led kurtyna żarówki choinka boże narodzenie prąd święta sezon girlanda',
 i:'Ile kosztuje świecenie lampek przez cały sezon? Dodaj każdy komplet osobno.',
 lista:true,
 in:[{id:'d',l:'Ile dni świecą (1 grudnia – 6 stycznia = 37)',v:'37',u:''},PRAD,{id:'x',l:'Porównanie: gdyby świeciły tylko tyle godzin dziennie',v:'6',u:'h'}],
 pre:[['LED 100 diod · 6 W',{nm:'LED 100 diod',w:'6'}],['kurtyna 500 LED · 21,7 W',{nm:'Kurtyna 500 LED',w:'21,7'}],['stare żarówki 16 × 3 W · 48 W',{nm:'Stare żarówki 16 × 3 W',w:'48'}]],
 f:v=>{const it=v.items,d=v.d,p=v.p,r=[];let kw=0,e=0,c=0;
  it.forEach(z0=>{const z=Object.assign({},z0,{w:z0.w*(z0.o?1.2:1)}),k=z.w*z.n/1000*z.h*d,cc=k*p;e+=k;c+=cc;kw+=z.w*z.n/1000*z.h;r.push([(z.nm||'Lampki')+' ('+f1(z.n)+' × '+f1(z0.w)+' W, '+f1(z.h)+' h)'+(z.o?' (+20% straty zasilacza)':''),zl(cc),kwh(k)])});
  const dz=kw*p,wsz=it.reduce((a,z)=>a+z.w*(z.o?1.2:1)*z.n/1000,0),cx=wsz*v.x*d*p,df=Math.round(cx*100)/100-Math.round(c*100)/100,pr=c>0?df/c*100:0,sg=df<0?'−':(df>0?'+':'');
  r.push(['RAZEM: zużycie w sezonie ('+f1(d)+' dni)',kwh(e)],['RAZEM: koszt dziennie',zl(dz)],['Gdyby wszystkie świeciły '+f1(v.x)+' h dziennie – koszt za sezon',zl(cx)],['Różnica za sezon',sg+zl(Math.abs(df))+(c>0?' ('+sg+f1(Math.abs(pr))+'%)':'')]);
  return{l:r,sk:'KOSZT/SEZON',sv:c}},
 w:'dla każdej pozycji: moc (kW) × liczba kompletów × godziny dziennie × dni × cena prądu; razem = suma pozycji; porównanie: łączna moc × godziny z pola porównania × dni × cena; różnica = porównanie − koszt obecny',s:'Moc wg opisów produktów: LED 100 diod 6 W (MediaMarkt), kurtyna 500 LED 21,7 W i 16 żarówek × 3 W (Murator Dom). Cena prądu: Tauron G11 z dystrybucją (selectra.pl), aktualizowana co tydzień. Zużycie zależy od konkretnych lampek. To nie jest porada.'},
{id:'airfryer',rel:['frytki','urzadzenie','pizza'],krot:'Airfryer czy piekarnik',st:"Airfryer czy piekarnik – ile prądu mniej",faq:[["Skąd zużycie energii airfryera i piekarnika?","Wg testu Stiftung Warentest (kurczak: airfryer 0,2–0,3 kWh, piekarnik 1,0–1,2 kWh; przyjęto 0,3 i 1,0). Przy dużych porcjach airfryer piecze w kilku cyklach – wpisz wtedy większe zużycie."]],sl:"^(Piekarnik|Airfryer) rocznie",nr:12,t:'Airfryer czy piekarnik: co zjada mniej prądu',k:'airfryer frytkownica beztłuszczowa piekarnik kuchnia gotowanie porcja prąd kurczak',
 i:'Piekarnik czy airfryer (frytkownica beztłuszczowa): co zużywa mniej prądu na porcję? Zużycie weź z instrukcji albo z pomiaru.',
 in:[{id:'po',l:'Piekarnik: prąd na jedną porcję (kurczak)',v:'1,0',u:'kWh'},{id:'af',l:'Airfryer: prąd na jedną porcję (kurczak)',v:'0,3',u:'kWh'},{id:'n',l:'Ile razy w tygodniu',v:'4',u:''},PRAD],
 f:v=>{const cp=v.po*v.p,ca=v.af*v.p,d=cp-ca,r=d*v.n*52;return{l:[['Porcja w piekarniku',zl(cp)],['Porcja w airfryerze',zl(ca)],['Różnica na porcji',zl(d)],['Taniej o',cp>0?f1(d/cp*100)+'%':'–'],['Piekarnik rocznie',zl(cp*v.n*52)],['Airfryer rocznie',zl(ca*v.n*52)]],sk:d>=0?'OSZCZĘDNOŚĆ/ROK':'AIRFRYER DROŻSZY/ROK',sv:Math.abs(r)}},
 w:'(zużycie piekarnika − zużycie airfryera) × cena prądu × liczba porcji w tygodniu × 52; procent = różnica ÷ koszt piekarnika × 100',s:'Zużycie wg testu Stiftung Warentest (kurczak: airfryer 0,2–0,3 kWh, piekarnik 1,0–1,2 kWh; przyjęto 0,3 i 1,0). Przy dużych porcjach airfryer piecze w kilku cyklach – wpisz wtedy większe zużycie. Cena prądu: Tauron G11 z dystrybucją (selectra.pl), aktualizowana co tydzień. To nie jest porada.'},
{id:'choinka',rel:['lampki','wigilia','karp'],h1:"Choinka żywa czy sztuczna: co taniej?",krot:'Choinka żywa czy sztuczna',st:"Choinka żywa czy sztuczna – co taniej",faq:[["Czy kalkulator liczy wypożyczenie choinki?","Nie, porównuje cenę żywej choinki × lata z jednorazową ceną sztucznej. Wypożyczenie jodły w donicy (Castorama 75 zł za 2 tygodnie) jest tylko w opisie źródeł. Liczymy tylko pieniądze, bez ekologii i zapachu."]],op:"^Sztuczna zwraca",sl:"^(Żywa przez|Sztuczna \\(raz\\))",nr:11,t:'Choinka żywa czy sztuczna: co wychodzi taniej',k:'choinka żywa sztuczna jodła świerk święta boże narodzenie wynajem sezon',
 i:'Żywą choinkę kupujesz co roku, sztuczną raz na kilka lat. Co wyjdzie taniej?',
 in:[{id:'z',l:'Cena żywej choinki – jodła kaukaska (co roku)',v:'130',u:'zł'},{id:'s',l:'Cena sztucznej choinki (180 cm)',v:'260',u:'zł'},{id:'l',l:'Ile lat posłuży sztuczna',v:'10',u:'lat'}],
 pre:[['żywa tania · 80 zł',{z:'80'}],['żywa dobra · 130 zł',{z:'130'}],['żywa premium · 200 zł',{z:'200'}]],
 f:v=>{const zy=v.z*v.l,d=zy-v.s,ob=v.z>0?Math.ceil(v.s/v.z-1e-9):NaN,sz=Number.isFinite(ob)?ob+(ob===1?' sezonie':' sezonach'):'–';
  return{l:[['Żywa przez '+f1(v.l)+' lat',zl(zy)],['Sztuczna (raz)',zl(v.s)],['Różnica za '+lat(v.l),zl(Math.abs(d))+(zy>0||v.s>0?' ('+f1(Math.abs(d)/Math.max(zy,v.s)*100)+'%)':'')],['Sztuczna zwraca się po',sz]],sk:(d>=0?'SZTUCZNA TAŃSZA O':'ŻYWA TAŃSZA O')+' ('+lat(v.l).toUpperCase()+')',sv:Math.abs(d)}},
 w:'żywa = cena × lata; sztuczna = cena jednorazowa; różnica = żywa − sztuczna; procent = różnica ÷ droższa × 100; zwrot po = cena sztucznej ÷ cena żywej (zaokrąglone w górę, w sezonach)',s:'Ceny z grudnia 2025 (ostatni sezon, przykładowe): żywa jodła kaukaska od 70 zł, dobrej klasy ok. 130 zł (Radio Kielce, Castorama), sztuczna 180 cm ok. 260 zł (sklep internetowy). Można też wypożyczyć jodłę w donicy: Castorama 75 zł za 2 tygodnie. Liczymy tylko pieniądze (bez ekologii i zapachu). To nie jest porada.'},
{id:'obnizka',rel:['cena-jednostkowa','gwarancja','bnpl'],h1:"Ile naprawdę wynosi rabat?",krot:'Prawdziwy rabat',st:"Prawdziwy rabat – ile naprawdę obniżono cenę",faq:[["Co to jest najniższa cena z 30 dni?","Od 1.01.2023 przy obniżce sklep musi podać najniższą cenę z 30 dni przed obniżką (dyrektywa Omnibus, UOKiK). Prawdziwy rabat liczymy od niej: (najniższa z 30 dni − cena promocyjna) ÷ najniższa z 30 dni × 100."]],nr:13,t:'Prawdziwy rabat: ile naprawdę obniżono cenę',k:'black friday cyber monday promocja rabat obniżka wyprzedaż omnibus najniższa cena 30 dni zakupy sklep okazja',
 i:'Sklep musi podać najniższą cenę z 30 dni przed obniżką. Wpisz trzy ceny. Zobaczysz, ile naprawdę potaniał produkt.',
 in:[{id:'pp',l:'Cena promocyjna',v:'189',u:'zł'},{id:'pr',l:'Cena „przed promocją” (przekreślona)',v:'369',u:'zł'},
  {id:'pn',l:'Najniższa cena z 30 dni przed obniżką',v:'199',u:'zł',h:'Szukaj napisu „najniższa cena z 30 dni przed obniżką” przy produkcie – sklep musi go podać.'},
  {id:'sz',l:'Kupuję kilka sztuk',v:'0',chk:true},{id:'n',l:'Liczba sztuk',v:'1',u:'szt.',gdy:'sz'}],
 pre:[['obudowa PC · 369 → 189 zł',{pp:'189',pr:'369',pn:'199'}],['telewizor · 4799 → 3999 zł',{pp:'3999',pr:'4799',pn:'4499'}]],
 f:v=>{const n=v.sz?v.n:1,zk=x=>(Math.round(x*100)/100).toLocaleString('pl-PL',{maximumFractionDigits:2})+' zł',
   rab=(d,b)=>(d>0?'−':d<0?'+':'')+f1(Math.abs(d)/b*100)+'% ('+(d>0?'−':d<0?'+':'')+zk(Math.abs(d)*n)+')',
   d1=v.pr-v.pp,d2=v.pn-v.pp,za=n>1?' (za '+f1(n)+' szt.)':'',UO='Od 2023 roku rabat liczy się od najniższej ceny z ostatnich 30 dni (zasada UOKiK).';
  if(!(v.pr>0&&v.pn>0))return{l:[],sk:'PRAWDZIWY RABAT',sv:0,svt:'–',pod:UO};
  if(v.pn>v.pr)return{l:[],sk:'SPRAWDŹ CENY',sv:0,svt:'–',kol:'red',podKol:'red',pod:'Sprawdź ceny – najniższa z 30 dni nie może być wyższa niż cena przed promocją.'};
  const l=[['Reklamowany rabat'+za,rab(d1,v.pr)],['Prawdziwy rabat'+za,rab(d2,v.pn)]];
  const zb=n>1?za.trim():'';   // zdanie zrozumiałe bez kontekstu: kwota w zł na początku, procent jako dodatek (N195)
  if(d2<=0)return{z:d2<0?{a:'To nie jest prawdziwa obniżka: w ostatnich 30 dniach było taniej o',k:zk(-d2*n),b:zb,kol:'red',p:''}:{a:'To nie jest obniżka: w ostatnich 30 dniach cena była taka sama.',k:null,b:'',kol:'red',p:''},l,sk:'PRAWDZIWY RABAT'+za,sv:0,svt:d2<0?rab(d2,v.pn):'0%',kol:'red',podKol:'red',pod:d2<0?'To nie jest obniżka: w ostatnich 30 dniach było taniej o '+zk(-d2*n)+'.':'To nie jest obniżka: w ostatnich 30 dniach cena była taka sama.'};
  return{z:{a:'Obniżka'+(d2/v.pn<0.7*d1/v.pr?' tylko':'')+' o',k:zk(d2*n)+(!zb&&d1>0?',':''),b:(zb?zb:'')+(d1>0?(zb?', ':'')+'choć sklep reklamuje −'+Math.round(d1/v.pr*100)+'%':''),kol:'green',p:''},l,sk:'PRAWDZIWY RABAT'+za,sv:d2*n,svt:rab(d2,v.pn),kol:'green',pod:UO}},
 w:'reklamowany rabat = (cena przed − cena promocyjna) ÷ cena przed × 100; prawdziwy rabat = (najniższa z 30 dni − cena promocyjna) ÷ najniższa z 30 dni × 100; kwoty rabatu × liczba sztuk',
 s:'Przykłady z Black Friday 2025 ze sklepów internetowych: obudowa komputera 369 → 189 zł (najniższa z 30 dni 199 zł), telewizor 4799 → 3999 zł (najniższa z 30 dni 4499 zł). Od 1.01.2023 przy obniżce sklep musi podać najniższą cenę z 30 dni przed obniżką (dyrektywa Omnibus, UOKiK). To nie jest porada.'},
{id:'stopien',rel:['pokoj','wyjazd','ogrzewanie'],krot:'1°C mniej w domu',st:"O ile mniej za ogrzewanie przy 1°C niżej",faq:[["Skąd reguła 6% na każdy stopień?","To reguła orientacyjna: KAPE, Viessmann i BSM podają 6%, kb.pl i globenergia 5–8%, Danfoss 5%. Wynik zależy od domu, więc wpisz własny procent."]],nr:15,t:'1°C mniej w domu: ile oszczędzasz w sezonie',k:'temperatura obniżka stopień 1°C ogrzewanie kaloryfer termostat oszczędność sezon grzewczy dom ciepło',
 i:'Ile oszczędzisz przez sezon, gdy obniżysz temperaturę w domu?',
 in:[{id:'k',l:'Roczny koszt ogrzewania (dom na gaz z filmu #7)',v:'4895',u:'zł',h:'Nie znasz go? Policz w kalkulatorze ogrzewania: ilenaprawde.pl/7'},{id:'tn',l:'Temperatura teraz',v:'22',u:'°C'},{id:'tp',l:'Temperatura po zmianie',v:'20',u:'°C'},{id:'pr',l:'Oszczędność na 1°C',v:'6',u:'%'}],
 f:v=>{const d=v.tn-v.tp,ud=Math.min(1,Math.abs(d)*v.pr/100),o=v.k*ud,j=v.k*Math.min(1,v.pr/100),pl=v.tp<16?' Poniżej 16°C łatwo o wilgoć i pleśń.':'';
  if(v.pr>100)return{l:[],sk:'SPRAWDŹ DANE',sv:0,svt:'–',kol:'red',podKol:'red',pod:'Oszczędność na 1°C to procent od 0 do 100.'};
  const l=[['Różnica temperatur',f1(Math.abs(d))+'°C'],['Zmiana kosztu za 1°C',zl(j)]];
  if(d>0)return{l,sk:'OSZCZĘDNOŚĆ/SEZON',sv:o,svt:'−'+zl(o),kol:'green',pod:'Każdy 1°C mniej to ok. '+zl(j)+' mniej w sezonie.'+pl,podKol:pl?'red':''};
  if(d<0)return{l,sk:'WZROST KOSZTU/SEZON',sv:o,svt:'+'+zl(o),kol:'red',podKol:'red',pod:'Podnosisz temperaturę – koszt wzrośnie o ok. '+zl(o)+'.'};
  return{l,sk:'ZMIANA KOSZTU/SEZON',sv:0,svt:'0,00 zł',kol:'green',pod:'Temperatura się nie zmienia – koszt też.'}},
 w:'zmiana kosztu = roczny koszt ogrzewania × min(1; (temperatura teraz − temperatura po zmianie) × oszczędność na 1°C ÷ 100); za 1°C = koszt × oszczędność na 1°C ÷ 100',
 s:'Przykład: dom na gaz, 15 000 kWh ciepła rocznie, gaz 0,31 zł/kWh z dystrybucją, sprawność kotła 95%: 15 000 × 0,31 ÷ 0,95 = 4894,74 zł (te same założenia co w #7). 1°C ≈ 6% to reguła orientacyjna: KAPE, Viessmann i BSM podają 6%, kb.pl i globenergia 5–8%, Danfoss 5%; fizycznie w sezonie jest średnio ok. 18°C różnicy między wnętrzem a zewnętrzem, więc 1°C to ok. 1/18, czyli ok. 5,6% ciepła. Bardziej oszczędzasz w dobrze ocieplonym domu niż w starym. Nie dotyczy mieszkań bez podzielników – tam rachunek zależy od rozliczenia spółdzielni. Poniżej 16°C łatwo o wilgoć i pleśń (poradniki gmin, Viessmann). To nie jest porada.'},
{id:'gwarancja',rel:['obnizka','bnpl','drukarka'],h1:"Przedłużona gwarancja: czy warto?",krot:'Przedłużona gwarancja',st:"Przedłużona gwarancja – czy się opłaca",faq:[["Ile zwykle kosztuje przedłużona gwarancja?","Składka to zwykle 10–30% ceny (rankomat.pl); przykłady: ochrona do 5 lat za 20% ceny w RTV Euro AGD i Media Expert, 15% w oleole (agdmaniak.pl). Sprzedawca odpowiada przez 2 lata niezależnie od gwarancji."]],op:"^Zwróci się",nr:16,t:'Przedłużona gwarancja: czy się opłaca',k:'przedłużona gwarancja rtv agd pralka lodówka telewizor sprzęt ochrona serwis naprawa rękojmia sprzedawca zakupy',
 i:'Sprzedawca proponuje dłuższą gwarancję? Sprawdź, ile płacisz za rok ochrony i po ilu naprawach się to zwraca.',
 in:[{id:'c',l:'Cena sprzętu',v:'2000',u:'zł'},{id:'p',l:'Cena przedłużonej gwarancji (procent ceny sprzętu)',v:'20',u:'% ceny',opc:true},{id:'kw',l:'Albo cena gwarancji w złotych (0 = liczymy z procentu)',v:'0',u:'zł',opc:true,h:'Jedno z dwóch. Jeśli wpiszesz kwotę, ma pierwszeństwo przed procentem.'},{id:'o',l:'Na ile lat łącznie ma być ochrona',v:'5',u:'lat'},{id:'g',l:'Gwarancja producenta (masz ją i tak)',v:'2',u:'lat'},{id:'n',l:'Ile kosztuje typowa naprawa',v:'400',u:'zł'}],
 f:v=>{const sk=v.kw>0?v.kw:v.c*v.p/100,pb=Math.max(2,v.g),ly=v.o-pb;
  if(!(sk>0&&v.c>0))return{l:[],sk:'SPRAWDŹ DANE',sv:0,svt:'–',kol:'red',podKol:'red',pod:'Wpisz cenę sprzętu oraz procent albo kwotę gwarancji.'};
  if(ly<=0)return{l:[['Składka',zl(sk)]],sk:'SKŁADKA',sv:sk,svt:zl(sk),kol:'red',podKol:'red',pod:'Producent już daje tyle lat – nie dopłacaj.'};
  const pc=sk/v.c*100,nr=v.n>0?Math.ceil(Math.round(sk/v.n*1e6)/1e6):NaN,lm=x=>x===1?'1 naprawa':(x%10>=2&&x%10<=4&&(x%100<12||x%100>14))?x+' naprawy':x+' napraw';
  const zak=ly===1?'rok '+v.o:'lata '+(pb+1)+'–'+v.o;
  return{l:[['Składka',zl(sk)+' ('+f1(pc)+'% ceny)'],['Płacisz za: '+zak,lat(ly)],['Za rok dodatkowej ochrony',zl(sk/ly)],['Zwróci się przy',Number.isFinite(nr)?lm(nr)+' po '+zl(v.n):'–']],sk:'SKŁADKA ZA '+zak.toUpperCase(),sv:sk,svt:zl(sk),pod:pc>=30?'Składka to już '+f1(pc)+'% ceny sprzętu.':'',podKol:pc>=30?'red':''}},
 w:'składka = cena sprzętu × procent ÷ 100 (albo wpisana kwota); lata dodatkowej ochrony = ochrona łącznie − większa z liczb: 2 lata (odpowiedzialność sprzedawcy) i gwarancja producenta; za rok = składka ÷ lata; zwrot = składka ÷ typowa naprawa, zaokrąglone w górę',
 s:'Składka zwykle 10–30% ceny (rankomat.pl); przykłady: ochrona do 5 lat za 20% ceny w RTV Euro AGD i Media Expert, 15% w oleole (agdmaniak.pl); pralka 1000 zł ≈ 300 zł za 3 dodatkowe lata (Pepper, 04.2026). Naprawy 2026 (cenauslug.pl): pompa 210–400 zł, grzałka 220–380 zł, łożyska 450–700 zł. Przykład: 2000 zł × 20% = 400 zł. Przez 2 lata za niezgodność towaru z umową odpowiada sprzedawca – za darmo. Przedłużona gwarancja to ubezpieczenie: sprawdź wyłączenia w warunkach. To nie jest porada.'},
{id:'dostawa',rel:['paczki','allegro-smart','bnpl'],h1:"Darmowa dostawa: dorzucić czy nie?",krot:'Darmowa dostawa zamówienia',st:"Darmowa dostawa zamówienia – dorzucić czy nie",faq:[["Kiedy dorzucenie do darmowej dostawy się opłaca?","Gdy dorzucona rzecz kosztuje mniej niż dostawa: różnica = dorzucone − koszt dostawy (dodatnia = przepłacasz). Przykład z opisu: 90 zł + 9 zł = 99 zł wobec 90 zł + 14,99 zł = 104,99 zł, czyli 5,99 zł mniej."]],sl:"^(Bez dorzucania|Z dorzuceniem)",nr:17,t:'Darmowa dostawa zamówienia: dorzucić czy zapłacić za kuriera',k:'darmowa dostawa próg koszyk kurier dorzucić zakupy sklep internetowy black friday paczkomat allegro smart koszt dostawy',
 i:'Do darmowej dostawy brakuje kilku złotych? Sprawdź, czy lepiej dorzucić coś do koszyka, czy zapłacić za dostawę.',
 in:[{id:'k',l:'Wartość koszyka',v:'60',u:'zł'},{id:'p',l:'Darmowa dostawa od (MediaMarkt)',v:'99',u:'zł'},{id:'d',l:'Koszt dostawy (kurier MediaMarkt)',v:'14,99',u:'zł'},{id:'x',l:'Ile dorzucasz (0 = brakująca kwota)',v:'0',u:'zł',opc:true},{id:'pz',l:'Dorzucana rzecz i tak by mi się przydała',v:'0',chk:true}],
 f:v=>{const br=Math.max(0,v.p-v.k);
  if(br===0)return{l:[['Koszyk',zl(v.k)],['Brakuje do progu',zl(0)]],sk:'DOSTAWA',sv:0,svt:'0,00 zł',kol:'green',pod:'Masz już darmową dostawę.'};
  const dor=v.x>0?v.x:br,l=[['Brakuje do progu',zl(br)],['Bez dorzucania (z dostawą)',zl(v.k+v.d)],['Z dorzuceniem (bez dostawy)',zl(v.k+dor)]];
  if(dor<br)return{l,sk:'ZA MAŁO',sv:0,svt:'–',kol:'red',podKol:'red',pod:'Za mało – nadal nie masz darmowej dostawy.'};
  const df=Math.round((dor-v.d)*100)/100;
  if(df>0)return{l,sk:'PRZEPŁACASZ',sv:df,svt:'+'+zl(df),kol:'red',podKol:v.pz?'':'red',pod:v.pz?'Wydajesz '+zl(df)+' więcej, ale dostajesz rzecz, której potrzebujesz – OK.':'Przepłacasz '+zl(df)+'.'};
  return{l,sk:'OSZCZĘDZASZ',sv:-df,svt:'−'+zl(-df),kol:'green',pod:df<0?'Oszczędzasz '+zl(-df)+' – dorzuć.':'Wychodzi na to samo.'}},
 w:'brakuje = próg − koszyk (nie mniej niż 0); bez dorzucania płacisz koszyk + dostawa; z dorzuceniem koszyk + dorzucone (puste pole = brakująca kwota); różnica = dorzucone − koszt dostawy: dodatnia = przepłacasz, ujemna = oszczędzasz',
 s:'Przykład: próg 99 zł i kurier 14,99 zł jak w Media Markt (mediamarkt.pl/dostawa, sprawdzone 24.11.2026: „Darmowa dostawa dla zamówień od 99 zł”, kurier 14,99 zł lub 0 zł). 90 zł + 9 zł = 99 zł wobec 90 zł + 14,99 zł = 104,99 zł, czyli 5,99 zł mniej; 60 zł + 39 zł = 99 zł wobec 74,99 zł, czyli 24,01 zł więcej. Progi i ceny dostaw różnią się między sklepami. Np. Allegro Smart!: darmowa od 49,90 zł. Ceny w polach domyślnych (stan na 24.11.2026): darmowa dostawa od 99 zł, kurier 14,99 zł (Media Markt). To nie jest porada.'},
{id:'streaming',h1:"Netflix, HBO Max, Disney+: naraz czy po kolei?",krot:'Streaming: naraz czy po kolei',tk:'Netflix, HBO, Disney+, Prime',st:"Netflix, HBO, Disney+: naraz czy po kolei",faq:[["Na czym polega oglądanie po kolei?","Jeden serwis na raz, każdy przez 12 ÷ liczba serwisów miesięcy w roku. Różnica = suma × 12 × (1 − 1 ÷ liczba serwisów), czyli naraz minus rotacja."]],rel:['promocja-start','podzial-abonamentu','abonament'],sl:"^(Wszystko naraz: rocznie|Rotacja: rocznie)",nr:18,t:'Streaming: wszystkie serwisy naraz czy rotacja',k:'streaming netflix hbo max disney prime video skyshowtime apple tv subskrypcje seriale filmy rotacja anulowanie abonament vod',
 i:'Ile zostaje w kieszeni, gdy oglądasz serwisy po kolei, a nie płacisz za wszystkie naraz? Wpisz ceny (0 = nie mam).',
 in:[{id:'nf',l:'Netflix',v:'37',u:'zł/mies.',opc:true},{id:'hb',l:'HBO Max',v:'29,99',u:'zł/mies.',opc:true},{id:'di',l:'Disney+',v:'34,99',u:'zł/mies.',opc:true},{id:'pr',l:'Amazon Prime',v:'15,50',u:'zł/mies.',opc:true},{id:'sk',l:'SkyShowtime',v:'0',u:'zł/mies.',opc:true},{id:'ap',l:'Apple TV',v:'0',u:'zł/mies.',opc:true},{id:'in',l:'Inny serwis',v:'0',u:'zł/mies.',opc:true}],
 f:v=>{const c=[v.nf,v.hb,v.di,v.pr,v.sk,v.ap,v.in].filter(x=>x>0),n=c.length,su=c.reduce((a,b)=>a+b,0);
  if(!n)return{l:[],sk:'SPRAWDŹ DANE',sv:0,svt:'–',kol:'red',podKol:'red',pod:'Wpisz cenę przynajmniej jednego serwisu.'};
  const r=su*12/n,df=su*12-r,l=[['Liczba serwisów',String(n)],['Wszystko naraz: miesięcznie',zl(su)],['Wszystko naraz: rocznie',zl(su*12)],['Po kolei: rocznie',zl(r)]];
  if(n===1)return{l,sk:'ROCZNIE',sv:0,svt:'0,00 zł',kol:'green',pod:'Masz jeden serwis – oglądanie po kolei nic nie zmieni.'};
  return{l,sk:'OSZCZĘDNOŚĆ/ROK',sv:df,svt:'−'+zl(df),kol:'green',pod:'Po kolei: jeden serwis naraz, każdy '+f1(12/n)+' mies. w roku. To '+f1((1-1/n)*100)+'% mniej niż wszystko naraz.'}},
 w:'naraz = suma cen serwisów (te z ceną większą od 0) × 12; po kolei: jeden serwis naraz, każdy przez 12 ÷ liczba serwisów miesięcy w roku, czyli suma × 12 ÷ liczba serwisów; różnica = naraz − po kolei = suma × 12 × (1 − 1 ÷ liczba serwisów)',
 s:'Ceny ze stron serwisów, sprawdzone 24.11.2026: Netflix Podstawowy 37 zł (bez reklam, help.netflix.com), HBO Max Podstawowy 29,99 zł (z reklamami, hbomax.com; do 30.11 promocja 14,99 zł dla nowych), Disney+ Standard 34,99 zł (jest też plan z reklamami za 24,99 zł, disneyplus.com), Amazon Prime 15,50 zł (amazon.pl). Suma 117,48 zł; × 12 = 1409,76 zł; rotacja 4 serwisów: 1409,76 ÷ 4 = 352,44 zł; różnica 1057,32 zł (75%). Anuluj zaraz po wykupieniu – dostęp zostaje do końca opłaconego okresu. Plany różnią się jakością i liczbą ekranów, ceny się zmieniają. Ceny w polach domyślnych (stan na 24.11.2026): Netflix Podstawowy 37 zł/mies., HBO Max Podstawowy 29,99 zł/mies., Disney+ Standard 34,99 zł/mies., Amazon Prime 15,50 zł/mies. To nie jest porada.'},
{id:'promocja-start',nowe:true,nazwaListy:'Promocja na start: ile naprawdę zapłacisz?',og:'promocja na start',krot:'Promocja na start',t:'Promocja na start: ile naprawdę zapłacisz?',tk:'Promocja na start',st:"Promocja na start: ile naprawdę zapłacisz?",
 k:'promocja na start pierwsze miesiące za darmo okres próbny abonament spotify youtube premium storytel empik go netflix disney max prime skyshowtime anuluj po promocji ile zapłacę drugi miesiąc cena po promocji subskrypcja',
 sd:"Płacisz 13 zł za 2 miesiące – 6,50 zł za miesiąc. Ale zapomnisz anulować, a zapłacisz 26,99 zł. Sprawdź, ile naprawdę kosztuje promocja na start.",
 faq:[["Co znaczy „zostanę 6 miesięcy”?","Łącznie 6 miesięcy, licząc miesiące promocji. Przy promocji na 2 miesiące płacisz promocyjną cenę za 2, a za kolejne 4 normalną."],["Dlaczego trzeba anulować przed końcem promocji?","Po promocji większość usług sama odnawia subskrypcję po normalnej cenie. Jeśli nie anulujesz, płacisz ją od następnego miesiąca."],["Czy każdy dostanie taką ofertę?","Nie. Zwykle jest dla nowych klientów albo dla tych, którzy dawno nie mieli subskrypcji. Warunki podajemy przy gotowych ofertach – sprawdź je w swojej usłudze."]],
 sl:"^(Z promocją|Bez promocji)",op:"^Kiedy znów",rel:['streaming','podzial-abonamentu','silownia'],
 i:'Wpisz cenę promocji, ile trwa i ile płacisz potem. Wybierz, co zrobisz po promocji. Zobaczysz, ile naprawdę zapłacisz.',
 in:[{id:'c',l:'Cena promocyjna (za cały okres promocji)',v:'13',u:'zł'},
  {id:'m',l:'Ile miesięcy trwa promocja',v:'2',u:'mies.'},
  {id:'p',l:'Cena potem (za miesiąc)',v:'26,99',u:'zł/mies.'},
  {id:'t',l:'Co robisz po promocji',v:'0',opt:[['anuluję po promocji','0'],['zostanę 6 mies.','6'],['zostanę 12 mies.','12']],duze:true}],
 pre:PROMO_PRE,preSek:'Gotowe oferty (muzyka, audiobooki, wideo)',
 f:v=>{const r2=x=>Math.round(x*100)/100,bad=m=>({l:[],sk:'SPRAWDŹ DANE',sv:0,svt:'–',kol:'red',podKol:'red',pod:m});
  if(!(v.c>=0&&v.m>0&&v.p>0))return bad('Wpisz cenę promocji (może być 0), liczbę miesięcy promocji i cenę po promocji.');
  const o=promoOferta(v),za=o&&o[5]?' '+o[5]:'',N=v.t>0?Math.max(v.t,v.m):v.m,zp=r2(v.c+(N-v.m)*v.p),bez=r2(N*v.p),osz=r2(v.m*v.p-v.c),wz='Z promocją: '+miesPL(N),wb='Bez promocji: '+miesPL(N);
  const l=[['Cena promocyjna za '+miesPL(v.m),zl(v.c)],['Cena potem (za miesiąc)',zl(v.p)],[wz,zl(zp)],[wb,zl(bez)],[osz>=0?'Promocja oszczędza':'Promocja kosztuje więcej',zl(Math.abs(osz))]];
  let z,pod,podKol='',kol=osz>0?'green':'red';
  if(!(v.t>0)){
   z={a:'Płacisz',k:zk(v.c),b:'za '+miesPL(v.m)+za+(v.c>0?' – '+zk(r2(v.c/v.m))+' za miesiąc.':'.'),kol,p:'Anuluj przed końcem'+(v.c>0?' promocji':'')+', bo potem '+zk(v.p)+' co miesiąc.'};
   const rt=v.c>0?v.p/v.c:0;
   pod='Zapomnisz o 1 miesiąc? Zapłacisz '+zk(v.p)+(v.c<=0?' – a cała promocja kosztowała 0 zł.':rt>=1.9&&rt<=2.1?' – dwa razy więcej niż cała promocja.':rt>1.2?' – około '+f1(rt)+' razy więcej niż cała promocja.':'.');podKol='red';
  }else{
   const okr=N===12?'rok':miesPL(N),mało=osz>0&&osz<0.3*bez,os=osz>=10?zk(Math.round(osz)):zk(osz);
   z={a:'Przez '+okr+' zapłacisz',k:zk(zp)+'.',b:'',kol:osz>0?'green':'red',p:osz>0?'Promocja oszczędza '+(mało?'tylko ':'')+os+'.':'Ta promocja jest droższa od zwykłej ceny.'};
   pod='Bez promocji zapłaciłbyś '+zk(bez)+'.';
  }
  const r={l,sk:'RAZEM Z PROMOCJĄ',sv:zp,svt:zl(zp),kol,pod,podKol,z};
  if(o&&o[6])r.kiedy=o[6];
  return r},
 w:'anuluję po promocji: płacisz cenę promocyjną; kolejny miesiąc (gdy zapomnisz) = cena potem. Zostanę N mies. (łącznie, licząc promocję): cena promocyjna + (N − miesiące promocji) × cena potem; bez promocji: N × cena potem; oszczędność promocji = miesiące promocji × cena potem − cena promocyjna',
 s:'Oferty „na start” sprawdzone 29.11.2026 na oficjalnych stronach: spotify.com/pl/premium/ (nowi: 0 zł za 3 mies., do 31.12.2026; student: 0 zł za 1 mies., potem 14,49 zł), oferta dla powracających: 13 zł za 2 mies., potem 26,99 zł – z banera Spotify z 29.11.2026, warunki z jego drobnego druku (nie widać jej na publicznej stronie Premium), apple.com/pl/apple-music/, empik.com/go (Go Flex, tylko nowi), bookbeat.com/pl (14 dni), hbomax.com/pl/pl (do 30.11.2026, tylko nowi), amazon.pl/prime (30 dni), promocja.player.pl (Black Week). Warunki ofert i ich terminy mogą się zmienić – przed zapisem sprawdź je w usłudze. Cena „potem” to cena katalogowa wybranego planu z dnia odczytu. Oferta Spotify „2 mies. za 13 zł” jest przykładem z reklamy, a nie ofertą dla każdego. To nie jest porada.'},
{id:'bnpl',rel:['obnizka','dostawa','gwarancja'],h1:"Kup teraz, zapłać później: ile to kosztuje?",krot:'Kup teraz, zapłać później',st:"Kup teraz, zapłać później – koszt rat",faq:[["Jakie są maksymalne odsetki za opóźnienie w spłacie?","Maks. 18,5% (2 × odsetki ustawowe za opóźnienie, art. 481 §2¹ KC); ustawowe 9,25% (stopa referencyjna NBP 3,75% + 5,5 pkt proc.). Stawki z listopada 2026."]],nr:14,t:'Kup teraz, zapłać później (BNPL): ile kosztuje spóźnienie i raty',k:'bnpl kup teraz zapłać później allegro pay paypo blik płacę później pko odroczona płatność raty odsetki spóźnienie bik rrso zakupy',
 i:'Zakupy z odroczoną płatnością spłacone w terminie zwykle nic nie kosztują. Ile kosztuje spóźnienie, a ile raty?',
 in:[{id:'tr',l:'Co liczymy',v:'0',opt:[['Spóźnienie',0],['Raty',1]]},
  {id:'kw',l:'Kwota do spłaty',v:'1000',u:'zł',gdy:'tr=0'},{id:'dn',l:'Dni spóźnienia',v:'14',u:'dni',gdy:'tr=0'},
  {id:'st',l:'Stawka odsetek za opóźnienie',v:'0',opt:[['maksymalne 18,5%',0],['ustawowe 9,25% (np. PKO Płacę później)',1],['własna %',2]],gdy:'tr=0'},
  {id:'sw',l:'Własna stawka',v:'18,5',u:'% rocznie',gdy:'tr=0&st=2'},
  {id:'pc',l:'Cena zakupu',v:'2259',u:'zł',gdy:'tr=1'},
  {id:'ck',l:'Całkowita kwota do zapłaty',v:'2899,52',u:'zł',gdy:'tr=1',h:'Całkowitą kwotę do zapłaty znajdziesz w formularzu informacyjnym przed potwierdzeniem rat.'},
  {id:'lr',l:'Liczba rat',v:'30',u:'',gdy:'tr=1'}],
 pre:[['Wstaw przykład: 732 zł, 5 rat (roczny koszt kredytu RRSO 25,09%)',{tr:'1',pc:'732',ck:'787,63',lr:'5'}],['Wstaw przykład: 2259 zł, 30 rat (roczny koszt kredytu RRSO 20,88%)',{tr:'1',pc:'2259',ck:'2899,52',lr:'30'}],['Wstaw przykład: Smart! 2 raty 0%',{tr:'1',pc:'583',ck:'583',lr:'2'}]],
 f:v=>{if(!v.tr){const s=[18.5,9.25,v.sw][v.st]??18.5,o=v.kw*s/100*v.dn/365;
   return{l:[['Stawka',s.toLocaleString('pl-PL',{maximumFractionDigits:2})+'% rocznie'],['Na dzień spóźnienia',zl(v.kw*s/100/365)],['Za '+f1(v.dn)+' dni',zl(o)]],sk:'ODSETKI ZA SPÓŹNIENIE',sv:o,svt:'ok. '+zl(o),podKol:'red',pod:'Uwaga: opóźnienie w płatności może trafić do BIK (rejestru kredytów) i obniżyć Twoją ocenę kredytową.'}}
  if(v.ck<v.pc)return{l:[],sk:'SPRAWDŹ KWOTY',sv:0,svt:'–',kol:'red',podKol:'red',pod:'Całkowita kwota do zapłaty nie może być niższa niż cena zakupu.'};
  const k=v.ck-v.pc,r=v.lr>0?v.ck/v.lr:NaN;
  return{l:[['Cena zakupu',zl(v.pc)],['Razem do zapłaty',zl(v.ck)],['Koszt rat za cały okres (% ceny)',v.pc>0?f1(k/v.pc*100)+'%':'–'],['Rata miesięczna ok.',Number.isFinite(r)?zl(r):'–']],sk:'KOSZT RAT (CAŁY OKRES)',sv:k,svt:(k>0?'+':'')+zl(k),kol:k>0?'red':'green'}},
 w:'spóźnienie: kwota × stawka roczna × dni ÷ 365; raty: koszt = całkowita kwota do zapłaty − cena zakupu; procent = koszt ÷ cena × 100; rata ≈ całkowita kwota ÷ liczba rat',
 s:'Stawki z listopada 2026: odsetki maks. za opóźnienie 18,5% (2 × odsetki ustawowe za opóźnienie, art. 481 §2¹ KC), ustawowe 9,25% (stopa referencyjna NBP 3,75% + 5,5 pkt proc., M.P. 2026 poz. 367); przykłady reprezentatywne Allegro Pay z 14.07.2026 (FAQ Allegro Pay). Rata to średnia – w harmonogramie ostatnia może się różnić o grosze. To nie jest porada.'},
{id:'dojazd',rel:['sto-km','bilet-okresowy','auto-czy-bilet'],krot:'Dojazd autem',st:"Koszt dojazdu autem – ile paliwa na trasie",t:'Dojazd autem: ile kosztuje paliwo na trasie',k:'auto samochód dojazd trasa praca przedszkole szkoła paliwo benzyna km',
 i:'Koszt samego paliwa na stałej trasie, np. do pracy albo przedszkola. Bez serwisu, opon i ubezpieczenia.',
 in:[{id:'km',l:'Długość jednego przejazdu',v:'5',u:'km'},{id:'k',l:'Przejazdów dziennie',v:'4',u:''},{id:'dn',l:'Dni w miesiącu',v:'22',u:''},{id:'sp',l:'Spalanie auta (Skoda Octavia 1.5 TSI, wg producenta)',v:'5,7',u:'l/100 km'},PALIWO],
 f:v=>{const d=v.km*v.k,day=d*v.sp/100*v.pb,m=day*v.dn;return{l:[['Kilometrów dziennie',f1(d)+' km'],['Dziennie',zl(day)],['Miesięcznie',zl(m)]],sk:'ROCZNIE',sv:m*12}},
 w:'km × przejazdy × spalanie ÷ 100 × cena paliwa × dni',s:'Spalanie: Skoda Octavia 1.5 TSI 115 KM 6MT – WLTP 5,2–5,7 l/100 km (Auto Świat, auto-data.net), przyjęto 5,7 (krótkie przejazdy palą więcej). Cena paliwa: średnia krajowa Pb95 (autocentrum.pl), aktualizowana co tydzień. Trasa 4 × 5 km dziennie przez 22 dni – założenie. To nie jest porada.'},
{id:'sto-km',rel:['tankowanie','lpg','dojazd'],krot:'100 km jazdy',st:"Ile kosztuje 100 km jazdy autem – paliwo",t:'Ile kosztuje 100 km jazdy',k:'auto samochód 100 km spalanie paliwo benzyna diesel trasa',
 i:'Ile kosztuje paliwo na 100 km i na 1 km przy Twoim spalaniu?',
 in:[{id:'sp',l:'Spalanie auta (Skoda Octavia 1.5 TSI, wg producenta)',v:'5,7',u:'l/100 km'},PALIWO,{id:'km',l:'Ile km rocznie',v:'15000',u:''}],
 f:v=>{const c=v.sp*v.pb;return{l:[['Na 1 km',zl(c/100)],['Na 100 km',zl(c)],['Miesięcznie',zl(c*v.km/100/12)]],sk:'ROCZNIE',sv:c*v.km/100}},
 w:'spalanie × cena paliwa = koszt 100 km',s:'Spalanie: Skoda Octavia 1.5 TSI 115 KM 6MT – WLTP 5,2–5,7 l/100 km (Auto Świat, auto-data.net), przyjęto 5,7. Cena paliwa: średnia krajowa Pb95 (autocentrum.pl), aktualizowana co tydzień. 15 000 km rocznie – założenie. To nie jest porada.'},
{id:'tankowanie',rel:['sto-km','lpg','dojazd'],h1:"Tankowanie: ile zapłacisz dziś za pełny bak?",krot:'Tankowanie',st:'Tankowanie: ile zapłacisz dziś za pełny bak',t:'Tankowanie: ile zapłacisz?',nowe:true,k:'tankowanie tankować bak benzyna pb95 95 paliwo diesel on olej napędowy lpg gaz autogaz stacja cena paliwa dziś litr',
 i:'Ile zapłacisz za tankowanie po dzisiejszej średniej cenie w Polsce?',
 in:[{id:'r',l:'Co tankujesz',v:'1',opt:[['Benzyna 95','1'],['Diesel (ON)','2'],['LPG (gaz)','3']],duze:true},{id:'l',l:'Ile litrów (pełny bak Skody Octavii 1.5 TSI: 45 l)',v:'45',u:'l'},
  {id:'pb',l:'Benzyna 95 – średnia cena w Polsce',v:'5,65',u:'zł/l',gdy:'r=1'},{id:'on',l:'Diesel (ON) – średnia cena w Polsce',v:'7,04',u:'zł/l',gdy:'r=2'},{id:'lpg',l:'LPG – średnia cena w Polsce',v:'3,87',u:'zł/l',gdy:'r=3'}],
 f:v=>{const c=v.r===2?v.on:v.r===3?v.lpg:v.pb,n=v.r===2?'diesla':v.r===3?'LPG':'benzyny 95';return{l:[['Paliwo',v.r===2?'Diesel (ON)':v.r===3?'LPG':'Benzyna 95'],['Litrów',f1(v.l)+' l'],['Cena za litr',zl(c)]],sk:'ZA TANKOWANIE',sv:v.l*c,nm:n}},
 w:'litry × cena za litr',s:'Pojemność zbiornika: Skoda Octavia IV 1.5 TSI – 45 l (auto-data.net). Ceny: średnie ceny paliw w Polsce z autocentrum.pl (ceny zgłaszane przez kierowców), sprawdzane codziennie rano. Ceny w polach domyślnych (stan na 01.12.2026): benzyna 95 5,65 zł/l, diesel (ON) 7,04 zł/l, LPG 3,87 zł/l (średnie w Polsce, autocentrum.pl). Na Twojej stacji cena może być inna. To nie jest porada.'},
{id:'opony',rel:['sto-km','kara-oc','lpg'],krot:'Opony: dwa komplety czy całoroczne',tk:'Opony całoroczne czy 2 komplety',st:"Opony całoroczne czy 2 komplety – co taniej",faq:[["Dlaczego w kosztach opon sezonowych są wymiana i przechowalnia?","Koszt sezonowych = (zimowe + letnie) × komplety + 2 × lata × wymiana + 2 × lata × przechowalnia; całoroczne: komplety × (cena + montaż). Zużycie liczymy proporcjonalnie do przebiegu."]],op:"^Koszty równe",sl:"^(Dwa komplety razem|Całoroczne)",t:'Opony zimowe + letnie czy całoroczne: co wychodzi taniej',k:'opony zimowe letnie całoroczne wielosezonowe wymiana opon przechowalnia felgi auto samochód',
 i:'Dwa komplety (zimowe i letnie) czy jeden całoroczny? Liczymy tylko koszty – o wyborze może zdecydować bezpieczeństwo.',
 in:[{id:'km',l:'Ile km jeździsz rocznie',v:'10000',u:'km'},{id:'l',l:'Ile lat liczymy',v:'5',u:'lat'},
  {id:'kl',l:'Klasa opon (rozmiar 205/55 R16)',v:'1',opt:[['Budżet',0],['Średnia',1],['Premium',2]]},
  {id:'zc',l:'Zmień ceny ręcznie',v:'0',chk:true},
  {id:'cz',l:'Komplet zimowych (4 szt.)',v:'1432',u:'zł',gdy:'zc'},{id:'cl',l:'Komplet letnich (4 szt.)',v:'1004',u:'zł',gdy:'zc'},{id:'cc',l:'Komplet całorocznych (4 szt.)',v:'1256',u:'zł',gdy:'zc'},
  {id:'wy',l:'Wymiana opon z wyważeniem',v:'160',u:'zł',gdy:'zc'},
  {id:'pt',l:'Przechowywanie drugiego kompletu',v:'0',opt:[['W domu',0],['Płatna przechowalnia',1]]},
  {id:'pr',l:'Przechowalnia za sezon',v:'150',u:'zł',gdy:'pt=1'},
  {id:'fe',l:'Mam drugi komplet na felgach',v:'0',chk:true},{id:'wk',l:'Wymiana kół (komplet na felgach)',v:'80',u:'zł',gdy:'fe'},
  {id:'wi',l:'Wymiana opon po ilu latach (zalecane ok. 5, maks. 10 od produkcji)',v:'5',u:'lat'},
  {id:'ts',l:'Trwałość opon sezonowych',v:'40000',u:'km'},{id:'tc',l:'Trwałość opon całorocznych',v:'35000',u:'km'}],
 pre:[['5 tys. km/rok',{km:'5000'}],['10 tys.',{km:'10000'}],['20 tys.',{km:'20000'}],['30 tys.',{km:'30000'}],['40 tys.',{km:'40000'}]],
 zmiana:(id,ustaw)=>{if(id!=='kl'&&id!=='zc')return;const K=OPONY_KLASY[+document.getElementById('f_kl').value]||OPONY_KLASY[1];ustaw('cz',String(K[0]*4));ustaw('cl',String(K[1]*4));ustaw('cc',String(K[2]*4))},
 f:v=>{const K=OPONY_KLASY[v.kl]||OPONY_KLASY[1],cz=v.zc?v.cz:K[0]*4,cl=v.zc?v.cl:K[1]*4,cc=v.zc?v.cc:K[2]*4,
   wym=v.fe?v.wk:v.wy,pr=v.pt?v.pr:0,
   ks=km=>v.l/Math.min(v.wi,km>0?v.ts/(km/2):Infinity),kc=km=>v.l/Math.min(v.wi,km>0?v.tc/km:Infinity),
   sez=km=>(cz+cl)*ks(km)+2*v.l*wym+2*v.l*pr,cal=km=>kc(km)*(cc+v.wy);
  const s=sez(v.km),c=cal(v.km),d=s-c,n=2*v.l;
  let prog=null;for(let k=1000;k<80000;k+=500){const a=sez(k)-cal(k),b=sez(k+500)-cal(k+500);if(a*b<0||(b===0&&a!==0)){prog=Math.round((k+500*a/(a-b))/500)*500;break}}
  const zawsze=sez(40000)-cal(40000)>0?'całoroczne tańsze przy każdym przebiegu':'dwa komplety tańsze przy każdym przebiegu';
  const l=[['Dwa komplety: opony ('+f1(ks(v.km))+' × zima + lato)',zl((cz+cl)*ks(v.km))],[(v.fe?'Wymiany kół':'Wymiany opon')+' ('+f1(n)+' × '+zl(wym)+')',zl(n*wym)]];
  if(pr>0)l.push(['Przechowalnia ('+f1(n)+' × '+zl(pr)+')',zl(n*pr)]);
  l.push(['Dwa komplety razem ('+lat(v.l)+')',zl(s)],['Całoroczne ('+lat(v.l)+')',zl(c)],['Całoroczne: komplety z montażem',f1(kc(v.km))+' kpl.'],['Różnica za '+lat(v.l),zl(Math.abs(d))+(Math.max(s,c)>0?' ('+f1(Math.abs(d)/Math.max(s,c)*100)+'%)':'')],
   ['Taniej wychodzą',d>=0?'całoroczne':'dwa komplety'],['Koszty równe przy',prog?'ok. '+prog.toLocaleString('pl-PL')+' km/rok':zawsze]);
  return{l:l.filter(x=>!/^0,00 zł/.test(x[1])),sk:(d>=0?'CAŁOROCZNE TAŃSZE O':'DWA KOMPLETY TAŃSZE O')+' ('+lat(v.l).toUpperCase()+')',sv:Math.abs(d),pod:v.zc?'Ceny: Twoje (wpisane ręcznie).':'Ceny: środkowa cena z oponeo.pl, 15.11.2026 (klasa '+['budżet','średnia','premium'][v.kl]+', 205/55 R16).'}},
 w:'sezonowe: komplety = lata ÷ min(wymiana po latach, trwałość ÷ (przebieg ÷ 2)); koszt = (zimowe + letnie) × komplety + 2 × lata × wymiana + 2 × lata × przechowalnia. Całoroczne: komplety = lata ÷ min(wymiana po latach, trwałość ÷ przebieg); koszt = komplety × (cena + montaż). Zużycie liczone proporcjonalnie. Różnica = sezonowe − całoroczne; procent = różnica ÷ droższa × 100',
 s:'Ceny opon 205/55 R16 za sztukę: mediana 6 ofert z oponeo.pl z 15.11.2026 – budżet (Dębica, Goodride, Kormoran): zimowe 268, letnie 225, całoroczne 252 zł; średnia (Kleber, Fulda, Hankook, Sava): 358 / 251 / 314 zł; premium (Michelin, Continental, Goodyear, Bridgestone): 420 / 338 / 397 zł. Wymiana 4 opon z wyważeniem ok. 160 zł (kb.pl 2026: 158 zł), przechowalnia ok. 150 zł za sezon (kb.pl). Producenci zalecają wymianę opon po ok. 5 latach, najpóźniej 10 lat od produkcji. Trwałość w km przykładowa. Liczymy tylko koszty. Bezpieczeństwo i warunki jazdy (góry, śnieg) mogą przesądzić o wyborze. To nie jest porada.'},
{id:'lpg',rel:['sto-km','tankowanie','opony'],krot:'Benzyna czy LPG',st:"Instalacja LPG – kiedy się zwraca",faq:[["Z jakich cen liczony jest przykład LPG?","Benzyna 6,20 zł/l i LPG 3,10 zł/l jak w filmie #6 (listopad 2026), bez kosztów przeglądów instalacji. Oszczędność: km ÷ 100 × (spalanie × cena) benzyny − to samo dla LPG."]],op:"^Zwrot",sl:"^(Benzyna|LPG) rocznie",t:'Benzyna czy LPG: kiedy instalacja się zwraca',k:'lpg gaz instalacja gazowa benzyna auto samochód zwrot',
 i:'Auto na gazie pali więcej, ale gaz jest tańszy od benzyny. Liczymy roczną oszczędność i kiedy instalacja się zwraca.',
 in:[{id:'km',l:'Ile km rocznie',v:'15000',u:''},{id:'sb',l:'Spalanie benzyny',v:'7',u:'l/100 km'},{id:'pb',l:'Cena benzyny (listopad 2026)',v:'6,20',u:'zł/l'},{id:'sg',l:'Spalanie LPG',v:'8,5',u:'l/100 km'},{id:'pg',l:'Cena LPG (listopad 2026)',v:'3,10',u:'zł/l'},{id:'c',l:'Koszt instalacji LPG',v:'3500',u:'zł'}],
 f:v=>{const b=v.km/100*v.sb*v.pb,g=v.km/100*v.sg*v.pg,s=b-g;return{l:[['Benzyna rocznie',zl(b)],['LPG rocznie',zl(g)],['Zwrot instalacji',s>0?yrs(v.c/s*12):'brak']],sk:'OSZCZĘDNOŚĆ/ROK',sv:s}},
 w:'km ÷ 100 × (spalanie × cena) benzyny − to samo dla LPG',s:'Ceny i spalanie to przykład. Cena benzyny 6,20 zł/l i LPG 3,10 zł/l jak w filmie #6 (listopad 2026) – dlatego wynik zgadza się z filmem. Bez kosztów przeglądów instalacji.'},
{id:'auto-czy-bilet',rel:['bilet-okresowy','dojazd','sto-km'],h1:"Auto czy bilet miesięczny: co taniej?",krot:'Auto czy bilet',st:"Auto czy bilet miesięczny – co taniej",sl:"^(Auto|Bilet) miesięcznie",t:'Auto czy komunikacja miejska: co taniej w mieście',k:'auto komunikacja bilet miesięczny autobus tramwaj metro parking miasto',
 i:'Auto czy bilet miesięczny? Liczymy tylko paliwo i parkowanie – auto wychodzi tu najtaniej, jak się da.',
 in:[{id:'km',l:'Ile km jeździsz autem w miesiącu',v:'500',u:''},{id:'sp',l:'Spalanie auta (Skoda Octavia 1.5 TSI, wg producenta)',v:'5,7',u:'l/100 km'},PALIWO,{id:'pk',l:'Parkowanie w miesiącu (płatna strefa w Warszawie, 2 h × 22 dni)',v:'217,80',u:'zł'},{id:'bil',l:'Bilet 30-dniowy komunikacji miejskiej w Warszawie (ZTM, strefa 1)',v:'110',u:'zł'}],
 f:v=>{const a=v.km/100*v.sp*v.pb+v.pk,d=a-v.bil;return{l:[['Auto miesięcznie',zl(a)],['Bilet miesięcznie',zl(v.bil)],['Różnica miesięcznie',zl(d)]],sk:d>=0?'AUTO DROŻSZE/ROK':'AUTO TAŃSZE/ROK',sv:Math.abs(d)*12}},
 w:'km ÷ 100 × spalanie × cena paliwa + parking − bilet',s:'Warszawa, ceny z 27.11.2026 (warszawa19115.pl): bilet 30-dniowy imienny ZTM strefa 1 – 110 zł; Strefa Płatnego Parkowania – 4,50 zł za 1. godzinę i 5,40 zł za 2. godzinę, czyli 2 h dziennie × 22 dni = 217,80 zł. Spalanie: Skoda Octavia 1.5 TSI – WLTP 5,2–5,7 l/100 km, przyjęto 5,7. Cena paliwa: średnia krajowa Pb95 (autocentrum.pl). 500 km w miesiącu – założenie. To nie jest porada.'},
{id:'podroz',rel:['booking','sto-km','auto-czy-bilet'],h1:"Auto, pociąg czy autobus: co taniej?",krot:'Podróż',tk:'Podróż: auto, pociąg czy autobus',st:"Auto, pociąg czy autobus – koszt podróży",faq:[["Dlaczego ceny biletów są tak różne?","Ceny są dynamiczne: w przykładzie ta sama trasa PKP kosztowała 81,50 zł wolniejszym IC albo 315,74 zł szybkim EIC za rodzinę 2+2 w jedną stronę (ebilet.intercity.pl, 28.11.2026). Wpisz ceny, które widzisz w sklepie."]],sl:"^(Auto: paliwo|Pociąg|Autobus)",nr:22,t:'Dojazd na święta: auto, pociąg czy FlixBus',k:'podróż dojazd na święta auto pociąg autobus flixbus pkp intercity bilet rodzina dzieci paliwo warszawa kraków trasa',
 i:'Przykład: Warszawa–Kraków na święta. Wpisz, ile osób jedzie – zobaczysz, co wyjdzie najtaniej.',
 in:[{id:'km',l:'Dystans w jedną stronę (Warszawa–Kraków)',v:'295',u:'km'},{id:'tz',l:'Jadę tam i z powrotem',v:'1',chk:true},{id:'sp',l:'Spalanie auta',v:'6,5',u:'l/100 km'},PALIWO,{id:'op',l:'Opłaty drogowe za cały wyjazd',v:'0',u:'zł'},{id:'dd',l:'Ilu dorosłych jedzie',v:'2',u:''},{id:'dz',l:'Ile dzieci jedzie (uczniowie, ulga 37%)',v:'2',u:''},
  {id:'wd',l:'Pociąg wolniejszy (IC): bilet dorosłego w jedną stronę',v:'25,00',u:'zł'},{id:'wk',l:'Pociąg wolniejszy (IC): bilet dziecka w jedną stronę',v:'15,75',u:'zł',h:'Dzieci do 4 lat w PKP Intercity jadą za darmo (ulga 100%), uczniowie mają 37% ulgi.'},
  {id:'bd',l:'Pociąg szybki (Express InterCity): bilet dorosłego w jedną stronę',v:'96,85',u:'zł'},{id:'bk',l:'Pociąg szybki (Express InterCity): bilet dziecka w jedną stronę',v:'61,02',u:'zł'},
  {id:'ad',l:'Autobus: bilet dorosłego w jedną stronę',v:'47,49',u:'zł'},{id:'ak',l:'Autobus: bilet dziecka w jedną stronę',v:'47,49',u:'zł'},{id:'ar',l:'Autobus: opłata za rezerwację (za kurs)',v:'3,99',u:'zł'}],
 f:v=>{const os=v.dd+v.dz;
  if(!(v.km>0)||!(v.sp>0)||!(v.pb>0)||!(os>=1))return{l:[],sk:'SPRAWDŹ DANE',sv:0,svt:'–',kol:'red',podKol:'red',pod:'Wpisz dystans, spalanie i cenę paliwa większe od zera oraz co najmniej jedną osobę.'};
  const L=v.tz?2:1,r2=x=>Math.round(x*100)/100,a=r2(v.km*L/100*v.sp*v.pb+v.op),w=r2((v.dd*v.wd+v.dz*v.wk)*L),p=r2((v.dd*v.bd+v.dz*v.bk)*L),b=r2((v.dd*v.ad+v.dz*v.ak+v.ar)*L),m=Math.min(a,w,p,b);
  const o=[['auto',a,'Auto: paliwo i opłaty','auta'],['pociąg wolniejszy',w,'Pociąg wolniejszy (IC)','pociągu wolniejszego'],['pociąg szybki',p,'Pociąg szybki (Express InterCity)','pociągu szybkiego'],['autobus',b,'Autobus (np. FlixBus)','autobusu']],n=o.find(x=>x[1]===m);
  const ln=o.map(x=>[x[2],zl(x[1]),x===n?'najtaniej':undefined]);
  o.filter(x=>x!==n).forEach(x=>{const d=r2(m-x[1]);ln.push(['Różnica: '+n[0]+' zamiast '+x[3],(d<0?'−':'')+zl(Math.abs(d))])});
  return{l:ln,sk:'NAJTAŃSZE: '+n[0].toUpperCase()+(L===2?', TAM I Z POWROTEM':', W JEDNĄ STRONĘ'),sv:m,svt:zl(m),kol:'green',pod:'Dla '+os+' os. najtaniej jest: '+n[0]+'. Wolniejszy pociąg jedzie dłużej: w przykładzie ok. 4 h 51 min tam i 3 h 57 min z powrotem. Szybki Express InterCity jedzie ok. 2 h 15 min. Auto liczymy bez parkingu i zużycia auta. Ceny biletów zmieniają się zależnie od kursu.'}},
 w:'auto: km × (2 przy podróży tam i z powrotem) ÷ 100 × spalanie × cena paliwa + opłaty; pociąg (wolniejszy IC albo szybki EIC): (dorośli × bilet dorosłego + dzieci × bilet dziecka) × kursy; autobus: (dorośli × bilet + dzieci × bilet dziecka + opłata za rezerwację) × kursy',s:'Ceny domyślne na 23.12 i 27.12, Warszawa–Kraków, 2 dorosłych i 2 dzieci (uczniowie z ulgą 37%, 2 klasa). Pociąg: PKP Intercity, ręczny odczyt z ebilet.intercity.pl z 28.11.2026 ok. 18:20 (ceny orientacyjne, dynamiczne): wolniejszy IC 81,50 zł za rodzinę w jedną stronę (tam IC 08:16, 4 h 51 min; z powrotem IC 15:52, 3 h 57 min; cena na osobę 25,00 zł dorosły i 15,75 zł dziecko jest przeliczona z tej łącznej kwoty przy ulgach 37%), szybki EIC 315,74 zł w jedną stronę (2 × 96,85 + 2 × 61,02; ok. 2 h 15 min). Autobus: FlixBus 44,99 zł (23.12) i 49,99 zł (27.12) za osobę, średnia 47,49 zł, bez zniżki dla dzieci (niepotwierdzona), opłata za rezerwację 3,99 zł, flixbus.pl (25.11.2026). Auto: 295 km trasą S7 (Google Maps), Pb95 średnio 5,80 zł/l (autocentrum.pl), 6,5 l/100 km. To nie jest porada.'},
{id:'cena-jednostkowa',rel:['opakowanie','obnizka','zamiennik','zappsy'],nowe:true,nazwaListy:'Czy promocja 2+1 się opłaca?',og:'promocja 2+1',t:'Czy promocja 2+1 się opłaca?',k:'promocja 2+1 3 za 2 1+1 druga sztuka −50% gratis cena za sztukę cena jednostkowa za kg litr opakowanie małe czy duże tabletki zmywarka porównanie sklep półka',sd:"Płacisz 39,98 zł za 3 sztuki – jedna wychodzi 13,33 zł zamiast 19,99 zł. Ale tylko, jeśli zużyjesz trzy. Sprawdź, czy promocja 2+1 się opłaca.",krot:'Czy promocja 2+1 się opłaca?',tk:'Czy promocja 2+1 się opłaca',st:"Czy promocja 2+1 się opłaca?",faq:[["Czy promocja 2+1 zawsze się opłaca?","Nie. Płacisz za dwie sztuki, a dostajesz trzy – ale zyskujesz tylko wtedy, gdy zużyjesz wszystkie trzy. Jeśli potrzebujesz jednej, wydajesz więcej, niż planowałeś."],["Czym się różni 2+1 od 3 za 2?","Niczym w liczeniu: w obu płacisz za dwie sztuki i bierzesz trzy. Jedna sztuka wychodzi o jedną trzecią taniej."],["Jak liczymy „drugą sztukę −50%”?","Płacisz za pierwszą sztukę całą cenę, a za drugą połowę. Za dwie sztuki płacisz półtorej ceny."],["Jak porównać dwa różne opakowania?","Kliknij „Porównaj dwa różne opakowania” na dole. Wpisz cenę i ilość z opakowania (np. 30 tabletek albo 500 g). Zobaczysz, które jest tańsze za sztukę, kilogram albo litr."]],sl:"^(Z promocją|Bez promocji)",
 i:'Wpisz cenę jednej sztuki i wybierz promocję. Zaznacz, ile sztuk naprawdę zużyjesz. Zobaczysz, ile płacisz i czy to się opłaca.',
 in:[{id:'c',l:'Cena jednej sztuki',v:'19,99',u:'zł',gdy:'po=0'},
  {id:'t',l:'Promocja',v:'1',opt:CJ_PROMO,duze:true,gdy:'po=0'},
  {id:'u',l:'Ile sztuk naprawdę zużyjesz',v:'3',opt:[['1','1'],['2','2'],['3','3'],['więcej','9']],duze:true,gdy:'po=0'},
  {id:'po',l:'Porównaj dwa różne opakowania',v:'0',chk:true,sek:true},
  ...CJ_PROD('a','Pierwsze opakowanie','Domol Extra Power 30 szt.','19,99','30'),...CJ_PROD('b','Drugie opakowanie','Domol All-In-One 40 szt.','23,49','40')],
 f:v=>{const r2=x=>Math.round(x*100)/100,bad=(m,z)=>({l:[],sk:'SPRAWDŹ DANE',sv:0,svt:'–',kol:'red',podKol:'red',pod:m,z});
  if(v.po){   // porównanie dwóch opakowań (zwinięte na dole)
   const it=[];
   for(const s of ['a','b']){const c=v['c'+s],q=v['q'+s];if(!(c>0&&q>0))return bad('Wpisz cenę i ilość dla obu opakowań.');
    const nm=String(v['n'+s]||'').trim()||(s==='a'?'Pierwsze opakowanie':'Drugie opakowanie'),J=CJ_JED[v['j'+s]]||CJ_JED[7];it.push({nm,c,q,J,u:c/q*J[2]})}
   if(it[0].J[3]!==it[1].J[3])return bad('Tych opakowań nie da się porównać: '+it.map(o=>o.nm+' ('+o.J[0]+')').join(', ')+'. Wybierz tę samą jednostkę – g i kg liczymy razem, ml i l też.',{a:'Nie da się porównać tych opakowań:',k:null,b:'mają różne jednostki (np. g i szt.).',kol:'red',p:''});
   const J=it[0].J,[win,run]=it[0].u<=it[1].u?[it[0],it[1]]:[it[1],it[0]],diff=r2(run.u-win.u);
   const l=it.map(o=>[o.nm+': cena za '+J[1],zl(o.u),o===win&&diff>0?'najtaniej':undefined]);
   l.push(['Różnica za '+J[1],zl(diff)]);
   const z=diff>0?{a:win.nm+' jest tańszy o',k:diff,b:'za '+J[1]+'.',kol:'green',p:''}:{a:'Za '+J[1]+' płacisz tyle samo:',k:zl(win.u),b:'',kol:'',p:''};
   return{l,sk:'TAŃSZE: '+win.nm.toUpperCase(),sv:r2(win.u),svt:zl(win.u)+' za '+J[1],kol:'green',pod:'Porównuj cenę za '+J[1]+', a nie cenę opakowania.',z}}
  const c=v.c,P=CJ_PR[v.t]||CJ_PR[1],u=v.u>=1?v.u:3;
  if(!(c>0))return bad('Wpisz cenę jednej sztuki.');
  const N=P.N,Z=r2(c*P.M),j=r2(Z/N),bez=r2(N*c),tyle=r2(Math.min(u,N)*c),wiecej=r2(Z-tyle),sz=N+' sztuki';
  const l=[['Cena jednej sztuki',zl(c)],['Promocja',P.nm+' (płacisz za '+String(P.M).replace('.',',')+' z '+N+' szt.)'],['Z promocją: '+sz,zl(Z)],['Bez promocji: '+sz,zl(bez)],['Jedna sztuka z promocją',zl(j)]];
  let z,pod,kol='green';
  if(u>=N){z={a:'Płacisz',k:zl(Z),b:'za '+sz+' – jedna wychodzi '+zl(j)+' zamiast '+zl(c)+'.',kol:'green',p:''};pod='Opłaca się tylko, jeśli naprawdę zużyjesz '+sz+'.'}
  else{l.push(['Bez promocji: '+u+' szt. (tyle zużyjesz)',zl(tyle)]);
   if(wiecej>0){l.push(['Wydasz więcej, niż planowałeś',zl(wiecej)]);z={a:'Potrzebujesz '+(u===1?'jednej':'dwóch')+'? Wydasz',k:zl(wiecej),b:'więcej, niż planowałeś.',kol:'red',p:''};kol='red';pod='Bez promocji kupisz '+u+' szt. za '+zl(tyle)+'.'}
   else{z={a:'Płacisz',k:zl(Z),b:'– tyle co za '+(u===1?'jedną sztukę':u+' sztuki')+' bez promocji, a resztę dostajesz gratis.',kol:'green',p:''};pod='Ta promocja nic nie kosztuje dodatkowo, nawet gdy zużyjesz '+u+' szt.'}}
  if(P.N===3)pod+=' Przy „3 za 2” z różnych produktów gratis jest zwykle najtańszy.';
  return{l,sk:'JEDNA SZTUKA Z PROMOCJĄ',sv:j,svt:zl(j),kol,pod,z}},
 w:'promocja 2+1 i 3 za 2: płacisz 2 × cena za 3 szt.; 1+1: 1 × cena za 2 szt.; druga −50%: 1,5 × cena za 2 szt.; jedna sztuka = zapłacona kwota ÷ liczba sztuk; gdy zużyjesz mniej sztuk, niż daje promocja: wydasz więcej = kwota promocji − (zużyte sztuki × cena). Porównanie opakowań: cena ÷ ilość (g i ml × 1000 na kg i l)',
 s:'Przykład: Domol Extra Power kapsułki do zmywarki 30 szt. – 19,99 zł, rossmann.pl, odczyt 28.11.2026. Promocja 2+1 to scenariusz przykładowy – nie mamy potwierdzonej takiej promocji w sklepie; sprawdź na półce. Porównanie opakowań: Domol Extra Power 30 szt. – 19,99 zł i Domol All-In-One 40 szt. – 23,49 zł (rossmann.pl, 28.11.2026). Cena z półki może się różnić od ceny w sklepie stacjonarnym. To nie jest porada.'},
{id:'allegro-smart',rel:['paczki','dostawa','promocja-start'],krot:'Allegro Smart!',tk:'Allegro Smart!: kiedy się zwraca?',st:"Allegro Smart! – kiedy się zwraca w zł",faq:[["Od jakiej kwoty jest darmowa dostawa ze Smart?","Od 49,90 zł u jednego sprzedającego (allegro.pl/smart, 25.11.2026); darmowe są też zwroty. Smart roczny kosztuje 59,90 zł, miesięczny 14,99 zł."]],sl:"^(Dostawy bez Smart|Smart roczny: koszt|Smart miesięczny przez)",op:"^Roczny zwraca się od",nr:23,t:'Allegro Smart!: przy ilu paczkach się zwraca',k:'allegro smart darmowa dostawa paczkomat inpost kurier zwroty abonament roczny miesięczny paczki zakupy',
 i:'Czy Allegro Smart! Ci się zwraca? Wpisz, ile paczek zamawiasz w roku i ile kosztuje dostawa bez Smart!.',
 in:[{id:'n',l:'Ile paczek zamawiasz w roku',v:'12',u:'',h:'Licz tylko zamówienia od 49,90 zł u jednego sprzedającego – dla nich Smart! daje darmową dostawę. Zwroty też są darmowe.'},{id:'k',l:'Dostawa bez Smart! (Paczkomat InPost)',v:'10,95',u:'zł',h:'Paczkomat InPost 10,95 zł, kurier ok. 14,99 zł.'},{id:'r',l:'Smart! roczny',v:'59,90',u:'zł'},{id:'m',l:'Smart! miesięczny',v:'14,99',u:'zł/mies.'},{id:'mm',l:'Ile miesięcy w roku masz plan miesięczny',v:'12',u:''}],
 f:v=>{if(!(v.k>0)||!(v.r>=0)||!(v.m>=0)||v.mm>12||v.n<0)return{l:[],sk:'SPRAWDŹ DANE',sv:0,svt:'–',kol:'red',podKol:'red',pod:'Wpisz koszt dostawy większy od zera, ceny Smart i liczbę miesięcy od 0 do 12.'};
  const r2=x=>Math.round(x*100)/100,dost=r2(v.n*v.k),dr=r2(v.r-dost),mie=r2(v.m*v.mm),dm=r2(mie-dost),pr=Math.ceil(v.r/v.k-1e-9),pm=Math.ceil(v.m/v.k-1e-9),zn=x=>(x<0?'−':x>0?'+':'')+zl(Math.abs(x));
  return{l:[['Dostawy bez Smart w roku',zl(dost)],['Smart roczny: koszt w roku',zl(v.r)],['Różnica: Smart roczny zamiast dostaw',zn(dr)],['Smart miesięczny przez '+f1(v.mm)+' mies.',zl(mie)],['Różnica: Smart miesięczny zamiast dostaw',zn(dm)],['Roczny zwraca się od paczki nr',String(pr)],['Miesięczny: paczek w miesiącu, by się zwrócił',String(pm)]],sk:'RÓŻNICA: SMART ROCZNY ZAMIAST DOSTAW',sv:dr,svt:zn(dr),kol:dr<0?'green':dr>0?'red':undefined,pod:dr<0?'Roczny Smart zwraca się już przy '+pr+'. paczce w roku.':dr>0?'Przy tej liczbie paczek roczny Smart się nie opłaca – próg to '+pr+' paczek.':'Koszt taki sam.'}},
 w:'dostawy = paczki × koszt dostawy; różnica rocznego = cena rocznego − dostawy; miesięczny = cena × miesiące; próg rocznego = cena rocznego ÷ koszt dostawy (w górę); próg miesięcznego = cena miesięcznego ÷ koszt dostawy (w górę)',s:'Ceny z Allegro Pomoc (allegro.pl/smart): Smart! 59,90 zł rocznie i 14,99 zł miesięcznie, Paczkomat InPost bez Smart 10,95 zł, darmowa dostawa od 49,90 zł u jednego sprzedającego. Promocje roczne bywają tańsze. Ceny w polach domyślnych (stan na 29.11.2026): Smart! roczny 59,90 zł, miesięczny 14,99 zł, Paczkomat InPost bez Smart 10,95 zł (Allegro Pomoc). To nie jest porada.'},
{id:'pizza',rel:['frytki','airfryer','dostawa'],kosz:true,krot:'Pizza: Pyszne.pl, aplikacja czy dom',reset:true,st:"Pizza: Pyszne.pl, aplikacja sieci czy w domu?",lk:['/promocje-pizza/','Sprawdź promocje na pizzę dziś →'],faq:[["Czy w Pyszne.pl pizza jest droższa?","W przykładzie z listopada 2026 te same 2 duże margherity kosztowały w Pyszne.pl 93,94 zł, a w aplikacji sieci 89,96 zł. Pyszne.pl dolicza opłatę za usługę (w tym przykładzie 2,99 zł; w Pyszne.pl to 4,5% zamówienia, najwyżej 2,99 zł), aplikacja sieci – opakowanie 3,98 zł. Razem 96,93 zł wobec 93,94 zł, czyli w Pyszne.pl o 2,99 zł więcej za zamówienie. Ceny w Pyszne.pl i w aplikacji różnią się między lokalami – wpisz swoje z koszyka."],["Ile kosztuje pizza zrobiona w domu?","2 duże margherity: składniki 14,36 zł (mąka 500 g, drożdże 30 g, passata ok. 190 g, 2 mozzarelle po 125 g, oliwa ok. 35 ml; ceny regularne Frisco.pl) + prąd 1,10 zł (1,0 kWh × 1,10 zł/kWh – założenie, nie pomiar) = 15,46 zł, czyli ok. 7,73 zł za pizzę. Bez soli, cukru i oregano (koszt pomijalny) i bez Twojego czasu."],["Skąd ceny składników i jak często je sprawdzamy?","Z Frisco.pl – ceny regularne (bez promocji) pięciu produktów, z których liczymy użytą część opakowania. Sprawdzamy je automatycznie raz w tygodniu; jeśli cena się zmieni, zmienia się też wartość domyślna pola „składniki”. Ceny pizz w Pyszne.pl i w aplikacji wpisujemy ręcznie."],["Czy kalkulator uwzględnia promocje?","Nie – liczy ceny regularne z koszyka. Promocja (np. „2 pizze w cenie 1” w aplikacji) potrafi zmienić wynik: wpisz wtedy cenę po promocji. Aktualne promocje z regulaminów sieci są na stronie „Promocje na pizzę dziś”."]],sl:"rocznie$",t:'Pizza: Pyszne.pl, aplikacja sieci czy w domu',k:'pizza pyszne glovo uber eats aplikacja domino\'s dominos pizza hut t-pizza telepizza dostawa jedzenia zamówienie opłata za usługę pizza domowa margherita składniki frisco',
 i:'Ta sama pizza: z Pyszne.pl albo Glovo, z aplikacji sieci czy zrobiona w domu – co wyjdzie taniej przez rok?',
 in:[{id:'pp',l:'Pyszne.pl / Glovo: cena pizz w koszyku',v:'93,94',u:'zł'},{id:'po',l:'Pyszne.pl / Glovo: opłata za usługę (z koszyka)',v:'2,99',u:'zł',h:'Przepisz z podsumowania koszyka w Pyszne.pl lub Glovo.'},{id:'pd',l:'Pyszne.pl / Glovo: dostawa',v:'0',u:'zł'},{id:'ap',l:'Aplikacja sieci: cena pizz',v:'89,96',u:'zł'},{id:'ao',l:'Aplikacja sieci: opakowanie',v:'3,98',u:'zł'},{id:'ad',l:'Aplikacja sieci: dostawa',v:'0',u:'zł'},{id:'ds',l:'W domu: składniki',v:'14,36',u:'zł'},{id:'de',l:'W domu: prąd',v:'1,10',u:'zł'},{id:'n',l:'Ile razy w miesiącu zamawiasz',v:'1',u:''}],
 f:v=>{const r2=x=>Math.round(x*100+1e-9)/100,zn=x=>(x<0?'−':x>0?'+':'')+zl(Math.abs(x)),
   op=r2(v.po),P=r2(v.pp+op+v.pd),A=r2(v.ap+v.ao+v.ad),D=r2(v.ds+v.de),k=v.n*12,
   Pr=r2(P*k),Ar=r2(A*k),Dr=r2(D*k),da=r2(Ar-Pr),dd=r2(Dr-Pr);
  return{l:[['Pyszne.pl / Glovo: opłata za usługę',zl(op)],['Pyszne.pl / Glovo: jedno zamówienie',zl(P)],['Aplikacja sieci: jedno zamówienie',zl(A)],['W domu: jedno zamówienie',zl(D)],['Zamówień w roku',f1(k)],
   ['Pyszne.pl / Glovo rocznie',zl(Pr)],['Aplikacja sieci rocznie',zl(Ar)],['W domu rocznie',zl(Dr)],
   ['Różnica rocznie: aplikacja zamiast Pyszne.pl',zn(da)],['Różnica rocznie: dom zamiast Pyszne.pl',zn(dd)]],
   sk:'RÓŻNICA ROCZNIE: DOM ZAMIAST PYSZNE.PL',sv:Math.abs(dd),svt:zn(dd),kol:dd<=0?'green':'red',pod:'Ceny z przykładowego lokalu, listopad 2026. Wpisz swoje.'}},
 w:'Pyszne.pl / Glovo = pizze + opłata za usługę (kwota z podsumowania koszyka) + dostawa; aplikacja sieci = pizze + opakowanie + dostawa; w domu = składniki + prąd; rocznie = jedno zamówienie × zamówienia w miesiącu × 12; różnica = koszt rocznie opcji − koszt rocznie Pyszne.pl (minus = taniej)',s:'Ceny pizz: 2 duże margherity z przykładowego lokalu sieci, zrzuty koszyka z 26.11.2026 – Pyszne.pl 93,94 zł + opłata za usługę 2,99 zł (w Pyszne.pl to 4,5% zamówienia, najwyżej 2,99 zł; kwotę przepisz z koszyka), dostawa 0 zł; aplikacja sieci 89,96 zł + opakowanie 3,98 zł, dostawa 0 zł; ceny regularne, bez promocji. W domu: składniki na 2 pizze wg przepisu imagazine.pl („Najlepsza pizza na świecie”) – mąka SARITA wrocławska typ 500 1 kg (500 g), drożdże LALLEMAND świeże 100 g (30 g), passata DAWTONA klasyczna 690 g (ok. 190 g), 2 × mozzarella BUONA 125 g, oliwa MAKŁOWICZ I SYNOWIE extra vergine 0,5 l (ok. 35 ml); ceny regularne Frisco.pl; koszt = użyta część opakowania × cena, każda pozycja zaokrąglona do grosza; bez soli, cukru i oregano. Prąd: 1,0 kWh na wypiek (założenie jak w kalkulatorze „Airfryer czy piekarnik”, nie pomiar) × 1,10 zł/kWh. Ceny w polach domyślnych (stan na 29.11.2026): składniki na 2 pizze 14,36 zł (Frisco.pl, ceny regularne: mąka, drożdże, passata, 2 mozzarelle, oliwa). To nie jest porada.'},
{id:'opakowanie',rel:['cena-jednostkowa','kapsulki-czy-proszek','zamiennik'],h1:"Małe czy duże opakowanie: co taniej?",krot:'Opakowanie: małe czy duże',tk:'Tabletki do zmywarki: małe czy duże?',st:"Małe czy duże opakowanie – cena za sztukę",faq:[["Dlaczego porównywać cenę za sztukę, a nie za opakowanie?","Opakowania mają różną ilość, więc cena za jednostkę = cena ÷ ilość. Dopłata za dodatkowe sztuki = (cena 2 − cena 1) ÷ (ilość 2 − ilość 1)."]],sl:"koszt rocznie$",nr:24,t:'Opakowanie małe czy duże: cena za sztukę',k:'opakowanie małe duże rodzinne cena za sztukę kg litr tabletki kapsułki do zmywarki finish rossmann jednostka porównanie',
 i:'Które opakowanie jest naprawdę tańsze? Wpisz cenę i ilość dwóch opakowań tego samego produktu.',
 in:[{id:'c1',l:'Finish 39 szt.: cena',v:'74,99',u:'zł',opc:true},{id:'q1',l:'Finish 39 szt.: ilość',v:'39',u:'szt./kg/l',opc:true},{id:'c2',l:'Finish 55 szt.: cena',v:'79,99',u:'zł',opc:true},{id:'q2',l:'Finish 55 szt.: ilość',v:'55',u:'szt./kg/l',opc:true},{id:'c3',l:'Finish Plus 35 szt.: cena',v:'74,99',u:'zł',opc:true},{id:'q3',l:'Finish Plus 35 szt.: ilość',v:'35',u:'szt./kg/l',opc:true},{id:'z',l:'Ile zużywasz w roku (1 kapsułka dziennie = 365)',v:'365',u:'szt./kg/l'}],
 f:v=>{const r2=x=>Math.round(x*100)/100,zn=x=>(x<0?'−':'')+zl(Math.abs(x)),it=[[v.c1,v.q1],[v.c2,v.q2],[v.c3,v.q3]].map((x,i)=>({n:i+1,c:x[0],q:x[1]})).filter(x=>x.c>0&&x.q>0).map(x=>({...x,u:x.c/x.q,r:x.c/x.q*v.z}));
  if(it.length<2||!(v.z>0))return{l:[],sk:'SPRAWDŹ DANE',sv:0,svt:'–',kol:'red',podKol:'red',pod:'Wpisz cenę i ilość przynajmniej dwóch opakowań oraz zużycie w roku.'};
  const best=it.reduce((a,b)=>b.u<a.u?b:a),l=[];
  it.forEach(x=>{l.push([OPAK_NAZ[x.n-1]+': cena za sztukę',zl(x.u),x===best?'najtaniej':undefined]);l.push([OPAK_NAZ[x.n-1]+': koszt rocznie',zl(r2(x.r))])});
  it.filter(x=>x!==best).forEach(x=>l.push(['Różnica: '+OPAK_NAZ[best.n-1]+' zamiast '+OPAK_NAZ[x.n-1]+', rocznie',zn(r2(best.r-x.r))]));
  const p=it.find(x=>x.n===1),s=it.find(x=>x.n===2);
  if(p&&s&&s.q>p.q)l.push(['Dopłata za każdą dodatkową sztukę ('+OPAK_NAZ[1]+' zamiast '+OPAK_NAZ[0]+')',zl((s.c-p.c)/(s.q-p.q))]);
  const d=p?r2(best.r-p.r):0;
  return{l,sk:best.n===1||!p?'NAJTAŃSZE: OPAKOWANIE '+best.n:'RÓŻNICA ROCZNIE: OPAKOWANIE '+best.n+' ZAMIAST 1',sv:d,svt:best.n===1||!p?zl(best.u)+' za sztukę':zn(d),kol:'green',pod:'Najtaniej za sztukę: '+OPAK_NAZ[best.n-1]+' ('+zl(best.u)+'). Porównuj cenę za sztukę, kg lub litr, nie cenę opakowania.'}},
 w:'cena za jednostkę = cena ÷ ilość; koszt rocznie = cena za jednostkę × zużycie; różnica = koszt najtańszego − koszt opakowania; dopłata = (cena 2 − cena 1) ÷ (ilość 2 − ilość 1)',s:'Ceny domyślne (Rossmann.pl, Finish Ultimate Lemon 39 szt. 74,99 zł i 55 szt. 79,99 zł, Finish Ultimate Plus Lemon 35 szt. 74,99 zł; ceny regularne, nie promocyjne). Zużycie 365 szt. = 1 kapsułka dziennie. Ceny w polach domyślnych (stan na 29.11.2026): Finish Ultimate Lemon 39 szt. 74,99 zł i 55 szt. 79,99 zł, Finish Ultimate Plus Lemon 35 szt. 74,99 zł (Rossmann.pl, ceny regularne). To nie jest porada.'},
{id:'lek-dawka',rel:['zamiennik','opakowanie','cena-jednostkowa'],h1:"Ten sam lek: które opakowanie najtańsze?",krot:'Lek: cena za tabletkę',tk:'Paracetamol zwykły czy musujący',st:"Cena za tabletkę – leki, apteka, kuracja",faq:[["Dlaczego musujący paracetamol wychodzi drożej?","Przykład z 24.11.2026: na sztukę 0,15 / 0,46 / 0,76 zł, za 12 szt. 1,79 / 5,50 / 9,15 zł (apteki internetowe; w stacjonarnych drożej)."]],sl:": kuracja",nr:19,t:'Lek: cena za tabletkę i za kurację',k:'paracetamol apap efferalgan tabletki musujące lek apteka cena za sztukę kuracja opakowanie ibuprofen ból gorączka',
 i:'Ten sam lek w różnych opakowaniach: ile kosztuje jedna tabletka i cała kuracja? (Cena 0 = pomijamy.)',
 in:[{id:'ac',l:'Paracetamol Zentiva (20 szt.): cena opakowania',v:'2,99',u:'zł',opc:true},{id:'as',l:'Paracetamol Zentiva (20 szt.): liczba sztuk',v:'20',u:'szt.',opc:true},{id:'bc',l:'Apap (24 szt.): cena opakowania',v:'10,99',u:'zł',opc:true},{id:'bs',l:'Apap (24 szt.): liczba sztuk',v:'24',u:'szt.',opc:true},{id:'cc',l:'Efferalgan musujący (16 szt.): cena opakowania',v:'12,20',u:'zł',opc:true},{id:'cs',l:'Efferalgan musujący (16 szt.): liczba sztuk',v:'16',u:'szt.',opc:true},{id:'k',l:'Ile tabletek na kurację',v:'12',u:'szt.'}],
 f:v=>{const N=['Paracetamol Zentiva','Apap','Efferalgan musujący'],it=[[v.ac,v.as],[v.bc,v.bs],[v.cc,v.cs]].map((x,i)=>({n:N[i],c:x[0],s:x[1]})).filter(x=>x.c>0&&x.s>0);
  if(!it.length||!(v.k>0))return{l:[],sk:'SPRAWDŹ DANE',sv:0,svt:'–',kol:'red',podKol:'red',pod:'Wpisz cenę i liczbę sztuk przynajmniej jednego opakowania oraz liczbę tabletek na kurację.'};
  it.forEach(x=>{x.p=x.c/x.s;x.u=Math.round(x.c*v.k/x.s*100+1e-9)/100});
  const l=[];it.forEach(x=>{l.push([x.n+': za 1 szt.',zl(x.p)]);l.push([x.n+': kuracja '+f1(v.k)+' szt.',zl(x.u)])});
  if(it.length<2)return{l,sk:'KURACJA',sv:it[0].u,svt:zl(it[0].u),pod:'Dodaj drugie opakowanie, żeby porównać.'};
  const mn=it.reduce((a,b)=>b.u<a.u?b:a),mx=it.reduce((a,b)=>b.u>a.u?b:a),d=Math.round((mx.u-mn.u)*100)/100;
  return{l,sk:'RÓŻNICA ZA KURACJĘ',sv:d,svt:(d>0?'+':'')+zl(d),kol:d>0?'red':'green',pod:d>0&&mn.u>0?'Kuracja: '+mx.n+' kosztuje '+f2(mx.u/mn.u)+' razy więcej niż '+mn.n+' (najtaniej). Porównuj tylko leki z tą samą substancją i dawką.':'Ceny kuracji są takie same.'}},
 w:'cena za 1 szt. = cena opakowania ÷ liczba sztuk; kuracja = cena za 1 szt. × liczba tabletek (zaokrąglona do grosza); różnica = najdroższa kuracja − najtańsza; „razy” = najdroższa ÷ najtańsza',
 s:'Najniższe ceny z aptek internetowych, sprawdzone 24.11.2026: Paracetamol Zentiva 500 mg 20 szt. 2,99 zł (doz.pl), Apap 500 mg 24 tabl. powl. od 10,99 zł i Efferalgan 500 mg 16 tabl. musujących od 12,20 zł (gdziepolek.pl; w aptekach stacjonarnych drożej). Na sztukę: 0,15 / 0,46 / 0,76 zł; 12 szt.: 1,79 / 5,50 / 9,15 zł; 9,15 ÷ 1,79 = 5,11. Dawkowanie dla dorosłych: 500–1000 mg co 4–6 h, maks. 3 g na dobę (ChPL), zgodnie z ulotką. Ceny się zmieniają. Ceny w polach domyślnych (stan na 24.11.2026): Paracetamol Zentiva 500 mg 20 szt. 2,99 zł (DOZ.pl), Apap 500 mg 24 szt. od 10,99 zł i Efferalgan 500 mg 16 szt. od 12,20 zł (gdziepolek.pl). To nie jest porada medyczna.'},
{id:'zamiennik',rel:['lek-dawka','cena-jednostkowa','opakowanie'],h1:"Zamiennik leku: ile oszczędzisz?",krot:'Zamiennik leku',st:"Zamiennik leku – ile oszczędzasz w zł",faq:[["Czym jest zamiennik leku?","To lek z tą samą substancją czynną; w aptece poproś o zamiennik. Procent taniej = (marka − zamiennik) ÷ marka × 100. Ceny przykładowe z lekinfo24.pl i gdziepolek.pl, listopad 2026."]],nr:3,t:'Zamiennik leku: ile oszczędzasz',k:'lek leki apteka zamiennik generyk ibuprofen paracetamol krople przeziębienie',
 i:'Porównaj lek znanej marki z zamiennikiem o tej samej substancji i dawce. Wpisz ceny ze swojej apteki.',
 in:[{id:'m',l:'Cena leku znanej marki',v:'49,50',u:'zł'},{id:'z',l:'Cena zamiennika',v:'11,30',u:'zł'},{id:'n',l:'Ile opakowań w roku',v:'2',u:''}],
 pre:[['ibuprofen 200 mg · 50 tabl.',{m:'49,50',z:'11,30'}],['krople do nosa 0,1% · 10 ml',{m:'26,59',z:'13,79'}]],
 f:v=>{const d=v.m-v.z;return{l:[['Taniej za opakowanie',zl(d)],['Taniej o',v.m>0?f1(d/v.m*100)+'%':'–']],sk:'OSZCZĘDNOŚĆ/ROK',sv:d*v.n}},
 w:'(marka − zamiennik) ÷ marka × 100 = ile procent taniej',s:'Źródła cen: lekinfo24.pl i gdziepolek.pl, listopad 2026 (ceny przykładowe, w Twojej aptece mogą być inne). W aptece poproś o zamiennik. To nie jest porada medyczna.'},
{id:'abonament',rel:['podzial-abonamentu','promocja-start','telefon'],h1:"Abonament komórkowy: ile przepłacasz?",krot:'Abonament komórkowy',st:"Abonament komórkowy – ile przepłacasz",faq:[["Dlaczego ceny abonamentu po okresie umowy mogą wzrosnąć?","Ceny w przykładzie są po rabatach za e-fakturę i zgody; po okresie umowy mogą wzrosnąć. Koszt = abonament × miesiące + aktywacja."]],sl:"^Koszt oferty",t:'Abonament telefonu: ile płacisz za markę',k:'abonament telefon komórkowy internet gb operator play virgin mobile umowa aktywacja sieć',
 i:'Porównaj dwie oferty abonamentu. Zobaczysz, ile zostaje w kieszeni przez całą umowę.',
 in:[{id:'aa',l:'Play Oferta S: abonament',v:'45',u:'zł/mies.'},{id:'ak',l:'Play Oferta S: aktywacja',v:'50',u:'zł'},{id:'am',l:'Play Oferta S: liczba miesięcy',v:'24',u:''},{id:'ba',l:'Virgin Mobile S: abonament',v:'20',u:'zł/mies.'},{id:'bk',l:'Virgin Mobile S: aktywacja',v:'30',u:'zł'},{id:'bm',l:'Virgin Mobile S: liczba miesięcy',v:'24',u:''}],
 pre:[['Play S vs Virgin Mobile S',{aa:'45',ak:'50',am:'24',ba:'20',bk:'30',bm:'24'}]],
 f:v=>{const A=v.aa*v.am+v.ak,B=v.ba*v.bm+v.bk,d=A-B,tan=d>=0?'Virgin Mobile S':'Play Oferta S',pr=(d>=0?A:B)>0?f1(Math.abs(d)/(d>=0?A:B)*100)+'%':'–';return{l:[['Koszt oferty Play S ('+f1(v.am)+' mies.)',zl(A)],['Koszt oferty Virgin Mobile S ('+f1(v.bm)+' mies.)',zl(B)],['Taniej: '+tan+' o',pr]],sk:v.am===v.bm?'RÓŻNICA ZA '+f1(v.am)+' MIES.':'RÓŻNICA ZA OKRES UMOWY',sv:Math.abs(d)}},
 w:'abonament × miesiące + aktywacja; różnica = koszt A − koszt B; procent = różnica ÷ droższa oferta × 100',s:'Ceny z listopada 2026, przykładowe: Play Oferta S (umowa 24 mies.) i Virgin Mobile S (bez umowy terminowej), ceny po rabatach za e-fakturę i zgody, bez telefonu. Virgin Mobile to marka Play (ta sama sieć). Po okresie umowy ceny mogą wzrosnąć. Ceny w polach domyślnych (stan na 24.11.2026): Play Oferta S 45 zł/mies. (aktywacja 50 zł), Virgin Mobile S 20 zł/mies. (aktywacja 30 zł). To nie jest porada.'},
{id:'booking',nowe:true,nazwaListy:'Booking.com czy bezpośrednio?',og:'nocleg',krot:'Booking.com czy bezpośrednio',tk:'Booking.com czy bezpośrednio?',t:'Booking.com czy bezpośrednio? Ile naprawdę zapłacisz za nocleg',st:"Booking.com czy bezpośrednio: ile różnicy?",
 sd:"Ten sam dom na tydzień: 11 000 zł na Booking.com, 6 800 zł bezpośrednio. Wpisz dwie ceny i zobacz, ile zapłacisz mniej – i co sprawdzić przed zaliczką.",
 k:'booking booking.com rezerwacja bezpośrednio nocleg dom apartament ferie wakacje prowizja zaliczka oszustwa noclegi cena bezpośrednio telefon do obiektu',
 faq:[["Czy rezerwacja bezpośrednio zawsze jest tańsza?","Nie. W przykładzie z filmu ten sam dom na tydzień kosztował ok. 11 000 zł na Booking.com i 6 800 zł bezpośrednio, czyli 38% mniej – ale to jeden przykład z kwietnia 2026. Booking.com często daje darmowe odwołanie i pomoc, gdy coś pójdzie źle; przy rezerwacji bezpośredniej zapytaj, co jest w cenie i na jakich warunkach można zrezygnować."],["Czy obiekt może legalnie dać niższą cenę poza Booking.com?","Tak. Według Komisji Europejskiej (DMA) obiekty w UE mogą od lipca 2024 oferować niższą cenę poza Booking.com."],["Jak nie dać się oszukać przy zaliczce?","Zanim wpłacisz, znajdź obiekt w mapach i opiniach i zadzwoń na numer z jego oficjalnej strony. Presja czasu („zapłać w godzinę, bo anulujemy”) to sygnał ostrzegawczy (CERT Polska, gov.pl). Podejrzaną stronę zgłoś na incydent.cert.pl."]],
 sl:"^(Booking|Bezpośrednio)",rel:['podroz','ferie','wyjazd'],
 i:'Wpisz cenę z Booking.com i cenę od właściciela. Zobaczysz, ile zapłacisz mniej.',
 in:[{id:'b',l:'Cena na Booking.com (dom na tydzień)',v:'11 000',u:'zł'},{id:'d',l:'Cena bezpośrednio u właściciela',v:'6 800',u:'zł'},
  {id:'pk',l:'Pokaż prowizję Booking.com',v:'0',chk:true},{id:'pr',l:'Prowizja Booking.com',v:'15',u:'%',gdy:'pk',h:'Obiekty oddają Booking.com zwykle 10–25% ceny (serwisy branżowe). Zapytaj w obiekcie.'}],
 f:v=>{const r0=x=>Math.round(x*100)/100,zk=x=>r0(x).toLocaleString('pl-PL',{maximumFractionDigits:2})+' zł';
  if(!(v.b>0&&v.d>=0))return{l:[],sk:'SPRAWDŹ DANE',sv:0,svt:'–',kol:'red',podKol:'red',pod:'Wpisz obie ceny: na Booking.com (większą od zera) i bezpośrednio.'};
  const df=r0(v.b-v.d),pc=Math.round(Math.abs(df)/v.b*100),kom=r0(v.b*(v.pr||0)/100);
  const l=[['Booking.com',zl(v.b)],['Bezpośrednio u właściciela',zl(v.d)],[df>=0?'Taniej bezpośrednio o':'Drożej bezpośrednio o',zl(Math.abs(df))+(pc?' ('+(df>=0?'−':'+')+pc+'%)':'')]];
  let p='';if(v.pk&&df>0)p='Prowizja '+f1(v.pr)+'% od '+zk(v.b)+' to ok. '+zk(kom)+'. '+(df>kom?'Różnica większa niż typowa prowizja – zapytaj, co jest w cenie.':'Różnica mieści się w typowej prowizji.');
  let z;
  if(df>0)z={a:'',k:zk(df),b:'mniej bezpośrednio (−'+pc+'%) – zanim wpłacisz zaliczkę, sprawdź obiekt.',kol:'green',p};
  else if(df<0)z={a:'',k:zk(-df),b:'więcej bezpośrednio (+'+pc+'%) – na Booking.com wyjdzie taniej.',kol:'red',p:''};
  else z={a:'Obie ceny są takie same.',k:null,b:'',kol:'',p:''};
  return{l,sk:df>=0?'BEZPOŚREDNIO TAŃSZE O':'BEZPOŚREDNIO DROŻSZE O',sv:Math.abs(df),svt:zl(Math.abs(df)),kol:df>0?'green':df<0?'red':'',z,pod:''}},
 w:'różnica = cena na Booking.com − cena bezpośrednio; procent = różnica ÷ cena na Booking.com × 100; prowizja (opcjonalnie) = cena na Booking.com × prowizja %',
 s:'Przykład z odcinka #26: dom na tydzień, ceny z kwietnia 2026 (Paweł szukał w kwietniu, pobyt w maju) – ok. 11 000 zł na Booking.com i 6 800 zł bezpośrednio u właściciela; bez nazwy obiektu i miejsca, więc nie do sprawdzenia – to przykład z życia, nie dowód. Prowizja Booking.com: zwykle 10–25%, średnio ok. 15% – źródła branżowe (PriceLabs, Hostfully, Guesty), nie oficjalny cennik Booking.com. Obiekty w UE mogą od lipca 2024 dawać niższą cenę poza Booking.com (Komisja Europejska, DMA). Oszustwa przy rezerwacjach: gov.pl (Ministerstwo Cyfryzacji), CERT Polska – incydent.cert.pl. To nie jest porada.'},
{id:'paczki',nowe:true,nazwaListy:'Paczka na święta: automat, punkt czy kurier?',og:'paczka na święta',krot:'Paczka: automat, punkt czy kurier',tk:'Paczka na święta: automat, punkt czy kurier?',t:'Paczka na święta: automat, punkt czy kurier?',st:"Paczka na święta: automat, punkt czy kurier",
 sd:"Paczka 5 kg: od 15,49 zł w automacie do 33,29 zł kurierem z domu. Wpisz wagę i wysokość kartonu – zobaczysz najtańszą opcję.",
 k:'paczka na święta wysyłka paczki paczkomat inpost orlen paczka dpd poczta polska kurier nadanie cennik karton gabaryt wigilia prezenty',
 faq:[["Dlaczego wysokość kartonu zmienia cenę?","Skrytki w automatach mają różną wysokość: do 8, do 19 i do 41 cm (gabaryty A, B, C w InPost; S, M, L w ORLEN Paczka). Karton 20 cm to już największa skrytka, a do 19 cm w automacie zapłacisz nawet 2 zł mniej. Wysokość mierz razem z opakowaniem."],["Ile kosztuje kurier z domu?","W przykładzie z odcinka (5 kg, karton 20 cm): kurier InPost 25,49 zł + 7,80 zł za podjazd = 33,29 zł, DPD z odbiorem z domu 26,99 zł (do punktu) albo 31,00 zł (pod adres). Nadanie w automacie ORLEN Paczka: 15,49 zł."],["Do kiedy nadać paczkę przed Wigilią?","Wigilia w 2026 roku to czwartek, dzień wolny od pracy. Terminy nadania przed świętami przewoźnicy zwykle podają w grudniu – sprawdź komunikat swojego przewoźnika i nie zostawiaj paczki na ostatnie dni."]],
 sl:"^(ORLEN|DPD|Poczta|Paczkomat|Kurier)",rel:['dostawa','allegro-smart','obnizka'],
 i:'Wpisz wagę paczki i wysokość kartonu. Zobaczysz najtańszą opcję i różnicę do kuriera z domu.',
 in:[{id:'w',l:'Waga paczki',v:'5',u:'kg'},{id:'h',l:'Wysokość kartonu (razem z opakowaniem)',v:'20',u:'cm',h:'Do 19 cm paczka zmieści się w mniejszej skrytce – taniej. Zakładamy karton do 38 × 60 cm.'},
  {id:'k',l:'Kurier ma odebrać paczkę z domu',v:'0',opt:[['nie','0'],['tak','1']],duze:true}],
 f:v=>{const r0=x=>Math.round(x*100)/100,bad=m=>({l:[],sk:'SPRAWDŹ DANE',sv:0,svt:'–',kol:'red',podKol:'red',pod:m});
  if(!(v.w>0&&v.h>0))return bad('Wpisz wagę paczki i wysokość kartonu – obie większe od zera.');
  if(v.w>25||v.h>41)return bad('Kalkulator liczy paczki do 25 kg i kartony do 41 cm wysokości. Większe wyceń u przewoźnika.');
  const tr=(w,t)=>{const x=t.find(a=>w<=a[0]);return x?x[1]:null},
   O=(w,h)=>{const g=h<=8?0:h<=19?1:2,pa=h<=30?[[1,15],[2,17],[5,20],[10,26]]:[[1,17.2],[2,19.2],[5,22.2],[10,28.2]],
    L=[['ORLEN Paczka (automat)',w<=20?[13.49,14.49,15.49][g]:null,0],
     ['DPD (punkt → punkt)',tr(w,[[.5,12.99],[1,13.99],[3,15.99],[5,17.99],[10,21.99],[20,26.99]]),0],
     ['Poczta Polska (ekonom.)',tr(w,pa),0],
     ['Paczkomat InPost',w<=25?[16.49,18.49,20.49][g]:null,0],
     ['Kurier InPost (z domu)',w<=25?r0([19.49,20.49,25.49][g]+7.80):null,1],
     ['DPD kurier (z domu → punkt)',tr(w,[[.5,21.98],[1,22.98],[3,24.98],[5,26.99],[10,30.98],[20,35.98]]),1],
     ['DPD kurier (z domu → adres)',tr(w,[[.5,24.99],[1,25.99],[3,27.99],[5,31.00],[10,34.99],[20,39.99],[25,44.99]]),1]];
    return L.filter(x=>x[1]!=null).map(x=>({n:x[0],p:x[1],d:x[2]}))},
   A=O(v.w,v.h).sort((a,b)=>a.p-b.p),au=A.filter(x=>!x.d),dm=A.filter(x=>x.d);
  if(!A.length)return bad('Dla tej paczki nie mamy cen. Sprawdź wagę i wysokość.');
  const best=v.k?dm[0]:au[0],bestA=au[0],ink=dm.find(x=>/InPost/.test(x.n))||dm[0];
  const l=A.map(x=>[x.n,zl(x.p),x===best?'najtaniej':undefined]);
  let z,sk;
  if(v.k&&dm.length){const d=au.length?r0(dm[0].p-bestA.p):0;sk='NAJTANIEJ Z ODBIOREM Z DOMU';z={a:'',k:zl(dm[0].p),b:'– najtaniej z odbiorem z domu: '+dm[0].n+'.',kol:'green',p:au.length?'W automacie ('+bestA.n.replace(/ \(automat\)/,'')+') zapłacisz o '+zl(d)+' mniej.':''};
   if(au.length)l.push(['Taniej w automacie o',zl(d)])}
  else if(!v.k&&au.length){sk='NAJTANIEJ W AUTOMACIE LUB PUNKCIE';const d=ink?r0(ink.p-bestA.p):0;z={a:'',k:zl(bestA.p),b:'– najtaniej: '+bestA.n+'.',kol:'green',p:ink?ink.n.replace(/ \(z domu\)/,' z domu')+': '+zl(ink.p)+', o '+zl(d)+' więcej.':''};
   if(ink)l.push(['Różnica: kurier z domu zamiast automatu',zl(d)])}
  else{sk='NAJTANIEJ';z={a:'',k:zl(A[0].p),b:'– najtaniej: '+A[0].n+'.',kol:'green',p:''}}
  if(v.h>19){const A19=O(v.w,19),sv=Math.max(0,...au.map(x=>{const y=A19.find(q=>q.n===x.n);return y?r0(x.p-y.p):0}));if(sv>0)z.p=(z.p?z.p+' ':'')+'Karton do 19 cm wysokości: w automacie nawet '+(Number.isInteger(sv)?sv:f2(sv))+' zł mniej.'}
  const pr=(v.k&&dm.length?dm[0]:best)||A[0];
  return{l,sk,sv:pr.p,svt:zl(pr.p),kol:'green',z,pod:'Wigilia to czwartek. Termin nadania sprawdź u przewoźnika.'}},
 w:'cena z cennika przewoźnika dla wagi i wysokości kartonu: ORLEN Paczka (S/M/L: 13,49/14,49/15,49 zł), InPost Paczkomat (A/B/C: 16,49/18,49/20,49 zł), InPost Kurier (A/B/C: 19,49/20,49/25,49 zł + 7,80 zł podjazd), DPD (przedziały wagowe), Poczta ekonomiczna (przedziały wagowe, gabaryt A/B); różnica = cena kuriera z domu − cena najtańszej opcji w automacie lub punkcie',
 s:'Ceny brutto dla klienta indywidualnego, odczyt oficjalnych cenników 28.11.2026 (pliki źródłowe w odcinku #27): ORLEN Paczka – cennik od 17.08.2026 (S 13,49, M 14,49, L 15,49 zł, do 20 kg, max 38 × 60 cm); InPost Paczkomat 24/7 – od 01.03.2026 (A 16,49, B 18,49, C 20,49 zł, do 25 kg); InPost Kurier z odbiorem – od 01.03.2026 (A 19,49, B 20,49, C 25,49 zł + podjazd kuriera 7,80 zł); DPD – nadaj.dpd.com.pl, usługa Standard (tabela wagowa; punkt → punkt 3–5 kg 17,99 zł, kurier → punkt 26,99 zł, kurier → adres 31,00 zł); Poczta Polska – paczka pocztowa ekonomiczna, cennik od 01.03.2025 (gabaryt A: do 1 kg 15 zł, do 2 kg 17 zł, do 5 kg 20 zł, do 10 kg 26 zł). Bez pobrania, ubezpieczenia i ceny kartonu. Nie ma w porównaniu: DHL, Pocztex i Allegro One Box (brak oficjalnego odczytu). Ceny zmieniają się – sprawdź w usłudze przewoźnika. Ceny zbieramy ręcznie, nie są odświeżane automatem. To nie jest porada.'},
{id:'silownia',nowe:true,nazwaListy:'Siłownia: karnet czy wejściówki?',og:'karnet na siłownię',krot:'Siłownia: karnet czy wejściówki',tk:'Karnet na siłownię: opłaca się?',t:'Siłownia: karnet czy wejściówki – od ilu wejść karnet się opłaca?',st:"Karnet na siłownię czy wejściówki: co taniej?",
 sd:"Karnet na rok przy 8 treningach w miesiącu: CityFit z umową 1759 zł, Xtreme Fitness Gyms 1805 zł, Well Fitness 2077 zł, Zdrofit 2329 zł. Sprawdź, od ilu wejść karnet się opłaca.",
 k:'siłownia karnet wejściówka wejście jednorazowe fitness zdrofit xtreme well fitness calypso cityfit multisport umowa 12 miesięcy wpisowe opłata członkowska trening',
 faq:[["Gdzie karnet najtańszy?","Kluby przy Al. Jerozolimskich w Warszawie (29.11.2026), rok przy 8 treningach w miesiącu: CityFit Atrium Reduta z umową na 12 mies. 1759,35 zł (12 × 139,95 + 79,95 zł wpisowego), Xtreme Fitness Gyms Kasprzaka płatny rok z góry 1805 zł, Well Fitness Plac Zawiszy bez umowy 2077 zł (12 × 169 + 49), Zdrofit Ochota z umową 2328,88 zł (12 × 189,99 + 49). Bez umowy najdrożej Zdrofit FLEX: 3288,88 zł. Inne kluby tych sieci mają inne ceny."],["Od ilu wejść karnet się opłaca?","Gdy roczny koszt karnetu (12 × opłata miesięczna + wpisowe) podzielisz przez 12 i przez cenę jednego wejścia, wyjdzie liczba wejść w miesiącu, od której karnet jest tańszy. W przykładzie CityFit: od 3 wejść."],["Karnet z umową na 12 miesięcy jest tańszy?","Zwykle tak, ale nie wypowiesz go wcześniej. Przykład Zdrofit (Warszawa Ochota, 29.11.2026): FLEX bez umowy 269,99 zł/mies., SMART z umową min. 12 mies. 189,99 zł/mies., w obu opłata członkowska 49 zł. Jeśli przestaniesz chodzić w lutym, za resztę umowy i tak zapłacisz."]],
 sl:"^(Karnet|Wejściówki): rocznie",rel:['promocja-start','podzial-abonamentu','streaming'],
 i:'Wpisz cenę karnetu, wpisowe, cenę jednego wejścia i ile razy w miesiącu chodzisz.',
 in:[{id:'k',l:'Karnet miesięcznie (CityFit Atrium Reduta, umowa 12 mies.)',v:'139,95',u:'zł'},{id:'w',l:'Wpisowe (CityFit)',v:'79,95',u:'zł'},{id:'e',l:'Jedno wejście (CityFit, dostęp 24h)',v:'59,95',u:'zł'},{id:'n',l:'Ile razy w miesiącu chodzisz',v:'8',u:'razy'}],
 f:v=>{const r2=x=>Math.round(x*100+1e-9)/100;
  if(!(v.k>0&&v.w>=0&&v.e>0&&v.n>0))return{l:[],sk:'SPRAWDŹ DANE',sv:0,svt:'–',kol:'red',podKol:'red',pod:'Wpisz cenę karnetu, cenę wejścia (większe od zera), wpisowe (może być 0) i liczbę wejść w miesiącu.'};
  const K=r2(12*v.k+v.w),E=r2(12*v.n*v.e),jed=r2(K/(12*v.n)),prog=Math.floor(K/(12*v.e))+1,roz=r2(E-K);
  const l=[['Karnet: rocznie (z wpisowym)',zl(K)],['Wejściówki: rocznie',zl(E)],['Karnet: jeden trening',zl(jed)],['Karnet opłaca się od',prog+' wejść w miesiącu']];
  const z=roz>0?{a:'Karnet wyjdzie',k:zk(roz),b:'taniej w roku – '+zk(jed)+' za trening.',kol:'green',p:'Opłaca się od '+prog+' wejść w miesiącu.'}
   :{a:'Wejściówki wyjdą',k:zk(-roz),b:'taniej w roku.',kol:'red',p:'Karnet opłaca się dopiero od '+prog+' wejść w miesiącu.'};
  return{l,sk:roz>0?'KARNET TAŃSZY O':'WEJŚCIÓWKI TAŃSZE O',sv:Math.abs(roz),svt:zl(Math.abs(roz)),kol:roz>0?'green':'red',z,pod:''}},
 w:'karnet rocznie = 12 × opłata miesięczna + wpisowe; wejściówki rocznie = 12 × wejścia w miesiącu × cena wejścia; jeden trening = karnet rocznie ÷ (12 × wejścia w miesiącu); próg = karnet rocznie ÷ (12 × cena wejścia), zaokrąglone w górę',
 s:'Przykład z odc. #34 – kluby przy Al. Jerozolimskich w Warszawie, strony i formularze zakupu, odczyt 29.11.2026: CityFit Atrium Reduta (Al. Jerozolimskie 148) – karnet na 12 mies. 139,95 zł/mies., elastyczny 199,95 zł, wpisowe 79,95 zł, dostęp 24h 59,95 zł; Xtreme Fitness Gyms Kasprzaka – SILVER 175 zł/mies. bez okresu + 55 zł wpisowego albo 1805 zł za rok z góry, wejściówek w sprzedaży online brak; Well Fitness Plac Zawiszy (Al. Jerozolimskie 123a) – karnet samoodnawialny 169 zł/mies. + 49 zł, wejście 49 zł; Zdrofit Ochota (Al. Jerozolimskie 100) – FLEX 269,99 zł/mies., SMART z umową min. 12 mies. 189,99 zł/mies., opłata członkowska 49 zł, wejście 49 zł. Ceny różnią się między klubami i sieciami, w grudniu są też promocje – wpisz cennik swojego klubu. To nie jest porada.'},
{id:'pokoj',nowe:true,nazwaListy:'Nieużywany pokój: ile daje przykręcony kaloryfer?',og:'nieużywany pokój',krot:'Nieużywany pokój',tk:'Zakręcić kaloryfer w pokoju?',t:'Nieużywany pokój: ile daje przykręcony kaloryfer?',st:"Pusty pokój: ile daje przykręcony kaloryfer?",
 sd:"Pokój 12 m² przykręcony z 20 do 16°C: ok. 117 zł mniej na sezon (dom 120 m² na gaz). Wpisz swój dom i zobacz, ile daje zamknięty pokój.",
 k:'nieużywany pokój zakręcić kaloryfer grzejnik termostat zamknąć drzwi pusty pokój ogrzewanie oszczędność 16 stopni pleśń wilgoć sypialnia gościnny',
 faq:[["Czy zakręcić kaloryfer do zera?","Lepiej nie. Zimny pokój podkrada ciepło sąsiednim przez ściany, a ich kaloryfery grzeją mocniej (kb.pl). Poniżej 16°C łatwo o wilgoć i pleśń. Rada: ok. 16°C, zamknięte drzwi i krótkie wietrzenie."],["Skąd te liczby?","Pokój kosztuje tyle, ile wynosi jego udział w powierzchni domu (uproszczenie), a każdy 1°C mniej to ok. 6% tej części (reguła z kalkulatora „1°C mniej”: KAPE, Viessmann)."],["A przy pompie ciepła?","Zakręcanie pokoi daje zwykle jeszcze mniej: pompa pracuje najoszczędniej, gdy grzeje równo w całym domu (Heat Geek)."]],
 rel:['stopien','wyjazd','garaz'],
 i:'Wpisz roczny koszt ogrzewania, powierzchnię domu i nieużywanych pokoi oraz temperaturę, do której je przykręcisz.',
 in:[{id:'k',l:'Roczny koszt ogrzewania domu',v:'4895',u:'zł',h:'Nie znasz go? Sprawdź w kalkulatorze ogrzewania: ilenaprawde.pl/7'},{id:'pd',l:'Powierzchnia domu',v:'120',u:'m²'},{id:'pp',l:'Powierzchnia nieużywanych pokoi',v:'12',u:'m²'},{id:'tp',l:'Temperatura w tych pokojach po przykręceniu',v:'16',u:'°C'}],
 f:v=>{const r2=x=>Math.round(x*100+1e-9)/100;
  if(!(v.k>0&&v.pd>0&&v.pp>0&&v.pp<=v.pd&&v.tp>-30&&v.tp<40))return{l:[],sk:'SPRAWDŹ DANE',sv:0,svt:'–',kol:'red',podKol:'red',pod:'Wpisz koszt ogrzewania, powierzchnię domu i pokoi (pokoje nie większe niż dom) oraz temperaturę.'};
  const u=v.pp/v.pd,cz=v.k*u,d=Math.max(0,20-v.tp),o=r2(cz*Math.min(1,d*0.06)),dom=r2(v.k*0.06);
  const l=[['Udział pokoi w powierzchni domu',f1(u*100)+'%'],['Ich część rachunku',zl(r2(cz))],['Chłodniej niż 20°C o',f1(d)+'°C'],['Oszczędność na sezon',zl(o)],['Dla porównania: cały dom o 1°C chłodniej',zl(dom)]];
  const pl=v.tp<16?'Poniżej 16°C łatwo o wilgoć i pleśń – lepiej zostaw ok. 16°C i zamknij drzwi.':'Cały dom o 1°C chłodniej da '+zk(dom)+' na sezon.';
  const z=o>0?{a:'',k:zk(o),b:'mniej na sezon – przykręć kaloryfer i zamknij drzwi.',kol:'green',p:pl}:{a:'Przy 20°C i więcej nic nie oszczędzasz.',k:null,b:'',kol:'',p:''};
  return{l,sk:'OSZCZĘDNOŚĆ/SEZON',sv:o,svt:zl(o),kol:'green',z,pod:'',podKol:v.tp<16?'red':''}},
 w:'część rachunku = roczny koszt × (powierzchnia pokoi ÷ powierzchnia domu); oszczędność = część rachunku × (20°C − temperatura w pokojach) × 6% (najwyżej 100%); cały dom o 1°C = roczny koszt × 6%',
 s:'Przykład z odc. #31: dom 120 m² na gaz, 15 000 kWh ciepła rocznie, gaz 0,31 zł/kWh z dystrybucją, kocioł 95% = ok. 4895 zł (jak w #7 i #15); pokój 12 m² przykręcony z 20 do 16°C. Uproszczenie: pokój kosztuje tyle, ile wynosi jego udział w powierzchni domu; 1°C ≈ 6% (KAPE, Viessmann). Zimny pokój podkrada ciepło sąsiednim, a poniżej 16°C łatwo o wilgoć i pleśń – kb.pl zaleca ok. 16°C w rzadko używanych pokojach i zamknięte drzwi; WT § 134: regulacja ogrzewania nie niżej niż 16°C. Przy pompie ciepła zakręcanie pokoi daje zwykle mniej (Heat Geek). To nie jest porada.'},
{id:'garaz',nowe:true,nazwaListy:'Garaż przy domu: ile ciepła ucieka?',og:'garaż',krot:'Garaż: ile ciepła ucieka',tk:'Garaż: grzać czy ocieplić?',t:'Garaż przy domu: ile ciepła ucieka do garażu?',st:"Garaż przy domu: grzać czy ocieplić ścianę?",
 sd:"Zimny garaż za zwykłą ścianą z cegły: ok. 839 zł ciepła na sezon może uciekać z domu. Po ociepleniu ściany i z ciepłymi drzwiami: ok. 161 zł. Sprawdź swój garaż.",
 k:'garaż ogrzewanie garażu grzać garaż ocieplenie ściany drzwi do garażu straty ciepła zimny garaż temperatura w garażu 5 stopni styropian',
 faq:[["Czy trzeba grzać garaż?","Nie. Garaż i tak jest zimą cieplejszy niż na zewnątrz. Gdy jest w nim woda, wystarczy temperatura dodatnia – standard to 5–8°C (Murator). Dla auta gorsze od chłodu są ciągłe przejścia przez 0°C."],["Co ocieplić, ściana czy brama?","Najpierw ścianę i drzwi między garażem a domem – przez nie ucieka ciepło z domu. Przy garażu nieogrzewanym warto zainwestować w ciepłe drzwi, a nie bramę (budujemydom.pl)."],["Ile to kosztuje i kiedy się zwróci?","Ocieplenie styropianem z robocizną to ok. 100–240 zł/m² (tfienergia.pl, 2026), drzwi techniczne Ud 1,1–1,3: 1800–3500 zł z ościeżnicą (thermopanel.pl). W przykładzie razem ok. 3200–6800 zł – zwrot po ok. 5–10 sezonach."]],
 sl:"^(Teraz|Po ociepleniu)",rel:['pokoj','ogrzewanie','stopien'],
 i:'Wybierz, jaka jest ściana i jakie drzwi między domem a garażem. Zobaczysz, ile ciepła ucieka do garażu w sezonie.',
 in:[{id:'a',l:'Ściana między domem a garażem (razem z drzwiami)',v:'15,6',u:'m²',h:'Np. 6 m długości × 2,6 m wysokości.'},{id:'us',l:'Ta ściana',v:'2,05',opt:[['cegła bez ocieplenia','2,05'],['ocieplona (ok. 10 cm)','0,3']]},{id:'ud',l:'Drzwi do garażu',v:'3',opt:[['zwykłe drewniane','3'],['ciepłe, techniczne','1,3']]},{id:'tg',l:'Temperatura w garażu zimą',v:'5',u:'°C'}],
 f:v=>{const r2=x=>Math.round(x*100+1e-9)/100,DR=1.8,H=5088,C=0.31/0.95;
  if(!(v.a>DR&&v.us>0&&v.ud>0&&v.tg<20&&v.tg>-30))return{l:[],sk:'SPRAWDŹ DANE',sv:0,svt:'–',kol:'red',podKol:'red',pod:'Wpisz powierzchnię ściany (większą niż drzwi, 1,8 m²) i temperaturę w garażu niższą niż 20°C.'};
  const dT=20-v.tg,kw=(u1,u2)=>((v.a-DR)*u1+DR*u2)*dT*H/1000,teraz=r2(kw(v.us,v.ud)*C),po=r2(kw(0.3,1.3)*C),roz=r2(teraz-po);
  const l=[['Teraz: ciepło do garażu na sezon',zl(teraz)],['Po ociepleniu ściany i z ciepłymi drzwiami',zl(po)],['Różnica na sezon',zl(Math.max(0,roz))],['Energia teraz',kwh(r2(kw(v.us,v.ud)))]];
  const z={a:'Do garażu ucieka',k:zk(teraz),b:'ciepła na sezon.',kol:roz>1?'red':'green',p:roz>1?'Ocieplona ściana i ciepłe drzwi: '+zk(po)+', czyli '+zk(roz)+' mniej.':'Ściana i drzwi są już ocieplone – tu wiele nie zyskasz.'};
  return{l,sk:'CIEPŁO DO GARAŻU/SEZON',sv:teraz,svt:zl(teraz),kol:roz>1?'red':'green',z,pod:''}},
 w:'straty na sezon (kWh) = [(ściana − 1,8 m² drzwi) × U ściany + 1,8 m² × U drzwi] × (20°C − temperatura w garażu) × 5088 h ÷ 1000; koszt = kWh × 0,31 zł ÷ 0,95; po ociepleniu: U ściany 0,3, U drzwi 1,3',
 s:'Przykład z odc. #32 (szacunek z fizyki przenikania ciepła): ściana 6 × 2,6 m z drzwiami 0,9 × 2 m; U muru z cegły bez ocieplenia 2,05 W/m²K i drzwi z litego drewna 3,0 W/m²K (CIBSE Domestic Heating Design Guide, za Elmhurst Energy); po ociepleniu mur U 0,3 (Murator: przegroda do garażu nieogrzewanego) i drzwi Ud 1,3 (Warunki Techniczne, za thermopanel.pl). Dom 20°C, garaż 5°C (temperatura obliczeniowa garaży wg WT § 134). Sezon październik–kwiecień: 212 dni = 5088 h (założenie). Ciepło z gazu: 0,31 zł/kWh z dystrybucją, kocioł 95% (jak w #7). Wynik to szacunek – grubszy mur albo ocieplona ściana dadzą mniejsze straty. To nie jest porada.'},
{id:'drukarka',nowe:true,nazwaListy:'Drukarka: tusz, tank czy laser?',og:'drukarka',krot:'Drukarka: tusz, tank czy laser',tk:'Która drukarka wyjdzie taniej?',t:'Drukarka: tusz, z tankiem czy laser – co wyjdzie taniej?',st:"Drukarka: tusz, tank czy laser – co taniej?",
 sd:"Drukarka za 200 zł przy 50 stronach miesięcznie: 290 zł rocznie na tusz. Laser: 100 zł, drukarka z tankiem: 3,20 zł. Wpisz, ile drukujesz, i zobacz, co wyjdzie najtaniej razem z zakupem.",
 k:'drukarka tusz atrament tank ecotank inkbenefit laser laserowa toner koszt wydruku koszt strony hp brother deskjet wkład butelka',
 faq:[["Skąd koszt strony?","Cena wkładu ÷ liczba stron według karty (norma ISO, czarno-białe strony tekstu). MediaMarkt.pl, 29.11.2026: HP 308 czarny 77,38 zł na ok. 160 stron = ok. 48 gr; Brother TN-2590 199,99 zł na 1200 stron = ok. 17 gr; butelka Brother BTD100BK 39,99 zł na ok. 7500 stron = ok. 0,5 gr."],["Kiedy drukarka z tankiem się zwraca?","Jest droższa od zwykłej atramentowej o ok. 650 zł, ale na każdej stronie oszczędza ok. 48 gr. Zwraca się po ok. 1360 stronach: przy 50 stronach miesięcznie po ok. 2 latach i 3 miesiącach, przy 200 – po ok. 7 miesiącach."],["A druk w kolorze?","Liczymy strony czarno-białe. Kolorowy wkład HP 308 kosztuje 86,40 zł na ok. 120 stron, a kolorowe butelki do tanku starczają na ok. 5000 stron – w kolorze tank zyskuje jeszcze więcej. Drukujesz kilka stron w roku? Wystarczy najtańsza drukarka."]],
 sl:"^(Zwykła atramentowa|Laserowa|Z tankiem): razem",rel:['gwarancja','opakowanie','obnizka'],
 i:'Wpisz, ile stron drukujesz w miesiącu i na ile lat liczysz. Zobaczysz koszt zakupu i wkładów trzech drukarek.',
 in:[{id:'n',l:'Ile stron drukujesz w miesiącu',v:'50',u:'stron'},{id:'y',l:'Na ile lat liczysz',v:'3',u:'lata'}],
 f:v=>{const r2=x=>Math.round(x*100+1e-9)/100;
  if(!(v.n>0&&v.y>0&&v.y<=20))return{l:[],sk:'SPRAWDŹ DANE',sv:0,svt:'–',kol:'red',podKol:'red',pod:'Wpisz liczbę stron w miesiącu (większą od zera) i liczbę lat (od 1 do 20).'};
  const D=[['Zwykła atramentowa','HP DeskJet 2910',199.99,77.38/160],['Z tankiem','Brother DCP-T430W',851,39.99/7500],['Laserowa','Brother HL-L2460DN',729,199.99/1200]];
  const st=12*v.y*v.n,R=D.map(d=>({n:d[0],m:d[1],c:r2(d[2]+st*d[3]),r:r2(12*v.n*d[3])})),b=R.reduce((a,x)=>x.c<a.c?x:a),y=Math.round(v.y*10)/10;
  const lat=y===1?'1 rok':(Number.isInteger(y)&&y%10>=2&&y%10<=4&&(y%100<12||y%100>14))?y+' lata':String(y).replace('.',',')+' lat';
  const zw=Math.round((851-199.99)/(77.38/160-39.99/7500));
  const l=R.map(x=>[x.n+': razem ('+x.m+')',zl(x.c)]).concat([['Stron w '+lat,String(Math.round(st))],['Tank zwraca się po (wobec zwykłej)',zw+' stronach = ok. '+Math.round(zw/v.n)+' mies.']]);
  const z={a:b.n+' wyjdzie najtaniej:',k:zk(b.c),b:'za '+lat+' razem z zakupem.',kol:'green',p:'Sam tusz lub toner rocznie: zwykła '+zk(R[0].r)+', laser '+zk(R[2].r)+', tank '+zk(R[1].r)+'.'};
  return{l,sk:'NAJTANIEJ: '+b.n.toUpperCase(),sv:b.c,svt:zl(b.c),kol:'green',z,pod:''}},
 w:'koszt strony = cena wkładu czarnego ÷ wydajność (ISO); razem = cena drukarki + 12 × lata × strony miesięcznie × koszt strony; zwrot tanku = (851 − 199,99 zł) ÷ (koszt strony zwykłej − koszt strony tanku)',
 s:'Ceny z MediaMarkt.pl, odczyt 29.11.2026: HP DeskJet 2910 199,99 zł, wkład HP 308 czarny 77,38 zł (ok. 160 stron – opis sklepu); Brother DCP-T430W 851 zł, butelka BTD100BK 39,99 zł (ok. 7500 stron – podręcznik Brother, metodologia zgodna z ISO/IEC 24712); Brother HL-L2460DN 729 zł, toner TN-2590 199,99 zł (1200 stron – karta sklepu, ISO/IEC 19752). Strony czarno-białe; bez wkładów startowych z pudełka i bez zamienników. Ceny w polach domyślnych (stan na 29.11.2026) – ceny drukarek i wkładów są w obliczeniu. To nie jest porada.'},
{id:'wigilia',kosz:true,nowe:true,nazwaListy:'Wigilia: gotować czy zamówić?',og:'Wigilia',krot:'Wigilia: gotować czy zamówić',tk:'Wigilia z cateringu: ile drożej?',t:'Wigilia: gotować czy zamówić gotowe potrawy?',st:"Wigilia: gotować czy zamówić catering?",
 sd:"Kolacja wigilijna dla 4 osób, 7 potraw: gotowy zestaw z dostawą 439 zł, ugotowana w domu ok. 135 zł. Wpisz swoje ceny i zobacz, ile zostaje.",
 k:'wigilia catering wigilijny zestaw wigilijny 12 potraw barszcz uszka pierogi karp kapusta makowiec kompot święta gotowanie koszt',
 faq:[["Skąd te liczby?","Zestaw „Wigilijny dla 4 osób” Flaming Catering (Warszawa): 389 zł z opakowaniami, dostawa 50 zł, minimum zamówienia 500 zł z dostawą (29.11.2026). Te same 7 potraw w domu: 18 składników z Frisco.pl i karp z gazetki Auchan – razem 135,09 zł (ilości dla 4 osób jak w zestawieniu tanszykoszyk.pl)."],["Czy można zamówić tylko część potraw?","Tak, wiele firm sprzedaje potrawy na sztuki. Przykład (Pankanapka): barszcz 3 l z pasztecikami 159 zł, 20 pierogów 79 zł, karp 500 g 99 zł, kapusta 1 kg 65 zł. Uważaj na minimalną kwotę zamówienia i terminy."],["Co jeszcze zmienia wynik?","Twój czas (gotowanie 7 potraw to zwykle 1–2 dni w kuchni), umiejętności i rodzinna tradycja wspólnego gotowania – tego kalkulator nie wyceni."]],
 sl:"^(Gotowy zestaw z dostawą|Składniki w domu)",rel:['karp','choinka','pizza'],
 i:'Wpisz cenę gotowego zestawu z dostawą i koszt składników. Zobaczysz, ile zostanie Ci w kieszeni.',
 in:[{id:'z',l:'Gotowy zestaw z dostawą (Flaming Catering, 4 osoby)',v:'439',u:'zł'},{id:'s',l:'Składniki do ugotowania w domu (Frisco.pl, 7 potraw)',v:'135,09',u:'zł'}],
 f:v=>{const r2=x=>Math.round(x*100+1e-9)/100;
  if(!(v.z>0&&v.s>=0))return{l:[],sk:'SPRAWDŹ DANE',sv:0,svt:'–',kol:'red',podKol:'red',pod:'Wpisz cenę zestawu (większą od zera) i koszt składników.'};
  const roz=r2(v.z-v.s);   // N230c: bez pola godzin – gotowanie 7 potraw to 1–2 dni, nie godziny
  const l=[['Gotowy zestaw z dostawą',zl(v.z)],['Składniki w domu',zl(v.s)],[roz>=0?'W domu taniej o':'Zestaw taniej o',zl(Math.abs(roz))]];
  const z=roz>0?{a:'Zostaje Ci ok.',k:zlc(roz)+',',b:'jeśli ugotujesz wszystko sam.',kol:'green',p:'Gotowanie 7 potraw to zwykle 1–2 dni w kuchni.'}
   :{a:'Gotowy zestaw wyjdzie',k:zk(-roz),b:'taniej niż gotowanie.',kol:'red',p:'Sprawdź jeszcze minimalną kwotę zamówienia.'};
  return{l,sk:roz>=0?'W DOMU TANIEJ O':'ZESTAW TANIEJ O',sv:Math.abs(roz),svt:zl(Math.abs(roz)),kol:roz>=0?'green':'red',z,pod:''}},
 w:'różnica = zestaw z dostawą − składniki',
 s:'Przykład z odc. #36 (odczyt 29.11.2026): zestaw „Wigilijny dla 4 osób” Flaming Catering (Warszawa i okolice) – barszcz z uszkami, pierogi, karp, sałatka jarzynowa, kapusta, makowiec, kompot – 389 zł brutto z opakowaniami, dostawa 50 zł, minimum sklepu 500 zł łącznie z dostawą. Składniki tych potraw dla 4 osób z Frisco.pl: 18 pozycji (m.in. buraki, grzyby suszone 40 g, kapusta kiszona 1 kg, mąka 2 kg, mak 400 g, susz kompotowy, warzywa, jaja, olej, masło, majonez, groszek, ogórki, drożdże) 118,19 zł + karp ok. 1 kg 16,90 zł z gazetki Auchan (Frisco nie miał karpia) = 135,09 zł; bez przypraw i dostawy zakupów. Ilości dla 4 osób jak w zestawieniu tanszykoszyk.pl (28.11.2026). Ceny w polach domyślnych (stan na 29.11.2026). To nie jest porada.'},
{id:'zappsy',nowe:true,nazwaListy:'Żappsy: ile zł rocznie?',og:'żappsy',krot:'Żappsy: ile zł rocznie',tk:'Żappka: ile dają żappsy?',t:'Żappka: ile naprawdę dają żappsy?',st:"Żappka: ile zł rocznie dają żappsy w Żabce?",
 sd:"Wydajesz w Żabce 50 zł tygodniowo? Po roku masz w żappsach 7 darmowych hot dogów – prawie 50 zł. Wpisz swoje zakupy.",
 k:'żappka żappsy zappsy żabka zabka aplikacja punkty program lojalnościowy hot dog nagrody kupony skoki ile dają rocznie',
 faq:[["Ile żappsów dostaję za zakupy?","4 żappsy za każdą pełną złotówkę – tak też w nowym programie Żappki od 1.11.2026 (komunikat Żabki). Grosze się nie liczą: zakup za 2,99 zł to 8 żappsów. Limit: 150 zł i 4 zakupy dziennie."],["Ile jest wart jeden żapps?","Żabka nie podaje stałego kursu. Liczymy z nagrody: hot dog w aplikacji kosztuje 1390 żappsów, a w kasie 6,99 zł – czyli ok. 0,5 grosza za żappsa, ok. 2 zł ze 100 zł zakupów (subiektywnieofinansach.pl, 3.11.2026)."],["Co ze starymi żappsami?","Żappsy zebrane do końca października 2026 trzeba wykorzystać do 31 grudnia 2026 – potem przepadają. Nowe zbierasz po akceptacji nowego regulaminu w aplikacji."]],
 sl:"^(Zakupy w roku|Żappsy w roku)",rel:['cena-jednostkowa','opakowanie','kawa'],
 i:'Wpisz, ile wydajesz w Żabce w tygodniu. Hot dog w aplikacji to 1390 żappsów (w kasie 6,99 zł).',
 in:[{id:'w',l:'Ile wydajesz w Żabce w tygodniu',v:'50',u:'zł'},{id:'p',l:'Hot dog w aplikacji Żappka (w kasie 6,99 zł)',v:'1390',u:'żappsów'}],
 f:v=>{const HD=6.99;
  if(!(v.w>=0&&v.p>0))return{l:[],sk:'SPRAWDŹ DANE',sv:0,svt:'–',kol:'red',podKol:'red',pod:'Wpisz kwotę zakupów (0 lub więcej) i cenę hot doga w żappsach (większą od zera).'};
  const zap=Math.floor(v.w)*4*52,hd=Math.floor(zap/v.p),war=Math.round(hd*HD*100+1e-9)/100;
  const l=[['Zakupy w roku',zl(v.w*52)],['Żappsy w roku (4 za pełne 1 zł)',zap.toLocaleString('pl-PL')+' żappsów'],['Darmowe hot dogi',String(hd)],['Ich wartość w kasie',zl(war)]];
  const z=hd>0?{a:'W żappsach dostaniesz rocznie',k:zk(war),b:'– to '+hd+(hd===1?' darmowy hot dog.':hd<5?' darmowe hot dogi.':' darmowych hot dogów.'),kol:'green',p:'Grosze się nie liczą – liczy się każda pełna złotówka.'}
   :{a:'Po roku masz',k:zap.toLocaleString('pl-PL')+' żappsów',b:'– za mało na hot doga.',kol:'',p:'Hot dog to '+v.p.toLocaleString('pl-PL')+' żappsów.'};
  return{l,sk:'ROCZNIE W ŻAPPSACH',sv:war,svt:zl(war),kol:'green',z,pod:''}},
 w:'żappsy w roku = pełne złote tygodniowo × 4 × 52; hot dogi = żappsy ÷ cena hot doga w żappsach (w dół); wartość = hot dogi × 6,99 zł',
 s:'Przykład z odc. #33: 50 zł tygodniowo w Żabce. Zasada: 4 żappsy za każdą pełną złotówkę, także w nowym programie Żappki od 1.11.2026 (komunikat Żabki – portalspozywczy.pl, gsmonline.pl). Hot dog w aplikacji 1390 żappsów, w kasie 6,99 zł (subiektywnieofinansach.pl, 3.11.2026). Wartość żappsa zależy od nagrody – przy innych nagrodach wynik będzie inny. Stare żappsy (do 31.10.2026) do wykorzystania do 31.12.2026. Ceny w polach domyślnych (stan na 29.11.2026). To nie jest porada.'},
{id:'wyjazd',nowe:true,nazwaListy:'Wyjazd zimą: ile daje przykręcony piec?',og:'wyjazd zimą',krot:'Wyjazd zimą: przykręcić piec',tk:'Wyjazd: przykręcić ogrzewanie?',t:'Wyjazd zimą: ile daje przykręcone ogrzewanie?',st:"Wyjazd zimą: ile daje przykręcony piec?",
 sd:"Wyjazd na 4 dni świąt, piec z 21 na 16°C: najwyżej ok. 28 zł mniej (dom 120 m² na gaz). Przy pompie ciepła z podłogówką – prawie nic. Wpisz swój rachunek.",
 k:'wyjazd urlop święta przykręcić piec ogrzewanie termostat tryb urlopowy wakacyjny pompa ciepła podłogówka 16 stopni oszczędność gaz',
 faq:[["Skąd 6% na każdy stopień?","To reguła orientacyjna (KAPE, Viessmann; źródła podają 5–8%) – jak w kalkulatorze „1°C mniej”. Zwykły dzień ogrzewania to roczny koszt ÷ 212 dni sezonu (październik–kwiecień)."],["Dlaczego przy pompie ciepła i podłogówce to się nie opłaca?","Podłoga długo trzyma ciepło i długo się nagrzewa, a przy dogrzewaniu po powrocie często włącza się grzałka, która bierze dużo więcej prądu (Murator, Globenergia). Rada: najwyżej 2°C mniej albo tryb urlopowy z instrukcji."],["Czy mogę wyłączyć ogrzewanie całkiem?","Zimą lepiej nie. Na kilkudniowy wyjazd rozsądne jest ok. 15–16°C; niżej łatwo o wilgoć i pleśń, a zamarznięta woda może rozsadzić rury (Murator)."]],
 rel:['stopien','pokoj','ferie'],
 i:'Wpisz roczny koszt ogrzewania, ile dni Cię nie będzie i o ile stopni przykręcisz piec.',
 in:[{id:'k',l:'Roczny koszt ogrzewania domu',v:'4895',u:'zł',h:'Nie znasz go? Sprawdź w kalkulatorze ogrzewania: ilenaprawde.pl/7'},{id:'d',l:'Ile dni wyjazdu',v:'4',u:'dni'},{id:'t',l:'O ile stopni przykręcisz (z 21 na 16°C = 5)',v:'5',u:'°C'}],
 f:v=>{const r2=x=>Math.round(x*100+1e-9)/100;
  if(!(v.k>0&&v.d>0&&v.d<=212&&v.t>0&&v.t<=20))return{l:[],sk:'SPRAWDŹ DANE',sv:0,svt:'–',kol:'red',podKol:'red',pod:'Wpisz roczny koszt ogrzewania, liczbę dni (1–212) i liczbę stopni (większą od zera).'};
  const dz=v.k/212,pr=Math.min(1,v.t*0.06),o=r2(dz*v.d*pr);
  const l=[['Zwykły dzień ogrzewania',zl(r2(dz))],['Dni wyjazdu',String(v.d)],['Mniej o',f1(pr*100)+'%'],['Oszczędność najwyżej',zl(o)],['Dla porównania: cała zima o 1°C chłodniej',zl(r2(v.k*0.06))]];
  const z={a:'Oszczędzisz najwyżej',k:zk(o),b:'za cały wyjazd.',kol:'green',p:'Pompa ciepła z podłogówką? Tu prawie nic – najwyżej 2°C mniej.'};
  return{l,sk:'OSZCZĘDNOŚĆ NAJWYŻEJ',sv:o,svt:zl(o),kol:'green',z,pod:'Nie ustawiaj mniej niż ok. 16°C – wilgoć i zamarznięte rury.'}},
 w:'zwykły dzień = roczny koszt ÷ 212 dni sezonu; oszczędność = zwykły dzień × dni wyjazdu × stopnie × 6% (najwyżej 100%); to górna granica – dom stygnie stopniowo',
 s:'Przykład z odc. #38: dom 120 m² na gaz, 15 000 kWh ciepła rocznie, gaz 0,31 zł/kWh z dystrybucją, kocioł 95% = ok. 4895 zł za sezon (jak w #7, #15, #31); 4 dni wyjazdu, z 21 na 16°C. 1°C ≈ 6% kosztu ogrzewania (KAPE, Viessmann); sezon październik–kwiecień – 212 dni. Wynik to górna granica: dom nie wychładza się od razu. Pompa ciepła z podłogówką: bezwładność i grzałka przy dogrzewaniu – oszczędność bliska zeru (Murator 20.10.2026, Globenergia). Bezpieczna temperatura przy wyjeździe zimą: ok. 15–16°C (Murator; Viessmann – nie poniżej 16°C). To nie jest porada.'},
{id:'podzial-abonamentu',nowe:true,nazwaListy:'Abonament na kilka osób: ile płaci każdy?',og:'abonament rodzinny',krot:'Abonament na kilka osób',tk:'Spotify Family: ile na osobę?',t:'Abonament rodzinny: ile płaci każdy?',st:"Abonament rodzinny: ile płaci każda osoba?",
 sd:"Spotify Family na 6 osób: 7,67 zł na osobę zamiast 26,99 zł. Wpisz cenę planu i liczbę osób – zobaczysz, ile płaci każdy i ile zostaje w roku.",
 k:'spotify family duo premium rodzinny plan rodzinny abonament na kilka osób podział kosztów na osobę youtube premium rodzina netflix dodatkowy użytkownik ile płaci każdy',
 faq:[["Czy mogę dzielić Spotify Family ze znajomymi?","Nie. Regulamin Spotify Premium dla rodziny: wszyscy w planie muszą należeć do tej samej rodziny i mieszkać pod tym samym adresem. Spotify może poprosić o potwierdzenie adresu (czasem kodem QR na miejscu); kto nie potwierdzi w 7 dni, wraca do wersji darmowej."],["Dlaczego przy mniejszej liczbie osób wychodzi drożej?","Cena planu jest stała, więc dzielisz ją przez mniej osób. Family za 45,99 zł to 7,67 zł na osobę przy 6 osobach, 11,50 zł przy 4 i 15,33 zł przy 3."],["Czy każdy ma własne konto?","Tak. W Spotify Family i Duo każdy ma osobne konto i własne playlisty, a płaci tylko właściciel planu."]],
 sl:"^(Na osobę: rocznie|Własny plan: rocznie)",rel:['streaming','promocja-start','abonament'],
 i:'Wpisz cenę planu rodzinnego, liczbę osób i cenę planu dla jednej osoby. Zobaczysz, ile płaci każdy.',
 in:[{id:'c',l:'Cena planu rodzinnego (Spotify Premium Family)',v:'45,99',u:'zł/mies.'},{id:'n',l:'Ile osób w planie',v:'6',u:'osób'},{id:'p',l:'Cena planu dla jednej osoby (Spotify Premium Individual)',v:'26,99',u:'zł/mies.'}],
 f:v=>{const r2=x=>Math.round(x*100+1e-9)/100;
  if(!(v.c>0&&v.n>=1&&v.p>=0))return{l:[],sk:'SPRAWDŹ DANE',sv:0,svt:'–',kol:'red',podKol:'red',pod:'Wpisz cenę planu (większą od zera), liczbę osób (co najmniej 1) i cenę planu dla jednej osoby.'};
  const n=Math.round(v.n),per=v.c/n,pr=r2(per),rk=r2((v.p-per)*12),os=n===1?'1 osoba':(n%10>=2&&n%10<=4&&(n%100<12||n%100>14))?n+' osoby':n+' osób';
  const l=[['Plan rodzinny ('+os+'): miesięcznie',zl(v.c)],['Na osobę: miesięcznie',zl(pr)],['Na osobę: rocznie',zl(r2(per*12))],['Własny plan: rocznie',zl(r2(v.p*12))],[rk>=0?'Mniej rocznie na osobę':'Więcej rocznie na osobę',zl(Math.abs(rk))]];
  const z=rk>0?{a:'Każdy płaci',k:zk(pr),b:'miesięcznie – '+zk(rk)+' mniej w roku niż własny plan.',kol:'green',p:'Warunek Spotify Family: jedna rodzina pod jednym adresem.'}
   :{a:'Każdy płaci',k:zk(pr),b:'miesięcznie – nie mniej niż własny plan.',kol:'red',p:'Przy tej liczbie osób plan rodzinny się nie opłaca.'};
  return{l,sk:'NA OSOBĘ MIESIĘCZNIE',sv:pr,svt:zl(pr),kol:rk>0?'green':'red',z,pod:''}},
 w:'na osobę = cena planu ÷ liczba osób; rocznie = × 12; różnica rocznie = (cena planu dla jednej osoby − cena planu ÷ liczba osób) × 12',
 s:'Ceny ze spotify.com/pl/premium, odczyt 29.11.2026: Premium Individual 26,99 zł/mies., Duo 36,99 zł/mies. (2 konta), Family 45,99 zł/mies. (do 6 kont). Regulamin Spotify Premium dla rodziny (spotify.com/pl/legal/premium-family-terms): właściciel i członkowie planu „muszą należeć do tej samej rodziny i mieszkać pod tym samym adresem”; Spotify może prosić o ponowną weryfikację adresu. Inne usługi: wpisz cenę swojego planu i liczbę osób. Ceny w polach domyślnych (stan na 29.11.2026): Spotify Premium Family 45,99 zł/mies., Premium Individual 26,99 zł/mies. To nie jest porada.'},
{id:'karp',kosz:true,nowe:true,nazwaListy:'Karp: cały czy filet?',og:'karp',krot:'Karp: cały czy filet',tk:'Karp: cały czy filet – co taniej?',t:'Karp: cały czy filet – ile płacisz za kilogram mięsa?',st:"Karp cały czy filet: ile za kg mięsa?",
 sd:"Z kilograma karpia zostaje ok. 43 dag filetu. Cały w promocji (16,90 zł/kg) to 39,30 zł za kg mięsa, filet bez ości 69,90 zł. Wpisz swoje ceny.",
 k:'karp filet z karpia tusza karp na wigilię cena karpia ile mięsa z karpia ryba wigilijna płaty żywy karp patroszony',
 faq:[["Ile mięsa jest w karpiu?","Z całego karpia zostaje ok. 43% filetu ze skórą (36% bez skóry), z tuszy bez głowy – ok. 66%. To dane z ręcznej obróbki kilku tysięcy karpi (Białowąs 2006, za: A. Dowgiałło, „Mechaniczna obróbka karpi”, MIR Gdynia) – orientacyjne, bo zależą od ryby."],["Kiedy cały karp się opłaca?","Gdy kilogram całej ryby kosztuje mniej niż ok. 43% ceny filetu. Przy filecie za 69,90 zł – gdy cały karp jest tańszy niż ok. 30 zł/kg. W zwykłej cenie (31,90 zł/kg) kilogram mięsa wychodzi 74,19 zł – drożej niż filet."],["A tusza?","Tusza (bez głowy i wnętrzności) za 46,90 zł/kg to ok. 70,90 zł za kilogram mięsa – prawie tyle co filet bez ości (Auchan, 30.11.2026)."]],
 rel:['wigilia','choinka','swieze-czy-mrozone'],
 i:'Wpisz cenę całego karpia i filetu za kilogram. Zobaczysz, ile płacisz za kilogram samego mięsa.',
 in:[{id:'c',l:'Cały karp – cena za kg (Pewni Dobrego, Auchan, w promocji)',v:'16,90',u:'zł/kg'},{id:'f',l:'Filet bez ości – cena za kg (Pewni Dobrego, Auchan)',v:'69,90',u:'zł/kg'},{id:'m',l:'Ile mięsa potrzebujesz',v:'1',u:'kg'}],
 f:v=>{const r2=x=>Math.round(x*100+1e-9)/100,W=0.43;
  if(!(v.c>0&&v.f>0&&v.m>0))return{l:[],sk:'SPRAWDŹ DANE',sv:0,svt:'–',kol:'red',podKol:'red',pod:'Wpisz obie ceny i ilość mięsa (większe od zera).'};
  const cm=r2(v.c/W),kc=r2(cm*v.m),kf=r2(v.f*v.m),roz=r2(kf-kc),kg=f1(v.m)+' kg';
  const l=[['Cały karp: tyle ryby kupujesz',f2(v.m/W)+' kg'],['Cały karp: za kg mięsa',zl(cm)],['Filet: za kg mięsa',zl(v.f)],['Cały karp: razem za '+kg+' mięsa',zl(kc)],['Filet: razem za '+kg+' mięsa',zl(kf)],[roz>=0?'Cały taniej o':'Filet taniej o',zl(Math.abs(roz))]];
  const z=roz>0?{a:'Cały karp wyjdzie',k:zk(roz),b:'taniej za '+kg+' mięsa.',kol:'green',p:'Z kilograma całej ryby zostaje ok. 43 dag filetu.'}
   :{a:'Filet wyjdzie',k:zk(-roz),b:'taniej – i bez czyszczenia ryby.',kol:'green',p:'Cały karp opłaca się tylko w dobrej promocji.'};
  return{l,sk:roz>=0?'CAŁY TANIEJ O':'FILET TANIEJ O',sv:Math.abs(roz),svt:zl(Math.abs(roz)),kol:'green',z,pod:''}},
 w:'mięso z całego karpia = 43% (filet ze skórą); cena kg mięsa = cena kg całej ryby ÷ 0,43; różnica = (cena filetu − cena kg mięsa z całego) × kg mięsa',
 s:'Przykład z odc. #40: karp Pewni Dobrego w sklepie internetowym Auchan (zakupy.auchan.pl): cały świeży 16,90 zł/kg w promocji (zwykła cena 31,90 zł/kg), tusza 46,90 zł/kg, filet bez ości 69,90 zł/kg. Wydajność: filet ze skórą 43% całego karpia, bez skóry 36%, tusza 65% (Białowąs 2006, za: A. Dowgiałło, „Mechaniczna obróbka karpi”, MIR Gdynia) – dane orientacyjne. Ceny w polach domyślnych (stan na 30.11.2026). To nie jest porada.'},
{id:'prad-swieta',nowe:true,nazwaListy:'Prąd w święta: ile więcej?',og:'prąd w święta',krot:'Prąd w święta',tk:'Prąd w święta: ile więcej na rachunku?',t:'Prąd w święta: ile więcej na rachunku?',st:"Prąd w święta: ile więcej na rachunku?",
 sd:"Lampki 8 godzin dziennie, 6 pieczeń w piekarniku i 10 czajników dla gości przez 14 dni świąt: ok. 11 zł więcej za prąd. Wpisz swoje.",
 k:'prąd w święta rachunek za prąd święta lampki choinkowe piekarnik pieczenie ciasta czajnik goście boże narodzenie ile prądu w święta',
 faq:[["Co bierze najwięcej prądu w święta?","W naszym przykładzie piekarnik: 6 pieczeń po ok. 1 kWh (Stiftung Warentest) to 6 kWh – prawie dwa razy więcej niż lampki przez 14 dni (3,1 kWh). Pieczesz kilka blach naraz – płacisz mniej."],["Ile prądu biorą lampki choinkowe?","Diodowe – mało: LED 100 diod 6 W (MediaMarkt) i kurtyna 500 LED 21,7 W (Murator Dom) to razem 27,7 W, czyli ok. 0,22 kWh przez 8 godzin. Stare lampki na zwykłych żarówkach (16 × 3 W = 48 W) biorą 8 razy więcej niż 100 diod LED."],["Ile prądu zużywa pełny czajnik?","Ok. 0,19 kWh na 1,7 l wody z kranu (15°C) przy sprawności 90% – kilkanaście groszy za jedno gotowanie."]],
 rel:['lampki','urzadzenie','wigilia'],
 i:'Wpisz, ile godzin świecą lampki, ile razy pieczesz i ile pełnych czajników zagotujesz dla gości.',
 in:[{id:'h',l:'Lampki: ile godzin dziennie świecą',v:'8',u:'h'},{id:'pk',l:'Ile razy pieczesz w piekarniku (ok. 1 kWh na raz)',v:'6',u:'razy'},{id:'cz',l:'Ile pełnych czajników (1,7 l) dla gości',v:'10',u:''},
  {id:'w',l:'Moc lampek razem (LED 100 diod 6 W + kurtyna 500 LED 21,7 W)',v:'27,7',u:'W'},{id:'d',l:'Ile dni świąt (od Wigilii do Trzech Króli)',v:'14',u:'dni'},Object.assign({},PRAD)],
 f:v=>{const r2=x=>Math.round(x*100+1e-9)/100;
  if(!(v.h>=0&&v.h<=24&&v.pk>=0&&v.cz>=0&&v.w>=0&&v.d>0&&v.p>0))return{l:[],sk:'SPRAWDŹ DANE',sv:0,svt:'–',kol:'red',podKol:'red',pod:'Wpisz godziny (0–24), liczbę pieczeń i czajników (0 lub więcej) oraz cenę prądu.'};
  const kl=v.w/1000*v.h*v.d,kp=v.pk*1.0,kc=v.cz*0.1867,e=kl+kp+kc,k=r2(e*v.p);
  const l=[['Lampki ('+f1(v.w)+' W, '+f1(v.h)+' h × '+f1(v.d)+' dni)',zl(r2(kl*v.p)),kwh(kl)],['Piekarnik ('+f1(v.pk)+' × 1 kWh)',zl(r2(kp*v.p)),kwh(kp)],['Czajnik ('+f1(v.cz)+' × 1,7 l)',zl(r2(kc*v.p)),kwh(kc)],['Razem więcej za prąd',zl(k),kwh(e)]];
  const naj=[['lampki',kl],['piekarnik',kp],['czajnik',kc]].sort((a,b)=>b[1]-a[1])[0][0];
  const z={a:'Zapłacisz',k:zk(k),b:'więcej za prąd w święta.',kol:'',p:e>0?'Najwięcej bierze '+naj+'.':''};
  return{l,sk:'WIĘCEJ ZA PRĄD',sv:k,svt:zl(k),kol:'',z,pod:''}},
 w:'lampki = moc (kW) × godziny × dni; piekarnik = liczba pieczeń × 1 kWh; czajnik = liczba × 0,1867 kWh (1,7 l z 15°C do wrzenia, sprawność 90%); razem kWh × cena prądu',
 s:'Przykład z odc. #41: 14 dni od Wigilii do Trzech Króli; lampki LED 100 diod 6 W (MediaMarkt) + kurtyna 500 LED 21,7 W (Murator Dom), 8 h dziennie; piekarnik 1 kWh na pieczenie (Stiftung Warentest), 6 pieczeń; 10 pełnych czajników 1,7 l (0,1867 kWh) – liczby godzin, pieczeń i czajników to założenia. Cena prądu: Tauron G11 z dystrybucją (selectra.pl), aktualizowana co tydzień. To nie jest porada.'},
{id:'sylwester',kosz:true,nowe:true,nazwaListy:'Sylwester: impreza miejska, klub czy bal?',og:'sylwester',krot:'Sylwester: scena, klub czy bal',tk:'Sylwester poza domem: ile na osobę?',t:'Sylwester poza domem: impreza miejska, klub czy bal?',st:"Sylwester: klub czy bal – ile na osobę?",
 sd:"Sylwester poza domem na osobę: impreza miejska pod sceną 0 zł, klub z biletem i 3 drinkami 186 zł, bal z kolacją i alkoholem ok. 499 zł. Wpisz swoje ceny.",
 k:'sylwester nowy rok impreza sylwestrowa bal sylwestrowy klub dyskoteka impreza miejska koncert sylwestrowy pod sceną plener restauracja 31 grudnia ile kosztuje sylwester drinki bilet',
 faq:[["Skąd cena balu 499 zł?","To środkowa cena (mediana) z 5 balów na sylwestra 2026/2027 z kolacją, alkoholem na parę i muzyką: PONTI 750 zł, Restauracja Letnia w ZOO 600 zł, PragaTu w Hit Hotel 499 zł, Restauracja Świt 490 zł, C.K. Browar 420 zł (strony organizatorów i sylwester.pl, 30.11.2026). Serwis sylwester.pl podaje medianę 450 zł z 49 ofert w restauracjach."],["Ile kosztuje sylwester w klubie?","Bilet do Energy 2000 na sylwestra 2026 kosztuje 99 zł (II pula; I pula 79 zł wyprzedana), do tego drinki: long drink w Klubie Masters 29 zł (cennik baru z 1.01.2026). Przy 3 drinkach to 186 zł na osobę. Bilety do klubów na sylwestra kosztują zwykle od ok. 40 do 200 zł."],["Czy impreza miejska jest za darmo?","Wstęp na plenerowe koncerty sylwestrowe w miastach jest bezpłatny. Płacisz za dojazd i to, co zjesz lub wypijesz na mieście – na balu jedzenie i alkohol są w cenie."]],
 rel:['fajerwerki','akcyza-alkohol','pizza'],
 i:'Wpisz cenę biletu do klubu, cenę drinka, ile drinków wypijesz i cenę balu. Zobaczysz koszt na osobę: impreza miejska, klub i bal.',
 in:[{id:'k',l:'Bilet do klubu (Energy 2000, II pula)',v:'99',u:'zł'},{id:'d',l:'Cena drinka (long drink, Klub Masters)',v:'29',u:'zł'},{id:'n',l:'Ile drinków',v:'3',u:''},{id:'b',l:'Bal w restauracji na osobę (środkowa cena z 5 ofert)',v:'499',u:'zł'}],
 f:v=>{const r2=x=>Math.round(x*100+1e-9)/100;
  if(!(v.k>=0&&v.d>=0&&v.n>=0&&v.b>=0))return{l:[],sk:'SPRAWDŹ DANE',sv:0,svt:'–',kol:'red',podKol:'red',pod:'Wpisz ceny (0 lub więcej) i liczbę drinków.'};
  const kl=r2(v.k+v.d*Math.round(v.n)),bal=r2(v.b);
  const l=[['Impreza miejska: wstęp',zl(0)],['Klub: bilet + '+Math.round(v.n)+' × drink',zl(kl)],['Bal w restauracji',zl(bal)],['Bal dla pary',zl(r2(bal*2))],[bal>=kl?'Klub taniej niż bal o':'Bal taniej niż klub o',zl(Math.abs(r2(bal-kl)))]];
  const z={a:'Bal kosztuje',k:zk(bal),b:'na osobę – klub '+zk(kl)+', impreza miejska 0 zł.',kol:'',p:'Na balu jedzenie i alkohol są w cenie. Pod sceną płacisz za dojazd i jedzenie.'};
  return{l,sk:'BAL NA OSOBĘ',sv:bal,svt:zl(bal),kol:'',z,pod:''}},
 w:'klub = bilet + cena drinka × liczba drinków; bal = cena na osobę (para × 2); impreza miejska = wstęp 0 zł (bez jedzenia i dojazdu)',
 s:'Przykład z odc. #42 (sylwester 2026/2027, odczyt 30.11.2026): bal – środkowa cena z 5 ofert z kolacją, alkoholem na parę i muzyką (PONTI 750 zł, Restauracja Letnia w ZOO 600 zł, PragaTu w Hit Hotel 499 zł, Restauracja Świt 490 zł, C.K. Browar 420 zł – strony organizatorów, sylwester.pl); klub – Energy 2000, bilet II pula 99 zł (bilety.energy2000.pl) i long drink 29 zł (Klub Masters, cennik baru z 1.01.2026), 3 drinki – założenie; impreza miejska – wstęp bezpłatny. Ceny w polach domyślnych (stan na 30.11.2026). To nie jest porada.'},
{id:'pensja-netto',nowe:true,nazwaListy:'Płaca minimalna 2027: ile na rękę?',og:'płaca minimalna',krot:'Pensja: ile na rękę',tk:'Płaca minimalna 2027: ile na rękę?',t:'Płaca minimalna 2027: ile na rękę?',st:"Płaca minimalna 2027: ile na rękę?",
 sd:"Płaca minimalna od 1.01.2027: 4950 zł brutto to 3703,93 zł na rękę – o 98,08 zł więcej niż w 2026 r. Wpisz swoją pensję brutto.",
 k:'płaca minimalna 2027 najniższa krajowa minimalna krajowa ile na rękę brutto netto kalkulator wynagrodzeń pensja wypłata 4950 brutto ile to netto stawka godzinowa umowa o pracę',
 faq:[["Ile wynosi płaca minimalna w 2027 r.?","Od 1 stycznia 2027 r. 4950 zł brutto, a minimalna stawka godzinowa (np. na zleceniu) 32,30 zł brutto – rozporządzenie Rady Ministrów z 14.09.2026 (Dz.U. 2026 poz. 1213). W 2026 r. było to 4806 zł i 31,40 zł."],["Ile to na rękę?","Przy umowie o pracę, zwykłych kosztach (250 zł) i złożonym PIT-2: 3703,93 zł, czyli o 98,08 zł więcej niż w 2026 r. (3605,85 zł). Od pensji odchodzą składki na ZUS 13,71%, składka zdrowotna 9% i zaliczka na podatek 12% pomniejszona o 300 zł."],["Co zmienia wynik?","Wiek do 26 lat (bez podatku: 3886,93 zł na rękę z płacy minimalnej), PPK (zwykle 2% pensji mniej), dojazd z innej miejscowości (wyższe koszty) i brak PIT-2. Kalkulator liczy pierwszy próg podatkowy – pensje do ok. 10 000 zł brutto."]],
 rel:['zwolnienie-lekarskie','ulga-na-dziecko','wspolne-rozliczenie'],
 i:'Wpisz pensję brutto z umowy o pracę. Zobaczysz, ile dostaniesz na rękę.',
 in:[{id:'b',l:'Pensja brutto – kwota z umowy, przed potrąceniami (płaca minimalna od 1.01.2027)',v:'4950',u:'zł'},{id:'m',l:'Mam mniej niż 26 lat (bez podatku)',v:'0',chk:true}],
 f:v=>{const r2=x=>Math.round(x*100+1e-9)/100;
  if(!(v.b>0&&v.b<=20000))return{l:[],sk:'SPRAWDŹ DANE',sv:0,svt:'–',kol:'red',podKol:'red',pod:'Wpisz pensję brutto – od 1 zł do 20 000 zł.'};
  const net=(b,ml)=>{const sp=r2(r2(b*.0976)+r2(b*.015)+r2(b*.0245)),pz=r2(b-sp),zd=r2(pz*.09),pit=ml?0:Math.max(0,Math.round(Math.max(0,Math.round(pz-250))*.12-300));return{sp,zd,pit,n:r2(b-sp-zd-pit)}};
  const x=net(v.b,!!v.m),s=net(4806,!!v.m),min=Math.abs(v.b-4950)<.005,roz=r2(x.n-s.n);
  const l=[['Składki na ZUS (13,71%)',zl(x.sp)],['Składka zdrowotna (9%)',zl(x.zd)],['Zaliczka na podatek',zl(x.pit)],['Na rękę',zl(x.n)],['Na rękę przez rok',zl(r2(x.n*12))]];
  if(min)l.push(['Płaca minimalna 2026 (4806 zł brutto): na rękę',zl(s.n)],['Więcej niż w 2026 r. co miesiąc',zl(roz)]);
  const p=min?'To o '+zk(roz)+' więcej niż z płacy minimalnej w 2026 r.':v.b<4950?'Płaca minimalna na pełny etat od 1.01.2027 to 4950 zł brutto.':v.b>10000?'Powyżej 120 000 zł rocznie część pensji ma podatek 32% – wtedy na rękę jest mniej.':'';
  return{l,sk:'NA RĘKĘ',sv:x.n,svt:zl(x.n),kol:'green',z:{a:'Na rękę dostaniesz',k:zk(x.n),b:'miesięcznie.',kol:'green',p},pod:''}},
 w:'składki na ZUS = 9,76% + 1,5% + 2,45% pensji brutto; składka zdrowotna = 9% × (brutto − składki); zaliczka na podatek = 12% × (brutto − składki − 250 zł, w pełnych złotych) − 300 zł, w pełnych złotych; na rękę = brutto − składki − zdrowotna − zaliczka',
 s:'Przykład z odc. #47: minimalne wynagrodzenie od 1.01.2027 – 4950 zł brutto, stawka godzinowa 32,30 zł (rozporządzenie Rady Ministrów z 14.09.2026, Dz.U. 2026 poz. 1213); w 2026 r. 4806 zł i 31,40 zł (Dz.U. 2025 poz. 1242). Umowa o pracę, zwykłe koszty uzyskania przychodu 250 zł, złożony PIT-2 (kwota zmniejszająca podatek 300 zł), bez PPK; osoby do 26 lat – bez podatku dochodowego (do limitu 85 528 zł rocznie). Wynik orientacyjny – dokładną kwotę liczy pracodawca. Ceny w polach domyślnych (stan na 30.11.2026). To nie jest porada.'},
{id:'renta-wdowia',nowe:true,nazwaListy:'Renta wdowia 2027: ile więcej?',og:'renta wdowia',krot:'Renta wdowia 2027',tk:'Renta wdowia 2027: ile więcej od stycznia?',t:'Renta wdowia 2027: ile więcej od stycznia?',st:"Renta wdowia 2027: 25% zamiast 15% – ile?",
 sd:"Renta wdowia od 1 stycznia 2027 r.: 25% drugiego świadczenia zamiast 15%. Przykład na średnich emeryturach z ZUS: 366,25 zł więcej. Wpisz swoje kwoty.",
 k:'renta wdowia 2027 renta wdowia 25 procent renta rodzinna po mężu po żonie wdowa wdowiec emerytura zus ile wyniesie renta wdowia kalkulator',
 faq:[["Co zmienia się od 1 stycznia 2027 r.?","Renta wdowia to 100% jednego świadczenia i część drugiego. Do końca 2026 r. ta część to 15%, od 1 stycznia 2027 r. – 25% (ZUS, komunikat z 16.10.2026)."],["Czy trzeba składać nowy wniosek?","Nie. ZUS podwyższy rentę wdowią sam – osobom, które już ją pobierają albo dostaną ją do końca 2026 r. Kto jeszcze nie ma renty wdowiej, składa w ZUS wniosek ERWD."],["Jaki jest limit?","Razem najwyżej trzy najniższe emerytury – 5935,47 zł brutto miesięcznie (stan z listopada 2026; zmieni się po waloryzacji w marcu 2027 r.). Nadwyżkę ZUS odejmuje."],["Kogo to dotyczy?","Wdowy lub wdowca, który ma prawo do renty rodzinnej po zmarłym małżonku i do własnego świadczenia – m.in. kobiety od 60 lat i mężczyzny od 65 lat (pełne warunki: ZUS, zus.pl). Często sprawdzają to dorosłe dzieci – wpisz kwoty z decyzji ZUS mamy albo taty."]],
 rel:['pensja-netto','ulga-internet','wspolne-rozliczenie'],
 i:'Wpisz swoją emeryturę lub rentę i rentę rodzinną po małżonku – kwoty brutto, czyli z decyzji ZUS. Zobaczysz, ile więcej dostaniesz od stycznia.',
 in:[{id:'w',l:'Twoja emerytura lub renta (średnia emerytura kobiet, ZUS)',v:'3662,52',u:'zł'},{id:'r',l:'Renta rodzinna po małżonku (85% średniej emerytury mężczyzn, ZUS)',v:'4515,44',u:'zł'}],
 f:v=>{const r2=x=>Math.round(x*100+1e-9)/100,LIM=5935.47;
  if(!(v.w>0&&v.r>0))return{l:[],sk:'SPRAWDŹ DANE',sv:0,svt:'–',kol:'red',podKol:'red',pod:'Wpisz obie kwoty (większe od zera).'};
  const A=p=>r2(v.r+r2(v.w*p)),B=p=>r2(v.w+r2(v.r*p)),raz=p=>Math.max(Math.min(LIM,Math.max(A(p),B(p))),v.w,v.r);
  const s=raz(.15),n=raz(.25),roz=r2(n-s),lim=Math.max(A(.25),B(.25))>LIM;
  const l=[['Do 31.12.2026: razem (15% drugiego świadczenia)',zl(s)],['Od 1.01.2027: razem (25%)',zl(n)],['Cała renta rodzinna + 25% Twojego świadczenia',zl(A(.25))],['Całe Twoje świadczenie + 25% renty rodzinnej',zl(B(.25))],['Limit: 3 × najniższa emerytura',zl(LIM)],['Więcej co miesiąc',zl(roz)]];
  const jak=A(.25)>=B(.25)?'cała renta rodzinna i 25% Twojego świadczenia':'całe Twoje świadczenie i 25% renty rodzinnej';
  const z=roz>0?{a:'Od stycznia dostaniesz',k:zk(roz),b:'więcej co miesiąc.',kol:'green',p:'Razem '+zk(n)+(lim?' – działa limit.':': '+jak+'.')}
   :{a:'Od stycznia dostaniesz',k:zk(n),b:'– tyle samo co dziś.',kol:'',p:Math.max(v.w,v.r)>=LIM?'Jedno świadczenie jest wyższe niż limit '+zk(LIM)+' – ZUS wypłaca tylko wyższe z nich.':'Działa limit: razem najwyżej '+zk(LIM)+'.'};
  return{l,sk:'WIĘCEJ CO MIESIĄC',sv:roz,svt:zl(roz),kol:'green',z,pod:''}},
 w:'renta wdowia = 100% jednego świadczenia + 15% drugiego (do 31.12.2026) albo + 25% (od 1.01.2027); wybierasz korzystniejszy wariant; razem najwyżej 3 × najniższa emerytura (5935,47 zł)',
 s:'Przykład z odc. #48: średnia emerytura kobiet 3662,52 zł i renta rodzinna 4515,44 zł, czyli 85% średniej emerytury mężczyzn 5312,28 zł (ZUS, „Struktura wysokości świadczeń wypłacanych przez ZUS po waloryzacji w marcu 2026 r.”). Zasady: ZUS, komunikat z 16.10.2026 – od 1.01.2027 r. 25% drugiego świadczenia, bez nowego wniosku; limit 5935,47 zł (3 × najniższa emerytura 1978,49 zł, do końca lutego 2027 r.). Warunki: m.in. 60 lat (kobieta) lub 65 lat (mężczyzna) i prawo do renty rodzinnej nabyte najwcześniej w wieku 55/60 lat. Kwoty brutto; wynik orientacyjny – dokładnie liczy kalkulator ZUS. Ceny w polach domyślnych (stan na 30.11.2026). To nie jest porada.'},
{id:'oplata-mocowa',nowe:true,nazwaListy:'Opłata mocowa 2027: ile płacisz?',og:'opłata mocowa',krot:'Opłata mocowa 2027',tk:'Opłata mocowa 2027: ile płacisz?',t:'Opłata mocowa 2027: ile płacisz na rachunku za prąd?',st:"Opłata mocowa 2027: ile płacisz za prąd?",
 sd:"Opłata mocowa w 2027 r. bez zmian: od 63,32 zł do 354,98 zł rocznie, zależnie od zużycia prądu. Sprawdź swój próg i ile daje zejście niżej.",
 k:'opłata mocowa 2027 progi opłaty mocowej rachunek za prąd 2027 ceny prądu 2027 stała opłata na fakturze za prąd ure ile wynosi opłata mocowa 2800 kwh',
 faq:[["Ile wynosi opłata mocowa w 2027 r.?","Dla gospodarstw domowych tyle samo co w 2026 r.: 4,29 zł, 10,31 zł, 17,18 zł albo 24,05 zł netto miesięcznie – zależnie od rocznego zużycia prądu (Informacja Prezesa URE nr 51/2026 z 30.10.2026). Z VAT to 63,32 zł, 152,18 zł, 253,58 zł albo 354,98 zł rocznie."],["Od czego zależy mój próg?","Od zużycia prądu z ostatnich 12 miesięcy: poniżej 500 kWh, od 500 do 1200 kWh, powyżej 1200 do 2800 kWh albo powyżej 2800 kWh. Operator sprawdza próg po każdym rozliczeniu (Enea, „Rynek mocy – pytania i odpowiedzi”)."],["Czy cena prądu w 2027 r. też się nie zmienia?","Tego ten kalkulator nie liczy. Ceny energii i dystrybucji na 2027 r. Prezes URE zatwierdza osobno, zwykle w drugiej połowie grudnia. Opłata mocowa to jedna stała pozycja na rachunku."]],
 rel:['g12','urzadzenie','czuwanie'],
 i:'Wpisz, ile prądu zużywasz przez rok (z faktury). Zobaczysz swoją opłatę mocową i ile brakuje do niższego progu.',
 in:[{id:'z',l:'Ile prądu zużywasz przez rok (przykład: tuż nad progiem 2800 kWh)',v:'2900',u:'kWh'}],
 f:v=>{const r2=x=>Math.round(x*100+1e-9)/100,ST=[[4.29,'poniżej 500 kWh'],[10.31,'500–1200 kWh'],[17.18,'powyżej 1200 do 2800 kWh'],[24.05,'powyżej 2800 kWh']];
  if(!(v.z>=0&&v.z<=100000))return{l:[],sk:'SPRAWDŹ DANE',sv:0,svt:'–',kol:'red',podKol:'red',pod:'Wpisz roczne zużycie prądu w kWh (z faktury).'};
  const i=v.z<500?0:v.z<=1200?1:v.z<=2800?2:3,rok=j=>r2(ST[j][0]*12*1.23),k=rok(i);
  const l=ST.map((s,j)=>[(j===i?'Twój próg: ':'')+s[1],zl(rok(j))]).concat([['Miesięcznie (z VAT)',zl(r2(ST[i][0]*1.23))],['Rocznie',zl(k)]]);
  const brak=i===0?0:i===1?Math.floor(v.z-500)+1:Math.ceil(v.z-(i===2?1200:2800));
  if(i>0)l.push(['Do niższego progu brakuje',brak+' kWh'],['Próg niżej: mniej rocznie',zl(r2(k-rok(i-1)))]);
  const z={a:'Za opłatę mocową zapłacisz',k:zk(k),b:'rocznie.',kol:'',p:i>0?'Zużyj o '+brak+' kWh mniej, a zapłacisz '+zk(rok(i-1))+' – o '+zk(r2(k-rok(i-1)))+' mniej.':'To najniższy próg.'};
  return{l,sk:'OPŁATA MOCOWA ROCZNIE',sv:k,svt:zl(k),kol:'',z,pod:''}},
 w:'opłata mocowa rocznie = stawka miesięczna dla Twojego progu × 12 × 1,23 (VAT); progi: poniżej 500 kWh, 500–1200 kWh, powyżej 1200 do 2800 kWh, powyżej 2800 kWh rocznie',
 s:'Przykład z odc. #49: zużycie 2900 kWh rocznie – tuż nad progiem 2800 kWh. Stawki opłaty mocowej dla gospodarstw domowych od 1.01 do 31.12.2027: 4,29 / 10,31 / 17,18 / 24,05 zł netto na miesiąc (Informacja Prezesa URE nr 51/2026 z 30.10.2026) – bez zmian wobec 2026 r. (Informacja nr 58/2025); VAT 23%. Próg zależy od zużycia z ostatnich 12 miesięcy (Enea, „Rynek mocy – pytania i odpowiedzi”). Ceny energii i dystrybucji na 2027 r. Prezes URE zatwierdza osobno. Ceny w polach domyślnych (stan na 30.11.2026). To nie jest porada.'},
{id:'ulga-internet',nowe:true,nazwaListy:'Ulga na internet: ile odzyskasz?',og:'ulga na internet',krot:'Ulga na internet',tk:'Ulga na internet: ile odzyskasz?',t:'Ulga na internet znika: ile jeszcze odzyskasz?',st:"Ulga na internet: ile odzyskasz w PIT?",
 sd:"Ulga na internet znika od 2027 r. Za 2026 r. odliczysz jeszcze do 760 zł – 91,20 zł mniej podatku przy 12%. Sprawdź, ile odzyskasz.",
 k:'ulga na internet ulga internetowa pit za 2026 odliczenie internetu od podatku zwrot podatku zeznanie roczne pit-37 pit/o 760 zł likwidacja ulgi 2027',
 faq:[["Do kiedy działa ulga na internet?","Ostatni raz można zacząć z niej korzystać w zeznaniu za 2026 r. Od 1 stycznia 2027 r. ulga znika (ustawa z 22.10.2026, Dz.U. 2026 poz. 1541), ale kto odliczy ją pierwszy raz za 2026 r., odliczy też za 2027 r."],["Ile można odliczyć?","Wydatki na internet do 760 zł w roku na osobę – od dochodu, nie od podatku. Przy podatku 12% to 91,20 zł mniej podatku, przy 32% – 243,20 zł. Ulga działa tylko w dwóch kolejnych latach i tylko u osób, które wcześniej z niej nie korzystały."],["Jakie dokumenty trzeba mieć?","Fakturę albo inny dokument (np. potwierdzenie przelewu) z Twoimi danymi, danymi sprzedawcy, rodzajem usługi i kwotą zapłaty. Zachowaj je na wypadek pytań urzędu."]],
 rel:['ulga-na-dziecko','wspolne-rozliczenie','pensja-netto'],
 i:'Wpisz, ile zapłaciłeś za internet w 2026 r. Zobaczysz, o ile mniej podatku zapłacisz.',
 in:[{id:'w',l:'Ile zapłaciłeś za internet w 2026 r. (limit ulgi: 760 zł)',v:'760',u:'zł'},{id:'s',l:'Twój podatek',v:'12',opt:[['12% (dochód do 120 000 zł)','12'],['32%','32']]},{id:'o',l:'Kto odlicza',v:'1',opt:[['1 osoba','1'],['2 osoby (np. mąż i żona)','2']]}],
 f:v=>{const r2=x=>Math.round(x*100+1e-9)/100;
  if(!(v.w>=0&&(v.s===12||v.s===32)&&(v.o===1||v.o===2)))return{l:[],sk:'SPRAWDŹ DANE',sv:0,svt:'–',kol:'red',podKol:'red',pod:'Wpisz, ile zapłaciłeś za internet (0 lub więcej).'};
  const od=Math.min(v.w,760),j=r2(od*v.s/100),zw=r2(j*v.o);
  const l=[['Odliczenie od dochodu (na osobę, najwyżej 760 zł)',zl(od)],['Mniej podatku na osobę ('+v.s+'%)',zl(j)],['Razem mniej podatku',zl(zw)]];
  const z={a:'Zapłacisz',k:zk(zw),b:'mniej podatku za 2026 r.',kol:'green',p:v.w>760?'Odliczysz najwyżej 760 zł na osobę.':'Ulga działa 2 lata z rzędu – jeśli wcześniej z niej nie korzystałeś.'};
  return{l,sk:'MNIEJ PODATKU',sv:zw,svt:zl(zw),kol:'green',z,pod:''}},
 w:'odliczenie = wydatki na internet w roku, najwyżej 760 zł na osobę; mniej podatku = odliczenie × stawka podatku (12% albo 32%) × liczba osób',
 s:'Przykład z odc. #50: pełny limit ulgi – 760 zł wydatków na internet w 2026 r. (art. 26 ust. 1 pkt 6a ustawy o PIT, Dz.U. 2026 poz. 592), podatek 12%. Ulga przysługuje w dwóch kolejnych latach, jeśli wcześniej z niej nie korzystano (art. 26 ust. 6h). Ustawa z 22.10.2026 (Dz.U. 2026 poz. 1541) uchyla ulgę dla dochodów od 1.01.2027; kto po raz pierwszy odliczy ją w zeznaniu za 2026 r., zachowuje ją w zeznaniu za 2027 r. (art. 5). Każda osoba odlicza swoje wydatki – na podstawie dokumentu ze swoimi danymi. Ceny w polach domyślnych (stan na 30.11.2026). To nie jest porada podatkowa.'},
{id:'ulga-na-dziecko',nowe:true,nazwaListy:'Ulga na dziecko 2026: ile zwrotu?',og:'ulga na dziecko',krot:'Ulga na dziecko',tk:'Ile wynosi ulga na dziecko?',t:'Ile wynosi ulga na dziecko za 2026 rok?',h1:'Ile wynosi ulga na dziecko?',st:"Ulga na dziecko 2026: ile zwrotu w PIT?",
 sd:"Ulga na dziecko za 2026 r.: 1112,04 zł na 1. i 2. dziecko, 2000,04 zł na 3., 2700 zł na 4. i kolejne. Wpisz, ile zarabiasz, i sprawdź swój zwrot.",
 k:'ulga na dziecko ulga na dzieci ulga prorodzinna 2026 pit za 2026 odliczenie na dziecko zwrot podatku na dzieci ile zwrotu z ulgi na dzieci 1112,04 zł limit dochodu 112 000 zł twój e-pit pit-37 rozliczenie roczne',
 faq:[["Ile wynosi ulga na dziecko za 2026 r.?","Za każdy miesiąc: 92,67 zł na pierwsze i drugie dziecko (1112,04 zł za cały rok), 166,67 zł na trzecie (2000,04 zł) i 225 zł na czwarte i każde kolejne (2700 zł) – art. 27f ustawy o PIT (tekst jednolity Dz.U. 2026 poz. 592). Za niepełny rok liczy się każdy miesiąc opieki nad dzieckiem."],["Jaki jest limit dochodu przy jednym dziecku?","112 000 zł w roku razem z mężem lub żoną (także u osoby samotnie wychowującej dziecko) i 56 000 zł u osoby bez ślubu, która nie wychowuje dziecka samotnie. Liczy się dochód po odjęciu składek na ZUS. Przy dwojgu i więcej dzieciach limitu dochodu nie ma."],["Co, jeśli mój podatek jest mniejszy niż ulga?","Urząd skarbowy zwróci różnicę, ale najwyżej do sumy składek na ZUS i zdrowotnej zapłaconych w roku (u małżonków – składek obojga). Przykład: płaca minimalna 2026 i dwoje dzieci – podatek 2011,80 zł, ulga 2224,08 zł, zwrot ponad podatek 212,28 zł."],["Do kiedy złożyć zeznanie za 2026 r.?","Od 15 lutego do 30 kwietnia 2027 r. (art. 45 ustawy o PIT) – np. w usłudze Twój e-PIT w e-Urzędzie Skarbowym. Ulgę na dzieci wpisuje się w zeznaniu, z numerami PESEL dzieci."]],
 rel:['wspolne-rozliczenie','pensja-netto','ulga-internet'],
 i:'Wpisz, ile masz dzieci i ile zarabiacie. Zobaczysz, ile dostaniesz z ulgi w PIT za 2026 rok.',
 in:[{id:'d',l:'Ile masz dzieci do 18 lat',v:'2',opt:[['1','1'],['2','2'],['3','3'],['4','4'],['5','5'],['6','6']]},
  {id:'b',l:'Twoja pensja brutto na miesiąc – kwota z umowy o pracę, przed potrąceniami (płaca minimalna 2026)',v:'4806',u:'zł'},
  {id:'m',l:'Pensja brutto męża lub żony, przed potrąceniami (0 – gdy nie pracuje albo nie masz)',v:'0',u:'zł',gdy:'s=0'},
  {id:'s',l:'Nie mamy ślubu, a dziecko wychowujemy we dwoje (przy 1 dziecku limit dochodu 56 000 zł; całą ulgę odliczasz Ty)',v:'0',chk:true}],
 f:v=>{const r2=x=>Math.round(x*100+1e-9)/100,UL=[1112.04,1112.04,2000.04];
  if(!(v.d>=1&&v.d<=10&&v.b>=0&&v.b<=30000&&v.m>=0&&v.m<=30000))return{l:[],sk:'SPRAWDŹ DANE',sv:0,svt:'–',kol:'red',podKol:'red',pod:'Wpisz liczbę dzieci i pensje brutto (od 0 do 30 000 zł miesięcznie).'};
  const n=Math.round(v.d),U=r2(Array.from({length:n},(_,i)=>UL[i]||2700).reduce((s,x)=>s+x,0)),mal=!v.s,ja=PIT26(v.b),on=PIT26(mal?v.m:0),dwoje=mal&&v.m>0;
  const lim=mal?112000:56000,doch=r2(ja.dl+on.dl),brak=n===1&&doch>lim,ulga=brak?0:U,pod=r2(ja.pod+on.pod),skl=r2(ja.sp+ja.zd+on.sp+on.zd);
  const odl=Math.min(ulga,pod),zw=r2(Math.min(r2(ulga-odl),skl)),raz=r2(odl+zw);
  const l=[['Ulga za 2026 r. ('+n+(n===1?' dziecko':' dzieci')+')',zl(U)]];
  if(n===1)l.push(['Dochód po składkach na ZUS'+(dwoje?' (razem)':'')+' – limit '+f1(lim)+' zł',zl(doch)]);
  l.push(['Podatek za 2026 r.'+(dwoje?' (oboje)':''),zl(pod)],['Ulga odjęta od podatku',zl(odl)],['Składki na ZUS i zdrowotna'+(dwoje?' (oboje)':'')+' – limit zwrotu',zl(skl)],['Zwrot ponad podatek',zl(zw)],['Razem z ulgi',zl(raz)]);
  const za=n===1?'dziecko':'dzieci';
  const z=brak?{a:'Dostaniesz',k:0,b:'z ulgi – dochód przekracza limit.',kol:'',p:'Przy 1 dziecku limit to '+f1(lim)+' zł dochodu w roku (po składkach na ZUS).'}
   :{a:'Dostaniesz ok.',k:raz,b:'z ulgi na '+za+'.',kol:'green',p:zw>0?(zw<r2(ulga-odl)?'Więcej nie odzyskasz: zwrot ponad podatek to najwyżej suma składek.':'W tym '+zk(zw)+' zwrotu ponad zapłacony podatek.'):'Tyle mniej podatku zapłacisz za 2026 r.'};
  return{l,sk:'Z ULGI NA DZIECI',sv:raz,svt:zl(raz),kol:'green',z,pod:'To wyliczenie orientacyjne – szczegóły w e-Urzędzie Skarbowym (Twój e-PIT).'}},
 w:'ulga za rok = 1112,04 zł na 1. i 2. dziecko + 2000,04 zł na 3. + 2700 zł na 4. i każde kolejne (przy 1 dziecku: tylko gdy dochód po składkach na ZUS ≤ 112 000 zł razem z małżonkiem, 56 000 zł bez ślubu); podatek = 12% × (12 × pensja brutto − 3000 zł kosztów − składki na ZUS) − 3600 zł (powyżej 120 000 zł: 10 800 zł + 32% nadwyżki); z ulgi = część odjęta od podatku + zwrot reszty, najwyżej do sumy składek na ZUS (13,71%) i zdrowotnej (9%)',
 s:'Przykład: rodzina z dwójką dzieci – jedno z rodziców pracuje na umowę o pracę za płacę minimalną 2026 r. (4806 zł brutto, Dz.U. 2025 poz. 1242), drugie nie ma dochodu (np. urlop wychowawczy). Zasady: ustawa o podatku dochodowym od osób fizycznych, tekst jednolity Dz.U. 2026 poz. 592 (api.sejm.gov.pl, stan prawny na 1.04.2026; odczyt 30.11.2026) – art. 27f (ulga na dzieci: kwoty, limit dochodu, zwrot do wysokości składek), art. 27 ust. 1 (skala: 12% i 32%, kwota zmniejszająca podatek 3600 zł), art. 22 ust. 2 pkt 1 (koszty 250 zł miesięcznie), art. 45 ust. 1 (zeznanie od 15 lutego do 30 kwietnia). Liczymy cały rok opieki nad dziećmi, jedną umowę o pracę, składki na ZUS 13,71% i zdrowotną 9%; bez innych ulg i dochodów, osoby do 26 lat z ulgą dla młodych – inaczej. To wyliczenie orientacyjne – szczegóły w e-Urzędzie Skarbowym (Twój e-PIT). Ceny w polach domyślnych (stan na 30.11.2026). To nie jest porada podatkowa.'},
{id:'wspolne-rozliczenie',nowe:true,nazwaListy:'Wspólne rozliczenie PIT: czy się opłaca?',og:'wspólne rozliczenie',krot:'Wspólne rozliczenie PIT',tk:'Czy opłaca się rozliczyć z mężem lub żoną?',t:'Czy opłaca się rozliczyć z mężem lub żoną?',h1:'Czy opłaca się rozliczyć z mężem lub żoną?',st:"Czy opłaca się wspólne rozliczenie PIT?",
 sd:"Wspólne rozliczenie PIT: ok. 2012 zł mniej podatku za 2026 r., gdy jedno zarabia płacę minimalną, a drugie nie pracuje. Wpisz swoje pensje i sprawdź.",
 k:'wspólne rozliczenie z mężem z żoną z małżonkiem pit razem czy opłaca się wspólne rozliczenie łączne opodatkowanie małżonków kwota wolna 30 000 zł próg 120 000 zł pit-37 za 2026 twój e-pit',
 faq:[["Kiedy wspólne rozliczenie się opłaca?","Gdy jedno z was zarabia mało (dochód po składkach poniżej 30 000 zł w roku, czyli mniej niż ok. 3190 zł brutto miesięcznie na umowie o pracę) – wtedy nie przepada część kwoty wolnej – albo gdy jedno zarabia ponad 120 000 zł rocznie i część dochodu zamiast 32% ma 12%. Gdy oboje zarabiacie podobnie, wyjdzie tyle samo."],["Kto może rozliczyć się wspólnie?","Małżonkowie we wspólności majątkowej przez cały 2026 r. (albo od ślubu do końca roku), także gdy jedno nie miało dochodu. Nie mogą, gdy choć jedno rozlicza firmę podatkiem liniowym albo ryczałtem (art. 6 ust. 2, 3 i 8 ustawy o PIT)."],["Jak liczy urząd?","Dodaje dochody obojga (po składkach na ZUS), liczy podatek od połowy tej sumy i mnoży go przez 2 (art. 6 ust. 2 ustawy o PIT). Wniosek wystarczy zaznaczyć w zeznaniu za 2026 r., które składa się od 15 lutego do 30 kwietnia 2027 r."]],
 rel:['ulga-na-dziecko','pensja-netto','ulga-internet'],
 i:'Wpisz pensje swoją i męża lub żony. Zobaczysz, ile zyskacie na wspólnym rozliczeniu PIT za 2026 rok.',
 in:[{id:'a',l:'Twoja pensja brutto na miesiąc – kwota z umowy o pracę, przed potrąceniami (płaca minimalna 2026)',v:'4806',u:'zł'},
  {id:'b',l:'Pensja brutto męża lub żony, przed potrąceniami (0 – gdy nie pracuje, np. urlop wychowawczy)',v:'0',u:'zł'}],
 f:v=>{const r2=x=>Math.round(x*100+1e-9)/100;
  if(!(v.a>=0&&v.a<=30000&&v.b>=0&&v.b<=30000))return{l:[],sk:'SPRAWDŹ DANE',sv:0,svt:'–',kol:'red',podKol:'red',pod:'Wpisz obie pensje brutto (od 0 do 30 000 zł miesięcznie).'};
  const A=PIT26(v.a),B=PIT26(v.b),os=r2(A.pod+B.pod),wsp=r2(2*PIT_SKALA((A.pb+B.pb)/2)),roz=r2(os-wsp);
  const l=[['Twój podatek osobno',zl(A.pod)],['Podatek męża lub żony osobno',zl(B.pod)],['Osobno razem',zl(os)],['Wspólnie: 2 × podatek od połowy dochodów',zl(wsp)],['Mniej podatku wspólnie',zl(roz)]];
  const mn=Math.min(A.pb,B.pb),mx=Math.max(A.pb,B.pb);
  const z=roz>=1?{a:'Wspólnie zapłacicie ok.',k:roz,b:'mniej podatku za 2026 r.',kol:'green',p:mx>120000&&mn<120000?'Bo mniejsza część dochodu wpada w próg 32%.':'Bo nie przepada kwota wolna osoby, która zarabia mniej.'}
   :{a:'Nic nie zyskacie',k:null,b:'– rozliczcie się osobno.',kol:'',p:'Wspólnie zapłacicie tyle samo co osobno.'};
  return{l,sk:'MNIEJ PODATKU WSPÓLNIE',sv:roz,svt:zl(roz),kol:'green',z,pod:'To wyliczenie orientacyjne – szczegóły w e-Urzędzie Skarbowym (Twój e-PIT).'}},
 w:'podatek osobno = 12% × (12 × pensja brutto − 3000 zł kosztów − składki na ZUS 13,71%) − 3600 zł, nie mniej niż 0 (powyżej 120 000 zł: 10 800 zł + 32% nadwyżki); wspólnie = 2 × podatek od połowy sumy obu dochodów; zysk = osobno razem − wspólnie',
 s:'Przykład: małżeństwo, w którym jedno pracuje na umowę o pracę za płacę minimalną 2026 r. (4806 zł brutto, Dz.U. 2025 poz. 1242), a drugie nie ma dochodu (np. urlop wychowawczy). Zasady: ustawa o podatku dochodowym od osób fizycznych, tekst jednolity Dz.U. 2026 poz. 592 (api.sejm.gov.pl, stan prawny na 1.04.2026; odczyt 30.11.2026) – art. 6 ust. 2, 3 i 8 (wspólne opodatkowanie małżonków: podwójny podatek od połowy łącznych dochodów; warunki), art. 27 ust. 1 (skala: 12% do 120 000 zł, 32% powyżej; kwota zmniejszająca podatek 3600 zł, czyli 30 000 zł bez podatku), art. 22 ust. 2 pkt 1 (koszty 250 zł miesięcznie), art. 45 ust. 1 (zeznanie od 15 lutego do 30 kwietnia). Liczymy jedną umowę o pracę u każdego, składki na ZUS 13,71%; bez ulg (np. na dzieci) i innych dochodów. To wyliczenie orientacyjne – szczegóły w e-Urzędzie Skarbowym (Twój e-PIT). Ceny w polach domyślnych (stan na 30.11.2026). To nie jest porada podatkowa.'},
{id:'akcyza-alkohol',nowe:true,nazwaListy:'Akcyza 2027: o ile drożej piwo, wino i wódka?',og:'akcyza',krot:'Akcyza 2027',tk:'Akcyza od 1 stycznia: o ile drożej?',t:'Akcyza od 1 stycznia 2027: o ile drożej piwo, wino i wódka?',st:"Akcyza 2027: o ile drożej piwo i wódka?",
 sd:"Akcyza na alkohol od 1 stycznia 2027 r.: piwo 0,5 l +0,17 zł, wino 0,75 l +0,44 zł, wódka 0,5 l +4,23 zł podatku w cenie. Sprawdź swoją butelkę.",
 k:'akcyza 2027 akcyza na alkohol podwyżka akcyzy ile zdrożeje wódka piwo wino szampan wino musujące ceny alkoholu od 1 stycznia 2027 podatek w cenie',
 faq:[["O ile rośnie akcyza od 1 stycznia 2027 r.?","Alkohol etylowy (np. wódka): z 8391 zł do 10 109 zł za hektolitr czystego alkoholu; piwo: z 11,47 zł do 13,82 zł za hektolitr i stopień Plato; wino: z 233 zł do 280,83 zł za hektolitr (ustawa z 22.10.2026, Dz.U. 2026 poz. 1540)."],["Czy o tyle wzrośnie cena w sklepie?","Niekoniecznie. Kalkulator pokazuje sam wzrost podatku: akcyzy i doliczonego do niej VAT 23%. Cenę na półce ustalają producent i sklep – może wzrosnąć mniej albo bardziej."],["Skąd 12 stopni Plato w piwie?","To założenie dla zwykłego jasnego piwa. Akcyza na piwo zależy od ekstraktu (stopni Plato), który producent podaje na etykiecie – mocniejsze piwo ma wyższy ekstrakt i wyższą akcyzę."]],
 rel:['sylwester','papierosy','wigilia'],
 i:'Wybierz, co kupujesz. Zobaczysz, o ile od 1 stycznia 2027 r. rośnie podatek w cenie.',
 in:[{id:'r',l:'Co kupujesz',v:'2',opt:[['Piwo 0,5 l','1'],['Wino 0,75 l (także musujące)','2'],['Wódka 0,5 l (40%)','3'],['Wódka 0,7 l (40%)','4'],['Wódka 1 l (40%)','5']],duze:true},{id:'n',l:'Ile sztuk',v:'1',u:'szt.'}],
 f:v=>{const r2=x=>Math.round(x*100+1e-9)/100,W={1:['piwo 0,5 l',.5,'p'],2:['wino 0,75 l',.75,'w'],3:['wódka 0,5 l',.5,'e'],4:['wódka 0,7 l',.7,'e'],5:['wódka 1 l',1,'e']}[v.r];
  if(!(W&&v.n>=1&&v.n<=1000))return{l:[],sk:'SPRAWDŹ DANE',sv:0,svt:'–',kol:'red',podKol:'red',pod:'Wybierz napój i wpisz liczbę sztuk (1 lub więcej).'};
  const n=Math.round(v.n),ak=S=>W[2]==='p'?S.p*12*W[1]/100:W[2]==='w'?S.w*W[1]/100:S.e*W[1]*.4/100,a26=ak({e:8391,p:11.47,w:233}),a27=ak({e:10109,p:13.82,w:280.83}),d=r2((a27-a26)*1.23),k=r2(d*n);
  const l=[['Akcyza w 2026 r. ('+W[0]+')',zl(r2(a26))],['Akcyza od 1.01.2027',zl(r2(a27))],['Wzrost akcyzy',zl(r2(a27-a26))],['Wzrost z VAT 23%',zl(d)],['Razem za '+n+' szt.',zl(k)]];
  const z={a:'Podatek rośnie o',k:zk(k),b:(n>1?'za '+n+' szt.':'na butelce')+' od 1 stycznia.',kol:'',p:'Cenę na półce ustalają producent i sklep – może wzrosnąć mniej albo bardziej.'};
  return{l,sk:'WIĘCEJ PODATKU',sv:k,svt:zl(k),kol:'',z,pod:''}},
 w:'akcyza = stawka × ilość: wódka – za hektolitr czystego alkoholu (pojemność × 40%), piwo – za hektolitr i stopień Plato (przyjęto 12), wino – za hektolitr; wzrost = (akcyza 2027 − akcyza 2026) × 1,23 (VAT)',
 s:'Przykład: butelka wina 0,75 l (także musującego). Stawki akcyzy od 1.01.2027 (ustawa z 22.10.2026, Dz.U. 2026 poz. 1540): alkohol etylowy 10 109 zł za hektolitr 100% vol., piwo 13,82 zł za hektolitr i stopień Plato, wino 280,83 zł za hektolitr; w 2026 r.: 8391 zł, 11,47 zł, 233 zł (ustawa o podatku akcyzowym, art. 165a; podatki.gov.pl). Piwo: 12 stopni Plato – założenie; wódka: 40%. To wzrost samego podatku (akcyza z VAT 23%), nie ceny w sklepie. Ceny w polach domyślnych (stan na 30.11.2026). To nie jest porada.'},
{id:'abonament-rtv',nowe:true,nazwaListy:'Abonament RTV 2027: ile z góry za rok?',og:'abonament RTV',krot:'Abonament RTV 2027',tk:'Abonament RTV: ile dasz z góry za rok?',t:'Abonament RTV 2027: ile zostaje, gdy płacisz z góry?',st:"Abonament RTV 2027: ile z góry za rok?",
 sd:"Abonament RTV 2027: 34,50 zł miesięcznie. Za cały rok z góry 372,60 zł zamiast 414 zł – 41,40 zł mniej. Termin: 25 stycznia 2027 r.",
 k:'abonament rtv 2027 abonament radiowo-telewizyjny opłata abonamentowa telewizor radio poczta polska zniżka za rok z góry do 25 stycznia krrit ile wynosi abonament rtv',
 faq:[["Ile kosztuje abonament RTV w 2027 r.?","34,50 zł miesięcznie za telewizor (albo telewizor i radio) i 10,80 zł za samo radio – rozporządzenie KRRiT z 13.05.2026 (Dz.U. 2026 poz. 664). W 2026 r. było to 30,50 zł i 9,50 zł."],["Ile daje zapłata z góry?","Za cały rok: 372,60 zł zamiast 414 zł (10% zniżki, 41,40 zł mniej); za samo radio 116,70 zł zamiast 129,60 zł. Za 6 miesięcy zniżka to 5%, za 3 miesiące 4%, za 2 miesiące 3% (Dz.U. 2026 poz. 665). Warunek: wpłata do 25. dnia pierwszego miesiąca – za cały rok do 25 stycznia 2027 r."],["Kto nie płaci abonamentu?","Między innymi osoby, które ukończyły 75 lat, osoby z I grupą inwalidzką i osoby po 60. roku życia z niską emeryturą – pełna lista jest w art. 4 ustawy o opłatach abonamentowych. Poza osobami po 75. roku życia zwolnienie trzeba zgłosić na poczcie."]],
 rel:['abonament','streaming','oplata-mocowa'],
 i:'Wybierz, za co płacisz i za ile miesięcy z góry. Zobaczysz, ile zostaje w kieszeni.',
 in:[{id:'o',l:'Za co płacisz',v:'1',opt:[['Telewizor (albo telewizor i radio)','1'],['Samo radio','2']],duze:true},{id:'m',l:'Za ile miesięcy płacisz z góry',v:'12',opt:[['cały rok','12'],['6 miesięcy','6'],['3 miesiące','3'],['2 miesiące','2']]}],
 f:v=>{const r2=x=>Math.round(x*100+1e-9)/100,T={1:[34.5,{2:67,3:99.4,6:196.7,12:372.6}],2:[10.8,{2:21,3:31.1,6:61.6,12:116.7}]}[v.o];
  if(!(T&&T[1][v.m]))return{l:[],sk:'SPRAWDŹ DANE',sv:0,svt:'–',kol:'red',podKol:'red',pod:'Wybierz odbiornik i liczbę miesięcy.'};
  const mies=r2(T[0]*v.m),zg=T[1][v.m],roz=r2(mies-zg),ok=v.m===12?'cały rok':v.m+(v.m===6?' miesięcy':' miesiące');
  const l=[['Co miesiąc: '+v.m+' × '+zl(T[0]),zl(mies)],['Z góry za '+ok,zl(zg)],['Zostaje w kieszeni',zl(roz)]];
  const z={a:'Zostaje Ci',k:zk(roz),b:'przy wpłacie za '+ok+' z góry.',kol:'green',p:'Płacisz '+zk(zg)+' zamiast '+zk(mies)+'. Termin: '+(v.m===12?'do 25 stycznia 2027 r.':'do 25. dnia pierwszego miesiąca.')};
  return{l,sk:'ZOSTAJE W KIESZENI',sv:roz,svt:zl(roz),kol:'green',z,pod:''}},
 w:'co miesiąc = stawka miesięczna × liczba miesięcy; z góry = kwota po zniżce z rozporządzenia (2 miesiące −3%, 3 miesiące −4%, 6 miesięcy −5%, rok −10%); zostaje = różnica',
 s:'Przykład z odc. #52: telewizor (albo telewizor i radio), cały 2027 r. z góry. Opłaty w 2027 r.: 34,50 zł miesięcznie, radio 10,80 zł (rozporządzenie KRRiT z 13.05.2026, Dz.U. 2026 poz. 664); z góry za rok 372,60 zł i 116,70 zł, za 6 miesięcy 196,70 zł i 61,60 zł, za 3 miesiące 99,40 zł i 31,10 zł, za 2 miesiące 67,00 zł i 21,00 zł (Dz.U. 2026 poz. 665). Zniżka przysługuje przy wpłacie z góry do 25. dnia pierwszego miesiąca okresu (Poczta Polska, rtv.poczta-polska.pl). Zwolnieni z opłat m.in. po ukończeniu 75 lat (art. 4 ustawy o opłatach abonamentowych). Ceny w polach domyślnych (stan na 30.11.2026). To nie jest porada.'},
{id:'papierosy',nowe:true,nazwaListy:'Paczka papierosów dziennie: ile rocznie?',og:'palenie',krot:'Papierosy: ile rocznie',tk:'Paczka papierosów dziennie: ile rocznie?',t:'Paczka papierosów dziennie: ile to kosztuje przez rok?',st:"Ile kosztuje palenie? Paczka dziennie",
 sd:"Paczka papierosów dziennie w średniej cenie 20,63 zł to 7529,95 zł rocznie. Od 1 stycznia 2027 r. akcyza rośnie o 15%. Wpisz swoją cenę.",
 k:'papierosy ile kosztuje palenie paczka papierosów cena paczka dziennie rzucić palenie rzucam palenie fajki akcyza na papierosy 2027 ile wydaję na papierosy',
 faq:[["Skąd cena paczki 20,63 zł?","To średnia ważona detaliczna cena papierosów na 2026 r. ogłoszona przez Ministra Finansów i Gospodarki: 1031,46 zł za 1000 sztuk (M.P. 2025 poz. 1273), czyli 20,63 zł za paczkę 20 sztuk. Wpisz cenę swojej paczki."],["Ile kosztuje paczka dziennie?","Przy 20,63 zł za paczkę: 144,41 zł tygodniowo, 618,90 zł miesięcznie (30 dni) i 7529,95 zł rocznie."],["O ile drożeją papierosy od 1 stycznia 2027 r.?","Stała część akcyzy rośnie z 414 zł do 476,10 zł za 1000 sztuk, czyli o 15% (ustawa o podatku akcyzowym). W paczce 20 sztuk to 1,24 zł więcej akcyzy, a z VAT 1,53 zł. Ostateczną cenę ustala producent."]],
 rel:['akcyza-alkohol','kawa','woda'],
 i:'Wpisz cenę paczki i ile paczek palisz w tygodniu. Zobaczysz, ile to kosztuje przez rok.',
 in:[{id:'c',l:'Cena paczki (średnia cena wg Ministerstwa Finansów, 20 sztuk)',v:'20,63',u:'zł'},{id:'n',l:'Ile paczek w tygodniu',v:'7',u:''}],
 ud:{l:'Udostępnij komuś, kto pali',t:(r,v)=>(v.n===7?'Paczka dziennie to ':'Papierosy (paczek w tygodniu: '+f1(v.n)+') to ')+zlc(r.sv)+' rocznie. Sprawdź swoje:'},
 f:v=>{const r2=x=>Math.round(x*100+1e-9)/100;
  if(!(v.c>0&&v.n>0&&v.n<=100))return{l:[],sk:'SPRAWDŹ DANE',sv:0,svt:'–',kol:'red',podKol:'red',pod:'Wpisz cenę paczki i liczbę paczek w tygodniu (większe od zera).'};
  const rok=r2(v.c*v.n*365/7),ak=r2(62.1/1000*20*1.23);
  const l=[['Tydzień',zl(r2(v.c*v.n))],['Miesiąc (30 dni)',zl(r2(v.c*v.n*30/7))],['Rok',zl(rok)],['Akcyza od 1.01.2027: więcej podatku w paczce',zl(ak)],['Wyższa akcyza przez rok',zl(r2(62.1/1000*20*1.23*v.n*365/7))]];
  const z={a:'Bez papierosów zostaje Ci',k:zk(rok),b:'rocznie.',kol:'green',p:'Od 1 stycznia 2027 r. w każdej paczce jest '+zk(ak)+' więcej podatku.'};
  return{l,sk:'PALENIE ROCZNIE',sv:rok,svt:zl(rok),kol:'',z,pod:''}},
 w:'rok = cena paczki × paczki w tygodniu × 365 ÷ 7; wyższa akcyza w paczce = (476,10 zł − 414 zł) ÷ 1000 sztuk × 20 sztuk × 1,23 (VAT) = 1,53 zł',
 s:'Przykład z odc. #53: paczka 20 sztuk dziennie w średniej cenie 20,63 zł – średnia ważona detaliczna cena sprzedaży papierosów na 2026 r.: 1031,46 zł za 1000 sztuk (obwieszczenie Ministra Finansów i Gospodarki z 12.12.2025, M.P. 2025 poz. 1273). Akcyza na papierosy: 414 zł za 1000 sztuk i 32,05% ceny w 2026 r., 476,10 zł i 32,05% od 2027 r. (ustawa o podatku akcyzowym, art. 99 i 165a, Dz.U. 2026 poz. 412). Ostateczną cenę paczki ustala producent. Telefoniczna Poradnia Pomocy Palącym: 801 108 108 (jakrzucicpalenie.pl). Ceny w polach domyślnych (stan na 30.11.2026). To nie jest porada.'},
{id:'fajerwerki',nowe:true,nazwaListy:'Fajerwerki: ile kosztuje minuta pokazu?',og:'fajerwerki',krot:'Fajerwerki: minuta pokazu',tk:'Fajerwerki: ile kosztuje minuta pokazu?',t:'Fajerwerki w domu: ile kosztuje minuta pokazu?',st:"Ile kosztują fajerwerki? Cena za minutę",
 sd:"Bateria 100 strzałów za 308,30 zł strzela ok. 74 sekundy – to 249,97 zł za minutę pokazu, ponad 4 zł za sekundę. Wpisz cenę i czas swojej baterii.",
 k:'fajerwerki ile kosztują fajerwerki cena fajerwerków bateria 100 strzałów wyrzutnia petardy sztuczne ognie pokaz fajerwerków nowy rok 31 grudnia koszt pokazu',
 faq:[["Ile kosztuje minuta pokazu fajerwerków?","W naszym przykładzie od 184,36 zł do 499,20 zł: Triplex Great Choice For Happy Time (100 strzałów, ok. 95 sekund, 291,90 zł) – 184,36 zł za minutę; Surex Ultra Energy (100 strzałów, ok. 74 sekundy, 308,30 zł) – 249,97 zł; Surex Midnight Reaper (25 strzałów, ok. 15 sekund, 124,80 zł) – 499,20 zł (pyrotechshop.pl, 30.11.2026)."],["Skąd wiadomo, ile sekund strzela bateria?","Sklepy i producenci podają orientacyjny czas trwania w opisie produktu, np. „około 74 sekund”. Wpisz go w drugie pole."],["Co zmienia wynik?","Liczba strzałów, kaliber i efekty. Większy kaliber kosztuje więcej: Triplex King 2 (100 strzałów, 30 mm, 60 sekund) to 627,10 zł. Miejskie imprezy sylwestrowe mają wstęp bezpłatny."]],
 rel:['sylwester','prad-swieta','lampki'],
 i:'Wpisz cenę baterii i ile sekund strzela. Zobaczysz, ile kosztuje minuta pokazu.',
 in:[{id:'c',l:'Cena baterii (Surex Ultra Energy, 100 strzałów, pyrotechshop.pl)',v:'308,30',u:'zł'},{id:'t',l:'Ile sekund strzela (z opisu produktu)',v:'74',u:'s'}],
 f:v=>{const r2=x=>Math.round(x*100+1e-9)/100;
  if(!(v.c>0&&v.t>0))return{l:[],sk:'SPRAWDŹ DANE',sv:0,svt:'–',kol:'red',podKol:'red',pod:'Wpisz cenę baterii i czas pokazu w sekundach (większe od zera).'};
  const sek=r2(v.c/v.t),min=r2(v.c/v.t*60);
  const l=[['Cena baterii',zl(v.c)],['Czas pokazu',f1(v.t)+' s'],['Za sekundę',zl(sek)],['Za minutę pokazu',zl(min)]];
  const z={a:'Za minutę pokazu płacisz',k:zk(min),b:'– '+zk(sek)+' za sekundę.',kol:'',p:'Im dłużej strzela bateria, tym tańsza minuta.'};
  return{l,sk:'MINUTA POKAZU',sv:min,svt:zl(min),kol:'',z,pod:''}},
 w:'cena za sekundę = cena baterii ÷ czas pokazu w sekundach; cena za minutę = cena za sekundę × 60',
 s:'Przykład z odc. #51: bateria Surex Ultra Energy – 100 strzałów, kaliber 25 mm, czas trwania ok. 74 sekundy, 308,30 zł brutto (pyrotechshop.pl, karta produktu). W filmie także: Surex Midnight Reaper (25 strzałów, ok. 15 sekund, 124,80 zł) i Triplex Great Choice For Happy Time (100 strzałów, ok. 95 sekund, 291,90 zł) z tego samego sklepu. Czas trwania jest orientacyjny – z opisu sklepu. Ceny w polach domyślnych (stan na 30.11.2026): Surex Ultra Energy, 100 strzałów 308,30 zł (pyrotechshop.pl; czas trwania ok. 74 s wg opisu sklepu). To nie jest porada.'},
{id:'frytki',kosz:true,nowe:true,nazwaListy:'Frytki: mrożone czy domowe z ziemniaków?',og:'frytki',krot:'Frytki: mrożone czy domowe',tk:'Frytki mrożone czy domowe: co taniej?',t:'Frytki mrożone czy domowe z ziemniaków: co taniej?',st:"Frytki mrożone czy domowe: co taniej?",
 sd:"Pół kilo gotowych frytek: mrożone z piekarnika 10,37 zł, z airfryera 9,68 zł, domowe z ziemniaków 4,48 zł. Wpisz swoje ceny i zobacz, ile zostaje rocznie.",
 k:'frytki frytki mrożone domowe frytki frytki z ziemniaków frytki z piekarnika frytki z airfryera ile kosztują frytki ziemniaki na frytki aviko mccain smażenie frytek kartofle',
 faq:[["Ile kosztuje porcja frytek?","Pół kilo gotowych frytek (ceny regularne Frisco.pl, 30.11.2026): mrożone z piekarnika 10,37 zł, mrożone z airfryera 9,68 zł, domowe z ziemniaków smażone w garnku 4,48 zł. Domowe są ponad 2 razy tańsze."],["Ile ziemniaków trzeba na pół kilo frytek?","Ok. 1,14 kg. Przy obieraniu odpada ok. 20% (USDA, Food Yields), a przy smażeniu frytki tracą ok. 45% wagi: 500 g ÷ (0,80 × 0,55) = 1136 g. Mrożone tracą w piekarniku ok. 22% – na pół kilo trzeba ok. 641 g z paczki."],["Ile oleju zużywają domowe frytki?","Liczymy olej, który wsiąka: ok. 13 g w 100 g frytek (USDA FoodData Central), czyli ok. 72 ml na pół kilo – 0,58 zł przy 8,09 zł za litr. Reszta oleju zostaje w garnku."]],
 rel:['airfryer','pizza','swieze-czy-mrozone'],
 i:'Wpisz ceny ze sklepu i ile razy w tygodniu jecie frytki. Porcja to pół kilo gotowych frytek.',
 in:[{id:'m',l:'Mrożone frytki za kg (AVIKO Original 750 g – 10,99 zł, Frisco.pl)',v:'14,65',u:'zł/kg'},{id:'z',l:'Ziemniaki za kg (BIAŁUTY na placki i frytki 2 kg – 5,49 zł)',v:'2,75',u:'zł/kg'},{id:'n',l:'Ile porcji (pół kilo frytek) w tygodniu',v:'1',u:''},
  {id:'s',l:'Mrożone robisz',v:'0',opt:[['w piekarniku (1,0 kWh)','0'],['w airfryerze (0,3 kWh)','1']]},{id:'o',l:'Olej (KUJAWSKI rzepakowy 1 l)',v:'8,09',u:'zł/l'},{id:'e',l:'Prąd na smażenie w garnku (płyta elektryczna, szacunek)',v:'0,8',u:'kWh'},Object.assign({},PRAD)],
 f:v=>{const r2=x=>Math.round(x*100+1e-9)/100;
  if(!(v.m>0&&v.z>0&&v.n>=0&&v.n<=50&&v.o>=0&&v.e>=0&&v.p>0))return{l:[],sk:'SPRAWDŹ DANE',sv:0,svt:'–',kol:'red',podKol:'red',pod:'Wpisz ceny (większe od zera) i liczbę porcji w tygodniu (0–50).'};
  const af=v.s===1,gm=0.5/0.78,gz=0.5/(0.80*0.55),ol=0.5*0.131/0.915,ep=af?0.3:1.0;
  const mr=gm*v.m+ep*v.p,dm=gz*v.z+ol*v.o+v.e*v.p,roz=mr-dm,rok=r2(roz*v.n*52);
  const l=[[(af?'Mrożone z airfryera':'Mrożone z piekarnika')+': porcja 500 g',zl(r2(mr))],['– frytki z paczki ('+Math.round(gm*1000)+' g)',zl(r2(gm*v.m))],['– prąd ('+f1(ep)+' kWh)',zl(r2(ep*v.p))],['Domowe smażone: porcja 500 g',zl(r2(dm))],['– ziemniaki ('+Math.round(gz*1000)+' g przed obraniem)',zl(r2(gz*v.z))],['– olej, który wsiąka ('+Math.round(ol*1000)+' ml)',zl(r2(ol*v.o))],['– prąd ('+f1(v.e)+' kWh)',zl(r2(v.e*v.p))],['Różnica na porcji',zl(r2(Math.abs(roz)))],['Różnica rocznie',zl(Math.abs(rok))]];
  const z=roz>=0?{a:'Zaoszczędzisz',k:zk(Math.abs(rok)),b:'rocznie na domowych frytkach.',kol:'green',p:'Porcja domowych: '+zk(r2(dm))+' zamiast '+zk(r2(mr))+'. Za to ok. kwadrans obierania i krojenia.'}:{a:'Mrożone wyjdą taniej o',k:zk(Math.abs(rok)),b:'rocznie.',kol:'',p:'Porcja mrożonych: '+zk(r2(mr))+', domowych: '+zk(r2(dm))+'.'};
  return{l,sk:'OSZCZĘDNOŚĆ ROCZNIE',sv:rok,svt:zl(rok),kol:roz>=0?'green':'',z,pod:''}},
 w:'porcja = 500 g gotowych frytek; mrożone: 500 g ÷ 0,78 (parowanie w piekarniku 22%) × cena za kg + prąd (piekarnik 1,0 kWh, airfryer 0,3 kWh) × cena prądu; domowe: 500 g ÷ (0,80 × 0,55) ziemniaków (odpad 20%, ubytek przy smażeniu 45%) × cena za kg + olej 65,5 g (13,1 g w 100 g) ÷ 0,915 g/ml × cena oleju + prąd płyty × cena prądu; rocznie = różnica × porcje w tygodniu × 52',
 s:'Przykład z odc. #54: porcja 500 g gotowych frytek, ceny regularne Frisco.pl (30.11.2026): AVIKO Original frytki proste mrożone 750 g 10,99 zł (14,65 zł/kg), BIAŁUTY ziemniaki na placki i frytki 2 kg 5,49 zł (2,75 zł/kg), KUJAWSKI olej rzepakowy 1 l 8,09 zł. Wydajność: USDA, Food Yields Summarized by Different Stages of Preparation (Agriculture Handbook No. 102): mrożone frytki w piekarniku 78%, ziemniaki obierane ręcznie 80%, smażone na frytki 55%; airfryer liczony jak piekarnik. Olej: 13,1 g tłuszczu w 100 g frytek smażonych z surowych ziemniaków (USDA FoodData Central). Prąd: piekarnik 1,0 kWh, airfryer 0,3 kWh na porcję (test Stiftung Warentest, jak w odc. #12), płyta 0,8 kWh – szacunek (2 kW × 24 min). Ceny w polach domyślnych (stan na 30.11.2026): mrożone frytki AVIKO Original 14,65 zł/kg, ziemniaki BIAŁUTY 2,75 zł/kg, olej KUJAWSKI 8,09 zł/l (Frisco.pl, ceny regularne). To nie jest porada.'},
{id:'woda',nowe:true,nazwaListy:'Woda: z butelek czy z dzbanka z filtrem?',og:'woda',krot:'Woda: butelki czy dzbanek',tk:'Woda z butelek czy z dzbanka: co taniej?',t:'Woda z butelek czy z dzbanka z filtrem: co taniej?',st:"Woda z butelek czy dzbanek z filtrem?",
 sd:"Woda dla 2 osób (1,5 l dziennie): z butelek 1598,70 zł rocznie, z dzbanka z filtrem 407,89 zł, sama kranówka 17,90 zł. Kaucja 50 gr wraca, gdy oddasz butelkę.",
 k:'woda woda butelkowana woda mineralna woda źródlana zgrzewka wody butelki dzbanek z filtrem dzbanek filtrujący brita wkład filtrujący kranówka woda z kranu kaucja za butelki system kaucyjny ile kosztuje woda',
 faq:[["Ile kosztuje woda z butelek przez rok?","Dla 2 osób po 1,5 l dziennie (1095 l) to 730 butelek 1,5 l. Przy PRIMAVERA 6 × 1,5 l za 13,14 zł (Frisco.pl, 30.11.2026): 1598,70 zł rocznie, jeśli oddajesz butelki. Wyrzucane butelki: dodatkowo 365 zł kaucji, razem 1963,70 zł."],["Ile kosztuje dzbanek z filtrem przez rok?","407,89 zł w pierwszym roku dla 2 osób: dzbanek BRITA Marella z 3 wkładami 139,99 zł, 10 kolejnych wkładów po 25 zł (zestaw 3+1 za 99,99 zł) i 1095 l wody z kranu za 17,90 zł. Wkład wymieniasz co 4 tygodnie (producent)."],["Ile wynosi kaucja za butelkę i jak ją odzyskać?","50 gr za plastikową butelkę do 3 l i puszkę do 1 l, 1 zł za szklaną butelkę wielokrotnego użytku (Dz.U. 2024 poz. 1046). System działa od października 2025: pustą, niezgniecioną butelkę ze znakiem kaucji oddajesz w sklepie albo w automacie, bez paragonu (gov.pl)."]],
 rel:['czajnik','kawa','opakowanie'],
 i:'Wpisz, ile osób pije wodę, ile litrów dziennie i ile płacisz za zgrzewkę. Zobaczysz koszt roku: butelki, dzbanek z filtrem i kranówka.',
 in:[{id:'os',l:'Ile osób pije wodę',v:'2',u:''},{id:'l',l:'Litrów dziennie na osobę',v:'1,5',u:'l'},{id:'b',l:'Zgrzewka 6 × 1,5 l (PRIMAVERA niegazowana, Frisco.pl)',v:'13,14',u:'zł'},{id:'ok',l:'Oddaję butelki (kaucja 50 gr wraca)',v:'1',chk:true},
  {id:'dz',l:'Dzbanek z 3 wkładami (BRITA Marella + 3 MAXTRA PRO)',v:'139,99',u:'zł'},{id:'wk',l:'Jeden wkład (BRITA Maxtra, zestaw 3+1 za 99,99 zł)',v:'25,00',u:'zł'},{id:'t',l:'Woda z kranu z odprowadzeniem ścieków (z rachunku)',v:'16,35',u:'zł/m³'}],
 f:v=>{const r2=x=>Math.round(x*100+1e-9)/100;
  if(!(v.os>0&&v.os<=20&&v.l>0&&v.l<=10&&v.b>0&&v.dz>=0&&v.wk>=0&&v.t>=0))return{l:[],sk:'SPRAWDŹ DANE',sv:0,svt:'–',kol:'red',podKol:'red',pod:'Wpisz liczbę osób (1–20), litry dziennie (do 10) i cenę zgrzewki (większe od zera).'};
  const L=v.os*v.l*365,but=L/1.5,kb=but*v.b/6,ka=v.ok?0:but*0.5,B=kb+ka,wkl=Math.max(13,L/100),dok=Math.max(0,wkl-3),K=L/1000*v.t,D=v.dz+dok*v.wk+K,roz=r2(B-D);
  const l=[['Wody rocznie',f1(L)+' l ('+f1(but)+' butelek 1,5 l)'],['Butelki: woda',zl(r2(kb))],['Butelki: kaucja, która przepada',zl(r2(ka))],['Butelki razem rocznie',zl(r2(B))],['Dzbanek z 3 wkładami',zl(v.dz)],['Dokupione wkłady ('+f1(dok)+' × '+zl(v.wk)+')',zl(r2(dok*v.wk))],['Woda z kranu do dzbanka',zl(r2(K))],['Dzbanek z filtrem razem rocznie',zl(r2(D))],['Sama kranówka rocznie',zl(r2(K))],[roz>=0?'Dzbanek taniej o':'Butelki taniej o',zl(Math.abs(roz))]];
  const z=roz>=0?{a:'Zaoszczędzisz',k:zk(Math.abs(roz)),b:'rocznie z dzbankiem z filtrem.',kol:'green',p:(v.ok?'Butelki: ':'Butelki z kaucją, która przepada: ')+zk(r2(B))+' rocznie, dzbanek: '+zk(r2(D))+'.'}:{a:'Butelki wyjdą taniej o',k:zk(Math.abs(roz)),b:'rocznie.',kol:'',p:'Dzbanek: '+zk(r2(D))+', butelki: '+zk(r2(B))+'.'};
  return{l,sk:'OSZCZĘDNOŚĆ ROCZNIE',sv:roz,svt:zl(roz),kol:roz>=0?'green':'',z,pod:''}},
 w:'woda rocznie = osoby × litry dziennie × 365; butelek 1,5 l = woda ÷ 1,5; butelki = liczba butelek × cena zgrzewki ÷ 6 (+ 0,50 zł kaucji za butelkę, gdy jej nie oddajesz); dzbanek = dzbanek z 3 wkładami + (wkłady − 3) × cena wkładu + woda ÷ 1000 × taryfa (wkłady = większe z: 13 – co 4 tygodnie, woda ÷ 100 l); kranówka = woda ÷ 1000 × taryfa',
 s:'Przykład z odc. #55: 2 osoby po 1,5 l dziennie (1095 l rocznie), ceny regularne Frisco.pl (30.11.2026): PRIMAVERA naturalna woda źródlana niegazowana 6 × 1,5 l 13,14 zł + kaucja 3,00 zł; BRITA dzbanek Marella + 3 wkłady MAXTRA PRO Pure Performance 139,99 zł; wkłady Maxtra Pure Performance 3+1 szt. 99,99 zł. Wkład wymieniasz co 4 tygodnie (brita.pl), do 100 l (karta produktu). Kaucja 0,50 zł za plastikową butelkę do 3 l – rozporządzenie Ministra Klimatu i Środowiska, Dz.U. 2024 poz. 1046; system kaucyjny działa od października 2025 (gov.pl). Kranówka: taryfa dużego miasta 16,35 zł/m³ z odprowadzeniem ścieków (od 11.07.2026) – wpisz stawkę ze swojego rachunku. Ceny w polach domyślnych (stan na 30.11.2026): zgrzewka PRIMAVERA 6 × 1,5 l 13,14 zł, dzbanek BRITA Marella z 3 wkładami 139,99 zł, wkład BRITA Maxtra 25,00 zł (Frisco.pl, ceny regularne). To nie jest porada.'},
{id:'kawa',nowe:true,nazwaListy:'Kawa: z kapsułek czy mielona?',og:'kawa z kapsułek',krot:'Kawa: kapsułki czy mielona',tk:'Kawa z kapsułek czy mielona: co taniej?',t:'Kawa z kapsułek czy mielona: co taniej?',st:"Kawa z kapsułek czy mielona: co taniej?",
 sd:"2 kawy dziennie: z kapsułki 1,50 zł, z kawy mielonej 0,43 zł za filiżankę – 778 zł rocznie różnicy. Wpisz swoje ceny i sprawdź.",
 k:'kawa kawa z kapsułek kapsułki do kawy kapsułki nespresso dolce gusto kawa mielona kawa ziarnista ekspres kapsułkowy ekspres przelewowy kawiarka espresso filiżanka ile kosztuje kawa jacobs tchibo lavazza starbucks l\'or',
 faq:[["Ile kosztuje kawa z kapsułki?","W przykładzie 1,50 zł: MK CAFE Espresso, 10 kapsułek do ekspresów Nespresso za 14,99 zł (Frisco.pl, cena regularna, 1.12.2026). Markowe kapsułki są droższe – STARBUCKS Espresso Roast 10 szt. za 32,99 zł, czyli 3,30 zł za kawę."],["Ile kosztuje kawa z kawy mielonej?","0,43 zł, gdy weźmiesz tyle kawy co w kapsułce (5,7 g): JACOBS Krönung 500 g za 37,99 zł (Frisco.pl, 1.12.2026). Do kawiarki albo ekspresu przelewowego ludzie sypią często więcej – wpisz swoją ilość w ustawieniach."],["Ile zaoszczędzę na kawie w rok?","Przy 2 kawach dziennie 778,12 zł: 1,07 zł różnicy na każdej filiżance × 730 kaw. Nie liczymy ceny ekspresu ani prądu – do obu sposobów potrzebny jest ekspres albo kawiarka."]],
 rel:['czajnik','woda','opakowanie'],
 i:'Wpisz, ile kaw pijesz dziennie i ile płacisz za kapsułki i kawę mieloną. Zobaczysz różnicę za cały rok.',
 in:[{id:'n',l:'Ile kaw pijesz dziennie',v:'2',u:''},{id:'k',l:'Kapsułki – cena opakowania (MK CAFE Espresso, 10 szt.)',v:'14,99',u:'zł'},{id:'m',l:'Kawa mielona – cena opakowania (JACOBS Krönung, 500 g)',v:'37,99',u:'zł'},
  {id:'ks',l:'Ile kapsułek w opakowaniu',v:'10',u:'szt.'},{id:'w',l:'Waga opakowania kawy mielonej',v:'500',u:'g'},{id:'g',l:'Ile gramów kawy na filiżankę (tyle co w kapsułce MK CAFE)',v:'5,7',u:'g'}],
 f:v=>{const r2=x=>Math.round(x*100+1e-9)/100;
  if(!(v.n>0&&v.n<=20&&v.k>0&&v.m>0&&v.ks>0&&v.w>0&&v.g>0))return{l:[],sk:'SPRAWDŹ DANE',sv:0,svt:'–',kol:'red',podKol:'red',pod:'Wpisz liczbę kaw dziennie (1–20) i ceny opakowań (większe od zera).'};
  const kap=v.k/v.ks,mi=v.m/v.w*v.g,d=kap-mi,rok=r2(d*v.n*365);
  const l=[['Kapsułka: jedna kawa',zl(r2(kap))],['Kawa mielona: jedna kawa ('+f1(v.g)+' g)',zl(r2(mi))],['Różnica na jednej kawie',zl(r2(Math.abs(d)))],['Kapsułki rocznie',zl(r2(kap*v.n*365))],['Kawa mielona rocznie',zl(r2(mi*v.n*365))],[rok>=0?'Mielona taniej rocznie o':'Kapsułki taniej rocznie o',zl(Math.abs(rok))]];
  const z=rok>=0?{a:'Zaoszczędzisz',k:zk(rok),b:'rocznie, gdy kawę z kapsułek zamienisz na mieloną.',kol:'green',p:'Kapsułka '+zk(r2(kap))+', mielona '+zk(r2(mi))+' za filiżankę.'}:{a:'Kapsułki wyjdą taniej o',k:zk(-rok),b:'rocznie.',kol:'',p:'Kapsułka '+zk(r2(kap))+', mielona '+zk(r2(mi))+' za filiżankę.'};
  return{l,sk:'OSZCZĘDNOŚĆ ROCZNIE',sv:rok,svt:zl(rok),kol:rok>=0?'green':'',z,pod:''}},
 w:'kapsułka = cena opakowania ÷ liczba kapsułek; mielona za filiżankę = cena opakowania ÷ waga (g) × gramy na filiżankę; rocznie = (kapsułka − mielona) × kawy dziennie × 365',
 s:'Przykład z odc. #60: ceny regularne Frisco.pl (1.12.2026): MK CAFE Kawa ESPRESSO w kapsułkach do ekspresów Nespresso, 10 szt. (57 g) – 14,99 zł; JACOBS Kawa mielona KRÖNUNG 500 g – 37,99 zł. Kawa mielona liczona tyle samo gramów co w kapsułce (57 g ÷ 10 = 5,7 g). Dla porównania: STARBUCKS Espresso Roast 10 kaps. 32,99 zł, JACOBS Espresso Intenso 20 kaps. 31,49 zł. Bez ceny ekspresu i prądu. Ceny w polach domyślnych (stan na 01.12.2026): kapsułki MK CAFE Espresso 10 szt. 14,99 zł, kawa mielona JACOBS Krönung 500 g 37,99 zł (Frisco.pl, ceny regularne). To nie jest porada.'},
{id:'kapsulki-czy-proszek',nowe:true,nazwaListy:'Kapsułki do prania czy proszek?',og:'kapsułki do prania',krot:'Kapsułki do prania czy proszek',tk:'Kapsułki do prania czy proszek: co taniej?',t:'Kapsułki do prania czy proszek: co taniej?',st:"Kapsułki do prania czy proszek: co taniej?",
 sd:"Środek do jednego prania: kapsułka PERSIL 1,50 zł, proszek PERSIL 1,06 zł. Przy 4 praniach w tygodniu to 91 zł rocznie różnicy. Wpisz swoje ceny.",
 k:'kapsułki do prania proszek do prania płyn do prania persil ariel bryza vizir e perlux sofin środek do prania koszt prania pranie tabletki do prania żel do prania',
 faq:[["Ile kosztuje środek do jednego prania?","Ceny regularne Frisco.pl (1.12.2026), liczba prań z opakowania: BRYZA proszek 70 prań – 0,91 zł, PERSIL proszek 80 prań – 1,06 zł, BRYZA kapsułki 50 szt. – 1,28 zł, PERSIL kapsułki Power 60 szt. – 1,50 zł za pranie."],["Ile zaoszczędzę na proszku zamiast kapsułek?","Ta sama marka (PERSIL) przy 4 praniach w tygodniu: 44 gr na każdym praniu, czyli 90,99 zł rocznie (208 prań). Przy BRYZA: 76,06 zł."],["Kiedy proszek przestaje się opłacać?","Gdy sypiesz więcej, niż każe producent. Liczba prań na opakowaniu zakłada dawkę z instrukcji – podwójna dawka to dwa razy droższe pranie. Kapsułkę trudniej przedawkować."]],
 rel:['pralka','opakowanie','cena-jednostkowa'],
 i:'Wpisz, ile razy w tygodniu pierzesz i ile płacisz za kapsułki i proszek. Zobaczysz różnicę za rok.',
 in:[{id:'t',l:'Ile prań w tygodniu',v:'4',u:''},{id:'k',l:'Kapsułki – cena opakowania (PERSIL Power, 60 szt.)',v:'89,99',u:'zł'},{id:'p',l:'Proszek – cena opakowania (PERSIL Deep Clean, 80 prań)',v:'84,99',u:'zł'},
  {id:'ks',l:'Ile kapsułek w opakowaniu',v:'60',u:'szt.'},{id:'pp',l:'Na ile prań starcza proszek (z opakowania)',v:'80',u:''}],
 f:v=>{const r2=x=>Math.round(x*100+1e-9)/100;
  if(!(v.t>0&&v.t<=50&&v.k>0&&v.p>0&&v.ks>0&&v.pp>0))return{l:[],sk:'SPRAWDŹ DANE',sv:0,svt:'–',kol:'red',podKol:'red',pod:'Wpisz liczbę prań w tygodniu (1–50) i ceny opakowań (większe od zera).'};
  const kp=v.k/v.ks,pr=v.p/v.pp,n=v.t*52,rok=r2((kp-pr)*n);
  const l=[['Kapsułka: jedno pranie',zl(r2(kp))],['Proszek: jedno pranie',zl(r2(pr))],['Prań w roku',f1(n)],['Kapsułki rocznie',zl(r2(kp*n))],['Proszek rocznie',zl(r2(pr*n))],[rok>=0?'Proszek taniej rocznie o':'Kapsułki taniej rocznie o',zl(Math.abs(rok))]];
  const z=rok>=0?{a:'Zaoszczędzisz',k:zk(rok),b:'rocznie, gdy zamiast kapsułek weźmiesz proszek.',kol:'green',p:'Kapsułka '+zk(r2(kp))+', proszek '+zk(r2(pr))+' za pranie.'}:{a:'Kapsułki wyjdą taniej o',k:zk(-rok),b:'rocznie.',kol:'',p:'Kapsułka '+zk(r2(kp))+', proszek '+zk(r2(pr))+' za pranie.'};
  return{l,sk:'OSZCZĘDNOŚĆ ROCZNIE',sv:rok,svt:zl(rok),kol:rok>=0?'green':'',z,pod:''}},
 w:'za pranie: kapsułki = cena ÷ liczba kapsułek, proszek = cena ÷ liczba prań z opakowania; rocznie = (kapsułka − proszek) × prania w tygodniu × 52',
 s:'Przykład z odc. #65: ceny regularne Frisco.pl (1.12.2026): PERSIL Kapsułki do prania tkanin kolorowych Power 60 szt. – 89,99 zł; PERSIL Proszek do prania tkanin kolorowych Deep Clean Color 80 prań (4400 g) – 84,99 zł. Liczba prań z opakowania (dawka producenta). Dla porównania: BRYZA kapsułki 50 szt. 63,99 zł (1,28 zł), BRYZA proszek 70 prań 63,99 zł (0,91 zł). Nie oceniamy, co lepiej pierze. Ceny w polach domyślnych (stan na 01.12.2026): PERSIL kapsułki Power 60 szt. 89,99 zł, PERSIL proszek 80 prań 84,99 zł (Frisco.pl, ceny regularne). To nie jest porada.'},
{id:'swieze-czy-mrozone',nowe:true,nazwaListy:'Warzywa: świeże czy mrożone?',og:'brokuł świeży czy mrożony',krot:'Świeże czy mrożone warzywa',tk:'Warzywa świeże czy mrożone: co taniej?',t:'Warzywa świeże czy mrożone: co taniej?',st:"Brokuł świeży czy mrożony: co taniej?",h1:'Warzywa świeże czy mrożone: co taniej?',
 sd:"Brokuł zimą: świeży 20,67 zł, mrożony 23,62 zł za kilogram na talerzu – po oczyszczeniu i gotowaniu. Wpisz ceny ze swojego sklepu.",
 k:'brokuł brokuły świeże mrożone warzywa mrożonki warzywa zimą kalafior fasolka szparagowa hortex bonduelle cena za kilogram odpad obieranie co taniej',
 faq:[["Ile ze świeżego brokuła zostaje na talerzu?","Ok. 58%: po oczyszczeniu z liści i twardych łodyg zostaje 61%, a po ugotowaniu na parze 95% z tego (USDA, Agriculture Handbook No. 102, tabela 1, poz. 408 i 412). Kto zjada obraną łodygę, ma więcej."],["Ile z mrożonego brokuła zostaje po ugotowaniu?","94% – mrożony nie ma odpadu, traci tylko trochę wody przy gotowaniu na parze (USDA, Agriculture Handbook No. 102, poz. 418)."],["Co taniej zimą: świeży czy mrożony brokuł?","Świeży, choć w sklepie wygląda inaczej: 11,98 zł/kg (FRISCO FRESH 0,5 kg za 5,99 zł) wobec 22,20 zł/kg (HORTEX 450 g za 9,99 zł). Na talerzu 20,67 zł wobec 23,62 zł za kg (Frisco.pl, 1.12.2026). Mrożony wygrywa, gdy świeży wyrzucasz."]],
 rel:['frytki','cena-jednostkowa','opakowanie'],
 i:'Wpisz cenę i wagę warzyw świeżych i mrożonych. Zobaczysz, ile kosztuje kilogram na talerzu – po odpadzie i gotowaniu.',
 in:[{id:'cs',l:'Świeże – cena (FRISCO FRESH Brokuł, 0,5 kg)',v:'5,99',u:'zł'},{id:'ws',l:'Świeże – waga',v:'500',u:'g'},{id:'cm',l:'Mrożone – cena (HORTEX Brokuły różyczki, 450 g)',v:'9,99',u:'zł'},{id:'wm',l:'Mrożone – waga',v:'450',u:'g'},
  {id:'ys',l:'Ile zostaje ze świeżego na talerzu (brokuł: 61% po oczyszczeniu × 95% po ugotowaniu)',v:'57,95',u:'%'},{id:'ym',l:'Ile zostaje z mrożonego na talerzu (brokuł: 94%)',v:'94',u:'%'}],
 f:v=>{const r2=x=>Math.round(x*100+1e-9)/100;
  if(!(v.cs>0&&v.ws>0&&v.cm>0&&v.wm>0&&v.ys>0&&v.ys<=100&&v.ym>0&&v.ym<=100))return{l:[],sk:'SPRAWDŹ DANE',sv:0,svt:'–',kol:'red',podKol:'red',pod:'Wpisz ceny i wagi (większe od zera) oraz procenty od 1 do 100.'};
  const ss=r2(v.cs*1000/v.ws),sm=r2(v.cm*1000/v.wm),ts=r2(v.cs/(v.ws/1000*v.ys/100)),tm=r2(v.cm/(v.wm/1000*v.ym/100)),d=r2(tm-ts);
  const l=[['Świeże: kilogram w sklepie',zl(ss)],['Mrożone: kilogram w sklepie',zl(sm)],['Świeże: kilogram na talerzu',zl(ts)],['Mrożone: kilogram na talerzu',zl(tm)],['Porcja 200 g: świeże / mrożone',zl(r2(ts/5))+' / '+zl(r2(tm/5))],[d>=0?'Świeże taniej za kilogram na talerzu o':'Mrożone taniej za kilogram na talerzu o',zl(Math.abs(d))]];
  const z=d>=0?{a:'Świeże wyjdą',k:zk(d),b:'taniej za kilogram na talerzu.',kol:'green',p:'Świeże '+zk(ts)+', mrożone '+zk(tm)+' za kg po oczyszczeniu i gotowaniu.'}:{a:'Mrożone wyjdą',k:zk(-d),b:'taniej za kilogram na talerzu.',kol:'green',p:'Mrożone '+zk(tm)+', świeże '+zk(ts)+' za kg po oczyszczeniu i gotowaniu.'};
  return{l,sk:d>=0?'ŚWIEŻE TANIEJ O':'MROŻONE TANIEJ O',sv:Math.abs(d),svt:zl(Math.abs(d)),kol:'green',z,pod:''}},
 w:'kilogram na talerzu = cena ÷ (waga w kg × ile zostaje ÷ 100); różnica = mrożone − świeże (każde zaokrąglone do grosza)',
 s:'Przykład z odc. #67: ceny regularne Frisco.pl (1.12.2026): FRISCO FRESH Brokuł 0,5 kg – 5,99 zł (11,98 zł/kg); HORTEX Brokuły różyczki mrożone 450 g – 9,99 zł (22,20 zł/kg). Ile zostaje: USDA, R. H. Matthews, Y. J. Garrison, „Food Yields Summarized by Different Stages of Preparation” (Agriculture Handbook No. 102, 1975), tabela 1: brokuł surowy po oczyszczeniu 61% (poz. 408), ugotowany na parze 95% (poz. 412); mrożony ugotowany na parze 94% (poz. 418). Ceny świeżych warzyw zmieniają się z sezonem. Ceny w polach domyślnych (stan na 01.12.2026): FRISCO FRESH Brokuł 0,5 kg 5,99 zł, HORTEX Brokuły różyczki mrożone 450 g 9,99 zł (Frisco.pl, ceny regularne). To nie jest porada.'},
{id:'zwolnienie-lekarskie',nowe:true,nazwaListy:'L4: ile mniej na rękę?',og:'zwolnienie lekarskie',krot:'L4: ile mniej na rękę',tk:'Ile mniej dostanę na L4?',t:'Ile mniej dostanę na L4?',h1:'Ile mniej dostanę na L4?',st:"L4: ile mniej dostanę na rękę?",
 sd:"Tydzień na L4 przy płacy minimalnej 2027 (4950 zł brutto) to 157,41 zł mniej na rękę – mniej niż 20%, bo bez składek na ZUS. Wpisz swoją pensję i dni.",
 k:'l4 zwolnienie lekarskie chorobowe wynagrodzenie chorobowe zasiłek chorobowy ile płacą za l4 80% 100% ciąża choroba ile mniej na rękę zwolnienie ile dostanę na chorobowym zus e-zla pensja na l4',
 faq:[["Ile płacą za zwolnienie lekarskie?","Zwykle 80% podstawy (pensja z 12 miesięcy po odjęciu składek na ZUS 13,71%), a w ciąży i po wypadku w drodze do pracy lub z pracy – 100% (art. 92 Kodeksu pracy, art. 11 ustawy zasiłkowej, t.j. Dz.U. 2026 poz. 854). Za każdy dzień zwolnienia, także wolny od pracy."],["Kto płaci za L4 – pracodawca czy ZUS?","Pracodawca – przez pierwsze 33 dni choroby w roku (od 50. roku życia przez 14 dni) – to wynagrodzenie chorobowe (art. 92 Kodeksu pracy, t.j. Dz.U. 2026 poz. 1245). Potem zasiłek chorobowy z ZUS, też 80%."],["Dlaczego tracę mniej niż 20%?","Od pieniędzy za dni choroby nie płacisz składek na emeryturę, rentę i chorobowe (13,71%) – płacisz tylko składkę zdrowotną i podatek. Przykład: 7 dni na płacy minimalnej 2027 to 157,41 zł mniej, a nie ok. 20% z 7/30 pensji. Pensja za przepracowane dni: miesięczna stawka ÷ 30 × dni choroby mniej (§ 11 rozporządzenia, t.j. Dz.U. 2017 poz. 927)."]],
 rel:['pensja-netto','ulga-na-dziecko','wspolne-rozliczenie'],
 i:'Wpisz pensję brutto i ile dni zwolnienia masz w tym miesiącu. Zobaczysz, ile mniej dostaniesz na rękę.',
 in:[{id:'b',l:'Pensja brutto – kwota z umowy, przed potrąceniami (płaca minimalna od 1.01.2027)',v:'4950',u:'zł'},{id:'d',l:'Ile dni zwolnienia w tym miesiącu',v:'7',u:'dni'},{id:'s',l:'Jestem w ciąży albo to wypadek w drodze do pracy (100%)',v:'0',chk:true}],
 f:v=>{const r2=x=>Math.round(x*100+1e-9)/100;
  if(!(v.b>0&&v.b<=20000&&v.d>=1&&v.d<=30&&Math.round(v.d)===+v.d))return{l:[],sk:'SPRAWDŹ DANE',sv:0,svt:'–',kol:'red',podKol:'red',pod:'Wpisz pensję brutto (do 20 000 zł) i liczbę dni zwolnienia w miesiącu (1–30, pełne dni).'};
  const sp=x=>r2(r2(x*.0976)+r2(x*.015)+r2(x*.0245));
  const net=(praca,chor)=>{const s=sp(praca),pz=r2(praca-s+chor),zd=r2(pz*.09),pit=Math.max(0,Math.round(Math.max(0,Math.round(pz-250))*.12-300));return{s,zd,pit,n:r2(pz-zd-pit)}};
  const n0=net(v.b,0),pod=Math.max(r2(v.b-sp(v.b)),r2(4950-sp(4950))),dz=r2(pod*(v.s?1:.8)/30),chor=r2(dz*v.d),praca=r2(v.b-r2(v.b/30*v.d)),n1=net(praca,chor),roz=r2(n0.n-n1.n);
  const l=[['Na rękę bez zwolnienia',zl(n0.n)],['Pensja za przepracowane dni',zl(praca)],['Wynagrodzenie chorobowe ('+(v.s?'100':'80')+'%, '+f1(v.d)+' × '+zl(dz)+')',zl(chor)],['Składki na ZUS (tylko od pensji)',zl(n1.s)],['Składka zdrowotna',zl(n1.zd)],['Zaliczka na podatek',zl(n1.pit)],['Na rękę ze zwolnieniem',zl(n1.n)],[roz>=0?'Mniej na rękę':'Więcej na rękę',zl(Math.abs(roz))]];
  const dni=v.d===1?'1 dzień':f1(v.d)+' dni';
  const z=Math.abs(roz)<0.05?{a:'Dostaniesz',k:zk(n1.n),b:'na rękę – tyle samo co bez zwolnienia.',kol:'green',p:'Przy 100% nie płacisz składek na ZUS od dni choroby.'}:roz>=0?{a:'Dostaniesz',k:zk(roz),b:'mniej na rękę za '+dni+' zwolnienia.',kol:'red',p:'Na rękę '+zk(n1.n)+' zamiast '+zk(n0.n)+'.'}:{a:'Dostaniesz',k:zk(-roz),b:'więcej na rękę za '+dni+' zwolnienia.',kol:'green',p:'Bez składek na ZUS od dni choroby.'};
  return{l,sk:'MNIEJ NA RĘKĘ',sv:roz,svt:zl(roz),kol:roz>=0?'red':'green',z,pod:''}},
 w:'podstawa = pensja − składki na ZUS 13,71% (nie mniej niż z płacy minimalnej 4950 zł); chorobowe = podstawa × 80% (100%) ÷ 30 × dni; pensja za pracę = pensja − pensja ÷ 30 × dni; składki na ZUS tylko od pensji za pracę; zdrowotna 9% i zaliczka 12% − 300 zł (koszty 250 zł) od pensji za pracę po składkach + chorobowego; różnica = na rękę bez zwolnienia − na rękę ze zwolnieniem',
 s:'Przykład z odc. #66: płaca minimalna od 1.01.2027 – 4950 zł brutto (Dz.U. 2026 poz. 1213), 7 dni zwolnienia w jednym miesiącu, umowa o pracę, koszty 250 zł, PIT-2, bez PPK, pensja stała od 12 miesięcy. Przepisy (odczyt 1.12.2026): art. 92 Kodeksu pracy (t.j. Dz.U. 2026 poz. 1245) – 80% przez 33 dni w roku (od 50. roku życia 14 dni), 100% w ciąży i po wypadku w drodze do pracy; ustawa zasiłkowa (t.j. Dz.U. 2026 poz. 854) – art. 11 (80%), art. 36 (podstawa z 12 miesięcy), art. 45 (podstawa nie niższa niż płaca minimalna po odjęciu 13,71%); § 11 rozporządzenia o wynagrodzeniu za czas niewykonywania pracy (t.j. Dz.U. 2017 poz. 927) – pensja ÷ 30 za każdy dzień choroby. Od wynagrodzenia chorobowego nie ma składek na emeryturę, rentę i chorobowe; jest składka zdrowotna i podatek. Wynik orientacyjny – dokładnie liczy pracodawca. Ceny w polach domyślnych (stan na 01.12.2026). To nie jest porada.'},
{id:'bilet-okresowy',nowe:true,nazwaListy:'Bilet 90-dniowy czy 30-dniowy?',og:'bilet 90-dniowy',krot:'Bilet 90-dniowy czy 30-dniowy',tk:'Bilet 90-dniowy czy 30-dniowy: co taniej?',t:'Bilet 90-dniowy czy 30-dniowy: co taniej?',st:"Bilet 90-dniowy czy 30-dniowy: co taniej?",
 sd:"Warszawa, strefa 1: 4 bilety 90-dniowe po 280 zł to 1120 zł, 12 biletów 30-dniowych po 110 zł – 1320 zł. Zostaje 200 zł rocznie. Wpisz ceny ze swojego miasta.",
 k:'bilet 90-dniowy bilet 30-dniowy bilet miesięczny bilet kwartalny bilet okresowy długookresowy ztm wtp warszawa komunikacja miejska autobus tramwaj metro karta miejska',
 faq:[["Ile kosztuje bilet 30-dniowy i 90-dniowy w Warszawie?","Bilet imienny normalny, strefa 1: 30-dniowy 110 zł, 90-dniowy 280 zł; strefa 1+2: 180 zł i 460 zł; ulgowe o połowę taniej (wtp.waw.pl, 1.12.2026)."],["Ile zaoszczędzę na bilecie 90-dniowym?","W strefie 1: 50 zł na każde 90 dni (3 × 110 zł = 330 zł zamiast 280 zł), czyli 200 zł rocznie przy 4 biletach 90-dniowych zamiast 12 biletów 30-dniowych. W strefie 1+2: 80 zł na 90 dni."],["Co, jeśli wyjadę albo zachoruję?","Bilet długookresowy imienny można zawiesić (np. na czas choroby albo wyjazdu) – zasady na wtp.waw.pl. W innych miastach sprawdź cennik swojego przewoźnika i wpisz ceny."]],
 rel:['auto-czy-bilet','dojazd','sto-km'],
 i:'Wpisz cenę biletu 30-dniowego i 90-dniowego. Zobaczysz, ile zostaje w roku z biletem na 90 dni.',
 in:[{id:'a',l:'Bilet 30-dniowy (ZTM Warszawa, strefa 1, normalny)',v:'110',u:'zł'},{id:'b',l:'Bilet 90-dniowy (ZTM Warszawa, strefa 1, normalny)',v:'280',u:'zł'}],
 f:v=>{const r2=x=>Math.round(x*100+1e-9)/100;
  if(!(v.a>0&&v.b>0))return{l:[],sk:'SPRAWDŹ DANE',sv:0,svt:'–',kol:'red',podKol:'red',pod:'Wpisz ceny obu biletów (większe od zera).'};
  const k=r2(3*v.a-v.b),rok=r2(4*k);
  const l=[['3 bilety 30-dniowe',zl(r2(3*v.a))],['1 bilet 90-dniowy',zl(v.b)],[k>=0?'Taniej na 90 dni':'Drożej na 90 dni',zl(Math.abs(k))],['Rok: 12 biletów 30-dniowych',zl(r2(12*v.a))],['Rok: 4 bilety 90-dniowe',zl(r2(4*v.b))]];
  const z=rok>0?{a:'Zaoszczędzisz',k:zk(rok),b:'rocznie z biletem 90-dniowym.',kol:'green',p:'To '+zk(k)+' na każde 90 dni.'}:{a:'Bilet 90-dniowy się nie opłaca:',k:zk(-rok),b:'rocznie drożej.',kol:'',p:'Kupuj bilety 30-dniowe.'};
  return{l,sk:'OSZCZĘDNOŚĆ ROCZNIE',sv:rok,svt:zl(rok),kol:rok>0?'green':'',z,pod:''}},
 w:'na 90 dni = 3 × bilet 30-dniowy − bilet 90-dniowy; rocznie = 4 × (3 × bilet 30-dniowy − bilet 90-dniowy) (4 × 90 dni zamiast 12 × 30 dni)',
 s:'Przykład z odc. #69: Warszawski Transport Publiczny (wtp.waw.pl → Ceny i rodzaje biletów → Bilety długookresowe, odczyt 1.12.2026): bilet imienny normalny, strefa 1 – 30-dniowy 110 zł, 90-dniowy 280 zł (strefa 1+2: 180 zł i 460 zł). Rok liczony jako 4 okresy po 90 dni zamiast 12 po 30 dni (360 dni). W innych miastach ceny są inne – wpisz swoje. Ceny w polach domyślnych (stan na 01.12.2026): bilet 30-dniowy 110 zł, 90-dniowy 280 zł (ZTM Warszawa, strefa 1, normalne). To nie jest porada.'},
{id:'kara-oc',nowe:true,nazwaListy:'Kara za brak OC 2027: ile zapłacisz?',og:'kara za brak OC',krot:'Kara za brak OC 2027',tk:'Kara za brak OC: ile zapłacisz?',t:'Kara za brak OC 2027: ile zapłacisz?',st:"Kara za brak OC 2027: ile zapłacisz?",
 sd:"Kara za brak OC w 2027 r.: samochód osobowy 9900 zł (ponad 14 dni bez OC), 4950 zł (4–14 dni), 1980 zł (do 3 dni). Sprawdź swój pojazd.",
 k:'kara za brak oc 2027 opłata za brak oc ufg wezwanie z ufg ubezpieczenie oc samochodu przerwa w oc ile dni bez oc nieopłacone oc motocykl przyczepa ciężarówka 9900 zł ile wynosi kara za brak oc',
 faq:[["Ile wynosi kara za brak OC w 2027 r.?","Samochód osobowy: 9900 zł, gdy był bez OC ponad 14 dni, 4950 zł przy 4–14 dniach i 1980 zł do 3 dni. Ciężarówka, ciągnik samochodowy i autobus: 14 850 zł, 7430 zł i 2970 zł. Motocykl, przyczepa i inne pojazdy: 1650 zł, 830 zł i 330 zł."],["Skąd te kwoty?","Kara to wielokrotność płacy minimalnej z roku, w którym brakowało OC (od 1.01.2027 – 4950 zł, Dz.U. 2026 poz. 1213): samochód osobowy 2 razy, ciężarówka, ciągnik samochodowy i autobus 3 razy, pozostałe pojazdy 1/3. Do 3 dni płacisz 20%, 4–14 dni – 50%, ponad 14 dni – całość. Kwoty zaokrągla się do pełnych 10 zł (art. 88 ustawy o ubezpieczeniach obowiązkowych). Oficjalną tabelę UFG podaje do 3 stycznia."],["Ile kara wynosiła w 2026 r.?","Przy płacy minimalnej 4806 zł: samochód osobowy 9610 zł (ponad 14 dni), 4810 zł (4–14 dni) i 1920 zł (do 3 dni). W 2027 r. to o 290 zł, 140 zł i 60 zł więcej."],["Czy karę można rozłożyć na raty?","Kwot się nie negocjuje. W wyjątkowo trudnej sytuacji materialnej UFG może na wniosek (z uzasadnieniem i dokumentami) umorzyć opłatę w całości lub części albo rozłożyć ją na nieoprocentowane raty (ufg.pl)."]],
 rel:['opony','sto-km','tankowanie'],
 i:'Wybierz pojazd i to, jak długo był bez OC. Zobaczysz karę z UFG w 2027 r.',
 in:[{id:'p',l:'Jaki pojazd',v:'1',opt:[['Samochód osobowy','1'],['Ciężarówka, ciągnik samochodowy, autobus','2'],['Motocykl, przyczepa, inny pojazd','3']],duze:true},{id:'d',l:'Jak długo pojazd był bez OC (w 2027 r.)',v:'3',opt:[['do 3 dni','1'],['od 4 do 14 dni','2'],['ponad 14 dni','3']]}],
 f:v=>{const P=[['samochód osobowy',2,'2 × płaca minimalna'],['ciężarówkę, ciągnik albo autobus',3,'3 × płaca minimalna'],['motocykl, przyczepę albo inny pojazd',1/3,'1/3 płacy minimalnej']][v.p-1],D=[['do 3 dni',.2],['od 4 do 14 dni',.5],['ponad 14 dni',1]][v.d-1];
  if(!(P&&D))return{l:[],sk:'SPRAWDŹ DANE',sv:0,svt:'–',kol:'red',podKol:'red',pod:'Wybierz pojazd i to, jak długo był bez OC.'};
  const r10=x=>Math.round(x/10+1e-9)*10,pel=r10(4950*P[1]),k=r10(4950*P[1]*D[1]),k26=r10(4806*P[1]*D[1]);
  const l=[['Płaca minimalna od 1.01.2027',zl(4950)],['Pełna kara ('+P[2]+')',zl(pel)],['Bez OC '+D[0]+': '+Math.round(D[1]*100)+'% pełnej kary',zl(k)],['Dla porównania w 2026 r. (płaca minimalna 4806 zł)',zl(k26)]];
  const z={a:'Kara wyniesie',k:zk(k),b:'za '+P[0]+' bez OC '+D[0]+'.',kol:'red',p:'W 2026 r. było to '+zk(k26)+'.'};
  return{l,sk:'KARA Z UFG',sv:k,svt:zl(k),kol:'red',z,pod:''}},
 w:'pełna kara = płaca minimalna 2027 (4950 zł) × 2 (samochód osobowy), × 3 (ciężarówka, ciągnik samochodowy, autobus) albo × 1/3 (pozostałe pojazdy); bez OC do 3 dni – 20%, 4–14 dni – 50%, ponad 14 dni – 100%; zaokrąglenie do pełnych 10 zł',
 s:'Przykład: samochód osobowy bez OC ponad 14 dni w 2027 r. Wysokość opłaty: art. 88 ust. 2, 3 i 5 ustawy o ubezpieczeniach obowiązkowych, UFG i PBUK (tekst ujednolicony, isap.sejm.gov.pl, odczyt 01.12.2026) – samochody osobowe 2 × płaca minimalna, ciężarowe, ciągniki samochodowe i autobusy 3 ×, pozostałe pojazdy 1/3; do 3 dni 20%, do 14 dni 50%, powyżej 14 dni 100%; zaokrąglenie do pełnych 10 zł (zasady też na ufg.pl). Płaca minimalna od 1.01.2027: 4950 zł (Dz.U. 2026 poz. 1213), w 2026 r. 4806 zł. UFG podaje tabelę opłat na dany rok do 3 stycznia. Kalkulator nie obejmuje OC rolników i budynków rolniczych. Ceny w polach domyślnych (stan na 01.12.2026). To nie jest porada prawna.'},
{id:'ferie',nowe:true,nazwaListy:'Ferie w górach 2027: ile kosztują?',og:'ferie',krot:'Ferie w górach 2027',tk:'Ile kosztują ferie w górach?',t:'Ile kosztują ferie w górach dla rodziny?',h1:'Ile kosztują ferie w górach?',st:"Ile kosztują ferie w górach 2027?",
 sd:"Ferie w Zakopanem: 5 nocy ze śniadaniem i 5 dni nart dla 2 dorosłych i 2 dzieci to 7230 zł (Hotel Tatra, Tatry Super Ski). Wpisz swoje liczby.",
 k:'ferie zimowe 2027 ferie w górach ile kosztują ferie wyjazd na ferie zakopane białka tatrzańska kotelnica szczyrk narty karnet narciarski skipass tatry super ski nocleg na ferie hotel pensjonat rodzina z dziećmi koszt ferii',
 faq:[["Ile kosztuje tydzień ferii w górach dla rodziny?","W przykładzie (2 dorosłych i 2 dzieci 8–11 lat, 5 nocy): nocleg ze śniadaniem w Hotelu Tatra w Zakopanem 3780 zł (210 zł za dorosłego za noc, dzieci 8–11 lat 20% taniej) i karnety Tatry Super Ski na 5 dni 3450 zł (185 zł dorosły, 160 zł dziecko 5–15 lat). Razem 7230 zł – bez dojazdu, obiadów i wypożyczenia nart."],["Ile kosztuje karnet narciarski w ferie 2027?","Karnet Tatry Super Ski (Kotelnica Białczańska i inne ośrodki) na 1 dzień w sezonie wysokim, od 7 stycznia 2027 r.: 185 zł dla dorosłego (16–64 lata) i 160 zł dla dziecka (5–15 lat). Kupiony wcześniej w sklepie online jest tańszy – 1 grudnia 2026 r. 172,05 zł i 148,80 zł (sklep.tatrysuperski.pl)."],["Ile płacą dzieci za nocleg?","Zależy od hotelu. W Hotelu Tatra (pakiet „Zakopiańskie ferie 2027”, 15.01–27.02.2027): dzieci do 3 lat bezpłatnie (na łóżku z rodzicami, bez posiłków), 4–7 lat 50% taniej, 8–11 lat 20% taniej. Zniżkę zmienisz w ustawieniach zaawansowanych."],["Kiedy są ferie zimowe 2027?","W trzech terminach, zależnie od województwa: 18–31 stycznia – dolnośląskie, łódzkie, opolskie, podkarpackie, podlaskie, śląskie; 1–14 lutego – lubelskie, mazowieckie, pomorskie, świętokrzyskie; 15–28 lutego – kujawsko-pomorskie, lubuskie, małopolskie, warmińsko-mazurskie, wielkopolskie, zachodniopomorskie (kalendarz roku szkolnego 2026/2027, MEN – kuratorium.waw.pl)."]],
 rel:['booking','wyjazd','podroz'],
 i:'Wpisz, ile osób jedzie, na ile nocy i ile kosztuje nocleg. Zobaczysz koszt noclegu i karnetów na narty.',
 in:[{id:'d',l:'Ilu dorosłych jedzie',v:'2',u:''},{id:'dz',l:'Ile dzieci (w przykładzie 8–11 lat)',v:'2',u:''},{id:'n',l:'Ile nocy',v:'5',u:''},{id:'c',l:'Nocleg za dorosłego za noc (Hotel Tatra, Zakopane, ze śniadaniem)',v:'210',u:'zł'},
  {id:'zn',l:'Zniżka dla dziecka na nocleg',v:'20',u:'%',h:'Hotel Tatra: dzieci do 3 lat bezpłatnie, 4–7 lat 50% taniej, 8–11 lat 20% taniej.'},{id:'dn',l:'Ile dni na nartach',v:'5',u:'',h:'Wpisz 0, jeśli nie jeździcie na nartach.'},{id:'kd',l:'Karnet na 1 dzień: dorosły (Tatry Super Ski, od 7.01.2027)',v:'185',u:'zł'},{id:'kj',l:'Karnet na 1 dzień: dziecko 5–15 lat (Tatry Super Ski)',v:'160',u:'zł'}],
 f:v=>{const r2=x=>Math.round(x*100+1e-9)/100;
  if(!(v.d>=1&&v.d<=20&&v.dz>=0&&v.dz<=20&&v.n>=1&&v.n<=30&&v.c>=0&&v.zn>=0&&v.zn<=100&&v.dn>=0&&v.dn<=30&&v.kd>=0&&v.kj>=0))return{l:[],sk:'SPRAWDŹ DANE',sv:0,svt:'–',kol:'red',podKol:'red',pod:'Wpisz liczbę dorosłych (1–20), dzieci (0–20), nocy (1–30) i ceny (0 lub więcej).'};
  const os=v.d+v.dz,nd=r2(v.d*v.c*v.n),ndz=r2(v.dz*v.c*(1-v.zn/100)*v.n),N=r2(nd+ndz),K=r2((v.d*v.kd+v.dz*v.kj)*v.dn),R=r2(N+K);
  const l=[['Nocleg: dorośli ('+v.d+' × '+zk(v.c)+' × '+v.n+' nocy)',zl(nd)],['Nocleg: dzieci ('+v.dz+' × '+zk(r2(v.c*(1-v.zn/100)))+' × '+v.n+' nocy)',zl(ndz)],['Nocleg razem',zl(N)],['Karnety na narty ('+v.dn+' dni)',zl(K)],['Razem',zl(R)],['Na osobę',zl(r2(R/os))]];
  const noc=n=>n===1?'1 noc':(n%10>=2&&n%10<=4&&(n%100<12||n%100>14))?n+' noce':n+' nocy';
  const z={a:'Ferie kosztują',k:zk(R),b:'dla '+os+(os===1?' osoby':' osób')+' na '+noc(v.n)+'.',kol:'',p:'Nocleg '+zk(N)+(K>0?', karnety na narty '+zk(K)+'.':', bez nart.')+' Bez dojazdu i obiadów.'};
  return{l,sk:'KOSZT FERII',sv:R,svt:zl(R),kol:'',z,pod:''}},
 w:'nocleg = dorośli × cena za noc × noce + dzieci × cena za noc × (1 − zniżka) × noce; karnety = (dorośli × karnet dorosły + dzieci × karnet dziecięcy) × dni na nartach; razem = nocleg + karnety',
 s:'Przykład: 2 dorosłych i 2 dzieci w wieku 8–11 lat, 5 nocy (6 dni) w ferie 2027. Nocleg: Hotel Tatra, Zakopane, pakiet „Zakopiańskie ferie 2027” (15.01–27.02.2027, od 5 nocy), pokój standard ze śniadaniem 210 zł za osobę za noc (cena „od”, pakiet 6 dni 1050 zł za osobę); dzieci do 3 lat bezpłatnie, 4–7 lat −50%, 8–11 lat −20% (hoteltatra.pl, odczyt 01.12.2026). Karnety: Tatry Super Ski, karnet 1-dniowy w sezonie wysokim (od 7.01.2027) – normalny 16–64 lata 185 zł, junior 5–15 lat 160 zł, bez ubezpieczenia; w sklepie online 1.12.2026: 172,05 zł i 148,80 zł (sklep.tatrysuperski.pl, odczyt 01.12.2026). Karnet kilkudniowy może być tańszy niż kilka 1-dniowych. Bez dojazdu, obiadów i wypożyczenia sprzętu. Ceny w polach domyślnych (stan na 01.12.2026). To nie jest oferta.'},
];
// N161: słowo do baneru „Ile naprawdę kosztuje …?” (pole bw kalkulatora; max 16 znaków z „?”, liczba pojedyncza). Osobna mapa, żeby nie ruszać wierszy KALK (lastmod w sitemap).
const BANER_BW={'tankowanie':'tankowanie?','czuwanie':'tryb czuwania?','czajnik':'czajnik?','urzadzenie':'prąd w domu?','farelka':'farelka?','koc-elektryczny':'koc elektryczny?','pralka':'pranie?','suszarka':'suszarka?','g12':'prąd?','led':'żarówka?','lodowka':'lodówka?','telefon':'ładowanie?','ogrzewanie':'ogrzewanie?','lampki':'oświetlenie?','airfryer':'airfryer?','choinka':'choinka?','obnizka':'promocja?','stopien':'1°C w domu?','gwarancja':'gwarancja?','dostawa':'dostawa?','streaming':'Netflix?','bnpl':'zakup na raty?','dojazd':'dojazd do pracy?','sto-km':'100 km jazdy?','opony':'komplet opon?','lpg':'tankowanie?','auto-czy-bilet':'podróż autem?','podroz':'podróż?','cena-jednostkowa':'promocja 2+1?','allegro-smart':'Allegro Smart?','pizza':'pizza?','opakowanie':'duże opakowanie?','lek-dawka':'tabletka?','zamiennik':'lek z apteki?','abonament':'abonament?','podzial-abonamentu':'plan rodzinny?','pokoj':'pusty pokój?','garaz':'garaż?','silownia':'siłownia?','drukarka':'drukarka?','wigilia':'Wigilia?','zappsy':'hot dog za żappsy?','wyjazd':'wyjazd zimą?','karp':'karp?','prad-swieta':'prąd w święta?','sylwester':'sylwester?','pensja-netto':'ZUS i podatek?','oplata-mocowa':'opłata mocowa?','ulga-internet':'internet?','ulga-na-dziecko':'PIT rodzica?','wspolne-rozliczenie':'PIT małżonków?','akcyza-alkohol':'akcyza?','abonament-rtv':'abonament RTV?','papierosy':'palenie?','fajerwerki':'minuta pokazu?','frytki':'porcja frytek?','woda':'woda do picia?','kara-oc':'brak OC?','ferie':'ferie w górach?','kawa':'kawa z kapsułek?','kapsulki-czy-proszek':'kapsułki do prania?','swieze-czy-mrozone':'mrożone warzywa?','zwolnienie-lekarskie':'L4?','bilet-okresowy':'bilet miesięczny?'};
KALK.forEach(c=>{if(BANER_BW[c.id])c.bw=BANER_BW[c.id]});
// N225 (zasada nadrzędna N196 – prosto): pola ZWINIĘTE na samym dole kalkulatora w „Ustawienia zaawansowane” (id pól z `in`). Widocznych pól ma być 2–4.
// Pola zwinięte LICZĄ SIĘ zawsze (to tylko wygląd – app.js), więc wynik, linki z liczbami i parametry odcinków działają jak dotąd.
// Zasada: ceny, które strona aktualizuje sama (prąd, paliwo), założenia techniczne i rzadkie warianty – tutaj; to, co człowiek zna z głowy albo z półki – widoczne.
// ZAAW_T: własny napis sekcji, gdy w środku nie są „ustawienia”, tylko np. kolejne pozycje. Kontrola: node test_prostota.js (uruchamia ją też node zbuduj.js).
const ZAAW={
 czuwanie:['p'],czajnik:['t0','e','p'],urzadzenie:['p'],farelka:['p','dn'],'koc-elektryczny':['p','dn'],pralka:['p','wm'],suszarka:['p','wl','q','ms'],g12:['g','gt','gd'],led:['p'],lodowka:['p'],telefon:['v','s','p'],
 ogrzewanie:['g','pr','sc'],lampki:['p','x'],airfryer:['p'],obnizka:['sz','n'],stopien:['pr'],gwarancja:['kw','g'],dostawa:['x','pz'],streaming:['sk','ap','in'],bnpl:['st','sw'],
 dojazd:['dn','pb'],opony:['zc','cz','cl','cc','wy','fe','wk','wi','ts','tc'],lpg:['pb','pg'],'auto-czy-bilet':['pb'],
 podroz:['km','tz','sp','pb','op','wd','wk','bd','bk','ad','ak','ar'],'allegro-smart':['r','m','mm'],pizza:['po','pd','ao','ad','de'],opakowanie:['c3','q3'],'lek-dawka':['bc','bs'],
 abonament:['am','bm'],booking:['pk','pr'],'prad-swieta':['w','d','p'],frytki:['s','o','e','p'],woda:['dz','wk','t'],'ulga-na-dziecko':['s'],ferie:['zn','dn','kd','kj'],kawa:['ks','w','g'],'kapsulki-czy-proszek':['ks','pp'],'swieze-czy-mrozone':['ys','ym']
};
const ZAAW_T={g12:'Ceny prądu w G11 i G12 (z faktury)',ogrzewanie:'Ceny gazu i prądu, pompa ciepła',streaming:'Więcej serwisów: SkyShowtime, Apple TV, inny',lpg:'Ceny benzyny i LPG',
 podroz:'Inna trasa? Zmień dystans, auto i ceny biletów',pizza:'Opłaty, dostawa i prąd',opakowanie:'Trzecie opakowanie',
 'lek-dawka':'Trzeci lek do porównania (Apap)',abonament:'Długość umowy'};
KALK.forEach(c=>{if(ZAAW[c.id]){c.zaaw=ZAAW[c.id];if(ZAAW_T[c.id])c.zaawT=ZAAW_T[c.id]}});
// N219: KATALOG – dla KAŻDEGO kalkulatora (id z KALK) w jednym miejscu: [kategoria główna, ikona, hasło na kafelek, słowa do wyszukiwarki].
// Hasło: proste i krótkie (wzór N214c, max ok. 6 słów, oficjalne nazwy marek). Słowa: synonimy, marki, potoczne nazwy (pole k kalkulatora też się liczy).
// Nowy kalkulator bez wpisu = błąd budowy (node zbuduj.js).
const KATALOG={
 czuwanie:['prad','device-tv','Tryb czuwania: ile kosztuje dioda','standby stand-by pilot wyłączanie listwa pobór',{w:'k',o:'rok'}],
 czajnik:['prad','coffee','Czajnik: koszt gotowania wody','czajnik elektryczny wrzątek zagotować ile prądu zużywa czajnik',{w:'k',o:'rok',z:'kalk'}],
 urzadzenie:['prad','plug','Kalkulator zużycia prądu','kalkulator zużycia prądu kalkulator prądu pobór mocy waty wat moc urządzenia zużycie prądu ile prądu zużywa koszt godziny pracy komputer konsola telewizor router bojler zmywarka',{w:'k',o:'rok'}],
 farelka:['prad','flame','Farelka: koszt godziny grzania','farelka termowentylator grzejnik olejowy olejak grzejnik elektryczny dmuchawa 2000 W 2 kW ile prądu bierze farelka grzanie prądem',{w:'k',o:'miesiąc',kw:r=>wrs(r,/^Miesięcznie/),z:'kalk'}],
 'koc-elektryczny':['prad','bed','Koc elektryczny: koszt grzania','koc elektryczny koc grzewczy podgrzewany koc mata grzewcza poduszka elektryczna ile prądu bierze koc',{w:'k',o:'noc',kw:r=>wrs(r,/^Jedna noc/),z:'kalk'}],
 g12:['prad','clock','Taryfa nocna G12: czy tańszy prąd się opłaca?','taryfa dwustrefowa nocny prąd tańszy w nocy g11',{w:'r',wf:'p',o:'rok'}],
 led:['prad','bulb','Żarówka LED zamiast zwykłej','żarówki oświetlenie światło ledowe',{w:'o',o:'rok'}],
 lodowka:['prad','fridge','Nowa lodówka: ile prądu mniej?','klasa energetyczna nowa lodówka',{w:'r',wf:'p',o:'rok'}],
 telefon:['prad','battery-charging','Ładowanie telefonu przez rok','komórka ładowarka iphone samsung',{w:'k',o:'rok'}],
 airfryer:['prad','tools-kitchen-2','Airfryer czy piekarnik: co taniej?','frytkownica pieczenie obiad',{w:'r',wf:'p',o:'rok'}],
 pralka:['prad','wash-machine','Pralka: ile kosztuje pranie','pranie ubrania woda',{w:'k',o:'rok'}],
 suszarka:['prad','sun','Suszarka do ubrań: koszt prądu','suszenie prania',{w:'k',o:'rok'}],
 ogrzewanie:['ogrzewanie-i-dom','flame','Ogrzewanie domu: co najtańsze','piec kocioł pompa ciepła pellet ekogroszek węgiel gaz drewno opał',{w:'k',o:'rok'}],
 stopien:['ogrzewanie-i-dom','temperature-minus','Grzej o 1°C mniej','temperatura stopień termostat chłodniej',{w:'o',o:'sezon'}],
 pokoj:['ogrzewanie-i-dom','door','Pusty pokój: przykręć kaloryfer','grzejnik zakręcić pokój',{w:'o',o:'sezon'}],
 garaz:['ogrzewanie-i-dom','car-garage','Garaż: ile ciepła ucieka','garaż ocieplenie straty ciepła',{w:'k',o:'sezon'}],
 wyjazd:['ogrzewanie-i-dom','luggage','Wyjazd zimą: przykręć piec','urlop ferie wyjazd tryb urlopowy',{w:'o',o:'wyjazd'}],
 drukarka:['ogrzewanie-i-dom','printer','Drukarka z tankiem: kiedy się opłaca?','tusz toner wydruk drukowanie kartridż',{w:'r',wf:'p',o:'3 lata',kw:r=>wrs(r,/^Zwykła atramentowa: razem/)-wrs(r,/^Z tankiem: razem/)}],
 obnizka:['swieta-i-okazje','percentage','Prawdziwy rabat: ile naprawdę taniej','black friday promocja wyprzedaż najniższa cena omnibus prezent',{w:'taniej tylko o'}],
 gwarancja:['zakupy-i-jedzenie','shield-check','Przedłużona gwarancja: czy warto','ubezpieczenie sprzętu rtv agd',{w:'k',o:'3 lata'}],
 'cena-jednostkowa':['zakupy-i-jedzenie','discount','Promocja 2+1: czy się opłaca','3 za 2 druga sztuka gratis cena za sztukę',{w:'r',wf:'p',o:'szt.',kw:r=>wrs(r,/^Cena jednej sztuki/)-wrs(r,/^Jedna sztuka z promocją/)}],
 pizza:['zakupy-i-jedzenie','pizza','Pizza w domu czy z Pyszne.pl: co taniej?','jedzenie z dowozem dowóz pyszne.pl glovo uber eats domino\'s jedzenie na wynos',{w:'r',wf:'p',o:'rok'}],
 opakowanie:['zakupy-i-jedzenie','shopping-cart','Tabletki do zmywarki: małe czy duże opakowanie','tabletki do zmywarki kapsułki zmywarka finish cena za kilogram litr',{w:'o',o:'rok'}],
 zappsy:['zakupy-i-jedzenie','coin','Żappsy w Żabce: ile dają','żabka żappka punkty aplikacja',{w:'o',o:'rok'}],
 bnpl:['zakupy-i-jedzenie','credit-card','Zapłać później: ile kosztują raty','raty kredyt odroczona płatność allegro pay paypo blik płacę później',{w:'k',o:'zakup'}],
 'lek-dawka':['apteka','pill','Lek w tabletkach zamiast musującego','tabletki musujące paracetamol apap efferalgan przeciwbólowy ból głowy gorączka',{w:'o',o:'kuracja'}],
 zamiennik:['apteka','pill','Tańszy zamiennik leku','generyk ibuprofen nurofen ibuprom krople do nosa katar przeziębienie',{w:'o',o:'rok'}],
 streaming:['abonamenty-i-serwisy','movie','Netflix, HBO Max, Disney+: jeden naraz','seriale filmy vod telewizja tv subskrypcje',{w:'o',o:'rok'}],
 'promocja-start':['abonamenty-i-serwisy','gift','Promocja na start: ile zapłacisz','za darmo za 0 zł okres próbny spotify youtube premium apple music',{w:'k',o:'2 mies.'}],
 'podzial-abonamentu':['abonamenty-i-serwisy','users-group','Plan rodzinny: ile płaci każdy','spotify family duo rodzina dzielenie',{w:'k',o:'mies.'}],
 abonament:['abonamenty-i-serwisy','device-sim','Tańszy abonament komórkowy','telefon komórka sieć operator play orange t-mobile plus nju virgin internet w telefonie',{w:'o',o:'2 lata'}],
 silownia:['abonamenty-i-serwisy','barbell','Karnet na siłownię czy wejściówki: co taniej?','fitness karnet trening multisport zdrofit cityfit',{w:'r',wf:'p',o:'rok'}],
 paczki:['paczki-i-dostawy','package','Paczka: automat, punkt czy kurier','paczkomat inpost orlen paczka poczta polska dpd dhl wysłać paczkę nadać',{w:'k',o:'paczka'}],
 dostawa:['paczki-i-dostawy','truck-delivery','Darmowa dostawa: nie dorzucaj na siłę','koszyk sklep internetowy zamówienie kurier',{w:'o',o:'zakup',wf:'o'}],
 'allegro-smart':['paczki-i-dostawy','ticket','Allegro Smart!: kiedy się zwraca','allegro darmowa dostawa paczkomat',{w:'r',wf:'p',o:'rok'}],
 dojazd:['auto-i-podroze','car','Dojazd autem: koszt paliwa','do pracy dojazdy trasa benzyna paliwo',{w:'k',o:'rok'}],
 'sto-km':['auto-i-podroze','ruler-measure','100 km autem: ile kosztuje','spalanie na 100 km koszt kilometra',{w:'k',o:'100 km',kw:r=>wrs(r,/^Na 100 km/)}],
 tankowanie:['auto-i-podroze','gas-station','Tankowanie: ile zapłacisz dziś','stacja benzynowa pełny bak cena paliwa ropa',{w:'k',o:'bak'}],
 opony:['auto-i-podroze','wheel','Opony całoroczne czy dwa komplety: co taniej?','wymiana opon zimówki letnie',{w:'r',wf:'p',o:'5 lat'}],
 lpg:['auto-i-podroze','gas-station','LPG zamiast benzyny: kiedy się opłaca?','autogaz gaz instalacja gazowa',{w:'r',wf:'p',o:'rok'}],
 'auto-czy-bilet':['auto-i-podroze','bus','Bilet miesięczny czy auto: co taniej?','komunikacja miejska mpk ztm',{w:'r',wf:'p',o:'rok'}],
 booking:['auto-i-podroze','bed','Nocleg bezpośrednio czy przez Booking.com: co taniej?','nocleg hotel apartament rezerwacja wakacje ferie',{w:'r',wf:'p',o:'tydzień'}],
 podroz:['swieta-i-okazje','train','Dojazd na święta: auto, pociąg, FlixBus','pociąg pkp intercity autobus flixbus podróż na święta',{w:'k',o:'podróż'}],
 choinka:['swieta-i-okazje','christmas-tree','Sztuczna czy żywa choinka: co taniej?','drzewko świąteczne jodła świerk',{w:'r',wf:'p',o:'10 lat'}],
 wigilia:['swieta-i-okazje','fish','Wigilia w domu czy catering: co taniej?','catering wigilijny 12 potraw karp barszcz pierogi kolacja wigilijna',{w:'r',wf:'p',o:'Wigilia'}],
 lampki:['swieta-i-okazje','sparkles','Lampki choinkowe: koszt prądu','oświetlenie świąteczne dekoracje',{w:'k',o:'sezon',z:'kalk'}],
 karp:['swieta-i-okazje','fish','Karp cały czy filet: co taniej?','ryba na wigilię filet z karpia tusza cena karpia za kilogram karp żywy',{w:'r',wf:'p',o:'kg mięsa'}],
 'prad-swieta':['prad','bolt','Prąd w święta: ile więcej','rachunek za prąd w święta lampki piekarnik pieczenie czajnik goście boże narodzenie',{w:'k',o:'święta'}],
 'pensja-netto':['pensja-i-podatki','coins','Płaca minimalna 2027: ile na rękę','najniższa krajowa minimalna krajowa brutto netto 4950 brutto wynagrodzenie wypłata pensja zarobki kalkulator wynagrodzeń stawka godzinowa',{w:'na rękę',wf:'na rękę',o:'miesiąc'}],
 'renta-wdowia':['pensja-i-podatki','old','Renta wdowia 2027: ile więcej','wdowa wdowiec renta rodzinna po mężu po żonie emerytura zus świadczenie 25 procent',{w:'więcej o',wf:'więcej o',o:'miesiąc'}],
 'oplata-mocowa':['prad','bolt','Opłata mocowa 2027: ile płacisz','progi opłaty mocowej rachunek za prąd 2027 ceny prądu 2027 ure stała opłata faktura za prąd',{w:'k',o:'rok'}],
 'ulga-internet':['pensja-i-podatki','receipt-tax','Ulga na internet: ile odzyskasz','ulga internetowa pit odliczenie internetu zwrot podatku zeznanie roczne rozliczenie pit-37',{w:'o',o:'rok'}],
 'ulga-na-dziecko':['pensja-i-podatki','horse-toy','Ulga na dziecko: ile zwrotu w PIT','ulga na dzieci ulga prorodzinna odliczenie na dziecko zwrot podatku pit za 2026 rozliczenie roczne zeznanie podatkowe twój e-pit e-urząd skarbowy syn córka rodzina wielodzietna',{w:'zwrot',o:'rok'}],
 'wspolne-rozliczenie':['pensja-i-podatki','heart-handshake','Wspólny PIT z mężem lub żoną: opłaca się?','wspólne rozliczenie rozliczenie z mężem rozliczenie z żoną małżonek małżeństwo łączne opodatkowanie pit razem kwota wolna zwrot podatku pit za 2026 twój e-pit',{w:'r',wf:'p',o:'rok'}],
 'akcyza-alkohol':['zakupy-i-jedzenie','glass-champagne','Akcyza 2027: o ile drożej alkohol','alkohol wódka piwo wino szampan podwyżka cen alkoholu od stycznia ile zdrożeje wódka',{w:'drożej o',wf:'drożej o',o:'butelka',z:'kalk'}],
 'abonament-rtv':['abonamenty-i-serwisy','device-tv','Abonament RTV za rok z góry','radiowo-telewizyjny telewizor radio poczta polska zniżka opłata abonamentowa 2027 krrit',{w:'o',o:'rok'}],
 'papierosy':['zakupy-i-jedzenie','smoking-no','Papierosy: ile kosztuje paczka dziennie','palenie fajki paczka papierosów cena rzucić palenie rzucam palenie akcyza tytoń',{w:'k',o:'rok'}],
 fajerwerki:['swieta-i-okazje','confetti','Fajerwerki: ile kosztuje minuta','nowy rok petardy sztuczne ognie bateria wyrzutnia pokaz fajerwerków cena fajerwerków 100 strzałów',{w:'k',o:'minuta pokazu'}],
 frytki:['zakupy-i-jedzenie','wl-frytki','Frytki z ziemniaków zamiast mrożonych','frytki mrożone domowe frytki ziemniaki kartofle frytki z piekarnika airfryer aviko mccain fast food',{w:'o',o:'rok'}],
 woda:['zakupy-i-jedzenie','bottle','Woda z dzbanka zamiast z butelek','woda butelkowana mineralna zgrzewka dzbanek z filtrem filtrujący brita kranówka kaucja za butelki system kaucyjny picie wody',{w:'o',o:'rok'}],
 kawa:['zakupy-i-jedzenie','coffee','Kawa mielona zamiast kapsułek','kawa z kapsułek kapsułki nespresso dolce gusto kawa mielona ekspres kapsułkowy kawiarka espresso cena kawy za filiżankę',{w:'o',o:'rok'}],
 'kapsulki-czy-proszek':['zakupy-i-jedzenie','wash-machine','Proszek do prania zamiast kapsułek','kapsułki do prania proszek do prania persil ariel bryza płyn do prania koszt prania środek do prania',{w:'o',o:'rok'}],
 'swieze-czy-mrozone':['zakupy-i-jedzenie','salad','Warzywa świeże czy mrożone: co taniej?','brokuł mrożonki mrożone warzywa świeże warzywa kalafior hortex bonduelle warzywa zimą cena za kilogram',{w:'r',wf:'p',o:'kg na talerzu'}],
 'bilet-okresowy':['auto-i-podroze','ticket','Bilet 90-dniowy zamiast 30-dniowego','bilet miesięczny bilet kwartalny 90-dniowy 30-dniowy ztm warszawa komunikacja miejska karta miejska bilet okresowy',{w:'o',o:'rok'}],
 'zwolnienie-lekarskie':['pensja-i-podatki','stethoscope','L4: ile mniej na rękę','l4 zwolnienie lekarskie chorobowe wynagrodzenie chorobowe zasiłek chorobowy 80% ciąża ile płacą za l4 choroba',{w:'k',o:'7 dni zwolnienia'}],
 'kara-oc':['auto-i-podroze','alert-triangle','Kara za brak OC 2027: ile zapłacisz','opłata za brak oc ufg wezwanie z ufg ubezpieczenie oc samochodu przerwa w oc nieopłacone oc polisa oc motocykl przyczepa ciężarówka ile kara za brak oc',{w:'kara',o:'ponad 14 dni'}],
 ferie:['auto-i-podroze','snowflake','Ferie w górach: ile kosztują','ferie zimowe wyjazd w góry zakopane białka tatrzańska kotelnica szczyrk narty karnet narciarski skipass tatry super ski nocleg na ferie hotel pensjonat',{w:'k',o:'5 nocy, 4 osoby'}],
 sylwester:['swieta-i-okazje','ticket','Sylwester: scena, klub czy bal','nowy rok impreza bal sylwestrowy klub dyskoteka koncert sylwestrowy pod sceną restauracja party 31 grudnia',{w:'k',o:'osoba'}],
};
// N219: synonimy do wyszukiwarki – słowo z jednej grupy znajduje wszystko, co ma inne słowo z tej grupy (polskie znaki nieważne)
const SYNONIMY=[
 ['prąd','energia','kwh','elektryczność','rachunek za prąd'],
 ['rachunek','rachunki','opłaty'],
 ['benzyna','paliwo','tankowanie','pb95','diesel','ropa','olej napędowy','stacja'],
 ['lpg','autogaz'],
 ['auto','samochód','samochodem','autem'],
 ['tabletki','tabletka','lek','leki','lekarstwo','pigułki','apteka'],
 ['paczka','paczki','przesyłka','wysyłka','paczkomat','kurier'],
 ['netflix','hbo','disney','prime','seriale','streaming','vod'],
 ['spotify','muzyka','music'],
 ['ogrzewanie','grzanie','ciepło','piec','kaloryfer','grzejnik'],
 ['telewizor','tv','telewizja'],
 ['komórka','telefon','smartfon'],
 ['abonament','subskrypcja','subskrypcje'],
 ['święta','świąteczne','gwiazdka','boże narodzenie'],
 ['jedzenie','obiad','kolacja'],
 ['pociąg','pkp','intercity'],
 ['nocleg','hotel','apartament'],
 ['siłownia','fitness','karnet'],
 ['rabat','promocja','obniżka','wyprzedaż'],
 ['żabka','żappka','żappsy']
];
KALK.forEach(c=>{const k=KATALOG[c.id];if(!k)return;c.kat=k[0];c.cat=KATEGORIE.findIndex(x=>x.id===k[0]);c.ik=k[1];c.haslo=k[2];c.szukaj=k[3];c.kafel=k[4]||{}});
// N164: zdanie wyniku do nowego wyglądu („W domu wydasz 978 zł mniej rocznie”) – pole zd kalkulatora. Funkcja dostaje wynik c.f (r) i pola (v);
// zwraca {a: przed kwotą, k: kwota (liczba zł – zaokrąglana na stronie – albo gotowy tekst), b: po kwocie, kol: green|red|'' , p: druga linijka}; null = zdanie z SK.
const ZD=(a,k,b,kol,p)=>({a,k,b:b||'',kol:kol||'',p:p||''});
const ujemne=r=>/^[−-]/.test(String(r.svt||''))||r.sv<0;
const okresSk=r=>{const m=/\(([^)]+)\)/.exec(r.sk||'');return m?'przez '+m[1].toLowerCase():''};
const ZDANIA={
 czuwanie:r=>ZD('Tryb czuwania kosztuje',r.sv,'rocznie'),
 czajnik:r=>ZD('Czajnik kosztuje',r.sv,'rocznie'),
 urzadzenie:r=>ZD('Godzina pracy kosztuje',wrs(r,/^Godzina/),'– rocznie '+zlc(r.sv)),   // N250: H1 „ile kosztuje godzina pracy?”
 farelka:r=>ZD('Godzina grzania kosztuje',wrs(r,/^Godzina/),'– miesięcznie '+zlc(wrs(r,/^Miesięcznie/))),
 'koc-elektryczny':r=>ZD('Jedna noc kosztuje',wrs(r,/^Jedna noc/),'– miesiąc nocy '+zlc(wrs(r,/^Miesiąc/))),
 pralka:r=>{const j=r.l.find(([a])=>/^Jedno pranie/.test(a));return j?ZD('Jedno pranie kosztuje',j[1],'– to '+zlc(r.sv)+' rocznie'):ZD('Pranie kosztuje',r.sv,'rocznie')},   // N225: zdanie odpowiada na pytanie z tytułu (jedno pranie); roczny koszt obok
 suszarka:r=>ZD('Prąd do suszarki kosztuje',r.sv,'rocznie'),
 g12:r=>/SPRAWDŹ/.test(r.sk)?null:ujemne(r)?ZD('Zaoszczędzisz',Math.abs(r.sv),'rocznie, jeśli przejdziesz na G12 (tańszy prąd w nocy)','green'):ZD('Na G12 stracisz',Math.abs(r.sv),'rocznie – zostań przy G11','red'),
 led:r=>ZD('Zaoszczędzisz',r.sv,'rocznie z żarówką LED','green'),
 lodowka:r=>r.sv>=0?ZD('Nowa lodówka zaoszczędzi',r.sv,'rocznie','green'):ZD('Nowa lodówka kosztuje',-r.sv,'więcej rocznie','red'),
 telefon:r=>ZD('Ładowanie telefonu kosztuje',r.sv,'rocznie'),
 ogrzewanie:r=>{const w=r.l.filter(([a])=>/ rocznie$/.test(a)).map(([a,b])=>[a.replace(/ rocznie$/,''),num(String(b).replace(/[^\d,]/g,''))]).sort((x,y)=>x[1]-y[1])[0];return w?ZD(w[0]+' wyjdzie najtaniej:',r.sv,'rocznie','green'):null},
 lampki:r=>ZD('Lampki kosztują',r.sv,'za sezon'),
 airfryer:r=>/DROŻSZY/.test(r.sk)?ZD('Airfryer kosztuje',r.sv,'więcej rocznie','red'):ZD('Z airfryerem zaoszczędzisz',r.sv,'rocznie','green','w porównaniu z piekarnikiem'),
 choinka:r=>/^SZTUCZNA/.test(r.sk)?ZD('Sztuczna choinka wyjdzie',r.sv,'taniej '+okresSk(r),'green'):ZD('Żywa choinka wyjdzie',r.sv,'taniej '+okresSk(r),'green'),
 obnizka:r=>r.z||(/^PRAWDZIWY RABAT/.test(r.sk)?ZD('Prawdziwy rabat to',r.svt,'','green','a nie ten z przekreślonej ceny'):null),
 stopien:r=>/OSZCZ/.test(r.sk)?ZD('Zaoszczędzisz',r.sv,'za sezon grzewczy','green'):/WZROST/.test(r.sk)?ZD('Zapłacisz',r.sv,'więcej za sezon grzewczy','red'):null,
 gwarancja:r=>/^SKŁADKA/.test(r.sk)?ZD('Przedłużona gwarancja kosztuje',r.sv,r.sk.replace(/^SKŁADKA ?/,'').toLowerCase()):null,
 dostawa:r=>r.sk==='PRZEPŁACASZ'?ZD('Przepłacasz',r.sv,'na dorzucaniu do darmowej dostawy','red'):r.sk==='OSZCZĘDZASZ'?ZD('Oszczędzasz',r.sv,'dzięki dorzuceniu do darmowej dostawy','green'):r.sk==='DOSTAWA'?ZD('Masz już',null,'darmową dostawę','green'):null,
 streaming:r=>/OSZCZ/.test(r.sk)?ZD('Zaoszczędzisz',r.sv,'rocznie, gdy oglądasz serwisy po kolei','green'):/ROCZNIE/.test(r.sk)?ZD('Streaming kosztuje',r.sv,'rocznie'):null,
 bnpl:r=>/ODSETKI/.test(r.sk)?ZD('Za spóźnienie zapłacisz',r.sv,'odsetek','red'):/KOSZT RAT/.test(r.sk)?ZD('Raty kosztują',r.sv,'za cały okres','red'):null,
 dojazd:r=>ZD('Dojazd autem kosztuje',r.sv,'rocznie'),
 'sto-km':r=>{const j=r.l.find(([a])=>/^Na 100 km/.test(a));return j?ZD('100 km kosztuje',j[1],'– to '+zlc(r.sv)+' rocznie'):ZD('Jazda autem kosztuje',r.sv,'rocznie')},   // N225: zdanie odpowiada na pytanie z tytułu (100 km)
 tankowanie:(r,v)=>ZD('Zapłacisz',r.sv,'za '+f1(v.l)+' l '+r.nm),
 opony:r=>/^CAŁOROCZNE/.test(r.sk)?ZD('Opony całoroczne wyjdą',r.sv,'taniej '+okresSk(r),'green'):ZD('Dwa komplety opon wyjdą',r.sv,'taniej '+okresSk(r),'green'),
 lpg:r=>r.sv>=0?ZD('Na LPG zaoszczędzisz',r.sv,'rocznie','green','w porównaniu z benzyną'):ZD('LPG kosztuje',-r.sv,'więcej rocznie','red'),
 'auto-czy-bilet':r=>/DROŻSZE/.test(r.sk)?ZD('Autem wydasz',r.sv,'więcej rocznie','red','niż na bilety'):ZD('Autem wydasz',r.sv,'mniej rocznie','green','niż na bilety'),
 'cena-jednostkowa':r=>r.z||null,
 'promocja-start':r=>r.z||null,
 booking:r=>r.z||null,
 paczki:r=>r.z||null,
 'podzial-abonamentu':r=>r.z||null,
 pokoj:r=>r.z||null,
 silownia:r=>r.z||null,
 drukarka:r=>r.z||null,
 wigilia:r=>r.z||null,
 zappsy:r=>r.z||null,
 wyjazd:r=>r.z||null,
 karp:r=>r.z||null,
 'prad-swieta':r=>r.z||null,
 'pensja-netto':r=>r.z||null,
 'renta-wdowia':r=>r.z||null,
 'oplata-mocowa':r=>r.z||null,
 'ulga-internet':r=>r.z||null,
 'ulga-na-dziecko':r=>r.z||null,
 'wspolne-rozliczenie':r=>r.z||null,
 'akcyza-alkohol':r=>r.z||null,
 'kara-oc':r=>r.z||null,
 ferie:r=>r.z||null,
 'abonament-rtv':r=>r.z||null,
 'papierosy':r=>r.z||null,
 fajerwerki:r=>r.z||null,
 frytki:r=>r.z||null,
 woda:r=>r.z||null,
 kawa:r=>r.z||null,
 'kapsulki-czy-proszek':r=>r.z||null,
 'swieze-czy-mrozone':r=>r.z||null,
 'zwolnienie-lekarskie':r=>r.z||null,
 'bilet-okresowy':r=>r.z||null,
 sylwester:r=>r.z||null,
 garaz:r=>r.z||null,
 podroz:r=>{const m=/^NAJTAŃSZE: ([^,]+)/.exec(r.sk||'');if(!m)return null;const n=m[1].toLowerCase();return ZD(n.charAt(0).toUpperCase()+n.slice(1)+' wyjdzie najtaniej:',r.sv,'tam i z powrotem','green')},
 'allegro-smart':r=>!/RÓŻNICA/.test(r.sk)?null:ujemne(r)?ZD('Zaoszczędzisz',Math.abs(r.sv),'w roku z rocznym Allegro Smart!','green','w porównaniu z płaceniem za każdą dostawę'):ZD('Stracisz',Math.abs(r.sv),'w roku na rocznym Allegro Smart!','red','same dostawy wyjdą taniej'),
 pizza:r=>ujemne(r)?ZD('W domu wydasz',Math.abs(r.sv),'mniej rocznie','green','niż zamawiając przez Pyszne.pl / Glovo'):ZD('W domu wydasz',Math.abs(r.sv),'więcej rocznie','red','niż zamawiając przez Pyszne.pl / Glovo'),
 opakowanie:(r,v)=>{const m=/OPAKOWANIE (\d) ZAMIAST (\d)/.exec(r.sk||'');if(m){const qa=v['q'+m[1]],qb=v['q'+m[2]],kto=qa>qb?'Większe':qa<qb?'Mniejsze':'Opakowanie '+m[1];return ZD(kto+(kto.length>9?'':' opakowanie')+' oszczędzi',Math.abs(r.sv),'rocznie','green',OPAK_NAZ[m[1]-1]+' zamiast '+OPAK_NAZ[m[2]-1])}const n=/NAJTAŃSZE: OPAKOWANIE (\d)/.exec(r.sk||'');return n?ZD('Najtańsze jest opakowanie '+n[1]+':',r.svt,'','green'):null},
 'lek-dawka':r=>/RÓŻNICA/.test(r.sk)?ZD('Najtańsza wersja oszczędzi',r.sv,'na kuracji','green'):/^KURACJA/.test(r.sk)?ZD('Kuracja kosztuje',r.sv,''):null,
 zamiennik:r=>ZD('Zamiennikiem zaoszczędzisz',r.sv,'rocznie','green'),
 abonament:(r,v)=>{const n=v.am===v.bm?v.am:null,lata=n&&n%12===0?n/12:null,okr=!n?'za okres umowy':lata===1?'przez rok':lata?'przez '+lata+(lata>=2&&lata<=4?' lata':' lat'):'przez '+String(n).replace('.',',')+' mies.';return ZD('Tańsza oferta oszczędzi',r.sv,okr,'green')}
};
KALK.forEach(c=>{if(ZDANIA[c.id])c.zd=ZDANIA[c.id]});
// N171: linijka „Przykład” pod wynikiem (prawdziwy przykład: nazwa, źródło, data). {data} = data z „Ceny w polach domyślnych (stan na …)” w źródłach
// (aktualizuje ją cotygodniowy automat cen), a gdy jej nie ma – d. Kalkulatory bez nazwanego źródła mają „Liczby przykładowe … – bez nazwanego źródła”.
const PRZYKLADY={
 'czuwanie':{t:'Przykład z odc. #1: telewizor w czuwaniu 0,5 W (limit UE, ekoprojekt). Prąd: Tauron G11 z dystrybucją, {prad} zł/kWh (selectra.pl, {data_pradu}).',d:''},
 'czajnik':{t:'Przykład z odc. #2: 1 l wody z kranu (15°C); sprawność czajnika 90% – założenie fizyczne (brak wiarygodnego pomiaru). Prąd: Tauron G11 z dystrybucją, {prad} zł/kWh (selectra.pl, {data_pradu}).',d:''},
 'urzadzenie':{t:'Przykład: czajnik Philips HD9350/90, 2200 W (karta produktu, MediaMarkt), kwadrans dziennie – czas to założenie. Prąd: Tauron G11 z dystrybucją, {prad} zł/kWh (selectra.pl, {data_pradu}).',d:''},
 'farelka':{t:'Przykład z odc. #57: Termowentylator RAVANSON FH-2000RW (2 kW) albo Grzejnik olejowy RAVANSON OH-09 (2000 W) z MediaMarkt.pl (1.12.2026), 3 godziny dziennie – czas to założenie. Prąd: Tauron G11 z dystrybucją, {prad} zł/kWh (selectra.pl, {data_pradu}).',d:''},
 'koc-elektryczny':{t:'Przykład z odc. #64: Koc elektryczny CONCEPT DV7420, 160 W (MediaMarkt.pl, 1.12.2026), cała noc – 8 godzin na pełnej mocy. Prąd: Tauron G11 z dystrybucją, {prad} zł/kWh (selectra.pl, {data_pradu}).',d:''},
 'pralka':{t:'Przykład: pralka Bosch WAN2823APL – 46 kWh/100 cykli i 47 l w programie Eco 40-60 (karta produktu), woda MPWiK Warszawa 16,35 zł/m³ (taryfa od 11.07.2026). Prąd: Tauron G11 z dystrybucją, {prad} zł/kWh (selectra.pl, {data_pradu}).',d:''},
 'suszarka':{t:'Przykład z odc. #20: suszarka 8 kg z pompą ciepła ok. 2000 zł, 1,28 kWh na cykl (Electrolux 600 GentleCare, 2026). Prąd: Tauron G11 z dystrybucją, {prad} zł/kWh (selectra.pl, {data_pradu}).',d:''},
 'g12':{t:'Przykład z odc. #21: Tauron G11 i G12 z dystrybucją (selectra.pl, {data}), 2000 kWh rocznie, 40% w tańszych godzinach.',d:'25.11.2026'},
 'led':{t:'Przykład: Osram Value Classic A60 8,5 W, 806 lm (odpowiednik 60 W) za 8,99 zł (MediaMarkt, 27.11.2026) zamiast tradycyjnej 60 W; 3 h dziennie – założenie. Prąd: Tauron G11 z dystrybucją, {prad} zł/kWh (selectra.pl, {data_pradu}).',d:''},
 'lodowka':{t:'Przykład: nowa Bosch KGN392LCF – 162 kWh/rok (bosch-home.pl), ok. 3099 zł (okazje.info.pl, 27.11.2026); stara 350 kWh/rok – środek 300–400 kWh dla starszych lodówek (Haier). Prąd: Tauron G11 z dystrybucją, {prad} zł/kWh (selectra.pl, {data_pradu}).',d:''},
 'telefon':{t:'Przykład z odc. #5: typowa bateria 5000 mAh, 3,85 V; straty ładowania 20% – założenie (brak wiarygodnego pomiaru). Prąd: Tauron G11 z dystrybucją, {prad} zł/kWh (selectra.pl, {data_pradu}).',d:''},
 'ogrzewanie':{t:'Przykład z odc. #7: dom 15 000 kWh ciepła rocznie, ceny paliw z listopada 2026 (kb.pl, taryfa ORLEN + PSG).',d:''},
 'lampki':{t:'Przykład z odc. #10: lampki 27,7 W (100 LED 6 W + kurtyna 500 LED 21,7 W; MediaMarkt, Murator Dom), 24 h przez 37 dni. Prąd: Tauron G11 z dystrybucją, {prad} zł/kWh (selectra.pl, {data_pradu}).',d:''},
 'airfryer':{t:'Przykład z odc. #12: kurczak – piekarnik 1,0 kWh, airfryer 0,3 kWh (test Stiftung Warentest), 4 razy w tygodniu. Prąd: Tauron G11 z dystrybucją, {prad} zł/kWh (selectra.pl, {data_pradu}).',d:''},
 'choinka':{t:'Przykład z odc. #11: jodła kaukaska ok. 130 zł (Castorama, Radio Kielce), sztuczna 180 cm ok. 260 zł – ceny z grudnia 2025.',d:''},
 'obnizka':{t:'Przykład z odc. #13: obudowa komputera z Black Friday 2025 – 369 → 189 zł, najniższa cena z 30 dni 199 zł.',d:''},
 'stopien':{t:'Przykład z odc. #15: dom na gaz, 15 000 kWh ciepła (jak w #7) – 4895 zł rocznie; 1°C ≈ 6% (KAPE, Viessmann).',d:''},
 'gwarancja':{t:'Przykład z odc. #16: sprzęt za 2000 zł, ochrona do 5 lat za 20% ceny (RTV Euro AGD, Media Expert), naprawa ok. 400 zł (cenauslug.pl, 2026).',d:''},
 'dostawa':{t:'Przykład z odc. #17: MediaMarkt – darmowa dostawa od 99 zł, kurier 14,99 zł (mediamarkt.pl, {data}); koszyk 60 zł.',d:'24.11.2026'},
 'streaming':{t:'Przykład z odc. #18: Netflix Podstawowy, HBO Max Podstawowy, Disney+ Standard, Amazon Prime – ceny ze stron serwisów, {data}.',d:'24.11.2026'},
 'bnpl':{t:'Przykład z odc. #14: 1000 zł spłacone 14 dni po terminie, odsetki maks. 18,5% rocznie (listopad 2026); raty – przykład Allegro Pay (14.07.2026).',d:''},
 'dojazd':{t:'Przykład: Skoda Octavia 1.5 TSI – 5,7 l/100 km (wg producenta 5,2–5,7 – górna granica), paliwo – średnia krajowa Pb95 (autocentrum.pl, co tydzień); trasa 4 × 5 km dziennie – założenie.',d:''},
 'sto-km':{t:'Przykład: Skoda Octavia 1.5 TSI – 5,7 l/100 km (wg producenta 5,2–5,7 – górna granica), paliwo – średnia krajowa Pb95 (autocentrum.pl, co tydzień); 15 000 km rocznie – założenie.',d:''},
 'tankowanie':{t:'Przykład: pełny bak Skody Octavii 1.5 TSI – 45 l (auto-data.net); cena – średnia w Polsce z autocentrum.pl ({data}), sprawdzana codziennie.',d:'29.11.2026'},
 'opony':{t:'Przykład z odc. #9: opony 205/55 R16 klasy średniej – środkowa cena z oponeo.pl (15.11.2026), wymiana 160 zł (kb.pl).',d:''},
 'lpg':{t:'Przykład z odc. #6: benzyna 6,20 zł/l i LPG 3,10 zł/l (listopad 2026), 15 000 km rocznie, instalacja 3500 zł.',d:''},
 'auto-czy-bilet':{t:'Przykład: Warszawa – bilet 30-dniowy ZTM strefa 1 110 zł, parkowanie w SPPN 2 h dziennie (4,50 + 5,40 zł × 22 dni = 217,80 zł; warszawa19115.pl), Skoda Octavia 1.5 TSI 5,7 l/100 km; 500 km w miesiącu – założenie.',d:''},
 'promocja-start':{t:'Przykład: Spotify Premium Individual – 2 miesiące za 13 zł, potem 26,99 zł za miesiąc (z reklamy Spotify, {data}; oferta dla powracających).',d:'29.11.2026'},
 'cena-jednostkowa':{t:'Przykład: Domol Extra Power kapsułki 30 szt. – 19,99 zł (rossmann.pl, {data}). Promocja 2+1 to przykładowy scenariusz – sprawdź, czy jest na półce.',d:'28.11.2026'},
 'podroz':{t:'Przykład z odc. #22: Warszawa–Kraków na święta, 2 dorosłych + 2 dzieci (uczniowie z ulgą 37%): wolniejszy IC 81,50 zł i szybki EIC 315,74 zł w każdą stronę (PKP Intercity, ebilet.intercity.pl, 28.11.2026); FlixBus ok. 47,49 zł za osobę (flixbus.pl, 25.11.2026).',d:''},
 'allegro-smart':{t:'Przykład z odc. #23: Smart! 59,90 zł/rok i 14,99 zł/mies., Paczkomat bez Smart 10,95 zł (Allegro Pomoc, {data}); 12 paczek w roku.',d:'25.11.2026'},
 'pizza':{t:'Przykład: 2 duże margherity – koszyk Pyszne.pl i aplikacja sieci (26.11.2026), składniki z Frisco.pl ({data}).',d:'26.11.2026'},
 'opakowanie':{t:'Przykład z odc. #24: kapsułki Finish Ultimate Lemon 39 i 55 szt., Finish Ultimate Plus 35 szt. (Rossmann.pl, ceny regularne, {data}); 1 kapsułka dziennie.',d:'26.11.2026'},
 'lek-dawka':{t:'Przykład z odc. #19: paracetamol 500 mg – Paracetamol Zentiva, Apap, Efferalgan musujący (apteki internetowe, {data}); kuracja 12 tabletek.',d:'24.11.2026'},
 'zamiennik':{t:'Przykład z odc. #3: ibuprofen 200 mg, 50 tabl. – lek znanej marki 49,50 zł, zamiennik 11,30 zł (lekinfo24.pl, gdziepolek.pl, listopad 2026).',d:''},
 'booking':{t:'Przykład z odc. #26: dom na tydzień – Booking.com ok. 11 000 zł, bezpośrednio u właściciela 6 800 zł (prawdziwy przykład, ceny z kwietnia 2026, bez nazwy obiektu i miejsca).',d:''},
 'paczki':{t:'Przykład z odc. #27: paczka 5 kg, karton 40×30×20 cm – cenniki ORLEN Paczka, DPD, Poczty Polskiej i InPost (odczyt 28.11.2026).',d:'28.11.2026'},
 'silownia':{t:'Przykład z odc. #34: CityFit Atrium Reduta (Warszawa) – karnet z umową na 12 mies. 139,95 zł + 79,95 zł wpisowego, dostęp 24h 59,95 zł (cityfit.pl, {data}); 8 treningów w miesiącu – założenie.',d:'29.11.2026'},
 'drukarka':{t:'Przykład z odc. #35: HP DeskJet 2910 + HP 308, Brother DCP-T430W + BTD100BK, Brother HL-L2460DN + TN-2590 (MediaMarkt.pl, {data}); 50 stron miesięcznie przez 3 lata – założenie.',d:'29.11.2026'},
 'zappsy':{t:'Przykład z odc. #33: 50 zł tygodniowo w Żabce; hot dog w aplikacji Żappka 1390 żappsów, w kasie 6,99 zł (subiektywnieofinansach.pl, 3.11.2026).',d:'3.11.2026'},
 'wigilia':{t:'Przykład z odc. #36: kolacja wigilijna dla 4 osób, 7 potraw – zestaw Flaming Catering 389 zł + 50 zł dostawy, składniki z Frisco.pl 135,09 zł ({data}).',d:'29.11.2026'},
 'wyjazd':{t:'Przykład z odc. #38: dom 120 m² na gaz (4895 zł za sezon, jak w #7), 4 dni wyjazdu, z 21 na 16°C; 1°C ≈ 6% (KAPE, Viessmann).',d:''},
 'pokoj':{t:'Przykład z odc. #31: dom 120 m² na gaz (4895 zł rocznie, jak w #7), pokój 12 m² przykręcony z 20 do 16°C; 1°C ≈ 6% (KAPE, Viessmann).',d:''},
 'garaz':{t:'Przykład z odc. #32: ściana 6 × 2,6 m, mur z cegły bez ocieplenia i zwykłe drzwi, garaż 5°C – szacunek z fizyki (U wg CIBSE), gaz jak w #7.',d:''},
 'podzial-abonamentu':{t:'Przykład z odc. #29: Spotify Premium Family na 6 osób (45,99 zł) zamiast Premium Individual (26,99 zł) – spotify.com/pl/premium, {data}.',d:'29.11.2026'},
 'karp':{t:'Przykład z odc. #40: karp Pewni Dobrego – cały świeży 16,90 zł/kg w promocji i filet bez ości 69,90 zł/kg (zakupy.auchan.pl, {data}); 43% filetu z całej ryby (Białowąs 2006, za: MIR Gdynia).',d:'30.11.2026'},
 'prad-swieta':{t:'Przykład z odc. #41: 14 dni świąt, lampki 27,7 W (LED 100 diod 6 W – MediaMarkt, kurtyna 500 LED – Murator Dom) 8 h dziennie, 6 pieczeń po 1 kWh (Stiftung Warentest), 10 czajników 1,7 l – liczby to założenia. Prąd: Tauron G11 z dystrybucją, {prad} zł/kWh (selectra.pl, {data_pradu}).',d:''},
 'pensja-netto':{t:'Przykład z odc. #47: płaca minimalna od 1.01.2027 – 4950 zł brutto (rozporządzenie Rady Ministrów, Dz.U. 2026 poz. 1213); umowa o pracę, zwykłe koszty, PIT-2, bez PPK (przepisy z {data}).',d:'30.11.2026'},
 'renta-wdowia':{t:'Przykład z odc. #48: średnia emerytura kobiet 3662,52 zł i renta rodzinna 4515,44 zł – 85% średniej emerytury mężczyzn 5312,28 zł (ZUS, marzec 2026); zasady: ZUS, komunikat z 16.10.2026 (odczyt {data}).',d:'30.11.2026'},
 'oplata-mocowa':{t:'Przykład z odc. #49: 2900 kWh rocznie – tuż nad progiem 2800 kWh; stawki na 2027 r.: Informacja Prezesa URE nr 51/2026 z 30.10.2026 (odczyt {data}).',d:'30.11.2026'},
 'ulga-internet':{t:'Przykład z odc. #50: pełny limit ulgi 760 zł (art. 26 ust. 1 pkt 6a ustawy o PIT), podatek 12%; ulga znika od 2027 r. – Dz.U. 2026 poz. 1541 (odczyt {data}).',d:'30.11.2026'},
 'ulga-na-dziecko':{t:'Przykład: dwoje dzieci, jedno z rodziców zarabia płacę minimalną 2026 (4806 zł brutto – Dz.U. 2025 poz. 1242), drugie nie pracuje (np. urlop wychowawczy). Ulga: art. 27f ustawy o PIT (stan na {data}).',d:'30.11.2026'},
 'wspolne-rozliczenie':{t:'Przykład: małżeństwo – jedno zarabia płacę minimalną 2026 (4806 zł brutto – Dz.U. 2025 poz. 1242), drugie nie pracuje (np. urlop wychowawczy). Zasady: art. 6 i 27 ustawy o PIT (stan na {data}).',d:'30.11.2026'},
 'kara-oc':{t:'Przykład: samochód osobowy bez OC ponad 14 dni w 2027 r.; płaca minimalna 4950 zł (Dz.U. 2026 poz. 1213), zasady z art. 88 ustawy o ubezpieczeniach obowiązkowych (ufg.pl, isap.sejm.gov.pl, odczyt {data}).',d:'01.12.2026'},
 ferie:{t:'Przykład: Hotel Tatra, Zakopane – 210 zł za osobę za noc ze śniadaniem (pakiet „Zakopiańskie ferie 2027”), karnet Tatry Super Ski 185 zł (dziecko 160 zł) na dzień (hoteltatra.pl, sklep.tatrysuperski.pl, odczyt {data}).',d:'01.12.2026'},
 'akcyza-alkohol':{t:'Przykład: butelka wina 0,75 l (także musującego); stawki akcyzy od 1.01.2027 – Dz.U. 2026 poz. 1540, stawki 2026 – ustawa o podatku akcyzowym, art. 165a (odczyt {data}).',d:'30.11.2026'},
 'abonament-rtv':{t:'Przykład z odc. #52: telewizor, cały 2027 r. z góry – 372,60 zł zamiast 12 × 34,50 zł (rozporządzenia KRRiT, Dz.U. 2026 poz. 664 i 665; Poczta Polska, {data}).',d:'30.11.2026'},
 'papierosy':{t:'Przykład z odc. #53: paczka dziennie, 20 sztuk za 20,63 zł – średnia cena na 2026 r., 1031,46 zł za 1000 sztuk (obwieszczenie Ministra Finansów i Gospodarki, M.P. 2025 poz. 1273; odczyt {data}).',d:'30.11.2026'},
 'fajerwerki':{t:'Przykład z odc. #51: bateria Surex Ultra Energy – 100 strzałów, ok. 74 sekundy, 308,30 zł (pyrotechshop.pl, {data}); czas trwania z opisu sklepu.',d:'30.11.2026'},
 'frytki':{t:'Przykład z odc. #54: porcja 500 g gotowych frytek – AVIKO Original frytki mrożone 750 g 10,99 zł, BIAŁUTY ziemniaki 2 kg 5,49 zł, KUJAWSKI olej 1 l 8,09 zł (Frisco.pl, ceny regularne, {data}); ubytki z tabel USDA.',d:'30.11.2026'},
 'woda':{t:'Przykład z odc. #55: 2 osoby po 1,5 l dziennie – PRIMAVERA 6 × 1,5 l 13,14 zł, dzbanek BRITA Marella z 3 wkładami 139,99 zł, wkład 25,00 zł (Frisco.pl, ceny regularne, {data}); kaucja 0,50 zł (Dz.U. 2024 poz. 1046).',d:'30.11.2026'},
 'kawa':{t:'Przykład z odc. #60: kapsułki MK CAFE Espresso 10 szt. 14,99 zł i kawa mielona JACOBS Krönung 500 g 37,99 zł (Frisco.pl, ceny regularne, {data}); tyle samo kawy co w kapsułce – 5,7 g.',d:'01.12.2026'},
 'kapsulki-czy-proszek':{t:'Przykład z odc. #65: PERSIL kapsułki Power 60 szt. 89,99 zł i PERSIL proszek Deep Clean Color 80 prań 84,99 zł (Frisco.pl, ceny regularne, {data}); 4 prania w tygodniu.',d:'01.12.2026'},
 'swieze-czy-mrozone':{t:'Przykład z odc. #67: FRISCO FRESH Brokuł 0,5 kg 5,99 zł i HORTEX Brokuły różyczki mrożone 450 g 9,99 zł (Frisco.pl, ceny regularne, {data}); odpad i gotowanie z tabel USDA.',d:'01.12.2026'},
 'bilet-okresowy':{t:'Przykład z odc. #69: ZTM Warszawa, strefa 1, bilety imienne normalne – 30-dniowy 110 zł, 90-dniowy 280 zł (wtp.waw.pl, {data}).',d:'01.12.2026'},
 'zwolnienie-lekarskie':{t:'Przykład z odc. #66: płaca minimalna 2027 – 4950 zł brutto (Dz.U. 2026 poz. 1213), 7 dni zwolnienia, 80% – art. 92 Kodeksu pracy i art. 11 ustawy zasiłkowej (stan na {data}).',d:'01.12.2026'},
 'sylwester':{t:'Przykład z odc. #42: bal – środkowa cena z 5 ofert 2026/2027 (sylwester.pl, strony organizatorów), klub – bilet Energy 2000 99 zł i long drink 29 zł (Klub Masters), impreza miejska – wstęp 0 zł ({data}).',d:'30.11.2026'},
 'abonament':{t:'Przykład z odc. #8: Play Oferta S i Virgin Mobile S – ceny po rabatach za e-fakturę i zgody ({data}).',d:'24.11.2026'}
};
KALK.forEach(c=>{if(PRZYKLADY[c.id])c.prz=PRZYKLADY[c.id]});
// N241: „Co jest w cenie?” – kalkulatory, w których kwota to KOSZYK produktów/składników (znacznik kosz:true w KALK). Zwinięta sekcja pod wynikiem:
// zal = jedno zdanie, co obejmuje kwota (i czego nie); dania = lista potraw (opcjonalnie); tab = tabele [ilość, produkt, cena, dopisek] z DANE.md odcinka;
// cena: liczba (zł), funkcja (v = wartości domyślne pól) albo {fr:id produktu Frisco, ile:część opakowania, c:cena opakowania} – ceny pilnowane automatem
// (silnik/ceny_strona.py zapisuje dzisiejsze ceny opakowań do dane/koszyk_ceny.json); razem = kwota z kalkulatora – suma pozycji MUSI się z nią zgadzać (test_prostota.js).
// Kwot i wzorów kalkulatorów to nie zmienia. Bez listy w danych odcinka – nie zmyślamy (raport N241).
const KOSZYK={
 wigilia:{zal:'Tylko kolacja wigilijna: 7 potraw dla 4 osób – bez przypraw i bez reszty świąt.',
  dania:{t:'7 dań – tyle obejmuje zestaw Flaming Catering:',l:['barszcz z uszkami','pierogi z kapustą i grzybami','karp smażony','sałatka jarzynowa','kapusta z grzybami','makowiec','kompot z suszu']},
  tab:[{t:'Składniki dla 4 osób (19 produktów)',razem:v=>v.s,rl:'Razem składniki',poz:[
   ['ok. 1 kg','Karp',16.90,'gazetka Auchan, 1,69 zł za 100 g – Frisco.pl nie miał karpia'],
   ['ok. 1 kg','Buraki Frisco Fresh',2.29],
   ['40 g','Grzyby suszone (2 × podgrzybek 20 g)',21.98],
   ['1 kg','Kapusta kiszona STAN',4.99],
   ['2 kg','Mąka pszenna Żabczyńscy (2 × 1 kg)',6.18],
   ['400 g','Mak mielony Hebar (2 × 200 g)',11.18,'promocja'],
   ['250 g','Susz kompotowy Hebar',8.99,'promocja'],
   ['ok. 750 g','Marchew',2.49],
   ['ok. 1 kg','Cebula',2.99],
   ['ok. 2 kg','Ziemniaki',3.99,'promocja'],
   ['10 szt.','Jaja M',10.99],
   ['1 l','Olej rzepakowy Kujawski',8.09],
   ['200 g','Masło Kanka',4.99],
   ['1 kg','Cukier Diamant',2.99],
   ['310 ml','Majonez kielecki Społem',5.79,'promocja'],
   ['400 g','Groszek konserwowy Rolnik',3.79],
   ['700 g','Ogórki kiszone STAN',6.19],
   ['600 g','Włoszczyzna',7.99],
   ['100 g','Drożdże świeże Lallemand',2.29]]}],
  zr:'Ceny: Frisco.pl, 29.11.2026 (karp – gazetka Auchan 26.11–2.12.2026). Ilości dla 4 osób jak w zestawieniu tanszykoszyk.pl. Bez przypraw, mleka i dostawy zakupów.'},
 pizza:{zal:'Tylko 2 duże pizze margherita upieczone w domu – bez soli, cukru, oregano i Twojego czasu.',
  tab:[{t:'Składniki na 2 pizze',razem:v=>v.ds+v.de,rl:'Razem w domu',poz:[
   ['500 g','Mąka SARITA wrocławska typ 500 (paczka 1 kg)',{fr:'132601',ile:0.5,c:3.19}],
   ['30 g','Drożdże świeże LALLEMAND (kostka 100 g)',{fr:'10918',ile:0.3,c:2.29}],
   ['ok. 190 g','Passata DAWTONA klasyczna (słoik 690 g)',{fr:'152169',ile:0.27536,c:7.29}],
   ['2 × 125 g','Mozzarella BUONA',{fr:'136408',ile:2,c:4.19}],
   ['ok. 35 ml','Oliwa MAKŁOWICZ I SYNOWIE extra vergine (butelka 0,5 l)',{fr:'144502',ile:0.07,c:23.99}],
   ['ok. 30 min','Prąd: piekarnik (1,0 kWh – założenie)',v=>v.de]]}],
  zr:'Przepis: imagazine.pl („Najlepsza pizza na świecie”). Ceny regularne Frisco.pl, liczona tylko zużyta część opakowania; ceny sprawdzane co tydzień.'},
 frytki:{zal:'Porcja to pół kilo gotowych frytek na talerzu – bez soli i Twojego czasu.',
  tab:[{t:'Domowe, smażone w garnku',poz:[
   ['ok. 1,14 kg','Ziemniaki BIAŁUTY na placki i frytki (worek 2 kg)',v=>f2(v.z)+' zł/kg','tyle przed obraniem'],
   ['ok. 72 ml','Olej rzepakowy KUJAWSKI (butelka 1 l)',v=>f2(v.o)+' zł/l','tylko olej, który wsiąka'],
   ['ok. 24 min','Prąd: płyta elektryczna (szacunek)',v=>f2(v.p)+' zł za kWh']]},
   {t:'Mrożone',poz:[
   ['ok. 641 g','Frytki AVIKO Original (paczka 750 g)',v=>f2(v.m)+' zł/kg','w piekarniku tracą ok. 22% wagi'],
   ['ok. 30 min','Prąd: piekarnik albo airfryer',v=>f2(v.p)+' zł za kWh']]}],
  zr:'Ceny regularne Frisco.pl (sprawdzane co tydzień). Wydajność: USDA, Food Yields (Agriculture Handbook No. 102).'},
 karp:{zal:'Kilogram samego mięsa – z całego karpia zostaje ok. 43%, reszta to głowa, ości, skóra i wnętrzności.',
  tab:[{t:'Co porównujemy',poz:[
   [v=>'ok. '+f2(v.m/0.43)+' kg','Karp cały świeży Pewni Dobrego',v=>f2(v.c)+' zł/kg','promocja; zwykle 31,90 zł/kg'],
   [v=>f1(v.m)+' kg','Filet z karpia bez ości Pewni Dobrego',v=>f2(v.f)+' zł/kg']]}],
  zr:'Ceny: sklep internetowy Auchan (zakupy.auchan.pl), 30.11.2026. Ile mięsa w karpiu: A. Dowgiałło, MIR Gdynia (za Białowąs 2006).'},
 sylwester:{zal:'Koszt jednej osoby w sylwestrową noc – bez dojazdu, noclegu i stroju.',
  tab:[{t:'Klub',razem:v=>v.k+v.d*Math.round(v.n),rl:'Razem klub',poz:[
   ['1','Bilet Energy 2000, sylwester 2026 (II pula)',v=>v.k],
   [v=>Math.round(v.n)+' ×','Long drink (Klub Masters, cennik baru)',v=>v.d*Math.round(v.n),v=>'po '+zk(v.d)]]},
   {t:'Bal w restauracji',poz:[
   ['1 miejsce','Kolacja, butelka wódki lub wina na parę, wino musujące o północy, DJ (PragaTu w Hit Hotel – środkowa cena z 5 balów)',v=>v.b]]},
   {t:'Impreza miejska',poz:[['–','Wstęp pod scenę (jedzenie i dojazd osobno)',0]]}],
  zr:'Ceny ze stron organizatorów i sylwester.pl, 30.11.2026.'}
};
// N241: pozycje koszyka z cenami dla wartości domyślnych (KC = dane/koszyk_ceny.json: {„ceny”: {id produktu Frisco: cena opakowania}} – dzisiejsze ceny z automatu)
const koszyk=(c,KC)=>{const K=KOSZYK[c.id];if(!K)return null;const v=wartosciDomyslne(c),r2=x=>Math.round(x*100+1e-9)/100,fx=x=>typeof x==='function'?x(v):x,ceny=(KC&&KC.ceny)||{};
 const tab=K.tab.map(T=>{const poz=T.poz.map(([il,nm,ce,dop])=>{let cena=fx(ce);if(cena&&typeof cena==='object'){const cp=ceny[cena.fr]!=null?ceny[cena.fr]:cena.c;cena=r2(cena.ile*cp)}return{il:String(fx(il)),nm,cena,dop:dop?String(fx(dop)):''}});
  const suma=r2(poz.reduce((s,p)=>s+(typeof p.cena==='number'?p.cena:0),0));return{t:T.t,poz,suma,razem:T.razem?r2(T.razem(v)):null,rl:T.rl||'Razem'}});
 return{zal:K.zal,dania:K.dania||null,tab,zr:K.zr}};
// N214: RANKING OSZCZĘDNOŚCI (/oszczednosci/) – porady z odcinków/kalkulatorów, które może powtarzać każdy (co roku, bez dużego zakupu powyżej ok. 500 zł i bez jednorazowych przypadków).
// Kwota ROCZNA liczona przy budowie strony TYM SAMYM wzorem co kalkulator (licz(c, zm)) na opisanym przykładzie – po cotygodniowej zmianie cen ranking sam się przelicza.
// Pola: id, k (kalkulator), nr (odcinek z filmem), ik (ikona: nazwa Tabler z ikony_strona.json), t (porada: proste hasło zrozumiałe bez filmu, konkret, max ok. 8 słów – wzór N214c „Netflix, HBO Max, Disney+: jeden naraz”), zm (pola przykładu; brak = wartości domyślne kalkulatora),
//   rok(r,v) → zł rocznie (domyślnie |r.sv|), zal (JEDNO zdanie „Zależy od…”), prz (przykład jednym zdaniem; „założenie” = liczba przyjęta przez nas), g (grupa wykluczająca: liczy się jedna pozycja z grupy),
//   krotko (N235, OBOWIĄZKOWE: założenie przykładu „dla kogo / dla ilu” w ≤ 8 słowach, np. „Kolacja wigilijna dla 4 osób, 7 potraw.” – linijka pod kwotą na obrazku „Udostępnij” i 2. linijka posta „Porada dnia” na FB; bez niego budowa się przerywa).
// NOWY ODCINEK: dopisz 1 wiersz tu ALBO numer do RANKING_POMIN (z powodem) – inaczej `node zbuduj.js` wypisze UWAGA.
const wrs=(r,re)=>{const x=r.l.find(([a])=>re.test(a));if(!x)return NaN;const m=/(-?[\d\s ]+(?:,\d+)?)\s*zł/.exec(String(x[1]).replace(/−/g,'-'));return m?Math.abs(num(m[1].replace(/[\s ]/g,''))):NaN};
const RANKING=[
 {id:'seriale',krotko:'4 serwisy, płacisz tylko za jeden.',k:'streaming',nr:18,ik:'device-tv',t:'Netflix, HBO Max, Disney+: jeden naraz',zal:'Zależy od tego, ile serwisów płacisz naraz.',prz:'Netflix, HBO Max, Disney+ i Prime – co miesiąc opłacony tylko jeden.'},
 {id:'pizza-dom',krotko:'2 duże pizze raz w miesiącu.',k:'pizza',nr:25,ik:'pizza',t:'Pizza w domu zamiast z dowozu',g:'pizza',rok:r=>wrs(r,/^Różnica rocznie: dom/),zal:'Zależy od tego, jak często zamawiasz.',prz:'2 duże margherity raz w miesiącu: składniki zamiast zamówienia z Pyszne.pl.'},
 {id:'pizza-aplikacja',krotko:'2 duże pizze raz w miesiącu.',k:'pizza',nr:25,ik:'pizza',t:'Pizza z aplikacji pizzerii, nie z Pyszne.pl',g:'pizza',rok:r=>wrs(r,/^Różnica rocznie: aplikacja/),zal:'Zależy od tego, jak często zamawiasz.',prz:'2 duże margherity raz w miesiącu: aplikacja pizzerii zamiast Pyszne.pl.'},
 {id:'opony',krotko:'10 tys. km rocznie, przez 5 lat.',k:'opony',nr:9,ik:'wheel',t:'Opony całoroczne zamiast zimowych i letnich',rok:(r,v)=>Math.abs(r.sv)/v.l,zal:'Zależy od przebiegu – opłaca się, gdy jeździsz mniej niż ok. 30 000 km rocznie.',prz:'Opony klasy średniej, 10 000 km rocznie, różnica za 5 lat podzielona na lata.'},
 {id:'abonament',krotko:'Jeden telefon, umowa na 24 miesiące.',k:'abonament',nr:8,ik:'device-mobile',t:'Tańszy abonament w tej samej sieci',rok:(r,v)=>Math.abs(r.sv)*12/v.am,zal:'Zależy od tego, ile płacisz teraz.',prz:'Virgin Mobile S zamiast Play Oferta S (ta sama sieć Play), umowa na 24 miesiące.'},
 {id:'stopien',krotko:'Dom na gaz, z 22 na 21°C.',k:'stopien',nr:15,ik:'temperature-minus',t:'Grzej o 1°C mniej',zm:{tn:'22',tp:'21'},zal:'Zależy od tego, ile płacisz za ogrzewanie.',prz:'Dom ogrzewany gazem, 4895 zł za sezon, 21°C zamiast 22°C.'},
 {id:'wigilia',krotko:'Kolacja wigilijna dla 4 osób, 7 potraw.',k:'wigilia',nr:36,ik:'christmas-tree',t:'Kolacja wigilijna w domu, nie z cateringu',zal:'Zależy od liczby osób i potraw.',prz:'7 potraw dla 4 osób: składniki zamiast gotowego zestawu z dostawą.'},
 {id:'czajnik',krotko:'Pół litra zamiast 1,7 l, 4 razy dziennie.',k:'czajnik',nr:2,ik:'coffee',t:'Gotuj tyle wody, ile wypijesz',ab:[{l:'1,7'},{l:'0,5'}],zal:'Zależy od tego, ile razy dziennie gotujesz wodę.',prz:'Pół litra zamiast pełnego czajnika (1,7 l), 4 razy dziennie.'},
 {id:'spotify-family',krotko:'6 osób w jednym planie rodzinnym.',k:'podzial-abonamentu',nr:29,ik:'users-group',rok:r=>wrs(r,/^Mniej rocznie na osobę/),t:'Spotify: jeden plan rodzinny na 6 osób',zal:'Zależy od tego, ile osób dzieli plan (do 6, pod jednym adresem).',prz:'Spotify Family na 6 osób zamiast własnego planu Individual.'},
 {id:'opakowanie',krotko:'1 kapsułka dziennie, przez cały rok.',k:'opakowanie',nr:24,ik:'shopping-cart',t:'Tabletki do zmywarki w większym opakowaniu',zal:'Zależy od tego, jak często włączasz zmywarkę.',prz:'Finish 55 szt. zamiast 39 szt., 1 kapsułka dziennie.'},
 {id:'g12',krotko:'2000 kWh rocznie, 40% w tańszych godzinach.',k:'g12',nr:21,ik:'bolt',t:'Tańszy prąd w nocy (taryfa G12)',zal:'Zależy od tego, ile prądu zużywasz w tańszych godzinach – opłaca się od ok. 1/4.',prz:'2000 kWh rocznie, 40% w tańszych godzinach (Tauron).'},
 {id:'airfryer',krotko:'Kurczak 4 razy w tygodniu.',k:'airfryer',nr:12,ik:'tools-kitchen-2',t:'Airfryer zamiast piekarnika',zal:'Zależy od tego, jak często pieczesz.',prz:'Kurczak 4 razy w tygodniu (test Stiftung Warentest); airfryer trzeba mieć.'},
 {id:'pokoj',krotko:'Pokój 12 m², 16°C zamiast 20°C.',k:'pokoj',nr:31,ik:'door',t:'Pusty pokój: kaloryfer na 16°C',zal:'Zależy od wielkości pokoju i rachunku za ogrzewanie.',prz:'Pokój 12 m² z 20 na 16°C w domu 120 m² na gaz.'},
 {id:'choinka',krotko:'Sztuczna choinka na 10 lat.',k:'choinka',nr:11,ik:'christmas-tree',t:'Sztuczna choinka zamiast żywej co roku',rok:(r,v)=>Math.abs(r.sv)/v.l,zal:'Zależy od ceny choinek i tego, ile lat posłuży sztuczna.',prz:'Żywa ok. 130 zł co roku, sztuczna 260 zł na 10 lat.'},
 {id:'czuwanie',krotko:'Jedno starsze urządzenie, cały rok.',k:'czuwanie',nr:1,ik:'plug',t:'Stary sprzęt wyłączaj listwą, nie pilotem',zm:{w:'10'},zal:'Zależy od sprzętu: nowy w czuwaniu bierze ok. 4 zł rocznie, starszy dużo więcej.',prz:'Jedno starsze urządzenie, 10 W w czuwaniu przez cały rok.'},
 {id:'dostawa',krotko:'4 zakupy w roku, koszyk 60 zł.',k:'dostawa',nr:17,ik:'truck-delivery',t:'Nie dokupuj na siłę do darmowej dostawy',rok:r=>Math.abs(r.sv)*4,zal:'Zależy od tego, jak często kupujesz przez internet.',prz:'Koszyk 60 zł, darmowa dostawa od 99 zł; 4 takie zakupy w roku – założenie.'},
 {id:'zamiennik',krotko:'2 opakowania leku w roku.',k:'zamiennik',nr:3,ik:'pill',t:'Tańszy zamiennik leku – ta sama substancja',zal:'Zależy od tego, ile leków kupujesz.',prz:'Ibuprofen 200 mg, 50 tabletek, 2 opakowania w roku.'},
 {id:'smart',krotko:'12 paczek w roku.',k:'allegro-smart',nr:23,ik:'package',t:'Allegro Smart! zamiast płacenia za każdą paczkę',zal:'Zależy od liczby paczek – zwraca się od 6. paczki w roku.',prz:'12 paczek w roku do Paczkomatu.'},
 {id:'paczka-automat',krotko:'4 paczki po 5 kg w roku.',k:'paczki',nr:27,ik:'package',t:'Nadawaj paczki w automacie, nie kurierem',rok:r=>wrs(r,/^Różnica: kurier/)*4,zal:'Zależy od tego, ile paczek wysyłasz.',prz:'Paczka 5 kg; 4 paczki w roku – założenie.'},
 {id:'drukarka',krotko:'50 stron miesięcznie, przez 3 lata.',k:'drukarka',nr:35,ik:'printer',t:'Drukarka z dolewanym tuszem zamiast kartridży',rok:(r,v)=>(wrs(r,/^Zwykła atramentowa: razem/)-wrs(r,/^Z tankiem: razem/))/v.y,zal:'Zależy od tego, ile drukujesz – przy zakupie nowej drukarki.',prz:'50 stron miesięcznie, razem z ceną drukarki, rozłożone na 3 lata.'},
 {id:'led',krotko:'1 żarówka, 3 godziny dziennie.',k:'led',nr:30,ik:'bulb',t:'Żarówka LED zamiast zwykłej',zal:'Zależy od liczby żarówek – tyle daje każda.',prz:'1 żarówka 8,5 W zamiast 60 W, 3 godziny dziennie.'},
 {id:'zappsy',krotko:'50 zł tygodniowo w Żabce.',k:'zappsy',nr:33,ik:'discount',t:'Żabka: zbieraj żappsy w aplikacji',zal:'Zależy od tego, ile wydajesz w Żabce.',prz:'50 zł tygodniowo w Żabce, żappsy wymienione na hot dogi.'},
 {id:'wyjazd',krotko:'Jeden wyjazd na 4 dni.',k:'wyjazd',nr:38,ik:'luggage',t:'Przykręć ogrzewanie, gdy wyjeżdżasz',zal:'Zależy od liczby dni wyjazdu i rachunku za ogrzewanie.',prz:'Jeden wyjazd na 4 dni w roku, dom na gaz z 21 na 16°C.'},
 {id:'lampki',krotko:'Lampki 6 godzin dziennie zamiast całej doby.',k:'lampki',nr:10,ik:'christmas-tree',t:'Lampki choinkowe na wyłącznik czasowy',rok:r=>wrs(r,/^Różnica za sezon/),zal:'Zależy od mocy lampek i liczby godzin.',prz:'Lampki 27,7 W przez 37 dni: 6 godzin zamiast całej doby.'},
 {id:'karp',krotko:'1 kg mięsa z karpia.',k:'karp',nr:40,ik:'fish',t:'Karp na Wigilię: cały w promocji, nie filet',zal:'Zależy od promocji – bez niej cały karp wychodzi tyle co filet.',prz:'1 kg mięsa: cały karp za 16,90 zł/kg (promocja) zamiast filetu za 69,90 zł/kg.'},
 {id:'paracetamol',krotko:'2 kuracje po 12 tabletek w roku.',k:'lek-dawka',nr:19,ik:'pill',t:'Paracetamol w tabletkach, nie musujący',rok:r=>Math.abs(r.sv)*2,zal:'Zależy od tego, jak często bierzesz lek.',prz:'Paracetamol 500 mg, 2 kuracje po 12 tabletek w roku – założenie.'},
 {id:'papierosy',krotko:'Paczka papierosów dziennie.',k:'papierosy',nr:53,ik:'smoking-no',t:'Rzuć palenie: paczka dziennie mniej',zal:'Zależy od: tylko jeśli palisz. Liczy się cena paczki i to, ile palisz.',prz:'Paczka dziennie w średniej cenie 20,63 zł (Ministerstwo Finansów).'},
 {id:'woda-dzbanek',krotko:'2 osoby, po 1,5 l wody dziennie.',k:'woda',nr:55,ik:'bottle',t:'Woda z dzbanka zamiast z butelek',zal:'Zależy od tego, ile pijecie i ile płacisz za wodę w butelkach.',prz:'2 osoby po 1,5 l dziennie: dzbanek z filtrem (dzbanek z wkładami w pierwszym roku) zamiast zgrzewek 6 × 1,5 l, butelki oddane do kaucji.'},
 {id:'kawa-mielona',krotko:'2 kawy dziennie, tyle samo kawy.',k:'kawa',nr:60,ik:'coffee',t:'Kawa mielona zamiast kapsułek',zal:'Zależy od tego, ile kaw pijesz i jakie kapsułki kupujesz.',prz:'2 kawy dziennie: kawa mielona (5,7 g na filiżankę) zamiast kapsułek MK CAFE do ekspresów Nespresso.'},
 {id:'proszek-do-prania',krotko:'4 prania w tygodniu, ta sama marka.',k:'kapsulki-czy-proszek',nr:65,ik:'wash-machine',t:'Proszek do prania zamiast kapsułek',zal:'Zależy od tego, ile pierzesz – i czy sypiesz tyle proszku, ile każe producent.',prz:'4 prania w tygodniu: proszek PERSIL (80 prań) zamiast kapsułek PERSIL Power (60 szt.).'},
 {id:'bilet-90',krotko:'Warszawa, strefa 1, bilet normalny.',k:'bilet-okresowy',nr:69,ik:'ticket',t:'Bilet 90-dniowy zamiast 30-dniowego',zal:'Zależy od cen w twoim mieście i tego, czy jeździsz cały rok.',prz:'Warszawa, strefa 1: 4 bilety 90-dniowe po 280 zł zamiast 12 biletów 30-dniowych po 110 zł.'},
 {id:'komunikacja',krotko:'500 km autem w miesiącu, płatny parking.',k:'auto-czy-bilet',nr:56,ik:'bus',t:'Do pracy komunikacją zamiast autem',zal:'Zależy od tego, czy płacisz za parking i ile jeździsz. Liczymy tylko paliwo i parking.',prz:'Warszawa: bilet 30-dniowy ZTM 110 zł zamiast 500 km autem w miesiącu i 2 godzin płatnego parkowania dziennie.'},
 {id:'frytki-domowe',krotko:'Pół kilo frytek raz w tygodniu.',k:'frytki',nr:54,ik:'wl-frytki',t:'Frytki z ziemniaków zamiast mrożonych',zal:'Zależy od tego, jak często jecie frytki. Domowe to kwadrans obierania i krojenia.',prz:'Pół kilo frytek raz w tygodniu: domowe smażone zamiast mrożonych z piekarnika.'},
 {id:'ulga-internet',krotko:'760 zł za internet, podatek 12%.',k:'ulga-internet',nr:50,ik:'receipt-tax',t:'Internet: odlicz od podatku za 2026 rok',zal:'Tylko 2 lata z rzędu i tylko, jeśli wcześniej nie korzystałeś. Od 2027 r. ulga znika.',prz:'760 zł wydatków na internet w roku, podatek 12%.'},
 {id:'pit-razem',krotko:'Jedno zarabia płacę minimalną, drugie nie pracuje.',k:'wspolne-rozliczenie',ik:'heart-handshake',t:'PIT razem z mężem lub żoną',zal:'Zależy od zarobków: zyskujecie, gdy jedno zarabia dużo mniej albo bardzo dużo (ponad 120 000 zł rocznie). Tylko małżeństwa ze wspólnością majątkową.',prz:'Jedno zarabia płacę minimalną 2026, drugie nie pracuje (np. urlop wychowawczy).'}
];
// N235: kwota zawsze z założeniem „dla kogo / dla ilu” – na obrazku „Udostępnij” z KALKULATORA mała linijka pod kwotą, z BIEŻĄCYCH pól użytkownika,
// tylko tam, gdzie kwota bez niej wprowadza w błąd (liczba osób, ilość, okres). Funkcja v → tekst; napis (string) = założenie, którego nie ma w polach
// (np. Wigilia: 4 osoby, 7 potraw) – pokazywany tylko przy liczbach domyślnych. Kalkulator spoza listy: bez linijki. Test: node test_obrazek.js.
const ZALOZENIA=(()=>{
 const lz=x=>(+x).toLocaleString('pl-PL',{maximumFractionDigits:2}).replace(/\s/g,'\u00a0');
 const odm=(n,a,b,c)=>{n=Math.abs(+n);if(n===1)return a;if(!Number.isInteger(n))return b;const d=n%10,s=n%100;return d>=2&&d<=4&&!(s>=12&&s<=14)?b:c};
 const ile=(n,a,b,c)=>lz(n)+' '+odm(n,a,b,c);
 const razy=n=>+n===1?'raz':lz(n)+' razy';
 const prania=v=>ile(v.tyg,'pranie','prania','prań')+' w tygodniu';
 return {
  czajnik:v=>`${lz(v.l)} l wody, ${razy(v.d)} dziennie`,
  pralka:prania, suszarka:prania,
  led:v=>`1 żarówka, ${ile(v.h,'godzina','godziny','godzin')} dziennie`,
  czuwanie:v=>`${ile(v.n,'urządzenie','urządzenia','urządzeń')} przez cały rok`,
  urzadzenie:v=>`${v.h<1?ile(Math.round(v.h*60),'minuta','minuty','minut'):ile(v.h,'godzina','godziny','godzin')} dziennie, ${+v.dn===365?'cały rok':ile(v.dn,'dzień','dni','dni')+' w roku'}`,
  farelka:v=>`${ile(v.h,'godzina','godziny','godzin')} grzania dziennie, pełna moc`,
  'koc-elektryczny':v=>`${ile(v.h,'godzina','godziny','godzin')} na noc, pełna moc`,
  telefon:v=>`${ile(v.d,'pełne ładowanie','pełne ładowania','pełnych ładowań')} dziennie`,
  airfryer:v=>`${razy(v.n)} w tygodniu`,
  dojazd:v=>`${ile(v.k,'przejazd','przejazdy','przejazdów')} po ${lz(v.km)} km, ${lz(v.dn)} dni w miesiącu`,
  'sto-km':v=>`${lz(v.km)} km rocznie`,
  lpg:v=>`${lz(v.km)} km rocznie`,
  opony:v=>`${lz(v.km)} km rocznie`,
  'auto-czy-bilet':v=>`${lz(v.km)} km w miesiącu`,
  podroz:v=>`${ile(v.dd,'dorosły','dorosłych','dorosłych')}${+v.dz>0?' i '+ile(v.dz,'dziecko','dzieci','dzieci'):''}, ${+v.tz?'tam i z powrotem':'w jedną stronę'}`,
  'allegro-smart':v=>`${ile(v.n,'paczka','paczki','paczek')} w roku`,
  zamiennik:v=>`${ile(v.n,'opakowanie','opakowania','opakowań')} w roku`,
  'lek-dawka':v=>`Kuracja: ${ile(v.k,'tabletka','tabletki','tabletek')}`,
  silownia:v=>`${ile(v.n,'trening','treningi','treningów')} w miesiącu`,
  drukarka:v=>`${ile(v.n,'strona','strony','stron')} miesięcznie`,
  zappsy:v=>`${lz(v.w)} zł tygodniowo w Żabce`,
  wyjazd:v=>`Wyjazd na ${ile(v.d,'dzień','dni','dni')}, ${lz(v.t)}°C mniej`,
  stopien:v=>`Z ${lz(v.tn)} na ${lz(v.tp)}°C`,
  pokoj:v=>`${lz(v.pp)} m² pokoi na ${lz(v.tp)}°C`,
  g12:v=>`${lz(v.k)} kWh rocznie, ${lz(v.pr)}% w tańszych godzinach`,
  'oplata-mocowa':v=>`${lz(v.z)} kWh prądu rocznie`,
  pizza:v=>`${ile(v.n,'zamówienie','zamówienia','zamówień')} w miesiącu`,
  'podzial-abonamentu':v=>`${ile(v.n,'osoba','osoby','osób')} w planie`,
  papierosy:v=>+v.n===7?'Paczka dziennie':`${ile(v.n,'paczka','paczki','paczek')} w tygodniu`,
  frytki:v=>`${ile(v.n,'porcja','porcje','porcji')} (pół kilo) w tygodniu`,
  woda:v=>`${ile(v.os,'osoba','osoby','osób')}, po ${lz(v.l)} l dziennie`,
  kawa:v=>`${ile(v.n,'kawa','kawy','kaw')} dziennie, ${lz(v.g)} g kawy na filiżankę`,
  'kapsulki-czy-proszek':v=>`${ile(v.t,'pranie','prania','prań')} w tygodniu`,
  'bilet-okresowy':'Bilet normalny, strefa 1 w Warszawie, cały rok',
  'zwolnienie-lekarskie':v=>`Pensja ${lz(v.b)} zł brutto, ${ile(v.d,'dzień','dni','dni')} zwolnienia`,
  wigilia:'Kolacja wigilijna dla 4 osób, 7 potraw',
  ferie:v=>`${ile(v.d,'dorosły','dorosłych','dorosłych')} i ${ile(v.dz,'dziecko','dzieci','dzieci')}, ${ile(v.n,'noc','noce','nocy')}`
 };
})();
// odcinki poza rankingiem (i dlaczego) – żeby build nie zgłaszał ich jako brakujących
const RANKING_POMIN={tankowanie:'koszt tankowania, nie oszczędność (kalkulator N215 bez odcinka)','ulga-na-dziecko':'prawo rodzica z ustawy, nie zmiana nawyku – urząd liczy ulgę sam w zeznaniu (kalkulator N230 bez odcinka)',4:'ten sam zamiennik leku co #3',5:'koszt, nie oszczędność',6:'LPG: zakup instalacji ok. 3500 zł',7:'zmiana ogrzewania: duża inwestycja',13:'jednorazowy zakup',14:'jednorazowy zakup na raty',16:'jednorazowa decyzja przy zakupie',20:'koszt i zakup suszarki ok. 2000 zł',22:'jednorazowa podróż',26:'jednorazowy przypadek (Booking)',28:'okazja czasowa – na /okazje/',32:'ocieplenie garażu: inwestycja, szacunek',34:'koszt karnetu, nie oszczędność',37:'jednorazowy zakup',39:'okazja czasowa – na /okazje/',42:'raz w roku – wybór stylu sylwestra, nie oszczędność (N220b)',41:'koszt prądu w święta, nie oszczędność (porada o lampkach: #10)',43:'podsumowanie rankingu (5 porad z #1, #2, #3, #8, #15)',44:'ciekawostka wigilijna – liczby z #36',45:'okazja czasowa – na /okazje/',46:'jednorazowa sytuacja (zwrot prezentu)',47:'wyższa pensja z przepisów, nie oszczędność',48:'wyższe świadczenie z przepisów, nie oszczędność',49:'opłata urzędowa; niższy próg tylko przy zużyciu tuż nad progiem',51:'raz w roku – koszt pokazu fajerwerków, nie oszczędność (N221b)','akcyza-alkohol':'kalkulator bez odcinka (N221b) – podatek w cenie, nie oszczędność',52:'okazja czasowa – na /okazje/','kara-oc':'kara urzędowa, nie oszczędność (kalkulator N245 bez odcinka)',ferie:'koszt wyjazdu, nie oszczędność (kalkulator N245 bez odcinka)',57:'mit – farelka i grzejnik olejowy o tej samej mocy kosztują tyle samo',61:'koszt wyjazdu, nie oszczędność',63:'prawo rodzica z ustawy – urząd liczy ulgę w zeznaniu',64:'koszt urządzenia – mit, że koc zjada dużo prądu',67:'zależy od sezonu i tego, czy zjadasz świeże na czas (różnica za kg, nie za rok)',58:'koszt jazdy zimą, nie oszczędność',62:'koszt prania (prąd i woda), nie zmiana nawyku – porada o środku do prania: #65',59:'zakup sprzętu – wymiana dla prądu zwraca się po ok. 17 latach (nie opłaca się)',66:'choroba – nie zmiana nawyku',68:'decyzja w zeznaniu zależna od zarobków obojga – urząd liczy sam'};
// N214: „Według dzisiejszych cen” na stronie kalkulatora – odcinki, których wynik z filmu kalkulator odtwarza tymi samymi polami (params odcinka + poniższe):
// {} = |wynik| kalkulatora; zm = dodatkowe pola; ab = różnica dwóch zestawów pól; w = kwota z wiersza rachunku (regex). Pokazujemy tylko, gdy ceny się zmieniły (0,5–30%).
const DZIS={56:{},57:{w:/^Miesięcznie/},58:{w:/^Na 100 km/},59:{},62:{},69:{},60:{},66:{},61:{},63:{},64:{w:/^Jedna noc/},65:{},67:{},68:{},54:{},55:{},47:{},48:{},49:{},50:{},51:{},52:{},53:{},40:{},41:{},42:{},1:{},2:{ab:[{l:'1,7'},{l:'0,5'}]},5:{},10:{w:/^Różnica za sezon/},12:{},17:{},18:{},21:{},23:{},24:{},29:{w:/^Mniej rocznie na osobę/},30:{},31:{},33:{},36:{},38:{}};
const wynikDzis=o=>{const d=DZIS[o.nr],c=KALK.find(k=>k.id===o.id);if(!d||!c)return null;const zm=Object.assign({},o.params,d.zm);
 try{if(d.ab)return Math.abs(licz(c,Object.assign({},zm,d.ab[0])).r.sv-licz(c,Object.assign({},zm,d.ab[1])).r.sv);const r=licz(c,zm).r;return d.w?wrs(r,d.w):Math.abs(r.sv)}catch(e){return null}};
// N214: DOBRE OKAZJE (/okazje/) – sprawdzone oferty z kalkulatora promocja-start (OFERTY_START, s = id) i z serii „Dobra okazja” (#39…).
// Pola: id, s (id z OFERTY_START – cena, miesiące, cena potem, źródło, data, koniec), t (nazwa), ik, dla (dla kogo – krótko), war (warunek jednym zdaniem),
//   zysk (zł; brak = miesiące × cena potem − cena promocyjna), dni (długość darmowego/promocyjnego okresu w dniach – do przypomnienia), do (koniec oferty RRRR-MM-DD, włącznie),
//   zr (źródło), zrd (data sprawdzenia RRRR-MM-DD), nr (odcinek), k (kalkulator), termin:true (N221) = oferta ze stałym terminem „do” (np. abonament RTV do 25.01) – przypomnienie 3 dni przed „do”. Po dacie „do” oferta sama znika. Odświeżanie: w piątki razem z serią „Dobra okazja” (fabryka/docs/OPERACJE.md).
// N252b (zasada działu: pokazujemy, jak taniej mieć to, czego ludzie potrzebują albo chcą na co dzień – i uczciwie mówimy, ile to będzie kosztować potem):
//   rodzaj (OBOWIĄZKOWE): 'rachunek' (mniejszy rachunek) | 'zakup' (tańszy zakup) | 'bezplatny' (bezpłatny okres) | 'alternatywa' (tańsza alternatywa) → zdanie z kwotą (okazjaZdanie),
//   okres (opcjonalnie, np. '1 miesiąc'; brak = z OFERTY_START albo z dni), potem (cena po promocji tekstem, np. '26,99 zł/mies.'; puste = nie pokazujemy),
//   odnawia (true / false / brak = strona nie mówi), rez (oficjalna strona rezygnacji / zarządzania subskrypcją – do pliku .ics), wyr:true = „Najlepsze teraz” (max 3).
//   Brak danych na oficjalnej stronie = pole puste (nie zmyślamy).
const OKAZJE=[
 {id:'spotify-nowi',s:'spotify-nowi',t:'Spotify Premium: 3 miesiące za 0 zł',ik:'music',rodzaj:'bezplatny',potem:'26,99 zł/mies.',odnawia:true,rez:'https://support.spotify.com/pl/article/cancel-premium/',dla:'Nowi użytkownicy.',nr:28,k:'promocja-start'},
 {id:'tmobile-karta',t:'T-Mobile na kartę: pierwszy miesiąc za 0 zł',ik:'device-sim',rodzaj:'bezplatny',okres:'pierwszy miesiąc',potem:'35 zł co 30 dni',odnawia:true,rez:'https://www.t-mobile.pl/aplikacja',zysk:35,dni:30,dla:'Nowi użytkownicy.',war:'Starter 5 zł i doładowanie min. 10 zł w ciągu 30 dni (zostaje na koncie).',do:'2026-12-31',zr:'t-mobile.pl/na-karte',zrd:'2026-12-01',nr:39,k:'abonament'},
 {id:'rtv-rok',t:'Abonament RTV za cały rok z góry: 10% taniej',ik:'device-tv',rodzaj:'rachunek',odnawia:false,zysk:41.4,termin:true,dla:'Płacący abonament RTV.',war:'Wpłata za cały 2027 r. z góry: 372,60 zł zamiast 414 zł (samo radio 116,70 zł zamiast 129,60 zł).',do:'2027-01-25',zr:'rtv.poczta-polska.pl/?action=Wysokosc_oplat_2027',zrd:'2026-12-01',nr:52,k:'abonament-rtv'},
 {id:'hbo-max',s:'hbo-max',t:'HBO Max: 12 miesięcy po 14,99 zł',ik:'movie',rodzaj:'zakup',potem:'29,99 zł/mies.',dla:'Dla nowych subskrybentów, tylko na hbomax.com.',k:'promocja-start'},
 {id:'empik-go',s:'empik-go-flex',t:'Empik Go Flex: 4 miesiące po 14,99 zł',ik:'headphones',rodzaj:'zakup',potem:'24,99 zł/mies.',dla:'Nowi użytkownicy.',k:'promocja-start'},
 {id:'apple-music',s:'apple-music',t:'Apple Music: 1 miesiąc za 0 zł',ik:'music',rodzaj:'bezplatny',potem:'26,99 zł/mies.',odnawia:true,rez:'https://support.apple.com/pl-pl/118428',dla:'Nowi użytkownicy.',k:'promocja-start'},
 {id:'spotify-student',s:'spotify-student',t:'Spotify dla studentów: 1 miesiąc za 0 zł',ik:'school',rodzaj:'bezplatny',potem:'14,49 zł/mies.',odnawia:true,rez:'https://support.spotify.com/pl/article/cancel-premium/',dla:'Studenci bez Premium.',k:'promocja-start'},
 {id:'bookbeat',s:'bookbeat',t:'BookBeat: 14 dni za 0 zł',ik:'headphones',rodzaj:'bezplatny',potem:'od 22,99 zł/mies.',odnawia:true,dni:14,dla:'Nowi albo po 6 mies. przerwy.',k:'promocja-start'}
];
// N252b: rodzaj → zdanie z kwotą (karta /okazje/, obrazek „Udostępnij”, tygodnik na stronie, piątkowy post FB, „Na stronie znajdziesz…”).
//   Bezpłatny okres / tańszy zakup na start (oferta z okresem promocji) – dwie linijki: „W promocji: 0 zł” (duża kwota = cena promocyjna za cały okres)
//   i pod nią „Normalna cena: 81 zł za 3 miesiące” (zysk + cena promocyjna); w jednym zdaniu (FB, „Na stronie znajdziesz…”): „W promocji 0 zł, normalna cena 81 zł za 3 miesiące.”
//   Rachunek: „41 zł mniej na rachunku.”; alternatywa: „X zł mniej rocznie.”; zakup bez okresu: „X zł taniej niż zwykle.”
//   fmt = funkcja kwoty (jak na karcie: N214.kwota); a = przed kwotą, k = kwota, b = po kwocie (przy start = linijka „Normalna cena…”), v = liczba kwoty, start, tekst = całe zdanie.
const OK_RODZAJE={rachunek:'mniejszy rachunek',zakup:'tańszy zakup',bezplatny:'bezpłatny okres',alternatywa:'tańsza alternatywa'};
const okazjaStart=o=>o.rodzaj==='bezplatny'||(o.rodzaj==='zakup'&&o.mies>0);
const okazjaZdanie=(o,fmt)=>{fmt=typeof fmt==='function'?fmt:zk;const kz=v=>v>0?fmt(v):'0 zł';
 if(okazjaStart(o)){const c=Math.round((o.cena||0)*100)/100,m=o.mies||(o.dni?o.dni/30:0),zw=Math.round(((o.zysk||0)+c)*100)/100,okres=o.okres||miesPL(m);
  const k=kz(c),nc=kz(zw)+' za '+okres;
  return{a:'W promocji:',k,b:'Normalna cena: '+nc,v:c,zw,start:true,tekst:'W promocji '+k+', normalna cena '+nc+'.'}}
 const b={rachunek:'mniej na rachunku.',zakup:'taniej niż zwykle.',alternatywa:'mniej rocznie.'}[o.rodzaj];
 if(b){const k=fmt(o.zysk);return{a:'',k,b,v:o.zysk,start:false,tekst:k+' '+b}}return null};
// N252: jedna spokojna linijka pod kwotą: „Później 26,99 zł/mies., odnawia się samo.” (bez straszenia; w filmach bez zmian – N207c)
const okazjaPotem=o=>o.potem?'Później '+o.potem+(o.odnawia===true?', odnawia się samo.':o.odnawia===false?', nie odnawia się samo.':/\.$/.test(o.potem)?'':'.'):'';
const okazja=o=>{const s=o.s?OFERTY_START.find(x=>x[0]===o.s):null;if(o.s&&!s)return null;
 const m=s?num(s[3]):null,zysk=o.zysk!=null?o.zysk:Math.round((m*num(s[4])-num(s[2]))*100)/100;
 const mm=!o.dni&&s&&m>=1&&Math.round(m)===m?m:0;   // pełne miesiące = przypomnienie wg kalendarza
 return Object.assign({},o,{zysk,mm,dni:o.dni||(s?Math.round(m*30.4):30),do:o.do||(s&&s[9])||'',zr:o.zr||(s&&s[7])||'',zrd:o.zrd||(s&&s[8])||'',cena:s?num(s[2]):0,mies:m})};
// N227: MOJE RACHUNKI (/moje-rachunki/) – co człowiek płaci co miesiąc i z czym to porównujemy. JEDNA liczba na pozycję.
// Tylko pozycje, dla których MAMY dane do porównania (kalkulator, porównywarka abonamentów, ceny dziś). Kwoty liczy budowa
// (strony_rachunki.js) TYM SAMYM wzorem co kalkulator, a przeglądarka (rachunki.js) tylko mnoży przez wpisaną kwotę.
// Pola: id, ik (ikona), n (napis na kafelku), pyt (pytanie przy polu – o JEDNĄ kwotę), j (jednostka, domyślnie „zł miesięcznie”), okres (ile razy w roku: 12 albo 1),
//   pod (dopisek pod polem; można użyć {zmiennych} z m().s), co (z czym porównujemy – do listy „Co porównujemy”, małą literą),
//   prz() → {x, t} = PRAWDZIWY nazwany przykład z kalkulatora/filmu (N171): podpowiedź w polu i przykład na liście,
//   m(C) → model: {typ:'prog',b} (płacisz x, najtaniej b) · {typ:'proc',p,dz?} (zmiana daje p rachunku) · {typ:'ulga',lim,p} · {typ:'lpg',…} · {typ:'wejscia',e};
//          s = gotowe teksty do zdań ({nazwa}, {pr}…); do = data końca (RRRR-MM-DD, po niej pozycja znika). false = brak danych → pozycja pominięta + UWAGA.
//          C = dane spoza tego pliku: C.dzis(id) – dzisiejsza cena z /ceny/ (dane/ceny_dzis.json), C.ab – najtańsza oferta z porównywarki (dane/abonamenty.json), C.zl(v) – „18,50 zł”.
//   spr(x, w, C) → ta sama kwota policzona kalkulatorem (budowa porównuje z modelem; różnica > 1 zł = pozycja pominięta + UWAGA); sprMax: model nie może dać WIĘCEJ niż kalkulator,
//   rada (co zmienić – jedno zdanie), war (od czego zależy / jak liczymy), dobrze (zdanie po „Płacisz dobrze, nic nie zmieniaj.” – tylko gdy umiemy to stwierdzić),
//   info (zdanie, gdy nie ma kwoty), h (własny nagłówek „Warto sprawdzić…”), min (zł rocznie – poniżej „Płacisz dobrze”),
//   sum:false = zależy od sytuacji człowieka (drugi domownik, wcześniejsza ulga, zakup instalacji) → „Warto sprawdzić”, NIE wchodzi do sumy,
//   k (kalkulator do linku „Sprawdź na swoich liczbach”), q (pola kalkulatora z liczb użytkownika – po znaku #), u + lt (inny adres i napis linku),
//   rk (id porady w RANKING → „☆ Dodaj do mojej listy”), ceny (id pozycji z /ceny/ → „ceny od tego czasu”), skala (słowa „przy Twoim rachunku” = zmiana ceny przenosi się na cały rachunek).
// NOWA POZYCJA: 1 wiersz tutaj + przypadek w test_rachunki.js; opis: fabryka/docs/OPERACJE.md → „Moje rachunki: nowa pozycja”.
const kalk_=id=>KALK.find(k=>k.id===id),pole_=(id,f)=>kalk_(id).in.find(x=>x.id===f),wiersz_=(r,re)=>(r.l.find(([a])=>re.test(a))||[])[1],naw_=s=>(/\(([^)]*)\)/.exec(s)||[])[1]||'';
const RACHUNKI=[
 {id:'prad',ik:'bolt',n:'Prąd',pyt:'Ile płacisz za prąd miesięcznie?',pod:'Rachunek za 2 miesiące podziel na 2.',co:'zwykła taryfa czy nocna G12',k:'g12',q:'k={ilq}',rk:'g12',ceny:['prad'],skala:'przy Twoim rachunku',min:60,
  prz:()=>{const v=licz(kalk_('g12')).v;return{x:Math.round(v.k*v.g/12),t:'zużycie z filmu #21, Tauron'}},
  m:()=>{const{r,v}=licz(kalk_('g12'),{k:'1000'});return r.sv<0&&{typ:'proc',p:-r.sv/(1000*v.g),dz:v.g,s:{pr:f1(v.pr),od:String(Math.round(num(wiersz_(r,/^G12 opłaca się od/))))}}},
  spr:(x,w)=>-licz(kalk_('g12'),{k:String(w.v.il)}).r.sv,
  rada:'Taryfa nocna G12 zamiast zwykłej: tańszy prąd w nocy i po południu.',war:'Zależy od tego, ile prądu zużywasz w tańszych godzinach. Liczymy dla {pr}% – opłaca się od ok. {od}%.',dobrze:'Przy takim rachunku zmiana taryfy da mniej niż 5 zł miesięcznie.'},
 {id:'ogrzewanie',ik:'flame',n:'Ogrzewanie',pyt:'Ile płacisz za ogrzewanie przez cały rok?',j:'zł za rok',okres:1,co:'ile daje 1°C mniej w domu',k:'stopien',q:'k={xq}&tn=22&tp=21',rk:'stopien',
  prz:()=>{const p=pole_('stopien','k');return{x:num(p.v),t:naw_(p.l)}},
  m:()=>{const{r,v}=licz(kalk_('stopien'),{k:'1000',tn:'22',tp:'21'});return r.sv>0&&{typ:'proc',p:r.sv/1000,s:{pr:f1(v.pr)}}},
  spr:x=>licz(kalk_('stopien'),{k:String(x),tn:'22',tp:'21'}).r.sv,
  rada:'Grzej o 1°C mniej, np. 21°C zamiast 22°C.',war:'Każdy 1°C mniej to ok. {pr}% niższy rachunek. To reguła orientacyjna – zależy od domu.'},
 {id:'telefon',ik:'device-mobile',n:'Telefon',pyt:'Ile płacisz za abonament miesięcznie?',co:'najtańsza oferta z naszej porównywarki abonamentów',u:'/abonamenty/',lt:'Porównaj oferty',rk:'abonament',ceny:['virgin-s','redbull','nju-mono','plus-s','play-s','tmobile'],min:60,
  prz:()=>{const p=pole_('abonament','aa');return{x:num(p.v),t:p.l.split(':')[0]}},
  m:C=>C.ab&&{typ:'prog',b:C.ab.koszt24/24,s:{c:C.zl(C.ab.cena),nazwa:C.ab.nazwa,gb:C.ab.gb}},
  rada:'{nazwa}: {c} miesięcznie zamiast Twoich {x}.',war:'Zależy od tego, ile internetu w telefonie potrzebujesz – tu: {gb}. Liczymy 2 lata razem z opłatą na start.',dobrze:'Najtańsza oferta w naszej porównywarce to {c} miesięcznie ({nazwa}).'},
 {id:'internet',ik:'wifi',n:'Internet',pyt:'Ile płacisz za internet miesięcznie?',co:'ulga na internet w podatku za 2026 rok',k:'ulga-internet',q:'w={podq}',rk:'ulga-internet',sum:false,do:'2027-04-30',h:'Warto sprawdzić: do {kw} mniej podatku',
  prz:()=>{const w=num(pole_('ulga-internet','w').v);return{x:Math.round(w/12),t:f1(w)+' zł rocznie – limit ulgi'}},
  m:()=>{const{r,v}=licz(kalk_('ulga-internet'));return r.sv>0&&{typ:'ulga',lim:v.w,p:r.sv/v.w,s:{st:f1(v.s),lim:f1(v.w)}}},
  spr:(x,w)=>licz(kalk_('ulga-internet'),{w:String(w.v.pod)}).r.sv,
  rada:'Internet odliczysz od podatku za 2026 rok (ulga na internet).',war:'Tylko gdy korzystasz z tej ulgi pierwszy albo drugi rok z rzędu. Podatek {st}%, limit {lim} zł rocznie. Od 2027 r. ulga znika. Cen internetu nie porównujemy.'},
 {id:'seriale',ik:'movie',n:'Seriale i filmy',pyt:'Ile płacisz miesięcznie za Netflix, HBO Max, Disney+ i podobne – razem?',co:'kilka serwisów naraz czy jeden po drugim',k:'streaming',rk:'seriale',ceny:['netflix','hbo','disney','prime'],min:12,sprMax:true,
  prz:()=>{const c=kalk_('streaming'),{r,v}=licz(c),n=c.in.filter(x=>v[x.id]>0).map(x=>x.l);return{x:num(wiersz_(r,/^Wszystko naraz: miesięcznie/)),t:n.slice(0,-1).join(', ')+' i '+n[n.length-1]+' naraz'}},
  m:C=>{const c=kalk_('streaming'),v=licz(c).v,f=c.in.filter(x=>v[x.id]>0).sort((a,b)=>v[b.id]-v[a.id])[0];return f&&{typ:'prog',b:v[f.id],s:{b:C.zl(v[f.id]),nb:f.l}}},
  spr:()=>licz(kalk_('streaming')).r.sv,
  rada:'Oglądaj po kolei: jeden serwis naraz, co miesiąc inny.',war:'Liczymy tak: zostaje jeden serwis za {b} ({nb}), reszta po kolei. Masz tylko jeden? Nic nie zmieniaj.',dobrze:'Płacisz tyle, co za jeden serwis.'},
 {id:'muzyka',ik:'music',n:'Muzyka',pyt:'Ile płacisz miesięcznie za Spotify albo inny serwis z muzyką?',co:'własny plan czy wspólny na 2 osoby (Spotify)',k:'podzial-abonamentu',rk:'spotify-family',sum:false,ceny:['spotify','spotify-duo','spotify-family','apple-music'],min:12,
  prz:()=>{const p=pole_('podzial-abonamentu','p');return{x:num(p.v),t:naw_(p.l)}},
  m:C=>{const d=C.dzis('spotify-duo'),r=licz(kalk_('podzial-abonamentu')).r;return d>0&&{typ:'prog',b:d/2,s:{b:C.zl(d/2),duo:C.zl(d),fam:wiersz_(r,/^Na osobę: miesięcznie/)}}},
  spr:(x,w,C)=>wrs(licz(kalk_('podzial-abonamentu'),{c:String(C.dzis('spotify-duo')),n:'2',p:String(x)}).r,/^Mniej rocznie na osobę/),
  rada:'Plan na 2 osoby (Spotify Premium Duo, {duo}): {b} na osobę zamiast Twoich {x}.',war:'Tylko gdy mieszkasz z kimś, kto też płaci za muzykę. W 6 osób (Spotify Premium Family) wychodzi {fam} na osobę.',dobrze:'Płacisz mniej niż w planie na 2 osoby ({b} na osobę).'},
 {id:'paliwo',ik:'gas-station',n:'Paliwo',pyt:'Ile wydajesz na paliwo miesięcznie?',co:'benzyna czy LPG po dzisiejszych cenach',k:'lpg',q:'km={kmq}&pb={pbq}&pg={pgq}',sum:false,ceny:['pb95','on','lpg'],skala:'przy takim tankowaniu',
  prz:()=>{const c=kalk_('sto-km'),{r,v}=licz(c);return{x:Math.round(num(wiersz_(r,/^Miesięcznie/))),t:naw_(pole_('sto-km','sp').l).split(',')[0]+', '+v.km.toLocaleString('pl-PL').replace(/\s/g,' ')+' km rocznie'}},
  m:C=>{const v=licz(kalk_('lpg')).v,pb=C.dzis('pb95')||num(PALIWO.v),pg=C.dzis('lpg'),q=x=>String(x).replace('.',',');return pg>0&&{typ:'lpg',p:1-v.sg*pg/(v.sb*pb),pb,sb:v.sb,ki:v.c,s:{c:C.zl(v.c),pb:C.zl(pb),pg:C.zl(pg),pbq:q(pb),pgq:q(pg)}}},
  spr:(x,w,C)=>Math.max(0,licz(kalk_('lpg'),{km:String(w.v.km),pb:String(C.dzis('pb95')||num(PALIWO.v)),pg:String(C.dzis('lpg'))}).r.sv),
  rada:'LPG zamiast benzyny. Instalacja kosztuje ok. {c} i zwraca się po {zw}.',war:'Benzyna 95 kosztuje dziś średnio {pb} za litr, LPG {pg}. Tankujesz ok. {l} l benzyny miesięcznie. Cen na stacjach nie porównujemy.',info:'Tu nie mamy prostej porady – pilnujemy ceny paliwa.'},
 {id:'silownia',ik:'barbell',n:'Siłownia',pyt:'Ile płacisz za karnet miesięcznie?',co:'karnet czy pojedyncze wejścia',k:'silownia',q:'k={xq}&w=0',sum:false,
  prz:()=>{const p=pole_('silownia','k');return{x:num(p.v),t:naw_(p.l)}},
  m:C=>{const p=pole_('silownia','e');return num(p.v)>0&&{typ:'wejscia',e:num(p.v),s:{e:C.zl(num(p.v)),gdzie:naw_(p.l).split(',')[0]}}},
  spr:x=>num(wiersz_(licz(kalk_('silownia'),{k:String(x),w:'0'}).r,/^Karnet opłaca się od/)),
  rada:'Karnet opłaca się od {n} w miesiącu.',war:'Jedno wejście bez karnetu kosztuje {e} ({gdzie}). Chodzisz rzadziej? Pojedyncze wejścia wyjdą taniej.'},
 {id:'rtv',ik:'device-tv',n:'Abonament RTV',pyt:'Ile płacisz za abonament RTV miesięcznie?',pod:'Telewizor: {tv}, samo radio: {radio}.',co:'płacenie co miesiąc czy za cały rok z góry',k:'abonament-rtv',
  prz:()=>({x:wrs(licz(kalk_('abonament-rtv')).r,/^Co miesiąc/)/12,t:'telewizor albo telewizor i radio'}),
  m:C=>{const c=kalk_('abonament-rtv'),r=licz(c).r,m=wrs(r,/^Co miesiąc/),o=OKAZJE.find(x=>x.id==='rtv-rok');return m>0&&r.sv>0&&o&&{typ:'proc',p:r.sv/m,do:o.do,s:{pp:f1(r.sv/m*100),rok:o.do.slice(0,4),do:o.do.slice(8,10)+'.'+o.do.slice(5,7)+'.'+o.do.slice(0,4),tv:C.zl(m/12),radio:C.zl(wrs(licz(c,{o:'2'}).r,/^Co miesiąc/)/12)}}},
  spr:()=>licz(kalk_('abonament-rtv')).r.sv,
  rada:'Zapłać za cały {rok} rok z góry – wychodzi {pp}% taniej.',war:'Wpłata do {do}. Później zniżka jest mniejsza.'}
];
// N185: wspólne funkcje – używane przez app.js/nowy.js w przeglądarce ORAZ przez prerender (zbuduj.js → prerender.js), więc wynik w HTML = wynik po JS
const LISTA_DOMYSLNA=[{nm:'Lampki',w:'27,7',n:'1',h:'24',o:'0'}];
const widoczne=(x,v)=>{if(!x.gdy)return true;return x.gdy.split('|').some(alt=>alt.split('&').every(g=>{const [k,w]=g.split('=');return w===undefined?!!v[k]:String(v[k])===w}))};   // 'a=1&b=2' = oba warunki; 'a=1|a=2' = któryś (N193)   // 'a=1&b=2' = oba warunki
const wartosciDomyslne=(c,zm)=>{const v={},wej=x=>String(zm&&zm[x.id]!=null?zm[x.id]:x.v);
 c.in.forEach(x=>{v[x.id]=x.chk?(x.v==='1'?1:0):x.txt?wej(x).trim():num(wej(x))});
 c.in.forEach(x=>{if(!widoczne(x,v))v[x.id]=x.txt?x.v:num(x.v);else if(!x.txt&&!x.chk&&!(v[x.id]>=0)&&x.opc&&!wej(x).trim())v[x.id]=0});   // opc: puste pole = 0 (jak w app.js)
 if(c.lista)v.items=LISTA_DOMYSLNA.map(z=>({nm:z.nm,w:num(z.w),n:num(z.n),h:num(z.h),o:z.o==='1'}));
 return v};
const licz=(c,zm)=>{const v=wartosciDomyslne(c,zm);return{v,r:c.f(v)}};
// N235: założenie pod kwotą na obrazku (ZALOZENIA); napis tylko przy liczbach domyślnych; '' = bez linijki
const zalozenie=(c,v)=>{const z=ZALOZENIA[c.id];if(!z)return '';let t='';try{if(typeof z==='string'){const d=wartosciDomyslne(c);if(Object.keys(d).every(k=>String(d[k])===String(v[k])))t=z}else t=z(v)}catch(e){t=''}t=String(t||'').trim();if(!t||/NaN|undefined/.test(t))return '';t=t.charAt(0).toUpperCase()+t.slice(1);return /[.!?]$/.test(t)?t:t+'.'};
const zlc=v => (Math.abs(v) < 9.995 && v !== 0 ? Math.abs(v).toLocaleString('pl-PL', { minimumFractionDigits: 2, maximumFractionDigits: 2 }) : Math.round(Math.abs(v)).toLocaleString('pl-PL', { useGrouping: true })).replace(/ /g, ' ') + ' zł';
const zdanie=(c,r,v)=>{let z=null;try{z=c.zd?c.zd(r,v):null}catch(e){z=null}if(!z)z={a:'',k:r.svt||(r.sv!=null?r.sv:''),b:String(r.sk||'').toLowerCase(),kol:r.kol||'',p:''};return z};
const RE_DATA_CEN=/Ceny w polach domyślnych \(stan na (\d{2}\.\d{2}\.\d{4})\)/;
const przykladTekst=c=>{const dc=(RE_DATA_CEN.exec(c.s||'')||[])[1]||c.prz.d;const g12=KALK.find(k=>k.id==='g12'),dp=((g12&&RE_DATA_CEN.exec(g12.s||''))||[])[1]||'25.11.2026';
 return c.prz.t.replace('{data}',dc).replace('{prad}',(PRAD&&PRAD.v)||'').replace('{data_pradu}',dp)};
window.ILE={ZALOZENIA,zalozenie,ZAAW,KATEGORIE,KATALOG,SYNONIMY,DZIS,wynikDzis,RANKING,RANKING_POMIN,OKAZJE,okazja,OK_RODZAJE,okazjaStart,okazjaZdanie,okazjaPotem,RACHUNKI,wrs,PRAD,PALIWO,PRZYKLADY,ZDANIA,KALK,ODCINKI,CATS,STRONY,num,f2,f1,zl,kwh,yrs,LISTA_DOMYSLNA,widoczne,wartosciDomyslne,licz,zlc,zdanie,przykladTekst,KOSZYK,koszyk};
})();
