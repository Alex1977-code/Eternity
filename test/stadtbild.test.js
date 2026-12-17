// Alle Bauformen müssen sich ohne Browser bauen lassen: keine Fehler, keine ungültigen Zahlen, vernünftige Maße.
import test from 'node:test';
import assert from 'node:assert/strict';
import { registerHooks } from 'node:module';

// Im Browser löst eine Importkarte 'three' auf, hier dieser Haken. Dazu das Nötigste, was guete.js vom Gerät wissen will.
const DREI = new URL('../public/vendor/three.module.js', import.meta.url).href;
registerHooks({ resolve: (s, k, weiter) => (s === 'three' ? { url: DREI, shortCircuit: true } : weiter(s, k)) });
globalThis.matchMedia ||= () => ({ matches: false, addEventListener() {} });
const { DETAIL, fuege } = await import('../public/welt/formen.js');
const { bauform, TYPEN, schluessel } = await import('../public/welt/bauten.js');
const { netz, STADTFORMEN } = await import('../public/welt/stadt.js');
const { SCHIFFE, GERUEST } = await import('../public/welt/stadtbauten.js');

const pruefe = (teile, wo, max) => {
  const g = fuege(teile), p = g.attributes.position.array, i = g.index.array; assert.ok(p.length > 30, `${wo}: leer`);
  let hoch = 0, weit = 0; for (let k = 0; k < p.length; k += 3) { assert.ok(Number.isFinite(p[k]) && Number.isFinite(p[k + 1]) && Number.isFinite(p[k + 2]), `${wo}: ungültige Zahl`); hoch = Math.max(hoch, p[k + 1]); weit = Math.max(weit, Math.abs(p[k])); }
  for (const k of i) assert.ok(k < p.length / 3); const n = g.attributes.normal.array; let null0 = 0; for (let k = 0; k < n.length; k += 4) if (!n[k] && !n[k + 1] && !n[k + 2]) null0++; assert.ok(null0 < n.length / 4 * 0.02, `${wo}: ${null0} Punkte ohne Normale`);
  assert.ok(hoch > 0.1 && hoch < 18, `${wo}: Höhe ${hoch}`); assert.ok(weit < 5, `${wo}: Breite ${weit}`); if (max) assert.ok(i.length / 3 <= max, `${wo}: ${i.length / 3} Dreiecke`); return { dreiecke: i.length / 3, hoch, weit };
};

test('Jeder Typ baut in jeder Stufe, Form und Lage, nah, fern und auf dem Handy', () => {
  let formen = 0, meiste = 0; const gesehen = new Set();
  for (const [k, fern] of [[1, false], [0.45, true], [0.65, false]]) {
    Object.assign(DETAIL, { k, fern }); gesehen.clear();
    for (const typ of TYPEN) for (let stufe = 0; stufe < 8; stufe++) for (let form = 0; form < 8; form++) for (const hoch of [0, 0.5, 1]) {
      const b = { typ, stufe, form, hoch, id: 1 }, s = schluessel(b); if (gesehen.has(s)) continue; gesehen.add(s);
      const m = pruefe(bauform(b), `${typ} ${stufe}/${form}/${hoch}${fern ? ' fern' : ''}`, fern ? 5600 : 15000); formen++; meiste = Math.max(meiste, m.dreiecke);
    }
  }
  Object.assign(DETAIL, { k: 1, fern: false }); assert.ok(gesehen.size > 150, `nur ${gesehen.size} Formen`);
});
test('Die Grundrisse, um die Leute und Tiere herumgehen (sim/umriss.js), sind die Wände, die das Bild zeichnet', async () => {
  const { umriss } = await import('../public/sim/umriss.js'), { fest } = await import('../public/sim/wege.js'); Object.assign(DETAIL, { k: 1, fern: false }); let n = 0;
  for (const typ of TYPEN) { if (!fest({ typ })) continue; for (let stufe = 0; stufe < 8; stufe++) for (const hoch of typ === 'haus' ? [0.1, 0.5, 0.9] : [0.5]) for (let form = 0; form < 8; form++) {
    const b = { typ, stufe, form, hoch, id: 1 }, p = fuege(bauform(b)).attributes.position.array, k = [1e9, 1e9, -1e9, -1e9], u = umriss(b); for (let i = 0; i < p.length; i += 3) if (p[i + 1] > 0.08 && p[i + 1] < 1.7) { k[0] = Math.min(k[0], p[i]); k[1] = Math.min(k[1], p[i + 2]); k[2] = Math.max(k[2], p[i]); k[3] = Math.max(k[3], p[i + 2]); }
    assert.ok(u, `${typ}: kein Grundriss`); for (let i = 0; i < 4; i++) assert.ok(Math.abs(u[i] / 20 - k[i]) < 0.051, `${typ} ${stufe}/${form}/${hoch}: ${u.map((x) => x / 20)} statt ${k.map((x) => x.toFixed(2))}`); n++;
  } }
  assert.ok(n > 900);
});
test('Laternen, Mauern, Brücken, Fahrzeuge, Schiffe und Gerüst bauen fehlerfrei', () => {
  for (const fern of [false, true]) { Object.assign(DETAIL, { k: fern ? 0.45 : 1, fern }); for (const [k, f] of Object.entries(STADTFORMEN)) pruefe(f(), k, 4000); SCHIFFE.forEach((f, i) => pruefe(f(), 'schiff' + i, 4000)); pruefe(GERUEST(), 'geruest', 2000); } Object.assign(DETAIL, { k: 1, fern: false });
});
test('Wohnhäuser haben in jeder Zeit und Lage mindestens vier Formen', () => {
  for (let stufe = 0; stufe < 8; stufe++) for (const hoch of [0.1, 0.5, 0.9]) { const s = new Set(); for (let form = 0; form < 8; form++) s.add(schluessel({ typ: 'haus', stufe, form, hoch, id: 5 })); assert.ok(s.size >= 4, `Stufe ${stufe}, Lage ${hoch}: ${s.size}`); }
});
test('Alte Stände ohne form, hoch und ort bekommen Ersatzwerte', () => {
  for (const typ of TYPEN) for (let id = 0; id < 20; id++) assert.ok(fuege(bauform({ id, typ, x: 0, z: 0, rot: 0, stufe: id % 8, bau: 1 })).index.count > 0);
});
test('Das Wegenetz kennt Abstände und verträgt fehlende Felder', () => {
  const welt = { h: () => 2, meer: 0 }, v = { id: 1, stufe: 3, haeuser: [{ id: 1, typ: 'haus', x: 10, z: 10, rot: 0, stufe: 3, bau: 1 }] }, sim = { welt, voelker: [v], gebaeudeVersion: 1 };
  netz.pruefe(sim); assert.ok(netz.frei(10, 10) < 0.1); assert.ok(netz.frei(30, 30) > 3); assert.equal(netz.stuecke.length, 0);
  v.wege = [{ a: [0, 0], b: [8, 0], stufe: 2, art: 'strasse' }, { a: [4, -4], b: [4, 4], stufe: 1, art: 'gasse' }, { a: [5, 5], b: [5, 5], stufe: 1, art: 'gasse' }]; v.mauern = [{ ort: 1, punkte: [[-9, -9], [9, -9], [9, 9], [-9, 9]], tore: [1], stufe: 2 }]; sim.gebaeudeVersion++;
  netz.pruefe(sim); assert.equal(netz.stuecke.length, 2); assert.ok(netz.frei(2, 0) < 0.1); assert.ok(netz.frei(0, 20) > 3); for (const t of [netz.seg.image.data, netz.zelle.image.data]) assert.ok(t.every(Number.isFinite));
});
