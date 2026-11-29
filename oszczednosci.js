// Ile Naprawdę – N214: „Moje” w rankingu oszczędności (/oszczednosci/).
// Zaznaczenia „Dotyczy mnie” / „Już zrobione” liczą sumy na bieżąco. W pamięci przeglądarki (localStorage) zapisujemy je
// WYŁĄCZNIE po kliknięciu „Zapisz moje wybory” (zapis na żądanie użytkownika – art. 399 PKE); „Usuń zapisane” kasuje zapis.
// Nic nie jest wysyłane na serwer. Z jednej grupy (data-g) liczy się tylko jedna pozycja.
(function () {
  var el = document.getElementById('rk-dane'), box = document.getElementById('moje');
  if (!el || !box) return;
  var D; try { D = JSON.parse(el.textContent); } catch (e) { return; }
  var KLUCZ = 'ile_moje_v1', $ = function (id) { return document.getElementById(id); };
  var KW = {}, G = {}, T = {}; D.p.forEach(function (p) { KW[p.id] = p.kw; G[p.id] = p.g; T[p.id] = p.t; });
  var stan = {};   // id → 'd' (dotyczy mnie) | 'z' (już zrobione)
  var zl = function (v) { return (v < 9.995 && v > 0 ? v.toLocaleString('pl-PL', { minimumFractionDigits: 2, maximumFractionDigits: 2 }) : Math.round(v).toLocaleString('pl-PL')).replace(/\s/g, ' ') + ' zł'; };
  var msg = function (t) { var m = $('mo-msg'); m.textContent = t; clearTimeout(msg.t); msg.t = setTimeout(function () { m.textContent = ''; }, 5000); };
  var czytaj = function () { try { var j = JSON.parse(localStorage.getItem(KLUCZ) || 'null'); return j && j.s ? j : null; } catch (e) { return null; } };
  var suma = function (t) { var s = 0; Object.keys(stan).forEach(function (id) { if (stan[id] === t && KW[id]) s += KW[id]; }); return Math.round(s * 100) / 100; };
  function rysuj() {
    document.querySelectorAll('.rk').forEach(function (li) {
      var t = stan[li.dataset.id] || '';
      li.classList.toggle('on-d', t === 'd'); li.classList.toggle('on-z', t === 'z');
      li.querySelectorAll('.mo').forEach(function (b) { b.setAttribute('aria-pressed', String(b.dataset.t === t)); });
    });
    $('mo-d').textContent = zl(suma('d')); $('mo-z').textContent = zl(suma('z'));
    var bar = $('rk-bar'), sd = suma('d'); if (bar) { bar.hidden = !Object.keys(stan).length; $('rk-bd').textContent = zl(sd); }
  }
  function ustaw(id, t) {
    if (stan[id] === t) delete stan[id];
    else {
      stan[id] = t;
      if (G[id]) Object.keys(stan).forEach(function (x) { if (x !== id && G[x] === G[id]) delete stan[x]; });   // grupa: tylko jedna porada
    }
    rysuj();
  }
  document.querySelectorAll('.rk .mo').forEach(function (b) {
    b.addEventListener('click', function () { ustaw(b.closest('.rk').dataset.id, b.dataset.t); });
  });
  // wczytanie zapisanego (tylko odczyt – nic nie zapisujemy bez kliknięcia)
  var zap = czytaj();
  if (zap) { Object.keys(zap.s).forEach(function (id) { if (KW[id] && (zap.s[id] === 'd' || zap.s[id] === 'z')) stan[id] = zap.s[id]; }); $('mo-us').hidden = false; }
  // „Dodaj do mojego rankingu” z kalkulatora: ?dodaj=<id> zaznacza „Dotyczy mnie” (bez zapisu)
  try {
    var q = new URLSearchParams(location.search), dod = q.get('dodaj');
    if (dod && KW[dod]) {
      if (stan[dod] !== 'z') { stan[dod] = 'd'; if (G[dod]) Object.keys(stan).forEach(function (x) { if (x !== dod && G[x] === G[dod]) delete stan[x]; }); }
      q.delete('dodaj'); history.replaceState(null, '', location.pathname + (q.toString() ? '?' + q : '') + location.hash);
      var li = $('r-' + dod); if (li) { li.classList.add('nowa'); var pm = document.createElement('p'); pm.className = 'msg'; pm.setAttribute('role', 'status'); pm.textContent = 'Dodano do Twojej listy. Zapisz na dole strony, żeby zostało na tym urządzeniu.'; li.appendChild(pm); setTimeout(function () { li.scrollIntoView({ block: 'center' }); }, 50); }
    }
  } catch (e) { }
  box.hidden = false; rysuj();
  $('mo-zap').addEventListener('click', function () {
    try { localStorage.setItem(KLUCZ, JSON.stringify({ s: stan, d: D.d })); $('mo-us').hidden = false; msg('Zapisano na tym urządzeniu.'); }
    catch (e) { msg('Ta przeglądarka nie pozwala zapisać (np. tryb prywatny).'); }
  });
  $('mo-us').addEventListener('click', function () {
    try { localStorage.removeItem(KLUCZ); } catch (e) { }
    stan = {}; rysuj(); $('mo-us').hidden = true; msg('Usunięto zapisane wybory z tego urządzenia.');
  });
  $('mo-ud').addEventListener('click', function () {
    var d = suma('d'), z = suma('z'), u = location.origin + location.pathname;
    var t = d > 0 || z > 0 ? (d > 0 ? 'Mogę zaoszczędzić ' + zl(d) + ' rocznie' : 'Już oszczędzam ' + zl(z) + ' rocznie') + (d > 0 && z > 0 ? ', a już oszczędzam ' + zl(z) : '') + '. Sprawdź, ile Ty:'
      : 'Sprawdź, ile możesz zaoszczędzić w rok:';
    if (navigator.share) { navigator.share({ title: 'Ile możesz zaoszczędzić? – Ile Naprawdę', text: t, url: u }).catch(function () { }); return; }
    var c = t + ' ' + u;
    (navigator.clipboard ? navigator.clipboard.writeText(c) : Promise.reject()).then(function () { msg('Skopiowano: ' + c); }, function () {
      var a = document.createElement('textarea'); a.value = c; document.body.appendChild(a); a.select(); try { document.execCommand('copy'); } catch (e) { } a.remove(); msg('Skopiowano: ' + c);
    });
  });
})();
