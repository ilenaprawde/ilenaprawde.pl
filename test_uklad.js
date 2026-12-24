#!/usr/bin/env node
// Ile Naprawdę – N397: nowy układ kalkulatora (uklad_dane.js, uklad.js, uklad.css). Uruchom po `CI=true node zbuduj.js`:  node test_uklad.js [id …] [--tabela]
// Dla każdego id z PROBA (/proba/<id>/) i NOWY_UKLAD (/kalkulatory/<id>/):
//   1) wyniki = żywa strona (te same pola, kwota, zdanie, wiersze rachunku, wyniki opcji) dla wartości domyślnych i kilkunastu innych wpisów,
//      także z adresu (?m=…, ?z=film), z przecinkiem, kropką, zerem, pustym polem i dużą kwotą;
//      gdy nowy układ jest już żywy (N401), wzorcem jest /osadz/<id>/ – ten sam app.js i te same pola w dawnym układzie;
//   2) telefon 375 × 667: kwota wyniku i góra pierwszego pola bez przewijania (pole ≤ 600 px); pola ≥ 44 px, tekst w polach ≥ 16 px;
//      nic nie wystaje poza ekran: 375, 360, 320 px i czcionka 130%; HTML z budowy = układ po JS (strona nie skacze);
//   3) dostępność: etykieta każdego pola, jeden aria-live z wynikiem, ikony ukryte dla czytników, najtańsza opcja podpisana słowem, zaznaczanie starej liczby;
//   4) próba: noindex, poza sitemap, bez linków ze strony, bez licznika i JSON-LD; PO_PROBIE = przekierowanie na żywy kalkulator (noindex); żywe strony spoza NOWY_UKLAD bez uklad.js; notatka o lekach przy polach.
'use strict';
const fs = require('fs'), path = require('path'), http = require('http');
global.window = global.window || {}; require('./dane.js'); const I = window.ILE;
const { NOWY_UKLAD, PROBA, PO_PROBIE, KROK2, UKLAD } = require('./uklad_dane.js');
const TYLKO = process.argv.slice(2).filter(x => !x.startsWith('--')), KOR = __dirname, TAB = process.argv.includes('--tabela'); let bl = 0, ile = 0;
const ok = (w, co, det) => { ile++; if (!w) { bl++; console.log(`BŁĄD: ${co}${det === undefined ? '' : ' – ' + JSON.stringify(det).slice(0, 400)}`); } };
const czyt = p => fs.existsSync(path.join(KOR, p)) ? fs.readFileSync(path.join(KOR, p), 'utf8') : '';
const STRONY = [...PROBA.map(id => [id, `/proba/${id}/`]), ...NOWY_UKLAD.map(id => [id, `/kalkulatory/${id}/`])].filter(([id]) => !TYLKO.length || TYLKO.includes(id));

// ---------- 4. pliki ----------
const mapa = czyt('sitemap.xml'), nota = require('./strony_info.js').NOTA_LEKI, leki = require('./strony_info.js').KALK_LEKI;
for (const id of PROBA) {
  const h = czyt(`proba/${id}/index.html`);
  ok(h, `/proba/${id}/ – brak strony`); if (!h) continue;
  ok((h.match(/<meta name="robots"[^>]*>/g) || []).join() === '<meta name="robots" content="noindex, nofollow">', `/proba/${id}/ – noindex`);
  ok(h.includes(`<link rel="canonical" href="https://ilenaprawde.pl/kalkulatory/${id}/">`), `/proba/${id}/ – canonical na żywy kalkulator`);
  ok(!/application\/ld\+json|licznik\.js|cloudflareinsights/.test(h), `/proba/${id}/ – bez JSON-LD, licznika i statystyk`);
  ok(/Próba nowego układu/.test(h), `/proba/${id}/ – napis „Próba nowego układu”`);
}
for (const id of PO_PROBIE) {
  const h = czyt(`proba/${id}/index.html`), do_ = `/kalkulatory/${id}/`; ok(!PROBA.includes(id), `${id} – naraz w PROBA i PO_PROBIE`);
  ok(h.includes(`http-equiv="refresh" content="0;url=${do_}"`) && h.includes(`location.replace("${do_}"+location.search+location.hash)`) && /<meta name="robots" content="noindex">/.test(h) && h.length < 1000, `/proba/${id}/ – przekierowanie na żywy kalkulator (noindex)`);
}
for (const id of NOWY_UKLAD) {
  const h = czyt(`kalkulatory/${id}/index.html`);
  ok(!/Próba nowego układu|<title>Próba|noindex/.test(h) && /application\/ld\+json/.test(h) && /licznik\.js/.test(h) && /cloudflareinsights/.test(h) && h.includes(`<link rel="canonical" href="https://ilenaprawde.pl/kalkulatory/${id}/">`) && mapa.includes(`<loc>https://ilenaprawde.pl/kalkulatory/${id}/</loc>`), `/kalkulatory/${id}/ – pełna żywa strona (bez napisu próby, z JSON-LD, licznikiem, canonical, w sitemap)`);
  ok(!/uklad\.(js|css)/.test(czyt(`osadz/${id}/index.html`)), `/osadz/${id}/ – ma zostać w dawnym układzie (wzorzec dla testu wyników)`);
}
ok(!/\/proba\//.test(mapa), 'sitemap.xml – adres próby'); ok(!/\/proba\//.test(czyt('llms.txt') + czyt('szukaj_indeks.js')), 'llms.txt / wyszukiwarka – adres próby');
const chodz = d => fs.readdirSync(path.join(KOR, d), { withFileTypes: true }).flatMap(e => e.isDirectory() ? (/^(node_modules|\.git|proba|strony_zrodlo|img|fonts|thumbs|dane)$/.test(e.name) ? [] : chodz(path.join(d, e.name))) : e.name.endsWith('.html') ? [path.join(d, e.name)] : []);
chodz('.').forEach(f => { const h = czyt(f); if (/href="[^"]*\/proba\/[a-z]/.test(h)) ok(false, `link do próby na stronie ${f}`); const m = /^kalkulatory\/([^/]+)\/index\.html$/.exec(f); if (m && !NOWY_UKLAD.includes(m[1])) ok(!/uklad\.(js|css)/.test(h), `${f} – żywa strona z nowym układem, a nie ma jej w NOWY_UKLAD`); });
[...STRONY, ...KROK2.filter(id => !NOWY_UKLAD.includes(id)).map(id => [id, ''])].forEach(([id, a]) => {   // dane układu zgodne z dane.js (N401: także przygotowany krok 2 – bez strony)
  const c = I.KALK.find(k => k.id === id), U = UKLAD[id]; if (!c) return ok(false, `${id} – nie ma takiego kalkulatora`); const ids = c.in.map(x => x.id); ok(U, `${id} – brak UKLAD`); if (!U) return;
  [...Object.keys(U.ik || {}), ...Object.keys(U.n || {}), ...Object.keys(U.u || {}), ...(U.op || []).map(o => o.p)].forEach(p => ok(ids.includes(p), `${id} – nieznane pole ${p}`));
  const IK = JSON.parse(czyt('ikony_strona.json')).ikony; [...Object.values(U.ik || {}), ...(U.op || []).map(o => o.ik)].forEach(n => ok(IK[n], `${id} – brak ikony ${n}`));
  c.in.forEach(x => ok((U.ik || {})[x.id] || (U.op || []).some(o => o.p === x.id), `${id} – pole ${x.id} bez ikony`));
  if (a && leki.has(id)) { const h = czyt(a.slice(1) + 'index.html'); ok(h.split(nota).length === 2 && h.indexOf(nota) > h.indexOf('id="cf"') && h.indexOf(nota) < h.indexOf('id="przyk"'), `${a} – notatka o lekach raz, zaraz pod polami`); }
});

// ---------- przeglądarka ----------
const MIME = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.json': 'application/json; charset=utf-8', '.svg': 'image/svg+xml', '.png': 'image/png', '.webp': 'image/webp', '.woff2': 'font/woff2' };
const serwer = http.createServer((q, r) => { let f = path.join(KOR, decodeURIComponent(q.url.split('?')[0])); if (fs.existsSync(f) && fs.statSync(f).isDirectory()) f = path.join(f, 'index.html'); if (!f.startsWith(KOR) || !fs.existsSync(f)) { r.writeHead(404); return r.end(); } r.writeHead(200, { 'Content-Type': MIME[path.extname(f)] || 'application/octet-stream' }); r.end(fs.readFileSync(f)); });
const stan = p => p.evaluate(() => {
  const t = q => { const e = document.querySelector(q); return e ? e.textContent.replace(/\s+/g, ' ').trim() : null; }, zle = !document.getElementById('cerr').hidden;
  return { zle, zd: zle ? null : [t('#za'), document.getElementById('kw').hidden ? '' : t('#kw'), t('#zb'), t('#zp')], sv: t('#sv'), cl: t('#cl'), pola: [...document.querySelectorAll('#cf input[id^=f_]')].map(e => [e.id, e.type === 'checkbox' ? e.checked : e.value]).sort(),
    paski: [...document.querySelectorAll('#wyk .pasek')].map(e => [e.querySelector('.op > span').firstChild.textContent, e.querySelector('b').textContent.replace(/ rocznie$/, ''), !!e.querySelector('.znak') && e.classList.contains('min')]),
    op: [...document.querySelectorAll('.uk-op')].map(e => [e.querySelector('.uk-l').firstChild.textContent, e.querySelector('.uk-r b').textContent, e.classList.contains('min') && /najtaniej/.test(e.querySelector('.uk-r').textContent)]) };
});
const wpisz = (p, id, w) => p.evaluate(([id, w]) => { const e = document.getElementById('f_' + id); if (e.type === 'checkbox') { if (e.checked !== (w === '1')) e.click(); return; } if (e.type === 'hidden') { e.parentNode.querySelector(`button[data-v="${w}"]`).click(); return; } e.value = w; e.dispatchEvent(new Event('input', { bubbles: true })); }, [id, w]);

serwer.listen(0, '127.0.0.1', async () => {
  const { chromium } = require('playwright'), b = await chromium.launch(), O = 'http://127.0.0.1:' + serwer.address().port;
  const nowy = async (w, h, tel = true) => { const cx = await b.newContext({ viewport: { width: w, height: h }, isMobile: tel, hasTouch: tel, reducedMotion: 'reduce' }); await cx.route(u => u.host !== O.slice(7), r => r.abort()); return cx; };
  const otworz = async (cx, a) => { const p = await cx.newPage(); p.on('pageerror', e => ok(false, a + ' – błąd skryptu', e.message)); await p.goto(O + a); if (process.env.CZCIONKA) { await p.addStyleTag({ content: `*{font-family:"${process.env.CZCIONKA}"!important}` }); await p.evaluate(() => dispatchEvent(new Event('resize'))); } await p.waitForTimeout(250); return p; };
  // Actions nie ma czcionek telefonów (Roboto, San Francisco) i podstawia dużo szerszą DejaVu – wtedy układ sam przechodzi na „pole pod nazwą”; zostają kontrole nakładania i wystawania
  const szeroka = p => p.evaluate(() => { const c = document.createElement('canvas').getContext('2d'); c.font = '700 16px ' + getComputedStyle(document.body).fontFamily; return c.measureText('Ekogroszek 0,9741').width > 150; });
  const cx = await nowy(375, 667), T = [];
  const jedna = async ([id, a]) => {
    const c = I.KALK.find(k => k.id === id), U = UKLAD[id], ZYWY = NOWY_UKLAD.includes(id), zywa = ZYWY ? `/osadz/${id}/` : `/kalkulatory/${id}/`;
    // 1. te same wyniki co na żywej stronie w dawnym układzie; układ już żywy → wzorzec /osadz/<id>/
    {
      const L = c.in.filter(x => !x.opt && !x.chk && !x.txt), Z = [];
      c.in.forEach(x => { if (x.opt) x.opt.forEach(o => Z.push({ [x.id]: String(o[1]) })); else if (x.chk) Z.push({ [x.id]: '1' }); else ['0', '', '12,5', '12.5', '1 234', '99999', 'abc'].forEach(w => Z.push({ [x.id]: w })); });
      Z.push(Object.fromEntries(L.map((x, i) => [x.id, String(3 + i * 2)])), Object.fromEntries(L.map(x => [x.id, '0'])));
      const A = await otworz(cx, zywa), B = await otworz(cx, a);
      const por = async op => { const [x, y] = [await stan(A), await stan(B)]; const n = s => ({ zle: s.zle, zd: s.zd, sv: s.sv, cl: s.cl, pola: s.pola }); ok(JSON.stringify(n(x)) === JSON.stringify(n(y)), `${id} – inny wynik niż na żywej stronie: ${op}`, [n(x), n(y)]);
        if (U.op && !y.zle) { const P = x.paski, Q = y.op.filter(q => q[1] !== 'brak ceny'); if (P.length) ok(JSON.stringify(P) === JSON.stringify(P.map(z => Q.find(q => q[0] === z[0]) || null)) && P.length === Q.length, `${id} – wyniki opcji inne niż na wykresie żywej strony: ${op}`, [P, Q]); }
        if (y.zle) ok(y.op.every(q => q[1] === '–') && await B.evaluate(() => document.body.classList.contains('uk-zle')), `${id} – złe pole, a wyniki wyglądają na aktualne: ${op}`); };
      await por('domyślne');
      for (const z of Z) { for (const [k, w] of Object.entries(z)) for (const p of [A, B]) await wpisz(p, k, w); await por(JSON.stringify(z)); for (const k of Object.keys(z)) for (const p of [A, B]) { const x = c.in.find(y => y.id === k); await wpisz(p, k, String(x.v)); } }
      // „Wstaw” z „Innych przykładów”: te same liczby, nowa nazwa w etykiecie, powrót do pierwszego przykładu; „Udostępnij” robi obrazek
      if (ZYWY && await B.locator('.inne button.w:visible').count() > 1) {   // /osadz/ nie ma „Innych przykładów”
        await B.locator('.inne button.w:visible').nth(1).click(); await B.waitForTimeout(80); ok(await B.evaluate(() => [...document.querySelectorAll('#cf .uk-l')].every(l => l.textContent.trim()) && !document.body.classList.contains('uk-zle')), `${id} – „Wstaw”: pusta nazwa pola albo błąd`);
        await B.click('#rst'); await B.waitForTimeout(80); await por('powrót do pierwszego przykładu'); }
      if (!ZYWY && await A.locator('.inne button.w:visible').count() > 1) { for (const p of [A, B]) { await p.locator('.inne button.w:visible').nth(1).click(); await p.waitForTimeout(80); } await por('„Wstaw” drugi przykład');
        const e = p => p.evaluate(() => [...document.querySelectorAll('#cf .f')].map(d => d.querySelector('label span').textContent)); ok(JSON.stringify((await e(A)).sort()) === JSON.stringify((await e(B)).sort()), `${id} – nazwy pól po „Wstaw” inne niż na żywej stronie`);
        ok(await B.evaluate(() => [...document.querySelectorAll('#cf .uk-l')].every(l => l.textContent.trim())), `${id} – pusta nazwa pola po „Wstaw”`); for (const p of [A, B]) { await p.click('#rst'); await p.waitForTimeout(80); } await por('powrót do pierwszego przykładu'); }
      { const [dl] = await Promise.all([B.waitForEvent('download', { timeout: 8000 }).catch(() => null), B.click('#share')]); ok(dl && /\.png$/.test(dl.suggestedFilename()), `${id} – „Udostępnij” nie zrobił obrazka`, dl && dl.suggestedFilename()); }
      await A.close(); await B.close();
      const q = '?z=film&' + new URLSearchParams(Object.fromEntries(L.slice(0, 2).map((x, i) => [x.id, String(7 + i)]))) ;
      for (const s of ['?z=film', ...(L.length ? [q, '?' + L[0].id + '=abc'] : [])]) { const A2 = await otworz(cx, zywa + s), B2 = await otworz(cx, a + s), [x, y] = [await stan(A2), await stan(B2)]; if (ZYWY && x.zle) x.cl = y.cl;   // /osadz/ nie ma paragonu z budowy
        ok(JSON.stringify([x.zle, x.zd, x.cl, x.pola]) === JSON.stringify([y.zle, y.zd, y.cl, y.pola]), `${id} – inny wynik z adresu ${s}`, [x, y]); ok(await B2.evaluate(() => document.querySelectorAll('#cf .uk-w').length > 0), `${id} – pola bez układu przy ${s}`); await A2.close(); await B2.close(); }
    }
    // 2. pierwszy ekran i rozmiary
    const p = await otworz(cx, a), SZER = await szeroka(p);
    const m = await p.evaluate(() => { const y = e => e.getBoundingClientRect(), W = [...document.querySelectorAll('#cf .fw')].filter(e => e.offsetParent && e.querySelector('input')); if (!W.length) W.push(document.querySelector('#cf .chip'));   // same przyciski (N401)
      return { h1: Math.round(y(document.getElementById('h1')).top), kw: Math.round(y(document.getElementById('kw')).bottom), pole: Math.round(y(W[0]).top), poleDol: Math.round(y(W[0]).bottom), male: W.filter(e => y(e).height < 44 && e.offsetHeight).length, fs: Math.min(...W.map(e => parseFloat(getComputedStyle(e.querySelector('input') || e).fontSize))), strona: document.documentElement.scrollHeight }; });
    ok(m.pole <= 600 && m.poleDol <= 667 && m.kw <= 640, `${a} – pierwsze pole i kwota na pierwszym ekranie (375 × 667)`, m); ok(!m.male && m.fs >= 16, `${a} – pola ≥ 44 px, tekst ≥ 16 px`, m); T.push([id, m.kw, m.pole]);
    // HTML z budowy = wysokość po JS (bez skoku)
    { const cz = await b.newContext({ viewport: { width: 375, height: 667 }, isMobile: true, javaScriptEnabled: false }), s = await cz.newPage(); await s.route(u => u.host !== O.slice(7), r => r.abort()); await s.goto(O + a);
      const h0 = await s.locator('#cf').boundingBox(), h1 = await p.locator('#cf').boundingBox(); ok(SZER || Math.abs(h0.height - h1.height) <= 6, `${a} – pola w HTML z budowy innej wysokości niż po JS`, [h0.height, h1.height]); await cz.close(); }
    // 3. dostępność i zachowanie pól
    const d = await p.evaluate(() => ({ bezEt: [...document.querySelectorAll('#cf input:not([type=hidden])')].filter(e => !(e.labels && e.labels[0] && e.labels[0].innerText.trim() || e.closest('details:not([open])'))).map(e => e.id), live: [...document.querySelectorAll('.uk-g [aria-live], .uk-g [role=status]')].map(e => e.id), ik: [...document.querySelectorAll('.uk-i svg')].filter(e => e.getAttribute('aria-hidden') !== 'true').length, klaw: [...document.querySelectorAll('#cf .fw input:not([type=checkbox])')].filter(e => e.inputMode !== 'decimal').length }));
    ok(!d.bezEt.length, `${a} – pole bez etykiety`, d.bezEt); ok(d.live.join() === 'uk-live', `${a} – jeden aria-live z wynikiem`, d.live); ok(!d.ik && !d.klaw, `${a} – ikony ukryte, klawiatura liczbowa`, d);
    const pierwsze = c.in.find(x => !x.opt && !x.chk && !(c.zaaw || []).includes(x.id)); if (pierwsze) { await p.tap('#f_' + pierwsze.id); await p.waitForTimeout(80);
    ok(await p.evaluate(id => { const e = document.getElementById(id); return document.activeElement === e && e.selectionStart === 0 && e.selectionEnd === e.value.length; }, 'f_' + pierwsze.id), `${a} – dotknięcie zaznacza całą liczbę`);
    // liczba o 1 większa od domyślnej: 77 osób przy stole albo 77 kaw dziennie to celowo „sprawdź dane” (N402) – a tu sprawdzamy zwykły wynik
    const nowa = String(Math.floor(I.num(pierwsze.v)) + 1); await p.keyboard.type(nowa); ok(await p.inputValue('#f_' + pierwsze.id) === nowa, `${a} – wpisanie zastępuje starą liczbę`); await p.waitForTimeout(900);
    const lv = await p.evaluate(() => [document.getElementById('uk-live').textContent, document.getElementById('kw').textContent]); ok(lv[0].includes(lv[1]), `${a} – czytnik słyszy nowy wynik`, lv); }
    // pasek z wynikiem: tylko gdy wynik jest poza ekranem, niski, pod menu, nie zasłania pola z kursorem
    ok(await p.evaluate(() => !document.getElementById('lepki').classList.contains('wid')), `${a} – pasek ukryty, gdy widać wynik`);
    await p.evaluate(() => scrollTo(0, document.getElementById('wynik').getBoundingClientRect().bottom + scrollY + 5)); await p.waitForTimeout(400);
    const pk = await p.evaluate(() => { const l = document.getElementById('lepki'), r = l.getBoundingClientRect(), m = document.querySelector('.pmw').getBoundingClientRect(); return { wid: l.classList.contains('wid'), h: Math.round(r.height), od: Math.round(r.top - m.bottom), t: l.textContent.trim() }; }); ok(pk.wid && pk.h <= 44 && Math.abs(pk.od) <= 3 && /\d/.test(pk.t), `${a} – pasek z wynikiem pod menu, niski`, pk);
    // duże kwoty i wąskie ekrany
    const waskie = async (q, w, op) => { const z = await q.evaluate(() => { const W = document.documentElement.clientWidth, R = [...document.querySelectorAll('.hero *')].filter(e => e.offsetParent && !e.closest('.sr, svg, .okr') && (getComputedStyle(e).position !== 'absolute' || e.matches('.mprog span'))).filter(e => { const r = e.getBoundingClientRect(); return r.width && (r.right > W + 1 || r.left < -1); }).map(e => e.className || e.id || e.tagName);
        document.querySelectorAll('#zaaw').forEach(z => { z.open = true; }); dispatchEvent(new Event('resize'));   // N404: także pola w „Więcej”
        const nach = [...document.querySelectorAll('.uk-w')].filter(e => e.offsetParent).filter(e => { const tx = x => { if (!x.matches('.ma-i > label')) return [x.getBoundingClientRect()]; const w = document.createTreeWalker(x, 4), R = []; while (w.nextNode()) { const g = document.createRange(); g.selectNodeContents(w.currentNode); if (!w.currentNode.parentNode.closest('.sr')) R.push(...g.getClientRects()); } return R.filter(r => r.width > 1 && r.height > 1); }, IK = x => x.matches('.pi') ? x.firstChild : x;   // N404: „i” w porównaniu leży obok pierwszej linijki nazwy – liczy się tekst i kółko, nie puste pole dotyku
          const L = [...e.children].filter(x => x.offsetParent && !x.matches('.fh, input') && getComputedStyle(x).visibility !== 'hidden').map(IK), K = L.flatMap(x => x.matches('.ma-i > label') ? [] : tx(x)), N = L.filter(x => x.matches('.ma-i > label')).flatMap(tx); if (N.some(r => K.some(s => r.left < s.right - 1 && s.left < r.right - 1 && r.top < s.bottom - 1 && s.top < r.bottom - 1)) && !e.matches('.uk-op') || N.some(r => { const k = e.querySelector('.pi span').getBoundingClientRect(); return k.width && r.left < k.right - 1 && k.left < r.right - 1 && r.top < k.bottom - 1 && k.top < r.bottom - 1; })) return true; return K.some((r, i) => K.some((s, j) => j > i && r.left < s.right - 1 && s.left < r.right - 1 && r.top < s.bottom - 1 && s.top < r.bottom - 1)); }).length
          + [...document.querySelectorAll('#wyk .pasek .op')].filter(e => { if (!e.offsetParent) return false; const g = document.createRange(), k = e.querySelector('b').getBoundingClientRect(); g.selectNodeContents(e.querySelector('span')); return [...g.getClientRects()].some(r => r.width && r.right > k.left + 1 && r.left < k.right - 1 && r.top < k.bottom - 1 && r.bottom > k.top + 1); }).length;   // N402: nazwa na wykresie wchodzi na kwotę
        const przyc = [...document.querySelectorAll('#cf .chip')].filter(e => { if (!e.offsetParent) return false; const g = document.createRange(); g.selectNodeContents(e); const t = g.getBoundingClientRect(), r = e.getBoundingClientRect(); return t.left < r.left - 1 || t.right > r.right + 1 || t.top < r.top - 1 || t.bottom > r.bottom + 1; }).map(e => e.textContent);   // N402: napis wychodzi z przycisku
        const ucieta = [...document.querySelectorAll('#cf .fw input:not([type=checkbox])')].filter(e => e.offsetParent && e.scrollWidth > e.clientWidth + 1).map(e => e.id); return { W, sw: document.documentElement.scrollWidth, R: R.slice(0, 6), nach, przyc, ucieta }; });
      ok(z.sw <= w && !z.R.length && !z.nach && !z.przyc.length && (!z.ucieta.length || (SZER && op === 'duże kwoty')), `${a} – ${op}: coś wystaje, nachodzi albo liczba ucięta`, z); };
    await waskie(p, 375, '375 px');
    for (const x of c.in) if (!x.opt && !x.chk) await wpisz(p, x.id, x.id === 'q' ? '' : /^(ke|kp|sc)$/.test(x.id) ? x.v : (UKLAD[id].op || []).some(o => o.p === x.id) ? (/,/.test(x.v) ? '12,345' : '12345') : /,/.test(x.v) && x.id !== 'h' ? '12345,67' : '12345'); await p.waitForTimeout(200); await waskie(p, 375, 'duże kwoty'); await p.close();
    { const c6 = await nowy(360, 640), p6 = await otworz(c6, a); await waskie(p6, 360, '360 px'); ok(SZER || await p6.evaluate(() => !document.querySelector('.uk-gr.uk-wask')), `${a} – 360 px: pole obok nazwy w jednym wierszu`); await c6.close(); }
    const c2 = await nowy(320, 568), p2 = await otworz(c2, a); await waskie(p2, 320, '320 px'); await c2.close();
    // powiększona czcionka 130% (Android: sam tekst; iPhone i przeglądarki: cała strona = węższy ekran 288 px)
    const p3 = await otworz(cx, a); await p3.evaluate(() => { const E = [...document.querySelectorAll('.hero, .hero *')], F = E.map(e => parseFloat(getComputedStyle(e).fontSize)); E.forEach((e, i) => { if (!e.closest('svg')) e.style.fontSize = F[i] * 1.3 + 'px'; }); dispatchEvent(new Event('resize')); }); await p3.waitForTimeout(100); await waskie(p3, 375, 'czcionka 130%'); if (process.env.ZRZUT) await p3.screenshot({ path: `${process.env.ZRZUT}_130_${id}.png`, fullPage: true }); await p3.close();
    const c4 = await nowy(288, 513), p4 = await otworz(c4, a); await waskie(p4, 288, 'powiększenie strony 130% (288 px)'); if (process.env.ZRZUT) await p4.screenshot({ path: `${process.env.ZRZUT}_288_${id}.png`, fullPage: true }); await c4.close();
    // komputer: pola i wynik obok siebie
    const c5 = await nowy(1280, 900, false), p5 = await otworz(c5, a); ok(await p5.evaluate(() => { const w = document.getElementById('wynik').getBoundingClientRect(), f = document.getElementById('cf').getBoundingClientRect(); return w.left >= f.right && Math.abs(w.top - f.top) < 60; }), `${a} – komputer: pola i wynik obok siebie`); await c5.close();
  };
  // N402: 48 kalkulatorów – po 3 naraz (każdy ma własne karty), żeby test zmieścił się w limicie workflow
  const kolejka = [...STRONY]; await Promise.all([1, 2, 3].map(async () => { while (kolejka.length) await jedna(kolejka.shift()); }));
  await b.close(); serwer.close();
  if (TAB) T.sort((x, y) => STRONY.findIndex(s => s[0] === x[0]) - STRONY.findIndex(s => s[0] === y[0])).forEach(t => console.log(t[0].padEnd(16), 'dół kwoty', t[1], '· pierwsze pole', t[2]));
  console.log(bl ? `test_uklad: ${bl} błędów (z ${ile} sprawdzeń)` : `test_uklad: OK – ${ile} sprawdzeń, ${STRONY.length} stron, 0 błędów`); process.exit(bl ? 1 : 0);
});
