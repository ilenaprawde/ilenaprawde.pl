// Ile Naprawdę – N332: liczniki użycia strony (zbiorcze, prywatne).
// Wysyłamy TYLKO „<zdarzenie> <id>” (np. „oblicz garaz”) do naszego Workera Cloudflare (navigator.sendBeacon) – bez liczb wpisanych
// w pola, bez adresu strony, bez cookies i bez localStorage. Worker liczy dzienne sumy (zdarzenie + id), bez IP i user-agenta.
// Zdarzenia: oblicz (pierwsza zmiana pola w kalkulatorze na wizytę), ulubione (dodanie gwiazdki), przypomnienie (.ics),
// udostepnij (przycisk „Udostępnij”), powiazany (klik w inny kalkulator z tej strony), dotyczy (kafelek „Co Cię dotyczy?”);
// N393: przyklad <id kalkulatora> – ktoś wstawił przykład z „Inne przykłady” (tylko nazwa kalkulatora, nie który przykład);
// N333: wejscie_ai <asystent> <id strony> – wejście z ChatGPT, Perplexity, Claude, Gemini, Copilot (utm_source albo odsyłacz).
// N344: „Szukaj ceny” na /ceny/ i /ceny/<dział>/ – szukaj_ceny (ktoś wpisał zapytanie i przestał pisać / nacisnął szukaj),
// szukaj_ceny_klik (kliknął wynik), szukaj_ceny_brak (zostało zapytanie bez wyniku); id = dział (ceny, zywnosc, paliwa…).
// Każde najwyżej raz na wizytę; NIGDY wpisany tekst ani nazwa klikniętej ceny – tylko zdarzenie + dział.
// N366: wejscie <id kalkulatora> – otwarcie strony kalkulatora (raz na wizytę) = mianownik: ile osób otworzyło kalkulator, a ile z nich
// coś zmieniło (oblicz). Wysyłka: sendBeacon, a gdy go brak albo odmówi (część przeglądarek w aplikacjach) – fetch keepalive bez cookies.
// Blokada reklam / brak sendBeacon / błąd = nic się nie dzieje (strona działa bez licznika).
(function () {
  // jak licznik odwiedzin: bez testów automatycznych (?test=1, webdriver) i bez przeglądarki z wyborem „nie licz mnie” (?nieliczmnie – /prywatnosc/)
  try { if (navigator.webdriver || /[?&]test=1(&|$)/.test(location.search) || localStorage.getItem('nie_licz')) return; } catch (e) { /* brak pamięci = liczymy */ }
  var URL_L = 'https://ilenaprawde-bot.ilenaprawde.workers.dev/l';
  var ZD = { wejscie: 1, oblicz: 1, ulubione: 1, przypomnienie: 1, udostepnij: 1, powiazany: 1, dotyczy: 1, przyklad: 1, szukaj_ceny: 1, szukaj_ceny_klik: 1, szukaj_ceny_brak: 1, czekam_jest: 1, czekam_brak: 1, czekam_zapis: 1 };
  var raz = {};
  var b = document.body || {}, ds = b.dataset || {};
  var kalk = ds.strona === 'kalk' && ds.id ? ds.id : '';
  var strona = kalk || (location.pathname.replace(/^\/+|\/+$/g, '').split('/')[0] || 'glowna');
  function slij(z, id) {
    try {
      id = String(id || '').toLowerCase();
      if (!ZD[z] || !/^[a-z0-9-]{1,48}$/.test(id) || !/[a-z]/.test(id)) return;   // id ze strony, nigdy liczby z pól
      if (raz[z + ' ' + id]) return; raz[z + ' ' + id] = 1;                          // każde zdarzenie najwyżej raz na wizytę
      wyslij(z + ' ' + id);
    } catch (e) { /* licznik nigdy nie psuje strony */ }
  }
  // N366: sendBeacon zwraca false (kolejka pełna / przeglądarka w aplikacji odmawia) albo go nie ma → fetch keepalive, bez cookies
  function wyslij(t) {
    try { if (navigator.sendBeacon && navigator.sendBeacon(URL_L, t)) return; } catch (e) { /* dalej fetch */ }
    try { if (window.fetch) fetch(URL_L, { method: 'POST', body: t, keepalive: true, mode: 'no-cors', credentials: 'omit' }).catch(function () {}); } catch (e) { /* nic */ }
  }
  // N333: wejście człowieka z asystenta AI – utm_source w adresie ALBO odsyłacz (domena) – jedno zdarzenie na wejście, nigdy oba.
  // Wysyłamy tylko nazwę asystenta z listy i id strony (bez pełnego adresu, parametrów i odsyłacza). Asystent nierozpoznany = „nieznany”.
  try {
    var AI_H = { 'chatgpt.com': 'chatgpt', 'chat.openai.com': 'chatgpt', 'perplexity.ai': 'perplexity', 'claude.ai': 'claude',
      'gemini.google.com': 'gemini', 'bard.google.com': 'gemini', 'copilot.microsoft.com': 'copilot', 'copilot.cloud.microsoft': 'copilot' };
    var AI_U = { 'chatgpt.com': 'chatgpt', chatgpt: 'chatgpt', openai: 'chatgpt', 'openai.com': 'chatgpt', perplexity: 'perplexity', 'perplexity.ai': 'perplexity',
      claude: 'claude', 'claude.ai': 'claude', anthropic: 'claude', gemini: 'gemini', 'gemini.google.com': 'gemini', copilot: 'copilot', 'copilot.microsoft.com': 'copilot', 'copilot.com': 'copilot' };
    var aiHost = function (h) { h = String(h || '').toLowerCase().replace(/^www\./, ''); for (var d in AI_H) { if (h === d || h.slice(-d.length - 1) === '.' + d) return AI_H[d]; } return ''; };
    var um = /[?&]utm_source=([^&#]*)/i.exec(location.search), us = um ? decodeURIComponent(um[1].replace(/\+/g, ' ')).toLowerCase().trim() : '';
    var asy = us ? (AI_U[us] || aiHost(us) || (/(^|[^a-z])(ai|gpt|llm|chatbot|assistant|grok|deepseek|mistral|kagi|you\.com)([^a-z]|$)/.test(us) ? 'nieznany' : '')) : '';
    if (!us && document.referrer) { var rh = ''; try { rh = new URL(document.referrer).hostname; } catch (x) {} asy = aiHost(rh); }
    if (asy) setTimeout(function () { slijAi(asy); }, 0);
  } catch (e) { /* nic */ }
  function slijAi(a) {
    try { var id = String(strona).toLowerCase(); if (!/^[a-z0-9-]{1,48}$/.test(id) || !/[a-z]/.test(id)) id = 'inna';
      wyslij('wejscie_ai ' + a + ' ' + id); } catch (e) { /* licznik nigdy nie psuje strony */ }
  }
  if (kalk) {
    slij('wejscie', kalk);   // N366: otwarcie kalkulatora (raz na wizytę)
    var pole = function (e) { var t = e.target; if (t && t.closest && t.closest('#cf, .pola2, #zaaw, .kchips')) slij('oblicz', kalk); };
    document.addEventListener('input', pole, true);
    document.addEventListener('change', pole, true);
  }
  // N435: „Na co czekasz?” (/okazje/) – tylko zdarzenie: była oferta / brak promocji / kliknięte „Powiadom mnie”; nigdy wpisany tekst ani e-mail
  document.addEventListener('czekam', function (e) { if (/^(jest|brak|zapis)$/.test(e.detail)) slij('czekam_' + e.detail, 'okazje'); });
  // N344: „Szukaj ceny” – patrzymy tylko, CZY jest wynik (.czs-r) albo komunikat „nie śledzimy” (.czs-0), nie co wpisano
  var dzial = (/^\/ceny\/([a-z-]{2,30})\/?$/.exec(location.pathname) || [])[1] || 'ceny', czT = null;
  function czStan() {
    var q = document.getElementById('czq'), w = document.getElementById('czw');
    if (!q || !w || !q.value.trim()) return;
    slij('szukaj_ceny', dzial);
    if (w.querySelector('.czs-0') && !w.querySelector('.czs-r')) slij('szukaj_ceny_brak', dzial);
  }
  document.addEventListener('input', function (e) {
    if (!e.target || e.target.id !== 'czq') return;
    clearTimeout(czT); czT = setTimeout(czStan, 1200);   // liczymy dopiero, gdy człowiek przestał pisać (nie każdą literę)
  }, true);
  document.addEventListener('submit', function (e) { if (e.target && e.target.id === 'czf') { clearTimeout(czT); czStan(); } });   // po obsłudze formularza (wyniki już są)
  if (/^\/ceny\//.test(location.pathname) && /[?&]q=/.test(location.search)) setTimeout(czStan, 1200);   // wejście z kafelka „Ceny dziś: …” (?q=)
  document.addEventListener('click', function (e) {
    var t = e.target && e.target.closest ? e.target.closest('a,button') : null;
    if (!t) return;
    if (t.classList.contains('czs-r')) { clearTimeout(czT); slij('szukaj_ceny', dzial); slij('szukaj_ceny_klik', dzial); return; }
    var li = t.closest('[data-id]'), idLi = li ? li.getAttribute('data-id') : '';
    if (kalk && t.closest('.kchips')) slij('oblicz', kalk);
    if (kalk && t.matches('#przyklady button.w')) { slij('przyklad', kalk); return; }   // N393
    if (t.id === 'ul-gw') { if (t.getAttribute('aria-pressed') !== 'true') slij('ulubione', kalk); return; }
    if (t.hasAttribute('data-ile-bez')) return;   // N352: „Inny kalendarz (plik)” – to samo kliknięcie już policzone
    if (t.classList.contains('ok-ics') || /\.ics$/.test(t.getAttribute('href') || '')) { slij('przypomnienie', idLi || strona); return; }
    if (t.id === 'share' || t.id === 'mr-obr' || t.classList.contains('rk-obr') || t.classList.contains('ok-obr')) {
      slij('udostepnij', t.id === 'share' ? kalk || strona : t.id === 'mr-obr' ? 'moje-rachunki' : idLi || strona); return; }
    if (t.classList.contains('dt-k')) { slij('dotyczy', t.getAttribute('data-t')); return; }
    if (t.tagName === 'A' && kalk) {
      var u; try { u = new URL(t.href, location.href); } catch (x) { return; }
      var m = u.host === location.host && /^\/kalkulatory\/([a-z0-9-]+)\/?$/.exec(u.pathname);
      if (m && m[1] !== kalk) slij('powiazany', m[1]);
    }
  }, true);
})();
