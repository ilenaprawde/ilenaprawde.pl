#!/usr/bin/env node
// Ile Naprawdę – N333: IndexNow (Bing, Copilot, Yandex, Seznam, Naver…) – zgłasza TYLKO adresy nowe, zmienione i usunięte.
// Uruchamia go workflow `przebudowa` po każdej budowie (bez osobnego crona). Klucz jest publiczny z definicji (plik /<klucz>.txt w repo).
//
// Co jest „zmianą”: porównujemy TEKST strony (body bez skryptów i stylów) przed i po – bez dat („15.12.2026”, „2026-12-15”),
// „Sprawdzono dziś / Odczyt sprzed N dni”, wersji plików (?v=…) i danych strukturalnych. Sama nowa data albo nowa wersja CSS = nic.
// Nowa strona do indeksu = zgłoszenie; usunięta (była do indeksu) = zgłoszenie (wyszukiwarka zobaczy 404). Strony noindex, przekierowania
// (/N/), /proba/, /osadz/, 404 – nigdy.
// Stan: dane/indexnow.json {commit, data, wyslano, wynik, bledy_z_rzedu, ostatni_blad} – ostatni zgłoszony commit. Pierwszy przebieg
// (bez stanu) zgłasza raz całą sitemap – start w Bing; potem tylko różnice od ostatniego commitu.
// Błąd API = commit NIE przesuwa się (następna budowa spróbuje jeszcze raz), bledy_z_rzedu + 1; alarm na Telegramie robi fabryka
// (krok w `statystyki` → awarie.py: ≥ 2 nieudane przebiegi z rzędu przez 2 dni). Plik klucza jeszcze niewdrożony (GitHub Pages) = pominięcie, bez błędu.
//
// Użycie: node indexnow.js [--na-sucho] [--od <commit>] [--do <commit>]
'use strict';
const fs = require('fs'), { execFileSync } = require('child_process');
const ORIGIN = 'https://ilenaprawde.pl', HOST = 'ilenaprawde.pl', API = 'https://api.indexnow.org/indexnow', STAN = 'dane/indexnow.json';
const arg = process.argv.slice(2), NA_SUCHO = arg.includes('--na-sucho'), opt = n => arg.includes(n) ? arg[arg.indexOf(n) + 1] : null;
const git = (...a) => execFileSync('git', a, { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'], maxBuffer: 64 << 20 });
const KLUCZ = (fs.readdirSync('.').find(f => /^[0-9a-f]{32}\.txt$/.test(f)) || '').slice(0, 32);

const POMIN = /^(proba|osadz|panel|strony_zrodlo|node_modules|img|thumbs|fonts)\//;
const adres = plik => '/' + plik.replace(/(^|\/)index\.html$/, '$1');
const doIndeksu = (plik, html) => !!html && plik.endsWith('.html') && !POMIN.test(plik) && plik !== '404.html' && !/^google[0-9a-f]+\.html$/.test(plik)
  && !/^\d+\/index\.html$/.test(plik) && !/<meta name="robots" content="[^"]*noindex/.test(html) && !/http-equiv="refresh"/.test(html);
// tekst do porównania: bez skryptów, stylów, znaczników, dat i „wieku” odczytu
function tekst(html) {
  const b = (/<body[^>]*>([\s\S]*)<\/body>/.exec(html || '') || [, html || ''])[1];
  return b.replace(/<script[\s\S]*?<\/script>|<style[\s\S]*?<\/style>/g, ' ').replace(/<[^>]+>/g, ' ')
    .replace(/\?v=[\w.-]+/g, '').replace(/\b\d{1,2}\.\d{1,2}\.\d{4}\b/g, '#d').replace(/\b\d{4}-\d{2}-\d{2}\b/g, '#d')
    .replace(/Sprawdzono dziś|Odczyt sprzed \d+ dni(a)?/g, '#akt').replace(/&nbsp;| /g, ' ').replace(/\s+/g, ' ').trim();
}
const wersja = (commit, plik) => { try { return git('show', `${commit}:${plik}`); } catch (e) { return null; } };

function zmienione(od, doC) {
  const linie = git('diff', '--name-status', '--no-renames', od, doC, '--', '*.html').split('\n').filter(Boolean);
  const out = [];
  for (const l of linie) {
    const [st, plik] = l.split('\t');
    const przed = st === 'A' ? null : wersja(od, plik), po = st === 'D' ? null : wersja(doC, plik);
    const bylo = doIndeksu(plik, przed), jest = doIndeksu(plik, po);
    if (!bylo && !jest) continue;
    if (bylo && jest && tekst(przed) === tekst(po)) continue;   // tylko data / wersja plików / dane strukturalne
    out.push({ url: ORIGIN + adres(plik), co: !bylo ? 'nowa' : !jest ? 'usunięta' : 'zmieniona' });
  }
  return out;
}

async function main() {
  if (!KLUCZ) { console.log('IndexNow: brak pliku klucza – pomijam'); return 0; }
  const stan = (() => { try { return JSON.parse(fs.readFileSync(STAN, 'utf8')); } catch (e) { return {}; } })();
  const doC = opt('--do') || git('rev-parse', 'HEAD').trim();
  let od = opt('--od') || stan.commit || null, lista;
  if (od) { try { git('cat-file', '-e', od + '^{commit}'); } catch (e) { console.log(`IndexNow: commit ${od} nieznany (płytki klon?) – pomijam`); return 0; } }
  if (!od) {   // pierwszy raz: cała sitemap (jednorazowo)
    lista = [...fs.readFileSync('sitemap.xml', 'utf8').matchAll(/<loc>([^<]+)<\/loc>/g)].map(m => ({ url: m[1], co: 'start' }));
  } else if (od === doC) { console.log('IndexNow: nic nowego od ostatniego zgłoszenia'); return 0; }
  else lista = zmienione(od, doC);
  const urls = [...new Set(lista.map(x => x.url))].slice(0, 10000);
  console.log(`IndexNow: ${od ? od.slice(0, 7) : 'start'} → ${doC.slice(0, 7)}: ${urls.length} adres(ów)` + (urls.length ? '\n' + lista.slice(0, 40).map(x => `  ${x.co}: ${x.url}`).join('\n') : ''));
  const nowy = Object.assign({}, stan, { data: new Date().toISOString().slice(0, 10) });
  if (!urls.length) { if (!NA_SUCHO) { nowy.commit = doC; nowy.wyslano = 0; nowy.wynik = 'nic do zgłoszenia'; fs.writeFileSync(STAN, JSON.stringify(nowy, null, 1) + '\n'); } return 0; }
  if (NA_SUCHO) { console.log('IndexNow: na sucho – nic nie wysyłam'); return 0; }
  // plik klucza musi być już na stronie (GitHub Pages wdraża ok. 1 min po pushu) – inaczej IndexNow odrzuci zgłoszenie (403)
  try { const r = await fetch(`${ORIGIN}/${KLUCZ}.txt`, { cache: 'no-store' }); if (!r.ok || (await r.text()).trim() !== KLUCZ) { console.log(`IndexNow: plik klucza jeszcze niewdrożony (HTTP ${r.status}) – spróbuję przy następnej budowie`); return 0; } }
  catch (e) { console.log('IndexNow: strona nieosiągalna – spróbuję przy następnej budowie'); return 0; }
  let st = 0, tresc = '';
  try {
    const r = await fetch(API, { method: 'POST', headers: { 'content-type': 'application/json; charset=utf-8' },
      body: JSON.stringify({ host: HOST, key: KLUCZ, keyLocation: `${ORIGIN}/${KLUCZ}.txt`, urlList: urls }) });
    st = r.status; tresc = (await r.text()).slice(0, 200);
  } catch (e) { tresc = String(e && e.message || e).slice(0, 200); }
  if (st === 200 || st === 202) {
    Object.assign(nowy, { commit: doC, wyslano: urls.length, wynik: `HTTP ${st}`, bledy_z_rzedu: 0 });
    console.log(`IndexNow: przyjęte (HTTP ${st})`);
  } else {
    Object.assign(nowy, { bledy_z_rzedu: (stan.bledy_z_rzedu || 0) + 1, ostatni_blad: { data: nowy.data, http: st, opis: tresc } });
    console.log(`::warning::IndexNow: HTTP ${st} ${tresc} – commit bez zmian, ponowię przy następnej budowie`);
  }
  fs.writeFileSync(STAN, JSON.stringify(nowy, null, 1) + '\n');
  return 0;   // nigdy nie psuje budowy strony
}
main().then(k => process.exit(k), e => { console.log('::warning::IndexNow: ' + (e && e.message)); process.exit(0); });
