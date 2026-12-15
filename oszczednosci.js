// Ile Naprawdę – „Moja lista” w rankingu oszczędności (/oszczednosci/): N214c, N277.
// N277: porada = JEDNA linia (rozwijanie i kotwice: lista.js – ten sam mechanizm na /okazje/, N278) (numer, hasło, kwota/rok, ☆ Dodaj). Dotknięcie linii (przycisk .rk-x, aria-expanded) rozwija szczegóły
// pod nią; otwarta najwyżej jedna porada. Adres z #r-<id> (linki z kalkulatorów, FB) przewija do porady i sam ją rozwija.
// Jeden przycisk przy poradzie: „☆ Dodaj” → „★ Dodane”. Suma dodanych porad liczy się na bieżąco: „Moja lista” na górze strony
// (Zaoszczędzisz ok. X zł rocznie + krótka lista) i pasek „Twoja lista” na dole ekranu. Z dwóch sposobów na to samo (data-g) liczy się
// jeden – dodanie drugiego zdejmuje pierwszy. N328: to samo dla porad liczonych od tego samego punktu wyjścia (data gs, np. Wigilia w domu i cały karp) –
// stoją na liście osobno, ale w sumie liczy się jedna (dodanie drugiej zdejmuje pierwszą z komunikatem). Zapisana wcześniej lista z obiema – przy wczytaniu zostaje pierwsza.
// N328: „Co Cię dotyczy?” – kafelki nad rankingiem: zaznaczenie przesuwa porady z pasującym tagiem (data-dla) na górę, porady bez tagu zostają, porady tylko dla innych
// chowają się pod „Pokaż pozostałe (N)”; numery idą po kolei. Nic nie zaznaczone = ranking jak w HTML. Wybór (ile_dotyczy_v1) zapisujemy TYLKO po kliknięciu kafelka,
// „Wyczyść” odznacza i kasuje zapis. Nic nie jest wysyłane.
// W pamięci przeglądarki (localStorage) zapisujemy listę WYŁĄCZNIE po kliknięciu „Zapisz moją listę” (zapis na żądanie użytkownika –
// art. 399 PKE); „Wyczyść” (N277b) odznacza wszystko i kasuje zapis – przez 5 s „Cofnij” przywraca listę i zapis. Nic nie jest wysyłane na serwer. Dawny zapis z N214 (ile_moje_v1, „Dotyczy mnie”)
// jest tylko odczytywany (pozycje „Dotyczy mnie” = dodane); przy „Zapisz” zastępuje go nowy, przy „Usuń” znikają oba.
(function () {
  var el = document.getElementById('rk-dane'), box = document.getElementById('moje');
  if (!el || !box) return;
  var D; try { D = JSON.parse(el.textContent); } catch (e) { return; }
  var KLUCZ = 'ile_lista_v1', STARY = 'ile_moje_v1', $ = function (id) { return document.getElementById(id); };
  var KW = {}, G = {}, GS = {}, P = {}; D.p.forEach(function (p) { KW[p.id] = p.kw; G[p.id] = p.g; GS[p.id] = p.gs; P[p.id] = p; });
  // dwie porady wykluczają się w sumie: ta sama grupa g (dwa sposoby na to samo) albo ta sama grupa sumy gs (N328)
  var wyklucza = function (a, b) { return a !== b && ((G[a] && G[a] === G[b]) || (GS[a] && GS[a] === GS[b])); };
  // N233/N234: „Udostępnij” przy poradzie – obrazek jak z kalkulatora (obrazek.js, zPorady); nic nie wysyłamy, w wiadomości tylko krótki adres z ?z=obraz;
  // „Zapisz obrazek w telefonie” (.rk-zap) = sam plik PNG
  document.querySelectorAll('.rk-obr,.rk-zap').forEach(function (b) {
    b.addEventListener('click', function () {
      var li = b.closest('.rk'), p = li && P[li.dataset.id]; if (!p || !window.ILE_OBRAZ) return;
      window.ILE_OBRAZ[b.classList.contains('rk-zap') ? 'zapisz' : 'wyslij'](window.ILE_OBRAZ.zPorady(p), { msg: li.querySelector('.rk-omsg') });
    });
  });
  // ---- rozwijanie: jedna otwarta porada – wspólny mechanizm z /okazje/ (lista.js, N278) ----
  var L = window.ILE_LISTA || { otworz: function () { }, zKotwicy: function () { } }, otworz = L.otworz;
  // ---- Moja lista ----
  var lista = {};   // id → true (dodane)
  var zl = function (v) { return (v < 9.995 && v > 0 ? v.toLocaleString('pl-PL', { minimumFractionDigits: 2, maximumFractionDigits: 2 }) : Math.round(v).toLocaleString('pl-PL')).replace(/\s/g, ' ') + ' zł'; };
  var msg = function (t, cofnij) {
    var m = $('mo-msg'); m.textContent = t; clearTimeout(msg.t);
    if (cofnij) {   // N277b: „Wyczyszczono · Cofnij” zamiast okna potwierdzenia
      var b = document.createElement('button'); b.type = 'button'; b.className = 'mo-cof'; b.textContent = 'Cofnij';
      b.addEventListener('click', function () { clearTimeout(msg.t); m.textContent = ''; cofnij(); });
      m.appendChild(document.createTextNode(' · ')); m.appendChild(b); b.focus();
    }
    msg.t = setTimeout(function () { m.textContent = ''; }, 5000);
  };
  var czytaj = function (k) { try { return JSON.parse(localStorage.getItem(k) || 'null'); } catch (e) { return null; } };
  var suma = function () { var s = 0; Object.keys(lista).forEach(function (id) { if (KW[id]) s += KW[id]; }); return Math.round(s * 100) / 100; };
  var ile = function () { return Object.keys(lista).length; };
  function rysuj() {
    document.querySelectorAll('.rk').forEach(function (li) {
      var on = !!lista[li.dataset.id];
      li.classList.toggle('on-d', on);
      var b = li.querySelector('.dod'); if (b) b.setAttribute('aria-pressed', String(on));
    });
    var n = ile();
    $('mo-pu').hidden = !!n; $('mo-pe').hidden = !n;
    $('mo-d').textContent = zl(suma());
    var ul = $('mo-l'); ul.textContent = '';
    D.p.forEach(function (p) {   // kolejność jak w rankingu (od największej kwoty)
      if (!lista[p.id]) return;
      var a = document.createElement('a'); a.href = '#r-' + p.id; a.textContent = p.t;
      var b = document.createElement('b'); b.textContent = zl(p.kw);
      var li = document.createElement('li'); li.appendChild(a); li.appendChild(b); ul.appendChild(li);
    });
    var bar = $('rk-bar'); if (bar) { bar.hidden = !n; $('rk-bd').textContent = zl(suma()); }
  }
  function dodajBez(id) {   // zdejmuje z listy porady, które z „id” liczyłyby się podwójnie; zwraca zdjęte
    var zdj = []; Object.keys(lista).forEach(function (x) { if (wyklucza(x, id)) { delete lista[x]; zdj.push(x); } }); return zdj;
  }
  function przelacz(id) {
    if (lista[id]) delete lista[id];
    else {
      lista[id] = true;
      var zdj = dodajBez(id);
      if (zdj.length && GS[id] && zdj.some(function (x) { return GS[x] === GS[id]; })) msg('W sumie liczy się jedno – „' + P[zdj[0]].t + '” zdjęte z listy.');
    }
    rysuj();
  }
  document.querySelectorAll('.rk .dod').forEach(function (b) {
    b.addEventListener('click', function () { przelacz(b.closest('.rk').dataset.id); });
  });
  // wczytanie zapisanego (tylko odczyt – nic nie zapisujemy bez kliknięcia)
  var zap = czytaj(KLUCZ), st = czytaj(STARY);
  var wczytaj = function (id) { if (KW[id] && !Object.keys(lista).some(function (x) { return wyklucza(x, id); })) lista[id] = true; };   // N328: z dwóch wykluczających się zostaje pierwsza
  if (zap && Array.isArray(zap.l)) zap.l.forEach(wczytaj);
  else if (st && st.s) Object.keys(st.s).forEach(function (id) { if (st.s[id] === 'd') wczytaj(id); });
  box.hidden = false; rysuj();
  // pasek „Twoja lista” chowa się, gdy „Moja lista” jest na ekranie (nie dubluje sumy)
  try { new IntersectionObserver(function (e) { var bar = $('rk-bar'); if (bar) bar.classList.toggle('rk-bar-nad', e[0].isIntersecting); }).observe(box); } catch (e) { }
  // „☆ Dodaj do mojej listy” z kalkulatora: ?dodaj=<id>#r-<id> dodaje (bez zapisu), rozwija poradę i przewija do niej
  // ---- N328: „Co Cię dotyczy?” ----
  var dt = $('dt'), ol = $('rk-lista'), reszta = $('rk-reszta'), KD = 'ile_dotyczy_v1';
  var elem = ol ? Array.prototype.slice.call(ol.children) : [], wyb = {};
  var nrEl = function (li) { return li.querySelector(':scope > .rk-gh .rk-n, :scope > .rk-r .rk-n:not(.rk-n2)'); };
  elem.forEach(function (li) { var n = nrEl(li); if (n) n.dataset.n0 = n.textContent; });
  function filtruj() {
    var t = Object.keys(wyb), gora = [], dol = [], reszt = [];
    elem.forEach(function (li) {
      var d = (li.dataset.dla || '').split(' ').filter(Boolean), pas = d.some(function (x) { return wyb[x]; });
      li.classList.toggle('dt-on', !!t.length && pas);
      if (!t.length || !d.length) dol.push(li); else if (pas) gora.push(li); else reszt.push(li);
    });
    gora.concat(dol).forEach(function (li) { ol.appendChild(li); });
    reszt.forEach(function (li) { reszta.appendChild(li); });
    var k = 0; gora.concat(dol, reszt).forEach(function (li) { var n = nrEl(li); if (n) n.textContent = t.length ? (++k) + '.' : n.dataset.n0; });
    $('dt-poz').hidden = !reszt.length; $('dt-n').textContent = reszt.length;
    if (!reszt.length) pokaz(false);
    dt.querySelectorAll('.dt-k').forEach(function (b) { b.setAttribute('aria-pressed', String(!!wyb[b.dataset.t])); });
    $('dt-wy').hidden = !t.length;
  }
  function pokaz(on) { reszta.hidden = !on; var b = $('dt-pok'); b.setAttribute('aria-expanded', String(on)); b.firstChild.textContent = on ? 'Schowaj pozostałe (' : 'Pokaż pozostałe ('; }
  var zapiszDt = function () { try { if (Object.keys(wyb).length) localStorage.setItem(KD, JSON.stringify({ t: Object.keys(wyb) })); else localStorage.removeItem(KD); } catch (e) { } };
  var doReszty = function () {   // adres z #r-<id> porady schowanej pod „Pokaż pozostałe” – rozwiń pozostałe
    var id = ''; try { id = decodeURIComponent(location.hash.slice(1)); } catch (e) { }
    var li = /^r-[a-z0-9-]+$/.test(id) && document.getElementById(id); if (li && reszta.contains(li)) pokaz(true);
  };
  if (dt && ol && reszta) {
    dt.hidden = false;
    var zd = czytaj(KD); if (zd && Array.isArray(zd.t)) zd.t.forEach(function (x) { if (D.dt.indexOf(x) >= 0) wyb[x] = true; });
    dt.querySelectorAll('.dt-k').forEach(function (b) {
      b.addEventListener('click', function () { var x = b.dataset.t; if (wyb[x]) delete wyb[x]; else wyb[x] = true; filtruj(); zapiszDt(); });
    });
    $('dt-wy').addEventListener('click', function () { wyb = {}; filtruj(); zapiszDt(); var k = dt.querySelector('.dt-k'); if (k) k.focus(); });
    $('dt-pok').addEventListener('click', function () { pokaz(reszta.hidden); });
    window.addEventListener('hashchange', doReszty);
    filtruj(); doReszty();
  }
  var zDodaj = false;
  try {
    var q = new URLSearchParams(location.search), dod = q.get('dodaj');
    if (dod && KW[dod]) {
      zDodaj = true;
      lista[dod] = true; dodajBez(dod);
      q.delete('dodaj'); history.replaceState(null, '', location.pathname + (q.toString() ? '?' + q : '') + location.hash);
      var li = $('r-' + dod);
      if (li && reszta && reszta.contains(li)) pokaz(true);
      if (li) {
        otworz(li, true); li.classList.add('nowa');
        var pm = document.createElement('p'); pm.className = 'msg'; pm.setAttribute('role', 'status'); pm.textContent = 'Dodano do Twojej listy. Zapisz ją na górze strony, żeby została na tym urządzeniu.';
        li.querySelector('.rk-d').appendChild(pm);
        setTimeout(function () { li.scrollIntoView({ block: 'start' }); }, 50);
      }
      rysuj();
    }
  } catch (e) { }
  if (!zDodaj) L.zKotwicy(false);
  $('mo-zap').addEventListener('click', function () {
    try { localStorage.setItem(KLUCZ, JSON.stringify({ l: Object.keys(lista), d: D.d })); try { localStorage.removeItem(STARY); } catch (e) { } msg('Zapisano na tym urządzeniu.'); }
    catch (e) { msg('Ta przeglądarka nie pozwala zapisać (np. tryb prywatny).'); }
  });
  // „Wyczyść” (N277b; zastępuje „Usuń zapisane”): wszystkie ★ → ☆, suma i pasek znikają, zapis w przeglądarce kasowany
  $('mo-wy').addEventListener('click', function () {
    var bylo = lista, z = {};
    try { z[KLUCZ] = localStorage.getItem(KLUCZ); z[STARY] = localStorage.getItem(STARY); localStorage.removeItem(KLUCZ); localStorage.removeItem(STARY); } catch (e) { }
    lista = {}; rysuj();
    msg('Wyczyszczono', function () {
      lista = bylo;
      try { Object.keys(z).forEach(function (k) { if (z[k] != null) localStorage.setItem(k, z[k]); }); } catch (e) { }
      rysuj(); $('mo-wy').focus();
    });
  });
  $('mo-ud').addEventListener('click', function () {
    var s = suma(), u = location.origin + location.pathname;
    var t = s > 0 ? 'Mogę zaoszczędzić ' + zl(s) + ' rocznie. Sprawdź, ile Ty:' : 'Sprawdź, ile możesz zaoszczędzić w ciągu roku:';
    if (navigator.share) { navigator.share({ title: 'Ile możesz zaoszczędzić? – Ile Naprawdę', text: t, url: u }).catch(function () { }); return; }
    var c = t + ' ' + u;
    (navigator.clipboard ? navigator.clipboard.writeText(c) : Promise.reject()).then(function () { msg('Skopiowano: ' + c); }, function () {
      var a = document.createElement('textarea'); a.value = c; document.body.appendChild(a); a.select(); try { document.execCommand('copy'); } catch (e) { } a.remove(); msg('Skopiowano: ' + c);
    });
  });
})();
