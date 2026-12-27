// Ile Naprawdę – N435 „Na co czekasz?” (/okazje/) i strona z linku w mailu (/powiadom/). Szukanie działa w przeglądarce (indeks /okazje/szukaj.json, pobierany dopiero po dotknięciu pola).
// Wpisane hasło i e-mail idą do Workera TYLKO po kliknięciu „Powiadom mnie”. Bez cookies, bez zapisu w przeglądarce, bez bibliotek z zewnątrz.
// Wszystko z indeksu i od człowieka wstawiamy jako tekst (textContent), nigdy jako HTML. Test: node test_powiadom.js
(function () {
  'use strict';
  var $ = function (i) { return document.getElementById(i); }, D = window.ILE_DOPASUJ, T = window.ILE_TEKSTY, t0 = Date.now();
  function el(t, k, x) { var e = document.createElement(t); if (k) e.className = k; if (x != null) e.textContent = x; return e; }
  function wyslij(w, sc, d) { return fetch(w + '/powiadom/' + sc, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(d) }).then(function (r) { return r.json(); }); }
  var BLAD = 'Nie udało się. Sprawdź internet i spróbuj jeszcze raz.';

  // ---------- /okazje/: pole „Na co czekasz?” ----------
  function szukajka() {
    var S = $('czekam'); if (!S || !D || !T) return;
    var B = document.body.dataset.baza || '', proba = S.dataset.proba === '1', q = $('ck-q'), box = $('ck-w'), brak = $('ck-brak'), pod = $('ck-pod'), msg = $('ck-msg2'), f2 = $('ck-f2'), tg = $('ck-tg'), IX = null, wczyt = null, haslo = '';
    var dzis = new Intl.DateTimeFormat('sv-SE', { timeZone: 'Europe/Warsaw' }).format(new Date());
    function indeks() { return wczyt || (wczyt = fetch(S.dataset.i).then(function (r) { if (!r.ok) throw 0; return r.json(); }).then(function (x) { IX = x; return x; }).catch(function (e) { wczyt = null; throw e; })); }
    function podp() {
      pod.textContent = ''; var L = IX && document.activeElement === q ? D.podpowiedzi(q.value, IX.n, 3) : [];
      L.forEach(function (n) { var b = el('button', 'ck-p', n); b.type = 'button'; b.addEventListener('click', function () { q.value = n; szukaj(); }); pod.appendChild(b); });
      pod.hidden = !L.length;
    }
    q.addEventListener('focus', function () { indeks().then(podp, function () {}); });
    q.addEventListener('input', podp);
    function karta(k) {
      var li = el('li'), a = el('a', 'ck-k'); a.href = B + k.u; a.appendChild(el('b', null, k.t));
      a.appendChild(el('span', null, k.p)); var m = [k.m, T.kiedy(k, dzis).replace(/\.$/, '')].filter(Boolean).join(' · '); if (m) a.appendChild(el('small', null, m));
      li.appendChild(a); return li;
    }
    function lista(L, tyt) {
      box.appendChild(el('p', 'ck-t', tyt)); var u = el('ul', 'ck-l'), n = 0;
      function wiecej() { L.slice(n, n += n ? 20 : 3).forEach(function (k) { u.appendChild(karta(k)); }); }
      wiecej(); box.appendChild(u);
      if (L.length > n) { var b = el('button', 'ck-w2', 'Pokaż więcej (' + (L.length - n) + ')'); b.type = 'button'; b.addEventListener('click', function () { wiecej(); if (n >= L.length) b.remove(); else b.textContent = 'Pokaż więcej (' + (L.length - n) + ')'; }); box.appendChild(b); }
    }
    function pokazBrak(h) {
      haslo = h; brak.hidden = false; msg.textContent = '';
      if (!f2 && !tg) { $('ck-zg').textContent = h + ': dziś brak promocji. Nowe okazje dodajemy codziennie.'; return; }
      $('ck-zg').textContent = T.zgoda(h);
      if (f2) f2.hidden = false;
      if (tg) { tg.parentNode.hidden = false; tg.href = 'https://t.me/' + S.dataset.bot + '?start=' + T.kod(h); }
    }
    function szukaj() {
      var h = q.value.trim(); pod.hidden = true; box.textContent = ''; brak.hidden = true; if (!h) { q.focus(); return; }
      box.appendChild(el('p', 'ck-t', 'Szukam…'));
      indeks().then(function (I) {
        box.textContent = '';
        var pop = D.popraw(h, I.n, I); if (pop) { h = pop; q.value = h; }
        h = D.ladnie(h, I.n);
        var pw = D.sprawdz(h, I), L = pw && pw !== 'ogolne' ? [] : D.szukaj(h, I.k, I, dzis), pewne = L.filter(function (k) { return k.z || k.r !== 'n' && (pw === 'ogolne' || D.pasuje(h, k, I)); });
        if (L.length) lista(L, pewne.length ? 'Mamy to teraz:' : 'Może chodzi o to:');
        if (pw && (pw !== 'ogolne' || !L.length)) box.appendChild(el('p', 'ck-t', T.POWODY[pw]));
        else if (pw) box.appendChild(el('p', 'ck-n', 'Za dużo wyników? Dopisz nazwę albo miasto.'));
        else if (!pewne.length) pokazBrak(h);
        if (S.getBoundingClientRect().top > 160) S.scrollIntoView({ block: 'start' });   // telefon: wynik od razu widać
        S.dispatchEvent(new CustomEvent('czekam', { bubbles: true, detail: pewne.length ? 'jest' : 'brak' }));   // licznik.js: samo zdarzenie, nigdy wpisany tekst
      }, function () { box.textContent = ''; box.appendChild(el('p', 'ck-t', BLAD)); });
    }
    $('ck-f').addEventListener('submit', function (e) { e.preventDefault(); szukaj(); q.blur(); });
    function gotowe(tekst) { msg.textContent = tekst; if (f2) f2.hidden = true; if (tg) tg.parentNode.hidden = true; S.dispatchEvent(new CustomEvent('czekam', { bubbles: true, detail: 'zapis' })); }
    if (f2) f2.addEventListener('submit', function (e) {
      e.preventDefault(); var a = $('ck-e').value.trim(), b = $('ck-b2');
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(a)) { msg.textContent = 'Wpisz poprawny adres e-mail.'; $('ck-e').focus(); return; }
      b.disabled = true; msg.textContent = 'Wysyłam…';
      (proba ? Promise.resolve({ ok: true, tekst: 'Sprawdź pocztę i kliknij „Potwierdź”. Nie ma maila? Zajrzyj do zakładki Oferty i do spamu. Link działa 24 godziny.' }) : wyslij(S.dataset.w, 'zapis', { e: a, h: haslo, www: $('ck-www').value, ms: Date.now() - t0 }))
        .then(function (o) { b.disabled = false; if (o.ok) { gotowe(o.tekst); if (proba) podglad('mail'); } else msg.textContent = o.tekst || BLAD; }, function () { b.disabled = false; msg.textContent = BLAD; });
    });
    if (tg) tg.addEventListener('click', function (e) { S.dispatchEvent(new CustomEvent('czekam', { bubbles: true, detail: 'zapis' })); if (proba) { e.preventDefault(); podglad('tg'); } });
    // ---------- /proba/powiadom/: atrapa – nic nie wychodzi, pokazujemy prawdziwe szablony ----------
    function podglad(co) {
      var P = $('ck-podglad'); P.textContent = ''; P.hidden = false;
      var za = new Date(); za.setFullYear(za.getFullYear() + 1);
      var k = [{ t: haslo + ': przykładowa promocja', p: 'W promocji: 0 zł. Normalna cena: 30 zł za miesiąc.', d: dzis, u: '/okazje/' }];
      function mail(tyt, m, klik) { P.appendChild(el('h2', null, tyt)); P.appendChild(el('p', 'ck-n', 'Temat: ' + m.temat)); var i = el('iframe', 'ck-if'); i.title = tyt; i.setAttribute('sandbox', 'allow-same-origin'); i.srcdoc = m.html; P.appendChild(i);
        i.addEventListener('load', function () { i.style.height = i.contentDocument.documentElement.scrollHeight + 'px'; [].forEach.call(i.contentDocument.links, function (a) { a.addEventListener('click', function (e) { e.preventDefault(); klik(a.textContent); }); }); }); }
      if (co === 'tg') { P.appendChild(el('h2', null, 'Tak odpowie bot na Telegramie')); P.appendChild(el('p', 'ck-dy', T.tgZapis(haslo, za.toISOString().slice(0, 10)))); P.appendChild(el('p', 'ck-dy', T.tgOkazja(haslo, k, dzis))); }
      else mail('Taki mail przyjdzie', T.mailPotwierdz(haslo, T.STRONA + '/powiadom/?t=proba'), function () {
        P.textContent = ''; P.appendChild(el('p', 'ck-zg', 'Powiadomić Cię, gdy pojawi się promocja „' + haslo + '”?')); var b = el('button', 'cta', 'Tak, powiadom mnie'); b.type = 'button'; P.appendChild(b);
        b.addEventListener('click', function () { b.remove(); P.appendChild(el('p', 'ck-t', 'Gotowe. Napiszemy, gdy pojawi się promocja „' + haslo + '”.')); mail('A taki, gdy pojawi się promocja', T.mailOkazja(haslo, k, T.STRONA + '/powiadom/?u=proba', dzis), function (x) { P.textContent = ''; P.appendChild(el('p', 'ck-t', x === 'Usuń' ? 'Usunięte. Nie napiszemy już o „' + haslo + '”.' : 'Tu otworzy się karta oferty.')); }); });
      });
      P.scrollIntoView({ block: 'start' });
    }
    var h0 = /^#czekam=(.+)$/.exec(location.hash);   // z głównej wyszukiwarki bez wyniku; po „#” – nie idzie na serwer
    if (h0) { try { q.value = decodeURIComponent(h0[1]).slice(0, 60); } catch (e) { /* zły adres – puste pole */ } S.scrollIntoView(); if (q.value) szukaj(); }
  }

  // ---------- /powiadom/: ?t= potwierdzenie (dopiero po kliknięciu przycisku), ?u= usunięcie: od razu po otwarciu (obiecujemy jedno kliknięcie), a przez pierwsze 10 minut od wysłania maila – przyciskiem, bo wtedy linki otwierają filtry poczty (N437; ?w= chwila wysłania) ----------
  function potwierdzenie() {
    var P = $('ck-po'); if (!P) return;
    var m = /[?&]([tu])=([A-Za-z0-9_-]{16,64})/.exec(location.search), wys = /[?&]w=([a-z0-9]{5,8})(?:&|$)/.exec(location.search), H = $('ck-ph'), O = $('ck-pp'), W = P.dataset.w;
    if (!m) return;
    try { history.replaceState(null, '', location.pathname); } catch (e) { /* kod zostaje w pasku – trudno */ }
    function pokaz(h, o) { H.textContent = h; O.textContent = o; }
    var WYG = ['Ten link już nie działa', 'Bez kliknięcia kasujemy zapis po 24 godzinach. Wejdź w Okazje i wpisz nazwę jeszcze raz.'];
    if (m[1] === 'u') {
      var kiedy = wys ? parseInt(wys[1], 36) * 1000 : 0, stary = kiedy && Date.now() - kiedy > 6e5;
      if (navigator.webdriver && !window.ILE_TEST) return;   // automat nie wypisuje człowieka
      var usun = function () { $('ck-pb').hidden = true; pokaz('Usuwam…', ''); wyslij(W, 'usun', { t: m[2] }).then(function (o) { if (!o.ok) throw 0; pokaz('Usunięte', o.h ? 'Nie napiszemy już o „' + o.h + '”. Twój zapis jest skasowany.' : 'Ten zapis jest już skasowany.'); }).catch(function () { pokaz('Nie udało się usunąć', 'Otwórz link jeszcze raz albo odpisz na nasz mail.'); }); };
      if (stary) return usun();
      pokaz('Nie pisać już do Ciebie?', 'Kliknij, a od razu skasujemy ten zapis.');
      $('ck-ok').textContent = 'Usuń powiadomienie'; $('ck-pb').hidden = false; $('ck-ok').addEventListener('click', usun);
      return;
    }
    pokaz('Chwileczkę…', '');
    wyslij(W, 'info', { t: m[2] }).then(function (o) {
      if (o.stan === 'jest') return pokaz('Już zapisane', 'Napiszemy, gdy pojawi się promocja „' + o.h + '”.');
      if (o.stan !== 'czeka') return pokaz(WYG[0], WYG[1]);
      pokaz('Czekasz na „' + o.h + '”?', 'Napiszemy tylko wtedy, gdy pojawi się promocja. Zapis działa 12 miesięcy.');
      var b = $('ck-ok'); $('ck-pb').hidden = false;
      b.addEventListener('click', function () { b.disabled = true;
        wyslij(W, 'potwierdz', { t: m[2] }).then(function (x) { if (x.kod === 'wygasl') { $('ck-pb').hidden = true; return pokaz(WYG[0], WYG[1]); } if (!x.ok) throw 0; $('ck-pb').hidden = true; pokaz('Gotowe', 'Napiszemy, gdy pojawi się promocja „' + o.h + '”. Usuniesz to jednym kliknięciem w mailu.'); })
          .catch(function () { b.disabled = false; O.textContent = BLAD; }); });
    }).catch(function () { pokaz('Nie udało się', 'Otwórz link z maila jeszcze raz za chwilę.'); });
  }
  szukajka(); potwierdzenie();
})();
