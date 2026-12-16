// Kleine Testumgebung: ein gewachsenes Land aus einem echten Spielstand (119 Menschen, vier Völker, Tiere), in dem Beziehungen und Wahrnehmung mitlaufen.
// Solange beide Bausteine noch nicht in die Simulation eingebaut sind, hängt sie sich von außen ein. Danach läuft sie ohne Nachhilfe.
import { readFileSync } from 'node:fs';
import { Simulation } from '../public/sim/simulation.js';
import { geburt, streu } from '../public/sim/persoenlichkeit.js';
import { beziehungsTakt, stelleVor, verabschiede, elternpaar, wirdEltern, uebernimmChar, spiegleChar, imGespraech, zielPerson, vorhabenVon, VORHABEN } from '../public/sim/beziehungen.js';
import { wahrnehmungsTakt, ereignisNahe } from '../public/sim/wahrnehmung.js';

const stand = JSON.parse(readFileSync(new URL('./alt-v2.json', import.meta.url), 'utf8'));
export const stunde = (sim) => sim.uhr;
export function dorf(saat = null) {
  const sim = Simulation.laden(stand); if (saat !== null) { sim.saat = saat; sim.z.s = saat * 7919 >>> 0; }
  sim.verlauf = []; const eingebaut = 'vorhaben' in sim; if (eingebaut) return { sim, eingebaut, takt: () => { sim.schritt(); sammle(sim); } };
  sim.vorhaben = []; sim.gespraeche = []; sim.reize = []; sim.ereignisNahe = (x, z, r, o) => ereignisNahe(sim, x, z, r, o);
  const stirb = sim.stirb.bind(sim); sim.stirb = (w, grund) => { if (w.tot) return; stirb(w, grund); if (w.tot) { if (w.volk >= 0) sim.ereignisNahe(w.x, w.z, 7, { art: 'tod', stark: 0.4, wer: w.id, gut: -1 }); verabschiede(sim, w); } };
  for (const w of sim.wesen) einrichten(sim, w); for (const w of sim.wesen) if (w.char) uebernimmChar(sim, w);
  return { sim, eingebaut, takt() {
    sim.schritt(); const t = sim.takt;
    for (const w of sim.wesen) if (!w.ich) { einrichten(sim, w); const v = w.volk >= 0 && sim.volk(w.volk); if (v) { const p = elternpaar(sim, v), m = sim.wesen.find((o) => o.id === w.mutter); if (p) { w.mutter = p[0].id; wirdEltern(sim, w, p[0], p[1]); } else if (m) wirdEltern(sim, w, m); } }
    for (const w of sim.wesen) if (w.volk >= 0 && !w.tot) {
      stelleVor(w); if (w.band[19] > t) { w.x = w.px; w.z = w.pz; imGespraech(sim, w); continue; }
      if (w.tat >= 0 && w.rest === (w.tat === 5 ? 60 : 34)) {      // gerade entschieden: die Neigungen von außen nachholen
        const h = vorhabenVon(sim, w); if (h && h.faul !== w.id && streu(w.id, t, 5) < 0.45) { w.tat = VORHABEN[h.was].tat; w.zx = h.x + Math.cos(w.id) * 2; w.zz = h.z + Math.sin(w.id) * 2; } else { const o = zielPerson(sim, w, w.tat); if (o) { w.zx = o.x + Math.cos(w.id) * 1.2; w.zz = o.z + Math.sin(w.id) * 1.2; } } w.rest -= 0.01;
      }
    }
    if (t % 10 === 0) for (const w of sim.wesen) if (w.char) { if (!w.char.mit) { w.char.mit = true; uebernimmChar(sim, w); } spiegleChar(w); }
    wahrnehmungsTakt(sim, stunde(sim)); beziehungsTakt(sim); sammle(sim);
  } };
}
function einrichten(sim, w) { if (!w.ich) geburt(sim, w); if (w.volk >= 0) stelleVor(w); }
function sammle(sim) { for (const s of sim.signale) if (s.typ === 'beziehung') sim.verlauf.push({ takt: sim.takt, art: s.art, a: s.a, b: s.b }); sim.signale.length = 0; }
