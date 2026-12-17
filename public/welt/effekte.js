// Alles, was geschieht: Blitze, Lava, Wellen, Regen, Meteoriten, Licht.
import { pegel } from './umland.js';
import * as THREE from 'three';
import { mergeGeometries } from '../vendor/BufferGeometryUtils.js';
import { R, U, RAUSCHEN, kruemmung } from './gemeinsam.js';
import { VULKAN } from '../sim/welt.js';
import { Gewalten } from './gewalten.js';
import { Zeichen } from './zeichen.js';
import { wellenfront, druckfront, ANFLUG, WELLE_DAUER } from '../sim/ereignisse.js';
import { MITTEL, fahrtOrt } from '../sim/fahrten.js';

const z = (a, b) => a + Math.random() * (b - a);
const { smoothstep, lerp } = THREE.MathUtils;

class Teilchen {
  constructor(szene, max, additiv) {
    this.max = max; this.i = 0; this.additiv = additiv;
    const g = new THREE.BufferGeometry(), f = (n) => new THREE.BufferAttribute(new Float32Array(max * n), n).setUsage(THREE.DynamicDrawUsage);
    this.a = { position: f(3), aV: f(3), aF: f(4), aD: f(4) };
    for (const k in this.a) g.setAttribute(k, this.a[k]);
    this.a.aD.array.fill(-1000);
    this.u = { uZeit: U.uZeit, uPx: { value: 800 }, uTag: { value: 1 } };
    const m = new THREE.ShaderMaterial({
      uniforms: this.u, transparent: true, depthWrite: false, blending: additiv ? THREE.AdditiveBlending : THREE.NormalBlending,
      vertexShader: `attribute vec3 aV; attribute vec4 aF, aD; uniform float uZeit, uPx; varying vec4 vF; varying float vS;
        void main(){ vS = fract(position.x * 7.31 + position.z * 3.17 + aD.x * 1.7) * 40.0; float t = uZeit - aD.x, k = t / aD.y; vF = aF;
          if (t < 0.0 || k > 1.0) { gl_Position = vec4(0.0, 0.0, 2.0, 1.0); gl_PointSize = 0.0; return; }
          float brems = ${additiv ? 't' : '(1.0 - exp(-t * aD.w)) / aD.w'};
          vec3 p = position + aV * brems; ${additiv ? 'p.y -= 0.5 * aD.w * t * t;' : ''}
          vF.a *= smoothstep(0.0, 0.08, k) * (1.0 - smoothstep(0.45, 1.0, k));
          vec4 mv = modelViewMatrix * vec4(p, 1.0);
          gl_PointSize = min(aD.z * (${additiv ? '1.0' : '0.6 + 2.0 * k'}) * uPx / max(-mv.z, 0.1), 700.0); gl_Position = projectionMatrix * mv; }`,
      fragmentShader: `uniform float uTag; varying vec4 vF; varying float vS; ${RAUSCHEN} void main(){ vec2 q = gl_PointCoord - 0.5; float d = length(q) * 2.0; ${additiv ? 'float a = pow(max(1.0 - d, 0.0), 1.8); a *= smoothstep(0.15, 0.6, n2(q * 5.0 + vS) + (1.0 - d) * 0.6);' : 'float w = f2(q * 3.2 + vS), a = smoothstep(1.0, 0.2, d + (w - 0.45) * 1.5) * smoothstep(1.0, 0.8, d); float hoch = f2(q * 3.2 + vS + vec2(0.16, -0.22)) - w; vec3 licht = vec3(0.86 + hoch * 2.2 - q.y * 0.55);'}
          gl_FragColor = vec4(vF.rgb${additiv ? '' : ' * uTag * licht'}, vF.a * a); if (gl_FragColor.a < 0.004) discard;
          #include <colorspace_fragment>
        }`,
    });
    this.p = new THREE.Points(g, m); this.p.frustumCulled = false; this.p.renderOrder = additiv ? 8 : 7; szene.add(this.p);
  }
  wirf(x, y, zz, vx, vy, vz, farbe, alpha, groesse, leben, fall = 0) {
    // fall: bei Glut die Schwerkraft, bei Rauch die Luftbremse (klein = steigt weit)
    if (!this.additiv && !fall) fall = 1.1;
    const i = this.i = (this.i + 1) % this.max, a = this.a;
    a.position.setXYZ(i, x, y, zz); a.aV.setXYZ(i, vx, vy, vz); a.aF.setXYZW(i, farbe[0], farbe[1], farbe[2], alpha); a.aD.setXYZW(i, U.uZeit.value, leben, groesse, fall);
    this.neu = true;
  }
  schicke() { if (!this.neu) return; this.neu = false; for (const k in this.a) this.a[k].needsUpdate = true; }
}

// Blitze und Wackeln dämpfen: folgt der Einstellung „Weniger Bewegung“ des Geräts, ein Schalter darf SANFT.an überschreiben
const ruhig = globalThis.matchMedia?.('(prefers-reduced-motion: reduce)');
export const SANFT = { an: !!ruhig?.matches }; ruhig?.addEventListener?.('change', (e) => { SANFT.an = e.matches; });
export const HELLSTENS = 0.2;      // so weit blendet das ganze Bild bei einem Einschlag höchstens ins Weiße
export class Effekte {
  constructor(szene, sim, ton) {
    this.szene = szene; this.ton = ton; this.beben = 0; this.blitzLicht = 0; this.blitzSicht = 0; this.kurz = [];
    this.glut = new Teilchen(szene, 16000, true); this.rauch = new Teilchen(szene, 9000, false); this.brocken = []; this.auge = new THREE.Vector3(0, 999, 0); this.nachglut = 0; this.blende = 0;
    this.licht = new THREE.PointLight(0xff6a20, 0, 90, 1.4); this.licht.position.set(VULKAN.x, 24, VULKAN.z); szene.add(this.licht);
    this.blitzQuelle = new THREE.PointLight(0xbfd0ff, 0, 200, 1); szene.add(this.blitzQuelle);
    this._niederschlag(); this._wolken(); this.gewalten = new Gewalten(szene, this); this.zeichen = new Zeichen(szene); this.tempo = 1;
    // Der Meteorit: ein glühender Berg in einer Hülle aus Plasma
    const u = { uZeit: U.uZeit, uK: { value: 0 } };
    const kugelV = 'varying vec3 vP, vN, vB; void main(){ vP = position; vN = normalize(normalMatrix * normal); vec4 m = modelViewMatrix * vec4(position, 1.0); vB = normalize(-m.xyz); gl_Position = projectionMatrix * m; }';
    const fg = new THREE.IcosahedronGeometry(3.6, 5), p = fg.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), q = p.getZ(i), k = 1 + 0.16 * Math.sin(x * 1.3 + y) * Math.cos(y * 1.1 - q) + 0.07 * Math.sin(x * 3.1 + q * 2.7) + 0.04 * Math.sin(y * 6 + x * 5); p.setXYZ(i, x * k, y * k, q * k); } fg.computeVertexNormals();
    this.stein = new THREE.Mesh(fg, new THREE.ShaderMaterial({ uniforms: u, vertexShader: kugelV, fragmentShader: `varying vec3 vP, vN, vB; uniform float uZeit; ${RAUSCHEN} void main(){ float r = f3(vP * 0.9), a = smoothstep(0.50, 0.40, abs(r - 0.47) * 6.0 + 0.2); vec3 c = mix(vec3(0.05, 0.035, 0.03), vec3(7.0, 1.7, 0.25), a) * (0.6 + 0.6 * n3(vP * 2.0 + uZeit * 3.0)); c += vec3(5.0, 1.4, 0.3) * pow(1.0 - max(dot(vN, vB), 0.0), 2.5); gl_FragColor = vec4(c, 1.0); }` }));
    const hg = new THREE.SphereGeometry(1, 40, 30), hp = hg.attributes.position; for (let i = 0; i < hp.count; i++) { const y = hp.getY(i); if (y > 0) hp.setXYZ(i, hp.getX(i) * (1 - y * 0.55), y * 5.2, hp.getZ(i) * (1 - y * 0.55)); }
    this.huelle = new THREE.Mesh(hg, new THREE.ShaderMaterial({ uniforms: u, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, vertexShader: kugelV, fragmentShader: `varying vec3 vP, vN, vB; uniform float uZeit; ${RAUSCHEN} void main(){ float f = f3(vec3(vP.xz * 2.2, vP.y * 0.7 - uZeit * 5.0)), ab = smoothstep(5.2, -0.6, vP.y); vec3 c = mix(vec3(1.6, 0.28, 0.04), vec3(3.4, 2.1, 1.1), ab * ab) * smoothstep(0.30, 0.75, f + ab * 0.35) * ab * (0.35 + 0.65 * abs(dot(vN, vB))); gl_FragColor = vec4(c, 1.0); }` }));
    this.huelle.renderOrder = 8; this.stein.visible = this.huelle.visible = false; szene.add(this.stein, this.huelle);
    this.feuerLicht = new THREE.PointLight(0xff8a3c, 0, 0, 1.1); szene.add(this.feuerLicht);
    this.brockenNetz = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(0.42, 1), new THREE.MeshStandardMaterial({ color: 0x2c2320, emissive: 0xff4a10, emissiveIntensity: 2.2, roughness: 1 }), 170); this.brockenNetz.count = 0; this.brockenNetz.frustumCulled = false; szene.add(this.brockenNetz);
    this.setze(sim);
  }
  setze(sim) {
    this.sim = sim; U.uWelle.value.w = 0; U.uLava.value = 0; this.stein.visible = this.huelle.visible = false; U.uDruck.value.w = 0; U.uBrand.value.w = 0; U.uDunkel.value = sim.dunkel || 0; this.brocken = []; this.nachglut = 0; this.blende = 0;
    U.uEis.value = sim.eis; U.uWarm.value = sim.erwaermung; U.uMeer.value = pegel(sim); U.uAusbreitung.value = sim.ausbreitung; U.uNass.value = 0;
  }

  _niederschlag() {
    const n = 5200, p = new Float32Array(n * 6), e = new Float32Array(n * 2);
    for (let i = 0; i < n; i++) { const a = [z(-95, 95), z(0, 48), z(-95, 95)]; p.set([...a, ...a], i * 6); e[i * 2 + 1] = 1; }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(p, 3)); g.setAttribute('aEnde', new THREE.BufferAttribute(e, 1));
    this.regenU = { uZeit: U.uZeit, uStark: { value: 0 }, uTag: { value: 1 } };
    this.regen = new THREE.LineSegments(g, new THREE.ShaderMaterial({ uniforms: this.regenU, transparent: true, depthWrite: false,
      vertexShader: 'attribute float aEnde; uniform float uZeit; void main(){ vec3 p = position; p.y = mod(p.y - uZeit * 42.0, 48.0) + aEnde * 1.5; p.x += aEnde * 0.16; gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0); }',
      fragmentShader: 'uniform float uStark, uTag; void main(){ gl_FragColor = vec4(vec3(0.62, 0.72, 0.80) * (0.25 + 0.75 * uTag), uStark * 0.34); }' }));
    this.regen.frustumCulled = false; this.regen.renderOrder = 6; this.szene.add(this.regen);
    const s = new Float32Array(5000 * 3); for (let i = 0; i < 5000; i++) s.set([z(-95, 95), z(0, 48), z(-95, 95)], i * 3);
    this.schneeU = { uZeit: U.uZeit, uStark: { value: 0 }, uPx: this.glut.u.uPx };
    this.schnee = new THREE.Points(new THREE.BufferGeometry().setAttribute('position', new THREE.BufferAttribute(s, 3)), new THREE.ShaderMaterial({ uniforms: this.schneeU, transparent: true, depthWrite: false,
      vertexShader: 'uniform float uZeit, uPx; void main(){ vec3 p = position; p.y = mod(p.y - uZeit * 3.2, 48.0); p.x += sin(uZeit * 0.7 + p.z) * 1.2; p.z += cos(uZeit * 0.6 + p.x) * 1.2; vec4 m = modelViewMatrix * vec4(p, 1.0); gl_PointSize = clamp(0.20 * uPx / -m.z, 1.0, 14.0); gl_Position = projectionMatrix * m; }',
      fragmentShader: 'uniform float uStark; void main(){ float d = length(gl_PointCoord - 0.5) * 2.0; gl_FragColor = vec4(vec3(0.93, 0.96, 1.0), uStark * smoothstep(1.0, 0.3, d) * 0.8); }' }));
    this.schnee.frustumCulled = false; this.schnee.renderOrder = 6; this.szene.add(this.schnee);
  }
  _wolken() {
    const c = document.createElement('canvas'); c.width = c.height = 256; const k = c.getContext('2d');
    for (let i = 0; i < 46; i++) { const a = z(0, 6.3), d = z(0, 66), r = z(22, 50), x = 128 + Math.cos(a) * d, y = 128 + Math.sin(a) * d * 0.62, g = k.createRadialGradient(x, y, 0, x, y, r); g.addColorStop(0, 'rgba(255,255,255,.20)'); g.addColorStop(1, 'rgba(255,255,255,0)'); k.fillStyle = g; k.fillRect(0, 0, 256, 256); }
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
    this.wolken = [];
    for (let i = 0; i < 44; i++) {
      const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: t, transparent: true, opacity: 0, depthWrite: false, rotation: z(-0.3, 0.3) }));
      const a = z(0, 6.3), d = Math.sqrt(Math.random()) * 88; s.position.set(Math.cos(a) * d, z(38, 48), Math.sin(a) * d); s.scale.set(z(38, 62), z(18, 28), 1); s.renderOrder = 6; s.visible = false;
      this.szene.add(s); this.wolken.push(s);
    }
  }

  boden(x, zz) { return Math.max(this.sim.welt.h(x, zz), U.uMeer.value) + kruemmung(x, zz); }
  ausbruch(x, y, zz, n, farbe, tempo, groesse, leben, fall = 6, hoch = 1) {
    for (let i = 0; i < n; i++) { const a = z(0, 6.3), s = Math.random() * tempo; this.glut.wirf(x, y, zz, Math.cos(a) * s, Math.random() * tempo * hoch, Math.sin(a) * s, farbe, z(0.5, 1), groesse * z(0.5, 1.3), leben * z(0.5, 1), fall); }
  }
  staub(x, y, zz, n, farbe, weite, groesse, leben, alpha = 0.5) {
    for (let i = 0; i < n; i++) { const a = z(0, 6.3), s = Math.random() * weite; this.rauch.wirf(x + Math.cos(a) * s * 0.4, y + z(0, 0.6), zz + Math.sin(a) * s * 0.4, Math.cos(a) * s, z(0.4, 1.8), Math.sin(a) * s, farbe, alpha * z(0.5, 1), groesse * z(0.6, 1.3), leben * z(0.6, 1)); }
  }
  // Für den Vorwärmer: alles Kurzlebige einmal bauen, ohne dass man es sieht, hört oder eine Spur davon bleibt. Ein Blitz dauert keine halbe Sekunde, da darf sein Shader nicht erst entstehen
  proben() {
    const l = [], nichts = { value: () => {} }, brand = U.uBrand.value.clone(), P = Object.create(this, { zeige: { value: (o) => { l.push(o); } }, ton: { value: new Proxy({}, { get: () => () => {} }) }, ausbruch: nichts, staub: nichts, rauch: { value: { wirf() {} } }, brocken: { value: [] }, blitzQuelle: { value: { position: new THREE.Vector3() } } });
    P.blitz(0, 0); P.ring(0, 0, 0xffffff, 1, 1); P.einschlag({ x: 0, z: 0 }); P.start({ x: 0, y: 0, z: 0 }); Object.create(this.gewalten.wille, { fx: { value: P } }).strahl(0, 0, [1, 1, 1], 1, 1); U.uBrand.value.copy(brand); return l;
  }
  zeige(objekt, dauer, fn) { this.szene.add(objekt); this.kurz.push({ objekt, dauer, t: 0, fn }); }

  blitz(x, zz) {
    // Im Zeitraffer fallen viele Blitze je Sekunde. Grell wird höchstens alle halbe Sekunde einer, die übrigen sind nur ein dünner Strahl
    const jetzt = U.uZeit.value, grell = !(jetzt - (this.grellAb ?? -9) < 0.55 && jetzt >= this.grellAb); if (grell) this.grellAb = jetzt; const y0 = this.boden(x, zz), teile = [];
    const ast = (von, bis, r, tiefe) => {
      const n = 11; let p = von.clone();
      for (let i = 1; i <= n; i++) {
        const q = von.clone().lerp(bis, i / n); if (i < n) q.add(new THREE.Vector3(z(-1, 1), z(-0.4, 0.4), z(-1, 1)).multiplyScalar(von.distanceTo(bis) * 0.055));
        const l = p.distanceTo(q), g = new THREE.CylinderGeometry(r, r, l, 4); g.applyMatrix4(new THREE.Matrix4().compose(p.clone().add(q).multiplyScalar(0.5), new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), q.clone().sub(p).normalize()), new THREE.Vector3(1, 1, 1)));
        teile.push(g);
        if (tiefe && i > 2 && i < 10 && Math.random() < 0.38) ast(q, q.clone().add(new THREE.Vector3(z(-9, 9), z(-11, -4), z(-9, 9))), r * 0.45, 0);
        p = q;
      }
    };
    ast(new THREE.Vector3(x + z(-9, 9), y0 + 46, zz + z(-9, 9)), new THREE.Vector3(x, y0, zz), 0.2, 1);
    const g = mergeGeometries(teile), m = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ color: grell ? new THREE.Color(5, 5.6, 7) : new THREE.Color(0.5, 0.58, 0.75), transparent: true, blending: THREE.AdditiveBlending, depthWrite: false }));
    this.zeige(m, 0.42, (k) => { m.material.opacity = k < 0.5 ? 1 : (1 - k) / 0.5; });      // einmal auf, weich aus, kein Flackern
    if (!grell) { this.ausbruch(x, y0 + 0.2, zz, 10, [1, 0.6, 0.3], 5, 0.2, 0.6, 14); return; }
    this.blitzLicht = 1; this.blitzQuelle.position.set(x, y0 + 9, zz); this.beben = Math.max(this.beben, 0.18);
    this.ausbruch(x, y0 + 0.2, zz, 60, [1, 0.8, 0.5], 9, 0.35, 0.9, 14); this.staub(x, y0, zz, 14, [0.16, 0.15, 0.14], 3, 2.4, 3, 0.6);
    this.ton.donner(0.8);
  }
  ring(x, zz, farbe, weite, dauer) {
    const m = new THREE.Mesh(new THREE.RingGeometry(0.95, 1, 96).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: farbe, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide }));
    m.position.set(x, this.boden(x, zz) + 0.7, zz); m.renderOrder = 8;
    this.zeige(m, dauer, (k) => { m.scale.setScalar(0.5 + weite * Math.pow(k, 0.6)); m.material.opacity = (1 - k) * 0.55; });
  }
  // Lichtstrahl der Segen: derselbe weiche Strahl mit treibendem Staub wie beim göttlichen Willen
  saeule(x, zz, farbe, radius, dauer) { const f = this.saeulenF ||= new THREE.Color(); f.set(farbe); this.gewalten.wille.strahl(x, zz, [f.r * 1.15, f.g * 1.15, f.b * 1.15], radius * 0.62, dauer); }
  stimme(x, zz, ton) {
    U.uStimme.value.set(x, zz, 0, 1); U.uStimmeFarbe.value.set(ton === 'drohung' ? '#ff4a26' : '#ffd08a');
    this.ton.stimme(ton);
  }
  feuerwerk(x, y, zz, n = 4) {
    for (let i = 0; i < n; i++) { const f = new THREE.Color().setHSL(Math.random(), 0.85, 0.6), fx = x + z(-6, 6), fy = y + z(9, 17), fz = zz + z(-6, 6); for (let k = 0; k < 70; k++) { const v = new THREE.Vector3().randomDirection().multiplyScalar(z(4, 6)); this.glut.wirf(fx, fy, fz, v.x, v.y, v.z, [f.r, f.g, f.b], 1, 0.42, z(1, 1.9), 2.6); } }
  }

  // Gott handelt fern der Insel: Lichtblitz und Ring auf der Erdkugel
  fernschlag(n, typ) {
    const gut = ['manna', 'funke', 'quelle', 'engel', 'jungbrunnen'].includes(typ), gross = typ === 'meteor' ? 1 : 0.4, farbe = gut ? 0xffe0a0 : typ === 'seuche' ? 0x9fbf3a : 0xff7a3a, ort = n.clone().multiplyScalar(R + 12); ort.y -= R; const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 0, 1), n);
    for (const [geo, w] of [[new THREE.RingGeometry(0.86, 1, 96), 1], [new THREE.CircleGeometry(1, 64), 0.42]]) { const m = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ color: new THREE.Color(farbe).multiplyScalar(w < 1 ? 5 : 2), transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide })); m.position.copy(ort); m.quaternion.copy(q); m.renderOrder = 9; this.zeige(m, w < 1 ? 2.2 : 4, (k) => { m.scale.setScalar((60 + 900 * Math.pow(k, 0.55)) * gross * w); m.material.opacity = (1 - k) * (w < 1 ? 1 : 0.8); }); }
    if (typ === 'meteor') { this.ton.einschlag(); this.blende = 0.25; } else if (gut) this.ton.akkord(); else this.ton.donner(0.9);
  }
  // ---------- Der große Einschlag ----------
  einschlag(s) {
    const { x, z: q } = s, y = this.boden(x, q), g = this.sim.welt;
    this.ton.einschlag(); this.blende = HELLSTENS; this.beben = 4.5; this.blitzLicht = 0.75; this.blitzQuelle.position.set(x, y + 26, q); this.nachglut = 1; this.ort = { x, z: q, y };
    U.uBrand.value.set(x, q, 46, 1); this.verwuesten = { x, z: q };
    // Feuerball
    const u = { uK: { value: 0 }, uZeit: U.uZeit }, kugel = new THREE.Mesh(new THREE.IcosahedronGeometry(1, 24), new THREE.ShaderMaterial({ uniforms: u, transparent: true, depthWrite: false, side: THREE.DoubleSide,
      vertexShader: `uniform float uK, uZeit; varying vec3 vP, vN, vB; varying float vH; ${RAUSCHEN} void main(){ vP = position; float w = f3(position * 2.1 + vec3(0.0, -uZeit * 0.5, 0.0)); vH = w; vec3 p = position * (0.72 + w * 0.62); p.y = p.y * (1.0 + uK * 0.35); vN = normalize(normalMatrix * normal); vec4 m = modelViewMatrix * vec4(p, 1.0); vB = normalize(-m.xyz); gl_Position = projectionMatrix * m; }`,
      fragmentShader: `uniform float uK, uZeit; varying vec3 vP, vN, vB; varying float vH; ${RAUSCHEN} void main(){ float f = f3(vP * 4.2 + vec3(0.0, -uZeit * 0.9, 0.0)) * 0.6 + vH * 0.5, heiss = clamp(1.25 - uK * 2.3 + (f - 0.5) * 2.6, 0.0, 1.0); vec3 c = mix(vec3(0.045, 0.034, 0.030), mix(vec3(1.5, 0.20, 0.02), vec3(3.4, 1.55, 0.42), pow(heiss, 3.0)), smoothstep(0.10, 0.62, heiss)) * (0.55 + 0.9 * f); float r = abs(dot(vN, vB)); gl_FragColor = vec4(c, smoothstep(0.0, 0.5, r) * (1.0 - smoothstep(0.22, 0.52, uK))); }` }));
    kugel.position.set(x, y, q); kugel.renderOrder = 7; this.zeige(kugel, 6.5, (k) => { u.uK.value = k; kugel.scale.setScalar(3 + 27 * (1 - Math.exp(-k * 7))); kugel.position.y = y + k * k * 34; });
    // Kondensationsglocke der Druckwelle
    const g2 = new THREE.Mesh(new THREE.SphereGeometry(1, 64, 32, 0, 6.2832, 0, 1.571), new THREE.ShaderMaterial({ uniforms: { uA: { value: 1 } }, transparent: true, depthWrite: false, side: THREE.DoubleSide, vertexShader: 'varying vec3 vN, vB; void main(){ vN = normalize(normalMatrix * normal); vec4 m = modelViewMatrix * vec4(position, 1.0); vB = normalize(-m.xyz); gl_Position = projectionMatrix * m; }', fragmentShader: 'uniform float uA; varying vec3 vN, vB; void main(){ float r = pow(1.0 - abs(dot(vN, vB)), 3.0); gl_FragColor = vec4(vec3(1.0, 0.97, 0.92), r * uA * 0.75); }' }));
    g2.position.set(x, y, q); g2.renderOrder = 8; this.zeige(g2, 3.2, (k) => { g2.scale.setScalar(8 + k * 105); g2.material.uniforms.uA.value = (1 - k) ** 1.5; });
    // Auswurf: glühende Brocken mit Rauchfahnen
    for (let i = 0; i < 170; i++) { const a = z(0, 6.283), v = z(9, 40), hoch = z(0.5, 1.25); this.brocken.push({ x, y: y + 2, z: q, vx: Math.cos(a) * v, vy: v * hoch + 6, vz: Math.sin(a) * v, r: z(0.4, 2.1) * (Math.random() < 0.12 ? 2 : 1), t: 0, w: z(0, 6) }); }
    this.ausbruch(x, y + 1, q, 2600, [1, 0.52, 0.16], 46, 1.3, 4.2, 12, 1.5); this.ausbruch(x, y + 1, q, 700, [1, 0.85, 0.6], 70, 0.8, 1.6, 4, 0.8);
    for (let i = 0; i < 420; i++) { const a = z(0, 6.3), v = z(14, 46); this.rauch.wirf(x + Math.cos(a) * 4, y + z(0, 3), q + Math.sin(a) * 4, Math.cos(a) * v, z(2, 22), Math.sin(a) * v, [0.20, 0.155, 0.125], z(0.5, 0.95), z(5, 12), z(7, 14), 0.75); }
    if (s.wasser) for (let i = 0; i < 500; i++) { const a = z(0, 6.3), v = z(3, 17); this.rauch.wirf(x + Math.cos(a) * 5, y, q + Math.sin(a) * 5, Math.cos(a) * v, z(16, 52), Math.sin(a) * v, [0.88, 0.93, 0.95], 0.75, z(3, 8), z(4, 9), 0.6); }
    void g;
  }
  // Was nach dem Einschlag weitergeht: Pilzwolke, Druckwelle, Feuer, Ascheregen
  nachbeben(dt, me) {
    const o = this.ort, sim = this.sim, seit = me ? me.dauer - me.rest - ANFLUG + (this.anteil || 0) : 999, d = U.uDruck.value;
    if (me && seit >= 0 && seit < WELLE_DAUER) {
      const s = druckfront(seit); d.set(me.x, me.z, s, Math.max(0, 1.1 - s / 95));
      for (let i = 0; i < Math.ceil(dt * 900); i++) { const a = z(0, 6.283), x = me.x + Math.cos(a) * s, q = me.z + Math.sin(a) * s, h = sim.welt.h(x, q), nass = h < 0; this.rauch.wirf(x, Math.max(h, 0) + z(0, 2.5), q, Math.cos(a) * 13, z(1, 7), Math.sin(a) * 13, nass ? [0.82, 0.87, 0.9] : [0.36, 0.29, 0.23], 0.55 * d.w + 0.15, z(2.2, 5), z(2, 4.5), 0.9); }
      this.beben = Math.max(this.beben, 1.2);
    } else d.w = Math.max(0, d.w - dt * 2);
    if (!o || this.nachglut <= 0) { U.uBrand.value.w = 0; this.feuerLicht.intensity = 0; return; }
    this.nachglut = Math.max(0, this.nachglut - dt / 75); const n = this.nachglut; U.uBrand.value.w = Math.min(1, n * 1.6);
    this.feuerLicht.position.set(o.x, o.y + 9 + Math.random(), o.z); this.feuerLicht.intensity = (n > 0.93 ? 900 * (n - 0.93) / 0.07 : 0) + 380 * n * (0.85 + 0.15 * Math.sin(U.uZeit.value * 11));
    // Pilzwolke: erst der Stiel, darüber quillt der Hut
    if (n > 0.8) { const st = (1 - n) / 0.2; for (let i = 0; i < Math.ceil(dt * 230 * (1 - st)); i++) { const a = z(0, 6.3), r = z(0, 5); this.rauch.wirf(o.x + Math.cos(a) * r, o.y + z(0, 8), o.z + Math.sin(a) * r, z(-1.5, 1.5), z(13, 21), z(-1.5, 1.5), st < 0.22 ? [0.55, 0.26, 0.11] : [0.21, 0.165, 0.14], 0.85, z(6, 11), z(12, 20), 0.22); const b = z(0, 6.3), w = z(5, 16); this.rauch.wirf(o.x + Math.cos(b) * 4, o.y + 44 + st * 22 + z(-4, 6), o.z + Math.sin(b) * 4, Math.cos(b) * w, z(-1, 5), Math.sin(b) * w, st < 0.3 ? [0.50, 0.27, 0.15] : [0.25, 0.20, 0.17], 0.8, z(9, 17), z(14, 24), 0.42); } }
    // einzelne Brände auf der Insel
    this.feuer ||= []; if (this.feuer.ort !== o) { this.feuer = []; this.feuer.ort = o; for (let i = 0; i < 260 && this.feuer.length < 60; i++) { const a = z(0, 6.3), r = z(9, 48), x = o.x + Math.cos(a) * r, q = o.z + Math.sin(a) * r; if (sim.welt.h(x, q) > 0.8) this.feuer.push([x, q, z(0.5, 1.6), z(0.15, 0.75)]); } }
    for (const [x, q, gr, bis] of this.feuer) if (n > bis && Math.random() < dt * 22) { const y = this.boden(x, q); this.glut.wirf(x + z(-gr, gr) * 0.6, y + 0.2, q + z(-gr, gr) * 0.6, z(-.4, .4), z(1.6, 4) * gr, z(-.4, .4), [1, z(0.32, 0.55), 0.09], 1, z(0.8, 1.9) * gr, z(0.5, 1.1)); if (Math.random() < 0.16) this.rauch.wirf(x, y + gr * 2, q, z(0.5, 2), z(2.5, 5), z(-.6, .6), [0.10, 0.09, 0.085], 0.55, z(2, 4) * gr, z(6, 11), 0.2); }
    // Glut und Asche rieseln vom Himmel
    for (let i = 0; i < Math.ceil(dt * 90 * n); i++) this.glut.wirf(z(-70, 70), z(25, 48), z(-70, 70), z(-1.5, 1.5), z(-6, -2.5), z(-1.5, 1.5), [1, 0.45, 0.12], 0.8, z(0.15, 0.35), z(4, 8));
  }
  brockenFliegen(dt) {
    const m = this.m ||= new THREE.Matrix4(), e = new THREE.Euler(), q = new THREE.Quaternion(), p = new THREE.Vector3(), g = new THREE.Vector3(); let n = 0;
    for (const b of this.brocken) {
      b.t += dt; b.vy -= 15 * dt; b.x += b.vx * dt; b.y += b.vy * dt; b.z += b.vz * dt; const h = this.boden(b.x, b.z);
      if (b.y < h && b.vy < 0) { b.weg = true; this.ausbruch(b.x, h + 0.2, b.z, 12, [1, 0.55, 0.2], 6, 0.5, 0.9, 12); this.staub(b.x, h, b.z, 5, this.sim.welt.h(b.x, b.z) < 0 ? [0.85, 0.9, 0.93] : [0.3, 0.25, 0.2], 3, 2.2 * b.r, 2.5, 0.6); this.beben = Math.max(this.beben, 0.25); continue; }
      if (Math.random() < dt * 34) this.rauch.wirf(b.x, b.y, b.z, 0, 0.4, 0, [0.22, 0.19, 0.17], 0.5, 1.1 * b.r, z(1.4, 3)); if (Math.random() < dt * 60) this.glut.wirf(b.x, b.y, b.z, z(-1, 1), z(-1, 1), z(-1, 1), [1, 0.5, 0.14], 1, 1.2 * b.r, 0.6);
      m.compose(p.set(b.x, b.y, b.z), q.setFromEuler(e.set(b.t * 4 + b.w, b.t * 3, b.w)), g.setScalar(b.r)); this.brockenNetz.setMatrixAt(n++, m);
    }
    this.brocken = this.brocken.filter((b) => !b.weg); this.brockenNetz.count = n; this.brockenNetz.visible = n > 0; this.brockenNetz.instanceMatrix.needsUpdate = true;
  }

  // Einmalige Zeichen aus der Simulation
  signal(s) {
    const y = this.boden(s.x, s.z);
    switch (s.typ) {
      case 'blitz': this.blitz(s.x, s.z); break;
      case 'beziehung': if (this.tempo < 4) this.zeichen.neu(s, this.auge, y); break;      // Herz und Wölkchen, alles andere bleibt still
      case 'stimme': this.stimme(s.x, s.z, s.ton); break;
      case 'meteor': this.ton.anflug(); break;
      case 'posse': { const d = Math.hypot(this.auge.x - s.x, this.auge.z - s.z, this.auge.y - y); if (d < 30) this.ton.posse(s.art, 1 - d / 34); break; }
      case 'andacht': if (!this.ton.chorDa) this.ton.glocke(); break;
      case 'beschuss': this.ausbruch(s.x, y + 0.4, s.z, 190, [1, 0.55, 0.18], 13, 0.8, 1.3, 14, 1.2); this.staub(s.x, y, s.z, 26, [0.22, 0.18, 0.15], 6, 4, 6, 0.75); this.ring(s.x, s.z, 0xffc080, 8, 0.6); this.beben = Math.max(this.beben, 0.7 * Math.exp(-Math.hypot(this.auge.x - s.x, this.auge.y - y, this.auge.z - s.z) / 60)); this.blitzLicht = Math.max(this.blitzLicht, 0.5); this.blitzQuelle.position.set(s.x, y + 5, s.z); this.ton.donner(1.1 * Math.exp(-Math.hypot(this.auge.x - s.x, this.auge.z - s.z) / 80)); break;
      case 'opferannahme': this.saeule(s.x, s.z, 0xffdf9a, 3.4, 4.5); this.ring(s.x, s.z, 0xffdf9a, 9, 2); for (let i = 0; i < 240; i++) { const a = z(0, 6.3), r = z(0, 3); this.glut.wirf(s.x + Math.cos(a) * r, y + z(0, 0.6), s.z + Math.sin(a) * r, z(-.3, .3), z(1.5, 7), z(-.3, .3), [1, 0.82, 0.42], 0.9, z(0.15, 0.4), z(1.5, 4), -0.4); } this.ton.akkord(); break;
      case 'aufstand': for (let i = 0; i < 26; i++) { const a = z(0, 6.3), r = z(1, 9); this.staub(s.x + Math.cos(a) * r, this.boden(s.x + Math.cos(a) * r, s.z + Math.sin(a) * r), s.z + Math.sin(a) * r, 2, [0.2, 0.17, 0.15], 1.5, 1.6, 4, 0.5); } this.ausbruch(s.x, y + 1, s.z, 90, [1, 0.5, 0.15], 6, 0.6, 1.6, 6); this.ton.menge('furcht', 1); break;
      case 'einschlag': this.einschlag(s); break;
      case 'einsturz': this.staub(s.x, y, s.z, 16, [0.45, 0.40, 0.34], 3, 2, 3.2, 0.6); if ((this.letzterSturz || 0) < U.uZeit.value - 0.25) { this.letzterSturz = U.uZeit.value; this.ton.einsturz(); } break;
      case 'tod': if (s.grund === 'lava' || s.grund === 'blitz' || s.grund === 'feuersturm') this.ausbruch(s.x, y + 0.3, s.z, 5, [1, 0.5, 0.2], 2, 0.3, 0.7); else if (s.grund === 'krieg') this.staub(s.x, y, s.z, 3, [0.35, 0.05, 0.03], 1, 0.8, 1.4, 0.6); break;
      case 'kampf': this.ausbruch(s.x, y + 0.7, s.z, 6, [1, 0.85, 0.6], 3, 0.22, 0.4, 8); break;
      case 'technik': this.ausbruch(s.x, y + 2, s.z, 60, [1, 0.85, 0.5], 4, 0.4, 2.2, -0.6, 1.6); this.ton.glocke(); break;
      case 'gruendung': this.ausbruch(s.x, y + 0.5, s.z, 40, [1, 0.6, 0.25], 2.4, 0.35, 2, -1); this.ton.glocke(); break;
      case 'zeitalter': this.ton.akkord(); break;
      case 'erwachen': case 'vollendet': this.fest = 12; this.ton.akkord(); break;
      case 'funke': this.saeule(s.x, s.z, 0xffe6ae, 8, 5); this.ton.akkord(); break;
      case 'heilung': this.ring(0, 0, 0x9ff5c0, 75, 3.2); for (const w of this.sim.wesen) { const b = this.boden(w.x, w.z); for (let i = 0; i < 3; i++) this.glut.wirf(w.x + z(-.5, .5), b + z(0, 1), w.z + z(-.5, .5), 0, z(0.8, 2), 0, [0.5, 1, 0.65], 0.9, 0.4, z(1.2, 2.6)); } this.ton.akkord(); break;
      case 'leben': this.saeule(s.x, s.z, 0x9fe0ff, 6, 4); this.ring(s.x, s.z, 0x9fe0ff, 14, 2); this.ton.glocke(); break;
      case 'manna': this.saeule(s.x, s.z, 0xffd27a, 11, 5); this.ton.glocke(); break;
      case 'seuche': this.staub(s.x, y + 0.6, s.z, 110, [0.30, 0.42, 0.10], 9, 4.5, 8, 0.42); this.ton.tief(); break;
      case 'beben': this.beben = 2.6; for (let i = 0; i < 60; i++) { const x = z(-50, 50), q = z(-50, 50); if (this.sim.welt.h(x, q) > 0.5) this.staub(x, this.boden(x, q), q, 3, [0.42, 0.36, 0.29], 2.5, 2.6, 4, 0.5); } this.ton.donner(2.4); break;
      case 'erdrutsch': this.rutschBahn = s.bahn; this.beben = Math.max(this.beben, 0.6); this.ton.donner(1.8); break;
      case 'tsunami': case 'flut': this.ton.welle(); break;
      case 'vulkan': this.beben = 1.2; this.ton.donner(2.4); break;
      case 'duerre': case 'eiszeit': case 'klimawandel': this.ton.tief(); break;
      case 'regen': case 'fruchtbarkeit': case 'wandel': this.ton.glocke(); break;
      default: this.gewalten.start(s);
    }
  }

  bild(dt, kamera, erde, hoehePx) {
    this.auge.copy(kamera.position);
    const sim = this.sim, zeit = U.uZeit.value, wie = (typ) => sim.effekte.find((e) => e.typ === typ), tag = 1 - U.uNacht.value;
    const px = hoehePx / (2 * Math.tan(kamera.fov * Math.PI / 360));
    this.glut.u.uPx.value = this.rauch.u.uPx.value = px; this.rauch.u.uTag.value = (0.10 + 0.90 * tag) * (1 - 0.72 * U.uDunkel.value); this.regenU.uTag.value = tag;
    const sanft = (u, ziel, k = 2) => { u.value += (ziel - u.value) * Math.min(1, dt * k); };
    sanft(U.uMeer, pegel(sim), 5); sanft(U.uEis, sim.eis, 1); sanft(U.uWarm, sim.erwaermung, 1); sanft(U.uNass, sim.nass, 1.5); sanft(U.uAusbreitung, sim.ausbreitung, 0.8);
    sanft(erde.himmelU.uWandel, wie('wandel') ? 1 : 0, 0.8);
    // Sturm für Bäume und Laub: Hurrikan voll, Gewitter ein wenig; der nächste Tornado wirbelt im Kreis
    { const S = U.uSturm.value, W = U.uWirbel.value, ziel = Math.max(sim.sturm || 0, wie('gewitter') ? 0.3 * Math.min(1, sim.nass * 1.6) : 0); S.x += (ziel - S.x) * Math.min(1, dt * 0.8); let t = null, bd = 1e9; for (const e of sim.effekte) if (e.typ === 'tornado') { const d = Math.hypot(e.x - this.auge.x, e.z - this.auge.z); if (d < bd) { bd = d; t = e; } }
      if (t) { if (W.w < 0.01) W.set(t.x, t.z, 16, W.w); W.x += (t.x - W.x) * Math.min(1, dt * 6); W.y += (t.z - W.y) * Math.min(1, dt * 6); } W.w += ((t ? Math.min(1, t.stark ?? 1) : 0) - W.w) * Math.min(1, dt * 1.2); }
    // Wo der Tornado entlangzieht, reißt er Bäume aus oder knickt sie kahl um
    { const t = sim.effekte.find((e) => e.typ === 'tornado' && (e.stark ?? 0) > 0.4); if (t && !this.verwuesten && (this.reisst = (this.reisst || 0) - dt) < 0) { this.reisst = 0.35; this.verwuesten = { x: t.x, z: t.z, weg: 1.8, kahl: 6 }; } }

    // Regen, Schnee, Wolken
    const eis = U.uEis.value, nass = U.uNass.value;
    this.regenU.uStark.value = nass * (1 - eis); this.schneeU.uStark.value = Math.max(0, eis - 0.15) * 0.8;
    this.regen.visible = nass > 0.02; this.schnee.visible = eis > 0.16;
    const wolkig = Math.max(nass, eis * 0.35, Math.min(1, this.blitzLicht * 2) * 0.5);
    for (const w of this.wolken) { const o = w.material.opacity += (wolkig * 0.8 - w.material.opacity) * Math.min(1, dt * 1.4); w.visible = o > 0.01; if (w.visible) { w.position.x += dt * 0.7; if (w.position.x > 95) w.position.x = -95; const h = 0.07 + 0.5 * tag; w.material.color.setRGB(h, h * 1.03, h * 1.08); } }

    // Vulkan
    const vu = wie('vulkan');
    let lava = 0;
    if (vu) {
      const t = 1 - vu.rest / vu.dauer; lava = smoothstep(t, 0, 0.3) * (1 - smoothstep(t, 0.82, 1));
      const y = sim.welt.h(VULKAN.x, VULKAN.z) + 1, n = Math.ceil(dt * 160 * lava);
      for (let i = 0; i < n; i++) { const a = z(0, 6.3), s = z(0, 5.5); this.glut.wirf(VULKAN.x, y, VULKAN.z, Math.cos(a) * s, z(9, 19), Math.sin(a) * s, [1, z(0.25, 0.5), 0.06], 1, z(0.35, 0.95), z(1.4, 2.8), 12); }
      for (let i = 0; i < Math.ceil(dt * 26); i++) this.rauch.wirf(VULKAN.x + z(-2, 2), y + 3, VULKAN.z + z(-2, 2), z(1, 5), z(4, 8), z(-1.5, 1.5), [0.13, 0.11, 0.10], 0.5, z(3.5, 6.5), z(7, 12), 0.14);
      this.beben = Math.max(this.beben, 0.16 * lava);
    }
    sanft(U.uLava, lava, 1.5); sanft(U.uAsche, lava, 0.7);
    this.licht.intensity = U.uLava.value * (900 + Math.sin(zeit * 13) * 130);

    // Meteorit im Anflug
    const alleMe = sim.effekte.filter((e) => e.typ === 'meteor'), me = alleMe.findLast((e) => e.rest <= e.dauer - ANFLUG) || alleMe[0], flug = alleMe.filter((e) => e.rest > e.dauer - ANFLUG); this.steine ||= [[this.stein, this.huelle]];
    for (const [a, b] of this.steine) a.visible = b.visible = false;
    flug.slice(0, 4).forEach((me, nr) => {
      if (!this.steine[nr]) { const p = [this.stein.clone(), this.huelle.clone()]; this.steine.push(p); this.szene.add(...p); } const [stein, huelle] = this.steine[nr], k = Math.min(1, (me.dauer - me.rest + (this.anteil || 0)) / ANFLUG), w = k * k, y = this.boden(me.x, me.z), von = this.von ||= new THREE.Vector3(430, 205, -315), x = me.x + von.x * (1 - w), q = me.z + von.z * (1 - w), h = y + von.y * (1 - w), ri = von.clone().normalize();
      stein.visible = huelle.visible = true; stein.position.set(x, h, q); stein.rotation.set(zeit * 1.3 + nr, zeit * 0.9, 0); huelle.position.set(x, h, q); huelle.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), ri); huelle.scale.setScalar(5.4 + w * 1.2 + Math.random() * 0.25);
      this.feuerLicht.position.set(x, h, q); this.feuerLicht.intensity = 2600 * w + 300; this.beben = Math.max(this.beben, w * 0.7);
      for (let i = 0; i < Math.ceil(dt * 900); i++) { const t = z(0, 30), a = new THREE.Vector3().randomDirection().multiplyScalar(z(0, 3.4)); this.glut.wirf(x + ri.x * t + a.x, h + ri.y * t + a.y, q + ri.z * t + a.z, a.x * 1.6, a.y * 1.6 + 2, a.z * 1.6, [1, z(0.35, 0.8), z(0.08, 0.4)], 1, z(1.5, 5), z(0.5, 1.8)); }
      for (let i = 0; i < Math.ceil(dt * 170); i++) { const t = z(8, 40); this.rauch.wirf(x + ri.x * t, h + ri.y * t, q + ri.z * t, z(-2, 2), z(0, 2), z(-2, 2), [0.24, 0.20, 0.18], 0.65, z(5, 10), z(7, 13), 0.5); }
    });
    this.nachbeben(dt, me); this.brockenFliegen(dt); this.blende = Math.max(0, this.blende - dt * 1.5);
    sanft(U.uDunkel, sim.dunkel || 0, 0.5);

    // Tsunami
    const ts = wie('tsunami');
    if (ts) {
      const f = wellenfront(Math.min(1, 1 - (ts.rest - (this.anteil || 0)) / ts.dauer)); U.uWelle.value.set(ts.dx, ts.dz, f.s, f.hoehe);
      if (f.hoehe > 1) for (let i = 0; i < Math.ceil(dt * 260); i++) { const q = z(-70, 70), x = ts.dx * (f.s + 1) - ts.dz * q, zz = ts.dz * (f.s + 1) + ts.dx * q; if (sim.welt.h(x, zz) < f.hoehe) this.rauch.wirf(x, f.hoehe * z(0.6, 1) + kruemmung(x, zz), zz, ts.dx * 9, z(0.5, 3), ts.dz * 9, [0.85, 0.92, 0.95], 0.5, z(0.8, 2.2), z(0.6, 1.5)); }
      this.beben = Math.max(this.beben, 0.1 * f.hoehe / 7);
    } else U.uWelle.value.w = 0;

    // Erdrutsch
    const er = wie('erdrutsch');
    if (er) {
      const t = 1 - er.rest / er.dauer, i = Math.min(er.bahn.length - 1, Math.floor(t * 1.3 * er.bahn.length)), [x, q] = er.bahn[i], y = this.boden(x, q);
      for (let k = 0; k < Math.ceil(dt * 150); k++) this.rauch.wirf(x + z(-3.4, 3.4), y + z(0, 1.2), q + z(-3.4, 3.4), z(-2, 2), z(0.5, 3), z(-2, 2), [0.30, 0.22, 0.15], 0.75, z(1.2, 3.4), z(1.5, 4));
      this.beben = Math.max(this.beben, 0.3);
    }
    // Segen, der länger dauert
    for (const ma of sim.effekte) if (ma.typ === 'manna') for (let i = 0; i < Math.ceil(dt * 110); i++) { const a = z(0, 6.3), d = ma.r * Math.sqrt(Math.random()); this.glut.wirf(ma.x + Math.cos(a) * d, this.boden(ma.x, ma.z) + 20, ma.z + Math.sin(a) * d, 0, -7, 0, [1, 0.8, 0.4], 0.9, 0.5, 2.8); }
    const fr = wie('fruchtbarkeit'), wa = wie('wandel');
    if (fr || wa) for (let i = 0; i < Math.ceil(dt * 70); i++) { const x = z(-62, 62), q = z(-62, 62); this.glut.wirf(x, this.boden(x, q) + 0.3, q, z(-.4, .4), z(0.6, 1.8), z(-.4, .4), fr && (!wa || i % 2) ? [1, 0.55, 0.68] : [0.6, 0.45, 1], 0.75, 0.4, z(2, 4.5)); }

    this.gewalten.bild(dt, kamera, erde);

    // Andacht
    let chor = 0;
    for (const v of sim.voelker) if (v.andacht > 0 && v.altar) {
      const d = Math.hypot(kamera.position.x - v.altar.x, kamera.position.y - this.boden(v.altar.x, v.altar.z), kamera.position.z - v.altar.z); chor = Math.max(chor, Math.exp(-d / 48));
      if (Math.random() < dt * 16) { const a = z(0, 6.3), r = v.altar.r + z(0, 3); this.glut.wirf(v.altar.x + Math.cos(a) * r, this.boden(v.altar.x, v.altar.z) + 0.6, v.altar.z + Math.sin(a) * r, z(-.15, .15), z(0.5, 1.5), z(-.15, .15), [1, 0.78, 0.38], 0.6, z(0.14, 0.3), z(3, 6), -0.12); }
    }
    if (sim.auge?.beter > 3) chor = Math.max(chor, 0.6);      // Wer angesehen wird, singt für dich
    if (this.laeuft) this.ton.gesang(chor);
    // Rauch aus Schloten und Feuerstellen
    for (const r of this.rauchQuellen || []) if (Math.random() < dt * (r.klein ? 2.2 : 5)) {
      if (r.klein) { this.rauch.wirf(r.x, r.y, r.z, z(0.2, 0.6), z(0.8, 1.4), z(-.2, .2), [0.5, 0.48, 0.46], 0.22, 0.7, 3, 0.3); this.glut.wirf(r.x, r.y - 0.3, r.z, z(-.2, .2), z(0.6, 1.4), z(-.2, .2), [1, 0.5, 0.15], 0.9, 0.5, 0.8); }
      else this.rauch.wirf(r.x + z(0, .5), r.y, r.z - 0.6, z(0.8, 1.8), z(1.2, 2.2), z(-.3, .3), [0.17, 0.16, 0.16], 0.5, 1.3, z(5, 8), 0.25);
    }
    // Raketenstarts
    if (this.rampen?.length && Math.random() < dt * 0.05) { const r = this.rampen[Math.floor(Math.random() * this.rampen.length)]; if (this.startFrei(r)) this.start(r); }
    if (this.fest > 0) { this.fest -= dt; if (Math.random() < dt * 2.4) { const v = sim.voelker[Math.floor(Math.random() * sim.voelker.length)]; if (v) this.feuerwerk(v.x, this.boden(v.x, v.z), v.z, 2); } }

    const st = U.uStimme.value; if (st.w > 0) { st.z += dt * 34; st.w = Math.max(0, 1 - st.z / 130); }
    // Schonung der Augen: Das ganze Bild wird nie öfter als zweimal je Sekunde heller, egal wie viele Blitze und Schläge zusammenkommen
    this.blitzLicht = Math.max(0, this.blitzLicht - dt * 3.2); this.blitzSeit = (this.blitzSeit ?? 9) + dt; const hell = Math.min(1, this.blitzLicht); if (hell > this.blitzSicht + 0.04) { if (this.blitzSeit > 0.5) { this.blitzSicht = hell; this.blitzSeit = 0; } else this.blitzSicht = Math.max(0, this.blitzSicht - dt * 1.2); } else this.blitzSicht = hell;
    U.uBlitzL.value = Math.min(0.32, this.blitzSicht * this.blitzSicht * 0.34); this.blitzQuelle.intensity = this.blitzSicht * 1100;
    this.beben = Math.max(0, this.beben - dt * 0.9); if (SANFT.an) { this.beben = Math.min(this.beben, 0.12); U.uBlitzL.value *= 0.35; this.blitzQuelle.intensity *= 0.35; this.blitzSicht *= 0.8; this.blende = Math.min(this.blende, 0.06); }
    for (const k of this.kurz) { k.t += dt; const q = Math.min(1, k.t / k.dauer); k.fn(q); if (q >= 1) { this.szene.remove(k.objekt); k.objekt.geometry.dispose(); const m = k.objekt.material, s = m.fragmentShader || m.type; if ((this.vorrat ||= new Map()).has(s)) m.dispose(); else this.vorrat.set(s, m); } }      // je Art einen Stoff behalten, sonst wirft Three.js den Shader weg und übersetzt ihn beim nächsten Blitz neu
    this.kurz = this.kurz.filter((k) => k.t < k.dauer);
    this.glut.schicke(); this.rauch.schicke(); this.zeichen.bild(dt, kamera);
  }
  // Gestartet wird nur, wenn in den nächsten elf Sekunden niemand über die Rampe fliegt
  startFrei(r) { const s = this.sim, o = {}; for (const f of s.fahrten || []) if (MITTEL[f.art].wo === 'luft') for (let t = 0; t <= 120; t += 4) { fahrtOrt(s, f, s.takt + t * Math.max(1, this.tempo || 1), o); if (o.teil !== 'fort' && o.teil !== 'da' && Math.hypot(o.x - r.x, o.z - r.z) < 13) return false; } return !s.zufaelle?.some((z) => z.flug && z.phase === 0 || z.rakete && z.phase < 2); }
  start(r) {
    const m = new THREE.Mesh(new THREE.ConeGeometry(0.4, 3.8, 10), new THREE.MeshStandardMaterial({ color: 0xf2f4f3 }));
    this.ton.donner(0.4);
    this.zeige(m, 11, (k) => { const t = k * 11, h = 0.5 * 3.6 * t * t; m.position.set(r.x + h * 0.1, r.y + 1.9 + h, r.z); m.rotation.z = -Math.min(0.5, h * 0.002); for (let i = 0; i < 4; i++) this.glut.wirf(m.position.x, m.position.y - 2, r.z, z(-1, 1), z(-9, -4), z(-1, 1), [1, z(0.5, 0.8), 0.3], 1, 1.3, z(0.3, 0.8)); if (Math.random() < 0.6) this.rauch.wirf(m.position.x, m.position.y - 3, r.z, z(-1.5, 1.5), z(-1, 0), z(-1.5, 1.5), [0.8, 0.8, 0.8], 0.5, 1.8, 4); });
  }
}
