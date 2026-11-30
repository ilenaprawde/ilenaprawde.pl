#!/usr/bin/env node
// Ile Naprawdę – test „Wyślij jako obrazek” (N229). Playwright (Chromium), zbudowana strona z dysku.
// Dla KAŻDEGO kalkulatora (strona /kalkulatory/<id>/, liczby domyślne) i dla /moje-rachunki/:
//   1) obrazek 1080 × 1350 powstaje w przeglądarce; cały tekst w granicach paragonu, treść mieści się między logo a paskiem,
//   1a) zdanie na obrazku bez dopisku po myślniku (N231b; dopisek zostaje tylko na stronie kalkulatora),
//   2) duża kwota (≥ 80 px na obrazku 1080 px – na telefonie ok. 25 px; od 100 zł pełne złote z „ok.” – N229b), pytanie najwyżej 3 linie, „co zmienić” (hasło z RANKING) najwyżej 2 linie,
//   3) przycisk pod wynikiem (telefon, udawany navigator.share): wysyła JEDEN plik PNG, a tekst wiadomości to „Sprawdź swoje:” + krótki adres
//      z ?z=obraz – bez liczb wpisanych przez użytkownika; nic nie idzie do sieci poza plikami strony,
//   4) /moje-rachunki/: po wpisaniu kwot obrazek z sumą „Możesz zaoszczędzić ok. X zł”; kwot nie ma w adresie ani w tekście wiadomości.
// Użycie: node test_obrazek.js [--zapisz <katalog> [id …]]   (--zapisz: PNG obrazków wybranych kalkulatorów + moje-rachunki.png)
'use strict';
const path = require('path'), fs = require('fs'), http = require('http');
const KOR = __dirname;
const MIME = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.json': 'application/json', '.svg': 'image/svg+xml', '.png': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp', '.woff2': 'font/woff2' };

(async () => {
  let chromium; try { ({ chromium } = require('playwright')); } catch (e) { console.log('Brak modułu playwright – test pominięty.'); process.exit(0); }
  global.window = {}; require(path.join(KOR, 'dane.js'));
  const ids = window.ILE.KALK.map(c => c.id);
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
  const p = await ctx.newPage();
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
      return { d, u: { bledy: u.bledy, linie: u.linie.map(l => ({ t: l.t, px: l.px, kwota: !!l.kwota, co: l.co })), blok: u.blok }, wym: [cv.width, cv.height], lp: ile('P'), lr: ile('R'),
        przycisk: (document.getElementById('share') || {}).textContent };
    }, id);
    if (w.wym[0] !== 1080 || w.wym[1] !== 1350) bledy.push(`${id}: obrazek ${w.wym.join('×')} zamiast 1080×1350`);
    sprawdzUklad(id, w.u);
    if (id === 'papierosy' && (w.u.linie.find(l => l.kwota) || {}).t !== 'ok. 7530\u00a0zł') bledy.push(`papierosy: kwota na obrazku „${(w.u.linie.find(l => l.kwota) || {}).t}” zamiast „ok. 7530 zł”`);
    if (w.lp > 3) bledy.push(`${id}: pytanie w ${w.lp} liniach (max 3)`);
    if (w.lr > 2) bledy.push(`${id}: „co zmienić” w ${w.lr} liniach (max 2)`);
    if (!/^ilenaprawde\.pl\/(\d+|kalkulatory\/[a-z0-9-]+)$/.test(w.d.adres)) bledy.push(`${id}: zły adres na obrazku: ${w.d.adres}`);
    if (!/\?z=obraz$/.test(w.d.link)) bledy.push(`${id}: link bez ?z=obraz: ${w.d.link}`);
    if (!w.d.k && !w.d.b) bledy.push(`${id}: brak wyniku na obrazku`);
    // N231b: na obrazku tylko główne zdanie z kwotą – bez dopisku po myślniku (np. „ – 4,17 zł za sekundę” w fajerwerkach)
    if (/\s[\u2013\u2014](\s|$)|^[\u2013\u2014]/.test(w.d.a + ' ' + w.d.b) || w.u.linie.some(l => (l.co === 'A' || l.co === 'B') && /(^|\s)[\u2013\u2014](\s|$)/.test(l.t)))
      bledy.push(`${id}: zdanie na obrazku z dopiskiem po myślniku: „${w.d.a} … ${w.d.b}”`);
    const oczek = id === 'papierosy' ? 'Wyślij komuś, kto pali' : 'Wyślij jako obrazek';
    if ((w.przycisk || '').trim() !== oczek) bledy.push(`${id}: napis przycisku „${w.przycisk}” zamiast „${oczek}”`);
    console.log(`  ${id.padEnd(20)} ${w.d.adres.padEnd(38)} kwota ${String((w.u.linie.find(l => l.kwota) || {}).px || '–').padStart(3)} px, skala ${w.u.blok.skala} | ${(w.u.linie.find(l => l.kwota) || {}).t || ''} | ${w.d.rada || '–'}`);
    if (ZAP && ZAP_IDS.includes(id)) await zapisz(`${id}.png`, w.d);
  }
  // przycisk na „telefonie”: zmiana liczby → klik → jeden PNG, tekst bez liczb użytkownika
  for (const [id, pole, wart] of [['czajnik', 'f_d', '7'], ['papierosy', 'f_c', '23,47']]) {
    await p.goto(`${B}/kalkulatory/${id}/?test=1`, { waitUntil: 'load' });
    await p.fill('#' + pole, wart); await p.click('#share'); await p.waitForTimeout(1500);
    const s = await p.evaluate(() => window.__wyslane);
    if (s.length !== 1 || s[0].pliki.length !== 1 || s[0].pliki[0].t !== 'image/png' || !(s[0].pliki[0].s > 20000)) bledy.push(`${id}: przycisk nie wysłał jednego obrazka PNG (${JSON.stringify(s)})`);
    else {
      if (!/^Sprawdź swoje: https:\/\/ilenaprawde\.pl\/\d+\?z=obraz$/.test(s[0].text)) bledy.push(`${id}: tekst wiadomości „${s[0].text}”`);
      if (s[0].text.includes(wart) || s[0].url) bledy.push(`${id}: liczba użytkownika albo osobny adres w wiadomości`);
      console.log(`  klik ${id}: ${s[0].pliki[0].n} (${Math.round(s[0].pliki[0].s / 1024)} KB), „${s[0].text}”`);
    }
    if (!p.url().endsWith(`/kalkulatory/${id}/?test=1`)) bledy.push(`${id}: adres strony zmienił się po kliknięciu: ${p.url()}`);
  }
  // Moje rachunki
  await p.goto(`${B}/moje-rachunki/?test=1`, { waitUntil: 'load' });
  if (await p.isVisible('#mr-obr')) bledy.push('moje-rachunki: przycisk obrazka widoczny bez wpisanych kwot');
  for (const [id, x] of [['prad', '250'], ['seriale', '120'], ['telefon', '95']]) { await p.click(`.mr-k[data-id="${id}"]`); await p.fill('#i-' + id, x); }
  await p.waitForTimeout(200);
  if (!await p.isVisible('#mr-obr')) bledy.push('moje-rachunki: brak przycisku „Wyślij jako obrazek” przy wyniku');
  await p.evaluate(() => window.ILE_OBRAZ.fonty());
  const m = await p.evaluate(() => { const zd = document.getElementById('mr-zd').textContent; return { zd, przycisk: document.getElementById('mr-obr').textContent }; });
  await p.click('#mr-obr'); await p.waitForTimeout(1500);
  const sm = await p.evaluate(() => window.__wyslane);
  if (sm.length !== 1 || sm[0].pliki[0].t !== 'image/png') bledy.push('moje-rachunki: przycisk nie wysłał obrazka');
  else {
    if (sm[0].text !== 'Sprawdź swoje: https://ilenaprawde.pl/moje-rachunki/?z=obraz') bledy.push(`moje-rachunki: tekst wiadomości „${sm[0].text}”`);
    console.log(`  klik moje-rachunki: ${sm[0].pliki[0].n} (${Math.round(sm[0].pliki[0].s / 1024)} KB), „${sm[0].text}” | wynik na stronie: ${m.zd}`);
  }
  { const U = new URL(p.url()); if (U.search !== '?test=1' || U.hash) bledy.push('moje-rachunki: coś doszło do adresu strony: ' + p.url()); }
  // układ obrazka z „Moich rachunków” (te same dane, które poszły po kliknięciu)
  const ur = await p.evaluate(() => {
    const zd = document.getElementById('mr-zd'), b = zd.querySelector('b');
    const d = { pyt: document.getElementById('h1').textContent.trim(), a: 'Możesz zaoszczędzić ok.', k: b ? b.textContent : null, b: 'rocznie', kol: 'green', rada: (document.querySelector('.mr-r') || {}).textContent || '', adres: 'ilenaprawde.pl/moje-rachunki', link: window.ILE_OBRAZ.link('/moje-rachunki/') };
    const u = window.ILE_OBRAZ.rysuj(d)._u; return { d, u: { bledy: u.bledy, linie: u.linie.map(l => ({ t: l.t, px: l.px, kwota: !!l.kwota })) } };
  });
  sprawdzUklad('moje-rachunki', ur.u);
  if (ZAP) await zapisz('moje-rachunki.png', ur.d);
  if (!obce.size) console.log('  sieć: tylko pliki strony');
  else console.log('  (zablokowane zewnętrzne adresy – np. statystyki: ' + [...obce].join(', ') + ')');
  await b.close(); srv.close();
  bledy.forEach(x => console.log('BŁĄD  ' + x));
  console.log(`\nObrazki: ${ids.length} kalkulatorów + Moje rachunki, błędów: ${bledy.length}`);
  process.exit(bledy.length ? 1 : 0);
})();
