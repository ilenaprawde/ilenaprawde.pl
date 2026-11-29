#!/usr/bin/env node
// Ile Naprawdę – N215b: zrzut tygodnika (dane/tydzien/RRRR-MM-DD.json) BEZ pełnej budowy strony – dla automatu w fabryce
// (workflow ceny_dzis w niedzielę rano: zrzut → scenariusz filmu „Tygodnik” z tych samych liczb). Ta sama funkcja co w zbuduj.js.
// Użycie (w katalogu repo strony): node tydzien_zrzut.js   [TYDZIEN_DZIS=RRRR-MM-DD – tylko test]
// Wypisuje ścieżkę zrzutu za ostatnią niedzielę (albo „brak” przed startem tygodnika). Istniejący zrzut nie jest zmieniany.
'use strict';
const fs = require('fs');
global.window = {};
require('./dane.js');
const I = window.ILE, SC = require('./strony_ceny.js'), N214 = require('./strony_n214.js');
const czytaj = (f, d) => { try { return JSON.parse(fs.readFileSync(f, 'utf8')); } catch (e) { return d; } };
const dzis = process.env.TYDZIEN_DZIS || new Intl.DateTimeFormat('sv-SE', { timeZone: 'Europe/Warsaw' }).format(new Date());
const P = SC.pozycje(I, czytaj('dane/ceny_dzis.json', { pozycje: [] }), czytaj('dane/ceny_sprawdzone.json', {}), dzis).P;
const zr = SC.zrzutJesliBrak(I, P, N214.ranking(I), dzis);
console.log(zr.plik ? `${zr.nowy ? 'nowy' : 'jest'} ${zr.plik}` : `brak (niedziela ${zr.nd} przed startem ${SC.TYDZIEN_START})`);
