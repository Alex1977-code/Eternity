// Was Menschen unterscheidet und was sie in der Hand haben: Frisuren, Bärte, Hüte und kleine Geräte.
// Jedes Stück ist ein eigenes kleines Instanz-Netz und hängt an denselben Knochen wie die Figur (gleiche Instanzwerte).
import * as THREE from 'three';
import { netzAus, verbinde } from './koerper.js';
import { bartschale } from './kopf.js';
import { eigen, kugel, stab, quader, drehform, rock, rumpfKennung, nur, weich, fest, TOP, AKZ, HAUT, TAU, DING } from './menschen.js';

const { sin, cos, PI } = Math, DUNKEL = fest('#1c1714');
// ---------- Frisuren und Bärte ----------
// Die Haarfarbe liegt im Ton des Oberteils, bei Hüten ist das die Hutfarbe und der Akzent das Band. Die Kappe reicht über die Ohren
const KAPPE = [{ a: [0, 1.722, -0.014], r: 0.1035, s: [0.89, 1.04, 1.04], k: 0.02, ...TOP }, { a: [0, 1.665, -0.052], r: 0.08, s: [1, 1, 0.9], k: 0.03, ...TOP }, ...[1, -1].map((x) => ({ a: [x * 0.079, 1.683, -0.018], r: 0.0235, s: [0.52, 1.3, 1], k: 0.02, ...TOP }))], haar = (l, z = 0.0165) => rumpfKennung(netzAus(l, z, true)), zusammen = (...l) => rumpfKennung(verbinde(l.flat()));
const locke = (n, r, weit, hoch = 0) => Array.from({ length: n }, (_, i) => { const y = 1 - (i + 0.5) / n * 1.25, q = Math.sqrt(1 - y * y), a = i * 2.4; return { a: [cos(a) * q * weit * 0.93, 1.71 + y * weit + hoch, sin(a) * q * weit - 0.02], r, k: 0.012, ...TOP }; }).filter((t) => !(t.a[2] > 0.045 && t.a[1] < 1.745));
const bart = (stark, voll) => { const g = eigen(bartschale(stark), TOP), d = g.attributes.dichte.array, a = g.attributes.aArt; for (let i = 0; i < d.length; i++) { const w = voll(d[i]); a.setX(i, w); a.setZ(i, 1 - w); } g.deleteAttribute('dichte'); return g; };
export const HAAR = {
  kurz: () => haar([...KAPPE, { a: [-0.04, 1.775, 0.06], b: [0.05, 1.782, 0.052], r: 0.026, k: 0.025, ...TOP }]),
  wirr: () => haar([...KAPPE, // Büschel liegen in Wirbeln am Kopf, statt wie Zacken einer Krone abzustehen
    ...Array.from({ length: 24 }, (_, i) => { const a = i * 2.4, q = 0.018 + 0.078 * Math.sqrt((i + 0.5) / 24), y = 1.716 + Math.sqrt(Math.max(0, 0.0112 - q * q * 0.95)), w = a + 1.1 + (i % 3) * 0.5; return { a: [cos(a) * q, y, sin(a) * q - 0.016], b: [cos(a) * q * 1.12 + cos(w) * 0.03, y + 0.013 - (i % 4) * 0.006, sin(a) * q * 1.12 + sin(w) * 0.03 - 0.018], r: 0.019, r2: 0.007, k: 0.012, ...TOP }; })]),
  lang: () => haar([...KAPPE, { a: [0, 1.66, -0.062], b: [0, 1.4, -0.1], r: 0.083, r2: 0.07, s: [1.16, 1, 0.55], k: 0.03, ...TOP }, ...[1, -1].map((x) => ({ a: [x * 0.078, 1.73, 0.02], b: [x * 0.1, 1.46, 0.022], r: 0.03, r2: 0.024, s: [0.75, 1, 1.15], k: 0.025, ...TOP })), { a: [0.005, 1.79, 0.045], b: [0.066, 1.745, 0.062], r: 0.022, k: 0.02, ...TOP }]),
  zopf: () => zusammen(haar([...KAPPE, { a: [0, 1.735, -0.108], r: 0.034, k: 0.02, ...TOP }, ...Array.from({ length: 5 }, (_, i) => ({ a: [0.006 * (i % 2 ? 1 : -1), 1.69 - i * 0.052, -0.132 - i * 0.004], r: 0.031 - i * 0.003, s: [1, 1.1, 0.8], k: 0.016, ...TOP }))], 0.0145), kugel([0, 1.46, -0.148], [0.018, 0.012, 0.018], AKZ)),
  dutt: () => haar([...KAPPE, { a: [0, 1.818, -0.052], r: 0.047, s: [1, 0.85, 1], k: 0.012, ...TOP }, ...[1, -1].map((x) => ({ a: [x * 0.075, 1.74, 0.03], b: [x * 0.086, 1.65, 0.02], r: 0.016, r2: 0.008, k: 0.015, ...TOP }))]),
  locken: () => haar([...KAPPE, ...locke(46, 0.03, 0.112)], 0.0155), wolke: () => haar([...KAPPE, ...locke(40, 0.048, 0.14, 0.012)], 0.018),
  kranz: () => haar([{ a: [0, 1.675, -0.052], r: 0.077, s: [1.06, 0.62, 0.9], k: 0.02, ...TOP }, ...[1, -1].map((x) => ({ a: [x * 0.078, 1.69, -0.01], b: [x * 0.06, 1.685, -0.07], r: 0.023, k: 0.02, ...TOP }))]),
  kamm: () => haar(Array.from({ length: 8 }, (_, i) => { const a = -0.75 + i * 0.3; return { a: [0, 1.7 + cos(a) * 0.1, -sin(a) * 0.1], b: [0, 1.7 + cos(a) * 0.158, -sin(a) * 0.158], r: 0.019, r2: 0.01, k: 0.014, ...TOP }; })),
  zoepfe: () => zusammen(haar([...KAPPE, ...[1, -1].flatMap((x) => Array.from({ length: 4 }, (_, i) => ({ a: [x * (0.096 + i * 0.006), 1.66 - i * 0.05, 0], r: 0.026 - i * 0.003, k: 0.014, ...TOP })))], 0.0145), ...[1, -1].map((x) => kugel([x * 0.116, 1.485, 0], 0.016, AKZ))),
  // Bärte liegen als Schale auf dem Gesicht (kopf.js) und laufen am Rand in die Haut aus; der Vollbart hängt dazu vom Kinn herab, Stoppeln lassen die Haut durchscheinen
  vollbart: () => zusammen(haar([{ a: [0, 1.581, 0.086], r: 0.033, s: [1.15, 1, 0.8], k: 0.03, ...TOP }, { a: [0, 1.57, 0.085], b: [0, 1.49, 0.088], r: 0.036, r2: 0.014, s: [1.1, 1, 0.75], k: 0.03, ...TOP }], 0.0125), bart(0.0095, (d) => 0.98 * weich(0.2, 0.7, d))),
  stoppel: () => zusammen(bart(0.0016, (d) => 0.66 * weich(0.2, 1, d))),
  schnurr: () => haar([1, -1].map((x) => ({ a: [x * 0.004, 1.634, 0.109], b: [x * 0.037, 1.624, 0.092], r: 0.0085, r2: 0.0042, k: 0.008, ...TOP })), 0.0085),
};

// ---------- Hüte und Umhang ----------
const krempe = (r, y, hoch, z, n = 22) => drehform([[0, y + hoch, 1, -0.01], [0.07, y + hoch, 1.1, -0.01], [0.092, y + hoch * 0.82, 1.1, -0.01], [0.099, y, 1.1, -0.01], [r, y - 0.018, 1.02, -0.01], [r * 0.99, y - 0.026, 1.02, -0.01], [0.095, y - 0.012, 1.1, -0.01]], n, z), band = (y, z) => drehform([[0.099, y + 0.03, 1.1, -0.01], [0.103, y + 0.026, 1.1, -0.01], [0.103, y + 0.003, 1.1, -0.01]], 20, z), GOLD = fest('#e0ac3c');
export const HUT = {
  strohhut: () => zusammen(krempe(0.2, 1.755, 0.085, fest('#caa763')), band(1.757, AKZ)), filzhut: () => zusammen(krempe(0.155, 1.76, 0.1, TOP), band(1.762, AKZ)),
  kopftuch: () => haar([{ a: [0, 1.735, -0.018], r: 0.1085, s: [0.92, 0.968, 1.023], k: 0.02, ...TOP }, { a: [0, 1.66, -0.06], b: [0, 1.5, -0.1], r: 0.084, r2: 0.05, s: [1.15, 1, 0.6], k: 0.03, ...TOP }, ...[1, -1].map((x) => ({ a: [x * 0.083, 1.7, 0.0], b: [x * 0.074, 1.57, 0.02], r: 0.03, r2: 0.03, s: [0.6, 1, 1.3], k: 0.02, ...TOP }))]),
  muetze: () => zusammen(drehform([[0.1, 1.77, 1.09, -0.01], [0.106, 1.765, 1.09, -0.01], [0.107, 1.735, 1.09, -0.01], [0.101, 1.725, 1.09, -0.01]], 20, AKZ), drehform([[0, 1.852, 1.08, -0.014], [0.045, 1.842, 1.08, -0.013], [0.082, 1.805, 1.08, -0.01], [0.1, 1.755, 1.09, -0.01]], 18, TOP)),
  stirnband: () => zusammen(drehform([[0.092, 1.765, 1.12, -0.008], [0.101, 1.758, 1.1, -0.008], [0.103, 1.737, 1.1, -0.008], [0.094, 1.73, 1.1, -0.008]], 20, AKZ), ...[-0.15, 0.12].map((w, i) => eigen(new THREE.SphereGeometry(1, 6, 5).scale(0.016, 0.085, 0.004).translate(0, 0.08, 0).rotateX(-0.35).rotateZ(w).translate(0.03 * i - 0.01, 1.775, -0.095), i ? fest('#e8e0cf') : AKZ))),
  helm: () => zusammen(drehform([[0, 1.852, 1.08, -0.012], [0.05, 1.838, 1.08, -0.012], [0.092, 1.795, 1.08, -0.012], [0.108, 1.735, 1.08, -0.012], [0.11, 1.71, 1.08, -0.012], [0.102, 1.705, 1.08, -0.012]], 20, fest('#8e939a')), quader([0, 1.855, -0.02], [0.012, 0.03, 0.16], AKZ), quader([0, 1.697, 0.108], [0.014, 0.05, 0.008], fest('#8e939a'), { rx: -0.3 })),
  schutzhelm: () => zusammen(drehform([[0, 1.85, 1.08, -0.01], [0.05, 1.84, 1.08, -0.01], [0.095, 1.8, 1.08, -0.01], [0.108, 1.752, 1.1, -0.01], [0.128, 1.744, 1.16, 0], [0.126, 1.738, 1.16, 0]], 20, TOP), quader([0, 1.847, -0.01], [0.03, 0.016, 0.17], TOP)),
  schirmmuetze: () => zusammen(drehform([[0, 1.828, 1.08, -0.012], [0.05, 1.82, 1.08, -0.012], [0.09, 1.79, 1.08, -0.012], [0.104, 1.745, 1.08, -0.012], [0.1, 1.738, 1.08, -0.012]], 18, TOP), eigen(new THREE.SphereGeometry(1, 12, 4, 0, PI, 0, PI / 2).scale(0.075, 0.014, 0.09).rotateX(0.12).translate(0, 1.744, 0.085), AKZ)),
  zylinder: () => zusammen(drehform([[0, 1.925, 1.08, -0.01], [0.092, 1.925, 1.08, -0.01], [0.086, 1.85, 1.08, -0.01], [0.093, 1.762, 1.08, -0.01], [0.148, 1.755, 1.04, -0.01], [0.15, 1.748, 1.04, -0.01], [0.09, 1.748, 1.08, -0.01]], 22, TOP), band(1.765, AKZ)),
  haube: () => zusammen(haar([{ a: [0, 1.737, -0.02], r: 0.111, s: [0.93, 0.95, 1.0], k: 0.02, f: '#e6e0d2' }, { a: [0, 1.68, -0.06], r: 0.088, k: 0.03, f: '#e6e0d2' }], 0.0175), drehform([[0.096, 1.772, 1.14, -0.004], [0.108, 1.768, 1.12, -0.004], [0.106, 1.748, 1.12, -0.004]], 18, AKZ)),
  krone: () => zusammen(drehform([[0.101, 1.775, 1.1, -0.01], [0.106, 1.775, 1.1, -0.01], [0.103, 1.74, 1.1, -0.01], [0.098, 1.735, 1.1, -0.01]], 20, GOLD), ...Array.from({ length: 8 }, (_, i) => { const a = i / 8 * TAU; return [eigen(new THREE.ConeGeometry(0.018, 0.05, 4).translate(sin(a) * 0.1035, 1.795, cos(a) * 0.114 - 0.01), GOLD), kugel([sin(a) * 0.1065, 1.757, cos(a) * 0.117 - 0.01], 0.009, AKZ, { d: 0 })]; }).flat()),
  reif: () => zusammen(drehform([[0.096, 1.76, 1.1, -0.008], [0.102, 1.756, 1.1, -0.008], [0.102, 1.742, 1.1, -0.008], [0.096, 1.738, 1.1, -0.008]], 20, GOLD)),
  umhang: () => zusammen(...rock(1.47, 0.34, 0.14, 0.27, AKZ, { n: 24, falten: 0.07, ringe: 8 }).map((g) => {
    nur(g, (x, y, z) => z < 0.03); const p = g.attributes.position, a = g.attributes.aG1, b = g.attributes.aG2; for (let k = 0; k < p.count; k++) { const o = weich(1.3, 1.47, p.getY(k)); p.setX(k, p.getX(k) * (1 + 0.3 * o)); p.setZ(k, p.getZ(k) * (1.02 - 0.25 * o) - 0.012); a.setZ(k, 0); a.setW(k, 0); b.setXYZW(k, 0, 0, 0, 0); } return g;
  })),
};

// ---------- Geräte ----------
// hand: hängt an der rechten Hand. Bei waagerechtem Unterarm zeigt +z der Ruhelage nach oben und −y nach vorn.
// leib: hängt vor der Brust am Rumpf. boden: steht bei der Figur auf der Erde. licht: leuchtet bei Nacht
const HOLZ = fest('#7a5734'), HELL = fest('#b08a56'), EISEN = fest('#7d838a'), PAPIER = fest('#e9e1cb'), R = { glied: ['mensch', 'arm', PI, 2] }, HX = -0.254, HY = 0.795, HZ = 0.078;
const griff = (z0, z1, r = 0.013, z = HOLZ) => stab([HX, HY, HZ + z0], [HX, HY, HZ + z1], r, r * 0.9, z, { ...R, n: 6 });
const korb = (x, y, z) => [eigen(new THREE.CylinderGeometry(0.145, 0.105, 0.16, 12, 1, true).translate(x, y + 0.08, z), fest('#a67c43')), eigen(new THREE.TorusGeometry(0.146, 0.014, 5, 14).rotateX(PI / 2).translate(x, y + 0.16, z), fest('#8a6233')), eigen(new THREE.CylinderGeometry(0.1, 0.1, 0.01, 10).translate(x, y + 0.01, z), fest('#7a5730')), ...[['#b8402c', 0.04, 0.03], ['#c98a2c', -0.05, 0.01], ['#6f8f36', 0, -0.055], ['#b8402c', -0.02, 0.065], ['#c98a2c', 0.062, -0.035]].map(([f, a, b]) => kugel([x + a, y + 0.135, z + b], 0.048, fest(f)))];
export const GERAET = {
  hacke: { wo: 'hand', bau: () => [griff(-0.45, 0.68), quader([HX, HY - 0.085, HZ + 0.66], [0.1, 0.17, 0.014], EISEN, { ...R, rx: 0.25 })] },
  hammer: { wo: 'hand', bau: () => [griff(-0.07, 0.26), quader([HX, HY, HZ + 0.27], [0.052, 0.14, 0.055], EISEN, R)] },
  axt: { wo: 'hand', bau: () => [griff(-0.1, 0.42), quader([HX, HY - 0.065, HZ + 0.38], [0.016, 0.12, 0.1], EISEN, R)] },
  speer: { wo: 'hand', bau: () => [griff(-1.1, 0.95, 0.012, HELL), eigen(new THREE.ConeGeometry(0.026, 0.16, 5).rotateX(PI / 2).translate(HX, HY, HZ + 1.02), EISEN, R), stab([HX, HY, HZ + 0.86], [HX, HY, HZ + 0.93], 0.019, 0.019, AKZ, { ...R, n: 6 })] },
  stock: { wo: 'hand', bau: () => [griff(-1.08, 0.1, 0.014), eigen(new THREE.TorusGeometry(0.04, 0.013, 5, 9, PI).rotateZ(-PI / 2).rotateY(PI / 2).rotateX(PI / 2).translate(HX, HY - 0.04, HZ + 0.1), HOLZ, R)] },
  fackel: { wo: 'hand', bau: () => [griff(-0.18, 0.3, 0.016), stab([HX, HY, HZ + 0.27], [HX, HY, HZ + 0.36], 0.026, 0.034, fest('#3a2416'), { ...R, n: 7 })] },
  flamme: { wo: 'hand', licht: true, bau: () => [eigen(new THREE.SphereGeometry(1, 7, 6).scale(0.045, 0.045, 0.085).translate(HX, HY, HZ + 0.43), fest('#ff9a30'), R), eigen(new THREE.ConeGeometry(0.034, 0.15, 6).rotateX(PI / 2).translate(HX, HY, HZ + 0.53), fest('#ff6a18'), R)] },
  laterne: { wo: 'hand', bau: () => [eigen(new THREE.TorusGeometry(0.035, 0.005, 4, 9).translate(HX, HY, HZ - 0.06), DUNKEL, R), quader([HX, HY, HZ - 0.1], [0.085, 0.085, 0.014], DUNKEL, R), quader([HX, HY, HZ - 0.235], [0.085, 0.085, 0.014], DUNKEL, R), ...[[1, 1], [1, -1], [-1, 1], [-1, -1]].map(([a, b]) => stab([HX + a * 0.037, HY + b * 0.037, HZ - 0.235], [HX + a * 0.037, HY + b * 0.037, HZ - 0.1], 0.005, 0.005, DUNKEL, { ...R, n: 4 }))] },
  docht: { wo: 'hand', licht: true, bau: () => [quader([HX, HY, HZ - 0.168], [0.052, 0.052, 0.1], fest('#ffc46a'), R)] },
  handy: { wo: 'hand', bau: () => [quader([HX + 0.004, HY - 0.035, HZ + 0.012], [0.078, 0.15, 0.011], fest('#15171a'), R)] },
  schirm: { wo: 'hand', licht: true, bau: () => [quader([HX + 0.004, HY - 0.035, HZ + 0.019], [0.068, 0.135, 0.003], fest('#9fd0ff'), R)] },
  angel: { wo: 'hand', bau: () => { const s = [HX, HY - 1.15, HZ + 0.95]; return [stab([HX, HY + 0.16, HZ - 0.13], s, 0.013, 0.005, HELL, { ...R, n: 5 }), stab(s, [HX, HY - 1.2, HZ - 0.45], 0.0035, 0.0035, fest('#dfe6ea'), { ...R, n: 3 }), kugel([HX, HY - 1.2, HZ - 0.46], 0.022, fest('#c8402c'), R)]; } },
  kelle: { wo: 'hand', bau: () => [stab([HX, HY + 0.04, HZ], [HX, HY - 0.3, HZ - 0.06], 0.009, 0.008, HOLZ, { ...R, n: 5 }), kugel([HX, HY - 0.32, HZ - 0.06], [0.034, 0.034, 0.02], HOLZ, R)] },
  pinsel: { wo: 'hand', bau: () => [stab([HX, HY + 0.05, HZ - 0.02], [HX, HY - 0.15, HZ + 0.03], 0.0075, 0.006, HELL, { ...R, n: 5 }), kugel([HX, HY - 0.17, HZ + 0.035], [0.012, 0.03, 0.012], AKZ, R)] },
  feder: { wo: 'hand', bau: () => [stab([HX + 0.02, HY - 0.05, HZ - 0.06], [HX - 0.02, HY, HZ + 0.15], 0.004, 0.012, PAPIER, { ...R, n: 4 })] },
  krug: { wo: 'hand', bau: () => [stab([HX, HY - 0.05, HZ - 0.035], [HX, HY - 0.05, HZ + 0.085], 0.042, 0.038, fest('#9a5f3a'), { ...R, n: 9 }), eigen(new THREE.TorusGeometry(0.03, 0.008, 4, 8).rotateY(PI / 2).translate(HX, HY, HZ + 0.025), fest('#9a5f3a'), R)] },
  brot: { wo: 'hand', bau: () => [kugel([HX + 0.01, HY - 0.035, HZ + 0.015], [0.034, 0.055, 0.03], fest('#b97a3a'), R)] },
  floete: { wo: 'leib', bau: () => [stab([0, 1.617, 0.128], [-0.02, 1.4, 0.42], 0.011, 0.013, HELL, { n: 7 })] },
  tuba: { wo: 'leib', bau: () => [drehform([[0.155, 1.785, 1, 0.22], [0.16, 1.78, 1, 0.22], [0.07, 1.55, 1, 0.22], [0.06, 1.3, 1, 0.22], [0.03, 1.12, 1, 0.22]], 14, GOLD), eigen(new THREE.TorusGeometry(0.1, 0.022, 6, 14).rotateY(PI / 2).translate(0, 1.22, 0.22), GOLD)] },
  buch: { wo: 'leib', bau: () => [1, -1].flatMap((x) => [quader([x * 0.066, 1.205, 0.335], [0.135, 0.012, 0.175], AKZ, { rz: x * 0.16, rx: 0.72 }), quader([x * 0.064, 1.217, 0.328], [0.12, 0.014, 0.16], PAPIER, { rz: x * 0.16, rx: 0.72 })]) },
  tafel: { wo: 'leib', bau: () => [quader([0.02, 1.13, 0.345], [0.23, 0.014, 0.27], HOLZ, { rx: 0.35 }), quader([0.02, 1.141, 0.342], [0.19, 0.006, 0.23], PAPIER, { rx: 0.35 })] },
  rechner: { wo: 'leib', bau: () => [quader([0, 1.06, 0.34], [0.3, 0.016, 0.2], fest('#a9adb2')), quader([0, 1.15, 0.455], [0.3, 0.19, 0.01], fest('#2b2f34'), { rx: 0.28 })] },
  bildfeld: { wo: 'leib', licht: true, bau: () => [quader([0, 1.152, 0.447], [0.275, 0.165, 0.004], fest('#8fc4ff'), { rx: 0.28 })] },
  trommel: { wo: 'leib', bau: () => [drehform([[0, 1.14, 1, 0.33], [0.125, 1.14, 1, 0.33]], 16, PAPIER), drehform([[0.132, 1.145, 1, 0.33], [0.14, 1.06, 1, 0.33], [0.11, 0.86, 1, 0.33]], 16, HOLZ), drehform([[0.137, 1.12, 1, 0.33], [0.143, 1.1, 1, 0.33], [0.142, 1.075, 1, 0.33]], 16, AKZ)] },
  schale: { wo: 'leib', bau: () => [drehform([[0, 1.22, 1, 0.31], [0.06, 1.222, 1, 0.31], [0.08, 1.235, 1, 0.31], [0.088, 1.235, 1, 0.31], [0.07, 1.2, 1, 0.31], [0.03, 1.185, 1, 0.31]], 14, fest('#8a5a38')), kugel([0, 1.222, 0.31], [0.066, 0.012, 0.066], fest('#c99a4c'))] },
  kiste: { wo: 'leib', bau: () => [quader([0, 1.13, 0.335], [0.36, 0.24, 0.26], HELL), ...[1.06, 1.2].map((y) => quader([0, y, 0.335], [0.372, 0.022, 0.272], HOLZ))] },
  sack: { wo: 'leib', bau: () => [eigen(new THREE.SphereGeometry(1, 12, 9).scale(0.15, 0.13, 0.24).rotateX(0.25).translate(-0.12, 1.56, -0.12), fest('#b59b6c')), stab([-0.12, 1.6, 0.1], [-0.12, 1.63, 0.17], 0.035, 0.055, fest('#a0875a'), { n: 7 })] },
  korb: { wo: 'leib', bau: () => korb(0, 1.03, 0.33) },
  kind: { wo: 'leib', bau: () => [kugel([0.1, 1.36, 0.2], 0.062, HAUT, { d: 2 }), eigen(new THREE.SphereGeometry(1, 10, 8).scale(0.085, 0.075, 0.16).rotateY(0.9).rotateZ(0.5).translate(0, 1.26, 0.2), AKZ)] },
  bodenkorb: { wo: 'boden', bau: () => korb(0.42, 0, 0.3) },
  klotz: { wo: 'boden', bau: () => [eigen(new THREE.CylinderGeometry(0.17, 0.18, 0.4, 10).translate(0, 0.2, -0.05), fest('#6a4a2e')), eigen(new THREE.CylinderGeometry(0.158, 0.158, 0.012, 10).translate(0, 0.402, -0.05), HELL)] },
  ball: { wo: 'boden', bau: () => [kugel([0, 0.11, 0], 0.11, fest('#e8e4da'), { d: 2 }), ...[[0, 0.215, 0], [0.09, 0.13, 0.06], [-0.07, 0.12, 0.085], [0, 0.06, -0.1], [-0.09, 0.1, -0.06]].map((p) => kugel(p, 0.034, DUNKEL))] },
  werkstueck: { wo: 'boden', bau: () => [quader([-0.06, 0.2, 0.5], [0.36, 0.4, 0.3], fest('#6a4a2e')), quader([-0.06, 0.43, 0.5], [0.3, 0.06, 0.16], EISEN)] },
  topf: { wo: 'boden', bau: () => [drehform([[0, 0.27, 1, 0.52], [0.15, 0.27, 1, 0.52], [0.15, 0.32, 1, 0.52], [0.16, 0.32, 1, 0.52], [0.18, 0.28, 1, 0.52], [0.17, 0.14, 1, 0.52], [0.1, 0.06, 1, 0.52]], 14, fest('#3b3430')), ...[0, 1, 2].map((i) => stab([sin(i * 2.1) * 0.2, 0, 0.52 + cos(i * 2.1) * 0.2], [sin(i * 2.1) * 0.08, 0.07, 0.52 + cos(i * 2.1) * 0.08], 0.022, 0.022, HOLZ, { n: 5 }))] },
  staffelei: { wo: 'boden', bau: () => [quader([0, 0.95, 0.62], [0.42, 0.5, 0.02], PAPIER, { rx: -0.12 }), quader([-0.05, 0.92, 0.608], [0.18, 0.14, 0.01], AKZ, { rx: -0.12 }), ...[[-0.2, 0.55], [0.2, 0.55], [0, 0.92]].map(([x, z]) => stab([x, 0, z], [x * 0.4, 1.3, 0.66], 0.013, 0.011, HOLZ, { n: 5 }))] },
};
export function geraet(name) { const G = GERAET[name], g = verbinde(G.bau()); if (G.wo === 'boden') { const a = g.attributes.aG1; for (let i = 0; i < a.count; i++) a.setXYZW(i, 0, 0, 0, 0); return g; } if (G.wo === 'leib') { const b = g.attributes.aG2; for (let i = 0; i < b.count; i++) b.setW(i, DING); } return rumpfKennung(g); }
