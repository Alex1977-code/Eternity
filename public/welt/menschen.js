// Menschen aus Einzelteilen: Kopf, Glieder und jedes Kleidungsstück sind eigene Netze mit sauberen Kanten.
// Alles gibt es nah, mittel und fern. Frisuren, Hüte und Geräte stehen in zubehoer.js und hängen an denselben Knochen.
// Maße in Metern, Blick nach +z, Füße auf y = 0, die linke Seite liegt bei +x. Knochenpunkte wie in gang.js.
import * as THREE from 'three';
import { netzAus, verbinde } from './koerper.js';
import { gelenke, kennung, GANG } from './gang.js';

const F = new THREE.Color(), { sin, abs, min, max, hypot, PI } = Math; export const TAU = PI * 2;
export const weich = (a, b, x) => { const t = max(0, min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
// Farbzonen: Oberteil, Hose, Haut, Akzent kommen je Figur aus den Instanzwerten, der Rest ist feste Farbe
export const TOP = { ton: 1 }, HOSE = { hose: 1 }, HAUT = { haut: 1 }, AKZ = { akz: 1 }, fest = (f) => ({ f });
// Marken in aG2.w: Rock (folgt den Beinen), Auge (schließt sich), Mund (bewegt sich beim Reden), Ding (wächst nicht mit Bauch und Schultern)
export const ROCK = -1, AUGE = -2, MUND = -3, DING = -4;

// ---------- Grundformen ----------
export function eigen(g, z, { glied = null, marke = 0, leib = true } = {}) {
  if (!g.index) g.setIndex([...Array(g.attributes.position.count).keys()]); const n = g.attributes.position.count, c = new Float32Array(n * 3), a = new Float32Array(n * 4), g1 = new Float32Array(n * 4), g2 = new Float32Array(n * 4); F.set(z.f || '#ffffff');
  const rest = 1 - (z.ton || 0) - (z.hose || 0) - (z.haut || 0) - (z.akz || 0), m = max(F.r, F.g, F.b), G = glied ? gelenke(glied) : [[0, 0, 0, leib ? kennung('mensch', 'rumpf') : 0], [0, 0, 0, marke]];
  for (let i = 0; i < n; i++) { c.set([F.r * rest, F.g * rest, F.b * rest], i * 3); a.set([(z.ton || 0) * m, (z.hose || 0) * m, (z.haut || 0) * m, (z.akz || 0) * m], i * 4); g1.set(G[0], i * 4); g2.set(G[1], i * 4); }
  g.deleteAttribute('uv'); for (const [k, d, s] of [['color', c, 3], ['aArt', a, 4], ['aG1', g1, 4], ['aG2', g2, 4]]) g.setAttribute(k, new THREE.BufferAttribute(d, s)); return g;
}
export const kugel = (p, r, z, o = {}) => eigen(new THREE.IcosahedronGeometry(1, o.d ?? 1).scale(...(Array.isArray(r) ? r : [r, r, r])).translate(...p), z, o);
// Stab von a nach b, r2 am Ende
export function stab(a, b, r, r2, z, o = {}) {
  const A = new THREE.Vector3(...a), E = new THREE.Vector3(...b), l = A.distanceTo(E), g = new THREE.CylinderGeometry(r2, r, l, o.n || 6, 1); g.translate(0, l / 2, 0).applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), E.sub(A).normalize())).translate(...a); return eigen(g, z, o);
}
export const quader = (p, m, z, o = {}) => { const g = new THREE.BoxGeometry(...m); if (o.rx) g.rotateX(o.rx); if (o.ry) g.rotateY(o.ry); if (o.rz) g.rotateZ(o.rz); return eigen(g.translate(...p), z, o); };
// Gedrehte Form um die Hochachse: Punkte [Radius, Höhe, Tiefe/Breite, Versatz z], von innen nach außen oder oben nach unten
export function drehform(p, n, z, o = {}) {
  const pos = [], idx = [], N = n + 1; for (const [r, y, s = 1, dz = 0] of p) for (let j = 0; j <= n; j++) { const a = j / n * TAU, w = 1 + (o.falten ? o.falten(a, y) : 0); pos.push(sin(a) * r * w, y, Math.cos(a) * r * w * s + dz); }
  for (let i = 0; i < p.length - 1; i++) for (let j = 0; j < n; j++) { const a = i * N + j, b = a + 1, c = a + N, d = c + 1; idx.push(a, c, b, b, c, d); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(pos), 3)); g.setIndex(idx); g.computeVertexNormals();
  const q = g.attributes.normal, v = new THREE.Vector3(); for (let i = 0; i < p.length; i++) { const a = i * N, b = a + n; v.set(q.getX(a) + q.getX(b), q.getY(a) + q.getY(b), q.getZ(a) + q.getZ(b)).normalize(); q.setXYZ(a, v.x, v.y, v.z); q.setXYZ(b, v.x, v.y, v.z); }      // Naht glätten
  return eigen(g, z, o);
}
// Was an keinem Bein und keinem Arm hängt, bewegt sich mit dem Rumpf
export function rumpfKennung(g) { const a = g.attributes.aG1; for (let i = 0; i < a.count; i++) if (a.getZ(i) === 0 && a.getW(i) === 0) a.setW(i, kennung('mensch', 'rumpf')); return g; }
// Nur Dreiecke behalten, deren Mitte der Prüfung genügt
export function nur(g, ok) { const p = g.attributes.position, i = g.index.array, l = []; for (let k = 0; k < i.length; k += 3) if (ok((p.getX(i[k]) + p.getX(i[k + 1]) + p.getX(i[k + 2])) / 3, (p.getY(i[k]) + p.getY(i[k + 1]) + p.getY(i[k + 2])) / 3, (p.getZ(i[k]) + p.getZ(i[k + 1]) + p.getZ(i[k + 2])) / 3)) l.push(i[k], i[k + 1], i[k + 2]); g.setIndex(l); return g; }
// Ferne Fassung: jedes Volumen wird ein einfaches Prisma, das starr an seinem Knochen hängt
function prismen(teile, n = 5) {
  const l = [], OBEN = new THREE.Vector3(0, 1, 0); for (const t of teile) {
    if (t.fern === 0) continue; const b = t.b || t.a, r = max(0.034, t.r), r2 = max(0.03, t.r2 ?? t.r), s = t.s || [1, 1, 1], d = hypot(b[0] - t.a[0], b[1] - t.a[1], b[2] - t.a[2]), o = { glied: t.bein }, m = [0, 1, 2].map((i) => (t.a[i] + b[i]) / 2);
    if (d < 0.06) { l.push(eigen(new THREE.IcosahedronGeometry(1, 0).scale(r * s[0] * 1.08, r * s[1] * 1.08, r * s[2] * 1.08).translate(...m), t, o)); continue; }
    const g = new THREE.CylinderGeometry(r2, r, d + (r + r2) * 0.5, n, 1); g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(OBEN, new THREE.Vector3(...b).sub(new THREE.Vector3(...t.a)).normalize())).scale(...s).translate(...m); l.push(eigen(g, t, o));
  } return l;
}

// ---------- Körperteile: Listen aus Volumen ----------
const paar = (fn) => [fn(1, 0), fn(-1, PI)].flat(), B = (ph, glied) => ({ bein: ['mensch', 'bein', ph, glied] }), A = (ph, glied) => ({ bein: ['mensch', 'arm', ph, glied] });
// Schädel, Jochbögen, Kiefer, Brauenwulst, Nase mit Flügeln, Lippenwölbung. Die feinen Züge malt der Stoff dazu (wesen.js, MUSTER.mensch)
const KOPF = [
  { a: [0, 1.44, -0.014], b: [0, 1.575, -0.002], r: 0.057, r2: 0.05, k: 0.03, ...HAUT }, { a: [0, 1.708, -0.006], r: 0.098, s: [0.83, 1.04, 1.02], k: 0.03, ...HAUT }, { a: [0, 1.654, 0.034], r: 0.078, s: [0.83, 1.08, 0.92], k: 0.035, fern: 0, ...HAUT },
  { a: [0, 1.628, 0.07], r: 0.034, s: [1.15, 0.9, 0.95], k: 0.03, fern: 0, ...HAUT }, { a: [0, 1.584, 0.082], r: 0.0215, s: [1.1, 0.9, 0.9], k: 0.028, fern: 0, ...HAUT }, { a: [0, 1.703, 0.1], b: [0, 1.664, 0.122], r: 0.0085, r2: 0.0125, k: 0.014, fern: 0, ...HAUT }, { a: [0, 1.6585, 0.1235], r: 0.0125, k: 0.01, fern: 0, ...HAUT },
  ...[1, -1].flatMap((x) => [{ a: [x * 0.044, 1.6555, 0.071], r: 0.022, s: [1, 0.9, 0.9], k: 0.03, fern: 0, ...HAUT }, { a: [x * 0.062, 1.628, 0.018], b: [x * 0.02, 1.586, 0.074], r: 0.021, r2: 0.0175, k: 0.028, fern: 0, ...HAUT }, { a: [x * 0.0125, 1.655, 0.1165], r: 0.0088, k: 0.009, fern: 0, ...HAUT }, { a: [x * 0.013, 1.7125, 0.0965], b: [x * 0.05, 1.712, 0.08], r: 0.0115, k: 0.02, fern: 0, ...HAUT },
    { a: [x * 0.082, 1.694, -0.004], b: [x * 0.08, 1.658, 0.004], r: 0.021, r2: 0.013, s: [0.45, 1, 0.75], k: 0.01, fern: 0, ...HAUT }]),
];
// Augäpfel mit Lidern, Brauen und Lippen liegen als eigene kleine Flächen obenauf: So bleiben sie scharf. Iris, Wimpern und Lippenrot malt der Stoff
const lid = (x, oben) => eigen(new THREE.SphereGeometry(1, 10, 3, 0, TAU, 0, PI * (oben ? 0.36 : 0.26)).scale(0.0168, 0.0118, 0.0128).rotateX(oben ? 0.62 : PI - 0.5).rotateZ(oben ? -x * 0.06 : 0).translate(x * 0.0335, 1.6885, 0.0935), HAUT, { marke: AUGE });
const lippe = (y, z, b, h, t, ober) => { const g = new THREE.SphereGeometry(1, 12, 6).scale(b, h, t), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const q = p.getX(i) / b; p.setZ(i, p.getZ(i) - q * q * 0.010); p.setY(i, p.getY(i) * (1 - 0.55 * q * q) + (ober ? -0.0012 * Math.exp(-q * q * 18) : 0)); } g.computeVertexNormals(); return eigen(g.translate(0, y, z), { f: '#a8483c', haut: 0.72 }, ober ? {} : { marke: MUND }); };
const gesicht = () => [...[1, -1].flatMap((x) => [kugel([x * 0.0335, 1.6885, 0.0935], [0.0155, 0.0106, 0.0122], fest('#cfc6b8'), { marke: AUGE, d: 2 }), lid(x, true), lid(x, false), stab([x * 0.015, 1.7135, 0.1095], [x * 0.034, 1.7185, 0.1045], 0.0034, 0.0038, { f: '#000000', haut: 0.22 }, { n: 5 }), stab([x * 0.034, 1.7185, 0.1045], [x * 0.0535, 1.7125, 0.0885], 0.0038, 0.0018, { f: '#000000', haut: 0.22 }, { n: 5 })]), lippe(1.6262, 0.1035, 0.0215, 0.0048, 0.0075, true), lippe(1.6178, 0.102, 0.0185, 0.0056, 0.0078, false)];
const HAND = (x, ph) => [{ a: [x * 0.256, 0.885, 0.046], b: [x * 0.2575, 0.838, 0.061], r: 0.029, r2: 0.035, s: [0.55, 1, 1.12], k: 0.02, ...A(ph, 2), ...HAUT }, { a: [x * 0.258, 0.82, 0.066], b: [x * 0.252, 0.757, 0.078], r: 0.033, r2: 0.023, s: [0.5, 1, 1.15], k: 0.012, fern: 0, finger: 1, ...A(ph, 2), ...HAUT }, { a: [x * 0.251, 0.872, 0.078], b: [x * 0.242, 0.846, 0.098], r: 0.0165, r2: 0.0135, k: 0.014, fern: 0, ...A(ph, 2), ...HAUT }];
// Vier Finger und der Daumen, leicht gekrümmt wie bei einer ruhenden Hand
const finger = () => paar((x, ph) => { const o = { glied: ['mensch', 'arm', ph, 2], n: 5 }, l = []; for (let i = 0; i < 4; i++) { const z = 0.0405 + i * 0.0165, g = [0.82, 1, 1.06, 0.95][i], y = 0.826 - [0.004, 0, 0, 0.004][i], B2 = [x * 0.2565, y - 0.031 * g, z + 0.004], C2 = [x * 0.246, y - 0.066 * g, z + 0.009]; l.push(stab([x * 0.258, y + 0.012, z], B2, 0.0088, 0.0078, HAUT, o), stab(B2, C2, 0.008, 0.0058, HAUT, o), kugel(C2, 0.0058, HAUT, { ...o, d: 0 })); }
  const D = [x * 0.2435, 0.848, 0.0965], E2 = [x * 0.239, 0.82, 0.109], F2 = [x * 0.2365, 0.797, 0.112]; return [...l, stab(D, E2, 0.0125, 0.0098, HAUT, o), stab(E2, F2, 0.0098, 0.0068, HAUT, o), kugel(F2, 0.007, HAUT, { ...o, d: 0 })]; });
const UNTERARM = (x, ph) => [{ a: [x * 0.247, 1.16, -0.018], b: [x * 0.256, 0.9, 0.044], r: 0.041, r2: 0.027, k: 0.03, ...A(ph, 2), ...HAUT }], OBERARM = (x, ph) => [{ a: [x * 0.195, 1.415, 0], b: [x * 0.245, 1.16, -0.018], r: 0.054, r2: 0.041, k: 0.04, ...A(ph, 1), ...HAUT }];
const SCHIENBEIN = (x, ph) => [{ a: [x * 0.095, 0.52, 0.014], b: [x * 0.098, 0.36, -0.016], r: 0.051, r2: 0.052, k: 0.04, ...B(ph, 2), ...HAUT }, { a: [x * 0.098, 0.36, -0.016], b: [x * 0.1, 0.08, -0.016], r: 0.048, r2: 0.03, k: 0.04, ...B(ph, 2), ...HAUT }], OBERSCHENKEL = (x, ph) => [{ a: [x * 0.086, 0.92, 0], b: [x * 0.095, 0.53, 0.016], r: 0.086, r2: 0.056, k: 0.05, ...B(ph, 1), ...HAUT }];
const FUSS = (x, ph, z = HAUT, d = 1) => [{ a: [x * 0.1, 0.05, -0.042], r: 0.036 * d, k: 0.03, ...B(ph, 3), ...z }, { a: [x * 0.1, 0.058, 0.0], b: [x * 0.114, 0.03, 0.118], r: 0.04 * d, r2: 0.031 * d, s: [1.05, 0.82, 1], k: 0.03, ...B(ph, 3), ...z }];
const SOHLE = (x, ph, f) => [{ a: [x * 0.1, 0.014, -0.045], b: [x * 0.114, 0.014, 0.122], r: 0.045, r2: 0.039, s: [1, 0.32, 1], k: 0.01, fern: 0, ...B(ph, 3), f }], SCHAFT = (x, ph, z, bis = 0.34) => [{ a: [x * 0.099, bis, -0.014], b: [x * 0.1, 0.07, -0.014], r: 0.062, r2: 0.047, k: 0.03, ...B(ph, 2), ...z }];
const RUMPF = (z, d = 0) => [{ a: [0, 0.98, 0], b: [0, 1.15, 0], r: 0.126 + d, r2: 0.12 + d, s: [1.1, 1, 0.8], k: 0.07, ...z }, { a: [0, 1.15, 0], b: [0, 1.345, -0.004], r: 0.12 + d, r2: 0.14 + d, s: [1.14, 1, 0.8], k: 0.07, ...z }, { a: [-0.142, 1.418, -0.006], b: [0.142, 1.418, -0.006], r: 0.056 + d, k: 0.06, ...z }, { a: [0, 1.44, -0.008], b: [0, 1.47, -0.006], r: 0.075, r2: 0.06, k: 0.05, fern: 0, ...z }];
// lang: 0 kurz, 1 bis zum Handgelenk, 2 weit
const AERMEL = (z, lang, d = 0.01) => paar((x, ph) => [{ a: [x * 0.195, 1.415, 0], b: lang ? [x * 0.245, 1.16, -0.018] : [x * 0.222, 1.275, -0.01], r: 0.05 + d, r2: (lang ? 0.044 : 0.05) + d, k: 0.05, ...A(ph, 1), ...z }, ...(lang ? [{ a: [x * 0.247, 1.16, -0.018], b: [x * 0.2555, lang > 1 ? 0.95 : 0.925, 0.037], r: 0.043 + d, r2: (lang > 1 ? 0.062 : 0.032) + d, k: 0.03, ...A(ph, 2), ...z }] : [])]);
const HOSENBEIN = (z, weit = 0.012) => [{ a: [0, 0.985, 0], r: 0.126, s: [1.14, 0.9, 0.84], k: 0.06, ...z }, ...paar((x, ph) => [{ a: [x * 0.086, 0.92, 0], b: [x * 0.095, 0.53, 0.016], r: 0.088 + weit * 0.4, r2: 0.058 + weit, k: 0.05, ...B(ph, 1), ...z }, { a: [x * 0.095, 0.52, 0.014], b: [x * 0.1, 0.1, -0.012], r: 0.055 + weit, r2: 0.042 + weit, k: 0.04, ...B(ph, 2), ...z }])];

// Rock, Kittel, Mantel: folgt beim Gehen zum Teil den Beinen, beim Sitzen ganz (siehe schreite in gang.js)
export function rock(oben, unten, r0, r1, z, { n = 26, falten = 0.05, ringe = 6, saum = null, zacken = 0 } = {}) {
  const p = Array.from({ length: ringe + 1 }, (_, i) => { const t = i / ringe; return [r0 + (r1 - r0) * t ** 0.85, oben + (unten - oben) * t, 0.8 + 0.14 * t]; }), wurf = (a, y) => falten * weich(oben, unten, y) * (sin(a * 7 + 0.6) * 0.7 + sin(a * 11 + 2) * 0.3), teile = [drehform(p, n, z, { falten: wurf })];
  if (saum) teile.push(drehform([[r1 * 0.985, unten + (oben - unten) * 0.1, 0.94], [r1 * 1.012, unten + (oben - unten) * 0.09, 0.94], [r1 * 1.014, unten, 0.94]], n, saum, { falten: wurf }));
  const G = GANG.mensch.beine.bein; for (const g of teile) { const q = g.attributes.position, a = g.attributes.aG1, b = g.attributes.aG2; for (let i = 0; i < q.count; i++) { const x = q.getX(i), y = q.getY(i); if (zacken && y < unten + 0.02) q.setY(i, y + zacken * abs(sin(i * 2.4))); a.setXYZW(i, G.H[0], 0, max(0.002, min(1, abs(x) / 0.15) * 0.8 * weich(oben, oben - 0.2, y)), kennung('mensch', 'bein', x > 0 ? 0 : PI)); b.setXYZW(i, G.K[0], 0, 0, ROCK); } } return teile;
}
const guertel = (y, z, d = 0, n = 22) => drehform([[0.139 + d, y + 0.018, 0.78], [0.146 + d, y + 0.013, 0.78], [0.146 + d, y - 0.013, 0.78], [0.139 + d, y - 0.018, 0.78]], n, z), kragen = (z, r = 0.068) => drehform([[r - 0.013, 1.522, 1], [r - 0.001, 1.525, 1], [r + 0.012, 1.5, 1.02, 0.002], [r + 0.02, 1.474, 1.04, 0.005], [r + 0.014, 1.455, 1.04, 0.005]], 20, z);
// Loses Ende eines Schals: schmal am Hals, unten breiter, liegt in leichten Wellen auf der Brust
const tuchende = (x, y, l, z) => { const g = new THREE.BoxGeometry(1, 1, 1, 4, 7, 1), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const u = p.getX(i), t = 0.5 - p.getY(i), b = 0.034 + 0.018 * t; p.setXYZ(i, x + u * b + sin(t * 4 + x * 60) * 0.005, y - t * l, 0.094 + 0.026 * Math.sqrt(t) + sin(u * 9 + t * 2.5) * 0.0035 + p.getZ(i) * 0.011); } g.computeVertexNormals(); return eigen(g, z); };
const schal = (z) => [drehform([[0.062, 1.515], [0.083, 1.505], [0.09, 1.482, 1.02], [0.084, 1.458, 1.04]], 16, z), tuchende(0.046, 1.47, 0.2, z), tuchende(0.012, 1.465, 0.14, z)];

// ---------- Ganze Figuren ----------
// stufe 0 nah, 1 mittel, 2 fern. fl: Flächen (Listen aus Volumen, je Liste ein Netz mit sauberer Kante), zu: fertige Teile
// Rückgabe { schritte, fertig }: erst die Schritte (je ein paar Millisekunden), dann fertig(Ergebnisse). Kopf, Hände und nackte Glieder sind allen gemeinsam und werden nur einmal gebaut
const GEMEINSAM = new Map(), einmal = (k, bau) => { let g = GEMEINSAM.get(k); if (!g) GEMEINSAM.set(k, g = bau()); return g; };
let PORTRAET = false;      // feinste Fassung für die wenigen Menschen, die das Bild füllen
function figur(fl, zu, stufe) {
  const gross = PORTRAET && !stufe, G = gross ? 'P' : '';
  if (stufe === 2) return { schritte: [], fertig: () => verbinde([...prismen([...KOPF, ...fl.flat()]), eigen(new THREE.IcosahedronGeometry(1, 0).scale(0.098, 0.098, 0.106).translate(0, 1.735, -0.022), AKZ), ...zu(2)]) };      // fern trägt die Akzentfarbe das Haar
  const z = stufe ? 1.85 : gross ? 0.84 : 1, dick = (t) => (stufe && t.bein ? { ...t, r: max(t.r, 0.04), r2: max(t.r2 ?? t.r, 0.036), s: undefined } : t), bau = (f) => netzAus((stufe ? f.filter((t) => t.fern !== 0) : f.filter((t) => !t.finger)).map(dick), (f.fein ? 0.0165 * (stufe ? 1.3 : 1) : 0.027) * z, true);
  return { schritte: [() => einmal(`kopf${stufe}${G}`, () => netzAus(KOPF, stufe ? 0.027 : gross ? 0.0085 : 0.0135, true)), ...fl.map((f) => () => (f.name ? einmal(f.name + stufe + G, () => bau(f)) : bau(f)))], fertig: (l) => rumpfKennung(verbinde([...l, ...(stufe ? [] : [...gesicht(), ...(fl.some((f) => f.name === 'hand') ? finger() : [])]), ...zu(stufe)])) };
}
// stufe 'P': Porträt, sonst 0 nah, 1 mittel, 2 fern
export const trachtschritte = (name, stufe) => { PORTRAET = stufe === 'P'; try { return TRACHT[name](PORTRAET ? 0 : stufe); } finally { PORTRAET = false; } };
export const tracht = (name, stufe) => { const p = trachtschritte(name, stufe); return p.fertig(p.schritte.map((f) => f())); };
const benannt = (name, l, mehr) => Object.assign(l, { name }, mehr), HAENDE = () => benannt('hand', paar(HAND), { fein: true }), LEDER = fest('#4a3220'), DUNKEL = fest('#1c1714'), SEIL = fest('#8a6a42');
const nackteArme = () => benannt('arm', paar((x, ph) => [...UNTERARM(x, ph), ...OBERARM(x, ph)])), nackteBeine = () => benannt('bein', paar((x, ph) => [...OBERSCHENKEL(x, ph), ...SCHIENBEIN(x, ph)])), barfuss = () => benannt('fuss', paar((x, ph) => FUSS(x, ph))), schuhe = (z, d = 1.16) => paar((x, ph) => FUSS(x, ph, z, d)), sohlen = (f) => paar((x, ph) => SOHLE(x, ph, f)), stiefel = (z, bis) => paar((x, ph) => [...FUSS(x, ph, z, 1.18), ...SCHAFT(x, ph, z, bis)]);
const riemen = () => paar((x, ph) => [0.05, 0.085].map((y, i) => eigen(new THREE.TorusGeometry(0.037 + i * 0.004, 0.0055, 4, 12).rotateX(PI / 2 - 0.35 * (1 - i)).translate(x * (0.107 - i * 0.006), y, 0.055 - i * 0.055), LEDER, { glied: ['mensch', 'bein', ph, 3] })));
const N = (s) => (s === 2 ? 8 : s ? 14 : 26);      // Teilung gedrehter Teile je Stufe
const TRACHT = {
  // Fell über einer Schulter, Halskette in der Farbe des Volks
  fell: (s) => figur([RUMPF(HAUT), nackteArme(), HAENDE(), [...nackteBeine(), ...paar((x, ph) => FUSS(x, ph))], [{ a: [0, 1.0, 0], b: [0, 1.22, 0], r: 0.138, r2: 0.13, s: [1.12, 1, 0.84], k: 0.05, ...TOP }, { a: [0.03, 1.2, 0], b: [0.135, 1.43, 0], r: 0.118, r2: 0.075, s: [1, 1, 0.98], k: 0.05, ...TOP }]], (d) => [...rock(1.02, 0.6, 0.15, 0.215, TOP, { n: N(d), falten: 0.07, ringe: d ? 3 : 5, zacken: 0.06 }), ...(d ? [] : [guertel(1.03, SEIL, 0.013), ...Array.from({ length: 9 }, (_, i) => { const a = (i - 4) * 0.3; return kugel([sin(a) * 0.1, 1.432 - Math.cos(a * 1.4) * 0.028, Math.cos(a) * 0.092 + 0.012], 0.013, i % 2 ? AKZ : fest('#d9cba8')); })])], s),
  // Kurzer Kittel mit Gürtel und Borte
  kittel: (s) => figur([RUMPF(TOP, 0.008), AERMEL(TOP, 0), nackteArme(), HAENDE(), nackteBeine(), barfuss(), ...(s ? [] : [sohlen('#5a3f26')])], (d) => [...rock(1.02, 0.56, 0.143, 0.215, TOP, { n: N(d), ringe: d ? 3 : 6, saum: d ? null : AKZ }), ...(d > 1 ? [] : [guertel(1.035, AKZ, 0.006, N(d)), ...(d ? [] : [kragen(AKZ), ...riemen()])])], s),
  // Langes Gewand mit weiten Ärmeln
  gewand: (s) => figur([RUMPF(TOP, 0.012), AERMEL(TOP, 2, 0.014), HAENDE(), barfuss(), ...(s ? [] : [sohlen('#5a3f26')])], (d) => [...rock(1.03, 0.07, 0.148, 0.27, TOP, { n: N(d), falten: 0.075, ringe: d ? 4 : 9, saum: d ? null : AKZ }), ...(d > 1 ? [] : [guertel(1.045, AKZ, 0.012, N(d)), ...(d ? [] : [kragen(AKZ, 0.07)])])], s),
  // Hemd, Hose, Stiefel: Bauern, Handwerker
  hemd: (s) => figur([RUMPF(TOP, 0.01), AERMEL(TOP, 1), HAENDE(), HOSENBEIN(HOSE, 0.016), stiefel(LEDER, 0.3)], (d) => [...rock(1.0, 0.79, 0.152, 0.198, TOP, { n: N(d), ringe: 2, falten: 0.03 }), ...(d > 1 ? [] : [guertel(1.0, AKZ, 0.014, N(d)), ...(d ? [] : [kragen(TOP)])])], s),
  // Mieder und weiter Rock
  rock: (s) => figur([RUMPF(TOP, 0.006), AERMEL(TOP, 1, 0.006), HAENDE(), schuhe(LEDER)], (d) => [...rock(1.04, 0.14, 0.146, 0.31, HOSE, { n: N(d), falten: 0.08, ringe: d ? 4 : 8 }), ...(d > 1 ? [] : [guertel(1.05, AKZ, 0.006, N(d)), ...(d ? [] : schal(AKZ))])], s),
  // Pullover, Jeans, Turnschuhe
  pulli: (s) => figur([RUMPF(TOP, 0.01), AERMEL(TOP, 1, 0.011), HAENDE(), HOSENBEIN(HOSE), schuhe(fest('#d9d6cf'), 1.2), ...(s ? [] : [sohlen('#f2efe8')])], (d) => (d > 1 ? [] : [drehform([[0.14, 1.01, 0.82], [0.156, 0.995, 0.82], [0.169, 0.93, 0.82], [0.155, 0.915, 0.82]], N(d), TOP), ...(d ? [] : [kragen(AKZ, 0.064)])]), s),
  // Kurzärmelig, Brust in der zweiten Farbe
  shirt: (s) => figur([RUMPF(TOP, 0.007), AERMEL(TOP, 0, 0.012), nackteArme(), HAENDE(), HOSENBEIN(HOSE, 0.008), schuhe(DUNKEL, 1.16), ...(s ? [] : [sohlen('#e8e4da')])], (d) => (d > 1 ? [] : [drehform([[0.142, 1.01, 0.82], [0.152, 0.98, 0.82], [0.168, 0.915, 0.82]], N(d), TOP), ...(d ? [] : [kragen(AKZ, 0.062), drehform([[0.1555, 1.262, 0.8], [0.157, 1.24, 0.8], [0.1535, 1.205, 0.8]], 24, AKZ)])]), s),
  // Offene Jacke über hellem Hemd, Krawatte oder Tuch als Akzent
  jacke: (s) => figur([RUMPF(TOP, 0.016), AERMEL(TOP, 1, 0.015), HAENDE(), HOSENBEIN(HOSE, 0.01), schuhe(DUNKEL, 1.15)], (d) => [...rock(1.02, 0.83, 0.156, 0.192, TOP, { n: N(d), ringe: 2, falten: 0.01 }), ...(d > 1 ? [] : [quader([0, 1.31, 0.117], [0.085, 0.25, 0.02], fest('#e9e6de'), { rx: 0.04 }), quader([0, 1.3, 0.13], [0.026, 0.24, 0.012], AKZ, { rx: 0.04 }), ...(d ? [] : [kragen(fest('#e9e6de'), 0.06), ...[1, -1].map((x) => quader([x * 0.05, 1.36, 0.124], [0.028, 0.19, 0.014], TOP, { rx: 0.04, rz: x * 0.2 })), ...[1.14, 1.07].map((y) => kugel([0.02, y, 0.134], 0.008, DUNKEL, { d: 0 }))])])], s),
  // Bluse und knielanger Rock
  bluse: (s) => figur([RUMPF(TOP, 0.004), AERMEL(TOP, 1, 0.006), HAENDE(), nackteBeine(), schuhe(DUNKEL, 1.08)], (d) => [...rock(1.05, 0.5, 0.14, 0.225, HOSE, { n: N(d), falten: 0.05, ringe: d ? 3 : 6 }), ...(d > 1 ? [] : [guertel(1.05, AKZ, 0.001, N(d)), ...(d ? [] : [kragen(AKZ, 0.06)])])], s),
  // Langer Mantel mit Schal
  mantel: (s) => figur([RUMPF(TOP, 0.02), AERMEL(TOP, 1, 0.018), HAENDE(), HOSENBEIN(HOSE, 0.008), schuhe(DUNKEL, 1.18)], (d) => [...rock(1.04, 0.42, 0.157, 0.225, TOP, { n: N(d), falten: 0.025, ringe: d ? 3 : 6 }), ...(d > 1 ? [] : [...schal(AKZ), ...(d ? [] : [guertel(1.05, TOP, 0.018), ...[1.3, 1.2, 1.1, 0.95].map((y) => kugel([0.035, y, 0.137 + (1.3 - y) * 0.05], 0.009, DUNKEL, { d: 0 }))])])], s),
  // Enger Anzug der späten Zeit mit Bahnen in der Farbe des Volks
  anzug: (s) => figur([RUMPF(TOP, 0.004), AERMEL(TOP, 1, 0.004), HAENDE(), HOSENBEIN(HOSE, 0.002), stiefel(TOP, 0.26)], (d) => (d > 1 ? [] : [guertel(1.0, AKZ, 0.006, N(d)), kragen(AKZ, 0.058), ...[1, -1].map((x) => quader([x * 0.07, 1.26, 0.112], [0.018, 0.26, 0.016], AKZ, { rx: 0.06, rz: -x * 0.16 }))]), s),
  // Maschinenkörper: Schalen aus Keramik, dunkle Gelenke, Sichtband statt Gesicht
  maschine: (s) => {
    const K = { ton: 1 }, G = fest('#23282e'), kopf = [eigen(new THREE.SphereGeometry(1, s ? 10 : 22, s ? 7 : 16).scale(0.095, 0.118, 0.108).translate(0, 1.69, 0.008), K), eigen(new THREE.SphereGeometry(1, s ? 8 : 20, s ? 2 : 6, PI * 0.18, PI * 0.64, PI * 0.36, PI * 0.2).scale(0.099, 0.122, 0.112).translate(0, 1.69, 0.008), AKZ), stab([0, 1.44, 0], [0, 1.6, 0], 0.036, 0.034, G, { n: 8 })];
    const l = [[{ a: [0, 1.2, 0], b: [0, 1.36, 0], r: 0.135, r2: 0.142, s: [1.16, 1, 0.82], k: 0.04, ...K }, { a: [-0.15, 1.42, 0], b: [0.15, 1.42, 0], r: 0.062, k: 0.05, ...K }], [{ a: [0, 1.02, 0], b: [0, 1.2, 0], r: 0.1, s: [1.05, 1, 0.8], k: 0.03, ...G }], [{ a: [0, 0.97, 0], r: 0.122, s: [1.15, 0.75, 0.85], k: 0.03, ...K }],
      paar((x, ph) => [{ a: [x * 0.2, 1.42, 0], r: 0.066, k: 0.01, ...A(ph, 1), ...K }, { a: [x * 0.215, 1.35, -0.004], b: [x * 0.242, 1.2, -0.014], r: 0.047, r2: 0.042, k: 0.02, ...A(ph, 1), ...K }, { a: [x * 0.25, 1.1, 0], b: [x * 0.256, 0.92, 0.04], r: 0.046, r2: 0.034, k: 0.02, ...A(ph, 2), ...K }]), paar((x, ph) => [{ a: [x * 0.246, 1.155, -0.018], r: 0.04, k: 0.01, ...A(ph, 2), ...G }, ...HAND(x, ph).map((t) => ({ ...t, haut: 0, ...G }))]),
      paar((x, ph) => [{ a: [x * 0.088, 0.88, 0], b: [x * 0.094, 0.6, 0.014], r: 0.078, r2: 0.056, k: 0.02, ...B(ph, 1), ...K }, { a: [x * 0.097, 0.42, -0.006], b: [x * 0.1, 0.13, -0.014], r: 0.056, r2: 0.04, k: 0.02, ...B(ph, 2), ...K }, ...FUSS(x, ph, K, 1.15)]), paar((x, ph) => [{ a: [x * 0.095, 0.515, 0.014], r: 0.047, k: 0.01, ...B(ph, 2), ...G }, { a: [x * 0.1, 0.1, -0.015], r: 0.034, k: 0.01, ...B(ph, 2), ...G }])];
    if (s === 2) return { schritte: [], fertig: () => rumpfKennung(verbinde([...prismen(l.flat()), ...kopf])) }; return { schritte: l.map((f) => () => netzAus(s ? f.filter((t) => t.fern !== 0).map((t) => ({ ...t, r: max(t.r, 0.04), r2: max(t.r2 ?? t.r, 0.036), s: undefined })) : f, 0.026 * (s ? 1.8 : 1), true)), fertig: (t) => rumpfKennung(verbinde([...t, ...kopf, ...(s ? [] : [kugel([0, 1.3, 0.113], [0.026, 0.026, 0.012], AKZ, { d: 2 })])])) };
  },
};
export const TRACHTEN = Object.keys(TRACHT);
