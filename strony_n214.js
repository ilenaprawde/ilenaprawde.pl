// Ile Naprawdę – N214: „miejsca, do których ludzie wracają” (etap I). Używa zbuduj.js.
//  • ranking(I)        – RANKING OSZCZĘDNOŚCI z dane.js przeliczony TYM SAMYM wzorem co kalkulatory (ILE.licz) → /oszczednosci/
//  • okazje(I, dzis)   – DOBRE OKAZJE z dane.js (OKAZJE + OFERTY_START), bez ofert po terminie → /okazje/
//  • wyroznione(OK)    – N252: „Najlepsze teraz” (3 oferty: najpierw wyr:true, potem najwyższa kwota, przy remisie najbliższy termin) + reszta
//  • ics(o, dzis)      – plik kalendarza „Ustaw przypomnienie” (N252; 3 dni przed końcem darmowego/promocyjnego okresu, gdy zaczniesz dziś; N324: zakup/bilety z datą „do” – przed końcem promocji, oferta stała bez terminu – bez przypomnienia, przypTryb) – przypomina kalendarz telefonu, my nic nie wysyłamy
//  • filmWynik(...)    – „W filmie #N (data) wyszło: …” (N291, dawniej „Wynik z filmu”) i „Według dzisiejszych cen” na stronie kalkulatora (adres odcinka /N prowadzi do kalkulatora)
//  • ikona(nazwa)      – ikony Tabler (MIT) z ikony_strona.json jako wbudowane SVG
'use strict';
const fs = require('fs');

const IK = JSON.parse(fs.readFileSync(__dirname + '/ikony_strona.json', 'utf8')).ikony;
const ikona = (n, kl = 'tik') => `<svg class="${kl}" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">${(IK[n] || IK.calculator).map(d => `<path d="${d}"/>`).join('')}</svg>`;

// kwoty: bez groszy od 10 zł („1 057 zł”), z groszami poniżej („4,27 zł”); spacja niełamliwa przed „zł”
const kwota = v => (Math.abs(v) < 9.995 ? v.toLocaleString('pl-PL', { minimumFractionDigits: 2, maximumFractionDigits: 2 }) : Math.round(v).toLocaleString('pl-PL')).replace(/\s/g, ' ') + ' zł';
const dataPL = iso => { const [y, m, d] = String(iso).slice(0, 10).split('-'); return `${d}.${m}.${y}`; };

// ---------- RANKING ----------
function ranking(I) {
  const { RANKING, KALK, licz } = I;
  const out = [], uwagi = [];
  RANKING.forEach(p => {
    const c = KALK.find(k => k.id === p.k);
    if (!c) { uwagi.push(`ranking: nieznany kalkulator ${p.k} (${p.id})`); return; }
    let rok = NaN;
    try {
      if (p.ab) rok = Math.abs(licz(c, Object.assign({}, p.zm, p.ab[0])).r.sv - licz(c, Object.assign({}, p.zm, p.ab[1])).r.sv);
      else { const { r, v } = licz(c, p.zm || {}); rok = p.rok ? p.rok(r, v) : Math.abs(r.sv); }
    } catch (e) { rok = NaN; }
    if (!(rok > 0) || !isFinite(rok)) { uwagi.push(`ranking: ${p.id} – brak kwoty (${rok})`); return; }
    const q = p.zm ? '?' + new URLSearchParams(Object.assign({}, p.zm, p.ab ? p.ab[1] : {})).toString() : (p.ab ? '?' + new URLSearchParams(p.ab[1]).toString() : '');
    out.push(Object.assign({}, p, { kw: Math.round(rok * 100) / 100, url: `/kalkulatory/${c.id}/${q}` }));
  });
  // kolejność: od największej rocznej kwoty; grupa wykluczająca stoi razem, w miejscu swojej największej pozycji
  const maxG = {}; out.forEach(p => { if (p.g) maxG[p.g] = Math.max(maxG[p.g] || 0, p.kw); });
  out.sort((a, b) => (b.g ? maxG[b.g] : b.kw) - (a.g ? maxG[a.g] : a.kw) || (a.g === b.g ? b.kw - a.kw : 0));
  return { pozycje: out, uwagi };
}
// odcinki bez decyzji (ani w RANKING, ani w RANKING_POMIN) – build wypisuje UWAGA
const bezDecyzji = I => I.ODCINKI.filter(o => !o.plan && o.id && !I.RANKING.some(p => p.nr === o.nr) && !I.RANKING_POMIN[o.nr]).map(o => o.nr);

// ---------- OKAZJE ----------
// kolejność: od najwyższej kwoty, przy remisie najbliższy termin (bez terminu – na końcu)
const poKwocie = (a, b) => b.zysk - a.zysk || (a.do || '9999') .localeCompare(b.do || '9999');
function okazje(I, dzis) {
  return I.OKAZJE.map(I.okazja).filter(o => o && (!o.do || o.do >= dzis) && o.zysk > 0).sort(poKwocie);
}
// N252: „Najlepsze teraz” – 3 wyróżnione: pole wyr:true (w kolejności kwot), wolne miejsca = najwyższa kwota (remis → najbliższy termin); reszta niżej
const WYR_ILE = 3;   // N282b (decyzja Pawła 3.12.2026 – „Okazje też bez limitu”): bez limitu aktywnych ofert (wcześniej ostrzeżenie > 20, błąd > 25)
const jestAtrakcja = o => o.kat === 'atrakcje';   // N282: atrakcje dla rodzin – filtr „Twoje województwo”
// N400: przy włączonym „W okolicy” (dane/w_okolicy.json) atrakcje są w /weekend/<woj>/ – /okazje/, główna, Tygodnik i kanał TG („Najlepsze teraz”) biorą tylko okazje ogólnopolskie;
//   miejsce(o) → {sc, kotw} = adres i kotwica karty okazji (post FB, wiadomości, obrazek). Wyłączone = bez zmian.
const naOkazjach = (OK, wl) => (wl === undefined ? require('./strony_weekend.js').OKOL() : wl) ? OK.filter(o => !jestAtrakcja(o)) : OK;
const miejsce = (o, wl) => require('./strony_atrakcje.js').miejsce(o, wl);
// N282b: data dodania karty – przełącznik „Najnowsze” na /okazje/ (dod = karta ręczna, auto = dodana przez automat; brak → '' = na końcu)
const dataDodania = o => o.dod || o.auto || '';
// kolejność „Najnowsze”: najnowsza data dodania, przy remisie kolejność „Najlepsze” (indeks w OK), bez daty – na końcu
const najnowsze = OK => OK.map((o, i) => [o, i]).sort((a, b) => (dataDodania(b[0]) || '0').localeCompare(dataDodania(a[0]) || '0') || a[1] - b[1]).map(x => x[0]);
function wyroznione(OK) {
  const wyr = OK.filter(o => o.wyr).slice(0, WYR_ILE);
  OK.forEach(o => { if (wyr.length < WYR_ILE && !wyr.includes(o)) wyr.push(o); });
  return { wyr, reszta: OK.filter(o => !wyr.includes(o)) };
}
// data przypomnienia: dziś + długość okresu − 3 dni (RRRR-MM-DD); N261: tydz (1–7, dzień tygodnia) = oferta stała w ten dzień → najbliższy taki dzień po dziś; w JS strony ta sama funkcja (ICS_JS)
const ICS_JS = `function icsDzien(dzis,dni,mm,termin,tydz){var t=new Date(dzis+'T12:00:00Z');if(tydz>0){do{t.setUTCDate(t.getUTCDate()+1)}while((t.getUTCDay()||7)!==tydz);return t.toISOString().slice(0,10)}if(termin){var x=new Date(termin+'T12:00:00Z');x.setUTCDate(x.getUTCDate()-3);t.setUTCDate(t.getUTCDate()+1);return(x>t?x:t).toISOString().slice(0,10)}if(mm>0){var d=t.getUTCDate();t.setUTCDate(1);t.setUTCMonth(t.getUTCMonth()+mm);t.setUTCDate(Math.min(d,new Date(Date.UTC(t.getUTCFullYear(),t.getUTCMonth()+1,0)).getUTCDate()));t.setUTCDate(t.getUTCDate()-3)}else t.setUTCDate(t.getUTCDate()+Math.max(1,dni-3));return t.toISOString().slice(0,10)}
function icsTekst(o,dzis,teraz){var dz=icsDzien(dzis,o.dni,o.mm,(o.termin||o.kon)&&o.do,o.tydz),y=+dz.slice(0,4),m=+dz.slice(5,7),d=+dz.slice(8,10);
var h=+new Intl.DateTimeFormat('en-GB',{timeZone:'Europe/Warsaw',hour:'2-digit',hourCycle:'h23'}).format(new Date(Date.UTC(y,m-1,d,12)))-12;
var p=function(n){return(n<10?'0':'')+n},st=new Date(Date.UTC(y,m-1,d,18-h,0,0)),en=new Date(st.getTime()+9e5),f=function(x){return x.toISOString().replace(/[-:]/g,'').slice(0,15)+'Z'};
var e=function(s){return String(s).replace(/\\\\/g,'\\\\\\\\').replace(/;/g,'\\\\;').replace(/,/g,'\\\\,').replace(/\\n/g,'\\\\n')};
var zw=function(l){var b=new TextEncoder(),w=[],cur='',n=0;for(var ch of l){var k=b.encode(ch).length;if(n+k>(w.length?74:75)){w.push(cur);cur='';n=0}cur+=ch;n+=k}w.push(cur);return w.join('\\r\\n ')};
var L=['BEGIN:VCALENDAR','VERSION:2.0','PRODID:-//Ile Naprawde//Dobre okazje//PL','CALSCALE:GREGORIAN','METHOD:PUBLISH','BEGIN:VEVENT',
'UID:okazja-'+o.id+'-'+dzis.replace(/-/g,'')+'@ilenaprawde.pl','DTSTAMP:'+f(teraz),'DTSTART:'+f(st),'DTEND:'+f(en),
'SUMMARY:'+e((o.tydz?'Przypomnienie – ':o.kon?'Kończy się promocja – ':o.termin?'Zbliża się termin – ':'Za 3 dni koniec '+(o.okr||'promocji')+' – ')+o.t),
'DESCRIPTION:'+e((o.tydz?[o.war||'']:o.kon?['Promocja trwa do '+o.do.slice(8,10)+'.'+o.do.slice(5,7)+'.'+o.do.slice(0,4)+'. Ostatnie dni, żeby skorzystać.',o.war||'']:o.termin?['Ostatnie dni, żeby skorzystać.']:[o.po||'',o.odn===false?'':'Jeśli nie chcesz płacić dalej – zrezygnuj przed tą datą.',o.rez?'Rezygnacja i zarządzanie: '+o.rez:'']).filter(Boolean).concat('Szczegóły: ilenaprawde.pl/'+(o.adr||'okazje/#o-'+o.id)).join('\\n')),
'URL:https://ilenaprawde.pl/'+(o.adr||'okazje/#o-'+o.id),'BEGIN:VALARM','ACTION:DISPLAY','DESCRIPTION:'+e(o.t),'TRIGGER:-PT0M','END:VALARM','END:VEVENT','END:VCALENDAR'];
return L.map(zw).join('\\r\\n')+'\\r\\n'}`;
const ICS = new Function(ICS_JS + '; return { icsDzien, icsTekst };')();
// N324: rodzaj przypomnienia na /okazje/ – 'tydz' (oferta w dany dzień tygodnia), 'termin' (stały termin wpłaty, np. RTV),
//   'okres' (darmowy/promocyjny okres albo subskrypcja – liczony od dziś: „3 dni przed końcem darmowego okresu”),
//   'koniec' (zakup, bilety, alternatywa z datą „do” – przypomnienie przed końcem promocji, z daty „do” karty, nie „dziś + okres”),
//   '' (oferta stała bez terminu – bez przypomnienia: nie ma czego pilnować)
const przypTryb = (o, I) => o.tydz ? 'tydz' : o.termin && o.do ? 'termin' : (I.okazjaStart(o) || o.okr) ? 'okres' : o.do ? 'koniec' : '';

// ---------- „Wynik z filmu” / „Według dzisiejszych cen” na stronie kalkulatora ----------
// Dzisiejszy wynik = ten sam kalkulator z polami filmu (params odcinka), ceny w polach domyślnych aktualizuje cotygodniowy automat.
// Pokazujemy go tylko, gdy ceny kalkulatora są śledzone (data sprawdzenia znana) i zmiana jest realna (0,5%–30%) – większa różnica = inne założenia niż w filmie, wtedy tylko wynik z filmu.
// N287/N291: okres wyniku filmu słowami – JEDEN szablon dla FAQ „Ile wyszło w filmie?” (zbuduj.js → wynikSlowami) i ramki „W filmie #N wyszło” (filmWynik).
// „163 zł za podróż tam i z powrotem”, „211 zł rocznie”, „różnica 147 zł rocznie” – nigdy „kwota / jednostka”.
const OKRES_ZD = { rok: 'rocznie', 'miesiąc': 'miesięcznie', 'tydzień': 'za tydzień', sezon: 'za sezon', osoba: 'na osobę', noc: 'za noc', '100 km': 'na 100 km', kg: 'na kilogramie', 'kg mięsa': 'na kilogramie mięsa', paczka: 'na paczce', 'zamówienie': 'na zamówieniu', jednorazowo: 'jednorazowo', zakup: 'przy zakupie', zwrot: 'za zwrot', ferie: 'za ferie', Wigilia: 'za Wigilię', '1. miesiąc': 'w 1. miesiącu', '3 mies.': 'za 3 miesiące', '30 rat': 'za 30 rat', 'lata 3–5': 'za lata 3–5', 'minuta pokazu': 'za minutę pokazu', 'tam i z powrotem': 'za podróż tam i z powrotem', '14 dni świąt': 'za 14 dni świąt', 'rok temu': 'w porównaniu z rokiem temu', opakowanie: 'na opakowaniu' };
const okresZd = o => OKRES_ZD[o] || (/^\d/.test(o || '') ? (/(lat|lata)$/.test(o) ? 'przez ' : 'za ') + o : o ? 'za ' + o : '');
// kwota z okresem słowami; fmt = formatowanie kwoty, b = opakowanie kwoty (np. <b>), pod = podpis odcinka (okres już w podpisie → bez powtórki)
function kwotaFilmu(o, { kw = o.kwota, fmt = kwota, b = x => x, pod = '' } = {}) {
  const t = o.typ || 'koszt', pl = String(pod || '').toLowerCase();
  const per = okresZd(o.okres), rdz = per.replace(/^(za|na|przez|w|przy) /, '');
  let am = (t === 'roznica' && !/^różnic/.test(pl) ? 'różnica ' : '') + b(fmt(kw));
  if (per && !pl.includes(rdz.toLowerCase()) && !(rdz === 'rocznie' && /roczn/.test(pl)) && !(rdz === 'miesięcznie' && /miesięczn/.test(pl))) am += ' ' + per;
  return am;
}

function filmWynik(c, I, { opub, sprawdzone, dataPradu }) {
  const odc = I.ODCINKI.filter(o => o.id === c.id && !o.plan && !o.href && opub(o) && (o.typ || 'koszt') !== 'razy' && (o.typ || 'koszt') !== 'procent' && typeof o.kwota === 'number').sort((a, b) => b.nr - a.nr).slice(0, 2);
  if (!odc.length) return '';
  const dataCen = sprawdzone[c.id] ? dataPL(sprawdzone[c.id]) : ((/(?:Ceny|Kwoty) w polach domyślnych \(stan na (\d{2}\.\d{2}\.\d{4})\)/.exec(c.s || '') || [])[1] || (c.in.some(x => x === I.PRAD) ? dataPradu : null));
  const wiersze = odc.map(o => {
    let dzis = '';
    if (dataCen) {
      try {
        const v = I.wynikDzis(o), roz = Math.abs(v - o.kwota) / o.kwota;   // tylko odcinki z mapy DZIS (dane.js)
        if (v != null && isFinite(v) && v > 0 && roz >= 0.005 && roz <= 0.3) dzis = ` <span class="zf-dz">Według dzisiejszych cen (${dataCen}): ${kwotaFilmu(o, { kw: v, b: x => `<b>${x}</b>` })}</span>`;
      } catch (e) { /* bez dzisiejszego wyniku */ }
    }
    return `<p class="zfilmu"><span class="zf-f">W filmie #${o.nr} (${dataPL(o.pa)}) wyszło: ${kwotaFilmu(o, { b: x => `<b>${x}</b>` })}</span>${dzis}${o.uw ? ` <span class="zf-uw">${o.uw}</span>` : ''}</p>`;   // N338c: uw = jedno zdanie, skąd różnica między filmem a dzisiejszym wynikiem (pole w ODCINKI)
  });
  return wiersze.join('');
}

// ---------- N332: kafelki filmów – JEDNA kwota zgodna z okładką ----------
// kwoty w tekście („839 zł”, „−678 zł”, „0,89 zł”, „1 759 zł”) jako liczby; zgodne = ta sama kwota po zaokrągleniu (do 1 zł albo 1%)
const kwotyTekstu = t => [...String(t || '').replace(/\u00a0|\u202f/g, ' ').matchAll(/(\d[\d ]*(?:,\d+)?)\s*zł/g)].map(m => parseFloat(m[1].replace(/ /g, '').replace(',', '.'))).filter(isFinite);
const zgodneKwoty = (a, b) => Math.abs(a - b) <= Math.max(0.5, 0.01 * Math.max(Math.abs(a), Math.abs(b))) || Math.round(a) === Math.round(b);
// tytuł na kafelek: bez dopisku z liczbą w nawiasie na końcu („Garaż przy domu: grzać czy nie? (678 zł)” → „Garaż przy domu: grzać czy nie?”) – kwota stoi niżej
const tytulBezKwoty = t => String(t || '').replace(/\s*\([^()]*\d[^()]*\)\s*$/, '').trim();
// tytuł kafelka: tytuł filmu bez nawiasu z kwotą; gdy wciąż ma kwotę spoza okładki („dopłać 5 zł, oszczędź 171 zł”) – krótka nazwa odcinka (o.nazwa)
const zOkladki = okl => okl ? kwotyTekstu([okl.big, okl.sub].join(' ')) : [];   // duża kwota i zdanie okładki (bez pieczątki)
function tytulKafelka(o, okl, zapas) {
  const t = tytulBezKwoty(o.tytul || o.nazwa || zapas), k = zOkladki(okl), obce = x => kwotyTekstu(x).some(a => !k.some(b => zgodneKwoty(a, b)));
  if (okl && obce(t) && o.nazwa && !obce(tytulBezKwoty(o.nazwa))) return tytulBezKwoty(o.nazwa);
  return t;
}
// tekst kwoty na kafelku filmu: wynik filmu (w.tekst), gdy jego kwota jest DUŻĄ kwotą okładki (okl.big); inaczej zdanie z okładki (big + sub),
// żeby czytelnik nie widział dwóch różnych kwot (okładka 839 zł, podpis „678 zł mniej”). Bez okładki – wynik filmu.
function kafelFilmu(w, okl) {
  if (!okl || !okl.big) return w ? { tekst: w.tekst, zielone: w.zielone, z: 'wynik' } : null;
  const kOkl = kwotyTekstu(okl.big), kW = w ? kwotyTekstu(w.tekst) : [];
  if (w && kW.length && kW.every(a => kOkl.some(b => zgodneKwoty(a, b)))) return { tekst: w.tekst, zielone: w.zielone, z: 'wynik' };
  const sub = String(okl.sub || '').trim();
  return { tekst: (okl.big + (sub ? ' ' + sub : '')).replace(/\s+/g, ' '), zielone: false, z: 'okladka' };
}

module.exports = { kwotyTekstu, zgodneKwoty, tytulBezKwoty, tytulKafelka, zOkladki, kafelFilmu, ikona, kwota, dataPL, ranking, bezDecyzji, okazje, wyroznione, WYR_ILE, jestAtrakcja, naOkazjach, miejsce, dataDodania, najnowsze, ICS_JS, ICS, przypTryb, filmWynik, OKRES_ZD, okresZd, kwotaFilmu };
