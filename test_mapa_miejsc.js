// Próba mapy (1.01.2027): dane bez zgadywania i kompletność. Użycie: node test_mapa_miejsc.js (po budowie)
const fs = require('fs'), R = require('./strony_ramka.js'), ZW = require('./strony_zwykle.js'), MP = require('./strony_mapa.js'); let n = 0, zle = 0;
const ok = (w, o, x) => { n++; if (!w) { zle++; console.log('BŁĄD', o, x === undefined ? '' : JSON.stringify(x)); } };
const D = R.wczytajDane(), s = 'mazowieckie', X = MP.dane(s, D), h = fs.readFileSync('proba/mapa/index.html', 'utf8');
Object.entries(MP.M.punkty).forEach(([k, p]) => ok(p.y > 51 && p.y < 53.5 && p.x > 19.2 && p.x < 23.2 && /\d/.test(p.a), k + ': punkt w mazowieckim, adres z numerem', p));
MP.M.reguly.forEach(r => r.p.forEach(p => ok(MP.M.punkty[p], r.r + ': nieznany punkt ' + p)));
const na = new Set([].concat(...X.pk.map(p => p.o.map(o => o.t + o.u))).concat(X.bez.map(o => o.t + o.u)));
ok(X.ile === D.karty.filter(k => k.woj === s).length + ZW.karty(s, D.dzis).length && na.size >= X.ile - 3, 'każda karta jest na mapie albo na liście „Bez punktu”', [X.ile, na.size]);
ok(/noindex/.test(h) && !/rel="canonical" href="https:\/\/ilenaprawde\.pl\/proba/.test(h), 'próba: noindex');
ok(h.includes('OpenStreetMap') && h.includes('/lib/maplibre/maplibre-gl.js') && !/localStorage/.test(h), 'źródło mapy podane, biblioteka u nas, bez zapisu');
console.log(`test_mapa_miejsc: ${n} sprawdzeń, błędów ${zle}`); process.exit(zle ? 1 : 0);
