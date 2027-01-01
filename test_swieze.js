// Minione daty w opisach i warunkach kart (swieze.js) – uruchom: node test_swieze.js
const { swieze } = require('./swieze.js'), fs = require('fs'); let n = 0, zle = 0;
const ok = (w, o, x) => { n++; if (!w) { zle++; console.log('BŁĄD', o, '→', JSON.stringify(x)); } };
const D = '2027-01-02';
[['Łyżwy na miejscu za 10 zł za godzinę. 26 grudnia czynne 14:00–20:00.', 'Łyżwy na miejscu za 10 zł za godzinę.'],
 ['26 i 31 grudnia oraz 1 i 6 stycznia nieczynne.', '6 stycznia nieczynne.'],
 ['Nieczynne od 24 do 28 grudnia, 31 grudnia oraz 1, 4 i 6 stycznia.', 'Nieczynne 4 i 6 stycznia.'],
 ['W Nowy Rok i Trzech Króli nieczynne.', 'W Trzech Króli nieczynne.'],
 ['W poniedziałki, 31 grudnia i 6 stycznia nieczynne.', 'W poniedziałki i 6 stycznia nieczynne.'],
 ['W dni powszednie i 27.12 przerwa 15:00–16:00, ostatnie wejście o 20:00.', 'W dni powszednie przerwa 15:00–16:00, ostatnie wejście o 20:00.'],
 ['Basen otwiera się 27 grudnia; w okresie świątecznym zmieniony harmonogram.', 'W okresie świątecznym zmieniony harmonogram.'],
 ['31 grudnia do 14:00, Atlantis zamknięty.', ''], ['Od 24 do 27 grudnia nieczynne.', ''],
 // bez zmian
 ['Ceny od 1 stycznia 2027. Przerwa 15:00–16:00.', null], ['Basen jest nieczynny od 13 grudnia, działa sportowy.', null], ['Czynna od 28 grudnia do 21 lutego.', null],
 ['Dom Kultury, Aleje 1 Maja 7a, ul. 11 Listopada.', null], ['W święta sprawdź godziny przed wyjściem, tel. 18 266 57 77.', null], ['Wystawa o powstaniu z 27 grudnia 1918.', null],
 ['Bilet 2.50 zł, ulgowy 1,20 zł, wejście o 12:10. Dzieci od 4 do 15 lat.', null], ['', '']].forEach(([a, b]) => { const s = swieze(a, D); ok(s === (b === null ? a : b), a, s); });
// prawdziwe karty strony: żadnej minionej daty „D miesiąca … nieczynne/czynne” i nic zepsutego
const M = 'stycznia lutego marca kwietnia maja czerwca lipca sierpnia września października listopada grudnia'.split(' '), S = require('./strony_okolica.js');
const czyt = f => JSON.parse(fs.readFileSync('dane/' + f, 'utf8')), karty = [].concat(czyt('weekend.json').karty || [], czyt('w_tygodniu.json').karty || [], czyt('ferie.json').karty || []);
for (const d of ['2027-01-02', '2027-01-07', new Date().toISOString().slice(0, 10)]) karty.forEach(k => ['opis', 'war', 'rez'].forEach(p => { const a = k[p] || '', s = swieze(a, d);
  ok(!/[\u0001\u0002]|  |undefined|^[,;.]|[,(] ?[.;)]|(?:^| )(?:i|oraz|w|od|do)[.,;]/.test(s) && swieze(s, d) === s, d + ' ' + k.id + ' ' + p, [a, s]); }));
console.log(`test_swieze: ${n} sprawdzeń, błędów ${zle}`); process.exit(zle ? 1 : 0);
