// Gehen zwischen Häusern. Jedes feste Gebäude ist ein Kreis aus seinem Platzbedarf (PLATZ in grundriss.js), niemand geht hindurch oder bleibt darin stehen.
// Äcker, Weiden, Märkte, Parks, Tempel, Arenen und Häfen bleiben offen: Dort gehört man hin. Kein sim.z.
import { PLATZ } from './grundriss.js';
import { B } from './beziehungen.js';

const OFFEN = new Set(['feld', 'vieh', 'tempel', 'markt', 'park', 'arena', 'hafen', 'startrampe', 'feuer', 'denkmal']);
export const fest = (b) => !OFFEN.has(b.typ);
// Ein Raster über die Insel, eine Einheit je Zelle, bis zu fünf Kreise je Zelle. Es entsteht neu, wenn sich am Ort etwas geändert hat
const N = 204, M = N / 2, JE = 5, KARTE = new WeakMap(), RAND = 0.06, WEIT = 12;
class Karte {
  constructor() { this.g = new Int16Array(N * N * JE); this.voll = []; this.x = new Float64Array(256); this.z = new Float64Array(256); this.r = new Float64Array(256); this.zahl = 1; this.haus = new Map(); this.version = -1; this.n = -1; this.takt = -1; this.bau = 0; }      // bau zählt, wie oft neu gebaut wurde
  baue(sim) {
    this.bau++;
    for (let i = 0; i < this.voll.length; i++) this.g[this.voll[i]] = 0; this.voll.length = 0; this.zahl = 1; this.haus.clear();      // Nummer 0 heißt: frei. Nur leeren, was belegt war
    let n = 1; for (const v of sim.voelker) n += v.haeuser.length; if (n > this.x.length) { this.x = new Float64Array(n * 2); this.z = new Float64Array(n * 2); this.r = new Float64Array(n * 2); }
    for (const v of sim.voelker) for (const b of v.haeuser) { if (!fest(b)) continue; const r = PLATZ[b.typ] ?? 1.5, k = this.zahl++; this.x[k] = b.x; this.z[k] = b.z; this.r[k] = r; this.haus.set(b.id, b);
      const i0 = Math.max(0, Math.floor(b.x - r + M)), i1 = Math.min(N - 1, Math.floor(b.x + r + M)), j0 = Math.max(0, Math.floor(b.z - r + M)), j1 = Math.min(N - 1, Math.floor(b.z + r + M));
      for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) { const p = (j * N + i) * JE; for (let q = 0; q < JE; q++) if (!this.g[p + q]) { this.g[p + q] = k; this.voll.push(p + q); break; } } }
  }
  // Nummer des Gebäudes, in dem der Punkt liegt, sonst 0
  bei(x, z, luft = 0) {
    const i = x + M | 0, j = z + M | 0; if (i < 0 || j < 0 || i >= N || j >= N) return 0; const g = this.g, p = (j * N + i) * JE; let k = g[p]; if (k === 0) return 0;
    for (let q = 0; ;) { const dx = x - this.x[k], dz = z - this.z[k], r = this.r[k] + luft; if (dx * dx + dz * dz < r * r) return k; if (++q === JE || (k = g[p + q]) === 0) return 0; }
  }
  // Das erste Gebäude auf der Strecke von (x, z) nach (zx, zz), höchstens WEIT voraus, sonst 0. ohne: zählt nicht mit
  strahl(x, z, zx, zz, ohne = 0) {
    const dx = zx - x, dz = zz - z, d = Math.hypot(dx, dz); if (d < 0.01) return 0; const ux = dx / d, uz = dz / d, L = d > WEIT ? WEIT : d, g = this.g; let best = 0, bt = 1e9, zuletzt = -1;
    for (let s = 0; s < L + 0.6; s += 0.6) {
      const l = s > L ? L : s, i = x + ux * l + M | 0, j = z + uz * l + M | 0; if (i < 0 || j < 0 || i >= N || j >= N) break; if (bt < l - 1.5) break; const p = (j * N + i) * JE; if (p === zuletzt) continue; zuletzt = p;
      for (let q = 0; q < JE; q++) { const k = g[p + q]; if (k === 0) break; if (k === ohne) continue; const cx = this.x[k] - x, cz = this.z[k] - z, t = cx * ux + cz * uz; if (t <= 0 || t >= bt) continue; const n = cx * uz - cz * ux, r = this.r[k] + 0.02; if (n * n < r * r && t - Math.sqrt(r * r - n * n) < d) { bt = t; best = k; } }
    } return best;
  }
}
let letzteSim = null, letzte = null;      // fast immer fragt dieselbe Welt
export function karte(sim) {
  if (sim === letzteSim && letzte.takt === sim.takt && letzte.version === sim.gebaeudeVersion) return letzte;
  let k = KARTE.get(sim); if (!k) KARTE.set(sim, k = new Karte()); letzteSim = sim; letzte = k; if (k.takt === sim.takt && k.version === sim.gebaeudeVersion) return k; k.takt = sim.takt;
  let n = 0; for (const v of sim.voelker) n += v.haeuser.length; if (k.version !== sim.gebaeudeVersion || k.n !== n) { k.version = sim.gebaeudeVersion; k.n = n; k.baue(sim); } return k;
}
// Wer auf einmal in einer Wand steht (ein Neubau, ein Stoß, eine Geburt), tritt heraus. true: stand drin
export function tritHeraus(sim, w, t = 0.3) {
  const K = karte(sim), k = K.bei(w.x, w.z); if (!k) return false; let dx = w.x - K.x[k], dz = w.z - K.z[k], d = Math.hypot(dx, dz); if (d < 0.01) { dx = Math.cos(w.id); dz = Math.sin(w.id); d = 1; }
  const s = Math.min(t, K.r[k] + RAND - d), x = w.x + dx / d * s, z = w.z + dz / d * s; if (sim.welt.h(x, z) - sim.welt.meer < -0.35 || !sim.welt.drin(x, z)) return true; w.x = x; w.z = z; return true;
}
function begehbar(sim, w, x, z) { const W = sim.welt, h = W.h(x, z) - W.meer; if (h > -0.35 && h < 15) return W.drin(x, z); const hier = W.h(w.x, w.z) - W.meer; return hier < -0.35 && h > hier && W.drin(x, z); }      // wer im Wasser steht, darf nach oben heraus
const FAECHER = [0, 0.7, -0.7, 1.4, -1.4, 2.2, -2.2], ECK = { x: 0, z: 0, l: 0 };
// Wie ein gespannter Faden: Auf der Seite s am Haus k vorbei, und wenn das nächste in der Reihe auch im Weg steht, an dem vorbei. Ergebnis in ECK, l: geschätzter Weg
function ecke(K, x, z, zx, zz, k, s) {
  let l = 0; for (let v = 0; v < 14 && k; v++) {
    const cx = K.x[k] - x, cz = K.z[k] - z, d = Math.hypot(cx, cz), R = K.r[k] + RAND * 2; l = k;
    if (d < R + 0.05) { const p = Math.atan2(-cz, -cx) + s * 0.7; ECK.x = K.x[k] + Math.cos(p) * R; ECK.z = K.z[k] + Math.sin(p) * R; }      // steht schon an der Wand: ein Stück um sie herum
    else { const p = Math.atan2(cz, cx) - s * Math.asin(R / d), t = Math.sqrt(d * d - R * R); ECK.x = x + Math.cos(p) * t; ECK.z = z + Math.sin(p) * t; }
    k = K.strahl(x, z, ECK.x, ECK.z, l);
  }
  ECK.l = Math.hypot(ECK.x - x, ECK.z - z) + Math.hypot(zx - ECK.x, zz - ECK.z); return ECK;
}
function plane(sim, K, w, b, zx, zz, k) {
  let s = b[B.SEITE], x, z; if (!s) { ecke(K, w.x, w.z, zx, zz, k, 1); const l = ECK.l; x = ECK.x; z = ECK.z; ecke(K, w.x, w.z, zx, zz, k, -1); if (ECK.l < l) { s = -1; x = ECK.x; z = ECK.z; } else s = 1; b[B.SEITE_AB] = sim.takt; b[B.SEITE_D] = Math.hypot(zx - w.x, zz - w.z) * 100; } else { ecke(K, w.x, w.z, zx, zz, k, s); x = ECK.x; z = ECK.z; }
  b[B.SEITE] = s; b[B.ECK_X] = Math.round(x * 100); b[B.ECK_Z] = Math.round(z * 100); b[B.ZIEL_X] = Math.round(zx * 10); b[B.ZIEL_Z] = Math.round(zz * 10);
}
// Was steht auf dem Weg? Das Haus, in das man will, zählt nicht
const imWeg = (K, w, zx, zz, fern) => { const q = K.strahl(w.x, w.z, zx, zz); return q && fern && q === K.bei(zx, zz, 0.05) ? 0 : q; };
// Ein Schritt der Länge t auf (zx, zz) zu. true: angekommen, so nah es geht. nah: ab wann das gilt.
// Steht ein Haus im Weg, geht man von Hausecke zu Hausecke, immer auf derselben Seite, bis der Blick aufs Ziel frei ist. Liegt das Ziel in einem Haus, endet der Weg an der Wand.
export function schritt(sim, w, zx, zz, t, nah = 0.7) {
  let dx = zx - w.x, dz = zz - w.z, d = Math.sqrt(dx * dx + dz * dz); const b = w.band; if (d < nah) { w.tempo = 0; if (b) b[B.SEITE] = 0; return true; }
  const K = karte(sim), fern = d > 5, g = fern ? 0 : K.bei(zx, zz, 0.05);
  if (g) {      // Das Ziel liegt in einem Haus: ans nächste Stück Wand, und zwar ganz heran
    if (nah > 0.3) nah = 0.3; const hx = w.x - K.x[g], hz = w.z - K.z[g], h = Math.sqrt(hx * hx + hz * hz) || 1, R = K.r[g] + 0.1; if (h < R + 0.3) { w.tempo = 0; if (b) b[B.SEITE] = 0; return true; }
    const ex = zx - K.x[g], ez = zz - K.z[g], e = Math.sqrt(ex * ex + ez * ez); zx = K.x[g] + ex / e * R; zz = K.z[g] + ez / e * R;
    if (e < R * 0.75 || K.bei(zx, zz)) { zx = K.x[g] + hx / h * R; zz = K.z[g] + hz / h * R; }
    dx = zx - w.x; dz = zz - w.z; d = Math.sqrt(dx * dx + dz * dz); if (d < nah) { w.tempo = 0; if (b) b[B.SEITE] = 0; return true; }
  }
  let tx = zx, tz = zz, k = 0, drin = 0, e = d, geprueft = false; const blick = ((sim.takt + w.id) & 7) === 0;
  if (b) {
    if (b[B.SEITE] && Math.abs(b[B.ZIEL_X] - zx * 10) + Math.abs(b[B.ZIEL_Z] - zz * 10) > 30) b[B.SEITE] = 0;      // das Ziel ist ein anderes geworden
    if (b[B.SEITE]) {
      const dauer = sim.takt - b[B.SEITE_AB]; if (d * 100 < b[B.SEITE_D] - 150) { b[B.SEITE_AB] = sim.takt; b[B.SEITE_D] = d * 100; } else if (dauer > 240) { b[B.SEITE] = 0; w.tempo = 0; return true; }      // weiter geht es hier nicht
      const da = (b[B.ECK_X] / 100 - w.x) ** 2 + (b[B.ECK_Z] / 100 - w.z) ** 2 < 0.1; if (dauer === 80) b[B.SEITE] = -b[B.SEITE];
      if (da || dauer === 80 || blick) { const q = imWeg(K, w, zx, zz, fern); if (!q) b[B.SEITE] = 0; else if (da || dauer === 80) plane(sim, K, w, b, zx, zz, q); }
    } else if (blick || (geprueft = true, k = K.bei(w.x + dx / d * t, w.z + dz / d * t, 0.02))) {
      drin = k ? K.bei(w.x, w.z) : 0; const q = drin ? 0 : imWeg(K, w, zx, zz, fern); if (q) { plane(sim, K, w, b, zx, zz, q); geprueft = false; } if (blick || drin) geprueft = false;
    }
    if (b[B.SEITE]) { tx = b[B.ECK_X] / 100; tz = b[B.ECK_Z] / 100; dx = tx - w.x; dz = tz - w.z; e = Math.sqrt(dx * dx + dz * dz) || 1; }
  }
  if (t > e) t = e > 0.05 ? e : 0.05; let nx = w.x + dx / e * t, nz = w.z + dz / e * t; if (!geprueft || k) { k = K.bei(nx, nz); if (k && (drin ||= K.bei(w.x, w.z))) k = 0; }      // wer drinsteht, darf hinaus
  if (k && b) {      // streift eine Wand: daran entlang
    const s = b[B.SEITE] || 1; for (let v = 0; v < 3 && k; v++) { const cx = w.x - K.x[k], cz = w.z - K.z[k], R = Math.max(K.r[k] + RAND, Math.min(Math.sqrt(cx * cx + cz * cz), K.r[k] + 0.3)), p = Math.atan2(cz, cx) + s * t / R; nx = K.x[k] + Math.cos(p) * R; nz = K.z[k] + Math.sin(p) * R; const n = K.bei(nx, nz); if (n === k) break; k = n; }
    if (!k && begehbar(sim, w, nx, nz)) { w.r = Math.atan2(nz - w.z, nx - w.x); w.tempo = Math.min(t, Math.hypot(nx - w.x, nz - w.z)); w.x = nx; w.z = nz; return false; }
    k = 1;
  }
  const a = Math.atan2(dz, dx); if (!k && begehbar(sim, w, nx, nz)) { w.x = nx; w.z = nz; w.r = a; w.tempo = t; return false; }      // meist ist der gerade Weg frei
  for (const q of FAECHER) { const x = w.x + Math.cos(a + q) * t, z = w.z + Math.sin(a + q) * t; if (!begehbar(sim, w, x, z) || !drin && K.bei(x, z)) continue; w.x = x; w.z = z; w.r = a + q; w.tempo = t; return false; }
  w.tempo = 0; return true;
}
