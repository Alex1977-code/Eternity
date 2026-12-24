// Niemand geht durch einen anderen hindurch (welt/raum.js)
import test from 'node:test'; import assert from 'node:assert/strict'; import { readFileSync } from 'node:fs';
import { Raum, LEIB } from '../public/welt/raum.js';
const DT = 1 / 30, K = 0.5, neu = () => ({ ox: 0, oz: 0, rx: 0, rz: 0, zx: 0, zz: 0, eil: 0, bx: undefined, bz: 0 });
// leute: { x, z, vx, vz, w, mit }. Läuft sek Sekunden, ruft nach jedem Bild schau(orte, i)
function lauf(leute, sek, schau = () => {}, { karte = null, halt = null, feste = [], v = 1 } = {}) {
  const R = new Raum(), M = leute.map(neu); for (let i = 0; i < sek * 30; i++) {
    const t = i * DT * v; R.leer(); leute.forEach((p, q) => R.mensch(M[q], q + 1, p.x + (p.vx || 0) * t, p.z + (p.vz || 0) * t, K, p.w ?? 1, p.mit || 0, DT)); for (const f of feste) R.fest(...f); R.loese(DT, karte, halt);
    schau(leute.map((p, q) => ({ x: p.x + (p.vx || 0) * t + M[q].ox, z: p.z + (p.vz || 0) * t + M[q].oz, ox: M[q].ox, oz: M[q].oz })), i);
  } return M;
}
const weit = (a, b) => Math.hypot(a.x - b.x, a.z - b.z), PLATZ = 2 * LEIB * K;
const engste = (leute, sek, o) => { let d = 9; lauf(leute, sek, (l, i) => { if (i > 1) for (let a = 0; a < l.length; a++) for (let b = a + 1; b < l.length; b++) d = Math.min(d, weit(l[a], l[b])); }, o); return d; };

test('Entgegenkommende, Kreuzende und Überholende berühren sich nicht, im Gehen wie im Rennen', () => {
  for (const v of [0.86, 2.5]) for (const [n, l] of Object.entries({
    entgegen: [{ x: -4, z: 0, vx: v }, { x: 4, z: 0, vx: -v }], versetzt: [{ x: -4, z: 0.05, vx: v }, { x: 4, z: -0.04, vx: -v }], quer: [{ x: -3, z: 0, vx: v }, { x: 0, z: -3, vz: v }], schraeg: [{ x: -3, z: 0, vx: v }, { x: 2.1, z: 2.1, vx: -v * 0.7, vz: -v * 0.7 }],
    ueberholt: [{ x: -2, z: 0, vx: v }, { x: 0, z: 0.02, vx: v * 0.4 }], steht: [{ x: -3, z: 0, vx: v }, { x: 0, z: 0, w: 0.3 }] })) { const d = engste(l, 8 / v); assert.ok(d > PLATZ * 0.85, `${n} bei ${v}: ${d.toFixed(3)} von ${PLATZ}`); }
});
test('Entgegenkommend geht jeder nach rechts, danach wieder auf seinen Weg', () => {
  let a = 0, b = 0; const M = lauf([{ x: -3, z: 0, vx: 0.86 }, { x: 3, z: 0, vx: -0.86 }], 12, (l) => { if (Math.abs(l[0].oz) > Math.abs(a)) a = l[0].oz; if (Math.abs(l[1].oz) > Math.abs(b)) b = l[1].oz; });
  assert.ok(a * b < 0 && Math.abs(a) > 0.05 && Math.abs(b) > 0.05, `${a} ${b}`); for (const m of M) assert.ok(Math.hypot(m.ox, m.oz) < 0.02, 'bleibt neben dem Weg');
});
test('Wer steht oder kniet, bleibt fast stehen; ausweichen tut, wer geht', () => {
  let s = 0, g = 0; lauf([{ x: -3, z: 0, vx: 0.86 }, { x: 0, z: 0, w: 0.15 }], 8, (l) => { g = Math.max(g, Math.hypot(l[0].ox, l[0].oz)); s = Math.max(s, Math.hypot(l[1].ox, l[1].oz)); }); assert.ok(s < 0.09 && g > s * 2, `${s} ${g}`);
});
test('Auf derselben Stelle finden viele Platz und kommen zur Ruhe', () => {
  let l0, l1; lauf(Array.from({ length: 8 }, () => ({ x: 5, z: 5, w: 0.15 })), 10, (l, i) => { if (i === 240) l0 = l; l1 = l; });
  for (let a = 0; a < 8; a++) for (let b = a + 1; b < 8; b++) assert.ok(weit(l1[a], l1[b]) > PLATZ * 0.75, `${a} ${b} ${weit(l1[a], l1[b])}`); l1.forEach((p, i) => assert.ok(weit(p, l0[i]) < 0.04, `zappelt ${weit(p, l0[i])}`));
});
test('Niemand springt: der Schritt zur Seite bleibt je Bild klein', () => {
  let alt = null, m = 0; const l = []; for (let i = 0; i < 24; i++) l.push({ x: Math.cos(i * 2.4) * 3, z: Math.sin(i * 2.4) * 3, vx: -Math.cos(i * 2.4) * 0.86, vz: -Math.sin(i * 2.4) * 0.86 });
  lauf(l, 7, (p) => { if (alt) p.forEach((q, i) => { m = Math.max(m, Math.hypot(q.ox - alt[i].ox, q.oz - alt[i].oz)); }); alt = p; }); assert.ok(m <= (1.6 + 0.9 * 0.87) * DT + 1e-6, `${m}`);
});
test('Hand in Hand und in den Armen bleibt man beieinander', () => {
  const l = [{ x: 0, z: 0, vx: 0.86, mit: 2 }, { x: 0, z: 0.16, vx: 0.86, mit: 1 }]; let d = 0; lauf(l, 4, (p) => { d = Math.max(d, weit(p[0], p[1])); }); assert.ok(d < 0.18, `${d}`);
  let e = 0; lauf([{ x: 0, z: 0 }, { x: 0, z: 0.16 }], 4, (p) => { e = weit(p[0], p[1]); }); assert.ok(e > PLATZ * 0.85, 'ohne Paar rücken sie ab');
});
test('Um ein Tier geht man herum, das Tier bleibt', () => {
  let d = 9; lauf([{ x: -3, z: 0.03, vx: 0.86 }], 8, (l) => { d = Math.min(d, weit(l[0], { x: 0, z: 0 })); }, { feste: [[99, 0, 0, 0, 0, 0.2]] }); assert.ok(d > (0.2 + LEIB * K) * 0.8, `${d}`);
  let q = 9; lauf([{ x: 0.6, z: 0.1 }], 4, (l) => { q = Math.abs(l[0].z); }, { feste: [[99, 0, 0, 0, 0, 0.2, 1, 0]] }); assert.ok(q > 0.28, `auch neben dem langen Leib: ${q}`);
});
test('Einem Wagen geht man aus dem Weg, wer ihn zieht, bleibt an der Deichsel', () => {
  const R = new Raum(), a = neu(), b = neu(); let d = 9; for (let i = 0; i < 180; i++) { const x = -3 + i * DT * 0.9; R.leer(); R.mensch(a, 1, 0, 0.03, K, 0.3, 0, DT); R.mensch(b, 2, x + 0.7, 0, K, 0.35, 0, DT); const w = R.fest(2, x, 0, 0.9, 0, 0.2, 0.25, 0); w.mit = 2; R.loese(DT); if (Math.abs(a.bx + a.ox - x) < 0.25) d = Math.min(d, Math.abs(a.bz + a.oz)); }
  assert.ok(d > (0.2 + LEIB * K) * 0.8, `${d}`); assert.ok(Math.hypot(b.ox, b.oz) < 0.15, `Zieher ${b.ox} ${b.oz}`);
  const f = readFileSync(new URL('../public/welt/figuren.js', import.meta.url), 'utf8'), w = readFileSync(new URL('../public/welt/wesen.js', import.meta.url), 'utf8'); assert.ok(f.includes('stadt.wagen') && w.includes('bauten?.stadt'), 'die Wagen des Orts zählen mit');
});
test('Ausweichen führt nicht in die Wand und nicht von der Brücke', () => {
  const karte = { x: [0, 0], z: [0, 2], c: [1, 1], s: [0, 0], a: [0, 5], b: [0, 1.9], bei(x, z) { return Math.abs(x) < 5 && Math.abs(z - 2) < 1.9 ? 1 : 0; }, lage(k, x, z) { return { u: x, v: z - 2 }; } };      // Wand ab z = 0,1
  let drin = 0, d = 9; lauf([{ x: -3, z: 0, vx: 0.86 }, { x: 3, z: 0, vx: -0.86 }], 7, (l) => { for (const p of l) if (karte.bei(p.x, p.z)) drin++; d = Math.min(d, weit(l[0], l[1])); }, { karte }); assert.equal(drin, 0); assert.ok(d > PLATZ * 0.7, `${d}`);
  let ab = 0; lauf([{ x: 0, z: 0 }, { x: 0.05, z: 0 }], 3, (l) => { for (const p of l) if (Math.abs(p.z) > 0.1) ab++; }, { halt: (x, z, ox, oz) => Math.abs(z + oz) <= 0.1 }); assert.equal(ab, 0);
});
test('In der Pause rührt sich nichts, und wer versetzt wird, behält keinen Versatz', () => {
  const R = new Raum(), a = neu(), b = neu(); const bild = (x, dt) => { R.leer(); R.mensch(a, 1, x, 0, K, 1, 0, dt); R.mensch(b, 2, 0, 0, K, 1, 0, dt); R.loese(dt); }; for (let i = 0; i < 60; i++) bild(0, DT); const o = [a.ox, a.oz, b.ox, b.oz]; assert.ok(Math.hypot(a.ox, a.oz) > 0.05); bild(0, 0); assert.deepEqual([a.ox, a.oz, b.ox, b.oz], o); bild(50, DT); assert.ok(Math.hypot(a.ox, a.oz) < 0.01);
});
test('Der eigene Karren schiebt seinen Zieher nicht davon, auch nicht aus der Ferne', () => {
  for (const lupe of [1, 1.6, 2.4]) { const R = new Raum(), M = neu(), k = K * lupe; for (let i = 0; i < 300; i++) { const x = M.ox - 0.68; R.leer();      // Maße des Handkarrens: vorn 0,70, halbe Breite 0,22, Deichsel 0,68. Er wächst nicht mit der Lupe
      R.mensch(M, 7, 0, 0, k, 0.35, 0, DT); const w = R.fest(7, x + 0.1, 0, 0, 0, 0.22, 0.38, 0); w.mit = 7; R.loese(DT); } assert.ok(Math.hypot(M.ox, M.oz) < 0.01, `${lupe}: ${M.ox} ${M.oz}`); }
});
test('Auch in der Pause steht niemand in einem anderen, der eben erst ins Bild kommt; die übrigen bleiben', () => {
  const R = new Raum(), a = neu(), b = neu(), c = neu(), e = neu(), alle = [a, b, c, e]; const bild = (dt, frisch) => { R.leer(); alle.forEach((M, i) => R.mensch(M, i + 1, i * 0.02, 0, K, 0.3, 0, dt, frisch.includes(i))); R.loese(dt); };
  bild(0, [0, 1, 2, 3]); for (let i = 0; i < 4; i++) for (let j = i + 1; j < 4; j++) { const d = Math.hypot(i * 0.02 + alle[i].ox - j * 0.02 - alle[j].ox, alle[i].oz - alle[j].oz); assert.ok(d > PLATZ * 0.7, `${i} ${j} ${d}`); }
  const vorher = [a, b, c].map((M) => [M.ox, M.oz]); e.ox = e.oz = 0; bild(0, [3]); assert.deepEqual([a, b, c].map((M) => [M.ox, M.oz]), vorher); for (const M of alle) assert.ok(Number.isFinite(M.ox) && Number.isFinite(M.oz)); for (const [i, M] of [a, b, c].entries()) assert.ok(Math.hypot(i * 0.02 + M.ox - 0.06 - e.ox, M.oz - e.oz) > PLATZ * 0.7, `neu gegen ${i}`);
  bild(0, []); for (const M of alle) assert.ok(Number.isFinite(M.ox), 'zwei Ruhende in der Pause');
});
test('Auf der Brücke springt niemand auf seinen Weg zurück', () => {
  let alt = null, m = 0, ab = 0; const l = []; for (let i = 0; i < 5; i++) l.push({ x: -2 - i * 0.7, z: 0.02 * i, vx: 0.86 }, { x: 2 + i * 0.7, z: -0.02 * i, vx: -0.86 }); l.push({ x: 0, z: 0.55, w: 0.3 }, { x: 0.05, z: 0.55, w: 0.3 }, { x: -0.05, z: 0.6, w: 0.3 });
  const kante = (z) => Math.abs(z) <= 0.62; lauf(l, 12, (p) => { p.forEach((q, i) => { if (!kante(q.z)) ab++; if (alt) m = Math.max(m, Math.hypot(q.ox - alt[i].ox, q.oz - alt[i].oz)); }); alt = p; }, { halt: (x, z, ox, oz) => kante(z + oz) }); assert.equal(ab, 0); assert.ok(m <= (1.6 + 0.9 * 0.87) * DT + 1e-6, `springt ${m}`);
});
test('Ein Paar findet auch im Gedränge zusammen', () => {
  const R = new Raum(), a = neu(), b = neu(), rest = Array.from({ length: 14 }, neu); let nah = 0; b.eil = 3; for (let i = 0; i < 300; i++) { const x = i * DT * 0.5; R.leer(); b.zx = a.ox; b.zz = a.oz + 0.27 - 1.5; R.mensch(a, 1, x, 0, K, 1, 2, DT); R.mensch(b, 2, x, 1.5, K, 1, 1, DT); rest.forEach((M, q) => R.mensch(M, q + 3, (q % 7) * 0.8, 0.5 + (q > 6 ? 0.9 : 0), K, 0.3, 0, DT)); R.loese(DT); if (i > 60 && Math.hypot(a.ox - b.ox, a.oz - 1.5 - b.oz) < 0.6) nah++; }
  assert.ok(nah / 239 > 0.6, `beieinander ${(nah / 2.39).toFixed(0)} %`);
});
test('Das Bild liest die Simulation nur: raum.js schreibt nichts hinein, und die Karte wird nicht neu gebaut', () => {
  const f = readFileSync(new URL('../public/welt/figuren.js', import.meta.url), 'utf8'), r = f.slice(f.indexOf('  _raum(sim'), f.indexOf('  _stueck(name, f, M')); assert.ok(r.includes('kartenstand(sim)') && !/\bo\.\w+\s*[-+*/]?=[^=>]/.test(r) && !/\bkarte\(/.test(r));
  assert.ok(readFileSync(new URL('../public/welt/wesen.js', import.meta.url), 'utf8').includes('M_._raum(sim'), 'wird in jedem Bild gerufen');
});
test('Dreihundert Figuren kosten je Bild höchstens wenige Millisekunden', () => {
  const l = []; for (let i = 0; i < 300; i++) l.push({ x: (i * 7.31) % 22, z: (i * 3.77) % 22, vx: Math.cos(i) * 0.86, vz: Math.sin(i) * 0.86 }); lauf(l, 1); const t = performance.now(); lauf(l, 2); const ms = (performance.now() - t) / 60; console.log('  ms je Bild', ms.toFixed(2)); assert.ok(ms < 8, `${ms}`);
});
