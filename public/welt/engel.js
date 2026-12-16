// Der Engel: eine wirkliche Gestalt mit Gesicht, Haar, Gewand in Falten, offenen Händen und Flügeln aus einzelnen Federn. Er leuchtet von innen.
import * as THREE from 'three';
import { mergeGeometries } from '../vendor/BufferGeometryUtils.js';

const V3 = THREE.Vector3, { lerp, smoothstep } = THREE.MathUtils;
const farbe = (g, f) => { const c = new THREE.Color(f), n = g.attributes.position.count, a = new Float32Array(n * 3); for (let i = 0; i < n; i++) a.set([c.r, c.g, c.b], i * 3); return g.setAttribute('color', new THREE.BufferAttribute(a, 3)); };
const glatt = (g) => { for (const k in g.attributes) if (!['position', 'normal', 'color'].includes(k)) g.deleteAttribute(k); return g.index ? g.toNonIndexed() : g; };
// Schlauch mit wechselnder Dicke, für Arme, Finger und Haarsträhnen
function schlauch(punkte, radien, n = 14, m = 10) {
  const k = new THREE.CatmullRomCurve3(punkte.map((p) => new V3(...p))), g = new THREE.TubeGeometry(k, n, 1, m, false), p = g.attributes.position, o = new V3();
  for (let i = 0; i <= n; i++) { k.getPointAt(i / n, o); const u = i / n * (radien.length - 1), a = Math.min(radien.length - 2, Math.floor(u)), r = lerp(radien[a], radien[a + 1], u - a); for (let j = 0; j <= m; j++) { const q = i * (m + 1) + j; p.setXYZ(q, o.x + (p.getX(q) - o.x) * r, o.y + (p.getY(q) - o.y) * r, o.z + (p.getZ(q) - o.z) * r); } }
  g.computeVertexNormals(); return g;
}
// Gewand: ein Schlauch mit Falten, die nach unten tiefer werden, vorn etwas länger geschlitzt
function gewand(profil, falten, tiefe, n = 96, dreh = 0) {
  const g = new THREE.LatheGeometry(profil.map(([a, b]) => new THREE.Vector2(a, b)), n), p = g.attributes.position, h0 = profil[0][1], h1 = profil.at(-1)[1];
  for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), r = Math.hypot(x, z); if (r < 0.01) continue; const a = Math.atan2(z, x), u = 1 - (y - h0) / (h1 - h0), f = 1 + tiefe * smoothstep(u, 0, 0.9) * (Math.sin(a * falten + Math.sin(y * 1.3 + dreh) * 1.1) * 0.65 + Math.sin(a * (falten + 4) - y * 0.9) * 0.35) ; p.setXYZ(i, x * f * 0.98, y + (u > 0.97 ? Math.sin(a * falten) * 0.05 : 0), z * f * 0.82); }
  g.computeVertexNormals(); return g;
}
// Eine Feder: Kiel in der Mitte, Fahne nach außen gewölbt, Spitze gerundet. Wurzel im Ursprung, zeigt nach −y
function feder(l, b) {
  const n = 9, p = [], c = [], idx = []; for (let i = 0; i <= n; i++) { const u = i / n, w = b * Math.sin(Math.PI * Math.min(1, 0.16 + u * 0.86) ** 0.8) * (u > 0.9 ? 0.75 : 1), bieg = -0.10 * l * u * u; for (const [s, hoch] of [[-1, 0], [-0.08, 0.018], [0.08, 0.018], [0.62, 0]]) { p.push(s * w, -u * l, bieg + hoch); const t = (Math.abs(s) < 0.1 ? 0.80 : 1) * (1 - 0.22 * smoothstep(u, 0.6, 1)); c.push(t, t * lerp(1, 0.93, u), t * lerp(1, 0.80, u)); } }
  for (let i = 0; i < n; i++) for (let j = 0; j < 3; j++) { const a = i * 4 + j; idx.push(a, a + 1, a + 4, a + 1, a + 5, a + 4); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(c, 3)); g.setIndex(idx); g.computeVertexNormals(); return glatt(g);
}
// Flügel in drei Lagen: Schwungfedern, Armdecken, kleine Decken. s: Seite
function fluegel(s) {
  const bogen = new THREE.CatmullRomCurve3([[0, 0, 0], [0.9, 1.15, -0.25], [2.0, 2.05, -0.42], [3.1, 2.25, -0.5], [4.0, 1.75, -0.5]].map((q) => new V3(...q))), teile = [], m = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), o = new V3();
  // [Anzahl, Länge innen, außen, Breite, Abstand nach vorn, ab, bis]
  for (const [n, li, la, b, vor, ab, bis] of [[21, 1.9, 3.5, 0.25, 0, 0.04, 1], [19, 1.15, 1.75, 0.23, 0.07, 0.03, 0.97], [17, 0.62, 0.85, 0.20, 0.13, 0.02, 0.95], [15, 0.34, 0.42, 0.17, 0.17, 0.02, 0.94]]) for (let i = 0; i < n; i++) {
    const u = lerp(ab, bis, i / (n - 1)); bogen.getPointAt(u, o); const w = lerp(-0.10, 1.18, u ** 1.5), l = lerp(li, la, Math.sin(u * 1.9) ** 2 * 0.4 + u * 0.6), g = feder(l, b); m.compose(new V3(o.x, o.y + 0.04, o.z + vor + i * 0.004), q.setFromEuler(e.set(0.06, 0, w)), new V3(1, 1, 1)); g.applyMatrix4(m); teile.push(g);
  }
  teile.push(glatt(farbe(schlauch([[0, -0.1, 0.1], [0.9, 1.12, -0.16], [2.0, 2.02, -0.32], [3.1, 2.22, -0.4], [4.0, 1.74, -0.42]], [0.17, 0.16, 0.12, 0.08, 0.03], 22, 8), '#fffaf0')));
  const g = mergeGeometries(teile); if (s < 0) { g.scale(-1, 1, 1); const p = g.attributes.position, n = g.attributes.normal, c = g.attributes.color; for (let i = 0; i < p.count; i += 3) for (const a of [p, n, c]) for (let k = 0; k < 3; k++) { const t = a.array[(i + 1) * 3 + k]; a.array[(i + 1) * 3 + k] = a.array[(i + 2) * 3 + k]; a.array[(i + 2) * 3 + k] = t; } } return g;
}
function koerper() {
  const HAUT = '#f2c9a4', STOFF = '#fffaf0', GOLD = '#e8b95a', HAAR = '#d9a552', teile = [], dazu = (g, f) => teile.push(glatt(farbe(g, f)));
  dazu(gewand([[0.98, 0], [0.92, 0.5], [0.80, 1.3], [0.62, 2.2], [0.44, 2.95], [0.42, 3.1]], 11, 0.16), STOFF);      // Rock
  dazu(gewand([[0.43, 3.02], [0.47, 3.3], [0.58, 3.75], [0.60, 4.1], [0.44, 4.36], [0.17, 4.5], [0.14, 4.55]], 9, 0.035, 64), STOFF);      // Oberteil
  dazu(new THREE.TorusGeometry(0.44, 0.045, 8, 40).rotateX(Math.PI / 2).scale(1, 1.4, 0.84).translate(0, 3.06, 0), GOLD);
  dazu(schlauch([[0.08, 3.05, 0.38], [0.12, 2.5, 0.50], [0.10, 1.9, 0.62]], [0.05, 0.045, 0.06], 10, 6), GOLD);
  dazu(schlauch([[0, 4.42, 0.0], [0, 4.62, 0.02], [0, 4.78, 0.03]], [0.145, 0.125, 0.14], 6, 14), HAUT);      // Hals
  // Kopf: Ei mit Kinn, Nase, Augen, Mund
  { const g = new THREE.SphereGeometry(0.30, 40, 32), p = g.attributes.position; for (let i = 0; i < p.count; i++) { let x = p.getX(i), y = p.getY(i), z = p.getZ(i); const u = y / 0.30; x *= 0.86 - 0.17 * smoothstep(-u, 0.1, 1); y *= 1.22; z *= 0.95; if (z > 0) { z += 0.075 * Math.exp(-((x / 0.034) ** 2)) * smoothstep(0.10 - y, 0, 0.12) * smoothstep(y + 0.085, 0, 0.02); z -= 0.028 * Math.exp(-(((Math.abs(x) - 0.098) / 0.05) ** 2) - ((y - 0.055) / 0.045) ** 2); z += 0.016 * Math.exp(-((x / 0.06) ** 2) - ((y + 0.16) / 0.02) ** 2); z += 0.02 * Math.exp(-((x / 0.07) ** 2) - ((y + 0.28) / 0.05) ** 2); } p.setXYZ(i, x, y, z); } g.computeVertexNormals(); g.translate(0, 5.05, 0.05); dazu(g, HAUT); }
  const z0 = 0.315; for (const s of [1, -1]) { dazu(schlauch([[s * 0.048, 5.105, z0 - 0.006], [s * 0.095, 5.088, z0 + 0.002], [s * 0.142, 5.108, z0 - 0.032]], [0.006, 0.011, 0.006], 8, 6), '#5a3a22'); dazu(schlauch([[s * 0.045, 5.165, z0 - 0.002], [s * 0.10, 5.190, z0 - 0.006], [s * 0.152, 5.165, z0 - 0.048]], [0.007, 0.012, 0.005], 8, 6), '#a9783a'); }
  dazu(schlauch([[-0.056, 4.893, z0 - 0.012], [0, 4.884, z0 + 0.008], [0.056, 4.893, z0 - 0.012]], [0.005, 0.014, 0.005], 10, 6), '#b8604c');
  // Haar: Kappe und lange Strähnen über die Schultern
  { const g = new THREE.SphereGeometry(0.315, 36, 24, 0, 6.2832, 0, 1.75), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), a = Math.atan2(x, z); p.setXYZ(i, x * 0.95 * (1 + 0.02 * Math.sin(a * 22)), y * 1.2, (z > 0.02 && y < 0.17 ? z * 0.55 : z) * 1.0 - 0.015); } g.computeVertexNormals(); g.translate(0, 5.09, 0.02); dazu(g, HAAR); }
  for (let i = 0; i < 26; i++) { const a = lerp(0.95, 5.33, i / 25), x = Math.sin(a), z = Math.cos(a), t = Math.sin(i * 2.4); dazu(schlauch([[x * 0.22, 5.32, z * 0.2], [x * 0.31, 5.08, z * 0.30 - 0.01], [x * 0.33 + t * 0.02, 4.78, z * 0.31 - 0.03], [x * 0.40 - t * 0.03, 4.42, z * 0.34 - 0.08], [x * 0.37 + t * 0.05, 4.02 + t * 0.12, z * 0.36 - 0.10]], [0.05, 0.062, 0.058, 0.05, 0.012], 14, 6), i % 3 ? HAAR : '#c08a3c'); }
  // Arme offen nach vorn, weite Ärmel, Hände mit Fingern
  for (const s of [1, -1]) {
    dazu(schlauch([[s * 0.50, 4.20, 0], [s * 0.80, 3.72, 0.05], [s * 1.02, 3.28, 0.26], [s * 1.12, 3.14, 0.52]], [0.17, 0.20, 0.25, 0.33], 18, 20), STOFF); dazu(schlauch([[s * 1.06, 3.18, 0.38], [s * 1.17, 3.10, 0.66], [s * 1.25, 3.06, 0.92]], [0.085, 0.07, 0.058], 8, 10), HAUT);
    dazu(new THREE.SphereGeometry(0.09, 14, 10).scale(0.95, 0.42, 1.15).rotateX(-0.25).translate(s * 1.28, 3.07, 1.02), HAUT); for (let f = 0; f < 5; f++) { const b = (f - 1.8) * 0.28, d = f === 4 ? -1 : 1, l = [0.15, 0.175, 0.17, 0.14, 0.11][f], x = s * 1.28 + (f === 4 ? -s * 0.085 : s * Math.sin(b) * 0.085), z = f === 4 ? 1.0 : 1.10; dazu(schlauch([[x, 3.075, z], [x + s * Math.sin(b) * l * 0.5 * d, 3.10, z + l * 0.55], [x + s * Math.sin(b) * l * 0.8 * d, 3.16, z + l]], [0.026, 0.023, 0.014], 6, 6), HAUT); }
  }
  for (const s of [1, -1]) dazu(new THREE.SphereGeometry(0.14, 14, 10).scale(0.75, 0.45, 1.6).rotateX(0.55).translate(s * 0.2, -0.02, 0.28), HAUT);
  return mergeGeometries(teile);
}
let FORM = null;
// Die Formen lassen sich einzeln vorbauen, jede dauert spürbar
const stueck = {}, hol = (k, bau) => stueck[k] ||= bau();
export const engelSchritte = [() => { hol('leib', koerper); }, () => { hol('r', () => fluegel(1)); }, () => { hol('l', () => fluegel(-1)); }];
export function baueEngel() {
  FORM ||= { leib: hol('leib', koerper), f: [hol('r', () => fluegel(1)), hol('l', () => fluegel(-1))], schein: new THREE.TorusGeometry(0.40, 0.022, 8, 48).rotateX(Math.PI / 2 - 0.12) };
  const u = { value: 0 }, g = new THREE.Group(), stoff = (seite, kraft) => { const m = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.72, metalness: 0, side: seite, transparent: true, emissive: 0xffd9a0, emissiveIntensity: kraft });
    // Das Leuchten nimmt die Farbe des Stoffs an und wird zum Rand hin stärker: ein Heiligenschein um die ganze Gestalt
    m.onBeforeCompile = (s) => { s.fragmentShader = s.fragmentShader.replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n{ float r = pow(1.0 - abs(dot(normalize(vNormal), normalize(vViewPosition))), 2.5); totalEmissiveRadiance *= vColor.rgb * (0.75 + 1.6 * r); }'); }; return m; };
  const haut = stoff(THREE.FrontSide, 0.30), gefieder = stoff(THREE.DoubleSide, 0.42), leib = new THREE.Mesh(FORM.leib, haut); g.add(leib);
  const fl = FORM.f.map((f, i) => { const o = new THREE.Group(); o.position.set(i ? -0.16 : 0.16, 3.72, -0.40); o.add(new THREE.Mesh(f, gefieder)); g.add(o); return o; });
  const schein = new THREE.Mesh(FORM.schein, new THREE.MeshBasicMaterial({ color: new THREE.Color(3.2, 2.5, 1.2), transparent: true, blending: THREE.AdditiveBlending, depthWrite: false })); schein.position.set(0, 5.62, -0.04); g.add(schein);
  g.traverse((o) => { o.renderOrder = 8; o.frustumCulled = false; }); g.visible = false; g.scale.setScalar(1.12);
  return { g, u, rege(zeit, a) {
    const s = Math.sin(zeit * 1.5), t = Math.sin(zeit * 1.5 - 0.6); fl.forEach((o, i) => { const k = i ? -1 : 1; o.rotation.set(0.05 * t, k * (0.22 - 0.10 * s), k * (0.10 + 0.13 * s)); }); leib.rotation.z = 0.012 * Math.sin(zeit * 0.7);
    for (const m of [haut, gefieder]) { m.opacity = Math.min(1, a * 1.15); m.depthWrite = a > 0.6; } schein.material.opacity = a * (0.85 + 0.15 * Math.sin(zeit * 2.3));
  } };
}
