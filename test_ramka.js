#!/usr/bin/env node
// Ile Naprawdę – N410 (decyzja właściciela 25.12.2026): ramka „Co robić w okolicy” (/osadz/okolica/<woj>/?miasto=…, strony_ramka.js). Uruchom po `node zbuduj.js`:
//   node test_ramka.js [--zrzuty katalog]     (kod 1 = błąd; wymaga Playwright; CZCIONKA="DejaVu Sans" = szeroka czcionka)
// 1) wybór kart w pamięci na dni próbne 27.12, 4.01, 7.01, 18.01 (ferie), 20.02 – prawdziwe dane + karty próbne tam, gdzie prawdziwych jeszcze nie ma;
// 2) 16 zbudowanych ramek: noindex, canonical, linki, zero zapytań na zewnątrz poza licznikiem; 3) prawdziwe wyświetlenie w <iframe> z INNEJ domeny kodem do wklejenia:
// 300/375/700 px, bez przewijania w poziomie i bez podwójnego przewijania, tekst ≥ 13 px, dotyk ≥ 44 px, brak zapisu w przeglądarce, minione dni znikają bez nowej budowy;
// 4) liczba „Zobacz wszystkie (N)” = liczba ofert na stronie województwa z tym miastem; 5) /dla-mediow/ – wybór miasta, podgląd, „Kopiuj kod”.
'use strict';
const fs = require('fs'), path = require('path'), http = require('http');
process.chdir(__dirname);
const SW = require('./strony_weekend.js'), SO = require('./strony_okolica.js'), R = require('./strony_ramka.js');
const O = 'https://ilenaprawde.pl', bl = []; let ile = 0; const ZR = process.argv.includes('--zrzuty') && process.argv[process.argv.indexOf('--zrzuty') + 1];
const ok = (w, o, x) => { ile++; if (!w) { bl.push(o); console.log('BŁĄD ' + o + (x === undefined ? '' : ' → ' + JSON.stringify(x).slice(0, 700))); } };
const plus = (d, n) => { const x = new Date(d + 'T12:00:00Z'); x.setUTCDate(x.getUTCDate() + n); return x.toISOString().slice(0, 10); }, W = SW.WOJ.map(w => w[1]);
const DZIS = new Intl.DateTimeFormat('sv-SE', { timeZone: 'Europe/Warsaw' }).format(new Date());
const daty = h => [...h.matchAll(/class="kd">[A-ZŚ][a-ząćęłńóśźż]+ (\d+)\.(\d\d)/g)].map(m => m[2] + '-' + m[1].padStart(2, '0')), kart = h => (h.match(/class="of"/g) || []).length;

// najwięcej różnych dni, które da się obsadzić różnymi ofertami (ta sama sieć = jedna oferta)
const ileDni = L => { const G = {}, M = {}; L.forEach(k => k.dni.forEach(y => (G[y.d] = G[y.d] || new Set()).add(k.siec ? 's' + k.siec : k.id)));
  const idz = (d, b) => [...G[d]].some(k => !b.has(k) && (b.add(k), !M[k] || idz(M[k], b)) && (M[k] = d)); return Object.keys(G).sort().filter(d => idz(d, new Set())).length; };

// ---------- 1. wybór ofert ----------
let nr = 0;
const kp = (woj, miasto, dni, o) => Object.assign({ id: 'proba-ramka-' + (++nr), woj, wojN: SW.wojNazwa(woj), miasto, t: 'Próba <b>' + nr + '</b>', org: 'Org ' + nr, url: 'https://przyklad.pl/' + nr, kat: ['muzeum', 'basen', 'kino'][nr % 3], rodzaj: ['darmo', 'taniej', 'niedroga'][nr % 3], kw: nr % 3 ? 15 : 0, ...(nr % 3 === 1 ? { zw: 30, proc: 50 } : {}), pod: nr % 3 ? 'za osobę' : 'wstęp wolny', dni: dni.map(d => ({ d, od: '10:00', do: '18:00' })), opis: 'Opis.', zrd: DZIS, stala: false, sek: 1, dla: 'wszyscy', dzieci: false, war: '', rez: '', co: null, cr: null }, o);
const pusto = d => ({ dzis: d, weekend: null, karty: [], ferie: { terminy: [], karty: [], zrodlo: null }, wydania: [], staleW: {}, wydanie: d }), F = JSON.parse(fs.readFileSync('dane/ferie.json', 'utf8')).terminy || [];
const probne = (d, zmF) => SO.dane(Object.assign(pusto(d), zmF), { karty: [].concat(...W.map(w => { const m = SW.miastaWoj(w).m[0]; return [0, 1, 2, 3, 4, 5, 6, 7].map(i => kp(w, m, [plus(d, i), plus(d, i + 1)])); })), wydanie: d });
for (const d of ['2026-12-27', '2027-01-04', '2027-01-07', '2027-01-18', '2027-02-20']) {
  const zF = { ferie: { terminy: F, zrodlo: null, karty: [].concat(...F.filter(t => t.od <= d && d <= t.do).map(t => [].concat(...t.woj.map(w => [0, 1, 2].map(i => kp(w, SW.miastaWoj(w).m[0], [plus(d, i)], { t: 'Ferie ' + w })))))) } };
  for (const [nazwa, D] of [['prawdziwe', R.wczytajDane(d)], ['próbne', probne(d, zF)]]) for (const w of W) {
    const P = R.daneR(w, D), x = R.ramka(P, '', d, '', 6), D0 = daty(x.html), L = D.karty.filter(k => k.woj === w);
    const o = `${d} ${w} (${nazwa})`, mmdd = y => (y < d.slice(5) && d >= '2026-07' && d < '2027' ? '2027-' : d.slice(0, 5)) + y;
    ok(x.html.length > 60 && !/undefined|NaN|null/.test(x.html) && (kart(x.html) > 0 || !L.length), o + ': nigdy pusta', x.html.slice(0, 200));
    ok(D0.every(y => mmdd(y) >= d) && D0.length <= 6, o + ': bez minionych dni', D0);
    ok(new Set(D0).size >= Math.min(D0.length, ileDni(L)) - (nazwa === 'prawdziwe' ? 1 : 0), o + ': różne dni', [D0, ileDni(L)]);   // tyle dni, ile da się pokazać różnymi ofertami (jedna oferta na 14 dni = 1 dzień); −1: jedyna oferta danego dnia bywa już pokazana w innym dniu
    ok(kart(x.html) === Math.min(6, SW.ileOfert(L)) || !L.length, o + ': 6 kart albo tyle, ile jest', kart(x.html));
    if (L.length) ok(x.n === SW.ileOfert(L) && x.etk === `Zobacz wszystkie (${x.n + Object.values(P.zw).reduce((a, b) => a + b, 0)})`, o + ': liczba ofert', [x.n, SW.ileOfert(L)]); else ok(/Na najbliższe dni nie mamy jeszcze ofert w /.test(x.html) && x.cel === O + '/weekend/?z=osadz#polska', o + ': bez ofert – uczciwe zdanie');
    if (new Set(L.map(k => k.rodzaj)).size === 3 && kart(x.html) === 6) ok(['Za darmo', 'Promocja', 'Niedrogo'].filter(r => x.html.includes('>' + r + '<')).length >= (nazwa === 'próbne' ? 3 : 2), o + ': różne rodzaje (za darmo, promocja, niedrogie)');
    if (nazwa === 'próbne' && F.some(t => t.woj.includes(w) && t.od <= d && d <= t.do)) ok(/Ferie /.test(x.html), o + ': w ferie widać oferty na ferie');
    if (nazwa === 'próbne') ok(!/<b>\d/.test(x.html) && /&lt;b&gt;|Ferie/.test(x.html), o + ': tekst z danych nigdy jako HTML');
  }
}
{ // miasto: znane, bez ofert, nieznane, dziwne; mało ofert → dokładka; „od 18 lat”, bez godzin, minione godziny
  const d = '2027-01-08', Z = [0, 1, 2, 3, 4, 5].map(i => kp('podlaskie', 'Białystok', [plus(d, i)])), D = SO.dane(pusto(d), { karty: [...Z, kp('podlaskie', 'Choroszcz', [d]), kp('podlaskie', 'Suwałki', [plus(d, 1)], { war: 'Tylko dla pełnoletnich.' }), kp('podlaskie', 'Suwałki', [plus(d, 2)], { bg: true, dop: '', t: 'Bez godzin', dni: [{ d: plus(d, 2) }] })], wydanie: d });
  const P = R.daneR('podlaskie', D), r = (v, t) => R.ramka(P, v, d, t || '', 6);
  ok(r('bialystok-okolice').n === 7 && /Białystok i okolice$/.test(r('bialystok-okolice').h1) && r('bialystok-okolice').cel.endsWith('?z=osadz#miasto=bialystok-okolice'), 'miasto i okolice', r('bialystok-okolice'));
  ok(r('bialystok').n === 6 && r('bialystok').cel.endsWith('#miasto=bialystok'), 'samo miasto');
  { const s = r('suwalki'); ok(/Suwałki$/.test(s.h1) && /Od 18 lat/.test(s.html) && s.html.includes(SW.BEZ_GODZIN + '.') && /<h2>Więcej w podlaskim<\/h2>/.test(s.html) && kart(s.html) === 6 && s.etk === 'Zobacz wszystkie (9)', 'mało ofert w mieście: najpierw miasto, potem województwo; od 18 lat; zdanie o godzinach jak na stronie', s); }
  for (const v of ['lomza', 'atlantyda', '-', 'constructor', '__proto__']) { const x = r(v); ok(x.html.includes(SO.BRAK_MIASTA) && /województwo podlaskie$/.test(x.h1) && kart(x.html) === 6 && x.cel === O + '/weekend/podlaskie/?z=osadz', `miasto „${v}” bez ofert → całe województwo i uczciwe zdanie`, x.h1); }
  ok(R.minelaR('10:00–18:00', '19:00') && !R.minelaR('10:00–18:00', '17:00') && !R.minelaR('21:00–1:00', '23:00') && !R.minelaR('od 9:00', '20:00'), 'minione godziny');
  ok(!daty(R.ramka(P, 'bialystok-okolice', d, '20:00', 6).html).includes('01-08') && kart(R.ramka(P, '', plus(d, 5), '23:00', 6).html) === 1, 'wieczorem: dzisiejsze skończone oferty nie są najbliższe, ale ramka nie jest pusta');
  const sam = SO.dane(pusto(d), { karty: [...Z], wydanie: d }), Vs = R.miasta('podlaskie', sam.karty); ok(Vs['bialystok-okolice'].h === '' && R.ramka(R.daneR('podlaskie', sam), 'bialystok-okolice', d, '', 6).n === 6, 'oferty tylko w jednej miejscowości: „i okolice” dalej działa');
}
// ---------- 2. zbudowane ramki ----------
const czyt = f => { try { return fs.readFileSync(f, 'utf8'); } catch (e) { return ''; } }, mapa = czyt('sitemap.xml'), LM = JSON.parse(czyt('osadz/okolica/miasta.json') || '{}');
for (const w of W) { const h = czyt(`osadz/okolica/${w}/index.html`), o = `/osadz/okolica/${w}/`;
  ok(/<meta name="robots" content="noindex, follow">/.test(h) && h.includes(`<link rel="canonical" href="${O}/weekend/${w}/">`) && !mapa.includes('/osadz/'), o + ': noindex, canonical, poza sitemap');
  ok(!/<script[^>]+src=|<link rel="stylesheet"|@import|<iframe/.test(h) && h.length < 90000, o + ': lekka, bez bibliotek', h.length);
  const a = [...h.replace(/<script[\s\S]*?<\/script>/g, '').matchAll(/<a\b[^>]*>/g)].map(m => m[0]); ok(a.length >= 3 && a.every(x => /target="_blank"/.test(x) && /rel="noopener( nofollow)?"/.test(x)), o + ': linki w nowej karcie, rel=noopener', a.filter(x => !/noopener/.test(x)));
  ok(!/localStorage|sessionStorage|document\.cookie|indexedDB/.test(h.replace(/<!-- Cloudflare[\s\S]*$/, '')), o + ': bez zapisu w przeglądarce'); ok(LM[w] && Array.isArray(LM[w].miasta), o + ': jest w miasta.json');
  ok(czyt(`weekend/${w}/index.html`).includes(`/dla-mediow/#okolica=${w}`), `/weekend/${w}/: zwinięty link do ramki`); }

// ---------- 3–5. przeglądarka ----------
(async () => {
  let chromium; try { ({ chromium } = require('playwright')); } catch (e) { console.log('brak modułu playwright'); process.exit(process.env.CI ? 1 : 0); }
  const MIME = { html: 'text/html; charset=utf-8', js: 'text/javascript', css: 'text/css', json: 'application/json', png: 'image/png', jpg: 'image/jpeg', woff2: 'font/woff2', svg: 'image/svg+xml' }; const podmien = {};
  const srv = http.createServer((q, r) => { const u = decodeURIComponent(q.url.split('?')[0]); let f = path.join(__dirname, u); if (podmien[u] !== undefined) { r.writeHead(200, { 'content-type': MIME.html }).end(podmien[u]); return; } if (u.endsWith('/')) f += 'index.html'; if (!f.startsWith(__dirname) || !fs.existsSync(f)) { r.writeHead(404).end(); return; } r.writeHead(200, { 'content-type': MIME[f.split('.').pop()] || 'application/octet-stream' }); if (process.env.CZCIONKA && /osadz.okolica.*html$/.test(f)) r.end(fs.readFileSync(f, 'utf8').replace('system-ui,', `"${process.env.CZCIONKA}",`)); else fs.createReadStream(f).pipe(r); });
  let portal = ''; const obca = http.createServer((q, r) => { r.writeHead(200, { 'content-type': MIME.html }).end(portal); });   // „portal lokalny” – inna domena niż strona
  await new Promise(r => srv.listen(0, '127.0.0.1', r)); await new Promise(r => obca.listen(0, '127.0.0.1', r));
  const B = `http://127.0.0.1:${srv.address().port}`, P = `http://localhost:${obca.address().port}`, b = await chromium.launch(), lok = t => t.split(O).join(B);
  const nowa = async (szer, kiedy) => { const c = await b.newContext({ viewport: { width: szer, height: 900 }, deviceScaleFactor: ZR ? 2 : 1, permissions: ['clipboard-read', 'clipboard-write'] }); if (kiedy) await c.clock.setFixedTime(new Date(kiedy)); const p = await c.newPage(); p.obce = []; p.bj = [];
    await c.route('**/*', r => { const u = r.request().url(); if (u.startsWith(B) || u.startsWith(P)) return r.continue(); p.obce.push(u); return r.abort(); }); p.on('pageerror', e => p.bj.push(e.message)); return p; };
  const pomiar = () => { const vis = e => e.getClientRects().length > 0 && !e.hidden, L = document.querySelector('.lista'), m = document.querySelector('main').getBoundingClientRect(), all = [...document.querySelectorAll('main *')].filter(vis); let zapis = 0; try { zapis = localStorage.length + sessionStorage.length; } catch (e) {}
    return { h1: document.querySelector('h1').textContent, etk: document.getElementById('wsz').textContent, cel: document.getElementById('wsz').href, n: document.querySelectorAll('.of').length, kd: [...document.querySelectorAll('.kd')].map(e => e.textContent), sw: document.documentElement.scrollWidth, sh: document.documentElement.scrollHeight, iw: innerWidth, ih: innerHeight, lsh: L ? L.scrollHeight - L.clientHeight : 0, dol: m.bottom,
      male: all.filter(e => [...e.childNodes].some(x => x.nodeType === 3 && x.textContent.trim()) && parseFloat(getComputedStyle(e).fontSize) < 13).map(e => e.className), dotyk: [...document.querySelectorAll('a')].filter(a => a.getBoundingClientRect().height < 43.9).map(a => a.className), wyst: all.filter(e => e.getBoundingClientRect().right > innerWidth + 1).map(e => e.className), rel: [...document.querySelectorAll('a')].every(a => a.target === '_blank' && /noopener/.test(a.rel)), zapis, ck: document.cookie, inf: (document.querySelector('.inf') || {}).textContent || '' }; };
  const wRamce = async (szer, kod, kiedy, zrzut) => { portal = `<!doctype html><html lang="pl"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width"><style>body{margin:0;font:16px/1.5 Georgia,serif}</style></head><body><p style="margin:0">Artykuł na portalu lokalnym.</p>${lok(kod)}</body></html>`; const p = await nowa(szer, kiedy); await p.goto(P + '/artykul.html', { waitUntil: 'load' }); let fr; for (let t = 0; !(fr = p.frames().find(f => f.url().startsWith(B))) && t < 100; t++) await p.waitForTimeout(30); await fr.waitForLoadState('load'); await p.waitForTimeout(120);
    const x = await fr.evaluate(pomiar); x.strona = await p.evaluate(() => document.documentElement.scrollWidth); x.obce = p.obce; x.bj = p.bj; if (zrzut) await p.screenshot({ path: zrzut, clip: { x: 0, y: 0, width: szer, height: 840 }, type: 'jpeg', quality: 80 }); await p.context().close(); return x; };
  const DB = R.wczytajDane(), teraz = undefined;
  const dobra = (x, o, min = 5) => { ok(x.sw <= x.iw && x.strona <= x.iw + 1 && !x.wyst.length, o + ': bez przewijania w poziomie', [x.sw, x.iw, x.strona, x.wyst]); ok(x.sh <= x.ih + 1 && x.lsh <= 1 && x.dol <= x.ih + 1, o + ': bez podwójnego przewijania', [x.sh, x.ih, x.lsh, x.n]); ok(x.n >= min, o + ': liczba kart', x.n);
    ok(!x.male.length && !x.dotyk.length && x.rel, o + ': tekst ≥ 13 px, dotyk ≥ 44 px, nowa karta', [x.male, x.dotyk]); ok(!x.zapis && !x.ck && !x.obce.length && !x.bj.length, o + ': bez zapisu, zapytań na zewnątrz i błędów JS', [x.zapis, x.ck, x.obce, x.bj]); };
  let i = 0; for (const w of W) { const ma = DB.karty.filter(k => k.woj === w).length, X = R.dlaMiasta(DB, w), naj = LM[w].miasta.slice().sort((a, c) => c.ile - a.ile)[0], zestawy = [[X, 'całe'], ...(naj ? [[R.dlaMiasta(DB, naj.n.replace(/ i okolice$/, ''), w), naj.n]] : [])];
    for (const [q, n] of zestawy) for (const s of [300, 375, 700]) { const x = await wRamce(s, q.kod, teraz, ZR && w === 'podlaskie' && n !== 'całe' && s !== 300 ? path.join(ZR, `ramka_${s}.jpg`) : ''); dobra(x, `${w} ${n} ${s} px`, ma ? Math.min(5, ma) : 0); if (ma) ok(x.h1 === 'Co robić w okolicy: ' + (q.v ? q.n : 'województwo ' + q.wn), `${w} ${n}: tytuł`, x.h1); i++; }
    // liczba = strona województwa z tym samym miastem
    if (ma) { const q = zestawy[zestawy.length - 1][0], x = await wRamce(375, q.kod), p = await nowa(375); await p.goto(x.cel.replace(O, B)); await p.waitForTimeout(150); const t = await p.evaluate(() => { const o = document.getElementById('we-msc'); return [document.getElementById('we-ile').textContent, o ? o.value : '', (document.getElementById('we-inf') || {}).hidden]; }); await p.context().close(); const cel = /#miasto=(.+)$/.exec(x.cel);
      ok(parseInt(t[0], 10) === +/\((\d+)\)/.exec(x.etk)[1] && t[1] === (cel ? cel[1] : '') && t[2] === true && /\?z=osadz/.test(x.cel), `${w}: „${x.etk}” = lista na stronie województwa`, [t, x.etk, x.cel]); } }
  { const x = await wRamce(375, R.dlaMiasta(DB, 'podlaskie').kod.replace('/podlaskie/"', '/podlaskie/?miasto=atlantyda"')); ok(x.inf === SO.BRAK_MIASTA && x.n >= 4, 'nieznane miasto w ramce', x); dobra(x, 'nieznane miasto'); }
  { const x = await wRamce(375, R.dlaMiasta(DB, 'podlaskie').kod.replace('/podlaskie/"', '/podlaskie/#miasto=Bia%C5%82ystok"')); ok(/Białystok$/.test(x.h1), 'miasto po „#” i z polskimi znakami', x.h1); }
  // ta sama ramka (zbudowana 27.12) otwarta później bez nowej budowy; ferie na kartach próbnych
  { const D = probne('2026-12-27'), a = '/osadz/okolica/podlaskie/'; podmien[a] = R.strona('podlaskie', D);
    const m = R.dlaMiasta(D, 'podlaskie'); let x = await wRamce(375, m.kod, '2026-12-27T09:00:00+01:00'); ok(/^Niedziela 27\.12/.test(x.kd[0]), '27.12: od dziś', x.kd); dobra(x, '27.12');
    x = await wRamce(375, m.kod, '2027-01-01T09:00:00+01:00'); ok(x.n === 4 && !x.kd.some(t => /\.12/.test(t)), '1.01 bez nowej budowy: minione dni zniknęły', x.kd); ok(/\(4\)/.test(x.etk), '1.01: liczba też', x.etk);
    x = await wRamce(375, m.kod, '2027-01-05T09:00:00+01:00'); ok(/nie mamy jeszcze ofert w podlaskim/.test(x.inf) && x.etk === 'Zobacz całą Polskę', '5.01 bez nowej budowy: uczciwe zdanie zamiast pustej ramki', x);
    for (const [d, w] of [['2027-01-18', (F.find(t => t.od === '2027-01-18') || { woj: ['podlaskie'] }).woj[0]], ['2027-02-20', (F.find(t => t.od <= '2027-02-20' && t.do >= '2027-02-20') || { woj: ['podlaskie'] }).woj[0]]]) { const DF = probne(d); podmien[`/osadz/okolica/${w}/`] = R.strona(w, DF); x = await wRamce(700, R.dlaMiasta(DF, w).kod, d + 'T09:00:00+01:00'); dobra(x, `${d} ${w}`, 5); delete podmien[`/osadz/okolica/${w}/`]; }
    delete podmien[a]; }
  // /dla-mediow/
  for (const DM of require('./strony_media.js').WL() ? ['/dla-mediow/'] : ['/dla-mediow/', '/proba/dla-mediow/']) { const p = await nowa(375); await p.goto(B + DM + '?test=1#okolica=podlaskie');   // N411: także nowy układ (próba)
    await p.waitForFunction(() => document.querySelectorAll('#ro-m option').length > 1); ok(await p.inputValue('#ro-w') === 'podlaskie', '/dla-mediow/#okolica=podlaskie wybiera województwo');
    await p.selectOption('#ro-m', 'bialystok-okolice'); await p.waitForTimeout(400); const kod = await p.inputValue('#kod-okolica'), wz = R.dlaMiasta(DB, 'Białystok').kod; ok(kod === wz, 'kod na stronie = kod z generatora', [kod, wz]); await p.click('[data-kod="kod-okolica"]'); ok(await p.evaluate(() => navigator.clipboard.readText()) === kod, '„Kopiuj kod” kopiuje kod');
    const fr = p.frames().find(f => /osadz\/okolica\/podlaskie\/\?miasto=bialystok-okolice/.test(f.url())); ok(!!fr && /Białystok i okolice/.test(await fr.textContent('h1')), 'podgląd pokazuje wybrane miasto'); ok(await p.evaluate(() => document.documentElement.scrollWidth) <= 375, '/dla-mediow/: bez przewijania w poziomie'); ok(!p.bj.length, '/dla-mediow/: bez błędów JS', p.bj);
    if (ZR) { await p.evaluate(() => { const h = document.getElementById('okolica'); window.scrollTo(0, h.getBoundingClientRect().top + scrollY - 70); }); await p.setViewportSize({ width: 375, height: 1250 }); await p.waitForTimeout(500); await p.screenshot({ path: path.join(ZR, DM === '/dla-mediow/' ? 'dla_mediow.jpg' : 'dla_mediow_proba.jpg'), type: 'jpeg', quality: 75 }); } await p.context().close(); }
  await b.close(); srv.close(); obca.close();
  console.log(`test_ramka: ${ile} sprawdzeń (${i} wyświetleń w iframe z innej domeny), błędów ${bl.length}`); process.exit(bl.length ? 1 : 0);
})().catch(e => { console.log('BŁĄD testu:', e); process.exit(1); });
