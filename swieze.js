// Minione daty w opisach i warunkach kart „W okolicy” znikają same (uwaga właściciela 1.01.2027: „26 grudnia czynne 14:00–20:00” na karcie z 2 stycznia).
// Przy budowie, na kopii tekstu – dane z automatu zostają bez zmian. Zasady:
//   zdanie tylko o minionych dniach → znika; lista dni („26 i 31 grudnia oraz 1 i 6 stycznia nieczynne”) → zostają dni od dziś;
//   „od 13 grudnia” bez „do” = trwa nadal → zostaje; „w święta” bez daty → zostaje; „3 Maja” (wielka litera = ulica) i daty ze starszym rokiem → bez zmian.
const MIES = 'stycznia lutego marca kwietnia maja czerwca lipca sierpnia września października listopada grudnia'.split(' ');
const M = `(?:${MIES.join('|')})`, L = 'A-Za-zĄĆĘŁŃÓŚŹŻąćęłńóśźż', DZ = '(?:3[01]|[12]\\d|0?[1-9])';
const NAZWY = [['[Ss]ylwestra', 12, 31], ['Wigilię', 12, 24], ['drugi dzień świąt', 12, 26], ['Nowy Rok', 1, 1], ['Trzech Króli', 1, 6], ['święta', 0, 0]];
const NAZ = `(?:${NAZWY.map(n => n[0]).join('|')})(?![${L}])`;
const SUF = `(?: ${M}(?![${L}])(?: \\d{4})?|\\.(?:1[0-2]|0[1-9])(?!\\d)(?:\\.20\\d\\d)?)`;
// jeden element listy: „26”, „26 grudnia”, „28–30.12”, „od 24 do 28 grudnia”, „do 27 grudnia”, „w sylwestra”
const EL = `(?:(?:[Ww]e? )?${NAZ}|(?:[Oo]d ${DZ}${SUF}? do |[Oo]d |[Dd]o )?${DZ}(?:${SUF}?[–-]${DZ})?${SUF}?)`;
const ODST = '(?:, | oraz | i )', LISTA = new RegExp(`(?<![${L}\\d:,.–-])${EL}(?:${ODST}${EL})*(?![\\d:${L}–-]|[.,]\\d)`, 'g');
const iso = (r, m, d) => `${r}-${String(m).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
// rok bez podania = najbliższy dzisiejszej dacie
const data = (m, d, rok, dzis) => { if (rok) return iso(rok, m, d); const t = Date.parse(dzis), r = +dzis.slice(0, 4); return [r - 1, r, r + 1].map(x => iso(x, m, d)).sort((a, b) => Math.abs(Date.parse(a) - t) - Math.abs(Date.parse(b) - t))[0]; };
const miesRok = s => { const a = new RegExp(` (${M})(?: (\\d{4}))?$`).exec(s), b = /\.(1[0-2]|0[1-9])(?:\.(20\d\d))?$/.exec(s); return a ? [MIES.indexOf(a[1]) + 1, a[2], a[0]] : b ? [+b[1], b[2], b[0]] : null; };
// lista → null (to nie daty) albo { zost: tekst bez minionych dni, ile: liczba usuniętych }
function lista(t, dzis) {
  const cz = t.split(new RegExp(`(${ODST})`)), el = []; for (let i = 0; i < cz.length; i += 2) el.push({ t: cz[i], o: cz[i - 1] || '' });
  let suf = null;
  for (let i = el.length - 1; i >= 0; i--) { const e = el[i], n = NAZWY.find(x => new RegExp(`^(?:[Ww]e? )?${x[0]}$`).test(e.t));
    if (n) { e.k = n[1] ? data(n[1], n[2], null, dzis) : '9999'; continue; }
    const mr = miesRok(e.t); if (mr) suf = mr; else if (!suf) return null; else { e.t += suf[2]; e.dod = suf[2]; }   // „26 i 31 grudnia” – miesiąc z następnego
    const gole = e.t.slice(0, e.t.length - suf[2].length), d = /(\d+)$/.exec(gole); if (!d || +d[1] > 31) return null;
    if (suf[1] && +suf[1] < +dzis.slice(0, 4) - 1) return null;
    e.k = /^[Oo]d /.test(e.t) && !/ do /.test(e.t) && !/[–-]/.test(e.t) ? '9999' : data(suf[0], +d[1], suf[1], dzis); }
  const z = el.filter(e => e.k >= dzis); if (z.length === el.length) return { ile: 0, zost: t };
  // miesiąc tylko przy ostatnim dniu z tego miesiąca: „1 i 6 stycznia”
  z.forEach((e, i) => { if (e.dod && z[i + 1] && z[i + 1].t.endsWith(e.dod)) e.t = e.t.slice(0, -e.dod.length); });
  let s = ''; z.forEach((e, i) => { s += (i ? e.o : '') + e.t; });
  if (z.length && !/^we? /i.test(s) && /^we? /i.test(t) && NAZWY.some(n => new RegExp('^' + n[0]).test(s))) s = 'w ' + s;
  return { ile: el.length - z.length, zost: s };
}
const wielka = s => s.charAt(0).toUpperCase() + s.slice(1);
function zdanie(z, dzis) {
  let zm = false, zywe = false;
  let s = z.replace(LISTA, (t, poz) => { const r = /\d|[A-ZŚa-zś]/.test(t) && lista(t, dzis); if (!r) return t; if (r.zost) zywe = true; if (!r.ile) return t; zm = true;
    return r.zost ? (z.slice(0, poz).endsWith(', ') && /^W /.test(z) && / i /.test(t) && !/ i |, /.test(r.zost) ? '\u0002' : '') + r.zost : '\u0001'; });
  if (!zm) return z;
  s = s.replace(/, \u0002/g, ' i ').replace(/\u0002/g, '');   // „W poniedziałki, 31 grudnia i 1 stycznia” → „W poniedziałki i 1 stycznia”
  s = s.replace(/ ?\(\u0001\)/g, '').replace(/ (?:i|oraz) \u0001/g, '');   // „(27.12)”, „w dni powszednie i 27.12 przerwa”
  if (s.includes('\u0001')) {
    const kon = /[.;]$/.exec(s), c = (kon ? s.slice(0, -1) : s).split(/, /);
    const zo = c.filter(x => !x.includes('\u0001'));
    // minione dni w pierwszej części zdania: reszta mówi o tym samym dniu, chyba że ma własną datę od dziś
    if (!zo.length || (c[0].includes('\u0001') && !zywe)) return '';
    s = (c[0].includes('\u0001') ? zo.slice(zo.findIndex(x => { LISTA.lastIndex = 0; return LISTA.test(x); })) : zo).join(', ') + (kon ? kon[0] : ''); LISTA.lastIndex = 0;
  }
  return /^[A-ZĄĆĘŁŃÓŚŹŻ\d]/.test(z) ? wielka(s) : s;
}
const SKR = /(?:^|[\s(–])(?:tel|ul|al|pl|św|os|godz|nr|pon|wt|śr|czw|pt|sob|niedz|im|ok|min|np|r|m\.in)\.$/;
function swieze(t, dzis) {
  if (!t) return t || '';
  const cz = []; String(t).split(/(?<=[.;]) (?=\S)/).forEach(x => { const o = cz[cz.length - 1]; if (o && o.endsWith('.') && (SKR.test(o) || !/^[A-ZĄĆĘŁŃÓŚŹŻ\d„(]/.test(x))) cz[cz.length - 1] += ' ' + x; else cz.push(x); });
  const w = cz.map(x => zdanie(x, dzis)).filter(Boolean).map((x, i, a) => i && /\.$/.test(a[i - 1]) && cz.includes(x) && /;$/.test(cz[cz.indexOf(x) - 1] || '') ? wielka(x) : x); let s = w.join(' ');
  if (w.length && s !== t) { if (/;$/.test(s)) s = s.slice(0, -1); if (/^[A-ZĄĆĘŁŃÓŚŹŻ\d]/.test(t)) s = wielka(s); }
  return s;
}
module.exports = { swieze };
