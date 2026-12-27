#!/usr/bin/env node
// Ile Naprawdę – N409: gwiazdka z liczbami i „Udostępnij” z wynikiem nadawcy (liczby.js, app.js). Po budowie: node test_liczby.js
// Prawdziwe klikanie na telefonie 375 × 667: co jest w pamięci, co w adresie, co wychodzi do sieci. Kod wyjścia 1 = błąd.
'use strict';
global.window = {}; require('./dane.js'); const I = global.window.ILE, L = require('./liczby.js'), K = id => I.KALK.find(c => c.id === id);
(async () => {
  const { B, nowy, ok, koniec, wyslane } = await require('./test_serwer.js')();
  // ---------- sprawdzanie wartości (bez przeglądarki) ----------
  const sto = K('sto-km'), zle = ['-5', 'abc', '1e9', '<b>1</b>', '9999999999', '5;alert(1)', '1,2,3', 'NaN', '', '   ', '0x10', '%00', '1'.repeat(30)];
  zle.forEach(w => ok(L.sprawdz(sto, 'sp', w) === null, `zła liczba odrzucona: „${w.slice(0, 20)}”`));
  ok(L.sprawdz(sto, 'sp', '8.2') === '8,2' && L.sprawdz(sto, 'sp', '8,25') === '8,25', 'kropka i przecinek'); ok(L.sprawdz(sto, 'pal', '2') === '2' && L.sprawdz(sto, 'pal', '7') === null, 'przyciski: tylko opcja z listy'); ok(L.sprawdz(sto, 'nieznane', '1') === null, 'nieznane pole');
  const cj = K('cena-jednostkowa'), txt = cj.in.find(x => x.txt); if (txt) ['<img src=x onerror=alert(1)>', 'wejdz na zla-strona.pl', 'http://x', 'a"b', "a'b", 'a&b'].forEach(w => ok(L.sprawdz(cj, txt.id, w) === null, 'nazwa odrzucona: ' + w));
  ok(L.zestaw(I, K('farelka'), { h: '30' }) === null, 'zestaw bez sensu (30 godzin na dobę) odrzucony'); ok(L.zestaw(I, sto, { sp: '8,2', km: 'x' }) === null, 'jedno złe pole = cały zestaw odrzucony');
  ok(L.lista('Lampki|27,7|1|6|0') && !L.lista('<b>|1|1|1|0') && !L.lista('a|1|1|30|0') && !L.lista('a|1|1'), 'lista lampek sprawdzana');
  ok(L.zAdresu(sto, '#wynik=1&sp=8&obce=1') === null, 'obce pole w wysłanym linku = odrzucony');
  // wszystkie kalkulatory: każde pole w drodze przez adres wraca takie samo
  for (const c of I.KALK) { const v = {}; c.in.forEach(x => { v[x.id] = String(x.v); }); const dobre = Object.fromEntries(Object.entries(v).filter(([k, w]) => L.sprawdz(c, k, w) != null)), H = L.zAdresu(c, L.doAdresu({ v: dobre })), s = H && L.zestaw(I, c, H.v);
    ok(s && Object.keys(dobre).every(k => c.in.find(x => x.id === k).txt || c.in.find(x => x.id === k).opt ? s[k] === dobre[k] : s[k] === '' ? dobre[k] === '' : I.num(s[k]) === I.num(dobre[k])), `${c.id}: liczby domyślne przechodzą przez adres`, [dobre, s]); }

  const p = await nowy();
  const wpisz = (id, w) => p.evaluate(([id, w]) => { const e = document.getElementById('f_' + id); e.focus(); e.value = w; e.dispatchEvent(new Event('input', { bubbles: true })); e.blur(); }, [id, w]);
  const pole = id => p.evaluate(id => document.getElementById('f_' + id).value, id), tekst = s => p.evaluate(s => { const e = document.querySelector(s); return e && e.offsetParent ? e.innerText.replace(/\s+/g, ' ') : ''; }, s), kw = () => p.evaluate(() => document.getElementById('kw').textContent);
  const czek = () => p.waitForTimeout(80);
  // ---------- 8. gwiazdka ----------
  for (const id of ['sto-km', 'czajnik']) {   // nowy i dawny układ
    const c = K(id), P1 = id === 'sto-km' ? 'sp' : 'l', AUTO = id === 'sto-km' ? 'pb' : 'p', T = t => `${id}: ${t}`;
    await p.evaluate(() => localStorage.clear()).catch(() => {}); await p.idz(`/kalkulatory/${id}/`); const przed = await kw();
    ok(!(await tekst('#lz-z')) && !(await tekst('#lz-g')), T('bez zmian w polach – żadnego dodatkowego napisu'));
    await wpisz(P1, '3,4'); await czek();
    ok(!Object.keys(await p.ls()).length, T('wpisanie liczby bez kliknięcia nic nie zapisuje'), await p.ls()); ok(/Zapamiętaj moje liczby.*w tym telefonie/i.test(await tekst('#lz-z')), T('przycisk z napisem „w tym telefonie”'), await tekst('#lz-z'));
    const po = await kw(); await p.click('#ul-gw'); await czek(); let z = JSON.parse((await p.ls()).ile_liczby_v1 || '{}');
    ok(z[id] && JSON.stringify(z[id].v) === JSON.stringify({ [P1]: '3,4' }), T('gwiazdka zapisuje TYLKO zmienione pole'), z); ok(/Zapamiętane w tym telefonie/.test(await tekst('#lz-z')), T('jasny napis po zapisie'), await tekst('#lz-z'));
    await p.idz(`/kalkulatory/${id}/`); ok(await pole(P1) === '3,4' && await kw() === po, T('po powrocie te same liczby i wynik'), [await pole(P1), await kw(), po]); ok(/zapamiętane w tym telefonie \d+\.\d+/.test(await tekst('#lz-z')), T('po powrocie widać, że to zapamiętane liczby'), await tekst('#lz-z'));
    ok(!(await p.evaluate(() => location.search + location.hash)).includes('3'), T('liczb nie ma w adresie'));
    // cena z automatu zmieniła się od zapisu: pole nietknięte ma dzisiejszą cenę, a liczba człowieka zostaje
    const nowa = '9,87', D = require('fs').readFileSync('dane.js', 'utf8') + `\n;window.ILE.KALK.find(c=>c.id==='${id}').in.find(x=>x.id==='${AUTO}').v='${nowa}';`;
    await p.context().route('**/dane.js*', r => r.fulfill({ contentType: 'text/javascript', body: D })); await p.idz(`/kalkulatory/${id}/`);
    ok(await pole(AUTO) === nowa && await pole(P1) === '3,4' && await kw() !== po, T('nietknięta cena = dzisiejsza cena z automatu, liczba człowieka zostaje'), [await pole(AUTO), await pole(P1)]); await p.context().unroute('**/dane.js*');
    // zmiana po zapisie → „nowe liczby”; samo wpisanie nie nadpisuje pamięci
    await p.idz(`/kalkulatory/${id}/`); await wpisz(P1, '4,5'); await czek(); ok(JSON.parse((await p.ls()).ile_liczby_v1)[id].v[P1] === '3,4', T('nowa liczba bez kliknięcia nie nadpisuje')); await p.click('#lz-z button'); await czek(); ok(JSON.parse((await p.ls()).ile_liczby_v1)[id].v[P1] === '4,5', T('„Zapamiętaj nowe liczby” nadpisuje'));
    await p.click('#lz-z button'); await czek(); z = await p.ls(); ok(!z.ile_liczby_v1 && z.ile_ulubione_v1 === JSON.stringify([id]) && /Usunięte/.test(await tekst('#lz-z')), T('„Usuń liczby” kasuje liczby, gwiazdka zostaje'), z);
    await p.idz(`/kalkulatory/${id}/`); ok(await kw() === przed, T('po usunięciu znów przykład'), [await kw(), przed]);
    await wpisz(P1, '3,4'); await czek(); await p.click('#lz-z button'); await czek(); await p.click('#ul-gw'); await czek(); ok(!Object.keys(await p.ls()).length, T('zdjęcie gwiazdki kasuje wszystko'), await p.ls());
  }
  await p.idz('/kalkulatory/sto-km/'); await wpisz('sp', '8,2'); await czek(); await p.click('#lz-z button'); await czek(); ok(/aria/.test('aria') && (await p.getAttribute('#ul-gw', 'aria-pressed')) === 'true', '„Zapamiętaj moje liczby” zapala gwiazdkę'); 
  await p.idz('/kalkulatory/sto-km/?sp=6,71&z=film'); ok(await pole('sp') === '6,71', 'liczby z adresu mają pierwszeństwo przed zapamiętanymi'); ok(/Wstaw moje|Zapamiętaj/.test(await tekst('#lz-z')), 'jest droga do własnych liczb', await tekst('#lz-z'));
  await p.idz('/kalkulatory/sto-km/'); await p.click('#rst'); await czek(); ok(await pole('sp') === sto.in.find(x => x.id === 'sp').v && /Wstaw moje zapamiętane/.test(await tekst('#lz-z')), '„Przywróć domyślne” → przykład i przycisk powrotu do swoich liczb', await tekst('#lz-z'));
  for (const s of ['{"sto-km":{"v":{"sp":"<img src=x onerror=alert(1)>"}}}', '{"sto-km":{"v":{"sp":"-3"}}}', '[]', 'zepsute', '{"sto-km":5}', '{"sto-km":{"v":{"sp":"8","h":"x"}}}']) { await p.evaluate(s => localStorage.setItem('ile_liczby_v1', s), s); await p.idz('/kalkulatory/sto-km/'); ok(await pole('sp') === sto.in.find(x => x.id === 'sp').v, 'zepsuta pamięć = zwykły przykład: ' + s.slice(0, 40)); }
  await p.evaluate(() => { localStorage.setItem('ile_ulubione_v1', '["sto-km"]'); localStorage.setItem('ile_liczby_v1', '{"sto-km":{"v":{"sp":"8,2"},"d":"2026-12-25"}}'); }); await p.idz('/kalkulatory/'); await p.click('#ul-wy'); ok(!(await p.ls()).ile_liczby_v1, '„Wyczyść” kasuje też liczby');
  // lampki: lista bez zapisu bez kliknięcia
  await p.evaluate(() => { localStorage.clear(); localStorage.setItem('ile_lampki_v1', 'Stare|5|1|6|0'); }); await p.idz('/kalkulatory/lampki/'); await p.evaluate(() => { const e = document.querySelector('.litem input[inputmode]'); e.value = '40'; e.dispatchEvent(new Event('input', { bubbles: true })); }); await czek();
  ok(!Object.keys(await p.ls()).length, 'lampki: nic nie zapisuje się bez kliknięcia (dawny zapis skasowany)', await p.ls()); const wl = await kw(); await p.click('#ul-gw'); await czek(); await p.idz('/kalkulatory/lampki/'); ok(await kw() === wl, 'lampki: gwiazdka pamięta listę', [await kw(), wl]);
  // ---------- 9. „Udostępnij” ----------
  await p.evaluate(() => localStorage.clear()); wyslane.length = 0;
  const link = async () => { await p.evaluate(() => navigator.clipboard.writeText('')); await p.click('#share'); for (let i = 0; i < 60; i++) { await p.waitForTimeout(100); const t = await p.evaluate(() => navigator.clipboard.readText()); if (t) return t.replace(/^https:\/\/ilenaprawde\.pl/, ''); } return ''; };
  await p.idz('/kalkulatory/sto-km/'); let u = await link(); ok(u && !u.includes('#'), 'bez zmian: zwykły link bez liczb', u);
  const nrU = (/^\/(\d+)/.exec(u) || [])[1]; ok(!nrU || I.ODCINKI.some(o => o.nr === +nrU && o.yt && Date.parse(o.pa) <= Date.now()), 'w linku nigdy numer filmu, który jeszcze nie wyszedł', u);
  await wpisz('sp', '8,2'); await wpisz('km', '22000'); await czek(); const mojKw = await kw(); ok(/Kto dostanie link, zobaczy Twoje liczby/.test(await tekst('#lz-u')), 'nadawca wie, że link pokaże jego liczby'); u = await link();
  ok(/^\/kalkulatory\/sto-km\/\?z=obraz#wynik=1&/.test(u), 'stały adres kalkulatora, liczby po „#”', u); ok(!/8[.,]2|22000/.test(u.split('#')[0]), 'przed „#” żadnych liczb'); ok([...new URLSearchParams(u.split('#')[1]).keys()].sort().join() === 'km,sp,wynik', 'tylko zmienione pola', u);
  const q = await nowy(); await q.idz(u); await q.waitForTimeout(150);
  const s = await q.evaluate(() => ({ kw: document.getElementById('kw').textContent, sp: document.getElementById('f_sp').value, od: document.getElementById('lz-g').innerText, y: document.getElementById('lz-g').getBoundingClientRect().bottom, a: location.href, n: localStorage.length, sw: document.documentElement.scrollWidth }));
  ok(s.kw === mojKw && s.sp === '8,2', 'odbiorca widzi wynik nadawcy', [s, mojKw]); ok(/od osoby, która to wysłała/.test(s.od) && s.y < 667, 'napis „od osoby, która to wysłała” na pierwszym ekranie', s); ok(!/8[.,]2|22000/.test(s.a) && s.n === 0 && s.sw <= 375, 'liczby zniknęły z paska adresu, nic nie zapisane', s);
  await q.reload(); await q.waitForTimeout(150); ok(await q.evaluate(() => document.getElementById('kw').textContent) === mojKw, 'odświeżenie karty zostawia wynik nadawcy');
  await q.click('#lz-g button'); await q.waitForTimeout(100); ok(await q.evaluate(() => document.getElementById('f_sp').value) === sto.in.find(x => x.id === 'sp').v && !(await q.evaluate(() => document.getElementById('lz-g').offsetParent)), '„Pokaż zwykły przykład” wraca do przykładu');
  await q.reload(); await q.waitForTimeout(150); ok(await q.evaluate(() => document.getElementById('f_sp').value) === sto.in.find(x => x.id === 'sp').v, 'po powrocie do przykładu odświeżenie nie przywraca cudzych liczb');
  ok(!wyslane.some(x => /8[.,]2(?!\d)|22000/.test(x.replace(/v=[0-9a-z]+/g, '').replace(/:\d+\//, '/'))), 'wpisanych liczb nie ma w żadnym żądaniu do sieci', wyslane.filter(x => /8[.,]2|22000/.test(x)).slice(0, 3));
  for (const h of ['sp=-5', 'sp=abc', 'sp=%3Cimg%20src%3Dx%20onerror%3Dalert(1)%3E', 'sp=8.2&obce=1', 'sp=99999999999', 'pal=9', 'sp=0']) { await q.idz('/kalkulatory/sto-km/?z=obraz#wynik=1&' + h); ok(await q.evaluate(() => document.getElementById('f_sp').value) === sto.in.find(x => x.id === 'sp').v || h === 'sp=0', 'zły link = zwykły przykład: ' + h); ok(!(await q.$('#cf img, #lz-g img')), 'nic nie wchodzi do strony jako HTML'); }
  await q.idz('/kalkulatory/farelka/#wynik=1&h=30'); ok(!(await q.evaluate(() => document.getElementById('lz-g').offsetParent)), 'liczby bez sensu – bez napisu o nadawcy');
  // przykład wstawiony i widok filmu przechodzą razem z nazwami
  if (await p.idz('/kalkulatory/opakowanie/').then(() => p.$('#przyklady button.w'))) { await p.click('#przyklady button.w'); await czek(); await wpisz('z', '100'); await czek(); const k1 = await kw(); u = await link(); await q.idz(u); await q.waitForTimeout(150); ok(await q.evaluate(() => document.getElementById('kw').textContent) === k1 && await q.evaluate(() => document.getElementById('zd').innerText) === await p.evaluate(() => document.getElementById('zd').innerText), 'wstawiony przykład: ten sam wynik i nazwy u odbiorcy', u); }
  await p.idz('/kalkulatory/pralka/?film=105'); await wpisz('tyg', '7'); await czek(); u = await link(); await q.idz(u); await q.waitForTimeout(150); ok(/film=105/.test(u) && /Zmywarka/.test(await q.evaluate(() => document.getElementById('h1').innerText)) && await q.evaluate(() => document.getElementById('f_tyg').value) === '7', 'widok filmu: odbiorca też widzi zmywarkę', u);
  await p.click('#ul-gw'); await czek(); await p.idz('/kalkulatory/pralka/'); ok(/Zmywarka/.test(await p.evaluate(() => document.getElementById('h1').innerText)) && await pole('tyg') === '7' && await pole('e') === '0,84', 'gwiazdka w widoku filmu pamięta zmywarkę');
  await q.idz('/kalkulatory/stopien/#k=1996&tn=22'); ok(await q.evaluate(() => document.getElementById('f_k').value) === '1996' && !(await q.evaluate(() => document.getElementById('lz-g').offsetParent)), 'liczby z „Moich rachunków” (#k=…) działają jak dotąd');
  // ---------- N428: auto czy bilet – parking wybiera człowiek, stare linki z polem pk działają dalej ----------
  { const A = K('auto-czy-bilet'), d = I.wartosciDomyslne(A), pal = d.km / 100 * d.sp * d.pb, sv = z => { const r = I.licz(A, z).r; return (/TAŃSZE/.test(r.sk) ? -1 : 1) * r.sv; }, bl = (a, b) => Math.abs(a - b) < 0.01, ID = '/kalkulatory/auto-czy-bilet/';
    ok(d.pkr === 0 && d.os === 1 && bl(sv(), (pal - d.bil) * 12), 'domyślnie bez parkingu i jedna osoba'); ok(bl(sv({ pkr: '1', ph: '5', pg: '8', pd: '20' }), (pal + 800 - d.bil) * 12), 'parking za godziny: 5 zł × 8 godzin × 20 dni');
    ok(bl(sv({ pkr: '2', pk: '300' }), (pal + 300 - d.bil) * 12), 'parking co miesiąc'); ok(bl(sv({ pk: '300', ph: '9' }), sv()), '„Nie płacę”: pola parkingu się nie liczą'); ok(bl(sv({ os: '2' }), (pal - 2 * d.bil) * 12), 'dwie osoby: dwa bilety, auto raz');
    for (const z of [{ os: '0' }, { os: '1,5' }, { os: '12' }, { pkr: '1', pg: '25' }, { pkr: '1', pd: '32' }]) ok(I.licz(A, z).r.sk === 'SPRAWDŹ DANE', 'zły wpis = prośba o poprawkę: ' + JSON.stringify(z));
    const stan = () => q.evaluate(() => ({ pkr: document.getElementById('f_pkr').value, pk: document.getElementById('f_pk').value, wid: !!document.getElementById('f_pk').offsetParent, on: document.querySelector('.chip[aria-pressed="true"][data-v="2"]') ? 1 : 0, kw: document.getElementById('kw').textContent, od: document.getElementById('lz-g').innerText })), kwP = I.zlc(sv({ pkr: '2', pk: '300' }));
    const norm = t => String(t).replace(/\s/g, ' ');
    for (const u of [ID + '?pk=300', ID + '?z=obraz#wynik=1&pk=300', ID + '?z=obraz#wynik=1&pkr=2&pk=300']) { await q.idz(u); await q.waitForTimeout(900); const s = await stan(); ok(s.pkr === '2' && s.pk === '300' && s.wid && s.on && norm(s.kw) === norm(kwP) && (!u.includes('#') || /od osoby/.test(s.od)), 'link z parkingiem 300 zł: ' + u, [s, kwP]); }
    await q.idz(ID + '#wynik=1&pk=0'); ok((await stan()).pkr === '0', 'stary link „parkuję za darmo” = „Nie płacę”');
    await q.evaluate(() => localStorage.setItem('ile_liczby_v1', '{"auto-czy-bilet":{"v":{"pk":"300"},"d":"2026-12-25"}}')); await q.idz(ID); await q.waitForTimeout(900); { const s = await stan(); ok(s.pkr === '2' && norm(s.kw) === norm(kwP) && /zapamiętane w tym telefonie/.test(await q.evaluate(() => document.getElementById('lz-z').innerText)), 'zapamiętany stary parking działa dalej', s); }
    await q.evaluate(() => localStorage.clear()); await q.idz(ID); const wid = () => q.evaluate(() => ['ph', 'pg', 'pd', 'pk'].filter(i => document.getElementById('f_' + i).offsetParent).join()), klik = v => q.click(`#f_pkr ~ .kchips .chip[data-v="${v}"]`);
    ok(await wid() === '', '„Nie płacę”: bez pól parkingu'); await klik('1'); ok(await wid() === 'ph,pg,pd', '„Płacę za godziny”: tylko 3 pola', await wid()); await klik('2'); ok(await wid() === 'pk', '„Płacę co miesiąc”: tylko kwota', await wid()); }
  ok(!p.bledyJs.length && !q.bledyJs.length, 'bez błędów JS', p.bledyJs.concat(q.bledyJs));
  await koniec('Gwiazdka z liczbami i „Udostępnij”');
})();
