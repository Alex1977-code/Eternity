// Bäume mit Astwerk und Blattbüscheln, Palmen mit gefiederten Wedeln, Gräser und Felsen. Alles wird beim Start erzeugt.
import * as THREE from 'three';
import { mergeGeometries } from '../vendor/BufferGeometryUtils.js';
import { Zufall } from '../sim/zufall.js';
import { U, RAUSCHEN } from './gemeinsam.js';
import { natur } from './foto.js';
import { mitSchein } from './schein.js';

const V = THREE.Vector3, OBEN = new V(0, 1, 0);

function leinwand(b, h, mal) { const c = document.createElement('canvas'); c.width = b; c.height = h; mal(c.getContext('2d'), b, h); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t; }
function blatt(k, x, y, l, b, w, f) { k.save(); k.translate(x, y); k.rotate(w); k.fillStyle = f; k.beginPath(); k.moveTo(0, 0); k.quadraticCurveTo(b, -l * 0.45, 0, -l); k.quadraticCurveTo(-b, -l * 0.45, 0, 0); k.fill(); k.strokeStyle = 'rgba(225,240,170,.35)'; k.lineWidth = 1.2; k.beginPath(); k.moveTo(0, 0); k.lineTo(0, -l * 0.9); k.stroke(); k.restore(); }
// Vor dem Malen wird der Grund mit durchsichtigem Grün gefüllt, sonst bekommen Blätter in der Ferne dunkle Säume
const grund = (k, b, h, f) => { k.fillStyle = f; k.fillRect(0, 0, b, h); const d = k.getImageData(0, 0, b, h); for (let i = 3; i < d.data.length; i += 4) d.data[i] = 1; k.putImageData(d, 0, 0); };

const laubBild = () => leinwand(512, 512, (k, b, h) => {
  const r = new Zufall(5); grund(k, b, h, '#3d5a22'); k.strokeStyle = '#4a3a26'; k.lineWidth = 5;
  for (let i = 0; i < 7; i++) { const w = -1.15 + i * 0.38; k.beginPath(); k.moveTo(256, 470); k.quadraticCurveTo(256 + Math.sin(w) * 90, 340, 256 + Math.sin(w) * 215, 470 - Math.cos(w) * 350); k.stroke(); }
  for (let i = 0; i < 250; i++) { const w = r.bereich(-1.25, 1.25), d = Math.sqrt(r.zahl()) * 0.93, x = 256 + Math.sin(w) * 225 * d, y = 450 - Math.cos(w) * 385 * d, hell = r.bereich(24, 46) - (1 - d) * 11; blatt(k, x, y, r.bereich(42, 70), r.bereich(15, 25), w * 1.1 + r.bereich(-0.9, 0.9), `hsl(${r.bereich(74, 98)} ${r.bereich(38, 56)}% ${hell}%)`); }
});
const wedelBild = () => leinwand(256, 1024, (k, b, h) => {
  const r = new Zufall(9); grund(k, b, h, '#4c6a2a');
  for (let y = 985; y > 30; y -= 11) { const t = 1 - y / 1000, l = 122 * Math.pow(Math.sin(Math.min(1, t * 1.12 + 0.1) * Math.PI), 0.55) + 6; for (const s of [-1, 1]) blatt(k, 128, y, l, 8.5, s * (1.02 - t * 0.5) + r.bereich(-0.07, 0.07), `hsl(${r.bereich(72, 92)} ${r.bereich(36, 52)}% ${r.bereich(25, 42)}%)`); }
  k.strokeStyle = '#a39a55'; k.lineWidth = 7; k.beginPath(); k.moveTo(128, 1024); k.lineTo(128, 20); k.stroke();
});
const grasBild = () => leinwand(256, 256, (k, b, h) => {
  const r = new Zufall(3); grund(k, b, h, '#5b7433');
  for (let i = 0; i < 46; i++) { const x = r.bereich(34, 222), l = r.bereich(95, 240), n = r.bereich(-58, 58); k.fillStyle = `hsl(${r.bereich(66, 92)} ${r.bereich(34, 52)}% ${r.bereich(27, 47)}%)`; k.beginPath(); k.moveTo(x - 4.5, 256); k.quadraticCurveTo(x + n * 0.25 - 3, 256 - l * 0.55, x + n, 256 - l); k.quadraticCurveTo(x + n * 0.25 + 4, 256 - l * 0.5, x + 4.5, 256); k.fill(); }
});

// Rohr entlang einer Punktfolge [x, y, z, Radius]
function ast(punkte, seiten) {
  const P = [], N = [], T = [], I = [], a = new V(), b = new V(), x = new V(), y = new V();
  punkte.forEach((p, i) => {
    const q = punkte[Math.min(punkte.length - 1, i + 1)], o = punkte[Math.max(0, i - 1)]; a.set(q[0] - o[0], q[1] - o[1], q[2] - o[2]).normalize();
    x.crossVectors(Math.abs(a.y) > 0.9 ? b.set(1, 0, 0) : OBEN, a).normalize(); y.crossVectors(a, x);
    for (let s = 0; s <= seiten; s++) { const w = (s / seiten) * 6.2832, c = Math.cos(w), d = Math.sin(w); N.push(x.x * c + y.x * d, x.y * c + y.y * d, x.z * c + y.z * d); P.push(p[0] + N.at(-3) * p[3], p[1] + N.at(-2) * p[3], p[2] + N.at(-1) * p[3]); T.push(s / seiten, i); }
  });
  for (let i = 0; i < punkte.length - 1; i++) for (let s = 0; s < seiten; s++) { const q = i * (seiten + 1) + s, w = q + seiten + 1; I.push(q, q + 1, w, w, q + 1, w + 1); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(T, 2)); g.setIndex(I); return g;
}
export function palmenForm() {
  const r = new Zufall(77), pkt = []; for (let i = 0; i <= 14; i++) { const t = i / 14; pkt.push([t * t * 0.42, t * 2.35, 0, 0.088 - t * 0.04 + (i % 2) * 0.007 + (t < 0.1 ? 0.04 : 0)]); }
  const laub = [];
  for (let i = 0; i < 17; i++) {
    const g = new THREE.PlaneGeometry(0.46, 1.5, 2, 7).translate(0, 0.75, 0), p = g.attributes.position, n = g.attributes.normal, a = i * 2.4, hang = 0.25 + (i / 17) * 1.15 + r.bereich(-0.1, 0.1), c = new Float32Array(p.count * 3);
    for (let e = 0; e < p.count; e++) { const x = p.getX(e), y = p.getY(e), w = 1.25 - hang * 0.65 - y * (0.75 + hang * 0.35), v = Math.abs(x) * 0.55; let s = 0, h = 0; for (let q = 0; q < 8; q++) { const u = 1.25 - hang * 0.65 - (y * q / 8) * (0.75 + hang * 0.35); s += Math.cos(u) * y / 8; h += Math.sin(u) * y / 8; } p.setXYZ(e, x, h - v * Math.cos(w), s + v * Math.sin(w) * 0.5); n.setXYZ(e, x * 1.2, 1, 0.35); c.fill(0.72 + 0.28 * y / 1.5, e * 3, e * 3 + 3); }
    g.rotateY(a).translate(0.42, 2.33, 0); g.setAttribute('color', new THREE.BufferAttribute(c, 3)); laub.push(g);
  }
  const nuss = [0, 1, 2, 3].map((i) => new THREE.SphereGeometry(0.06, 7, 5).translate(0.42 + Math.cos(i * 1.7) * 0.1, 2.24, Math.sin(i * 1.7) * 0.1));
  return { holz: mergeGeometries([ast(pkt, 8), ...nuss]), laub: mergeGeometries(laub) };
}
// Wind: Laub und Halme zittern, im Sturm biegt sich der ganze Baum mit der Höhe in den Wind, am Tornado im Kreis herum.
// Die Biegung rechnet in Weltmaßen und mit der Höhe über dem Fuß, damit Stamm und Krone desselben Baums zusammenbleiben
const wind = (st) => `{ vec4 w = instanceMatrix * vec4(transformed, 1.0); vec3 fuss = instanceMatrix[3].xyz; float hw = max(w.y - fuss.y, 0.0), s = uSturm.x; vec2 rel = w.xz - uWirbel.xy; float dw = max(length(rel), 0.6), tw = uWirbel.w * smoothstep(uWirbel.z, uWirbel.z * 0.2, dw), wild = min(1.4, s + tw);
    float b = sin(uZeit * (1.1 + 2.6 * wild) + w.x * 0.35 + w.z * 0.27) * 0.6 + sin(uZeit * (2.7 + 6.0 * wild) + w.x * 1.1 + w.y) * 0.3, z = 1.0 + 5.0 * wild; transformed.x += b * ${st} * z * max(position.y, 0.0); transformed.z += b * ${st} * 0.5 * z * max(position.y, 0.0);
    if (wild > 0.01) { float boe = 0.7 + 0.3 * sin(uZeit * 1.7 + fuss.x * 0.11 + fuss.z * 0.07) * sin(uZeit * 0.63 + fuss.z * 0.05); vec2 schub = uSturm.yz * s * boe + (vec2(-rel.y, rel.x) * 0.85 - rel * 0.45) / dw * tw * (0.8 + 0.2 * sin(uZeit * 5.0 + dw)); vec2 bg = schub * min(hw * hw * 0.045, 2.4);
      vec3 off = vec3(bg.x, -0.25 * dot(bg, bg) / max(hw, 1.0), bg.y), ax = instanceMatrix[0].xyz, ay = instanceMatrix[1].xyz, az = instanceMatrix[2].xyz; transformed += vec3(dot(off, ax) / dot(ax, ax), dot(off, ay) / dot(ay, ay), dot(off, az) / dot(az, az)); } }`;
export function laubMaterial(bild, st, trocken = 0.5) {
  const m = new THREE.MeshStandardMaterial({ map: bild(), alphaTest: 0.42, side: THREE.DoubleSide, roughness: 0.72, vertexColors: true, envMapIntensity: 0.5 });
  m.onBeforeCompile = (s) => {
    for (const k of ['uEis', 'uZeit', 'uWarm', 'uSonne', 'uNacht', 'uNass', 'uSturm', 'uWirbel']) s.uniforms[k] = U[k];
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nuniform float uZeit; uniform vec4 uSturm, uWirbel; varying vec3 vOrt;').replace('#include <begin_vertex>', `#include <begin_vertex>\n${wind(st)} vOrt = instanceMatrix[3].xyz;`);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\nuniform float uEis, uWarm, uNacht, uNass; uniform vec3 uSonne; varying vec3 vOrt; ${RAUSCHEN}`)
      // Blattnormalen nicht mit der Rückseite umdrehen: Laub soll wie eine Masse beleuchtet werden
      .replace('#include <normal_fragment_begin>', 'vec3 normal = normalize(vNormal); vec3 nonPerturbedNormal = normal;')
      .replace('#include <color_fragment>', `#include <color_fragment>
        float art = n2(vOrt.xz * 0.9 + 3.0); diffuseColor.rgb *= mix(vec3(0.36, 0.44, 0.33), vec3(0.66, 0.60, 0.42), art);
        diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.44, 0.48, 0.53), uEis * 0.72); diffuseColor.rgb = mix(diffuseColor.rgb, diffuseColor.rgb * vec3(1.9, 1.25, 0.6), uWarm * ${trocken.toFixed(2)});`)
      // Licht scheint durch die Blätter
      .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance += diffuseColor.rgb * vec3(0.95, 1.05, 0.5) * 0.12 * (1.0 - uNacht) * (1.0 - 0.6 * uNass);');
  };
  return m;
}
export const fernStamm = (k) => { const m = natur.info[k].mitte; return ast([[0, -0.3, 0, 0.17], [m[0] * 0.3, m[1] * 0.45, m[2] * 0.3, 0.1], [m[0], m[1], m[2], 0.05]], 5); };
export const BILDER = { laubBild, wedelBild, grasBild };

// ---------- Gescannte Bäume ----------
// Ferne: Büschel aus dem Scan als Flächen, dort, wo im echten Baum Laub sitzt
// licht: für den Wald am Horizont genügt je Büschel eine größere Fläche
export function fernBaum(k, licht = false) {
  const d = natur.feld(`${k}_bueschel`), n = d.length / 5, r = new Zufall(k.charCodeAt(0)), mitte = new V(...natur.info[k].mitte), P = [], N = [], T = [], C = [], I = [], x = new V(), y = new V(), z = new V(), p = new V(), q = new V();
  for (let i = 0; i < n; i++) {
    const [px, py, pz, rad, ao] = d.subarray(i * 5, i * 5 + 5); p.set(px, py, pz);
    for (let f = 0; f < (licht ? 1 : 3); f++) {
      z.copy(p).sub(mitte); z.y *= 0.6; z.normalize().add(q.set(r.bereich(-1, 1), r.bereich(-0.5, 0.8), r.bereich(-1, 1)).multiplyScalar(0.9)).normalize();
      x.crossVectors(OBEN, z).normalize(); y.crossVectors(z, x); const w = r.bereich(-0.5, 0.5), c = Math.cos(w), s = Math.sin(w), xx = x.clone().multiplyScalar(c).addScaledVector(y, s), yy = y.clone().multiplyScalar(c).addScaledVector(x, -s);
      const g = Math.max(0.28, rad) * (licht ? 2.7 : 1.75) * r.bereich(0.85, 1.15), t = r.ganz(8), u0 = (t % 4) / 4, v0 = 1 - (Math.floor(t / 4) + 1) / 2, b = P.length / 3, m = r.chance(0.5) ? 1 : -1;
      for (const [a, e] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) {
        q.copy(p).addScaledVector(xx, a * g * 0.5 * m).addScaledVector(yy, e * g * 0.5); P.push(q.x, q.y, q.z); T.push(u0 + (a + 1) / 8, v0 + (e + 1) / 4);
        q.sub(mitte); q.y += 0.35; q.normalize().lerp(z, 0.25).normalize(); N.push(q.x, q.y, q.z); C.push(ao, ao, ao);
      }
      I.push(b, b + 1, b + 2, b, b + 2, b + 3);
    }
  }
  return bau(P, N, T, C, I);
}
// Nähe: jedes Blatt einzeln, mit echter Lage und echtem Foto
export function nahBaum(k) {
  const d = natur.feld(`${k}_blatt`), W = 17, n = d.length / W, P = new Float32Array(n * 12), N = new Float32Array(n * 12), T = new Float32Array(n * 8), C = new Float32Array(n * 12), I = new Uint32Array(n * 6), mitte = natur.info[k].mitte;
  for (let i = 0; i < n; i++) {
    const a = d.subarray(i * W, i * W + W); let nx = a[4] * a[8] - a[5] * a[7], ny = a[5] * a[6] - a[3] * a[8], nz = a[3] * a[7] - a[4] * a[6]; const l = Math.hypot(nx, ny, nz) || 1; nx /= l; ny /= l; nz /= l;
    let kx = a[0] - mitte[0], ky = a[1] - mitte[1] + 0.4, kz = a[2] - mitte[2]; const m = Math.hypot(kx, ky, kz) || 1; kx /= m; ky /= m; kz /= m; if (nx * kx + ny * ky + nz * kz < 0) { nx = -nx; ny = -ny; nz = -nz; }
    [[-0.5, -0.5], [0.5, -0.5], [0.5, 0.5], [-0.5, 0.5]].forEach(([u, v], e) => { const o = i * 4 + e; for (let q = 0; q < 3; q++) P[o * 3 + q] = a[q] + a[3 + q] * u + a[6 + q] * v; N[o * 3] = nx * 0.45 + kx * 0.55; N[o * 3 + 1] = ny * 0.45 + ky * 0.55; N[o * 3 + 2] = nz * 0.45 + kz * 0.55; T[o * 2] = a[9] + (a[11] - a[9]) * (u + 0.5); T[o * 2 + 1] = a[10] + (a[12] - a[10]) * (v + 0.5); C.fill(a[16], o * 3, o * 3 + 3); });
    const b = i * 4; I.set([b, b + 1, b + 2, b, b + 2, b + 3], i * 6);
  }
  return bau(P, N, T, C, I);
}
function bau(P, N, T, C, I) { const g = new THREE.BufferGeometry(), f = (a, n) => new THREE.BufferAttribute(a instanceof Float32Array ? a : new Float32Array(a), n); g.setAttribute('position', f(P, 3)); g.setAttribute('normal', f(N, 3)); g.setAttribute('uv', f(T, 2)); g.setAttribute('color', f(C, 3)); g.setIndex(I instanceof Uint32Array ? new THREE.BufferAttribute(I, 1) : I); return g; }

// Blüte, Herbst und Paradiesgärten färben das Laub (welt/wille.js). mass: wie stark diese Pflanze mitmacht
const JAHR = /* glsl */`uniform vec2 uJahr; uniform vec4 uGarten[3];
vec3 jahreszeit(vec3 c, vec3 ort, vec3 p, float mass){ float g = uJahr.x; for (int i = 0; i < 3; i++) g = max(g, uGarten[i].w * smoothstep(uGarten[i].z + 2.0, uGarten[i].z - 1.0, distance(ort.xz, uGarten[i].xy))); if (g + uJahr.y < 0.004) return c;
  float l = dot(c, vec3(0.3, 0.5, 0.2)), z = h21(floor(ort.xz * 7.3)), k = smoothstep(0.34, 0.58, n3(p * 3.4 + z * 9.0)); vec3 rosa = mix(vec3(0.86, 0.42, 0.55), vec3(0.96, 0.86, 0.86), fract(z * 7.3)) * (0.42 + l * 3.2);
  c = mix(c, rosa, g * mass * step(0.12, z) * (0.30 + 0.70 * k)); vec3 gold = fract(z * 3.71) > 0.70 ? vec3(0.50, 0.075, 0.02) : mix(vec3(0.72, 0.24, 0.025), vec3(0.80, 0.48, 0.045), fract(z * 5.3)); return mix(c, gold * (0.30 + l * 4.2), uJahr.y * mass * step(0.07, fract(z * 11.0)) * (0.72 + 0.28 * k)); }`;
// Blattfarbe je Baum leicht verschieden, Sonne scheint durchs Laub, Schnee und Hitze wirken
function laubShader(s, st, durch, jahr = 1) {
  s.uniforms.uJahr = U.uJahr; s.uniforms.uGarten = U.uGarten;
  for (const k of ['uEis', 'uZeit', 'uWarm', 'uSonne', 'uNacht', 'uNass', 'uDunkel', 'uFinster', 'uSturm', 'uWirbel']) s.uniforms[k] = U[k];
  s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nuniform float uZeit; uniform vec4 uSturm, uWirbel; varying vec3 vOrt, vWeltP;').replace('#include <begin_vertex>', `#include <begin_vertex>\n${wind(st)} vOrt = instanceMatrix[3].xyz; vWeltP = (instanceMatrix * vec4(transformed, 1.0)).xyz;`);
  s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\nuniform float uEis, uWarm, uNacht, uNass, uDunkel, uFinster; uniform vec3 uSonne; varying vec3 vOrt, vWeltP; ${RAUSCHEN} ${JAHR}`)
    .replace('#include <normal_fragment_begin>', 'float faceDirection = 1.0; vec3 normal = normalize(vNormal); vec3 nonPerturbedNormal = normal;\n#ifdef USE_NORMALMAP_TANGENTSPACE\n mat3 tbn = getTangentFrame(-vViewPosition, normal, vNormalMapUv);\n#endif')
    .replace('#include <color_fragment>', `#include <color_fragment>
      float art = n2(vOrt.xz * 0.9 + 3.0); diffuseColor.rgb *= mix(vec3(0.66, 0.88, 0.60), vec3(0.94, 0.98, 0.62), art) * 1.05;
      diffuseColor.rgb = jahreszeit(diffuseColor.rgb, vOrt, vWeltP, ${jahr.toFixed(2)});
      diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.44, 0.48, 0.53), uEis * 0.72); diffuseColor.rgb = mix(diffuseColor.rgb, diffuseColor.rgb * vec3(1.8, 1.2, 0.6), uWarm * 0.45);`)
    .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
      { vec3 b = normalize(cameraPosition - vWeltP); float gegen = pow(max(dot(-b, uSonne), 0.0), 3.0); totalEmissiveRadiance += diffuseColor.rgb * vec3(1.05, 1.1, 0.45) * (${durch.toFixed(2)} + gegen * 0.55) * smoothstep(-0.05, 0.2, uSonne.y) * (1.0 - 0.92 * uFinster) * (1.0 - 0.7 * uNass) * (1.0 - uDunkel); }`);
}
export function blattFoto(bild, relief, schnitt) {
  const m = new THREE.MeshStandardMaterial({ map: bild, alphaTest: schnitt, side: THREE.DoubleSide, roughness: relief ? 0.9 : 0.6, vertexColors: true });
  if (relief) { m.normalMap = relief; m.normalScale.set(0.7, 0.7); }
  m.onBeforeCompile = (s) => laubShader(s, '0.006', 0.10); return mitSchein(m, 0.5, 'blatt');
}
export function halmFoto(bild, st) {
  const m = new THREE.MeshStandardMaterial({ map: bild, alphaTest: 0.35, side: THREE.DoubleSide, roughness: 0.75 });
  m.onBeforeCompile = (s) => { laubShader(s, st.toFixed(3), 0.16, 0.22); s.fragmentShader = s.fragmentShader.replace('float art = n2', 'diffuseColor.rgb *= 1.15; float art = n2').replace('vec3 normal = normalize(vNormal);', 'vec3 normal = normalize(mix(normalize(vNormal), normalize((viewMatrix * vec4(0.0, 1.0, 0.0, 0.0)).xyz), 0.7));'); };
  return mitSchein(m, 0.5, `halm${st}`);
}
export function holzFoto(bild, relief = null, st = 0.004) {
  const m = new THREE.MeshStandardMaterial({ map: bild, normalMap: relief, roughness: 0.94 });
  m.onBeforeCompile = (s) => { s.uniforms.uZeit = U.uZeit; s.uniforms.uEis = U.uEis; s.uniforms.uSturm = U.uSturm; s.uniforms.uWirbel = U.uWirbel; s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nuniform float uZeit; uniform vec4 uSturm, uWirbel; varying float vOben;').replace('#include <begin_vertex>', `#include <begin_vertex>\n${wind(st.toFixed(4))} vOben = normalize(mat3(instanceMatrix) * normal).y;`);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform float uEis; varying float vOben;').replace('#include <map_fragment>', '#include <map_fragment>\ndiffuseColor.rgb = mix(diffuseColor.rgb * 0.9, vec3(0.48, 0.52, 0.57), uEis * smoothstep(0.0, 0.6, vOben));'); };
  return mitSchein(m, 0.5, `holz${st}`);
}
export function felsFoto(bild, relief) {
  const m = new THREE.MeshStandardMaterial({ map: bild, normalMap: relief, roughness: 0.9 });
  m.onBeforeCompile = (s) => { s.uniforms.uEis = U.uEis; s.uniforms.uNass = U.uNass; s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying float vOben; varying vec3 vOrt;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvOben = normalize(mat3(instanceMatrix) * normal).y; vOrt = (instanceMatrix * vec4(position, 1.0)).xyz;');
    // Vom roten Wüstenstein zum grauen Inselfels, am Wasser dunkel und nass
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\nuniform float uEis, uNass; varying float vOben; varying vec3 vOrt; ${RAUSCHEN}`).replace('#include <map_fragment>', '#include <map_fragment>\n{ vec3 c = diffuseColor.rgb; c = mix(vec3(dot(c, vec3(0.35, 0.45, 0.2))), c, 0.28) * vec3(0.94, 0.93, 0.92); float moos = smoothstep(0.50, 0.64, f2(vOrt.xz * 2.2 + vOrt.y)) * smoothstep(0.2, 0.8, vOben) * smoothstep(1.0, 2.2, vOrt.y); c = mix(c, vec3(0.13, 0.15, 0.045), moos * 0.75); c *= mix(0.48, 1.0, smoothstep(0.1, 0.7, vOrt.y)) * (1.0 - 0.3 * uNass); diffuseColor.rgb = mix(c, vec3(0.48, 0.52, 0.57), uEis * smoothstep(0.2, 0.6, vOben)); }'); };
  return mitSchein(m, 0.5, 'fels');
}
