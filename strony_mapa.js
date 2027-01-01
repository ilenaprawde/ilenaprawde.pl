// Próba mapy miejsc „W okolicy” (1.01.2027, zgoda właściciela na próbę): /proba/mapa/ – jedno województwo, żywe strony bez zmian.
//   Karty te same co na stronie województwa (oferty + zwykłe ceny); punkt tylko z dane/mapa_miejsca.json (adres od organizatora, współrzędne GUGiK) – nigdy zgadywany.
//   Mapa: MapLibre (lib/maplibre, u nas), tło OpenFreeMap / OpenStreetMap (jedyne zapytania na zewnątrz). „Najbliżej mnie” liczy odległość w telefonie, położenia nigdzie nie wysyłamy.
const fs = require('fs'), path = require('path');
const SW = require('./strony_weekend.js'), SO = require('./strony_okolica.js'), ZW = require('./strony_zwykle.js');
const M = JSON.parse(fs.readFileSync(path.join(__dirname, 'dane/mapa_miejsca.json'), 'utf8')), REG = M.reguly.map(x => [new RegExp(x.r), x.p]);
const RODZ = { lod: ['Lodowiska', '#2563EB'], bas: ['Baseny i sauny', '#0891B2'], muz: ['Muzea', '#7C3AED'], kin: ['Kina i teatry', '#DB2777'], dzi: ['Sale zabaw', '#EA8A00'], kre: ['Kręgle i bilard', '#8B5E34'], zoo: ['Zoo i nauka', '#2E9E4F'], nar: ['Narty', '#0F766E'], inn: ['Inne', '#5F6B7A'] };
const GRU = Object.fromEntries(Object.entries(M.grupy).map(([k, v]) => [k, v.map(([w, p]) => [new RegExp(w, 'i'), p])])), dom = u => { try { return new URL(u).host.replace(/^www\./, ''); } catch (e) { return ''; } };
const punktyK = k => { if (k.woj !== 'mazowieckie') { const ad = /^(?:ul\. )?(.+ \d+\w?(?:\/\d+\w?)?), (.+)$/.exec(k.adres || ''), ka = ad && ad[2] + ', ' + ad[1]; if (ka && M.punkty[ka]) return [ka]; const g = (GRU[k.miasto + '|' + dom(k.url)] || []).find(x => x[0].test(k.t)); return g && M.punkty[g[1]] ? [g[1]] : []; } const s = `${k.url} | ${k.org || ''} | ${k.t}`, r = REG.find(x => x[0].test(s)); return r ? r[1].filter(p => M.punkty[p]) : []; };
const RN = { darmo: 'Za darmo', taniej: 'Promocja', niedroga: 'Niedrogo' };
function daneW(s, D) {
  const L = SW.bazowa(D.karty.filter(k => k.woj === s)), ob = SO.obrazek(L, D.dzis), P = {}, bez = [];
  const skr = n => n.replace(/^Agencja Rozwoju Miasta Siedlce – /, '').replace(/ \((Aktywna Warszawa|ICDS)\)$/, '');
  const of = L.map(k => { const C = SW.cenaK(k); return { k, o: { c: C.kw, w: k.rodzaj === 'darmo' ? 0 : k.za === 'brak' || k.kw == null ? null : k.kw, r: k.rodzaj[0], n: RN[k.rodzaj], t: k.t, kd: ob[k.id].gdzie.split(' · ').slice(1).join(' · '), m2: skr(k.org || k.t), g: ZW.grupa(k), u: `/weekend/${s}/#w-${k.id}` } }; })
    .concat(ZW.karty(s, D.dzis).map(k => ({ k, o: { c: SW.kwota(k.kw), w: k.kw, r: 'z', n: 'Zwykła cena', t: k.t, kd: 'Godziny sprawdź przed wyjściem', m2: k.t, g: ZW.grupa(k), u: k.url } })));
  of.forEach(({ k, o }) => { const p = punktyK(k); if (!p.length) return bez.push(Object.assign({ m: k.miasto }, o)); p.forEach(a => (P[a] = P[a] || { a: M.punkty[a].a, y: M.punkty[a].y, x: M.punkty[a].x, o: [] }, P[a].o.push(o))); });
  return { pk: Object.values(P).map(x => ({ a: x.a, y: x.y, x: x.x, o: x.o })), bez, ile: of.length };
}
function dane(D) {
  const pk = [], bez = [], R = new Map(); let ile = 0;
  SW.WOJ.forEach(([, s]) => { const X = daneW(s, D); ile += X.ile; X.pk.forEach(p => { const k = p.y + '|' + p.x; if (R.has(k)) R.get(k).o.push(...p.o); else { p.v = s; R.set(k, p); pk.push(p); } }); X.bez.forEach(o => bez.push(Object.assign(o, { v: s }))); });
  return { pk, bez, ile };
}
function przegladarka(DN, RO) {
  var g = function (i) { return document.getElementById(i); }, woj = '', rodz = '', cena = '', ja = null, akt = -1, lim = 20, mapa = null, gotowa = false;
  function el(t, k, x) { var e = document.createElement(t); if (k) e.className = k; if (x != null) e.textContent = x; return e; }
  function km(p) { var R = 6371, r = Math.PI / 180, a = Math.pow(Math.sin((p.y - ja[0]) * r / 2), 2) + Math.cos(ja[0] * r) * Math.cos(p.y * r) * Math.pow(Math.sin((p.x - ja[1]) * r / 2), 2); return 2 * R * Math.asin(Math.sqrt(a)); }
  function pas(o) { return (!rodz || o.g === rodz) && (!cena || o.r === cena); }
  function lista() { var W = []; DN.pk.forEach(function (p, i) { if (woj && p.v !== woj) return; var o = p.o.filter(pas); if (o.length) W.push({ i: i, p: p, o: o }); }); if (ja) W.sort(function (a, b) { return km(a.p) - km(b.p); }); return W; }
  function nazwa(o) { var N = []; if (o.length === 1) return o[0].t.split(' – ')[0]; o.forEach(function (x) { if (!N.some(function (n) { return n.indexOf(x.m2) >= 0 || x.m2.indexOf(n) >= 0; })) N.push(x.m2); }); return N.slice(0, 2).join(', ') + (N.length > 2 ? ' i inne' : ''); }
  function gl(o) { var c = {}, n = '', k; o.forEach(function (x) { c[x.g] = (c[x.g] || 0) + 1; }); for (k in c) if (!n || c[k] > c[n]) n = k; return n; }
  function etyk(o) { var m = null, r = {}; o.forEach(function (x) { if (x.w != null && (m == null || x.w < m)) m = x.w; r[x.w] = 1; }); if (m == null) return ''; var z = (m % 1 ? m.toFixed(2).replace('.', ',') : m) + ' zł'; return Object.keys(r).length > 1 ? 'od ' + z : z; }
  function geo(W) { return { type: 'FeatureCollection', features: W.map(function (x) { return { type: 'Feature', properties: { i: x.i, k: RO[gl(x.o)][1], e: etyk(x.o) }, geometry: { type: 'Point', coordinates: [x.p.x, x.p.y] } }; }) }; }
  function oferta(o) { var l = el('li'), a = el('a'); a.href = o.u; if (/^http/.test(o.u)) { a.target = '_blank'; a.rel = 'noopener nofollow'; } a.appendChild(el('span', 'c', o.c)); a.appendChild(el('span', 'z ' + o.r, o.n)); a.appendChild(el('span', 't', o.t)); a.appendChild(el('small', '', (o.m ? o.m + ' · ' : '') + o.kd)); l.appendChild(a); return l; }
  function rys() { var W = lista(), U = g('mp-li'), n = 0, B = DN.bez.filter(function (o) { return (!woj || o.v === woj) && pas(o); }); W.forEach(function (x) { n += x.o.length; }); U.textContent = '';
    g('mp-ile').textContent = W.length ? 'Miejsca na mapie: ' + W.length + (ja ? ' – od najbliższego' : '') : 'Brak takich miejsc na mapie. Zmień wybór.';
    var C = {}; DN.pk.forEach(function (p) { if (woj && p.v !== woj) return; var m = {}; p.o.forEach(function (o) { if (!cena || o.r === cena) m[o.g] = 1; }); for (var k in m) C[k] = (C[k] || 0) + 1; }); [].forEach.call(document.querySelectorAll('#mp-r button'), function (b) { var v = b.getAttribute('data-v'); if (!v) return; b.lastChild.textContent = RO[v][0] + ' (' + (C[v] || 0) + ')'; b.hidden = !C[v] && v !== rodz; });
    if (akt >= 0) W.sort(function (a, b) { return (b.i === akt) - (a.i === akt); });
    W.slice(0, lim).forEach(function (x) { var l = el('li', x.i === akt ? 'akt' : ''), b = el('button', 'mp-m'), t = el('b'), k = el('i', 'ko'), u = el('ul', 'mp-of'), e = etyk(x.o); k.style.background = RO[gl(x.o)][1]; b.type = 'button'; t.appendChild(k); t.appendChild(document.createTextNode(nazwa(x.o))); b.appendChild(t);
      b.appendChild(el('span', '', x.p.a + (ja ? ' · ' + km(x.p).toFixed(1).replace('.', ',') + ' km' : ''))); b.appendChild(el('span', '', (x.o.length > 1 ? 'Oferty: ' + x.o.length + (e ? ' · ' : '') : '') + e)); b.setAttribute('aria-expanded', x.i === akt ? 'true' : 'false'); u.hidden = x.i !== akt; x.o.forEach(function (o) { u.appendChild(oferta(o)); });
      b.addEventListener('click', function () { wybierz(x.i === akt ? -1 : x.i, true); }); l.appendChild(b); l.appendChild(u); U.appendChild(l); });
    g('mp-wi').hidden = W.length <= lim; g('mp-wi').textContent = 'Pokaż więcej (' + (W.length - lim) + ')';
    g('mp-bez').hidden = !B.length; g('mp-bn').textContent = 'Bez punktu na mapie (' + B.length + ')'; var bl = g('mp-bl'); bl.textContent = ''; B.slice(0, 60).forEach(function (o) { bl.appendChild(oferta(o)); }); if (B.length > 60) bl.appendChild(el('li', 'mp-uw', 'Wybierz województwo, żeby zobaczyć resztę.'));
    if (gotowa) { mapa.getSource('m').setData(geo(W)); mapa.setFilter('akt', ['==', ['get', 'i'], akt]); } }
  function wybierz(i, leci) { akt = i; lim = 20; rys(); if (i < 0) return; var l = g('mp-li').firstChild, lw = g('mp-lw'); if (gotowa && leci) mapa.easeTo({ center: [DN.pk[i].x, DN.pk[i].y], zoom: Math.max(mapa.getZoom(), 13) }); if (lw.scrollHeight > lw.clientHeight + 4) lw.scrollTop = 0; else if (!leci && l) l.scrollIntoView({ behavior: 'smooth', block: 'nearest' }); }
  function ramy(W, m) { var b = new maplibregl.LngLatBounds(); W.forEach(function (x) { b.extend([x.p.x, x.p.y]); }); if (W.length) mapa.fitBounds(b, { padding: 45, maxZoom: 13, duration: m ? 500 : 0 }); }
  function filtr(q, f) { [].forEach.call(document.querySelectorAll(q + ' button'), function (b) { b.addEventListener('click', function () { f(b.getAttribute('data-v')); akt = -1; lim = 20; [].forEach.call(document.querySelectorAll(q + ' button'), function (x) { x.setAttribute('aria-pressed', x === b ? 'true' : 'false'); }); rys(); if (gotowa) ramy(lista(), true); }); }); }
  filtr('#mp-r', function (v) { rodz = v; });
  g('mp-w').addEventListener('change', function () { woj = this.value; akt = -1; lim = 20; try { history.replaceState(null, '', woj ? '#' + woj : location.pathname); } catch (e) {} rys(); if (gotowa) ramy(lista(), true); });
  (function () { var h = location.hash.slice(1); if (h && [].some.call(g('mp-w').options, function (o) { return o.value === h; })) { g('mp-w').value = h; woj = h; } })();
  g('mp-c').addEventListener('change', function () { cena = this.value; akt = -1; lim = 20; rys(); });
  g('mp-wi').addEventListener('click', function () { lim += 20; rys(); });
  g('mp-ja').addEventListener('click', function () { var b = this, s = g('mp-js'); if (ja) { ja = null; b.textContent = 'Najbliżej mnie'; akt = -1; rys(); return; } if (!navigator.geolocation) { s.textContent = 'Ten telefon nie podaje położenia.'; return; } s.textContent = 'Sprawdzam położenie…';
    navigator.geolocation.getCurrentPosition(function (p) { ja = [p.coords.latitude, p.coords.longitude]; b.textContent = 'Wyłącz „najbliżej”'; s.textContent = ''; akt = -1; rys(); if (gotowa) { var W = lista().slice(0, 4), x = new maplibregl.LngLatBounds(); x.extend([ja[1], ja[0]]); W.forEach(function (w) { x.extend([w.p.x, w.p.y]); }); mapa.fitBounds(x, { padding: 60, maxZoom: 13 }); } }, function () { s.textContent = 'Nie udało się odczytać położenia. Wybierz miejsce na mapie.'; }, { maximumAge: 300000, timeout: 10000 }); });
  rys();
  function blad() { if (!gotowa) g('mapa').innerHTML = '<p class="mp-bl">Mapa się nie wczytała. Miejsca są na liście.</p>'; }
  if (!window.maplibregl) return blad();
  try { mapa = new maplibregl.Map({ container: 'mapa', style: 'https://tiles.openfreemap.org/styles/bright', center: [19.3, 52], zoom: 5, cooperativeGestures: matchMedia('(pointer:coarse)').matches, attributionControl: { compact: true }, dragRotate: false, pitchWithRotate: false, locale: { 'CooperativeGesturesHandler.WindowsHelpText': 'Przytrzymaj Ctrl i przewiń, żeby przybliżyć mapę', 'CooperativeGesturesHandler.MacHelpText': 'Przytrzymaj ⌘ i przewiń, żeby przybliżyć mapę', 'CooperativeGesturesHandler.MobileHelpText': 'Przesuwaj mapę dwoma palcami', 'NavigationControl.ZoomIn': 'Przybliż', 'NavigationControl.ZoomOut': 'Oddal' } }); } catch (e) { return blad(); }
  window.ILE_MAPA = mapa; mapa.touchZoomRotate.disableRotation(); mapa.addControl(new maplibregl.NavigationControl({ showCompass: false }), 'top-right'); ramy(lista());
  mapa.on('load', function () { gotowa = true; mapa.getStyle().layers.forEach(function (l) { var t = l.layout && l.layout['text-field']; if (t && /name/.test(JSON.stringify(t))) mapa.setLayoutProperty(l.id, 'text-field', ['coalesce', ['get', 'name:pl'], ['get', 'name']]); }); var F = ['Noto Sans Bold'];
    mapa.addSource('m', { type: 'geojson', data: geo(lista()), cluster: true, clusterRadius: 42, clusterMaxZoom: 13 });
    mapa.addLayer({ id: 'gr', type: 'circle', source: 'm', filter: ['has', 'point_count'], paint: { 'circle-color': '#1C1B19', 'circle-radius': ['step', ['get', 'point_count'], 17, 10, 21, 30, 26], 'circle-stroke-color': '#FFD93B', 'circle-stroke-width': 3 } });
    mapa.addLayer({ id: 'grn', type: 'symbol', source: 'm', filter: ['has', 'point_count'], layout: { 'text-field': ['to-string', ['get', 'point_count']], 'text-font': F, 'text-size': 15, 'text-allow-overlap': true }, paint: { 'text-color': '#fff' } });
    mapa.addLayer({ id: 'akt', type: 'circle', source: 'm', filter: ['==', ['get', 'i'], -1], paint: { 'circle-color': '#FFD93B', 'circle-radius': 18, 'circle-stroke-color': '#1C1B19', 'circle-stroke-width': 2 } });
    mapa.addLayer({ id: 'pk', type: 'circle', source: 'm', filter: ['!', ['has', 'point_count']], paint: { 'circle-color': ['get', 'k'], 'circle-radius': 10, 'circle-stroke-color': '#fff', 'circle-stroke-width': 3 } });
    mapa.addLayer({ id: 'pkn', type: 'symbol', source: 'm', filter: ['!', ['has', 'point_count']], layout: { 'text-field': ['get', 'e'], 'text-font': F, 'text-size': 14, 'text-anchor': 'top', 'text-offset': [0, 0.95], 'text-optional': true }, paint: { 'text-color': '#1C1B19', 'text-halo-color': '#fff', 'text-halo-width': 2.5 } });
    mapa.on('click', 'gr', function (e) { var f = e.features[0]; mapa.getSource('m').getClusterExpansionZoom(f.properties.cluster_id).then(function (z) { mapa.easeTo({ center: f.geometry.coordinates, zoom: z + 0.4 }); }); });
    ['pk', 'pkn'].forEach(function (w) { mapa.on('click', w, function (e) { wybierz(e.features[0].properties.i); }); });
    ['gr', 'pk', 'pkn'].forEach(function (w) { mapa.on('mouseenter', w, function () { mapa.getCanvas().style.cursor = 'pointer'; }); mapa.on('mouseleave', w, function () { mapa.getCanvas().style.cursor = ''; }); });
    rys(); });
  setTimeout(blad, 15000);
}
// html = żywa strona województwa; zostaje nagłówek, menu i stopka
function proba(html, D, h) {
  const X = dane(D), c = {}; X.pk.forEach(p => [...new Set(p.o.map(o => o.g))].forEach(g => { c[g] = (c[g] || 0) + 1; }));
  const gl = `<section class="card mp-gl" aria-labelledby="h1"><h1 id="h1">Co robić w okolicy – mapa</h1><p class="pyt">Wybierz województwo i rodzaj miejsca albo kliknij punkt.</p>
<div class="mp-rz" id="mp-r" role="group" aria-label="Rodzaj miejsca"><button type="button" data-v="" aria-pressed="true">Wszystkie</button>${Object.keys(RODZ).filter(g => c[g]).map(g => `<button type="button" data-v="${g}" aria-pressed="false"><i style="background:${RODZ[g][1]}"></i>${RODZ[g][0]} (${c[g]})</button>`).join('')}</div>
<div class="mp-pas"><select id="mp-w" aria-label="Województwo"><option value="">Cała Polska</option>${SW.WOJ.map(([n, s]) => `<option value="${s}">${n}</option>`).join('')}</select><select id="mp-c" aria-label="Cena"><option value="">Każda cena</option><option value="d">Za darmo</option><option value="t">Promocje</option><option value="n">Niedrogie</option><option value="z">Zwykłe ceny</option></select><button type="button" id="mp-ja">Najbliżej mnie</button><span id="mp-js" role="status"></span></div>
<div class="mp-dwa"><div id="mapa" role="region" aria-label="Mapa miejsc"></div><div class="mp-lw" id="mp-lw"><p class="mp-ile" id="mp-ile" role="status"></p><ul class="mp-li" id="mp-li"></ul><button type="button" class="mp-wi" id="mp-wi" hidden></button>
<details class="zgl" id="mp-bez" hidden><summary id="mp-bn"></summary><p class="mp-uw">Nie znamy jeszcze dokładnego adresu, więc nie zgadujemy.</p><ul class="mp-of" id="mp-bl"></ul></details></div></div>
<p class="mp-uw">Adresy ze stron organizatorów, położenie z państwowego rejestru adresów (GUGiK), przy kilku krótkich ulicach z dokładnością do ulicy. Odległość liczymy w linii prostej w Twoim telefonie, położenia nigdzie nie wysyłamy. Tło mapy: OpenFreeMap, © OpenStreetMap.</p></section>`;
  const main = html.indexOf('<main'), po = html.indexOf('>', main) + 1, st = html.search(/<footer|<div class="stopka|<div class="st\b/), kon = html.indexOf('</main>');
  const stopka = (/<footer[\s\S]*?<\/footer>/.exec(html.slice(main, kon)) || [''])[0];
  return h.proba(html.slice(0, po) + '\n' + gl + '\n' + stopka + '\n</main>\n</body>\n</html>\n', '').replace(/<title>[^<]*/, '<title>Próba – mapa miejsc').replace('</head>', `<link rel="stylesheet" href="/lib/maplibre/maplibre-gl.css">\n<link rel="stylesheet" href="/mapa.css?v=${h.V('mapa.css')}">\n</head>`).replace(/<body class="/, '<body class="mapage ')
    .replace('</body>', `<script src="/lib/maplibre/maplibre-gl.js"></script>\n<script>(${SO.zwarty(przegladarka.toString())})(${SW.wSkrypt(X)},${SW.wSkrypt(RODZ)})</script>\n</body>`);
}
module.exports = { dane, daneW, proba, punktyK, M };
