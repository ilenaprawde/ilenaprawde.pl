#!/usr/bin/env node
// Ile Naprawdę – N259 (SZKIC, gałąź n259-tygodnik-mail – NIE wdrożone): Tygodnik mailem.
// Mail powstaje automatem z TEGO SAMEGO zrzutu co strona /tydzien/RRRR-MM-DD/ (dane/tydzien/<data>.json) – te same liczby,
// zero ręcznego pisania. Wynik: temat, wersja HTML (proste style w linii, bez obrazków z zewnątrz, bez pikseli śledzących)
// i wersja tekstowa. Linki mają ?z=mail (licznik odwiedzin jak ?z=obraz – bez cookies). Stopka: {{ unsubscribe }} = link
// wypisu wstawiany przez usługę mailową (Brevo; w innej usłudze – jej znacznik).
// Użycie (repo strony):  node tygodnik_mail.js [RRRR-MM-DD] [--katalog work/mail]
//   bez daty – ostatnia niedziela; brak zrzutu na dysku → podgląd z dzisiejszych cen (plik nie jest zapisywany w dane/).
// Wysyłka (dopiero po decyzji Pawła): fabryka – krok w ceny_dzis w niedzielę po zrzucie; API usługi z kluczem z sekretu Actions.
'use strict';
const fs = require('fs'), path = require('path');
global.window = {};
require('./dane.js');
const I = window.ILE, SC = require('./strony_ceny.js'), N214 = require('./strony_n214.js');
const ORIGIN = 'https://ilenaprawde.pl', Z_MAIL = 'z=mail';
const arg = process.argv.slice(2);
const KAT = arg.includes('--katalog') ? arg[arg.indexOf('--katalog') + 1] : 'work/mail';
const czytaj = (f, d) => { try { return JSON.parse(fs.readFileSync(f, 'utf8')); } catch (e) { return d; } };
const esc = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const MIES = ['stycznia', 'lutego', 'marca', 'kwietnia', 'maja', 'czerwca', 'lipca', 'sierpnia', 'września', 'października', 'listopada', 'grudnia'];
const dluga = iso => `${+iso.slice(8, 10)} ${MIES[+iso.slice(5, 7) - 1]} ${iso.slice(0, 4)}`;
const link = (u, z = Z_MAIL) => ORIGIN + u + (u.includes('?') ? '&' : '?') + z;

const dzis = new Intl.DateTimeFormat('sv-SE', { timeZone: 'Europe/Warsaw' }).format(new Date());
const data = arg.find(a => /^\d{4}-\d{2}-\d{2}$/.test(a)) || SC.niedziela(dzis);
let Z = czytaj(`dane/tydzien/${data}.json`, null), podglad = false;
if (!Z) {   // podgląd przed pierwszym tygodnikiem: te same funkcje co zbuduj.js, nic nie zapisujemy w dane/
  const P = SC.pozycje(I, czytaj('dane/ceny_dzis.json', { pozycje: [] }), czytaj('dane/ceny_sprawdzone.json', {}), dzis).P;
  Z = SC.tydzienZrzut(I, P, N214.ranking(I), data, dzis); podglad = true;
}

const zm = Z.zmiany || [], ok = Z.okazja, por = Z.porada;
const okZd = ok ? (ok.start ? `${ok.za} ${ok.kk}. ${ok.zb}` : `${ok.za || ''} ${ok.kk || ''} ${ok.zb || ''}`).replace(/\s+/g, ' ').trim() : '';   // N252: zdanie wg rodzaju (jak na /okazje/)
const temat = zm.length ? `Co potaniało, co podrożało? ${zm[0].zd.replace(/\s*–.*$/, '')}` : `Tygodnik Ile Naprawdę – ${dluga(Z.data)}`;
const zapowiedz = zm.length ? `${zm.length} ${zm.length === 1 ? 'zmiana' : zm.length < 5 ? 'zmiany' : 'zmian'} cen w tym tygodniu${ok ? ', dobra okazja' : ''}${por ? ' i porada' : ''}.` : 'W tym tygodniu ceny bez zmian – jest za to okazja i porada.';

const S = { body: 'margin:0;padding:0;background:#F5F3EE;font-family:Arial,Helvetica,sans-serif;color:#1C1B19',
  karta: 'max-width:560px;margin:0 auto;background:#FFFFFF;padding:24px 20px;border-radius:12px',
  h1: 'font-size:22px;line-height:1.3;margin:0 0 8px', h2: 'font-size:17px;margin:24px 0 8px', p: 'font-size:15px;line-height:1.55;margin:0 0 10px',
  mut: 'font-size:13px;line-height:1.5;color:#5C574F;margin:0 0 8px', a: 'color:#C2410C;font-weight:bold', li: 'font-size:15px;line-height:1.5;margin:0 0 10px' };
const html = `<!doctype html><html lang="pl"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width"><title>${esc(temat)}</title></head>
<body style="${S.body}"><div style="display:none;max-height:0;overflow:hidden">${esc(zapowiedz)}</div>
<div style="padding:16px 8px"><div style="${S.karta}">
<p style="${S.mut}">Tygodnik Ile Naprawdę · niedziela, ${dluga(Z.data)}</p>
<h1 style="${S.h1}">Co potaniało, co podrożało?</h1>
<p style="${S.p}">${esc(zapowiedz)} Każda zmiana przeliczona na złotówki.</p>
${zm.length ? `<h2 style="${S.h2}">Zmiany tygodnia</h2><ol style="padding-left:20px;margin:0">
${zm.map(t => `<li style="${S.li}">${esc(t.zd)}${t.link ? ` <a style="${S.a}" href="${link(t.link)}">Sprawdź swoje</a>` : ''}</li>`).join('\n')}
</ol>` : ''}
${ok ? `<h2 style="${S.h2}">Dobra okazja</h2><p style="${S.p}"><b>${esc(ok.t)}</b><br>${esc(okZd)}</p>
<p style="${S.mut}">Dla kogo: ${esc(ok.dla)}${ok.do ? ` · do ${ok.do.split('-').reverse().join('.')}` : ''}</p><p style="${S.p}"><a style="${S.a}" href="${link('/okazje/')}">Wszystkie okazje</a></p>` : ''}
${por ? `<h2 style="${S.h2}">Porada tygodnia</h2><p style="${S.p}"><b>${esc(por.t)}</b> – ok. ${Math.round(por.kw)} zł na rok.</p><p style="${S.mut}">${esc(por.zal)}</p>
<p style="${S.p}"><a style="${S.a}" href="${link(por.url)}">Sprawdź na swoich liczbach</a></p>` : ''}
<p style="${S.p};margin-top:20px"><a style="${S.a}" href="${link('/tydzien/' + Z.data + '/')}">Tygodnik na stronie</a> · <a style="${S.a}" href="${link('/ceny/')}">Wszystkie ceny dziś</a></p>
<hr style="border:0;border-top:1px solid #E4E0D7;margin:20px 0">
<p style="${S.mut}">Ceny z potwierdzonych odczytów ze stron sklepów i serwisów (<a style="color:#5C574F" href="${link('/jak-liczymy/')}">jak liczymy</a>). Nie bierzemy prowizji, nie mamy reklamodawców. To nie jest porada finansowa.</p>
<p style="${S.mut}">Dostajesz ten mail, bo zapisałeś(-aś) się na ilenaprawde.pl i potwierdziłeś(-aś) adres. Nie śledzimy otwarć ani kliknięć. <a style="color:#5C574F" href="{{ unsubscribe }}">Wypisz mnie</a> · kontakt: ilenaprawde@gmail.com</p>
</div></div></body></html>
`;
const tekst = [`TYGODNIK ILE NAPRAWDĘ · niedziela, ${dluga(Z.data)}`, '', 'Co potaniało, co podrożało?', zapowiedz, '',
  ...(zm.length ? ['ZMIANY TYGODNIA', ...zm.map((t, i) => `${i + 1}. ${t.zd}${t.link ? ` – ${link(t.link)}` : ''}`), ''] : []),
  ...(ok ? ['DOBRA OKAZJA', ok.t, okZd, `Dla kogo: ${ok.dla}`, link('/okazje/'), ''] : []),
  ...(por ? ['PORADA TYGODNIA', `${por.t} – ok. ${Math.round(por.kw)} zł na rok.`, por.zal, link(por.url), ''] : []),
  `Tygodnik na stronie: ${link('/tydzien/' + Z.data + '/')}`, '', 'Nie śledzimy otwarć ani kliknięć. Wypisz się: {{ unsubscribe }}'].join('\n');

fs.mkdirSync(KAT, { recursive: true });
const baza = path.join(KAT, `tygodnik_${Z.data}`);
fs.writeFileSync(baza + '.html', html); fs.writeFileSync(baza + '.txt', tekst);
fs.writeFileSync(baza + '.json', JSON.stringify({ data: Z.data, podglad, temat, zapowiedz, html: path.basename(baza) + '.html', tekst: path.basename(baza) + '.txt' }, null, 1));
console.log(`${podglad ? 'PODGLĄD (z dzisiejszych cen, brak zrzutu dane/tydzien/' + Z.data + '.json)' : 'Z ZRZUTU'}: ${baza}.html / .txt\nTemat: ${temat}`);
