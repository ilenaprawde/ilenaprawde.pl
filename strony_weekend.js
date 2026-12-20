// N339 (decyzja właściciela 16.12.2026): „Na weekend w Twoim województwie” – /weekend/ (wybór województwa) i /weekend/<woj>/ (16 stron),
// zakładka „Na weekend” obok „Okazje” na /okazje/. Dane: dane/weekend.json – zapisuje automat fabryki (silnik/weekend.py, czwartek ok. 10–12),
// ręcznie nie edytuj. Karty minionego weekendu znikają same (przy budowie i w przeglądarce); karta z błędnymi danymi jest POMIJANA (budowa strony
// nigdy nie pada przez dane weekendu – kontrola: node strony_weekend.js --sprawdz dane/weekend.json, krok w fabryce przed zapisem).
// Trzy rodzaje kart (uczciwe, bez fikcyjnych oszczędności): Za darmo · Taniej niż zwykle · Niedroga atrakcja. Cena przed opisem.
// N371: karta `bg: true` (+ `dop`, np. „codziennie”) = miejsce stałe bez godzin na stronie organizatora → „Godziny i ewentualne zamknięcia sprawdź przed wyjściem”.
// N368: karta `reczna: true` = strona organizatora blokuje automaty – sprawdził właściciel (zrd = data potwierdzenia) → „sprawdzone ręcznie DD.MM”.
'use strict';

const WOJ = [['dolnośląskie', 'dolnoslaskie'], ['kujawsko-pomorskie', 'kujawsko-pomorskie'], ['lubelskie', 'lubelskie'], ['lubuskie', 'lubuskie'],
  ['łódzkie', 'lodzkie'], ['małopolskie', 'malopolskie'], ['mazowieckie', 'mazowieckie'], ['opolskie', 'opolskie'], ['podkarpackie', 'podkarpackie'],
  ['podlaskie', 'podlaskie'], ['pomorskie', 'pomorskie'], ['śląskie', 'slaskie'], ['świętokrzyskie', 'swietokrzyskie'],
  ['warmińsko-mazurskie', 'warminsko-mazurskie'], ['wielkopolskie', 'wielkopolskie'], ['zachodniopomorskie', 'zachodniopomorskie']];
// miasta, z których zbieramy propozycje (fabryka: silnik/weekend_zrodla.json → miasta) – do wyszukiwarki i opisu strony województwa
const MIASTA = { dolnoslaskie: ['Wrocław', 'Wałbrzych'], 'kujawsko-pomorskie': ['Bydgoszcz', 'Toruń'], lubelskie: ['Lublin', 'Zamość'], lubuskie: ['Zielona Góra', 'Gorzów Wielkopolski'],
  lodzkie: ['Łódź', 'Piotrków Trybunalski'], malopolskie: ['Kraków', 'Tarnów'], mazowieckie: ['Warszawa', 'Radom'], opolskie: ['Opole', 'Kędzierzyn-Koźle'],
  podkarpackie: ['Rzeszów', 'Przemyśl'], podlaskie: ['Białystok', 'Suwałki'], pomorskie: ['Gdańsk', 'Gdynia'], slaskie: ['Katowice', 'Częstochowa'],
  swietokrzyskie: ['Kielce', 'Ostrowiec Świętokrzyski'], 'warminsko-mazurskie': ['Olsztyn', 'Elbląg'], wielkopolskie: ['Poznań', 'Kalisz'], zachodniopomorskie: ['Szczecin', 'Koszalin'] };
// N370: od 20.12.2026 lista miast przychodzi z danych (dane/weekend.json → miasta: {woj: {m: miasta, g: gminy podmiejskie}}); MIASTA = zapas
let MIASTA_D = null;
function miastaWoj(s) {   // -> {m: [...], g: [...]}
  if (MIASTA_D === null) { try { const D = JSON.parse(require('fs').readFileSync('dane/weekend.json', 'utf8')); MIASTA_D = D && D.miasta && typeof D.miasta === 'object' ? D.miasta : {}; } catch (e) { MIASTA_D = {}; } }
  const x = MIASTA_D[s], ok = a => Array.isArray(a) ? a.filter(v => typeof v === 'string' && v.length <= 60) : [];
  return x && ok(x.m).length ? { m: ok(x.m), g: ok(x.g) } : { m: MIASTA[s] || [], g: [] };
}
const miastaTekst = s => { const x = miastaWoj(s); return x.m.join(', ') + (x.g.length ? `; gminy podmiejskie: ${x.g.join(', ')}` : ''); };
// N370 (decyzja Pawła 20.12.2026): „Znasz darmowe albo tanie miejsce na weekend? Daj znać” – zwinięty formularz pod listą kart;
// Worker POST /zgloszenie (rodzaj miejsce: woj, miasto, nazwa, link albo opis) → stan/zgloszenia.json + 📨 Od ludzi. Bez imienia, maila i cookies.
function zglosMiejsce(s, h) {
  const { esc } = h, url = esc(h.zglUrl || 'https://ilenaprawde-bot.ilenaprawde.workers.dev/zgloszenie');
  return `<details class="zgl we-zgl" id="we-zgl"><summary>Znasz darmowe albo tanie miejsce na weekend? Daj znać</summary>
<form id="fwe" data-woj="${esc(s)}" data-url="${url}" novalidate><label for="we-mi">Miasto albo gmina</label><input type="text" id="we-mi" maxlength="60" autocomplete="off" placeholder="Np. Łomianki">
<label for="we-na">Nazwa miejsca</label><input type="text" id="we-na" maxlength="100" autocomplete="off" placeholder="Np. lodowisko miejskie, basen MOSiR">
<label for="we-ln">Link do strony organizatora (jeśli znasz)</label><input type="text" id="we-ln" maxlength="200" inputmode="url" autocomplete="off" placeholder="https://…">
<label for="we-op">Co tam jest i ile kosztuje? (krótko)</label><textarea id="we-op" maxlength="300" rows="2" placeholder="Np. wstęp wolny w weekendy, łyżwy płatne"></textarea>
<input class="sr" tabindex="-1" autocomplete="off" id="we-www" aria-hidden="true"><button class="cta" type="submit" id="we-bt">Wyślij</button>
<p class="pmsg" id="we-ms" role="status" aria-live="polite"></p><p class="pinf">Nie wpisuj danych osobowych ani maila. Sprawdzimy miejsce u organizatora.</p></form></details>`;
}
const RODZAJ = { darmo: 'Za darmo', taniej: 'Taniej niż zwykle', niedroga: 'Niedroga atrakcja' };
const KAT = { basen: ['Basen', 'swimming'], muzeum: ['Muzeum', 'building-bank'], lodowisko: ['Lodowisko', 'ice-skating'], dom_kultury: ['Dom kultury', 'masks-theater'],
  wydarzenie: ['Wydarzenie', 'confetti'], kino: ['Kino', 'movie'], teatr: ['Teatr i muzyka', 'masks-theater'], zoo: ['Zoo i nauka', 'trees'], biblioteka: ['Biblioteka', 'books'] };
const DNI = ['niedziela', 'poniedziałek', 'wtorek', 'środa', 'czwartek', 'piątek', 'sobota'];
const MIES = ['', 'stycznia', 'lutego', 'marca', 'kwietnia', 'maja', 'czerwca', 'lipca', 'sierpnia', 'września', 'października', 'listopada', 'grudnia'];

const wojNazwa = s => (WOJ.find(w => w[1] === s) || [s])[0];
const wMiejscowniku = n => n.replace(/ie$/, 'im');   // podlaskie → w podlaskim, warmińsko-mazurskie → w warmińsko-mazurskim
const dzienTyg = iso => DNI[new Date(iso + 'T12:00:00Z').getUTCDay()];
const dataKr = iso => +iso.slice(8, 10) + '.' + iso.slice(5, 7);
const dataSl = iso => +iso.slice(8, 10) + ' ' + MIES[+iso.slice(5, 7)];
const zakresWeekendu = w => w ? (w.sob.slice(5, 7) === w.nd.slice(5, 7) ? `${+w.sob.slice(8, 10)}–${dataSl(w.nd)}` : `${dataSl(w.sob)} – ${dataSl(w.nd)}`) : '';
const kwota = v => { v = +v || 0; return (Number.isInteger(v) ? String(v) : v.toFixed(2).replace('.', ',')) + '\u00a0zł'; };

// ---------- dane ----------
function blKarty(k) {
  const bl = [];
  if (!k || typeof k !== 'object') return ['karta nie jest obiektem'];
  ['id', 'woj', 'miasto', 't', 'org', 'url', 'kat', 'rodzaj', 'opis', 'zrd'].forEach(p => { if (!k[p] || typeof k[p] !== 'string') bl.push('brak ' + p); });
  if (k.id && !/^[a-z0-9-]{4,60}$/.test(k.id)) bl.push('id');
  if (k.woj && !WOJ.some(w => w[1] === k.woj)) bl.push('woj ' + k.woj);
  if (k.rodzaj && !RODZAJ[k.rodzaj]) bl.push('rodzaj ' + k.rodzaj);
  if (k.kat && !KAT[k.kat]) bl.push('kat ' + k.kat);
  if (k.url && !/^https?:\/\/[^\s"<>]+$/.test(k.url)) bl.push('url');
  if (typeof k.kw !== 'number' || k.kw < 0 || (k.rodzaj === 'darmo' && k.kw !== 0)) bl.push('kw');
  if (!Array.isArray(k.dni) || !k.dni.length || k.dni.some(d => !d || !/^\d{4}-\d{2}-\d{2}$/.test(d.d) || (d.od && !/^\d{1,2}:\d{2}$/.test(d.od)) || (d.do && !/^\d{1,2}:\d{2}$/.test(d.do)))) bl.push('dni');
  if (k.zrd && !/^\d{4}-\d{2}-\d{2}$/.test(k.zrd)) bl.push('zrd');
  if (k.bg !== undefined && typeof k.bg !== 'boolean') bl.push('bg');
  if (k.dop !== undefined && (typeof k.dop !== 'string' || k.dop.length > 40)) bl.push('dop');
  if (Array.isArray(k.dni) && !k.bg && k.dni.some(d => d && !d.od)) bl.push('dni bez godziny (tylko karta bg – N371)');
  return bl;
}

// dane strony: karty bieżącego weekendu (bez ukrytych i niepoprawnych), stałe niedrogie miejsca na strony bez kart
function wczytaj(fs, dzis, log = () => {}) {
  let D = null;
  try { D = JSON.parse(fs.readFileSync('dane/weekend.json', 'utf8')); } catch (e) { D = null; }
  const pusto = { weekend: null, wydanie: null, karty: [], stale: {} };
  if (!D) return pusto;
  const w = D.weekend && /^\d{4}-\d{2}-\d{2}$/.test(D.weekend.sob || '') && /^\d{4}-\d{2}-\d{2}$/.test(D.weekend.nd || '') ? D.weekend : null;
  const aktualny = w && w.nd >= dzis;
  const karty = aktualny ? (D.karty || []).filter(k => { if (k && k.ukryta) return false; const bl = blKarty(k); if (bl.length) log(`UWAGA: dane/weekend.json – karta ${k && k.id} pominięta (${bl.join(', ')})`); return !bl.length && k.dni.some(d => d.d >= dzis); }) : [];
  const stale = {};
  Object.entries(D.stale || {}).forEach(([s, l]) => { if (WOJ.some(x => x[1] === s) && Array.isArray(l)) stale[s] = l.filter(x => x && x.t && x.url && /^https?:/.test(x.url) && typeof x.kw === 'number').slice(0, 3); });
  return { weekend: aktualny ? w : null, wydanie: aktualny ? D.wydanie : null, karty, stale };
}

// ---------- HTML ----------
function godziny(d) { return d.od ? (d.do ? `${d.od}–${d.do}` : `od ${d.od}`) : ''; }
function kiedy(k) { return (k.bg && k.dop ? k.dop + ': ' : '') + k.dni.map(d => `${dzienTyg(d.d)} ${dataKr(d.d)}${godziny(d) ? ', ' + godziny(d) : ''}`).join(' · '); }
// N371 (decyzja właściciela 20.12.2026): miejsce stałe/sezonowe bez godzin na stronie organizatora (bg: true) – zamiast godzin jedna linijka z linkiem
const BEZ_GODZIN = 'Godziny i ewentualne zamknięcia sprawdź przed wyjściem';

function karta(k, h) {
  const { esc, ikona, udostepnij } = h;
  const [katN, katIk] = KAT[k.kat];
  const dom = k.url.replace(/^https?:\/\/(www\.)?/, '').split('/')[0];
  const ics = `/weekend/przypomnij/${k.id}.ics`;
  return `<li class="we-k" id="w-${k.id}" data-id="${k.id}" data-rodzaj="${k.rodzaj}" data-dzieci="${k.dzieci ? 1 : 0}" data-nd="${k.dni.map(d => d.d).sort().pop()}">
 <p class="we-kw"><b>${k.kw === 0 ? '0\u00a0zł' : kwota(k.kw)}</b><span>${esc(k.pod || (k.rodzaj === 'darmo' ? 'wstęp wolny' : ''))}</span></p>
 <p class="we-r we-${k.rodzaj}">${esc(RODZAJ[k.rodzaj])}${k.dzieci ? ' · z dziećmi' : ''}</p>
 <h3 class="we-t">${esc(k.t)}</h3>
 <p class="we-g">${ikona('map-pin', 'tik m')}${esc(k.miasto)} · ${esc(kiedy(k))}</p>
 <p class="we-o">${esc(k.opis)}</p>${k.bg ? `\n <p class="we-w we-bg">${BEZ_GODZIN}: <a href="${esc(k.url)}" target="_blank" rel="noopener nofollow">strona organizatora</a>.</p>` : ''}
 ${k.osz ? `<p class="we-w"><b>Taniej o:</b> ${kwota(k.osz)} ${k.za === 'rodzina' ? 'na rodzinę 2+2' : 'na osobę'}.</p>` : ''}
 ${k.war ? `<p class="we-w"><b>Warunki:</b> ${esc(k.war)}</p>` : ''}
 ${k.rez ? `<p class="we-w"><b>Rezerwacja:</b> ${esc(k.rez)}</p>` : ''}
 ${k.cr != null && k.podstawa ? `<p class="we-w"><b>Jak liczymy:</b> ${esc(k.podstawa)}</p>` : ''}
 <p class="we-z">Organizator: <a href="${esc(k.url)}" target="_blank" rel="noopener nofollow">${esc(k.org)}</a> (${esc(dom)}), ${k.reczna ? 'sprawdzone ręcznie' : 'sprawdzone'} ${dataKr(k.zrd)}.</p>
 <div class="we-b"><a class="cta we-ics" href="${ics}" download="${k.id}.ics" data-g="${esc(require('./przypomnij.js').icsNaGoogle(module.exports.ics(k, '')))}">${ikona('bell', 'tik m')}Ustaw przypomnienie</a>${udostepnij('class="obr we-obr"', 'class="zap-obr we-zap"')}<p class="msg we-msg" role="status"></p></div>
</li>`;
}

function zakladki(akt, baza) {
  return `<nav class="we-tab" aria-label="Okazje"><a href="${baza}/okazje/"${akt === 'okazje' ? ' aria-current="page"' : ''}>Okazje</a><a href="${baza}/weekend/"${akt === 'weekend' ? ' aria-current="page"' : ''}>Na weekend</a></nav>`;
}

function wyborWoj(D, baza, akt, esc) {
  const ile = s => D.karty.filter(k => k.woj === s).length;
  return `<div class="we-wf"><label for="we-woj">Twoje województwo</label><select id="we-woj" data-baza="${baza}"><option value="">Wybierz…</option>${WOJ.map(([n, s]) => `<option value="${s}"${s === akt ? ' selected' : ''}>${esc(n)}${D.weekend ? ` (${ile(s)})` : ''}</option>`).join('')}</select></div>`;
}

const NOTA = 'Propozycje wybieramy sami, bez prowizji. Cenę, dzień i godziny sprawdzamy na stronie organizatora. Rodzina 2+2 = dwoje dorosłych i dzieci w wieku 7 i 10 lat, ulgi z cennika. Województwo to nie odległość – sprawdź dojazd. Przed wyjściem zajrzyj na stronę organizatora.';

// strona /weekend/<woj>/ – treść <main>
function stronaWoj(s, D, h) {
  const { esc, ikona } = h, n = wojNazwa(s), L = D.karty.filter(k => k.woj === s);
  const stale = (D.stale[s] || []);
  const filtry = L.length > 1 ? `<div class="ok-sort we-f" id="we-f" role="group" aria-label="Pokaż"><button type="button" data-f="" aria-pressed="true">Wszystkie</button><button type="button" data-f="darmo" aria-pressed="false">Za darmo</button><button type="button" data-f="dzieci" aria-pressed="false">Z dziećmi</button></div>` : '';
  return `<section class="card rk-glowa">${h.okruszki}${zakladki('weekend', h.baza)}
<h1>Co taniej w ten weekend w ${esc(wMiejscowniku(n))}?</h1>
<p class="pyt we-d">${D.weekend ? `Weekend ${esc(zakresWeekendu(D.weekend))}: ${L.length ? `${L.length} ${L.length === 1 ? 'pomysł' : L.length < 5 ? 'pomysły' : 'pomysłów'} za darmo albo niedrogo` : 'jeszcze bez sprawdzonych propozycji'}.` : 'Nowe propozycje w każdy czwartek.'}</p>
${wyborWoj(D, h.baza, s, esc)}${filtry}</section>
${L.length ? `<ol class="we-l" id="we-l">\n${L.map(k => karta(k, h)).join('\n')}\n</ol>
<section class="card" id="we-0f" hidden><p class="pyt">Brak propozycji w tym filtrze – wybierz „Wszystkie”.</p></section>`
    : `<section class="card"><p class="pyt">W tym tygodniu nie mamy jeszcze sprawdzonych propozycji w ${esc(wMiejscowniku(n))}. Wolimy pokazać dwie dobre niż pięć przypadkowych.</p></section>`}
<section class="card" id="we-past" hidden><p class="pyt">Ten weekend już minął. Nowe propozycje w czwartek.</p></section>
${!L.length && stale.length ? `<section class="card" aria-labelledby="hst"><h2 id="hst">Stałe niedrogie miejsca w ${esc(wMiejscowniku(n))}</h2><ul class="we-st">${stale.map(x => `<li><b>${x.kw === 0 ? '0\u00a0zł' : kwota(x.kw)}</b> ${esc(x.pod || '')} – <a href="${esc(x.url)}" target="_blank" rel="noopener nofollow">${esc(x.t)}</a> (${esc(x.miasto)}; cennik sprawdzony ${dataKr(x.zrd)} – dzień i godziny sprawdź u organizatora)</li>`).join('')}</ul></section>` : ''}
${zglosMiejsce(s, h)}
<section class="card"><p class="pyt we-cz">${ikona('calendar', 'tik m')}<b>Nowe propozycje w każdy czwartek.</b></p><p class="pyt rk-st">${esc(NOTA)}</p><p class="pyt">Szukamy w miastach: ${esc(miastaTekst(s))}. Inne województwa: ${WOJ.filter(w => w[1] !== s).map(([wn, ws]) => `<a href="${h.baza}/weekend/${ws}/">${esc(wn)}</a>`).join(', ')}.</p></section>`;
}

// strona /weekend/ – wybór województwa
function stronaWybor(D, h) {
  const { esc, ikona } = h;
  const ile = s => D.karty.filter(k => k.woj === s).length;
  const darmo = D.karty.filter(k => k.rodzaj === 'darmo').length;
  return `<section class="card rk-glowa">${h.okruszki}${zakladki('weekend', h.baza)}
<h1>Co taniej w ten weekend?</h1>
<p class="pyt we-d">${D.weekend ? `Weekend ${esc(zakresWeekendu(D.weekend))}: ${D.karty.length} pomysłów w ${new Set(D.karty.map(k => k.woj)).size} województwach${darmo ? `, w tym ${darmo} za darmo` : ''}.` : 'Tanie pomysły na sobotę i niedzielę – baseny, muzea, koncerty, zajęcia dla dzieci.'} Wybierz województwo.</p>
${wyborWoj(D, h.baza, '', esc)}
<p class="pyt we-zap" id="we-zap" hidden></p></section>
<section class="card" aria-labelledby="hwl"><h2 id="hwl">Województwa</h2><ul class="we-wl">${WOJ.map(([n, s]) => `<li><a href="${h.baza}/weekend/${s}/">${ikona('map-pin', 'tik m')}<span>${esc(n)}</span><small>${D.weekend ? (ile(s) ? `${ile(s)} ${ile(s) === 1 ? 'pomysł' : ile(s) < 5 ? 'pomysły' : 'pomysłów'}` : 'w czwartek') : 'w czwartek'}</small></a></li>`).join('')}</ul></section>
${zglosMiejsce('', h)}
<section class="card"><p class="pyt we-cz">${ikona('calendar', 'tik m')}<b>Nowe propozycje w każdy czwartek.</b></p><p class="pyt rk-st">${esc(NOTA)}</p></section>`;
}

// skrypt przeglądarki: wybór województwa (zapis TYLKO po wyborze), filtry, karty po weekendzie znikają, „Udostępnij”
const JS = `(function(){var K='ile_weekend_woj_v1',s=document.getElementById('we-woj'),dz=new Intl.DateTimeFormat('sv-SE',{timeZone:'Europe/Warsaw'}).format(new Date());
if(s)s.addEventListener('change',function(){if(!s.value)return;try{localStorage.setItem(K,s.value)}catch(e){}location.href=(s.dataset.baza||'')+'/weekend/'+s.value+'/'});
var z=document.getElementById('we-zap');if(z){var w='';try{w=localStorage.getItem(K)||''}catch(e){}var o=s&&[].filter.call(s.options,function(x){return x.value===w})[0];if(o){z.innerHTML='';var a=document.createElement('a');a.href=(s.dataset.baza||'')+'/weekend/'+w+'/';a.textContent='Twoje województwo: '+o.textContent.replace(/ \\(\\d+\\)$/,'')+' →';z.appendChild(a);z.hidden=false}}
var L=[].slice.call(document.querySelectorAll('.we-k')),n=0;L.forEach(function(k){if(k.dataset.nd<dz)k.hidden=true;else n++});
var past=document.getElementById('we-past');if(past&&L.length&&!n)past.hidden=false;
var f=[].slice.call(document.querySelectorAll('#we-f button')),z0=document.getElementById('we-0f');
f.forEach(function(b){b.addEventListener('click',function(){var v=b.dataset.f,m=0;f.forEach(function(x){x.setAttribute('aria-pressed',x===b?'true':'false')});
 L.forEach(function(k){var ok=k.dataset.nd>=dz&&(!v||(v==='darmo'&&k.dataset.rodzaj==='darmo')||(v==='dzieci'&&k.dataset.dzieci==='1'));k.hidden=!ok;if(ok)m++});if(z0)z0.hidden=m>0})});
var fw=document.getElementById('fwe');if(fw){var t0=Date.now(),g=function(i){return document.getElementById(i)},ms=g('we-ms'),bt=g('we-bt');
fw.addEventListener('submit',function(e){e.preventDefault();var d={rodzaj:'miejsce',woj:fw.dataset.woj||'',miasto:g('we-mi').value.trim(),nazwa:g('we-na').value.trim(),link:g('we-ln').value.trim(),opis:g('we-op').value.trim(),strona:location.origin+location.pathname,www:g('we-www').value,ms:Date.now()-t0};
 var zle=!d.miasto?['Wpisz miasto albo gminę.','we-mi']:!d.nazwa?['Wpisz nazwę miejsca.','we-na']:(!d.link&&!d.opis)?['Dodaj link albo krótki opis.','we-op']:null;
 if(zle){ms.textContent=zle[0];ms.className='pmsg zle';g(zle[1]).focus();return}bt.disabled=true;ms.className='pmsg';ms.textContent='Wysyłam…';
 fetch(fw.dataset.url,{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify(d)}).then(function(r){return r.json().catch(function(){return{ok:false}})})
 .then(function(j){ms.textContent=j.tekst||(j.ok?'Dzięki! Sprawdzimy to miejsce.':'Nie udało się wysłać.');ms.className='pmsg '+(j.ok?'ok':'zle');if(j.ok)['we-mi','we-na','we-ln','we-op'].forEach(function(i){g(i).value=''});bt.disabled=false})
 .catch(function(){ms.textContent='Nie udało się wysłać. Sprawdź internet i spróbuj jeszcze raz.';ms.className='pmsg zle';bt.disabled=false})})}
document.querySelectorAll('.we-obr,.we-zap').forEach(function(b){b.addEventListener('click',function(){var k=b.closest('.we-k'),d=(window.ILE_WEEKEND||{})[k.dataset.id];if(!d||!window.ILE_OBRAZ)return;
 var o=window.ILE_OBRAZ.zWeekendu(d),m={msg:k.querySelector('.we-msg'),tekst:'Na weekend:'};if(b.classList.contains('we-zap'))window.ILE_OBRAZ.zapisz(o,m);else window.ILE_OBRAZ.wyslij(o,m)})})})()`;

// dane do obrazka „Udostępnij” (bez liczb użytkownika – tylko to, co na karcie)
function daneObrazka(L) {
  const o = {};
  L.forEach(k => { o[k.id] = { id: k.id, t: k.t, kk: k.kw === 0 ? '0 zł' : kwota(k.kw).replace('\u00a0', ' '), pod: k.pod || '', rodzaj: RODZAJ[k.rodzaj], gdzie: `${k.miasto} · ${kiedy(k)}`, woj: k.woj }; });
  return o;
}

// plik kalendarza (.ics) na dzień wydarzenia – przypomina kalendarz telefonu, my nic nie wysyłamy
function ics(k, teraz) {
  const d = k.dni[0], dt = (iso, g) => iso.replace(/-/g, '') + 'T' + (g || '10:00').replace(':', '').padStart(4, '0') + '00';
  const kon = d.do || (d.od ? String((+d.od.split(':')[0] + 2) % 24).padStart(2, '0') + ':' + d.od.split(':')[1] : '12:00');
  const e = s => String(s).replace(/\\/g, '\\\\').replace(/;/g, '\\;').replace(/,/g, '\\,').replace(/\r?\n/g, '\\n');
  const zawin = l => { const out = []; let s = l; while (Buffer.byteLength(s, 'utf8') > 73) { let i = 73; while (Buffer.byteLength(s.slice(0, i), 'utf8') > 73) i--; out.push(s.slice(0, i)); s = ' ' + s.slice(i); } out.push(s); return out.join('\r\n'); };
  const opis = `${k.kw === 0 ? '0 zł' : kwota(k.kw).replace('\u00a0', ' ')} ${k.pod || ''}. ${k.opis}${k.war ? ' Warunki: ' + k.war : ''}${k.bg ? ' ' + BEZ_GODZIN + '.' : ''} Sprawdź u organizatora: ${k.url}`;
  // N371: karta bez godzin = wydarzenie całodniowe w pierwszym dniu weekendu z karty (zwykle sobota), przypomnienie o 8:00 tego dnia
  const nast = iso => { const x = new Date(iso + 'T12:00:00Z'); x.setUTCDate(x.getUTCDate() + 1); return x.toISOString().slice(0, 10).replace(/-/g, ''); };
  const czas = k.bg ? [`DTSTART;VALUE=DATE:${d.d.replace(/-/g, '')}`, `DTEND;VALUE=DATE:${nast(d.d)}`] : [`DTSTART;TZID=Europe/Warsaw:${dt(d.d, d.od)}`, `DTEND;TZID=Europe/Warsaw:${dt(d.d, kon)}`];
  return ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Ile Naprawde//Na weekend//PL', 'CALSCALE:GREGORIAN', 'BEGIN:VEVENT', `UID:${k.id}@ilenaprawde.pl`,
    `DTSTAMP:${teraz}`, ...czas, `SUMMARY:${e(k.t)}`, `LOCATION:${e(k.miasto)}`,
    `DESCRIPTION:${e(opis)}`, `URL:${k.url}`, 'BEGIN:VALARM', k.bg ? 'TRIGGER:PT8H' : 'TRIGGER:-PT3H', 'ACTION:DISPLAY', `DESCRIPTION:${e(k.t)}`, 'END:VALARM', 'END:VEVENT', 'END:VCALENDAR']
    .map(zawin).join('\r\n') + '\r\n';
}

// SEO: tytuł i opis (opis zaczyna się od odpowiedzi z kwotą – N226)
function seoWoj(s, D) {
  const n = wojNazwa(s), L = D.karty.filter(k => k.woj === s), wm = wMiejscowniku(n);
  const t = `Co taniej w ten weekend w ${wm}? | Ile Naprawdę`;
  const darmo = L.filter(k => k.rodzaj === 'darmo').length;
  const naj = L.length ? Math.min(...L.map(k => k.kw)) : null;
  let d = L.length ? `${darmo ? `Za darmo: ${darmo} z ${L.length}` : `Od ${kwota(naj).replace('\u00a0', ' ')}`} – pomysły na weekend ${zakresWeekendu(D.weekend)} w ${wm}: ${miastaWoj(s).m.slice(0, 4).join(', ')}. Ceny i godziny sprawdzone u organizatora.`
    : `Za darmo albo do 20 zł na osobę – pomysły na weekend w ${wm} (${miastaWoj(s).m.slice(0, 4).join(', ')}). Nowe w każdy czwartek, sprawdzone u organizatora.`;
  if (d.length > 155) d = d.slice(0, 152).replace(/\s+\S*$/, '') + '…';
  return { t, d };
}

// kontrola pliku danych (fabryka, przed zapisem): JSON, weekend, karty – kod 1 przy błędach
if (require.main === module) {
  const fs = require('fs'), p = process.argv[process.argv.indexOf('--sprawdz') + 1] || 'dane/weekend.json';
  let D, bl = [];
  try { D = JSON.parse(fs.readFileSync(p, 'utf8')); } catch (e) { console.log('BŁĄD ' + p + ': ' + e.message); process.exit(1); }
  if (D.weekend && !(/^\d{4}-\d{2}-\d{2}$/.test(D.weekend.sob) && /^\d{4}-\d{2}-\d{2}$/.test(D.weekend.nd))) bl.push('weekend: {sob, nd} RRRR-MM-DD');
  if (!Array.isArray(D.karty)) bl.push('karty: lista');
  const ids = new Set();
  (D.karty || []).forEach(k => { const b = blKarty(k); if (ids.has(k && k.id)) b.push('id powtórzone'); ids.add(k && k.id); if (b.length) bl.push(`${k && k.id}: ${b.join(', ')}`); });
  bl.forEach(b => console.log('BŁĄD ' + b));
  console.log(`dane/weekend.json: kart ${(D.karty || []).length}, błędów ${bl.length}`);
  process.exit(bl.length ? 1 : 0);
}

module.exports = { WOJ, MIASTA, miastaWoj, miastaTekst, zglosMiejsce, RODZAJ, KAT, wojNazwa, wMiejscowniku, zakresWeekendu, wczytaj, blKarty, karta, stronaWoj, stronaWybor, zakladki, JS, daneObrazka, ics, seoWoj, kwota };
