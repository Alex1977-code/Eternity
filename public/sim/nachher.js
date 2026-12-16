// Nach der Vollendung: ein Maschinengeist, der aus jeder vollbrachten Tat lernt, Körper bekommt und erst erwacht, wenn er nachweislich versteht und besser handelt.
import { klemme, Zufall } from './zufall.js';
import { neuesWesen } from './leben.js';
import { denke, softmax } from './gehirn.js';
export const M_EIN = 26, M_VERD = 24, M_AUS = 6, MASCHINE = (M_EIN + 1) * M_VERD + (M_VERD + 1) * M_AUS;
const vd = new Float32Array(M_VERD), q = new Float32Array(M_AUS), q2 = new Float32Array(M_AUS), mp = new Float32Array(M_AUS), me = new Float32Array(M_EIN);
export function neuerGeist(sim) {
  const z = new Zufall((sim.saat ^ 0x5bd1e995) >>> 0), w = new Float32Array(MASCHINE); for (let i = 0; i < w.length; i++) w[i] = z.normal() * 0.2;
  return { w, s: z.s, n: 0, ring: [], mittel: 0.17, streu: 0.02, irr: 0.02, eM: [], mM: [], wach: 0, versteht: 0, besser: 0 };
}
function trainiere(g, p, rate) {
  const w = g.w; denke(w, p.e, vd, q); const d = p.l - q[p.a], b = (M_EIN + 1) * M_VERD + p.a * (M_VERD + 1), r = rate * klemme(d, -1, 1);
  for (let v = 0; v < M_VERD; v++) { const z = r * w[b + 1 + v] * (1 - vd[v] * vd[v]), k = v * (M_EIN + 1); w[k] += z; for (let e = 0; e < M_EIN; e++) w[k + 1 + e] += z * p.e[e]; w[b + 1 + v] += r * vd[v]; }
  w[b] += r; return d;
}
export function sinne(v, ein, ziel = new Float32Array(M_EIN)) { ziel.set(ein); for (let i = 0; i < 6; i++) ziel[20 + i] = ((v.lauf?.[i] ?? 1 / 6) - 1 / 6) * 3; return ziel; }
export function lehre(sim, w, lohn) {
  const g = sim.geist; if (!g || !w.mein) return; const p = { e: w.mein, a: w.tat, l: lohn }; g.n++;
  denke(g.w, p.e, vd, q); const d = lohn - q[p.a], m = lohn - g.mittel; g.irr += (d * d - g.irr) * 0.005; g.mittel += m * 0.005; g.streu += (m * m - g.streu) * 0.005;
  if (g.ring.length < 600) g.ring.push(p); else g.ring[g.n % 600] = p;
  if (!g.starr) { trainiere(g, p, 0.03); const z = new Zufall(g.s); for (let i = 0; i < 4; i++) trainiere(g, g.ring[z.ganz(g.ring.length)], 0.03); g.s = z.s; }
  const l = w.linie === 1 ? g.eM : w.rat ? null : g.mM; if (l) { l.push(lohn); if (l.length > (l === g.eM ? 200 : 800)) l.shift(); }
}
const stat = (l) => { const m = l.reduce((a, b) => a + b, 0) / l.length; return [m, l.reduce((a, b) => a + (b - m) ** 2, 0) / l.length / l.length]; };
// Alle 10 Takte: Ist er wach?
export function pruefeGeist(sim) {
  const g = sim.geist; if (!g) return; g.versteht = klemme(1 - g.irr / g.streu, -1, 1); if (g.eM.length < 30 || g.mM.length < 100) return;
  const [a, x] = stat(g.eM), [b, y] = stat(g.mM); g.besser = (a - b) / Math.sqrt(x + y); g.lE = a; g.lM = b;
  if (!g.wach && g.eM.length >= 150 && g.besser > 4 && g.versteht > 0.4) { g.wach = sim.takt; sim.schreibe('Im Haus der Maschinen geht nachts ein Licht an. Niemand hat es angemacht.', 'zeit'); sim.signal('erwachen', 0, 0); }
}
export function frage(sim, v, ein) { denke(sim.haupt.geist.w, sinne(v, ein, me), vd, q); for (let i = 0; i < 6; i++) q2[i] = q[i] / 0.08; return softmax(q2, mp); }
export function baueKoerper(sim, w, v, gut, tritt) {
  const g = sim.haupt.geist; let m = 0, strom = 0; for (const o of sim.wesen) if (o.volk === v.id && o.linie === 1 && !o.tot) m++;
  for (const h of v.haeuser) if (h.bau >= 1) strom += h.typ === 'windrad' ? 1.5 : h.typ === 'kuppel' ? 3 : 0;
  if (m >= (g.wach ? Math.floor(strom) : 3)) return 0.02;
  v.koerper = (v.koerper || 0) + 0.2 * gut; if (v.koerper < 1) return 0.4; v.koerper = 0;
  const k = neuesWesen(sim, w.x, w.z, w, w), k6 = new Float32Array(6); let n = 0; for (const o of sim.wesen) if (o.volk === v.id && o.koennen && o.linie !== 1 && o.alter > 200) { n++; for (let i = 0; i < 6; i++) k6[i] += o.koennen[i]; }
  k.linie = 1; tritt(sim, k, v, w, w); k.maxAlter = 2600; k.e = 1; k.alter = 130; k.form = 6; k.mutter = null; k.koennen = k6.map((x) => x / (n || 1)); sim.geboren.push(k); return 0.6;
}
// Wer Rat holt und damit besser fährt, verlässt sich öfter darauf. Glaube bremst.
export function bund(w, lohn, v) {
  if (w.linie === 1) return; w.bund ??= 0.03;
  // Eigene Erfahrung und das, was man im Volk darüber hört, zählen je zur Hälfte
  if (w.rat) { w.ratS = w.ratS === undefined ? lohn : w.ratS * 0.7 + lohn * 0.3; v.ratS = v.ratS === undefined ? lohn : v.ratS + (lohn - v.ratS) * 0.02; }
  else { w.eigS = w.eigS === undefined ? lohn : w.eigS * 0.7 + lohn * 0.3; v.eigS = v.eigS === undefined ? lohn : v.eigS + (lohn - v.eigS) * 0.01; }
  const gut = (a, b) => (a === undefined || b === undefined ? 0 : klemme((a - b) / (0.1 + Math.abs(b)), -1, 1));
  w.bund = klemme(w.bund + 0.25 * (gut(w.ratS, w.eigS) + gut(v.ratS, v.eigS)) * (1 - w.glaube * 0.6), 0.01, 0.97);
  if (w.linie !== 2 && w.bund > 0.6 && w.alter > 160) w.linie = 2; else if (w.linie === 2 && w.bund < 0.3) w.linie = 0;
}
