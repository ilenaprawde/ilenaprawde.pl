// Ile Naprawdę – N413 (decyzja właściciela 25.12.2026, „wszędzie chcę mieć taki porządek”): nowe układy /promocje-pizza/ i /abonamenty/.
// Każda strona ma WŁASNY przełącznik: dane/uklad_pizza.json, dane/uklad_abonamenty.json (false = żywa strona jak dotąd + próba /proba/<adres>, true = nowy układ na żywo, próba przekierowuje).
// Dane, teksty i kwoty te same co w dawnym układzie (dane/promocje_pizza.json + promocje_pizza_opisy.json, dane/abonamenty.json) – tu jest tylko układ.
// Bez JavaScriptu cała treść jest w HTML; wybór jest tylko w adresie po „#” (nic w pamięci przeglądarki). „W okolicy” (trzecia strona N413) jest w strony_okolica.js. Wygląd: zwarte.css. Test: node test_zwarte.js.
'use strict';
const KAF = require('./strony_kafelki.js');
const WL = { pizza: () => KAF.WL('uklad_pizza'), abonamenty: () => KAF.WL('uklad_abonamenty') };
const wSkrypt = o => JSON.stringify(o).replace(/</g, '\\u003c');

// ---------- /promocje-pizza/ ----------
// Stałe linki: #pz-<sieć> (pz-dominos, pz-tpizza), #pz-inne, #faq, #wszystkie; bez „#” – 3 najlepsze.
// „Najlepsze” = jawna reguła z samej ceny w regulaminie: największa zniżka (−50%, 2 za 1 = połowa ceny), potem najniższa cena. Sieć z nieświeżym odczytem nie wchodzi do trzech.
const ILE_PIZZA = 3;
function rangaPizza(cena) {
  const c = String(cena || ''), p = /[−-](\d+)\s?%/.exec(c), l = (c.match(/\d+(?:,\d+)?/g) || []).map(x => +x.replace(',', '.'));
  return p ? 100 - p[1] : /\b2 ?za ?1\b/i.test(c) ? 50.5 : l.length ? 1000 + Math.min(...l) : 9999;
}
const odmP = n => n === 1 ? 'promocja' : n % 10 >= 2 && n % 10 <= 4 && (n % 100 < 10 || n % 100 >= 20) ? 'promocje' : 'promocji';
function pizza({ sieci, opisy, inne, faq, esc, ikona, termin, dzisiaj, dm, spr, dzis, godz, baza = '' }) {
  const krotka = n => n.replace(/ \(dawna.*\)$/, ''), stara = s => s.ok === false;
  const karty = [].concat(...sieci.map(s => s.promocje.map(p => ({ s, p, r: rangaPizza(p.cena), dz: dzisiaj(p) }))));
  const top = karty.filter(k => k.dz && !stara(k.s)).sort((a, b) => a.r - b.r).slice(0, ILE_PIZZA), n = karty.filter(k => k.dz).length;
  const karta = ({ s, p, r, dz }) => {
    const op = (opisy[s.id] || {})[p.nazwa] || {}, kod = op.kod || p.kod_wartosc, zaw = op.zaw || p.warunki || '', uw = op.zaw ? op.uwaga : '';
    const g = `<span class="zw-c">${p.cena ? `<b class="pzp">${esc(p.cena)}</b>` : ''}<span class="pzsi">${esc(krotka(s.nazwa))}${stara(s) && s.sprawdzono ? ` · dane z ${esc(dm(s.sprawdzono))}` : ''}</span></span>
<h3>${esc(p.nazwa)}</h3>${zaw ? `<span class="pzz">${esc(zaw)}</span>` : ''}
<span class="pzt">${esc(termin(p))}${(p.tagi || []).map(t => ` <span class="pzg">${esc(t)}</span>`).join('')}${kod ? ` <span class="pzg">kod: ${esc(kod)}</span>` : ''}</span>`;
    return `<article class="pzn-k${top.some(t => t.p === p) ? ' naj3' : ''}"${dz ? '' : ' hidden'} data-s="${s.id}" data-r="${r}"${stara(s) ? ' data-n="1"' : ''} data-od="${p.od}" data-do="${p.do}"${p.dni ? ` data-dni="${p.dni.join(',')}"` : ''}>${uw ? `<details><summary>${g}</summary><p class="pzw">${esc(uw)}</p></details>` : `<div class="pzb">${g}</div>`}</article>`;
  };
  const ileS = s => s.promocje.filter(dzisiaj).length;
  const sek = s => `<section class="pz pz-si" id="pz-${s.id}" data-s="${s.id}"><h2>${esc(s.nazwa)}</h2>
${stara(s) ? `<p class="pzs">Nieaktualne od ${esc(dm(s.nieaktualne_od || s.sprawdzono || dzis))} – nie udało się odczytać regulaminu. Pokazujemy ostatnie dane${s.sprawdzono ? ` z ${esc(dm(s.sprawdzono))}` : ''} (bez promocji po terminie).</p>` : ''}<p class="pz0"${ileS(s) ? ' hidden' : ''}>Dziś brak promocji ogólnopolskich w regulaminie tej sieci.</p>
<p class="pzr"><a href="${esc(s.regulamin)}" target="_blank" rel="noopener">Regulamin promocji ${esc(s.nazwa)} (źródło) →</a></p></section>`;
  const posort = top.concat(karty.filter(k => !top.includes(k)));
  return `<h1>Promocje na pizzę <mark>dziś</mark></h1>
<p class="lead">Z regulaminów sieci, w całej Polsce. <span id="pzstan" data-spr="${esc(spr || '')}">${spr ? `Sprawdzone ${spr.slice(0, 10) === dzis ? 'dziś' : dm(spr)} o ${esc(godz(spr))}` : 'Brak odczytu'}</span>.</p>
<nav class="dmn-kafle pz-kaf" aria-label="Wybierz sieć">
${sieci.map(s => KAF.kafel('#pz-' + s.id, ikona('pizza'), esc(krotka(s.nazwa)), `<span class="pzn" data-s="${s.id}">${ileS(s)} ${odmP(ileS(s))} dziś</span>${stara(s) && s.sprawdzono ? ` · dane z ${esc(dm(s.sprawdzono))}` : ''}`)).join('\n')}
${KAF.kafel('#pz-inne', ikona('device-mobile'), 'Inne sieci', esc(inne.map(x => x[0]).join(', ')))}
</nav>
<div id="pz-cz" data-w="">
<div class="pz-gl"><h2 id="pz-h">3 najlepsze dziś</h2><p id="pz-p">Najpierw największa zniżka, potem najniższa cena.</p></div>
${sieci.map(sek).join('\n')}
<section class="pz" id="pz-inne"><h2>Sprawdź w ich aplikacji</h2>
<p>Tu nie podajemy cen: zależą od lokalu.</p>
<ul class="pzi">${inne.map(([x, u]) => `<li><a href="${u}" target="_blank" rel="noopener">${esc(x)} – promocje →</a></li>`).join('')}</ul></section>
<div class="pzl zw-p" id="pz-l">
${posort.map(karta).join('\n')}
</div>
<a class="wszystkie" id="pz-w" href="#wszystkie">Pokaż wszystkie (${n})</a>
</div>
<p class="fine2">Ceny mogą się różnić w niektórych lokalach. Wyliczenie poglądowe. To nie jest porada.</p>
<p class="pzk"><a class="lkb" href="${baza}/kalkulatory/pizza/">Policz, ile przepłacasz →</a></p>
<details class="dmn-wiecej" id="faq"><summary>Skąd te promocje i co znaczą skróty?</summary>
${faq.map(([q, a]) => `<h3>${esc(q)}</h3><p>${esc(a)}</p>`).join('\n')}
<p>Promocje lokalne (tylko wybrane miasta) pomijamy. Regulamin każdej sieci jest po kliknięciu jej kafelka.</p></details>
<script>(${skryptPizza.toString().replace(/\n\s+/g, '\n')})(${ILE_PIZZA},${odmP})</script>`;
}
// dzień i termin liczy przeglądarka (strona może być zbudowana wczoraj), potem 3 najlepsze / jedna sieć / wszystkie – z „#” w adresie
function skryptPizza(ILE, odm) {
  var t = new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/Warsaw' }).format(new Date()), w = new Date(t + 'T12:00:00Z').getUTCDay() || 7, g = function (i) { return document.getElementById(i); }, all = function (q) { return [].slice.call(document.querySelectorAll(q)); };
  var cz = g('pz-cz'), L = g('pz-l'), K = all('.pzn-k'), Z = K.filter(function (c) { var d = c.dataset; return d.od <= t && d.do >= t && (!d.dni || d.dni.split(',').indexOf(String(w)) >= 0); });
  var T = Z.filter(function (c) { return !c.dataset.n; }).sort(function (a, b) { return a.dataset.r - b.dataset.r; }).slice(0, ILE);
  T.slice().reverse().forEach(function (c) { L.insertBefore(c, L.firstChild); });
  all('.pzn').forEach(function (e) { var n = Z.filter(function (c) { return c.dataset.s === e.dataset.s; }).length, z = document.querySelector('#pz-' + e.dataset.s + ' .pz0'); e.textContent = n + ' ' + odm(n) + ' dziś'; if (z) z.hidden = n > 0; });
  g('pz-w').textContent = 'Pokaż wszystkie (' + Z.length + ')';
  var e = g('pzstan'), s = e.dataset.spr; if (s && s.slice(0, 10) !== t) e.textContent = 'Sprawdzone ' + (+s.slice(8, 10)) + '.' + s.slice(5, 7) + ' o ' + s.slice(11, 16).replace(/^0/, '');
  function pokaz(ev) {
    var h = location.hash.slice(1), x = h === 'wszystkie' ? h : /^pz-/.test(h) && all('.pz').some(function (y) { return y.id === h; }) ? h.slice(3) : '';
    cz.setAttribute('data-w', x); K.forEach(function (c) { c.hidden = Z.indexOf(c) < 0 || (x === '' ? T.indexOf(c) < 0 : x !== 'wszystkie' && c.dataset.s !== x); });
    all('.pz').forEach(function (y) { y.hidden = y.id !== 'pz-' + x; });
    all('.pz-kaf a').forEach(function (a) { if (a.getAttribute('href') === '#' + h) a.setAttribute('aria-current', 'true'); else a.removeAttribute('aria-current'); });
    document.querySelector('.pz-gl').hidden = x !== '' && x !== 'wszystkie'; g('pz-h').textContent = x ? 'Wszystkie promocje dziś' : T.length > 2 ? '3 najlepsze dziś' : 'Najlepsze dziś'; g('pz-p').hidden = !!x; g('pz-w').hidden = x === 'wszystkie' || (!x && Z.length <= T.length);
    if (h === 'faq') { g('faq').open = true; g('faq').scrollIntoView(); } else if (x) (x === 'wszystkie' ? document.querySelector('.pz-gl') : g(h)).scrollIntoView();
  }
  pokaz(); addEventListener('hashchange', pokaz);
}

// ---------- /abonamenty/ ----------
// Stałe linki: #siec=<sieć> (play, plus, t-mobile, orange), #wszystkie (cała lista rozwinięta), #ab-<id oferty>.
// Ta sama funkcja rysuje przy budowie i w przeglądarce (świeżość odczytu zależy od godziny wejścia); dane z HTML, a gdy plik na serwerze jest nowszy – z pliku.
function abonR() {
  var NB = '\u00a0', STARE_H = 36, MAPY = { 'Play': 'https://www.play.pl/pomoc/zasieg/mapa-zasiegu', 'Orange': 'https://www.orange.pl/view/mapazasiegu', 'Plus': 'https://www.plus.pl/mapa-zasiegu', 'T-Mobile': 'https://www.t-mobile.pl/d/mapa-zasiegu' };
  function esc(t) { return String(t).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;'); }
  function fz(v) { var x = (Number.isInteger(v) ? String(v) : v.toFixed(2).replace('.', ',')).split(','); return x[0].replace(/\B(?=(\d{3})+(?!\d))/g, NB) + (x[1] ? ',' + x[1] : '') + NB + 'zł'; }
  function dt(iso) { iso = String(iso || ''); return /^\d{4}-\d\d-\d\dT\d\d:\d\d/.test(iso) ? +iso.slice(8, 10) + '.' + iso.slice(5, 7) + '.' + iso.slice(0, 4) + ', ' + iso.slice(11, 16) : '?'; }
  function sl(s) { return s.toLowerCase().replace(/[^a-z]+/g, '-'); }
  function stan(o, t) {   // powody „do sprawdzenia” – te same co w abonamenty.js
    var p = [], d = Date.parse(o.odczyt); if (o.status !== 'ok') p = (o.powody && o.powody.length ? o.powody : ['status: do sprawdzenia']).slice();
    if (!isNaN(d) && t - d > STARE_H * 3600e3) p.push('stary odczyt'); if (o.cena == null) p.push('brak ceny');
    var dni = o.potwierdzono ? Math.floor((t - Date.parse(o.potwierdzono + 'T12:00:00+01:00')) / 864e5) : null;
    return { ok: !p.length, stara: dni != null && dni > 7, dni: dni };
  }
  function uwagaO(o, t) {
    var s = stan(o, t), pd = o.potwierdzono ? o.potwierdzono.split('-').reverse().join('.') : null; if (s.ok && !s.stara) return '';
    return '<p class="abwarn' + (s.stara ? ' abold' : '') + '"><b>DO SPRAWDZENIA</b> – ' + (pd ? 'cena z dnia ' + pd : 'brak daty potwierdzenia') + ((o.powody || []).some(function (x) { return /wygasło/.test(x); }) ? ' (ręczne potwierdzenie wygasło).' : ' (dziś nie udało się odczytać strony operatora).') + (s.stara ? ' Cena może być nieaktualna.' : '') + '</p>';
  }
  function kl(o, bez) { var v = bez ? o.koszt24_bez : o.koszt24; return v == null ? null : v; }
  function mies(o, bez) { var c = bez ? o.bez : o.cena; return c == null ? 'brak danych' + (bez && o.cena != null ? ' (strona nie podaje)' : '') : fz(c) + (bez && o.bez_wyliczone ? ' *' : ''); }
  function link(u, t) { return '<a href="' + esc(u) + '" target="_blank" rel="noopener">' + t + '</a>'; }
  function lista(D, siec, bez) { return D.oferty.filter(function (o) { return !siec || sl(o.siec) === siec; }).map(function (o, i) { return [kl(o, bez), i, o]; }).sort(function (a, b) { return a[0] == null ? (b[0] == null ? a[1] - b[1] : 1) : b[0] == null ? -1 : a[0] - b[0] || a[1] - b[1]; }).map(function (x) { return x[2]; }); }
  function wiersz(o, i, bez, t) {
    var k = kl(o, bez), pd = o.potwierdzono ? o.potwierdzono.split('-').reverse().join('.') : null, w = uwagaO(o, t);
    var R = [['Cena za miesiąc' + (bez ? ' (bez rabatów)' : ' (po rabatach)'), mies(o, bez)], ['Aktywacja', o.aktywacja == null ? 'brak danych' : fz(o.aktywacja)], ['Internet', o.gb || 'brak danych'], ['Umowa', o.umowa || 'brak danych']];
    return '<li class="abn-w" id="ab-' + esc(o.id) + '"><details><summary><span class="abn-n">' + (k == null ? '–' : (i + 1) + '.') + '</span><span class="abn-m"><b>' + esc(o.marka) + '</b><small>' + esc(mies(o, bez)) + (/^brak/.test(mies(o, bez)) ? '' : ' za miesiąc') + ' · sieć ' + esc(o.siec) + (w ? ' · do sprawdzenia' : '') + '</small></span><b class="abn-k">' + (k == null ? 'brak danych' : fz(k)) + '</b></summary>\n' + w + '<p class="abn-pl">' + esc(o.plan) + '</p>'
      + '<dl class="abd">' + R.map(function (r) { return '<dt>' + r[0] + '</dt><dd>' + esc(r[1]) + '</dd>'; }).join('') + '</dl>'
      + (o.koszt24_bez_limitu != null && !bez ? '<p class="abx">Z internetem bez limitu od 4. mies. (+' + fz(o.dodatek_bez_limitu) + '/mies.): ' + fz(o.koszt24_bez_limitu) + ' za 24 mies.</p>' : '')
      + (o.promo_pierwszy_miesiac != null ? '<p class="abx">Promocja: 1. miesiąc ' + fz(o.promo_pierwszy_miesiac) + ' – nie wliczona w koszt.</p>' : '')
      + (o.uwagi || []).map(function (u) { return '<p class="abu">' + esc(u) + '</p>'; }).join('')
      + (MAPY[o.siec] ? '<p class="abu">' + link(MAPY[o.siec], 'Sprawdź zasięg u siebie ↗') + ' (mapa sieci ' + esc(o.siec) + ')</p>' : '')
      + '<p class="abu">' + link(o.url, 'Oferta na stronie operatora ↗') + '</p><p class="abu"><small>' + (pd ? (o.potwierdzono_zrodlo === 'reczne' ? 'cena potwierdzona ręcznie ' : 'cena potwierdzona ') + pd : '') + ' · odczyt: ' + dt(o.odczyt) + '</small></p></details></li>';
  }
  function widok(D, siec, bez, t) {
    var L = lista(D, siec, bez), Z = L.filter(function (o) { return kl(o, bez) != null; }), pewna = function (o) { return stan(o, t).ok; }, o = Z.filter(pewna)[0] || Z[0], n = L.length, dz = new Intl.DateTimeFormat('sv-SE', { timeZone: 'Europe/Warsaw' }).format(new Date(t));
    var S = siec && L[0] ? L[0].siec : '', ds = D.oferty.filter(function (x) { return !stan(x, t).ok; }).length;
    return { n: n,
      stan: (String(D.aktualizacja).slice(0, 10) === dz ? 'Ceny sprawdzone dziś o ' + D.aktualizacja.slice(11, 16).replace(/^0/, '') : 'Ceny z ' + dt(D.aktualizacja)) + '.' + (ds ? ' ' + ds + (ds === 1 ? ' oferta wymaga' : ds < 5 ? ' oferty wymagają' : ' ofert wymaga') + ' sprawdzenia.' : ''),
      naj: !o ? '<h2>Najtaniej dziś</h2><p>Dla tej sieci nie mamy teraz ceny.</p>' : '<h2>Najtaniej dziś' + (S ? ' w sieci ' + esc(S) : '') + '</h2><p class="abn-g"><b>' + fz(kl(o, bez)) + '</b> <span>za 2 lata</span></p><p class="abn-o"><b>' + esc(o.marka) + '</b>: ' + esc(mies(o, bez)) + ' za miesiąc' + (o.aktywacja ? ' + ' + fz(o.aktywacja) + ' aktywacja' : ', aktywacja 0' + NB + 'zł') + '. Internet: ' + esc(o.gb || 'brak danych') + '.</p>' + uwagaO(o, t) + '<p class="abn-l">' + link(o.url, 'Zobacz ofertę ' + esc(o.marka) + ' ↗') + '</p><p class="small">Najtańsza z ' + n + (n === 1 ? ' sprawdzanej przez nas oferty' : ' sprawdzanych przez nas ofert') + '.</p>',
      lista: L.map(function (x, i) { return wiersz(x, i, bez, t); }).join('\n'), gw: bez };
  }
  function sieci(D) { return D.oferty.map(function (o) { return o.siec; }).filter(function (s, i, A) { return A.indexOf(s) === i; }); }
  return { widok: widok, sieci: sieci, sl: sl };
}
const AB = abonR();
function abonamenty({ D, teraz, fine = [], baza = '' }) {
  const V = AB.widok(D, '', false, teraz);
  return `<h1>Najtańszy abonament na telefon</h1>
<p class="lead">Koszt 2 lat: abonament i aktywacja. <span id="stan">${V.stan}</span></p>
<div class="abn-naj" id="wniosek" aria-live="polite">${V.naj}</div>
<div class="abn-wyb"><p id="ab-et">Wybierz swoją sieć</p><div class="chips" id="siec" role="group" aria-labelledby="ab-et">${['Wszystkie', ...AB.sieci(D)].map((s, i) => `<button type="button" class="chip" data-s="${i ? AB.sl(s) : ''}" aria-pressed="${!i}">${s}</button>`).join('')}</div>
<label class="tog"><input type="checkbox" id="bez" autocomplete="off"> pokaż ceny bez rabatów</label></div>
<details class="dmn-wiecej" id="wszystkie"><summary>Pokaż wszystkie oferty (<span id="ab-n">${V.n}</span>)</summary>
<p class="small">Kwota po prawej = koszt za 24 miesiące. Dotknij oferty, żeby zobaczyć szczegóły.</p>
<ol class="abn-l1" id="lista">
${V.lista}
</ol>
<p class="abu" id="ab-gw" hidden>* cena bez rabatów wyliczona: cena po rabatach plus rabaty z opisu na stronie operatora (strona nie podaje jej wprost).</p></details>
<details class="dmn-wiecej" id="metoda"><summary>Jak liczymy</summary>
${fine.map(t => `<p>${t}</p>`).join('\n')}</details>
<a class="cmpl" href="${baza}/kalkulatory/abonament/">Policz własny abonament →</a>
<script>(${skryptAbon.toString().replace(/\n\s+/g, '\n')})((${abonR.toString().replace(/\n\s+/g, '\n')})(),${wSkrypt(D)})</script>`;
}
function skryptAbon(A, D) {
  var g = function (i) { return document.getElementById(i); }, C = [].slice.call(document.querySelectorAll('#siec .chip')), W = g('wszystkie'), siec = '', bez = g('bez'), ost = '';
  function rysuj() {
    var V = A.widok(D, siec, bez.checked, Date.now()), x = V.stan + V.naj + V.lista;
    C.forEach(function (b) { b.setAttribute('aria-pressed', String(b.dataset.s === siec)); }); if (x === ost) return; ost = x;
    g('stan').textContent = V.stan; g('wniosek').innerHTML = V.naj; g('lista').innerHTML = V.lista; g('ab-n').textContent = V.n; g('ab-gw').hidden = !V.gw;
  }
  function pokaz() {
    var h = location.hash.slice(1), m = /^siec=([a-z-]+)$/.exec(h), e; siec = m && C.some(function (b) { return b.dataset.s === m[1]; }) ? m[1] : ''; rysuj();
    e = h && !m && g(h); if (!e) return; if (e.closest('#wszystkie')) W.open = true; if (e.tagName === 'DETAILS') e.open = true; else if (e.querySelector('details')) e.querySelector('details').open = true; e.scrollIntoView();
  }
  C.forEach(function (b) { b.addEventListener('click', function () { if (b.dataset.s === siec) return; history.pushState(null, '', b.dataset.s ? '#siec=' + b.dataset.s : location.pathname + location.search); siec = b.dataset.s; rysuj(); }); });
  bez.addEventListener('change', rysuj); pokaz(); addEventListener('hashchange', pokaz); addEventListener('popstate', pokaz);
  if (window.fetch) fetch('/dane/abonamenty.json', { cache: 'no-cache' }).then(function (r) { if (!r.ok) throw 0; return r.json(); }).then(function (j) { if (j && j.oferty && j.aktualizacja > D.aktualizacja) { D = j; rysuj(); } }).catch(function () {});
}
module.exports = { WL, pizza, rangaPizza, ILE_PIZZA, abonamenty, AB };
