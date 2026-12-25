// Ile Naprawdę – N397: nowy układ kalkulatora w przeglądarce (dane: uklad_dane.js → <script id="uk-d">). Ładuje się PO nowy.js i PRZED app.js:
// app.js dalej tworzy pola i liczy (te same id, te same wzory), a ten plik ustawia gotowe pola w wiersze z ikonami, wpisuje wyniki opcji
// i ogłasza wynik czytnikom. Ten sam plik w Node (zbuduj.js) robi wiersze do HTML z budowy – strona nie skacze przy wczytywaniu.
(function (G) {
 'use strict';
 const esc = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
 // „Cena paczki (średnia cena wg MF, 20 sztuk)” → ['Cena paczki', 'średnia cena wg MF, 20 sztuk']
 const podziel = t => {
  const m = /^(.+?)(?: – | \()(.+)$/.exec(t); if (!m) return [t, ''];
  let r = m[2]; if (t.slice(m[1].length, m[1].length + 2) === ' (') r = r.replace(')', ''); return [m[1], r.trim()];
 };
 // U.d = dopisek z jednostką dokładany do etykiety z dane.js (etykietę z ceną zmienia automat, więc nie zastępujemy jej krótką nazwą)
 const nazwa = (U, x, t) => { if (t === x.l && U.n && U.n[x.id]) return U.n[x.id]; const [a, b] = podziel(t), d = (U.d || {})[x.id]; return [a, [b, d].filter(Boolean).join(' · ')]; };
 // N402: pole do wpisania przed przyciskami – gdy pierwsze są same przyciski, liczba do wpisania schodziła poza pierwszy ekran telefonu
 const kolejnosc = (A, U) => { if (U.pal) return A; const i = A.findIndex(x => !x.opt && !x.chk); return i > 0 && A.slice(0, i).every(x => x.opt) ? [A[i], ...A.slice(0, i), ...A.slice(i + 1)] : A; };
 // wyniki opcji z wierszy rachunku (r.l) – te same kwoty i to samo zaokrąglenie co na wykresie obecnej strony
 const wyniki = (I, U, r) => {
  const W = U.op.map(o => { const l = r.l.find(([a]) => a.indexOf(o.w + ' ') === 0), m = l && /(\d[\d\s\u00a0]*(?:,\d+)?)\s*zł/.exec(String(l[1])); return m ? I.num(m[1].replace(/[\s\u00a0]/g, '')) : NaN; });
  const ok = W.filter(x => isFinite(x)), mn = Math.min(...ok), mx = Math.max(...ok);
  return W.map(x => ({ t: isFinite(x) ? I.zlc(x) : 'brak ceny', min: ok.length > 1 && mn !== mx && x === mn }));
 };
 const zawijaj = x => (x.opt ? ' uk-opt' : x.chk ? ' uk-chk' : '');

 if (typeof module === 'object' && module.exports) {   // ---------- Node: HTML wierszy z budowy ----------
  // kolejność pól: wspólne → opcje → reszta zaawansowanych; układ i wysokości jak po uruchomieniu JS (test_uklad.js)
  const PJ = require('./pola.js');
  const html = (I, c, U, ikona, PI = {}) => {   // PI = „i” przy cenach z automatu (N404)
   const { v, r } = I.licz(c), OP = (U.op || []).map(o => o.p), Z = (c.zaaw || []).filter(id => !OP.includes(id));
   const ik = n => `<span class="uk-i">${ikona(n)}</span>`, et = (n, p) => `<span class="uk-l">${esc(n)}${p ? `<small>${esc(p)}</small>` : ''}</span>`;
   const pole = (x, u) => `<div class="fw"><input id="f_${x.id}" readonly inputmode="decimal" value="${esc(x.v)}">${u ? `<span>${esc(u)}</span>` : ''}</div>`;
   const w = x => {
    const [n, p] = nazwa(U, x, x.l), L = `<label for="f_${x.id}">${et(n, p)}</label>`, h = x.h ? `<p class="small fh">${esc(x.h)}</p>` : '';
    return `<div class="f uk-w${zawijaj(x)}${PI[x.id] ? ' ma-i' : ''}">${ik((U.ik || {})[x.id] || 'pencil')}${L}${x.opt ? `<div class="kchips${x.duze ? ' duze' : ''}${x.k2 ? ' k2' : ''}${x.k3 ? ' k3' : ''}">${x.opt.map(([l, val, pod]) => `<button type="button" class="chip" aria-pressed="${String(val) === String(x.v)}">${esc(l)}${pod ? `<small>${esc(pod)}</small>` : ''}</button>`).join('')}</div>`
     : x.chk ? `<div class="fw"><input id="f_${x.id}" type="checkbox"${x.v === '1' ? ' checked' : ''}></div>` : pole(x, (U.u || {})[x.id] || x.u)}${PI[x.id] ? PJ.html(x.id, PI[x.id].t, n) : ''}${h}</div>`;
   };
   const wid = x => I.widoczne(x, v), A = c.in.filter(x => !OP.includes(x.id) && !Z.includes(x.id) && wid(x));
   let H = `<div class="uk-gr">${U.dom ? `<h3 class="uk-h">${esc(U.dom)}</h3>` : ''}${kolejnosc(A, U).map(w).join('')}</div>`;
   if (U.op) { const W = wyniki(I, U, r);
    H += `<div class="uk-gr uk-ops"><p class="uk-h uk-kol" aria-hidden="true"><span></span><span>${esc(U.kol[0])}</span><span>${esc(U.kol[1])}</span></p>${U.op.map((o, i) => { const x = c.in.find(y => y.id === o.p);
     return `<div class="f uk-w uk-op${W[i].min ? ' min' : ''}${PI[x.id] ? ' ma-i' : ''}">${ik(o.ik)}<label for="f_${x.id}">${et(o.n, o.pod)}</label>${pole(x, o.u)}${PI[x.id] ? PJ.html(x.id, PI[x.id].t, o.n) : ''}<span class="uk-r"><b>${esc(W[i].t)}</b>${W[i].min ? '<small>✓ najtaniej</small>' : ''}</span></div>`; }).join('')}${U.uw ? `<p class="uk-uw">${esc(U.uw)}</p>` : ''}</div>`; }
   if (Z.length) H += `<details class="zaaw" id="zaaw"><summary>${esc(U.zaawT || c.zaawT || 'Ustawienia zaawansowane')}</summary></details>`;
   return H;
  };
  const dane = (c, U, ikona) => { const I = {}; [...c.in.map(x => (U.ik || {})[x.id] || 'pencil'), ...(U.op || []).map(o => o.ik)].forEach(n => { I[n] = ikona(n); }); 
   const Z = {}, { zostaje } = require('./uklad_dane.js'); c.in.forEach(x => { if (x.opt || x.chk || x.txt) return; const o = (U.op || []).find(y => y.p === x.id), t = zostaje(o ? o.pod : nazwa(U, x, x.l)[1], U, x.id); if (t) Z[x.id] = t; });   // N404: dopisek, który zostaje przy własnej liczbie
   return JSON.stringify(Object.assign({}, U, { z: Z, svg: I })).replace(/</g, '\\u003c'); };
  module.exports = { html, dane, podziel };
  return;
 }

 // ---------- przeglądarka ----------
 const I = G.ILE, dd = document.getElementById('uk-d'), c = dd && I.KALK.find(k => k.id === document.body.dataset.id); if (!c) return;
 const U = JSON.parse(dd.textContent), $ = id => document.getElementById(id);
 const el = (t, cl, tx) => { const e = document.createElement(t); if (cl) e.className = cl; if (tx != null) e.textContent = tx; return e; };
 const ikonaEl = n => { const s = el('span', 'uk-i'); s.innerHTML = U.svg[n] || ''; return s; };
 const OP = (U.op || []).map(o => o.p), X = id => c.in.find(x => x.id === id), F = id => { const e = $('f_' + id); return e && e.closest('.f'); };
 let gotowe = false, wOp = [], ost = null, zegar = 0;

 // etykieta: oryginalny <span> zostaje (app.js podmienia w nim nazwę po „Wstaw”), ale ukryty; widoczna jest krótka nazwa + dopisek
 function etykiety() {
  moje();
  c.in.forEach(x => {
   const d = F(x.id); if (!d) return; const lb = d.querySelector('label'), s = lb.querySelector('span:not(.uk-l)'), o = (U.op || []).find(z => z.p === x.id);
   let w = lb.querySelector('.uk-l'); if (!w) { w = el('span', 'uk-l'); lb.appendChild(w); s.hidden = true; }
   const st = d.dataset.st || '', [n, p0] = o ? [o.n, o.pod] : nazwa(U, x, s.textContent), z = st ? (U.z || {})[x.id] || '' : p0, p = z || (st ? napis(x, st) : ''), sig = n + '|' + p + '|' + st; if (w.dataset.s === sig) return;
   w.dataset.s = sig; w.textContent = n; if (p) w.appendChild(el('small', st && !z ? 'uk-tw' : null, p)); if (st && z) w.appendChild(el('span', 'sr', ' – ' + napis(x, st)));
  });
 }
 // ---------- N404: pole zmienione przez człowieka („Twoja cena” / „Twoja liczba”) i powrót tego jednego pola ----------
 // stan pola: '' = domyślne (albo z „Wstaw”), 'moja' = wpisane przez człowieka, 'film' = liczba z adresu filmu (I.film, app.js)
 const taSama = (a, b) => String(a).trim() === String(b).trim() || I.num(a) === I.num(b), KAT = (I.KATEGORIE[c.cat] || {}).id;
 const cena = x => /zł/.test(x.u || '') && !/^(pensja|swiadczenia)/.test(KAT) && (/(^|[^\p{L}])cena/iu.test(x.l) || !/koszt|rachun|zapłaci|wydaj|parkow|kupujesz|koszyk|opłat/i.test(x.l));
 const napis = (x, st) => st === 'od' ? (cena(x) ? 'cena' : 'liczba') + ' z wysłanego linku' : st === 'film' ? (cena(x) ? 'cena' : 'liczba') + ' z filmu #' + I.film.nr : cena(x) ? 'Twoja cena' : 'Twoja liczba';
 const baza = x => c.wst && c.wst.set[x.id] != null ? c.wst.set[x.id] : String(x.v);
 function moje() {
  if (!gotowe) return;
  c.in.forEach(x => {
   const e = $('f_' + x.id), d = F(x.id); if (!d || x.opt || x.chk || x.txt) return; const w = e.value.trim(), pisze = document.activeElement === e, b = baza(x), byl = d.dataset.st || '';
   if (!w && pisze) return;   // puste pole w trakcie pisania: wygląd zostaje, nic nie miga
   const st = taSama(w, b) ? '' : I.film && x.id in I.film.params && taSama(w, I.film.params[x.id]) ? 'film' : I.od && x.id in I.od && taSama(w, I.od[x.id]) ? 'od' : 'moja', lb = d.querySelector('label'); let mo = d.querySelector('.uk-mo');
   if (st && !byl && !lb.style.minHeight) lb.style.minHeight = lb.getBoundingClientRect().height + 'px';   // krótszy dopisek nie przesuwa pola pod palcem
   d.dataset.st = st; d.classList.toggle('uk-moje', st === 'moja'); d.classList.toggle('uk-film', st === 'film');
   if (!st) { if (mo) { mo.classList.add('uk-cicho'); if (!pisze) mo.remove(); } if (!pisze) lb.style.minHeight = ''; return; }   // wpisana znów domyślna: miejsce po przycisku znika dopiero po wyjściu z pola
   if (!mo) { mo = el('div', 'uk-mo'); mo.appendChild(el('span', 'uk-tw')); const k = el('button', 'uk-cof'); k.type = 'button'; mo.appendChild(k); d.appendChild(mo);
    k.addEventListener('click', ev => { ev.stopPropagation(); e.value = baza(x); e.dispatchEvent(new Event('input', { bubbles: true })); etykiety(); if (ev.detail === 0) e.focus(); }); }   // z klawiatury kursor wraca do pola; dotyk nie otwiera klawiatury telefonu
   mo.classList.remove('uk-cicho'); const oo = (U.op || []).find(o => o.p === x.id), u = oo ? oo.u : (U.u || {})[x.id] || x.u || '', ile = b === '' ? '' : b.replace(/^\d{5,}$/, m => m.replace(/\B(?=(\d{3})+$)/g, '\u00a0')) + (u ? (/^%/.test(u) ? '' : '\u00a0') + u : ''), k = mo.lastChild, dzis = st === 'film' && G.ILE_POLA && G.ILE_POLA.T[x.id];
   const t = ile ? (dzis ? 'Dzisiejsza cena: ' : 'Wróć do ') + ile : 'Wyczyść'; if (k.dataset.t !== t) { k.dataset.t = t; k.textContent = ''; const s = el('span', null, '↺ '); s.setAttribute('aria-hidden', 'true'); k.appendChild(s); k.appendChild(document.createTextNode(t)); k.setAttribute('aria-label', t + ' – ' + (oo ? oo.n : nazwa(U, x, x.l)[0])); }
   const z = (U.z || {})[x.id] ? napis(x, st) : ''; if (mo.firstChild.textContent !== z) mo.firstChild.textContent = z; mo.firstChild.hidden = !z;
  });
 }
 function wiersz(d, ik, x) { d.classList.add('uk-w'); if (x.opt) d.classList.add('uk-opt'); if (x.chk) d.classList.add('uk-chk'); d.insertBefore(ikonaEl(ik), d.firstChild);
  const u = (U.u || {})[x.id], w = d.querySelector('.fw'); if (u) { if (w.querySelector('span')) w.querySelector('span').textContent = u; else w.appendChild(el('span', null, u)); } }
 function zbuduj() {
  if (gotowe) return; const cf = $('cf'); if (!cf || !cf.querySelector('.f')) return; gotowe = true;
  const za = $('zaaw'), gr = el('div', 'uk-gr'); if (U.dom) gr.appendChild(el('h3', 'uk-h', U.dom));
  const R = c.in.filter(x => !OP.includes(x.id)), wZa = x => za && za.contains(F(x.id));
  R.forEach(x => wiersz(F(x.id), (U.ik || {})[x.id] || 'pencil', x)); kolejnosc(R.filter(x => !wZa(x)), U).forEach(x => gr.appendChild(F(x.id)));
  cf.insertBefore(gr, cf.firstChild);
  if (U.op) {
   const g = el('div', 'uk-gr uk-ops'), k = el('p', 'uk-h uk-kol'); k.setAttribute('aria-hidden', 'true'); ['', ...U.kol].forEach(t => k.appendChild(el('span', null, t))); g.appendChild(k);
   wOp = U.op.map(o => { const d = F(o.p); d.classList.add('uk-op'); wiersz(d, o.ik, X(o.p)); const h = d.querySelector('.fh'); if (h) h.remove();   // wskazówki opcji = jedno zdanie pod listą (U.uw)
    const u = d.querySelector('.fw span'); if (u) u.textContent = o.u; const r = el('span', 'uk-r'); d.appendChild(r); g.appendChild(d); return { d, r }; });
   if (U.uw) g.appendChild(el('p', 'uk-uw', U.uw));
   gr.after(g);
  }
  if (za) {
   if (U.zaawT) za.querySelector('summary').textContent = U.zaawT;
   za.open = za.open && c.zaaw.some(id => { const e = $('f_' + id); return !OP.includes(id) && e && (e.type === 'checkbox' ? (e.checked ? '1' : '0') !== X(id).v : X(id).opt ? e.value !== String(X(id).v) : e.value.trim() !== String(X(id).v).trim() && I.num(e.value) !== I.num(X(id).v)); });
  }
  if (G.ILE_POLA) G.ILE_POLA.dodaj();   // N404: „i” przy cenach z automatu – przed mierzeniem szerokości
  etykiety(); if (za) za.addEventListener('toggle', ciasno); cf.addEventListener('focusout', () => setTimeout(etykiety, 350));
  // dotknięcie pola zaznacza całą starą liczbę; Enter / „Gotowe” chowa klawiaturę; dotknięcie jednostki = dotknięcie pola
  cf.addEventListener('focusin', ev => { const e = ev.target; if (!e.matches('input[inputmode]')) return; const w = e.value; e.select(); setTimeout(() => { if (document.activeElement === e && e.value === w) { try { e.setSelectionRange(0, e.value.length); } catch (x) { e.select(); } } }, 0); });
  cf.querySelectorAll('input[inputmode]').forEach(e => e.setAttribute('enterkeyhint', 'done'));
  cf.addEventListener('keydown', ev => { if (ev.key === 'Enter' && ev.target.matches('input[inputmode]')) ev.target.blur(); });
  cf.addEventListener('click', ev => { const w = ev.target.closest('.fw'); if (w && ev.target.tagName !== 'INPUT') { const e = w.querySelector('input'); if (e.type !== 'checkbox') e.focus(); } });
  ciasno(); addEventListener('resize', ciasno); if (document.fonts && document.fonts.ready) document.fonts.ready.then(ciasno);
  cf.addEventListener('input', stan); cf.addEventListener('click', () => setTimeout(stan, 0)); cf.addEventListener('change', stan);
 }
 // mało miejsca (wąski telefon, powiększona czcionka): słowo etykiety albo liczba się nie mieści → pole schodzi pod nazwę. Nie w trakcie pisania.
 let szer = 0;
 function ciasno(ev) {
  if (ev && ev.type === 'resize' && innerWidth === szer && document.activeElement && document.activeElement.matches('#cf input')) return; szer = innerWidth; document.querySelectorAll('#cf label[style]').forEach(l => { l.style.minHeight = ''; });   // klawiatura zmienia tylko wysokość
  document.querySelectorAll('#cf .uk-gr, #cf .zaaw-in').forEach(g => { g.classList.remove('uk-wask');
   if ([...g.querySelectorAll('.uk-w > label, .fw input[inputmode]')].some(e => e.offsetParent && e.scrollWidth > e.clientWidth + 1)) g.classList.add('uk-wask'); });
  dlugie();
 }
 // N402: bardzo długa liczba (12345,67 kWh) – pole tego jednego wiersza robi się szersze, a gdy i to za mało, schodzi pod nazwę; działa też w trakcie pisania
 function dlugie() {
  document.querySelectorAll('#cf .uk-w:not(.uk-op) > .fw input[inputmode]').forEach(e => { const w = e.closest('.uk-w'), za = () => e.scrollWidth > e.clientWidth + 1;
   w.classList.remove('uk-dl', 'uk-dl2'); if (!e.offsetParent || !za()) return; w.classList.add('uk-dl'); const lb = w.querySelector('label'); if (za() || lb.scrollWidth > lb.clientWidth + 1) w.classList.replace('uk-dl', 'uk-dl2'); });
 }
 // puste pole albo zły wpis: wynik nie udaje aktualnego – jest prośba o liczbę, złe pole ma czerwoną ramkę
 function stan() {
  etykiety(); dlugie(); const zle = !$('cerr').hidden; document.body.classList.toggle('uk-zle', zle);
  c.in.forEach(x => { const e = $('f_' + x.id); if (!e || x.chk || x.opt || x.txt) return; const t = e.value.trim(), b = zle && !F(x.id).hidden && !(I.num(t) >= 0) && !(x.opc && !t); if (b) { e.setAttribute('aria-invalid', 'true'); e.setAttribute('aria-describedby', 'cerr'); } else { e.removeAttribute('aria-invalid'); e.removeAttribute('aria-describedby'); } });
  if (zle) { wOp.forEach(({ d, r }) => { d.classList.remove('min'); r.textContent = ''; r.appendChild(el('b', null, '–')); }); const a = $('lk-a'), k = $('lk-k'); if (a && k) { a.textContent = 'Wpisz liczbę'; k.textContent = ''; } powiedz($('cerr').textContent); }
 }
 // jeden aria-live: całe zdanie raz, chwilę po ostatniej zmianie (licząca się w górę kwota nie jest czytana cyfra po cyfrze)
 let start = true;
 function powiedz(t) { clearTimeout(zegar); if (start) return; zegar = setTimeout(() => { const e = $('uk-live'); if (e && e.textContent !== t) e.textContent = t; }, 700); }
 function pokaz(r, v) {
  etykiety(); dlugie();
  if (U.op) wyniki(I, U, r).forEach((w, i) => { const { d, r: e } = wOp[i] || {}; if (!e) return; d.classList.toggle('min', w.min); e.textContent = ''; e.appendChild(el('b', null, w.t)); if (w.min) e.appendChild(el('small', null, '✓ najtaniej')); });
  const z = I.zdanie(c, r, v), kw = typeof z.k === 'number' ? I.zlc(Math.abs(z.k)) : (z.k == null ? '' : String(z.k)), t = [z.a, kw, z.b].filter(Boolean).join(' ');
  const la = $('lk-a'); if (la) { const m = U.op && wOp.find(o => o.d.classList.contains('min')); la.textContent = m ? m.d.querySelector('.uk-l').firstChild.textContent + ' najtaniej:' : z.a || ''; }
  document.body.classList.remove('uk-zle'); powiedz(t + (/[.!?]$/.test(t) ? '' : '.') + (z.p ? ' ' + z.p : ''));
 }
 const f0 = c.f; let kolej = false;
 c.f = function () { const r = f0.apply(this, arguments); ost = [r, arguments[0]]; zbuduj(); if (!kolej) { kolej = true; Promise.resolve().then(() => { kolej = false; pokaz(ost[0], ost[1]); }); } return r; };
 document.addEventListener('DOMContentLoaded', () => { zbuduj(); stan(); setTimeout(() => { start = false; }, 0); });   // zły adres (?m=abc) – app.js nie liczy, a pola i tak mają być ułożone
})(typeof window === 'undefined' ? globalThis : window);
