// Bilder und Klänge des göttlichen Willens (Regeln dazu in sim/wille.js): Fäden, Licht, Gebotstafeln, der Weg durchs Meer, Gärten, Gold, Schnee, Frösche.
// Jedes Bild entsteht erst, wenn es gebraucht wird, und wird nebenbei übersetzt. Ruht alles, kostet es nichts.
import * as THREE from 'three';
import { mergeGeometries } from '../vendor/BufferGeometryUtils.js';
import { Pass, FullScreenQuad } from '../vendor/postprocessing/Pass.js';
import { R, U, MEER, RAUSCHEN, kruemmung } from './gemeinsam.js';
import { GUETE } from './guete.js';
import { N } from './phaenomene.js';
import { GEBOTE, WILLE_TATEN, WILLE_MEHR } from '../sim/willetexte.js';
import { gehoertZu } from '../sim/wille.js';

const z = (a, b) => a + Math.random() * (b - a), { clamp, lerp, smoothstep } = THREE.MathUtils, V3 = THREE.Vector3;
const SPAR = GUETE.menge < 1000 ? 2 : GUETE.menge < 2500 ? 1 : 0, FAEDEN = 72;      // 0 Rechner, 1 Handy, 2 sparsam
const ENDE = '\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n';
const GOLD = [1, 0.82, 0.42], VIOLETT = [0.72, 0.55, 1];

// ---------- Für andere Dateien ----------
// Steht diese Stelle gerade trocken, weil das Meer geteilt ist?
export function trocken(x, zz) { const t = U.uTeil.value, b = U.uTeilB.value; if (b.z < 0.3) return false; const s = (x - t.x) * t.z + (zz - t.y) * t.w, q = -(x - t.x) * t.w + (zz - t.y) * t.z; return s > -8 && s < b.x && Math.abs(q) < breite(s, b); }
const breite = (s, b) => b.y * b.z * Math.sqrt(clamp((b.x + 0.3 - s) / 4, 0, 1));
export const verschuettet = (sim, w) => !!sim.goettlich?.leute[w.id]?.schnee;
// Für das Meer in erde.js: wo der Weg ist, gibt es kein Wasser
export const TEILEN = /* glsl */`uniform vec4 uTeil, uTeilB;
float teilBreite(float s){ return uTeilB.y * uTeilB.z * sqrt(clamp((uTeilB.x + 0.3 - s) / 4.0, 0.0, 1.0)) + (0.16 * sin(s * 1.7 + uZeit * 0.9) + 0.09 * sin(s * 4.1 - uZeit * 1.6)) * uTeilB.z; }
bool geteilt(vec2 q){ vec2 d = q - uTeil.xy; float s = dot(d, uTeil.zw), c = dot(d, vec2(-uTeil.w, uTeil.z)); return s > -9.0 && s < uTeilB.x && abs(c) < teilBreite(s); }`;

// ---------- Hitzeflimmern ----------
class Flimmern extends Pass {
  constructor() {
    super(); this.enabled = false; this.u = { tBild: { value: null }, uZeit: U.uZeit, uA: { value: 0 } };
    this.q = new FullScreenQuad(new THREE.ShaderMaterial({ uniforms: this.u, vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }', fragmentShader: `uniform sampler2D tBild; uniform float uZeit, uA; varying vec2 vUv; ${RAUSCHEN}
      void main(){ float n = n2(vec2(vUv.x * 26.0, vUv.y * 60.0 - uZeit * 2.6)) - 0.5, m = n2(vec2(vUv.x * 60.0, vUv.y * 120.0 - uZeit * 4.4)) - 0.5; vec2 v = vec2(n * 0.0036 + m * 0.0020, m * 0.0016) * uA; vec3 c = texture2D(tBild, vUv + v).rgb; gl_FragColor = vec4(c * mix(vec3(1.0), vec3(1.26, 1.07, 0.74), uA), 1.0); }` }));
  }
  render(r, schreib, lies) { this.u.tBild.value = lies.texture; r.setRenderTarget(this.renderToScreen ? null : schreib); this.q.render(r); }
}

// ---------- Die einzelnen Bilder ----------
const leinwand = (b, h) => { const c = document.createElement('canvas'); c.width = b; c.height = h; return [c, c.getContext('2d')]; };
// Stein, in den die Sätze gemeißelt sind
function tafelBild(saetze) {
  const [c, k] = leinwand(512, 720), [h, q] = leinwand(512, 720); k.fillStyle = '#a49b8b'; k.fillRect(0, 0, 512, 720); q.fillStyle = '#b0b0b0'; q.fillRect(0, 0, 512, 720);
  for (let i = 0; i < 2600; i++) { const x = z(0, 512), y = z(0, 720), r = z(0.6, 9) * Math.random(), g = 120 + z(-34, 40); k.fillStyle = `rgba(${g + 12},${g + 4},${g - 8},.16)`; k.beginPath(); k.arc(x, y, r, 0, 7); k.fill(); q.fillStyle = `rgba(${g},${g},${g},.22)`; q.beginPath(); q.arc(x, y, r, 0, 7); q.fill(); }
  for (let i = 0; i < 9; i++) { k.strokeStyle = q.strokeStyle = 'rgba(60,54,44,.35)'; k.lineWidth = q.lineWidth = z(0.6, 1.8); for (const p of [k, q]) { p.beginPath(); let x = z(0, 512), y = z(0, 720); p.moveTo(x, y); for (let j = 0; j < 6; j++) p.lineTo(x += z(-40, 40), y += z(-40, 60)); p.stroke(); } }
  const zeilen = []; for (const s of saetze) { let l = ''; for (const w of s.split(' ')) { const t = l ? `${l} ${w}` : w; if (t.length > 15) { zeilen.push(l); l = w; } else l = t; } zeilen.push(l, null); } zeilen.pop();
  const hoch = Math.min(84, 570 / zeilen.reduce((a, x) => a + (x === null ? 0.55 : 1), 0)); let y = 400 - zeilen.reduce((a, x) => a + (x === null ? 0.55 : 1), 0) * hoch / 2 + hoch * 0.7; const s = Math.min(60, hoch * 0.84);
  for (const p of [k, q]) { p.font = `600 ${s}px Alegreya, serif`; p.textAlign = 'center'; }
  for (const t of zeilen) { if (t === null) { for (const [p, f] of [[k, 'rgba(52,44,32,.8)'], [q, '#303030']]) { p.fillStyle = f; p.fillRect(226, y - hoch * 0.46, 60, 3); } y += hoch * 0.55; continue; } k.fillStyle = 'rgba(255,248,226,.55)'; k.fillText(t, 257.5, y + 2); k.fillStyle = 'rgba(44,36,25,.94)'; k.fillText(t, 256, y); q.fillStyle = '#202020'; q.fillText(t, 256, y); y += hoch; }
  const a = new THREE.CanvasTexture(c), b = new THREE.CanvasTexture(h); a.colorSpace = THREE.SRGBColorSpace; a.anisotropy = b.anisotropy = 4; return [a, b];
}
const blume = () => {      // fünf Blüten und etwas Grün, sechs Sorten nebeneinander
  const [c, k] = leinwand(768, 128), F = [['#f7c6d6', '#e58aa8'], ['#fff6e4', '#f2cf72'], ['#f6d24a', '#e79a1e'], ['#c9a6ee', '#8a5fd0'], ['#f08a78', '#c9402f'], ['#a9c8f5', '#4d7fd0']];
  F.forEach(([hell, tief], i) => { const ox = i * 128; k.save(); k.beginPath(); k.rect(ox, 0, 128, 128); k.clip(); for (let b = 0; b < 9; b++) { const x = ox + 64 + z(-34, 34), n = z(-20, 20); k.strokeStyle = ['#4d7a2c', '#6a9638', '#3c6424'][b % 3]; k.lineWidth = z(2, 4.5); k.beginPath(); k.moveTo(ox + 64 + z(-10, 10), 128); k.quadraticCurveTo(x, 96, x + n * 0.4, z(46, 80)); k.stroke(); }
    for (let b = 0; b < 5; b++) { const x = ox + 64 + z(-40, 40), y = z(18, 66), r = z(8, 13), n = i === 1 ? 9 : i === 3 ? 5 : 6, w = z(0, 6); for (let j = 0; j < n; j++) { const a = w + (j / n) * 6.283, g = k.createRadialGradient(x, y, 1, x, y, r * 1.5); g.addColorStop(0, tief); g.addColorStop(1, hell); k.fillStyle = g; k.beginPath(); k.ellipse(x + Math.cos(a) * r * 0.72, y + Math.sin(a) * r * 0.72, r * 0.68, r * (i === 1 ? 0.26 : 0.42), a, 0, 7); k.fill(); } k.fillStyle = i === 1 ? '#f0b52c' : '#fbe9a0'; k.beginPath(); k.arc(x, y, r * 0.3, 0, 7); k.fill(); } k.restore(); });
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t;
};
const zeichenBild = () => {      // erfundene Schrift, damit niemand sie lesen kann
  const [c, k] = leinwand(512, 256); k.strokeStyle = '#fff'; k.lineCap = k.lineJoin = 'round';
  for (let i = 0; i < 32; i++) { const x = (i % 8) * 64 + 32, y = Math.floor(i / 8) * 64 + 32; k.lineWidth = 5.5; for (let s = 0; s < 2 + (i % 3); s++) { k.beginPath(); const a = z(0, 6.3); if (Math.random() < 0.4) k.arc(x + z(-6, 6), y + z(-6, 6), z(5, 14), a, a + z(2, 5)); else { k.moveTo(x + z(-17, 17), y + z(-17, 17)); k.quadraticCurveTo(x + z(-17, 17), y + z(-17, 17), x + z(-17, 17), y + z(-17, 17)); } k.stroke(); } if (i % 4 === 0) { k.beginPath(); k.arc(x + z(-12, 12), y + z(-14, 14), 3, 0, 7); k.stroke(); } }
  const t = new THREE.CanvasTexture(c); t.anisotropy = 2; return t;
};
const faerbe = (g, fn) => { const p = g.attributes.position, c = new Float32Array(p.count * 3); for (let i = 0; i < p.count; i++) c.set(fn(p.getX(i), p.getY(i), p.getZ(i)), i * 3); g.setAttribute('color', new THREE.BufferAttribute(c, 3)); return g; };

const BAU = {
  // Leuchtende Fäden: zwischen zwei Figuren oder vom Himmel herab. Ein Band, das immer zur Kamera zeigt
  faeden() {
    const S = 40, p = [], idx = []; for (let i = 0; i <= S; i++) for (const s of [-1, 1]) p.push(i / S, s, 0); for (let i = 0; i < S; i++) { const a = i * 2; idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); }
    const g = new THREE.InstancedBufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setIndex(idx); for (const [n, k] of [['iA', 3], ['iB', 3], ['iF', 4], ['iArt', 4]]) g.setAttribute(n, new THREE.InstancedBufferAttribute(new Float32Array(FAEDEN * k), k).setUsage(THREE.DynamicDrawUsage)); g.instanceCount = 0;
    // iArt: Bogenhöhe, Zacken, Spannweite (0 bis 1 gewachsen), Breite
    const m = new THREE.Mesh(g, new THREE.ShaderMaterial({ uniforms: { uZeit: U.uZeit, uPx: { value: 800 } }, transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, vertexShader: `attribute vec3 iA, iB; attribute vec4 iF, iArt; uniform float uZeit, uPx; varying float vT, vS; varying vec4 vF; varying float vW;
      vec3 bahn(float t){ vec3 p = mix(iA, iB, t); p.y += iArt.x * 4.0 * t * (1.0 - t); float w = sin(t * 3.1416), f = float(gl_InstanceID) * 1.7; p += vec3(sin(t * 9.0 + uZeit * 1.3 + f), sin(t * 7.0 - uZeit * 1.1 + f) * 0.6, cos(t * 8.0 + uZeit * 0.9 + f)) * 0.10 * w; if (iArt.y > 0.0) { float k = floor(t * 14.0), u = fract(t * 14.0); float a = fract(sin(k * 91.7 + floor(uZeit * 9.0)) * 4375.5) - 0.5, b = fract(sin((k + 1.0) * 91.7 + floor(uZeit * 9.0)) * 4375.5) - 0.5; p.y += mix(a, b, u) * iArt.y * w; p.x += mix(b, a, u) * iArt.y * w; } return p; }
      void main(){ float t = position.x * iArt.z; vec4 a = modelViewMatrix * vec4(bahn(t), 1.0), b = modelViewMatrix * vec4(bahn(t + 0.02), 1.0); vec2 r = normalize(b.xy / -b.z - a.xy / -a.z + 1e-5); float w = max(iArt.w, 5.0 * -a.z / uPx); a.xy += vec2(-r.y, r.x) * position.y * w; vT = position.x; vS = position.y; vF = iF; vW = iArt.w / w; gl_Position = projectionMatrix * a; }`,
    fragmentShader: `uniform float uZeit; varying float vT, vS, vW; varying vec4 vF; void main(){ float d = abs(vS), k = exp(-d * d * 30.0) * 0.95 + exp(-d * d * 5.0) * 0.26, puls = 0.65 + 0.35 * sin(vT * 26.0 - uZeit * 5.0), e = smoothstep(0.0, 0.03, vT) * smoothstep(1.0, 0.97, vT); float s = e * vF.a * (0.6 + 0.4 * vW); gl_FragColor = vec4(vF.rgb * k * puls * s, clamp(exp(-d * d * 16.0) * s, 0.0, 0.92)); ${ENDE} }` }));
    m.frustumCulled = false; m.renderOrder = 8; return m;
  },
  // Kranz aus Licht über der auserwählten Figur
  kranz() { const g = new THREE.Group(), m = new THREE.MeshBasicMaterial({ color: new THREE.Color(3.2, 2.5, 1.2), transparent: true, opacity: 0.9, blending: THREE.AdditiveBlending, depthWrite: false }); g.add(new THREE.Mesh(new THREE.TorusGeometry(0.21, 0.012, 8, 48).rotateX(Math.PI / 2), m)); const s = new THREE.ConeGeometry(0.010, 0.10, 5).translate(0, 0.27, 0); g.add(new THREE.Mesh(mergeGeometries(Array.from({ length: 14 }, (_, i) => s.clone().rotateZ(0.0).rotateX(Math.PI / 2).rotateY((i / 14) * 6.2832))), m)); return g; },
  // Ringe unter vorgemerkten Figuren
  ringe() { const m = new THREE.InstancedMesh(new THREE.RingGeometry(0.80, 0.94, 48).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: new THREE.Color(1.9, 1.5, 0.75), transparent: true, opacity: 0.85, depthTest: false, depthWrite: false, blending: THREE.AdditiveBlending }), 14); m.count = 0; m.renderOrder = 9; return m; },
  // Zwei Steintafeln mit rundem Kopf, aneinandergelehnt, auf einem Sockel
  tafel() {
    const f = new THREE.Shape(); f.moveTo(-0.5, 0); f.lineTo(-0.5, 1.05); f.bezierCurveTo(-0.5, 1.5, 0.5, 1.5, 0.5, 1.05); f.lineTo(0.5, 0); f.closePath(); const g = new THREE.ExtrudeGeometry(f, { depth: 0.14, bevelEnabled: true, bevelSize: 0.025, bevelThickness: 0.025, bevelSegments: 2, curveSegments: 18 }).translate(0, 0, -0.07), uv = g.attributes.uv, p = g.attributes.position; for (let i = 0; i < p.count; i++) uv.setXY(i, p.getX(i) / 1.05 + 0.5, p.getY(i) / 1.42); g.rotateX(-0.10);
    const stein = this.tafelStoff ||= new THREE.MeshStandardMaterial({ roughness: 0.92, bumpScale: 5, emissive: 0xffc56a, emissiveIntensity: 0 }), sockel = new THREE.MeshStandardMaterial({ color: 0x8d8577, roughness: 0.95 }), gr = new THREE.Group(); if (!stein.map) { [stein.map, stein.bumpMap] = tafelBild(['']); stein.emissiveMap = stein.map; }      // leere Tafel, damit der Shader mit Bild schon entsteht
    const s = new THREE.BoxGeometry(1.5, 0.22, 0.8, 6, 1, 3), q = s.attributes.position; for (let i = 0; i < q.count; i++) q.setXYZ(i, q.getX(i) + z(-0.03, 0.03), q.getY(i) + z(-0.02, 0.02), q.getZ(i) + z(-0.03, 0.03)); s.computeVertexNormals();
    for (let i = 0; i < 6; i++) { const t = new THREE.Group(), a = new THREE.Mesh(g, stein), b = new THREE.Mesh(s, sockel); a.position.y = 0.16; for (const o of [a, b]) { o.castShadow = o.receiveShadow = true; t.add(o); } t.visible = false; gr.add(t); } return gr;
  },
  zeichen() {
    const n = [420, 240, 120][SPAR], g = new THREE.BufferGeometry().setAttribute('position', new THREE.BufferAttribute(new Float32Array(n * 3), 3)).setAttribute('aW', new THREE.BufferAttribute(Float32Array.from({ length: n * 4 }, Math.random), 4));
    const m = new THREE.Points(g, new THREE.ShaderMaterial({ uniforms: { uZeit: U.uZeit, uA: { value: 0 }, uPx: { value: 800 }, tZ: { value: zeichenBild() } }, transparent: true, depthWrite: false, vertexShader: `attribute vec4 aW; uniform float uZeit, uPx, uA; varying float vI, vA, vW; void main(){ float t = fract(uZeit * (0.05 + aW.x * 0.05) + aW.y); vec3 p = position; float w = aW.z * 6.28 + uZeit * (0.5 + aW.w * 0.6), r = 0.35 + t * 1.5; p += vec3(cos(w) * r, 0.9 + t * 3.2, sin(w) * r); vI = floor(aW.w * 31.99) + step(0.5, fract(uZeit * 0.7 + aW.x * 3.0)) * 3.0; vA = smoothstep(0.0, 0.12, t) * smoothstep(1.0, 0.55, t) * step(aW.x, uA); vW = sin(uZeit * 1.2 + aW.y * 20.0) * 0.6; vec4 m = modelViewMatrix * vec4(p, 1.0); gl_PointSize = vA > 0.0 ? clamp((0.46 + aW.z * 0.30) * uPx / -m.z, 5.0, 110.0) : 0.0; gl_Position = projectionMatrix * m; }`,
      fragmentShader: `uniform sampler2D tZ; uniform float uA; varying float vI, vA, vW; void main(){ vec2 q = gl_PointCoord - 0.5; float c = cos(vW), s = sin(vW); q = mat2(c, s, -s, c) * q * 1.25 + 0.5; if (min(q.x, q.y) < 0.0 || max(q.x, q.y) > 1.0) discard; float i = mod(vI, 32.0); float a = texture2D(tZ, (vec2(mod(i, 8.0), floor(i / 8.0)) + q) / vec2(8.0, 4.0)).a; gl_FragColor = vec4(mix(vec3(1.5, 1.25, 0.75), vec3(0.95, 0.75, 1.6), fract(vI * 0.37)), a * vA * uA * 0.92); if (gl_FragColor.a < 0.01) discard; ${ENDE} }` })); m.renderOrder = 8; return m;
  },
  // Wände aus Wasser. u läuft am linken Rand hinaus und am rechten zurück, v vom Grund zur Oberfläche
  waende() {
    const A = 150, B = 10, p = [], idx = []; for (let i = 0; i <= A; i++) for (let j = 0; j <= B; j++) p.push(i / A, j / B, 0); for (let i = 0; i < A; i++) for (let j = 0; j < B; j++) { const a = i * (B + 1) + j; idx.push(a, a + 1, a + B + 1, a + 1, a + B + 2, a + B + 1); } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setIndex(idx);
    const m = new THREE.Mesh(g, new THREE.ShaderMaterial({ uniforms: { uZeit: U.uZeit, uTeil: U.uTeil, uTeilB: U.uTeilB, uHoehe: U.uHoehe, uMeer: U.uMeer, uSonne: U.uSonne, uNacht: U.uNacht }, side: THREE.DoubleSide, transparent: true, vertexShader: `uniform float uZeit, uMeer; uniform sampler2D uHoehe; varying vec3 vW; varying float vS, vH, vT, vSeite; varying vec3 vN; ${TEILEN}
      float grund(vec2 q){ return texture2D(uHoehe, (q + 100.0) / 200.0).r; }
      void main(){ float u = position.x, r = u < 0.5 ? 1.0 : -1.0, k = u < 0.5 ? u * 2.0 : 2.0 - u * 2.0, s = mix(-6.0, uTeilB.x, 1.0 - pow(1.0 - k, 1.7)), b = k > 0.999 ? 0.0 : teilBreite(s); vec2 laengs = uTeil.zw, quer = vec2(-uTeil.w, uTeil.z), q = uTeil.xy + laengs * s + quer * r * b; float h = grund(q), oben = uMeer, t = max(0.0, oben - h), y = position.y;
        float bauch = sin(y * 3.1416) * 0.22 + sin(y * 5.0 + s * 1.3 + uZeit * 1.1) * 0.10 * y + sin(s * 2.3 - uZeit * 1.7) * 0.06; q -= quer * r * bauch * min(1.0, t * 0.5) * uTeilB.z; vS = s; vT = t; vSeite = r; vH = y; vec3 w = vec3(q.x, h - 0.25 + (t + 0.25) * y - dot(q, q) / ${(2 * R).toFixed(1)} + (y > 0.95 ? 0.05 * sin(s * 2.0 + uZeit * 2.0) : 0.0), q.y); vW = w; vN = normalize(vec3(-quer.x * r, 0.12, -quer.y * r)); gl_Position = projectionMatrix * viewMatrix * vec4(w, 1.0); if (t < 0.06) gl_Position = vec4(0.0, 0.0, 2.0, 1.0); }`,
    fragmentShader: `uniform float uZeit, uNacht; uniform vec3 uSonne; varying vec3 vW, vN; varying float vS, vH, vT, vSeite; ${RAUSCHEN} void main(){ float y = vH * vT; vec2 p = vec2(vS * 0.9, y * 0.75); vec2 fl = vec2(f2(p * 1.1 + vec2(uZeit * 0.25, -uZeit * 0.5)), f2(p * 1.3 - vec2(uZeit * 0.2, uZeit * 0.35) + 5.0)); float f = f2(p * vec2(1.4, 0.7) + fl * 2.2 + vec2(0.0, -uZeit * 0.4)), fein = f2(p * vec2(5.0, 2.2) + fl * 3.0 - vec2(0.0, uZeit * 1.2));
        vec3 V = normalize(cameraPosition - vW), n = normalize(vN + vec3((fl.x - 0.5) * 0.9, (f - 0.5) * 0.7, (fl.y - 0.5) * 0.9)); if (dot(n, V) < 0.0) n = -n; float fres = 0.04 + 0.96 * pow(1.0 - max(dot(n, V), 0.0), 4.0), tag = 1.0 - 0.94 * uNacht, tiefe = (1.0 - vH) * vT;
        vec3 wasser = mix(vec3(0.016, 0.19, 0.22), vec3(0.003, 0.036, 0.066), smoothstep(0.0, 5.0, tiefe)); float ader = smoothstep(0.10, 0.0, abs(f - 0.48)) * exp(-tiefe * 0.35); vec3 c = wasser * (0.35 + 1.1 * f) + vec3(0.06, 0.30, 0.30) * ader * 0.34; vec3 H = normalize(V + uSonne); c += vec3(1.0, 0.92, 0.75) * pow(max(dot(n, H), 0.0), 90.0) * 1.2 + vec3(0.36, 0.52, 0.68) * fres * 0.30;
        float gischt = smoothstep(0.42, 0.0, (1.0 - vH) * vT) * (0.35 + 0.9 * fein) + smoothstep(0.30, 0.0, y) * 0.75 * fein + smoothstep(0.58, 0.72, fein) * smoothstep(0.50, 0.66, fl.x) * 0.55; c = mix(c, vec3(0.90, 0.95, 0.97), clamp(gischt, 0.0, 0.92)); gl_FragColor = vec4(c * (0.04 + tag), 0.97); ${ENDE} }` })); m.renderOrder = 2; return m;
  },
  blumen() {
    const q = new THREE.PlaneGeometry(1, 1).translate(0, 0.46, 0), g = mergeGeometries([q, q.clone().rotateY(1.05), q.clone().rotateY(2.1)]); { const nn = g.attributes.normal; for (let i = 0; i < nn.count; i++) nn.setXYZ(i, 0, 1, 0); } const n = [1500, 800, 350][SPAR] * 3; g.setAttribute('iS', new THREE.InstancedBufferAttribute(Float32Array.from({ length: n }, () => Math.floor(Math.random() * 6)), 1));
    const m = new THREE.InstancedMesh(g, new THREE.MeshStandardMaterial({ map: blume(), alphaTest: 0.42, side: THREE.DoubleSide, roughness: 0.8 }), n); m.material.onBeforeCompile = (s) => { s.uniforms.uZeit = U.uZeit; s.uniforms.uNacht = U.uNacht; s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute float iS; uniform float uZeit;').replace('#include <uv_vertex>', '#include <uv_vertex>\nvMapUv = vec2((iS + vMapUv.x) / 6.0, vMapUv.y);').replace('#include <begin_vertex>', '#include <begin_vertex>\n{ vec4 w = instanceMatrix * vec4(0.0, 0.0, 0.0, 1.0); transformed.x += sin(uZeit * 1.4 + w.x * 1.3 + w.z) * 0.07 * position.y; }');
      s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform float uNacht;').replace('#include <normal_fragment_begin>', 'vec3 normal = normalize(vNormal); vec3 nonPerturbedNormal = normal;').replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance += diffuseColor.rgb * 0.16 * (1.0 - uNacht);'); }; m.receiveShadow = true; m.count = 0; return m;
  },
  falter() {
    const f = new THREE.Shape(); f.moveTo(0, 0); f.bezierCurveTo(0.25, 0.5, 0.95, 0.65, 0.9, 0.15); f.bezierCurveTo(0.85, -0.05, 0.55, -0.05, 0.4, -0.08); f.bezierCurveTo(0.75, -0.2, 0.6, -0.6, 0.3, -0.5); f.bezierCurveTo(0.1, -0.4, 0.05, -0.2, 0, 0); const a = new THREE.ShapeGeometry(f, 8).rotateX(-Math.PI / 2), b = a.clone().scale(-1, 1, 1), g = mergeGeometries([a, b]), n = [40, 24, 12][SPAR] * 3; g.setAttribute('iW', new THREE.InstancedBufferAttribute(Float32Array.from({ length: n }, Math.random), 1));
    const m = new THREE.InstancedMesh(g, new THREE.ShaderMaterial({ uniforms: { uZeit: U.uZeit, uNacht: U.uNacht }, side: THREE.DoubleSide, vertexShader: 'attribute float iW; uniform float uZeit; varying vec2 vQ; varying float vF; void main(){ vec3 p = position; float w = sin(uZeit * (15.0 + iW * 6.0) + iW * 40.0) * 1.05; p.y += abs(p.x) * sin(w); p.x *= cos(w); vQ = position.xz; vF = iW; gl_Position = projectionMatrix * modelViewMatrix * instanceMatrix * vec4(p, 1.0); }',
      fragmentShader: `uniform float uNacht; varying vec2 vQ; varying float vF; void main(){ vec3 c = vF < 0.3 ? vec3(0.95, 0.55, 0.10) : vF < 0.55 ? vec3(0.95, 0.90, 0.55) : vF < 0.8 ? vec3(0.28, 0.45, 0.92) : vec3(0.96, 0.95, 0.90); float r = length(vQ); c *= mix(1.0, 0.12, smoothstep(0.62, 0.82, r)); c = mix(c, vec3(0.06), smoothstep(0.07, 0.03, abs(vQ.x))); gl_FragColor = vec4(c * (0.08 + 0.92 * (1.0 - uNacht)), 1.0); #include <colorspace_fragment>
      }` .replace('#include <colorspace_fragment>', '\n#include <colorspace_fragment>\n') }), n); m.count = 0; return m;
  },
  muenzen() { const g = new THREE.CylinderGeometry(0.5, 0.5, 0.11, 22).toNonIndexed(); g.computeVertexNormals(); const m = new THREE.InstancedMesh(g, new THREE.MeshStandardMaterial({ color: 0xffb92e, roughness: 0.26, metalness: 0.9, emissive: 0x7a4a00, emissiveIntensity: 0.5 }), [900, 450, 200][SPAR]); m.castShadow = true; m.count = 0; return m; },
  froesche() {
    const k = (r, x, y, q, sx, sy, sz, f) => faerbe(new THREE.SphereGeometry(r, 14, 10).scale(sx, sy, sz).translate(x, y, q), f), gruen = (x, y) => { const t = smoothstep(y, 0.10, 0.42), s = 0.75 + 0.5 * Math.sin(x * 31 + y * 17) ** 2; return [lerp(0.62, 0.13, t) * s, lerp(0.66, 0.34, t) * s, lerp(0.36, 0.05, t) * s]; }, dunkel = () => [0.01, 0.01, 0.01], auge = () => [0.75, 0.58, 0.10];
    const teile = [k(0.34, 0, 0.27, 0, 0.92, 0.72, 1.2, gruen), k(0.25, 0, 0.36, 0.30, 1.05, 0.72, 0.9, gruen)]; for (const s of [-1, 1]) teile.push(k(0.085, s * 0.15, 0.53, 0.33, 1, 1, 1, auge), k(0.045, s * 0.195, 0.545, 0.38, 1, 1.2, 1, dunkel), k(0.20, s * 0.32, 0.18, -0.22, 0.62, 0.7, 1.5, gruen), k(0.11, s * 0.44, 0.05, 0.02, 0.7, 0.4, 2.2, gruen), k(0.08, s * 0.26, 0.12, 0.36, 0.8, 1.6, 0.8, gruen), k(0.08, s * 0.30, 0.03, 0.46, 1.2, 0.35, 1.2, gruen));
    const m = new THREE.InstancedMesh(mergeGeometries(teile), new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.28 }), [260, 130, 60][SPAR]); m.castShadow = true; m.count = 0; return m;
  },
  // Silberblaue Wellenfelder tief am Horizont, dort, wo die Sonne unter der Kante steht
  nachtwolken() {
    const m = new THREE.Mesh(new THREE.SphereGeometry(1, 48, 24, 0, 6.2832, 0, 2.0), new THREE.ShaderMaterial({ uniforms: { uZeit: U.uZeit, uSonne: U.uSonne, uRausch: N.uRausch, uA: { value: 0 }, uKimm: { value: 0 } }, side: THREE.BackSide, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, vertexShader: 'varying vec3 vR; void main(){ vR = position; vec4 p = projectionMatrix * mat4(mat3(viewMatrix)) * vec4(position, 1.0); gl_Position = p.xyww; }',
      fragmentShader: `varying vec3 vR; uniform float uZeit, uA, uKimm; uniform vec3 uSonne; uniform sampler2D uRausch; float R(vec2 p){ return textureLod(uRausch, p, 0.0).a; }
      void main(){ vec3 d = normalize(vR); d.y += uKimm; d = normalize(d); if (d.y < 0.004) discard; vec2 p = d.xz / (d.y + 0.11); float t = uZeit * 0.004; vec2 w = textureLod(uRausch, p * 0.030 + t, 0.0).rg - 0.5; vec2 q = p + w * 5.0;
        float feld = smoothstep(0.40, 0.66, R(q * 0.020 + vec2(t, 0.0))), a = 0.0; vec2 r1 = normalize(vec2(0.86, 0.5)), r2 = normalize(vec2(0.5, 0.9));
        // zwei Wellenzüge, die sich kreuzen, jeder mit feinen Rippen
        float b1 = dot(q, r1) * 2.1 + w.x * 5.0 + uZeit * 0.05, b2 = dot(q, r2) * 5.2 + w.y * 9.0 - uZeit * 0.07; a += pow(0.5 + 0.5 * sin(b1), 3.0) * 0.60 + pow(0.5 + 0.5 * sin(b2), 3.0) * 0.62 * smoothstep(0.30, 0.62, R(q * 0.05 + 0.3)) + pow(0.5 + 0.5 * sin(dot(q, vec2(0.97, -0.22)) * 9.0 + w.x * 16.0), 2.0) * 0.16; a *= 0.25 + 1.35 * R(q * vec2(0.11, 0.17) + t * 2.0); a += 0.10 * R(q * 0.4);
        float hoch = smoothstep(0.0, 0.05, d.y) * exp(-d.y * 3.0) * 1.5, zur = 0.45 + 0.55 * smoothstep(-0.7, 0.8, dot(normalize(d.xz), normalize(uSonne.xz + 1e-4))); vec3 c = mix(vec3(0.16, 0.46, 1.0), vec3(0.66, 0.88, 1.0), clamp(a * 1.2, 0.0, 1.0)); c = mix(c, vec3(1.0, 0.72, 0.45), exp(-d.y * 26.0) * 0.35 * zur);
        gl_FragColor = vec4(c * a * feld * hoch * zur * uA * 0.40 + vec3(0.02, 0.05, 0.09) * hoch * uA * zur, 1.0); ${ENDE} }` })); m.renderOrder = -8; return m;
  },
  // Was die Lawine liegen lässt: ein Tuch aus Schnee entlang ihrer Bahn
  schneetuch() { const n = 46, b = 12, p = new Float32Array((n + 1) * (b + 1) * 3), idx = []; for (let i = 0; i < n; i++) for (let j = 0; j < b; j++) { const a = i * (b + 1) + j; idx.push(a, a + 1, a + b + 1, a + 1, a + b + 2, a + b + 1); } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(p, 3)); g.setAttribute('aR', new THREE.BufferAttribute(new Float32Array((n + 1) * (b + 1) * 2), 2)); g.setIndex(idx);
    const m = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ color: 0xaebac6, roughness: 0.9, transparent: true, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 })); m.userData.u = { uT: { value: 0 }, uA: { value: 0 } }; m.userData.m = [n, b]; m.material.onBeforeCompile = (s) => { Object.assign(s.uniforms, m.userData.u); s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec2 aR; varying vec2 vR; varying vec3 vO;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvR = aR; vO = position;'); s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\nvarying vec2 vR; varying vec3 vO; uniform float uT, uA; ${RAUSCHEN}`).replace('#include <color_fragment>', '#include <color_fragment>\n{ float f = f2(vO.xz * 1.7) * 0.6 + f2(vO.xz * 5.0) * 0.4; float rand = 1.0 - abs(vR.y), auslauf = smoothstep(1.0, 0.62, vR.x + (f - 0.5) * 0.5); diffuseColor.a = smoothstep(0.08, 0.55, rand * 0.9 + (f - 0.5) * 1.3 + auslauf * 0.18) * auslauf * smoothstep(0.0, 0.05, uT - vR.x + (f - 0.5) * 0.10) * smoothstep(0.0, 0.16, vR.x + (f - 0.5) * 0.14) * smoothstep(0.0, 0.35, uA - (1.0 - f) * 0.45 * (1.0 - uA) - (1.0 - rand) * (1.0 - uA) * 0.5); diffuseColor.rgb *= 0.50 + 0.50 * f; if (diffuseColor.a < 0.02) discard; }'); }; m.receiveShadow = true; return m; },
};

// Stundenwinkel der Sonne, zu denen man ein Schauspiel am besten sieht (0 = Mittag, 1,67 = Untergang)
const STUNDE = { nachtwolken: [[1.80, 2.02]], polartag: [[1.30, 1.47]], tierzug: [[5.0, 7.5]] };      // der Zug geht bei Tag
const FERN = new Set(['hitzewelle', 'froschplage', 'bluete', 'herbstlaub', 'nachtwolken', 'polartag', 'tierzug', 'sprachverwirrung', 'freierwille', 'gebot']);

// Mitte der Schar rund um ihren Leitpunkt, sonst der Leitpunkt selbst
function zugOrt(sim, e, l) {
  if (e.phi === undefined) { let x = 0, z = 0; for (const w of l) { x += w.x; z += w.z; } const a = Math.atan2(z, x || 1); return [Math.cos(a) * 42, Math.sin(a) * 42]; }
  const px = Math.cos(e.phi) * 42, pz = Math.sin(e.phi) * 42; let x = px * 2, z = pz * 2, n = 2; for (const w of l) if (Math.hypot(w.x - px, w.z - pz) < 24) { x += w.x; z += w.z; n++; } return [x / n, z / n];
}
const naechster = (l, x, z) => l.reduce((m, b) => { const d = Math.hypot(b.x - x, b.z - z) + (b.maxAlter - b.alter < 400 ? 6 : 0); return !m || d < m[1] ? [b, d] : m; }, null)?.[0];
// Schräg von hinten und von innen, damit hinter den Vögeln Himmel und Meer stehen
const zugWinkel = (e) => { const t = (e.phi ?? 0) + 1.5708 - 0.75; return Math.atan2(Math.cos(t), -Math.sin(t)); };

export class WilleBild {
  constructor(szene, fx, gewalten) { this.szene = szene; this.fx = fx; this.g = gewalten; this.da = {}; this.marken = []; this.gold = []; this.frosch = []; this.brand = []; this.lawinen = []; this.klangUhr = 0; this.w = { teil: 0, zeichen: 0, hitze: 0, bluete: 0, herbst: 0, nacht: 0, frosch: 0 }; this.tafelStand = ''; this.gartenStand = ''; this.v = new V3(); }
  get namen() { return Object.keys(BAU); }
  hole(name) {
    const d = this.da[name]; if (d) return d.fertig ? d.o : null; const n = this.g.natur; if (!n.rausch && name === 'nachtwolken') { n.hole('nordlicht'); }
    const o = BAU[name].call(this); o.visible = false; o.traverse((q) => { q.frustumCulled = false; }); this.szene.add(o); const e = this.da[name] = { o, fertig: !n.renderer }; if (!n.renderer) return o; n._warm(o, () => { e.fertig = true; }); return null;
  }
  aus(name) { const d = this.da[name]; if (d) d.o.visible = false; }
  // Bildposition einer Figur, sonst ihr Ort in der Simulation
  ort(id, w = null) { const o = this.fx.orte?.get(id); if (o) return o; w ||= this.fx.sim.wesen.find((q) => q.id === id); return w ? { x: w.x, y: this.fx.boden(w.x, w.z), z: w.z } : null; }
  fern(x, zz, weit) { const a = this.fx.auge; return Math.exp(-Math.hypot(a.x - x, a.y - this.fx.boden(x, zz), a.z - zz) / weit); }

  // ---------- Was Gott getan hat, soll er auch sehen ----------
  blickfang(typ, blick, e = null) {
    if (!WILLE_TATEN[typ] && !WILLE_MEHR[typ]) return false; const sim = this.fx.sim, w = sim.welt; e ||= sim.effekte.findLast((q) => q.typ === typ); if (!e) return true; const o = blick.ort, nah = !o.fern && blick.dist < 95 && Math.hypot(o.x, o.z) < 88;
    const v0 = sim.voelker.reduce((a, v) => (v.pop > (a?.pop || 0) ? v : a), null); let x = e.x, q = e.z, d = 24, mehr = { neigung: 0.42 }; const weg = () => Math.hypot(o.x - x, o.z - q);
    // Strand, von dem aus der Blick in Richtung (a, c) frei ist
    const ufer = (a, c) => { let best = [a * 55, c * 55], bw = 1e9; for (let s = -56; s <= 56; s += 4) for (let r = 82; r > -60; r -= 2) { const px = a * r - c * s, pz = c * r + a * s; if (w.h(px, pz) < w.meer - 0.2) continue; let wert = Math.abs(s) * 0.03; for (let k = -22; k < 14; k += 2) wert += Math.max(0, w.h(px + a * k, pz + c * k) - 1.6); if (r < 76 && wert < bw) { bw = wert; best = [px + a * 8, pz + c * 8]; } break; } return best; };
    if (typ === 'gebot') { const t = this.tafelOrt(v0); if (!t || e.weg) return true; x = t.x; q = t.z; d = 9; mehr = { neigung: 0.24, winkel: -t.w }; }
    else if (typ === 'freierwille' || typ === 'sprachverwirrung') { x = v0?.x ?? 4; q = v0?.z ?? 12; if (nah) { x = o.x; q = o.z; } d = clamp(blick.dist, 18, 34); mehr.neigung = 0.34; }
    else if (typ === 'wanderung') { x = (e.x + e.zx) / 2; q = (e.z + e.zz) / 2; d = clamp(Math.hypot(e.x - e.zx, e.z - e.zz) * 1.25, 40, 85); mehr.neigung = 0.62; }
    else if (typ === 'arterwaehlen') { d = 22; mehr.folge = e.wer[0]; }
    else if (typ === 'meerteilen') { x = e.x + e.dx * 9; q = e.z + e.dz * 9; d = 25; mehr = { neigung: 0.46, winkel: Math.atan2(e.dx, -e.dz) + 0.42 }; }
    else if (typ === 'garten') { d = 22; mehr.neigung = 0.36; } else if (typ === 'goldregen') { d = 26; mehr.neigung = 0.3; } else if (typ === 'feuerregen') { d = 48; mehr.neigung = 0.34; }
    else if (typ === 'lawine') { const b = e.bahn[Math.floor(e.bahn.length * 0.5)], l = e.bahn.at(-1); x = b[0]; q = b[1]; d = 42; mehr = { neigung: 0.34, winkel: Math.atan2(e.x - l[0], -(e.z - l[1])) + 0.5 }; }
    else if (typ === 'nachtwolken') { mehr = { neigung: 0.09, winkel: Math.atan2(U.uSonne.value.x < 0 ? -0.95 : 0.95, 0.1) }; mehr.winkel = Math.atan2(-0.94, 0.12); if (nah) { x = o.x; q = o.z; d = clamp(blick.dist, 24, 60); } else { [x, q] = ufer(-0.99, -0.12); d = 30; } }
    else if (typ === 'polartag') { mehr = { neigung: 0.13, winkel: Math.atan2(-0.95, 0.12) }; if (nah) { x = o.x; q = o.z; d = clamp(blick.dist, 24, 60); } else { [x, q] = ufer(-0.99, -0.12); d = 32; } }
    else if (typ === 'tierzug') { const l = sim.wesen.filter((a) => !a.tot && a.art && this.fliegt(a)); const [px, pz] = zugOrt(sim, e, l), t = naechster(l, px, pz); x = t ? t.x : px; q = t ? t.z : pz; d = 30; mehr = { neigung: 0.34, winkel: zugWinkel(e), folge: t?.id }; this.zugBlick = t ? { blick, e, tier: t.id } : null; }
    else if (FERN.has(typ)) { if (nah && blick.dist < 60) return true; x = v0?.x ?? 4; q = (v0?.z ?? 12) + 3; d = typ === 'froschplage' ? 18 : typ === 'hitzewelle' ? 46 : 44; mehr.neigung = 0.3; }
    else { const f = e.wer?.length === 1 ? e.wer[0] : null; if (e.wer?.length === 2) { const [a, b] = e.wer.map((i) => this.ort(i)); if (a && b) d = clamp(Math.hypot(a.x - b.x, a.z - b.z) * 1.9 + 8, 13, 90); } else d = 13; mehr = { neigung: 0.36 }; if (nah && blick.dist < d * 1.35 && weg() < 7) return true; if (f) mehr.folge = f; if (this.freierWinkel) mehr.winkel = this.freierWinkel({ x, z: q }, d); }
    const f = mehr.folge; blick.folge = null; blick.zu(x, q, d, 2, mehr); if (f) blick.flug.ende = () => { blick.folge = f; }; return true;
  }
  // Der Blick begleitet die ganze Schar, nicht einen einzelnen Vogel: Stirbt einer, zieht der Zug trotzdem weiter. Wer selbst zur Maus greift, übernimmt
  zugFolge(dt, sim) {
    const f = this.zugBlick, b = f.blick, e = f.e; if (b.flug) return; if (!sim.effekte.includes(e) || b.zeiger.size || b.tasten.size || b.folge !== f.tier) { this.zugBlick = null; if (!sim.effekte.includes(e) && b.folge === f.tier) b.folge = null; return; }
    const l = sim.wesen.filter((a) => !a.tot && a.art && this.fliegt(a)), [x, q] = zugOrt(sim, e, l), t = l.find((a) => a.id === f.tier); f.fern = t && Math.hypot(t.x - x, t.z - q) < 11 ? 0 : (f.fern || 0) + dt;
    if (!t || f.fern > 1.5) { const n = naechster(l, x, q); f.fern = 0; if (!n) { this.zugBlick = null; return; } f.tier = b.folge = n.id; } const w = zugWinkel(e) - b.winkelZ; b.winkelZ += Math.atan2(Math.sin(w), Math.cos(w)) * Math.min(1, dt * 0.8);
  }
  fliegt(w) { return ['flug', 'urvogel', 'moewe', 'adler'].includes(w.art); }

  // Ein schmaler Lichtstrahl, weich am Rand, unten am hellsten, mit treibendem Staub darin
  // id: folgt dieser Figur
  strahl(x, zz, farbe, r, dauer, id = null) {
    const u = { uK: { value: 0 }, uF: { value: new THREE.Color(...farbe) }, uZeit: U.uZeit }, m = new THREE.Mesh(new THREE.CylinderGeometry(1, 1, 1, 40, 1, true).translate(0, 0.5, 0), new THREE.ShaderMaterial({ uniforms: u, transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, vertexShader: 'varying float vR, vH; varying vec2 vQ; void main(){ vH = position.y; vQ = uv; vec3 p = position; p.xz *= 1.0 + vH * 1.6; vec4 m = modelViewMatrix * vec4(p, 1.0); vR = abs(dot(normalize(normalMatrix * vec3(position.x, 0.0, position.z)), normalize(vec3(-m.x, 0.0, -m.z)))); gl_Position = projectionMatrix * m; }',
      fragmentShader: `uniform float uK, uZeit; uniform vec3 uF; varying float vR, vH; varying vec2 vQ; ${RAUSCHEN} void main(){ float a = smoothstep(0.0, 0.10, uK) * (1.0 - smoothstep(0.6, 1.0, uK)), fa = 0.55 + 0.75 * n2(vec2(vQ.x * 34.0, vH * 1.5 - uZeit * 0.10)) * n2(vec2(vQ.x * 11.0 + 3.0, uZeit * 0.23)); gl_FragColor = vec4(uF * a * pow(clamp(vR, 0.0, 1.0), 3.2) * fa * (0.10 + 0.55 * exp(-vH * 5.0)) * smoothstep(1.0, 0.6, vH) * smoothstep(0.0, 0.035, vH), 1.0); ${ENDE} }` })); m.position.set(x, this.fx.boden(x, zz) - 0.3, zz); m.scale.set(r, 46, r); m.renderOrder = 8; m.frustumCulled = false; this.fx.zeige(m, dauer, (k) => { u.uK.value = k; const o = id && this.fx.orte?.get(id); if (o) m.position.set(o.x, o.y - 0.3, o.z); });
  }
  // ---------- Beginn und einzelne Zeichen ----------
  start(s) {
    const fx = this.fx, t = fx.ton; if (!WILLE_TATEN[s.typ] && !WILLE_MEHR[s.typ] && !['bewahrt', 'rueckwandlung', 'ausgegraben', 'glut', 'ruhetag'].includes(s.typ)) return; const y = fx.boden(s.x, s.z), p = s.wer?.length ? this.ort(s.wer[0]) : null, px = p?.x ?? s.x, pz = p?.z ?? s.z, py = p ? p.y : y; this.klangUhr = 0.6;
    const harfe = (n = 6, f = 392, l = 0.07) => { for (let i = 0; i < n; i++) t._ton(f * [1, 1.125, 1.26, 1.5, 1.68, 2, 2.25, 2.52][i % 8] * (i > 7 ? 2 : 1), 2.4, l, { wann: i * 0.11, anstieg: 0.01, hall: 0.8, pan: z(-0.4, 0.4) }); };
    switch (s.typ) {
      case 'gebot': this.strahl(s.x, s.z, [1.0, 0.72, 0.32], 1.1, 7); t.tief(); t.akkord(); t._krach(t.weiss, 0.5, 0.25, 'bandpass', 900, 400, { wann: 0.5, q: 2, hall: 0.5 }); this.glanz = 1; break;
      case 'freierwille': if (s.an) { harfe(9, 440); t.akkord(); } else { t.tief(); harfe(4, 330); } break;
      case 'prophet': this.strahl(px, pz, [1.0, 0.74, 0.34], 0.5, 8, s.wer[0]); harfe(5, 294); t.stimme('trost'); break;
      case 'auserwaehlt': this.strahl(px, pz, [1.5, 1.08, 0.46], 0.55, 11, s.wer[0]); fx.ring(px, pz, 0xffdf9a, 6, 2.6); t.akkord(); harfe(8, 523, 0.05); break;
      case 'traum': this.strahl(px, pz, [0.50, 0.40, 1.0], 0.8, 9, s.wer[0]); for (let i = 0; i < 4; i++) t._ton([262, 330, 392, 494][i], 5, 0.07, { wann: i * 0.5, anstieg: 1.2, hall: 0.95 }); break;
      case 'eingebung': this.strahl(px, pz, [1.1, 0.86, 0.40], 0.35, 4, s.wer[0]); harfe(8, 660, 0.06); t.glocke(); fx.ausbruch(px, py + 1.2, pz, 90, GOLD, 3.2, 0.2, 1.6, -0.4); break;
      case 'mut': fx.ring(px, pz, 0xff9a4a, 7, 1.6); fx.ausbruch(px, py + 0.4, pz, 120, [1, 0.55, 0.18], 2.6, 0.4, 1.4, -2, 1.6); for (const f of [131, 196, 262]) t._ton(f, 1.8, 0.16, { typ: 'sawtooth', anstieg: 0.06, hall: 0.5 }); break;
      case 'verwandlung': case 'rueckwandlung': { const l = Math.max(0.15, this.fern(px, pz, 40)); fx.staub(px, py + 0.4, pz, 34, [0.92, 0.90, 0.97], 1.8, 0.8, 1.7, 0.85); fx.ausbruch(px, py + 0.6, pz, 70, VIOLETT, 3, 0.22, 1.2, 1); t._ton(900, 0.4, 0.14 * l, { nach: 240, typ: 'triangle', hall: 0.4 }); t._krach(t.weiss, 0.35, 0.3 * l, 'bandpass', 1800, 500, { hall: 0.3 }); for (let i = 0; i < 2; i++) this.maeh(0.8 + i * 0.7, l); break; }
      case 'auferwecken': this.strahl(px, pz, [1.2, 0.98, 0.58], 0.8, 10, s.wer[0]); fx.ring(px, pz, 0xffe6b0, 10, 3); t.akkord(); setTimeout(() => t.akkord(), 1300); for (let i = 0; i < 120; i++) { const a = z(0, 6.3), r = z(0, 1.6); fx.glut.wirf(px + Math.cos(a) * r, y + z(0, 0.4), pz + Math.sin(a) * r, z(-.2, .2), z(0.6, 3.4), z(-.2, .2), [1, 0.9, 0.62], 0.9, z(0.10, 0.3), z(1.5, 4), -0.3); } break;
      case 'liebe': harfe(s.freunde ? 5 : 8, 349, 0.06); if (!s.freunde) t.akkord(); break; case 'versoehnen': harfe(6, 294); t.glocke(); if (s.bund) t.akkord(); break;
      case 'zwietracht': for (const f of [110, 116.5, 164.8, 174.6]) t._ton(f, 2.2, 0.12, { typ: 'sawtooth', anstieg: 0.02, hall: 0.4 }); t.menge('furcht', 0.35); break;
      case 'gewissen': t.tief(); for (let i = 0; i < 3; i++) t._ton(220, 2.6, 0.16, { wann: i * 1.3, anstieg: 0.01, hall: 0.9 }); break;
      case 'sprachverwirrung': for (let i = 0; i < 22; i++) t._kehle(z(110, 320), z(0.12, 0.34), 0.10, 'aou'[Math.floor(z(0, 3))], { wann: i * 0.14 + z(0, 0.1), nach: z(110, 340), pan: z(-0.8, 0.8), anstieg: 0.02 }); break;
      case 'wanderung': this.strahl(s.zx, s.zz, [1.3, 0.92, 0.40], 1.6, 22); fx.ring(s.zx, s.zz, 0xffdf9a, 12, 3); for (let i = 0; i < 8; i++) t._krach(t.braun, 0.14, 0.4, 'lowpass', 220, 90, { wann: i * 0.42 }); harfe(5, 262); break;
      case 'arterwaehlen': fx.ring(px, pz, 0xb6ffd2, 9, 2.4); harfe(6, 392); break;
      case 'bewahrt': fx.ausbruch(s.x, y + 0.8, s.z, 90, GOLD, 4, 0.22, 1.1, 0); t.glocke(); break; case 'ausgegraben': fx.staub(s.x, y, s.z, 12, [0.95, 0.97, 1], 1.4, 0.7, 1.4, 0.8); break; case 'ruhetag': if (this.fern(s.x, s.z, 60) > 0.2) t.glocke(); break;
      case 'meerteilen': t.welle(); t.tief(); fx.beben = Math.max(fx.beben, 0.7); break; case 'garten': this.strahl(s.x, s.z, [0.55, 0.85, 0.5], 8, 7); fx.ring(s.x, s.z, 0xc8ffb0, 12, 3); harfe(8, 330); t.akkord(); break;
      case 'goldregen': this.strahl(s.x, s.z, [0.9, 0.62, 0.2], 9, 8); t.akkord(); this.goldAb = { x: s.x, z: s.z }; break;
      case 'lawine': fx.beben = Math.max(fx.beben, 1.1); t._krach(t.braun, 9, 1.7, 'lowpass', 120, 340, { anstieg: 2.2, hall: 0.5 }); t._krach(t.weiss, 8, 0.35, 'bandpass', 500, 1500, { anstieg: 3, hall: 0.4 }); break;
      case 'hitzewelle': t.tief(); break; case 'feuerregen': t.donner(0.7); t._krach(t.weiss, 12, 0.2, 'bandpass', 700, 380, { anstieg: 3, hall: 0.4 }); break;
      case 'glut': { const l = this.fern(s.x, s.z, 55); for (let i = 0; i < 16; i++) fx.glut.wirf(s.x + i * 0.16, y + i * 1.0, s.z, -2.2, -13, 0, [1, 0.48 + i * 0.01, 0.12], 1, 1.0 * (1 - i / 18), 0.35, 0); fx.ausbruch(s.x, y + 0.3, s.z, 34, [1, 0.5, 0.14], 6, 0.5, 1.1, 10); fx.staub(s.x, y, s.z, 5, [0.15, 0.13, 0.12], 1.4, 1.6, 3, 0.6); this.brand.push({ x: s.x, z: s.z, y, t: 0, bis: z(2.5, 6) }); if (this.brand.length > 26) this.brand.shift(); if (l > 0.08 && Math.random() < 0.5) { t._krach(t.braun, 0.5, 0.6 * l, 'lowpass', 900, 90, { hall: 0.3 }); t.knister(l); } break; }
      case 'froschplage': for (let i = 0; i < 16; i++) this.quak(z(0, 4), 0.8); break; case 'tierzug': for (let i = 0; i < 3; i++) { t._ton(z(150, 210), 3.6, 0.11, { wann: i * 1.6, nach: z(260, 330), anstieg: 0.9, hall: 0.95 }); } for (let i = 0; i < 5; i++) t._ton(z(620, 760), 0.35, 0.05, { typ: 'sawtooth', wann: 0.6 + i * 0.5, nach: 480, anstieg: 0.04, pan: z(-0.8, 0.8), hall: 0.7 }); break;
      case 'nachtwolken': harfe(7, 523, 0.045); break; case 'bluete': harfe(8, 440, 0.055); t.vogel(0.8); break; case 'herbstlaub': harfe(5, 247, 0.06); t._krach(t.weiss, 5, 0.07, 'highpass', 2600, 3600, { anstieg: 1.5 }); break; case 'polartag': t.akkord(); break;
    }
  }
  maeh(wann, l) { this.fx.ton._kehle(z(300, 380), 0.75, 0.16 * l, 'a', { wann, nach: z(270, 310), anstieg: 0.05, hall: 0.25 }); }
  quak(wann, l) { const t = this.fx.ton, f = z(190, 330), pan = z(-0.8, 0.8); for (let i = 0; i < 2; i++) { t._ton(f, 0.13, 0.11 * l, { typ: 'sawtooth', wann: wann + i * 0.19, nach: f * 0.72, anstieg: 0.01, pan, hall: 0.1 }); t._krach(t.weiss, 0.1, 0.08 * l, 'bandpass', f * 4, f * 3, { wann: wann + i * 0.19, q: 5, pan }); } }

  // ---------- Jedes Bild ----------
  bild(dt, kamera, erde) {
    const fx = this.fx, sim = fx.sim, g = sim.goettlich; if (!g) return; const hKam = U.uKamHoehe.value, w = this.w; let akt = null; for (const e of sim.effekte) if (WILLE_TATEN[e.typ] || WILLE_MEHR[e.typ]) (akt ||= {})[e.typ] = e;
    const stark = (e) => { if (!e) return 0; const t = 1 - e.rest / e.dauer; return smoothstep(t, 0, 0.1) * (1 - smoothstep(t, 0.86, 1)); }, sanft = (k, ziel, v) => { const d = ziel - w[k]; return (w[k] = Math.abs(d) < 0.003 ? ziel : w[k] + d * Math.min(1, dt * v)); }, A = akt || {};
    if (this.simVon !== sim) { this.simVon = sim; this.gold = []; this.frosch = []; this.brand = []; for (const s of this.lawinen) if (s.m) this.szene.remove(s.m); this.lawinen = []; this.tafelStand = this.gartenStand = ''; U.uTeilB.value.z = 0; w.teil = 0; for (const k in this.da) this.da[k].o.visible = false; }
    // Sonne für Nachtwolken und Mitternachtssonne
    for (const k of ['nachtwolken', 'polartag', 'tierzug']) if (A[k]) erde.wunsch = { fenster: STUNDE[k], zwang: !A[k].natur && A[k].rest > 25 };
    this.faeden(dt, sim, g, A, stark, kamera); this.zeichenAnFiguren(dt, sim, g, A); this.tafeln(dt, sim, hKam);
    this.meer(dt, sim, A.meerteilen, sanft); this.gaerten(dt, sim, g, kamera, hKam);
    const zw = sanft('zeichen', A.sprachverwirrung ? stark(A.sprachverwirrung) : 0, 1); if (zw > 0.01 && hKam < 260) this.wirrwarr(sim, zw); else this.aus('zeichen');
    // Jahreszeiten in den Baumkronen, dazu fallende Blätter
    const bl = sanft('bluete', stark(A.bluete), 0.5), he = sanft('herbst', stark(A.herbstlaub), 0.5); U.uJahr.value.set(bl, he); if ((bl > 0.3 || he > 0.3) && hKam < 70) for (let i = 0; i < Math.ceil(dt * 70 * Math.max(bl, he)); i++) { const x = kamera.position.x + z(-26, 26), q = kamera.position.z + z(-30, 22); if (sim.welt.h(x, q) < 0.6 || sim.welt.essen(x, q) < 0.35) continue; fx.rauch.wirf(x, fx.boden(x, q) + z(1.5, 5.5), q, z(0.2, 1.1), z(-0.9, -0.4), z(-0.5, 0.5), he > bl ? [[0.80, 0.42, 0.06], [0.72, 0.22, 0.05], [0.85, 0.62, 0.12]][i % 3] : [0.98, 0.80 + Math.random() * 0.14, 0.87], 0.95, z(0.06, 0.12), z(3.5, 6), 0.25); }
    const hi = sanft('hitze', sim.hitze || 0, 0.5); if (hi > 0.01) { U.uWarm.value = Math.max(U.uWarm.value, hi * 0.8); this.flimmern(hi, hKam); } else if (this.flimmer) this.flimmer.enabled = false;
    const na = sanft('nacht', stark(A.nachtwolken), 0.6) * smoothstep(-U.uSonne.value.y, 0.0, 0.10) * Math.exp(-hKam / 520); if (na > 0.004) { const m = this.hole('nachtwolken'); if (m) { m.visible = true; m.material.uniforms.uA.value = na * (1 - 0.7 * U.uNass.value); m.material.uniforms.uKimm.value = Math.sqrt(2 * Math.max(0, hKam) / R); } } else this.aus('nachtwolken');
    const alle = (t) => (A[t] ? sim.effekte.filter((e) => e.typ === t) : []); if (A.goldregen || this.gold.length) { const l = alle('goldregen'); l.slice(1).forEach((e) => this.goldWirf(dt, e, stark(e))); this.goldregen(dt, sim, l[0], stark(l[0])); } if (A.froschplage || w.frosch > 0.01 || this.frosch.length) this.froesche(dt, sim, sanft('frosch', stark(A.froschplage), 1), kamera, hKam);
    if (A.lawine || this.lawinen.length) this.lawine(dt, sim); if (A.feuerregen || this.brand.length) { const l = alle('feuerregen'); l.slice(1).forEach((e) => this.glutRegen(dt, e, stark(e))); this.feuer(dt, sim, l[0], stark(l[0]), kamera); }
    if (this.zugBlick) this.zugFolge(dt, sim); if (akt) this.klang(dt, sim, A);
  }
  klang(dt, sim, A) {
    if ((this.klangUhr -= dt) > 0 || !this.fx.laeuft) return; this.klangUhr = 2.4; const t = this.fx.ton; if (!t.c || !t.an) return;
    if (A.froschplage) { const l = Math.exp(-U.uKamHoehe.value / 45); if (l > 0.06) for (let i = 0; i < 7; i++) this.quak(z(0, 2.3), l); } if (A.meerteilen) { const l = this.fern(A.meerteilen.x, A.meerteilen.z, 60); t._krach(t.weiss, 3.2, 0.34 * l, 'bandpass', 300, 900, { anstieg: 1, q: 0.5, hall: 0.4 }); t._krach(t.braun, 3.2, 0.9 * l, 'lowpass', 130, 200, { anstieg: 1 }); }
    if (A.goldregen) { const l = this.fern(A.goldregen.x, A.goldregen.z, 40); for (let i = 0; i < 12; i++) t._ton(z(2400, 5200), 0.5, 0.035 * l, { wann: z(0, 2.3), typ: 'triangle', anstieg: 0.002, pan: z(-0.8, 0.8), hall: 0.3 }); } if (A.hitzewelle && U.uKamHoehe.value < 60) t._krach(t.weiss, 2.3, 0.035, 'bandpass', 5600, 5900, { anstieg: 0.4, q: 14, pan: z(-0.6, 0.6) });
    if (A.verwandlung && Math.random() < 0.6) { const p = this.ort(A.verwandlung.wer[0]); if (p) { const l = this.fern(p.x, p.z, 22); if (l > 0.1) this.maeh(0, l); } } if (A.traum) { const p = this.ort(A.traum.wer[0]); if (p) t._ton([523, 587, 659, 784][Math.floor(z(0, 4))], 3, 0.03 * this.fern(p.x, p.z, 30), { anstieg: 0.8, hall: 0.95 }); } if (A.tierzug) t._ton(z(140, 200), 3.4, 0.05, { nach: z(240, 320), anstieg: 1, hall: 0.95, pan: z(-0.7, 0.7) }); if (A.bluete && U.uNacht.value < 0.5) t.vogel(0.5);
  }

  // ---------- Fäden ----------
  faeden(dt, sim, g, A, stark, kamera) {
    const l = []; const faden = (a, b, farbe, k, bogen = 0.6, zack = 0, wuchs = 1, breit = 0.11) => { if (l.length < FAEDEN && a && b && k > 0.01) l.push([a, b, farbe, k, bogen, zack, wuchs, breit]); }, t01 = (e) => (e.dauer - e.rest + (this.fx.anteil || 0)) / 10, kopf = (o, h = 0.5) => o && { x: o.x, y: o.y + h, z: o.z };
    for (const typ of ['liebe', 'versoehnen', 'zwietracht']) for (const e of sim.effekte) if (e.typ === typ && e.wer.length === 2) { const a = kopf(this.ort(e.wer[0])), b = kopf(this.ort(e.wer[1])); if (!a || !b) continue; const d = Math.hypot(a.x - b.x, a.z - b.z), w = smoothstep(t01(e), 0, 2.2), k = stark({ ...e, rest: Math.max(e.rest, 0) }); faden(a, b, typ === 'liebe' ? (e.freunde ? [0.95, 0.72, 0.32] : [1.15, 0.62, 0.12]) : typ === 'versoehnen' ? [0.75, 1.05, 1.35] : [1.6, 0.16, 0.10], Math.max(k, w * 0.6) * (typ === 'zwietracht' ? 1.1 : 1.25), 0.35 + d * 0.16, typ === 'zwietracht' ? 0.9 : 0, w, 0.15); if (e.bund) { const v = e.bund.map((i) => sim.volk(i)); if (v[0] && v[1]) { const p = v.map((q) => ({ x: q.x, y: this.fx.boden(q.x, q.z) + 1.2, z: q.z })); faden(p[0], p[1], [0.7, 1.0, 1.4], k, 4 + Math.hypot(p[0].x - p[1].x, p[0].z - p[1].z) * 0.2, 0, smoothstep(t01(e), 1.5, 5), 0.3); } }
      if (this.fx.laeuft && Math.random() < dt * 26) { const u = Math.random(), x = lerp(a.x, b.x, u), q = lerp(a.z, b.z, u), y = lerp(a.y, b.y, u) + (0.35 + d * 0.16) * 4 * u * (1 - u); this.fx.glut.wirf(x, y, q, z(-.2, .2), z(-0.3, 0.4), z(-.2, .2), typ === 'zwietracht' ? [1, 0.2, 0.1] : GOLD, 0.8, z(0.06, 0.16), z(0.8, 2), 0.1); } }
    // Paare, die ein Faden zusammengeführt hat, bleiben noch eine Weile zart verbunden
    if (!this.fadenUhr || (this.fadenUhr -= dt) < 0) { this.fadenUhr = 0.5; this.paare = []; for (const id in g.leute) { const p = g.leute[id]; if (p.faden > +id) this.paare.push([+id, p.faden]); } } if (!A.liebe) for (const [a, b] of this.paare) faden(kopf(this.ort(a)), kopf(this.ort(b)), [1.1, 0.62, 0.14], 0.3, 0.4, 0, 1, 0.07);
    // Freier Wille: Fäden lösen sich von den Figuren und steigen auf. Andersherum kommen sie herunter
    const f = A.freierwille; if (f) { const t = t01(f), zu = f.an ? smoothstep(t, 1.5, 9) : 1 - smoothstep(t, 0, 5), k = f.an ? 1 - smoothstep(t, 6, 11) : smoothstep(t, 0, 2) * (1 - smoothstep(t, 8, 12)); if (!this.puppen || this.puppenVon !== f) { this.puppenVon = f; const o = kamera.position, v = kamera.getWorldDirection(this.v), t0 = clamp((o.y - 1) / Math.max(0.12, -v.y), 0, 70), cx = o.x + v.x * t0, cz = o.z + v.z * t0; this.puppen = sim.wesen.filter((w) => w.volk >= 0 && !w.tot).sort((a, b) => Math.hypot(a.x - cx, a.z - cz) - Math.hypot(b.x - cx, b.z - cz)).slice(0, 44).map((w) => w.id); } for (const id of this.puppen) { const p = this.ort(id); if (p) faden({ x: p.x, y: p.y + 0.8 + zu * 26, z: p.z }, { x: p.x + Math.sin(id) * 2, y: p.y + 34 + zu * 10, z: p.z + Math.cos(id) * 2 }, [1.2, 0.80, 0.30], k, 0, 0, 1, 0.09); } } else this.puppen = null;
    if (!l.length) { this.aus('faeden'); return; } const m = this.hole('faeden'); if (!m) return; m.visible = true; m.material.uniforms.uPx.value = this.fx.glut.u.uPx.value; const q = m.geometry.attributes; l.forEach(([a, b, c, k, bo, za, wu, br], i) => { q.iA.setXYZ(i, a.x, a.y, a.z); q.iB.setXYZ(i, b.x, b.y, b.z); q.iF.setXYZW(i, c[0], c[1], c[2], k); q.iArt.setXYZW(i, bo, za, wu, br); }); for (const n of ['iA', 'iB', 'iF', 'iArt']) q[n].needsUpdate = true; m.geometry.instanceCount = l.length;
  }
  // ---------- Was einzelne Figuren umgibt ----------
  zeichenAnFiguren(dt, sim, g, A) {
    const fx = this.fx, zeit = U.uZeit.value, w = fx.glut, an = fx.laeuft, lupe = clamp(fx.auge.y / 55, 1, 2.2);
    // Vorgemerkte Figuren
    if (this.marken.length) { const m = this.hole('ringe'); if (m) { const M = this.m4 ||= new THREE.Matrix4(); let n = 0; for (const id of this.marken) { const o = this.ort(id); if (!o || n >= 14) continue; const s = lupe * (0.9 + 0.08 * Math.sin(zeit * 4 + n)); M.makeScale(s, s, s).setPosition(o.x, o.y + 0.07, o.z); m.setMatrixAt(n++, M); } m.count = n; m.visible = n > 0; m.instanceMatrix.needsUpdate = true; } } else this.aus('ringe');
    const aw = g.auser ? this.ort(g.auser) : null; if (aw) { const k = this.hole('kranz'); if (k) { k.visible = true; k.position.set(aw.x, aw.y + 1.16 * lupe + Math.sin(zeit * 1.6) * 0.03, aw.z); k.rotation.y = zeit * 0.5; k.scale.setScalar(lupe * 1.05); } if (an && Math.random() < dt * 7) { const a = z(0, 6.3); w.wirf(aw.x + Math.cos(a) * 0.4, aw.y + z(0, 1.2), aw.z + Math.sin(a) * 0.4, 0, z(0.2, 0.7), 0, GOLD, 0.7, z(0.05, 0.12), z(1, 2.2), 0); } } else this.aus('kranz');
    if (!an) return;
    for (const id in g.leute) {
      const p = g.leute[id]; if (!(p.schlaf || p.mut || p.prophet || p.idee || p.tier)) continue; const o = this.ort(+id); if (!o || Math.hypot(o.x - fx.auge.x, o.z - fx.auge.z) > 90) continue;
      if (p.schlaf > sim.takt) {      // Traumnebel: ein langsamer Wirbel mit kleinen Sternen darin
        for (let i = 0; i < Math.ceil(dt * 20); i++) { const a = zeit * 0.9 + z(0, 6.3), r = z(0.5, 1.5), h = z(0.7, 2.3); fx.rauch.wirf(o.x + Math.cos(a) * r, o.y + h, o.z + Math.sin(a) * r, -Math.sin(a) * 0.5, z(0.02, 0.18), Math.cos(a) * 0.5, [0.60, 0.56, 0.86], 0.16, z(0.5, 1.0), z(2, 3.6), 0.5); } for (let i = 0; i < Math.ceil(dt * 22); i++) { const a = z(0, 6.3), r = z(0.2, 1.4); w.wirf(o.x + Math.cos(a) * r, o.y + z(0.6, 2.4), o.z + Math.sin(a) * r, -Math.sin(a) * 0.3, z(0, 0.25), Math.cos(a) * 0.3, Math.random() < 0.3 ? GOLD : VIOLETT, 0.9, z(0.05, 0.14), z(1, 2.4), 0); }
      }
      if (p.idee > sim.takt && Math.random() < dt * (p.idee - sim.takt > 780 ? 40 : 3)) { const a = z(0, 6.3), r = z(0.5, 1.3); w.wirf(o.x + Math.cos(a) * r, o.y + z(1.1, 2), o.z + Math.sin(a) * r, -Math.cos(a) * r * 0.9, -0.5, -Math.sin(a) * r * 0.9, [1, 0.93, 0.6], 1, z(0.07, 0.15), 1, 0); }
      if (p.mut > sim.takt && Math.random() < dt * (p.mut - sim.takt > 2450 ? 40 : 1.6)) { const a = z(0, 6.3); w.wirf(o.x + Math.cos(a) * 0.26, o.y + z(0, 0.5), o.z + Math.sin(a) * 0.26, 0, z(0.6, 1.5), 0, [1, z(0.4, 0.6), 0.14], 0.75, z(0.1, 0.24), z(0.4, 0.9), -0.5); }
      if (p.prophet && Math.random() < dt * 2.4) w.wirf(o.x + z(-0.5, 0.5), o.y + z(1.6, 3), o.z + z(-0.5, 0.5), 0, -0.5, 0, [1, 0.94, 0.75], 0.6, z(0.05, 0.11), z(1.2, 2.2), 0);
    }
    const wa = A.wanderung; if (wa) for (let i = 0; i < Math.ceil(dt * 46); i++) { const u = (zeit * 0.09 + Math.random() * 0.5) % 1, x = lerp(wa.x, wa.zx, u) + z(-1.2, 1.2), q = lerp(wa.z, wa.zz, u) + z(-1.2, 1.2), l = Math.hypot(wa.zx - wa.x, wa.zz - wa.z) || 1; w.wirf(x, fx.boden(x, q) + z(0.2, 0.9), q, (wa.zx - wa.x) / l * 1.6, z(0, 0.3), (wa.zz - wa.z) / l * 1.6, GOLD, 0.85, z(0.10, 0.26), z(1, 2.2), 0); }
    const ge = A.gewissen, v = ge && sim.volk(ge.volk); if (v) for (let i = 0; i < Math.ceil(dt * 14); i++) { const h = v.haeuser[Math.floor(Math.random() * v.haeuser.length)], s = v.haeuser.find((b) => b.typ === 'speicher' && b.bau >= 1) || v; if (!h) break; const d = Math.hypot(h.x - s.x, h.z - s.z), t = 1 + d * 0.22; w.wirf(h.x, fx.boden(h.x, h.z) + 1, h.z, (s.x - h.x) / t, 1.3, (s.z - h.z) / t, [0.75, 0.85, 1], 0.9, z(0.2, 0.36), t, 2.6 / t); }
    const ar = A.arterwaehlen; if (ar) { const l = this.artVon === ar ? this.artListe : (this.artVon = ar, this.artListe = sim.wesen.filter((o) => gehoertZu(o, ar))); for (let i = 0; i < Math.ceil(dt * Math.min(420, 30 + l.length * 12)) && l.length; i++) { const o = this.ort(l[Math.floor(Math.random() * l.length)].id); if (!o) continue; const a = z(0, 6.3), r = z(0.2, 0.9); w.wirf(o.x + Math.cos(a) * r, o.y + z(0, 0.6), o.z + Math.sin(a) * r, -Math.sin(a) * 0.5, z(0.5, 1.6), Math.cos(a) * 0.5, [0.6, 1, 0.72], 0.9, z(0.1, 0.26), z(0.8, 1.8), -0.2); } }
  }
  // ---------- Gebotstafeln ----------
  tafelOrt(v) {
    if (!v) return null; const a = v.altar || v, o = this.tafelPlatz ||= new Map(), k = `${v.id}|${a.x.toFixed(1)}|${a.z.toFixed(1)}`; const da = o.get(k); if (da && Math.abs(da.zahl - v.haeuser.length) < 4) return da; const w = this.fx.sim.welt; let best = null, bw = 1e9;
    for (let r = (a.r || 2) + 2.2; r < 11; r += 1.1) for (let i = 0; i < 16; i++) { const b = i * 0.3927, x = a.x + Math.cos(b) * r, q = a.z + Math.sin(b) * r, h = w.h(x, q); if (h < 0.6 || w.neigung(x, q) > 0.4) continue; let eng = 0; for (const s of v.haeuser) if (s.typ !== 'feld') { const d = Math.hypot(s.x - x, s.z - q); if (d < 2.9) eng += 3 - d; } const wert = r + eng * 8 + w.neigung(x, q) * 4; if (wert < bw) { bw = wert; best = { x, z: q, w: Math.atan2(x - a.x, q - a.z), zahl: v.haeuser.length }; } }
    best ||= { x: a.x + 3, z: a.z, w: 1.57, zahl: v.haeuser.length }; o.set(k, best); if (o.size > 40) o.clear(); return best;
  }
  tafeln(dt, sim, hKam) {
    const l = sim.haupt.goettlich?.gebote || []; if (!l.length || !sim.voelker.length) { this.aus('tafel'); this.tafelStand = ''; return; } if (hKam > 260) { this.aus('tafel'); return; } const g = this.hole('tafel'); if (!g) return; g.visible = true; const stoff = this.tafelStoff, stand = l.map((q) => q.art).join();
    if (stand !== this.tafelStand) { this.tafelStand = stand; stoff.map?.dispose(); stoff.bumpMap?.dispose(); [stoff.map, stoff.bumpMap] = tafelBild(l.map((q) => GEBOTE[q.art].satz)); stoff.emissiveMap = stoff.map; stoff.needsUpdate = true; this.glanz = 1; }
    this.glanz = Math.max(0, (this.glanz || 0) - dt / 9); stoff.emissiveIntensity = this.glanz * 0.9 * (0.8 + 0.2 * Math.sin(U.uZeit.value * 5)); if ((this.tafelUhr = (this.tafelUhr || 0) - dt) > 0) return; this.tafelUhr = 0.6;
    g.children.forEach((t, i) => { const v = sim.voelker[i], o = v && this.tafelOrt(v); t.visible = !!o; if (o) { t.position.set(o.x, sim.welt.h(o.x, o.z) + kruemmung(o.x, o.z) + 0.02, o.z); t.rotation.y = o.w; t.scale.setScalar(1.15); } });
    if (this.glanz > 0.3 && this.fx.laeuft) for (const t of g.children) if (t.visible) for (let i = 0; i < 10; i++) this.fx.glut.wirf(t.position.x + z(-0.8, 0.8), t.position.y + z(0, 1.8), t.position.z + z(-0.8, 0.8), 0, z(0.2, 0.8), 0, GOLD, 0.8, z(0.06, 0.16), z(1, 2), 0);
  }
  // ---------- Das geteilte Meer ----------
  meer(dt, sim, e, sanft) {
    if (e) MEER.will = true; const bereit = (e || this.w.teil > 0) && this.hole('waende') && MEER.voll, offen = sanft('teil', e && bereit ? e.offen || 0 : 0, 1.6); U.uTeilB.value.z = offen > 0.01 ? offen : 0; if (e) { U.uTeil.value.set(e.x, e.z, e.dx, e.dz); U.uTeilB.value.x = e.l; U.uTeilB.value.y = e.b; } if (offen <= 0.01) { this.aus('waende'); return; }
    const m = this.hole('waende'); if (m) m.visible = true; const t = U.uTeil.value, b = U.uTeilB.value, fx = this.fx; if (U.uKamHoehe.value > 240) return;
    for (let i = 0; i < Math.ceil(dt * 110 * offen); i++) { const s = z(0, b.x), r = Math.random() < 0.5 ? 1 : -1, q = r * (breite(s, b) + z(-0.1, 0.4)), x = t.x + t.z * s - t.w * q, zz = t.y + t.w * s + t.z * q, h = sim.welt.h(x, zz); if (h > -0.3) continue; const oben = Math.random() < 0.6; fx.rauch.wirf(x, (oben ? U.uMeer.value : h + 0.2) + kruemmung(x, zz), zz, t.w * r * z(0.2, 1.2), oben ? z(0.4, 2) : z(0.2, 0.8), -t.z * r * z(0.2, 1.2), [0.86, 0.93, 0.95], 0.28, z(0.25, 0.8), z(0.6, 1.4), 1.2); }
  }
  // ---------- Paradiesgärten ----------
  gaerten(dt, sim, g, kamera, hKam) {
    const l = g.gaerten, u = U.uGarten.value; if (!l.length) { if (u[0].w) for (const v of u) v.w = 0; this.aus('blumen'); this.aus('falter'); return; } l.forEach((q, i) => { if (u[i]) u[i].set(q.x, q.z, q.r, smoothstep((sim.takt - q.seit) / 10, 0.5, 7)); }); for (let i = l.length; i < 3; i++) u[i].w = 0;
    if (hKam > 320) { this.aus('blumen'); this.aus('falter'); return; } const b = this.hole('blumen'), f = this.hole('falter'); if (!b || !f) return; b.visible = f.visible = true; const M = this.m4 ||= new THREE.Matrix4(), q = this.qu ||= new THREE.Quaternion(), e = this.eu ||= new THREE.Euler(), s = this.sk ||= new V3(), p = this.v, w = sim.welt, je = b.instanceMatrix.count / 3, jung = l.some((o) => sim.takt - o.seit < 90), stand = l.map((o) => `${o.x}|${o.z}`).join() + (w.version || 0) + sim.gebaeudeVersion;
    if (stand !== this.gartenStand || jung) { this.gartenStand = jung ? 'jung' : stand; let n = 0; for (const o of l) { const wuchs = smoothstep((sim.takt - o.seit + (this.fx.anteil || 0)) / 10, 0.3, 8), haeuser = sim.voelker.flatMap((v) => v.haeuser.filter((h) => Math.hypot(h.x - o.x, h.z - o.z) < o.r + 3)); let sa = o.art * 7 + 1; const zu = () => { sa = (sa * 16807) % 2147483647; return sa / 2147483647; }; for (let i = 0; i < je; i++) { const r = o.r * 1.04 * Math.sqrt(zu()), a = zu() * 6.283, x = o.x + Math.cos(a) * r, zz = o.z + Math.sin(a) * r, gr = (0.30 + zu() * 0.34) * (1 - 0.35 * (r / o.r) ** 3), weg = Math.abs(Math.sin(a * 2.5 + r * 0.25)) < 0.10 && r > 1.5, d = zu() * 3, h = w.h(x, zz); if (weg || h < 0.5 || haeuser.some((k) => Math.hypot(k.x - x, k.z - zz) < 1.5)) continue; const k = gr * wuchs * smoothstep(wuchs * 1.6 - r / o.r, 0, 0.5); if (k < 0.02) continue; M.compose(p.set(x, h + kruemmung(x, zz) - 0.02, zz), q.setFromEuler(e.set(0, d, 0)), s.set(k * 1.15, k, k * 1.15)); b.setMatrixAt(n++, M); } } b.count = n; b.instanceMatrix.needsUpdate = true; }
    const t = U.uZeit.value, jf = f.instanceMatrix.count / 3; let n = 0; const tag = 1 - U.uNacht.value; if (tag > 0.3 && hKam < 60) for (const o of l) for (let i = 0; i < jf; i++) { const a = i * 2.4 + t * (0.11 + (i % 5) * 0.03), r = o.r * (0.25 + 0.6 * Math.abs(Math.sin(i * 1.7 + t * 0.07))), x = o.x + Math.cos(a) * r + Math.sin(t * 1.3 + i) * 0.5, zz = o.z + Math.sin(a) * r + Math.cos(t * 1.1 + i * 2) * 0.5, y = this.fx.boden(x, zz) + 0.55 + 0.35 * Math.sin(t * 2.1 + i * 1.3) + (i % 4) * 0.22; M.compose(p.set(x, y, zz), q.setFromEuler(e.set(0.3, -a, 0)), s.setScalar(0.085)); f.setMatrixAt(n++, M); } f.count = n; f.instanceMatrix.needsUpdate = true;
    if (this.fx.laeuft && hKam < 80) for (const o of l) if (Math.random() < dt * 7) { const a = z(0, 6.3), r = o.r * Math.sqrt(Math.random()), x = o.x + Math.cos(a) * r, zz = o.z + Math.sin(a) * r; this.fx.glut.wirf(x, this.fx.boden(x, zz) + z(0.2, 1.6), zz, z(-.2, .2), z(0.05, 0.3), z(-.2, .2), [1, 0.92, 0.62], 0.45, z(0.04, 0.1), z(2, 4), 0); }
  }
  wirrwarr(sim, a) {
    const m = this.hole('zeichen'); if (!m) return; m.visible = true; m.material.uniforms.uA.value = a; m.material.uniforms.uPx.value = this.fx.glut.u.uPx.value; const p = m.geometry.attributes.position; if ((this.wirrUhr = (this.wirrUhr ?? 0) - 1) > 0) return; this.wirrUhr = 14; const l = sim.wesen.filter((w) => w.volk >= 0 && !w.tot); if (!l.length) return; const o = this.fx.auge; l.sort((x, y) => Math.hypot(x.x - o.x, x.z - o.z) - Math.hypot(y.x - o.x, y.z - o.z)); const n = Math.min(l.length, 70);
    for (let i = 0; i < p.count; i++) { const w = l[i % n], q = this.ort(w.id, w); p.setXYZ(i, q.x, q.y, q.z); } p.needsUpdate = true;
  }
  flimmern(a, hKam) { if (!this.flimmer) { const k = this.g.natur.komposition; if (!k) return; const f = this.flimmer = new Flimmern(); k.insertPass(f, 2); this.g.natur._warm(f.q._mesh, () => { f.bereit = true; }, true); } this.flimmer.enabled = this.flimmer.bereit && true; this.flimmer.u.uA.value = a * (1 - smoothstep(hKam, 120, 500)) * (1 - 0.7 * U.uNacht.value); }

  // ---------- Gold ----------
  goldWirf(dt, e, k) { const max = this.da.muenzen?.o.instanceMatrix.count || 0; if (this.fx.laeuft && this.gold.length < max) for (let i = 0; i < Math.ceil(dt * [120, 60, 28][SPAR] * k); i++) { const a = z(0, 6.3), r = e.r * Math.sqrt(Math.random()); this.gold.push({ x: e.x + Math.cos(a) * r, z: e.z + Math.sin(a) * r, y: 0, h: z(13, 19), vy: 0, w: z(0, 6.3), dr: z(5, 14), k: z(0.15, 0.26), t: 0 }); } }
  goldregen(dt, sim, e, k) {
    const m = this.hole('muenzen'); if (!m) return; const max = m.instanceMatrix.count; if (e) this.goldWirf(dt, e, k);
    const M = this.m4 ||= new THREE.Matrix4(), q = this.qu ||= new THREE.Quaternion(), eu = this.eu ||= new THREE.Euler(), s = this.sk ||= new V3(), p = this.v; let n = 0;
    for (const f of this.gold) { f.t += dt; if (f.y === 0 && f.h) { f.boden = this.fx.boden(f.x, f.z) + 0.02; f.y = f.boden + f.h; f.h = 0; } if (f.still === undefined) { f.vy -= 12 * dt; f.y += f.vy * dt; if (f.y <= f.boden) { f.y = f.boden; if (f.vy < -2.5) { f.vy *= -0.32; f.dr *= 0.6; f.x += z(-0.1, 0.1); } else { f.still = f.t; f.neig = z(-0.2, 0.2); } if (Math.random() < 0.14) this.fx.glut.wirf(f.x, f.y + 0.1, f.z, 0, 0.6, 0, [1, 0.9, 0.5], 1, 0.22, 0.35, 0); } } const liegt = f.still !== undefined, rest = liegt ? 1 - smoothstep(f.t - f.still, 22, 27) : 1; f.weg = rest <= 0.001; M.compose(p.set(f.x, f.y, f.z), q.setFromEuler(liegt ? eu.set(f.neig, f.w, f.neig) : eu.set(f.t * f.dr, f.w, f.t * f.dr * 0.7)), s.setScalar(f.k * rest)); if (n < max) m.setMatrixAt(n++, M); if (liegt && Math.random() < dt * 0.10) this.fx.glut.wirf(f.x, f.y + 0.05, f.z, 0, 0, 0, [1, 0.95, 0.7], 1, 0.26, 0.3, 0); }
    this.gold = this.gold.filter((f) => !f.weg); m.count = n; m.visible = n > 0; m.instanceMatrix.needsUpdate = true;
  }
  // ---------- Frösche ----------
  froesche(dt, sim, k, kamera, hKam) {
    const m = this.hole('froesche'); if (!m) return; const max = m.instanceMatrix.count, soll = hKam > 130 ? 0 : Math.round(max * k), w = sim.welt, r = kamera.getWorldDirection(this.v), t = Math.min(30, Math.max(0, (kamera.position.y - 1) / Math.max(0.15, -r.y))), cx = kamera.position.x + r.x * t, cz = kamera.position.z + r.z * t;
    // Neue hüpfen ins Bild, wer zu weit weg ist, zieht um. Am liebsten sitzen sie dort, wo Menschen sind.
    const leute = this.leute && this.leuteTakt > U.uZeit.value ? this.leute : (this.leuteTakt = U.uZeit.value + 2, this.leute = sim.wesen.filter((o) => o.volk >= 0 && !o.tot && Math.hypot(o.x - cx, o.z - cz) < 26)); const setze = (f) => { for (let i = 0; i < 8; i++) { const o = leute.length && Math.random() < 0.65 ? leute[Math.floor(Math.random() * leute.length)] : { x: cx, z: cz }, a = z(0, 6.3), d = (o.id ? 4 : 17) * Math.sqrt(Math.random()), x = o.x + Math.cos(a) * d, q = o.z + Math.sin(a) * d; if (w.h(x, q) > 0.2) { f.x = x; f.z = q; f.y = 0; f.t = 0; f.ruhe = z(0, 2); f.r = z(0, 6.3); f.k = z(0.18, 0.34); f.sprung = null; return true; } } return false; };
    while (this.frosch.length < soll) { const f = {}; if (!setze(f)) break; f.neu = 1; this.frosch.push(f); } if (this.frosch.length > soll) this.frosch.length = Math.max(soll, this.frosch.length - Math.ceil(dt * 80));
    const M = this.m4 ||= new THREE.Matrix4(), q = this.qu ||= new THREE.Quaternion(), e = this.eu ||= new THREE.Euler(), s = this.sk ||= new V3(), p = new V3(); let n = 0;
    for (const f of this.frosch) {
      if (Math.hypot(f.x - cx, f.z - cz) > 34 && Math.random() < dt * 2) setze(f); let neig = 0, yy = 0, zug = 1; if (f.sprung) { f.t += dt / f.sprung.d; const u = Math.min(1, f.t); f.x = lerp(f.sprung.x0, f.sprung.x1, u); f.z = lerp(f.sprung.z0, f.sprung.z1, u); yy = f.sprung.h * 4 * u * (1 - u); neig = (u - 0.5) * 1.2; zug = 1.18; if (u >= 1) { f.sprung = null; f.ruhe = Math.random() < 0.3 ? z(0.1, 0.3) : z(0.6, 3.4); } } else if (this.fx.laeuft && (f.ruhe -= dt) < 0) { f.r += z(-1.1, 1.1); const d = z(0.5, 1.6), x1 = f.x + Math.sin(f.r) * d, z1 = f.z + Math.cos(f.r) * d; if (w.h(x1, z1) > 0.1) { f.sprung = { x0: f.x, z0: f.z, x1, z1, h: d * 0.42, d: 0.28 + d * 0.16 }; f.t = 0; } else f.r += 2; }
      const atem = 1 + 0.06 * Math.sin(U.uZeit.value * 7 + f.k * 90); M.compose(p.set(f.x, this.fx.boden(f.x, f.z) + yy, f.z), q.setFromEuler(e.set(neig, f.r, 0, 'YXZ')), s.set(f.k * atem, f.k / Math.sqrt(zug), f.k * zug)); m.setMatrixAt(n++, M);
    } m.count = n; m.visible = n > 0; m.instanceMatrix.needsUpdate = true;
  }
  // ---------- Lawine ----------
  // Jede Lawine hat ihr eigenes Tuch. Es franst aus, läuft unten dünn aus und schmilzt, im Warmen schnell, in der Eiszeit langsam
  lawine(dt, sim) {
    const fx = this.fx; for (const e of sim.effekte) if (e.typ === 'lawine' && !this.lawinen.some((s) => s.bahn === e.bahn || s.bahn[0][0] === e.bahn[0][0] && s.bahn[0][1] === e.bahn[0][1])) this.lawinen.push({ bahn: e.bahn, e, ab: sim.takt - (e.dauer - e.rest), tau: 0, vor: sim.takt });
    for (const s of this.lawinen) {
      const e = sim.effekte.includes(s.e) ? s.e : null, t = e ? Math.min(1, (1 - (e.rest - (fx.anteil || 0)) / e.dauer) * 1.9) : 1; if (!s.m) { if (!this.hole('schneetuch')) continue; s.m = BAU.schneetuch.call(this); s.m.frustumCulled = false; this._tuch(s, sim.welt); this.szene.add(s.m); }
      s.tau += Math.max(0, sim.takt - s.vor) / (e ? 1e9 : U.uEis.value > 0.2 ? 1100 : 300); s.vor = sim.takt; s.m.visible = true; s.m.userData.u.uT.value = t * 1.12; s.m.userData.u.uA.value = clamp(1 - s.tau, 0, 1); if (s.tau >= 1) { this.szene.remove(s.m); s.m.geometry.dispose(); s.weg = true; continue; } if (e && t < 1) this.lawinenstaub(dt, s.bahn, t);
    }
    this.lawinen = this.lawinen.filter((s) => !s.weg);
  }
  _tuch(s, w) {
    const m = s.m, [n, b] = m.userData.m, p = m.geometry.attributes.position, r = m.geometry.attributes.aR, B = s.bahn;
    for (let i = 0; i <= n; i++) {
      const u = (i / n) * (B.length - 1), k = Math.min(B.length - 2, Math.floor(u)), f = u - k, x = lerp(B[k][0], B[k + 1][0], f), q = lerp(B[k][1], B[k + 1][1], f), l0 = B[Math.max(0, k - 2)], l1 = B[Math.min(B.length - 1, k + 3)]; let dx = l1[0] - l0[0], dz = l1[1] - l0[1]; const l = Math.hypot(dx, dz) || 1; dx /= l; dz /= l;
      const v = i / n, br = 2.4 + 3.6 * smoothstep(v, 0.1, 0.8) ** 1.3 + 0.5 * Math.sin(v * 23 + B[0][0]), dick = 0.5 * smoothstep(v, 0.2, 0.6) * (1 - smoothstep(v, 0.78, 1));
      for (let j = 0; j <= b; j++) { const c = (j / b) * 2 - 1, weit = br * (1 + 0.22 * Math.sin(v * 31 + c * 2 + B[0][1])), zunge = smoothstep(v, 0.75, 1) * 1.8 * Math.cos(c * 4.2 + B[0][0]) * (1 - c * c), px = x - dz * c * weit + dx * zunge, pz = q + dx * c * weit + dz * zunge; p.setXYZ(i * (b + 1) + j, px, w.h(px, pz) + kruemmung(px, pz) + 0.035 + dick * (1 - c * c), pz); r.setXY(i * (b + 1) + j, v, c); }
    }
    p.needsUpdate = r.needsUpdate = true; m.geometry.computeVertexNormals();
  }
  lawinenstaub(dt, B, t) {
    const fx = this.fx, u = t * (B.length - 1), k = Math.min(B.length - 2, Math.floor(u)), x = lerp(B[k][0], B[k + 1][0], u - k), q = lerp(B[k][1], B[k + 1][1], u - k), dx = B[k + 1][0] - B[k][0], dz = B[k + 1][1] - B[k][1]; fx.beben = Math.max(fx.beben, 0.55 * this.fern(x, q, 45));
    for (let i = 0; i < Math.ceil(dt * [260, 150, 70][SPAR]); i++) { const a = z(-4.5, 4.5) * (0.6 + 0.4 * t), b = -z(0, 5), px = x - dz * a + dx * b, pz = q + dx * a + dz * b, y = fx.boden(px, pz), v = z(4, 11); fx.rauch.wirf(px, y + z(0, 1.2), pz, dx * v + z(-2, 2), z(0.6, 5), dz * v + z(-2, 2), [0.93, 0.95, 0.98], z(0.4, 0.8), z(0.9, 2.6), z(1.2, 3.4), 1.0); }
    for (let i = 0; i < Math.ceil(dt * 70); i++) { const a = z(-3.5, 3.5), px = x - dz * a, pz = q + dx * a; fx.glut.wirf(px, fx.boden(px, pz) + 0.4, pz, dx * z(5, 12), z(1, 5), dz * z(5, 12), [0.45, 0.48, 0.52].map((f) => f * (1 - 0.9 * U.uNacht.value)), 0.8, z(0.15, 0.42), z(0.5, 1.2), 12); }
  }
  // ---------- Feuerregen ----------
  glutRegen(dt, e, k) { const fx = this.fx; if (!fx.laeuft) return; { for (let i = 0; i < Math.ceil(dt * [120, 70, 36][SPAR] * k); i++) { const a = z(0, 6.3), r = (e.r + 6) * Math.sqrt(Math.random()), x = e.x + Math.cos(a) * r, q = e.z + Math.sin(a) * r, y = fx.boden(x, q), h = z(10, 24); for (let j = 0; j < 4; j++) fx.glut.wirf(x + j * 0.12, y + h + j * 0.55, q, -1.6, -11, 0, [1, z(0.28, 0.46), 0.06], 1 - j * 0.2, z(0.4, 0.95) * (1 - j * 0.2), h / 11, 0); } for (let i = 0; i < Math.ceil(dt * 10 * k); i++) { const a = z(0, 6.3), r = 18 * Math.sqrt(Math.random()); fx.rauch.wirf(e.x + Math.cos(a) * r, fx.boden(e.x, e.z) + z(24, 30), e.z + Math.sin(a) * r, z(-1, 1), z(-0.4, 0.4), z(-1, 1), [0.30, 0.13, 0.08], 0.55, z(7, 12), z(4, 7), 0.4); } } }
  feuer(dt, sim, e, k, kamera) {
    const fx = this.fx; if (e) U.uDunkel.value = Math.max(U.uDunkel.value, 0.46 * k); if (e) this.glutRegen(dt, e, k);
    for (const b of this.brand) { b.t += dt; const g = Math.min(1, b.t * 4) * (1 - smoothstep(b.t, b.bis - 1, b.bis)); if (Math.random() < dt * 26 * g) { fx.glut.wirf(b.x + z(-.4, .4), b.y + 0.15, b.z + z(-.4, .4), z(-.3, .3), z(1.2, 3), z(-.3, .3), [1, z(0.3, 0.55), 0.08], 1, z(0.4, 1.0) * g, z(0.4, 0.9), -1); if (Math.random() < 0.2) fx.rauch.wirf(b.x, b.y + 1.2, b.z, z(0, 1), z(1.5, 3), z(-.4, .4), [0.12, 0.11, 0.10], 0.45, z(0.8, 1.8), z(2, 4), 0.3); } } if (this.brand.length) this.brand = this.brand.filter((b) => b.t < b.bis);
    const l = this.g.licht; if (e && !sim.effekte.some((o) => o.typ === 'waldbrand')) { l.position.set(e.x, fx.boden(e.x, e.z) + 9, e.z); l.intensity = 170 * k * (0.85 + 0.15 * Math.sin(U.uZeit.value * 13)); }
  }
}
