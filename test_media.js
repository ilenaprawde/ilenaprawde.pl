#!/usr/bin/env node
// Ile Naprawdę – N411: /dla-mediow/ z kafelkami (strony_media.js). Uruchom po `node zbuduj.js`: node test_media.js (kod wyjścia 1 = błąd).
// Przełącznik wyłączony → sprawdza próbę /proba/dla-mediow/ i to, że żywa strona ma dawny układ; włączony → /dla-mediow/.
// 1) kafelki w całości na pierwszym ekranie 375 × 667 (i 360 × 640, 320 px bez przewijania w bok); 2) stały link i każda dawna kotwica otwiera właściwą część, także z ?z=…;
// 3) klik, „Wstecz”, „Dalej”, „Wróć do wyboru”; 4) nic w pamięci przeglądarki; 5) bez JavaScriptu wszystko widać; 6) kod kalkulatora = kod na jego stronie (wszystkie);
// 7) warunki licencji i zastrzeżenia zostały, powtórek z /jak-liczymy/ i Wigilii nie ma; 8) kotwice użyte na stronie i w planach fabryki są na liście.
'use strict';
process.chdir(__dirname);
const fs = require('fs'), path = require('path'), M = require('./strony_media.js');
const okno = {}; new Function('window', fs.readFileSync('dane.js', 'utf8'))(okno);
(async () => {
  const T = await require('./test_serwer.js')(), { ok, B } = T, A = M.WL() ? '/dla-mediow/' : '/proba/dla-mediow/';
  const h = fs.readFileSync('.' + A + 'index.html', 'utf8'), zywa = fs.readFileSync('dla-mediow/index.html', 'utf8');
  ok(zywa.includes('id="dmn"') === M.WL(), 'żywa /dla-mediow/ = układ zgodny z przełącznikiem');
  if (M.WL()) ok(!/noindex/.test(h) && /url=\/dla-mediow\//.test(fs.readFileSync('proba/dla-mediow/index.html', 'utf8')), 'włączony: do indeksu, próba przekierowuje');
  else { ok(/noindex/.test(h) && h.includes('<link rel="canonical" href="https://ilenaprawde.pl/dla-mediow/">'), 'próba: noindex i canonical'); ok(!/licznik\.js|cloudflareinsights/.test(h), 'próba: bez liczników'); ok(!fs.readFileSync('sitemap.xml', 'utf8').includes('/proba/'), 'próba poza sitemap'); }
  // treść
  for (const t of ['„Źródło: Ile Naprawdę, ilenaprawde.pl”', 'CC BY 4.0', 'także komercyjnie', 'Ceny sklepów, przewoźników i serwisów należą do nich', 'z nazwą źródła i datą', 'Nie ma ich w plikach do pobrania', 'także na stronach komercyjnych', 'Zostaw link „Sprawdź więcej na ilenaprawde.pl” i podpis pod ramką', 'nie to, co ktoś wpisuje', 'Bez prowizji', 'mailto:ilenaprawde@gmail.com']) ok(h.includes(t), 'zostało: ' + t);
  for (const t of ['5 zasad Ile Naprawdę', 'Skąd mamy liczby?', 'Wigilia 2026 w liczbach', 'undefined', 'NaN']) ok(!h.includes(t), 'nie ma: ' + t);
  ok((h.match(/Zasady cytowania i licencja/g) || []).length === 1, 'zasady raz');
  // kotwice używane gdziekolwiek (strona, plany i dokumenty fabryki, gdy jest obok)
  const uz = new Set(), szukaj = (d, re) => { if (!fs.existsSync(d)) return; for (const e of fs.readdirSync(d, { withFileTypes: true })) { if (/^(\.git|node_modules|img|fonts|thumbs|pobrane)$/.test(e.name)) continue; const p = path.join(d, e.name); if (e.isDirectory()) szukaj(p, re); else if (re.test(e.name)) for (const m of fs.readFileSync(p, 'utf8').matchAll(/dla-mediow\/(?:\?[^#"'\s)<]*)?#([a-z]+)/g)) uz.add(m[1]); } };
  szukaj('.', /\.(html|js|json|txt)$/); ['plan', 'docs', 'silnik', 'raporty'].forEach(d => szukaj('../fabryka/' + d, /\.(md|json|js|py)$/));
  for (const k of uz) ok(k in M.KOTWICE, `kotwica #${k} jest w użyciu, a nie ma jej w KOTWICE`);
  [...zywa.matchAll(/<(?:h2|h3|section)[^>]*\bid="([^"]+)"/g)].map(m => m[1]).filter(k => !['dmw', 'wybor', 'dmn-hz'].includes(k)).forEach(k => ok(k in M.KOTWICE, `dawna kotwica #${k} ma swoją część`));
  const p = await T.nowy(), wid = () => p.evaluate(() => ({ cz: [...document.querySelectorAll('.dmn-cz')].filter(e => e.offsetParent).map(e => e.id).join(), kaf: !!document.querySelector('.dmn-kaf').offsetParent }));
  for (const [w, wys] of [[375, 667], [360, 640], [320, 667]]) { await p.setViewportSize({ width: w, height: wys }); await p.idz(A);
    const K = await p.evaluate(() => [...document.querySelectorAll('.dmn-kaf')].map(e => { const r = e.getBoundingClientRect(); return [Math.round(r.top), Math.round(r.bottom), Math.round(r.height)]; }));
    ok(K.length === 4 && K.every(k => k[2] >= 44 && k[0] > 0) && (w < 360 || K[3][1] <= wys), `${w} × ${wys}: 4 kafelki na pierwszym ekranie`, K);
    for (const c of ['', ...M.CZESCI]) { await p.idz(A + '#' + c); ok(await p.evaluate(() => document.documentElement.scrollWidth) <= w, `${w} px #${c}: bez przewijania w bok`); } }
  await p.setViewportSize({ width: 375, height: 667 });
  for (const q of ['', '?z=mail']) for (const [k, cz] of Object.entries(M.KOTWICE)) { await p.idz(A + q + '#' + k); const s = await wid(); ok(cz === 'zasady' ? s.kaf && !s.cz : s.cz === cz && !s.kaf, `${q}#${k} → ${cz}`, s);
    const y = await p.evaluate(k => { const e = document.getElementById(k); return e ? Math.round(e.getBoundingClientRect().top) : null; }, k); if (y !== null) ok(y > -5 && y < 640, `#${k}: widać od razu`, y);
    if (k === 'cytowanie') ok(await p.evaluate(() => document.getElementById('cytowanie').open), '#cytowanie: rozwinięte'); }
  await p.idz(A + '#portal=podlaskie'); ok((await wid()).cz === 'portal' && await p.inputValue('#ro-w') === 'podlaskie', '#portal=podlaskie wybiera województwo');
  for (const [h, w, m] of [['podlaskie/bialystok-okolice', 'podlaskie', /^bialystok(-okolice)?$/], ['podlaskie/lomza', 'podlaskie', /^lomza(-okolice)?$/], ['slaskie/atlantyda', 'slaskie', /^$/]]) { await p.idz(A + '#portal=' + h); await p.waitForFunction(() => document.querySelectorAll('#ro-m option').length > 1); await p.waitForTimeout(200);
    const r = [await p.inputValue('#ro-w'), await p.inputValue('#ro-m'), await p.inputValue('#kod-okolica')]; ok((await wid()).cz === 'portal' && r[0] === w && m.test(r[1]) && r[2].includes('/osadz/okolica/' + w + '/' + (r[1] ? '?miasto=' + r[1] : '"')), '#portal=' + h + ' otwiera kod dla miasta', r); }
  for (let i = 0; i < 6; i++) { await p.goto('about:blank'); await p.idz(A + '#portal=podlaskie/bialystok-okolice'); await p.waitForTimeout(1200); const f = p.frames().find(x => /osadz\/okolica/.test(x.url())), h = f ? await f.textContent('h1') : ''; ok(/Białystok/.test(h), 'podgląd ramki pokazuje miasto z linku', h); }
  await p.idz(A + '#okolica=slaskie'); ok((await wid()).cz === 'portal' && await p.inputValue('#ro-w') === 'slaskie', 'link ze strony województwa (#okolica=slaskie)');
  await p.idz(A + '#cos-innego'); ok((await wid()).kaf, 'nieznana kotwica → kafelki');
  // klik i Wstecz
  await p.idz(A + '?z=mail');
  for (const c of M.CZESCI) { await p.click(`.dmn-kaf[href="#${c}"]`); await p.waitForTimeout(80); let s = await wid(); ok(s.cz === c && !s.kaf && p.url().endsWith('#' + c) && /z=mail/.test(p.url()), 'klik: ' + c, s); const y = await p.evaluate(c => document.querySelector('#' + c + ' h2').getBoundingClientRect().top, c); ok(y > 40 && y < 300, 'klik: nagłówek części na górze ekranu', y);
    await p.goBack(); await p.waitForTimeout(80); s = await wid(); ok(s.kaf && !s.cz, 'Wstecz → kafelki', s); await p.goForward(); await p.waitForTimeout(80); ok((await wid()).cz === c, 'Dalej → ' + c); await p.click(`#${c} .dmn-wr`); await p.waitForTimeout(80); ok((await wid()).kaf, 'Wróć do wyboru'); }
  // kalendarz: 3 + reszta
  await p.idz(A + '#kalendarz'); const kal = await p.evaluate(() => { const d = document.querySelector('#kalendarz ~ details'), n = document.querySelectorAll('#kalendarz ~ .dmn-zm > li').length; return { n, r: d ? d.querySelectorAll('li').length : 0, t: d ? d.querySelector('summary').textContent : '' }; });
  ok(kal.n <= 3 && (!kal.r || (kal.n === 3 && kal.t === `Pokaż wszystkie (${kal.n + kal.r})`)), 'kalendarz: 3 najważniejsze + reszta zwinięta', kal);
  // kalkulatory: kod = generator
  await p.idz(A + '#kalkulator'); const KK = okno.ILE.KALK.filter(c => !c.bezListy), zle = [], odk = t => t.replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&amp;/g, '&');
  const kodS = id => odk(new RegExp(`<textarea id="kod-${id}"[^>]*>([^<]*)<`).exec(fs.readFileSync(`kalkulatory/${id}/index.html`, 'utf8'))[1]);   // ten sam kod co pod „Wklej u siebie” na stronie kalkulatora
  ok(!(await p.isVisible('#kod-kalk')), 'kod zwinięty'); ok(await p.isVisible('[data-kod="kod-kalk"]'), 'widać „Kopiuj kod”');
  for (const c of KK) { await p.selectOption('#kk-w', c.id); if (await p.inputValue('#kod-kalk') !== kodS(c.id)) zle.push(c.id); } ok(!zle.length, `kod ${KK.length} kalkulatorów = kod na stronie kalkulatora`, zle);
  await p.click('[data-kod="kod-kalk"]'); ok(await p.evaluate(() => navigator.clipboard.readText()) === kodS(KK[KK.length - 1].id), '„Kopiuj kod” kopiuje kod wybranego kalkulatora'); ok((await p.getAttribute('#kk-p', 'src')).includes(`/osadz/${KK[KK.length - 1].id}/`), 'podgląd = wybrany');
  ok(await p.evaluate(() => document.querySelectorAll('#lista a').length) === KK.length, 'lista: wszystkie kalkulatory');
  await p.idz(A + '#portal'); ok(!(await p.isVisible('#kod-okolica')), 'ramka: kod zwinięty'); const w0 = await p.evaluate(() => document.querySelector('.dmn-okno.ram').offsetHeight); await p.click('button.dmn-cale'); ok(await p.evaluate(() => document.querySelector('.dmn-okno.ram').offsetHeight) > w0, '„Pokaż całą ramkę” rozwija');
  // pytanie: wysyłka (sieć zablokowana – sprawdzamy treść) i puste pole
  await p.idz(A + '#pytanie'); await p.click('#bwyl'); ok(/Napisz, co mamy/.test(await p.textContent('#mwyl')), 'puste pytanie → podpowiedź'); await p.fill('#twyl', 'Próba testu'); await p.click('#bwyl'); await p.waitForTimeout(150); ok(T.wyslane.some(u => /zgloszenie/.test(u) && /"rodzaj":"pomysl"/.test(u) && /"id":"dla-mediow"/.test(u)), 'pytanie idzie do Workera jak dotąd');
  await p.setViewportSize({ width: 1280, height: 800 }); await p.idz(A + '#pytanie'); const pole = await p.evaluate(() => { const a = document.querySelector('#twyl').getBoundingClientRect(), b = document.querySelector('label[for=twyl]').getBoundingClientRect(); return [a.width, a.height, a.top - b.bottom]; }); ok(pole[0] >= 500 && pole[1] >= 100 && pole[2] >= 0, '1280 px: duże pole pod podpisem', pole);
  ok(Object.keys(await p.ls()).filter(k => k !== 'ile_test').length === 0, 'nic w pamięci przeglądarki', await p.ls()); ok(!p.bledyJs.length, 'bez błędów JS', p.bledyJs);
  { const c = await p.context().browser().newContext({ javaScriptEnabled: false, viewport: { width: 375, height: 667 } }), q = await c.newPage(); await q.route('**/*', r => r.request().url().startsWith(B) ? r.continue() : r.abort()); await q.goto(B + A);
    for (const s of ['#tematy h2', '#kalendarz', '#ro-w', '#kk-w', '#lista summary', '#twyl', '#cytowanie summary']) ok(await q.isVisible(s), 'bez JavaScriptu widać: ' + s); await c.close(); }
  await T.koniec('test_media');
})().catch(e => { console.log('BŁĄD testu:', e); process.exit(1); });
