// Próba ze zdjęciami na kartach (zgoda właściciela na próbę 30.12.2026) – /proba/zdjecia/weekend/… i /proba/zdjecia/okazje/. Przełącznik: dane/zdjecia_kart.json
//   ({"okolica": false, "okazje": false} = tylko próba; true = na żywo, dopiero po zgodzie właściciela).
// Zdjęcie = przykładowe, według rodzaju miejsca (nigdy „zdjęcie tego lodowiska”); bez ludzi, marek i logo firm. Pliki img/karty/<temat>-<n>.jpg, źródła: dane/zdjecia_kart.json → pliki.
const fs = require('fs'), path = require('path');
const U = (() => { try { return JSON.parse(fs.readFileSync(path.join(__dirname, 'dane/zdjecia_kart.json'), 'utf8')); } catch (e) { return { pliki: {} }; } })();
// temat z tytułu (kolejność ma znaczenie – pierwsze trafienie), potem z rodzaju miejsca
const SLOWA = [
  ['malbork', /malbork/i], ['warszawazamek', /zamek królewski w warszawie/i],
  ['lodowisko', /lodowisk|ślizgawk|łyżw/i], ['koncert', /karaoke/i], ['sport', /ping-?pong|rzutki|bieganie/i], ['kopalnia', /kopalni|sztolni/i], ['narty', /narciar|wyciąg/i], ['zamek', /podziemn|szaniec/i],
  ['termy', /\bterm[yaieó]|termal|aquapark|park wodny|suntago|tropikana/i], ['sauna', /saun|spa\b|jacuzzi|bani[aeę]\b/i], 
  ['sol', /tężni|grot[aąęy] soln|solank/i], ['basen', /basen|pływal|pływani/i], ['kregle', /(^|[^o])kręg(le|iel|li|la)|bowling/i], ['bilard', /bilard|snooker/i], ['gokarty', /gokart|kart(ing|s)\b|crazy carts/i],
  ['scianka', /ściank|wspinacz|boulder/i], ['laser', /laser|escape|paintball|strzeln|vr\b/i], ['miniGolf', /mini ?golf|golf/i],
  ['zabawa', /trampolin|sal[aei] zabaw|zabaw[ay] dla|dmuch|plac zabaw|park rozrywki|jump|figlo/i],
  ['sylwester', /sylwest|noworoczn|fajerwerk/i], ['jarmark', /jarmark/i], ['choinka', /szopk|iluminac|choink|kolędnik|kolędow|orszak|trzech króli|gwiazdk/i],
  ['kino', /kinoteatr/i], ['teatr', /\bteatr|spektakl|kabaret|stand-?up|operetk|bajka na scenie/i], ['koncert', /koncert|kolęd|filharmoni|orkiestr|organow|recital/i],
  ['kino', /\bkin[oaeu]|\bfilm|helios|multikino|cinema/i], ['ogrod', /palmiarni|ogr[óo]d botan|ogród|arboret|park oliwsk|ogrodach łazienek/i],
  ['skansen', /skansen|etnograf|muzeum wsi|młyn|wiatrak/i], ['nauka', /planetari|obserwatori|centrum nauki|hevelian|\bnauki?\b|kosmos|experyment|hydropolis|\bsowa\b/i],
  ['zoo', /\bzoo|akwarium|oceanari|zwierz/i], ['zamek', /zamk[uó]|zamek|pałac|twierdz|dwór|fortec|wilanow/i], ['technika', /kolej|parowoz|motoryz|technik|samochod|lotnic|tramwaj|pojazd|militar/i],
  ['galeria', /galeri|sztuk[iaę]?\b|malarstw|obraz|rzeźb|plakat|fotograf|bwa\b|zachęt/i], ['warsztaty', /warsztat|robótk|plastyczn|szydeł|ceramik|zajęcia/i], ['ksiazki', /bibliotek|książk|czytan|autor/i],
  ['sport', /siłowni|\bjoga|trening|mecz|hala sport|badminton|tenis|siatków|koszyków|squash/i], ['gory', /saneczk|kulig|\bstok|\bnarty|spacer|morsowan|rower/i]];
const RODZAJ = { muzeum: 'muzeum', lodowisko: 'lodowisko', basen: 'basen', kino: 'kino', zoo: 'zoo', biblioteka: 'ksiazki', koncert: 'koncert', dom_kultury: 'warsztaty', spa: 'sauna', rozrywka: 'zabawa', teatr: 'teatr' };
const temat = k => { const s = SLOWA.find(x => x[1].test(k.t)); return s ? s[0] : RODZAJ[k.kat] || null; };
// ten sam rodzaj kolejno: 1, 2, 3… (w każdym województwie od innego miejsca) – to samo zdjęcie nie wypada obok siebie
const przydziel = L => { const n = {}, woj = [...new Set(L.map(k => k.woj))].sort(), m = new Map();
  L.forEach(k => { const t = temat(k), P = U.pliki[t]; if (!P) return; const c = k.woj + t; if (!(c in n)) n[c] = woj.indexOf(k.woj) * 3; m.set(k.id, P[n[c]++ % P.length].plik); }); return m; };
const img = (plik, kl, w, h) => `<img class="${kl}" src="/img/karty/${plik}" alt="" width="${w}" height="${h}" loading="lazy" decoding="async">`;
// brak zdjęcia (np. wydarzenie bez rozpoznanego tematu) = spokojny kafelek z ikoną
const naKarcie = (k, m, ikona) => m.has(k.id) ? img(m.get(k.id), 'zk', 98, 104) : `<span class="zk zk-i">${ikona('map-pin', 'tik m')}</span>`;
const IK = { 'device-sim': 'ok_telefon', 'device-mobile': 'ok_telefon', 'device-tv': 'ok_tv', movie: 'ok_tv', headphones: 'ok_sluchawki', school: 'ok_sluchawki', music: 'ok_sluchawki', ticket: 'kino', 'gas-station': 'ok_paliwo' };
const NOTA = '<p class="pyt zk-n">Zdjęcia są przykładowe – pokazują rodzaj miejsca albo oferty.</p>';
// /okazje/ – małe zdjęcie przed nazwą (bez logo firm); O = okazje na liście
const naOkazjach = (html, O) => { const n = {}; O.forEach(o => { const t = IK[o.ik], P = U.pliki[t]; if (!P) return; const p = P[(n[t] = (n[t] || 0) + 1) - 1 < P.length ? n[t] - 1 : (n[t] - 1) % P.length].plik;
    html = html.replace(`aria-controls="od-${o.id}">`, x => x + img(p, 'zk-o', 56, 60)); });
  return html.replace('okpage', 'okpage zkpage').replace('</main>', NOTA + '\n</main>'); };
module.exports = { U, temat, przydziel, naKarcie, naOkazjach, NOTA };
