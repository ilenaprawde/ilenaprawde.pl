// N381: strzałki ↑ „najbardziej podrożało” / ↓ „najbardziej potaniało” na /ceny/ (szukaj.js, indeks #czsz) – node test_strzalki.js (Playwright, 375 px)
// Sprawdza: kolejność wg % od największej zmiany, tylko ceny aktualne i zmienione, bez województw, % i zł w każdym wierszu, powrót po ponownym dotknięciu,
// aria, obszar dotyku ≥ 44 px, zawężanie „Szukaj ceny”, brak zapisu w przeglądarce.
const fs = require('fs'), http = require('http'), path = require('path');
const { chromium } = require('playwright');
const zle = [], ok = (w, t) => { if (!w) zle.push(t); };
(async () => {
  const MIME = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.css': 'text/css' };
  const srv = http.createServer((q, r) => { let f = path.join(__dirname, decodeURIComponent(q.url.split('?')[0])); if (fs.existsSync(f) && fs.statSync(f).isDirectory()) f = path.join(f, 'index.html');
    if (!f.startsWith(__dirname) || !fs.existsSync(f)) { r.writeHead(404).end(); return; } r.writeHead(200, { 'content-type': MIME[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(r); });
  await new Promise(r => srv.listen(0, '127.0.0.1', r));
  const B = `http://127.0.0.1:${srv.address().port}`, b = await chromium.launch(), c = await b.newContext({ viewport: { width: 375, height: 667 }, isMobile: true, hasTouch: true, reducedMotion: 'reduce' });
  await c.route('**/*', r => r.request().url().startsWith(B) ? r.continue() : r.abort());
  const p = await c.newPage(); p.on('pageerror', e => zle.push('błąd JS: ' + e.message));
  await p.goto(B + '/ceny/?test=1');
  const E = await p.evaluate(() => JSON.parse(document.getElementById('czsz').textContent).e);
  E.forEach(e => { if (e[13]) ok(e[11] >= 0 && !e[9] && e[10] && (e[13] > 0) === (e[7] === 'up'), `indeks: ${e[3]} nie powinien być sortowany`); });
  const stan = () => p.evaluate(() => ({ so: !document.getElementById('czso').hidden, dz: !document.getElementById('czdz').hidden, az: !document.getElementById('czaz').hidden, h: document.getElementById('hso').textContent, ls: localStorage.length,
    w: [...document.querySelectorAll('#czso-l li')].map(l => ({ id: l.querySelector('a').getAttribute('href').split('#c-')[1], z: (l.querySelector('.czs-z') || {}).textContent || '' })),
    a: [...document.querySelectorAll('.cz-str button')].map(x => x.getAttribute('aria-pressed')), sw: document.documentElement.scrollWidth }));
  const ile = {};
  for (const [k, znak, tyt, i] of [['up', 1, 'Najbardziej podrożało', 0], ['dn', -1, 'Najbardziej potaniało', 1]]) {
    const s = p.locator(`.cz-str [data-sort=${k}]`), r = await s.boundingBox();
    ok(r.height >= 44 && r.width >= 44, `strzałka ${k}: obszar ${r.width} × ${r.height}`);
    ok(await s.getAttribute('aria-label') === tyt && await s.getAttribute('title') === tyt, `strzałka ${k}: aria-label/title`);
    await s.click(); let t = await stan();
    const cel = E.filter(e => e[13] * znak > 0), pr = t.w.map(x => Math.abs(E.find(e => e[3] === x.id)[13])); ile[k] = t.w.length;
    ok(t.so && !t.dz && !t.az && t.h === tyt, `${k}: widoczny tylko widok zmian`);
    ok(t.w.length === cel.length, `${k}: ${t.w.length} wierszy zamiast ${cel.length}`);
    ok(pr.every((x, n) => !n || pr[n - 1] >= x), `${k}: kolejność`);
    t.w.forEach(x => ok(/(zł|gr)/.test(x.z) && /%/.test(x.z) && x.z[0] === (znak > 0 ? '▲' : '▼'), `${k}: ${x.id} bez % / zł: „${x.z}”`));
    ok(t.a[i] === 'true' && t.a[1 - i] === 'false', `${k}: aria-pressed`); ok(t.sw <= 375, `${k}: strona wystaje w bok (${t.sw})`); ok(t.ls === 0, `${k}: zapis w przeglądarce`);
    if (k === 'up') { await p.fill('#czq', 'xyzxyz'); await p.waitForTimeout(150); ok((await stan()).w.length === 0, 'szukanie zawęża listę'); await p.fill('#czq', ''); await p.waitForTimeout(150); }
    await s.click(); t = await stan();
    ok(!t.so && t.dz && t.a.every(x => x === 'false'), `${k}: ponowne dotknięcie wraca do zwykłego widoku`);
  }
  await p.click('#czv [data-w=az]'); await p.click('.cz-str [data-sort=up]'); await p.click('.cz-str [data-sort=dn]'); await p.click('.cz-str [data-sort=dn]');
  const t = await stan(); ok(t.az && !t.so && !t.dz, 'z A–Z strzałka wraca do A–Z');
  await b.close(); srv.close();
  zle.forEach(x => console.log('BŁĄD ' + x)); console.log(`test_strzalki: podrożało ${ile.up}, potaniało ${ile.dn}, błędów ${zle.length}`); process.exit(zle.length ? 1 : 0);
})();
