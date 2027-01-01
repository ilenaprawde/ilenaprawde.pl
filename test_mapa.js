#!/usr/bin/env node
// Ile Naprawdę – N398 (decyzja właściciela 23.12.2026): mapa Polski (mapa_polski.js) na /weekend/, /w-tygodniu/ (też strony województw) i /okazje/. Uruchom po `node zbuduj.js`:
//   node test_mapa.js      (kod 1 = błąd; część w przeglądarce wymaga Playwright)
// Sprawdza: granice bez szpar, 16 województw, linki do istniejących stron, liczby = lista rozwijana, wagę ≤ 25 KB, nic z obcych serwerów, pole dotyku ≥ 44 px
// na 375 i 320 px, widoczność na pierwszym ekranie, zgodność mapy i listy, znacznik ?z=, filtry z adresu, zapis tylko po wyborze, klawiaturę, działanie bez JS,
// a na danych próbnych: wydanie świąteczne z pustym województwem.
'use strict';
const fs = require('fs'), path = require('path'), http = require('http');
const MP = require('./mapa_polski.js'), G = require('./mapa_polski_dane.js'), SW = require('./strony_weekend.js');
const bl = []; let ile = 0;
const ok = (w, o, x) => { ile++; if (!w) { bl.push(o); console.log('BŁĄD ' + o + (x === undefined ? '' : ' → ' + JSON.stringify(x))); } };
const S16 = SW.WOJ.map(w => w[1]).sort();
ok(JSON.stringify(MP.WOJ.map(w => w[1]).sort()) === JSON.stringify(S16) && JSON.stringify(Object.keys(G.granice).sort()) === JSON.stringify(S16) && MP.WOJ.every(w => SW.wojNazwa(w[1]) === w[0]), 'te same 16 województw i nazwy co w strony_weekend.js');
{ // granice: każdy odcinek należy do 2 województw (granica wspólna) albo do 1 (granica kraju); granica kraju = zamknięte pętle → bez szpar i zakładek
  const E = new Map(); let pole = 0, zewn = 0;
  Object.values(G.granice).forEach(d => d.split('Z').filter(Boolean).forEach(r => { const P = r.slice(1).split('L'); P.forEach((p, i) => { const q = P[(i + 1) % P.length], [a, b] = [p, q].map(z => z.split(' ').map(Number)), k = p < q ? p + '|' + q : q + '|' + p; E.set(k, (E.get(k) || 0) + 1); pole += (a[0] * b[1] - b[0] * a[1]) / 2; }); }));
  const st = {}; E.forEach((n, k) => { if (n === 1) { zewn++; k.split('|').forEach(p => { st[p] = (st[p] || 0) + 1; }); } });
  ok([...E.values()].every(n => n <= 2) && Object.values(st).every(n => n % 2 === 0) && E.size - zewn > 200, 'granice: wspólne odcinki identyczne u obu sąsiadów', { wspolne: E.size - zewn, zewn });
  const [wx, wy] = MP.rzut(21.01, 52.23), [bx, by] = MP.rzut(23.16, 53.13), [zx, zy] = MP.rzut(14.55, 53.43); ok(wx > 210 && wx < 250 && wy > 130 && wy < 170 && bx > 280 && by < wy && zx < 30 && zy < 100, 'rzut: Warszawa, Białystok, Szczecin na swoich miejscach', [wx, wy, bx, by, zx, zy]);
}
const attr = (t, n) => (new RegExp(` ${n}="([^"]*)"`).exec(t) || [])[1];
function mapaZ(html, adr) {   // → {A: {woj: {href, lab, akt, n}}, polska}
  const M = html.match(/<div class="mp">[\s\S]*?<\/div>/g) || []; ok(M.length === 1, adr + ': jedna mapa', M.length); if (!M.length) return null;
  const m = M[0]; ok(Buffer.byteLength(m) <= 25 * 1024, adr + ': mapa ≤ 25 KB', Buffer.byteLength(m)); ok(!/https?:|url\(|<image|<script/.test(m), adr + ': nic z obcych serwerów');
  const T = {}; [...m.matchAll(/<text x="([\d.]+)" y="[\d.]+">(.*?)<\/text>/g)].forEach((t, i) => { T[MP.WOJ[i][1]] = +(/class="mp-n"[^>]*>(\d+)</.exec(t[2]) || [0, 0])[1]; });
  const A = {}; [...m.matchAll(/<a [^>]*>/g)].map(x => x[0]).forEach(a => { A[attr(a, 'data-w')] = { href: attr(a, 'href'), lab: attr(a, 'aria-label'), akt: /aria-current/.test(a) }; });
  const w = Object.keys(A).filter(s => s !== 'polska'); ok(JSON.stringify(w.sort()) === JSON.stringify(S16) && A.polska, adr + ': 16 województw i „Cała Polska”', w.length);
  w.forEach(s => { A[s].n = T[s]; const l = A[s].lab || ''; ok(l.startsWith(SW.wojNazwa(s) + ', ') && (T[s] ? l.includes(` ${T[s]} `) : / wkrótce$/.test(l)), `${adr}: nazwa dla czytnika ${s}`, l); });
  return A;
}
function lista(html, id) { const m = new RegExp(`<select id="${id}"[^>]*>(.*?)</select>`).exec(html), o = {}; if (m) [...m[1].matchAll(/<option value="([^"]*)"([^>]*)>([^<]*)</g)].forEach(x => { o[x[1]] = { n: +(/\((\d+)\)$/.exec(x[3]) || [0, 0])[1], akt: /selected/.test(x[2]) }; }); return o; }
const plikStr = u => path.join(__dirname, u, 'index.html');
function stronaOk(html, adr, sc, akt) {
  const A = mapaZ(html, adr); if (!A) return; const O = lista(html, 'we-woj');
  S16.forEach(s => { ok(A[s].href === `${sc}${s}/` && fs.existsSync(plikStr(A[s].href)), `${adr}: link ${s}`, A[s].href); ok(O[s] && O[s].n === A[s].n, `${adr}: liczba ${s} = lista`, [A[s].n, O[s]]); ok(A[s].akt === (s === akt), `${adr}: zaznaczenie ${s}`); });
  ok(A.polska.href === sc && A.polska.akt === !akt && (akt ? O[akt] && O[akt].akt : O.polska && O.polska.akt), adr + ': „Cała Polska” i zaznaczenie listy = mapa');
  ok(!!akt === /<details class="mp-z"><summary>/.test(html), adr + (akt ? ': mapa zwinięta z małą mapką' : ': duża mapa'));
}
// N399: „W okolicy” – włączone: stary adres /w-tygodniu/… ma mapę prowadzącą do /weekend/…; wyłączone: sprawdzamy też próbę /proba/w-okolicy/
const OKOL = SW.OKOL(), ADR = OKOL ? '/weekend/' : '/w-tygodniu/', PROBA = '/proba/w-okolicy/';
// 1.01.2027 (uwaga właściciela: „Moze byc wszedzie nowa?”): na /weekend/… zamiast rysowanej mapy jest mapa miejsc (strony_mapa.js → mapka); województwo z listy, a zwykłe linki zwinięte na dole
const NOWA = fs.readFileSync(plikStr('/weekend/'), 'utf8').includes('id="mk"');
if (NOWA) for (const sc of ['/weekend/', '/w-tygodniu/']) for (const s of ['', ...S16]) { const t = fs.readFileSync(plikStr(sc + s), 'utf8'), O = lista(t, 'we-woj'), a = sc + s;
  ok(!/class="mp"/.test(t) && (t.match(/id="mk"/g) || []).length === 1, a + ': jedna, nowa mapa'); ok(S16.every(x => O[x]) && O.polska && O[s || 'polska'].akt, a + ': lista 16 województw i „Cała Polska”', O);
  const L = (/ol-wo"[^]*?<\/details>/.exec(t) || [''])[0]; ok(S16.every(x => x === s || L.includes(`href="/weekend/${x}/"`)), a + ': zwykłe linki do województw'); }
if (!NOWA) for (const sc of ['/weekend/', '/w-tygodniu/', ...(OKOL ? [] : [PROBA])]) for (const s of ['', ...S16]) stronaOk(fs.readFileSync(plikStr(sc + s), 'utf8'), sc + s, OKOL ? '/weekend/' : sc, s);
const OKA = fs.readFileSync(plikStr('/okazje/'), 'utf8'), JEST_O = /id="ok-woj"/.test(OKA);   // bez atrakcji nie ma filtra ani mapy (N282)
if (JEST_O) { const A = mapaZ(OKA, '/okazje/'), O = lista(OKA, 'ok-woj'); S16.forEach(s => ok(A[s].n === ((O[SW.wojNazwa(s)] || {}).n || 0) && A[s].href === '/okazje/#woj=' + s, '/okazje/: liczba i link ' + s, [A[s], O[SW.wojNazwa(s)]])); } else ok(!/class="mp"/.test(OKA), '/okazje/ bez atrakcji: bez mapy');

(async () => {
  let chromium; try { ({ chromium } = require('playwright')); } catch (e) { console.log('test_mapa: brak modułu playwright – część w przeglądarce pominięta'); process.exit(bl.length ? 1 : 0); }
  // dane próbne: wydanie świąteczne, 3 województwa z ofertami, podlaskie puste
  const dz = new Intl.DateTimeFormat('sv-SE', { timeZone: 'Europe/Warsaw' }).format(new Date()), esc = t => String(t == null ? '' : t).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  const plus = n => { const d = new Date(dz + 'T12:00:00Z'); d.setUTCDate(d.getUTCDate() + n); return d.toISOString().slice(0, 10); };
  let nr = 0; const kt = (woj, miasto) => ({ id: 'proba-' + (++nr), woj, wojN: SW.wojNazwa(woj), miasto, t: 'Próba ' + nr, org: 'Org', url: 'https://przyklad.pl/' + nr, kat: 'muzeum', rodzaj: 'darmo', kw: 0, pod: 'wstęp wolny', dni: [0, 1].map(n => ({ d: plus(n), od: '10:00', do: '12:00' })), opis: 'Opis.', zrd: dz, stala: true, sek: 2, dla: 'wszyscy', dzieci: false });
  const D = { weekend: { sob: dz, nd: plus(9), swieta: true, nazwa: 'Na święta i Nowy Rok' }, wydanie: dz, stale: {}, ferie: { terminy: [], karty: [], zrodlo: null }, dzis: dz, wydania: [], karty: [...Array(14)].map(() => kt('opolskie', 'Opole')).concat(kt('mazowieckie', 'Warszawa'), kt('mazowieckie', 'Płock'), kt('lubuskie', 'Zielona Góra')) };
  const h = { esc, ikona: () => '', udostepnij: () => '', baza: '', okruszki: '', tyg: () => 0 }, P = SW.polskaDane(D, h);
  const css = fs.readFileSync(path.join(__dirname, 'proba.css'), 'utf8'), W = (t, d) => `<!doctype html><html lang="pl"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><style>${css}</style></head><body class="dz-abonamenty rkpage okpage wepage"><main class="col nad">${t}</main><script>${d}${SW.JS}</script></body></html>`;
  const PR = { '/p/weekend/': W(SW.stronaWybor(D, Object.assign({}, h, { pl: P })), `window.ILE_WEEKEND={};window.ILE_KARTY=${SW.wSkrypt(Object.assign({ u: '/x.json' }, P.skrot))};`), '/p/weekend/opolskie/': W(SW.stronaWoj('opolskie', D, h), 'window.ILE_WEEKEND={};'), '/p/weekend/podlaskie/': W(SW.stronaWoj('podlaskie', D, h), 'window.ILE_WEEKEND={};') };
  stronaOk(PR['/p/weekend/'], 'próba świąt', '/weekend/', ''); stronaOk(PR['/p/weekend/podlaskie/'], 'próba świąt, puste podlaskie', '/weekend/', 'podlaskie');
  { const A = mapaZ(PR['/p/weekend/'], 'próba świąt'); ok(A.opolskie.lab === 'opolskie, 14 ofert' && A.mazowieckie.lab === 'mazowieckie, 2 oferty' && A.lubuskie.lab === 'lubuskie, 1 oferta' && A.podlaskie.lab === 'podlaskie, oferty wkrótce', 'próba świąt: odmiana i puste województwo', [A.opolskie.lab, A.podlaskie.lab]); }

  const MIME = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.svg': 'image/svg+xml', '.png': 'image/png', '.woff2': 'font/woff2' };
  const srv = http.createServer((q, r) => { const u = decodeURIComponent(q.url.split('?')[0]); if (PR[u]) { r.writeHead(200, { 'content-type': MIME['.html'] }); return r.end(PR[u]); } let f = path.join(__dirname, u); if (!f.startsWith(__dirname)) return r.writeHead(403).end(); if (fs.existsSync(f) && fs.statSync(f).isDirectory()) f = path.join(f, 'index.html'); if (!fs.existsSync(f)) return r.writeHead(404).end(); r.writeHead(200, { 'content-type': MIME[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(r); });
  await new Promise(r => srv.listen(0, '127.0.0.1', r)); const B = `http://127.0.0.1:${srv.address().port}`, b = await chromium.launch();
  const kon = async (w, wys, o) => { const c = await b.newContext(Object.assign({ viewport: { width: w, height: wys }, isMobile: w < 500, hasTouch: w < 500, reducedMotion: 'reduce' }, o || {})); await c.route('**/*', r => r.request().url().startsWith(B) ? r.continue() : r.abort()); return c; };
  const rozwin = p => p.evaluate(() => { const d = document.getElementById('ol-mp'); if (d) d.open = true; });   // N413: w nowym układzie mapa na telefonie jest pod „Wybierz na mapie”
  const otworz = async (c, u) => { const p = await c.newPage(); p.on('pageerror', e => ok(false, u + ': błąd JS ' + e.message)); await p.goto(B + u); p.nowa = await p.evaluate(() => { const d = document.getElementById('ol-mp'), s = document.getElementById('we-woj'); return d ? { woj: s && s.getBoundingClientRect().bottom, mapa: d.getBoundingClientRect().top + 48 } : null; }).catch(() => null); await rozwin(p).catch(() => {}); return p; };
  const mala = p => p.evaluate(() => { const d = document.querySelector('details.mp-z'); if (d) d.open = true; });
  // czcionka systemowa: telefony (San Francisco, Roboto) i komputery mają „zachodniopomorskie” ≤ 10,5 × wysokość pisma; Linux w Actions zastępuje ją dużo szerszym DejaVu Sans (11,6) –
  // tam nie oceniamy nakładania napisów i pierwszego ekranu (reszta sprawdzeń bez zmian). Lokalnie sprawdzone: Inter, Roboto, Liberation Sans (= Arial).
  const szer = await (async () => { const c = await kon(375, 667), p = await otworz(c, '/w-tygodniu/'), x = await p.evaluate(() => { const k = document.createElement('canvas').getContext('2d'); k.font = '600 100px ' + getComputedStyle(document.body).getPropertyValue('--sans'); return k.measureText('zachodniopomorskie').width; }); await c.close(); return x > 1080; })();
  if (szer) console.log('uwaga: bardzo szeroka czcionka systemu – bez oceny nakładania napisów i pierwszego ekranu');
  for (const w of [375, 320]) { const c = await kon(w, 667);
    for (const u of [...(NOWA ? [] : ['/weekend/', '/w-tygodniu/', '/w-tygodniu/podlaskie/']), ...(OKOL ? [] : [PROBA, PROBA + 'warminsko-mazurskie/']), ...(JEST_O ? ['/okazje/'] : []), '/p/weekend/', '/p/weekend/podlaskie/']) { const p = await otworz(c, u), N = `${u} ${w} px: `;
      const m0 = await p.evaluate(() => ({ sw: document.documentElement.scrollWidth, dol: document.querySelector('.mp-s').getBoundingClientRect().bottom, m: (e => e && e.getBoundingClientRect().height)(document.querySelector('.mp-z summary')) }));
      ok(m0.sw <= w, N + 'bez przewijania w bok', m0.sw); if (m0.m) ok(m0.m >= 44, N + 'przycisk „Zmień województwo” ≥ 44 px', m0.m);
      if (w === 375 && !szer && /^\/(weekend|w-tygodniu|okazje)\/$/.test(u)) ok(p.nowa ? p.nowa.woj <= 667 && p.nowa.mapa <= 667 : m0.dol <= 720, N + 'wybór województwa na pierwszym ekranie 667 px', p.nowa || m0.dol);
      await mala(p); const z = await p.evaluate(() => { const S = document.querySelector('.mp-s'); S.scrollIntoView({ block: 'center' }); const r = S.getBoundingClientRect(), k = r.width / S.viewBox.baseVal.width, zle = [];
        const T = [...S.querySelectorAll('.mp-t text')], A = [...S.querySelectorAll('a')];
        A.forEach((a, i) => { const x = r.left + T[i].getAttribute('x') * k, bb = T[i].getBoundingClientRect(), y = (bb.top + bb.bottom) / 2, q = a.getBoundingClientRect(); if (q.width < 43.5 || q.height < 43.5) zle.push(a.dataset.w + ' ' + Math.round(q.width) + '×' + Math.round(q.height));
          let c = 0, n = 0; for (let dx = -21; dx <= 21; dx += 7) for (let dy = -21; dy <= 21; dy += 7) if (dx * dx + dy * dy <= 441) { n++; const e = document.elementFromPoint(x + dx, y + dy); if (e && e.closest('a') === a) c++; } if (c < n * .8) zle.push(a.dataset.w + ' trafienia ' + c + '/' + n);
          if (bb.left < 0 || bb.right > innerWidth) zle.push(a.dataset.w + ' napis poza ekranem'); });
        const px = T.map(t => parseFloat(getComputedStyle(t).fontSize) * k), nach = []; T.forEach((t, i) => T.slice(i + 1).forEach(t2 => { const a = t.getBoundingClientRect(), c = t2.getBoundingClientRect(); if (Math.min(a.right, c.right) - Math.max(a.left, c.left) > 3 && Math.min(a.bottom, c.bottom) - Math.max(a.top, c.top) > 3) nach.push(t.textContent + '/' + t2.textContent); }));
        const P = document.querySelector('.mp-pl').getBoundingClientRect(); return { zle, px: Math.min(...px), nach, pl: P.height }; });
      ok(!z.zle.length, N + 'palec trafia w każde województwo (44 px)', z.zle); ok(z.px >= 11, N + 'napisy na mapie ≥ 11 px', z.px); if (!szer) ok(!z.nach.length, N + 'napisy nie nachodzą na siebie', z.nach); ok(z.pl >= 44, N + '„Cała Polska” ≥ 44 px', z.pl); await p.close(); }
    await c.close(); }
  if (!NOWA) { // klik: znacznik ?z=, filtry z adresu, zapis dopiero po wyborze; lista działa tak samo
    const c = await kon(375, 667), p = await otworz(c, ADR + '?z=obraz#rodzaj=darmo'), LS = () => p.evaluate(() => localStorage.getItem('ile_weekend_woj_v1'));
    ok(await LS() === null, 'przed wyborem nic nie zapisujemy'); await p.click('.mp a[data-w=opolskie]'); await p.waitForURL('**' + ADR + 'opolskie/?z=obraz#rodzaj=darmo'); ok(await LS() === 'opolskie', 'klik w mapę zapamiętuje wybór');
    await p.click('.mp-z summary'); await p.click('.mp-pl'); await p.waitForURL('**' + ADR + '?z=obraz#rodzaj=darmo'); ok(await LS() === 'polska', '„Cała Polska” zapamiętana');
    await p.selectOption('#we-woj', 'lubuskie'); await p.waitForURL('**' + ADR + 'lubuskie/?z=obraz#rodzaj=darmo'); await p.click('.mp-z summary'); await p.selectOption('#we-woj', 'slaskie'); await p.waitForURL('**' + ADR + 'slaskie/**'); ok(true, 'lista działa'); await c.close(); }
  if (!NOWA) { // klawiatura i brak JS
    const c = await kon(1280, 900), p = await otworz(c, ADR); await p.evaluate(() => { const F = [...document.querySelectorAll('a[href],button,select,input,summary')].filter(e => e.getClientRects().length && e.tabIndex >= 0), i = F.findIndex(e => e.matches('.mp a[data-w]')); F[i - 1].focus(); }); await p.keyboard.press('Tab'); const f = await p.evaluate(() => ({ w: document.activeElement.dataset.w, ob: document.querySelector('.mp-ob').getAttribute('href'), tu: document.querySelector('.mp-ob').classList.contains('mp-tu'), x: document.querySelector('.mp-s').getBoundingClientRect().right < document.querySelector('#we-woj').getBoundingClientRect().left }));
    ok(f.w === 'dolnoslaskie' && f.ob === '#mp-dolnoslaskie' && f.tu, 'klawiatura: Tab zaznacza województwo grubym obrysem', f); ok(f.x, 'komputer: mapa obok listy'); await p.keyboard.press('Enter'); await p.waitForURL('**' + ADR + 'dolnoslaskie/'); await c.close();
    const c2 = await kon(375, 667, { javaScriptEnabled: false }), p2 = await otworz(c2, ADR); if (await p2.locator('#ol-mp:not([open]) summary').count()) await p2.click('#ol-mp summary'); await p2.click('.mp a[data-w=podlaskie]'); await p2.waitForURL('**' + ADR + 'podlaskie/'); await p2.click('.mp-z summary'); await p2.click('.mp a[data-w=slaskie]'); await p2.waitForURL('**' + ADR + 'slaskie/'); ok(true, 'działa bez JS'); await c2.close(); }
  if (JEST_O) { const c = await kon(375, 667), p = await otworz(c, '/okazje/');
    const st = () => p.evaluate(() => ({ sel: document.getElementById('ok-woj').value, mapa: [...document.querySelectorAll('.mp a[aria-current]')].map(a => a.dataset.n || '').join(), mini: document.querySelector('.mp-ma').getAttribute('href') || '', nap: document.getElementById('ok-mp-n').textContent, otw: document.getElementById('ok-mp').open, ls: localStorage.getItem('ile_okazje_woj_v1'),
      og: [...document.querySelectorAll('.ok:not([data-kat=atrakcje])')].filter(a => !a.hidden && !a.getClientRects().length).length, obce: [...document.querySelectorAll('.ok[data-kat=atrakcje]')].filter(a => a.getClientRects().length).map(a => a.dataset.woj) }));
    let s = await st(); ok(s.otw && s.mapa === '' && s.ls === null, 'okazje na wejściu: mapa otwarta, Cała Polska, bez zapisu', s);
    for (const w of ['slaskie', 'opolskie']) { if (!(await st()).otw) await p.click('#ok-mp summary'); await p.click(`.mp a[data-w=${w}]`); s = await st(); const n = SW.wojNazwa(w); ok(s.sel === n && s.mapa === n && s.nap === n && s.mini === '#mp-' + w && !s.otw && s.ls === n && !s.og && s.obce.every(x => x === n), 'okazje: klik ' + w + ' filtruje atrakcje, lista = mapa, mapa zwinięta', s); }
    await p.reload(); s = await st(); ok(s.sel === 'opolskie' && s.mapa === 'opolskie' && !s.otw, 'okazje: zapamiętany wybór → mapa zwinięta i zgodna', s);
    await p.selectOption('#ok-woj', ''); s = await st(); ok(s.mapa === '' && s.nap === 'Cała Polska' && s.ls === null, 'okazje: lista zmienia mapę', s);
    await p.goto('about:blank'); await p.goto(B + '/okazje/#woj=podlaskie'); s = await st(); ok(s.sel === 'podlaskie' && s.mapa === 'podlaskie' && s.ls === null, 'okazje: link #woj=podlaskie bez zapisu', s);
    await c.close(); }
  await b.close(); srv.close();
  console.log(`test_mapa: ${ile} sprawdzeń, błędów ${bl.length}`); process.exit(bl.length ? 1 : 0);
})();
