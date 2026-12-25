// Ile Naprawdę – N229: obrazek z wynikiem; N234: przycisk „Udostępnij” (dawniej „Wyślij jako obrazek”) + link „Zapisz obrazek w telefonie”. Obrazek 1080 × 1350 (4:5) w stylu paragonu z filmów (plansza z hakiem):
// okrągłe logo kanału (N237, img/app/ikona-512.png), pytanie, wynik jednym zdaniem z dużą kwotą (kółko długopisem), pod kwotą mała linijka z założeniem „dla kogo / dla ilu” (N235, d.zalozenie – max 1 linia),
// 1 linijka „co zmienić”, na dole „Sprawdź swoje” + krótki adres.
// Rysuje go PRZEGLĄDARKA (canvas) – bez serwera. PRYWATNOŚĆ: obrazek powstaje tylko na urządzeniu, niczego nie wysyłamy;
// kwoty użytkownika są wyłącznie na obrazku – link w wiadomości to krótki adres z ?z=obraz (licznik wejść z obrazków, bez cookies), bez liczb.
// Telefon: navigator.share z plikiem – systemowe okno udostępniania, w którym człowiek SAM wybiera aplikację (WhatsApp, Messenger, SMS, e-mail…);
// gdy się nie da (komputer, stara przeglądarka) – pobranie pliku + link w schowku („Obrazek zapisany, link skopiowany”).
// zapisz(d, o) – sam plik PNG (link „Zapisz obrazek w telefonie” pod przyciskiem; okno udostępniania nie zawsze ma „Zapisz”).
// Używają: app.js (pod wynikiem każdego kalkulatora), rachunki.js (/moje-rachunki/), /okazje/ i /oszczednosci/ (N233: zOkazji, zPorady). Test: node test_obrazek.js (wszystkie kalkulatory).
(function () {
  'use strict';
  var W = 1080, H = 1350;
  var DESK = '#E9E2D3', PAPER = '#FFFDF6', INK = '#1F2328', MUT = '#7A7468', ZAL = '#5A544A', PEN = '#1D4ED8', ZOL = '#FFE04A';
  var KOL = { green: '#15803D', red: '#C62828', amber: '#B45309' };
  var FONT = '"IBM Plex Mono", ui-monospace, Menlo, Consolas, monospace';
  var DOMENA = 'ilenaprawde.pl';
  // papier paragonu i marginesy tekstu
  var X0 = 70, X1 = 1010, PT = 50, PB = 1300, PL = 130, PR = 950, TW = PR - PL;
  // litery „ILE?” (logo.svg) – tylko zapasowy rysunek logo, gdy plik ikona-512.png się nie wczyta (N237)
  var LOGO = [
    'M100 195h90v34h-30v122h30v34h-90v-34h30V229h-30z',
    'M215 195h40v156h50v34h-90z',
    'M330 195h95v34h-59v46h50v34h-50v42h59v34h-95z'
  ];

  function ctx2d(cv) { return cv.getContext('2d'); }
  function font(x, waga, px) { x.font = waga + ' ' + px + 'px ' + FONT; }
  // łamanie na linie (słowa); jedno za długie słowo zostaje samo w linii (zmniejszy je dopasowanie rozmiaru)
  function lamanie(x, t, max) {
    var s = String(t || '').trim().split(/[ \t\n]+/).filter(Boolean), out = [], l = '';   // twarda spacja (1 200 zł) nie łamie linii
    s.forEach(function (w) { var p = l ? l + ' ' + w : w; if (l && x.measureText(p).width > max) { out.push(l); l = w; } else l = p; });
    if (l) out.push(l);
    return out;
  }
  // największy rozmiar (od maks do min), przy którym tekst mieści się w maxLinii liniach o szerokości max
  function dopasuj(x, t, waga, maks, min, max, maxLinii) {
    for (var px = maks; px >= min; px -= 2) {
      font(x, waga, px); var L = lamanie(x, t, max);
      if (L.length <= maxLinii && L.every(function (l) { return x.measureText(l).width <= max; })) return { px: px, L: L, waga: waga };
    }
    font(x, waga, min); return { px: min, L: lamanie(x, t, max), waga: waga };
  }
  // N229b: kwota na obrazku – od 100 zł w górę pełne złote z „ok.” (7529,95 zł → ok. 7530 zł), poniżej 100 zł z groszami.
  // Tylko obrazek: strona i kalkulator pokazują kwotę dokładnie. Tekst inny niż „liczba zł” (×5,11, −49%) – bez zmian.
  // Gdy zdanie kończy się już na „ok.” („Możesz zaoszczędzić ok.”), „ok.” przechodzi do kwoty (bez powtórzenia).
  function zaokr(k, a) {
    a = String(a || '').trim();
    var zl = function (n) { return Math.round(n).toLocaleString('pl-PL', { maximumFractionDigits: 0 }).replace(/\s/g, '\u00a0') + '\u00a0zł'; };
    var okA = /\bok\.$/i.test(a), bezOk = a.replace(/\s*\bok\.$/i, '');   // N257: zdanie strony samo dopisuje „ok.” (też „Ok.” na początku zdania)
    if (k == null || String(k) === '') return { k: null, ok: false, a: a };
    var v, grosze;
    if (typeof k === 'number') {   // liczba z kalkulatora (I.zdanie) – dokładna
      v = Math.abs(k); grosze = Math.abs(v - Math.round(v)) >= 0.005;
      if (v < 99.995) return { k: window.ILE && window.ILE.zlc ? window.ILE.zlc(v) : v.toLocaleString('pl-PL', { minimumFractionDigits: 2, maximumFractionDigits: 2 }) + '\u00a0zł', ok: false, a: a };
    } else {
      var t = String(k).trim().replace(/[,;:]\s*$/, ''), m = /^(\d{1,3}(?:[ \u00a0\u202f]\d{3})+|\d+)(?:,(\d{1,2}))?[ \u00a0]*zł$/.exec(t);
      if (!m) return { k: t, ok: false, a: a };
      v = parseFloat(m[1].replace(/[ \u00a0\u202f]/g, '') + '.' + (m[2] || '0')); grosze = !!m[2] && +m[2] > 0;
      if (!(v >= 99.995)) return { k: t, ok: false, a: a };
    }
    // „ok.” tylko, gdy coś zaokrąglamy (były grosze) albo zdanie już mówi „ok.”
    return { k: zl(v), ok: grosze || okA, a: okA ? bezOk : a };
  }
  // rozmiar kwoty: „ok.” w połowie wielkości przed liczbą; całość ≤ max
  function kwotaRozm(x, kw, ok, maks, min, max) {
    for (var px = maks; px >= min; px -= 2) {
      var r = { px: px, pxOk: Math.round(px * 0.5), odst: Math.round(px * 0.18), wOk: 0 };
      if (ok) { font(x, '700', r.pxOk); r.wOk = x.measureText('ok.').width; }
      font(x, '700', px); r.w = x.measureText(kw).width + (ok ? r.wOk + r.odst : 0);
      if (r.w <= max || px - 2 < min) return r;
    }
  }
  // N237b: linijka założenia pod kwotą (N235) znika, gdy jej treść jest już w pytaniu/tytule obrazka
  // (#53: pytanie „Ile kosztuje palenie? Paczka dziennie”, założenie „Paczka dziennie.” → bez linijki). Porównanie bez wielkości liter, kropek i nadmiarowych spacji.
  function norm(t) { return String(t || '').toLowerCase().replace(/[.\u2026]/g, ' ').replace(/\s+/g, ' ').trim(); }
  function zalNaObrazku(d) {
    var z = String(d.zalozenie || '').trim(), n = norm(z);
    return z && n && norm(d.pyt).indexOf(n) >= 0 ? '' : z;
  }
  function szer(x, b) { font(x, b.waga, b.px); return Math.max.apply(null, b.L.map(function (l) { return x.measureText(l).width; }).concat(0)); }

  // N237: na górze okrągłe logo kanału (to samo co awatar YouTube/TikTok/FB: ciemne koło, paragon z „ILE?”) z pliku strony img/app/ikona-512.png –
  // bez zewnętrznych adresów; obrazek rysujemy dopiero po wczytaniu logo (gotowe() = czcionki + logo). Gdyby plik się nie wczytał (np. brak sieci),
  // rysujemy ten sam znak wektorowo (ciemne koło + żółty blok „ILE?”), żeby nigdy nie było pustego miejsca.
  var HASLO = 'Zanim wydasz, sprawdź.';   // N337: hasło marki (decyzja Pawła 16.12.2026)
  var LOGO_URL = '/img/app/ikona-512.png', LOGO_TLO = '#111418', logoImg = null, logoObiecane = null;
  function logoWczytaj() {
    if (logoObiecane) return logoObiecane;
    logoObiecane = new Promise(function (ok) {
      if (typeof Image !== 'function') return ok(null);
      var im = new Image(), t = setTimeout(function () { ok(null); }, 8000);
      im.onload = function () { clearTimeout(t); (im.decode ? im.decode().catch(function () { }) : Promise.resolve()).then(function () { logoImg = im; ok(im); }); };
      im.onerror = function () { clearTimeout(t); logoObiecane = null; ok(null); };   // następna próba przy kolejnym kliknięciu
      im.src = LOGO_URL;
    });
    return logoObiecane;
  }
  function logo(x, cx, cy, r) {   // cx, cy = środek koła, r = promień
    x.save(); x.beginPath(); x.arc(cx, cy, r, 0, Math.PI * 2); x.closePath();
    x.shadowColor = 'rgba(0,0,0,.25)'; x.shadowBlur = 16; x.shadowOffsetY = 5; x.fillStyle = LOGO_TLO; x.fill(); x.shadowColor = 'transparent';
    x.clip();
    if (logoImg && logoImg.naturalWidth) {
      x.imageSmoothingEnabled = true; x.imageSmoothingQuality = 'high';
      x.drawImage(logoImg, cx - r, cy - r, 2 * r, 2 * r);
    } else {   // zapas: ten sam znak wektorowo (paragon + żółty blok z literami)
      var s = r / 256; x.translate(cx - r, cy - r); x.scale(s, s);
      x.fillStyle = '#F7F2E7'; x.fillRect(92, 76, 330, 360);
      x.fillStyle = '#FFC93C'; if (x.roundRect) { x.beginPath(); x.roundRect(50, 172, 412, 166, 14); x.fill(); } else x.fillRect(50, 172, 412, 166);
      x.save(); x.translate(256 - 340 * 0.62, 255 - 290 * 0.62); x.scale(0.62, 0.62); x.fillStyle = '#2A2722';
      if (typeof Path2D === 'function') LOGO.forEach(function (d) { x.fill(new Path2D(d)); });
      x.fillRect(480, 351, 36, 34);
      x.strokeStyle = '#2A2722'; x.lineWidth = 36; x.beginPath(); x.moveTo(452, 238);
      x.bezierCurveTo(452, 186, 544, 186, 544, 242); x.bezierCurveTo(544, 276, 500, 282, 500, 322); x.stroke(); x.restore();
    }
    x.restore();
  }
  function kropki(x, y) { x.fillStyle = MUT; for (var k = PL; k < PR; k += 14) x.fillRect(k, y, 4, 4); }
  function zygzak(x) {
    x.beginPath(); x.moveTo(X0, PB);
    for (var k = 0; k < X1 - X0; k += 24) x.lineTo(X0 + k, PB + (k / 24 % 2 ? 14 : 0));
    x.lineTo(X1, PB); x.lineTo(X1, PT + 16);
    for (k = X1 - X0; k >= 0; k -= 24) x.lineTo(X0 + k, PT + (k / 24 % 2 ? 0 : 16));
    x.lineTo(X0, PT + 16); x.closePath();
  }
  function ptaszek(x, cx, cy, r, kol) {
    x.fillStyle = kol; x.beginPath(); x.arc(cx, cy, r, 0, Math.PI * 2); x.fill();
    x.strokeStyle = PAPER; x.lineWidth = r * 0.28; x.lineCap = 'round'; x.lineJoin = 'round'; x.beginPath();
    x.moveTo(cx - r * 0.45, cy + r * 0.02); x.lineTo(cx - r * 0.12, cy + r * 0.36); x.lineTo(cx + r * 0.48, cy - r * 0.32); x.stroke();
  }

  // d = { pyt, a, k (tekst kwoty albo null), b, kol, zalozenie? (N235: „Kolacja wigilijna dla 4 osób, 7 potraw.” – 1 linia pod kwotą), rada, adres (np. „ilenaprawde.pl/53”), termin? („Do kiedy: …”, okazje), pasek? (napis na czarnym pasku) } → canvas 1080 × 1350; canvas._u = układ (test)
  function rysuj(d, cv) {
    cv = cv || document.createElement('canvas'); cv.width = W; cv.height = H;
    var x = ctx2d(cv), u = { linie: [], bledy: [] };
    x.textBaseline = 'alphabetic';
    // ---- tło: biurko i paragon
    x.fillStyle = DESK; x.fillRect(0, 0, W, H);
    x.globalAlpha = 0.05; x.fillStyle = '#000'; for (var i = 0; i < 45; i++) x.fillRect(0, i * 32 + ((i * 7) % 11), W, 1); x.globalAlpha = 1;
    x.save(); x.shadowColor = 'rgba(0,0,0,.2)'; x.shadowBlur = 30; x.shadowOffsetY = 10; zygzak(x); x.fillStyle = PAPER; x.fill(); x.restore();
    // ---- dół: czarny pasek „Sprawdź swoje” + adres
    var bH = 168, bY = PB - 46 - bH, dol = bY - 34;
    var kz = zaokr(d.k, d.a), kw = kz.k, ok = kz.ok, dA = kz.a;   // N229b: od 100 zł „ok. 7530 zł” (tylko obrazek)
    var zal = zalNaObrazku(d); u.zalozenie = zal;   // N237b: bez linijki, gdy jej treść jest już w pytaniu
    // dopasowanie skali dla danej góry treści – najwyższa skala, przy której wszystko wchodzi między kropki a pasek
    var uklad = function (gora) {
      var sk, blok;
      for (sk = 1; sk >= 0.6; sk -= 0.05) {
        blok = {};
        blok.P = dopasuj(x, d.pyt, '700', Math.round(58 * sk), 34, TW, 2);
        if (blok.P.L.length > 2) blok.P = dopasuj(x, d.pyt, '700', Math.round(46 * sk), 30, TW, 3);
        blok.A = dA ? dopasuj(x, dA, '700', Math.round(48 * sk), 30, TW, 2) : null;
        if (kw) { blok.K = kwotaRozm(x, kw, ok, Math.round(170 * sk), 60, TW - 230); }
        else blok.K = null;
        blok.B = d.b ? dopasuj(x, d.b, '700', Math.round((kw ? 44 : 62) * sk), 28, TW, kw ? 2 : 3) : null;   // bez kwoty: zdanie samo, większe
        blok.Z = zal ? dopasuj(x, zal, '400', Math.round(38 * sk), 26, TW, 1) : null;   // N235: założenie przykładu – zawsze 1 linia
        blok.R = d.rada ? dopasuj(x, d.rada, '700', Math.round(40 * sk), 28, TW - 150, 2) : null;
        blok.T = d.termin ? dopasuj(x, d.termin, '700', Math.round(42 * sk), 28, TW, 2) : null;   // N339: długi termin („cennik na 2026 r., bez terminu promocji”) – 2 linie zamiast uciętej   // N233: „Do kiedy: 31.12.2026” (okazje)
        // N239: lista (np. 3 największe podwyżki) – nagłówek + do 3 wierszy „nazwa … kwota” w ramce; zamiast „co zmienić”
        blok.L = d.lista && d.lista.length ? { px: Math.round(40 * sk), n: Math.min(3, d.lista.length) } : null;
        var hP = blok.P.L.length * blok.P.px * 1.18, hA = blok.A ? blok.A.L.length * blok.A.px * 1.22 : 0,
          hK = blok.K ? blok.K.px * 1.05 + 70 : 0, hB = blok.B ? blok.B.L.length * blok.B.px * 1.22 : 0,
          hR = blok.R ? Math.max(110, blok.R.L.length * blok.R.px * 1.3 + 60) : blok.L ? (blok.L.n + (d.listaTyt ? 1 : 0)) * blok.L.px * 1.45 + 56 : 0, hT = blok.T ? blok.T.L.length * blok.T.px * 1.2 : 0, hZ = blok.Z ? blok.Z.px * 1.25 : 0;
        var odst = 56 * sk;
        blok.h = hP + odst + hA + (blok.A ? 16 : 0) + hK + (blok.B ? 16 : 0) + hB + (blok.Z ? 14 : 0) + hZ + (blok.R || blok.L ? odst : 0) + hR + (blok.T ? odst * 0.6 : 0) + hT;
        blok.hP = hP; blok.hT = hT; blok.hA = hA; blok.hK = hK; blok.hB = hB; blok.hR = hR; blok.hZ = hZ; blok.odst = odst;
        if (blok.h <= dol - gora) break;
      }
      return { blok: blok, sk: sk, gora: gora, kw: blok.K ? blok.K.px : 0 };
    };
    // ---- góra (N237, N237b): okrągłe logo kanału (ø 200 px) zamiast żółtego „ILE?” – zawsze samo logo, bez napisu pod spodem (jednolicie);
    // treść od tej samej wysokości co przy dawnym logo (286 px), kropki tuż pod logo → kwota i zdanie bez zmian
    var wyb = uklad(PT + 236), blok = wyb.blok, sk = wyb.sk, gora = wyb.gora, LR = 100, LY = PT + 8 + LR;   // koło y 58–258, kropki 270
    logo(x, W / 2, LY, LR);
    u.logo = { cx: W / 2, cy: LY, r: LR, plik: !!(logoImg && logoImg.naturalWidth), nazwa: false };
    kropki(x, gora - 16);
    if (blok.Z && blok.Z.L.length > 1) u.bledy.push('założenie pod kwotą w więcej niż 1 linii: „' + d.zalozenie + '” – skróć pole krotko / ZALOZENIA');
    if (blok.h > dol - gora) u.bledy.push('treść nie mieści się na obrazku (' + Math.round(blok.h) + ' > ' + (dol - gora) + ' px)');
    var y = gora + Math.max(0, (dol - gora - blok.h) / 2);
    var tekst = function (b, kol, wyr, x0, co) {   // wyr: 'center' | 'left'; co = blok (P pytanie, A/B zdanie, R co zmienić)
      font(x, b.waga, b.px); x.fillStyle = kol; x.textAlign = wyr;
      b.L.forEach(function (l, j) {
        var yy = y + (j + 0.82) * b.px * (b === blok.R ? 1.3 : 1.2);
        x.fillText(l, wyr === 'center' ? W / 2 : x0, yy);
        var w = x.measureText(l).width, lx = wyr === 'center' ? W / 2 - w / 2 : x0;
        u.linie.push({ t: l, x0: lx, x1: lx + w, y: yy, px: b.px, co: co });
      });
      x.textAlign = 'left';
    };
    // pytanie
    tekst(blok.P, INK, 'center', 0, 'P'); y += blok.hP + blok.odst;
    // zdanie: początek – kwota – koniec
    if (blok.A) { tekst(blok.A, INK, 'center', 0, 'A'); y += blok.hA + 16; }
    if (blok.K) {
      var kol = KOL[d.kol] || INK; font(x, '700', blok.K.px); x.fillStyle = kol; x.textAlign = 'center';
      var kwW = blok.K.w, ky = y + 35 + blok.K.px * 0.82, kx = W / 2 - kwW / 2;
      x.textAlign = 'left';
      if (ok) { font(x, '700', blok.K.pxOk); x.fillText('ok.', kx, ky); kx += blok.K.wOk + blok.K.odst; font(x, '700', blok.K.px); }   // „ok.” mniejsze, kwota duża
      x.fillText(kw, kx, ky);
      u.linie.push({ t: (ok ? 'ok. ' : '') + kw, x0: W / 2 - kwW / 2, x1: W / 2 + kwW / 2, y: ky, px: blok.K.px, kwota: true, co: 'K' });
      x.strokeStyle = PEN; x.lineWidth = 7; x.lineCap = 'round'; x.beginPath();
      x.ellipse(W / 2, y + blok.hK / 2 + 2, Math.min(TW / 2 + 50, kwW / 2 + 85), blok.hK / 2 + 4, -0.03, 0, Math.PI * 2); x.stroke();
      u.kolo = { x0: W / 2 - Math.min(TW / 2 + 50, kwW / 2 + 85) - 4, x1: W / 2 + Math.min(TW / 2 + 50, kwW / 2 + 85) + 4 };
      y += blok.hK;
    }
    if (blok.B) { y += 16; tekst(blok.B, INK, 'center', 0, 'B'); y += blok.hB; }
    if (blok.Z) { y += 14; tekst(blok.Z, ZAL, 'center', 0, 'Z'); y += blok.hZ; }   // N235: „dla kogo / dla ilu” pod kwotą
    // co zmienić: ramka z ptaszkiem
    if (blok.R) {
      y += blok.odst;
      var rH = blok.hR, rX = PL - 10, rW = TW + 20;
      x.strokeStyle = INK; x.lineWidth = 3; x.setLineDash([12, 8]); x.beginPath();
      if (x.roundRect) x.roundRect(rX, y, rW, rH, 14); else x.rect(rX, y, rW, rH); x.stroke(); x.setLineDash([]);
      ptaszek(x, rX + 58, y + rH / 2, 30, KOL.green);
      var y0 = y; y = y + (rH - blok.R.L.length * blok.R.px * 1.3) / 2;
      tekst(blok.R, INK, 'left', rX + 112, 'R'); y = y0 + rH;
    }
    // N239: lista w ramce – nagłówek (szary) i wiersze: nazwa z lewej, kwota z prawej (czerwona przy podwyżce)
    if (blok.L) {
      y += blok.odst;
      var lH = blok.hR, lX = PL - 10, lW = TW + 20, lp = blok.L.px, ly = y + 28;
      x.strokeStyle = INK; x.lineWidth = 3; x.setLineDash([12, 8]); x.beginPath();
      if (x.roundRect) x.roundRect(lX, y, lW, lH, 14); else x.rect(lX, y, lW, lH); x.stroke(); x.setLineDash([]);
      if (d.listaTyt) { font(x, '400', Math.round(lp * 0.85)); x.fillStyle = ZAL; x.textAlign = 'left'; ly += lp * 1.1; x.fillText(d.listaTyt, lX + 30, ly); u.linie.push({ t: d.listaTyt, x0: lX + 30, x1: lX + 30 + x.measureText(d.listaTyt).width, y: ly, px: lp, co: 'L' }); ly += lp * 0.35; }
      // N239b: nazwa (pogrubiona) + „ (dla kogo)” (zwykła, szara) – jeden rozmiar dla wszystkich wierszy (najmniejszy, przy którym każdy się mieści)
      var W3 = d.lista.slice(0, 3), szerW = function (w, px) { font(x, '700', px); var a = x.measureText(String(w[0])).width, kk = x.measureText(w[1]).width; font(x, '400', px); return a + (w[3] ? x.measureText(' (' + w[3] + ')').width : 0) + kk + 30; };
      var pxW = lp; while (pxW > 24 && W3.some(function (w) { return szerW(w, pxW) > lW - 60; })) pxW -= 1;
      W3.forEach(function (w) {
        ly += lp * 1.45; var kt = w[1], nz = String(w[0]), dl = w[3] ? ' (' + w[3] + ')' : '';
        font(x, '700', pxW); var nW = x.measureText(nz).width, kwW = x.measureText(kt).width;
        x.fillStyle = INK; x.textAlign = 'left'; x.fillText(nz, lX + 30, ly);
        font(x, '400', pxW); var dW = dl ? x.measureText(dl).width : 0;
        if (dl) { x.fillStyle = ZAL; x.fillText(dl, lX + 30 + nW, ly); }
        u.linie.push({ t: nz + dl, x0: lX + 30, x1: lX + 30 + nW + dW, y: ly, px: pxW, co: 'L' });
        font(x, '700', pxW); x.fillStyle = w[2] ? KOL[w[2]] || INK : INK; x.textAlign = 'right'; x.fillText(kt, lX + lW - 30, ly);
        u.linie.push({ t: kt, x0: lX + lW - 30 - kwW, x1: lX + lW - 30, y: ly, px: pxW, co: 'L' });
        if (lX + 30 + nW + dW > lX + lW - 30 - kwW - 10) u.bledy.push('lista: nazwa nachodzi na kwotę „' + nz + dl + '”');
      });
      x.textAlign = 'left'; y += lH;
    }
    // N233: termin oferty pod ramką (okazje)
    if (blok.T) { y += blok.odst * 0.6; tekst(blok.T, KOL.red, 'center', 0, 'T'); y += blok.hT; }
    // ---- pasek na dole
    x.fillStyle = INK; x.fillRect(PL - 10, bY, TW + 20, bH);
    font(x, '700', 36); x.fillStyle = ZOL; x.textAlign = 'center'; x.fillText(d.pasek || 'SPRAWDŹ SWOJE', W / 2, bY + 58);   // N233: okazje – „SPRAWDŹ”
    var A = dopasuj(x, d.adres || DOMENA, '700', 56, 26, TW - 40, 1);
    font(x, '700', A.px); x.fillStyle = PAPER; x.fillText(A.L[0] || '', W / 2, bY + 58 + 26 + A.px * 0.95); x.textAlign = 'left';
    u.linie.push({ t: A.L[0], x0: W / 2 - x.measureText(A.L[0] || '').width / 2, x1: W / 2 + x.measureText(A.L[0] || '').width / 2, y: bY + 84 + A.px * 0.95, px: A.px, adres: true });
    // N337: hasło marki – mała linijka pod czarnym paskiem (między paskiem a dołem paragonu)
    font(x, '700', 26); x.fillStyle = '#6B6457'; x.textAlign = 'center'; var hY = bY + bH + 31; x.fillText(HASLO, W / 2, hY);
    var hw = x.measureText(HASLO).width; u.haslo = { t: HASLO, y: hY }; u.linie.push({ t: HASLO, x0: W / 2 - hw / 2, x1: W / 2 + hw / 2, y: hY, px: 26 }); x.textAlign = 'left';
    u.blok = { gora: gora, dol: dol, h: Math.round(blok.h), skala: Math.round(sk * 100) / 100 };
    u.linie.forEach(function (l) { if (l.x0 < PL - 1 || l.x1 > PR + 1) u.bledy.push('tekst wystaje poza paragon: „' + l.t + '”'); });
    cv._u = u;
    return cv;
  }

  // ---------- krótki adres: /N odcinka (bez parametrów, najnowszy), inaczej /kalkulatory/<id>/ ----------
  function adresKalk(c, ODC) {
    var e = (ODC || []).filter(function (o) { return o.id === c.id && !o.plan && !o.href && !(window.ILE.FILM_WIDOK || {})[o.nr] && o.yt && o.pa && Date.parse(o.pa) <= Date.now(); })   // N409: tylko film, który już wyszedł (numer przyszłego filmu niczego odbiorcy nie mówi)
      .sort(function (a, b) { return (a.params ? 1 : 0) - (b.params ? 1 : 0) || b.nr - a.nr; })[0];
    var sc = e ? '/' + e.nr : '/kalkulatory/' + c.id + '/';
    return { pokaz: DOMENA + sc.replace(/\/$/, ''), sciezka: sc };
  }
  function pelny(sc) {
    var o = /^https?:/.test(location.protocol) && !/^(localhost|127\.)/.test(location.hostname) ? location.origin : 'https://' + DOMENA;
    return o + sc + '?z=obraz';
  }
  // N231b: na obrazku tylko GŁÓWNE zdanie z kwotą – bez dopisku po myślniku (np. „– 4,17 zł za sekundę.” w fajerwerkach
  // zostaje „Za minutę pokazu płacisz 249,97 zł.”). Dopisek zostaje tylko na stronie kalkulatora. Myślnik = „ – ” / „ — ” ze spacjami (nie łącznik w słowie).
  function bezDopisku(t) {
    var s = String(t || '').trim(), m = /^(.*?)\s*[\u2013\u2014](\s|$)/.exec(s);
    if (!m) return s;
    var r = m[1].replace(/[\s,;:]+$/, '');
    return r && /[.!?]$/.test(s) && !/[.!?]$/.test(r) ? r + '.' : r;
  }
  // dane obrazka z kalkulatora: zdanie wyniku jak na stronie (I.zdanie), ale bez dopisku po myślniku (N231b); „co zmienić” = hasło porady z rankingu oszczędności (RANKING, np.
  // „Gotuj tyle wody, ile wypijesz”) – kalkulator bez porady w rankingu (koszt, ciekawostka, podatek) nie ma tej linijki
  function zKalkulatora(c, r, v, pyt) {
    var I = window.ILE, z = I.zdanie(c, r, v), rk = (I.RANKING || []).filter(function (x) { return x.k === c.id; })[0];
    var k = z.k == null || z.k === '' ? null : typeof z.k === 'number' ? z.k : String(z.k);   // liczba zostaje liczbą – zaokrągla rysuj() (N229b)
    var a = bezDopisku(z.a), b = String(z.b || '').trim();
    if (a !== String(z.a || '').trim()) b = '';   // dopisek już w części przed kwotą – reszta zdania odpada
    else b = bezDopisku(b);
    var ad = adresKalk(c, I.ODCINKI);
    if (typeof k === 'string') k = k.replace(/[,;:]\s*$/, '');   // „10 zł,” (zdanie ciągnie się dalej) – na obrazku sama kwota
    return {
      pyt: pyt || c.h1 || c.st || c.t, a: a, k: k, b: b, kol: z.kol || '',
      zalozenie: v._p ? v._p.zal || '' : I.zalozenie ? I.zalozenie(c, v) : '',   // N235: tylko kalkulatory z ZALOZENIA (osoby, ilość, okres) – z bieżących pól
      rada: v._p && v._p.m ? 'To różne marki – porównujemy tylko cenę' : rk && !v._p && !c.wst ? rk.t : '',   // N393: porada z rankingu tylko przy pierwszym przykładzie
      adres: ad.pokaz, link: pelny(ad.sciezka), plik: 'ile-naprawde-' + c.id + '.png'
    };
  }

  // ---------- N233: okazja z /okazje/ → obrazek: nazwa oferty, duża kwota (TA SAMA co na karcie) + zdanie wg rodzaju (N252b: za / kw / zb z ILE.okazjaZdanie:
  // oferta na start: nad kwotą „W promocji:” · „0 zł” · pod kwotą „Normalna cena: 81 zł za 3 miesiące”; rachunek: „41 zł” · pod kwotą „mniej na rachunku.”; „taniej niż zwykle.”; „mniej rocznie.”),
  // „Dla kogo: nowi użytkownicy” w ramce, „Do kiedy: 31.12.2026”, pasek „SPRAWDŹ” + ilenaprawde.pl/okazje. o = { id, t, zysk, kk (kwota tekstem z karty), za, zb, dla, do (RRRR-MM-DD albo ''), kiedy (N261: tekst dla oferty bez daty końca) }
  function kwotaKarty(v) {   // jak N214.kwota na kartach: od 10 zł bez groszy, poniżej z groszami
    v = Math.abs(+v || 0);
    return (v < 9.995 ? v.toLocaleString('pl-PL', { minimumFractionDigits: 2, maximumFractionDigits: 2 }) : Math.round(v).toLocaleString('pl-PL')).replace(/\s/g, '\u00a0') + '\u00a0zł';
  }
  function zOkazji(o) {
    var dz = o.do ? o.do.slice(8, 10) + '.' + o.do.slice(5, 7) + '.' + o.do.slice(0, 4) : '';
    return {
      pyt: String(o.t || '').replace(/(\d) (?=\S)/g, '$1\u00a0'), a: o.za || '', k: o.kk ? String(o.kk).replace(/ /g, '\u00a0') : kwotaKarty(o.zysk), b: o.za || o.zb ? o.zb || '' : 'zostaje w kieszeni',   // pyt: „3 miesiące” nie rozdziela się na dwie linie
      kol: 'green', zalozenie: o.op ? '+ ' + o.op : '',   // N324: jednorazowa opłata pod kwotą („+ instalacja 50 zł jednorazowo”)
      rada: o.dla ? 'Dla kogo: ' + o.dla.charAt(0).toLowerCase() + o.dla.slice(1).replace(/\.$/, '') : '',
      termin: 'Do kiedy: ' + (dz || o.kiedy || 'strona nie podaje terminu'), pasek: 'SPRAWDŹ',   // N261: oferta stała – o.kiedy („co środę, bez terminu”)
      adres: DOMENA + (o.sc || '/okazje/').replace(/\/$/, ''), link: pelny(o.sc || '/okazje/') + (o.id ? '#' + (o.kotw || 'o-' + o.id) : ''),   // N400: o.sc, o.kotw = atrakcja w „W okolicy” (post FB)
      plik: 'ile-naprawde-okazja-' + o.id + '.png'
    };
  }
  // ---------- N339: „Na weekend” → obrazek: nazwa, duża kwota (TA SAMA co na karcie), podpis („za osobę”, „rodzina 2+2 zamiast 70 zł”, „za darmo”),
  // „Gdzie i kiedy” w ramce, rodzaj karty, pasek „SPRAWDŹ” + ilenaprawde.pl/weekend/<woj>. o = { id, t, kk, pod, rodzaj, gdzie, woj }
  function zWeekendu(o) {
    return {
      pyt: String(o.t || ''), a: '', k: String(o.kk || '0 zł').replace(/ /g, '\u00a0'), b: o.pod || '', kol: 'green', zalozenie: '',
      rada: o.gdzie || '', termin: o.rodzaj || 'Na weekend', pasek: 'SPRAWDŹ',   // N375: o.sc = '/w-tygodniu/' (zakładka W tygodniu)
      adres: DOMENA + (o.sc || '/weekend/') + o.woj, link: pelny((o.sc || '/weekend/') + o.woj + '/') + '#w-' + o.id, plik: 'ile-naprawde-' + (o.sc === '/w-tygodniu/' ? 'tydzien-' : 'weekend-') + o.id + '.png'
    };
  }
  // ---------- N233: porada z /oszczednosci/ → obrazek jak z kalkulatora: pytanie kalkulatora, „Zaoszczędzisz ok. X zł rocznie.”,
  // „co zmienić” = hasło porady, krótki adres kalkulatora (/N). Kwota = kwota roczna z rankingu (ta sama co na karcie, od 100 zł „ok.” – N229b).
  // p = { id, t (hasło), kw (zł na rok), kr (N235: założenie przykładu, pole krotko z RANKING), pyt (H1 kalkulatora), sc (ścieżka: /N albo /kalkulatory/<id>/) }
  function zPorady(p) {
    return {
      pyt: p.pyt || p.t, a: 'Zaoszczędzisz', k: +p.kw, b: 'rocznie.', kol: 'green', zalozenie: p.kr || '', rada: p.t,
      adres: DOMENA + String(p.sc || '/oszczednosci/').replace(/\/$/, ''), link: pelny(p.sc || '/oszczednosci/'), plik: 'ile-naprawde-' + p.id + '.png'
    };
  }

  // ---------- N239: „Co zdrożeje od 1 stycznia RRRR?” – suma „Typowy dom zapłaci X zł więcej” + 3 największe podwyżki roczne (lista w ramce)
  // z = { rok, a, kw (suma), b, kr (założenie sumy), sc (ścieżka strony), lista: [[nazwa, zł rocznie], …] }
  function zZmian(z, pyt) {   // N356: kwota sumy poniżej 100 zł z groszami, jak na stronie („52,40 zł”)
    return {
      pyt: pyt || 'Co drożeje od stycznia ' + z.rok + '?', a: z.a, k: (Math.abs(z.kw) < 99.995 && Math.abs(z.kw - Math.round(z.kw)) >= 0.005 ? Math.abs(z.kw).toLocaleString('pl-PL', { minimumFractionDigits: 2, maximumFractionDigits: 2 }) + '\u00a0zł' : kwotaKarty(z.kw)), b: z.b, kol: '', zalozenie: z.kr || '',   // k jak suma na stronie („48 zł”; od 100 zł „ok.” bez groszy)
      listaTyt: 'Największe podwyżki (rocznie):',
      lista: (z.lista || []).slice(0, 3).map(function (w) { return [w[0], '+' + kwotaKarty(w[1]), 'red', w[2] || '']; }),   // N239b: w[2] = dla kogo („paczka dziennie”)
      adres: DOMENA + String(z.sc).replace(/\/$/, ''), link: pelny(z.sc), plik: 'ile-naprawde-zmiany-' + z.rok + '.png'
    };
  }

  // ---------- fonty (IBM Plex Mono z polskimi znakami) – czekamy najwyżej 1,5 s, potem rysujemy czcionką systemową ----------
  var PL_ZN = 'ĄąĆćĘęŁłŃńÓóŚśŹźŻż zł 0123456789';
  // N237: fonty() = gotowe do rysowania: czcionki (najwyżej 1,5 s) ORAZ wczytane logo (img/app/ikona-512.png) – wołają je png(), test_obrazek.js i fb_porady_obrazki.js
  function fonty() { return Promise.all([czcionki(), logoWczytaj()]); }
  function czcionki() {
    if (!document.fonts || !document.fonts.load) return Promise.resolve();
    return Promise.race([
      Promise.all([document.fonts.load('700 40px "IBM Plex Mono"', PL_ZN), document.fonts.load('400 40px "IBM Plex Mono"', PL_ZN)]).catch(function () { }),
      new Promise(function (r) { setTimeout(r, 1500); })
    ]);
  }
  function wstepnie() { try { fonty(); } catch (e) { } }
  if (typeof requestIdleCallback === 'function') requestIdleCallback(wstepnie, { timeout: 4000 }); else setTimeout(wstepnie, 2500);

  function doSchowka(t) {
    return (navigator.clipboard && navigator.clipboard.writeText ? navigator.clipboard.writeText(t) : Promise.reject()).catch(function () {
      var e = document.createElement('textarea'); e.value = t; e.setAttribute('readonly', ''); e.style.position = 'fixed'; e.style.opacity = '0';
      document.body.appendChild(e); e.select(); try { document.execCommand('copy'); } catch (_) { } e.remove();
    });
  }
  function pobierz(blob, nazwa) {
    var u = URL.createObjectURL(blob), a = document.createElement('a'); a.href = u; a.download = nazwa; document.body.appendChild(a); a.click(); a.remove();
    setTimeout(function () { URL.revokeObjectURL(u); }, 30000);
  }
  function komunikat(m, t) { if (!m) return; m.textContent = t; clearTimeout(m._t); m._t = setTimeout(function () { m.textContent = ''; }, 7000); }

  // d = dane obrazka (zKalkulatora / rachunki.js), o = { msg: element komunikatu, tekst: tekst wiadomości przed linkiem }
  var zajete = false;
  var ZAPISANO = 'Obrazek zapisany, link skopiowany.';
  function png(d) { return fonty().then(function () { var cv = rysuj(d); return new Promise(function (r) { cv.toBlob(r, 'image/png'); }); }); }
  function wyslij(d, o) {
    o = o || {}; if (zajete) return Promise.resolve(); zajete = true;
    var msg = o.msg, tekst = (o.tekst ? o.tekst + ' ' : 'Sprawdź swoje: ') + d.link;
    var koniec = function () { zajete = false; };
    return png(d).then(function (blob) {
      if (!blob) { komunikat(msg, 'Ta przeglądarka nie umie zrobić obrazka.'); return; }
      var plik = null; try { plik = new File([blob], d.plik || 'ile-naprawde.png', { type: 'image/png' }); } catch (e) { plik = null; }
      var dotyk = window.matchMedia && matchMedia('(pointer:coarse)').matches;
      if (plik && dotyk && navigator.share && navigator.canShare && navigator.canShare({ files: [plik] })) {
        var udostepnij = function () { return navigator.share({ files: [plik], text: tekst }); };
        return udostepnij().catch(function (e) {
          if (e && e.name === 'AbortError') return;
          if (e && e.name === 'NotAllowedError' && msg) {   // przeglądarka chce świeżego dotknięcia (np. wolne wczytanie czcionki)
            msg.textContent = ''; var b = document.createElement('button'); b.type = 'button'; b.className = 'rst2'; b.textContent = 'Obrazek gotowy – udostępnij';
            b.onclick = function () { udostepnij().catch(function () { }); msg.textContent = ''; }; msg.appendChild(b); return;
          }
          pobierz(blob, plik.name); doSchowka(d.link); komunikat(msg, ZAPISANO);
        });
      }
      pobierz(blob, d.plik || 'ile-naprawde.png'); doSchowka(d.link);
      komunikat(msg, ZAPISANO);
    }).then(koniec, function () { koniec(); komunikat(msg, 'Nie udało się zrobić obrazka. Spróbuj jeszcze raz.'); });
  }
  // N234: „Zapisz obrazek w telefonie” – tylko plik PNG (bez okna udostępniania i bez schowka)
  function zapisz(d, o) {
    o = o || {}; if (zajete) return Promise.resolve(); zajete = true;
    var koniec = function () { zajete = false; };
    return png(d).then(function (blob) {
      if (!blob) { komunikat(o.msg, 'Ta przeglądarka nie umie zrobić obrazka.'); return; }
      pobierz(blob, d.plik || 'ile-naprawde.png'); komunikat(o.msg, 'Obrazek zapisany.');
    }).then(koniec, function () { koniec(); komunikat(o.msg, 'Nie udało się zrobić obrazka. Spróbuj jeszcze raz.'); });
  }

  window.ILE_OBRAZ = { bezDopisku: bezDopisku, zaokr: zaokr, rysuj: rysuj, zKalkulatora: zKalkulatora, zalNaObrazku: zalNaObrazku, zOkazji: zOkazji, zWeekendu: zWeekendu, zPorady: zPorady, zZmian: zZmian, kwotaKarty: kwotaKarty, adresKalk: adresKalk, link: pelny, wyslij: wyslij, zapisz: zapisz, fonty: fonty, W: W, H: H };
})();
