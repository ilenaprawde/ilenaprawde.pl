// Mapa miejsc „W okolicy”: /weekend/mapa/ (na żywo od 1.01.2027, zgoda właściciela); na stronach województw ta sama mapa od razu (mapka), filtry strony działają też na niej.
//   Karty te same co na stronie województwa (oferty + zwykłe ceny); punkt tylko z dane/mapa_miejsca.json (adres od organizatora, współrzędne GUGiK) – nigdy zgadywany.
//   Mapa: MapLibre (lib/maplibre, u nas), tło OpenFreeMap / OpenStreetMap. „Najbliżej mnie” liczy odległość w telefonie, położenia nigdzie nie wysyłamy.
//   Wpisany adres: po „Szukaj” pyta państwowy rejestr adresów (GUGiK, services.gugik.gov.pl); miejscowości z naszej listy – bez pytania. Nic nie zapisujemy, adres nie trafia do paska adresu ani liczników.
const fs = require('fs'), path = require('path');
const SW = require('./strony_weekend.js'), SO = require('./strony_okolica.js'), ZW = require('./strony_zwykle.js');
const M = JSON.parse(fs.readFileSync(path.join(__dirname, 'dane/mapa_miejsca.json'), 'utf8')), REG = M.reguly.map(x => [new RegExp(x.r), x.p]);
const RODZ = { lod: ['Lodowiska', '#2563EB'], bas: ['Baseny i sauny', '#0891B2'], muz: ['Muzea', '#7C3AED'], kin: ['Kina i teatry', '#DB2777'], dzi: ['Sale zabaw', '#EA8A00'], kre: ['Kręgle i bilard', '#8B5E34'], zoo: ['Zoo i nauka', '#2E9E4F'], prz: ['Parki rozrywki', '#E11D48'], pod: ['Podziemia', '#44403C'], wie: ['Widoki i kolejki', '#0369A1'], nar: ['Narty', '#0F766E'], inn: ['Inne', '#5F6B7A'] };
const GRU = Object.fromEntries(Object.entries(M.grupy).map(([k, v]) => [k, v.map(([w, p]) => [new RegExp(w, 'i'), p])])), dom = u => { try { return new URL(u).host.replace(/^www\./, ''); } catch (e) { return ''; } };
const punktyK = k => { if (k.woj !== 'mazowieckie') { const ad = /^(?:ul\. )?(.+ \d+\w?(?:\/\d+\w?)?), (.+)$/.exec(k.adres || ''), ka = ad && ad[2] + ', ' + ad[1]; if (ka && M.punkty[ka]) return [ka]; const g = (GRU[k.miasto + '|' + dom(k.url)] || []).find(x => x[0].test(k.t)); return g ? [].concat(g[1]).filter(p => M.punkty[p]) : []; } const s = `${k.url} | ${k.org || ''} | ${k.t}`, r = REG.find(x => x[0].test(s)); return r ? r[1].filter(p => M.punkty[p]) : []; };
// miejsca tylko na mapie (1.01.2027): sezonowe albo bez ceny w tekście strony; cena starsza niż 60 dni znika
const MA = (() => { try { return JSON.parse(fs.readFileSync(path.join(__dirname, 'dane/mapa_atrakcje.json'), 'utf8')).miejsca; } catch (e) { return []; } })();
const maO = (k, dzis) => { const c = k.kw != null && (new Date(dzis) - new Date(k.zrd)) / 864e5 <= 60; return { c: c ? SW.kwota(k.kw) : 'Cena na stronie', w: c ? k.kw : null, r: 'b', n: /^(Sezon|Zamkni|Otwarcie|Nieczynn|Czynne od|Zimą zamkn)/.test(k.sez) ? 'Sezonowo' : c ? 'Zwykła cena' : 'Sprawdź', t: k.t, kd: k.sez, m2: k.t, g: k.g, u: k.url, i: 'ma-' + k.id, mi: k.miasto }; };
const RN = { darmo: 'Za darmo', taniej: 'Promocja', niedroga: 'Niedrogo' };
function daneW(s, D) {
  const L = SW.bazowa(D.karty.filter(k => k.woj === s)), ob = SO.obrazek(L, D.dzis), P = {}, bez = [];
  const skr = n => n.replace(/^Agencja Rozwoju Miasta Siedlce – /, '').replace(/ \((Aktywna Warszawa|ICDS)\)$/, '');
  const of = L.map(k => { const C = SW.cenaK(k); return { k, o: { c: C.kw, w: k.rodzaj === 'darmo' ? 0 : k.za === 'brak' || k.kw == null ? null : k.kw, r: k.rodzaj[0], n: RN[k.rodzaj], t: k.t, kd: ob[k.id].gdzie.split(' · ').slice(1).join(' · '), m2: skr(k.org || k.t), g: ZW.grupa(k), u: `/weekend/${s}/#w-${k.id}`, i: k.id } }; })
    .concat(ZW.karty(s, D.dzis).map(k => ({ k, o: { c: SW.kwota(k.kw), w: k.kw, r: 'z', n: 'Zwykła cena', t: k.t, kd: k.g && k.war ? k.war + ' Godziny sprawdź przed wyjściem.' : 'Godziny sprawdź przed wyjściem', m2: k.t, g: ZW.grupa(k), u: k.url, i: k.id } })))
    .concat(MA.filter(k => k.woj === s).map(k => ({ k, o: maO(k, D.dzis) })));
  of.forEach(({ k, o }) => { const p = k.p ? [k.p].filter(x => M.punkty[x]) : punktyK(k); if (!p.length) return bez.push(Object.assign({ m: k.miasto }, o)); p.forEach(a => (P[a] = P[a] || { a: M.punkty[a].a, y: M.punkty[a].y, x: M.punkty[a].x, o: [] }, P[a].o.push(o))); });
  return { pk: Object.values(P).map(x => ({ a: x.a, y: x.y, x: x.x, o: x.o })), bez, ile: of.length };
}
function dane(D) {
  const pk = [], bez = [], R = new Map(); let ile = 0;
  SW.WOJ.forEach(([, s]) => { const X = daneW(s, D); ile += X.ile; X.pk.forEach(p => { const k = p.y + '|' + p.x; if (R.has(k)) R.get(k).o.push(...p.o); else { p.v = s; R.set(k, p); pk.push(p); } }); X.bez.forEach(o => bez.push(Object.assign(o, { v: s }))); });
  return { pk, bez, ile };
}
// punkty, grupy i ceny – wspólne dla dużej mapy i mapy na stronie województwa
function warstwy(mapa, dane, wybierz) {
  mapa.getStyle().layers.forEach(function (l) { var t = l.layout && l.layout['text-field']; if (t && /name/.test(JSON.stringify(t))) mapa.setLayoutProperty(l.id, 'text-field', ['coalesce', ['get', 'name:pl'], ['get', 'name']]); }); var F = ['Noto Sans Bold'];
  mapa.addSource('m', { type: 'geojson', data: dane, cluster: true, clusterRadius: 42, clusterMaxZoom: 13 });
  mapa.addLayer({ id: 'gr', type: 'circle', source: 'm', filter: ['has', 'point_count'], paint: { 'circle-color': '#1C1B19', 'circle-radius': ['step', ['get', 'point_count'], 17, 10, 21, 30, 26], 'circle-stroke-color': '#FFD93B', 'circle-stroke-width': 3 } });
  mapa.addLayer({ id: 'grn', type: 'symbol', source: 'm', filter: ['has', 'point_count'], layout: { 'text-field': ['to-string', ['get', 'point_count']], 'text-font': F, 'text-size': 15, 'text-allow-overlap': true }, paint: { 'text-color': '#fff' } });
  mapa.addLayer({ id: 'akt', type: 'circle', source: 'm', filter: ['==', ['get', 'i'], -1], paint: { 'circle-color': '#FFD93B', 'circle-radius': 18, 'circle-stroke-color': '#1C1B19', 'circle-stroke-width': 2 } });
  mapa.addLayer({ id: 'pk', type: 'circle', source: 'm', filter: ['!', ['has', 'point_count']], paint: { 'circle-color': ['get', 'k'], 'circle-radius': 10, 'circle-stroke-color': '#fff', 'circle-stroke-width': 3 } });
  mapa.addLayer({ id: 'pkn', type: 'symbol', source: 'm', filter: ['!', ['has', 'point_count']], layout: { 'text-field': ['get', 'e'], 'text-font': F, 'text-size': 14, 'text-anchor': 'top', 'text-offset': [0, 0.95], 'text-optional': true }, paint: { 'text-color': '#1C1B19', 'text-halo-color': '#fff', 'text-halo-width': 2.5 } });
  mapa.on('click', 'gr', function (e) { var f = e.features[0]; mapa.getSource('m').getClusterExpansionZoom(f.properties.cluster_id).then(function (z) { mapa.easeTo({ center: f.geometry.coordinates, zoom: z + 0.4 }, { reczne: 1 }); }); });
  ['pk', 'pkn'].forEach(function (w) { mapa.on('click', w, function (e) { wybierz(e.features[0].properties.i); }); });
  ['gr', 'pk', 'pkn'].forEach(function (w) { mapa.on('mouseenter', w, function () { mapa.getCanvas().style.cursor = 'pointer'; }); mapa.on('mouseleave', w, function () { mapa.getCanvas().style.cursor = ''; }); });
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
    g('mp-ile').textContent = W.length ? 'Miejsca na mapie: ' + W.length + (ja ? ', od najbliższego' : '') : 'Brak takich miejsc na mapie. Zmień wybór.';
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
  function skad(y, x, n) { ja = [y, x]; akt = -1; lim = 20; woj = ''; g('mp-w').value = ''; try { history.replaceState(null, '', location.pathname); } catch (e) {} g('mp-js').textContent = 'Od: ' + n; g('mp-wy').textContent = ''; g('mp-nie').hidden = false; rys(); pokaz(); }
  function pokaz() { if (!gotowa) return; mapa.getSource('ja').setData(punktJa()); if (!ja) return; var W = lista().slice(0, 4), q = new maplibregl.LngLatBounds(); q.extend([ja[1], ja[0]]); W.forEach(function (z) { q.extend([z.p.x, z.p.y]); }); mapa.fitBounds(q, { padding: 50, maxZoom: 14, duration: 500 }); }
  function punktJa() { return { type: 'FeatureCollection', features: ja ? [{ type: 'Feature', properties: {}, geometry: { type: 'Point', coordinates: [ja[1], ja[0]] } }] : [] }; }
  function powiedz(t) { g('mp-js').textContent = t; g('mp-wy').textContent = ''; }
  function bezSkad() { ja = null; akt = -1; g('mp-nie').hidden = true; g('mp-ad').value = ''; powiedz(''); rys(); if (gotowa) { pokaz(); ramy(lista(), true); } }
  g('mp-nie').addEventListener('click', bezSkad);
  g('mp-ja').addEventListener('click', function () { if (!navigator.geolocation) return powiedz('Ten telefon nie podaje położenia. Wpisz adres.'); powiedz('Szukam…');
    navigator.geolocation.getCurrentPosition(function (p) { g('mp-ad').value = ''; skad(p.coords.latitude, p.coords.longitude, 'Twoje miejsce'); }, function () { powiedz('Nie udało się ustalić położenia. Wpisz adres.'); }, { timeout: 12000, maximumAge: 300000 }); });
  // adres wpisany ręcznie
  function pl(t) { return t.toLowerCase().replace(/ł/g, 'l').normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/\b(ul|ulica|al|aleja|aleje|pl|plac|os|osiedle)\b\.?/g, ' ').replace(/[^a-z0-9/]+/g, ' ').trim(); }
  var MI = {}; DN.pk.forEach(function (p) { var m = p.a.split(', ').pop(), k = pl(m); if (/\d/.test(m)) return; (MI[k] = MI[k] || { n: m, y: 0, x: 0, l: 0, v: {} }); MI[k].y += p.y; MI[k].x += p.x; MI[k].l++; MI[k].v[p.v] = 1; });
  function duze(t) { return t.replace(/(^|[\s-])([a-ząćęłńóśźż])/g, function (m, a, b) { return a + b.toUpperCase(); }); }
  function warianty(q) { var t = duze(q.replace(/\b(ul|ulica)\b\.?\s*/gi, '').replace(/\b\d\d-\d{3}\b/g, '').replace(/\s+/g, ' ').replace(/^[ ,]+|[ ,]+$/g, '')), mi = function (x) { var z = MI[pl(x)]; return z ? z.n : x; }, c = t.split(/\s*,\s*/), W = [], m;
    if (c.length > 1) { var a = c[0], b = c.slice(1).join(' '); return /\d/.test(a) || !/\d/.test(b) && !MI[pl(a)] ? [mi(b) + ', ' + a, mi(a) + ', ' + b] : [mi(a) + ', ' + b, mi(b) + ', ' + a]; }
    if ((m = /^(.*\d+\s?[a-zA-Z]?(?:\/\d+\w?)?) ([^\d]+)$/.exec(t))) return [mi(m[2]) + ', ' + m[1]];
    var w = t.split(' '), i; if (!/\d/.test(t)) W.push(mi(t)); for (i = 1; i < w.length && i < 3; i++) W.push(mi(w.slice(0, i).join(' ')) + ', ' + w.slice(i).join(' ')); if (!/\d/.test(t)) for (i = 1; i < w.length && i < 3; i++) W.push(mi(w.slice(-i).join(' ')) + ', ' + w.slice(0, -i).join(' '));
    return W.slice(0, 5); }
  function opis(r) { return (r.street ? r.street + (r.number ? ' ' + r.number : '') + ', ' : '') + r.city + (!r.street && r.voivodeship ? ' (' + r.voivodeship + (r.county && r.county !== r.city ? ', powiat ' + r.county : '') + ')' : ''); }
  function wybor(R, t) { powiedz(t); R.slice(0, 6).forEach(function (r) { var b = el('button', '', opis(r)); b.type = 'button'; b.addEventListener('click', function () { skad(+r.y, +r.x, opis(r)); }); g('mp-wy').appendChild(b); }); }
  function ocen(a, R) { var c = a.split(', '), m = pl(c[0]), u = pl(c.slice(1).join(' ')), nr = (/(\d+ ?[a-z]?(?:\/\d+ ?[a-z]?)?)$/.exec(u) || [])[1], ul = nr ? u.slice(0, -nr.length).trim() : u; R = R.filter(function (r) { return pl(r.city || '') === m && isFinite(+r.y) && isFinite(+r.x); });
    if (!u) { var G = R.filter(function (r) { return r.commune === r.city && r.county === r.city; }); if (!G.length) G = R.filter(function (r) { return r.commune === r.city; }); return G.length === 1 ? { j: G[0] } : R.length === 1 ? { j: R[0] } : R.length ? { w: G.length ? G : R } : null; }
    var S = R.filter(function (r) { return ul.split(' ').every(function (z) { return pl(r.street || '').split(' ').indexOf(z) >= 0; }); }), J = S.filter(function (r) { return !nr || pl(r.number || '').replace(/ /g, '') === nr.replace(/ /g, ''); });
    return J.length === 1 ? { j: J[0] } : J.length ? { w: J } : S.length ? { w: S } : null; }
  function pytaj(a) { return fetch('https://services.gugik.gov.pl/uug/?request=GetAddress&srid=4326&location=' + encodeURIComponent(a), { referrerPolicy: 'no-referrer' }).then(function (o) { if (!o.ok) throw 0; return o.json(); }).then(function (j) { var R = j && j.results || {}; return Object.keys(R).map(function (k) { return R[k]; }); }); }
  var nrS = 0;
  g('mp-fo').addEventListener('submit', function (e) { e.preventDefault(); var q = g('mp-ad').value.trim().slice(0, 90), ten = ++nrS, zn = MI[pl(q)], W, i = 0, zap = null; if (q.length < 2) return powiedz('Wpisz miejscowość albo adres.');
    if (document.activeElement && matchMedia('(pointer:coarse)').matches) document.activeElement.blur(); if (zn && Object.keys(zn.v).length === 1) return skad(zn.y / zn.l, zn.x / zn.l, zn.n); powiedz('Szukam…'); W = warianty(q);
    (function dalej() { if (i >= W.length) return zap ? wybor(zap, 'Nie ma dokładnie takiego adresu. Wybierz:') : powiedz('Nie znamy takiego adresu. Sprawdź pisownię albo wpisz samą miejscowość.'); var a = W[i++];
      pytaj(a).then(function (R) { if (ten !== nrS) return; var o = ocen(a, R); if (o && o.j) return skad(+o.j.y, +o.j.x, opis(o.j)); if (o && !/, /.test(a)) return wybor(o.w, 'Która miejscowość?'); if (o && !zap) zap = o.w; dalej(); }, function () { if (ten === nrS) powiedz('Rejestr adresów nie odpowiada. Wpisz większe miasto albo spróbuj za chwilę.'); }); })(); });
  rys();
  function blad() { if (!gotowa) g('mapa').innerHTML = '<p class="mp-bl">Mapa się nie wczytała. Miejsca są na liście.</p>'; }
  if (!window.maplibregl) return blad();
  try { mapa = new maplibregl.Map({ container: 'mapa', style: 'https://tiles.openfreemap.org/styles/bright', center: [19.3, 52], zoom: 5, cooperativeGestures: matchMedia('(pointer:coarse)').matches, attributionControl: { compact: true }, dragRotate: false, pitchWithRotate: false, locale: { 'CooperativeGesturesHandler.WindowsHelpText': 'Przytrzymaj Ctrl i przewiń, żeby przybliżyć mapę', 'CooperativeGesturesHandler.MacHelpText': 'Przytrzymaj ⌘ i przewiń, żeby przybliżyć mapę', 'CooperativeGesturesHandler.MobileHelpText': 'Przesuwaj mapę dwoma palcami', 'NavigationControl.ZoomIn': 'Przybliż', 'NavigationControl.ZoomOut': 'Oddal' } }); } catch (e) { return blad(); }
  window.ILE_MAPA = mapa; mapa.touchZoomRotate.disableRotation(); mapa.addControl(new maplibregl.NavigationControl({ showCompass: false }), 'top-right'); ramy(lista());
  mapa.on('load', function () { gotowa = true; warstwy(mapa, geo(lista()), wybierz);
    mapa.addSource('ja', { type: 'geojson', data: punktJa() }); mapa.addLayer({ id: 'ja', type: 'circle', source: 'ja', paint: { 'circle-color': '#1D4ED8', 'circle-radius': 9, 'circle-stroke-color': '#fff', 'circle-stroke-width': 4 } });
    rys(); if (ja) pokaz(); });
  setTimeout(blad, 15000);
}
// mapa od razu na stronie województwa (uwaga właściciela 1.01.2027): te same punkty, filtry strony działają też na mapie (strony_okolica.js → ILE_MAPKA.ustaw), po kliknięciu punktu oferty pod mapą
function mapka(DN, RO, S, GR, RZ, PK) {
  var g = function (i) { return document.getElementById(i); }, pole = g('mk'), pan = g('mk-p'), ile = g('mk-i'), W = window, czeka = '', cur = S, zf = 0, sf = '', czw = 0, obce = !S, M = W.ILE_MAPKA = { ustaw: function (x) { ids = x; rys(); guziki(); }, pokaz: function (id) { var i = -1; DN.some(function (p, j) { return p.o.some(function (o) { return o.i === id; }) && (i = j, true); }); if (i < 0) return; pole.parentNode.scrollIntoView({ behavior: 'smooth', block: 'start' }); if (!gotowa) { czeka = id; return; } akt = i; rys(); mapa.easeTo({ center: [DN[i].x, DN[i].y], zoom: Math.max(mapa.getZoom(), 14) }); }, woj: function (w) { if (S || w === cur) return; cur = w; if (gotowa) ramy(moje(lista()), true); } }, ids = W.ILE_MAPKA_ID || null, mapa = null, gotowa = false, akt = -1, klucz = '', gotDane = false, gotLib = false;
  function el(t, k, x) { var e = document.createElement(t); if (k) e.className = k; if (x != null) e.textContent = x; return e; }
  function lista() { var L = []; DN.forEach(function (p, i) { if (p.ob && (!ids || ids['*'] !== 1)) return; var o = p.o.filter(function (x) { return p.ob || !ids || ids[x.i] || x.mi && ids['*'] && (ids['*'] === 1 || ids['*'].indexOf(x.mi) >= 0); }); if (o.length) L.push({ i: i, p: p, o: o }); }); return L; }
  // „Pokaż na mapie” przy każdej ofercie z listy, która ma punkt
  function guziki() { var N = {}; DN.forEach(function (p) { p.o.forEach(function (o) { N[o.i] = 1; }); }); [].forEach.call(document.querySelectorAll('.we-k,.zc-k'), function (k) { var id = k.getAttribute('data-id') || k.getAttribute('data-i'), b; if (k.naM || !N[id]) return; k.naM = 1; b = el('button', 'na-m', 'Pokaż na mapie'); b.type = 'button'; b.addEventListener('click', function () { M.pokaz(id); }); k.appendChild(b); }); }
  function moje(L) { return L.filter(function (x) { return S ? !x.p.ob : !cur || x.p.v === cur; }); }
  // w którym województwie jest środek mapy (te same granice co dawna rysowana mapa)
  function wojZ(c) { var D = Math.PI / 180, tn = function (f) { return Math.tan(Math.PI / 4 + f * D / 2); }, r = RZ.f / Math.pow(tn(c.lat), RZ.n), a = RZ.n * (c.lng - 19) * D, x = (r * Math.sin(a) - RZ.x0) * RZ.k + RZ.marg, y = (-(RZ.f / Math.pow(tn(52), RZ.n) - r * Math.cos(a)) - RZ.y0) * RZ.k + RZ.marg, w;
    for (w in GR) { var we = false; GR[w].split('Z').forEach(function (q) { if (!q) return; var P = q.slice(1).split('L').map(function (z) { return z.split(' ').map(Number); }); P.forEach(function (A, i) { var B = P[i ? i - 1 : P.length - 1]; if (A[1] > y !== B[1] > y && x < (B[0] - A[0]) * (y - A[1]) / (B[1] - A[1]) + A[0]) we = !we; }); }); if (we) return w; } return ''; }
  function spr() { var z = mapa.getZoom(), c = mapa.getCenter(), z0 = mapa.cameraForBounds([[14.1, 49], [24.2, 54.9]], { padding: 20 }).zoom, w = wojZ(c);
    if (S) { w = z < Math.min(zf - .6, z0 + 1.1) ? '' : w || S; if (w === S || w && w === sf && z < zf + .7) return; if (W.ILE_WOJ_IDZ) W.ILE_WOJ_IDZ(w, 'mapa=' + [c.lat.toFixed(4), c.lng.toFixed(4), z.toFixed(2)].join(',')); return; }
    w = z >= z0 + 1.5 || cur && z >= z0 + 1.1 ? w || cur : ''; if (w !== cur) { cur = w; if (W.ILE_WOJ) W.ILE_WOJ(w); } }
  function dociagnij() { if (obce) return; obce = true; fetch(PK).then(function (r) { return r.json(); }).then(function (x) { DN = DN.concat(x.filter(function (p) { return p.v !== S; }).map(function (p) { p.ob = 1; return p; })); rys(); }).catch(function () { obce = false; }); }
  function gl(o) { var c = {}, n = '', k; o.forEach(function (x) { c[x.g] = (c[x.g] || 0) + 1; }); for (k in c) if (!n || c[k] > c[n]) n = k; return n; }
  function etyk(o) { var m = null, r = {}; o.forEach(function (x) { if (x.w != null && (m == null || x.w < m)) m = x.w; r[x.w] = 1; }); if (m == null) return ''; var z = (m % 1 ? m.toFixed(2).replace('.', ',') : m) + ' zł'; return Object.keys(r).length > 1 ? 'od ' + z : z; }
  function geo(L) { return { type: 'FeatureCollection', features: L.map(function (x) { return { type: 'Feature', properties: { i: x.i, k: RO[gl(x.o)][1], e: etyk(x.o) }, geometry: { type: 'Point', coordinates: [x.p.x, x.p.y] } }; }) }; }
  function panel(L) { var x = L.filter(function (z) { return z.i === akt; })[0]; pan.textContent = ''; pan.hidden = !x; if (!x) return; var h = el('div', 'mk-h'), b = el('button', '', '×'), u = el('ul'); h.appendChild(el('b', '', x.p.a)); b.type = 'button'; b.setAttribute('aria-label', 'Zamknij'); b.addEventListener('click', function () { akt = -1; rys(); }); h.appendChild(b); pan.appendChild(h);
    x.o.forEach(function (o) { var l = el('li'), a = el('a'); a.href = /^http/.test(o.u) || x.p.ob ? o.u : o.u.slice(o.u.indexOf('#')); if (/^http/.test(o.u)) { a.target = '_blank'; a.rel = 'noopener nofollow'; } a.appendChild(el('b', '', o.c)); a.appendChild(el('i', o.r, o.n)); a.appendChild(el('span', '', o.t)); a.appendChild(el('small', '', o.kd)); l.appendChild(a); u.appendChild(l); }); pan.appendChild(u); }
  function ramy(L, m) { if (!L.length) return; var b = new maplibregl.LngLatBounds(); L.forEach(function (x) { b.extend([x.p.x, x.p.y]); }); mapa.fitBounds(b, { padding: { top: 34, bottom: 44, left: 40, right: 48 }, maxZoom: 13, duration: m ? 500 : 0 }); if (S && !zf) { zf = mapa.getZoom(); sf = wojZ(mapa.getCenter()); } }
  function rys() { var L = lista(), m = moje(L), k = L.filter(function (x) { return !x.p.ob; }).map(function (x) { return x.i; }).join(); ile.textContent = m.length ? '' : 'Brak takich miejsc na mapie.'; ile.hidden = !!m.length || !gotDane; if (k !== klucz && !L.some(function (x) { return x.i === akt; })) akt = -1; panel(L);
    if (gotowa) { mapa.getSource('m').setData(geo(L)); mapa.setFilter('akt', ['==', ['get', 'i'], akt]); if (k !== klucz && klucz) ramy(m, true); } klucz = k; }
  function blad() { if (!gotowa) { pole.textContent = ''; pole.appendChild(el('p', '', 'Mapa się nie wczytała. Miejsca są na liście niżej.')); } }
  function start() { if (!W.maplibregl) return blad(); pole.textContent = '';
    try { mapa = new maplibregl.Map({ container: 'mk', style: 'https://tiles.openfreemap.org/styles/bright', center: [19.3, 52], zoom: 6, cooperativeGestures: matchMedia('(pointer:coarse)').matches, attributionControl: { compact: true }, dragRotate: false, pitchWithRotate: false, locale: { 'CooperativeGesturesHandler.MobileHelpText': 'Przesuwaj mapę dwoma palcami', 'NavigationControl.ZoomIn': 'Przybliż', 'NavigationControl.ZoomOut': 'Oddal' } }); } catch (e) { return blad(); }
    M.mapa = mapa; mapa.touchZoomRotate.disableRotation(); mapa.addControl(new maplibregl.NavigationControl({ showCompass: false }), 'top-right');
    var H = /[#&]mapa=([\d.]{2,8}),([\d.]{2,8}),([\d.]{1,5})(&|$)/.exec(location.hash), q = /^#(?:.*&)?woj=([a-z-]+)/.exec(location.hash); if (!S && q && GR[q[1]]) cur = q[1]; ramy(moje(lista())); if (H && +H[1] > 48 && +H[1] < 56 && +H[2] > 13 && +H[2] < 25 && +H[3] < 19) mapa.jumpTo({ center: [+H[2], +H[1]], zoom: +H[3] });
    mapa.on('movestart', function (e) { if (e.originalEvent || e.reczne) dociagnij(); }); mapa.on('moveend', function (e) { if (!e.originalEvent && !e.reczne) return; clearTimeout(czw); czw = setTimeout(spr, 400); });
    mapa.on('load', function () { gotowa = true; warstwy(mapa, geo(lista()), function (i) { akt = i; rys(); if (i >= 0) { mapa.easeTo({ center: [DN[i].x, DN[i].y] }, { reczne: 1 }); pan.scrollIntoView({ behavior: 'smooth', block: 'nearest' }); } }); rys(); if (czeka) M.pokaz(czeka); var a = pole.querySelector('.maplibregl-compact-show'); if (a && pole.clientWidth < 500) setTimeout(function () { a.classList.remove('maplibregl-compact-show'); a.removeAttribute('open'); }, 4000); });
    setTimeout(blad, 15000); }
  function ruszaj() { rys(); if (W.maplibregl) start(); }
  if (typeof DN === 'string') { var adr = DN; DN = []; fetch(adr).then(function (r) { if (!r.ok) throw 0; return r.json(); }).then(function (x) { DN = x; gotDane = true; guziki(); if (gotLib) ruszaj(); else rys(); }).catch(blad); } else { gotDane = true; rys(); guziki(); }
  var c = document.createElement('link'), j = document.createElement('script'); c.rel = 'stylesheet'; c.href = '/lib/maplibre/maplibre-gl.css'; document.head.appendChild(c); j.src = '/lib/maplibre/maplibre-gl.js'; j.onload = function () { gotLib = true; if (gotDane) ruszaj(); }; j.onerror = blad; document.head.appendChild(j);
}
const mapkaHtml = (s, baza, ikona) => `<div class="mk-o"><div id="mk" role="region" aria-label="Mapa miejsc"><p>Wczytuję mapę…</p></div><p class="mk-i" id="mk-i" role="status" hidden></p><div class="mk-p" id="mk-p" hidden></div></div><a class="ol-pl ol-map" href="${baza}/weekend/mapa/${s ? '#' + s : ''}">${ikona('map-pin', 'tik m')}Duża mapa i „Najbliżej mnie”</a>`;
// Cała Polska (s = ''): punkty z pliku /weekend/mapa/punkty.json (zapisuje zbuduj.js), żeby strona była lekka
const punktyPL = D => JSON.stringify(dane(D).pk), skrot = t => require('crypto').createHash('sha1').update(t).digest('hex').slice(0, 8);
const mapkaJs = (s, D) => { const X = s ? daneW(s, D) : dane(D), GR = require('./mapa_polski_dane.js'), PK = '/weekend/mapa/punkty.json?v=' + skrot(s ? punktyPL(D) : JSON.stringify(X.pk)); return `<script>(function(){var PK='${PK}';${SO.zwarty(warstwy.toString())};(${SO.zwarty(mapka.toString())})(${s ? SW.wSkrypt(X.pk) : 'PK'},${SW.wSkrypt(RODZ)},'${s}',${SW.wSkrypt(GR.granice)},${SW.wSkrypt(GR.rzut)},PK)})()</script>`; };
// treść żywej strony /weekend/mapa/ (nagłówek, menu i stopkę dokłada zbuduj.js)
function strona(D, h) {
  const X = dane(D), c = {}; X.pk.forEach(p => [...new Set(p.o.map(o => o.g))].forEach(g => { c[g] = (c[g] || 0) + 1; }));
  const gl = `<section class="card mp-gl" aria-labelledby="h1">${h.okruszki}<h1 id="h1">${H1}</h1><p class="pyt">Wpisz, dokąd jedziesz, albo wybierz województwo.</p>
<form class="mp-fo" id="mp-fo" role="search"><label class="ukr" for="mp-ad">Miejscowość albo adres</label><input type="search" id="mp-ad" maxlength="90" autocomplete="off" enterkeyhint="search" placeholder="Miejscowość albo adres"><button type="submit">Szukaj</button><button type="button" id="mp-ja">Najbliżej mnie</button></form>
<div class="mp-st"><span id="mp-js" role="status"></span><button type="button" id="mp-nie" hidden>Wyczyść</button><div id="mp-wy"></div></div>
<div class="mp-rz" id="mp-r" role="group" aria-label="Rodzaj miejsca"><button type="button" data-v="" aria-pressed="true">Wszystkie</button>${Object.keys(RODZ).filter(g => c[g]).map(g => `<button type="button" data-v="${g}" aria-pressed="false"><i style="background:${RODZ[g][1]}"></i>${RODZ[g][0]} (${c[g]})</button>`).join('')}</div>
<div class="mp-pas"><select id="mp-w" aria-label="Województwo"><option value="">Cała Polska</option>${SW.WOJ.map(([n, s]) => `<option value="${s}">${n}</option>`).join('')}</select><select id="mp-c" aria-label="Cena"><option value="">Każda cena</option><option value="d">Za darmo</option><option value="t">Promocje</option><option value="n">Niedrogie</option><option value="z">Zwykłe ceny</option></select></div>
<div class="mp-dwa"><div id="mapa" role="region" aria-label="Mapa miejsc"></div><div class="mp-lw" id="mp-lw"><p class="mp-ile" id="mp-ile" role="status"></p><ul class="mp-li" id="mp-li"></ul><button type="button" class="mp-wi" id="mp-wi" hidden></button>
<details class="zgl" id="mp-bez" hidden><summary id="mp-bn"></summary><p class="mp-uw">Nie znamy jeszcze dokładnego adresu, więc nie zgadujemy.</p><ul class="mp-of" id="mp-bl"></ul></details></div></div>
<p class="mp-uw">Adresy ze stron organizatorów, położenie z państwowego rejestru adresów (GUGiK), przy kilku krótkich ulicach z dokładnością do ulicy. Odległość w linii prostej. Położenie z telefonu zostaje w telefonie, a adresu szukamy w rejestrze GUGiK dopiero po „Szukaj”. Tło mapy: OpenFreeMap, © OpenStreetMap.</p></section>`;
  return { html: gl, js: `<script src="/lib/maplibre/maplibre-gl.js"></script>\n<script>${SO.zwarty(warstwy.toString())}\n(${SO.zwarty(przegladarka.toString())})(${SW.wSkrypt(X)},${SW.wSkrypt(RODZ)})</script>`, ile: X };
}
const H1 = 'Co robić w okolicy? Mapa miejsc', SEO = { t: 'Co robić w okolicy? Mapa miejsc i cen | Ile Naprawdę' };
module.exports = { punktyPL, MA, mapkaHtml, mapkaJs, dane, daneW, strona, SEO, punktyK, M };
