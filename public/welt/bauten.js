// Gebäude von der Feuerstelle bis zur Kuppelstadt, dazu Schiffe und Windräder.
import * as THREE from 'three';
import { U, kruemmung } from './gemeinsam.js';
import { teil, kasten, rohr, kugel, kuppel, ring, dach, fenster, tuer, fuege, buntMaterial, M } from './formen.js';
import { fbm } from '../sim/zufall.js';

const W = '#ffffff', GLUT = '#ffc46b', CYAN = '#9fe9ff';
const reihe = (n, fn) => Array.from({ length: n }, (_, i) => fn(i, (i / n) * Math.PI * 2));
// Kegel oder Rohr mit unregelmäßigem Rand: Stroh, Felle, Lehm
const krumm = (geo, st, saat = 1) => { const p = geo.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), a = Math.atan2(z, x), k = 1 + (fbm(Math.cos(a) * 2.2 + 5, Math.sin(a) * 2.2 + y * 1.3, saat, 3) - 0.5) * st; p.setXYZ(i, x * k, y + (k - 1) * 0.35, z * k); } geo.computeVertexNormals(); return geo; };
const busch = (r, i, o) => { const g = new THREE.IcosahedronGeometry(r, 3), p = g.attributes.position; for (let e = 0; e < p.count; e++) { const x = p.getX(e) / r, y = p.getY(e) / r, z = p.getZ(e) / r, k = 0.6 + 0.85 * fbm(x * 3 + i * 7, y * 3 + z * 3.3 + 9, i + 3, 3); p.setXYZ(e, p.getX(e) * k * 1.15, p.getY(e) * k * 0.85, p.getZ(e) * k * 1.15); } g.computeVertexNormals(); return teil(g, ['#3f6a2c', '#527a33', '#345a26'][i % 3], { ...o, m: M.erde }); };
const strohdach = (r, h, y, saat = 1) => [teil(krumm(new THREE.CylinderGeometry(r * 0.5, r, h * 0.55, 30, 5, true).translate(0, h * 0.275, 0), 0.2, saat), '#9c7f48', { y, m: M.stroh }), teil(krumm(new THREE.ConeGeometry(r * 0.53, h * 0.58, 26, 4, true).translate(0, h * 0.76, 0), 0.16, saat + 4), '#8a6f3e', { y: y - 0.04, m: M.stroh }), teil(new THREE.CylinderGeometry(r * 0.97, r * 0.95, 0.1, 30), '#6b5530', { y: y - 0.01, m: M.stroh })];
const saeule = (x, z, h, y = 0, f = '#e6dcc6') => [rohr(0.1, 0.125, h - 0.18, f, { x, z, y: y + 0.08, m: M.putz }, 14), rohr(0.15, 0.155, 0.08, f, { x, z, y, m: M.putz }, 14), rohr(0.165, 0.11, 0.1, f, { x, z, y: y + h - 0.1, m: M.putz }, 14)];
const fassadenturm = (b, h, t, f, o = {}) => [kasten(b, h, t, f, { m: M.fassade, ...o }), kasten(b + 0.05, 0.12, t + 0.05, '#8b9297', { ...o, y: (o.y || 0) + h, m: M.putz })];

const BAU = {
  feuer: () => fuege(reihe(11, (i, a) => kugel(0.12 + (i % 3) * 0.025, '#7b746a', { x: Math.cos(a) * 0.48, z: Math.sin(a) * 0.48, y: 0.06, s: [1, 0.8, 1.15], m: M.stein }, 1)), rohr(0.42, 0.44, 0.05, '#1c1714', { m: M.erde }), reihe(5, (i, a) => rohr(0.035, 0.05, 0.7, '#33231a', { x: Math.cos(a) * 0.17, z: Math.sin(a) * 0.17, rz: Math.cos(a) * 0.75, rx: -Math.sin(a) * 0.75, m: M.holz }, 7)), kugel(0.14, '#ff7a24', { y: 0.1, s: [1.3, 0.6, 1.3], licht: 1.5 }, 1)),
  haus: [
    // Zelt aus Fellen und Stangen
    () => fuege(teil(krumm(new THREE.ConeGeometry(0.92, 1.65, 22, 6, true).translate(0, 0.825, 0), 0.12, 3), '#9a7a55', { m: M.putz }), teil(new THREE.ConeGeometry(0.945, 0.34, 22, 1, true), W, { y: 0.2, ton: 0.9, m: M.putz, s: [0.98, 1, 0.98] }), reihe(7, (i, a) => rohr(0.016, 0.022, 0.62, '#5a4029', { y: 1.42, x: Math.cos(a) * 0.075, z: Math.sin(a) * 0.075, rz: -Math.cos(a) * 0.42, rx: Math.sin(a) * 0.42, m: M.holz }, 6)), teil(new THREE.ShapeGeometry(new THREE.Shape([new THREE.Vector2(-0.24, 0), new THREE.Vector2(0.24, 0), new THREE.Vector2(0, 0.95)])), '#120c08', { z: 0.965, rx: -0.5, y: 0.0 }), reihe(8, (i, a) => kugel(0.06, '#6e675d', { x: Math.cos(a) * 1.0, z: Math.sin(a) * 1.0, y: 0.03, m: M.stein }, 1))),
    // Rundhütte: Lehmwand, Strohdach
    () => fuege(teil(krumm(new THREE.CylinderGeometry(0.8, 0.86, 0.95, 28, 4, true).translate(0, 0.475, 0), 0.06, 5), '#a9835c', { m: M.putz }), strohdach(1.2, 1.15, 0.78, 2), reihe(14, (i, a) => rohr(0.028, 0.032, 0.92, '#5a4029', { x: Math.cos(a) * 0.88, z: Math.sin(a) * 0.88, m: M.holz }, 6)), kasten(0.42, 0.74, 0.1, '#140d08', { z: 0.86 }), rohr(0.885, 0.885, 0.07, W, { y: 0.62, ton: 0.85, m: M.putz }, 28), kugel(0.13, '#8a5a3a', { x: 0.75, z: 0.75, y: 0.1, s: [1, 1.25, 1] }, 2)),
    // Antikes Wohnhaus mit Hof
    () => fuege(kasten(1.75, 1.05, 1.3, '#e3d5b8', { m: M.putz }), dach(1.65, 0.42, 2.0, '#b4623d', { y: 1.05, ry: Math.PI / 2, giebel: '#e3d5b8' }), kasten(0.85, 0.72, 0.85, '#d9c9a8', { x: -0.5, z: 0.95, m: M.putz }), kasten(1.0, 0.07, 1.0, '#b4623d', { x: -0.5, z: 0.95, y: 0.72, m: M.dach }), kasten(0.95, 0.4, 0.07, '#d3c3a1', { x: 0.45, z: 1.32, m: M.putz }), kasten(0.07, 0.4, 0.7, '#d3c3a1', { x: 0.9, z: 1.0, m: M.putz }), tuer(0.35, 0.3, 0.66, 0.65, '#ffffff', 0.8), fenster(-0.05, 0.6, 0.2, 0.22, 0.65), fenster(0.35, 0.6, 0.2, 0.22, 0.875, 1), fenster(-0.3, 0.6, 0.2, 0.22, 0.875, 3), fenster(0.4, 0.6, 0.2, 0.22, 0.65, 2)),
    // Fachwerk
    () => fuege(kasten(1.5, 0.28, 1.7, '#8d867b', { m: M.stein }), kasten(1.42, 1.15, 1.62, '#e0d3b6', { y: 0.28, m: M.putz }), [-0.72, 0.72].map((x) => [-0.8, -0.27, 0.27, 0.8].map((z) => kasten(0.075, 1.15, 0.075, '#4b3323', { x, z, y: 0.28, m: M.holz }))), [-0.82, 0.82].map((z) => [-0.7, -0.24, 0.24, 0.7].map((x) => kasten(0.075, 1.15, 0.06, '#4b3323', { x, z, y: 0.28, m: M.holz }))), [0.28, 0.82, 1.36].map((y) => [kasten(1.5, 0.075, 1.68, '#4b3323', { y, m: M.holz })]), [1, -1].map((v) => kasten(0.06, 0.7, 0.05, '#4b3323', { x: v * 0.47, z: 0.825, y: 0.75, rz: v * 0.65, m: M.holz })), dach(1.85, 1.2, 1.95, '#8a4632', { y: 1.42, giebel: '#e0d3b6' }), kasten(0.24, 0.95, 0.24, '#7d6a5c', { x: 0.4, y: 1.75, z: -0.4, m: M.ziegel }), tuer(0, 0.32, 0.72, 0.83, '#ffffff', 0.75), fenster(0.47, 0.95, 0.22, 0.28, 0.82), fenster(-0.47, 0.95, 0.22, 0.28, 0.82), fenster(0, 1.85, 0.22, 0.3, 0.84), [1, 3].map((q) => [fenster(0.27, 0.95, 0.22, 0.28, 0.72, q), fenster(-0.27, 0.95, 0.22, 0.28, 0.72, q)])),
    // Backsteinhaus der Industriezeit
    () => fuege(kasten(1.62, 2.35, 1.5, '#93513c', { m: M.ziegel }), kasten(1.7, 0.1, 1.58, '#b9ab95', { y: 1.2, m: M.putz }), kasten(1.74, 0.14, 1.62, '#b9ab95', { y: 2.3, m: M.putz }), dach(1.8, 0.62, 1.7, '#4a4a50', { y: 2.43, giebel: '#93513c', gm: M.ziegel }), [-0.5, 0.5].map((x) => kasten(0.24, 0.7, 0.3, '#7a4434', { x, y: 2.7, z: -0.35, m: M.ziegel })), tuer(0, 0.34, 0.8, 0.76, '#ffffff', 0.8), [[-0.5, 0.35], [0.5, 0.35], [-0.5, 1.5], [0, 1.5], [0.5, 1.5]].map(([x, y]) => [fenster(x, y, 0.27, 0.5, 0.755, 0, '#d8cfbf'), fenster(x, y, 0.27, 0.5, 0.755, 2, '#d8cfbf')]), [1, 3].map((q) => [[-0.4, 0.35], [0.4, 0.35], [-0.4, 1.5], [0.4, 1.5]].map(([x, y]) => fenster(x, y, 0.27, 0.5, 0.815, q, '#d8cfbf')))),
    // Hochhaus mit Glasfassade
    () => fuege(kasten(1.95, 0.5, 1.95, '#6f777c', { m: M.putz }), fassadenturm(1.62, 4.2, 1.62, '#aab3b8', { y: 0.5 }), fassadenturm(1.3, 1.5, 1.3, '#aab3b8', { y: 4.8 }), kasten(0.6, 0.4, 0.5, '#7d858a', { y: 6.4, x: -0.2, m: M.metall }), rohr(0.015, 0.03, 1.3, '#b9c1c5', { y: 6.4, x: 0.3, m: M.metall }, 6), kugel(0.035, '#ff5540', { y: 7.7, x: 0.3, licht: 1.2 }, 1), kasten(1.66, 0.16, 1.66, W, { y: 4.62, ton: 0.8, m: M.putz })),
    // Schlanker Turm der Raumfahrtzeit
    () => fuege(teil(new THREE.CylinderGeometry(0.5, 0.86, 8.4, 28, 12), '#b4c0c6', { y: 4.2, m: M.fassade }), reihe(4, (i) => rohr(0.9 - i * 0.085, 0.9 - i * 0.085, 0.1, '#e6ecee', { y: 1.6 + i * 2.05, m: M.metall }, 32)), teil(new THREE.ConeGeometry(0.5, 2.1, 28), '#dfe7ea', { y: 9.45, m: M.metall }), ring(0.84, 0.035, CYAN, { y: 5.8, licht: 1.2 }), rohr(1.25, 1.35, 0.35, '#8f999e', { m: M.putz }, 28)),
    // Begrünter Turm der Hochzivilisation
    () => fuege(teil(new THREE.LatheGeometry(reihe(26, (i) => { const t = i / 25; return new THREE.Vector2(Math.max(0.015, (0.92 - t * 0.55 + Math.sin(t * 8.5) * 0.09) * (t > 0.9 ? (1 - t) * 10 : 1)), t * 12); }), 36), '#dfe9ea', { m: M.fassade }), reihe(5, (i) => { const y = 1.5 + i * 1.95, t = y / 12, r = 0.92 - t * 0.55 + Math.sin(t * 8.5) * 0.09 + 0.16; return [rohr(r, r * 0.82, 0.14, '#eef3f1', { y, m: M.putz }, 32), reihe(13, (k, a) => busch(0.11 + (k % 3) * 0.03, k, { x: Math.cos(a) * r * 0.93, z: Math.sin(a) * r * 0.93, y: y + 0.17 }))]; }), reihe(3, (i) => ring(0.78 - i * 0.14, 0.022, CYAN, { y: 2.6 + i * 3.2, licht: 1.3 })), kugel(0.09, CYAN, { y: 12.05, licht: 1.6 }, 2)),
  ],
  tempel: [
    () => fuege(reihe(9, (i, a) => teil(krumm(new THREE.BoxGeometry(0.46, 1.5 + (i % 3) * 0.28, 0.32, 3, 5, 3), 0.3, i + 2), '#8a8378', { x: Math.cos(a) * 1.55, z: Math.sin(a) * 1.55, y: 0.75 + (i % 3) * 0.14, ry: -a + Math.PI / 2, rz: ((i * 7) % 5 - 2) * 0.025, m: M.stein })), [0, 3, 6].map((i) => { const a = (i + 0.5) / 9 * Math.PI * 2; return kasten(1.25, 0.24, 0.38, '#8a8378', { x: Math.cos(a) * 1.5, z: Math.sin(a) * 1.5, y: 1.6, ry: -a + Math.PI / 2, m: M.stein }); }), teil(krumm(new THREE.BoxGeometry(0.95, 0.42, 0.62, 3, 2, 3), 0.15, 8), '#9b9387', { y: 0.21, m: M.stein }), kugel(0.11, '#ff8a30', { y: 0.46, licht: 1.5 }, 1)),
    () => fuege(reihe(3, (i) => kasten(3.5 - i * 0.22, 0.12, 2.7 - i * 0.22, '#d2c6ab', { y: i * 0.12, m: M.stein })), reihe(6, (i) => [-0.95, 0.95].map((z) => saeule(-1.3 + i * 0.52, z, 1.6, 0.36))), [-0.48, 0, 0.48].map((z) => [-1.3, 1.3].map((x) => saeule(x, z, 1.6, 0.36))), kasten(1.8, 1.5, 1.1, '#d6c7a6', { y: 0.36, m: M.stein }), kasten(3.05, 0.26, 2.3, '#e4d9c0', { y: 1.96, m: M.putz }), dach(2.4, 0.62, 3.15, '#b0684a', { y: 2.22, ry: Math.PI / 2, giebel: '#e9dfc8' }), kasten(0.07, 1.1, 0.45, '#ffb35c', { x: 0.91, y: 0.36, licht: 0.9 })),
    () => fuege(kasten(1.6, 2.3, 3.5, '#b3a894', { m: M.stein }), dach(1.95, 1.25, 3.65, '#56606b', { y: 2.3, giebel: '#b3a894', gm: M.stein }), [-0.66, 0.66].map((x) => [kasten(0.84, 4.1, 0.84, '#bdb29e', { x, z: 1.65, m: M.stein }), teil(new THREE.ConeGeometry(0.6, 2.2, 4), '#56606b', { x, z: 1.65, y: 5.2, ry: Math.PI / 4, m: M.dach }), fenster(x, 2.7, 0.22, 0.8, 2.07, 0, '#8d8371'), rohr(0.012, 0.012, 0.45, '#c9a94e', { x, z: 1.65, y: 6.25, m: M.metall }, 5)]), teil(new THREE.CylinderGeometry(0.36, 0.36, 0.06, 28), '#e8905c', { z: 1.79, y: 2.75, rx: Math.PI / 2, licht: 1.1, m: M.glas }), ring(0.39, 0.045, '#8d8371', { z: 1.8, y: 2.75, rx: 0 }), reihe(5, (i) => [1, 3].map((q) => fenster(-1.4 + i * 0.62, 0.7, 0.2, 1.1, 0.805, q, '#8d8371'))), reihe(6, (i) => [-0.9, 0.9].map((x) => kasten(0.24, 1.8, 0.16, '#a99e8a', { x, z: -1.7 + i * 0.62, m: M.stein }))), tuer(0, 0.42, 0.95, 1.76)),
    () => fuege(rohr(2.0, 2.15, 0.22, '#d9e0df', { m: M.putz }, 40), rohr(1.5, 1.5, 0.05, '#2d6f86', { y: 0.2, m: M.glas }, 40), teil(new THREE.LatheGeometry(reihe(18, (i) => { const t = i / 17; return new THREE.Vector2(Math.max(0.01, 0.55 * Math.pow(1 - t, 1.7) + 0.05 * (1 - t)), t * 6.4); }), 28), '#eaf0ef', { y: 0.2, m: M.metall }), ring(1.0, 0.045, '#ffe6ae', { y: 4.3, rx: 1.25, licht: 1.4 }), ring(1.32, 0.025, CYAN, { y: 3.1, rx: 1.75, licht: 1.3 })),
  ],
  schule: [
    () => fuege(kasten(2.7, 0.14, 2.3, '#cbbd9c', { m: M.stein }), kasten(2.3, 1.0, 1.4, '#dccba8', { y: 0.14, z: -0.2, m: M.putz }), kuppel(0.68, '#6f9a90', { y: 1.22, z: -0.2, m: M.metall }), rohr(0.72, 0.74, 0.14, '#cbbd9c', { y: 1.14, z: -0.2, m: M.putz }, 28), reihe(5, (i) => saeule(-1.05 + i * 0.525, 0.85, 1.0, 0.14)), kasten(2.5, 0.13, 2.1, '#cbbd9c', { y: 1.12, z: 0.05, m: M.putz }), tuer(0, 0.34, 0.72, 0.5)),
    () => fuege(kasten(3.2, 1.7, 1.5, '#a8795a', { m: M.ziegel }), dach(1.8, 0.7, 3.4, '#51433c', { y: 1.7, ry: Math.PI / 2, giebel: '#a8795a', gm: M.ziegel }), kasten(0.82, 3.1, 0.82, '#b58767', { z: 0.5, m: M.ziegel }), teil(new THREE.ConeGeometry(0.66, 1.1, 4), '#51433c', { y: 3.65, z: 0.5, ry: Math.PI / 4, m: M.dach }), teil(new THREE.CylinderGeometry(0.24, 0.24, 0.05, 28), '#fff0cf', { y: 2.6, z: 0.93, rx: Math.PI / 2, licht: 0.8, m: M.glas }), reihe(4, (i) => [0.3, 1.0].map((y) => [0, 2].map((q) => fenster([-1.3, -0.78, 0.78, 1.3][i], y, 0.28, 0.42, 0.76, q, '#e0d6c4')))), tuer(0, 0.36, 0.8, 0.92)),
    () => fuege(rohr(1.75, 1.8, 0.14, '#79996a', { m: M.halm }, 40), teil(new THREE.TorusGeometry(1.25, 0.4, 16, 56), '#cfdbe0', { y: 0.75, rx: Math.PI / 2, m: M.fassade }), ring(1.66, 0.03, CYAN, { y: 0.75, licht: 1.2 }), kuppel(0.62, '#9fd3df', { y: 0.12, m: M.glas, licht: 0.3 })),
  ],
  feld: () => fuege(teil(krumm(new THREE.BoxGeometry(2.9, 0.16, 2.9, 12, 1, 12), 0.03, 2), '#4a3322', { y: 0.02, m: M.erde }), reihe(9, (i) => [teil(new THREE.CylinderGeometry(0.1, 0.13, 2.7, 6, 1), '#55392a', { z: -1.25 + i * 0.31, y: 0.07, rz: Math.PI / 2, m: M.erde }), reihe(15, (k) => { const s = ((i * 31 + k * 17) % 7) / 7; return teil(new THREE.ConeGeometry(0.085, 0.36 + s * 0.12, 5, 1, true), i % 3 === 2 ? '#86953c' : '#c2a24a', { x: -1.25 + k * 0.18 + s * 0.05, z: -1.25 + i * 0.31, y: 0.28, rz: (s - 0.5) * 0.4, m: M.halm }); })])),
  speicher: () => fuege([-0.55, 0.55].map((x) => [-0.55, 0.55].map((z) => rohr(0.07, 0.09, 0.5, '#5a4029', { x, z, m: M.holz }, 8))), kasten(1.5, 0.08, 1.5, '#6d5238', { y: 0.5, m: M.holz }), kasten(1.35, 0.95, 1.35, '#8a6a45', { y: 0.58, m: M.holz }), dach(1.75, 0.75, 1.75, '#8a7444', { y: 1.5, m: M.stroh, giebel: '#8a6a45', gm: M.holz }), tuer(0, 0.4, 0.6, 0.69).map((g) => g.translate(0, 0.6, 0)), reihe(4, (i) => kasten(0.4, 0.04, 0.1, '#6d5238', { z: 0.95 + i * 0.1, y: 0.42 - i * 0.12, m: M.holz })), reihe(3, (i) => kugel(0.16, '#b89a62', { x: 0.95, z: -0.4 + i * 0.35, y: 0.13, s: [1, 0.9, 0.8], m: M.stroh }, 2))),
  vieh: () => fuege(reihe(4, (s) => { const r = new THREE.Matrix4().makeRotationY(s * Math.PI / 2); return [reihe(5, (i) => rohr(0.04, 0.05, 0.62, '#5f452d', { x: -1.45 + i * 0.725, z: 1.45, m: M.holz }, 6)), s ? [0.22, 0.46].map((y) => kasten(2.95, 0.06, 0.04, '#7a5c3c', { z: 1.45, y, m: M.holz })) : [0.22, 0.46].map((y) => kasten(1.6, 0.06, 0.04, '#7a5c3c', { x: -0.7, z: 1.45, y, m: M.holz }))].flat(Infinity).map((g) => g.applyMatrix4(r)); }), kasten(0.9, 0.16, 0.3, '#6d5238', { x: 0.8, z: -1.0, m: M.holz }), kugel(0.34, '#b89a4c', { x: -0.9, z: -0.95, y: 0.16, s: [1.2, 0.75, 1], m: M.stroh }, 2)),
  hafen: () => fuege(reihe(17, (i) => kasten(0.86, 0.06, 0.3, '#7d603f', { y: 0.42 + (i % 3) * 0.006, z: -0.6 + i * 0.335, ry: ((i * 5) % 3 - 1) * 0.02, m: M.holz })), reihe(6, (i) => [-0.4, 0.4].map((x) => rohr(0.055, 0.065, 2.7, '#4c3524', { x, y: -1.95, z: -0.5 + i * 1.0, m: M.holz }, 9))), kasten(1.6, 1.0, 1.3, '#8f7350', { z: -1.4, y: 0.35, m: M.holz }), dach(1.8, 0.55, 1.55, '#7b4632', { z: -1.4, y: 1.35, giebel: '#8f7350', gm: M.holz }), [[0.25, -0.3], [-0.2, -0.45], [0.28, 0.1]].map(([x, z]) => [rohr(0.11, 0.11, 0.26, '#7a5635', { x, z, y: 0.48, m: M.holz }, 14)]), boot({ x: 1.15, z: 3.2, y: 0 })),
  fabrik: () => fuege(kasten(3.0, 1.4, 2.1, '#84503f', { m: M.ziegel }), reihe(3, (i) => [kasten(1.0, 0.07, 2.15, '#5a5b60', { x: -1.0 + i, y: 1.62, rz: 0.5, m: M.metall }), kasten(0.06, 0.52, 2.0, '#ffd08a', { x: -0.56 + i, y: 1.4, m: M.glas, licht: 0.9 })]), reihe(4, (i) => [0, 2].map((q) => fenster(-1.1 + i * 0.73, 0.45, 0.4, 0.6, 1.055, q, '#494b4f'))), [[1.1, 3.9], [0.45, 3.3]].map(([x, h]) => [rohr(0.14, 0.24, h, '#7c4838', { x, z: -0.75, m: M.ziegel }, 18), rohr(0.17, 0.17, 0.12, '#4c3a34', { x, z: -0.75, y: h - 0.1 }, 18)]), rohr(0.36, 0.36, 1.1, '#8a8f92', { x: -1.2, z: 1.4, m: M.metall }, 20)),
  windrad: () => fuege(rohr(0.05, 0.12, 4.6, '#eef1f1', { m: M.putz }, 18), kasten(0.2, 0.2, 0.55, '#e3e8e9', { y: 4.5, z: 0.06, m: M.putz }), rohr(0.3, 0.34, 0.12, '#9a9a94', { m: M.putz }, 18)),
  startrampe: () => fuege(rohr(1.95, 2.15, 0.22, '#8b8f90', { m: M.putz }, 32), rohr(0.7, 0.7, 0.03, '#26272a', { y: 0.22, m: M.erde }, 24), [-0.16, 0.16].map((x) => [-0.16, 0.16].map((z) => kasten(0.05, 5.4, 0.05, '#a8492c', { x: x - 1.05, z, m: M.metall }))), reihe(13, (i) => [kasten(0.37, 0.035, 0.37, '#a8492c', { x: -1.05, y: 0.35 + i * 0.4, m: M.metall }), kasten(0.45, 0.025, 0.025, '#a8492c', { x: -1.05, z: 0.17, y: 0.55 + i * 0.4, rz: i % 2 ? 0.8 : -0.8, m: M.metall })]), reihe(3, (i) => kasten(0.6, 0.06, 0.12, '#8d979b', { x: -0.62, y: 1.5 + i * 1.2, m: M.metall })), teil(new THREE.LatheGeometry([[0.2, 0.35], [0.3, 0.55], [0.34, 0.7], [0.34, 3.6], [0.3, 4.1], [0.18, 4.6], [0.03, 5.0], [0, 5.02]].map(([x, y]) => new THREE.Vector2(x, y)), 28), '#f0f2f1', { m: M.putz }), [1.2, 3.1].map((y) => rohr(0.345, 0.345, 0.16, '#23262b', { y }, 28)), reihe(4, (i, a) => kasten(0.035, 0.75, 0.42, '#c9502e', { x: Math.sin(a) * 0.46, z: Math.cos(a) * 0.46, y: 0.42, ry: a })), reihe(6, (i, a) => kugel(0.05, '#ff7a4a', { x: Math.cos(a) * 1.85, z: Math.sin(a) * 1.85, y: 0.28, licht: 1.4 }, 1))),
  kuppel: () => fuege(rohr(2.1, 2.2, 0.22, '#dfe5e4', { m: M.putz }, 44), rohr(1.95, 1.95, 0.04, '#5b8a44', { y: 0.2, m: M.halm }, 40), reihe(24, (i, a) => { const r = 0.4 + ((i * 37) % 11) / 11 * 1.3; return busch(0.16 + (i % 4) * 0.035, i, { x: Math.cos(a * 5) * r, z: Math.sin(a * 5) * r, y: 0.34 }); }), reihe(6, (i, a) => teil(new THREE.TorusGeometry(1.95, 0.028, 6, 40, Math.PI), '#f2f6f6', { y: 0.2, ry: a / 2, m: M.metall })), [0.62, 1.2].map((h) => ring(Math.sqrt(1.95 ** 2 - h * h), 0.022, '#f2f6f6', { y: 0.2 + h, m: M.metall })), ring(2.08, 0.035, CYAN, { y: 0.24, licht: 1.3 })),
};
function boot(o = {}) {
  const rumpf = new THREE.SphereGeometry(0.5, 22, 10, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2), p = rumpf.attributes.position;
  for (let i = 0; i < p.count; i++) { const z = p.getZ(i) * 2; p.setXYZ(i, p.getX(i) * (1 - Math.pow(Math.abs(z), 3) * 0.25), p.getY(i) * 0.75 + Math.pow(Math.abs(z), 3) * 0.16, p.getZ(i)); }
  rumpf.computeVertexNormals();
  const segel = new THREE.PlaneGeometry(1.25, 1.2, 10, 8), q = segel.attributes.position; for (let i = 0; i < q.count; i++) q.setZ(i, 0.3 * (1 - (q.getX(i) / 0.63) ** 2) * (1 - (q.getY(i) / 0.95) ** 2)); segel.computeVertexNormals();
  const x = o.x || 0, y = o.y || 0, z = o.z || 0;
  return fuege(teil(rumpf, '#6a4a2c', { x, y: y + 0.3, z, s: [0.72, 0.8, 2.0], m: M.holz }), kasten(0.6, 0.03, 1.3, '#8a6a45', { x, y: y + 0.18, z, m: M.holz }), rohr(0.025, 0.035, 2.0, '#4c3524', { x, y: y + 0.15, z, m: M.holz }, 8), rohr(0.02, 0.02, 1.35, '#4c3524', { x: x, y: y + 1.28, z, rz: Math.PI / 2, m: M.holz }, 6), teil(segel, '#e9dec4', { x, y: y + 1.35, z: z + 0.04, m: M.putz }));
}
// Opfergaben: Früchtekorb, Ährengarbe, Krug, Kerzen
const GABE = {
  korb: () => fuege(teil(krumm(new THREE.CylinderGeometry(0.17, 0.12, 0.13, 16, 2, true), 0.08, 2), '#8a6a3c', { y: 0.065, m: M.stroh }), reihe(9, (i, a) => kugel(0.045 + (i % 3) * 0.008, ['#b8321f', '#d98a1e', '#7c9a2a', '#6a2348'][i % 4], { x: Math.cos(a * 2) * (i % 2 ? 0.09 : 0.04), z: Math.sin(a * 2) * (i % 2 ? 0.09 : 0.04), y: 0.13 + (i % 2 ? 0 : 0.045) }, 2))),
  garbe: () => fuege(reihe(22, (i, a) => [rohr(0.006, 0.006, 0.42, '#b8963e', { x: Math.cos(a) * 0.035, z: Math.sin(a) * 0.035, rz: -Math.cos(a) * 0.3, rx: Math.sin(a) * 0.3 }, 4), kugel(0.02, '#d3ae50', { x: Math.cos(a) * 0.15, z: Math.sin(a) * 0.15, y: 0.42, s: [1, 2.2, 1] }, 1)]), rohr(0.052, 0.052, 0.03, '#7a5a30', { y: 0.16 }, 12)),
  krug: () => fuege(teil(new THREE.LatheGeometry([[0.0, 0], [0.07, 0], [0.13, 0.1], [0.14, 0.2], [0.08, 0.31], [0.05, 0.36], [0.075, 0.41]].map(([x, y]) => new THREE.Vector2(x, y)), 20), '#b06a3e', { m: M.glatt }), [-1, 1].map((v) => teil(new THREE.TorusGeometry(0.05, 0.012, 6, 14), '#9a5a34', { x: v * 0.1, y: 0.3 }))),
  kerze: () => fuege([[0, 0, 0.3], [0.1, 0.05, 0.2], [-0.08, 0.08, 0.24], [0.02, -0.1, 0.16], [-0.09, -0.06, 0.2]].map(([x, z, h]) => [rohr(0.026, 0.03, h, '#efe6d0', { x, z }, 10), teil(new THREE.ConeGeometry(0.016, 0.055, 7), '#ffb04a', { x, z, y: h + 0.035, licht: 2.2 })])),
};
const STUFEN = { tempel: [0, 0, 1, 2, 2, 2, 3, 3], schule: [0, 0, 0, 0, 1, 1, 2, 2] };

export class Bauten {
  constructor(szene) {
    this.szene = szene; this.netze = new Map(); this.mat = buntMaterial({ side: THREE.DoubleSide }); this.version = -1; this.rauch = [];
    const blatt = () => { const g = new THREE.BoxGeometry(0.16, 1.8, 0.03, 2, 8, 1).translate(0.03, 0.9, 0), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const t = p.getY(i) / 1.8, w = 0.6 * (1 - t), x = p.getX(i) * (1 - 0.72 * t); p.setXYZ(i, x * Math.cos(w), p.getY(i), p.getZ(i) + x * Math.sin(w)); } g.computeVertexNormals(); return teil(g, '#f2f5f5', { m: M.putz }); };
    const fluegel = fuege(reihe(3, (i, a) => blatt().applyMatrix4(new THREE.Matrix4().makeRotationZ(a))), kugel(0.1, '#dfe5e6', {}, 2));
    this.rotor = this._netz(fluegel, 40);
    this.schiffe = this._netz(boot(), 14); this.gaben = Object.fromEntries(Object.entries(GABE).map(([k, f]) => [k, this._netz(f(), 160)]));
    this.m = new THREE.Matrix4();
  }
  _netz(g, max) {
    const n = new THREE.InstancedMesh(g, this.mat, max);
    n.setColorAt(0, new THREE.Color()); n.count = 0; n.castShadow = n.receiveShadow = true; n.frustumCulled = false;
    this.szene.add(n); return n;
  }
  _hole(b) {
    const l = BAU[b.typ], i = typeof l === 'function' ? 0 : STUFEN[b.typ] ? STUFEN[b.typ][b.stufe] : Math.min(b.stufe, l.length - 1), k = b.typ + i;
    if (!this.netze.has(k)) this.netze.set(k, this._netz(typeof l === 'function' ? l() : l[i](), 260));
    return this.netze.get(k);
  }

  aktualisiere(sim) {
    for (const n of this.netze.values()) n.count = 0;
    const m = this.m, q = new THREE.Quaternion(), achse = new THREE.Vector3(0, 1, 0), p = new THREE.Vector3(), s = new THREE.Vector3(), c = new THREE.Color();
    this.rauch = []; this.raeder = []; this.rampen = [];
    for (const v of sim.voelker) for (const b of v.haeuser) {
      const n = this._hole(b); if (n.count >= 260) continue;
      const h = sim.welt.h(b.x, b.z), y = (b.typ === 'hafen' ? Math.max(0, sim.erwaermung * 1.7) : h) + kruemmung(b.x, b.z) - (b.typ === 'feld' || b.typ === 'hafen' ? 0 : b.typ === 'feuer' ? 0.04 : 0.06 + Math.min(0.5, sim.welt.neigung(b.x, b.z) * 0.8)), k = b.typ === 'haus' ? (b.stufe > 4 ? 1.12 : 1.0) + (b.id % 7) * 0.03 : b.typ === 'feld' ? 1.05 : 1.12;
      m.compose(p.set(b.x, y, b.z), q.setFromAxisAngle(achse, b.rot), s.set(k, k * Math.max(0.12, b.bau) * (b.typ === 'haus' && b.stufe > 4 ? 0.62 + ((b.id * 37) % 11) / 11 * 0.6 : 1), k));
      n.setMatrixAt(n.count, m); n.setColorAt(n.count, c.setHSL(v.farbe, 0.6, 0.5)); n.count++;
      if (b.bau >= 1) {
        if (b.typ === 'fabrik' && v.stufe < 6) this.rauch.push({ x: b.x, y: y + 3.6, z: b.z });
        if (b.typ === 'feuer') this.rauch.push({ x: b.x, y: y + 0.9, z: b.z, klein: true });
        if (b.typ === 'windrad') this.raeder.push({ x: b.x, y: y + 4.6, z: b.z, rot: b.rot });
        if (b.typ === 'startrampe') this.rampen.push({ x: b.x, y: y + 0.6, z: b.z });
      }
    }
    for (const n of this.netze.values()) { n.instanceMatrix.needsUpdate = true; n.instanceColor.needsUpdate = true; }
  }

  // Gaben liegen rund um den Altar, unterwegs werden sie getragen
  opfer(sim, orte, gang) {
    const m = this.m, q = new THREE.Quaternion(), p = new THREE.Vector3(), s = new THREE.Vector3(), ach = new THREE.Vector3(0, 1, 0); for (const k in this.gaben) this.gaben[k].count = 0;
    const lege = (form, x, y, z, w, g) => { const n = this.gaben[form]; if (n.count >= 160) return; n.setMatrixAt(n.count++, m.compose(p.set(x, y, z), q.setFromAxisAngle(ach, w), s.setScalar(g))); };
    for (const v of sim.voelker) {
      if (!v.gabe || !v.altar) continue; const f = v.gabe.form, da = v.andacht > 0 ? Math.min(v.gabe.zahl, Math.floor((150 - v.andacht) / 130 * v.gabe.zahl * 1.5)) : v.gabe.zahl;
      for (let i = 0; i < da; i++) { const a = i * 2.39996, r = v.altar.r * 0.5 + 0.35 + (i % 3) * 0.3, x = v.altar.x + Math.cos(a) * r, z = v.altar.z + Math.sin(a) * r; lege(f, x, sim.welt.h(x, z) + kruemmung(x, z), z, a * 3, 0.82 + (i % 4) * 0.08); }
      if (v.andacht > 0) for (const w of sim.wesen) if (w.volk === v.id && w.kommt && !w.betet && w.andachtNr === v.andachtNr && w.id % 2 === 0) { const o = orte.get(w.id), r = gang.get(w.id)?.r ?? w.r; if (o) lege(f, o.x + Math.cos(r) * 0.2, o.y + 0.46, o.z + Math.sin(r) * 0.2, r, 0.8); }
    }
    for (const k in this.gaben) this.gaben[k].instanceMatrix.needsUpdate = true;
  }

  bild(zeit, sim) {
    const m = this.m, e = new THREE.Euler(0, 0, 0, 'YXZ'), q = new THREE.Quaternion(), p = new THREE.Vector3(), s = new THREE.Vector3(1, 1, 1);
    this.rotor.count = 0;
    for (const r of this.raeder || []) { if (this.rotor.count >= 40) break; m.compose(p.set(r.x + Math.sin(r.rot) * 0.36, r.y, r.z + Math.cos(r.rot) * 0.36), q.setFromEuler(e.set(0, r.rot, zeit * 1.8 + r.x)), s); this.rotor.setMatrixAt(this.rotor.count++, m); }
    this.rotor.instanceMatrix.needsUpdate = true;
    // Schiffe pendeln zwischen der Insel und der Ferne
    const zahl = sim.ausbreitung > 0 ? Math.min(14, 4 + Math.floor(sim.ausbreitung * 12)) : 0;
    this.schiffe.count = zahl;
    for (let i = 0; i < zahl; i++) {
      const a = i * 2.399, t = (zeit * 0.011 + i * 0.137) % 1, hin = t < 0.5, d = 72 + (hin ? t : 1 - t) * 2 * 190, kr = a + d * 0.0025, x = Math.cos(kr) * d, z = Math.sin(kr) * d;
      const k = Math.min(1, (d - 72) / 14) * 1.15;
      m.compose(p.set(x, kruemmung(x, z) + U.uMeer.value - 0.05 + Math.sin(zeit * 1.4 + i) * 0.05, z), q.setFromEuler(e.set(Math.sin(zeit + i) * 0.04, Math.PI / 2 - kr + (hin ? 0 : Math.PI), Math.sin(zeit * 1.1 + i) * 0.06)), s.setScalar(k));
      this.schiffe.setMatrixAt(i, m);
    }
    s.setScalar(1);
    this.schiffe.instanceMatrix.needsUpdate = true;
  }
}
