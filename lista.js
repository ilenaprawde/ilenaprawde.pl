// Ile Naprawdę – zwarta lista „jedna linia → szczegóły po dotknięciu” (N277 /oszczednosci/, N278 /okazje/ – ten sam mechanizm).
// Pozycja = element .rk z przyciskiem .rk-x (aria-expanded, aria-controls) i szczegółami .rk-d. Dotknięcie linii rozwija szczegóły,
// otwarta najwyżej jedna pozycja na stronie. Adres z #<id pozycji> (np. /oszczednosci/#r-led, /okazje/#o-spotify-nowi – linki z FB,
// tygodnika, kalendarza) przewija do pozycji i sam ją rozwija. Bez JS szczegóły są widoczne (zwijanie włącza klasa .js na <html>).
(function () {
  function otworz(li, on) {
    if (!li) return;
    if (on) document.querySelectorAll('.rk.otw').forEach(function (x) { if (x !== li) otworz(x, false); });
    li.classList.toggle('otw', on);
    var b = li.querySelector('.rk-x'); if (b) b.setAttribute('aria-expanded', String(on));
  }
  document.querySelectorAll('.rk .rk-x').forEach(function (b) {
    b.addEventListener('click', function () {
      var li = b.closest('.rk'), on = !li.classList.contains('otw');
      otworz(li, on);
      if (on) { var r = li.getBoundingClientRect(); if (r.top < 64) window.scrollTo({ top: r.top + window.scrollY - 64 }); }   // otwarcie niższej pozycji zamyka wyższą – linia zostaje na ekranie
    });
  });
  function zKotwicy(smooth) {
    var id = ''; try { id = decodeURIComponent(location.hash.slice(1)); } catch (e) { }
    var li = /^[a-z]-[a-z0-9-]+$/.test(id) && document.getElementById(id);
    if (!li || !li.classList.contains('rk') || li.hidden) return null;
    otworz(li, true);
    setTimeout(function () { li.scrollIntoView({ block: 'start', behavior: smooth ? 'smooth' : 'auto' }); }, 30);
    return li;
  }
  window.addEventListener('hashchange', function () { zKotwicy(true); });
  window.ILE_LISTA = { otworz: otworz, zKotwicy: zKotwicy };
})();
