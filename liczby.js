// Ile Naprawdę – N409 (decyzja Pawła 25.12.2026): liczby człowieka w kalkulatorze.
// 1) ZAPAMIĘTANE przy gwiazdce: localStorage ile_liczby_v1 = { id: {v:{pole:liczba}, d:'RRRR-MM-DD', f?:nr filmu, e?:nazwa przykładu, l?:lista lampek} }.
//    Zapis TYLKO po kliknięciu („☆ Do ulubionych” albo „Zapamiętaj moje liczby”), tylko w tym telefonie. Zapisujemy wyłącznie pola, które człowiek ZMIENIŁ –
//    pole nietknięte ma po powrocie dzisiejszą cenę z automatu. „Usuń liczby”, zdjęcie gwiazdki i „Wyczyść” w „Twoje kalkulatory” kasują zapis.
// 2) WYSŁANE („Udostępnij”): liczby nadawcy idą po znaku # (#wynik=1&sp=8.2&…) – tej części adresu przeglądarka nie wysyła do serwera, a app.js usuwa ją
//    z paska adresu, zanim ruszy licznik odwiedzin (na czas odświeżenia karty zostaje w history.state). Nic nie zapisujemy u odbiorcy.
// Oba źródła są SPRAWDZANE tak samo (sprawdz): liczba z zakresu, opcja z listy, nazwa bez znaków specjalnych, a cały zestaw musi dać poprawny wynik – inaczej
// zostaje zwykły przykład. Tekst trafia na stronę tylko jako wartość pola / textContent, nigdy jako HTML. Kwot nigdy nie wkładamy po „?” ani do liczników.
// Ładuje się PRZED app.js. Testy: node test_liczby.js (klikanie, pamięć, adres).
(function (G) {
  'use strict';
  var KL = 'ile_liczby_v1', MAX = 12, ZNACZNIK = 'wynik';
  var LICZBA = /^\d{1,9}([.,]\d{1,4})?$/, NAZWA = /^[\p{L}\p{N}][\p{L}\p{N} ,%+×-]{0,39}$/u;
  function pole(c, id) { return c.in.filter(function (x) { return x.id === id; })[0]; }
  // jedna wartość pola: poprawna → tekst jak w polu (przecinek), zła → null
  function sprawdz(c, id, w) {
    var x = pole(c, id); if (!x || w == null) return null; w = String(w).trim();
    if (x.chk) return w === '1' || w === '0' ? w : null;
    if (x.opt) { var O = x.opt.filter(function (o) { return String(o[1]).replace(',', '.') === w.replace(',', '.'); })[0]; return O ? String(O[1]) : null; }
    if (x.txt) return NAZWA.test(w) ? w : null;
    if (w === '') return x.opc ? '' : null;
    return LICZBA.test(w) ? w.replace('.', ',') : null;
  }
  // lista lampek (kalkulator `lampki`): „nazwa|moc|ile|godzin|0;…”
  function lista(t) {
    if (typeof t !== 'string' || t.length > 1500) return null;
    var L = t.split(';'); if (!L.length || L.length > 20) return null;
    var ok = L.every(function (q) { var a = q.split('|'); return a.length === 5 && (a[0] === '' || NAZWA.test(a[0])) && [a[1], a[2], a[3]].every(function (z) { return LICZBA.test(z); }) && parseFloat(a[3].replace(',', '.')) <= 24 && /^[01]$/.test(a[4]); });
    return ok ? t : null;
  }
  // zestaw daje poprawny wynik tym samym wzorem? (np. „rok ma 365 dni”, dzielenie przez zero → nie)
  function daWynik(I, c, set) {
    try { var r = (c.f0 || c.f)(I.wartosciDomyslne(c, set));   // f0 = sam wzór (nowy.js) – bez rysowania strony
      return r.sk !== 'SPRAWDŹ DANE' && !/NaN|Infinity|∞|undefined/.test(JSON.stringify([r.l, r.svt])) && !(typeof r.sv === 'number' && !isFinite(r.sv)); } catch (e) { return false; }
  }
  // wszystkie pola albo nic: jedno złe = nie zgadujemy, zostaje przykład. baza = liczby widoku filmu / przykładu, na które nakładamy
  function zestaw(I, c, v, baza) {
    if (c.stare) v = c.stare(v || {});   // N428: stary link bez nowego pola (np. parking) – patrz dane.js → stare
    var o = {}, k = Object.keys(v || {}); if (k.length > 40) return null;
    for (var i = 0; i < k.length; i++) { var w = sprawdz(c, k[i], v[k[i]]); if (w == null) return null; o[k[i]] = w; }
    return daWynik(I, c, Object.assign({}, baza, o)) ? o : null;
  }
  // część adresu po „#” → { od:true, v, e, l } (wysłane przez kogoś) albo { v } (z „Moich rachunków”: #k=1996&tn=22); null = nic dla nas
  function zAdresu(c, hash) {
    var t = String(hash || '').replace(/^#/, ''); if (t.indexOf('=') < 1 || t.length > 2000) return null;
    var P; try { P = new URLSearchParams(t); } catch (e) { return null; }
    var od = P.get(ZNACZNIK) === '1', o = { od: od, v: {} }, zle = false;
    P.forEach(function (w, k) {
      if (k === ZNACZNIK) return;
      if (od && k === 'przyklad') { o.e = String(w).slice(0, 60); return; }
      if (od && c.lista && k === 'lista') { o.l = lista(w); if (!o.l) zle = true; return; }
      if (pole(c, k)) o.v[k] = w; else if (od) zle = true;
    });
    return zle ? null : o;
  }
  function doAdresu(o) {
    var P = new URLSearchParams(); P.set(ZNACZNIK, '1'); if (o.e) P.set('przyklad', o.e);
    Object.keys(o.v || {}).forEach(function (k) { P.set(k, String(o.v[k]).replace(/^(\d+),(\d+)$/, '$1.$2')); }); if (o.l) P.set('lista', o.l);
    return Object.keys(o.v || {}).length || o.e || o.l ? '#' + P.toString() : '';
  }
  // ---- pamięć telefonu ----
  function wszystko() { try { var j = JSON.parse(G.localStorage.getItem(KL) || '{}'); return j && typeof j === 'object' && !Array.isArray(j) ? j : {}; } catch (e) { return {}; } }
  function zapiszW(j) { try { if (Object.keys(j).length) G.localStorage.setItem(KL, JSON.stringify(j)); else G.localStorage.removeItem(KL); return true; } catch (e) { return false; } }
  function odczyt(c) {
    var o = wszystko()[c.id]; if (!o || typeof o !== 'object' || !o.v || typeof o.v !== 'object') return null;
    return { v: c.stare ? c.stare(o.v) : o.v, d: /^\d{4}-\d\d-\d\d$/.test(o.d) ? o.d : '', f: /^\d{1,3}$/.test(o.f) ? String(o.f) : '', e: typeof o.e === 'string' ? o.e.slice(0, 60) : '', l: c.lista ? lista(o.l) : null };
  }
  function zapisz(id, o) {
    var j = wszystko(); delete j[id]; var k = Object.keys(j); while (k.length >= MAX) delete j[k.shift()];
    j[id] = Object.assign({ d: new Date().toLocaleDateString('sv-SE', { timeZone: 'Europe/Warsaw' }) }, o); return zapiszW(j);
  }
  function usun(id) { var j = wszystko(); if (id) delete j[id]; else j = {}; zapiszW(j); }
  var API = { KL: KL, sprawdz: sprawdz, lista: lista, zestaw: zestaw, zAdresu: zAdresu, doAdresu: doAdresu, odczyt: odczyt, zapisz: zapisz, usun: usun };
  if (typeof module === 'object' && module.exports) module.exports = API; else G.ILE_LICZBY = API;
})(typeof window === 'undefined' ? globalThis : window);
