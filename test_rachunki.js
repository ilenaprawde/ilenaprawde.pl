#!/usr/bin/env node
// Ile Naprawdę – test strony „Moje rachunki” (N227). Uruchom po `node zbuduj.js`:  node test_rachunki.js   (kod wyjścia 1 = błąd)
//   A) bez przeglądarki: modele pozycji z dane.js zgadzają się z kalkulatorami (0 uwag budowy), stany „rada / warto sprawdzić / płacisz dobrze”,
//      odczyt wpisanej kwoty, zdania „ceny od tego czasu”, treść strony bez JS (lista „Co porównujemy”, pytania, prostota tekstu);
//   B) telefon 375 × 667 (Playwright): wpisz → wynik → zapisz → odśwież → „Twoje rachunki z…” → usuń; kwota na pierwszym ekranie, nic nie wystaje,
//      NIC nie jest zapisywane bez kliknięcia „Zapisz” i żadna wpisana liczba nie trafia do adresów zapytań; link do kalkulatora przenosi liczby po „#”.
// Opcje:  --bez-przegladarki   tylko część A;   --zrzuty <katalog>   zapisuje zrzuty kroków (JPG) do raportu.
'use strict';
const fs = require('fs'), path = require('path');
const KOR = __dirname, arg = process.argv.slice(2);
const ZRZUTY = arg.includes('--zrzuty') ? arg[arg.indexOf('--zrzuty') + 1] : null;
const bledy = []; let ile = 0;
const ok = (war, opis) => { ile++; if (!war) bledy.push(opis); };

global.window = {};
require(path.join(KOR, 'dane.js'));
const I = window.ILE, SC = require(path.join(KOR, 'strony_ceny.js')), SR = require(path.join(KOR, 'strony_rachunki.js')), R = require(path.join(KOR, 'rachunki.js'));
const czytaj = (f, d) => { try { return JSON.parse(fs.readFileSync(path.join(KOR, f), 'utf8')); } catch (e) { return d; } };
const dzis = new Intl.DateTimeFormat('sv-SE', { timeZone: 'Europe/Warsaw' }).format(new Date());
const P = SC.pozycje(I, czytaj('dane/ceny_dzis.json', { pozycje: [] }), czytaj('dane/ceny_sprawdzone.json', {}), dzis).P;
const { poz, uwagi } = SR.modele(I, { P, AB: czytaj('dane/abonamenty.json', null), dzis });
const M = id => (poz.find(p => p.M.id === id) || {}).M;
const tekst = h => String(h).replace(/<script[\s\S]*?<\/script>|<style[\s\S]*?<\/style>/g, ' ').replace(/<[^>]+>/g, ' ').replace(/&nbsp;/g, ' ').replace(/\s+/g, ' ');

// ---------- A1. modele = kalkulatory ----------
ok(!uwagi.length, 'uwagi budowy (model ≠ kalkulator albo brak danych): ' + uwagi.join(' | '));
ok(poz.length >= 5, `za mało pozycji: ${poz.length}`);
poz.forEach(p => {
  ok(p.prz.t && p.prz.x > 0, `${p.M.id}: brak nazwanego przykładu`);
  ok(p.r.pyt.length <= 150 && /\?$/.test(p.r.pyt), `${p.M.id}: pytanie przy polu ma być jednym pytaniem ≤ 150 znaków`);
  ok(p.t.rada, `${p.M.id}: brak zdania „co zmienić” dla przykładu`);
  ok(!p.M.rk || I.RANKING.some(x => x.id === p.M.rk), `${p.M.id}: nie ma porady ${p.M.rk} w rankingu`);
});

// ---------- A2. stany: uczciwie „Płacisz dobrze”, pozycje zależne od sytuacji poza sumą ----------
// [pozycja, kwota, oczekiwany stan, (opcjonalnie) kwota roczna albo funkcja sprawdzająca wynik]
const PRZYPADKI = [
  ['telefon', 15, 'dobrze'], ['telefon', 45, 'rada', w => w.kw > 100], ['telefon', 120, 'rada', w => w.kw > 1000],
  ['prad', 40, 'dobrze'], ['prad', 162, 'sprawdz', w => w.kw > 60 && w.kw < 162 * 12 * 0.2],
  ['ogrzewanie', 4895, 'rada', w => w.kw > 100 && w.kw < 4895 * 0.1],
  ['seriale', 30, 'dobrze'], ['seriale', 117.48, 'rada', w => w.kw > 500],
  ['muzyka', 14.99, 'dobrze'], ['muzyka', 26.99, 'sprawdz', w => w.kw > 50 && w.kw < 26.99 * 12],
  ['internet', 60, 'sprawdz', w => Math.abs(w.kw - 60 * 12 * M('internet').p) < 0.01], ['internet', 200, 'sprawdz', w => Math.abs(w.kw - M('internet').lim * M('internet').p) < 0.01],
  ['paliwo', 405, null, w => w.stan === 'sprawdz' || w.stan === 'info'],
  ['silownia', 139.95, 'info', w => w.v.n >= 1],
  ['rtv', 34.5, 'rada', w => w.kw > 20 && w.kw < 60],
  // N256: Allegro Smart! – miesięczny zamiast rocznego (próg = cena roczna / 12, ceny z /ceny/), bilet 90-dniowy zamiast 30-dniowego (poza sumą – ceny ZTM Warszawa)
  ['smart', 4.99, 'dobrze'], ['smart', 14.99, 'rada', w => Math.abs(w.kw - (14.99 - M('smart').b) * 12) < 0.01 && w.kw > 100],
  ['bilet', 110, 'sprawdz', w => Math.abs(w.kw - 200) < 0.01], ['bilet', 60, 'sprawdz', w => w.kw > 100 && w.kw < 60 * 12 * 0.2],
  // N260b: kino – bilety miesięcznie → te same seanse w Kinową Środę (20,90 zł zamiast 35,90 zł); poza sumą – zależy od tego, czy możesz chodzić w środy
  ['kino', 71.8, 'sprawdz', w => Math.abs(w.kw - 360) < 0.01], ['kino', 35.9, 'sprawdz', w => Math.abs(w.kw - 180) < 0.01]
];
let pominiete = 0;
for (const [id, x, stan, spr] of PRZYPADKI) {
  const m = M(id);
  if (!m) { pominiete++; continue; }   // pozycja po terminie (np. abonament RTV po 25.01, ulga na internet po 30.04) – nie ma czego sprawdzać
  const w = R.policz(m, x), t = R.tekst(m, w);
  ok(!stan || w.stan === stan, `${id} ${x}: stan „${w.stan}”, oczekiwany „${stan}”`);
  ok(!spr || spr(w), `${id} ${x}: zła kwota ${JSON.stringify(w)}`);
  ok(!/\{|\}|NaN|undefined|null/.test(t.h + t.rada + t.war + t.link), `${id} ${x}: niewypełnione zdanie – ${t.h} | ${t.rada} | ${t.war} | ${t.link}`);
  ok(w.stan !== 'rada' || (m.sum && /^Możesz płacić ok\. [\d\s,]+zł rocznie mniej$/.test(t.h)), `${id} ${x}: nagłówek porady – „${t.h}”`);
  ok(w.stan !== 'dobrze' || t.h === 'Płacisz dobrze, nic nie zmieniaj.', `${id} ${x}: nagłówek „dobrze” – „${t.h}”`);
}
// suma: tylko pozycje „rada”
{ const W = [['telefon', 45], ['muzyka', 26.99], ['silownia', 139.95]].filter(([id]) => M(id)).map(([id, x]) => R.policz(M(id), x));
  const s = R.podsumuj(W); ok(s.suma === Math.round(W.filter(w => w.stan === 'rada').reduce((a, w) => a + w.kw, 0)), 'suma liczy pozycje spoza „rada”'); }

// ---------- A3. wpisana kwota ----------
[['162', 162], ['162,50', 162.5], ['162.5', 162.5], ['1 200', 1200], [' 45 zł ', 45], ['abc', NaN], ['-5', NaN], ['12,345', NaN], ['', NaN], ['1e5', NaN]]
  .forEach(([t, w]) => { const x = R.num(t); ok(isNaN(w) ? isNaN(x) : x === w, `num(„${t}”) = ${x}, oczekiwane ${w}`); });

// ---------- A4. „ceny od tego czasu” ----------
{ const m = { okres: 12, skala: 'przy Twoim rachunku', c: [{ id: 'prad', n: 'Prąd', r: 'm', h: [['2026-11-01', 1.0], ['2026-12-10', 0.9]] }] };
  const z = R.zmiany(m, 100, '2026-11-15');
  ok(z.length === 1 && /^Prąd potaniał o 10% – przy Twoim rachunku to ok\. 120.zł rocznie mniej\.$/.test(z[0].t) && !z[0].gora, 'zmiana ceny prądu: ' + JSON.stringify(z));
  ok(R.zmiany(m, 100, '2026-12-10').length === 0, 'cena bez zmian od zapisu, a jest zdanie');
  const s = { okres: 12, c: [{ id: 'netflix', n: 'Netflix', r: 'm', h: [['2026-11-01', 33], ['2026-12-01', 37]] }] };
  const y = R.zmiany(s, 80, '2026-10-01');   // zapis sprzed pierwszego odczytu → najstarsza znana cena
  ok(y.length === 1 && /^Netflix podrożał o 4.zł miesięcznie – w roku to 48.zł więcej\.$/.test(y[0].t) && y[0].gora, 'zmiana ceny serwisu: ' + JSON.stringify(y)); }

// ---------- A5. strona z budowy (bez JS): treść, prostota ----------
const PLIK = path.join(KOR, 'moje-rachunki', 'index.html');
ok(fs.existsSync(PLIK), 'brak moje-rachunki/index.html – uruchom node zbuduj.js');
if (fs.existsSync(PLIK)) {
  const h = fs.readFileSync(PLIK, 'utf8'), t = tekst((/<body[^>]*>([\s\S]*)<\/body>/.exec(h) || [, ''])[1]);
  const pyt = tekst((/<p class="pyt">([\s\S]*?)<\/p>/.exec(h) || [, ''])[1]).trim();
  ok(pyt.length > 20 && pyt.length <= 150, `pytanie pod tytułem: ${pyt.length} znaków (max 150)`);
  ok((h.match(/<h1/g) || []).length === 1, 'ma być dokładnie jeden nagłówek H1');
  poz.forEach(p => {
    ok(h.includes(`class="mr-k" data-id="${p.M.id}"`) && h.includes(`id="i-${p.M.id}"`), `${p.M.id}: brak kafelka albo pola`);
    ok(new RegExp(`<li data-poz="${p.M.id}">[\\s\\S]*?Przykład: `).test(h), `${p.M.id}: brak na liście „Co porównujemy” (treść bez JS)`);
  });
  ok((h.match(/<li data-poz="[^"]+">[\s\S]*?<a href="\/kalkulatory\//g) || []).length >= 3, 'lista „Co porównujemy” ma mieć co najmniej 3 linki do kalkulatorów');
  [/\bWLTP\b/, /\bSCOP\b/, /\bRRSO\b/, /\bBNPL\b/, /\bmedian/i, /\bVAT\b/, /\bnetto\b/i, /\bbrutto\b/i, /\bakcyz/i, /\bkWh\b/].forEach(re => ok(!re.test(t), `żargon na stronie: ${re.source.replace(/\\b/g, '')}`));
  ok(/niczego nie wysyłamy/i.test(t) && /nie przenosi się na inne/i.test(t), 'brak informacji o prywatności (nic nie wysyłamy / nie przenosi się między urządzeniami)');
  ok(!/afili|partner=|utm_/i.test(h), 'link partnerski / znacznik kampanii na stronie');
  ok(/To nie jest porada finansowa ani prawna/.test(t), 'brak zastrzeżenia „to nie jest porada”');
  let D = null; try { D = JSON.parse((/<script type="application\/json" id="mr-dane">([\s\S]*?)<\/script>/.exec(h) || [])[1]); } catch (e) { }
  ok(D && Array.isArray(D.p) && D.p.length === poz.length, 'dane strony (#mr-dane) nie zgadzają się z modelem – przebuduj stronę');
}

// ---------- B. przeglądarka: telefon 375 × 667 ----------
async function przegladarka() {
  let chromium; try { ({ chromium } = require('playwright')); } catch (e) { console.log('Brak modułu playwright – część w przeglądarce pominięta.'); return; }
  const http = require('http');
  const MIME = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.json': 'application/json', '.svg': 'image/svg+xml', '.png': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp', '.woff2': 'font/woff2', '.webmanifest': 'application/manifest+json' };
  // serwer testowy; ZMIANA = podmiana historii cen w danych strony (udajemy, że prąd potaniał po dacie zapisu)
  let ZMIANA = false;
  const srv = http.createServer((q, r) => {
    let f = path.join(KOR, decodeURIComponent(q.url.split('?')[0])); if (!f.startsWith(KOR)) { r.writeHead(403).end(); return; }
    if (fs.existsSync(f) && fs.statSync(f).isDirectory()) f = path.join(f, 'index.html');
    if (!fs.existsSync(f)) { r.writeHead(404); r.end(); return; }
    r.writeHead(200, { 'Content-Type': MIME[path.extname(f)] || 'application/octet-stream' });
    if (ZMIANA && f === PLIK) {
      r.end(fs.readFileSync(f, 'utf8').replace(/(<script type="application\/json" id="mr-dane">)([\s\S]*?)(<\/script>)/, (_, a, j, z) => {
        const D = JSON.parse(j); D.p.forEach(m => { if (m.id === 'prad') m.c = [{ id: 'prad', n: 'Prąd', r: 'm', h: [['2026-01-01', 1.0], [dzis, 0.9]] }]; });
        return a + JSON.stringify(D).replace(/</g, '\\u003c') + z; }));
    } else fs.createReadStream(f).pipe(r);
  });
  await new Promise(r => srv.listen(0, '127.0.0.1', r));
  const baza = `http://127.0.0.1:${srv.address().port}`, URL_ = baza + '/moje-rachunki/?nieliczmnie=cicho&test=1';
  const b = await chromium.launch();
  const ctx = await b.newContext({ viewport: { width: 375, height: 667 }, isMobile: true, hasTouch: true, reducedMotion: 'reduce', deviceScaleFactor: ZRZUTY ? 2 : 1 });
  const p = await ctx.newPage(), adresy = [], bledyJs = [];
  p.on('request', q => adresy.push(q.method() + ' ' + q.url() + (q.postData() ? ' ' + q.postData() : '')));
  p.on('pageerror', e => bledyJs.push(String(e)));
  const zrzut = async n => { if (ZRZUTY) { fs.mkdirSync(ZRZUTY, { recursive: true }); await p.screenshot({ path: path.join(ZRZUTY, n + '.jpg'), type: 'jpeg', quality: 62 }); } };
  const zapis = () => p.evaluate(() => { const o = {}; for (let i = 0; i < localStorage.length; i++) { const k = localStorage.key(i); o[k] = localStorage.getItem(k); } return o; });
  const wpisz = async (id, t) => { if (await p.getAttribute(`.mr-k[data-id="${id}"]`, 'aria-pressed') !== 'true') await p.click(`.mr-k[data-id="${id}"]`); await p.fill('#i-' + id, t); };
  const suma = async () => (await p.textContent('#mr-zd b').catch(() => '') || '').replace(/[^\d]/g, '');
  const oczek = lista => String(R.podsumuj(lista.map(([id, x]) => R.policz(M(id), x))).suma);
  // N375b: przy błędzie „wystaje w bok” – które elementy wychodzą poza 375 px (do logu Actions)
  const wystaje = async opis => { const w = await p.evaluate(() => document.documentElement.scrollWidth); if (w <= 375) return true;
    const kto = await p.evaluate(() => [...document.querySelectorAll('body *')].filter(e => e.getClientRects().length && e.getBoundingClientRect().right > 375.5).slice(-8).map(e => `${e.tagName.toLowerCase()}${e.id ? '#' + e.id : ''}${e.className && typeof e.className === 'string' ? '.' + e.className.trim().split(/\s+/).join('.') : ''} prawa=${Math.round(e.getBoundingClientRect().right)} „${(e.textContent || '').trim().slice(0, 40)}”`));
    console.log(`  ${opis}: scrollWidth=${w}; wystają: ${kto.join(' | ') || '(brak elementu – pseudo-element / cień?)'}`); return false; };
  try {
    // 1. wejście: kafelki są, wyniku jeszcze nie ma, nic nie zapisano
    await p.goto(URL_, { waitUntil: 'load' });
    ok(await p.isVisible('#mr-wyb') && (await p.$$('.mr-k')).length === poz.length, 'kafelki „Co płacisz?” niewidoczne albo w złej liczbie');
    ok(!(await p.isVisible('#mr-wynik')) && !(await p.isVisible('#mr-zapis')), 'wynik / zapis widoczny przed wpisaniem czegokolwiek');
    ok(await wystaje('wejście'), 'strona wystaje w bok (375 px)');
    ok(await p.evaluate(() => [...document.querySelectorAll('.mr-k')].every(k => { const r = k.getBoundingClientRect(); return r.width >= 44 && r.height >= 44; })), 'kafelek mniejszy niż 44 × 44 px (palec)');
    // 2. jedna kwota → wynik od razu; bez kliknięcia „Zapisz” pamięć przeglądarki pusta
    await wpisz('telefon', '45');
    ok(await suma() === oczek([['telefon', 45]]), `telefon 45: na górze ${await suma()}, oczekiwane ${oczek([['telefon', 45]])}`);
    ok(/^Możesz płacić ok\. .*zł rocznie mniej$/.test((await p.textContent('#w-telefon .mr-h')).trim()), 'telefon 45: brak nagłówka z kwotą');
    ok((await p.$$('#w-telefon .rk-l a')).length === 2, 'telefon: mają być 2 linki (porównaj oferty + dodaj do mojej listy)');
    ok(Object.keys(await zapis()).length === 0, 'zapis w przeglądarce BEZ kliknięcia „Zapisz”: ' + JSON.stringify(await zapis()));
    // 3. kolejne pozycje, błędny wpis, „płacisz dobrze”, pozycja poza sumą
    await wpisz('prad', '162'); await wpisz('seriale', '117,48'); await wpisz('muzyka', '26,99');
    const L = [['telefon', 45], ['prad', 162], ['seriale', 117.48], ['muzyka', 26.99]];
    ok(await suma() === oczek(L), `4 pozycje: na górze ${await suma()}, oczekiwane ${oczek(L)}`);
    ok(/Warto sprawdzić/.test(await p.textContent('#w-muzyka .mr-h')) && /Nie wliczamy/.test(await p.textContent('#mr-zp')), 'muzyka ma być „Warto sprawdzić” i poza sumą (z dopiskiem na górze)');
    await p.fill('#i-prad', 'sto'); ok(await p.isVisible('#w-prad .mr-zle') && await suma() === oczek(L.filter(x => x[0] !== 'prad')), 'błędny wpis ma dać komunikat i nie liczyć się do sumy');
    await p.fill('#i-prad', '40'); ok((await p.textContent('#w-prad .mr-h')).trim() === 'Płacisz dobrze, nic nie zmieniaj.', 'prąd 40 zł: ma być „Płacisz dobrze, nic nie zmieniaj.”');
    await p.fill('#i-prad', '162');
    // kwota wyniku na pierwszym ekranie telefonu
    await p.evaluate(() => window.scrollTo(0, 0)); await p.waitForTimeout(350);
    const dol = await p.evaluate(() => Math.round(document.querySelector('#mr-zd b').getBoundingClientRect().bottom));
    ok(dol <= 640, `kwota wyniku kończy się na ${dol} px (max 640 przy 375 × 667)`);
    ok(await wystaje('wyniki'), 'strona z wynikami wystaje w bok');
    console.log(`  ekran moje-rachunki: kwota do ${dol} px`);
    await zrzut('1_wynik');
    await p.evaluate(() => document.getElementById('p-telefon').scrollIntoView({ block: 'start' })); await p.evaluate(() => window.scrollBy(0, -8)); await p.waitForTimeout(350); await zrzut('2_pozycje');
    // 4. link do kalkulatora: liczby po „#”
    const href = await p.getAttribute('#w-prad .rk-l a', 'href');
    ok(/^\/kalkulatory\/g12\/#k=\d+$/.test(href), 'prąd: link do kalkulatora bez liczb po „#” – ' + href);
    // 5. zapis po kliknięciu
    // N408: „Zapisz obrazek” nie może nic zapisać w pamięci przeglądarki; zapis klika PRAWDZIWY, widoczny przycisk po napisie (nie po id)
    const dup = await p.evaluate(() => { const w = {}; document.querySelectorAll('[id]').forEach(e => { w[e.id] = (w[e.id] || 0) + 1; }); return Object.keys(w).filter(k => w[k] > 1); });
    ok(!dup.length, 'powtórzone id na stronie: ' + dup.join(', '));
    await p.evaluate(() => document.getElementById('mr-zap').click()); await p.waitForTimeout(300);
    ok(Object.keys(await zapis()).length === 0, '„Zapisz obrazek” zapisał kwoty bez zgody: ' + JSON.stringify(await zapis()));
    await p.locator('button:visible', { hasText: 'Zapisz moje rachunki' }).click();
    const z = await zapis(), j = JSON.parse(z.ile_rachunki_v1 || 'null');
    ok(j && j.d === dzis && j.r.telefon === 45 && j.r.prad === 162 && j.r.seriale === 117.48 && j.r.muzyka === 26.99 && String(j.s) === oczek(L) && Object.keys(z).length === 1, 'zapis po kliknięciu: ' + JSON.stringify(z));
    ok(/Zapisano na tym urządzeniu/.test(await p.textContent('#mr-msg')) && await p.isVisible('#mr-us'), 'brak potwierdzenia zapisu / przycisku „Usuń zapisane”');
    // 6. odświeżenie: kwoty wracają, „Twoje rachunki z …”
    await p.reload({ waitUntil: 'load' });
    ok(await p.inputValue('#i-seriale') === '117,48' && await suma() === oczek(L), 'po odświeżeniu kwoty / suma nie wróciły');
    ok(new RegExp('Twoje rachunki z ' + dzis.slice(8) + '\\.' + dzis.slice(5, 7) + '\\.' + dzis.slice(0, 4)).test(await p.textContent('#mr-powrot')), 'po odświeżeniu brak „Twoje rachunki z [data]”');
    // 7. powrót po czasie: zapis sprzed zmiany ceny → zdanie o zmianie ze skutkiem w zł dla TEGO rachunku
    await p.evaluate(() => { const j = JSON.parse(localStorage.getItem('ile_rachunki_v1')); j.d = '2026-06-01'; j.s = j.s + 50; localStorage.setItem('ile_rachunki_v1', JSON.stringify(j)); });
    ZMIANA = true; await p.reload({ waitUntil: 'load' }); ZMIANA = false;
    const pw = (await p.textContent('#mr-powrot')).replace(/ /g, ' ');
    ok(/Twoje rachunki z 01\.06\.2026\. Ceny od tego czasu:/.test(pw) && /Prąd potaniał o 10% – przy Twoim rachunku to ok\. 194 zł rocznie mniej\./.test(pw) && /Wtedy wychodziło ok\./.test(pw), 'powrót: brak zdania o zmianie ceny – ' + pw);
    await p.evaluate(() => window.scrollTo(0, 0)); await p.waitForTimeout(350); await zrzut('3_powrot');
    // 8. usuń zapisane: zapis znika, formularz pusty; po odświeżeniu też
    await p.evaluate(() => document.getElementById('mr-us').scrollIntoView({ block: 'center' }));
    await p.click('#mr-us');
    ok(Object.keys(await zapis()).length === 0 && !(await p.isVisible('#mr-wynik')) && await p.inputValue('#i-telefon') === '', '„Usuń zapisane” nie wyczyściło zapisu / formularza');
    ok(/Usunięto zapisane rachunki/.test(await p.textContent('#mr-msg')), 'brak potwierdzenia usunięcia');
    await p.reload({ waitUntil: 'load' });
    ok(!(await p.isVisible('#mr-wynik')) && !(await p.isVisible('#mr-powrot')) && Object.keys(await zapis()).length === 0, 'po usunięciu i odświeżeniu coś zostało');
    // 9. prywatność: żadna wpisana liczba w adresach ani treści zapytań
    const wyciek = adresy.filter(a => /117[,.%]|26[,.%]2?C?99|=45\b|=162\b/.test(a));
    ok(!wyciek.length, 'wpisane kwoty w zapytaniach sieciowych: ' + wyciek.join(' | '));
    ok(adresy.every(a => a.startsWith('GET ' + baza + '/')), 'zapytanie poza własną stronę: ' + adresy.filter(a => !a.startsWith('GET ' + baza + '/')).join(' | '));
    // 10. kalkulator z liczbą po „#”: pole wypełnione, „#” znika z adresu, wynik ten sam co na „Moich rachunkach”
    const kwh = /#k=(\d+)/.exec(href)[1];
    await p.goto(baza + href.replace('#', '?nieliczmnie=cicho&test=1#'), { waitUntil: 'load' }); await p.waitForTimeout(900);
    ok(await p.inputValue('#f_k') === kwh && await p.evaluate(() => location.hash) === '', `kalkulator G12: pole ${await p.inputValue('#f_k')} (oczekiwane ${kwh}), hash „${await p.evaluate(() => location.hash)}”`);
    const kalk = ((await p.textContent('#kw').catch(() => '')) || '').replace(/[^\d]/g, ''), u = String(Math.round(R.policz(M('prad'), 162).kw));
    ok(Math.abs(+kalk - +u) <= 1, `kalkulator G12 pokazuje ${kalk} zł, „Moje rachunki” ${u} zł`);
    ok(!bledyJs.length, 'błędy JavaScript: ' + bledyJs.join(' | '));
  } catch (e) { bledy.push('przeglądarka: ' + (e.stack || e)); }
  await b.close(); srv.close();
}

(async () => {
  if (!arg.includes('--bez-przegladarki')) await przegladarka();
  bledy.forEach(x => console.log('BŁĄD  ' + x));
  console.log(`\nMoje rachunki: ${poz.length} pozycji (${poz.map(p => p.M.id).join(', ')}), sprawdzeń: ${ile}${pominiete ? `, pominięte przypadki pozycji po terminie: ${pominiete}` : ''}, błędów: ${bledy.length}`);
  process.exit(bledy.length ? 1 : 0);
})();
