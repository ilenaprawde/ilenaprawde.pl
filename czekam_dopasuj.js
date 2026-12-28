// Ile Naprawdę – N435 „Na co czekasz?”: JEDEN kod dopasowania hasła do oferty dla trzech miejsc:
//   strona (czekam.js – wyszukiwarka na /okazje/), Worker (telegram/powiadom.mjs – sprawdzenie hasła przy zapisie), automat (silnik/powiadom.mjs – komu wysłać).
// Kopia w fabryce: telegram/czekam_dopasuj.js – pilnuje jej silnik/test_powiadom.mjs (pliki muszą być identyczne). Nic nie wysyła i nic nie zapisuje.
// Dwa tryby: szukaj() – hojny (literówki, odmiana), dla człowieka, który patrzy na wynik; pasuje() – ostrożny, dla wysyłki: lepiej nie wysłać niż wysłać nie to.
// Karta w indeksie (indeks = {k: karty, m: miasta, n: znane nazwy, us: usługi ogólnopolskie}): {i: id, t: tytuł, o: organizator, m: miasto ('' = cała Polska), k: kategoria, p: cena, d: do kiedy (RRRR-MM-DD albo ''), u: adres, w: województwo ('' = cała Polska), z: 1 = tylko do szukania, r: 'n' = zwykła niska cena, x: co jeszcze jest na miejscu (['sauna'] przy basenie z sauną) – tylko do szukania, nigdy do wysyłki}
(function (root, f) { if (typeof module === 'object' && module.exports) module.exports = f(); else root.ILE_DOPASUJ = f(); })(typeof self !== 'undefined' ? self : this, function () {
  'use strict';
  var MAX = 40, NARAZ = 5;   // długość jednej nazwy, ile nazw w jednym zapisie (N438)
  function norm(s) { return String(s || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/ł/g, 'l').replace(/[’'`]/g, '').replace(/[^a-z0-9+]+/g, ' ').trim(); }
  function slowa(s) { return norm(s).split(' ').filter(Boolean); }
  var STOP = /^(i|a|w|we|z|ze|na|do|od|dla|po|o|u|za|przy|kolo|k|sie|to|the|lub|albo|czekam|chce|szukam|poprosze|jakas|jakis|jakies)$/;
  // rodzaje miejsc: słowo z hasła = każde słowo z tej samej grupy na karcie („park wodny” = „aquapark”, „basen”, „termy”)
  var GRUPY = [['basen', /^(basen|plywaln|aquapark|aquaparc|wodn[aey]|kapielisk|term(y|ach|ami|om)?$)/], ['sauna', /^saun/], ['spa', /^(spa$|jacuzz|balia|bani[aie]$)/], ['lodowisko', /^(lodowisk|lyzw)/],
    ['kino', /^(kin(o|a|ie|em|ach|u)$|film|seans)/], ['teatr', /^(teatr|spektakl|filharmon|oper[ayeo]$)/], ['koncert', /^koncer/], ['muzeum', /^(muze|wystaw|skansen)/], ['zoo', /^(zoo$|oceanari)/], ['ogrod', /^(palmiarn|ogrod)/],
    ['nauka', /^(nauki$|e(ks|x)peryment)/], ['planetarium', /^planetari/], ['linowy', /^(linow|wspinacz|sciank)/], ['trampoliny', /^trampol/], ['kregle', /^(kregl|kregiel|bowling|bilard)/], ['gokarty', /^gokart/], ['escape', /^escape/], ['zabaw', /^zabaw/],
    ['pizza', /^pizz/], ['narty', /^(nart|narc|stok(u|i|ow)?$|wyciag|snowboard)/], ['dinozaury', /^dinoz/], ['silownia', /^(silown|fitness)/], ['paintball', /^(paintball|laser)/]];
  // 28.12.2026: tylko kategorie, w których jest jeden rodzaj miejsc. „spa” to też tężnie i groty solne, „zoo” – skanseny i parki, więc tam liczy się samo słowo z tytułu
  var KAT = { basen: 'basen', lodowisko: 'lodowisko', kino: 'kino', teatr: 'teatr', koncert: 'koncert', muzeum: 'muzeum' };
  // słowa, które same nic nie mówią – nie mogą być całym hasłem i nie decydują o dopasowaniu
  var OGOLNE = /^(park(u|i|ow)?|rozrywk\w*|atrakcj\w*|bilet\w*|wejsci\w*|wejsciow\w*|wstep\w*|promocj\w*|okazj\w*|znizk\w*|rabat\w*|kod(y|u|ow)?|tani\w*|taniej|darmo\w*|bezplatn\w*|gratis|karnet\w*|abonament\w*|subskrypcj\w*|premium|miesiac\w*|rok|dzieck\w*|dzieci\w*|rodzin\w*|weekend\w*|feri\w*|swiet\w*|swiat|wakacj\w*|sklep\w*|zakup\w*|internet\w*|telefon\w*|prad\w*|gaz|gazu|paliw\w*|benzyn\w*|jedzeni\w*|obiad\w*|restauracj\w*|kaw[ayeo]|ksiaz\w*|audiobook\w*|muzyk\w*|serial\w*|streaming\w*|telewizj\w*|sport\w*|miasto|miasta|wycieczk\w*|hotel\w*|nocleg\w*|pociag\w*|autobus\w*|lot|loty|samolot\w*|zabawk\w*|ubrani\w*|buty|kosmetyk\w*|lek|leki|apteka|sal[aei]|centrum|cen[aey]|oferta|oferty|cos|wszystko|wydarzeni\w*|imprez\w*)$/;
  var ZAKAZ = /(^| )(alkohol\w*|piw[oaek]\w{0,2}|wodk[aieou]\w*|wodek|win[oa]|winem|whisk\w+|likier\w*|browar\w*|papieros\w*|tyton\w*|iqos|glo|vape\w*|e papieros\w*|cygar\w*|lotto|totolot\w*|kasyn\w*|bukmacher\w*|zaklady|sts|betclic|superbet|fortuna|hazard\w*|poker\w*|bank|banku|banki|bankow\w*|mbank\w*|pko|pekao|santander|erste|ing|millennium|alior|revolut|kredyt\w*|pozyczk\w*|chwilowk\w*|konto|lokat[ay]|krypto\w*|bitcoin\w*|narkotyk\w*|marihuan\w*|porn\w*|sex\w*|seks\w*|erotyk\w*|erotycz\w*|escort)( |$)/;
  var IMIONA = /^(adam|agnieszk|aleksand|andrzej|ann[ay]|bartosz|beat|dariusz|dorot|ew[ay]|grzegorz|halin|iren|jan|janusz|jerzy|joann|jozef|juli|kamil|karolin|katarzyn|krystyn|krzysztof|lukasz|maciej|magdalen|malgorzat|marcin|marek|mari[an]|mariusz|marta|mateusz|michal|monik|natali|pawel|patryk|piotr|rafal|robert|ryszard|stanislaw|sylwi|szymon|tadeusz|tomasz|urszul|wojciech|zofi)/;
  var WULG = /(kurw|chuj|pierdol|jeban|jebac|pizd|skurw|dziwk|kutas|spierdal|wypierdal|zajeb|pojeb)/;

  // N438: „Netflix, Julinek” = dwie nazwy (przecinek, średnik, nowa linia; nigdy „i” ani „oraz” – to bywa część nazwy; „1,5” zostaje razem) → lista bez powtórek
  function rozdziel(t) {
    var jest = {}; return String(t || '').replace(/(\d),(?=\d)/g, '$1\u0001').split(/[,;\n\r]+/).map(function (x) { return x.replace(/\u0001/g, ',').replace(/\s+/g, ' ').trim(); }).filter(function (x) { var n = norm(x) || x; if (!x || jest['_' + n]) return false; jest['_' + n] = 1; return true; });
  }
  // to samo słowo mimo odmiany: wspólny początek, różnica długości ≤ 2; krótkie słowa (≤ 3) dokładnie, 4 litery: cały początek
  function toSamo(a, b) {
    if (a === b) return true;
    var k = Math.min(a.length, b.length), r = Math.abs(a.length - b.length), n = 0;
    if (k <= 3 || r > 2 || /\d/.test(a + b)) return false;
    while (n < k && a[n] === b[n]) n++;
    return n >= (k === 4 ? 4 : Math.max(4, k - 2));
  }
  function odl(a, b, max) {   // Levenshtein z zamianą sąsiednich liter
    if (Math.abs(a.length - b.length) > max) return max + 1;
    var p0 = null, p = [], i, j, c;
    for (j = 0; j <= b.length; j++) p[j] = j;
    for (i = 1; i <= a.length; i++) { c = [i]; for (j = 1; j <= b.length; j++) { c[j] = Math.min(p[j] + 1, c[j - 1] + 1, p[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1)); if (p0 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) c[j] = Math.min(c[j], p0[j - 2] + 1); } p0 = p; p = c; }
    return p[b.length];
  }
  function literowka(a, b) { return a.length >= 5 && b.length >= 5 && a[0] === b[0] && odl(a, b, 2) <= (Math.min(a.length, b.length) >= 8 ? 2 : 1); }
  function grupa(w) { for (var i = 0; i < GRUPY.length; i++) if (GRUPY[i][1].test(w)) return GRUPY[i][0]; return ''; }
  function miastoSl(m) { return slowa(String(m || '').split(/ k\. | koło | \(/)[0]); }

  // K = {m: miasta, us: usługi ogólnopolskie} – z indeksu; lista miast przygotowana raz (tysiące porównań w automacie)
  function miasta0(K) { if (!K) return []; if (!K._ms) K._ms = (K.m || []).map(miastoSl).filter(function (x) { return x.length; }).sort(function (a, b) { return b.length - a.length; }); return K._ms; }
  // hasło → {n: nazwy własne, g: rodzaje miejsc, m: miasto (słowa), wszystkie}
  function analiza(h, K) {
    var pam = K && (K._a = K._a || {}); if (pam && pam[h]) return pam[h];
    var W = slowa(h).filter(function (w) { return !STOP.test(w); }), uz = {}, m = [];
    miasta0(K).some(function (x) {
      for (var i = 0; i + x.length <= W.length; i++) if (x.every(function (s, j) { return toSamo(W[i + j], s); })) { m = x; x.forEach(function (s, j) { uz[i + j] = 1; }); return true; }
      return false; });
    var n = [], g = [];
    W.forEach(function (w, i) { if (uz[i]) return; var gr = grupa(w); if (gr) { if (g.indexOf(gr) < 0) g.push(gr); } else if (!OGOLNE.test(w)) n.push(w); });
    var out = { n: n, g: g, m: m, w: W }; if (pam) pam[h] = out; return out;
  }
  // czy hasło nadaje się do zapisu → '' albo powód: pusty | dlugi | link | dane | zakazane | ogolne
  function sprawdz(h, K) {
    var t = String(h || '').trim(), n = norm(t);
    if (n.replace(/ /g, '').length < 2) return 'pusty';
    if (/@/.test(t) || (t.match(/\d/g) || []).length >= 7) return 'dane';
    if (t.length > MAX) return 'dlugi';
    if (/https?:|www\.|\/\//i.test(t) || !/^[\p{L}\p{N} .,&+!'’:()-]+$/u.test(t) || (/\.[a-z]{2,4}\b/i.test(t) && !/^[\p{L}\p{N}-]+(\.[\p{L}\p{N}-]+)?\.(pl|com|eu)$/iu.test(t))) return 'link';
    var W = slowa(t);
    if (W.length >= 2 && W.length <= 3 && IMIONA.test(W[0]) && W.some(function (w, i) { return i && /(sk|ck|dzk)(i|a|iego|iej)$|(wicz|czyk|czak)a?$|^(nowak|kowal|wojcik|mazur|krawczyk|zajac|krol|wrobel|dudek|pawlak|walczak)a?$/.test(w); })) return 'dane';
    if (ZAKAZ.test(n) || WULG.test(n)) return 'zakazane';
    var a = analiza(t, K);
    return a.n.length || (a.g.length && a.m.length) ? '' : 'ogolne';
  }
  function przygotuj(k) {
    if (k._w) return k;
    var W = slowa([k.t, k.o].filter(Boolean).join(' ')), g = [];
    W.forEach(function (w) { var x = grupa(w); if (x && g.indexOf(x) < 0) g.push(x); });
    var kg = KAT[k.k] || '', gt = slowa(k.t).map(grupa).filter(Boolean); k._gt = g; k._g = kg && gt.indexOf(kg) < 0 ? gt.concat(kg) : gt;   // rodzaj miejsca z tytułu i kategorii, nigdy z nazwy organizatora (kręgle prowadzone przez park wodny to nie basen)
    k._w = W; k._m = miastoSl(k.m);
    return k;
  }
  function toMiasto(a, k) { return !a.m.length || (k._m.length === a.m.length && k._m.every(function (s, i) { return toSamo(a.m[i], s); })); }
  // OSTROŻNE dopasowanie do wysyłki: wszystkie nazwy z hasła są w tytule, organizatorze albo mieście; miasto dokładnie to; rodzaj miejsca się nie kłóci
  // k.z = tylko do szukania, k.r === 'n' = zwykła niska cena (nie promocja) → nigdy; hasło = usługa ogólnopolska („Play”) → tylko oferty ogólnopolskie (nie „Inca Play” w Łodzi)
  function pasuje(h, k, K) {
    var C = rozdziel(h); if (C.length > 1) return C.some(function (x) { return pasuje(x, k, K); });   // zapis sprzed N438 „Netflix, Julinek” w jednym polu
    if (k.z || k.r === 'n' || sprawdz(h, K)) return false;
    var a = analiza(h, K); przygotuj(k);
    if (k.m && k.w && K && (K.us || []).some(function (x) { return norm(x) === norm(h); })) return false;
    if (!toMiasto(a, k)) return false;
    var wT = a.n.every(function (w) { return k._w.some(function (x) { return toSamo(w, x); }) || k._m.some(function (x) { return toSamo(w, x); }); });
    if (!wT) return false;
    if (a.n.length && !a.n.some(function (w) { return k._w.some(function (x) { return toSamo(w, x); }); })) return false;   // samo miasto (spoza listy) to za mało
    if (!a.g.length) return true;
    var wsp = function (G) { return a.g.some(function (g) { return G.indexOf(g) >= 0; }); };
    return a.n.length ? !k._gt.length || wsp(k._gt) : wsp(k._g);
  }
  // HOJNE szukanie dla człowieka → lista kart, najlepsze pierwsze
  function szukaj(h, karty, K, dzis) {
    var a = analiza(h, K); if (!a.w.length || !(a.n.length || a.g.length || a.m.length)) return [];
    var out = [];
    karty.forEach(function (k, nr) {
      if (dzis && k.d && k.d < dzis) return;
      przygotuj(k); if (k._m.length && !toMiasto(a, k) || !k._m.length && !a.n.length) return;   // oferta ogólnopolska pokazuje się też przy „Cinema City Warszawa”
      var p = 0, ok = a.n.every(function (w) {
        if (k._w.some(function (x) { return toSamo(w, x); })) { p += 10; return true; }
        if (k._m.some(function (x) { return toSamo(w, x); })) { p += 6; return true; }
        if (w.length >= 4 && k._w.concat(k._m).some(function (x) { return x.indexOf(w) === 0; })) { p += 5; return true; }
        if (k._w.concat(k._m).some(function (x) { return literowka(w, x); })) { p += 3; return true; }
        return false; });
      if (!ok) return;
      if (a.g.length) { var g = a.g.some(function (x) { return k._g.indexOf(x) >= 0; }), gx = !g && a.g.some(function (x) { return (k.x || []).indexOf(x) >= 0; }); if (!g && !gx && !a.n.length) return; if (g) p += 4; if (gx) p += 2; }
      out.push({ k: k, p: p, nr: nr });
    });
    var naj = out.reduce(function (m, x) { return Math.max(m, x.p); }, 0);   // jest trafienie dokładne – literówki nie dokładamy
    return out.filter(function (x) { return x.p >= naj - 4 || x.p >= 10 * a.n.length && a.n.length; }).sort(function (x, y) { return y.p - x.p || x.nr - y.nr; }).map(function (x) { return x.k; });
  }
  // znane nazwy: podpowiedzi przy pisaniu i poprawka literówki („netlfix” → „Netflix”), żeby nikt nie czekał na nazwę, która nigdy się nie pojawi
  function podpowiedzi(h, nazwy, ile) {
    var n = norm(h); if (n.length < 2) return [];
    var A = nazwy.filter(function (x) { return norm(x).indexOf(n) === 0; }), B = nazwy.filter(function (x) { return A.indexOf(x) < 0 && (' ' + norm(x)).indexOf(' ' + n) >= 0; });
    return A.concat(B).filter(function (x) { return norm(x) !== n; }).slice(0, ile || 4);
  }
  function popraw(h, nazwy, K) {
    var a = analiza(h, K), zn = [], t = String(h).trim(), zm = false;
    nazwy.concat(K && K.m || []).forEach(function (x) { String(x).split(/[\s(),]+/).forEach(function (s) { var n = norm(s); if (n.length >= 5 && n.indexOf(' ') < 0) zn.push([n, s]); }); });
    a.n.forEach(function (w) {
      if (zn.some(function (z) { return toSamo(w, z[0]); })) return;
      var L = zn.filter(function (z) { return literowka(w, z[0]); }); if (!L.length) return;
      t = t.split(/(\s+)/).map(function (s) { return norm(s) === w ? L[0][1] : s; }).join(''); zm = true;
    });
    return zm ? t : '';
  }
  // zapis hasła jak w znanej nazwie („netflix” → „Netflix”), inaczej pierwsza litera wielka
  function ladnie(h, nazwy) {
    var t = String(h || '').replace(/\s+/g, ' ').trim(), n = norm(t);
    var z = (nazwy || []).filter(function (x) { return norm(x) === n; })[0];
    return z && z.length <= MAX ? z : t === t.toLowerCase() ? t.charAt(0).toUpperCase() + t.slice(1) : t;
  }
  return { MAX: MAX, NARAZ: NARAZ, rozdziel: rozdziel, norm: norm, slowa: slowa, toSamo: toSamo, analiza: analiza, sprawdz: sprawdz, pasuje: pasuje, szukaj: szukaj, podpowiedzi: podpowiedzi, popraw: popraw, ladnie: ladnie, grupa: grupa };
});
