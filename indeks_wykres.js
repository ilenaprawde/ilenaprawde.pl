// Ile Naprawdę – N273: duży wykres „Jak szły ceny w [miesiącu]” (/indeks/ i /indeks/RRRR-MM/). JEDEN kod rysowania dla budowy
// (strony_indeks.js – prerender: wszystkie linie, działa bez JS) i dla przeglądarki (przyciski-legenda, kropki z dymkiem).
// Bez bibliotek, bez zapisu w przeglądarce, bez przeładowania strony.
//  • Linie: punkty dzienne wydania (`dni`), brak odczytu = przerwa w linii (odcinek > przerwa dni), nigdy zero (N268).
//  • Kropka w KAŻDYM dniu z odczytem; dotknięcie / najechanie / strzałki → dymek „4.12 · Benzyna 95: 5,72 zł/l” (prawdziwa cena).
//  • Oś Y: włączona jedna pozycja albo kilka z tą samą jednostką (np. paliwa – zł/l) → złotówki; różne jednostki → % od początku miesiąca.
//  • Przyciski: aria-pressed, ✓ / przekreślenie (nie tylko kolor), ostatniej włączonej nie da się wyłączyć.
// Dane strony: <script type="application/json" class="ix-dane"> w .ix-dw (tylko wygląd – archiwum wydań się nie zmienia).
(function (root) {
  'use strict';
  const pl = (x, min = 2, max = 2) => x.toLocaleString('pl-PL', { minimumFractionDigits: min, maximumFractionDigits: max }).replace(/\s/g, ' ');
  const kwh = j => /kWh/.test(j || '');
  const cena = (v, j) => (kwh(j) ? pl(v, 4, 4) : pl(v)) + ' ' + (j || 'zł');
  const dm = iso => `${+iso.slice(8, 10)}.${iso.slice(5, 7)}`;
  const dniMiedzy = (a, b) => Math.round((Date.parse(b) - Date.parse(a)) / 864e5);
  const esc = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  const KOL = ['ix-s1', 'ix-s2', 'ix-s3', 'ix-s4'];
  function odcinki(pkt, przerwa = Infinity) {   // punkty z ceną → odcinki ciągłej linii (też sparkline na /ceny/ – strony_ceny.js)
    const out = []; let biez = null, pop = null;
    (pkt || []).forEach(p => { if (p[1] == null || !isFinite(p[1])) return;
      if (!biez || dniMiedzy(pop[0], p[0]) > przerwa) { biez = []; out.push(biez); }
      biez.push(p); pop = p; });
    return out;
  }
  // tryb osi: jedna jednostka wśród włączonych → zł (ta jednostka), inaczej % od ceny na początku miesiąca
  function tryb(D, wl) {
    const J = [...new Set(D.S.filter((s, i) => wl[i]).map(s => s.j))];
    return J.length === 1 ? { zl: true, j: J[0] } : { zl: false };
  }
  // D = { od, do, mies: 'w listopadzie 2026', S: [{ k, j, c0, d0, c1, d1, proc, co, pkt: [[data, cena|null]] }] }; wl = [true/false] na pozycję
  function rysuj(D, wl) {
    const T_ = tryb(D, wl), w = 340, h = 190, R = 10, B = 24, T = T_.zl ? 20 : 10;
    const zl = T_.zl, dec = zl && kwh(T_.j) ? 4 : 2;
    const S = D.S.map((s, i) => ({ s, i, pkt: s.pkt.map(([d, c]) => [d, c == null ? null : zl ? c : (c - s.c0) / s.c0 * 100]) })).filter(x => wl[x.i]);
    const v = S.flatMap(x => x.pkt.filter(p => p[1] != null).map(p => p[1]));
    let mn, mx;
    if (zl) { mn = Math.min(...v); mx = Math.max(...v); const sp = Math.max(mx * 0.02, kwh(T_.j) ? 0.002 : 0.02); if (mx - mn < sp) { const sr = (mx + mn) / 2; mn = sr - sp / 2; mx = sr + sp / 2; } }
    else { mn = Math.min(0, ...v); mx = Math.max(0, ...v); if (mx - mn < 1) { const sr = (mx + mn) / 2; mn = sr - 0.5; mx = sr + 0.5; } }
    const pad = (mx - mn) * 0.08; mn -= pad; mx += pad;
    const pr = y => (y > 0.005 ? '+' : y < -0.005 ? '−' : '') + pl(Math.abs(y), 1, 1) + '%';
    const etk = y => zl ? pl(y, dec, dec) : pr(y);
    const ticks = (zl ? [mx - pad, (mx + mn) / 2, mn + pad] : [mx - pad, 0, mn + pad]).filter((y, i, a) => a.findIndex(z => Math.abs(z - y) < (mx - mn) * 0.12) === i);
    const L = zl ? Math.max(36, Math.round(Math.max(...ticks.map(y => etk(y).length)) * 6.2 + 10)) : 44, pw = w - L - R, ph = h - T - B;
    const t0 = Date.parse(D.od), dt = Date.parse(D.do) - t0 || 1;
    const X = d => (L + (Date.parse(d) - t0) / dt * pw).toFixed(1), Y = y => (T + (mx - y) / (mx - mn) * ph).toFixed(1);
    const siatka = (zl ? `<text x="${L - 6}" y="11" text-anchor="end" class="jd">${esc(T_.j)}</text>` : '')
      + ticks.map(y => `<line x1="${L}" x2="${w - R}" y1="${Y(y)}" y2="${Y(y)}" class="${!zl && Math.abs(y) < 1e-9 ? 'os' : 'sg'}"/><text x="${L - 6}" y="${(+Y(y) + 4).toFixed(1)}" text-anchor="end">${etk(y)}</text>`).join('');
    const dniX = [D.od, D.do]; const sr = new Date(t0 + dt / 2).toISOString().slice(0, 10); if (dniMiedzy(D.od, D.do) >= 10) dniX.splice(1, 0, sr);
    const osX = dniX.map((d, i) => `<text x="${X(d)}" y="${h - 6}" text-anchor="${i === 0 ? 'start' : i === dniX.length - 1 ? 'end' : 'middle'}">${dm(d)}</text>`).join('');
    const pts = [];
    const linie = S.map(x => {
      const s = x.s, OD = odcinki(x.pkt, 1.5 * (s.co || 1)), pelne = x.pkt.filter(p => p[1] != null), ost = pelne[pelne.length - 1];
      const r = pelne.length > 20 ? 2.5 : 3;
      const tyt = `${s.k}: ${cena(s.c0, s.j)} (${dm(s.d0)}) → ${cena(s.c1, s.j)} (${dm(s.d1)}), ${pr(s.proc)}`;
      const kr = s.pkt.map(([d, c]) => { if (c == null) return '';
        pts.push({ i: x.i, d, c, x: +X(d), y: +Y(zl ? c : (c - s.c0) / s.c0 * 100), t: `${dm(d)} · ${s.k}: ${cena(c, s.j)}` });
        return d === ost[0] ? '' : `<circle cx="${X(d)}" cy="${Y(zl ? c : (c - s.c0) / s.c0 * 100)}" r="${r}"/>`; }).join('');
      return `<g class="${KOL[x.i]}" data-i="${x.i}"><title>${esc(tyt)}</title>${OD.filter(sg => sg.length > 1).map(sg => `<path d="M${sg.map(p => X(p[0]) + ' ' + Y(p[1])).join('L')}"/>`).join('')}${kr}<circle class="kon" cx="${X(ost[0])}" cy="${Y(ost[1])}" r="4.5"/></g>`;
    }).join('');
    const opis = zl ? `Ceny ${D.mies} dzień po dniu, w ${T_.j}: ` + S.map(x => `${x.s.k} od ${cena(x.s.c0, x.s.j)} do ${cena(x.s.c1, x.s.j)}`).join(', ')
      : `Zmiana cen ${D.mies} dzień po dniu, w procentach od początku miesiąca: ` + S.map(x => `${x.s.k} ${pr(x.s.proc)}`).join(', ');
    const podpis = zl ? `Cena w ${T_.j}, dzień po dniu. Kropka = cena tego dnia – dotknij, żeby zobaczyć kwotę. Przerwa w linii = brak odczytu.`
      : 'Zmiana w % od ceny na początku miesiąca, dzień po dniu. Kropka = cena tego dnia – dotknij, żeby zobaczyć kwotę. Przerwa w linii = brak odczytu.';
    return { w, h, svg: `<title id="ixd-t">${esc(opis)}</title>${siatka}${osX}${linie}`, opis, podpis, pts };
  }

  // ---- przeglądarka: przyciski, kropki, dymek, klawiatura ----
  function ozyw(box) {
    let D; try { D = JSON.parse(box.querySelector('.ix-dane').textContent); } catch (e) { return; }
    const sek = box.closest('section') || document, svg = box.querySelector('svg'), dym = box.querySelector('.ix-dym');
    const przy = [...sek.querySelectorAll('.ix-b')], pod = sek.querySelector('.ix-dpod'), wl = D.S.map(() => true);
    let R = null, akt = -1;
    const ns = 'http://www.w3.org/2000/svg';
    function rys() {
      R = rysuj(D, wl);
      svg.innerHTML = R.svg;   // ten sam kod co prerender – bez JS widać to samo co po starcie
      const k = document.createElementNS(ns, 'circle'); k.setAttribute('class', 'ix-akt'); k.setAttribute('r', '7'); k.style.display = 'none'; svg.appendChild(k);
      if (pod) pod.textContent = R.podpis;
      ukryj();
    }
    function ukryj() { akt = -1; dym.hidden = true; const k = svg.querySelector('.ix-akt'); if (k) k.style.display = 'none'; }
    function pokaz(n) {
      const p = R.pts[n]; if (!p) return; akt = n;
      const k = svg.querySelector('.ix-akt'); k.setAttribute('cx', p.x); k.setAttribute('cy', p.y); k.setAttribute('class', 'ix-akt ' + KOL[p.i]); k.style.display = '';
      dym.textContent = p.t; dym.className = 'ix-dym ' + KOL[p.i]; dym.hidden = false;
      const rb = svg.getBoundingClientRect(), rw = box.getBoundingClientRect(), sk = rb.width / R.w;
      const px = rb.left - rw.left + p.x * sk, py = rb.top - rw.top + p.y * sk, dw = dym.offsetWidth, dh = dym.offsetHeight;
      dym.style.left = Math.max(0, Math.min(rw.width - dw, px - dw / 2)) + 'px';
      dym.style.top = (py - dh - 12 < 0 ? py + 14 : py - dh - 12) + 'px';
    }
    function najblizszy(ev) {   // strefa dotyku: najbliższa kropka w promieniu 24 px (sama kropka mniejsza)
      const rb = svg.getBoundingClientRect(), sk = rb.width / R.w, ex = ev.clientX - rb.left, ey = ev.clientY - rb.top;
      let n = -1, best = 24 * 24;
      R.pts.forEach((p, i) => { const dx = p.x * sk - ex, dy = p.y * sk - ey, q = dx * dx + dy * dy; if (q <= best) { best = q; n = i; } });
      return n;
    }
    svg.addEventListener('pointermove', ev => { if (ev.pointerType !== 'mouse') return; const n = najblizszy(ev); if (n < 0) ukryj(); else if (n !== akt) pokaz(n); });
    svg.addEventListener('pointerleave', ev => { if (ev.pointerType === 'mouse' && document.activeElement !== box) ukryj(); });
    svg.addEventListener('click', ev => { const n = najblizszy(ev); if (n < 0) ukryj(); else pokaz(n); });
    document.addEventListener('click', ev => { if (!box.contains(ev.target)) ukryj(); });
    box.addEventListener('keydown', ev => {   // ← → dzień, ↑ ↓ pozycja, Esc – zamknij
      const P = R.pts; if (!P.length) return;
      let n = akt < 0 ? 0 : akt; const p = P[n];
      if (ev.key === 'Escape') { ukryj(); return; }
      if (akt >= 0 && (ev.key === 'ArrowRight' || ev.key === 'ArrowLeft')) {
        const ta = P.filter(q => q.i === p.i), j = ta.indexOf(p) + (ev.key === 'ArrowRight' ? 1 : -1);
        if (ta[j]) n = P.indexOf(ta[j]);
      } else if (akt >= 0 && (ev.key === 'ArrowUp' || ev.key === 'ArrowDown')) {
        const ser = [...new Set(P.map(q => q.i))], si = ser.indexOf(p.i) + (ev.key === 'ArrowDown' ? 1 : -1);
        if (ser[si] != null) { const ta = P.filter(q => q.i === ser[si]); let b = ta[0]; ta.forEach(q => { if (Math.abs(q.x - p.x) < Math.abs(b.x - p.x)) b = q; }); n = P.indexOf(b); }
      } else if (!/^Arrow|^Enter$|^ $/.test(ev.key)) return;
      ev.preventDefault(); pokaz(n);
    });
    box.addEventListener('blur', ukryj);
    przy.forEach(b => b.addEventListener('click', () => {
      const i = +b.dataset.i;
      if (wl[i] && wl.filter(Boolean).length === 1) {   // ostatnia zostaje włączona
        dym.textContent = 'Zostaw co najmniej jedną pozycję.'; dym.className = 'ix-dym ix-info'; dym.hidden = false; dym.style.left = '0px'; dym.style.top = '0px'; return;
      }
      wl[i] = !wl[i]; b.setAttribute('aria-pressed', String(wl[i])); rys();
    }));
    R = rysuj(D, wl);   // kropki i dymek na prerenderowanym wykresie (ten sam wynik co budowa)
    const k = document.createElementNS(ns, 'circle'); k.setAttribute('class', 'ix-akt'); k.setAttribute('r', '7'); k.style.display = 'none'; svg.appendChild(k);
    box.classList.add('ix-zyw');
  }
  const API = { rysuj, odcinki, dniMiedzy, cena, tryb, KOL };
  if (typeof module !== 'undefined' && module.exports) module.exports = API;
  else { root.ILE_IXW = API; const start = () => document.querySelectorAll('.ix-dw').forEach(ozyw);
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start); else start(); }
})(typeof window !== 'undefined' ? window : this);
