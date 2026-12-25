// Ile Naprawdę – N412 (wydzielone z N411): wspólny kod stron z kafelkami „po co przyszedłeś” (/dla-mediow/, /jak-liczymy/) i przełączniki nowych układów.
// Przełącznik = plik dane/<nazwa>.json z polem "wlaczone" (false = żywa strona jak dotąd + próba /proba/…; true = nowy układ na żywo, próba przekierowuje).
// Kafelek to zwykły link „#część”, więc „Wstecz” działa, a wybór nie jest nigdzie zapisywany. Bez JavaScriptu wszystkie części widać jedna pod drugą (klasa .js na <html>).
// Wygląd: dla_mediow.css (klasy dmn-*) + kafelki.css. Test: test_media.js, test_kafelki.js.
'use strict';
const fs = require('fs'), path = require('path');
const W = {};
const WL = nazwa => { if (!(nazwa in W)) { try { W[nazwa] = JSON.parse(fs.readFileSync(path.join(__dirname, `dane/${nazwa}.json`), 'utf8')).wlaczone === true; } catch (e) { W[nazwa] = false; } } return W[nazwa]; };
const WR = '<a class="dmn-wr" href="#wybor">← Wróć do wyboru</a>';
const kafel = (href, ikonaHtml, t, p) => `<a class="dmn-kaf" href="${href}">${ikonaHtml}<span><b>${t}</b><small>${p}</small></span></a>`;
// która część jest widoczna przy danym data-cz (dla_mediow.css ma to samo wpisane dla /dla-mediow/)
const cssCzesci = ids => `<style>${ids.map(i => `.js .dmn[data-cz=${i}] #${i}`).join(',')}{display:block}</style>`;
// M = kotwica → część; dol = nazwa „części” zawsze widocznej na dole strony; przy = dodatkowy kod przy zmianie kotwicy; po = dodatkowy kod po starcie
const skrypt = (M, { dol = null, przy = '', po = '' } = {}) => `<script>(function(){var r=document.getElementById('dmn'),M=${JSON.stringify(M)};if(!r)return;
function pokaz(e){var h=location.hash.slice(1).split('=')[0],c=Object.prototype.hasOwnProperty.call(M,h)?M[h]:'',z=${dol ? `c==='${dol}'` : 'false'},el;
if(!z)r.setAttribute('data-cz',c);
${przy}
if(!c){if(e&&h==='wybor')scrollTo(0,0);return}
var s=document.getElementById(c);el=document.getElementById(h);if(!el||h===c||el.contains(s)||s.querySelector('h2')===el)el=s;el.scrollIntoView();
if(e&&!z){var t=s.querySelector('h2');t.setAttribute('tabindex','-1');t.focus({preventScroll:true})}}
pokaz();addEventListener('hashchange',pokaz);
${po}})()</script>`;
module.exports = { WL, WR, kafel, cssCzesci, skrypt };
