// Vieh: echte Tiere mit eigenem Netz, eigener Wesensart und eigenem Tag. Sie gehören einem Volk (w.zahm = id des Volks) und einer Weide (w.stall).
// Die ersten kommen aus der Wildnis: Die Leute zähmen, was in der Nähe grast. Danach kümmert sich das Volk um den Nachwuchs.
import { klemme } from './zufall.js';
import { G } from './gene.js';
import { neuesWesen } from './leben.js';
import { I, setzeHeim } from './persoenlichkeit.js';

export const JE_WEIDE = 4; const HOECHSTENS = (sim) => (sim.ort === null ? 64 : 24);
const weiden = (v) => v.haeuser.filter((b) => b.typ === 'vieh' && b.bau >= 1 && !b.ruine);
export const istVieh = (w) => w.zahm !== undefined;
export const viehVon = (sim, v) => { let n = 0; for (const w of sim.wesen) if (w.zahm === v.id && !w.tot) n++; return n; };
function stelleAuf(w, v, b) { w.zahm = v.id; w.stall = b.id; w.zx = b.x; w.zz = b.z; w.ich[I.REIZBAR] = Math.min(w.ich[I.REIZBAR], 60); setzeHeim(w, b.x, b.z); }

// Alle 100 Takte je Volk
export function viehzucht(sim, v, not) {
  const l = weiden(v); if (!l.length) return; const z = sim.z, herde = sim.wesen.filter((w) => w.zahm === v.id && !w.tot), je = new Map(l.map((b) => [b.id, []]));
  for (const w of herde) { if (!je.has(w.stall)) { const b = l.reduce((a, c) => ((c.x - w.x) ** 2 + (c.z - w.z) ** 2 < (a.x - w.x) ** 2 + (a.z - w.z) ** 2 ? c : a)); stelleAuf(w, v, b); }      // Es geht zu Fuß hin
    je.get(w.stall).push(w); }
  // In der Not kommt das älteste Tier in den Topf
  if (not > 0.8 && herde.length > 3) { const w = herde.reduce((a, b) => (b.alter > a.alter ? b : a)); v.nahrung += 1.6; sim.stirb(w, 'geschlachtet'); return; }
  for (const b of l) {
    const s = je.get(b.id); if (s.length >= JE_WEIDE || sim.vieh >= HOECHSTENS(sim) || !z.chance(0.6)) continue; const reif = s.filter((w) => w.alter > 90), a = reif[0];
    if (a) {      // Nachwuchs wie bei allen Tieren: Gene, Netz und Wesensart kommen von den Eltern
      const k = neuesWesen(sim, b.x + z.bereich(-1, 1), b.z + z.bereich(-1, 1), a, reif[1] || a); if (k.form !== 4) k.form = 4; k.e = 1; k.mutter = a.id; stelleAuf(k, v, b); sim.geboren.push(k); sim.vieh++; continue;
    }
    if (s.length) continue;
    // Eine leere Weide: Ein Tier aus der Nachbarherde, sonst wird ein wildes gezähmt. Es läuft selbst her.
    const mehr = herde.find((w) => w.alter > 90 && je.get(w.stall)?.length > 2); if (mehr) { je.get(mehr.stall).splice(je.get(mehr.stall).indexOf(mehr), 1); stelleAuf(mehr, v, b); s.push(mehr); continue; }
    let fang = null, d0 = 55 * 55; for (const w of sim.wesen) if (w.form === 4 && !w.art && !w.zug && w.volk < 0 && !w.tot && w.zahm === undefined && w.alter > 40) { const d = (w.x - b.x) ** 2 + (w.z - b.z) ** 2 + w.gene[G.JAGD] * 900; if (d < d0) { d0 = d; fang = w; } }
    if (!fang || sim.formen[4] < 8) continue; fang.maxAlter = Math.max(fang.maxAlter, fang.alter + 400); stelleAuf(fang, v, b); sim.vieh++; s.push(fang);
    if (!v.gezaehmt) { v.gezaehmt = true; sim.schreibe(`Die ${v.name} zähmen die ersten Tiere. Wer wen gezähmt hat, ist noch nicht entschieden.`, 'volk'); }
  }
}
// Alle 100 Takte: Wechselt eine Weide das Volk, gehen die Tiere mit. Gibt es sie nicht mehr, laufen sie davon.
export function herden(sim) {
  for (const w of sim.wesen) if (w.zahm !== undefined && !sim.volk(w.zahm)) { const v = sim.voelker.find((q) => q.haeuser.some((b) => b.id === w.stall)); if (v) w.zahm = v.id; else { w.zahm = undefined; w.stall = 0; } }
}
