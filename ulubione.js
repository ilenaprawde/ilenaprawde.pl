// Ile Naprawdę – N329 (decyzja Pawła 15.12.2026): „Ulubione” i „Ostatnio używane” kalkulatory bez konta.
// • Ulubione: przycisk „☆ Do ulubionych” / „★ W ulubionych” przy tytule kalkulatora (#ul-gw). Zapis (localStorage ile_ulubione_v1 = lista id)
//   TYLKO po kliknięciu gwiazdki.
// • Ostatnio używane: najwyżej 4 kalkulatory, w których człowiek coś zmienił w polach (sam podgląd strony się nie liczy). Zapis (ile_ostatnie_v1)
//   TYLKO, jeśli wcześniej jednym kliknięciem włączył „Pamiętaj ostatnie” (ile_ostatnie_zgoda_v1 = '1').
// • Tu zapisujemy wyłącznie identyfikatory kalkulatorów. Liczby wpisane przez człowieka zapisuje przy tej samej gwiazdce liczby.js (N409: ile_liczby_v1,
//   tylko po kliknięciu, tylko pola zmienione). Nic nie wysyłamy.
// • Wiersz „Twoje kalkulatory” (#ul): na /kalkulatory/ zawsze (z „Pamiętaj ostatnie” i „Wyczyść”), na głównej tylko gdy coś jest zapisane.
//   „Wyczyść” kasuje wszystko z tego wiersza: ulubione, ostatnie, zapamiętane liczby i zgodę „Pamiętaj ostatnie”.
// Nazwy kalkulatorów: <script type="application/json" id="ul-dane"> (id → [krótka nazwa, klasa koloru kategorii]) – tylko na stronach z wierszem.
(function () {
  var KU = 'ile_ulubione_v1', KO = 'ile_ostatnie_v1', KZ = 'ile_ostatnie_zgoda_v1', MAX_O = 4, MAX_U = 12;
  var $ = function (id) { return document.getElementById(id); };
  function czytaj(k) { try { var j = JSON.parse(localStorage.getItem(k) || '[]'); return Array.isArray(j) ? j.filter(function (x) { return typeof x === 'string' && /^[a-z0-9-]{1,40}$/.test(x); }) : []; } catch (e) { return []; } }
  function pisz(k, l) { try { if (l.length) localStorage.setItem(k, JSON.stringify(l)); else localStorage.removeItem(k); } catch (e) { } }
  function zgoda() { try { return localStorage.getItem(KZ) === '1'; } catch (e) { return false; } }

  // ---- strona kalkulatora: gwiazdka + zapis „ostatnio używane” po pierwszej zmianie pola ----
  var gw = $('ul-gw'), id = document.body.dataset.strona === 'kalk' ? document.body.dataset.id : '';
  if (gw && id) {
    var stan = function () {
      var on = czytaj(KU).indexOf(id) >= 0;
      gw.setAttribute('aria-pressed', String(on));
      gw.querySelector('.ul-z').textContent = on ? '★' : '☆';
      gw.querySelector('.ul-t').textContent = on ? 'W ulubionych' : 'Do ulubionych';
    };
    gw.addEventListener('click', function () {
      var l = czytaj(KU), i = l.indexOf(id);
      if (i >= 0) l.splice(i, 1); else { l.unshift(id); l = l.slice(0, MAX_U); }
      pisz(KU, l); stan();
    });
    stan(); gw.hidden = false;
    var cf = $('cf'), raz = false;
    var policzone = function () {
      if (raz || !zgoda()) return; raz = true;
      var l = czytaj(KO).filter(function (x) { return x !== id; }); l.unshift(id); pisz(KO, l.slice(0, MAX_O));
    };
    if (cf) {
      cf.addEventListener('input', policzone);
      cf.addEventListener('change', policzone);
      cf.addEventListener('click', function (e) { if (e.target.closest && e.target.closest('button')) policzone(); });
    }
  }

  // ---- wiersz „Twoje kalkulatory” (/kalkulatory/ i główna) ----
  var box = $('ul'), dane = $('ul-dane');
  if (!box || !dane) return;
  var N = {}; try { N = JSON.parse(dane.textContent); } catch (e) { }
  var zawsze = box.dataset.zawsze === '1', g = $('ul-g'), zg = $('ul-zg'), wy = $('ul-wy'), info = $('ul-i'), baza = document.body.dataset.baza || '';
  function chip(id, ul) {
    var a = document.createElement('a'), n = N[id];
    a.className = 'ul-c ' + n[1] + (ul ? ' ul-ul' : '');
    a.href = baza + '/kalkulatory/' + id + '/';
    var s = document.createElement('span'); s.className = 'ul-cz'; s.setAttribute('aria-hidden', 'true'); s.textContent = ul ? '★' : '↺';
    a.appendChild(s); a.appendChild(document.createTextNode(n[0]));
    a.title = ul ? 'W ulubionych' : 'Ostatnio używany';
    return a;
  }
  function rysuj() {
    var U = czytaj(KU).filter(function (x) { return N[x]; }), Z = zgoda(),
      O = czytaj(KO).filter(function (x) { return N[x] && U.indexOf(x) < 0; });
    g.innerHTML = '';
    U.forEach(function (x) { g.appendChild(chip(x, true)); });
    O.forEach(function (x) { g.appendChild(chip(x, false)); });
    var puste = !U.length && !O.length;
    info.hidden = !puste;
    info.textContent = Z ? 'Tu pojawią się kalkulatory, w których coś policzysz.' : 'Kliknij ☆ przy kalkulatorze, a będzie tutaj.';
    g.hidden = puste;
    if (zg) zg.hidden = Z;
    wy.hidden = puste && !Z;
    box.hidden = puste && !zawsze;
  }
  if (zg) zg.addEventListener('click', function () { try { localStorage.setItem(KZ, '1'); } catch (e) { } rysuj(); });
  wy.addEventListener('click', function () { try { [KU, KO, KZ, 'ile_liczby_v1'].forEach(function (k) { localStorage.removeItem(k); }); } catch (e) { } rysuj(); });
  window.addEventListener('pageshow', rysuj);   // powrót strzałką „wstecz” z kalkulatora – świeża lista
  rysuj();
})();
