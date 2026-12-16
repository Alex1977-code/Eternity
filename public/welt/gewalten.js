// Bilder zu den weiteren Segen und Naturgewalten: Regenbogen, Engel, Tornado, Feuer, Schwärme, Finsternis
import * as THREE from 'three';
import { U, RAUSCHEN } from './gemeinsam.js';

const z = (a, b) => a + Math.random() * (b - a);
const STD = 'varying vec3 vP, vN, vB; void main(){ vP = position; vN = normalize(normalMatrix * normal); vec4 m = modelViewMatrix * vec4(position, 1.0); vB = normalize(-m.xyz); gl_Position = projectionMatrix * m; }';

export class Gewalten {
  constructor(szene, fx) {
    this.fx = fx; this.szene = szene; this.finster = 0;
    // Regenbogen: ein Ring gegenüber der Sonne, mit Nebenbogen
    this.bogen = new THREE.Mesh(new THREE.RingGeometry(58, 86, 128, 1, 0, Math.PI), new THREE.ShaderMaterial({ uniforms: { uA: { value: 0 } }, transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending,
      vertexShader: 'varying vec2 vQ; void main(){ vQ = position.xy; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
      fragmentShader: `uniform float uA; varying vec2 vQ; vec3 bunt(float t){ return clamp(vec3(1.5 - abs(t * 4.0 - 3.4), 1.5 - abs(t * 4.0 - 2.1), 1.5 - abs(t * 4.0 - 0.9)), 0.0, 1.0); }
        void main(){ float r = length(vQ), t = (r - 60.0) / 7.0, n = (84.0 - r) / 7.0; vec3 c = vec3(0.0); if (t > 0.0 && t < 1.0) c += bunt(t) * sin(t * 3.1416); if (n > 0.0 && n < 1.0) c += bunt(n) * sin(n * 3.1416) * 0.28; gl_FragColor = vec4(c * uA * 0.5 * smoothstep(0.0, 16.0, vQ.y + 4.0), 1.0); }` }));
    // Tornado: gewundener Trichter aus Staub
    const tg = new THREE.CylinderGeometry(1, 1, 1, 64, 60, true).translate(0, 0.5, 0);
    this.tu = { uZeit: U.uZeit, uA: { value: 0 }, uTag: { value: 1 } };
    this.trichter = new THREE.Group(); for (const [k, a] of [[1, 1], [0.62, 0.9], [1.45, 0.4]]) { const m = new THREE.Mesh(tg, new THREE.ShaderMaterial({ uniforms: { ...this.tu, uK: { value: k }, uF: { value: a } }, transparent: true, depthWrite: false, side: THREE.DoubleSide,
      vertexShader: `uniform float uZeit, uK; varying vec3 vP; varying vec2 vUv2; varying float vR; void main(){ float h = position.y, r = (0.55 + pow(h, 2.4) * 9.5 + 0.35 * sin(h * 21.0 - uZeit * 5.0) * (1.0 - h)) * uK; vec3 p = vec3(position.x * r, h * 42.0, position.z * r); p.x += sin(h * 3.4 + uZeit * 0.9) * 2.6 * h; p.z += cos(h * 2.9 + uZeit * 0.75) * 2.6 * h; vP = p; vUv2 = uv; vec4 m = modelViewMatrix * vec4(p, 1.0); vR = abs(dot(normalize(normalMatrix * vec3(position.x, 0.0, position.z)), normalize(-m.xyz))); gl_Position = projectionMatrix * m; }`,
      fragmentShader: `uniform float uZeit, uA, uTag, uF, uK; varying vec3 vP; varying vec2 vUv2; varying float vR; ${RAUSCHEN} void main(){ float w = vUv2.x * 6.2832 + uZeit * (9.0 - vUv2.y * 5.0) / uK; vec3 q = vec3(cos(w) * 2.0, vUv2.y * 9.0 - uZeit * 1.6 + w * 0.0, sin(w) * 2.0); float f = f3(q) * 0.65 + f3(q * 2.7) * 0.35, a = smoothstep(0.36, 0.62, f) * smoothstep(0.0, 0.55, vR) * uF * uA * smoothstep(1.0, 0.72, vUv2.y); vec3 c = mix(vec3(0.085, 0.07, 0.058), vec3(0.30, 0.28, 0.265), clamp((f - 0.35) * 2.2, 0.0, 1.0) * 0.75 + vUv2.y * 0.25) * (0.1 + 0.9 * uTag); gl_FragColor = vec4(c, a * 0.92);
        #include <colorspace_fragment>
      }` })); m.renderOrder = 7; m.frustumCulled = false; this.trichter.add(m); }
    // Engel: Lichtgestalt mit Schwingen
    this.eu = { uZeit: U.uZeit, uA: { value: 0 } };
    const em = (kern) => new THREE.ShaderMaterial({ uniforms: this.eu, transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, vertexShader: kern ? STD : `uniform float uZeit; varying vec3 vP, vN, vB; void main(){ vec3 p = position; float d = abs(p.x); p.z -= d * d * 0.035; p.y += sin(uZeit * 1.5 - d * 0.35) * d * 0.16; vP = position; vN = normal; vec4 m = modelViewMatrix * vec4(p, 1.0); vB = normalize(-m.xyz); gl_Position = projectionMatrix * m; }`,
      fragmentShader: kern ? `uniform float uA, uZeit; varying vec3 vP, vN, vB; ${RAUSCHEN} void main(){ float r = pow(abs(dot(vN, vB)), 0.8), f = f3(vP * 1.6 - vec3(0.0, uZeit * 0.7, 0.0)); gl_FragColor = vec4(vec3(1.25, 0.98, 0.58) * uA * (0.25 + r * 0.9) * (0.45 + f), 1.0); }`
        : `uniform float uA, uZeit; varying vec3 vP, vN, vB; ${RAUSCHEN} void main(){ float d = abs(vP.x), feder = 0.55 + 0.45 * sin((vP.y * 1.1 + d * 0.8) * 5.0), rand = smoothstep(7.6, 5.0, d) * smoothstep(0.0, 0.6, d); gl_FragColor = vec4(vec3(1.0, 0.82, 0.52) * uA * rand * (0.15 + 0.6 * feder) * (0.7 + 0.5 * f3(vP * 2.0 - vec3(0.0, uZeit, 0.0))), 1.0); }` });
    this.engel = new THREE.Group(); const leib = new THREE.LatheGeometry([[0.02, 0], [1.25, 0.1], [1.0, 1.2], [0.62, 2.8], [0.78, 3.7], [0.62, 4.3], [0.2, 4.6], [0.4, 4.9], [0.46, 5.3], [0.3, 5.65], [0.01, 5.75]].map(([a, b]) => new THREE.Vector2(a, b)), 32); this.engel.add(new THREE.Mesh(leib, em(true)));
    for (const s of [1, -1]) { const f = new THREE.Shape(); f.moveTo(0.2, 3.4); f.bezierCurveTo(2, 6.6, 5, 8.2, 7.4, 8.4); f.bezierCurveTo(7.2, 6, 6.2, 3.6, 4.6, 1.8); f.bezierCurveTo(3.2, 0.4, 1.4, 1.2, 0.2, 3.0); const g = new THREE.ShapeGeometry(f, 24); g.scale(s, 1, 1).translate(0, 0.2, -0.4); this.engel.add(new THREE.Mesh(g, em(false))); }
    const schein = new THREE.Mesh(new THREE.TorusGeometry(0.75, 0.06, 8, 40).rotateX(Math.PI / 2).translate(0, 6.35, 0), new THREE.MeshBasicMaterial({ color: new THREE.Color(4, 3.2, 1.6), transparent: true, blending: THREE.AdditiveBlending, depthWrite: false })); this.schein = schein; this.engel.add(schein); this.engel.traverse((o) => { o.renderOrder = 8; o.frustumCulled = false; });
    // Heuschrecken: Punktschwarm, der im Shader wirbelt
    const n = 9000, p = new Float32Array(n * 3), w = new Float32Array(n * 3); for (let i = 0; i < n; i++) { const a = z(0, 6.3), d = Math.sqrt(Math.random()) * 17; p.set([Math.cos(a) * d, z(0.4, 1) ** 2 * 11, Math.sin(a) * d], i * 3); w.set([z(0, 6.3), z(0.5, 2.2), z(0, 6.3)], i * 3); }
    this.su = { uZeit: U.uZeit, uA: { value: 0 }, uPx: fx.glut.u.uPx }; const sg = new THREE.BufferGeometry().setAttribute('position', new THREE.BufferAttribute(p, 3)).setAttribute('aW', new THREE.BufferAttribute(w, 3));
    this.schwarm = new THREE.Points(sg, new THREE.ShaderMaterial({ uniforms: this.su, transparent: true, depthWrite: false, vertexShader: 'attribute vec3 aW; uniform float uZeit, uPx; varying float vF; void main(){ float t = uZeit * aW.y; vec3 p = position + vec3(sin(t * 2.1 + aW.x) * 2.2 + sin(t * 5.3 + aW.z) * 0.5, sin(t * 1.7 + aW.z) * 1.2, cos(t * 2.4 + aW.x) * 2.2); vF = 0.5 + 0.5 * sin(uZeit * 40.0 * aW.y + aW.x); vec4 m = modelViewMatrix * vec4(p, 1.0); gl_PointSize = clamp(0.20 * uPx / -m.z, 1.2, 16.0); gl_Position = projectionMatrix * m; }',
      fragmentShader: 'uniform float uA; varying float vF; void main(){ vec2 q = (gl_PointCoord - 0.5) * vec2(1.0, 2.6); float d = length(q) * 2.0; if (d > 1.0) discard; gl_FragColor = vec4(mix(vec3(0.07, 0.055, 0.02), vec3(0.30, 0.26, 0.10), vF * 0.6), uA * 0.92); }' }));
    // Hagelkörner: kräftige, schnelle Striche
    const hn = 3600, hp = new Float32Array(hn * 3); for (let i = 0; i < hn; i++) hp.set([z(-70, 70), z(0, 40), z(-70, 70)], i * 3);
    this.hu = { uZeit: U.uZeit, uA: { value: 0 }, uPx: fx.glut.u.uPx }; this.hagel = new THREE.Points(new THREE.BufferGeometry().setAttribute('position', new THREE.BufferAttribute(hp, 3)), new THREE.ShaderMaterial({ uniforms: this.hu, transparent: true, depthWrite: false, vertexShader: 'uniform float uZeit, uPx; void main(){ vec3 p = position; p.y = mod(p.y - uZeit * 34.0, 40.0); vec4 m = modelViewMatrix * vec4(p, 1.0); gl_PointSize = clamp(0.17 * uPx / -m.z, 1.5, 22.0); gl_Position = projectionMatrix * m; }', fragmentShader: 'uniform float uA; void main(){ float d = length(gl_PointCoord - vec2(0.42, 0.4)) * 2.0; gl_FragColor = vec4(mix(vec3(0.98), vec3(0.55, 0.66, 0.75), d), uA * smoothstep(1.0, 0.8, length(gl_PointCoord - 0.5) * 2.0)); }' }));
    // Finsternis: dunkle Scheibe mit Strahlenkranz vor der Sonne
    this.mond = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.ShaderMaterial({ uniforms: { uA: { value: 0 }, uZeit: U.uZeit }, transparent: true, depthWrite: false, vertexShader: 'varying vec2 vQ; void main(){ vQ = position.xy * 2.0; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
      fragmentShader: `uniform float uA, uZeit; varying vec2 vQ; ${RAUSCHEN} void main(){ float r = length(vQ), w = atan(vQ.y, vQ.x), s = f2(vec2(w * 3.0, uZeit * 0.05)) * 0.6 + f2(vec2(w * 9.0, 3.0)) * 0.4; float k = exp(-(r - 0.2) * (9.0 - s * 6.0)) * step(0.2, r) * smoothstep(1.0, 0.5, r), rand = exp(-abs(r - 0.205) * 130.0); vec3 c = vec3(1.0, 0.93, 0.82) * (k * 1.3 + rand * 4.0); float m = smoothstep(0.206, 0.198, r); gl_FragColor = vec4(c * uA, max(m, clamp(k + rand, 0.0, 1.0)) * uA); }` }));
    // Schutzkuppel
    this.kuppel = new THREE.Mesh(new THREE.SphereGeometry(82, 64, 24, 0, 6.2832, 0, 1.5708), new THREE.ShaderMaterial({ uniforms: { uA: { value: 0 }, uZeit: U.uZeit }, transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, vertexShader: STD, fragmentShader: `uniform float uA, uZeit; varying vec3 vP, vN, vB; ${RAUSCHEN} void main(){ float r = pow(1.0 - abs(dot(vN, vB)), 3.0), f = f3(vP * 0.07 + vec3(0.0, uZeit * 0.08, 0.0)), l = smoothstep(0.03, 0.0, abs(f - 0.5)); gl_FragColor = vec4(vec3(1.0, 0.84, 0.5) * uA * (r * 0.28 + l * 0.10), 1.0); }` }));
    this.mond.renderOrder = 5; this.bogen.renderOrder = 6; this.schwarm.renderOrder = this.hagel.renderOrder = 7; this.kuppel.renderOrder = 8;
    for (const o of [this.bogen, this.trichter, this.engel, this.schwarm, this.hagel, this.mond, this.kuppel]) { o.visible = false; o.frustumCulled = false; szene.add(o); }
    this.licht = new THREE.PointLight(0xff7a2a, 0, 46, 1.5); szene.add(this.licht);
  }

  start(s) {
    const fx = this.fx, t = fx.ton, y = fx.boden(s.x, s.z);
    switch (s.typ) {
      case 'regenbogen': case 'ernte': case 'sternschnuppen': t.akkord(); break; case 'schutz': fx.ring(0, 0, 0xffdf9a, 82, 2.6); t.akkord(); break;
      case 'quelle': fx.saeule(s.x, s.z, 0x8fe3ff, 4, 4); fx.ring(s.x, s.z, 0x8fe3ff, 14, 2.4); t.welleKlein(); t.glocke(); break;
      case 'engel': fx.saeule(s.x, s.z, 0x4a3d24, 5, 16); t.akkord(); setTimeout(() => t.akkord(), 1600); break; case 'jungbrunnen': fx.saeule(s.x, s.z, 0xb6ffd2, s.r || 8, 8); fx.ring(s.x, s.z, 0xb6ffd2, 10, 3); t.akkord(); break;
      case 'saurier': fx.staub(s.x, y, s.z, 60, [0.42, 0.36, 0.29], 9, 3, 5, 0.6); fx.beben = 1.2; t.bruell('trex', 1); t.donner(0.7); break; case 'saurierzeit': t.bruell('langhals', 0.8); break;
      case 'bruell': { const d = Math.hypot(fx.auge.x - s.x, fx.auge.y - y, fx.auge.z - s.z); if (d < 75) { t.bruell(s.art, Math.exp(-d / 34)); if (s.art === 'trex') fx.beben = Math.max(fx.beben, 0.35 * Math.exp(-d / 22)); } break; }
      case 'entschluss': { const d = Math.hypot(fx.auge.x - s.x, fx.auge.y - y, fx.auge.z - s.z); if (d < 60) { const gut = !['horten', 'hetzen', 'streiten', 'rauben', 'machtkampf', 'zweifeln'].includes(s.art); fx.ausbruch(s.x, y + 1.1, s.z, 26, gut ? [1, 0.85, 0.45] : [1, 0.35, 0.2], 1.8, 0.16, 1.4, -0.5); } break; }
      case 'gewitter': t.donner(1.2); break; case 'tornado': case 'hurrikan': t.sturm(s.typ === 'tornado' ? 16 : 24); break; case 'hagel': t.hagel(); break; case 'heuschrecken': t.schwarm(); break;
      case 'waldbrand': fx.ausbruch(s.x, y + 0.5, s.z, 80, [1, 0.5, 0.14], 5, 0.8, 1.5); t.donner(0.4); break;
      case 'erdfall': fx.beben = 1.6; fx.staub(s.x, y, s.z, 120, [0.36, 0.29, 0.22], 8, 3.4, 5, 0.75); t.einsturz(); t.donner(1.2); break; case 'finsternis': t.tief(); break; case 'sonnensturm': t.akkord(); t.tief(); break;
    }
  }

  bild(dt, kamera, erde) {
    const fx = this.fx, sim = fx.sim, zeit = U.uZeit.value, wie = (t) => sim.effekte.find((e) => e.typ === t), tag = 1 - U.uNacht.value, stark = (e) => { if (!e) return 0; const t = 1 - e.rest / e.dauer; return THREE.MathUtils.smoothstep(t, 0, 0.1) * (1 - THREE.MathUtils.smoothstep(t, 0.86, 1)); };
    const sanft = (u, ziel, k = 1.2) => (u.value += (ziel - u.value) * Math.min(1, dt * k));
    this.tu.uTag.value = tag;
    // Regenbogen steht immer der Sonne gegenüber
    const ra = sanft(this.bogen.material.uniforms.uA, stark(wie('regenbogen')) * Math.max(0.15, tag)); if (this.bogen.visible = ra > 0.01) { const a = Math.atan2(-U.uSonne.value.x, -U.uSonne.value.z); this.bogen.position.set(Math.sin(a) * 78, -14, Math.cos(a) * 78); this.bogen.rotation.y = a; }
    const to = wie('tornado'), ta = sanft(this.tu.uA, stark(to), 1.5); if (to) { this.tx = to.x; this.tz = to.z; }
    if (this.trichter.visible = ta > 0.02) {
      const x = this.sx = (this.sx ?? this.tx) + (this.tx - (this.sx ?? this.tx)) * Math.min(1, dt * 4), q = this.sz = (this.sz ?? this.tz) + (this.tz - (this.sz ?? this.tz)) * Math.min(1, dt * 4), y = fx.boden(x, q); this.trichter.position.set(x, y - 0.3, q); const nass = sim.welt.h(x, q) < 0;
      for (let i = 0; i < Math.ceil(dt * 150 * ta); i++) { const a = z(0, 6.3), r = z(0.6, 4.4), v = z(7, 13); fx.rauch.wirf(x + Math.cos(a) * r, y + z(0, 1.4), q + Math.sin(a) * r, -Math.sin(a) * v, z(0.5, 5), Math.cos(a) * v, nass ? [0.8, 0.86, 0.9] : [0.36, 0.30, 0.23], 0.55, z(0.8, 2.6), z(0.6, 1.5), 1.6); }
      for (let i = 0; i < Math.ceil(dt * 46 * ta); i++) { const a = z(0, 6.3), h = z(1, 20), r = 1 + h * 0.2; fx.rauch.wirf(x + Math.cos(a) * r, y + h, q + Math.sin(a) * r, -Math.sin(a) * 16, 4, Math.cos(a) * 16, [0.10, 0.08, 0.06], 0.95, z(0.12, 0.4), z(0.5, 1)); }
      fx.beben = Math.max(fx.beben, 0.4 * ta * Math.exp(-Math.hypot(fx.auge.x - x, fx.auge.z - q) / 40));
    } else this.sx = this.sz = undefined;
    const en = wie('engel'), ea = sanft(this.eu.uA, stark(en), 1); if (this.engel.visible = ea > 0.01) { if (en) { this.ex = en.x; this.ez = en.z; } const y = fx.boden(this.ex, this.ez); this.engel.position.set(this.ex, y + 3 + (1 - ea) * 16 + Math.sin(zeit * 0.9) * 0.4, this.ez); this.engel.rotation.y = Math.atan2(kamera.position.x - this.ex, kamera.position.z - this.ez); this.schein.material.opacity = ea; for (let i = 0; i < Math.ceil(dt * 70 * ea); i++) { const a = z(0, 6.3), r = z(0, 8); fx.glut.wirf(this.ex + Math.cos(a) * r, y + z(1, 11), this.ez + Math.sin(a) * r, 0, z(-0.8, 0.3), 0, [1, 0.86, 0.55], 0.8, z(0.1, 0.3), z(1.5, 3.5), 0); } }
    const he = wie('heuschrecken'), ha = sanft(this.su.uA, stark(he), 1.5); if (he) this.schwarm.position.set(he.x, fx.boden(he.x, he.z) + 0.4, he.z); this.schwarm.visible = ha > 0.02;
    this.hagel.visible = sanft(this.hu.uA, (sim.hagel || 0) * 0.95) > 0.02; if (this.hagel.visible) for (let i = 0; i < Math.ceil(dt * 120 * this.hu.uA.value); i++) { const x = kamera.position.x + z(-30, 30), q = kamera.position.z + z(-45, 15); fx.rauch.wirf(x, fx.boden(x, q), q, z(-1, 1), z(1, 3), z(-1, 1), [0.9, 0.94, 0.97], 0.6, 0.22, 0.35); }
    const fi = this.finster += ((sim.finster || 0) - this.finster) * Math.min(1, dt * 0.8), oben = U.uSonne.value.y > -0.05; U.uFinster.value = fi; this.mond.material.uniforms.uA.value = THREE.MathUtils.smoothstep(fi, 0.1, 0.7); if (this.mond.visible = fi > 0.1 && oben) { this.mond.position.copy(kamera.position).addScaledVector(U.uSonne.value, 900); this.mond.scale.setScalar(130); this.mond.quaternion.copy(kamera.quaternion); }
    this.kuppel.visible = sanft(this.kuppel.material.uniforms.uA, sim.schutz ? 1 : 0, 0.9) > 0.01;
    // Waldbrand
    const wb = wie('waldbrand'); let lx = 0, lz = 0, ln = 0; if (wb?.feuer) for (const [x, q, t] of wb.feuer) { lx += x; lz += q; ln++; const g = Math.min(1, t / 10) * (1 - Math.max(0, t - 50) / 25); if (Math.random() < dt * 30 * g) { const y = fx.boden(x, q), r = z(0, 1.3), a = z(0, 6.3); fx.glut.wirf(x + Math.cos(a) * r, y + 0.2, q + Math.sin(a) * r, Math.cos(wb.wind) * 1.2, z(1.8, 4.6), Math.sin(wb.wind) * 1.2, [1, z(0.3, 0.55), 0.08], 1, z(0.9, 2.1) * g, z(0.45, 1.1), -1); if (Math.random() < 0.22) fx.rauch.wirf(x, y + 2.4, q, Math.cos(wb.wind) * 3, z(2.5, 5), Math.sin(wb.wind) * 3, [0.14, 0.125, 0.115], 0.6, z(1.8, 3.6), z(4, 8), 0.3); if (Math.random() < 0.05) fx.glut.wirf(x, y + 1, q, Math.cos(wb.wind) * 5, z(3, 8), Math.sin(wb.wind) * 5, [1, 0.6, 0.2], 1, 0.16, z(2, 4), 0.6); } }
    if (ln) this.licht.position.set(lx / ln, fx.boden(lx / ln, lz / ln) + 4, lz / ln); this.licht.intensity += ((ln ? 90 + ln * 5 : 0) * (0.85 + 0.2 * Math.sin(zeit * 17)) - this.licht.intensity) * Math.min(1, dt * 5);
    // Segen mit Funken
    const qu = wie('quelle'); if (qu) { const y = fx.boden(qu.x, qu.z), k = stark(qu); for (let i = 0; i < Math.ceil(dt * 220 * k); i++) { const a = z(0, 6.3), v = z(0, 2.4); fx.rauch.wirf(qu.x, y + 0.3, qu.z, Math.cos(a) * v, z(5, 11), Math.sin(a) * v, [0.80, 0.90, 0.95], 0.6, z(0.25, 0.8), z(0.6, 1.3), 1.4); } }
    for (const q of sim.welt.quellen) if (Math.random() < dt * 14 && Math.hypot(fx.auge.x - q.x, fx.auge.z - q.z) < 90) { const a = z(0, 6.3); fx.rauch.wirf(q.x, fx.boden(q.x, q.z) + 0.1, q.z, Math.cos(a) * 0.5, z(1.2, 2.6), Math.sin(a) * 0.5, [0.80, 0.90, 0.95], 0.5, z(0.12, 0.35), z(0.4, 0.8), 1.4); }
    const ju = wie('jungbrunnen'); if (ju) { const y = fx.boden(ju.x, ju.z); for (let i = 0; i < Math.ceil(dt * 90); i++) { const a = zeit * 2 + z(0, 6.3), r = ju.r * Math.sqrt(Math.random()); fx.glut.wirf(ju.x + Math.cos(a) * r, y + z(0, 6), ju.z + Math.sin(a) * r, 0, z(-2.5, -0.6), 0, [0.62, 1, 0.74], 0.85, z(0.15, 0.4), z(1, 2.4), 0); } }
    if (wie('ernte')) for (const v of sim.voelker) for (const b of v.haeuser) if (b.typ === 'feld' && Math.random() < dt * 3) fx.glut.wirf(b.x + z(-1.4, 1.4), fx.boden(b.x, b.z) + 0.4, b.z + z(-1.4, 1.4), 0, z(0.5, 1.5), 0, [1, 0.8, 0.3], 0.8, 0.2, z(1, 2.2), -0.1);
    // Sternschnuppen ziehen hoch über die Köpfe hinweg
    const st = stark(wie('sternschnuppen')); if (st > 0.05 && Math.random() < dt * 3.4 * st) { const a = z(0, 6.3), x = kamera.position.x + z(-140, 140), q = kamera.position.z + z(-200, 60), h = z(70, 130), v = z(90, 150), f = [z(0.8, 1), z(0.85, 1), 1]; for (let i = 0; i < 46; i++) fx.glut.wirf(x - Math.cos(0.5) * i * 0.8, h + i * 0.34, q - Math.sin(a) * i * 0.2, v, -v * 0.42, Math.sin(a) * 22, f, 1 - i / 50, 1.5 * (1 - i / 52), 1.1, 0); }
    // Hurrikan treibt Gischt und Blätter vor sich her
    if (sim.sturm > 0.05) { for (let i = 0; i < Math.ceil(dt * 170 * sim.sturm); i++) { const x = kamera.position.x + z(-50, 30), q = kamera.position.z + z(-50, 20), y = fx.boden(x, q); fx.rauch.wirf(x, y + z(0.4, 9), q, z(24, 38), z(-2, 2), z(5, 10), Math.random() < 0.15 ? [0.16, 0.22, 0.07] : [0.72, 0.78, 0.82], 0.35 * Math.exp(-U.uKamHoehe.value / 22), Math.random() < 0.15 ? 0.28 : z(0.7, 2.2), z(0.5, 1.1), 0.2); } fx.beben = Math.max(fx.beben, 0.16 * sim.sturm); }
    if (wie('sonnensturm')) erde.himmelU.uWandel.value = Math.min(1.6, erde.himmelU.uWandel.value + dt * 1.8);
  }
}
