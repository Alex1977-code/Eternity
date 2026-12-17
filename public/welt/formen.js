// Baukasten für Gebäude. Jedes Teil trägt ein Material (M), das der Shader als Ziegel, Stroh, Holz, Glas usw. zeichnet.
import * as THREE from 'three';
import { U, RAUSCHEN } from './gemeinsam.js';
import { FOTO } from './foto.js';

export const M = { glatt: 0, ziegel: 1, dach: 2, stroh: 3, holz: 4, putz: 5, fassade: 6, erde: 7, stein: 8, glas: 9, metall: 10, halm: 11, laub: 12, burg: 13, solar: 14, wasser: 15, stoff: 16, blech: 17, asphalt: 18, paneel: 19, rasen: 20, ried: 21, klar: 22, blatt: 23, krume: 24 };       // stroh: runde Dächer, ried: ebene Strohflächen, klar: helles Glas für Hallen und Kuppeln
// Bewegte Teile: Stoff flattert im Wind, Beine der Zugtiere laufen gegengleich
export const WEHT = 1, BEIN_A = 2, BEIN_B = 3;
// Detailgrad beim Bauen: k verkleinert die Zahl der Segmente, fern lässt Kleinteile ganz weg
export const DETAIL = { k: 1, fern: false };
const seg = (n, min = 5) => Math.max(min, Math.round(n * DETAIL.k)), F = new THREE.Color(), FK = new THREE.Box3(), FG = new THREE.Vector3();
const LEER = () => { const g = new THREE.BufferGeometry(); for (const k of ['position', 'normal']) g.setAttribute(k, new THREE.BufferAttribute(new Float32Array(0), 3)); g.teil = null; return g; };
export function teil(geo, farbe, { x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, s = 1, ton = 0, licht = 0, m = 0, weht = 0, fest = false } = {}) {
  geo.applyMatrix4(new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz)), Array.isArray(s) ? new THREE.Vector3(...s) : new THREE.Vector3(s, s, s)));
  // Aus der Ferne sieht man nur Leuchtendes und Großes
  if (DETAIL.fern && !fest) { FK.setFromBufferAttribute(geo.attributes.position).getSize(FG); if (Math.max(FG.x, FG.y, FG.z) < (licht ? 0.16 : 0.34)) return LEER(); }
  F.set(farbe); geo.teil = { r: F.r, g: F.g, b: F.b, ton, licht, m, weht }; return geo;
}
// Wenige Seiten heißt echte Kanten: jede Fläche bekommt ihre eigene Normale
export const kantig = (g) => { const k = g.toNonIndexed(); k.computeVertexNormals(); return k; };
export const kasten = (b, h, t, f, o = {}) => teil(new THREE.BoxGeometry(b, h, t), f, { ...o, y: (o.y || 0) + h / 2 });
export const rohr = (ro, ru, h, f, o = {}, n = 12) => teil(n <= 8 && Math.max(ro, ru) > 0.12 ? kantig(new THREE.CylinderGeometry(ro, ru, h, n, 1)) : new THREE.CylinderGeometry(ro, ru, h, seg(n, 4), 1), f, { ...o, y: (o.y || 0) + h / 2 });
export const kugel = (r, f, o = {}, d = 2) => teil(new THREE.IcosahedronGeometry(r, DETAIL.fern ? Math.max(0, d - 1) : d), f, o);
export const kuppel = (r, f, o = {}, n = 24) => teil(new THREE.SphereGeometry(r, seg(n, 8), seg(10, 4), 0, Math.PI * 2, 0, Math.PI / 2), f, o);
export const kegel = (r, h, f, o = {}, n = 16) => teil(n <= 8 && r > 0.12 ? kantig(new THREE.ConeGeometry(r, h, n)) : new THREE.ConeGeometry(r, h, seg(n, 4)), f, { ...o, y: (o.y || 0) + h / 2 });
export const ring = (r, d, f, o = {}) => teil(new THREE.TorusGeometry(r, d, seg(d < 0.03 ? 5 : 8, 4), seg(Math.min(48, 14 + r * 30), 10)), f, { rx: Math.PI / 2, ...o });
// Drehkörper aus [Radius, Höhe]-Punkten
export const dreh = (punkte, f, o = {}, n = 24) => teil(new THREE.LatheGeometry(punkte.map(([x, y]) => new THREE.Vector2(Math.max(0.001, x), y)), seg(n, 8)), f, o);
// Fertige Teile gemeinsam versetzen und drehen
export const setz = (x, y, z, ry, ...t) => { const m = new THREE.Matrix4().makeRotationY(ry).setPosition(x, y, z); return t.flat(Infinity).map((g) => g.applyMatrix4(m)); };
// Alle Teile zu einem Netz mit kleinen Datentypen: 24 Byte je Punkt statt 48
export function fuege(...t) {
  const l = t.flat(Infinity).filter((g) => g && g.teil && g.attributes.position.count); let n = 0, k = 0; for (const g of l) { n += g.attributes.position.count; k += g.index ? g.index.count : g.attributes.position.count; }
  const pos = new Float32Array(n * 3), nor = new Int8Array(n * 4), col = new Uint8Array(n * 4), art = new Uint8Array(n * 4), ind = new Uint32Array(k); let v = 0, i = 0;
  for (const g of l) {
    const p = g.attributes.position, a = p.array, q = g.attributes.normal.array, c = p.count, d = g.teil, rot = Math.sqrt(d.r) * 255, gr = Math.sqrt(d.g) * 255, bl = Math.sqrt(d.b) * 255, T = g.attributes.toenung?.array;      // toenung: eigene Farbe je Punkt (feldfrucht.js)
    pos.set(a, v * 3);
    for (let e = 0; e < c; e++) { const w = (v + e) * 4; nor[w] = q[e * 3] * 127; nor[w + 1] = q[e * 3 + 1] * 127; nor[w + 2] = q[e * 3 + 2] * 127; if (T) { col[w] = Math.min(255, Math.sqrt(T[e * 3]) * 255); col[w + 1] = Math.min(255, Math.sqrt(T[e * 3 + 1]) * 255); col[w + 2] = Math.min(255, Math.sqrt(T[e * 3 + 2]) * 255); } else { col[w] = rot; col[w + 1] = gr; col[w + 2] = bl; } col[w + 3] = 255; art[w] = d.ton * 255; art[w + 1] = Math.min(255, d.licht * 100); art[w + 2] = d.m; art[w + 3] = d.weht; }
    if (g.index) for (let e = 0; e < g.index.count; e++) ind[i++] = v + g.index.array[e]; else for (let e = 0; e < c; e++) ind[i++] = v + e;
    v += c;
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.BufferAttribute(nor, 4, true)); g.setAttribute('color', new THREE.BufferAttribute(col, 4, true)); g.setAttribute('aArt', new THREE.BufferAttribute(art, 4)); g.setIndex(new THREE.BufferAttribute(ind, 1));
  return g;
}
// Satteldach aus zwei dicken Dachflächen mit Überstand, First entlang z, dazu die Giebelwände
export function dach(b, h, t, f, o = {}) {
  const w = Math.atan2(h, b / 2), l = Math.hypot(b / 2, h) + 0.1, d = o.dick || 0.07, gr = new THREE.Matrix4().compose(new THREE.Vector3(o.x || 0, o.y || 0, o.z || 0), new THREE.Quaternion().setFromEuler(new THREE.Euler(0, o.ry || 0, 0)), new THREE.Vector3(1, 1, 1));
  const platte = (v) => new THREE.BoxGeometry(l, d, t).translate(v * l / 2, 0, 0).applyMatrix4(new THREE.Matrix4().makeRotationZ(-v * w)).translate(0, h + d * 0.6, 0), g0 = b / 2 - (o.ueber ?? 0.12);
  // Giebel als flache Dreiecke vorn und hinten
  const giebel = new THREE.BufferGeometry(), z0 = t / 2 - 0.15, hg = h * g0 / (b / 2); giebel.setAttribute('position', new THREE.BufferAttribute(new Float32Array([-g0, 0, z0, g0, 0, z0, 0, hg, z0, g0, 0, -z0, -g0, 0, -z0, 0, hg, -z0]), 3)); giebel.setAttribute('normal', new THREE.BufferAttribute(new Float32Array([0, 0, 1, 0, 0, 1, 0, 0, 1, 0, 0, -1, 0, 0, -1, 0, 0, -1]), 3));
  return [teil(platte(1), f, { m: M.dach, ...o, x: 0, y: 0, z: 0, ry: 0 }), teil(platte(-1), f, { m: M.dach, ...o, x: 0, y: 0, z: 0, ry: 0 }), teil(giebel, o.giebel || '#cdbf9f', { m: o.gm ?? M.putz, ton: o.gton || 0 }), DETAIL.fern || o.first === false ? [] : kasten(0.1, 0.05, t + 0.02, f, { m: o.m ?? M.dach, y: h + 0.08 })].flat().map((g) => g.applyMatrix4(gr));
}
// Walmdach: vier Flächen, First der Länge nach (t), bei first = 0 ein Zeltdach
export function walm(b, h, t, f, { first = Math.max(0, t - b), x = 0, y = 0, z = 0, ry = 0, m = M.dach } = {}) {
  const e = first / 2, B = b / 2, T = t / 2, P = [[-B, 0, T], [B, 0, T], [B, 0, -T], [-B, 0, -T], [0, h, e], [0, h, -e]], fl = [[0, 1, 4], [1, 2, 5], [1, 5, 4], [2, 3, 5], [3, 0, 4], [3, 4, 5]], p = [], g = new THREE.BufferGeometry(); for (const d of fl) for (const i of d) p.push(...P[i]);
  g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(p), 3)); g.computeVertexNormals();
  return [teil(g, f, { m }), DETAIL.fern ? [] : kasten(b + 0.03, 0.05, t + 0.03, f, { m, y: -0.05 })].flat().map((q) => q.applyMatrix4(new THREE.Matrix4().makeRotationY(ry).setPosition(x, y, z)));
}
const ebene = (b, h, f, o) => teil(new THREE.PlaneGeometry(b, h), f, { ...o, y: o.y + h / 2, fest: true });
// Fenster mit Rahmen, in die Wand gesetzt. seite: 0 vorn, 1 rechts, 2 hinten, 3 links
export function fenster(x, y, b, h, tiefe, seite = 0, rahmen = '#5b4632', einfach = false) {
  const r = new THREE.Matrix4().makeRotationY(seite * Math.PI / 2);
  if (DETAIL.fern) return [ebene(b + 0.05, h + 0.05, '#ffd08a', { x, y, z: tiefe + 0.05, m: M.glas, licht: 1 }).applyMatrix4(r)];
  return [kasten(b + 0.09, h + 0.09, 0.07, rahmen, { x, y: y - 0.045, z: tiefe, m: M.holz }), ebene(b, h, '#ffd08a', { x, y, z: tiefe + 0.046, m: M.glas, licht: 1 }), kasten(0.022, h, 0.11, rahmen, { x, y, z: tiefe }), einfach ? [] : kasten(b, 0.022, 0.11, rahmen, { x, y: y + h / 2, z: tiefe }), einfach ? [] : kasten(b + 0.13, 0.035, 0.14, rahmen, { x, y: y - 0.07, z: tiefe })].flat().map((g) => g.applyMatrix4(r));
}
export const tuer = (x, b, h, tiefe, f = '#4a3020', ton = 0) => [kasten(b + 0.1, h + 0.05, 0.06, '#3b2a1c', { x, z: tiefe, m: M.holz }), kasten(b, h, 0.085, f, { x, z: tiefe, m: M.holz, ton }), kugel(0.018, '#b99a4c', { x: x + b * 0.34, y: h * 0.48, z: tiefe + 0.055, m: M.metall }, 0)];

// 1,02 bis 1,42 heißt ebenfalls ganz, dazu wie viele Fenster leuchten (0 bis 1): je nachdem, wer daheim und wach ist (bauten.js).
// Plus 100 je Achtel, um das sich der Bau auflöst, weil er den Blick verstellt (Stapel.freieSicht).
// Vierter Farbwert eines Stücks: 1 ganz, 0,5 ganz und stehendes Zugtier, darunter null eine Baustelle, die erst bis -Wert Meter steht, über 2 eine Ruine mit zackiger Krone
const SCHNITT = `if (vWeg > 0.0 && vObj.y > 0.16 && fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(0.06711056, 0.00583715)))) < vWeg * 1.02) discard; if (vSchnitt < 0.0) { if (vObj.y > -vSchnitt + (n2(vec2((vObj.x + vObj.z) * 5.0, 1.0)) - 0.5) * 0.3) discard; } else if (vSchnitt > 1.5) { if (vObj.y > vSchnitt - 2.0 + (n2(vec2((vObj.x - vObj.z) * 1.6, 4.0)) - 0.4) * 1.7 + (n2(vec2((vObj.x + vObj.z) * 6.0, 9.0)) - 0.5) * 0.3) discard; }`;
// Schatten für angeschnittene Häuser. Löst sich ein Haus vor dem Auge auf, geht sein Schatten mit, sonst läge er auf dem, was man sehen will
export function schattenMaterial() {
  const mat = new THREE.MeshDepthMaterial({ side: THREE.DoubleSide });
  mat.onBeforeCompile = (s) => {
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vObj; varying float vSchnitt, vWeg;').replace('#include <begin_vertex>', `#include <begin_vertex>\nvObj = position; vSchnitt = 1.0; vWeg = 0.0;
      #ifdef USE_BATCHING_COLOR
        vSchnitt = getBatchingColor(getIndirectIndex(gl_DrawID)).a; { float wg = floor((vSchnitt + 50.0) * 0.01); vWeg = wg * 0.125; vSchnitt -= 100.0 * wg; }
      #endif`);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\nvarying vec3 vObj; varying float vSchnitt, vWeg; ${RAUSCHEN}`).replace('void main() {', `void main() { ${SCHNITT}`);
  };
  return mat;
}
export function buntMaterial(mehr = {}) {
  const mat = new THREE.MeshStandardMaterial({ vertexColors: true, ...mehr });
  mat.onBeforeCompile = (s) => {
    for (const k of ['uStrom', 'uNacht', 'uEis', 'uZeit', 'uVerkehr', 'uNass', 'uBauF', 'uBauN']) s.uniforms[k] = U[k];
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec4 aArt; uniform float uZeit, uVerkehr; varying vec3 vArt, vObj, vFl; varying float vHaus, vOben, vSchnitt, vWeg;').replace('#include <begin_vertex>', `#include <begin_vertex>
        if (aArt.w > 3.5) { float hw = position.y * position.y * 0.16; transformed.x += hw * (sin(uZeit * 1.3 + position.x * 1.7 + position.z * 1.1 + vHaus * 40.0) + 0.4 * sin(uZeit * 3.1 + position.x * 6.0 + position.z * 4.0)); transformed.z += hw * 0.6 * sin(uZeit * 1.7 + position.z * 2.3 + vHaus * 20.0); } else if (aArt.w > 0.5) { if (aArt.w < 1.5) { float wd = sin(uZeit * 4.3 + position.x * 5.0 + position.z * 4.0 + vHaus * 30.0); transformed += normal * wd * 0.025; transformed.y += wd * 0.008; } else if (position.y < 0.3) { float w = uVerkehr * 9.0 + (aArt.w > 2.5 ? 3.1416 : 0.0), geht = step(0.75, vSchnitt); transformed.z += sin(w) * (0.3 - position.y) * 0.55 * geht; transformed.y += max(0.0, cos(w)) * 0.03 * geht; } }`)
      .replace('#include <color_vertex>', `vSchnitt = 1.0; vWeg = 0.0; vArt = vec3(aArt.x / 255.0, aArt.y * 0.01, aArt.z); vObj = position; vFl = normal; vHaus = 0.0; vOben = normal.y;
        #ifdef USE_INSTANCING
          vHaus = fract(instanceMatrix[3].x * 0.731 + instanceMatrix[3].z * 0.417);
        #endif
        #ifdef USE_BATCHING
          { float bi = getIndirectIndex(gl_DrawID); mat4 bm = getBatchingMatrix(bi); vHaus = fract(bm[3].x * 0.731 + bm[3].z * 0.417);
          #ifdef WANDERT
            vHaus = fract(bi * 0.6180339 + 0.21);      // was fährt oder fliegt, behält sein Muster, statt es mit jedem Meter zu wechseln
          #endif
          }
        #endif
        vColor = vec4(color.rgb * color.rgb, 1.0);
        #ifdef USE_INSTANCING_COLOR
          vColor.rgb *= mix(vec3(1.0), instanceColor.rgb, vArt.x);
        #endif
        #ifdef USE_BATCHING_COLOR
          { vec4 bf = getBatchingColor(getIndirectIndex(gl_DrawID)); vSchnitt = bf.a; float wg = floor((bf.a + 50.0) * 0.01); vWeg = wg * 0.125; vSchnitt -= 100.0 * wg; vColor.rgb *= mix(vec3(1.0), bf.rgb, vArt.x); }
        #endif`);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
      varying vec3 vArt, vObj, vFl; varying float vHaus, vOben, vSchnitt, vWeg; uniform float uNacht, uStrom, uEis, uZeit, uNass; uniform sampler2DArray uBauF, uBauN; float rauh, metall, glut, staerkeN; vec3 fotoT; vec2 fotoUV;
      ${RAUSCHEN} ${FOTO}
      float fuge(float x, float b){ float f = abs(fract(x) - 0.5), w = fwidth(x); return mix(smoothstep(0.5 - b - w, 0.5 - b + w, f), b * 2.0, smoothstep(0.25, 0.8, w)); }`)
      .replace('#include <color_fragment>', `${SCHNITT}
        diffuseColor *= vColor;
        { vec3 c = diffuseColor.rgb, p = vObj, af = abs(vFl); int art = int(vArt.z + 0.5);
          vec2 w = af.y > 0.75 ? p.xz : af.x > af.z ? p.zy : p.xy;
          float fl = f2(p.xz * 2.3 + p.y * 1.7 + vHaus * 40.0), korn = n3(p * 42.0), wach = vSchnitt > 1.01 && vSchnitt < 1.5 ? (vSchnitt - 1.02) * 2.5 : -1.0; rauh = 0.85; metall = 0.0; glut = vArt.y;
          fotoT = vec3(0.0, 0.0, 1.0); fotoUV = w; staerkeN = 0.0;
          // Jede Wand zeigt ein echtes Foto; die Baufarbe gibt nur noch den Ton vor
          float lage = -1.0, sk = 1.0, farbig = 0.35; vec2 u = w; vec3 mittel = vec3(0.3);
          if (art == 1) { lage = 3.0; sk = 0.80; farbig = 0.35; mittel = vec3(0.24, 0.14, 0.10); }
          else if (art == 2) { float a = af.x > 0.2 ? p.z : p.x; u = vec2(a, p.y / max(0.3, sqrt(max(0.0, 1.0 - vFl.y * vFl.y)))); bool rot = c.r > c.b * 1.6; lage = rot ? 1.0 : 2.0; sk = rot ? 1.5 : 1.7; farbig = 0.12; }
          else if (art == 3) { float a = atan(p.z, p.x); u = vec2(a * 1.15 * max(0.35, length(p.xz)) , length(vec2(length(p.xz), p.y)) * 1.1); lage = 0.0; sk = 1.15; farbig = 0.1; }
          else if (art == 21) { float a = af.x > 0.2 ? p.z : p.x; u = vec2(a, p.y / max(0.3, sqrt(max(0.0, 1.0 - vFl.y * vFl.y)))); if (af.y > 0.97) u = p.xz; u += vHaus * 2.0; lage = 0.0; sk = 1.25; farbig = 0.1; }
          else if (art == 4) { u = af.y > 0.75 ? p.zx : w.yx; lage = 7.0; sk = 0.95; farbig = 0.55; mittel = vec3(0.30, 0.18, 0.10); }
          else if (art == 5) { bool lehm = dot(c, vec3(0.33)) < 0.36; lage = lehm ? 4.0 : 5.0; sk = 1.6; farbig = 0.75; mittel = lehm ? vec3(0.36, 0.27, 0.19) : vec3(0.34, 0.33, 0.28); if (max(c.r, max(c.g, c.b)) - min(c.r, min(c.g, c.b)) < 0.13 * max(c.r, max(c.g, c.b))) { lage = 8.0; mittel = vec3(0.33, 0.31, 0.28); farbig = 0.9; sk = 2.2; } }
          else if (art == 7 || art == 11) { lage = art == 7 ? 9.0 : 0.0; sk = 1.1; farbig = art == 7 ? 0.5 : 0.9; mittel = art == 7 ? vec3(0.12, 0.08, 0.055) : vec3(0.30, 0.25, 0.16); }
          else if (art == 13) { lage = 10.0; sk = 1.0; farbig = 0.92; mittel = vec3(0.125); }
          else if (art == 8) { lage = 6.0; sk = 1.9; farbig = 0.8; mittel = vec3(0.34, 0.27, 0.22); }
          // Jedes Haus bekommt einen eigenen Ton: Putz mal gelblich, mal rosa, mal grau, Ziegel und Dächer heller oder dunkler
          if (vArt.x < 0.01 && lage != 8.0) { float h1 = fract(vHaus * 17.3), h2 = fract(vHaus * 53.7); if (art == 5) c *= mix(vec3(1.0), h1 < 0.22 ? vec3(1.28, 1.02, 0.62) : h1 < 0.40 ? vec3(1.20, 0.92, 0.80) : h1 < 0.54 ? vec3(0.84, 0.98, 1.10) : h1 < 0.68 ? vec3(0.92, 1.06, 0.80) : vec3(1.18, 1.20, 1.22), lage == 4.0 ? 0.3 : 0.85) * (0.92 + 0.28 * h2); else if (art == 1 || art == 2 || art == 4) c *= mix(vec3(0.74, 0.70, 0.70), vec3(1.16, 1.12, 1.08), h2); }
          if (lage >= 0.0) { fotoUV = u / sk + vHaus * 3.7; vec3 f = texture(uBauF, vec3(fotoUV, lage)).rgb; if (lage == 5.0) f = mix(vec3(dot(f, vec3(0.38, 0.36, 0.26))), f, 0.45) * vec3(1.32, 1.23, 1.18); if (art == 8) f = mix(vec3(dot(f, vec3(0.34, 0.46, 0.20))), f, 0.4) * 1.08; if (art == 13) f = mix(vec3(dot(f, vec3(0.34, 0.46, 0.20))), f, 0.14); fotoT = texture(uBauN, vec3(fotoUV, lage)).xyz * 2.0 - 1.0; staerkeN = 1.2; c = f * mix(vec3(1.0), c / mittel, farbig) * (0.88 + 0.24 * fl); rauh = 0.88; if (lage == 4.0) c = mix(vec3(dot(c, vec3(0.35, 0.45, 0.2))), c, 0.78) * 1.15;
            if (art == 5) { c = mix(c, c * vec3(0.60, 0.55, 0.48), smoothstep(0.42, 0.0, p.y + fl * 0.25) * 0.7); c *= 1.0 - (lage == 8.0 ? 0.12 : 0.22) * smoothstep(0.60, 0.75, n2(vec2((p.x + p.z) * 7.0, p.y * 0.7))); }
            if (art == 8) { vec2 q = w / vec2(0.44, 0.24); q.x += h21(vec2(floor(q.y), 4.0)) * 0.8; float fu = max(fuge(q.x + 0.5, 0.02), fuge(q.y + 0.5, 0.035)); c *= (0.84 + 0.25 * h21(floor(q))) * (1.0 - 0.5 * fu); }
            if (art == 2) { float dh = fract(vHaus * 29.1); vec3 dt = dh < 0.3 ? vec3(0.62, 0.66, 0.72) : dh < 0.5 ? vec3(0.80, 0.98, 1.05) : dh < 0.7 ? vec3(1.0, 1.12, 1.0) : vec3(1.05); c = mix(vec3(dot(c, vec3(0.4, 0.4, 0.2))), c, dh < 0.5 ? 0.62 : 0.88) * dt * 1.02 * (0.80 + 0.34 * smoothstep(0.25, 0.75, n2(p.xz * 2.1 + vHaus * 60.0))); c = mix(c, vec3(0.075, 0.085, 0.035), smoothstep(0.66, 0.86, f2(w * 1.7 + vHaus * 50.0)) * 0.6); }
            if (art == 21) c *= (0.82 + 0.30 * n2(vec2(u.x * 3.0, u.y * 0.8))) * (0.86 + 0.22 * fract(u.y * 2.6 + n2(vec2(u.x * 6.0, 2.0)) * 0.35));
            if (art == 3) c *= 0.80 + 0.35 * fract(length(vec2(length(p.xz), p.y)) * 3.2 + n2(vec2(atan(p.z, p.x) * 9.0, 1.0)) * 0.5); }
          if (art == 6) { vec2 q = vec2(af.x > af.z ? p.z : p.x, p.y) / mix(vec2(0.235, 0.40), vec2(0.30, 0.44), step(0.5, fract(vHaus * 11.0))); if (af.x < 0.98 && af.z < 0.98) q.x = atan(p.x, p.z) * 4.0;
            float bau = fract(vHaus * 31.7), steg = bau < 0.4 ? max(fuge(q.x + 0.5, 0.055), fuge(q.y + 0.5, 0.10)) : bau < 0.7 ? max(fuge(q.x + 0.5, 0.17), fuge(q.y + 0.5, 0.05)) : max(fuge(q.x * 0.5 + 0.5, 0.02), fuge(q.y + 0.5, 0.08)), bruest = step(fract(q.y), bau < 0.4 ? 0.24 : bau < 0.7 ? 0.1 : 0.42); vec2 id = floor(q) + floor(vHaus * 97.0);
            float z = h21(id * 1.37 + floor(vFl.xz * 3.0 + 0.5)), an = step(wach < -0.5 ? 0.6 : 1.001 - wach * 0.75, fract(z * 7.3 + floor(uZeit * 0.02 + z * 9.0) * 0.13));
            if (af.y > 0.75) { c = vec3(0.30, 0.31, 0.32) * (0.75 + 0.4 * fl); } else {
              vec3 glas = mix(vec3(0.035, 0.065, 0.085), vec3(0.09, 0.13, 0.15), z); float gt = fract(vHaus * 7.7); glas *= gt < 0.3 ? vec3(0.7, 1.25, 1.1) : gt < 0.45 ? vec3(1.9, 1.35, 0.8) : vec3(1.0); c *= mix(vec3(0.62, 0.60, 0.58), vec3(1.16, 1.12, 1.02), fract(vHaus * 43.0)); c = mix(glas, c * (0.85 + 0.2 * fl), max(steg, bruest)); rauh = mix(0.07, 0.6, max(steg, bruest)); metall = mix(0.55, 0.25, max(steg, bruest));
              glut = (1.0 - max(steg, bruest)) * an * (0.45 + 0.55 * z); } }
          else if (art == 9) { float a = step(wach < -0.5 ? 0.3 : 1.001 - wach, fract(vHaus * 13.0 + h21(floor(p.xz * 2.0 + p.y)) )); glut = vArt.y * a; c = mix(vec3(0.05, 0.07, 0.085), c, uNacht * a * 0.9); rauh = 0.08; metall = 0.35; }
          else if (art == 10) { c *= 0.85 + 0.25 * fl; rauh = 0.32 + 0.2 * fl; metall = 0.75; }
          else if (art == 12) { float bl = n3(p * 13.0 + vHaus * 50.0), gr = n3(p * 38.0); c *= (0.25 + 1.05 * bl) * (0.45 + 1.1 * gr); c = mix(c, c * vec3(1.35, 1.15, 0.6), smoothstep(0.55, 0.9, bl) * 0.5); rauh = 0.82; }
          else if (art == 22) { float sp = n2(w * 1.7 + vHaus * 20.0); c = mix(c * 0.55, vec3(0.62, 0.72, 0.76), 0.25 + 0.3 * sp); rauh = 0.07; metall = 0.15; glut = vArt.y * 0.8; }
          else if (art == 23) { c *= 0.82 + 0.4 * n3(p * 9.0 + vHaus * 30.0); c = mix(c, c * vec3(1.25, 1.08, 0.7), smoothstep(0.55, 0.8, n2(p.xz * 0.9 + vHaus * 60.0)) * 0.5); rauh = 0.78; }
          else if (art == 24) { vec3 f = texture(uBauF, vec3(p.xz / 1.1 + vHaus * 3.7, 9.0)).rgb; c = f * c / vec3(0.12, 0.08, 0.055) * 0.95; rauh = 0.95; }
          else if (art == 14) { vec2 q = w / vec2(0.16, 0.24); float l = max(fuge(q.x + 0.5, 0.04), fuge(q.y + 0.5, 0.03)); c = mix(vec3(0.012, 0.028, 0.085) * (0.8 + 0.5 * h21(floor(q))), vec3(0.30, 0.33, 0.36), l); rauh = 0.14; metall = 0.5; }
          else if (art == 15) { float we = n2(p.xz * 7.0 + uZeit * 0.8) * 0.5 + n2(p.xz * 13.0 - uZeit * 1.1) * 0.5; c = mix(c * vec3(0.10, 0.12, 0.09), c * vec3(0.24, 0.26, 0.20), we); rauh = 0.04; metall = 0.1; }
          else if (art == 16) { float str = step(0.5, fract((af.x > 0.9 ? p.z : p.x) * 4.6)), fa = n2(vec2(w.x * 160.0, w.y * 8.0)) * 0.5 + n2(vec2(w.x * 8.0, w.y * 160.0)) * 0.5; c = mix(c, mix(c, vec3(0.80, 0.76, 0.66), 0.85), str * step(0.5, fract(vHaus * 19.0 + vArt.x * 0.3))) * (0.80 + 0.3 * fa) * (0.9 + 0.2 * fl); rauh = 0.95; }
          else if (art == 17) { float wl = sin((af.x > af.z ? p.z : p.x) * 62.0); wl = mix(wl, 0.0, smoothstep(0.02, 0.06, fwidth(p.x + p.z))); c *= 0.82 + 0.16 * wl; c = mix(c, vec3(0.24, 0.10, 0.05), smoothstep(0.55, 0.8, f2(w * 3.1 + vHaus * 30.0)) * 0.55); rauh = 0.5; metall = 0.45; }
          else if (art == 18) { c *= 0.75 + 0.5 * n2(w * 60.0) * fl * 1.6; rauh = 0.93; }
          else if (art == 20) { c *= vec3(1.15, 1.0, 0.62) * (0.5 + 0.55 * n2(w * 31.0) + 0.45 * n2(w * 67.0)) * (0.7 + 0.5 * fl); rauh = 0.95; }
          else if (art == 19) { float typ = fract(vHaus * 41.0), hoch = typ < 0.5 ? 0.46 : 0.62, y = p.y / hoch, rund = step(af.x, 0.98) * step(af.z, 0.98), xq = rund > 0.5 ? atan(p.x, p.z) * 3.0 : (af.x > af.z ? p.z : p.x) * 1.6, seite = 1.0 - step(0.75, af.y); vec2 id = vec2(floor(xq * 1.3), floor(y)) + floor(vHaus * 60.0);
            // Drei Fassaden: schmale Bänder, einzelne Fenster, hohe Schlitze. Dazu Hüllen in Weiß, Silber, Sand und Blassgrün
            float fy = fract(y), fx = fract(xq * 1.3), na = max(fuge(xq + 0.5 * floor(y), 0.012), fuge(y, 0.012)), band = typ < 0.4 ? step(0.40, fy) * step(fy, 0.64) : typ < 0.75 ? step(0.34, fy) * step(fy, 0.72) * step(0.14, fx) * step(fx, 0.86) : step(0.16, fy) * step(fy, 0.84) * step(0.36, fx) * step(fx, 0.64);
            band *= seite * step(0.10, h21(id.yy * 1.7)); band = mix(band, band * 0.6 + 0.12 * seite, smoothstep(0.25, 0.8, fwidth(y) + fwidth(xq)));
            float ht = fract(vHaus * 67.0); c *= ht < 0.35 ? vec3(1.0) : ht < 0.55 ? vec3(0.72, 0.78, 0.84) : ht < 0.78 ? vec3(1.02, 0.92, 0.78) : vec3(0.80, 0.93, 0.86); c *= (0.86 + 0.18 * fl) * (1.0 - 0.35 * na * (1.0 - band));
            vec3 gl = mix(vec3(0.055, 0.095, 0.120), vec3(0.14, 0.21, 0.25), h21(id * 2.7)); c = mix(c, gl, band); rauh = mix(0.36, 0.10, band); metall = mix(0.10, 0.45, band); glut = band * (0.25 + 0.75 * step(wach < -0.5 ? 0.45 : 1.001 - wach * 0.8, h21(id * 1.31))) * 0.85; }
          c *= mix(1.0, 0.55 + 0.45 * smoothstep(-0.05, 0.5, p.y), step(0.5, vArt.z) * step(af.y, 0.8));
          float schnee = uEis * smoothstep(0.3, 0.7, vOben) * (1.0 - clamp(vArt.y, 0.0, 1.0)) * smoothstep(0.1, 0.5, 0.35 + fl); c = mix(c, vec3(0.50, 0.54, 0.59), schnee * 0.9); rauh = mix(rauh, rauh * 0.45, uNass * 0.7);
          diffuseColor.rgb = c; }`)
      // Blätter haben zwei gleich helle Seiten: die Normale nicht umdrehen
      .replace('#include <normal_fragment_begin>', '#include <normal_fragment_begin>\n#ifndef FLAT_SHADED\nif (int(vArt.z + 0.5) == 23) { normal = normalize(vNormal); nonPerturbedNormal = normal; }\n#endif')
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor = rauh;')
      .replace('#include <metalnessmap_fragment>', 'float metalnessFactor = metall;')
      .replace('#include <normal_fragment_maps>', 'if (staerkeN > 0.0) normal = fotorelief(normal, fotoT, fotoUV, staerkeN); else if (int(vArt.z + 0.5) == 15) { vec2 q = vObj.xz * 9.0; normal = normalize(normal + (viewMatrix * vec4(n2(q + uZeit * 1.2) - 0.5, 0.0, n2(q * 1.1 + 40.0 - uZeit) - 0.5, 0.0)).xyz * 0.35); } else if (int(vArt.z + 0.5) == 12) { vec3 q = vObj * 19.0 + vHaus * 40.0; normal = normalize(normal + (viewMatrix * vec4(n3(q) - 0.5, n3(q + 31.0) - 0.5, n3(q + 57.0) - 0.5, 0.0)).xyz * 2.2); }')
      .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
        if (int(vArt.z + 0.5) == 23) totalEmissiveRadiance += diffuseColor.rgb * vec3(1.0, 1.05, 0.5) * 0.10 * (1.0 - uNacht) * (1.0 - 0.7 * uNass);
        { int art = int(vArt.z + 0.5); vec3 lampe = art == 19 ? mix(vec3(1.0, 0.80, 0.55), vec3(0.60, 0.88, 1.0), step(0.6, fract(vHaus * 9.0))) : art == 6 ? mix(vec3(1.0, 0.74, 0.42), vec3(0.80, 0.90, 1.0), step(0.7, fract(vHaus * 5.0 + floor(vObj.y)*0.31))) : vColor.rgb;
          totalEmissiveRadiance += lampe * glut * (art == 6 || art == 9 || art == 19 || art == 22 ? 1.25 * uNacht : 0.25 + 2.2 * uNacht) * uStrom; }`);
  };
  return mat;
}
