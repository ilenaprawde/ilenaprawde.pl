// N400 (decyzja właściciela 23.12.2026): atrakcje dla rodzin (OKAZJE w dane.js, kat:'atrakcje') pokazujemy w „W okolicy”, a „Okazje” zostają ogólnopolskie.
// JEDNO źródło: OKAZJE – zbiera, sprawdza, zmienia i wygasza je automat fabryki (silnik/okazje.py); tu tylko zamiana wiersza OKAZJE na kartę „W okolicy”.
// Używa strony_okolica.js (dane → dodaj). Przełącznik ten sam co N399: dane/w_okolicy.json. Test: node test_okolica.js.
//
// Dni – z warunków oferty, nic nie zgadujemy. Pola karty OKAZJE (opcjonalne): wtyg = dni tygodnia ze strony organizatora ('12345', '7' = niedziela), nie = daty zamknięcia ('2026-12-23 …'), miasto.
// Kolejność: 1) bilet na sezon RRRR albo zakup z wyprzedzeniem → karta bez dnia, wyraźnie „Nie na dziś”; 2) wtyg / tydz / „pon.–pt.” / „codziennie” → konkretne dni
// (bez świąt ustawowych, Wigilii, Wielkiej Soboty i sylwestra; „poza feriami i dniami wolnymi od szkoły” – także bez nich); 3) niejasne → „W dniu, który wybierzesz”.
'use strict';
const SW = require('./strony_weekend.js');
const { WOJ, dataKr, slug } = SW;
const plus = (d, n) => { const x = new Date(d + 'T12:00:00Z'); x.setUTCDate(x.getUTCDate() + n); return x.toISOString().slice(0, 10); };
const dt = d => new Date(d + 'T12:00:00Z').getUTCDay() || 7;   // 1 = poniedziałek … 7 = niedziela
const norma = t => String(t || '').toLowerCase().replace(/[^a-ząćęłńóśźż0-9]+/g, ' ').trim();

// ---------- kalendarz ----------
function wielkanoc(r) { const a = r % 19, b = Math.floor(r / 100), c = r % 100, d = Math.floor(b / 4), e = b % 4, f = Math.floor((b + 8) / 25), g = Math.floor((b - f + 1) / 3), h = (19 * a + b - d - g + 15) % 30, i = Math.floor(c / 4), k = c % 4, l = (32 + 2 * e + 2 * i - h - k) % 7, m = Math.floor((a + 11 * h + 22 * l) / 451), n = h + l - 7 * m + 114; return `${r}-${String(Math.floor(n / 31)).padStart(2, '0')}-${String(n % 31 + 1).padStart(2, '0')}`; }
const swieto = d => { const w = wielkanoc(+d.slice(0, 4)); return ['01-01', '01-06', '05-01', '05-03', '08-15', '11-01', '11-11', '12-24', '12-25', '12-26', '12-31'].includes(d.slice(5)) || [plus(w, -1), w, plus(w, 1), plus(w, 49), plus(w, 60)].includes(d); };
// dni wolne od szkoły: przerwa świąteczna 23–31.12, wielkanocna (czwartek–wtorek), wakacje (po ostatnim piątku czerwca) i ferie województwa (dane/ferie.json)
function bezSzkoly(d, woj, ferie) {
  const r = d.slice(0, 4), w = wielkanoc(+r); let k = r + '-06-30'; while (dt(k) !== 5) k = plus(k, -1);
  return (d >= r + '-12-23') || (d >= plus(w, -3) && d <= plus(w, 2)) || (d > k && d < r + '-09-01') || ((ferie || {}).terminy || []).some(t => t.woj.includes(woj) && t.od <= d && d <= t.do);
}

// ---------- warunki dni ----------
const HORYZONT = 14, MAX_DNI = 35, SZUKAJ = 60;
const tekstO = o => [o.t, o.war, o.kiedy].filter(Boolean).join(' | ');
function wtyg(o) {   // → [dni tygodnia] albo null (nie wiadomo)
  if (/^[1-7]+$/.test(o.wtyg || '')) return [...new Set(String(o.wtyg).split('').map(Number))].sort();
  if (o.tydz >= 1 && o.tydz <= 7) return [o.tydz];
  const t = tekstO(o);
  if (/\b(pon\.?|pn\.?|poniedział\S*)\s*(–|-|do)\s*(pt\b|piąt)|dni powszednie|dni robocze/i.test(t)) return [1, 2, 3, 4, 5];
  if (/\bcodziennie\b|każdego dnia|siedem dni w tygodniu/i.test(t)) return [1, 2, 3, 4, 5, 6, 7];
  return null;
}
// → { dni, tg } konkretne dni | { wyp } zakup min. N dni przed wizytą | { rok } bilet na sezon | {} nie wiadomo
function dniOferty(o, woj, dzis, kon, ferie) {
  const t = tekstO(o), s = /sezon\S*[^.;|]{0,20}?\b(20\d\d)\b/i.exec(t), w = /(?:min\.?|minimum|co najmniej|najpóźniej)\s*(\d{1,3}) dni (?:przed|wcześniej)/i.exec(t);
  if (s) return { rok: +s[1] };
  if (w) return { wyp: +w[1] };
  const W = wtyg(o); if (!W) return {};
  const c = /cennik na (20\d\d) r/i.exec(t), rok = c && `${c[1]}-12-31`, stop = [o.do, rok && String(o.zrd || '') <= rok ? rok : ''].filter(Boolean).sort()[0] || '9999';   // cennik tylko na ten rok – dalszych dni nie obiecujemy, dopóki automat nie sprawdzi ceny w nowym roku
  const szkola = /woln\S* od szkoły|(poza|oprócz|bez|nie w)[^.|]*feri/i.test(t), nie = String(o.nie || '').split(/[ ,]+/);
  const mozna = d => d <= stop && W.includes(dt(d)) && !swieto(d) && !nie.includes(d) && !(szkola && bezSzkoly(d, woj, ferie));
  const dni = []; for (let d = dzis; d <= kon; d = plus(d, 1)) if (mozna(d)) dni.push(d);
  if (!dni.length) for (let i = 1; i <= SZUKAJ && !dni.length; i++) if (mozna(plus(kon, i))) dni.push(plus(kon, i));   // np. „w środy poza feriami” – najbliższy taki dzień
  return dni.length ? { dni, tg: W.length === 7 ? [7] : W.length < 6 && !W.includes(7) ? W : [] } : {};
}

// ---------- wiersz OKAZJE → karta ----------
const nazwaO = o => (i => i > 2 ? o.t.slice(0, i) : o.t)(o.t.indexOf(': '));
function miastoO(o, woj) {
  if (o.miasto) return o.miasto;
  const n = nazwaO(o), m = /\(([^)]+)\)/.exec(n); if (m) return m[1].trim();
  const x = SW.miastaWoj(woj); return x.m.concat(x.g).filter(v => norma(n).includes(norma(v))).sort((a, b) => b.length - a.length)[0] || '';
}
// cena „X zł zamiast Y zł” z warunku – tylko gdy Y − X = kwota z karty (zysk, liczy ją automat); inaczej pokazujemy samo „N zł taniej niż zwykle”
// (przy zakupie z wyprzedzeniem zawsze to drugie: cena zależy od dnia wizyty, a oszczędność jest stała)
function ceny(o) {
  const t = String(o.war || ''), l = s => +s.replace(/\s/g, '').replace(',', '.');
  for (const m of t.matchAll(/(\d[\d ]*(?:,\d\d?)?) zł(?=([^.;]*?) zamiast (\d[\d ]*(?:,\d\d?)?) zł)/g)) { const a = l(m[1]), b = l(m[3]); if (Math.abs(b - a - o.zysk) < 0.5) return { kw: a, zw: b }; }
  return null;
}
const adres = u => /^https?:/.test(u) ? u : 'https://' + u;
const host = u => { try { return new URL(adres(u)).hostname.replace(/^www\./, ''); } catch (e) { return ''; } };
const hostWsp = (a, b) => !!a && !!b && (a === b || a.endsWith('.' + b) || b.endsWith('.' + a));
function kartaZ(o, z, dzis, kon, ferie) {
  const W = WOJ.find(w => w[0] === o.woj); if (!W) return null;
  const woj = W[1], miasto = miastoO(o, woj), D = dniOferty(o, woj, dzis, kon, ferie), c = D.wyp ? null : ceny(o), org = nazwaO(o).replace(/\s*\([^)]*\)/, ''), t2 = [o.t, o.dla, o.war].join(' ');
  const rodz = /2\s?\+\s?2|2 dorosłych i 2 dzieci/.test(t2), os = !rodz && /za osobę|od osoby/.test(t2), kto = rodz ? 'rodzina 2+2' : os ? 'za osobę' : '', proc = c ? Math.round(100 * (c.zw - c.kw) / c.zw) : undefined;
  const k = { id: o.id, woj, wojN: o.woj, miasto, t: o.t, org, url: adres(o.zr), kat: o.ik === 'swimming' ? 'basen' : 'rozrywka', rodzaj: 'taniej', kw: c ? c.kw : null, ...(c ? { zw: c.zw, proc } : {}),
    pod: c ? `${kto ? kto + ' ' : ''}zamiast ${SW.kwota(c.zw).replace('\u00a0', ' ')}` : String(z.b || 'taniej niż zwykle').replace(/\.$/, '') + (kto ? ' · ' + kto : ''), ...(c ? { osz: o.zysk, za: rodz ? 'rodzina' : os ? 'osoba' : 'brak' } : { kwT: z.k }),
    dla: rodz || /rodzin|dzieci/i.test(o.dla || '') ? 'dzieci' : 'wszyscy', dzieci: false, sek: proc >= 30 ? 0 : 2, opis: 'Dla kogo: ' + (o.dla || '').charAt(0).toLowerCase() + (o.dla || '').slice(1), war: o.war || '', rez: '', podstawa: '', co: null, cr: null, zrd: o.zrd, stala: true, atr: true, nr: o.nr || null,
    bg: !!D.dni, dni: (D.dni || []).map(d => ({ d })), okDo: o.do || '', okKiedy: o.kiedy || '' };
  if (D.tg && D.tg.length) k.tyg = D.tg;
  if (!D.dni) k.bezD = { wyp: D.wyp || 0, rok: D.rok || 0, do: o.do || '' };
  return k;
}
// ta sama oferta tego samego miejsca w danych „W okolicy”: województwo, miasto, cena i cena zwykła, nazwa miejsca w tytule i ta sama strona organizatora. Ta sama reguła: fabryka silnik/okazje.py → blizniak_atrakcji
const taSamaAtr = (k, a) => a.kw != null && k.woj === a.woj && k.miasto === a.miasto && k.kw === a.kw && k.zw === a.zw && norma(k.t).includes(norma(a.org)) && hostWsp(host(k.url), host(a.url));

// lista kart „W okolicy” + atrakcje. Dubel = jedna karta (dni i godziny z „W okolicy” – dokładniejsze; dawny adres atrakcji działa); „❌ Usuń” Pawła na atrakcji zdejmuje też jej dubel.
function dodaj(karty, I, dzis, ferie) {
  const kw = require('./strony_n214.js').kwota, ost = [].concat(...karty.map(k => k.dni.map(d => d.d))).sort().pop() || '', kon = [plus(dzis, MAX_DNI), [plus(dzis, HORYZONT - 1), ost].sort().pop()].sort()[0];
  const zrob = o => { const x = I.okazja(o); return x && kartaZ(x, I.okazjaZdanie(x, kw), dzis, kon, ferie); }, A = I.OKAZJE.filter(o => o.kat === 'atrakcje');
  const us = A.filter(o => o.stan === 'usunieta_przez_pawla').map(o => zrob(Object.assign({}, o, { stan: undefined }))).filter(Boolean), out = karty.filter(k => !us.some(a => taSamaAtr(k, a)));
  aktywne(I, dzis).map(zrob).filter(Boolean).forEach(a => {
    if (!a.miasto) throw new Error(`W okolicy: atrakcja ${a.id} bez miasta (pole miasto w OKAZJE, dane.js, albo „Nazwa (Miasto): …” w tytule) – N400`);
    const x = out.find(k => taSamaAtr(k, a) || k.id === a.id);
    if (x) { x.al = (x.al || []).concat(a.id === x.id ? [] : a.id); x.nr = x.nr || a.nr; return; }
    const dni = a.dni.map(d => ({ d: d.d, od: '', do: '', g: '' }));
    out.push(Object.assign(a, { dni, al: [], cz: [{ dni: dni.map(d => d.d), war: a.war, rez: '' }] }));
  });
  return out;
}
const aktywne = (I, dzis) => I.OKAZJE.filter(o => o.kat === 'atrakcje').map(I.okazja).filter(o => o && (!o.do || o.do >= dzis) && o.zysk > 0 && WOJ.some(w => w[0] === o.woj));
// gdzie na stronie jest okazja: atrakcja przy włączonym „W okolicy” → strona województwa, inaczej /okazje/ (posty FB, kanał TG, przypomnienia, obrazki)
function miejsce(o, wl = SW.OKOL()) { const w = o && o.kat === 'atrakcje' && wl && WOJ.find(x => x[0] === o.woj); return w ? { sc: `/weekend/${w[1]}/`, kotw: 'w-' + o.id } : { sc: '/okazje/', kotw: 'o-' + o.id }; }

// linijki karty (haczyk warHtml w strony_okolica.js): co znaczy brak dnia, do kiedy, warunki
function linie(k, esc) {
  const b = k.bezD, w = (n, t) => `<p class="we-w"><b>${n}:</b> ${t}</p>`;
  return (b && b.wyp ? w('Nie na dziś', `ta cena działa, gdy kupisz bilet co najmniej ${b.wyp} dni przed wizytą.`) : b && b.rok > 0 ? w('Nie na dziś', `kupujesz teraz, a wchodzisz w sezonie ${b.rok}.`) : b && !b.rok ? w('Dzień i godziny', 'sprawdź u organizatora.') : '')
    + (k.okDo ? w('Do kiedy', dataKr(k.okDo) + '.' + k.okDo.slice(0, 4)) : k.okKiedy && !(b && b.wyp) ? w('Do kiedy', esc(k.okKiedy)) : '') + (k.war ? w('Warunki', SW.linie(k.war, esc)) : '');
}
module.exports = { dodaj, aktywne, miejsce, linie, kartaZ, dniOferty, wtyg, ceny, miastoO, taSamaAtr, swieto, bezSzkoly, slug };
