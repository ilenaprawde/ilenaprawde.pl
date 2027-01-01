#!/usr/bin/env node
// Ile Naprawdę – N332 (druga opinia zewnętrzna, decyzja Pawła 15.12.2026): CZYTELNOŚĆ NA TELEFONIE 375 × 667. Uruchom po `node zbuduj.js`:
//   node test_czytelnosc.js [--lista]      (Playwright; kod wyjścia 1 = błąd)
// Na wybranych stronach (główna, kategorie, kalkulatory, oszczędności, okazje, moje rachunki, ceny, odcinki, jak liczymy):
//   1) ŻADEN widoczny tekst poniżej 13 px;
//   2) tekst główny (akapit, punkt listy, odpowiedź FAQ, zdanie wyniku – element z własnym tekstem ≥ 25 znaków) ≥ 16 px, poza tekstem
//      pomocniczym (dopiski pod kwotą, „Normalna cena…”, okruszki, stopka, źródła, wzór, podpisy – lista POMOC niżej) – ten ≥ 13 px;
//   3) przyciski i obszary dotyku (button, .cta, pola, chipy, „Udostępnij”, linki w stopce, kafelki) ≥ 44 px wysokości;
//      linki w środku zdania są wyjęte (jak w WCAG 2.5.8).
'use strict';
const fs = require('fs'), path = require('path'), http = require('http');
const KOR = __dirname, LISTA = process.argv.includes('--lista');
const STRONY = ['/', '/kalkulatory/', '/kategoria/prad/', '/kalkulatory/garaz/', '/kalkulatory/wigilia/', '/kalkulatory/promocja-start/', '/oszczednosci/', '/okazje/', '/weekend/', '/weekend/podlaskie/', '/weekend/bialystok/', '/w-tygodniu/mazowieckie/', '/w-tygodniu/podlaskie/', ...(require('./strony_weekend.js').OKOL() ? [] : ['/proba/w-okolicy/', '/proba/w-okolicy/mazowieckie/', '/proba/okazje/']),   // N399
  '/moje-rachunki/', '/o-nas/', '/ceny/', '/ceny/?q=mleko', '/ceny/?q=xyz', '/ceny/?widok=az', '/ceny/?widok=az&q=mas', '/odcinki/', '/jak-liczymy/', '/raporty/', '/raporty/bilety-miesieczne-2027-01/', '/dla-mediow/', ...(() => { const M = require('./strony_media.js'), a = M.WL() ? '/dla-mediow/' : '/proba/dla-mediow/'; return (M.WL() ? [] : [a]).concat(M.CZESCI.map(c => a + '?cz=' + c + '#' + c)); })(),
  ...(() => { const S = require('./strony_porzadek.js'), j = (S.WL.jak() ? '' : '/proba') + '/jak-liczymy/', r = (S.WL.raporty() ? '' : '/proba') + '/raporty/bilety-miesieczne-2027-01/', o = (S.WL.odcinki() ? '' : '/proba') + '/odcinki/'; return [j, ...S.JAK_CZESCI.map(c => `${j}?cz=${c}#${c}`), r, r + '?m=1#krakow', r + '?m=2#rph5', o, o + '?w=1#wszystkie', o + '?w=2#temat=prad']; })(),   // N412
  ...(() => { const S = require('./strony_zwarte.js'), z = require('./strony_okolica.js').NOWY() ? '' : '/proba', p = (S.WL.pizza() ? '' : '/proba') + '/promocje-pizza/', a = (S.WL.abonamenty() ? '' : '/proba') + '/abonamenty/'; return [z + '/weekend/', z + '/weekend/?a=1#wszystkie', z + '/weekend/podlaskie/', z + '/weekend/mazowieckie/', p, p + '?a=1#pz-dominos', p + '?a=2#pz-inne', p + '?a=3#wszystkie', p + '?a=4#faq', a, a + '?a=1#wszystkie', a + '?a=2#metoda', a + '?a=3#ab-virgin-s']; })(),   // N413
  ...require('./uklad_dane.js').PROBA.map(id => `/proba/${id}/`), ...require('./uklad_dane.js').NOWY_UKLAD.map(id => `/kalkulatory/${id}/`)];   // N364: raporty i /dla-mediow/   // N343: „Szukaj ceny” z wynikami i bez wyniku; N343c: widok A–Z (pełny i zawężony)
// tekst pomocniczy (≥ 13 px): selektory przodków
const POMOC = ['small', '.small', '.maly', 'sup', 'sub', 'nav.okr', '.okr', 'footer', '.pstop', '.stopka', 'time', '.fh', '.zrl', '.pinf', '.licz', '.zf-f', '.zf-dz',
  '.gl-ok-d', '.kat-p', '.kat-ile', '.kat-s', '.oc-nr', '.oc-kalk', '.ul-t', '.znak', '.zap-obr', '.mono', '.mono-s', '.przyk', '.zrodla', '.wzor', '.zr', '.kod',
  '.ok-pd', '.rk-p', '.rk-zal', '.ok-norm', '.ok-pot', '.tabela', 'table', '.paragon', '.rach', '.pyt', '.bsub', '.gl-nota', '.cz-kafs', '.ul-i', '.rk-gh', 'details:not([open]) > *:not(summary)', '.tik', 'label'];
const DOTYK = 'button, .cta, input:not([type=hidden]), select, textarea, summary, .chip, .kchips button, .obr, .film3, .kt, .oc-btn a, .czs-r, .czs-wsz, .stopka a, .menu a, nav[aria-label="Menu"] a';
(async () => {
  let chromium; try { ({ chromium } = require('playwright')); } catch (e) { console.log('test_czytelnosc: brak modułu playwright – pominięty'); return; }
  const MIME = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.svg': 'image/svg+xml', '.png': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp', '.woff2': 'font/woff2' };
  const srv = http.createServer((q, r) => { let f = path.join(KOR, decodeURIComponent(q.url.split('?')[0])); if (!f.startsWith(KOR)) { r.writeHead(403).end(); return; }
    if (fs.existsSync(f) && fs.statSync(f).isDirectory()) f = path.join(f, 'index.html'); if (!fs.existsSync(f)) { r.writeHead(404).end(); return; }
    r.writeHead(200, { 'content-type': MIME[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(r); });
  await new Promise(r => srv.listen(0, '127.0.0.1', r));
  const B = `http://127.0.0.1:${srv.address().port}`;
  const b = await chromium.launch(), ctx = await b.newContext({ viewport: { width: 375, height: 667 }, isMobile: true, hasTouch: true, reducedMotion: 'reduce' });
  await ctx.route('**/*', r => r.request().url().startsWith(B) ? r.continue() : r.abort());
  const p = await ctx.newPage();
  const bledy = [];
  for (const u of STRONY) {
    if (!fs.existsSync(path.join(KOR, u.split('?')[0], 'index.html'))) { bledy.push(`${u}: brak strony (zbuduj)`); continue; }
    await p.goto(B + u + (u.includes('?') ? '&' : '?') + 'test=1', { waitUntil: 'load' }); await p.waitForTimeout(250);
    const w = await p.evaluate(([POMOC, DOTYK]) => {
      const out = { male: [], glowny: [], dotyk: [] }, pom = POMOC.join(',');
      const widac = e => { const r = e.getBoundingClientRect(), s = getComputedStyle(e); return r.width > 0 && r.height > 0 && s.visibility !== 'hidden' && s.display !== 'none' && !e.closest('[hidden],[aria-hidden="true"]'); };
      const opis = e => (e.parentElement ? e.parentElement.tagName.toLowerCase() + (e.parentElement.classList.length ? "." + [...e.parentElement.classList].join(".") : "") + ">" : "") + e.tagName.toLowerCase() + (e.id ? '#' + e.id : '') + (e.classList.length ? '.' + [...e.classList].join('.') : '');
      for (const e of document.querySelectorAll('main *, header *, footer *, body > *, .pmw *')) {   // N359: także napisy w pasku menu (.pmw – poza header)
        if (/^(SCRIPT|STYLE|NOSCRIPT|OPTION|svg|path)$/i.test(e.tagName) || e.closest('svg')) continue;
        const own = [...e.childNodes].filter(n => n.nodeType === 3).map(n => n.textContent).join('').replace(/\s+/g, ' ').trim();
        if (!own || !widac(e)) continue;
        const fz = parseFloat(getComputedStyle(e).fontSize);
        if (fz < 12.95) out.male.push(`${opis(e)} ${fz}px „${own.slice(0, 40)}”`);
        else if (fz < 15.95 && own.length >= 25 && /^(P|LI|DD|SUMMARY|H1|H2|H3|BUTTON|A|EM|SPAN|B|LABEL)$/.test(e.tagName) && !e.closest(pom)
          && !(e.tagName === 'A' && e.parentElement && /^(P|LI)$/.test(e.parentElement.tagName) && e.parentElement.textContent.trim().length > own.length + 10))
          out.glowny.push(`${opis(e)} ${fz}px „${own.slice(0, 40)}”`);
      }
      for (const e of document.querySelectorAll(DOTYK)) {
        if (!widac(e) || e.closest('.kod, details:not([open]) > :not(summary)')) continue;
        const h = e.getBoundingClientRect().height;
        if (h < 43.5) out.dotyk.push(`${opis(e)} ${Math.round(h)}px „${(e.textContent || e.value || e.getAttribute('aria-label') || '').replace(/\s+/g, ' ').trim().slice(0, 30)}”`);
      }
      return out;
    }, [POMOC, DOTYK]);
    const uniq = a => [...new Set(a)];
    uniq(w.male).forEach(x => bledy.push(`${u}: tekst < 13 px – ${x}`));
    uniq(w.glowny).forEach(x => bledy.push(`${u}: tekst główny < 16 px – ${x}`));
    uniq(w.dotyk).forEach(x => bledy.push(`${u}: obszar dotyku < 44 px – ${x}`));
    if (LISTA) console.log(`  ${u}: małe ${w.male.length}, główny ${w.glowny.length}, dotyk ${w.dotyk.length}`);
  }
  await b.close(); srv.close();
  bledy.forEach(x => console.log('BŁĄD ' + x));
  console.log(`test_czytelnosc: ${STRONY.length} stron, błędów ${bledy.length}`);
  process.exit(bledy.length ? 1 : 0);
})();
