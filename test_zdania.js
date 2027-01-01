#!/usr/bin/env node
// Ile Naprawdę – test ZDAŃ (N287, 3.12.2026; zasada nadrzędna N196/N225: strona dla zwykłych ludzi, telefon, w pośpiechu).
// Wyłapuje zdania sklejone z szablonów, których nie zrozumie ktoś czytający w biegu:
//   1) „undefined”, „NaN”, „null”, „Infinity”, „∞” w tekście,
//   2) to samo słowo dwa razy z rzędu („mniej mniej”), podwójna kropka („r..”), pusty nawias, spacja przed przecinkiem/kropką,
//      „– Ok.” wielką literą w środku zdania,
//   3) odmiana liczebników przy jednostkach czasu, nocach, paczkach i złotych („1 miesięcy”, „2 lat”, „2,5 lat”, „1 dni”, „92 paczek”, „5 złote”);
//      dopełniacz po przyimku („od 2 lat”, „do 4 lat”, „dla 4 osób”) jest poprawny i nie jest błędem,
//   4) „0 zł taniej / mniej / więcej / drożej” (przy równych kwotach: „Różnica: 0 zł – wychodzi tak samo.”),
//   5) dwie różne jednostki czasu w jednej frazie z „kosztuje” („co miesiąc kosztuje rocznie”),
//   6) na wierzchu strony (poza zwiniętymi sekcjami <details>): zdanie dłuższe niż 30 słów i żargon bez wyjaśnienia (WLTP, SCOP, RRSO, BNPL, mediana),
//   7) N289: linijka „Przykład” pod wynikiem ≤ 20 słów i z datą; tabela „Ceny w przykładzie” ze źródłem i datą, kwoty z pól ({p:'id'}) albo z opisu źródeł,
//      bez dublowania „Co jest w cenie?”; „Kwoty w polach domyślnych (stan na …)” tylko w kalkulatorach urzędowych,
//   8) N291: w zdaniach brak „kwota zł / słowo” ze spacjami („163 zł / tam i z powrotem”, „156 zł / rok”) – piszemy zdaniem: „163 zł za podróż tam i z powrotem”,
//      „156 zł rocznie”; krótkie etykiety cenników bez spacji („26,99 zł/mies.”) i dwie kwoty („4,13 zł / 4,72 zł”) są w porządku,
//   9) N303: pytanie z obrazka podglądu linku (img/og/<id>.png, og:image:alt) „Ile naprawdę kosztuje/kosztują …?” – zgoda liczby:
//      liczba mnoga (lampki, opony, frytki…) = pole `ogv:'kosztują'` w KALK, inaczej błąd (dane + zbudowane strony).
//      N304: pytanie og zawsze od „Ile naprawdę”; reszta pytania w `ogv` (wynosi/daje/dostaniesz z…, odmiana wynosi→wynoszą, daje→dają);
//      kategorie „Pensja i podatki” i „Świadczenia i emerytury” – nigdy „kosztuje/kosztują”.
// Sprawdza: (a) SZABLONY – zdanie wyniku, dopisek i wiersze rachunku KAŻDEGO kalkulatora dla liczb domyślnych i dla każdego pola z osobna
//           przy 0, 1, 2, 3, 5, 12, 22, 0,5, 1,5, 100 i 1000 (oraz każdej opcji i ptaszku), karty /okazje/ (zdanie, „Normalna cena”, „Później”),
//       (b) STRONY – tekst zbudowanych stron (HTML po `node zbuduj.js`), (c) z --przegladarka: tekst widoczny po JS (Playwright, 375 px).
// Użycie:  node test_zdania.js                 – (a) + (b); kod wyjścia 1 przy błędzie (uruchamia go też workflow test_prerender)
//          node test_zdania.js --przegladarka  – dodatkowo (c): wszystkie adresy z sitemap.xml + /osadz/, /indeks/, /tydzien/, 404, wyszukiwarka bez wyników
//          node test_zdania.js --zdanie "tekst" – sprawdź jedno zdanie
'use strict';
const path = require('path'), fs = require('fs');

const MAX_SLOW = 30;
// Strony, których zdania poprawia właśnie inne zlecenie: do podanej daty błąd jest tylko UWAGĄ (nie przerywa testu), potem znów BŁĘDEM – samo, bez ręcznej zmiany.
// Wzór wpisu: { re: /^\/ceny\//, do: 'RRRR-MM-DD', co: 'N… – co poprawia' }. N286 (zdania skutku na /ceny/) wdrożone 3.12.2026 – lista pusta.
const W_TOKU = [];
const wToku = b => { const a = (/^(\S+)/.exec(b) || [])[1] || '', d = new Date().toISOString().slice(0, 10); return W_TOKU.find(w => w.re.test(a) && d <= w.do); };
const PRZYIMKI_DOP = /^(do|od|ponad|sprzed|z|ze|dla|około|powyżej|poniżej|przed|bez|zamiast|wobec|spośród|u|niż|ok\.|ostatnich|kolejnych|pierwszych|najbliższych|koszt|kosztu|koszty|cena|ceny|wartość|suma)$/i;   // po nich dopełniacz („od 2 lat”, „koszt 24 miesięcy”, „ostatnich 24 miesięcy”)
const MARKI_POWTORZENIA = /^(ole|five|pomi)$/i;   // nazwy z powtórzeniem („Ole Ole!”, firma Plus Five Five)
const JEDN = [   // [wzorzec formy, nominativ: 1 / 2–4 / 5+ / ułamek, formy dozwolone tylko po przyimku z dopełniaczem]
  { re: /^(rok|lata|lat|roku)$/, f: ['rok', 'lata', 'lat', 'roku'], dop: ['lat', 'roku'] },
  { re: /^(dzień|dni|dnia)$/, f: ['dzień', 'dni', 'dni', 'dnia'], dop: ['dnia', 'dni'] },
  { re: /^(miesiąc|miesiące|miesięcy|miesiąca)$/, f: ['miesiąc', 'miesiące', 'miesięcy', 'miesiąca'], dop: ['miesiąca', 'miesięcy'] },
  { re: /^(noc|noce|nocy)$/, f: ['noc', 'noce', 'nocy', 'nocy'], dop: ['nocy'] },
  { re: /^(paczka|paczki|paczek)$/, f: ['paczka', 'paczki', 'paczek', 'paczki'], dop: ['paczki', 'paczek'] },
  { re: /^(tydzień|tygodnie|tygodni|tygodnia)$/, f: ['tydzień', 'tygodnie', 'tygodni', 'tygodnia'], dop: ['tygodnia', 'tygodni'] },
  { re: /^(złoty|złote|złotych)$/, f: ['złoty', 'złote', 'złotych', 'złotego'], dop: ['złotych', 'złotego'] }
];
const forma = (n, f) => { if (!Number.isInteger(n)) return f[3]; if (n === 1) return f[0]; const d = n % 10, s = n % 100; return d >= 2 && d <= 4 && !(s >= 12 && s <= 14) ? f[1] : f[2]; };
const OKRESY = [/\b(rocznie|w roku|na rok|za rok|przez rok|co rok)\b/, /\b(miesięcznie|w miesiącu|na miesiąc|za miesiąc|co miesiąc)\b/, /\b(tygodniowo|w tygodniu|na tydzień|co tydzień)\b/, /\b(dziennie|codziennie|na dzień|co dzień)\b/];
const ZARGON = /\b(WLTP|SCOP|RRSO|BNPL|median\w*)\b/;
const WYJASNIONE = /\(|czyli|to znaczy|środkow/;   // wyjaśnienie zaraz obok („SCOP: ile ciepła z 1 kWh”, „(mediana)”, „środkowa cena”)

// ---- jedno zdanie / jeden tekst → lista błędów (słowami) ----
function bledyTekstu(t) {
  const b = [], s = String(t == null ? '' : t);
  if (/\b(undefined|NaN|null|Infinity)\b|∞/.test(s)) b.push('„undefined/NaN/null/∞” w tekście');
  const d = /(?:^|[^\p{L}])(\p{L}{3,})\s+\1(?![\p{L}])/iu.exec(s); if (d && !MARKI_POWTORZENIA.test(d[1])) b.push(`to samo słowo dwa razy: „${d[1]} ${d[1]}”`);
  if (/(?:^|[^.])\.\.(?!\.)/.test(s.replace(/https?:\/\/\S+/g, ''))) b.push('podwójna kropka „..”');
  if (/\(\s*\)/.test(s)) b.push('pusty nawias „()”');
  if (/\S\s+[,;](?=\s|$)|[a-ząćęłńóśźż]\s+\.(?=\s|$)/.test(s)) b.push('spacja przed przecinkiem / kropką');
  if (/\s[–-]\s+Ok\.\s/.test(s)) b.push('„– Ok.” wielką literą w środku zdania');
  { const u = /zł[\s ]+\/[\s ]+(\p{L}[\p{L}.]*)/u.exec(s); if (u) b.push(`„zł / ${u[1]}” w zdaniu – napisz słowami („za podróż…”, „rocznie”, „miesięcznie”), N291`); }
  if (/(?:^|[^\d,])0(?:,00)?[\s ]?zł[\s ]+(taniej|mniej|więcej|drożej)\b/.test(s)) b.push('„0 zł taniej/mniej/więcej” – przy równych kwotach „wychodzi tak samo”');
  // liczebniki: „<liczba> <jednostka>”
  const re = /(?:^|[^\d,.  \p{L}])((?:\d{1,3}(?:[   ]\d{3})+|\d+)(?:,\d+)?)[\s ]+(\p{L}+)/gu;
  let m;
  while ((m = re.exec(s))) {
    const w = m[2].toLowerCase(), J = JEDN.find(j => j.re.test(w));
    if (!J) continue;
    const przed = s.slice(0, m.index + m[0].indexOf(m[1]));
    if (/[–\-−\/×]\s*$/.test(przed) && /\d[\s ]*[–\-−]\s*$/.test(przed)) {}   // zakres „3–5 lat”: liczy się ostatnia liczba (ta)
    const n = +m[1].replace(/[\s  ]/g, '').replace(',', '.'), ok = forma(n, J.f);
    if (Number.isInteger(n) && n >= 1000 && n <= 2100 && /^(rok|roku|dzień|dnia)$/.test(w)) continue;   // rok kalendarzowy („za 2026 rok”, „listopad 2026 dzień po dniu”)
    if (w === ok) continue;
    const slowo = (/(\p{L}+\.?)\s*$/u.exec(przed.replace(/\d+[\s ]*[–\-−]\s*$/, '')) || [])[1] || '';
    if (J.dop.includes(w) && (PRZYIMKI_DOP.test(slowo) || /w ciągu\s*$/.test(przed))) continue;   // dopełniacz po przyimku
    if (Number.isInteger(n) && n !== 1 && J.dop.includes(w) && /\b(dla|od|do)\s+\S+\s*$/.test(przed)) continue;
    b.push(`odmiana: „${m[1]} ${m[2]}” (powinno być „${m[1]} ${ok}”)`);
  }
  // dwie różne jednostki czasu w jednej frazie z „kosztuje”
  s.split(/[–;:(),]|\s-\s/).forEach(fr => { if (!/kosztuj/i.test(fr)) return; const ile = OKRESY.filter(r => r.test(fr)).length; if (ile >= 2) b.push(`dwie jednostki czasu w jednej frazie z „kosztuje”: „${fr.trim()}”`); });
  return b;
}
const zdania = t => String(t || '').split(/(?<=[.!?])(?<!\b(?:np|ok|tzw|tj|zob|nr|ul|godz|m\.in|r|mies|szt|art|ust|pkt|poz|Dz\.U|M\.P|al|św|wg|ul)\.)\s+(?=[A-ZĄĆĘŁŃÓŚŹŻ„])/).map(x => x.trim()).filter(Boolean);
const slowa = z => z.split(/\s+/).filter(w => /\p{L}|\d/u.test(w)).length;

// ---- N289: linijka „Przykład” krótka (≤ MAX_PRZ słów) + tabela „Ceny w przykładzie” (źródło i data; kwoty = wartości domyślne pól) ----
const MAX_PRZ = 20;
const RE_DATA_ZR = /\b\d{1,2}\.\d{1,2}\.20\d\d\b|\b(stycz|lut|mar|kwie|maj|czerw|lip|sierp|wrze|październik|listopad|grud)[a-ząćęłńóśźż]*\s+20\d\d\b|\b20\d\d\b/i;
const URZ_KAT = new Set(['pensja-i-podatki', 'swiadczenia-i-emerytury']);
function przyklad(I, c) {
  const b = [], t = I.przykladTekst(c);
  const n = t.split(/\s+/).filter(w => /\p{L}|\d/u.test(w)).length;
  if (n > MAX_PRZ) b.push(`linijka ma ${n} słów (max ${MAX_PRZ}) – szczegółowe ceny przenieś do tabeli (pole tab w PRZYKLADY) – „${t}”`);
  if (/\{(data|prad|data_pradu|data_paliwa)\}/.test(t)) b.push(`nie podstawiony znacznik w linijce – „${t}”`);
  { const T0 = c.prz.tab && I.przykladTab(c); if (!RE_DATA_ZR.test(t) && !(T0 && RE_DATA_ZR.test(T0.zr || ''))) b.push(`bez daty ani w linijce, ani pod tabelą (N171: źródło i data) – „${t}”`); }
  const P = c.prz;
  if (P.tab) {
    if (I.KOSZYK && I.KOSZYK[c.id]) b.push('tabela przykładu dubluje „Co jest w cenie?” (KOSZYK) – usuń tab');
    const T = I.przykladTab(c);
    if (T) {
      if (!T.zr || !RE_DATA_ZR.test(T.zr)) b.push(`tabela bez źródła i daty pod spodem (zr) – „${T.zr || ''}”`);
      if (/\{(data|prad|data_pradu|data_paliwa)\}/.test(T.zr + T.w.map(w => w.slice(0, 2).join(' ')).join(' '))) b.push('nie podstawiony znacznik w tabeli');
      const dom = c.in.filter(x => !x.txt && !x.opt && !x.chk).map(x => I.num(x.v)).filter(isFinite);
      P.tab.forEach(([co, x], i) => {
        const w = T.w[i][1];
        if (w == null || /undefined|NaN/.test(w)) b.push(`wiersz „${co}”: brak kwoty (pole ${x && x.p} nie istnieje?)`);
        if (typeof x === 'number') {   // stała z opisu źródeł: musi tam być i NIE może być wartością domyślną pola (wtedy {p:'id'})
          const zap = x.toLocaleString('pl-PL', { minimumFractionDigits: Number.isInteger(x) ? 0 : 2, maximumFractionDigits: 2 }).replace(/\s/g, ' ');
          const s = String(c.s || '').replace(/[\s\u00a0]/g, ' ');
          const warianty = [zap, zap.replace(/ /g, ''), String(x).replace('.', ',')];
          if (!warianty.some(v => s.includes(v))) b.push(`wiersz „${co}”: kwoty ${zap} zł nie ma w opisie źródeł kalkulatora (nic nie zmyślamy)`);
          if (dom.some(d => Math.abs(d - x) < 0.005)) b.push(`wiersz „${co}”: ${zap} zł to wartość domyślna pola – użyj {p:'id pola'}, żeby tabela zmieniała się razem z polem`);
        }
      });
    }
  }
  // N289: kalkulatory urzędowe – „Kwoty w polach domyślnych (stan na …)”, pozostałe – „Ceny …” (data czyta ten sam wzorzec: przykladTekst, linijka źródła, automat cen)
  const urz = URZ_KAT.has((I.KATEGORIE[c.cat] || {}).id) || (SI_URZ && SI_URZ.has(c.id));
  if (urz && /Ceny w polach domyślnych \(stan na/.test(c.s || '')) b.push('kalkulator urzędowy: „Ceny w polach domyślnych” → „Kwoty w polach domyślnych” (N289)');
  if (!urz && /Kwoty w polach domyślnych \(stan na/.test(c.s || '')) b.push('„Kwoty w polach domyślnych” tylko w kalkulatorach urzędowych – tu „Ceny w polach domyślnych”');
  return b;
}
let SI_URZ = null; try { SI_URZ = require('./strony_info.js').URZEDOWE || null; } catch (e) { SI_URZ = null; }

// ---- (a) szablony: kalkulatory dla wielu liczb + okazje ----
const WARTOSCI = ['0', '1', '2', '3', '5', '12', '22', '0,5', '1,5', '100', '1000'];
function sprawdz(I) {
  const bledy = [], widziane = new Set();
  const zglos = (gdzie, t) => bledyTekstu(t).forEach(e => { const k = gdzie.split(' ')[0] + '|' + e; if (widziane.has(k)) return; widziane.add(k); bledy.push(`${gdzie}: ${e} – „${String(t).slice(0, 160)}”`); });
  for (const c of I.KALK) {
    const zestawy = [[]];
    c.in.forEach(x => { if (x.txt) return; if (x.chk) zestawy.push([x.id, x.v === '1' ? '0' : '1']); else if (x.opt) x.opt.forEach(o => zestawy.push([x.id, o[1]])); else WARTOSCI.forEach(w => zestawy.push([x.id, w])); });
    for (const [id, w] of zestawy) {
      const zm = id ? { [id]: w } : undefined, gdzie = `${c.id}${id ? ` [${id}=${w}]` : ''}`;
      let r, v; try { ({ r, v } = I.licz(c, zm)); } catch (e) { bledy.push(`${gdzie}: wyjątek w liczeniu – ${e.message}`); continue; }
      if (!r || typeof r !== 'object') continue;
      const zly = (typeof r.sv === 'number' && !isFinite(r.sv));   // dzielenie przez 0 – strona pokazuje wtedy „Nie da się policzyć…” (nowy.js), więc zdania nie sprawdzamy
      if (!zly) {
        let z; try { z = I.zdanie(c, r, v); } catch (e) { bledy.push(`${gdzie}: wyjątek w zdaniu – ${e.message}`); continue; }
        const kw = typeof z.k === 'number' ? I.zlc(z.k) : (z.k != null ? String(z.k) : '');
        zglos(gdzie + ' (zdanie)', [z.a, kw, z.b].filter(Boolean).join(' ').replace(/\s+/g, ' ').trim());
        if (z.p) zglos(gdzie + ' (druga linijka)', z.p);
        if (r.pod) zglos(gdzie + ' (dopisek)', r.pod);
        (r.l || []).forEach(l => zglos(gdzie + ' (wiersz)', l.slice(0, 2).filter(x => !/NaN|Infinity|∞/.test(x)).join(': ')));
      }
    }
    if (c.prz) zglos(c.id + ' (Przykład)', I.przykladTekst(c));
    if (c.prz) przyklad(I, c).forEach(e => bledy.push(`${c.id} (Przykład): ${e}`));
    if (c.prz && I.przykladTab) { const T = I.przykladTab(c); if (T) { T.w.forEach(w => zglos(c.id + ' (tabela przykładu)', w.slice(0, 2).join(' ')));   /* N343b: 3. element = klucz historii ceny (nie tekst) */ zglos(c.id + ' (źródło tabeli)', T.zr); } }
  }
  (I.OKAZJE || []).filter(o => !o.stan).forEach(o => {
    try { const z = I.okazjaZdanie(o); zglos(`okazja ${o.id}`, typeof z === 'string' ? z : JSON.stringify(z)); } catch (e) { /* karta bez zdania – sprawdza test_okazje.py */ }
    try { const z = I.okazjaPotem && I.okazjaPotem(o); if (z) zglos(`okazja ${o.id} (później)`, typeof z === 'string' ? z : JSON.stringify(z)); } catch (e) { }
  });
  (I.RANKING || []).forEach(x => ['t', 'zal', 'prz', 'krotko'].forEach(k => { if (x[k] && typeof x[k] === 'string') zglos(`ranking ${x.id} (${k})`, x[k]); }));
  return bledy;
}

// ---- N303: odmiana pytania z obrazka og („Ile naprawdę kosztują lampki świąteczne?”) ----
// Rzeczowniki w liczbie mnogiej, od których zaczyna się słowo na obrazku (pole `og` albo `krot` małą literą); nowe dopisuj tutaj.
const OG_MNOGA = /^(lampki|opony|frytki|fajerwerki|ferie|żappsy|kapsułki|tabletki|święta|papierosy|leki|bilety|paczki|warzywa|owoce|drzwi|okna|zakupy|prezenty|kosmetyki|pieluchy|buty|słodycze|ozdoby|koszty|rachunki|raty|odsetki|składki|alimenty|podatki|opłaty|wakacje|urodziny|imieniny|okulary|perfumy|jajka|ziemniaki|pierogi|lody|chipsy|słuchawki|wczasy|zajęcia|korepetycje|ubrania|meble|wizyty|mandaty|kary|usługi|media|abonamenty|karnety|noclegi|przejazdy|loty|wejściówki|zabawki|książki|podręczniki|przybory|kredki|choinki|żarówki|baterie|filtry|kapsle|pampersy|chusteczki|naczynia)$/i;
const ogMnoga = slowo => OG_MNOGA.test(String(slowo).trim().split(/[\s:,–-]+/)[0]) || /\s(i|oraz)\s/.test(String(slowo).split(/[:–]/)[0]);
// N304: czasowniki z odmianą (l. poj. → l. mn.); inne zakończenia („dostaniesz z”, „zostaje z”, „odzyskasz z”) – rzeczownik w innym przypadku, bez kontroli liczby.
const OG_ODM = { kosztuje: 'kosztują', wynosi: 'wynoszą', daje: 'dają' }, OG_ODM_MN = Object.fromEntries(Object.entries(OG_ODM).map(([a, b]) => [b, a]));
const ogBlad = (slowo, cz) => { const mn = ogMnoga(slowo), v = String(cz).trim();
  if (OG_ODM[v] && mn) return `„Ile naprawdę ${v} ${slowo}?” – liczba mnoga: „${OG_ODM[v]}” (pole ogv:'${OG_ODM[v]}' w KALK)`;
  if (OG_ODM_MN[v] && !mn) return `„Ile naprawdę ${v} ${slowo}?” – liczba pojedyncza: „${OG_ODM_MN[v]}” (popraw ogv albo dopisz rzeczownik do OG_MNOGA)`; return null; };
// N304 (zasada Pawła 5.12.2026): pytanie og ZAWSZE zaczyna się od „Ile naprawdę”; w kategoriach kwot do dostania/wypłaty nigdy „kosztuje/kosztują”.
const OG_BEZ_KOSZTUJE = ['pensja-i-podatki', 'swiadczenia-i-emerytury'];
function ogOdmiana(I, KOR) {
  const bledy = [], kat = id => (I.KATALOG && I.KATALOG[id] || [])[0];
  I.KALK.forEach(c => { const k = String(c.krot).trim(), sl = c.og || (k.length > 1 && /\p{Lu}/u.test(k[0]) && /\p{Ll}/u.test(k[1]) ? k[0].toLowerCase() + k.slice(1) : k);
    const v = c.ogv || 'kosztuje', b = ogBlad(sl, v); if (b) bledy.push(`${c.id} (obrazek og): ${b}`);
    if (/^\s*ile\b|naprawd/i.test(v)) bledy.push(`${c.id} (obrazek og): pole ogv „${v}” powtarza „Ile naprawdę” – wpisz tylko resztę pytania (np. „wynosi”)`);
    if (OG_BEZ_KOSZTUJE.includes(kat(c.id)) && /kosztuj/i.test(v + ' ' + sl)) bledy.push(`${c.id} (obrazek og): „Ile naprawdę ${v} ${sl}?” – kategoria ${kat(c.id)} to kwota do dostania/wypłaty, nie koszt: ustaw ogv (np. „wynosi”, „dostaniesz z”)`); });
  I.KALK.forEach(c => { const f = path.join(KOR, 'kalkulatory', c.id, 'index.html'); if (!fs.existsSync(f)) return;
    const h = fs.readFileSync(f, 'utf8'), a = /<meta property="og:image:alt" content="([^"]*)"/.exec(h); if (!a) return;
    const alt = a[1].replace(/&amp;/g, '&');
    if (!alt.startsWith('Ile naprawdę ')) { bledy.push(`/kalkulatory/${c.id}/ (og:image:alt): „${alt}” – pytanie og musi zaczynać się od „Ile naprawdę”`); return; }
    if (OG_BEZ_KOSZTUJE.includes(kat(c.id)) && /kosztuj/i.test(alt)) bledy.push(`/kalkulatory/${c.id}/ (og:image:alt): „${alt}” – w kategorii ${kat(c.id)} bez „kosztuje/kosztują”`);
    const m = /^Ile naprawdę (\S+) (.+?)\? – /.exec(alt);
    if (m) { const b = ogBlad(m[2], m[1]); if (b) bledy.push(`/kalkulatory/${c.id}/ (og:image:alt): ${b}`); } });
  return bledy;
}

// ---- (b) strony: zbudowany HTML ----
const ENC = { '&amp;': '&', '&lt;': '<', '&gt;': '>', '&quot;': '"', '&#39;': "'", '&nbsp;': ' ', '&#x27;': "'" };
// N314: <mark> (wyróżnienie w środku zdania, np. „Co <mark>potaniało</mark>, co podrożało?” w tygodniku) to nie granica słowa – znika bez spacji (wcześniej fałszywe „spacja przed przecinkiem”).
const tekstHTML = h => h.replace(/<(script|style|template|noscript)\b[\s\S]*?<\/\1>/gi, ' ').replace(/<br\s*\/?>/gi, '\n').replace(/<\/(p|li|h\d|div|td|th|tr|dd|dt|summary|section|figcaption|a|button|span|b|small|strong|em|label)>/gi, '$&\n').replace(/<\/?mark\b[^>]*>/gi, '').replace(/<[^>]+>/g, ' ').replace(/&[#\w]+;/g, e => ENC[e] || (/^&#(\d+);$/.test(e) ? String.fromCharCode(+e.slice(2, -1)) : ' '));
// strony techniczne i prawne: długie zdania i nazwy narzędzi są tam w porządku (nie dla „wierzchu” strony)
const BEZ_DLUGICH = /^(prywatnosc|regulamin|panel|proba|dla-mediow|jak-liczymy|osadz|indeks)\b/;
function strony(KOR) {
  const bledy = [], pliki = [];
  const zbierz = d => fs.readdirSync(path.join(KOR, d), { withFileTypes: true }).forEach(e => { if (e.isDirectory()) { if (!/^(node_modules|\.git|img|fonts|thumbs|dane|strony_zrodlo|proba)$/.test(e.name)) zbierz(path.join(d, e.name)); } else if (e.name === 'index.html' || (d === '' && e.name === '404.html')) pliki.push(path.join(d, e.name)); });
  zbierz('');
  let ile = 0, zd = 0;
  pliki.forEach(p => {
    const h = fs.readFileSync(path.join(KOR, p), 'utf8');
    if (/http-equiv="refresh"/.test(h) && h.length < 8000) return;   // krótkie przekierowania /N (N303: z podglądem linku celu)
    ile++;
    const adres = '/' + p.replace(/index\.html$/, '');
    // wszystko (także zwinięte) – twarde błędy
    tekstHTML(h).split('\n').map(x => x.replace(/\s+/g, ' ').trim()).filter(Boolean).forEach(l => { zd++; bledyTekstu(l).forEach(e => bledy.push(`${adres}: ${e} – „${l.slice(0, 160)}”`)); });
    // wierzch strony: bez <details> – długie zdania i żargon (N361: bez listy opcji <select> – to nie zdanie, np. województwa na /weekend/)
    if (BEZ_DLUGICH.test(p)) return;
    const wierzch = tekstHTML(h.replace(/<details\b[\s\S]*?<\/details>/gi, ' ').replace(/<footer\b[\s\S]*?<\/footer>/gi, ' ').replace(/<select\b[\s\S]*?<\/select>/gi, ' ').replace(/<[^>]+\bhidden\b[^>]*>[\s\S]*?<\/(div|p|section|li)>/gi, ' '));
    wierzch.split('\n').map(x => x.replace(/\s+/g, ' ').trim()).filter(Boolean).forEach(l => {
      if (/^Przykład\b/.test(l)) return;   // linijka „Przykład z odc. #N: …” = przypis ze źródłem (N171, mała czcionka) – długość ocenia człowiek
      zdania(l).forEach(z => { if (slowa(z) > MAX_SLOW) bledy.push(`${adres}: zdanie na wierzchu ma ${slowa(z)} słów (max ${MAX_SLOW}) – „${z.slice(0, 160)}…”`); });
      const j = ZARGON.exec(l); if (j && !WYJASNIONE.test(l.slice(Math.max(0, j.index - 40), j.index + j[0].length + 40))) bledy.push(`${adres}: żargon „${j[0]}” na wierzchu bez wyjaśnienia – „${l.slice(0, 160)}”`);
    });
  });
  return { bledy, ile, zd };
}

// ---- (c) przeglądarka: tekst widoczny po JS ----
async function przegladarka(KOR) {
  const http = require('http');
  let chromium; try { ({ chromium } = require('playwright')); } catch (e) { console.log('Brak modułu playwright – kontrola w przeglądarce pominięta.'); return []; }
  const MIME = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.json': 'application/json', '.svg': 'image/svg+xml', '.png': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp', '.woff2': 'font/woff2' };
  const srv = http.createServer((q, r) => { let f = path.join(KOR, decodeURIComponent(q.url.split('?')[0].split('#')[0])); if (!f.startsWith(KOR)) { r.writeHead(403).end(); return; } if (fs.existsSync(f) && fs.statSync(f).isDirectory()) f = path.join(f, 'index.html'); if (!fs.existsSync(f)) { r.writeHead(404, { 'Content-Type': MIME['.html'] }); fs.createReadStream(path.join(KOR, '404.html')).pipe(r); return; } r.writeHead(200, { 'Content-Type': MIME[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(r); });
  await new Promise(r => srv.listen(0, '127.0.0.1', r));
  const B = `http://127.0.0.1:${srv.address().port}`, bledy = [];
  const adresy = (fs.readFileSync(path.join(KOR, 'sitemap.xml'), 'utf8').match(/<loc>[^<]*/g) || []).map(x => x.slice(5).replace(/^https?:\/\/[^/]+/, ''));
  adresy.push('/indeks/', '/tydzien/', '/nie-ma-takiej-strony/', '/osadz/czajnik/', '/osadz/wigilia/', '/osadz/pensja-netto/', '/osadz/okolica/podlaskie/');
  const b = await chromium.launch(), ctx = await b.newContext({ viewport: { width: 375, height: 667 }, isMobile: true, hasTouch: true, reducedMotion: 'reduce' });
  const sprawdzTekst = (adres, t) => t.split('\n').map(x => x.replace(/\s+/g, ' ').trim()).filter(Boolean).forEach(l => bledyTekstu(l).forEach(e => bledy.push(`${adres} (po JS): ${e} – „${l.slice(0, 160)}”`)));
  for (const a of adresy) {
    const p = await ctx.newPage(); const bl = []; p.on('pageerror', e => bl.push(e.message));
    try { await p.goto(B + a, { waitUntil: 'load' }); await p.waitForTimeout(400); await p.evaluate(() => document.querySelectorAll('details').forEach(d => { d.open = true; })); sprawdzTekst(a, await p.evaluate(() => document.body.innerText)); } catch (e) { bledy.push(`${a}: nie otwiera się – ${e.message}`); }
    bl.forEach(m => bledy.push(`${a}: błąd skryptu – ${m}`));
    await p.close();
  }
  { const p = await ctx.newPage(); await p.goto(B + '/'); await p.waitForTimeout(300); const i = await p.$('input[type=search], input'); if (i) { await i.fill('xqzwv żyrafa'); await p.waitForTimeout(400); sprawdzTekst('/ (wyszukiwarka bez wyników)', await p.evaluate(() => document.body.innerText)); } await p.close(); }
  await b.close(); srv.close();
  return bledy;
}

module.exports = { sprawdz, bledyTekstu, strony, ogOdmiana, ogMnoga };

if (require.main === module) (async () => {
  const arg = process.argv.slice(2);
  if (arg[0] === '--zdanie') { const b = bledyTekstu(arg.slice(1).join(' ')); console.log(b.length ? b.join('\n') : 'OK'); process.exit(b.length ? 1 : 0); }
  global.window = {}; require(path.join(__dirname, 'dane.js'));
  const bledy = sprawdz(window.ILE);
  bledy.push(...ogOdmiana(window.ILE, __dirname));
  const S = strony(__dirname); bledy.push(...S.bledy);
  if (arg.includes('--przegladarka')) bledy.push(...await przegladarka(__dirname));
  const uwagi = bledy.filter(wToku); uwagi.forEach(x => console.log(`UWAGA ${x}  [w toku: ${wToku(x).co}, do ${wToku(x).do}]`));
  const twarde = bledy.filter(x => !wToku(x)); twarde.forEach(x => console.log('BŁĄD  ' + x));
  bledy.length = 0; bledy.push(...twarde);
  console.log(`\nZdania: ${window.ILE.KALK.length} kalkulatorów (szablony przy ${WARTOSCI.length} liczbach na pole), ${S.ile} stron, ${S.zd} linijek tekstu; błędów: ${bledy.length}` + (uwagi.length ? `, uwag (w toku): ${uwagi.length}` : ''));
  process.exit(bledy.length ? 1 : 0);
})();
