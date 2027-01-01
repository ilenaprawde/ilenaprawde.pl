// „Zwykłe ceny” w „W okolicy” – miejsca droższe niż próg „Niedrogo” (na żywo od 1.01.2027, zgoda właściciela). Dane i przełącznik: dane/zwykle_ceny.json
//   (na_zywo: false = tylko /proba/zwykle/weekend/…). Ukryte pod przyciskiem „Pokaż też zwykłe ceny”; etykieta zawsze „Zwykła cena” – nigdy „taniej” ani „okazja”.
//   Cena tylko z oficjalnej strony miejsca; łyżwy z wypożyczalni doliczone wprost („z łyżwami 48 zł”). Filtr miasta (#we-msc) działa też tutaj.
const fs = require('fs'), path = require('path');
const esc = t => String(t).replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;');
const U = (() => { try { return JSON.parse(fs.readFileSync(path.join(__dirname, 'dane/zwykle_ceny.json'), 'utf8')); } catch (e) { return { na_zywo: false, karty: [] }; } })();
const zl = v => (Number.isInteger(v) ? String(v) : v.toFixed(2).replace('.', ',')) + '\u00a0zł', zakr = (a, b) => b && b !== a ? zl(a).replace('\u00a0zł', '') + '–' + zl(b) : zl(a);
const plus = (d, n) => { const x = new Date(d + 'T12:00:00Z'); x.setUTCDate(x.getUTCDate() + n); return x.toISOString().slice(0, 10); };
const blad = k => ['id', 'woj', 'miasto', 'kat', 't', 'pod', 'url', 'zrd'].filter(p => !k[p] || typeof k[p] !== 'string').concat(typeof k.kw === 'number' && (k.kw > 20 || k.g && k.kw > 0) ? [] : ['kw'], /^https?:\/\/[^\s"<>]+$/.test(k.url || '') ? [] : ['url'], /(^|[^a-ząćęłńóśźż])tani[oeia]|okazj/i.test(k.t) ? ['słowo'] : []);
// 1.01.2027 (zgoda właściciela, 21:38): całoroczne miejsca z dane/mapa_atrakcje.json też są na liście, na jej końcu; bez odczytanej ceny („bc”) piszemy „Cena na stronie”. Sezonowe zostają tylko na mapie, z notatką.
const CALY = k => /^(Godziny|Zwiedzanie|Sprawdź, w które)/.test(k.sez);
const MAPA = (() => { try { return JSON.parse(fs.readFileSync(path.join(__dirname, 'dane/mapa_atrakcje.json'), 'utf8')).miejsca; } catch (e) { return []; } })();
const caloroczne = dzis => MAPA.filter(CALY).map(k => { const c = k.kw != null && k.zrd >= plus(dzis, -35); return { id: 'ma-' + k.id, woj: k.woj, miasto: k.miasto, g: k.g, kat: { muz: 'muzeum', zoo: 'zoo', bas: 'basen' }[k.g] || 'inne', t: k.t, url: k.url, zrd: k.zrd, p: k.p, kw: c ? k.kw : null, pod: k.pod || '', bc: !c, war: /^Sprawdź/.test(k.sez) ? k.sez + '.' : '' }; });
// 2.01.2027 (Paweł, 1.01, 23:07: „tych atrakcji musi być dużo więcej, także w małych miejscowościach”): miejsca z OpenStreetMap i spisów sal zabaw, każde potwierdzone na własnej stronie (dane/miejsca_osm.json);
// cena tylko z cytatem i świeża (35 dni), inaczej „Cena na stronie”. Plenerowe i sezonowe (sez) tylko na mapie, z notatką.
const OSM = (() => { try { return JSON.parse(fs.readFileSync(path.join(__dirname, 'dane/miejsca_osm.json'), 'utf8')).miejsca; } catch (e) { return []; } })();
const KATG = { muz: 'muzeum', zoo: 'zoo', bas: 'basen', lod: 'lodowisko', kin: 'kino' };
const zOsm = dzis => OSM.filter(k => !k.sez).map(k => { const c = k.kw != null && k.zrd >= plus(dzis, -35); return { id: 'os-' + k.id, woj: k.woj, miasto: k.miasto, g: k.g, kat: k.g === 'kin' && !/kino|cinema|multikino|helios/i.test(k.t) ? 'teatr' : KATG[k.g] || 'inne', t: k.t, url: k.url, zrd: k.zrd, p: 'osm:' + k.id, kw: c ? k.kw : null, kwDo: c ? k.kwDo : undefined, pod: k.pod || '', bc: !c, war: '', osm: 1 }; }).sort((a, b) => a.bc - b.bc || a.miasto.localeCompare(b.miasto, 'pl'));
// cena odczytana dawniej niż 35 dni temu = karta znika (jak „stałe niedrogie miejsca”)
const karty = (s, dzis) => U.karty.filter(k => k.stan !== 'brak' && (!s || k.woj === s) && !blad(k).length && k.zrd >= plus(dzis, -35)).sort((a, b) => a.miasto.localeCompare(b.miasto, 'pl') || a.kw - b.kw).concat(caloroczne(dzis).concat(zOsm(dzis)).filter(k => !s || k.woj === s));
// rodzaj do przycisków nad listą (kolejność = kolejność przycisków)
const GR = [['lod', 'Lodowiska'], ['bas', 'Baseny'], ['dzi', 'Sale zabaw'], ['kre', 'Kręgle'], ['muz', 'Muzea'], ['zoo', 'Zoo i nauka'], ['prz', 'Parki rozrywki'], ['pod', 'Podziemia'], ['wie', 'Widoki i kolejki'], ['kin', 'Kina'], ['nar', 'Narty'], ['inn', 'Inne']], ILE = 12;
const grupa = k => k.g ? k.g : k.kat === 'lodowisko' ? 'lod' : k.kat === 'basen' || k.kat === 'spa' ? 'bas' : /kręg|bilard/i.test(k.t) ? 'kre' : /trampolin|sala zabaw|centrum zabaw|park rozrywki/i.test(k.t) ? 'dzi' : k.kat === 'zoo' || /planetarium|obserwatorium|centrum nauki|epi-centrum|experyment/i.test(k.t) ? 'zoo' : k.kat === 'kino' || k.kat === 'teatr' ? 'kin' : k.kat === 'narty' ? 'nar' : k.kat === 'muzeum' ? 'muz' : 'inn';
const data = d => +d.slice(8) + '.' + d.slice(5, 7);
function karta(k, h, polska) {
  const e = h.esc; if (k.bc) return `<li class="zc-k" data-i="${e(k.id)}" data-c="0" data-miasto="${e(k.miasto)}" data-g="${grupa(k)}"><details><summary>${h.foto(k)}<span class="zc-c"><b>Cena na stronie</b></span><span class="zc-z">Sprawdź przed wyjściem</span><h3>${e(k.t)}</h3><span class="zc-g">${e(k.miasto)}${polska ? ', ' + e(h.woj(k.woj)) : ''}</span></summary>
<div class="zc-w">${k.war ? `<p>${e(k.war)}</p>` : ''}<p>Nie mamy pewnej ceny tego miejsca. Cenę i godziny sprawdź tutaj: <a href="${e(k.url)}" target="_blank" rel="noopener nofollow">strona organizatora</a>.</p></div></details></li>`;
  const w = [k.ulg && `Ulgowy ${k.ulg}.`, k.rodz && `Rodzina 2+2: ${zl(k.rodz)}.`].filter(Boolean).join(' ');
  return `<li class="zc-k" data-i="${e(k.id)}" data-miasto="${e(k.miasto)}" data-g="${grupa(k)}"><details><summary>${h.foto(k)}<span class="zc-c"><b>${zakr(k.kw, k.kwDo)}</b> ${e(k.pod)}</span><span class="zc-z">Zwykła cena</span><h3>${e(k.t)}</h3><span class="zc-g">${e(k.miasto)}${polska ? ', ' + e(h.woj(k.woj)) : ''}${k.lyzwy ? ` · <b>z łyżwami ${zakr(k.kw + k.lyzwy, k.kwDo && k.kwDo + k.lyzwy)}</b>` : ''}</span></summary>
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
// ---------- 1.01.2027 (na żywo, zgoda właściciela; przełącznik „filtr” w dane/zwykle_ceny.json): „Zwykłe ceny” jako filtr obok „Niedrogie” + dni jako kalendarz – wyłączony: /proba/filtry/weekend/… ----------
// Ta sama lista i karty co wyżej; główny skrypt (strony_okolica.js) woła ILE_ZW.odswiez po każdej zmianie filtrów. „Wszystkie” = oferty, a na końcu zwykłe ceny.
// 1.01.2027 (właściciel: „Wszystko ma byc jedna listą”): karty zawsze wplecione w listę ofert, sekcja #zc to tylko schowek; kategorie można łączyć.
// Dni otwarcia tych miejsc nie znamy, więc po wybraniu dnia mają na karcie dopisek „Sprawdź, czy otwarte w wybrany dzień”.
const SLOWA = { lod: 'łyżwy lodowisko ślizgawka', bas: 'basen pływalnia aquapark termy', dzi: 'trampoliny sala zabaw dzieci', kre: 'kręgle bowling bilard kręgielnia', muz: 'muzeum zamek zwiedzanie', zoo: 'zoo zwierzęta nauka planetarium ogród', prz: 'park rozrywki dinozaury miniatury atrakcja', pod: 'podziemia kopalnia sztolnia jaskinia bunkier tunel', wie: 'widok wieża taras kolejka kolej linowa', kin: 'kino film teatr', nar: 'narty stok snowboard', inn: '' };
const JS_F = `window.ILE_ZW=(function(){var D=document,s=D.getElementById('zc'),A=function(q){return [].slice.call(D.querySelectorAll(q))},K=A('.zc-k'),w=D.getElementById('zc-w'),ch=D.querySelector('#we-f [data-f=zwykla]'),ws=D.querySelector('#we-f [data-f=""]'),zi=D.getElementById('we-ile'),z0,wc=D.getElementById('we-wiec'),si=D.getElementById('we-szi'),g='',lim=${ILE},St=null,kl='',SL=${JSON.stringify(SLOWA)};
function odm(n){return n===1?'oferta':n%10>=2&&n%10<=4&&(n%100<12||n%100>14)?'oferty':'ofert'}
function pas(k,S,W){var x=k.getAttribute('data-g');if(S.g&&(','+S.g+',').indexOf(','+x+',')<0)return false;if(S.fm&&!S.fm[k.getAttribute('data-i')])return false;if(S.W&&k.getAttribute('data-w')!==S.W)return false;if(S.M&&S.M.indexOf(k.getAttribute('data-miasto'))<0)return false;if(S.kto&&(' '+k.getAttribute('data-o')+' ').indexOf(' '+S.kto+' ')<0)return false;
if(W){var X=window.ILE_DOPASUJ,T=k._s=k._s||X.slowa(k.querySelector('h3').textContent+' '+k.getAttribute('data-miasto')+' '+SL[x]);return W.length>0&&W.every(function(a){return T.some(function(t){return X.toSamo(a,t)||a.length>3&&t.indexOf(a)===0})})}return true}
var OL=D.getElementById('we-l'),UL=s.querySelector('ul'),wOL=false;
function wyjmij(){if(wOL)K.forEach(function(k){UL.appendChild(k)});wOL=false}
function poKolei(A,d){var G={},N=[],W=[],i;A.forEach(function(k){var x=k.getAttribute(d);if(!G[x]){G[x]=[];N.push(x)}G[x].push(k)});N.sort(function(a,b){return G[b].length-G[a].length});for(i=0;W.length<A.length;i++)N.forEach(function(x){if(G[x][i])W.push(G[x][i])});return W}
function blisko(S,A){var F=window.ILE_KM,ki=function(e){return F(e.getAttribute('data-id')||e.getAttribute('data-i'))},V=[].filter.call(OL.children,function(e){return !e.hidden}),n=S.lim+Math.floor(S.lim/3),B=V.concat(A).map(function(e){return[ki(e),e]}).sort(function(a,b){return a[0]-b[0]}),r=S.m+A.length-Math.min(n,B.length);K.forEach(function(k){k.hidden=true});B.forEach(function(x,i){OL.appendChild(x[1]);x[1].hidden=i>=n});wOL=true;if(wc){wc.hidden=r<=0;wc.firstChild.textContent='Pokaż więcej ('+r+')'}}
function razem(S,A){if(window.ILE_KM)return blisko(S,A);var V=[].filter.call(OL.children,function(e){return !e.hidden}),m0=Math.min(S.m,S.lim),n=Math.min(A.length,Math.floor(S.lim/3)+S.lim-m0),pk=function(c){return poKolei(A.filter(function(k){return(k.getAttribute('data-c')==='0')===c}),S.PL&&!S.W?'data-w':'data-miasto')},B=pk(false).concat(pk(true)).slice(0,n),i=0;K.forEach(function(k){k.hidden=true});V.forEach(function(e,j){if(j%3===2&&i<B.length)OL.insertBefore(B[i++],e.nextSibling)});var o=V.length?(i&&V.length%3===0?B[i-1]:V[V.length-1]):null;while(i<B.length){OL.insertBefore(B[i],o?o.nextSibling:OL.firstChild);o=B[i++]}B.forEach(function(k){k.hidden=false});wOL=B.length>0;
if(wc){var r=S.m+A.length-m0-n;wc.hidden=r<=0;wc.firstChild.textContent='Pokaż więcej ('+r+')'}}
function rys(){wyjmij();var S=St,W=S.q&&window.ILE_DOPASUJ?window.ILE_DOPASUJ.slowa(S.q):null,c={},z=0,za=0,n=0,ma=!S.v||(','+S.v+',').indexOf(',zwykla,')>=0;K.forEach(function(k){if((!S.W||k.getAttribute('data-w')===S.W)&&(!S.M||S.M.indexOf(k.getAttribute('data-miasto'))>=0))za++;k._a=pas(k,S,W);if(k._a){z++;var x=k.getAttribute('data-g');c[x]=(c[x]||0)+1}});
var licz=ma?z:0,ra=!!OL&&ma&&S.pln&&z>0,widac=!OL&&ma&&z>0;
K.forEach(function(k){var t=k._a;if(t)n++;k.hidden=!t||n>lim;k.classList.toggle('zc-d',!!S.dni)});
s.hidden=!widac;w.hidden=n<=lim;w.textContent='Pokaż więcej ('+(n-lim)+')';
if(ch){ch.querySelector('i').textContent='('+z+')';ch.classList.toggle('we-zero',!z)}if(ws){var i=ws.querySelector('i'),b=i._n=S.ws;i.textContent='('+(b+z)+')';ws.classList.toggle('we-zero',!(b+z))}
var f=!!(S.dni||S.v||S.kto||S.q||S.g||S.fm),ile=S.m+licz;if(zi)zi.textContent=f?ile+' z '+(S.all+za)+' ofert.':ile+' '+odm(ile)+' w okolicy.';
z0=D.getElementById('we-0f');if(z0)z0.hidden=!S.sa||(S.m>0||licz>0);if(ra)razem(S,K.filter(function(k){return k._a}));var pw=D.getElementById('ol-wsz');if(pw&&!S.pln)pw.textContent='Pokaż wszystkie ('+(S.m+z)+')';
if(si&&S.q&&ma){var r=S.m+licz;si.textContent=r?(S.PL?'Lista jest niżej: '+r+' '+odm(r)+'.':''):'Nic nie znaleźliśmy.';si.hidden=!si.textContent}}
w.addEventListener('click',function(){lim+=${ILE};rys()});
if(typeof RZ==='string'){var dol=function(n){fetch(RZ+(n?'&p='+n:'')).then(function(r){if(!r.ok)throw 0;return r.json()}).then(function(t){wyjmij();UL.insertAdjacentHTML('beforeend',t);K=A('.zc-k');kl='';if(window.ILE_ODS)window.ILE_ODS()}).catch(function(){if(n<2)setTimeout(dol,2000,n+1)})};if(D.readyState==='complete')dol(0);else window.addEventListener('load',function(){dol(0)})}
return{wyjmij:wyjmij,na:function(x){if(!St||St.v&&(','+St.v+',').indexOf(',zwykla,')<0)return;var S=Object.assign({},St,{W:'',g:'',fm:null}),W=S.q&&window.ILE_DOPASUJ?window.ILE_DOPASUJ.slowa(S.q):null;K.forEach(function(k){if(pas(k,S,W))x[k.getAttribute('data-i')]=1})},woj:function(w,S,akt){if(S.v&&(','+S.v+',').indexOf(',zwykla,')<0)return 0;if(S.q||S.g||S.fm){if(S.q&&!window.ILE_DOPASUJ)return 0;var W=S.q?window.ILE_DOPASUJ.slowa(S.q):null;return K.filter(function(k){return(w==='polska'||k.getAttribute('data-w')===w)&&pas(k,{kto:S.kto,g:S.g,fm:S.fm},W)}).length}var N=NW,i=S.kto==='dzieci'?1:S.kto==='znajomi'?2:0,n=0,x;for(x in N)if(w==='polska'||x===w)n+=N[x][i];return n},odswiez:function(S){var k=[S.v,S.g,S.fm?Object.keys(S.fm).join():'',S.kto,S.q,S.dni,S.M,S.W].join('|');if(k!==kl){lim=${ILE};kl=k}St=S;rys()}}})();`;
const ktoO = k => { const g = grupa(k), D = !/escape|bilard|saun/i.test(k.t) && k.kat !== 'spa' && g !== 'inn' && !(k.osm && g === 'kre') || k.g && !k.osm || /gokart|park rozrywki|miniatur/i.test(k.t), Z = ['lod', 'bas', 'kre', 'kin', 'nar', 'inn', 'prz', 'wie'].includes(g); return [D && 'dzieci', Z && 'znajomi'].filter(Boolean).join(' '); };
const ileWoj = dzis => karty('', dzis).reduce((a, k) => { const o = ktoO(k), x = a[k.woj] = a[k.woj] || [0, 0, 0]; x[0]++; if (/dzieci/.test(o)) x[1]++; if (/znajomi/.test(o)) x[2]++; return a; }, {});   // liczby na mapie: [wszystkie, z dziećmi, ze znajomymi]
const ADR_F = '/proba/filtry/weekend/';
function filtr(html, s, h, analityka, zywo) {   // html = strona „W okolicy” bez sekcji zwykłych cen
  const K = karty(s, h.dzis), ile = (re, x, co) => { if (!re.test(html)) throw new Error('strony_zwykle: próba filtrów – nie ma miejsca na ' + co + ' (' + (s || 'Polska') + ')'); html = html.replace(re, x); };
  if (/window\.ILE_OKOL=\{/.test(html)) html = html.replace('window.ILE_OKOL={"sc":"/weekend/"', `window.ILE_OKOL={"kal":1,"sc":"${zywo ? '/weekend/' : ADR_F}"`);
  // lista miejscowości razem ze zwykłymi cenami (Szaflary, Niepołomice… też da się wybrać); liczby jak w „Wszystkie”
  html = html.replace(/(<select id="we-msc"><option value="">Wszystkie<\/option>)([^]*?)(<\/select>)/, (x, a, b, c) => {
    const L = []; b.replace(/data-m="([^"|]+)">[^<]*\((\d+)\)/g, (y, m, n) => { for (let i = +n; i--;) L.push({ miasto: m }); return y; });
    if (s) return a + require('./strony_weekend.js').miejscowosci(L.concat(K), s).map(o => `<option value="${o.v}" data-n="${esc(o.n)}" data-m="${esc(o.m.join('|'))}">${esc(o.n)} (${o.ile})</option>`).join('') + c;
    return a + b.replace(/(data-m="([^"|]+)">[^<]*\()(\d+)\)/g, (y, p, m, n) => p + (+n + K.filter(k => k.miasto === m).length) + ')') + c; });
  html = html.replace(/(<div class="ok-sort we-f we-dni ol-dni)("[^>]*>)([^]*?)<\/div>/, (x, a, b, c) => a.replace('ok-sort we-f we-dni ol-dni', 'kal ol-dk') + b + '</div>');
  if (K.length && /id="we-f"/.test(html)) {
    const GK = GR.filter(([v]) => K.some(k => grupa(k) === v));
    ile(/(id="we-f"[^]*?)<\/div>/, (x, a) => `${a}<button type="button" data-f="zwykla" aria-pressed="false">Zwykłe ceny <i>(${K.length})</i></button></div>`, 'przycisk');
    // Cała Polska: karty z OpenStreetMap (ponad tysiąc) doczytują się po wczytaniu strony z weekend/zwykle.json (zapisuje zbuduj.js), żeby strona była lekka
    const KA = K.map((k, i) => karta(k, h, !s).replace('<li ', `<li${i < ILE ? '' : ' hidden'} data-o="${ktoO(k)}" data-w="${k.woj}" `)); let RZ = '';
    if (!s && zywo && OSM.length) { const o = KA.filter((x, i) => K[i].osm); for (let i = K.length; i--;) if (K[i].osm) KA.splice(i, 1); module.exports.RESZTA = JSON.stringify(o.join('\n')); RZ = ",RZ='/weekend/zwykle.json?v=" + require('crypto').createHash('sha1').update(module.exports.RESZTA).digest('hex').slice(0, 8) + "'"; }
    const S = `<section class="zc" id="zc" aria-label="Miejsca w zwykłych cenach" hidden><ul>\n${KA.join('\n')}\n</ul><button type="button" class="zc-wi" id="zc-w" hidden>Pokaż więcej</button></section>\n<script>${JS_F.replace('window.ILE_ZW=(function(){', () => 'window.ILE_ZW=(function(){var NW=' + JSON.stringify(ileWoj(h.dzis)) + RZ + ';')}</script>\n`;
    ile(/<section class="card" id="we-0f"/, x => S + x, 'sekcję');
  }
  // komputer (≥ 900 px): mapa po lewej, wyszukiwarka, kalendarz i filtry po prawej (prośba właściciela 1.01.2027 – puste miejsce obok mapy); telefon bez zmian
  const DUZY = "matchMedia('(min-width:900px)').matches";
  if (s) {
    ile(/(<div class="ol-w">[^]*?id="ol-pl"[^]*?(?:id="mk-p" hidden><\/div><\/div>|<\/a>)<\/div>)([^]*?)(<\/section>)/, (x, a, b, c) => `<div class="fk"><div class="fk-l">${a}</div><div class="fk-p">${b}</div></div>${c}`, 'dwie kolumny');
html = html.replace(/<select id="we-woj"[^]*?<\/select>/, x => x.replace(/(<option value="([a-z-]+)"[^>]*>[^<]*\()(\d+)\)/g, (y, a, w, n) => a + (+n + karty(w === 'polska' ? '' : w, h.dzis).length) + ')'));   // liczby w liście województw razem ze zwykłymi cenami
  } else if (/id="ol-fil"/.test(html)) ile(/(<section class="card ol-fil"[^]*?<\/section>)/, x => x + `<script>if(${DUZY})(function(f,w){var d=document.createElement('div');d.className='fk-p';while(f.children[1])d.appendChild(f.children[1]);w.appendChild(d);f.className+=' fk-pusta'})(document.getElementById('ol-fil'),document.querySelector('.ol-wyb'))</script>`, 'filtry obok mapy');
  const N = K.length, doN = (re) => { html = html.replace(re, (x, a, n, b) => a + (+n + N) + b); };
  doN(/(data-f="" aria-pressed="true">Wszystkie <i>\()(\d+)(\)<\/i>)/); doN(/(id="ol-wsz" href="#wszystkie">Pokaż wszystkie \()(\d+)(\))/);   // te same liczby przed startem skryptu
  if (zywo) return html;
  return proba(html.replace("'/$1/')+w+'/'", `'${ADR_F}')+w+'/'`), analityka).replace(/href="\/proba\/zwykle\/weekend\//g, `href="${ADR_F}`);
}
// strona próby: noindex, bez danych strukturalnych, licznika i analityki; linki do województw zostają w próbie
const proba = (t, analityka) => t.replace(/<script type="application\/ld\+json">[\s\S]*?<\/script>\n?/g, '').replace(/<meta property="og:url"[^>]*>\n?/, '').replace(/<meta name="robots"[^>]*>\n?/, '').replace('<title>', '<meta name="robots" content="noindex, nofollow">\n<title>Próba – ')
  .replace(/\n<script src="\/licznik\.js[^>]*><\/script>/, '').replace(analityka || '\u0000', '').replace(/href="\/weekend\/((?:[a-z-]+\/)?(?:#[a-z]+)?)"/g, 'href="/proba/zwykle/weekend/$1"');
module.exports = { OSM, CALY, karta, filtr, ADR_F, U, grupa, karty, dodaj, proba, blad };
