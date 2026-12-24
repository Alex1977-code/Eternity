// Gehen zwischen Häusern und Felsen. Jedes feste Gebäude ist das Rechteck, das man von ihm sieht (umriss.js), jeder hohe Fels das Rechteck um seinen Fuß,
// beides um eine Handbreit größer (mehr, und in engen Gassen würden die Umwege lang). Niemand geht hindurch oder bleibt darin stehen, auch kein Tier (vorbei).
// Äcker, Weiden, Märkte, Parks, Tempel, Arenen und Häfen bleiben offen: Dort gehört man hin. Kein sim.z.
import { PLATZ, segAbstand } from './grundriss.js';
import { umriss, massstab } from './umriss.js';
import { B } from './beziehungen.js';
import { RENNEN } from './tempo.js';

const OFFEN = new Set(['feld', 'vieh', 'tempel', 'markt', 'park', 'arena', 'hafen', 'startrampe', 'feuer', 'denkmal']);
export const fest = (b) => !OFFEN.has(b.typ);
// Ein Raster über die Insel, eine Einheit je Zelle, bis zu sechs Rechtecke je Zelle. Es entsteht neu, wenn sich am Ort etwas geändert hat
const N = 204, M = N / 2, JE = 6, KARTE = new WeakMap(), RAND = 0.06, WEIT = 12, KOERPER = 0.06;
// Felsen wie in welt/insel.js: Fuß der drei Netze (welt/foto.js, natur.bin) in Netzmaßen [x0, z0, x1, z1] und Höhe; gezeichnet um gr · 0,46, um gr · 0,16 eingesunken.
// Hindernis ist nur, was mehr als eine Handbreit aufragt; der flache dritte Fels nie. Das Rechteck ist etwas kleiner als das ganze Netz, Felsen sind nicht eckig
const FELS = [[-1.05, -1.39, 1.35, 1.54, 1.46], [-1.28, -0.94, 1.18, 1.46, 1.87], [-0.44, -0.21, 0.34, 0.32, 0.52]], FELS_HOCH = 0.25, FELS_KERN = 0.85, FELSEN = new WeakMap();
function felsen(welt) {      // die hohen Felsen einer Welt, einmal: [x, z, dreh, gr, x0, z0, x1, z1] in Weltmaß, unverdreht
  let l = FELSEN.get(welt); if (l) return l; l = []; const s = welt.bewuchs?.().steine || [];
  s.forEach((liste, i) => { const f = FELS[i]; for (const o of liste) { const g = o.gr * 0.46, hoch = (f[4] * (0.85 + Math.sin(o.dreh * 9) * 0.2) * 0.46 - 0.16) * o.gr; if (hoch < FELS_HOCH) continue; const mx = (f[0] + f[2]) / 2, mz = (f[1] + f[3]) / 2, k = FELS_KERN * g; l.push([o.x, o.z, o.dreh, o.gr, (mx + (f[0] - mx) * FELS_KERN) * g, (mz + (f[1] - mz) * FELS_KERN) * g, (mx + (f[2] - mx) * FELS_KERN) * g, (mz + (f[3] - mz) * FELS_KERN) * g, k]); } });
  FELSEN.set(welt, l); return l;
}
// Wo gebaut ist oder ein Weg liegt, zeichnet die Insel keinen Fels (stadtnetz.frei); dort steht dann auch keiner im Weg. Etwas großzügiger als im Bild, Plätze sind breiter als ihr Bau
const WEGBREIT = { strasse: 0.8, gasse: 0.5, bruecke: 0.8 };
const RAHMEN = [];      // je Volk das Rechteck um Häuser und Wege, etwas weiter: Felsen fern aller Orte brauchen keinen Blick auf jedes Haus
function rahmen(sim) {
  RAHMEN.length = 0; for (const v of sim.voelker) { let x0 = 1e9, z0 = 1e9, x1 = -1e9, z1 = -1e9; for (const b of v.haeuser) { if (b.x < x0) x0 = b.x; if (b.x > x1) x1 = b.x; if (b.z < z0) z0 = b.z; if (b.z > z1) z1 = b.z; } for (const w of v.wege || []) for (const p of [w.a, w.b]) { if (p[0] < x0) x0 = p[0]; if (p[0] > x1) x1 = p[0]; if (p[1] < z0) z0 = p[1]; if (p[1] > z1) z1 = p[1]; } RAHMEN.push(x0 - 5, z0 - 5, x1 + 5, z1 + 5); }
}
function verdeckt(sim, f) {
  const x = f[0], z = f[1], frei = 0.5 + f[3] * 0.6;
  for (let i = 0; i < sim.voelker.length; i++) {
    const v = sim.voelker[i]; if (x < RAHMEN[i * 4] || z < RAHMEN[i * 4 + 1] || x > RAHMEN[i * 4 + 2] || z > RAHMEN[i * 4 + 3]) continue;
    for (const b of v.haeuser) { if (b.typ === 'hafen') continue; const r = (PLATZ[b.typ] ?? 1.5) + frei + 0.45; if (Math.abs(b.x - x) < r && Math.abs(b.z - z) < r && (b.x - x) ** 2 + (b.z - z) ** 2 < r * r) return true; }
    for (const s of v.wege || []) { const r = (WEGBREIT[s.art] ?? 0.5) + Math.min(frei, 1.3) + 0.25; if (Math.min(s.a[0], s.b[0]) - r < x && Math.max(s.a[0], s.b[0]) + r > x && Math.min(s.a[1], s.b[1]) - r < z && Math.max(s.a[1], s.b[1]) + r > z && segAbstand(x, z, s.a[0], s.a[1], s.b[0], s.b[1]) < r) return true; }
  }
  const p = sim.zuf?.piste, g = sim.zuf?.gleis; if (p) { const c = Math.cos(p.r) * p.l / 2, s = Math.sin(p.r) * p.l / 2; if (segAbstand(x, z, p.x - c, p.z - s, p.x + c, p.z + s) < 2.95 + Math.min(frei, 1.3)) return true; }
  if (g) for (let i = 1; i < g.p.length; i++) if (segAbstand(x, z, g.p[i - 1][0], g.p[i - 1][1], g.p[i][0], g.p[i][1]) < 0.86 + Math.min(frei, 1.3)) return true;
  return false;
}
// Jedes Hindernis k: Mitte (x, z), Drehung wie im Bild (cos c, sin s: Welt = Mitte + u · (c, −s) + v · (s, c)), halbe Breite a längs u, halbe Tiefe b längs v
class Karte {
  constructor() { this.g = new Int16Array(N * N * JE); this.voll = []; this.platz(256); this.zahl = 1; this.haus = new Map(); this.nr = new Map(); this.version = -1; this.n = -1; this.takt = -1; this.bau = 0; }      // bau zählt, wie oft neu gebaut wurde
  platz(n) { for (const k of ['x', 'z', 'c', 's', 'a', 'b']) { const alt = this[k]; this[k] = new Float64Array(n); if (alt) this[k].set(alt.subarray(0, Math.min(alt.length, n))); } }
  setze(x, z, rot, x0, z0, x1, z1) {
    const k = this.zahl++; if (k >= this.x.length) this.platz(k * 2); const c = Math.cos(rot), s = Math.sin(rot), mu = (x0 + x1) / 2, mv = (z0 + z1) / 2, a = (x1 - x0) / 2 + KOERPER, b = (z1 - z0) / 2 + KOERPER;
    const X = this.x[k] = x + mu * c + mv * s, Z = this.z[k] = z - mu * s + mv * c; this.c[k] = c; this.s[k] = s; this.a[k] = a; this.b[k] = b;
    const ex = Math.abs(a * c) + Math.abs(b * s) + 0.1, ez = Math.abs(a * s) + Math.abs(b * c) + 0.1, i0 = Math.max(0, Math.floor(X - ex + M)), i1 = Math.min(N - 1, Math.floor(X + ex + M)), j0 = Math.max(0, Math.floor(Z - ez + M)), j1 = Math.min(N - 1, Math.floor(Z + ez + M));
    for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) { const p = (j * N + i) * JE; for (let q = 0; q < JE; q++) if (!this.g[p + q]) { this.g[p + q] = k; this.voll.push(p + q); break; } }
    return k;
  }
  baue(sim) {
    this.bau++;
    for (let i = 0; i < this.voll.length; i++) this.g[this.voll[i]] = 0; this.voll.length = 0; this.zahl = 1; this.haus.clear(); this.nr.clear();      // Nummer 0 heißt: frei. Nur leeren, was belegt war
    for (const v of sim.voelker) for (const b of v.haeuser) {
      if (!fest(b)) continue; const u = umriss(b), g = massstab(b), r = (PLATZ[b.typ] ?? 1.5) * 0.8;
      const k = u ? this.setze(b.x, b.z, b.rot || 0, u[0] / 20 * g, u[1] / 20 * g, u[2] / 20 * g, u[3] / 20 * g) : this.setze(b.x, b.z, b.rot || 0, -r, -r, r, r); this.haus.set(b.id, b); this.nr.set(b.id, k);
    }
    rahmen(sim); for (const f of felsen(sim.welt)) if (!verdeckt(sim, f)) this.setze(f[0], f[1], f[2], f[4], f[5], f[6], f[7]);
  }
  // Lage von (x, z) im Rechteck k: U, V
  lage(k, x, z) { const dx = x - this.x[k], dz = z - this.z[k], c = this.c[k], s = this.s[k]; LAGE.u = dx * c - dz * s; LAGE.v = dx * s + dz * c; return LAGE; }
  welt(k, u, v) { const c = this.c[k], s = this.s[k]; ECK.x = this.x[k] + u * c + v * s; ECK.z = this.z[k] - u * s + v * c; return ECK; }
  drin(k, x, z, luft = 0) { const L = this.lage(k, x, z), a = this.a[k] + luft, b = this.b[k] + luft; return L.u < a && L.u > -a && L.v < b && L.v > -b; }
  // Abstand zur Wand, 0 innen
  abstand(k, x, z) { const L = this.lage(k, x, z), du = Math.abs(L.u) - this.a[k], dv = Math.abs(L.v) - this.b[k]; return Math.hypot(du > 0 ? du : 0, dv > 0 ? dv : 0); }
  // Wie tief (x, z) in k steckt, um luft vergrößert, bis zur nächsten Wand; ≤ 0 draußen
  tiefe(k, x, z, luft = 0) { const L = this.lage(k, x, z); return Math.min(this.a[k] + luft - Math.abs(L.u), this.b[k] + luft - Math.abs(L.v)); }
  // Nummer des Hindernisses, in dem der Punkt liegt, sonst 0
  bei(x, z, luft = 0) {
    const i = x + M | 0, j = z + M | 0; if (i < 0 || j < 0 || i >= N || j >= N) return 0; const g = this.g, p = (j * N + i) * JE; let k = g[p]; if (k === 0) return 0;
    for (let q = 0; ;) { if (this.drin(k, x, z, luft)) return k; if (++q === JE || (k = g[p + q]) === 0) return 0; }
  }
  // Das erste Hindernis auf der Strecke von (x, z) nach (zx, zz), höchstens WEIT voraus, sonst 0. ohne: zählt nicht mit. Wer drinsteht, dem zählt es nur, wenn die Mitte vor ihm liegt
  strahl(x, z, zx, zz, ohne = 0) {
    const dx = zx - x, dz = zz - z, d = Math.hypot(dx, dz); if (d < 0.01) return 0; const ux = dx / d, uz = dz / d, L = d > WEIT ? WEIT : d, g = this.g; let best = 0, bt = 1e9, zuletzt = -1;
    for (let s = 0; s < L + 0.6; s += 0.6) {
      const l = s > L ? L : s, i = x + ux * l + M | 0, j = z + uz * l + M | 0; if (i < 0 || j < 0 || i >= N || j >= N) break; if (bt < l - 1.5) break; const p = (j * N + i) * JE; if (p === zuletzt) continue; zuletzt = p;
      for (let q = 0; q < JE; q++) {
        const k = g[p + q]; if (k === 0) break; if (k === ohne) continue; const c = this.c[k], sn = this.s[k], ox = x - this.x[k], oz = z - this.z[k], ou = ox * c - oz * sn, ov = ox * sn + oz * c, du = ux * c - uz * sn, dv = ux * sn + uz * c, a = this.a[k] + 0.02, b = this.b[k] + 0.02;
        let t0 = -1e9, t1 = 1e9; if (Math.abs(du) < 1e-9) { if (ou >= a || ou <= -a) continue; } else { let p0 = (-a - ou) / du, p1 = (a - ou) / du; if (p0 > p1) { const h = p0; p0 = p1; p1 = h; } t0 = p0; t1 = p1; }
        if (Math.abs(dv) < 1e-9) { if (ov >= b || ov <= -b) continue; } else { let p0 = (-b - ov) / dv, p1 = (b - ov) / dv; if (p0 > p1) { const h = p0; p0 = p1; p1 = h; } if (p0 > t0) t0 = p0; if (p1 < t1) t1 = p1; }
        if (t0 > t1 || t1 <= 0 || t0 >= d) continue; if (t0 <= 0 && -(ox * ux + oz * uz) <= 0) continue; const t = t0 > 0 ? t0 : 0; if (t < bt) { bt = t; best = k; }
      }
    } return best;
  }
}
const LAGE = { u: 0, v: 0 }, ECK = { x: 0, z: 0, l: 0 }, WEG = { x: 0, z: 0 };
let letzteSim = null, letzte = null;      // fast immer fragt dieselbe Welt
export function karte(sim) {
  if (sim === letzteSim && letzte.takt === sim.takt && letzte.version === sim.gebaeudeVersion) return letzte;
  let k = KARTE.get(sim); if (!k) KARTE.set(sim, k = new Karte()); letzteSim = sim; letzte = k; if (k.takt === sim.takt && k.version === sim.gebaeudeVersion) return k; k.takt = sim.takt;
  let n = (sim.zuf?.version || 0) * 7919; for (const v of sim.voelker) n += v.haeuser.length + (v.wege?.length || 0) * 4096; if (k.version !== sim.gebaeudeVersion || k.n !== n) { k.version = sim.gebaeudeVersion; k.n = n; k.baue(sim); } return k;
}
// Die Karte, wie sie zuletzt gebraucht wurde, nur zum Ansehen (welt/raum.js): Das Bild baut nichts um, was die Simulation liest
export const kartenstand = (sim) => KARTE.get(sim) || null;
// Wer auf einmal in einer Wand steht (ein Neubau, ein Stoß, eine Geburt), tritt zur nächsten Wand hinaus. true: stand drin
export function tritHeraus(sim, w, t = 0.3) {
  const K = karte(sim), k = K.bei(w.x, w.z); if (!k) return false; const L = K.lage(k, w.x, w.z), pu = K.a[k] + RAND - Math.abs(L.u), pv = K.b[k] + RAND - Math.abs(L.v), c = K.c[k], s = K.s[k];
  let x = w.x, z = w.z; if (pu < pv) { const q = Math.min(t, pu) * (L.u > 0 || L.u === 0 && w.id % 2 ? 1 : -1); x += q * c; z -= q * s; } else { const q = Math.min(t, pv) * (L.v > 0 || L.v === 0 && w.id % 2 ? 1 : -1); x += q * s; z += q * c; }
  if (sim.welt.h(x, z) - sim.welt.meer < -0.35 || !sim.welt.drin(x, z)) return true; w.x = x; w.z = z; return true;
}
function begehbar(sim, w, x, z) { const W = sim.welt, h = W.h(x, z) - W.meer; if (h > -0.35 && h < 15) return W.drin(x, z); const hier = W.h(w.x, w.z) - W.meer; return hier < -0.35 && h > hier && W.drin(x, z); }      // wer im Wasser steht, darf nach oben heraus
const FAECHER = [0, 0.7, -0.7, 1.4, -1.4, 2.2, -2.2], EU = [1, -1, -1, 1], EV = [1, 1, -1, -1];      // Ecken gegen den Uhrzeigersinn: vorn rechts, vorn links, hinten links, hinten rechts
const dreh = (a) => (a > Math.PI ? a - 2 * Math.PI : a <= -Math.PI ? a + 2 * Math.PI : a);
// Wie ein gespannter Faden: Auf der Seite s (1: gegen den Uhrzeigersinn um das Hindernis) an k vorbei zur nächsten Ecke, und wenn das nächste in der Reihe auch im Weg steht, an dem vorbei.
// Ergebnis in ECK, l: geschätzter Weg
const BESUCHT = [];
function ecke(K, x, z, zx, zz, k, s) {
  BESUCHT.length = 0; for (let v = 0; v < 14 && k; v++) {
    if (BESUCHT.includes(k)) {      // zurück bei einem, an dem man schon war: Man steht in einer Lücke zwischen ihnen. Dann um alle zusammen, über die äußerste ihrer Ecken auf dieser Seite
      const m = Math.atan2(zz - z, zx - x); let bw = 9; for (const q of BESUCHT) for (let i = 0; i < 4; i++) { const e = RAND * 2; K.welt(q, EU[i] * (K.a[q] + e), EV[i] * (K.b[q] + e)); const d = dreh(Math.atan2(ECK.z - z, ECK.x - x) - m) * s; if (d < bw) { bw = d; WEG.x = ECK.x; WEG.z = ECK.z; } }
      ECK.x = WEG.x; ECK.z = WEG.z; break;
    }
    const E = RAND * 2, a = K.a[k] + E, b = K.b[k] + E, L = K.lage(k, x, z), pu = L.u, pv = L.v; BESUCHT.push(k); let best = -1;
    if (Math.abs(pu) < a + 0.05 && Math.abs(pv) < b + 0.05) {      // steht schon an der Wand: zur nächsten Ecke in Gehrichtung, die man nicht schon erreicht hat
      const p = Math.atan2(pv, pu); let bw = 9; for (let i = 0; i < 4; i++) { const eu = EU[i] * a, ev = EV[i] * b; if ((eu - pu) ** 2 + (ev - pv) ** 2 < 0.01) continue; let d = (Math.atan2(ev, eu) - p) * s; while (d <= 0) d += 2 * Math.PI; if (d < bw) { bw = d; best = i; } }
    } else {      // von weiter weg: die Ecke, die auf dieser Seite am weitesten außen liegt
      const m = Math.atan2(-pv, -pu); let bw = 9; for (let i = 0; i < 4; i++) { const d = dreh(Math.atan2(EV[i] * b - pv, EU[i] * a - pu) - m) * s; if (d < bw) { bw = d; best = i; } }
    }
    K.welt(k, EU[best] * a, EV[best] * b); k = K.strahl(x, z, ECK.x, ECK.z, k);
  }
  ECK.l = Math.hypot(ECK.x - x, ECK.z - z) + Math.hypot(zx - ECK.x, zz - ECK.z); return ECK;
}
// An der Wand von k entlang: t weit auf Seite s, im Abstand m. Ergebnis in ECK
function entlang(K, k, x, z, t, s, m) {
  const a = K.a[k] + m, b = K.b[k] + m, L = K.lage(k, x, z); let u = L.u < -a ? -a : L.u > a ? a : L.u, v = L.v < -b ? -b : L.v > b ? b : L.v;
  if (u > -a && u < a && v > -b && v < b) { if (a - Math.abs(u) < b - Math.abs(v)) u = u < 0 ? -a : a; else v = v < 0 ? -b : b; }      // innen: an die nächste Wand
  // Umfang gegen den Uhrzeigersinn, beginnend hinten rechts
  const U = 4 * (a + b); let p = u >= a ? v + b : v >= b ? 2 * b + a - u : u <= -a ? 2 * b + 2 * a + b - v : 4 * b + 2 * a + u + a; p = ((p + s * t) % U + U) % U;
  if (p < 2 * b) { u = a; v = p - b; } else if (p < 2 * b + 2 * a) { v = b; u = a - (p - 2 * b); } else if (p < 4 * b + 2 * a) { u = -a; v = b - (p - 2 * b - 2 * a); } else { v = -b; u = p - 4 * b - 2 * a - a; }
  return K.welt(k, u, v);
}
// Auf welcher Seite an k vorbei, wenn w nach (x, z) will: dort, wohin es ohnehin schaut. 1: gegen den Uhrzeigersinn
const seite = (K, k, w, x, z) => { const q = (x - w.x) * (K.z[k] - w.z) - (z - w.z) * (K.x[k] - w.x); return q > 0 ? 1 : q < 0 ? -1 : w.id % 2 ? 1 : -1; };
// Kürzester Weg auf einem Meterraster um Start und Ziel (Breitensuche, auch schräg, nicht über Ecken), dann der Faden gespannt: die fernste Stelle des Wegs, die man von hier aus frei sieht.
// So findet man auch aus Gassen und Höfen zwischen dicht stehenden Häusern hinaus. Ergebnis in ECK, false: kein Weg im Ausschnitt
const RW = 64, FREI = new Uint8Array(RW * RW), VON = new Int32Array(RW * RW), SCHLANGE = new Int32Array(RW * RW), NB = [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]];
// W: auch das Gelände zählt (zu steil hinauf, zu tief ins Wasser), für den, der sonst nicht weiterkommt
const geht = (W, x, z) => { const h = W.h(x, z) - W.meer; return h > -0.35 && h < 15 && W.drin(x, z); }, linie = (W, x, z, zx, zz) => { const d = Math.hypot(zx - x, zz - z); for (let s = 0.5; s < d; s += 0.5) if (!geht(W, x + (zx - x) * s / d, z + (zz - z) * s / d)) return false; return true; };
const frei = (K, W, x, z, zx, zz) => !K.strahl(x, z, zx, zz) && !K.bei(zx, zz) && (!W || linie(W, x, z, zx, zz));
function raster(K, x, z, zx, zz, W = null) {
  const R = W ? 10 : 6; if (Math.abs(zx - x) > RW - 2 * R - 4 || Math.abs(zz - z) > RW - 2 * R - 4) return false;
  const x0 = Math.floor(Math.min(x, zx)) - R, z0 = Math.floor(Math.min(z, zz)) - R, nx = Math.min(RW, Math.ceil(Math.max(x, zx)) + R + 1 - x0), nz = Math.min(RW, Math.ceil(Math.max(z, zz)) + R + 1 - z0);
  const si = Math.floor(x - x0), sj = Math.floor(z - z0), gi = Math.floor(zx - x0), gj = Math.floor(zz - z0), start = sj * nx + si, ziel = gj * nx + gi; if (gi >= nx || gj >= nz || si >= nx || sj >= nz) return false;      // alles muss im Ausschnitt liegen, sonst stünden dort Werte aus einer anderen Suche
  for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) { const q = j * nx + i; FREI[q] = K.bei(x0 + i + 0.5, z0 + j + 0.5, 0.05) || W && !geht(W, x0 + i + 0.5, z0 + j + 0.5) ? 0 : 1; VON[q] = -1; }
  FREI[start] = FREI[ziel] = 1; let kopf = 0, ende = 0; SCHLANGE[ende++] = start; VON[start] = start;
  while (kopf < ende && VON[ziel] < 0) { const q = SCHLANGE[kopf++], i = q % nx, j = (q - i) / nx; for (const [di, dj] of NB) { const a = i + di, c = j + dj; if (a < 0 || c < 0 || a >= nx || c >= nz) continue; const r = c * nx + a; if (VON[r] >= 0 || !FREI[r] || di && dj && (!FREI[j * nx + a] || !FREI[c * nx + i])) continue; VON[r] = q; SCHLANGE[ende++] = r; } }
  if (VON[ziel] < 0) return false;
  let q = ziel, best = -1; while (q !== start) { const i = q % nx, j = (q - i) / nx, px = q === ziel ? zx : x0 + i + 0.5, pz = q === ziel ? zz : z0 + j + 0.5; if (frei(K, W, x, z, px, pz)) { best = q; ECK.x = px; ECK.z = pz; break; } q = VON[q]; }
  if (best < 0) { q = ziel; let n = ziel; while (q !== start) { n = q; q = VON[n]; } const i = n % nx, j = (n - i) / nx; ECK.x = x0 + i + 0.5; ECK.z = z0 + j + 0.5; }      // nicht einmal das nächste Feld frei zu sehen: dorthin trotzdem
  return true;
}
function plane(sim, K, w, b, zx, zz, k) {
  if (raster(K, w.x, w.z, zx, zz, geht(sim.welt, w.x, w.z) ? sim.welt : null)) { const s = b[B.SEITE] || seite(K, k, w, ECK.x, ECK.z); if (!b[B.SEITE]) { b[B.SEITE_ZEIT] = 0; b[B.SEITE_D] = Math.hypot(zx - w.x, zz - w.z) * 100; } b[B.SEITE] = s; b[B.ECK_X] = Math.round(ECK.x * 100); b[B.ECK_Z] = Math.round(ECK.z * 100); b[B.ZIEL_X] = Math.round(zx * 10); b[B.ZIEL_Z] = Math.round(zz * 10); return; }
  if (!k) { b[B.SEITE] = 0; return; }      // nur das Gelände im Weg, und auch das Raster weiß keinen Weg: geradeaus weiter, der Fächer hilft
  let s = b[B.SEITE], x, z; if (!s) { ecke(K, w.x, w.z, zx, zz, k, 1); const l = ECK.l; x = ECK.x; z = ECK.z; ecke(K, w.x, w.z, zx, zz, k, -1); if (ECK.l < l) { s = -1; x = ECK.x; z = ECK.z; } else s = 1; b[B.SEITE_ZEIT] = 0; b[B.SEITE_D] = Math.hypot(zx - w.x, zz - w.z) * 100; } else { ecke(K, w.x, w.z, zx, zz, k, s); x = ECK.x; z = ECK.z; }
  b[B.SEITE] = s; b[B.ECK_X] = Math.round(x * 100); b[B.ECK_Z] = Math.round(z * 100); b[B.ZIEL_X] = Math.round(zx * 10); b[B.ZIEL_Z] = Math.round(zz * 10);
}
// Was steht auf dem Weg? Das Haus, in das man will, zählt nicht
const imWeg = (K, w, zx, zz, fern) => { const q = K.strahl(w.x, w.z, zx, zz); return q && fern && q === K.bei(zx, zz, 0.05) ? 0 : q; };
// Ein Schritt der Länge t auf (zx, zz) zu. true: angekommen, so nah es geht. nah: ab wann das gilt.
// Steht ein Haus oder Fels im Weg, geht man von Ecke zu Ecke, immer auf derselben Seite, bis der Blick aufs Ziel frei ist. Liegt das Ziel in einem Haus, endet der Weg an der Wand.
export function schritt(sim, w, zx, zz, t, nah = 0.7) {
  let dx = zx - w.x, dz = zz - w.z, d = Math.sqrt(dx * dx + dz * dz); const b = w.band; if (d < nah) { w.tempo = 0; if (b) b[B.SEITE] = 0; return true; }
  const K = karte(sim), fern = d > 5, g = fern ? 0 : K.bei(zx, zz, 0.05);
  if (g) {      // Das Ziel liegt in einem Haus: ans nächste Stück Wand, und zwar ganz heran
    if (nah > 0.3) nah = 0.3; if (K.abstand(g, w.x, w.z) < 0.4) { w.tempo = 0; if (b) b[B.SEITE] = 0; return true; }
    const a = K.a[g] + 0.1, c = K.b[g] + 0.1, Z = K.lage(g, zx, zz); let u = Z.u, v = Z.v; const tief = Math.abs(u) < K.a[g] * 0.75 && Math.abs(v) < K.b[g] * 0.75;
    if (a - Math.abs(u) < c - Math.abs(v)) u = u < 0 ? -a : a; else v = v < 0 ? -c : c; K.welt(g, u, v); zx = ECK.x; zz = ECK.z;
    if (tief || K.bei(zx, zz)) { const H = K.lage(g, w.x, w.z); u = H.u < -a ? -a : H.u > a ? a : H.u; v = H.v < -c ? -c : H.v > c ? c : H.v; if (u > -a && u < a && v > -c && v < c) { if (a - Math.abs(u) < c - Math.abs(v)) u = u < 0 ? -a : a; else v = v < 0 ? -c : c; } K.welt(g, u, v); zx = ECK.x; zz = ECK.z; }      // von der eigenen Seite heran
    dx = zx - w.x; dz = zz - w.z; d = Math.sqrt(dx * dx + dz * dz); if (d < nah) { w.tempo = 0; if (b) b[B.SEITE] = 0; return true; }
  }
  let tx = zx, tz = zz, k = 0, drin = 0, e = d, geprueft = false; const blick = ((sim.takt + w.id) & 7) === 0;
  if (b) {
    if (b[B.SEITE] && Math.abs(b[B.ZIEL_X] - zx * 10) + Math.abs(b[B.ZIEL_Z] - zz * 10) > 30) b[B.SEITE] = 0;      // das Ziel ist ein anderes geworden
    if (b[B.SEITE]) {
      const vor = b[B.SEITE_ZEIT] / 100, dauer = vor + Math.min(1, t / RENNEN); b[B.SEITE_ZEIT] = Math.round(dauer * 100); if (d * 100 < b[B.SEITE_D] - 150) { b[B.SEITE_ZEIT] = 0; b[B.SEITE_D] = d * 100; } else if (dauer > 240) { b[B.SEITE] = 0; w.tempo = 0; return true; }      // weiter geht es hier nicht
      const da = (b[B.ECK_X] / 100 - w.x) ** 2 + (b[B.ECK_Z] / 100 - w.z) ** 2 < 0.1, wende = dauer >= 80 && vor < 80; if (wende) b[B.SEITE] = -b[B.SEITE];
      if (da || wende || blick) { const q = imWeg(K, w, zx, zz, fern); if (!q && linie(sim.welt, w.x, w.z, zx, zz)) b[B.SEITE] = 0; else if (da || wende) plane(sim, K, w, b, zx, zz, q); }
    } else if (blick || (geprueft = true, k = K.bei(w.x + dx / d * t, w.z + dz / d * t, 0.02))) {
      drin = k ? K.bei(w.x, w.z) : 0; const q = drin ? 0 : imWeg(K, w, zx, zz, fern); if (q) { plane(sim, K, w, b, zx, zz, q); geprueft = false; } if (blick || drin) geprueft = false;
    }
    if (b[B.SEITE]) { tx = b[B.ECK_X] / 100; tz = b[B.ECK_Z] / 100; dx = tx - w.x; dz = tz - w.z; e = Math.sqrt(dx * dx + dz * dz) || 1; }
  }
  if (t > e) t = e > 0.05 ? e : 0.05; let nx = w.x + dx / e * t, nz = w.z + dz / e * t; if (!geprueft || k) { k = K.bei(nx, nz); if (k && (drin ||= K.bei(w.x, w.z))) k = 0; }      // wer drinsteht, darf hinaus
  if (k && b) {      // streift eine Wand: daran entlang
    const s = b[B.SEITE] || seite(K, k, w, nx, nz); for (let v = 0; v < 3 && k; v++) { const m = Math.max(RAND, Math.min(K.abstand(k, w.x, w.z), 0.3)); entlang(K, k, w.x, w.z, t, s, m); nx = ECK.x; nz = ECK.z; const n = K.bei(nx, nz); if (n === k) break; k = n; }
    if (!k && begehbar(sim, w, nx, nz)) { w.r = Math.atan2(nz - w.z, nx - w.x); w.tempo = Math.min(t, Math.hypot(nx - w.x, nz - w.z)); w.x = nx; w.z = nz; return false; }
    k = 1;
  }
  const a = Math.atan2(dz, dx); if (!k && begehbar(sim, w, nx, nz)) { w.x = nx; w.z = nz; w.r = a; w.tempo = t; return false; }      // meist ist der gerade Weg frei
  for (const q of FAECHER) { const x = w.x + Math.cos(a + q) * t, z = w.z + Math.sin(a + q) * t; if (!begehbar(sim, w, x, z) || !drin && K.bei(x, z)) continue; w.x = x; w.z = z; w.r = a + q; w.tempo = t; return false; }
  if (b && !b[B.SEITE] && raster(K, w.x, w.z, zx, zz, sim.welt)) { b[B.SEITE] = seite(K, 0, w, ECK.x, ECK.z); b[B.SEITE_ZEIT] = 0; b[B.SEITE_D] = d * 100; b[B.ECK_X] = Math.round(ECK.x * 100); b[B.ECK_Z] = Math.round(ECK.z * 100); b[B.ZIEL_X] = Math.round(zx * 10); b[B.ZIEL_Z] = Math.round(zz * 10); w.tempo = 0; return false; }      // eingeklemmt zwischen Fels und Hang: einmal mit Blick aufs Gelände planen
  w.tempo = 0; return true;
}
// Für Tiere, die ihren Weg selbst wählen: Darf w nach (x, z)? Liegt dort ein Haus oder ein Fels, geht es an dessen Wand entlang weiter, auf der Seite, zu der es ohnehin schaut.
// Aus einem Hindernis heraus (ein Neubau über der Weide) darf jeder Schritt, der nicht tiefer hineinführt. luft: wie viel breiter als ein Mensch. Ergebnis in WEG, false: versperrt
export { WEG };
export function vorbei(sim, w, x, z, luft = 0) {
  WEG.x = x; WEG.z = z; const K = karte(sim); let k = K.bei(x, z, luft); if (!k) return true;
  const t = Math.hypot(x - w.x, z - w.z); if (t < 1e-4) return false; const s = seite(K, k, w, x, z), alt = K.tiefe(k, w.x, w.z, luft);
  if (alt > 0) {      // schon im Abstand, den es braucht: nicht tiefer hinein, aber an der Wand entlang darf es
    const L = K.lage(k, w.x, w.z), pu = K.a[k] - Math.abs(L.u), pv = K.b[k] - Math.abs(L.v);      // steckt es ganz drin (geschlüpft, angespült), dann zur nächsten Wand hinaus, wohin es auch schaut
    if (pu > 0 && pv > 0) { const c = K.c[k], sn = K.s[k]; let q; if (pu < pv) { q = Math.min(t, pu + RAND) * (L.u < 0 ? -1 : 1); WEG.x = w.x + q * c; WEG.z = w.z - q * sn; } else { q = Math.min(t, pv + RAND) * (L.v < 0 ? -1 : 1); WEG.x = w.x + q * sn; WEG.z = w.z + q * c; } return true; }
    if (K.tiefe(k, x, z, luft) <= alt + 1e-9) return true; entlang(K, k, w.x, w.z, t, s, luft - alt); if (K.tiefe(k, ECK.x, ECK.z, luft) <= alt + 1e-6 && !K.bei(ECK.x, ECK.z, 0)) { WEG.x = ECK.x; WEG.z = ECK.z; return true; } return false;
  }
  for (let v = 0; v < 3; v++) { entlang(K, k, w.x, w.z, t, s, luft + Math.max(RAND, Math.min(K.abstand(k, w.x, w.z) - luft, 0.3))); const n = K.bei(ECK.x, ECK.z, luft); if (!n) { WEG.x = ECK.x; WEG.z = ECK.z; return true; } if (n === k) return false; k = n; if (K.tiefe(k, w.x, w.z, luft) > 0) return false; }
  return false;
}
