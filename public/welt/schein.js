// Schein von Feuer, Fackeln, Laternen und Bildschirmen. Alle Lichter eines Bildes werden von oben in eine kleine Lichtkarte gemalt,
// und jede Oberfläche (Boden, Hauswand, Mensch, Gras) schlägt dort nach, was bei ihr ankommt. So folgt der Schein jedem Hang und jeder Wand
// und hat nirgends eine Kante. Kosten: ein winziger Zeichenaufruf, bei Tag gar keiner.
import * as THREE from 'three';
import { U } from './gemeinsam.js';
import { GUETE } from './guete.js';

const MAX = 640, PX = GUETE.gras >= 1 ? 512 : 256, KANAL = { flamme: 0, laterne: 1, schirm: 2 };
// Karte: r Flammen, g Laternen, b Summe von Stärke mal Höhe, a kaltes Licht. uScheinO: Mitte x, z, 1 / Kantenlänge, 1 wenn etwas leuchtet (2: mit Höhe)
Object.assign(U, { uSchein: { value: null }, uScheinO: { value: new THREE.Vector4(0, 0, 0.01, 0) } });

export const SCHEIN = /* glsl */`
uniform sampler2D uSchein; uniform vec4 uScheinO;
vec3 scheinlicht(vec3 sicht, vec3 n, float boden){
  float fern = dot(sicht, sicht); if (fern > (boden > 0.25 && boden < 0.75 ? 1600.0 : 16000.0)) return vec3(0.0); vec3 w = (-sicht) * mat3(viewMatrix) + cameraPosition; vec2 u = (w.xz - uScheinO.xy) * uScheinO.z + 0.5, k = abs(u - 0.5); float rand = smoothstep(0.5, 0.44, max(k.x, k.y)); if (rand <= 0.0) return vec3(0.0); if (boden > 0.25 && boden < 0.75) rand *= smoothstep(1600.0, 900.0, fern); else rand *= smoothstep(16000.0, 9000.0, fern);
  vec4 s = texture2D(uSchein, u); float g = s.r + s.g + s.a; if (g < 0.004) return vec3(0.0); float dy = uScheinO.w > 1.5 ? w.y - s.b / g : 0.0, f = rand * exp(-dy * dy * 0.16);
  // Woher das Licht kommt, sagt die Karte selbst: dorthin, wo sie heller wird. Rückseiten bleiben dunkel. Boden und Laub kommen ohne aus
  if (boden < 0.25) { float klar = smoothstep(0.03, 0.10, g); if (klar <= 0.0) f *= 0.6; else { float e = 0.22 * uScheinO.z; vec4 sx = texture2D(uSchein, u + vec2(e, 0.0)), sz = texture2D(uSchein, u + vec2(0.0, e)); vec2 zu = vec2(sx.r + sx.g + sx.a, sz.r + sz.g + sz.a) - g; vec3 L = normalize(vec3(zu.x, 0.07 * g + 0.02 - 0.25 * dy * g, zu.y));
  f *= mix(0.6, 0.22 + 0.78 * max(dot(n * mat3(viewMatrix), L), 0.0), klar); } } return (vec3(1.0, 0.47, 0.16) * s.r + vec3(1.0, 0.74, 0.44) * s.g * step(boden, 0.75) + vec3(0.40, 0.60, 1.0) * s.a) * f; }`;

// Einen Stoff ergänzen, der auf MeshStandardMaterial beruht. boden: 1 für das Gelände, Laternen malt es selbst (stadt.js); 0,5 für Laub und Gras, die nur einmal nachschlagen
// name: Stoffe, deren Shader sich nur durch eingesetzte Zahlen unterscheiden, brauchen eigene Namen, sonst teilen sie sich ein Programm
export function mitSchein(m, boden = 0, name = '') {
  const alt = m.onBeforeCompile, key = name + m.customProgramCacheKey.call({ onBeforeCompile: alt });
  m.onBeforeCompile = (s, r) => {
    alt.call(m, s, r); s.uniforms.uSchein = U.uSchein; s.uniforms.uScheinO = U.uScheinO;
    s.fragmentShader = s.fragmentShader.replace('void main() {', `${SCHEIN}\nvoid main() {`).replace('#include <opaque_fragment>', `if (uScheinO.w > 0.5) outgoingLight += diffuseColor.rgb * scheinlicht(vViewPosition, normal, ${(+boden).toFixed(1)});\n#include <opaque_fragment>`);
  };
  m.customProgramCacheKey = () => `${key}|schein${+boden}`; return m;
}

class Schein {
  constructor() { this.n = 0; this.stark = 1; }
  _neu(renderer) {
    const halb = renderer.extensions.has('EXT_color_buffer_float') || renderer.extensions.has('EXT_color_buffer_half_float'); this.ziel = new THREE.WebGLRenderTarget(PX, PX, { type: halb ? THREE.HalfFloatType : THREE.UnsignedByteType, depthBuffer: false, generateMipmaps: false }); this.an = halb ? 2 : 1; U.uSchein.value = this.ziel.texture;
    const g = new THREE.InstancedBufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0]), 3)); g.setIndex([0, 1, 2, 0, 2, 3]);
    g.setAttribute('iOrt', new THREE.InstancedBufferAttribute(this.ort, 4).setUsage(THREE.DynamicDrawUsage)); g.setAttribute('iArt', new THREE.InstancedBufferAttribute(this.art, 2).setUsage(THREE.DynamicDrawUsage));
    const m = new THREE.ShaderMaterial({ uniforms: { uScheinO: U.uScheinO }, depthTest: false, depthWrite: false, transparent: true, blending: THREE.CustomBlending, blendEquation: THREE.AddEquation, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor, blendSrcAlpha: THREE.OneFactor, blendDstAlpha: THREE.OneFactor,
      vertexShader: 'attribute vec4 iOrt; attribute vec2 iArt; uniform vec4 uScheinO; varying vec2 vQ; varying vec4 vS; void main(){ vQ = position.xy; vec2 u = (iOrt.xz + position.xy * iOrt.w - uScheinO.xy) * uScheinO.z; float s = iArt.x; vS = vec4(iArt.y < 0.5 ? s : 0.0, iArt.y > 0.5 && iArt.y < 1.5 ? s : 0.0, s * iOrt.y, iArt.y > 1.5 ? s : 0.0); gl_Position = vec4(u * 2.0, 0.0, 1.0); }',
      fragmentShader: 'varying vec2 vQ; varying vec4 vS; void main(){ float r = dot(vQ, vQ); if (r > 1.0) discard; float f = (1.0 - r); gl_FragColor = vS * f * f * f; }' });
    this.netz = new THREE.Mesh(g, m); this.netz.frustumCulled = false; this.szene = new THREE.Scene(); this.szene.add(this.netz); this.kamera = new THREE.Camera(); this.grau = new THREE.Color();
  }
  // Vor der ersten Nacht übersetzen, siehe ui/vorwaermen.js
  probe(renderer, vorwaermer) { if (!this.ziel) this._neu(renderer); for (const p of vorwaermer.uebersetze(this.netz, this.ziel, this.szene)) vorwaermer.neben.add(p); }
  ort = new Float32Array(MAX * 4); art = new Float32Array(MAX * 2);
  leer() { this.n = 0; }
  // y: Höhe des Lichts, r: Reichweite
  licht(x, y, z, r, stark, art = 'flamme') { const i = this.n; if (i >= MAX || !(stark > 0.004)) return; this.ort[i * 4] = x; this.ort[i * 4 + 1] = y; this.ort[i * 4 + 2] = z; this.ort[i * 4 + 3] = r; this.art[i * 2] = stark; this.art[i * 2 + 1] = KANAL[art]; this.n++; }
  // Nach allen Lichtern und vor dem Zeichnen der Szene. Der Ausschnitt folgt dem Blick und rastet auf ganze Bildpunkte ein, sonst flimmert der Rand
  male(renderer, x, z, dist) {
    const O = U.uScheinO.value; if (!this.n || dist > 260) { O.w = 0; return; } if (!this.ziel) this._neu(renderer);
    const kante = Math.min(190, Math.max(26, Math.pow(1.25, Math.ceil(Math.log(dist * 1.7 + 12) / Math.log(1.25))))), p = kante / PX; O.set(Math.round(x / p) * p, Math.round(z / p) * p, 1 / kante, this.an);
    const g = this.netz.geometry; g.instanceCount = this.n; for (const k of ['iOrt', 'iArt']) { const a = g.attributes[k]; a.clearUpdateRanges(); a.addUpdateRange(0, this.n * a.itemSize); a.needsUpdate = true; }
    const alt = renderer.getRenderTarget(), a = renderer.getClearAlpha(); renderer.getClearColor(this.grau); renderer.setRenderTarget(this.ziel); renderer.setClearColor(0x000000, 0); renderer.clear(true, false, false); const auto = renderer.autoClear; renderer.autoClear = false; renderer.render(this.szene, this.kamera); renderer.autoClear = auto; renderer.setClearColor(this.grau, a); renderer.setRenderTarget(alt);
  }
}
export const schein = new Schein();
