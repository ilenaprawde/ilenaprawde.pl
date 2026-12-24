// Ile Naprawdę – SEO pod frazy z Google (N226). Jeden plik, dwie rzeczy:
//  1) FRAZY – co zwykli ludzie wpisują w Google → która nasza strona ma na to odpowiadać. `node test_seo.js` sprawdza,
//     czy słowa frazy są w tytule / H1 / opisie tej strony (bez upychania: jedna strona = jedno pytanie).
//  2) SEO – tytuł (`st`), krótszy nagłówek strony (`h1`, gdy tytuł ma dopisek po pytaniu) i opis (`sd`) kalkulatora albo kategorii pod frazę. Wygrywa z `st`/`sd` z dane.js (nakłada to zbuduj.js
//     zaraz po wczytaniu dane.js, więc H1, tytuł, opis, wyszukiwarka i sitemap wideo dostają to samo).
//     `sd` jako FUNKCJA = opis z ŻYWYMI liczbami: liczony przy każdej budowie z przykładu kalkulatora (ILE.licz), więc po zmianie
//     ceny prądu / paliwa opis w Google nie kłamie. Funkcja zwraca listę zdań – budowa bierze tyle zdań, ile mieści się w 155 znakach.
//     Gdy funkcja nie znajdzie wiersza (ktoś zmienił pola kalkulatora) – budowa NIE pada: zostaje opis automatyczny + „UWAGA” w logu.
// Zasady (docs/OPERACJE.md → „SEO: zasady”): tytuł ≤ 45 znaków (+ „ | Ile Naprawdę” = 60; N333: do ok. 60 znaków, gdy krótszy wyciąłby ważną informację, np. rok sezonu), pytanie tak, jak pyta człowiek;
// opis ≤ 155 znaków i zaczyna się od odpowiedzi z kwotą; nazwy marek oficjalne (N217); rok w tytule tylko przy stronach sezonowych.
(() => {
const pl = (x, d) => Number(x).toLocaleString('pl-PL', d == null ? { maximumFractionDigits: 2 } : { minimumFractionDigits: d, maximumFractionDigits: d }).replace(/ /g, ' ');
// kwota: od 100 zł bez groszy („1712 zł”), poniżej z groszami („6,49 zł”); odstęp tysięcy dopiero od 10 000
const zl = x => { x = Math.abs(Number(x)); const s = x >= 100 || Number.isInteger(x) ? String(Math.round(x)) : x.toFixed(2).replace('.', ','); const [a, d] = s.split(','); return (a.length > 4 ? a.replace(/\B(?=(\d{3})+(?!\d))/g, ' ') : a) + (d ? ',' + d : '') + ' zł'; };
const gr = x => Math.max(1, Math.round(Number(x) * 100)) + ' gr';
const razy = n => (n === 1 ? 'raz' : pl(n) + ' razy');
const bezNawiasu = s => String(s).replace(/\s*\([^)]*\)/g, '').trim();
const k00 = s => String(s).replace(/,00(?= zł)/, '');   // „20,00 zł” → „20 zł”
const minus = s => String(s).replace(/^[−+-]\s*/, '');
const osob = n => (n == 1 ? 'osobie' : 'osobach');   // „przy 6 osobach”
// N332: kwota z TEGO SAMEGO wzoru co kalkulator przy innych polach (zamiast osobnego wzoru w opisie) – kontrola: node test_zgodnosc.js
const lk = (id, zm) => window.ILE.licz(window.ILE.KALK.find(k => k.id === id), zm || {}).r;
const wr = (r, re) => window.ILE.wrs(r, re);
const zo = v => (Math.abs(v) >= 10 ? zl(Math.round(v)) : zl(Math.round(v * 100) / 100));   // „ok. 85 zł”, „3,20 zł”
// N326: wzrost podatku w cenie alkoholu (akcyza z VAT 23%) – ten sam wzór i stawki co kalkulator akcyza-alkohol w dane.js
const akc = r => { const W = { 1: ['p', .5], 2: ['w', .75], 3: ['e', .5] }[r], a = S => (W[0] === 'p' ? S.p * 12 * W[1] / 100 : W[0] === 'w' ? S.w * W[1] / 100 : S.e * W[1] * .4 / 100);
  return Math.round((a({ e: 10109, p: 13.82, w: 280.83 }) - a({ e: 8391, p: 11.47, w: 233 })) * 1.23 * 100 + 1e-9) / 100; };

// x: { v (wartości pól przykładu), r (wynik: l = wiersze, sk, sv, svt), w(etykieta|RegExp) → wartość wiersza, wiersz(…) → [etykieta, wartość] }
const SEO = {
 // N393 (Search Console 22.12.2026: 20 fraz „ile żappsów to złotówka”, „100 żappsów ile to zł”, „żappsy ile to pln” – 672 wyświetlenia, 1 kliknięcie, poz. 5,3);
 // było (automat N264, 7.12): „Ile zabsow to zlotowka?”. Kwoty z tego samego wzoru co kalkulator (hot dog 1390 żappsów = 6,99 zł).
 zappsy: { st: 'Ile to zł: 100, 500, 1000 żappsów?', h1: 'Żappsy w Żabce: ile to zł?',
  i: () => { const z = window.ILE.zappsZl; return `100 żappsów to ok. ${gr(z(100))}, 500 – ok. ${zl(z(500))}, 1000 – ok. ${zl(z(1000))}. Wpisz, ile wydajesz w Żabce w tygodniu.`; },
  sd: () => { const z = window.ILE.zappsZl; return [`100 żappsów to ok. ${gr(z(100))}, 500 – ok. ${zl(z(500))}, 1000 – ok. ${zl(z(1000))}.`, `1 zł to ok. ${Math.round(1 / z(1))} żappsów.`, 'Liczymy z hot doga w aplikacji Żappka.']; } },
 // ---------- N332: opisy z kwotami liczonymi kalkulatorem (dawniej stały tekst w dane.js) ----------
 // siłownia (#34): rok w klubach z filmu – ten sam wzór co kalkulator (12 × miesięcznie + wpisowe); ceny z opisu źródeł (odczyt 29.11.2026)
 silownia: { sd: x => { const rok = (k, w) => zl(wr(lk('silownia', { k: String(k).replace('.', ','), w: String(w).replace('.', ',') }), /^Karnet: rocznie/));
  return [`Karnet na rok przy ${pl(x.v.n)} treningach w miesiącu: CityFit z umową ${zl(wr(x.r, /^Karnet: rocznie/))}, Xtreme Fitness Gyms ${rok(1805 / 12, 0)}, Well Fitness ${rok(169, 49)}, Zdrofit ${rok(189.99, 49)}.`, 'Sprawdź, od ilu wejść karnet się opłaca.']; } },
 // drukarka (#35): tusz rocznie = różnica kosztu „razem” po 2 i po 1 roku (ten sam wzór co kalkulator)
 drukarka: { sd: x => { const a = lk('drukarka', { n: String(x.v.n), y: '1' }), b = lk('drukarka', { n: String(x.v.n), y: '2' }), rok = re => wr(b, re) - wr(a, re), zak = re => 2 * wr(a, re) - wr(b, re);
  return [`Drukarka za ${zo(zak(/^Zwykła atramentowa: razem/))} przy ${pl(x.v.n)} stronach miesięcznie: ${zo(rok(/^Zwykła atramentowa: razem/))} rocznie na tusz.`, `Laser: ${zo(rok(/^Laserowa: razem/))}, drukarka z tankiem: ${zo(rok(/^Z tankiem: razem/))}.`, 'Wpisz, ile drukujesz, i zobacz, co wyjdzie najtaniej razem z zakupem.']; } },
 // ulga na dziecko: kwota na kolejne dziecko = różnica ulgi przy n i n−1 dzieciach (kalkulator, kwoty z art. 27f ustawy o PIT)
 'ulga-na-dziecko': { sd: () => { const u = d => wr(lk('ulga-na-dziecko', { d: String(d) }), /^Ulga za/);
  const g = v => k00(pl(Math.round(v * 100) / 100, 2) + ' zł');   // ulga w PIT – co do grosza (GROSZE_ZOSTAJA)
  return [`Ulga na dziecko za 2026 r.: ${g(u(1))} na 1. i 2. dziecko, ${g(u(3) - u(2))} na 3., ${g(u(4) - u(3))} na 4. i kolejne.`, 'Wpisz, ile zarabiasz, i sprawdź swój zwrot.']; } },
 // ---------- Prąd ----------
 czuwanie: { st: 'Ile prądu zużywa tryb czuwania telewizora?',
  sd: x => [`Sprzęt w trybie czuwania (${pl(x.v.w)} W, np. nowy telewizor) zużywa ${x.w('Zużycie w roku')} prądu rocznie – ${zl(x.r.sv)}.`, `Starszy sprzęt (10 W): ok. ${zo(lk('czuwanie', { w: '10' }).sv)} rocznie.`, 'Wpisz moc z instrukcji.'] },
 czajnik: { st: 'Ile prądu zużywa czajnik? Koszt gotowania', h1: 'Ile prądu zużywa czajnik?',
  sd: x => [`Zagotowanie ${pl(x.v.l)} l wody w czajniku zużywa ${x.w('Energia na raz')} prądu – to ${gr(x.r.sv / 365 / x.v.d)}.`, `${razy(x.v.d).replace(/^r/, 'R')} dziennie to ${zl(x.r.sv)} rocznie.`, 'Wpisz, ile wody gotujesz.'] },
 // N250: hub klastra „kalkulator zużycia prądu” (pod nim lista urządzeń); opis z żywą ceną prądu
 urzadzenie: { st: 'Kalkulator zużycia prądu – koszt godziny', h1: 'Ile kosztuje godzina pracy urządzenia?',
  sd: x => [`Godzina pracy urządzenia 2000 W kosztuje ${zl(2 * x.v.p)}, a 100 W – ${gr(0.1 * x.v.p)}.`, 'Kalkulator zużycia prądu: wpisz moc z tabliczki i czas pracy.'] },
 // N250: strony konkretnych urządzeń – tylko z prawdziwym przykładem (model, moc, źródło, data), wspólny wzór MOC_F z dane.js
 farelka: { st: 'Ile prądu zużywa farelka? Koszt godziny', h1: 'Farelka i grzejnik olejowy: ile kosztuje godzina?',
  sd: x => [`Godzina grzania farelką albo grzejnikiem olejowym ${pl(x.v.w)} W kosztuje ${x.w('Godzina grzania')}.`, `Przy ${pl(x.v.h)} godz. dziennie to ${x.w('Miesięcznie')} miesięcznie.`, 'Wpisz moc i czas grzania.'] },
 'koc-elektryczny': { st: 'Ile prądu zużywa koc elektryczny? Noc w zł', h1: 'Ile kosztuje noc z kocem elektrycznym?',
  sd: x => [`Noc z kocem elektrycznym ${pl(x.v.w)} W (${pl(x.v.h)} godz.) kosztuje ${x.w('Jedna noc')}, miesiąc nocy – ${x.w('Miesiąc nocy')}.`, 'Farelka przez tę samą noc zużywa 12,5 razy więcej prądu.', 'Wpisz moc koca.'] },
 pralka: { st: 'Ile kosztuje jedno pranie? Prąd i woda', h1: 'Ile kosztuje jedno pranie?',
  sd: x => [`Jedno pranie w pralce kosztuje ${x.w('Jedno pranie')}: ${x.w('Prąd na pranie')} prąd i ${x.w('Woda na pranie')} woda.`, `Pranie ${razy(x.v.tyg)} w tygodniu to ${zl(x.r.sv)} rocznie.`, 'Wpisz zużycie z etykiety swojej pralki.'] },
 suszarka: { st: 'Suszarka z pompą ciepła: ile zużywa prądu?', h1: 'Ile prądu zużywa suszarka do ubrań?',   // N250: fraza z Search Console
  sd: x => [`Suszarka do ubrań z pompą ciepła zużywa ${pl(x.v.e)} kWh prądu na jedno suszenie – ${x.w('Suszarka: 1 suszenie')}.`, `Suszenie ${razy(x.v.tyg)} w tygodniu: ${zl(x.r.sv)} rocznie.`, 'Sprawdź, czy zakup się zwróci.'] },
 g12: { st: 'Taryfa nocna G12: czy tańszy prąd się opłaca?',   // N250: „taryfa nocna” z Search Console
  sd: x => [`G11 czy G12? Przy ${pl(x.v.k)} kWh rocznie i ${pl(x.v.pr)}% prądu w tańszych godzinach: G11 ${x.w('Koszt w G11')}, G12 ${x.w('Koszt w G12')}.`, `G12 opłaca się od ${x.w('G12 opłaca się od').replace(/\s+%/, '%')} zużycia w nocy i po południu.`] },
 led: { sd: x => [`Żarówka LED ${pl(x.v.b)} W zamiast zwykłej ${pl(x.v.a)} W: ${x.w('LED rocznie')} zamiast ${x.w('Stara żarówka rocznie')} za prąd rocznie (${pl(x.v.h)} godz. dziennie).`, `Zakup za ${zl(x.v.c)} zwraca się po ${x.w('Zwrot zakupu LED')}`] },
 lodowka: { st: 'Ile prądu zużywa lodówka? Stara czy nowa', h1: 'Ile prądu zużywa lodówka?',
  sd: x => [`Nowa lodówka (${pl(x.v.b)} kWh rocznie) zużywa prądu za ${x.w('Nowa rocznie')}, stara (${pl(x.v.a)} kWh) – za ${x.w('Stara rocznie')} rocznie.`, `Wymiana zwraca się po ${x.w('Zwrot zakupu')}.`, 'Wpisz zużycie z etykiety.'] },
 telefon: { sd: x => [`Jedno ładowanie telefonu (bateria ${pl(x.v.mah)} mAh) kosztuje ok. ${gr(x.r.sv / 365 / x.v.d)} – ${zl(x.r.sv)} rocznie${x.v.d === 1 ? ' przy codziennym ładowaniu' : ''}.`, 'Wpisz pojemność swojej baterii i cenę prądu.'] },
 lampki: { st: 'Ile prądu zużywają lampki choinkowe? Koszt', h1: 'Ile prądu zużywają lampki choinkowe?',
  sd: x => [`Lampki choinkowe ${(/\(.*\)/.exec(x.wiersz(/^Lampki/)[0]) || [''])[0]} przez ${pl(x.v.d)} dni zużyją ${x.w(/^RAZEM: zużycie/)} prądu – ${zl(x.r.sv)}.`, `Przy ${pl(x.v.x)} godzinach dziennie: ${x.w(/^Gdyby wszystkie/)}.`, 'Wpisz moc swoich lampek.'] },
 airfryer: { st: 'Airfryer czy piekarnik – zużycie prądu w zł', h1: 'Airfryer czy piekarnik: co zużywa mniej prądu?',   // N256: H1 = jedno pytanie
  sd: x => [`Porcja z airfryera to ${x.w('Porcja w airfryerze')} prądu, z piekarnika ${x.w('Porcja w piekarniku')}.`, `Pieczenie ${razy(x.v.n)} w tygodniu: airfryer ${x.w('Airfryer rocznie')} rocznie, piekarnik ${x.w('Piekarnik rocznie')}.`, 'Wpisz zużycie swojego sprzętu.'] },
 // ---------- Ogrzewanie i dom ----------
 // N258: docieplenie – opis z żywymi liczbami (koszt, oszczędność, zwrot z przykładu kalkulatora)
 docieplenie: { st: 'Docieplenie domu: koszt i kiedy się zwróci?', h1: 'Ile kosztuje docieplenie domu i kiedy się zwróci?',
  sd: x => [`Docieplenie ścian domu 150 m² bez ocieplenia kosztuje ok. ${zl(x.r.sv)}, a ekogroszek wyjdzie taniej o ok. ${zl(x.r.osz)} rocznie.`, `Zwrot po ok. ${Math.round(x.r.zw)} latach.`, 'Wpisz swój dom.'] },
 ogrzewanie: { sd: x => { const w = x.r.l.filter(l => / rocznie$/.test(l[0])).map(l => [l[0].replace(/ rocznie$/, '').toLowerCase(), window.ILE.num(l[1])]).sort((a, b) => a[1] - b[1]);
   if (w.length < 3) throw new Error('brak wierszy „… rocznie”');
   return [`Dom ${pl(x.v.m)} m² z ociepleniem 10–15 cm, rocznie: ${w.map(l => `${l[0]} ${zl(l[1])}`).join(', ')}.`, 'Wpisz swój metraż.']; } },   // N257: metraż + ocieplenie zamiast kWh
 // N347: garaż – kwoty z żywej ceny gazu (OGRZ_POLA.g, automat) zamiast stałego tekstu „839 zł … 161 zł”
 garaz: { sd: x => [`Zimny garaż za zwykłą ścianą z cegły: ok. ${zl(window.ILE.num(x.w('Teraz: ciepło do garażu na sezon')))} ciepła na sezon może uciekać z domu.`, `Po ociepleniu ściany i z ciepłymi drzwiami: ok. ${zl(window.ILE.num(x.w('Po ociepleniu ściany i z ciepłymi drzwiami')))}.`, 'Sprawdź swój garaż.'] },
 stopien: { st: '1 stopień mniej: ile taniej za ogrzewanie?',
  sd: x => [`Każdy 1°C mniej w domu to ok. ${pl(x.v.pr)}% niższy rachunek za ogrzewanie: ${x.w('Zmiana kosztu za 1°C')} przy ${zl(x.v.k)} rocznie.`, `Z ${pl(x.v.tn)} na ${pl(x.v.tp)}°C: ${minus(x.r.svt)} za sezon.`, 'Wpisz swój rachunek.'] },
 // ---------- Auto i podróże ----------
 'sto-km': { st: 'Ile kosztuje 100 km jazdy autem? Koszt paliwa', h1: 'Ile kosztuje 100 km jazdy autem?',
  sd: x => [`100 km przy spalaniu ${pl(x.v.sp)} l i benzynie po ${zl(x.v.pb)} za litr kosztuje ${x.w('Na 100 km')} – ${gr(window.ILE.num(x.w('Na 1 km')))} za kilometr.`, `Przy ${pl(x.v.km)} km rocznie: ${zl(x.r.sv)}.`, 'Wpisz swoje spalanie.'] },
 tankowanie: { sd: x => [`Pełny bak ${pl(x.v.l)} l (${x.w('Paliwo').toLowerCase()}) kosztuje dziś ${zl(x.r.sv)}.`, `Średnio w Polsce za litr: benzyna 95 ${zl(x.v.pb)}, diesel ${zl(x.v.on)}, LPG ${zl(x.v.lpg)}.`, 'Ceny sprawdzamy codziennie.'] },
 dojazd: { st: 'Ile kosztuje dojazd do pracy autem? Paliwo', h1: 'Ile kosztuje dojazd do pracy autem?',
  sd: x => [`Dojazd autem ${pl(x.v.km)} km w jedną stronę (${pl(x.v.k)} × dziennie) kosztuje ${x.w('Dziennie')} dziennie, ${x.w('Miesięcznie')} miesięcznie i ${zl(x.r.sv)} rocznie – samo paliwo.`, 'Wpisz swoją trasę.'] },
 lpg: { st: 'Czy instalacja LPG się opłaca? Kiedy zwrot', h1: 'Czy instalacja LPG się opłaca?',
  sd: x => [`LPG zamiast benzyny przy ${pl(x.v.km)} km rocznie: ${x.w('LPG rocznie')} zamiast ${x.w('Benzyna rocznie')} za paliwo.`, `Instalacja za ${zl(x.v.c)} zwraca się po ${x.w('Zwrot instalacji')}`, 'Wpisz swoje spalanie i ceny.'] },
 opony: { st: 'Opony całoroczne czy zimowe: co taniej?',
  sd: x => { const c = x.wiersz(/^Całoroczne \(/); return [`Opony przez ${(/\((.*)\)/.exec(c[0]) || [, ''])[1]} przy ${pl(x.v.km)} km rocznie: całoroczne ${c[1]}, dwa komplety (zimowe i letnie) z wymianami ${x.w(/^Dwa komplety razem/)}.`, 'Liczymy tylko koszty.']; } },
 'auto-czy-bilet': { sd: x => [`Auto w mieście (${pl(x.v.km)} km miesięcznie, paliwo i parkowanie): ${x.w('Auto miesięcznie')}. Bilet miesięczny: ${x.w('Bilet miesięcznie')}.`, `Różnica: ${zl(x.r.sv)} rocznie.`, 'Wpisz swoje koszty.'] },
 podroz: { st: 'Auto czy pociąg: co taniej w podróży?',
  sd: x => [`Podróż ${pl(x.v.km)} km${x.v.tz ? ' tam i z powrotem' : ''} dla ${pl(x.v.dd + x.v.dz)} osób: auto ${x.w('Auto: paliwo i opłaty')}, pociąg od ${x.w(/^Pociąg wolniejszy/)}, autobus ${x.w(/^Autobus/)}.`, 'Wpisz ceny swoich biletów.'] },
 // ---------- Zakupy, paczki, apteka ----------
 paczki: { st: 'Ile kosztuje paczka? Paczkomat InPost, kurier', h1: 'Ile kosztuje wysłanie paczki?',   // N256: H1 = jedno pytanie
  sd: x => { const w = x.r.l.filter(l => /zł$/.test(l[1]) && !/^Różnica/.test(l[0])); if (w.length < 4) throw new Error('za mało opcji');
   return [`Paczka ${pl(x.v.w)} kg: ${w.slice(0, 4).map(l => `${bezNawiasu(l[0])} ${k00(l[1])}`).join(', ')}.`, 'Wpisz wagę i wysokość kartonu.']; } },
 'allegro-smart': { st: 'Czy Allegro Smart! się opłaca? Od ilu paczek', h1: 'Czy Allegro Smart! się opłaca?',
  sd: x => [`Allegro Smart! na rok kosztuje ${zl(x.v.r)} i zwraca się od ${x.w('Roczny zwraca się od paczki nr')}. paczki w roku (dostawa bez Smart!: ${zl(x.v.k)})`, 'Wpisz, ile paczek zamawiasz, i sprawdź swój wynik.'] },
 dostawa: { st: 'Dorzucić do darmowej dostawy czy zapłacić?',
  sd: x => [`Brakuje ${x.w('Brakuje do progu')} do darmowej dostawy, a kurier kosztuje ${zl(x.v.d)}?`, `Dorzucając do koszyka, wydasz ${x.w('Z dorzuceniem (bez dostawy)')} zamiast ${x.w('Bez dorzucania (z dostawą)')}.`, 'Sprawdź swój koszyk.'] },
 obnizka: { sd: x => [`Sklep pisze −${Math.round((1 - x.v.pp / x.v.pr) * 100)}% (${zl(x.v.pr)} → ${zl(x.v.pp)}).`, `Ale najniższa cena z 30 dni to ${zl(x.v.pn)} – prawdziwy rabat to −${pl(Math.round((1 - x.v.pp / x.v.pn) * 1000) / 10)}%.`, 'Wpisz trzy ceny i sprawdź swoją promocję.'] },
 gwarancja: { st: 'Przedłużenie gwarancji: czy się opłaca?',   // N250: „przedłużenie gwarancji” z Search Console
  sd: x => { const o = x.wiersz(/^Płacisz za:/)[0].split(': ')[1]; return [`Przedłużona gwarancja na sprzęt za ${zl(x.v.c)}: ${zl(x.v.kw || x.v.c * x.v.p / 100)} za ${o}, czyli ${x.w('Za rok dodatkowej ochrony')} za rok ochrony.`, 'Sprawdź, po ilu naprawach to się zwraca.']; } },
 bnpl: { st: 'Allegro Pay i PayPo: ile to kosztuje?',
  sd: x => ['Allegro Pay, PayPo, BLIK Płacę Później: spłata w terminie zwykle nic nie kosztuje.', `${pl(x.v.dn)} dni spóźnienia przy ${zl(x.v.kw)}: ${x.r.svt} odsetek.`, 'Sprawdź też koszt rat.'] },
 pizza: { sd: x => [`To samo zamówienie pizzy: Pyszne.pl ${x.w('Pyszne.pl / Glovo: jedno zamówienie')}, aplikacja sieci ${x.w('Aplikacja sieci: jedno zamówienie')}, zrobione w domu ${x.w('W domu: jedno zamówienie')}.`, 'Wpisz ceny ze swojego koszyka.'] },
 opakowanie: { sd: x => { const w = x.r.l.filter(l => /: cena za sztukę$/.test(l[0])); if (w.length < 2) throw new Error('brak cen za sztukę');
   return [`${w.slice(0, 2).map(l => `${l[0].split(':')[0]}: ${l[1]} za sztukę`).join(', ')}.`, 'Porównaj cenę za sztukę, kg lub litr i zobacz, ile zostaje rocznie.']; } },
 'lek-dawka': { sd: x => { const w = x.r.l.filter(l => /: za 1 szt\.$/.test(l[0])); if (w.length < 2) throw new Error('brak cen za sztukę');
   return [`Paracetamol 500 mg, cena za sztukę: ${w.map(l => `${l[0].split(':')[0].toLowerCase()} ${l[1]}`).join(', ')}.`, 'Wpisz swoje ceny i liczbę sztuk.']; } },
 // N259 (Search Console 2.12.2026: „ile kosztuje zamiennik”, poz. 5,4, 5 wyświetleń, 0 kliknięć) – tytuł = pytanie z Google, opis od kwoty; było: „Tańszy zamiennik leku: ile oszczędzisz?”
 zamiennik: { st: 'Ile kosztuje zamiennik leku?', h1: 'Ile kosztuje zamiennik leku?',   // N394: neutralnie, bez „oszczędzisz” i bez marek
  sd: x => [`Zamiennik ${zl(x.v.z)}, znana marka ${zl(x.v.m)}: ibuprofen 200 mg, 50 tabletek. Różnica w cenie: ${x.w('Różnica na opakowaniu')} na opakowaniu.`, 'Wpisz swoje ceny.'] },
 // ---------- Abonamenty i serwisy ----------
 // N259 (Search Console 2.12.2026: poz. 6,3, 10 wyświetleń, 0 kliknięć) – tytuł jak pytanie w Google, opis od kwoty rocznej; było: „Netflix, HBO Max, Disney+: ile kosztują?”
 streaming: { st: 'Ile kosztuje Netflix, HBO Max i Disney+?',
  sd: x => { const s = x.c.in.filter(p => p.id && x.v[p.id] > 0 && /zł\/mies/.test(p.u || '')).map(p => `${p.l} ${zl(x.v[p.id])}`); if (s.length < 2) throw new Error('za mało serwisów');
   return [`${x.w('Wszystko naraz: rocznie')} rocznie za wszystkie naraz: ${s.join(', ')} miesięcznie.`, `Jeden serwis naraz, po kolei: ${x.w('Po kolei: rocznie')}.`, 'Wpisz swoje plany.']; } },
 // N259 (Search Console 2.12.2026: poz. 2,5, 0 kliknięć; fraza „spotify 2 miesiące za 13 zł”) – opis od kwoty z przykładu; było: tytuł i opis z dane.js („Promocja na start: ile naprawdę zapłacisz?”)
 'promocja-start': { st: 'Promocja na start: ile zapłacisz potem?',
  sd: x => [`${x.v.c === 13 && x.v.m === 2 ? 'Spotify Premium: ' : ''}${zl(x.v.c)} za ${pl(x.v.m)} ${x.v.m === 1 ? 'miesiąc' : x.v.m < 5 ? 'miesiące' : 'miesięcy'} promocji, potem ${zl(x.v.p)} miesięcznie.`, 'Sprawdź, ile zapłacisz, jeśli zostaniesz dłużej: Spotify, Apple Music, Empik Go, BookBeat.'] },
 abonament: { sd: x => { const w = x.r.l.filter(l => /^Koszt oferty /.test(l[0])); if (w.length < 2) throw new Error('brak dwóch ofert');
   return [`Abonament na telefon: ${w.map(l => `${l[0].replace(/^Koszt oferty /, '')} ${k00(l[1])}`).join(', ')}.`, 'Porównaj dwie oferty razem z opłatą za aktywację.']; } },
 // N326 (Search Console 15.12.2026: „spotify family koszt” poz. 7,2, „na ile osób jest spotify family” poz. 8 – 0 kliknięć); było: „Spotify Premium Family: ile za osobę?”, opis z dane.js
 'podzial-abonamentu': { st: 'Ile kosztuje Spotify Premium Family?', h1: 'Ile kosztuje Spotify Premium Family?',
  i: x => `Spotify Premium Family kosztuje ${zl(x.v.c)} miesięcznie, do 6 osób z jednego adresu. Wpisz, ile osób – zobaczysz, ile płaci każdy.`,
  sd: x => [`${zl(x.v.c)} miesięcznie kosztuje Spotify Premium Family – do 6 osób z jednego adresu.`, `Przy ${pl(x.v.n)} ${osob(x.v.n)} to ${x.w('Na osobę: miesięcznie')} na osobę zamiast ${zl(x.v.p)} za własny plan.`] },
 choinka: { sd: x => { const z = x.wiersz(/^Żywa przez/); return [`Żywa choinka za ${zl(x.v.z)} co roku kosztuje ${z[1]} ${z[0].replace(/^Żywa /, '')}.`, `Sztuczna za ${zl(x.v.s)} zwraca się po ${x.w('Sztuczna zwraca się po')}.`, 'Wpisz swoje ceny.']; } },
 // ---------- N247: zakupy z cenami śledzonymi automatem (Frisco) – opis z żywych liczb ----------
 // N408: woda i frytki – dawniej stały tekst, został przy cenach z listopada
 woda: { sd: x => [`Woda dla ${pl(x.v.os)} osób (${pl(x.v.l)} l dziennie): z butelek ${x.w('Butelki razem rocznie')} rocznie, z dzbanka z filtrem ${x.w('Dzbanek z filtrem razem rocznie')}, sama kranówka ${x.w('Sama kranówka rocznie')}.`, 'Kaucja 50 gr wraca, gdy oddasz butelkę.'] },
 frytki: { sd: x => [`Pół kilo gotowych frytek: mrożone z piekarnika ${x.w(/^Mrożone z piekarnika: porcja/)}, z airfryera ${zl(wr(lk('frytki', { s: '1' }), /^Mrożone z airfryera: porcja/))}, domowe z ziemniaków ${x.w(/^Domowe smażone: porcja/)}.`, 'Wpisz swoje ceny i zobacz, ile zostaje rocznie.'] },
 'bilet-okresowy': { sd: x => [`Warszawa, strefa 1: 4 bilety 90-dniowe po ${zl(x.v.b)} to ${x.w(/^Rok: 4 bilety/)}, 12 biletów 30-dniowych po ${zl(x.v.a)} – ${x.w(/^Rok: 12 biletów/)}.`, `Zostaje ${zl(x.r.sv)} rocznie.`, 'Wpisz ceny ze swojego miasta.'] },
 'prad-swieta': { sd: x => [`Lampki ${pl(x.v.h)} godzin dziennie, ${pl(x.v.pk)} pieczeń w piekarniku i ${pl(x.v.cz)} czajników dla gości przez ${pl(x.v.d)} dni świąt: ${zl(x.r.sv)} więcej za prąd.`, 'Wpisz swoje.'] },
 kawa: { sd: x => [`${pl(x.v.n)} ${x.v.n == 1 ? 'kawa' : 'kawy'} dziennie: z kapsułki ${x.w('Kapsułka: jedna kawa')}, z kawy mielonej ${x.w(/^Kawa mielona: jedna kawa/)} za filiżankę – ${zl(x.r.sv)} rocznie różnicy.`, 'Wpisz swoje ceny i sprawdź.'] },
 'kapsulki-czy-proszek': { sd: x => [`Środek do jednego prania: kapsułka ${x.w('Kapsułka: jedno pranie')}, proszek ${x.w('Proszek: jedno pranie')}.`, `Przy ${pl(x.v.t)} praniach w tygodniu to ${zl(x.r.sv)} rocznie różnicy.`, 'Wpisz swoje ceny.'] },
 // N260 (#74): kino – karta Cinema City Unlimited czy bilety (ceny karty ręcznie, z datą; opis z liczb kalkulatora)
 // N326 (Search Console 15.12.2026: „unlimited cinema city cena” poz. 6,7, „ile kosztuje unlimited cinema city” poz. 6,6 – 0 kliknięć): odpowiedź = cena karty;
 // było: st „Cinema City Unlimited: czy się opłaca?”, h1 „Karta Unlimited czy zwykłe bilety – co się opłaca?”, opis od Kinowej Środy
 'kino-unlimited': { st: 'Ile kosztuje Cinema City Unlimited?', h1: 'Ile kosztuje karta Cinema City Unlimited?',
  i: x => `Karta Cinema City Unlimited kosztuje od ${zl(x.v.u1)} do ${zl(x.v.u3)} miesięcznie – zależnie od kin. Wpisz, ile razy chodzisz do kina.`,
  sd: x => { const z = x.r.z || {}, n = `${pl(x.v.n)} ${x.v.n == 1 ? 'seansie' : 'seansach'} w miesiącu`, prog = x.w('Karta opłaca się od').replace(/ w miesiącu$/, '');
   const co = /środę/.test(z.a) ? `Przy ${n} taniej wychodzą bilety w środę.` : /karta/.test(z.a) ? `Przy ${n} karta wychodzi ${zl(x.r.sv)} taniej rocznie niż bilety.` : `Przy ${n} najtaniej wychodzą zwykłe bilety.`;
   return [`${pl(x.v.u1, 2)}–${zl(x.v.u3)} miesięcznie kosztuje karta Cinema City Unlimited, zależnie od kin.`, `Opłaca się od ${prog} w miesiącu.`, co]; } },
 'swieze-czy-mrozone': { sd: x => [`Brokuł zimą: świeży ${x.w('Świeże: kilogram na talerzu')}, mrożony ${x.w('Mrożone: kilogram na talerzu')} za kilogram na talerzu – po oczyszczeniu i gotowaniu.`, 'Wpisz ceny ze swojego sklepu.'] },
 // ---------- Sezon: święta i Nowy Rok (rok w tytule – test_seo.js przypomni, gdy rok minie) ----------
 // N326 (Search Console 15.12.2026: „karp cena za kg 2026” poz. 9,9, „cena karpia za kg 2026” poz. 10,9 – 0 kliknięć); ceny karpia sprawdza automat (opis z żywych liczb);
 // było: st i H1 „Karp 2026: cały czy filet – ile za kg mięsa?”, opis z dane.js („Z kilograma karpia zostaje…”)
 karp: { st: 'Ile kosztuje karp za kg? Cena 2026', h1: 'Ile kosztuje kilogram karpia?',
  i: x => `Cały karp kosztuje ${zl(x.v.c)}/kg (Auchan, promocja), filet bez ości ${zl(x.v.f)}/kg. Wpisz swoje ceny – zobaczysz, ile płacisz za kg mięsa.`,
  sd: x => [`${zl(x.v.c)} za kg kosztuje cały karp w promocji, ${zl(x.v.f)} za kg filet bez ości (Auchan).`, `Kg mięsa z całego karpia wychodzi ${x.w('Cały karp: za kg mięsa')}.`] },
 // N326 (Search Console 15.12.2026: „o ile zdrożeje alkohol w 2027” poz. 6, 0 kliknięć); kwoty urzędowe (ustawa, Dz.U. 2026 poz. 1540) – liczone tym samym wzorem co kalkulator;
 // było: st i H1 „Akcyza 2027: o ile drożej piwo i wódka?”, opis „Akcyza na alkohol od 1 stycznia 2027 r.: …”
 'akcyza-alkohol': { st: 'O ile zdrożeje alkohol w 2027?', h1: 'O ile zdrożeje alkohol w 2027?',
  i: () => `Od 1 stycznia 2027 r. podatek w cenie wódki 0,5 l rośnie o ${zl(akc(3))}, wina 0,75 l o ${zl(akc(2))}, piwa 0,5 l o ${zl(akc(1))}. Wybierz, co kupujesz.`,
  sd: () => [`O ${zl(akc(3))} na wódce 0,5 l, ${zl(akc(2))} na winie 0,75 l i ${zl(akc(1))} na piwie 0,5 l rośnie podatek w cenie od 1 stycznia 2027 r.`, 'Cenę w sklepie ustala sklep.'] },
 // N326 (Search Console 15.12.2026: „abonament rtv 2027 ile wynosi za cały rok z góry” poz. 9,5, „kalkulator abonamentu rtv 2026” poz. 6,7 – 0 kliknięć); kwoty z rozporządzeń KRRiT;
 // było: st i H1 „Abonament RTV 2027: ile z góry za rok?”, opis „Abonament RTV 2027: 34,50 zł miesięcznie. …”
 'abonament-rtv': { st: 'Ile wynosi abonament RTV 2027 za rok?', h1: 'Ile wynosi abonament RTV 2027 za rok?',
  i: 'Abonament RTV w 2027 r. to 34,50 zł miesięcznie, a z góry za cały rok 372,60 zł (wpłata do 25 stycznia). Wybierz, za co płacisz.',
  sd: '372,60 zł za cały 2027 r. z góry zamiast 414 zł – tyle wynosi abonament RTV za telewizor (34,50 zł miesięcznie). Termin wpłaty: 25 stycznia 2027 r.' },
 wigilia: { st: 'Ile kosztuje kolacja wigilijna 2026?', h1: 'Ile kosztuje kolacja wigilijna?',   // N266: wybór osób i potraw (7 / 9 / 12); opis z żywymi liczbami (ceny dodatkowych potraw sprawdza automat)
  sd: x => { const W = window.ILE.WIGILIA, a = W.licz({ o: 4, p: 12 }), b = W.licz({ o: 10, p: 7 });
   return [`Wigilia w domu: ok. ${zl(x.r.sv)} za 7 potraw dla 4 osób, z cateringu ${k00(x.w('Catering z dostawą'))}.`, `12 potraw dla 4 osób: ok. ${zl(a.suma)}, 7 potraw dla 10 osób: ok. ${zl(b.suma)}.`, 'Wybierz liczbę osób i potraw.']; } },
 sylwester: { st: 'Sylwester 2026: klub czy bal – ile na osobę?' },
 fajerwerki: { h1: 'Ile kosztuje minuta pokazu fajerwerków?',   // N408: kwoty z kalkulatora
  sd: x => [`Bateria 100 strzałów za ${zl(x.v.c)} strzela ok. ${pl(x.v.t)} sekundy – to ${x.w('Za minutę pokazu')} za minutę pokazu, ${x.w('Za sekundę')} za sekundę.`, 'Wpisz cenę i czas swojej baterii.'] },   // N256: H1 = jedno pytanie (tytuł Google z dane.js bez zmian)
 papierosy: { h1: 'Palenie: ile kosztuje paczka dziennie?' },   // N256: jw. („paczka dziennie” zostaje w pytaniu – obrazek bez powtórki założenia, N237b)
 // N245: ferie – opis z żywych liczb przykładu (Hotel Tatra + Tatry Super Ski)
 ferie: { sd: x => [`Ferie w górach: ${pl(x.v.n)} nocy ze śniadaniem i ${pl(x.v.dn)} dni nart dla ${pl(x.v.d)} dorosłych i ${pl(x.v.dz)} dzieci to ${zl(x.r.sv)}.`, `Nocleg ${x.w('Nocleg razem')}, karnety ${x.w(/^Karnety na narty/)}.`, 'Wpisz swoje liczby.'] },
};
// kategorie (id z KATEGORIE w dane.js): tylko to, co zmieniamy pod sezon
const SEO_KAT = {
 'swieta-i-okazje': { st: 'Święta 2026: ile kosztuje Wigilia i choinka?' },
};

// 25 fraz: [fraza z Google, adres strony]. Kolejność = ważność w sezonie zimowym.
const FRAZY = [
 ['płaca minimalna 2027 na rękę', '/kalkulatory/pensja-netto/'],
 ['ile wynosi abonament RTV 2027 za rok', '/kalkulatory/abonament-rtv/'],   // N326 (było: „abonament RTV 2027”)
 ['ile kosztuje wigilia 2026', '/kalkulatory/wigilia/'],
 ['karp cena za kg 2026', '/kalkulatory/karp/'],
 ['sylwester 2026 ile kosztuje bal', '/kalkulatory/sylwester/'],
 ['ile kosztują fajerwerki', '/kalkulatory/fajerwerki/'],
 ['ile prądu zużywają lampki choinkowe', '/kalkulatory/lampki/'],
 ['choinka żywa czy sztuczna', '/kalkulatory/choinka/'],
 ['ile kosztuje paczka InPost', '/kalkulatory/paczki/'],
 ['ile prądu zużywa czajnik', '/kalkulatory/czajnik/'],
 ['ile prądu zużywa telewizor w trybie czuwania', '/kalkulatory/czuwanie/'],
 ['ile prądu zużywa lodówka', '/kalkulatory/lodowka/'],
 ['ile kosztuje jedno pranie w pralce', '/kalkulatory/pralka/'],
 ['ile prądu zużywa suszarka do ubrań', '/kalkulatory/suszarka/'],
 ['kalkulator zużycia prądu', '/kalkulatory/urzadzenie/'],
 ['G11 czy G12', '/kalkulatory/g12/'],
 ['airfryer czy piekarnik zużycie prądu', '/kalkulatory/airfryer/'],
 ['ile kosztuje ładowanie telefonu', '/kalkulatory/telefon/'],
 ['najtańsze ogrzewanie domu', '/kalkulatory/ogrzewanie/'],
 ['ile kosztuje docieplenie domu', '/kalkulatory/docieplenie/'],
 ['ile oszczędza 1 stopień mniej ogrzewanie', '/kalkulatory/stopien/'],
 ['ile kosztuje 100 km benzyną', '/kalkulatory/sto-km/'],
 ['ile kosztuje tankowanie do pełna', '/kalkulatory/tankowanie/'],
 ['czy LPG się opłaca', '/kalkulatory/lpg/'],
 ['opony całoroczne czy zimowe', '/kalkulatory/opony/'],
 ['czy Allegro Smart się opłaca', '/kalkulatory/allegro-smart/'],
 ['ile przepłacam za rachunki', '/moje-rachunki/'],   // N227
 ['ulga na dziecko 2026', '/kalkulatory/ulga-na-dziecko/'],   // N230: sezon PIT
 ['czy opłaca się wspólne rozliczenie', '/kalkulatory/wspolne-rozliczenie/'],   // N230
 ['co drożeje od stycznia 2027', '/ceny/zmiany-2027/'],   // N239, N379 (było „co zdrożeje od 1 stycznia 2027”): strona sezonowa (rok w tytule), opis z danymi – dane/zmiany_2027.json
 ['kara za brak OC 2027', '/kalkulatory/kara-oc/'],   // N245: sezon styczeń (nowe stawki od 1.01)
 ['ile kosztują ferie w górach', '/kalkulatory/ferie/'],   // N245: ferie 18.01–28.02.2027
 ['kawa z kapsułek czy mielona', '/kalkulatory/kawa/'],   // N247 (#60)
 ['kapsułki do prania czy proszek', '/kalkulatory/kapsulki-czy-proszek/'],   // N247 (#65)
 ['brokuł świeży czy mrożony', '/kalkulatory/swieze-czy-mrozone/'],   // N247 (#67)
 ['ile mniej dostanę na L4', '/kalkulatory/zwolnienie-lekarskie/'],   // N247 (#66)
 ['bilet 90-dniowy czy 30-dniowy', '/kalkulatory/bilet-okresowy/'],   // N247 (#69)
 ['ile prądu zużywa farelka', '/kalkulatory/farelka/'],   // N250: klaster „kalkulator zużycia prądu” (#57)
 ['ile prądu zużywa koc elektryczny', '/kalkulatory/koc-elektryczny/'],   // N250 (#64)
 ['przedłużenie gwarancji czy się opłaca', '/kalkulatory/gwarancja/'],   // N250: fraza z Search Console (poz. 26,5)
 ['ile kosztuje zamiennik leku', '/kalkulatory/zamiennik/'],   // N394: fraza z Search Console (poz. 3–11; było N250 „tańszy zamiennik leku”)
 ['ile wynosi zasiłek pogrzebowy', '/kalkulatory/zasilek-pogrzebowy/'],   // N255 (#70)
 ['komu należy się dodatek pielęgnacyjny', '/kalkulatory/dodatek-pielegnacyjny/'],   // N255 (#71)
 ['13 i 14 emerytura na rękę', '/kalkulatory/trzynasta-emerytura/'],   // N255 (#72): sezon marzec–kwiecień, sierpień–wrzesień
 ['ile kosztuje cinema city unlimited', '/kalkulatory/kino-unlimited/'],   // N326 (było N260: „cinema city unlimited czy się opłaca”)
 ['ile to zł 100 żappsów', '/kalkulatory/zappsy/'],   // N393
 ['ile kosztuje spotify family', '/kalkulatory/podzial-abonamentu/'],   // N326
 ['o ile zdrożeje alkohol w 2027', '/kalkulatory/akcyza-alkohol/'],   // N326
];

// N264: automat „3 tytuły do poprawy” (fabryka: silnik/seo_tytuly.py, co poniedziałek) zapisuje swoje tytuły w dane/seo_auto.json –
// wygrywają z SEO/SEO_KAT powyżej (TYLKO tytuł `st` i ewentualnie `h1`; opis-funkcja z żywymi liczbami zostaje). Po 21 dniach automat
// porównuje CTR z Google i sam wraca do starego tytułu, gdy jest gorzej. Ręcznie: popraw tytuł TU (wpis w SEO) i usuń wiersz z seo_auto.json.
const AUTO = (() => { try { return JSON.parse(require('fs').readFileSync(require('path').join(__dirname, 'dane', 'seo_auto.json'), 'utf8')); }
  catch (e) { if (e.code !== 'ENOENT' && typeof console !== 'undefined') console.log('UWAGA dane/seo_auto.json: ' + e.message); return {}; } })();
for (const [gdzie, cel] of [['kalk', SEO], ['kat', SEO_KAT]]) {
  for (const [id, s] of Object.entries((AUTO && AUTO[gdzie]) || {})) {
    if (id.startsWith('_') || !s || !s.st) continue;
    cel[id] = Object.assign({}, cel[id] || {}, { st: s.st }, s.h1 ? { h1: s.h1 } : {});
  }
}

const api = { SEO, SEO_KAT, FRAZY, zl, AUTO };
if (typeof module !== 'undefined' && module.exports) module.exports = api;
})();
