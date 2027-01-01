#!/usr/bin/env node
// Ile Naprawdę – N409: „W okolicy” otwiera się od razu na województwie, które człowiek wcześniej SAM wybrał. Po budowie: node test_powrot.js
// Prawdziwe klikanie na telefonie: bez wyboru nic się nie zapisuje i widać całą Polskę; wybór → następne wejście z menu od razu na liście województwa (razem z ?z= i dniami);
// miasto, karta, #polska albo inne województwo w adresie wygrywa i niczego nie nadpisuje; „Zmień województwo” i „Cała Polska” widoczne bez przewijania; zepsuty zapis = zwykła strona.
'use strict';
(async () => {
  if (JSON.parse(require('fs').readFileSync('dane/w_okolicy.json', 'utf8')).wlaczone !== true) { console.log('W okolicy – powrót: widok wyłączony (dane/w_okolicy.json), test pominięty'); return; }
  const { nowy, ok, koniec, wyslane } = await require('./test_serwer.js')(), K = 'ile_weekend_woj_v1';
  const p = await nowy(), gdzie = () => p.evaluate(() => location.pathname + location.hash), wejdz = async u => { await p.idz(u); await p.waitForTimeout(450); return gdzie(); };
  let g = await wejdz('/weekend/'); ok(g === '/weekend/', 'pierwszy raz: cała Polska', g); ok(!Object.keys(await p.ls()).length, 'samo wejście nic nie zapisuje', await p.ls());
  g = await wejdz('/weekend/lubelskie/'); ok(!(await p.ls())[K], 'wejście z Google na województwo też nic nie zapisuje', await p.ls());
  await wejdz('/weekend/'); if (await p.locator('#mk').count()) await p.selectOption('#we-woj', 'podlaskie'); else { if (await p.locator('#ol-mp').count()) await p.click('#ol-mp summary'); await p.click('.mp a[data-w=podlaskie]'); } await p.waitForURL('**/weekend/podlaskie/**'); ok((await p.ls())[K] === 'podlaskie', 'wybór na mapie zapamiętany', await p.ls());
  await p.idz('/'); await p.click('.menu a[href="/weekend/"], nav a[href="/weekend/"]'); await p.waitForURL('**/weekend/podlaskie/**'); await p.waitForTimeout(300);
  const s = await p.evaluate(() => { const w = e => { if (!e) return null; const r = e.getBoundingClientRect(); return e.offsetParent && r.top >= 0 && r.bottom <= innerHeight && r.height >= 44 && r.right <= innerWidth ? e.innerText.trim() : 'niewidoczne ' + JSON.stringify(r); };
    return { h1: document.querySelector('h1').innerText, pl: w(document.getElementById('ol-pl')), zm: document.getElementById('mk') ? (w(document.getElementById('we-woj')).startsWith('niewidoczne') ? 'lista niewidoczna' : 'Zmień województwo') : w([...document.querySelectorAll('summary')].find(e => /Zmień województwo/.test(e.innerText))), vis: getComputedStyle(document.documentElement).visibility, n: document.querySelectorAll('.ok-k,.we-k,[data-dni]').length, akt: [...document.querySelectorAll('[aria-current=page]')].map(e => e.innerText.trim()).join() }; });
  ok(/podlaski/.test(s.h1) && s.vis === 'visible' && s.n > 0, 'z menu od razu lista podlaskiego', s); ok(s.pl === 'Cała Polska' || await p.locator('#mk').count() > 0 && await p.locator('#we-woj option[value=polska]').count() === 1, '„Cała Polska” widoczna bez przewijania, 44 px', s.pl); ok(/Zmień województwo/.test(s.zm), '„Zmień województwo” widoczne bez przewijania', s.zm); ok(/W okolicy/.test(s.akt), 'menu podświetla „W okolicy”', s.akt);
  await p.goBack(); await p.waitForTimeout(300); ok(new URL(p.url()).pathname === '/', '„Wstecz” wraca do strony głównej (bez pętli)', p.url());
  await p.idz('/weekend/podlaskie/'); if (await p.locator('#mk').count()) await p.selectOption('#we-woj', 'polska'); else await p.click('#ol-pl'); await p.waitForTimeout(450); g = await gdzie(); ok(/^\/weekend\/(#.*polska)?$/.test(g), '„Cała Polska” pokazuje całą Polskę', g); g = await wejdz('/weekend/'); ok(g === '/weekend/', 'wybór „Cała Polska” też jest zapamiętany – następnym razem cała Polska', g);
  if (await p.locator('#mk').count()) await p.selectOption('#we-woj', 'podlaskie'); else { if (await p.locator('#ol-mp').count()) await p.click('#ol-mp summary'); await p.click('.mp a[data-w=podlaskie]'); } await p.waitForURL('**/weekend/podlaskie/**');
  g = await wejdz('/w-tygodniu/'); ok(/^\/(w-tygodniu|weekend)\/podlaskie\//.test(g), 'stary adres /w-tygodniu/ też otwiera wybrane województwo', g);
  await wejdz('/weekend/?z=film#dni=weekend'); ok(/\/weekend\/podlaskie\/\?z=film/.test(p.url()) && /dni=weekend/.test(p.url()), 'znacznik wejścia i dni przechodzą dalej', p.url());
  g = await wejdz('/weekend/lubelskie/'); ok(g.startsWith('/weekend/lubelskie/') && (await p.ls())[K] === 'podlaskie', 'link do innego województwa wygrywa i nie zmienia wyboru', g);
  g = await wejdz('/weekend/lubelskie/#miasto=lublin'); ok(g.startsWith('/weekend/lubelskie/') && await p.evaluate(() => document.getElementById('we-msc').value) === 'lublin', 'link z miastem wygrywa', g);
  g = await wejdz('/weekend/#miasto=lublin'); ok(!g.includes('podlaskie'), 'miasto w adresie całej Polski wygrywa', g);
  g = await wejdz('/weekend/#polska'); ok(g.startsWith('/weekend/#'), '#polska wygrywa', g); if (await p.locator('#ol-cz').count()) { g = await wejdz('/weekend/#wszystkie'); ok(g === '/weekend/#wszystkie', '#wszystkie wygrywa', g); }
  await p.idz('/weekend/podlaskie/'); if (!await p.locator('#mk').count()) await p.click('summary:has-text("Zmień województwo")'); await p.selectOption('#we-woj', 'lubelskie'); await p.waitForURL('**/weekend/lubelskie/**'); g = await wejdz('/weekend/'); ok(g.startsWith('/weekend/lubelskie/'), 'po zmianie otwiera się nowe województwo', g);
  await p.evaluate(k => localStorage.setItem(k, '../<img src=x onerror=alert(1)>'), K); g = await wejdz('/weekend/'); ok(g === '/weekend/', 'zepsuty zapis = zwykła strona', g);
  ok(!p.bledyJs.length, 'bez błędów JS', p.bledyJs);
  await koniec('W okolicy – powrót na wybrane województwo');
})();
