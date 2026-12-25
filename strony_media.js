// Ile Naprawdę – N411 (decyzja właściciela 25.12.2026, „wszędzie chcę mieć taki porządek”): /dla-mediow/ z czterema kafelkami „po co przyszedłeś”.
// Przełącznik: dane/dla_mediow.json (false = żywa strona jak dotąd + próba /proba/dla-mediow/; true = nowy układ pod /dla-mediow/, próba przekierowuje).
// Części i ich STAŁE adresy (są w mailach do redakcji – nie zmieniać): #tematy, #portal (także #portal=<województwo>), #kalkulator, #pytanie.
// Dawne kotwice (KOTWICE) otwierają właściwą część – adresu raz podanego nie usuwamy. Bez JavaScriptu wszystkie części są widoczne jedna pod drugą.
// Wszystko z danych: tematy, kalendarz i wykresy – strony_raporty.js (mediaSekcje z czesci: true), ramka – strony_ramka.js, kod kalkulatora – strony_info.js.
// Wybór części nie jest nigdzie zapisywany (tylko „#” w adresie). Test: node test_media.js.
'use strict';
const fs = require('fs'), path = require('path');
const SI = require('./strony_info.js'), SR = require('./strony_raporty.js'), RO = require('./strony_ramka.js'), SW = require('./strony_weekend.js');
const { esc, odm, ORIGIN, KONTAKT, kod } = SI;
let W = null;
const WL = () => { if (W === null) { try { W = JSON.parse(fs.readFileSync(path.join(__dirname, 'dane/dla_mediow.json'), 'utf8')).wlaczone === true; } catch (e) { W = false; } } return W; };
const CZESCI = ['tematy', 'portal', 'kalkulator', 'pytanie'];
// kotwica → część; 'zasady' = dół strony, widoczny zawsze
const KOTWICE = { tematy: 'tematy', kalendarz: 'tematy', wykresy: 'tematy', portal: 'portal', okolica: 'portal', kalkulator: 'kalkulator', wklej: 'kalkulator', przyklad: 'kalkulator', lista: 'kalkulator',
  pytanie: 'pytanie', zapytaj: 'pytanie', zasady: 'zasady', cytowanie: 'zasady', hzas: 'zasady', skad: 'zasady', hskad: 'zasady' };
const JAK = 'Wklej kod w edytorze strony w trybie HTML (WordPress: blok „Własny HTML”).';
const nazwaK = c => c.h1 || c.st || c.t;
const WR = '<a class="dmn-wr" href="#wybor">← Wróć do wyboru</a>';

function kalendarz(K, dataD, baza) {
  if (!K.length) return '<p>W najbliższych 60 dniach nie mamy potwierdzonych zmian cen z datą.</p>';
  const li = k => `<li>${esc(k.t)}<small>Od ${dataD(k.d)} · <a href="${baza}${k.u}">${esc(k.n)} →</a></small></li>`;
  const naj = K.map((k, i) => ({ k, i })).sort((a, b) => (b.k.r || 0) - (a.k.r || 0) || a.i - b.i).slice(0, 3).map(x => x.k), reszta = K.filter(k => !naj.includes(k));   // najważniejsze = największa kwota w skali roku
  return `<ol class="dmn-zm">${naj.map(li).join('')}</ol>${reszta.length ? `<details class="dmn-wiecej"><summary>Pokaż wszystkie (${K.length})</summary><ol class="dmn-zm">${reszta.map(li).join('')}</ol></details>` : ''}`;
}

// jedna otwarta część z „#” w adresie; „Wstecz” działa, bo każdy klik to zwykły link do kotwicy
const JS = `<script>(function(){var r=document.getElementById('dmn'),M=${JSON.stringify(KOTWICE)};if(!r)return;
function pokaz(e){var h=location.hash.slice(1).split('=')[0],c=Object.prototype.hasOwnProperty.call(M,h)?M[h]:'',z=c==='zasady',el;
if(!z)r.setAttribute('data-cz',c);
if(z){el=document.getElementById('cytowanie');if(h==='cytowanie')el.open=true}
if(!c){if(e&&h==='wybor')scrollTo(0,0);return}
var s=document.getElementById(c);el=document.getElementById(h);if(!el||h===c||el.contains(s)||s.querySelector('h2')===el)el=s;el.scrollIntoView();
if(e&&!z){var t=s.querySelector('h2');t.setAttribute('tabindex','-1');t.focus({preventScroll:true})}}
pokaz();addEventListener('hashchange',pokaz);
document.addEventListener('click',function(e){var b=e.target.closest&&e.target.closest('button.dmn-cale');if(b){var o=b.previousElementSibling.classList.toggle('cale');b.textContent=o?'Zwiń podgląd':'Pokaż całą ramkę';b.setAttribute('aria-expanded',o)}
b=e.target.closest&&e.target.closest('.kopiuj');if(b&&!(navigator.clipboard&&navigator.clipboard.writeText)){var d=document.getElementById(b.getAttribute('data-kod')).closest('details');if(d)d.open=true}},true)})()</script>`;

function kalkulator({ L, PM, grupy, baza }) {
  const op = c => `<option value="${c.id}" data-t="${esc(nazwaK(c))}">${esc(c.haslo || c.krot)}</option>`, prz = PM.glowny, wz = JSON.stringify(kod({ id: '__I__', h1: '__T__' })).replace(/</g, '\\u003c');
  const naTeraz = [prz, ...PM.reszta];
  return `<p>Czytelnik od razu sprawdzi swoją kwotę. Bez reklam i ciasteczek. Większość cen aktualizuje się sama.</p>
<div class="dmn-uk">
<div class="dmn-pole"><label for="kk-w">Wybierz kalkulator</label><select id="kk-w" autocomplete="off"><optgroup label="Pasuje na teraz">${naTeraz.map(op).join('')}</optgroup>${grupy.map(({ k, l }) => `<optgroup label="${esc(k.nazwa)}">${l.map(op).join('')}</optgroup>`).join('')}</select></div>
<div class="dmn-pg"><p>Tak wygląda na Twojej stronie:</p><div class="dmn-okno"><iframe id="kk-p" src="${baza}/osadz/${prz.id}/" title="Podgląd kalkulatora" style="height:${SI.WYS_WYC}px" scrolling="no" loading="lazy"></iframe></div>
<a class="dmn-cale" id="kk-c" href="${baza}/osadz/${prz.id}/">Zobacz cały kalkulator →</a></div>
<div><button type="button" class="kopiuj gl" data-kod="kod-kalk">Kopiuj kod</button>
<p>${JAK} Wysokość dopasuje się sama.</p>
<details class="dmn-wiecej"><summary>Pokaż kod</summary><textarea id="kod-kalk" class="kod" rows="6" readonly aria-label="Kod kalkulatora do wklejenia">${esc(kod(prz))}</textarea></details></div>
</div>
<details class="dmn-wiecej" id="lista"><summary>Lista wszystkich kalkulatorów (${L.length})</summary>
${grupy.map(({ k, l }) => `<h3>${esc(k.nazwa)}</h3>\n<ul class="dmn-lk">${l.map(c => `<li><a href="${baza}/osadz/${c.id}/">${esc(c.haslo || c.krot)}</a></li>`).join('')}</ul>`).join('\n')}</details>
<script>(function(){var K=${wz},w=document.getElementById('kk-w');function e(t){return t.replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;')}
w.addEventListener('change',function(){var o=w.options[w.selectedIndex],u='${baza}/osadz/'+o.value+'/';document.getElementById('kod-kalk').value=K.split('__I__').join(o.value).split('__T__').join(e(o.getAttribute('data-t')));
document.getElementById('kk-p').setAttribute('src',u);document.getElementById('kk-c').setAttribute('href',u)})})()</script>`;
}

function portal(baza) {
  const [n0, s0] = SW.WOJ[0];
  return `<p>5–6 najbliższych darmowych i tanich wyjść w Twoim mieście. Bez reklam i ciasteczek. Oferty zmieniają się same.</p>
<div class="dmn-uk">
<div class="dmn-pole"><label for="ro-w">Województwo</label><select id="ro-w" autocomplete="off">${SW.WOJ.map(([n, s]) => `<option value="${s}">${esc(n)}</option>`).join('')}</select>
<label for="ro-m">Miasto lub gmina</label><select id="ro-m" autocomplete="off"><option value="">Całe województwo</option></select></div>
<div class="dmn-pg"><p>Tak wygląda na Twojej stronie:</p><div class="dmn-okno ram"><iframe id="ro-p" src="${baza}${RO.KAT_A}${s0}/" title="Podgląd ramki „Co robić w okolicy”" style="height:${RO.WYS}px" loading="lazy"></iframe></div>
<button type="button" class="dmn-cale" aria-expanded="false">Pokaż całą ramkę</button></div>
<div><button type="button" class="kopiuj gl" data-kod="kod-okolica">Kopiuj kod</button>
<p>${JAK}</p>
<details class="dmn-wiecej"><summary>Pokaż kod</summary><textarea id="kod-okolica" class="kod" rows="6" readonly aria-label="Kod ramki do wklejenia">${esc(RO.kod({ w: s0, wn: n0, v: '', n: '', h: '' }))}</textarea></details>
<p class="small">Gdy w mieście nie ma ofert, ramka pokazuje całe województwo.</p></div>
</div>
${RO.wyborJs(baza, true)}`;
}

// media = opcje mediaSekcje (dane przygotowuje zbuduj.js – te same co dotąd)
function strona({ I, ikona, baza = '', sezon = null, dzis, media }) {
  const L = I.KALK.filter(c => !c.bezListy), n = L.length, nk = `${n} ${odm(n, 'kalkulator', 'kalkulatory', 'kalkulatorów')}`;
  const M = SR.mediaSekcje(Object.assign({}, media, { czesci: true })), PM = SI.przykladMedia(I, sezon, dzis);
  const grupy = I.KATEGORIE.map((k, i) => ({ k, l: L.filter(c => c.cat === i) })).filter(g => g.l.length);
  const tytul = 'Dla mediów: darmowe liczby, wykresy i ramki';
  const opis = `Darmowe liczby, wykresy i ramki na Twoją stronę: gotowe tematy, ${nk} i oferty z okolicy do wklejenia. Wystarczy podać źródło.`;
  const kaf = (id, ik, t, p) => `<a class="dmn-kaf" href="#${id}">${ikona(ik)}<span><b>${t}</b><small>${p}</small></span></a>`;
  const html = `<div class="dmn" id="dmn" data-cz="">
<h1>Dla mediów</h1>
<div class="dmn-wyb" id="wybor">
<p class="lead">Darmowe liczby, wykresy i ramki na Twoją stronę. Wystarczy podać źródło.</p>
<nav class="dmn-kafle" aria-label="Po co przyszedłeś?">
${kaf('tematy', 'chart-bar', 'Szukam tematu', 'Gotowe liczby i wykresy')}
${kaf('portal', 'map-pin', 'Mam portal lokalny', 'Ramka „Co robić w okolicy”')}
${kaf('kalkulator', 'calculator', 'Chcę kalkulator na stronę', `${nk} do wklejenia`)}
${kaf('pytanie', 'search', 'Potrzebuję liczby', 'Napisz, co mamy wyliczyć')}
</nav>
</div>
<section class="dmn-cz" id="tematy">${WR}
<h2>Gotowe tematy</h2>
<p>Liczby zmieniają się same, gdy zmieniają się ceny.</p>
<ul class="dmn-tl">
${M.tematy.replace(/<li class="dm-tem">/g, '<li>')}
</ul>
${(media.RR || []).length > 1 ? `<p class="rk-l"><a href="${baza}/raporty/">Wszystkie raporty →</a></p>` : ''}
<h3 class="s" id="kalendarz">Kalendarz zmian cen</h3>
<p>Najbliższe 60 dni. Tylko zmiany potwierdzone oficjalnie.</p>
${kalendarz(M.K, M.dataD, baza)}
<h3 class="s" id="wykresy">Wykresy do pobrania</h3>
<ul class="jl-lista">${M.wyk.join('')}</ul>
<p>Każdy wykres ma na dole podpis źródła. Wstaw go do artykułu bez zmian.</p>
</section>
<section class="dmn-cz" id="portal">${WR}
<h2 id="okolica">Co robić w okolicy – ramka na Twoją stronę</h2>
${portal(baza)}
</section>
<section class="dmn-cz" id="kalkulator">${WR}
<h2 id="wklej">Kalkulator na Twoją stronę</h2>
${kalkulator({ L, PM, grupy, baza })}
</section>
<section class="dmn-cz" id="pytanie">${WR}
<h2 id="zapytaj">Zapytaj o wyliczenie</h2>
<p>Napisz, jakiej liczby potrzebujesz do tekstu. Najciekawsze pytania liczymy i publikujemy.</p>
<form class="dmn-form" id="fwyl" novalidate><label for="twyl">Co mamy wyliczyć?</label><textarea id="twyl" maxlength="500" rows="4" placeholder="Np. ile rodzina 2+2 wyda na bilety miesięczne w Krakowie przez rok?"></textarea>
<input class="sr" tabindex="-1" autocomplete="off" id="wwyl" aria-hidden="true"><button class="cta" type="submit" id="bwyl">Wyślij pytanie</button>
<p class="pmsg" id="mwyl" role="status" aria-live="polite"></p><p class="pinf">Nie wpisuj danych osobowych.</p></form>
<p><b>Potrzebujesz odpowiedzi albo źródła ceny?</b> Napisz maila: <a href="mailto:${KONTAKT}">${KONTAKT}</a>.</p>
${SR.wylJs(media.zglUrl)}
</section>
<section class="dmn-zas" id="zasady" aria-labelledby="dmn-hz"><h2 id="dmn-hz">Zasady</h2>
<p><b>Za darmo. Podaj źródło. Bez prowizji.</b></p>
<details class="dmn-wiecej" id="cytowanie"><summary>Zasady cytowania i licencja</summary>
<ul class="jl-lista">
<li>Podpis: <b>„Źródło: Ile Naprawdę, ilenaprawde.pl”</b> i link do strony, z której są liczby.</li>
<li>Nasze wyliczenia (Indeks, raporty: zmiany w zł i %, rankingi, różnice) są na licencji <a href="${SR.LIC}" rel="license noopener" target="_blank">CC BY 4.0</a> – możesz je publikować, także komercyjnie.</li>
<li>Ceny sklepów, przewoźników i serwisów należą do nich. Cytuj je z nazwą źródła i datą, tak jak na naszej stronie. Nie ma ich w plikach do pobrania.</li>
<li>Ramki i kalkulatory są za darmo, także na stronach komercyjnych. Zostaw link „Sprawdź więcej na ilenaprawde.pl” i podpis pod ramką.</li>
<li>Ramki są bez reklam i ciasteczek. Liczymy tylko anonimowo, ile razy ramka się wyświetliła i na jakiej stronie (sama nazwa strony) – nie to, co ktoś wpisuje.</li>
</ul></details>
<p id="skad"><a class="lk" href="${baza}/jak-liczymy/">Skąd mamy liczby i jak liczymy →</a></p></section>
</div>
${JS}`;
  const url = ORIGIN + '/dla-mediow/';
  const ld = { '@context': 'https://schema.org', '@graph': [
    { '@type': 'WebPage', '@id': url, url, name: tytul, description: opis, inLanguage: 'pl-PL', publisher: { '@type': 'Organization', '@id': ORIGIN + '/#org', name: 'Ile Naprawdę', url: ORIGIN + '/' } },
    { '@type': 'BreadcrumbList', itemListElement: [{ '@type': 'ListItem', position: 1, name: 'Start', item: ORIGIN + '/' }, { '@type': 'ListItem', position: 2, name: 'Dla mediów', item: url }] }] };
  return { tytul, opis, html, ld };
}
module.exports = { WL, CZESCI, KOTWICE, strona };
