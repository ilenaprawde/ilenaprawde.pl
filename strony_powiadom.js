// Ile Naprawdę – N435 (decyzja właściciela 27.12.2026): „Na co czekasz?” na /okazje/ i „Powiadom mnie”.
//   • indeks()  – lista ofert do szukania i do powiadomień: okazje + „W okolicy” (te same karty co strona) + promocje na pizzę (tylko do szukania) → /okazje/szukaj.json
//   • blok()    – pole „Na co czekasz?” na /okazje/; przyciski „Powiadom mnie” tylko dla włączonego kanału (dane/powiadom.json) – bez martwych pól
//   • strona()  – /powiadom/ (potwierdzenie zapisu i „Usuń”; noindex, bez licznika i statystyk, bo w adresie jest jednorazowy kod)
//   • próba     – /proba/powiadom/: całość z atrapą zamiast wysyłki
// Przeglądarka: czekam.js. Dopasowanie: czekam_dopasuj.js, teksty: czekam_teksty.js (kopie w fabryce telegram/). Test: node test_powiadom.js
// Automat fabryki bierze ten sam indeks: node strony_powiadom.js --indeks <plik>
'use strict';
const fs = require('fs'), path = require('path');
const N214 = require('./strony_n214.js'), SW = require('./strony_weekend.js'), ST = require('./strony_tydzien.js'), SO = require('./strony_okolica.js');
const D = require('./czekam_dopasuj.js');
const czytaj = f => { try { return JSON.parse(fs.readFileSync(path.join(__dirname, f), 'utf8')); } catch (e) { return {}; } };
const WORKER = 'https://ilenaprawde-bot.ilenaprawde.workers.dev';
const ustawienia = () => { const u = czytaj('dane/powiadom.json'), bot = /^[A-Za-z0-9_]{5,32}$/.test(u.bot || '') ? u.bot : ''; return { szukaj: u.wyszukiwarka === true, email: u.email === true, telegram: u.telegram === true && !!bot, bot }; };
const zw = t => String(t || '').replace(/\u00a0/g, ' ').replace(/\s+/g, ' ').trim();

// co jeszcze jest na miejscu: tylko z opisu albo „w cenie” w warunkach (nie „bez sauny”, nie „sauna płatna osobno”)
function naMiejscu(k) {
  const o = zw(k.opis).toLowerCase().replace(/bez (saun|jacuzzi)\S*/g, ''), w = zw(k.war).toLowerCase(), jest = s => o.includes(s) || new RegExp(`${s}[^.,;]{0,12} w cenie|w cenie[^.]*${s}(?!\\S* (jest )?płatn)`).test(w), x = [...(jest('saun') ? ['sauna'] : []), ...(jest('jacuzzi') ? ['spa'] : [])];
  return x.length ? { x } : {};
}
function indeks(I, dzis, okolica) {
  const okol = SW.OKOL(), O = N214.naOkazjach(N214.okazje(I, dzis), okol), karty = [];
  O.forEach(o => { const z = I.okazjaZdanie(o, N214.kwota); karty.push({ i: o.id, t: o.t, o: '', m: o.miasto || '', k: '', p: zw(z.tekst), d: o.do || '', u: '/okazje/#o-' + o.id }); });
  const DO = okolica || SO.dane(SW.wczytaj(fs, dzis), ST.wczytaj(fs, dzis), I);
  if (okol) {
    const ob = SO.obrazek(DO.karty, dzis);
    DO.karty.forEach(k => { const x = ob[k.id], jedno = !k.stala && k.dni.length, d = k.okDo || (jedno ? k.dni[k.dni.length - 1].d : ''), kiedy = k.bezD ? '' : zw(x.gdzie).split(' · ').slice(1).join(' · ');
      karty.push(Object.assign({ i: k.id, t: k.t, o: k.org === k.t ? '' : zw(k.org), m: k.miasto, w: k.woj, k: k.kat, p: zw(x.kk + (x.pod ? ' ' + x.pod : '')) + (kiedy ? ' · ' + kiedy : ''), d, u: `/weekend/${k.woj}/#w-${k.id}` }, k.rodzaj === 'niedroga' ? { r: 'n' } : {}, naMiejscu(k))); });   // r: 'n' = zwykła niska cena, nie promocja – pokazujemy w wynikach, ale nie wysyłamy
  }
  (czytaj('dane/promocje_pizza.json').sieci || []).filter(s => s.ok && (s.promocje || []).some(p => (!p.do || p.do >= dzis) && (!p.od || p.od <= dzis))).forEach(s => karty.push({ i: 'pz-' + s.id, t: s.nazwa + ' – promocje na pizzę dziś', o: '', m: '', k: '', p: 'sprawdzone w regulaminie', d: '', u: '/promocje-pizza/#pz-' + s.id, z: 1 }));
  const miasta = [...new Set(DO.karty.map(k => k.miasto).concat(...SW.WOJ.map(([, s]) => { const m = SW.miastaWoj(s); return m.m.concat(m.g); })).filter(Boolean))].sort((a, b) => a.localeCompare(b, 'pl'));
  const marka = t => t.split(/: | – /)[0].replace(/\s*\([^)]*\)/g, '').trim();
  const NZ = czytaj('dane/powiadom_nazwy.json'), us = NZ.uslugi || [], znane = us.concat(NZ.miejsca || []), maja = new Set(znane.map(D.norm));
  I.OKAZJE.filter(o => o.stan !== 'usunieta_przez_pawla').map(o => marka(o.t)).forEach(n => { if (n.length <= 30 && (D.sprawdz(n) || 'ogolne') === 'ogolne' && !maja.has(D.norm(n))) { maja.add(D.norm(n)); znane.push(n); } });
  return { d: dzis, k: karty, m: miasta, n: znane, us };
}

const ZN = (h, n) => h.ikona(n, 'tik m');
function pola(u, h) {   // zwinięte do czasu „brak promocji”
  return `<div id="ck-brak" hidden>${u.email || u.telegram ? '<ul class="ck-nz" id="ck-nz" aria-label="Na co czekasz"></ul><button type="button" class="ck-w2 ck-dod" id="ck-dod">+ Dodaj kolejną</button>' : ''}<p class="ck-zg" id="ck-zg"></p>
${u.email ? `<form id="ck-f2" novalidate><label for="ck-e">Twój e-mail</label><input id="ck-e" name="email" type="email" autocomplete="email" inputmode="email" maxlength="120" placeholder="np. anna@poczta.pl"><input class="ck-pu" type="text" name="www" id="ck-www" tabindex="-1" autocomplete="off" aria-hidden="true"><button type="submit" class="cta" id="ck-b2">${ZN(h, 'bell')}Powiadom mnie</button></form>` : ''}
${u.telegram ? `<p class="ck-tg"><a class="cta ck-tgb" id="ck-tg" href="https://t.me/${u.bot}" target="_blank" rel="noopener">${ZN(h, 'send')}Powiadom mnie na Telegramie</a><span id="ck-tgn"></span></p>` : ''}
<p class="msg ck-msg" id="ck-msg2" role="status" aria-live="polite"></p>${u.email || u.telegram ? `<p class="ck-pr"><a href="${h.baza}/prywatnosc/#powiadomienia">Co zapisujemy i jak to usunąć?</a></p>` : ''}</div>`;
}
function blok(u, h, wersja, { proba = false } = {}) {
  if (!u.szukaj) return '';
  return `<section class="card ck" id="czekam" aria-labelledby="ck-h" data-w="${proba ? '' : WORKER}" data-i="${h.baza}/okazje/szukaj.json?v=${wersja}" data-bot="${u.telegram ? u.bot : ''}"${proba ? ' data-proba="1"' : ''}>
<h2 id="ck-h"><label for="ck-q">Na co czekasz?</label></h2>
<form id="ck-f" class="ck-r" role="search" action="#"><input id="ck-q" type="search" autocomplete="off" enterkeyhint="search" maxlength="220" placeholder="np. Netflix, Julinek"><button type="submit" class="cta">Sprawdź</button></form>
<noscript><p class="ck-n">To pole działa tylko z włączonym JavaScriptem.</p></noscript><div id="ck-pod" class="ck-pod" hidden></div>
<div id="ck-w" role="status" aria-live="polite"></div>
${pola(u, h)}</section>`;
}
const skrypty = V => `<script src="/czekam_dopasuj.js?v=${V('czekam_dopasuj.js')}" defer></script>\n<script src="/czekam_teksty.js?v=${V('czekam_teksty.js')}" defer></script>\n<script src="/czekam.js?v=${V('czekam.js')}" defer></script>`;
// /powiadom/ – z maila: ?t=<kod> potwierdzenie (jeden przycisk, samo otwarcie nic nie robi – linki otwierają też skanery poczty), ?u=<kod>&w=<chwila wysłania> „Usuń” (czekam.js)
const strona = (h, { proba = false } = {}) => `<section class="card ck-po" id="ck-po" data-w="${proba ? '' : WORKER}"><h1 id="ck-ph">Powiadomienia o okazjach</h1><p class="pyt" id="ck-pp">Chwileczkę…</p><noscript><p class="ck-n"><b>Włącz JavaScript w przeglądarce i otwórz link z maila jeszcze raz.</b> Bez tego niczego nie zapiszemy ani nie usuniemy.</p></noscript><ul class="ck-pl" id="ck-pl" hidden></ul><p class="ck-px" id="ck-px" role="status" aria-live="polite"></p><p id="ck-pb" hidden><button type="button" class="cta" id="ck-ok">Tak, powiadom mnie</button></p><p class="ck-pr"><a href="${h.baza}/okazje/">Zobacz okazje</a></p></section>`;

// /prywatnosc/ – wchodzi razem z funkcją (dane/powiadom.json); zdania muszą zgadzać się z kodem Workera (telegram/powiadom.mjs w fabryce)
function prywatnosc(u) {
  if (!u.email && !u.telegram) return '';
  const e = u.email, t = u.telegram, oba = e && t, ident = [e && 'adres e-mail', t && 'numer rozmowy w Telegramie'].filter(Boolean).join(' albo ');
  return `<h2 id="powiadomienia">5a. Powiadomienia o okazjach („Powiadom mnie”)</h2>
  <p><b>Po co:</b> żeby napisać do Ciebie, gdy pojawi się promocja, na którą czekasz. Do niczego innego tych danych nie używamy – to nie jest newsletter. <b>Podstawa prawna:</b> Twoja zgoda (art. 6 ust. 1 lit. a RODO). Możesz ją cofnąć w każdej chwili; nie zmienia to oceny wiadomości wysłanych wcześniej. Podanie danych jest dobrowolne.</p>
  <p><b>Co zapisujemy:</b> ${ident}, nazwy, na które czekasz (najwyżej 10), datę zapisu${e ? ' i potwierdzenia' : ''}, treść zdania, na które się zgadzasz, oraz które promocje już Ci wysłaliśmy (żeby nie pisać dwa razy o tym samym). Nie prosimy o imię ani inne dane – nie wpisuj ich w pole „Na co czekasz?”.</p>
  <p><b>Jak długo:</b> ${e ? 'Zapis mailem bez kliknięcia w link potwierdzający kasuje się sam po 24 godzinach. ' : ''}${e ? 'Potwierdzony zapis' : 'Zapis'} działa 12 miesięcy, potem kasuje się sam. Żeby nikt nie zasypał Cię mailami, przez najwyżej 24 godziny pamiętamy też ${e ? 'skrót (nieczytelny ciąg znaków) Twojego adresu, a przez godzinę ' : ''}skrót adresu IP.</p>
  <p><b>Jak usunąć:</b> ${[e && 'link „Usuń” przy nazwie albo „Usuń wszystkie” w mailu z okazją; przycisk rezygnacji w samej poczcie, jeśli go pokazuje, usuwa wszystkie Twoje powiadomienia', t && 'przycisk „Usuń” albo komenda /usun u bota na Telegramie'].filter(Boolean).join(', ')}, albo napisz na <a href="mailto:ilenaprawde@gmail.com">ilenaprawde@gmail.com</a>. Zapis kasujemy od razu.${t ? ' Gdy zablokujesz bota, też kasujemy Twoje zapisy.' : ''}${e ? ' Kasujemy je też sami, gdy Twoja skrzynka odrzuci nasz mail na stałe albo oznaczysz go jako spam, a Twoja poczta nam to przekaże.' : ''}</p>
  <p><b>Komu przekazujemy:</b> zapisy trzyma Cloudflare, Inc. (Workers KV).${e ? ' Maile wysyła usługa Resend (Plus Five Five, Inc., USA). Mail wychodzi z serwerów w Irlandii, ale Resend przechowuje dane w USA: Twój adres, treść maila (są w niej nazwy, na które czekasz) i informację, czy mail doszedł. Podstawą przekazania danych do USA są standardowe klauzule umowne i program EU-U.S. Data Privacy Framework (Ramy ochrony danych UE–USA). Resend trzyma maile i ich dziennik 30 dni, a kopie zapasowe do 7 dni dłużej. Usunięcie zapisu u nas nie skraca tego czasu. Gdy skrzynka odrzuci mail albo zgłosisz spam, Resend zapamięta Twój adres na liście zablokowanych, żeby nic więcej nie wysłać.' : ''}${t ? ' Wiadomości na Telegramie dostarcza Telegram według własnych zasad.' : ''} Nikomu nie sprzedajemy tych danych.</p>${e ? `
  <p><b>Bez śledzenia w mailach:</b> nie śledzimy otwarć ani kliknięć. Linki prowadzą prosto do ilenaprawde.pl. Dopisek „?z=powiadom” w adresie mówi nam tylko, ile wejść było z powiadomień, a nie czyje.</p>` : ''}
  <p>Zbiorczo, bez adresów, liczymy, na jakie promocje ludzie czekają (np. „Netflix – 12 osób”), żeby wiedzieć, czego szukać. Twoje prawa, także skarga do Prezesa UODO: punkt 9.</p>
  `;
}
const wstawPrywatnosc = (t, u) => { const x = prywatnosc(u); if (!x) return t; if (!t.includes('<h2>6. Hosting')) throw new Error('N435: /prywatnosc/ bez punktu 6 – nie wiem, gdzie wstawić punkt o powiadomieniach');
  const od = czytaj('dane/powiadom.json').od; return t.replace('<h2>6. Hosting', x + '<h2>6. Hosting').replace('(GitHub, Cloudflare, Telegram)', u.email ? '(GitHub, Cloudflare, Telegram, Resend)' : '(GitHub, Cloudflare, Telegram)').replace(/(Ostatnia aktualizacja: )[\d.]+/, (m, a) => /^\d{4}-\d\d-\d\d$/.test(od || '') ? a + `${+od.slice(8)}.${od.slice(5, 7)}.${od.slice(0, 4)}` : m); };

module.exports = { prywatnosc, wstawPrywatnosc, ustawienia, indeks, blok, strona, skrypty, WORKER };
if (require.main === module && process.argv[2] === '--indeks') {
  global.window = {}; require('./dane.js');
  const dzis = process.env.POWIADOM_DZIS || new Intl.DateTimeFormat('sv-SE', { timeZone: 'Europe/Warsaw' }).format(new Date());
  fs.writeFileSync(process.argv[3], JSON.stringify(Object.assign({ ustawienia: ustawienia() }, indeks(window.ILE, dzis))));
}
