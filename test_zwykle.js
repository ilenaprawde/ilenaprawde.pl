// „Zwykłe ceny” w „W okolicy” (strony_zwykle.js) – po budowie: node test_zwykle.js
const fs = require('fs'), Z = require('./strony_zwykle.js'), W = require('./strony_weekend.js').WOJ; let n = 0, zle = 0;
const ok = (w, o, x) => { n++; if (!w) { zle++; console.log('BŁĄD', o, x === undefined ? '' : JSON.stringify(x)); } };
const dzis = new Intl.DateTimeFormat('sv-SE', { timeZone: 'Europe/Warsaw' }).format(new Date()), czyt = f => { try { return fs.readFileSync(f, 'utf8'); } catch (e) { return ''; } };
Z.U.karty.forEach(k => { ok(!Z.blad(k).length, k.id + ': dane', Z.blad(k)); ok(W.some(w => w[1] === k.woj), k.id + ': województwo'); ok(Array.isArray(k.cyt) && k.cyt.length > 0 && k.cyt.every(c => /\d/.test(c)), k.id + ': cytat z ceną dla automatu', k.cyt); ok(!(k.kwDo <= k.kw), k.id + ': zakres cen', [k.kw, k.kwDo]); ok(k.zrd <= dzis, k.id + ': data w przyszłości', k.zrd); ok(!/kiedyś|okazj|promocj/i.test([k.t, k.opis, k.war].join(' ')), k.id + ': słowa promocji'); });
ok(new Set(Z.U.karty.map(k => k.id)).size === Z.U.karty.length, 'powtórzone id');
const zywe = Z.U.na_zywo === true;
['', ...W.map(w => w[1])].forEach(s => { const p = `weekend/${s ? s + '/' : ''}index.html`, L = Z.karty(s, dzis), t = czyt(zywe ? p : 'proba/zwykle/' + p), o = s || 'Polska';
  ok(t.length > 1000, o + ': strona jest'); ok((t.match(/class="zc-k"/g) || []).length === L.length, o + ': liczba miejsc', L.length); ok(t.includes('id="zc-b"') === L.length > 0, o + ': przycisk tylko z miejscami');
  if (L.length && !s) ok(t.indexOf('id="zc-b"') > t.indexOf('id="ol-wsz"'), 'Polska: przycisk poza zwiniętymi filtrami');
  if (L.length) ok(/<section class="zc" id="zc"[^>]* hidden>/.test(t), o + ': domyślnie ukryte');
  if (!zywe) { ok(!czyt(p).includes('zc-k'), o + ': żywa strona bez zmian'); ok((t.match(/name="robots"/g) || []).length === 1 && t.includes('noindex, nofollow') && !/licznik\.js|cloudflareinsights|application\/ld\+json/.test(t), o + ': próba – noindex, bez licznika'); } });
// próba 1.01.2027: „Zwykłe ceny” jako filtr + mały kalendarz; żywa strona bez nich
['', ...W.map(w => w[1])].forEach(s => { const q = `weekend/${s ? s + '/' : ''}index.html`, t = czyt('proba/filtry/' + q), L = Z.karty(s, dzis), o = 'próba filtrów ' + (s || 'Polska');
  ok((t.match(/name="robots"/g) || []).length === 1 && t.includes('noindex, nofollow') && !/licznik\.js|cloudflareinsights|application\/ld\+json/.test(t), o + ': noindex, bez licznika');
  if (L.length && t.includes('id="we-f"')) { ok(t.includes('data-f="zwykla"') && !t.includes('id="zc-b"') && (t.match(/class="zc-k"/g) || []).length === L.length, o + ': filtr i karty'); ok(t.includes('"kal":1') && t.indexOf('ILE_ZW=') < t.indexOf('przegladarka('), o + ': kalendarz i kolejność skryptów'); }
  ok(!czyt(q).includes('data-f="zwykla"') && !czyt(q).includes('"kal":1'), o + ': żywa strona bez zmian'); });
console.log(`test_zwykle: ${n} sprawdzeń, błędów ${zle}`); process.exit(zle ? 1 : 0);
