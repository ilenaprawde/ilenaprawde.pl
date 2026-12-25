// Ile Naprawdę – N412 (decyzja właściciela 25.12.2026, „wszędzie chcę mieć taki porządek”): nowe układy trzech długich stron.
// Każda ma WŁASNY przełącznik (false = żywa strona jak dotąd + próba, true = nowy układ na żywo, próba przekierowuje):
//   dane/uklad_jak_liczymy.json → /jak-liczymy/ (próba /proba/jak-liczymy/), dane/uklad_raporty.json → KAŻDY raport /raporty/<id>/ (próba /proba/raporty/<id>/),
//   dane/uklad_odcinki.json → /odcinki/ (próba /proba/odcinki/).
// Treść i liczby z tych samych funkcji co dawny układ (strony_info.js, strony_raporty.js, karta filmu w zbuduj.js) – tu jest tylko układ. Raport jest zamrożony: żadnej liczby nie liczymy.
// Bez JavaScriptu cała treść jest w HTML; wybór nie jest nigdzie zapisywany (tylko „#” w adresie). Wygląd: dla_mediow.css (kafelki) + kafelki.css. Test: node test_kafelki.js.
'use strict';
const KAF = require('./strony_kafelki.js'), SI = require('./strony_info.js'), SR = require('./strony_raporty.js');
const { esc, KONTAKT, odm } = SI;
const WL = { jak: () => KAF.WL('uklad_jak_liczymy'), raporty: () => KAF.WL('uklad_raporty'), odcinki: () => KAF.WL('uklad_odcinki') };

// ---------- /jak-liczymy/ ----------
// kotwica → część; #zasady, #skad, #poprawki są w linkach na całej stronie i w filmach/mailach – nie usuwać. #licencja i #sprawdzone są w „Skąd ceny”.
const JAK_CZESCI = ['zasady', 'skad', 'poprawki'];
const JAK_KOTWICE = { zasady: 'zasady', hzas: 'zasady', skad: 'skad', hskad: 'skad', sprawdzone: 'skad', licencja: 'skad', poprawki: 'poprawki' };
const bezSekcji = h => h.replace(/^<section[^>]*>\n/, '').replace(/\n<\/section>$/, '');   // zatwierdzone teksty („5 zasad”, „Skąd mamy liczby?”) bez zmian, tylko bez własnej ramki
const wiecej = (summary, tresc, atr = '') => `<details class="dmn-wiecej"${atr}><summary>${summary}</summary>\n${tresc}\n</details>`;

function jakLiczymy({ JL, ikona, baza = '', dzialy }) {   // JL = wynik SI.jakLiczymy; dzialy = [{nazwa, l: [ceny]}] – podział jak na /ceny/
  const c = JL.cz, n = c.popr.length, k = (id, ik, t, p) => KAF.kafel(/^\//.test(id) ? baza + id : '#' + id, ikona(ik), t, p);
  const wiersz = x => `<tr><th scope="row">${esc(x.nazwa)}<small>sprawdzone <time datetime="${x.data}">${x.dataT}</time></small></th><td>${esc(x.cena)}</td></tr>`;
  const cena = d => wiecej(`${esc(d.nazwa)} (${d.l.length})`, `<table class="jl-ceny"><thead><tr><th scope="col">Co</th><th scope="col">Cena</th></tr></thead><tbody>\n${d.l.map(wiersz).join('\n')}\n</tbody></table>`);
  const html = `<div class="dmn" id="dmn" data-cz="">
<h1>${JL.tytul}</h1>
<div class="dmn-wyb" id="wybor">
<p class="lead">Liczymy prostym wzorem na prawdziwych cenach z nazwanych sklepów i serwisów.</p>
<nav class="dmn-kafle" aria-label="Co chcesz sprawdzić?">
${k('zasady', 'checklist', 'Nasze zasady', '5 zasad, których się trzymamy')}
${k('skad', 'search', 'Skąd ceny', 'Źródła i ostatnio sprawdzone ceny')}
${k('poprawki', 'calendar', 'Poprawki', 'Co zmieniliśmy i dlaczego')}
${k('/o-nas/#jak', 'users', 'Kto to robi', 'O nas i kontakt')}
</nav>
</div>
<section class="dmn-cz" id="zasady">${KAF.WR}
${bezSekcji(c.zasady)}
<p>Każdą liczbę w kalkulatorze możesz zmienić na swoją.</p>
<p>Nie mamy reklamodawców ani sponsorów. Każde obliczenie sprawdzamy wzorem i testem przed publikacją. <a href="${baza}/o-nas/#jak">Kto to robi →</a></p>
</section>
<section class="dmn-cz" id="skad">${KAF.WR}
${bezSekcji(c.skad)}
<h3 class="s">Skąd ceny i jak często je sprawdzamy</h3>
${c.zrodla.map(g => wiecej(`${esc(g.g)} (${g.l.length})`, `<ul class="jl-zr">\n${g.l.join('\n')}\n</ul>`)).join('\n')}
<p class="small">Lista powstaje sama z ustawień automatów (${c.nAuto} cen sprawdzanych automatem). Ceny paliw to średnia w Polsce, prąd – taryfa z opłatą za dystrybucję.</p>
${c.sklepy}
<h3 class="s" id="sprawdzone">Ostatnio sprawdzone ceny</h3>
${c.ost ? `<p>Najnowszy odczyt: ${c.ost}. Zmiany cen tydzień do tygodnia i szukanie jednej ceny – <a href="${baza}/ceny/">Ceny dziś</a>.</p>` : ''}
${dzialy.map(cena).join('\n')}
<h3 class="s">Czy mogę użyć tych danych?</h3>
<p><b>Nasze wyliczenia – CC BY 4.0. Ceny źródłowe należą do sklepów i serwisów, podajemy je z nazwą źródła.</b></p>
${wiecej('Pokaż szczegóły licencji', `<p>Na licencji CC BY 4.0 (z podaniem źródła: ilenaprawde.pl) udostępniamy zmiany cen w zł i %, zmiany grup w %, wartości indeksu i metodę – pliki do pobrania są w <a href="${baza}/indeks/">Indeksie</a>. Pojedynczych cen produktów ze sklepów i cen paliw z serwisów nie ma w plikach do pobrania – na stronie pokazujemy je z nazwą źródła.</p>`, ' id="licencja"')}
<p>Masz bloga albo portal? <a href="${baza}/dla-mediow/">Wklej nasz kalkulator u siebie →</a></p>
</section>
<section class="dmn-cz" id="poprawki">${KAF.WR}
<h2>Poprawki</h2>
<p>Tu zapisujemy każdą zmianę w liczbach i wzorach kalkulatorów. Zmiany samych cen przez automat widać na stronie <a href="${baza}/ceny/">Ceny dziś</a>.</p>
${n ? `<ul class="jl-popr">\n${c.popr.slice(0, 3).join('\n')}\n</ul>` : '<p>Na razie bez poprawek.</p>'}
${n > 3 ? wiecej(`Pokaż wszystkie (${n})`, `<ul class="jl-popr">\n${c.popr.slice(3).join('\n')}\n</ul>`) : ''}
<p>Znalazłeś błąd w liczbach? Kliknij „Zgłoś błąd w liczbach” pod wynikiem kalkulatora albo napisz: <a href="mailto:${KONTAKT}">${KONTAKT}</a> – poprawimy i dopiszemy tutaj.</p>
</section>
</div>
${KAF.cssCzesci(JAK_CZESCI)}
${KAF.skrypt(JAK_KOTWICE, { przy: "el=document.getElementById(h);if(el&&el.tagName==='DETAILS')el.open=true;" })}`.replace(/href="[^"]*\/jak-liczymy\/#/g, 'href="#');   // link do części tej samej strony – bez przeładowania
  return { tytul: JL.tytul, opis: JL.opis, html, ld: JL.ld, lastmod: JL.lastmod };
}

// ---------- /raporty/<id>/ ----------
// Stałe kotwice: #<miasto> (w wysłanych mailach!) otwiera „Wybierz swoje miasto” z tym miastem na żółto; #rph1–#rph6 (dawne sekcje; #rph5 = metoda w danych strukturalnych).
// Nowy raport nie wymaga niczego dodatkowego; inne słowa (np. sklepy zamiast miast) → pole `slowa` w danych raportu.
const SLOWA = { wybierz: 'Wybierz swoje miasto', lista: 'Wybierz miasto z listy', co: 'Normalny bilet miesięczny', kogo: 'miast', najt: '3 najtańsze miasta', najd: '3 najdroższe miasta', wszystkie: 'Wszystkie miasta' };
function raport(R, baza, okr) {
  const S = Object.assign({}, SLOWA, R.slowa), M = R.miasta, n = M.length, C = SR.kawalki(R, baza), mx = R.liczby.max, pr = v => (v / mx * 100).toFixed(1) + '%', zl = SR.zl;
  const li = x => `<li class="rpn-w" id="${x.slug}"><details><summary><span class="rpn-n">${x.miejsce}.</span><h4 class="rpn-c">${esc(x.miasto)}</h4><b class="rpn-k">${zl(x.cena)}</b><span class="rp-sb" aria-hidden="true"><i class="${x.miejsce === 1 ? 'min' : x.cena === mx ? 'max' : ''}" style="width:${pr(x.cena)}"></i>${x.mieszkaniec ? `<em style="left:${pr(x.mieszkaniec.cena)}"></em>` : ''}</span></summary>
<div class="rpn-b"><p class="rpn-m">${x.miejsce}. miejsce na ${n} ${esc(S.kogo)}, licząc od najtańszego.</p>
${SR.opisMiasta(x, R)}</div></details></li>`;
  const ol = (l, t) => `<ol class="rpn-l" aria-label="${esc(t)}">\n${l.map(li).join('\n')}\n</ol>`;
  const rank = n <= 6 ? `<h3 class="rpn-h">${esc(S.wszystkie)}</h3>\n${ol(M, S.wszystkie)}`
    : `<h3 class="rpn-h">${esc(S.najt)}</h3>\n${ol(M.slice(0, 3), S.najt)}
<details class="dmn-wiecej" id="rph3" open><summary>Pokaż wszystkie (${n})</summary>\n${ol(M.slice(3, -3), S.wszystkie)}\n</details>
<h3 class="rpn-h">${esc(S.najd)}</h3>\n${ol(M.slice(-3), S.najd)}`;
  const zw = (id, t, h) => `<details class="dmn-wiecej rpn-z" id="${id}"><summary><h2>${t}</h2></summary>\n${h}\n</details>`;
  return `${SR.CSS}
<section class="card rk-glowa">${okr}<h1>${esc(R.h1)}</h1>
<p class="pyt">${esc(R.zdanie)}</p>
<div class="dmn-pole rpn-p"><label for="rpn-s">${esc(S.wybierz)}</label><select id="rpn-s" autocomplete="off"><option value="">${esc(S.lista)}</option>${M.slice().sort((a, b) => a.miasto.localeCompare(b.miasto, 'pl')).map(x => `<option value="${x.slug}">${esc(x.miasto)}</option>`).join('')}</select></div>
<div class="rpn-o" id="rpn-o" role="status" hidden></div>
<p class="cz-data small">Raport Ile Naprawdę · ${esc(R.wydanie)} · opublikowany ${SR.dataD(R.opublikowano)}</p></section>
<section class="card" aria-labelledby="rph2"><h2 id="rph2">Ranking: od najtańszego</h2>
<p class="small rp-s">Dotknij, żeby zobaczyć, jaki to bilet, źródło ceny i dzień odczytu.</p>
${rank}
${C.uwaga}</section>
<section class="card" aria-labelledby="rph1"><h2 id="rph1">Najważniejsze liczby</h2>
<ul class="rp-lz">${SR.liczby(R).map(t => `<li>${esc(t)}</li>`).join('')}</ul></section>
<section class="card">
${zw('rph4', 'Co się zmieni od stycznia 2027?', C.zmiany)}
${zw('rph5', 'Jak porównujemy', C.metoda)}
${zw('rph6', 'Pobierz dane i wykres', `${C.pliki}
<p class="small rp-s">Stały adres raportu: <a href="${baza}${SR.adres(R)}">ilenaprawde.pl${SR.adres(R)}</a>. Link do miasta: dopisz <b>#</b> i nazwę bez polskich znaków, np. <a href="#${M[0].slug}">${SR.adres(R)}#${M[0].slug}</a>.</p>`)}
${C.nav}</section>
<script>(function(){var s=document.getElementById('rpn-s'),o=document.getElementById('rpn-o'),w=document.getElementById('rph3'),L={},co=${JSON.stringify(S.co).replace(/</g, '\\u003c')};
document.querySelectorAll('.rpn-w').forEach(function(e){L[e.id]=e;e.removeAttribute('id')});if(w)w.open=false;
function pokaz(e){var h=location.hash.slice(1),m=Object.prototype.hasOwnProperty.call(L,h)?L[h]:null,c=!!(e&&e.wybor);
s.value=m?h:'';o.hidden=!m;
if(m){o.innerHTML='<h2></h2><p class="rpn-ok"></p>';o.firstChild.textContent=m.querySelector('.rpn-c').textContent;var p=o.lastChild;p.textContent=co+': ';p.appendChild(m.querySelector('.rpn-k').cloneNode(true));o.insertAdjacentHTML('beforeend',m.querySelector('.rpn-b').innerHTML);
if(!c)s.parentNode.scrollIntoView();return}
var t=h&&document.getElementById(h);if(!t)return;if(t.tagName==='DETAILS')t.open=true;t.scrollIntoView()}
s.addEventListener('change',function(){history.pushState(null,'',s.value?'#'+s.value:location.pathname+location.search);pokaz({wybor:1})});
pokaz();addEventListener('hashchange',pokaz);addEventListener('popstate',pokaz)})()</script>`;
}

// ---------- /odcinki/ ----------
// Stałe linki: #odc-<nr> (ten film), #temat=<id kategorii> (filmy z kategorii), #wszystkie; bez „#” – 6 najnowszych.
const ILE_NOWYCH = 6;
function odcinki({ lista, karta, kategoria, KATEGORIE, okr }) {   // lista od najnowszego; kategoria(o) = indeks w KATEGORIE albo null
  const n = lista.length, K = {}; lista.forEach(o => { const k = kategoria(o); if (k != null) K[o.nr] = KATEGORIE[k].id; });
  const tematy = KATEGORIE.map(k => ({ k, ile: Object.values(K).filter(x => x === k.id).length })).filter(x => x.ile);
  return `<section class="card oc-glowa">${okr}<h1>Wszystkie odcinki</h1><p class="oc-lead">Kliknij kartę, żeby przeliczyć na swoje liczby, albo obejrzyj film.</p>
<div class="oc-wyb"><div class="dmn-pole"><label for="oc-t">Temat</label><select id="oc-t" autocomplete="off"><option value="">Wszystkie</option>${tematy.map(({ k, ile }) => `<option value="${k.id}">${esc(k.nazwa)} (${ile})</option>`).join('')}</select></div>
<div class="dmn-pole"><label for="oc-n">Numer filmu</label><input id="oc-n" type="text" inputmode="numeric" maxlength="3" autocomplete="off" placeholder="np. ${lista[0] ? lista[Math.min(9, n - 1)].nr : 1}"></div></div>
<p class="oc-st" id="oc-st" role="status"></p></section>
<section class="oc-lista" id="oc-l" data-w="" aria-label="Lista odcinków">
${lista.map(karta).join('\n')}
</section>
${n > ILE_NOWYCH ? `<a class="wszystkie oc-wsz" id="oc-w" href="#wszystkie">Pokaż wszystkie (${n})</a>` : ''}
<script>(function(){var K=${JSON.stringify(K)},t=document.getElementById('oc-t'),q=document.getElementById('oc-n'),l=document.getElementById('oc-l'),w=document.getElementById('oc-w'),st=document.getElementById('oc-st'),F=[].slice.call(l.children);
function pokaz(e){var h=location.hash.slice(1),m=/^odc-(\\d{1,3})$/.exec(h),k=/^temat=([a-z-]+)$/.exec(h),z='',jest;k=k?k[1]:'';
if(!t.querySelector('option[value="'+k+'"]'))k='';
if(m){jest=document.getElementById(h);z=jest?'':'Nie mamy filmu numer '+m[1]+'. Zobacz najnowsze.'}
l.setAttribute('data-w',jest||k||h==='wszystkie'?'1':'');
F.forEach(function(f){f.hidden=jest?f!==jest:!!k&&K[f.id.slice(4)]!==k});
t.value=k;if(!e||!e.pisze)q.value=m?m[1]:'';st.textContent=z;if(w)w.hidden=h==='wszystkie';
if(jest&&!(e&&e.pisze))jest.scrollIntoView({block:'center'})}
function idz(h,zam){history[zam?'replaceState':'pushState'](null,'',h?'#'+h:location.pathname+location.search)}
t.addEventListener('change',function(){idz(t.value?'temat='+t.value:'');pokaz()});
q.addEventListener('input',function(){var v=q.value.replace(/\\D/g,'');if(v!==q.value)q.value=v;idz(v?'odc-'+(+v):'',/^#odc-/.test(location.hash));pokaz({pisze:1})});
pokaz();addEventListener('hashchange',pokaz);addEventListener('popstate',pokaz)})()</script>`;
}
module.exports = { WL, JAK_CZESCI, JAK_KOTWICE, jakLiczymy, raport, odcinki, ILE_NOWYCH };
