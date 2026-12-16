// Darstellung aller Lebewesen: je Form ein Instanz-Netz, Bewegung der Gliedmaßen im Shader.
import * as THREE from 'three';
import { U, RAUSCHEN, BEULE, kruemmung } from './gemeinsam.js';
import { netzAus, mensch, saeuger, amphibie, fisch, faerbe, verbinde } from './koerper.js';
import { G } from '../sim/gene.js';
import { MODELLE, BILD, HAUTMUSTER } from './saurier.js';
import { sichtbar } from '../sim/weltreiche.js';
import { GUETE } from './guete.js';

const MAX = 460, { clamp } = THREE.MathUtils;

const GELENKE = /* glsl */`
attribute vec3 aArt; attribute vec4 aG1, aG2, iBew; attribute vec3 iHaut; attribute vec2 iPose;
varying vec3 vObj; varying vec3 vArt; varying vec3 vMuster;
void dreh(inout vec3 p, inout vec3 n, vec2 um, float w){ float c = cos(w), s = sin(w); p.yz -= um; p.yz = vec2(p.y*c - p.z*s, p.y*s + p.z*c) + um; n.yz = vec2(n.y*c - n.z*s, n.y*s + n.z*c); }
void bewege(inout vec3 p, inout vec3 n){
  if (aG1.z > 8.0) { float a = max(0.6 - p.z, 0.0); p.x += sin(p.z * 5.0 + iBew.x) * a * a * 0.17 * iBew.w; n.x -= 0.0; return; }
  if (aG1.z > 4.5 && aG1.z < 5.5) { // Flügelschlag: innen und außen mit Verzögerung
    float s = sign(p.x), d = max(abs(p.x) - aG1.x, 0.0), w1 = 0.10 + 0.52 * sin(iBew.x) * iBew.y, w2 = w1 - 0.08 + 0.45 * sin(iBew.x - 1.1) * iBew.y, innen = min(d, 1.4), aussen = max(d - 1.4, 0.0); p.y += sin(w1) * innen + sin(w2) * aussen; p.x = s * (aG1.x + cos(w1) * innen + cos(w2) * aussen); return; }
  if (aG1.z > 6.0) { p.z += sin(iBew.x * 2.0 + p.z * 13.0) * 0.06 * aG1.w; return; }
  // iPose: x = Arme heben (0 bis 1), y = knien (0 bis 1)
  float arm = step(1.3, aG1.x), bein = step(0.5, aG1.x) * (1.0 - arm);
  if (aG2.z != 0.0) dreh(p, n, aG2.xy, aG2.z * max(sin(iBew.x + aG2.w), 0.0) * iBew.y + (arm > 0.5 ? -0.35 * iPose.x : 0.0) + bein * smoothstep(0.0, 0.2, abs(aG2.z)) * 1.62 * iPose.y);
  if (aG1.z != 0.0) dreh(p, n, aG1.xy, aG1.z * sin(iBew.x + aG1.w) * iBew.y - arm * smoothstep(0.0, 0.3, abs(aG1.z)) * 2.75 * iPose.x);
  if (iBew.z != 0.0) { float o = max(smoothstep(0.86, 1.12, position.y), arm); dreh(p, n, vec2(0.95, 0.0), iBew.z * o); }
  #ifdef SAURIER
    p.x += sin(iBew.x * 0.5 - p.z * 0.32) * 0.42 * smoothstep(1.2, 8.0, abs(p.z)) * iBew.w;
  #endif
}`;

// Zeichnung je Tierart (iHaut ist bei Tieren frei): x = glatt, Streifen, Flecken oder Sattel, y = Stärke, z = Schmuck
const ZEICHNUNG = /* glsl */`varying vec3 vMuster;
vec3 zeichne(vec3 c, float takt, float tief, float hoch){ if (vMuster.y < 0.01) return c; float d = 0.0;
  if (vMuster.x > 2.5) d = smoothstep(tief, hoch, vObj.y); else if (vMuster.x > 1.5) d = smoothstep(0.50, 0.60, n3(vObj * takt * 0.42)); else if (vMuster.x > 0.5) d = smoothstep(0.1, 0.5, sin(vObj.z * takt + n3(vObj * 5.0) * 3.0));
  c *= 1.0 + 0.15 * vMuster.z; return mix(c, c * 0.24, d * vMuster.y); }`;

const MUSTER = {
  mensch: /* glsl */`float g = n3(vObj * 46.0) * 0.6 + n3(vObj * vec3(150.0, 20.0, 150.0)) * 0.4; float stoff = smoothstep(0.4, 0.8, vArt.x); c *= mix(0.93 + 0.14 * g, 0.72 + 0.5 * g, stoff); falte = (n3(vObj * vec3(26.0, 7.0, 26.0)) * 0.02 + g * 0.004) * stoff; rauh = mix(0.74, 0.95, stoff);`,
  fell: /* glsl */`c = zeichne(c, 22.0, 0.55, 0.95); float h = n3(vObj * vec3(95.0, 60.0, 26.0)), gr = n3(vObj * 5.0); c *= (0.62 + 0.62 * h) * (0.8 + 0.4 * gr); c = mix(c, c * 0.62, smoothstep(0.86, 1.05, vObj.y) * 0.6); falte = h * 0.012; rauh = 0.96;`,
  schuppen: /* glsl */`c = zeichne(c, 26.0, -0.02, 0.12); vec2 q = vec2(vObj.z * 30.0, vObj.y * 34.0); q.x += floor(mod(floor(q.y), 2.0)) * 0.5; vec2 f = fract(q) - vec2(0.35, 0.5); float s = smoothstep(0.62, 0.35, length(f * vec2(0.9, 1.0)));
    float flanke = smoothstep(0.0, 0.5, vArt.x); c *= mix(1.0, 0.68 + 0.5 * s, flanke); c = mix(c, c * 0.32, smoothstep(0.03, 0.16, vObj.y)); c = mix(c, c * 0.5, smoothstep(0.55, 0.72, n3(vObj * vec3(3.0, 4.0, 13.0))) * flanke); c += 0.10 * s * flanke; falte = s * 0.006; rauh = 0.26;`,
  haut: /* glsl */`c = zeichne(c, 24.0, 0.14, 0.3); float fl = smoothstep(0.52, 0.66, n3(vObj * 12.0)), w = n3(vObj * 60.0); c *= 0.8 + 0.4 * w; c = mix(c, c * 0.26, fl * smoothstep(0.1, 0.2, vObj.y) * vArt.x); falte = w * 0.008; rauh = 0.34;`,
  saurier: HAUTMUSTER,
  zelle: /* glsl */`float w = n3(vObj * 24.0); c *= 0.8 + 0.4 * w; falte = w * 0.01; rauh = 0.35;`,
};

function material(muster) {
  const m = new THREE.MeshStandardMaterial({ vertexColors: true, side: muster === 'schuppen' || muster === 'saurier' ? THREE.DoubleSide : THREE.FrontSide }); if (muster === 'saurier') m.defines.SAURIER = 1;
  m.onBeforeCompile = (s) => {
    s.vertexShader = s.vertexShader.replace('#include <common>', `#include <common>\n${GELENKE}`)
      .replace('#include <beginnormal_vertex>', 'vec3 objectNormal = normal, gP = position; bewege(gP, objectNormal); vObj = position; vArt = aArt; vMuster = iHaut;')
      .replace('#include <begin_vertex>', 'vec3 transformed = gP;')
      .replace('#include <color_vertex>', `vColor = vec4(color + iHaut * aArt.z, 1.0);
        #ifdef USE_INSTANCING_COLOR
          vColor.rgb += instanceColor.rgb * aArt.x;
        #endif`);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\nvarying vec3 vObj, vArt; float falte, rauh; ${RAUSCHEN} ${BEULE} ${['fell', 'haut', 'schuppen'].includes(muster) ? ZEICHNUNG : ''}`)
      .replace('#include <color_fragment>', `diffuseColor *= vColor; { vec3 c = diffuseColor.rgb; ${MUSTER[muster]} diffuseColor.rgb = c; }`)
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor = rauh;')
      .replace('#include <normal_fragment_maps>', 'normal = beule(normal, falte, 1.0);');
  };
  return m;
}
function schattenMaterial(saurier) {
  const m = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, side: saurier ? THREE.DoubleSide : THREE.FrontSide }); if (saurier) m.defines = { ...m.defines, SAURIER: 1 };
  m.onBeforeCompile = (s) => { s.vertexShader = s.vertexShader.replace('#include <common>', `#include <common>\n${GELENKE}`).replace('#include <begin_vertex>', 'vec3 transformed = position, egal = normal; bewege(transformed, egal);'); };
  return m;
}
// Durchscheinende Zellhaut: klar in der Mitte, dichter am Rand, körniges Plasma
function hautMaterial() {
  const m = new THREE.MeshStandardMaterial({ vertexColors: true, transparent: true, depthWrite: false, roughness: 0.14, envMapIntensity: 1.6 });
  m.onBeforeCompile = (s) => {
    s.vertexShader = s.vertexShader.replace('#include <common>', `#include <common>\n${GELENKE}`)
      .replace('#include <begin_vertex>', 'vObj = position; vArt = aArt; vec3 transformed = position + normal * (sin(iBew.x * 0.45 + position.z * 8.0) * 0.016 + sin(iBew.x * 0.3 + position.x * 11.0) * 0.010);')
      .replace('#include <color_vertex>', 'vColor = vec4(1.0);\n#ifdef USE_INSTANCING_COLOR\n vColor.rgb *= instanceColor.rgb;\n#endif');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\nvarying vec3 vObj, vArt; ${RAUSCHEN}`)
      .replace('#include <color_fragment>', 'diffuseColor.rgb = vColor.rgb * (0.75 + 0.6 * n3(vObj * 17.0));')
      .replace('#include <opaque_fragment>', `float rand = pow(1.0 - abs(dot(normal, normalize(vViewPosition))), 1.7); float korn = smoothstep(0.56, 0.74, n3(vObj * 26.0));
        diffuseColor.a = clamp(0.24 + 0.22 * korn + 0.72 * rand, 0.0, 0.96); outgoingLight += vColor.rgb * rand * 0.18;
        #include <opaque_fragment>`);
  };
  return m;
}

function zelle() {
  const W = { f: '#ffffff', ton: 1 };
  const haut = netzAus([{ a: [0, 0, -0.36], b: [0, 0, 0.02], r: 0.15, r2: 0.25, k: 0.1, ...W }, { a: [0, 0, 0.02], b: [0.03, 0, 0.36], r: 0.25, r2: 0.15, k: 0.1, ...W }], 0.045);
  const t = [], k = (r, x, y, z, f, ton, d = 2, s = [1, 1, 1]) => t.push(faerbe(new THREE.IcosahedronGeometry(r, d).scale(...s).translate(x, y, z), f, ton));
  k(0.105, -0.03, 0, -0.03, '#8d5a86', 0.2, 2, [1, 0.9, 1.35]); k(0.04, 0.05, 0.05, 0.03, '#5c2f57', 0.1);
  k(0.055, 0.02, 0.03, 0.27, '#e8f6f2', 0.1); k(0.05, 0.01, 0.03, -0.29, '#e8f6f2', 0.1);
  let q = 7; const z = () => ((q = (q * 16807) % 2147483647) / 2147483647);
  for (let i = 0; i < 13; i++) { const a = z() * 6.3, d = 0.06 + z() * 0.11; k(0.016 + z() * 0.022, Math.cos(a) * d, Math.sin(a) * d * 0.8, -0.28 + z() * 0.55, ['#7a8f2e', '#a9772b', '#4f7a3a'][i % 3], 0.15, 1); }
  // Wimpernkleid
  const p = haut.attributes.position, n = haut.attributes.normal, v = new THREE.Vector3(), r = new THREE.Vector3(), oben = new THREE.Vector3(0, 1, 0);
  for (let i = 0; i < p.count; i += Math.max(1, Math.floor(p.count / 190))) {
    v.fromBufferAttribute(p, i); r.fromBufferAttribute(n, i); r.z -= 0.35; r.normalize();
    const g = new THREE.ConeGeometry(0.0062, 0.085, 3, 1, true).translate(0, 0.042, 0); g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(oben, r)).translate(v.x, v.y, v.z);
    faerbe(g, '#f4fbf4', 0.5); const j = g.attributes.aG1, gp = g.attributes.position; for (let e = 0; e < j.count; e++) j.setXYZW(e, 0, 0, 7, Math.min(1, v.distanceTo(r.fromBufferAttribute(gp, e)) / 0.085)); t.push(g);
  }
  return { haut, kern: verbinde(t) };
}
// Kolonie nach dem Vorbild von Volvox: Hunderte Zellen auf einer Hohlkugel, Tochterkugeln im Inneren
function kolonie() {
  const haut = faerbe(new THREE.SphereGeometry(0.5, 32, 22), '#ffffff', 1), t = [];
  for (let i = 0; i < 170; i++) { const y = 1 - (2 * (i + 0.5)) / 170, r = Math.sqrt(1 - y * y), a = i * 2.39996; t.push(faerbe(new THREE.SphereGeometry(0.027, 5, 4).translate(Math.cos(a) * r * 0.485, y * 0.485, Math.sin(a) * r * 0.485), '#b9d96a', 0.55)); }
  for (const [x, y, z, r] of [[0.13, 0.04, 0.12, 0.13], [-0.16, -0.06, 0.06, 0.11], [0.02, 0.1, -0.18, 0.12], [-0.06, -0.18, -0.06, 0.09], [0.2, -0.1, -0.1, 0.08]]) t.push(faerbe(new THREE.SphereGeometry(r, 14, 10).translate(x, y, z), '#5f8f36', 0.35));
  return { haut, kern: verbinde(t) };
}

// Frühe Völker färben alles in ihrer Farbe, in der Moderne trägt jeder, was er will
const STOFFE = ['#c9c3b6', '#2b3444', '#6e7f8f', '#8a3b2e', '#39513a', '#b79a5b', '#4a4a4f', '#dcd9d2', '#54708c', '#7a5566', '#1f2226', '#a8593a'].map((f) => new THREE.Color(f));
function kleid(c, v, zufall) { const z = zufall - Math.floor(zufall), q = (zufall * 7.31) % 1; if ((v.stufe || 0) >= 4) { if (z > 0.3) c.copy(STOFFE[Math.floor(q * STOFFE.length)]); } else c.lerp(STOFFE[q < 0.5 ? 0 : 5], z * 0.45); c.multiplyScalar(0.75 + q * 0.5); }
const HAUTTOENE = ['#8a5a3c', '#a87350', '#6b4430', '#c08a64', '#54352a', '#d0a17c', '#7a4d35'].map((f) => new THREE.Color(f));

// Jede Tierart hat ihre Farbe und Zeichnung, jedes Tier weicht ein wenig davon ab
const KAHL = new THREE.Color(0, 0, 0), KERAMIK = new THREE.Color(0.86, 0.9, 0.94), TUERKIS = new THREE.Color('#1f8f92'), zeichnung = new THREE.Color();
function farbton(g, art) { let f = g[G.FARBE]; if (art) { const a = art.gene[G.FARBE]; let d = f - a; d -= Math.round(d); f = a + d * 0.3; } return f - Math.floor(f); }

export class WesenBild {
  constructor(szene) {
    const tiefe = schattenMaterial(), z = zelle(), k = kolonie();
    const netz = this._netz = (g, m, schatten, MAX = 460, tiefe_ = tiefe) => {
      const n = new THREE.InstancedMesh(g, m, MAX); n.setColorAt(0, new THREE.Color()); n.count = 0; n.frustumCulled = false; n.castShadow = !!schatten; n.receiveShadow = true; if (schatten) n.customDepthMaterial = tiefe_;
      g.setAttribute('iBew', new THREE.InstancedBufferAttribute(new Float32Array(MAX * 4), 4).setUsage(THREE.DynamicDrawUsage)); g.setAttribute('iPose', new THREE.InstancedBufferAttribute(new Float32Array(MAX * 2), 2).setUsage(THREE.DynamicDrawUsage)); g.setAttribute('iHaut', new THREE.InstancedBufferAttribute(new Float32Array(MAX * 3).fill(1), 3).setUsage(THREE.DynamicDrawUsage));
      szene.add(n); return n;
    };
    const mz = material('zelle'), mm = material('mensch'), mh = hautMaterial();
    this.netze = {
      zelleKern: netz(z.kern, mz), kolonieKern: netz(k.kern, mz), zelleHaut: netz(z.haut, mh), kolonieHaut: netz(k.haut, mh),
      fisch: netz(fisch(), material('schuppen'), true), amphibie: netz(amphibie(), material('haut'), true), saeuger: netz(saeuger(), material('fell'), true),
      urmensch: netz(mensch('fell'), mm, true), antik: netz(mensch('tunika'), mm, true), modern: netz(mensch('modern'), mm, true),
      antikMenge: netz(mensch('tunika', 2), mm, true, GUETE.menge), modernMenge: netz(mensch('modern', 2), mm, true, GUETE.menge),
    };
    this.ring = new THREE.Mesh(new THREE.RingGeometry(0.9, 1, 48).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0xffe2a8, transparent: true, opacity: 0.9, depthTest: false }));
    this.ring.renderOrder = 9; this.ring.visible = false; szene.add(this.ring);
    this.orte = new Map();      // id -> Bildposition, für Auswahl und Kamera
    this.gang = new Map();
  }

  // Saurier entstehen erst, wenn die Welt sie braucht
  saurier(art) { if (!this.netze[art]) { this.sm ||= material('saurier'); this.st ||= schattenMaterial(true); this.netze[art] = this._netz(MODELLE[art](), this.sm, true, 20, this.st); } return this.netze[art]; }

  bild(sim, a, zeit, dist, auswahl) {
    const m = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(0, 0, 0, 'YXZ'), p = new THREE.Vector3(), s = new THREE.Vector3(), c = new THREE.Color(), hell = new THREE.Color(1.6, 1.3, 0.7);
    const n = this.netze; for (const k in n) n[k].count = 0;
    const lupe = clamp(dist / 55, 1, 2.4), w = sim.welt, meer = U.uMeer.value, welle = U.uWelle.value, dt = Math.min(0.1, Math.max(0, zeit - (this.zeit ?? zeit))); this.zeit = zeit;
    this.orte.clear(); this.ring.visible = false;
    const gang = new Map(), arten = new Map(sim.arten.map((q) => [q.id, q]));
    // Jede KI-Figur führt eine Gruppe an: So viele Begleiter kommen auf jede
    const mehr = Math.max(0, sichtbar(sim) / Math.max(1, sim.menschen) - 1); this.gezeigt = sim.menschen;
    const setze = (netz, ph, g, beug, wind, haut, arme = 0, knie = 0) => {
      const i = netz.count; if (i >= netz.instanceMatrix.count) return false; netz.setMatrixAt(i, m); netz.setColorAt(i, c); netz.geometry.attributes.iBew.setXYZW(i, ph, g, beug, wind); netz.geometry.attributes.iPose.setXY(i, arme, knie);
      if (haut) netz.geometry.attributes.iHaut.setXYZ(i, haut.r, haut.g, haut.b); netz.count++; return true;
    };
    for (const o of sim.wesen) {
      const x = o.px + (o.x - o.px) * a, z = o.pz + (o.z - o.pz) * a, h = w.h(x, z), g = o.gene, gr = g[G.GROESSE];
      // Schrittphase und Blickrichtung laufen weich mit
      const st = this.gang.get(o.id) || { ph: o.id * 1.7, g: 0, r: o.r };
      const lauf = Math.min(1, o.tempo * 6); st.g += (lauf - st.g) * Math.min(1, dt * 8); st.r += Math.atan2(Math.sin(o.r - st.r), Math.cos(o.r - st.r)) * Math.min(1, dt * 7); st.ph += dt * (2.2 + st.g * 8); gang.set(o.id, st);
      if (o.art) {
        const B = BILD[o.art], netz = this.saurier(o.art), fliegt = o.art === 'flug', k = Math.min(1, 0.35 + o.alter / 420) * B.masz * clamp(dist / 90, 1, 1.6) * (0.92 + (o.id % 7) * 0.025), t = zeit + o.id * 1.7, gleit = THREE.MathUtils.smoothstep(Math.sin(t * 0.55), -0.5, 0.4);
        const grund = kruemmung(x, z) + Math.max(h, meer), yy = fliegt ? kruemmung(x, z) + Math.max(h, meer + 1) * 0.6 + 6.5 + (o.id % 5) * 0.9 + Math.sin(t * 0.45) * 1.5 : o.art === 'meer' ? kruemmung(x, z) + meer - 0.12 + Math.sin(t * 0.9) * 0.08 : grund - (h < meer ? Math.min(0.9, meer - h) : 0);
        const neigt = fliegt ? Math.atan2(Math.sin(o.r - st.r), Math.cos(o.r - st.r)) * 0.9 : 0, frei = { langhals: 0.34, stachel: 0.5, dreihorn: 0.6, trex: 0.62, raptor: 1.25, flug: 0.75, meer: 0.5 }[o.art];
        c.setHSL(B.ton[0] + (g[G.FARBE] - 0.5) * 0.05, B.ton[1], B.ton[2] * (0.82 + (o.id % 5) * 0.09)); if (o.krank) c.lerp(new THREE.Color('#7f9a2c'), 0.6);
        m.compose(p.set(x, yy, z), q.setFromEuler(e.set(fliegt ? -0.06 + Math.cos(t * 0.45) * 0.1 : 0, Math.PI / 2 - st.r, THREE.MathUtils.clamp(neigt, -0.7, 0.7))), s.setScalar(k)); setze(netz, st.ph * frei, fliegt ? 0.18 + 0.82 * gleit : o.art === 'meer' ? 0.8 : st.g, 0, fliegt ? 0 : 0.35 + st.g * 0.65, null);
        this.orte.set(o.id, { x, y: yy + (fliegt ? 0 : k * 2.2), z }); if (o.id === auswahl) { this.ring.visible = true; this.ring.position.set(x, grund + 0.1, z); this.ring.scale.setScalar(2.6); } continue;
      }
      const jung = Math.min(1, 0.5 + o.alter / 160), imWasser = h < meer, t = zeit + o.id * 1.7, v = o.volk >= 0 ? sim.volk(o.volk) : null;
      let y = kruemmung(x, z) + (imWasser ? meer : h), k = jung * lupe, neig = 0, roll = 0, breit = 1, hoch = 1, lang = 1, beug = 0, netz, haut = null, arme = 0, knie = 0;
      if (imWasser && welle.w > 0) { const d = x * welle.x + z * welle.y - welle.z; y += welle.w * (d > 0 ? Math.exp(-d * d * 0.16) : Math.exp(d * 0.055)); }
      const f = v ? 5 : Math.min(o.form, 5);
      const ton = v ? 0 : farbton(g, arten.get(o.sippe)), zier = g[G.ZIER], eigen = ((Math.abs(o.sippe) * 0.618) % 1);
      if (v) c.setHSL(v.farbe === 0.03 ? 0.985 : v.farbe, 0.72, 0.30); else if (f < 2) c.setHSL(0.12 + g[G.FARBE] * 0.5, 0.62, 0.48); else if (f === 2) c.setHSL(ton, 0.38 + zier * 0.5, 0.42); else if (f === 3) c.setHSL(0.23 - 0.17 * Math.cos(ton * 6.28318), 0.48 + zier * 0.2, 0.17 + eigen * 0.1); else if (f === 4) c.setHSL(0.0775 - 0.0425 * Math.cos(ton * 6.28318), 0.42 + zier * 0.25, 0.1 + eigen * 0.2); else c.set('#6b4a33');
      if (f > 1 && f < 5) { haut = zeichnung.setRGB(Math.abs(o.sippe * 7) % 4, 0.5 + 0.45 * zier, zier); breit = 0.84 + 0.3 * g[G.MUSKEL]; hoch = 0.9 + 0.26 * g[G.KOST] * g[G.LAND]; lang = 0.95 + 0.22 * g[G.JAGD]; }
      if (o.linie === 1) { c.setRGB(0.8, 0.86, 0.9); k *= 1.06; } else if (v && !o.char) { kleid(c, v, o.id * 0.618); if (o.linie === 2) c.lerp(TUERKIS, 0.55); } else if (o.char) { c.multiplyScalar(1.5); k *= 1.12; }   // Charaktere tragen die reine Volksfarbe und sind etwas größer
      if (o.krank) c.lerp(new THREE.Color('#7f9a2c'), 0.75);
      if (o.segen > 0) c.lerp(hell, 0.3);
      if (f < 2) { y += 0.04 + Math.sin(t * 1.6) * 0.03; k *= (0.8 + gr * 0.9) * (f ? 1.1 : 1); roll = Math.sin(t * 0.6) * 0.4; }
      else if (f === 2) { y += -0.07 + Math.sin(t * 2) * 0.05; k *= 0.62 + gr * 0.7; netz = n.fisch; }
      else if (f === 3) { y += imWasser ? -0.1 : 0; k *= 0.5 + gr * 0.6; netz = n.amphibie; }
      else if (f === 4) { k *= 0.5 + gr * 0.45; y += Math.abs(Math.sin(st.ph)) * 0.04 * st.g; if (imWasser) y -= 0.3 * k; netz = n.saeuger; if (st.g < 0.15) beug = 0; }
      else {
        k *= 0.5 * (0.91 + g[G.GROESSE] * 0.16 + (o.id % 5) * 0.01); breit = 0.93 + 0.14 * g[G.MUSKEL]; haut = o.linie === 1 ? KERAMIK : HAUTTOENE[o.id % HAUTTOENE.length];
        const stufe = v?.stufe || 0; netz = o.linie === 1 ? n.modern : !v || v.wissen < 60 ? n.urmensch : stufe < 4 ? n.antik : n.modern;
        y += Math.abs(Math.sin(st.ph)) * 0.025 * st.g; if (imWasser) y = kruemmung(x, z) + Math.max(h, meer - 1.1 * k);
        if (o.tat === 3 && st.g < 0.3) { knie = 1; beug = 0.45 + Math.sin(t * 1.3) * 0.35; } if (o.tat === 1 && st.g < 0.3) beug = 0.35 + Math.abs(Math.sin(t * 4)) * 0.35; if (o.tat === 0 && st.g < 0.3) beug = 0.8 + Math.sin(t * 2) * 0.15;
      }
      if (v && !imWasser) {
        // Andacht: gemeinsam die Arme heben, dann tief verneigen. Alle im selben Takt.
        if (o.betet) { const u = (zeit * 0.22) % 1, auf = THREE.MathUtils.smoothstep(u, 0.04, 0.22) * (1 - THREE.MathUtils.smoothstep(u, 0.42, 0.56)), ab = THREE.MathUtils.smoothstep(u, 0.5, 0.66) * (1 - THREE.MathUtils.smoothstep(u, 0.86, 1)); knie = 1; arme = auf + ab * 0.55; beug = ab * 1.45 - auf * 0.18; }
        else if (o.kommt && v.andacht > 0 && v.gabe && o.andachtNr === v.andachtNr && o.id % 2 === 0) arme = 0.42;
        const re = o.re && sim.takt >= o.re.ab ? o.re : null;
        if (re && re.art !== 'flucht' && re.art !== 'herbei') {
          const hin = Math.min(1, (re.von = (re.von || 0) + dt * 4));
          if (re.art === 'jubel') { arme = hin * (0.85 + Math.sin(t * 13) * 0.15); y += Math.abs(Math.sin(t * 7.5)) * 0.2 * hin * lupe; beug = -0.1; }
          else if (re.art === 'furcht') { knie = hin; beug = hin * (1.25 + Math.sin(t * 22) * 0.04); arme = hin * 0.62; }
          else if (re.art === 'verneigen') { knie = hin; beug = hin * (0.75 + Math.sin(t * 2.2) * 0.65); arme = hin * 0.5; }
          else { beug = -0.2 * hin; arme = hin * (o.id % 3 === 0 ? 0.62 : 0); }
        } else if (re && re.art === 'flucht') arme = 0.75 + Math.sin(t * 15) * 0.18;
        if (o.flieht && !re) arme = 0.5 + Math.sin(t * 14) * 0.2;
        if (o.posse && !re) {
          if (o.posse.art === 'stolpern') { neig = 1.5; y += 0.09 * k; arme = 0.95 + Math.sin(t * 9) * 0.05; }
          else if (o.posse.art === 'schlaf') { neig = -1.5; y += (0.13 + Math.sin(t * 1.4) * 0.012) * k; arme = 0.8; }
          else { st.r += dt * (Math.sin(t * 1.7) > 0 ? 7 : -7); y += Math.abs(Math.sin(t * 6)) * 0.16 * k; arme = 0.55 + Math.sin(t * 6) * 0.4; beug = Math.sin(t * 3) * 0.3; }
        }
        if (knie > 0) y -= 0.43 * k * knie;
      }
      m.compose(p.set(x, y, z), q.setFromEuler(e.set(neig, Math.PI / 2 - st.r, roll)), s.set(k * breit, k * hoch, k * lang));
      if (f === 0) { setze(n.zelleKern, st.ph, 1, 0, 0); setze(n.zelleHaut, st.ph, 1, 0, 0); } else if (f === 1) { setze(n.kolonieKern, st.ph, 1, 0, 0); setze(n.kolonieHaut, st.ph, 1, 0, 0); }
      else setze(netz, f < 4 ? -st.ph * 1.1 : st.ph, st.g, beug, f === 2 ? 0.6 + st.g * 0.6 : 0.25 + st.g, haut, arme, knie);
      this.orte.set(o.id, { x, y, z });
      if (v && mehr > 0 && (v.stufe || 0) >= 2 && !imWasser) {
        const n0 = Math.floor(mehr) + ((o.id * 0.618) % 1 < mehr % 1 ? 1 : 0), menge = (v.stufe || 0) < 4 ? n.antikMenge : n.modernMenge, al = o.betet && !o.schau && v.altar;
        for (let j = 1; j <= n0; j++) {
          // Platz in der Gruppe: locker verteilt und leicht in Bewegung; bei der Andacht in weiteren Reihen hinter dem Vorbild
          const s1 = o.id * 12.9898 + j * 78.233, zu = (q) => { const f = Math.sin(s1 * q) * 43758.5453; return f - Math.floor(f); }, w0 = j * 2.39996 + o.id + Math.sin(zeit * 0.05 + s1) * 0.5, r0 = 0.45 + Math.sqrt(j) * (al ? 0.5 : 0.62) * (0.8 + zu(1) * 0.5);
          let gx = x + Math.cos(w0) * r0, gz = z + Math.sin(w0) * r0, blickw = st.r + (zu(2) - 0.5) * (o.schau ? 0.5 : st.g > 0.2 ? 0.3 : 2.4);
          if (al) { const a1 = Math.atan2(z - v.altar.z, x - v.altar.x) + (zu(3) - 0.5) * 0.5, r1 = Math.hypot(x - v.altar.x, z - v.altar.z) + 0.8 + j * 0.42; gx = v.altar.x + Math.cos(a1) * r1; gz = v.altar.z + Math.sin(a1) * r1; blickw = a1 + Math.PI; }
          const gh = w.h(gx, gz); if (gh < meer + 0.05 || gh > 14) continue;
          const g2 = st.g > 0.15 ? st.g : zu(4) < 0.3 ? 0.35 : 0, v2 = al ? 0 : (zu(5) - 0.5) * 0.4;
          m.compose(p.set(gx, kruemmung(gx, gz) + gh - (knie > 0 ? 0.43 * k * knie : 0) + (o.re?.art === 'jubel' ? Math.abs(Math.sin(t * 7.5 + j)) * 0.14 : 0), gz), q.setFromEuler(e.set(0, Math.PI / 2 - blickw, 0)), s.setScalar(k * (0.9 + zu(6) * 0.16)));
          c.setHSL(v.farbe === 0.03 ? 0.985 : v.farbe, 0.72, 0.30); kleid(c, v, o.id * 0.618 + j * 0.377);
          if (setze(menge, st.ph + j * 1.9, g2, o.posse ? 0 : beug + v2 * 0.2, 0.25, HAUTTOENE[(o.id + j * 3) % HAUTTOENE.length], o.posse ? 0 : arme, knie)) this.gezeigt++;
        }
      }
      if (o.id === auswahl) { this.ring.visible = true; this.ring.position.set(x, y + 0.08, z); this.ring.scale.setScalar((0.75 + Math.sin(zeit * 3) * 0.05) * lupe); }
    }
    // Vieh auf den Weiden
    for (const v of sim.voelker) for (const b of v.haeuser) if (b.typ === 'vieh' && b.bau >= 1) for (let i = 0; i < 5; i++) {
      const q1 = b.id * 1.7 + i * 2.4, u = zeit * 0.09 + q1, x = b.x + Math.sin(u) * 0.75 + Math.cos(q1) * 0.35, z = b.z + Math.cos(u * 0.8 + i) * 0.75, gang1 = Math.max(0, Math.sin(u * 3.1)); c.setHSL(0.07, 0.22, 0.30 + (b.id + i * 3) % 5 * 0.11);
      m.compose(p.set(x, kruemmung(x, z) + w.h(x, z), z), q.setFromEuler(e.set(0, u * 1.3 + i, 0)), s.setScalar(0.42 + (i % 3) * 0.05)); setze(n.saeuger, zeit * 5 + i, gang1 * 0.5, 0, 0.25, KAHL);
    }
    this.gang = gang;
    for (const k in n) { const N = n[k]; N.visible = N.count > 0; if (!N.count) continue; N.instanceMatrix.needsUpdate = N.instanceColor.needsUpdate = true; N.geometry.attributes.iPose.needsUpdate = N.geometry.attributes.iBew.needsUpdate = N.geometry.attributes.iHaut.needsUpdate = true; }
  }

  // Nächstes Wesen zum Mauszeiger, in Bildpunkten
  triff(kamera, mx, my, breite, hoehe, weit = 26) {
    const p = new THREE.Vector3(); let best = null, bd = weit;
    for (const [id, o] of this.orte) {
      p.set(o.x, o.y + 0.35, o.z).project(kamera);
      if (p.z > 1) continue;
      const d = Math.hypot((p.x + 1) / 2 * breite - mx, (1 - p.y) / 2 * hoehe - my);
      if (d < bd) { bd = d; best = id; }
    }
    return best;
  }
}
