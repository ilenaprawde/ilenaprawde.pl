// N164: nowy wygląd podstrony kalkulatora. Silnikiem jest dalej app.js (pola, liczenie, link, „Ceny sprawdzone”) z tą samą funkcją c.f z dane.js –
// ten plik ładuje się PRZED app.js, podpina się pod c.f i dokłada: zdanie wyniku, wykres (paski / próg / rozbicie), sumę paragonu, grupy pól, pasek na dole.
(function () {
 'use strict';
 const I = window.ILE, B = document.body;
 window.ILE_BAZA = B.dataset.baza || '';
 const c = I.KALK.find(k => k.id === B.dataset.id);
 if (!c) return;
 c.reset = true;   // „Przywróć domyślne” na wszystkich kalkulatorach (app.js)
 const $ = id => document.getElementById(id);
 const el = (t, cl, tx) => { const e = document.createElement(t); if (cl) e.className = cl; if (tx != null) e.textContent = tx; return e; };
 const num = I.num;
 const ruch = !(window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches);
 const zlc = I.zlc;
 const liczba = s => { const m = /([\d\s ]+(?:,\d+)?)/.exec(String(s)); return m ? num(m[1].replace(/[\s ]/g, '')) : NaN; };

 // ---- próg (skala z zaznaczonym progiem i „Ty: …”) – tylko tam, gdzie jest próg i Twoja wartość ----
 const PROG = {
  g12: { re: /^G12 opłaca się od/, ty: v => v.pr, j: '%', opis: 'prądu w tańszych godzinach', lepiej: 'wyzej', tak: 'G12 się opłaca', nie: 'G12 się nie opłaca', max: () => 100 },
  'allegro-smart': { re: /^Roczny zwraca się od paczki/, ty: v => v.n, j: n => ' ' + (n === 1 ? 'paczka' : n % 10 >= 2 && n % 10 <= 4 && (n % 100 < 12 || n % 100 > 14) ? 'paczki' : 'paczek'), jp: '. paczki w roku', opis: 'paczek w roku', lepiej: 'wyzej', tak: 'Smart! roczny się zwraca', nie: 'Smart! roczny się nie zwraca' },
  opony: { re: /^Koszty równe przy/, ty: v => v.km, j: ' km', opis: 'km rocznie', lepiej: 'nizej', tak: 'całoroczne tańsze', nie: 'dwa komplety tańsze' }
 };
 // ---- dopisek pod zdaniem (r.pod): zostaje tylko, gdy dodaje coś nowego; null = usuń, funkcja = przytnij ----
 const POD = {
  dostawa: () => null,
  pizza: () => null,                                                          // N171: „Ceny z przykładowego lokalu… Wpisz swoje.” = linijka „Przykład”                                                        // „Przepłacasz 24,01 zł.” = zdanie
  'allegro-smart': () => null,                                                // „Roczny Smart zwraca się przy 6. paczce” = wykres progu
  g12: t => t.replace(/\s*Opłaca się od[^.]*\.\s*$/, ''),              // próg jest na wykresie; „bo …” zostaje
  podroz: t => t.replace(/^Dla .*?najtaniej jest:[^.]*\.\s*/, ''),     // kto najtańszy = zdanie; zostają zastrzeżenia
  'promocja-start': () => null                                                // N225: „Zapomnisz o 1 miesiąc?…” = to samo co druga linijka („Anuluj przed końcem promocji…”); prosty, pozytywny przekaz (N207c)
 };
 const BEZ_OP = { g12: 1, 'allegro-smart': 1, opony: 1 };                      // ramka progu = to samo co wykres progu
 // ---- jedna liczba: rozbicie dziennie / miesięcznie / rocznie (koszty roczne) ----
 const ROZBICIE = /^(ROCZNIE|ZA SEZON)$/;

 const f0 = c.f0 = c.f; let ost = null, czeka = false;
 c.f = function (v) { const r = f0.apply(this, arguments); ost = { r, v }; if (!czeka) { czeka = true; Promise.resolve().then(() => { czeka = false; rysuj(ost.r, ost.v); }); } return r; };

 let gotowe = !ruch, pokazane = 0, anim = 0, pierwszy = true;
 function odlicz(cel, txt) {
  const kw = $('kw'); if (!kw) return;
  cancelAnimationFrame(anim);
  if (txt != null) { kw.textContent = txt; pokazane = 0; return; }
  if (!gotowe) { kw.textContent = zlc(0); return; }
  const od = pierwszy ? 0 : pokazane, t0 = performance.now(), T = pierwszy ? 900 : 300; pierwszy = false;
  if (!ruch || od === cel) { pokazane = cel; kw.textContent = zlc(cel); return; }
  const krok = t => { const p = Math.min(1, (t - t0) / T), e = 1 - Math.pow(1 - p, 3); pokazane = od + (cel - od) * e; kw.textContent = zlc(pokazane); if (p < 1) anim = requestAnimationFrame(krok); else pokazane = cel; };
  anim = requestAnimationFrame(krok);
 }

 // N226: nie przepisuj tekstu, który już jest w HTML z budowy – ponowne wstawienie tego samego akapitu przeglądarka liczy jako
 // nowe „największe malowanie” (LCP) dopiero po wczytaniu skryptów
 const ust = (e, t) => { if (e && e.textContent !== t) e.textContent = t; };
 function rysuj(r, v) {
  document.querySelectorAll('[data-gdy]:not(.f)').forEach(e => { e.hidden = !I.widoczne({ gdy: e.dataset.gdy }, v); });   // N404: zdania tylko dla wybranego paliwa („Kiedy wynik będzie inny”)
  // zdanie
  // N287: wynik bez sensu (dzielenie przez 0 → ∞ / NaN) – zamiast „NaN zł” prosta prośba o sprawdzenie liczb
  const zly = (typeof r.sv === 'number' && !isFinite(r.sv)) || /NaN|Infinity|∞/.test(JSON.stringify(r.l || []) + (r.svt || ''));
  const z = zly ? { a: 'Nie da się policzyć – sprawdź, czy nie ma 0 tam, gdzie musi być więcej.', k: null, b: '', p: '' } : I.zdanie(c, r, v);
  const zd = $('zd'), kw = $('kw');
  ust($('za'), z.a); ust($('zb'), z.b); ust($('zp'), z.p || ''); $('zp').hidden = !z.p;
  kw.className = 'kw' + (z.kol ? ' k-' + z.kol : '');
  kw.hidden = z.k == null;
  if (typeof z.k === 'number') odlicz(Math.abs(z.k)); else if (z.k != null) odlicz(0, String(z.k));
  zd.classList.toggle('bez', z.k == null);
  // pasek na dole
  const lk = $('lk-k'); if (lk) { lk.textContent = (typeof z.k === 'number' ? zlc(z.k) : (z.k || '')) + (z.b ? ' ' + z.b : ''); lk.className = z.kol === 'red' ? 'drozej' : ''; }
  // wykres
  const W = $('wyk'); W.innerHTML = ''; let jest = false;
  const P = I.wykres(c, r);   // N403: słupki liczy dane.js (te same kwoty co wynik – test_wykres.js)
  if (P.length >= 2) {
   jest = true;
   const mx = Math.max(...P.map(x => x.v)), mn = Math.min(...P.map(x => x.v));
   P.forEach(x => {
    const okr = / rocznie$|: koszt w roku$|na rok$/.test(x.a) ? ' rocznie' : / miesięcznie$/.test(x.a) ? ' miesięcznie' : '';   // N291: bez „zł / rok”
    const n = x.a.replace(/ rocznie$/, '').replace(/ miesięcznie$/, '').replace(/\s*:\s*$/, '');   // N289: bez wiszącego dwukropka („Wejściówki”, „Na osobę”, „Własny plan”); wiersze rachunku i sl bez zmian
    const d = el('div', 'pasek' + (P.length > 1 && x.v === mn ? ' min' : P.length > 1 && x.v === mx ? ' max' : ''));
    const op = el('div', 'op'), s = el('span', null, n);
    if (x.v === mn && mn !== mx) s.appendChild(el('span', 'znak', 'najtaniej')); else if (x.v === mx && mn !== mx) s.appendChild(el('span', 'znak', 'najdrożej'));
    op.appendChild(s); op.appendChild(el('b', null, zlc(x.v) + okr)); d.appendChild(op);
    const t = el('div', 'tor'), w = el('div', 'wyp'); w.dataset.cel = mx > 0 ? Math.max(1.5, x.v / mx * 100) : 0; w.style.width = (gotowe ? w.dataset.cel : 0) + '%'; t.appendChild(w); d.appendChild(t); if (x.o) d.appendChild(el('p', 'pop', x.o)); W.appendChild(d);
   });
  }
  const pr = PROG[c.id];
  if (pr) {
   const w = r.l.find(([a]) => pr.re.test(a)), p = w ? liczba(w[1]) : NaN, ty = pr.ty(v);
   if (p > 0 && ty >= 0) {
    jest = true;
    const max = pr.max ? pr.max() : Math.max(p, ty) * 1.4, ok = pr.lepiej === 'wyzej' ? ty >= p : ty <= p;
    const box = el('div', 'prog'), sk = el('div', 'skala'), pos = x => Math.max(0, Math.min(100, x / max * 100));
    const strefa = el('div', 'strefa'); if (pr.lepiej === 'wyzej') { strefa.style.left = pos(p) + '%'; strefa.style.right = '0'; } else { strefa.style.left = '0'; strefa.style.width = pos(p) + '%'; }
    sk.appendChild(strefa);
    const mp = el('div', 'mprog'); mp.style.left = pos(p) + '%'; mp.appendChild(el('span', null, 'opłaca się ' + (pr.lepiej === 'wyzej' ? 'od ' : 'do ') + w[1].replace(/^ok\. /, '') + (pr.jp || ''))); sk.appendChild(mp);
    const mt = el('div', 'mty' + (ok ? ' m-ok' : ' m-nie')); mt.style.left = pos(ty) + '%'; mt.appendChild(el('span', null, 'Ty: ' + ty.toLocaleString('pl-PL', { maximumFractionDigits: 1 }) + (typeof pr.j === 'function' ? pr.j(ty) : pr.j)));   // N287: „10 000 km”, „1 paczka / 2 paczki / 12 paczek”
    sk.appendChild(mt);   // N403: ta linijka trafiła kiedyś do komentarza powyżej i znacznika „Ty: …” nie było (pilnuje test_wykres.js)
    [mp, mt].forEach(e => { e.firstChild.style.transform = `translateX(-${e.style.left})`; });   // podpisy zawsze w szerokości paska, nie za krawędzią ekranu (N402, N403)
    box.appendChild(el('p', 'ptyt', ok ? '✓ ' + pr.tak : '✗ ' + pr.nie));   // N287: bez dopisku w nawiasie („(km rocznie)”) – skala mówi to sama
    box.appendChild(sk); W.appendChild(box);
   }
  }
  if (!jest && ROZBICIE.test(r.sk || '') && r.sv > 0 && !(c.wst && c.wst.bezRoku)) {   // N415: film o jednym wiadrze wody – „rocznie” nie ma sensu
   jest = true;
   const g = el('div', 'rozb');
   // N408: dzień i miesiąc z wierszy rachunku, gdy są (dojazd: dzień jazdy, nie rok ÷ 365; farelka i koc: miesiąc grzania, kwota za sezon)
   const wR = re => { const w = r.l.find(([a]) => re.test(a)), x = w ? liczba(w[1]) : NaN; return isFinite(x) ? x : null; }, dzR = wR(/^(Dziennie|Jedna noc)$/), miR = wR(/^(Miesięcznie|Miesiąc nocy)$/);
   [[c.id === 'dojazd' ? 'za dzień jazdy' : c.id === 'koc-elektryczny' ? 'jedna noc' : 'dziennie', dzR != null ? dzR : r.sv / 365], ['miesięcznie', miR != null ? miR : r.sv / 12], [r.sez ? 'za sezon' : 'rocznie', r.sv]].forEach(([n, x]) => { const t = el('div', 'kaf'); t.appendChild(el('b', null, x < 10 ? x.toLocaleString('pl-PL', { minimumFractionDigits: 2, maximumFractionDigits: 2 }) + ' zł' : zlc(x))); t.appendChild(el('span', null, n)); g.appendChild(t); });
   W.appendChild(g);
  }
  W.hidden = !jest;
  // dopisek i ramka progu
  const sp = $('spod');
  if (sp && POD[c.id] && z && z.a) { const t = POD[c.id](r.pod || ''); if (!t) sp.hidden = true; else { sp.hidden = false; sp.textContent = t; } }
  const opb = $('op'); if (opb && BEZ_OP[c.id] && W.querySelector('.prog')) opb.hidden = true;
  // N171: linijka „Przykład: … (źródło, data). Wpisz swoje.” – po zmianie pól przez użytkownika „Twoje liczby.”
  const pz = $('przyk');
  if (pz && c.prz) {
   const W = c.wst, baza = x => W && W.set[x.id] != null ? W.set[x.id] : x.v;   // N393: wstawiony przykład = nowy punkt odniesienia
   const zm = c.in.some(x => { const e = $('f_' + x.id); if (!e) return false; const d = baza(x); return x.chk ? (e.checked ? '1' : '0') !== d : x.opt ? e.value !== String(d) : x.txt ? e.value.trim() !== d : !(e.value.trim() === String(d).trim() || num(e.value) === num(d)); });
   const pa = $('przyk-a'), al = pa && !pa.hidden;   // N393: „… Wpisz swoje albo wybierz inny przykład ↓”
   // N404: samo inne paliwo = przykład dla tego paliwa (nie „Twoje liczby”); liczby z adresu filmu = „Liczby z filmu #N.”
   const F = I.film, rozne = (x, d) => { const e = $('f_' + x.id); return e && !(x.chk ? (e.checked ? '1' : '0') === String(d) : num(e.value) === num(d) || e.value.trim() === String(d).trim()); };
   const pal = c.prz.war && $('f_pal') ? $('f_pal').value : '', samoPal = zm && c.prz.war && c.prz.war.pal[pal] && c.in.every(x => x.id === 'pal' || !rozne(x, x.v));
   const zFilmu = zm && F && c.in.every(x => !rozne(x, x.id in F.params ? F.params[x.id] : x.v));
   ust($('przyk-t') || pz, samoPal ? I.przykladTekst(c, pal) + ' Wpisz swoje.' : I.od && c.in.every(x => !rozne(x, x.id in I.od ? I.od[x.id] : baza(x))) ? 'Liczby z wysłanego linku' + (al ? ' – albo' : '.') : zFilmu ? 'Liczby z filmu #' + F.nr + (al ? ' – albo' : '.') : zm ? (al ? 'Twoje liczby – albo' : 'Twoje liczby.') : (W ? W.prz : I.przykladTekst(c)) + (al ? ' Wpisz swoje albo' : ' Wpisz swoje.'));
   pz.classList.toggle('twoje', zm && !samoPal && !zFilmu);
  }
  // suma paragonu
  const ps = $('psuma'); if (ps) { ps.innerHTML = ''; ps.appendChild(el('span', 'l', r.sk || '')); ps.appendChild(el('span', 'fill')); ps.appendChild(el('span', 'r', r.svt || r.sv != null ? I.svtL(r) : '')); }
 }

 // ---- start animacji: strona widoczna (nie prerender) i wynik na ekranie; po intro ----
 function start() {
  if (gotowe) return; gotowe = true;
  document.querySelectorAll('#wyk .wyp').forEach(w => { w.style.transition = 'width .9s cubic-bezier(.2,.8,.2,1)'; });
  requestAnimationFrame(() => requestAnimationFrame(() => {
   document.querySelectorAll('#wyk .wyp').forEach(w => { w.style.width = w.dataset.cel + '%'; });
   if (ost) rysuj(ost.r, ost.v);
   setTimeout(() => document.querySelectorAll('#wyk .wyp').forEach(w => { w.style.transition = ''; }), 1000);
  }));
 }
 let widac = false;
 const sprobuj = () => { if (!gotowe && widac && !document.prerendering && document.visibilityState === 'visible' && !document.getElementById('intro')) start(); };
 document.addEventListener('visibilitychange', sprobuj); document.addEventListener('prerenderingchange', sprobuj); window.addEventListener('pageshow', sprobuj); document.addEventListener('intro-koniec', sprobuj);
 document.addEventListener('input', () => { if (!gotowe) { gotowe = true; } }, true);

 document.addEventListener('DOMContentLoaded', () => {
  // odcinki: oficjalna ikona YouTube + „Odc. #N” = jeden link do filmu (nowa karta); zapowiedzi bez linku
  const kt = $('ktag');
  if (kt) {
   const eps0 = I.ODCINKI.filter(o => o.id === c.id && !o.plan && !o.href).sort((a, b) => a.nr - b.nr);
   // N226: znaczniki są już w HTML z budowy (data-sig) – przerysuj tylko, gdy stan jest inny (np. minęła godzina publikacji); bez przesuwania układu
   const pub = o => !!(o.yt && o.pa && Date.now() >= Date.parse(o.pa));
   const eps = eps0.filter(pub);   // N408: tylko opublikowane (jak w budowie)
   const sig = eps.map(o => o.nr + (pub(o) ? 'y' : 'w')).join(',');
   if (kt.dataset.sig !== sig) { kt.innerHTML = ''; kt.dataset.sig = sig;
   eps.forEach(o => {
    if (pub(o)) {
     const a = el('a', 'ytl'); a.href = 'https://youtube.com/shorts/' + o.yt; a.target = '_blank'; a.rel = 'noopener';
     a.setAttribute('aria-label', 'Odcinek #' + o.nr + ' na YouTube (nowa karta)');
     const im = el('img'); im.src = '/img/youtube.svg'; im.alt = ''; im.width = 24; im.height = 17; a.appendChild(im); a.appendChild(el('span', null, 'Odc. #' + o.nr)); kt.appendChild(a);
    }
   }); }
   kt.hidden = !eps.length;
  }
  // grupy pól: kolejne pola z tą samą nazwą przed „: ” w jednej ramce (np. „Pyszne / Glovo: …”)
  const cf = $('cf');
  if (cf) [cf, cf.querySelector('.zaaw-in')].filter(Boolean).forEach(kont => {   // N225: tak samo w zwiniętych „Ustawieniach zaawansowanych”
   const pola = [...kont.children].filter(d => d.classList.contains('f'));
   let i = 0;
   while (i < pola.length) {
    const nm = d => { const s = d.querySelector('label > span'); const t = s ? s.textContent : ''; const k = t.indexOf(': '); return k > 0 ? t.slice(0, k) : null; };
    const g = nm(pola[i]); let j = i + 1;
    while (j < pola.length && g && nm(pola[j]) === g) j++;
    if (g && j - i >= 2) {
     const fs = el('div', 'grupa'); fs.appendChild(el('h3', null, g)); pola[i].before(fs);
     for (let k = i; k < j; k++) { const s = pola[k].querySelector('label > span'); s.textContent = s.textContent.slice(g.length + 2).replace(/^./, m => m.toUpperCase()); fs.appendChild(pola[k]); }
    }
    i = j;
   }
  });
  // pasek na dole: gdy wynik poza ekranem (liczone przy przewijaniu)
  const lepki = $('lepki'), wy = $('wynik');
  function lep() { const r = wy.getBoundingClientRect(), h = window.visualViewport ? visualViewport.height : innerHeight, poza = r.bottom < 0 || r.top > h; if (lepki) lepki.classList.toggle('wid', poza); if (!poza && !widac) { widac = true; sprobuj(); } }
  addEventListener('scroll', lep, { passive: true }); addEventListener('resize', lep);
  if (window.visualViewport) visualViewport.addEventListener('resize', lep);
  if ('IntersectionObserver' in window) new IntersectionObserver(lep).observe(wy);
  lep();
 });
})();
