// Mapa miejsc /weekend/mapa/ (1.01.2027): dane bez zgadywania i kompletność. Użycie: node test_mapa_miejsc.js (po budowie)
const fs = require('fs'), R = require('./strony_ramka.js'), ZW = require('./strony_zwykle.js'), MP = require('./strony_mapa.js'); let n = 0, zle = 0;
const ok = (w, o, x) => { n++; if (!w) { zle++; console.log('BŁĄD', o, x === undefined ? '' : JSON.stringify(x)); } };
const D = R.wczytajDane(), X = MP.dane(D), h = fs.readFileSync('weekend/mapa/index.html', 'utf8');
Object.entries(MP.M.punkty).forEach(([k, p]) => ok(p.y > 49 && p.y < 54.9 && p.x > 14.1 && p.x < 24.2 && /^.{4,}, .{2,}$|\d/.test(p.a), k + ': punkt w Polsce, adres albo nazwa miejsca', p));
MP.M.reguly.forEach(r => r.p.forEach(p => ok(MP.M.punkty[p], r.r + ': nieznany punkt ' + p)));
const na = new Set([].concat(...X.pk.map(p => p.o.map(o => o.t + o.u))).concat(X.bez.map(o => o.t + o.u)));
ok(X.pk.every(p => p.o.every(o => !/^ma-/.test(o.i) || o.r === 'z' || /^(zimą zamknięte|sezonowo)$/.test(o.z))), 'sezonowe miejsca mają notatkę na mapie');
MP.MA.forEach(k => ok(MP.M.punkty[k.p] && k.sez && /^https?:/.test(k.url) && (k.kw == null || k.kw > 0), k.id + ': miejsce tylko na mapie ma punkt, adres strony i dopisek'));
ok(X.ile === D.karty.length + ZW.karty('', D.dzis).length + MP.MA.length && na.size >= X.ile - 25, 'każda karta jest na mapie albo na liście „Bez punktu”', [X.ile, na.size]);
Object.entries(MP.M.grupy).forEach(([k, v]) => v.forEach(x => [].concat(x[1]).forEach(z => ok(!z || MP.M.punkty[z], k + ': nieznany punkt ' + z))));
{ const W = require('./strony_weekend.js').WOJ, sr = {}; X.pk.forEach(p => (sr[p.v] = sr[p.v] || []).push(p)); W.forEach(([, s]) => { const L = sr[s] || [], my = L.map(p => p.y).sort((a, b) => a - b)[L.length >> 1], mx = L.map(p => p.x).sort((a, b) => a - b)[L.length >> 1]; ok(L.length >= 10, s + ': punkty', L.length); L.forEach(p => ok(Math.abs(p.y - my) < 1.35 && Math.abs(p.x - mx) < 2.3, s + ': punkt daleko od województwa – sprawdź', p.a)); }); }
ok(!/noindex/.test(h) && /rel="canonical" href="https:\/\/ilenaprawde\.pl\/weekend\/mapa\/"/.test(h), 'żywa strona: własny adres, w wyszukiwarce');
if (X.bez.length) console.log('uwaga: bez punktu na mapie ' + X.bez.length + ' ofert (' + X.bez.map(o => o.t).join("; ") + ') – dopisz adresy w dane/mapa_miejsca.json');
ok(!h.includes('Próba –') && fs.readFileSync('prywatnosc/index.html', 'utf8').includes('services.gugik.gov.pl'), 'polityka prywatności opisuje mapę i rejestr adresów');
require('./strony_weekend.js').WOJ.forEach(([, s]) => { const w = fs.readFileSync(`weekend/${s}/index.html`, 'utf8'); const q = w.slice(w.lastIndexOf('function mapka')); ok(w.includes(`/weekend/mapa/#${s}"`) && (w.match(/id="mk"/g) || []).length === 1 && q.includes('"o":[') && q.includes('Pokaż na mapie') && q.includes('https://www.google.com/maps/dir/?api=1&destination=') && !/<script src="\/lib\/maplibre/.test(w), s + ': mapa z punktami od razu na stronie, biblioteka po treści'); });
['weekend/index.html', 'weekend/podlaskie/index.html'].forEach(f => { const w = fs.readFileSync(f, 'utf8'); ok(w.includes('id="mk-le"') && /function legenda/.test(w), f + ': legenda kolorów pod mapą'); }); ok(new Set(Object.values(MP.RODZ || {}).map(x => x[1])).size === Object.keys(MP.RODZ || {}).length, 'każdy rodzaj ma inny kolor');
{ const w = fs.readFileSync('weekend/index.html', 'utf8'), v = (/punkty\.json\?v=(\w{8})/.exec(w) || [])[1], t = fs.readFileSync('weekend/mapa/punkty.json', 'utf8'); ok(v === require('crypto').createHash('sha1').update(t).digest('hex').slice(0, 8) && JSON.parse(t).length === X.pk.length, '/weekend/: mapa całej Polski czyta aktualny plik punktów', v); }
ok(h.includes('OpenStreetMap') && h.includes('/lib/maplibre/maplibre-gl.js') && !/localStorage/.test(h.slice(h.indexOf('maplibre-gl.js')).split('Cloudflare')[0]), 'źródło mapy podane, biblioteka u nas, bez zapisu');
console.log(`test_mapa_miejsc: ${n} sprawdzeń, błędów ${zle}`); process.exit(zle ? 1 : 0);
