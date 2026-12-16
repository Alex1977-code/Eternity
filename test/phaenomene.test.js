// Naturschauspiele: auslösbar, endlich, gesund, mit Wirkung, von selbst im richtigen Abstand, und immer gleich bei gleicher Saat.
import test from 'node:test';
import assert from 'node:assert/strict';
import { Simulation, EREIGNISSE, gedanke } from '../public/sim/simulation.js';
import { PHAENOMENE, PHAENOMEN_AUSRUF, PHAENOMEN_RUF, PHAENOMEN_ERLEBT, PHAENOMEN_TEXT, neigungen, naturwort } from '../public/sim/phaenomene.js';
import { deute, glaette } from '../public/sim/sprache.js';
import { SYMBOLE } from '../public/ui/symbole.js';

const laufe = (sim, n) => { for (let i = 0; i < n; i++) sim.schritt(); return sim; };
const bis = (sim, zeitalter, max = 40000) => { while (sim.hoechstes < zeitalter && sim.takt < max) sim.schritt(); return sim; };
const gesund = (sim) => {
  for (const w of sim.wesen) assert.ok([w.x, w.z, w.e].every(Number.isFinite) && Math.abs(w.x) <= 100 && Math.abs(w.z) <= 100 && w.kultur.every(Number.isFinite), 'Wesen kaputt');
  for (const v of sim.voelker) assert.ok([v.wissen, v.glaube, v.stimmung, v.nahrung].every(Number.isFinite), 'Volk kaputt');
};
const TYPEN = Object.keys(PHAENOMENE), antike = bis(new Simulation(2), 8).sichern();
// Ein Stand ohne laufende Ereignisse, in dem von selbst erst einmal nichts geschieht
const frisch = (stand = antike, ab = 1e9) => { const s = Simulation.laden(stand); s.effekte = []; s.phaen = { ab, decke: 0, thermen: [], komet: 0, sturm: -1e6, nass: -1e6, letztes: '' }; for (const w of s.wesen) w.re = null; return s; };
const gross = (s) => s.voelker.reduce((a, b) => (a.pop > b.pop ? a : b));

test('Nordlicht und mindestens acht weitere, alle mit Symbol, Hilfetext, Chronik und Sprüchen', () => {
  assert.ok(TYPEN.includes('nordlicht') && TYPEN.length >= 9, TYPEN.join());
  for (const t of TYPEN) {
    assert.ok(EREIGNISSE[t] === PHAENOMENE[t] && ['segen', 'zorn'].includes(EREIGNISSE[t].art) && EREIGNISSE[t].hilfe.length > 20, t);
    assert.ok(SYMBOLE[t] && PHAENOMEN_TEXT[t] && PHAENOMEN_ERLEBT[t], t);
    assert.ok(PHAENOMEN_RUF[t].length === 3 && PHAENOMEN_AUSRUF[t].length >= 3, t);
  }
  const alle = TYPEN.flatMap((t) => [...PHAENOMEN_RUF[t], ...PHAENOMEN_AUSRUF[t]]); assert.equal(new Set(alle).size, alle.length, 'doppelte Sprüche');
});

test('jedes Schauspiel lässt sich auslösen, endet, lässt die Welt gesund und wird bemerkt', () => {
  for (const t of TYPEN) {
    const s = frisch(), v = gross(s), n = s.wesen.length, segen = s.zaehler.segen + s.zaehler.zorn, e = s.ereignis(t, v.x, v.z);
    assert.ok(e, `${t} beginnt nicht`); assert.equal(s.zaehler.segen + s.zaehler.zorn, segen + 1);
    laufe(s, 14);
    const re = s.wesen.filter((w) => w.volk >= 0 && w.re); assert.ok(re.length > 2, `${t}: nur ${re.length} Menschen reagieren`);
    assert.ok(s.wesen.some((w) => w.re && gedanke(s, w)), `${t}: niemand sagt etwas`);
    laufe(s, EREIGNISSE[t].dauer + 20); gesund(s);
    assert.ok(!s.effekte.some((o) => o.typ === t), `${t} endet nie`); assert.ok(s.wesen.length > n * 0.7, `${t}: ${n} -> ${s.wesen.length}`);
  }
});

test('auch in der Urzeit, ohne Menschen, läuft jedes Schauspiel durch', () => {
  const stand = laufe(new Simulation(3), 300).sichern();
  for (const t of TYPEN) { const s = frisch(stand); s.ereignis(t, 12, 56); laufe(s, EREIGNISSE[t].dauer + 5); gesund(s); assert.ok(s.wesen.length > 5, `${t} löscht alles aus`); }
});

test('die versprochenen Wirkungen', () => {
  const nach = (t, n, vor = () => {}) => { const s = frisch(), v = gross(s); vor(s, v); const a = { glaube: v.glaube, wissen: v.wissen, nahrung: v.nahrung, stimmung: v.stimmung }; if (t) s.ereignis(t, v.x, v.z); laufe(s, n); return { s, v, a }; };
  // Frühe Völker glauben mehr, moderne wissen mehr
  { const lau = (s, v) => { v.glaube = 0.3; for (const w of s.wesen) if (w.volk === v.id) w.glaube = 0.3; }, m = nach('nordlicht', 1, lau), o = nach(null, 1, lau); assert.ok(m.v.glaube > o.v.glaube + 0.03, `${m.v.glaube} gegen ${o.v.glaube}`); }
  { const m = nach('nordlicht', 1, (s, v) => { v.stufe = 5; }), o = nach(null, 1, (s, v) => { v.stufe = 5; }); assert.ok(m.v.wissen > o.v.wissen * 1.003); }
  // Wer am neugierigsten ist, erklärt es den anderen
  { const s = nach('komet', 1).s; assert.ok(s.wesen.some((w) => w.char?.tagebuch.some((e) => /Schweif|Schneeball|weggelaufen/.test(e.text))) || s.wesen.some((w) => /Schweif|Schneeball|weggelaufen/.test(w.sagt?.text || ''))); assert.ok(s.phaen.komet > s.takt + 3000); assert.match(s.chronik.at(-1).text, /lesen darin/); }
  assert.ok(nach('meeresleuchten', 1).v.nahrung > nach(null, 1).v.nahrung + 2);
  { const s = frisch(); s.wesen.forEach((w) => { if (w.angst !== undefined) w.angst = 0.8; }); s.ereignis('gluehwuermchen'); assert.ok(s.wesen.filter((w) => w.volk >= 0).every((w) => w.angst < 0.4)); laufe(s, 120); assert.equal(s.fruchtbar, true); }
  { const s = nach('nebel', 200).s; assert.ok(s.nebel > 0.9 && s.wuchs > 1.2); }
  { const s = nach('schnee', 300).s; assert.ok(s.phaen.decke > 0.8, 'der Schnee bleibt nicht liegen'); laufe(s, 300); assert.ok(s.phaen.decke > 0.3); laufe(s, 1200); assert.equal(s.phaen.decke, 0, 'der Schnee schmilzt nie'); }
  { const s = frisch(); s.ereignis('duerre'); laufe(s, 60); s.ereignis('halo'); const e = s.effekte.find((o) => o.typ === 'duerre'); e.rest = 900; e.dauer = 1200; laufe(s, 500); assert.ok(!s.effekte.some((o) => o.typ === 'duerre'), 'die Dürre bleibt trotz Nebensonnen'); }
  { const s = nach('blutmond', 1).s, o = nach(null, 1).s, angst = (q) => q.wesen.filter((w) => w.volk >= 0).reduce((a, w) => a + w.angst, 0); assert.ok(angst(s) > angst(o) + 5); }
  // Geysir: Das Becken bleibt, wer darin badet, wird gesund
  { const { s } = nach('geysir', 310); assert.equal(s.phaen.thermen.length, 1); const t = s.phaen.thermen[0], w = s.wesen.find((q) => q.volk >= 0 && !q.tot && q.alter < 600);      /* niemand, der in diesen Takten an Altersschwäche stirbt */ assert.ok(s.welt.h(t.x, t.z) > 0.8); w.krank = 200; for (let i = 0; i < 10; i++) { w.x = t.x; w.z = t.z + 1; s.schritt(); } assert.equal(w.krank, 0); laufe(s, 4300); assert.equal(s.phaen.thermen.length, 0); }
  // Sandsturm: erst Hunger, dann Dünger
  { const { s, v } = nach('sandsturm', 5); assert.ok(v.ernte <= 0.75); laufe(s, 445); assert.ok(s.dueng > 200); }
  // Die Wasserhose beginnt im Wasser, an Land regnet es Fische
  { const s = frisch(), v = gross(s), e = s.ereignis('wasserhose', v.x, v.z); assert.ok(s.welt.h(e.x, e.z) < -1); laufe(s, 400); assert.ok(s.chronik.some((c) => /regnet Fische|fällt ins Meer zurück/.test(c.text))); }
  // Der Mahlstrom liegt im Meer und zieht an
  { const s = frisch(), e = s.ereignis('mahlstrom', 60, 40); assert.ok(s.welt.h(e.x, e.z) < -1.5); const w = s.wesen.find((q) => q.volk < 0); w.x = e.x + 6; w.z = e.z; w.form = 2; laufe(s, 120); assert.ok(w.tot || Math.hypot(w.x - e.x, w.z - e.z) < 12); }
  { const s = frisch(), v = gross(s); s.ereignis('kugelblitz', v.x, v.z); laufe(s, 212); assert.match(s.chronik.map((c) => c.text).join(' '), /Kugelblitz platzt/); }
});

test('von selbst: etwa alle zwei bis fünf Minuten eines, nie zwei zugleich, nie als Gottes Tat', () => {
  const s = frisch(antike, 0), z = { ...s.zaehler }, wann = [], was = new Set(); s.phaen.ab = s.takt + 10; let da = null;
  for (let i = 0; i < 24000; i++) { s.schritt(); const l = s.effekte.filter((e) => PHAENOMENE[e.typ]); assert.ok(l.length < 2, 'zwei zugleich'); if (l[0] && l[0] !== da) { da = l[0]; assert.equal(da.natur, true); wann.push(s.takt); was.add(da.typ); } }
  const ab = wann.slice(1).map((t, i) => t - wann[i]), mittel = ab.reduce((a, b) => a + b, 0) / ab.length / 10;      // zehn Takte je Sekunde bei 1×
  assert.ok(mittel > 120 && mittel < 300, `alle ${mittel.toFixed(0)} s`); assert.ok(Math.min(...ab) >= 1000, `Abstand nur ${Math.min(...ab)}`); assert.ok(was.size >= 4, [...was].join());
  assert.equal(s.zaehler.segen, z.segen); assert.equal(s.zaehler.zorn, z.zorn); assert.ok(s.chronik.some((c) => c.art === 'natur')); gesund(s);
});

test('während des Impaktwinters zeigt sich der Himmel nicht', () => {
  const s = frisch(antike, 0); s.ereignis('meteor', 130, 130); while (s.effekte.some((e) => e.typ === 'meteor' || e.typ === 'impaktwinter')) { s.schritt(); assert.ok(!s.effekte.some((e) => PHAENOMENE[e.typ])); }
});

test('Wetter und Lage bestimmen, was sich zeigt', () => {
  const s = frisch(), g0 = neigungen(s); assert.equal(g0.sandsturm, 0); assert.equal(g0.schnee, 0);
  s.trocken = 0.8; assert.ok(neigungen(s).sandsturm > 2 && neigungen(s).nebel === 0); s.trocken = 0;
  s.eis = 0.9; assert.ok(neigungen(s).schnee > 2 && neigungen(s).gluehwuermchen === 0); s.eis = 0;
  s.phaen.nass = s.takt; assert.ok(neigungen(s).nebel > g0.nebel); s.phaen.sturm = s.takt; assert.ok(neigungen(s).nordlicht > 4 * g0.nordlicht);
  // Sieht man gerade Tag, kommt kein Nachtschauspiel, und umgekehrt
  s.dunkelheit = 0; { const g = neigungen(s); assert.ok(g.nordlicht === 0 && g.komet === 0 && g.halo > 0); } s.dunkelheit = 1; { const g = neigungen(s); assert.ok(g.nordlicht > 0 && g.halo === 0); }
});

test('gleiche Saat, gleiche Schauspiele; der Zufall der Welt bleibt dabei unberührt', () => {
  const lauf = () => { const s = laufe(new Simulation(5), 3000); return s.chronik.filter((c) => c.art === 'natur').map((c) => c.takt + c.text).join('|') + s.z.s + s.wesen.length; };
  assert.equal(lauf(), lauf());
  // Solange es keine Menschen gibt, verläuft die Welt mit und ohne Schauspiel genau gleich
  const mit = laufe(new Simulation(5), 3000), ohne = new Simulation(5); for (let i = 0; i < 3000; i++) { ohne.phaen.ab = 1e9; ohne.schritt(); }
  assert.ok(mit.chronik.some((c) => c.art === 'natur') && !ohne.chronik.some((c) => c.art === 'natur')); assert.equal(mit.z.s, ohne.z.s); assert.equal(mit.wesen.length, ohne.wesen.length);
});

test('Gottes Worte rufen sie, und nur sie', () => {
  for (const [satz, e] of [['Nordlicht!', 'nordlicht'], ['Polarlicht', 'nordlicht'], ['Es werde Nordlicht', 'nordlicht'], ['Lasst die Nordlichter tanzen', 'nordlicht'], ['Nebel', 'nebel'], ['Es soll Nebel geben', 'nebel'], ['Lass es schneien', 'schnee'], ['Schnee!', 'schnee'], ['Ich schicke euch einen Kometen', 'komet'], ['Blutmond', 'blutmond'], ['Mondfinsternis!', 'blutmond'], ['Sandsturm', 'sandsturm'], ['Geysir!', 'geysir'], ['Mahlstrom!', 'mahlstrom'], ['Wasserhose', 'wasserhose'], ['Kugelblitz!', 'kugelblitz'], ['Glühwürmchen', 'gluehwuermchen'], ['Nebensonnen!', 'halo'], ['Das Meer soll leuchten, ich will es so. Lass das Meer leuchten', 'meeresleuchten']]) assert.equal(deute(satz).ereignis, e, satz);
  // Was es schon gab, bleibt, wie es war
  for (const [satz, e] of [['Sonnenfinsternis!', 'finsternis'], ['Ich schicke euch einen Meteor', 'meteor'], ['Ein Komet soll einschlagen, es soll geschehen', 'meteor'], ['Quelle!', 'quelle'], ['Blitz!', 'blitz'], ['Eiszeit', 'eiszeit'], ['Es werde Regen', 'regen'], ['Tornado!', 'tornado']]) assert.equal(deute(satz).ereignis, e, satz);
  for (const satz of ['Habt ihr das Nordlicht gesehen?', 'Schickt mir keinen Nebel', 'Hallo', 'Wenn ihr streitet, schicke ich einen Sandsturm', 'Ich erinnere mich gern an den Schnee von damals']) assert.equal(deute(satz).ereignis, null, satz);
  assert.equal(naturwort(glaette('Nordlicht'), true), 'nordlicht'); const s = frisch(); s.sprich('Nordlicht!'); assert.ok(s.effekte.some((e) => e.typ === 'nordlicht'));
});

test('Spielstand: Schauspiel, Schneedecke, Quelle und Komet überleben das Speichern, alte Stände laden', () => {
  const s = frisch(), v = gross(s); for (const t of ['komet', 'schnee', 'geysir']) s.ereignis(t, v.x, v.z); laufe(s, 150);
  const k = Simulation.laden(s.sichern()); assert.deepEqual(k.phaen, JSON.parse(JSON.stringify(s.phaen))); assert.deepEqual(k.effekte.map((e) => [e.typ, e.rest]), s.effekte.map((e) => [e.typ, e.rest])); laufe(s, 60); laufe(k, 60); gesund(k); assert.equal(k.takt, s.takt); assert.deepEqual(k.phaen.thermen, s.phaen.thermen);
  const d = JSON.parse(antike); delete d.phaen; const alt = Simulation.laden(JSON.stringify(d)); laufe(alt, 400); gesund(alt); assert.ok(alt.phaen.ab >= 0);
});

test('Gott kann sie auch über einem fernen Land auslösen', () => {
  const s = frisch(); s.erde.regionen[8] = { ...(s.erde.regionen[8] || {}), ew: 1, stimmung: 0.5, glaube: 0.3, ernte: 1, hunger: 0, seuche: 0, reich: 0 };
  for (const t of TYPEN.filter((q) => PHAENOMENE[q].ziel)) { assert.ok(s.ereignis(t, 0, 0, 8), t); assert.match(s.chronik.at(-1).text, /Westeuropa/); }
});
