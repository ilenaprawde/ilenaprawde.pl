// N375 (decyzje właściciela 20.12.2026): „W tygodniu” – okazje od poniedziałku do piątku w Twoim województwie: /w-tygodniu/ (wybór województwa)
// i /w-tygodniu/<woj>/ (16 stron, sitemap), trzecia zakładka obok „Okazje” i „Na weekend” (bez nowej pozycji w menu – N234/N244).
// Dane: dane/w_tygodniu.json – zapisuje automat fabryki (silnik/tydzien.py, codziennie 10:00 w workflow ceny_dzis), ręcznie nie edytuj.
// Karty jak w „Na weekend” (strony_weekend.js – ta sama karta, filtry, sieci, „Ustaw przypomnienie”, „Udostępnij”): jednorazowe (konkretny dzień
// i godzina z cytatu) i stałe powtarzalne (`tyg` – „Wtorek 12.01, 16:00–22:00 · co tydzień”; kino bez godzin: „każdy seans” + link do repertuaru).
// Okres: najbliższe ok. 10 dni powszednich (rolowane), karta znika po swoim dniu. W czasie wydania specjalnego „Na weekend” (np. „Na święta i Nowy Rok”
// 26.12–6.01) – na górze komunikat z linkiem do wydania, karty dopiero od dnia po nim (bez duplikatów kart i powiadomień).
// Kontrola danych (fabryka, przed zapisem): node strony_tydzien.js --sprawdz dane/w_tygodniu.json – karta z błędem jest pomijana, budowa nie pada.
'use strict';
const SW = require('./strony_weekend.js');
const { WOJ, wojNazwa, wMiejscowniku, kwota, blKarty, dataKr, dataSl } = SW;
const PLIK = 'dane/w_tygodniu.json';
const SC = '/w-tygodniu';

// dane strony: karty z dniami od dziś (dni powszednie), bez ukrytych i niepoprawnych; przerwa = wydanie specjalne „Na weekend”
function wczytaj(fs, dzis, log = () => {}) {
  let D = null;
  try { D = JSON.parse(fs.readFileSync(PLIK, 'utf8')); } catch (e) { D = null; }
  const pusto = { okres: null, wydanie: null, karty: [], przerwa: null };
  if (!D) return pusto;
  const ok = d => /^\d{4}-\d{2}-\d{2}$/.test(d || '');
  const okres = D.okres && ok(D.okres.od) && ok(D.okres.do) ? D.okres : null;
  const karty = (D.karty || []).filter(k => {
    if (!k || k.ukryta) return false;
    const bl = blKarty(k);
    if (bl.length) { log(`UWAGA: ${PLIK} – karta ${k && k.id} pominięta (${bl.join(', ')})`); return false; }
    return true;
  }).map(k => Object.assign({}, k, { dni: k.dni.filter(d => d.d >= dzis).sort((a, b) => a.d < b.d ? -1 : 1) })).filter(k => k.dni.length);
  const przerwa = D.przerwa && ok(D.przerwa.od) && ok(D.przerwa.do) && D.przerwa.do >= dzis ? D.przerwa : null;
  return { okres, wydanie: D.wydanie || null, karty, przerwa, dzis };
}

// „Na święta i Nowy Rok” (26.12–6.01) – komunikat z linkiem do wydania „Na weekend”; tu karty od dnia po wydaniu
function przerwaHtml(D, s, h) {
  const p = D.przerwa;
  if (!p) return '';
  const nast = (() => { const x = new Date(p.do + 'T12:00:00Z'); x.setUTCDate(x.getUTCDate() + 1); return x.toISOString().slice(0, 10); })();
  return `<section class="card we-przerwa"><p class="pyt"><b>${h.esc(p.nazwa || 'Na święta i Nowy Rok')} (${dataSl(p.od)} – ${dataSl(p.do)}):</b> propozycje na każdy dzień są w wydaniu <a href="${h.baza}/weekend/${s ? s + '/' : ''}">${h.esc(p.nazwa || 'Na święta i Nowy Rok')}</a>. Tutaj – dni powszednie od ${dataSl(nast)}.</p></section>`;
}

const NOTA_T = 'Propozycje wybieramy sami, bez prowizji. Cenę, dzień i godziny sprawdzamy na stronie organizatora. Stałe promocje („co tydzień”) sprawdzamy co tydzień, w święta i ferie codziennie – firmy potrafią je wyłączyć. Województwo to nie odległość – sprawdź dojazd.';
const NOWE_T = 'Nowe propozycje dochodzą codziennie, karta znika po swoim dniu.';

function stronaWoj(s, D, h0) {
  const h = Object.assign({}, h0, { swieta: false, sc: SC, dzis: D.dzis });
  const { esc, ikona } = h, n = wojNazwa(s), L = D.karty.filter(k => k.woj === s);
  const naj = L.length ? Math.min(...L.map(k => k.kw)) : null;
  return `<section class="card rk-glowa">${h.okruszki}${SW.zakladki('tydzien', h.baza)}
<h1>Co taniej w tygodniu w ${esc(wMiejscowniku(n))}?</h1>
<p class="pyt we-d">${L.length ? `Od poniedziałku do piątku: ${L.length} ${SW.odmPom(L.length)} ${naj === 0 ? 'za darmo, ' : ''}w promocji albo niedrogo – kręgle, gokarty, kino, wydarzenia.` : 'Od poniedziałku do piątku – jeszcze bez sprawdzonych propozycji.'}</p>
${SW.wyborWoj(D, h.baza, s, esc, SC + '/')}${SW.wyborMiasta(L, esc)}${SW.filtrDni(L, 'tydzien')}${SW.filtry(L)}</section>
${przerwaHtml(D, s, h)}${SW.wyroznione(s, D, h)}${L.length ? `<div id="we-lista">${SW.listaKart(L, h)}</div>
<section class="card" id="we-0f" hidden><p class="pyt">Brak propozycji w tym filtrze – wybierz inny dzień albo „Wszystkie dni”.</p></section>`
    : `<section class="card"><p class="pyt">Na najbliższe dni powszednie nie mamy jeszcze sprawdzonych propozycji w ${esc(wMiejscowniku(n))}. Wolimy pokazać dwie dobre niż pięć przypadkowych. Zajrzyj też do zakładki <a href="${h.baza}/weekend/${s}/">Na weekend</a>.</p></section>`}
<section class="card" id="we-past" hidden><p class="pyt">Te propozycje już minęły. Nowe dochodzą codziennie.</p></section>
${SW.zglosMiejsce(s, h).replace('Znasz darmowe albo tanie miejsce na weekend?', 'Znasz darmowe albo tanie miejsce?')}
<section class="card"><p class="pyt we-cz">${ikona('calendar', 'tik m')}<b>${NOWE_T}</b></p><p class="pyt rk-st">${esc(NOTA_T)}</p><p class="pyt">Szukamy w miastach: ${esc(SW.miastaTekst(s))}. Inne województwa: ${WOJ.filter(w => w[1] !== s).map(([wn, ws]) => `<a href="${h.baza}${SC}/${ws}/">${esc(wn)}</a>`).join(', ')}.</p></section>`;
}

function stronaWybor(D, h) {
  const { esc, ikona } = h;
  const ile = s => D.karty.filter(k => k.woj === s).length;
  const darmo = D.karty.filter(k => k.rodzaj === 'darmo').length;
  return `<section class="card rk-glowa">${h.okruszki}${SW.zakladki('tydzien', h.baza)}
<h1>Co taniej w tygodniu?</h1>
<p class="pyt we-d">${D.karty.length ? `Od poniedziałku do piątku: ${D.karty.length} ${SW.odmPom(D.karty.length)} w ${new Set(D.karty.map(k => k.woj)).size} województwach${darmo ? `, w tym ${darmo} za darmo` : ''}.` : 'Tańsze kręgle, gokarty i kino w dni powszednie, darmowe wydarzenia.'} Wybierz województwo.</p>
${SW.wyborWoj(D, h.baza, '', esc, SC + '/')}
<p class="pyt we-zap" id="we-zap" hidden></p></section>
${przerwaHtml(D, '', h)}<section class="card" aria-labelledby="hwl"><h2 id="hwl">Województwa</h2><ul class="we-wl">${WOJ.map(([n, s]) => `<li><a href="${h.baza}${SC}/${s}/">${ikona('map-pin', 'tik m')}<span>${esc(n)}</span><small>${ile(s) ? `${ile(s)} ${SW.odmPom(ile(s))}` : 'wkrótce'}</small></a></li>`).join('')}</ul></section>
${SW.zglosMiejsce('', h).replace('Znasz darmowe albo tanie miejsce na weekend?', 'Znasz darmowe albo tanie miejsce?')}
<section class="card"><p class="pyt we-cz">${ikona('calendar', 'tik m')}<b>${NOWE_T}</b></p><p class="pyt rk-st">${esc(NOTA_T)}</p></section>`;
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

module.exports = { PLIK, SC, wczytaj, stronaWoj, stronaWybor, seoWoj, seoWybor, przerwaHtml };
