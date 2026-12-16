// Organische Körper: Muskeln und Knochen als weich verschmolzene Volumen, daraus ein glattes Netz.
// Jeder Punkt kennt bis zu zwei Gelenke (Hüfte/Knie, Schulter/Ellbogen), die der Shader bewegt.
import * as THREE from 'three';

// t = { a, b, r, r2, f (Farbe), ton (wie stark die Instanzfarbe wirkt), haut (Hautton), k (Weichheit), s (Stauchung x,y,z), g1, g2 }
// g = [Drehpunkt y, z, Ausschlag, Phase]
function abstand(t, x, y, z) {
  const s = t.s; let px = x - t.a[0], py = y - t.a[1], pz = z - t.a[2], bx = t.b[0] - t.a[0], by = t.b[1] - t.a[1], bz = t.b[2] - t.a[2], m = 1;
  if (s) { px /= s[0]; py /= s[1]; pz /= s[2]; bx /= s[0]; by /= s[1]; bz /= s[2]; m = Math.min(s[0], s[1], s[2]); }
  const bb = bx * bx + by * by + bz * bz, h = bb ? Math.max(0, Math.min(1, (px * bx + py * by + pz * bz) / bb)) : 0;
  return (Math.hypot(px - bx * h, py - by * h, pz - bz * h) - (t.r + (t.r2 - t.r) * h)) * m;
}
function feld(teile, x, y, z) {
  let d = 1e9;
  for (const t of teile) {
    const e = abstand(t, x, y, z), k = t.k;
    if (e > d + k) continue;
    const h = Math.max(k - Math.abs(d - e), 0) / k;
    d = Math.min(d, e) - h * h * k * 0.25;
  }
  return d;
}

const F = new THREE.Color();
export function netzAus(roh, zelle) {
  const teile = roh.map((t) => ({ b: t.a, r2: t.r, k: 0.05, f: '#ffffff', ton: 0, haut: 0, ...t }));
  for (const t of teile) { F.set(t.f); t.rgb = [F.r, F.g, F.b]; }
  const lo = [1e9, 1e9, 1e9], hi = [-1e9, -1e9, -1e9];
  for (const t of teile) for (const p of [t.a, t.b]) for (let i = 0; i < 3; i++) { const r = Math.max(t.r, t.r2) * (t.s ? t.s[i] : 1) + zelle * 2.5; lo[i] = Math.min(lo[i], p[i] - r); hi[i] = Math.max(hi[i], p[i] + r); }
  const n = [0, 1, 2].map((i) => Math.ceil((hi[i] - lo[i]) / zelle) + 1), [nx, ny, nz] = n;
  const W = new Float32Array(nx * ny * nz), ix = (i, j, k) => (k * ny + j) * nx + i;
  for (let k = 0; k < nz; k++) for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) W[ix(i, j, k)] = feld(teile, lo[0] + i * zelle, lo[1] + j * zelle, lo[2] + k * zelle);
  // Surface Nets: ein Punkt je geschnittener Zelle
  const punkt = new Int32Array(nx * ny * nz).fill(-1), P = [], idx = [];
  for (let k = 0; k < nz - 1; k++) for (let j = 0; j < ny - 1; j++) for (let i = 0; i < nx - 1; i++) {
    let sx = 0, sy = 0, sz = 0, m = 0;
    for (let e = 0; e < 12; e++) {
      const ach = e >> 2, u = e & 1, v = (e >> 1) & 1;
      const a = ach === 0 ? [0, u, v] : ach === 1 ? [u, 0, v] : [u, v, 0], b = a.slice(); b[ach] = 1;
      const wa = W[ix(i + a[0], j + a[1], k + a[2])], wb = W[ix(i + b[0], j + b[1], k + b[2])];
      if ((wa < 0) === (wb < 0)) continue;
      const t = wa / (wa - wb); sx += a[0] + (b[0] - a[0]) * t; sy += a[1] + (b[1] - a[1]) * t; sz += a[2] + (b[2] - a[2]) * t; m++;
    }
    if (!m) continue;
    punkt[ix(i, j, k)] = P.length / 3;
    P.push(lo[0] + (i + sx / m) * zelle, lo[1] + (j + sy / m) * zelle, lo[2] + (k + sz / m) * zelle);
  }
  const viereck = (a, b, c, d, um) => { if (um) idx.push(a, b, c, a, c, d); else idx.push(a, c, b, a, d, c); };
  for (let k = 1; k < nz - 1; k++) for (let j = 1; j < ny - 1; j++) for (let i = 1; i < nx - 1; i++) {
    const w = W[ix(i, j, k)] < 0;
    if (w !== W[ix(i + 1, j, k)] < 0) viereck(punkt[ix(i, j - 1, k - 1)], punkt[ix(i, j, k - 1)], punkt[ix(i, j, k)], punkt[ix(i, j - 1, k)], w);
    if (w !== W[ix(i, j + 1, k)] < 0) viereck(punkt[ix(i - 1, j, k - 1)], punkt[ix(i - 1, j, k)], punkt[ix(i, j, k)], punkt[ix(i, j, k - 1)], w);
    if (w !== W[ix(i, j, k + 1)] < 0) viereck(punkt[ix(i - 1, j - 1, k)], punkt[ix(i, j - 1, k)], punkt[ix(i, j, k)], punkt[ix(i - 1, j, k)], w);
  }
  const N = P.length / 3, nor = new Float32Array(N * 3), col = new Float32Array(N * 3), art = new Float32Array(N * 3), g1 = new Float32Array(N * 4), g2 = new Float32Array(N * 4), e = zelle * 0.5;
  for (let q = 0; q < N; q++) {
    const x = P[q * 3], y = P[q * 3 + 1], z = P[q * 3 + 2];
    let gx = feld(teile, x + e, y, z) - feld(teile, x - e, y, z), gy = feld(teile, x, y + e, z) - feld(teile, x, y - e, z), gz = feld(teile, x, y, z + e) - feld(teile, x, y, z - e);
    const l = Math.hypot(gx, gy, gz) || 1; gx /= l; gy /= l; gz /= l;
    nor.set([gx, gy, gz], q * 3);
    // Farbe und Gelenke nach Nähe zu den Volumen mischen
    let s = 0, c = [0, 0, 0], ton = 0, haut = 0, b1 = 0, b2 = 0, best1 = null, best2 = null, w1 = 0, w2 = 0;
    for (const t of teile) {
      const d = Math.abs(abstand(t, x, y, z)), w = Math.exp(-d / (zelle * (t.scharf ? 0.22 : 0.45)));
      const fest = w * (1 - t.ton - t.haut), hell = Math.max(...t.rgb);
      s += w; c[0] += t.rgb[0] * fest; c[1] += t.rgb[1] * fest; c[2] += t.rgb[2] * fest; ton += t.ton * w * hell; haut += t.haut * w * hell;
      if (t.g1) { w1 += w; if (w > b1) { b1 = w; best1 = t.g1; } }
      if (t.g2) { w2 += w; if (w > b2) { b2 = w; best2 = t.g2; } }
    }
    s = s || 1;
    // Verschattung in Falten und Achseln
    const tief = Math.max(0.45, Math.min(1, 0.5 + feld(teile, x + gx * zelle * 3.5, y + gy * zelle * 3.5, z + gz * zelle * 3.5) / (zelle * 3.5) * 0.5));
    col.set([c[0] / s * tief, c[1] / s * tief, c[2] / s * tief], q * 3); art.set([ton / s * tief, 0, haut / s * tief], q * 3);
    if (best1) g1.set([best1[0], best1[1], best1[2] * w1 / s, best1[3]], q * 4);
    if (best2) g2.set([best2[0], best2[1], best2[2] * w2 / s, best2[3]], q * 4);
  }
  // Drehsinn jedes Dreiecks an der echten Außenrichtung ausrichten
  for (let i = 0; i < idx.length; i += 3) {
    const [a, b, c] = [idx[i] * 3, idx[i + 1] * 3, idx[i + 2] * 3], ux = P[b] - P[a], uy = P[b + 1] - P[a + 1], uz = P[b + 2] - P[a + 2], vx = P[c] - P[a], vy = P[c + 1] - P[a + 1], vz = P[c + 2] - P[a + 2];
    if ((uy * vz - uz * vy) * nor[a] + (uz * vx - ux * vz) * nor[a + 1] + (ux * vy - uy * vx) * nor[a + 2] < 0) { const t = idx[i + 1]; idx[i + 1] = idx[i + 2]; idx[i + 2] = t; }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(P), 3)); g.setAttribute('normal', new THREE.BufferAttribute(nor, 3)); g.setAttribute('color', new THREE.BufferAttribute(col, 3));
  g.setAttribute('aArt', new THREE.BufferAttribute(art, 3)); g.setAttribute('aG1', new THREE.BufferAttribute(g1, 4)); g.setAttribute('aG2', new THREE.BufferAttribute(g2, 4));
  g.setIndex(idx);
  return g;
}

const paar = (fn) => [fn(1, 0), fn(-1, Math.PI)].flat();
const HAAR = '#22160f';

// Maße in Metern, Blick nach +z, Füße auf y = 0
// grob: weniger Punkte für die Menge im Hintergrund
export function mensch(kleid, grob = 1) {
  const ur = kleid === 'fell', neu = kleid === 'modern';
  const haut = { f: '#ffffff', haut: 1 }, stoff = { f: '#ffffff', ton: 1, scharf: 1 }, hose = neu ? { f: '#262b38', scharf: 1 } : haut, schuh = neu ? { f: '#17130f' } : kleid === 'tunika' ? { f: '#4a3220' } : haut;
  const fell = { f: '#5b4029', ton: 0.35 }, oben = ur ? haut : stoff, vor = ur ? 0.05 : 0, k = 0.07;
  const kopf = netzAus([
    { a: [0, 1.47, vor], b: [0, 1.57, vor + 0.02], r: 0.053, r2: 0.047, k: 0.04, ...haut },
    { a: [0, 1.685, vor + 0.022], r: 0.096, s: [0.88, 1.16, 1], k: 0.03, ...haut },
    { a: [0, 1.605, vor + 0.05], b: [0, 1.6, vor + 0.065], r: 0.052, s: [0.95, 0.8, 1], k: 0.05, ...haut },
    { a: [0, 1.69, vor + 0.112], b: [0, 1.655, vor + 0.128], r: 0.011, r2: 0.015, k: 0.025, ...haut },
    { a: [0, 1.722, vor - 0.004], r: 0.1, s: [0.94, 1.02, 1.02], k: 0.008, f: HAAR, scharf: 1 },
    { a: [0, 1.65, vor - 0.045], b: [0, ur ? 1.5 : 1.6, vor - 0.06], r: 0.076, r2: ur ? 0.07 : 0.05, k: 0.02, f: HAAR, scharf: 1 },
    ...(ur ? [{ a: [0, 1.575, vor + 0.085], b: [0, 1.52, vor + 0.08], r: 0.04, r2: 0.025, k: 0.03, f: HAAR }, { a: [-0.04, 1.72, vor + 0.1], b: [0.04, 1.72, vor + 0.1], r: 0.02, k: 0.03, ...haut }] : []),
    ...[1, -1].flatMap((x) => [{ a: [x * 0.034, 1.695, vor + 0.104], r: 0.0135, k: 0.004, f: '#e9e4da', scharf: 1 }, { a: [x * 0.034, 1.695, vor + 0.113], r: 0.009, k: 0.002, f: '#140d08', scharf: 1 }, { a: [x * 0.083, 1.68, vor + 0.015], b: [x * 0.086, 1.7, vor + 0.01], r: 0.018, s: [0.6, 1.2, 0.8], k: 0.015, ...haut }, { a: [x * 0.018, 1.722, vor + 0.112], b: [x * 0.052, 1.724, vor + 0.102], r: 0.006, k: 0.008, f: HAAR, scharf: 1 }]),
    { a: [-0.02, 1.625, vor + 0.104], b: [0.02, 1.625, vor + 0.104], r: 0.008, k: 0.01, f: '#7a3d33', scharf: 1 },
  ], 0.0155 * (grob > 1 ? 2.3 : 1));
  return verbinde([kopf, netzAus([
    { a: [0, 0.97, 0], b: [0, 1.15, vor * 0.5], r: 0.125, r2: 0.118, s: [1.12, 1, 0.78], k, ...(ur ? fell : oben) },
    { a: [0, 1.15, vor * 0.5], b: [0, 1.36, vor], r: 0.12, r2: 0.142, s: [1.14, 1, 0.8], k, ...oben },
    { a: [-0.15, 1.435, vor], b: [0.15, 1.435, vor], r: 0.062, k, ...oben },
    { a: [0, 1.45, vor], b: [0, 1.5, vor + 0.01], r: 0.056, r2: 0.05, k: 0.04, ...haut },
    ...(ur ? [{ a: [0, 1.0, 0], b: [0, 0.74, 0], r: 0.145, r2: 0.165, s: [1.1, 1, 0.85], k: 0.02, ...fell, scharf: 1 }] : []),
    ...(kleid === 'tunika' ? [{ a: [0, 1.05, 0], b: [0, 0.58, 0], r: 0.13, r2: 0.2, s: [1.08, 1, 0.86], k: 0.03, ...stoff, scharf: 1 }, { a: [0, 1.06, 0], b: [0, 1.085, 0], r: 0.142, s: [1.1, 1, 0.84], k: 0.01, f: '#5a3c22', scharf: 1 }] : []),
    ...paar((x, ph) => {
      const h = [0.95, 0, ur ? 0.5 : 0.56, ph], kn = [0.51, 0.02, 0.75, ph + 1.9], sch = [1.42, vor, -0.5, ph], el = [1.15, vor - 0.02, -0.28, ph + 1.2], d = ur ? 1.18 : 1;
      return [
        { a: [x * 0.085, 0.93, 0], b: [x * 0.095, 0.53, 0.018], r: 0.088 * d, r2: 0.056 * d, k: 0.05, g1: h, ...hose },
        { a: [x * 0.095, 0.5, 0.015], b: [x * 0.1, 0.33, -0.012], r: 0.052 * d, r2: 0.054 * d, k: 0.04, g1: h, g2: kn, ...hose },
        { a: [x * 0.1, 0.33, -0.012], b: [x * 0.1, 0.08, -0.01], r: 0.05 * d, r2: 0.034, k: 0.04, g1: h, g2: kn, ...hose },
        { a: [x * 0.1, 0.042, -0.035], b: [x * 0.115, 0.032, 0.13], r: 0.04, r2: 0.032, s: [1.05, 0.85, 1], k: 0.03, g1: h, g2: kn, ...schuh },
        { a: [x * 0.195, 1.42, vor], b: [x * 0.245, 1.16, vor - 0.02], r: 0.054 * d, r2: 0.04 * d, k: 0.05, g1: sch, ...oben },
        { a: [x * 0.247, 1.15, vor - 0.02], b: [x * 0.26, 0.91, vor + 0.045], r: 0.039 * d, r2: 0.028, k: 0.03, g1: sch, g2: el, ...(neu ? stoff : haut) },
        { a: [x * 0.26, 0.87, vor + 0.055], b: [x * 0.255, 0.8, vor + 0.075], r: 0.03, r2: 0.024, s: [0.7, 1, 1.15], k: 0.03, g1: sch, g2: el, ...haut },
      ];
    }),
  ], 0.029 * grob)]);
}

export function saeuger() {
  const fell = { f: '#ffffff', ton: 1 }, hell = { f: '#e9dcc8', ton: 0.5 }, dunkel = { f: '#2a201a' };
  const geweih = netzAus([
    ...[1, -1].flatMap((x) => [
      { a: [x * 0.07, 1.33, 0.66], b: [x * 0.15, 1.42, 0.62], r: 0.03, r2: 0.013, s: [1, 1, 0.5], k: 0.02, ...fell },
      { a: [x * 0.035, 1.34, 0.69], b: [x * 0.075, 1.5, 0.63], r: 0.018, r2: 0.013, k: 0.015, f: '#4b3a2b' }, { a: [x * 0.075, 1.5, 0.63], b: [x * 0.06, 1.6, 0.53], r: 0.013, r2: 0.006, k: 0.01, f: '#4b3a2b' },
    ]),
    ...[1, -1].map((x) => ({ a: [x * 0.07, 1.46, 0.645], b: [x * 0.11, 1.55, 0.7], r: 0.012, r2: 0.005, k: 0.012, f: '#4b3a2b' })),
  ], 0.0115);
  return verbinde([geweih, netzAus([
    { a: [0, 0.82, -0.38], b: [0, 0.8, 0.02], r: 0.185, r2: 0.175, s: [0.86, 1, 1], k: 0.1, ...fell },
    { a: [0, 0.8, 0.02], b: [0, 0.86, 0.36], r: 0.18, r2: 0.185, s: [0.82, 1.06, 1], k: 0.1, ...fell },
    { a: [0, 0.68, -0.2], b: [0, 0.68, 0.22], r: 0.105, s: [0.9, 1, 1], k: 0.08, ...hell },
    { a: [0, 0.94, 0.44], b: [0, 1.22, 0.66], r: 0.125, r2: 0.08, s: [0.8, 1, 1], k: 0.08, ...fell },
    { a: [0, 1.27, 0.7], b: [0, 1.2, 0.9], r: 0.082, r2: 0.047, s: [0.88, 1, 1], k: 0.04, ...fell },
    { a: [0, 1.19, 0.92], b: [0, 1.18, 0.95], r: 0.037, k: 0.02, ...dunkel },
    { a: [0.064, 1.295, 0.77], r: 0.014, k: 0.006, f: '#080605', scharf: 1 }, { a: [-0.064, 1.295, 0.77], r: 0.014, k: 0.006, f: '#080605', scharf: 1 },
    { a: [0, 0.95, -0.53], b: [0, 0.8, -0.64], r: 0.04, r2: 0.03, k: 0.04, ...hell },
    ...[[1, 1, 0], [-1, 1, Math.PI], [1, -1, Math.PI], [-1, -1, 0]].flatMap(([x, v, ph]) => {
      const z = v > 0 ? 0.36 : -0.4, kz = v > 0 ? z + 0.02 : z - 0.07, h = [0.78, z, 0.55, ph], kn = [0.42, kz, v > 0 ? 0.6 : -0.4, ph + 1.7];
      return [
        { a: [x * 0.095, 0.75, z], b: [x * 0.09, 0.43, kz], r: v > 0 ? 0.082 : 0.105, r2: 0.042, s: [0.8, 1, 1], k: 0.06, g1: h, ...fell },
        { a: [x * 0.09, 0.42, kz], b: [x * 0.09, 0.09, z + 0.005], r: 0.036, r2: 0.025, k: 0.025, g1: h, g2: kn, ...fell },
        { a: [x * 0.09, 0.06, z + 0.01], b: [x * 0.09, 0.025, z + 0.03], r: 0.03, r2: 0.033, k: 0.01, g1: h, g2: kn, ...dunkel },
      ];
    }),
  ], 0.032)]);
}

// g1[2] = 9 bedeutet: Körper schlängelt sich (Fisch, Amphibie)
const W9 = [0, 0, 9, 0];
export function amphibie() {
  const ob = { f: '#ffffff', ton: 1, g1: W9 }, hell = { f: '#e6dcb4', ton: 0.45, g1: W9 };
  return netzAus([
    { a: [0, 0.17, 0.28], b: [0, 0.17, -0.2], r: 0.15, r2: 0.135, s: [1.12, 0.72, 1], k: 0.07, ...ob }, { a: [0, 0.11, 0.25], b: [0, 0.11, -0.15], r: 0.11, s: [1.1, 0.6, 1], k: 0.04, ...hell },
    { a: [0, 0.2, 0.46], b: [0, 0.17, 0.64], r: 0.125, r2: 0.085, s: [1.2, 0.62, 1], k: 0.06, ...ob }, { a: [0, 0.16, -0.2], b: [0, 0.1, -0.62], r: 0.12, r2: 0.055, s: [0.82, 1, 1], k: 0.06, ...ob }, { a: [0, 0.1, -0.62], b: [0, 0.07, -0.98], r: 0.055, r2: 0.014, s: [0.6, 1.4, 1], k: 0.04, ...ob },
    ...[1, -1].flatMap((x) => [
      { a: [x * 0.085, 0.262, 0.53], r: 0.034, k: 0.02, ...ob }, { a: [x * 0.1, 0.275, 0.545], r: 0.021, k: 0.004, f: '#1a1206', scharf: 1, g1: W9 },
      ...[[0.26, 0.12], [-0.2, -0.1]].flatMap(([z, v]) => [
        { a: [x * 0.13, 0.15, z], b: [x * 0.3, 0.14, z + v * 0.5], r: 0.052, r2: 0.036, k: 0.04, ...ob }, { a: [x * 0.3, 0.14, z + v * 0.5], b: [x * 0.33, 0.035, z + v], r: 0.035, r2: 0.026, k: 0.025, ...ob },
        ...[-0.5, 0, 0.5].map((w) => ({ a: [x * 0.33, 0.025, z + v], b: [x * 0.41, 0.015, z + v + 0.03 + w * 0.12], r: 0.018, r2: 0.011, k: 0.015, ...ob })),
      ]),
    ]),
  ], 0.024);
}

export function fisch() {
  const o = { f: '#ffffff', ton: 1, g1: W9 }, bauch = { f: '#f3f1e6', ton: 0.12, g1: W9 };
  const g = netzAus([
    { a: [0, 0.02, 0.42], b: [0, 0.02, 0.05], r: 0.1, r2: 0.185, s: [0.56, 1, 1], k: 0.1, ...o }, { a: [0, 0.02, 0.05], b: [0, 0.01, -0.5], r: 0.185, r2: 0.05, s: [0.52, 1, 1], k: 0.1, ...o },
    { a: [0, -0.075, 0.34], b: [0, -0.06, -0.2], r: 0.095, r2: 0.07, s: [0.62, 1, 1], k: 0.05, ...bauch }, { a: [0, 0.005, 0.44], b: [0, -0.005, 0.53], r: 0.095, r2: 0.058, s: [0.66, 1, 1], k: 0.05, ...o },
    ...[1, -1].flatMap((x) => [{ a: [x * 0.052, 0.045, 0.42], r: 0.026, k: 0.004, f: '#d8c884', scharf: 1, g1: W9 }, { a: [x * 0.066, 0.045, 0.425], r: 0.016, k: 0.002, f: '#050505', scharf: 1, g1: W9 }]),
  ], 0.021);
  // Flossen als dünne, gewölbte Häute
  const flosse = (pkt, lage) => { const s = new THREE.ShapeGeometry(new THREE.Shape(pkt.map(([x, y]) => new THREE.Vector2(x, y))), 1); s.applyMatrix4(lage); return s; };
  const seite = new THREE.Matrix4().makeRotationY(-Math.PI / 2);      // x der Form wird zu z des Fisches
  const brust = (v) => new THREE.Matrix4().makeRotationZ(v * 0.9).multiply(new THREE.Matrix4().makeRotationY(-Math.PI / 2 + v * 0.5)).setPosition(v * 0.085, -0.05, 0.2);
  const haute = [
    flosse([[-0.48, 0.03], [-0.6, 0.15], [-0.78, 0.26], [-0.72, 0.1], [-0.68, 0], [-0.72, -0.1], [-0.78, -0.24], [-0.6, -0.13], [-0.48, -0.02]], seite),
    flosse([[0.2, 0.18], [0.08, 0.33], [-0.08, 0.29], [-0.2, 0.2], [-0.28, 0.12], [0, 0.17]], seite), flosse([[-0.12, -0.13], [-0.24, -0.25], [-0.34, -0.15], [-0.34, -0.07]], seite),
    flosse([[0, 0], [-0.12, 0.07], [-0.23, 0.02], [-0.2, -0.06], [-0.08, -0.05]], brust(1)), flosse([[0, 0], [-0.12, 0.07], [-0.23, 0.02], [-0.2, -0.06], [-0.08, -0.05]], brust(-1)),
  ];
  return verbinde([g, ...haute.map((h) => faerbe(h, '#d8d8d8', 0.85, W9))]);
}

export function faerbe(g, farbe, ton = 0, g1 = null, haut = 0) {
  const n = g.attributes.position.count, c = new Float32Array(n * 3), a = new Float32Array(n * 3), j = new Float32Array(n * 4); F.set(farbe);
  const rest = 1 - ton - haut, hell = Math.max(F.r, F.g, F.b);
  for (let i = 0; i < n; i++) { c.set([F.r * rest, F.g * rest, F.b * rest], i * 3); a.set([ton * hell, 0, haut * hell], i * 3); if (g1) j.set(g1, i * 4); }
  g.deleteAttribute('uv'); g.setAttribute('color', new THREE.BufferAttribute(c, 3)); g.setAttribute('aArt', new THREE.BufferAttribute(a, 3)); g.setAttribute('aG1', new THREE.BufferAttribute(j, 4)); g.setAttribute('aG2', new THREE.BufferAttribute(new Float32Array(n * 4), 4));
  if (!g.index) g.setIndex([...Array(n).keys()]);
  return g;
}
export function verbinde(l) {
  const aus = new THREE.BufferGeometry(); let v = 0; const idx = [];
  for (const g of l) { for (const i of g.index.array) idx.push(i + v); v += g.attributes.position.count; }
  for (const k of Object.keys(l[0].attributes)) { const gr = l[0].attributes[k].itemSize, a = new Float32Array(v * gr); let o = 0; for (const g of l) { a.set(g.attributes[k].array, o); o += g.attributes[k].array.length; } aus.setAttribute(k, new THREE.BufferAttribute(a, gr)); }
  aus.setIndex(idx); return aus;
}
