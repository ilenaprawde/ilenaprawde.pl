// Klikana legenda mapy „W okolicy” (1.01.2027): rodzaj miejsca filtruje listę, zwykłe ceny i mapę naraz; kilka rodzajów, adres po „#”, „Wyczyść”. Użycie: node test_legenda.js [zrzut.png]
const { chromium } = require('playwright'), http = require('http'), fs = require('fs'), path = require('path');
const T = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json' }; let n = 0, zle = 0;
const ok = (w, o, x) => { n++; if (!w) { zle++; console.log('BŁĄD', o, x === undefined ? '' : JSON.stringify(x)); } };
const s = http.createServer((q, r) => { let p = decodeURIComponent(q.url.split('?')[0]); if (p.endsWith('/')) p += 'index.html'; try { const b = fs.readFileSync('.' + p); r.setHeader('content-type', T[path.extname(p)] || 'application/octet-stream'); r.end(b); } catch (e) { r.statusCode = 404; r.end(); } }).listen(0, async () => {
  const B = `http://localhost:${s.address().port}`, b = await chromium.launch();
  for (const [w, u] of [[1280, 'podlaskie/'], [375, 'mazowieckie/'], [1280, '']]) {
    const g = await b.newPage({ viewport: { width: w, height: 1000 } }), E = []; g.on('pageerror', e => E.push(e.message)); await g.route(/openfreemap/, r => /styles/.test(r.request().url()) ? r.fulfill({ contentType: 'application/json', body: '{"version":8,"sources":{},"layers":[]}' }) : r.abort());
    const st = () => g.evaluate(() => { const V = [...document.querySelectorAll('#we-l > li')].filter(x => !x.hidden && x.offsetParent), q = [...document.querySelectorAll('#mk-le button')]; return { g: [...new Set(V.map(x => x.dataset.g && x.classList.contains('zc-k') ? x.dataset.g : x.dataset.gr))].sort().join(), ile: document.getElementById('we-ile').textContent, wl: q.filter(x => x.getAttribute('aria-pressed') === 'true').map(x => x.dataset.g).sort().join(), ma: window.ILE_MAPKA.ile(), h: location.hash, czysc: !q.find(x => !x.dataset.g).hidden, z0: !document.getElementById('we-0f').hidden && document.querySelector('#we-0f p').textContent }; });
    const kl = async v => { await g.click(`#mk-le button[data-g="${v}"]`); await g.waitForTimeout(500); };
    await g.goto(B + '/weekend/' + u); await g.waitForTimeout(1500); const o = u + w, a = await st(); ok(!a.wl && !a.czysc && a.ma > 10, o + ': na starcie nic nie zaznaczone', a);
    await kl('lod'); const l = await st(); ok(l.g === 'lod' && l.wl === 'lod' && /miejsca=lod/.test(l.h) && l.ma > 0 && l.ma < a.ma && / z /.test(l.ile) && l.czysc, o + ': same lodowiska', l);
    await kl('bas'); const d = await st(); ok(d.g === 'bas,lod' && d.wl === 'bas,lod' && d.ma > l.ma, o + ': lodowiska i baseny', d);
    await g.click('#we-f [data-f=darmo]'); await g.waitForTimeout(500); const f = await st(); ok(f.wl === 'bas,lod' && f.ma <= d.ma && /^(lod|bas|bas,lod)?$/.test(f.g), o + ': razem z „Za darmo”', f);
    const ad = await g.evaluate(() => location.href); await g.goto('about:blank'); await g.goto(ad); await g.waitForTimeout(1500); const p = await st(); ok(p.wl === 'bas,lod' && p.g === f.g && p.ile === f.ile, o + ': link odtwarza wybór', [p, f]);
    await g.click('#we-f [data-f=darmo]'); await g.waitForTimeout(300); await kl('lod'); ok((await st()).g === 'bas', o + ': drugie kliknięcie zdejmuje');
    if (process.argv[2] && u && w > 900) await g.screenshot({ path: process.argv[2] });
    await kl(''); const k = await st(); ok(!k.wl && !k.czysc && k.ma === a.ma && k.ile.replace(/\D/g, '') === a.ile.replace(/\D/g, ''), o + ': „Wyczyść” przywraca wszystko', [a, k]);
    if (!u) { await g.click('#mk-le button[data-g="prz"]'); await g.waitForTimeout(500); const z = await st(); ok(z.ma > 0 && (z.g || z.z0 === 'Te miejsca są tylko na mapie.'), o + ': parki rozrywki', z); }
    // mapa przybliżona ręką człowieka → lista tylko z widocznej części; całość wraca
    { const g2 = await b.newPage({ viewport: { width: w, height: 1000 } }); g2.on('pageerror', e => E.push(e.message)); await g2.route(/openfreemap/, r => /styles/.test(r.request().url()) ? r.fulfill({ contentType: 'application/json', body: '{"version":8,"sources":{},"layers":[]}' }) : r.abort()); await g2.goto(B + '/weekend/podlaskie/'); await g2.waitForTimeout(2000);
      const mi = () => g2.evaluate(() => [...new Set([...document.querySelectorAll('#we-l > li')].filter(x => !x.hidden && x.offsetParent).map(x => x.dataset.miasto))].sort().join()), ru = (y, x, z) => g2.evaluate(q => { window.ILE_MAPKA.mapa.jumpTo({ center: [q[1], q[0]], zoom: q[2] }, { reczne: 1 }); }, [y, x, z]);
      const m0 = await mi(); await ru(53.13, 23.16, 11); await g2.waitForTimeout(1200); const m1 = await mi(); ok(/Suwałki/.test(m0) || m0.split(',').length > 3, o + ': na starcie całe województwo', m0); ok(/Białystok/.test(m1) && !/Suwałki|Augustów|Łomża/.test(m1), o + ': przybliżony Białystok – tylko Białystok', m1);
      const t1 = await g2.evaluate(() => [document.getElementById('we-wid').hidden, document.getElementById('we-ile').textContent]); ok(!t1[0] && / z /.test(t1[1]), o + ': dopisek o widocznej części', t1);
      await g2.click('#we-f [data-f=darmo]'); await g2.waitForTimeout(700); ok(await g2.evaluate(() => window.ILE_MAPKA.mapa.getZoom()) > 10.5 && !/Suwałki/.test(await mi()), o + ': filtr nie przesuwa przybliżonej mapy');
      await g2.click('#we-f [data-f=darmo]'); await g2.click('#we-wid button'); await g2.waitForTimeout(1200); ok((await mi()) === m0 && await g2.evaluate(() => document.getElementById('we-wid').hidden && window.ILE_MAPKA.mapa.getZoom() < 10), o + ': „Pokaż całą mapę”', await mi()); await g2.close(); }
    ok(!E.length, o + ': błędy skryptu', E); await g.close();
  }
  console.log(`test_legenda: ${n} sprawdzeń, błędów ${zle}`); await b.close(); s.close(); process.exit(zle ? 1 : 0);
});
