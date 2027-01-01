// Adres wpisany przy „Blisko mnie” na mapie „W okolicy” (strony_mapa.js → mapka): wczytywany dopiero po „Szukaj”.
// Miejscowości z naszej listy bez pytania; inne adresy: państwowy rejestr adresów (GUGiK). Nic nie zapisujemy, adres nie trafia do paska adresu ani liczników.
// DN = punkty mapy, q = tekst, X = { skad(y, x, nazwa), powiedz(tekst), pole (element na wybór), aktualne() }
window.ILE_ADRES = function (DN, q, X) {
  var skad = X.skad, powiedz = X.powiedz;
  function el(t, k, x) { var e = document.createElement(t); if (k) e.className = k; if (x != null) e.textContent = x; return e; }
  // adres wpisany ręcznie
  function pl(t) { return t.toLowerCase().replace(/ł/g, 'l').normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/\b(ul|ulica|al|aleja|aleje|pl|plac|os|osiedle)\b\.?/g, ' ').replace(/[^a-z0-9/]+/g, ' ').trim(); }
  var MI = {}; DN.forEach(function (p) { var m = p.a.split(', ').pop(), k = pl(m); if (/\d/.test(m)) return; (MI[k] = MI[k] || { n: m, y: 0, x: 0, l: 0, v: {} }); MI[k].y += p.y; MI[k].x += p.x; MI[k].l++; MI[k].v[p.v] = 1; });
  function duze(t) { return t.replace(/(^|[\s-])([a-ząćęłńóśźż])/g, function (m, a, b) { return a + b.toUpperCase(); }); }
  function warianty(q) { var t = duze(q.replace(/\b(ul|ulica)\b\.?\s*/gi, '').replace(/\b\d\d-\d{3}\b/g, '').replace(/\s+/g, ' ').replace(/^[ ,]+|[ ,]+$/g, '')), mi = function (x) { var z = MI[pl(x)]; return z ? z.n : x; }, c = t.split(/\s*,\s*/), W = [], m;
    if (c.length > 1) { var a = c[0], b = c.slice(1).join(' '); return /\d/.test(a) || !/\d/.test(b) && !MI[pl(a)] ? [mi(b) + ', ' + a, mi(a) + ', ' + b] : [mi(a) + ', ' + b, mi(b) + ', ' + a]; }
    if ((m = /^(.*\d+\s?[a-zA-Z]?(?:\/\d+\w?)?) ([^\d]+)$/.exec(t))) return [mi(m[2]) + ', ' + m[1]];
    var w = t.split(' '), i; if (!/\d/.test(t)) W.push(mi(t)); for (i = 1; i < w.length && i < 3; i++) W.push(mi(w.slice(0, i).join(' ')) + ', ' + w.slice(i).join(' ')); if (!/\d/.test(t)) for (i = 1; i < w.length && i < 3; i++) W.push(mi(w.slice(-i).join(' ')) + ', ' + w.slice(0, -i).join(' '));
    return W.slice(0, 5); }
  function opis(r) { return (r.street ? r.street + (r.number ? ' ' + r.number : '') + ', ' : '') + r.city + (!r.street && r.voivodeship ? ' (' + r.voivodeship + (r.county && r.county !== r.city ? ', powiat ' + r.county : '') + ')' : ''); }
  function wybor(R, t) { powiedz(t); R.slice(0, 6).forEach(function (r) { var b = el('button', '', opis(r)); b.type = 'button'; b.addEventListener('click', function () { skad(+r.y, +r.x, opis(r)); }); X.pole.appendChild(b); }); }
  function ocen(a, R) { var c = a.split(', '), m = pl(c[0]), u = pl(c.slice(1).join(' ')), nr = (/(\d+ ?[a-z]?(?:\/\d+ ?[a-z]?)?)$/.exec(u) || [])[1], ul = nr ? u.slice(0, -nr.length).trim() : u; R = R.filter(function (r) { return pl(r.city || '') === m && isFinite(+r.y) && isFinite(+r.x); });
    if (!u) { var G = R.filter(function (r) { return r.commune === r.city && r.county === r.city; }); if (!G.length) G = R.filter(function (r) { return r.commune === r.city; }); return G.length === 1 ? { j: G[0] } : R.length === 1 ? { j: R[0] } : R.length ? { w: G.length ? G : R } : null; }
    var S = R.filter(function (r) { return ul.split(' ').every(function (z) { return pl(r.street || '').split(' ').indexOf(z) >= 0; }); }), J = S.filter(function (r) { return !nr || pl(r.number || '').replace(/ /g, '') === nr.replace(/ /g, ''); });
    return J.length === 1 ? { j: J[0] } : J.length ? { w: J } : S.length ? { w: S } : null; }
  function pytaj(a) { return fetch('https://services.gugik.gov.pl/uug/?request=GetAddress&srid=4326&location=' + encodeURIComponent(a), { referrerPolicy: 'no-referrer' }).then(function (o) { if (!o.ok) throw 0; return o.json(); }).then(function (j) { var R = j && j.results || {}; return Object.keys(R).map(function (k) { return R[k]; }); }); }
  (function () { var zn = MI[pl(q)], W, i = 0, zap = null; if (q.length < 2) return powiedz('Wpisz miejscowość albo adres.');
    if (zn && Object.keys(zn.v).length === 1) return skad(zn.y / zn.l, zn.x / zn.l, zn.n); powiedz('Szukam…'); W = warianty(q);
    (function dalej() { if (i >= W.length) return zap ? wybor(zap, 'Nie ma dokładnie takiego adresu. Wybierz:') : powiedz('Nie znamy takiego adresu. Sprawdź pisownię albo wpisz samą miejscowość.'); var a = W[i++];
      pytaj(a).then(function (R) { if (!X.aktualne()) return; var o = ocen(a, R); if (o && o.j) return skad(+o.j.y, +o.j.x, opis(o.j)); if (o && !/, /.test(a)) return wybor(o.w, 'Która miejscowość?'); if (o && !zap) zap = o.w; dalej(); }, function () { if (X.aktualne()) powiedz('Rejestr adresów nie odpowiada. Wpisz większe miasto albo spróbuj za chwilę.'); }); })(); })();
};
