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
  function rdzen(w) { return w.length <= 4 ? w : w.slice(0, Math.max(w.length >= 6 ? 5 : 4, w.length - 2)); }   // N408: słowa od 6 liter – min. 5 wspólnych („śmieci” ≠ „śmierć”, „śmietana”)
  // czy słowo z zapytania pasuje do słowa z indeksu (wspólny początek; krótkie słowa – sam początek)
  function pasuje(q, t) {
    if (t === q) return 3;
    var r = rdzen(q);
    if (t.indexOf(r) === 0) return 2;
    if (t.length >= 6 && q.length - t.length <= 2 && q.indexOf(t.slice(0, Math.max(5, t.length - (t.length > 7 ? 2 : 1)))) === 0) return 2;   // N408: „lodowisko” ≠ „lodówka”, „papierosy” ≠ „papier”
      // „paczkomaty” ↔ „paczkomat” (min. 5 wspólnych liter)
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
  function znajdz(I, zapytanie, n, teraz, filtr) {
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
      if (filtr && !filtr(e)) return;   // N343: np. ceny w województwach tylko, gdy ktoś wpisze województwo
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

  // ---------- N343: „Szukaj ceny” (/ceny/) – ta sama logika na indeksie cen z budowy (strony_ceny.js → indeksSzukaj) ----------
  // Słowa o cenie („cena”, „ile kosztuje”, „podrożało”…) nie są nazwą produktu – pomijamy je. Ceny w województwach (pole w) tylko,
  // gdy w zapytaniu jest nazwa województwa („benzyna mazowieckie”); bez niej – średnia w Polsce.
  var CENA = ' cena ceny cen cenie cene cenach cenami cenowy kosztuje kosztuja kosztowac koszt ile drozeje drozeja tanieje tanieja podrozal podrozala podrozalo podrozaly potanial potaniala potanialo potanialy dzis dzisiaj aktualna aktualne teraz ';
  function bezCeny(z) { return slowa(z).filter(function (w) { return CENA.indexOf(' ' + w + ' ') < 0; }); }
  // Kolejność: najpierw ceny, które mają WSZYSTKIE słowa w nazwie (bez synonimów) – „jajka” to jajka, nie cały „Nabiał i jajka”;
  // gdy takich nie ma, szerzej: synonimy i grupy („paliwo” → benzyna, diesel, LPG; „chemia” → Chemia gospodarcza).
  function znajdzCeny(I, zapytanie) {
    przygotuj(I);
    var qs = bezCeny(zapytanie).filter(function (w) { return STOP.indexOf(' ' + w + ' ') < 0; });
    if (!qs.length) return [];
    // województwa z zapytania: pełna nazwa wygrywa („pomorskie” ≠ „kujawsko-pomorskie”)
    var W = {}; I.e.forEach(function (e) { if (e.w) W[e.w] = 1; });
    var oc = Object.keys(W).map(function (w) { var t = slowa(w), m = t.filter(function (x) { return qs.some(function (q) { return q.length >= 4 && pasuje(q, x) >= 2; }); }).length;
      return { w: w, m: m, pel: m === t.length }; }).filter(function (o) { return o.m; });
    var pel = oc.filter(function (o) { return o.pel; }), mx = pel.reduce(function (a, o) { return Math.max(a, o.m); }, 0);
    var woj = (pel.length ? pel.filter(function (o) { return o.m === mx; }) : oc).map(function (o) { return o.w; });
    var WAR = qs.map(function (q) { return warianty(I, q); }), wyn = [];
    I.e.forEach(function (e, idx) {
      if (e.w && woj.indexOf(e.w) < 0) return;
      var ile = 0, suma = 0, tyt = 0;
      WAR.forEach(function (war) { var p = punkty(e, war); if (p) { ile++; suma += p; if (p >= 4) tyt++; } });
      if (ile) wyn.push({ e: e, ile: ile, tyt: tyt, pkt: suma, idx: idx });
    });
    var pelne = wyn.filter(function (x) { return x.tyt === qs.length; });
    if (!pelne.length) {
      var maxIle = wyn.reduce(function (m, x) { return Math.max(m, x.ile); }, 0);
      pelne = wyn.filter(function (x) { return x.ile === maxIle; });
    }
    return pelne.sort(function (a, b) { return b.pkt - a.pkt || a.idx - b.idx; }).map(function (x) { return x.e; });
  }
  // „Czego szukasz?” – pytanie o cenę produktu („cena masła”, „ile kosztuje mleko”) → JEDEN kafelek „Ceny dziś: masło” (/ceny/?q=…).
  // I.cz = [[słowo znormalizowane, jak pokazać]] – pierwsze słowa krótkich nazw śledzonych cen (zbuduj.js). ileWyn = liczba wyników kalkulatorów:
  // bez słowa o cenie kafelek tylko wtedy, gdy kalkulatorów nie ma (np. samo „mleko”). Zwraca { h, u, pierwszy } albo null.
  var NIE_CENA = ' ile dzis dzisiaj teraz aktualna aktualne ';   // same w sobie nie znaczą „pytam o cenę” („ile prądu zużywa czajnik”)
  function jakProdukt(q, k) { return q === k || pasuje(q, k) >= 2 || (k.length >= 4 && pasuje(k, q) >= 2) || (q.length >= 4 && q.length === k.length && q.slice(0, -1) === k.slice(0, -1)); }   // „kawy” = „kawa”
  function cenaKafel(I, zapytanie, ileWyn) {
    if (!I || !I.cz) return null;
    var w = slowa(zapytanie), cenaSl = w.some(function (x) { return CENA.indexOf(' ' + x + ' ') >= 0 && NIE_CENA.indexOf(' ' + x + ' ') < 0; });
    var q = w.filter(function (x) { return CENA.indexOf(' ' + x + ' ') < 0 && STOP.indexOf(' ' + x + ' ') < 0 && x.length >= 3; });
    var traf = q.map(function (x) { for (var j = 0; j < I.cz.length; j++) if (jakProdukt(x, I.cz[j][0])) return I.cz[j]; return null; });
    var k = traf.filter(Boolean)[0];
    if (!k) return null;
    // bez słowa o cenie: tylko gdy całe pytanie to nazwa produktu („mleko”, „netflix”) – wtedy kafelek na końcu
    if (!cenaSl && !traf.every(Boolean)) return null;
    return { h: 'Ceny dziś: ' + k[1], u: '/ceny/?q=' + encodeURIComponent(k[1]), pierwszy: (cenaSl && /(^| )cen/.test(w.join(' '))) || !ileWyn };
  }

  var API = { norm: norm, znajdz: znajdz, znajdzCeny: znajdzCeny, cenaKafel: cenaKafel };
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
      var r = znajdz(I, t, 8), kc = cenaKafel(I, t, r.length);   // N343: pytanie o cenę produktu → kafelek „Ceny dziś: …”
      if (kc) { kc.ik = 'trending-down'; kc.w = 'cena dziś ze źródłem'; kc.dz = 'dz-zakupy'; r = kc.pierwszy ? [kc].concat(r.slice(0, 7)) : r.slice(0, 7).concat([kc]); }
      if (!r.length) {
        var p = el('p', 'sz-0'), a = el('a', 'sz-pom', 'Napisz pomysł →');   // N289: wyraźny link do formularza „Co mam sprawdzić?”
        p.appendChild(document.createTextNode('Nie mamy jeszcze takiego kalkulatora. '));
        a.href = document.getElementById('tpom') ? '#hpom' : B + '/kalkulatory/#pomysl=' + encodeURIComponent(t.slice(0, 200));   // N234: strona bez formularza (główna) → formularz na /kalkulatory/
        a.addEventListener('click', function () { var ta = document.getElementById('tpom'); if (ta) { ukryj.forEach(function (x) { x.hidden = false; }); if (!ta.value) { ta.value = t; ta.dispatchEvent(new Event('input')); } setTimeout(function () { ta.focus(); }, 50); } });
        p.appendChild(a);
        box.appendChild(p);
        if (box.dataset.czekam) { var o = el('p', 'sz-0'), l = el('a', 'sz-pom', 'Sprawdź w okazjach →'); o.appendChild(document.createTextNode('Szukasz promocji? ')); l.href = B + '/okazje/#czekam=' + encodeURIComponent(t.slice(0, 60)); o.appendChild(l); box.appendChild(o); }   // N435: hasło po „#”, nie idzie na serwer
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
  // ---------- N343: pole „Szukaj ceny” na /ceny/ i /ceny/<dział>/ (indeks w HTML: <script type="application/json" id="czsz">) ----------
  var LIM = 10;
  function lCen(n) { return n + ' ' + (n === 1 ? 'cenę' : n % 10 >= 2 && n % 10 <= 4 && (n % 100 < 10 || n % 100 >= 20) ? 'ceny' : 'cen'); }
  function startCeny() {
    var f = document.getElementById('czf'), j = document.getElementById('czsz');
    if (!f || !j) return;
    var I; try { I = JSON.parse(j.textContent); } catch (e) { return; }
    I.e = I.e.map(function (x) { var d = I.dz[x[4]] || ['zywnosc', '']; return { id: x[3], h: x[0], n: x[1], s: x[2], u: '/ceny/' + d[0] + '/#c-' + x[3], d: d[1], c: x[5], z: x[6], k: x[7], r: I.r[x[8]], w: x[9], zl: x[10] || '', a: x[11] == null ? null : x[11], kr: x[12] || '', pr: x[13] || 0 }; });
    var q = document.getElementById('czq'), box = document.getElementById('czw'), B = document.body.dataset.baza || '', wsz = false, r = [];
    function brakCeny(t, gdzie) {
      var p = el('p', 'sz-0 czs-0'), a = el('a', 'sz-pom', 'Napisz, co mamy sprawdzać →');
      p.appendChild(document.createTextNode('Nie śledzimy jeszcze tej ceny. '));
      a.href = B + '/kalkulatory/#pomysl=' + encodeURIComponent(('Sprawdzajcie cenę: ' + t).slice(0, 200));   // formularz „Zaproponuj, co mamy sprawdzić” (tekst po #, nie idzie na serwer)
      p.appendChild(a); gdzie.appendChild(p);
    }
    // ---------- N343c: widok „Wszystkie A–Z” (tylko /ceny/: #czv, #czaz, #czdz) – lista z tego samego indeksu, zawężana tym samym „Szukaj ceny” ----------
    var V = document.getElementById('czv'), AZ = document.getElementById('czaz'), DZ = document.getElementById('czdz'), KW = 'ile_ceny_widok_v1', widok = 'dz', LW = null, tok = 0;
    function aktT(a) { return a === 0 ? 'Sprawdzono dziś' : a > 0 ? 'Odczyt sprzed ' + a + ' ' + (a === 1 ? 'dnia' : 'dni') : a === -1 ? 'Brak aktualnej ceny' : ''; }
    function litera(h) { var c = (h || '').charAt(0).toLocaleUpperCase('pl'); return /[A-ZĄĆĘŁŃÓŚŹŻ]/.test(c) ? c : '#'; }
    function wiersz(e, nazwa, pelna) {   // jeden wiersz widoku A–Z i strzałek (N381): nazwa, cena, zmiana w zł i %, dział, kiedy sprawdzona
      var li = el('li', 'az-r'), a = el('a', 'czs-r'); a.href = B + e.u;
      var s = el('span', 'czs-g'); s.appendChild(el('b', 'czs-h', nazwa)); s.appendChild(el('span', 'czs-c', e.c)); a.appendChild(s);
      var m = e.zl && /^([▲▼]) (\S+) od (.+)$/.exec(e.z || '');
      if (m) a.appendChild(el('span', 'czs-z ' + e.k, m[1] + ' ' + e.zl + ' (' + (m[1] === '▼' ? '−' : '+') + m[2] + ') od ' + m[3]));
      var sm = el('small', 'czs-s'); sm.appendChild(el('span', 'az-dz', e.d));
      sm.appendChild(document.createTextNode([pelna, aktT(e.a)].filter(Boolean).join(' · ')));
      a.appendChild(sm); li.appendChild(a); return li;
    }
    // ---------- N381: strzałki ↑ „najbardziej podrożało” / ↓ „najbardziej potaniało” – od największej zmiany w % względem poprzedniej ceny ----------
    // Kto wchodzi, rozstrzyga budowa (pole pr w indeksie, strony_ceny.js: tylko aktualne, bez województw); 0 = pominięte. Bez zapisu w przeglądarce.
    var SO = document.getElementById('czso'), sort = '';
    function filtrSort(t) {
      var up = sort === 'up', wyn = t ? znajdzCeny(I, t) : null, l = document.getElementById('czso-l'), np = document.getElementById('czso-n');
      var L = I.e.filter(function (e) { return up ? e.pr > 0 : e.pr < 0; }).sort(function (a, b) { return Math.abs(b.pr) - Math.abs(a.pr) || a.h.localeCompare(b.h, 'pl'); });
      if (wyn) L = L.filter(function (e) { return wyn.indexOf(e) >= 0; });
      document.getElementById('hso').textContent = up ? 'Najbardziej podrożało' : 'Najbardziej potaniało';
      l.innerHTML = ''; np.innerHTML = '';
      L.forEach(function (e) { l.appendChild(wiersz(e, e.h, e.n)); });
      if (t && !wyn.length) brakCeny(t, np);
      else np.textContent = L.length ? lCen(L.length).replace(/ę$/, 'a') + ' – od największ' + (up ? 'ego wzrostu' : 'ego spadku') + ', w porównaniu z poprzednią ceną.' : 'Żadna z ' + (t ? 'tych' : 'aktualnych') + ' cen nie ' + (up ? 'podrożała' : 'potaniała') + '.';
      return L;
    }
    function budujAZ() {
      var woj = ''; try { woj = localStorage.getItem('ile_ceny_woj_v1') || ''; } catch (e) {}   // tylko odczyt – wybór z /ceny/paliwa/ (N285)
      var W = {}; if (woj) I.e.forEach(function (e) { if (e.w === woj && e.kr) W[e.kr] = e; });
      var nz = {}; I.e.forEach(function (e) { if (!e.w) nz[e.h] = (nz[e.h] || 0) + 1; });
      LW = I.e.filter(function (e) { return !e.w; }).map(function (e) { return { e: e, p: W[e.id] || null }; })
        .sort(function (a, b) { return a.e.h.localeCompare(b.e.h, 'pl') || (a.e.n || '').localeCompare(b.e.n || '', 'pl'); });
      var lista = document.getElementById('czaz-l'), lit = document.getElementById('czaz-lit'), cur = null, ul = null, g = null, nr = 0;
      LW.forEach(function (x) {
        var L = litera(x.e.h);
        if (L !== cur) {
          cur = L; nr++;
          g = el('section', 'az-g'); var h = el('h3', 'az-h', L); h.id = 'az-' + nr; h.tabIndex = -1; g.setAttribute('aria-labelledby', h.id);
          ul = el('ul'); g.appendChild(h); g.appendChild(ul); lista.appendChild(g);
          var a = el('a', null, L); a.href = '#az-' + nr; a.setAttribute('aria-label', 'Litera ' + L); a._h = h; lit.appendChild(a);
          g._a = a; x.g = g;
        }
        var li = wiersz(x.p || x.e, x.e.h + (x.p ? ' – ' + woj : ''), nz[x.e.h] > 1 ? x.e.n : ''); ul.appendChild(li); x.li = li; x.grp = g;
      });
      lit.addEventListener('click', function (v) { var a = v.target.closest && v.target.closest('a'); if (!a || !a._h) return; v.preventDefault(); a._h.scrollIntoView(); a._h.focus({ preventScroll: true }); });
      AZ._woj = woj;
    }
    function filtrAZ(t) {
      var wyn = t ? znajdzCeny(I, t) : [], n = 0; tok++;
      wyn.forEach(function (e) { e._ok = tok; });
      LW.forEach(function (x) { var w = !t || x.e._ok === tok || (x.p && x.p._ok === tok); x.li.hidden = !w; if (w) n++; });
      [].forEach.call(document.querySelectorAll('#czaz-l .az-g'), function (g) { var w = !!g.querySelector('.az-r:not([hidden])'); g.hidden = !w; g._a.hidden = !w; });
      var np = document.getElementById('czaz-n'); np.innerHTML = '';
      if (t && !n) brakCeny(t, np);
      else np.textContent = (t ? 'Znaleziono ' + lCen(n) + '.' : lCen(n).replace(/ę$/, 'a') + ' od A do Z.') + ' Dotknij nazwy – zobaczysz historię ceny.' + (AZ._woj ? ' Paliwa: ' + AZ._woj + '.' : '');
      return wyn;
    }
    function ustaw(w, zapisz, so) {
      widok = w === 'az' ? 'az' : 'dz'; sort = so || '';
      [].forEach.call(V.querySelectorAll('button'), function (b) { b.setAttribute('aria-pressed', (sort ? b.dataset.sort === sort : b.dataset.w === widok) ? 'true' : 'false'); });
      if (widok === 'az' && !sort && !LW) budujAZ();
      AZ.hidden = !!sort || widok !== 'az'; DZ.hidden = !!sort || widok === 'az'; if (SO) SO.hidden = !sort;
      if (zapisz) try { if (widok === 'az') localStorage.setItem(KW, 'az'); else localStorage.removeItem(KW); } catch (e) {}   // zapis TYLKO po kliknięciu
      pokaz();
    }
    function pokaz() {
      var t = q.value.trim();
      box.innerHTML = '';
      if (sort) { box.hidden = true; r = filtrSort(t); return; }   // N381: przy strzałce pole zawęża listę zmian
      if (widok === 'az') { box.hidden = true; r = filtrAZ(t); return; }   // w A–Z pole zawęża listę (bez okienka wyników)
      box.hidden = !t;
      if (!t) return;
      r = znajdzCeny(I, t);
      if (!r.length) { brakCeny(t, box); return; }
      box.appendChild(el('p', 'czs-n', r.length > LIM && !wsz ? 'Znaleziono ' + lCen(r.length) + ', pierwsze ' + LIM + ':' : 'Znaleziono ' + lCen(r.length) + ':'));
      var ul = el('ul', 'czs-l');
      r.slice(0, wsz ? r.length : LIM).forEach(function (e) {
        var li = el('li'), a = el('a', 'czs-r'); a.href = B + e.u;
        var g = el('span', 'czs-g'); g.appendChild(el('b', 'czs-h', e.h)); g.appendChild(el('span', 'czs-c', e.c)); a.appendChild(g);
        if (e.z) a.appendChild(el('span', 'czs-z' + (e.k ? ' ' + e.k : ''), e.z));
        a.appendChild(el('small', 'czs-s', [e.n, e.d, 'źródło: ' + e.r].filter(Boolean).join(' · ')));
        li.appendChild(a); ul.appendChild(li);
      });
      box.appendChild(ul);
      if (r.length > LIM && !wsz) {
        var b = el('button', 'czs-wsz', 'Pokaż wszystkie (' + r.length + ')'); b.type = 'button';
        b.addEventListener('click', function () { wsz = true; pokaz(); var l = box.querySelectorAll('.czs-r')[LIM]; if (l) l.focus(); });
        box.appendChild(b);
      }
    }
    var tm = null, przew = false;
    // telefon: przy pierwszym wpisanym znaku pole na górę ekranu, żeby wyniki nie chowały się pod klawiaturą
    function wGore() { if (przew || window.innerWidth >= 700) return; przew = true; try { f.scrollIntoView({ block: 'start' }); } catch (e) {} }
    q.addEventListener('input', function () { wsz = false; wGore(); clearTimeout(tm); tm = setTimeout(pokaz, 60); });
    f.addEventListener('submit', function (ev) { ev.preventDefault(); clearTimeout(tm); pokaz(); if (sort || widok === 'az') { q.blur(); return; } if (r.length === 1) location.href = B + r[0].u; });
    if (V && AZ && DZ) {
      var w0 = new URLSearchParams(location.search).get('widok');
      if (w0 !== 'az' && w0 !== 'dz') { w0 = ''; try { w0 = localStorage.getItem(KW) || ''; } catch (e) {} }
      if (/^#[cg]-/.test(location.hash)) w0 = 'dz';   // stara kotwica → przekierowanie do działu (trescCeny)
      V.hidden = false;
      V.addEventListener('click', function (v) { var b = v.target.closest && v.target.closest('button'); if (!b) return;
        if (b.dataset.sort) ustaw(widok, false, sort === b.dataset.sort ? '' : b.dataset.sort);   // ponowne dotknięcie = poprzedni widok
        else if (b.dataset.w) ustaw(b.dataset.w, true); });
      if (w0 === 'az') ustaw('az', false);
    }
    var p = new URLSearchParams(location.search).get('q');
    if (p) { q.value = p.slice(0, 100); pokaz(); wGore(); }
    else if (q.value) pokaz();
  }
  function oba() { start(); startCeny(); }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', oba); else oba();
})(this);
