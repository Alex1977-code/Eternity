// Darstellung aller Lebewesen: je Form ein Instanz-Netz, Bewegung der Gliedmaßen im Shader.
import * as THREE from 'three';
import { U, RAUSCHEN, BEULE, kruemmung } from './gemeinsam.js';
import { hangHoehe } from './unterbau.js';
import { netzAus, inSchritten, arbeite, saeuger, rind, schaf, amphibie, fisch, fuehre, faerbe, verbinde } from './koerper.js';
import { G } from '../sim/gene.js';
import * as S from './saurier.js';
import * as T from './tiere.js';
import { GANGTEIL, HALTUNGSTEIL, SPALTEN, HOEHE, KNOCHEN, LIEGE, LIEGEN, GANG, tafel, gehe } from './gang.js';
import { Figuren } from './figuren.js';
import { Instanzen } from './instanzen.js';
import { FREI, tierLage, tierSchlaeft } from './haltung.js';
import { hoehenlage } from '../sim/tagesablauf.js';
import { GUETE } from './guete.js';
import { alsTier } from '../sim/wille.js';
import { trocken } from './wille.js';
import { mitSchein } from './schein.js';
import { N } from './phaenomene.js';
import { wuchs } from './aussehen.js';
import { GESICHT_V, GESICHT_F, LIPPEN } from './kopf.js';

const TAU = Math.PI * 2, { clamp, smoothstep } = THREE.MathUtils, MODELLE = { ...S.MODELLE, ...T.MODELLE }, BILD = { ...S.BILD, ...T.BILD };
// Wo die Wasserfläche gerade gezeichnet ist, ohne Erdkrümmung: dieselbe Rechnung wie ERDE_V in erde.js, mit Seegang, Tsunami und Strudel. Schwimmer bleiben darunter
export function spiegel(x, z) {
  const w = U.uWelle.value, f = Math.hypot(x, z), nah = 1 - smoothstep(f, 130, 420), t = U.uZeit.value; let hub = U.uMeer.value * nah + nah * (1 - 0.75 * U.uLandOrt.value) * (Math.sin(x * 0.35 + t * 0.9) * 0.05 + Math.sin(z * 0.28 - t * 0.7) * 0.05);
  if (w.w > 0) { const d = x * w.x + z * w.y - w.z, q = (z * w.x - x * w.y) / 120; hub += w.w * (d > 0 ? Math.exp(-d * d * 0.16) : Math.exp(d * 0.055)) * Math.exp(-q * q) * nah; }
  const s = N.uStrudel.value; if (s.w > 0) { const k = Math.hypot(x - s.x, z - s.y) / s.z; hub -= s.w * Math.exp(-k * k * 9) * nah - 0.16 * (1 - smoothstep(k, 0.8, 1.3)) * smoothstep(k, 0.3, 0.7) * nah; }
  return hub;
}

// Gangtafel als Textur: Der Shader mischt zwischen Phasen und Ausschlägen. uUhr steht in der Pause still.
const GU = { uGang: { value: null }, uKnochen: { value: KNOCHEN }, uUhr: { value: 0 }, uLiege: { value: LIEGE }, uGlut: { value: 1 } };
function gangtafel() {
  const d = tafel(), h = new Uint16Array(d.length); for (let i = 0; i < d.length; i++) h[i] = THREE.DataUtils.toHalfFloat(d[i]);
  const t = new THREE.DataTexture(h, SPALTEN, HOEHE, THREE.RGBAFormat, THREE.HalfFloatType); t.wrapS = THREE.RepeatWrapping; t.magFilter = t.minFilter = THREE.LinearFilter; t.needsUpdate = true; return t;
}

const GELENKE = /* glsl */`
attribute vec4 aG1, aG2, iBew; varying vec3 vObj; varying vec3 vArt; varying vec3 vMuster;
#ifdef MENSCH
attribute vec4 aArt, iPose, iGlied, iKleid; vec3 farbe(float f){ vec3 c = vec3(floor(f / 65536.0), mod(floor(f / 256.0), 256.0), mod(f, 256.0)) / 255.0; return c * c; }
#else
attribute vec3 aArt; attribute vec3 iHaut; attribute vec2 iPose;
#endif
void dreh(inout vec3 p, inout vec3 n, vec2 um, float w){ float c = cos(w), s = sin(w); p.yz -= um; p.yz = vec2(p.y*c - p.z*s, p.y*s + p.z*c) + um; n.yz = vec2(n.y*c - n.z*s, n.y*s + n.z*c); }
uniform float uUhr;
#ifdef MENSCH
${GESICHT_V}
${HALTUNGSTEIL}
#endif
${GANGTEIL}
${T.TIERGELENKE || 'bool bewegeTier(inout vec3 p, inout vec3 n){ return false; }'}
void bewege(inout vec3 p, inout vec3 n){
  if (aG1.z > 19.5) { if (bewegeTier(p, n)) return; }
  if (aG1.z > 13.5) { // Ruderflosse: schlägt auf und ab, die Vorderkante zieht voraus, Schub nach hinten
    float s = sign(p.x), d = max(abs(p.x) - aG1.x, 0.0), ph = iBew.x + aG1.w, w = 0.62 * sin(ph) * iBew.y - 0.1, c = cos(ph) * iBew.y, sp = min(d * 1.2, 1.0);
    p.y += (p.z - aG1.y + 0.35 * d) * 0.5 * c * sp; p.z += c * 0.32 * d; p.x = s * (min(abs(p.x), aG1.x) + cos(w) * d); p.y += sin(w) * d; float cw = cos(w), sw = sin(w) * s; n.xy = vec2(n.x * cw - n.y * sw, n.x * sw + n.y * cw); return; }
  if (aG1.z > 12.5) { float a = smoothstep(1.2, 3.0, -p.z), v = smoothstep(1.4, 4.2, p.z); p.x += sin(iBew.x + p.z * 1.1) * 0.22 * a * iBew.w + sin(uUhr * 0.37 + iBew.x * 0.1) * 0.22 * v * v; return; }
  if (aG1.z > 8.0) { // Wellen laufen zum Schwanz. Amphibien führen dazu ihre Füße, aG1.x = wie weit ein Punkt der Hand folgt
    float a = max(0.6 - p.z, 0.0), hand = 0.0, zeile = floor(aG1.w * 0.1 + 0.0005) - 1.0; if (zeile > -0.5) { hand = aG1.x; vec4 w = gangwert(zeile, aG1.w - 10.0 * (zeile + 1.0)); p += hand * mix(vec3(0.0, w.y, w.x), vec3(-sign(p.x) * 0.13, 0.02, -0.17), iPose.x); }
    if (aG1.z > 10.5) return;      // geführter Fuß ohne Körperwelle (Echse)
    p.x += sin(p.z * 5.0 + iBew.x) * a * a * 0.17 * iBew.w * (1.0 - 0.8 * hand); return; }
  if (aG1.z > 4.5 && aG1.z < 5.5) { // Flügelschlag: Der Außenflügel folgt verzögert und bleibt beim Abschlag fast gestreckt
    float s = sign(p.x), d = max(abs(p.x) - aG1.x, 0.0), k = sin(iBew.x - 1.1), w1 = 0.10 + 0.52 * sin(iBew.x) * iBew.y, w2 = w1 - 0.08 + (k > 0.0 ? 0.2 : 0.5) * k * iBew.y, innen = min(d, 1.4), aussen = max(d - 1.4, 0.0), wn = mix(w1, w2, smoothstep(1.2, 1.7, d)) * s;
    if (iPose.x > 0.0 && d > 0.0) { float f = iPose.x, w = -1.3 * f * smoothstep(0.0, 0.3, d), c = cos(w), q = sin(w); vec2 o = vec2(aG1.x, 0.2), r = vec2(abs(p.x), p.z) - o; r = vec2(r.x * c - r.y * q, r.x * q + r.y * c) * mix(1.0, 0.62, f); p.x = s * (r.x + o.x + 0.05 * f); p.z = r.y + o.y; p.y += 0.1 * f * smoothstep(0.0, 0.6, d); return; }
    p.y += sin(w1) * innen + sin(w2) * aussen; if (d > 0.0) p.x = s * (aG1.x + cos(w1) * innen + cos(w2) * aussen); n.xy = vec2(n.x * cos(wn) - n.y * sin(wn), n.x * sin(wn) + n.y * cos(wn)); return; }
  if (aG1.z > 6.0) { p.z += sin(iBew.x * 2.0 + p.z * 13.0) * 0.06 * aG1.w; return; }
  if (aG1.w > 9.5) { schreite(p, n); return; }
  // Einfache Beine ohne Gangwerk: aG = (Drehpunkt y, z, Ausschlag, Phase). Die Phase läuft rückwärts, so beugt sich das Knie beim Vorschwingen.
  if (aG2.z != 0.0) dreh(p, n, aG2.xy, aG2.z * max(sin(aG2.w - iBew.x), 0.0) * iBew.y);
  if (aG1.z != 0.0) dreh(p, n, aG1.xy, aG1.z * sin(aG1.w - iBew.x) * iBew.y);
}`;

// Zeichnung je Tierart (iHaut ist bei Tieren frei): x = glatt, Streifen, Flecken oder Sattel, y = Stärke, z = Schmuck
const ZEICHNUNG = /* glsl */`varying vec3 vMuster;
vec3 zeichne(vec3 c, float takt, float tief, float hoch){ if (vMuster.y < 0.01) return c; float d = 0.0;
  if (vMuster.x > 2.5) d = smoothstep(tief, hoch, vObj.y); else if (vMuster.x > 1.5) d = smoothstep(0.50, 0.60, n3(vObj * takt * 0.42)); else if (vMuster.x > 0.5) d = smoothstep(0.1, 0.5, sin(vObj.z * takt + n3(vObj * 5.0) * 3.0));
  c *= 1.0 + 0.15 * vMuster.z; return mix(c, c * 0.24, d * vMuster.y); }`;

const MUSTER = {
  // Gewebe, Streifen, Karos, Tupfen: vArt = (Stoff, Oberteil, Haut), vMuster.x = welches Muster
  // 6 = Haar: Strähnen statt Gewebe. Haut bekommt Röte an Knie, Ellbogen, Ohren und Händen, das Gesicht malt GESICHT_F aus kopf.js
  mensch: /* glsl */`float g = n3(vObj * 46.0) * 0.6 + n3(vObj * vec3(150.0, 20.0, 150.0)) * 0.4, stoff = smoothstep(0.02, 0.1, vArt.x), px = fwidth(vObj.y) + fwidth(vObj.x), nahm = smoothstep(0.02, 0.006, px), oberteil = smoothstep(0.5, 0.9, vArt.y / max(vArt.x, 0.001)), haut = smoothstep(0.35, 0.8, vArt.z); falte = 0.0;
    if (vMuster.x > 5.5) { // Haar
      float straehne = n3(vec3(vObj.x * 120.0, vObj.y * 9.0 + n3(vObj * 14.0) * 2.0, vObj.z * 120.0)), buendel = n3(vec3(vObj.x * 42.0, vObj.y * 5.0, vObj.z * 42.0)); if (oberteil > 0.5) { float hh = vArt.y / max(vArt.y + vArt.z, 0.001); if (hh < 0.12) discard; if (vArt.z > 0.0) { float axb = abs(vObj.x); vec2 lr = lippen(axb); if (vObj.z > 0.07 && min(lr.x + 0.002 - vObj.y, vObj.y - lr.y + 0.003) - max(axb - 0.0262, 0.0) * 1.3 > 0.0) discard; }      // Bart: Lippen frei
        if (vArt.z > 0.0) c *= 1.0 - 0.24 * smoothstep(1.578, 1.556, vObj.y) * smoothstep(1.47, 1.545, vObj.y) * smoothstep(0.065, 0.03, abs(vObj.x)); c *= mix(1.0, 0.50 + 0.62 * mix(0.55, straehne, nahm) + 0.34 * buendel, hh); c = mix(c, c * 0.55, smoothstep(1.62, 1.50, vObj.y) * 0.5 * hh); falte = (straehne * 0.0012 + buendel * 0.006) * hh; rauh = mix(0.6, 0.46 + 0.2 * straehne, hh); } else rauh = 0.7;      // hh: Ein Bart läuft am Rand in die Haut aus und endet dort
    } else {
    if (vMuster.x > 0.5 && oberteil > 0.0) { float d = 0.0; vec2 q = vec2(atan(vObj.x, vObj.z + 0.001) * 0.14, vObj.y); if (vMuster.x < 1.5) d = smoothstep(0.42, 0.5, abs(fract(q.y * 15.0) - 0.5) * 2.0 - 0.1); else if (vMuster.x < 2.5) d = smoothstep(0.6, 0.7, abs(fract(q.x * 24.0) - 0.5) * 2.0); else if (vMuster.x < 3.5) d = 0.5 * step(0.5, fract(q.y * 13.0)) + 0.5 * step(0.5, fract(q.x * 26.0)); else if (vMuster.x < 4.5) d = smoothstep(0.3, 0.22, length(fract(q * 21.0) - 0.5)); else d = step(0.0, vObj.y - 1.2 - 0.02 * sin(q.x * 40.0));
      c = mix(c, mix(c * 0.35, vec3(0.75, 0.72, 0.66), step(dot(c, vec3(0.333)), 0.16)), d * 0.75 * oberteil * max(nahm, 0.35)); }
    float saumDreck = smoothstep(0.36, 0.03, vObj.y) * (0.55 + 0.45 * g) * 0.36; vec3 staub = vec3(0.115, 0.085, 0.055);      // Staub und Erde am unteren Saum: dunkler Stoff wird heller, heller dunkler
    if (stoff > 0.01 && haut < 0.5 && nahm < 0.02) { c *= 0.90 + 0.12 * g; c = mix(c, staub, saumDreck); rauh = 0.93; }
    else if (stoff > 0.01 && haut < 0.5) { // Falten: Zug an Schultern, Ellbogen, Taille und Knie, lange Bahnen im Rock. Täler dunkler, Grate heller
      vec3 p = vObj; float w = n3(p * 6.0) * 1.6, rock = smoothstep(1.0, 0.75, p.y) * smoothstep(0.10, 0.17, length(p.xz)), a = atan(p.x, p.z);
      float quer = 1.0 - abs(2.0 * n3(vec3(p.x * 9.0 + w, p.y * 17.0 + abs(p.x) * 15.0 + w * 1.6, p.z * 9.0)) - 1.0), lang = 1.0 - abs(2.0 * n3(vec3(sin(a) * 5.5, p.y * 1.6 + w * 0.3, cos(a) * 5.5)) - 1.0), weich0 = n3(vec3(p.x * 15.0, p.y * 6.0, p.z * 15.0));
      float zug = 0.30 + 0.70 * max(max(exp(-pow((p.y - 1.06) / 0.07, 2.0)), exp(-pow((p.y - 1.38) / 0.07, 2.0)) * smoothstep(0.08, 0.16, abs(p.x))), max(exp(-pow((p.y - 1.15) / 0.06, 2.0)) * smoothstep(0.18, 0.21, abs(p.x)), exp(-pow((p.y - 0.50) / 0.09, 2.0)) + exp(-pow((p.y - 0.14) / 0.06, 2.0))));
      float f = mix(quer * quer * zug + weich0 * 0.45, lang * 1.15 + weich0 * 0.25, rock); c *= (0.80 + 0.30 * smoothstep(0.10, 0.90, f)) * (0.95 + 0.10 * g); falte = f * mix(0.0045, 0.012, rock) + g * 0.0012 * nahm; rauh = 0.93;
      // Webbild ohne Rauschen, erst wenn ein Faden größer als ein Bildpunkt wird: Köper (schräge Grate) an Hose und Rock, am Oberteil Leinwand oder Strick je nach Stück (vMuster.y)
      float fein = smoothstep(0.004, 0.0012, px), hose = 1.0 - oberteil, u = p.y * 1400.0, v = a * 210.0, wb = hose > 0.5 ? sin(u + v) : vMuster.y < 0.35 ? abs(sin(v * 0.6)) * 1.6 - 0.8 + 0.3 * sin(u * 1.2) : sin(u) * sin(v);
      c *= 1.0 + 0.09 * wb * fein; falte += wb * 0.00025 * fein;
      // Nähte und Säume: Seitennähte an Rumpf und Beinen, Armloch, Bündchen am Handgelenk und umgeschlagener Hosensaum
      float ax = abs(p.x), bein = step(p.y, 0.93), d = mix(abs(p.z + 0.004) + step(ax, 0.09) + step(0.18, ax), abs(p.z - 0.002) + step(0.072, ax) * step(ax, 0.112) + step(0.2, ax), bein);
      d = min(d, abs((ax - 0.2) * 0.96 - (p.y - 1.44) * 0.27) + step(p.y, 1.28) + step(1.5, p.y)); d = min(d, abs(p.y - 0.955) + step(ax, 0.2) + step(1.0, p.y)); d = min(d, abs(p.y - 0.13) + step(0.2, ax) + step(hose, 0.5));
      float steil = smoothstep(0.1, 0.3, fwidth(d) / px), naht = smoothstep(0.003 + px * 0.6, 0.0006, d) * smoothstep(0.012, 0.004, px) * steil * mix(1.0, 0.35 + 0.65 * step(0.45, fract((p.x + p.y + p.z) * 230.0)), fein), doppelt = (step(p.y, 0.13) * step(0.5, hose) + step(p.y, 0.955) * step(0.2, ax) * step(0.75, p.y)) * smoothstep(0.012, 0.004, px);
      float grat = smoothstep(0.011, 0.004, d) * smoothstep(0.012, 0.004, px) * steil - naht; c *= (1.0 - 0.42 * naht) * (1.0 + 0.10 * grat) * (1.0 - 0.08 * doppelt); falte += 0.0012 * grat - naht * 0.0018 + doppelt * 0.0015;
      // Abgewetzt an Knien und Ellbogen: heller, matter
      float abrieb = (exp(-pow((p.y - 0.50) / 0.06, 2.0)) * smoothstep(-0.01, 0.04, p.z) * step(ax, 0.2) + exp(-pow((p.y - 1.16) / 0.05, 2.0)) * step(0.2, ax) * smoothstep(0.0, -0.04, p.z)) * (0.6 + 0.4 * quer);
      c = mix(c, vec3(dot(c, vec3(0.3, 0.5, 0.2))) * 1.25 + 0.006, abrieb * 0.2); c = mix(c, staub, saumDreck * (0.7 + 0.6 * weich0)); c += c * pow(1.0 - abs(dot(normalize(vNormal), normalize(vViewPosition))), 3.0) * 0.35;      // Fussel am Umriss
    } else if (haut > 0.0) {
      float fl = n3(vObj * 24.0), po = n3(vObj * 210.0); c *= mix(vec3(0.93, 0.96, 0.97), vec3(1.07, 1.0, 0.97), fl); c *= 1.0 + (po - 0.5) * 0.10 * nahm; falte = po * 0.0005 * nahm + fl * 0.0006; rauh = 0.6 + 0.12 * fl; hautRot = 1.0;
      float ax = abs(vObj.x), y = vObj.y; if (y > 1.47) {      // Kopf und Hals: glatte Haut statt Tonknete, das Gesicht malt kopf.js
        c /= mix(vec3(0.93, 0.96, 0.97), vec3(1.07, 1.0, 0.97), fl); c *= mix(vec3(0.975, 0.99, 0.995), vec3(1.025, 1.0, 0.99), fl) * (1.0 - (po - 0.5) * 0.06 * nahm); falte = po * 0.00016 * nahm + fl * 0.00015; rauh = 0.56 + 0.1 * fl;
        if (y > 1.54 && y < 1.79 && vObj.z > 0.0 && px < 0.03) ${GESICHT_F} }
      else if (y < 0.86 && ax > 0.2) { float kn = fract(vObj.y * 34.0); c = mix(c, c * vec3(1.10, 0.84, 0.80), smoothstep(0.80, 0.77, y) * 0.4); c *= 1.0 - 0.10 * smoothstep(0.12, 0.0, abs(kn - 0.5)) * nahm; }      // Hände: Fingerkuppen röter, Knöchel
      float warm = exp(-pow((y - 0.505) / 0.045, 2.0)) * smoothstep(0.0, 0.05, vObj.z) * step(ax, 0.16) + exp(-pow((y - 1.16) / 0.04, 2.0)) * step(0.2, ax) * smoothstep(0.0, -0.04, vObj.z) + smoothstep(0.079, 0.086, ax) * step(1.64, y) * step(y, 1.715) * step(abs(vObj.z + 0.02), 0.03) * step(ax, 0.11) + step(y, 0.9) * step(0.21, ax) * 0.5;
      c = mix(c, c * vec3(1.10, 0.86, 0.82), min(warm, 1.0) * 0.32);      // Knie, Ellbogen, Ohren und Hände etwas röter
    }
    else rauh = 0.7; }`,
  // Fell: Strich längs des Körpers (an Hals und Beinen abwärts), Büschel, Gegenschattierung, Abzeichen. Das Schaf (iHaut = 0) trägt krause Wolle, unten etwas schmutzig
  fell: /* glsl */`if (vArt.y > 0.5) { falte = 0.0; rauh = 0.12; } else { c = zeichne(c, 22.0, 0.55, 0.95); flaum = 1.0; float schaf = 1.0 - step(0.004, vMuster.x + vMuster.y + vMuster.z), nah = smoothstep(0.03, 0.008, length(fwidth(vObj))), kopf = smoothstep(0.35, 0.75, vObj.z), bein = smoothstep(0.66, 0.5, vObj.y) * (1.0 - kopf), wild = (1.0 - schaf) * smoothstep(0.2, 0.6, vArt.x);
    vec3 q = mix(vObj * mix(vec3(85.0, 85.0, 15.0), vec3(85.0, 17.0, 85.0), max(bein, kopf * 0.7)), vObj * 64.0, schaf); float h = n3(q), gr = n3(vObj * 5.0), bu = n3(vObj * vec3(13.0, 13.0, 7.0) + 3.0), t = (vObj.y - 0.82 - 0.38 * kopf) / (0.2 - 0.09 * kopf);
    c = mix(c, mix(c, vec3(dot(c, vec3(0.3, 0.5, 0.2))), 0.2) * 0.64, smoothstep(0.1, 1.1, t) * 0.55 * wild); c = mix(c, c * 1.32 + vec3(0.016, 0.012, 0.008), (smoothstep(-0.25, -1.0, t) * (1.0 - bein) * 0.5 + smoothstep(0.1, 0.065, abs(vObj.x)) * bein * smoothstep(0.2, 0.55, vObj.y) * 0.3) * wild);      // Rücken dunkler, Bauch und Innenseiten heller
    c *= 1.0 - 0.3 * smoothstep(0.42, 0.18, vObj.y) * wild * (0.4 + 0.6 * vMuster.z); c = mix(c, c * 1.4 + 0.02, smoothstep(0.84, 0.93, vObj.z) * smoothstep(1.25, 1.17, vObj.y) * wild * 0.45);      // dunkle Läufe, helle Schnauze
    c = mix(c, c * vec3(0.84, 0.78, 0.66), smoothstep(0.86, 0.62, vObj.y) * schaf * smoothstep(0.3, 0.6, vArt.x) * 0.55); c *= mix(1.0, mix(0.74 + 0.52 * h, 0.76 + 0.48 * h, schaf), nah) * (0.86 + 0.28 * gr) * (1.0 + mix(0.2, 0.42, schaf) * (bu - 0.5)); falte = h * mix(0.005, 0.011, schaf) * nah + bu * 0.012; rauh = 0.96; }`,      // vArt.y = 1: Auge, glatt und glänzend
  schuppen: /* glsl */`c = zeichne(c, 26.0, -0.02, 0.12); vec2 q = vec2(vObj.z * 30.0, vObj.y * 34.0); q.x += floor(mod(floor(q.y), 2.0)) * 0.5; vec2 f = fract(q) - vec2(0.35, 0.5); float s = smoothstep(0.62, 0.35, length(f * vec2(0.9, 1.0)));
    float flanke = smoothstep(0.0, 0.5, vArt.x); c *= mix(1.0, 0.68 + 0.5 * s, flanke); c = mix(c, c * 0.32, smoothstep(0.03, 0.16, vObj.y)); c = mix(c, c * 0.5, smoothstep(0.55, 0.72, n3(vObj * vec3(3.0, 4.0, 13.0))) * flanke); c += 0.10 * s * flanke; falte = s * 0.006; rauh = 0.26;`,
  haut: /* glsl */`c = zeichne(c, 24.0, 0.14, 0.3); flaum = 0.2; float fl = smoothstep(0.52, 0.66, n3(vObj * 12.0)), w = n3(vObj * 60.0); c *= 0.8 + 0.4 * w; c = mix(c, c * 0.26, fl * smoothstep(0.1, 0.2, vObj.y) * vArt.x);
    float ruecken = smoothstep(0.16, 0.27, vObj.y); c = mix(c, mix(c, vec3(dot(c, vec3(0.3, 0.5, 0.2))), 0.3) * 0.66, ruecken * 0.65); c = mix(c, c * 1.35 + vec3(0.02, 0.02, 0.01), smoothstep(0.12, 0.06, vObj.y) * 0.6); falte = w * 0.008; rauh = 0.34;`,
  saurier: S.HAUTMUSTER,
  ...T.MUSTER,      // eigene Zeichnung je neuer Art aus tiere.js
  zelle: /* glsl */`float w = n3(vObj * 24.0); c *= 0.8 + 0.4 * w; falte = w * 0.01; rauh = 0.35;`,
};

// Im Sonnenlicht, schon mit Schatten: flaum gibt Fell und Federn einen weichen hellen Rand, im Gegenlicht stärker; hautRot färbt den Übergang von Licht zu Schatten warm, wie Licht, das unter der Haut weiterläuft
const SAUMLICHT = THREE.ShaderChunk.lights_fragment_begin.replace('\t\tRE_Direct( directLight, geometryPosition, geometryNormal, geometryViewDir, geometryClearcoatNormal, material, reflectedLight );\n\t}\n\t#pragma unroll_loop_end\n#endif\n#if ( NUM_RECT_AREA_LIGHTS',
  `\t\t{ float nv = saturate(dot(geometryNormal, geometryViewDir)), nl = dot(geometryNormal, directLight.direction); reflectedLight.directDiffuse += material.diffuseColor * directLight.color * RECIPROCAL_PI * (flaum * pow(1.0 - nv, 3.0) * (0.25 + 0.9 * saturate(dot(directLight.direction, -geometryViewDir))) * saturate(nl + 0.6) + hautRot * vec3(0.085, 0.032, 0.021) * smoothstep(-0.3, 0.05, nl) * smoothstep(0.45, 0.0, nl)); }
\t\tRE_Direct( directLight, geometryPosition, geometryNormal, geometryViewDir, geometryClearcoatNormal, material, reflectedLight );\n\t}\n\t#pragma unroll_loop_end\n#endif\n#if ( NUM_RECT_AREA_LIGHTS`);
function material(muster) {
  const mensch = muster === 'mensch';
  const m = new THREE.MeshStandardMaterial({ vertexColors: true, side: muster === 'schuppen' || muster === 'saurier' ? THREE.DoubleSide : THREE.FrontSide }); if (muster === 'saurier') m.defines.SAURIER = 1; if (mensch) m.defines.MENSCH = 1; m.customProgramCacheKey = () => `wesen-${muster}`;      // sonst teilen sich alle Muster das zuerst übersetzte Programm
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, GU); s.uniforms.uNacht = U.uNacht; s.vertexShader = s.vertexShader.replace('#include <common>', `#include <common>\n${GELENKE}`)
      .replace('#include <beginnormal_vertex>', `vec3 objectNormal = normal, gP = position;${mensch ? '\n#ifdef USE_INSTANCING_COLOR\nvGesicht = floor(instanceColor.r / 4.0); gesichtsform(gP, vGesicht, floor(instanceColor.g / 4.0), floor(instanceColor.b / 4.0));\n#else\nvGesicht = 0.0; vZug = vec4(0.0);\n#endif\n' : ''} bewege(gP, objectNormal); vObj = position; ${mensch ? 'vArt = vec3(aArt.x + aArt.y + aArt.w, aArt.x, aArt.z); vMuster = vec3(floor(iKleid.w / 262144.0), fract(iKleid.x * 0.000613), fract(iKleid.z * 0.000731));' : 'vArt = aArt; vMuster = iHaut;'}`)
      .replace('#include <begin_vertex>', 'vec3 transformed = gP;')
      .replace('#include <color_vertex>', `vColor = vec4(color + ${mensch ? 'farbe(iKleid.x) * aArt.y + farbe(iKleid.z) * aArt.z + farbe(iKleid.y) * aArt.w' : 'iHaut * aArt.z'}, 1.0);
        #ifdef USE_INSTANCING_COLOR
          vColor.rgb += ${mensch ? 'mod(instanceColor.rgb, 4.0)' : 'instanceColor.rgb'} * aArt.x;      // bei Menschen reisen Gesicht, Miene und Anlagen in den Farbwerten über 4 mit (figuren.js)
        #endif`);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\nvarying vec3 vObj, vArt; uniform float uNacht; float falte, rauh, flaum = 0.0, hautRot = 0.0; ${RAUSCHEN} ${BEULE} ${['fell', 'haut', 'schuppen'].includes(muster) ? ZEICHNUNG : ''}${mensch ? `varying vec3 vMuster; varying float vGesicht; varying vec4 vZug; ${LIPPEN}` : ''}`)
      .replace('#include <color_fragment>', `diffuseColor *= vColor; { vec3 c = diffuseColor.rgb; ${MUSTER[muster]} diffuseColor.rgb = c; }`)
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor = rauh;')
      .replace('#include <lights_physical_fragment>', mensch ? '#include <lights_physical_fragment>\nif (hautRot > 0.5) { material.specularColor *= 0.7; material.specularColorBlended *= 0.7; }' : '#include <lights_physical_fragment>')      // Haut glänzt nicht wie Kunststoff
      .replace('#include <normal_fragment_maps>', 'normal = beule(normal, falte, 1.0);')
      .replace('#include <lights_fragment_begin>', SAUMLICHT)
      // Nachts bleiben Gestalten lesbar: ein Hauch Himmelslicht und ein heller Saum am Umriss, wie bei Mondschein
      .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
        if (uNacht > 0.05) { float saum = 1.0 - abs(dot(normal, normalize(vViewPosition))); totalEmissiveRadiance += (diffuseColor.rgb * vec3(0.055, 0.070, 0.105) + vec3(0.010, 0.014, 0.024) * saum * saum) * uNacht; }${mensch ? '\nif (vArt.z > 0.4 && vMuster.x < 5.5) totalEmissiveRadiance += diffuseColor.rgb * vec3(0.036, 0.017, 0.012) * (1.0 - 0.85 * uNacht);      // Licht, das unter der Haut weiterläuft' : ''}`);
  };
  return mitSchein(m);
}
// Was leuchtet, braucht kein Licht von außen: Flammen, Lampen, Bildschirme. Nachts heller, damit es glüht
function lichtMaterial() {
  const m = new THREE.MeshBasicMaterial({ vertexColors: true, fog: false }); m.defines = { MENSCH: 1 };
  m.onBeforeCompile = (s) => { Object.assign(s.uniforms, GU); s.vertexShader = s.vertexShader.replace('#include <common>', `#include <common>\nuniform float uGlut;\n${GELENKE}`).replace('#include <begin_vertex>', 'vec3 transformed = position, egal = normal; bewege(transformed, egal);').replace('#include <color_vertex>', 'vColor = vec4(color * uGlut, 1.0);'); };
  return m;
}
function schattenMaterial(saurier, mensch) {
  const m = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, side: saurier ? THREE.DoubleSide : THREE.FrontSide }); if (saurier) m.defines = { ...m.defines, SAURIER: 1 }; if (mensch) m.defines = { ...m.defines, MENSCH: 1 };
  m.onBeforeCompile = (s) => { Object.assign(s.uniforms, GU); s.vertexShader = s.vertexShader.replace('#include <common>', `#include <common>\n${GELENKE}`).replace('#include <begin_vertex>', 'vec3 transformed = position, egal = normal; bewege(transformed, egal);'); };
  return m;
}
// Durchscheinende Zellhaut: klar in der Mitte, dichter am Rand, körniges Plasma
function hautMaterial() {
  const m = new THREE.MeshStandardMaterial({ vertexColors: true, transparent: true, depthWrite: false, roughness: 0.14, envMapIntensity: 1.6 });
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, GU); s.vertexShader = s.vertexShader.replace('#include <common>', `#include <common>\n${GELENKE}`)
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

// Jede Tierart hat ihre Farbe und Zeichnung, jedes Tier weicht ein wenig davon ab
const zeichnung = new THREE.Color(), HELL = new THREE.Color(1.6, 1.3, 0.7);
// Ab welcher Bildhöhe in Punkten ein Tier sein feines Netz bekommt
const NAH_TIER = GUETE.fein <= 1 ? 46 : GUETE.fein < 1.5 ? 64 : 100;
// Kranke Tiere verlieren ihre Farbe, statt grün zu werden
const blass = (c) => { const g = (c.r * 0.3 + c.g * 0.5 + c.b * 0.2) * 1.15 + 0.015; c.r += (g * 1.04 - c.r) * 0.62; c.g += (g - c.g) * 0.62; c.b += (g * 0.92 - c.b) * 0.62; };
function farbton(g, art) { let f = g[G.FARBE]; if (art) { const a = art.gene[G.FARBE]; let d = f - a; d -= Math.round(d); f = a + d * 0.3; } return f - Math.floor(f); }

// Kontaktschatten: ein weicher dunkler Fleck knapp über dem Boden unter jedem nahen Wesen, damit niemand schwebt. Liegt schräg wie der Hang, schreibt keine Tiefe und rückt per polygonOffset vor den Boden
const FLECKEN = 320, NAH_FLECK = 70;
class Flecken {
  constructor(szene) {
    const m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -4, fog: false,
      vertexShader: 'varying vec2 vQ; varying float vS; void main(){ vQ = position.xz; vS = instanceColor.r; gl_Position = projectionMatrix * modelViewMatrix * instanceMatrix * vec4(position, 1.0); }',
      fragmentShader: 'varying vec2 vQ; varying float vS; void main(){ float r = dot(vQ, vQ); if (r >= 1.0) discard; float a = 1.0 - r; gl_FragColor = vec4(0.0, 0.0, 0.0, vS * a * sqrt(a)); }' });
    this.n = new THREE.InstancedMesh(new THREE.PlaneGeometry(2, 2).rotateX(-Math.PI / 2), m, FLECKEN); this.n.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(FLECKEN * 3), 3);
    this.n.count = 0; this.n.frustumCulled = false; this.n.renderOrder = 1; this.n.name = 'kontaktschatten'; szene.add(this.n); this.m = new THREE.Matrix4(); this.q = new THREE.Quaternion(); this.dreh = new THREE.Quaternion(); this.v = new THREE.Vector3(); this.s = new THREE.Vector3(); this.p = new THREE.Vector3(); this.auf = new THREE.Vector3(0, 1, 0); this.y = new THREE.Vector3(0, 1, 0);
  }
  anfang(B, w) { this.i = 0; this.B = B; this.w = w; this.stark = 0.75 * (1 - 0.6 * B.nacht) * (1 - 0.35 * U.uNass.value); }
  // x, z: Mitte; boden: Höhe der Standfläche samt Erdkrümmung; schwebt: Abstand der Füße zum Boden; l, b: halbe Länge und Breite; r: Blickrichtung wie st.r
  setze(x, z, boden, schwebt, l, b, r) {
    const B = this.B; if (this.i >= FLECKEN || !this.w) return; const d = Math.hypot(x - B.kx, boden - B.ky, z - B.kz); if (d > NAH_FLECK) return;
    const hoch = Math.max(0, schwebt), s = this.stark * Math.exp(-hoch * 1.1) * (1 - smoothstep(d, NAH_FLECK * 0.55, NAH_FLECK)); if (s < 0.02) return; const w = this.w, e = 0.3, k = 1 + Math.min(hoch, 2) * 0.35;
    this.v.set(w.h(x - e, z) - w.h(x + e, z), 2 * e, w.h(x, z - e) - w.h(x, z + e)).normalize(); this.q.setFromUnitVectors(this.y, this.v).multiply(this.dreh.setFromAxisAngle(this.auf, Math.PI / 2 - r));
    this.m.compose(this.p.set(x, boden + 0.035, z), this.q, this.s.set(b * k, 1, l * k)); this.n.setMatrixAt(this.i, this.m); this.n.instanceColor.setX(this.i, s); this.i++;
  }
  fertig() { const n = this.n; n.count = this.i; n.visible = this.i > 0; if (this.i) { n.instanceMatrix.needsUpdate = true; n.instanceColor.needsUpdate = true; } }
}

const VIEH = { rind, schaf }, OHNE_MASZ = { vorn: 1, hinten: -1, breit: 0.5, hoch: 1, tief: 0 };
const FISCH = { gang: 'schwimm', schritt: 1.25 }, OHNE = { masz: 0.5, ton: [0.1, 0.3, 0.3], gang: 'lauf', schritt: 2 };

export class WesenBild {
  constructor(szene) {
    GU.uGang.value ||= gangtafel(); this.szene = szene; this.netze = {}; this.tiefe = schattenMaterial(); const z = zelle(), k = kolonie(), mz = material('zelle'), mh = hautMaterial(), sch = T.tierMaterial(material('schuppen'), 'fisch'), ha = material('haut'), fe = material('fell');
    const netz = (name, g, m, schatten = true, zahl = 96) => this._netz(name, g, m, schatten, zahl);
    netz('zelleKern', z.kern, mz, false); netz('kolonieKern', k.kern, mz, false); netz('zelleHaut', z.haut, mh, false); netz('kolonieHaut', k.haut, mh, false);
    // Jede Gestalt zweimal: fein für nah, grob für fern. Es ist immer dasselbe eine Tier
    netz('fisch', fisch(), sch); { const g = this.netze.fisch.g; g.computeBoundingBox(); this.fischOben = g.boundingBox.max.y; }      // bis zur Spitze der Rückenflosse
    netz('fischFern', fisch(2.4), sch, true, 128); netz('amphibie', amphibie(), ha); netz('amphibieFern', amphibie(2.5), ha, true, 128); netz('saeuger', saeuger(), fe); netz('saeugerFern', saeuger(2.5), fe, true, 128); this.fell = fe;
    this.menschen = new Figuren(szene, { mensch: material('mensch'), licht: lichtMaterial(), schatten: schattenMaterial(false, true) });
    this.ring = new THREE.Mesh(new THREE.RingGeometry(0.9, 1, 48).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0xffe2a8, transparent: true, opacity: 0.9, depthTest: false }));
    this.ring.renderOrder = 9; this.ring.visible = false; szene.add(this.ring); this.flecken = new Flecken(szene);
    this.orte = new Map();      // id -> Bildposition, für Auswahl und Kamera
    this.gang = new Map(); this.uhr = 0; this.masse = {}; this.baut = new Map(); this.arten = new Map(); this.nr = 0; this.gezeigt = 0;
    this.m = new THREE.Matrix4(); this.q = new THREE.Quaternion(); this.e = new THREE.Euler(0, 0, 0, 'YXZ'); this.p = new THREE.Vector3(); this.s = new THREE.Vector3(); this.c = new THREE.Color();
    this.kegel = new THREE.Frustum(); this.pv = new THREE.Matrix4(); const E = this.kegel.planes;
    this.B = { gang: this.gang, welle: null, sicht: (x, y, z, r) => { if (!this.kam) return true; for (let i = 0; i < 4; i++) { const n = E[i].normal; if (n.x * x + n.y * y + n.z * z + E[i].constant < -r) return false; } return true; } };
  }
  _netz(name, g, m, schatten, zahl, tiefe = this.tiefe) { return this.netze[name] = new Instanzen(this.szene, name, g, m, schatten, zahl, FELDER, tiefe); }
  _setze(name, ph, g, beug, wind, haut, kopf = 0, liegt = 0) {
    const n = this.netze[name], j = n.platz(), A = n.A, e = this.m.elements, c = this.c; for (let i = 0; i < 16; i++) A[j + i] = e[i]; A[j + 16] = c.r; A[j + 17] = c.g; A[j + 18] = c.b; A[j + 19] = ph; A[j + 20] = g; A[j + 21] = beug; A[j + 22] = wind; A[j + 23] = kopf; A[j + 24] = liegt; A[j + 25] = haut ? haut.r : 1; A[j + 26] = haut ? haut.g : 1; A[j + 27] = haut ? haut.b : 1;
  }

  // Winzige Platzhalter für alle Stoffe, die sonst erst mitten im Spiel zum ersten Mal auftreten: gebaut wie die echten Netze, also mit denselben Shadern, gezeichnet werden sie nie (ui/vorwaermen.js)
  proben() {
    const ablage = new THREE.Group(), g = new THREE.BufferGeometry(); for (const [k, n] of [['position', 3], ['normal', 3], ['color', 3], ['aG1', 4], ['aG2', 4], ['aArt', 3]]) g.setAttribute(k, new THREE.BufferAttribute(new Float32Array(n * 3), n)); this.st ||= schattenMaterial(true);
    const probe = (stoff, schatten, tiefe) => { const n = new Instanzen(ablage, 'probe', g.clone(), stoff, schatten, 1, FELDER, tiefe).n; ablage.remove(n); return n; }, F = this.menschen.stoffe, N = (...l) => l.map((k) => this.netze[k].n);
    const arten = ['qualle', 'krake', 'hai', 'echse', 'raptor', 'schildkroete', 'meer', 'urvogel', 'moewe', 'adler', 'wal'], art = (a) => { const m = this._stoff(a); return probe(m, !m.transparent, this.st); };
    return { zellen: N('zelleKern', 'zelleHaut', 'kolonieKern', 'kolonieHaut'), tiere: [...N('fisch', 'amphibie'), ...arten.map(art), ...N('saeuger')], menschen: [probe(F.mensch, true, F.schatten), probe(F.licht, false, F.schatten)] };
  }
  // Haut und Schatten einer Bauart, je einmal
  _stoff(art) { const l = this.stoffe ||= {}; return l[art] ||= T.MUSTER?.[art] ? (T.tierMaterial || ((m) => m))(material(art), art) : art === 'meer' && T.tierMaterial ? T.tierMaterial(material('saurier'), art) : (this.sm ||= material('saurier')); }
  // Saurier und andere Arten: erst das grobe Netz, dann das feine, beides in kleinen Stücken. Auch der Meeressaurier scheint durchs Wasser wie die Tiere aus tiere.js. Ohne Modell bleibt die Art unsichtbar.
  *_koerper(art) {
    const fein = GUETE.fein, baue = (mal) => () => { const alt = GUETE.fein; GUETE.fein = fein * mal; try { const g = MODELLE[art]?.() || null; if (g && art === 'echse') fuehre(g, art, 0.036, 0.138); return g; } finally { GUETE.fein = alt; } }, vieh = VIEH[art], haut = vieh ? this.fell : this._stoff(art); this.st ||= schattenMaterial(true);
    for (const [name, mal, zahl] of [[`${art}Fern`, 2.3, 48], [art, 1, 24]]) { const g = yield* inSchritten(vieh ? () => vieh(mal > 1 ? 2.4 : 1) : baue(mal)); if (!g) break; g.computeBoundingBox(); const b = g.boundingBox; this.masse[art] = { vorn: b.max.z, hinten: b.min.z, breit: b.max.x, hoch: b.max.y, tief: b.min.y }; this._netz(name, g, haut, !haut.transparent, zahl, vieh ? this.tiefe : this.st); yield; }
    this.masse[art] ||= { ...OHNE_MASZ };
  }
  // Ein Stück weiterbauen. eilig: steht schon im Bild. Rückgabe: ob noch etwas zu tun ist
  baueKoerper(ms = 2) {
    const l = this.baut; if (!l.size) return false; let art = null; for (const [k, j] of l) if (art === null || j.eilig && !l.get(art).eilig) art = k; const j = l.get(art);
    try { if (arbeite(j.g, j.eilig ? Math.max(ms, 6) : ms).done) l.delete(art); } catch (x) { console.warn('Modell fehlt:', art, x); this.masse[art] ||= { ...OHNE_MASZ }; l.delete(art); } return l.size > 0;
  }
  // Das Netz einer Art, sobald es eines gibt, notfalls vorerst das grobe
  koerper(art, eilig = true) { const n = this.netze[art]; if (n) return n; const j = this.baut.get(art); if (j) { if (eilig) j.eilig = true; } else if (!this.masse[art]) this.baut.set(art, { g: this._koerper(art), eilig }); return this.netze[`${art}Fern`] || null; }
  // Alle Arten, die es in dieser Welt geben kann, in Ruhe vorbauen
  aufVorrat() { for (const art of [...Object.keys(MODELLE), ...Object.keys(VIEH)]) this.koerper(art, false); }

  // Neigung nach dem Gelände unter Vorder- und Hinterbeinen. Liefert die Höhe des Körpers; st.neig und st.roll laufen weich mit
  hang(st, w, x, z, v, h, b, stark, dt) {
    const c = Math.cos(st.r), s = Math.sin(st.r), hv = w.h(x + c * v, z + s * v), hh = w.h(x + c * h, z + s * h), l = w.h(x + s * b, z - c * b), r = w.h(x - s * b, z + c * b), g = st.neu ? 1 : 1 - Math.exp(-dt * 6);
    st.neig += (-clamp(Math.atan2(hv - hh, v - h) * stark, -0.42, 0.42) - st.neig) * g; st.roll += (clamp(Math.atan2(l - r, 2 * b) * stark, -0.3, 0.3) - st.roll) * g;
    const y = hh + (hv - hh) * -h / (v - h), m = w.h(x, z); return stark < 1 ? m : Math.min(y, (y + m) / 2 + 0.12);
  }
  // Lange Schwimmer weichen mit Hals und Schwanz dem Ufer aus: so weit rückt der gezeichnete Körper zur Seite
  ufer(st, w, x, z, M, k, y, dt) {
    const c = Math.cos(st.r), s = Math.sin(st.r), unten = y + (M.tief * 0.6 - 0.1) * k; let ox = 0, oz = 0;
    for (let i = 0; i < 3; i++) for (let j = 0; j < 5; j++) { const v = j === 0 ? M.vorn : j === 1 ? M.vorn * 0.5 : j === 2 ? M.hinten : 0.3, b = j === 3 ? M.breit : j === 4 ? -M.breit : 0, px = (c * v + s * b) * k, pz = (s * v - c * b) * k, e = w.h(x + ox + px, z + oz + pz) - unten; if (e <= 0) continue; const l = Math.hypot(px, pz) || 1, u = Math.min(1.2, e * 0.9); ox -= px / l * u; oz -= pz / l * u; }
    const g = st.neu ? 1 : 1 - Math.exp(-dt * 2.5), l = Math.max(1, Math.hypot(ox, oz) / 4); st.ax += (ox / l - st.ax) * g; st.az += (oz / l - st.az) * g;
  }

  // kamera: für Sichtkegel und Detailstufe. nacht: 0 bis 1
  bild(sim, a, zeit, dist, auswahl, kamera = null) {
    if (this.sim !== sim) { this.gang.clear(); this.orte.clear(); this.menschen.bauten = -1; }
    const n = this.netze, B = this.B, M_ = this.menschen; this.baueKoerper(); for (const k in n) n[k].i = 0; this.nr++;
    const echt = Math.min(0.1, Math.max(0, zeit - (this.zeit ?? zeit))), jetzt = sim.takt + a, dt = this.sim === sim && this.jetzt === jetzt ? 0 : echt, uhr = this.uhr = (this.uhr || zeit) + dt; this.sim = sim; this.jetzt = jetzt; this.zeit = zeit; GU.uUhr.value = uhr;      // In der Pause steht alles still: Dann rückt die Simulation nicht vor
    this.ring.visible = false; this.kam = kamera; if (kamera) { this.kegel.setFromProjectionMatrix(this.pv.multiplyMatrices(kamera.projectionMatrix, kamera.matrixWorldInverse.copy(kamera.matrixWorld).invert())); const E = kamera.matrixWorld.elements; B.kx = E[12]; B.ky = E[13]; B.kz = E[14]; B.px = kamera.projectionMatrix.elements[5] * innerHeight / 2; } else { B.kx = 0; B.ky = dist; B.kz = 0; B.px = 900; }
    if (this.artenVon !== sim.arten || this.artenZahl !== sim.arten.length) { this.arten.clear(); for (const q of sim.arten) this.arten.set(q.id, q); this.artenVon = sim.arten; this.artenZahl = sim.arten.length; }
    B.a = a; B.dt = dt; B.auswahl = auswahl; B.uhr = uhr; B.nr = this.nr; B.lupe = clamp(dist / 55, 1, 2.4); B.meer = U.uMeer.value; B.welle = U.uWelle.value; B.nacht = U.uNacht.value; GU.uGlut.value = 1 + 2.4 * B.nacht; M_.bord = this.bord; M_.anfang(sim, B); M_._raum(sim, this.zufall?.bauten?.stadt || null); const F = this.flecken; F.anfang(B, kamera ? this.grund(sim.welt) : null);      // samt Böschung unter den Häusern, sonst steckt der halbe Schatten im Hang
    const liste = sim.wesen; let gezeigt = 0, vorher = null; for (let i = 0; i < liste.length; i++) {
      const o = liste[i]; let st = this.gang.get(o.id); const x = o.px + (o.x - o.px) * a, z = o.pz + (o.z - o.pz) * a; if (!st) { this.gang.set(o.id, st = { ph: (o.id * 1.7) % TAU, g: 0, r: o.r, x, z, v: 0, w: 0, neig: 0, roll: 0, y: 0, wx: 0, wz: 0, rad: 0, fl: 0, fx: 0, fz: 0, ax: 0, az: 0, lang: 0, tritt: 0, neu: true, nr: 0, kopf: 0, liegt: 0, hoehe: 0.5, fern: true, gleit: 1, mensch: null, ort: { x, y: 0, z, innen: false } }); this.orte.set(o.id, st.ort); } st.nr = this.nr;
      if (o.volk >= 0 && alsTier(sim, o)) this._tier(sim, o, st, x, z, auswahl, true);      // vom göttlichen Willen in ein Schaf verwandelt
      else if (o.volk >= 0) { if (!vorher || vorher.id !== o.volk) vorher = sim.volk(o.volk); if (M_.zeige(sim, o, st, vorher, x, z)) this._fleckMensch(sim, o, st); gezeigt++; if (o.id === auswahl && !st.ort.innen) this._ring(st.ort.x, st.ort.y, st.ort.z, (0.75 + Math.sin(zeit * 3) * 0.05) * B.lupe); }
      else if (o.art && BILD[o.art]) this._art(sim, o, st, x, z, dist, auswahl);
      else { // Wer ausreißt, läuft dort, wo der Zufall ihn hinschickt, und kehrt danach weich zurück
        const b = this.bord?.size ? this.bord.get(o.id) : null, f = b && b.flucht; if (f) { st.fx = b.x; st.fz = b.z; } if (f || st.fl > 0.01) { st.fl += ((f ? 1 : 0) - st.fl) * (1 - Math.exp(-dt * 1.6)); this._tier(sim, o, st, x + (st.fx - x) * st.fl, z + (st.fz - z) * st.fl, auswahl); } else this._tier(sim, o, st, x, z, auswahl); }
      st.neu = false;
    }
    if (dt) this._abstand(dt); this.gezeigt = gezeigt; if (this.gang.size !== liste.length) for (const [id, st] of this.gang) if (st.nr !== this.nr) { this.gang.delete(id); this.orte.delete(id); }
    for (const k in n) n[k].fertig(); M_.ende(); F.fertig();
  }
  // Kontaktschatten unter einem Menschen, der draußen auf festem Grund steht; wer schwimmt oder an Bord ist, bekommt keinen
  _fleckMensch(sim, o, st) {
    const q = st.ort, F = this.flecken; if (q.innen || !F.w) return; const h = sim.welt.h(q.x, q.z); if (h < this.B.meer + 0.05) return; const g = kruemmung(q.x, q.z) + this.menschen.boden(q.x, q.z), r = 0.29 * this.B.lupe * wuchs(o.alter); F.setze(q.x, q.z, g, q.y - g, r, r * 0.9, st.r);
  }
  // Große Tiere stecken nicht ineinander: Wer zu nah ist, rückt im Bild weich zur Seite, der Kleinere weiter
  _abstand(dt) {
    const l = this.grosse ||= []; if (this.nr % 10 === 0) { l.length = 0; for (const st of this.gang.values()) if (st.rad > 0.15 && st.nr === this.nr) l.push(st); for (const a of l) { let x = 0, z = 0; for (const b of l) { if (a === b || Math.abs(a.y - b.y) > 2) continue; const dx = a.x - b.x, dz = a.z - b.z, soll = a.rad + b.rad, d = Math.hypot(dx, dz); if (d >= soll) continue; const u = (soll - d) * (b.rad / soll) / Math.max(d, 0.05); x += (d < 0.05 ? Math.cos(a.ph) * 0.05 : dx) * u; z += (d < 0.05 ? Math.sin(a.ph) * 0.05 : dz) * u; } const q = Math.hypot(x, z), m = a.rad * 1.6; a.zx = q > m ? x * m / q : x; a.zz = q > m ? z * m / q : z; } }
    const g = 1 - Math.exp(-dt * 0.9); for (const st of l) { st.wx += ((st.wx * 0.5 || 0) + st.zx - st.wx) * g; st.wz += ((st.wz * 0.5 || 0) + st.zz - st.wz) * g; }
  }
  _ring(x, y, z, r) { this.ring.visible = true; this.ring.position.set(x, y + 0.08, z); this.ring.scale.setScalar(r); }
  // Fein oder grob? Nach der Größe im Bild, mit etwas Nachlauf
  _fern(st, x, y, z, lang) { const B = this.B, g = lang * B.px / Math.sqrt((x - B.kx) ** 2 + (y - B.ky) ** 2 + (z - B.kz) ** 2 + 0.01); st.fern = g < NAH_TIER * (st.fern ? 1.08 : 0.92); return st.fern; }

  // Das Gelände, auf dem Tiere stehen: samt den Böschungen unter Hütten am Hang
  grund(w) { if (this.grundVon !== w) { this.grundVon = w; this.grundWelt = Object.create(w); this.grundWelt.h = (x, z) => Math.max(w.h(x, z), hangHoehe(x, z)); } return this.grundWelt; }
  // Arten mit eigenem Bauplan: Saurier, Echsen, Meerestiere, Vögel
  _art(sim, o, st, x, z, dist, auswahl) {
    const { uhr, dt, meer } = this.B, w = this.grund(sim.welt), g = o.gene, gr = g[G.GROESSE], BA = BILD[o.art], netz = this.koerper(o.art), M = this.masse[o.art] || OHNE_MASZ, werk = GANG[o.art] ? o.art : null, nenn = BA.masz * (0.5 + 0.55 * gr), k = Math.min(1, 0.35 + o.alter / 420) * nenn * clamp(dist / 90, 1, 1.6) * (0.92 + (o.id % 7) * 0.025), t = uhr + o.id * 1.7, eile = clamp(Math.sqrt(BA.masz / k), 0.8, 1.9), fliegt = BA.gang === 'flug', laeuft = BA.gang === 'lauf';
    const lage = tierLage(o), s3 = 1 - Math.exp(-dt * 1.6); let yy, neig = 0, roll = 0, schlag, welle = 1, kopf = 0, liegt = 0; if (st.neu) st.liegt = lage[0]; st.liegt += (lage[0] - st.liegt) * s3; st.kopf += (lage[1] - st.kopf) * s3;
    if (!fliegt && !laeuft) { this.ufer(st, w, x, z, M, k, meer - (BA.tiefe ?? 0.5), dt); x += st.ax; z += st.az; }
    x += st.wx; z += st.wz; st.rad = Math.max(M.breit, (M.vorn - M.hinten) * 0.17) * k; st.leib = laeuft ? M.breit * k : 0; st.halb = Math.max(0, (M.vorn - M.hinten) * 0.4 - M.breit) * k;
    gehe(st, x, z, o.r, werk, BA, k, eile, (werk ? GANG[werk].rumpf[0] : M.hoch * 0.6) * k, dt); const h = w.h(x, z), kr = kruemmung(x, z); schlag = st.g; c_(this.c, BA, g, o); if (o.krank) blass(this.c);
    if (laeuft) {
      const T = werk && GANG[werk].beine, vier = !!T?.vorn || !werk, v = vier ? T?.vorn.H?.[1] ?? M.vorn * 0.4 : 0.8, hi = vier ? T?.hinten.H?.[1] ?? M.hinten * 0.3 : -0.8, ruhe = 1 - Math.min(1, st.g * 4);
      yy = this.hang(st, w, x, z, v * k, hi * k, Math.max(0.2, M.breit * 0.6 * k), vier ? 1 : 0.5, dt); neig = st.neig; roll = st.roll;
      const tief = meer - (werk ? GANG[werk].rumpf[0] * 0.62 : M.hoch * 0.5) * k; if (yy < tief) { const s = Math.min(1, (tief - yy) / (0.3 * k)); yy = tief + Math.sin(t * 1.3) * 0.02; neig *= 1 - s; roll *= 1 - s; }      // waten bis zum Bauch, dann schwimmen
      else { liegt = st.liegt * ruhe; kopf = (st.kopf + (st.kopf > 0.5 ? Math.sin(t * 2.1) * 0.06 : Math.sin(t * 0.5) * 0.08)) * ruhe; const L = LIEGEN[werk]; yy -= (L ? L.ab : M.hoch * 0.28) * k * weich(liegt) - Math.sin(t * 1.1) * 0.008 * k * liegt * M.hoch; }
    } else {
      // Höhe in der Luft oder im Wasser, weich verfolgt; die Nase zeigt entlang der wirklichen Bahn
      const b = BA.hoehe ?? 6.5, boden = h - M.tief * k * 0.8 + 0.05, hl = hoehenlage(o); st.hoehe += (hl - st.hoehe) * s3; let soll; const sitzt = fliegt && hl < 0.08 && o.tempo < 0.05, rastet = sitzt ? 1 : 0;
      if (fliegt) { const c = Math.cos(st.r) * 2.2, s = Math.sin(st.r) * 2.2, D = this.zufall?.bauten, dach = D ? Math.max(D.dach(x, z), D.dach(x + c, z + s), D.dach(x + 2 * c, z + 2 * s)) : -99, berg = Math.max(w.h(x + c, z + s), w.h(x + 2 * c, z + 2 * s)), grund = Math.max(h, meer, sitzt ? -99 : Math.max(dach - 1.0, berg - 0.6)); soll = sitzt ? grund - M.tief * k * 0.75 : Math.max(Math.max(h, meer + 1) * 0.6 + (b + ((o.id % 5) * 0.9 + Math.sin(t * 0.45) * 1.5) * b / 6.5) * (o.ich ? 0.5 + 0.75 * st.hoehe : 1), grund + 2.2); }
      // Schwimmer: Die Körpermitte liegt tiefe unter dem Spiegel, und der ganze Leib samt Flossen bleibt unter der gezeichneten Wasserfläche, auch geneigt und im Seegang. Nur der Wal taucht zum Atmen auf
      let decke = 99; if (!fliegt) { const auf = BA.gang === 'wal' ? smoothstep(Math.sin(t * 0.22), 0.72, 0.97) : 0, d = (BA.tiefe ?? 0.5) * (o.ich ? 1.5 - st.hoehe : 1), oben = (M.hoch + Math.max(M.vorn, -M.hinten) * Math.abs(Math.sin(st.neig)) + M.breit * Math.abs(Math.sin(st.roll))) * k; soll = meer - d * (1 - auf) + auf * 0.12 * k + Math.sin(t * 0.9) * Math.min(0.08, d * 0.3); if (h < meer && !trocken(x, z)) decke = spiegel(x, z) - oben - 0.03 + auf * (oben + 0.12 * k); soll = Math.min(soll, decke); }
      const alt = st.y; st.y = st.neu ? soll : soll + (st.y - soll) * Math.exp(-dt * (fliegt ? (sitzt ? 1.1 : 1.6) : 2.2)); if (fliegt) { if (!sitzt && st.y < Math.max(h, meer) + 1.3) st.y += Math.min(1, dt * 2) * (Math.max(h, meer) + 1.3 - st.y); st.y = Math.max(st.y, Math.max(h, meer) - M.tief * k * 0.75); } else st.y = Math.min(Math.max(st.y, boden), decke); yy = st.y; const nah = fliegt && sitzt ? 1 - smoothstep(st.y - soll, 0.1, 0.7) : 0; liegt = nah;
      if (dt) { const g1 = 1 - Math.exp(-dt * 4), bank = BA.gang === 'krake' || BA.gang === 'qualle' ? 0 : fliegt ? 0.95 : 0.35; st.neig += (clamp(-Math.atan2((st.y - alt) / dt, Math.max(0.6, st.v)) * 0.8, -0.5, 0.5) * (1 - nah) - st.neig) * g1;
        // Schräglage wie bei jedem Flieger: tan = v · Drehrate / Schwerkraft. Dreht der Blick nach r+, liegt die Kurve auf der Seite −x, also muss +x steigen: roll > 0
        st.roll += (clamp(Math.atan(st.v * st.w / 9.8 * 1.3) * bank * 1.4, -0.9, 0.9) * (1 - nah) - st.roll) * g1; }
      neig = st.neig; roll = st.roll;
      if (fliegt) { const steigt = clamp(-st.neig * 4, 0, 1); st.gleit += (Math.max(smoothstep(Math.sin(t * 0.55), -0.4, 0.45), steigt, rastet) - st.gleit) * Math.min(1, dt * 2.5); schlag = (0.05 + 0.95 * st.gleit) * (1 - nah); kopf = nah; } else welle = 0.5 + st.g * 0.5;
    }
    const ort = st.ort; ort.x = x; ort.y = yy + kr + (fliegt ? 0 : Math.max(0.1, M.hoch * 0.45) * k); ort.z = z; const lang = (M.vorn - M.hinten) * k; if (o.id === auswahl) this._ring(x, kr + Math.max(h, meer) + 0.02, z, clamp(lang * 0.45, 0.8, 2.8));
    if (!netz || !this.B.sicht(x, yy, z, lang * 0.7 + 3)) return; this._bordTier(o, t); this.m.compose(this.p.set(x, yy + kr + (Math.abs(this.br) > 1 ? 0.16 * k : 0), z), this.q.setFromEuler(this.e.set(neig + this.bn, Math.PI / 2 - st.r, roll + this.br)), this.s.setScalar(k)); const fn = FERN[o.art] ||= `${o.art}Fern`, fern = this._fern(st, x, yy, z, lang); this._setze(fern && this.netze[fn] || !this.netze[o.art] ? fn : o.art, st.ph, schlag, 0, welle, null, kopf, laeuft ? weich(liegt) : liegt);
    if ((laeuft || fliegt) && h > meer + 0.05) { const L = (M.vorn - M.hinten) * k, c = Math.cos(st.r), s = Math.sin(st.r), mz = (M.vorn + M.hinten) * 0.5 * k, b = fliegt ? 0.22 * L : Math.max(M.breit * 1.05 * k, 0.16 * L); this.flecken.setze(x + c * mz, z + s * mz, kr + h, yy + M.tief * k * (fliegt ? 0.75 : 1) - h, L * (fliegt ? 0.32 : 0.42), b, st.r); }
  }

  // Zufälle (zufaelle.js): ein Tier, das stürzt oder hinkt
  _bordTier(o, t) { const b = this.bord?.size ? this.bord.get(o.id) : null; this.bn = this.br = 0; if (!b) return; if (b.pose === 'stürzt') this.br = 1.25 + Math.sin(t * 9) * 0.12; else if (b.pose === 'hinkt') { this.br = Math.sin(t * 5.5) * 0.12; this.bn = Math.abs(Math.sin(t * 5.5)) * 0.1; } }
  // Rind und Schaf. Bis ihr Netz steht, geht an ihrer Stelle das allgemeine Säugetier
  _vieh(name) { return this.koerper(name) ? name : 'saeuger'; }

  // Zellen, Fische, Amphibien, Säugetiere, Urmenschen ohne Volk und das Vieh
  _tier(sim, o, st, x, z, auswahl, schaf = false) {
    const { uhr, dt, meer, welle: we, lupe, nacht } = this.B, w = this.grund(sim.welt), g = o.gene, gr = g[G.GROESSE], h = w.h(x, z), jung = Math.min(1, 0.5 + o.alter / 160), imWasser = h < meer && !trocken(x, z), t = uhr + o.id * 1.7, f = schaf || o.art === 'vieh' ? 4 : Math.min(o.form, 5), kr = kruemmung(x, z), c = this.c;
    if (f === 5) { this.menschen.zeige(sim, o, st, null, x, z); if (o.id === auswahl) this._ring(st.ort.x, st.ort.y, st.ort.z, 0.75 * lupe); return; }
    let y = kr + (imWasser ? spiegel(x, z) : h), k = jung * lupe, neig = 0, roll = 0, breit = 1, hoch = 1, lang = 1, name, haut = null, kopf = 0, liegt = 0, zahm = schaf || o.art === 'vieh' || o.zahm !== undefined && o.zahm !== null;
    const art = this.arten.get(o.sippe), ton = farbton(g, art), zier = g[G.ZIER], eigen = (Math.abs(o.sippe) * 0.618) % 1, lage = schaf ? FREI : tierLage(o), s3 = 1 - Math.exp(-dt * 2); if (st.neu) st.liegt = lage[0]; st.liegt += (lage[0] - st.liegt) * s3; st.kopf += (lage[1] - st.kopf) * s3;
    if (f < 2) c.setHSL(0.12 + g[G.FARBE] * 0.5, 0.62, 0.48); else if (f === 2) c.setHSL(ton, 0.38 + zier * 0.5, 0.42); else if (f === 3) c.setHSL(0.23 - 0.17 * Math.cos(ton * 6.28318), 0.48 + zier * 0.2, 0.17 + eigen * 0.1); else c.setHSL(0.0775 - 0.0425 * Math.cos(ton * 6.28318), 0.42 + zier * 0.25, 0.1 + eigen * 0.2);
    if (f > 1) { haut = zeichnung.setRGB(Math.abs(o.sippe * 7) % 4, 0.5 + 0.45 * zier, zier); breit = 0.84 + 0.3 * g[G.MUSKEL]; hoch = 0.9 + 0.26 * g[G.KOST] * g[G.LAND]; lang = 0.95 + 0.22 * g[G.JAGD]; }
    if (f < 2) {
      const hl = hoehenlage(o); st.hoehe += (hl - st.hoehe) * s3; y += 0.04 - (o.ich ? (1 - st.hoehe) * 0.12 : 0) + Math.sin(t * 1.6) * 0.03; k *= (0.8 + gr * 0.9) * (f ? 1.1 : 1); roll = Math.sin(t * 0.6) * 0.4; st.x = x; st.z = z; gehe(st, x, z, o.r, null, FISCH, k, clamp(Math.sqrt(1 / k), 0.8, 1.6), 0.5 * k, dt);
      if (o.krank) blass(c); if (o.segen > 0) c.lerp(HELL, 0.3); this.m.compose(this.p.set(x, y, z), this.q.setFromEuler(this.e.set(neig, Math.PI / 2 - st.r, roll)), this.s.setScalar(k)); this._ort(st, x, y, z, o, auswahl); if (!this.B.sicht(x, y, z, k + 0.5)) return; const pz = uhr * 2.6 + o.id * 1.7; if (f === 0) { this._setze('zelleKern', pz, 1, 0, 0); this._setze('zelleHaut', pz, 1, 0, 0); } else { this._setze('kolonieKern', pz, 1, 0, 0); this._setze('kolonieHaut', pz, 1, 0, 0); } return;
    }
    let wind = 0, laenge;
    if (f === 2) {
      k *= 0.62 + gr * 0.7; const hl = hoehenlage(o); st.hoehe += (hl - st.hoehe) * s3; const decke = y - kr - this.fischOben * k - 0.03; y = kr + (imWasser ? Math.min(decke, Math.max(decke - 0.07 * (o.ich ? 2.4 - 1.8 * st.hoehe : 1) + (Math.sin(t * 2) - 1) * 0.04, h + 0.16 * k)) : Math.max(y - kr - 0.07, h + 0.16 * k)); name = 'fisch';      // ganz unter der Wasserfläche, auch die Rückenflosse; wo es zu flach ist, lieber am Grund als darüber laenge = 1.2 * k; gehe(st, x, z, o.r, null, FISCH, k, clamp(Math.sqrt(1 / k), 0.8, 1.6), 0.5 * k, dt); roll = clamp(st.w * 0.05, -0.25, 0.25); wind = 0.35 + st.g * 0.55;
      if (h > meer + 0.05) { const zap = Math.max(0, Math.sin(t * 1.7)) ** 3, a = clamp((h - meer) / 0.15, 0, 1); roll += (1.42 - roll + Math.sin(t * 23) * 0.22 * zap) * a; y = kr + Math.max(y - kr + (h + 0.09 * k - y + kr) * a, h + 0.07 * k) + Math.abs(Math.sin(t * 11.5)) * 0.09 * k * zap * a; wind = 0.3 + zap * 0.9; }      // gestrandet: liegt auf der Seite und zappelt
    } else if (f === 3) {
      k *= 0.5 + gr * 0.6; if (imWasser) { const tief = y - kr - 0.17 * k; y = kr + Math.max(h, tief); kopf = clamp((tief - h) / (0.12 * k), 0, 1); } else y -= 0.035 * k * st.liegt; name = 'amphibie'; laenge = 1.6 * k; gehe(st, x, z, o.r, 'amphibie', null, k, clamp(Math.sqrt(0.8 / k), 0.8, 1.6), 0.3 * k, dt); wind = 0.12 + st.g * (0.3 + 0.5 * kopf);
    } else {
      k *= 0.5 + gr * 0.45; name = 'saeuger'; if (zahm) { const herde = schaf ? 0 : o.stall || o.zahm || 0, e = (o.id * 0.618) % 1; if (herde % 3 === 0) { name = 'schaf'; k *= 0.86; c.setHSL(0.1, 0.18, 0.5 + e * 0.22); haut = zeichnung.setRGB(0, 0, 0); } else { name = 'rind'; k *= 1.02; c.setHSL(0.055 + e * 0.03, e < 0.3 ? 0.08 : 0.5, e < 0.3 ? 0.62 : e < 0.5 ? 0.05 : 0.12 + e * 0.12); haut = zeichnung.setRGB(2, e < 0.3 ? 0.92 : e > 0.8 ? 0.6 : 0, 0.1); } name = this._vieh(name); breit = 0.94 + 0.1 * g[G.MUSKEL]; hoch = lang = 1; }
      laenge = 1.7 * k; st.leib = 0.22 * k; st.halb = 0.5 * k; gehe(st, x, z, o.r, 'saeuger', null, k, clamp(Math.sqrt(0.65 / k), 0.7, 1.7), 0.8 * k, dt); if (imWasser) y = kr + Math.max(h, y - kr - 0.74 * k);
      else { const ruhe = 1 - Math.min(1, st.g * 4); y = kr + this.hang(st, w, x, z, 0.37 * k, -0.37 * k, 0.2 * k, 1, dt); neig = st.neig; roll = st.roll; liegt = weich(st.liegt * ruhe); kopf = (st.kopf + (st.kopf > 0.5 ? Math.sin(t * 2.6) * 0.05 + 0.04 * Math.sin(t * 0.7) : Math.sin(t * 0.6) * 0.07)) * ruhe; y -= LIEGEN.saeuger.ab * k * hoch * liegt; if (lage[2] > 2.5 && ruhe > 0.5) y += Math.abs(Math.sin(t * 5)) * 0.1 * k; else if (lage[2] > 1.5) roll += Math.sin(t * 7) * 0.03 * ruhe; if (tierSchlaeft(o)) y += Math.sin(t * 1.3) * 0.004; }
    }
    if (o.krank) blass(c); if (o.segen > 0) c.lerp(HELL, 0.3); this._ort(st, x, y, z, o, auswahl); if (!this.B.sicht(x, y, z, laenge + 2)) return;
    this.m.compose(this.p.set(x, y, z), this.q.setFromEuler(this.e.set(neig, Math.PI / 2 - st.r, roll)), this.s.set(k * breit, k * hoch, k * lang)); this._bordTier(o, t); if (this.bn || this.br) this.m.compose(this.p.set(x, y + (Math.abs(this.br) > 1 ? 0.16 * k : 0), z), this.q.setFromEuler(this.e.set(neig + this.bn, Math.PI / 2 - st.r, roll + this.br)), this.s.set(k * breit, k * hoch, k * lang)); const fn = FERN[name] ||= `${name}Fern`, fern = this._fern(st, x, y, z, laenge); this._setze(fern || !this.netze[name] ? fn : name, st.ph, st.g, 0, wind, haut, kopf, liegt);
    if (f > 2 && !imWasser) this.flecken.setze(x, z, kr + h, y - kr - h, (f === 3 ? 0.5 : 0.56) * k * lang, (f === 3 ? 0.36 : 0.27) * k * breit, st.r);
  }
  _ort(st, x, y, z, o, auswahl) { const q = st.ort; q.x = x; q.y = y; q.z = z; if (o.id === auswahl) this._ring(x, y, z, (0.75 + Math.sin(this.zeit * 3) * 0.05) * this.B.lupe); }

  // Nächstes Wesen zum Mauszeiger, in Bildpunkten. Wer im Haus ist, wird über das Haus gefunden (siehe haupt.js)
  triff(kamera, mx, my, breite, hoehe, weit = 26) {
    const p = this.p; let best = null, bd = weit;
    for (const [id, o] of this.orte) {
      if (o.innen) continue; p.set(o.x, o.y + 0.35, o.z).project(kamera);
      if (p.z > 1) continue;
      const d = Math.hypot((p.x + 1) / 2 * breite - mx, (1 - p.y) / 2 * hoehe - my);
      if (d < bd) { bd = d; best = id; }
    }
    return best;
  }
}
const FELDER = [['iBew', 4], ['iPose', 2], ['iHaut', 3]], FERN = {}, weich = (x) => x * x * (3 - 2 * x), c_ = (c, B, g, o) => c.setHSL(B.ton[0] + (g[G.FARBE] - 0.5) * 0.05, B.ton[1], B.ton[2] * (0.82 + (o.id % 5) * 0.09));
