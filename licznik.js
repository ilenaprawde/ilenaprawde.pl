// Ile Naprawdę – N332: liczniki użycia strony (zbiorcze, prywatne).
// Wysyłamy TYLKO „<zdarzenie> <id>” (np. „oblicz garaz”) do naszego Workera Cloudflare (navigator.sendBeacon) – bez liczb wpisanych
// w pola, bez adresu strony, bez cookies i bez localStorage. Worker liczy dzienne sumy (zdarzenie + id), bez IP i user-agenta.
// Zdarzenia: oblicz (pierwsza zmiana pola w kalkulatorze na wizytę), ulubione (dodanie gwiazdki), przypomnienie (.ics),
// udostepnij (przycisk „Udostępnij”), powiazany (klik w inny kalkulator z tej strony), dotyczy (kafelek „Co Cię dotyczy?”);
// N333: wejscie_ai <asystent> <id strony> – wejście z ChatGPT, Perplexity, Claude, Gemini, Copilot (utm_source albo odsyłacz).
// Blokada reklam / brak sendBeacon / błąd = nic się nie dzieje (strona działa bez licznika).
(function () {
  // jak licznik odwiedzin: bez testów automatycznych (?test=1, webdriver) i bez przeglądarki z wyborem „nie licz mnie” (?nieliczmnie – /prywatnosc/)
  try { if (navigator.webdriver || /[?&]test=1(&|$)/.test(location.search) || localStorage.getItem('nie_licz')) return; } catch (e) { /* brak pamięci = liczymy */ }
  var URL_L = 'https://ilenaprawde-bot.ilenaprawde.workers.dev/l';
  var ZD = { oblicz: 1, ulubione: 1, przypomnienie: 1, udostepnij: 1, powiazany: 1, dotyczy: 1 };
  var raz = {};
  var b = document.body || {}, ds = b.dataset || {};
  var kalk = ds.strona === 'kalk' && ds.id ? ds.id : '';
  var strona = kalk || (location.pathname.replace(/^\/+|\/+$/g, '').split('/')[0] || 'glowna');
  function slij(z, id) {
    try {
      id = String(id || '').toLowerCase();
      if (!ZD[z] || !/^[a-z0-9-]{1,48}$/.test(id) || !/[a-z]/.test(id)) return;   // id ze strony, nigdy liczby z pól
      if (raz[z + ' ' + id]) return; raz[z + ' ' + id] = 1;                          // każde zdarzenie najwyżej raz na wizytę
      if (navigator.sendBeacon) navigator.sendBeacon(URL_L, z + ' ' + id);
    } catch (e) { /* licznik nigdy nie psuje strony */ }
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
      if (navigator.sendBeacon) navigator.sendBeacon(URL_L, 'wejscie_ai ' + a + ' ' + id); } catch (e) { /* licznik nigdy nie psuje strony */ }
  }
  if (kalk) {
    var pole = function (e) { var t = e.target; if (t && t.closest && t.closest('#cf, .pola2, #zaaw, .kchips')) slij('oblicz', kalk); };
    document.addEventListener('input', pole, true);
    document.addEventListener('change', pole, true);
  }
  document.addEventListener('click', function (e) {
    var t = e.target && e.target.closest ? e.target.closest('a,button') : null;
    if (!t) return;
    var li = t.closest('[data-id]'), idLi = li ? li.getAttribute('data-id') : '';
    if (kalk && t.closest('.kchips')) slij('oblicz', kalk);
    if (t.id === 'ul-gw') { if (t.getAttribute('aria-pressed') !== 'true') slij('ulubione', kalk); return; }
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
