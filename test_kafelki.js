#!/usr/bin/env node
// Ile Naprawdę – N412: nowe układy /jak-liczymy/, /raporty/<id>/ i /odcinki/ (strony_porzadek.js). Po `node zbuduj.js`: node test_kafelki.js (kod wyjścia 1 = błąd).
// Dla każdej strony osobno: przełącznik wyłączony → sprawdza próbę i to, że żywa strona ma dawny układ; włączony → żywą stronę i przekierowanie z próby.
// 1) pierwszy ekran 375 × 667; 2) każda stała i dawna kotwica (także z ?z=… i użyta gdziekolwiek w repo) otwiera właściwe miejsce; 3) klik, „Wstecz”; 4) nic w pamięci przeglądarki;
// 5) bez JavaScriptu wszystko widać; 6) nic nie zginęło: każda cena, źródło, poprawka i zdanie raportu z dawnego układu jest w nowym; 7) następny raport (dane próbne) też działa.
'use strict';
process.chdir(__dirname);
const fs = require('fs'), path = require('path'), S = require('./strony_porzadek.js'), SR = require('./strony_raporty.js'), SI = require('./strony_info.js');
const okno = {}; new Function('window', fs.readFileSync('dane.js', 'utf8'))(okno); const I = okno.ILE, czyt = f => fs.readFileSync(f, 'utf8');
const linki = h => new Set([...h.matchAll(/href="([^"]+)"/g)].map(m => m[1].replace(/^.*\/(jak-liczymy|raporty\/[a-z0-9-]+)\/#/, '#')));
(async () => {
  const T = await require('./test_serwer.js')(), { ok, B } = T, p = await T.nowy();
  const adr = (wl, u) => wl ? u : '/proba' + u, main = u => czyt(`.${u}index.html`).match(/<main[^]*?<\/main>/)[0];
  const glowa = (wl, u, znak) => { const A = adr(wl, u), h = czyt(`.${A}index.html`); ok(h.includes(znak), A + ': nowy układ'); ok(czyt(`.${u}index.html`).includes(znak) === wl, u + ': żywa strona zgodna z przełącznikiem');
    if (wl) ok(!/noindex/.test(h) && czyt(`./proba${u}index.html`).includes('url=' + u), u + ': do indeksu, próba przekierowuje');
    else ok(/noindex/.test(h) && h.includes(`<link rel="canonical" href="https://ilenaprawde.pl${u}">`) && !/licznik\.js|cloudflareinsights/.test(h), A + ': noindex, canonical, bez liczników');
    ok(!/undefined|NaN/.test(main(A)), A + ': bez undefined/NaN'); return A; };
  ok(!czyt('sitemap.xml').includes('/proba/'), 'próby poza sitemap');
  const szer = async A => { for (const w of [320, 375, 1280]) { await p.setViewportSize({ width: w, height: 667 }); await p.idz(A); ok(await p.evaluate(() => document.documentElement.scrollWidth) <= w, `${A} ${w} px: bez przewijania w bok`); } await p.setViewportSize({ width: 375, height: 667 }); };
  const ekran = sel => p.evaluate(s => [...document.querySelectorAll(s)].map(e => { const r = e.getBoundingClientRect(); return [Math.round(r.top), Math.round(r.bottom)]; }), sel);
  const wEkranie = async (sel, t) => { const e = await ekran(sel); ok(e.length && e.every(x => x[0] >= 0 && x[1] <= 667), t, e); };
  const cz = 120;

  // ---------- /jak-liczymy/ ----------
  { const A = glowa(S.WL.jak(), '/jak-liczymy/', 'id="dmn"'), h = main(A);
    const JL = SI.jakLiczymy({ I, CD: JSON.parse(czyt('dane/ceny_dzis.json')), poprawki: SI.wczytaj(fs) }), st = JL.html;
    for (const l of linki(st)) ok(linki(h).has(l), 'jak liczymy: został link ' + l);
    for (const re of [/<li><b>[^]*?<\/li>/g, /<tr><th scope="row">[^]*?<\/tr>/g, /<li><time[^]*?<\/li>/g]) { const w = st.match(re) || []; const n = x => x.replace(/href="[^"]*#/g, 'href="#'), H = n(h); ok(w.length > 3 && w.every(x => H.includes(n(x))), 'jak liczymy: komplet wierszy ' + re, w.filter(x => !H.includes(n(x))).slice(0, 2)); ok(w.every(x => H.split(n(x)).length === 2), 'jak liczymy: nic dwa razy ' + re); }
    for (const t of ['Skąd ceny i jak często je sprawdzamy', 'bez cen', 'Czy mogę użyć tych danych?', 'CC BY 4.0', 'wartości indeksu i metodę', 'wzorem i testem przed publikacją', 'reklamodawców', 'zmienić na swoją', 'Ceny paliw to średnia w Polsce']) if (t !== 'bez cen') ok(h.includes(t), 'jak liczymy: zostało „' + t + '”');
    [...st.matchAll(/ id="([^"]+)"/g)].forEach(m => ok(m[1] in S.JAK_KOTWICE, 'dawna kotwica #' + m[1] + ' ma swoją część'));
    const uz = new Set(), szukaj = d => { if (!fs.existsSync(d)) return; for (const e of fs.readdirSync(d, { withFileTypes: true })) { if (/^(\.git|node_modules|img|fonts|thumbs|pobrane)$/.test(e.name)) continue; const f = path.join(d, e.name); if (e.isDirectory()) szukaj(f); else if (/\.(html|js|json|txt|md|py)$/.test(e.name)) for (const m of czyt(f).matchAll(/jak-liczymy\/(?:\?[^#"'\s)<]*)?#([a-z]+)/g)) uz.add(m[1]); } };
    ['kalkulatory', 'osadz', 'o-nas', 'indeks', '../fabryka/plan', '../fabryka/docs', '../fabryka/silnik'].forEach(szukaj); ok(uz.has('poprawki'), 'znaleziono użyte kotwice'); uz.forEach(k => ok(k in S.JAK_KOTWICE, 'użyta kotwica #' + k + ' ma część'));
    await szer(A); await p.idz(A); await wEkranie('.dmn-kaf', '/jak-liczymy/: kafelki na pierwszym ekranie'); ok((await ekran('.dmn-kaf')).length === 4, '4 kafelki');
    const wid = () => p.evaluate(() => [...document.querySelectorAll('.dmn-cz')].filter(e => e.offsetParent).map(e => e.id).join() + (document.querySelector('.dmn-kaf').offsetParent ? '+kafle' : ''));
    for (const q of ['', '?z=mail']) for (const [k, c] of Object.entries(S.JAK_KOTWICE)) { await p.idz(A + q + '#' + k); ok(await wid() === c, `${q}#${k} → ${c}`, await wid()); const y = (await ekran('#' + k))[0]; ok(y && y[0] > -5 && y[0] < 640, `#${k}: widać od razu`, y); if (k === 'licencja') ok(await p.evaluate(() => document.getElementById('licencja').open), '#licencja rozwinięte'); }
    await p.idz(A);
    for (const c of S.JAK_CZESCI) { await p.click(`.dmn-kaf[href="#${c}"]`); await p.waitForTimeout(cz); ok(await wid() === c, 'klik ' + c); await p.goBack(); await p.waitForTimeout(cz); ok(await wid() === '+kafle', 'Wstecz z ' + c); await p.goForward(); await p.waitForTimeout(cz); await p.click(`#${c} > .dmn-wr`); await p.waitForTimeout(cz); ok(await wid() === '+kafle', 'Wróć z ' + c); }
    await p.idz(A + '#zasady'); await p.click('#zasady a[href="#poprawki"]'); await p.waitForTimeout(cz); ok(await wid() === 'poprawki', 'link w zasadach otwiera poprawki');
    ok(await p.evaluate(() => [...document.querySelectorAll('#poprawki .jl-popr li')].filter(e => e.getClientRects().length && !e.closest('details:not([open])')).length) === Math.min(3, JL.cz.popr.length), 'poprawki: 3 ostatnie');
    await p.idz(A + '#skad'); ok(await p.evaluate(() => [...document.querySelectorAll('#skad details')].every(d => !d.open)), 'źródła i ceny zwinięte');
  }

  // ---------- raporty ----------
  const RR = SR.wczytaj(), rozne = (R, h, n) => { const st = SR.tresc(R, '', '');
    for (const l of linki(st)) ok(linki(h).has(l), n + ': został link ' + l);
    for (const x of R.miasta) ok(h.split(SR.opisMiasta(x, R)).length === 2 && h.includes(`>${SR.esc(x.miasto)}</h4><b class="rpn-k">${SR.zl(x.cena)}</b>`), n + ': opis i cena bez zmian, raz – ' + x.miasto);
    const li = (st.match(/<li>[^]*?<\/li>/g) || []).filter(x => !x.includes('rp-sn')); ok(li.length > 8 && li.every(x => h.includes(x)), n + ': wszystkie punkty zostały', li.filter(x => !h.includes(x)).slice(0, 2));
    for (const m of st.matchAll(/ id="([^"]+)"/g)) ok(h.includes(` id="${m[1]}"`), n + ': została kotwica #' + m[1]); };
  for (const R of RR) { const u = SR.adres(R), A = glowa(S.WL.raporty(), u, 'id="rpn-s"'), n = R.miasta.length; rozne(R, main(A), R.id);
    await szer(A); await p.idz(A); await wEkranie('#rpn-s', u + ': „Wybierz swoje miasto” na pierwszym ekranie');
    ok(await p.evaluate(() => document.querySelectorAll('#rpn-s option').length) === n + 1, 'wszystkie miasta na liście'); ok(await p.isHidden('#rpn-o'), 'bez wyboru – bez wyniku');
    ok(await p.evaluate(() => [...document.querySelectorAll('.rpn-w')].filter(e => !e.closest('details:not([open])')).length) === Math.min(n, 6), '3 najtańsze i 3 najdroższe');
    const wynik = async x => { const t = (await p.textContent('#rpn-o')).replace(/\s+/g, ' '), N = s => s.replace(/\s+/g, ' '); return !(await p.isHidden('#rpn-o')) && await p.inputValue('#rpn-s') === x.slug && t.startsWith(x.miasto) && t.includes(N(SR.zl(x.cena))) && t.includes(`${x.miejsce}. miejsce na ${n}`) && t.includes(x.zrodlo); };
    for (const x of R.miasta) { await p.idz(`${A}${x.miejsce % 2 ? '?z=mail' : ''}#${x.slug}`); ok(await wynik(x), 'link #' + x.slug + ' → miasto'); const e = (await ekran('#rpn-o h2'))[0]; ok(e[0] > 80 && e[1] < 500, '#' + x.slug + ': widać od razu', e); }
    ok(await p.evaluate(() => getComputedStyle(document.getElementById('rpn-o')).backgroundColor) === 'rgb(255, 246, 214)', 'miasto podświetlone');
    const [a, b] = [R.miasta[Math.floor(n / 2)], R.miasta[0]]; await p.idz(A); await p.selectOption('#rpn-s', a.slug); ok(await wynik(a) && p.url().endsWith('#' + a.slug), 'wybór z listy'); await p.selectOption('#rpn-s', b.slug); ok(await wynik(b), 'drugi wybór');
    await p.goBack(); await p.waitForTimeout(cz); ok(await wynik(a), 'Wstecz → poprzednie miasto'); await p.goBack(); await p.waitForTimeout(cz); ok(await p.isHidden('#rpn-o'), 'Wstecz → bez wyboru');
    for (const k of ['rph1', 'rph2', 'rph3', 'rph4', 'rph5', 'rph6']) { await p.idz(A + '#' + k); const s = await p.evaluate(k => { const e = document.getElementById(k), r = e.getBoundingClientRect(); return [e.tagName !== 'DETAILS' || e.open, Math.round(r.top)]; }, k); ok(s[0] && s[1] > 60 && s[1] < 640, '#' + k + ' otwarte i widoczne', s); }
    await p.click('#rph6 a[href^="#"]'); await p.waitForTimeout(cz); ok(await wynik(b), 'przykładowy link do miasta działa');
  }
  { // następny raport: mniej miast, inne słowa, bez cen dla mieszkańca
    const R0 = RR[0], M = R0.miasta.slice(0, 5).map(x => { const y = Object.assign({}, x); delete y.mieszkaniec; delete y.zmiana; return y; }), R = Object.assign({}, R0, { id: 'proba-2027-02', miasta: M, slowa: { wybierz: 'Wybierz swój sklep', kogo: 'sklepów' } }), h = S.raport(R, '', '');
    ok(h.includes('Wybierz swój sklep') && h.includes('miejsce na 5 sklepów') && !h.includes('Pokaż wszystkie (') && (h.match(/class="rpn-w"/g) || []).length === 5 && !/undefined|NaN/.test(h), 'następny raport: inne słowa i mała lista');
  }

  // ---------- /odcinki/ ----------
  { const A = glowa(S.WL.odcinki(), '/odcinki/', 'id="oc-l"'), h = main(A), nr = [...h.matchAll(/<article class="oc" id="odc-(\d+)">/g)].map(m => +m[1]), n = nr.length;
    const L = I.ODCINKI.filter(o => !o.plan && o.yt && o.pa && Date.parse(o.pa) <= Date.now()); ok(n && L.length - n <= 1 && nr.every(x => h.includes('youtube.com/shorts/' + L.find(o => o.nr === x).yt)), 'każdy film ma link w HTML', [n, L.length]);
    if (!S.WL.odcinki()) { const k = x => x.match(/<article[^]*?<\/article>/g).join(); ok(k(h) === k(main('/odcinki/')), 'karty filmów jak na żywej stronie'); }
    await szer(A); await p.idz(A); await wEkranie('#oc-t, #oc-n', 'temat i numer na pierwszym ekranie'); const e = (await ekran('.oc-main'))[0]; ok(e[1] < 667, 'pierwszy film widać na pierwszym ekranie', e);
    const wid = () => p.evaluate(() => [...document.querySelectorAll('.oc')].filter(e => e.offsetParent).map(e => +e.id.slice(4))), eq = (a, b) => JSON.stringify(a) === JSON.stringify(b), nowe = nr.slice(0, S.ILE_NOWYCH);
    ok(eq(await wid(), nowe), '6 najnowszych'); await p.click('#oc-w'); await p.waitForTimeout(cz); ok(eq(await wid(), nr), 'Pokaż wszystkie'); await p.goBack(); await p.waitForTimeout(cz); ok(eq(await wid(), nowe), 'Wstecz → 6');
    const kat = {}; nr.forEach(x => { const k = I.KATEGORIE[I.KALK.find(c => c.id === L.find(o => o.nr === x).id).cat]; (kat[k.id] = kat[k.id] || { k, l: [] }).l.push(x); });
    const op = await p.evaluate(() => [...document.querySelectorAll('#oc-t option')].map(o => o.value + '|' + o.textContent)); ok(eq(op.slice(1), I.KATEGORIE.filter(k => kat[k.id]).map(k => `${k.id}|${k.nazwa} (${kat[k.id].l.length})`)), 'tematy = KATEGORIE z liczbą filmów', op);
    for (const k of Object.keys(kat)) { await p.selectOption('#oc-t', k); ok(eq(await wid(), kat[k].l) && p.url().endsWith('#temat=' + k), 'temat ' + k); } await p.goBack(); await p.waitForTimeout(cz); ok(eq(await wid(), kat[Object.keys(kat).slice(-2)[0]].l), 'Wstecz → poprzedni temat');
    await p.idz(A + '?z=mail#temat=' + Object.keys(kat)[0]); ok(eq(await wid(), kat[Object.keys(kat)[0]].l), 'link do tematu');
    for (const x of nr) { await p.idz(A + '#odc-' + x); const y = (await ekran('#odc-' + x))[0]; ok(eq(await wid(), [x]) && y[0] > 60 && y[1] < 667, 'link #odc-' + x, y); }
    await p.idz(A); await p.fill('#oc-n', ''); await p.type('#oc-n', '19'); await p.waitForTimeout(cz); ok(eq(await wid(), [19]) && await p.inputValue('#oc-n') === '19', 'numer 19'); await p.goBack(); await p.waitForTimeout(cz); ok(eq(await wid(), nowe), 'Wstecz po numerze → 6 (jeden krok)');
    await p.fill('#oc-n', '999'); await p.waitForTimeout(cz); ok(eq(await wid(), nowe) && /Nie mamy filmu numer 999/.test(await p.textContent('#oc-st')), 'nieznany numer → najnowsze i zdanie'); await p.fill('#oc-n', ''); await p.waitForTimeout(cz); ok(eq(await wid(), nowe) && !(await p.textContent('#oc-st')), 'pusty numer → najnowsze');
    await p.idz(A + '#temat=cos-innego'); ok(eq(await wid(), nowe), 'nieznany temat → najnowsze');
  }
  ok(!Object.keys(await p.ls()).filter(k => k !== 'ile_test').length, 'nic w pamięci przeglądarki', await p.ls()); ok(!p.bledyJs.length, 'bez błędów JS', p.bledyJs);
  { const c = await p.context().browser().newContext({ javaScriptEnabled: false, viewport: { width: 375, height: 667 } }), q = await c.newPage(); await q.route('**/*', r => r.request().url().startsWith(B) ? r.continue() : r.abort());
    await q.goto(B + adr(S.WL.jak(), '/jak-liczymy/')); for (const s of ['#zasady h2', '#skad h2', '#sprawdzone', '#licencja summary', '#poprawki h2']) ok(await q.isVisible(s), 'bez JS: ' + s);
    await q.goto(B + adr(S.WL.odcinki(), '/odcinki/')); ok(await q.isVisible('#odc-1') && await q.isHidden('#oc-t'), 'bez JS: wszystkie filmy, bez martwych pól');
    for (const R of RR) { await q.goto(B + adr(S.WL.raporty(), SR.adres(R)) + '#' + R.miasta[9].slug); ok(await q.isVisible('#' + R.miasta[9].slug + ' summary'), 'bez JS: miasto z linku widoczne'); } await c.close(); }
  await T.koniec('test_kafelki');
})().catch(e => { console.log('BŁĄD testu:', e); process.exit(1); });
