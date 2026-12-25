// Ile Naprawdę – N364: dział „Raporty” – własne raporty dla mediów (/raporty/ = lista, /raporty/<id>/ = raport). Używa zbuduj.js.
// Dane: dane/raporty/<id>-strona.json – ZAMROŻONE wydanie (fabryka silnik/raport_bilety.py; z cenami przewoźników i źródłami – do budowy,
// NIE na licencji CC BY, robots.txt Disallow), dane/raporty/<id>.csv/.json = do pobrania (CC BY 4.0: TYLKO nasze wyliczenia – N330),
// img/raporty/<id>.svg/.png = wykres z podpisem źródła. Pierwszy raport: bilet miesięczny w 30 miastach (styczeń 2027).
// Kotwica miasta #<slug> (np. #rybnik) = wiersz w tabeli (podświetlony :target) – do linków w mailach do portali lokalnych.
'use strict';
const fs = require('fs');
const { ikona } = require('./strony_n214.js');

const esc = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const MIES = ['stycznia', 'lutego', 'marca', 'kwietnia', 'maja', 'czerwca', 'lipca', 'sierpnia', 'września', 'października', 'listopada', 'grudnia'];
const dataD = iso => `${+iso.slice(8, 10)} ${MIES[+iso.slice(5, 7) - 1]} ${iso.slice(0, 4)}`;
const dm = iso => `${iso.slice(8, 10)}.${iso.slice(5, 7)}.${iso.slice(0, 4)}`;
const zl = x => { const v = Math.round(Math.abs(x) * 100 + 1e-9) / 100; let t = Number.isInteger(v) ? String(v) : v.toFixed(2).replace('.', ',');
  const [c, g] = t.split(','); t = (c.length > 3 ? c.slice(0, -3) + '\u00a0' + c.slice(-3) : c) + (g ? ',' + g : ''); return t + '\u00a0zł'; };
const okres = R => { const a = R.ceny_od, b = R.ceny_do; return a === b ? dm(b) : a.slice(0, 7) === b.slice(0, 7) ? `${+a.slice(8, 10)}–${dm(b)}` : `${dm(a)}–${dm(b)}`; };
const LIC = 'https://creativecommons.org/licenses/by/4.0/deed.pl';
const LIC_ZDANIE = 'Nasze wyliczenia – CC BY 4.0. Ceny biletów należą do przewoźników i organizatorów komunikacji – podajemy je tylko tu, z nazwą źródła.';

// wszystkie raporty z dysku (najnowsze pierwsze)
function wczytaj() {
  let pl = [];
  try { pl = fs.readdirSync('dane/raporty').filter(f => /-strona\.json$/.test(f)); } catch (e) { return []; }
  return pl.map(f => { try { return JSON.parse(fs.readFileSync('dane/raporty/' + f, 'utf8')); } catch (e) { console.log('UWAGA: zły plik raportu ' + f); return null; } })
    .filter(R => R && R.id && R.miasta && R.miasta.length).sort((a, b) => b.opublikowano.localeCompare(a.opublikowano) || b.id.localeCompare(a.id));
}

const adres = R => `/raporty/${R.id}/`;
const opisSeo = R => { const L = R.liczby, a = R.miasta[0], b = R.miasta[R.miasta.length - 1];
  return `Bilet miesięczny od ${zl(L.min)} ${a.w} do ${zl(L.max)} ${b.w}. Ranking ${L.miast} miast na ${R.wydanie}: cena dla mieszkańca, zmiany od stycznia, źródła, dane.`.replace(/\u00a0/g, ' '); };

// najważniejsze liczby (też „Gotowe tematy” na /dla-mediow/)
function liczby(R) {
  const L = R.liczby, M = R.miasta, a = M[0], b = M[M.length - 1], out = [];
  out.push(`Najtaniej ${a.w}: ${zl(a.cena)}, najdrożej ${b.w}: ${zl(b.cena)} – to ${zl(L.roznica_rok)} różnicy w roku.`);
  out.push(`Średnio w ${L.miast} miastach: ${zl(L.srednia)} miesięcznie.`);
  if (L.naj_mieszkaniec) out.push(`Cenę dla mieszkańca ma ${L.z_cena_mieszkanca} z ${L.miast} miast. Najwięcej zostaje ${L.naj_mieszkaniec.w}: ${zl(L.naj_mieszkaniec.oszcz_rok)} w roku.`);
  const Z = M.filter(x => x.zmiana);
  out.push(Z.length ? `W styczniu 2027 r. zdrożeje bilet ${Z.map(x => `${x.w} (od ${+x.zmiana.od.slice(8, 10)} stycznia ${zl(x.zmiana.cena)} zamiast ${zl(x.cena)})`).join(', ')}. W pozostałych miastach nie ma zapowiedzi zmiany.` : 'W żadnym z miast nie ma zapowiedzi zmiany ceny od stycznia.');
  return out;
}

// wykres na stronie: słupki w HTML (czytelne na telefonie); ten sam ranking co plik SVG/PNG do pobrania
function slupki(R) {
  const M = R.miasta, mx = R.liczby.max, pr = v => (v / mx * 100).toFixed(1) + '%';
  return `<ol class="rp-sl" aria-label="Ranking: normalny bilet miesięczny, od najtańszego">${M.map(x => `<li><span class="rp-sn">${x.miejsce}. ${esc(x.miasto)}</span><span class="rp-sb"><i class="${x.miejsce === 1 ? 'min' : x.cena === mx ? 'max' : ''}" style="width:${pr(x.cena)}"></i>${x.mieszkaniec ? `<em style="left:${pr(x.mieszkaniec.cena)}" title="dla mieszkańca ${zl(x.mieszkaniec.cena)}"></em>` : ''}</span><b>${zl(x.cena)}</b></li>`).join('')}</ol>`;
}

// opis miasta (bilet, źródło, data, mieszkaniec, zmiana) – te same zdania w dawnym i nowym układzie (N412)
function opisMiasta(x, R) {
  const m = x.mieszkaniec, z = x.zmiana;
  const st = z ? `<b>${zl(z.cena)}</b> od ${dataD(z.od)} (+${zl(z.roznica)}, ${zl(z.rok)} więcej w roku). <small>Źródło: <a href="${esc(z.url)}" rel="noopener" target="_blank">${esc(z.zr)}</a></small>`
    : x.zaprzeczenie ? `Nie ma decyzji o zmianie – miasto zaprzecza doniesieniom o podwyżce od stycznia. <small>Źródło: <a href="${esc(x.zaprzeczenie.url)}" rel="noopener" target="_blank">${esc(x.zaprzeczenie.zr)}</a></small>`
    : 'Nie ma zapowiedzi zmiany.';
  const mi = m ? `<p class="rp-m">Dla mieszkańca: <b>${zl(m.cena)}</b> – ${zl(m.oszcz_rok)} mniej w roku.<small>${esc(m.bilet)} · <a href="${esc(m.url)}" rel="noopener" target="_blank">${esc(m.zrodlo)}</a>, ${dm(m.data)}${m.pozniej ? ` · od ${dataD(m.pozniej.od)}: ${zl(m.pozniej.cena)} (<a href="${esc(m.pozniej.url)}" rel="noopener" target="_blank">krakow.pl</a>)` : ''}</small></p>` : '';
  return `<p class="rp-d">${x.do_najtanszego ? `${zl(x.do_najtanszego_rok)} w roku więcej niż ${esc(R.miasta[0].w)}.` : 'Najtańszy bilet w zestawieniu.'}<small>${esc(x.przewoznik)}: ${esc(x.bilet)} · <a href="${esc(x.url)}" rel="noopener" target="_blank">${esc(x.zrodlo)}</a>, ${dm(x.data)}${x.uwaga ? ' – ' + esc(x.uwaga) : ''}</small></p>
${mi}<p class="rp-z">Od stycznia 2027: ${st}</p>`;
}
const wiersz = (x, R) => `<li class="rp-w" id="${x.slug}"><div class="rp-g"><span class="rp-n">${x.miejsce}.</span><h3 class="rp-c">${esc(x.miasto)}</h3><span class="rp-k">${zl(x.cena)}</span></div>
${opisMiasta(x, R)}</li>`;

const CSS = `<style>.rp-s{margin:6px 0 0;font-size:14px;color:var(--mut,#666);line-height:1.45}.rp-s a{color:var(--akc)}.rp-l{list-style:none;margin:0;padding:0}.rp-w{border-top:1px solid var(--linia,#e5e0d5);padding:10px 4px;scroll-margin-top:110px}.rp-w:target{background:#fff6d6;border-radius:10px}
.rp-g{display:flex;align-items:baseline;gap:8px}.rp-n{min-width:2.2em;font-weight:700;color:var(--mut,#666)}.rp-c{margin:0;font-size:18px;flex:1}.rp-k{font-size:20px;font-weight:800;white-space:nowrap}
.rp-d,.rp-m,.rp-z{margin:4px 0 0 2.6em;font-size:16px}.rp-d small,.rp-m small,.rp-z small{display:block;font-size:13px;color:var(--mut,#666);margin-top:2px}
.rp-sl{list-style:none;margin:8px 0 0;padding:0}.rp-sl li{display:grid;grid-template-columns:8.4em 1fr 5em;align-items:center;gap:6px;min-height:26px;font-size:14px}.rp-sn{white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.rp-sl b{text-align:right;font-size:14px;white-space:nowrap}.rp-sb{position:relative;height:14px}.rp-sb i{position:absolute;left:0;top:0;bottom:0;border-radius:3px;background:#5c6bc0}.rp-sb i.min{background:#2e7d32}.rp-sb i.max{background:#c62828}.rp-sb em{position:absolute;top:-3px;bottom:-3px;width:3px;margin-left:-1px;background:#ff8f00}.rp-lz{margin:8px 0 0;padding-left:20px}.rp-lz li{margin:0 0 6px;font-size:16px}
.rp-arch{list-style:none;margin:0;padding:0}.rp-arch li{border-top:1px solid var(--linia,#e5e0d5);padding:10px 0}.rp-arch a{font-weight:700;font-size:17px}.rp-arch small{display:block;font-size:14px;color:var(--mut,#666)}</style>`;

// link „Wszystkie raporty” dopiero od 2 raportów (decyzja Pawła 25.12.2026)
const ileRaportow = () => require('fs').readdirSync(require('path').join(__dirname, 'dane', 'raporty')).filter(f => f.endsWith('-strona.json')).length;
// N412: kawałki wspólne dla dawnego układu (tresc) i nowego (strony_porzadek.js) – jedna treść w jednym miejscu
function kawalki(R, baza) {
  const L = R.liczby, M = R.miasta;
  const Z = M.filter(x => x.zmiana), P = M.filter(x => x.mieszkaniec && x.mieszkaniec.pozniej), N = M.filter(x => x.zaprzeczenie);
  return {
    uwaga: `<p class="small rp-s">Ceny z ${okres(R)}. Pomarańczowa kreska – cena dla mieszkańca (karta miejska, PIT albo meldunek w mieście). Ten wykres z podpisem źródła: <a href="/img/raporty/${R.id}.png" download>PNG</a> · <a href="/img/raporty/${R.id}.svg" download>SVG</a>.</p>`,
    zmiany: `<ul class="jl-lista">${Z.map(x => `<li><b>${esc(x.miasto)}</b>: od ${dataD(x.zmiana.od)} ${esc(x.bilet.split(' – ')[0])} – ${zl(x.zmiana.cena)} zamiast ${zl(x.cena)} (+${String(x.zmiana.proc).replace('.', ',')}%). <a href="${esc(x.zmiana.url)}" rel="noopener" target="_blank">Komunikat organizatora</a>.</li>`).join('')}
${P.map(x => `<li><b>${esc(x.miasto)}</b>: w styczniu bilet miesięczny bez zmian. Bilet dla mieszkańca potanieje dopiero od ${dataD(x.mieszkaniec.pozniej.od)}: ${zl(x.mieszkaniec.pozniej.cena)} zamiast ${zl(x.mieszkaniec.cena)}. <a href="${esc(x.mieszkaniec.pozniej.url)}" rel="noopener" target="_blank">Komunikat miasta</a>.</li>`).join('')}
${N.map(x => `<li><b>${esc(x.miasto)}</b>: miasto zaprzecza doniesieniom o podwyżce od stycznia – nie ma takiej decyzji. <a href="${esc(x.zaprzeczenie.url)}" rel="noopener" target="_blank">Komunikat miasta</a>.</li>`).join('')}
<li>W pozostałych ${M.length - Z.length - P.length - N.length} miastach na stronach przewoźnika i miasta nie ma zapowiedzi zmiany ceny biletu miesięcznego.</li></ul>
<p class="small rp-s">${esc(R.badanie.opis)} Gdy nowa cena wejdzie, automat zobaczy ją w cenniku – nowe ceny są na <a href="${baza}/ceny/transport/">Ceny dziś: dostawa i bilety</a>.</p>`,
    metoda: `<ul class="jl-lista">
<li>W każdym mieście ten sam rodzaj biletu: normalny (bez ulgi), miesięczny albo 30-dniowy, na wszystkie linie w granicach miasta (pierwsza, miejska strefa). Zwykle imienny, na kartę miejską albo w aplikacji – dokładny opis jest przy każdym mieście.</li>
<li>Bilet na miesiąc kalendarzowy i bilet 30-dniowy traktujemy tak samo. Przy każdym mieście jest napisane, który to bilet.</li>
<li>Cena dla mieszkańca (${L.z_cena_mieszkanca} miast) to zwykły bilet z kartą miejską – za meldunek albo podatek PIT płacony w mieście, nie ulga dla wybranych grup. W Warszawie i Lublinie obejmuje strefy 1 i 2, więc jest szerszy niż bilet dla każdego.</li>
<li>Ceny odczytuje automat z oficjalnych cenników przewoźników i organizatorów komunikacji, co tydzień. Nowa cena liczy się dopiero po 2 zgodnych odczytach. <a href="${baza}/jak-liczymy/">Jak liczymy</a>.</li>
<li>Różnica „w roku” = różnica miesięczna × 12. Raport jest zamrożony z dniem publikacji – aktualne ceny są na <a href="${baza}/ceny/transport/">Ceny dziś</a>. To nie jest porada.</li>
</ul>`,
    pliki: `<p class="rk-l ix-dl"><a href="/dane/raporty/${R.id}.csv" download>${ikona('download', 'tik m')}Dane (CSV)</a><a href="/dane/raporty/${R.id}.json" download>${ikona('download', 'tik m')}Plik JSON</a><a href="/img/raporty/${R.id}.png" download>${ikona('download', 'tik m')}Wykres (PNG)</a><a href="/img/raporty/${R.id}.svg" download>${ikona('download', 'tik m')}Wykres (SVG)</a></p>
<p class="pyt rk-st"><b>${LIC_ZDANIE}</b> W plikach: miejsce w rankingu, różnica do najtańszego miasta i do średniej (zł miesięcznie i w roku), oszczędność z biletem dla mieszkańca w roku i zmiana w styczniu. Licencja <a href="${LIC}" rel="license noopener" target="_blank">CC BY 4.0</a> – możesz te liczby kopiować i publikować, także komercyjnie, jeśli podasz źródło: „Ile Naprawdę, ilenaprawde.pl”. Wykres ma podpis źródła – można go wstawić do artykułu.</p>`,
    nav: `<p class="rk-l cz-nav">${ileRaportow() > 1 ? `<a href="${baza}/raporty/">${ikona('checklist', 'tik m')}Wszystkie raporty</a>` : ''}<a href="${baza}/dla-mediow/">${ikona('share', 'tik m')}Dla mediów</a><a href="${baza}/ceny/transport/">${ikona('bus', 'tik m')}Bilety dziś</a></p>`,
  };
}
function tresc(R, baza, okr) {
  const M = R.miasta, U = adres(R), C = kawalki(R, baza);
  return `${CSS}
<section class="card rk-glowa">${okr}<p class="cz-data small">Raport Ile Naprawdę · ${esc(R.wydanie)} · opublikowany ${dataD(R.opublikowano)}</p><h1>${esc(R.h1)}</h1>
<p class="pyt">${esc(R.zdanie)}</p></section>
<section class="card" aria-labelledby="rph1"><h2 id="rph1">Najważniejsze liczby</h2>
<ul class="rp-lz">${liczby(R).map(t => `<li>${esc(t)}</li>`).join('')}</ul></section>
<section class="card" aria-labelledby="rph2"><h2 id="rph2">Ranking: od najtańszego</h2>
${slupki(R)}
${C.uwaga}</section>
<section class="card" aria-labelledby="rph3"><h2 id="rph3">Wszystkie miasta</h2>
<p class="small rp-s">Przy każdym mieście: jaki to bilet, źródło ceny i dzień odczytu.</p>
<ol class="rp-l">
${M.map(x => wiersz(x, R)).join('\n')}
</ol></section>
<section class="card" aria-labelledby="rph4"><h2 id="rph4">Co się zmieni od stycznia 2027?</h2>
${C.zmiany}</section>
<section class="card" aria-labelledby="rph5"><h2 id="rph5">Jak porównujemy</h2>
${C.metoda}</section>
<section class="card" aria-labelledby="rph6"><h2 id="rph6">Pobierz dane i wykres</h2>
${C.pliki}
<p class="small rp-s">Stały adres raportu: <a href="${baza}${U}">ilenaprawde.pl${U}</a>. Link do miasta: dopisz <b>#</b> i nazwę bez polskich znaków, np. <a href="${baza}${U}#${M[0].slug}">${U}#${M[0].slug}</a>.</p>
${C.nav}</section>`;
}

function ld(R, ORIGIN) {
  const url = ORIGIN + adres(R), plik = (encodingFormat, name, contentUrl) => ({ '@type': 'DataDownload', name, encodingFormat, contentUrl, license: LIC });
  return { '@type': 'Dataset', name: R.tytul, description: R.zdanie.replace(/\u00a0/g, ' ') + ' Ranking normalnego biletu miesięcznego w ' + R.liczby.miast + ' miastach, cena dla mieszkańca i zmiany od stycznia 2027 r. Pliki zawierają nasze wyliczenia (miejsce, różnice w zł), bez cen przewoźników.',
    url, inLanguage: 'pl', isAccessibleForFree: true, license: LIC,
    creator: { '@type': 'Organization', '@id': ORIGIN + '/#org', name: 'Ile Naprawdę', url: ORIGIN + '/' }, publisher: { '@id': ORIGIN + '/#org' },
    datePublished: R.opublikowano, dateModified: R.opublikowano, temporalCoverage: `${R.ceny_od}/${R.ceny_do}`, spatialCoverage: { '@type': 'Place', name: 'Polska' },
    keywords: ['bilet miesięczny', 'komunikacja miejska', 'ceny biletów', 'koszty życia', 'Polska'],
    variableMeasured: ['miejsce w rankingu', 'różnica do najtańszego miasta w zł', 'różnica do średniej w zł', 'oszczędność z biletem dla mieszkańca w zł rocznie', 'zmiana ceny w styczniu 2027 w zł i %'],
    measurementTechnique: 'Ceny odczytywane automatycznie z oficjalnych cenników przewoźników i organizatorów komunikacji (co tydzień, nowa cena po 2 zgodnych odczytach); zapowiedzi zmian sprawdzone na oficjalnych stronach. Metoda: ' + url + '#rph5',
    distribution: [plik('text/csv', 'Ranking i różnice (CSV)', `${ORIGIN}/dane/raporty/${R.id}.csv`), plik('application/json', 'Ranking i różnice (JSON)', `${ORIGIN}/dane/raporty/${R.id}.json`)] };
}

function lista(RR, baza, okr) {
  return `${CSS}
<section class="card rk-glowa">${okr}<h1>Raporty Ile Naprawdę</h1>
<p class="pyt">Co miesiąc jeden temat w liczbach: ceny z oficjalnych źródeł, ranking miast albo sklepów, dane do pobrania. Dla dziennikarzy i każdego, kto chce porównać.</p></section>
<section class="card" aria-labelledby="rpa"><h2 id="rpa">Wszystkie raporty</h2>
<ol class="rp-arch">${RR.map(R => `<li><a href="${baza}${adres(R)}">${esc(R.tytul)}</a><small>${esc(R.zdanie)} Opublikowany ${dataD(R.opublikowano)}.</small></li>`).join('')}</ol>
<p class="rk-l cz-nav"><a href="${baza}/dla-mediow/">${ikona('share', 'tik m')}Dla mediów</a><a href="${baza}/indeks/">${ikona('chart-bar', 'tik m')}Indeks cen</a></p></section>`;
}

// ---------- N364: sekcje na /dla-mediow/ (generowane z danych przy budowie – bez ręcznego wpisywania) ----------
// Indeks: samodzielny plik SVG wykresu wydania (kolory zamiast klas CSS + tytuł i podpis źródła) – img/wykresy/indeks-RRRR-MM.svg
function indeksSvg(W, SIX) {
  const wn = SIX.wykres(W);
  if (!wn) return '';
  const m = /viewBox="0 0 (\d+) (\d+)"/.exec(wn), w = +m[1], h = +m[2];
  const srodek = wn.replace(/^<svg[^>]*>/, '').replace(/<\/svg>$/, '').replace(/<title[\s\S]*?<\/title>/, '')
    .replace(/<rect class="dn"/g, '<rect fill="#2e7d32"').replace(/<rect class="up"/g, '<rect fill="#c62828"').replace(/<circle class="eq"/g, '<circle fill="#888"')
    .replace(/<text class="dn"/g, '<text fill="#2e7d32" font-weight="700"').replace(/<text class="up"/g, '<text fill="#c62828" font-weight="700"').replace(/<text class="eq"/g, '<text fill="#666"')
    .replace(/class="os"/g, 'stroke="#999"');
  const H = h + 78;
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 -44 ${w} ${H}" width="${w * 3}" height="${H * 3}" font-family="DejaVu Sans, Arial, sans-serif" font-size="11">
<rect x="0" y="-44" width="${w}" height="${H}" fill="#fffdf7"/>
<text x="6" y="-26" font-size="13" font-weight="700" fill="#1a1a1a">Indeks Ile Naprawdę – ${esc(SIX.nazwaPelna(W))}</text>
<text x="6" y="-10" font-size="10" fill="#444">Zmiana cen w ${esc(SIX.okrD(W))}, w procentach</text>
${srodek}
<text x="6" y="${h + 18}" font-size="10" fill="#444">Źródło: Ile Naprawdę, ilenaprawde.pl/indeks/${W.miesiac}/</text>
</svg>
`;
}

// wysyłka „Zapytaj o wyliczenie” – jeden skrypt dla obu układów /dla-mediow/
const wylJs = zglUrl => `<script>(function(){var f=document.getElementById('fwyl');if(!f)return;var t=document.getElementById('twyl'),m=document.getElementById('mwyl'),b=document.getElementById('bwyl'),t0=Date.now();
f.addEventListener('submit',function(e){e.preventDefault();var x=t.value.trim();if(!x){m.textContent='Napisz, co mamy wyliczyć.';m.className='pmsg zle';t.focus();return}
b.disabled=true;m.className='pmsg';m.textContent='Wysyłam…';
fetch('${zglUrl}',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({rodzaj:'pomysl',tekst:x.slice(0,500),id:'dla-mediow',strona:location.origin+location.pathname,www:document.getElementById('wwyl').value,ms:Date.now()-t0})})
.then(function(r){return r.json().catch(function(){return{ok:false}})}).then(function(j){m.textContent=j.ok?'Dzięki! Pytanie dotarło.':(j.tekst||'Nie udało się wysłać.');m.className='pmsg '+(j.ok?'ok':'zle');if(j.ok)t.value='';b.disabled=false})
.catch(function(){m.textContent='Nie udało się wysłać. Sprawdź internet i spróbuj jeszcze raz.';m.className='pmsg zle';b.disabled=false})})})()</script>`;
// Gotowe tematy (3–6), kalendarz zmian (60 dni), wykresy do pobrania, zasady cytowania, „Zapytaj o wyliczenie” (Worker /zgloszenie, rodzaj pomysl, id dla-mediow)
function mediaSekcje({ RR = [], IX = null, SIX = null, IX_SVG = null, topZm = [], ZMIANY = [], dzis, baza = '', zglUrl, ikona: ik, czesci = false }) {
  const T = [];
  const R = RR[0];
  if (R) T.push({ ik: 'bus', t: R.tytul, zd: liczby(R).slice(0, 2).join(' '), u: adres(R), l: 'Raport z tabelą, wykresem i danymi' });
  if (IX && SIX) T.push({ ik: 'chart-bar', t: `Indeks cen: co podrożało w ${SIX.okrK(IX)}?`, zd: SIX.zdanie(IX), u: `/indeks/${IX.miesiac}/`, l: 'Indeks z danymi CSV' });
  if (topZm.length) T.push({ ik: 'trending-up', t: 'Co zmieniło się w cenach w tym tygodniu?', zd: topZm.slice(0, 2).map(t => t.zd).join(' ') + (topZm.slice(0, 2).some(t => /^koszyk-/.test(t.id)) ? ' Ceny zakupów z konkretnego sklepu, nie średnia dla Polski.' : ''), u: '/ceny/', l: 'Ceny dziś' });
  const Zr = ZMIANY.filter(Z => dzis <= `${Z.rok}-01-31` && Z.W).pop();
  if (Zr) T.push({ ik: 'calendar', t: `Co drożeje od stycznia ${Zr.rok}?`, zd: Zr.W.sumaZd + ' ' + Zr.pozycje.filter(p => p.grupa !== 'kazdy' && p.kw > 0 && p.top).slice(0, 1).map(p => p.zd.replace('{kw}', zl(p.kw))).join(''), u: Zr.adres, l: 'Lista zmian ze źródłami' });
  // r = kwota w skali roku – kolejność „najważniejszych” w nowym układzie (N411)
  const tematy = T.slice(0, 6).map(x => `<li class="dm-tem"><h3>${ik(x.ik)}${esc(x.t)}</h3><p>${esc(x.zd)}</p><p class="rk-l"><a href="${baza}${x.u}">${esc(x.l)} →</a></p></li>`).join('\n');
  // kalendarz zmian: najbliższe 60 dni – tylko z danych o zmianach z datą (dane/zmiany_RRRR.json, raporty); nic nie dopisujemy ręcznie
  const do60 = new Date(Date.parse(dzis + 'T12:00:00Z') + 60 * 864e5).toISOString().slice(0, 10);
  const K = [];
  ZMIANY.forEach(Z => { Z.pozycje.filter(p => p.kw && !p.raport).forEach(p => { const d = p.od || `${Z.rok}-01-01`; if (d >= dzis && d <= do60) K.push({ d, t: p.zd.replace('{kw}', zl(p.kw)), u: Z.adres + '#z-' + p.id, n: 'Źródło i wyliczenie', r: p.okres === 'miesiąc' ? p.kw * 12 : p.kw }); }); });
  RR.forEach(Rp => Rp.miasta.forEach(x => {
    if (x.zmiana && x.zmiana.od >= dzis && x.zmiana.od <= do60) K.push({ d: x.zmiana.od, t: `Bilet miesięczny ${x.w}: ${zl(x.zmiana.cena)} zamiast ${zl(x.cena)}.`, u: adres(Rp) + '#' + x.slug, n: 'Źródło w raporcie', r: Math.abs(x.zmiana.cena - x.cena) * 12 });
    const p = x.mieszkaniec && x.mieszkaniec.pozniej; if (p && p.od >= dzis && p.od <= do60) K.push({ d: p.od, t: `Bilet dla mieszkańca ${x.w}: ${zl(p.cena)} zamiast ${zl(x.mieszkaniec.cena)}.`, u: adres(Rp) + '#' + x.slug, n: 'Źródło w raporcie', r: Math.abs(p.cena - x.mieszkaniec.cena) * 12 });
  }));
  K.sort((a, b) => a.d.localeCompare(b.d));
  const dni = [...new Set(K.map(k => k.d))];
  const kal = K.length ? `<ol class="dm-kal">${dni.map(d => `<li><b>Od ${dataD(d)}:</b><ul>${K.filter(k => k.d === d).map(k => `<li>${esc(k.t)} <a href="${baza}${k.u}">${esc(k.n)} →</a></li>`).join('')}</ul></li>`).join('')}</ol>`
    : '<p>W najbliższych 60 dniach nie mamy potwierdzonych zmian cen z datą.</p>';
  const wyk = [];
  RR.forEach(Rp => wyk.push(`<li>${esc(Rp.tytul)}: <a href="/img/raporty/${Rp.id}.png" download>PNG</a> · <a href="/img/raporty/${Rp.id}.svg" download>SVG</a> · <a href="${baza}${adres(Rp)}">raport</a></li>`));
  if (IX && IX_SVG) wyk.push(`<li>Indeks cen – ${esc(SIX.nazwaPelna(IX))}: <a href="${IX_SVG}" download>SVG</a> · <a href="${baza}/indeks/${IX.miesiac}/">indeks</a></li>`);
  else wyk.push('<li>Wykres Indeksu cen pojawi się tu sam z pierwszym pełnym wydaniem (1. dnia miesiąca).</li>');
  if (czesci) return { tematy, K, wyk, dataD };   // N411: nowy układ /dla-mediow/ (strony_media.js) – te same dane
  return `<style>.dm-tl{list-style:none;margin:0;padding:0}.dm-tem{border-top:1px solid var(--linia,#e5e0d5);padding:10px 0}.dm-tem h3{margin:0 0 4px;font-size:18px;display:flex;gap:8px;align-items:center;text-transform:none;letter-spacing:0;color:var(--tekst,#1a1a1a)}.dm-tem p{margin:4px 0;font-size:16px}
.dm-kal{padding-left:20px}.dm-kal li{margin:0 0 8px;font-size:16px}.dm-kal ul{padding-left:18px;margin:6px 0 0}</style>
<h2 id="tematy">Gotowe tematy</h2>
<p class="small">Liczby z naszych danych – zmieniają się same, gdy zmieniają się ceny. Cytuj z podaniem źródła (zasady niżej).</p>
<ul class="dm-tl">
${tematy}
</ul>
<p><a href="${baza}/raporty/">Wszystkie raporty →</a></p>
<h2 id="kalendarz">Kalendarz zmian cen</h2>
<p class="small">Najbliższe 60 dni: zmiany potwierdzone oficjalnym dokumentem albo komunikatem, z datą.</p>
${kal}
<h2 id="wykresy">Wykresy do pobrania</h2>
<ul class="jl-lista">${wyk.join('')}</ul>
<p class="small">Każdy wykres ma na dole podpis źródła. Możesz go wstawić do artykułu bez zmian.</p>
<h2 id="cytowanie">Zasady cytowania</h2>
<ul class="jl-lista">
<li>Podpis: <b>„Źródło: Ile Naprawdę, ilenaprawde.pl”</b> i link do strony, z której są liczby.</li>
<li>Nasze wyliczenia (Indeks, raporty: zmiany w zł i %, rankingi, różnice) są na licencji <a href="${LIC}" rel="license noopener" target="_blank">CC BY 4.0</a> – możesz je publikować, także komercyjnie.</li>
<li>Ceny sklepów, przewoźników i serwisów należą do nich. Cytuj je z nazwą źródła i datą, tak jak na naszej stronie. Nie ma ich w plikach do pobrania.</li>
</ul>
<h2 id="zapytaj">Zapytaj o wyliczenie</h2>
<p>Potrzebujesz liczby do tekstu, której nie ma na stronie? Napisz, co mamy sprawdzić. Najciekawsze pytania liczymy i publikujemy.</p>
<form id="fwyl" novalidate><label for="twyl">Co mamy wyliczyć?</label><textarea id="twyl" maxlength="500" rows="3" placeholder="Np. ile rodzina 2+2 wyda na bilety miesięczne w Krakowie przez rok?"></textarea>
<input class="sr" tabindex="-1" autocomplete="off" id="wwyl" aria-hidden="true"><button class="cta" type="submit" id="bwyl">Wyślij pytanie</button>
<p class="pmsg" id="mwyl" role="status" aria-live="polite"></p><p class="pinf">Nie wpisuj danych osobowych. Jeśli potrzebujesz odpowiedzi, napisz też maila (kontakt niżej).</p></form>
${wylJs(zglUrl)}
`;
}

module.exports = { CSS, esc, opisMiasta, kawalki, wczytaj, adres, opisSeo, liczby, tresc, ld, lista, LIC_ZDANIE, zl, dataD, indeksSvg, mediaSekcje, wylJs, LIC };
