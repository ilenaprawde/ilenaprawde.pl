// Ile Naprawdę – N397: nowy układ kalkulatora (pola z ikonami od razu pod wynikiem). JEDEN mechanizm dla wszystkich: dane tutaj, wygląd uklad.css,
// przeglądarka uklad.js, strona zbuduj.js. Wzory i liczby zostają w dane.js – tu są tylko ikony, krótkie nazwy i wariant.
//   NOWY_UKLAD – id kalkulatorów, które mają nowy układ NA ŻYWO pod /kalkulatory/<id>/ (włącza Paweł; dziś pusta = żywe strony bez zmian)
//   PROBA      – id z próbą pod /proba/<id>/ (noindex, bez sitemap, linków i IndexNow); po decyzji Pawła → [] i strony znikają przy budowie
// UKLAD[id]: ik  = ikona pola (nazwa z ikony_strona.json); pole bez ikony dostaje „pencil”
//            n   = krótka nazwa pola [nazwa, dopisek] zamiast etykiety z dane.js (bez wpisu etykieta dzieli się sama: „Nazwa – dopisek” / „Nazwa (dopisek)”)
//            u   = jednostka w ramce pola zamiast długiej z dane.js („zł/kWh” → „zł”, gdy „za 1 kWh” jest w nazwie)
//            op  = wariant „porównanie”: wiersz na opcję { p: pole z ceną, ik, n, pod: za co cena, u: jednostka, w: początek wiersza rachunku z wynikiem }
//            dom = nagłówek pól wspólnych, kol = nagłówki kolumn opcji, zaawT = nazwa ustawień zaawansowanych (gdy część pól jest teraz na wierzchu)
// Test: node test_uklad.js (wyniki = żywa strona, pierwsze pole ≤ 600 px na 375 × 667, 320 px, 130% czcionki, klawiatura, czytnik).
'use strict';
const NOWY_UKLAD = [];
const PROBA = ['ogrzewanie', 'urzadzenie', 'zamiennik', 'papierosy', 'pensja-netto'];
const UKLAD = {
  ogrzewanie: {
    dom: 'Twój dom', kol: ['Twoja cena', 'Koszt na rok'], zaawT: 'Więcej: piec, kaloryczność opału, opłaty stałe',
    ik: { m: 'home', o: 'wall', gs: 'receipt', sc: 'wl-pompa', ke: 'wl-wegiel', kp: 'wl-pellet', pi: 'flame', q: 'checklist' },
    u: { gs: 'zł' }, n: { gs: ['Opłaty stałe za gaz', 'na miesiąc: abonament i dystrybucja'] },
    op: [
      { p: 'ek', ik: 'wl-wegiel', n: 'Ekogroszek', pod: 'za tonę', u: 'zł', w: 'Ekogroszek' },
      { p: 'g', ik: 'flame', n: 'Gaz', pod: 'za 1 kWh z dystrybucją', u: 'zł', w: 'Gaz' },
      { p: 'p', ik: 'wl-pompa', n: 'Pompa ciepła', pod: 'prąd, za 1 kWh', u: 'zł', w: 'Pompa ciepła' },
      { p: 'pe', ik: 'wl-pellet', n: 'Pellet', pod: 'za tonę', u: 'zł', w: 'Pellet' },
      { p: 'dr', ik: 'wl-drewno', n: 'Drewno', pod: 'za metr przestrzenny', u: 'zł', w: 'Drewno' }
    ],
    uw: 'Cenę 1 kWh gazu i prądu weź z faktury – razem z dystrybucją. Opłaty stałe za gaz zmienisz niżej, w „Więcej”.'
  },
  urzadzenie: { ik: { w: 'plug', h: 'clock', dn: 'calendar', p: 'bolt' }, u: { h: 'godz.', p: 'zł' }, n: { h: ['Ile godzin dziennie', 'kwadrans = 0,25'] } },
  zamiennik: { ik: { m: 'pill', z: 'wl-tabletka', n: 'package' }, n: { m: ['Znana marka', 'cena opakowania'], z: ['Zamiennik', 'cena opakowania'] } },
  papierosy: { ik: { c: 'smoking', n: 'calendar' } },
  'pensja-netto': { ik: { b: 'cash', m: 'user' }, n: { b: ['Pensja brutto', 'kwota z umowy, przed potrąceniami'] } }
};
module.exports = { NOWY_UKLAD, PROBA, UKLAD };
