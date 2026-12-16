// Luftraum: Nichts fliegt durch Berg, Dach oder ein anderes Fluggerät, und Flugzeugunglücke kommen im normalen Spiel vor.
import test from 'node:test';
import assert from 'node:assert/strict';
import { registerHooks } from 'node:module';
import { Simulation } from '../public/sim/simulation.js';
import { loeseZufall, sturzOrt, MITTEL } from '../public/sim/zufaelle.js';
import { starteFahrt, fahrtOrt, dachHoehe, luftFrei, planeFahrten, anleger, uferBei } from '../public/sim/fahrten.js';
import { raketenOrt } from '../public/sim/zufallsarten.js';

const stand = {};
{ const s = new Simulation(7); let warte = 0; while (Object.keys(stand).length < 8 && s.takt < 30000) { s.schritt(); const st = s.voelker.reduce((m, v) => Math.max(m, v.stufe || 0), -1); if (st >= 3 && !stand[st] && ++warte > 120) { warte = 0; stand[st] = s.sichern(); } if (s.vollendet && s.takt > s.vollendet.takt + 300) break; } }
const lade = (st) => { const s = Simulation.laden(stand[st]); s.fahrten = []; s.zufaelle = []; s.zuf.fahrtAb = s.zuf.klein = s.zuf.gross = 1e9; return s; };
const R = { ballon: 1.1, luftschiff: 1.6, flugzeug: 1.6, gleiter: 1.3 };
const imHaus = (s, o, r) => { for (const v of s.voelker) for (const b of v.haeuser) if (Math.abs(b.x - o.x) < r + 0.9 && Math.abs(b.z - o.z) < r + 0.9 && o.y < s.welt.h(b.x, b.z) + dachHoehe(b) * Math.min(1, b.bau)) return b.typ; return null; };

test('die Dachhöhen der Simulation reichen an jede gezeichnete Form heran', async () => {
  const DREI = new URL('../public/vendor/three.module.js', import.meta.url).href; registerHooks({ resolve: (s, k, w) => (s === 'three' ? { url: DREI, shortCircuit: true } : w(s, k)) }); globalThis.matchMedia ||= () => ({ matches: false, addEventListener() {} });
  const { DETAIL, fuege } = await import('../public/welt/formen.js'), { bauform, TYPEN } = await import('../public/welt/bauten.js'), falsch = []; Object.assign(DETAIL, { k: 0.45, fern: true });
  for (const typ of TYPEN) for (let stufe = 0; stufe < 8; stufe++) for (const hoch of [0.1, 0.5, 0.9]) for (let form = 0; form < 8; form++) { const p = fuege(bauform({ typ, stufe, form, hoch, id: 1 })).attributes.position.array; let h = 0; for (let k = 1; k < p.length; k += 3) h = Math.max(h, p[k]); const echt = h * (typ === 'haus' ? 1.12 * (stufe > 4 ? 1.21 : 1.07) : typ === 'arena' ? 1.25 : typ === 'markt' || typ === 'park' ? 1.15 : 1.1); if (dachHoehe({ typ, stufe, hoch }) < echt - 0.06) falsch.push( `${typ} Stufe ${stufe}, Lage ${hoch}: ${echt.toFixed(1)} m, angenommen ${dachHoehe({ typ, stufe, hoch })}`); } assert.deepEqual(falsch, []);
  Object.assign(DETAIL, { k: 1, fern: false });
});

test('über 300 Flüge aus allen Zeiten: keiner berührt Berg oder Dach', (t) => {
  let n = 0, nein = 0; for (const art of ['ballon', 'luftschiff', 'flugzeug', 'gleiter']) for (const st of [3, 4, 5, 6, 7].filter((q) => q >= MITTEL[art].ab && q <= MITTEL[art].bis && stand[q])) {
    const s = lade(st), l = s.wesen.filter((w) => w.volk >= 0 && w.koennen && !w.tot).slice(0, 3), V = s.voelker.filter((v) => v.pop > 30); for (let k = 0; k < (art === 'ballon' || art === 'luftschiff' ? 70 : 45); k++) { const f = starteFahrt(s, art, V[k % V.length], l, s.takt); s.fahrten.length = 0; if (!f) { nein++; continue; } n++; let vor = null; for (let i = f.ab; i <= f.ab + f.ganz; i++) { const o = fahrtOrt(s, f, i, {}); if (o.teil === 'fort' || o.teil === 'da') { vor = null; continue; } if (vor) assert.ok(Math.abs(o.y - vor.y) < 1.1, `${art} springt um ${Math.abs(o.y - vor.y)}`); vor = o; if (Math.abs(o.x) > 98 || Math.abs(o.z) > 98 || o.s < 1) continue; assert.ok(o.y > s.welt.h(o.x, o.z) - 0.15, `${art} (${st}) im Berg, ${(o.y - s.welt.h(o.x, o.z)).toFixed(1)}`); const h = imHaus(s, o, R[art]); assert.ok(!h, `${art} (${st}) durch ${h}`); } }
  } t.diagnostic(`${n} Flüge, ${nein}-mal fand sich kein freier Weg`); assert.ok(n >= 300, `nur ${n} Flüge`); assert.ok(nein < n * 0.5);
});

test('Ohne brauchbare Piste und ohne Wasser vor der eigenen Tür fliegt trotzdem jemand', () => {
  const s = lade(5), l = s.wesen.filter((w) => w.volk >= 0 && w.koennen && !w.tot).slice(0, 2), v = s.voelker.reduce((a, b) => (b.pop > a.pop ? b : a)); assert.ok(anleger(s, v)); s.zuf.piste = { v: v.id, x: v.x, z: v.z, r: 0, l: 17, y0: s.welt.h(v.x, v.z), y1: s.welt.h(v.x, v.z) };
  for (const b of v.haeuser.slice(0, 12)) s.zuf.piste = { ...s.zuf.piste, x: b.x, z: b.z }; const a = starteFahrt(s, 'flugzeug', v, l, s.takt + 100); assert.ok(a, 'die verbaute Piste hält alle am Boden'); if (!a.land) assert.equal(a.piste, 24);
  // Das größte Volk zieht ins Binnenland: Ein kleineres am Ufer übernimmt
  const t = lade(5), g = t.voelker.reduce((a, b) => (b.pop > a.pop ? b : a)), gut = t.voelker.filter((o) => o !== g && o.pop >= 20 && anleger(t, o)); assert.ok(gut.length); for (const o of t.voelker) o.stufe = 5; let best = [0, 0, -9]; for (let x = -60; x <= 60; x += 3) for (let z = -60; z <= 60; z += 3) if (!uferBei(t, x, z, 55) && t.welt.h(x, z) > best[2]) best = [x, z, t.welt.h(x, z)];
  if (best[2] > -9) { [g.x, g.z] = best; g.haeuser = g.haeuser.filter((b) => b.typ !== 'hafen'); assert.equal(anleger(t, g), null); } t.zuf.piste = null; t.zuf.pisteAb = 1e9; t.zuf.plan = { art: 'notwasserung', mittel: 'flugzeug', bis: t.takt + 1500 }; t.zuf.fahrtAb = 0; const frei = (o, n) => t.wesen.filter((w) => w.volk === o.id && w.koennen && !w.tot).slice(0, n);
  for (let i = 0; i < 12 && !t.fahrten.some((f) => f.art === 'flugzeug' && !f.durch); i++) { t.zuf.fahrtAb = 0; planeFahrten(t, frei); } assert.ok(t.fahrten.some((f) => f.art === 'flugzeug' && !f.durch), 'niemand fliegt');
});

test('in der Luft weicht man einander aus: gestartet wird erst, wenn der Himmel frei ist', () => {
  const s = lade(5), l = s.wesen.filter((w) => w.volk >= 0 && w.koennen && !w.tot), v = s.voelker.reduce((a, b) => (b.pop > a.pop ? b : a)); let zu = 0, frei = 0;
  for (let k = 0; k < 12; k++) { s.fahrten = []; const a = starteFahrt(s, 'flugzeug', v, l.slice(0, 2), s.takt); if (!a) continue; a.da = null; const b = { ...a, id: 999 }; assert.equal(luftFrei(s, b, a.ab), false, 'derselbe Weg zur selben Zeit'); zu++; if (luftFrei(s, b, a.ab + a.ganz + 60)) frei++; } assert.ok(zu > 5 && frei === zu);
});

test('Absturz, Notwasserung und Raketenfehlstart führen über Dächer und Hänge hinweg', () => {
  let n = 0; for (const art of ['flugzeugabsturz', 'notwasserung', 'luftschiffbrand', 'raketenfehlstart']) for (const st of [4, 5, 6, 7].filter((q) => stand[q] && (art !== 'raketenfehlstart' || q > 5))) for (let k = 0; k < 6; k++) {
    const s = lade(st); s.zuf.s += k * 7919; const z = loeseZufall(s, art); if (!z) continue; n++;
    if (z.rakete) { const y0 = s.welt.h(z.x, z.z); for (let i = 2; i <= z.rakete.T; i++) { const o = raketenOrt(z, z.rakete.ab + i); assert.ok(y0 + o.h > s.welt.h(o.x, o.z) + Math.min(1.5, o.h * 0.6), `Rakete im Berg (${st}, ${k})`); } continue; }
    const f = z.flug, m = s.welt.meer, p = f.p1; for (let i = 1; i < f.T - 2; i++) { const o = sturzOrt(f, f.ab + i, {}); if (Math.abs(o.x) > 98 || Math.abs(o.z) > 98) continue; assert.ok(o.y > Math.max(s.welt.h(o.x, o.z)) - 0.3, `${art} (${st}, ${k}) im Boden, u ${o.u}`); assert.ok(!imHaus(s, o, 0.6), `${art} (${st}, ${k}) durch ${imHaus(s, o, 0.6)}`); }
    if (f.see) assert.ok(Math.abs(p[1] - m) < 0.02); else if (art === 'flugzeugabsturz') for (let i = 0; i <= f.Tr; i += 4) { const o = sturzOrt(f, f.ab + f.T + i, {}); assert.ok(Math.abs(o.y - s.welt.h(o.x, o.z)) < 0.75, `rutscht ${(o.y - s.welt.h(o.x, o.z)).toFixed(2)} über dem Boden`); }      // auch wenn das Meer gestiegen ist
  } assert.ok(n > 30, `nur ${n}`);
});

test('zwischen Moderne und Hochzivilisation gerät in jeder Welt mindestens eine Maschine in Not', (t) => {
  let welten = 0, not = 0; for (let k = 0; k < 5; k++) { const s = Simulation.laden(stand[4]); s.z.s = (s.z.s + k * 7919) >>> 0; s.zuf.s = (s.zuf.s + k * 104729) >>> 0; const da = new Set(), t0 = s.takt; while (!s.vollendet && s.takt < t0 + 9000) { s.schritt(); for (const z of s.zufaelle) if (z.art === 'flugzeugabsturz' || z.art === 'notwasserung') da.add(z.id); } welten++; not += da.size; }
  t.diagnostic(`${not} Flugzeugunglücke in ${welten} Welten`); assert.ok(not >= welten, `${not} in ${welten}`);
});
