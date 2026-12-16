// Baukasten für Gebäude. Jedes Teil trägt ein Material (M), das der Shader als Ziegel, Stroh, Holz, Glas usw. zeichnet.
import * as THREE from 'three';
import { mergeGeometries } from '../vendor/BufferGeometryUtils.js';
import { U, RAUSCHEN } from './gemeinsam.js';
import { FOTO } from './foto.js';

export const M = { glatt: 0, ziegel: 1, dach: 2, stroh: 3, holz: 4, putz: 5, fassade: 6, erde: 7, stein: 8, glas: 9, metall: 10, halm: 11 };
const F = new THREE.Color();
export function teil(geo, farbe, { x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, s = 1, ton = 0, licht = 0, m = 0 } = {}) {
  const g = geo.index ? geo.toNonIndexed() : geo;
  g.deleteAttribute('uv');
  g.applyMatrix4(new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz)), Array.isArray(s) ? new THREE.Vector3(...s) : new THREE.Vector3(s, s, s)));
  const n = g.attributes.position.count, c = new Float32Array(n * 3), t = new Float32Array(n * 3);
  F.set(farbe);
  for (let i = 0; i < n; i++) { c[i * 3] = F.r; c[i * 3 + 1] = F.g; c[i * 3 + 2] = F.b; t[i * 3] = ton; t[i * 3 + 1] = licht; t[i * 3 + 2] = m; }
  g.setAttribute('color', new THREE.BufferAttribute(c, 3));
  g.setAttribute('aArt', new THREE.BufferAttribute(t, 3));
  return g;
}
export const kasten = (b, h, t, f, o = {}) => teil(new THREE.BoxGeometry(b, h, t), f, { ...o, y: (o.y || 0) + h / 2 });
export const rohr = (ro, ru, h, f, o = {}, n = 12) => teil(new THREE.CylinderGeometry(ro, ru, h, n), f, { ...o, y: (o.y || 0) + h / 2 });
export const kugel = (r, f, o = {}, d = 2) => teil(new THREE.IcosahedronGeometry(r, d), f, o);
export const kuppel = (r, f, o = {}, n = 24) => teil(new THREE.SphereGeometry(r, n, 10, 0, Math.PI * 2, 0, Math.PI / 2), f, o);
export const ring = (r, d, f, o = {}) => teil(new THREE.TorusGeometry(r, d, 8, 48), f, { rx: Math.PI / 2, ...o });
export const fuege = (...t) => mergeGeometries(t.flat(Infinity));
// Satteldach aus zwei dicken Dachflächen mit Überstand, First entlang z, dazu die Giebelwände
export function dach(b, h, t, f, o = {}) {
  const w = Math.atan2(h, b / 2), l = Math.hypot(b / 2, h) + 0.1, d = 0.07, gr = new THREE.Matrix4().compose(new THREE.Vector3(o.x || 0, o.y || 0, o.z || 0), new THREE.Quaternion().setFromEuler(new THREE.Euler(0, o.ry || 0, 0)), new THREE.Vector3(1, 1, 1));
  const platte = (v) => new THREE.BoxGeometry(l, d, t).translate(v * l / 2, 0, 0).applyMatrix4(new THREE.Matrix4().makeRotationZ(-v * w)).translate(0, h + d * 0.6, 0);
  const giebel = new THREE.ExtrudeGeometry(new THREE.Shape([new THREE.Vector2(-b / 2 + 0.12, 0), new THREE.Vector2(b / 2 - 0.12, 0), new THREE.Vector2(0, h - 0.04)]), { depth: t - 0.3, bevelEnabled: false }).translate(0, 0, -t / 2 + 0.15);
  return [teil(platte(1), f, { m: M.dach, ...o, x: 0, y: 0, z: 0, ry: 0 }), teil(platte(-1), f, { m: M.dach, ...o, x: 0, y: 0, z: 0, ry: 0 }), teil(giebel, o.giebel || '#cdbf9f', { m: o.gm ?? M.putz })].map((g) => g.applyMatrix4(gr));
}
// Fenster mit Rahmen, in die Wand gesetzt. seite: 0 vorn, 1 rechts, 2 hinten, 3 links
export function fenster(x, y, b, h, tiefe, seite = 0, rahmen = '#5b4632') {
  const r = new THREE.Matrix4().makeRotationY(seite * Math.PI / 2);
  return [kasten(b + 0.09, h + 0.09, 0.07, rahmen, { x, y: y - 0.045, z: tiefe, m: M.holz }), kasten(b, h, 0.09, '#ffd08a', { x, y, z: tiefe, m: M.glas, licht: 1 }), kasten(0.022, h, 0.11, rahmen, { x, y, z: tiefe }), kasten(b, 0.022, 0.11, rahmen, { x, y: y + h / 2, z: tiefe }), kasten(b + 0.13, 0.035, 0.14, rahmen, { x, y: y - 0.07, z: tiefe })].map((g) => g.applyMatrix4(r));
}
export const tuer = (x, b, h, tiefe, f = '#4a3020', ton = 0) => [kasten(b + 0.1, h + 0.05, 0.06, '#3b2a1c', { x, z: tiefe, m: M.holz }), kasten(b, h, 0.085, f, { x, z: tiefe, m: M.holz, ton }), kugel(0.018, '#b99a4c', { x: x + b * 0.34, y: h * 0.48, z: tiefe + 0.055, m: M.metall }, 1)];

export function buntMaterial(mehr = {}) {
  const mat = new THREE.MeshStandardMaterial({ vertexColors: true, ...mehr });
  mat.onBeforeCompile = (s) => {
    for (const k of ['uNacht', 'uEis', 'uZeit', 'uNass', 'uBauF', 'uBauN']) s.uniforms[k] = U[k];
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec3 aArt; varying vec3 vArt, vObj, vFl; varying float vHaus, vOben;')
      .replace('#include <color_vertex>', `vArt = aArt; vObj = position; vFl = normal; vHaus = 0.0; vOben = normal.y;
        #ifdef USE_INSTANCING
          vHaus = fract(instanceMatrix[3].x * 0.731 + instanceMatrix[3].z * 0.417);
        #endif
        vColor = vec4(color, 1.0);
        #ifdef USE_INSTANCING_COLOR
          vColor.rgb *= mix(vec3(1.0), instanceColor.rgb, aArt.x);
        #endif`);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
      varying vec3 vArt, vObj, vFl; varying float vHaus, vOben; uniform float uNacht, uEis, uZeit, uNass; uniform sampler2DArray uBauF, uBauN; float rauh, metall, glut, staerkeN; vec3 fotoT; vec2 fotoUV;
      ${RAUSCHEN} ${FOTO}
      float fuge(float x, float b){ float f = abs(fract(x) - 0.5), w = fwidth(x); return mix(smoothstep(0.5 - b - w, 0.5 - b + w, f), b * 2.0, smoothstep(0.25, 0.8, w)); }`)
      .replace('#include <color_fragment>', `diffuseColor *= vColor;
        { vec3 c = diffuseColor.rgb, p = vObj, af = abs(vFl); int art = int(vArt.z + 0.5);
          vec2 w = af.y > 0.75 ? p.xz : af.x > af.z ? p.zy : p.xy;
          float fl = f2(p.xz * 2.3 + p.y * 1.7 + vHaus * 40.0), korn = n3(p * 42.0); rauh = 0.85; metall = 0.0; glut = vArt.y;
          fotoT = vec3(0.0, 0.0, 1.0); fotoUV = w; staerkeN = 0.0;
          // Jede Wand zeigt ein echtes Foto; die Baufarbe gibt nur noch den Ton vor
          float lage = -1.0, sk = 1.0, farbig = 0.35; vec2 u = w; vec3 mittel = vec3(0.3);
          if (art == 1) { lage = 3.0; sk = 1.25; farbig = 0.15; mittel = vec3(0.24, 0.14, 0.10); }
          else if (art == 2) { float a = af.x > 0.2 ? p.z : p.x; u = vec2(a, p.y / max(0.3, sqrt(max(0.0, 1.0 - vFl.y * vFl.y)))); bool rot = c.r > c.b * 1.6; lage = rot ? 1.0 : 2.0; sk = rot ? 1.5 : 1.7; farbig = 0.12; }
          else if (art == 3) { float a = atan(p.z, p.x); u = vec2(a * 1.15 * max(0.35, length(p.xz)) , length(vec2(length(p.xz), p.y)) * 1.1); lage = 0.0; sk = 1.15; farbig = 0.1; }
          else if (art == 4) { u = af.y > 0.75 ? p.zx : w.yx; lage = 7.0; sk = 0.95; farbig = 0.55; mittel = vec3(0.30, 0.18, 0.10); }
          else if (art == 5) { bool lehm = dot(c, vec3(0.33)) < 0.36; lage = lehm ? 4.0 : 5.0; sk = 1.6; farbig = 0.75; mittel = lehm ? vec3(0.36, 0.27, 0.19) : vec3(0.34, 0.33, 0.28); if (c.b > c.r * 0.97) { lage = 8.0; mittel = vec3(0.5); } }
          else if (art == 7 || art == 11) { lage = art == 7 ? 9.0 : 0.0; sk = 1.1; farbig = art == 7 ? 0.5 : 0.9; mittel = art == 7 ? vec3(0.12, 0.08, 0.055) : vec3(0.30, 0.25, 0.16); }
          else if (art == 8) { lage = 6.0; sk = 1.9; farbig = 0.8; mittel = vec3(0.34, 0.27, 0.22); }
          if (lage >= 0.0) { fotoUV = u / sk + vHaus * 3.7; vec3 f = texture(uBauF, vec3(fotoUV, lage)).rgb; fotoT = texture(uBauN, vec3(fotoUV, lage)).xyz * 2.0 - 1.0; staerkeN = 1.2; c = f * mix(vec3(1.0), c / mittel, farbig) * (0.88 + 0.24 * fl); rauh = 0.88;
            if (art == 5) { c = mix(c, c * vec3(0.60, 0.55, 0.48), smoothstep(0.42, 0.0, p.y + fl * 0.25) * 0.7); c *= 1.0 - 0.22 * smoothstep(0.60, 0.75, n2(vec2((p.x + p.z) * 7.0, p.y * 0.7))); }
            if (art == 8) { vec2 q = w / vec2(0.44, 0.24); q.x += h21(vec2(floor(q.y), 4.0)) * 0.8; float fu = max(fuge(q.x + 0.5, 0.02), fuge(q.y + 0.5, 0.035)); c *= (0.84 + 0.25 * h21(floor(q))) * (1.0 - 0.5 * fu); }
            if (art == 3) c *= 0.80 + 0.35 * fract(length(vec2(length(p.xz), p.y)) * 3.2 + n2(vec2(atan(p.z, p.x) * 9.0, 1.0)) * 0.5); }
          if (art == 6) { vec2 q = vec2(af.x > af.z ? p.z : p.x, p.y) / vec2(0.235, 0.40); if (af.x < 0.98 && af.z < 0.98) q.x = atan(p.x, p.z) * 4.0;
            float steg = max(fuge(q.x + 0.5, 0.055), fuge(q.y + 0.5, 0.10)), bruest = step(fract(q.y), 0.24); vec2 id = floor(q) + floor(vHaus * 97.0);
            float z = h21(id * 1.37 + floor(vFl.xz * 3.0)), an = step(0.6, fract(z * 7.3 + floor(uZeit * 0.02 + z * 9.0) * 0.13));
            if (af.y > 0.75) { c = vec3(0.30, 0.31, 0.32) * (0.75 + 0.4 * fl); } else {
              vec3 glas = mix(vec3(0.035, 0.065, 0.085), vec3(0.09, 0.13, 0.15), z); c = mix(glas, c * (0.85 + 0.2 * fl), max(steg, bruest)); rauh = mix(0.07, 0.6, max(steg, bruest)); metall = mix(0.55, 0.25, max(steg, bruest));
              glut = (1.0 - max(steg, bruest)) * an * (0.45 + 0.55 * z); } }
          else if (art == 9) { float a = step(0.3, fract(vHaus * 13.0 + h21(floor(p.xz * 2.0 + p.y)) )); glut = vArt.y * a; c = mix(vec3(0.05, 0.07, 0.085), c, uNacht * a * 0.9); rauh = 0.08; metall = 0.35; }
          else if (art == 10) { c *= 0.85 + 0.25 * fl; rauh = 0.32 + 0.2 * fl; metall = 0.75; }
          c *= mix(1.0, 0.55 + 0.45 * smoothstep(-0.05, 0.5, p.y), step(0.5, vArt.z) * step(af.y, 0.8));
          float schnee = uEis * smoothstep(0.3, 0.7, vOben) * (1.0 - clamp(vArt.y, 0.0, 1.0)) * smoothstep(0.1, 0.5, 0.35 + fl); c = mix(c, vec3(0.86, 0.90, 0.95), schnee * 0.95); rauh = mix(rauh, rauh * 0.45, uNass * 0.7);
          diffuseColor.rgb = c; }`)
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor = rauh;')
      .replace('#include <metalnessmap_fragment>', 'float metalnessFactor = metall;')
      .replace('#include <normal_fragment_maps>', 'if (staerkeN > 0.0) normal = fotorelief(normal, fotoT, fotoUV, staerkeN);')
      .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
        { int art = int(vArt.z + 0.5); vec3 lampe = art == 6 ? mix(vec3(1.0, 0.74, 0.42), vec3(0.80, 0.90, 1.0), step(0.7, fract(vHaus * 5.0 + floor(vObj.y)*0.31))) : vColor.rgb;
          totalEmissiveRadiance += lampe * glut * (art == 6 || art == 9 ? 1.25 * uNacht : 0.25 + 2.2 * uNacht); }`);
  };
  return mat;
}
