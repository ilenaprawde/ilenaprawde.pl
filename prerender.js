// Ile Naprawdę – prerender stron kalkulatorów (N185): wynik, zdanie wyniku, paragon, przykład, tabela wariantów, źródła i „Powiązane” już w HTML
// (bez JavaScriptu). Liczy TĄ SAMĄ funkcją co przeglądarka: c.f z dane.js (ILE.licz → wartości domyślne jak w app.js). Używa zbuduj.js.
'use strict';
const WARIANTY = {   // 2–4 warianty dobrane do kalkulatora (nadpisują pola; reszta = wartości domyślne z przykładem); jeśli kalkulator ma `pre` – bierzemy je
  'promocja-start': [['anuluję po promocji (przykład)', {}], ['zostanę 6 miesięcy', { t: '6' }], ['zostanę 12 miesięcy', { t: '12' }]],
  'cena-jednostkowa': [['2+1 (3 za 2), zużyjesz 3 sztuki (przykład)', {}], ['druga −50%, zużyjesz 2', { t: '3', u: '2' }], ['1+1, zużyjesz 2', { t: '4', u: '2' }]],
  pralka: [['2 prania w tygodniu', { tyg: '2' }], ['4 prania w tygodniu (przykład)', {}], ['7 prań w tygodniu', { tyg: '7' }]],
  suszarka: [['2 prania w tygodniu', { tyg: '2' }], ['4 prania w tygodniu (przykład)', {}], ['7 prań w tygodniu', { tyg: '7' }]],
  g12: [['20% prądu w tańszych godzinach', { pr: '20' }], ['40% (przykład)', {}], ['60% prądu w tańszych godzinach', { pr: '60' }]],
  led: [['1 godzina dziennie', { h: '1' }], ['3 godziny dziennie (przykład)', {}], ['6 godzin dziennie', { h: '6' }]],
  lodowka: [['stara lodówka 250 kWh rocznie', { a: '250' }], ['350 kWh (przykład)', { a: '350' }], ['450 kWh', { a: '450' }]],
  telefon: [['ładowanie co 2 dni', { d: '0,5' }], ['1 ładowanie dziennie (przykład)', {}], ['2 ładowania dziennie', { d: '2' }]],
  ogrzewanie: [['dom 150 m² bez ocieplenia', { o: '250' }], ['ocieplenie ok. 5 cm', { o: '160' }], ['ocieplenie 10–15 cm (przykład)', {}], ['ocieplenie 20 cm i więcej', { o: '60' }]],
  lampki: [['6 godzin dziennie', { x: '6' }, /^Gdyby wszystkie/], ['12 godzin dziennie', { x: '12' }, /^Gdyby wszystkie/], ['całą dobę (przykład)', { x: '24' }, /^Gdyby wszystkie/]],
  airfryer: [['2 razy w tygodniu', { n: '2' }], ['4 razy w tygodniu (przykład)', {}], ['7 razy w tygodniu', { n: '7' }]],
  stopien: [['21°C zamiast 22°C (przykład)', {}], ['20°C', { tp: '20' }], ['19°C', { tp: '19' }]],
  gwarancja: [['sprzęt za 1 000 zł', { c: '1000' }], ['za 2 000 zł (przykład)', {}], ['za 4 000 zł', { c: '4000' }]],
  dostawa: [['koszyk 30 zł', { k: '30' }], ['koszyk 60 zł (przykład)', {}], ['koszyk 90 zł', { k: '90' }]],
  streaming: [['tylko Netflix', { hb: '0', di: '0', pr: '0' }], ['Netflix + HBO Max', { di: '0', pr: '0' }], ['4 serwisy (przykład)', {}]],
  dojazd: [['2 przejazdy dziennie', { k: '2' }], ['4 przejazdy dziennie (przykład)', {}], ['6 przejazdów dziennie', { k: '6' }]],
  'sto-km': [['10 000 km rocznie', { km: '10000' }], ['15 000 km (przykład)', {}], ['30 000 km rocznie', { km: '30000' }]],
  lpg: [['10 000 km rocznie', { km: '10000' }], ['15 000 km (przykład)', {}], ['30 000 km rocznie', { km: '30000' }]],
  'auto-czy-bilet': [['300 km w miesiącu', { km: '300' }], ['500 km (przykład)', {}], ['500 km i parking 2 godziny dziennie', { pkr: '2' }], ['500 km, dwie osoby w aucie', { os: '2' }]],
  podroz: [['1 dorosły', { dd: '1', dz: '0' }], ['2 dorosłych + 2 dzieci (przykład)', {}], ['4 dorosłych', { dd: '4', dz: '0' }]],
  'allegro-smart': [['6 paczek w roku', { n: '6' }], ['12 paczek (przykład)', {}], ['24 paczki w roku', { n: '24' }]],
  pizza: [['1 raz w miesiącu', { n: '1' }], ['2 razy w miesiącu', { n: '2' }], ['4 razy w miesiącu', { n: '4' }]],
  'lek-dawka': [['6 tabletek', { k: '6' }], ['12 tabletek (przykład)', {}], ['24 tabletki', { k: '24' }]]
};

const html = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const DOMENA = /\b((?:[a-z0-9][a-z0-9-]*\.)+(?:com\.pl|info\.pl|pl|com|eu|org))\b(?:\/[\w./-]*)?/gi;

function linkuj(t) {   // domeny źródeł (np. selectra.pl, mediamarkt.pl) → linki; reszta tekstu bez zmian
  let out = '', i = 0, m;
  DOMENA.lastIndex = 0;
  while ((m = DOMENA.exec(t))) {
    out += html(t.slice(i, m.index));
    const dom = m[1].toLowerCase();
    out += `<a href="https://${html(dom)}/" target="_blank" rel="noopener nofollow">${html(m[0])}</a>`;
    i = m.index + m[0].length;
  }
  return out + html(t.slice(i));
}

module.exports = function prerender(c, { I, opub, baza = '', bezTabeli = false }) {
  const { licz, zdanie, zlc, zl, przykladTekst, KALK, ODCINKI, CATS } = I;
  const { v, r } = licz(c);
  const z = zdanie(c, r, v);
  const kwTxt = typeof z.k === 'number' ? zlc(z.k) : (z.k != null ? String(z.k) : '');
  const zd = `<p class="zd${z.k == null ? ' bez' : ''}" id="zd"><span id="za">${html(z.a)}</span> <b class="kw${z.kol ? ' k-' + z.kol : ''}" id="kw"${z.k == null ? ' hidden' : ''}>${html(kwTxt)}</b> <span id="zb">${html(z.b)}</span></p><p class="pod" id="zp"${z.p ? '' : ' hidden'}>${html(z.p || '')}</p>`;
  const sv = I.svtL(r);
  const cl = r.l.map(([a, b, m]) => `<div class="line"><span class="l">${html(a)}</span><span class="fill"></span><span class="r">${html(b)}${m ? `<small class="sub">${html(m)}</small>` : ''}</span></div>`).join('');
  const psuma = `<span class="l">${html(r.sk || '')}</span><span class="fill"></span><span class="r">${html(sv)}</span>`;
  const przyk = c.prz ? przykladTekst(c) + ' Wpisz swoje.' : '';

  // tabela wariantów: `pre` kalkulatora (gdy nie jest listą) albo lista dobrana powyżej
  const warianty = WARIANTY[c.id] ? WARIANTY[c.id] : (c.pre && !c.lista) ? c.pre.map(([l, s]) => [l.replace(/^Wstaw przykład:\s*/, ''), s]) : (WARIANTY[c.id] || []);
  const wiersze = [];
  // N408: warianty z różnym rodzajem wyniku (raz „oszczędzasz”, raz „przepłacasz”; „całoroczne tańsze” / „dwa komplety tańsze”) → w tabeli całe zdanie wyniku, nie sama kwota pod cudzym nagłówkiem
  const WY = warianty.map(([l, s, re]) => { try { const w = licz(c, s), rr = w.r; return rr && (rr.svt || Number.isFinite(rr.sv)) ? { l, v: w.v, rr, re } : null; } catch (e) { return null; } }).filter(Boolean);
  const rozne = !c.tab3 && !WY.some(x => x.re) && new Set(WY.map(x => x.rr.sk).concat(r.sk)).size > 1;
  const zdW = x => { const q = zdanie(c, x.rr, x.v); return [q.a, typeof q.k === 'number' ? zlc(q.k) : q.k, q.b].filter(t => t != null && t !== '').join(' '); };
  WY.forEach(x => { const w = x.re && x.rr.l.find(([a]) => x.re.test(a)); wiersze.push([x.l, x.re ? (w ? w[1] : I.svtL(x.rr)) : rozne ? zdW(x) : I.svtL(x.rr), c.tab3 ? x.rr.najt : null]); });
  const kol = c.tab3 ? 'Najniższa cena' : rozne ? 'Wynik' : String(r.sk || 'Wynik').toLowerCase().replace(/^./, x => x.toUpperCase());
  const tabela = !bezTabeli && wiersze.length >= 2 ? `<section class="card tabela" aria-labelledby="ht"><h2 id="ht">Przykładowe warianty</h2>
<table><thead><tr><th scope="col">Wariant</th><th scope="col">${html(kol)}</th>${c.tab3 ? '<th scope="col">Najtańsze</th>' : ''}</tr></thead><tbody>
${wiersze.map(([l, w, n3]) => `<tr><th scope="row">${html(l)}</th><td>${html(w)}</td>${c.tab3 ? `<td class="n3">${html(n3 || '')}</td>` : ''}</tr>`).join('\n')}
</tbody></table><p class="small">Pozostałe wartości jak w przykładzie powyżej; w kalkulatorze wpiszesz swoje.</p></section>` : '';

  // źródła: zdania z c.s, domeny jako linki
  const zdania = I.zdaniaZr(c.s);
  const domenyC = new Set((String(c.s || '').match(DOMENA) || []).map(x => x.toLowerCase().replace(/\/.*$/, '')));
  const domenyP = [...new Set((String(przyk).match(DOMENA) || []).map(x => x.toLowerCase().replace(/\/.*$/, '')))].filter(x => !domenyC.has(x));
  const dodatkowe = domenyP.length ? `<li>Źródła przykładu: ${domenyP.map(d => `<a href="https://${html(d)}/" target="_blank" rel="noopener nofollow">${html(d)}</a>`).join(', ')}.</li>` : '';
  const zrodla = (zdania.length || dodatkowe) ? `<ul class="zrodla">${zdania.map(x => `<li>${linkuj(x)}</li>`).join('')}${dodatkowe}</ul>` : '';

  // N250: „Zobacz też” wg ZAMIARU człowieka: najpierw `rel` z dane.js (ręcznie dobrane – co jeszcze sprawdza ktoś z tym pytaniem,
  // np. przy „2+1”: opakowania, prawdziwy rabat, zamiennik – nie papierosy), potem dopełnienie z tej samej kategorii „po okręgu”
  // (następne kalkulatory po bieżącym – każdy dostaje linki od sąsiadów). Razem ZOBACZ linków; bez ukrytych z list (bezListy).
  // Numer odcinka tylko dla już opublikowanych.
  const ZOBACZ = 4;
  const wKat = KALK.filter(x => x.cat === c.cat && !x.bezListy), tu = wKat.findIndex(x => x.id === c.id);
  const krag = x => { const j = wKat.findIndex(y => y.id === x.id); return j < 0 ? 1e6 + KALK.indexOf(x) : (j - tu + wKat.length) % wKat.length; };
  const zRel = (c.rel || []).map(id => KALK.find(x => x.id === id)).filter(x => x && x.id !== c.id && !x.bezListy);
  const inne = [...zRel, ...wKat.filter(x => x.id !== c.id && !zRel.includes(x)).sort((a, b) => krag(a) - krag(b))].slice(0, ZOBACZ);
  const mini = inne.map(x => {
    const ee = ODCINKI.filter(o => o.id === x.id && opub(o)).map(o => o.nr).sort((p, q) => q - p)[0];
    const pod = [ee ? 'Film #' + ee : '', x.cat !== c.cat ? CATS[x.cat] : ''].filter(Boolean).join(' · ');   // kategorię podajemy tylko, gdy inna niż tej strony
    return `<a href="${baza}/kalkulatory/${x.id}/">${pod ? `<small>${html(pod)}</small>` : ''}<p>${html(x.haslo || x.krot)}</p></a>`;
  }).join('');

  const op = r.kiedy ? `<p class="op kiedy" id="op"><span>Kiedy znów dostaniesz taką ofertę</span><b>${html(r.kiedy)}</b></p>` : '';
  return { zd, op, sk: html(r.sk || 'SUMA'), sv: html(sv), cl, psuma, przyk: html(przyk), tabela, zrodla, mini, wynik: { sk: r.sk, sv, kw: kwTxt } };
};
