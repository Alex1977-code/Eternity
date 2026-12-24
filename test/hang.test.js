// Kein Bau hängt in der Luft: gemessen an den Formen, die das Bild zeichnet, in einem gewachsenen Land mit vier Völkern und in allen acht Zeitstufen
import test from 'node:test';
import assert from 'node:assert/strict';
import { registerHooks } from 'node:module';
import { dorf } from './dorf.mjs';
registerHooks({ resolve: (s, k, weiter) => (s === 'three' ? { url: new URL('../public/vendor/three.module.js', import.meta.url).href, shortCircuit: true } : weiter(s, k)) });
globalThis.matchMedia ||= () => ({ matches: false, addEventListener() {} });
const { fuege } = await import('../public/welt/formen.js'), { hausHoehe, bauform, schluessel } = await import('../public/welt/bauten.js'), { massstab } = await import('../public/sim/umriss.js'), U = await import('../public/welt/unterbau.js');
const EBEN = ['feld', 'vieh', 'park', 'feuer', 'hafen', 'windrad'], welt = dorf().sim, haeuser = welt.voelker.flatMap((v) => v.haeuser).filter((b) => !EBEN.includes(b.typ));

test('Am Hang reicht jeder Bau auf allen Seiten bis in den Boden, in jeder Zeitstufe', { timeout: 120000 }, (t) => {
  const F = new Map(), punkte = (b, k) => { const n = U.name(b, k); let p = F.get(n); if (!p) F.set(n, p = fuege(U.form(b, k)).attributes.position.array); return p; }; let mit = 0, ohne = 0, tiefste = 0;
  for (const b0 of haeuser) for (let stufe = 0; stufe < 8; stufe++) {
    const b = { ...b0, stufe }, y = hausHoehe(welt, b), g = massstab(b), k = U.tiefe(welt.welt, b, y, g), c = Math.cos(b.rot), s = Math.sin(b.rot), boden = (u, v) => welt.welt.h(b.x + (u * c + v * s) * g, b.z + (v * c - u * s) * g), f = U.flaeche(b);
    if (k < 0) { ohne++; for (const u of [f[0], f[2]]) for (const v of [f[1], f[3]]) assert.ok(y - boden(u * 0.8, v * 0.8) < 0.15, `${b.typ} Stufe ${stufe} schwebt ohne Unterbau`); continue; }
    mit++; const p = punkte(b, k), unten = -U.TIEFEN[k] + U.OBEN; tiefste = Math.max(tiefste, U.TIEFEN[k]);
    for (let i = 0; i < p.length; i += 3) if (p[i + 1] < unten + 0.001) assert.ok(y + p[i + 1] * g < boden(p[i], p[i + 2]) + 0.01, `${b.typ} Stufe ${stufe}: Unterbau endet ${(y + p[i + 1] * g - boden(p[i], p[i + 2])).toFixed(2)} m über dem Boden`);
  }
  t.diagnostic(`${mit} mit, ${ohne} ohne Unterbau, tiefster ${tiefste}, ${F.size} Formen`); assert.ok(mit > 100 && F.size < 900);
});
test('Der Unterbau trägt den ganzen Bau: Kein Bein und keine Wand steht daneben', (t) => {
  let schlimm = 0; const gesehen = new Set(); for (const b0 of haeuser) for (let stufe = 0; stufe < 8; stufe++) { const b = { ...b0, stufe }, k = schluessel(b); if (gesehen.has(k)) continue; gesehen.add(k); const p = fuege(bauform(b)).attributes.position.array, f = U.flaeche(b); let n = 0, aus = 0; for (let i = 0; i < p.length; i += 3) if (p[i + 1] > -0.02 && p[i + 1] < 0.12) { n++; if (p[i] < f[0] - 0.2 || p[i] > f[2] + 0.2 || p[i + 2] < f[1] - 0.2 || p[i + 2] > f[3] + 0.2) aus++; } if (aus > n * 0.12) { schlimm++; t.diagnostic(`${k}: ${aus} von ${n} Punkten außerhalb`); } } assert.equal(schlimm, 0);
});
test('Auf ebenem Grund kommt kein Unterbau dazu, und Normalen zeigen nach außen', () => {
  const eben = { h: () => 3 }; for (let stufe = 0; stufe < 8; stufe++) { const b = { typ: 'haus', id: 3, x: 0, z: 0, rot: 0.4, stufe, form: 1, hoch: 0.5, bau: 1 }; assert.equal(U.tiefe(eben, b, 2.97, 1), -1); const g = fuege(U.form(b, 3)), p = g.attributes.position, n = g.attributes.normal; let falsch = 0; for (let i = 0; i < p.count; i++) if (n.getY(i) < 0.9 && p.getX(i) * n.getX(i) + p.getZ(i) * n.getZ(i) < -0.05) falsch++; assert.equal(falsch, 0, `Stufe ${stufe}`); }
});
test('Auf der Böschung stehen Figuren obenauf: Die Höhe zum Stehen folgt dem gezeichneten Netz', () => {
  let n = 0, weit = 0; for (const b0 of haeuser) { const b = { ...b0, stufe: 0 }, y = hausHoehe(welt, b), g = massstab(b), k = U.tiefe(welt.welt, b, y, g); if (k < 0) continue; U.merke([[b, k, y, g]]); const p = fuege(U.form(b, k)).attributes.position.array, c = Math.cos(b.rot), s = Math.sin(b.rot); for (let i = 0; i < p.length; i += 3) { const x = b.x + (p[i] * c + p[i + 2] * s) * g, z = b.z + (p[i + 2] * c - p[i] * s) * g, soll = y + p[i + 1] * g; if (soll < welt.welt.h(x, z)) continue; n++; if (Math.abs(U.hangHoehe(x, z) - soll) > 0.14) weit++; } } U.merke([]); assert.equal(U.hangHoehe(haeuser[0].x, haeuser[0].z), -99); assert.ok(n > 500 && weit / n < 0.03, `${weit} von ${n} Punkten mehr als 14 cm daneben`);
});
