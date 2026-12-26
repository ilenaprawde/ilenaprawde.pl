// Ile Naprawdę – N393: „Inne przykłady” pod polami kalkulatora (projekt N389, wariant C; zgoda Pawła 22.12.2026).
// Jeden wspólny wzór: wiersz = nazwa, dwie ceny, założenie, kwota, „Wstaw”. Kwotę liczy TEN SAM wzór co kalkulator (ILE.licz), ceny z dane/ceny_dzis.json.
// Świeżość jak na /ceny/ (strony_ceny.js: 3 dni codziennie / 9 co tydzień / 45 ręcznie): cena bez aktualnego odczytu = wiersza nie ma, wraca sam po dobrym
// odczycie; data-do = ostatni dzień ważności (app.js chowa wiersz także wtedy, gdy strona nie była przebudowana). Mniej niż 2 wiersze = sekcji nie ma.
// Nazwa i ilość zawsze z nazwy produktu w danych (nie wpisane na stałe): produkt wycofany (N360) → zamiennik tylko tego samego rodzaju, z nową nazwą.
// Nowy kalkulator z sekcją: wpis w DEF + usuń z niego `pre`, wiersz w WARIANTY (prerender.js) i `tab` w PRZYKLADY. Test: node test_przyklady.js.
'use strict';
const SC = require('./strony_ceny.js');
const fs = require('fs');
const MAX = 8, WIDOCZNE = 4;   // najwyżej 8 razem; do 4 bez „Więcej”, przy większej liczbie widać 3 (żappsy: 4)
const esc = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const dpl = iso => iso.split('-').reverse().join('.');
const pole = n => String(n).replace('.', ',');
const dodaj = (iso, n) => new Date(Date.parse(iso + 'T12:00:00Z') + n * 864e5).toISOString().slice(0, 10);

function wiersze(I, CD, dzis, LEKI = JSON.parse(fs.readFileSync(__dirname + '/dane/leki_przyklady.json', 'utf8'))) {
  const K = id => I.KALK.find(k => k.id === id), zl2 = x => I.zl(x);
  // cena z aktualnym odczytem albo null
  const cena = id => {
    const p = ((CD && CD.pozycje) || []).find(x => x.id === id), o = p && p.odczyty && p.odczyty[p.odczyty.length - 1];
    if (!o || !(o[1] > 0)) return null;
    const a = SC.aktualnosc(p, dzis); if (a.st === 'brak') return null;
    return { c: o[1], d: a.d, do: dodaj(a.d, SC.LIMIT_DNI(p.co)), nazwa: p.nazwa, opak: p.opak, zr: p.zrodlo };
  };
  // produkt: marka (WIELKIE LITERY w nazwie sklepu) i ilość z nazwy; inny rodzaj albo inna gramatura niż w nazwie = nie pokazujemy
  const produkt = (id, rodzaj, ilosc, jedn) => {
    const x = cena(id); if (!x) return null;
    const m = /(?<![\p{L}])\p{Lu}{3,}(?![\p{L}])/u.exec(x.nazwa), q = ilosc.exec(x.nazwa); if (!m || !q || !rodzaj.every(r => r.test(x.nazwa))) return null;
    const o = x.opak, kg = /(\d+(?:,\d+)?)\s*kg(?![\p{L})])/u.exec(x.nazwa);
    if (o && o.j === 'szt.' && o.ilosc > 1 && o.ilosc !== +q[1]) return null;
    if (o && o.j === 'kg' && kg && Math.abs(o.ilosc - I.num(kg[1])) > 0.01) return null;
    const marka = m[0][0] + m[0].slice(1).toLowerCase();
    return Object.assign(x, { marka, q: +q[1], n: `${marka}, ${q[1]} ${jedn}` });
  };
  const zrodla = L => [...new Set(L.map(x => x.zr))].map(z => { const dd = [...new Set(L.filter(x => x.zr === z).map(x => x.d))].sort(); return `${NAZWA_ZR[z] || z}, ${dd.map(dpl).join(' i ')}`; }).join('; ');
  const NAZWA_ZR = { 'frisco.pl': 'Frisco.pl', 'rossmann.pl': 'Rossmann.pl', 'spotify.com': 'spotify.com/pl/premium' };
  const wspolne = L => ({ do: L.map(x => x.do).sort()[0], daty: L, zrl: `Ceny sprawdza automat u źródła · stan na ${dpl(L.map(x => x.d).sort()[0])}` });

  // ---- opakowanie: dwa produkty; pierwszy = droższy za sztukę (wzór liczy różnicę od pierwszego) ----
  const para = (nazwa, zal, A, B, z, j) => {
    if (!A || !B || A.c / A.q === B.c / B.q) return null;
    const [a, b] = A.c / A.q > B.c / B.q ? [A, B] : [B, A], m = a.marka !== b.marka, c = K('opakowanie');
    const set = { c1: pole(a.c.toFixed(2)), q1: String(a.q), c2: pole(b.c.toFixed(2)), q2: String(b.q), c3: '', q3: '', z: String(z) };
    const w = { set, p: { n: [a.n, b.n, null], b: [a.marka, b.marka, null], q: [a.q, b.q, 0], m, j, zal: `${nazwa}: ${zal}` }, lab: { z: `Ile zużywasz w roku (${zal} = ${z})` }, prz: `Przykład: ${nazwa[0].toLowerCase() + nazwa.slice(1)}, ${zal} (${zrodla([a, b])}).` };
    return Object.assign({ nazwa, op: [`${a.n}: ${zl2(a.c)}`, `${b.n}: ${zl2(b.c)}`, zal], w, pod: 'różnicy rocznie', m }, wspolne([a, b]), { kw: () => Math.abs(I.licz(c, set).r.sv) });
  };
  const proszek = id => produkt(id, [/proszek/i, /kolor|color/i], /(\d+)\s*pra[ńn]/i, 'prań'), pielucha = id => produkt(id, [/pieluch/i, /rozmiar 5/i], /(\d+)\s*szt/i, 'szt.');
  const finish = () => {
    const L = ['finish39', 'finish55', 'finish-plus35'].map(cena), c = K('opakowanie'); if (L.some(x => !x)) return null;
    const p = id => I.num(c.in.find(x => x.id === id).v);
    if (L.some((x, i) => Math.abs(x.c - p('c' + (i + 1))) > 0.004)) return null;   // pole kalkulatora jeszcze ze starą ceną (automat czeka na 2. odczyt)
    const zal = '2 kapsułki dziennie';
    return Object.assign({ nazwa: 'Kapsułki do zmywarki', op: [`Finish, 39 szt.: ${zl2(p('c1'))}`, `Finish, 55 szt.: ${zl2(p('c2'))}`, zal], pod: 'różnicy rocznie',
      w: { set: { z: '730' }, lab: { z: `Ile zużywasz w roku (${zal} = 730)` }, prz: `Przykład: kapsułki Finish w 3 opakowaniach, ${zal} (Rossmann.pl, ${I.przykladPodstaw(c, '{data}')}).` }, kw: () => Math.abs(I.licz(c, { z: '730' }).r.sv) }, { do: wspolne(L).do, daty: L.map(x => Object.assign({}, x, { d: I.przykladPodstaw(c, '{data}').split('.').reverse().join('-') })), zrl: `Ceny sprawdza automat u źródła · stan na ${I.przykladPodstaw(c, '{data}')}` });
  };
  // ---- prąd: moc z karty produktu (nie zmienia się), cena prądu z pola kalkulatora; świeżość = odczyt ceny prądu ----
  const prad = cena('prad'), T27 = I.TARYFY_2027, pradZr = prad ? (T27 && T27.prad_nowa ? I.przykladPodstaw(K('farelka'), 'selectra.pl, {data_pradu}') : `selectra.pl, ${dpl(prad.d)}`) : '';
  const moc = (id, nazwa, model, sklep, w, zal, set, lab) => {
    if (!prad) return null;
    const c = K(id), s = Object.assign({ w: pole(w) }, set), r = I.licz(c, s).r, g = r.l[0][1], far = id === 'farelka', mies = I.wrs(r, /^Miesięcznie/);
    return Object.assign({ nazwa, op: [model ? `${model}, ${w} W` : `${w} W`, far ? `1 godzina: ${g}` : `${zal}: ${I.zlc(r.sv)} rocznie`, far && !nazwa.includes(',') ? zal : ''].filter(Boolean),
      kwTxt: far ? I.zlc(mies) : g, pod: far ? 'miesięcznie' : 'za godzinę',
      w: { set: s, lab: model ? { w: `${lab} (${model})` } : {}, prz: `Przykład: ${nazwa[0].toLowerCase() + nazwa.slice(1).split(',')[0]}${model ? ' ' + model : ''}, ${w} W, ${zal} (${sklep}; prąd: ${pradZr}).` } }, wspolne([prad]));
  };
  // ---- Spotify Family: cena planu z pola kalkulatora – ta sama data co w pierwszym przykładzie (N250: jedna cena = jedna data) ----
  const stan = c => I.przykladPodstaw(c, '{data}'), zrP = c => `spotify.com/pl/premium, ${stan(c)}`;
  const sf = cena('spotify-family'), si = cena('spotify');
  const rodzina = n => {
    const c = K('podzial-abonamentu'), p = id => I.num(c.in.find(x => x.id === id).v);
    if (!sf || !si || Math.abs(sf.c - p('c')) > 0.004 || Math.abs(si.c - p('p')) > 0.004) return null;
    const set = { n: String(n) }, r = I.licz(c, set).r, os = n < 5 ? 'osoby' : 'osób';
    return Object.assign({ nazwa: `Spotify Family na ${n} ${os}`, op: [`Cały plan: ${zl2(p('c'))} miesięcznie`, `Własny plan: ${zl2(p('p'))} miesięcznie`, `Każdy płaci ${I.zlc(I.wrs(r, /^Mniej rocznie na osobę/))} mniej w roku`],
      kwTxt: zl2(r.sv).replace(',00', ''), pod: 'na osobę miesięcznie', w: { set, prz: `Przykład: Spotify Premium Family na ${n} ${os} zamiast Premium Individual (${zrP(c)}).` } }, { do: wspolne([sf, si]).do, zrl: `Ceny sprawdza automat u źródła · stan na ${stan(c)}` });
  };
  // ---- żappsy: tylko do czytania (kalkulator pyta o zakupy w tygodniu); wartość z hot doga, odczyt ręczny 26.12.2026 (N427: gazetka Żabki 16–29.12.2026; wcześniej 29.11.2026, fabryka odcinki/odc33_aplikacje/DANE.md) ----
  const ZAP_D = '2026-12-26', ZAP_DO = dodaj(ZAP_D, SC.LIMIT_DNI('ręcznie'));
  const gr = x => x < 0.995 ? `${Math.round(x * 100)} gr` : zl2(Math.round(x * 100) / 100), zap = (nazwa, kwTxt, op) => ZAP_DO >= dzis ? { nazwa, op, kwTxt, pod: '', do: ZAP_DO } : null;
  const hd = K('zappsy').in.find(x => x.id === 'p').v, zapZl = n => zap(`${n} żappsów`, 'ok. ' + gr(I.zappsZl(n)), [`dostaniesz je za zakupy za ${n / 4} zł`]);

  // ---- N394 (decyzja Pawła 22.12.2026): leki tylko jako substancja, dawka, postać i liczba sztuk – bez nazw handlowych i bez nazwy apteki; dane/leki_przyklady.json ----
  const lek = p => {
    if (p.brak || !(p.od > 0 && p.do > p.od && p.sztuk > 0)) return null;   // brak jednej z dwóch cen (automat: `brak` = data) = całego wiersza nie ma
    const wazna = dodaj(p.odczyt, SC.LIMIT_DNI('co tydzień')); if (wazna < dzis) return null;   // N395: ceny czyta automat raz w tygodniu (fabryka silnik/leki.py)
    const c = K('zamiennik'), co = `${p.sztuk} ${p.postac}`, S = p.substancja[0].toUpperCase() + p.substancja.slice(1), set = { m: pole(p.do.toFixed(2)), z: pole(p.od.toFixed(2)), n: '1' };
    return { nazwa: `${S} ${p.dawka}`, op: [co, `znana marka: ${zl2(p.do)}`, `zamiennik: ${zl2(p.od)}`], pod: 'różnicy na opakowaniu', do: wazna, odczyt: p.odczyt, kwTxt: zl2(Math.abs(I.licz(c, set).r.sv)),
      zrl: `Ceny sprawdza automat u źródła · stan na ${dpl(p.odczyt)}`, w: { set, prz: `Przykład: ${p.substancja} ${p.dawka}, ${co}: znana marka i zamiennik (apteki internetowe, ${dpl(p.odczyt)}).` } };
  };

  return {
    zamiennik: { W: LEKI.pary.map(lek), st: W => `Ceny z aptek internetowych, ${[...new Set(W.map(w => dpl(w.odczyt)))].join(' i ')}. W innych aptekach mogą być inne.` },
    zappsy: { h: 'Ile to zł: 100, 500, 1000 żappsów?', lnk: 'zobacz, ile to 100, 500 i 1000 żappsów ↓', op: `Liczymy z hot doga: 1390 żappsów w aplikacji albo ${zl2(I.zappsZl(hd))} w kasie.`, wid: 4,
      W: [zap('1 zł', `ok. ${Math.round(1 / I.zappsZl(1))} żappsów`, ['tyle żappsów jest warta złotówka']), zapZl(100), zapZl(500), zapZl(1000), zap(`${hd} żappsów`, zl2(I.zappsZl(hd)), ['hot dog']), zap('Zakupy za 1 zł', 'ok. ' + gr(I.zappsZl(4)), ['4 żappsy'])],
      st: () => 'Cena w kasie: gazetka Żabki, 26.12.2026. Cena w żappsach: subiektywnieofinansach.pl, 3.11.2026. Żabka nie podaje stałego kursu.' },
    farelka: { W: [
      moc('farelka', 'Grzejnik olejowy', 'RAVANSON OH-09', 'MediaMarkt.pl', 2000, '3 godziny dziennie', { h: '3' }, 'Moc grzejnika'),
      moc('farelka', 'Farelka, 1 godzina dziennie', 'RAVANSON FH-2000RW', 'MediaMarkt.pl', 2000, '1 godzina dziennie', { h: '1' }, 'Moc grzejnika'),
      moc('farelka', 'Farelka, 8 godzin dziennie', 'RAVANSON FH-2000RW', 'MediaMarkt.pl', 2000, '8 godzin dziennie', { h: '8' }, 'Moc grzejnika'),
      moc('farelka', 'Grzałka w łazience', 'Mexen FA-05W', 'Castorama.pl', 600, '2 godziny dziennie', { h: '2' }, 'Moc grzejnika')],
      st: () => `Moc z kart produktów (MediaMarkt.pl, 1.12.2026; Castorama.pl, 15.12.2026). Prąd: ${pradZr}.` },
    urzadzenie: { W: [
      moc('urzadzenie', 'Farelka', 'RAVANSON FH-2000RW', 'MediaMarkt.pl', 2000, '3 godziny dziennie przez pół roku', { h: '3', dn: '180' }, 'Moc urządzenia'),
      moc('urzadzenie', 'Suszarka do włosów', 'Philips BHD351/10', 'euro.com.pl', 2100, 'kwadrans dziennie', { h: '0,25' }, 'Moc urządzenia'),
      moc('urzadzenie', 'Żelazko', 'Philips DST3030/70', 'morele.net', 2400, '1 godzina w tygodniu', { h: '1', dn: '52' }, 'Moc urządzenia'),
      moc('urzadzenie', 'Koc elektryczny', 'CONCEPT DV7420', 'MediaMarkt.pl', 160, '3 godziny dziennie przez pół roku', { h: '3', dn: '180' }, 'Moc urządzenia')],
      st: () => `Moc z kart produktów (MediaMarkt.pl, 1.12.2026; euro.com.pl i morele.net, 15.12.2026). Prąd: ${pradZr}.` },
    opakowanie: { W: [
      para('Proszek do prania', '4 prania w tygodniu', proszek('ariel-proszek'), proszek('bryza-proszek'), 208, 'pranie'),
      para('Pieluchy, rozmiar 5', '5 sztuk dziennie', pielucha('pieluchy-huggies'), pielucha('pieluchy-pampers'), 1825, 'sztukę'),
      para('Proszek w dużej paczce', '4 prania w tygodniu', proszek('ariel-proszek'), proszek('persil-proszek'), 208, 'pranie'),
      finish()],
      st: W => `Ceny regularne: ${zrodla(W.flatMap(w => w.daty))}.${W.some(w => w.m) ? ' Przy różnych markach porównujemy tylko cenę.' : ''}` },
    'podzial-abonamentu': { W: [2, 3, 4, 5].map(rodzina), st: () => `Ceny: ${zrP(K('podzial-abonamentu'))}.` }
  };
}

const IDS = ['zappsy', 'farelka', 'urzadzenie', 'opakowanie', 'podzial-abonamentu', 'zamiennik'];
// gotowa sekcja: { html, lnk } albo null (mniej niż 2 aktualne wiersze)
function sekcja(D, I) {
  if (!D) return null;
  const W = D.W.filter(Boolean).slice(0, MAX); if (W.length < 2) return null;
  const wst = W.some(w => w.w), wid = W.length <= WIDOCZNE ? W.length : D.wid || 3;
  const rz = w => {
    const kw = w.kwTxt || I.zlc(w.kw()), tx = `<span><b>${esc(w.nazwa)}</b><small>${w.op.map(x => esc(x).replace(/ (?=(?:zł|W|szt\.|prań|rocznie)(?:[\s:,]|$))/g, '\u00a0')).join('<br>')}</small></span><span class="k"><b>${esc(kw)}</b>${w.pod ? `<small>${esc(w.pod)}</small>` : ''}${w.w ? '<u>Wstaw</u>' : ''}</span>`;
    return w.w ? `<button type="button" class="w" aria-pressed="false" data-do="${w.do}" data-w="${esc(JSON.stringify(Object.assign({}, w.w, { zrl: w.zrl })))}">${tx}</button>` : `<div class="w" data-do="${w.do}">${tx}</div>`;
  };
  return { lnk: D.lnk || 'wybierz inny przykład ↓', html: `
<section class="card inne" id="przyklady" aria-labelledby="hip">
 <h2 id="hip">${esc(D.h || 'Inne przykłady')}</h2>
 <p class="op">${esc(D.op || 'Dotknij – wstawimy te liczby do kalkulatora.')}</p>
 <div class="l">${W.slice(0, wid).map(rz).join('')}${W.length > wid ? `<details><summary>Więcej przykładów (${W.length - wid}) <span aria-hidden="true">▾</span></summary><div class="l">${W.slice(wid).map(rz).join('')}</div></details>` : ''}</div>
 <p class="st">${esc(D.st(W))}</p>
</section>`, wst };
}
module.exports = { wiersze, sekcja, IDS, MAX };
