// Bilder und Klänge der Naturschauspiele (Regeln dazu in sim/phaenomene.js).
// Jedes Bild entsteht erst, wenn es gebraucht wird, und wird nebenbei übersetzt, damit nichts ruckelt. Ruht alles, kostet es nichts.
import * as THREE from 'three';
import { Pass, FullScreenQuad } from '../vendor/postprocessing/Pass.js';
import { R, U, RAUSCHEN, ERDMATRIX_INV, mitte, kruemmung } from './gemeinsam.js';
import { GUETE } from './guete.js';
import { HIMMELSBLICK, staubfront } from '../sim/phaenomene.js';

const z = (a, b) => a + Math.random() * (b - a), { clamp, lerp, smoothstep } = THREE.MathUtils, V3 = THREE.Vector3;
const SCHWIMMER = 12, SPAR = GUETE.menge < 1000 ? 2 : GUETE.menge < 2500 ? 1 : 0;      // 0 Rechner, 1 Handy, 2 sparsam
const SCHRITTE = [22, 15, 11][SPAR], TIEFE = [20, 13, 10][SPAR];

// Uniforms, die auch der Erdball kennt: Spiegelung im Meer, Leuchten, Strudel
export const N = {
  uRausch: { value: new THREE.DataTexture(new Uint8Array([128, 128, 128, 128]), 1, 1) }, uNord: { value: 0 }, uNordF: { value: 0 }, uLeuchten: { value: 0 },
  uStrudel: { value: new THREE.Vector4(0, 0, 14, 0) }, uMondL: { value: new THREE.Vector4(0, 1, 0, 0) }, uMondF: { value: new THREE.Color() },
  uSchwimm: { value: Array.from({ length: SCHWIMMER }, () => new V3(0, 0, 0)) },
};
N.uRausch.value.needsUpdate = true;

// Vier weiche, kachelbare Rauschfelder in einem Bild: R, G verbiegen, B feine Strahlen, A Wolken
function rauschBild(n = 256) {
  const a = [new Float32Array(n * n), new Float32Array(n * n), new Float32Array(n * n), new Float32Array(n * n)];
  const schicht = (ziel, k, st) => {
    const g = Float32Array.from({ length: k * k }, Math.random), w = new Float32Array(n), q = new Int32Array(n), q1 = new Int32Array(n);
    for (let i = 0; i < n; i++) { const x = (i * k) / n, f = x - Math.floor(x); q[i] = Math.floor(x); q1[i] = (q[i] + 1) % k; w[i] = f * f * f * (f * (f * 6 - 15) + 10); }
    for (let j = 0, o = 0; j < n; j++) { const u = q[j] * k, v = q1[j] * k, wj = w[j]; for (let i = 0; i < n; i++, o++) { const p = q[i], p1 = q1[i], s = w[i]; ziel[o] += st * ((g[u + p] * (1 - s) + g[u + p1] * s) * (1 - wj) + (g[v + p] * (1 - s) + g[v + p1] * s) * wj - 0.5); } }
  };
  for (const f of [0, 1]) { schicht(a[f], 7, 1); schicht(a[f], 14, 0.35); }
  schicht(a[2], 48, 0.9); schicht(a[2], 110, 0.7); for (const [k, s] of [[8, 1], [16, 0.55], [32, 0.32], [64, 0.18], [128, 0.1]]) schicht(a[3], k, s);
  const d = new Uint16Array(n * n * 4); for (let f = 0; f < 4; f++) for (let i = 0; i < n * n; i++) d[i * 4 + f] = THREE.DataUtils.toHalfFloat(clamp(0.5 + a[f][i] * [0.95, 0.95, 0.9, 0.85][f], 0, 1));
  const t = new THREE.DataTexture(d, n, n, THREE.RGBAFormat, THREE.HalfFloatType); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.magFilter = t.minFilter = THREE.LinearFilter; t.needsUpdate = true; return t;
}

// ---------- Nordlicht ----------
// Hauchdünne, gefaltete Vorhänge in 100 bis 340 km Höhe. Der Sehstrahl steigt in Schritten hindurch; wie viel Vorhang in jedem
// Schritt liegt, wird ausgerechnet statt abgetastet. So bleiben die Falten scharf, auch mit wenigen Schritten.
export const NORDLICHT = /* glsl */`
uniform sampler2D uRausch; uniform float uNord, uNordF;
float sfl(float x){ return x / sqrt(1.0 + x * x); }
vec3 nordlicht(vec3 d, float n){
  if (d.y < 0.004 || uNord <= 0.0) return vec3(0.0);
  float t = uZeit, st = 1.0 / (d.y + 0.085), dh = 2.3 / n; vec2 ri = d.xz * st, s0 = vec2(0.0), s1 = vec2(0.0), s2 = vec2(0.0), s3 = vec2(0.0); vec3 c = vec3(0.0); float zu = fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(0.06711056, 0.00583715)))) * 0.7 - 0.35;
  // s0 bis s3: vier Stellen auf dem Strahl (Lage quer und längs zu den Vorhängen). Gerechnet wird das Stück von s1 nach s2, die Nachbarn glätten die Steigung
  for (float i = -1.0; i <= n + 1.0; i += 1.0) {
    vec2 p = ri * (1.0 + (i + zu) * dh);
    vec4 w = textureLod(uRausch, p * 0.027 + vec2(t * 0.0016, t * 0.0009), 0.0), w2 = textureLod(uRausch, p * 0.074 + vec2(-t * 0.0030, t * 0.0021), 0.0);
    s0 = s1; s1 = s2; s2 = s3; s3 = vec2(p.x + (w.r - 0.5) * 4.0, p.y * 0.20 + (w.g - 0.5) * 3.4 + (w2.r - 0.5) * 0.62 + t * 0.005);
    if (i < 1.5) continue;
    // Zwischen den Stellen eine glatte Kurve (Catmull-Rom), in drei Stücke geteilt: So reißt auch an den Falten nichts auf
    vec2 A = 0.5 * (3.0 * (s1 - s2) + s3 - s0), B = s0 - 2.5 * s1 + 2.0 * s2 - 0.5 * s3, C = 0.5 * (s2 - s0); float g = s1.y, k0 = min(min(s0.y, s1.y), min(s2.y, s3.y)), k1 = max(max(s0.y, s1.y), max(s2.y, s3.y)); if (ceil(k0 - 0.12) > k1 + 0.12) continue;
    for (float j = 1.0; j < 3.5; j += 1.0) {
      float q = j / 3.0, g0 = g; g = ((A.y * q + B.y) * q + C.y) * q + s1.y;
      float k = floor((g + g0) * 0.5 + 0.5), dg = g - g0, br = 0.030, a = (g0 - k) / br, b = (g - k) / br, f = abs(dg) > 0.0005 ? clamp((k - g0) / dg, 0.0, 1.0) : 0.5, m = (abs(dg) > 0.0005 ? (sfl(b) - sfl(a)) * br / dg : pow(1.0 + a * a, -1.5)) / 3.0; if (m < 0.003) continue;
      q += (f - 1.0) / 3.0; float x = ((A.x * q + B.x) * q + C.x) * q + s1.x, da = smoothstep(0.42, 0.74, textureLod(uRausch, vec2(x * 0.011 + k * 0.37, k * 0.213 + t * 0.0022), 0.0).a); if (da <= 0.0) continue;
      vec4 u = textureLod(uRausch, vec2(x * 0.052 + k * 0.171 + t * 0.0030, k * 0.31 + t * 0.0015), 0.0), u2 = textureLod(uRausch, vec2(x * 0.17 - t * 0.0050, k * 0.47 + t * 0.0031), 0.0); float str = 0.22 + 2.2 * u.b * u.b * (0.45 + 1.1 * u2.b), lang = 0.40 + 1.25 * u.a * (0.7 + 0.6 * u2.b);
      float v = (i - 2.0 + q + zu) * dh / 2.3 / lang;
      vec3 unten = vec3(0.05, 1.0, 0.32) * smoothstep(0.0, 0.09, v) * exp(-v * 4.0), oben = vec3(0.60, 0.04, 0.46) * smoothstep(0.22, 0.75, v) * exp(-v * 1.7) * 0.85, saum = vec3(0.85, 0.10, 0.50) * exp(-pow((v - 0.02) / 0.03, 2.0)) * 0.35 * smoothstep(0.55, 0.85, u.a);
      c += (mix(unten, unten.brg * vec3(0.9, 0.5, 1.1), uNordF) + oben + saum) * str * da * m * dh * min(st, 4.5);
    }
  }
  float nord = 0.42 + 0.58 * smoothstep(-0.55, 0.45, -d.z), fern = smoothstep(0.0, 0.016, d.y);
  // breiter Schein, in dem die Vorhänge stehen
  vec3 schein = vec3(0.035, 0.20, 0.095) * exp(-pow((d.y - 0.13) * 4.2, 2.0)) * (0.35 + 0.65 * textureLod(uRausch, d.xz * 0.16 + t * 0.002, 0.0).r) * nord;
  return (c * 2.9 + schein * 0.16) * nord * fern * uNord;
}`;
const KUPPEL_V = 'varying vec3 vR; void main(){ vR = position; vec4 p = projectionMatrix * mat4(mat3(viewMatrix)) * vec4(position, 1.0); gl_Position = p.xyww; }';
const ENDE = '\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n';
const tafel = (b, h, fragment, uniforms, additiv = true) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(b, h), new THREE.ShaderMaterial({ uniforms, transparent: true, depthWrite: false, blending: additiv ? THREE.AdditiveBlending : THREE.NormalBlending, vertexShader: 'varying vec2 vQ; void main(){ vQ = uv * 2.0 - 1.0; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }', fragmentShader: `varying vec2 vQ; ${fragment.replace(/\}\s*$/, `${ENDE}}`)}` })); m.frustumCulled = false; return m; };

// ---------- Meer: Zusätze für den Erdball ----------
export const MEER_KOPF = /* glsl */`
uniform float uLeuchten; uniform vec4 uStrudel, uMondL; uniform vec3 uMondF, uSchwimm[${SCHWIMMER}]; ${NORDLICHT}
// Drehender Schaum ohne Naht: zwei versetzte Läufe, die ineinander überblenden
vec2 dreh(vec2 p, float w){ float c = cos(w), s = sin(w); return mat2(c, s, -s, c) * p; }
float strudelSchaum(vec2 r, float k){
  float s = 0.0, l = length(r), w0 = 1.9 * log(l * 0.35 + 0.25), om = 2.6 / (0.22 + k * 1.5);
  for (int i = 0; i < 2; i++) { float ph = fract(uZeit * 0.21 + float(i) * 0.5); vec2 p = dreh(r, w0 + om * (ph - 0.5) * 2.4 + float(i) * 2.0); vec2 e = vec2(atan(p.y, p.x), l);
    float f = f2(p * 0.55 + float(i) * 9.0) * 0.62 + f2(p * 1.7) * 0.38; s += smoothstep(0.50, 0.68, f + 0.10 * smoothstep(0.55, 0.1, k)) * (1.0 - abs(ph * 2.0 - 1.0)); }
  return s;
}
vec3 meerGlut(vec2 q, float schaum, float tiefe, vec3 Nw, vec3 V, float lokal, float abst){
  float nah = 1.0 - smoothstep(90.0, 320.0, abst), k = 0.0;
  float saum = tiefe > 0.0 ? exp(-tiefe * 0.62) * lokal : 0.0, lauf = pow(0.5 + 0.5 * sin(tiefe * 2.7 - uZeit * 1.25 + f2(q * 0.30) * 11.0), 5.0) * smoothstep(0.34, 0.66, f2(q * 0.24 + uZeit * 0.05));
  k += schaum * 1.5 + saum * lauf * (0.35 + 1.1 * f2(q * 1.5 + uZeit * 0.1)) * 1.5;
  // Wellenkämme draußen, und einzelne Funken, wo das Wasser sich regt
  float kamm = smoothstep(0.60, 0.80, f2(q * 0.22 + vec2(uZeit * 0.11, uZeit * 0.05))) * smoothstep(0.50, 0.74, f2(q * 0.85 - uZeit * 0.16)); k += kamm * 0.62 * (0.25 + 0.75 * lokal);
  vec2 z = q * 4.2 + vec2(uZeit * 0.10, 0.0), zi = floor(z); float zu = h21(zi), fl = fract(zu * 17.0 + uZeit * (0.25 + zu * 0.4)); k += step(0.95, zu) * smoothstep(0.26, 0.0, length(fract(z) - 0.5)) * smoothstep(0.0, 0.15, fl) * smoothstep(0.7, 0.2, fl) * 2.2 * nah * (0.4 + saum * 2.0);
  // Um alles, was sich im Wasser bewegt, glüht es auf, unregelmäßig wie aufgewirbeltes Wasser
  float um = 0.0; vec2 wirr = vec2(f2(q * 1.3 + uZeit * 0.25), f2(q * 1.3 - uZeit * 0.21 + 7.0)) - 0.47; for (int i = 0; i < ${SCHWIMMER}; i++) { vec2 r = q - uSchwimm[i].xy + wirr * 2.6; float d = dot(r, r); um += uSchwimm[i].z * (exp(-d * 1.5) * 1.1 + exp(-d * 0.28) * 0.42); } k += um * smoothstep(0.28, 0.75, f2(q * 2.4 - uZeit * 0.3)) * 1.7;
  k = k / (1.0 + k * 0.45); return mix(vec3(0.002, 0.060, 0.42), vec3(0.015, 0.36, 0.95), clamp(k * 0.75, 0.0, 1.0)) * k * uLeuchten * (1.0 - smoothstep(260.0, 900.0, abst));
}`;

// ---------- Nebel und Staub: dicke Luft, durch die der Blick Schritt für Schritt geht ----------
const VOLL = 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }';
export class DickeLuft extends Pass {
  constructor(kamera) {
    super(); this.kamera = kamera; this.enabled = false; this.needsSwap = false; this.teil = [0.5, 0.4, 0.34][SPAR]; this.b = this.h = 16;
    this.ziel = new THREE.WebGLRenderTarget(16, 16, { type: THREE.HalfFloatType, depthBuffer: false });
    const u = this.u = { tTiefe: { value: null }, tLuft: { value: null }, uPi: { value: new THREE.Matrix4() }, uKw: { value: new THREE.Matrix4() }, uAuge: { value: new V3() }, uFein: { value: new THREE.Vector2() }, uSonneB: { value: new THREE.Vector4() }, uNebel: { value: 0 }, uStaub: { value: new THREE.Vector4(1, 0, -200, 0) }, uTagL: { value: 1 }, uSeite: { value: new V3() },
      uHoehe: U.uHoehe, uMeer: U.uMeer, uZeit: U.uZeit, uSonne: U.uSonne, uRausch: N.uRausch, uNord: N.uNord, uSenke: { value: N.uRausch.value } };
    this.luft = new FullScreenQuad(new THREE.ShaderMaterial({ uniforms: u, vertexShader: VOLL, fragmentShader: /* glsl */`
      uniform sampler2D tTiefe, uHoehe, uSenke, uRausch; uniform mat4 uPi, uKw; uniform vec3 uAuge, uSonne; uniform vec4 uStaub, uSonneB; uniform float uNebel, uMeer, uZeit, uTagL, uNord; varying vec2 vUv;
      float eben(vec3 p){ return p.y + dot(p.xz, p.xz) / ${(2 * R).toFixed(1)}; }
      float nebelDicht(vec3 p){
        // uSenke: das geglättete Gelände. Nebel füllt auf, was darunter liegt, Kuppen ragen heraus
        float y = eben(p), r = length(p.xz), s = textureLod(uSenke, (p.xz + 100.0) / 200.0, 0.0).r, g = textureLod(uHoehe, (p.xz + 100.0) / 200.0, 0.0).r;
        float n = textureLod(uRausch, p.xz * 0.0105 + vec2(uZeit * 0.0016, y * 0.010), 0.0).a, f = textureLod(uRausch, p.xz * 0.036 + vec2(-uZeit * 0.003, uZeit * 0.002 + y * 0.028), 0.0).a, deck = s + 0.3 + 3.6 * n + 1.5 * (f - 0.5);
        return smoothstep(0.0, 2.4, deck - y) * smoothstep(13.0, 7.5, s) * smoothstep(0.22, 0.54, n * 0.7 + f * 0.45) * smoothstep(132.0, 88.0, r) * (g > uMeer ? 1.0 : 0.55 + 0.45 * smoothstep(0.2, 1.2, s - uMeer));
      }
      float staubDicht(vec3 p){
        float y = eben(p), q = uStaub.z - dot(p.xz, uStaub.xy), s = dot(p.xz, vec2(-uStaub.y, uStaub.x)); if (y > 52.0 || q < -14.0) return 0.0;
        // Quellende Türme: grobe Form aus der Ansicht von vorn, feine aus Seite und Höhe
        float n1 = textureLod(uRausch, vec2(s * 0.0095, y * 0.006 - uZeit * 0.004), 0.0).a, n2 = textureLod(uRausch, vec2(s * 0.028 + y * 0.004, y * 0.036 - uZeit * 0.015 + q * 0.006), 0.0).a, n3 = textureLod(uRausch, vec2(s * 0.09 + y * 0.03, q * 0.08 + y * 0.09 - uZeit * 0.03), 0.0).a;
        float hoch = 25.0 + 26.0 * (n1 * 0.7 + n2 * 0.5 - 0.1) * smoothstep(150.0, 60.0, abs(s)) - q * 0.12, form = (n1 - 0.5) * 18.0 + (n2 - 0.5) * 13.0 + (n3 - 0.5) * 4.5, vorn = q + form - max(y - hoch * 0.55, 0.0) * 0.55;
        return smoothstep(0.0, 3.2, vorn) * smoothstep(hoch, hoch * 0.72, y + (n2 - 0.5) * 9.0) * smoothstep(96.0, 45.0, q) * smoothstep(160.0, 112.0, abs(s)) * (0.45 + 0.75 * n3) * mix(1.0, 0.55, smoothstep(20.0, 60.0, q));
      }
      void main(){
        float t = texture2D(tTiefe, vUv).r; vec4 v = uPi * vec4(vec3(vUv, t) * 2.0 - 1.0, 1.0); vec3 w = (uKw * vec4(v.xyz / v.w, 1.0)).xyz, d = w - uAuge; float l = length(d); d /= l; if (t > 0.99999) l = 900.0; l = min(l, 900.0);
        // Nur der Teil des Strahls zählt, der in der Scheibe über der Insel liegt
        float deck = uStaub.w > 0.0 ? 54.0 : 15.0, t0 = 0.0, t1 = l, rr = uStaub.w > 0.0 ? 165.0 : 134.0;
        if (abs(d.y) > 1e-4) { float a = (deck - uAuge.y) / d.y, b = (-8.0 - uAuge.y) / d.y; t0 = max(t0, min(a, b)); t1 = min(t1, max(a, b)); } else if (uAuge.y > deck) t1 = -1.0;
        { float A = dot(d.xz, d.xz) + 1e-6, B = dot(uAuge.xz, d.xz), C = dot(uAuge.xz, uAuge.xz) - rr * rr, D = B * B - A * C; if (D < 0.0) t1 = -1.0; else { D = sqrt(D); t0 = max(t0, (-B - D) / A); t1 = min(t1, (-B + D) / A); } }
        if (t1 <= t0) { gl_FragColor = vec4(0.0, 0.0, 0.0, 1.0); return; }
        float ds = max(dot(d, uSonne), 0.0), sh = uSonne.y, warm = 1.0 - smoothstep(0.05, 0.5, sh), strahl = 0.55;
        if (uSonneB.z > 0.0 && uNebel > 0.0) { float s = 0.0; vec2 q = vUv, dq = (uSonneB.xy - vUv) / 14.0; for (int i = 0; i < 14; i++) { q += dq * (0.6 + 0.4 * fract(52.98 * fract(dot(gl_FragCoord.xy, vec2(0.0671, 0.00584))))); vec2 k = clamp(q, 0.0, 1.0); s += step(0.99999, textureLod(tTiefe, k, 0.0).r); } strahl = mix(0.55, 0.12 + 1.5 * s / 14.0, uSonneB.z); }
        vec3 licht = mix(vec3(1.0, 0.94, 0.84), vec3(1.0, 0.60, 0.30), warm) * uTagL, himmel = mix(vec3(0.016, 0.022, 0.040), mix(vec3(0.44, 0.52, 0.62), vec3(0.42, 0.36, 0.36), warm), uTagL) + vec3(0.02, 0.10, 0.05) * uNord;
        vec3 nebelF = himmel * 0.62 + licht * (0.16 + 1.7 * pow(ds, 10.0) + 0.55 * pow(ds, 3.0)) * strahl;
        vec3 c = vec3(0.0); float T = 1.0, n = ${TIEFE.toFixed(1)}, dl = (t1 - t0) / n, zu = fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(0.06711056, 0.00583715))));
        for (float i = 0.0; i < n; i += 1.0) {
          // vorn feiner als hinten
          float a = (i + zu) / n, s = t0 + (t1 - t0) * a * (0.35 + 0.65 * a), gw = dl * (0.35 + 1.30 * a); vec3 p = uAuge + d * s;
          if (uNebel > 0.0) { float x = nebelDicht(p) * uNebel; if (x > 0.0) { float e = 1.0 - exp(-x * 0.105 * gw); c += T * e * nebelF * (0.72 + 0.05 * eben(p)); T *= 1.0 - e; } }
          if (uStaub.w > 0.0) { float x = staubDicht(p) * uStaub.w; if (x > 0.003) { float l2 = staubDicht(p + normalize(uSonne + vec3(-uStaub.x, 0.35, -uStaub.y) * 0.6) * 4.5), e = 1.0 - exp(-x * 0.34 * gw), hell = exp(-l2 * 2.5) * (0.35 + 0.65 * smoothstep(0.0, 36.0, p.y));
            vec3 f = mix(vec3(0.150, 0.075, 0.034), vec3(0.95, 0.62, 0.34), hell) * (0.06 + 0.94 * uTagL) * mix(vec3(1.0), vec3(1.15, 0.78, 0.55), warm); c += T * e * f * 0.92; T *= 1.0 - e; } }
          if (T < 0.015) break;
        }
        gl_FragColor = vec4(c, T);
      }` }));
    // Beim Vergrößern auf die Tiefe achten, sonst bekommen Häuser und Bäume Säume
    this.misch = new FullScreenQuad(new THREE.ShaderMaterial({ uniforms: u, vertexShader: VOLL, transparent: true, depthTest: false, depthWrite: false, blending: THREE.CustomBlending, blendEquation: THREE.AddEquation, blendSrc: THREE.OneFactor, blendDst: THREE.SrcAlphaFactor, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor, fragmentShader: /* glsl */`
      uniform sampler2D tTiefe, tLuft; uniform vec2 uFein; uniform mat4 uPi; varying vec2 vUv;
      float weit(vec2 q){ float t = texture2D(tTiefe, q).r; return 1.0 / max(1e-5, 1.0 - t); }
      void main(){ float z0 = weit(vUv), g = 0.0; vec4 s = vec4(0.0); vec2 b = vUv / uFein - 0.5, f = fract(b), o = (floor(b) + 0.5) * uFein;
        for (int j = -1; j <= 2; j++) for (int i = -1; i <= 2; i++) { vec2 k = vec2(float(i), float(j)), q = o + k * uFein, e = k - f; float w = exp(-dot(e, e) * 0.40) / (0.02 + abs(weit(q) - z0) / z0); s += texture2D(tLuft, q) * w; g += w; }
        gl_FragColor = s / g; }` }));
  }
  // Geländehöhe in 2er-Schritten, zweimal über gut 20 Einheiten gemittelt
  senken(w) {
    const key = (w.version || 0) + w.saat * 1000 + (w.land ? 0.5 : 0); if (this.senkeVon === key) return; this.senkeVon = key; const n = 100, a = new Float32Array(n * n), b = new Float32Array(n * n), r = 5;
    for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) a[j * n + i] = Math.max(0, Math.min(14, w.h(i * 2 - 99, j * 2 - 99)));
    for (let k = 0; k < 2; k++) { for (const [von, nach, di, dj] of [[a, b, 1, 0], [b, a, 0, 1]]) for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { let s = 0; for (let q = -r; q <= r; q++) s += von[clamp(j + q * dj, 0, n - 1) * n + clamp(i + q * di, 0, n - 1)]; nach[j * n + i] = s / (2 * r + 1); } }
    const d = new Uint16Array(n * n); for (let i = 0; i < d.length; i++) d[i] = THREE.DataUtils.toHalfFloat(a[i]); const t = new THREE.DataTexture(d, n, n, THREE.RedFormat, THREE.HalfFloatType); t.magFilter = t.minFilter = THREE.LinearFilter; t.needsUpdate = true; if (this.senke) this.senke.dispose(); this.senke = this.u.uSenke.value = t;
  }
  setSize(b, h) { this.b = Math.max(2, Math.round(b * this.teil)); this.h = Math.max(2, Math.round(h * this.teil)); this.ziel.setSize(this.b, this.h); this.u.uFein.value.set(1 / this.b, 1 / this.h); }
  render(r, schreib, lies) {
    // Die Tiefe liegt im Puffer, den der Durchgang davor gelesen hat
    const u = this.u, k = this.kamera, t = schreib.depthTexture; if (!t) return; u.tTiefe.value = t; u.uPi.value.copy(k.projectionMatrixInverse); u.uKw.value.copy(k.matrixWorld); u.uAuge.value.setFromMatrixPosition(k.matrixWorld);
    const s = this.sv ||= new V3(); s.copy(U.uSonne.value).multiplyScalar(5000).add(u.uAuge.value).project(k); const vorn = s.z < 1 && s.z > -1, x = (s.x + 1) / 2, y = (s.y + 1) / 2, weg = Math.max(0, -x, x - 1, -y, y - 1); u.uSonneB.value.set(x, y, vorn ? Math.max(0, 1 - weg * 1.6) : 0, 0);
    u.uTagL.value = smoothstep(U.uSonne.value.y, -0.1, 0.16) * (1 - 0.5 * U.uNass.value);
    r.setRenderTarget(this.ziel); this.luft.render(r); u.tLuft.value = this.ziel.texture; const a = r.autoClear; r.autoClear = false; r.setRenderTarget(this.renderToScreen ? null : lies); this.misch.render(r); r.autoClear = a;
  }
}

// ---------- Die einzelnen Bilder ----------
const BAU = {
  // Kuppel über der Kamera, hinter allem
  nordlicht() {
    const m = new THREE.Mesh(new THREE.SphereGeometry(1, 48, 30, 0, 6.2832, 0, 2.1), new THREE.ShaderMaterial({ uniforms: { uZeit: U.uZeit, ...N, uA: { value: 0 }, uKimm: { value: 0 } }, side: THREE.BackSide, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, vertexShader: KUPPEL_V, fragmentShader: `varying vec3 vR; uniform float uZeit, uA, uKimm; ${NORDLICHT} void main(){ vec3 d = normalize(vR); d.y += uKimm; gl_FragColor = vec4(nordlicht(normalize(d), ${SCHRITTE.toFixed(1)}) * uA, 1.0); ${ENDE} }` }));
    m.renderOrder = -9; return m;
  },
  // Aus dem All: Bänder als Oval um beide Pole und einige Bögen über der Gegend, in der man gerade ist
  oval() {
    const p = [], a = [], idx = []; const band = (i0, n, f, flach) => { for (let i = 0; i <= n; i++) for (let j = 0; j <= 5; j++) { const [la, lo, art] = f(i / n); p.push(la, lo, j / 5); a.push(art + (flach ? 2 : 0), i0); } const o = p.length / 3 - (n + 1) * 6; for (let i = 0; i < n; i++) for (let j = 0; j < 5; j++) { const k = o + i * 6 + j; idx.push(k, k + 1, k + 6, k + 1, k + 7, k + 6); } };
    [[1.17, 1], [1.13, 2], [1.20, 3], [-1.18, 4], [-1.14, 5]].forEach(([la, i]) => { for (const f of [1, 0]) band(i, 420, (t) => [la, t * 6.28318, 0], f); }); for (let i = 0; i < 5; i++) for (const f of [1, 0]) band(7 + i, 200, (t) => [0.08 + i * 0.07, (t - 0.5) * 1.25, 1], f);
    const g = new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute(p, 3)).setAttribute('aArt', new THREE.Float32BufferAttribute(a, 2)); g.setIndex(idx);
    const m = new THREE.Mesh(g, new THREE.ShaderMaterial({ uniforms: { uZeit: U.uZeit, uSonne: U.uSonne, uRausch: N.uRausch, uNordF: N.uNordF, uA: { value: 0 }, uErdInv: { value: ERDMATRIX_INV }, uMitte: { value: new THREE.Vector2() } }, transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending,
      vertexShader: `attribute vec2 aArt; uniform mat3 uErdInv; uniform vec3 uSonne; uniform vec2 uMitte; uniform float uZeit; uniform sampler2D uRausch; varying float vH, vX, vN, vB, vE, vF;
        void main(){ float la = position.x, lo = position.y, s = aArt.y, nah = mod(aArt.x, 2.0); vF = step(1.5, aArt.x); vec2 w = textureLod(uRausch, vec2(lo * 0.1592 + s * 0.37 + uZeit * 0.0010, s * 0.23 + uZeit * 0.0017), 0.0).rg - 0.5; vec2 w2 = textureLod(uRausch, vec2(lo * 0.6366 + s * 0.11 - uZeit * 0.003, s * 0.51), 0.0).rg - 0.5;
          la += w.x * 0.17 + w2.x * 0.045; la += vF * (position.z - 0.5) * 0.16; if (nah > 0.5) { la += uMitte.x; lo += uMitte.y; } vX = position.y * 0.159155; vE = nah > 0.5 ? smoothstep(0.62, 0.30, abs(position.y)) : 1.0;
          vec3 n = uErdInv * vec3(cos(la) * cos(lo), cos(la) * sin(lo), sin(la)); vH = position.z; vB = s; vN = smoothstep(0.12, -0.16, dot(n, uSonne)); vec4 v = modelViewMatrix * vec4(n * (${R}.0 + 34.0 + position.z * 120.0 * (1.0 - vF)), 1.0); gl_Position = projectionMatrix * v; }`,
      fragmentShader: `uniform float uA, uZeit, uNordF; uniform sampler2D uRausch; varying float vH, vX, vN, vB, vE, vF; void main(){ vec4 s = texture2D(uRausch, vec2(vX * 21.0 + uZeit * 0.006, vB * 0.31 + uZeit * 0.002)); float str = 0.35 + 1.7 * s.b * s.b, da = smoothstep(0.34, 0.64, texture2D(uRausch, vec2(vX * 2.0 + vB * 0.2, vB * 0.21 + uZeit * 0.003)).a), v = vH / (0.45 + 0.9 * s.a);
        vec3 c = mix(vec3(0.10, 1.0, 0.42), vec3(0.6, 0.2, 1.0), uNordF) * smoothstep(0.0, 0.06, v) * exp(-v * 4.0) + vec3(0.85, 0.10, 0.38) * smoothstep(0.12, 0.5, v) * exp(-v * 2.4) * 0.5; if (vF > 0.5) { float y = vH * 2.0 - 1.0, w = texture2D(uRausch, vec2(vX * 5.0 + y * 0.05, y * 0.11 + vB * 0.27 + uZeit * 0.002)).a; gl_FragColor = vec4(mix(vec3(0.03, 0.42, 0.17), vec3(0.22, 0.08, 0.42), uNordF) * exp(-y * y * 6.0) * smoothstep(1.0, 0.8, abs(y)) * w * w * (0.35 + da) * uA * vN * vE * 1.1, 1.0); } else gl_FragColor = vec4(c * str * da * uA * vN * vE * smoothstep(1.0, 0.7, vH) * 0.9, 1.0); ${ENDE} }` }));
    m.position.y = -R; m.renderOrder = 7; m.frustumCulled = false; return m;
  },
  // Kern mit Hülle, gerader blauer Gasschweif, breiter gebogener Staubschweif
  komet() {
    const m = tafel(1, 1, /* glsl */`uniform float uA, uZeit; uniform sampler2D uRausch; ${RAUSCHEN}
      void main(){ vec2 q = vec2(vQ.x, (vQ.y + 0.80) * 1.0); float y = max(q.y, 0.0), r = length(vec2(q.x, q.y) * vec2(1.0, 1.0));
        float kopf = 0.00030 / (r * r + 0.00005) * exp(-r * 30.0), huelle = exp(-r * 34.0) * 0.42;
        // Gasschweif: Fäden, die nach außen strömen
        float b = 0.012 + y * 0.055, x = q.x / b, fa = texture2D(uRausch, vec2(x * 0.055 + 0.3, y * 0.16 - uZeit * 0.012)).b * 0.7 + texture2D(uRausch, vec2(x * 0.13, y * 0.35 - uZeit * 0.02)).a * 0.6; float gas = exp(-x * x * 1.4) * smoothstep(0.0, 0.03, q.y) * exp(-y * 1.55) * (0.18 + 1.25 * fa * fa);
        // Staubschweif: zurückgeblieben, deshalb gebogen
        float xm = -0.30 * y * y - 0.035 * y, bs = 0.016 + y * 0.16, xs = (q.x - xm) / bs, st = exp(-xs * xs * (xs < 0.0 ? 1.0 : 2.6)) * smoothstep(0.0, 0.04, q.y) * exp(-y * 1.75) * (0.75 + 0.35 * sin(xs * 4.0 + y * 3.0) * smoothstep(0.2, 0.9, y));
        vec3 c = vec3(0.85, 0.95, 1.0) * kopf * 1.6 + vec3(0.35, 0.85, 0.75) * huelle + vec3(0.22, 0.48, 1.0) * gas * 0.62 + vec3(1.0, 0.86, 0.62) * st * 0.50; float rand = smoothstep(1.0, 0.8, abs(vQ.x)) * smoothstep(1.0, 0.75, vQ.y) * smoothstep(-1.0, -0.96, vQ.y);
        gl_FragColor = vec4(c * uA * rand, 1.0); }`, { uA: { value: 0 }, uZeit: U.uZeit, uRausch: N.uRausch });
    m.renderOrder = -7; return m;
  },
  // Vollmond, über den der Erdschatten zieht
  blutmond() {
    const m = tafel(1, 1, /* glsl */`uniform float uA, uT, uZeit; ${RAUSCHEN}
      void main(){ vec2 q = vQ * 1.9; float r = length(q), k = smoothstep(1.0, 0.985, r); vec3 n = vec3(q, sqrt(max(0.0, 1.0 - r * r)));
        vec3 p = n * 1.7 + vec3(3.1, 1.7, 0.4); float meere = smoothstep(0.44, 0.62, f3(p) * 0.75 + f3(p * 2.1 + 4.0) * 0.3), fein = f3(n * 9.0 + 2.0), kr = 0.0;
        // Strahlenkrater
        for (int i = 0; i < 7; i++) { float a = float(i) * 2.4; vec3 o = normalize(vec3(sin(a * 1.7) * 0.75, cos(a * 1.1) * 0.8, 0.75)); float d = distance(n, o), w = 0.045 + 0.03 * fract(a * 3.3); kr += smoothstep(w * 1.5, w, d) * 0.10 - smoothstep(w, w * 0.6, d) * 0.12 + exp(-d * 5.5) * 0.16 * (0.5 + 0.5 * sin(atan(n.y - o.y, n.x - o.x) * 17.0 + a)) * step(w, d); }
        float alb = (0.92 - meere * 0.46) * (0.80 + 0.40 * fein) + kr; float rand = mix(0.72, 1.0, pow(n.z, 0.35));
        // Schatten der Erde: 2,6 Mondradien groß, am Rand ein Hauch Blau vom Ozon
        vec2 o = vec2(mix(-3.9, 3.9, uT), mix(0.55, -0.25, uT)); float d = distance(q, o), sch = smoothstep(2.72, 2.48, d), halb = smoothstep(4.6, 2.6, d) * 0.45;
        vec3 hell = vec3(1.0, 0.965, 0.89) * 1.25 * (1.0 - halb), rot = mix(vec3(0.13, 0.010, 0.003), vec3(0.66, 0.135, 0.032), smoothstep(0.7, 2.6, d)) * 1.15 + vec3(0.10, 0.20, 0.30) * smoothstep(2.35, 2.66, d);
        vec3 c = mix(hell, rot, sch) * pow(alb, 1.5) * rand * k, hof = mix(vec3(0.55, 0.62, 0.75), vec3(0.75, 0.18, 0.06), smoothstep(2.9, 1.6, length(o))) * (exp(-(r - 1.0) * 5.0) * 0.12 + exp(-(r - 1.0) * 1.6) * 0.05) * (1.0 - k) * smoothstep(1.9, 1.2, r);
        gl_FragColor = vec4(c * uA + hof * uA, max(k, 0.0) * uA); }`, { uA: { value: 0 }, uT: { value: 0 }, uZeit: U.uZeit }, false);
    m.material.blending = THREE.CustomBlending; m.material.blendSrc = THREE.OneFactor; m.material.blendDst = THREE.OneMinusSrcAlphaFactor; m.renderOrder = -6; return m;
  },
  // 22-Grad-Ring, Nebensonnen mit Schweif, Horizontalkreis, Berührungsbogen und Lichtsäule
  halo() {
    const m = tafel(1, 1, /* glsl */`uniform float uA, uZeit; uniform sampler2D uRausch;
      vec3 prisma(float t){ return vec3(smoothstep(0.0, 0.12, t) * smoothstep(1.25, 0.15, t), smoothstep(0.10, 0.30, t) * smoothstep(1.3, 0.3, t), smoothstep(0.22, 0.5, t) * smoothstep(1.4, 0.4, t)); }
      void main(){ vec2 g = vec2(atan(vQ.x * 0.78), atan(vQ.y * 0.78)) * 57.2958; float r = atan(length(vQ) * 0.78) * 57.2958, w = atan(g.y, g.x);
        float eis = 0.55 + 0.75 * texture2D(uRausch, vQ * 0.23 + vec2(uZeit * 0.002, 0.1)).a, t = (r - 21.6) / 3.4; vec3 c = prisma(t) * (t > 0.0 ? exp(-t * 1.5) : 0.0) * 0.62 * eis * (0.75 + 0.35 * abs(sin(w)));
        c -= vec3(0.020, 0.018, 0.014) * smoothstep(21.8, 19.0, r) * smoothstep(6.0, 14.0, r);
        for (int i = 0; i < 2; i++) { float s = i == 0 ? 1.0 : -1.0, x = g.x * s - 22.2, y = g.y + x * x * 0.004; float f = exp(-y * y * (x > 0.0 ? 1.0 / (1.6 + x * 0.22) : 0.7)), l = x > -0.6 ? exp(-max(x, 0.0) * 0.24) : exp(-pow((x + 0.6) * 1.5, 2.0)); c += prisma((x + 1.2) / 3.2) * exp(-y * y * 0.42) * exp(-pow((x - 0.4) / 1.7, 2.0)) * 2.6 * eis; c += vec3(1.0, 0.97, 0.93) * f * l * smoothstep(0.2, 2.5, x) * 0.65; }
        c += vec3(1.0, 0.98, 0.95) * exp(-g.y * g.y * 2.2) * smoothstep(3.0, 9.0, abs(g.x)) * 0.085 * eis;                                  // Horizontalkreis
        { float bo = 21.9 + g.x * g.x * 0.0125 + pow(abs(g.x), 3.0) * 0.00022, u = (g.y - bo) / 2.0; c += prisma(u) * (u > 0.0 ? exp(-u * 1.4) : 0.0) * exp(-pow(g.x / 11.0, 2.0)) * 1.55 * eis; }   // oberer Berührungsbogen
        c += vec3(1.0, 0.86, 0.66) * exp(-g.x * g.x * 0.9) * exp(-abs(g.y) * 0.16) * 0.22;                                                // Lichtsäule
        gl_FragColor = vec4(max(c, -0.02) * uA * smoothstep(1.0, 0.86, length(vQ)), 1.0); }`, { uA: { value: 0 }, uZeit: U.uZeit, uRausch: N.uRausch });
    m.renderOrder = -5; return m;
  },
  gluehwuermchen() {
    const n = [2600, 1000, 420][SPAR], g = new THREE.BufferGeometry().setAttribute('position', new THREE.BufferAttribute(new Float32Array(n * 3), 3)).setAttribute('aW', new THREE.BufferAttribute(Float32Array.from({ length: n * 4 }, Math.random), 4));
    const m = new THREE.Points(g, new THREE.ShaderMaterial({ uniforms: { uZeit: U.uZeit, uA: { value: 0 }, uPx: { value: 800 } }, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
      vertexShader: `attribute vec4 aW; uniform float uZeit, uPx, uA; varying float vL; void main(){ float t = uZeit; vec3 p = position; vec3 f = vec3(sin(t * (0.35 + aW.x * 0.3) + aW.y * 40.0), sin(t * (0.6 + aW.z * 0.5) + aW.x * 40.0), cos(t * (0.3 + aW.w * 0.35) + aW.z * 40.0)); p += f * vec3(0.9, 0.28, 0.9) + vec3(sin(t * 1.7 + aW.w * 30.0), 0.0, cos(t * 1.4 + aW.y * 30.0)) * 0.22;
        float ph = fract(t * (0.16 + aW.w * 0.14) + aW.z * 7.0 + position.x * 0.02); vL = smoothstep(0.0, 0.08, ph) * smoothstep(0.46, 0.16, ph) * step(aW.x, uA * 1.05); if (aW.y > 0.8) vL *= 0.35 + 0.65 * step(0.5, fract(t * 3.0 + aW.x * 5.0)); vec4 v = modelViewMatrix * vec4(p, 1.0); gl_Position = projectionMatrix * v; gl_PointSize = vL > 0.001 ? clamp(0.36 * uPx / -v.z, 3.5, 60.0) : 0.0; }`,
      fragmentShader: `varying float vL; void main(){ float d = length(gl_PointCoord - 0.5) * 2.0; if (d > 1.0) discard; float k = smoothstep(0.24, 0.0, d), h = pow(1.0 - d, 2.6); gl_FragColor = vec4((vec3(1.9, 2.3, 0.75) * k * 1.8 + vec3(0.55, 0.85, 0.10) * h * 0.55) * vL, 1.0); ${ENDE} }` }));
    m.frustumCulled = false; m.renderOrder = 8; return m;
  },
  // Schlanker Schlauch, innen hohl, unten ein Kranz aus Gischt, oben in der Wolke verwurzelt
  wasserhose() {
    const u = { uZeit: U.uZeit, uA: { value: 0 }, uTag: { value: 1 }, uFern: { value: 0 } }, g = new THREE.CylinderGeometry(1, 1, 1, 40, 80, true).translate(0, 0.5, 0), gr = new THREE.Group(); gr.userData.u = u;
    for (const [k, a] of [[1, 0.85], [0.55, 0.75], [1.7, 0.22]]) { const m = new THREE.Mesh(g, new THREE.ShaderMaterial({ uniforms: { ...u, uK: { value: k }, uF: { value: a } }, transparent: true, depthWrite: false, side: THREE.DoubleSide,
      vertexShader: `uniform float uZeit, uK, uA; varying vec2 vU; varying float vR; void main(){ float h = position.y, r = (0.95 + 0.45 * exp(-h * 12.0) + pow(h, 4.0) * 9.0 + 0.12 * sin(h * 26.0 - uZeit * 6.0)) * uK; vec3 p = vec3(position.x * r, h * 46.0, position.z * r); float s = h * (1.0 - h * 0.35); p.x += (sin(h * 3.0 + uZeit * 0.5) * 3.4 + 5.0 * h) * s; p.z += cos(h * 2.6 + uZeit * 0.42) * 3.0 * s; p.y = mix(46.0, p.y, smoothstep(0.0, 1.0, uA * 1.25 - (1.0 - h) * 0.25)); vU = uv; vec4 m = modelViewMatrix * vec4(p, 1.0); vR = abs(dot(normalize(normalMatrix * vec3(position.x, 0.0, position.z)), normalize(-m.xyz))); gl_Position = projectionMatrix * m; }`,
      fragmentShader: `uniform float uZeit, uA, uTag, uF, uK; varying vec2 vU; varying float vR; ${RAUSCHEN} void main(){ float w = vU.x * 6.2832 + uZeit * 4.0 / uK + vU.y * 7.0; vec3 q = vec3(cos(w) * 1.3, vU.y * 11.0 - uZeit * 1.6, sin(w) * 1.3); float f = f3(q) * 0.6 + f3(q * 2.6) * 0.4, wand = mix(0.55, 1.0, pow(max(0.0, 1.0 - vR), 1.5)) * smoothstep(0.0, 0.30, vR), a = (0.42 + 0.58 * smoothstep(0.30, 0.62, f)) * wand * uF * uA * smoothstep(1.0, 0.84, vU.y); vec3 c = mix(vec3(0.085, 0.115, 0.14), vec3(0.46, 0.54, 0.59), clamp((f - 0.28) * 1.9, 0.0, 1.0)) * (0.07 + 0.93 * uTag) * mix(1.25, 0.55, smoothstep(0.0, 0.9, vU.y)); gl_FragColor = vec4(c, a);
        #include <colorspace_fragment>
      }` })); m.renderOrder = 7; m.frustumCulled = false; gr.add(m); }
    return gr;
  },
  // Die Fontäne: aufsteigende Wasserfäden, die sich oben auflösen
  strahl() {
    const u = { uZeit: U.uZeit, uA: { value: 0 }, uTag: { value: 1 }, uH: { value: 12 }, uRausch: N.uRausch }, g = new THREE.CylinderGeometry(1, 1, 1, 28, 40, true).translate(0, 0.5, 0), gr = new THREE.Group(); gr.userData.u = u;
    for (const [k, a] of [[0.45, 1], [1, 0.8], [1.9, 0.4]]) { const m = new THREE.Mesh(g, new THREE.ShaderMaterial({ uniforms: { ...u, uK: { value: k }, uF: { value: a } }, transparent: true, depthWrite: false, side: THREE.DoubleSide,
      vertexShader: 'uniform float uZeit, uK, uH; varying vec2 vU; varying float vR; void main(){ float h = position.y, r = (0.20 + 0.75 * pow(h, 1.5) + 0.07 * sin(h * 17.0 - uZeit * 13.0)) * uK; vec3 p = vec3(position.x * r + h * h * 0.9 + sin(h * 5.0 - uZeit * 3.0) * 0.16 * h, h * uH * mix(1.0, 0.82, step(1.5, uK)), position.z * r + cos(h * 4.0 - uZeit * 2.6) * 0.16 * h); vU = uv; vec4 m = modelViewMatrix * vec4(p, 1.0); vR = abs(dot(normalize(normalMatrix * vec3(position.x, 0.0, position.z)), normalize(-m.xyz))); gl_Position = projectionMatrix * m; }',
      fragmentShader: `uniform float uZeit, uA, uTag, uF, uK; uniform sampler2D uRausch; varying vec2 vU; varying float vR; void main(){ float y = vU.y, f = texture2D(uRausch, vec2(vU.x + uK * 0.3, y * 0.34 - uZeit * 0.85)).b * 0.55 + texture2D(uRausch, vec2(vU.x * 2.0 + uK, y * 0.6 - uZeit * 1.25)).a * 0.6, rand = smoothstep(0.0, 0.55, vR), a = smoothstep(0.30 + y * 0.28, 0.62 + y * 0.25, f) * rand * uF * smoothstep(0.0, 0.25, uA) * pow(max(0.0, 1.0 - y), 0.55) * smoothstep(0.0, 0.03, y); vec3 c = mix(vec3(0.62, 0.74, 0.82), vec3(1.12, 1.14, 1.15), clamp(f * 1.5 - 0.15, 0.0, 1.0)) * (0.06 + 0.94 * uTag); gl_FragColor = vec4(c, a);
        #include <colorspace_fragment>
      }` })); m.renderOrder = 7; gr.add(m); }
    return gr;
  },
  kugelblitz() {
    const m = tafel(1, 1, /* glsl */`uniform float uA, uZeit; ${RAUSCHEN}
      void main(){ float r = length(vQ), w = atan(vQ.y, vQ.x), k = 0.0; vec2 q = vQ * 3.0; float t = floor(uZeit * 14.0);
        for (int i = 0; i < 4; i++) { float a = h21(vec2(float(i), t)) * 6.28, s = a + (f2(vec2(r * 7.0 + float(i) * 5.0, uZeit * 6.0)) - 0.5) * 2.4 * r, d = abs(atan(sin(w - s), cos(w - s))) * r; k += 0.006 / (d + 0.006) * smoothstep(0.66, 0.20, r); }
        float kern = exp(-r * r * 55.0), haut = exp(-pow((r - 0.22 - 0.03 * n2(vec2(w * 2.0, uZeit * 5.0))) * 22.0, 2.0)), hof = pow(max(1.0 - r, 0.0), 3.0); vec3 c = vec3(4.5, 4.8, 6.0) * kern + vec3(1.0, 1.7, 3.4) * haut * 0.8 + vec3(0.65, 0.9, 2.2) * k * 0.55 + vec3(0.16, 0.26, 0.75) * hof * 0.8; gl_FragColor = vec4(c * uA * smoothstep(1.0, 0.8, r) * (0.8 + 0.2 * n2(vec2(uZeit * 23.0, 1.0))), 1.0); }`, { uA: { value: 0 }, uZeit: U.uZeit });
    m.renderOrder = 9; return m;
  },
  // Sinterbecken: Das Wasser ist am heißesten in der Mitte, die Farben am Rand sind Bakterien
  therme() {
    const c = document.createElement('canvas'); c.width = c.height = 256; const k = c.getContext('2d', { willReadFrequently: true }), g = k.createRadialGradient(128, 128, 4, 128, 128, 126); for (const [s, f] of [[0, '#0b3550'], [0.16, '#12688a'], [0.34, '#2fa6b4'], [0.44, '#86c79b'], [0.50, '#d9bd4c'], [0.57, '#c9782a'], [0.66, '#9a5a35'], [0.76, '#b9a892'], [0.9, '#8f8371'], [1, '#6e6554']]) g.addColorStop(s, f); k.fillStyle = g; k.fillRect(0, 0, 256, 256);
    const b = k.getImageData(0, 0, 256, 256), d = b.data, o = d.slice(), r = Array.from({ length: 9 }, () => z(0, 6.3)); for (let y = 0; y < 256; y++) for (let x = 0; x < 256; x++) { const w = Math.atan2(y - 128, x - 128), l = Math.hypot(x - 128, y - 128), v = 1 + 0.06 * Math.sin(w * 3 + r[0]) + 0.05 * Math.sin(w * 7 + r[1]) + 0.03 * Math.sin(w * 13 + r[2] + l * 0.06) + 0.02 * Math.sin(w * 29 + r[3]), q = Math.min(125, l * v), j = ((128 + Math.sin(w) * q) | 0) * 256 + ((128 + Math.cos(w) * q) | 0), n = l > 58 ? z(0.82, 1.14) : 1; for (let i = 0; i < 3; i++) d[(y * 256 + x) * 4 + i] = o[j * 4 + i] * n; d[(y * 256 + x) * 4 + 3] = 255 * (1 - smoothstep(l * v + z(-5, 5), 88, 122)); } k.putImageData(b, 0, 0);
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; const ra = document.createElement('canvas'); ra.width = ra.height = 64; { const q = ra.getContext('2d'), h = q.createRadialGradient(32, 32, 2, 32, 32, 32); h.addColorStop(0, '#0f0f0f'); h.addColorStop(0.46, '#1c1c1c'); h.addColorStop(0.56, '#a0a0a0'); h.addColorStop(1, '#f0f0f0'); q.fillStyle = h; q.fillRect(0, 0, 64, 64); }
    const gr = new THREE.Group(), mat = new THREE.MeshStandardMaterial({ map: t, transparent: true, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2, roughnessMap: new THREE.CanvasTexture(ra), roughness: 1, metalness: 0 }); for (let i = 0; i < 4; i++) { const m = new THREE.Mesh(new THREE.RingGeometry(0.01, 3.7, 48, 14).rotateX(-Math.PI / 2), mat); m.receiveShadow = true; m.visible = false; m.renderOrder = -3; gr.add(m); } return gr;
  },
  fische() {
    const g = new THREE.SphereGeometry(0.5, 30, 16).rotateZ(Math.PI / 2).scale(1, 0.42, 0.22), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i); if (x < -0.12) { const t = (-x - 0.12) / 0.38; p.setY(i, p.getY(i) * (1 - t * 0.55) + Math.sign(p.getY(i)) * Math.max(0, t - 0.6) * 0.5); p.setX(i, x - Math.max(0, t - 0.5) * 0.45); p.setZ(i, p.getZ(i) * (1 - t * 0.8)); } } g.computeVertexNormals();
    const f = new Float32Array(p.count * 3); for (let i = 0; i < p.count; i++) { const y = p.getY(i) / 0.21, x = p.getX(i), k = lerp(0.62, 0.07, smoothstep(y, -0.15, 0.45)) * (1 + 0.5 * Math.sin(x * 46) * smoothstep(y, 0.0, 0.5)) * (x > 0.40 ? 0.6 : 1); f.set([k * 0.86, k, k * 1.12], i * 3); } g.setAttribute('color', new THREE.BufferAttribute(f, 3));
    const m = new THREE.InstancedMesh(g, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.34, metalness: 0.2 }), 90); m.frustumCulled = false; m.castShadow = true; m.count = 0; return m;
  },
};
// Stundenwinkel der Sonne, zu denen man ein Schauspiel am besten sieht (0 = Mittag, 1,67 = Untergang, 4,61 = Aufgang)
const NACHT = [[1.95, 4.28]], STUNDE = { nordlicht: NACHT, sonnensturm: NACHT, blutmond: NACHT, meeresleuchten: NACHT, gluehwuermchen: [[1.84, 4.28]], komet: [[1.86, 4.2]], halo: [[1.45, 1.53]], nebel: [[1.16, 1.40], [4.88, 5.14]], sternschnuppen: NACHT, regenbogen: [[0.85, 1.42], [4.92, 5.45]], finsternis: [[1.40, 1.52]] };
const HIMMEL = new Set(['sonnensturm', 'sternschnuppen', 'regenbogen', 'finsternis']);      // Taten am Himmel, die keine Naturschauspiele sind

export class Phaenomene {
  constructor(szene, fx, gewalten) { this.szene = szene; this.fx = fx; this.g = gewalten; this.da = {}; this.klangUhr = 0; this.fisch = []; this.schwimmUhr = 0; this.gruen = new THREE.Color(0.10, 0.55, 0.28); this.rot = new THREE.Color(0.75, 0.16, 0.06); this.staubF = new THREE.Color(1.0, 0.62, 0.34); this.hl = new THREE.Color(0x9fb4d8); }
  verbinde(renderer, komposition, kamera) { this.renderer = renderer; this.komposition = komposition; this.kamera = kamera; this.luft = new DickeLuft(kamera); komposition.insertPass(this.luft, 2); this.hl0 = this.szene.children.find((o) => o.isHemisphereLight); }

  // Ein Bild holen: beim ersten Mal bauen und im Hintergrund übersetzen. null, solange es noch nicht fertig ist
  get namen() { return Object.keys(BAU); }
  hole(name) {
    const d = this.da[name]; if (d) return d.fertig ? d.o : null;
    if (!this.rausch) { this.rausch = true; N.uRausch.value = rauschBild(); }
    const o = BAU[name](); o.visible = false; o.traverse((q) => { q.frustumCulled = false; }); this.szene.add(o); const e = this.da[name] = { o, fertig: !this.renderer }; if (!this.renderer) return o;
    this._warm(o, () => { e.fertig = true; }); return null;
  }
  // waermer(o, fertig, vollbild): der gemeinsame Vorwärmer (ui/vorwaermen.js), von haupt.js gesetzt
  _warm(o, fertig, vollbild = false) {
    if (this.waermer) return this.waermer(o, fertig, vollbild);
    // In denselben Puffer übersetzen, in den später gezeichnet wird, sonst entstünde beim ersten Bild doch ein zweites Programm
    const r = this.renderer, alt = r.getRenderTarget(); o.visible = true; r.setRenderTarget(this.komposition.readBuffer); const p = r.compileAsync(o, this.kamera, this.szene); r.setRenderTarget(alt); o.visible = false;
    p.then(fertig, fertig);
  }
  luftAn() { const l = this.luft; if (!l) return false; if (l.bereit) return true; if (l.warm) return false; l.warm = true; if (!this.rausch) { this.rausch = true; N.uRausch.value = rauschBild(); } let n = 2; for (const q of [l.luft, l.misch]) this._warm(q._mesh, () => { q._mesh.visible = true; if (!--n) l.bereit = true; }, true); return false; }

  // Was Gott gerade ausgelöst hat, soll er auch sehen
  blickfang(typ, blick) {
    if (this.g.wille?.blickfang(typ, blick)) return;
    const sim = this.fx.sim, w = sim.welt, b = HIMMELSBLICK[typ], o = blick.ort, e = sim.effekte.findLast((q) => q.typ === typ); if (!e || !(STUNDE[typ] || b || typ === 'schnee' || typ === 'sandsturm' || e.r)) return; if (!e.r && !HIMMEL.has(typ) && !PHAEN.has(typ) || blick.dist > 900 && (typ === 'nordlicht' || typ === 'sonnensturm')) return;      // Aus dem All sieht man das Oval um die Pole
    const nah = !o.fern && blick.dist < 75 && Math.hypot(o.x, o.z) < 85; const v0 = sim.voelker.reduce((a, v) => (v.pop > (a?.pop || 0) ? v : a), null); let x = nah ? o.x : v0?.x ?? 4, q = nah ? o.z : v0?.z ?? 12, mehr = { neigung: 0.3 }, d = clamp(blick.dist, 26, 70); if (nah && blick.folge !== null) mehr.folge = blick.folge;
    // Den Strand suchen, von dem aus nichts den Blick übers Wasser in diese Richtung (a, c) versperrt
    const ufer = (a, c, weg) => { let best = [a * 60, c * 60], bw = 1e9; const l = Math.hypot(a, c); a /= l; c /= l; for (let s = -56; s <= 56; s += 4) for (let r = 84; r > -60; r -= 2) { const px = a * r - c * s, pz = c * r + a * s; if (w.h(px, pz) < w.meer - 0.2) continue; let wert = Math.abs(s) * 0.03; for (let k = -weg; k < 14; k += 2) wert += Math.max(0, w.h(px + a * k, pz + c * k) - 1.6); if (r < 76 && wert < bw) { bw = wert; best = [px + a * 9, pz + c * 9]; } break; } return best; };
    // Regenbogen: mit der Sonne im Rücken. Finsternis: der Sonne entgegen, dorthin, wo sie gleich steht. Sternschnuppen: hinauf in die Nacht
    if (typ === 'regenbogen' || typ === 'finsternis') { const s = this.sonneBei(typ), v = typ === 'regenbogen' ? -1 : 1; mehr = { neigung: typ === 'regenbogen' ? 0.1 : 0.05, winkel: Math.atan2(v * s.x, -v * s.z) }; if (typ === 'finsternis' || !nah) [x, q] = ufer(v * s.x, v * s.z, 22); d = typ === 'regenbogen' ? 38 : 26; }
    else if (typ === 'sternschnuppen') { mehr = { neigung: 0.05 }; if (!nah) { [x, q] = ufer(0, -1, 22); mehr.winkel = 0; } d = clamp(blick.dist, 22, 34); }
    else if (b) { mehr = { neigung: 0.1, winkel: Math.atan2(b[0], -b[1]) }; if (!nah) { [x, q] = ufer(b[0], b[1], 22); d = 30; mehr.neigung = 0.13; } }
    else if (typ === 'sonnensturm') { mehr = { neigung: 0.1, winkel: 0.1 }; if (!nah) { [x, q] = ufer(0, -1, 22); d = 30; } }
    else if (typ === 'meeresleuchten') { let best = 1e9; for (let i = -80; i <= 80; i += 4) for (let j = -80; j <= 80; j += 4) { const h = w.h(i, j), s = Math.abs(h + 0.3) * 18 + Math.hypot(i - o.x, j - o.z); if (Math.abs(h + 0.3) < 0.8 && s < best) { best = s; x = i; q = j; } } d = 40; mehr.neigung = 0.42; }
    else if (typ === 'sandsturm') { mehr = { neigung: 0.16, winkel: Math.atan2(-e.dx, e.dz) }; d = 80; } else if (typ === 'nebel') { mehr = { neigung: 0.17, winkel: U.uSonne.value.y > 0.24 ? -1.47 : 1.47 }; d = 62; } else if (typ === 'gluehwuermchen') { d = 24; mehr.neigung = 0.26; } else if (typ === 'schnee') { if (nah) return; d = 70; mehr.neigung = 0.4; }
    else if (e.r) { x = e.x; q = e.z; d = { wasserhose: 74, mahlstrom: 46, geysir: 38, kugelblitz: 13 }[typ]; if (typ === 'kugelblitz') this.folgt = { blick, e }; mehr = { neigung: { wasserhose: 0.12, mahlstrom: 0.62, geysir: 0.24, kugelblitz: 0.5 }[typ] }; }
    const f = mehr.folge; blick.folge = null; blick.zu(x, q, d, 3, mehr); if (f !== undefined && (b || typ === 'schnee')) blick.flug.ende = () => { blick.folge = f; };
  }

  // Wo die Sonne steht, sobald das Licht sein Fenster für dieses Schauspiel erreicht hat
  sonneBei(typ) {
    const K = Math.PI * 2, rund = (a) => ((a % K) + K) % K, auf = this.erde?.lauf ?? 0.9; let lauf = auf, vor = 1e9; if (!STUNDE[typ].some(([a, b]) => rund(auf - a) <= b - a)) for (const [a] of STUNDE[typ]) if (rund(a - auf) < vor) { vor = rund(a - auf); lauf = a + 0.03; }
    const l = mitte.laenge - lauf, d = 0.2; return (this.s3 ||= new V3()).set(Math.cos(d) * Math.cos(l), Math.cos(d) * Math.sin(l), Math.sin(d)).applyMatrix3(ERDMATRIX_INV).normalize();
  }

  // ---------- Klang ----------
  start(s) {
    const fx = this.fx, t = fx.ton, y = fx.boden(s.x, s.z), fern = (w) => Math.exp(-Math.hypot(fx.auge.x - s.x, fx.auge.y - y, fx.auge.z - s.z) / w); this.klangUhr = 0;
    switch (s.typ) {
      case 'nordlicht': case 'komet': t.akkord(); break; case 'halo': case 'gluehwuermchen': t.glocke(); break; case 'meeresleuchten': t.welleKlein(); t.glocke(); break; case 'blutmond': t.tief(); break; case 'nebel': t._ton(92, 5, 0.22, { typ: 'sawtooth', nach: 88, anstieg: 0.6, hall: 0.9 }); break; case 'schnee': t.glocke(); break;
      case 'geysir': fx.beben = Math.max(fx.beben, 0.8); t._krach(t.braun, 3.2, 1.2, 'lowpass', 90, 500, { anstieg: 2.2, hall: 0.3 }); break;
      case 'sandsturm': t.sturm(26); break; case 'wasserhose': t.sturm(14); t.welleKlein(); break; case 'mahlstrom': t._krach(t.braun, 15, 1.2, 'lowpass', 140, 420, { anstieg: 5, hall: 0.3 }); t.tief(); break;
      case 'kugelblitz': this.summen(1.5); break;
      case 'kugelknall': { const l = Math.max(0.12, fern(50)); t.donner(0.7 * l); fx.ausbruch(s.x, y + 1.2, s.z, 160, [0.7, 0.85, 1], 11, 0.4, 1.1, 8); fx.staub(s.x, y, s.z, 10, [0.16, 0.15, 0.14], 2, 1.6, 2.6, 0.6); fx.blitzLicht = Math.max(fx.blitzLicht, 0.7 * l); fx.blitzQuelle.position.set(s.x, y + 3, s.z); fx.beben = Math.max(fx.beben, 0.5 * fern(30)); break; }
      case 'fischregen': this.fischregen(s, y); t.welleKlein(); for (let i = 0; i < 24; i++) t._krach(t.braun, 0.12, 0.3 * fern(60), 'lowpass', 700, 160, { wann: z(0.6, 4), pan: z(-0.7, 0.7) }); break;
      case 'schneeball': { const dx = s.nx - s.x, dz = s.nz - s.z, l = 0.55 + Math.hypot(dx, dz) * 0.05; for (let i = 0; i < 4; i++) fx.glut.wirf(s.x, y + 0.75, s.z, dx / l, 5.4 * l, dz / l, [0.9, 0.95, 1], 1, 0.2 - i * 0.03, l * 1.15, 11); const yn = fx.boden(s.nx, s.nz); setTimeout(() => fx.staub(s.nx, yn + 0.7, s.nz, 6, [0.94, 0.96, 1], 0.9, 0.35, 0.7, 0.8), l * 1000); const k = fern(22); if (k > 0.1) { t._krach(t.weiss, 0.07, 0.18 * k, 'lowpass', 900, 300, { wann: l }); if (Math.random() < 0.3) t.menge('jubel', 0.25 * k); } break; }
    }
  }
  summen(l) { const t = this.fx.ton; for (const f of [118, 121, 236, 355]) t._ton(f, 1.9, 0.09 * l, { typ: 'sawtooth', nach: f * z(0.96, 1.06), anstieg: 0.4, hall: 0.15 }); t._krach(t.weiss, 1.9, 0.05 * l, 'bandpass', 3800, 4600, { anstieg: 0.5, q: 5 }); }
  // Was anhält, klingt auch weiter
  klang(dt, sim) {
    if ((this.klangUhr -= dt) > 0 || !this.fx.laeuft) return; this.klangUhr = 3.2; const t = this.fx.ton, o = this.fx.auge; if (!t.c || !t.an) return;
    if (N.uNord.value > 0.25) { const g = [196, 220, 246.9, 293.7, 329.6, 392]; for (let i = 0; i < 3; i++) t._ton(g[Math.floor(Math.random() * 6)] * (i ? 2 : 1), 6.5, 0.035 * N.uNord.value, { wann: z(0, 2), anstieg: 2.6, nach: 0.1 + g[3] * (i ? 2 : 1), hall: 0.9, pan: z(-0.7, 0.7) }); t._krach(t.weiss, 4, 0.016, 'bandpass', z(5000, 7000), z(6000, 8500), { anstieg: 1.6, q: 9, hall: 0.5, pan: z(-0.8, 0.8) }); }
    if (N.uLeuchten.value > 0.3) t._ton(z(1400, 2400), 1.8, 0.018, { wann: z(0, 2), anstieg: 0.01, hall: 0.9, pan: z(-0.8, 0.8) });
    for (const e of sim.effekte) if (e.typ === 'kugelblitz') { this.klangUhr = 1.6; this.summen(1.4 * Math.exp(-Math.hypot(o.x - e.x, o.z - e.z) / 26)); } else if (e.typ === 'geysir' && e.druck > 0.4) t._krach(t.weiss, 3.4, 0.5 * Math.exp(-Math.hypot(o.x - e.x, o.y, o.z - e.z) / 60), 'bandpass', 700, 2600, { anstieg: 0.5, q: 0.5, hall: 0.3 });
  }
  fischregen(s, y) { this.hole('fische'); for (let i = 0; i < [80, 50, 26][SPAR]; i++) { const a = z(0, 6.3), r = 9 * Math.sqrt(Math.random()); this.fisch.push({ x: s.x + Math.cos(a) * r, z: s.z + Math.sin(a) * r, y: y + z(16, 46), vy: 0, w: z(0, 6.3), k: z(0.7, 1.5), t: 0, zappel: z(2, 5) }); } }

  // ---------- Jedes Bild ----------
  bild(dt, kamera, erde) {
    const fx = this.fx, sim = fx.sim, zeit = U.uZeit.value, p = sim.phaen, hKam = U.uKamHoehe.value, luft = Math.exp(-hKam / 520), nacht = 1 - smoothstep(U.uSonne.value.y, -0.17, 0.02);
    const akt = {}; let wunsch = null;
    this.erde = erde; const weitere = { wasserhose: [], kugelblitz: [], geysir: [] };
    for (const e of sim.effekte) if (PHAEN.has(e.typ) || HIMMEL.has(e.typ)) { if (akt[e.typ] && weitere[e.typ]) { weitere[e.typ].push(e); continue; } akt[e.typ] = e; if (STUNDE[e.typ]) wunsch = { fenster: STUNDE[e.typ], zwang: !e.natur && e.rest > 25 }; }
    // Das Kamerabild weiß, ob Nacht ist. Die Simulation wählt danach, was von selbst auftritt. Ganz ohne Nacht bleibt es beim Tag.
    sim.dunkelheit = erde.modus === 'lauf' ? (U.uSonne.value.y < -0.13 ? 1 : U.uSonne.value.y > 0.05 ? 0 : null) : 0;
    erde.wunsch = wunsch;
    const stark = (e) => { if (!e) return 0; const t = 1 - e.rest / e.dauer; return smoothstep(t, 0, 0.1) * (1 - smoothstep(t, 0.86, 1)); }, sanft = (o, k, ziel, v) => { const d = ziel - o[k]; o[k] = Math.abs(d) < 0.002 ? ziel : o[k] + d * Math.min(1, dt * v); return o[k]; }, w = this.w ||= { nord: 0, komet: 0, mond: 0, halo: 0, meer: 0, wurm: 0, nebel: 0, staub: 0, hose: 0, strudel: 0, kugel: 0 };

    // Nordlicht: Kuppel über der Insel, aus der Höhe Bänder über dem Erdball. uKimm: Diese Erde ist klein, der Horizont liegt merklich unter der Waagerechten
    const nord = sanft(w, 'nord', Math.max(stark(akt.nordlicht), 0.85 * stark(akt.sonnensturm)), 0.55); N.uNord.value = nord * nacht * luft * (1 - 0.7 * U.uNass.value) * (1 - U.uDunkel.value);
    sanft(N.uNordF, 'value', akt.sonnensturm ? 0.45 : 0, 0.5);
    if (nord > 0.004) { const k = this.hole('nordlicht'), o = this.hole('oval'); if (k) { k.visible = N.uNord.value > 0.003; k.material.uniforms.uA.value = 1; k.material.uniforms.uKimm.value = Math.sqrt(2 * Math.max(0, hKam) / R); } if (o) { const a = nord * smoothstep(hKam, 260, 1100); o.visible = a > 0.005; o.material.uniforms.uA.value = a; o.material.uniforms.uMitte.value.set(mitte.breite, mitte.laenge); } }
    else { this.aus('nordlicht'); this.aus('oval'); }
    // Komet, Mond, Nebensonnen hängen fern vor der Kamera
    const amHimmel = (o, b, hoch, gross) => { const r = this.r ||= new V3(); r.set(b[0], 0, b[1]).normalize().multiplyScalar(Math.cos(hoch)).setY(Math.sin(hoch)); o.position.copy(kamera.position).addScaledVector(r, 900); o.scale.setScalar(gross); o.up.set(0, 1, 0); o.lookAt(kamera.position); return r; };
    const kr = p.komet - sim.takt, ko = sanft(w, 'komet', kr > 0 ? smoothstep(kr, 0, 300) : 0, 0.7) * nacht * luft * (1 - 0.8 * U.uNass.value);
    if (ko > 0.004) { const m = this.hole('komet'); if (m) { m.visible = true; const t = clamp(1 - kr / 3400, 0, 1); amHimmel(m, [HIMMELSBLICK.komet[0] + t * 0.35, HIMMELSBLICK.komet[1]], 0.115 + 0.05 * t, 400); m.rotateZ(-0.98); m.material.uniforms.uA.value = ko; } } else this.aus('komet');
    const mo = sanft(w, 'mond', stark(akt.blutmond), 0.8) * luft * Math.max(nacht, 0.0); if (akt.blutmond) this.mondT = 1 - akt.blutmond.rest / akt.blutmond.dauer;
    if (mo > 0.004) { const m = this.hole('blutmond'), t = this.mondT, voll = 1 - smoothstep(Math.abs(t - 0.5), 0.15, 0.34); N.uMondL.value.w = mo; N.uMondF.value.setRGB(lerp(0.9, 0.62, voll), lerp(0.9, 0.075, voll), lerp(0.95, 0.014, voll)).multiplyScalar(lerp(1, 0.5, voll)); this.rotung = voll * mo; if (m) { m.visible = true; const r = amHimmel(m, HIMMELSBLICK.blutmond, 0.135, 150); N.uMondL.value.set(r.x, r.y, r.z, mo); m.material.uniforms.uA.value = mo; m.material.uniforms.uT.value = t; } } else { this.aus('blutmond'); N.uMondL.value.w = 0; this.rotung = 0; }
    const ha = sanft(w, 'halo', stark(akt.halo), 0.7) * luft * smoothstep(U.uSonne.value.y, -0.02, 0.12) * (1 - U.uNass.value);
    if (ha > 0.004) { const m = this.hole('halo'); if (m) { m.visible = true; m.position.copy(kamera.position).addScaledVector(U.uSonne.value, 900); m.scale.setScalar(2 * 900 * 0.78 * 0.74); m.up.set(0, 1, 0); m.lookAt(kamera.position); m.material.uniforms.uA.value = ha; } } else this.aus('halo');

    // Meeresleuchten: Wer schwimmt, zieht eine leuchtende Spur
    const ml = N.uLeuchten.value = sanft(w, 'meer', stark(akt.meeresleuchten), 0.7) * nacht;
    if (ml > 0.02 && (this.schwimmUhr -= dt) < 0) { this.schwimmUhr = 0.06; const l = []; for (const q of sim.wesen) if (!q.tot && sim.welt.h(q.x, q.z) < sim.welt.meer - 0.1) { const a = fx.anteil ?? 1, x = lerp(q.px ?? q.x, q.x, a), k = lerp(q.pz ?? q.z, q.z, a); l.push([x, k, Math.hypot(x - fx.auge.x, k - fx.auge.z), q]); } l.sort((a, b) => a[2] - b[2]); N.uSchwimm.value.forEach((v, i) => { const s = l[i]; if (s) v.set(s[0], s[1], s[2] < 120 ? 0.5 + Math.min(0.8, (s[3].tempo || 0) * 3) : 0); else v.z = 0; }); if (hKam < 60) for (const s of l.slice(0, 26)) if (Math.random() < 0.5) fx.glut.wirf(s[0] + z(-0.3, 0.3), Math.max(0, sim.welt.meer) + kruemmung(s[0], s[1]) + 0.06, s[1] + z(-0.3, 0.3), 0, 0, 0, [0.06, 0.55, 1], 0.5 * ml, z(0.25, 0.6), z(1, 2.4), 0); }

    // Glühwürmchen rund um den Blickpunkt, nur wo etwas wächst
    const gw = sanft(w, 'wurm', stark(akt.gluehwuermchen), 0.5) * nacht;
    if (gw > 0.01 && hKam < 160) { const m = this.hole('gluehwuermchen'); if (m) { m.visible = true; m.material.uniforms.uA.value = gw; m.material.uniforms.uPx.value = fx.glut.u.uPx.value; this.schwaerme(m, kamera, sim); } } else this.aus('gluehwuermchen');

    // Nebel und Staub in einem eigenen Durchgang nach dem Bild
    const ne = sanft(w, 'nebel', sim.nebel || 0, 0.6), sa = akt.sandsturm, st = sanft(w, 'staub', sa ? stark(sa) : 0, 0.9); if (sa) { const t = 1 - (sa.rest - (fx.anteil || 0)) / sa.dauer; this.staubT = t; this.staubR = sa; }
    if (this.luft) { const an = (ne > 0.004 || st > 0.004) && hKam < 1400 && this.luftAn(); this.luft.enabled = an; if (an) { const f = 1 - smoothstep(hKam, 900, 1400); if (ne > 0) this.luft.senken(sim.welt); this.luft.u.uNebel.value = ne * f; this.luft.u.uStaub.value.set(this.staubR?.dx ?? 1, this.staubR?.dz ?? 0, staubfront(this.staubT ?? 0), st * f); } }
    this.imStaub = 0; if (st > 0.02 && this.staubR) { const e = this.staubR, d = staubfront(this.staubT) - (kamera.position.x * e.dx + kamera.position.z * e.dz); this.imStaub = st * smoothstep(d, -4, 14) * (1 - smoothstep(d, 60, 92)) * Math.exp(-hKam / 40); for (let i = 0; i < Math.ceil(dt * 90 * this.imStaub); i++) { const x = kamera.position.x + z(-22, 22), q = kamera.position.z + z(-22, 22); fx.rauch.wirf(x, fx.boden(x, q) + z(0, 5), q, e.dx * z(14, 26), z(-0.5, 1), e.dz * z(14, 26), [0.62, 0.42, 0.25], 0.28, z(0.5, 2), z(0.5, 1.2), 0.3); }
      // vor der Wand tanzen schon die ersten Staubteufel
      const s = staubfront(this.staubT) + 6; for (let i = 0; i < Math.ceil(dt * 70 * st); i++) { const k = z(-70, 70), x = e.dx * s - e.dz * k, q = e.dz * s + e.dx * k; if (Math.hypot(x, q) < 95 && sim.welt.h(x, q) > 0) fx.rauch.wirf(x, fx.boden(x, q) + z(0, 1), q, e.dx * z(4, 9) + z(-2, 2), z(0.5, 3), e.dz * z(4, 9) + z(-2, 2), [0.55, 0.38, 0.24], 0.35, z(1.2, 3), z(1, 2.4), 0.8); } }

    // Schnee: fällt, solange es schneit, und bleibt als Decke liegen
    const decke = p.decke || 0; if (decke > 0.002 || sim.schneit > 0) { U.uEis.value = Math.max(U.uEis.value, (this.decke = lerp(this.decke ?? decke, decke, Math.min(1, dt * 3))) * 0.62); const fall = Math.max((sim.eis - 0.15) * 0.8, (sim.schneit || 0) * 0.9); this.flocken = lerp(this.flocken ?? 0, Math.max(0, fall), Math.min(1, dt * 0.9)); fx.schneeU.uStark.value = this.flocken; fx.schnee.visible = this.flocken > 0.01; } else { this.decke = 0; this.flocken = 0; }

    this.wasser(dt, akt, w, sanft, stark, kamera); this.erdwaerme(dt, akt, sim); this.kugel(dt, akt, w, sanft, stark, kamera, zeit);
    // Das zweite, dritte … Mal dasselbe zugleich: Jedes bekommt ein eigenes Bild
    if (this.neben || weitere.wasserhose.length + weitere.kugelblitz.length + weitere.geysir.length) for (let i = 0, l = this.neben ||= []; i < 3; i++) {
      const e = (t) => { const o = (l[i].hat ||= {}); if (o[t] && !weitere[t].includes(o[t])) o[t] = null; return o[t] ||= weitere[t].find((q) => !l.some((n) => n.hat?.[t] === q)) || null; }; if (!l[i]) { if (i > 0 && !Object.values(weitere).some((q) => q.length > i)) break; l[i] = Object.assign(Object.create(Phaenomene.prototype), { szene: this.szene, fx, g: this.g, da: {}, renderer: this.renderer, komposition: this.komposition, kamera: this.kamera, rausch: true, w: { hose: 0, strudel: 0, kugel: 0 }, wurzel: this }); }
      const n = l[i], a = { wasserhose: e('wasserhose'), kugelblitz: e('kugelblitz') }; n.wasser(dt, a, n.w, sanft, stark, kamera); n.kugel(dt, a, n.w, sanft, stark, kamera, zeit + i * 7); n.strahl(dt, e('geysir'));
    }
    if (this.fisch.length) this.fischeFallen(dt);
    this.klang(dt, sim);
  }
  aus(name) { const d = this.da[name]; if (d) d.o.visible = false; }
  schwaerme(m, kamera, sim) {
    const o = this.wurmOrt, r = this.r2 ||= new V3(); kamera.getWorldDirection(r); const t = Math.min(60, Math.max(0, (kamera.position.y - 1) / Math.max(0.12, -r.y))), x = kamera.position.x + r.x * Math.min(t, 34), q = kamera.position.z + r.z * Math.min(t, 34); if (o && o.sim === sim && Math.hypot(o.x - x, o.z - q) < 9) return; this.wurmOrt = { x, z: q, sim };
    const a = m.geometry.attributes.position, we = sim.welt; for (let i = 0; i < a.count; i++) { let px = 0, pz = 0, ok = false; for (let k = 0; k < 7 && !ok; k++) { const w = z(0, 6.3), d = 38 * Math.sqrt(Math.random()); px = x + Math.cos(w) * d; pz = q + Math.sin(w) * d; ok = we.drin(px, pz) && we.h(px, pz) > 0.5 && we.essen(px, pz) > 0.35; } a.setXYZ(i, px, ok ? we.h(px, pz) + kruemmung(px, pz) + 0.25 + Math.random() ** 2 * 2.4 : -500, pz); } a.needsUpdate = true;
  }
  wasser(dt, akt, w, sanft, stark, kamera) {
    const fx = this.fx, sim = fx.sim, e = akt.wasserhose, a = sanft(w, 'hose', stark(e), 1.1), s = N.uStrudel.value, m = akt.mahlstrom;
    if (a > 0.01) {
      if (e) { this.hx = e.x; this.hz = e.z; } const x = this.ax = this.ax === undefined ? this.hx : lerp(this.ax, this.hx, Math.min(1, dt * 4)), q = this.az = this.az === undefined ? this.hz : lerp(this.az, this.hz, Math.min(1, dt * 4)), y = fx.boden(x, q), g = this.hole('wasserhose');
      if (g) { g.visible = true; g.position.set(x, y - 0.2, q); g.userData.u.uA.value = a; g.userData.u.uTag.value = 1 - 0.93 * U.uNacht.value; }
      // Gischtkranz und dunkle Wolke darüber
      for (let i = 0; i < Math.ceil(dt * 190 * a); i++) { const b = z(0, 6.3), r = z(0.5, 2.6), v = z(5, 10); fx.rauch.wirf(x + Math.cos(b) * r, y + z(0, 0.6), q + Math.sin(b) * r, -Math.sin(b) * v + Math.cos(b) * 2, z(1, 6.5), Math.cos(b) * v + Math.sin(b) * 2, [0.80, 0.87, 0.91], 0.42, z(0.5, 1.7), z(0.4, 1.1), 1.8); }
      for (let i = 0; i < Math.ceil(dt * 26 * a); i++) { const b = z(0, 6.3), r = 20 * Math.sqrt(Math.random()); fx.rauch.wirf(x + 3 + Math.cos(b) * r, y + z(38, 46) + r * 0.2, q + Math.sin(b) * r, -Math.sin(b) * 3, z(-0.3, 0.6), Math.cos(b) * 3, [0.17, 0.19, 0.22], 0.7, z(8, 14), z(3.5, 6), 0.5); }
      fx.beben = Math.max(fx.beben, 0.16 * a * Math.exp(-Math.hypot(fx.auge.x - x, fx.auge.z - q) / 30));
    } else { this.ax = this.az = undefined; this.aus('wasserhose'); }
    if (this.wurzel) return;
    // Der Strudel verformt das Meer selbst
    const k = sanft(w, 'strudel', stark(m), 0.8); if (m) { s.x = m.x; s.y = m.z; s.z = m.r; this.tief = m.tief; } s.w = k > 0.005 ? k * (this.tief || 3) : 0;
    if (k > 0.05) for (let i = 0; i < Math.ceil(dt * 46 * k); i++) { const b = z(0, 6.3), r = z(1.2, 6); fx.rauch.wirf(s.x + Math.cos(b) * r, -s.w * Math.exp(-((r / s.z) ** 2) * 9) + 0.2 + kruemmung(s.x, s.y), s.y + Math.sin(b) * r, -Math.sin(b) * 5, z(0.4, 2), Math.cos(b) * 5, [0.82, 0.9, 0.93], 0.26, z(0.5, 1.5), z(0.5, 1.3), 1.4); }
  }
  erdwaerme(dt, akt, sim) {
    const th = sim.phaen.thermen, fx = this.fx; if (!th.length) { this.aus('therme'); this.strahl(dt, akt.geysir); return; }
    if ((this.rodeUhr = (this.rodeUhr ?? 0) - dt) < 0) { this.rodeUhr = 6; const t = th[this.rodeNr = ((this.rodeNr ?? -1) + 1) % th.length]; fx.verwuesten ||= { x: t.x, z: t.z, weg: 5.5, kahl: 5.5 }; }      // Im heißen Boden wächst kein Baum
    const g = this.hole('therme'), nah = Math.exp(-U.uKamHoehe.value / 160);
    th.forEach((t, i) => {
      const y = this.sitz(g, t, i, sim), rest = clamp((t.bis - sim.takt) / 400, 0, 1), jung = smoothstep(sim.takt - t.von, 20, 160), k = g?.children[i]; if (k) k.position.y = k.userData.y - (1 - Math.min(rest, jung)) * 0.75;
      if (Math.random() < dt * 9 * nah * rest) { const b = z(0, 6.3), r = z(0, 1.7); fx.rauch.wirf(t.x + Math.cos(b) * r, y + 0.2, t.z + Math.sin(b) * r, z(-0.1, 0.5), z(0.5, 1.3), z(-0.3, 0.3), [0.86, 0.89, 0.92], 0.2, z(0.8, 1.9), z(2.5, 5), 0.35); }
    });
    if (g) { g.visible = true; g.children.forEach((c, i) => { c.visible = i < th.length; }); }
    this.strahl(dt, akt.geysir);
  }
  strahl(dt, e) {
    const fx = this.fx; if (!e || !(e.druck > 0.05)) this.aus('strahl'); if (!e) return; const y = fx.boden(e.x, e.z), d = e.druck || 0, puls = 0.75 + 0.25 * Math.sin(U.uZeit.value * 5.3) * Math.sin(U.uZeit.value * 3.1);
    if (d > 0.05) {
      const h = d * puls, g2 = this.hole('strahl'); if (g2) { g2.visible = true; g2.position.set(e.x, y, e.z); g2.userData.u.uA.value = d; g2.userData.u.uH.value = 15 * (0.35 + 0.65 * h); g2.userData.u.uTag.value = 1 - 0.93 * U.uNacht.value; }
      for (let i = 0; i < Math.ceil(dt * 130 * d); i++) { const b = z(0, 6.3), s = z(0, 1.6) * h; fx.rauch.wirf(e.x, y + z(1, 12) * h, e.z, Math.cos(b) * s + 0.4, z(5, 13) * h, Math.sin(b) * s, [0.97, 0.99, 1.0], 0.20, z(0.35, 0.9), z(0.8, 1.6), 1.6); }
      for (let i = 0; i < Math.ceil(dt * 340 * d); i++) { const b = z(0, 6.3), s = z(0.4, 2.9) * h; fx.glut.wirf(e.x, y + 0.6, e.z, Math.cos(b) * s, z(8, 20) * h, Math.sin(b) * s, [0.40, 0.46, 0.52].map((f) => f * (1 - 0.9 * U.uNacht.value)), 0.6, z(0.09, 0.24), z(1.1, 2.2), 17); }
      for (let i = 0; i < Math.ceil(dt * 26 * d); i++) fx.rauch.wirf(e.x + z(-0.5, 0.5), y + z(5, 14) * h, e.z + z(-0.5, 0.5), z(0.9, 2.6), z(1.5, 4), z(-0.7, 0.7), [0.93, 0.95, 0.97], 0.20, z(1.2, 2.6), z(3, 6), 0.3);
      fx.beben = Math.max(fx.beben, 0.22 * d * Math.exp(-Math.hypot(fx.auge.x - e.x, fx.auge.y - y, fx.auge.z - e.z) / 30));
    } else if (Math.random() < dt * 30) fx.rauch.wirf(e.x + z(-0.5, 0.5), y + 0.2, e.z + z(-0.5, 0.5), z(-0.4, 0.4), z(1.5, 4), z(-0.4, 0.4), [0.9, 0.93, 0.95], 0.4, z(0.5, 1.4), z(0.8, 2), 1);
  }
  // Das Becken ins Gelände setzen: Wasser eben, der Wall läuft in den Boden aus
  sitz(g, t, i, sim) {
    const w = sim.welt, m = g?.children[i]; if (!m) return this.fx.boden(t.x, t.z); if (m.userData.t === t && m.userData.v === w.version) return m.userData.y; m.userData.t = t; m.userData.v = w.version;
    let h = -9; for (let a = 0; a < 6.28; a += 0.4) for (const r of [0, 0.8, 1.5]) h = Math.max(h, w.h(t.x + Math.cos(a) * r, t.z + Math.sin(a) * r)); h += 0.14; const q = m.geometry.attributes.position; m.userData.y = h + kruemmung(t.x, t.z); m.position.set(t.x, m.userData.y, t.z);
    for (let k = 0; k < q.count; k++) { const x = q.getX(k), zz = q.getZ(k), r = Math.hypot(x, zz), u = smoothstep(r, 1.95, 3.1), wall = 0.11 * Math.exp(-(((r - 2.05) / 0.28) ** 2)); q.setY(k, lerp(r < 1.85 ? -0.02 : wall, w.h(t.x + x, t.z + zz) - h + 0.12, u)); } q.needsUpdate = true; m.geometry.computeVertexNormals(); return m.userData.y;
  }
  kugel(dt, akt, w, sanft, stark, kamera, zeit) {
    const fx = this.fx, e = akt.kugelblitz, a = sanft(w, 'kugel', e && e.rest > 3 ? Math.max(0.2, stark({ ...e, rest: Math.max(e.rest, e.dauer * 0.2) })) : 0, e ? 2 : 12), l = this.g.licht; if (a < 0.01) { if (this.kx !== undefined) { if (!this.wurzel) l.color.setHex(0xff7a2a); this.kx = undefined; } this.aus('kugelblitz'); return; }
    if (e) { this.kx = this.kx === undefined ? e.x : lerp(this.kx, e.x, Math.min(1, dt * 5)); this.kz = this.kz === undefined || Math.abs(this.kz - e.z) > 20 ? e.z : lerp(this.kz, e.z, Math.min(1, dt * 5)); } const y = fx.boden(this.kx, this.kz) + 1.35 + Math.sin(zeit * 2.1) * 0.25, m = this.hole('kugelblitz');
    if (m) { m.visible = true; m.position.set(this.kx + Math.sin(zeit * 31) * 0.03, y + Math.cos(zeit * 37) * 0.03, this.kz); m.quaternion.copy(kamera.quaternion); m.scale.setScalar(2.9 + 0.2 * Math.sin(zeit * 9)); m.material.uniforms.uA.value = a; }
    if (!this.wurzel && !fx.sim.effekte.some((o) => o.typ === 'waldbrand')) { l.color.setHex(0x8fb4ff); l.position.set(this.kx, y, this.kz); l.intensity = a * (46 + 16 * Math.sin(zeit * 43) * Math.sin(zeit * 17)); }
    // Der Blick bleibt an der Kugel, bis man selbst zur Maus greift
    const W = this.wurzel || this, fo = W.folgt; if (fo && e && fo.e === e) { const b = fo.blick; if (b.zeiger.size || b.tasten.size || b.folge !== null) W.folgt = null; else if (!b.flug) b.fokus.lerp((this.r4 ||= new V3()).set(this.kx, kruemmung(this.kx, this.kz) + R, this.kz).normalize(), Math.min(1, dt * 1.6)).normalize(); }
    if (Math.random() < dt * 26) fx.glut.wirf(this.kx, y, this.kz, z(-2, 2), z(-1, 2.5), z(-2, 2), [0.6, 0.8, 1], 0.9, z(0.06, 0.16), z(0.3, 0.8), 3);
  }
  fischeFallen(dt) {
    const m = this.hole('fische'); if (!m) return; const M = this.m4 ||= new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), o = new V3(), s = new V3(); let n = 0;
    for (const f of this.fisch) { f.t += dt; const b = this.fx.boden(f.x, f.z) + 0.1; if (f.y > b || f.vy > 0) { f.vy -= 14 * dt; f.y += f.vy * dt; if (f.y <= b) { f.y = b; f.gelandet ??= f.t; f.vy = f.t - f.gelandet < f.zappel ? z(1, 2.6) : 0; f.w += z(-1, 1); } } const liegt = f.gelandet !== undefined; f.weg = liegt && f.t - f.gelandet > 14; const k = f.k * 0.40 * (liegt ? 1 - smoothstep(f.t - f.gelandet, 11, 14) : 1); M.compose(o.set(f.x, f.y, f.z), q.setFromEuler(e.set(liegt ? Math.PI / 2 : Math.sin(f.t * 9 + f.w), f.w, liegt ? Math.sin(f.t * 22) * 0.25 * (f.vy ? 1 : 0.1) : f.t * 5, 'YXZ')), s.setScalar(k)); if (n < 90) m.setMatrixAt(n++, M); }
    this.fisch = this.fisch.filter((f) => !f.weg); m.count = n; m.visible = n > 0; m.instanceMatrix.needsUpdate = true;
  }
  // Zum Schluss färben die Schauspiele das Licht der ganzen Szene
  licht(sonne) {
    const h = this.hl0, nord = N.uNord.value, rot = this.rotung || 0, st = this.imStaub || 0, ne = this.w?.nebel || 0, ml = N.uLeuchten.value; if (!h) return;
    h.color.copy(this.hl); { const s = U.uEis.value * smoothstep(U.uSonne.value.y, -0.02, 0.3); if (s > 0.01) { sonne.intensity *= 1 - 0.42 * s; } }      // Schnee wirft das Licht zurück: Ohne weniger Sonne bliebe am Tag nur Weiß
    if (nord > 0.01) { const p = 0.85 + 0.15 * Math.sin(U.uZeit.value * 0.7) * Math.sin(U.uZeit.value * 0.43); h.color.lerp(this.gruen, 0.75 * nord); h.intensity += 1.15 * nord * p; } if (rot > 0.01) { h.color.lerp(this.rot, 0.55 * rot); sonne.color.lerp(this.rot, 0.8 * rot); sonne.intensity *= 1 - 0.25 * rot; } if (ml > 0.01) h.intensity += 0.04 * ml;
    if (st > 0.01) { sonne.color.lerp(this.staubF, 0.8 * st); sonne.intensity *= 1 - 0.72 * st; } if (ne > 0.01) sonne.intensity *= 1 - 0.28 * ne;
  }
}
const PHAEN = new Set(['nordlicht', 'komet', 'blutmond', 'halo', 'meeresleuchten', 'gluehwuermchen', 'nebel', 'schnee', 'geysir', 'sandsturm', 'wasserhose', 'mahlstrom', 'kugelblitz']);
