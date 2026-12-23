// N375 (decyzje właściciela 20.12.2026): „W tygodniu” – okazje od poniedziałku do piątku w Twoim województwie: /w-tygodniu/ (wybór województwa)
// i /w-tygodniu/<woj>/ (16 stron, sitemap), trzecia zakładka obok „Okazje” i „Na weekend” (bez nowej pozycji w menu – N234/N244).
// Dane: dane/w_tygodniu.json – zapisuje automat fabryki (silnik/tydzien.py, codziennie 10:00 w workflow ceny_dzis), ręcznie nie edytuj.
// Karty jak w „Na weekend” (strony_weekend.js – ta sama karta, filtry, sieci, „Ustaw przypomnienie”, „Udostępnij”): jednorazowe (konkretny dzień
// i godzina z cytatu) i stałe powtarzalne (`tyg` – „Wtorek 12.01, 16:00–22:00 · co tydzień”; kino bez godzin: „każdy seans” + link do repertuaru).
// Okres: najbliższe ok. 10 dni powszednich (rolowane, bez świąt), karta znika po swoim dniu. N377 (decyzja 21.12.2026): działa ZAWSZE, także w czasie
// wydania specjalnego „Na weekend” (np. „Na święta i Nowy Rok” 26.12–6.01) – od jego publikacji do końca tylko mała linijka z linkiem do wydania;
// dni, które są w wydaniu (to samo miejsce, ta sama promocja), automat zostawia tylko w wydaniu.
// Kontrola danych (fabryka, przed zapisem): node strony_tydzien.js --sprawdz dane/w_tygodniu.json – karta z błędem jest pomijana, budowa nie pada.
'use strict';
const SW = require('./strony_weekend.js');
const { WOJ, wojNazwa, wMiejscowniku, kwota, blKarty, dataKr, dataSl } = SW;
const PLIK = 'dane/w_tygodniu.json';
const SC = '/w-tygodniu';

// dane strony: karty z dniami od dziś (dni powszednie), bez ukrytych i niepoprawnych; przerwa = linijka z linkiem do wydania specjalnego „Na weekend” (od `pub` do `do`)
function wczytaj(fs, dzis, log = () => {}) {
  let D = null;
  try { D = JSON.parse(fs.readFileSync(PLIK, 'utf8')); } catch (e) { D = null; }
  const ferie = SW.wczytajFerie(fs, dzis);   // N382: linijka z linkiem do wydania „Na ferie” województwa
  const pusto = { okres: null, wydanie: null, karty: [], przerwa: null, ferie, dzis };
  if (!D) return pusto;
  const ok = d => /^\d{4}-\d{2}-\d{2}$/.test(d || '');
  const okres = D.okres && ok(D.okres.od) && ok(D.okres.do) ? D.okres : null;
  const karty = (D.karty || []).filter(k => {
    if (!k || k.ukryta) return false;
    const bl = blKarty(k);
    if (bl.length) { log(`UWAGA: ${PLIK} – karta ${k && k.id} pominięta (${bl.join(', ')})`); return false; }
    return true;
  }).map(k => Object.assign({}, k, { dni: k.dni.filter(d => d.d >= dzis).sort((a, b) => a.d < b.d ? -1 : 1) })).filter(k => k.dni.length);
  const przerwa = D.przerwa && ok(D.przerwa.od) && ok(D.przerwa.do) && D.przerwa.do >= dzis && (!ok(D.przerwa.pub) || D.przerwa.pub <= dzis) ? D.przerwa : null;
  return { okres, wydanie: D.wydanie || null, karty, przerwa, dzis, ferie };
}

// N377: „Na święta i Nowy Rok” (od publikacji 24.12 do 6.01) – mała linijka z linkiem do wydania; karty dni powszednich zostają tutaj
function przerwaHtml(D, s, h) {
  const p = D.przerwa || (() => {   // N382: „Na ferie” – tylko na stronie województwa, które ma już karty na ferie
    const t = s && SW.terminFerii(s, D);
    return t && t.pub <= D.dzis && D.ferie.karty.some(k => k.woj === s) ? t : null;
  })();
  if (!p) return '';
  const n = h.esc(p.nazwa || 'Na święta i Nowy Rok'), ikona = h.ikona;
  return `<p class="pyt we-przerwa">${ikona('calendar', 'tik m')}<a href="${h.baza}/weekend/${s ? s + '/' : ''}">${n}</a>: propozycje na każdy dzień ${dataSl(p.od)} – ${dataSl(p.do)}.</p>`;
}

const NOTA_T = 'Propozycje wybieramy sami, bez prowizji. Cenę, dzień i godziny sprawdzamy na stronie organizatora. ' + SW.NIEDROGIE + ' Stałe promocje („co tydzień”) sprawdzamy co tydzień, w święta i ferie codziennie – firmy potrafią je wyłączyć. Województwo to nie odległość – sprawdź dojazd.';
const NOWE_T = 'Nowe oferty codziennie po 10:00. Karta znika po swoim dniu.';

// N391: strona bez ofert – kiedy będą i link do „Na weekend” (z liczbą) albo zapowiedź najbliższego wydania; h.wk = {D, ile(s)} z zbuduj.js
function pustoHtml(s, h) {
  const n = h.wk ? h.wk.ile(s) : 0, W = h.wk && h.wk.D.weekend && h.wk.D.weekend.swieta ? h.wk.D.weekend.nazwa || 'Na święta i Nowy Rok' : 'Na weekend';
  const gdzie = s ? 'w ' + h.esc(wMiejscowniku(wojNazwa(s))) : 'w całej Polsce';
  return `<p class="pyt we-d">Na najbliższe dni nie mamy jeszcze ofert ${gdzie}. <b>Nowe oferty codziennie po 10:00.</b></p>${n ? `<p class="we-teraz"><a class="cta" href="${h.baza}/weekend/${s ? s + '/' : ''}">${h.esc(W)} ${gdzie}: ${n} ${SW.odmOf(n)} →</a></p>` : h.wk ? `<p class="pyt">${SW.zapHtml(s, h.wk.D, h.esc)}</p>` : ''}`;
}
const MINELY = '<section class="card" id="we-past" hidden><p class="pyt">Te oferty już minęły. Nowe codziennie po 10:00.</p></section>';

function stronaWoj(s, D, h0) {
  const h = Object.assign({}, h0, { swieta: false, sc: SC, dzis: D.dzis });
  const { esc, ikona } = h, n = wojNazwa(s), L = D.karty.filter(k => k.woj === s), ile = SW.ileOfert(L);
  return `<section class="card rk-glowa">${h.okruszki}${SW.zakladki('tydzien', h.baza)}
<h1>Co taniej w tygodniu w ${esc(wMiejscowniku(n))}?</h1>
${L.length ? SW.glowaDla(`${ile} ${SW.odmOf(ile)}, pon.–pt.`, L) : pustoHtml(s, h)}
${przerwaHtml(D, s, h)}<div class="we-sel">${SW.mapaWoj(D, h.baza, s, esc, SC + '/')}${SW.wyborMiasta(L, esc, s)}</div>${SW.filtrDni(L, 'tydzien')}${SW.filtry(L)}${SW.INFO}</section>
${SW.wyroznione(s, D, h)}${L.length ? `<div id="we-lista">${SW.listaKart(L, h)}</div>
${SW.PUSTO}
${MINELY}` : ''}
${SW.zglosMiejsce(s, h).replace('Znasz darmowe albo tanie miejsce na weekend?', 'Znasz darmowe albo tanie miejsce?')}
<section class="card">${L.length ? `<p class="pyt we-cz">${ikona('calendar', 'tik m')}<b>${NOWE_T}</b></p>` : ''}<p class="pyt rk-st">${esc(NOTA_T)}</p><p class="pyt">Inne województwa: <a href="${h.baza}${SC}/">Cała Polska</a>, ${WOJ.filter(w => w[1] !== s).map(([wn, ws]) => `<a href="${h.baza}${SC}/${ws}/">${esc(wn)}</a>`).join(', ')}.</p>${SW.miastaZwin(s, esc)}</section>`;
}

// strona /w-tygodniu/ – N391: „Cała Polska” (ta sama lista i filtry), niżej linki do 16 województw; h.pl = wynik polskaDane
const polskaDane = (D, h) => D.karty.length ? Object.assign({ L: D.karty, tryb: 'tydzien' }, SW.polska(D.karty, Object.assign({}, h, { swieta: false, sc: SC, dzis: D.dzis }), 'tydzien', () => false)) : null;
function stronaWybor(D, h) {
  const { esc, ikona } = h, L = D.karty, ile = SW.ileOfert(L);
  return `<section class="card rk-glowa">${h.okruszki}${SW.zakladki('tydzien', h.baza)}
<h1>Co taniej w tygodniu?</h1>
${L.length ? '' : pustoHtml('', h)}<div class="mp-uk">${SW.mapaPL(D, h.baza, '', esc, SC + '/')}<div>${L.length ? SW.glowaDla(`${ile} ${SW.odmOf(ile)}, pon.–pt.`, L) : ''}
${przerwaHtml(D, '', h)}<div class="we-sel">${SW.wyborWoj(D, h.baza, '', esc, SC + '/')}${SW.wyborMiastaPL(L, esc)}</div><p class="pyt we-zap" id="we-zap" hidden></p>${SW.filtrDni(L, 'tydzien')}${SW.filtry(L)}${SW.INFO}</div></div></section>
${SW.wyroznione('', D, h)}${h.pl ? `<div id="we-lista">${h.pl.html}</div>
${SW.PUSTO}
${MINELY}
` : ''}<section class="card" aria-labelledby="hwl"><h2 id="hwl">Województwa</h2><ul class="we-wl">${WOJ.map(([n, s]) => { const c = SW.ileOfert(L.filter(k => k.woj === s)); return `<li><a href="${h.baza}${SC}/${s}/">${ikona('map-pin', 'tik m')}<span>${esc(n)}</span><small>${c ? `${c} ${SW.odmOf(c)}` : 'wkrótce'}</small></a></li>`; }).join('')}</ul></section>
${SW.zglosMiejsce('', h).replace('Znasz darmowe albo tanie miejsce na weekend?', 'Znasz darmowe albo tanie miejsce?')}
<section class="card">${L.length ? `<p class="pyt we-cz">${ikona('calendar', 'tik m')}<b>${NOWE_T}</b></p>` : ''}<p class="pyt rk-st">${esc(NOTA_T)}</p></section>`;
}

// SEO (N226): tytuł = pytanie, opis zaczyna się od odpowiedzi z kwotą
function seoWoj(s, D) {
  const n = wojNazwa(s), L = D.karty.filter(k => k.woj === s), wm = wMiejscowniku(n), M = SW.miastaWoj(s).m.slice(0, 3).join(', ');
  const t = `Co taniej w tygodniu w ${wm}? | Ile Naprawdę`;
  const darmo = L.filter(k => k.rodzaj === 'darmo').length, naj = L.length ? Math.min(...L.map(k => k.kw)) : null;
  let d = L.length ? `${darmo ? `Za darmo: ${darmo} z ${L.length}` : `Od ${kwota(naj).replace('\u00a0', ' ')}`} – taniej od poniedziałku do piątku w ${wm} (${M}): kręgle, gokarty, kino, wydarzenia. Sprawdzone u organizatora.`
    : `Za darmo albo taniej od poniedziałku do piątku – pomysły w ${wm} (${M}): kręgle, kino, wydarzenia. Sprawdzone u organizatora.`;
  if (d.length > 155) d = d.slice(0, 152).replace(/\s+\S*$/, '') + '…';
  return { t, d };
}
function seoWybor(D) {
  const naj = D.karty.length ? Math.min(...D.karty.map(k => k.kw)) : null;
  const d = D.karty.length ? `${naj === 0 ? 'Za darmo' : 'Od ' + kwota(naj).replace('\u00a0', ' ')} – ${D.karty.length} pomysłów od poniedziałku do piątku w 16 województwach: tańsze kręgle, gokarty, kino, wydarzenia.`
    : 'Za darmo albo taniej od poniedziałku do piątku: tańsze kręgle, gokarty, kino i wydarzenia w 16 województwach. Sprawdzone u organizatora.';
  return { t: 'Co taniej w tygodniu? Pomysły | Ile Naprawdę', d: d.length > 155 ? d.slice(0, 152).replace(/\s+\S*$/, '') + '…' : d };
}

// kontrola pliku danych (fabryka, przed zapisem): JSON, okres, karty – kod 1 przy błędach
if (require.main === module) {
  const fs = require('fs'), p = process.argv[process.argv.indexOf('--sprawdz') + 1] || PLIK;
  let D, bl = [];
  try { D = JSON.parse(fs.readFileSync(p, 'utf8')); } catch (e) { console.log('BŁĄD ' + p + ': ' + e.message); process.exit(1); }
  if (D.okres && !(/^\d{4}-\d{2}-\d{2}$/.test(D.okres.od) && /^\d{4}-\d{2}-\d{2}$/.test(D.okres.do))) bl.push('okres: {od, do} RRRR-MM-DD');
  if (!Array.isArray(D.karty)) bl.push('karty: lista');
  const ids = new Set();
  (D.karty || []).forEach(k => {
    const b = blKarty(k);
    if (ids.has(k && k.id)) b.push('id powtórzone');
    ids.add(k && k.id);
    if (k && Array.isArray(k.dni) && k.dni.some(d => d && d.d && [0, 6].includes(new Date(d.d + 'T12:00:00Z').getUTCDay()))) b.push('dzień weekendu w „W tygodniu”');
    if (k && k.tyg !== undefined && !(Array.isArray(k.tyg) && k.tyg.length && k.tyg.every(x => [1, 2, 3, 4, 5].includes(x)))) b.push('tyg: dni tygodnia 1–5');
    if (k && k.siec !== undefined && !/^[a-z0-9-]{2,40}$/.test(k.siec)) b.push('siec');
    if (k && k.rep !== undefined && !/^https?:\/\/[^\s"<>]+$/.test(k.rep)) b.push('rep');
    if (b.length) bl.push(`${k && k.id}: ${b.join(', ')}`);
  });
  bl.forEach(b => console.log('BŁĄD ' + b));
  console.log(`${p}: kart ${(D.karty || []).length}, błędów ${bl.length}`);
  process.exit(bl.length ? 1 : 0);
}

module.exports = { PLIK, SC, wczytaj, polskaDane, stronaWoj, stronaWybor, seoWoj, seoWybor, przerwaHtml };
