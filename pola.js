// Ile Naprawdę – N404: „i” przy cenie, którą podstawia automat („Średnia cena w Polsce z 24.12.2026 (autocentrum.pl). Sprawdzamy codziennie. Możesz wpisać swoją.”).
// Wspólne dla WSZYSTKICH kalkulatorów (dawny i nowy układ). Teksty z budowy: <script id="pola-i"> ← strony_info.js polaI() ← dane/ceny_dzis.json → pola_auto
// (fabryka silnik/ceny_dzis.py: prawdziwa data ostatniego potwierdzonego odczytu). Pole ze zmienioną ceną nie ma „i” – data dotyczy tylko ceny automatu.
// Ładuje się PRZED uklad.js i app.js; w nowym układzie woła je uklad.js (po ułożeniu pól), w dawnym – samo po starcie. Ten sam plik w Node: HTML z budowy.
(function (G) {
 'use strict';
 const esc = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
 const KOLKO = '<span aria-hidden="true">i</span>', etyk = n => 'Skąd ta cena? ' + n;
 if (typeof module === 'object' && module.exports) {
  module.exports = { html: (id, t, n) => `<button type="button" class="pi" id="pi_${id}" aria-expanded="false" aria-controls="pit_${id}" aria-label="${esc(etyk(n))}">${KOLKO}</button><p class="pit" id="pit_${id}" hidden>${esc(t)}</p>` };
  return;
 }
 const $ = id => document.getElementById(id), dd = $('pola-i'), I = G.ILE, c = dd && I.KALK.find(k => k.id === document.body.dataset.id);
 const T = dd ? JSON.parse(dd.textContent) : {}; let jest = false;
 const taSama = (a, b) => String(a).trim() === String(b).trim() || I.num(a) === I.num(b);
 // „i” tylko, gdy w polu stoi dokładnie ta cena, którą odczytał automat (nie „Twoja”, nie z filmu, nie z „Wstaw”; po zmianie dane.js przed przebudową – też nie)
 const aktualna = id => { const e = $('f_' + id); return !!(T[id] && e && !(c.wst && c.wst.set[id] != null) && taSama(e.value, T[id].v) && taSama(c.in.find(x => x.id === id).v, T[id].v)); };
 function zamknij(b) { b.setAttribute('aria-expanded', 'false'); $('pit_' + b.dataset.p).hidden = true; }
 function stan() { if (!jest) return; Object.keys(T).forEach(id => { const b = $('pi_' + id); if (!b) return; const w = aktualna(id); b.classList.toggle('pi-nie', !w); b.disabled = !w; if (!w) zamknij(b); }); }
 function dodaj() {
  if (jest || !c || !$('cf') || !$('cf').querySelector('.f')) return; jest = true;
  Object.keys(T).forEach(id => {
   const e = $('f_' + id), d = e && e.closest('.f'); if (!d) return; const s = d.querySelector('label .uk-l') || d.querySelector('label span'), n = (s.firstChild ? s.firstChild.textContent : '').split(/ – | \(/)[0];
   const b = document.createElement('button'), p = document.createElement('p'); b.type = 'button'; b.className = 'pi'; b.id = 'pi_' + id; b.dataset.p = id; b.innerHTML = KOLKO;
   b.setAttribute('aria-expanded', 'false'); b.setAttribute('aria-controls', 'pit_' + id); b.setAttribute('aria-label', etyk(n)); p.className = 'pit'; p.id = 'pit_' + id; p.hidden = true; p.textContent = T[id].t;
   d.classList.add('ma-i'); d.querySelector('.fw').after(b, p);
   b.addEventListener('click', ev => { ev.stopPropagation(); const o = b.getAttribute('aria-expanded') !== 'true'; b.setAttribute('aria-expanded', String(o)); p.hidden = !o; });
   b.addEventListener('keydown', ev => { if (ev.key === 'Escape') zamknij(b); });
  });
  const cf = $('cf'); ['input', 'change'].forEach(z => cf.addEventListener(z, stan)); document.addEventListener('click', () => setTimeout(stan, 0)); stan();
 }
 G.ILE_POLA = { dodaj, stan, T };
 document.addEventListener('DOMContentLoaded', () => { dodaj(); stan(); });
})(typeof window === 'undefined' ? globalThis : window);
