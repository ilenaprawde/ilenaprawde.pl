// Ile Naprawdę – „Moja lista” w rankingu oszczędności (/oszczednosci/): N214c, N277.
// N277: porada = JEDNA linia (numer, hasło, kwota/rok, ☆ Dodaj). Dotknięcie linii (przycisk .rk-x, aria-expanded) rozwija szczegóły
// pod nią; otwarta najwyżej jedna porada. Adres z #r-<id> (linki z kalkulatorów, FB) przewija do porady i sam ją rozwija.
// Jeden przycisk przy poradzie: „☆ Dodaj” → „★ Dodane”. Suma dodanych porad liczy się na bieżąco: „Moja lista” na górze strony
// (Zaoszczędzisz ok. X zł rocznie + krótka lista) i pasek „Twoja lista” na dole ekranu. Z dwóch sposobów na to samo (data-g) liczy się
// jeden – dodanie drugiego zdejmuje pierwszy.
// W pamięci przeglądarki (localStorage) zapisujemy listę WYŁĄCZNIE po kliknięciu „Zapisz moją listę” (zapis na żądanie użytkownika –
// art. 399 PKE); „Wyczyść” (N277b) odznacza wszystko i kasuje zapis – przez 5 s „Cofnij” przywraca listę i zapis. Nic nie jest wysyłane na serwer. Dawny zapis z N214 (ile_moje_v1, „Dotyczy mnie”)
// jest tylko odczytywany (pozycje „Dotyczy mnie” = dodane); przy „Zapisz” zastępuje go nowy, przy „Usuń” znikają oba.
(function () {
  var el = document.getElementById('rk-dane'), box = document.getElementById('moje');
  if (!el || !box) return;
  var D; try { D = JSON.parse(el.textContent); } catch (e) { return; }
  var KLUCZ = 'ile_lista_v1', STARY = 'ile_moje_v1', $ = function (id) { return document.getElementById(id); };
  var KW = {}, G = {}, P = {}; D.p.forEach(function (p) { KW[p.id] = p.kw; G[p.id] = p.g; P[p.id] = p; });
  // N233/N234: „Udostępnij” przy poradzie – obrazek jak z kalkulatora (obrazek.js, zPorady); nic nie wysyłamy, w wiadomości tylko krótki adres z ?z=obraz;
  // „Zapisz obrazek w telefonie” (.rk-zap) = sam plik PNG
  document.querySelectorAll('.rk-obr,.rk-zap').forEach(function (b) {
    b.addEventListener('click', function () {
      var li = b.closest('.rk'), p = li && P[li.dataset.id]; if (!p || !window.ILE_OBRAZ) return;
      window.ILE_OBRAZ[b.classList.contains('rk-zap') ? 'zapisz' : 'wyslij'](window.ILE_OBRAZ.zPorady(p), { msg: li.querySelector('.rk-omsg') });
    });
  });
  // ---- rozwijanie: jedna otwarta porada ----
  function otworz(li, on) {
    if (!li) return;
    if (on) document.querySelectorAll('.rk.otw').forEach(function (x) { if (x !== li) otworz(x, false); });
    li.classList.toggle('otw', on);
    var b = li.querySelector('.rk-x'); if (b) b.setAttribute('aria-expanded', String(on));
  }
  document.querySelectorAll('.rk .rk-x').forEach(function (b) {
    b.addEventListener('click', function () {
      var li = b.closest('.rk'), on = !li.classList.contains('otw');
      otworz(li, on);
      if (on) { var r = li.getBoundingClientRect(); if (r.top < 64) window.scrollTo({ top: r.top + window.scrollY - 64 }); }   // otwarcie niższej porady zamyka wyższą – linia zostaje na ekranie
    });
  });
  function zKotwicy(smooth) {
    var m = /^#r-([a-z0-9-]+)$/.exec(location.hash), li = m && $('r-' + m[1]);
    if (!li) return null;
    otworz(li, true);
    setTimeout(function () { li.scrollIntoView({ block: 'start', behavior: smooth ? 'smooth' : 'auto' }); }, 30);
    return li;
  }
  window.addEventListener('hashchange', function () { zKotwicy(true); });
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
  function przelacz(id) {
    if (lista[id]) delete lista[id];
    else {
      lista[id] = true;
      if (G[id]) Object.keys(lista).forEach(function (x) { if (x !== id && G[x] === G[id]) delete lista[x]; });   // dwa sposoby na to samo: liczy się jeden
    }
    rysuj();
  }
  document.querySelectorAll('.rk .dod').forEach(function (b) {
    b.addEventListener('click', function () { przelacz(b.closest('.rk').dataset.id); });
  });
  // wczytanie zapisanego (tylko odczyt – nic nie zapisujemy bez kliknięcia)
  var zap = czytaj(KLUCZ), st = czytaj(STARY);
  if (zap && Array.isArray(zap.l)) zap.l.forEach(function (id) { if (KW[id]) lista[id] = true; });
  else if (st && st.s) Object.keys(st.s).forEach(function (id) { if (KW[id] && st.s[id] === 'd') lista[id] = true; });
  box.hidden = false; rysuj();
  // pasek „Twoja lista” chowa się, gdy „Moja lista” jest na ekranie (nie dubluje sumy)
  try { new IntersectionObserver(function (e) { var bar = $('rk-bar'); if (bar) bar.classList.toggle('rk-bar-nad', e[0].isIntersecting); }).observe(box); } catch (e) { }
  // „☆ Dodaj do mojej listy” z kalkulatora: ?dodaj=<id>#r-<id> dodaje (bez zapisu), rozwija poradę i przewija do niej
  var zDodaj = false;
  try {
    var q = new URLSearchParams(location.search), dod = q.get('dodaj');
    if (dod && KW[dod]) {
      zDodaj = true;
      lista[dod] = true; if (G[dod]) Object.keys(lista).forEach(function (x) { if (x !== dod && G[x] === G[dod]) delete lista[x]; });
      q.delete('dodaj'); history.replaceState(null, '', location.pathname + (q.toString() ? '?' + q : '') + location.hash);
      var li = $('r-' + dod);
      if (li) {
        otworz(li, true); li.classList.add('nowa');
        var pm = document.createElement('p'); pm.className = 'msg'; pm.setAttribute('role', 'status'); pm.textContent = 'Dodano do Twojej listy. Zapisz ją na górze strony, żeby została na tym urządzeniu.';
        li.querySelector('.rk-d').appendChild(pm);
        setTimeout(function () { li.scrollIntoView({ block: 'start' }); }, 50);
      }
      rysuj();
    }
  } catch (e) { }
  if (!zDodaj) zKotwicy(false);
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
    var t = s > 0 ? 'Mogę zaoszczędzić ' + zl(s) + ' rocznie. Sprawdź, ile Ty:' : 'Sprawdź, ile możesz zaoszczędzić w rok:';
    if (navigator.share) { navigator.share({ title: 'Ile możesz zaoszczędzić? – Ile Naprawdę', text: t, url: u }).catch(function () { }); return; }
    var c = t + ' ' + u;
    (navigator.clipboard ? navigator.clipboard.writeText(c) : Promise.reject()).then(function () { msg('Skopiowano: ' + c); }, function () {
      var a = document.createElement('textarea'); a.value = c; document.body.appendChild(a); a.select(); try { document.execCommand('copy'); } catch (e) { } a.remove(); msg('Skopiowano: ' + c);
    });
  });
})();
