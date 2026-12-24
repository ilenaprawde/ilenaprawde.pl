#!/usr/bin/env node
// Ile Naprawdę – N403: wykres pod wynikiem zgadza się z wynikiem (LPG: słupki dawały 1179 zł, a wynik 1083 zł). Uruchom po `CI=true node zbuduj.js`:
//   node test_wykres.js            → „test_wykres: OK – 0 błędów”   (CZCIONKA="DejaVu Sans" = szeroka czcionka jak w Actions)
// 1) liczby (Node): kwota wyniku każdego kalkulatora z wykresem = jeden słupek albo różnica dwóch słupków (±1 zł; przy WYKRES.razy ±0,1 zł × razy),
//    dla wartości domyślnych i 80 losowych zestawów pól;
// 2) przeglądarka 375 / 360 / 320 px: słupki na stronie = ILE.wykres(), a wykres „opłaca się od…” ma znacznik „Ty: …”; podpisy mieszczą się w karcie i nie nachodzą na siebie.
'use strict';
const fs = require('fs'), path = require('path'), http = require('http'), KOR = __dirname;
global.window = global.window || {}; require('./dane.js'); const I = window.ILE;
let bl = 0, ile = 0; const ok = (w, co, det) => { ile++; if (!w) { bl++; if (bl <= 40) console.log(`BŁĄD: ${co}${det === undefined ? '' : ' – ' + JSON.stringify(det).slice(0, 300)}`); } };
// powody wyjątków muszą być prawdziwe i krótkie – nowy kalkulator bez wpisu musi się zgadzać
const WYJATKI = {
  // 12 potraw: catering nie ma kapusty z grochem i kutii, więc wykres porównuje te same 10 potraw – mówi o tym zdanie pod wynikiem, i to jego kwoty mają się zgadzać
  wigilia: (K, W) => kwoty(W.p),
  'podzial-abonamentu': (K) => [...K, ...K.map(k => k * 12)],   // „Każdy płaci 26,09 zł miesięcznie – nie mniej niż własny plan”, słupki rocznie
  // wynik „0,63 zł za sztukę” (najtańsze już wybrane), a słupki to koszt roczny = cena sztuki × zużycie
  opakowanie: (K, W, v) => /za sztukę/.test(W.b || W.a) || /za sztukę/.test([W.a, W.k, W.b].join(' ')) ? K.map(k => k * v.z) : K
};
let z = 7; const los = () => (z = (z * 16807) % 2147483647) / 2147483647;
const kwoty = t => [...String(t || '').matchAll(/(\d[\d\s\u00a0]*(?:,\d+)?)\s*zł/g)].map(m => I.num(m[1].replace(/[\s\u00a0]/g, '')));
const zestaw = c => Object.fromEntries(c.in.filter(x => !x.txt).map(x => [x.id, x.opt ? String(x.opt[Math.floor(los() * x.opt.length)][1]) : x.chk ? (los() < 0.5 ? '0' : '1') : (() => { const n = I.num(x.v), w = (n || 1) * (0.4 + los() * 1.6); return String(Number.isInteger(n) ? Math.max(1, Math.round(w)) : Math.round(w * 100) / 100).replace('.', ','); })()]));
const Z_WYKRESEM = [];
for (const c of I.KALK) {
  if (!c.sl) continue; let slup = 0;
  for (let i = 0; i <= 80; i++) {
    const s = i ? zestaw(c) : {}; let v, r; try { ({ v, r } = I.licz(c, s)); } catch (e) { continue; } if (!r || !r.l) continue;
    const S = I.wykres(c, r); if (S.length < 2) continue; slup++;
    const W = I.zdanie(c, r, v), K = typeof W.k === 'number' ? [Math.abs(W.k)] : kwoty([W.a, W.k, W.b].join(' ')); if (!K.length || !isFinite(K[0])) continue;
    const KW = WYJATKI[c.id] ? WYJATKI[c.id](K, W, v) : K, tolW = c.id === 'opakowanie' ? 0.006 * v.z : 0;
    const V = S.map(x => x.v), M = [...V, ...V.flatMap((a, j) => V.slice(j + 1).map(b => Math.abs(a - b)))], tol = Math.max(1.01, tolW, 0.1 * ((I.WYKRES[c.id] || {}).razy || 0));
    // wynik „za sztukę / na osobę” (promocje, dzielenie) – wystarczy, że zgadza się któraś kwota ze zdania; „wychodzi tak samo” = 0 zł różnicy
    ok(KW.some(k => M.some(m => Math.abs(m - k) <= tol)), `${c.id}: wykres nie zgadza się z wynikiem`, { pola: s, wynik: [W.a, W.k, W.b].join(' '), slupki: S.map(x => [x.a, Math.round(x.v * 100) / 100]) });
  }
  if (slup) Z_WYKRESEM.push(c.id);
}
const PROG = [...fs.readFileSync(path.join(KOR, 'nowy.js'), 'utf8').split('const PROG = {')[1].split('\n };')[0].matchAll(/^\s+'?([a-z0-9-]+)'?: \{ re:/gm)].map(m => m[1]);
ok(PROG.length >= 3, 'nowy.js – lista PROG', PROG);

const MIME = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.json': 'application/json', '.svg': 'image/svg+xml', '.png': 'image/png', '.woff2': 'font/woff2' };
const srv = http.createServer((q, r) => { let f = path.join(KOR, decodeURIComponent(q.url.split('?')[0])); if (fs.existsSync(f) && fs.statSync(f).isDirectory()) f = path.join(f, 'index.html');
  if (!f.startsWith(KOR) || !fs.existsSync(f)) { r.writeHead(404); return r.end(); } r.writeHead(200, { 'content-type': MIME[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(r); });
srv.listen(0, '127.0.0.1', async () => {
  const O = 'http://127.0.0.1:' + srv.address().port, b = await require('playwright').chromium.launch();
  for (const w of [375, 360, 320]) {
    const cx = await b.newContext({ viewport: { width: w, height: 700 }, isMobile: true, hasTouch: true, reducedMotion: 'reduce' }); await cx.route(u => u.host !== O.slice(7), r => r.abort());
    const p = await cx.newPage(); p.on('pageerror', e => ok(false, 'błąd skryptu', e.message));
    for (const id of new Set([...PROG, ...(w === 375 ? Z_WYKRESEM : ['lpg'])])) {
      const c = I.KALK.find(k => k.id === id); await p.goto(`${O}/kalkulatory/${id}/`); if (process.env.CZCIONKA) await p.addStyleTag({ content: `*{font-family:"${process.env.CZCIONKA}"!important}` }); await p.evaluate(() => document.fonts.ready); await p.waitForTimeout(120);
      const d = await p.evaluate(() => { const W = document.getElementById('wyk'), t = e => e.textContent.replace(/\s+/g, ' ').trim(), r = e => { const g = document.createRange(); g.selectNodeContents(e); const q = g.getBoundingClientRect(); return [q.left, q.top, q.right, q.bottom]; };
        const wid = e => !!e.offsetParent, P = [...W.querySelectorAll('.pasek')], K = W.getBoundingClientRect(), mp = W.querySelector('.mprog span'), my = W.querySelector('.mty span');
        return { wid: wid(W), K: [K.left, K.right], sl: P.map(e => t(e.querySelector('.op b'))), mp: mp && [t(mp), r(mp)], my: my && [t(my), r(my), wid(my)] }; });
      if (Z_WYKRESEM.includes(id) && d.wid) { const S = I.wykres(c, I.licz(c).r); ok(S.length === d.sl.length && S.every((x, i) => d.sl[i].startsWith(I.zlc(x.v).replace(/\s+/g, ' '))), `${id} – słupki na stronie inne niż ILE.wykres()`, [S.map(x => I.zlc(x.v)), d.sl]); }
      if (!PROG.includes(id)) continue;
      for (const [op, zm] of [['domyślnie', null], ['mało', '1'], ['dużo', '100']]) {
        let x = d; const pole = id === 'g12' ? 'pr' : id === 'opony' ? 'km' : 'n';
        if (zm) { await p.fill('#f_' + pole, id === 'opony' ? zm + '000' : zm); await p.waitForTimeout(60);
          x = await p.evaluate(() => { const t = e => e.textContent.replace(/\s+/g, ' ').trim(), r = e => { const g = document.createRange(); g.selectNodeContents(e); const q = g.getBoundingClientRect(); return [q.left, q.top, q.right, q.bottom]; }, W = document.getElementById('wyk'), K = W.getBoundingClientRect(), mp = W.querySelector('.mprog span'), my = W.querySelector('.mty span'); return { K: [K.left, K.right], mp: mp && [t(mp), r(mp)], my: my && [t(my), r(my), !!my.offsetParent] }; }); }
        ok(id === 'opony' ? /^opłaca się do /.test((x.mp || [''])[0]) : /^opłaca się od /.test((x.mp || [''])[0]), `${id} – „od” zamiast „do” (albo odwrotnie) przy progu`, x.mp);
        ok(x.my && x.my[2] && /^Ty: \d/.test(x.my[0]), `${id} ${w} px (${op}) – brak znacznika „Ty: …”`, x);
        if (x.my && x.mp) { const [a, q] = [x.mp[1], x.my[1]]; ok([a, q].every(e => e[0] >= x.K[0] - 1 && e[2] <= x.K[1] + 1), `${id} ${w} px (${op}) – podpis progu poza kartą`, x);
          ok(a[3] <= q[1] || q[3] <= a[1] || a[2] <= q[0] || q[2] <= a[0], `${id} ${w} px (${op}) – podpisy nachodzą na siebie`, x); }
      }
    }
    await cx.close();
  }
  await b.close(); srv.close();
  console.log(bl ? `test_wykres: ${bl} błędów (z ${ile} sprawdzeń)` : `test_wykres: OK – ${ile} sprawdzeń, wykresy: ${Z_WYKRESEM.length} ze słupkami, ${PROG.length} z progiem, 0 błędów`); process.exit(bl ? 1 : 0);
});
