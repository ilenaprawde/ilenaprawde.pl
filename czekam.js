// Ile Naprawdę – N435 „Na co czekasz?” (/okazje/) i strona z linku w mailu (/powiadom/). Szukanie działa w przeglądarce (indeks /okazje/szukaj.json, pobierany dopiero po dotknięciu pola).
// Wpisane hasło i e-mail idą do Workera TYLKO po kliknięciu „Powiadom mnie”. Bez cookies, bez zapisu w przeglądarce, bez bibliotek z zewnątrz.
// N438: do 5 nazw naraz („Netflix, Julinek” albo „+ Dodaj kolejną”) – lista tylko w pamięci strony (i w historii tej karty, żeby „wstecz” jej nie zgubiło), jeden mail z jednym „Potwierdź”.
// Wszystko z indeksu i od człowieka wstawiamy jako tekst (textContent), nigdy jako HTML. Test: node test_powiadom.js
(function () {
  'use strict';
  var $ = function (i) { return document.getElementById(i); }, D = window.ILE_DOPASUJ, T = window.ILE_TEKSTY, t0 = Date.now();
  function el(t, k, x) { var e = document.createElement(t); if (k) e.className = k; if (x != null) e.textContent = x; return e; }
  // N438: wolny internet – po 40 s przestajemy czekać, zamiast wisieć na „Wysyłam…”
  function wyslij(w, sc, d) {
    var k = window.AbortController ? new AbortController() : null, z = k && setTimeout(function () { k.abort(); }, 40000);
    return fetch(w + '/powiadom/' + sc, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(d), signal: k ? k.signal : undefined }).then(function (r) { return r.json(); }).then(function (o) { clearTimeout(z); return o; }, function (e) { clearTimeout(z); throw e; });
  }
  function nazwyUl(u, L) { u.textContent = ''; L.forEach(function (h) { u.appendChild(el('li', null, h)); }); u.hidden = !L.length; }
  var BLAD = 'Nie udało się. Sprawdź internet i spróbuj jeszcze raz.';

  // ---------- /okazje/: pole „Na co czekasz?” ----------
  function szukajka() {
    var S = $('czekam'); if (!S || !D || !T) return;
    var B = document.body.dataset.baza || '', proba = S.dataset.proba === '1', q = $('ck-q'), box = $('ck-w'), brak = $('ck-brak'), pod = $('ck-pod'), msg = $('ck-msg2'), f2 = $('ck-f2'), tg = $('ck-tg'), nz = $('ck-nz'), dod = $('ck-dod'), IX = null, wczyt = null, lista = [], poszlo = false;
    var dzis = new Intl.DateTimeFormat('sv-SE', { timeZone: 'Europe/Warsaw' }).format(new Date());
    function indeks() { return wczyt || (wczyt = fetch(S.dataset.i).then(function (r) { if (!r.ok) throw 0; return r.json(); }).then(function (x) { IX = x; return x; }).catch(function (e) { wczyt = null; throw e; })); }
    function podp() {   // po przecinku podpowiadamy ostatnią nazwę
      pod.textContent = ''; var i = Math.max(q.value.lastIndexOf(','), q.value.lastIndexOf(';')) + 1, L = IX && document.activeElement === q ? D.podpowiedzi(q.value.slice(i), IX.n, 3) : [];
      L.forEach(function (n) { var b = el('button', 'ck-p', n); b.type = 'button'; b.addEventListener('click', function () { q.value = (i ? q.value.slice(0, i) + ' ' : '') + n; szukaj(); }); pod.appendChild(b); });
      pod.hidden = !L.length;
    }
    q.addEventListener('paste', function (e) {   // lista wklejona w kilku liniach: pole jednoliniowe skleiłoby „Netflix” i „Julinek” w jedno słowo
      var t = e.clipboardData && e.clipboardData.getData('text'); if (!t || !/[\r\n]/.test(t.trim())) return;
      e.preventDefault(); q.setRangeText(t.trim().replace(/\s*[\r\n]+\s*/g, ', '), q.selectionStart, q.selectionEnd, 'end'); podp();
    });
    q.addEventListener('focus', function () { indeks().then(podp, function () {}); });
    q.addEventListener('input', podp);
    function karta(k) {
      var li = el('li'), a = el('a', 'ck-k'); a.href = B + k.u; a.appendChild(el('b', null, k.t));
      a.appendChild(el('span', null, k.p)); var m = [k.m, T.kiedy(k, dzis).replace(/\.$/, '')].filter(Boolean).join(' · '); if (m) a.appendChild(el('small', null, m));
      li.appendChild(a); return li;
    }
    function wyniki(L, tyt, ile) {
      box.appendChild(el('p', 'ck-t', tyt)); var u = el('ul', 'ck-l'), n = 0;
      function wiecej() { L.slice(n, n += n ? 20 : ile).forEach(function (k) { u.appendChild(karta(k)); }); }
      wiecej(); box.appendChild(u);
      if (L.length > n) { var b = el('button', 'ck-w2', 'Pokaż więcej (' + (L.length - n) + ')'); b.type = 'button'; b.addEventListener('click', function () { wiecej(); if (n >= L.length) b.remove(); else b.textContent = 'Pokaż więcej (' + (L.length - n) + ')'; }); box.appendChild(b); }
    }
    // ---------- lista „na co czekam” ----------
    function dodaj(h) {   // → '' (jest na liście) | 'pelno'
      if (poszlo) { lista = []; poszlo = false; }   // poprzednia lista już wysłana – zaczynamy nową
      if (lista.some(function (x) { return D.norm(x) === D.norm(h); })) return '';
      if (lista.length >= D.NARAZ) return 'pelno';
      lista.push(h); return '';
    }
    function pokazListe() {
      brak.hidden = !lista.length; msg.textContent = ''; if (!lista.length) return;
      if (!f2 && !tg) { $('ck-zg').textContent = lista.join(', ') + ': dziś brak promocji. Nowe okazje dodajemy codziennie.'; lista = []; return; }
      nz.textContent = ''; nz.hidden = false; lista.forEach(function (h) {
        var li = el('li', null), b = el('button', 'ck-x', '×'); li.appendChild(el('span', null, h)); b.type = 'button'; b.setAttribute('aria-label', 'Usuń z listy: ' + h);
        b.addEventListener('click', function () { lista = lista.filter(function (x) { return x !== h; }); pokazListe(); (lista.length ? dod.hidden ? nz.querySelector('button') : dod : q).focus(); }); li.appendChild(b); nz.appendChild(li); });
      dod.hidden = lista.length >= D.NARAZ;
      $('ck-zg').hidden = false; $('ck-zg').textContent = T.zgoda(lista);
      if (f2) f2.hidden = false;
      if (tg) { var k = T.kodListy(lista); tg.parentNode.hidden = false; tg.href = 'https://t.me/' + S.dataset.bot + '?start=' + k.k; $('ck-tgn').textContent = k.n < lista.length ? 'Na Telegramie zapiszesz najpierw „' + lista[0] + '”. Resztę dodasz potem tak samo.' : ''; }
    }
    if (dod) dod.addEventListener('click', function () { q.value = ''; box.textContent = ''; pod.hidden = true; q.focus(); if (S.getBoundingClientRect().top < 0) S.scrollIntoView({ block: 'start' }); });
    function szukaj(cicho) {
      var W = D.rozdziel(q.value); pod.hidden = true; box.textContent = ''; if (poszlo) { lista = []; poszlo = false; } if (!W.length) { pokazListe(); if (!cicho) q.focus(); return; }
      if (W.length > 1) q.value = W.join(', ');
      box.appendChild(el('p', 'ck-t', 'Szukam…')); brak.hidden = true;
      indeks().then(function (I) {
        box.textContent = ''; var wiele = W.length > 1, jest = false, nie = [], byly = {};
        W.forEach(function (h) {
          var pop = D.popraw(h, I.n, I); if (pop) { if (!wiele) q.value = pop; h = pop; }
          h = D.ladnie(h, I.n); if (byly[D.norm(h)]) return; byly[D.norm(h)] = 1;   // „netflix, netlfix” = jedna nazwa
          var kr = h.length > D.MAX ? h.slice(0, D.MAX) + '…' : h, pw = D.sprawdz(h, I), L = pw && pw !== 'ogolne' ? [] : D.szukaj(h, I.k, I, dzis), pewne = L.filter(function (k) { return k.z || k.r !== 'n' && (pw === 'ogolne' || D.pasuje(h, k, I)); });
          if (pewne.length) jest = true;
          if (L.length) wyniki(L, wiele ? kr + (pewne.length ? ' – mamy to teraz:' : ' – może chodzi o to:') : pewne.length ? 'Mamy to teraz:' : 'Może chodzi o to:', wiele ? 1 : 3);
          if (pw && (pw !== 'ogolne' || !L.length)) box.appendChild(el('p', 'ck-t', wiele ? kr + ': ' + T.POWODY[pw] : T.POWODY[pw]));
          else if (pw) box.appendChild(el('p', 'ck-n', 'Za dużo wyników? Dopisz nazwę albo miasto.'));
          else if (!pewne.length && dodaj(h)) nie.push(h);
        });
        if (nie.length) box.appendChild(el('p', 'ck-t', 'Najwyżej ' + D.NARAZ + ' nazw naraz. Nie dodaliśmy: ' + nie.join(', ') + '. Usuń coś z listy albo wyślij tę i zacznij nową.'));
        pokazListe();
        if (!cicho && S.getBoundingClientRect().top > 160) S.scrollIntoView({ block: 'start' });   // telefon: wynik od razu widać
        if (!cicho) S.dispatchEvent(new CustomEvent('czekam', { bubbles: true, detail: jest ? 'jest' : 'brak' }));   // licznik.js: samo zdarzenie, nigdy wpisany tekst
      }, function () { box.textContent = ''; pokazListe(); box.appendChild(el('p', 'ck-t', BLAD)); });
    }
    $('ck-f').addEventListener('submit', function (e) { e.preventDefault(); szukaj(); q.blur(); });
    function schowaj() { poszlo = true; if (f2) f2.hidden = true; if (tg) tg.parentNode.hidden = true; $('ck-zg').hidden = nz.hidden = dod.hidden = true; box.textContent = ''; }
    function gotowe(tekst, adres) {   // adres na ekranie: literówka w adresie to najczęstszy powód „nie ma maila”
      schowaj(); msg.textContent = tekst; var p = el('span', 'ck-ad', 'Mail wysłany na: ' + adres), b = el('button', 'ck-w2', 'Zły adres? Popraw'); b.type = 'button';
      b.addEventListener('click', function () { poszlo = false; if (proba) $('ck-podglad').hidden = true; pokazListe(); $('ck-e').focus(); }); msg.appendChild(p); msg.appendChild(b);
      S.dispatchEvent(new CustomEvent('czekam', { bubbles: true, detail: 'zapis' }));
    }
    if (f2) f2.addEventListener('submit', function (e) {
      e.preventDefault(); var a = $('ck-e').value.trim(), b = $('ck-b2'), L = lista.slice(); if (!L.length || b.disabled) return;
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(a)) { msg.textContent = 'Wpisz poprawny adres e-mail.'; $('ck-e').focus(); return; }
      b.disabled = true; msg.textContent = 'Wysyłam…';
      (proba ? Promise.resolve({ ok: true, tekst: T.DZIEKI }) : wyslij(S.dataset.w, 'zapis', { e: a, hs: L, www: $('ck-www').value, ms: Date.now() - t0 }))
        .then(function (o) { b.disabled = false; if (o.ok) { lista = L; gotowe(o.tekst, a); if (proba) podglad('mail'); } else msg.textContent = o.tekst || BLAD; }, function () { b.disabled = false; msg.textContent = 'Nie wiemy, czy się udało. Zajrzyj do poczty. Nie ma maila? Spróbuj jeszcze raz.'; });
    });
    // „wstecz” po obejrzeniu oferty albo polityki prywatności: lista wraca (historia tej jednej karty, nie zapis w przeglądarce)
    S.addEventListener('click', function (e) { var a = e.target.closest && e.target.closest('a'); if (a && lista.length && !poszlo) try { history.replaceState(Object.assign({}, history.state, { ck: lista }), ''); } catch (x) { /* trudno – lista przepadnie */ } });
    if (tg) tg.addEventListener('click', function (e) { S.dispatchEvent(new CustomEvent('czekam', { bubbles: true, detail: 'zapis' })); if (proba) { e.preventDefault(); podglad('tg'); } });
    // ---------- /proba/powiadom/: atrapa – nic nie wychodzi, pokazujemy prawdziwe szablony ----------
    function podglad(co) {
      var P = $('ck-podglad'); P.textContent = ''; P.hidden = false;
      var za = new Date(); za.setFullYear(za.getFullYear() + 1);
      var L = lista.slice(), cud = T.wCudz(L), G = L.slice(0, 2).map(function (h) { return { h: h, karty: [{ t: h + ': przykładowa promocja', p: 'W promocji: 0 zł. Normalna cena: 30 zł za miesiąc.', d: dzis, u: '/okazje/' }], usun: T.STRONA + '/powiadom/?u=proba' }; });
      function mail(tyt, m, klik) { P.appendChild(el('h2', null, tyt)); P.appendChild(el('p', 'ck-n', 'Temat: ' + m.temat)); var i = el('iframe', 'ck-if'); i.title = tyt; i.setAttribute('sandbox', 'allow-same-origin'); i.srcdoc = m.html; P.appendChild(i);
        i.addEventListener('load', function () { i.style.height = i.contentDocument.documentElement.scrollHeight + 'px'; [].forEach.call(i.contentDocument.links, function (a) { a.addEventListener('click', function (e) { e.preventDefault(); klik(a.textContent); }); }); }); }
      if (co === 'tg') { P.appendChild(el('h2', null, 'Tak odpowie bot na Telegramie')); P.appendChild(el('p', 'ck-dy', T.tgZapis(L, za.toISOString().slice(0, 10)))); P.appendChild(el('p', 'ck-dy', T.tgOkazja(G, dzis))); }
      else mail('Taki mail przyjdzie', T.mailPotwierdz(L, T.STRONA + '/powiadom/?t=proba'), function () {
        P.textContent = ''; P.appendChild(el('p', 'ck-zg', L.length > 1 ? 'Powiadomić Cię o tych promocjach?' : 'Czekasz na ' + cud + '?')); if (L.length > 1) { var u = el('ul', 'ck-pl'); nazwyUl(u, L); P.appendChild(u); } var b = el('button', 'cta', 'Tak, powiadom mnie'); b.type = 'button'; P.appendChild(b);
        b.addEventListener('click', function () { b.remove(); P.appendChild(el('p', 'ck-t', 'Gotowe. Napiszemy, gdy pojawi się promocja.')); mail('A taki, gdy pojawi się promocja', T.mailOkazja(G, L.length > 1 ? T.STRONA + '/powiadom/?a=proba' : '', dzis), function (x) { P.textContent = ''; P.appendChild(el('p', 'ck-t', /^Usuń/.test(x) ? 'Usunięte. ' + (/wszystkie/.test(x) ? 'Nie napiszemy już do Ciebie.' : 'O tym już nie napiszemy.') : 'Tu otworzy się karta oferty.')); }); });
      });
      P.scrollIntoView({ block: 'start' });
    }
    var h0 = /^#czekam=(.+)$/.exec(location.hash);   // z głównej wyszukiwarki bez wyniku; po „#” – nie idzie na serwer
    if (h0) { try { q.value = decodeURIComponent(h0[1]).slice(0, 220); } catch (e) { /* zły adres – puste pole */ } S.scrollIntoView(); if (q.value) szukaj(); }
    else { var st = history.state && history.state.ck; if (Array.isArray(st) && st.length && (f2 || tg)) { q.value = st.join(', '); szukaj(true); } }
  }

  // ---------- /powiadom/: ?t= potwierdzenie (dopiero po kliknięciu przycisku), ?u= usunięcie: od razu po otwarciu (obiecujemy jedno kliknięcie), a przez pierwsze 10 minut od wysłania maila – przyciskiem, bo wtedy linki otwierają filtry poczty (N437; ?w= chwila wysłania) ----------
  function potwierdzenie() {
    var P = $('ck-po'); if (!P) return;
    var m = /[?&]([tua])=([A-Za-z0-9_-]{16,64})/.exec(location.search), wys = /[?&]w=([a-z0-9]{5,8})(?:&|$)/.exec(location.search), H = $('ck-ph'), O = $('ck-pp'), U = $('ck-pl'), X = $('ck-px'), W = P.dataset.w;
    if (!m) { O.textContent = 'Ta strona otwiera się z linku w mailu od nas.'; return; }
    try { history.replaceState(null, '', location.pathname); } catch (e) { /* kod zostaje w pasku – trudno */ }
    function pokaz(h, o, L) { H.textContent = h; O.textContent = o; nazwyUl(U, L && L.length > 1 ? L : []); X.textContent = ''; }
    function gdy(L) { return L.length > 1 ? 'Napiszemy, gdy pojawi się promocja. Czekasz na:' : 'Napiszemy, gdy pojawi się promocja „' + L[0] + '”.'; }
    var BRAK10 = ' Można czekać najwyżej na 10 rzeczy. Żeby zwolnić miejsce, wpisz to jeszcze raz w Okazjach – przyślemy mail z Twoją listą i linkami „Usuń”.';
    var WYG = ['Ten link już nie działa', 'Link działa 24 godziny. Potwierdzone wcześniej? Nic nie musisz robić. Jeśli nie, wejdź w Okazje i wpisz nazwę jeszcze raz.'];
    if (m[1] !== 't') {   // u = jedna nazwa, a = wszystkie (N438)
      var wsz = m[1] === 'a';
      var kiedy = wys ? parseInt(wys[1], 36) * 1000 : 0, stary = kiedy && Date.now() - kiedy > 6e5;
      if (navigator.webdriver && !window.ILE_TEST) return;   // automat nie wypisuje człowieka
      var usun = function () { $('ck-pb').hidden = true; pokaz('Usuwam…', ''); wyslij(W, 'usun', wsz ? { a: m[2] } : { t: m[2] }).then(function (o) { if (!o.ok) throw 0; pokaz('Usunięte', wsz ? 'Nie napiszemy już do Ciebie. Wszystkie Twoje zapisy są skasowane.' : o.h ? 'Nie napiszemy już o „' + o.h + '”. ' + (o.inne ? 'Na resztę nadal czekasz.' : 'Twój zapis jest skasowany.') : 'Ten zapis jest już skasowany.'); }).catch(function () { pokaz('Nie udało się usunąć', 'Otwórz link jeszcze raz albo odpisz na nasz mail.'); }); };
      if (stary) return usun();
      pokaz(wsz ? 'Usunąć wszystkie powiadomienia?' : 'Usunąć to powiadomienie?', wsz ? 'Kliknij, a od razu skasujemy wszystko, na co czekasz.' : 'Kliknij, a od razu skasujemy ten zapis.');
      $('ck-ok').textContent = wsz ? 'Usuń wszystkie' : 'Usuń powiadomienie'; $('ck-pb').hidden = false; $('ck-ok').addEventListener('click', usun);
      return;
    }
    pokaz('Chwileczkę…', '');
    wyslij(W, 'info', { t: m[2] }).then(function (o) {
      var L = o.hs || [o.h];
      if (o.stan === 'jest') return pokaz('Już zapisane', gdy(L), L);
      if (o.stan !== 'czeka') return pokaz(WYG[0], WYG[1]);
      var ILE = 'Napiszemy tylko wtedy, gdy pojawi się promocja. Zapis działa 12 miesięcy.';
      pokaz(L.length > 1 ? 'Powiadomić Cię o tych promocjach?' : 'Czekasz na „' + L[0] + '”?', ILE, L);
      var b = $('ck-ok'); $('ck-pb').hidden = false;
      b.addEventListener('click', function () { b.disabled = true; X.textContent = 'Zapisuję…';
        wyslij(W, 'potwierdz', { t: m[2] }).then(function (x) {
          if (x.kod === 'wygasl') { $('ck-pb').hidden = true; return pokaz(WYG[0], WYG[1]); }
          if (x.kod === 'pelno') { $('ck-pb').hidden = true; return pokaz('Nie zapisaliśmy', 'Masz już komplet.' + BRAK10); }
          if (!x.ok) { b.disabled = false; X.textContent = x.tekst || BLAD; return; }
          var Z = x.hs || L; $('ck-pb').hidden = true; pokaz('Gotowe', gdy(Z), Z); X.textContent = x.pelno && x.pelno.length ? 'Nie zmieściło się: ' + x.pelno.join(', ') + '.' + BRAK10 : 'Zrezygnujesz jednym kliknięciem w mailu z okazją.'; })
          .catch(function () { b.disabled = false; X.textContent = BLAD; }); });
    }).catch(function () { pokaz('Nie udało się', 'Otwórz link z maila jeszcze raz za chwilę.'); });
  }
  szukajka(); potwierdzenie();
})();
