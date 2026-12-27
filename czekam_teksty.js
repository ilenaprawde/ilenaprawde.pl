// Ile Naprawdę – N435 „Powiadom mnie”: JEDNE teksty dla strony (/okazje/, /powiadom/, próba), maili i bota Telegram dla widzów.
// Kopia w fabryce: telegram/czekam_teksty.js – pilnuje jej silnik/test_powiadom.mjs (pliki muszą być identyczne).
// Zmieniasz zdanie zgody? Zmień też /prywatnosc/ (strony_zrodlo/prywatnosc.html) i sprawdź, czy zgadza się z kodem.
(function (root, f) { if (typeof module === 'object' && module.exports) module.exports = f(); else root.ILE_TEKSTY = f(); })(typeof self !== 'undefined' ? self : this, function () {
  'use strict';
  var STRONA = 'https://ilenaprawde.pl';
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  function data(d) { return d ? d.slice(8, 10) + '.' + d.slice(5, 7) + '.' + d.slice(0, 4) : ''; }
  // zdanie, na które człowiek się zgadza – to samo na stronie i w zapisie zgody
  function zgoda(h) { return h + ': dziś brak promocji. Napiszemy do Ciebie tylko wtedy, gdy się pojawi. Zrezygnujesz jednym kliknięciem.'; }
  var POWODY = { pusty: 'Wpisz nazwę, np. Netflix albo Julinek.', dlugi: 'Wpisz krócej – sama nazwa wystarczy.', link: 'Wpisz samą nazwę, bez adresu strony.', dane: 'Nie wpisuj danych osobowych. Wystarczy nazwa, np. Netflix.',
    zakazane: 'Takich promocji nie szukamy (alkohol, tytoń, hazard, banki).', ogolne: 'To za ogólne. Dopisz nazwę albo miasto, np. „basen Gdańsk”.' };
  function kiedy(k, dzis) { return !k.d ? '' : k.d === dzis ? 'Kończy się dzisiaj.' : 'Do ' + data(k.d) + '.'; }
  function link(k) { var i = k.u.indexOf('#'); return STRONA + (i < 0 ? k.u + '?z=powiadom' : k.u.slice(0, i) + '?z=powiadom' + k.u.slice(i)); }

  var RAMA = 'margin:0;padding:24px 12px;background:#f3efe6;font-family:Arial,Helvetica,sans-serif;color:#1d1d1b', KARTA = 'max-width:480px;margin:0 auto;background:#fffdf7;border-radius:14px;padding:24px 22px',
    P = 'margin:0 0 16px;font-size:16px;line-height:1.5', GUZ = 'display:inline-block;background:#111;color:#fff;text-decoration:none;font-size:17px;font-weight:bold;padding:14px 22px;border-radius:10px', MALE = 'margin:18px 0 0;font-size:13px;line-height:1.5;color:#5c574c';
  // logo w mailu: stały plik z naszej strony, ten sam adres dla wszystkich (bez znacznika osoby – nie śledzimy otwarć)
  var LOGO = STRONA + '/img/app/ikona-192.png';
  function rama(tresc) { return '<!doctype html><html lang="pl"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width"></head><body style="' + RAMA + '"><div style="' + KARTA + '"><table role="presentation" cellpadding="0" cellspacing="0" border="0" style="margin:0 0 20px"><tr><td style="padding:0 12px 0 0"><img src="' + LOGO + '" width="56" height="56" alt="" style="display:block;border:0;border-radius:12px"></td><td style="font-size:18px;font-weight:bold;color:#1d1d1b;line-height:1.3">Ile Naprawdę</td></tr></table>' + tresc + '</div></body></html>'; }
  function mailPotwierdz(h, adres) {
    return { temat: 'Potwierdź: ' + h, html: rama('<h1 style="margin:0 0 14px;font-size:22px;line-height:1.3">Powiadomić Cię o promocji „' + esc(h) + '”?</h1><p style="' + P + '">Kliknij i potwierdź. Napiszemy tylko wtedy, gdy pojawi się promocja.</p><p style="margin:0 0 16px"><a href="' + esc(adres) + '" style="' + GUZ + '">Potwierdź</a></p>'
      + '<p style="' + MALE + '">Link działa 24 godziny. Bez kliknięcia sami skasujemy Twój adres. To nie Ty? Nic nie rób.</p>'),
      tekst: 'Powiadomić Cię o promocji „' + h + '”?\n\nPotwierdź tutaj: ' + adres + '\n\nNapiszemy tylko wtedy, gdy pojawi się promocja.\nLink działa 24 godziny. Bez kliknięcia sami skasujemy Twój adres. To nie Ty? Nic nie rób.\n\nIle Naprawdę – ilenaprawde.pl' };
  }
  // ktoś wpisał hasło, na które już czeka, albo ma komplet – wie o tym tylko właściciel skrzynki, strona odpowiada zawsze tak samo
  function mailJuz(h, pelno) {
    var z = pelno ? 'Masz już 10 powiadomień – to najwięcej, ile można. Usuń któreś linkiem „Usuń” w mailu od nas i wpisz „' + h + '” jeszcze raz.' : 'Już czekasz na „' + h + '”. Nic nie musisz robić – napiszemy, gdy pojawi się promocja.';
    return { temat: pelno ? 'Masz już 10 powiadomień' : 'Już czekasz na: ' + h, html: rama('<p style="' + P + '">' + esc(z) + '</p>'), tekst: z + '\n\nIle Naprawdę – ilenaprawde.pl' };
  }
  function mailOkazja(h, karty, usun, dzis) {
    return { temat: h + ': jest promocja', html: rama('<h1 style="margin:0 0 14px;font-size:22px;line-height:1.3">' + esc(h) + ': jest promocja</h1>' + karty.map(function (k) {
      return '<div style="border-top:1px dashed #b9b2a1;padding:16px 0 18px"><p style="margin:0 0 6px;font-size:17px;font-weight:bold;line-height:1.4">' + esc(k.t) + '</p><p style="margin:0 0 6px;font-size:16px;line-height:1.5">' + esc(k.p) + '</p>' + (k.d ? '<p style="margin:0 0 12px;font-size:15px">' + esc(kiedy(k, dzis)) + '</p>' : '') + '<p style="margin:0"><a href="' + esc(link(k)) + '" style="' + GUZ + '">Zobacz ofertę</a></p></div>'; }).join('')
      + '<p style="' + MALE + '">Piszemy, bo czekasz na „' + esc(h) + '”. Nie chcesz? <a href="' + esc(usun) + '" style="color:#1d1d1b">Usuń</a> – jedno kliknięcie i kasujemy ten zapis.</p>'),
      tekst: h + ': jest promocja\n\n' + karty.map(function (k) { return [k.t, k.p, kiedy(k, dzis), link(k)].filter(Boolean).join('\n'); }).join('\n\n') + '\n\nPiszemy, bo czekasz na „' + h + '”. Usuń ten zapis jednym kliknięciem: ' + usun + '\n\nIle Naprawdę – ilenaprawde.pl' };
  }
  function tgOkazja(h, karty, dzis) { return '🔔 ' + h + ': jest promocja\n\n' + karty.map(function (k) { return [k.t, k.p, kiedy(k, dzis), link(k)].filter(Boolean).join('\n'); }).join('\n\n'); }
  function tgZapis(h, doKiedy) { return '✅ Zapisane. Napiszemy tutaj, gdy pojawi się promocja „' + h + '”.\n\nZapis działa do ' + data(doKiedy) + '. Zrezygnujesz jednym kliknięciem.\nLista: /lista\nPrywatność: ' + STRONA + '/prywatnosc/#powiadomienia'; }
  var TG_POMOC = 'Napiszemy tu tylko wtedy, gdy pojawi się promocja, na którą czekasz.\n\nWejdź na ' + STRONA + '/okazje/, wpisz nazwę (np. Netflix) i naciśnij „Powiadom mnie na Telegramie”.\n\n/lista – na co czekasz\n/usun – usuń zapis';
  // hasło w linku t.me/<bot>?start=… (Telegram: najwyżej 64 znaki A–Z a–z 0–9 _ -); za długie z polskimi znakami → bez nich
  function b64(t) { var b = new TextEncoder().encode(t), s = ''; b.forEach(function (x) { s += String.fromCharCode(x); }); return btoa(s).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, ''); }
  function kod(h) { var k = b64(h); return k.length <= 64 ? k : b64(h.normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/ł/g, 'l').replace(/Ł/g, 'L').replace(/[^\x20-\x7e]/g, '')).slice(0, 64); }
  function odkoduj(k) { try { var s = atob(String(k).replace(/-/g, '+').replace(/_/g, '/')); return new TextDecoder('utf-8', { fatal: true }).decode(Uint8Array.from(s, function (c) { return c.charCodeAt(0); })); } catch (e) { return ''; } }
  return { STRONA: STRONA, zgoda: zgoda, POWODY: POWODY, data: data, kiedy: kiedy, link: link, mailPotwierdz: mailPotwierdz, mailJuz: mailJuz, mailOkazja: mailOkazja, tgOkazja: tgOkazja, tgZapis: tgZapis, TG_POMOC: TG_POMOC, kod: kod, odkoduj: odkoduj, esc: esc };
});
