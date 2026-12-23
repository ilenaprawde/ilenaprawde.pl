// Ile Naprawdę – N227: „Moje rachunki” (/moje-rachunki/). Używa zbuduj.js (i test_rachunki.js).
// Z RACHUNKI w dane.js robi MODELE pozycji – policzone tym samym wzorem co kalkulatory (ILE.licz), z dzisiejszymi cenami (/ceny/)
// i najtańszą ofertą z porównywarki abonamentów – i wkleja je w stronę jako JSON. Przeglądarka (rachunki.js) tylko mnoży przez wpisaną kwotę.
//  • modele(I, {P, AB, dzis}) – lista pozycji {M (model do strony), prz (nazwany przykład), w + t (wynik przykładu)} i uwagi do logu budowy;
//                               każdy model jest sprawdzany z kalkulatorem na przykładzie (spr) – różnica > 1 zł = pozycja pominięta + UWAGA
//  • tresc(poz, baza)         – kawałki HTML: kafelki, wiersze z polem, lista „Co porównujemy” (widoczna bez JS), pytania, dane JSON, opis SEO
'use strict';
const N214 = require('./strony_n214.js');
const R = require('./rachunki.js');
const { ikona } = N214;
const esc = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const nb = s => String(s).replace(/ (zł|%|km|l|GB)(?![\wąćęłńóśźż])/g, ' $1');
const POLA_MODELU = ['typ', 'b', 'p', 'dz', 'lim', 'pb', 'sb', 'ki', 'dk', 'e'];
const mala = s => s.charAt(0).toLowerCase() + s.slice(1);   // „Abonament RTV” → „abonament RTV”

// najtańsza oferta z porównywarki (dane/abonamenty.json): status „ok”, koszt za 24 miesiące z opłatą na start – ta sama kolejność co na /abonamenty/
function oferta(AB) {
  const l = ((AB && AB.oferty) || []).filter(o => o.status === 'ok' && o.koszt24 > 0 && o.cena > 0).sort((a, b) => a.koszt24 - b.koszt24);
  if (!l.length) return null;
  const o = l[0];
  return { cena: o.cena, koszt24: o.koszt24, nazwa: String(o.plan || o.marka).replace(/\s*\([^)]*\)\s*$/, ''), gb: o.gb || 'pakiet internetu z oferty', ile: l.length };
}
// historia ceny → same punkty zmian [[data, cena]…] (mały JSON w stronie)
function punkty(p, dzis) {
  const h = [];
  (p.odc || []).forEach(o => { if (!h.length || Math.abs(h[h.length - 1][1] - o.c) > 1e-9) h.push([o.d, o.c]); });
  if (!h.length) h.push([p.data || dzis, p.teraz]);
  return h;
}

function modele(I, { P, AB, dzis }) {
  const uwagi = [], ab = oferta(AB);
  const C = { dzis: id => { const p = P.find(x => x.id === id); return p ? p.teraz : null; }, zl: R.cena, ab };
  const poz = (I.RACHUNKI || []).map(r => {
    const u = t => { uwagi.push(`rachunki: ${r.id} – ${t}`); return null; };
    let m, prz;
    try { m = r.m(C); prz = r.prz(); } catch (e) { return u(`błąd (${e.message}) – pozycja pominięta`); }
    if (!m) return u('brak danych do porównania – pozycja pominięta');
    if (!(prz && prz.x > 0 && prz.t)) return u('brak nazwanego przykładu (prz) – pozycja pominięta');
    const do_ = m.do || r.do || null;
    if (do_ && do_ < dzis) return null;   // po terminie – pozycja znika bez uwagi
    const c = r.k ? I.KALK.find(k => k.id === r.k) : null;
    if (r.k && !c) return u(`nieznany kalkulator ${r.k} – pozycja pominięta`);
    if (!c && !r.u) return u('brak linku (k albo u) – pozycja pominięta');
    let rk = r.rk || null;
    if (rk && !I.RANKING.some(p => p.id === rk)) { uwagi.push(`rachunki: ${r.id} – nie ma porady ${rk} w RANKING (bez „Dodaj do mojej listy”)`); rk = null; }
    const s = m.s || {};
    const M = { id: r.id, ik: r.ik, n: r.n, np: String(Math.round(prz.x * 100) / 100).replace('.', ','), okres: r.okres || 12, sum: r.sum !== false, min: r.min || 0, s,
      rada: r.rada, war: r.war || '', lu: r.u || `/kalkulatory/${r.k}/` };
    POLA_MODELU.forEach(k => { if (m[k] != null) M[k] = m[k]; });
    ['dobrze', 'info', 'h', 'lt', 'skala'].forEach(k => { if (r[k] != null) M[k] = r[k]; });
    if (r.q) M.lq = r.q;
    if (rk) M.rk = rk;
    if (do_) M.do = do_;
    M.c = (r.ceny || []).map(id => { const p = P.find(x => x.id === id); if (!p) { uwagi.push(`rachunki: ${r.id} – nie ma ceny ${id} na /ceny/`); return null; } return { id, n: p.krotko || p.nazwa, r: p.r || 'm', h: punkty(p, dzis) }; }).filter(Boolean);
    if (!M.c.length) delete M.c;
    // kontrola: model na przykładzie = kalkulator na tych samych liczbach
    const w = R.policz(M, prz.x);
    if (r.spr) {
      let oczek; try { oczek = r.spr(prz.x, w, C); } catch (e) { return u(`błąd kontroli z kalkulatorem (${e.message}) – pozycja pominięta`); }
      const jest = w.kw != null ? w.kw : w.v.n;
      if (!isFinite(oczek) || (r.sprMax ? jest > oczek + 1 : Math.abs(jest - oczek) > 1)) return u(`model daje ${jest}, kalkulator ${oczek} (przykład ${prz.x}) – pozycja pominięta`);
    }
    return { M, r, prz, w, t: R.tekst(M, w), c, j: r.j || 'zł miesięcznie', pod: r.pod ? R.wstaw(r.pod, s) : '' };
  }).filter(Boolean);
  return { poz, uwagi, ab };
}

// suma na nazwanych przykładach (tylko pozycje, które wchodzą do sumy) – do opisu SEO i pytania „Ile można zaoszczędzić?”
const sumaPrzykladow = poz => R.podsumuj(poz.map(p => p.w)).suma;

function tresc(poz, baza) {
  const kafle = poz.map(({ M }) => `<button type="button" class="mr-k" data-id="${M.id}" data-poz="${M.id}" aria-pressed="false">${ikona(M.ik, 'tik')}<span>${esc(M.n)}</span></button>`).join('');
  const wiersze = poz.map(({ M, r, j, pod }) => `<li class="card mr-p" id="p-${M.id}" data-poz="${M.id}" hidden>
 <div class="mr-g">${ikona(M.ik, 'tik rk-i')}<label for="i-${M.id}">${esc(r.pyt)}</label></div>
 <div class="mr-in"><input id="i-${M.id}" type="text" inputmode="decimal" autocomplete="off" placeholder="np. ${esc(M.np)}" aria-describedby="w-${M.id}"><span>${esc(j)}</span></div>
 ${pod ? `<p class="mr-pod">${esc(nb(pod))}</p>` : ''}<div class="mr-w" id="w-${M.id}"></div>
</li>`).join('\n');
  // lista widoczna bez JS: co porównujemy i ile wychodzi na nazwanym przykładzie
  const link = ({ M, r, c }) => `<a href="${baza}${M.lu}">${esc(c ? 'Kalkulator: ' + c.krot : r.lt || 'Zobacz')}</a>`;
  const przyklad = ({ M, prz, t, j }) => {
    const w = t.stan === 'rada' ? `${t.h}. ${t.rada}` : t.stan === 'sprawdz' ? `${t.h.replace(/^Warto sprawdzić: /, '')} – warto sprawdzić. ${t.rada}` : t.rada;
    return nb(`Przykład: ${R.cena(prz.x)} ${j.replace(/^zł /, '')} (${prz.t}) – ${w.charAt(0).toLowerCase() + w.slice(1)}`);   // N287: po myślniku małą literą („– możesz płacić…”)
  };
  const lista = poz.map(p => `<li data-poz="${p.M.id}">${ikona(p.M.ik, 'tik rk-i')}<div><p class="mr-ct"><b>${esc(p.M.n)}</b> – ${esc(p.r.co)}.</p><p class="rk-p">${esc(przyklad(p))}</p><p class="rk-l">${link(p)}</p></div></li>`).join('\n');
  const dane = JSON.stringify({ b: baza, p: poz.map(p => p.M) }).replace(/</g, '\\u003c');
  // pytania – tylko z naszych danych
  const suma = sumaPrzykladow(poz), wSumie = poz.filter(p => p.w.stan === 'rada');
  const faq = [
    ['Z czym porównujecie moje rachunki?', nb(`Z naszymi kalkulatorami i cenami, które sprawdzamy automatem: ${poz.map(p => `${mala(p.M.n)} – ${p.r.co}`).join('; ')}. Tam, gdzie nie mamy danych do porównania, nic nie podpowiadamy.`)],
    ['Ile można zaoszczędzić na rachunkach?', nb(`Na przykładowych rachunkach z naszych filmów wychodzi ok. ${R.zl(suma)} rocznie: ${wSumie.map(p => `${mala(p.M.n)} ${R.zl(p.w.kw)}`).join(', ')}. Twoja kwota zależy od Twoich rachunków – gdy płacisz mało, piszemy wprost: nic nie zmieniaj.`)],
    ['Czy moje rachunki są gdzieś wysyłane?', 'Nie. Kwoty liczymy w Twojej przeglądarce i nigdzie ich nie wysyłamy. Zapisujemy je tylko na tym urządzeniu i tylko wtedy, gdy klikniesz „Zapisz moje rachunki”. Przycisk „Usuń zapisane” kasuje zapis. Zapis nie przenosi się na inne urządzenia.']
  ];
  // opis SEO: zaczyna się od kwoty (żywa liczba z przykładów), najwyżej 155 znaków
  const zdania = [`Ok. ${R.zl(suma).replace(/ /g, ' ')} rocznie – tyle wychodzi na przykładowych rachunkach z naszych filmów.`, 'Wpisz swoje: prąd, telefon, seriale, ogrzewanie.', 'Nic nie wysyłamy.'];
  let opis = ''; for (const z of zdania) { if ((opis + ' ' + z).trim().length > 155) break; opis = (opis + ' ' + z).trim(); }
  return { kafle, wiersze, lista, dane, faq, opis, suma };
}

module.exports = { modele, tresc, oferta, sumaPrzykladow };
