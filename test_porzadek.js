#!/usr/bin/env node
// Ile Naprawdę – kontrola porządku strony (N234, N244). Uruchom po budowie:  node test_porzadek.js [--cicho] [--tabela]
// Czyta WYNIK budowy (pliki HTML, sitemap.xml) i mapę działów mapa_strony.json – niczego nie zmienia, bez sieci.
// BŁĄD (kod wyjścia 1):
//  • strona bez działu w mapa_strony.json (albo w dwóch), przekierowanie spoza listy „przekierowania”, przekierowanie na nieistniejący adres;
//  • martwy link wewnętrzny; strona z sitemap bez wejścia z nawigacji (główna, menu, strony działów, kategorie) albo dalej niż 3 kliknięcia od głównej;
//  • strona-sierota (do indeksu, a żadna inna strona do niej nie linkuje);
//  • menu: inne na którejś stronie (pozycje, kolejność, nazwy), > 6 pozycji (N359; N409: „W okolicy” zamiast „O nas”), brak menu na stronie (N244: także na głównej),
//    podświetlona pozycja na głównej, kafelki działów na głównej (N244: usunięte – menu jak wszędzie);
//  • stopka: inna na którejś stronie (także na głównej);
//  • okruszki: brak na podstronie, nie zaczynają się od „Start” (/), ostatnia pozycja nie jest bieżącą stroną;
//  • tytuł strony dwa razy (baner = H1);
//  • strona główna: ten sam link więcej niż raz, zamiar z mapa_strony.json → zamiary dalej niż „max” kliknięć;
//  • N234b: pasek sezonu – więcej niż 4 przyciski, kwoty/opisy w pasku, nazwa przycisku > 3 słów;
//    pierwszy ekran telefonu (375 × 667, Playwright): nagłówek z menu (N244), „Czego szukasz?” i pasek sezonu (gdy jest)
//    muszą być widoczne bez przewijania (bez Playwrighta ten punkt jest pomijany z uwagą; w workflow Playwright jest).
//  • N384: wewnętrzny dopisek w tekście dla ludzi („zrzuty od Pawła”, „Cowork”, „(N123)”) – strony, llms.txt, dane/*.json (bez pól „_…” i „n”).
// Opis: fabryka docs/MAPA_STRONY.md, docs/OPERACJE.md → „Porządek strony”.
'use strict';
const fs = require('fs'), path = require('path');
const arg = process.argv.slice(2), CICHO = arg.includes('--cicho'), TABELA = arg.includes('--tabela');
const ORIGIN = 'https://ilenaprawde.pl';
const MAPA = JSON.parse(fs.readFileSync('mapa_strony.json', 'utf8'));
const bledy = [], uwagi = [];
const blad = (u, t) => bledy.push(`${u}  ${t}`), uwaga = (u, t) => uwagi.push(`${u}  ${t}`);
const odk = s => String(s).replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&nbsp;/g, ' ').replace(/&amp;/g, '&');
const tekst = h => odk(String(h).replace(/<script[\s\S]*?<\/script>|<style[\s\S]*?<\/style>/g, ' ').replace(/<[^>]+>/g, ' ')).replace(/\s+/g, ' ').trim();
const norm = t => t.toLowerCase().replace(/[^a-ząćęłńóśźż0-9]+/g, ' ').trim();

// ---------- pliki → adresy ----------
const POMIN_K = new Set(['.git', '.github', 'node_modules', 'strony_zrodlo', 'fonts', 'img', 'thumbs', 'dane']);
const strony = {};
(function idz(kat) {
  for (const e of fs.readdirSync(kat, { withFileTypes: true })) {
    if (e.isDirectory()) { if (!POMIN_K.has(e.name)) idz(path.join(kat, e.name)); continue; }
    if (!e.name.endsWith('.html')) continue;
    const p = path.join(kat, e.name).replace(/\\/g, '/').replace(/^\.\//, '');
    const u = '/' + (e.name === 'index.html' ? p.slice(0, -10) : p);
    strony[u === '/index.html' ? '/' : u] = { plik: p };
  }
})('.');
const istnieje = u => { const p = decodeURI(u.split(/[?#]/)[0]); if (p.endsWith('/')) return !!strony[p] || fs.existsSync('.' + p + 'index.html'); return fs.existsSync('.' + p) || !!strony[p + '/']; };
const pasuje = (u, wz) => wz.some(w => new RegExp(w).test(u));
const pomin = u => pasuje(u, MAPA.pomin || []);
// N259: strony techniczne (np. /osadz/<id>/ – kalkulator do wklejenia w ramce): bez menu, stopki i okruszków, ale noindex, poza sitemap, canonical na istniejącą stronę
const tech = u => pasuje(u, (MAPA.techniczne || []).map(t => t.wzor));

for (const [u, s] of Object.entries(strony)) {
  const h = fs.readFileSync(s.plik, 'utf8');
  s.h = h;
  s.przekier = /http-equiv="refresh"/.test(h);
  s.noindex = /<meta name="robots" content="[^"]*noindex/.test(h);
  s.cel = s.przekier ? ((/http-equiv="refresh" content="0;\s*url=([^"]+)"/.exec(h) || [])[1] || null) : null;
  const body = (/<body[^>]*>([\s\S]*)<\/body>/.exec(h) || [, ''])[1];
  s.body = body;
  s.linkiPelne = [...body.matchAll(/<a\b[^>]*\bhref="([^"]+)"/g)].map(m => odk(m[1]));
  s.linki = [...new Set(s.linkiPelne.filter(x => x.startsWith('/') && !x.startsWith('//')).map(x => x.split(/[?#]/)[0]))];
  if (/<nav class="pmenu"/.test(body) && !/<div class="pmw"><nav class="pmenu"/.test(body)) blad(u, 'N265: menu poza lepkim blokiem .pmw');
  s.menu = (/<nav class="pmenu"[^>]*>([\s\S]*?)<\/nav>/.exec(body) || [])[1] || null;
  s.stopka = ((/<footer class="pstop">[\s\S]*?<\/footer>/.exec(body) || [''])[0] + ((/<div class="stopka">[\s\S]*?<\/div>/.exec(body) || [''])[0]));
  s.okr = (/<nav class="okr"[^>]*>([\s\S]*?)<\/nav>/.exec(body) || [])[1] || null;
  s.h1 = [...body.matchAll(/<h1[^>]*>([\s\S]*?)<\/h1>/g)].map(m => tekst(m[1]));
  s.baner = tekst((/<p class="bh1">([\s\S]*?)<\/p>/.exec(body) || [, ''])[1]);
}
let mapaSt = [];
try { mapaSt = [...fs.readFileSync('sitemap.xml', 'utf8').matchAll(/<loc>([^<]+)<\/loc>/g)].map(m => m[1].slice(ORIGIN.length)); } catch (e) { blad('/sitemap.xml', 'brak pliku'); }
const tresc = Object.keys(strony).filter(u => !strony[u].przekier && !pomin(u) && !tech(u));   // strony z treścią
for (const u of Object.keys(strony).filter(x => tech(x) && !strony[x].przekier)) {   // N259 (N399: po włączeniu „W okolicy” dawna próba = przekierowanie)
  const s = strony[u], can = (/<link rel="canonical" href="([^"]+)"/.exec(s.h) || [])[1] || '';
  if (!s.noindex) blad(u, 'strona techniczna bez noindex');
  if (mapaSt.includes(u)) blad(u, 'strona techniczna w sitemap');
  if (!can.startsWith(ORIGIN + '/') || !istnieje(can.slice(ORIGIN.length))) blad(u, `strona techniczna: canonical na nieistniejący adres (${can || 'brak'})`);
  if (/<script[^>]+src="(?:https?:)?\/\//.test(s.h)) blad(u, 'strona techniczna: skrypt spoza ilenaprawde.pl');
  const cel = (MAPA.techniczne.find(z => z.cel && new RegExp(z.wzor).test(u)) || { cel: '/kalkulatory/' }).cel;   // N410: ramka „Co robić w okolicy” prowadzi do /weekend/
  if (!s.linkiPelne.some(l => l.startsWith(ORIGIN + cel) || l.startsWith(cel))) blad(u, `strona techniczna: brak linku do pełnej strony (${cel})`);
  const wejscie = Object.values(strony).some(x => x !== s && !x.plik.startsWith('proba/') && x.linki.includes(u)), bezLinkow = MAPA.techniczne.some(z => z.bez_linkow && new RegExp(z.wzor).test(u));   // N397: próba układu – celowo bez linków
  if (bezLinkow ? wejscie : !wejscie) blad(u, bezLinkow ? 'strona próby: jest do niej link ze strony' : 'strona techniczna: żadna strona do niej nie linkuje');
}
const podstrony = tresc.filter(u => u !== '/');
// N399: przełącznik „W okolicy”; kopie = stare adresy, które otwierają tę samą listę (canonical na adres kanoniczny z sitemap, bez linków ze strony)
const OKOL = require('./strony_weekend.js').OKOL(), kopia = u => OKOL && pasuje(u, (MAPA.kopie || []).map(k => k.wzor));
MAPA.zamiary = MAPA.zamiary.filter(z => !z.gdy || (z.gdy === 'w_okolicy') === OKOL);
tresc.filter(kopia).forEach(u => { const c = (/<link rel="canonical" href="([^"]+)"/.exec(strony[u].h) || [])[1] || '', k = '/weekend/' + u.slice('/w-tygodniu/'.length); if (c !== ORIGIN + k || !mapaSt.includes(k) || mapaSt.includes(u)) blad(u, `kopia: canonical ma być ${k} (z sitemap), a sama kopia poza sitemap`); });

// ---------- 1. każda strona w jednym dziale; przekierowania tylko z listy, cel istnieje ----------
const dzialStrony = {};
for (const u of tresc) {
  const d = MAPA.dzialy.filter(x => pasuje(u, x.strony));
  if (d.length !== 1) blad(u, d.length ? `strona w ${d.length} działach: ${d.map(x => x.id).join(', ')}` : 'strona bez działu w mapa_strony.json (dopisz dział, potem MAPA_STRONY.md w fabryce)');
  else dzialStrony[u] = d[0].id;
}
for (const [u, s] of Object.entries(strony)) if (s.przekier) {
  if (!pasuje(u, MAPA.przekierowania.map(p => p.wzor))) blad(u, 'przekierowanie spoza listy „przekierowania” w mapa_strony.json');
  if (!s.noindex) blad(u, 'przekierowanie bez noindex');
  if (s.cel && s.cel.startsWith('/') && !istnieje(s.cel)) blad(u, `przekierowanie na nieistniejący adres ${s.cel}`);
}

// ---------- 2. martwe linki ----------
for (const [u, s] of Object.entries(strony)) s.linki.forEach(l => { if (!istnieje(l)) blad(u, `martwy link: ${l}`); });

// ---------- 3. menu: jedno, takie samo na każdej stronie (N244: także na głównej, bez podświetlenia), ≤ 6 pozycji (N359) ----------
const menuNorm = m => m.replace(/ aria-current="page"/g, '');
const wzorMenu = strony['/kalkulatory/'] && strony['/kalkulatory/'].menu;
if (!wzorMenu) blad('/kalkulatory/', 'brak menu (wzór do porównania)');
else {
  const poz = [...wzorMenu.matchAll(/<a\b[^>]*href="([^"]+)"[^>]*>[\s\S]*?<span>([^<]+)<\/span><\/a>/g)].map(m => [m[1], odk(m[2])]);
  if (poz.length > 6) blad('menu', `${poz.length} pozycji (max 6 – na telefonie 2 rzędy po 3, N359)`);
  MENU = poz;
  for (const u of tresc) {
    const s = strony[u];
    if (!s.menu) { blad(u, u === '/' ? 'brak menu na stronie głównej (N244: menu jak na podstronach)' : 'brak menu na podstronie'); continue; }
    if (menuNorm(s.menu) !== menuNorm(wzorMenu)) blad(u, 'menu inne niż na pozostałych stronach (pozycje/kolejność/nazwy)');
    if ((s.menu.match(/aria-current="page"/g) || []).length > 1) blad(u, 'menu: więcej niż jedna aktywna pozycja');
  }
  if (strony['/'] && strony['/'].menu && /aria-current/.test(strony['/'].menu)) blad('/', 'menu na głównej: podświetlona pozycja (na Start żadna)');
  if (strony['/'] && /class="(wejscia|wej)[ "]/.test(strony['/'].body)) blad('/', 'kafelki działów na głównej – usunięte w N244 (menu jak wszędzie)');
}
var MENU;

// ---------- 4. stopka: identyczna na każdej stronie (z główną) ----------
const stopkaW = strony['/'] && strony['/'].stopka;
if (!stopkaW) blad('/', 'brak stopki');
for (const u of tresc) if (strony[u].stopka !== stopkaW) blad(u, 'stopka inna niż na stronie głównej');

// ---------- 5. okruszki: Start › Dział › Strona ----------
for (const u of podstrony) {
  const o = strony[u].okr;
  if (!o) { blad(u, 'brak okruszków (Start › Dział › Strona)'); continue; }
  if (!/^<a href="\/">Start<\/a>/.test(o)) blad(u, 'okruszki nie zaczynają się od „Start” (link do /)');
  if (!/<span aria-current="page">[^<]+<\/span>$/.test(o.trim())) blad(u, 'okruszki: ostatnia pozycja to nie bieżąca strona');
  [...o.matchAll(/href="([^"]+)"/g)].forEach(m => { if (!istnieje(m[1])) blad(u, 'okruszki: martwy link ' + m[1]); });
}

// ---------- 6. jeden tytuł strony (baner ≠ H1) ----------
for (const u of tresc) { const s = strony[u]; if (s.baner && s.h1[0] && norm(s.baner) === norm(s.h1[0])) blad(u, `tytuł dwa razy: baner = H1 („${s.h1[0]}”)`); }

// ---------- 7. wejścia: każda strona z sitemap osiągalna z nawigacji (≤ 3 kliknięcia), bez sierot ----------
const gl = {};   // głębokość od strony głównej (liczba kliknięć)
{
  let fala = ['/']; gl['/'] = 0;
  for (let d = 1; d <= 4 && fala.length; d++) {
    const nast = [];
    fala.forEach(u => (strony[u] ? strony[u].linki : []).forEach(l => { const k = strony[l] && strony[l].przekier && strony[l].cel ? strony[l].cel.split(/[?#]/)[0] : l; if (gl[k] == null && strony[k]) { gl[k] = d; nast.push(k); } }));
    fala = nast;
  }
}
const wchodzace = {}; for (const [u, s] of Object.entries(strony)) if (!s.przekier) s.linki.forEach(l => { if (l !== u) (wchodzace[l] = wchodzace[l] || new Set()).add(u); });
for (const u of mapaSt) {
  if (!strony[u]) { blad(u, 'w sitemap, a nie ma pliku'); continue; }
  if (u === '/') continue;
  if (!wchodzace[u] || !wchodzace[u].size) blad(u, 'strona-sierota: żadna strona do niej nie linkuje');
  if (gl[u] == null || gl[u] > 3) blad(u, `za daleko od strony głównej (${gl[u] == null ? 'nieosiągalna' : gl[u] + ' kliknięcia'}; max 3)`);
}
// strony z treścią poza sitemap (noindex) – też muszą mieć wejście (np. tygodnik próbny), oprócz 404
for (const u of tresc) if (u !== '/' && u !== '/404.html' && !kopia(u) && !mapaSt.includes(u) && (!wchodzace[u] || !wchodzace[u].size)) blad(u, 'strona bez żadnego linku do niej (poza sitemap) – usuń albo przekieruj');

// ---------- 8. strona główna: link najwyżej raz, zamiary ≤ max kliknięć ----------
if (strony['/']) {
  const ile = {}; strony['/'].linkiPelne.filter(x => x.startsWith('/') && !x.startsWith('//')).forEach(l => { ile[l] = (ile[l] || 0) + 1; });
  Object.entries(ile).filter(([, n]) => n > 1).forEach(([l, n]) => blad('/', `ten sam link ${n} razy na stronie głównej: ${l}`));
  // każda pozycja menu (podstron) ma na głównej dokładnie jedno wejście
  (MENU || []).forEach(([u, n]) => { if (!ile[u]) blad('/', `brak wejścia do „${n}” (${u}) na stronie głównej`); });
}
const TAB = [];
for (const z of MAPA.zamiary) {
  const d = gl[z.cel];
  TAB.push([z.zamiar, z.droga, d == null ? '—' : d]);
  if (d == null) blad('/', `zamiar „${z.zamiar}”: ${z.cel} nieosiągalny ze strony głównej`);
  else if (d > z.max) blad('/', `zamiar „${z.zamiar}”: ${d} kliknięcia do ${z.cel} (max ${z.max})`);
}
// film → kalkulator: każdy odcinek na /odcinki/ prowadzi do kalkulatora (2. kliknięcie)
if (strony['/odcinki/']) { const k = strony['/odcinki/'].h.match(/class="oc-main" href="\/kalkulatory\//g) || []; if (!k.length) blad('/odcinki/', 'odcinki bez linku do kalkulatora'); }

// ---------- 9. N234b: pasek sezonu (statycznie) ----------
if (strony['/']) {
  const pas = (/<section class="card sezon-pasek"[\s\S]*?<\/section>/.exec(strony['/'].body) || [])[0];
  if (/class="card sezon[ "]/.test(strony['/'].body)) blad('/', 'stary duży blok sezonu na głównej – ma być niski pasek (sezon-pasek)');
  if (pas) {
    const przyc = [...pas.matchAll(/<a class="sz-c[^"]*" href="[^"]+">[\s\S]*?<span>([^<]+)<\/span><\/a>/g)].map(m => odk(m[1]));
    if (przyc.length > 4) blad('/', `pasek sezonu: ${przyc.length} przycisków (max 4)`);
    przyc.forEach(n => { if (n.split(/\s+/).length > 3) blad('/', `pasek sezonu: za długa nazwa „${n}” (1–2 słowa)`); });
    if (/zł|<small|<p\b/.test(pas)) blad('/', 'pasek sezonu: kwoty albo opisy w pasku (ma być tytuł + przyciski)');
  }
}

// ---------- 10. N234b: pierwszy ekran telefonu (375 × 667) ----------
async function pierwszyEkran() {
  let chromium; try { ({ chromium } = require('playwright')); } catch (e) { uwaga('/', 'brak modułu playwright – pomiar pierwszego ekranu telefonu pominięty'); return; }
  const http = require('http'), KOR = process.cwd();
  const MIME = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.svg': 'image/svg+xml', '.png': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp', '.woff2': 'font/woff2' };
  const srv = http.createServer((q, r) => { let f = path.join(KOR, decodeURIComponent(q.url.split('?')[0])); if (!f.startsWith(KOR)) { r.writeHead(403).end(); return; }
    if (fs.existsSync(f) && fs.statSync(f).isDirectory()) f = path.join(f, 'index.html'); if (!fs.existsSync(f)) { r.writeHead(404).end(); return; }
    r.writeHead(200, { 'content-type': MIME[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(r); });
  await new Promise(r => srv.listen(0, '127.0.0.1', r));
  const B = `http://127.0.0.1:${srv.address().port}`;
  const b = await chromium.launch(), ctx = await b.newContext({ viewport: { width: 375, height: 667 }, isMobile: true, hasTouch: true, reducedMotion: 'reduce' });
  await ctx.route('**/*', r => r.request().url().startsWith(B) ? r.continue() : r.abort());
  const p = await ctx.newPage();
  await p.goto(B + '/?test=1', { waitUntil: 'load' }); await p.waitForTimeout(300);
  const m = await p.evaluate(() => { const d = s => { const e = document.querySelector(s); return e ? Math.round(e.getBoundingClientRect().bottom + scrollY) : null; };
    return { menu: d('.pmw .pmenu'), szukaj: d('#szf'), pasek: d('.sezon-pasek'), szer: document.documentElement.scrollWidth }; });
  // N265: pasek menu przyklejony – po przewinięciu zostaje na górze ekranu, wysokość ≤ 56 px (komputer) / ≤ 52 px (telefon)
  // N359: 6 pozycji – na telefonie 2 rzędy po 3 (przyciski ≥ 44 px, tekst ≥ 13 px) → pasek ≤ 96 px; każda pozycja ≥ 44 px wysokości i tekst ≥ 13 px
  await p.evaluate(() => scrollTo(0, 900)); await p.waitForTimeout(150);
  const lep = await p.evaluate(() => { const e = document.querySelector('.pmw'); if (!e) return null; const r = e.getBoundingClientRect(); return { top: Math.round(r.top), h: Math.round(r.height), poz: getComputedStyle(e).position }; });
  if (!lep || lep.poz !== 'sticky' || lep.top !== 0) blad('/', `N265: pasek menu nie jest przyklejony po przewinięciu (${JSON.stringify(lep)})`);
  else if (lep.h > 96) blad('/', `N265/N359: przyklejony pasek na telefonie ma ${lep.h} px (ma być ≤ 96 – 2 rzędy po 44 px)`);
  const poz = await p.evaluate(() => [...document.querySelectorAll('.pmw .pmenu a')].map(a => { const r = a.getBoundingClientRect(), t = a.querySelector('span') || a; return { n: a.textContent.trim(), h: Math.round(r.height), fz: parseFloat(getComputedStyle(t).fontSize), w: t.scrollWidth > Math.ceil(t.getBoundingClientRect().width) + 1 }; }));
  poz.forEach(x => { if (x.h < 44) blad('/', `N359: pozycja menu „${x.n}” ma ${x.h} px wysokości na telefonie (min. 44)`); if (x.fz < 13) blad('/', `N359: pozycja menu „${x.n}” – tekst ${x.fz} px na telefonie (min. 13)`); if (x.w) blad('/', `N359: pozycja menu „${x.n}” – napis ucięty na telefonie`); });
  await b.close(); srv.close();
  const H = 667;
  if (m.menu == null || m.menu > H) blad('/', `telefon 375 × 667: menu w nagłówku poza pierwszym ekranem (${m.menu} px)`);
  if (m.szukaj == null || m.szukaj > H) blad('/', `telefon 375 × 667: „Czego szukasz?” poza pierwszym ekranem (${m.szukaj} px)`);
  if (m.pasek != null && m.pasek > H) blad('/', `telefon 375 × 667: pasek sezonu kończy się na ${m.pasek} px (poza pierwszym ekranem)`);
  if (m.szer > 375) blad('/', `telefon: strona szersza niż ekran (${m.szer} px)`);
  EKRAN = m;
}
var EKRAN = null;

// ---------- N251: /kalkulatory/ – po ≤ 3 kafelki na kategorię + „Wszystkie: <Kategoria> (N) →” (pełna lista tylko na /kategoria/<id>/) ----------
{
  const h = fs.readFileSync('kalkulatory/index.html', 'utf8'), sek = [...h.matchAll(/<section class="card dzk[\s\S]*?<\/section>/g)].map(m => m[0]);
  if (sek.length < 2) blad('/kalkulatory/', `za mało sekcji kategorii (${sek.length})`);
  sek.forEach(x => {
    const kat = (/<h2[^>]*><a href="[^"]*(\/kategoria\/[^"]+\/)"/.exec(x) || [])[1] || '?', kaf = (x.match(/class="kt /g) || []).length;
    const w = /<a class="kat-wsz" href="[^"]*(\/kategoria\/[^"]+\/)">Wszystkie: [^<]+\((\d+)\)\s→<\/a>/.exec(x);   // N385: przed strzałką nierozdzielna spacja
    if (kaf < 1 || kaf > 3) blad('/kalkulatory/', `${kat}: ${kaf} kafelków (ma być 1–3)`);
    if (!w || w[1] !== kat) blad('/kalkulatory/', `${kat}: brak linku „Wszystkie: … (N) →” do strony kategorii`);
    else { const pk = path.join(kat.slice(1), 'index.html'); if (fs.existsSync(pk)) { const n = (/<section class="card" aria-labelledby="hkk">[\s\S]*?<\/section>/.exec(fs.readFileSync(pk, 'utf8')) || [''])[0].match(/class="kt /g); if ((n ? n.length : 0) !== +w[2]) blad('/kalkulatory/', `${kat}: „Wszystkie (${w[2]})”, a na stronie kategorii ${n ? n.length : 0} kafelków`); } }
  });
}

// ---------- N385: liczba kalkulatorów w kategorii – ta sama na głównej, /kalkulatory/ i w „73 kalkulatory w 10 kategoriach”; „→” nigdy sama w nowej linii ----------
{
  const H = fs.readFileSync('index.html', 'utf8'), K = fs.readFileSync('kalkulatory/index.html', 'utf8'); let suma = 0;
  [...H.matchAll(/<a class="kat-w [^"]*" href="([^"]*)">[\s\S]*?class="kat-ile"[^>]*>(\d+)</g)].forEach(([, u, n]) => {
    suma += +n; const k = K.split('<section class="card dzk').find(x => x.includes(`href="${u}"`)), m = k && /class="ile">(\d+)</.exec(k);
    if (!m || m[1] !== n) blad('/', `${u}: na głównej ${n}, na /kalkulatory/ ${m ? m[1] : 'brak'}`);
  });
  const r = /(\d+) kalkulator\S* w \d+ kategoriach/.exec(K);
  if (!r || +r[1] !== suma) blad('/kalkulatory/', `suma kategorii na głównej ${suma} ≠ „${r && r[0]}”`);
  if (/ →<\/a>/.test(H + K)) blad('/', 'zwykła spacja przed „→” – strzałka może spaść sama do nowej linii');
}

// ---------- N384: wewnętrzne dopiski („zrzuty od Pawła”, „Cowork”, numery poleceń) nie mogą trafić do tekstu dla ludzi ----------
// Imię administratora wolno tylko w /prywatnosc/ i /regulamin/. Zwykłe „Jana Pawła II”, „św. Pawła”, „Pawła Nowaka” (wydarzenia, adresy) nie są błędem.
const IMIE = 'Paw(?:eł|ła|łem|łowi|le)(?![a-ząćęłńóśźż])';
const DOPISKI = [
  new RegExp(`(?:zrzut\\S*|zdjęci\\S*|decyzj\\S*|zgod\\S*|prośb\\S*|polecen\\S*|potwierdz\\S*|dopisek|od|przez)\\s+(?:od |przez )?${IMIE}(?!\\s+(?:II\\b|[A-ZĄĆĘŁŃÓŚŹŻ]))`, 'i'),
  new RegExp(`${IMIE}\\s+(?:szuka|sprawdz|potwierdz|zdecyd|zaakcept|wysła|przysła|poda|zrobi)`),
  /\bCowork\b/, /\bClaude Code\b/, /\((?:zob\. |wg )?N\d{2,3}[a-z]?(?=[),;: –])/, /\bN\d{3}[a-z]?(?:\/N\d{3})?: /,
];
const dopisek = t => { for (const w of DOPISKI) { const m = w.exec(t); if (m) return t.slice(Math.max(0, m.index - 40), m.index + m[0].length + 30).trim(); } return null; };
{
  // samokontrola wzorców: te dopiski muszą być wykryte, a zwykłe zdania nie
  ['w koszyku (zrzuty od Pawła); strony', 'baner Spotify (zrzut Pawła)', 'potwierdzona przez Pawła (cena', '(Paweł szukał w kwietniu', 'automat u źródła (N347): cena', 'wg ocieplenia (N257, odczyt', 'N266/N330: Indeks', 'szkic robi Cowork']
    .forEach(t => { if (!dopisek(t)) blad('N384', `wzorzec nie wykrywa: „${t}”`); });
  ['koncert od Pawła Nowaka', 'ul. Jana Pawła II 5', 'dojazd od Jana Pawła II', 'autobus nocny N22', 'kościół św. Piotra i Pawła', 'kod QR Code', 'coworking']
    .forEach(t => { if (dopisek(t)) blad('N384', `wzorzec łapie zwykły tekst: „${t}”`); });
  const spr = (u, t) => { const d = dopisek(t); if (d) blad(u, `N384: wewnętrzny dopisek w tekście dla ludzi: „…${d}…”`); };
  const PRAWNE = /^\/(prywatnosc|regulamin)(\/|\.html)/;
  for (const [u, s] of Object.entries(strony)) {
    if (PRAWNE.test(u)) continue;
    const atr = [...s.h.matchAll(/\s(?:content|alt|title|aria-label|placeholder)="([^"]*)"/g)].map(m => odk(m[1]));
    const ld = [...s.h.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)].map(m => m[1]);
    spr(u, [tekst(s.h.replace(/<!--[\s\S]*?-->/g, ' ')), ...atr, ...ld].join(' | '));
  }
  if (fs.existsSync('llms.txt')) spr('/llms.txt', fs.readFileSync('llms.txt', 'utf8'));
  const wart = (x, f) => { if (typeof x === 'string') f(x); else if (x && typeof x === 'object') for (const [k, v] of Object.entries(x)) if (Array.isArray(x) || !(k.startsWith('_') || k === 'n')) wart(v, f); };
  (function idz(kat) {
    for (const e of fs.readdirSync(kat, { withFileTypes: true })) {
      const p = kat + '/' + e.name;
      if (e.isDirectory()) idz(p);
      else if (e.name.endsWith('.json')) wart(JSON.parse(fs.readFileSync(p, 'utf8')), t => spr('/' + p, t));
      else if (e.name.endsWith('.csv')) spr('/' + p, fs.readFileSync(p, 'utf8'));
    }
  })('dane');
  // dane kalkulatorów (część tekstów rysuje przeglądarka): wartości z dane.js, bez komentarzy w kodzie
  // (RANKING_POMIN = wewnętrzne powody pominięcia w rankingu, strona ich nie pokazuje)
  const kod = fs.readFileSync('dane.js', 'utf8').replace(/RANKING_POMIN\s*=\s*\{[\s\S]*?\n?\};/, '');
  for (const m of kod.matchAll(/'(?:[^'\\\n]|\\.)*'|"(?:[^"\\\n]|\\.)*"/g)) spr('/dane.js', m[0]);
}

// ---------- wynik ----------
(async () => {
await pierwszyEkran();
if (TABELA) { console.log('Zamiar | Droga | Kliknięcia'); TAB.forEach(r => console.log(r.join(' | '))); }
if (EKRAN) console.log(`Telefon 375 × 667: menu do ${EKRAN.menu} px, wyszukiwarka do ${EKRAN.szukaj} px, pasek sezonu ${EKRAN.pasek == null ? '– (brak sezonu)' : 'do ' + EKRAN.pasek + ' px'}`);
if (!CICHO) uwagi.forEach(u => console.log('uwaga ' + u));
bledy.forEach(b => console.log('BŁĄD  ' + b));
const dz = {}; Object.values(dzialStrony).forEach(d => { dz[d] = (dz[d] || 0) + 1; });
console.log(`Porządek: ${tresc.length} stron z treścią (${Object.entries(dz).map(([d, n]) => d + ' ' + n).join(', ')}), ${Object.values(strony).filter(s => s.przekier).length} przekierowań, menu ${MENU ? MENU.length : 0} pozycji, zamiary ${TAB.filter(r => r[2] !== '—').length}/${TAB.length}; błędy: ${bledy.length}, uwagi: ${uwagi.length}`);
process.exit(bledy.length ? 1 : 0);
})();
