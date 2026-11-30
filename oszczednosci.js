// Ile Naprawdę – N214c: „Moja lista” w rankingu oszczędności (/oszczednosci/).
// Jeden przycisk przy poradzie: „☆ Dodaj” → „★ Dodane”. Suma dodanych porad liczy się na bieżąco (pasek na dole i karta „Moja lista”),
// filtr „★ Moja lista” pokazuje tylko dodane. Z dwóch sposobów na to samo (data-g) liczy się jeden – dodanie drugiego zdejmuje pierwszy.
// W pamięci przeglądarki (localStorage) zapisujemy listę WYŁĄCZNIE po kliknięciu „Zapisz moją listę” (zapis na żądanie użytkownika –
// art. 399 PKE); „Usuń zapisane” kasuje zapis. Nic nie jest wysyłane na serwer. Dawny zapis z N214 (ile_moje_v1, „Dotyczy mnie”)
// jest tylko odczytywany (pozycje „Dotyczy mnie” = dodane); przy „Zapisz” zastępuje go nowy, przy „Usuń” znikają oba.
(function () {
  var el = document.getElementById('rk-dane'), box = document.getElementById('moje');
  if (!el || !box) return;
  var D; try { D = JSON.parse(el.textContent); } catch (e) { return; }
  var KLUCZ = 'ile_lista_v1', STARY = 'ile_moje_v1', $ = function (id) { return document.getElementById(id); };
  var KW = {}, G = {}; D.p.forEach(function (p) { KW[p.id] = p.kw; G[p.id] = p.g; });
  // N233/N234: „Udostępnij” przy poradzie – obrazek jak z kalkulatora (obrazek.js, zPorady); nic nie wysyłamy, w wiadomości tylko krótki adres z ?z=obraz;
  // „Zapisz obrazek w telefonie” (.rk-zap) = sam plik PNG
  var P = {}; D.p.forEach(function (p) { P[p.id] = p; });
  document.querySelectorAll('.rk-obr,.rk-zap').forEach(function (b) {
    b.addEventListener('click', function () {
      var li = b.closest('.rk'), p = li && P[li.dataset.id]; if (!p || !window.ILE_OBRAZ) return;
      window.ILE_OBRAZ[b.classList.contains('rk-zap') ? 'zapisz' : 'wyslij'](window.ILE_OBRAZ.zPorady(p), { msg: li.querySelector('.rk-omsg') });
    });
  });
  var lista = {}, filtr = false;   // id → true (dodane)
  var zl = function (v) { return (v < 9.995 && v > 0 ? v.toLocaleString('pl-PL', { minimumFractionDigits: 2, maximumFractionDigits: 2 }) : Math.round(v).toLocaleString('pl-PL')).replace(/\s/g, ' ') + ' zł'; };
  var msg = function (t) { var m = $('mo-msg'); m.textContent = t; clearTimeout(msg.t); msg.t = setTimeout(function () { m.textContent = ''; }, 5000); };
  var czytaj = function (k) { try { return JSON.parse(localStorage.getItem(k) || 'null'); } catch (e) { return null; } };
  var suma = function () { var s = 0; Object.keys(lista).forEach(function (id) { if (KW[id]) s += KW[id]; }); return Math.round(s * 100) / 100; };
  var ile = function () { return Object.keys(lista).length; };
  function rysuj() {
    document.querySelectorAll('.rk').forEach(function (li) {
      var on = !!lista[li.dataset.id];
      li.classList.toggle('on-d', on);
      var b = li.querySelector('.dod'); if (b) b.setAttribute('aria-pressed', String(on));
      li.hidden = filtr && !on;
    });
    document.querySelectorAll('.rk-grp').forEach(function (g) { g.hidden = filtr && !g.querySelector('.rk.on-d'); });
    var f = $('rk-filtr'); if (f) { f.hidden = false; f.setAttribute('aria-pressed', String(filtr)); f.textContent = filtr ? '★ Moja lista (' + ile() + ') – pokaż wszystkie' : '★ Moja lista' + (ile() ? ' (' + ile() + ')' : ''); }
    var pu = $('rk-pusto'); if (pu) pu.hidden = !(filtr && !ile());
    $('mo-d').textContent = zl(suma());
    var bar = $('rk-bar'); if (bar) { bar.hidden = !ile(); $('rk-bd').textContent = zl(suma()); }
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
  var f = $('rk-filtr');
  if (f) f.addEventListener('click', function () { filtr = !filtr; rysuj(); window.scrollTo({ top: f.getBoundingClientRect().top + window.scrollY - 80 }); });
  // wczytanie zapisanego (tylko odczyt – nic nie zapisujemy bez kliknięcia)
  var zap = czytaj(KLUCZ), st = czytaj(STARY);
  if (zap && Array.isArray(zap.l)) zap.l.forEach(function (id) { if (KW[id]) lista[id] = true; });
  else if (st && st.s) Object.keys(st.s).forEach(function (id) { if (KW[id] && st.s[id] === 'd') lista[id] = true; });
  if ((zap && zap.l) || (st && st.s)) $('mo-us').hidden = false;
  // „☆ Dodaj do mojej listy” z kalkulatora: ?dodaj=<id> dodaje (bez zapisu)
  try {
    var q = new URLSearchParams(location.search), dod = q.get('dodaj');
    if (dod && KW[dod]) {
      lista[dod] = true; if (G[dod]) Object.keys(lista).forEach(function (x) { if (x !== dod && G[x] === G[dod]) delete lista[x]; });
      q.delete('dodaj'); history.replaceState(null, '', location.pathname + (q.toString() ? '?' + q : '') + location.hash);
      var li = $('r-' + dod); if (li) { li.classList.add('nowa'); var pm = document.createElement('p'); pm.className = 'msg'; pm.setAttribute('role', 'status'); pm.textContent = 'Dodano do Twojej listy. Zapisz na dole strony, żeby została na tym urządzeniu.'; li.appendChild(pm); setTimeout(function () { li.scrollIntoView({ block: 'center' }); }, 50); }
    }
  } catch (e) { }
  box.hidden = false; rysuj();
  $('mo-zap').addEventListener('click', function () {
    try { localStorage.setItem(KLUCZ, JSON.stringify({ l: Object.keys(lista), d: D.d })); try { localStorage.removeItem(STARY); } catch (e) { } $('mo-us').hidden = false; msg('Zapisano na tym urządzeniu.'); }
    catch (e) { msg('Ta przeglądarka nie pozwala zapisać (np. tryb prywatny).'); }
  });
  $('mo-us').addEventListener('click', function () {
    try { localStorage.removeItem(KLUCZ); localStorage.removeItem(STARY); } catch (e) { }
    lista = {}; filtr = false; rysuj(); $('mo-us').hidden = true; msg('Usunięto zapisaną listę z tego urządzenia.');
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
