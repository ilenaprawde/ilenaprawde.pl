// Ile Naprawdę – N227: „Moje rachunki” (/moje-rachunki/). Działa w przeglądarce, bez serwera.
// Człowiek zaznacza, co płaci, i wpisuje JEDNĄ kwotę na pozycję. Porównujemy ją z naszymi danymi (kalkulatory, porównywarka abonamentów,
// ceny dziś, ranking) i pokazujemy: „Możesz zaoszczędzić ok. X zł rocznie” + przy każdej pozycji krótko, co zmienić.
// Uczciwie: gdy ktoś płaci mało – „Płacisz dobrze, nic nie zmieniaj”; pozycje zależne od sytuacji („Warto sprawdzić”) NIE wchodzą do sumy.
//
// Dane (modele pozycji) buduje zbuduj.js → strony_rachunki.js z RACHUNKI w dane.js, tymi samymi wzorami co kalkulatory (ILE.licz) –
// są wklejone w stronę jako JSON (#mr-dane). Te same funkcje `policz` / `tekst` działają w Node (budowa: przykłady w HTML, kontrola
// zgodności z kalkulatorami; test: node test_rachunki.js).
//
// PRYWATNOŚĆ: kwoty liczą się tylko tutaj, w przeglądarce – niczego nie wysyłamy (nie trafiają też do adresu strony ani do licznika odwiedzin:
// link „Sprawdź na swoich liczbach” przekazuje liczby po znaku #, którego przeglądarka nie wysyła do serwera; kalkulator od razu go usuwa).
// W pamięci przeglądarki (localStorage, klucz ile_rachunki_v1) zapisujemy WYŁĄCZNIE po kliknięciu „Zapisz moje rachunki” (zapis na żądanie
// użytkownika – art. 399 PKE); „Usuń zapisane” kasuje zapis. Zapis nie przenosi się między urządzeniami.
(function (root) {
  'use strict';
  var NB = ' ';
  function liczba(v, d) { return v.toLocaleString('pl-PL', { minimumFractionDigits: d, maximumFractionDigits: d }).replace(/\s/g, NB); }
  // kwota roczna: od 10 zł bez groszy („285 zł”), poniżej z groszami („4,27 zł”) – jak w rankingu oszczędności
  function zl(v) { v = Math.abs(v); return (v < 9.995 ? liczba(v, 2) : liczba(Math.round(v), 0)) + NB + 'zł'; }
  // cena: grosze tylko, gdy są („20 zł”, „18,50 zł”)
  function cena(v) { v = Math.round(Math.abs(v) * 100 + 1e-6) / 100; return (Math.abs(v - Math.round(v)) < 0.005 ? liczba(Math.round(v), 0) : liczba(v, 2)) + NB + 'zł'; }
  function procent(p) { var a = Math.abs(p); return (a < 10 ? a.toLocaleString('pl-PL', { maximumFractionDigits: 1 }) : String(Math.round(a))) + '%'; }
  // wpisana kwota: „162”, „162,50”, „1 200”, „45 zł”; wszystko inne = NaN
  function num(s) {
    s = String(s == null ? '' : s).replace(/[\s  ]/g, '').replace(/zł$/i, '').replace(',', '.');
    return /^\d{1,6}(\.\d{0,2})?$/.test(s) ? parseFloat(s) : NaN;
  }

  // ---------- wynik jednej pozycji: M = model z budowy, x = wpisana kwota ----------
  // typ: prog  – płacisz x, u nas najtaniej b → (x − b) × okres            (telefon, seriale, muzyka)
  //      proc  – zmiana daje p rachunku → x × okres × p                    (prąd: G12, ogrzewanie: 1°C mniej, abonament RTV z góry)
  //      ulga  – jak proc, ale najwyżej od kwoty lim w roku                (ulga na internet)
  //      lpg   – paliwo: udział p tańszego paliwa + zwrot instalacji ki    (informacja, poza sumą)
  //      wejscia – karnet: od ilu wejść w miesiącu się opłaca (cena wejścia e)
  // stan: 'rada' (kwota wchodzi do sumy) · 'sprawdz' (zależy od sytuacji – poza sumą) · 'dobrze' (płacisz mało) · 'info' (bez kwoty)
  function policz(M, x) {
    var ok = M.okres || 12, v = { x: x, rok: x * ok }, kw = null;
    if (M.typ === 'prog') kw = Math.max(0, x - M.b) * ok;
    else if (M.typ === 'proc') { kw = v.rok * M.p; if (M.dz) v.il = Math.round(v.rok / M.dz); }
    else if (M.typ === 'ulga') { v.pod = Math.min(v.rok, M.lim); kw = v.pod * M.p; }
    else if (M.typ === 'lpg') { kw = Math.max(0, v.rok * M.p - (M.dk || 0)); v.l = Math.round(x / M.pb); v.km = Math.round(v.rok / M.pb / M.sb * 100); v.zw = kw > 0 ? M.ki / kw * 12 : null; }
    else if (M.typ === 'wejscia') v.n = Math.floor(x / M.e + 1e-9) + 1;
    if (kw != null) kw = Math.round(kw * 100) / 100;
    var stan = kw == null ? 'info' : kw < Math.max(M.min || 0, 0.5) ? (M.dobrze ? 'dobrze' : 'info') : M.sum ? 'rada' : 'sprawdz';
    return { stan: stan, kw: kw, v: v };
  }
  function zwrot(m) { return m < 23.5 ? 'ok. ' + Math.max(2, Math.round(m)) + NB + 'miesiącach' : 'ok. ' + Math.round(m / 12) + NB + 'latach'; }
  function wstaw(t, o) { return String(t || '').replace(/\{(\w+)\}/g, function (_, k) { return o[k] != null ? o[k] : ''; }); }
  // zmienne do zdań: stałe z budowy (M.s) + liczone z kwoty; …q = liczba do adresu kalkulatora (bez spacji, przecinek dziesiętny)
  function zmienne(M, w) {
    var v = w.v, o = {}, k, q = function (n) { return String(Math.round(n * 100) / 100).replace('.', ','); };
    for (k in (M.s || {})) o[k] = M.s[k];
    o.x = cena(v.x); o.xq = q(v.x);
    if (w.kw != null) o.kw = zl(w.kw);
    if (v.il != null) o.ilq = String(v.il);
    if (v.pod != null) o.podq = q(v.pod);
    if (v.l != null) o.l = String(v.l);
    if (v.km != null) o.kmq = String(v.km);
    if (v.zw != null) o.zw = zwrot(v.zw);
    if (v.n != null) o.n = v.n === 1 ? '1 wejścia' : v.n + ' wejść';
    return o;
  }
  // zdania do pokazania: h = nagłówek z kwotą, rada = co zmienić, war = od czego zależy, link = kalkulator z liczbami użytkownika (po #)
  function tekst(M, w) {
    var o = zmienne(M, w), s = w.stan;
    return {
      stan: s,
      h: s === 'rada' ? 'Możesz płacić ok. ' + o.kw + ' rocznie mniej' : s === 'sprawdz' ? wstaw(M.h || 'Warto sprawdzić: do {kw} rocznie', o) : s === 'dobrze' ? 'Płacisz dobrze, nic nie zmieniaj.' : '',
      rada: wstaw(s === 'dobrze' ? M.dobrze : s === 'info' && M.info != null ? M.info : M.rada, o),
      war: s === 'dobrze' ? '' : wstaw(M.war, o),
      link: M.lu ? M.lu + (M.lq ? '#' + wstaw(M.lq, o) : '') : ''
    };
  }
  // suma: tylko pozycje 'rada'
  function podsumuj(W) {
    var s = 0, n = { rada: 0, sprawdz: 0, dobrze: 0, info: 0 };
    W.forEach(function (w) { n[w.stan]++; if (w.stan === 'rada') s += w.kw; });
    return { suma: Math.round(s), n: n };
  }

  // ---------- „ceny od tego czasu”: M.c = [{id, n, r, h: [[data, cena]…]}] – punkty zmian ceny z /ceny/ ----------
  var CZAS = { m: ['potaniał', 'podrożał'], z: ['potaniała', 'podrożała'], n: ['potaniało', 'podrożało'], mn: ['potaniały', 'podrożały'] };
  function cenaW(h, d) { var c = h[0][1], i; for (i = 0; i < h.length; i++) if (h[i][0] <= d) c = h[i][1]; return c; }
  function zmiany(M, x, d) {
    var out = [];
    (M.c || []).forEach(function (c) {
      if (!c.h || !c.h.length) return;
      var st = cenaW(c.h, d), no = c.h[c.h.length - 1][1], r = no - st;
      if (!(st > 0) || Math.abs(r) < 1e-9) return;
      var cz = (CZAS[c.r] || CZAS.m)[r > 0 ? 1 : 0], kier = r > 0 ? 'więcej' : 'mniej', t;
      if (M.skala) { var e = x * (M.okres || 12) * r / st; t = c.n + ' ' + cz + ' o ' + procent(r / st * 100) + (Math.abs(e) >= 0.5 ? ' – ' + M.skala + ' to ok. ' + zl(e) + ' rocznie ' + kier : '') + '.'; }
      else t = c.n + ' ' + cz + ' o ' + cena(r) + ' miesięcznie – w roku to ' + zl(r * 12) + ' ' + kier + '.';
      out.push({ id: c.id, t: t, gora: r > 0 });
    });
    return out;
  }

  var API = { policz: policz, tekst: tekst, podsumuj: podsumuj, zmiany: zmiany, zl: zl, cena: cena, num: num, wstaw: wstaw };
  if (typeof module !== 'undefined' && module.exports) module.exports = API;
  root.ILE_RACH = API;
  if (typeof document === 'undefined') return;

  // ================= strona /moje-rachunki/ =================
  var dane = document.getElementById('mr-dane'); if (!dane) return;
  var D; try { D = JSON.parse(dane.textContent); } catch (e) { return; }
  var $ = function (id) { return document.getElementById(id); }, KLUCZ = 'ile_rachunki_v1';
  var el = function (t, k, x) { var e = document.createElement(t); if (k) e.className = k; if (x != null) e.textContent = x; return e; };
  var dzis; try { dzis = new Intl.DateTimeFormat('sv-SE', { timeZone: 'Europe/Warsaw' }).format(new Date()); } catch (e) { dzis = new Date().toISOString().slice(0, 10); }
  var dataPL = function (d) { return d.slice(8, 10) + '.' + d.slice(5, 7) + '.' + d.slice(0, 4); };
  // pozycja po terminie (np. oferta do 25.01) znika także w przeglądarce, gdy strona jest starsza niż dzisiejsza data
  var P = [], MAP = {};
  D.p.forEach(function (M) {
    if (M.do && M.do < dzis) { document.querySelectorAll('[data-poz="' + M.id + '"]').forEach(function (e) { e.remove(); }); return; }
    P.push(M); MAP[M.id] = M;
  });
  var wyb = {};   // id → true (zaznaczone)
  var pole = function (id) { return $('i-' + id); };
  var wartosc = function (id) { var t = pole(id).value.trim(); if (!t) return { pusty: true }; var x = num(t); return x > 0 ? { x: x } : { zly: true }; };
  var msg = function (t) { var m = $('mr-msg'); m.textContent = t; clearTimeout(msg.t); msg.t = setTimeout(function () { m.textContent = ''; }, 7000); };
  var czytaj = function () { try { return JSON.parse(localStorage.getItem(KLUCZ) || 'null'); } catch (e) { return null; } };

  function wynikPozycji(id) {
    var M = MAP[id], box = $('w-' + id), w = wartosc(id), inp = pole(id);
    box.textContent = ''; inp.removeAttribute('aria-invalid');
    if (w.pusty) return null;
    if (w.zly) { inp.setAttribute('aria-invalid', 'true'); box.appendChild(el('p', 'mr-zle', 'Wpisz samą kwotę, np. ' + M.np + '.')); return null; }
    var r = policz(M, w.x), t = tekst(M, r);
    if (t.h) box.appendChild(el('p', 'mr-h ' + t.stan, t.h));
    if (t.rada) box.appendChild(el('p', 'mr-r', t.rada));
    if (t.war) box.appendChild(el('p', 'mr-wa', t.war));
    var l = el('p', 'rk-l');
    if (t.link) { var a = el('a', null, (M.lt || 'Sprawdź na swoich liczbach') + ' →'); a.href = (D.b || '') + t.link; l.appendChild(a); }
    if (M.rk && (t.stan === 'rada' || t.stan === 'sprawdz')) { var b = el('a', null, '☆ Dodaj do mojej listy'); b.href = (D.b || '') + '/oszczednosci/?dodaj=' + M.rk + '#r-' + M.rk; l.appendChild(b); }
    box.appendChild(l);
    return { id: id, x: w.x, stan: r.stan, kw: r.kw, rada: t.rada };
  }
  var stan = { suma: 0, r: {}, bar: false, widac: true };   // widac = wynik na górze jest na ekranie (wtedy pasek na dole się nie powtarza)
  function rysuj() {
    var W = [];
    P.forEach(function (M) { if (wyb[M.id]) { var w = wynikPozycji(M.id); if (w) W.push(w); } });
    var ps = podsumuj(W), box = $('mr-wynik'), zd = $('mr-zd'), zp = $('mr-zp'), bar = $('mr-bar');
    stan.suma = ps.suma; stan.r = {}; W.forEach(function (w) { stan.r[w.id] = w.x; });
    box.hidden = !W.length; zd.textContent = ''; zp.textContent = ''; box.className = 'mr-wynik';
    if (W.length) {
      if (ps.suma > 0) {
        zd.appendChild(document.createTextNode('Możesz zaoszczędzić ok.' + NB)); zd.appendChild(el('b', null, zl(ps.suma))); zd.appendChild(document.createTextNode(' rocznie'));
        if (ps.n.sprawdz) zp.textContent = 'Nie wliczamy pozycji „Warto sprawdzić” – zależą od Twojej sytuacji.';
      } else if (ps.n.dobrze && !ps.n.sprawdz && !ps.n.info) { box.className = 'mr-wynik ok'; zd.textContent = 'Płacisz dobrze, nic nie zmieniaj.'; }
      else { box.className = 'mr-wynik ok'; zd.textContent = 'Pewnej oszczędności tu nie widzimy.'; zp.textContent = 'Zobacz niżej, co warto sprawdzić.'; }
    }
    // N229: dane obrazka „Udostępnij” (N234; dawniej „Wyślij jako obrazek”) – suma + rada pozycji, która daje najwięcej; kwoty tylko na obrazku (link bez liczb, ?z=obraz)
    var top = W.filter(function (w) { return w.stan === 'rada'; }).sort(function (a, b) { return b.kw - a.kw; })[0], h1 = $('h1');
    stan.obraz = W.length && root.ILE_OBRAZ ? {
      pyt: h1 ? h1.textContent.trim() : 'Ile przepłacasz za rachunki?', a: ps.suma > 0 ? 'Możesz zaoszczędzić ok.' : '', k: ps.suma > 0 ? zl(ps.suma) : null,
      b: ps.suma > 0 ? 'rocznie' : zd.textContent, kol: 'green', rada: top ? top.rada : '',
      adres: 'ilenaprawde.pl/moje-rachunki', link: root.ILE_OBRAZ.link('/moje-rachunki/'), plik: 'ile-naprawde-moje-rachunki.png'
    } : null;
    if ($('mr-obr')) $('mr-obr').hidden = !stan.obraz;
    if ($('mr-zap')) $('mr-zap').hidden = !stan.obraz;   // N234: „Zapisz obrazek w telefonie”
    stan.bar = ps.suma > 0; bar.hidden = !(stan.bar && !stan.widac); $('mr-bs').textContent = zl(ps.suma);
    $('mr-zapis').hidden = !(Object.keys(wyb).some(function (k) { return wyb[k]; }) || zapisane);
  }
  function przelacz(id, on, fokus) {
    wyb[id] = on;
    var k = document.querySelector('.mr-k[data-id="' + id + '"]'), row = $('p-' + id);
    k.setAttribute('aria-pressed', String(on)); row.hidden = !on;
    if (!on) pole(id).value = '';
    rysuj();
    if (on && fokus) { try { pole(id).focus({ preventScroll: true }); } catch (e) { pole(id).focus(); } row.scrollIntoView({ block: 'center', behavior: 'smooth' }); }
  }
  try { new IntersectionObserver(function (e) { stan.widac = e[e.length - 1].isIntersecting; $('mr-bar').hidden = !(stan.bar && !stan.widac); }).observe($('mr-glowa')); } catch (e) { stan.widac = false; }
  document.querySelectorAll('.mr-k').forEach(function (k) { k.addEventListener('click', function () { przelacz(k.dataset.id, k.getAttribute('aria-pressed') !== 'true', true); }); });
  P.forEach(function (M) { pole(M.id).addEventListener('input', rysuj); });

  // wczytanie zapisanego (tylko odczyt – bez kliknięcia „Zapisz” niczego nie zapisujemy)
  var zap = czytaj(), zapisane = !!(zap && zap.r);
  if (zapisane) {
    var ids = Object.keys(zap.r).filter(function (id) { return MAP[id] && zap.r[id] > 0; });
    ids.forEach(function (id) { wyb[id] = true; pole(id).value = String(zap.r[id]).replace('.', ','); document.querySelector('.mr-k[data-id="' + id + '"]').setAttribute('aria-pressed', 'true'); $('p-' + id).hidden = false; });
    $('mr-us').hidden = false;
    if (ids.length && /^\d{4}-\d{2}-\d{2}$/.test(zap.d || '')) {
      var pw = $('mr-powrot'), lista = [];
      ids.forEach(function (id) { lista = lista.concat(zmiany(MAP[id], zap.r[id], zap.d)); });
      var p1 = el('p'); p1.appendChild(el('b', null, 'Twoje rachunki z ' + dataPL(zap.d) + '.'));
      p1.appendChild(document.createTextNode(lista.length ? ' Ceny od tego czasu:' : zap.d === dzis ? '' : ' Ceny, które śledzimy, są od tego czasu bez zmian.'));
      pw.appendChild(p1);
      if (lista.length) { var ul = el('ul'); lista.forEach(function (z) { ul.appendChild(el('li', z.gora ? 'up' : 'dn', z.t)); }); pw.appendChild(ul); }
      pw.hidden = false;
    }
  }
  $('mr-wyb').hidden = false; rysuj();
  // „wtedy wychodziło…” – gdy dzisiejsza suma różni się od zapisanej (zmieniły się ceny albo oferty)
  if (zapisane && typeof zap.s === 'number' && !$('mr-powrot').hidden && Math.abs(zap.s - stan.suma) >= 1)
    $('mr-powrot').appendChild(el('p', 'mr-wt', 'Wtedy wychodziło ok. ' + zl(zap.s) + ' rocznie do zaoszczędzenia, dziś ok. ' + zl(stan.suma) + '.'));
  if (zapisane && !$('mr-powrot').hidden) { var lc = el('a', null, 'Wszystkie ceny dziś →'); lc.href = (D.b || '') + '/ceny/'; var pc = el('p', 'mr-wt'); pc.appendChild(lc); $('mr-powrot').appendChild(pc); }

  if ($('mr-obr')) $('mr-obr').addEventListener('click', function () { if (stan.obraz) root.ILE_OBRAZ.wyslij(stan.obraz, { msg: $('mr-omsg') }); });
  if ($('mr-zap')) $('mr-zap').addEventListener('click', function () { if (stan.obraz) root.ILE_OBRAZ.zapisz(stan.obraz, { msg: $('mr-omsg') }); });
  $('mr-zapisz').addEventListener('click', function () {
    if (!Object.keys(stan.r).length) { msg('Najpierw wpisz choć jedną kwotę.'); return; }
    try {
      localStorage.setItem(KLUCZ, JSON.stringify({ d: dzis, r: stan.r, s: stan.suma }));
      zapisane = true; $('mr-us').hidden = false; $('mr-powrot').hidden = true;
      msg('Zapisano na tym urządzeniu. Wróć za jakiś czas – pokażemy, co zmieniło się w cenach.');
    } catch (e) { msg('Ta przeglądarka nie pozwala zapisać (np. tryb prywatny).'); }
  });
  $('mr-us').addEventListener('click', function () {
    try { localStorage.removeItem(KLUCZ); } catch (e) { }
    zapisane = false; $('mr-us').hidden = true; $('mr-powrot').hidden = true;
    P.forEach(function (M) { if (wyb[M.id]) { wyb[M.id] = false; pole(M.id).value = ''; document.querySelector('.mr-k[data-id="' + M.id + '"]').setAttribute('aria-pressed', 'false'); $('p-' + M.id).hidden = true; } });
    rysuj(); $('mr-zapis').hidden = false; msg('Usunięto zapisane rachunki z tego urządzenia.');
  });
})(typeof window !== 'undefined' ? window : globalThis);
