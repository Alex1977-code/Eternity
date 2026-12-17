// Nachbearbeitung: Umgebungsverschattung aus der Tiefe und ein fotografischer Feinschliff.
import * as THREE from 'three';
import { Pass, FullScreenQuad } from '../vendor/postprocessing/Pass.js';

const V = 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }';
export class Schatten extends Pass {
  constructor(kamera, teil = 1) {
    super(); this.teil = teil;
    this.kamera = kamera; this.ziel = new THREE.WebGLRenderTarget(16, 16, { type: THREE.UnsignedByteType, depthBuffer: false }); this.ziel2 = this.ziel.clone();
    const u = this.u = { tTiefe: { value: null }, tBild: { value: null }, tAo: { value: null }, uP: { value: new THREE.Matrix4() }, uPi: { value: new THREE.Matrix4() }, uPx: { value: new THREE.Vector2() }, uR: { value: 1 }, uStark: { value: 1 }, uDa: { value: 0 }, uAchse: { value: new THREE.Vector2(1, 0) } };
    const ort = /* glsl */`uniform sampler2D tTiefe; uniform mat4 uP, uPi; uniform vec2 uPx; varying vec2 vUv;
      // Immer die Mitte eines Tiefenpunkts nehmen, sonst gehören Ort und Tiefe nicht zusammen
      vec3 ort(vec2 uv){ vec2 g = vec2(textureSize(tTiefe, 0)); uv = (floor(uv * g + 0.25) + 0.5) / g; vec4 p = uPi * vec4(vec3(uv, texture2D(tTiefe, uv).r) * 2.0 - 1.0, 1.0); return p.xyz / p.w; }`;
    this.ao = new FullScreenQuad(new THREE.ShaderMaterial({ uniforms: u, vertexShader: V, fragmentShader: ort + /* glsl */`
      uniform float uR;
      void main(){
        float t = texture2D(tTiefe, vUv).r; if (t >= 0.99999) { gl_FragColor = vec4(1.0); return; }
        vec2 e = max(uPx, 1.0 / vec2(textureSize(tTiefe, 0)));      // der Nachbar muss ein anderer Tiefenpunkt sein
        vec3 p = ort(vUv), r = ort(vUv + vec2(e.x, 0.0)) - p, l = p - ort(vUv - vec2(e.x, 0.0)), o = ort(vUv + vec2(0.0, e.y)) - p, u = p - ort(vUv - vec2(0.0, e.y));
        vec3 n = normalize(cross(abs(r.z) < abs(l.z) ? r : l, abs(o.z) < abs(u.z) ? o : u));
        float ra = uR * uP[1][1] * 0.5 / max(-p.z, 0.1), kurz = min(1.0, 0.12 / ra), R = uR * kurz; ra *= kurz;      // Wird der Kreis im Bild begrenzt, schrumpft der Radius in der Welt mit, sonst laufen nahe Wände schwarz an
        float w0 = 6.2832 * fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(0.06711056, 0.00583715)))), s = 0.0;
        for (int i = 0; i < 16; i++) {
          float k = (float(i) + 0.5) / 16.0, w = w0 + float(i) * 2.39996; vec2 q = vUv + vec2(cos(w) * uPx.x / uPx.y, sin(w)) * ra * k;
          vec3 d = ort(q) - p; float dd = dot(d, d); s += max(dot(d, n) - 0.015 * R - 0.0012 * -p.z, 0.0) / (dd + 0.02 * R * R) * smoothstep(R * R * 1.6, 0.0, dd);
        }
        float ao = max(1.0 - s * R * 0.19, 0.0); ao = 0.34 + 0.66 * ao; gl_FragColor = vec4(vec3(mix(1.0, ao, smoothstep(170.0, 60.0, -p.z))), 1.0);
      }` }));
    this.weich = new FullScreenQuad(new THREE.ShaderMaterial({ uniforms: u, vertexShader: V, fragmentShader: ort + /* glsl */`
      uniform sampler2D tAo; uniform vec2 uAchse;
      void main(){ float z = ort(vUv).z, s = 0.0, g = 0.0; for (int i = -3; i <= 3; i++) { vec2 q = vUv + uAchse * uPx * float(i) * 1.15; float w = exp(-float(i * i) * 0.12) * exp(-abs(ort(q).z - z) * 9.0 / max(1.0, -z * 0.12)); s += texture2D(tAo, q).r * w; g += w; } gl_FragColor = vec4(vec3(s / g), 1.0); }` }));
    this.misch = new FullScreenQuad(new THREE.ShaderMaterial({ uniforms: u, vertexShader: V, fragmentShader: /* glsl */`
      uniform sampler2D tBild, tAo; uniform float uStark, uDa; varying vec2 vUv;
      void main(){ vec4 c = texture2D(tBild, vUv); float ao = texture2D(tAo, vUv).r, l = dot(c.rgb, vec3(0.3, 0.5, 0.2)); ao = mix(1.0, ao, uStark * uDa * (1.0 - smoothstep(0.9, 2.5, l)));
        // mehrfach gestreutes Licht: Schatten auf hellen Flächen bleiben farbig statt grau
        vec3 f = clamp(c.rgb / max(l, 0.02) * 0.35, 0.0, 1.0); gl_FragColor = vec4(c.rgb * mix(vec3(ao), vec3(pow(ao, 0.6)), f * 0.6), c.a); }` }));
  }
  // Ohne Verschattung (Stufe „Sparsam“, weit weg) entfällt der ganze Durchgang. Früher mischte er eine nie berechnete, schwarze Textur ins Bild
  get enabled() { return this.teil > 0 && this.u?.uStark.value > 0.01; } set enabled(w) { /* Pass setzt es im Konstruktor */ }
  // Krumme Größen (1080,6) rundet der Bildpuffer ab. Wer hier aufrundet, trifft in der Bildmitte einen Punkt doppelt: Das war ein dunkler Strich quer durchs Bild
  setSize(b, h) { b = Math.floor(b); h = Math.floor(h); b = Math.max(1, Math.round(b * (this.teil || 1))); h = Math.max(1, Math.round(h * (this.teil || 1))); this.ziel.setSize(b, h); this.ziel2.setSize(b, h); this.u.uPx.value.set(1 / b, 1 / h); }
  render(r, schreib, lies) {
    const u = this.u; u.tTiefe.value = lies.depthTexture; u.tBild.value = lies.texture; u.uP.value.copy(this.kamera.projectionMatrix); u.uPi.value.copy(this.kamera.projectionMatrixInverse);
    const da = this.enabled && !!lies.depthTexture; u.uDa.value = da ? 1 : 0; if (da) {
      r.setRenderTarget(this.ziel); this.ao.render(r);
      u.tAo.value = this.ziel.texture; u.uAchse.value.set(1, 0); r.setRenderTarget(this.ziel2); this.weich.render(r);
      u.tAo.value = this.ziel2.texture; u.uAchse.value.set(0, 1); r.setRenderTarget(this.ziel); this.weich.render(r); u.tAo.value = this.ziel.texture;
    }
    r.setRenderTarget(this.renderToScreen ? null : schreib); this.misch.render(r);
  }
}

// Wie eine Kamera: leichte Vignette, feines Korn, zarte Farbsäume am Rand, gedämpfte Farben
export class Film extends Pass {
  constructor() {
    super(); this.u = { tBild: { value: null }, uZeit: { value: 0 }, uBlende: { value: 0 } };
    this.q = new FullScreenQuad(new THREE.ShaderMaterial({ uniforms: this.u, vertexShader: V, fragmentShader: /* glsl */`
      uniform sampler2D tBild; uniform float uZeit, uBlende; varying vec2 vUv;
      void main(){ vec2 m = vUv - 0.5; float r = dot(m, m); vec2 v = m * r * 0.0045; vec3 c = vec3(texture2D(tBild, vUv + v).r, texture2D(tBild, vUv).g, texture2D(tBild, vUv - v).b);
        float l = dot(c, vec3(0.2126, 0.7152, 0.0722)); c = mix(vec3(l), c, 1.36); c = clamp(c, 0.0, 1.0); c = mix(c, c * c * (3.0 - 2.0 * c), 0.55); c *= mix(vec3(0.965, 0.99, 1.035), vec3(1.025, 1.0, 0.965), smoothstep(0.1, 0.75, l));
        c *= 1.0 - r * 0.42; float k = fract(sin(dot(gl_FragCoord.xy + fract(uZeit) * 91.0, vec2(12.9898, 78.233))) * 43758.5453) - 0.5; c += k * 0.016 * (1.0 - l * 0.6); gl_FragColor = vec4(mix(c, vec3(1.0, 0.97, 0.9), uBlende), 1.0); }` }));
  }
  render(r, schreib, lies, dt) { this.u.tBild.value = lies.texture; this.u.uZeit.value += dt || 0.016; r.setRenderTarget(this.renderToScreen ? null : schreib); this.q.render(r); }
}
