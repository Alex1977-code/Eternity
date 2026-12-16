// Dinosaurier, Flugsaurier und Meeressaurier. Sie entstehen aus den Amphibien, benutzen dasselbe Instinkt-Netz
// wie alles wilde Leben und verschwinden mit dem großen Einschlag. Gott kann sie später zurückholen.
import { klemme } from './zufall.js';
import { G, neuesWesen } from './leben.js';
import { saurierArten } from './arten.js';

// max: so viele leben höchstens auf der Insel. kraft: wie schwer sie zu besiegen sind. gene: Größe, Jagdtrieb, Muskeln, Gemeinsinn
export const ARTEN = {
  trex: { name: 'Tyrannosaurus', max: 4, kraft: 3.6, tempo: 1.2, jagt: 11, gene: [1, 0.95, 0.75, 0.1], von: 0.28 },
  raptor: { name: 'Velociraptor', max: 9, kraft: 1.5, tempo: 1.7, jagt: 7, gene: [0.35, 0.85, 0.85, 0.85], von: 0.12 },
  langhals: { name: 'Brachiosaurus', max: 7, kraft: 4.2, tempo: 0.5, gene: [1, 0, 0.5, 0.7], von: 0.1 },
  dreihorn: { name: 'Triceratops', max: 9, kraft: 3, tempo: 0.75, gene: [0.8, 0.02, 0.6, 0.85], von: 0.2 },
  stachel: { name: 'Stegosaurus', max: 7, kraft: 2.6, tempo: 0.55, gene: [0.75, 0, 0.45, 0.6], von: 0 },
  flug: { name: 'Pteranodon', max: 13, kraft: 1, tempo: 2.6, fliegt: true, gene: [0.3, 0.3, 0.8, 0.6], von: 0.05 },
  meer: { name: 'Plesiosaurus', max: 6, kraft: 2.4, tempo: 1.4, wasser: true, gene: [0.8, 0.6, 0.7, 0.3], von: 0 },
};
export const SAURIERZEIT = 1700;     // Takte bis zum Einschlag
export const saurierzeit = (sim) => !!sim.dino && !sim.dino.ende;
export const riesenDa = (sim) => !!sim.dino && !sim.dino.pelz;

export function werde(sim, w, art) {
  const A = ARTEN[art], r = sim.z, g = w.gene, n = (x) => klemme(x + r.normal() * 0.05); w.art = art; w.form = 3;
  g[G.GROESSE] = n(A.gene[0]); g[G.JAGD] = n(A.gene[1]); g[G.MUSKEL] = n(A.gene[2]); g[G.SOZIAL] = n(A.gene[3]); g[G.LAND] = 0.5; g[G.ZELL] = Math.max(0.5, g[G.ZELL]); g[G.HIRN] = Math.min(g[G.HIRN], 0.34); g[G.SINN] = Math.max(g[G.SINN], 0.5);
  w.maxAlter = r.bereich(650, 1100); w.e = Math.max(w.e, 1);
  return w;
}
export const artAnzahl = (sim, art) => sim.wesen.reduce((s, w) => s + (w.art === art && !w.tot), 0);
// Ein Junges schlägt nach den Eltern, solange für seine Art Platz ist
export function erbe(sim, kind, eltern) { if (artAnzahl(sim, eltern.art) >= ARTEN[eltern.art].max * (saurierzeit(sim) ? 1 : 0.6)) return false; werde(sim, kind, eltern.art); return true; }

export function lebensraum(w, o) { const A = ARTEN[w.art]; return A.fliegt ? o < 18 : A.wasser ? o < -1.3 : o > (w.art === 'langhals' ? -0.7 : 0.05) && o < 11.5; }

// Alle 10 Takte: Aufstieg, Blüte und Ende
export function saurierTakt(sim) {
  const r = sim.z;
  sim.raeuber = sim.wesen.filter((w) => w.art && ARTEN[w.art].jagt && !w.tot).map((w) => ({ x: w.x, z: w.z, r: ARTEN[w.art].jagt, id: w.id }));
  if (sim.ort === null) saurierArten(sim, ARTEN);
  if (sim.ort !== null || !sim.wesen.some((w) => !w.art && !w.tot)) return;      // Aus dem Nichts entsteht auch kein Saurier
  if (!sim.dino) {
    if (sim.hoechstes !== 3 || sim.zeitalter !== 3) return; sim.dinoAb ??= sim.takt + 400; if (sim.takt < sim.dinoAb) return;
    for (const w of sim.wesen) if (w.volk < 0 && w.form >= 4) { w.gene[G.LAND] = 0.55; w.gene[G.HIRN] = Math.min(w.gene[G.HIRN], 0.42); w.form = 3; }
    sim.dino = { von: sim.takt, ende: 0 }; sim.schreibe('Aus Echsen werden Riesen. Die Zeit der Dinosaurier beginnt.', 'zeit'); sim.signal('saurierzeit', 0, 0);
  }
  if (!sim.dino.ende) {
    const alt = (sim.takt - sim.dino.von) / SAURIERZEIT;
    for (const [art, A] of Object.entries(ARTEN)) {
      if (alt < A.von || artAnzahl(sim, art) >= Math.ceil(A.max * klemme((alt - A.von) * 5)) || !r.chance(0.16)) continue;
      // Meist wird ein Nachkomme der Amphibien zur neuen Art
      let w = null; if (!A.wasser && r.chance(0.6)) w = sim.wesen.find((o) => o.form === 3 && !o.art && !o.tot && sim.welt.h(o.x, o.z) - sim.welt.meer > 0.1);
      if (!w) { const p = platz(sim, art); if (!p) continue; w = neuesWesen(sim, p.x, p.z, sim.wesen.find((o) => o.form === 3) || null); w.alter = 120; sim.wesen.push(w); }
      werde(sim, w, art); if (!sim.dino[art]) { sim.dino[art] = true; sim.schreibe({ trex: 'Der Boden zittert: der erste Tyrannosaurus.', raptor: 'Ein Rudel Velociraptoren jagt durch das Unterholz.', langhals: 'Ein Brachiosaurus frisst die Baumkronen leer.', dreihorn: 'Triceratops-Herden ziehen über die Wiesen.', stachel: 'Ein Stegosaurus trägt seine Platten spazieren.', flug: 'Flugsaurier segeln über die Bucht.', meer: 'Im Meer taucht ein langer Hals auf: Plesiosaurus.' }[art], 'volk'); }
    }
    if (alt >= 1 && !sim.effekte.some((e) => e.typ === 'meteor')) sim.unwetter('meteor', 190, -150);
    if (sim.effekte.some((e) => e.typ === 'impaktwinter')) { sim.dino.ende = sim.takt; sim.schreibe('Der große Einschlag. Staub verhüllt die Sonne, und die Riesen finden kein Futter mehr.', 'zorn'); }
    return;
  }
  const seit = sim.takt - sim.dino.ende;
  if (seit > 520 && !sim.dino.pelz) {
    sim.dino.pelz = true; sim.dino.pelzAb = sim.takt; for (const w of sim.wesen) if (w.art && !w.tot) sim.stirb(w, 'hunger');
    for (let i = 0; i < 9; i++) { const p = platz(sim, 'raptor'); if (!p) break; const w = neuesWesen(sim, p.x, p.z, sim.wesen.find((o) => o.form === 3 && !o.tot) || sim.wesen.find((o) => o.form === 2) || null), g = w.gene; g[G.LAND] = 0.63; g[G.ZELL] = Math.max(g[G.ZELL], 0.5); g[G.HIRN] = klemme(g[G.HIRN], 0.2, 0.4); g[G.GROESSE] = 0.2; w.form = 4; w.e = 1.2; sim.wesen.push(w); }
    sim.schreibe('Die Dinosaurier sind ausgestorben. Aus Erdhöhlen kriechen kleine Pelztiere und blinzeln ins Licht.', 'zeit');
  }
}
function platz(sim, art, x = 0, z = 0, weit = 62) {
  const r = sim.z, w = { art }; for (let i = 0; i < 60; i++) { const a = r.bereich(0, 6.283), d = weit * Math.sqrt(r.zahl()), px = x + Math.cos(a) * d, pz = z + Math.sin(a) * d; if (sim.welt.drin(px, pz) && Math.abs(px) < 98 && Math.abs(pz) < 98 && lebensraum(w, sim.welt.h(px, pz) - sim.welt.meer)) return { x: px, z: pz }; } return null;
}
// Gott holt sie zurück
export function erwecke(sim, x, z) {
  let n = 0; for (const [art, zahl] of [['dreihorn', 3], ['langhals', 2], ['stachel', 2], ['raptor', 3], ['trex', 1], ['flug', 5], ['meer', 2]]) for (let i = 0; i < zahl; i++) { if (artAnzahl(sim, art) + i >= ARTEN[art].max) break; const p = platz(sim, art, x, z, art === 'meer' ? 80 : 16) || (art === 'meer' ? null : platz(sim, art)); if (!p) continue; const w = neuesWesen(sim, p.x, p.z); w.alter = 200; w.gene[G.SINN] = 0.6; werde(sim, w, art); sim.wesen.push(w); n++; }
  return n;
}
