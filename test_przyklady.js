#!/usr/bin/env node
// Ile Naprawdę – N393: test „Inne przykłady” (inne_przyklady.js + app.js). Uruchom po budowie:  node test_przyklady.js [--bez-przegladarki]
// 1) dane: najwyżej 8 wierszy, mniej niż 2 = sekcji nie ma; cena nieaktualna (progi z /ceny/), wycofany produkt, inny rodzaj i inna gramatura = wiersz znika,
//    po świeżym odczycie wraca; po zmianie cen tańszy produkt jest zawsze drugi; 2) HTML: bez starych przycisków, „Przykładowe warianty”, „Ile wyszło w filmie”,
//    kwoty w wierszach jako zwykły tekst; 3) przeglądarka: kwota w wierszu = kwota po „Wstaw”, nazwy, linijka „Przykład”, źródło i DATA, „Wróć do pierwszego
//    przykładu” przywraca wszystko; dwie marki = nazwa tańszego produktu (też obrazek „Udostępnij”), nigdy „Większe opakowanie”; /osadz/; 375/980/1280 px.
'use strict';
const fs = require('fs'), path = require('path'), http = require('http');
global.window = {}; require('./dane.js'); const I = window.ILE, IP = require('./inne_przyklady.js');
const bledy = [], blad = t => { bledy.push(t); console.log('  BŁĄD  ' + t); }, ok = t => console.log('  ok  ' + t), wym = (w, t) => w ? ok(t) : blad(t);
const CD = JSON.parse(fs.readFileSync('dane/ceny_dzis.json', 'utf8')), kopia = () => JSON.parse(JSON.stringify(CD));
const dzis = process.env.TYDZIEN_DZIS || new Date().toLocaleDateString('sv-SE', { timeZone: 'Europe/Warsaw' });
const plus = n => new Date(Date.parse(dzis + 'T12:00:00Z') + n * 864e5).toISOString().slice(0, 10);
const swieze = f => { const d = kopia(); d.pozycje.forEach(p => { p.ostatni_ok = dzis; if (p.odczyty.length) p.odczyty[p.odczyty.length - 1][0] = dzis; }); if (f) f(id => d.pozycje.find(p => p.id === id), d); return IP.wiersze(I, d, dzis); };
const ile = D => D.W.filter(Boolean).length, nazwy = D => D.W.filter(Boolean).map(w => w.nazwa);
{
  const S = swieze(); IP.IDS.forEach(id => { wym(ile(S[id]) <= IP.MAX, `${id}: wierszy ${ile(S[id])} (max ${IP.MAX})`); wym(!I.KALK.find(k => k.id === id).pre, `${id}: bez dawnych przycisków`); });
  wym(ile(S.opakowanie) === 4, 'świeże ceny: 4 wiersze w „opakowanie”: ' + nazwy(S.opakowanie).join(', '));
  const stare = n => swieze(p => { p('bryza-proszek').ostatni_ok = plus(-n); });
  wym(ile(stare(3).opakowanie) === 4 && ile(stare(4).opakowanie) === 3, 'cena codzienna: 3 dni – jest, 4 dni – wiersz znika');
  const sp = n => ile(swieze(p => { p('spotify-family').ostatni_ok = plus(-n); })['podzial-abonamentu']);
  wym(sp(9) === 4 && sp(10) === 0, 'cena cotygodniowa: 9 dni – jest, 10 dni – znika');
  const Z = d => ile(IP.wiersze(I, CD, d).zappsy); wym(Z('2027-01-13') > 0 && Z('2027-01-14') === 0, 'odczyt ręczny żappsów (29.11.2026): 45 dni – jest, 46 – znika');
  { // N394: leki – odczyt automatem raz w tygodniu (N395): 9 dni od daty w danych, brak jednej ceny = całego wiersza nie ma, para zgodna w 4 cechach, bez nazw handlowych (test_leki.js)
    const LK = JSON.parse(fs.readFileSync('dane/leki_przyklady.json', 'utf8')), po = (n, f) => { const L = JSON.parse(JSON.stringify(LK)); L.pary.forEach(p => { p.odczyt = plus(-n); delete p.brak; }); if (f) f(L.pary); return ile(IP.wiersze(I, CD, dzis, L).zamiennik); };
    wym(po(0) === LK.pary.length && po(9) === LK.pary.length && po(10) === 0, 'leki: 9 dni – są, 10 – znikają');
    wym(po(0, P => { delete P[1].od; }) === LK.pary.length - 1 && po(0, P => { P[1].do = P[1].od; }) === LK.pary.length - 1 && po(0, P => { P[1].brak = dzis; }) === LK.pary.length - 1, 'leki: brak jednej z dwóch cen – wiersz znika');
    wym(new Set(LK.pary.map(p => [p.substancja, p.dawka, p.postac, p.sztuk].join())).size === LK.pary.length, 'leki: każda para inna'); }
  wym(ile(swieze((p, d) => { d.pozycje = d.pozycje.filter(x => x.id !== 'pieluchy-huggies'); }).opakowanie) === 3, 'produkt wycofany bez zamiennika – wiersz znika');
  const zam = swieze(p => { p('bryza-proszek').nazwa = 'Proszek do prania koloru 60 prań VIZIR 3,3 kg (Frisco.pl)'; p('bryza-proszek').opak = { ilosc: 3.3, j: 'kg' }; }).opakowanie.W[0];
  wym(zam && zam.w.p.b.includes('Vizir') && !/Bryza/.test(JSON.stringify(zam)), 'zamiennik tego samego rodzaju – nowa nazwa i ilość');
  wym(!swieze(p => { p('bryza-proszek').nazwa = 'Kapsułki do prania koloru 60 prań VIZIR (Frisco.pl)'; }).opakowanie.W[0], 'zamiennik innego rodzaju – wiersz znika');
  wym(!swieze(p => { p('bryza-proszek').opak.ilosc = 4; }).opakowanie.W[0], 'inna gramatura niż w nazwie – wiersz znika');
  const odw = swieze(p => { const o = p('ariel-proszek').odczyty; o[o.length - 1][1] = 9.99; }).opakowanie.W[0];
  wym(odw && odw.w.p.b[1] === 'Ariel' && odw.kw() > 0, 'po zmianie cen tańszy produkt jest drugi, różnica > 0');
  wym(IP.sekcja({ W: [S.opakowanie.W[0], null], st: S.opakowanie.st }, I) === null, '1 aktualny wiersz – sekcji nie ma');
  const k = I.KALK.find(x => x.id === 'opakowanie'), pi = S.opakowanie.W[1];
  wym(pi.w.set.z === '1825', 'pieluchy: 5 dziennie × 365 = 1825');
  [{}, { c1: '10' }, { c2: '66', q2: '20' }, { q2: '60' }].forEach(z => { const v = I.wartosciDomyslne(k, Object.assign({}, pi.w.set, z)); v._p = k.nazwy(k, v, pi.w); const d = I.zdanie(k, k.f(v), v), t = `${d.a} ${typeof d.k === 'number' ? I.zlc(d.k) : d.k} ${d.b}`;
    wym(/wychodzi (taniej o|najtaniej:)/.test(d.a) && !/opakowanie oszczędzi/.test(t) && /różne marki/.test(d.p), `dwie marki ${JSON.stringify(z)}: „${t}” · ${d.p}`); });
}
const hist = {}; IP.IDS.forEach(id => { const h = fs.readFileSync(`kalkulatory/${id}/index.html`, 'utf8'); hist[id] = h;
  ['Przykładowe warianty', 'Ile wyszło w filmie #', 'Ceny w przykładzie', 'Ile wychodzi przy przykładowych'].forEach(t => { if (h.includes(t)) blad(`${id}: zostało „${t}”`); }); });
if (process.argv.includes('--bez-przegladarki')) koniec(); else (async () => {
  const { chromium } = require('playwright'), KOR = process.cwd(), MIME = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.svg': 'image/svg+xml', '.png': 'image/png', '.webp': 'image/webp', '.woff2': 'font/woff2' };
  const srv = http.createServer((q, r) => { let f = path.join(KOR, decodeURIComponent(q.url.split('?')[0])); if (fs.existsSync(f) && fs.statSync(f).isDirectory()) f = path.join(f, 'index.html'); if (!f.startsWith(KOR) || !fs.existsSync(f)) return r.writeHead(404).end(); r.writeHead(200, { 'content-type': MIME[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(r); });
  await new Promise(r => srv.listen(0, '127.0.0.1', r));
  const B = `http://127.0.0.1:${srv.address().port}`, b = await chromium.launch(), norm = t => String(t).replace(/[\u00a0\u202f]/g, ' ').replace(/\s+/g, ' ').trim();
  const strona = async (u, w = 375, h = 667, data) => { const p = await b.newPage({ viewport: { width: w, height: h }, isMobile: w < 500, hasTouch: w < 500, reducedMotion: 'reduce' }); p.on('pageerror', e => blad(u + ': błąd skryptu – ' + e.message)); if (data) await p.clock.setFixedTime(new Date(data)); await p.route('**/*', r => r.request().url().startsWith(B) ? r.continue() : r.abort()); await p.goto(B + u, { waitUntil: 'load' }); await p.waitForTimeout(500); return p; };
  const stan = p => p.evaluate(() => { const t = i => { const e = document.getElementById(i); return e ? e.textContent : ''; }, o = { zd: t('zd'), zp: t('zp'), przyk: t('przyk'), zrl: t('zrl'), wyl: t('cl'), pola: document.getElementById('cf').innerText, wart: [...document.querySelectorAll('#cf input')].map(e => e.value).join('|'), film: [...document.querySelectorAll('.zfilmu,.dorank')].filter(e => e.offsetParent && !/Zobacz/.test(e.textContent)).length }; return o; });
  for (const id of IP.IDS) {
    const u = `/kalkulatory/${id}/?test=1`, p = await strona(u), jest = hist[id].includes('id="przyklady"');
    if (!jest) { console.log(`  UWAGA ${id}: sekcji nie ma (mniej niż 2 aktualne wiersze)`); await p.close(); continue; }
    const pocz = await stan(p), n = await p.locator('#przyklady button.w').count();
    for (let i = 0; i < n; i++) {
      await p.evaluate(() => { const d = document.querySelector('#przyklady details'); if (d) d.open = true; });
      const w = p.locator('#przyklady button.w').nth(i), dane = JSON.parse(await w.getAttribute('data-w')), kw = norm(await w.locator('.k b').textContent()); await w.click(); await p.waitForTimeout(80);
      const s = await stan(p), naz = norm(await w.locator('b').first().textContent());
      if (!norm(s.zd).includes(kw)) blad(`${id} / ${naz}: w wierszu ${kw}, po „Wstaw” „${norm(s.zd)}”`); else ok(`${id} / ${naz}: ${kw} = „${norm(s.zd)}”`);
      if (!norm(s.przyk).startsWith(norm(dane.prz))) blad(`${id} / ${naz}: linijka „${s.przyk}”`);
      if (!s.zrl.startsWith(dane.zrl) || !/\d\d\.\d\d\.\d{4}/.test(dane.zrl)) blad(`${id} / ${naz}: źródło i data „${s.zrl}”`);
      if (s.film) blad(`${id} / ${naz}: „W filmie” albo „Dodaj do mojej listy” zostało przy innym przykładzie`);
      const y = await p.evaluate(() => document.getElementById('kw').getBoundingClientRect()); if (y.top < 0 || y.bottom > 667) blad(`${id} / ${naz}: po „Wstaw” kwota poza ekranem (${Math.round(y.top)}–${Math.round(y.bottom)})`);
      if (id === 'opakowanie' && dane.p) {
        const calosc = s.zd + s.zp + s.wyl + s.pola; if (/Finish/i.test(calosc)) blad(`${naz}: zostało „Finish”`); dane.p.n.filter(Boolean).forEach(x => { if (!norm(s.pola).toLowerCase().includes(norm(x).toLowerCase())) blad(`${naz}: pola bez nazwy „${x}”`); });
        const o = await p.evaluate(() => { const c = ILE.KALK.find(k => k.id === 'opakowanie'), v = {}; c.in.forEach(x => { v[x.id] = ILE.num(document.getElementById('f_' + x.id).value) || 0; }); v._p = c.nazwy(c, v, c.wst); const d = ILE_OBRAZ.zKalkulatora(c, c.f(v), v, document.getElementById('h1').textContent); return { a: d.a, rada: d.rada, zal: d.zalozenie, bl: ILE_OBRAZ.rysuj(d)._u.bledy }; });
        if (/opakowanie/i.test(o.a) || !o.a.startsWith(dane.p.b[1]) || !/różne marki/.test(o.rada) || o.bl.length) blad(`${naz}: obrazek ${JSON.stringify(o)}`); else ok(`obrazek: „${o.a} …” · ${o.zal} · ${o.rada}`);
      }
    }
    if (n) { await p.fill('#cf input >> nth=0', '77'); wym(/^Twoje liczby/.test((await stan(p)).przyk), `${id}: po zmianie pola „Twoje liczby”`);
      await p.click('#rst'); await p.waitForTimeout(80); const k = await stan(p); wym(JSON.stringify(k) === JSON.stringify(pocz), `${id}: „Wróć do pierwszego przykładu” przywraca wszystko`); if (JSON.stringify(k) !== JSON.stringify(pocz)) console.log(pocz, k); }
    await p.close();
    for (const w of [375, 980, 1280]) { const q = await strona(u, w, w === 375 ? 667 : 900), m = await q.evaluate(() => ({ sw: document.documentElement.scrollWidth, h: Math.min(...[...document.querySelectorAll('#przyklady button.w,#przyklady summary')].map(e => e.getBoundingClientRect().height).concat(99)), kw: document.getElementById('kw').getBoundingClientRect().bottom })); if (m.sw > w || m.h < 44 || (w === 375 && m.kw > 640)) blad(`${id} ${w} px: ${JSON.stringify(m)}`); await q.close(); }
    const st = await strona(u, 375, 667, plus(60) + 'T12:00:00+01:00'); wym(await st.evaluate(() => document.getElementById('przyklady').hidden && document.getElementById('przyk-a').hidden && !/Wpisz swoje albo/.test(document.getElementById('przyk').textContent)), `${id}: strona sprzed 60 dni – sekcja sama znika`); await st.close();
  }
  const o = await strona('/osadz/opakowanie/', 420); wym(!(await o.$('#przyklady')) && !(await o.$('#przyk-a')), '/osadz/: bez sekcji i linku do niej');
  await o.fill('#f_q2', '60'); await o.waitForTimeout(80); const so = await stan(o); wym(/Drugie opakowanie/i.test(so.pola) && !/Finish 55/i.test(so.zd + so.zp + so.pola), '/osadz/: własna ilość – „Drugie opakowanie”, nie „Finish 55 szt.”');
  await b.close(); srv.close(); koniec();
})().catch(e => { blad('wyjątek: ' + e.stack); koniec(); });
function koniec() { console.log(`\nInne przykłady: błędów: ${bledy.length}`); process.exit(bledy.length ? 1 : 0); }
