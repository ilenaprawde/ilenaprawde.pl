// Ile Naprawdę – wyszukiwarka „Czego szukasz?” (N219). Działa w przeglądarce, bez serwera.
// Indeks (kalkulatory, kategorie, strony, synonimy, ikony) buduje zbuduj.js → szukaj_indeks.js (window.ILE_SZUKAJ).
// Ta sama funkcja `znajdz` działa w Node (test: node test_szukaj.js).
// Zasady: małe litery, bez polskich znaków (ą→a, ł→l), słowa „ile, kosztuje, czy…” pomijane, odmiana: wspólny początek słowa
// (min. 4 litery: „tabletki” = „tabletek”, „prądu” = „prąd”), synonimy grupami (np. benzyna = paliwo = tankowanie).
(function (root) {
  'use strict';
  var STOP = ' ile kosztuje kosztuja kosztowac koszt kosztow czy jak za na w we do i a o z ze sie to co ten ta te jest sa mnie mi moj moja moje naprawde kalkulator kalkulatory kalkulatora policz policzyc sprawdz sprawdzic oblicz obliczyc przez po od dla mam chce bo by tez ';
  function norm(s) {
    return String(s || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/ł/g, 'l')
      .replace(/(\d),(\d)/g, '$1$2').replace(/[^a-z0-9+]+/g, ' ').trim();
  }
  function slowa(s) { return norm(s).split(' ').filter(Boolean); }
  function rdzen(w) { return w.length <= 4 ? w : w.slice(0, Math.max(4, w.length - 2)); }
  // czy słowo z zapytania pasuje do słowa z indeksu (wspólny początek; krótkie słowa – sam początek)
  function pasuje(q, t) {
    if (t === q) return 3;
    var r = rdzen(q);
    if (t.indexOf(r) === 0) return 2;
    if (t.length >= 6 && q.indexOf(t.slice(0, Math.max(5, t.length - 2))) === 0) return 2;   // „paczkomaty” ↔ „paczkomat” (min. 5 wspólnych liter)
    if (t.length >= 3 && q.length - t.length <= 3 && q.indexOf(t) === 0) return 1;   // krótkie słowo + końcówka: „gazem” ↔ „gaz”
    return 0;
  }
  // przygotowanie indeksu (raz): słowa tytułu i reszty, grupy synonimów
  function przygotuj(I) {
    if (I._gotowy) return I;
    I.e.forEach(function (e) { e._t = slowa(e.h + ' ' + (e.n || '')); e._s = slowa(e.s); });
    I._syn = (I.syn || []).map(function (g) { return g.map(norm); });
    I._gotowy = true;
    return I;
  }
  // warianty słowa z zapytania: ono samo + słowa z grup synonimów, do których pasuje
  function warianty(I, q) {
    var out = [q];
    I._syn.forEach(function (g) {
      if (g.some(function (s) { return s.split(' ').length === 1 ? pasuje(q, s) || pasuje(s, q) : false; }))
        g.forEach(function (s) { if (out.indexOf(s) < 0) out.push(s); });
    });
    return out;
  }
  // punkty wpisu dla jednego słowa zapytania (0 = brak)
  function punkty(e, war) {
    var best = 0;
    war.forEach(function (w, i) {
      var ws = w.split(' '), syn = i > 0 ? 0.6 : 1;
      if (ws.length > 1) {   // synonim wielowyrazowy, np. „olej napedowy”: wszystkie słowa w treści
        var all = e._t.concat(e._s);
        if (ws.every(function (x) { return all.some(function (t) { return pasuje(x, t); }); })) best = Math.max(best, 2 * syn);
        return;
      }
      e._t.forEach(function (t) { var p = pasuje(w, t); if (p) best = Math.max(best, (p + 3) * syn); });
      e._s.forEach(function (t) { var p = pasuje(w, t); if (p) best = Math.max(best, p * syn); });
    });
    return best;
  }
  // N234: numer filmu („19”, „#19”, „odc. 19”, „odcinek 19”, „film 19”) → kalkulator z tego odcinka (wpisy typ 'odc' w indeksie).
  // Tylko gdy całe pytanie to numer – „3 za 2” czy „100 km” szukają dalej normalnie. teraz = czas (ms) – odcinek przed publikacją nie wychodzi.
  var NR = /^\s*(?:(?:odc(?:inek|inka)?|film|nr|numer)\.?\s*)?#?\s*(\d{1,3})\s*$/i;
  function znajdz(I, zapytanie, n, teraz) {
    przygotuj(I);
    var mn = NR.exec(String(zapytanie || ''));
    if (mn) {
      var t = teraz || Date.now();
      var o = I.e.filter(function (e) { return e.typ === 'odc' && e.nr === +mn[1] && (!e.pa || Date.parse(e.pa) <= t); });
      if (o.length) return o;
    }
    var qs = slowa(zapytanie).filter(function (w) { return STOP.indexOf(' ' + w + ' ') < 0; });
    if (!qs.length) return [];
    var W = qs.map(function (q) { return warianty(I, q); });
    var wyn = [];
    I.e.forEach(function (e, idx) {
      if (e.typ === 'odc') return;   // odcinki tylko po numerze (wyżej)
      var suma = 0, ile = 0;
      W.forEach(function (war) { var p = punkty(e, war); if (p) { suma += p; ile++; } });
      if (ile) wyn.push({ e: e, ile: ile, pkt: suma + (e.typ === 'kat' ? 0.5 : 0) + (e.waga || 0), idx: idx });
    });
    var maxIle = wyn.reduce(function (m, x) { return Math.max(m, x.ile); }, 0);
    // wszystkie słowa muszą pasować; przy dłuższym pytaniu (3+ słowa) wystarczy większość
    var prog = qs.length >= 3 ? Math.max(maxIle, Math.ceil(qs.length / 2)) : qs.length;
    if (maxIle < prog) prog = maxIle;   // żaden wpis nie ma wszystkich słów – pokaż te, które mają najwięcej (zamiast „brak”)
    return wyn.filter(function (x) { return x.ile >= prog; })
      .sort(function (a, b) { return b.pkt - a.pkt || a.idx - b.idx; })
      .slice(0, n || 8).map(function (x) { return x.e; });
  }

  var API = { norm: norm, znajdz: znajdz };
  if (typeof module !== 'undefined' && module.exports) { module.exports = API; return; }
  root.ILE_Szukaj = API;

  // ---------- przeglądarka: pole „Czego szukasz?” ----------
  function svg(I, n) {
    var NS = 'http://www.w3.org/2000/svg', s = document.createElementNS(NS, 'svg');
    s.setAttribute('class', 'tik kt-i'); s.setAttribute('viewBox', '0 0 24 24'); s.setAttribute('aria-hidden', 'true');
    s.setAttribute('fill', 'none'); s.setAttribute('stroke', 'currentColor'); s.setAttribute('stroke-width', '2');
    s.setAttribute('stroke-linecap', 'round'); s.setAttribute('stroke-linejoin', 'round');
    (I.i[n] || I.i.calculator || []).forEach(function (d) { var p = document.createElementNS(NS, 'path'); p.setAttribute('d', d); s.appendChild(p); });
    return s;
  }
  function el(t, k, x) { var e = document.createElement(t); if (k) e.className = k; if (x != null) e.textContent = x; return e; }
  function start() {
    var I = root.ILE_SZUKAJ, f = document.getElementById('szf');
    if (!I || !f) return;
    var q = document.getElementById('q'), box = document.getElementById('szw'), B = document.body.dataset.baza || '';
    var ukryj = [].slice.call(document.querySelectorAll('[data-poza-szukaniem]'));
    function pokaz() {
      var t = q.value.trim();
      box.innerHTML = '';
      ukryj.forEach(function (x) { x.hidden = !!t; });
      box.hidden = !t;
      if (!t) return;
      var r = znajdz(I, t, 8);
      if (!r.length) {
        var p = el('p', 'sz-0'), a = el('a', 'sz-pom', 'Napisz pomysł →');   // N289: wyraźny link do formularza „Co mam sprawdzić?”
        p.appendChild(document.createTextNode('Nie mamy jeszcze takiego kalkulatora. '));
        a.href = document.getElementById('tpom') ? '#hpom' : B + '/kalkulatory/#pomysl=' + encodeURIComponent(t.slice(0, 200));   // N234: strona bez formularza (główna) → formularz na /kalkulatory/
        a.addEventListener('click', function () { var ta = document.getElementById('tpom'); if (ta) { ukryj.forEach(function (x) { x.hidden = false; }); if (!ta.value) { ta.value = t; ta.dispatchEvent(new Event('input')); } setTimeout(function () { ta.focus(); }, 50); } });
        p.appendChild(a);
        box.appendChild(p);
        return;
      }
      var g = el('div', 'kt-grid');
      r.forEach(function (e) {
        var a = el('a', 'kt ' + (e.dz || '')); a.href = B + e.u;
        a.appendChild(svg(I, e.ik));
        var s = el('span'); s.appendChild(el('b', null, e.h)); if (e.w) s.appendChild(el('small', null, e.w));
        a.appendChild(s); g.appendChild(a);
      });
      box.appendChild(g);
    }
    var tm = null;
    q.addEventListener('input', function () { clearTimeout(tm); tm = setTimeout(pokaz, 60); });
    f.addEventListener('submit', function (ev) { ev.preventDefault(); pokaz(); var a = box.querySelector('a'); if (a && box.querySelectorAll('.sz-k').length === 1) location.href = a.href; });
    var p = new URLSearchParams(location.search).get('q');
    if (p) { q.value = p; pokaz(); }
    else if (q.value) pokaz();   // wartość przywrócona przez przeglądarkę po „wstecz”
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start); else start();
})(this);
