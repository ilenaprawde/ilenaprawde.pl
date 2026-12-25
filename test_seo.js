// Ile Naprawdę – kontrola SEO zbudowanej strony (N226). Uruchomienie: node test_seo.js [--raport plik.json] [--cicho] [--frazy]
// Czyta WYNIK budowy (pliki HTML, sitemap.xml, robots.txt) – niczego nie zmienia i nie łączy się z siecią.
// BŁĄD (kod wyjścia 1): strona do indeksu bez tytułu/opisu/canonical/H1, tytuł > 60 znaków bez „ | Ile Naprawdę” (N333; > 45 = uwaga) lub opis > 155 znaków, powtórzony tytuł/opis,
//   canonical inny niż adres, strona do indeksu poza sitemap albo strona noindex/nieistniejąca w sitemap, zły lastmod,
//   niepoprawny JSON-LD (FAQPage, BreadcrumbList), martwy link wewnętrzny, brak pliku og:image, kalkulator z < 3 linkami do niego,
//   fraza z seo_frazy.js, której słów nie ma w tytule/H1/opisie jej strony; ta sama cena z dwiema różnymi datami na stronie kalkulatora (N250).
// UWAGA (nie blokuje): obrazek bez wymiarów/alt, krótki opis, rok w tytule po sezonie, kwota w opisie, której nie ma na stronie.
const fs = require('fs'), path = require('path');
const ORIGIN = 'https://ilenaprawde.pl', OKOL = require('./strony_weekend.js').OKOL();
const arg = process.argv.slice(2), CICHO = arg.includes('--cicho');
const RAPORT = arg.includes('--raport') ? arg[arg.indexOf('--raport') + 1] : null;
// N333 (decyzja Pawła 15.12.2026): tytuł = pytanie (bez „ | Ile Naprawdę”) – cel ≤ 45 znaków (CEL_T), dopuszczalne do ok. 60 (MAX_T),
// gdy skrócenie wycina ważną informację (np. rok na stronie sezonowej); 46–60 = uwaga, > 60 = błąd
const SUF_T = ' | Ile Naprawdę', CEL_T = 45, MAX_T = 60, MAX_D = 155, MIN_D = 70, MIN_LINKI = 3;
const rdzen = t => t.endsWith(SUF_T) ? t.slice(0, -SUF_T.length) : t;

const bledy = [], uwagi = [];
const blad = (u, t) => bledy.push(`${u}  ${t}`), uwaga = (u, t) => uwagi.push(`${u}  ${t}`);
const odk = s => String(s).replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&nbsp;/g, ' ').replace(/&amp;/g, '&');
const tekst = h => odk(String(h).replace(/<script[\s\S]*?<\/script>|<style[\s\S]*?<\/style>/g, ' ').replace(/<[^>]+>/g, ' ')).replace(/\s+/g, ' ').trim();

// ---------- pliki → adresy ----------
const POMIN = new Set(['.git', '.github', 'node_modules', 'strony_zrodlo', 'fonts', 'img', 'thumbs', 'dane']);
const strony = {};   // adres ('/kalkulatory/czajnik/') → dane strony
(function idz(kat) {
  for (const e of fs.readdirSync(kat, { withFileTypes: true })) {
    if (e.isDirectory()) { if (!POMIN.has(e.name)) idz(path.join(kat, e.name)); continue; }
    if (!e.name.endsWith('.html')) continue;
    const p = path.join(kat, e.name).replace(/\\/g, '/').replace(/^\.\//, '');
    const u = '/' + (e.name === 'index.html' ? p.slice(0, -10) : p);
    strony[u === '/index.html' ? '/' : u] = { plik: p };
  }
})('.');

const istnieje = u => {   // adres wewnętrzny (bez ? i #) → czy jest plik
  let p = decodeURI(u.split(/[?#]/)[0]);
  if (p.endsWith('/')) return !!strony[p] || fs.existsSync('.' + p + 'index.html');
  return fs.existsSync('.' + p) || !!strony[p + '/'];
};

// ---------- analiza stron ----------
for (const [u, s] of Object.entries(strony)) {
  const h = fs.readFileSync(s.plik, 'utf8');
  const glowa = (/<head>([\s\S]*?)<\/head>/.exec(h) || [, h])[1];
  const meta = n => { const m = new RegExp(`<meta (?:name|property)="${n}" content="([^"]*)"`).exec(glowa); return m ? odk(m[1]) : null; };
  s.title = (/<title>([\s\S]*?)<\/title>/.exec(glowa) || [])[1]; if (s.title != null) s.title = odk(s.title);
  s.desc = meta('description');
  s.canonical = (/<link rel="canonical" href="([^"]+)"/.exec(glowa) || [])[1] || null;
  s.robots = meta('robots') || '';
  s.przekier = /http-equiv="refresh"/.test(glowa);
  s.noindex = /noindex/.test(s.robots);
  s.h1 = [...h.matchAll(/<h1[^>]*>([\s\S]*?)<\/h1>/g)].map(m => tekst(m[1]));
  s.og = meta('og:image');
  s.ld = [...h.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)].map(m => m[1]);
  s.linki = [...new Set([...h.matchAll(/<a\b[^>]*\bhref="([^"]+)"/g)].map(m => odk(m[1])).filter(x => x.startsWith('/') && !x.startsWith('//')).map(x => x.split(/[?#]/)[0]))];
  s.linkiPelne = [...h.matchAll(/<a\b[^>]*\bhref="([^"]+)"/g)].map(m => odk(m[1]));
  s.obrazki = [...h.matchAll(/<img\b[^>]*>/g)].map(m => m[0]);
  s.tekst = tekst((/<body[^>]*>([\s\S]*)<\/body>/.exec(h) || [, ''])[1]);
  s.tekstCen = tekst((/<body[^>]*>([\s\S]*)<\/body>/.exec(h) || [, ''])[1].replace(/<p class="zrl"[\s\S]*?<\/p>/, ' ').replace(/<p class="zfilmu"[\s\S]*?<\/p>/, ' '));   // N303: bez „W filmie #24 (04.12.2026) wyszło …” (data publikacji filmu)   // N269: bez linijki „… · stan na … · Jak liczymy →” (data stanu cen, nie zdanie z ceną)
  s.pyt = tekst((/<p class="pyt">([\s\S]*?)<\/p>/.exec(h) || [, ''])[1]);   // pierwsze zdanie pod H1
  s.kopia = OKOL && /^w-tygodniu\//.test(s.plik) && s.canonical === ORIGIN + '/weekend/' + s.plik.slice(11).replace(/index\.html$/, '');   // N399: stary adres „W tygodniu” = ta sama lista, canonical na /weekend/…
  s.indeks = !s.noindex && !s.kopia && !s.przekier && s.plik !== '404.html' && !/^google[0-9a-f]+\.html$/.test(s.plik);
}
const doIndeksu = Object.entries(strony).filter(([, s]) => s.indeks);

// ---------- 1. tytuł, opis, canonical, H1, og:image ----------
const powt = (pole, nazwa) => { const m = {}; doIndeksu.forEach(([u, s]) => { if (s[pole]) (m[s[pole]] = m[s[pole]] || []).push(u); });
  Object.entries(m).filter(([, l]) => l.length > 1).forEach(([t, l]) => blad(l.join(' = '), `powtórzony ${nazwa}: „${t.slice(0, 70)}”`)); };
for (const [u, s] of doIndeksu) {
  if (!s.title) blad(u, 'brak <title>'); else if (rdzen(s.title).length > MAX_T) blad(u, `tytuł ${rdzen(s.title).length} znaków bez „${SUF_T.trim()}” (> ${MAX_T}): ${s.title}`);
  else if (rdzen(s.title).length > CEL_T) uwaga(u, `tytuł ${rdzen(s.title).length} znaków (cel ≤ ${CEL_T}; dozwolone, gdy krótszy wyciąłby ważną informację): ${s.title}`);
  if (!s.desc) blad(u, 'brak opisu (meta description)'); else if (s.desc.length > MAX_D) blad(u, `opis ${s.desc.length} znaków (> ${MAX_D})`); else if (s.desc.length < MIN_D) uwaga(u, `krótki opis (${s.desc.length} znaków)`);
  if (!s.canonical) blad(u, 'brak canonical'); else if (s.canonical !== ORIGIN + u) blad(u, `canonical wskazuje inny adres: ${s.canonical}`);
  if (s.h1.length !== 1) blad(u, `H1: ${s.h1.length} (ma być dokładnie 1)`); else if (!s.h1[0]) blad(u, 'pusty H1');
  if (!s.og) blad(u, 'brak og:image'); else if (s.og.startsWith(ORIGIN) && !fs.existsSync('.' + s.og.slice(ORIGIN.length).split('?')[0])) blad(u, `og:image – brak pliku ${s.og}`);
  s.obrazki.forEach(i => { if (!/\balt="/.test(i)) uwaga(u, 'obrazek bez alt: ' + i.slice(0, 80)); if (!/\bwidth="/.test(i) || !/\bheight="/.test(i)) uwaga(u, 'obrazek bez wymiarów: ' + i.slice(0, 80)); });
}
powt('title', 'tytuł'); powt('desc', 'opis');
// N303: krótkie adresy /N (posty, opisy filmów) – podgląd linku strony docelowej: og:title, og:description, og:image istniejącego pliku, twitter:card;
//   nadal noindex, przekierowanie z ?z=film (N224) i bez rel=canonical (N250)
for (const [u, s] of Object.entries(strony)) if (/^\/\d+\/$/.test(u)) {
  const h = fs.readFileSync(s.plik, 'utf8'), m = n => (new RegExp(`<meta (?:name|property)="${n}" content="([^"]*)"`).exec(h) || [])[1];
  if (!s.og) blad(u, 'krótki adres bez og:image (podgląd na Facebooku/Messengerze bez obrazka)');
  else if (!s.og.startsWith(ORIGIN) || !fs.existsSync('.' + s.og.slice(ORIGIN.length).split('?')[0])) blad(u, `og:image – brak pliku ${s.og}`);
  if (!m('og:title') || /odcinek #\d+/.test(m('og:title'))) blad(u, `og:title nie z podglądu strony docelowej: ${m('og:title')}`);
  if (!m('og:description')) blad(u, 'krótki adres bez og:description');
  if (m('twitter:card') !== 'summary_large_image') blad(u, 'krótki adres bez twitter:card');
  if (!s.noindex) blad(u, 'krótki adres bez noindex');
  if (s.canonical) blad(u, 'krótki adres z rel=canonical (N250: noindex + canonical to sprzeczne sygnały)');
  if (!/z=film/.test(h)) blad(u, 'krótki adres bez ?z=film (N224)');
  const cel = (/var d="([^"]+)"/.exec(h) || [])[1];
  if (cel && /^\/kalkulatory\/([^/]+)\//.test(cel)) { const id = /^\/kalkulatory\/([^/]+)\//.exec(cel)[1], img = `img/og/${id}.png`;
    if (fs.existsSync(img) && !s.og.includes('/' + img)) blad(u, `og:image ${s.og} zamiast ${img} kalkulatora, do którego prowadzi`); }
}
// strony poza indeksem: przekierowania muszą mieć canonical na istniejącą stronę do indeksu
for (const [u, s] of Object.entries(strony)) if (s.przekier && s.canonical) {
  const c = s.canonical.startsWith(ORIGIN) ? s.canonical.slice(ORIGIN.length) : null;
  if (!c || !strony[c] || strony[c].przekier) blad(u, `przekierowanie z canonical na nieistniejącą stronę / kolejne przekierowanie: ${s.canonical}`);
}

// ---------- 2. sitemap + robots ----------
let mapa = [];
try { mapa = [...fs.readFileSync('sitemap.xml', 'utf8').matchAll(/<url><loc>([^<]+)<\/loc>(?:<lastmod>([^<]*)<\/lastmod>)?/g)].map(m => [m[1], m[2]]); } catch (e) { blad('/sitemap.xml', 'brak pliku'); }
const wMapie = new Set(mapa.map(m => m[0]));
const dzis = new Date(Date.now() + 36e5 * 26).toISOString().slice(0, 10);   // zapas na strefę czasową
for (const [loc, lm] of mapa) {
  const u = loc.startsWith(ORIGIN) ? loc.slice(ORIGIN.length) : null;
  if (!u || !strony[u]) { blad(loc, 'adres w sitemap bez pliku'); continue; }
  if (!strony[u].indeks) blad(u, 'w sitemap, a strona jest noindex / przekierowaniem');
  if (!/^\d{4}-\d{2}-\d{2}$/.test(lm || '') || isNaN(Date.parse(lm))) blad(u, `sitemap: zły lastmod „${lm}”`); else if (lm > dzis) blad(u, `sitemap: lastmod z przyszłości ${lm}`);
}
if (wMapie.size !== mapa.length) blad('/sitemap.xml', 'powtórzony adres');
for (const [u] of doIndeksu) if (!wMapie.has(ORIGIN + u)) blad(u, 'strona do indeksu, a nie ma jej w sitemap');
try { const r = fs.readFileSync('robots.txt', 'utf8');
  if (!r.includes(`Sitemap: ${ORIGIN}/sitemap.xml`)) blad('/robots.txt', 'brak linii Sitemap');
  // adres zablokowany w robots nie może być w sitemap (Google nie zobaczy wtedy noindex ani treści)
  const zakazy = [...r.matchAll(/^Disallow:\s*(\S+)/gm)].map(m => m[1]);
  zakazy.forEach(z => { if (z === '/') blad('/robots.txt', 'Disallow: / blokuje całą stronę'); mapa.forEach(([l]) => { if (l.slice(ORIGIN.length).startsWith(z)) blad(l, `w sitemap, a zablokowany w robots.txt (${z})`); }); });
} catch (e) { blad('/robots.txt', 'brak pliku'); }

// ---------- 3. dane strukturalne ----------
for (const [u, s] of doIndeksu) {
  s.typy = [];
  s.ld.forEach((surowy, i) => {
    let j; try { j = JSON.parse(surowy); } catch (e) { blad(u, `JSON-LD #${i + 1}: nie da się odczytać (${e.message})`); return; }
    const lista = [].concat(j).flatMap(x => x && x['@graph'] ? x['@graph'] : [x]);
    for (const o of lista) {
      if (!o || !o['@type']) { blad(u, 'JSON-LD bez @type'); continue; }
      const typ = [].concat(o['@type'])[0]; s.typy.push(typ);
      if (!o['@context'] && !j['@context']) blad(u, `JSON-LD ${typ}: brak @context`);
      if (typ === 'FAQPage') {
        const q = [].concat(o.mainEntity || []);
        if (!q.length) blad(u, 'FAQPage bez pytań');
        q.forEach(p => {
          const a = p.acceptedAnswer && p.acceptedAnswer.text;
          if (p['@type'] !== 'Question' || !p.name || !a) return blad(u, `FAQPage: niepełne pytanie „${String(p.name).slice(0, 50)}”`);
          // treść pytania i odpowiedzi musi być WIDOCZNA na stronie (wymóg Google)
          const n = x => tekst(x).replace(/\s+/g, ' ').toLowerCase();
          if (!n(s.tekst).includes(n(p.name))) blad(u, `FAQPage: pytania nie ma w treści strony „${p.name.slice(0, 60)}”`);
          else if (!n(s.tekst).includes(n(a).slice(0, 60))) blad(u, `FAQPage: odpowiedzi nie ma w treści strony „${p.name.slice(0, 60)}”`);
        });
        if (new Set(q.map(p => p.name)).size !== q.length) blad(u, 'FAQPage: powtórzone pytanie');
      }
      if (typ === 'BreadcrumbList') {
        const el = [].concat(o.itemListElement || []);
        if (el.length < 2) blad(u, 'BreadcrumbList: mniej niż 2 poziomy');
        el.forEach((e, k) => {
          if (e['@type'] !== 'ListItem' || e.position !== k + 1 || !e.name) blad(u, `BreadcrumbList: zły element ${k + 1}`);
          const it = typeof e.item === 'string' ? e.item : e.item && e.item['@id'];
          if (!it) { if (k < el.length - 1) blad(u, `BreadcrumbList: element ${k + 1} bez adresu`); return; }
          if (!it.startsWith(ORIGIN + '/')) return blad(u, `BreadcrumbList: adres spoza strony ${it}`);
          const c = it.slice(ORIGIN.length);
          if (!strony[c] || !strony[c].indeks) blad(u, `BreadcrumbList: adres nie istnieje / poza indeksem ${it}`);
        });
        const ost = el[el.length - 1], oi = ost && (typeof ost.item === 'string' ? ost.item : ost.item && ost.item['@id']);
        if (oi && oi !== ORIGIN + u) blad(u, `BreadcrumbList: ostatni element to nie ta strona (${oi})`);
      }
      if (typ === 'VideoObject') ['name', 'description', 'thumbnailUrl', 'uploadDate'].forEach(k => { if (!o[k]) blad(u, `VideoObject: brak ${k}`); });
      // N333: tylko prawdziwe dane strukturalne – wydawca bez osoby, daty z historii (nie z przyszłości), kalkulator darmowy, zbiór danych z plikami
      if (typ === 'Person') blad(u, 'JSON-LD: Person – bez imion i nazwisk (anonimowość, N333)');
      if (typ === 'Organization' && o['@id'] === ORIGIN + '/#org') {
        if (o.name !== 'Ile Naprawdę' || !o.url || !o.logo) blad(u, 'Organization /#org: brak nazwy / adresu / logo');
        const lg = typeof o.logo === 'string' ? o.logo : o.logo && o.logo.url;
        if (lg && lg.startsWith(ORIGIN) && !fs.existsSync('.' + lg.slice(ORIGIN.length).split('?')[0])) blad(u, `Organization: brak pliku logo ${lg}`);
        [].concat(o.sameAs || []).forEach(x => { if (!/^https:\/\/(www\.)?(youtube\.com\/@ilenaprawde|tiktok\.com\/@ilenaprawde|facebook\.com\/ilenaprawde|t\.me\/ilenaprawde)$/.test(x)) blad(u, `Organization sameAs spoza naszych profili: ${x}`); });
        if (o.email && !s.tekst.includes(o.email) && !fs.readFileSync(s.plik, 'utf8').includes(o.email)) blad(u, `Organization: e-mail ${o.email} nie jest pokazany na stronie`);
      }
      if (['WebPage', 'AboutPage', 'CollectionPage'].includes(typ) && o.dateModified != null) {
        if (!/^\d{4}-\d{2}-\d{2}/.test(o.dateModified) || isNaN(Date.parse(o.dateModified))) blad(u, `${typ}: zła data dateModified „${o.dateModified}”`);
        else if (o.dateModified.slice(0, 10) > dzis) blad(u, `${typ}: dateModified z przyszłości ${o.dateModified}`);
      }
      if (typ === 'WebApplication') {
        if (!o.name || !o.url || !o.applicationCategory) blad(u, 'WebApplication: brak name / url / applicationCategory');
        const of = o.offers || {}; if (String(of.price) !== '0' || of.priceCurrency !== 'PLN') blad(u, 'WebApplication: offers ma być price 0 PLN (kalkulator jest darmowy)');
        if (o.url !== ORIGIN + u) blad(u, `WebApplication: url ${o.url} to nie ta strona`);
      }
      if (typ === 'Dataset') {
        ['name', 'description', 'creator', 'temporalCoverage', 'spatialCoverage', 'variableMeasured', 'measurementTechnique', 'license', 'distribution'].forEach(k => { if (!o[k]) blad(u, `Dataset: brak ${k}`); });
        [].concat(o.distribution || []).forEach(d => {
          const cu = d.contentUrl || '';
          if (d['@type'] !== 'DataDownload' || !d.encodingFormat || !cu) return blad(u, 'Dataset: niepełny DataDownload');
          if (!cu.startsWith(ORIGIN) || !fs.existsSync('.' + cu.slice(ORIGIN.length))) blad(u, `Dataset: brak pliku ${cu}`);
          if (/-strona\.json$/.test(cu)) blad(u, `Dataset: plik z cenami źródłowymi (${cu}) nie może być na wolnej licencji (N330)`);
        });
      }
    }
  });
}
// N333: zbiór danych (Indeks) – sprawdzany także na stronach noindex (wydania próbne), bo Google Dataset Search czyta je po indeksacji
for (const [u, s] of Object.entries(strony)) if (!s.indeks && !s.przekier) s.ld.forEach(surowy => {
  let j; try { j = JSON.parse(surowy); } catch (e) { return; }
  [].concat(j).flatMap(x => x && x['@graph'] ? x['@graph'] : [x]).filter(o => o && o['@type'] === 'Dataset').forEach(o => {
    ['name', 'description', 'creator', 'temporalCoverage', 'spatialCoverage', 'variableMeasured', 'measurementTechnique', 'license', 'distribution'].forEach(k => { if (!o[k]) blad(u, `Dataset: brak ${k}`); });
    [].concat(o.distribution || []).forEach(d => { const cu = d.contentUrl || '';
      if (!cu.startsWith(ORIGIN) || !fs.existsSync('.' + cu.slice(ORIGIN.length))) blad(u, `Dataset: brak pliku ${cu}`);
      if (/-strona\.json$/.test(cu)) blad(u, `Dataset: plik z cenami źródłowymi (${cu}) nie może być na wolnej licencji (N330)`); });
  });
});
// N333: każdy kalkulator – WebPage + WebApplication + co najmniej 1 prawdziwe pytanie (FAQPage); każda podstrona – okruszki (BreadcrumbList)
for (const [u, s] of doIndeksu) {
  if (/^\/kalkulatory\/[^/]+\/$/.test(u)) ['WebPage', 'WebApplication', 'FAQPage', 'BreadcrumbList'].forEach(t => { if (!s.typy.includes(t)) blad(u, `kalkulator bez JSON-LD ${t} (N333)`); });
  else if (u !== '/' && !s.typy.includes('BreadcrumbList')) blad(u, 'brak BreadcrumbList (okruszki w danych strukturalnych, N333)');
}

// ---------- 4. linki wewnętrzne ----------
const doStrony = {};   // adres → zbiór stron, które do niego linkują
for (const [u, s] of Object.entries(strony)) {
  if (s.przekier) continue;
  for (const l of s.linki) {
    if (!istnieje(l)) { if (s.indeks) blad(u, `martwy link wewnętrzny: ${l}`); continue; }
    const cel = strony[l] ? l : strony[l + '/'] ? l + '/' : null;
    if (cel && cel !== u && s.indeks) (doStrony[cel] = doStrony[cel] || new Set()).add(u);
  }
  if (s.indeks) s.linkiPelne.filter(l => l.startsWith(ORIGIN)).forEach(l => uwaga(u, `link wewnętrzny z pełnym adresem: ${l}`));
}
const linkiDo = {};
for (const [u, s] of doIndeksu) {
  const n = (doStrony[u] || new Set()).size; linkiDo[u] = n;
  if (u === '/') continue;
  if (n === 0) blad(u, 'strona-sierota: żadna strona do niej nie linkuje');
  else if (/^\/kalkulatory\/[^/]+\/$/.test(u) && n < MIN_LINKI) blad(u, `kalkulator ma tylko ${n} link(i) wewnętrzne (min. ${MIN_LINKI})`);
  // link do strony, która przekierowuje / jest poza indeksem (marnuje „sok” linków) – tylko uwaga
  s.linki.forEach(l => { const c = strony[l]; if (c && c.przekier && !/^\/\d+\/$/.test(l)) uwaga(u, `link do przekierowania: ${l}`); });
}

// N250: „Zobacz też” na stronie kalkulatora – min. 3 linki do INNYCH kalkulatorów (wg zamiaru: `rel` w dane.js + dopełnienie z kategorii)
for (const [u, s] of doIndeksu) {
  if (!/^\/kalkulatory\/[^/]+\/$/.test(u)) continue;
  const h = fs.readFileSync(s.plik, 'utf8'), sek = (/<section class="card powiazane"[\s\S]*?<\/section>/.exec(h) || [''])[0];
  const zob = new Set([...sek.matchAll(/href="([^"]*\/kalkulatory\/[^"/]+\/)"/g)].map(m => m[1].replace(/^https?:\/\/[^/]+/, '')).filter(l => l !== u && strony[l] && strony[l].indeks));
  if (zob.size < MIN_LINKI) blad(u, `„Zobacz też”: ${zob.size} link(i) do innych kalkulatorów (min. ${MIN_LINKI})`);
}

// ---------- 5. frazy z Google (seo_frazy.js): słowa frazy w tytule / H1 / opisie właściwej strony ----------
const F = require('./seo_frazy.js');
const POMIJANE = new Set(['ile', 'kosztuje', 'kosztuja', 'czy', 'na', 'w', 'we', 'do', 'za', 'sie', 'i', 'a', 'z', 'o', 'to', 'jest']);
const prosto = t => String(t).toLowerCase().replace(/ł/g, 'l').normalize('NFD').replace(/[\u0300-\u036f]/g, '');
const slowa = t => prosto(t).split(/[^a-z0-9+]+/).filter(Boolean);
const toSamo = (a, b) => {   // odmiana: wspólny początek słowa („zużywa” = „zużywają”, „benzyną” = „benzynie”); liczby i krótkie słowa prawie dokładnie
  if (a === b) return true; if (/^\d/.test(a) || /^\d/.test(b)) return false;
  const [k, d] = a.length <= b.length ? [a, b] : [b, a]; let w = 0; while (w < k.length && k[w] === d[w]) w++;
  return k.length <= 4 ? w >= Math.max(3, k.length - 1) && d.length - k.length <= 1 : w >= Math.max(4, Math.min(5, k.length - 2));
};
const frazy = [];
for (const [fraza, adres] of F.FRAZY) {
  const s = strony[adres];
  if (!s || !s.indeks) { blad(adres, `fraza „${fraza}”: nie ma takiej strony w indeksie`); continue; }
  const wf = slowa(fraza).filter(w => !POMIJANE.has(w));
  const gora = slowa(s.title + ' ' + (s.h1[0] || '')), reszta = slowa((s.desc || '') + ' ' + s.pyt);
  const wTytule = wf.filter(w => gora.some(x => toSamo(w, x))), brak = wf.filter(w => !gora.some(x => toSamo(w, x)) && !reszta.some(x => toSamo(w, x)));
  frazy.push({ fraza, adres, tytul: s.title.replace(' | Ile Naprawdę', ''), opis: s.desc, w_tytule: `${wTytule.length}/${wf.length}`, brak });
  if (brak.length) blad(adres, `fraza „${fraza}”: w tytule, H1, opisie ani pierwszym zdaniu nie ma słów: ${brak.join(', ')}`);
  else if (wTytule.length * 2 < wf.length) blad(adres, `fraza „${fraza}”: w tytule/H1 jest tylko ${wTytule.length} z ${wf.length} słów`);
}
{ const m = {}; F.FRAZY.forEach(([f, a]) => { (m[a] = m[a] || []).push(f); }); Object.entries(m).filter(([, l]) => l.length > 1).forEach(([a, l]) => uwaga(a, `dwie frazy na jedną stronę: ${l.join(' | ')}`)); }

// ---------- 6. rok w tytule (strony sezonowe) i kwoty z opisu ----------
{ const teraz = new Date(), rok = teraz.getFullYear(), mies = teraz.getMonth() + 1;
  for (const [u, s] of doIndeksu) for (const m of (s.title || '').matchAll(/\b(20\d\d)\b/g)) if (+m[1] < rok && mies >= 2) uwaga(u, `tytuł z rokiem ${m[1]} – sezon minął, zaktualizuj dane i tytuł: ${s.title}`); }
// kwota „X zł” w opisie kalkulatora powinna być też na stronie (stały opis `sd` w dane.js potrafi się zestarzeć po zmianie ceny)
for (const [u, s] of doIndeksu) {
  if (!/^\/kalkulatory\/[^/]+\/$/.test(u) || !s.desc) continue;
  const liczby = t => [...String(t).matchAll(/(\d[\d  ]*(?:,\d+)?) ?zł/g)].map(m => parseFloat(m[1].replace(/[  ]/g, '').replace(',', '.')));
  const naStronie = liczby(s.tekst), zaokr = new Set(naStronie.map(Math.round));
  const obce = liczby(s.desc).filter(x => !naStronie.includes(x) && !zaokr.has(Math.round(x)) && !zaokr.has(Math.floor(x)) && !zaokr.has(Math.ceil(x)));
  if (obce.length) uwaga(u, `opis podaje kwotę, której nie ma na stronie: ${obce.map(x => String(x).replace('.', ',') + ' zł').join(', ')}`);
}
// podglądy linków 1200×630 (nagłówek PNG)
for (const [u, s] of doIndeksu) { if (!s.og || !s.og.startsWith(ORIGIN)) continue; const f = '.' + s.og.slice(ORIGIN.length).split('?')[0];
  try { const b = fs.readFileSync(f); if (f.endsWith('.png') && (b.readUInt32BE(16) !== 1200 || b.readUInt32BE(20) !== 630)) uwaga(u, `og:image ${b.readUInt32BE(16)}×${b.readUInt32BE(20)} zamiast 1200×630`); } catch (e) {} }

// ---------- 7. N250: jedna data dla tej samej ceny ----------
// Ta sama kwota z groszami (np. 79,99 zł) w zdaniach z JEDNĄ datą odczytu/sprawdzenia ceny na tej samej stronie – data musi być jedna
// (np. „Ceny domyślne z 26.11.2026 …” obok „stan na 29.11.2026” – automat cen zmienia tylko drugą). Pomijamy daty aktów prawnych
// (Dz.U., M.P., obwieszczenie, rozporządzenie, ustawa, komunikat) i terminy („od 1.01”, „do 31.12”).
const PRAWO = /Dz\.U\.|M\.P\.|obwieszczen|rozporządzen|ustaw[aąy]|komunikat|uchwał|decyzj/i;
const dataN = d => d.split('.').map((x, i) => i < 2 ? x.padStart(2, '0') : x).join('.');
const datyCen = {};
for (const [u, s] of doIndeksu) {
  if (!/^\/kalkulatory\/[^/]+\/$/.test(u)) continue;
  const m = {};
  for (const z of s.tekstCen.split(/(?<=[.!?;])\s+(?=[A-ZĄĆĘŁŃÓŚŹŻ(„])/)) {
    if (PRAWO.test(z)) continue;
    if (/\bodc\. ?#\d+|\bw filmie\b|\bfilmu #\d+/i.test(z)) continue;   // N330: przykład z filmu (ceny z dnia filmu – N171/N291: liczby z filmu zostają bez zmian, także gdy automat potwierdzi tę samą cenę później)
    const d = [...z.matchAll(/(^|[^\d.])(\d{1,2}\.\d{2}\.20\d\d)\b/g)].filter(x => !/\b(od|do|przed|po|dnia|termin\w*)\s*$/i.test(z.slice(0, x.index + x[1].length))).map(x => dataN(x[2]));
    if (new Set(d).size !== 1) continue;
    for (const c of z.matchAll(/(\d+,\d{2}) ?zł/g)) (m[c[1]] = m[c[1]] || new Set()).add(d[0]);
  }
  const zle = Object.entries(m).filter(([, d]) => d.size > 1);
  datyCen[u] = zle.length;
  zle.forEach(([c, d]) => blad(u, `ta sama cena ${c} zł z różnymi datami: ${[...d].join(' i ')} – jedna data dla tej samej ceny (N250)`));
}

// ---------- wynik ----------
const podsum = { strony: Object.keys(strony).length, do_indeksu: doIndeksu.length, w_sitemap: mapa.length, bledy: bledy.length, uwagi: uwagi.length,
  frazy: frazy.length, najmniej_linkow: Object.entries(linkiDo).filter(([u]) => /^\/kalkulatory\/[^/]+\/$/.test(u)).sort((a, b) => a[1] - b[1]).slice(0, 5) };
if (RAPORT) fs.writeFileSync(RAPORT, JSON.stringify({ podsum, bledy, uwagi, frazy, strony: Object.fromEntries(doIndeksu.map(([u, s]) => [u, { title: s.title, desc: s.desc, h1: s.h1[0], typy: s.typy, linki_do: linkiDo[u] }])) }, null, 1));
if (!CICHO) { uwagi.slice(0, 40).forEach(x => console.log('uwaga  ' + x)); if (uwagi.length > 40) console.log(`… i ${uwagi.length - 40} kolejnych uwag`); }
if (arg.includes('--frazy')) frazy.forEach(f => console.log(`fraza  ${f.fraza}  →  ${f.adres}  [w tytule ${f.w_tytule}]  „${f.tytul}”`));
bledy.forEach(x => console.log('BŁĄD   ' + x));
console.log(`SEO: ${podsum.do_indeksu} stron do indeksu (${podsum.strony} plików HTML), ${podsum.w_sitemap} w sitemap, błędy: ${bledy.length}, uwagi: ${uwagi.length}`);
process.exit(bledy.length ? 1 : 0);
