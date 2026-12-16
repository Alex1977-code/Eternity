// Feldfrüchte aus einzelnen Halmen, Blättern und Ähren statt aus Kegeln und Quadern. Je Feld ein einziges Netz mit wenigen Tausend Dreiecken,
// die Farbe läuft je Punkt von der dunklen Wurzel zur hellen Spitze. Aus der Ferne genügt je Reihe ein gezackter Kamm.
import * as THREE from 'three';
import { teil, DETAIL, M } from './formen.js';
import { fbm } from '../sim/zufall.js';

const { sin, cos, PI, hypot, max, min, abs } = Math, TAU = PI * 2, C = new THREE.Color();
const z01 = (a, b = 0) => { const s = sin(a * 127.1 + b * 311.7 + 4.7) * 43758.5453; return s - Math.floor(s); };
const farbe = (f) => { C.set(f); return [C.r, C.g, C.b]; };
export const WIEGT = 4;      // weht: wiegt sich mit der Höhe im Wind (formen.js)

// Sammelt Dreiecke: Ort, Normale, Farbe je Punkt
class Strauss {
  constructor() { this.p = []; this.n = []; this.c = []; this.i = []; }
  punkt(x, y, z, nx, ny, nz, f, h) { const l = hypot(nx, ny, nz) || 1; this.p.push(x, y, z); this.n.push(nx / l, ny / l, nz / l); this.c.push(f[0] * h, f[1] * h, f[2] * h); return this.p.length / 3 - 1; }
  // Blatt: wächst bei (x, y, z) in Richtung a, steigt um h, neigt sich um weit nach außen und hängt am Ende um hang. glieder: wie oft es knickt
  blatt(x, y, z, a, h, weit, b, f, { hang = 0, glieder = 2, bauch = 0.5, unten = 0.45, oben = 1.15 } = {}) {
    const ca = cos(a), sa = sin(a); let v = -1, w = -1; for (let k = 0; k <= glieder; k++) {
      const t = k / glieder, d = weit * t * t * 0.4 + weit * t * 0.6, hh = h * t - hang * t * t * t, br = k === glieder ? 0 : b * (bauch ? sin(PI * min(1, 0.18 + t * (1 - bauch * 0.4))) : 1 - t * 0.7), px = x + ca * d, pz = z + sa * d, hell = unten + (oben - unten) * t, N = [ca * 0.45, 1, sa * 0.45];
      if (!br) { const s = this.punkt(px, y + hh, pz, ...N, f, hell); this.i.push(v, w, s); return; } const l = this.punkt(px - sa * br, y + hh, pz + ca * br, ...N, f, hell), r = this.punkt(px + sa * br, y + hh, pz - ca * br, ...N, f, hell); if (v >= 0) this.i.push(v, w, r, v, r, l); v = l; w = r; }
  }
  // Schlanke Spindel: Ähre, Blütenstand, Kolben. Läuft von (x, y, z) in Richtung (dx, dy, dz)
  spindel(x, y, z, dx, dy, dz, r, f, n = 4, hell = 1.1) {
    const a = this.punkt(x, y, z, 0, -0.2, 0, f, hell * 0.75), e = this.punkt(x + dx, y + dy, z + dz, 0, 1, 0, f, hell * 1.15), m = []; for (let k = 0; k < n; k++) { const w = k / n * TAU, c = cos(w), s = sin(w); m.push(this.punkt(x + dx * 0.4 + c * r, y + dy * 0.4, z + dz * 0.4 + s * r, c, 0.5, s, f, hell)); } for (let k = 0; k < n; k++) { const b = m[k], d = m[(k + 1) % n]; this.i.push(a, b, d, e, d, b); }
  }
  // Rundes: Kohlkopf, Traube
  knolle(x, y, z, r, f, hell = 1, hoch = 1) { const g = new THREE.IcosahedronGeometry(1, 0), q = g.attributes.position, j = this.p.length / 3; for (let k = 0; k < q.count; k++) { const a = q.getX(k), b = q.getY(k), c = q.getZ(k); this.punkt(x + a * r, y + b * r * hoch, z + c * r, a, b + 0.2, c, f, hell * (0.75 + 0.35 * b)); this.i.push(j + k); } }
  // Kamm mit unruhiger Krone: Masse hinter den einzelnen Blättern, in der Ferne die ganze Reihe
  kamm(z, i, h, b, F, G, unten = 0.03, n = 9) { let alt = null; for (let k = 0; k <= n; k++) { const x = -1.3 + k * 2.6 / n, s = z01(i, k), hh = unten + (h - unten) * (0.72 + 0.4 * s), q = z + (z01(k, i) - 0.5) * 0.05, neu = [this.punkt(x, unten, q - b, 0, 0.5, -1, F, 0.5), this.punkt(x, hh, q, 0, 1, 0, G, 0.95 + 0.2 * s), this.punkt(x, unten, q + b, 0, 0.5, 1, F, 0.6)]; if (alt) this.i.push(alt[0], alt[1], neu[0], neu[0], alt[1], neu[1], alt[1], alt[2], neu[1], neu[1], alt[2], neu[2]); alt = neu; } }
  fertig(m = M.blatt, weht = WIEGT) { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(this.p), 3)); g.setAttribute('normal', new THREE.BufferAttribute(new Float32Array(this.n), 3)); g.setAttribute('toenung', new THREE.BufferAttribute(new Float32Array(this.c), 3)); g.setIndex(this.i); return teil(g, '#ffffff', { m, weht, fest: true }); }
}
const dicht = () => (DETAIL.k < 0.6 ? 0.5 : DETAIL.k < 0.9 ? 0.75 : 1), jede = (zahl, fn) => { const n = max(3, Math.round(zahl * dicht())); for (let k = 0; k < n; k++) fn(k, n, -1.27 + (k + 0.5) * 2.54 / n); };
// Krume mit Furchen, die am Rand in den Boden taucht. reihen: Abstand der Dämme
export function krume(f = '#4a3322', abstand = 0.31, hoch = 0.05) {
  const nx = DETAIL.fern ? 4 : DETAIL.k < 0.9 ? 7 : 10, nz = DETAIL.fern ? 19 : 37, g = new THREE.PlaneGeometry(3.06, 3.06, nx, nz).rotateX(-PI / 2), p = g.attributes.position, c = new Float32Array(p.count * 3), F = farbe(f);
  for (let i = 0; i < p.count; i++) { const x = p.getX(i), z = p.getZ(i), rand = max(abs(x), abs(z)), d = cos((z + 1.25) / abstand * TAU), r = fbm(x * 2.3 + 9, z * 2.3, 5, 3); p.setXYZ(i, x + (r - 0.5) * 0.1, rand > 1.5 ? -0.16 : 0.055 + d * hoch + (r - 0.5) * 0.05, z + (fbm(x * 1.7, z * 1.7 + 9, 6, 2) - 0.5) * 0.08); const h = (0.72 + 0.34 * d) * (0.75 + 0.5 * r) * (rand > 1.5 ? 0.8 : 1); for (let k = 0; k < 3; k++) c[i * 3 + k] = F[k] * h; }
  g.computeVertexNormals(); g.deleteAttribute('uv'); g.setAttribute('toenung', new THREE.BufferAttribute(c, 3)); return teil(g, '#ffffff', { m: M.krume, fest: true });
}
// Ferne Fassung: je Reihe ein Kamm mit unruhiger Krone
export function kamm(zeilen, h, b, f, spitze = f) {
  const S = new Strauss(), F = farbe(f), G = farbe(spitze); zeilen.forEach((z, i) => S.kamm(z, i, h, b, F, G)); return S.fertig(M.blatt, 0);
}
const reihen = (n, je, von = -1.25) => Array.from({ length: n }, (_, i) => von + i * je);

export const weizen = (f = '#b8934a', g = '#8f8a3c') => { const Z = reihen(9, 0.31); if (DETAIL.fern) return [krume('#6b5233'), kamm(Z, 0.42, 0.13, '#8d7436', '#c6a45a')];
  const S = new Strauss(), A = farbe(f), B = farbe(g), E = farbe('#d0ac62'), U = farbe('#7d6630'); Z.forEach((z, i) => { S.kamm(z, i, 0.19, 0.075, U, farbe('#8a6e38')); jede(22, (k, n, x) => { const s = z01(i, k), t = z01(k, i + 9), px = x + (s - 0.5) * 0.06, pz = z + (t - 0.5) * 0.09, w = s * TAU, kl = s > 0.8 ? B : A; for (let q = 0; q < 4; q++) S.blatt(px, 0.05, pz, w + q * 1.7, 0.27 + 0.1 * z01(q, k + i), 0.07 + 0.05 * t, 0.016, kl, { glieder: 2, hang: 0.03, bauch: 0.2 }); for (let q = 0; q < 2; q++) { const a = w + q * 2.6, h = 0.33 + 0.07 * z01(k + q, i), l = 0.035 + 0.03 * t; S.blatt(px, 0.05, pz, a, h, l, 0.007, kl, { glieder: 1, bauch: 0, oben: 0.95 }); S.spindel(px + cos(a) * l * 0.9, 0.04 + h, pz + sin(a) * l * 0.9, cos(a) * 0.05, 0.095, sin(a) * 0.05, 0.017, E, 3, 0.95 + 0.25 * t); } }); }); return [krume('#5d4530', 0.31, 0.03), S.fertig()]; };
export const kohl = () => { const Z = reihen(8, 0.35, -1.22); if (DETAIL.fern) return [krume(), kamm(Z, 0.2, 0.13, '#3e5a2c', '#6d8f4e')];
  const S = new Strauss(), A = [farbe('#52753c'), farbe('#6a8a58'), farbe('#466a3a')], K = farbe('#6d9150'); Z.forEach((z, i) => jede(9, (k, n, x) => { const s = z01(i, k), g = 1.12 + 0.35 * s, f = A[(i + k) % 3]; for (let q = 0; q < 8; q++) { const innen = q > 4; S.blatt(x, 0.07, z, q * 2.4 + s * 6, (innen ? 0.13 : 0.085) * g, (innen ? 0.07 : 0.15) * g, 0.058 * g, f, { glieder: 2, hang: innen ? 0 : 0.035, bauch: 0.75, unten: 0.35, oben: 1.0 }); } S.knolle(x, 0.11, z, 0.062 * g, K, 1, 0.85); })); return [krume('#46301f', 0.35), S.fertig(M.blatt, 0)]; };
export const mais = () => { const Z = reihen(5, 0.6, -1.2); if (DETAIL.fern) return [krume(), kamm(Z, 0.82, 0.16, '#3f5a22', '#8a9a48')];
  const S = new Strauss(), A = farbe('#4f7326'), H = farbe('#7d8c3e'), T = farbe('#c9ae6a'), O = farbe('#d9b23a'); Z.forEach((z, i) => jede(13, (k, n, x) => { const s = z01(i, k), g = 0.85 + 0.3 * s, w = s * TAU, pz = z + (z01(k, i) - 0.5) * 0.06; S.blatt(x, 0.03, pz, w, 0.72 * g, 0.02, 0.013, H, { glieder: 1, bauch: 0 }); S.blatt(x, 0.03, pz, w + 1.57, 0.72 * g, 0.02, 0.013, H, { glieder: 1, bauch: 0 }); for (let q = 0; q < 7; q++) S.blatt(x, (0.1 + q * 0.083) * g, pz, w + q * 2.75, 0.16 * g, 0.2 * g, 0.021, A, { glieder: 3, hang: 0.17 * g, bauch: 0.35, unten: 0.6 }); for (let q = 0; q < 3; q++) S.blatt(x, 0.7 * g, pz, w + q * 2.1, 0.13, 0.05, 0.008, T, { glieder: 1, bauch: 0, unten: 0.9 }); if (k % 2) S.spindel(x + cos(w) * 0.02, 0.36 * g, pz + sin(w) * 0.02, cos(w) * 0.06, 0.13, sin(w) * 0.06, 0.022, O, 4); })); return [krume('#4a3322', 0.6, 0.04), S.fertig()]; };
// Reben am Drahtspalier: knorriger Stamm, Laubwand aus einzelnen Blättern, darunter Trauben
export const reben = (pfahl) => { const Z = reihen(5, 0.6, -1.2); if (DETAIL.fern) return [krume('#5d4530', 0.6), kamm(Z, 0.62, 0.1, '#35501f', '#66803a')];
  const S = new Strauss(), L = [farbe('#4d6b27'), farbe('#5f7d30'), farbe('#3d5a22'), farbe('#7d7a2e')], St = farbe('#4a3524'), T = farbe('#3c1a3a'), T2 = farbe('#8f9a3c'), U = farbe('#22350f'), V = farbe('#3f5a20'); Z.forEach((z, i) => { S.kamm(z, i, 0.6, 0.075, U, V, 0.25); jede(6, (k, n, x) => { for (let q = 0; q < 2; q++) S.blatt(x, 0.02, z, q * 1.6 + i, 0.34, 0.03, 0.016, St, { glieder: 2, bauch: 0, unten: 0.8, oben: 0.9 }); });
    jede(118, (k, n, x) => { const a = z01(i, k), b = z01(k, i + 3), c = z01(k + 5, i), seite = b > 0.5 ? 1 : -1, y = 0.27 + a * 0.36; S.blatt(x + (c - 0.5) * 0.06, y, z + seite * 0.03, (seite > 0 ? PI / 2 : -PI / 2) + (c - 0.5) * 2.2, 0.035 - 0.02 * a, 0.10 + 0.04 * c, 0.050 + 0.016 * a, L[k * 7 % 4], { glieder: 2, hang: 0.05, bauch: 0.8, unten: 0.45 + a * 0.25, oben: 0.9 }); });
    jede(9, (k, n, x) => { const s = z01(i + 2, k), q = k % 2 ? 1 : -1; for (let e = 0; e < 3; e++) S.knolle(x + (z01(k, e) - 0.5) * 0.03, 0.3 - e * 0.028 + s * 0.06, z + q * 0.065, 0.022 - e * 0.004, i % 2 ? T : T2, 1.2); }); }); return [krume('#5d4530', 0.6, 0.035), S.fertig(M.blatt, 0), Z.map((z) => [pfahl(-1.3, z), pfahl(0, z), pfahl(1.3, z)])]; };
export const lavendel = () => { const Z = reihen(7, 0.41, -1.23); if (DETAIL.fern) return [krume('#75624a', 0.41), kamm(Z, 0.3, 0.16, '#5f6a4a', '#6b5a96')];
  const S = new Strauss(), G = farbe('#7c8a62'), V = [farbe('#6a55a0'), farbe('#7f68b4'), farbe('#57478c')], U = farbe('#4d5a3a'); Z.forEach((z, i) => { S.kamm(z, i, 0.11, 0.12, farbe('#4a4a30'), farbe('#57583c')); jede(10, (k, n, x) => { const s = z01(i, k), px = x + (s - 0.5) * 0.05; for (let q = 0; q < 9; q++) { const a = q * 2.4 + s * 6, d = 0.35 + 0.65 * z01(q, k + i), h = 0.2 + 0.08 * z01(k, q) - d * 0.05, w = 0.05 + 0.12 * d; S.blatt(px, 0.05, z, a, h, w, 0.012, G, { glieder: 1, bauch: 0.2 }); S.spindel(px + cos(a) * w * 0.9, 0.04 + h * 0.92, z + sin(a) * w * 0.9, cos(a) * 0.035 * d, 0.085, sin(a) * 0.035 * d, 0.021, V[(q + k) % 3], 3, 1.0 + 0.5 * s); } }); }); return [krume('#7d6a50', 0.41, 0.03), S.fertig()]; };
export const reis = () => { const Z = reihen(8, 0.34, -1.2); if (DETAIL.fern) return kamm(Z, 0.28, 0.07, '#5d7d34', '#9dba58'); const S = new Strauss(), A = farbe('#86a844'); Z.forEach((z, i) => jede(15, (k, n, x) => { const s = z01(i, k); for (let q = 0; q < 5; q++) S.blatt(x + (s - 0.5) * 0.05, 0.08, z, q * 1.3 + s * 6, 0.17 + 0.08 * z01(q, k), 0.06, 0.011, A, { glieder: 2, hang: 0.02, bauch: 0.2, unten: 0.6 }); })); return S.fertig(); };
