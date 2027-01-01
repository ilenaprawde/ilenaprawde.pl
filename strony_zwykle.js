// „Zwykłe ceny” w „W okolicy” – miejsca droższe niż próg „Niedrogo” (na żywo od 1.01.2027, zgoda właściciela). Dane i przełącznik: dane/zwykle_ceny.json
//   (na_zywo: false = tylko /proba/zwykle/weekend/…). Ukryte pod przyciskiem „Pokaż też zwykłe ceny”; etykieta zawsze „Zwykła cena” – nigdy „taniej” ani „okazja”.
//   Cena tylko z oficjalnej strony miejsca; łyżwy z wypożyczalni doliczone wprost („z łyżwami 48 zł”). Filtr miasta (#we-msc) działa też tutaj.
const fs = require('fs'), path = require('path');
const U = (() => { try { return JSON.parse(fs.readFileSync(path.join(__dirname, 'dane/zwykle_ceny.json'), 'utf8')); } catch (e) { return { na_zywo: false, karty: [] }; } })();
const zl = v => (Number.isInteger(v) ? String(v) : v.toFixed(2).replace('.', ',')) + '\u00a0zł', zakr = (a, b) => b && b !== a ? zl(a).replace('\u00a0zł', '') + '–' + zl(b) : zl(a);
const plus = (d, n) => { const x = new Date(d + 'T12:00:00Z'); x.setUTCDate(x.getUTCDate() + n); return x.toISOString().slice(0, 10); };
const blad = k => ['id', 'woj', 'miasto', 'kat', 't', 'pod', 'url', 'zrd'].filter(p => !k[p] || typeof k[p] !== 'string').concat(typeof k.kw === 'number' && k.kw > 20 ? [] : ['kw'], /^https?:\/\/[^\s"<>]+$/.test(k.url || '') ? [] : ['url'], /(^|[^a-ząćęłńóśźż])tani[oeia]|okazj/i.test(k.t) ? ['słowo'] : []);
// cena odczytana dawniej niż 35 dni temu = karta znika (jak „stałe niedrogie miejsca”)
const karty = (s, dzis) => U.karty.filter(k => k.stan !== 'brak' && (!s || k.woj === s) && !blad(k).length && k.zrd >= plus(dzis, -35)).sort((a, b) => a.miasto.localeCompare(b.miasto, 'pl') || a.kw - b.kw);
// rodzaj do przycisków nad listą (kolejność = kolejność przycisków)
const GR = [['lod', 'Lodowiska'], ['bas', 'Baseny'], ['dzi', 'Sale zabaw'], ['kre', 'Kręgle'], ['muz', 'Muzea'], ['zoo', 'Zoo i nauka'], ['kin', 'Kina'], ['nar', 'Narty'], ['inn', 'Inne']], ILE = 12;
const grupa = k => k.kat === 'lodowisko' ? 'lod' : k.kat === 'basen' || k.kat === 'spa' ? 'bas' : /kręg|bilard/i.test(k.t) ? 'kre' : /trampolin|sala zabaw|centrum zabaw|park rozrywki/i.test(k.t) ? 'dzi' : k.kat === 'zoo' || /planetarium|obserwatorium|centrum nauki|epi-centrum|experyment/i.test(k.t) ? 'zoo' : k.kat === 'kino' || k.kat === 'teatr' ? 'kin' : k.kat === 'narty' ? 'nar' : k.kat === 'muzeum' ? 'muz' : 'inn';
const data = d => +d.slice(8) + '.' + d.slice(5, 7);
function karta(k, h, polska) {
  const e = h.esc, w = [k.ulg && `Ulgowy ${k.ulg}.`, k.rodz && `Rodzina 2+2: ${zl(k.rodz)}.`].filter(Boolean).join(' ');
  return `<li class="zc-k" data-miasto="${e(k.miasto)}" data-g="${grupa(k)}"><details><summary>${h.foto(k)}<span class="zc-c"><b>${zakr(k.kw, k.kwDo)}</b> ${e(k.pod)}</span><span class="zc-z">Zwykła cena</span><h3>${e(k.t)}</h3><span class="zc-g">${e(k.miasto)}${polska ? ', ' + e(h.woj(k.woj)) : ''}${k.lyzwy ? ` · <b>z łyżwami ${zakr(k.kw + k.lyzwy, k.kwDo && k.kwDo + k.lyzwy)}</b>` : ''}</span></summary>
<div class="zc-w">${k.lyzwy ? `<p><b>Łyżwy z wypożyczalni:</b> ${zl(k.lyzwy)}. Masz swoje? Płacisz tylko za wejście.</p>` : ''}${w ? `<p>${e(w)}</p>` : ''}${k.opis ? `<p>${e(k.opis)}</p>` : ''}${k.war ? `<p>${e(k.war)}</p>` : ''}<p>Godziny sprawdź przed wyjściem: <a href="${e(k.url)}" target="_blank" rel="noopener nofollow">cennik organizatora</a> (sprawdzony ${data(k.zrd)}).</p></div></details></li>`;
}
const JS = `(function(){var D=document,b=D.getElementById('zc-b'),s=D.getElementById('zc'),m=D.getElementById('we-msc'),A=function(q){return [].slice.call(D.querySelectorAll(q))},K=A('.zc-k'),G=A('#zc-f button'),p=D.getElementById('zc-0'),w=D.getElementById('zc-w'),g='',lim=${ILE};if(!b||!s)return;
function f(){var o=m&&m.value&&m.options[m.selectedIndex],M=o?(o.getAttribute('data-m')||'').split('|'):null,n=0,all=0,c={};K.forEach(function(k){var a=!M||M.indexOf(k.getAttribute('data-miasto'))>=0,x=k.getAttribute('data-g');if(a){all++;c[x]=(c[x]||0)+1}k._a=a});if(g&&!c[g])g='';
K.forEach(function(k){var t=k._a&&(!g||k.getAttribute('data-g')===g);if(t)n++;k.hidden=!t||n>lim});G.forEach(function(x){var v=x.getAttribute('data-g'),y=v?c[v]||0:all;x.querySelector('i').textContent='('+y+')';x.hidden=!y;x.setAttribute('aria-pressed',v===g?'true':'false')});
w.hidden=n<=lim;w.textContent='Pokaż więcej ('+(n-lim)+')';p.hidden=all>0;b.querySelector('i').textContent='('+all+')';b.disabled=!all;if(!all)u(0)}
function u(t){s.hidden=!t;b.setAttribute('aria-expanded',t?'true':'false');b.querySelector('span').textContent=t?'Ukryj zwykłe ceny':'Pokaż też zwykłe ceny'}
b.addEventListener('click',function(){var t=s.hidden;u(t);if(t)s.scrollIntoView({behavior:matchMedia('(prefers-reduced-motion:reduce)').matches?'auto':'smooth',block:'start'})});
G.forEach(function(x){x.addEventListener('click',function(){g=x.getAttribute('data-g');lim=${ILE};f()})});w.addEventListener('click',function(){lim+=${ILE};f()});if(m)m.addEventListener('change',function(){lim=${ILE};f()});addEventListener('hashchange',function(){setTimeout(f,0)});setTimeout(f,0)})()`;
// wstawia przycisk pod liczbą ofert i sekcję pod listą; brak miejsc w województwie = strona bez zmian
function dodaj(html, s, h) {
  const K = karty(s, h.dzis); if (!K.length) return html;
  const GK = GR.filter(([v]) => K.some(k => grupa(k) === v));
  const przed = html, P = `<button type="button" class="zc-b" id="zc-b" aria-expanded="false" aria-controls="zc"><span>Pokaż też zwykłe ceny</span> <i>(${K.length})</i></button>`;
  const S = `<section class="zc" id="zc" aria-label="Miejsca w zwykłych cenach" hidden><h2>W zwykłych cenach</h2><p class="pyt">Bez promocji. Podajemy pełny koszt, żebyś wiedział przed wyjściem.</p><p class="pyt" id="zc-0" hidden>W tym mieście nie mamy jeszcze takich miejsc.</p>${GK.length > 1 ? `<div class="ok-sort zc-f" id="zc-f" role="group" aria-label="Rodzaj miejsca">${[['', 'Wszystkie']].concat(GK).map(([v, n], i) => `<button type="button" data-g="${v}" aria-pressed="${i ? 'false' : 'true'}">${n} <i>(${v ? K.filter(k => grupa(k) === v).length : K.length})</i></button>`).join('')}</div>` : ''}<ul>\n${K.map((k, i) => karta(k, h, !s).replace('<li ', i < ILE ? '<li ' : '<li hidden ')).join('\n')}\n</ul><button type="button" class="zc-wi" id="zc-w"${K.length > ILE ? '' : ' hidden'}>Pokaż więcej (${Math.max(0, K.length - ILE)})</button></section>\n`;
  // Cała Polska: filtry są zwinięte do „Pokaż wszystkie” – przycisk pod trzema najlepszymi ofertami, zawsze widoczny
  if (!s) html = html.replace(/<p class="ol-wsz">[^]*?<\/p><\/div>\n/, x => x + P + '\n' + S);
  else html = html.replace(/<p class="pyt we-d ol-ile" id="we-ile"[^]*?<\/p>/, x => x + P).replace(/<div id="we-lista">[^]*?<\/ol>[^]*?<\/div>\n/, x => x + S);
  if (!html.includes('id="zc"') || !html.includes('id="zc-b"')) throw new Error('strony_zwykle: nie ma miejsca na sekcję – ' + (s || 'Polska') + (przed === html ? ' (bez zmian)' : ''));
  return html.replace('</body>', `<script>${JS}</script>\n</body>`);
}
// strona próby: noindex, bez danych strukturalnych, licznika i analityki; linki do województw zostają w próbie
const proba = (t, analityka) => t.replace(/<script type="application\/ld\+json">[\s\S]*?<\/script>\n?/g, '').replace(/<meta property="og:url"[^>]*>\n?/, '').replace(/<meta name="robots"[^>]*>\n?/, '').replace('<title>', '<meta name="robots" content="noindex, nofollow">\n<title>Próba – ')
  .replace(/\n<script src="\/licznik\.js[^>]*><\/script>/, '').replace(analityka || '\u0000', '').replace(/href="\/weekend\/((?:[a-z-]+\/)?(?:#[a-z]+)?)"/g, 'href="/proba/zwykle/weekend/$1"');
module.exports = { U, grupa, karty, dodaj, proba, blad };
