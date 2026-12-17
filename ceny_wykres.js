// Ile Naprawdę – N340: duży wykres w „Historii ceny” na /ceny/<dział>/ – dzień po dniu, z osią dat i cen, kropka z dymkiem
// (data + cena z tego dnia) i filtrem zakresu: 30 dni (domyślnie) · 90 dni · Rok.
//  • Rysowanie = indeks_wykres.js (ILE_IXW.rysuj – ten sam kod co duży wykres Indeksu; tu jedna pozycja, oś w zł).
//  • Dane: /dane/ceny_historia/<id>.json (fabryka silnik/ceny_dzis.py, do 400 dni, tylko potwierdzone odczyty, jeden na dzień) –
//    wczytywane dopiero po rozwinięciu „Historii ceny”. Bez JS zostaje zwykła lista zmian (jak dotąd).
//  • Uczciwie: dzień bez odczytu = przerwa w linii (nigdy zero); ceny sprawdzane co tydzień / co miesiąc = kropki tylko w dniach
//    odczytu i linia SCHODKOWA (cena trzyma się do następnego odczytu, bez ukośnych „przejść”, których nikt nie widział);
//    zakres dłuższy niż dane = cały dostępny okres + linijka „Historia od …”; dzień zmiany gramatury = kreska przerywana.
//  • Wybór zakresu zapamiętany w przeglądarce TYLKO po kliknięciu (ile_ceny_zakres_v1); nic nie wysyłamy.
(function () {
  'use strict';
  const X = window.ILE_IXW; if (!X || !window.fetch) return;
  const K = 'ile_ceny_zakres_v1', ZAK = [[30, '30 dni'], [90, '90 dni'], [365, 'Rok']];
  const ZTXT = { 30: 'w ostatnich 30 dniach', 90: 'w ostatnich 90 dniach', 365: 'w ostatnim roku' };
  let zak = 30; try { const z = +localStorage.getItem(K); if (ZTXT[z]) zak = z; } catch (e) { }
  const ns = 'http://www.w3.org/2000/svg', cena = X.cena;
  const iso = t => new Date(t).toISOString().slice(0, 10);
  const dzisISO = () => { const t = new Date(); return iso(Date.UTC(t.getFullYear(), t.getMonth(), t.getDate())); };
  const dodaj = (d, n) => iso(Date.parse(d + 'T00:00:00Z') + n * 864e5);
  const dmr = d => `${+d.slice(8, 10)}.${d.slice(5, 7)}.${d.slice(0, 4)}`, dm = d => `${+d.slice(8, 10)}.${d.slice(5, 7)}`;
  const nb = s => s.replace(/ (zł)/g, '\u00a0$1');
  const pl = (v, m) => v.toLocaleString('pl-PL', { maximumFractionDigits: m || 3 });
  const opak = o => !o || o.ilosc == null ? '' : (o.j === 'kg' || o.j === 'l') && o.ilosc < 1 ? `${pl(o.ilosc * 1000, 1)} ${o.j === 'kg' ? 'g' : 'ml'}` : `${pl(o.ilosc)} ${o.j}`;
  const wszystkie = [];

  // jeden wykres: H = plik historii, el = <details>
  function wykres(el, H) {
    const j = el.dataset.j || 'zł', k = el.dataset.k || '', co = +el.dataset.co || 1, schody = co >= 7;
    const box = document.createElement('div'); box.className = 'czw';
    box.innerHTML = `<div class="czw-z" role="group" aria-label="Zakres wykresu">${ZAK.map(([n, t]) => `<button type="button" data-n="${n}" aria-pressed="false">${t}</button>`).join('')}</div>`
      + '<p class="czw-wn"></p><div class="czw-b" tabindex="0" role="group" aria-label="Wykres ceny dzień po dniu. Strzałki w lewo i w prawo – kolejne dni."><svg class="ix-d czw-s" role="img"></svg><div class="ix-dym" hidden></div></div><p class="czw-p"></p>';
    el.insertBefore(box, el.querySelector('summary').nextSibling);
    const svg = box.querySelector('svg'), dym = box.querySelector('.ix-dym'), wn = box.querySelector('.czw-wn'), pod = box.querySelector('.czw-p'), pole = box.querySelector('.czw-b');
    let R = null, akt = -1;
    function rys() {
      box.querySelectorAll('.czw-z button').forEach(b => b.setAttribute('aria-pressed', String(+b.dataset.n === zak)));
      const dzis = dzisISO(), gr = dodaj(dzis, -zak), pkt = (H.pkt || []).filter(p => p[0] > gr && p[0] <= dzis && p[1] != null && isFinite(p[1]));
      const pelny = H.od <= dodaj(gr, 1), od = pelny ? dodaj(gr, 1) : H.od;
      const okres = pelny ? ZTXT[zak] : `(dane od ${dmr(H.od)})`;
      const notka = pelny ? '' : ` Historia tej ceny od ${dmr(H.od)} – wcześniejszych odczytów nie mamy.`;
      ukryj();
      if (!pkt.length) { R = null; svg.style.display = 'none'; wn.textContent = `${k} ${okres}: brak odczytu. Wybierz dłuższy zakres.`; pod.textContent = notka.trim(); return; }
      svg.style.display = '';
      const v = pkt.map(p => p[1]), mn = Math.min(...v), mx = Math.max(...v), c0 = v[0], c1 = v[v.length - 1], d1 = pkt[pkt.length - 1][0];
      const D = { od, do: dzis, mies: okres, S: [{ k, j, c0, d0: pkt[0][0], c1, d1, proc: (c1 - c0) / c0 * 100, co: schody ? 0.5 : co, pkt }] };
      R = X.rysuj(D, [true]);
      let s = R.svg.replace(' id="ixd-t"', '');
      if (schody) {   // linia schodkowa między kolejnymi odczytami (odstęp ≤ 1,5 × częstotliwość), dłuższa luka = przerwa
        let d = '';
        R.pts.forEach((p, i) => { const q = R.pts[i - 1];
          d += q && X.dniMiedzy(q.d, p.d) <= 1.5 * co ? `H${p.x}V${p.y}` : `M${p.x} ${p.y}`; });
        if (/[HV]/.test(d)) s = s.replace(/(<g class="ix-s1" data-i="0"><title>[^<]*<\/title>)/, `$1<path d="${d}"/>`);
      }
      const G = (H.gram || []).filter(g => g.data > gr && g.data <= dzis);
      G.forEach(g => { const p = R.pts.find(q => q.d >= g.data); if (p) s += `<line class="czw-gr" x1="${p.x}" x2="${p.x}" y1="20" y2="${R.h - 24}"/>`; });
      svg.setAttribute('viewBox', `0 0 ${R.w} ${R.h}`); svg.innerHTML = s;
      svg.classList.toggle('czw-g', R.pts.length > 45);   // gęsto (rok codziennych cen) – bez kropek, dymek nadal przy każdym dniu
      const kk = document.createElementNS(ns, 'circle'); kk.setAttribute('class', 'ix-akt'); kk.setAttribute('r', '7'); kk.style.display = 'none'; svg.appendChild(kk);
      const swiezy = X.dniMiedzy(d1, dzis) <= (schody ? 9 : 3);
      const zd = nb(`${k} ${okres}: ${mx - mn < 1e-9 ? `bez zmian, ${cena(c1, j)}` : `od ${cena(mn, j)} do ${cena(mx, j)}, ${swiezy ? 'teraz' : `ostatnio (${dm(d1)})`} ${cena(c1, j)}`}.`).replace(/\.\.$/, '.');
      wn.textContent = zd; svg.setAttribute('aria-label', zd);
      pod.textContent = (schody ? 'Kropka = dzień odczytu (sprawdzamy ' + (co >= 28 ? 'raz w miesiącu' : 'raz w tygodniu') + '), linia = cena do następnego odczytu.' : 'Kropka = cena tego dnia.')
        + ' Dotknij wykresu, żeby zobaczyć datę i cenę. Przerwa w linii = brak odczytu.'
        + G.map(g => ` Kreska przerywana (${dm(g.data)}): inna wielkość opakowania${g.przed && g.po ? ` – ${opak(g.po)} zamiast ${opak(g.przed)}` : ''}.`).join('') + notka;
    }
    function ukryj() { akt = -1; dym.hidden = true; const c = svg.querySelector('.ix-akt'); if (c) c.style.display = 'none'; }
    function pokaz(n) {
      const p = R && R.pts[n]; if (!p) return; akt = n;
      const c = svg.querySelector('.ix-akt'); c.setAttribute('cx', p.x); c.setAttribute('cy', p.y); c.setAttribute('class', 'ix-akt ix-s1'); c.style.display = '';
      dym.textContent = nb(`${dmr(p.d)} · ${cena(p.c, j)}`); dym.className = 'ix-dym ix-s1'; dym.hidden = false;
      const rb = svg.getBoundingClientRect(), rw = pole.getBoundingClientRect(), sk = rb.width / R.w;
      const px = rb.left - rw.left + p.x * sk, py = rb.top - rw.top + p.y * sk, dw = dym.offsetWidth, dh = dym.offsetHeight;
      dym.style.left = Math.max(0, Math.min(rw.width - dw, px - dw / 2)) + 'px';
      dym.style.top = (py - dh - 12 < 0 ? py + 14 : py - dh - 12) + 'px';
    }
    function najblizszy(ev) {   // najbliższy dzień w poziomie (strefa dotyku ± 24 px) – przy gęstych punktach łatwo trafić palcem
      if (!R) return -1; const rb = svg.getBoundingClientRect(), sk = rb.width / R.w, ex = ev.clientX - rb.left;
      let n = -1, best = 24; R.pts.forEach((p, i) => { const q = Math.abs(p.x * sk - ex); if (q <= best) { best = q; n = i; } }); return n;
    }
    svg.addEventListener('pointermove', ev => { if (ev.pointerType !== 'mouse') return; const n = najblizszy(ev); if (n < 0) ukryj(); else if (n !== akt) pokaz(n); });
    svg.addEventListener('pointerleave', ev => { if (ev.pointerType === 'mouse' && document.activeElement !== pole) ukryj(); });
    svg.addEventListener('click', ev => { const n = najblizszy(ev); if (n < 0) ukryj(); else pokaz(n); });
    document.addEventListener('click', ev => { if (!pole.contains(ev.target)) ukryj(); });
    pole.addEventListener('keydown', ev => {
      if (!R || !R.pts.length) return;
      if (ev.key === 'Escape') { ukryj(); return; }
      let n = akt < 0 ? R.pts.length - 1 : akt;
      if (akt >= 0 && ev.key === 'ArrowRight') n = Math.min(R.pts.length - 1, akt + 1);
      else if (akt >= 0 && ev.key === 'ArrowLeft') n = Math.max(0, akt - 1);
      else if (!/^Arrow|^Enter$|^ $/.test(ev.key)) return;
      ev.preventDefault(); pokaz(n);
    });
    pole.addEventListener('blur', ukryj);
    box.querySelectorAll('.czw-z button').forEach(b => b.addEventListener('click', () => {
      zak = +b.dataset.n; try { localStorage.setItem(K, String(zak)); } catch (e) { }   // zapis tylko po kliknięciu
      wszystkie.forEach(f => f());
    }));
    wszystkie.push(rys); rys();
  }

  function start(el) {
    if (el.dataset.czw) return; el.dataset.czw = '1';
    const info = document.createElement('p'); info.className = 'czw-p'; info.textContent = 'Wczytuję wykres…';
    el.insertBefore(info, el.querySelector('summary').nextSibling);
    fetch((document.body.dataset.baza || '') + '/dane/ceny_historia/' + encodeURIComponent(el.dataset.h) + '.json').then(r => { if (!r.ok) throw new Error(r.status); return r.json(); })
      .then(H => { info.remove(); if (H && H.pkt && H.pkt.length) wykres(el, H); })
      .catch(() => { info.textContent = 'Nie udało się wczytać wykresu – niżej lista zmian ceny.'; });
  }
  const init = () => document.querySelectorAll('details.cz-h[data-h]').forEach(el => {
    if (el.open) start(el); el.addEventListener('toggle', () => { if (el.open) start(el); });
  });
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();
})();
