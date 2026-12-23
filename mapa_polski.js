// Ile Naprawdę – N398 (decyzja właściciela 23.12.2026): JEDNA wspólna mapa Polski z 16 klikalnymi województwami – /weekend/, /w-tygodniu/ (także strony województw i „Na ferie”), /okazje/.
// SVG wbudowane w HTML: bez bibliotek, kafelków, obcych serwerów, cookies i lokalizacji telefonu. Granice: mapa_polski_dane.js (Natural Earth, domena publiczna).
// Klik w województwo = zwykły link <a> (działa bez JS). Lista rozwijana „Województwo” zostaje – mapa bierze liczby z tego samego miejsca co lista.
// Wszystkie województwa wyglądają tak samo (stała zasada: każde jest tak samo ważne); brak ofert = sama nazwa, bez zera i bez wyszarzania.
// NA PRZYSZŁOŚĆ (nic nie włączone): rzut(lon, lat) → punkt na rysunku; punkty z ofertami można dołożyć jako osobną warstwę <g> po etykietach.
'use strict';
const G = require('./mapa_polski_dane.js');
// [nazwa, adres, x, y środka etykiety, wiersze etykiety, 1 = małe: rysowane na końcu, z powiększonym polem dotyku]
const WOJ = [
  ['dolnośląskie', 'dolnoslaskie', 76, 206, ['dolno-', 'śląskie']], ['kujawsko-pomorskie', 'kujawsko-pomorskie', 147, 94, ['kujawsko-', 'pomorskie']], ['lubelskie', 'lubelskie', 290, 201, ['lubelskie']],
  ['łódzkie', 'lodzkie', 180, 172, ['łódzkie']], ['małopolskie', 'malopolskie', 215, 284, ['mało-', 'polskie']], ['mazowieckie', 'mazowieckie', 237, 135, ['mazowieckie']],
  ['podkarpackie', 'podkarpackie', 273, 271, ['podkar-', 'packie']], ['podlaskie', 'podlaskie', 287, 90, ['podlaskie']], ['pomorskie', 'pomorskie', 129, 37, ['pomorskie']],
  ['warmińsko-mazurskie', 'warminsko-mazurskie', 222, 56, ['warmińsko-', 'mazurskie']], ['wielkopolskie', 'wielkopolskie', 109, 138, ['wielko-', 'polskie']],
  ['zachodniopomorskie', 'zachodniopomorskie', 50, 66, ['zachodnio-', 'pomorskie']],
  ['lubuskie', 'lubuskie', 37, 137, ['lubuskie'], 1], ['opolskie', 'opolskie', 122, 227, ['opolskie'], 1], ['śląskie', 'slaskie', 170, 253, ['śląskie'], 1], ['świętokrzyskie', 'swietokrzyskie', 226, 224, ['święto-', 'krzyskie'], 1]];
const R_DOTYK = 27;   // promień pola dotyku małych województw: ≥ 44 px także na telefonie 320 px (rysunek ok. 280 px)
function rzut(lon, lat) {   // stożkowy wiernokątny – te same parametry co w generatorze granic
  const z = G.rzut, R = Math.PI / 180, t = f => Math.tan(Math.PI / 4 + f * R / 2), r = z.f / t(lat) ** z.n, a = z.n * (lon - 19) * R;
  return [(r * Math.sin(a) - z.x0) * z.k + z.marg, (-(z.f / t(52) ** z.n - r * Math.cos(a)) - z.y0) * z.k + z.marg];
}
const VB = `viewBox="0 0 ${G.szer} ${G.wys}"`;
// o = {akt: adres wybranego ('' = Cała Polska), href(s) → link, ile(s) → liczba ofert (0 = brak), czyt(s) → tekst dla czytnika po nazwie, polska: link „Cała Polska”, esc}
function mapa(o) {
  const { esc } = o, akt = o.akt || '';
  const a = ([n, s, x, y, , maly]) => `<a href="${esc(o.href(s))}" data-w="${s}" data-n="${esc(n)}" aria-label="${esc(n)}, ${esc(o.czyt(s))}"${s === akt ? ' aria-current="true"' : ''}><use href="#mp-${s}"/>${maly ? `<circle cx="${x}" cy="${y}" r="${R_DOTYK}"/>` : ''}</a>`;
  const t = ([, s, x, y, W]) => { const c = o.ile(s), l = W.length + (c ? 1 : 0), y0 = y - (l - 1) * 6.5 + 4; return `<text x="${x}" y="${Math.round(y0 * 10) / 10}">${W.map((w, i) => `<tspan x="${x}"${i ? ' dy="12"' : ''}>${esc(w)}</tspan>`).join('')}${c ? `<tspan class="mp-n" x="${x}" dy="14.5">${c}</tspan>` : ''}</text>`; };
  return `<div class="mp"><svg class="mp-s" ${VB} role="group" aria-label="Mapa Polski: wybierz województwo"><defs><g id="mp-g">${WOJ.map(w => `<path id="mp-${w[1]}" d="${G.granice[w[1]]}"/>`).join('')}</g></defs>
${WOJ.map(a).join('')}<use class="mp-ob"${akt ? ` href="#mp-${akt}"` : ''}/><g class="mp-t" aria-hidden="true">${WOJ.map(t).join('')}</g></svg>
<a class="cta mp-pl" href="${esc(o.polska)}" data-w="polska"${akt ? '' : ' aria-current="true"'}>Cała Polska</a></div>`;
}
// mała mapka z zaznaczonym województwem (strona województwa, /okazje/ po wyborze) – te same granice przez <use>, bez powtarzania
const mini = akt => `<svg class="mp-m" ${VB} aria-hidden="true"><use href="#mp-g"/><use class="mp-ma"${akt ? ` href="#mp-${akt}"` : ''}/></svg>`;
// pod = lista rozwijana „Województwo” (mała, pod mapą – razem z nią zwinięta, żeby oferty były od razu widoczne)
const zwinieta = (o, pod) => `<details class="mp-z"><summary>${mini(o.akt)}<span>Zmień województwo</span></summary>${mapa(o)}${pod || ''}</details>`;
// przeglądarka: obrys województwa pod palcem / myszą / klawiaturą (rysowany na wierzchu, żeby sąsiad go nie zasłaniał)
function obrys() {
  [].forEach.call(document.querySelectorAll('.mp-s'), function (s) {
    var o = s.querySelector('.mp-ob'), f = function (a) { var c = a || s.querySelector('a[aria-current]'); if (c) o.setAttribute('href', '#mp-' + c.dataset.w); else o.removeAttribute('href'); o.classList.toggle('mp-tu', !!a); };
    var m = s.parentNode;   // nasłuch na <div>, nie na <svg> – inaczej Chrome robi z rysunku dodatkowy przystanek klawisza Tab
    m.addEventListener('focusin', function (e) { var a = e.target.closest('svg a'); if (a && a.matches(':focus-visible')) f(a); }); m.addEventListener('focusout', function () { f(); });
    m.addEventListener('mouseover', function (e) { f(e.target.closest('svg a')); }); m.addEventListener('mouseleave', function () { f(); }); s.mpOdswiez = function () { f(); };
  });
}
const JS = `(${obrys.toString().replace(/\n\s+/g, '\n')})();`;
module.exports = { WOJ, R_DOTYK, mapa, mini, zwinieta, rzut, JS, SZER: G.szer, WYS: G.wys };
