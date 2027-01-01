// „Zwykłe ceny” w „W okolicy” – miejsca droższe niż próg „Niedrogo” (próba, zgoda właściciela na próbę 1.01.2027). Dane i przełącznik: dane/zwykle_ceny.json
//   (na_zywo: false = tylko /proba/zwykle/weekend/…). Ukryte pod przyciskiem „Pokaż też w zwykłych cenach”; etykieta zawsze „Zwykła cena” – nigdy „taniej” ani „okazja”.
//   Cena tylko z oficjalnej strony miejsca; łyżwy z wypożyczalni doliczone wprost („z łyżwami 48 zł”). Filtr miasta (#we-msc) działa też tutaj.
const fs = require('fs'), path = require('path');
const U = (() => { try { return JSON.parse(fs.readFileSync(path.join(__dirname, 'dane/zwykle_ceny.json'), 'utf8')); } catch (e) { return { na_zywo: false, karty: [] }; } })();
const zl = v => (Number.isInteger(v) ? String(v) : v.toFixed(2).replace('.', ',')) + '\u00a0zł', zakr = (a, b) => b && b !== a ? zl(a).replace('\u00a0zł', '') + '–' + zl(b) : zl(a);
const plus = (d, n) => { const x = new Date(d + 'T12:00:00Z'); x.setUTCDate(x.getUTCDate() + n); return x.toISOString().slice(0, 10); };
const blad = k => ['id', 'woj', 'miasto', 'kat', 't', 'pod', 'url', 'zrd'].filter(p => !k[p] || typeof k[p] !== 'string').concat(typeof k.kw === 'number' && k.kw > 20 ? [] : ['kw'], /^https?:\/\/[^\s"<>]+$/.test(k.url || '') ? [] : ['url'], /tani[oeia]|okazj/i.test(k.t) ? ['słowo'] : []);
// cena odczytana dawniej niż 35 dni temu = karta znika (jak „stałe niedrogie miejsca”)
const karty = (s, dzis) => U.karty.filter(k => (!s || k.woj === s) && !blad(k).length && k.zrd >= plus(dzis, -35)).sort((a, b) => a.miasto.localeCompare(b.miasto, 'pl') || a.kw - b.kw);
const data = d => +d.slice(8) + '.' + d.slice(5, 7);
function karta(k, h, polska) {
  const e = h.esc, w = [k.ulg && `Ulgowy ${k.ulg}.`, k.rodz && `Rodzina 2+2: ${zl(k.rodz)}.`].filter(Boolean).join(' ');
  return `<li class="zc-k" data-miasto="${e(k.miasto)}"><details><summary>${h.foto(k)}<span class="zc-c"><b>${zakr(k.kw, k.kwDo)}</b> ${e(k.pod)}</span><span class="zc-z">Zwykła cena</span><h3>${e(k.t)}</h3><span class="zc-g">${e(k.miasto)}${polska ? ', ' + e(h.woj(k.woj)) : ''}${k.lyzwy ? ` · <b>z łyżwami ${zakr(k.kw + k.lyzwy, k.kwDo && k.kwDo + k.lyzwy)}</b>` : ''}</span></summary>
<div class="zc-w">${k.lyzwy ? `<p><b>Łyżwy z wypożyczalni:</b> ${zl(k.lyzwy)}. Masz swoje? Płacisz tylko za wejście.</p>` : ''}${w ? `<p>${e(w)}</p>` : ''}${k.opis ? `<p>${e(k.opis)}</p>` : ''}${k.war ? `<p>${e(k.war)}</p>` : ''}<p>Godziny sprawdź przed wyjściem: <a href="${e(k.url)}" target="_blank" rel="noopener nofollow">cennik organizatora</a> (sprawdzony ${data(k.zrd)}).</p></div></details></li>`;
}
const JS = `(function(){var b=document.getElementById('zc-b'),s=document.getElementById('zc'),m=document.getElementById('we-msc'),K=[].slice.call(document.querySelectorAll('.zc-k')),p=document.getElementById('zc-0');if(!b||!s)return;
function f(){var o=m&&m.value&&m.options[m.selectedIndex],M=o?(o.getAttribute('data-m')||'').split('|'):null,n=0;K.forEach(function(k){var t=!M||M.indexOf(k.getAttribute('data-miasto'))>=0;k.hidden=!t;if(t)n++});p.hidden=n>0;b.querySelector('i').textContent='('+n+')';b.disabled=!n;if(!n)u(0)}
function u(t){s.hidden=!t;b.setAttribute('aria-expanded',t?'true':'false');b.querySelector('span').textContent=t?'Ukryj zwykłe ceny':'Pokaż też w zwykłych cenach'}
b.addEventListener('click',function(){var t=s.hidden;u(t);if(t)s.scrollIntoView({behavior:matchMedia('(prefers-reduced-motion:reduce)').matches?'auto':'smooth',block:'start'})});if(m)m.addEventListener('change',f);addEventListener('hashchange',function(){setTimeout(f,0)});setTimeout(f,0)})()`;
// wstawia przycisk pod liczbą ofert i sekcję pod listą; brak miejsc w województwie = strona bez zmian
function dodaj(html, s, h) {
  const K = karty(s, h.dzis); if (!K.length) return html;
  const przed = html, P = `<button type="button" class="zc-b" id="zc-b" aria-expanded="false" aria-controls="zc"><span>Pokaż też w zwykłych cenach</span> <i>(${K.length})</i></button>`;
  const S = `<section class="zc" id="zc" aria-label="Miejsca w zwykłych cenach" hidden><h2>W zwykłych cenach</h2><p class="pyt">Bez promocji. Podajemy pełny koszt, żebyś wiedział przed wyjściem.</p><p class="pyt" id="zc-0" hidden>W tym mieście nie mamy jeszcze takich miejsc.</p><ul>\n${K.map(k => karta(k, h, !s)).join('\n')}\n</ul></section>\n`;
  html = html.replace(/<p class="pyt we-d ol-ile" id="we-ile"[^]*?<\/p>/, x => x + P).replace(/<div id="we-lista">[^]*?<\/ol>[^]*?<\/div>\n/, x => x + S);
  if (!html.includes('id="zc"') || !html.includes('id="zc-b"')) throw new Error('strony_zwykle: nie ma miejsca na sekcję – ' + (s || 'Polska') + (przed === html ? ' (bez zmian)' : ''));
  return html.replace('</body>', `<script>${JS}</script>\n</body>`);
}
// strona próby: noindex, bez danych strukturalnych, licznika i analityki; linki do województw zostają w próbie
const proba = (t, analityka) => t.replace(/<script type="application\/ld\+json">[\s\S]*?<\/script>\n?/g, '').replace(/<meta property="og:url"[^>]*>\n?/, '').replace(/<meta name="robots"[^>]*>\n?/, '').replace('<title>', '<meta name="robots" content="noindex, nofollow">\n<title>Próba – ')
  .replace(/\n<script src="\/licznik\.js[^>]*><\/script>/, '').replace(analityka || '\u0000', '').replace(/href="\/weekend\/((?:[a-z-]+\/)?(?:#[a-z]+)?)"/g, 'href="/proba/zwykle/weekend/$1"');
module.exports = { U, karty, dodaj, proba, blad };
