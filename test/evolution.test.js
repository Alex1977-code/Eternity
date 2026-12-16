// Abstammung: Jedes Tier hat echte Eltern, kein Gen springt, alle Baupläne entstehen von selbst, und niemand dreht sich schneller, als sein Körper erlaubt.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { Simulation, ARTEN, G } from '../public/sim/simulation.js';
import { GENE, SCHRITT } from '../public/sim/gene.js';
import { rastet } from '../public/sim/tagesablauf.js';

const ALLE = Object.keys(ARTEN), gruppe = (g) => ALLE.filter((k) => ARTEN[k].gruppe === g), SAURIER = gruppe('saurier'), BLEIBT = [...gruppe('vogel'), ...gruppe('meer')].filter((k) => k !== 'urvogel');
const ruht = (w) => rastet(w);      // gewolltes Ruhen zählt nicht als Festhängen

// Beobachtet einen Weltlauf und führt Buch über jede Geburt
function chronist(saat) {
  const s = new Simulation(saat), b = { s, saat, buch: new Map(), wann: {}, erst: {}, mutter: {}, sprung: 0, sprungWer: '', waisen: [], fest: 0, gang: {}, steht: new Map(), dreh: new Map(), zuSchnell: [], pelzVorEnde: 0, verwandelt: 0 };
  const geburt = (w) => {
    const a = b.buch.get(w.von), q = b.buch.get(w.vonB); b.buch.set(w.id, { gene: Float32Array.from(w.gene), von: w.von, art: w.art, form: w.form });
    if (!a) { if (w.von || w.art || w.zug || w.form > 1) b.waisen.push(`${s.takt} ${w.art || w.form}`); return; }
    if (w.art) b.fest++;
    for (let i = 0; i < GENE; i++) if (i !== G.FARBE) { const g = w.gene[i], x = a.gene[i], y = (q || a).gene[i], d = Math.max(0, Math.min(x, y) - g, g - Math.max(x, y)) / s.mutation; if (d > b.sprung) { b.sprung = d; b.sprungWer = `${w.art || w.zug || w.form} Gen ${i} Takt ${s.takt}`; } }
  };
  for (const w of s.wesen) geburt(w);
  b.schritt = () => {
    s.schritt(); b.wann[s.hoechstes] ??= s.takt; for (let i = s.wesen.length - 1; i >= 0; i--) { const w = s.wesen[i]; if (w.alter > 1 && w.volk < 0) break; if (!b.buch.has(w.id)) geburt(w); }
    if (s.takt % 10 === 0) for (const a of s.arten) if (a.saurier && !(a.saurier in b.erst)) { b.erst[a.saurier] = a.von; b.mutter[a.saurier] = s.arten.find((m) => m.id === a.mutter)?.saurier || null; }
    if (s.dino && !s.dino.ende) b.pelzVorEnde = s.formen[4];
    for (const w of s.wesen) if (w.art) {
      const m = (b.gang[w.art] ||= { n: 0, steht: 0, max: 0, }), still = !ruht(w) && Math.hypot(w.x - w.px, w.z - w.pz) < 0.002, k = still ? (b.steht.get(w.id) || 0) + 1 : 0; b.steht.set(w.id, k); m.n++; if (still) m.steht++; if (k > m.max) m.max = k;
      const r = b.dreh.get(w.id); if (r !== undefined) { const d = Math.abs(Math.atan2(Math.sin(w.r - r), Math.cos(w.r - r))); if (d > ARTEN[w.art].wende + 1e-6) b.zuSchnell.push(`${w.art} ${d.toFixed(3)}`); } b.dreh.set(w.id, w.r);
    }
    if (s.takt % 1000 === 0) for (const w of s.wesen) if (w.volk < 0) { const q = b.buch.get(w.id); if (q && (q.art !== w.art || w.gene.some((x, i) => x !== q.gene[i]))) b.verwandelt++; }
  };
  return b;
}
const laeufe = new Map(), lauf = (saat) => { let b = laeufe.get(saat); if (!b) { b = chronist(saat); while (!b.s.vollendet && b.s.takt < 34000) b.schritt(); laeufe.set(saat, b); } return b; };
const SAATEN = [1, 2, 3, 4, 5, 6, 42, 2024], zahl = (s, k) => s.wesen.filter((w) => w.art === k && !w.tot).length;

test('alle 16 Baupläne entstehen von selbst, in der richtigen Reihenfolge und aus den richtigen Ahnen', { timeout: 900000 }, (t) => {
  assert.equal(ALLE.length, 16);
  for (const saat of SAATEN) {
    const { s, erst, wann, mutter } = lauf(saat), S = `Saat ${saat}`; assert.ok(s.vollendet, `${S}: nicht vollendet`);
    assert.deepEqual(ALLE.filter((k) => !(k in erst)), [], S);
    t.diagnostic(`${S}: vollendet ${s.vollendet.takt}, Säugetierzeit ${wann[5] - wann[4]}, ${Object.entries(erst).sort((a, b) => a[1] - b[1]).map(([k, x]) => `${k} ${x}`).join(', ')}`);
    assert.ok(s.vollendet.takt > 15000 && s.vollendet.takt < 29000, `${S}: vollendet bei ${s.vollendet.takt}`); assert.ok(wann[5] - wann[4] >= 400, `${S}: Säugetierzeit ${wann[5] - wann[4]}`);
    assert.ok(erst.qualle >= wann[1] && erst.qualle < wann[3] && erst.krake >= wann[1] && erst.krake < wann[3] + 400, `${S}: Qualle ${erst.qualle}, Krake ${erst.krake}, Landgang ${wann[3]}`);
    assert.ok(erst.hai >= wann[2] && erst.hai < s.dino.ende, `${S}: Hai ${erst.hai}`); assert.ok(erst.echse >= wann[3] && erst.echse <= s.dino.von, `${S}: Echse ${erst.echse}`);
    for (const k of [...SAURIER, 'schildkroete']) assert.ok(erst[k] > s.dino.von && erst[k] < s.dino.ende, `${S}: ${k} ${erst[k]}`);
    assert.ok(erst.urvogel > s.dino.von + 0.6 * (s.dino.ende - s.dino.von) && erst.urvogel < s.dino.ende, `${S}: Urvogel ${erst.urvogel}`);
    for (const k of ['moewe', 'adler', 'wal']) assert.ok(erst[k] > s.dino.pelzAb, `${S}: ${k} ${erst[k]}`);
    for (const k of [...SAURIER, 'schildkroete']) assert.equal(mutter[k], 'echse', `${S}: ${k}`); assert.equal(mutter.urvogel, 'raptor', S); assert.ok(['urvogel', 'adler'].includes(mutter.moewe) && ['urvogel', 'moewe'].includes(mutter.adler), S); for (const k of ['qualle', 'krake', 'hai', 'echse', 'wal']) assert.equal(mutter[k], null, `${S}: ${k}`);
  }
});

test('jedes Tier hat Eltern, die Ahnenkette endet bei den Urzellen, und kein Gen springt', { timeout: 900000 }, (t) => {
  for (const saat of SAATEN) {
    const b = lauf(saat), S = `Saat ${saat}`; assert.deepEqual(b.waisen, [], S); assert.ok(b.fest > 300, `${S}: nur ${b.fest} Geburten`); assert.equal(b.verwandelt, 0, `${S}: lebende Tiere verändern sich`);
    let tief = 0; for (const w of b.s.wesen) if (w.art) { let q = b.buch.get(w.id), n = 0; while (q.von) { q = b.buch.get(q.von); n++; assert.ok(q && n < 5000, `${S}: Kette reißt`); } assert.ok(q.form === 0 && !q.art, `${S}: ${w.art} stammt von ${q.art || q.form}`); tief = Math.max(tief, n); }
    t.diagnostic(`${S}: ${b.buch.size} Geburten, längste Kette ${tief} Generationen, größter Gensprung ${b.sprung.toFixed(3)} (${b.sprungWer})`);
    assert.ok(b.sprung <= SCHRITT + 0.03, `${S}: Sprung ${b.sprung} ${b.sprungWer}`); assert.ok(tief > 60, `${S}: nur ${tief} Generationen`);
  }
});

test('die Riesen wachsen erst über Generationen zu Riesen heran', { timeout: 900000 }, (t) => {
  for (const saat of SAATEN) { const { buch } = lauf(saat), l = []; for (const art of ['trex', 'langhals', 'dreihorn', 'wal']) {
    let w = null; for (const q of buch.values()) if (q.art === art && (!w || q.gene[G.GROESSE] > w.gene[G.GROESSE])) w = q;
    const ziel = ARTEN[art].ziel.find(([i]) => i === G.GROESSE)[1], gross = w.gene[G.GROESSE]; let n = 0; while (w.von && w.gene[G.GROESSE] > ziel / 2) { w = buch.get(w.von); n++; } l.push(`${art} ${n}`); assert.ok(gross > ziel * 0.9 && n >= 4, `Saat ${saat}: ${art} wird in ${n} Generationen ${gross.toFixed(2)} groß`);
  } t.diagnostic(`Saat ${saat}, Generationen vom halben zum vollen Riesen: ${l.join(', ')}`); }
});

test('der Einschlag beendet die Saurier, Vögel und Meerestiere leben bis in die Hochzivilisation', { timeout: 900000 }, (t) => {
  for (const saat of SAATEN) {
    const b = lauf(saat), { s } = b, S = `Saat ${saat}`; assert.ok(b.pelzVorEnde >= 3, `${S}: keine Pelztiere neben den Sauriern`);
    assert.ok(s.arten.filter((a) => a.gruppe === 'saurier').every((a) => a.bis && a.bis <= s.dino.pelzAb + 20), `${S}: Saurier überleben`); assert.equal(SAURIER.reduce((n, k) => n + zahl(s, k), 0), 0, S);
    const n = BLEIBT.map((k) => zahl(s, k)), summe = s.wesen.filter((w) => w.art).length; t.diagnostic(`${S}: ${BLEIBT.map((k, i) => `${k} ${n[i]}`).join(', ')}, zusammen ${summe}`);
    assert.ok(n.filter((x) => x > 0).length >= BLEIBT.length - 1 && summe >= 35 && summe <= 60, `${S}: ${n.join()}`); assert.ok(s.formen[4] >= 25, `${S}: nur ${s.formen[4]} Säugetiere`);
  }
});

test('Tiere drehen sich nur so schnell, wie ihr Körper erlaubt, und hängen nirgends fest', { timeout: 900000 }, () => {
  for (const saat of SAATEN) { const b = lauf(saat); assert.deepEqual(b.zuSchnell.slice(0, 5), [], `Saat ${saat}`); for (const [k, m] of Object.entries(b.gang)) assert.ok(m.steht / m.n < 0.12 && m.max <= 60, `Saat ${saat}: ${k} steht ${(100 * m.steht / m.n).toFixed(1)} %, am längsten ${m.max} Takte`); }
});

test('auch nach Gottes Eingriffen entstehen alle Baupläne', { timeout: 900000 }, (t) => {
  const faelle = { 'frühes Betet': (s) => { if (s.takt === 300 || s.takt === 900) s.sprich('Betet!'); }, 'Meteorit in der Vielzellerzeit': (s, m) => { if (s.hoechstes === 1 && !m.da) { m.da = 1; s.ereignis('meteor', 10, 45); } }, Eiszeit: (s, m) => { if (s.hoechstes >= 2 && !m.da) { m.da = 1; s.ereignis('eiszeit'); } } };
  for (const [name, tu] of Object.entries(faelle)) for (const saat of [3, 11]) {
    const s = new Simulation(saat), m = {}, da = new Set(); while (da.size < ALLE.length && s.takt < 16000) { s.schritt(); tu(s, m); if (s.takt % 10 === 0) for (const a of s.arten) if (a.saurier) da.add(a.saurier); }
    t.diagnostic(`${name}, Saat ${saat}: alle bis Takt ${s.takt}`); assert.deepEqual(ALLE.filter((k) => !da.has(k)), [], `${name}, Saat ${saat}`);
    while (s.hoechstes < 6 && s.takt < 22000) s.schritt(); assert.ok(s.hoechstes >= 6, `${name}, Saat ${saat}: bleibt bei ${s.hoechstes}`);
  }
});

test('Haie ängstigen keine Menschen und nichts an Land, aber Fische', () => {
  const s = new Simulation(2); while (s.hoechstes < 3) s.schritt(); let tief = null; for (let x = 0; x < 90 && !tief; x++) if (s.welt.h(x, 60) < -2) tief = [x, 60];
  s.effekte = []; s.raeuber = [{ x: tief[0], z: tief[1], r: 9, id: -1, nass: true }]; const fisch = { volk: -1, art: undefined }, mensch = { volk: 0, art: undefined };
  assert.ok(s.gefahr(tief[0] + 1, tief[1], fisch).staerke > 0.5); assert.equal(s.gefahr(tief[0] + 1, tief[1], mensch).staerke, 0); assert.equal(s.gefahr(tief[0] + 1, tief[1]).staerke, 0);
  s.raeuber[0].nass = false; assert.ok(s.gefahr(tief[0] + 1, tief[1], mensch).staerke > 0.5);
});

test('ein alter Spielstand bekommt die neuen Gene, und die Tierwelt läuft weiter', () => {
  const s = Simulation.laden(JSON.parse(readFileSync(new URL('./alt-v2.json', import.meta.url), 'utf8'))); assert.ok(s.wesen.every((w) => w.gene.length === GENE && w.gene.every(Number.isFinite)));
  for (let i = 0; i < 3500; i++) s.schritt(); assert.ok(s.wesen.every((w) => Number.isFinite(w.x) && Number.isFinite(w.e))); assert.ok(s.arten.some((a) => a.gruppe === 'meer' && !a.bis), 'im Meer entsteht nichts Neues');
  // Ein Stand mit elf Genen aus der Saurierzeit: Die Merkmale kommen vom Bauplan
  const d = new Simulation(3); while (!(d.bestand.langhals > 2)) d.schritt(); const j = JSON.parse(d.sichern()); for (const w of j.wesen) { w.gene.length = 11; delete w.zug; delete w.dr; } j.wille.length = 11; for (const a of j.arten) delete a.gruppe;
  const e = Simulation.laden(JSON.stringify(j)), l = e.wesen.find((w) => w.art === 'langhals'); assert.ok(l.gene[G.HALS] > 0.9); for (let i = 0; i < 300; i++) e.schritt(); assert.ok(e.arten.filter((a) => a.saurier).every((a) => a.gruppe)); assert.equal(Simulation.laden(e.sichern()).wesen.filter((w) => w.art).length, e.wesen.filter((w) => w.art).length);
});

test('in den Ländern leben Möwen und Adler, die von den Inselvögeln abstammen', { timeout: 300000 }, () => {
  const h = new Simulation(4); while (h.hoechstes < 11) h.schritt(); const i = h.erde.regionen.findIndex(Boolean), da = new Set(h.wesen.map((w) => w.id)), o = new Simulation(1000 + i, i, h), v = o.wesen.filter((w) => w.art);
  assert.ok(v.length >= 3 && v.every((w) => ['moewe', 'adler'].includes(w.art) && da.has(w.von)), v.map((w) => w.art).join()); for (let k = 0; k < 1500; k++) o.schritt(); assert.ok(o.wesen.filter((w) => w.art).length >= 2 && o.wesen.filter((w) => w.art).length <= 12);
});
