// Strony miast /weekend/<miasto>/ (strony_miasta.js) – po budowie: node test_miasta.js
const fs = require('fs'), MI = require('./strony_miasta.js'), R = require('./strony_ramka.js'), W = require('./strony_weekend.js').WOJ; let n = 0, zle = 0;
const ok = (w, o, x) => { n++; if (!w) { zle++; console.log('BŁĄD', o, x === undefined ? '' : JSON.stringify(x)); } }, D = R.wczytajDane(), czyt = f => { try { return fs.readFileSync(f, 'utf8'); } catch (e) { return ''; } }, map = czyt('sitemap.xml'), T = new Set();
ok(MI.LISTA.length >= 41, 'lista miast nie może maleć (adresy są w Google i w mailach)', MI.LISTA.length);
MI.LISTA.forEach(m => { const t = czyt(`weekend/${m.v}/index.html`), Z = MI.zbierz(m, D), o = m.miasto, K = (t.match(/<li [^>]*class="(we|zc)-k"|<li class="(we|zc)-k"/g) || []).length, ti = (/<title>([^<]*)/.exec(t) || [])[1];
  ok(W.some(w => w[1] === m.woj) && !W.some(w => w[1] === m.v) && /^we? /.test(m.w), o + ': dane', m); ok(t.includes(`<h1>Co robić ${m.w}?</h1>`), o + ': tytuł');
  ok(!T.has(ti) && ti.length <= 75, o + ': tytuł w Google', ti); T.add(ti); ok(K === Z.ile, o + ': liczba kart = liczba w zdaniu', [K, Z.ile]);
  ok(!/noindex/.test(t) && t.includes(`rel="canonical" href="https://ilenaprawde.pl/weekend/${m.v}/"`) && map.includes(`/weekend/${m.v}/<`), o + ': canonical i sitemap');
  const ids = new Set([...t.matchAll(/ id="(w-[^"]+)"/g)].map(x => x[1])); [...t.matchAll(/href="#(w-[^"]+)"/g)].forEach(x => ok(ids.has(x[1]), o + ': link do karty, której tu nie ma', x[1]));
  ok(czyt(`weekend/${m.woj}/index.html`).includes(`href="/weekend/${m.v}/"`), o + ': link ze strony województwa'); ok(!/undefined|NaN|class="udo"/.test(t.replace(/<script[^]*?<\/script>/g, '')), o + ': puste wartości'); });
console.log(`test_miasta: ${n} sprawdzeń, błędów ${zle}`); process.exit(zle ? 1 : 0);
