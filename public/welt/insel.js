// Gelände und Pflanzen. Das Grün ist echt: Es zeigt das Nahrungsfeld der Simulation.
import * as THREE from 'three';
import { BILDER, palmenForm, fernBaum, fernStamm, nahBaum, holzFoto, blattFoto, felsFoto, halmFoto, laubMaterial } from './pflanzen.js';
import { FOTO, natur } from './foto.js';
import { HALB, HN, NN, VULKAN } from '../sim/welt.js';
import { Zufall, fbm, weich } from '../sim/zufall.js';
import { U, RAUSCHEN, STIMMRING, kruemmung } from './gemeinsam.js';
import { GUETE } from './guete.js';
import { netz as stadtnetz, WEGE_KOPF } from './stadt.js';
import { mitSchein } from './schein.js';
import { gelaende, umlandNetz, umlandFormen, waldkarte, FLUSS, FLUR, FEST, WEITE } from './umland.js';

// Wie BufferGeometry.computeVertexNormals, Bit für Bit, nur ohne Vector3 und Zugriffsfunktionen: auf dem großen Geländenetz etwa fünfmal so schnell
function normalen(g) {
  const I = g.index.array, P = g.attributes.position.array, N = g.attributes.normal.array; N.fill(0);
  for (let i = 0; i < I.length; i += 3) {
    const a = I[i] * 3, b = I[i + 1] * 3, c = I[i + 2] * 3, bx = P[b], by = P[b + 1], bz = P[b + 2], cx = P[c] - bx, cy = P[c + 1] - by, cz = P[c + 2] - bz, ax = P[a] - bx, ay = P[a + 1] - by, az = P[a + 2] - bz, x = cy * az - cz * ay, y = cz * ax - cx * az, z = cx * ay - cy * ax;
    N[a] += x; N[a + 1] += y; N[a + 2] += z; N[b] += x; N[b + 1] += y; N[b + 2] += z; N[c] += x; N[c + 1] += y; N[c + 2] += z;
  }
  for (let i = 0; i < N.length; i += 3) { const x = N[i], y = N[i + 1], z = N[i + 2], k = 1 / (Math.sqrt(x * x + y * y + z * z) || 1); N[i] = x * k; N[i + 1] = y * k; N[i + 2] = z * k; }
  g.attributes.normal.needsUpdate = true;
}
const B = 84, SEG = GUETE.netz, HALME = Math.round(3400 * GUETE.gras), NAH = Math.max(1, GUETE.baumNah);

export class Insel {
  static halb = false;      // Manche Handys können Gleitkommabilder nur in halber Genauigkeit glätten
  constructor(szene) {
    this.szene = szene;
    this.hoehenTex = new THREE.DataTexture(Insel.halb ? new Uint16Array(HN * HN) : new Float32Array(HN * HN), HN, HN, THREE.RedFormat, Insel.halb ? THREE.HalfFloatType : THREE.FloatType);
    this.nahrTex = new THREE.DataTexture(new Uint8Array(NN * NN * 2), NN, NN, THREE.RGFormat, THREE.UnsignedByteType);
    for (const t of [this.hoehenTex, this.nahrTex]) { t.magFilter = t.minFilter = THREE.LinearFilter; }
    U.uHoehe.value = this.hoehenTex; U.uNahrung.value = this.nahrTex;

    const geo = new THREE.PlaneGeometry(B * 2, B * 2, SEG, SEG).rotateX(-Math.PI / 2);
    const mat = this._boden();
    this.netz = new THREE.Mesh(geo, mat);
    this.netz.receiveShadow = this.netz.castShadow = true;
    szene.add(this.netz);
    this._pflanzen();
  }
  // Geländestoff. aussen: fürs Umland der Länder, läuft am Ende durchsichtig in die Erdkugel aus
  _boden(aussen = false) {
    const mat = new THREE.MeshStandardMaterial({ roughness: 0.96, metalness: 0, envMapIntensity: 1, transparent: aussen }); if (aussen) mat.defines.UMLAND = 1;
    mat.onBeforeCompile = (s) => {
      Object.assign(s.uniforms, U);
      s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vWelt; varying vec3 vNw;\n#ifdef UMLAND\nattribute float aWald; varying float vWald;\n#endif').replace('#include <begin_vertex>', '#include <begin_vertex>\nvWelt = position; vNw = normal;\n#ifdef UMLAND\nvWald = aWald;\n#endif');
      s.fragmentShader = s.fragmentShader
        .replace('#include <common>', `#include <common>
          varying vec3 vWelt; varying vec3 vNw; uniform sampler2D uNahrung, uHoehe; uniform float uMeer, uEis, uWarm, uNass, uLava, uZeit; uniform vec4 uStimme, uWelle; uniform vec3 uStimmeFarbe;
          uniform float uWueste, uLandOrt, uGruen, uKamHoehe; uniform vec4 uBrand, uDruck; uniform sampler2DArray uBodenF, uBodenN; ${RAUSCHEN} ${STIMMRING} ${FOTO} ${FLUSS}
          #ifdef UMLAND
          varying float vWald; ${FLUR}
          #endif
          float lavaGlut, rauhB; vec3 fotoN; ${WEGE_KOPF}`)
        .replace('#include <color_fragment>', `#include <color_fragment>
          { vec2 q = vWelt.xz; float h = texture2D(uHoehe, (q + 100.0) / 200.0).r; float steil = 1.0 - normalize(vNw).y;
            float fein = f2(q * 0.9), grob = f2(q * 0.14 + 7.0);
            vec2 feld = texture2D(uNahrung, (q + 100.0) / 200.0).rg; float eck = max(abs(q.x), abs(q.y)), drau = uLandOrt * smoothstep(72.0, 84.0, eck), dFluss = 1e3;
            // Hinter dem Schauplatz gibt es keine Karten mehr: Höhe aus dem Netz, Bewuchs aus dem Rauschen
            if (drau > 0.0) { dFluss = flussab(q); h = mix(h, vWelt.y + dot(q, q) / (3000.0 + sqrt(9.0e6 - dot(q, q))), drau); feld = mix(feld, vec2(clamp(uGruen * (0.30 + 0.75 * f2(q * 0.05 + 40.0)), 0.0, 1.0), 0.0), drau); }
            float gruen = feld.r;
            vec3 nW = normalize(vNw), bl = pow(abs(nW), vec3(5.0)); bl /= bl.x + bl.y + bl.z;
            float nass0 = smoothstep(0.5, 0.0, h - uMeer + fein * 0.25);
            // Anteile: Sand, Gras, Waldboden, Fels, Lavagestein, Verbranntes
            float gSteil = smoothstep(0.15, 0.33, steil + (fein - 0.5) * 0.2), gHoch = smoothstep(8.5, 13.5, h + grob * 5.0 - 1.5), gSand = 1.0 - smoothstep(0.35, 1.25, h - uMeer + (fein - 0.5) * 0.9);
            if (uLandOrt > 0.5) { gSand *= mix(1.0, smoothstep(4.5, 1.0, dFluss + (fein - 0.5) * 3.0), smoothstep(62.0, 80.0, eck)); nass0 *= mix(1.0, smoothstep(1.5, 0.0, dFluss), drau); }
            float gGras = smoothstep(0.02, 0.36, gruen + (fein - 0.5) * 0.2), verbrannt = smoothstep(0.2, 0.62, feld.g + (fein - 0.5) * 0.4);
            float w0 = gSand, rest = 1.0 - gSand, w5 = rest * verbrannt; rest -= w5; float fe = max(gSteil, gHoch), w4 = rest * max(gHoch, gSteil * smoothstep(0.42, 0.6, grob)), w3 = rest * fe - min(w4, rest * fe); rest *= 1.0 - fe; float w1 = rest * gGras, w2 = rest * (1.0 - gGras);
            { float ws = uWueste * smoothstep(0.25, 0.7, 1.15 - gruen * 0.9 + (grob - 0.5) * 0.5); float d = (w2 + w1 * 0.8) * ws; w2 *= 1.0 - ws; w1 *= 1.0 - 0.8 * ws; w0 += d; }
            vec3 c = vec3(0.0), nt = vec3(0.0), n; vec2 uv; float su = 0.0;
            #define LAGE(w, l, sk, ton) if (w > 0.004) { uv = q / sk; vec4 f = foto(uBodenF, uv, l); float g = w * (0.25 + dot(f.rgb, vec3(0.9))); c += f.rgb * ton * g; n = foto(uBodenN, uv, l).xyz * 2.0 - 1.0; nt += vec3(n.x, 0.0, n.y) * g; su += g; }
            #define WAND(w, l, sk, ton) if (w > 0.004) { vec3 p = vWelt / sk, f = vec3(0.0), m = vec3(0.0); if (bl.y > 0.03) { f += texture(uBodenF, vec3(p.xz, l)).rgb * bl.y; n = texture(uBodenN, vec3(p.xz, l)).xyz * 2.0 - 1.0; m += vec3(n.x, 0.0, n.y) * bl.y; } if (bl.x > 0.03) { f += texture(uBodenF, vec3(p.zy, l)).rgb * bl.x; n = texture(uBodenN, vec3(p.zy, l)).xyz * 2.0 - 1.0; m += vec3(0.0, n.y, n.x) * bl.x; } if (bl.z > 0.03) { f += texture(uBodenF, vec3(p.xy, l)).rgb * bl.z; n = texture(uBodenN, vec3(p.xy, l)).xyz * 2.0 - 1.0; m += vec3(n.x, n.y, 0.0) * bl.z; } float g = w * (0.25 + dot(f, vec3(0.9))); c += f * ton * g; nt += m * 1.35 * g; su += g; }
            vec3 grasTon = mix(mix(vec3(0.92, 0.76, 0.42), vec3(0.46, 0.66, 0.26), smoothstep(0.10, 0.45, gruen - uWarm * 0.15)), vec3(0.36, 0.52, 0.21), grob * 0.75);
            LAGE(w0, 0.0, 2.6, vec3(1.50, 1.36, 1.10)) LAGE(w1, 1.0, 1.7, grasTon) LAGE(w2, 2.0, 3.0, vec3(0.95, 0.88, 0.80)) WAND(w3, 3.0, 6.5, vec3(0.66, 0.65, 0.64)) WAND(w4, 4.0, 7.5, vec3(1.55, 1.46, 1.38)) LAGE(w5, 5.0, 3.6, vec3(0.60, 0.52, 0.48))
            c /= max(su, 1e-4); nt /= max(su, 1e-4);
            #ifdef UMLAND
              float flur = 1.0 - smoothstep(0.02, 0.06, steil); { vec4 f = flurfarbe(q); c = mix(c, f.rgb * (0.7 + 0.6 * fein), f.a * 0.8 * flur * (1.0 - vWald) * (1.0 - uWueste) * w1 * smoothstep(6.0, 14.0, dFluss) * smoothstep(84.0, 100.0, eck)); }
              c = mix(c, vec3(0.040, 0.062, 0.020) * (0.55 + 0.9 * n2(q * 0.8)), vWald * 0.82 * (1.0 - w3 - w4));
            #endif
            c *= 0.74 + 0.52 * mix(fein, grob, 0.5);          // großräumige Flecken gegen Gleichförmigkeit
            // Höfe: zertretener Boden zwischen den Häusern, in späteren Zeiten Pflaster. Darüber die Wege
            float wegR = 0.97; { vec2 ho = texture2D(uHof, (q + 100.0) / 200.0).rg; float tritt = smoothstep(0.30, 0.80, ho.r + (fein - 0.5) * 0.7 + (grob - 0.5) * 0.3) * (1.0 - smoothstep(0.35, 0.6, steil)) * (1.0 - gSand * 0.6);
              if (tritt > 0.01) { vec3 boden = foto(uBodenF, q / 2.1, 2.0).rgb * vec3(1.30, 1.10, 0.86) * 1.15; if (ho.g > 0.55) boden = mix(boden, vec3(dot(boden, vec3(0.4))) * vec3(1.35, 1.32, 1.26), smoothstep(0.55, 0.7, ho.g) * 0.75); c = mix(c, boden, tritt * mix(0.78, 0.5, smoothstep(0.5, 0.9, ho.g))); }
              wegMalen(q, fein, c, nt, wegR); }
            fotoN = normalize(nW + nt * 1.15 * smoothstep(150.0, 25.0, length(vViewPosition))); rauhB = mix(mix(0.97, 0.86, w3 + w4), 0.28, nass0 * w0); rauhB = min(rauhB, wegR); rauhB = mix(rauhB, rauhB * 0.5, uNass * 0.8);
            c *= mix(1.0, 0.52, nass0);
            c *= 1.0 - 0.28 * uNass;
            float schnee = smoothstep(0.25, 0.75, uEis * 1.5 - steil * 1.6 + fein * 0.35 - 0.25 + h * 0.02 * uEis);
            // Schnee mit Schatten in den Senken, festgetretenen Wegen und durchscheinendem Boden: Fast reines Weiß würde am Tag alles überstrahlen
            { float senke = fein * 0.55 + grob * 0.45, weg = smoothstep(0.965, 0.90, wegR); vec3 sc = mix(vec3(0.30, 0.355, 0.43), vec3(0.50, 0.535, 0.575), smoothstep(0.22, 0.78, senke)) * mix(0.80, 1.0, smoothstep(0.9, 0.1, steil)); c = mix(c, sc, schnee * mix(0.93, 0.45, weg)); }
            float dv = length(q - vec2(${VULKAN.x}.0, ${VULKAN.z}.0)); lavaGlut = 0.0;
            if (uLava > 0.0) {
              float a = atan(q.y - float(${VULKAN.z}), q.x - float(${VULKAN.x}));
              float strom = smoothstep(0.50, 0.68, n2(vec2(a * 2.4, dv * 0.05)) * 0.75 + n2(q * 0.35) * 0.35);
              float reich = smoothstep(uLava * 17.0, uLava * 17.0 - 5.0, dv);
              float ader = 0.45 + 0.55 * smoothstep(0.35, 0.7, f2(q * 1.1 - normalize(q - vec2(${VULKAN.x}.0, ${VULKAN.z}.0) + 0.01) * uZeit * 0.5));
              lavaGlut = max(strom * reich, smoothstep(5.0, 3.0, dv)) * ader * smoothstep(0.0, 0.1, uLava);
              c = mix(c, vec3(0.04), lavaGlut);
            }
            if (uBrand.w > 0.0) { float d = length(q - uBrand.xy); float glut = uBrand.w * smoothstep(uBrand.z, uBrand.z * 0.15, d); float ad = smoothstep(0.52, 0.66, f2(q * 1.3 + vec2(0.0, uZeit * 0.08))) * 0.5 + smoothstep(13.0, 5.0, d) * smoothstep(0.35, 0.6, f2(q * 0.7 - uZeit * 0.05)); lavaGlut = max(lavaGlut, clamp(glut * ad * 1.5, 0.0, 1.0)); c *= 1.0 - 0.6 * glut; }
            if (uDruck.w > 0.0) { float d = length(q - uDruck.xy) - uDruck.z; c = mix(c, vec3(0.62, 0.55, 0.47), exp(-d * d * 0.035) * uDruck.w * 0.8); }
            diffuseColor.rgb = c;
            // Aus großer Höhe übernimmt das Satellitenbild. Das Umland wird durchsichtig, das feine Gelände löst sich in Punkte auf
            if (uLandOrt > 0.5) { float hoch = smoothstep(700.0, 1500.0, uKamHoehe);
              #ifdef UMLAND
                diffuseColor.a = smoothstep(${WEITE - 8}.0, ${FEST}.0, length(q) + (f2(q * 0.03) - 0.5) * 90.0) * (1.0 - hoch); if (diffuseColor.a < 0.004) discard;
              #else
                if (hoch > 0.0 && fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(0.06711056, 0.00583715)))) < hoch) discard;
              #endif
            } }`)
        .replace('#include <normal_fragment_maps>', 'normal = normalize((viewMatrix * vec4(fotoN, 0.0)).xyz);').replace('#include <roughnessmap_fragment>', 'float roughnessFactor = rauhB;')
        .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
          totalEmissiveRadiance += wegGlut + vec3(3.4, 0.62, 0.06) * lavaGlut * lavaGlut * 1.6 + uStimmeFarbe * stimmring(vWelt.xz) * 0.55;`);
    };
    return mitSchein(mat, 1);
  }
  // Wald und einzelne Bäume im Umland. Sie stehen fest, deshalb wird nur einmal je Land gerechnet
  _wald(w) {
    const zahl = Math.round(260 * Math.max(0.5, GUETE.gras)); this.horizont ||= ['a', 'b', 'c'].map((k) => [[fernStamm(k), holzFoto(natur[`stamm_${k}`], natur[`stamm_n_${k}`])], [fernBaum(k, true), blattFoto(natur[`bueschel_${k}`], natur[`bueschel_${k}_n`], 0.34)]].map(([g, m]) => { const n = new THREE.InstancedMesh(g, m, zahl); n.receiveShadow = true; n.frustumCulled = false; this.aussen.add(n); return n; }));
    const r = new Zufall(w.saat + 99), m = new THREE.Matrix4(), q = new THREE.Quaternion(), O = new THREE.Vector3(0, 1, 0), p = new THREE.Vector3(), s = new THREE.Vector3(), mass = [0.74, 1.0, 0.84]; for (const l of this.horizont) for (const n of l) n.count = 0;
    for (let i = 0, da = 0; i < zahl * 14 && da < zahl * 3; i++) {
      const a = r.zahl() * 6.2832, d = 84 + 175 * r.zahl() ** 1.35, x = Math.cos(a) * d * 1.12, z = Math.sin(a) * d * 1.12, art = r.zahl(), g = r.bereich(0.8, 1.7); if (Math.max(Math.abs(x), Math.abs(z)) < 80) continue; const wald = waldkarte(w, x, z); if (wald < 0.15 + art * 0.6 && (art > 0.05 || w.land.wald < 0.2)) continue;
      const h = gelaende(w, x, z); if (h < 0.9 || h > 13) continue; const k = i % 3, l = this.horizont[k], j = l[0].count; if (j >= zahl) continue; m.compose(p.set(x, h + kruemmung(x, z) - 0.05, z), q.setFromAxisAngle(O, r.zahl() * 6.2832), s.setScalar(g * mass[k] * (0.8 + 0.5 * wald))); for (const n of l) { n.setMatrixAt(j, m); n.count = j + 1; } da++;
    }
    for (const l of this.horizont) for (const n of l) n.instanceMatrix.needsUpdate = true;
  }
  // Das Umland entsteht erst, wenn man ein Land besucht
  _umland(w) {
    if (!w.land) { if (this.aussen) this.aussen.visible = false; return; }
    if (!this.aussen) { const n = umlandNetz(GUETE.gras > 0.3 ? 384 : 192), g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(n.p, 3)); g.setAttribute('aWald', new THREE.BufferAttribute(new Float32Array(n.p.length / 3), 1)); g.setIndex(n.idx); this.aussen = new THREE.Mesh(g, this._boden(true)); this.aussen.receiveShadow = true; this.aussen.seg = GUETE.gras > 0.3 ? 384 : 192; this.aussen.renderOrder = -1; this.szene.add(this.aussen); }
    const g = this.aussen.geometry, p = g.attributes.position; umlandFormen(w, p.array, g.attributes.aWald.array, this.aussen.seg); p.needsUpdate = g.attributes.aWald.needsUpdate = true; g.computeVertexNormals(); g.computeBoundingSphere(); this.aussen.visible = true;
    this._wald(w);
    U.uFluss.value.set(w.saat % (Math.PI * 2), (w.saat * 2) % (Math.PI * 2), w.land.wasser === 'fluss' ? 1 : 0, 0);
  }

  _pflanzen() {
    const netz = (g, m, max, schatten = true) => { const n = new THREE.InstancedMesh(g, m, max); n.castShadow = schatten; n.receiveShadow = true; n.frustumCulled = false; n.count = 0; this.szene.add(n); return n; };
    // Je Baumart: fern = Blattbüschel, nah = einzelne gescannte Blätter. Ohne Laub bleibt nur das Holz (verbrannt).
    this.arten = ['a', 'b', 'c'].map((k) => {
      const ast = holzFoto(natur[k === 'c' ? 'ast_c' : 'ast_a']), stamm = holzFoto(natur[`stamm_${k}`], natur[`stamm_n_${k}`]);
      return { fern: { holz: [netz(natur.netz(`${k}_stamm_fern`), stamm, 520), netz(natur.netz(`${k}_ast_fern`), ast, 520)], laub: [netz(fernBaum(k), blattFoto(natur[`bueschel_${k}`], natur[`bueschel_${k}_n`], 0.34), 520)] },
        nah: { holz: [netz(natur.netz(`${k}_stamm_nah`), stamm, NAH), netz(natur.netz(`${k}_ast_nah`), ast, NAH)], laub: [netz(nahBaum(k), blattFoto(natur[k === 'c' ? 'blatt_c' : 'blatt_a'], null, 0.5), NAH)] }, mass: { a: 0.74, b: 1.0, c: 0.84 }[k] };
    });
    const p = palmenForm(), rinde = holzFoto(natur.palm_bark, natur.palm_bark_n, 0.028);
    this.arten.push({ fern: { holz: [netz(p.holz, rinde, 260)], laub: [netz(p.laub, laubMaterial(BILDER.wedelBild, '0.028'), 260)] }, nah: null, mass: 1.15 });
    const halm = halmFoto(natur.grass_medium_01, 0.30); this.gras = [0, 1, 2, 3].map((i) => netz(natur.netz(`gras${i}`), halm, HALME, false));
    this.straeucher = netz(natur.netz('strauch').center().translate(0, 0.1, 0), halmFoto(natur.shrub_04, 0.10), 420);
    this.felsen = [0, 1, 2].map((i) => { const m = felsFoto(natur[`fels${i}`], natur[`fels${i}_n`]); return { nah: netz(natur.netz(`fels${i}_nah`), m, 90), fern: netz(natur.netz(`fels${i}_fern`), m, 260) }; });
    this.kamera = new THREE.Vector3(0, 100, 0); this.ziel = new THREE.Vector3();
  }

  // Neue Welt oder verändertes Gelände
  baue(sim) {
    this.sim = sim; stadtnetz.pruefe(sim); this.netzstand = stadtnetz.version;
    const w = sim.welt, g = this.netz.geometry, p = g.attributes.position; this.buckel ||= new Float32Array(p.count); this.glatt ||= new Uint8Array(p.count);
    if (!this.unruhe) { this.unruhe = new Float64Array(p.count); for (let i = 0; i < p.count; i++) this.unruhe[i] = (fbm(p.getX(i) * 0.8, p.getZ(i) * 0.8, 11, 3) - 0.5) * 0.28; }      // hängt nicht von der Welt ab
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i), z = p.getZ(i), h = gelaende(w, x, z); this.buckel[i] = this.unruhe[i] * weich(0.4, 2.5, h); this.glatt[i] = this._eben(x, z);
      p.setY(i, h + kruemmung(x, z) + this.buckel[i] * this.glatt[i] / 255);
    }
    p.needsUpdate = true; normalen(g); g.computeBoundingSphere();
    const H = this.hoehenTex.image.data, hz = Insel.halb ? THREE.DataUtils.toHalfFloat : (v) => v; for (let i = 0; i < H.length; i++) { const x = i % HN - HALB, z = (i / HN | 0) - HALB; H[i] = hz(w.land && Math.max(Math.abs(x), Math.abs(z)) > 76 ? gelaende(w, x, z) : w.hoehe[i]); } this.hoehenTex.needsUpdate = true; this._umland(w);
    this.version = w.version || 0;
    // Narben von Einschlägen und Erdrutschen, zweiter Farbkanal
    const a = this.nahrTex.image.data;
    for (let j = 0; j < NN; j++) for (let i = 0; i < NN; i++) {
      const x = (i + 0.5) * 2 - HALB, z = (j + 0.5) * 2 - HALB; let s = 0;
      for (const k of w.krater) for (const [bx, bz] of k.bahn || [[k.x, k.z]]) s = Math.max(s, 1.25 - Math.hypot(x - bx, z - bz) / (k.r * (k.r > 8 ? 2.1 : 1.15)));
      a[(j * NN + i) * 2 + 1] = Math.max(0, Math.min(1, s)) * 255;
    }
    if (this.welt !== w) {
      this.welt = w;
      const r = new Zufall(w.saat + 4242);
      this.orte = [[], [], [], []]; this.steine = [[], [], []]; this.buesche = [];
      for (let i = 0; i < 12000; i++) {
        const x = r.bereich(-68, 68) * (w.land ? 1.18 : 1), z = r.bereich(-68, 68) * (w.land ? 1.18 : 1), dicht = fbm(x * 0.07 + 3, z * 0.07, w.saat + 71, 3), art = r.zahl(), dreh = r.zahl() * 6.28, gr = r.bereich(0.8, 1.6), h = w.h(x, z), l = this.orte[i % 3];
        if (w.land) {
          // Festland: Wald, Palmen und Büsche je nach Klima
          const l2 = w.land; if (h < 0.9 || Math.max(Math.abs(x), Math.abs(z)) > 80 || w.neigung(x, z) > 0.7) { if (h > 0.4 && this.steine[i % 3].length < 200 && (art > 0.9 || w.neigung(x, z) > 0.6)) this.steine[i % 3].push({ x, z, dreh, gr: 0.2 + r.zahl() ** 4 * 2 }); continue; }
          if (l2.palmen > 0 && art < 0.10 * l2.palmen && this.orte[3].length < 260) this.orte[3].push({ x, z, dreh, gr: gr * 0.85 + 0.2, s: 0 }); else if (dicht > 0.60 - l2.wald * 0.16 + art * 0.16 && l2.wald > 0 && h < 13 && l.length < 520) l.push({ x, z, dreh, gr, s: 0 }); else if (art > 0.6 && art < 0.8 && this.buesche.length < 420) this.buesche.push({ x, z, dreh, gr: gr * 0.8 }); else if (art > 0.97 && this.steine[i % 3].length < 200) this.steine[i % 3].push({ x, z, dreh, gr: 0.2 + r.zahl() ** 4 * 2 });
          continue;
        }
        if (h > 0.5 && h < 2.2 && art < 0.22 && this.orte[3].length < 260) this.orte[3].push({ x, z, dreh, gr: gr * 0.85 + 0.2, s: 0 });
        else if (h > 1.5 && h < 13 && dicht > 0.43 + art * 0.15 && l.length < 520) l.push({ x, z, dreh, gr, s: 0 });
        else if (h > 1.3 && h < 9 && dicht > 0.36 && art > 0.55 && art < 0.8 && this.buesche.length < 420 && w.neigung(x, z) < 0.6) this.buesche.push({ x, z, dreh, gr: gr * 0.8 });
        else if (h > -1.2 && h < 22 && this.steine[i % 3].length < 260 && (w.neigung(x, z) > 0.5 || art > 0.965 || (h < 0.9 && art > 0.86))) this.steine[i % 3].push({ x, z, dreh, gr: 0.2 + r.zahl() ** 4 * 1.9 });
      }
    }
    this.grasOrt = null;
    this.pflanzen(true);
  }

  // Unter Wegen und Häusern ist der Boden eben, sonst stünden Räder und Füße mal darüber, mal darin
  _eben(x, z) { return Math.round(weich(0.1, 1.1, stadtnetz.frei(x, z)) * 255); }
  ebne() {
    this.netzstand = stadtnetz.version; const g = this.netz.geometry, p = g.attributes.position, a = p.array, N = g.attributes.normal, b = N.array, Z = SEG + 1, d = B * 2 / SEG, neu = []; let von = 1e9, bis = -1;
    for (let i = 0; i < p.count; i++) { const e = this._eben(a[i * 3], a[i * 3 + 2]); if (Math.abs(e - this.glatt[i]) < 4) continue; a[i * 3 + 1] += this.buckel[i] * (e - this.glatt[i]) / 255; this.glatt[i] = e; neu.push(i); }
    if (!neu.length) return;
    const dran = new Set(); for (const i of neu) for (const k of [i, i - 1, i + 1, i - Z, i + Z]) if (k >= 0 && k < p.count) dran.add(k);
    for (const i of dran) { const s = i % Z, l = a[(s ? i - 1 : i) * 3 + 1], r = a[(s < SEG ? i + 1 : i) * 3 + 1], o = a[(i >= Z ? i - Z : i) * 3 + 1], u = a[(i + Z < p.count ? i + Z : i) * 3 + 1], nx = l - r, nz = o - u, q = 1 / Math.hypot(nx, 2 * d, nz); b[i * 3] = nx * q; b[i * 3 + 1] = 2 * d * q; b[i * 3 + 2] = nz * q; von = Math.min(von, i); bis = Math.max(bis, i); }
    for (const t of [p, N]) { t.clearUpdateRanges(); t.addUpdateRange(von * 3, (bis - von + 1) * 3); t.needsUpdate = true; }
  }

  // Felsen liegen überall, nur nicht dort, wo gebaut wurde
  steineSetzen() {
    const w = this.welt, m = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), k = this.kamera;
    this.felsen.forEach((n, i) => {
      n.nah.count = n.fern.count = 0;
      for (const o of this.steine[i]) {
        if (stadtnetz.frei(o.x, o.z) < 0.5 + o.gr * 0.6) continue;
        const h = w.h(o.x, o.z), d = Math.hypot(k.x - o.x, k.y - h, k.z - o.z) / Math.max(0.5, o.gr), z = d < 26 && n.nah.count < 90 ? n.nah : n.fern;
        m.compose(new THREE.Vector3(o.x, h + kruemmung(o.x, o.z) - o.gr * 0.16, o.z), q.setFromEuler(e.set(Math.sin(o.dreh * 7) * 0.25, o.dreh, Math.cos(o.dreh * 5) * 0.25)), new THREE.Vector3(1, 0.85 + Math.sin(o.dreh * 9) * 0.2, 1).multiplyScalar(o.gr * 0.46)); z.setMatrixAt(z.count++, m);
      }
      n.nah.instanceMatrix.needsUpdate = n.fern.instanceMatrix.needsUpdate = true;
    });
  }

  pflanzen(sofort) {
    const w = this.welt, m = new THREE.Matrix4(), q = new THREE.Quaternion(), achse = new THREE.Vector3(0, 1, 0), pos = new THREE.Vector3(), gr = new THREE.Vector3(), k = this.kamera, jetzt = U.uZeit.value;
    const altaere = this.sim.voelker.filter((v) => v.altar).map((v) => v.altar);
    stadtnetz.pruefe(this.sim); if (this.netzstand !== stadtnetz.version) { this.ebne(); this.grasOrt = null; }
    this.steineSetzen();
    for (const a of this.arten) for (const l of [a.fern, a.nah]) if (l) for (const n of [...l.holz, ...l.laub]) n.count = 0;
    this.arten.forEach((art, a) => {
      // Fein gezeichnet werden die nächsten Bäume, nicht die ersten der Liste; mit Nachlauf, damit keiner hin und her wechselt
      let weit = 0; if (art.nah && GUETE.baumNah) { const D = []; for (const l of [this.orte[a], stadtnetz.baeume]) for (const o of l) if (l === this.orte[a] || o.art === a) { const d = o.fd = Math.hypot(k.x - o.x, k.y - w.h(o.x, o.z) - 2, k.z - o.z); if (d < 26) D.push(d); } D.sort((p, q) => p - q); weit = D.length > NAH ? D[NAH - 1] : 26; }
      const fein = (o) => (o.fein = o.fd <= weit && o.fd < (o.fein ? 25 : 20.5) && art.nah.holz[0].count < NAH);
      for (const o of this.orte[a]) {
        const h = w.h(o.x, o.z), zelle = w.zelle(o.x, o.z), luft = stadtnetz.frei(o.x, o.z), frei = luft > 1.15 && (luft > 4 || (o.dreh * 7) % 1 < luft / 5) && !altaere.some((v) => Math.hypot(v.x - o.x, v.z - o.z) < v.r + 3.4), kahl = o.kahl > jetzt;
        let ziel = frei && h > w.meer && h > 0.3 ? (w.land ? weich(0.02, 0.3, w.grenze[zelle] * 0.6 + w.nahrung[zelle] * 0.5) : weich(0.12, 0.75, w.grenze[zelle] * 0.6 + w.nahrung[zelle] * 0.5)) * o.gr : 0;
        if (w.neigung(o.x, o.z) > 0.8) ziel = 0;
        if (kahl) ziel = h > 0.2 ? o.s : 0;
        if (o.leer > jetzt) ziel = 0;
        o.s = sofort && !kahl ? ziel : o.s + (ziel - o.s) * 0.1;
        if (o.s < 0.06 || this.imWeg(o.x, o.z)) continue;
        const l = weit && fein(o) ? art.nah : art.fern;
        q.setFromAxisAngle(achse, o.dreh); if (kahl) q.multiply(new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(Math.cos(o.dreh), 0, Math.sin(o.dreh)), o.neig || 0));
        m.compose(pos.set(o.x, h + kruemmung(o.x, o.z) - 0.05, o.z), q, gr.setScalar(o.s * art.mass));
        for (const t of l.holz) t.setMatrixAt(t.count++, m);
        if (!kahl) for (const t of l.laub) t.setMatrixAt(t.count++, m);
      }
      // Stadtbäume: Parks und Alleen
      for (const o of stadtnetz.baeume) if (o.art === a && !this.imWeg(o.x, o.z)) {
        const h = w.h(o.x, o.z), l = weit && fein(o) ? art.nah : art.fern; if (l.holz[0].count >= l.holz[0].instanceMatrix.count) continue;
        m.compose(pos.set(o.x, h + kruemmung(o.x, o.z) - 0.03, o.z), q.setFromAxisAngle(achse, o.dreh), gr.setScalar(o.gr * art.mass)); for (const t of [...l.holz, ...l.laub]) t.setMatrixAt(t.count++, m);
      }
      for (const l of [art.fern, art.nah]) if (l) for (const n of [...l.holz, ...l.laub]) n.instanceMatrix.needsUpdate = true;
    });
    let n = 0;
    for (const o of this.buesche) { const z = w.zelle(o.x, o.z), h = w.h(o.x, o.z), s = weich(0.2, 0.8, w.nahrung[z]) * o.gr; if (s < 0.1 || h < w.meer + 0.4 || stadtnetz.frei(o.x, o.z) < 0.7) continue; m.compose(pos.set(o.x, h + kruemmung(o.x, o.z) - 0.02, o.z), q.setFromAxisAngle(achse, o.dreh), gr.setScalar(s * 2.6)); this.straeucher.setMatrixAt(n++, m); }
    this.straeucher.count = n; this.straeucher.instanceMatrix.needsUpdate = true;
  }
  // Steht ein Baum zwischen Kamera und Blickpunkt, wird er ausgeblendet
  imWeg(x, z) {
    const k = this.kamera, b = this.ziel, dx = b.x - k.x, dz = b.z - k.z, dist = k.distanceTo(b); if (dist > 46) return false;
    const l = dx * dx + dz * dz || 1, t = Math.max(0, Math.min(1, ((x - k.x) * dx + (z - k.z) * dz) / l)), hoch = k.y + (b.y - k.y) * t - this.welt.h(x, z);
    return hoch < 4.8 && Math.hypot(k.x + dx * t - x, k.z + dz * t - z) < 2.5 + (1 - t) * 2;
  }
  // Einschlag: nahe Bäume verschwinden, weiter draußen bleiben verkohlte, umgeknickte Stämme
  verwueste(x, z, weg, kahl) {
    for (const l of this.orte) for (const o of l) { const d = Math.hypot(o.x - x, o.z - z); if (d < weg) { o.s = 0; o.leer = U.uZeit.value + 110 + Math.random() * 60; } else if (d < kahl) { o.kahl = U.uZeit.value + 60 + Math.random() * 60; const a = Math.atan2(o.z - z, o.x - x); o.dreh = -a + Math.PI / 2; o.neig = (1 - (d - weg) / (kahl - weg)) * 1.35 * (0.6 + Math.random() * 0.5); } }
    this.pflanzen(false);
  }

  // Gras wächst nur rund um den Blickpunkt, dort aber dicht: gescannte Büschel
  wiese(x, z, dist) {
    const aus = dist > 62 || Math.hypot(x, z) > 90; for (const g of this.gras) g.visible = !aus;
    if (aus) return;
    const weite = Math.min(21, 9 + dist * 0.4), o = this.grasOrt, schritt = weite / (58 * Math.sqrt(GUETE.gras));
    if (o && Math.hypot(o.x - x, o.z - z) < weite * 0.1 && Math.abs(o.weite / weite - 1) < 0.15 && performance.now() - o.t < 2500) return;
    this.grasOrt = { x, z, weite, t: performance.now() };
    const w = this.welt, m = new THREE.Matrix4(), q = new THREE.Quaternion(), achse = new THREE.Vector3(0, 1, 0), p = new THREE.Vector3(), s = new THREE.Vector3();
    const altaere = this.sim.voelker.filter((v) => v.altar).map((v) => v.altar);
    for (const g of this.gras) g.count = 0;
    for (let j = Math.floor((z - weite) / schritt); j * schritt < z + weite; j++) for (let i = Math.floor((x - weite) / schritt); i * schritt < x + weite; i++) {
      const k = Math.sin(i * 127.1 + j * 311.7) * 43758.5453, a = k - Math.floor(k), b2 = Math.sin(i * 269.5 + j * 183.3) * 43758.5453, b = b2 - Math.floor(b2), gx = (i + a) * schritt, gz = (j + b) * schritt, d = Math.hypot(gx - x, gz - z);
      if (d > weite) continue;
      const h = w.h(gx, gz); if (h < 0.9 + a * 0.5 || h > 11) continue;
      const voll = w.nahrung[w.zelle(gx, gz)]; if (voll < 0.16 + b * 0.5 || w.neigung(gx, gz) > 0.6) continue;
      const luft = stadtnetz.frei(gx, gz); if (luft < 0.08 + a * 0.35 || altaere.some((v) => Math.hypot(v.x - gx, v.z - gz) < v.r + 2.6 + a)) continue;
      const n = this.gras[Math.floor(((a * 7.3 + b * 3.1) % 1) * 4)]; if (n.count >= HALME) continue;
      const g = (0.75 + a * 0.75) * Math.min(1, voll * 1.15) * Math.min(1, (weite - d) / (weite * 0.2)) * (1.0 + schritt * 1.3) * Math.min(1, 0.45 + luft * 0.4);
      m.compose(p.set(gx, h + kruemmung(gx, gz) - 0.02, gz), q.setFromAxisAngle(achse, a * 6.28), s.set(g * 1.5, g, g * 1.5)); n.setMatrixAt(n.count++, m);
    }
    for (const g of this.gras) g.instanceMatrix.needsUpdate = true;
  }

  nahrung() {
    const a = this.nahrTex.image.data, n = this.welt.nahrung;
    for (let i = 0; i < n.length; i++) a[i * 2] = Math.min(255, n[i] * 150);
    this.nahrTex.needsUpdate = true;
  }
}
export { HALB };
