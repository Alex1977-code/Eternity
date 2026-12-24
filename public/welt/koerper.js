// Organische Körper: Muskeln und Knochen als weich verschmolzene Volumen, daraus ein glattes Netz.
// Jeder Punkt kennt bis zu zwei Gelenke (Hüfte/Knie, Schulter/Ellbogen), die der Shader bewegt.
import * as THREE from 'three';
import { gelenke, kennung } from './gang.js';

// t = { a, b, r, r2, f (Farbe), ton (wie stark die Instanzfarbe wirkt), haut (Hautton), k (Weichheit), s (Stauchung x,y,z), g1, g2 }
// g = [Drehpunkt y, z, Ausschlag, Phase], Kennungen über 4 (Flügel, Wellen) gelten ganz oder gar nicht
// bein = [Art, Bein, Phasenversatz, Glied]: hängt am Gangwerk aus gang.js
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

// Wie stark ein Punkt an Schenkel, Unterschenkel, Fuß und Zehen des nächsten Beins hängt. Dicke Glieder haben weichere Übergänge, so knickt die Haut nicht.
const DIST = new Float64Array(256);
function beinGewicht(teile, x, y, z, zelle, g1, g2, o) {
  let nah = 1e9, t0 = null, n = 1e9; for (let i = 0; i < teile.length; i++) { const t = teile[i], d = DIST[i] = abstand(t, x, y, z); if (d < n) n = d; if (t.bein && d < nah) { nah = d; t0 = t; } }
  const br = Math.max(zelle * 0.5, Math.min(t0.r, t0.r2) * 0.34); if (nah - n > br * 4) return; const g = [0, 0, 0, 0], [a, b, v] = t0.bein; let s = 0;
  for (let i = 0; i < teile.length; i++) { const u = (DIST[i] - n) / br; if (u > 7) continue; const w = Math.exp(-u), q = teile[i].bein; s += w; if (q && q[1] === b && q[2] === v) for (let e = 0; e < q[3]; e++) g[e] += w; }
  for (let i = 0; i < 4; i++) g[i] = g[i] / s < 0.02 ? 0 : g[i] / s; if (!g[0]) return;
  const [p, q] = gelenke([a, b, v, 0], g); g1.set(p, o); g2.set(q, o);
}
// Alles, was an keinem Bein hängt, bekommt die Kennung des Rumpfes
export function rumpf(g, art) { const a = g.attributes.aG1; for (let i = 0; i < a.count; i++) if (a.getZ(i) === 0) a.setXYZW(i, 0, 0, 0, kennung(art, 'rumpf')); return g; }

const F = new THREE.Color();
// vier: aArt bekommt vier Werte (Oberteil, Hose, Haut, Akzent) statt drei, für die Kleider der Menschen
export function netzAus(roh, zelle, vier = false) { if (vormerken) return vormerken(roh, zelle, vier); const g = netzSchritte(roh, zelle, vier); for (;;) { const q = g.next(); if (q.done) return q.value; } }
// Dasselbe in kleinen Stücken: ein Generator, der zwischendurch Luft lässt
let vormerken = null; const FEHLT = Symbol('Netz fehlt noch');
// Führt bau() so aus, dass kein Schritt lange dauert: Jedes netzAus darin wird erst vorgemerkt, außerhalb in Scheiben gerechnet, und dann läuft bau() noch einmal bis zum nächsten.
// bau() darf deshalb mehrfach laufen und bekommt jedes Mal eine frische Kopie. Das Ergebnis ist Zahl für Zahl dasselbe.
export function* inSchritten(bau) {
  const da = []; for (;;) {
    let i = 0, offen = null; const alt = vormerken; vormerken = (...a) => { if (i < da.length) return da[i++].clone(); offen = a; throw FEHLT; };
    try { return bau(); } catch (x) { if (x !== FEHLT) throw x; } finally { vormerken = alt; }
    da.push(yield* netzSchritte(...offen)); yield;
  }
}
// Ein Stück Arbeit: so viele Schritte, wie in die Zeit (ms) passen. Rückgabe wie next()
export function arbeite(g, ms) { const ende = performance.now() + ms; for (;;) { const q = g.next(); if (q.done || performance.now() > ende) return q; } }
function* netzSchritte(roh, zelle, vier) {
  const teile = roh.map((t) => ({ b: t.a, r2: t.r, k: 0.05, f: '#ffffff', ton: 0, haut: 0, hose: 0, akz: 0, ...t }));
  for (const t of teile) { F.set(t.f); t.rgb = [F.r, F.g, F.b]; t.m = Math.max(...t.rgb); const u = Math.max(t.r, t.r2), w = t.k + zelle * 6; t.lo = [0, 1, 2].map((i) => Math.min(t.a[i], t.b[i]) - u * (t.s ? t.s[i] : 1) - w); t.hi = [0, 1, 2].map((i) => Math.max(t.a[i], t.b[i]) + u * (t.s ? t.s[i] : 1) + w); }
  // Nur Volumen in der Nähe zählen: gleiche Form, ein Bruchteil der Rechenzeit
  const bei = (l, i, x) => l.filter((t) => x > t.lo[i] && x < t.hi[i]);
  const lo = [1e9, 1e9, 1e9], hi = [-1e9, -1e9, -1e9];
  for (const t of teile) for (const p of [t.a, t.b]) for (let i = 0; i < 3; i++) { const r = Math.max(t.r, t.r2) * (t.s ? t.s[i] : 1) + zelle * 2.5; lo[i] = Math.min(lo[i], p[i] - r); hi[i] = Math.max(hi[i], p[i] + r); }
  const n = [0, 1, 2].map((i) => Math.ceil((hi[i] - lo[i]) / zelle) + 1), [nx, ny, nz] = n;
  const W = new Float32Array(nx * ny * nz), ix = (i, j, k) => (k * ny + j) * nx + i;
  for (let k = 0; k < nz; k++) { const A = bei(teile, 2, lo[2] + k * zelle); for (let j = 0; j < ny; j++) { const B = bei(A, 1, lo[1] + j * zelle), q = ix(0, j, k); if (!B.length) { W.fill(1e3, q, q + nx); continue; } for (let i = 0; i < nx; i++) W[q + i] = feld(B, lo[0] + i * zelle, lo[1] + j * zelle, lo[2] + k * zelle); } yield; }
  // Surface Nets: ein Punkt je geschnittener Zelle
  const punkt = new Int32Array(nx * ny * nz).fill(-1), P = [], idx = [];
  for (let k = 0; k < nz - 1; k++) for (let j = 0; j < ny - 1; j++) for (let i = 0; i < nx - 1; i++) {
    if (!i && !j) yield; let sx = 0, sy = 0, sz = 0, m = 0;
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
  yield; const viereck = (a, b, c, d, um) => { if (um) idx.push(a, b, c, a, c, d); else idx.push(a, c, b, a, d, c); };
  for (let k = 1; k < nz - 1; k++) for (let j = 1; j < ny - 1; j++) for (let i = 1; i < nx - 1; i++) {
    if (i === 1 && j === 1) yield; const w = W[ix(i, j, k)] < 0;
    if (w !== W[ix(i + 1, j, k)] < 0) viereck(punkt[ix(i, j - 1, k - 1)], punkt[ix(i, j, k - 1)], punkt[ix(i, j, k)], punkt[ix(i, j - 1, k)], w);
    if (w !== W[ix(i, j + 1, k)] < 0) viereck(punkt[ix(i - 1, j, k - 1)], punkt[ix(i - 1, j, k)], punkt[ix(i, j, k)], punkt[ix(i, j, k - 1)], w);
    if (w !== W[ix(i, j, k + 1)] < 0) viereck(punkt[ix(i - 1, j - 1, k)], punkt[ix(i, j - 1, k)], punkt[ix(i, j, k)], punkt[ix(i - 1, j, k)], w);
  }
  const N = P.length / 3, nor = new Float32Array(N * 3), col = new Float32Array(N * 3), na = vier ? 4 : 3, art = new Float32Array(N * na), g1 = new Float32Array(N * 4), g2 = new Float32Array(N * 4), e = zelle * 0.5, alle = teile;
  const mitBein = teile.some((t) => t.bein);
  for (let q = 0; q < N; q++) {
    if (q % 48 === 47) yield; const x = P[q * 3], y = P[q * 3 + 1], z = P[q * 3 + 2], teile = bei(bei(bei(alle, 2, z), 1, y), 0, x);
    let gx = feld(teile, x + e, y, z) - feld(teile, x - e, y, z), gy = feld(teile, x, y + e, z) - feld(teile, x, y - e, z), gz = feld(teile, x, y, z + e) - feld(teile, x, y, z - e);
    const l = Math.hypot(gx, gy, gz) || 1; gx /= l; gy /= l; gz /= l;
    nor.set([gx, gy, gz], q * 3);
    // Farbe und Gelenke nach Nähe zu den Volumen mischen
    let s = 0, c = [0, 0, 0], ton = 0, haut = 0, ho = 0, ak = 0, b1 = 0, b2 = 0, best1 = null, best2 = null, w1 = 0, w2 = 0;
    for (const t of teile) {
      const d = Math.abs(abstand(t, x, y, z)), w = Math.exp(-d / (zelle * (t.scharf ? 0.22 : 0.45)));
      const fest = w * (1 - t.ton - t.haut - t.hose - t.akz), hell = t.m;
      s += w; c[0] += t.rgb[0] * fest; c[1] += t.rgb[1] * fest; c[2] += t.rgb[2] * fest; ton += t.ton * w * hell; haut += t.haut * w * hell; ho += t.hose * w * hell; ak += t.akz * w * hell;
      if (t.g1) { w1 += w; if (w > b1) { b1 = w; best1 = t.g1; } }
      if (t.g2) { w2 += w; if (w > b2) { b2 = w; best2 = t.g2; } }
    }
    s = s || 1;
    // Verschattung in Falten und Achseln
    const tief = Math.max(0.45, Math.min(1, 0.5 + feld(teile, x + gx * zelle * 3.5, y + gy * zelle * 3.5, z + gz * zelle * 3.5) / (zelle * 3.5) * 0.5));
    col.set([c[0] / s * tief, c[1] / s * tief, c[2] / s * tief], q * 3); art.set(vier ? [ton / s * tief, ho / s * tief, haut / s * tief, ak / s * tief] : [ton / s * tief, 0, haut / s * tief], q * na);
    if (best1) g1.set([best1[0], best1[1], best1[2] * w1 / s, best1[3]], q * 4);
    if (mitBein && teile.some((t) => t.bein)) beinGewicht(teile, x, y, z, zelle, g1, g2, q * 4);
    if (best2) g2.set([best2[0], best2[1], best2[2] * w2 / s, best2[3]], q * 4);
  }
  // Drehsinn jedes Dreiecks an der echten Außenrichtung ausrichten
  for (let i = 0; i < idx.length; i += 3) {
    const [a, b, c] = [idx[i] * 3, idx[i + 1] * 3, idx[i + 2] * 3], ux = P[b] - P[a], uy = P[b + 1] - P[a + 1], uz = P[b + 2] - P[a + 2], vx = P[c] - P[a], vy = P[c + 1] - P[a + 1], vz = P[c + 2] - P[a + 2];
    if ((uy * vz - uz * vy) * nor[a] + (uz * vx - ux * vz) * nor[a + 1] + (ux * vy - uy * vx) * nor[a + 2] < 0) { const t = idx[i + 1]; idx[i + 1] = idx[i + 2]; idx[i + 2] = t; }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(P), 3)); g.setAttribute('normal', new THREE.BufferAttribute(nor, 3)); g.setAttribute('color', new THREE.BufferAttribute(col, 3));
  g.setAttribute('aArt', new THREE.BufferAttribute(art, na)); g.setAttribute('aG1', new THREE.BufferAttribute(g1, 4)); g.setAttribute('aG2', new THREE.BufferAttribute(g2, 4));
  g.setIndex(idx);
  return g;
}

// grob > 1: weniger Punkte für die Ferne. Dünne Glieder werden dabei etwas dicker, sonst verschwänden sie im Raster
const grobe = (l, grob, dick = 0.042) => (grob > 1 ? l.filter((t) => !t.nurNah && (t.k > 0.008 || t.r > 0.03)).map((t) => ({ ...t, r: Math.max(t.r, dick), r2: Math.max(t.r2 ?? t.r, dick * 0.85) })) : l);

// Leib eines Vierbeiners: nah bekommen Unterschenkel, Gelenke und Hufe ein eigenes, feineres Netz, damit Knie, Sprunggelenk, Fessel und Huf zu sehen sind. Fern bleibt alles wie es war
function leib(l, grob, zelle, dick) { if (grob > 1) return [netzAus(grobe(l, grob, dick), zelle * grob)]; return [netzAus(l.filter((t) => !t.unten && !t.nurFern), zelle), netzAus(l.filter((t) => t.unten), 0.021)]; }
// Augen als eigene kleine Kugeln, dunkel und glänzend (aArt.y = 1 heißt Auge, siehe MUSTER.fell in wesen.js)
function augen(l, f = '#120c08') { return l.map(([x, y, z, r]) => { const g = faerbe(new THREE.SphereGeometry(r, 10, 8).scale(0.8, 1, 1).translate(x, y, z), f), a = g.attributes.aArt; for (let i = 0; i < a.count; i++) a.setY(i, 1); return g; }); }

export function saeuger(grob = 1) {
  const fell = { f: '#ffffff', ton: 1 }, hell = { f: '#e9dcc8', ton: 0.5 }, dunkel = { f: '#2a201a' };
  const geweih = grob > 1 ? [] : [netzAus([
    ...[1, -1].flatMap((x) => [
      { a: [x * 0.07, 1.33, 0.66], b: [x * 0.17, 1.44, 0.61], r: 0.036, r2: 0.014, s: [1, 1, 0.45], k: 0.02, ...fell },
      { a: [x * 0.035, 1.34, 0.69], b: [x * 0.075, 1.5, 0.63], r: 0.018, r2: 0.013, k: 0.015, f: '#4b3a2b' }, { a: [x * 0.075, 1.5, 0.63], b: [x * 0.06, 1.6, 0.53], r: 0.013, r2: 0.006, k: 0.01, f: '#4b3a2b' },
    ]),
    ...[1, -1].map((x) => ({ a: [x * 0.07, 1.46, 0.645], b: [x * 0.11, 1.55, 0.7], r: 0.012, r2: 0.005, k: 0.012, f: '#4b3a2b' })),
  ], 0.0115)];
  return rumpf(verbinde([...geweih, ...(grob > 1 ? [] : augen([[0.061, 1.293, 0.772, 0.0165], [-0.061, 1.293, 0.772, 0.0165]])), ...leib([
    { a: [0, 0.82, -0.38], b: [0, 0.8, 0.02], r: 0.185, r2: 0.175, s: [0.86, 1, 1], k: 0.1, ...fell },
    { a: [0, 0.8, 0.02], b: [0, 0.86, 0.36], r: 0.18, r2: 0.185, s: [0.82, 1.06, 1], k: 0.1, ...fell },
    { a: [0, 0.68, -0.2], b: [0, 0.68, 0.22], r: 0.105, s: [0.9, 1, 1], k: 0.08, ...hell },
    { a: [0, 0.94, 0.44], b: [0, 1.22, 0.66], r: 0.125, r2: 0.08, s: [0.8, 1, 1], k: 0.08, ...fell },
    { a: [0, 1.27, 0.7], b: [0, 1.2, 0.9], r: 0.082, r2: 0.047, s: [0.88, 1, 1], k: 0.04, ...fell },
    { a: [0, 1.19, 0.92], b: [0, 1.18, 0.95], r: 0.037, k: 0.02, ...dunkel },
    { a: [0.064, 1.295, 0.77], r: 0.014, k: 0.006, f: '#080605', scharf: 1 }, { a: [-0.064, 1.295, 0.77], r: 0.014, k: 0.006, f: '#080605', scharf: 1 },
    { a: [0, 0.95, -0.53], b: [0, 0.8, -0.64], r: 0.04, r2: 0.03, k: 0.04, ...hell },
    { a: [0, 1.2, 0.74], b: [0, 1.165, 0.88], r: 0.05, r2: 0.034, s: [0.8, 1, 1], k: 0.03, nurNah: 1, ...fell }, { a: [0, 1.1, 0.5], b: [0, 0.92, 0.42], r: 0.07, r2: 0.09, s: [0.7, 1, 1], k: 0.06, nurNah: 1, ...fell },      // Unterkiefer, Kehle und Brust
    ...laeufe(1, 0, fell, dunkel),
  ], grob, 0.03)]), 'saeuger');
}
// Vier Beine: hinten Knie und Sprunggelenk, vorn Ellbogen und Handwurzel. d = Dicke, w = wie viel weiter die Füße auseinanderstehen
function laeufe(d, w, fell, huf) {
  return [[1, 1, 0], [-1, 1, Math.PI], [1, -1, Math.PI], [-1, -1, 0]].flatMap(([x, v, ph]) => {
    const b = (glied) => ({ bein: ['saeuger', v > 0 ? 'vorn' : 'hinten', ph, glied] }), [K, A, B] = v > 0 ? [[0.6, 0.3], [0.36, 0.37], [0.06, 0.375]] : [[0.575, -0.26], [0.37, -0.49], [0.06, -0.415]], z = v > 0 ? 0.37 : -0.37, q = x * (0.09 + w);
    return [
      { a: [x * (0.095 + w * 0.7), 0.78, z], b: [x * (0.094 + w), ...K], r: (v > 0 ? 0.088 : 0.118) * d, r2: (v > 0 ? 0.056 : 0.074) * d, s: [0.74, 1, 1], k: 0.06, ...b(1), ...fell },
      { a: [x * (0.094 + w), ...K], b: [q, ...A], r: (v > 0 ? 0.05 : 0.062) * d, r2: 0.033 * d, s: [0.85, 1, 1], k: 0.035, unten: 1, ...b(2), ...fell },
      { a: [q, ...A], b: [q, ...B], r: 0.031 * d, r2: 0.021 * d, k: 0.02, unten: 1, ...b(3), ...fell },
      { a: [q, 0.055, B[1] + 0.005], b: [q, 0.025, B[1] + 0.025], r: 0.028 * d, r2: 0.032 * d, k: 0.01, unten: 1, ...b(3), ...huf },
      { a: [q, A[0] + 0.005, A[1] - (v > 0 ? 0.004 : 0.018)], r: (v > 0 ? 0.034 : 0.036) * d, s: [0.85, 1.15, 1], k: 0.02, unten: 1, nurNah: 1, ...b(v > 0 ? 3 : 2), ...fell },      // Handwurzel vorn, Sprunggelenk mit Fersenhöcker hinten
      { a: [q, 0.085, B[1] - 0.004], b: [q, 0.06, B[1] + 0.008], r: 0.028 * d, r2: 0.024 * d, k: 0.015, unten: 1, nurNah: 1, ...b(3), ...fell },      // Fessel
      ...(v > 0 ? [] : [{ a: [x * (0.094 + w), K[0] - 0.02, K[1] - 0.025], b: [q, A[0] + 0.07, A[1] - 0.02], r: 0.05 * d, r2: 0.026 * d, s: [0.8, 1, 1], k: 0.03, unten: 1, nurNah: 1, ...b(2), ...fell }]),      // Wadenmuskel und Sehne
    ];
  });
}
// Vieh: gleiche Beine, anderer Leib. Das Rind ist tief und schwer, trägt den Kopf waagerecht und hat Hörner, Schwanz und Euter
export function rind(grob = 1) {
  const fell = { f: '#ffffff', ton: 1 }, huf = { f: '#241b15' }, rosa = { f: '#c98f7c', ton: 0.15 }, horn = { f: '#d8cba8' };
  const fein = grob > 1 ? [] : [netzAus([1, -1].flatMap((x) => [{ a: [x * 0.07, 1.14, 0.72], b: [x * 0.17, 1.17, 0.73], r: 0.02, r2: 0.016, k: 0.015, ...horn }, { a: [x * 0.17, 1.17, 0.73], b: [x * 0.2, 1.27, 0.77], r: 0.016, r2: 0.006, k: 0.012, ...horn }, { a: [x * 0.08, 1.08, 0.7], b: [x * 0.2, 1.05, 0.67], r: 0.032, r2: 0.018, s: [1, 0.8, 0.45], k: 0.02, ...fell }]), 0.0125),
    netzAus([{ a: [0, 0.93, -0.6], b: [0, 0.55, -0.69], r: 0.02, r2: 0.013, k: 0.02, ...fell }, { a: [0, 0.54, -0.69], b: [0, 0.43, -0.69], r: 0.026, r2: 0.01, k: 0.015, f: '#2a2018' }, ...[[0.03, 0.02], [-0.03, 0.02], [0.03, -0.04], [-0.03, -0.04]].map(([x, z]) => ({ a: [x, 0.52, -0.24 + z], b: [x, 0.47, -0.24 + z], r: 0.011, k: 0.01, ...rosa }))], 0.0125)];
  return rumpf(verbinde([...fein, ...(grob > 1 ? [] : augen([[0.079, 1.075, 0.79, 0.017], [-0.079, 1.075, 0.79, 0.017]])), ...leib([
    { a: [0, 0.82, -0.42], b: [0, 0.79, 0.02], r: 0.215, r2: 0.24, s: [0.92, 1, 1], k: 0.1, ...fell }, { a: [0, 0.79, 0.02], b: [0, 0.83, 0.36], r: 0.24, r2: 0.205, s: [0.92, 1.02, 1], k: 0.1, ...fell }, { a: [0, 0.97, -0.5], b: [0, 0.99, 0.3], r: 0.06, k: 0.1, ...fell }, { a: [0, 0.58, -0.2], r: 0.075, s: [1, 0.85, 1.1], k: 0.04, ...rosa },
    { a: [0, 0.92, 0.42], b: [0, 1.04, 0.66], r: 0.15, r2: 0.11, s: [0.72, 1.12, 1], k: 0.08, ...fell }, { a: [0, 0.74, 0.44], b: [0, 0.88, 0.66], r: 0.07, r2: 0.04, s: [0.5, 1, 1], k: 0.06, ...fell }, { a: [0, 1.06, 0.72], b: [0, 0.97, 0.94], r: 0.098, r2: 0.068, s: [0.92, 1, 1], k: 0.05, ...fell }, { a: [0, 0.96, 0.95], b: [0, 0.94, 0.98], r: 0.06, s: [1.1, 0.85, 0.8], k: 0.02, ...rosa },
    ...[1, -1].map((x) => ({ a: [x * 0.082, 1.075, 0.79], r: 0.015, k: 0.006, f: '#080605', scharf: 1 })), ...laeufe(1.12, 0.035, fell, huf),
    { a: [0, 0.97, 0.78], b: [0, 0.92, 0.9], r: 0.06, r2: 0.05, s: [0.85, 1, 1], k: 0.03, nurNah: 1, ...fell }, { a: [0, 0.84, 0.5], b: [0, 0.62, 0.42], r: 0.05, r2: 0.02, s: [0.35, 1, 1], k: 0.04, nurNah: 1, ...fell },      // Unterkiefer, Wamme
  ], grob, 0.03, 0.046)]), 'saeuger');
}
// Schaf: dickes Vlies über dunklen Beinen und dunklem Gesicht
export function schaf(grob = 1) {
  const vlies = { f: '#ffffff', ton: 1 }, dunkel = { f: '#2b2320', ton: 0.04 }, buckel = grob > 1 ? [] : Array.from({ length: 64 }, (_, i) => { const u = (i + 0.5) / 64, y = 1 - 2 * u, q = Math.sqrt(1 - y * y), a = i * 2.39996; return { a: [Math.cos(a) * q * 0.225, 0.86 + y * 0.225, -0.02 + Math.sin(a) * q * 0.47], r: 0.062, k: 0.025, ...vlies }; });
  return rumpf(verbinde([...(grob > 1 ? [] : augen([[0.056, 1.126, 0.672, 0.0135], [-0.056, 1.126, 0.672, 0.0135]], '#2a1d0c')), ...leib([
    { a: [0, 0.85, -0.3], b: [0, 0.86, 0.26], r: 0.225, s: [0.95, 1, 1], k: 0.06, ...vlies }, ...buckel, { a: [0, 0.98, 0.38], b: [0, 1.1, 0.52], r: 0.125, r2: 0.1, s: [0.9, 1, 1], k: 0.06, ...vlies }, { a: [0, 1.17, 0.5], r: 0.07, s: [1, 0.8, 1], k: 0.03, ...vlies },
    { a: [0, 1.12, 0.6], b: [0, 1.03, 0.79], r: 0.075, r2: 0.045, s: [0.85, 1, 1], k: 0.03, ...dunkel }, ...[1, -1].flatMap((x) => [{ a: [x * 0.06, 1.14, 0.58], b: [x * 0.16, 1.1, 0.56], r: 0.026, r2: 0.014, s: [1, 0.7, 0.6], k: 0.02, nurFern: 1, ...dunkel }, { a: [x * 0.06, 1.14, 0.58], b: [x * 0.19, 1.09, 0.555], r: 0.03, r2: 0.016, s: [1, 0.65, 0.55], k: 0.02, nurNah: 1, ...dunkel }, { a: [x * 0.058, 1.125, 0.67], r: 0.012, k: 0.004, f: '#b8a468', scharf: 1 }]), { a: [0, 0.9, -0.52], b: [0, 0.78, -0.6], r: 0.05, r2: 0.035, k: 0.03, ...vlies }, ...laeufe(0.85, 0.01, dunkel, dunkel),
  ], grob, 0.0265, 0.04)]), 'saeuger');
}

// g1[2] = 9 bedeutet: Körper schlängelt sich (Fisch, Amphibie)
const W9 = [0, 0, 9, 0];
export function amphibie(grob = 1) {
  const ob = { f: '#ffffff', ton: 1, g1: W9 }, hell = { f: '#e6dcb4', ton: 0.45, g1: W9 };
  return zieh(netzAus(grobe([
    { a: [0, 0.17, 0.28], b: [0, 0.17, -0.2], r: 0.15, r2: 0.135, s: [1.12, 0.72, 1], k: 0.07, ...ob }, { a: [0, 0.11, 0.25], b: [0, 0.11, -0.15], r: 0.11, s: [1.1, 0.6, 1], k: 0.04, ...hell },
    { a: [0, 0.2, 0.46], b: [0, 0.17, 0.64], r: 0.125, r2: 0.085, s: [1.2, 0.62, 1], k: 0.06, ...ob }, { a: [0, 0.16, -0.2], b: [0, 0.1, -0.62], r: 0.12, r2: 0.055, s: [0.82, 1, 1], k: 0.06, ...ob }, { a: [0, 0.1, -0.62], b: [0, 0.07, -0.98], r: 0.055, r2: 0.014, s: [0.6, 1.4, 1], k: 0.04, ...ob },
    ...[1, -1].flatMap((x) => [
      { a: [x * 0.085, 0.262, 0.53], r: 0.034, k: 0.02, ...ob }, { a: [x * 0.1, 0.275, 0.545], r: 0.021, k: 0.004, f: '#1a1206', scharf: 1, g1: W9 },
      ...[[0.26, 0.12], [-0.2, -0.1]].flatMap(([z, v]) => [
        { a: [x * 0.13, 0.15, z], b: [x * 0.3, 0.14, z + v * 0.5], r: 0.052, r2: 0.036, k: 0.04, ...ob }, { a: [x * 0.3, 0.14, z + v * 0.5], b: [x * 0.33, 0.035, z + v], r: 0.035, r2: 0.026, k: 0.025, ...ob },
        ...[-0.5, 0, 0.5].map((w) => ({ a: [x * 0.33, 0.025, z + v], b: [x * 0.41, 0.015, z + v + 0.03 + w * 0.12], r: 0.018, r2: 0.011, k: 0.015, ...ob })),
      ]),
    ]),
  ], grob, 0.032), 0.024 * grob));
}
// Amphibienbeine: aG1.x = wie weit der Punkt der geführten Hand folgt (Schulter 0, Hand 1), die Kennung nennt das Bein
function zieh(g) {
  const p = g.attributes.position, a = g.attributes.aG1; for (let i = 0; i < p.count; i++) { const x = Math.abs(p.getX(i)), z = p.getZ(i), t = Math.max(0, Math.min(1, (x - 0.14) / 0.17)); if (!t || z > 0.5 || z < -0.45) continue;
    const vorn = z > 0.03, links = p.getX(i) < 0; a.setXYZW(i, t * t * (3 - 2 * t), 0, 9, kennung('amphibie', vorn ? 'vorn' : 'hinten', links ? Math.PI : 0)); } return g;
}

// Macht aus einfachen Gelenkbeinen (aG1.z unter 4) geführte Füße mit richtiger Standphase: innen = Schulter, aussen = Fuß, als Abstand von der Mitte
export function fuehre(g, art, innen, aussen) {
  const p = g.attributes.position, a = g.attributes.aG1, b = g.attributes.aG2; for (let i = 0; i < p.count; i++) { const z = a.getZ(i); if (!(z > 0 && z < 4)) continue; const t = Math.max(0, Math.min(1, (Math.abs(p.getX(i)) - innen) / (aussen - innen))), vorn = a.getY(i) > 0;
    a.setXYZW(i, t * t * (3 - 2 * t), 0, 11, kennung(art, vorn ? 'vorn' : 'hinten', p.getX(i) < 0 ? Math.PI : 0)); b.setXYZW(i, 0, 0, 0, 0); } return g;
}

export function fisch(grob = 1) {
  const o = { f: '#ffffff', ton: 1, g1: W9 }, bauch = { f: '#f3f1e6', ton: 0.12, g1: W9 };
  const g = netzAus([
    { a: [0, 0.02, 0.42], b: [0, 0.02, 0.05], r: 0.1, r2: 0.185, s: [0.56, 1, 1], k: 0.1, ...o }, { a: [0, 0.02, 0.05], b: [0, 0.01, -0.5], r: 0.185, r2: 0.05, s: [0.52, 1, 1], k: 0.1, ...o },
    { a: [0, -0.075, 0.34], b: [0, -0.06, -0.2], r: 0.095, r2: 0.07, s: [0.62, 1, 1], k: 0.05, ...bauch }, { a: [0, 0.005, 0.44], b: [0, -0.005, 0.53], r: 0.095, r2: 0.058, s: [0.66, 1, 1], k: 0.05, ...o },
    ...[1, -1].flatMap((x) => [{ a: [x * 0.052, 0.045, 0.42], r: 0.026, k: 0.004, f: '#d8c884', scharf: 1, g1: W9 }, { a: [x * 0.066, 0.045, 0.425], r: 0.016, k: 0.002, f: '#050505', scharf: 1, g1: W9 }]),
  ], 0.021 * grob);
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
