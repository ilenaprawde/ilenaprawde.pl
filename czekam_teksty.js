// Ile Naprawdę – N435 „Powiadom mnie”: JEDNE teksty dla strony (/okazje/, /powiadom/, próba), maili i bota Telegram dla widzów.
// Kopia w fabryce: telegram/czekam_teksty.js – pilnuje jej silnik/test_powiadom.mjs (pliki muszą być identyczne).
// Zmieniasz zdanie zgody? Zmień też /prywatnosc/ (strony_zrodlo/prywatnosc.html) i sprawdź, czy zgadza się z kodem.
(function (root, f) { if (typeof module === 'object' && module.exports) module.exports = f(); else root.ILE_TEKSTY = f(); })(typeof self !== 'undefined' ? self : this, function () {
  'use strict';
  var STRONA = 'https://ilenaprawde.pl';
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  function data(d) { return d ? d.slice(8, 10) + '.' + d.slice(5, 7) + '.' + d.slice(0, 4) : ''; }
  // zdanie, na które człowiek się zgadza – to samo na stronie i w zapisie zgody
  // N438: x = jedna nazwa albo lista (do 5) – zdanie wymienia wszystkie
  function lista(x) { return [].concat(x); }
  function wCudz(L) { return L.map(function (h) { return '„' + h + '”'; }).join(', '); }
  function wTemacie(L) { var t = L.join(', '); return t.length <= 60 ? t : L[0] + ' i inne'; }
  function zgoda(x) { return lista(x).join(', ') + ': dziś brak promocji. Napiszemy do Ciebie tylko wtedy, gdy się pojawi. Zrezygnujesz jednym kliknięciem.'; }
  // odpowiedź strony po zapisie: zawsze ta sama – nie zdradza, czy adres już był zapisany
  var DZIEKI = 'Sprawdź pocztę i kliknij „Potwierdź”. Nie ma maila? Zajrzyj do zakładki Oferty i do spamu. Link działa 24 godziny.';
  // N438: limit liczy KAŻDY zapis z tym adresem (nowy, zapisany, cudzy) – to zdanie też niczego nie zdradza
  function limitAdresu(n) { return 'Na jeden adres wysyłamy najwyżej ' + n + ' maile na dobę. Kliknij „Potwierdź” w mailu, który już przyszedł, albo spróbuj jutro.'; }
  var POWODY = { pusty: 'Wpisz nazwę, np. Netflix albo Julinek.', dlugi: 'Wpisz krócej – sama nazwa wystarczy.', link: 'Wpisz samą nazwę, bez adresu strony.', dane: 'Nie wpisuj danych osobowych. Wystarczy nazwa, np. Netflix.',
    zakazane: 'Takich promocji nie szukamy (alkohol, tytoń, hazard, banki).', ogolne: 'To za ogólne. Dopisz nazwę albo miasto, np. „basen Gdańsk”.' };
  function kiedy(k, dzis) { return !k.d ? '' : k.d === dzis ? 'Kończy się dzisiaj.' : 'Do ' + data(k.d) + '.'; }
  function link(k) { var i = k.u.indexOf('#'); return STRONA + (i < 0 ? k.u + '?z=powiadom' : k.u.slice(0, i) + '?z=powiadom' + k.u.slice(i)); }

  var RAMA = 'margin:0;padding:24px 12px;background:#f3efe6;font-family:Arial,Helvetica,sans-serif;color:#1d1d1b', KARTA = 'max-width:480px;margin:0 auto;background:#fffdf7;border-radius:14px;padding:24px 22px',
    P = 'margin:0 0 16px;font-size:16px;line-height:1.5', GUZ = 'display:inline-block;background:#111;color:#fff;text-decoration:none;font-size:17px;font-weight:bold;padding:14px 22px;border-radius:10px', MALE = 'margin:18px 0 0;font-size:13px;line-height:1.5;color:#5c574c';
  // logo w mailu: stały plik z naszej strony, ten sam adres dla wszystkich (bez znacznika osoby – nie śledzimy otwarć)
  var LOGO = STRONA + '/img/app/ikona-192.png';
  function rama(tresc) { return '<!doctype html><html lang="pl"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width"></head><body style="' + RAMA + '"><div style="' + KARTA + '"><table role="presentation" cellpadding="0" cellspacing="0" border="0" style="margin:0 0 20px"><tr><td style="padding:0 12px 0 0"><img src="' + LOGO + '" width="56" height="56" alt="" style="display:block;border:0;border-radius:12px"></td><td style="font-size:18px;font-weight:bold;color:#1d1d1b;line-height:1.3">Ile Naprawdę</td></tr></table>' + tresc + '</div></body></html>'; }
  var H1 = 'margin:0 0 14px;font-size:22px;line-height:1.3', LI = 'margin:0 0 6px;font-size:17px;font-weight:bold;line-height:1.4', LINK = 'display:inline-block;padding:11px 0;font-size:16px;color:#1d1d1b';
  function ul(L) { return '<ul style="margin:0 0 16px;padding:0 0 0 22px">' + L.map(function (h) { return '<li style="' + LI + '">' + esc(h) + '</li>'; }).join('') + '</ul>'; }
  // moje = [{h, u}] – na co człowiek już czeka, z linkiem „Usuń”; wsz = link „Usuń wszystkie”. Trafia tylko do skrzynki właściciela, nigdy na stronę.
  function mojeHtml(moje, wsz) { return '<table role="presentation" cellpadding="0" cellspacing="0" border="0" style="width:100%;margin:0 0 8px">' + moje.map(function (x) { return '<tr><td style="border-top:1px dashed #b9b2a1;font-size:17px;font-weight:bold;line-height:1.4;padding:4px 12px 4px 0">' + esc(x.h) + '</td><td style="border-top:1px dashed #b9b2a1;text-align:right"><a href="' + esc(x.u) + '" style="' + LINK + '">Usuń</a></td></tr>'; }).join('') + '</table>' + (moje.length > 1 ? '<p style="margin:0"><a href="' + esc(wsz) + '" style="' + LINK + '">Usuń wszystkie</a></p>' : ''); }
  function mojeTekst(moje, wsz) { return moje.map(function (x) { return '• ' + x.h + ' – usuń: ' + x.u; }).join('\n') + (moje.length > 1 ? '\n\nUsuń wszystkie: ' + wsz : ''); }
  // o (niepotrzebne przy zwykłym zapisie): {jest: [nazwy, na które już czeka], wolne: ile się zmieści, moje, wsz}
  function mailPotwierdz(x, adres, o) {
    var L = lista(x), wiele = L.length > 1, pyt = wiele ? 'Powiadomić Cię o tych promocjach?' : 'Powiadomić Cię o promocji „' + L[0] + '”?'; o = o || {};
    var jest = o.jest && o.jest.length ? 'Na ' + wCudz(o.jest) + ' już czekasz.' : '', malo = o.moje && L.length > o.wolne ? 'Uwaga: można czekać najwyżej na 10 rzeczy. Zmieści się tylko: ' + wCudz(L.slice(0, o.wolne)) + '. Chcesz więcej? Najpierw usuń coś z listy na dole.' : '', po = wiele ? 'Potwierdzasz całą listę naraz. ' : 'Kliknij i potwierdź. ', dop = [jest, malo].filter(Boolean);
    return { temat: 'Potwierdź: ' + wTemacie(L), html: rama('<h1 style="' + H1 + '">' + esc(pyt) + '</h1>' + (wiele ? ul(L) : '') + '<p style="' + P + '">' + po + 'Napiszemy tylko wtedy, gdy pojawi się promocja.</p>' + dop.map(function (t) { return '<p style="' + P + '">' + esc(t) + '</p>'; }).join('') + '<p style="margin:0 0 16px"><a href="' + esc(adres) + '" style="' + GUZ + '">Potwierdź</a></p>'
      + '<p style="' + MALE + '">Link działa 24 godziny. Bez kliknięcia sami skasujemy ' + (o.moje || jest ? 'ten zapis' : 'Twój adres') + '. To nie Ty? Nic nie rób.</p>' + (malo ? '<p style="margin:22px 0 8px;font-size:16px">Na to już czekasz:</p>' + mojeHtml(o.moje, o.wsz) : '')),
      tekst: pyt + (wiele ? '\n\n' + L.map(function (h) { return '• ' + h; }).join('\n') : '') + '\n\nPotwierdź tutaj: ' + adres + '\n\n' + dop.map(function (t) { return t + '\n'; }).join('') + 'Napiszemy tylko wtedy, gdy pojawi się promocja.\nLink działa 24 godziny. Bez kliknięcia sami skasujemy ' + (o.moje || jest ? 'ten zapis' : 'Twój adres') + '. To nie Ty? Nic nie rób.' + (malo ? '\n\nNa to już czekasz:\n' + mojeTekst(o.moje, o.wsz) : '') + '\n\nIle Naprawdę – ilenaprawde.pl' };
  }
  // ktoś wpisał tylko nazwy, na które już czeka, albo ma komplet (nowe = to, co się nie zmieściło) – wie o tym tylko właściciel skrzynki, strona odpowiada zawsze tak samo.
  // N438: w tym mailu jest cała lista z „Usuń” – to jedyne miejsce, gdzie człowiek może coś usunąć, zanim przyjdzie pierwsza promocja
  function mailJuz(L, nowe, moje, wsz) {
    var pelno = nowe.length > 0, z = pelno ? 'Można czekać najwyżej na 10 rzeczy. Nie zapisaliśmy: ' + wCudz(nowe) + '. Usuń coś z listy i wpisz to jeszcze raz.' : 'Już czekasz na ' + wCudz(L) + '. Nic nie musisz robić – napiszemy, gdy pojawi się promocja.';
    return { temat: pelno ? 'Masz już 10 powiadomień' : 'Już czekasz na: ' + wTemacie(L), html: rama('<p style="' + P + '">' + esc(z) + '</p><p style="margin:22px 0 8px;font-size:16px">Twoja lista:</p>' + mojeHtml(moje, wsz)), tekst: z + '\n\nTwoja lista:\n' + mojeTekst(moje, wsz) + '\n\nIle Naprawdę – ilenaprawde.pl' };
  }
  // N438: G = [{h, karty, usun}] – jedna albo kilka nazw tej samej osoby w JEDNYM mailu; wsz = link „Usuń wszystkie” ('' = czeka tylko na to jedno)
  function mailOkazja(G, wsz, dzis) {
    var wiele = G.length > 1, N = G.map(function (g) { return g.h; }), tyt = wiele ? 'Są promocje, na które czekasz' : N[0] + ': jest promocja';
    return { temat: wiele ? 'Są promocje: ' + wTemacie(N) : tyt, html: rama('<h1 style="' + H1 + '">' + esc(tyt) + '</h1>' + G.map(function (g) {
      return (wiele ? '<h2 style="margin:18px 0 10px;font-size:19px;line-height:1.3">' + esc(g.h) + '</h2>' : '') + g.karty.map(function (k) {
        return '<div style="border-top:1px dashed #b9b2a1;padding:16px 0 18px"><p style="margin:0 0 6px;font-size:17px;font-weight:bold;line-height:1.4">' + esc(k.t) + '</p><p style="margin:0 0 6px;font-size:16px;line-height:1.5">' + esc(k.p) + '</p>' + (k.d ? '<p style="margin:0 0 12px;font-size:15px">' + esc(kiedy(k, dzis)) + '</p>' : '') + '<p style="margin:0"><a href="' + esc(link(k)) + '" style="' + GUZ + '">Zobacz ofertę</a></p></div>'; }).join(''); }).join('')
      + '<div style="border-top:1px dashed #b9b2a1;padding:14px 0 0"><p style="margin:0;font-size:15px;line-height:1.5;color:#5c574c">Piszemy, bo na to czekasz. Nie chcesz już?</p>' + G.map(function (g) { return '<p style="margin:0"><a href="' + esc(g.usun) + '" style="' + LINK + '">Usuń „' + esc(g.h) + '”</a></p>'; }).join('') + (wsz ? '<p style="margin:0"><a href="' + esc(wsz) + '" style="' + LINK + '">Usuń wszystkie, na które czekasz</a></p>' : '') + '</div>'),
      tekst: tyt + '\n\n' + G.map(function (g) { return (wiele ? g.h.toUpperCase() + '\n' : '') + g.karty.map(function (k) { return [k.t, k.p, kiedy(k, dzis), link(k)].filter(Boolean).join('\n'); }).join('\n\n'); }).join('\n\n') + '\n\nPiszemy, bo na to czekasz. Nie chcesz już?\n' + G.map(function (g) { return 'Usuń „' + g.h + '”: ' + g.usun; }).join('\n') + (wsz ? '\nUsuń wszystkie, na które czekasz: ' + wsz : '') + '\n\nIle Naprawdę – ilenaprawde.pl' };
  }
  function tgOkazja(G, dzis) { var wiele = G.length > 1; return '🔔 ' + (wiele ? 'Są promocje, na które czekasz' : G[0].h + ': jest promocja') + '\n\n' + G.map(function (g) { return (wiele ? '▪️ ' + g.h + '\n' : '') + g.karty.map(function (k) { return [k.t, k.p, kiedy(k, dzis), link(k)].filter(Boolean).join('\n'); }).join('\n\n'); }).join('\n\n'); }
  function tgZapis(x, doKiedy) { return '✅ Zapisane. Napiszemy tutaj, gdy pojawi się promocja: ' + wCudz(lista(x)) + '.\n\nZapis działa do ' + data(doKiedy) + '. Zrezygnujesz jednym kliknięciem.\nLista: /lista\nPrywatność: ' + STRONA + '/prywatnosc/#powiadomienia'; }
  var TG_POMOC = 'Napiszemy tu tylko wtedy, gdy pojawi się promocja, na którą czekasz.\n\nWejdź na ' + STRONA + '/okazje/, wpisz nazwę (np. Netflix) i naciśnij „Powiadom mnie na Telegramie”.\n\n/lista – na co czekasz\n/usun – usuń zapis';
  // hasło w linku t.me/<bot>?start=… (Telegram: najwyżej 64 znaki A–Z a–z 0–9 _ -); za długie z polskimi znakami → bez nich
  function b64(t) { var b = new TextEncoder().encode(t), s = ''; b.forEach(function (x) { s += String.fromCharCode(x); }); return btoa(s).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, ''); }
  function kod(h) { var k = b64(h); return k.length <= 64 ? k : b64(h.normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/ł/g, 'l').replace(/Ł/g, 'L').replace(/[^\x20-\x7e]/g, '')).slice(0, 64); }
  // N438: kilka nazw w jednym linku, gdy się mieszczą (64 znaki); jak nie – sama pierwsza → {k: kod, n: ile nazw}
  function kodListy(L) { var t = L.join(','), k = b64(t); if (L.length > 1 && k.length > 64) k = b64(t.normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/ł/g, 'l').replace(/Ł/g, 'L')); return L.length > 1 && k.length <= 64 ? { k: k, n: L.length } : { k: kod(L[0]), n: 1 }; }
  function odkoduj(k) { try { var s = atob(String(k).replace(/-/g, '+').replace(/_/g, '/')); return new TextDecoder('utf-8', { fatal: true }).decode(Uint8Array.from(s, function (c) { return c.charCodeAt(0); })); } catch (e) { return ''; } }
  return { STRONA: STRONA, zgoda: zgoda, DZIEKI: DZIEKI, limitAdresu: limitAdresu, wCudz: wCudz, kodListy: kodListy, POWODY: POWODY, data: data, kiedy: kiedy, link: link, mailPotwierdz: mailPotwierdz, mailJuz: mailJuz, mailOkazja: mailOkazja, tgOkazja: tgOkazja, tgZapis: tgZapis, TG_POMOC: TG_POMOC, kod: kod, odkoduj: odkoduj, esc: esc };
});
