#!/usr/bin/env node
// Ile Naprawdę – test „Udostępnij” (obrazek z wynikiem; N229, N234: dawniej „Wyślij jako obrazek”). Playwright (Chromium), zbudowana strona z dysku.
// N234: na każdej stronie z obrazkiem przycisk „Udostępnij” (#53: „Udostępnij komuś, kto pali”) i pod nim link „Zapisz obrazek w telefonie”;
//   klik „Udostępnij” na telefonie = systemowe okno udostępniania wywołane z PLIKIEM (navigator.share({files}) – aplikację wybiera człowiek),
//   klik „Zapisz…” = pobranie PNG bez okna udostępniania; komputer (bez share) = pobranie + link w schowku + „Obrazek zapisany, link skopiowany.”
// Dla KAŻDEGO kalkulatora (strona /kalkulatory/<id>/, liczby domyślne) i dla /moje-rachunki/:
//   1) obrazek 1080 × 1350 powstaje w przeglądarce; cały tekst w granicach paragonu, treść mieści się między logo a paskiem,
//   1a) zdanie na obrazku bez dopisku po myślniku (N231b; dopisek zostaje tylko na stronie kalkulatora),
//   2) duża kwota (≥ 80 px na obrazku 1080 px – na telefonie ok. 25 px; od 100 zł pełne złote z „ok.” – N229b), pytanie najwyżej 3 linie, „co zmienić” (hasło z RANKING) najwyżej 2 linie,
//   3) przycisk pod wynikiem (telefon, udawany navigator.share): wysyła JEDEN plik PNG, a tekst wiadomości to „Sprawdź swoje:” + krótki adres
//      z ?z=obraz – liczby wpisane przez użytkownika tylko po „#” (N409: odbiorca widzi wynik nadawcy; test_liczby.js); nic nie idzie do sieci poza plikami strony,
//   4) /moje-rachunki/: po wpisaniu kwot obrazek z sumą „Możesz zaoszczędzić ok. X zł”; kwot nie ma w adresie ani w tekście wiadomości,
//   5) /okazje/ (N233): KAŻDA oferta ma przycisk; obrazek mieści się, nazwa oferty, kwota = ta sama co na karcie („81 zł”), zdanie wg rodzaju (N252) = to samo co na karcie,
//      „Do kiedy: DD.MM.RRRR” (jak na karcie), pasek „SPRAWDŹ” + ilenaprawde.pl/okazje; klik → jeden PNG, tekst „Dobra okazja: …/okazje/?z=obraz”,
//   6) /oszczednosci/ (N233): KAŻDA porada ma przycisk; obrazek jak z kalkulatora (pytanie, kwota roczna z karty, hasło porady, krótki adres /N),
//   7) N235: KAŻDA porada ma `krotko` (≤ 8 słów) – na obrazku pod kwotą dokładnie 1 linijka z tym tekstem, na karcie „Przykład: …” zaraz pod kwotą;
//      kalkulatory z ZALOZENIA (dane.js) – linijka z bieżących pól (zmiana pola → nowy tekst), pozostałe kalkulatory – bez linijki.
//   8) N237: na KAŻDYM obrazku okrągłe logo kanału z img/app/ikona-512.png (wczytane z pliku, ø 200–240 px, piksele logo w kole – nie pusto),
//      brak starego żółtego prostokąta „ILE?” na górze; N237b: zawsze samo logo (bez napisu „ILE NAPRAWDĘ”),
//   9) N237b: założenie pod kwotą znika, gdy jego treść jest już w pytaniu (#53 „Paczka dziennie”; bez wielkości liter i kropki).
//  10) N239: /ceny/zmiany-RRRR/ – obrazek z sumą „Typowy dom zapłaci X zł więcej” (= suma na stronie), założeniem „dla kogo” i listą 3 największych
//      podwyżek (od największej), klik → jeden PNG, tekst „Sprawdź swoje: …/ceny/zmiany-RRRR/?z=obraz”; „Zapisz obrazek w telefonie” = sam PNG.
// Użycie: node test_obrazek.js [--zapisz <katalog> [id …]]   (--zapisz: PNG obrazków wybranych kalkulatorów + moje-rachunki.png)
'use strict';
const path = require('path'), fs = require('fs'), http = require('http');
const KOR = __dirname;
const N214W = require(path.join(KOR, 'strony_n214.js')).WYR_ILE;   // N282: „Najlepsze teraz” po filtrze województwa
const MIME = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.json': 'application/json', '.svg': 'image/svg+xml', '.png': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp', '.woff2': 'font/woff2' };

(async () => {
  let chromium; try { ({ chromium } = require('playwright')); } catch (e) { console.log('Brak modułu playwright – test pominięty.'); process.exit(0); }
  global.window = {}; require(path.join(KOR, 'dane.js'));
  const ids = window.ILE.KALK.map(c => c.id);
  const PAP_OB = `ok. ${Math.round(window.ILE.licz(window.ILE.KALK.find(c => c.id === 'papierosy'), {}).r.sv)}\u00a0zł`;   // N379: cena paczki wg dnia (7530 zł w 2026, 8957 zł od 1.01.2027)
  const a = process.argv.slice(2), iz = a.indexOf('--zapisz'), ZAP = iz >= 0 ? a[iz + 1] : null, ZAP_IDS = iz >= 0 ? a.slice(iz + 2) : [];
  if (ZAP) fs.mkdirSync(ZAP, { recursive: true });
  const srv = http.createServer((q, r) => {
    let f = path.join(KOR, decodeURIComponent(q.url.split('?')[0]));
    if (!f.startsWith(KOR)) { r.writeHead(403).end(); return; }
    if (fs.existsSync(f) && fs.statSync(f).isDirectory()) f = path.join(f, 'index.html');
    if (!fs.existsSync(f)) { r.writeHead(404); r.end(); return; }
    r.writeHead(200, { 'content-type': MIME[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(r);
  });
  await new Promise(r => srv.listen(0, '127.0.0.1', r));
  const B = `http://127.0.0.1:${srv.address().port}`, bledy = [], obce = new Set();
  const b = await chromium.launch(), ctx = await b.newContext({ viewport: { width: 375, height: 667 }, isMobile: true, hasTouch: true, reducedMotion: 'reduce' });
  await ctx.route('**/*', r => { const u = r.request().url(); if (!u.startsWith(B)) { obce.add(new URL(u).host); return r.abort(); } return r.continue(); });
  // udawany navigator.share: zapamiętuje, co poszłoby do WhatsAppa / Messengera
  await ctx.addInitScript(() => {
    window.__wyslane = [];
    navigator.canShare = d => !!(d && d.files && d.files.length);
    navigator.share = async d => { window.__wyslane.push({ text: d.text, url: d.url, pliki: (d.files || []).map(f => ({ n: f.name, t: f.type, s: f.size })) }); };
  });
  // N237: każdy narysowany obrazek – kontrola logo (okrągłe logo kanału z img/app/ikona-512.png zamiast żółtego „ILE?”):
  //   logo wczytane z pliku strony (nie zapasowy rysunek), w kole są piksele logo (ciemne tło + żółty blok, nie pusto),
  //   w górnym pasie poza kołem brak żółtego (stary prostokąt „ILE?”); liczymy też obrazki z nazwą „ILE NAPRAWDĘ” pod logo.
  const logoIle = { n: 0, nazwa: 0 };
  await ctx.exposeFunction('__logoZlicz', nazwa => { logoIle.n++; if (nazwa) logoIle.nazwa++; });
  await ctx.addInitScript(() => {
    const spr = cv => {
      const u = cv._u, L = u && u.logo; if (!u) return cv;
      if (window.__logoZlicz) window.__logoZlicz(!!(L && L.nazwa));
      if (!L) { u.bledy.push('brak logo na obrazku (N237)'); return cv; }
      if (L.nazwa) u.bledy.push('napis „ILE NAPRAWDĘ” pod logo – ma być samo logo (N237b)');
      if (!L.plik) u.bledy.push('logo nie wczytało się z img/app/ikona-512.png (zapasowy rysunek)');
      const x = cv.getContext('2d'), y0 = 30, h = 270, dane = x.getImageData(0, y0, cv.width, h).data;
      let w = 0, ciemne = 0, zolte = 0, zolteObok = 0;
      for (let yy = 0; yy < h; yy += 2) for (let xx = 100; xx < cv.width - 100; xx += 2) {
        const i = (yy * cv.width + xx) * 4, r = dane[i], g = dane[i + 1], b = dane[i + 2], zol = r > 200 && g > 150 && b < 130;
        const odl = Math.hypot(xx - L.cx, yy + y0 - L.cy);
        if (odl < L.r * 0.9) { w++; if (r + g + b < 150) ciemne++; if (zol) zolte++; }
        else if (odl > L.r + 12 && zol) zolteObok++;
      }
      if (L.r < 100 || L.r > 120) u.bledy.push(`logo ø ${2 * L.r} px (oczekiwane 200–240)`);
      if (ciemne / w < 0.15 || zolte / w < 0.05) u.bledy.push(`logo puste albo niepełne (ciemne ${Math.round(100 * ciemne / w)}%, żółte ${Math.round(100 * zolte / w)}%)`);
      if (zolteObok > 20) u.bledy.push(`stary żółty prostokąt „ILE?” na górze obrazka (${zolteObok} żółtych punktów poza logo)`);
      return cv;
    };
    let O; Object.defineProperty(window, 'ILE_OBRAZ', { configurable: true, get: () => O,
      set: v => { if (v && v.rysuj && !v.rysuj.__n237) { const r = v.rysuj; v.rysuj = function () { return spr(r.apply(this, arguments)); }; v.rysuj.__n237 = true; } O = v; } });
  });
  const p = await ctx.newPage();

  // N234b: czekamy na wywołanie okna udostępniania (wolniejszy serwer Actions: rysowanie + czcionki > 1,5 s), najwyżej 8 s
  const czekajShare = () => p.waitForFunction(() => window.__wyslane && window.__wyslane.length > 0, null, { timeout: 8000 }).catch(() => {});
  const zapisz = async (nazwa, d) => { const u = await p.evaluate(dd => window.ILE_OBRAZ.rysuj(dd).toDataURL('image/png'), d); fs.writeFileSync(path.join(ZAP, nazwa), Buffer.from(u.split(',')[1], 'base64')); };
  const sprawdzUklad = (id, u) => {
    u.bledy.forEach(x => bledy.push(`${id}: ${x}`));
    const kw = u.linie.find(l => l.kwota);
    if (kw && kw.px < 80) bledy.push(`${id}: kwota za mała na obrazku (${kw.px} px, min 80)`);
    // N229b: od 100 zł pełne złote z „ok.” (poniżej 100 zł – jak na stronie)
    if (kw && /(^|\D)\d{3,}(?:[\s\u00a0]\d{3})*,\d{1,2}[\s\u00a0]*zł/.test(kw.t)) bledy.push(`${id}: kwota od 100 zł z groszami na obrazku: „${kw.t}”`);
    if (kw && /^ok\.\s*\d{1,2}(,\d+)?[\s\u00a0]*zł$/.test(kw.t)) bledy.push(`${id}: „ok.” przy kwocie poniżej 100 zł: „${kw.t}”`);
  };
  for (const id of ids) {
    await p.goto(`${B}/kalkulatory/${id}/?test=1`, { waitUntil: 'load' });
    await p.evaluate(() => window.ILE_OBRAZ.fonty());
    const w = await p.evaluate(id => {
      const c = window.ILE.KALK.find(k => k.id === id), { v, r } = window.ILE.licz(c);
      const d = window.ILE_OBRAZ.zKalkulatora(c, r, v, document.getElementById('h1').textContent.trim()), cv = window.ILE_OBRAZ.rysuj(d), u = cv._u;
      const ile = co => u.linie.filter(l => l.co === co).length;
      return { d, u: { bledy: u.bledy, linie: u.linie.map(l => ({ t: l.t, px: l.px, kwota: !!l.kwota, co: l.co })), blok: u.blok }, wym: [cv.width, cv.height], lp: ile('P'), lr: ile('R'), lz: u.linie.filter(l => l.co === 'Z').map(l => l.t), zEf: u.zalozenie, maZ: !!(window.ILE.ZALOZENIA || {})[id],
        przycisk: (document.getElementById('share') || {}).textContent, zap: (document.getElementById('share-zap') || {}).textContent };
    }, id);
    if (w.wym[0] !== 1080 || w.wym[1] !== 1350) bledy.push(`${id}: obrazek ${w.wym.join('×')} zamiast 1080×1350`);
    sprawdzUklad(id, w.u);
    if (id === 'papierosy' && (w.u.linie.find(l => l.kwota) || {}).t !== PAP_OB) bledy.push(`papierosy: kwota na obrazku „${(w.u.linie.find(l => l.kwota) || {}).t}” zamiast „${PAP_OB}”`);
    if (w.lp > 3) bledy.push(`${id}: pytanie w ${w.lp} liniach (max 3)`);
    if (w.lr > 2) bledy.push(`${id}: „co zmienić” w ${w.lr} liniach (max 2)`);
    // N235: założenie pod kwotą – tylko kalkulatory z ZALOZENIA, zawsze 1 linia
    // N237b: założenie, którego treść jest już w pytaniu (#53 „Paczka dziennie”), na obrazku nie występuje
    if (w.maZ && w.zEf && (w.lz.length !== 1 || w.lz[0] !== w.zEf)) bledy.push(`${id}: brak założenia pod kwotą albo więcej niż 1 linia (${JSON.stringify(w.lz)})`);
    if (w.maZ && !w.zEf && w.lz.length) bledy.push(`${id}: założenie „${w.lz[0]}” powtarza pytanie, a jest na obrazku`);
    if (id === 'papierosy' && w.lz.length) bledy.push(`papierosy: pod kwotą „${w.lz[0]}”, choć pytanie kończy się „Paczka dziennie” (N237b)`);
    if (!w.maZ && w.lz.length) bledy.push(`${id}: założenie pod kwotą, choć kalkulatora nie ma w ZALOZENIA`);
    if (!/^ilenaprawde\.pl\/(\d+|kalkulatory\/[a-z0-9-]+)$/.test(w.d.adres)) bledy.push(`${id}: zły adres na obrazku: ${w.d.adres}`);
    if (!/\?z=obraz$/.test(w.d.link)) bledy.push(`${id}: link bez ?z=obraz: ${w.d.link}`);
    if (!w.d.k && !w.d.b) bledy.push(`${id}: brak wyniku na obrazku`);
    // N231b: na obrazku tylko główne zdanie z kwotą – bez dopisku po myślniku (np. „ – 4,17 zł za sekundę” w fajerwerkach)
    if (/\s[\u2013\u2014](\s|$)|^[\u2013\u2014]/.test(w.d.a + ' ' + w.d.b) || w.u.linie.some(l => (l.co === 'A' || l.co === 'B') && /(^|\s)[\u2013\u2014](\s|$)/.test(l.t)))
      bledy.push(`${id}: zdanie na obrazku z dopiskiem po myślniku: „${w.d.a} … ${w.d.b}”`);
    const oczek = id === 'papierosy' ? 'Udostępnij komuś, kto pali' : 'Udostępnij';
    if ((w.przycisk || '').trim() !== oczek) bledy.push(`${id}: napis przycisku „${w.przycisk}” zamiast „${oczek}”`);
    if ((w.zap || '').trim() !== 'Zapisz obrazek w telefonie') bledy.push(`${id}: brak linku „Zapisz obrazek w telefonie” pod „Udostępnij”`);
    console.log(`  ${id.padEnd(20)} ${w.d.adres.padEnd(38)} kwota ${String((w.u.linie.find(l => l.kwota) || {}).px || '–').padStart(3)} px, skala ${w.u.blok.skala} | ${(w.u.linie.find(l => l.kwota) || {}).t || ''}${w.lz.length ? ' | ' + w.lz[0] : ''} | ${w.d.rada || '–'}`);
    if (ZAP && ZAP_IDS.includes(id)) await zapisz(`${id}.png`, w.d);
  }
  // przycisk na „telefonie”: zmiana liczby → klik → jeden PNG, tekst bez liczb użytkownika
  for (const [id, pole, wart] of [['czajnik', 'f_d', '7'], ['papierosy', 'f_c', '23,47']]) {
    await p.goto(`${B}/kalkulatory/${id}/?test=1`, { waitUntil: 'load' });
    await p.fill('#' + pole, wart); await p.click('#share'); await czekajShare();
    const s = await p.evaluate(() => window.__wyslane);
    if (s.length !== 1 || s[0].pliki.length !== 1 || s[0].pliki[0].t !== 'image/png' || !(s[0].pliki[0].s > 20000)) bledy.push(`${id}: przycisk nie wysłał jednego obrazka PNG (${JSON.stringify(s)})`);
    else {
      if (!/^Sprawdź swoje: https:\/\/ilenaprawde\.pl\/kalkulatory\/[a-z0-9-]+\/\?z=obraz#wynik=1&[^?]+$/.test(s[0].text)) bledy.push(`${id}: tekst wiadomości „${s[0].text}”`);
      if (s[0].text.split('#')[0].includes(wart) || s[0].url)   // N409: liczby nadawcy tylko po „#”
        bledy.push(`${id}: liczba użytkownika albo osobny adres w wiadomości`);
      console.log(`  klik ${id}: ${s[0].pliki[0].n} (${Math.round(s[0].pliki[0].s / 1024)} KB), „${s[0].text}”`);
    }
    if (!p.url().endsWith(`/kalkulatory/${id}/?test=1`)) bledy.push(`${id}: adres strony zmienił się po kliknięciu: ${p.url()}`);
  }
  // N235: założenie z BIEŻĄCYCH pól użytkownika (woda: 3 osoby; N266: Wigilia – 8 osób)
  for (const [id, pole, wart, ocz] of [['woda', 'f_os', '3', '3 osoby, po 1,5 l dziennie.'], ['wigilia', 'f_o', '8', 'Kolacja wigilijna dla 8 osób, 7 potraw.']]) {   // N266: Wigilia – liczba osób z pola
    await p.goto(`${B}/kalkulatory/${id}/?test=1`, { waitUntil: 'load' });
    await p.fill('#' + pole, wart);
    const z = await p.evaluate(([id, pole, wart]) => { const c = window.ILE.KALK.find(k => k.id === id), zm = {}; zm[pole.slice(2)] = wart; const { v, r } = window.ILE.licz(c, zm);
      return window.ILE_OBRAZ.zKalkulatora(c, r, v, '').zalozenie; }, [id, pole, wart]);
    if (z !== ocz) bledy.push(`${id}: po zmianie pola założenie „${z}” zamiast „${ocz}”`); else console.log(`  założenie ${id} po zmianie: „${z || '(brak – Twoje liczby)'}”`);
  }
  // N237b: założenie powtarzające pytanie znika (bez wielkości liter i kropki); inne zostaje
  { const P = await p.evaluate(() => [
      ['Ile kosztuje palenie? Paczka dziennie', 'Paczka dziennie.', ''],
      ['ILE KOSZTUJE PALENIE? PACZKA DZIENNIE.', 'paczka  dziennie', ''],
      ['Ile kosztuje palenie? Paczka dziennie', 'Paczka papierosów dziennie.', 'Paczka papierosów dziennie.'],
      ['Ile kosztuje Wigilia 2026? Dom czy catering', 'Wigilia dla 4 osób, 7 potraw.', 'Wigilia dla 4 osób, 7 potraw.'],
      ['Ile prądu zużywa czajnik?', '', '']
    ].map(([pyt, zalozenie, ocz]) => { const cv = window.ILE_OBRAZ.rysuj({ pyt, a: 'Kosztuje', k: 7529.95, b: 'rocznie.', zalozenie, adres: 'ilenaprawde.pl/53' });
      const Z = cv._u.linie.filter(l => l.co === 'Z').map(l => l.t); return { pyt, zalozenie, ocz, f: window.ILE_OBRAZ.zalNaObrazku({ pyt, zalozenie }), Z }; }));
    P.forEach(c => { if (c.f !== c.ocz || (c.ocz ? c.Z.length !== 1 || c.Z[0] !== c.ocz : c.Z.length)) bledy.push(`N237b: pytanie „${c.pyt}”, założenie „${c.zalozenie}” → „${c.f}” / na obrazku ${JSON.stringify(c.Z)} zamiast „${c.ocz}”`); });
    console.log(`  N237b: założenie powtarzające pytanie – ${P.length} przypadków sprawdzonych`); }
  // N234: „Zapisz obrazek w telefonie” – pobiera PNG, bez okna udostępniania
  const zapisDl = async (sel, nazwa) => {
    await p.evaluate(() => { window.__wyslane = []; });
    if (!await p.isVisible(sel)) { bledy.push(`${nazwa}: link „Zapisz obrazek w telefonie” niewidoczny na telefonie`); return; }
    const [dl] = await Promise.all([p.waitForEvent('download', { timeout: 8000 }).catch(() => null), p.click(sel)]);
    const s = await p.evaluate(() => window.__wyslane);
    if (!dl || !/\.png$/.test(dl.suggestedFilename())) bledy.push(`${nazwa}: „Zapisz obrazek w telefonie” nie pobrał PNG`);
    else console.log(`  zapisz ${nazwa}: ${dl.suggestedFilename()}`);
    if (s.length) bledy.push(`${nazwa}: „Zapisz…” otworzył okno udostępniania`);
  };
  await p.goto(`${B}/kalkulatory/czajnik/?test=1`, { waitUntil: 'load' });
  await zapisDl('#share-zap', 'czajnik');
  // Moje rachunki
  await p.goto(`${B}/moje-rachunki/?test=1`, { waitUntil: 'load' });
  if (await p.isVisible('#mr-obr')) bledy.push('moje-rachunki: przycisk obrazka widoczny bez wpisanych kwot');
  for (const [id, x] of [['prad', '250'], ['seriale', '120'], ['telefon', '95']]) { await p.click(`.mr-k[data-id="${id}"]`); await p.fill('#i-' + id, x); }
  await p.waitForTimeout(200);
  if (!await p.isVisible('#mr-obr')) bledy.push('moje-rachunki: brak przycisku „Udostępnij” przy wyniku');
  if ((await p.textContent('#mr-obr')).trim() !== 'Udostępnij') bledy.push('moje-rachunki: napis przycisku inny niż „Udostępnij”');
  await p.evaluate(() => window.ILE_OBRAZ.fonty());
  const m = await p.evaluate(() => { const zd = document.getElementById('mr-zd').textContent; return { zd, przycisk: document.getElementById('mr-obr').textContent }; });
  await p.click('#mr-obr'); await czekajShare();
  const sm = await p.evaluate(() => window.__wyslane);
  if (sm.length !== 1 || sm[0].pliki[0].t !== 'image/png') bledy.push('moje-rachunki: przycisk nie wysłał obrazka');
  else {
    if (sm[0].text !== 'Sprawdź swoje: https://ilenaprawde.pl/moje-rachunki/?z=obraz') bledy.push(`moje-rachunki: tekst wiadomości „${sm[0].text}”`);
    console.log(`  klik moje-rachunki: ${sm[0].pliki[0].n} (${Math.round(sm[0].pliki[0].s / 1024)} KB), „${sm[0].text}” | wynik na stronie: ${m.zd}`);
  }
  { const U = new URL(p.url()); if (U.search !== '?test=1' || U.hash) bledy.push('moje-rachunki: coś doszło do adresu strony: ' + p.url()); }
  await zapisDl('#mr-zap', 'moje-rachunki');
  // układ obrazka z „Moich rachunków” (te same dane, które poszły po kliknięciu)
  const ur = await p.evaluate(() => {
    const zd = document.getElementById('mr-zd'), b = zd.querySelector('b');
    const d = { pyt: document.getElementById('h1').textContent.trim(), a: 'Możesz zaoszczędzić ok.', k: b ? b.textContent : null, b: 'rocznie', kol: 'green', rada: (document.querySelector('.mr-r') || {}).textContent || '', adres: 'ilenaprawde.pl/moje-rachunki', link: window.ILE_OBRAZ.link('/moje-rachunki/') };
    const u = window.ILE_OBRAZ.rysuj(d)._u; return { d, u: { bledy: u.bledy, linie: u.linie.map(l => ({ t: l.t, px: l.px, kwota: !!l.kwota })) } };
  });
  sprawdzUklad('moje-rachunki', ur.u);
  if (ZAP) await zapisz('moje-rachunki.png', ur.d);
  // N233: /okazje/ – każda oferta
  await p.goto(`${B}/okazje/?test=1`, { waitUntil: 'load' });
  await p.evaluate(() => window.ILE_OBRAZ.fonty());
  const ok = await p.evaluate(() => [...document.querySelectorAll('.ok')].filter(a => !a.hidden).map(a => {
    const D = { id: a.dataset.id, t: a.dataset.t || a.querySelector('.rk-t').textContent.trim(),   // N278: w linii skrócona nazwa (marka), pełny tytuł w data-t
      kwota: a.querySelector('.rk-kw b').textContent.trim(),
      kiedy: (([...a.querySelectorAll('.ok-w')].find(x => /Do kiedy/.test(x.textContent)) || {}).textContent || '').replace(/\s+/g, ' ').trim(),
      dla: (([...a.querySelectorAll('.ok-w')].find(x => /Dla kogo/.test(x.textContent)) || {}).textContent || '').replace(/^Dla kogo:\s*/, '').trim(),
      przycisk: (a.querySelector('.ok-obr') || {}).textContent || '', ics: ((a.querySelector('.ok-ics') || {}).textContent || '').trim(), zd: [a.querySelector('.ok-zd'), a.querySelector('.ok-nc')].filter(Boolean).map(x => x.textContent).join(' ').replace(/\s+/g, ' ').trim(),   /* N278b: „Normalna cena” w osobnym akapicie */ zap: !!a.querySelector('.ok-b .ok-zap'), op: ((a.querySelector('.ok-op') || {}).textContent || '').trim(), obokIcs: !!a.querySelector('.ok-b .ok-obr') && (!!a.querySelector('.ok-b .ok-ics') || a.dataset.przyp === ''), bezPrzyp: a.dataset.przyp === '' };   /* N324: oferta stała bez terminu – bez przypomnienia */
    return D;
  }));
  const okD = await p.evaluate(() => { const s = [...document.scripts].map(x => x.textContent).find(t => /var D=\[/.test(t)); return JSON.parse(/var D=(\[.*?\]),dz=/.exec(s)[1]); });
  if (!ok.length) bledy.push('okazje: brak ofert na stronie');
  // N252: „Najlepsze teraz” = 3 pierwsze karty; N282b (decyzja Pawła 3.12.2026): bez limitu liczby aktywnych ofert (dawniej ostrzeżenie > 20, błąd > 25)
  { const N214 = require(path.join(KOR, 'strony_n214.js'));
    const nAtr = await p.evaluate(() => [...document.querySelectorAll('.ok[data-kat="atrakcje"]')].filter(a => !a.hidden).length);
    console.log(`  okazje: ${ok.length} aktywnych${nAtr ? `, w tym ${nAtr} atrakcji dla rodzin` : ''} (bez limitu – N282b)`);
    const wyr = await p.evaluate(() => [...document.querySelectorAll('.ok.ok-wyr')].length);
    if (wyr !== Math.min(N214.WYR_ILE, ok.length)) bledy.push(`okazje: „Najlepsze teraz” ma ${wyr} ofert zamiast ${Math.min(N214.WYR_ILE, ok.length)}`); }
  for (const o of ok) {
    const od = okD.find(x => x.id === o.id);
    if (!od) { bledy.push(`okazje ${o.id}: brak danych obrazka`); continue; }
    if (o.przycisk.trim() !== 'Udostępnij' || !o.obokIcs) bledy.push(`okazje ${o.id}: brak przycisku „Udostępnij” obok „Ustaw przypomnienie”`);
    if (!o.bezPrzyp && o.ics !== 'Ustaw przypomnienie') bledy.push(`okazje ${o.id}: przycisk kalendarza „${o.ics}” zamiast „Ustaw przypomnienie” (N252)`);
    if (!o.zap) bledy.push(`okazje ${o.id}: brak linku „Zapisz obrazek w telefonie”`);
    if (/\s{2,}|\d[\s\u00a0]{2,}zł/.test(o.kwota)) bledy.push(`okazje ${o.id}: podwójna spacja w kwocie „${o.kwota}”`);
    const w = await p.evaluate(od => { const d = window.ILE_OBRAZ.zOkazji(od), u = window.ILE_OBRAZ.rysuj(d)._u; return { d, u: { bledy: u.bledy, linie: u.linie.map(l => ({ t: l.t, px: l.px, kwota: !!l.kwota, co: l.co, adres: !!l.adres })), blok: u.blok } }; }, od);
    sprawdzUklad('okazje ' + o.id, w.u);
    const kw = w.u.linie.find(l => l.kwota), nb = t => String(t || '').replace(/[\s\u00a0]+/g, ' ').trim();
    if (!kw || nb(kw.t) !== nb(o.kwota)) bledy.push(`okazje ${o.id}: kwota na obrazku „${kw && kw.t}” ≠ na karcie „${o.kwota}”`);
    if (w.d.pyt.replace(/\u00a0/g, ' ') !== o.t) bledy.push(`okazje ${o.id}: nazwa oferty na obrazku „${w.d.pyt}”`);
    // N252: zdanie wg rodzaju – na obrazku te same słowa co na karcie (a · kwota · b), bez dawnego „zostaje w kieszeni”
    // N252b: bez dopisku „jeśli i tak płacisz…”; oferta na start – nad kwotą „okres za cenę – zwykle”, duża kwota = zwykła cena
    const bezKr = t => nb(t).replace(/\.$/, ''), zdObr = bezKr([w.d.a, w.d.k, w.d.b].filter(Boolean).join(' ')), zdKarta = bezKr(o.zd);
    if ((!od.za && !od.zb) || /zostaje w kieszeni/.test(w.d.b)) bledy.push(`okazje ${o.id}: na obrazku zdanie „${w.d.b}” zamiast zdania wg rodzaju`);
    else if (/i tak płacisz/.test(o.zd + ' ' + zdObr)) bledy.push(`okazje ${o.id}: dawny dopisek „jeśli i tak płacisz…” (N252b – usunięty)`);
    else if (zdObr !== zdKarta) bledy.push(`okazje ${o.id}: zdanie na obrazku „${zdObr}” ≠ na karcie „${zdKarta}”`);
    // N324: jednorazowa opłata (instalacja, starter) – na karcie i na obrazku pod kwotą, ta sama
    if ((od.op ? '+ ' + od.op : '') !== o.op) bledy.push(`okazje ${o.id}: opłata na karcie „${o.op}” ≠ w danych „${od.op || ''}”`);
    else if (od.op && nb(w.d.zalozenie) !== nb(o.op)) bledy.push(`okazje ${o.id}: na obrazku brak linijki „${o.op}” pod kwotą`);
    const dtL = w.u.linie.filter(l => l.co === 'T'), dt = dtL.length ? { t: dtL.map(l => l.t).join(' ') } : null;   // N339: termin może mieć 2 linie
    if (!dt || nb(dt.t) !== nb(o.kiedy)) bledy.push(`okazje ${o.id}: termin na obrazku „${dt && dt.t}” ≠ na karcie „${o.kiedy}”`);
    if (od.do && !/^Do kiedy: \d{2}\.\d{2}\.\d{4}$/.test(dt ? dt.t : '')) bledy.push(`okazje ${o.id}: brak daty na obrazku`);
    if (w.u.linie.filter(l => l.co === 'R').length > 2) bledy.push(`okazje ${o.id}: „Dla kogo” w więcej niż 2 liniach`);
    if (w.d.adres !== 'ilenaprawde.pl/okazje' || !w.u.linie.some(l => l.adres && l.t === 'ilenaprawde.pl/okazje')) bledy.push(`okazje ${o.id}: zły krótki adres „${w.d.adres}”`);
    if (w.d.link !== 'https://ilenaprawde.pl/okazje/?z=obraz#o-' + o.id) bledy.push(`okazje ${o.id}: link „${w.d.link}”`);
    console.log(`  okazja ${o.id.padEnd(16)} ${(kw && kw.t || '').padEnd(8)} ${kw ? kw.px : '–'} px, skala ${w.u.blok.skala} | ${dt && dt.t}`);
    if (ZAP) await zapisz(`okazja-${o.id}.png`, w.d);
  }
  // klik na „telefonie” (pierwsza oferta)
  await p.evaluate(() => { window.__wyslane = []; });
  const ok1 = await p.evaluate(() => document.querySelector('.ok:not([hidden])').dataset.id);
  await p.click('.ok:not([hidden]) .rk-x');   // N278: szczegóły (z przyciskami) rozwijają się po dotknięciu linii
  await p.click('.ok:not([hidden]) .ok-obr'); await czekajShare();
  { const s = await p.evaluate(() => window.__wyslane);
    if (s.length !== 1 || s[0].pliki.length !== 1 || s[0].pliki[0].t !== 'image/png' || !(s[0].pliki[0].s > 20000)) bledy.push(`okazje: przycisk nie wysłał jednego obrazka PNG (${JSON.stringify(s)})`);
    else if (s[0].text !== 'Dobra okazja: https://ilenaprawde.pl/okazje/?z=obraz#o-' + ok1 || s[0].url) bledy.push(`okazje: tekst wiadomości „${s[0].text}”`);
    else console.log(`  klik okazje: ${s[0].pliki[0].n} (${Math.round(s[0].pliki[0].s / 1024)} KB), „${s[0].text}”`); }
  await zapisDl('.ok:not([hidden]) .ok-zap', 'okazje');
  // N282: „Twoje województwo” – jest tylko przy ≥ 1 atrakcji; filtruje TYLKO atrakcje; „Najlepsze teraz” = 3 z widocznych; brak atrakcji → jedna linijka; wybór w localStorage
  { const st = await p.evaluate(() => { const s = document.getElementById('ok-woj'), f = document.getElementById('ok-wf');
      const atr = [...document.querySelectorAll('.ok[data-kat="atrakcje"]')].filter(a => !a.hidden);
      return { jest: !!(s && f && !f.hidden), atr: atr.length, bezWoj: atr.filter(a => !a.dataset.woj).map(a => a.dataset.id), opcje: s ? [...s.options].map(o => o.value) : [],
        wojKart: [...new Set(atr.map(a => a.dataset.woj))].sort(), znak: atr.filter(a => !(a.querySelector('.ok-do') || {}).textContent || !a.querySelector('.ok-do').textContent.includes(a.dataset.woj)).map(a => a.dataset.id) }; });
    if (!!st.atr !== st.jest) bledy.push(`okazje: pole „Twoje województwo” ${st.jest ? 'jest' : 'nie ma go'}, a atrakcji jest ${st.atr} (ma być od 1 atrakcji – N282)`);
    if (st.bezWoj.length) bledy.push(`okazje: atrakcje bez województwa: ${st.bezWoj.join(', ')}`);
    if (st.znak.length) bledy.push(`okazje: w linii listy brak województwa: ${st.znak.join(', ')}`);
    if (st.jest) {
      if (st.opcje[0] !== '' || JSON.stringify(st.opcje.slice(1).sort()) !== JSON.stringify(st.wojKart)) bledy.push(`okazje: lista województw ${JSON.stringify(st.opcje)} ≠ „Cała Polska” + województwa z atrakcjami ${JSON.stringify(st.wojKart)}`);
      for (const w of st.opcje.slice(1).concat('podlaskie-test')) {
        const r = await p.evaluate(w => { const s = document.getElementById('ok-woj');
          if (![...s.options].some(o => o.value === w)) { const o = document.createElement('option'); o.value = w; s.appendChild(o); }
          s.value = w; s.dispatchEvent(new Event('change'));
          const wid = [...document.querySelectorAll('.ok')].filter(a => !a.hidden && getComputedStyle(a).display !== 'none');
          let ls = null; try { ls = localStorage.getItem('ile_okazje_woj_v1'); } catch (e) {}
          return { inne: wid.filter(a => a.dataset.kat === 'atrakcje' && a.dataset.woj !== w).length, ogolne: wid.filter(a => a.dataset.kat !== 'atrakcje').length,
            wszOg: [...document.querySelectorAll('.ok')].filter(a => !a.hidden && a.dataset.kat !== 'atrakcje').length, wyr: wid.filter(a => a.classList.contains('ok-wyr')).length,
            wyrWLiscie: [...document.querySelectorAll('#ok-l-naj > .ok')].filter(a => getComputedStyle(a).display !== 'none').length, zero: !document.getElementById('ok-woj-0').hidden,
            jest: wid.some(a => a.dataset.kat === 'atrakcje'), ls, ile: wid.length }; }, w);
        if (r.inne) bledy.push(`okazje: po wyborze „${w}” widać ${r.inne} atrakcji z innych województw`);
        if (r.ogolne !== r.wszOg) bledy.push(`okazje: po wyborze „${w}” zniknęły okazje ogólnopolskie (${r.ogolne}/${r.wszOg})`);
        if (r.wyr !== Math.min(N214W, r.ile) || r.wyrWLiscie !== r.wyr) bledy.push(`okazje: po wyborze „${w}” „Najlepsze teraz” ma ${r.wyr} (w liście ${r.wyrWLiscie}) zamiast ${Math.min(N214W, r.ile)}`);
        if (r.zero === r.jest) bledy.push(`okazje: po wyborze „${w}” linijka „W tym województwie nie mamy jeszcze atrakcji.” ${r.zero ? 'jest, choć atrakcje są' : 'nie pokazała się'}`);
        if (r.ls !== w) bledy.push(`okazje: wybór „${w}” nie zapamiętany w przeglądarce (${r.ls})`);
      }
      const r0 = await p.evaluate(() => { const s = document.getElementById('ok-woj'); s.value = ''; s.dispatchEvent(new Event('change')); let ls = 'x'; try { ls = localStorage.getItem('ile_okazje_woj_v1'); } catch (e) {}
        return { ls, ile: [...document.querySelectorAll('.ok')].filter(a => !a.hidden && getComputedStyle(a).display !== 'none').length, wsz: [...document.querySelectorAll('.ok')].filter(a => !a.hidden).length }; });
      if (r0.ls !== null || r0.ile !== r0.wsz) bledy.push(`okazje: „Cała Polska” nie kasuje zapisu albo nie pokazuje wszystkich (${JSON.stringify(r0)})`);
      console.log(`  okazje: filtr „Twoje województwo” – ${st.opcje.length - 1} województw, ${st.atr} atrakcji: OK`);
    } }
  // N282b: „Najlepsze” / „Najnowsze” – od 2 ofert; „Najnowsze” = jedna lista „Najnowsze okazje” wg data-dod (bez daty na końcu), „Najlepsze teraz” schowane;
  //   powrót „Najlepsze” = układ jak przy budowie; wybór w localStorage tylko po kliknięciu („Najlepsze” kasuje); działa razem z filtrem województwa
  { const N214 = require(path.join(KOR, 'strony_n214.js'));
    const s0 = await p.evaluate(() => { const b = [...document.querySelectorAll('#ok-sort button')]; let ls = 'x'; try { ls = localStorage.getItem('ile_okazje_sort_v1'); } catch (e) {}
      return { ile: b.length, nap: b.map(x => x.textContent.trim()), wcis: b.map(x => x.getAttribute('aria-pressed')), ls, bez: [...document.querySelectorAll('.ok')].filter(a => !a.hidden && !a.dataset.dod).map(a => a.dataset.id),
        naj: [...document.querySelectorAll('.ok')].filter(a => !a.hidden && getComputedStyle(a).display !== 'none').map(a => a.dataset.id) }; });
    if (ok.length > 1 && (s0.ile !== 2 || s0.nap.join('|') !== 'Najlepsze|Najnowsze' || s0.wcis.join('|') !== 'true|false')) bledy.push(`okazje: przełącznik kolejności ${JSON.stringify(s0)} – mają być 2 przyciski „Najlepsze” (wciśnięty) i „Najnowsze” (N282b)`);
    if (ok.length < 2 && s0.ile) bledy.push('okazje: przełącznik kolejności przy 1 ofercie (ma być od 2)');
    if (s0.ls !== null) bledy.push(`okazje: kolejność zapisana w przeglądarce bez kliknięcia (${s0.ls})`);
    if (s0.bez.length) console.log(`  UWAGA: okazje bez daty dodania (dod/auto – przy „Najnowsze” na końcu): ${s0.bez.join(', ')}`);
    if (s0.ile) {
      const r = await p.evaluate(() => { document.querySelector('#ok-sort button[data-s="now"]').click();
        const wid = [...document.querySelectorAll('.ok')].filter(a => !a.hidden && getComputedStyle(a).display !== 'none'); let ls = null; try { ls = localStorage.getItem('ile_okazje_sort_v1'); } catch (e) {}
        const L1 = document.getElementById('ok-l-naj'), H2 = document.getElementById('ok-inne');
        return { ids: wid.map(a => a.dataset.id), dod: wid.map(a => a.dataset.dod || ''), r: wid.map(a => +a.dataset.r), wyr: wid.filter(a => a.classList.contains('ok-wyr')).length, l1: !!(L1 && !L1.hidden),
          h2: H2 ? H2.textContent : '', h2w: !!(H2 && !H2.hidden), ls, wcis: [...document.querySelectorAll('#ok-sort button')].map(x => x.getAttribute('aria-pressed')).join('|') }; });
      const zle = r.dod.some((d, i) => i && ((r.dod[i - 1] || '0') < (d || '0') || ((r.dod[i - 1] || '0') === (d || '0') && r.r[i - 1] > r.r[i])));
      if (zle) bledy.push(`okazje: „Najnowsze” – zła kolejność ${JSON.stringify(r.ids.map((x, i) => x + ':' + r.dod[i]))}`);
      if (r.ids.length !== s0.naj.length) bledy.push(`okazje: „Najnowsze” pokazuje ${r.ids.length} ofert zamiast ${s0.naj.length}`);
      if (r.l1 || r.wyr || r.h2 !== 'Najnowsze okazje' || !r.h2w) bledy.push(`okazje: „Najnowsze” – ma być jedna lista „Najnowsze okazje” bez „Najlepsze teraz” (${JSON.stringify({ l1: r.l1, wyr: r.wyr, h2: r.h2 })})`);
      if (r.ls !== 'now' || r.wcis !== 'false|true') bledy.push(`okazje: „Najnowsze” nie zapamiętane / nie wciśnięte (${r.ls}, ${r.wcis})`);
      // razem z filtrem województwa: wybór województwa przy „Najnowsze” chowa obce atrakcje, lista zostaje jedna
      const rw = await p.evaluate(() => { const s = document.getElementById('ok-woj'); if (!s || document.getElementById('ok-wf').hidden) return null;
        const w = [...s.options].map(o => o.value).filter(Boolean)[0]; s.value = w; s.dispatchEvent(new Event('change'));
        const wid = [...document.querySelectorAll('.ok')].filter(a => !a.hidden && getComputedStyle(a).display !== 'none');
        const res = { inne: wid.filter(a => a.dataset.kat === 'atrakcje' && a.dataset.woj !== w).length, l1: !document.getElementById('ok-l-naj').hidden };
        s.value = ''; s.dispatchEvent(new Event('change')); return res; });
      if (rw && (rw.inne || rw.l1)) bledy.push(`okazje: „Najnowsze” + województwo – ${JSON.stringify(rw)}`);
      const r2 = await p.evaluate(() => { document.querySelector('#ok-sort button[data-s="naj"]').click();
        const wid = [...document.querySelectorAll('.ok')].filter(a => !a.hidden && getComputedStyle(a).display !== 'none'); let ls = 'x'; try { ls = localStorage.getItem('ile_okazje_sort_v1'); } catch (e) {}
        return { ids: wid.map(a => a.dataset.id), wyr: wid.filter(a => a.classList.contains('ok-wyr')).length, h2: (document.getElementById('ok-inne') || {}).textContent, ls }; });
      if (JSON.stringify(r2.ids) !== JSON.stringify(s0.naj) || r2.wyr !== Math.min(N214.WYR_ILE, s0.naj.length) || r2.ls !== null || r2.h2 !== 'Pozostałe okazje')
        bledy.push(`okazje: powrót do „Najlepsze” – układ inny niż przy budowie albo zapis nie skasowany (${JSON.stringify({ r2, naj: s0.naj })})`);
      console.log(`  okazje: przełącznik „Najlepsze / Najnowsze” – ${r.ids.length} ofert, najnowsza: ${r.ids[0]} (${r.dod[0] || 'bez daty'}): OK`);
    } }
  // N233: /oszczednosci/ – każda porada z rankingu
  await p.goto(`${B}/oszczednosci/?test=1`, { waitUntil: 'load' });
  await p.evaluate(() => window.ILE_OBRAZ.fonty());
  const rk = await p.evaluate(() => { const D = JSON.parse(document.getElementById('rk-dane').textContent);
    return D.p.map(x => { const li = document.getElementById('r-' + x.id); const d = window.ILE_OBRAZ.zPorady(x), u = window.ILE_OBRAZ.rysuj(d)._u;
      const kp = li && (li.querySelector('.rk-d > .rk-p:first-child') || li.querySelector('.rk-tt .rk-kw + .rk-p'));   // N277: „Przykład: …” = pierwsza linijka szczegółów pod linią z kwotą
      return { x, d, zEf: u.zalozenie, kartaP: kp ? kp.textContent.trim() : '', przycisk: !!(li && li.querySelector('.rk-obr') && li.querySelector('.rk-obr').textContent.trim() === 'Udostępnij' && li.querySelector('.rk-zap')), u: { bledy: u.bledy, linie: u.linie.map(l => ({ t: l.t, px: l.px, kwota: !!l.kwota, co: l.co })), blok: u.blok } }; }); });
  for (const w of rk) {
    const id = 'oszczednosci ' + w.x.id;
    if (!w.przycisk) bledy.push(`${id}: brak przycisku „Udostępnij” z linkiem „Zapisz obrazek w telefonie”`);
    sprawdzUklad(id, w.u);
    if (!w.d.pyt) bledy.push(`${id}: brak pytania`);
    if (w.d.rada !== w.x.t) bledy.push(`${id}: „co zmienić” ≠ hasło porady`);
    // N235: krotko – jest, ≤ 8 słów, na obrazku 1 linijka pod kwotą; na karcie „Przykład: …” zaraz pod kwotą
    if (!w.x.kr || w.x.kr.trim().split(/\s+/).length > 8) bledy.push(`${id}: brak pola krotko albo dłuższe niż 8 słów („${w.x.kr || ''}”)`);
    { const lz = w.u.linie.filter(l => l.co === 'Z'), ocz = w.zEf;   // N237b: krotko powtarzające pytanie → bez linijki
      if (ocz ? (lz.length !== 1 || lz[0].t !== ocz) : lz.length) bledy.push(`${id}: założenie na obrazku ${JSON.stringify(lz.map(l => l.t))} zamiast ${ocz ? '1 linii „' + ocz + '”' : 'braku (powtarza pytanie)'}`); }
    if (!/^Przykład: /.test(w.kartaP)) bledy.push(`${id}: na karcie brak „Przykład: …” zaraz pod kwotą`);
    if (w.u.linie.filter(l => l.co === 'P').length > 3) bledy.push(`${id}: pytanie w więcej niż 3 liniach`);
    if (w.u.linie.filter(l => l.co === 'R').length > 2) bledy.push(`${id}: hasło w więcej niż 2 liniach`);
    if (!/^ilenaprawde\.pl\/(\d+|kalkulatory\/[a-z0-9-]+)$/.test(w.d.adres)) bledy.push(`${id}: zły adres na obrazku: ${w.d.adres}`);
    if (!/\?z=obraz$/.test(w.d.link)) bledy.push(`${id}: link bez ?z=obraz`);
    const kw = w.u.linie.find(l => l.kwota), v = parseFloat(String(kw && kw.t || '').replace(/^ok\.\s*/, '').replace(/[\s\u00a0]/g, '').replace('zł', '').replace(',', '.'));
    if (!(Math.abs(v - w.x.kw) <= 0.51)) bledy.push(`${id}: kwota na obrazku „${kw && kw.t}” ≠ ${w.x.kw} zł z rankingu`);
    if (ZAP && ZAP_IDS.includes(w.x.id)) await zapisz(`porada-${w.x.id}.png`, w.d);
  }
  console.log(`  oszczednosci: ${rk.length} porad, np. ${rk[0] && rk[0].d.adres} | ${rk[0] && (rk[0].u.linie.find(l => l.kwota) || {}).t}`);
  await p.evaluate(() => { window.__wyslane = []; });
  if (await p.$('.rk-x')) await p.click('.rk-x');   // N277: szczegóły porady (z „Udostępnij”) rozwijają się po dotknięciu linii
  await p.click('.rk-obr'); await czekajShare();
  { const s = await p.evaluate(() => window.__wyslane);
    if (s.length !== 1 || s[0].pliki[0].t !== 'image/png') bledy.push('oszczednosci: przycisk nie wysłał obrazka');
    else if (!/^Sprawdź swoje: https:\/\/ilenaprawde\.pl\/(\d+|kalkulatory\/[a-z0-9-]+\/)\?z=obraz$/.test(s[0].text)) bledy.push(`oszczednosci: tekst wiadomości „${s[0].text}”`);
    else console.log(`  klik oszczednosci: ${s[0].pliki[0].n}, „${s[0].text}”`);
    if (!p.url().endsWith('/oszczednosci/?test=1')) bledy.push('oszczednosci: adres strony zmienił się po kliknięciu'); }
  await zapisDl('.rk-zap', 'oszczednosci');
  // N239: /ceny/zmiany-RRRR/ – „Co zdrożeje od 1 stycznia”: obrazek = suma „Typowy dom zapłaci X zł więcej” + 3 największe podwyżki (lista w ramce)
  let zmIle = 0;
  for (const plik of fs.readdirSync(path.join(KOR, 'dane')).filter(n => /^zmiany_\d{4}\.json$/.test(n))) {
    const Zd = JSON.parse(fs.readFileSync(path.join(KOR, 'dane', plik), 'utf8')), sc = `/ceny/zmiany-${Zd.rok}/`, nz = 'zmiany ' + Zd.rok;
    await p.goto(`${B}${sc}?test=1`, { waitUntil: 'load' });
    await p.evaluate(() => window.ILE_OBRAZ.fonty());
    const w = await p.evaluate(() => { const D = JSON.parse(document.getElementById('zm-dane').textContent), d = window.ILE_OBRAZ.zZmian(D, document.getElementById('h1').textContent.trim()), u = window.ILE_OBRAZ.rysuj(d)._u;
      return { D, d, sumaStrona: (document.querySelector('#zm-zd b') || {}).textContent || '', przycisk: (document.getElementById('zm-obr') || {}).textContent || '', zap: !!document.getElementById('zm-zap'),
        u: { bledy: u.bledy, linie: u.linie.map(l => ({ t: l.t, px: l.px, kwota: !!l.kwota, co: l.co, adres: !!l.adres })), blok: u.blok } }; });
    zmIle++;
    sprawdzUklad(nz, w.u);
    if (w.przycisk.trim() !== 'Udostępnij' || !w.zap) bledy.push(`${nz}: brak przycisku „Udostępnij” z linkiem „Zapisz obrazek w telefonie”`);
    const kw = w.u.linie.find(l => l.kwota), nb = t => String(t || '').replace(/[\s\u00a0]+/g, ' ').trim();
    if (!kw || nb(kw.t).replace(/^ok\. /, '') !== nb(w.sumaStrona).replace(/,00 zł$/, ' zł') && !(w.D.kw >= 100)) bledy.push(`${nz}: kwota na obrazku „${kw && kw.t}” ≠ suma na stronie „${w.sumaStrona}”`);
    const L = w.u.linie.filter(l => l.co === 'L');
    if (w.D.lista.length < 1 || w.D.lista.length > 3) bledy.push(`${nz}: na obrazku ${w.D.lista.length} pozycji listy (1–3)`);
    if (L.length !== 1 + 2 * w.D.lista.length) bledy.push(`${nz}: lista na obrazku ma ${L.length} napisów (oczekiwane ${1 + 2 * w.D.lista.length})`);
    for (let i = 1; i < w.D.lista.length; i++) if (w.D.lista[i][1] > w.D.lista[i - 1][1]) bledy.push(`${nz}: lista nie od największej kwoty`);
    if (w.u.linie.filter(l => l.co === 'Z').length !== 1) bledy.push(`${nz}: brak założenia sumy („dla kogo”) pod kwotą`);
    if (w.d.adres !== 'ilenaprawde.pl' + sc.replace(/\/$/, '') || !/\?z=obraz$/.test(w.d.link)) bledy.push(`${nz}: zły adres/link „${w.d.adres}” „${w.d.link}”`);
    console.log(`  ${nz}: ${kw && kw.t} | ${w.D.lista.map(x => x[0] + ' ' + x[1]).join(', ')} | skala ${w.u.blok.skala}`);
    if (ZAP) await zapisz(`zmiany-${Zd.rok}.png`, w.d);
    await p.evaluate(() => { window.__wyslane = []; });
    await p.click('#zm-obr'); await czekajShare();
    { const s = await p.evaluate(() => window.__wyslane);
      if (s.length !== 1 || s[0].pliki[0].t !== 'image/png') bledy.push(`${nz}: przycisk nie wysłał obrazka`);
      else if (s[0].text !== `Sprawdź swoje: https://ilenaprawde.pl${sc}?z=obraz` || s[0].url) bledy.push(`${nz}: tekst wiadomości „${s[0].text}”`);
      else console.log(`  klik ${nz}: ${s[0].pliki[0].n}, „${s[0].text}”`); }
    await zapisDl('#zm-zap', nz);
  }
  if (!zmIle) bledy.push('zmiany: brak strony /ceny/zmiany-RRRR/ (dane/zmiany_RRRR.json)');
  // N234: komputer (bez navigator.share z plikami) – „Udostępnij” = pobranie PNG + link w schowku + komunikat
  { const ctx2 = await b.newContext({ viewport: { width: 1280, height: 900 }, acceptDownloads: true, permissions: ['clipboard-read', 'clipboard-write'] });
    await ctx2.route('**/*', r => r.request().url().startsWith(B) ? r.continue() : r.abort());
    const p2 = await ctx2.newPage();
    await p2.goto(`${B}/kalkulatory/czajnik/?test=1`, { waitUntil: 'load' });
    const [dl] = await Promise.all([p2.waitForEvent('download', { timeout: 8000 }).catch(() => null), p2.click('#share')]);
    await p2.waitForTimeout(300);
    const kom = (await p2.textContent('#msg')).trim(), schowek = await p2.evaluate(() => navigator.clipboard.readText()).catch(() => '');
    if (!dl) bledy.push('komputer: „Udostępnij” nie pobrał obrazka');
    if (kom !== 'Obrazek zapisany, link skopiowany.') bledy.push(`komputer: komunikat „${kom}”`);
    if (!/^https:\/\/ilenaprawde\.pl\/\d+\?z=obraz$/.test(schowek)) bledy.push(`komputer: w schowku „${schowek}”`);
    if (await p2.isVisible('#share-zap')) bledy.push('komputer: link „Zapisz obrazek w telefonie” widoczny na komputerze (Udostępnij i tak zapisuje)');
    console.log(`  komputer: ${dl ? dl.suggestedFilename() : '–'}, „${kom}”, schowek: ${schowek}`);
    await ctx2.close(); }
  if (!obce.size) console.log('  sieć: tylko pliki strony');
  else console.log('  (zablokowane zewnętrzne adresy – np. statystyki: ' + [...obce].join(', ') + ')');
  await b.close(); srv.close();
  console.log(`  logo (N237): ${logoIle.n} narysowanych obrazków sprawdzonych, z napisem pod logo: ${logoIle.nazwa} (ma być 0 – N237b)`);
  if (!logoIle.n) bledy.push('logo: żaden obrazek nie został sprawdzony');
  bledy.forEach(x => console.log('BŁĄD  ' + x));
  console.log(`\nObrazki: ${ids.length} kalkulatorów + Moje rachunki + ${ok.length} okazji + ${rk.length} porad z rankingu + ${zmIle} stron „Co zdrożeje”, błędów: ${bledy.length}`);
  process.exit(bledy.length ? 1 : 0);
})();
