#!/usr/bin/env node
// Ile Naprawdę – generator statycznych stron z dane.js. Uruchom w katalogu repo:  node zbuduj.js
// Tworzy: index.html, 404.html, kalkulatory/<id>/index.html, <nr>/index.html (krótkie adresy odcinków), sitemap.xml, robots.txt.
// Nie ruszaj tych plików ręcznie – edytuj dane.js (KALK, ODCINKI) i uruchom generator ponownie.
// SEO (N226): tytuły/opisy pod frazy z Google – seo_frazy.js; po budowie: node test_seo.js (tytuły, opisy, canonical, sitemap, JSON-LD, linki, frazy).
const fs = require('fs');
const path = require('path');
global.window = {};
require('./dane.js');
// N408: data przy cenach z automatu = dzień ostatniego udanego odczytu (jak w „i”), zanim cokolwiek się zbuduje
const STANY = (() => { try { return require('./strony_info.js').stanyAuto(window.ILE, JSON.parse(fs.readFileSync('dane/ceny_dzis.json', 'utf8'))); } catch (e) { console.log('UWAGA: daty odczytu cen – ' + e.message); return {}; } })();
Object.entries(STANY).forEach(([id, d]) => window.ILE.ustawStan(id, d));
const dataStan = id => { const x = [...new Set([id, 'g12', 'tankowanie'])].filter(i => STANY[i]).map(i => i + ':' + STANY[i]); return x.length ? ` data-stan="${x.join(';')}"` : ''; };
require('./dopiski.js').pytania(window.ILE);   // N396: pytania z żywymi kwotami (kaloryczność opału)
const { KALK, ODCINKI, CATS, KATEGORIE } = window.ILE;
// N219: każdy kalkulator ma kategorię główną (KATALOG w dane.js) – bez niej strona się nie zbuduje
{ const bez = KALK.filter(c => !(c.cat >= 0) || !c.haslo || !c.ik); if (bez.length) throw new Error('Kalkulator bez wpisu w KATALOG (dane.js): ' + bez.map(c => c.id).join(', ')); }
// N226: SEO pod frazy z Google – tytuły (st) i opisy (sd) z seo_frazy.js nakładamy na KALK/KATEGORIE od razu po wczytaniu dane.js,
// więc tytuł, H1, opis, wyszukiwarka i sitemap wideo dostają to samo. Opis-funkcja = żywe liczby z przykładu (ILE.licz);
// gdy nie znajdzie wiersza (zmienione pola kalkulatora), budowa nie pada: zostaje opis z dane.js / automatyczny + UWAGA w logu.
const SEOF = require('./seo_frazy.js');
{
  for (const [id, s] of Object.entries(SEOF.SEO)) {
    const c = KALK.find(k => k.id === id);
    if (!c) { console.log(`UWAGA seo_frazy.js: nie ma kalkulatora „${id}”`); continue; }
    if (s.st) c.st = s.st;
    if (s.h1) c.h1 = s.h1;
    // N326: `i` = pierwsze zdanie pod H1 (odpowiedź na pytanie z Google, ≤ 150 znaków); funkcja = żywe liczby z przykładu, jak `sd`
    if (s.i) {
      try {
        let t = s.i;
        if (typeof t === 'function') { const { v, r } = window.ILE.licz(c); t = t({ c, v, r }); }
        t = String(t).trim();
        if (!t || t.length > 150) throw new Error(`zdanie ma ${t.length} znaków (max 150)`);
        if (/undefined|NaN|null|Infinity/.test(t)) throw new Error('pusta liczba: ' + t);
        c.i = t;
      } catch (e) { console.log(`UWAGA seo_frazy.js: pierwsze zdanie „${id}” – ${e.message}; zostaje zdanie z dane.js`); }
    }
    if (typeof s.sd !== 'function') { if (s.sd) c.sd = s.sd; continue; }
    try {
      const { v, r } = window.ILE.licz(c);
      const wiersz = e => { const l = r.l.find(l => (e instanceof RegExp ? e.test(l[0]) : l[0] === e)); if (!l) throw new Error(`brak wiersza „${e}”`); return [l[0], String(l[1]).replace(/,00(?= zł)/, '')]; };
      const zd = s.sd({ c, v, r, wiersz, w: e => wiersz(e)[1] }).map(z => (/[.!?]$/.test(z) ? z : z + '.'));
      let o = '';
      for (const z of zd) { const n = (o + ' ' + z).trim(); if (n.length > 155) break; o = n; }
      if (!o) throw new Error('pierwsze zdanie ma ponad 155 znaków');
      if (/undefined|NaN|null|Infinity/.test(o)) throw new Error('pusta liczba: ' + o);
      c.sd = o;
    } catch (e) { console.log(`UWAGA seo_frazy.js: opis „${id}” – ${e.message}; zostaje opis ${c.sd ? 'z dane.js' : 'automatyczny'}`); }
  }
  for (const [id, s] of Object.entries(SEOF.SEO_KAT)) { const k = KATEGORIE.find(x => x.id === id); if (k) Object.assign(k, s); else console.log(`UWAGA seo_frazy.js: nie ma kategorii „${id}”`); }
}
// N225: prostota kalkulatorów (zasada nadrzędna N196) – ta sama kontrola co `node test_prostota.js`: pola widoczne 2–4, jedno zdanie wyniku z kwotą na początku,
// bez żargonu, nazwany przykład. Zły identyfikator pola w ZAAW przerywa budowę; reszta wypisuje UWAGA (popraw przed wdrożeniem).
// N287: zdania z szablonów (odmiana, „undefined/NaN”, „0 zł taniej”, „..”) – ta sama kontrola co `node test_zdania.js` (część „szablony”); tu tylko UWAGA
{ try { require('./test_zdania.js').sprawdz(window.ILE).forEach(b => console.log('UWAGA: zdania – ' + b)); } catch (e) { console.log('UWAGA: test zdań – ' + e.message); } }
{ const { bledy } = require('./test_prostota.js').sprawdz(window.ILE); bledy.forEach(b => console.log('UWAGA: prostota – ' + b)); const z = bledy.filter(b => /ZAAW wskazuje/.test(b)); if (z.length) throw new Error('ZAAW (dane.js): ' + z.join('; ')); }
const katDla = c => KATEGORIE[c.cat];
const katUrl = k => `/kategoria/${k.id}/`;

const ORIGIN = 'https://ilenaprawde.pl';
const crypto = require('crypto');
const PRZYP = require('./przypomnij.js');   // N352: „Ustaw przypomnienie” na komputerze – adres Kalendarza Google z tego samego .ics
const V = f => crypto.createHash('md5').update(fs.readFileSync(f)).digest('hex').slice(0, 8);   // znacznik wersji w adresach plików (omija stare pamięci podręczne)
const VER = { css: V('strona.css'), dane: V('dane.js'), app: V('app.js'), ab: V('abonamenty.js'), sz: V('szukaj.js') };
const BEACON = `<!-- Cloudflare Web Analytics (bez ciasteczek; pomijany przy testach automatycznych i ?test=1). Znacznik promocji ?z=fb: na czas wysłania odwiedzin ścieżka to /z-fb/..., potem wraca oryginalny adres --><script>(function(){try{if(window.__nb||navigator.webdriver||/[?&]test=1(&|$)/.test(location.search))return}catch(e){}try{var q=location.search,ls=window.localStorage,cicho=/[?&]nieliczmnie=cicho(&|$)/.test(q),stop=/[?&]nieliczmnie(=|&|$)/.test(q),wroc=/[?&]liczmnie(=|&|$)/.test(q);function msg(t){if(cicho)return;var d=document.createElement('div');d.setAttribute('role','status');d.textContent=t;d.style.cssText='position:fixed;left:50%;bottom:20px;transform:translateX(-50%);z-index:2147483647;background:#0F1115;color:#F4EFE3;font:600 14px system-ui,sans-serif;padding:12px 18px;border-radius:12px;box-shadow:0 4px 18px #0006;max-width:90vw;text-align:center';document.body.appendChild(d);setTimeout(function(){d.remove()},6000)}if(wroc){try{ls.removeItem('nie_licz')}catch(e){}msg('Ta przeglądarka jest znów liczona w statystykach.')}else if(stop){try{ls.setItem('nie_licz','1')}catch(e){}msg('Ta przeglądarka nie jest liczona w statystykach.');return}else if(ls.getItem('nie_licz')==='1')return}catch(e){}var o=null;try{var m=/[?&]z=([a-z]{2,12})(&|$)/i.exec(location.search);if(m&&history.replaceState){o=location.pathname+location.search+location.hash;window.__p0=o;history.replaceState(null,'','/z-'+m[1].toLowerCase()+location.pathname+location.search)}}catch(e){}function back(){if(o){try{history.replaceState(null,'',o)}catch(e){}o=null}}try{new PerformanceObserver(function(l,ob){l.getEntries().forEach(function(e){if(e.name.indexOf('cdn-cgi/rum')>0){ob.disconnect();setTimeout(back,300)}})}).observe({type:'resource',buffered:true})}catch(e){}setTimeout(back,8000);var s=document.createElement('script');s.type='module';s.src='https://static.cloudflareinsights.com/beacon.min.js';s.setAttribute('data-cf-beacon','{"token": "433148455d314f7e988566097f1515ce"}');s.onerror=back;document.head.appendChild(s)})()</script><!-- End Cloudflare Web Analytics -->`;
const esc = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

// ---------- SEO podstron kalkulatorów (N101): tytuł, opis, „Jak liczymy”, „Pytania”, JSON-LD, okładka OG, lastmod ----------
const { execFileSync } = require('child_process');
const prerender = require('./prerender.js');   // N185
const SPW = require('./strony_powiadom.js');   // N435: „Na co czekasz?” i „Powiadom mnie”
const N214 = require('./strony_n214.js');   // N214: /oszczednosci/, /okazje/, „Wynik z filmu”, ikony
const SC = require('./strony_ceny.js');
const IP = require('./inne_przyklady.js');   // N393: „Inne przykłady” pod polami (zastępują przyciski, „Przykładowe warianty” i pytanie „Ile wyszło w filmie”)
const UKLAD = require('./uklad_dane.js'), UJ = require('./uklad.js');   // N397: nowy układ kalkulatora
const SW = require('./strony_weekend.js');
const MP = require('./mapa_polski.js');   // N398: mapa Polski
const SZW = require('./strony_zwarte.js');   // N413: nowe układy /promocje-pizza/ i /abonamenty/
const SO = require('./strony_okolica.js'), SA = require('./strony_atrakcje.js'), OKOL = SW.OKOL();   // N399: „W okolicy” – jedna lista; przełącznik dane/w_okolicy.json
const ST = require('./strony_tydzien.js');   // N375: „W tygodniu” (/w-tygodniu/, /w-tygodniu/<woj>/; dane/w_tygodniu.json z fabryki)   // N339: „Na weekend w Twoim województwie” (/weekend/, /weekend/<woj>/; dane/weekend.json z fabryki)
const SIX = require('./strony_indeks.js');   // N266: Indeks Ile Naprawdę /indeks/ (co miesiąc, dane z fabryka/silnik/indeks.py)   // N215: /ceny/ (co potaniało, co podrożało) i tygodnik /tydzien/
const SR = require('./strony_rachunki.js');   // N227: /moje-rachunki/ (modele pozycji z RACHUNKI w dane.js)
const SZM = require('./strony_zmiany.js');
const SRP = require('./strony_raporty.js');   // N364: dział Raporty – /raporty/ i /raporty/<id>/ (raporty dla mediów, dane/raporty/*-strona.json z fabryki)
const RAPORTY = SRP.wczytaj();
{ const RB = RAPORTY.find(R => R.rodzaj === 'bilety'); if (RB) SC.ustawRaport({ u: SRP.adres(RB), t: RB.tytul }); }   // N364: link z /ceny/transport/
const SMED = require('./strony_media.js');   // N411: /dla-mediow/ z kafelkami
const SPO = require('./strony_porzadek.js');   // N412: nowe układy /jak-liczymy/, raportów i /odcinki/ (każdy z własnym przełącznikiem)
const SI = require('./strony_info.js');   // N259: /jak-liczymy/, /dla-mediow/, /osadz/<id>/ (kalkulator do wklejenia)   // N239: /ceny/zmiany-RRRR/ – co zdrożeje od 1 stycznia (dane/zmiany_RRRR.json)
const ZMIANY = SZM.wczytaj();
const PY = process.platform === 'win32' ? 'python' : 'python3';   // N202: chmura/Actions (Linux) nie mają polecenia `python`
try { const o = execFileSync(PY, ['ogobrazy.py'], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] }); if (/^og /m.test(o)) console.log(o.trim()); } catch (e) { console.log('UWAGA: ogobrazy.py nie zadziałał – ' + String(e.message).split('\n')[0]); }
// N178: miniaturki odcinków (sam paragon, bez beżowego blatu) – tylko brakujące/starsze od okładki; bez Pythona/Pillow pomija
try { const o = execFileSync(PY, ['miniatury.py'], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] }); if (/miniatur: [1-9]/.test(o)) console.log(o.trim()); } catch (e) { console.log('UWAGA: miniatury.py nie zadziałał – ' + String(e.message).split('\n')[0]); }
const num = window.ILE.num;
// N332: teksty okładek odcinków (fabryka silnik/okladki_strona.py) – kafelki filmów pokazują kwotę zgodną z okładką
const OKLADKI = (() => { try { return JSON.parse(fs.readFileSync(path.join(__dirname, 'dane', 'okladki.json'), 'utf8')).okladki || {}; } catch (e) { return {}; } })();
const MIN = '−';
const fk = v => { const x = Number.isInteger(v) ? String(v) : v.toFixed(2).replace('.', ','), [a, d] = x.split(','); return a.replace(/\B(?=(\d{3})+(?!\d))/g, ' ') + (d ? ',' + d : '') + ' zł'; };
const proc = p => String(p).replace('.', ',') + '%';
const dataPL = t => new Date(t).toLocaleDateString('sv-SE', { timeZone: 'Europe/Warsaw' });
// wymiary JPEG z nagłówka SOF (okładki /img/filmy/N.jpg)
function jpgWym(f) {
  try { const b = fs.readFileSync(f); let i = 2;
    while (i < b.length) { if (b[i] !== 0xFF) return null; const m = b[i + 1], L = b.readUInt16BE(i + 2);
      if (m >= 0xC0 && m <= 0xCF && ![0xC4, 0xC8, 0xCC].includes(m)) return { h: b.readUInt16BE(i + 5), w: b.readUInt16BE(i + 7) };
      i += 2 + L; } } catch (e) {}
  return null;
}
// odcinki kalkulatora (bez zapowiedzi), od najnowszego
const odcinkiDla = id => ODCINKI.filter(o => o.id === id && !o.plan && !o.href).sort((a, b) => b.nr - a.nr);
const okladka = id => { for (const o of odcinkiDla(id)) { const f = `img/filmy/${o.nr}.jpg`, w = jpgWym(f); if (w) return { url: `${ORIGIN}/${f}`, ...w, nr: o.nr }; } return null; };
// wynik z danych: najpierw z odcinka (film), inaczej z wartości domyślnych kalkulatora; null gdy brak liczby
function wynikDla(c) {
  for (const o of odcinkiDla(c.id).filter(o => o.yt && o.pa && Date.parse(o.pa) <= Date.now())) {   // N408: tylko opublikowane („Ile wyszło w filmie #N?” o filmie sprzed premiery = nieprawda)
    const t = o.typ || 'koszt', per = o.okres ? ' ' + okresZd(o.okres) : '';   // N291: „163 zł za podróż tam i z powrotem”, nie „/ tam i z powrotem”
    if (t === 'razy' && o.razy != null) return { krotki: '×' + String(o.razy).replace('.', ','), pelny: 'Drożej ×' + String(o.razy).replace('.', ','), podpis: o.podpis, nr: o.nr, zd: 'W filmie wyszło: ' + wynikSlowami(o) + '.' };
    if (t === 'procent' && o.procent != null) return { krotki: MIN + proc(o.procent), pelny: `${MIN}${proc(o.procent)}`, podpis: o.podpis, nr: o.nr, zd: 'W filmie wyszło: ' + wynikSlowami(o) + '.' };
    if (typeof o.kwota === 'number') {
      const am = t === 'roznica' ? MIN + fk(o.kwota) : (o.znak || '') + fk(o.kwota);
      const pr = t === 'roznica' && o.procent != null ? ` (${MIN}${proc(o.procent)})` : '';
      return { krotki: am + per, pelny: (t === 'roznica' ? 'Różnica: ' : 'Koszt: ') + am + per + pr, podpis: o.podpis, nr: o.nr, zd: 'W filmie wyszło: ' + wynikSlowami(o) + '.' };
    }
  }
  if (c.lista) return null;
  try { const r = window.ILE.licz(c).r;
    if (!(typeof r.sv === 'number' && isFinite(r.sv))) return null;
    const ozn = /OSZCZĘD|RÓŻNICA|TAŃSZ/.test(r.sk) ? MIN : '';
    const am = r.svt || ozn + fk(Math.round(r.sv * 100) / 100);
    const sk = r.sk.charAt(0) + r.sk.slice(1).toLowerCase();
    // N287: zdanie do FAQ = to samo zdanie wyniku, które widać na stronie („Czajnik kosztuje ok. 156 zł rocznie.”)
    let zd = `${sk}: ${am}.`;
    try { const v = window.ILE.licz(c).v, z = window.ILE.zdanie(c, r, v), kw = typeof z.k === 'number' ? window.ILE.zlc(z.k) : (z.k != null ? String(z.k) : ''); const t = [z.a, kw, z.b].filter(Boolean).join(' ').replace(/\s+/g, ' ').trim(); if (t && !/NaN|undefined/.test(t)) zd = /[.!?]$/.test(t) ? t : t + '.'; } catch (e) { /* zostaje „Nagłówek: kwota.” */ }
    return { krotki: `${sk.toLowerCase()} ${am}`, pelny: `${sk}: ${am}`, podpis: null, nr: null, zd };
  } catch (e) { return null; }
}
// N287: wynik filmu słowami (FAQ „Ile wyszło w filmie?”): „różnica 211 zł – rocznie w parę”, „163 zł za podróż tam i z powrotem – …”.
// Zamiast dawnego „Koszt: 3 703,93 zł / miesiąc – … r..” (sklejka „Koszt:” przy pensji, ukośnik, podwójna kropka). Tylko zapis – kwoty z ODCINKI bez zmian.
const { OKRES_ZD, okresZd } = N214;   // N291: jeden szablon okresów w strony_n214.js (też ramka „W filmie #N wyszło”)
const wynikSlowami = o => {
  const t = o.typ || 'koszt', pod = String(o.podpis || '').replace(/[.\s]+$/, ''), pl = pod.toLowerCase();
  let am = null;
  if (t === 'razy' && o.razy != null) am = String(o.razy).replace('.', ',') + ' razy';
  else if (t === 'procent' && o.procent != null) am = MIN + proc(o.procent);
  else if (typeof o.kwota === 'number') {
    am = N214.kwotaFilmu(o, { fmt: fk, pod });
    if (t === 'roznica' && o.procent != null) am += ` (${MIN}${proc(o.procent)})`;
  }
  return am ? am + (pod ? ' – ' + pod : '') : '';
};
// N194: wynik konkretnego odcinka jednym zdaniem (kafelki „Najnowsze filmy” na stronie głównej, w HTML bez JS)
const wynikOdc = o => {
  const t = o.typ || 'koszt', per = o.okres ? ' ' + okresZd(o.okres) : '';
  let am = null;
  if (t === 'razy' && o.razy != null) am = 'Drożej ×' + String(o.razy).replace('.', ',');
  else if (t === 'procent' && o.procent != null) am = MIN + proc(o.procent);
  else if (typeof o.kwota === 'number') am = (t === 'roznica' ? 'Różnica: ' + MIN + fk(o.kwota) : (o.znak || '') + fk(o.kwota)) + per;
  if (!am) return '';
  return am + (o.podpis ? ' – ' + o.podpis : '') + '.';
};
const zdania = s => window.ILE.zdaniaZr(s);   // N408: wspólny podział na zdania (dane.js) – nie tnie po skrótach i inicjałach
const kropka = s => /[.!?]$/.test(s) ? s : s + '.';
function seoKalk(c) {
  const w = wynikDla(c);
  // tytuł: nazwa + „– kalkulator | Ile Naprawdę”, maks. 60 znaków
  const suf = ' – kalkulator | Ile Naprawdę';
  let nazwa = c.tk || c.t.split(':')[0].trim();   // tk: krótka nazwa do tytułu (opcjonalnie, dane.js)
  if ((nazwa + suf).length > 60) nazwa = c.krot;
  if ((nazwa + suf).length > 60) nazwa = nazwa.slice(0, 60 - suf.length).trim();
  // st: tytuł SEO (fraza z Google + korzyść; cel ≤ 45 znaków, N333: do ok. 60, gdy krótszy wyciąłby ważną informację) – <title> = st + „ | Ile Naprawdę”
  const title = c.st ? c.st + ' | Ile Naprawdę' : nazwa + suf;
  if (title.replace(/ \| Ile Naprawdę$/, '').length > 60) throw new Error('title > 60 znaków (bez „| Ile Naprawdę”): ' + title);
  // opis: maks. 155 znaków, z liczbą z dane.js
  let desc = c.sd || ((w ? `${c.krot}: ${w.krotki}${w.podpis ? ' – ' + w.podpis : ''}${w.nr ? ` (film #${w.nr})` : ' (przykład)'}. ` : '') + c.i);
  if (desc.length > 155) { desc = desc.slice(0, 155); const k = Math.max(desc.lastIndexOf('. '), desc.lastIndexOf(' ')); desc = desc.slice(0, k).replace(/[,:;–\s]+$/, ''); if (!/[.!?]$/.test(desc)) desc = desc.slice(0, 154) + '…'; }
  // „Jak liczymy”: wzór, założenia (wartości domyślne), źródło, data cen – tylko z pól dane.js
  const jak = [];
  if (c.w) jak.push(kropka(`Liczymy wzorem: ${c.w}`));   // N287: bez „..”, gdy wzór kończy się kropką
  const zal = c.in.filter(x => !x.gdy && !x.chk && !x.opt && !x.sek && x.v !== '').slice(0, 4).map(x => `${x.l} ${x.v}${x.u ? ' ' + x.u : ''}`);
  if (zal.length) jak.push(kropka(`Wartości domyślne (przykład do podmiany): ${zal.join(', ')}`));   // N287: „10 szt.” bez drugiej kropki
  const zs = zdania(c.s).filter(z => !/^To nie jest porada/.test(z));
  if (zs.length) jak.push(...zs.slice(0, c.uw ? 1 : 2).map(kropka));
  if (c.uw) jak.push(kropka(c.uw));   // uw: uwaga o zmianie po filmie (dane.js)
  // N250: jedna data dla tych samych cen – „stan na …” (aktualizuje automat cen) wygrywa z pierwszą datą w opisie źródeł
  const dsn = /(?:Ceny|Kwoty) w polach domyślnych \(stan na (\d{2}\.\d{2}\.\d{4})\)/.exec(c.s || '');
  if (dsn) jak.push(`${/^Kwoty/.test(dsn[0]) ? 'Stan kwot' : 'Data cen'}: ${dsn[1]}.`);   // N408: tylko z pola daty (dawniej pierwsza data z opisu, np. data przepisu)
     // N289: urzędowe – „Kwoty w polach domyślnych”
  // „Pytania”: prawdziwe pytania z odpowiedziami z danych odcinka/kalkulatora (N333: wystarczy 1; Google od 7.05.2026 nie pokazuje wyników FAQ, znacznik FAQPage zostaje)
  const faq = [];
  (c.faq || []).forEach(p => faq.push(p));   // faq: pytania charakterystyczne dla kalkulatora (dane.js)
  if (w && !IP.IDS.includes(c.id)) faq.push([w.nr ? `Ile wyszło w filmie #${w.nr}?` : 'Ile wychodzi przy przykładowych danych?',
    `${w.zd} To ${w.nr ? 'przykład z filmu' : 'wynik dla przykładu z kalkulatora'} – wpisz swoje liczby, a wynik się zmieni.`]);
  if (c.w) faq.push(['Jak to policzyć samemu?', kropka(`Wzór: ${c.w}`)]);
  if (zs.length) faq.push(['Skąd są liczby?', zs.map(kropka).join(' ')]);
  return { title, desc, jak: jak.slice(0, 5), faq };   // N333: każde prawdziwe pytanie (min. 1 na kalkulator; wcześniej sekcja dopiero od 3)
}
// lastmod: najnowsza zmiana linii wpisu kalkulatora w dane.js (KALK + jego wiersze ODCINKI) wg git blame;
// linie nie z tej historii (płytki klon) – poprzedni lastmod z sitemap.xml; niezatwierdzone zmiany – dziś
const staraMapa = {};
try { for (const m of fs.readFileSync('sitemap.xml', 'utf8').matchAll(/<loc>([^<]+)<\/loc><lastmod>([^<]+)<\/lastmod>/g)) staraMapa[m[1]] = m[2]; } catch (e) {}
const daneLinie = fs.readFileSync('dane.js', 'utf8').split('\n');
let PLYTKI = false;   // płytki klon (checkout automatu, fetch-depth 1): blame przypisuje wszystko jednemu commitowi
try { PLYTKI = execFileSync('git', ['rev-parse', '--is-shallow-repository'], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }).trim() === 'true'; } catch (e) {}
function blameData(linie, url) {
  if (!linie.length) return null;
  let naj = null, stara = false;
  const zakresy = []; linie.sort((a, b) => a - b).forEach(n => { const z = zakresy[zakresy.length - 1]; if (z && n === z[1] + 1) z[1] = n; else zakresy.push([n, n]); });
  try {
    const arg = ['blame', '--line-porcelain']; zakresy.forEach(([a, b]) => arg.push('-L', `${a},${b}`));
    const out = execFileSync('git', [...arg, '--', 'dane.js'], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] });
    // blok linii w porcelain: <sha> …, committer-time, …, [boundary], filename, \t<treść>; ocena przy linii z treścią
    let sha = '', czas = 0, granica = false;
    for (const l of out.split('\n')) {
      if (/^[0-9a-f]{40} /.test(l)) { sha = l.slice(0, 40); czas = 0; granica = false; }
      else if (l.startsWith('committer-time ')) czas = +l.slice(15) * 1000;
      else if (l === 'boundary') granica = true;
      else if (l.startsWith('\t')) {
        if (/^0+$/.test(sha)) naj = Math.max(naj || 0, Date.now());          // niezatwierdzona zmiana = dziś
        else if (granica || PLYTKI) stara = true;                              // płytki klon (automat): data commitu nic nie mówi
        else naj = Math.max(naj || 0, czas);
      }
    }
  } catch (e) { stara = true; }
  const d = naj ? dataPL(naj) : null, s = stara ? staraMapa[url] : null;
  return [d, s].filter(Boolean).sort().pop() || null;
}
function lastmodKalk(c, url) {
  const st = daneLinie.findIndex(l => l.startsWith(`{id:'${c.id}',`));
  const linie = [];
  if (st >= 0) { let k = st + 1; while (k < daneLinie.length && !/^\{id:'|^\];/.test(daneLinie[k])) k++; for (let n = st; n < k; n++) linie.push(n + 1); }
  daneLinie.forEach((l, n) => { if (/^\s*\{nr:/.test(l) && l.includes(`id:'${c.id}'`)) linie.push(n + 1); });
  return blameData(linie, url);
}
const plikData = f => { try { return execFileSync('git', ['log', '-1', '--format=%cs', '--', f], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }).trim() || null; } catch (e) { return null; } };
const ldJson = o => `<script type="application/ld+json">${JSON.stringify(o).replace(/</g, '\\u003c')}</script>`;

// N182: podglądy linków (og:image 1200×630). Nowa nazwa pliku wymusza odświeżenie podglądu w serwisach (stary og-image.png zostaje na dysku).
const OG_DOMYSLNY = ORIGIN + '/og-ilenaprawde-v2.png', OG_ALT = 'Ile naprawdę kosztuje codzienne życie? Kalkulatory z paragonem – ilenaprawde.pl';
// N303: pytanie z obrazka og = „Ile naprawdę <ogv|kosztuje> <og|krot małą literą>?” – liczba mnoga w danych (`ogv:'kosztują'` w KALK), nie zgadywana; N304: `ogv` = reszta pytania po „Ile naprawdę” (wynosi, daje, dostaniesz z…) – „Ile naprawdę” zawsze na początku
const ogSlowo = c => { const k = String(c.krot).trim(); return c.og || (k.length > 1 && /\p{Lu}/u.test(k[0]) && /\p{Ll}/u.test(k[1]) ? k[0].toLowerCase() + k.slice(1) : k); };
const ogPytanie = c => `Ile naprawdę ${c.ogv || 'kosztuje'} ${ogSlowo(c)}?`;
const ogKalk = c => fs.existsSync(`img/og/${c.id}.png`) ? { url: `${ORIGIN}/img/og/${c.id}.png?v=${V('img/og/' + c.id + '.png')}`, w: 1200, h: 630, alt: `${ogPytanie(c)} – kalkulator, ilenaprawde.pl` } : null;
// N303: og:title = samo pytanie, gdy tytuł SEO ma po pełnym pytaniu dopisek pod Google („Ile prądu zużywają lampki choinkowe? Koszt” → bez „Koszt”); <title> bez zmian
const ogTytul = t => { const S = ' | Ile Naprawdę', b = t.endsWith(S) ? t.slice(0, -S.length) : t, m = /^((?:Ile|Czy|Jak|Co|Kiedy|Gdzie|Ilu)\s[^?]{5,}\?)\s+\S/.exec(b); return m ? m[1] + (t.endsWith(S) ? S : '') : t; };
function head({ title, desc, canonical, robots, img, ld, ogTitle }) {
  const ogt = ogTitle || title;
  return `<!doctype html>
<html lang="pl">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<title>${esc(title)}</title>
<meta name="description" content="${esc(desc)}">
<link rel="canonical" href="${canonical}">${robots ? `\n<meta name="robots" content="${robots}">` : ''}
<link rel="icon" type="image/png" sizes="32x32" href="/favicon-32.png?v=n175">
<link rel="apple-touch-icon" href="/img/app/apple-touch-icon.png?v=n214">
<meta property="og:type" content="website">
<meta property="og:site_name" content="Ile Naprawdę">
<meta property="og:title" content="${esc(ogt)}">
<meta property="og:description" content="${esc(desc)}">
<meta property="og:url" content="${canonical}">
<meta property="og:image" content="${img ? img.url : OG_DOMYSLNY}">
<meta property="og:image:width" content="${img ? img.w : 1200}">
<meta property="og:image:height" content="${img ? img.h : 630}">
<meta property="og:image:alt" content="${esc(img && img.alt ? img.alt : OG_ALT)}">
<meta property="og:locale" content="pl_PL">
<meta name="twitter:card" content="summary_large_image">
<meta name="twitter:title" content="${esc(ogt)}">
<meta name="twitter:description" content="${esc(desc)}">
<meta name="twitter:image" content="${img ? img.url : OG_DOMYSLNY}">
<meta name="twitter:image:alt" content="${esc(img && img.alt ? img.alt : OG_ALT)}">
<link rel="stylesheet" href="/strona.css?v=${VER.css}">${ld ? '\n' + ldJson(ld) : ''}
</head>`;
}

const stopka = `<div class="cta">OBSERWUJ @ILENAPRAWDE</div>
 <nav class="soc" aria-label="Profile w mediach społecznościowych">
  <a href="https://www.tiktok.com/@ilenaprawde" target="_blank" rel="noopener">TikTok</a>
  <a href="https://www.youtube.com/@ilenaprawde" target="_blank" rel="noopener">YouTube</a>
  <a href="https://www.facebook.com/ilenaprawde" target="_blank" rel="noopener" aria-label="Ile Naprawdę na Facebooku">Facebook</a>
  <a href="/odcinki/">Wszystkie odcinki</a>
 </nav>`;
const stopka2 = `<p class="fine">Kontakt: <a href="mailto:ilenaprawde@gmail.com">ilenaprawde@gmail.com</a> · <a href="/prywatnosc/">Prywatność</a> · <a href="/regulamin/">Regulamin</a></p>
<p class="fine">Strona nie używa ciasteczek i nie zbiera danych osobowych. Liczymy tylko anonimowe odwiedziny (Cloudflare Web Analytics). Kalkulatory liczą w Twojej przeglądarce.</p>`;
const brand = `<div class="brandbar"><a href="/">ILE NAPRAWDĘ</a><span>paragony z liczenia</span></div>`;

const wyniki = [];
// N337 (Google Discover): każda strona do indeksowania dostaje <meta name="robots" content="max-image-preview:large"> (duży podgląd
// obrazka w Discover / wynikach); strony z noindex – bez zmian. Jedno miejsce: tu, przy zapisie każdego pliku HTML.
const DISCOVER = 'max-image-preview:large';
const robotyDiscover = t => {
  if (typeof t !== 'string' || !/<head>/i.test(t)) return t;
  const m = /<meta name="robots" content="([^"]*)">/i.exec(t);
  if (m) return /noindex/i.test(m[1]) || m[1].includes(DISCOVER) ? t : t.replace(m[0], `<meta name="robots" content="${m[1]}, ${DISCOVER}">`);
  return t.replace(/(<meta charset="[^"]*">\n?|<head>\n?)/i, `$1<meta name="robots" content="${DISCOVER}">\n`);
};
// N385: „→” na końcu linku nigdy sama w nowej linii – nierozdzielna spacja przed strzałką (także po liczbie w nawiasie) na każdej stronie
const bezSamotnejStrzalki = t => t.replace(/ →(?=<\/(?:a|button|span|b)>)/g, '\u00a0→');
const zapisz = (p, t) => { fs.mkdirSync(path.dirname(p), { recursive: true }); fs.writeFileSync(p, /\.html$/.test(p) ? bezSamotnejStrzalki(robotyDiscover(t)) : t); wyniki.push(p); };

// ---------- strona główna ----------
const homeDesc = 'Ile naprawdę kosztuje prąd, ogrzewanie, auto, zakupy i abonamenty? Proste kalkulatory: wynik w zł, wzór i źródło. Ceny sprawdzamy co tydzień.';
// N226: dane strukturalne strony głównej – kto to jest (WebSite + Organization z profilami kanału); bez SearchAction (Google wycofał pole wyszukiwania w wynikach)
// N333: jeden opis wydawcy dla całej strony (@id /#org – ten sam na /jak-liczymy/ i /dla-mediow/): nazwa, logo, kontakt jak w stopce,
// nasze profile (sameAs) – bez imienia i nazwiska (anonimowość w mediach społecznościowych zostaje)
const LD_ORG = { '@type': 'Organization', '@id': ORIGIN + '/#org', name: 'Ile Naprawdę', url: ORIGIN + '/', email: 'ilenaprawde@gmail.com',
  logo: { '@type': 'ImageObject', url: ORIGIN + '/img/app/ikona-512.png', width: 512, height: 512 },
  sameAs: ['https://www.youtube.com/@ilenaprawde', 'https://www.tiktok.com/@ilenaprawde', 'https://www.facebook.com/ilenaprawde', 'https://t.me/ilenaprawde'] };
const LD_SITE = { '@type': 'WebSite', '@id': ORIGIN + '/#strona', url: ORIGIN + '/', name: 'Ile Naprawdę', alternateName: 'ilenaprawde.pl', inLanguage: 'pl-PL', publisher: { '@id': ORIGIN + '/#org' } };
// WebPage: dateModified tylko z prawdziwej daty zmiany treści (git – jak lastmod w sitemap); brak daty = bez pola
const ldStrona = (url, name, description, dateModified, typ = 'WebPage') => Object.assign({ '@type': typ, '@id': url, url, name, description, inLanguage: 'pl-PL',
  isPartOf: { '@id': ORIGIN + '/#strona' }, publisher: { '@id': ORIGIN + '/#org' } }, dateModified ? { dateModified } : {});
// N333: okruszki w danych strukturalnych = te same co widoczne na stronie (Start › … › ta strona)
const ldOkr = (okr, url, nazwa, opis, dateModified) => ({ '@context': 'https://schema.org', '@graph': [ldStrona(url, nazwa, opis, dateModified),
  { '@type': 'BreadcrumbList', itemListElement: [['Ile Naprawdę', '/'], ...okr].map(([n, u], i) => ({ '@type': 'ListItem', position: i + 1, name: n, item: ORIGIN + u })) }] });
const bezSuf = t => t.replace(/ \| Ile Naprawdę$/, '');
// N333: /ceny/ – dateModified = dzień ostatniej PRAWDZIWEJ zmiany ceny (potwierdzone odczyty z historii), nie dzień budowy ani samego odczytu
const ostatniaZmianaCeny = P => { let m = null; (P || []).forEach(p => { const o = p.odc || []; for (let i = 1; i < o.length; i++) if (Math.abs(o[i].c - o[i - 1].c) > 1e-9 && (!m || o[i].d > m)) m = o[i].d; }); return m; };
const homeLd = { '@context': 'https://schema.org', '@graph': [
  Object.assign({}, LD_SITE, { description: homeDesc }), LD_ORG] };
const linki = KALK.map(c => `<li><a href="/kalkulatory/${c.id}/">${esc(c.t)}</a></li>`).join('\n');
zapisz('index.html', head({ title: 'Ile Naprawdę – kalkulatory codziennych kosztów', desc: homeDesc, canonical: ORIGIN + '/', ld: homeLd }) + `
<body data-strona="home">
<main class="wrap">
${brand}
<h1>Ile to <mark>naprawdę</mark> kosztuje?</h1>
<p class="lead" id="ile">${KALK.length} kalkulatorów ze wzorem, źródłem i datą cen.</p>
<div class="search"><input id="q" type="search" placeholder="Szukaj: np. czajnik, LED" aria-label="Szukaj rachunku" autocomplete="off"></div>
<nav class="chips" id="cats" aria-label="Działy"></nav>
<section id="nowe" aria-labelledby="hn"><h2 class="sec" id="hn">NAJNOWSZE FILMY <span>3 ostatnio opublikowane</span></h2><div class="grid" id="wall"></div></section>
<div id="dzialy"></div>
<p class="none" id="none" hidden>Nie mam jeszcze takiego rachunku. Nowe dodaję na bieżąco.</p>
<noscript><ul>
${linki}
</ul></noscript>
<section class="about" aria-labelledby="meto"><h2 id="meto">SKĄD LICZBY</h2>
<p>Liczymy na danych publicznych: przepisy UE, GUS, URE, NBP, Eurostat, etykiety energetyczne. Przy każdym rachunku podajemy wzór i zaznaczamy, które liczby są przykładem.</p>
<p>Treści przygotowujemy z udziałem AI i sprawdzamy obliczenia. To nie jest porada finansowa.</p></section>
${stopka}
${stopka2}
</main>
<script src="/dane.js?v=${VER.dane}"></script>
<script src="/app.js?v=${VER.app}"></script>
${BEACON}
</body>
</html>
`);

// ---------- 404 ----------
zapisz('404.html', head({ title: 'Nie ma takiej strony – Ile Naprawdę', desc: homeDesc, canonical: ORIGIN + '/', robots: 'noindex' }) + `
<body>
<script>(function(){var m=/^[/]z-([a-z]{2,12})([/].*)?$/.exec(location.pathname);if(!m)return;window.__nb=1;var q=location.search;if(!/[?&]z=/.test(q))q+=(q?'&':'?')+'z='+m[1];location.replace((m[2]||'/')+q+location.hash)})()</script>
<main class="wrap">
${brand}
<h1>Nie ma takiej <mark>strony</mark></h1>
<p class="lead">Tej strony nie ma. Wróć na <a href="/">stronę główną</a>.</p>
${stopka2}
</main>
${BEACON}
</body>
</html>
`);

const SEO_KALK = {};
// ---------- podstrony kalkulatorów ----------
const pins = ['#C62828', '#1D4ED8', '#15803D', '#E0A800'];
const tytuly = new Set();
KALK.forEach((c, i) => {
  const canonical = `${ORIGIN}/kalkulatory/${c.id}/`;   // zawsze bez parametrów (?z=, pola formularza)
  const seo = seoKalk(c), desc = seo.desc, img = ogKalk(c);
  if (tytuly.has(seo.title)) throw new Error('Powtórzony tytuł: ' + seo.title); tytuly.add(seo.title);
  // N333: strona (WebPage z realną datą zmiany wpisu kalkulatora – git, jak lastmod w sitemap) + sam kalkulator (WebApplication, darmowy)
  const dmK = lastmodKalk(c, canonical) || staraMapa[canonical] || null;
  const graf = [ldStrona(canonical, seo.title.replace(/ \| Ile Naprawdę$/, ''), desc, dmK),
    { '@type': 'WebApplication', '@id': canonical + '#kalkulator', name: c.h1 || c.st || c.t, url: canonical, description: c.i, inLanguage: 'pl-PL',
      applicationCategory: 'FinanceApplication', operatingSystem: 'Dowolny (przeglądarka internetowa)', isAccessibleForFree: true,
      offers: { '@type': 'Offer', price: '0', priceCurrency: 'PLN' }, publisher: { '@id': ORIGIN + '/#org' } },
    LD_SITE, LD_ORG,
    { '@type': 'BreadcrumbList', itemListElement: [
    { '@type': 'ListItem', position: 1, name: 'Ile Naprawdę', item: ORIGIN + '/' },
    { '@type': 'ListItem', position: 2, name: 'Kalkulatory', item: ORIGIN + '/kalkulatory/' },   // N234: okruszki Start › Kalkulatory › kategoria › kalkulator
    { '@type': 'ListItem', position: 3, name: katDla(c).nazwa, item: ORIGIN + katUrl(katDla(c)) },   // N219: kategoria
    { '@type': 'ListItem', position: 4, name: c.krot, item: canonical }] }];
  if (seo.faq.length) graf.push({ '@type': 'FAQPage', mainEntity: seo.faq.map(([q, a]) => ({ '@type': 'Question', name: q, acceptedAnswer: { '@type': 'Answer', text: a } })) });
  odcinkiDla(c.id).filter(o => o.yt && o.pa && fs.existsSync(`img/filmy/${o.nr}.jpg`)).forEach(o => graf.push({ '@type': 'VideoObject',
    name: o.tytul || o.nazwa || c.krot, description: (o.podpis ? `${o.nazwa || c.krot}: ${o.podpis}. ` : '') + c.i,
    thumbnailUrl: `${ORIGIN}/img/filmy/${o.nr}.jpg`, uploadDate: o.pa,
    contentUrl: `https://www.youtube.com/watch?v=${o.yt}`, embedUrl: `https://www.youtube.com/embed/${o.yt}` }));
  const ld = { '@context': 'https://schema.org', '@graph': graf };
  SEO_KALK[c.id] = { title: seo.title, desc, canonical, img, ld, seo };   // N164: te same dane SEO dla nowego wyglądu po przełączeniu
  const sekcje = (seo.jak.length ? `<section class="about seo" aria-labelledby="jak"><h2 id="jak">JAK LICZYMY</h2>
<p>${seo.jak.map(esc).join(' ')}</p></section>\n` : '') + (seo.faq.length ? `<section class="about seo" aria-labelledby="faq"><h2 id="faq">PYTANIA</h2>
${seo.faq.map(([q, a]) => `<h3>${esc(q)}</h3><p>${esc(a)}</p>`).join('\n')}</section>\n` : '');
  zapisz(`kalkulatory/${c.id}/index.html`, head({ title: seo.title, desc, canonical, img, ld, ogTitle: ogTytul(seo.title) }) + `
<body data-strona="kalk" data-id="${c.id}"${dataStan(c.id)}>
<main class="wrap">
${brand}
<a class="back" href="/">← Start</a>
<div class="kcard"><i class="pin" style="background:${pins[i % pins.length]};position:absolute;top:-6px;left:calc(50% - 8px);width:16px;height:16px;border-radius:50%;z-index:2;box-shadow:inset -2px -2px 0 #0003,0 2px 2px #0004"></i><div class="p">
 <div class="tag" id="ktag"></div>
 <h1>${esc(c.h1 || c.st || c.t)}</h1>
 <p class="i">${esc(c.i)}</p>
 <div class="wyn" aria-live="polite"><div class="sum"><span class="k" id="sk">SUMA</span><span class="v" id="sv">–</span></div><p class="err" id="cerr" hidden>Wpisz liczby, np. 0,5 albo 1,10.</p></div>${c.lk ? `
 <a class="lkb" href="${esc(c.lk[0])}">${esc(c.lk[1])}</a>` : ''}
 <hr class="dash">
 <h2 class="kh">TWOJE LICZBY</h2>
 <div id="cf"></div>
 <hr class="dash">
 <h2 class="kh">RACHUNEK</h2>
 <div id="cl"></div>
 <div id="bars" hidden></div>
 <p class="small note">Liczby domyślne to przykłady do podmiany na Twoje. Wyliczenie poglądowe, to nie jest porada.</p>
 <button class="share" id="share" type="button">${c.ud && c.ud.l ? esc(c.ud.l.toUpperCase()) : 'UDOSTĘPNIJ WYNIK'}</button>
 <div class="msg" id="msg" role="status"></div>
</div></div>
${sekcje}<section class="rels" aria-labelledby="rh"><h2 class="sec" id="rh">POWIĄZANE <span>${esc(CATS[c.cat])}</span></h2><div class="mini" id="mini"></div></section>
<section class="filmbox" id="filmy" aria-label="Film"></section>
${stopka}
${stopka2}
<noscript><p class="small">Kalkulator wymaga włączonego JavaScriptu (liczy w Twojej przeglądarce).</p></noscript>
</main>
<script src="/dane.js?v=${VER.dane}"></script>
<script src="/app.js?v=${VER.app}"></script>
${BEACON}
</body>
</html>
`);
});

// (krótkie adresy /1 … /N – na końcu budowy, N303: biorą podgląd linku ze zbudowanej strony docelowej)

// ---------- porównywarka abonamentów: /abonamenty/ (+ krótki adres /abonament) ----------
const abDesc = 'Najtańszy abonament na telefon: ile zapłacisz przez 2 lata w Play, Orange, T-Mobile, Plus, nju i Virgin Mobile. Ceny z oficjalnych stron, codziennie.';   // N226: ≤ 155 znaków
zapisz('abonamenty/index.html', head({ title: 'Najtańszy abonament na telefon: koszt 2 lat | Ile Naprawdę', desc: abDesc, canonical: ORIGIN + '/abonamenty/',
  ld: ldOkr([['Kalkulatory', '/kalkulatory/'], ['Abonamenty i serwisy', '/kategoria/abonamenty-i-serwisy/'], ['Porównywarka abonamentów', '/abonamenty/']], ORIGIN + '/abonamenty/', 'Najtańszy abonament na telefon: koszt 2 lat', abDesc) }) + `
<body data-strona="abonamenty" class="cmp">
<main class="wrap">
${brand}
<a class="back" href="/">← Start</a>
<h1>Abonament na telefon: ile <mark>naprawdę</mark> przez 2 lata?</h1>
<p class="stan" id="stan">Wczytuję ceny…</p>
<p class="lead">Koszt 24 miesięcy = abonament × 24 + opłata aktywacyjna. Abonament bez telefonu, nowy numer, ceny po rabatach (e-faktura, zgody marketingowe), chyba że zaznaczysz inaczej.</p>
<div class="opts">
 <div class="chips" id="siec" role="group" aria-label="Moja sieć"></div>
 <label class="tog"><input type="checkbox" id="bez"> pokaż ceny bez rabatów</label>
</div>
<p class="wn" id="wniosek"></p>
<div id="lista" aria-live="polite"></div>
<p class="fine2">Promocje dla przenoszących numer i darmowe pierwsze miesiące to uwagi, nie cena bazowa – nie są wliczone w koszt 24 miesięcy. Wybierz „moja sieć”, by zobaczyć oferty w tej sieci (marki działają w sieci operatora: Virgin Mobile – Play, nju – Orange, Plush – Plus, Red Bull Mobile – T-Mobile). Najtańsza z sprawdzanych ofert, nie z całego rynku.</p>
<p class="fine2">Mapy operatorów są orientacyjne; zasięg w budynku może być gorszy.</p>
<p class="fine2">Ceny z oficjalnych stron operatorów, sprawdzane codziennie. Przy każdej ofercie podajemy datę ostatniego potwierdzenia ceny. To nie jest porada.</p>
<a class="cmpl" href="/kalkulatory/abonament/">Policz własny abonament →</a>
<noscript><p class="fine2">Porównywarka wymaga włączonego JavaScriptu (wczytuje ceny z pliku danych).</p></noscript>
${stopka}
${stopka2}
</main>
<script src="/abonamenty.js?v=${VER.ab}"></script>
${BEACON}
</body>
</html>
`);
zapisz('abonament/index.html', `<!doctype html>
<html lang="pl"><head><meta charset="utf-8"><title>Ile Naprawdę – porównywarka abonamentów</title>
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="robots" content="noindex">
<link rel="canonical" href="${ORIGIN}/abonamenty/">
<meta http-equiv="refresh" content="0;url=/abonamenty/">
<script>location.replace('/abonamenty/'+location.search)</script>
</head><body><p><a href="/abonamenty/">Przejdź do porównywarki abonamentów</a></p>${BEACON}</body></html>
`);

// ---------- promocje na pizzę dziś: /promocje-pizza/ (N152; dane: dane/promocje_pizza.json z fabryki, codziennie ok. 07:30) ----------
const PZ_URL = ORIGIN + '/promocje-pizza/';
let PZ = null; try { PZ = JSON.parse(fs.readFileSync('dane/promocje_pizza.json', 'utf8')); } catch (e) {}
let PZ_OP = {}; try { PZ_OP = JSON.parse(fs.readFileSync('dane/promocje_pizza_opisy.json', 'utf8')); } catch (e) {}   // opisy ręczne (N153) – automat ich nie nadpisuje
const PZ_INNE = [['Pizza Hut', 'https://pizzahut.pl/'], ['Da Grasso', 'https://www.dagrasso.pl/promocje'], ["Papa John's", 'https://papajohns.pl/']];
let PZ_N = null;   // N413: te same promocje i daty dla nowego układu
const PZ_FAQ = [
  ['Skąd są te promocje?', "Z regulaminów promocji publikowanych przez sieci: Domino's (PDF „Regulamin promocji”) i T-Pizza (dawna Telepizza; strona „Regulaminy Promocji”). Sprawdzamy je codziennie rano i pokazujemy tylko promocje ogólnopolskie, które obowiązują dziś."],
  ['Dlaczego nie ma tu Pizza Hut, Da Grasso i Papa John’s?', 'Ich regulaminy nie podają dat albo cen (cena zależy od lokalu), a aktualne oferty widać dopiero w aplikacji lub po wyborze adresu. Dlatego dajemy tylko linki do ich stron promocji.'],
  ['Czy cena z promocji to cena w moim lokalu?', 'Nie zawsze. Ceny mogą się różnić w niektórych lokalach, do zamówienia z dostawą dochodzą opłaty za opakowanie i minimalna wartość zamówienia. Przed zamówieniem sprawdź koszyk.'],
  ['Co znaczy „tylko aplikacja”, „z kodem” i „wybrane dni”?', 'Tylko aplikacja – promocja działa wyłącznie w aplikacji mobilnej sieci. Z kodem – trzeba mieć kod promocyjny. Wybrane dni – promocja działa tylko w niektóre dni tygodnia (pokazujemy ją, gdy dziś jest taki dzień).'],
];
{
  const dzisPL = dataPL(Date.now());
  const DN = ['', 'pon.', 'wt.', 'śr.', 'czw.', 'pt.', 'sob.', 'niedz.'];
  const dm = iso => { const [y, m, d] = iso.slice(0, 10).split('-'); return `${+d}.${m}`; };
  const godz = iso => iso && iso.length > 15 ? iso.slice(11, 16).replace(/^0/, '') : '';
  const termin = p => p.do >= '2027-01-01' && !p.dni ? 'codziennie' : (p.dni ? `${p.dni.map(d => DN[d]).join(', ')}` : '') + (p.do < '2027-01-01' ? `${p.dni ? ' · ' : ''}do ${dm(p.do)}` : '');
  const dowPL = iso => { const d = new Date(iso + 'T12:00:00Z').getUTCDay(); return d === 0 ? 7 : d; };
  const dzisiaj = p => p.od <= dzisPL && p.do >= dzisPL && (!p.dni || p.dni.includes(dowPL(dzisPL)));
  // N153: kod pokazujemy tylko, gdy podany publicznie (regulamin: kod_wartosc, albo ręcznie w opisach); promocji „z kodem” bez kodu nie ma na stronie
  const bezKodu = p => (p.tagi || []).includes('z kodem') && !p.kod_wartosc;
  const karta = (p, sid) => { const op = (PZ_OP[sid] || {})[p.nazwa] || {}, kod = op.kod || p.kod_wartosc;
    return `<article class="pzc"${dzisiaj(p) ? '' : ' hidden'} data-od="${p.od}" data-do="${p.do}"${p.dni ? ` data-dni="${p.dni.join(',')}"` : ''}>
  <h3>${esc(p.nazwa)}</h3>
  ${op.zaw ? `<p class="pzz">${esc(op.zaw)}</p>` : ''}
  ${p.cena ? `<p class="pzp">${esc(p.cena)}</p>` : ''}
  <p class="pzt">${esc(termin(p))}${(p.tagi || []).map(t => ` <span class="pzg">${esc(t)}</span>`).join('')}${kod ? ` <span class="pzg">kod: ${esc(kod)}</span>` : ''}</p>
  ${op.zaw ? (op.uwaga ? `<p class="pzw">${esc(op.uwaga)}</p>` : '') : (p.warunki ? `<p class="pzw">${esc(p.warunki)}</p>` : '')}
 </article>`; };
  const sieci = (PZ ? PZ.sieci : []).map(s => ({ ...s, promocje: s.promocje.filter(p => !bezKodu(p)) }));
  const sekcja = s => {
    const ile = s.promocje.filter(dzisiaj).length;
    const stary = s.ok === false ? `<p class="pzs">Nieaktualne od ${esc(dm(s.nieaktualne_od || s.sprawdzono || dzisPL))} – nie udało się odczytać regulaminu. Pokazujemy ostatnie dane${s.sprawdzono ? ` z ${esc(dm(s.sprawdzono))}` : ''} (bez promocji po terminie).</p>` : '';
    return `<section class="pz" aria-labelledby="pz-${s.id}"><h2 class="sec" id="pz-${s.id}">${esc(s.nazwa.toUpperCase())} <span class="pzn">${ile} ${ile === 1 ? 'promocja' : (ile % 10 >= 2 && ile % 10 <= 4 && (ile % 100 < 10 || ile % 100 >= 20)) ? 'promocje' : 'promocji'} dziś</span></h2>
${stary}<div class="pzl">
${s.promocje.map(p => karta(p, s.id)).join('\n')}
</div>
<p class="pz0"${ile ? ' hidden' : ''}>Dziś brak promocji ogólnopolskich w regulaminie tej sieci.</p>
<p class="pzr"><a href="${esc(s.regulamin)}" target="_blank" rel="noopener">Regulamin promocji ${esc(s.nazwa)} (źródło) →</a></p>
</section>`;
  };
  const spr = PZ && PZ.sprawdzono;
  PZ_N = { sieci, opisy: PZ_OP, inne: PZ_INNE, faq: PZ_FAQ, esc, termin, dzisiaj, dm, spr, dzis: dzisPL, godz };   // N413
  const ld = { '@context': 'https://schema.org', '@graph': [
    { '@type': 'BreadcrumbList', itemListElement: [{ '@type': 'ListItem', position: 1, name: 'Ile Naprawdę', item: ORIGIN + '/' }, { '@type': 'ListItem', position: 2, name: 'Okazje', item: ORIGIN + '/okazje/' }, { '@type': 'ListItem', position: 3, name: 'Promocje na pizzę dziś', item: PZ_URL }] },   // N234: dział Okazje
    { '@type': 'FAQPage', mainEntity: PZ_FAQ.map(([q, a]) => ({ '@type': 'Question', name: q, acceptedAnswer: { '@type': 'Answer', text: a } })) }] };
  const pzDesc = "Promocje na pizzę dziś w Domino's i T-Pizza (dawna Telepizza): ceny, terminy, „tylko aplikacja”, „z kodem”. Z regulaminów sieci, sprawdzane codziennie.";   // N226: ≤ 155 znaków
  zapisz('promocje-pizza/index.html', head({ title: "Promocje na pizzę dziś: Domino's i T-Pizza | Ile Naprawdę", desc: pzDesc, canonical: PZ_URL, ld }) + `
<body data-strona="pizza" class="pzpage">
<main class="wrap">
${brand}
<a class="back" href="/">← Start</a>
<h1>Promocje na pizzę <mark>dziś</mark></h1>
<p class="stan" id="pzstan" data-spr="${esc(spr || '')}">${spr ? `Sprawdzone ${spr.slice(0, 10) === dzisPL ? 'dziś' : dm(spr)} o ${esc(godz(spr))}` : 'Brak odczytu'}</p>
<p class="lead">Promocje ogólnopolskie z regulaminów sieci, które obowiązują dziś. Cena, termin i warunki – bez rankingu.</p>
<p class="pzk"><a class="lkb" href="/kalkulatory/pizza/">Policz, ile przepłacasz →</a></p>
${sieci.map(sekcja).join('\n')}
<section class="pz" aria-labelledby="pz-inne"><h2 class="sec" id="pz-inne">SPRAWDŹ W ICH APLIKACJI <span>bez cen</span></h2>
<ul class="pzi">${PZ_INNE.map(([n, u]) => `<li><a href="${u}" target="_blank" rel="noopener">${esc(n)} – promocje →</a></li>`).join('')}</ul>
</section>
<p class="fine2">Ceny mogą się różnić w niektórych lokalach. Wyliczenie poglądowe.</p>
<p class="fine2">Źródło: regulaminy promocji sieci (linki pod każdą siecią). Promocje lokalne (tylko wybrane miasta) pomijamy. To nie jest porada.</p>
<section class="about seo" aria-labelledby="faq"><h2 id="faq">PYTANIA</h2>
${PZ_FAQ.map(([q, a]) => `<h3>${esc(q)}</h3><p>${esc(a)}</p>`).join('\n')}</section>
${stopka}
${stopka2}
</main>
<script>(function(){var t=new Intl.DateTimeFormat('en-CA',{timeZone:'Europe/Warsaw'}).format(new Date()),w=new Date(t+'T12:00:00Z').getUTCDay()||7;
document.querySelectorAll('.pz').forEach(function(s){var n=0;s.querySelectorAll('.pzc').forEach(function(c){var d=c.dataset.dni,ok=c.dataset.od<=t&&c.dataset.do>=t&&(!d||d.split(',').indexOf(String(w))>=0);c.hidden=!ok;if(ok)n++});
 var l=s.querySelector('.pzn');if(l)l.textContent=n+' '+(n===1?'promocja':(n%10>=2&&n%10<=4&&(n%100<10||n%100>=20))?'promocje':'promocji')+' dziś';var z=s.querySelector('.pz0');if(z)z.hidden=n>0});
var e=document.getElementById('pzstan'),s=e&&e.dataset.spr;if(s&&s.slice(0,10)!==t)e.textContent='Sprawdzone '+(+s.slice(8,10))+'.'+s.slice(5,7)+' o '+s.slice(11,16).replace(/^0/,'')})()</script>
${BEACON}
</body>
</html>
`);
}

// ---------- N161: baner premium (wzór baner_premium_v6) + intro raz dziennie – tylko strony /proba/ ----------
// Słowa: dane/baner_slowa.json (automat fabryki co rano: ruch 7 dni + YouTube 7 dni + słowo sezonowe); brak pliku = lista z wzoru v6.
const BW_DOMYSLNE = ['codzienne życie?', 'prąd?', 'pizza?', 'dojazd do pracy?', 'Netflix?', 'ogrzewanie?', 'kawa na mieście?', 'tankowanie?', 'Allegro Smart?', 'Wigilia?'];
const bwLista = () => { try { const j = JSON.parse(fs.readFileSync('dane/baner_slowa.json', 'utf8')); if (Array.isArray(j.slowa) && j.slowa.length >= 2) return j.slowa; } catch (e) {} return BW_DOMYSLNE; };
const JSHEAD = `<script>document.documentElement.classList.add('js')</script>`;
// intro: nakładka (display:none bez JS – Google widzi zwykłą stronę); N214b: TYLKO strona główna, bez zapisu w przeglądarce – przy wejściu spoza strony (nie po powrocie z kalkulatora), ?intro=1 wymusza
const INTRO = `<div class="intro" id="intro" aria-hidden="true"><div class="ilogo"><span>ILE</span><span class="q">?</span><span class="n">&nbsp;NAPRAWDĘ</span></div></div>
<script>(function(){var el=document.getElementById('intro'),pokaz=false;
try{localStorage.removeItem('in_intro')}catch(e){}   // N214b: dawny zapis daty animacji – kasujemy, nic nie zapisujemy
try{var r=document.referrer,nv=(performance.getEntriesByType&&performance.getEntriesByType('navigation')[0])||{},z=(!!r&&r.indexOf(location.origin+'/')===0)||nv.type==='back_forward'||nv.type==='reload';   // wejście z naszej strony, „wstecz” albo odświeżenie – bez animacji
 if(/[?&]intro=1(&|$)/.test(location.search))pokaz=true;else if(!(window.matchMedia&&matchMedia('(prefers-reduced-motion: reduce)').matches)&&!z)pokaz=true}catch(e){pokaz=false}
function koniec(){if(!el.parentNode)return;el.remove();document.dispatchEvent(new Event('intro-koniec'))}
if(!pokaz){window.__intro=false;el.remove();return}window.__intro=true;el.classList.add('on');
var t=setTimeout(koniec,2050);function pomin(){clearTimeout(t);el.classList.add('off');setTimeout(koniec,160);removeEventListener('keydown',pomin)}
el.addEventListener('click',pomin);el.addEventListener('touchstart',pomin,{passive:true});addEventListener('keydown',pomin)})()</script>`;
// N162 pkt 5: oryginalny awatar przycięty do koła (img/awatar/awatar-N.webp + .png), 1x i 2x
const awatar = (n, alt = '') => `<picture><source type="image/webp" srcset="/img/awatar/awatar-${n}.webp?v=n175 1x, /img/awatar/awatar-${n * 2}.webp?v=n175 2x"><img class="awa" src="/img/awatar/awatar-${n}.png?v=n175" srcset="/img/awatar/awatar-${n}.png?v=n175 1x, /img/awatar/awatar-${n * 2}.png?v=n175 2x" width="${n}" height="${n}" alt="${alt}"></picture>`;
// N234: JEDNO menu – 5 pozycji (N359: 6 – „O nas”), ta sama kolejność i nazwy na KAŻDEJ stronie (w nagłówku, pod tytułem).
// N244 (decyzja Pawła 1.12.2026): także na głównej (pod „Codziennie liczę…”, żadna pozycja nie podświetlona) – zamiast 4 dużych kafelków działów.
// Działy i ich strony: fabryka docs/MAPA_STRONY.md (kontrola: node test_porzadek.js). Tygodnik = część „Ceny dziś”, odcinki = blok na głównej.
const MENU_POZ = [['kalk', '/kalkulatory/', 'Kalkulatory', 'calculator'], ['rach', '/moje-rachunki/', 'Moje rachunki', 'wallet'], ['osz', '/oszczednosci/', 'Oszczędności', 'pig-money'], ['oka', '/okazje/', 'Okazje', 'sparkles'], ...(OKOL ? [['okol', '/weekend/', 'W okolicy', 'map-pin']] : []), ['ceny', '/ceny/', 'Ceny dziś', 'trending-down'], ...(OKOL ? [] : [['onas', '/o-nas/', 'O nas', 'info-circle']])];   // N359: 6 pozycji, telefon 2 rzędy po 3 (proba.css); N409 (decyzja Pawła 25.12.2026): „W okolicy” zamiast „O nas” (O nas → stopka)
// N265 (decyzja Pawła 2.12.2026): pasek menu poza nagłówkiem, w lepkim bloku .pmw (position: sticky, bez JS) – przy przewijaniu zostaje u góry, nagłówek odjeżdża; .pmz = ciemny odstęp pod paskiem (pod nim zachodzi pierwsza karta)
const menuGora = (akt, baza = '') => `<div class="pmw"><nav class="pmenu" aria-label="Menu">${MENU_POZ.map(([k, u, n, ik]) => `<a href="${baza}${u}"${k === akt ? ' aria-current="page"' : ''}>${N214.ikona(ik, 'mik')}<span>${n}</span></a>`).join('')}</nav></div><div class="pmz" aria-hidden="true"></div>`;
// N234: okruszki „Start › Dział › Strona” – ostatnia pozycja = bieżąca strona (bez linku). sc = [[nazwa, adres], …, [nazwa bieżącej]]
const okruszki = (sc, baza = '') => `<nav class="okr" aria-label="Jesteś tutaj"><a href="${baza}/">Start</a>${sc.map(([n, u], i) => ` › ${u && i < sc.length - 1 ? `<a href="${baza}${u}">${esc(n)}</a>` : `<span aria-current="page">${esc(n)}</span>`}`).join('')}</nav>`;
// N234 (dopisek): „Udostępnij” (dawniej „Wyślij jako obrazek”) – wszędzie ten sam przycisk z ikoną udostępniania, a pod nim mały link
// „Zapisz obrazek w telefonie” (sam plik PNG). Telefon: systemowe okno udostępniania (człowiek sam wybiera aplikację); komputer: pobranie + link w schowku.
// a = atrybuty przycisku (id/klasa), z = atrybuty linku „Zapisz…”
// N290: link tekstowy z ikoną (karta nagłówka /ceny/) – ikona w linii tekstu (nie osobna kolumna flex), sklejona z pierwszym słowem,
// strzałka sklejona z ostatnim; przy łamaniu ikona zostaje przy pierwszym słowie, całość wyśrodkowana (styl .zm-link w proba.css)
const linkIk = (href, ik, tekst) => { const sl = String(tekst).split(' '), pierwsze = sl.shift();
  return `<p class="rk-mr zm-link"><a href="${href}"><span class="zm-nw">${N214.ikona(ik, 'tik m')}${esc(pierwsze)}</span>${sl.length ? ' ' + esc(sl.join(' ')) : ''}&nbsp;→</a></p>`; };
const udostepnij = (a, z, napis = 'Udostępnij') => `<span class="udo"><button type="button" ${a}>${N214.ikona('share', 'tik m')}<span>${esc(napis)}</span></button><button type="button" ${z}>Zapisz obrazek w telefonie</button></span>`;
// N234: stopka identyczna na każdej stronie (także na głównej) – bez powtórki menu: profile kanału, kontakt, prywatność, regulamin
const STOPKA_PROBA = `<footer class="pstop">${awatar(56)}<p>Oglądaj na <a href="https://www.youtube.com/@ilenaprawde" rel="noopener">YouTube</a> / <a href="https://www.tiktok.com/@ilenaprawde" rel="noopener">TikToku</a> / <a href="https://www.facebook.com/ilenaprawde" target="_blank" rel="noopener" aria-label="Ile Naprawdę na Facebooku">Facebooku</a><br>Ceny i okazje co tydzień: <a href="https://t.me/ilenaprawde" target="_blank" rel="noopener" aria-label="Kanał Ile Naprawdę na Telegramie">Telegram</a></p></footer>`;
// N164: k = wersja niska (kalkulatory i inne podstrony), stop = słowo, na którym się zatrzymuje (bw kalkulatora), baza = '/proba' na próbie
// N226: na stronie głównej (bez k) hasło banera jest nagłówkiem H1 strony („Ile naprawdę kosztuje codzienne życie?”) – wygląd bez zmian (klasa .bh1)
// N234: menu = klucz aktywnej pozycji menu (MENU_POZ) albo '' – każda podstrona (k / staly) ma menu w nagłówku; „← Start” zastąpiły okruszki
const banerPremium = ({ kalk = null, k = !!kalk, stop = null, baza = '', staly = null, menu = '' } = {}) => {
  // N214b: staly = [tekst, wyróżnione] – nagłówek dopasowany do strony, bez przewijanych haseł (np. /oszczednosci/, /okazje/)
  if (staly) return `<header class="ban k" id="ban"><div class="bin">
<a class="ey" href="${baza}/">${awatar(28)}<span>ILE NAPRAWDĘ</span></a>
<p class="bh1">${esc(staly[0])}<br><span class="box"><span class="w"><span>${esc(staly[1])}</span></span></span></p></div></header>
${menuGora(menu, baza)}
<script>document.getElementById('ban').classList.add('go')</script>`;
  // N409 (decyzja Pawła 25.12.2026): zmieniające się pytanie tylko na głównej – na podstronach pytaniem jest H1 karty, a nagłówek jest niski (logo i nazwa w jednym wierszu)
  if (k) return `<header class="ban k sam" id="ban"><div class="bin">
<a class="ey" href="${baza}/">${awatar(28)}<span>ILE NAPRAWDĘ</span></a></div></header>
${menuGora(menu, baza)}
<script>document.getElementById('ban').classList.add('go')</script>`;
  const L = bwLista();
  stop = stop || null;
  const dane = JSON.stringify({ L, stop }).replace(/</g, '\\u003c');
  return `<header class="ban${k ? ' k' : ''}" id="ban"><div class="bin">
<a class="ey" href="${baza}/">${awatar(k ? 28 : 80)}<span>ILE NAPRAWDĘ</span></a>
<${k ? 'p' : 'h1'} class="bh1">Ile naprawdę kosztuje<br><span class="box" id="box"><span class="w" id="bw"><span>${esc(stop || L[0])}</span></span></span></${k ? 'p' : 'h1'}>
${k ? '' : '<p class="bsub"><b class="bhas">Zanim wydasz, sprawdź.</b> Codziennie liczę. Ze wzorem i źródłem.</p>\n'}</div></header>
${menuGora(k ? menu : '', baza)}
<script>(function(){var D=${dane},box=document.getElementById('box'),w=document.getElementById('bw'),ban=document.getElementById('ban'),
ruch=!(window.matchMedia&&matchMedia('(prefers-reduced-motion: reduce)').matches);
var L=D.stop?D.L.filter(function(x){return x!==D.stop}).slice(0,3).concat(D.stop):D.L.slice();
if(!D.stop&&L.length>1)L.push(L[0]);
w.innerHTML='';L.forEach(function(t){var s=document.createElement('span');s.textContent=t;w.appendChild(s)});
var m=document.createElement('span');m.style.cssText='visibility:hidden;position:absolute;white-space:nowrap';var dl=D.L.concat(D.stop||[]).reduce(function(a,b){return b.length>a.length?b:a},'');
var mx=0;D.L.concat(D.stop||[]).forEach(function(t){m.textContent=t;box.appendChild(m);mx=Math.max(mx,m.getBoundingClientRect().width);m.remove()});
box.style.width=(Math.ceil(mx)+28)+'px';
var i=0,n=L.length-1,T=D.stop?1100:2400,widoczny=true,tm=null;
function krok(){i++;w.style.transition='transform .35s cubic-bezier(.6,0,.2,1)';w.style.transform='translateY(-'+(i*1.3)+'em)';
 if(D.stop){if(i>=n){clearInterval(tm);tm=null}}else if(i===n)setTimeout(function(){w.style.transition='none';i=0;w.style.transform='translateY(0)'},380)}
function steruj(){var ok=widoczny&&document.visibilityState==='visible';if(ok&&!tm&&(!D.stop||i<n))tm=setInterval(krok,T);if(!ok&&tm){clearInterval(tm);tm=null}}
function start(){ban.classList.add('go');if(!ruch){if(D.stop){i=n;w.style.transform='translateY(-'+(n*1.3)+'em)'}return}
 if('IntersectionObserver' in window)new IntersectionObserver(function(e){widoczny=e[0].isIntersecting;steruj()}).observe(ban);
 document.addEventListener('visibilitychange',steruj);steruj()}
if(window.__intro)document.addEventListener('intro-koniec',start,{once:true});else start()})()</script>`;
};
let IX_LISTA = [];   // N266: wydania indeksu (sitemap)
let TYG_LISTA = [];   // N215: wydania tygodnika (sitemap)
const CENY_DZ = [];   // N330: /ceny/<dział>/ (sitemap)
let OD_LASTMOD = null;
let WEEKEND_D = null;
let TYDZIEN_D = null;   // N375: dane „W tygodniu” (sitemap)   // N339: dane „Na weekend” (sitemap)
let OKOLICA_D = null;   // N399: „W okolicy” (sitemap, llms.txt)
let ONAS_LASTMOD = null;   // N359: /o-nas/ (sitemap, dateModified)
let JL_LASTMOD = null;   // N259: data ostatniego odczytu cen (lastmod /jak-liczymy/ w sitemap)   // N181: data ostatniego opublikowanego odcinka (lastmod /odcinki/ w sitemap)
// ---------- N164: nowy wygląd całej strony – na razie pod /proba/ (noindex, poza sitemap); przełączenie: plik nowy_wyglad.json {"wlaczony": true} ----------
// Silnik kalkulatorów bez zmian (dane.js + app.js); nowy.js dokłada zdanie wyniku, wykres i pasek. Nagłówki SEO (tytuł, opis, canonical, JSON-LD, og:)
// biorę 1:1 z wygenerowanych wyżej starych stron – po przełączeniu adresy, tytuły, opisy, canonical, JSON-LD, FAQ i sitemap są te same.
{
  const NW = (() => { try { return JSON.parse(fs.readFileSync('nowy_wyglad.json', 'utf8')); } catch (e) { return { wlaczony: false }; } })();
  const NA_ZYWO = NW.wlaczony === true, BAZA = NA_ZYWO ? '' : '/proba';
  const VN = { css: V('proba.css'), js: V('nowy.js'), obr: V('obrazek.js') };   // N229: obrazek.js – „Udostępnij” (N234; dawniej „Wyślij jako obrazek”)
  const DZ = KATEGORIE.map(k => k.dz);   // N219: kolor kategorii (klasa dz-… w proba.css)
  // N219: ikony kategorii i kalkulatorów – Tabler (ikony_strona.json); kalkulator ma własną ikonę z KATALOG (dane.js)
  const ikona = (cat, id) => { const c = id && KALK.find(k => k.id === id); return N214.ikona((c && c.ik) || KATEGORIE[cat].ik, 'ico'); };
  const doBazy = h => h.replace(/href="\/(?!\/)/g, `href="${BAZA}/`).replace(new RegExp(`href="${BAZA}/(img|dane|fonts)/`, 'g'), 'href="/$1/');
  // nagłówek SEO ze starej strony (bez arkuszy i stylów) + nowy arkusz; na próbie: noindex i „PRÓBA – ” w tytule
  const glowa = stary => {
    const h = (/<head>([\s\S]*?)<\/head>/.exec(stary) || [, ''])[1].replace(/<style[\s\S]*?<\/style>/g, '');
    let linie = h.split('\n').filter(l => /<title>|<meta |<link rel="(canonical|icon|apple-touch-icon)"|application\/ld\+json/.test(l) && !/name="robots"/.test(l));
    if (!linie.some(l => /og:image/.test(l))) linie.push(`<meta property="og:image" content="${OG_DOMYSLNY}">`, '<meta property="og:image:width" content="1200">', '<meta property="og:image:height" content="630">', `<meta property="og:image:alt" content="${esc(OG_ALT)}">`, '<meta name="twitter:card" content="summary_large_image">', `<meta name="twitter:image" content="${OG_DOMYSLNY}">`);
    const robots = (/<meta name="robots" content="([^"]+)"/.exec(h) || [])[1];
    if (!NA_ZYWO) { linie = linie.map(l => l.replace(/<title>/, '<title>PRÓBA – ')); linie.splice(2, 0, '<meta name="robots" content="noindex, nofollow">'); }
    else if (robots) linie.splice(2, 0, `<meta name="robots" content="${robots}">`);
    return `<!doctype html>\n<html lang="pl">\n<head>\n${linie.join('\n')}\n<meta name="theme-color" content="#0F1115">\n<link rel="manifest" href="/manifest.webmanifest?v=n227">\n<meta name="mobile-web-app-capable" content="yes">\n<meta name="apple-mobile-web-app-capable" content="yes">\n<meta name="apple-mobile-web-app-title" content="Ile Naprawdę">\n<meta name="apple-mobile-web-app-status-bar-style" content="black">\n<link rel="stylesheet" href="/proba.css?v=${VN.css}">\n${JSHEAD}\n</head>`;
  };
  const cel = p => (NA_ZYWO ? '' : 'proba/') + p;
  // N332 (druga opinia, decyzja Pawła 15.12.2026): stopka w czytelnych częściach z odstępami – (1) zdanie o projekcie, (2) kontakt,
  // (3) Informacje: Jak liczymy · Indeks cen · Dla mediów, (4) Prywatność · Regulamin; + licznik.js (liczniki zbiorcze, bez danych osób)
  const stopkaN = `${STOPKA_PROBA}
<div class="stopka"><p class="st-o"><b class="st-has">Ile Naprawdę – zanim wydasz, sprawdź.</b> Ceny ze źródła, w większości sprawdzane automatycznie. Treści przygotowujemy z udziałem AI i sprawdzamy obliczenia. To nie jest porada finansowa.</p>
<p class="st-k">Kontakt: <a href="mailto:ilenaprawde@gmail.com">ilenaprawde@gmail.com</a> · <a href="${BAZA}/kalkulatory/#hpom">Zaproponuj, co mamy sprawdzić</a></p>
<p class="st-l" aria-label="Informacje">${OKOL ? `<a href="${BAZA}/o-nas/">O nas</a>` : ''}<a href="${BAZA}/jak-liczymy/">Jak liczymy</a><a href="${BAZA}/indeks/">Indeks cen</a><a href="${BAZA}/dla-mediow/">Dla mediów</a></p>
<p class="st-l"><a href="${BAZA}/prywatnosc/">Prywatność</a><a href="${BAZA}/regulamin/">Regulamin</a></p>
<p class="st-c">Strona nie używa ciasteczek. Liczymy tylko anonimowe odwiedziny i zbiorcze kliknięcia – bez danych osób.</p></div>
<script src="/licznik.js?v=${V('licznik.js')}" defer></script>`;
  const analityka = NA_ZYWO ? BEACON : '';
  // N168: „Co mam sprawdzić?” (do N214b: „Co mam policzyć?”) – pomysł od widza → Worker bota (POST /pomysl) → Telegram. Bez e-maila i danych osobowych; nic nie jest publikowane.
  const FCFG = (() => { try { return JSON.parse(fs.readFileSync('dane/formularz.json', 'utf8')); } catch (e) { return {}; } })();
  const FORMULARZ = `<section class="card pomysl" aria-labelledby="hpom"><h2 id="hpom">Co mam sprawdzić?</h2>
<form id="fpom" novalidate><label class="sr" for="tpom">Twój pomysł na rachunek</label><textarea id="tpom" name="tekst" maxlength="500" rows="3" placeholder="Np. ile kosztuje pies przez rok?" required></textarea>
<p class="licz"><span id="lpom">0</span>/500</p><input class="sr" tabindex="-1" autocomplete="off" name="www" id="wpom" aria-hidden="true">
${FCFG.turnstile_sitekey ? `<div class="cf-turnstile" data-sitekey="${esc(FCFG.turnstile_sitekey)}" data-size="flexible" data-appearance="interaction-only"></div>` : ''}<button class="cta" type="submit" id="bpom">Wyślij pomysł</button>
<p class="pmsg" id="mpom" role="status" aria-live="polite"></p><p class="pinf">Nie wpisuj danych osobowych. Nic nie publikujemy na stronie. <a href="${BAZA}/prywatnosc/">Prywatność</a></p></form></section>
${FCFG.turnstile_sitekey ? '<script src="https://challenges.cloudflare.com/turnstile/v0/api.js" async defer></script>' : ''}
<script>(function(){var f=document.getElementById('fpom');if(!f)return;var t=document.getElementById('tpom'),l=document.getElementById('lpom'),m=document.getElementById('mpom'),b=document.getElementById('bpom'),t0=Date.now();
t.addEventListener('input',function(){l.textContent=t.value.length});
var hp=/^#pomysl=(.*)$/.exec(location.hash);if(hp){try{t.value=decodeURIComponent(hp[1]).slice(0,500)}catch(e){}l.textContent=t.value.length;history.replaceState(null,'',location.pathname+location.search);setTimeout(function(){f.scrollIntoView({block:'center'});t.focus()},80)}   // N234: „napisz, co chcesz policzyć” z wyszukiwarki strony bez formularza (tekst po #, nie trafia na serwer)
f.addEventListener('submit',function(e){e.preventDefault();var x=t.value.trim();if(!x){m.textContent='Wpisz, co mam sprawdzić.';m.className='pmsg zle';t.focus();return}
b.disabled=true;m.className='pmsg';m.textContent='Wysyłam…';var ts=f.querySelector('[name="cf-turnstile-response"]');
fetch('${FCFG.url || 'https://ilenaprawde-bot.ilenaprawde.workers.dev/pomysl'}',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({rodzaj:'pomysl',tekst:x,strona:location.origin+location.pathname,www:document.getElementById('wpom').value,ms:Date.now()-t0,ts:ts?ts.value:''})})
.then(function(r){return r.json().catch(function(){return{ok:false,tekst:'Nie udało się wysłać. Spróbuj jeszcze raz.'}})}).then(function(j){m.textContent=j.tekst||(j.ok?'Dzięki! Najciekawsze tematy liczę w filmach.':'Nie udało się wysłać.');m.className='pmsg '+(j.ok?'ok':'zle');if(j.ok){t.value='';l.textContent='0'}b.disabled=false;if(window.turnstile)try{turnstile.reset()}catch(e){}})
.catch(function(){m.textContent='Nie udało się wysłać. Sprawdź internet i spróbuj jeszcze raz.';m.className='pmsg zle';b.disabled=false})})})()</script>`;

  // N337: „Zgłoś błąd w liczbach” – JEDEN mały link pod wynikiem kalkulatora (zwinięty formularz: 1 pole ≤ 500 znaków + id kalkulatora;
  // bez imienia, maila i cookies). Worker POST /zgloszenie → stan/zgloszenia.json w fabryce + temat „📨 Od ludzi” na Telegramie.
  // Spam: pole-pułapka, min. 3 s, limit na IP w pamięci Workera (bez zapisu IP), bez linków. Wysyłamy tylko ścieżkę strony (bez ? i #).
  const ZGL_URL = String(FCFG.url || 'https://ilenaprawde-bot.ilenaprawde.workers.dev/pomysl').replace(/\/pomysl$/, '/zgloszenie');
  const zglosBlad = c => `<details class="zgl" id="zgl"><summary>Zgłoś błąd w liczbach</summary>
<form id="fzgl" data-id="${c.id}" novalidate><label for="tzgl">Która liczba się nie zgadza? Skąd wiesz?</label><textarea id="tzgl" maxlength="500" rows="3" placeholder="Np. w moim sklepie ta sama rzecz kosztuje 12,99 zł"></textarea>
<input class="sr" tabindex="-1" autocomplete="off" id="wzgl" aria-hidden="true"><button class="cta" type="submit" id="bzgl">Wyślij zgłoszenie</button>
<p class="pmsg" id="mzgl" role="status" aria-live="polite"></p><p class="pinf">Nie wpisuj danych osobowych. Poprawki: <a href="${BAZA}/jak-liczymy/#poprawki">Jak liczymy</a>.</p></form></details>
<script>(function(){var f=document.getElementById('fzgl');if(!f)return;var t=document.getElementById('tzgl'),m=document.getElementById('mzgl'),b=document.getElementById('bzgl'),t0=Date.now();
f.addEventListener('submit',function(e){e.preventDefault();var x=t.value.trim();if(!x){m.textContent='Napisz, która liczba się nie zgadza.';m.className='pmsg zle';t.focus();return}
b.disabled=true;m.className='pmsg';m.textContent='Wysyłam…';
fetch('${ZGL_URL}',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({rodzaj:'blad',tekst:x.slice(0,500),id:f.getAttribute('data-id'),strona:location.origin+location.pathname,www:document.getElementById('wzgl').value,ms:Date.now()-t0})})
.then(function(r){return r.json().catch(function(){return{ok:false}})}).then(function(j){m.textContent=j.tekst||(j.ok?'Dzięki! Sprawdzimy te liczby.':'Nie udało się wysłać.');m.className='pmsg '+(j.ok?'ok':'zle');if(j.ok)t.value='';b.disabled=false})
.catch(function(){m.textContent='Nie udało się wysłać. Sprawdź internet i spróbuj jeszcze raz.';m.className='pmsg zle';b.disabled=false})})})()</script>`;

  // ---- A. kalkulatory ----
  // N214: dane do „Wynik z filmu / Według dzisiejszych cen” i link do rankingu
  const SPRAWDZONE = (() => { try { return JSON.parse(fs.readFileSync('dane/ceny_sprawdzone.json', 'utf8')); } catch (e) { return {}; } })();
  const DATA_PRADU = ((/(?:Ceny|Kwoty) w polach domyślnych \(stan na (\d{2}\.\d{2}\.\d{4})\)/.exec((KALK.find(k => k.id === 'g12') || {}).s || '')) || [])[1] || null;
  const RANK = N214.ranking(window.ILE);
  RANK.uwagi.forEach(u => console.log('UWAGA: ' + u));
  // N235: każda porada ma `krotko` – założenie „dla kogo / dla ilu” w ≤ 8 słowach (obrazek „Udostępnij”, post „Porada dnia” na FB); bez niego budowa się przerywa
  { const zle = window.ILE.RANKING.filter(p => !p.krotko || String(p.krotko).trim().split(/\s+/).length > 8).map(p => `${p.id} („${p.krotko || ''}”)`); if (zle.length) throw new Error('RANKING (dane.js): brak pola krotko albo dłuższe niż 8 słów: ' + zle.join(', ')); }
  { // N328: „Co Cię dotyczy?” – tagi porad (dla) tylko z DOTYCZY, każdy kafelek z ≥ 1 poradą, porady z jednej grupy (g) z tymi samymi tagami, grupa sumy (gs) ≥ 2 porady
    const { RANKING: RK, DOTYCZY: DT } = window.ILE, ids = new Set(DT.map(d => d.id)), zle = [];
    RK.forEach(p => (p.dla || []).forEach(t => { if (!ids.has(t)) zle.push(`${p.id}: nieznany tag „${t}”`); }));
    DT.forEach(d => { if (!RK.some(p => (p.dla || []).includes(d.id))) zle.push(`kafelek „${d.t}” bez porady`); });
    const tg = p => (p.dla || []).slice().sort().join(' '), gg = {}, gs = {};
    RK.forEach(p => { if (p.g) { if (gg[p.g] != null && gg[p.g] !== tg(p)) zle.push(`grupa ${p.g}: różne tagi dla`); gg[p.g] = tg(p); } if (p.gs) gs[p.gs] = (gs[p.gs] || 0) + 1; });
    Object.keys(gs).forEach(k => { if (gs[k] < 2) zle.push(`gs „${k}” ma 1 poradę`); });
    if (DT.length < 2 || DT.length > 6) zle.push(`DOTYCZY: ${DT.length} kafelków (ma być 2–6)`);
    if (zle.length) throw new Error('RANKING/DOTYCZY (dane.js): ' + zle.join('; '));
  }
  { const b = N214.bezDecyzji(window.ILE); if (b.length) console.log('UWAGA: odcinki bez decyzji w rankingu oszczędności (dopisz do RANKING albo RANKING_POMIN w dane.js): #' + b.join(', #')); }
  const opubB = o => !!(o.yt && o.pa && Date.parse(o.pa) <= Date.now());
  // N215: ceny dziś (dane/ceny_dzis.json z fabryki) – lista pozycji, zmiany, kalkulatory ze zmianą ceny (link „Zobacz zmiany cen”)
  const CENY_D = (() => { try { return JSON.parse(fs.readFileSync('dane/ceny_dzis.json', 'utf8')); } catch (e) { console.log('UWAGA: brak dane/ceny_dzis.json – /ceny/ tylko z wartości w dane.js'); return { pozycje: [] }; } })();
  const ZRL_CTX = { I: window.ILE, CD: CENY_D, sprawdzone: SPRAWDZONE };   // N269: linijka „Ceny sprawdza automat u źródła · stan na …” pod wynikiem
  const DZIS_C = process.env.TYDZIEN_DZIS || dataPL(Date.now());   // TYDZIEN_DZIS – tylko test/podgląd (udaje inny dzień dla /ceny/ i tygodnika)
  const CENY = SC.pozycje(window.ILE, CENY_D, SPRAWDZONE, DZIS_C);
  CENY.uwagi.forEach(u => console.log('UWAGA: ' + u));
  const KALK_ZM = SC.kalkZmiany(window.ILE, CENY.P, DZIS_C);
  const HIST_K = SC.historiaKluczy(window.ILE, CENY.P, BAZA);   // N343b: tabele kalkulatora („Co jest w cenie?”, „Ceny w przykładzie”) → „historia ceny →”
  // N227: „Moje rachunki” – modele pozycji (ten sam wzór co kalkulatory + dzisiejsze ceny + najtańsza oferta z porównywarki abonamentów)
  const RACH = SR.modele(window.ILE, { P: CENY.P, AB: (() => { try { return JSON.parse(fs.readFileSync('dane/abonamenty.json', 'utf8')); } catch (e) { return null; } })(), dzis: DZIS_C });
  RACH.uwagi.forEach(u => console.log('UWAGA: ' + u));
  // N239: „Co zdrożeje od 1 stycznia” – kontrola danych (oficjalne źródło przy każdej pozycji) i kwot tym samym kalkulatorem; rozjazd = budowa stop
  ZMIANY.forEach(Z => { const b = SZM.sprawdz(window.ILE, Z); if (b.length) throw new Error(`${Z.plik}: ${b.join('; ')}`); Z.W = SZM.licz(Z); });
  const ZM_NAJ = ZMIANY.length ? ZMIANY[ZMIANY.length - 1] : null;   // najnowszy rok – link z /ceny/
  // N226: znaczniki odcinków („Odc. #2” z ikoną YouTube) od razu w HTML – wcześniej dopisywał je dopiero JS i przesuwał wynik w dół (CLS).
  // data-sig = lista odcinków ze stanem (y = opublikowany, w = wkrótce); nowy.js przerysowuje tylko, gdy stan w przeglądarce jest inny.
  const ktagHtml = c => {
    const eps0 = ODCINKI.filter(o => o.id === c.id && !o.plan && !o.href).sort((a, b) => a.nr - b.nr);
    const eps = eps0.filter(opubB);   // N408: do dnia publikacji nic o filmie (dawniej najbliższa zapowiedź „Odc. #N wkrótce”)
    const sig = eps.map(o => o.nr + (opubB(o) ? 'y' : 'w')).join(',');
    return `<p class="ktag" id="ktag" data-sig="${sig}"${eps.length ? '' : ' hidden'}>${eps.map(o => opubB(o)
      ? `<a class="ytl" href="https://youtube.com/shorts/${o.yt}" target="_blank" rel="noopener" aria-label="Odcinek #${o.nr} na YouTube (nowa karta)"><img src="/img/youtube.svg" alt="" width="24" height="17"><span>Odc. #${o.nr}</span></a>`
      : `<span class="ytw">Odc. #${o.nr} wkrótce</span>`).join('')}</p>`;
  };
  // N241: „Co jest w cenie?” – zwinięta lista produktów/dań pod wynikiem kalkulatorów-koszyków (KOSZYK w dane.js; ceny opakowań z automatu: dane/koszyk_ceny.json)
  const KOSZ_C = (() => { try { return JSON.parse(fs.readFileSync('dane/koszyk_ceny.json', 'utf8')); } catch (e) { return null; } })();
  const koszHtml = c => {
    const K = window.ILE.koszyk(c, KOSZ_C); if (!K) return '';
    // N343b: klucze wierszy z ceną śledzoną automatem → adres historii; lista zmieniana w przeglądarce (dyn) – mapa w data-h (app.js), z kluczami wspólnych stałych (@WIGC…)
    const H = HIST_K.mapa(K.tab.flatMap(T => T.poz.map(p => p.h)).concat(K.dyn ? CENY.P.filter(p => /^@/.test(p.kalk || '')).map(p => p.kalk + ':' + p.pole) : []));
    const cena = x => typeof x === 'number' ? window.ILE.zl(x) : esc(x);
    return `<details class="kosz" id="kosz"${K.dyn && Object.keys(H).length ? ` data-h="${esc(JSON.stringify(H))}"` : ''}>
  <summary><span>Co jest w cenie?</span><i aria-hidden="true">▾</i></summary>
  <div class="kosz-in">${window.ILE.koszykHtml(K, H)}  </div>
 </details>${Object.keys(H).length ? `<style>${SC.HL_CSS}</style>` : ''}`;
  };
  // N250: klaster „kalkulator zużycia prądu” – pod kalkulatorem-hubem (pole `hub` w dane.js) lista stron konkretnych urządzeń
  // z jednym zdaniem wyniku (to samo zdanie co na stronie urządzenia – ten sam wzór i te same liczby przykładu)
  const hubHtml = c => {
    if (!c.hub) return '';
    const poz = c.hub.map(id => KALK.find(x => x.id === id)).filter(x => x && x.id !== c.id && !x.bezListy).map(x => {
      let zd = ''; try { const { v, r } = window.ILE.licz(x), z = window.ILE.zdanie(x, r, v); if (z && z.k != null) zd = `${z.a} ${typeof z.k === 'number' ? window.ILE.zlc(z.k) : z.k}${z.b ? ' ' + z.b : ''}`.trim(); } catch (e) {}
      return `<a class="kt ${DZ[x.cat]}" href="${BAZA}/kalkulatory/${x.id}/">${N214.ikona(x.ik, 'tik kt-i')}<span><b>${esc(x.haslo)}</b>${zd ? `<small>${esc(zd)}</small>` : ''}</span></a>`;
    });
    return poz.length ? `
<section class="card hub" aria-labelledby="hu"><h2 id="hu">Koszt prądu konkretnych urządzeń</h2><p class="small">Ten sam wzór (moc × czas × cena prądu), ale z prawdziwym przykładem, typowym czasem pracy i pytaniami dla danego urządzenia.</p><div class="kt-grid">${poz.join('')}</div></section>` : '';
  };
  // N397: próba nowego układu – noindex, bez JSON-LD i og:url (nie konkuruje z żywą stroną), canonical na żywy kalkulator, bez licznika i statystyk
  const PROBY = [], UKLAD_CSS = `<link rel="stylesheet" href="/uklad.css?v=${V('uklad.css')}">`;
  const glowaProby = stary => glowa(stary).replace(/<script type="application\/ld\+json">[\s\S]*?<\/script>\n?/g, '').replace(/<meta property="og:url"[^>]*>\n?/, '').replace(/<meta name="robots"[^>]*>\n?/g, '')
    .replace('<title>', '<title>Próba – ').replace('</title>', '</title>\n<meta name="robots" content="noindex, nofollow">').replace('</head>', `${UKLAD_CSS}\n</head>`);
  const STOPKA_BEZ_L = stopkaN.replace(/\n<script src="\/licznik\.js[^]*$/, '');   // próby bez licznika
  const CSS_KAF = ['dla_mediow.css', 'kafelki.css'].map(f => `<link rel="stylesheet" href="/${f}?v=${V(f)}">\n`).join('');   // N412
  const SZK = require('./zdjecia_kart.js'), CSS_ZK = `<link rel="stylesheet" href="/zdjecia_kart.css?v=${V('zdjecia_kart.css')}">\n`;   // próba ze zdjęciami na kartach
  const CSS_ZW = `<link rel="stylesheet" href="/zwarte.css?v=${V('zwarte.css')}">\n`;   // N413
  const Z_I = [];
  // N409: wejście z filmu o innym urządzeniu (?film=N) – tytuł z filmu od razu, zanim wczytają się skrypty; pola i wynik pokazuje app.js (bez mignięcia cudzego przykładu)
  const filmStart = c => { const W = ODCINKI.filter(o => o.id === c.id && window.ILE.FILM_WIDOK[o.nr]); if (!W.length) return '';
    return `<script>(function(){var F=${JSON.stringify(Object.fromEntries(W.map(o => [o.nr, window.ILE.FILM_WIDOK[o.nr].h1])))},m=/[?&]film=(\\d{1,3})(&|$)/.exec(location.search),t=m&&F[m[1]],b=document.body;if(!t)return;document.getElementById('h1').textContent=t;b.className+=' fw-cz';setTimeout(function(){b.classList.remove('fw-cz')},8000)})()</script>`; };
  const INNE = IP.wiersze(window.ILE, CENY_D, DZIS_C);   // N393
  KALK.forEach(c => {
    const IN = IP.sekcja(INNE[c.id], window.ILE);
    const stary = fs.readFileSync(`kalkulatory/${c.id}/index.html`, 'utf8'), seo = seoKalk(c), PR = prerender(c, { I: window.ILE, opub: o => !!(o.yt && o.pa && Date.parse(o.pa) <= Date.now()), baza: BAZA, bezTabeli: IP.IDS.includes(c.id) });   // N185
    const lk = c.lk ? `<a class="cta" href="${BAZA}${c.lk[0]}">${esc(c.lk[1])}</a>` : '';   // N258: c.pw = linijki pod wynikiem: [[zdanie, adres?, tekst linku?], …] (np. robocizna z automatu, Czyste Powietrze przy docieplaniu)
    // N397: te same części strony w dwóch układach – obecnym i nowym (pola z ikonami od razu pod wynikiem: uklad_dane.js, uklad.js, uklad.css)
    const PRZYK = `<p class="przyk" id="przyk">${IN ? `<span id="przyk-t">${PR.przyk.replace(/ Wpisz swoje\.$/, ' Wpisz swoje albo')}</span> <a id="przyk-a" href="#przyklady">${esc(IN.lnk)}</a>` : PR.przyk}</p>`;
    const CENY_PW = `${(() => { const T = window.ILE.przykladTab(c); return T ? '\n ' + SC.zeStylem(window.ILE.przykladTabHtml(T, HIST_K.mapa(T.w.map(w => w[2])))) : ''; })()}${(c.pw || []).map(x => `
 <p class="pw">${esc(x[0])}${x[1] ? ` <a href="${esc(x[1])}" target="_blank" rel="noopener">${esc(x[2])}</a>` : ''}</p>`).join('')}
 ${koszHtml(c)}
 ${N214.filmWynik(c, window.ILE, { opub: opubB, sprawdzone: SPRAWDZONE, dataPradu: DATA_PRADU })}
 ${SI.linijkaZrodla(c, ZRL_CTX, BAZA)}
 ${zglosBlad(c)}
 <div class="akcje">${udostepnij('class="obr" id="share"', 'class="zap-obr" id="share-zap"', c.ud && c.ud.l ? c.ud.l : 'Udostępnij')}<p class="lz-u" id="lz-u" hidden>Kto dostanie link, zobaczy Twoje liczby.</p>${(() => { const rk = RANK.pozycje.find(p => p.k === c.id); return rk ? `<a class="dorank" href="${BAZA}/oszczednosci/?dodaj=${rk.id}#r-${rk.id}">☆ Dodaj do mojej listy</a>` : ''; })()}${(() => { const p = CENY.P.find(x => x.id === KALK_ZM[c.id]); return SC.maHistorie(p) ? `<a class="dorank" href="${SC.urlPoz(p, BAZA)}">Zobacz zmiany cen</a>` : ''; })()}<div class="msg" id="msg" role="status"></div></div>`;
    const NOTA = SI.KALK_LEKI.has(c.id) ? SI.notaLeki(N214.ikona) : '', UK = UKLAD.UKLAD[c.id], POLA_I = SI.polaI(c, ZRL_CTX);   // N404: „i” przy cenach z automatu
    if (Object.keys(POLA_I).length) Z_I.push(c.id);
    const strona = (nowy, proba) => (proba ? glowaProby(stary) : glowa(stary)) + `
<body data-strona="kalk" data-id="${c.id}"${dataStan(c.id)} data-baza="${BAZA}" class="${DZ[c.cat]}${nowy ? ` uk uk-${UK.op ? 'porownanie' : 'zwykly'}` : ''}">
${banerPremium({ kalk: c, baza: BAZA, menu: 'kalk' })}
<main class="col nad">
<section class="card hero" aria-labelledby="h1">${proba ? '\n <p class="uk-znak">Próba nowego układu</p>' : ''}
 <div class="dzial">${ikona(c.cat, c.id)}${okruszki([['Kalkulatory', '/kalkulatory/'], [katDla(c).nazwa, katUrl(katDla(c))], [c.krot]], BAZA)}</div>
 <button type="button" class="ul-gw" id="ul-gw" aria-pressed="false" hidden><span class="ul-z" aria-hidden="true">☆</span><span class="ul-t">Do ulubionych</span></button>
 <h1 id="h1">${esc(c.h1 || c.st || c.t)}</h1>${filmStart(c)}
${nowy ? ` <div class="uk-g">
 <div class="uk-wy"><div class="wynik" id="wynik">${PR.zd}
  <div class="sum sr" aria-hidden="true"><span class="k" id="sk">${PR.sk}</span><span class="v" id="sv">${PR.sv}</span></div>${PR.op || ''}<p class="blad" id="cerr" hidden>Wpisz liczby, np. 0,5 albo 1,10.</p><p class="lz" id="lz-g" hidden></p></div><p class="sr" id="uk-live" aria-live="polite"></p></div>
 <div class="uk-po"><h2 class="sr" id="hz">Zmień na swoje liczby</h2>
  <div id="cf" class="pola2">${UJ.html(window.ILE, c, UK, n => N214.ikona(n, 'uk-svg'), POLA_I)}</div>${NOTA}<p class="lz" id="lz-z" hidden></p>
  ${PRZYK}</div>
 <div class="uk-wk"${UK.op ? ' hidden' : ''}><div class="wyk" id="wyk" aria-label="Porównanie" hidden></div></div>
 </div>
</section>${IN ? IN.html : ''}
<section class="card uk-info" aria-labelledby="hs">
 <h2 id="hs">Skąd te liczby?</h2>
 <p class="pyt">${esc(c.i)}</p>
 ${ktagHtml(c)}${CENY_PW.replace('Twoje ceny wpisz niżej', 'Twoje ceny wpisz wyżej')}
</section>${hubHtml(c)}` : ` <p class="pyt">${esc(c.i)}</p>
 ${ktagHtml(c)}
 <div class="wynik" id="wynik" aria-live="polite">${PR.zd}
  <div class="sum sr"><span class="k" id="sk">${PR.sk}</span><span class="v" id="sv">${PR.sv}</span></div>${PR.op || ''}<p class="blad" id="cerr" hidden>Wpisz liczby, np. 0,5 albo 1,10.</p></div><p class="lz" id="lz-g" hidden></p>
 <div class="wyk" id="wyk" aria-label="Porównanie" hidden></div>
 ${PRZYK}${CENY_PW}
</section>
<section class="card" aria-labelledby="hz">
 <h2 id="hz">Zmień na swoje liczby</h2>
 <div id="cf" class="pola2"></div>${NOTA}<p class="lz" id="lz-z" hidden></p>
</section>${IN ? IN.html : ''}${hubHtml(c)}`}
<details class="card wyl" id="wyl">
 <summary><span>Pokaż wyliczenie</span><i aria-hidden="true">▾</i></summary>
 <div class="wyl-in">
  <div class="paragon"><div class="ph">ILE NAPRAWDĘ<small>paragon z liczenia</small></div><div id="cl">${PR.cl}</div><div class="line psuma" id="psuma">${PR.psuma}</div></div>
  <div id="bars" hidden></div>
  <h3>Wzór</h3><p class="mono-s" id="cw">${esc(c.w || '')}</p>
  <h3>Źródła</h3><div class="mono-s zrodla-box" id="cs" data-pre="1">${PR.zrodla}</div>
  ${seo.jak.length ? `<h3>Jak liczymy</h3><p class="mono-s">${seo.jak.map(esc).join(' ')}</p>` : ''}
  ${(() => { const K = SI.kontekstLiczb(c, ZRL_CTX); return (K.lista ? `<h3>Skąd liczby w polach</h3>${K.lista}` : '') + `<h3>Kiedy wynik będzie inny</h3>${K.zdania.length > 1 ? `<ul class="mono-s rodz">${K.zdania.map(x => x.gdy ? `<li data-gdy="${esc(x.gdy)}"${window.ILE.widoczne(x, window.ILE.licz(c).v) ? '' : ' hidden'}>${esc(x.t)}</li>` : `<li>${esc(x)}</li>`).join('')}</ul>` : `<p class="mono-s">${esc(K.inny)}</p>`}`; })()}
  ${SI.wklejBlok(c, BAZA)}
 </div>
</details>
${PR.tabela}
${lk}
<section class="filmy" id="filmy" aria-label="Film"></section>
${seo.faq.length ? `<section class="card faq" aria-labelledby="hf">
 <h2 id="hf">Pytania</h2>
${seo.faq.map(([q, a]) => ` <details><summary>${esc(q)}</summary><p>${esc(a)}</p></details>`).join('\n')}
</section>` : ''}
<section class="card powiazane" aria-labelledby="hp"><h2 id="hp">Zobacz też</h2><div class="mini" id="mini">${PR.mini}</div><a class="wszystkie" href="${BAZA}${katUrl(katDla(c))}">Wszystkie: ${esc(katDla(c).nazwa)} →</a></section>
${FORMULARZ}
${proba ? stopkaN.replace(/\n<script src="\/licznik\.js[^]*$/, '') : stopkaN}
</main>
<div class="lepki" id="lepki" aria-hidden="true">${nowy ? '<span id="lk-a"></span> ' : ''}<b id="lk-k"></b></div>
<noscript><p class="stopka">Kalkulator wymaga włączonego JavaScriptu (liczy w Twojej przeglądarce).</p></noscript>
<script src="/dane.js?v=${VER.dane}"></script>
<script src="/nowy.js?v=${VN.js}"></script>
<script src="/obrazek.js?v=${VN.obr}"></script>${Object.keys(POLA_I).length ? `
<script type="application/json" id="pola-i">${JSON.stringify(POLA_I).replace(/</g, '\\u003c')}</script>
<script src="/pola.js?v=${V('pola.js')}"></script>` : ''}${nowy ? `
<script type="application/json" id="uk-d">${UJ.dane(c, UK, n => N214.ikona(n, 'uk-svg'))}</script>
<script src="/uklad.js?v=${V('uklad.js')}"></script>` : ''}
<script src="/liczby.js?v=${V('liczby.js')}"></script>
<script src="/app.js?v=${VER.app}"></script>
<script src="/ulubione.js?v=${V('ulubione.js')}"></script>
${SI.KOPIUJ}
${proba ? '' : analityka}
</body>
</html>
`;
    const NOWY = UKLAD.NOWY_UKLAD.includes(c.id);
    if ((NOWY || UKLAD.PROBA.includes(c.id)) && !UK) throw new Error(`uklad_dane.js: brak UKLAD['${c.id}']`);
    zapisz(cel(`kalkulatory/${c.id}/index.html`), NOWY ? strona(true).replace('</head>', `${UKLAD_CSS}\n</head>`) : strona(false));
    if (UKLAD.PROBA.includes(c.id)) PROBY.push([`proba/${c.id}/index.html`, strona(true, true)]);   // zapis na końcu – katalog /proba/ budowa czyści
    // N259: wersja do wklejenia (iframe) – te same pola i wynik, noindex, canonical do kalkulatora; z zewnątrz tylko licznik Cloudflare (jak wszędzie)
    zapisz(cel(`osadz/${c.id}/index.html`), SI.osadz({ c, PR, stan: dataStan(c.id), nota: SI.KALK_LEKI.has(c.id) ? SI.notaLeki(N214.ikona) : '', css: VN.css, dz: DZ[c.cat], zrl: SI.linijkaZrodla(c, ZRL_CTX, ''), skrypty: `<script src="/dane.js?v=${VER.dane}"></script>
<script src="/nowy.js?v=${VN.js}"></script>
<script src="/app.js?v=${VER.app}"></script>
${analityka}` }));   // N259 (dopisek Pawła): licznik Cloudflare Web Analytics jak na całej stronie – wyświetlenia ramek per kalkulator + domena z Referer; bez cookies
  });

  console.log(`„i” przy cenach z automatu (N404): ${Z_I.length} kalkulatorów`);

  // ---- N219: kategorie, /kalkulatory/, wyszukiwarka „Czego szukasz?” ----
  const STR = window.ILE.STRONY || [];
  const odm = (n, a, b, c) => n === 1 ? a : (n % 10 >= 2 && n % 10 <= 4 && (n % 100 < 10 || n % 100 >= 20)) ? b : c;
  const ileKalk = n => `${n} ${odm(n, 'kalkulator', 'kalkulatory', 'kalkulatorów')}`;
  // N385: LICZBA KALKULATORÓW w kategorii = zawsze naListe(i).length (główna, /kalkulatory/, wyszukiwarka; suma = „N kalkulatorów”);
  // strony spoza KALK (promocje na pizzę, porównywarka abonamentów) mają na stronie kategorii osobną sekcję „Przydatne też” i nie są liczone jako kalkulatory
  const naListe = i => KALK.filter(c => c.cat === i && !c.bezListy);   // bezListy: strona zostaje, poza listami i wyszukiwarką (od N219b żaden kalkulator go nie ma)
  const strDla = i => STR.filter(x => x.cat === i);
  // N219b: wynik na kafelek – zawsze słowo + kwota + okres: „oszczędzasz 211 zł na rok” (zielone) albo „kosztuje 4,82 zł na rok” (N291: bez „/”); bez minusów.
  // Opis kafelka: 5. pole KATALOG w dane.js (w = słowo, o = okres, kw = kwota z wierszy rachunku, z:'kalk' = bez filmu, wf = słowo dla filmu).
  // Kwota: kalkulator (zdanie wyniku albo kw) – N408.
  const OKRES_FILM = { 'lata 3–5': '3 lata', 'tam i z powrotem': 'podróż', '1. miesiąc': '1. miesiąc' };
  // r = wynik zależy od sytuacji (może wyjść na minus) → neutralnie „w przykładzie różnica”; p = wynik filmu (taniej w filmie) – N224
  const SLOWO = { o: 'oszczędzasz', k: 'kosztuje', r: 'w przykładzie różnica', p: 'w filmie taniej o' };
  // N289 (decyzja Pawła): prościej – „147 zł mniej na rok” (p), „978 zł różnicy na rok” (r); kwota na początku. Pod spodem i tak „film #N” / „przykład”.
  // N291: także „kosztuje 156 zł na rok” / „oszczędzasz 211 zł na rok” (dawniej „/ rok”); rzeczowniki, przy których „na …” nie brzmi po polsku – odmiana w NA_OKRES_ZD
  const NA_OKRES_ZD = { Wigilia: 'na Wigilię', osoba: 'na osobę', paczka: 'za paczkę', butelka: 'za butelkę', kuracja: 'za kurację', opakowanie: 'na opakowaniu', 'minuta pokazu': 'za minutę pokazu', jednorazowo: 'jednorazowo', spóźnienie: 'za spóźnienie', wyjazd: 'za wyjazd', święta: 'za święta', zakup: 'przy zakupie', podróż: 'za podróż', bak: 'za bak', noc: 'za noc', 'mies.': 'na miesiąc', '2 mies.': 'na 2 miesiące', '30 rat': 'za 30 rat', 'ponad 14 dni': 'za ponad 14 dni' };
  const naOkres = o => !o ? '' : NA_OKRES_ZD[o] ? ' ' + NA_OKRES_ZD[o] : /^(kg|szt|l\b|litr|opak|porcj|bilet|seans|stron|\d+ (noc|dni))/.test(o) ? ' za ' + o : ' na ' + o;   // „na rok”, „na 3 lata”, „na Wigilię”, „za kg mięsa”, „za szt.”, „za 5 nocy, 4 osoby”
  const tekstKafelka = (t, kw, okres) => t === 'p' ? `${N214.kwota(kw)} mniej${naOkres(okres)}`
    : t === 'r' ? `${N214.kwota(kw)} różnicy${naOkres(okres)}` : `${SLOWO[t] || t} ${N214.kwota(kw)}${naOkres(okres)}`;
const tFilm = (sp, o) => { const rozn = (o.typ || 'koszt') === 'roznica'; return sp.wf === 'p' ? (rozn ? 'p' : 'k') : sp.wf || (rozn ? 'o' : 'k'); };
  // N408: kwota na kafelku i w wyszukiwarce ZAWSZE z kalkulatora (ten sam wzór i te same pola co wynik na stronie); kwota z filmu tylko przy filmach.
  const wynikKafelka = c => {
    const sp = c.kafel || {};
    let t, kw, okres, q = null;
    try {
      const { r, v } = window.ILE.licz(c); q = window.ILE.zdanie(c, r, v);
      kw = sp.kw ? sp.kw(r, v) : typeof q.k === 'number' ? q.k : isFinite(r.sv) ? r.sv : window.ILE.num(String(q.k || '').replace(/[^\d,.]/g, ''));   // zdanie z kwotą tekstem (np. „117,48 zł”) → r.sv
    } catch (e) { kw = NaN; }
    t = sp.w || 'k'; okres = sp.o;
    if (t === 'r' && sp.wf === 'p' && q && /mniej|taniej|oszczęd/i.test([q.a, q.b].join(' ')) && !/więcej|drożej/i.test([q.a, q.b].join(' '))) t = 'p';
    if (!(isFinite(kw) && Math.abs(kw) > 0)) { console.log('UWAGA: kafelek bez kwoty – ' + c.id); return null; }
    return { tekst: tekstKafelka(t, Math.abs(kw), okres), zielone: t === 'o' || t === 'p', pod: 'przykład' };
  };
  // ten sam format dla konkretnego odcinka (kafelki „Najnowsze odcinki”): wynik filmu w zł, inaczej kafelek kalkulatora
  const wynikFilmu = (o, c) => {
    if (!['koszt', 'roznica'].includes(o.typ || 'koszt') || typeof o.kwota !== 'number') return wynikKafelka(c);
    const t = tFilm(c.kafel || {}, o), okres = OKRES_FILM[o.okres] || o.okres;
    return { tekst: tekstKafelka(t, o.kwota, okres), zielone: t === 'o' || t === 'p', pod: `film #${o.nr}` };
  };
  const wynikHtml = w => w ? `<small><em class="${w.zielone ? 'osz' : 'kos'}">${esc(w.tekst)}</em> · ${esc(w.pod)}</small>` : '';
  const kafelek = c => `<a class="kt ${DZ[c.cat]}" href="${BAZA}/kalkulatory/${c.id}/">${N214.ikona(c.ik, 'tik kt-i')}<span><b>${esc(c.haslo)}${c.nowe ? ' <em class="nowe">Nowe</em>' : ''}</b>${wynikHtml(wynikKafelka(c))}</span></a>`;
  const kafelekStrony = x => `<a class="kt ${DZ[x.cat]}" href="${BAZA}${x.href}">${N214.ikona(x.ik || 'calculator', 'tik kt-i')}<span><b>${esc(x.nazwa)}</b><small>${esc(x.tag)}${x.am ? ' · ' + esc(x.am) : ''}</small></span></a>`;
  // N263: na głównej kategorie jako LISTA wierszy (ikona w kółku w kolorze kategorii · nazwa · liczba kalkulatorów · 3–4 przykłady zwykłymi słowami + „…”),
  // cały wiersz = jeden link do /kategoria/<id>/. Przykłady: KATEGORIE[].przyklady (ręcznie) albo krótkie nazwy kalkulatorów kategorii
  // (KATALOG → 5. pole p, inaczej dane/sezon.json → nazwy, inaczej krot do dwukropka) w kolejności: wejścia z 30 dni (dane/wejscia_30d.json,
  // jak /kalkulatory/ – N251), stała kolejność KATEGORIE[].top, reszta wg KATALOG. Max 45 znaków (jedna linijka na telefonie) – ucięte do pełnego słowa + „…”.
  const PRZ_MAX = 45, PRZ_TEL = 30, KOL_KATALOG = Object.keys(window.ILE.KATALOG);
  const PRZ_NAZWY = (() => { try { return JSON.parse(fs.readFileSync('dane/sezon.json', 'utf8')).nazwy || {}; } catch (e) { return {}; } })();
  const PRZ_WEJ = (() => { try { return JSON.parse(fs.readFileSync('dane/wejscia_30d.json', 'utf8')); } catch (e) { return {}; } })();
  const malaLitera = t => /^[A-ZĄĆĘŁŃÓŚŹŻ][a-ząćęłńóśźż]+(\s|$)/.test(t) && !/[.!]/.test(t.split(/\s/)[0]) && !/^(Allegro|Booking|Żappsy|Netflix|Spotify|InPost|ORLEN|Pyszne|Biedronka|Lidl|Wigilia|Sylwester)\b/.test(t) ? t[0].toLowerCase() + t.slice(1) : t;
  const przykladyKat = (i, MAX = PRZ_MAX) => {
    const k = KATEGORIE[i], kk = naListe(i), n = kk.length + strDla(i).length;
    let nazwy = Array.isArray(k.przyklady) && k.przyklady.length ? k.przyklady.slice() : (() => {
      const pkt = c => { const t = (k.top || []).indexOf(c.id); return [-(+PRZ_WEJ[c.id] || 0), t >= 0 ? t : 99, KOL_KATALOG.indexOf(c.id)]; };
      return kk.slice().sort((a, b) => { const x = pkt(a), y = pkt(b); for (let j = 0; j < x.length; j++) if (x[j] !== y[j]) return x[j] - y[j]; return 0; })
        .map(c => (c.kafel && c.kafel.p) || PRZ_NAZWY[c.id] || c.krot.split(':')[0].replace(/\s*\b20\d\d\b/, '').trim());
    })();
    nazwy = nazwy.slice(0, 4).map((t, j) => j ? malaLitera(t) : t[0].toUpperCase() + t.slice(1));
    // całe przykłady, dopóki z „…” mieszczą się w MAX (PRZ_MAX; telefon < 520 px: PRZ_TEL – druga, krótsza wersja); gdy całych jest < 3 – następny ucięty do pełnego słowa (bez wiszącego „na”, „czy”…)
    const ok = []; for (const t of nazwy) { if ([...ok, t].join(', ').length + 1 > MAX) break; ok.push(t); }
    let txt = ok.join(', '), cut = false;
    if (ok.length < 3 && ok.length < nazwy.length) {
      txt = [...ok, nazwy[ok.length]].join(', ').slice(0, MAX - 1);
      txt = txt.slice(0, txt.lastIndexOf(' ')).replace(/(\s+[a-ząćęłńóśźż]{1,3})+$/, '').replace(/[\s,;:–-]+$/, ''); cut = true;
    }
    return txt + (cut || n > ok.length ? '…' : '');
  };
  // N263b: liczba kalkulatorów = sama szara cyfra przy prawej krawędzi (aria-hidden, wyrównana w jednej linii); czytnik ekranu słyszy „Prąd, 14 kalkulatorów” (.kat-s).
  // bez = indeks bieżącej kategorii (blok „Inne kategorie” na /kategoria/<id>/ – ta sama lista bez niej).
  const listaKatGlowna = (bez = -1) => { const lista = KATEGORIE.map((k, i) => i).filter(i => i !== bez), wr = Math.ceil(lista.length / 2);
    return `<ul class="kat-lista" style="--wr:${wr}">${lista.map((i, j) => { const k = KATEGORIE[i], n = naListe(i).length;
      return `<li${j === wr - 1 ? ' class="kol-k"' : ''}><a class="kat-w ${k.dz}" href="${BAZA}${katUrl(k)}">${N214.ikona(k.ik, 'ico')}<span class="kat-t"><span class="kat-n"><b>${esc(k.nazwa)}</b><span class="kat-s">, ${n} ${odm(n, 'kalkulator', 'kalkulatory', 'kalkulatorów')}</span></span><span class="kat-p kp-d">${esc(przykladyKat(i))}</span><span class="kat-p kp-m">${esc(przykladyKat(i, PRZ_TEL))}</span></span><span class="kat-ile" aria-hidden="true">${n}</span></a></li>`; }).join('')}</ul>`; };
  // indeks wyszukiwarki → szukaj_indeks.js (generowany; logika: szukaj.js, test: node test_szukaj.js)
  const SZ_IK = new Set(), szE = [];
  KATEGORIE.forEach((k, i) => { SZ_IK.add(k.ik); szE.push({ typ: 'kat', u: katUrl(k), h: k.nazwa, w: ileKalk(naListe(i).length), ik: k.ik, dz: k.dz, s: [k.slowa, k.zd, k.h1].join(' ') }); });
  KALK.filter(c => !c.bezListy).forEach(c => {
    const w = wynikKafelka(c), odc = ODCINKI.filter(o => o.id === c.id && !o.plan);
    SZ_IK.add(c.ik);
    szE.push({ typ: 'kalk', u: `/kalkulatory/${c.id}/`, h: c.haslo, n: [c.krot, ...odc.filter(o => !window.ILE.FILM_WIDOK[o.nr]).map(o => o.nazwa || '')].join(' ') /* N416: film o innej rzeczy niż kalkulator (lodówka w „urzadzenie”) liczy się słabiej niż własna nazwa */, w: [w && w.tekst, katDla(c).nazwa].filter(Boolean).join(' · '), ik: c.ik, dz: DZ[c.cat],
      s: [c.t, c.k, c.szukaj, katDla(c).nazwa, c.st, c.h1, ...odc.map(o => (o.nazwa || '') + ' ' + (o.tytul || ''))].filter(Boolean).join(' ') });
  });
  STR.forEach(x => { SZ_IK.add(x.ik || 'calculator'); szE.push({ typ: 'strona', u: x.href, h: x.nazwa, w: x.tag + (x.am ? ' · ' + x.am : ''), ik: x.ik || 'calculator', dz: DZ[x.cat], s: x.szukaj + ' ' + KATEGORIE[x.cat].nazwa, waga: -0.2 }); });
  [['/moje-rachunki/', 'Moje rachunki: ile przepłacasz?', 'wallet', 'wpisz swoje kwoty', 'moje rachunki ile przepłacam przepłacać przepłacanie za dużo płacę opłaty miesięczne domowe wydatki budżet obniżyć rachunki płacić mniej'],
   ['/ceny/', 'Ceny dziś: co potaniało, co podrożało', 'trending-down', 'codziennie', 'ceny dziś zmiany cen potaniało podrożało tanieje drożeje paliwo prąd'],
   ['/oszczednosci/', 'Ile możesz zaoszczędzić w ciągu roku', 'pig-money', 'ranking porad', 'oszczędności oszczędzanie oszczędzać ranking porady jak oszczędzić'],
   ['/okazje/', 'Dobre okazje teraz', 'sparkles', 'sprawdzone oferty', 'okazje okazja oferty za darmo za 0 zł promocje teraz'],
   ...(OKOL ? [['/weekend/', 'W okolicy: co robić tanio albo za darmo?', 'map-pin', 'w okolicy', 'w okolicy blisko weekend sobota niedziela na weekend w tygodniu dziś jutro poniedziałek wtorek środa czwartek piątek tani wtorek co robić gdzie iść wyjść tanio taniej za darmo darmowe wydarzenia z dziećmi basen muzeum lodowisko koncert kino teatr kręgle kręgielnia gokarty bilard promocja happy hours wolny wstęp ferie święta atrakcje dla rodzin aquapark termy park rozrywki park wodny trampoliny'],
     ...(SO.NOWY() ? require('./strony_miasta.js').LISTA.map(m => [`/weekend/${m.v}/`, `Co robić ${m.w}?`, 'map-pin', 'mapa i ceny', `${m.miasto} co robić ${m.w} atrakcje gdzie iść weekend za darmo z dziećmi lodowisko basen muzeum mapa`]) : []),
     ...SW.WOJ.map(([n, w]) => [`/weekend/${w}/`, `W okolicy: ${n}`, 'map-pin', 'co robić, dowolny dzień', `w okolicy na weekend weekend w tygodniu ${n} ${(x => x.m.concat(x.g).join(' '))(SW.miastaWoj(w))} sobota niedziela poniedziałek wtorek środa czwartek piątek co robić co taniej tanio za darmo z dziećmi basen muzeum lodowisko koncert wydarzenia kręgle gokarty kino promocja na ferie zajęcia w ferie atrakcje aquapark ${SA.aktywne(window.ILE, dataPL(Date.now())).filter(o => o.woj === n).map(o => o.t.split(':')[0]).join(' ')}`])] : [
   ['/weekend/', 'Co taniej w ten weekend?', 'calendar', 'na weekend', 'weekend sobota niedziela co robić gdzie iść tanio za darmo darmowe wydarzenia z dziećmi basen muzeum lodowisko koncert kino teatr wolny wstęp'],   // N339
   ['/w-tygodniu/', 'Co taniej w tygodniu?', 'calendar', 'w tygodniu', 'w tygodniu dni powszednie poniedziałek wtorek środa czwartek piątek tani wtorek tańszy poniedziałek kręgle kręgielnia gokarty kino bilard tanio za darmo promocja happy hours'],   // N375
   ...SW.WOJ.map(([n, w]) => [`/w-tygodniu/${w}/`, `W tygodniu: ${n}`, 'map-pin', 'co taniej w tygodniu', `w tygodniu ${n} ${(x => x.m.concat(x.g).join(' '))(SW.miastaWoj(w))} poniedziałek wtorek środa czwartek piątek kręgle gokarty kino tanio promocja`]),
   ...SW.WOJ.map(([n, w]) => [`/weekend/${w}/`, `Na weekend: ${n}`, 'map-pin', 'co taniej w weekend', `weekend ${n} ${(x => x.m.concat(x.g).join(' '))(SW.miastaWoj(w))} sobota niedziela co robić tanio za darmo z dziećmi basen muzeum lodowisko koncert wydarzenia na ferie zajęcia w ferie`])]),
   ...SC.DZIALY.filter(D => CENY.P.some(p => p.dz === D.id)).map(D => [`/ceny/${D.id}/`, D.st, D.ik, 'ceny dziś', `ceny ${D.nazwa} ${D.pyt} ${[...new Set(CENY.P.filter(p => p.dz === D.id).map(p => p.grupa))].join(' ')} cena dziś ile kosztuje podrożało potaniało`]),   // N330
   ['/tydzien/', 'Tygodnik: zmiany cen co niedzielę', 'calendar', 'co niedzielę', 'tygodnik niedziela tydzień zmiany cen'],
   ...RAPORTY.map(R => [SRP.adres(R), 'Raport: bilet miesięczny w miastach', 'bus', R.wydanie, `raport bilet miesięczny 30-dniowy komunikacja miejska ranking miast ${R.miasta.map(x => x.miasto).join(' ')} mzk mpk ztm dane dla mediów`]),   // N364
   ['/indeks/', 'Indeks: co podrożało w miesiącu', 'chart-bar', 'co miesiąc', 'indeks cen inflacja koszyk miesiąc miesięczny co podrożało w listopadzie grudniu drożyzna dane csv'],
   ['/odcinki/', 'Wszystkie odcinki', 'play', 'filmy', 'odcinki filmy film youtube tiktok facebook wideo'],
   ...ZMIANY.map(Z => [Z.adres, SZM.TYTUL(Z.rok), 'trending-up', 'zmiany od stycznia', `co zdrożeje drożeje podrożeje podwyżki zmiany od 1 stycznia ${Z.rok} nowy rok ${Z.pozycje.map(p => p.t).join(' ')} akcyza opłata paliwowa`])].forEach(([u, h, ik, w, s]) => { SZ_IK.add(ik); szE.push({ typ: 'strona', u, h, w, ik, dz: 'dz-zakupy', s, waga: -0.3 }); });
  // N234: numer filmu w wyszukiwarce → kalkulator z odcinka (ten sam cel co krótki adres /N, ale bez znacznika ?z=film)
  ODCINKI.filter(o => !o.plan && o.yt && o.pa && (o.href || KALK.some(k => k.id === o.id))).forEach(o => {
    const c = KALK.find(k => k.id === o.id);
    szE.push({ typ: 'odc', nr: o.nr, pa: o.pa, u: window.ILE.adresFilmu(o), h: `Odcinek #${o.nr}: ${o.nazwa || (c && c.krot) || ''}`, w: 'kalkulator z filmu', ik: 'play', dz: c ? DZ[c.cat] : 'dz-zakupy', s: '' });
  });
  SZ_IK.add('play');
  SZ_IK.add('calculator');
  { const { norm } = require('./szukaj.js');   // słowa „reszty” już znormalizowane i bez powtórek (mniejszy plik)
    szE.forEach(e => { const tyt = new Set(norm(e.h + ' ' + (e.n || '')).split(' ')); e.s = [...new Set(norm(e.s).split(' '))].filter(w => w && !tyt.has(w)).join(' '); }); }
  const IKT = JSON.parse(fs.readFileSync('ikony_strona.json', 'utf8')).ikony, szI = {}; [...SZ_IK].sort().forEach(n => { if (IKT[n]) szI[n] = IKT[n]; });
  // N343: słownik cen dla kafelka „Ceny dziś: masło” (pierwsze słowo krótkiej nazwy śledzonej ceny; marki serwisów z wielkiej litery)
  const SZ_CZ = [], SZ_CZ_BEZ = new Set(['red', 'player', 'prog', 'skladniki', 'mrozone', 'swiezy', 'materialy', 'dostawa', 'koncentrat', 'abonament', 'plyn', 'filet', 'platki']);   // bez przymiotników i słów zbyt ogólnych
  { const { norm } = require('./szukaj.js'); const byl = new Set();
    CENY.P.filter(p => !p.woj).forEach(p => { const w = String(p.krotko || p.nazwa).split(/[\s–(),:]+/)[0], k = norm(w);
      if (!k || k.length < 3 || /^\d/.test(k) || byl.has(k) || SZ_CZ_BEZ.has(k)) return; byl.add(k);
      SZ_CZ.push([k, /^[A-ZĄĆĘŁŃÓŚŹŻ0-9+]{2,}$/.test(w) || /Serwisy|Abonamenty/.test(p.grupa) ? w : w.toLowerCase()]); }); }
  const SZ_TXT = `// N219: indeks wyszukiwarki „Czego szukasz?” – GENERUJE zbuduj.js z dane.js (KATEGORIE, KATALOG, KALK, STRONY, SYNONIMY). Nie edytuj ręcznie.\nwindow.ILE_SZUKAJ=${JSON.stringify({ syn: window.ILE.SYNONIMY, i: szI, e: szE, cz: SZ_CZ }).replace(/</g, '\\u003c')};\nif(typeof module!=='undefined')module.exports=window.ILE_SZUKAJ;\n`;
  { let st = null; try { st = fs.readFileSync('szukaj_indeks.js', 'utf8'); } catch (e) {} if (st !== SZ_TXT) zapisz('szukaj_indeks.js', SZ_TXT); }
  const SZ_HTML = `<form class="card szukaj" id="szf" role="search" action="${BAZA}/kalkulatory/" method="get"><label class="sz-l" for="q">${N214.ikona('search', 'tik')}Czego szukasz?</label><input id="q" name="q" type="search" placeholder="np. prąd, Netflix, paczka" autocomplete="off" enterkeyhint="search"><div class="sz-w" id="szw"${SPW.ustawienia().szukaj ? ' data-czekam="1"' : ''} aria-live="polite" hidden></div></form>`;
  const SZ_SKRYPTY = `<script src="/szukaj_indeks.js?v=${V('szukaj_indeks.js')}" defer></script>\n<script src="/szukaj.js?v=${VER.sz}" defer></script>`;
  // N329 (decyzja Pawła 15.12.2026): „Ulubione” i „Ostatnio używane” bez konta – logika i zasady zapisu w ulubione.js (zapis tylko po kliknięciu,
  // same identyfikatory kalkulatorów, nigdy kwoty). Wiersz „Twoje kalkulatory”: /kalkulatory/ zawsze (z „Pamiętaj ostatnie”), główna tylko gdy coś zapisane.
  // Opakowanie .ul-w ma data-poza-szukaniem (chowa się przy wyszukiwaniu), a sama sekcja #ul ma własne hidden (pokazuje ją ulubione.js).
  const UL_NAZWY = (() => { const S = (() => { try { return JSON.parse(fs.readFileSync('dane/sezon.json', 'utf8')).nazwy || {}; } catch (e) { return {}; } })();
    const o = {}; KALK.filter(c => !c.bezListy).forEach(c => { o[c.id] = [S[c.id] || c.krot.split(':')[0].replace(/\s*\b20\d\d\b/, '').trim(), DZ[c.cat]]; }); return o; })();
  const UL_SKRYPT = `<script src="/ulubione.js?v=${V('ulubione.js')}" defer></script>`;
  const ulPasek = zawsze => `<div class="ul-w" data-poza-szukaniem><section class="card ul-pasek" id="ul" aria-labelledby="hul"${zawsze ? ' data-zawsze="1"' : ''} hidden><h2 id="hul">Twoje kalkulatory</h2><p class="ul-i" id="ul-i" hidden></p><div class="ul-g" id="ul-g" hidden></div>${zawsze ? '<button type="button" class="ul-zg" id="ul-zg" hidden>Pamiętaj ostatnie</button>' : ''}<button type="button" class="ul-wy" id="ul-wy" hidden>✕ Wyczyść</button></section></div>
<script type="application/json" id="ul-dane">${JSON.stringify(UL_NAZWY).replace(/</g, '\\u003c')}</script>`;
  // N251: /kalkulatory/ = po 3 kafelki na kategorię + „Wszystkie: <Kategoria> (N) →” (pełna lista = TYLKO strona kategorii – N234; Google: bez
  // dwóch prawie takich samych stron). Kolejność wyboru: (1) kalkulatory sezonowe w trwającym sezonie (dane/sezon.json: sezony.<RRRR-MM|MM>
  // + trwające okresy), (2) wejścia z 30 dni (dane/wejscia_30d.json {id: liczba} – opcjonalny; dziś go nie ma), (3) stała kolejność
  // KATEGORIE[].top w dane.js, (4) reszta w kolejności KALK. Test innego dnia: SEZON_DZIS=RRRR-MM-DD node zbuduj.js
  const TOP_N = 3;
  const sezonIds = (() => {
    let S = null; try { S = JSON.parse(fs.readFileSync('dane/sezon.json', 'utf8')); } catch (e) {}
    const dz = process.env.SEZON_DZIS || dataPL(Date.now()), [rr, mm] = dz.split('-'), md = dz.slice(5, 10), w = (a, b) => (a <= b ? md >= a && md <= b : md >= a || md <= b);
    const mies = S && ((S.sezony || {})[`${rr}-${mm}`] || (S.sezony || {})[mm]);
    return [...((mies && mies.kalkulatory) || []), ...((S && S.okresy) || []).filter(o => o && Array.isArray(o.kalkulatory) && w(o.od, o.do)).flatMap(o => o.kalkulatory)];
  })();
  const WEJ = (() => { try { return JSON.parse(fs.readFileSync('dane/wejscia_30d.json', 'utf8')); } catch (e) { return {}; } })();
  const wybierz3 = i => {
    const kk = naListe(i), k = KATEGORIE[i], pkt = c => {
      const s = sezonIds.indexOf(c.id), t = (k.top || []).indexOf(c.id), w = +WEJ[c.id] || 0;
      return [s >= 0 ? 0 : 1, s >= 0 ? s : 0, -w, t >= 0 ? t : 99, KALK.indexOf(c)];
    };
    (k.top || []).forEach(id => { if (!kk.some(c => c.id === id)) console.log(`UWAGA: KATEGORIE[${k.id}].top – nie ma kalkulatora ${id} w tej kategorii`); });
    return kk.slice().sort((a, b) => { const x = pkt(a), y = pkt(b); for (let j = 0; j < x.length; j++) if (x[j] !== y[j]) return x[j] - y[j]; return 0; }).slice(0, TOP_N);
  };
  const TOP3 = KATEGORIE.map((k, i) => wybierz3(i).map(c => c.id));
  const listaKategorii = () => KATEGORIE.map((k, i) => {
    const n = naListe(i).length;
    if (!n) return '';
    const wyb = TOP3[i].map(id => KALK.find(c => c.id === id));
    return `<section class="card dzk ${k.dz}" aria-labelledby="dz${i}"><div class="dzh">${N214.ikona(k.ik, 'ico')}<h2 id="dz${i}"><a href="${BAZA}${katUrl(k)}">${esc(k.nazwa)}</a></h2><span class="ile">${n}</span></div>
<div class="kt-grid">${wyb.map(kafelek).join('')}</div><a class="kat-wsz" href="${BAZA}${katUrl(k)}">Wszystkie: ${esc(k.nazwa)} (${n}) →</a></section>`;
  }).join('\n');

  // N230: sezon na zakres dni (dane/sezon.json → okresy), np. sezon PIT 1.01–30.04 – blok wyróżniony na głównej i na górze strony kategorii;
  // widoczny od pokaz_od (miesiąc przed sezonem, N226) do „do” włącznie. Test innego dnia: SEZON_DZIS=RRRR-MM-DD node zbuduj.js
  const OKRESY = (() => { try { return JSON.parse(fs.readFileSync('dane/sezon.json', 'utf8')).okresy || []; } catch (e) { return []; } })();
  const okresTeraz = (() => {
    const md = (process.env.SEZON_DZIS || dataPL(Date.now())).slice(5), w = (a, b) => (a <= b ? md >= a && md <= b : md >= a || md <= b);
    return OKRESY.filter(o => o && o.tytul && Array.isArray(o.kalkulatory) && w(o.pokaz_od || o.od, o.do)).map(o => ({ ...o, trwa: w(o.od, o.do) }));   // N234: trwa = sezon już się zaczął (nie tylko zapowiedź)
  })();
  const okresHtml = (o, h) => {
    const ids = o.kalkulatory.filter(id => { const ok = KALK.some(k => k.id === id && !k.bezListy); if (!ok) console.log('UWAGA: dane/sezon.json (okresy) – nieznany kalkulator: ' + id); return ok; }).slice(0, 6);
    if (!ids.length) return '';
    return `<section class="card sezon sezon-wyr" aria-labelledby="${h}" data-poza-szukaniem><h2 id="${h}">${N214.ikona('calendar', 'tik')}${esc(o.tytul)}</h2>${o.zd ? `<p class="pyt">${esc(o.zd)}</p>` : ''}<div class="kt-grid">${ids.map(id => kafelek(KALK.find(k => k.id === id))).join('')}</div></section>`;
  };
  // ---- B. strona główna (N244: nagłówek z menu jak na podstronach → wyszukiwarka → pasek sezonu (gdy trwa) → Kalkulatory (kategorie z KATEGORIE w dane.js – dziś 10)
  //      → Nowe odcinki → stopka; bez kafelków działów, każdy link najwyżej raz; mapa: fabryka docs/MAPA_STRONY.md, kontrola: node test_porzadek.js) ----
  {
    const stary = fs.readFileSync('index.html', 'utf8');
    // N194: 3 ostatnie opublikowane odcinki w HTML (widoczne bez JS). N219: bez dane.js na głównej – kafelki gotowe w HTML,
    // a kandydaci na „najnowsze” (z godziną publikacji) w małym JSON; przeglądarka podmienia, gdy po budowie minie godzina publikacji
    const kafelekFilmu = o => {
      const c = KALK.find(k => k.id === o.id);
      const w = N214.kafelFilmu(wynikFilmu(o, c), OKLADKI[o.nr]);   // N219b: format kafelków kalkulatorów; N332: kwota zgodna z okładką (dane/okladki.json)
      const mini = fs.existsSync(`img/filmy/mini/${o.nr}.webp`) ? `<picture><source type="image/webp" srcset="/img/filmy/mini/${o.nr}.webp?v=n180"><img src="/img/filmy/mini/${o.nr}.png?v=n180" alt="" width="116" height="116" loading="lazy"></picture>` : '';
      return `<a class="film3" data-nr="${o.nr}" href="${BAZA}/kalkulatory/${c.id}/">${mini}<span><small>Odc. #${o.nr}</small><b>${esc(N214.tytulKafelka(o, OKLADKI[o.nr], c.krot))}</b>${w ? `<em class="wyn${w.zielone ? ' osz' : ''}">${esc(w.tekst)}</em>` : ''}</span></a>`;
    };
    const zFilmem = ODCINKI.filter(o => !o.plan && !o.href && o.yt && o.pa && KALK.find(k => k.id === o.id)).sort((a, b) => b.nr - a.nr);
    const ostatnie = zFilmem.filter(o => Date.parse(o.pa) <= Date.now()).slice(0, 3);
    const kandydaci = [...zFilmem.filter(o => Date.parse(o.pa) > Date.now()), ...ostatnie].map(o => ({ nr: o.nr, pa: o.pa, h: kafelekFilmu(o) }));
    const kafelkiFilmow = ostatnie.map(kafelekFilmu).join('');
    // N234/N234b: blok sezonu na głównej = JEDEN NISKI PASEK, tylko gdy sezon trwa: tytuł (np. „Na grudzień”, „Sezon PIT”) + najwyżej 4 małe
    // przyciski (ikona + 1–2 słowa, bez opisów i kwot; telefon 2 × 2). Trwający okres (okresy, np. PIT 1.01–30.04) ma pierwszeństwo przed
    // „Na [miesiąc]” (sezony.MM). „Polecane teraz” (domyslny) i zapowiedź okresu (pokaz_od) na głównej się nie pokazują – zapowiedź jest
    // na górze strony kategorii (N230). Cel: na 375 × 667 widać nagłówek z menu, wyszukiwarkę i pasek (test_porzadek.js, N244).
    // Krótkie nazwy przycisków: dane/sezon.json → „nazwy” (id → 1–2 słowa), inaczej krot kalkulatora do dwukropka, bez roku.
    const SEZ = (() => { try { return JSON.parse(fs.readFileSync('dane/sezon.json', 'utf8')); } catch (e) { return null; } })();
    const sezonHtml = (() => {
      const md = (process.env.SEZON_DZIS || dataPL(Date.now())), [rr, mm] = md.split('-');
      const mies = SEZ && ((SEZ.sezony || {})[`${rr}-${mm}`] || (SEZ.sezony || {})[mm]);
      const okres = okresTeraz.find(o => o.trwa);
      // N245: miesiąc z „przed_okresem”: true wygrywa z trwającym okresem (np. „Na styczeń/luty” – kara za brak OC, ferie – w trakcie sezonu PIT)
      // N382: „paski” = pasek na zakres dni (pełne daty) – wygrywa z miesiącem, np. „Ferie i PIT” w drugiej połowie stycznia
      const pas = ((SEZ && SEZ.paski) || []).find(x => x && x.od <= md && md <= x.do && Array.isArray(x.kalkulatory));
      const zr = pas || (mies && mies.przed_okresem && Array.isArray(mies.kalkulatory) ? mies : null) || okres || (mies && Array.isArray(mies.kalkulatory) ? mies : null);
      // N373: wydanie specjalne („Na święta i Nowy Rok”) – przycisk codziennie do końca okresu, z krótką nazwą „Na święta”
      const weSw = (() => { try { const W = JSON.parse(fs.readFileSync('dane/weekend.json', 'utf8')).weekend; const d = process.env.SEZON_DZIS || dataPL(Date.now()); return !!(W && W.swieta && W.nd >= d); } catch (e) { return false; } })();
      // N382: od publikacji I tury do końca III tury ferii (dane/ferie.json) – ten sam przycisk codziennie, nazwa „Ferie i weekend”
      const weFe = !weSw && (() => { try { const d = process.env.SEZON_DZIS || dataPL(Date.now()), T = JSON.parse(fs.readFileSync('dane/ferie.json', 'utf8')).terminy || []; return T.some(t => t.pub <= d && d <= t.do); } catch (e) { return false; } })();
      const weNazwa = OKOL ? 'W okolicy' : weSw ? 'Na święta' : weFe ? 'Ferie i weekend' : 'Na weekend';
      const olDzien = OKOL && (() => { const d = process.env.SEZON_DZIS || dataPL(Date.now()), D = SO.dane(SW.wczytaj(fs, d), ST.wczytaj(fs, d), window.ILE); return D.karty.length > 0; })();   // N399: „W okolicy” – codziennie, gdy są oferty
      const weDzien = OKOL ? olDzien : weSw || weFe || (() => { const wd = new Date((process.env.SEZON_DZIS || dataPL(Date.now())) + 'T12:00:00Z').getUTCDay(); return wd === 0 || wd >= 4; })();   // N339
      // N375: pon.–śr. (poza weekendem i wydaniem specjalnym) przycisk „W tygodniu”, tylko gdy są karty z dniem od dziś
      const wtDzien = !OKOL && !weDzien && (() => { try { const d = process.env.SEZON_DZIS || dataPL(Date.now()), wd = new Date(d + 'T12:00:00Z').getUTCDay(); if (wd < 1 || wd > 3) return false; const T = JSON.parse(fs.readFileSync('dane/w_tygodniu.json', 'utf8')); return (T.karty || []).some(k => k && !k.ukryta && (k.dni || []).some(x => x && x.d >= d)); } catch (e) { return false; } })();
      if (!zr && wtDzien) return `<section class="card sezon-pasek" aria-labelledby="hsz" data-poza-szukaniem><h2 id="hsz">${N214.ikona('calendar', 'tik')}Teraz</h2><div class="sz-g"><a class="sz-c dz-abonamenty" href="${BAZA}/w-tygodniu/">${N214.ikona('calendar', 'tik')}<span>W tygodniu</span></a></div></section>`;
      if (!zr && OKOL) return '';   // N409: „W okolicy” jest w menu – ten sam link na głównej najwyżej raz
      if (!zr) return weDzien ? `<section class="card sezon-pasek" aria-labelledby="hsz" data-poza-szukaniem><h2 id="hsz">${N214.ikona('calendar', 'tik')}Teraz</h2><div class="sz-g"><a class="sz-c dz-abonamenty" href="${BAZA}/weekend/">${N214.ikona('calendar', 'tik')}<span>${weNazwa}</span></a></div></section>` : '';
      // N239: strony sezonowe (dane/sezon.json → strony: adres, krótka nazwa, ikona, od–do RRRR-MM-DD) – przycisk PRZED kalkulatorami w tym samym pasku
      // (np. „Co zdrożeje” 15.12–31.01 obok świątecznych kalkulatorów i PIT); razem najwyżej 4 przyciski
      const dzisS = process.env.SEZON_DZIS || dataPL(Date.now());
      const strS = ((SEZ && SEZ.strony) || []).filter(x => x && x.u && x.n && x.od <= dzisS && dzisS <= x.do).filter(x => { const ok = ZMIANY.some(Z => Z.adres === x.u) || fs.existsSync('.' + x.u + 'index.html'); if (!ok) console.log('UWAGA: dane/sezon.json (strony) – nie ma strony ' + x.u); return ok; }).slice(0, 2);
      // N339: od czwartku do niedzieli pierwszy przycisk paska = „Na weekend” (nowe propozycje w czwartek; /weekend/ nie ma innego linku na głównej)
      { if (OKOL) { /* N409: „W okolicy” jest w menu */ } else if (weDzien) strS.unshift({ u: '/weekend/', n: weNazwa, ik: OKOL ? 'map-pin' : 'calendar', dz: 'dz-abonamenty' }); else if (wtDzien) strS.unshift({ u: '/w-tygodniu/', n: 'W tygodniu', ik: 'calendar', dz: 'dz-abonamenty' }); strS.splice(2); }
      // N314: kalkulator, który ma już kafelek w „Nowe odcinki” (ten sam adres), nie wchodzi do paska – ten sam link na głównej najwyżej raz (N234)
      const wFilmach = new Set(ostatnie.map(o => o.id));
      const ids = zr.kalkulatory.filter(id => { const ok = KALK.some(k => k.id === id && !k.bezListy); if (!ok) console.log('UWAGA: dane/sezon.json – nieznany kalkulator: ' + id); return ok && !wFilmach.has(id); }).slice(0, 4 - strS.length);
      if (ids.length < 2) return '';
      const nazwa = c => ((SEZ && SEZ.nazwy) || {})[c.id] || c.krot.split(':')[0].replace(/\s*\b20\d\d\b/, '').trim();
      const tytul = String(zr.tytul_pasek || zr.tytul || 'Teraz').split(':')[0].trim();
      ids.forEach(id => { const n = nazwa(KALK.find(k => k.id === id)); if (n.split(/\s+/).length > 3 || n.length > 18) console.log(`UWAGA: pasek sezonu – za długa nazwa „${n}” (${id}); dopisz krótką w dane/sezon.json → nazwy`); });
      return `<section class="card sezon-pasek" aria-labelledby="hsz" data-poza-szukaniem><h2 id="hsz">${N214.ikona('calendar', 'tik')}${esc(tytul)}</h2><div class="sz-g">${strS.map(x => `<a class="sz-c ${x.dz || 'dz-zakupy'}" href="${BAZA}${x.u}">${N214.ikona(x.ik || 'calendar', 'tik')}<span>${esc(x.n)}</span></a>`).join('')}${ids.map(id => { const c = KALK.find(k => k.id === id); return `<a class="sz-c ${DZ[c.cat]}" href="${BAZA}/kalkulatory/${id}/">${N214.ikona(c.ik, 'tik')}<span>${esc(nazwa(c))}</span></a>`; }).join('')}</div></section>`;
    })();
    // N327 (decyzja Pawła 15.12.2026 – powód, żeby wracać): pod wyszukiwarką i paskiem sezonu, przed Kalkulatorami, dwa niskie bloki z danych (bez ręcznego wpisywania):
    //   „Co się zmieniło w tym tygodniu” – 3 największe zmiany cen (to samo zdanie ze skutkiem w zł co na /ceny/, N286; tylko ceny świeże – SC.swieza),
    //   „Najlepsze okazje” – 3 oferty z „Najlepsze teraz” (/okazje/, N214.wyroznione), zdanie z kwotą jak na karcie; karta = link do okazji /okazje/#o-<id>.
    //   Linki „Wszystkie …” prowadzą do sekcji (/ceny/#htg, /okazje/#ok-naj) – adresy /ceny/ i /okazje/ są już w menu (na głównej ten sam link najwyżej raz).
    const zmianyHtml = SC.glownaZmiany(CENY.P, DZIS_C, BAZA);
    const okazjeHtml = (() => {
      const I = window.ILE, W = N214.wyroznione(N214.naOkazjach(N214.okazje(I, dataPL(Date.now())))).wyr;
      if (!W.length) return '';
      const nazwa = t => { const i = t.indexOf(': '); return i > 2 ? t.slice(0, i) : t; };
      const li = o => { const z = I.okazjaZdanie(o, N214.kwota), tk = o.do ? 'do ' + o.do.slice(8, 10) + '.' + o.do.slice(5, 7) : '';
        const dol = [z.start && z.b ? z.b : '', z.op ? '+ ' + z.op : ''].filter(Boolean).join(' · ');
        return `<li><a class="gl-ok-a" href="${BAZA}/okazje/#o-${o.id}"${o.do ? ` data-do="${o.do}"` : ''}><span class="gl-ok-n"><b>${esc(nazwa(o.t))}</b>${tk ? `<small>${tk}</small>` : ''}</span><span class="gl-ok-z">${z.a ? esc(z.a) + ' ' : ''}<b>${z.k}</b>${z.start ? '' : z.b ? ' ' + esc(z.b) : '.'}</span>${dol ? `<small class="gl-ok-d">${esc(dol)}</small>` : ''}</a></li>`; };
      return `<section class="card gl-ok" aria-labelledby="hgo" data-poza-szukaniem><h2 id="hgo">${N214.ikona('sparkles', 'tik')}Najlepsze okazje</h2>
<ol class="gl-ok-l" id="gl-ok-l">${W.map(li).join('')}</ol><a class="wszystkie" href="${BAZA}/okazje/#ok-naj">Wszystkie okazje →</a></section>
<script>(function(){var d=new Date(),t=d.getFullYear()+'-'+('0'+(d.getMonth()+1)).slice(-2)+'-'+('0'+d.getDate()).slice(-2);[].forEach.call(document.querySelectorAll('#gl-ok-l a[data-do]'),function(a){if(a.dataset.do<t)a.parentNode.hidden=true})})()</script>`;   // oferta po terminie znika też między budowami (jak na /okazje/)
    })();
    zapisz(cel('index.html'), glowa(stary) + `
<body data-strona="home2" data-baza="${BAZA}">
${INTRO}
${banerPremium({ baza: BAZA })}
<main class="col nad szeroka">
${SZ_HTML}
${sezonHtml}
${ulPasek(false)}
${zmianyHtml}
${okazjeHtml}
<section class="card kat-sek" aria-labelledby="hk" data-poza-szukaniem><h2 id="hk">${N214.ikona('calculator', 'tik')}Kalkulatory</h2>${listaKatGlowna()}</section>
<section class="card" id="nowe" aria-labelledby="hn" data-poza-szukaniem><h2 id="hn">${N214.ikona('play', 'tik')}Nowe odcinki</h2><div class="filmy3" id="wall">${kafelkiFilmow}</div><a class="wszystkie" href="${BAZA}/odcinki/">Wszystkie odcinki →</a></section>
${stopkaN}
</main>
<script>(function(){var K=${JSON.stringify(kandydaci).replace(/</g, '\\u003c')},w=document.getElementById('wall');if(!w)return;
var t=Date.now(),top=K.filter(function(o){return Date.parse(o.pa)<=t}).sort(function(a,b){return b.nr-a.nr}).slice(0,3);
if(!top.length||w.querySelector('a[data-nr="'+top[0].nr+'"]'))return;w.innerHTML=top.map(function(o){return o.h}).join('')})()</script>
${SZ_SKRYPTY}
${UL_SKRYPT}
${analityka}
</body>
</html>
`);
  }

  // ---- N219: /kalkulatory/ – wszystkie kalkulatory pogrupowane kategoriami (dawna długa lista ze strony głównej) + wyszukiwarka ----
  {
    const n = KALK.filter(c => !c.bezListy).length;
    // N251: własna krótka treść i inny tytuł/opis niż kategorie; po 3 kafelki na kategorię (pełne listy są na /kategoria/<id>/)
    const tytul = 'Wszystkie kalkulatory kosztów | Ile Naprawdę';
    const opis = `${ileKalk(n)} w ${KATEGORIE.length} kategoriach: wpisz, czego szukasz, albo wybierz kategorię. Po 3 z każdej kategorii, pełna lista jednym kliknięciem.`;
    const ld = { '@context': 'https://schema.org', '@graph': [{ '@type': 'BreadcrumbList', itemListElement: [
      { '@type': 'ListItem', position: 1, name: 'Ile Naprawdę', item: ORIGIN + '/' }, { '@type': 'ListItem', position: 2, name: 'Kalkulatory', item: ORIGIN + '/kalkulatory/' }] }] };
    zapisz(cel('kalkulatory/index.html'), glowa(head({ title: tytul, desc: opis, canonical: ORIGIN + '/kalkulatory/', ld })) + `
<body class="dz-zakupy kpage" data-baza="${BAZA}">
${banerPremium({ staly: ['Wszystkie', 'kalkulatory'], baza: BAZA, menu: 'kalk' })}
<main class="col nad szeroka">
${SZ_HTML}
<section class="card rk-glowa" aria-labelledby="h1" data-poza-szukaniem>${okruszki([['Kalkulatory']], BAZA)}<h1 id="h1">Co chcesz <mark>sprawdzić</mark>?</h1><p class="pyt">${ileKalk(n)} w ${KATEGORIE.length} kategoriach. Wpisz, czego szukasz, albo wybierz kategorię.</p></section>
${ulPasek(true)}
<div class="dzialy" data-poza-szukaniem>
${listaKategorii()}
</div>
${FORMULARZ}
${stopkaN}
</main>
${SZ_SKRYPTY}
${UL_SKRYPT}
${analityka}
</body>
</html>
`);
    // /kategoria/ bez nazwy → /kalkulatory/
    zapisz(cel('kategoria/index.html'), `<!doctype html><html lang="pl"><head><meta charset="utf-8"><meta name="robots" content="noindex"><meta http-equiv="refresh" content="0;url=/kalkulatory/"><link rel="canonical" href="${ORIGIN}/kalkulatory/"><title>Kategorie – Ile Naprawdę</title><script>location.replace('/kalkulatory/'+location.search)</script></head><body><a href="/kalkulatory/">Wszystkie kalkulatory</a></body></html>\n`);
  }

  // ---- N219: /kategoria/<id>/ – nagłówek z ikoną, 1 zdanie, najlepsza porada, zmiana ceny, kafelki, „Jak liczymy”, pytania (FAQPage), okruszki ----
  KATEGORIE.forEach((k, i) => {
    const kk = naListe(i), s = strDla(i), url = ORIGIN + katUrl(k);
    // najlepsza porada z rankingu (RANK posortowany od najwyższej kwoty)
    const rada = RANK.pozycje.find(p => { const c = KALK.find(x => x.id === p.k); return c && c.cat === i; });
    const radaHtml = rada ? `<section class="card kat-rada" aria-labelledby="hr"><h2 id="hr">${N214.ikona('pig-money', 'tik')}Najlepsza porada</h2>
 <div class="rk-g">${N214.ikona(rada.ik, 'tik rk-i')}<div class="rk-tt"><p class="rk-t">${esc(rada.t)}</p><p class="rk-kw"><b>${N214.kwota(rada.kw)}</b> <small>na rok${k.id === 'apteka' ? `<br>${esc(rada.krotko)}` : ''}</small></p></div></div>
 <p class="rk-l"><a href="${BAZA}${rada.url}">${N214.ikona('calculator', 'tik m')}Sprawdź na swoich liczbach</a><a href="${BAZA}/oszczednosci/?dodaj=${rada.id}#r-${rada.id}">☆ Dodaj do mojej listy</a></p></section>` : '';
    // aktualna zmiana ceny (ostatnie 30 dni) z /ceny/ – pozycja, która dotyczy kalkulatora z tej kategorii; największy skutek w zł
    const zm = CENY.P.filter(p => p.zmiana && Object.entries(KALK_ZM).some(([id, pid]) => pid === p.id && (KALK.find(x => x.id === id) || {}).cat === i))
      .sort((a, b) => Math.abs(b.zmiana.zl || 0) - Math.abs(a.zmiana.zl || 0) || Math.abs(b.zmiana.pr) - Math.abs(a.zmiana.pr))[0];
    const cenaHtml = zm ? `<p class="card kat-cena ${zm.zmiana.d > 0 ? 'up' : 'dn'}">${N214.ikona(zm.zmiana.d > 0 ? 'trending-up' : 'trending-down', 'tik')}<span>${esc(SC.zdanie(zm, zm.zmiana))} ${SC.malyHistorii(zm, BAZA, 'Historia ceny →') || `<a href="${SC.urlPoz(zm, BAZA)}">Ceny dziś →</a>`}</span></p>` : '';
    // pytania – tylko z naszych danych (ranking, filmy, źródła kalkulatorów)
    const faq = [], KZ = KALK.find(x => x.id === 'zamiennik'), KZl = window.ILE.licz(KZ);
    if (rada && k.id === 'apteka') faq.push(['Jaka jest różnica w cenie przy tej samej substancji?', `Ibuprofen 200 mg, 50 tabletek: ${window.ILE.zdanie(KZ, KZl.r, KZl.v).k} na opakowaniu. ${N214.kwota(rada.kw)} przy 2 opakowaniach w roku. ${rada.zal}`]);   // N394: leki – neutralnie, bez „zaoszczędzisz”
    else if (rada) faq.push([`Na czym najwięcej zaoszczędzisz w kategorii „${k.nazwa}”?`, `${rada.t}: ok. ${N214.kwota(rada.kw)} na rok. Przykład: ${rada.prz} ${rada.zal} Sprawdź w kalkulatorze na swoich liczbach.`]);
    const filmy = ODCINKI.filter(o => !o.plan && opubB(o) && kk.some(c => c.id === o.id) && (typeof o.kwota === 'number' || o.procent != null || o.razy != null)).sort((a, b) => b.nr - a.nr).slice(0, 3);
    if (filmy.length) faq.push([filmy.length > 1 ? 'Ile wyszło w filmach?' : 'Ile wyszło w filmie?', filmy.map(o => `Odc. #${o.nr} (${o.nazwa || o.tytul}): ${wynikSlowami(o)}`).join('. ') + '. To wyniki dla przykładów z filmów – w kalkulatorze wpiszesz swoje liczby.']);
    const dom = [...new Set(kk.flatMap(c => (String(c.s || '').match(/\b(?:[a-z0-9-]+\.)+(?:com\.pl|pl|com|eu|org)\b/gi) || []).map(d => d.toLowerCase())))].filter(d => !/ilenaprawde/.test(d)).slice(0, 5);
    faq.push(['Skąd są liczby?', `${dom.length ? `Z publicznych źródeł, m.in. ${dom.join(', ')}. ` : 'Z publicznych źródeł podanych przy każdym kalkulatorze. '}Przy każdym kalkulatorze podajemy źródło, wzór i datę cen. To przykłady – wpisz swoje liczby.`]);
    const ld = { '@context': 'https://schema.org', '@graph': [
      { '@type': 'BreadcrumbList', itemListElement: [{ '@type': 'ListItem', position: 1, name: 'Ile Naprawdę', item: ORIGIN + '/' }, { '@type': 'ListItem', position: 2, name: 'Kalkulatory', item: ORIGIN + '/kalkulatory/' }, { '@type': 'ListItem', position: 3, name: k.nazwa, item: url }] },
      { '@type': 'FAQPage', mainEntity: faq.map(([q, a]) => ({ '@type': 'Question', name: q, acceptedAnswer: { '@type': 'Answer', text: a } })) }] };
    const tytul = k.st + ' | Ile Naprawdę';
    if (tytul.replace(/ \| Ile Naprawdę$/, '').length > 60) throw new Error('title kategorii > 60 znaków (bez „| Ile Naprawdę”, N333): ' + tytul);
    if (k.sd.length > 155) throw new Error('opis kategorii > 155 znaków: ' + k.id);
    zapisz(cel(`kategoria/${k.id}/index.html`), glowa(head({ title: tytul, desc: k.sd, canonical: url, ld })) + `
<body class="${k.dz} kpage" data-baza="${BAZA}">
${banerPremium({ staly: ['Kategoria', k.nazwa], baza: BAZA, menu: 'kalk' })}
<main class="col nad">
<section class="card hero kat-glowa" aria-labelledby="h1">
 <div class="dzial">${N214.ikona(k.ik, 'ico')}${okruszki([['Kalkulatory', '/kalkulatory/'], [k.nazwa]], BAZA)}</div>
 <h1 id="h1">${esc(k.h1)}</h1>
 <p class="pyt">${esc(k.zd)}</p>
</section>
${okresTeraz.filter(o => o.kategoria === k.id).map((o, j) => okresHtml(o, 'hsw' + j)).join('')}
${cenaHtml}
${radaHtml}
<section class="card" aria-labelledby="hkk"><h2 id="hkk">${N214.ikona('calculator', 'tik')}Kalkulatory</h2><div class="kt-grid">${kk.map(kafelek).join('')}</div>${k.id === 'apteka' ? SI.notaLeki(N214.ikona) : ''}</section>${s.length ? `\n<section class="card" aria-labelledby="hks"><h2 id="hks">${N214.ikona('info-circle', 'tik')}Przydatne też</h2><div class="kt-grid">${s.map(kafelekStrony).join('')}</div></section>` : ''}
<section class="card" aria-labelledby="hj"><h2 id="hj">Jak liczymy</h2><p class="pyt">Każdy kalkulator liczy prostym wzorem, który pokazujemy pod wynikiem. W polach jest prawdziwy przykład z filmu albo z cennika – wpisz swoje liczby, a wynik zmieni się od razu. Liczymy w Twojej przeglądarce, nic nie wysyłamy.</p></section>
<section class="card faq" aria-labelledby="hf"><h2 id="hf">Pytania</h2>
${faq.map(([q, a]) => ` <details><summary>${esc(q)}</summary><p>${esc(a)}</p></details>`).join('\n')}
</section>
<section class="card kat-sek" aria-labelledby="hi"><h2 id="hi">${N214.ikona('category', 'tik')}Inne kategorie</h2>${listaKatGlowna(i)}</section>
${stopkaN}
</main>
${analityka}
</body>
</html>
`);
  });

  // ---- C. pozostałe strony: ta sama treść w nowym wyglądzie ----
  // N234: okr = okruszki strony (Start › Dział › Strona), menu = aktywna pozycja menu
  const owin = (plik, wnetrze, stop, klasa = '', zrodloGlowy = plik, skrypty = '', okr = null, menu = '', { proba = false, css = '' } = {}) => (proba ? (p, h) => PROBY.push(['proba/' + p, h]) : (p, h) => zapisz(cel(p), h))(plik, (proba ? glowaProby : glowa)(fs.readFileSync(zrodloGlowy, 'utf8')).replace(proba ? UKLAD_CSS + '\n' : '', '').replace('</head>', css + '</head>') + `
<body class="${/dz-/.test(klasa) ? '' : 'dz-zakupy '}${klasa}" data-baza="${BAZA}">
${banerPremium({ k: true, stop, baza: BAZA, menu })}
<main class="col nad">
<section class="card tresc">
${okr ? okruszki(okr, BAZA) + '\n' : ''}${doBazy(wnetrze.indexOf('<h1') >= 0 ? wnetrze.slice(wnetrze.indexOf('<h1')) : wnetrze)}
</section>
${proba ? STOPKA_BEZ_L : stopkaN}
</main>
${skrypty}
${proba ? '' : analityka}
</body>
</html>
`);
  const srodek = (html, re) => { const m = re.exec(html); return m ? m[1] : ''; };
  const czysc = t => t.replace(/<div class="brandbar">[\s\S]*?<\/div>/, '').replace(/<a class="back"[^>]*>[^<]*<\/a>/, '').replace(/<p class="small">\s*<\/p>/, '')
    .replace(/<div class="cta">[\s\S]*?<\/nav>/, '').replace(/<p class="fine">Kontakt:[\s\S]*?<\/p>\s*<p class="fine">[\s\S]*?<\/p>/, '');
  {
    const p = fs.readFileSync('promocje-pizza/index.html', 'utf8');
    const skr = (/<\/main>\s*(<script>\(function\(\)\{var t=new Intl[\s\S]*?<\/script>)/.exec(p) || [, ''])[1];
    // N413: nowy układ (kafelek na sieć, 3 najlepsze, „Pokaż wszystkie”) – strony_zwarte.js; przełącznik dane/uklad_pizza.json
    const nowa = proba => owin('promocje-pizza/index.html', SZW.pizza(Object.assign({ ikona: n => N214.ikona(n, 'tik'), baza: BAZA }, PZ_N)), 'pizza?', 'pzpage zwn', 'promocje-pizza/index.html', '', [['Okazje', '/okazje/'], ['Promocje na pizzę dziś']], 'oka', { proba, css: CSS_KAF + CSS_ZW });
    nowa(!SZW.WL.pizza()); if (!SZW.WL.pizza()) owin('promocje-pizza/index.html', czysc(srodek(p, /<main class="wrap">([\s\S]*?)<\/main>/)) + '\n' + skr, 'pizza?', 'pzpage', 'promocje-pizza/index.html', '', [['Okazje', '/okazje/'], ['Promocje na pizzę dziś']], 'oka');
  }
  [['prywatnosc/index.html', 'strony_zrodlo/prywatnosc.html'], ['regulamin/index.html', 'strony_zrodlo/regulamin.html']].forEach(([f, zr]) => owin(f, czysc(srodek(/^prywat/.test(f) ? SPW.wstawPrywatnosc(fs.readFileSync(zr, 'utf8'), SPW.ustawienia()) : fs.readFileSync(zr, 'utf8'), /<main class="paper doc">([\s\S]*?)<\/main>/)), 'codzienne życie?', 'doc', zr, '', [[/^prywat/.test(f) ? 'Prywatność' : 'Regulamin']]));
  {   // N165: porównywarka abonamentów – dane i działanie bez zmian (abonamenty.js), nowy wygląd
    const a = fs.readFileSync('abonamenty/index.html', 'utf8');
    // N413: nowy układ („Najtaniej dziś”, wybór sieci, lista zwinięta) – strony_zwarte.js; przełącznik dane/uklad_abonamenty.json
    const zdania = [/<p class="lead">([^]*?)<\/p>/, ...[0, 1, 2].map(i => ({ exec: t => [...t.matchAll(/<p class="fine2">([^]*?)<\/p>/g)][i] }))].map(re => re.exec(a)[1]);
    const nowa = proba => owin('abonamenty/index.html', SZW.abonamenty({ D: JSON.parse(fs.readFileSync('dane/abonamenty.json', 'utf8')), teraz: Date.now(), fine: zdania, baza: BAZA }), 'abonament?', 'cmp dz-abonamenty zwn', 'abonamenty/index.html', '', [['Kalkulatory', '/kalkulatory/'], ['Abonamenty i serwisy', '/kategoria/abonamenty-i-serwisy/'], ['Porównywarka abonamentów']], 'kalk', { proba, css: CSS_KAF + CSS_ZW });
    nowa(!SZW.WL.abonamenty()); if (!SZW.WL.abonamenty()) owin('abonamenty/index.html', czysc(srodek(a, /<main class="wrap">([\s\S]*?)<\/main>/)), 'abonament?', 'cmp dz-abonamenty', 'abonamenty/index.html', `<script src="/abonamenty.js?v=${VER.ab}"></script>`, [['Kalkulatory', '/kalkulatory/'], ['Abonamenty i serwisy', '/kategoria/abonamenty-i-serwisy/'], ['Porównywarka abonamentów']], 'kalk');
  }
  owin('404.html', czysc(srodek(fs.readFileSync('404.html', 'utf8'), /<main class="wrap">([\s\S]*?)<\/main>/)).replace(/<mark>|<\/mark>/g, ''), 'codzienne życie?', '', '404.html', '', [['Nie ma takiej strony']]);
  // ---- N181: /odcinki/ – wszystkie OPUBLIKOWANE odcinki (rosnąco). Statyczna lista budowana przy każdym buildzie (codziennie ok. 6:00):
  //      pozycja trafia do HTML dopiero, gdy minęła data i godzina publikacji (pa) i jest film (yt). Zaplanowane odcinki nie występują
  //      ani na liście, ani w kodzie tej strony (strona nie ładuje dane.js ani app.js).
  {
    const MIES = ['stycznia', 'lutego', 'marca', 'kwietnia', 'maja', 'czerwca', 'lipca', 'sierpnia', 'września', 'października', 'listopada', 'grudnia'];
    const dlugaData = iso => { const [y, m, d] = dataPL(Date.parse(iso)).split('-'); return `${+d} ${MIES[+m - 1]} ${y}`; };
    const teraz = Date.now();
    const lista = ODCINKI.filter(o => !o.plan && o.yt && o.pa && Date.parse(o.pa) <= teraz).sort((a, b) => Date.parse(b.pa) - Date.parse(a.pa) || b.nr - a.nr);   // N409 (decyzja Pawła): od najnowszego
    OD_LASTMOD = lista.length ? dataPL(Math.max(...lista.map(o => Date.parse(o.pa)))) : null;
    const wersja = 'n181';
    const karta = o => {
      const c = KALK.find(k => k.id === o.id);
      const yt = 'https://youtube.com/shorts/' + o.yt;
      const tt = o.tt ? `https://www.tiktok.com/@ilenaprawde/video/${o.tt}` : 'https://www.tiktok.com/@ilenaprawde';
      const glowny = c ? `${BAZA}${window.ILE.FILM_WIDOK[o.nr] ? window.ILE.adresFilmu(o) : `/kalkulatory/${c.id}/`}` : yt;
      const tyt = esc(N214.tytulKafelka(o, OKLADKI[o.nr], (c && c.krot) || ''));
      const kw = N214.kafelFilmu(c ? wynikFilmu(o, c) : null, OKLADKI[o.nr]);   // N332: jedna kwota zgodna z okładką, dużym tekstem
      const mini = fs.existsSync(`img/filmy/mini/${o.nr}.webp`) ? `<picture><source type="image/webp" srcset="/img/filmy/mini/${o.nr}.webp?v=${wersja}"><img src="/img/filmy/mini/${o.nr}.png?v=${wersja}" alt="" width="112" height="112" loading="lazy"></picture>` : '';
      return `<article class="oc" id="odc-${o.nr}">
<div class="oc-th" aria-hidden="true">${mini}</div>
<div class="oc-tx"><span class="oc-nr">Odc. #${o.nr}</span><h2><a class="oc-main" href="${glowny}"${c ? '' : ' target="_blank" rel="noopener"'}>${tyt}</a></h2>${kw ? `<p class="oc-kw${kw.zielone ? ' osz' : ''}">${esc(kw.tekst)}</p>` : ''}<time datetime="${dataPL(Date.parse(o.pa))}">${dlugaData(o.pa)}</time>${c ? `<span class="oc-kalk">Kalkulator: ${esc(c.krot)}</span>` : ''}</div>
<div class="oc-btn"><a href="${yt}" target="_blank" rel="noopener" aria-label="Obejrzyj odcinek #${o.nr} na YouTube"><img src="/img/youtube.svg?v=${wersja}" alt="" width="26" height="18"><span>YouTube</span></a><a href="${tt}" target="_blank" rel="noopener" aria-label="Obejrzyj odcinek #${o.nr} na TikToku"><img src="/img/tiktok.svg?v=${wersja}" alt="" width="20" height="20"><span>TikTok</span></a></div>
</article>`;
    };
    const tytul = 'Wszystkie odcinki – Ile Naprawdę';
    const opis = `Wszystkie odcinki „Ile naprawdę” od najnowszego: ${lista.length} krótkich filmów z rachunkiem i kalkulator do każdego. Ze wzorem i źródłem.`;
    const strOdc = (srodek, { proba = false, css = '' } = {}) => { const h = (proba ? glowaProby : glowa)(head({ title: tytul, desc: opis, canonical: ORIGIN + '/odcinki/', ld: ldOkr([['Odcinki', '/odcinki/']], ORIGIN + '/odcinki/', bezSuf(tytul), opis) })).replace(proba ? UKLAD_CSS + '\n' : '', '').replace('</head>', css + '</head>') + `
<body class="dz-zakupy odcinki" data-baza="${BAZA}">
${banerPremium({ staly: ['Filmy', 'od najnowszego'], baza: BAZA })}
<main class="col nad szeroka">
${srodek}
${proba ? STOPKA_BEZ_L : stopkaN}
</main>
${proba ? '' : analityka}
</body>
</html>
`; if (proba) PROBY.push(['proba/odcinki/index.html', h]); else zapisz(cel('odcinki/index.html'), h); };
    // N412: nowy układ (6 najnowszych, wybór tematu, numer filmu) – strony_porzadek.js; przełącznik dane/uklad_odcinki.json
    const odcNowe = proba => strOdc(SPO.odcinki({ lista, karta, KATEGORIE, kategoria: o => { const c = KALK.find(k => k.id === o.id); return c ? c.cat : null; }, okr: okruszki([['Odcinki']], BAZA) }), { proba, css: CSS_KAF });
    if (SPO.WL.odcinki()) odcNowe(false); else { strOdc(`<section class="card oc-glowa">${okruszki([['Odcinki']], BAZA)}<h1>Wszystkie odcinki</h1><p class="oc-lead">${lista.length ? `Od najnowszego: #${lista[0].nr}. ` : ''}Kliknij kartę, żeby przeliczyć na swoje liczby, albo obejrzyj film.</p></section>
<section class="oc-lista" aria-label="Lista odcinków">
${lista.map(karta).join('\n')}
</section>`); odcNowe(true); }
  }

  let strInfo;   // N359: używana też po Indeksie (/o-nas/)
  // ---- N259: dział Informacje – /jak-liczymy/ (źródła i częstotliwość z eksportu fabryki, ostatnio sprawdzone ceny, rejestr poprawek) i /dla-mediow/ ----
  {
    strInfo = (plik, S, okr, menu = '', { proba = false, css = '' } = {}) => { const h = (proba ? glowaProby : glowa)(head({ title: S.tytul + ' | Ile Naprawdę', desc: S.opis, canonical: ORIGIN + '/' + plik.replace(/index\.html$/, ''), ld: S.ld })).replace(proba ? UKLAD_CSS + '\n' : '', '').replace('</head>', css + '</head>') + `
<body class="dz-zakupy doc info" data-baza="${BAZA}">
${banerPremium({ k: true, stop: 'codzienne życie?', baza: BAZA, menu })}
<main class="col nad">
<section class="card tresc">
${okruszki(okr, BAZA)}
${S.html}
</section>
${proba ? STOPKA_BEZ_L : stopkaN}
</main>
${SI.KOPIUJ}
${proba ? '' : analityka}
</body>
</html>
`; if (proba) PROBY.push(['proba/' + plik, h]); else zapisz(cel(plik), h); };
    const JL = SI.jakLiczymy({ I: window.ILE, CD: CENY_D, poprawki: SI.wczytaj(fs), baza: BAZA });
    JL_LASTMOD = JL.lastmod;
    // N412: nowy układ (kafelki) – strony_porzadek.js; przełącznik dane/uklad_jak_liczymy.json. Ceny w działach jak na /ceny/
    const jlNowa = proba => { const dz = id => (CENY.P.find(p => p.id === id) || {}).dz || SC.DZIALY.find(d => d.reszta).id;
      strInfo('jak-liczymy/index.html', SPO.jakLiczymy({ JL, ikona: ik => N214.ikona(ik, 'tik m'), baza: BAZA, dzialy: SC.DZIALY.map(d => ({ nazwa: d.nazwa, l: JL.cz.ceny.filter(x => dz(x.p.id) === d.id) })).filter(d => d.l.length) }), [['Jak liczymy']], '', { proba, css: CSS_KAF }); };
    if (SPO.WL.jak()) jlNowa(false); else { strInfo('jak-liczymy/index.html', JL, [['Jak liczymy']]); jlNowa(true); }
    // N364: /dla-mediow/ – Gotowe tematy, Kalendarz zmian cen (60 dni), Wykresy do pobrania (raporty + wykres Indeksu jako SVG z podpisem), Zasady cytowania, Zapytaj o wyliczenie
    // N411: nowy układ (kafelki) – strony_media.js; przełącznik dane/dla_mediow.json: wyłączony = dotychczasowa strona + próba /proba/dla-mediow/, włączony = nowy układ na żywo
    const DM_MEDIA = (() => {
      const dzisM = dataPL(Date.now()), IXp = SIX.wydania().find(W => !W.probny && !SIX.niepelne(W)) || null;
      let ixSvg = null;
      if (IXp) { const plik = `img/wykresy/indeks-${IXp.miesiac}.svg`, t = SRP.indeksSvg(IXp, SIX);
        if (t) { let st = null; try { st = fs.readFileSync(plik, 'utf8'); } catch (e) {} if (st !== t) zapisz(plik, t); ixSvg = '/' + plik; } }
      return { RR: RAPORTY, IX: IXp, SIX, IX_SVG: ixSvg, topZm: SC.top(CENY.P.filter(p => SC.swieza(p, DZIS_C)), 3), ZMIANY, dzis: dzisM, baza: BAZA, zglUrl: ZGL_URL, ikona: ik => N214.ikona(ik, 'tik m') };
    })();
    const DM_O = { I: window.ILE, katUrl, ikona: ik => N214.ikona(ik, 'tik m'), baza: BAZA, CD: CENY_D, sezon: (() => { try { return JSON.parse(fs.readFileSync('dane/sezon.json', 'utf8')); } catch (e) { return null; } })(), dzis: process.env.SEZON_DZIS || dataPL(Date.now()), media: DM_MEDIA };   // N268: przykład z sezonu; N364: dodatki
    const dmNowa = proba => strInfo('dla-mediow/index.html', SMED.strona(DM_O), [['Dla mediów']], '', { proba, css: `<link rel="stylesheet" href="/dla_mediow.css?v=${V('dla_mediow.css')}">\n` });
    if (SMED.WL()) dmNowa(false); else { strInfo('dla-mediow/index.html', SI.dlaMediow(Object.assign({ dodatki: SRP.mediaSekcje(DM_MEDIA) }, DM_O)), [['Dla mediów']]); dmNowa(true); }
  }

  // ---- N214: /oszczednosci/ – ranking oszczędności (prerender: cała lista w HTML; „Moje” = oszczednosci.js) ----
  {
    const R = RANK.pozycje, I = window.ILE, dzisB = dataPL(Date.now());
    const VO = V('oszczednosci.js');
    const grupy = {}; R.forEach(p => { if (p.g) (grupy[p.g] = grupy[p.g] || []).push(p); });
    const filmL = p => { const o = ODCINKI.find(x => x.nr === p.nr); return o && opubB(o) ? `<a class="rk-f" href="https://youtube.com/shorts/${o.yt}" target="_blank" rel="noopener">${N214.ikona('play', 'tik m')}Film #${p.nr}</a>` : ''; };
    let nr = 0;
    // N277: zwarta lista – porada = JEDNA linia (numer, hasło, kwota/rok, ☆ Dodaj); szczegóły (dawna karta) pod linią po dotknięciu.
    // Bez JS szczegóły są widoczne pod linią (pełna treść w HTML – SEO); z JS zwinięte (klasa .js na <html>), otwarta najwyżej jedna (oszczednosci.js).
    const dlaA = p => p.dla && p.dla.length ? ` data-dla="${p.dla.join(' ')}"` : '';   // N328: „Co Cię dotyczy?”
    const poz = (p, wGrupie) => `<li class="rk" id="r-${p.id}" data-id="${p.id}" data-kw="${p.kw}"${p.g ? ` data-g="${p.g}"` : ''}${wGrupie ? '' : dlaA(p)}>
 <div class="rk-r"><h2 class="rk-h"><button type="button" class="rk-x" aria-expanded="false" aria-controls="rd-${p.id}">${wGrupie ? '<span class="rk-n rk-n2"></span>' : `<span class="rk-n">${++nr}.</span>`}<span class="rk-t">${esc(p.t)}</span><span class="rk-kw"><b>${N214.kwota(p.kw)}</b><small>/rok</small></span><span class="rk-sz" aria-hidden="true"></span></button></h2><button type="button" class="dod" aria-pressed="false" aria-label="Dodaj do mojej listy: ${esc(p.t)}"><span class="mo-off">☆<small>Dodaj</small></span><span class="mo-on">★<small>Dodane</small></span></button></div>
 <div class="rk-d" id="rd-${p.id}">
 <p class="rk-p">Przykład: ${esc(p.prz)}</p>
 <p class="rk-z">${esc(p.zal)}</p>
 <p class="rk-l"><a href="${BAZA}${p.url}">${N214.ikona('calculator', 'tik m')}Kalkulator</a>${filmL(p)}${udostepnij('class="rk-obr"', 'class="zap-obr rk-zap"')}</p>
 <p class="msg rk-omsg" role="status"></p>
 </div>
</li>`;
    const byly = new Set();
    const lista = R.map(p => {
      if (!p.g) return poz(p, false);
      if (byly.has(p.g)) return '';
      byly.add(p.g);
      return `<li class="rk-grp"${dlaA(p)}><p class="rk-gh"><span class="rk-n">${++nr}.</span> Dwa sposoby na to samo – wybierz jeden:</p><ol class="rk-l2">${grupy[p.g].map(x => poz(x, true)).join('\n')}</ol></li>`;
    }).join('\n');
    // N233: obrazek porady (obrazek.js → zPorady): pytanie kalkulatora (H1) i krótki adres /N (jak „Udostępnij” w kalkulatorze)
    const scK = id => { const e = ODCINKI.filter(o => o.id === id && !o.plan && !o.href && opubB(o) && !window.ILE.FILM_WIDOK[o.nr]).sort((a, b) => (a.params ? 1 : 0) - (b.params ? 1 : 0) || b.nr - a.nr)[0]; return e ? '/' + e.nr : '/kalkulatory/' + id + '/'; };
    const pytK = id => { const c = I.KALK.find(k => k.id === id); return c ? (c.h1 || c.st || c.t) : ''; };
    const dane = JSON.stringify({ d: dzisB, p: R.map(p => ({ id: p.id, t: p.t, kw: p.kw, kr: p.krotko, g: p.g || null, gs: p.gs || null, k: p.k, nr: p.nr, pyt: pytK(p.k), sc: scK(p.k) })), dt: I.DOTYCZY.map(d => d.id) });
    fs.mkdirSync('dane', { recursive: true });
    const plikR = JSON.stringify({ _info: 'N214: generowane przez zbuduj.js z RANKING w dane.js (nie edytuj ręcznie). kw = zł na rok wg dzisiejszych cen w kalkulatorach.', data: dzisB, pozycje: R.map(p => ({ id: p.id, porada: p.t, zl_rok: p.kw, grupa: p.g || null, kalkulator: p.k, odcinek: p.nr, zalezy: p.zal, przyklad: p.prz, krotko: p.krotko })) }, null, 1) + '\n';
    try { if (fs.readFileSync('dane/oszczednosci.json', 'utf8') !== plikR) zapisz('dane/oszczednosci.json', plikR); } catch (e) { zapisz('dane/oszczednosci.json', plikR); }
    const tytul = 'Ile możesz zaoszczędzić w ciągu roku? | Ile Naprawdę';   // N289 (było „w rok? Ranking porad”)
    const opis = `Ranking ${R.length} porad z filmów „Ile naprawdę”: ile zł na rok daje każda, na prawdziwym przykładzie. Dodaj swoje – pokażemy, ile zaoszczędzisz w ciągu roku.`;
    zapisz(cel('oszczednosci/index.html'), glowa(head({ title: tytul, desc: opis, canonical: ORIGIN + '/oszczednosci/', ld: ldOkr([['Oszczędności', '/oszczednosci/']], ORIGIN + '/oszczednosci/', bezSuf(tytul), opis) })) + `
<body class="dz-zakupy rkpage" data-baza="${BAZA}">
${banerPremium({ staly: ['Ranking', 'oszczędności'], baza: BAZA, menu: 'osz' })}
<main class="col nad">
<section class="card rk-glowa">${okruszki([['Oszczędności']], BAZA)}<h1>Ile możesz <mark>zaoszczędzić</mark> w ciągu roku?</h1>
<p class="pyt">Porady od największej kwoty. Dotknij poradę – zobaczysz przykład i kalkulator.</p>
<div class="moje" id="moje" hidden aria-labelledby="hmo"><h2 id="hmo" class="mo-h">Moja lista</h2>
 <p class="mo-pu" id="mo-pu">Dotknij ☆ przy poradzie – policzymy, ile zaoszczędzisz rocznie.</p>
 <div id="mo-pe" hidden><p class="mo-s">Zaoszczędzisz ok. <b id="mo-d">0&nbsp;zł</b> rocznie</p>
 <ul class="mo-l" id="mo-l"></ul>
 <div class="mo-b"><button type="button" class="cta" id="mo-zap">Zapisz moją listę</button><button type="button" class="rst2" id="mo-ud">Udostępnij</button><button type="button" class="mo-wy" id="mo-wy" aria-label="Wyczyść listę – odznacz wszystkie porady">✕ Wyczyść</button></div>
 <p class="mo-i">Zapis zostaje tylko w tej przeglądarce.</p></div>
 <p class="msg" id="mo-msg" role="status" aria-live="polite"></p>
</div>
<p class="rk-mr"><a href="${BAZA}/moje-rachunki/">Wpisz swoje rachunki – sprawdzimy, gdzie przepłacasz →</a></p></section>
<section class="dt" id="dt" aria-labelledby="hdt" hidden><h2 class="dt-h" id="hdt">Co Cię dotyczy?</h2><div class="dt-r" role="group" aria-labelledby="hdt">${I.DOTYCZY.map(d => `<button type="button" class="dt-k" data-t="${d.id}" aria-pressed="false">${N214.ikona(d.ik, 'tik m')}${esc(d.t)}</button>`).join('')}<button type="button" class="dt-wy" id="dt-wy" hidden>✕ Wyczyść</button></div></section>
<ol class="rk-lista" id="rk-lista">
${lista}
</ol>
<p class="dt-poz" id="dt-poz" hidden><button type="button" class="filtr" id="dt-pok" aria-expanded="false" aria-controls="rk-reszta">Pokaż pozostałe (<span id="dt-n">0</span>)</button></p>
<ol class="rk-lista" id="rk-reszta" hidden></ol>
<div class="rk-bar" id="rk-bar" hidden><span>Twoja lista: <b id="rk-bd">0&nbsp;zł</b> rocznie</span> <a href="#moje">↑ Zobacz</a></div>
<section class="card"><p class="pyt rk-st">Kwoty liczymy wzorami z kalkulatorów, na przykładach z filmów i dzisiejszych cenach (${dataPL(Date.now()).split('-').reverse().join('.')}). Twoja kwota zależy od Twoich liczb – sprawdź w kalkulatorze. W sumie nie liczymy dwa razy tego samego: z dwóch sposobów na to samo liczy się jeden, z Wigilii w domu i całego karpia – jedno. To nie jest porada finansowa.</p></section>
${stopkaN}
</main>
<script type="application/json" id="rk-dane">${dane.replace(/</g, '\\u003c')}</script>
<script src="/obrazek.js?v=${VN.obr}"></script>
<script src="/lista.js?v=${V('lista.js')}"></script>
<script src="/oszczednosci.js?v=${VO}"></script>
${analityka}
</body>
</html>
`);
  }

  // ---- N227: /moje-rachunki/ – człowiek zaznacza, co płaci, wpisuje jedną kwotę na pozycję; porównanie z naszymi danymi liczy rachunki.js w przeglądarce ----
  // Bez JS widać: pytanie, listę „Co porównujemy” z przykładami (liczonymi przy budowie) i pytania. Zapis w przeglądarce tylko po kliknięciu (art. 399 PKE).
  {
    const T = SR.tresc(RACH.poz, BAZA), url = ORIGIN + '/moje-rachunki/';
    const tytul = 'Moje rachunki: ile przepłacasz? | Ile Naprawdę';
    if (T.opis.length > 155 || !/^Ok\. \d/.test(T.opis)) throw new Error('moje-rachunki: zły opis SEO – ' + T.opis);
    const ld = { '@context': 'https://schema.org', '@graph': [
      { '@type': 'BreadcrumbList', itemListElement: [{ '@type': 'ListItem', position: 1, name: 'Ile Naprawdę', item: ORIGIN + '/' }, { '@type': 'ListItem', position: 2, name: 'Moje rachunki', item: url }] },
      { '@type': 'FAQPage', mainEntity: T.faq.map(([q, a]) => ({ '@type': 'Question', name: q, acceptedAnswer: { '@type': 'Answer', text: a } })) }] };
    zapisz(cel('moje-rachunki/index.html'), glowa(head({ title: tytul, desc: T.opis, canonical: url, ld })) + `
<body class="dz-zakupy rkpage mrpage" data-baza="${BAZA}">
${banerPremium({ staly: ['Moje', 'rachunki'], baza: BAZA, menu: 'rach' })}
<main class="col nad">
<section class="card rk-glowa mr-glowa" id="mr-glowa" aria-labelledby="h1">${okruszki([['Moje rachunki']], BAZA)}<h1 id="h1">Ile <mark>przepłacasz</mark> za rachunki?</h1>
<p class="pyt">Zaznacz, co płacisz, i wpisz jedną kwotę. Pokażemy, gdzie możesz płacić mniej.</p>
<div class="mr-wynik" id="mr-wynik" aria-live="polite" hidden><p class="mr-zd" id="mr-zd"></p><p class="mr-zp" id="mr-zp"></p>
<div class="akcje mr-akcje">${udostepnij('class="obr" id="mr-obr"', 'class="zap-obr" id="mr-zap"')}<p class="msg" id="mr-omsg" role="status"></p></div></div>
<div class="mr-powrot" id="mr-powrot" hidden></div></section>
<section class="card mr-wyb" id="mr-wyb" aria-labelledby="hwy" hidden><h2 id="hwy">Co płacisz?</h2>
<div class="mr-kafle">${T.kafle}</div></section>
<ol class="mr-lista" id="mr-lista">
${T.wiersze}
</ol>
<div class="rk-bar" id="mr-bar" hidden><span>Razem ok. <b id="mr-bs">0&nbsp;zł</b> rocznie</span> <a href="#mr-zapis">Zapisz ↓</a></div>
<section class="card moje" id="mr-zapis" aria-labelledby="hmz" hidden><h2 id="hmz">Wróć i sprawdź, co się zmieniło</h2>
 <div class="mo-b"><button type="button" class="cta" id="mr-zapisz">Zapisz moje rachunki</button></div>
 <p class="mo-i">Niczego nie wysyłamy – liczymy w Twojej przeglądarce. Zapis zostaje tylko na tym urządzeniu i nie przenosi się na inne. <button type="button" class="mo-us" id="mr-us" hidden>Usuń zapisane</button></p>
 <p class="msg" id="mr-msg" role="status" aria-live="polite"></p>
</section>
<noscript><p class="card rk-pusto">Żeby wpisać swoje rachunki, włącz JavaScript – liczymy w Twojej przeglądarce i niczego nie wysyłamy. Niżej zobaczysz, co porównujemy.</p></noscript>
<section class="card" aria-labelledby="hco"><h2 id="hco">Co porównujemy</h2>
<ul class="mr-co">
${T.lista}
</ul></section>
<section class="card faq" aria-labelledby="hf"><h2 id="hf">Pytania</h2>
${T.faq.map(([q, a]) => ` <details><summary>${esc(q)}</summary><p>${esc(a)}</p></details>`).join('\n')}
</section>
<section class="card"><p class="pyt rk-st">Kwoty liczymy wzorami z naszych kalkulatorów i dzisiejszymi cenami (<a href="${BAZA}/ceny/">ceny dziś</a>). To szacunek – Twoja kwota zależy od Twojej umowy i zużycia. Pozycje „Warto sprawdzić” zależą od Twojej sytuacji, więc nie wliczamy ich do sumy. Więcej porad: <a href="${BAZA}/oszczednosci/">ranking oszczędności</a>. Bez linków partnerskich. To nie jest porada finansowa ani prawna.</p></section>
${stopkaN}
</main>
<script type="application/json" id="mr-dane">${T.dane}</script>
<script src="/obrazek.js?v=${VN.obr}"></script>
<script src="/rachunki.js?v=${V('rachunki.js')}"></script>
${analityka}
</body>
</html>
`);
  }

  // ---- N214: /okazje/ – dobre okazje teraz (oferta po terminie znika: przy budowie i w przeglądarce); „Ustaw przypomnienie” (N252) = plik .ics ----
  // N252b: zasada działu – pokazujemy, jak taniej mieć to, czego ludzie potrzebują albo chcą na co dzień – i uczciwie mówimy, ile to będzie kosztować potem.
  //   Karta: zdanie z kwotą wg rodzaju (ILE.okazjaZdanie: „W promocji: 0 zł” + „Normalna cena: 81 zł za 3 miesiące” / „41 zł mniej na rachunku.”), linijka „Później …, odnawia się samo.” (ILE.okazjaPotem), na górze „Najlepsze teraz” (3 – N214.wyroznione).
  // N400 (decyzja Pawła 23.12.2026): przy włączonym „W okolicy” atrakcje (kat:'atrakcje') są tylko tam – /okazje/ = oferty ogólnopolskie, bez mapy i listy województw, z linijką do „W okolicy”;
  //   stare linki do atrakcji (#o-<id>, #woj=…) przenoszą do jej karty, dawny zapis województwa znika. Wyłączone: /okazje/ jak dotąd + próba nowej wersji /proba/okazje/ (noindex, bez licznika).
  for (const bezAtr of OKOL ? [true] : [false, true]) {
    const I = window.ILE, dzisB = dataPL(Date.now()), prOk = bezAtr && !OKOL, OKW = N214.okazje(I, dzisB), OK = N214.naOkazjach(OKW, bezAtr);
    OKW.forEach(o => { if (!I.OK_RODZAJE[o.rodzaj]) throw new Error(`okazje: ${o.id} – brak pola rodzaj (${Object.keys(I.OK_RODZAJE).join(' | ')}) w OKAZJE (dane.js)`);
      const z = I.okazjaZdanie(o, N214.kwota); if (!z || !(z.start ? z.zw > 0 && z.v >= 0 : z.v > 0) || /\bNaN\b|undefined/.test(z.tekst)) throw new Error(`okazje: ${o.id} – nie da się ułożyć zdania z kwotą („${z && z.tekst}”) – sprawdź okres, cenę i zysk w OKAZJE / OFERTY_START${z && z.start && !z.zw ? '; oferta na start wymaga okres_normalny (najkrótszy okres do kupienia w normalnej cenie: miesiąc / 30 dni / rok – N278b), a przy promocji krótszej niż ten okres bez OFERTY_START także cena_normalna' : ''}`); });
    // N282b (decyzja Pawła 3.12.2026): bez limitu aktywnych okazji – bezpiecznik (> 30 nowych naraz) pilnuje automat w fabryce (okazje.py)
    OKW.filter(N214.jestAtrakcja).forEach(o => { if (!o.woj) throw new Error(`okazje: ${o.id} – atrakcja bez województwa (pole woj w OKAZJE, dane.js; automat bierze je z fabryka/silnik/atrakcje.json) – N282`); });
    const icsO = o => Object.assign({}, o, { po: I.okazjaPotem(o, true), odn: o.odnawia, rez: o.rez || '', kon: N214.przypTryb(o, I) === 'koniec' ? 1 : 0 });   // N324: kon = przypomnienie przed końcem promocji (data z „do”)   // N252: opis wydarzenia – cena po promocji, rezygnacja
    if (!prOk) fs.mkdirSync('okazje/przypomnij', { recursive: true });
    const icsTeraz = new Date(Date.parse(dzisB + 'T05:00:00Z'));   // DTSTAMP stały w ciągu dnia (bez zmian pliku przy kolejnej budowie tego samego dnia)
    const zostaw = new Set();
    if (!prOk) OK.filter(o => N214.przypTryb(o, I)).forEach(o => { const f = `okazje/przypomnij/${o.id}.ics`, t = N214.ICS.icsTekst(icsO(o), dzisB, icsTeraz); zostaw.add(f); let st = null; try { st = fs.readFileSync(f, 'utf8'); } catch (e) {} if (st !== t) zapisz(f, t); });
    if (!prOk) fs.readdirSync('okazje/przypomnij').forEach(n => { const f = 'okazje/przypomnij/' + n; if (!zostaw.has(f)) fs.rmSync(f); });   // oferty po terminie i oferty stałe bez terminu (N324) – bez przypomnienia
    const zrodlo = o => { const u = /^https?:/.test(o.zr) ? o.zr : 'https://' + o.zr; const t = o.zr.replace(/^https?:\/\/(www\.)?/, '').replace(/\/$/, ''); return `<a href="${esc(u)}" target="_blank" rel="noopener nofollow">${esc(t)}</a>`; };
    const DNI_TYG = ['', 'najbliższy poniedziałek', 'najbliższy wtorek', 'najbliższa środa', 'najbliższy czwartek', 'najbliższy piątek', 'najbliższa sobota', 'najbliższa niedziela'];   // N261: oferta stała w dany dzień (tydz)
    // N278: zwarta lista jak /oszczednosci/ (N277, ten sam mechanizm: lista.js + style .rk-lista) – okazja = JEDNA linia: nazwa (marka, część tytułu
    //   przed „:”), termin „do 15.12”, krótka kwota z karty (okazjaZdanie: „0 zł” w promocji / „41 zł” mniej na rachunku…), strzałka; szczegóły
    //   (dawna karta) pod linią po dotknięciu. Bez JS szczegóły widoczne (SEO). Kotwica #o-<id> (FB piątek, tygodnik, kalendarz) rozwija okazję.
    const nazwaK = t => { const i = t.indexOf(': '); return i > 2 ? t.slice(0, i) : t; };
    const krotkaK = z => z.start ? 'w promocji' : String(z.b || '').replace(/\.$/, '');
    const terminK = o => o.do ? 'do ' + o.do.slice(8, 10) + '.' + o.do.slice(5, 7) : '';
    const rangaK = new Map(OK.map((o, i) => [o.id, i]));   // N282: kolejność kwot (data-r) – filtr województwa układa „Najlepsze teraz” w przeglądarce tak samo jak N214.wyroznione
    const karta = (o, wyr) => {
      const op = ODCINKI.find(x => x.nr === o.nr), film = op && opubB(op) ? `<a class="rk-f" href="https://youtube.com/shorts/${op.yt}" target="_blank" rel="noopener">${N214.ikona('play', 'tik m')}Film #${o.nr}</a>` : '';
      const pt = N214.przypTryb(o, I), przyp = pt ? N214.ICS.icsDzien(dzisB, o.dni, o.mm, (pt === 'termin' || pt === 'koniec') && o.do, o.tydz) : '';
      const z = I.okazjaZdanie(o, N214.kwota), po = I.okazjaPotem(o), nm = nazwaK(o.t), tk = terminK(o);
      const atr = N214.jestAtrakcja(o), pod = [atr ? o.woj : '', tk].filter(Boolean).join(' · ');   // N282: województwo atrakcji w linii listy
      return `<li class="rk ok${wyr ? ' ok-wyr' : ''}" id="o-${o.id}" data-do="${o.do || ''}" data-id="${o.id}" data-dni="${o.dni}" data-mm="${o.mm || 0}" data-rodzaj="${o.rodzaj}" data-t="${esc(o.t)}" data-r="${rangaK.get(o.id)}" data-w="${o.wyr ? 1 : 0}"${N214.dataDodania(o) ? ` data-dod="${N214.dataDodania(o)}"` : ''}${atr ? ` data-kat="atrakcje" data-woj="${esc(o.woj)}"` : ''}${pt === 'termin' || pt === 'koniec' ? ` data-termin="${o.do}"` : ''} data-przyp="${pt}"${o.tydz ? ` data-tydz="${o.tydz}"` : ''}>
 <div class="rk-r"><h3 class="rk-h"><button type="button" class="rk-x" aria-expanded="false" aria-controls="od-${o.id}"><span class="ok-nm"><span class="rk-t">${esc(nm)}</span>${pod ? `<small class="ok-do">${esc(pod)}</small>` : ''}</span><span class="rk-kw"><b>${z.k}</b><small>${esc(krotkaK(z))}</small></span><span class="rk-sz" aria-hidden="true"></span></button></h3></div>
 <div class="rk-d" id="od-${o.id}">
 ${nm !== o.t ? `<p class="ok-pe">${esc(o.t)}</p>` : ''}
 <p class="ok-zd" data-zd="${esc(z.tekst)}">${z.a ? esc(z.a) + ' ' : ''}<b>${z.k}</b>${z.start ? '' : z.b ? ' ' + esc(z.b) : '.'}</p>${z.op ? `<p class="ok-op">+ ${esc(z.op)}</p>` : ''}${z.start && z.b ? `<p class="ok-nc">${esc(z.b)}</p>` : ''}${po ? `<p class="rk-p ok-po">${esc(po)}</p>` : ''}
 ${atr ? `<p class="ok-w"><b>Województwo:</b> ${esc(o.woj)}</p>` : ''}
 <p class="ok-w"><b>Dla kogo:</b> ${esc(o.dla)}</p>
 <p class="ok-w"><b>Do kiedy:</b> ${o.do ? N214.dataPL(o.do) : esc(o.kiedy || 'strona nie podaje terminu')}</p>
 ${o.war ? `<p class="ok-w"><b>Warunek:</b> ${esc(o.war)}</p>` : ''}
 <p class="rk-p">Oferta u źródła: ${zrodlo(o)}, sprawdzone ${N214.dataPL(o.zrd)}.</p>
 <div class="ok-b">${pt ? `<a class="cta ok-ics" href="/okazje/przypomnij/${o.id}.ics" download="${o.id}.ics" data-t="${esc(o.t)}" data-g="${esc(PRZYP.icsNaGoogle(N214.ICS.icsTekst(icsO(o), dzisB, icsTeraz)))}">${N214.ikona('bell', 'tik m')}Ustaw przypomnienie</a>` : ''}${udostepnij('class="obr ok-obr"', 'class="zap-obr ok-zap"')}<p class="msg ok-msg" role="status"></p></div>
 ${pt ? `<p class="rk-p ok-pd" data-dzis="${dzisB}">${pt === 'tydz' ? `Kalendarz w telefonie przypomni Ci ${N214.dataPL(przyp)} (${DNI_TYG[o.tydz]}).` : pt === 'termin' ? `Kalendarz w telefonie przypomni Ci ${N214.dataPL(przyp)}, przed terminem wpłaty.` : pt === 'koniec' ? `Kalendarz w telefonie przypomni Ci ${N214.dataPL(przyp)}, przed końcem promocji.` : `Zaczniesz dziś? Kalendarz w telefonie przypomni Ci ${N214.dataPL(przyp)}, 3 dni przed końcem ${o.okr || (o.cena > 0 ? 'okresu promocyjnego' : 'darmowego okresu')}.`}</p>` : ''}
 <p class="rk-l">${o.k ? `<a href="${BAZA}/kalkulatory/${o.k}/">${N214.ikona('calculator', 'tik m')}Kalkulator</a>` : ''}${film}</p>
 </div>
</li>`;
    };
    const tytul = 'Dobre okazje teraz – sprawdzone oferty | Ile Naprawdę';
    const opis = 'Dobre okazje teraz: jak taniej mieć to, z czego korzystasz na co dzień, ile kosztuje potem i do kiedy. Sprawdzone u źródła, bez prowizji.';
    // N233: zysk, dla – obrazek; N252b: za · kk · zb – zdanie z kwotą na obrazku (kk = duża kwota tekstem jak na karcie; przy ofercie na start cena w promocji), po/odn/rez – opis wydarzenia w kalendarzu
    const DANE_ICS = JSON.stringify(OK.map(o => ({ id: o.id, t: o.t, dni: o.dni, mm: o.mm || 0, do: o.do || '', termin: o.termin ? 1 : 0, kon: N214.przypTryb(o, I) === 'koniec' ? 1 : 0, zysk: o.zysk, dla: o.dla || '', kiedy: o.do ? '' : (o.kiedy || ''), tydz: o.tydz || 0, okr: o.okr || '', war: o.war || '', rodzaj: o.rodzaj, za: I.okazjaZdanie(o, N214.kwota).a, kk: I.okazjaZdanie(o, N214.kwota).k, zb: I.okazjaZdanie(o, N214.kwota).b, op: I.okazjaZdanie(o, N214.kwota).op || '', po: I.okazjaPotem(o, true), odn: o.odnawia === false ? false : (o.odnawia === true ? true : null), rez: o.rez || '' })));
    const { wyr: WYR, reszta: RESZTA } = N214.wyroznione(OK);
    // N282 (decyzja Pawła 3.12.2026): „Twoje województwo” – pokazuje się od 1 atrakcji; filtruje TYLKO atrakcje (okazje ogólnopolskie zawsze widać);
    //   lista = województwa z co najmniej 1 aktywną atrakcją; wybór zapamiętany w przeglądarce (localStorage ile_okazje_woj_v1, tylko po wyborze; „Cała Polska” kasuje).
    const WOJ = [...new Set(OK.filter(N214.jestAtrakcja).map(o => o.woj))].sort((a, b) => a.localeCompare(b, 'pl'));
    const ileW = w => OK.filter(o => N214.jestAtrakcja(o) && o.woj === w).length;
    const filtrW = WOJ.length ? `<div class="ok-wf" id="ok-wf"><label for="ok-woj">${N214.ikona('map-pin', 'tik m')}Twoje województwo</label><select id="ok-woj"><option value="">Cała Polska</option>${WOJ.map(w => `<option value="${esc(w)}">${esc(w)} (${ileW(w)})</option>`).join('')}</select></div>
<p class="pyt ok-wf-p">Wybór dotyczy atrakcji dla rodzin – pozostałe okazje widać zawsze.</p>
<p class="pyt ok-wf-0" id="ok-woj-0" hidden>W tym województwie nie mamy jeszcze atrakcji.</p>` : '';
    // N398: mapa Polski nad listą – klik filtruje atrakcje tak samo jak lista; po wyborze mapa zwija się do małej mapki, żeby od razu było widać oferty
    const ileS = s => ileW(SW.wojNazwa(s)), odmA = n => n === 1 ? 'atrakcja' : (n % 10 >= 2 && n % 10 <= 4 && (n % 100 < 12 || n % 100 > 14)) ? 'atrakcje' : 'atrakcji';
    const mapaO = WOJ.length ? `<details class="mp-z ok-mp" id="ok-mp" open><summary>${MP.mini('')}<span>Atrakcje dla rodzin: <b id="ok-mp-n">Cała Polska</b><small>Zmień województwo</small></span></summary>${MP.mapa({ akt: '', esc, href: s => `${BAZA}/okazje/#woj=${s}`, polska: BAZA + '/okazje/#woj=polska', ile: ileS, czyt: s => ileS(s) ? `${ileS(s)} ${odmA(ileS(s))}` : 'atrakcje wkrótce' })}</details>` : '';
    // N282b (decyzja Pawła 3.12.2026): przełącznik kolejności „Najlepsze” (domyślnie – jak „Najlepsze teraz”) / „Najnowsze” (data dodania: dod || auto, bez daty na końcu);
    //   przy „Najnowsze” JEDNA lista „Najnowsze okazje” (blok „Najlepsze teraz” schowany – prościej na telefonie); działa razem z filtrem województwa;
    //   wybór zapamiętany w przeglądarce (localStorage ile_okazje_sort_v1, tylko po kliknięciu; „Najlepsze” kasuje zapis).
    const sortK = OK.length > 1 ? `<div class="ok-sort" id="ok-sort" role="group" aria-label="Kolejność okazji"><span>Pokaż:</span><button type="button" data-s="naj" aria-pressed="true">${N214.ikona('sparkles', 'tik m')}Najlepsze</button><button type="button" data-s="now" aria-pressed="false">${N214.ikona('clock', 'tik m')}Najnowsze</button></div>` : '';
    const wOk = OKOL ? '/weekend/' : SO.PROBA, wOkol = bezAtr ? `<p class="pyt ok-wyj"><a href="${BAZA}${wOk}">${N214.ikona('map-pin', 'tik m')}${OKOL ? 'Szukasz wyjść i atrakcji? Zobacz „W okolicy”' : 'Wyjścia i atrakcje znajdziesz w zakładce W okolicy'}</a></p>\n` : '';
    const wOkolJS = bezAtr ? `<script>(function(){var A=${SW.wSkrypt(Object.fromEntries(OKW.filter(N214.jestAtrakcja).map(o => [o.id, SW.WOJ.find(w => w[0] === o.woj)[1]])))};function f(){var h=location.hash,m=/^#o-([a-z0-9-]+)$/.exec(h),w=/^#woj=([a-z-]+)$/.exec(h),u=m&&A[m[1]]?A[m[1]]+'/'+location.search+'#w-'+m[1]:w?(w[1]==='polska'?'':w[1]+'/')+location.search:null;if(u!==null)location.replace(${JSON.stringify(BAZA + wOk)}+u)}f();addEventListener('hashchange',f)${OKOL ? ";try{localStorage.removeItem('ile_okazje_woj_v1')}catch(e){}" : ''}})()</script>\n` : '';
    const zapO = t => { if (prOk) return PROBY.push(['proba/okazje/index.html', t]);
      const zF = SZK.naOkazjach(t, OK).replace('</head>', CSS_ZK + '</head>');   // próba ze zdjęciami: /proba/zdjecia/okazje/ (noindex, bez licznika); na żywo dopiero przy dane/zdjecia_kart.json → okazje: true
      if (SZK.U.okazje === true) return zapisz(cel('okazje/index.html'), zF);
      PROBY.push(['proba/zdjecia/okazje/index.html', zF.replace(/<script type="application\/ld\+json">[\s\S]*?<\/script>\n?/g, '').replace(/<meta property="og:url"[^>]*>\n?/, '').replace(/<meta name="robots"[^>]*>\n?/, '').replace('<title>', '<meta name="robots" content="noindex, nofollow">\n<title>Próba – ').replace(/\n<script src="\/licznik\.js[^>]*><\/script>/, '').replace(analityka, '')]);
      zapisz(cel('okazje/index.html'), t); }, cssO = g => (bezAtr ? g.replace('</head>', `<link rel="stylesheet" href="/okolica.css?v=${V('okolica.css')}">\n</head>`) : g).replace('</head>', prOk ? '</head>' : `<link rel="stylesheet" href="/czekam.css?v=${V('czekam.css')}">\n</head>`);
    // N435: „Na co czekasz?” – indeks ofert (okazje + „W okolicy”) pobierany dopiero po dotknięciu pola; przyciski „Powiadom mnie” tylko dla włączonych kanałów (dane/powiadom.json)
    const PW_U = SPW.ustawienia(), PW_H = { ikona: (n, k) => N214.ikona(n, k), baza: BAZA };
    let PW_V = '';
    if (!prOk) {
      const ix = JSON.stringify(SPW.indeks(window.ILE, dzisB)); PW_V = crypto.createHash('md5').update(ix).digest('hex').slice(0, 8); zapisz(cel('okazje/szukaj.json'), ix);
      const cssP = `<link rel="stylesheet" href="/czekam.css?v=${V('czekam.css')}">\n`, czysta = stopkaN.replace(/\n<script src="\/licznik\.js[^]*$/, '');
      const strP = (tytulP, opisP, tresc, wst) => glowaProby(head({ title: tytulP, desc: opisP, canonical: ORIGIN + '/okazje/', ld: ldOkr([['Okazje', '/okazje/']], ORIGIN + '/okazje/', tytulP, opisP) })).replace('<title>Próba – ', wst ? '<title>Próba – ' : '<title>').replace(UKLAD_CSS + '\n', '').replace('</head>', `<meta name="referrer" content="no-referrer">\n${cssP}</head>`) + `
<body class="dz-abonamenty rkpage okpage" data-baza="${BAZA}">
${banerPremium({ staly: ['Sprawdzone', 'oferty'], baza: BAZA, menu: 'oka' })}
<main class="col nad">
${tresc}
${czysta}
</main>
${SPW.skrypty(V)}
</body>
</html>
`;
      zapisz(cel('powiadom/index.html'), strP('Powiadomienia o okazjach | Ile Naprawdę', 'Potwierdzenie albo usunięcie powiadomienia o okazji.', SPW.strona(PW_H), false));   // z linku w mailu; noindex, bez licznika i statystyk (w adresie jednorazowy kod)
      PROBY.push(['proba/powiadom/index.html', strP('Powiadom mnie o okazji | Ile Naprawdę', 'Próba: na co czekasz i powiadomienie, gdy pojawi się promocja.', `<section class="card rk-glowa">${okruszki([['Okazje', '/okazje/'], ['Powiadom mnie']], BAZA)}<p class="uk-znak ol-znak">Próba: nic nie wysyła i nic nie zapisuje</p><h1>Dobre okazje <mark>teraz</mark></h1></section>
${SPW.blok({ szukaj: true, email: true, telegram: true, bot: 'przyklad_bot' }, PW_H, PW_V, { proba: true })}
<section class="card" id="ck-podglad" hidden></section>
<section class="card"><details><summary>Tak będzie w polityce prywatności</summary>${SPW.prywatnosc({ email: true, telegram: true })}</details></section>`, true)]);   // N437: ten sam tekst, który wejdzie do /prywatnosc/
    }
    zapO(cssO((prOk ? glowaProby : glowa)(head({ title: tytul, desc: opis, canonical: ORIGIN + '/okazje/', ld: ldOkr([['Okazje', '/okazje/']], ORIGIN + '/okazje/', bezSuf(tytul), opis) }))) + `
<body class="dz-abonamenty rkpage okpage" data-baza="${BAZA}">
${wOkolJS}${banerPremium({ staly: ['Sprawdzone', 'oferty'], baza: BAZA, menu: 'oka' })}
<main class="col nad">
<section class="card rk-glowa">${okruszki([['Okazje']], BAZA)}${OKOL && !prOk ? '' : SW.zakladki('okazje', BAZA, prOk ? SO.PROBA : undefined)}${prOk ? '<p class="uk-znak ol-znak">Próba: „Okazje” bez mapy</p>' : ''}<h1>Dobre okazje <mark>teraz</mark></h1>
${wOkol}<div class="${mapaO ? 'mp-uk' : ''}">${mapaO}<div>${filtrW}<p class="pyt ok-nota">Okazje wybieramy sami. Nie dostajemy prowizji. Każdą ofertę sprawdzamy u źródła.</p>
<p class="pyt ok-dt">Dotknij okazję – zobaczysz warunki, cenę później i przypomnienie.</p>${prOk || !PW_U.szukaj ? sortK : ''}</div></div></section>
${prOk || !PW_U.szukaj ? '' : SPW.blok(PW_U, PW_H, PW_V) + '\n' + sortK}
${WYR.length ? `<h2 class="ok-sek" id="ok-naj">${N214.ikona('sparkles', 'tik')}Najlepsze teraz</h2>\n<ol class="rk-lista ok-lista" id="ok-l-naj" aria-labelledby="ok-naj">\n${WYR.map(o => karta(o, true)).join('\n')}\n</ol>` : ''}
${RESZTA.length || WOJ.length || sortK ? `<h2 class="ok-sek" id="ok-inne"${RESZTA.length ? '' : ' hidden'}>${N214.ikona('discount', 'tik')}Pozostałe okazje</h2>\n<ol class="rk-lista ok-lista" id="ok-l-inne" aria-labelledby="ok-inne"${RESZTA.length ? '' : ' hidden'}>\n${RESZTA.map(o => karta(o, false)).join('\n')}\n</ol>` : ''}
<section class="card" id="ok-0"${OK.length ? ' hidden' : ''}><p class="pyt">Teraz nie mamy sprawdzonej okazji. Nowe dodajemy, gdy tylko je sprawdzimy u źródła.</p></section>
<section class="card" aria-labelledby="hcp"><h2 id="hcp">${N214.ikona('discount', 'tik')}Promocje sprawdzane codziennie</h2><div class="kt-grid">${STR.filter(x => x.dzial === 'okazje').map(kafelekStrony).join('')}</div></section>
<section class="card"><p class="pyt rk-st">Pokazujemy, jak taniej mieć to, czego ludzie potrzebują albo chcą na co dzień – i uczciwie mówimy, ile to będzie kosztować potem. Każdą ofertę codziennie sprawdzamy na stronie firmy: gdy się zmieni – poprawiamy kartę, gdy zniknie albo minie termin – usuwamy ją. Nowe okazje dodajemy po dwóch zgodnych sprawdzeniach u źródła. Przy ofertach na start pokazujemy cenę w promocji i normalną cenę za ten sam okres, a pod nimi – ile zapłacisz później. Bez linków partnerskich. Warunki mogą się zmienić – przed zapisem sprawdź na stronie usługi. To nie jest porada.</p></section>
${prOk ? stopkaN.replace(/\n<script src="\/licznik\.js[^]*$/, '') : stopkaN}
</main>
<script>${bezAtr ? '' : MP.JS}(function(){${N214.ICS_JS}
var D=${DANE_ICS.replace(/</g, '\\u003c')},dz=new Intl.DateTimeFormat('sv-SE',{timeZone:'Europe/Warsaw'}).format(new Date()),n=0;
var pd=function(s){return s.slice(8,10)+'.'+s.slice(5,7)+'.'+s.slice(0,4)};
document.querySelectorAll('.ok').forEach(function(a){var d=a.dataset.do;if(d&&d<dz){a.hidden=true;return}n++;
 var p=a.querySelector('.ok-pd');if(p&&p.dataset.dzis!==dz)p.textContent=p.textContent.replace(/\\d{2}\\.\\d{2}\\.\\d{4}/,pd(icsDzien(dz,+a.dataset.dni,+a.dataset.mm,a.dataset.termin,+a.dataset.tydz||0)));
 var b=a.querySelector('.ok-ics'),o=D.filter(function(x){return x.id===a.dataset.id})[0];if(b&&o)b._ileIcs=function(){return icsTekst(o,dz,new Date())};   // N352: to samo wydarzenie dla „Kalendarz Google” (przypomnij.js)
 if(b)b.addEventListener('click',function(e){if(e.defaultPrevented||(p&&p.dataset.dzis===dz))return;if(!o)return;e.preventDefault();
  var u=URL.createObjectURL(new Blob([icsTekst(o,dz,new Date())],{type:'text/calendar'})),l=document.createElement('a');l.href=u;l.download=o.id+'.ics';document.body.appendChild(l);l.click();l.remove();setTimeout(function(){URL.revokeObjectURL(u)},4000)})});
var z=document.getElementById('ok-0');if(z)z.hidden=n>0;
document.querySelectorAll('.ok-lista').forEach(function(l){if(l.querySelector('.ok:not([hidden])'))return;l.hidden=true;var h=l.previousElementSibling;if(h&&h.classList.contains('ok-sek'))h.hidden=true});   // N278: lista bez aktywnych ofert – bez pustego nagłówka
// N282: „Twoje województwo” – filtruje tylko atrakcje (data-kat="atrakcje"), „Najlepsze teraz” układa się na nowo (3: wyr, potem najwyższa kwota – jak przy budowie)
// N282b: „Najlepsze” / „Najnowsze” – przy „Najnowsze” jedna lista „Najnowsze okazje” (data-dod malejąco, bez daty na końcu, remis = kolejność „Najlepsze”), „Najlepsze teraz” schowane
(function(){var s=document.getElementById('ok-woj'),sb=[].slice.call(document.querySelectorAll('#ok-sort button'));if(!s&&!sb.length)return;
 var KW='ile_okazje_woj_v1',KS='ile_okazje_sort_v1',mp=document.getElementById('ok-mp'),f=document.getElementById('ok-wf'),zero=document.getElementById('ok-woj-0'),L1=document.getElementById('ok-l-naj'),L2=document.getElementById('ok-l-inne'),H2=document.getElementById('ok-inne'),H2T=H2?H2.textContent:'',
 all=[].slice.call(document.querySelectorAll('.ok')).sort(function(a,b){return a.dataset.r-b.dataset.r}),w='',tryb='naj';
 if(s&&!all.some(function(a){return a.dataset.kat==='atrakcje'&&!a.hidden})){f.hidden=true;[].forEach.call(document.querySelectorAll('.ok-wf-p'),function(x){x.hidden=true});if(mp)mp.hidden=true;s=null}
 // N398: mapa i lista zawsze zgodne (w = nazwa województwa jak w liście, '' = Cała Polska)
 function mapa(){if(!mp)return;var A=null;[].forEach.call(mp.querySelectorAll('.mp a'),function(a){var x=a.dataset.w==='polska'?!w:a.dataset.n===w;if(x){a.setAttribute('aria-current','true');if(w)A=a}else a.removeAttribute('aria-current')});
  document.getElementById('ok-mp-n').textContent=w||'Cała Polska';var m=mp.querySelector('.mp-ma');if(A)m.setAttribute('href','#mp-'+A.dataset.w);else m.removeAttribute('href');mp.querySelector('.mp-s').mpOdswiez()}
 function wybierz(n){w=n;if(w&&![].some.call(s.options,function(o){return o.value===w})){var o=document.createElement('option');o.value=w;o.textContent=w+' (0)';s.appendChild(o)}s.value=w;try{if(w)localStorage.setItem(KW,w);else localStorage.removeItem(KW)}catch(e){}mapa();if(mp)mp.open=false;uloz()}
 function lista(l,ma){if(!l)return;l.hidden=!ma;var h=l.previousElementSibling;if(h&&h.classList.contains('ok-sek'))h.hidden=!ma}
 function uloz(){var jest=false;all.forEach(function(a){var poza=!!w&&a.dataset.kat==='atrakcje'&&a.dataset.woj!==w;a.classList.toggle('ok-poza',poza);if(poza&&a.classList.contains('otw')&&window.ILE_LISTA)window.ILE_LISTA.otworz(a,false);if(w&&a.dataset.kat==='atrakcje'&&a.dataset.woj===w&&!a.hidden)jest=true});
  if(zero)zero.hidden=!w||jest;var vis=all.filter(function(a){return!a.hidden&&!a.classList.contains('ok-poza')});
  sb.forEach(function(b){b.setAttribute('aria-pressed',b.dataset.s===tryb?'true':'false')});
  if(tryb==='now'&&L2){var por=all.slice().sort(function(a,b){var x=a.dataset.dod||'0',y=b.dataset.dod||'0';return x<y?1:x>y?-1:a.dataset.r-b.dataset.r});
   por.forEach(function(a){a.classList.remove('ok-wyr');L2.appendChild(a)});if(H2)H2.lastChild.nodeValue='Najnowsze okazje';lista(L1,false);lista(L2,vis.length>0);return}
  if(H2)H2.lastChild.nodeValue=H2T;var wyr=vis.filter(function(a){return a.dataset.w==='1'}).slice(0,3);
  vis.forEach(function(a){if(wyr.length<3&&wyr.indexOf(a)<0)wyr.push(a)});
  if(L1){wyr.forEach(function(a){a.classList.add('ok-wyr');L1.appendChild(a)});all.forEach(function(a){if(wyr.indexOf(a)<0){a.classList.remove('ok-wyr');(L2||L1).appendChild(a)}})}
  lista(L1,wyr.length>0);lista(L2,vis.length>wyr.length)}
 try{w=s&&localStorage.getItem(KW)||'';tryb=sb.length&&localStorage.getItem(KS)==='now'?'now':'naj'}catch(e){}
 if(s){if(w&&![].some.call(s.options,function(o){return o.value===w})&&/^[a-ząćęłńóśźż-]{4,25}$/.test(w)){var o=document.createElement('option');o.value=w;o.textContent=w+' (0)';s.appendChild(o)}
  var hs='';try{hs=decodeURIComponent(location.hash.slice(1))}catch(e){}var cel=hs&&document.getElementById(hs);
  if(w&&cel&&cel.dataset&&cel.dataset.kat==='atrakcje'&&cel.dataset.woj!==w)w='';   // link do atrakcji z innego województwa (FB, tygodnik) – pokazujemy ją, wybór zostaje zapisany
  var hw=/^woj=([a-z-]+)$/.exec(hs),ha=hw&&mp&&mp.querySelector('.mp a[data-w="'+hw[1]+'"]');if(ha){w=ha.dataset.n||'';if(w&&![].some.call(s.options,function(o){return o.value===w})){var oh=document.createElement('option');oh.value=w;oh.textContent=w+' (0)';s.appendChild(oh)}}   // link /okazje/#woj=podlaskie – bez zapisu
  s.value=w;mapa();if(mp&&(w||cel))mp.open=false;s.addEventListener('change',function(){wybierz(s.value)});
  if(mp)[].forEach.call(mp.querySelectorAll('.mp a'),function(a){a.addEventListener('click',function(e){if(e.ctrlKey||e.metaKey||e.shiftKey)return;e.preventDefault();wybierz(a.dataset.n||'');mp.querySelector('summary').focus({preventScroll:true});if(mp.getBoundingClientRect().top<0)mp.scrollIntoView()})})}
 if(w||tryb!=='naj')uloz();
 sb.forEach(function(b){b.addEventListener('click',function(){tryb=b.dataset.s;try{if(tryb==='now')localStorage.setItem(KS,tryb);else localStorage.removeItem(KS)}catch(e){}uloz()})})})();
// N233/N234: „Udostępnij” – obrazek rysuje przeglądarka (obrazek.js), nic nie wysyłamy; w wiadomości tylko adres /okazje/?z=obraz; „Zapisz obrazek w telefonie” = sam PNG
document.querySelectorAll('.ok-obr,.ok-zap').forEach(function(b){b.addEventListener('click',function(){var a=b.closest('.ok'),o=D.filter(function(x){return x.id===a.dataset.id})[0];if(!o||!window.ILE_OBRAZ)return;
 var d=window.ILE_OBRAZ.zOkazji(o),m={msg:a.querySelector('.ok-msg'),tekst:'Dobra okazja:'};if(b.classList.contains('ok-zap'))window.ILE_OBRAZ.zapisz(d,m);else window.ILE_OBRAZ.wyslij(d,m)})})})()</script>
<script src="/lista.js?v=${V('lista.js')}"></script>
<script>window.ILE_LISTA&&window.ILE_LISTA.zKotwicy(false)</script>
<script src="/obrazek.js?v=${VN.obr}"></script>
<script src="/przypomnij.js?v=${V('przypomnij.js')}" defer></script>
${prOk || !PW_U.szukaj ? '' : SPW.skrypty(V) + '\n'}${prOk ? '' : analityka}
</body>
</html>
`);
  }
  let plPlikW = null;
  // ---- N339: „Na weekend w Twoim województwie” – /weekend/ (wybór województwa) i /weekend/<woj>/ (16 stron, zawsze – bez kart: uczciwy komunikat + stałe niedrogie miejsca);
  //   zakładka „Na weekend” obok „Okazje” (bez nowej pozycji w menu – N234/N244); „Ustaw przypomnienie” = .ics na dzień wydarzenia; „Udostępnij” = obrazek (obrazek.js zWeekendu)
  if (!OKOL) {   // N399: przy włączonym „W okolicy” te same adresy buduje blok niżej
    try { fs.readdirSync('weekend').filter(n => /^(karty-[a-z-]+|skrot)\.json$/.test(n)).forEach(n => fs.rmSync('weekend/' + n)); } catch (e) {}   // pliki „W okolicy” po cofnięciu
    const dzisB = dataPL(Date.now());
    const D = SW.wczytaj(fs, dzisB, console.log);
    WEEKEND_D = D;
    const DT = ST.wczytaj(fs, dzisB);   // N391: strona bez ofert linkuje do „W tygodniu” z liczbą ofert
    const h = { tyg: s => SW.ileOfert(DT.karty.filter(k => !s || k.woj === s)), esc, ikona: (n, k) => N214.ikona(n, k), udostepnij, baza: BAZA, zglUrl: ZGL_URL };   // N370: formularz „Znasz miejsce na weekend?” → Worker /zgloszenie
    fs.mkdirSync('weekend/przypomnij', { recursive: true });
    const teraz = dzisB.replace(/-/g, '') + 'T050000Z', zost = new Set();
    SW.wszystkieKarty(D).forEach(k => { const f = `weekend/przypomnij/${k.id}.ics`, t = SW.ics(k, teraz); zost.add(f); let st = null; try { st = fs.readFileSync(f, 'utf8'); } catch (e) {} if (st !== t) zapisz(f, t); });
    fs.readdirSync('weekend/przypomnij').forEach(n => { const f = 'weekend/przypomnij/' + n; if (!zost.has(f)) fs.rmSync(f); });
    // N391: „Cała Polska” – treść kart poza pierwszą dwunastką w osobnym pliku, pobieranym dopiero po „Pokaż więcej” / filtrze (skrót wszystkich kart jest w HTML)
    const plPlik = (P, plik) => { if (!P) { fs.rmSync(plik, { force: true }); return null; } const t = JSON.stringify(P.plik); let st = null; try { st = fs.readFileSync(plik, 'utf8'); } catch (e) {} if (st !== t) zapisz(plik, t); return Object.assign({ u: `${BAZA}/${plik}?v=${crypto.createHash('md5').update(t).digest('hex').slice(0, 8)}` }, P.skrot); };
    plPlikW = plPlik;
    const strona = (plik, tytul, opis, okr, tresc, L, sw, pl) => zapisz(cel(plik), glowa(head({ title: tytul, desc: opis, canonical: ORIGIN + '/' + plik.replace(/index\.html$/, ''), ld: ldOkr(okr, ORIGIN + '/' + plik.replace(/index\.html$/, ''), bezSuf(tytul), opis) })) + `
<body class="dz-abonamenty rkpage okpage wepage" data-baza="${BAZA}">
${banerPremium({ staly: ['Na', 'weekend'], baza: BAZA, menu: 'oka' })}
<main class="col nad">
${tresc}
${stopkaN}
</main>
<script>window.ILE_WEEKEND=${pl ? SW.wSkrypt(Object.fromEntries(L.map(k => [k.id, pl.plik[k.id][1]]))) + ';window.ILE_KARTY=' + SW.wSkrypt(pl.sk) : SW.wSkrypt(SW.daneObrazka(L, !!sw))};${SW.JS}</script>
<script src="/obrazek.js?v=${VN.obr}"></script>
<script src="/przypomnij.js?v=${V('przypomnij.js')}" defer></script>
${analityka}
</body>
</html>
`);
    const opisW = D.karty.length ? `Za darmo albo niedrogo: ${D.karty.length} pomysłów ${D.weekend.swieta ? 'na święta i Nowy Rok (' + SW.zakresWeekendu(D.weekend) + ')' : 'na weekend ' + SW.zakresWeekendu(D.weekend)} w 16 województwach – baseny, muzea, koncerty. Sprawdzone u organizatora.` : 'Za darmo albo do 20 zł na osobę: pomysły na weekend w 16 województwach – baseny, muzea, koncerty. Nowe oferty co tydzień, sprawdzone u organizatora.';
    const PW = SW.polskaDane(D, h); if (PW) PW.sk = plPlik(PW, 'weekend/karty.json'); else plPlik(null, 'weekend/karty.json');
    strona('weekend/index.html', 'Co taniej w ten weekend? Pomysły | Ile Naprawdę', opisW.slice(0, 155), [['Okazje', '/okazje/'], ['Na weekend', '/weekend/']],
      SW.stronaWybor(D, Object.assign({ okruszki: okruszki([['Okazje', '/okazje/'], ['Na weekend']], BAZA), pl: PW }, h)), PW ? PW.pierwsze : [], false, PW);
    SW.WOJ.forEach(([n, s]) => {
      const S = SW.seoWoj(s, D), V = SW.widok(s, D), L = V.karty;   // N382: ferie województwa = wydanie „Na ferie”
      strona(`weekend/${s}/index.html`, S.t, S.d, [['Okazje', '/okazje/'], ['Na weekend', '/weekend/'], [n, `/weekend/${s}/`]],
        SW.stronaWoj(s, D, Object.assign({ okruszki: okruszki([['Okazje', '/okazje/'], ['Na weekend', '/weekend/'], [n]], BAZA) }, h)), L, V.weekend && V.weekend.swieta);
    });
  }
  // ---- N375: „W tygodniu” – /w-tygodniu/ (wybór województwa) i /w-tygodniu/<woj>/ (16 stron); trzecia zakładka obok „Okazje” i „Na weekend”
  //   (bez pozycji w menu); karty jak „Na weekend” (strony_weekend.js), .ics w /w-tygodniu/przypomnij/, obrazek „Udostępnij” z adresem /w-tygodniu/<woj>
  if (!OKOL) {
    const dzisB = dataPL(Date.now());
    const D = ST.wczytaj(fs, dzisB, console.log);
    TYDZIEN_D = D;
    const wK = SW.wszystkieKarty(WEEKEND_D), h = { wk: { D: WEEKEND_D, ile: s => SW.ileOfert(wK.filter(k => !s || k.woj === s)) }, esc, ikona: (n, k) => N214.ikona(n, k), udostepnij, baza: BAZA, zglUrl: ZGL_URL };
    fs.mkdirSync('w-tygodniu/przypomnij', { recursive: true });
    const teraz = dzisB.replace(/-/g, '') + 'T050000Z', zost = new Set();
    D.karty.forEach(k => { const f = `w-tygodniu/przypomnij/${k.id}.ics`, t = SW.ics(k, teraz); zost.add(f); let st = null; try { st = fs.readFileSync(f, 'utf8'); } catch (e) {} if (st !== t) zapisz(f, t); });
    fs.readdirSync('w-tygodniu/przypomnij').forEach(n => { const f = 'w-tygodniu/przypomnij/' + n; if (!zost.has(f)) fs.rmSync(f); });
    const strona = (plik, tytul, opis, okr, tresc, L, pl) => zapisz(cel(plik), glowa(head({ title: tytul, desc: opis, canonical: ORIGIN + '/' + plik.replace(/index\.html$/, ''), ld: ldOkr(okr, ORIGIN + '/' + plik.replace(/index\.html$/, ''), bezSuf(tytul), opis) })) + `
<body class="dz-abonamenty rkpage okpage wepage tkpage" data-baza="${BAZA}">
${banerPremium({ staly: ['W', 'tygodniu'], baza: BAZA, menu: 'oka' })}
<main class="col nad">
${tresc}
${stopkaN}
</main>
<script>window.ILE_WEEKEND=${pl ? SW.wSkrypt(Object.fromEntries(L.map(k => [k.id, pl.plik[k.id][1]]))) + ';window.ILE_KARTY=' + SW.wSkrypt(pl.sk) : SW.wSkrypt(SW.daneObrazka(L, false, '/w-tygodniu/', dzisB))};${SW.JS}</script>
<script src="/obrazek.js?v=${VN.obr}"></script>
<script src="/przypomnij.js?v=${V('przypomnij.js')}" defer></script>
${analityka}
</body>
</html>
`);
    const SWy = ST.seoWybor(D);
    const PT = ST.polskaDane(D, h); if (PT) PT.sk = plPlikW(PT, 'w-tygodniu/karty.json'); else plPlikW(null, 'w-tygodniu/karty.json');
    strona('w-tygodniu/index.html', SWy.t, SWy.d, [['Okazje', '/okazje/'], ['W tygodniu', '/w-tygodniu/']],
      ST.stronaWybor(D, Object.assign({ okruszki: okruszki([['Okazje', '/okazje/'], ['W tygodniu']], BAZA), pl: PT }, h)), PT ? PT.pierwsze : [], PT);
    SW.WOJ.forEach(([n, s]) => {
      const S = ST.seoWoj(s, D), L = D.karty.filter(k => k.woj === s);
      strona(`w-tygodniu/${s}/index.html`, S.t, S.d, [['Okazje', '/okazje/'], ['W tygodniu', '/w-tygodniu/'], [n, `/w-tygodniu/${s}/`]],
        ST.stronaWoj(s, D, Object.assign({ okruszki: okruszki([['Okazje', '/okazje/'], ['W tygodniu', '/w-tygodniu/'], [n]], BAZA) }, h)), L);
    });
  }
  // ---- N399 (decyzja Pawła 23.12.2026): „W okolicy” – jedna lista z trzech plików danych (strony_okolica.js). Przełącznik: dane/w_okolicy.json.
  //   włączony: /weekend/ i /weekend/<woj>/ (kanoniczne) + /w-tygodniu/… = ta sama lista z zaznaczonymi dniami pon.–pt., canonical → /weekend/…, poza sitemap;
  //   wyłączony: tylko próba /proba/w-okolicy/ i /proba/w-okolicy/<woj>/ (noindex, bez licznika i statystyk, poza sitemap, IndexNow i wyszukiwarką).
  {
    const dzisB = dataPL(Date.now()), DW = SW.wczytaj(fs, dzisB, OKOL ? console.log : undefined), DT = ST.wczytaj(fs, dzisB, OKOL ? console.log : undefined), D = SO.dane(DW, DT, window.ILE);
    OKOLICA_D = D;
    // N410: ramki „Co robić w okolicy” do wklejenia na portalach lokalnych – /osadz/okolica/<woj>/ (adres stały) + lista miast dla /dla-mediow/ i fabryki
    { const RO = require('./strony_ramka.js'), DR = Object.assign({}, D, { zw: RO.zwykle(D.dzis) }); SW.WOJ.forEach(([, w]) => zapisz(cel(`osadz/okolica/${w}/index.html`), RO.strona(w, DR, analityka))); zapisz(cel('osadz/okolica/miasta.json'), JSON.stringify(RO.listaMiast(DR))); }
    const proba = !OKOL, scZ = proba ? SO.PROBA : SO.ADRES, wT = new Set(DT.karty.map(k => k.id)), md = x => crypto.createHash('md5').update(x).digest('hex').slice(0, 8), css = `<link rel="stylesheet" href="/okolica.css?v=${V('okolica.css')}">\n</head>`;
    // próba nie ma własnych plików .ics – korzysta z tych, które są już na stronie; po włączeniu wszystkie są w /weekend/przypomnij/
    // N400: atrakcje (OKAZJE, dane.js) – bilet na sezon z terminem dostaje to samo przypomnienie co na /okazje/ (przed końcem promocji), z linkiem do karty w „W okolicy”; w próbie własne pliki .ics
    D.karty.filter(k => k.bezD).forEach(k => { const o = N214.okazje(window.ILE, dzisB).find(x => x.id === k.id); if (o && N214.przypTryb(o, window.ILE) === 'koniec') k.bezD.ics = N214.ICS.icsTekst(Object.assign({}, o, { po: '', odn: o.odnawia, rez: '', kon: 1, adr: `weekend/${k.woj}/#w-${k.id}` }), dzisB, new Date(Date.parse(dzisB + 'T05:00:00Z'))); });
    const plikIcs = (k, teraz) => k.bezD ? k.bezD.ics : SW.ics(k, teraz), film = nr => { const op = ODCINKI.find(x => x.nr === nr); return op && opubB(op) ? `<p class="rk-l"><a href="https://youtube.com/shorts/${op.yt}" target="_blank" rel="noopener">${N214.ikona('play', 'tik m')}Film #${nr}</a></p>` : ''; };
    const PW2 = SPW.ustawienia(), ixS = cel('okazje/szukaj.json'), hZ = { szuk: PW2.szukaj && fs.existsSync(ixS) ? { i: `${BAZA}/okazje/szukaj.json?v=${md(fs.readFileSync(ixS, 'utf8'))}`, j: `/czekam_dopasuj.js?v=${V('czekam_dopasuj.js')}` } : null, czekam: PW2.email || PW2.telegram, esc, ikona: (n, k) => N214.ikona(n, k), udostepnij, baza: BAZA, zglUrl: ZGL_URL, proba, film, ics: k => `${proba && k.atr ? '/proba/w-okolicy' : proba && wT.has(k.id) ? '/w-tygodniu' : '/weekend'}/przypomnij/${k.id}.ics` };
    if (proba) D.karty.filter(k => k.atr && plikIcs(k, '')).forEach(k => PROBY.push([`proba/w-okolicy/przypomnij/${k.id}.ics`, plikIcs(k, dzisB.replace(/-/g, '') + 'T050000Z')]));
    // N413: nowy układ (niskie karty, 3 najlepsze oferty w Całej Polsce) – przełącznik dane/uklad_okolica.json; wyłączony = widok jak dotąd + próba /proba/weekend/…
    // próba ze zdjęciami (zgoda właściciela na próbę 30.12.2026): /proba/zdjecia/weekend/… – zdjecia_kart.js; na żywo dopiero przy dane/zdjecia_kart.json → okolica: true
    const FOTO = SZK.przydziel(D.karty), wersjaW = (nowy, probaN, foto = SZK.U.okolica === true) => {
    const probaW = proba || probaN, PN = foto ? '/proba/zdjecia/weekend/' : SO.PROBA_N, kat = probaN ? PN.slice(1) : 'proba/w-okolicy/', sc = probaN ? PN : scZ, h = Object.assign({}, hZ, { sc, nowy, foto: foto ? k => SZK.naKarcie(k, FOTO, hZ.ikona) : null });
    const wyjscie = (p, t) => probaW ? PROBY.push([kat + p, t]) : zapisz(cel('weekend/' + p), t);
    const P = SO.polska(D, h), wersja = P ? md(JSON.stringify(P.pliki)) : '', skr = P ? JSON.stringify(P.skrot) : '', op = (st, we) => ({ sc, u: BAZA + sc, v: wersja, st, we, ...(skr ? { sk: `${BAZA}${sc}skrot.json?v=${md(skr)}` } : {}) });
    const strona = (s, tydz) => {
      const S = SO.seo(s, D, tydz), kan = ORIGIN + SO.ADRES + (s ? s + '/' : ''), okr = [...(proba ? [['Okazje', '/okazje/']] : []), [SO.NAZWA, sc], ...(s ? [[SW.wojNazwa(s), sc + s + '/']] : [])];
      const hs = Object.assign({}, h, { tydz, pl: P, okruszki: okruszki(okr.map((x, i) => i < okr.length - 1 ? [x[0], x[1] === sc && s ? sc + '#polska' : x[1]] : [x[0]]), BAZA) }), L = s ? D.karty.filter(k => k.woj === s) : [];
      const g = (probaW ? glowaProby : glowa)(head({ title: S.t, desc: S.d, canonical: kan, ld: ldOkr(okr.map(x => [x[0], x[1].replace(SO.PROBA, SO.ADRES)]), kan, bezSuf(S.t), S.d) })).replace('</head>', nowy ? css.replace('</head>', CSS_ZW + (foto ? CSS_ZK : '') + '</head>') : css);
      const we = !D.swieta && !(D.ferie.terminy || []).some(t => t.pub <= dzisB && t.do >= dzisB && (!s || t.woj.includes(s))) ? 1 : 0;   // posty „na święta” i „na ferie” dotyczą całego okresu, nie jednego weekendu
      return g + `
<body class="dz-abonamenty rkpage okpage wepage olpage${foto ? ' zkpage' : ''}" data-baza="${BAZA}">
${banerPremium({ staly: ['Co robić', 'w okolicy?'], baza: BAZA, menu: proba ? 'oka' : 'okol' })}${s || probaW ? '' : SO.wroc(BAZA, nowy)}
<main class="col nad">
${s ? SO.stronaWoj(s, D, hs) : SO.stronaPolska(D, hs)}
${foto ? SZK.NOTA : ''}${probaW ? stopkaN.replace(/\n<script src="\/licznik\.js[^]*$/, '') : stopkaN}
</main>
<script>window.ILE_OKOL=${SW.wSkrypt(op(tydz ? 'tydzien' : '', we))};window.ILE_WEEKEND=${s ? SW.wSkrypt(SO.obrazek(L, dzisB)) : P ? SW.wSkrypt(P.ob) + ';window.ILE_KARTY=' + SW.wSkrypt(P.pelny) : '{}'};${nowy ? SO.JS_N : SO.JS}</script>
<script src="/obrazek.js?v=${VN.obr}"></script>
<script src="/przypomnij.js?v=${V('przypomnij.js')}" defer></script>
${probaW ? '' : analityka}
</body>
</html>
`;
    };
    ['', ...SW.WOJ.map(w => w[1])].forEach(s => { const p = s ? s + '/index.html' : 'index.html'; wyjscie(p, strona(s, false)); if (!probaW) zapisz(cel('w-tygodniu/' + p), strona(s, true)); });
    if (P) { Object.entries(P.pliki).forEach(([w, x]) => wyjscie(`karty-${w}.json`, JSON.stringify(x))); wyjscie('skrot.json', skr); }
    return P; };
    const P = wersjaW(OKOL && SO.NOWY(), false); if (!SO.NOWY()) wersjaW(true, true); if (OKOL && SZK.U.okolica !== true) wersjaW(true, true, true);
    // miejsca w zwykłych cenach (zgoda właściciela na próbę 1.01.2027): /proba/zwykle/weekend/… = żywa strona + sekcja ukryta pod przyciskiem; na żywo dopiero przy dane/zwykle_ceny.json → na_zywo: true
    const ZW = require('./strony_zwykle.js'), CSS_ZC = `<link rel="stylesheet" href="/zwykle.css?v=${V('zwykle.css')}">\n`;
    if (!proba && OKOL) ['', ...SW.WOJ.map(w => w[1])].forEach(s => {
      const p = `weekend/${s ? s + '/' : ''}index.html`, hz = { esc, baza: BAZA, dzis: dzisB, foto: k => SZK.naKarcie(k, SZK.przydziel(ZW.karty('', dzisB)), (n, c) => N214.ikona(n, c)), woj: w => SW.wojNazwa(w) };
      // 1.01.2027 (zgoda właściciela): „Zwykłe ceny” jako filtr, kalendarz, na komputerze filtry obok mapy; filtr: false = dawny przycisk i próba /proba/filtry/
      if (ZW.U.na_zywo === true && ZW.U.filtr === true) return [p, p.replace('weekend/', 'w-tygodniu/')].forEach(q => zapisz(cel(q), ZW.filtr(fs.readFileSync(q, 'utf8'), s, hz, analityka, true).replace('</head>', CSS_ZC + '</head>')));
      PROBY.push(['proba/filtry/' + p, ZW.filtr(fs.readFileSync(p, 'utf8'), s, hz, analityka).replace('</head>', CSS_ZC + '</head>')]);
      const t = ZW.dodaj(fs.readFileSync(p, 'utf8'), s, { esc, baza: BAZA, dzis: dzisB, foto: k => SZK.naKarcie(k, SZK.przydziel(ZW.karty('', dzisB)), (n, c) => N214.ikona(n, c)), woj: w => SW.wojNazwa(w) }).replace('</head>', CSS_ZC + '</head>');
      if (ZW.U.na_zywo === true) return [p, p.replace('weekend/', 'w-tygodniu/')].forEach((q, i) => zapisz(cel(q), i ? ZW.dodaj(fs.readFileSync(q, 'utf8'), s, { esc, baza: BAZA, dzis: dzisB, foto: k => SZK.naKarcie(k, SZK.przydziel(ZW.karty('', dzisB)), (n, c) => N214.ikona(n, c)), woj: w => SW.wojNazwa(w) }).replace('</head>', CSS_ZC + '</head>') : t));
      PROBY.push(['proba/zwykle/' + p, ZW.proba(t, analityka)]); });
    // strony miast „Co robić w Białymstoku?” (1.01.2027, zgoda właściciela): /weekend/<miasto>/ – strony_miasta.js, lista i stałe adresy: dane/miasta_okolicy.json
    if (!proba && OKOL && SO.NOWY()) { const MI = require('./strony_miasta.js'), FZ = SZK.przydziel(ZW.karty('', dzisB)), hz = { esc, baza: BAZA, dzis: dzisB, foto: k => SZK.naKarcie(k, FZ, (n, c) => N214.ikona(n, c)), woj: w => SW.wojNazwa(w) };
      MI.LISTA.forEach(m => { const Z = MI.zbierz(m, D), S = MI.seo(Z), kan = ORIGIN + MI.ADRES(m), wn = SW.wojNazwa(m.woj), okr = [[SO.NAZWA, '/weekend/'], [wn, `/weekend/${m.woj}/`], [m.miasto, MI.ADRES(m)]], h = Object.assign({}, hZ, { sc: '/weekend/', nowy: true, foto: SZK.U.okolica === true ? k => SZK.naKarcie(k, FOTO, hZ.ikona) : null, okruszki: okruszki([[SO.NAZWA, '/weekend/#polska'], [wn, `/weekend/${m.woj}/`], [m.miasto]], BAZA) });
        zapisz(cel(`weekend/${m.v}/index.html`), glowa(head({ title: S.t, desc: S.d, canonical: kan, ld: ldOkr(okr, kan, bezSuf(S.t), S.d) })).replace('</head>', css.replace('</head>', CSS_ZW + CSS_ZK + CSS_ZC + '</head>')) + `
<body class="dz-abonamenty rkpage okpage wepage olpage zkpage mipage" data-baza="${BAZA}">
${banerPremium({ staly: ['Co robić', 'w okolicy?'], baza: BAZA, menu: 'okol' })}
<main class="col nad">
${MI.strona(m, D, h, hz)}
${SZK.U.okolica === true ? SZK.NOTA : ''}${stopkaN}
</main>
${analityka}
</body>
</html>
`); }); }
    // mapa miejsc (na żywo od 1.01.2027, zgoda właściciela): /weekend/mapa/ – strony_mapa.js; biblioteka i tło mapy tylko na tej stronie
    if (!proba && OKOL) { const MM = require('./strony_mapa.js'), sciez = 'weekend/mapa/index.html', kan = ORIGIN + '/weekend/mapa/', okr = [[SO.NAZWA, '/weekend/'], ['Mapa', '/weekend/mapa/']], m = MM.strona(D, { okruszki: okruszki([[SO.NAZWA, '/weekend/#polska'], ['Mapa']], BAZA) });
      const op = `${m.ile.pk.length} miejsc w całej Polsce: baseny, lodowiska, muzea, kina i sale zabaw z cenami. Wpisz adres i zobacz, co jest najbliżej.`;
      zapisz(cel('weekend/mapa/punkty.json'), MM.punktyPL(D));   // punkty dla mapy na /weekend/ (Cała Polska)
      zapisz(cel(sciez), glowa(head({ title: MM.SEO.t, desc: op, canonical: kan, ld: ldOkr(okr, kan, bezSuf(MM.SEO.t), op) })).replace('</head>', css.replace('</head>', `<link rel="stylesheet" href="/lib/maplibre/maplibre-gl.css">\n<link rel="stylesheet" href="/mapa.css?v=${V('mapa.css')}">\n</head>`)) + `
<body class="dz-abonamenty rkpage okpage wepage olpage mapage" data-baza="${BAZA}">
${banerPremium({ staly: ['Co robić', 'w okolicy?'], baza: BAZA, menu: 'okol' })}
<main class="col nad">
${m.html}
${stopkaN}
</main>
${m.js}
${analityka}
</body>
</html>
`); }
    if (!proba) {
      ['weekend/karty.json', 'w-tygodniu/karty.json', 'w-tygodniu/przypomnij'].forEach(f => fs.rmSync(f, { recursive: true, force: true }));
      fs.readdirSync('weekend').forEach(n => { const m = /^karty-([a-z-]+)\.json$/.exec(n); if ((m && !(P && P.pliki[m[1]])) || (n === 'skrot.json' && !P)) fs.rmSync('weekend/' + n); });
      fs.mkdirSync('weekend/przypomnij', { recursive: true });
      const teraz = dzisB.replace(/-/g, '') + 'T050000Z', zost = new Set();
      D.karty.forEach(k => { const f = `weekend/przypomnij/${k.id}.ics`, t = plikIcs(k, teraz); if (!t) return; zost.add(f); let st = null; try { st = fs.readFileSync(f, 'utf8'); } catch (e) {} if (st !== t) zapisz(f, t); });
      fs.readdirSync('weekend/przypomnij').forEach(n => { const f = 'weekend/przypomnij/' + n; if (!zost.has(f)) fs.rmSync(f); });
    }
  }
  const IX_W = SIX.wydania(), IX_NAJ = IX_W[0] || null;   // N266: wydania indeksu (najnowsze pierwsze)
  // ---- N215: /ceny/ – co potaniało, co podrożało (prerender: cała lista w HTML, bez JS) ----
  {
    const tyg = SC.tygodnikiNaDysku();
    // N343: „Szukaj ceny” – indeks cen w HTML strony (bez /dane/ceny_dzis.json), logika szukaj.js
    const CZ_FORM = SC.formSzukaj(SC.indeksSzukaj(CENY.P, window.ILE.SYNONIMY, require('./szukaj.js').norm, DZIS_C), BAZA) + `\n<script src="/szukaj.js?v=${VER.sz}" defer></script>`;
    const tytul = 'Ceny dziś: co potaniało, co podrożało? | Ile Naprawdę';
    const opis = 'Ceny prądu, gazu, paliw, jedzenia i abonamentów sprawdzane codziennie i co tydzień: co potaniało, co podrożało i ile to zł dla Ciebie. Ze źródłem i datą.';
    zapisz(cel('ceny/index.html'), glowa(head({ title: tytul, desc: opis, canonical: ORIGIN + '/ceny/', ld: ldOkr([['Ceny dziś', '/ceny/']], ORIGIN + '/ceny/', bezSuf(tytul), opis, ostatniaZmianaCeny(CENY.P)) })) + `
<body class="dz-zakupy rkpage czpage" data-baza="${BAZA}">
${banerPremium({ staly: ['Ceny', 'dziś'], baza: BAZA, menu: 'ceny' })}
<main class="col nad">
<section class="card rk-glowa">${okruszki([['Ceny dziś']], BAZA)}<h1>Co potaniało, co <mark>podrożało</mark>?</h1>
<p class="pyt">Najważniejsze zmiany tygodnia. Każda przeliczona na złotówki. Wszystkie ceny – w grupach niżej.</p>${ZM_NAJ ? `
${linkIk(BAZA + ZM_NAJ.adres, 'calendar', SZM.TYTUL(ZM_NAJ.rok))}` : ''}${IX_NAJ ? `
${linkIk(BAZA + '/indeks/', 'chart-bar', `Indeks: co zdrożało w ${SIX.okrK(IX_NAJ)}?`)}` : ''}</section>
${CZ_FORM}
${SC.widokAZ()}
<div id="czdz">
${SC.trescCeny(CENY.P, CENY_D.grupy, DZIS_C, BAZA, tyg)}
</div>
<section class="card"><p class="pyt rk-st">Ceny ze stron sklepów, serwisów i porównywarek, sprawdzane automatem (paliwa i koszyk ze sklepu codziennie rano, reszta co tydzień albo codziennie). Zmiany liczymy tylko z potwierdzonych odczytów. Skutek w zł liczymy tym samym wzorem co kalkulator. Bez linków partnerskich. To nie jest porada.</p>
<p class="rk-mr"><a href="${BAZA}/moje-rachunki/">Co te ceny znaczą dla Twoich rachunków? →</a></p></section>
${stopkaN}
</main>
${analityka}
</body>
</html>
`);
    // ---- N330: /ceny/<dział>/ – zmiany tygodnia w dziale + wszystkie ceny z aktualnością („sprawdzono dziś” / „odczyt sprzed N dni” / „brak aktualnej ceny”) ----
    SC.DZIALY.forEach(D => {
      const L = CENY.P.filter(p => p.dz === D.id && !p.woj);
      if (!L.length) return;
      const url = `${ORIGIN}/ceny/${D.id}/`;
      CENY_DZ.push([url, DZIS_C]);
      zapisz(cel(`ceny/${D.id}/index.html`), glowa(head({ title: `${D.st} | Ile Naprawdę`, desc: SC.opisDzialu(D, CENY.P), canonical: url,
        ld: { '@context': 'https://schema.org', '@type': 'BreadcrumbList', itemListElement: [{ '@type': 'ListItem', position: 1, name: 'Ile Naprawdę', item: ORIGIN + '/' }, { '@type': 'ListItem', position: 2, name: 'Ceny dziś', item: ORIGIN + '/ceny/' }, { '@type': 'ListItem', position: 3, name: D.nazwa, item: url }] } })) + `
<body class="dz-zakupy rkpage czpage" data-baza="${BAZA}">
${banerPremium({ staly: ['Ceny', D.bn], baza: BAZA, menu: 'ceny' })}
<main class="col nad">
<section class="card rk-glowa">${okruszki([['Ceny dziś', '/ceny/'], [D.nazwa]], BAZA)}<h1>${esc(D.h1[0])}<mark>${esc(D.h1[1])}</mark>${esc(D.h1[2])}</h1>
<p class="pyt">${esc(D.pyt)}</p>${CENY.P.some(p => p.dz === D.id && p.wyk.length >= 3) ? `
<p class="cz-wy">Wykresy: ostatnie ${SC.WYKRES_DNI} dni.</p>` : ''}</section>
${CZ_FORM}
${SC.trescDzial(D, CENY.P, CENY_D.grupy, DZIS_C, BAZA)}
<script src="/indeks_wykres.js?v=${V('indeks_wykres.js')}" defer></script>
<script src="/ceny_wykres.js?v=${V('ceny_wykres.js')}" defer></script>
<section class="card"><p class="rk-l cz-nav"><a href="${BAZA}/ceny/">${N214.ikona('receipt', 'tik m')}Wszystkie grupy cen</a><a href="${BAZA}/tydzien/">${N214.ikona('calendar', 'tik m')}Tygodnik</a></p>
<p class="pyt rk-st">Ceny ze stron sklepów, serwisów i porównywarek, sprawdzane automatem. Zmiany liczymy tylko z potwierdzonych odczytów. Skutek w zł liczymy tym samym wzorem co kalkulator. Bez linków partnerskich. To nie jest porada.</p></section>
${stopkaN}
</main>
${analityka}
</body>
</html>
`);
    });
  }

  // ---- N239: /ceny/zmiany-RRRR/ – co zdrożeje od 1 stycznia (dane/zmiany_RRRR.json; tylko zmiany z oficjalnym źródłem; suma tylko z pozycji „każdy dom”) ----
  ZMIANY.forEach(Z => {
    const W = Z.W, url = ORIGIN + Z.adres, nazwa = `Zmiany ${Z.rok}`;
    const tytul = `${SZM.TYTUL(Z.rok)} | Ile Naprawdę`;
    if (W.sd.length > 155 || !/\d zł/.test(W.sd.slice(0, 60))) throw new Error(`${Z.plik}: zły opis SEO – ${W.sd}`);
    const ld = { '@context': 'https://schema.org', '@graph': [
      { '@type': 'BreadcrumbList', itemListElement: [{ '@type': 'ListItem', position: 1, name: 'Ile Naprawdę', item: ORIGIN + '/' }, { '@type': 'ListItem', position: 2, name: 'Ceny dziś', item: ORIGIN + '/ceny/' }, { '@type': 'ListItem', position: 3, name: nazwa, item: url }] },
      { '@type': 'FAQPage', mainEntity: Z.faq.map(([q, a]) => ({ '@type': 'Question', name: q, acceptedAnswer: { '@type': 'Answer', text: a } })) }] };
    const OBR = JSON.stringify(SZM.obrazekDane(Z, W)).replace(/</g, '\\u003c');
    zapisz(cel(Z.adres.slice(1) + 'index.html'), glowa(head({ title: tytul, desc: W.sd, canonical: url, ld })) + `
<body class="dz-zakupy rkpage czpage zmpage" data-baza="${BAZA}">
${banerPremium({ staly: ['Ceny', 'od stycznia'], baza: BAZA, menu: 'ceny' })}
<main class="col nad">
${SZM.tresc(Z, W, BAZA, okruszki([['Ceny dziś', '/ceny/'], [nazwa]], BAZA), udostepnij)}
${stopkaN}
</main>
<script type="application/json" id="zm-dane">${OBR}</script>
<script>(function(){var D=JSON.parse(document.getElementById('zm-dane').textContent),m=document.getElementById('zm-msg');
// N239: „Udostępnij” – obrazek rysuje przeglądarka (obrazek.js): suma + 3 największe podwyżki; w wiadomości tylko adres z ?z=obraz
[['zm-obr','wyslij'],['zm-zap','zapisz']].forEach(function(x){var b=document.getElementById(x[0]);if(b)b.addEventListener('click',function(){if(!window.ILE_OBRAZ)return;var d=window.ILE_OBRAZ.zZmian(D,document.getElementById('h1').textContent.trim());window.ILE_OBRAZ[x[1]](d,{msg:m})})})})()</script>
<script src="/obrazek.js?v=${VN.obr}"></script>
${analityka}
</body>
</html>
`);
  });

  // ---- N215: tygodnik /tydzien/RRRR-MM-DD/ – w niedzielę (od TYDZIEN_START) zrzut danych do dane/tydzien/<data>.json, strona z zrzutu; archiwum /tydzien/ ----
  {
    const dzisB = dataPL(Date.now()), I = window.ILE;
    // N215b: w niedzielę do 9:00 zrzut robi fabryka (workflow ceny_dzis: świeże ceny → zrzut → scenariusz filmu z tych samych liczb);
    // budowa strony robi go sama dopiero później (zapas, gdy automat fabryki nie ruszył) – tak film i strona mają zawsze ten sam zrzut
    const godzPL = +new Intl.DateTimeFormat('en-GB', { timeZone: 'Europe/Warsaw', hour: '2-digit', hourCycle: 'h23' }).format(new Date());
    if (!process.env.TYDZIEN_DZIS && SC.niedziela(DZIS_C) === DZIS_C && godzPL < 9) console.log('tygodnik: niedziela przed 9:00 – zrzut robi fabryka (ceny_dzis)');
    else {
      const zr = SC.zrzutJesliBrak(I, CENY.P, RANK, DZIS_C);   // ta sama funkcja co tydzien_zrzut.js
      if (zr.nowy) { wyniki.push(zr.plik); console.log(`tygodnik: nowy zrzut ${zr.nd}`); }
    }
    const lista = SC.tygodnikiNaDysku().map(d => { try { return JSON.parse(fs.readFileSync(`dane/tydzien/${d}.json`, 'utf8')); } catch (e) { console.log('UWAGA: zły plik tygodnika ' + d); return null; } }).filter(Boolean);
    lista.forEach(Z => {
      // N246: tytuł ≤ 60 znaków (test_seo) – pytanie + data; wcześniej 62 znaki = błąd SEO od pierwszego prawdziwego tygodnika (13.12)
      const tytul = `Co potaniało, co podrożało? ${Z.data.slice(8, 10)}.${Z.data.slice(5, 7)}.${Z.data.slice(0, 4)} | Ile Naprawdę`;
      const opis = (Z.zmiany[0] ? Z.zmiany[0].zd + ' ' : '') + 'Tygodnik „Ile naprawdę”: 5 zmian cen, dobra okazja i porada tygodnia.';
      const g = glowa(head({ title: tytul, desc: opis.slice(0, 155), canonical: `${ORIGIN}/tydzien/${Z.data}/`, robots: Z.probny ? 'noindex' : null,
        ld: ldOkr([['Ceny dziś', '/ceny/'], ['Tygodnik', '/tydzien/'], [`${+Z.data.slice(8, 10)}.${Z.data.slice(5, 7)}.${Z.data.slice(0, 4)}`, `/tydzien/${Z.data}/`]], `${ORIGIN}/tydzien/${Z.data}/`, bezSuf(tytul), opis.slice(0, 155)) }));
      zapisz(cel(`tydzien/${Z.data}/index.html`), g + `
<body class="dz-zakupy rkpage czpage" data-baza="${BAZA}">
${banerPremium({ staly: ['Tygodnik', `${+Z.data.slice(8, 10)}.${Z.data.slice(5, 7)}`], baza: BAZA, menu: 'ceny' })}
<main class="col nad">
${SC.trescTydzien(Z, BAZA, okruszki([['Ceny dziś', '/ceny/'], ['Tygodnik', '/tydzien/'], [`${+Z.data.slice(8, 10)}.${Z.data.slice(5, 7)}.${Z.data.slice(0, 4)}`]], BAZA), CENY.P)}
${stopkaN}
</main>
${analityka}
</body>
</html>
`);
    });
    TYG_LISTA = lista;
    zapisz(cel('tydzien/index.html'), glowa(head({ title: 'Tygodnik cen: co potaniało, co podrożało | Ile Naprawdę', desc: 'Tygodnik „Ile naprawdę” co niedzielę: 5 zmian cen z tygodnia przeliczonych na złotówki, jedna dobra okazja i jedna porada. Wszystkie wydania.', canonical: ORIGIN + '/tydzien/', robots: lista.some(Z => !Z.probny) ? null : 'noindex',
      ld: ldOkr([['Ceny dziś', '/ceny/'], ['Tygodnik', '/tydzien/']], ORIGIN + '/tydzien/', 'Tygodnik cen: co potaniało, co podrożało', 'Tygodnik „Ile naprawdę” co niedzielę: 5 zmian cen z tygodnia przeliczonych na złotówki, jedna dobra okazja i jedna porada. Wszystkie wydania.') })) + `
<body class="dz-zakupy rkpage czpage" data-baza="${BAZA}">
${banerPremium({ staly: ['Tygodnik', 'co niedzielę'], baza: BAZA, menu: 'ceny' })}
<main class="col nad">
${SC.trescArchiwum(lista, BAZA, okruszki([['Ceny dziś', '/ceny/'], ['Tygodnik']], BAZA))}
${stopkaN}
</main>
${analityka}
</body>
</html>
`);
  }

  // ---- N266: Indeks Ile Naprawdę – /indeks/ (najnowsze wydanie + archiwum) i /indeks/RRRR-MM/ (wydania; próbne = noindex, poza sitemap) ----
  {
    IX_LISTA = IX_W;
    const IXW_SKRYPT = `<script src="/indeks_wykres.js?v=${V('indeks_wykres.js')}" defer></script>`;   // N273: przyciski-legenda i kropki z dymkiem na dużym wykresie
    const ldIx = (W, url, okr) => ({ '@context': 'https://schema.org', '@graph': [
      { '@type': 'BreadcrumbList', itemListElement: okr.map(([n, u], i) => ({ '@type': 'ListItem', position: i + 1, name: n, item: ORIGIN + u })) },
      SIX.ld(W, url, ORIGIN)] });
    IX_W.forEach(W => {
      const url = `${ORIGIN}/indeks/${W.miesiac}/`, nm = W.nazwa.charAt(0).toUpperCase() + W.nazwa.slice(1);
      const tytul = SIX.niepelne(W) ? `Ceny ${SIX.zakresDat(W)} – wydanie próbne | Ile Naprawdę` : `Co podrożało w ${W.w_miesiacu}? | Ile Naprawdę`;   // N324: wydanie niepełne – nie „w listopadzie” jak za cały miesiąc
      zapisz(cel(`indeks/${W.miesiac}/index.html`), glowa(head({ title: tytul, desc: ((SIX.niepelne(W) ? 'Wydanie próbne. ' : '') + SIX.zdanie(W)).slice(0, 155), canonical: url, robots: W.probny ? 'noindex' : null,
        ld: ldIx(W, url, [['Ile Naprawdę', '/'], ['Ceny dziś', '/ceny/'], ['Indeks', '/indeks/'], [nm, `/indeks/${W.miesiac}/`]]) })) + `
<body class="dz-zakupy rkpage czpage ixpage" data-baza="${BAZA}">
${banerPremium({ staly: ['Indeks', nm], baza: BAZA, menu: 'ceny' })}
<main class="col nad">
${SIX.tresc(W, IX_W, BAZA, okruszki([['Ceny dziś', '/ceny/'], ['Indeks', '/indeks/'], [nm]], BAZA), false, CENY.P)}
${stopkaN}
</main>
${IXW_SKRYPT}
${analityka}
</body>
</html>
`);
    });
    const W = IX_W[0], pelne = IX_W.some(Z => !Z.probny);
    zapisz(cel('indeks/index.html'), glowa(head({ title: W ? `Indeks cen: co podrożało w ${SIX.okrK(W)}? | Ile Naprawdę` : 'Indeks cen Ile Naprawdę | Ile Naprawdę',
      desc: W ? ((SIX.niepelne(W) ? 'Wydanie próbne indeksu. ' : 'Indeks miesiąca. ') + SIX.zdanie(W)).slice(0, 155) : 'Co miesiąc: co podrożało, co potaniało – ceny prądu, paliw, abonamentów i zakupów. Dane CSV do pobrania.',
      canonical: ORIGIN + '/indeks/', robots: pelne ? null : 'noindex', ld: W ? ldIx(W, ORIGIN + '/indeks/', [['Ile Naprawdę', '/'], ['Ceny dziś', '/ceny/'], ['Indeks', '/indeks/']]) : null })) + `
<body class="dz-zakupy rkpage czpage ixpage" data-baza="${BAZA}">
${banerPremium({ staly: ['Indeks', 'co miesiąc'], baza: BAZA, menu: 'ceny' })}
<main class="col nad">
${W ? SIX.tresc(W, IX_W, BAZA, okruszki([['Ceny dziś', '/ceny/'], ['Indeks']], BAZA), true, CENY.P) : `<section class="card rk-glowa">${okruszki([['Ceny dziś', '/ceny/'], ['Indeks']], BAZA)}<h1>Co podrożało, co <mark>potaniało</mark>?</h1><p class="pyt">Pierwsze wydanie indeksu powstanie 1. dnia miesiąca. Do tego czasu zobacz <a href="${BAZA}/ceny/">ceny dziś</a>.</p></section>`}
${stopkaN}
</main>
${W ? IXW_SKRYPT : ''}
${analityka}
</body>
</html>
`);
  }

  // ---- N364: dział Raporty – /raporty/ (lista) i /raporty/<id>/ (raport dla mediów; zamrożone dane z fabryki silnik/raport_bilety.py) ----
  //      Wejście: /dla-mediow/ (Gotowe tematy, Wykresy do pobrania) i /ceny/transport/ (pod biletami w miastach); bez pozycji w menu.
  if (RAPORTY.length) {
    const ldBr = okr => ({ '@type': 'BreadcrumbList', itemListElement: okr.map(([n, u], i) => ({ '@type': 'ListItem', position: i + 1, name: n, item: ORIGIN + u })) });
    const strR = (plik, title, desc, canonical, ld, html, { proba = false, css = '' } = {}) => { const h = (proba ? glowaProby : glowa)(head({ title, desc, canonical, ld })).replace(proba ? UKLAD_CSS + '\n' : '', '').replace('</head>', css + '</head>') + `
<body class="dz-zakupy rkpage czpage ixpage" data-baza="${BAZA}">
${banerPremium({ staly: ['Raporty', 'dla mediów'], baza: BAZA })}
<main class="col nad">
${html}
${proba ? STOPKA_BEZ_L : stopkaN}
</main>
${proba ? '' : analityka}
</body>
</html>
`; if (proba) PROBY.push(['proba/' + plik, h]); else zapisz(cel(plik), h); };
    RAPORTY.forEach(R => {
      const u = SRP.adres(R), nm = R.tytul.split('?')[0] + '?';
      const okrR = okruszki([['Raporty', '/raporty/'], [nm]], BAZA);
      // N412: nowy układ („Wybierz swoje miasto”) – strony_porzadek.js; jeden przełącznik dla wszystkich raportów: dane/uklad_raporty.json
      const rap = (html, o) => strR(u.slice(1) + 'index.html', R.tytul + ' | Ile Naprawdę', SRP.opisSeo(R).slice(0, 155), ORIGIN + u,
        { '@context': 'https://schema.org', '@graph': [ldBr([['Ile Naprawdę', '/'], ['Raporty', '/raporty/'], [nm, u]]), SRP.ld(R, ORIGIN)] }, html, o);
      const rapN = proba => rap(SPO.raport(R, BAZA, okrR), { proba, css: CSS_KAF });
      if (SPO.WL.raporty()) rapN(false); else { rap(SRP.tresc(R, BAZA, okrR)); rapN(true); }
    });
    strR('raporty/index.html', 'Raporty Ile Naprawdę: ceny w liczbach | Ile Naprawdę', `Raporty dla mediów z danymi: ${RAPORTY[0].tytul}. Ceny z oficjalnych źródeł, ranking, pliki CSV na licencji CC BY 4.0.`.slice(0, 155), ORIGIN + '/raporty/',
      { '@context': 'https://schema.org', '@graph': [ldBr([['Ile Naprawdę', '/'], ['Raporty', '/raporty/']]),
        { '@type': 'CollectionPage', '@id': ORIGIN + '/raporty/', url: ORIGIN + '/raporty/', name: 'Raporty Ile Naprawdę', inLanguage: 'pl-PL', dateModified: RAPORTY[0].opublikowano, publisher: { '@id': ORIGIN + '/#org' } }] },
      SRP.lista(RAPORTY, BAZA, okruszki([['Raporty']], BAZA)));
  }

  // ---- N359 (decyzja Pawła 18.12.2026): /o-nas/ – „Co znajdziesz na Ile Naprawdę?” (6. pozycja menu, dział Informacje). Liczby z danych.
  //      Budowa po Indeksie i Tygodniku (linki do istniejących stron). Data zmiany = ostatnia zmiana tekstu (strony_info.js) albo listy kalkulatorów.
  {
    const teraz = Date.now();
    const odcN = ODCINKI.filter(o => !o.plan && o.yt && o.pa && Date.parse(o.pa) <= teraz && KALK.some(k => k.id === o.id)).length;
    const zmTxt = (() => { try { if (execFileSync('git', ['status', '--porcelain', '--', 'strony_info.js'], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }).trim()) return dataPL(teraz); } catch (e) {} return PLYTKI ? null : plikData('strony_info.js'); })();
    ONAS_LASTMOD = [zmTxt, staraMapa[ORIGIN + '/o-nas/']].filter(Boolean).sort().pop() || null;
    strInfo('o-nas/index.html', SI.oNas({ I: window.ILE, ikona: ik => N214.ikona(ik, 'tik'), baza: BAZA, rankingN: RANK.pozycje.length, odcinkiN: odcN,
      dzialyCen: SC.DZIALY.map(d => ({ id: d.id, nazwa: d.nazwa })), wojN: SW.WOJ.length, okol: OKOL, CD: CENY_D, lastmod: ONAS_LASTMOD, LD_ORG }), [['O nas']], 'onas');
  }

  // stare adresy próby → nowe
  if (!NA_ZYWO) {
    // cofnięcie przełączenia: prywatność i regulamin to pliki statyczne – wracają z kopii źródłowej
    [['prywatnosc/index.html', 'strony_zrodlo/prywatnosc.html'], ['regulamin/index.html', 'strony_zrodlo/regulamin.html']].forEach(([f, zr]) => { const t = fs.readFileSync(zr); if (!fs.readFileSync(f).equals(t)) fs.writeFileSync(f, t); });
    const prz =(p, do_) => zapisz(p, `<!doctype html><html lang="pl"><head><meta charset="utf-8"><meta name="robots" content="noindex"><meta http-equiv="refresh" content="0;url=${do_}"><link rel="canonical" href="${ORIGIN}${do_}"><title>Przeniesione</title></head><body><a href="${do_}">${do_}</a></body></html>\n`);
    prz('proba/pizza/index.html', '/proba/kalkulatory/pizza/');
    prz('proba/glowna-baner/index.html', '/proba/');
  } else {
    // N167: po przełączeniu stare adresy próby przekierowują na prawdziwe (noindex, canonical na prawdziwy adres)
    try { fs.rmSync('proba', { recursive: true, force: true }); } catch (e) {}
    const prz = (p, do_) => zapisz(p, `<!doctype html><html lang="pl"><head><meta charset="utf-8"><meta name="robots" content="noindex"><meta http-equiv="refresh" content="0;url=${do_}"><link rel="canonical" href="${ORIGIN}${do_}"><title>Przeniesione – Ile Naprawdę</title><script>location.replace(${JSON.stringify(do_)}+location.search+location.hash)</script></head><body><a href="${do_}">${do_}</a></body></html>\n`);
    [['proba/index.html', '/'], ['proba/pizza/index.html', '/kalkulatory/pizza/'], ['proba/glowna-baner/index.html', '/'], ['proba/abonamenty/index.html', '/abonamenty/'],
     ['proba/promocje-pizza/index.html', '/promocje-pizza/'], ['proba/prywatnosc/index.html', '/prywatnosc/'], ['proba/regulamin/index.html', '/regulamin/'], ['proba/404.html', '/'],
     ...(OKOL ? [['proba/okazje/index.html', '/okazje/'], ['proba/w-okolicy/index.html', '/weekend/'], ...SW.WOJ.map(([, w]) => [`proba/w-okolicy/${w}/index.html`, `/weekend/${w}/`])] : []),   // N399: po włączeniu adres próby prowadzi do żywej strony
     ...(SO.NOWY() ? [['proba/weekend/index.html', '/weekend/'], ...SW.WOJ.map(([, w]) => [`proba/weekend/${w}/index.html`, `/weekend/${w}/`])] : []),   // N413 (próby pizzy i abonamentów: dwa wiersze wyżej, od N167)
     ...(OKOL ? [['proba/mapa/index.html', '/weekend/mapa/']] : []),
     ...(require('./strony_zwykle.js').U.filtr === true ? [['proba/filtry/weekend/index.html', '/weekend/'], ...SW.WOJ.map(([, w]) => [`proba/filtry/weekend/${w}/index.html`, `/weekend/${w}/`])] : []),
     ...(require('./strony_zwykle.js').U.na_zywo === true ? [['proba/zwykle/weekend/index.html', '/weekend/'], ...SW.WOJ.map(([, w]) => [`proba/zwykle/weekend/${w}/index.html`, `/weekend/${w}/`])] : []),   // zwykłe ceny – na żywo od 1.01.2027
     ...(require('./zdjecia_kart.js').U.okolica === true ? [['proba/zdjecia/weekend/index.html', '/weekend/'], ...SW.WOJ.map(([, w]) => [`proba/zdjecia/weekend/${w}/index.html`, `/weekend/${w}/`])] : []),   // zdjęcia na kartach – na żywo od 1.01.2027
     ...(require('./zdjecia_kart.js').U.okazje === true ? [['proba/zdjecia/okazje/index.html', '/okazje/']] : []),
     ...(SMED.WL() ? [['proba/dla-mediow/index.html', '/dla-mediow/']] : []),   // N411
     ...(SPO.WL.jak() ? [['proba/jak-liczymy/index.html', '/jak-liczymy/']] : []), ...(SPO.WL.odcinki() ? [['proba/odcinki/index.html', '/odcinki/']] : []),   // N412
     ...(SPO.WL.raporty() ? RAPORTY.map(R => [`proba${SRP.adres(R)}index.html`, SRP.adres(R)]) : []),
     ...UKLAD.PO_PROBIE.map(id => [`proba/${id}/index.html`, `/kalkulatory/${id}/`]),   // N401: skończona próba układu → żywy kalkulator
     ...KALK.map(c => [`proba/kalkulatory/${c.id}/index.html`, `/kalkulatory/${c.id}/`])].forEach(([p, d]) => prz(p, d));
    PROBY.forEach(([p, h]) => zapisz(p, h));   // N397: /proba/<id>/ – działające strony próby (uklad_dane.js → PROBA)
  }
}

// ---------- N222b: /panel → prywatny panel „Co działa?” (Worker, hasło) ----------
// Samo przekierowanie: bez treści i licznika, noindex, bez canonical; poza sitemap i menu. Hasło chroni panel w Workerze.
// Gdy zadziała panel.ilenaprawde.pl (DNS w Cloudflare – fabryka docs/OPERACJE.md „Panel Co działa?”), zmienić adres tutaj.
const PANEL_URL = 'https://ilenaprawde-bot.ilenaprawde.workers.dev/panel';
zapisz('panel/index.html', `<!doctype html><html lang="pl"><head><meta charset="utf-8"><meta name="robots" content="noindex, nofollow"><meta name="referrer" content="no-referrer"><meta http-equiv="refresh" content="0;url=${PANEL_URL}"><title>Panel</title><script>location.replace(${JSON.stringify(PANEL_URL)})</script></head><body></body></html>\n`);

// ---------- krótkie adresy odcinków: /1 … /N ----------
// N250: bez rel=canonical – strona to samo przekierowanie z noindex; canonical + noindex to sprzeczne sygnały dla Google (noindex mógłby „przejść” na kalkulator)
// N303: podgląd linku (Facebook, Messenger, WhatsApp) = og:/twitter: strony docelowej (kalkulator: jego og:image img/og/<id>.png, pytanie, opis;
//   #43/#45 → /oszczednosci/, /okazje/) – skopiowane ze zbudowanego pliku celu; og:url = sam krótki adres (żeby klik z posta szedł przez /N i ?z=…)
const OG_KOPIUJ = /^<meta (?:property="og:(?:title|description|image|image:width|image:height|image:alt|type|site_name|locale)"|name="twitter:(?:card|title|description|image|image:alt)") content="[^"]*">$/;
const ogCelu = dest => {
  const p = dest.split(/[?#]/)[0].replace(/^\//, ''), plik = (p === '' || p.endsWith('/')) ? p + 'index.html' : p;
  if (!fs.existsSync(plik)) return null;
  const g = (/<head>([\s\S]*?)<\/head>/.exec(fs.readFileSync(plik, 'utf8')) || [, ''])[1];
  const linie = g.split('\n').map(l => l.trim()).filter(l => OG_KOPIUJ.test(l));
  const t = (/<meta property="og:title" content="([^"]*)">/.exec(g) || [])[1];
  return linie.some(l => l.includes('og:image"')) && t ? { linie, t } : null;
};
// N324: no-referrer – kalkulator po przekierowaniu nie dostaje odsyłacza ilenaprawde.pl/N, więc Cloudflare liczy wejście z filmu (?z=film) jako odwiedziny
//   (wcześniej odsyłacz z tej samej domeny = tylko wyświetlenie, panel pokazywał 0 wejść z filmów)
ODCINKI.filter(o => !o.plan).forEach(o => {   // zapowiedzi (plan:true) nie mają jeszcze adresu /N
  const dest = window.ILE.adresFilmu(o);   // N409: film o innym urządzeniu niż przykład → ?film=N (FILM_WIDOK w dane.js)
  const og = ogCelu(dest);
  if (!og) console.log(`UWAGA: /${o.nr} – brak zbudowanej strony docelowej ${dest} z og:image – podgląd linku domyślny`);
  const meta = og ? og.linie : ['<meta property="og:type" content="website">', '<meta property="og:site_name" content="Ile Naprawdę">', `<meta property="og:title" content="Ile Naprawdę – odcinek #${o.nr}">`,
    `<meta property="og:image" content="${OG_DOMYSLNY}">`, '<meta property="og:image:width" content="1200">', '<meta property="og:image:height" content="630">', `<meta property="og:image:alt" content="${esc(OG_ALT)}">`, '<meta name="twitter:card" content="summary_large_image">', `<meta name="twitter:image" content="${OG_DOMYSLNY}">`];
  zapisz(`${o.nr}/index.html`, `<!doctype html>
<html lang="pl"><head><meta charset="utf-8"><title>${og ? og.t : `Ile Naprawdę – odcinek #${o.nr}`}</title>
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="robots" content="noindex">
<meta name="referrer" content="no-referrer">
${meta.join('\n')}
<meta property="og:url" content="${ORIGIN}/${o.nr}/">
<noscript><meta http-equiv="refresh" content="0;url=${esc(dest + (dest.includes('?') ? '&' : '?') + 'z=film')}"></noscript>
<script>window.__nb=1;(function(){var d=${JSON.stringify(dest)},m=/[?&]z=([a-z0-9]{1,12})(&|$)/i.exec(location.search);d+=(d.indexOf("?")<0?"?":"&")+"z="+(m?m[1]:"film");location.replace(d)})()</script>
</head><body><p><a href="${esc(dest)}">Przejdź do kalkulatora odcinka #${o.nr}</a></p>${BEACON}</body></html>
`);
});

// ---------- sitemap.xml + robots.txt ----------
// lastmod: data ostatniej zmiany danego kalkulatora (git blame jego wpisu w dane.js), nie dzisiejsza dla wszystkich
const dzis = dataPL(Date.now());
// N226: zmiana tytułu/opisu w seo_frazy.js też zmienia stronę kalkulatora → lastmod = data ostatniej zmiany tego pliku
// (niezatwierdzona zmiana = dziś; w płytkim klonie data commitu nic nie mówi – zostaje poprzedni lastmod)
const seoZm = (() => { try { if (execFileSync('git', ['status', '--porcelain', '--', 'seo_frazy.js'], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }).trim()) return dzis; } catch (e) {} return PLYTKI ? null : plikData('seo_frazy.js'); })();
const kurls = KALK.map(c => { const u = `${ORIGIN}/kalkulatory/${c.id}/`, d = lastmodKalk(c, u) || staraMapa[u] || dzis; return [u, SEOF.SEO[c.id] && seoZm && seoZm > d ? seoZm : d]; });
const naj = kurls.map(x => x[1]).sort().pop();
const inne = [['/abonamenty/', 'abonamenty.js'], ['/promocje-pizza/', 'dane/promocje_pizza.json']]
  .map(([p, f]) => { const u = ORIGIN + p; return [u, (PLYTKI ? null : plikData(f)) || staraMapa[u] || dzis]; });
const katurls = KATEGORIE.map((k, i) => [ORIGIN + katUrl(k), kurls.filter((_, j) => KALK[j].cat === i).map(x => x[1]).sort().pop() || naj]);   // N219: data najnowszej zmiany kalkulatora w kategorii
const urls = [[ORIGIN + '/', naj], [ORIGIN + '/kalkulatory/', naj], ...katurls, ...kurls, ...inne, ...(OD_LASTMOD ? [[ORIGIN + '/odcinki/', OD_LASTMOD]] : []), [ORIGIN + '/oszczednosci/', naj], [ORIGIN + '/moje-rachunki/', naj], [ORIGIN + '/okazje/', dzis], [ORIGIN + '/ceny/', dzis], ...CENY_DZ,   // N214, N215, N227, N330
  ...(RAPORTY.length ? [[ORIGIN + '/raporty/', RAPORTY[0].opublikowano], ...RAPORTY.map(R => [ORIGIN + SRP.adres(R), R.opublikowano])] : []),   // N364
  [ORIGIN + '/jak-liczymy/', JL_LASTMOD || dzis], [ORIGIN + '/dla-mediow/', naj], [ORIGIN + '/o-nas/', ONAS_LASTMOD || dzis],   // N259, N359
  ...ZMIANY.map(Z => { const u = ORIGIN + Z.adres; return [u, (PLYTKI ? null : plikData(Z.plik)) || staraMapa[u] || dzis]; }),   // N239
  ...(IX_LISTA.some(Z => !Z.probny) ? [[ORIGIN + '/indeks/', IX_LISTA.find(Z => !Z.probny).zbudowano], ...IX_LISTA.filter(Z => !Z.probny).map(Z => [`${ORIGIN}/indeks/${Z.miesiac}/`, Z.zbudowano])] : []),   // N266
  ...(TYG_LISTA.some(Z => !Z.probny) ? [[ORIGIN + '/tydzien/', TYG_LISTA.filter(Z => !Z.probny)[0].data]] : []), ...TYG_LISTA.filter(Z => !Z.probny).map(Z => [`${ORIGIN}/tydzien/${Z.data}/`, Z.data]),
  ...(OKOL ? (() => { const lm = (OKOLICA_D && OKOLICA_D.wydanie) || staraMapa[ORIGIN + '/weekend/'] || dzis; return [[ORIGIN + '/weekend/', lm], [ORIGIN + '/weekend/mapa/', lm], ...SW.WOJ.map(([, w]) => [`${ORIGIN}/weekend/${w}/`, lm]), ...(SO.NOWY() ? require('./strony_miasta.js').LISTA.map(m => [`${ORIGIN}/weekend/${m.v}/`, lm]) : [])]; })() : []),   // N399: /w-tygodniu/… ma canonical do /weekend/…, więc nie jest w sitemap
  ...(OKOL ? [] : (() => { const lm = (WEEKEND_D && WEEKEND_D.wydanie && WEEKEND_D.wydanie <= dzis ? WEEKEND_D.wydanie : null) || staraMapa[ORIGIN + '/weekend/'] || dzis; return [[ORIGIN + '/weekend/', lm], [ORIGIN + '/weekend/mapa/', lm], ...SW.WOJ.map(([, w]) => [`${ORIGIN}/weekend/${w}/`, lm])]; })()),
  ...(OKOL ? [] : (() => { const lm = (TYDZIEN_D && TYDZIEN_D.wydanie && TYDZIEN_D.wydanie <= dzis ? TYDZIEN_D.wydanie : null) || staraMapa[ORIGIN + '/w-tygodniu/'] || dzis; return [[ORIGIN + '/w-tygodniu/', lm], ...SW.WOJ.map(([, w]) => [`${ORIGIN}/w-tygodniu/${w}/`, lm])]; })())];   // N339, N375
// N185: wpisy wideo (video sitemap) – tylko OPUBLIKOWANE odcinki (film + data publikacji minęła), przy stronie kalkulatora odcinka
const xml = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
let LICZBA_WIDEO = 0;
const wideoDla = c => ODCINKI.filter(o => o.id === c.id && !o.plan && o.yt && o.pa && Date.parse(o.pa) <= Date.now()).sort((a, b) => a.nr - b.nr).map(o => {
  const mini = fs.existsSync(`img/filmy/${o.nr}.jpg`) ? `${ORIGIN}/img/filmy/${o.nr}.jpg` : null;
  if (!mini) return '';
  LICZBA_WIDEO++;
  return `\n<video:video><video:thumbnail_loc>${mini}</video:thumbnail_loc><video:title>${xml((o.tytul || o.nazwa || c.krot).slice(0, 100))}</video:title><video:description>${xml((`${o.nazwa || o.tytul || c.krot}. ${c.st || ''}.`).slice(0, 2000))}</video:description><video:player_loc>https://www.youtube.com/embed/${o.yt}</video:player_loc><video:publication_date>${new Date(Date.parse(o.pa)).toISOString().slice(0, 19)}+00:00</video:publication_date><video:family_friendly>yes</video:family_friendly></video:video>`;
}).join('');
const wideoPo = {}; KALK.forEach(c => { wideoPo[`${ORIGIN}/kalkulatory/${c.id}/`] = wideoDla(c); });
zapisz('sitemap.xml', `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:video="http://www.google.com/schemas/sitemap-video/1.1">
${urls.map(([u, d]) => `<url><loc>${u}</loc><lastmod>${d}</lastmod>${wideoPo[u] || ''}</url>`).join('\n')}
</urlset>
`);
// N340b: pliki techniczne z SUROWYMI cenami sklepów i paliw (Frisco.pl, delio, autocentrum.pl…) nie są zbiorem danych do pobierania –
// ceny pokazujemy tylko na stronach z nazwą źródła (N330). Strony mają ceny w HTML z budowy; JS-em z /dane/ceny_historia/ wczytuje się tylko wykres.
// NIE blokujemy /dane/indeks/*.csv|.json (nasze wyliczenia, CC BY 4.0, Dataset w JSON-LD) – tylko pełne dane strony indeksu (*-strona.json, z cenami źródeł).
zapisz('robots.txt', `User-agent: *
Allow: /
Disallow: /dane/ceny_historia/
Disallow: /dane/ceny_dzis.json
Disallow: /dane/koszyk_ceny.json
Disallow: /dane/tydzien/
Disallow: /dane/indeks/*-strona.json
Disallow: /dane/raporty/*-strona.json

Sitemap: ${ORIGIN}/sitemap.xml
`);

// N333: /llms.txt – krótki opis strony dla asystentów AI (format llmstxt.org): czym jest strona, jak liczymy, działy z KATEGORIE,
// ceny i indeks z plikami do pobrania, kontakt dla mediów. Bez cen i bez kopii treści – sam spis z odnośnikami; buduje się sam.
{
  const IX_PUB = IX_LISTA.filter(Z => !Z.probny);
  const odm = (n, a, b, c) => n === 1 ? a : (n % 10 >= 2 && n % 10 <= 4 && (n % 100 < 10 || n % 100 >= 20)) ? b : c;
  const katL = window.ILE.KATEGORIE.map(k => { const n = KALK.filter(c => c.cat === window.ILE.KATEGORIE.indexOf(k) || (window.ILE.KATEGORIE[c.cat] || {}).id === k.id).length;
    return `- [${k.nazwa}](${ORIGIN}${katUrl(k)}): ${k.zd}${n ? ` (${n} ${odm(n, 'kalkulator', 'kalkulatory', 'kalkulatorów')})` : ''}`; });
  zapisz('llms.txt', `# Ile Naprawdę (ilenaprawde.pl)

> Darmowe kalkulatory codziennych kosztów w Polsce: prąd, ogrzewanie, auto i paliwo, zakupy, abonamenty, pensja i podatki, świadczenia. Każdy kalkulator podaje wynik w złotych, wzór, źródło i datę cen. Strona nie używa ciasteczek, kalkulatory liczą w przeglądarce. To nie jest porada finansowa.

Ceny w kalkulatorach w większości sprawdza automat u źródła (sklepy internetowe, cenniki firm, taryfy, średnie ceny paliw); nową cenę wpisuje dopiero po zgodnych odczytach. Każda zmiana wzoru albo stałej liczby jest opisana z datą na stronie „Jak liczymy”. Przy każdym kalkulatorze: wzór zwykłym tekstem, przykład z nazwą i źródłem, informacja, kiedy wynik będzie inny.

## Jak liczymy

- [O nas](${ORIGIN}/o-nas/): co znajdziesz na stronie – kalkulatory, rachunki, oszczędności, okazje, ceny, filmy
- [Jak liczymy](${ORIGIN}/jak-liczymy/): skąd są liczby, jak często automat sprawdza ceny, jawne poprawki wzorów, licencja danych
- [Dla mediów](${ORIGIN}/dla-mediow/): jak cytować i wkleić kalkulator na swojej stronie (bez reklam i ciasteczek), kontakt

## Kalkulatory

- [Wszystkie kalkulatory](${ORIGIN}/kalkulatory/)
${katL.join('\n')}
- [Moje rachunki](${ORIGIN}/moje-rachunki/): ile możesz zaoszczędzić na stałych rachunkach
- [Porównywarka abonamentów](${ORIGIN}/abonamenty/): najtańszy abonament na telefon

## Ceny i dane

- [Ceny dziś](${ORIGIN}/ceny/): co potaniało, co podrożało – ceny ze źródłem i datą odczytu
- [Indeks Ile Naprawdę](${ORIGIN}/indeks/): miesięczne zmiany cen w złotych i procentach${IX_PUB.length ? `; pliki CSV i JSON (CC BY 4.0, nasze wyliczenia): ${IX_PUB.map(Z => `${ORIGIN}/dane/indeks/${Z.miesiac}.csv`).join(', ')}` : ''}
- [Tygodnik cen](${ORIGIN}/tydzien/): co niedzielę 5 zmian cen przeliczonych na złotówki
${RAPORTY.map(R => `- [${R.tytul}](${ORIGIN}${SRP.adres(R)}): ranking z oficjalnych cenników; plik CSV (CC BY 4.0, nasze wyliczenia): ${ORIGIN}/dane/raporty/${R.id}.csv\n`).join('')}
## Opcjonalne

- [Oszczędności](${ORIGIN}/oszczednosci/): porady z kwotą roczną liczoną kalkulatorem
- [Okazje](${ORIGIN}/okazje/): oferty sprawdzone u źródła, bez prowizji i linków partnerskich
${OKOL ? `- [W okolicy](${ORIGIN}/weekend/): darmowe i tanie wyjścia oraz atrakcje na dowolny dzień w 16 województwach – ceny, dni i godziny sprawdzone u organizatora\n` : ''}- [Odcinki](${ORIGIN}/odcinki/): krótkie filmy z obliczeniami (YouTube, TikTok, Facebook @ilenaprawde)
`);
}
console.log('Sitemap: ' + urls.length + ' adresów, ' + LICZBA_WIDEO + ' wpisów wideo');
console.log('Wygenerowano ' + wyniki.length + ' plików:\n' + wyniki.join('\n'));
