// N352: „Ustaw przypomnienie” na KOMPUTERZE – mały wybór: „Kalendarz Google” albo „Inny kalendarz (plik)” (.ics jak dotąd).
// Na telefonie bez zmian (od razu plik .ics). Jedno źródło danych wydarzenia = treść pliku .ics: adres Google
// powstaje z tego samego tekstu .ics (icsNaGoogle), więc daty, godziny i opis są zawsze takie same w obu kalendarzach.
// Prywatność: do Google idzie tylko treść wydarzenia z naszej strony (tytuł, daty, opis, miejsce) – bez kwot
// wpisanych przez człowieka, bez id i bez znaczników; kartę Google otwiera człowiek (rel="noopener").
// Działa dla każdego linku a.ok-ics / a.we-ics (/okazje/, /weekend/, /weekend/<woj>/):
//   data-g = gotowy adres Google (budowa, zbuduj.js), a._ileIcs() = tekst .ics liczony w przeglądarce (okazje „zaczniesz dziś”) – wygrywa z data-g.
// Licznik „przypomnienie” (licznik.js) liczy pierwsze kliknięcie jak dotąd; ponowne kliknięcie przy „Inny kalendarz” ma data-ile-bez (bez drugiego zliczenia).
(function (glob) {
  'use strict';
  // --- .ics → adres Google Calendar (render?action=TEMPLATE) ---
  function rozwin(ics) { return String(ics).replace(/\r?\n[ \t]/g, ''); }   // linie zawinięte (RFC 5545)
  function odEsc(s) { return s.replace(/\\([\\;,nN])/g, function (m, c) { return c === 'n' || c === 'N' ? '\n' : c; }); }
  function pole(ev, nazwa) {
    var m = new RegExp('^' + nazwa + '((?:;[^:\\r\\n]*)?):(.*)$', 'm').exec(ev);
    return m ? { par: m[1], w: m[2] } : null;
  }
  function data(p) {   // DTSTART/DTEND → zapis Google; strefa: Z (UTC) albo TZID (ctz); VALUE=DATE = całodniowe
    if (!p) return null;
    var tz = /;TZID=([^;:]+)/.exec(p.par);
    return { w: p.w.trim(), tz: tz ? tz[1] : '' };
  }
  function icsNaGoogle(ics) {
    var t = rozwin(ics), i = t.indexOf('BEGIN:VEVENT'), j = t.indexOf('END:VEVENT');
    if (i < 0 || j < 0) return '';
    var ev = t.slice(i, j).replace(/BEGIN:VALARM[\s\S]*?END:VALARM\r?\n?/g, '');
    var s = data(pole(ev, 'DTSTART')), e = data(pole(ev, 'DTEND'));
    if (!s) return '';
    if (!e) e = s;
    var tz = s.tz || e.tz || 'Europe/Warsaw';
    var q = [['action', 'TEMPLATE'], ['text', odEsc((pole(ev, 'SUMMARY') || { w: '' }).w)], ['dates', s.w + '/' + e.w]];
    var opis = pole(ev, 'DESCRIPTION'), miejsce = pole(ev, 'LOCATION');
    if (opis) q.push(['details', odEsc(opis.w)]);
    if (miejsce) q.push(['location', odEsc(miejsce.w)]);
    q.push(['ctz', tz]);
    return 'https://calendar.google.com/calendar/render?' + q.map(function (x) { return x[0] + '=' + encodeURIComponent(x[1]).replace(/%2F/g, x[0] === 'dates' ? '/' : '%2F'); }).join('&');
  }
  var API = { icsNaGoogle: icsNaGoogle };
  if (typeof module === 'object' && module.exports) { module.exports = API; return; }
  glob.ILE_PRZYP = API;

  // --- przeglądarka: wybór tylko na komputerze (mysz/gładzik, bez dotyku jako głównego wskaźnika) ---
  var doc = glob.document;
  if (!doc || !glob.matchMedia) return;
  function komputer() { try { return glob.matchMedia('(hover: hover) and (pointer: fine)').matches; } catch (x) { return false; } }
  var dlg = null, zrodlo = null;
  function zbuduj() {
    dlg = doc.createElement('dialog');
    dlg.className = 'przyp';
    dlg.setAttribute('aria-labelledby', 'przyp-t');
    dlg.innerHTML = '<div class="przyp-w"><button type="button" class="przyp-x" aria-label="Zamknij">×</button>' +
      '<p id="przyp-t" class="przyp-t">Gdzie dodać przypomnienie?</p>' +
      '<a class="przyp-g" target="_blank" rel="noopener noreferrer" href="#">Kalendarz Google</a>' +
      '<button type="button" class="przyp-p">Inny kalendarz (plik)</button></div>';
    doc.body.appendChild(dlg);
    dlg.querySelector('.przyp-x').addEventListener('click', zamknij);
    dlg.querySelector('.przyp-g').addEventListener('click', function () { setTimeout(zamknij, 0); });
    dlg.querySelector('.przyp-p').addEventListener('click', function () {
      var a = zrodlo;
      zamknij();
      if (!a) return;
      a.setAttribute('data-ile-bez', '1');   // ten sam link co dziś (plik .ics); bez drugiego zliczenia i bez okienka
      a.click();
      setTimeout(function () { a.removeAttribute('data-ile-bez'); }, 0);
      var m = a.parentNode && a.parentNode.querySelector('.msg');
      if (m) m.textContent = 'Otwórz pobrany plik – wydarzenie doda się do kalendarza.';
    });
    dlg.addEventListener('click', function (e) { if (e.target === dlg) zamknij(); });   // klik w tło (treść jest w .przyp-w)
    dlg.addEventListener('close', function () { var a = zrodlo; zrodlo = null; if (a && a.focus) a.focus(); });   // Esc też: fokus wraca na przycisk
  }
  function zamknij() { if (dlg && dlg.open) dlg.close(); }
  function adresG(a) {
    try { if (typeof a._ileIcs === 'function') { var u = icsNaGoogle(a._ileIcs()); if (u) return u; } } catch (x) {}
    return a.getAttribute('data-g') || '';
  }
  doc.addEventListener('click', function (e) {
    var a = e.target && e.target.closest ? e.target.closest('a.ok-ics, a.we-ics') : null;
    if (!a || a.hasAttribute('data-ile-bez') || e.button || e.ctrlKey || e.metaKey || e.shiftKey || e.altKey) return;
    if (!komputer()) return;   // telefon: od razu plik .ics (jak dotąd)
    var g = adresG(a);
    if (!g || typeof (dlg || doc.createElement('dialog')).showModal !== 'function') return;   // brak danych / stara przeglądarka – plik jak dotąd
    e.preventDefault();   // bez stopPropagation: licznik.js liczy kliknięcie jak dotąd
    if (!dlg) zbuduj();
    zrodlo = a;
    dlg.querySelector('.przyp-g').href = g;
    var m = a.parentNode && a.parentNode.querySelector('.msg');
    if (m) m.textContent = '';
    dlg.showModal();
    dlg.querySelector('.przyp-g').focus();
  }, true);
})(typeof window !== 'undefined' ? window : this);
