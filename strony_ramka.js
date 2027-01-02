// N410 (decyzja właściciela 25.12.2026): „Co robić w okolicy” – ramka z ofertami do wklejenia na portalach lokalnych.
// STAŁY ADRES (wklejony na cudzych stronach – nigdy go nie zmieniamy): /osadz/okolica/<województwo>/ albo …/?miasto=<miasto> / ?miasto=<miasto>-okolice.
// Jedno źródło kart: SO.dane (to samo, co „W okolicy”); miasta i „… i okolice” = SW.miejscowosci; cena = SW.cenaK; dni = kiedyO; liczba ofert = zyjeO + razO.
// Tu tylko wybór 5–6 kart na różne dni i różnego rodzaju oraz wygląd. TA SAMA funkcja `ramka` rysuje kartę przy budowie i w przeglądarce – dlatego
// minione dni znikają same także między budowami. Bez zapisu w przeglądarce, bez bibliotek; z zewnątrz tylko licznik Cloudflare (jak /osadz/<kalkulator>/).
// Miasta nie ma na liście albo nie ma tam ofert → całe województwo i uczciwe zdanie; mało ofert w mieście (< 5) → dokładamy z reszty województwa pod osobnym nagłówkiem.
// Dla fabryki: node strony_ramka.js kod "Białystok" [--samo-miasto] | node strony_ramka.js lista. Lista miast także w /osadz/okolica/miasta.json. Test: node test_ramka.js.
'use strict';
const SW = require('./strony_weekend.js'), SO = require('./strony_okolica.js');
const { WOJ, wojNazwa, wMiejscowniku, slug, wSkrypt } = SW, { kiedyO, kiedyB, zyjeO, razO, plusD, dzT, krD } = SO;
const ORIGIN = 'https://ilenaprawde.pl', KAT_A = '/osadz/okolica/', WYS = 760, SZER = 720;

// ---------- wspólne dla budowy i przeglądarki (wstawiane do skryptu jako tekst) ----------
function escR(t) { return String(t == null ? '' : t).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;'); }
// dzisiejsza oferta, której godziny już minęły („10:00–12:00” o 15:00), nie jest „najbliższa”; po północy („21:00–1:00”) i „od 9:00” – nie zgadujemy
function minelaR(g, teraz) { var m = /(\d{1,2}):(\d\d)–(\d{1,2}):(\d\d)$/.exec(g || ''); return !!(m && teraz) && +m[3] * 60 + +m[4] > +m[1] * 60 + +m[2] && +m[3] * 60 + +m[4] <= +teraz.slice(0, 2) * 60 + +teraz.slice(3, 5); }
function godzR(k, d) { return k.G.length > 1 ? k.G[k.D0.indexOf(d)] : k.G[0] || ''; }
// ile kart: najbliższe RÓŻNE dni (gdy dni jest mniej – kolejne koło), na każdy dzień karta innego rodzaju, z innego miejsca i miasta niż już wybrane; przy remisie najlepsza (kolejność listy)
function wybierzR(K, ile, dz, teraz, zaj) {
  var out = [], uz = {}, r = {}, kt = {}, ms = {}, og = {}, i, d, D, n0, naj, p, pn;
  (zaj || []).forEach(function (x) { uz[x.k.id] = 1; if (x.k.s) uz['s' + x.k.s] = 1; r[x.k.r] = (r[x.k.r] || 0) + 1; });
  function wolna(k) { return !uz[k.id] && !(k.s && uz['s' + k.s]); }
  function wez(k, d) { uz[k.id] = 1; if (k.s) uz['s' + k.s] = 1; r[k.r] = (r[k.r] || 0) + 1; kt[k.kt] = (kt[k.kt] || 0) + 1; ms[k.m] = (ms[k.m] || 0) + 1; og[k.o] = 1; out.push({ k: k, d: d }); }
  D = Object.keys(K.reduce(function (a, k) { k.D.forEach(function (x) { a[x] = 1; }); return a; }, {})).sort();
  do { n0 = out.length;
    for (i = 0; i < D.length && out.length < ile; i++) { d = D[i]; naj = null; pn = 0;
      K.forEach(function (k, j) { if (!wolna(k) || k.D.indexOf(d) < 0 || (d === dz && minelaR(godzR(k, d), teraz))) return;
        p = (k.w ? 20 : 0) + (og[k.o] ? 8 : 0) + 3 * (r[k.r] || 0) + 2 * (kt[k.kt] || 0) + 2 * (ms[k.m] || 0) + 2 * j / K.length; if (!naj || p < pn) { naj = k; pn = p; } });
      if (naj) wez(naj, d); }
  } while (out.length > n0 && out.length < ile);
  K.forEach(function (k) { if (out.length < ile && k.n && wolna(k)) wez(k, ''); });   // karta bez dnia (bilet kupowany z wyprzedzeniem) – tylko gdy brakuje ofert z datą
  if (!out.length) K.forEach(function (k) { if (out.length < ile && k.D.length && wolna(k)) wez(k, k.D[0]); });   // wieczorem: zostały tylko dzisiejsze godziny
  function kl(x) { var m = /(\d{1,2}):(\d\d)/.exec(x.d ? godzR(x.k, x.d) : ''); return (x.d || '9999') + (m ? ('0' + m[1]).slice(-2) + m[2] : '99'); }
  return out.sort(function (a, b) { return kl(a) < kl(b) ? -1 : kl(a) > kl(b) ? 1 : 0; });
}
// P = dane ramki, v = miasto z adresu, dz = dziś (RRRR-MM-DD), teraz = „GG:MM” albo '', ile = ile kart → { h1, html, n }
function ramka(P, v, dz, teraz, ile) {
  var RN = { darmo: 'Za darmo', taniej: 'Promocja', niedroga: 'Niedrogo' };
  var L = P.k.map(function (k) { return Object.assign({}, k, { D0: k.D, D: k.D.filter(function (d) { return d >= dz; }) }); }).filter(function (k) { return zyjeO(k, dz); });
  var X = v && Object.prototype.hasOwnProperty.call(P.v, v) ? P.v[v] : null, wM = X ? L.filter(function (k) { return X.m.indexOf(k.m) >= 0; }) : [], zM = wM.length > 0, brak = !!v && !zM && L.length > 0;
  var nM = razO(wM, {}).length, n = razO(L, {}).length, malo = zM && nM < 5 && n > nM, A = wybierzR(zM ? wM : L, ile, dz, teraz), B = malo ? wybierzR(L.filter(function (k) { return X.m.indexOf(k.m) < 0; }), ile - A.length, dz, teraz, A) : [];
  function li(x) { var k = x.k, kd = x.d ? kiedyO([x.d], [godzR(k, x.d)], '', null) : kiedyB(k.n[0], k.n[1], k.n[2], dz);
    return '<li><a class="of" href="' + escR(k.u) + '" target="_blank" rel="noopener nofollow"><span class="kd">' + escR(kd) + '</span><b class="kw">' + escR(k.c) + '</b><b class="t">' + escR(k.t) + '</b><span class="g"><b class="zn ' + k.r + '">' + RN[k.r] + '</b>' + (k.x ? ' <b class="zn od18">Od 18 lat</b>' : '') + ' ' + escR(k.m) + (k.p ? ' · ' + escR(k.p) : '') + '</span>' + (k.z ? '<span class="bg">' + escR(k.z) + '.</span>' : '') + '</a></li>'; }
  function lista(Z) { return '<ul>' + Z.map(li).join('') + '</ul>'; }
  var st = P.st.filter(function (x) { return x.zrd >= plusD(dz, -35); }).slice(0, ile), wm = P.wm, h = '', cel, etk;
  if (brak) h += '<p class="inf" role="status">' + P.brak + '</p>';
  if (L.length) h += '<div class="lista">' + lista(A) + (B.length ? '<h2>Więcej w ' + escR(wm) + '</h2>' + lista(B) : '') + '</div>';
  else { h += '<p class="inf">Na najbliższe dni nie mamy jeszcze ofert w ' + escR(wm) + '. Nowe oferty codziennie po 10:00.' + (st.length ? ' Niżej stałe niedrogie miejsca – dzień i godziny sprawdź u organizatora.' : '') + '</p>';
    h += '<div class="lista">' + (st.length ? '<ul>' + st.map(function (x) { return '<li><a class="of" href="' + escR(x.u) + '" target="_blank" rel="noopener nofollow"><span class="kd">' + escR(x.m) + '</span><b class="kw">' + escR(x.c) + '</b><b class="t">' + escR(x.t) + '</b><span class="g">' + escR(x.p) + '</span></a></li>'; }).join('') + '</ul>' : '') + '</div>'; }
  cel = L.length ? P.a + '?z=osadz' + (zM && !malo && X.h ? '#miasto=' + X.h : '') : P.pl + '?z=osadz#polska';
  var zw = Object.keys(P.zw || {}).reduce(function (a, m) { return a + (!zM || malo || X.m.indexOf(m) >= 0 ? P.zw[m] : 0); }, 0);   // zwykłe ceny (1.01.2027): w ramce ich nie ma, ale na stronie są – ta sama liczba
  etk = !L.length ? 'Zobacz całą Polskę' : 'Zobacz wszystkie (' + ((zM && !malo ? nM : n) + zw) + ')';
  return { h1: 'Co robić w okolicy: ' + (zM ? X.n : 'województwo ' + P.n), html: h, cel: cel, etk: etk, n: zM ? nM : n };
}
// adres i kod do wklejenia: jeden iframe + widoczny link (portal może wkleić sam HTML, bez skryptów); też w przeglądarce na /dla-mediow/
function kodR(o) {   // o = { w: 'podlaskie', wn: 'podlaskie', v: 'bialystok-okolice' | '', n: 'Białystok i okolice', h: hasz miasta na stronie województwa }
  var u = '__O__/osadz/okolica/' + o.w + '/' + (o.v ? '?miasto=' + o.v : ''), nz = o.v ? o.n : 'województwo ' + o.wn;
  return '<iframe src="' + u + '" title="Co robić w okolicy: ' + nz + ' – ilenaprawde.pl" style="width:100%;max-width:__S__px;height:__W__px;border:0" loading="lazy"></iframe>\n<p style="font-size:14px">Co robić w okolicy: <a href="__O__/weekend/' + o.w + '/?z=osadz' + (o.v && o.h ? '#miasto=' + o.h : '') + '" target="_blank" rel="noopener">' + nz + ' – ilenaprawde.pl</a></p>';
}
const KOD_JS = kodR.toString().replace(/__O__/g, ORIGIN).replace(/__S__/g, SZER).replace(/__W__/g, WYS);
const kod = o => kodR(o).replace(/__O__/g, ORIGIN).replace(/__S__/g, SZER).replace(/__W__/g, WYS);

// ---------- dane jednej ramki ----------
const WASKA = /tylko dla (?:uczni|student|senior|mieszka|posiadacz|klient|kobiet|dzieci)|senior|\b[5-7]0\+/i;   // oferta dla wąskiej grupy: w ramce (bez pełnych warunków) dopiero na końcu
// miasta, które rozumie adres ramki: wszystkie z listy fabryki + te z ofertami (adres wklejony dziś działa, także gdy w mieście akurat nic nie ma)
// zwykłe ceny (1.01.2027): w ramce ich nie ma, ale strona województwa je liczy – stąd liczba w przycisku i hasz miasta; { woj: { miejscowość: ile } }
const zwykle = dzis => { const Z = require('./strony_zwykle.js'), o = {}; if (Z.U.na_zywo === true && Z.U.filtr === true) Z.karty('', dzis).forEach(k => { const x = o[k.woj] = o[k.woj] || {}; x[k.miasto] = (x[k.miasto] || 0) + 1; }); return o; };
const zeZw = (L, s, zw) => L.concat(Object.keys(zw && zw[s] || {}).map(miasto => ({ miasto })));
function miasta(s, L, zw) {   // → { slug: { n: nazwa, m: [miejscowości], h: hasz na stronie województwa ('' = bez), ile } }
  const X = SW.miastaWoj(s), Lz = zeZw(L, s, zw), O = SW.miejscowosci(Lz, s), ma = v => O.some(o => o.v === v), out = {}, ile = m => SW.ileOfert(L.filter(k => m.includes(k.miasto)));
  Object.entries(X.a).forEach(([n, m]) => { const v = slug(n) + '-okolice', z = m.filter(x => Lz.some(k => k.miasto === x)); out[v] = { n: n + ' i okolice', m, h: ma(v) ? v : z.length === 1 && ma(slug(z[0])) ? slug(z[0]) : '', ile: ile(m) }; });
  [...new Set(X.m.concat(X.g, L.map(k => k.miasto)))].forEach(n => { const v = slug(n); if (!out[v]) out[v] = { n, m: [n], h: ma(v) ? v : '', ile: ile([n]) }; });
  return out;
}
const nb = t => String(t || '').replace(/(\d) zł/g, '$1\u00a0zł');
function daneR(s, D) {
  const L = SW.bazowa(D.karty.filter(k => k.woj === s)), nr = {}, V = miasta(s, L, D.zw);
  L.forEach(k => { if (k.siec && !nr[k.siec]) nr[k.siec] = Object.keys(nr).length + 1; });
  const k = L.map(x => { const C = SW.cenaK(x), g = SO.godzK(x); return Object.assign({ id: x.id, t: nb(x.t), m: x.miasto, o: x.org, u: x.bg && x.rep ? x.rep : x.url, r: x.rodzaj, kt: x.kat, c: C.kw, p: C.pod === 'wstęp wolny' ? '' : nb(C.pod), D: x.dni.map(d => d.d), G: g ? g.split('|') : [] },
    x.siec ? { s: nr[x.siec] } : {}, SW.dorosli(x) ? { x: 1 } : {}, x.bg ? { z: x.rep ? SW.SEANSE : SW.BEZ_GODZIN } : {}, x.bezD ? { n: [x.bezD.wyp, x.bezD.rok, x.bezD.do] } : {}, WASKA.test(SW.tekstW(x)) || SW.tylkoSenior(x) ? { w: 1 } : {}); });
  const st = L.length ? [] : SO.stale(s, D).map(x => ({ t: nb(x.t), m: x.miasto, u: x.url, c: SW.kwota(x.kw), p: nb(x.pod), zrd: x.zrd }));
  return { zw: D.zw && D.zw[s] || {}, w: s, n: wojNazwa(s), wm: wMiejscowniku(wojNazwa(s)), a: `${ORIGIN}/weekend/${s}/`, pl: `${ORIGIN}/weekend/`, brak: SO.BRAK_MIASTA, k, st, v: Object.fromEntries(Object.entries(V).map(([v, x]) => [v, { n: x.n, m: x.m, h: x.h }])) };
}

// ---------- strona ramki ----------
const CSS = `*{box-sizing:border-box}html{-webkit-text-size-adjust:100%}html,body{margin:0;height:100%;background:#fff}
body{color:#1C1B19;font:15px/1.35 system-ui,-apple-system,"Segoe UI",Roboto,"Helvetica Neue",Arial,sans-serif}
main{display:flex;flex-direction:column;height:100vh;max-height:860px;max-width:${SZER}px;margin:0 auto;padding:6px 10px 8px;border:1px solid #E4E0D7;border-radius:14px;overflow:hidden}
.pas a{display:inline-flex;align-items:center;gap:10px;min-height:44px;color:#1C1B19;font-weight:800;font-size:17px;line-height:1;text-decoration:none}.pas img{display:block;width:40px;height:40px;border-radius:6px}
h1{font-size:18px;line-height:1.2;margin:2px 0 5px}h2{font-size:15px;margin:8px 0 2px}.inf{margin:0 0 6px;padding:7px 10px;border-radius:8px;background:#EDE9FE;font-size:14px}
.lista{flex:1 1 auto;min-height:0;overflow-y:auto;overflow-x:hidden;display:flex;flex-direction:column}ul{list-style:none;margin:0;padding:0;display:flex;flex-direction:column;flex:1 0 auto}li{border-top:1px solid #E4E0D7;flex:1 0 auto;display:flex;max-height:170px}
.of{flex:1;align-content:center;display:grid;grid-template-columns:minmax(0,1fr) auto;gap:1px 10px;min-height:44px;padding:5px 2px;color:inherit;text-decoration:none}.of:hover .t,.of:focus-visible .t{text-decoration:underline}
.kd{font-size:14px;color:#5C574F}.kw{font-size:17px;line-height:1.15;color:#6D28D9;white-space:nowrap}.t,.g,.bg{grid-column:1/-1}.t{font-size:15px;line-height:1.2;overflow-wrap:anywhere}
.g,.bg{font-size:13px;line-height:1.3;color:#5C574F}.zn{display:inline-block;padding:0 6px;border-radius:5px;font-size:13px;font-weight:700}.darmo{background:#DFF3E4;color:#14532B}.taniej{background:#FFE9C7;color:#6B3F00}.niedroga{background:#E6EBF7;color:#26407A}.od18{background:#1F1B2E;color:#fff}
.wsz{display:flex;align-items:center;justify-content:center;min-height:46px;margin:8px 0 0;padding:8px 14px;border-radius:12px;background:#6D28D9;color:#fff;font-size:16px;font-weight:700;text-decoration:none}.pod{margin:6px 0 0;font-size:13px;line-height:1.3;color:#5C574F;text-align:center}
/* ciasno (wąska kolumna, duża czcionka) */.c .t{font-size:14px;display:-webkit-box;-webkit-box-orient:vertical;-webkit-line-clamp:2;overflow:hidden}.c .of{padding:3px 2px;gap:0 8px}.c .kd{font-size:13px}.c .g{white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.c .bg,.c .g{line-height:1.2}
a:focus-visible{outline:3px solid #6D28D9;outline-offset:-2px;border-radius:6px}
@media(min-width:560px){main{padding:8px 16px 10px}h1{font-size:21px}.of .t{font-size:17px}}`;
// przeglądarka: miasto z adresu (?miasto= albo #miasto=), dzisiejszy dzień w Polsce, tyle kart (6, najmniej 5; gdy ciasno – klasa „c”: tytuł do 2 linii, mniejsze odstępy), ile mieści się bez przewijania w ramce
function start(P) {
  var g = function (i) { return document.getElementById(i); }, m = /[?&#]miasto=([^&#]*)/.exec(location.search + location.hash), v = '', R, wl = false, os = 0;
  try { v = m ? slug(decodeURIComponent(m[1].replace(/\+/g, ' '))) : ''; } catch (e) { v = m ? '-' : ''; }
  try { wl = /(^|\.)ilenaprawde\.pl$/.test(new URL(document.referrer).hostname); } catch (e) {}   // N268b: podgląd na naszej stronie – linki bez ?z=osadz
  function rys(ile) { var t = new Intl.DateTimeFormat('sv-SE', { timeZone: 'Europe/Warsaw', dateStyle: 'short', timeStyle: 'short' }).format(new Date()); R = ramka(P, v, t.slice(0, 10), t.slice(11, 16), ile);
    g('h1').textContent = R.h1; document.title = R.h1 + ' | Ile Naprawdę'; g('tr').innerHTML = R.html; g('wsz').textContent = R.etk; [g('wsz'), g('logo')].forEach(function (a) { a.href = wl ? R.cel.replace('?z=osadz', '') : R.cel; }); }
  function ciasno() { var l = document.querySelector('.lista'); return l.scrollHeight > l.clientHeight + 1; }
  function zmiesc() { var i, K = [[6, ''], [5, ''], [5, 'c'], [4, 'c'], [3, 'c']]; for (i = 0; i < K.length; i++) { document.body.className = 'osadz ' + K[i][1]; rys(K[i][0]); if (!ciasno()) break; } os = innerWidth + 'x' + innerHeight; }
  zmiesc(); addEventListener('resize', function () { if (os !== innerWidth + 'x' + innerHeight) zmiesc(); });
}
const JS = `(function(){${[plusD, dzT, krD, SO.zakresyD, kiedyO, kiedyB, zyjeO, razO, escR, minelaR, godzR, wybierzR, ramka, start].map(f => SO.zwarty(f.toString())).join('\n')}\nvar slug=${slug.toString()};\nstart(window.ILE_RAMKA)})()`;
function strona(s, D, analityka = '') {
  const P = daneR(s, D), R = ramka(P, '', D.dzis, '', 6), logo = `${P.a}?z=osadz`;
  return `<!doctype html>
<html lang="pl">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${escR(R.h1)} | Ile Naprawdę</title>
<meta name="description" content="Darmowe i tanie wyjścia w województwie ${escR(P.n)} – ramka do wklejenia na stronę.">
<meta name="robots" content="noindex, follow">
<link rel="canonical" href="${P.a}">
<meta name="referrer" content="strict-origin-when-cross-origin">
<base target="_blank">
<style>${CSS}</style>
</head>
<body class="osadz">
<main>
<header class="pas"><a id="logo" href="${logo}" target="_blank" rel="noopener"><img src="/img/app/ikona-192.png" width="40" height="40" alt=""><span>Ile Naprawdę</span></a></header>
<h1 id="h1">${escR(R.h1)}</h1>
<div id="tr" style="display:contents">${R.html}</div>
<a class="wsz" id="wsz" href="${escR(R.cel)}" target="_blank" rel="noopener">${escR(R.etk)}</a>
<p class="pod">Warunki sprawdź u organizatora.</p>
</main>
<script>window.ILE_RAMKA=${wSkrypt(P)};${JS}</script>
${analityka}
</body>
</html>
`;
}
// lista miast dla /dla-mediow/ i fabryki – te same nazwy i liczby co pole „Miasto lub gmina” w „W okolicy” (tylko miejscowości, które mają teraz oferty)
function listaMiast(D) {
  return Object.fromEntries(WOJ.map(([n, s]) => { const L = D.karty.filter(k => k.woj === s), V = miasta(s, L, D.zw), O = SW.miejscowosci(zeZw(L, s, D.zw), s).filter(o => V[o.v] && V[o.v].ile).map(o => ({ v: o.v, n: o.n, ile: V[o.v].ile, h: o.v }));
    if (!O.length) Object.entries(V).filter(([, x]) => x.ile).forEach(([v, x]) => O.push({ v, n: x.n, ile: x.ile, h: '' }));   // jedna miejscowość z ofertami: strona województwa nie ma wtedy pola miasta
    return [s, { n, ile: SW.ileOfert(L), miasta: O }]; }));
}

// ---------- /dla-mediow/ i strona województwa ----------
// adres z miastem (w mailach do redakcji – nie zmieniać): /dla-mediow/#portal=podlaskie/bialystok-okolice
// wybór województwa i miasta, podgląd i kod – wspólne dla obu układów /dla-mediow/ (N411: w nowym część otwiera i przewija strony_media.js)
const wyborJs = (baza, nowa = false) => `<script>(function(){${KOD_JS}
var w=document.getElementById('ro-w'),m=document.getElementById('ro-m'),D=null,C='';
function kod(){var o=m.options[m.selectedIndex],x={w:w.value,wn:w.options[w.selectedIndex].text,v:m.value,n:o.getAttribute('data-n')||'',h:o.getAttribute('data-h')||''};
document.getElementById('kod-okolica').value=kodR(x);var p=document.getElementById('ro-p'),u='${baza}${KAT_A}'+x.w+'/'+(x.v?'?miasto='+x.v:'');if(p.getAttribute('src')!==u){var q=p.cloneNode(false);q.setAttribute('src',u);p.parentNode.replaceChild(q,p)}}
function miasta(){while(m.options.length>1)m.remove(1);m.value='';((D||{})[w.value]||{miasta:[]}).miasta.forEach(function(x){var o=document.createElement('option');o.value=x.v;o.textContent=x.n+' ('+x.ile+')';o.setAttribute('data-n',x.n);o.setAttribute('data-h',x.h);m.appendChild(o)});if(C&&D){var z=C.replace(/-okolice$/,'');m.value=C;if(m.selectedIndex<0)m.value=z;if(m.selectedIndex<0)m.value=z+'-okolice';if(m.selectedIndex<0)m.value=''}}
function adres(){var h=${nowa ? '/^#(?:okolica|portal)=([a-z-]+)(?:\\/([a-z-]+))?$/' : '/^#okolica=([a-z-]+)$/'}.exec(location.hash);if(!h||![].some.call(w.options,function(o){return o.value===h[1]}))return;w.value=h[1];C=h[2]||'';miasta();if(D||!C)kod()${nowa ? '' : ";document.getElementById('okolica').scrollIntoView()"}}
w.addEventListener('change',function(){C='';miasta();kod()});m.addEventListener('change',function(){C='';kod()});adres();addEventListener('hashchange',adres);
fetch('${baza}${KAT_A}miasta.json').then(function(r){return r.json()}).then(function(d){D=d;miasta();kod()}).catch(function(){kod()})})()</script>`;
const sekcjaMedia = (baza = '') => { const [n0, s0] = WOJ[0], o = { w: s0, wn: n0, v: '', n: '', h: '' };
  return `<h2 id="okolica">Co robić w okolicy – ramka na Twoją stronę</h2>
<p>Dla portali lokalnych: 5–6 najbliższych darmowych i tanich wyjść w Twoim mieście albo województwie. Za darmo, bez reklam i ciasteczek. Oferty zmieniają się same.</p>
<div class="dm-ok"><label for="ro-w">Województwo</label><select id="ro-w">${WOJ.map(([n, s]) => `<option value="${s}">${escR(n)}</option>`).join('')}</select>
<label for="ro-m">Miasto lub gmina</label><select id="ro-m"><option value="">Całe województwo</option></select></div>
<p class="dm-ram-pod">Tak wygląda ramka:</p>
<div class="dm-ramka dm-ro"><iframe id="ro-p" src="${baza}${KAT_A}${s0}/" title="Podgląd ramki „Co robić w okolicy”" style="width:100%;height:${WYS}px;border:0" loading="lazy"></iframe></div>
<textarea id="kod-okolica" class="kod" rows="5" readonly aria-label="Kod ramki do wklejenia">${escR(kod(o))}</textarea>
<button type="button" class="kopiuj" data-kod="kod-okolica">Kopiuj kod</button>
<p class="small">Wklej kod w trybie HTML (WordPress: blok „Własny HTML”). Gdy w mieście nie ma ofert, ramka pokazuje całe województwo.</p>
${wyborJs(baza)}
`; };
// strona województwa w „W okolicy”: dyskretny zwinięty link na dole
const wklejWoj = (s, baza = '') => `<details class="zgl we-mst"><summary>Wklej te oferty na swoją stronę</summary><p class="pyt">Prowadzisz portal albo stronę miasta? <a href="${baza}/dla-mediow/#okolica=${s}">Weź gotową ramkę za darmo</a>. <a href="${baza}${KAT_A}${s}/">Zobacz, jak wygląda</a>.</p></details>`;

// ---------- fabryka: gotowy adres i kod dla miasta portalu ----------
// nazwa miasta (albo województwa) → { w, wn, v, n, h, ile, adres, kod }; domyślnie „<miasto> i okolice”, gdy jest taka aglomeracja; miasta nie ma na liście = całe województwo (v: '')
function dlaMiasta(D, miasto, woj, samo) {
  const q = slug(miasto || ''), W = WOJ.filter(w => !woj || w[0] === woj || w[1] === woj), zn = x => ({ ...x, adres: `${ORIGIN}${KAT_A}${x.w}/${x.v ? '?miasto=' + x.v : ''}`, kod: kod(x) });
  for (const [n, s] of W) { const L = D.karty.filter(k => k.woj === s), V = miasta(s, L, D.zw), a = !samo && Object.keys(V).find(v => v === q + '-okolice') || !samo && Object.keys(V).find(v => /-okolice$/.test(v) && slug(V[v].m[0]) === q), v = a || (V[q] ? q : ''); if (v) return zn({ w: s, wn: n, v, n: V[v].n, h: V[v].h, ile: V[v].ile, lista: L.filter(k => V[v].m.includes(k.miasto)) }); }
  const w = W.length === 1 ? W[0] : WOJ.find(x => x[1] === q); if (!w) return null;
  const L = D.karty.filter(k => k.woj === w[1]); return zn({ w: w[1], wn: w[0], v: '', n: '', h: '', ile: SW.ileOfert(L), lista: L });
}
function wczytajDane(dzis = new Intl.DateTimeFormat('sv-SE', { timeZone: 'Europe/Warsaw' }).format(new Date())) {   // z plików repo strony (katalog bieżący = repo strony)
  const fs = require('fs'), okno = {}; new Function('window', fs.readFileSync('dane.js', 'utf8'))(okno);
  return Object.assign(SO.dane(SW.wczytaj(fs, dzis), require('./strony_tydzien.js').wczytaj(fs, dzis), okno.ILE), { zw: zwykle(dzis) });
}
if (require.main === module) {
  process.chdir(__dirname); const [co, m] = process.argv.slice(2), D = wczytajDane();
  if (co === 'lista') Object.entries(listaMiast(D)).forEach(([s, x]) => console.log(`${s} (${x.ile}): ${x.miasta.map(o => `${o.v} ${o.ile}`).join(', ')}`));
  else if (co === 'kod' && m) { const x = dlaMiasta(D, m, '', process.argv.includes('--samo-miasto')); if (!x) { console.error(`Nie znam miasta „${m}” – podaj województwo albo nazwę z: node strony_ramka.js lista`); process.exit(1); } console.log(`${x.adres}\nOfert dziś: ${x.ile}\n\n${x.kod}`); }
  else { console.log('Użycie: node strony_ramka.js kod "Białystok" [--samo-miasto] | node strony_ramka.js lista'); process.exit(2); }
}
module.exports = { KAT_A, WYS, ramka, wybierzR, minelaR, daneR, miasta, strona, listaMiast, zwykle, sekcjaMedia, wyborJs, wklejWoj, kod, dlaMiasta, wczytajDane };
