// Dinosaurier als organische Körper, in Metern, Blick nach +z, Füße auf y = 0. Gebaut wie Mensch und Tier in koerper.js.
import * as THREE from 'three';
import { netzAus as netzRoh, faerbe, verbinde, rumpf } from './koerper.js';
import { gelenke, schrittweite } from './gang.js';
import { GUETE } from './guete.js';

const netzAus = (t, fein) => netzRoh(t, fein * GUETE.fein);

const H = { f: '#ffffff', ton: 1 }, hell = { f: '#d9c9a4', ton: 0.5 }, dunkel = { f: '#1b1512' }, ZAHN = '#e9dfc6', HORN = '#cdbb96';
const beide = (fn) => [fn(1, 0), fn(-1, Math.PI)].flat();
const auge = (x, y, z, r) => [1, -1].flatMap((s) => [{ a: [s * x, y, z], r, k: 0.01, f: '#d9a52c', scharf: 1 }, { a: [s * (x + r * 0.55), y, z + r * 0.25], r: r * 0.6, k: 0.005, f: '#060403', scharf: 1 }]);
// Spitze Dinge (Zähne, Hörner, Krallen) als Kegel von a nach b
function kegel(a, b, r, farbe, ton = 0, seiten = 8, g1 = null, g2 = null) {
  const A = new THREE.Vector3(...a), B = new THREE.Vector3(...b), d = B.clone().sub(A), g = new THREE.ConeGeometry(r, d.length(), seiten, 1).toNonIndexed();
  g.applyMatrix4(new THREE.Matrix4().compose(A.clone().add(B).multiplyScalar(0.5), new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize()), new THREE.Vector3(1, 1, 1)));
  faerbe(g, farbe, ton, g1); if (g2) for (let i = 0; i < g.attributes.aG2.count; i++) g.attributes.aG2.setXYZW(i, ...g2); return g;
}

// Zweibeiner: Tyrannosaurus und Velociraptor unterscheiden sich in Kopf, Armen und Schlankheit
function zweibeiner({ art, kopf, arm, dick, fein, feder }) {
  const s = [0.82 * dick, 1 * dick, 1], zaehne = [];
  const ky = 4.95, kz = 3.1, kl = 1.35 * kopf, kr = 0.5 * kopf;
  for (const x of [1, -1]) for (let i = 0; i < 8; i++) { const z = kz + 0.12 + i * kl * 0.115, w = x * kr * (0.62 - i * 0.034); zaehne.push(kegel([w, ky - kr * 0.36, z], [w * 0.97, ky - kr * 0.36 - 0.2 * kopf * (i % 2 ? 0.7 : 1), z + 0.02], 0.045 * kopf, ZAHN, 0, 5)); if (i < 7) zaehne.push(kegel([w * 0.86, ky - kr * 0.98, z], [w * 0.88, ky - kr * 0.72, z + 0.02], 0.035 * kopf, ZAHN, 0, 5)); }
  const teile = [
    { a: [0, 3.3, -0.6], b: [0, 3.4, 0.6], r: 0.82, r2: 0.86, s, k: 0.4, ...H }, { a: [0, 3.4, 0.6], b: [0, 3.6, 1.7], r: 0.86, r2: 0.66, s, k: 0.4, ...H }, { a: [0, 2.95, -0.1], b: [0, 3.1, 1.5], r: 0.55, r2: 0.45, s, k: 0.25, ...hell },
    { a: [0, 3.85, 1.9], b: [0, ky - 0.15, kz - 0.25], r: 0.6, r2: 0.42 * Math.max(0.75, kopf), s: [0.85 * dick, 1, 1], k: 0.35, ...H },
    { a: [0, ky + 0.02, kz - 0.1], b: [0, ky - 0.02, kz + kl * 0.5], r: kr * 1.02, r2: kr * 0.78, s: [0.8, 0.86, 1], k: 0.16, ...H }, { a: [0, ky - 0.02, kz + kl * 0.5], b: [0, ky - 0.1, kz + kl * 0.95], r: kr * 0.74, r2: kr * 0.5, s: [0.78, 0.78, 1], k: 0.12, ...H },
    { a: [0, ky - kr * 1.0, kz - 0.05], b: [0, ky - kr * 1.05, kz + kl * 0.84], r: kr * 0.42, r2: kr * 0.27, s: [1.15, 0.7, 1], k: 0.1, ...hell }, { a: [0, ky - kr * 0.72, kz + 0.1], b: [0, ky - kr * 0.74, kz + kl * 0.72], r: kr * 0.3, r2: kr * 0.18, s: [1.2, 0.5, 1], k: 0.02, f: '#6d2a26', scharf: 1 },
    ...[1, -1].map((x) => ({ a: [x * kr * 0.5, ky + kr * 0.62, kz + kl * 0.22], b: [x * kr * 0.42, ky + kr * 0.5, kz + kl * 0.55], r: kr * 0.16, k: 0.08, ...H })), ...auge(kr * 0.66, ky + kr * 0.36, kz + kl * 0.26, 0.075 * kopf + 0.015),
    { a: [0, 3.3, -0.9], b: [0, 3.25, -3.3], r: 0.74, r2: 0.36, s: [0.8 * dick, 1, 1], k: 0.35, ...H }, { a: [0, 3.25, -3.3], b: [0, 3.35, -6.2], r: 0.36, r2: 0.07, s: [0.85, 1, 1], k: 0.2, ...H },
    ...beide((x, ph) => {
      const d = dick, b = (glied) => ({ bein: [art, 'hinten', ph, glied] });
      return [
        { a: [x * 0.5 * d, 3.1, -0.25], b: [x * 0.58 * d, 1.85, 0.5], r: 0.62 * d, r2: 0.32 * d, s: [0.75, 1, 1], k: 0.25, ...b(1), ...H }, { a: [x * 0.58 * d, 1.8, 0.48], b: [x * 0.58 * d, 0.85, -0.42], r: 0.3 * d, r2: 0.17 * d, k: 0.12, ...b(2), ...H },
        { a: [x * 0.58 * d, 0.85, -0.42], b: [x * 0.58 * d, 0.14, 0.0], r: 0.17 * d, r2: 0.14 * d, k: 0.08, ...b(3), ...H }, ...[-0.2, 0, 0.2].map((w) => ({ a: [x * 0.58 * d, 0.12, 0], b: [x * 0.58 * d + w * 1.4 * d, 0.07, 0.62], r: Math.max(0.1, 0.12 * d), r2: Math.max(0.075, 0.07 * d), k: 0.06, ...b(4), ...H })),
        { a: [x * 0.52 * d, 3.5, 1.75], b: [x * 0.6 * d, 3.5 - 0.55 * arm, 1.95], r: 0.15, r2: 0.09, k: 0.12, ...H }, { a: [x * 0.6 * d, 3.5 - 0.55 * arm, 1.95], b: [x * 0.5 * d, 3.45 - 0.62 * arm, 1.95 + 0.5 * arm], r: 0.085, r2: 0.055, k: 0.05, ...H },
        ...[-0.06, 0.06].map((w) => ({ a: [x * 0.5 * d, 3.45 - 0.62 * arm, 1.95 + 0.5 * arm], b: [x * 0.5 * d + w, 3.3 - 0.66 * arm, 2.1 + 0.5 * arm], r: 0.035, r2: 0.016, k: 0.02, ...dunkel })),
      ];
    }),
  ];
  const l = [netzAus(teile, fein), ...zaehne];
  for (const [x, ph] of [[1, 0], [-1, Math.PI]]) for (const w of [-0.2, 0, 0.2]) l.push(kegel([x * 0.58 * dick + w * 1.4 * dick, 0.1, 0.6], [x * 0.58 * dick + w * 1.5 * dick, 0.02, 0.82], 0.06 * dick, '#15100d', 0, 5, ...gelenke([art, 'hinten', ph, 4])));
  if (feder) for (let i = 0; i < 16; i++) { const t = i / 15, z = 2.6 - t * 8, y = z > 1.9 ? 4.9 - (2.6 - z) * 0.9 : 4.2 - Math.max(0, -z) * 0.12; l.push(kegel([0, y - 0.25, z], [0, y + 0.22, z - 0.4], 0.11, '#3a2417', 0.3, 4)); }
  return rumpf(verbinde(l), art);
}
// Säulenbeine für die großen Pflanzenfresser
const saeulen = (art, l, hoch, r, weite) => l.flatMap(([x, z, ph, vorn]) => { const b = (glied) => ({ bein: [art, vorn ? 'vorn' : 'hinten', ph, glied] }); return [{ a: [x * weite, hoch, z], b: [x * weite * 1.04, hoch * 0.48, z + 0.04], r: r * 1.3, r2: r * 0.86, k: r * 0.7, ...b(1), ...H }, { a: [x * weite * 1.04, hoch * 0.46, z + 0.04], b: [x * weite * 1.04, 0.22, z], r: r * 0.84, r2: r * 0.72, k: r * 0.4, ...b(2), ...H }, { a: [x * weite * 1.04, 0.13, z], b: [x * weite * 1.04, 0.12, z + r * 0.35], r: r * 0.78, s: [1, 0.5, 1], k: r * 0.2, ...b(3), ...H }]; });
const VIER = (zv, zh) => [[1, zv, 0, 1], [-1, zv, Math.PI, 1], [1, zh, 0, 0], [-1, zh, Math.PI, 0]];
const krallen = (art, l, weite, r, hoch) => l.flatMap(([x, z, ph, vorn]) => [-0.5, 0, 0.5].map((w) => kegel([x * weite * 1.04 + w * r, 0.12, z + r * 0.85], [x * weite * 1.04 + w * r * 1.2, 0.04, z + r * 1.35], r * 0.2, '#2a231c', 0, 5, ...gelenke([art, vorn ? 'vorn' : 'hinten', ph, 3]))));

function langhals() {
  const b = VIER(1.6, -1.5);
  return rumpf(verbinde([netzAus([
    { a: [0, 4.1, -1.6], b: [0, 4.7, 1.5], r: 1.45, r2: 1.5, s: [0.88, 1, 1], k: 0.7, ...H }, { a: [0, 3.5, -1.2], b: [0, 3.9, 1.3], r: 1.1, s: [0.9, 1, 1], k: 0.4, ...hell },
    { a: [0, 5.2, 2.2], b: [0, 7.4, 3.9], r: 1.02, r2: 0.62, k: 0.6, ...H }, { a: [0, 7.4, 3.9], b: [0, 9.9, 5.0], r: 0.62, r2: 0.42, k: 0.4, ...H }, { a: [0, 9.9, 5.0], b: [0, 11.3, 5.5], r: 0.42, r2: 0.34, k: 0.3, ...H },
    { a: [0, 11.55, 5.6], b: [0, 11.35, 6.5], r: 0.42, r2: 0.27, s: [0.85, 0.9, 1], k: 0.2, ...H }, { a: [0, 11.85, 5.8], b: [0, 11.7, 6.1], r: 0.2, s: [0.6, 1, 1], k: 0.14, ...H }, { a: [0, 11.18, 5.75], b: [0, 11.14, 6.45], r: 0.2, r2: 0.15, s: [1, 0.6, 1], k: 0.06, ...hell }, ...auge(0.3, 11.65, 5.95, 0.07),
    { a: [0, 4.0, -2.6], b: [0, 3.3, -5.6], r: 1.0, r2: 0.48, k: 0.5, ...H }, { a: [0, 3.3, -5.6], b: [0, 2.4, -9.6], r: 0.48, r2: 0.07, k: 0.3, ...H }, ...saeulen('langhals', b, 4.1, 0.52, 0.95),
  ], 0.2), ...krallen('langhals', b, 0.95, 0.52, 4.1)]), 'langhals');
}
function dreihorn() {
  const b = VIER(0.95, -1.15), kragen = new THREE.SphereGeometry(1.32, 26, 12, 0, 6.2832, 0, 1.15).toNonIndexed(); kragen.scale(1, 0.36, 1.06).rotateX(-2.2).translate(0, 2.45, 1.62); const l = [faerbe(kragen, '#ffffff', 1)];
  for (let i = 0; i < 13; i++) { const a = -0.35 + (i / 12) * (Math.PI + 0.7), x = Math.cos(a) * 1.26, y = Math.sin(a) * 1.22; l.push(kegel([x, 2.3 + y * 0.82, 1.4 - y * 0.42], [x * 1.17, 2.3 + y * 1.0, 1.28 - y * 0.5], 0.11, HORN, 0, 6)); }
  return rumpf(verbinde([netzAus([
    { a: [0, 1.95, -1.1], b: [0, 1.95, 0.8], r: 1.02, r2: 0.96, s: [0.92, 1, 1], k: 0.5, ...H }, { a: [0, 1.45, -0.8], b: [0, 1.45, 0.7], r: 0.75, s: [0.95, 0.9, 1], k: 0.3, ...hell }, { a: [0, 1.95, 1.2], b: [0, 1.95, 1.9], r: 0.72, r2: 0.62, k: 0.35, ...H },
    { a: [0, 1.95, 1.95], b: [0, 1.6, 2.9], r: 0.6, r2: 0.34, s: [0.82, 1, 1], k: 0.25, ...H }, { a: [0, 1.55, 2.9], b: [0, 1.3, 3.22], r: 0.27, r2: 0.1, s: [0.6, 1.1, 1], k: 0.1, ...dunkel }, { a: [0, 1.35, 2.1], b: [0, 1.28, 2.85], r: 0.3, r2: 0.2, s: [0.8, 0.7, 1], k: 0.1, ...hell }, ...auge(0.45, 2.05, 2.35, 0.065),
    { a: [0, 1.8, -1.7], b: [0, 1.2, -3.3], r: 0.6, r2: 0.1, k: 0.35, ...H }, ...saeulen('dreihorn', b, 1.75, 0.34, 0.68),
  ], 0.1), ...l, kegel([0.3, 2.3, 2.2], [0.52, 3.35, 3.35], 0.14, HORN, 0, 9), kegel([-0.3, 2.3, 2.2], [-0.52, 3.35, 3.35], 0.14, HORN, 0, 9), kegel([0, 1.9, 2.8], [0, 2.35, 3.1], 0.11, HORN, 0, 8), ...krallen('dreihorn', b, 0.68, 0.34, 1.75)]), 'dreihorn');
}
function stachel() {
  const b = VIER(1.15, -0.95), l = [], ruecken = (z) => (z < 0.9 ? 2.35 + 1.05 * Math.exp(-((z + 0.6) ** 2) / 3.2) : 2.87 - 1.12 * ((z - 0.9) / 1.4) ** 0.8);      // vorn folgen die Platten dem Hals
  for (let i = 0; i < 15; i++) {
    const z = 2.3 - i * 0.36, g = 0.95 * Math.exp(-((z + 0.7) ** 2) / 4) + 0.28, x = i % 2 ? 0.2 : -0.2, f = new THREE.Shape([[-0.32, 0], [-0.46, 0.42], [0, 1.1], [0.46, 0.42], [0.32, 0]].map(([u, w]) => new THREE.Vector2(u * g, w * g)));
    const p = new THREE.ExtrudeGeometry(f, { depth: 0.05, bevelEnabled: true, bevelSize: 0.03, bevelThickness: 0.03, bevelSegments: 1, steps: 1 }).toNonIndexed(); p.rotateY(-Math.PI / 2).rotateZ(-x * 0.9).translate(x, ruecken(z) - 0.22, z); p.deleteAttribute('uv'); l.push(faerbe(p, '#b5603a', 0.35));
  }
  for (const x of [1, -1]) for (const z of [-4.1, -4.6]) l.push(kegel([x * 0.1, 1.75, z], [x * 0.75, 2.25, z - 0.35], 0.09, ZAHN, 0, 7));
  return rumpf(verbinde([netzAus([
    { a: [0, 2.1, -0.9], b: [0, 1.85, 0.9], r: 1.12, r2: 0.82, s: [0.78, 1.08, 1], k: 0.5, ...H }, { a: [0, 1.5, -0.6], b: [0, 1.4, 0.8], r: 0.7, r2: 0.55, s: [0.8, 0.9, 1], k: 0.3, ...hell }, { a: [0, 1.6, 1.5], b: [0, 1.35, 2.5], r: 0.48, r2: 0.28, k: 0.3, ...H },
    { a: [0, 1.32, 2.6], b: [0, 1.18, 3.15], r: 0.24, r2: 0.14, s: [0.85, 1, 1], k: 0.12, ...H }, { a: [0, 1.14, 3.15], b: [0, 1.1, 3.26], r: 0.11, k: 0.04, ...dunkel }, ...auge(0.18, 1.4, 2.8, 0.04),
    { a: [0, 2.1, -1.7], b: [0, 1.75, -3.6], r: 0.66, r2: 0.25, k: 0.35, ...H }, { a: [0, 1.75, -3.6], b: [0, 1.8, -5.0], r: 0.25, r2: 0.06, k: 0.15, ...H }, ...saeulen('stachel', b, 1.8, 0.31, 0.6),
  ], 0.1), ...l, ...krallen('stachel', b, 0.6, 0.31, 1.8)]), 'stachel');
}
// Flügel: aG1 = [Schulterabstand, 0, 5, 0] schaltet im Shader den Flügelschlag ein
const FLUG = [0.2, 0, 5, 0];
function flugsaurier() {
  const l = [netzAus([
    { a: [0, 0, -0.35], b: [0, 0.03, 0.35], r: 0.16, r2: 0.22, s: [1, 0.9, 1], k: 0.1, ...H }, { a: [0, 0.1, 0.45], b: [0, 0.28, 0.85], r: 0.11, r2: 0.09, k: 0.1, ...H }, { a: [0, 0.32, 0.92], b: [0, 0.28, 1.2], r: 0.12, r2: 0.07, s: [0.7, 1, 1], k: 0.05, ...H },
    { a: [0, 0.28, 1.2], b: [0, 0.2, 2.0], r: 0.06, r2: 0.014, s: [0.7, 1, 1], k: 0.03, f: '#c98f3c' }, { a: [0, 0.22, 1.15], b: [0, 0.16, 1.85], r: 0.04, r2: 0.012, s: [0.7, 1, 1], k: 0.015, f: '#a8702c' }, { a: [0, 0.42, 0.85], b: [0, 0.72, 0.1], r: 0.075, r2: 0.016, s: [0.35, 1, 1], k: 0.06, f: '#c2512f' }, ...auge(0.075, 0.36, 0.98, 0.022),
    ...[1, -1].flatMap((x) => [{ a: [x * 0.09, -0.08, -0.35], b: [x * 0.12, -0.1, -0.85], r: 0.045, r2: 0.02, k: 0.04, ...H }]),
  ], 0.032)];
  for (const x of [1, -1]) {
    const P = [[0.14, 0.02, 0.3], [0.9, 0.06, 0.62], [1.5, 0.06, 0.5], [3.4, 0.02, -0.35], [2.1, 0, -0.22], [1.1, -0.01, -0.45], [0.14, 0, -0.5]].map(([a, b, c]) => [a * x, b, c]), idx = [[0, 1, 5], [0, 5, 6], [1, 2, 4], [1, 4, 5], [2, 3, 4]], p = [];
    // Haut unterteilen, damit sie sich beim Schlag biegt
    const teil = (a, b, c, t) => { if (!t) { p.push(...a, ...(x > 0 ? [...b, ...c] : [...c, ...b])); return; } const m = (u, v) => u.map((q, i) => (q + v[i]) / 2), d = m(a, b), e = m(b, c), f = m(c, a); teil(a, d, f, t - 1); teil(d, b, e, t - 1); teil(f, e, c, t - 1); teil(d, e, f, t - 1); };
    for (const [a, b, c] of idx) teil(P[a], P[b], P[c], 2); const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(p), 3)); g.computeVertexNormals(); l.push(faerbe(g, '#ffffff', 0.75, FLUG));
    for (const [a, b, r] of [[P[0], P[1], 0.05], [P[1], P[2], 0.042], [P[2], P[3], 0.03]]) { for (let k = 0; k < 4; k++) { const A = a.map((q, i) => q + (b[i] - q) * k / 4), B = a.map((q, i) => q + (b[i] - q) * (k + 1.15) / 4); const c = new THREE.CylinderGeometry(r * 0.8, r, new THREE.Vector3(...A).distanceTo(new THREE.Vector3(...B)), 6, 1).toNonIndexed(), v = new THREE.Vector3(...B).sub(new THREE.Vector3(...A)).normalize(); c.applyMatrix4(new THREE.Matrix4().compose(new THREE.Vector3((A[0] + B[0]) / 2, (A[1] + B[1]) / 2, (A[2] + B[2]) / 2), new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), v), new THREE.Vector3(1, 1, 1))); l.push(faerbe(c, '#ffffff', 0.9, FLUG)); } }
  }
  return verbinde(l);
}
// 13 = Rumpf im Wasser (nur der Schwanz schlägt), 14 = Ruderflosse mit [Ansatz x, z, 14, Phase]
const RUMPF = [0, 0, 13, 0];
function meeressaurier() {
  return netzAus([
    { a: [0, 0, -1.2], b: [0, 0, 1.0], r: 0.75, r2: 0.78, s: [1.15, 0.72, 1], k: 0.5, ...H }, { a: [0, -0.25, -0.9], b: [0, -0.25, 0.9], r: 0.55, s: [1.15, 0.6, 1], k: 0.25, ...hell }, { a: [0, 0.2, 1.5], b: [0, 1.0, 2.7], r: 0.42, r2: 0.26, k: 0.35, ...H }, { a: [0, 1.0, 2.7], b: [0, 2.3, 3.5], r: 0.26, r2: 0.18, k: 0.2, ...H }, { a: [0, 2.3, 3.5], b: [0, 2.9, 4.0], r: 0.18, r2: 0.16, k: 0.15, ...H },
    { a: [0, 2.98, 4.1], b: [0, 2.86, 4.65], r: 0.2, r2: 0.1, s: [0.9, 0.75, 1], k: 0.1, ...H }, ...auge(0.14, 3.05, 4.25, 0.035), { a: [0, 0, -1.6], b: [0, -0.05, -3.0], r: 0.45, r2: 0.06, k: 0.3, ...H },
    ...[[1, 0.8, 0], [-1, 0.8, 0], [1, -1.0, 2.4], [-1, -1.0, 2.4]].flatMap(([x, z, ph]) => [{ a: [x * 0.7, -0.15, z], b: [x * 1.9, -0.45, z - 0.5], r: 0.24, r2: 0.09, s: [1, 0.35, 1.3], k: 0.15, g1: [0.72, z, 14, ph], ...H }]),
  ].map((t) => ({ g1: RUMPF, ...t })), 0.095);
}

export const MODELLE = {
  trex: () => zweibeiner({ art: 'trex', kopf: 1.18, arm: 0.75, dick: 1.08, fein: 0.105 }), raptor: () => zweibeiner({ art: 'raptor', kopf: 0.72, arm: 2, dick: 0.66, fein: 0.085, feder: true }), langhals, dreihorn, stachel, flug: flugsaurier, meer: meeressaurier,
};
// masz: Bildgröße je Meter, wächst mit dem Gen GROESSE. ton: [Farbton, Sättigung, Helligkeit] als Grundton, Einzeltiere weichen leicht ab.
// gang: wie sich das Tier bewegt. schritt: Modellmeter je voller Phase bei vollem Ausschlag, bei Beinen aus dem Gangwerk. takt: volle Phasen je Sekunde bei vollem Ausschlag
const bein = (art) => ({ gang: 'lauf', schritt: schrittweite(art, 1) });
export const BILD = {
  trex: { masz: 0.476, ton: [0.07, 0.38, 0.24], ...bein('trex') }, raptor: { masz: 0.289, ton: [0.06, 0.5, 0.27], ...bein('raptor') }, langhals: { masz: 0.438, ton: [0.21, 0.2, 0.33], ...bein('langhals') }, dreihorn: { masz: 0.489, ton: [0.11, 0.3, 0.33], ...bein('dreihorn') }, stachel: { masz: 0.548, ton: [0.25, 0.32, 0.25], ...bein('stachel') },
  flug: { masz: 0.932, ton: [0.08, 0.3, 0.4], gang: 'flug', schritt: 7, hoehe: 6.5 }, meer: { masz: 0.66, ton: [0.53, 0.32, 0.27], gang: 'flosse', schritt: 5, tiefe: 0.14 },
};
export const HAUTMUSTER = /* glsl */`
  // Feine, unregelmäßige Höckerschuppen, darüber Falten und große Flecken
  // Gitterrauschen gedreht und verzogen, sonst stehen die Schuppen in Reihen wie Ziegel
  vec3 v = mat3(0.64, 0.60, -0.48, -0.77, 0.50, -0.40, 0.0, 0.62, 0.78) * vObj; v += (vec3(n3(vObj * 5.0), n3(vObj * 5.0 + 9.0), n3(vObj * 5.0 + 17.0)) - 0.5) * 0.28;
  float s1 = n3(v * 21.0), s2 = n3(v.zxy * 47.0 + 7.0), s = smoothstep(0.30, 0.62, s1) * 0.65 + smoothstep(0.32, 0.6, s2) * 0.35, gr = n3(vObj * 1.3), fa = n3(vObj * vec3(3.0, 15.0, 5.0)), fern = clamp(length(vViewPosition) / 30.0, 0.0, 1.0);
  float streif = smoothstep(0.50, 0.66, n3(vObj * vec3(0.7, 0.8, 3.0) + 4.0) + (gr - 0.5) * 0.25) * smoothstep(0.1, 0.6, vArt.x); c *= mix(0.74 + 0.40 * s, 1.0, fern * 0.7) * (0.74 + 0.50 * gr); c = mix(c, c * vec3(0.40, 0.33, 0.31), streif * 0.7); c *= 0.82 + 0.32 * fa; c = mix(c, c * vec3(1.16, 1.0, 0.82), smoothstep(0.4, 0.8, n3(vObj * 3.1 + 11.0)) * 0.5);
  c *= 0.72; falte = (s * 0.0045 + fa * 0.014) * (1.0 - fern * 0.8); rauh = 0.72 - 0.14 * s;`;
