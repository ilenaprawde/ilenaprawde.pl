// Ile Naprawdę – strony działu „Informacje” i kalkulatory do wklejenia (N259). Używa zbuduj.js.
//  • /jak-liczymy/ – skąd ceny (lista źródeł automatów z dane/ceny_dzis.json – generowana, nie pisana ręcznie), jak często (pole `co`
//    z eksportu fabryki), reguły (dane/ceny_dzis.json → reguly: zgodne odczyty, próg zmiany), „Ostatnio sprawdzone ceny” (ostatni
//    potwierdzony odczyt z historii cen), „Poprawki” (dane/poprawki.json), kto stoi za stroną, kontakt (ten sam adres co w stopce).
//  • /dla-mediow/ – „Wklej kalkulator u siebie”: po co, jak wkleić, zasady, lista kalkulatorów z kodem do skopiowania.
//  • /osadz/<id>/ – lekka wersja kalkulatora do <iframe>: pola + wynik + „Sprawdź więcej na ilenaprawde.pl” (?z=osadz).
//    noindex (nie dublujemy treści), canonical do kalkulatora, bez ciasteczek; z zewnątrz TYLKO licznik Cloudflare Web Analytics
//    (ten sam co na całej stronie – wyświetlenia ramki i domena strony z Referer; N259 dopisek), żadnych innych skryptów;
//    wysokość ramki dopasowuje się sama (postMessage → skrypt w kodzie do wklejenia).
// Opis: fabryka docs/ARCHITEKTURA.md §2j, docs/OPERACJE.md → „Jak liczymy, poprawki, kalkulator do wklejenia”.
'use strict';
const DOP = require('./dopiski.js');
const ORIGIN = 'https://ilenaprawde.pl';
const KONTAKT = 'ilenaprawde@gmail.com';   // ten sam adres co w stopce, /prywatnosc/ i /regulamin/
const esc = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const dmy = iso => iso ? `${iso.slice(8, 10)}.${iso.slice(5, 7)}.${iso.slice(0, 4)}` : '';
const MIES = ['stycznia', 'lutego', 'marca', 'kwietnia', 'maja', 'czerwca', 'lipca', 'sierpnia', 'września', 'października', 'listopada', 'grudnia'];
const dluga = iso => `${+iso.slice(8, 10)} ${MIES[+iso.slice(5, 7) - 1]} ${iso.slice(0, 4)}`;
const odm = (n, a, b, c) => n === 1 ? a : (n % 10 >= 2 && n % 10 <= 4 && (n % 100 < 10 || n % 100 >= 20)) ? b : c;
// cena: prąd z 4 miejscami (0,9741 zł/kWh – tak jak na rachunku), reszta z groszami, duże kwoty z odstępem tysięcy
const cena = (x, j) => {
  const s = (x < 10 && Math.round(x * 100) !== x * 100 ? String(+x.toFixed(4)) : x.toFixed(2)).replace('.', ',');
  const [a, d] = s.split(','); return (a.length > 4 ? a.replace(/\B(?=(\d{3})+(?!\d))/g, ' ') : a) + (d ? ',' + d : '') + ' ' + (j || 'zł');
};

function wczytaj(fs) {
  let P = { poprawki: [] };
  try { P = JSON.parse(fs.readFileSync('dane/poprawki.json', 'utf8')); } catch (e) { console.log('UWAGA: brak dane/poprawki.json – /jak-liczymy/ bez rejestru poprawek'); }
  const zle = (P.poprawki || []).filter(p => !/^\d{4}-\d{2}-\d{2}$/.test(p.data || '') || !p.kalk || !p.co || !p.dlaczego);
  if (zle.length) throw new Error('dane/poprawki.json: wpis bez data/kalk/co/dlaczego: ' + JSON.stringify(zle[0]).slice(0, 120));
  // N311: wpis z datą w przyszłości (np. zmiana przepisów od 1.01.2027 przygotowana wcześniej) pokazuje się dopiero od tego dnia – strona przebudowuje się codziennie
  const dzis = new Intl.DateTimeFormat('sv-SE', { timeZone: 'Europe/Warsaw' }).format(new Date());
  return (P.poprawki || []).filter(p => p.data <= dzis).sort((a, b) => b.data.localeCompare(a.data));
}

// ---------- skąd ceny: źródła z eksportu fabryki (ceny_dzis.json), pogrupowane wg strony źródłowej ----------
function zrodla(CD) {
  const poz = (CD.pozycje || []).filter(p => p.zrodlo);
  const m = new Map();
  const ATR = 'Atrakcje dla rodzin', nAtr = new Set(poz.filter(p => p.grupa === ATR).map(p => p.zrodlo)).size;
  // N285: 48 cen paliw w województwach = jedna linijka przy autocentrum.pl; ceny biletów z ~40 oficjalnych cenników atrakcji = jedna pozycja (lista na /ceny/)
  poz.forEach(p => { const atr = p.grupa === ATR, zr = atr ? `oficjalne cenniki ${nAtr} atrakcji dla rodzin` : p.zrodlo;
    const k = zr + '|' + (p.co || ''), z = m.get(k) || { zr, co: new Set(), czest: new Set(), url: null, n: 0 };
    z.co.add(p.woj ? 'Benzyna 95, diesel i LPG w 16 województwach' : atr ? 'bilet dla dorosłego i dla rodziny 2+2 (parki wodne, termy, zoo, centra nauki – lista na stronie Ceny dziś)' : (p.krotko || p.nazwa));
    if (atr) { z.url = null; z.n++; if (p.co) z.czest.add(p.co); m.set(k, z); return; } if (p.co) z.czest.add(p.co); if (!z.url && p.url) z.url = p.url; z.n++; m.set(k, z); });   // źródło + częstotliwość (np. spotify.com: Premium co tydzień, Duo ręcznie)
  const kol = ['codziennie', 'co tydzień (poniedziałek)', 'raz w miesiącu', 'ręcznie, przy zmianie oferty', 'ręcznie'];
  return [...m.values()].sort((a, b) => kol.indexOf([...a.czest][0]) - kol.indexOf([...b.czest][0]) || b.n - a.n || a.zr.localeCompare(b.zr));
}

// N288: kolejne sklepy w koszyku (te same produkty co we Frisco.pl) – na razie tylko historia cen; jedna linijka na /jak-liczymy/
// N342: apteki internetowe (te same leki bez recepty w 2 aptekach) – osobne zdanie, też tylko historia
function sklepyHist(CD) {
  const W = (CD.sklepy_historia || []).filter(s => s.produkty > 0);
  if (!W.length) return '';
  const lst = a => a.length > 1 ? a.slice(0, -1).join(', ') + ' i ' + a[a.length - 1] : a[0];
  const odm = (n, a, b, c) => n + ' ' + (n === 1 ? a : [2, 3, 4].includes(n % 10) && ![12, 13, 14].includes(n % 100) ? b : c);
  const link = s => `<a href="${esc(s.url)}" target="_blank" rel="noopener nofollow">${esc(s.nazwa)}</a>`;
  const S = W.filter(s => s.rodzaj !== 'apteka'), A = W.filter(s => s.rodzaj === 'apteka');
  let h = '';
  if (S.length) {
    const od = S.map(s => s.od).sort()[0];
    h += `<p class="small">Od ${dmy(od)} automat zapisuje codziennie także ceny tych samych produktów ${S.length > 1 ? 'w sklepach' : 'w sklepie'} ${lst(S.map(s => `${link(s)} (${odm(s.produkty, 'produkt', 'produkty', 'produktów')})`))}. Na razie tylko do historii – porównanie sklepów pokażemy po kilku miesiącach.</p>`;
  }
  if (A.length) {
    const od = A.map(s => s.od).sort()[0], n = Math.min(...A.map(s => s.produkty));
    h += `<p class="small">Od ${dmy(od)} automat zapisuje codziennie ceny ${odm(n, 'leku', 'leków', 'leków')} bez recepty – to samo opakowanie ${A.length > 1 ? `w ${A.length} aptekach internetowych` : 'w aptece internetowej'}. Na razie tylko do historii. Podajemy tylko ceny, nie porady.</p>`;
  }
  return h;
}

// N394 (tekst zatwierdzony przez Pawła 22.12.2026 – nie zmieniać): notatka przy kalkulatorach leków, na stronie kategorii Apteka i w wersji do wklejenia
const NOTA_LEKI = 'Nie podajemy marek ze względu na przepisy o reklamie leków. O tańszy odpowiednik zapytaj farmaceutę.';
const KALK_LEKI = new Set(['zamiennik', 'lek-dawka']);
const notaLeki = ikona => `<p class="nota-l">${ikona('info-circle', 'tik')}<span>${NOTA_LEKI}</span></p>`;

function jakLiczymy({ I, CD, poprawki, baza = '' }) {
  const Z = zrodla(CD), R = CD.reguly || { zgodne_odczyty: 2, zmiana_max_proc: 30 };
  const auto = (CD.pozycje || []).filter(p => p.co && !/^ręcznie/.test(p.co));
  const spr = (CD.pozycje || []).filter(p => !p.woj && p.grupa !== 'Atrakcje dla rodzin' && p.odczyty && p.odczyty.length && p.ostatni_ok)
    .sort((a, b) => (CD.grupy || []).indexOf(a.grupa) - (CD.grupy || []).indexOf(b.grupa));
  const ost = spr.map(p => p.ostatni_ok).sort().pop() || null;
  const codz = new Set(auto.filter(p => p.co === 'codziennie').map(p => p.grupa));
  const kalk = id => I.KALK.find(c => c.id === id);
  const tytul = 'Jak liczymy i skąd bierzemy ceny?';
  // opis ≤ 155 znaków (N226) – lista grup „codziennie” rośnie z automatem (N270: jedzenie, dom), więc skracamy stopniowo
  const lst = a => a.length > 1 ? a.slice(0, -1).join(', ') + ' i ' + a[a.length - 1] : (a[0] || 'część');
  const nZr = new Set(Z.filter(z => [...z.czest].some(c => !/^ręcznie/.test(c))).map(z => z.zr)).size, gr = [...codz].map(g => g.toLowerCase());
  const opisy = [lst(gr), lst(gr.map(g => g.split(' ')[0])), 'część'].map(g => `${auto.length} cen z ${nZr} sklepów i serwisów sprawdza automat: ${g} codziennie, reszta co tydzień. Zmiana dopiero po ${R.zgodne_odczyty} zgodnych odczytach.`);
  const opis = opisy.find(o => o.length <= 155) || opisy[opisy.length - 1];
  // na telefonie lista zamiast tabeli: grupa = jak często, w niej „źródło – co sprawdzamy”
  const grupy = [...new Set(Z.map(z => [...z.czest][0] || 'ręcznie'))];
  const pozZr = z => `<li><b>${z.url ? `<a href="${esc(z.url)}" target="_blank" rel="noopener nofollow">${esc(z.zr)}</a>` : esc(z.zr)}</b> – ${esc([...z.co].join(', '))}</li>`;
  const popr = poprawki.map(p => { const c = p.kalk === '*' ? null : kalk(p.kalk);
    return `<li><time datetime="${p.data}">${dmy(p.data)}</time> · <b>${c ? `<a href="${baza}/kalkulatory/${c.id}/">${esc(c.krot)}</a>` : p.kalk === '*' ? 'Wszystkie kalkulatory' : esc(p.kalk)}</b><br>${esc(p.co)} <span class="jl-dl">Dlaczego: ${esc(p.dlaczego)}</span></li>`; }).join('\n');
  const html = `<h1>${tytul}</h1>
<p class="lead">Każdy kalkulator liczy prostym wzorem na prawdziwych cenach z nazwanych sklepów i serwisów. Większość cen sprawdza automat, a każdą liczbę możesz zmienić na swoją.</p>
${zasady5(baza)}
${skadLiczby(baza, R)}
<h2>Skąd ceny i jak często je sprawdzamy</h2>
${grupy.map(g => `<h3 class="jl-cz">${esc(g[0].toUpperCase() + g.slice(1))}</h3>
<ul class="jl-zr">
${Z.filter(z => ([...z.czest][0] || 'ręcznie') === g).map(pozZr).join('\n')}
</ul>`).join('\n')}
<p class="small">Lista powstaje sama z ustawień automatów (${auto.length} cen sprawdzanych automatem). Ceny paliw to średnia w Polsce, prąd – taryfa z opłatą za dystrybucję.</p>
<p>Ceny sklepów i paliw pokazujemy tylko z nazwą źródła i nie dajemy ich do pobrania. Do pobrania są tylko nasze wyliczenia – <a href="${baza}/indeks/">Indeks</a>.</p>
${sklepyHist(CD)}
<h2 id="sprawdzone">Ostatnio sprawdzone ceny</h2>
${ost ? `<p>Najnowszy odczyt: ${dluga(ost)}. Zmiany cen tydzień do tygodnia – <a href="${baza}/ceny/">Ceny dziś</a>.</p>` : ''}
<div class="jl-tab"><table class="jl-ceny"><thead><tr><th scope="col">Co</th><th scope="col">Cena</th></tr></thead><tbody>
${spr.map(p => `<tr><th scope="row">${esc(p.nazwa)}<small>sprawdzone <time datetime="${p.ostatni_ok}">${dmy(p.ostatni_ok)}</time></small></th><td>${esc(cena(p.odczyty[p.odczyty.length - 1][1], p.j))}</td></tr>`).join('\n')}
</tbody></table></div>
<h2 id="poprawki">Poprawki</h2>
<p>Tu zapisujemy każdą zmianę w liczbach i wzorach kalkulatorów. Zmiany samych cen przez automat widać na stronie <a href="${baza}/ceny/">Ceny dziś</a>.</p>
${popr ? `<ul class="jl-popr">\n${popr}\n</ul>` : '<p>Na razie bez poprawek.</p>'}
<p>Znalazłeś błąd w liczbach? Kliknij „Zgłoś błąd w liczbach” pod wynikiem kalkulatora albo napisz: <a href="mailto:${KONTAKT}">${KONTAKT}</a> – poprawimy i dopiszemy tutaj.</p>
<h2 id="licencja">Czy mogę użyć tych danych?</h2>
<p><b>Nasze wyliczenia – CC BY 4.0. Ceny źródłowe należą do sklepów i serwisów, podajemy je z nazwą źródła.</b></p>
<p>Na licencji CC BY 4.0 (z podaniem źródła: ilenaprawde.pl) udostępniamy zmiany cen w zł i %, zmiany grup w %, wartości indeksu i metodę – pliki do pobrania są w <a href="${baza}/indeks/">Indeksie</a>. Pojedynczych cen produktów ze sklepów i cen paliw z serwisów nie ma w plikach do pobrania – na stronie pokazujemy je z nazwą źródła.</p>
<h2>Kto to robi</h2>
<p>Ile Naprawdę to niezależny projekt, bez reklamodawców i sponsorów. Filmy i strona powstają z pomocą AI, a każde obliczenie sprawdzamy wzorem i testem przed publikacją. To nie jest porada finansowa.</p>
<p>Kontakt: <a href="mailto:${KONTAKT}">${KONTAKT}</a>. Masz bloga albo portal? <a href="${baza}/dla-mediow/">Wklej nasz kalkulator u siebie →</a></p>`;
  const org = { '@type': 'Organization', '@id': ORIGIN + '/#org', name: 'Ile Naprawdę', url: ORIGIN + '/', logo: ORIGIN + '/img/app/ikona-512.png', email: KONTAKT,
    description: 'Niezależny projekt: kalkulatory codziennych kosztów i krótkie filmy z rachunkiem. Bez reklamodawców i prowizji.',
    sameAs: ['https://www.youtube.com/@ilenaprawde', 'https://www.tiktok.com/@ilenaprawde', 'https://www.facebook.com/ilenaprawde', 'https://t.me/ilenaprawde'] };
  const ld = { '@context': 'https://schema.org', '@graph': [org,
    { '@type': 'AboutPage', '@id': ORIGIN + '/jak-liczymy/', url: ORIGIN + '/jak-liczymy/', name: tytul, description: opis, inLanguage: 'pl-PL', about: { '@id': ORIGIN + '/#org' }, publisher: { '@id': ORIGIN + '/#org' }, ...(ost ? { dateModified: ost } : {}) },
    { '@type': 'BreadcrumbList', itemListElement: [{ '@type': 'ListItem', position: 1, name: 'Start', item: ORIGIN + '/' }, { '@type': 'ListItem', position: 2, name: 'Jak liczymy', item: ORIGIN + '/jak-liczymy/' }] }] };
  // N412: te same dane do nowego układu z kafelkami (strony_porzadek.js)
  const cz = { R, nAuto: auto.length, ost: ost && dluga(ost), sklepy: sklepyHist(CD), zasady: zasady5(baza), skad: skadLiczby(baza, R), popr: popr ? popr.split('\n') : [],
    zrodla: grupy.map(g => { const l = Z.filter(z => ([...z.czest][0] || 'ręcznie') === g).map(pozZr); return { g: g[0].toUpperCase() + g.slice(1), l }; }),
    ceny: spr.map(p => ({ p, nazwa: p.nazwa, data: p.ostatni_ok, dataT: dmy(p.ostatni_ok), cena: cena(p.odczyty[p.odczyty.length - 1][1], p.j) })) };
  return { tytul, opis, html, ld, lastmod: ost, cz };
}

// ---------- N359 (decyzja Pawła 18.12.2026): /o-nas/ – „Co znajdziesz na Ile Naprawdę?” – 6. pozycja menu ----------
// Dla nowej osoby: co jest na stronie, bez klikania w każdą podstronę. N361: wiersz = ikona + nazwa (link) | 1–2 krótkie zdania (lista definicji, bez kafelków).
// Liczby ZAWSZE z danych (KALK, KATEGORIE, RACHUNKI, ranking, ODCINKI, DZIALY z /ceny/, województwa z /weekend/), nigdy wpisane ręcznie.
// „Jak działamy” – zdania zgodne z kodem: bez prowizji i linków partnerskich (N252b), automat cen i zgodne odczyty z dane/ceny_dzis.json → reguly (N117, jak skadLiczby),
// kalkulator liczy w przeglądarce, bez ciasteczek, licznik tylko zdarzeń (N332), poprawki jawne (N259), „Zgłoś błąd” / „Zaproponuj” (N337). Bez nazwiska.
function oNas({ I, ikona, baza = '', okol = false, rankingN = 0, odcinkiN = 0, dzialyCen = [], wojN = 16, CD, lastmod = null, LD_ORG }) {
  const L = I.KALK.filter(c => !c.bezListy), n = L.length, K = I.KATEGORIE, nK = K.length;
  const R = (CD && CD.reguly) || { zgodne_odczyty: 2, zmiana_max_proc: 30 };
  const dwa = R.zgodne_odczyty === 2 ? 'dwa odczyty' : `${R.zgodne_odczyty} odczyty`;
  const h1 = 'Co znajdziesz na Ile Naprawdę?', tytul = 'O nas: co znajdziesz na tej stronie?';   // tytuł w Google bez podwójnej nazwy („… | Ile Naprawdę”)
  const opis = `${n} ${odm(n, 'darmowy kalkulator', 'darmowe kalkulatory', 'darmowych kalkulatorów')} codziennych kosztów, ceny sprawdzane przez automat, okazje i filmy. Zanim wydasz, sprawdź. Bez prowizji i ciasteczek.`;
  const nR = I.RACHUNKI.length;
  // N361 (Paweł 18.12.2026: „Z lewej moje rachunki, z prawej opis … bardziej czytelnie”): lista definicji – wiersz = nazwa działu (link, ikona) | 1–2 krótkie zdania.
  // Kolejność jak menu (MENU_POZ), potem reszta. Opisy krótkie: na 375 px kolumna opisu ma ok. 200 px (≤ 6 linii przy 16 px – kontrola w raporcie N361).
  const w = (ik, nazwa, url, tresc) => `<div class="on-w"><dt><a href="${baza}${url}"><span class="on-ik" aria-hidden="true">${ikona(ik)}</span><span>${esc(nazwa)}</span></a></dt><dd>${tresc}</dd></div>`;
  const html = `<h1>${h1}</h1>
<p class="lead">Ile Naprawdę to darmowa strona, na której sprawdzisz, ile naprawdę kosztują codzienne rzeczy: prąd, paliwo, zakupy, abonamenty. <b>Zanim wydasz, sprawdź.</b></p>
<dl class="on-tab">
${[
  w('calculator', 'Kalkulatory', '/kalkulatory/', `${n} ${odm(n, 'kalkulator', 'kalkulatory', 'kalkulatorów')} w ${nK} ${odm(nK, 'kategorii', 'kategoriach', 'kategoriach')}. Wpisz swoje liczby – wynik dostaniesz jednym zdaniem z kwotą.`),
  w('wallet', 'Moje rachunki', '/moje-rachunki/', `Wybierz z ${nR} ${odm(nR, 'rachunku', 'rachunków', 'rachunków')}, wpisz kwoty i zobacz, ile oszczędzisz w roku.`),
  w('pig-money', 'Oszczędności', '/oszczednosci/', `${rankingN} ${odm(rankingN, 'porada', 'porady', 'porad')} z kwotą na rok. Zaznacz, co Cię dotyczy, i zrób swoją listę.`),
  w('sparkles', 'Okazje', '/okazje/', 'Sprawdzone promocje – z ceną po promocji i przypomnieniem w kalendarzu.'),
  ...(okol ? [w('map-pin', 'W okolicy', '/weekend/', `Darmowe i tanie wyjścia w ${wojN} ${odm(wojN, 'województwie', 'województwach', 'województwach')} – wybierz dzień. Nowe codziennie.`)] : [   // N399
  w('calendar', 'Na weekend', '/weekend/', `Darmowe i tanie wyjścia w ${wojN} ${odm(wojN, 'województwie', 'województwach', 'województwach')}. Nowe w każdy czwartek.`),
  w('calendar', 'W tygodniu', '/w-tygodniu/', 'Taniej od poniedziałku do piątku: kręgle, gokarty, kino, wydarzenia. Nowe codziennie.')]),   // N375
  w('trending-down', 'Ceny dziś', '/ceny/', 'Co potaniało, a co podrożało. Przy każdej cenie widać, kiedy ją sprawdzono.'),
  w('receipt', 'Tygodnik', '/tydzien/', 'W każdą niedzielę: co zmieniło się w cenach przez ostatni tydzień.'),
  w('chart-bar', 'Indeks cen', '/indeks/', 'Raz w miesiącu: jak zmieniły się ceny przez cały miesiąc. Z plikami do pobrania.'),
  w('movie', 'Odcinki', '/odcinki/', `${odcinkiN} ${odm(odcinkiN, 'krótki film', 'krótkie filmy', 'krótkich filmów')} z rachunkiem. Do każdego jest kalkulator na Twoje liczby.`),
  w('checklist', 'Jak liczymy', '/jak-liczymy/', 'Skąd bierzemy ceny, jak działa automat i co poprawiliśmy.'),
  w('share', 'Dla mediów', '/dla-mediow/', 'Piszesz o cenach? Wklej nasz kalkulator u siebie za darmo albo zacytuj nasze liczby.'),
].join('\n')}
</dl>
<h2 id="jak">Jak działamy</h2>
<ul class="jl-lista">
<li><b>Nie dostajemy prowizji.</b> Nie mamy linków partnerskich. Okazje wybieramy sami.</li>
<li><b>Ceny sprawdza automat u źródła</b> – na stronach sklepów, firm i urzędów. Nową cenę wpisuje dopiero, gdy ${dwa} dadzą ten sam wynik.</li>
<li><b>Nie zbieramy tego, co wpisujesz.</b> Kalkulator liczy w Twojej przeglądarce. Strona nie używa ciasteczek.</li>
<li><b>Błędy poprawiamy jawnie</b> – z datą i powodem.</li>
</ul>
<h2 id="kontakt">Kontakt</h2>
<p>Błąd w liczbach? Kliknij „Zgłoś błąd w liczbach” pod wynikiem kalkulatora. Masz pomysł? <a href="${baza}/kalkulatory/#hpom">Zaproponuj, co mamy sprawdzić</a>. Napisz: <a href="mailto:${KONTAKT}">${KONTAKT}</a>.</p>
<p class="small">Ile Naprawdę to niezależny projekt. Treści przygotowujemy z udziałem AI i sprawdzamy obliczenia. To nie jest porada finansowa.</p>`;
  const url = ORIGIN + '/o-nas/';
  const ld = { '@context': 'https://schema.org', '@graph': [LD_ORG,
    { '@type': 'AboutPage', '@id': url, url, name: tytul, description: opis, inLanguage: 'pl-PL', isPartOf: { '@id': ORIGIN + '/#strona' }, about: { '@id': ORIGIN + '/#org' }, publisher: { '@id': ORIGIN + '/#org' }, ...(lastmod ? { dateModified: lastmod } : {}) },
    { '@type': 'BreadcrumbList', itemListElement: [{ '@type': 'ListItem', position: 1, name: 'Start', item: ORIGIN + '/' }, { '@type': 'ListItem', position: 2, name: 'O nas', item: url }] }].filter(Boolean) };
  return { tytul, opis, html, ld, lastmod };
}

// ---------- N337: „5 zasad Ile Naprawdę” – na górze /jak-liczymy/ i /dla-mediow/ (decyzja Pawła 16.12.2026); zdania zgodne z kodem:
// 1) źródło i data – linijka pod wynikiem (linijkaZrodla) i „Skąd liczby w polach”; 2) „Pokaż wyliczenie” (paragon, wzór, źródła);
// 3) „Kiedy wynik będzie inny”, „Co jest w cenie?”, na /okazje/ cena po promocji; 4) bez linków partnerskich (N252b, walidator okazji);
// 5) rejestr dane/poprawki.json → #poprawki + „Zgłoś błąd w liczbach” pod wynikiem (N337). Nie dokładamy tego pod wynik.
function zasady5(baza = '') {
  return `<section class="zasady5" id="zasady" aria-labelledby="hzas">
<h2 id="hzas">5 zasad Ile Naprawdę</h2>
<ol class="jl-lista z5">
<li><b>Każda cena ma źródło i datę.</b> Widać je pod wynikiem każdego kalkulatora.</li>
<li><b>Pokazujemy, jak powstał wynik.</b> Wzór i cały rachunek są w „Pokaż wyliczenie”.</li>
<li><b>Uwzględniamy dodatkowe koszty i warunki.</b> Na przykład cenę po promocji i to, czego kwota nie obejmuje.</li>
<li><b>Nie dostajemy prowizji za polecane oferty.</b> Nie mamy linków partnerskich.</li>
<li><b>Błędy poprawiamy jawnie.</b> Każda poprawka ma datę i powód – <a href="${baza}/jak-liczymy/#poprawki">zobacz poprawki</a>.</li>
</ol>
</section>`;
}

// ---------- N269: „Skąd mamy liczby?” – sekcja na /jak-liczymy/ i /dla-mediow/ (tekst zatwierdzony przez Pawła, zdania sprawdzone z kodem automatów) ----------
// Zmiany względem tekstu z zlecenia (raport fabryka/raporty/N269.md): porównywarki cen jako źródło (paliwa – autocentrum.pl, prąd – selectra.pl),
// „w kalkulatorach” (okazje i porównywarka abonamentów mają inne reguły), „raz w miesiącu” (robocizna), „część cen” ręcznie,
// film z cenami z dnia nagrania, „co obejmuje kwota” tylko przy kwotach z koszyka.
function skadLiczby(baza = '', R) {
  R = R || { zgodne_odczyty: 2, zmiana_max_proc: 30 };
  const dwa = R.zgodne_odczyty === 2 ? 'dwa odczyty' : `${R.zgodne_odczyty} odczyty`;
  return `<section class="skad" id="skad" aria-labelledby="hskad">
<h2 id="hskad">Skąd mamy liczby?</h2>
<p>Każda kwota na ilenaprawde.pl ma źródło i datę. Ceny bierzemy ze stron sklepów, firm i urzędów oraz z porównywarek cen, a nie z ogłoszeń czy forów.</p>
<ul class="jl-lista">
<li><b>Większość cen sprawdza automat</b> – codziennie, co tydzień albo raz w miesiącu. Nową cenę w kalkulatorze wpisuje dopiero wtedy, gdy ${dwa} dadzą ten sam wynik. Jeśli cena zmieni się o ponad ${R.zmiana_max_proc}%, automat sprawdza ją jeszcze raz następnego dnia i wpisuje dopiero wtedy, gdy w oba dni jest taka sama. Pozostałe ceny sprawdzamy ręcznie – pod wynikiem każdego kalkulatora jest napisane, jak.</li>
<li><b>Liczymy jednym wzorem.</b> Kalkulator, film i obrazek do udostępnienia liczą tak samo, więc przy tych samych liczbach kwota wszędzie się zgadza. Film pokazuje ceny z dnia nagrania.</li>
<li><b>Pokazujemy założenia.</b> Pod każdym wynikiem jest napisane, na jakim przykładzie liczymy, a przy zakupach z listy – co obejmuje kwota, a czego nie.</li>
<li><b>Poprawki są jawne.</b> Każdą zmianę wzoru albo stałej liczby zapisujemy na stronie „Jak liczymy” z datą i powodem – <a href="${baza}/jak-liczymy/#poprawki">poprawki</a>.</li>
<li><b>Nie bierzemy prowizji.</b> Nie mamy linków partnerskich i nikt nam nie płaci za pokazanie oferty.</li>
</ul>
<p>Masz uwagę do liczby? Napisz: <a href="mailto:${KONTAKT}">${KONTAKT}</a></p>
</section>`;
}

// ---------- N269: linijka pod wynikiem kalkulatora: „Ceny sprawdza automat u źródła · stan na … · Jak liczymy →” ----------
// Rodzaj z danych (nie ręcznie): automat = kalkulator w `kalk_auto` eksportu fabryki (dane/ceny_dzis.json; ceny_strona.json) albo
// korzysta ze wspólnej ceny prądu / paliwa / cen Wigilii (@PRAD, @PALIWO, @WIGC); urzędowe = kategorie „Pensja i podatki” i
// „Świadczenia i emerytury” + URZEDOWE; CZESC = tylko część cen z automatu (reszta to ręczny odczyt z datą).
// Data = „Ceny w polach domyślnych (stan na …)” (N289: w kalkulatorach urzędowych „Kwoty w polach domyślnych …”) z opisu źródeł (ta sama co w linijce „Przykład…”; aktualizuje ją automat cen),
// dla wspólnej ceny prądu/paliwa – data z kalkulatora g12/tankowanie, inaczej pierwsza data w opisie źródeł.
const URZ_KAT = new Set(['pensja-i-podatki', 'swiadczenia-i-emerytury']);
const URZEDOWE = new Set(['akcyza-alkohol', 'abonament-rtv', 'papierosy', 'oplata-mocowa', 'kara-oc', 'bnpl']);
const CZESC = new Set(['ogrzewanie', 'pizza', 'wigilia', 'podroz', 'auto-czy-bilet', 'promocja-start']);   // promocja-start: oferty z OFERTY_START sprawdza automat okazji (fabryka okazje.json), jedną ręcznie; ogrzewanie (N347): gaz i prąd automat, ekogroszek/pellet/drewno ręcznie
const RE_STAN = /(?:Ceny|Kwoty) w polach domyślnych \(stan na (\d{2}\.\d{2}\.\d{4})\)/;
const RE_D1 = /(?:odczyt\w*(?:\s+[a-ząćęłńóśźż]+){0,2}|sprawdzon\w*|ceny z|z|stan na)\s+(\d{1,2})\.(\d{1,2})\.(20\d\d)\b/i;   // data odczytu („odczyt 29.11.2026”, „z 15.11.2026”) – nie daty przepisów („od 1.01.2023”)
const MIES_M = ['styczeń', 'luty', 'marzec', 'kwiecień', 'maj', 'czerwiec', 'lipiec', 'sierpień', 'wrzesień', 'październik', 'listopad', 'grudzień'];
const RE_M = /\b(stycz|lut|mar|kwie|maj|czerw|lip|sierp|wrze|październik|listopad|grud)[a-ząćęłńóśźż]*\s+(20\d\d)\b/i;
const MIES_P = ['stycz', 'lut', 'mar', 'kwie', 'maj', 'czerw', 'lip', 'sierp', 'wrze', 'październik', 'listopad', 'grud'];
const stanNa = c => (RE_STAN.exec(c.s || '') || [])[1] || null;
function zrodloKalk(c, { I, CD, sprawdzone = {} }) {
  const lista = CD && Array.isArray(CD.kalk_auto) ? CD.kalk_auto
    : [...new Set([...(CD && CD.pozycje || []).flatMap(p => [p.kalk, p.wspolne]), ...Object.keys(sprawdzone)].filter(Boolean))];   // stary eksport bez kalk_auto
  const A = new Set(lista), kat = (I.KATEGORIE[c.cat] || {}).id;
  const jak = P => x => x === P || (P && x.id === P.id && x.l === P.l && x.u === P.u);   // także kopia stałej (Object.assign({}, PRAD))
  const prad = c.in.some(jak(I.PRAD)), paliwo = c.in.some(jak(I.PALIWO)), gaz = !!I.OGRZ_POLA && c.in.some(x => ['g', 'gs'].some(k => jak(I.OGRZ_POLA[k])(x)));   // N347: gaz w ogrzewaniu (@OGRZ_POLA)
  const auto = A.has(c.id) || (gaz && A.has('@OGRZ_POLA')) || (prad && A.has('@PRAD')) || (paliwo && A.has('@PALIWO')) || (c.id === 'wigilia' && A.has('@WIGC')) || c.id === 'promocja-start';
  const urz = URZ_KAT.has(kat) || URZEDOWE.has(c.id);
  const zKalk = id => { const k = I.KALK.find(x => x.id === id); return k ? stanNa(k) : null; };
  let data = stanNa(c) || (auto && prad ? zKalk('g12') : null) || (auto && paliwo ? zKalk('tankowanie') : null);
  if (!data) { const m = RE_D1.exec(c.s || ''); if (m) data = `${m[1].padStart(2, '0')}.${m[2].padStart(2, '0')}.${m[3]}`; }
  if (!data) { const m = RE_M.exec(c.s || ''); if (m) data = `${MIES_M[MIES_P.indexOf(m[1].toLowerCase())]} ${m[2]}`; }   // „ceny z listopada 2026” → „listopad 2026”
  const rodz = urz ? 'urz' : auto ? (CZESC.has(c.id) ? 'czesc' : 'auto') : 'reczne';
  const tekst = { urz: 'Kwoty z oficjalnych źródeł', auto: 'Ceny sprawdza automat u źródła', czesc: 'Część cen sprawdza automat u źródła', reczne: 'Ceny ze źródła, sprawdzone ręcznie' }[rodz];
  return { rodz, tekst, data };
}
const linijkaZrodla = (c, ctx, baza = '') => { const z = zrodloKalk(c, ctx);
  return `<p class="zrl" id="zrl">${z.tekst}${z.data ? ` · stan na ${z.data}` : ''} · <a href="${baza}/jak-liczymy/">Jak liczymy →</a></p>`; };

// ---------- N333: kontekst przy liczbach – jaki rodzaj ma każda liczba w polach i kiedy wynik będzie inny (w zwiniętym „Pokaż wyliczenie”) ----------
// Rodzaj z danych, nie ręcznie: cena sprawdzana automatem = pozycja z eksportu fabryki (dane/ceny_dzis.json: kalk + pole; wspólna cena
// prądu/paliwa @PRAD/@PALIWO); „średnia” = źródło podaje średnią (nazwa pozycji); pozostałe kwoty w zł – cena sprawdzona ręcznie (data
// w linijce pod wynikiem) albo w kalkulatorach urzędowych kwota przykładowa; reszta pól = założenie przykładu. Kolejność „najbardziej
// zmienia wynik” liczy ten sam wzór (ILE.licz): każde pole +20% → największa zmiana wyniku. Pole kalkulatora `inny` (dane.js) = własne zdanie.
const krotkaEtykieta = l => { const t = String(l).split(/ – |\s\(/)[0].trim(); return t.length >= 3 ? t : String(l); };
const malaLitera = t => t.length > 1 && !/^\S*\./.test(t) && /\p{Lu}/u.test(t[0]) && /\p{Ll}/u.test(t[1]) ? t[0].toLowerCase() + t.slice(1) : t;   // „Pyszne.pl” i „LPG” bez zmian
// ---------- N404: „i” przy cenie podstawionej automatycznie (pola.js) ----------
// Tylko pola, których wartość domyślną utrzymuje automat (`pola_auto` z eksportu fabryki); data = ostatni POTWIERDZONY odczyt tej ceny.
// Odczytana cena ≠ wartość w polu (np. taryfa od 1.01, ręczna zmiana) → bez „i”, bo data byłaby nieprawdziwa. Kwoty urzędowe i ceny ręczne „i” nie mają.
const CO_TO = { '@PRAD': 'Cena z taryfy Tauron G11', '@OGRZ_POLA': 'Cena gazu z taryfy dla okolic Warszawy', g12: 'Cena z taryfy Tauron', 'docieplenie:rb': 'Średnia z portali budowlanych' };
const CZESTO = c => /codziennie/.test(c) ? 'Sprawdzamy codziennie.' : /tydzie/.test(c) ? 'Sprawdzamy co tydzień.' : /miesi/.test(c) ? 'Sprawdzamy raz w miesiącu.' : '';
function polaI(c, { I, CD }) {
  const P = (CD && CD.pola_auto) || [], out = {}, wsp = k => k === '@OGRZ_POLA' ? I.OGRZ_POLA : { [(I[k.slice(1)] || {}).id]: I[k.slice(1)] };
  const jak = (x, w) => w && (x === w || (x.id === w.id && x.l === w.l && x.u === w.u));
  c.in.forEach(x => {
    const p = P.find(q => q.kalk === c.id && q.pole === x.id) || P.find(q => q.kalk[0] === '@' && q.kalk !== '@WIGC' && jak(x, wsp(q.kalk)[q.pole]) ) || (jak(x, I.OGRZ_POLA && I.OGRZ_POLA.pr) && P.find(q => q.kalk === '@PRAD'));
    if (!p || !CZESTO(p.co) || !/^\d{4}-\d\d-\d\d$/.test(p.data || '')) return;
    if (Math.abs(I.num(x.v) - p.cena) > 1e-9) return;
    const d = p.data.split('-').reverse().join('.'), apt = p.zrodlo === 'apteki internetowe', srednia = p.zrodlo === 'autocentrum.pl';
    const co = CO_TO[c.id + ':' + x.id] || CO_TO[p.kalk] || (srednia ? 'Średnia cena w Polsce' : apt ? 'Cena z aptek internetowych' : 'Cena');
    out[x.id] = { v: x.v, t: `${co} z ${d}${p.zrodlo && !apt ? ` (${p.zrodlo.replace(/^frisco/, 'Frisco').replace(/^rossmann/, 'Rossmann')})` : ''}. ${CZESTO(p.co)} Możesz wpisać swoją.` };
  });
  return out;
}

// N408: id kalkulatora → data „stan na …” = najstarszy z ostatnich udanych odczytów JEGO cen z automatu (pola_auto). Gdy w polu stoi inna cena niż odczytana
// (np. taryfa od 1.01) – bez podstawiania, bo data byłaby nieprawdziwa.
function stanyAuto(I, CD) {
  const out = {}, zle = new Set();
  ((CD && CD.pola_auto) || []).forEach(p => {
    const c = I.KALK.find(k => k.id === p.kalk), x = c && c.in.find(y => y.id === p.pole); if (!c || !x || !/^\d{4}-\d\d-\d\d$/.test(p.data || '')) return;
    if (Math.abs(I.num(x.v) - p.cena) > 1e-9) return void zle.add(c.id);
    if (!out[c.id] || p.data < out[c.id]) out[c.id] = p.data;
  });
  zle.forEach(k => delete out[k]);
  Object.keys(out).forEach(k => { out[k] = out[k].split('-').reverse().join('.'); });
  return out;
}

// N408: pola w zł, które są założeniem przykładu (nie ceną ze źródła)
const POLA_ZALOZENIE = { lpg: ['c'], dostawa: ['k'], zappsy: ['w'], gwarancja: ['c', 'n'], stopien: ['k'], pokoj: ['k'], wyjazd: ['k'], pizza: ['de'], suszarka: ['q'], 'cena-jednostkowa': ['c'], 'promocja-start': [] };
function kontekstLiczb(c, { I, CD }) {
  const PI = polaI(c, { I, CD });
  const z = zrodloKalk(c, { I, CD }), v0 = I.licz(c).v;
  const jak = P => x => x === P || (P && x.id === P.id && x.l === P.l && x.u === P.u);
  const poz = (CD && CD.pozycje) || [], gazA = !!(CD && Array.isArray(CD.kalk_auto) && CD.kalk_auto.includes('@OGRZ_POLA'));
  const auto = x => poz.find(p => p.pole === x.id && (p.kalk === c.id || ((p.kalk === '@PRAD' || p.wspolne === '@PRAD') && jak(I.PRAD)(x)) || ((p.kalk === '@PALIWO' || p.wspolne === '@PALIWO') && jak(I.PALIWO)(x)))) || (gazA && I.OGRZ_POLA && ['g', 'gs'].some(k => jak(I.OGRZ_POLA[k])(x)) ? { nazwa: 'gaz', zrodlo: 'myorlen.pl' } : null)
    || (KALK_LEKI.has(c.id) && /zł/.test(x.u || '') && CD && (CD.kalk_auto || []).includes(c.id) ? { nazwa: 'lek', zrodlo: 'apteki internetowe' } : null);   // N395: pary leków nie są na /ceny/ – źródło bez nazwy apteki
    // N347: gaz w ogrzewaniu – pozycje @OGRZ_POLA (suma składowych myORLEN + PSG)
  const pola = c.in.filter(x => !x.chk && !x.txt && !x.opt && x.v !== '' && x.v != null && I.widoczne(x, v0) && isFinite(I.num(x.v)) && I.num(x.v) !== 0);   // pole z zerem (np. „Inny serwis”) = nieużyte w przykładzie
  const wiersze = pola.map(x => {
    const p = auto(x), zl = /zł/.test(x.u || '');
    const zal = (POLA_ZALOZENIE[c.id] || []).includes(x.id), pi = PI[x.id];   // N408: pole z „i” = z automatu, to samo źródło co w „i”
    const rodz = zal ? 'założenie przykładu – wpisz swoje' : !p && pi ? `cena sprawdzana automatem u źródła (${(/\(([^()]+)\)/.exec(pi.t) || [])[1] || 'apteki internetowe'})` : p ? (/średni/i.test(p.nazwa || '') ? `średnia podawana przez ${p.zrodlo || 'źródło'}, sprawdzana automatem` : `cena sprawdzana automatem u źródła (${p.zrodlo || 'źródło'})`)
      : zl ? (z.rodz === 'urz' ? 'kwota przykładowa – wpisz swoją' : 'cena ze źródła, sprawdzona ręcznie') : 'założenie przykładu – wpisz swoje';
    return `<li><b>${esc(krotkaEtykieta(x.l))}</b>: ${esc(rodz)}</li>`;
  });
  // co najbardziej zmienia wynik: każde pole (bez cen z automatu) +20%, ten sam wzór
  let wplyw = [];
  try {
    const sv0 = Math.abs(+I.licz(c).r.sv);
    if (isFinite(sv0) && sv0 > 0) wplyw = pola.filter(x => !auto(x) && !PI[x.id]).map(x => { let d = 0;
      try { const zm = {}; zm[x.id] = String(Math.round(I.num(x.v) * 1.2 * 1e4) / 1e4).replace('.', ','); d = Math.abs(Math.abs(+I.licz(c, zm).r.sv) - sv0) / sv0; } catch (e) { d = 0; }
      return [x, isFinite(d) ? d : 0]; }).filter(a => a[1] > 0.001).sort((a, b) => b[1] - a[1]).slice(0, 2).map(a => malaLitera(krotkaEtykieta(a[0].l).replace(/[?:]+$/, '')));
  } catch (e) { wplyw = []; }
  const maAuto = pola.some(x => auto(x) || PI[x.id]);
  const inny = c.inny || [
    wplyw.length ? `Wynik będzie inny, gdy Twoje liczby różnią się od przykładu – najbardziej zmienia go: ${wplyw.join(' i ')}.` : 'Wynik będzie inny, gdy Twoje liczby różnią się od przykładu.',
    maAuto ? 'Ceny w polach zmieniają się same, gdy automat znajdzie nową cenę u źródła.' : ''].filter(Boolean).join(' ');
  const dop = DOP.dopiski(I, c);   // N396: „o co zapytałby znawca” – ukryte stałe i pominięte koszty jednym zdaniem z kwotą
  return { lista: wiersze.length ? `<ul class="mono-s rodz">${wiersze.join('')}</ul>` : '', inny: [inny, ...dop.filter(z => !z.gdy || I.widoczne(z, v0)).map(z => z.t || z)].join(' '), zdania: [inny, ...dop] };
}

// ---------- kod do wklejenia (ten sam na stronie kalkulatora i na /dla-mediow/) ----------
const WYS_WYC = 420;   // N268c: wysokość wycinka-przykładu na /dla-mediow/ (kwota wyniku = ostatnia widoczna linia, 375 i 1280 px); N279: +60 px na pasek z logo (było 360)
const WYS = 640;   // wysokość startowa ramki – skrypt z kodu dopasowuje ją do treści
const kod = c => `<iframe src="${ORIGIN}/osadz/${c.id}/" title="${esc(c.h1 || c.st || c.t)} – kalkulator ilenaprawde.pl" data-ile="${c.id}" style="width:100%;max-width:640px;height:${WYS}px;border:0" loading="lazy"></iframe>
<p style="font-size:14px">Kalkulator: <a href="${ORIGIN}/kalkulatory/${c.id}/?z=osadz">${esc(c.h1 || c.st || c.t)} – ilenaprawde.pl</a></p>
<script>addEventListener("message",function(e){var d=e.data;if(e.origin!=="${ORIGIN}"||!d||d.ilenaprawde!=="wysokosc"||!/^[a-z0-9-]+$/.test(d.id))return;document.querySelectorAll('iframe[data-ile="'+d.id+'"]').forEach(function(f){f.style.height=d.h+"px"})});</script>`;
// przycisk „Kopiuj kod” – schowek; bez schowka zaznacza tekst (ręczne Ctrl+C)
const KOPIUJ = `<script>document.addEventListener('click',function(e){var b=e.target.closest&&e.target.closest('.kopiuj');if(!b)return;var t=document.getElementById(b.getAttribute('data-kod'));if(!t)return;
function ok(){var s=b.textContent;b.textContent='Skopiowano ✓';setTimeout(function(){b.textContent=s},2500)}
if(navigator.clipboard&&navigator.clipboard.writeText)navigator.clipboard.writeText(t.value).then(ok,function(){t.select()});else{t.select();try{document.execCommand('copy');ok()}catch(x){}}})</script>`;
const wklejBlok = (c, baza = '') => `<details class="wklej" id="wklej"><summary>Wklej u siebie</summary>
   <p class="small">Masz bloga albo stronę? Wklej ten kalkulator za darmo – bez reklam i ciasteczek. <a href="${baza}/dla-mediow/${require('./strony_media.js').WL() ? '#kalkulator' : ''}">Jak to zrobić →</a></p>
   <textarea id="kod-${c.id}" class="kod" rows="4" readonly aria-label="Kod do wklejenia">${esc(kod(c))}</textarea>
   <button type="button" class="kopiuj" data-kod="kod-${c.id}">Kopiuj kod</button>
  </details>`;

// ---------- N268: przykład na /dla-mediow/ – zmienia się SAM z sezonem (reguła w kodzie, bez Pawła) ----------
// Sezon = ten sam, który pokazuje pasek sezonu na głównej (dane/sezon.json): miesiąc z „przed_okresem” → trwający okres (od–do) →
// miesiąc (sezony.<RRRR-MM|MM>). W sezonie przykład = pierwszy kalkulator z listy „media” tego wpisu (opcjonalna, gdy kolejność dla
// redakcji ma być inna niż na głównej), inaczej z „kalkulatory”; propozycje „Pasuje do tekstów o…” = kolejne z tej listy + stały
// kalkulator rachunkowy. Poza sezonem (domyslny) – stały zestaw rachunkowy STALY_MEDIA (prąd, ogrzewanie, paliwo, telefon, pensja).
// Dlaczego: portale o pieniądzach, poradniki i strony lokalne piszą w sezonie o świętach / PIT / emeryturach, a przez resztę roku
// o rachunkach – przykład ma pasować do tekstu, który redakcja właśnie pisze. Test innego dnia: SEZON_DZIS=RRRR-MM-DD node zbuduj.js
const STALY_MEDIA = ['urzadzenie', 'ogrzewanie', 'tankowanie', 'abonament', 'pensja-netto'];
// „Pasuje do tekstów o …” – temat w miejscowniku (krótko, jak redakcja nazywa dział); brak wpisu = hasło kalkulatora
const TEMAT_MEDIA = {
  urzadzenie: 'rachunkach za prąd', ogrzewanie: 'ogrzewaniu domu', tankowanie: 'cenach paliw', abonament: 'abonamentach komórkowych',
  'pensja-netto': 'płacy minimalnej i pensjach', wigilia: 'kosztach świąt', karp: 'zakupach na Wigilię', paczki: 'paczkach i prezentach',
  'prad-swieta': 'prądzie w święta', choinka: 'choinkach', sylwester: 'Sylwestrze', 'abonament-rtv': 'abonamencie RTV',
  'kara-oc': 'ubezpieczeniu OC', ferie: 'feriach zimowych', 'oplata-mocowa': 'opłacie mocowej', 'renta-wdowia': 'rencie wdowiej',
  'akcyza-alkohol': 'cenach alkoholu', papierosy: 'cenach papierosów', 'kino-unlimited': 'kinie i rozrywce',
  'ulga-na-dziecko': 'uldze na dziecko w PIT', 'wspolne-rozliczenie': 'wspólnym rozliczeniu PIT', 'ulga-internet': 'uldze na internet w PIT',
  'trzynasta-emerytura': '13. i 14. emeryturze', 'dodatek-pielegnacyjny': 'dodatku pielęgnacyjnym', stopien: 'oszczędzaniu na ogrzewaniu',
  czajnik: 'oszczędzaniu prądu', pralka: 'praniu i rachunkach za prąd', led: 'oszczędzaniu prądu', 'cena-jednostkowa': 'promocjach w sklepach',
  'promocja-start': 'promocjach na start'
};
function przykladMedia(I, SEZ, dzis) {
  const ok = id => I.KALK.find(c => c.id === id && !c.bezListy);
  const [rr, mm] = dzis.split('-'), md = dzis.slice(5, 10), w = (a, b) => (a <= b ? md >= a && md <= b : md >= a || md <= b);
  const S = SEZ || {}, mies = (S.sezony || {})[`${rr}-${mm}`] || (S.sezony || {})[mm];
  const okres = (S.okresy || []).find(o => o && Array.isArray(o.kalkulatory) && w(o.od, o.do));
  const zr = (mies && mies.przed_okresem && Array.isArray(mies.kalkulatory) ? mies : null) || okres || (mies && Array.isArray(mies.kalkulatory) ? mies : null);
  const sez = zr ? (zr.media || zr.kalkulatory).filter(ok) : [];
  const ids = [...new Set(sez.length ? [...sez.slice(0, 4), STALY_MEDIA[0]] : STALY_MEDIA)].filter(ok);
  const glowny = ok(ids[0]) || ok('urzadzenie') || I.KALK.find(c => !c.bezListy);
  return { glowny, reszta: ids.slice(1, 5).map(ok), sezon: sez.length ? String(zr.tytul_pasek || zr.tytul || '').split(':')[0].trim() : '', temat: id => TEMAT_MEDIA[id] || null };
}

// N331: filtr „Temat Twojej strony” (kategorie z KATEGORIE) + „Podgląd” rozwijany na miejscu (ramka /osadz/<id>/ wczytuje się dopiero po kliknięciu;
// bez JavaScriptu filtr jest ukryty, a „Podgląd” otwiera stronę /osadz/<id>/). Wysokość ramki – ten sam komunikat co u redakcji (WYSOKOSC_JS).
const FILTR_JS = `<script>(function(){var f=document.getElementById('dm-filtr');if(!f)return;f.hidden=false;var K=document.querySelectorAll('.dm-kat');
f.addEventListener('click',function(e){var b=e.target.closest('button');if(!b)return;var k=b.getAttribute('data-kat');
f.querySelectorAll('button').forEach(function(x){x.setAttribute('aria-pressed',x===b?'true':'false')});
K.forEach(function(d){var t=!k||d.getAttribute('data-kat')===k;d.hidden=!t;d.open=!!k&&t})});
document.addEventListener('click',function(e){var a=e.target.closest&&e.target.closest('.dm-pod-b');if(!a)return;var p=document.getElementById('pod-'+a.getAttribute('data-id'));if(!p)return;e.preventDefault();
var otw=p.hidden;p.hidden=!otw;a.setAttribute('aria-expanded',otw?'true':'false');a.textContent=otw?'Zwiń podgląd':'Podgląd';
if(otw&&!p.firstChild){var i=document.createElement('iframe');i.src=a.getAttribute('href');i.title='Podgląd kalkulatora';i.setAttribute('data-pod',a.getAttribute('data-id'));i.style.cssText='width:100%;height:640px;border:0';p.appendChild(i)}});
addEventListener('message',function(e){var d=e.data;if(e.origin!==location.origin||!d||d.ilenaprawde!=='wysokosc'||!/^[a-z0-9-]+$/.test(d.id))return;
var i=document.querySelector('iframe[data-pod="'+d.id+'"]');if(i)i.style.height=d.h+'px'})})()</script>`;

function dlaMediow({ I, katUrl, ikona, baza = '', sezon = null, dzis = new Date().toISOString().slice(0, 10), CD, dodatki = '' }) {   // N364: dodatki = Gotowe tematy, Kalendarz zmian, Wykresy, Zasady cytowania, Zapytaj (strony_raporty.js → mediaSekcje)
  const L = I.KALK.filter(c => !c.bezListy), n = L.length;
  const tytul = 'Darmowy kalkulator kosztów na Twoją stronę';
  const opis = `${n} ${odm(n, 'kalkulator', 'kalkulatory', 'kalkulatorów')} do wklejenia na bloga lub portal za darmo: prąd, paliwo, zakupy, PIT. Bez reklam i ciasteczek, większość cen aktualizuje się sama.`;
  const PM = przykladMedia(I, sezon, dzis), prz = PM.glowny;
  // N268b/N268c: żywy przykład = niski wycinek (stała wysokość WYS_WYC: pytanie, pola i kwota wyniku), bez data-ile i bez skryptu
  // wysokości – ramka na NASZEJ stronie się nie rozciąga (kod do skopiowania dla redakcji bez zmian: u nich wysokość dopasowuje się sama).
  // Na dole wygaszenie + „Zobacz cały kalkulator →” (/osadz/<id>/). Ramka sama zdejmuje ?z=osadz, gdy Referer = ilenaprawde.pl.
  const tytK = c => c.h1 || c.st || c.t;
  const pasuje = [prz, ...PM.reszta].map(c => `<li>${PM.temat(c.id) ? `<b>${esc(PM.temat(c.id))}</b> → ` : ''}<a href="${baza}/osadz/${c.id}/">${esc(c.haslo || c.krot)}</a></li>`).join('\n');
  const grupy = I.KATEGORIE.map((k, i) => ({ k, l: L.filter(c => c.cat === i) })).filter(g => g.l.length);
  const html = `<h1>${tytul}</h1>
<p class="lead">Piszesz o cenach, rachunkach albo oszczędzaniu? Weź gotowy temat z liczbami albo wklej u siebie nasz kalkulator – czytelnik od razu sprawdzi swoją kwotę.</p>
${zasady5(baza)}
${dodatki}${require('./strony_ramka.js').sekcjaMedia(baza)}<h2 id="wklej">Kalkulator na Twoją stronę</h2>
<h3>Jak wkleić</h3>
<ol class="jl-lista">
<li>Wybierz kalkulator z listy niżej.</li>
<li>Kliknij „Kopiuj kod”.</li>
<li>Wklej kod w edytorze strony w trybie HTML (WordPress: blok „Własny HTML”). Wysokość ramki dopasuje się sama.</li>
</ol>
<h2 id="przyklad">Przykład ${/^Na /.test(PM.sezon) ? esc(PM.sezon.replace(/^Na /, 'na ')) : 'na teraz'}: ${esc(tytK(prz))}</h2>
<p class="dm-ram-pod">Tak wygląda kalkulator na Twojej stronie:</p>
<div class="dm-ramka dm-wycinek">
<div class="dm-okno"><iframe src="${ORIGIN}/osadz/${prz.id}/" title="${esc(tytK(prz))} – przykład kalkulatora" style="width:100%;height:${WYS_WYC}px;border:0" scrolling="no" loading="lazy"></iframe></div>
<a class="dm-caly" href="${baza}/osadz/${prz.id}/">Zobacz cały kalkulator →</a>
</div>
<textarea id="kod-prz" class="kod" rows="5" readonly aria-label="Przykładowy kod do wklejenia">${esc(kod(prz))}</textarea>
<button type="button" class="kopiuj" data-kod="kod-prz">Kopiuj kod</button>
<h3 class="dm-pas">Pasuje do tekstów o…</h3>
<ul class="jl-lista dm-pasuje">
${pasuje}
</ul>
<p class="small">Przykład zmienia się sam z sezonem: święta, PIT, emerytury, a poza sezonem rachunek za prąd. Wszystkie kalkulatory są niżej.</p>
<h2>Zasady</h2>
<ul class="jl-lista">
<li>Za darmo, także na stronach komercyjnych.</li>
<li>Bez reklam i ciasteczek – kalkulator liczy w przeglądarce czytelnika. Liczymy tylko anonimowo, ile razy kalkulator się wyświetlił i na jakiej stronie (sama nazwa strony) – nie to, co ktoś wpisuje.</li>
<li>Zostaw link „Sprawdź więcej na ilenaprawde.pl” i podpis pod ramką.</li>
<li>Większość cen aktualizuje się sama – nie musisz nic poprawiać. <a href="${baza}/jak-liczymy/">Jak liczymy i skąd ceny →</a></li>
</ul>
${skadLiczby(baza, CD && CD.reguly)}
<h2 id="lista">Lista kalkulatorów (${n})</h2>
<p class="small">Wybierz temat swojej strony. „Podgląd” pokazuje kalkulator tutaj, „Kopiuj kod” kopiuje kod do wklejenia.</p>
<div class="dm-filtr" id="dm-filtr" role="group" aria-label="Temat Twojej strony" hidden><button type="button" aria-pressed="true" data-kat="">Wszystkie</button>${grupy.map(({ k, l }) => `<button type="button" aria-pressed="false" data-kat="${k.id}">${esc(k.nazwa)} (${l.length})</button>`).join('')}</div>
${grupy.map(({ k, l }) => `<details class="dm-kat" data-kat="${k.id}"><summary>${ikona(k.ik)}<span>${esc(k.nazwa)} (${l.length})</span></summary>
<ul class="dm-lista">
${l.map(c => `<li><a href="${baza}/kalkulatory/${c.id}/">${esc(c.haslo || c.krot)}</a><span class="dm-akcje"><a class="dm-pod-b" href="${baza}/osadz/${c.id}/" data-id="${c.id}" aria-expanded="false">Podgląd</a><button type="button" class="kopiuj" data-kod="kod-${c.id}">Kopiuj kod</button></span><textarea id="kod-${c.id}" class="kod sr" readonly tabindex="-1" aria-hidden="true">${esc(kod(c))}</textarea><div class="dm-pod" id="pod-${c.id}" hidden></div></li>`).join('\n')}
</ul></details>`).join('\n')}
${FILTR_JS}
${wigiliaMedia(I, baza)}<h2>Kontakt dla mediów</h2>
<p>Potrzebujesz innej wersji, liczby do artykułu albo źródła ceny? Napisz: <a href="mailto:${KONTAKT}">${KONTAKT}</a>.</p>`;
  const ld = { '@context': 'https://schema.org', '@graph': [
    { '@type': 'WebPage', '@id': ORIGIN + '/dla-mediow/', url: ORIGIN + '/dla-mediow/', name: tytul, description: opis, inLanguage: 'pl-PL', publisher: { '@type': 'Organization', '@id': ORIGIN + '/#org', name: 'Ile Naprawdę', url: ORIGIN + '/' } },
    { '@type': 'BreadcrumbList', itemListElement: [{ '@type': 'ListItem', position: 1, name: 'Start', item: ORIGIN + '/' }, { '@type': 'ListItem', position: 2, name: 'Dla mediów', item: ORIGIN + '/dla-mediow/' }] }] };
  return { tytul, opis, html, ld };
}

// N266: „Wigilia 2026 w liczbach” – gotowe liczby do cytowania (tym samym modelem co kalkulator /kalkulatory/wigilia/: I.WIGILIA).
// Sekcja sezonowa: od 15 listopada do 26 grudnia (data budowy strony); poza sezonem pusta.
function wigiliaMedia(I, baza = '') {
  const W = I.WIGILIA, d = new Date(), md = (d.getMonth() + 1) * 100 + d.getDate();
  if (!W || md < 1115 || md > 1226) return '';
  const rok = d.getFullYear(), zk = x => Math.round(x).toLocaleString('pl-PL').replace(/\s/g, ' ') + ' zł';
  const dzis = `${String(d.getDate()).padStart(2, '0')}.${String(d.getMonth() + 1).padStart(2, '0')}.${rok}`;
  const wiersz = (o, p) => { const R = W.licz({ o, p }), C = R.C;
    return `<tr><th scope="row">${o} ${odm(o, 'osoba', 'osoby', 'osób')}, ${p} potraw</th><td>${zk(R.suma)}</td><td>${zk(R.suma / o)}</td><td>${C ? zk(C.suma) + (C.bez.length ? `*<small>w domu te same ${C.sp.length} potraw: ${zk(R.domSp)}</small>` : '') : '–'}</td></tr>`; };
  const R4 = W.licz({ o: 4, p: 7 });
  return `<section class="dm-wig" aria-labelledby="dmw"><h2 id="dmw">Wigilia ${rok} w liczbach</h2>
<p>Ile kosztuje kolacja wigilijna ugotowana w domu, a ile ten sam stół z cateringu? Liczby z naszego kalkulatora – <b>można cytować z podaniem źródła: ilenaprawde.pl</b>.</p>
<div class="dm-tw"><table class="ix-tab"><caption>Kolacja wigilijna: składniki w domu i catering z dostawą</caption><thead><tr><th scope="col">Stół</th><th scope="col">W domu</th><th scope="col">Na osobę</th><th scope="col">Catering</th></tr></thead><tbody>
${[[4, 7], [4, 12], [8, 7], [8, 12], [12, 7], [12, 12]].map(([o, p]) => wiersz(o, p)).join('\n')}
</tbody></table></div>
<ul class="jl-lista">
<li>Najważniejsze: 7 potraw dla 4 osób ugotowanych w domu to ok. ${zk(R4.suma)} (ok. ${zk(R4.suma / 4)} na osobę), ten sam zestaw z cateringu z dostawą – ${zk(R4.C.suma)}. W domu taniej o ok. ${zk(R4.C.suma - R4.suma)}.</li>
<li>* Przy 12 potrawach catering bez kutii i kapusty z grochem (firma ich nie sprzedaje) – dla uczciwego porównania pod kwotą koszt tych samych 10 potraw ugotowanych w domu.</li>
<li>Ceny: składniki 7 potraw – Frisco.pl i gazetka Auchan (karp), 29.11.${rok}; składniki 9 i 12 potraw (ryba po grecku, śledzie, kutia, kapusta z grochem) – Frisco.pl, ceny regularne sprawdzane co tydzień, stan na ${dzis}. Catering: Flaming Catering (Warszawa i okolice), cennik świąteczny ${rok}.</li>
<li>Ilości dla 4 osób jak w zestawieniu tanszykoszyk.pl; na więcej osób proporcjonalnie, zaokrąglone w górę do całych opakowań. Bez przypraw, mleka, dostawy zakupów i czasu pracy.</li>
</ul>
<p><a href="${baza}/kalkulatory/wigilia/">Kalkulator: wpisz liczbę osób i potraw →</a> · <a href="${baza}/osadz/wigilia/">Wklej ten kalkulator u siebie</a> · <a href="${baza}/jak-liczymy/">Jak liczymy</a></p></section>
`;
}

// ---------- /osadz/<id>/ – lekka strona do ramki ----------
// Te same elementy co strona kalkulatora (nowy.js + app.js liczą tym samym wzorem), bez nagłówka, menu, stopki i obrazka;
// licznik odwiedzin jak na całej stronie (przekazywany w `skrypty`) – liczy wczytanie strony, nie to, co ktoś wpisuje.
// N268b: otwarta z naszej własnej strony (Referer ilenaprawde.pl – ramka na /dla-mediow/, „Podgląd”) → linki bez ?z=osadz,
// żeby przejścia nie liczyły się jako wejścia z obcych stron (wyświetlenia z naszej domeny pomija też fabryka silnik/ruch_cf.py).
// <base target="_blank"> – każdy link otwiera się w nowej karcie (nie w ramce na cudzej stronie).
// N279: na górze niski pasek z ORYGINALNYM logo (img/app/ikona-192.png – kwadrat z czarnym tłem, bez przeróbek) + „Ile Naprawdę” = link do pełnego kalkulatora (?z=osadz).
// Elementy wymagane przez app.js/nowy.js, których tu nie pokazujemy (paragon, „Udostępnij”), są w ukrytym bloku.
const WYSOKOSC_JS = `<script>(function(){var p=window.parent;if(!p||p===window)return;var id=document.body.getAttribute('data-id'),m=document.querySelector('main'),o=0;
function s(){var h=Math.ceil(m.getBoundingClientRect().bottom+window.scrollY)+12;if(Math.abs(h-o)>2){o=h;p.postMessage({ilenaprawde:'wysokosc',id:id,h:h},'*')}}
if('ResizeObserver' in window)new ResizeObserver(s).observe(m);addEventListener('load',s);setTimeout(s,400)})()</script>
<script>(function(){var r='';try{r=new URL(document.referrer).hostname}catch(e){}if(!/(^|\\.)ilenaprawde\\.pl$/.test(r))return;
document.querySelectorAll('a[href*="?z=osadz"]').forEach(function(a){a.href=a.href.replace('?z=osadz','')})})()</script>`;
function osadz({ c, PR, css, skrypty, dz, zrl, nota = '', stan = '' }) {
  const t = c.h1 || c.st || c.t, kalkUrl = `${ORIGIN}/kalkulatory/${c.id}/`;
  return `<!doctype html>
<html lang="pl">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(t)} – kalkulator | Ile Naprawdę</title>
<meta name="description" content="${esc(c.i || t)}">
<meta name="robots" content="noindex, follow">
<link rel="canonical" href="${kalkUrl}">
<meta name="referrer" content="strict-origin-when-cross-origin">
<base target="_blank">
<link rel="stylesheet" href="/proba.css?v=${css}">
<script>document.documentElement.classList.add('js')</script>
</head>
<body data-strona="kalk" data-id="${c.id}"${stan} data-baza="" class="osadz ${dz}">
<main class="os-in">
<header class="os-pas"><a class="os-marka" href="${kalkUrl}?z=osadz" target="_blank" rel="noopener"><img src="/img/app/ikona-192.png" width="40" height="40" alt="Ile Naprawdę"><span>Ile Naprawdę</span></a></header>
<section class="card hero" aria-labelledby="h1">
 <h1 id="h1">${esc(t)}</h1>
 <p class="pyt">${esc(c.i)}</p>
 <p class="ktag" id="ktag" data-sig="" hidden></p>
 <div class="wynik" id="wynik" aria-live="polite">${PR.zd}
  <div class="sum sr"><span class="k" id="sk">${PR.sk}</span><span class="v" id="sv">${PR.sv}</span></div>${PR.op || ''}<p class="blad" id="cerr" hidden>Wpisz liczby, np. 0,5 albo 1,10.</p></div>
 <div class="wyk" id="wyk" aria-label="Porównanie" hidden></div>
 <p class="przyk" id="przyk">${PR.przyk}</p>
 ${zrl || ''}
</section>
<section class="card" aria-labelledby="hz">
 <h2 id="hz">Zmień na swoje liczby</h2>
 <div id="cf" class="pola2"></div>${nota}
</section>
<p class="os-link"><a href="${kalkUrl}?z=osadz">Sprawdź więcej na ilenaprawde.pl →</a></p>
<p class="os-pod">Wzór, źródła cen i film: ilenaprawde.pl · bez reklam i ciasteczek</p>
<div hidden><div id="cl"></div><div id="psuma"></div><button type="button" id="share"></button><div id="msg"></div></div>
</main>
<noscript><p class="os-pod">Kalkulator wymaga JavaScriptu. <a href="${kalkUrl}?z=osadz">Otwórz na ilenaprawde.pl</a></p></noscript>
${skrypty}
${WYSOKOSC_JS}
</body>
</html>
`;
}

module.exports = { WYS_WYC, odm, esc, ORIGIN, polaI, stanyAuto, NOTA_LEKI, KALK_LEKI, notaLeki, oNas, zasady5, kontekstLiczb, jakLiczymy, dlaMediow, przykladMedia, STALY_MEDIA, osadz, wklejBlok, kod, KOPIUJ, wczytaj, KONTAKT, skadLiczby, zrodloKalk, linijkaZrodla, URZEDOWE };
