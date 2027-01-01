// Strony miast „Co robić w Białymstoku?” – /weekend/<miasto>/ (1.01.2027, zgoda właściciela 21:53). Lista: dane/miasta_okolicy.json (adresy stałe).
// Te same karty, punkty i ceny co strona województwa (strony_okolica.js, strony_zwykle.js, strony_mapa.js) – tu tylko wybór miasta, podział na rodzaje i zestawienie cen.
const fs = require('fs'), path = require('path');
const SW = require('./strony_weekend.js'), SO = require('./strony_okolica.js'), ZW = require('./strony_zwykle.js'), SM = require('./strony_mapa.js');
const sl = t => t.toLowerCase().replace(/ł/g, 'l').normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
const LISTA = (() => { try { return JSON.parse(fs.readFileSync(path.join(__dirname, 'dane/miasta_okolicy.json'), 'utf8')).miasta.map(m => Object.assign({ v: sl(m.miasto) }, m)); } catch (e) { return []; } })();
const ADRES = m => `/weekend/${m.v}/`, NARAZ = 6, nb = t => t.replace(/ zł/g, '\u00a0zł');
const odmM = n => n === 1 ? 'miejsce' : n % 10 >= 2 && n % 10 <= 4 && (n % 100 < 12 || n % 100 > 14) ? 'miejsca' : 'miejsc';
const wojAdr = m => `/weekend/${m.woj}/#miasto=${m.v}`;

// cena za jedną osobę: tylko tam, gdzie karta mówi „za osobę” (bez torów, grup i rodzin)
const osoba = k => k.rodzaj ? (k.rodzaj !== 'darmo' && /^za osobę/.test(k.pod || '') ? k.kw : null) : !k.bc && /^za osobę/.test(k.pod || '') ? k.kw : null;
function zbierz(m, D) {
  const A = SW.bazowa(D.karty.filter(k => k.woj === m.woj)), ok = (SW.miejscowosci(A, m.woj).find(x => x.v === m.v + '-okolice') || { m: [] }).m.filter(x => x !== m.miasto);
  const daj = M => ({ of: A.filter(k => M.includes(k.miasto)), zw: ZW.karty(m.woj, D.dzis).filter(k => M.includes(k.miasto)) }), X = daj([m.miasto]), O = daj(ok);
  const gr = Object.keys(SM.RODZ).map(g => { const L = X.of.filter(k => ZW.grupa(k) === g), Z = X.zw.filter(k => ZW.grupa(k) === g), c = L.concat(Z).map(osoba).filter(v => v != null); return { g, n: SM.RODZ[g][0], L, Z, ile: L.length + Z.length, darmo: L.filter(k => k.rodzaj === 'darmo').length, zOs: c.length, od: c.length ? Math.min(...c) : null, do: c.length ? Math.max(...c) : null }; }).filter(x => x.ile);
  return { m, X, O, ok, gr, ile: X.of.length + X.zw.length, darmo: X.of.filter(k => k.rodzaj === 'darmo').length };
}
const cena = x => x.od == null ? '' : x.zOs < x.ile - x.darmo ? `od ${SW.kwota(x.od)}` : x.od === x.do ? SW.kwota(x.od) : `${SW.kwota(x.od).replace(/\u00a0zł$/, '')}–${SW.kwota(x.do)}`;
function seo(Z) {
  const { m, gr } = Z, c = ['lod', 'bas', 'muz', 'zoo'].map(g => gr.find(x => x.g === g && x.od != null)).filter(Boolean).slice(0, 2).map(x => `${{ lod: 'lodowisko', bas: 'basen', muz: 'muzeum', zoo: 'zoo i nauka' }[x.g]} od ${SW.kwota(x.od).replace('\u00a0', ' ')}`);
  const d = [`Za darmo: ${Z.darmo} z ${Z.ile} miejsc ${m.w}`, ...c].join(', ') + '. Mapa, ceny, dni i godziny ze stron organizatorów.';
  return { t: `Co robić ${m.w}? Mapa i ceny | Ile Naprawdę`, d: d.length > 155 ? d.slice(0, 152).replace(/\s+\S*$/, '') + '…' : d };
}
// udostępnianie obrazka i kalendarz Google działają na stronie województwa (tam jest cały skrypt); tu zostaje plik przypomnienia
const bezUdo = t => t.replace(/<span class="udo">[^]*?(?=<p class="msg we-msg")/, '').replace(/<p class="msg we-msg"[^>]*><\/p>/, '').replace(/href="#w-([a-z0-9-]+)" data-pokaz="[^"]*"/g, (x, i) => `href="/weekend/${WO}/#w-${i}"`);
let WO = '';
function strona(m, D, h, hz) {
  WO = m.woj; const Z = zbierz(m, D), { esc, ikona } = h, H = SO.haczyki(h, SW.bazowa(D.karty.filter(k => k.woj === m.woj)), D.dzis), w = esc(m.w), por = (a, b) => ({ darmo: 0, niedroga: 1, taniej: 1 }[a.rodzaj] - { darmo: 0, niedroga: 1, taniej: 1 }[b.rodzaj]) || (a.kw || 0) - (b.kw || 0);
  const karty = x => x.L.slice().sort(por).map(k => bezUdo(SO.kartaN(k, H))).concat(x.Z.map(k => ZW.karta(k, hz, false)));
  const sekcja = x => { const K = karty(x); return `<section class="mi-s" id="${sl(x.n)}" data-g="${x.g}"><h2>${esc(x.n)} ${w}</h2>${x.od != null || x.darmo ? `<p class="pyt">${[x.darmo ? `Za darmo: ${x.darmo}.` : '', x.od != null ? `Bilet dla jednej osoby: ${cena(x)}.` : ''].filter(Boolean).join(' ')}</p>` : ''}<ol class="we-l zw-l">\n${K.map((t, i) => i < NARAZ ? t : t.replace('<li ', '<li data-w="1" hidden ')).join('\n')}\n</ol>${K.length > NARAZ ? `<button type="button" class="mi-w">Pokaż wszystkie (${K.length})</button>` : ''}</section>`; };
  const ob = Z.O.of.concat(Z.O.zw), inne = LISTA.filter(x => x.woj === m.woj && x.v !== m.v), wojN = SW.wojNazwa(m.woj), pk = SM.daneW(m.woj, D, [m.miasto]).pk;
  return `<section class="card rk-glowa">${h.okruszki}
<h1>Co robić ${w}?</h1>
<p class="pyt we-d">${Z.ile} ${odmM(Z.ile)}${Z.darmo ? `, w tym ${Z.darmo} za darmo` : ''}. Ceny, dni i godziny sprawdzone u organizatorów.</p>
${pk.length ? SM.mapkaHtml(m.woj, h.baza, ikona) : ''}
<p class="mi-l"><a class="cta" href="${h.baza}${wojAdr(m)}">Wybierz dzień i cenę</a></p></section>
${Z.gr.length > 1 ? `<section class="card mi-c" aria-labelledby="hmc"><h2 id="hmc">Ile to kosztuje ${w}?</h2><table><thead><tr><th scope="col">Co</th><th scope="col">Bilet dla 1 osoby</th><th scope="col">Za darmo</th></tr></thead><tbody>${Z.gr.map(x => `<tr><th scope="row"><a href="#${sl(x.n)}">${esc(x.n)}</a> (${x.ile})</th><td>${cena(x) || '–'}</td><td>${x.darmo || '–'}</td></tr>`).join('')}</tbody></table><p class="pyt">Kręgle, trampoliny i inne miejsca z ceną za tor albo godzinę mają „–”. Ich cena jest na karcie.</p></section>` : ''}
${Z.gr.map(sekcja).join('\n')}
<p class="pyt" id="mi-0" hidden>Tego rodzaju miejsc nie ma teraz na liście. Zobacz punkty na mapie.</p>
${ob.length ? `<section class="card"><h2>W pobliżu</h2><p class="pyt">${[...new Set(ob.map(k => k.miasto))].map(x => `${esc(x)} (${ob.filter(k => k.miasto === x).length})`).join(' · ')}</p><p class="pyt"><a href="${h.baza}/weekend/${m.woj}/#miasto=${m.v}-okolice">${esc(m.miasto)} i okolice: wszystkie oferty</a></p></section>` : ''}
<section class="card"><p class="pyt"><a href="${h.baza}/weekend/${m.woj}/">Całe województwo ${esc(wojN)}</a>${inne.length ? ' · ' + inne.map(x => `<a href="${h.baza}${ADRES(x)}">${esc(x.miasto)}</a>`).join(' · ') : ''}</p></section>
${pk.length ? SM.mapkaJs(m.woj, D, [m.miasto]) : ''}
<script>(function(){${JS}})()</script>`;
}
// wybór rodzaju w legendzie = sekcje i mapa; karty po swoim dniu znikają; „Pokaż wszystkie” i link do karty #w-…
const JS = `var D=document,A=function(q,e){return [].slice.call((e||D).querySelectorAll(q))},S=A('.mi-s'),G=[],dz=new Intl.DateTimeFormat('sv-SE',{timeZone:'Europe/Warsaw'}).format(new Date());
A('.we-k').forEach(function(k){var d=(k.dataset.dni||'').split(' ').filter(Boolean);if(!k.dataset.n&&d.length&&d[d.length-1]<dz)k.remove()});
function otworz(s){A('[data-w]',s).forEach(function(k){k.hidden=false});var b=s.querySelector('.mi-w');if(b)b.hidden=true}
function rys(){var n=0;S.forEach(function(s){var t=!G.length||G.indexOf(s.dataset.g)>=0;s.hidden=!t;if(t)n++});D.getElementById('mi-0').hidden=n>0;window.ILE_MAPKA_G=G.join();if(window.ILE_MAPKA)window.ILE_MAPKA.ustaw(null)}
window.ILE_RODZ=function(x){var i=G.indexOf(x);if(!x)G=[];else if(i<0)G.push(x);else G.splice(i,1);rys()};
S.forEach(function(s){var b=s.querySelector('.mi-w');if(b)b.addEventListener('click',function(){otworz(s)})});
function cel(){var e=/^#w-/.test(location.hash)&&D.getElementById(location.hash.slice(1));if(!e)return;otworz(e.closest('.mi-s'));if(e.closest('.mi-s').hidden){G=[];rys()}var d=e.querySelector('details');if(d)d.open=true;e.scrollIntoView()}addEventListener('hashchange',cel);cel()`;
const linki = (s, baza, esc) => { const L = LISTA.filter(m => !s || m.woj === s); return L.length ? `<p class="pyt mi-li"><b>Miasta:</b> ${L.map(m => `<a href="${baza}${ADRES(m)}">${esc(m.miasto)}</a>`).join(' · ')}</p>` : ''; };
module.exports = { LISTA, ADRES, zbierz, seo, strona, linki };
