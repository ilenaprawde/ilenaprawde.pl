#!/usr/bin/env node
// Ile Naprawdę – N409: wejście z filmu o innym urządzeniu niż przykład kalkulatora (FILM_WIDOK w dane.js, /N → ?film=N). Po budowie: node test_film.js
// Prawdziwe wejście przez krótki adres /N: tytuł i podpisy pól mówią o produkcie z filmu, kwota z filmu jest w zdaniu wyniku (cena prądu może się minimalnie zmienić – 3%),
// nigdzie na wierzchu nie ma słów o domyślnym produkcie, własna liczba działa, „Wróć do przykładu z filmu” wraca do liczb filmu; zwykłe wejście bez zmian.
'use strict';
global.window = {}; require('./dane.js'); const I = global.window.ILE;
const OBCE = { 199: /Finish|kapsuł|zmywar/i, 200: /Finish|kapsuł|zmywar/i, 201: /Finish|kapsuł|zmywar/i, 191: /Finish|kapsuł|zmywar/i, 192: /Finish|kapsuł|zmywar/i, 193: /Finish|kapsuł|zmywar/i, 194: /Finish|kapsuł|zmywar/i, 195: /Finish|kapsuł|zmywar/i, 196: /Finish|kapsuł|zmywar/i, 197: /Finish|kapsuł|zmywar/i, 187: /Finish|kapsuł|zmywar/i, 188: /przedszkol/i, 189: /Finish|kapsuł|zmywar/i, 190: /Finish|kapsuł|zmywar/i, 126: /Finish|kapsuł|zmywar/i, 133: /przedszkol/i, 140: /Finish|kapsuł|zmywar/i, 147: /Finish|kapsuł|zmywar/i, 154: /Finish|kapsuł|zmywar/i, 161: /Finish|kapsuł|zmywar/i, 168: /Finish|kapsuł|zmywar/i, 175: /Finish|kapsuł|zmywar/i, 86: /Finish|kapsuł|zmywar/i, 120: /Finish|kapsuł|zmywar/i,
  78: /telewizor|pral/i, 79: /Finish|kapsuł|zmywar/i, 83: /Finish|kapsuł|zmywar/i, 93: /Finish|kapsuł|zmywar/i, 102: /telewizor|czerwona dioda/i, 105: /pral|prani/i, 109: /czajnik|airfryer/i,
  123: /pral|prani/i, 124: /PPK/, 127: /suszar/i, 128: /zmywar/i, 129: /Finish|kapsuł|zmywar/i, 130: /Finish|kapsuł|zmywar/i, 131: /rozlicz/i, 132: /Finish|kapsuł|zmywar/i, 134: /Finish|kapsuł|zmywar/i, 135: /Finish|kapsuł|zmywar/i, 136: /ibuprofen/i, 137: /Finish|kapsuł|zmywar/i,
  138: /Finish|kapsuł|zmywar/i, 139: /pral|prani/i, 141: /czajnik/i, 142: /Finish|kapsuł|zmywar/i, 143: /pral|prani/i, 144: /2\+1 się opłaca/i, 145: /kapsuł/i,
  146: /przedszkol/i, 148: /czajnik/i, 149: /Finish|kapsuł|zmywar/i, 151: /telefon/i, 152: /Finish|kapsuł|zmywar/i, 153: /Finish|kapsuł|zmywar/i, 155: /pral|prani/i, 156: /Finish|kapsuł|zmywar/i, 157: /karnet|trening|siłown|CityFit/i, 158: /czajnik/i, 159: /Finish|kapsuł|zmywar/i, 160: /znika/i, 162: /Finish|kapsuł|zmywar/i, 163: /Finish|kapsuł|zmywar/i, 164: /przedszkol/i, 165: /pral/i, 166: /paracetamol|tablet/i, 169: /Finish|kapsuł|zmywar/i, 170: /Finish|kapsuł|zmywar/i, 171: /Finish|kapsuł|zmywar/i, 172: /telefon/i, 173: /czajnik/i, 179: /Finish|kapsuł|zmywar/i, 183: /czy Smart! się zwraca/i };
const SLOWO = { 199: /sok/i, 200: /jogurt/i, 201: /ser|mozzarell/i, 191: /owsian/i, 192: /marchew/i, 193: /mus|jabł/i, 194: /popcorn/i, 195: /ziemnia/i, 196: /cukier puder/i, 197: /cukier/i, 187: /białk/i, 188: /pracy/i, 189: /pizz/i, 190: /czekolad/i, 126: /bateri/i, 133: /Katowice/i, 140: /kurcz/i, 147: /szczypior/i, 154: /ostrz/i, 161: /chips/i, 168: /bidon/i, 175: /lód/i, 86: /bagiet/i, 120: /sos/i,
  78: /herbat/i, 79: /pieluch/i, 83: /płatk|mis/i, 93: /prosz|prań|prani/i, 102: /ładowar/i, 105: /zmywar|mycie|myć/i, 109: /piekarnik|piecz/i,
  123: /kran|kapi/i, 124: /26/, 127: /opon/i, 128: /60/, 129: /jaj/i, 130: /oct|ocet|szyb/i, 131: /1,5%|organizacj/i, 132: /majonez/i, 134: /ziemi/i, 135: /sernik/i, 136: /paracetamol|zamiennik/i, 137: /płyn|butelk/i,
  138: /babk|ciast/i, 139: /kąpiel|wann/i, 141: /żarów|świat|czas/i, 142: /sałat/i, 143: /wiad/i, 144: /sztuk/i, 145: /suszar|sznur/i,
  146: /stacj/i, 148: /kos/i, 149: /cola|pusz/i, 151: /laptop/i, 152: /rower/i, 153: /mydł/i, 155: /myjk/i, 156: /pierog/i, 157: /bilet/i, 158: /lodówk/i, 159: /auto|traficar/i, 160: /dwie osoby|razem/i, 162: /ogród|ogrod|podlew/i, 163: /ryż/i, 164: /rower/i, 165: /bojler/i, 166: /ibuprofen/i, 169: /mięs|karków/i, 170: /lod|lód/i, 171: /kamie|kwasek/i, 172: /hulajn/i, 173: /grill/i, 179: /herbat/i, 183: /smart/i };
(async () => {
  const { nowy, ok, koniec } = await require('./test_serwer.js')();
  const p = await nowy();
  for (const nr of Object.keys(I.FILM_WIDOK)) {
    const o = I.ODCINKI.find(x => x.nr === +nr), W = I.FILM_WIDOK[nr], T = t => `/${nr} ${t}`;
    if (Date.parse(o.pa) > Date.now()) await p.clock.setFixedTime(new Date(o.pa));   // N416: film z przyszłości sprawdzamy na kwotach z dnia emisji (taryfy i średnia cena paczki od 1.01.2027)
    await p.idz(`/${nr}/`); await p.waitForURL(/kalkulatory/); await p.waitForTimeout(350);
    const s = await p.evaluate(() => { const V = e => e && e.offsetParent, q = x => [...document.querySelectorAll(x)].filter(V).map(e => e.innerText).join(' | ');
      return { u: location.pathname + location.search, h1: document.getElementById('h1').innerText, tyt: document.title, zd: (document.getElementById('zd').innerText + ' ' + document.getElementById('zp').innerText).replace(/\s+/g, ' '), pola: q('#cf label'), prz: q('#przyk'), okr: q('.okr'), pyt: q('.pyt'), faq: q('.faq') + q('.tabela'), rst: !!document.querySelector('#rst:not([hidden])'), sw: document.documentElement.scrollWidth, wid: getComputedStyle(document.getElementById('wynik')).visibility, y: document.getElementById('zd').getBoundingClientRect().bottom }; });
    ok(s.u.includes(`/kalkulatory/${o.id}/`) && s.u.includes('film=' + nr) && s.u.includes('z=film'), T('adres i znacznik wejścia z filmu'), s.u);
    ok(s.h1 === W.h1 && s.tyt.startsWith(W.h1), T('tytuł z filmu'), s.h1);
    ok(SLOWO[nr].test(s.h1) && SLOWO[nr].test([s.pola, s.zd, s.prz, s.okr].join(' ')), T('strona mówi o produkcie z filmu'), s.pola);
    ok(!OBCE[nr].test([s.h1, s.zd, s.pola, s.prz, s.okr, s.pyt, s.faq].join(' ')), T('bez słów o innym produkcie'), [s.zd, s.pola, s.prz, s.pyt].join(' ‖ ').slice(0, 400));
    const kw = [...s.zd.replace(/(\d)[\s\u00a0](?=\d{3})/g, '$1').matchAll(/(\d+(?:,\d+)?)\s*(zł|gr)/g)].map(m => I.num(m[1]) / (m[2] === 'gr' ? 100 : 1));
    // 26.12: ceny paliwa zmieniają się codziennie, a filmu pilnuje filmy_ceny.py 7 dni przed emisją – film paliwowy dalej niż 7 dni: wystarczy kwota w zdaniu
    const paliwoDaleko = /^(dojazd|sto-km|tankowanie|lpg)$/.test(o.id) && Date.parse(o.pa) - Date.now() > 7 * 864e5;
    ok(paliwoDaleko ? kw.length > 0 : kw.some(x => Math.abs(x - o.kwota) <= Math.max(0.0051, o.kwota * 0.03)), T(`kwota z filmu (${o.kwota}) w zdaniu wyniku`), s.zd);
    ok(!s.rst && s.wid === 'visible' && s.sw <= 375 && s.y < 667, T('wynik widoczny na pierwszym ekranie, bez „Wróć”'), s);
    ok(/filmu #/.test(s.prz), T('linijka „Przykład z filmu”'), s.prz);
    const id = await p.evaluate(() => { const e = [...document.querySelectorAll('#cf input[inputmode]')].find(x => x.offsetParent); e.value = e.value === '7' ? '3' : '7'; e.dispatchEvent(new Event('input', { bubbles: true })); return e.id; }); await p.waitForTimeout(60);
    ok(await p.evaluate(() => { const r = document.getElementById('rst'); return !r.hidden && /filmu/.test(r.textContent); }), T('po zmianie: „Wróć do przykładu z filmu”'));
    await p.click('#rst'); await p.waitForTimeout(400);
    const zd2 = await p.evaluate(() => (document.getElementById('zd').innerText + ' ' + document.getElementById('zp').innerText).replace(/\s+/g, ' ')); ok(zd2 === s.zd, T('powrót do liczb filmu'), [id, zd2, s.zd]);
    await p.idz(`/kalkulatory/${o.id}/`); const h = await p.evaluate(() => document.getElementById('h1').innerText); ok(h !== W.h1, T('zwykłe wejście – zwykły tytuł'), h);
  }
  await p.clock.setFixedTime(new Date());
  await p.idz('/kalkulatory/pralka/?film=93'); ok(/prani/i.test(await p.evaluate(() => document.getElementById('h1').innerText + document.getElementById('zd').innerText)), 'film z innego kalkulatora w adresie = zwykły przykład');
  await p.idz('/kalkulatory/opakowanie/?film=93'); if (await p.$('#przyklady button.w')) { await p.click('#przyklady button.w'); await p.waitForTimeout(300); ok((await p.evaluate(() => document.getElementById('h1').innerText)) !== I.FILM_WIDOK[93].h1, '„Wstaw” inny przykład → znika tytuł z filmu'); }
  ok(!(await p.evaluate(() => localStorage.length)), 'nic nie zapisane'); ok(!p.bledyJs.length, 'bez błędów JS', p.bledyJs);
  await koniec('Wejścia z filmów');
})();
