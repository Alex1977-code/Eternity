// Texthilfen: Artikel, Fall, Einzahl und Mehrzahl, Zahlen, Beinamen, Namen. Dazu Stichproben aus laufenden Welten gegen die Fehler der Textprüfung P10.
import test from 'node:test';
import assert from 'node:assert/strict';
import { gross, ortFall, ortMit, ortVerb, ortsform, ORTSFORMEN, fallVonArtikel, reichNom, reichDat, reichWo, reichVerb, beinameFall, beinameImText, nameMitBeiname, besitz, zahlwort, stueck, menschen, leute, grosseZahl, verluste, liste, waehle, streue, bereinigeName } from '../public/sim/grammatik.js';
import { REGIONEN } from '../public/sim/weltreiche.js';
import { STAATEN } from '../public/sim/politik.js';
import { Simulation } from '../public/sim/simulation.js';

test('Regionen: Artikel, Fall und Verhältniswort', () => {
  assert.equal(ortMit('Anden', 'in'), 'in den Anden'); assert.equal(ortMit('Anden', 'In'), 'In den Anden');
  assert.equal(ortMit('Naher Osten', 'in'), 'im Nahen Osten'); assert.equal(ortMit('Naher Osten', 'In'), 'Im Nahen Osten');
  assert.equal(ortMit('Naher Osten', 'über'), 'über den Nahen Osten'); assert.equal(ortMit('Anden', 'Über'), 'Über die Anden');
  assert.equal(ortMit('Südliches Afrika', 'vor'), 'vor dem südlichen Afrika'); assert.equal(ortMit('Südliches Afrika', 'in'), 'im südlichen Afrika');
  assert.equal(ortMit('Kanada', 'in'), 'in Kanada'); assert.equal(ortMit('Japan und Korea', 'In'), 'In Japan und Korea');
  assert.equal(ortFall('Naher Osten', 'akk'), 'den Nahen Osten'); assert.equal(ortFall('Naher Osten', 'nom', true), 'Der Nahe Osten');
  assert.equal(ortFall('Naher Osten', 'nach'), 'in den Nahen Osten'); assert.equal(ortFall('Südliches Afrika', 'nach'), 'ins südliche Afrika'); assert.equal(ortFall('Kanada', 'nach'), 'nach Kanada');
  assert.equal(ortFall('Pampa', 'dat'), 'der Pampa'); assert.equal(ortFall('Mittelmeer', 'in'), 'im Mittelmeerraum');
  assert.equal(ortFall('Nordamerika Ost', 'in'), 'im Osten Nordamerikas');
  assert.equal(ortVerb('Anden', 'erklärt', 'erklären'), 'erklären'); assert.equal(ortVerb('Japan und Korea', 'erklärt', 'erklären'), 'erklären'); assert.equal(ortVerb('China', 'erklärt', 'erklären'), 'erklärt');
  assert.equal(ortFall('ferne Küsten', 'nach'), 'zu fernen Küsten');
});
test('jede Region hat alle Formen, die Einträge gehören zu echten Regionen', () => {
  for (const k of Object.keys(ORTSFORMEN)) if (k !== 'ferne Küsten') assert.ok(REGIONEN.some((r) => r.name === k), `unbekannte Region ${k}`);
  for (const r of REGIONEN) { const f = ortsform(r.name); for (const fall of ['nom', 'akk', 'dat', 'in', 'nach']) assert.ok(typeof f[fall] === 'string' && f[fall].length > 3, `${r.name} ${fall}`); assert.ok(!/ (ist|sind)$/.test(f.in)); assert.ok(f.in.startsWith('in') || f.in.startsWith('im') || f.in.startsWith('an'), `${r.name}: ${f.in}`); }
});
test('Staatsformen: jede hat einen Artikel, Fälle stimmen', () => {
  for (const [k, s] of Object.entries(STAATEN)) assert.match(s.art, /^(der|die|das) /, k);
  assert.equal(STAATEN.monarchie.art, 'das Königreich'); assert.equal(fallVonArtikel('das Königreich', 'akk'), 'das Königreich'); assert.equal(fallVonArtikel('das Königreich', 'dat'), 'dem Königreich');
  assert.equal(fallVonArtikel('der Kommunismus', 'akk'), 'den Kommunismus'); assert.equal(fallVonArtikel('die Republik', 'dat'), 'der Republik'); assert.equal(fallVonArtikel('der Ältestenrat', 'dat'), 'dem Ältestenrat');
});
test('Reiche: Völker in der Mehrzahl, erfundene Länder in der Einzahl', () => {
  const volk = { name: 'Merni', volk: 2 }, land = { name: 'Karessa', volk: null };
  assert.equal(reichNom(volk), 'die Merni'); assert.equal(reichDat(volk), 'den Merni'); assert.equal(reichWo(volk), 'bei den Merni'); assert.equal(reichVerb(volk, 'erobert', 'erobern'), 'erobern');
  assert.equal(reichNom(land), 'Karessa'); assert.equal(reichDat(land), 'Karessa'); assert.equal(reichWo(land), 'in Karessa'); assert.equal(reichVerb(land, 'erobert', 'erobern'), 'erobert');
});
test('Zahlen: Wörter bis zwölf, Einzahl bei eins, große Zahlen', () => {
  assert.equal(zahlwort(1, 'm', 'nom'), 'ein'); assert.equal(zahlwort(1, 'm', 'akk'), 'einen'); assert.equal(zahlwort(1, 'w'), 'eine'); assert.equal(zahlwort(1, 's'), 'ein'); assert.equal(zahlwort(9), 'neun'); assert.equal(zahlwort(12), 'zwölf'); assert.equal(zahlwort(13), '13'); assert.equal(zahlwort(1234), '1.234');
  assert.equal(menschen(1), 'ein Mensch'); assert.equal(menschen(1, 'akk'), 'einen Menschen'); assert.equal(menschen(1, 'dat'), 'einem Menschen'); assert.equal(menschen(2), 'zwei Menschen'); assert.equal(menschen(0), 'keine Menschen'); assert.equal(menschen(40), '40 Menschen');
  assert.equal(stueck(1, 'Gebäude', 'Gebäude', 's'), 'ein Gebäude'); assert.equal(stueck(3, 'Gebäude', 'Gebäude', 's'), 'drei Gebäude'); assert.equal(stueck(1, 'Geburt', 'Geburten', 'w'), 'eine Geburt');
  assert.equal(grosseZahl(1e6), 'eine Million'); assert.equal(grosseZahl(1.04e6), 'eine Million'); assert.equal(grosseZahl(2e6), '2 Millionen'); assert.equal(grosseZahl(2.5e6), '2,5 Millionen'); assert.equal(grosseZahl(1449.5e6), '1,4 Milliarden'); assert.equal(grosseZahl(1082.7e6), '1,1 Milliarden'); assert.equal(grosseZahl(1e9), 'eine Milliarde'); assert.equal(grosseZahl(999.97e6), 'eine Milliarde'); assert.equal(grosseZahl(12345), '12.345'); assert.equal(grosseZahl(3e9), '3 Milliarden');
  assert.equal(leute(1), 'ein Mensch'); assert.equal(leute(1e6), 'eine Million Menschen'); assert.equal(leute(7e6), '7 Millionen Menschen');
  assert.deepEqual(verluste(110, 0), { text: '110 Wesen', mz: true }); assert.deepEqual(verluste(1, 0), { text: 'ein Wesen', mz: false }); assert.deepEqual(verluste(0, 1), { text: 'ein Gebäude', mz: false }); assert.deepEqual(verluste(2, 3), { text: 'zwei Wesen und drei Gebäude', mz: true });
  assert.equal(liste(['A', 'B', 'C']), 'A, B und C'); assert.equal(liste(['A', 'B']), 'A und B'); assert.equal(liste(['A']), 'A');
});
test('Beinamen im richtigen Fall, Besitz', () => {
  assert.equal(beinameFall('der Gütige', 'akk'), 'den Gütigen'); assert.equal(beinameFall('der Gütige', 'dat'), 'dem Gütigen'); assert.equal(beinameFall('der Weise', 'gen'), 'des Weisen');
  assert.equal(beinameFall('die Fromme', 'akk'), 'die Fromme'); assert.equal(beinameFall('die Fromme', 'dat'), 'der Frommen'); assert.equal(beinameFall('die Fromme', 'nom'), 'die Fromme'); assert.equal(beinameFall(null, 'dat'), '');
  assert.equal(nameMitBeiname('Arivi', 'der Gütige', 'dat'), 'Arivi dem Gütigen'); assert.equal(nameMitBeiname('Orten', null, 'dat'), 'Orten');
  assert.equal(beinameImText('Arivi der Gütige', 'dat'), 'Arivi dem Gütigen'); assert.equal(beinameImText('Orten die Fromme', 'dat'), 'Orten der Frommen'); assert.equal(beinameImText('Ormi', 'dat'), 'Ormi');
  assert.equal(besitz('Arivi'), 'Arivis'); assert.equal(besitz('Max'), "Max'"); assert.equal(besitz('Hans'), "Hans'");
  assert.equal(gross('abc'), 'Abc');
});
test('Wahl ohne Zufall der Welt, gleichmäßig; Namen ohne Wörter und Ersatzschreibung', () => {
  const l = ['a', 'b', 'c', 'd', 'e', 'f', 'g', 'h', 'i', 'j', 'k', 'l']; const c = {}; for (let i = 0; i < 12000; i++) { const x = waehle(l, 7, i, 'x'); c[x] = (c[x] || 0) + 1; }
  for (const k of l) assert.ok(c[k] > 800 && c[k] < 1200, `${k}: ${c[k]}`); assert.equal(waehle(l, 1, 2, 3), waehle(l, 1, 2, 3)); assert.ok(streue(1, 2) !== streue(2, 1));
  for (const n of ['Kein', 'Habe', 'Aha', 'Rabe', 'Hain', 'Rain', 'Hake']) { assert.notEqual(bereinigeName(n), n, n); assert.equal(bereinigeName(n).length, n.length, `gleich lang: ${n}`); }
  assert.equal(bereinigeName('Moelke'), 'Möhlke'); assert.equal(bereinigeName('Draenland'), 'Drähnland'); assert.equal(bereinigeName('Akael'), 'Akähl'); assert.equal(bereinigeName('Tuel'), 'Tühl'); assert.equal(bereinigeName('Aeron'), 'Ähron'); assert.equal(bereinigeName('Mira'), 'Mira');
});

// ---------- Stichproben: laufende Welten dürfen die alten Fehler nicht mehr zeigen ----------
const REG = 'Naher Osten|Anden|Pampa|Mittelmeer|Südliches Afrika|Nordamerika Ost|Nordamerika West';
const FORM = 'Königreich|Kommunismus|Republik|Demokratie|Gottesstaat|Ältestenrat|Feudalherrschaft|Anarchie|Technokratie|Militärdiktatur|Wirtschaftsoligarchie|Häuptlingsherrschaft';
const FEHLER = [
  [new RegExp(`\\b(erreichen|nach|In|in|aus|von|landen in|erobert|trifft|über|Über|durch|Vor|vor) (${REG})\\b`), 'Region ohne Artikel'], [new RegExp(`^(${REG}) (ist unbewohnt|erklärt|gehört)`), 'Region als Gegenstand'], [/Japan und Korea erklärt/, 'Mehrzahl'],
  [new RegExp(`(schon|behalten|herrscht|haben doch schon|gilt) (${FORM})\\b`), 'Staatsform ohne Artikel'], [/(^|[^\d.,])1 (Millionen|Menschen|Gebäude|Wesen|Kinder|Tiere)/, 'Einzahl'], [/\d\.\d{3},\d Millionen/, 'Milliarden'],
  [/Herausgekommen ist (den|die|das)|zuhört erfunden/, 'Erfindung'], [/Man nennt (ihn|sie) nun der |Stelle von [A-ZÄÖÜ]\w+ (der|die) [A-ZÄÖÜ]\w+e\b/, 'Beiname im falschen Fall'],
  [/Zwei Wörter, beide richtig|unterschätzt|mit dem Irren|Simulation sind|Fun Fact|Ich bin ein Saurier|Spielt Saurier|Archaeopteryx|Außerdem kostet|Du spürst: Ihre|Etwas in ihnen will/, 'alter Wortlaut'],
  [/Das Geheimnis lüften: |mit 100 % vor|\(0 %\)|\b0 (Gebäude|Wesen)\b| und \w+ und \w+ (brechen|bricht) auf/, 'Doppelpunkt, Prozent, Null, Aufzählung'], [/Weihrauch|goldenen Kelch|Teufel|wie der Sand|Drei Könige|Und es wurde Licht|Auserwählen|Paradiesgarten|Froschplage|Sprachverwirrung/, 'Anklang an echte Religion'],
  [/undefined|NaN|\[object|  /, 'Format'],
];
test('Chronik, Tagebuch und Antworten aus frischen Welten: keine Fehler aus P10', { timeout: 600000 }, () => {
  let n = 0; const namen = new Set();
  for (const [saat, takte] of [[3, 24000], [8, 14000]]) {
    const sim = new Simulation(saat), alle = [];
    for (let i = 1; i <= takte; i++) { sim.schritt(); if (i % 3000 === 0) { for (const c of sim.chronik) alle.push(c.text); for (const w of sim.wesen) { for (const e of w.char?.tagebuch || []) alle.push(e.text); for (const e of w.erinnerung || []) alle.push(e.text); if (w.name) namen.add(String(w.name)); } for (const v of sim.voelker) namen.add(v.name); for (const r of sim.erde.reiche) namen.add(r.name); } }
    for (const t of new Set(alle)) { n++; for (const [re, was] of FEHLER) assert.ok(!re.test(t), `${was}: ${t}`); }
  }
  for (const m of namen) { assert.ok(!/^(Kein|Habe|Aha|Rabe|Hain|Rain|Hake)$/.test(m), `Wortname ${m}`); if (/^[A-ZÄÖÜ][a-zäöüß]+$/.test(m)) assert.ok(!/(?<!q)(ae|oe|ue)/.test(m) || /^(Manuel|Raphael|Samuel|Michael|Daniel|Joel|Israel)/.test(m) || m.length > 12, `Ersatzschreibung ${m}`); }
  assert.ok(n > 600, `nur ${n} verschiedene Sätze`);
});
test('Texte von Hand: Nachruf, Wahl, Gesetz, Ernte und Blitz haben mindestens zwölf Fassungen', async () => {
  const { nachruf } = await import('../public/sim/charakter.js'); assert.equal(typeof nachruf, 'function');
  const src = (await import('node:fs')).readFileSync(new URL('../public/sim/charakter.js', import.meta.url), 'utf8');
  const zaehle = (name) => { const m = new RegExp(`const ${name} = \\[(.*)\\];`).exec(src); return m ? (m[1].match(/'[^']{12,}'/g) || []).length : 0; };
  for (const k of ['NACHRUF_TRAUER', 'NACHRUF_ZIEL', 'WAHL_MIT', 'WAHL_OHNE', 'GESETZ_SATZ']) assert.ok(zaehle(k) >= 12, `${k}: ${zaehle(k)}`);
  const alt = (await import('node:fs')).readFileSync(new URL('../public/sim/charakter.js', import.meta.url), 'utf8'); const m = /alter: \[([^\]]*)\]/.exec(alt); assert.ok((m[1].match(/'[^']+'/g) || []).length >= 12, 'Nachruf (Alter)');
  // Fälle in den Vorlagen: {G} (dritter Fall) nur nach „vor“, großgeschriebene Fürwörter nur am Satzanfang
  for (const k of ['WAHL_MIT', 'WAHL_OHNE']) for (const t of new RegExp(`const ${k} = \\[(.*)\\];`).exec(src)[1].match(/'[^']{12,}'/g)) { if (/\{G\}/.test(t)) assert.match(t, /vor \{G\}/, t); }
  for (const t of /const GESETZ_SATZ = \[(.*)\];/.exec(src)[1].match(/'[^']{12,}'/g)) assert.ok(!/von \{W\}/.test(t), `Beiname im falschen Fall: ${t}`);
  for (const k of ['NACHRUF_TRAUER', 'NACHRUF_ZIEL']) for (const t of new RegExp(`const ${k} = \\[(.*)\\];`).exec(src)[1].match(/'[^']{12,}'/g)) for (const m of t.matchAll(/\{(Sein|Er)\}/g)) assert.ok(m.index === 1 || /[.:] $/.test(t.slice(0, m.index)), `Fürwort groß mitten im Satz: ${t}`);
  const nah = (await import('node:fs')).readFileSync(new URL('../public/sim/nahrung.js', import.meta.url), 'utf8'); for (const k of ['MISSERNTE', 'REICHE_ERNTE']) assert.ok((new RegExp(`const ${k} = \\[(.*)\\];`).exec(nah)[1].match(/'[^']{12,}'/g) || []).length >= 12, k);
  const ere = (await import('node:fs')).readFileSync(new URL('../public/sim/ereignisse.js', import.meta.url), 'utf8'); assert.ok((/blitz: \[([^\]]*)\],/.exec(ere)[1].match(/'[^']+'/g) || []).length >= 12, 'Blitz'); assert.ok((/waehle\(\[('Ein Blitz fährt herab und trifft \{X\}\.'[^\]]*)\]/.exec(ere)[1].match(/'[^']+'/g) || []).length >= 12, 'Blitz (Treffer)');
});
