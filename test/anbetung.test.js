import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { Simulation } from '../public/sim/simulation.js';
import { anbetung, zerlege, silben, vokale, zeitplan, TEXTE, letzteTat, schlagZeit, SCHLAG } from '../public/sim/anbetung.js';

const alt = () => Simulation.laden(JSON.parse(readFileSync(new URL('./alt-v2.json', import.meta.url), 'utf8')));
const attrappe = (extra = {}) => ({ saat: 7, takt: 1000, wesen: [], effekte: [], chronik: [], zaehler: {}, ...extra });
const STAATEN = ['', 'kommunismus', 'demokratie', 'monarchie', 'feudal', 'kapitalismus'];
const TATEN = [undefined, 'regen', 'manna', 'heilung', 'blitz', 'duerre', 'flut', 'tsunami', 'beben', 'vulkan', 'meteor', 'seuche', 'tornado', 'heuschrecken', 'finsternis', 'regenbogen', 'saurier', 'eiszeit', 'klimawandel', 'neuesEreignis'];
// alle Zustände, die die Wahl beeinflussen
function* zustaende() {
  let n = 0;
  for (let st = 0; st < 8; st++) for (const g of [0.8, 0, -0.7]) for (const art of ['lob', 'dank', 'bitte']) for (const x of STAATEN) {
    const tat = TATEN[(n * 7 + st) % TATEN.length], hunger = n % 3 === 0, krieg = n % 5 === 0, gabe = n % 2 === 0 ? 'einen goldenen Kelch' : null;
    const wesen = st >= 5 ? Array.from({ length: 10 }, (_, i) => ({ volk: 3, linie: i < 3 && n % 2 ? 2 : 0 })) : [];
    yield { sim: attrappe({ effekte: tat ? [{ typ: tat }] : [], wesen }), v: { id: 3, stufe: st, gottesbild: g, andachtArt: art, staat: x || undefined, hungersnot: hunger, nahrung: hunger ? 0 : 20, pop: 10, imKrieg: krieg, gabe: gabe ? { was: gabe } : null, andachtNr: 1 + (n * 13) % 40 }, n: n++ };
  }
}
const alleZeilen = (a) => a.zeilen.map((z) => z.text);

test('mindestens 60 verschiedene Paare, einwandfreie Texte', () => {
  const paare = [...TEXTE.RUFE, ...TEXTE.MITTE];
  assert.ok(paare.length >= 60, `nur ${paare.length} Paare`);
  const texte = paare.flatMap((p) => [p.vor, p.chor]).concat(TEXTE.SCHLUSS.map((p) => p.chor));
  assert.equal(new Set(texte).size, texte.length, 'doppelte Zeilen');
  const verboten = /\b(Amen|Halleluja|Allah|Jahwe|Jehova|Jesus|Christus|Buddha|Vaterunser|Hosianna|Gloria|Kyrie|Zeus|Odin)\b/i;
  for (const t of texte) {
    assert.ok(t.length <= 90, `zu lang: ${t}`); assert.ok(!verboten.test(t), `echter Name: ${t}`);
    assert.ok(!/  |\s[!?.,]|undefined|NaN|\[object/.test(t), `Format: ${t}`); assert.ok(/[.!?…]$/.test(t), `ohne Satzzeichen: ${t}`); assert.ok(/^[A-ZÄÖÜ…]/.test(t), `Anfang: ${t}`);
    assert.ok(!/[a-zäöüß]\s[,;:]/.test(t), `Komma: ${t}`);
  }
});

test('Wahl über viele Zustände: ohne undefined und NaN, Zeilenlänge, Aufbau', () => {
  let anzahl = 0; const gesehen = new Set();
  for (const { sim, v } of zustaende()) {
    const a = anbetung(sim, v); anzahl++;
    assert.ok(Number.isFinite(a.laune) && a.laune >= -1 && a.laune <= 1);
    const z = a.zeilen, paare = (z.length - 1) / 2;
    assert.ok(Number.isInteger(paare) && paare >= 3 && paare <= 5, `${paare} Paare`);
    z.forEach((q, i) => { assert.ok(q.wer === (i === z.length - 1 || i % 2 ? 'chor' : 'vor')); assert.equal(typeof q.text, 'string'); assert.ok(q.text.length > 3 && q.text.length <= 90, q.text); assert.ok(!/undefined|NaN|null|\{|\}/.test(q.text), q.text); gesehen.add(q.text); });
    assert.ok(z[z.length - 1].schluss && z[z.length - 1].wer === 'chor');
    assert.equal(new Set(alleZeilen(a)).size, z.length, 'Zeile doppelt in einer Andacht');
  }
  assert.ok(anzahl > 400 && gesehen.size > 150, `${anzahl} Zustände, ${gesehen.size} verschiedene Zeilen`);
});

test('Zeit, Gottesbild, Anlass, Staat, Gabe und Tat wirken auf die Wahl', () => {
  const sim = attrappe(), basis = { id: 1, stufe: 0, gottesbild: 0.5, andachtArt: 'lob', pop: 10, nahrung: 20 };
  const nimm = (v, f) => { const s = new Set(); for (let nr = 1; nr <= 120; nr++) for (const t of alleZeilen(anbetung(f?.sim || sim, { ...basis, ...v, andachtNr: nr }))) s.add(t); return s; };
  assert.ok(nimm({}).has('Uga! Danke für Fleisch!'), 'Urmensch');
  assert.ok(nimm({ stufe: 5 }).has('Bei dir ruckelt nichts. Bei uns alles!'), 'Moderne mit WLAN');
  assert.ok([...nimm({ stufe: 7 })].some((t) => /Glas|Besprechungen|Wunder fehlt|Verzögerung/.test(t)), 'Hochzivilisation');
  assert.ok(![...nimm({ stufe: 0 })].some((t) => /WLAN|Akku|Fabrik/.test(t)), 'Urmensch ohne Technik');
  assert.ok([...nimm({ stufe: 4, staat: 'kommunismus' })].some((t) => /gehört uns allen/.test(t)), 'Kommunismus');
  assert.ok(![...nimm({ stufe: 4 })].some((t) => /gehört uns allen/.test(t)), 'kein Kommunismus ohne Kommunismus');
  assert.ok([...nimm({ stufe: 2, gabe: { was: 'Öl und Wein' } })].some((t) => t.includes('Öl und Wein')), 'Gabe wird genannt');
  assert.ok(![...nimm({ stufe: 2 })].some((t) => /Wir bringen dir|Nimm .*Großer/.test(t)), 'ohne Gabe keine Gabenzeile');
  assert.ok([...nimm({ stufe: 3, hungersnot: true })].some((t) => /Töpfe|Magen|Wunder gebrauchen|Suppe dünn|Beilage/.test(t)), 'Hunger');
  assert.ok([...nimm({ stufe: 3, imKrieg: true })].some((t) => /Nachbarn|Krieg|Frieden|Schütze/.test(t)), 'Krieg');
  assert.ok([...nimm({ stufe: 3, gottesbild: -0.8 })].some((t) => /furchtbar|zittern|Zorn|streng/i.test(t)), 'furchtbarer Gott');
  assert.ok([...nimm({ stufe: 3, gottesbild: 0 })].some((t) => /Wetter|Laune|Rätsel|brav|Man weiß/.test(t)), 'launischer Gott');
  assert.ok([...nimm({ stufe: 3, andachtArt: 'bitte' })].some((t) => /Unsinn|wieder gut|Besserung|Rücken|Wort von dir/.test(t)), 'Reue');
  assert.ok([...nimm({ stufe: 3, andachtArt: 'dank' })].some((t) => /danken|Dank|verdanken/.test(t)), 'Dank');
  const regen = { sim: attrappe({ effekte: [{ typ: 'regen' }] }) }; assert.ok([...nimm({ stufe: 3 }, regen)].some((t) => /regnen/.test(t)), 'Tat: Regen');
  const chron = attrappe({ chronik: [{ takt: 900, art: 'zorn', text: 'x' }] }); assert.equal(letzteTat(chron), 'zorn'); assert.equal(letzteTat(attrappe({ effekte: [{ typ: 'beben' }] })), 'beben'); assert.equal(letzteTat(attrappe()), null);
  const m = attrappe({ wesen: Array.from({ length: 10 }, (_, i) => ({ volk: 1, linie: i < 4 ? 2 : 0 })) });
  assert.ok([...nimm({ stufe: 6 }, { sim: m })].some((t) => /Wolke|Maschine|Prozessor|aktualisiert/.test(t)), 'Verschmolzene machen Technikwitze');
  assert.ok(![...nimm({ stufe: 6 })].some((t) => /Prozessor|Fehlermeldungen/.test(t)), 'ohne Verschmolzene keine');
});

test('aufeinander folgende Andachten wiederholen weder Paare noch Zeilen', () => {
  for (const { sim, v, n } of zustaende()) {
    if (n % 7) continue;
    let vor = null;
    for (let nr = 1; nr <= 30; nr++) {
      const a = anbetung(sim, { ...v, andachtNr: nr });
      if (vor) { assert.ok(!a.paare.some((p) => vor.paare.includes(p)), `Paar wiederholt, Stufe ${v.stufe} Nr ${nr}`); assert.notEqual(a.schluss, vor.schluss, 'Schluss wiederholt'); const alt_ = new Set(alleZeilen(vor)); assert.ok(!alleZeilen(a).some((t) => alt_.has(t)), 'Zeile wiederholt'); }
      vor = a;
    }
  }
  // mit Gedächtnis des Chors: ausdrücklich Vermiedenes kommt nicht
  const sim = attrappe(), v = { id: 1, stufe: 3, gottesbild: 0.5, andachtArt: 'lob', andachtNr: 4, pop: 10, nahrung: 20 }, a = anbetung(sim, v), b = anbetung(sim, v, a.paare);
  assert.ok(!b.paare.some((p) => a.paare.includes(p)));
});

test('wer lange zuschaut, hört viele verschiedene Verse', () => {
  const sim = attrappe(), s = new Set();
  for (let nr = 1; nr <= 100; nr++) for (const t of alleZeilen(anbetung(sim, { id: 2, stufe: 5, gottesbild: 0.4, andachtArt: 'lob', andachtNr: nr, pop: 10, nahrung: 20 }))) s.add(t);
  assert.ok(s.size >= 64, `nur ${s.size} verschiedene Zeilen in 100 Andachten`);
});

test('Silbentrennung und Vokalableitung', () => {
  const sil = (t) => silben(t).map((s) => s.t.replace(/[^A-Za-zÄÖÜäöüß]/g, ''));
  assert.deepEqual(sil('Großer da oben!'), ['Gro', 'ßer', 'da', 'o', 'ben']);
  assert.deepEqual(vokale('Großer da oben!'), ['o', 'ə', 'a', 'o', 'ə']);
  assert.deepEqual(sil('Uga! Danke für Fleisch!'), ['U', 'ga', 'Dan', 'ke', 'für', 'Fleisch']);
  assert.deepEqual(vokale('Käse'), ['ä', 'ə']); assert.deepEqual(vokale('Öl'), ['ö']); assert.deepEqual(vokale('Übung'), ['ü', 'u']);
  assert.deepEqual(vokale('Eisen'), ['ei', 'ə']); assert.deepEqual(vokale('Haus'), ['au']); assert.deepEqual(vokale('Feuer'), ['eu', 'ə']); assert.deepEqual(vokale('Freude'), ['eu', 'ə']); assert.deepEqual(vokale('Häuser'), ['eu', 'ə']);
  assert.deepEqual(sil('Fenster'), ['Fen', 'ster']); assert.deepEqual(sil('Quelle'), ['Quel', 'le']); assert.deepEqual(vokale('Quelle'), ['e', 'ə']); assert.deepEqual(sil('Akku'), ['Ak', 'ku']); assert.deepEqual(vokale('Tier'), ['i']);
  assert.deepEqual(sil('gegessen'), ['ge', 'ges', 'sen']); assert.deepEqual(silben('gegessen').map((s) => s.betont), [false, true, false]);
  const z = zerlege('Du! „Ja“, sagte er … Nein?'); assert.equal(z.map((x) => x.t).join(''), 'Du! „Ja“, sagte er … Nein?');
  for (const p of [...TEXTE.RUFE, ...TEXTE.MITTE, ...TEXTE.SCHLUSS]) for (const t of [p.vor, p.chor]) {
    if (!t) continue; const q = zerlege(t.replace('{gabe}', 'einen Krug')); assert.equal(q.map((x) => x.t).join(''), t.replace('{gabe}', 'einen Krug'), 'Stücke ergeben den Text');
    const s = q.filter((x) => x.silbe); assert.ok(s.length >= 2 && s.length <= 20, `${s.length} Silben: ${t}`);
    for (const x of s) assert.ok(/^(a|e|i|o|u|ä|ö|ü|ei|au|eu|ə)$/.test(x.vokal), `Vokal ${x.vokal} in ${t}`);
    assert.ok(s.some((x) => x.betont), `ohne Betonung: ${t}`);
  }
});

test('Zeitplan der Verse passt in die Andacht (15 Sekunden)', () => {
  let n = 0;
  for (const { sim, v } of zustaende()) {
    n++; const a = anbetung(sim, v);
    for (const opt of [{}, { takt0: n * 0.37 }, { dauer: 9 }]) {
      const dauer = opt.dauer ?? 15, p = zeitplan(a.zeilen, opt);
      assert.ok(p.ende <= dauer, `Ende ${p.ende} > ${dauer}`); assert.ok(p.zeilen.length >= (dauer >= 14 ? 5 : 3) && p.zeilen.length % 2 === 1, `${p.zeilen.length} Zeilen`);
      let t = 0; for (const z of p.zeilen) { assert.ok(Number.isFinite(z.ab) && Number.isFinite(z.dauer) && z.dauer > 0.5 && z.dauer < 4, `Dauer ${z.dauer}`); assert.ok(z.ab >= t - 1e-6, 'Überlappung'); assert.ok(z.ab + z.dauer <= dauer - 0.5, `Zeile endet ${z.ab + z.dauer}`); assert.ok(z.tempo >= 0.7 && z.tempo <= 1.45, `Tempo ${z.tempo}`); t = z.ab + z.dauer; }
      assert.equal(p.zeilen.at(-1).wer, 'chor'); assert.ok(p.zeilen.at(-1).schluss);
    }
  }
});

test('Schläge der Verneigung (Takt 0,22): Musik und Zeilen beginnen darauf', () => {
  // Die Figuren heben bei u = 0,04 die Arme und verneigen sich bei u = 0,5: alle 2,27 s ein Schlag
  for (let t0 = 0; t0 < 9; t0 += 0.37) {
    const x = schlagZeit(t0, 0.9), u = ((t0 + x) * 0.22) % 1, d = Math.min(...[0.02, 0.52].map((p) => Math.min(Math.abs(u - p), 1 - Math.abs(u - p))));
    assert.ok(x >= 0.9 - 1e-9 && x < 0.9 + SCHLAG + 1e-9 && d < 1e-6, `Schlag bei u=${u}`);
    assert.ok(Math.abs(schlagZeit(t0, x + 0.01) - x - SCHLAG) < 1e-6, 'Schläge im Abstand einer halben Verneigung');
  }
  assert.ok(Math.abs(SCHLAG - 2.2727) < 0.001);
  // kurze Zeilen lassen Luft: dann beginnen sie auf dem Schlag
  const text = (w, t) => ({ wer: w, text: t }), z = [text('vor', 'Großer da oben!'), text('chor', 'Uga! Danke für Fleisch!'), text('vor', 'Wer macht die Sonne an?'), text('chor', 'Du! Und den Mond auch!'), text('chor', 'Uga, uga, Großer!')];
  let nah = 0, alle = 0;
  for (let t0 = 0; t0 < 4.5; t0 += 0.3) { const p = zeitplan(z, { takt0: t0 }); assert.ok(p.ende <= 15); for (const q of p.zeilen) { alle++; const u = ((t0 + q.ab) * 0.22) % 1, d = Math.min(...[0.02, 0.52].map((p_) => Math.min(Math.abs(u - p_), 1 - Math.abs(u - p_)))); if (d < 0.01) nah++; } }
  assert.ok(nah / alle > 0.3, `nur ${nah} von ${alle} Zeilen auf dem Schlag`);
});

test('deterministisch, ohne Math.random, ohne Eingriff in die Welt', () => {
  const zufall = Math.random; Math.random = () => { throw new Error('Math.random in der Simulation'); };
  try { for (const { sim, v } of zustaende()) { assert.deepEqual(anbetung(sim, v), anbetung(sim, v)); } } finally { Math.random = zufall; }
  const a = alt(), b = alt(); for (let i = 0; i < 1500; i++) { a.schritt(); b.schritt(); if (i % 40 === 0) for (const v of a.voelker) { const vorher = JSON.stringify(v), s = a.z.s; const r = anbetung(a, v); assert.equal(a.z.s, s, 'sim.z verändert'); assert.equal(JSON.stringify(v), vorher, 'Volk verändert'); assert.ok(r.zeilen.length >= 7); } }
  assert.equal(a.sichern(), b.sichern(), 'Weltlauf nicht bitgleich'); assert.equal(a.z.s, b.z.s);
});

// ---------- Andacht von 15 Sekunden: Verse, Melodie und Schluss passen ganz hinein ----------
import { komponiere, REZEPT } from '../public/ui/chor.js';
import { DAUER } from '../public/sim/anbetung.js';
test('volle Andacht (15 Sekunden): immer Anruf, zwei Verspaare aus der Mitte und Schluss (sieben Zeilen), Sprechtempo wie bisher', () => {
  let n = 0, tmax = 0, ende = 0;
  for (const { sim, v } of zustaende()) {
    for (const nr of [1, 2, 3]) {
      const a = anbetung(sim, { ...v, andachtNr: nr }, [], { dauer: DAUER }), p = zeitplan(a.zeilen, { dauer: DAUER, takt0: n * 0.37 + nr }); n++;
      assert.ok(p.zeilen.length >= 7 && p.zeilen.length % 2 === 1, `${p.zeilen.length} Zeilen`);
      assert.ok(p.zeilen[0].wer === 'vor' && p.zeilen[1].wer === 'chor' && p.zeilen.at(-1).schluss, 'Aufbau');
      assert.ok(p.ende <= DAUER - 0.55, `Ende ${p.ende}`); for (const z of p.zeilen) tmax = Math.max(tmax, z.tempo); ende = Math.max(ende, p.ende);
    }
  }
  assert.ok(tmax <= 1.35, `Sprechtempo bis ${tmax}`); assert.ok(n > 1000);
});
test('mindestens 30 Anrufe und 30 Schlusssätze, einwandfrei und ohne echte Namen', () => {
  assert.ok(TEXTE.RUFE.length >= 30 && TEXTE.SCHLUSS.length >= 30, `${TEXTE.RUFE.length} Anrufe, ${TEXTE.SCHLUSS.length} Schlüsse`);
  const verboten = /\b(Amen|Halleluja|Allah|Jahwe|Jesus|Christus|Buddha|Vaterunser|Zeus|Odin|Dom|Weihrauch)\b/;
  for (const t of [...TEXTE.RUFE.flatMap((p) => [p.vor, p.chor]), ...TEXTE.SCHLUSS.map((p) => p.chor)]) { assert.ok(t.length <= 90 && !verboten.test(t) && /^[A-ZÄÖÜ…].*[.!?…]$/.test(t), t); }
  const sim = attrappe(), s = new Set(); for (let nr = 1; nr <= 60; nr++) { const a = anbetung(sim, { id: 2, stufe: 3, gottesbild: 0.5, andachtArt: 'lob', andachtNr: nr, pop: 10, nahrung: 20 }); s.add(a.zeilen[0].text); s.add(a.zeilen.at(-1).text); }
  assert.ok(s.size >= 14, `nur ${s.size} verschiedene Anrufe und Schlüsse in 60 Andachten`);
  const ruf = new Set(), schl = new Set();
  for (let st = 0; st < 8; st++) for (const g of [0.8, 0, -0.7]) for (const art of ['lob', 'dank', 'bitte']) for (const h of [0, 1]) for (const k of [0, 1]) for (const ga of [0, 1]) for (let nr = 1; nr <= 8; nr++) {
    const a = anbetung(sim, { id: 3, stufe: st, gottesbild: g, andachtArt: art, andachtNr: nr, pop: 10, nahrung: h ? 0 : 20, hungersnot: !!h, imKrieg: !!k, gabe: ga ? { was: 'einen Krug' } : null }); ruf.add(a.zeilen[0].text); schl.add(a.zeilen.at(-1).text);
  }
  assert.ok(ruf.size >= 30 && schl.size >= 30, `Anrufe ${ruf.size}, Schlüsse ${schl.size} über alle Lagen`);
});
test('Musik: Schlusstakt und Ausklang liegen vor dem Ausblenden, bei jedem Beginn auf dem Schlag', () => {
  const beat = SCHLAG / 4;
  for (let stufe = 0; stufe < 8; stufe++) for (let k = 0; k <= 8; k++) {
    const start = 0.9 + k * (SCHLAG / 8), mus = komponiere({ stufe, beat, start, modus: 'dur', wurzel: 50, variante: k % 3, dauer: DAUER, kurz: false });
    let ende = 0; for (const x of mus.noten) ende = Math.max(ende, x.t + x.dauer);
    assert.ok(ende <= DAUER - 0.5, `Stufe ${stufe} Beginn ${start.toFixed(2)}: Musik endet bei ${ende.toFixed(2)}`);
    assert.ok(mus.takte >= 4, `${mus.takte} Takte`); assert.ok(mus.noten.some((x) => x.rolle === 'akkord' && x.bar === 4), 'Schlussakkord fehlt'); assert.ok(mus.noten.some((x) => x.rolle === 'melodie' && x.bar === 4), 'Schlussmelodie fehlt');
  }
  // knapp: weniger Takte, der Schluss bleibt
  const knapp = komponiere({ stufe: 3, beat, start: 2.5, modus: 'dur', wurzel: 50, variante: 0, dauer: 11, kurz: false }); assert.ok(knapp.takte < 5 && knapp.noten.some((x) => x.bar === 4 && x.rolle === 'akkord'));
});
test('Moderne und Raumfahrt klingen verschieden, Leier und Glas ohne harten Anschlag', async () => {
  const r5 = REZEPT[5], r6 = REZEPT[6]; assert.notEqual(r5.lead, r6.lead); assert.notEqual(r5.arp, r6.arp); assert.notEqual(r5.pad, r6.pad); assert.ok(r6.echo && !r5.echo);
  const src = (await import('node:fs')).readFileSync(new URL('../public/ui/chor.js', import.meta.url), 'utf8');
  assert.match(src, /leier\(t, f, a, d = 1\.3\) \{ const e = this\.huelle\(t, a, 0\.0[2-9]/); assert.match(src, /glas\(t, f, a, d = 3\.2\) \{ const c = this\.c, e = this\.huelle\(t, a, 0\.0[2-9]/);
});

// ---------- Nachklang: gebetet wird 11 Sekunden, der Chor singt 4 Sekunden länger ----------
import { Chor } from '../public/ui/chor.js';
import { NACHKLANG } from '../public/sim/volk.js';
test('Nachklang: nach der Andacht zählt v.nachklang vier Sekunden herunter, die Andacht selbst bleibt bei 11 Sekunden', () => {
  const s = alt(); let v = null, a0 = 0, e = 0, n = 0;
  for (let i = 0; i < 9000 && !v; i++) { s.schritt(); v = s.voelker.find((x) => x.andacht >= 100); if (v) a0 = s.takt; }
  assert.ok(v, 'in 9000 Takten keine Andacht'); assert.equal(NACHKLANG, 40);
  for (let i = 0; i < 400 && !n; i++) { s.schritt(); if (!e && !(v.andacht > 0)) e = s.takt; if (e && !(v.nachklang > 0)) n = s.takt; }
  assert.ok(e - a0 >= 100 && e - a0 <= 120, `Andacht ${e - a0} Takte`); assert.ok(n - e >= 30 && n - e <= 50, `Nachklang ${n - e} Takte`); assert.ok(!(v.nachklang > 0));
});
test('Chor: Er beginnt mit dem Anfang der Andacht, singt über das Ende der Gebete hinaus und bricht erst mit dem Nachklang ab', () => {
  const v = { id: 1, stufe: 5, andacht: 110, andachtNr: 3, altar: { x: 0, z: 0, r: 3 }, glaube: 0.5, gottesbild: 0.4, andachtArt: 'lob', pop: 10, nahrung: 20 };
  const sim = { saat: 7, takt: 0, wesen: [], effekte: [], chronik: [], voelker: [v], ort: null }, ch = new Chor({ an: true, laut: 1, uhr: {} });
  const w = { sim, laeuft: true, tempo: 1, kam: { x: 5, y: 2, z: 5 }, boden: () => 0, zeit: 0, fern: false };
  ch.bild(0.016, w); assert.ok(ch.plan && !ch.kurz, 'Chor beginnt nicht'); assert.ok(ch.plan.zeilen.length >= 7, `${ch.plan.zeilen.length} Zeilen`); assert.ok(ch.plan.ende <= 14.5, `Plan endet bei ${ch.plan.ende}`);
  v.andacht = 0; v.nachklang = 30; ch.bild(0.016, w); assert.ok(ch.plan, 'Chor bricht mit dem Ende der Gebete ab');
  v.nachklang = 0; ch.bild(0.016, w); assert.equal(ch.plan, null, 'Chor singt nach dem Nachklang weiter');
  // wer erst spät dazukommt (noch 6 Sekunden Gebet und 4 Sekunden Nachklang), hört eine gekürzte Fassung, aber mit Schluss
  const spaet = { ...v, andacht: 60, nachklang: 0, andachtNr: 4 }, sim2 = { ...sim, voelker: [spaet] }, ch2 = new Chor({ an: true, laut: 1, uhr: {} }); ch2.bild(0.016, { ...w, sim: sim2 }); assert.ok(ch2.plan && ch2.plan.zeilen.length >= 3 && ch2.plan.zeilen.length < 7 && ch2.plan.zeilen.at(-1).schluss, 'späte Ankunft ohne gekürzte Fassung');
});
