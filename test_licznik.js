#!/usr/bin/env node
// Ile Naprawdę – N332: liczniki użycia strony (licznik.js). Uruchom po `node zbuduj.js`:  node test_licznik.js   (Playwright; 1 = błąd)
// Telefon 375 px, przechwycone wysyłki do Workera (/l): po wpisaniu liczb w kalkulatorze, „Do ulubionych”, „Udostępnij” i kliknięciu
// powiązanego kalkulatora idą TYLKO „<zdarzenie> <id>” (oblicz garaz…), każde raz; żadna wpisana liczba, adres strony ani nic z pól;
// bez cookies i bez nowych kluczy w pamięci przeglądarki; ?test=1 i wybór „nie licz mnie” = nic nie idzie; zablokowany licznik nie psuje strony.
'use strict';
const fs = require('fs'), path = require('path'), http = require('http');
const KOR = __dirname;
(async () => {
  let chromium; try { ({ chromium } = require('playwright')); } catch (e) { console.log('test_licznik: brak modułu playwright – pominięty'); return; }
  const MIME = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.svg': 'image/svg+xml', '.png': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp', '.woff2': 'font/woff2' };
  const srv = http.createServer((q, r) => { let f = path.join(KOR, decodeURIComponent(q.url.split('?')[0])); if (!f.startsWith(KOR)) { r.writeHead(403).end(); return; }
    if (fs.existsSync(f) && fs.statSync(f).isDirectory()) f = path.join(f, 'index.html'); if (!fs.existsSync(f)) { r.writeHead(404).end(); return; }
    r.writeHead(200, { 'content-type': MIME[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(r); });
  await new Promise(r => srv.listen(0, '127.0.0.1', r));
  const B = `http://127.0.0.1:${srv.address().port}`;
  const bledy = [], ok = (w, t) => { console.log((w ? '  ok  ' : '  BŁĄD ') + t); if (!w) bledy.push(t); };
  const b = await chromium.launch();
  const sesja = async (blokuj) => {
    const ctx = await b.newContext({ viewport: { width: 375, height: 667 }, isMobile: true, hasTouch: true, acceptDownloads: true });
    await ctx.addInitScript(() => { Object.defineProperty(Navigator.prototype, 'webdriver', { get: () => false }); });
    const L = [];
    await ctx.route('**/*', r => {
      const u = r.request().url();
      if (/workers\.dev\/l$/.test(u)) { L.push({ body: r.request().postData() || '', url: u, ciastka: r.request().headers().cookie || '' }); return blokuj ? r.abort() : r.fulfill({ status: 204, body: '' }); }
      return u.startsWith(B) ? r.continue() : r.abort();
    });
    return { ctx, L, p: await ctx.newPage() };
  };
  // 1) kalkulator: wpisane liczby, ulubione, udostępnij, powiązany
  {
    const { ctx, L, p } = await sesja(false);
    const bl = []; p.on('pageerror', e => bl.push(String(e)));
    await p.goto(B + '/kalkulatory/garaz/', { waitUntil: 'load' });
    const ls0 = await p.evaluate(() => Object.keys(localStorage).sort().join(','));
    const pola = await p.$$('#cf input:not([type=hidden])');
    ok(pola.length > 0, `pola kalkulatora: ${pola.length}`);
    for (const [i, x] of pola.slice(0, 2).entries()) { await x.fill(i ? '7531' : '8392'); }
    await p.click('#ul-gw');
    await p.evaluate(() => { navigator.share = undefined; navigator.canShare = undefined; });
    await p.click('#share').catch(() => {});
    await p.waitForTimeout(400);
    const link = await p.$('#mini a[href*="/kalkulatory/"]');
    if (link) { await Promise.all([p.waitForNavigation({ waitUntil: 'load' }).catch(() => {}), link.click()]); }
    await p.waitForTimeout(400);
    const ciala = L.map(x => x.body);
    console.log('  wysłane: ' + JSON.stringify(ciala));
    ok(ciala.includes('oblicz garaz') && ciala.filter(x => x === 'oblicz garaz').length === 1, 'oblicz garaz – raz, mimo kilku wpisów');
    ok(ciala.filter(x => x === 'wejscie garaz').length === 1, 'N366: wejscie garaz – raz na wizytę');
    ok(ciala.includes('ulubione garaz'), 'ulubione garaz');
    ok(ciala.includes('udostepnij garaz'), 'udostepnij garaz');
    ok(!link || ciala.some(x => /^powiazany [a-z0-9-]+$/.test(x) && x !== 'powiazany garaz'), 'powiazany <inny kalkulator>');
    ok(ciala.every(x => /^(wejscie|oblicz|ulubione|przypomnienie|udostepnij|powiazany|dotyczy|przyklad) [a-z0-9-]{1,48}$/.test(x)), 'tylko „zdarzenie id”');
    ok(!ciala.some(x => /8392|7531|\d{3,}/.test(x)) && !L.some(x => /[?&]/.test(x.url)), 'żadna wpisana liczba ani parametr adresu nie idzie do Workera');
    ok(L.every(x => !x.ciastka), 'bez cookies');
    const ls1 = await p.evaluate(() => Object.keys(localStorage).filter(k => k !== 'ile_ulubione_v1' && k !== 'ile_liczby_v1').sort().join(','));
    ok(ls1 === ls0.split(',').filter(k => k && k !== 'ile_ulubione_v1' && k !== 'ile_liczby_v1').join(','), `licznik nie zapisuje nic w pamięci przeglądarki (${ls1 || 'pusto'})`);
    ok(!bl.length, 'bez błędów JS: ' + bl.join(' | '));
    await ctx.close();
  }
  // 2) /oszczednosci/: „Co Cię dotyczy?” i udostępnienie porady; 3) ?test=1 i „nie licz mnie” = nic
  {
    const { ctx, L, p } = await sesja(false);
    await p.goto(B + '/oszczednosci/', { waitUntil: 'load' });
    const k = await p.$('.dt-k'); if (k) await k.click();
    await p.waitForTimeout(200);
    ok(!k || L.some(x => /^dotyczy [a-z0-9-]+$/.test(x.body)), 'dotyczy <tag>: ' + JSON.stringify(L.map(x => x.body)));
    const n0 = L.length;
    await p.goto(B + '/kalkulatory/garaz/?test=1', { waitUntil: 'load' });
    const x = await p.$('#cf input:not([type=hidden])'); if (x) await x.fill('123');
    await p.waitForTimeout(200);
    ok(L.length === n0, '?test=1 → nic nie idzie');
    await p.evaluate(() => localStorage.setItem('nie_licz', '1'));
    await p.goto(B + '/kalkulatory/garaz/', { waitUntil: 'load' });
    const y = await p.$('#cf input:not([type=hidden])'); if (y) await y.fill('124');
    await p.waitForTimeout(200);
    ok(L.length === n0, '„nie licz mnie” → nic nie idzie');
    await ctx.close();
  }
  // 4) zablokowany licznik (blokada reklam) – kalkulator dalej liczy
  {
    const { ctx, p } = await sesja(true);
    const bl = []; p.on('pageerror', e => bl.push(String(e)));
    await p.goto(B + '/kalkulatory/garaz/', { waitUntil: 'load' });
    const x = await p.$('#cf input:not([type=hidden])'); await x.fill('10');
    await p.waitForTimeout(300);
    const kw = await p.textContent('#kw').catch(() => '');
    ok(!bl.length && /\d/.test(kw || ''), `zablokowany licznik – kalkulator liczy dalej (${(kw || '').trim()})`);
    await ctx.close();
  }
  // 5) N333: wejście z asystenta AI – utm_source ALBO odsyłacz, jedno zdarzenie, tylko nazwa asystenta + id strony
  {
    const przyp = [
      ['/kalkulatory/garaz/?utm_source=chatgpt.com', null, 'wejscie_ai chatgpt garaz'],
      ['/ceny/?utm_source=perplexity', null, 'wejscie_ai perplexity ceny'],
      ['/kalkulatory/garaz/', 'https://www.perplexity.ai/search/abc?q=ile+kosztuje+garaz', 'wejscie_ai perplexity garaz'],
      ['/kalkulatory/garaz/', 'https://gemini.google.com/app/123', 'wejscie_ai gemini garaz'],
      ['/kalkulatory/garaz/?utm_source=chatgpt.com', 'https://chatgpt.com/', 'wejscie_ai chatgpt garaz'],   // oba – jedno zdarzenie
      ['/kalkulatory/garaz/?utm_source=some-ai-tool', null, 'wejscie_ai nieznany garaz'],
      ['/kalkulatory/garaz/?utm_source=newsletter', 'https://chatgpt.com/', null],                         // utm wygrywa: nie AI → nic
      ['/kalkulatory/garaz/', 'https://www.google.com/', null],
      ['/kalkulatory/garaz/', 'https://www.bing.com/search?q=x', null],
    ];
    for (const [adr, ref, ocz] of przyp) {
      const { ctx, L, p } = await sesja(false);
      await p.goto(B + adr, ref ? { waitUntil: 'load', referer: ref } : { waitUntil: 'load' });
      await p.waitForTimeout(250);
      const ai = L.map(x => x.body).filter(x => x.startsWith('wejscie_ai'));
      ok(ocz ? ai.length === 1 && ai[0] === ocz : ai.length === 0, `AI ${adr}${ref ? ' ← ' + ref : ''}: ${JSON.stringify(ai)}`);
      ok(!L.some(x => /utm|https?:|chatgpt\.com|perplexity\.ai/.test(x.body)), 'bez adresu i odsyłacza w wysyłce');
      await ctx.close();
    }
  }
  // 6) N344: „Szukaj ceny” na /ceny/ – szukaj_ceny / szukaj_ceny_klik / szukaj_ceny_brak + dział; nigdy wpisany tekst ani nazwa ceny
  {
    const { ctx, L, p } = await sesja(false);
    const bl = []; p.on('pageerror', e => bl.push(String(e)));
    await p.goto(B + '/ceny/', { waitUntil: 'load' });
    if (await p.$('#czq')) {
      await p.fill('#czq', 'mleko'); await p.waitForTimeout(400);
      ok(!L.some(x => /^szukaj_ceny/.test(x.body)), 'szukaj_ceny – nie w trakcie pisania (czeka, aż człowiek przestanie pisać)');
      await p.waitForTimeout(1200);
      await p.fill('#czq', 'mleko 3'); await p.waitForTimeout(1500);
      let c = L.map(x => x.body);
      ok(c.filter(x => x === 'szukaj_ceny ceny').length === 1 && !c.includes('szukaj_ceny_brak ceny'), 'szukaj_ceny ceny – raz na wizytę: ' + JSON.stringify(c));
      const r = await p.$('#czw .czs-r');
      ok(!!r, 'wynik „mleko” na liście');
      if (r) { await Promise.all([p.waitForLoadState('load').catch(() => {}), r.click()]); await p.waitForTimeout(300); }
      c = L.map(x => x.body);
      ok(!r || c.includes('szukaj_ceny_klik ceny'), 'szukaj_ceny_klik ceny po kliknięciu wyniku');
      ok(c.every(x => /^(szukaj_ceny|szukaj_ceny_klik|szukaj_ceny_brak) [a-z-]+$/.test(x)) && !c.some(x => /mleko|\d/.test(x)), 'bez wpisanego tekstu i nazwy ceny: ' + JSON.stringify(c));
      ok(!bl.length, 'bez błędów JS na /ceny/: ' + bl.join(' | '));
    } else ok(false, 'brak pola #czq na /ceny/');
    await ctx.close();
  }
  {
    const { ctx, L, p } = await sesja(false);
    const dz = fs.existsSync(path.join(KOR, 'ceny/zywnosc/index.html')) ? 'zywnosc' : '';
    await p.goto(B + (dz ? '/ceny/zywnosc/' : '/ceny/'), { waitUntil: 'load' });
    if (await p.$('#czq')) {
      await p.fill('#czq', 'qwxzvj'); await p.waitForTimeout(1600);
      const c = L.map(x => x.body), d = dz || 'ceny';
      ok(c.includes('szukaj_ceny ' + d) && c.includes('szukaj_ceny_brak ' + d) && !c.some(x => /qwxzvj/.test(x)), `bez wyniku → szukaj_ceny + szukaj_ceny_brak ${d}: ${JSON.stringify(c)}`);
    }
    await p.goto(B + '/ceny/?q=mas%C5%82o', { waitUntil: 'load' }); await p.waitForTimeout(1600);
    ok(L.some(x => x.body === 'szukaj_ceny ceny') && !L.some(x => /mas/.test(x.body)), 'wejście z kafelka /ceny/?q=… → szukaj_ceny ceny (bez zapytania)');
    await ctx.close();
  }
  // 7) N366: sendBeacon odmawia (false) albo go nie ma – przeglądarka w aplikacji → fetch keepalive bez cookies, to samo „zdarzenie id”
  for (const tryb of ['false', 'brak']) {
    const { ctx, L, p } = await sesja(false);
    await ctx.addInitScript(t => { if (t === 'brak') { try { delete Navigator.prototype.sendBeacon; } catch (e) {} navigator.sendBeacon = undefined; } else navigator.sendBeacon = () => false; }, tryb);
    await p.goto(B + '/kalkulatory/garaz/', { waitUntil: 'load' });
    const x = await p.$('#cf input:not([type=hidden])'); if (x) await x.fill('9');
    await p.waitForTimeout(400);
    const c = L.map(x => x.body);
    ok(c.includes('wejscie garaz') && c.includes('oblicz garaz') && L.every(x => !x.ciastka), `sendBeacon ${tryb} → fetch: ${JSON.stringify(c)}`);
    await ctx.close();
  }
  await b.close(); srv.close();
  console.log(`test_licznik: błędów ${bledy.length}`);
  process.exit(bledy.length ? 1 : 0);
})();
