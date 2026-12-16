// Der Erdball mit echten NASA-Bildern, Meer, Wolken, Atmosphäre und Sternenhimmel.
import * as THREE from 'three';
import { REGIONEN, reichBei, imKrieg } from '../sim/weltreiche.js';
import { R, U, MEER, RAUSCHEN, STIMMRING, HIMMEL, ERDMATRIX, ERDMATRIX_INV, INSELRICHTUNG, mitte } from './gemeinsam.js';
import { N, MEER_KOPF } from './phaenomene.js';
import { TEILEN } from './wille.js';
import { FLUSS, FLUR } from './umland.js';
import { stundenwinkel, LICHT_TAG } from '../sim/tagesablauf.js';

const K = Math.PI * 2, rund = (x) => ((x % K) + K) % K, HELL = [[-1.15, 1.2]];

// Kugel aus Ringen um die Insel: nah an der Insel fein, am anderen Ende der Welt grob
function ringKugel(seg = 224) {
  const theta = [0];
  let r = 0, schritt = 2.2;
  while (r < 150) { r += schritt; theta.push(r / R); }
  while (theta.at(-1) < Math.PI - 0.05) { schritt = Math.min(schritt * 1.09, 95); theta.push(theta.at(-1) + schritt / R); }
  theta.push(Math.PI);
  const n = theta.length, pos = new Float32Array(n * (seg + 1) * 3), idx = [];
  for (let i = 0, k = 0; i < n; i++) for (let j = 0; j <= seg; j++) {
    const a = (j / seg) * Math.PI * 2, s = Math.sin(theta[i]), h = Math.sin(theta[i] / 2);
    pos[k++] = R * s * Math.cos(a); pos[k++] = -2 * R * h * h; pos[k++] = R * s * Math.sin(a);
  }
  for (let i = 0; i < n - 1; i++) for (let j = 0; j < seg; j++) {
    const a = i * (seg + 1) + j, b = a + seg + 1;
    idx.push(a, a + 1, b, b, a + 1, b + 1);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  g.setIndex(idx);
  return g;
}

const ERDE_V = /* glsl */`
uniform float uMeer, uZeit, uLandOrt; uniform vec4 uWelle, uStrudel;
varying vec3 vPos; varying float vWelle, vHub;
void main(){
  vec3 p = position, oben = normalize(position + vec3(0.0, ${R}.0, 0.0));
  float fern = length(p.xz), nah = p.y > -400.0 ? 1.0 - smoothstep(130.0, 420.0, fern) : 0.0;
  float d = dot(p.xz, uWelle.xy) - uWelle.z, w = uWelle.w;
  // steile Front, langer Rücken
  float front = d > 0.0 ? exp(-d * d * 0.16) : exp(d * 0.055);
  float quer = exp(-pow(dot(p.xz, vec2(-uWelle.y, uWelle.x)) / 120.0, 2.0));
  vWelle = w * front * quer * nah;
  float hub = uMeer * nah + vWelle;
  hub += nah * mix(1.0, 0.25, uLandOrt) * (sin(p.x * 0.35 + uZeit * 0.9) * 0.05 + sin(p.z * 0.28 - uZeit * 0.7) * 0.05);
  if (uStrudel.w > 0.0) { float k = length(p.xz - uStrudel.xy) / uStrudel.z; hub -= uStrudel.w * exp(-k * k * 9.0) * nah - 0.16 * smoothstep(1.3, 0.8, k) * smoothstep(0.3, 0.7, k) * nah; }
  vHub = hub; p += oben * hub;
  vPos = p;
  gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0);
}`;

const NR = REGIONEN.length;
// Drei Fassungen: die knappe für die Insel ist in einem Viertel der Zeit übersetzt, LAND kann Festland, SELTEN dazu Nordlicht im Wasser, Meeresleuchten, Strudel und das geteilte Meer.
// Was eine Fassung nicht kann, ist dort gleich null, deshalb sehen alle gleich aus, solange nichts davon geschieht.
const ERDE_F = /* glsl */`
#ifdef LAND
#define AN_LAND (uLandOrt > 0.5)
#else
#define AN_LAND false
#endif
#ifdef SELTEN
#define SELTEN_AN true
#else
#define SELTEN_AN false
#endif
uniform float uSelten;
uniform vec4 uReg[${NR}]; uniform vec4 uRegF[${NR}]; uniform float uKarte;
uniform sampler2D uTag, uLichter, uRelief, uWasser, uHoehe;
uniform vec3 uSonne, uStimmeFarbe; uniform mat3 uErd; uniform vec4 uStimme, uWelle;
precision highp sampler2DArray;
uniform float uZeit, uMeer, uEis, uWarm, uNass, uAusbreitung, uKamHoehe, uVollendet, uLandOrt, uWueste, uGruen; uniform vec3 uInsel; uniform sampler2DArray uBodenF; uniform vec4 uDruck, uBrand;
varying vec3 vPos; varying float vWelle, vHub;
${RAUSCHEN}
${HIMMEL}
${STIMMRING}
${MEER_KOPF}
${TEILEN}
${FLUSS}
${FLUR}
// Grund unter dem Wasser. Hinter dem Schauplatz eines Landes fließt der Fluss weiter, sonst ist dort Festland
float bodenhoehe(vec2 q){ float h = texture2D(uHoehe, (q + 100.0) / 200.0).r; if (!AN_LAND) return h; float r = max(abs(q.x), abs(q.y)); return r < 84.0 ? h : mix(h, flussbett(flussab(q)), smoothstep(84.0, 90.0, r)); }
vec4 karte(sampler2D t, vec2 uv, vec2 dx, vec2 dy){ return textureGrad(t, uv, dx, dy); }
void main(){
  vec3 N = normalize(vPos + vec3(0.0, ${R}.0, 0.0));
  vec3 e = uErd * N;
  float lat = asin(clamp(e.z, -1.0, 1.0)), lon = atan(e.y, e.x);
  vec2 uv = vec2(lon / 6.2831853 + 0.5, lat / 3.1415927 + 0.5);
  // Nahtstelle bei 180° ohne sichtbaren Strich
  vec2 dx = dFdx(uv), dy = dFdy(uv);
  dx.x -= floor(dx.x + 0.5); dy.x -= floor(dy.x + 0.5);
  vec3 tag = karte(uTag, uv, dx, dy).rgb;
  float wasser = smoothstep(0.35, 0.65, karte(uWasser, uv, dx, dy).r);
  vec3 V = normalize(cameraPosition - vPos);
  float abst = distance(cameraPosition, vPos);
  float sonne = dot(N, uSonne);
  float hell = smoothstep(-0.12, 0.28, sonne);
  vec2 q = vPos.xz;
  // Hier ist das Meer geteilt. uSelten: Kommt die volle Fassung zu spät, öffnet sich der Weg von der Mitte aus
  if (SELTEN_AN && uTeilB.z > 0.0 && abst < 900.0 && vPos.y > -400.0) { vec2 a = uTeil.zw, d = q - uTeil.xy; if (uSelten > 0.0 && geteilt(uTeil.xy + a * dot(d, a) + vec2(-a.y, a.x) * dot(d, vec2(-a.y, a.x)) / uSelten)) discard; }
  float lokal = vPos.y > -400.0 ? 1.0 - smoothstep(60.0, 140.0, max(abs(q.x), abs(q.y)) ) : 0.0;
  float hBoden = 0.0; if (AN_LAND) { hBoden = bodenhoehe(q); lokal = vPos.y > -400.0 ? step(hBoden, uMeer + vWelle + 0.02) * max(step(max(abs(q.x), abs(q.y)), 84.0), (1.0 - smoothstep(700.0, 1300.0, length(q))) * (1.0 - smoothstep(700.0, 1500.0, uKamHoehe)) * (1.0 - wasser)) : 0.0; wasser = mix(wasser, 0.0, 1.0 - smoothstep(90.0, 260.0, length(q))); }

  // ---- Land: Relief aus der Höhenkarte ----
  float h0 = karte(uRelief, uv, dx, dy).r, hx = karte(uRelief, uv + vec2(0.0007, 0.0), dx, dy).r, hy = karte(uRelief, uv + vec2(0.0, 0.0014), dx, dy).r;
  vec3 ost = normalize(vec3(-e.y, e.x, 0.0) + 1e-5), nord = cross(e, ost);
  vec3 Nl = normalize(N + (ost * (h0 - hx) + nord * (h0 - hy)) * 5.0 * uErd);
  float relief = smoothstep(-0.15, 0.4, dot(Nl, uSonne)) * hell;
  vec3 land = tag * 1.15;
  float grau = dot(land, vec3(0.333));
  land = mix(land, vec3(grau) * vec3(1.5, 1.12, 0.66), uWarm * 0.6 * smoothstep(0.9, 0.2, abs(lat)));

  // Nahe am Schauplatz reicht das Satellitenbild nicht: Fotostruktur, Wälder und Felder kommen dazu
  if (AN_LAND && vPos.y > -900.0) {
    float rq = length(q), nahL = max((1.0 - smoothstep(350.0, 1500.0, abst)) * (1.0 - smoothstep(300.0, 1400.0, rq)), 1.0 - smoothstep(100.0, 620.0, rq + (f2(q * 0.012) - 0.5) * 260.0)), wald = smoothstep(0.50, 0.62, f2(q * 0.035 + 3.0)) * (1.0 - uWueste);
    vec3 gr = texture(uBodenF, vec3(q * 0.16, mix(1.0, 0.0, step(0.5, uWueste)))).rgb, mt = mix(mix(vec3(1.10, 0.90, 0.50), vec3(0.62, 0.78, 0.32), clamp(uGruen, 0.0, 1.0)), vec3(2.0, 1.78, 1.42), step(0.5, uWueste)); vec3 nahF = gr * mt * (0.75 + 0.5 * f2(q * 0.05));
    nahF = mix(nahF, vec3(0.045, 0.075, 0.022) * (0.6 + 0.9 * n2(q * 0.9)), wald * 0.9); { vec4 f = flurfarbe(q); nahF = mix(nahF, f.rgb, f.a * 0.7 * (1.0 - wald) * (1.0 - uWueste)); }
    land = mix(land, nahF, nahL);
  }
  // ---- Meer ----
  float nahsicht = 1.0 - smoothstep(150.0, 900.0, abst);
  vec2 w1 = q * 0.16 + uZeit * vec2(0.14, 0.09), w2 = q * 0.37 - uZeit * vec2(0.12, 0.2), w3 = q * 1.3 + uZeit * vec2(0.3, -0.25);
  float eps = mix(0.35, 0.07, 1.0 - smoothstep(12.0, 90.0, abst));
  vec2 w4 = q * 3.1 + n2(q * 0.4) * 1.5 + uZeit * vec2(-0.5, 0.6); float fein = 1.0 - smoothstep(12.0, 90.0, abst);
  #define WH(o) (n2(w1 + (o) * 0.16) * 0.9 + n2(w2 + (o) * 0.37) * 0.5 + n2(w3 + (o) * 1.3) * 0.2 * nahsicht + n2(w4 + (o) * 3.1) * 0.085 * fein + n2(w4.yx * 2.3 + (o) * 7.1) * 0.03 * fein)
  float c0 = WH(vec2(0.0));
  vec3 Nw = normalize(N - vec3(WH(vec2(eps, 0.0)) - c0, 0.0, WH(vec2(0.0, eps)) - c0) * (0.35 / eps) * mix(0.55, 0.42, fein) * nahsicht);
  float strudel = 0.0, strudelK = 9.0; if (SELTEN_AN && uStrudel.w > 0.0 && lokal > 0.0) { float staerke = uStrudel.w * uSelten; vec2 r = q - uStrudel.xy; float k = length(r) / uStrudel.z; strudelK = k; if (k < 1.7) { float auf = staerke * 18.0 * k * exp(-k * k * 9.0) / uStrudel.z; Nw = normalize(Nw - vec3(r.x, 0.0, r.y) / max(length(r), 0.01) * auf * 0.9); strudel = strudelSchaum(r, k) * smoothstep(1.65, 0.75, k) * smoothstep(0.05, 0.22, k) * min(1.0, staerke * 0.5); } }
  vec3 tief = mix(tag * 0.75, vec3(0.008, 0.045, 0.085), 0.55);
  float schaum = 0.0; vec3 klar = vec3(0.0);
  if (lokal > 0.0) {
    float h = bodenhoehe(q);
    float t = max(vHub, uMeer + vWelle - 0.1) - h;      // mit dem Seegang, sonst läge auf flachem Sand eine weiße Platte
    // Blick durchs Wasser: der echte Sandboden, mit der Tiefe von Rot nach Blau verschluckt
    vec2 bricht = q + Nw.xz * min(t, 3.0) * 0.8;
    vec3 grund = mix(texture(uBodenF, vec3(bricht * 0.4, 0.0)).rgb * vec3(1.02, 0.96, 0.84), texture(uBodenF, vec3(bricht * 0.16, 3.0)).rgb * 0.5, smoothstep(0.50, 0.66, f2(bricht * 0.16 + 4.0)) * smoothstep(0.8, 3.0, t));
    float netzl = smoothstep(0.35, 0.0, abs(f2(q * 1.1 + uZeit * 0.16) - f2(q * 1.3 - uZeit * 0.13 + 4.0)) * 6.0);
    grund *= 1.0 + 0.55 * netzl * smoothstep(4.0, 0.3, t) * hell * (1.0 - smoothstep(20.0, 110.0, abst));
    vec3 weg = exp(-max(t, 0.0) * (1.0 + 0.6 / max(dot(N, V), 0.25)) * vec3(0.62, 0.135, 0.105));
    vec3 streu = mix(vec3(0.010, 0.115, 0.135), vec3(0.006, 0.050, 0.090), smoothstep(2.0, 10.0, t));
    tief = mix(tief, grund * weg + streu * (1.0 - weg), lokal);
    float brand = sin(t * 4.2 - uZeit * 1.5 + n2(q * 0.5) * 5.0) * 0.5 + 0.5;
    vec2 sq = q * 1.6 + vec2(f2(q * 0.8 + uZeit * 0.12), f2(q * 0.8 - uZeit * 0.1 + 5.0)) * 1.8; float netz = 1.0 - smoothstep(0.015, 0.11, abs(f2(sq) - 0.47)), dicht = smoothstep(0.5, 0.0, t);
    schaum = (smoothstep(1.25, 0.15, t) * (0.25 + 0.75 * brand) * max(netz, dicht * 0.9) * 0.85 + smoothstep(0.16, 0.0, t) * 0.5) * lokal * smoothstep(0.0, 0.10, t);      // der letzte dünne Film ist nur nasser Sand
  }
  float kamm = smoothstep(0.6, 5.5, vWelle) * smoothstep(0.42, 0.72, f2(q * 0.55 + f2(q * 0.3 + uZeit * 0.3) * 2.0) * 0.75 + exp(-abs(dot(q, uWelle.xy) - uWelle.z) * 0.28) * 0.6);
  schaum = max(schaum, kamm); schaum = max(schaum, strudel * 0.85);
  if (strudelK < 1.0) tief *= mix(1.0, 0.25, exp(-strudelK * strudelK * 14.0) * min(1.0, uStrudel.w * uSelten * 0.6));
  vec3 H = normalize(V + uSonne);
  float glanz = pow(max(dot(Nw, H), 0.0), mix(260.0, 240.0, nahsicht)) * mix(0.20, 1.6, nahsicht) * smoothstep(-0.02, 0.1, sonne);
  float fres = 0.02 + 0.98 * pow(1.0 - max(dot(Nw, V), 0.0), 5.0);
  vec3 spiegel = reflect(-V, normalize(mix(N, Nw, mix(1.0, 0.55, smoothstep(30.0, 300.0, abst))))); { float hs = dot(spiegel, N); spiegel = normalize(spiegel + N * (sqrt(hs * hs + 0.012) - hs)); }
  vec3 himmel = mix(himmelFarbe(N, N, 0.0) * 0.9, himmelFarbe(spiegel, N, 0.9 * smoothstep(0.10, 0.34, dot(spiegel, N))), nahsicht)      /* flach gespiegelte Wolken standen als Säulen auf dem Meer */;
  float staubig = 1.0 - 0.85 * uDunkel * nahsicht;
  if (SELTEN_AN && uNord > 0.0) himmel += nordlicht(normalize(spiegel), 8.0) * 0.6 * nahsicht * uSelten;
  vec3 meer = tief * (0.03 + 1.0 * hell * staubig) * (1.0 - fres) + himmel * fres * mix(0.5, 1.0, nahsicht) + vec3(1.0, 0.86, 0.66) * glanz * staubig * (1.0 - uNass * 0.8);
  meer = mix(meer, vec3(0.80, 0.86, 0.88) * (0.05 + 0.85 * hell * staubig), schaum * 0.85);

  if (SELTEN_AN && uLeuchten > 0.0) meer += uSelten * meerGlut(q, max(schaum, strudel), lokal > 0.0 ? uMeer + vWelle - bodenhoehe(q) : 0.0, Nw, V, lokal, abst);
  if (uMondL.w > 0.0) meer += uMondF * (pow(max(dot(Nw, normalize(V + uMondL.xyz)), 0.0), 150.0) * 2.6 + pow(max(dot(normalize(mix(N, Nw, 0.6)), normalize(V + uMondL.xyz)), 0.0), 28.0) * 0.10) * uMondL.w * nahsicht;

  vec3 c = mix(land * (0.02 + 1.2 * relief), meer, max(wasser, lokal));

  // Die Heimatinsel bleibt sichtbar, auch wenn man gerade woanders ist
  if (AN_LAND) { float di = distance(e, uInsel), ri = 0.0185 * (0.8 + 0.45 * n3(e * 130.0)); c = mix(c, vec3(0.10, 0.34, 0.38) * (0.03 + hell), smoothstep(ri * 1.5, ri * 1.05, di) * 0.7); c = mix(c, mix(vec3(0.10, 0.15, 0.04), vec3(0.11, 0.09, 0.08), smoothstep(0.006, 0.003, distance(di, 0.0))) * (0.03 + hell), smoothstep(ri, ri * 0.88, di)); }
  // ---- Eis: wächst in der Eiszeit, schmilzt im Klimawandel ----
  float rauh = f3(e * 9.0) * 0.28;
  float rand = mix(1.28 + uWarm * 0.16, 0.62, uEis);
  float eis = smoothstep(rand, rand + 0.1, abs(lat) + rauh - 0.12);
  if (uWarm > 0.02) {
    float weiss = smoothstep(0.45, 0.75, min(tag.r, min(tag.g, tag.b))) * smoothstep(1.0, 1.1, abs(lat));
    c = mix(c, mix(vec3(0.16, 0.13, 0.09), vec3(0.02, 0.09, 0.14), wasser) * (0.05 + hell), weiss * uWarm * 0.75);
  }
  c = mix(c, vec3(0.80, 0.88, 0.94) * (0.03 + 1.05 * mix(hell, relief, 0.5)), eis * max(uEis, 1.0 - uWarm));

  // ---- Lichter der Zivilisation: breiten sich von der Insel über die Erde aus ----
  float fern = acos(clamp(N.y, -1.0, 1.0)) / 3.1415927;
  // Zu welcher Region gehört dieser Punkt, und wie dicht ist sie bewohnt?
  vec3 er = e + (vec3(n3(e * 9.0), n3(e * 9.0 + 5.0), n3(e * 9.0 + 9.0)) - 0.5) * 0.16; float b1 = -2.0, b2 = -2.0; vec4 f1 = vec4(0.0), f2r = vec4(0.0); float dichte = 0.0;
  for (int i = 0; i < ${NR}; i++) { float k = dot(er, uReg[i].xyz); if (k > b1) { b2 = b1; f2r = f1; b1 = k; f1 = uRegF[i]; dichte = uReg[i].w; } else if (k > b2) { b2 = k; f2r = uRegF[i]; } }
  float landda = (1.0 - wasser) * (1.0 - lokal), erreicht = smoothstep(0.0, 0.25, dichte * 1.25 - n3(e * 26.0) * 0.22);
  vec3 lichter = max(karte(uLichter, uv, dx, dy).rgb - textureLod(uLichter, uv, 5.0).rgb * 1.25 - 0.006, 0.0);
  float stadt = clamp(dot(lichter, vec3(0.6, 0.4, 0.2)) * 6.5, 0.0, 1.0), lampe = pow(stadt, 1.1) * 3.2, nachts = 1.0 - smoothstep(-0.12, 0.10, sonne), weit = smoothstep(300.0, 1200.0, abst);
  // Am Tag: Städte als graue Flecken, dazwischen Felder
  float feldm = smoothstep(0.42, 0.6, n3(e * 70.0)) * dichte * landda; c = mix(c, c * vec3(1.25, 1.12, 0.72), feldm * 0.55 * hell);
  c = mix(c, vec3(0.46, 0.44, 0.42) * (0.65 + 0.5 * n3(e * 420.0)) * (0.03 + hell), smoothstep(0.10, 0.55, stadt) * erreicht * 0.85 * weit * (1.0 - nachts));
  c += mix(vec3(1.0, 0.72, 0.36), vec3(0.55, 0.95, 1.0), uVollendet * 0.6) * lampe * erreicht * nachts * weit;
  // Krieg: aufblitzende Feuer
  float front = f1.w * landda * step(0.955, n3(e * 190.0 + floor(uZeit * 5.0) * 3.1)) * smoothstep(0.35, 0.6, n3(e * 22.0)); c += vec3(1.0, 0.34, 0.08) * front * (1.2 + 2.4 * nachts) * weit;
  // Staatenkarte: Farben der Reiche und Grenzen
  if (uKarte > 0.0) { float da = step(0.001, dichte) * landda; c = mix(c, c * 0.45 + f1.rgb * (0.06 + 0.36 * hell), da * 0.55 * uKarte); float gr = smoothstep(0.0042, 0.0012, b1 - b2) * step(0.02, distance(f1.rgb, f2r.rgb)); c = mix(c, vec3(0.95, 0.90, 0.78) * (0.25 + 0.75 * hell), gr * da * 0.8 * uKarte); }

  // ---- Luft ----
  float rim = pow(1.0 - max(dot(N, V), 0.0), 3.2);
  vec3 luft = mix(vec3(0.75, 0.38, 0.20), vec3(0.28, 0.52, 0.86), smoothstep(-0.05, 0.3, sonne));
  luft = mix(luft, luft * vec3(1.25, 0.95, 0.7), uWarm * 0.5);
  c += luft * rim * hell * 0.75 * smoothstep(400.0, 2500.0, uKamHoehe);
  float dunst = (1.0 - exp(-pow(abst / 620.0, 1.6))) * exp(-uKamHoehe / 420.0);
  c = mix(c, himmelFarbe(normalize(-V + N * max(0.0, dot(V, N)) * 1.02), N, 0.0), clamp(dunst, 0.0, 1.0));
  c += uStimmeFarbe * stimmring(q) * lokal * 0.9;
  if (uDruck.w > 0.0 && vPos.y > -1200.0) { float d = length(q - uDruck.xy) - uDruck.z; c = mix(c, vec3(0.75, 0.72, 0.68) * (0.1 + hell), exp(-d * d * 0.03) * uDruck.w * 0.75); }
  if (uBrand.w > 0.0) c += vec3(1.0, 0.30, 0.05) * uBrand.w * exp(-length(q - uBrand.xy) / 70.0) * 0.16 * lokal;
  // Staubwolke nach dem Einschlag, aus dem All sichtbar
  c = mix(c, vec3(0.16, 0.10, 0.065) * (0.04 + hell), uDunkel * 0.9 * exp(-pow(fern / 0.16, 2.0)) * smoothstep(0.3, 0.7, f3(e * 11.0 + uZeit * 0.004) + 0.22) * smoothstep(500.0, 1800.0, uKamHoehe));
  gl_FragColor = vec4(c, 1.0);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}`;

const WOLKEN_V = /* glsl */`varying vec3 vN, vP; void main(){ vN = normalize(position); vec4 w = modelMatrix * vec4(position, 1.0); vP = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }`;
const WOLKEN_F = /* glsl */`
uniform vec3 uSonne; uniform mat3 uErd; uniform float uZeit, uKamHoehe, uWarm, uNass; varying vec3 vN, vP;
${RAUSCHEN}
void main(){
  float sicht = smoothstep(260.0, 900.0, uKamHoehe);
  if (sicht <= 0.0) discard;
  vec3 e = uErd * vN; float lat = asin(clamp(e.z, -1.0, 1.0));
  float a = uZeit * 0.0035 * cos(lat); mat2 dreh = mat2(cos(a), -sin(a), sin(a), cos(a));
  vec3 p = e; p.xy = dreh * p.xy;
  vec3 wirbel = vec3(f3(p * 3.1), f3(p * 3.1 + 5.2), f3(p * 3.1 + 11.8));
  float d = f3(p * vec3(4.2, 4.2, 6.5) + wirbel * 2.3 + uZeit * 0.002);
  // feuchte Tropen, trockene Rossbreiten, Sturmbahnen der mittleren Breiten
  float zone = 0.10 * exp(-pow(lat / 0.16, 2.0)) - 0.07 * exp(-pow((abs(lat) - 0.44) / 0.16, 2.0)) + 0.06 * exp(-pow((abs(lat) - 0.95) / 0.25, 2.0));
  float w = smoothstep(0.50, 0.72, d + zone);
  float fern = acos(clamp(vN.y, -1.0, 1.0));
  w *= mix(1.0, smoothstep(0.02, 0.16, fern), 1.0 - uNass);
  float hell = smoothstep(-0.12, 0.32, dot(vN, uSonne));
  vec3 V = normalize(cameraPosition - vP);
  vec3 c = mix(vec3(0.95, 0.60, 0.42), vec3(1.0), smoothstep(0.0, 0.35, dot(vN, uSonne))) * (0.02 + 0.98 * hell) * (0.82 + 0.25 * d);
  gl_FragColor = vec4(c, w * 0.92 * sicht * smoothstep(0.0, 0.22, dot(vN, V)));
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}`;

const HUELLE_F = /* glsl */`
uniform vec3 uSonne; uniform float uKamHoehe, uWarm; varying vec3 vN, vP;
void main(){
  vec3 V = normalize(cameraPosition - vP);
  float rand = dot(vN, -V);
  float s = dot(vN, uSonne), hell = smoothstep(-0.22, 0.3, s);
  float staerke = pow(clamp(rand * 2.6, 0.0, 1.0), 3.2);
  vec3 c = mix(vec3(0.95, 0.42, 0.20), mix(vec3(0.26, 0.55, 1.0), vec3(0.70, 0.62, 0.55), uWarm * 0.6), smoothstep(-0.1, 0.28, s));
  gl_FragColor = vec4(c * staerke * hell * smoothstep(500.0, 2600.0, uKamHoehe) * 0.95, 1.0);
  #include <colorspace_fragment>
}`;

const HIMMEL_V = /* glsl */`varying vec3 vR; void main(){ vR = position; vec4 p = projectionMatrix * mat4(mat3(viewMatrix)) * vec4(position, 1.0); gl_Position = p.xyww; }`;
const HIMMEL_F = /* glsl */`
uniform sampler2D uSterne; uniform vec3 uSonne, uOben; uniform mat3 uErd; uniform float uKamHoehe, uZeit, uNass, uWarm, uWandel, uSternDreh, uWolkenWeg;
varying vec3 vR;
${RAUSCHEN}
${HIMMEL}
void main(){
  vec3 d = normalize(vR);
  vec3 e = uErd * d; float ca = cos(uSternDreh), sa = sin(uSternDreh); e.xy = mat2(ca, -sa, sa, ca) * e.xy;
  vec2 uv = vec2(atan(e.y, e.x) / 6.2831853 + 0.5, asin(clamp(e.z, -1.0, 1.0)) / 3.1415927 + 0.5);
  vec3 sterne = textureLod(uSterne, uv, 0.0).rgb; sterne *= sterne * 2.2;
  float luft = exp(-uKamHoehe / 520.0);
  float hoch = dot(d, uOben), sh = dot(uSonne, uOben), ds = max(dot(d, uSonne), 0.0);
  float tag = smoothstep(-0.14, 0.22, sh);
  vec3 c = himmelFarbe(d, uOben, 1.0 - uWolkenWeg);
  // Polarlicht beim Wandel
  if (uWandel > 0.0 && hoch > 0.02) {
    vec2 a = d.xz / (hoch + 0.22);
    float band = pow(1.0 - abs(sin(a.x * 1.3 + f2(a * 0.8 + uZeit * 0.05) * 5.0 + uZeit * 0.1)), 5.0) * smoothstep(0.02, 0.3, hoch);
    c += mix(vec3(0.25, 0.9, 0.6), vec3(0.65, 0.25, 0.95), n2(a + uZeit * 0.1)) * band * uWandel * mix(0.9, 0.4, tag);
  }
  c = mix(sterne, c + sterne * (1.0 - tag) * smoothstep(0.0, 0.2, hoch) * (1.0 - uNass) * (1.0 - uDunkel), luft);
  float bedeckt = hoch > 0.0 ? texture2D(uWolken, vec2(atan(d.x, -d.z) / 6.2831853 + uZeit * 0.00035, 1.0 - acos(min(hoch, 1.0)) / 1.5707963)).r * luft : 0.0;
  float scheibe = smoothstep(0.99955, 0.99975, dot(d, uSonne)) * (1.0 - bedeckt * 0.92) * (1.0 - uDunkel * luft);
  float hof = pow(ds, 900.0) * 1.5 + pow(ds, 60.0) * 0.16;
  c += vec3(1.0, 0.86, 0.66) * (scheibe * 26.0 * (1.0 - uFinster) + hof * (1.0 - uDunkel * luft) * (1.0 - 0.9 * uFinster)) * (1.0 - uNass * 0.9 * luft) * mix(1.0, smoothstep(-0.03, 0.02, sh), luft);
  gl_FragColor = vec4(c, 1.0);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}`;

const LICHTWORT = { fenster: HELL, zwang: true };
export class Erde {
  constructor(szene, renderer, fertig) {
    const lader = new THREE.TextureLoader(new THREE.LoadingManager(fertig));
    const bild = (name, farbe = true) => {
      const t = lader.load(`img/${name}`);
      t.colorSpace = farbe ? THREE.SRGBColorSpace : THREE.NoColorSpace;
      t.wrapS = THREE.RepeatWrapping; t.anisotropy = renderer.capabilities.getMaxAnisotropy();
      return t;
    };
    const erd = { value: ERDMATRIX };
    this.eigen = {
      uTag: { value: bild('earth-blue-marble.jpg') }, uLichter: { value: bild('earth-night.jpg') }, uRelief: { value: bild('earth-topology.png', false) },
      uWasser: { value: bild('earth-water.png', false) }, uErd: erd, uInsel: { value: INSELRICHTUNG }, uVollendet: { value: 0 }, uKarte: { value: 0 }, uReg: { value: REGIONEN.map((r) => new THREE.Vector4(...r.dir, 0)) }, uRegF: { value: REGIONEN.map(() => new THREE.Vector4()) },
    };
    this.eigen.uSelten = { value: 1 }; const uniforms = { ...U, ...this.eigen, ...N }, fassung = (defines) => new THREE.ShaderMaterial({ defines, vertexShader: ERDE_V, fragmentShader: ERDE_F, uniforms });
    this.fassungen = [fassung({}), fassung({ LAND: 1 }), fassung({ LAND: 1, SELTEN: 1 })]; this.bereit = () => true;      // bereit(Stoff): schon übersetzt? haupt.js fragt den Vorwärmer
    this.kugel = new THREE.Mesh(ringKugel(), this.fassungen[0]);
    this.kugel.frustumCulled = false;
    szene.add(this.kugel);

    const wolken = new THREE.Mesh(new THREE.SphereGeometry(R + 26, 160, 100), new THREE.ShaderMaterial({ vertexShader: WOLKEN_V, fragmentShader: WOLKEN_F, uniforms: { ...U, uErd: erd }, transparent: true, depthWrite: false }));
    wolken.position.y = -R; wolken.renderOrder = 5;
    this.wolken = wolken;
    const huelle = new THREE.Mesh(new THREE.SphereGeometry(R * 1.045, 128, 80), new THREE.ShaderMaterial({ vertexShader: WOLKEN_V, fragmentShader: HUELLE_F, uniforms: U, transparent: true, depthWrite: false, side: THREE.BackSide, blending: THREE.AdditiveBlending }));
    huelle.position.y = -R; huelle.renderOrder = 4;
    this.huelle = huelle;
    szene.add(wolken, huelle);

    this.himmelU = { uSterne: { value: bild('night-sky.png') }, uErd: erd, uOben: { value: new THREE.Vector3(0, 1, 0) }, uWandel: { value: 0 }, uSternDreh: { value: 0 }, uWolkenWeg: { value: 0 } };
    this.himmelU.uSterne.value.generateMipmaps = false; this.himmelU.uSterne.value.minFilter = THREE.LinearFilter;
    const himmel = new THREE.Mesh(new THREE.SphereGeometry(1, 48, 32), new THREE.ShaderMaterial({ vertexShader: HIMMEL_V, fragmentShader: HIMMEL_F, uniforms: { ...U, ...this.himmelU }, side: THREE.BackSide, depthWrite: false, depthTest: false }));
    himmel.frustumCulled = false; himmel.renderOrder = -10;
    szene.add(himmel);
    // Derselbe Himmel als Lichtquelle: Er spiegelt sich in Glas und Wasser und färbt alle Schatten
    this.umgebung = new THREE.Scene(); this.umgebung.add(new THREE.Mesh(himmel.geometry, himmel.material));
    this.boden = new THREE.Mesh(new THREE.CircleGeometry(60, 40).rotateX(-Math.PI / 2).translate(0, -1.2, 0), new THREE.MeshBasicMaterial({ color: 0x3a4232 })); this.umgebung.add(this.boden);
    this.pmrem = new THREE.PMREMGenerator(renderer); this.umUhr = 0;

    // Orbitalring der Hochzivilisation und Satelliten
    // Verkehr zwischen den Ländern: Schiffe, später Flugzeuge
    this.verkehr = new THREE.Points(new THREE.BufferGeometry().setAttribute('position', new THREE.BufferAttribute(new Float32Array(90 * 3), 3)), new THREE.PointsMaterial({ color: 0xffe9b8, size: 2.6, sizeAttenuation: false, transparent: true, opacity: 0.85 })); this.verkehr.frustumCulled = false; this.verkehr.visible = false; this.verkehr.position.y = -R; this.verkehr.renderOrder = 6; szene.add(this.verkehr);
    this.ring = new THREE.Mesh(new THREE.TorusGeometry(R * 1.28, 5, 6, 400), new THREE.MeshBasicMaterial({ color: 0x9fe8ff, transparent: true, opacity: 0 }));
    this.ring.position.y = -R; this.ring.rotation.set(1.1, 0.35, 0); this.ring.visible = false;
    this.sats = new THREE.Points(new THREE.BufferGeometry().setAttribute('position', new THREE.BufferAttribute(new Float32Array(40 * 3), 3)), new THREE.PointsMaterial({ color: 0xdfF6ff, size: 3.2, sizeAttenuation: false, transparent: true, opacity: 0.9 }));
    this.sats.position.y = -R; this.sats.frustumCulled = false; this.sats.visible = false;
    szene.add(this.ring, this.sats);
    this.lauf = 1.1;             // Stundenwinkel der Sonne
    this.modus = 'lauf';
  }

  // Die Sonne wandert über die Längengrade, die Erde bleibt in unserem Bezugssystem stehen. lauf = Stundenwinkel, 0 ist Mittag.
  // h: Uhrzeit der Welt (null: noch keine Welt, Titelbild), tempo: Zeitraffer. Steht die Zeit, steht auch die Sonne.
  sonne(dt, h = null, tempo = 1) {
    if (this.modus !== 'lauf') { const ziel = 0.55, d = Math.atan2(Math.sin(ziel - this.lauf), Math.cos(ziel - this.lauf)); this.lauf += d * Math.min(1, dt * 1.6); }
    else if (h === null) this.lauf += dt * K / 170;
    else if (tempo > 0 && !this.warte(dt, h, tempo)) this.lauf = this.folge(dt, h, tempo);
    const dek = 0.2, l = mitte.laenge - this.lauf;
    U.uSonne.value.set(Math.cos(dek) * Math.cos(l), Math.cos(dek) * Math.sin(l), Math.sin(dek)).applyMatrix3(ERDMATRIX_INV).normalize();
    this.himmelU.uSternDreh.value = -l;
    U.uNacht.value = 1 - THREE.MathUtils.smoothstep(U.uSonne.value.y, -0.1, 0.18);
  }
  // Bis 3× genau nach der Uhr. Darüber ein gleichmäßiger Umlauf je LICHT_TAG Sekunden, sonst flackerte es. Danach holt die Sonne auf, immer vorwärts.
  folge(dt, h, tempo) {
    if (tempo > 3) return this.lauf + dt * K / LICHT_TAG; const d = rund(stundenwinkel(h) - this.lauf);
    // Nach einem Schauspiel steht die Sonne falsch. Sie holt in etwa fünf Sekunden auf, egal wie weit: Ein Sprung von Nacht auf Tag blendet
    const uhr = this.hAlt === undefined || dt <= 0 ? 0 : Math.min(1.2, rund(stundenwinkel(h) - stundenwinkel(this.hAlt)) / dt); this.hAlt = h; if (d > K - 0.5) return this.lauf + dt * 0.02; if (d < 0.12) { this.holt = 0; return this.lauf + Math.min(d, dt * 1.2); }
    this.holt ||= Math.max(0.3, d / 5); return this.lauf + Math.min(d, dt * (uhr + this.holt * Math.min(1, 0.25 + d * 1.5)));
  }
  stelle(h) { this.lauf = stundenwinkel(h); this.umUhr = 0; }
  // Nordlicht braucht Nacht, Nebensonnen eine tiefe Sonne: Hat Gott es gerufen, läuft das Licht im Zeitraffer dorthin und bleibt, solange es dauert.
  // Was von selbst kommt, darf die Sonne nur kurz aufhalten (gut zwei Stunden), dann geht der Tag weiter. Die Uhr der Welt läuft immer richtig.
  warte(dt, h, tempo) {
    const w = this.wort > 0 ? LICHTWORT : this.wunsch; if (this.wort > 0) this.wort -= dt; if (!w || tempo > 3 && !w.zwang) return false; let vor = 1e9, rest = -1;
    if (!w.zwang) { const c = stundenwinkel(h); let nah = false; for (const [a, b] of w.fenster) { const q = rund(c - b); if (q > 0 && q < 0.6) nah = true; } if (!nah) return false; }
    for (const [a, b] of w.fenster) { if (rund(this.lauf - a) <= b - a) rest = b - a - rund(this.lauf - a); vor = Math.min(vor, rund(a - this.lauf)); }
    if (rest >= 0) { this.lauf += Math.min(dt * K / 170, rest * dt * 0.4); return true; }
    if (!w.zwang) return false;
    this.lauf += Math.min(vor + 0.02, dt * (0.35 + vor * 1.1)); return true;
  }
  // „Es werde Licht“: Für eine Weile wird es hell, egal, was die Uhr sagt
  morgen() { this.wort = 14; }
  // Umgebungslicht nachführen, wenn sich Sonne oder Wetter ändern
  licht(dt, szene) {
    this.umUhr -= dt; this.umAlt = (this.umAlt || 0) + dt; const sy = U.uSonne.value.y, neu = Math.abs(sy - (this.umY ?? 9)) > 0.035 * (sy > -0.2 && sy < 0.35 ? 1 : 3) && this.umAlt > 0.9; if (this.umUhr > 0 && !neu) return;
    this.umUhr = 3.5; this.umAlt = 0; this.umY = sy; const alt = this.ziel, h = U.uKamHoehe.value, o = this.himmelU.uOben.value.clone(), hell = THREE.MathUtils.smoothstep(U.uSonne.value.y, -0.1, 0.3) * (1 - 0.85 * U.uDunkel.value);
    U.uKamHoehe.value = 0; this.himmelU.uOben.value.set(0, 1, 0); this.boden.material.color.setRGB(0.075, 0.085, 0.05).multiplyScalar(0.03 + hell).lerp(new THREE.Color(0.5, 0.55, 0.6).multiplyScalar(hell), U.uEis.value);
    this.ziel = this.pmrem.fromScene(this.umgebung, 0.015, 0.1, 100); szene.environment = this.ziel.texture; alt?.dispose(); U.uKamHoehe.value = h; this.himmelU.uOben.value.copy(o);
  }

  // Die knappste Fassung der Erdkugel, die alles Nötige kann. Ist sie noch nicht übersetzt, bleibt die bisherige, und die neuen Effekte blenden danach ein
  waehleFassung(dt) {
    const s = N.uStrudel.value.w + N.uLeuchten.value + N.uNord.value + U.uTeilB.value.z, soll = s > 0 || MEER.will ? 2 : U.uLandOrt.value > 0.5 ? 1 : 0, K = this.kugel, ist = this.fassungen.indexOf(K.material), u = this.eigen.uSelten; MEER.voll = this.bereit(this.fassungen[2]); if (soll === 2 && !MEER.voll) this.eilt?.();
    if (u.value < 1) u.value = Math.min(1, u.value + dt / 1.5); if (soll === ist) { this.rast = 0; return; } if (soll < ist && (this.rast = (this.rast || 0) + dt) < 4 && ist === 2) return;      // nicht hin und her
    const neu = soll === 1 && !this.bereit(this.fassungen[1]) && MEER.voll ? 2 : soll; if (neu === ist || !this.bereit(this.fassungen[neu])) return; K.material = this.fassungen[neu]; if (neu === 2) u.value = s < 0.06 ? 1 : 0; this.rast = 0;
  }
  bild(zeit, sim, kamera) {
    this.waehleFassung(Math.min(0.1, Math.max(0, zeit - (this.zeitF ?? zeit)))); this.zeitF = zeit; MEER.will = false;
    this.himmelU.uOben.value.set(kamera.position.x, kamera.position.y + R, kamera.position.z).normalize();
    this.wolken.visible = this.huelle.visible = U.uKamHoehe.value > 240;
    const raum = sim.zeitalter >= 12;
    // Regionen an den Shader
    const F = this.f ||= new THREE.Color(), weit = U.uKamHoehe.value > 900;
    if (weit || (this.regUhr = (this.regUhr || 0) + 1) % 30 === 0) REGIONEN.forEach((r, i) => {
      const d = sim.erde.regionen[i], q = this.eigen.uReg.value[i], f = this.eigen.uRegF.value[i], re = reichBei(sim, i), ziel = d ? Math.min(1, 0.12 + Math.pow(d.ew / r.voll, 0.45)) : 0; q.w += (ziel - q.w) * 0.05; if (Math.abs(q.w - ziel) < 0.002) q.w = ziel;
      if (re) { F.setHSL(re.farbe, 0.62, 0.5); f.set(F.r, F.g, F.b, imKrieg(sim, i) ? 1 : 0); } else f.set(0, 0, 0, 0);
    });
    this.eigen.uKarte.value += ((this.karte && weit ? 1 : 0) - this.eigen.uKarte.value) * 0.08;
    const da = REGIONEN.filter((r) => sim.erde.regionen[r.i]); this.verkehr.visible = weit && da.length > 0;
    if (this.verkehr.visible) {
      const p = this.verkehr.geometry.attributes.position, a = this.va ||= new THREE.Vector3(), b = this.vb ||= new THREE.Vector3(), n = Math.min(90, 8 + da.length * 3), tempo = sim.erde.stufe >= 5 ? 0.05 : 0.018;
      for (let i = 0; i < 90; i++) { if (i >= n) { p.setXYZ(i, 0, 0, 0); continue; } const von = i % 4 === 0 ? null : da[(i * 7) % da.length], nach = da[(i * 13 + 3) % da.length]; if (von) a.set(...von.dir).applyMatrix3(ERDMATRIX_INV); else a.copy(INSELRICHTUNG).applyMatrix3(ERDMATRIX_INV); b.set(...nach.dir).applyMatrix3(ERDMATRIX_INV); const t = (zeit * tempo + i * 0.618) % 1, w = Math.max(0.01, a.angleTo(b)), s = Math.sin(w); a.multiplyScalar(Math.sin((1 - t) * w) / s).addScaledVector(b, Math.sin(t * w) / s).multiplyScalar(R + 6 + (tempo > 0.03 ? Math.sin(t * Math.PI) * 60 : 0)); p.setXYZ(i, a.x, a.y, a.z); }
      p.needsUpdate = true;
    }
    this.sats.visible = raum;
    if (raum) {
      const p = this.sats.geometry.attributes.position;
      for (let i = 0; i < 40; i++) {
        const a = zeit * (0.05 + (i % 7) * 0.008) + i * 2.4, n = (i * 0.77) % 3.14, r = R * (1.09 + (i % 5) * 0.03), x = Math.cos(a) * r, y = Math.sin(a) * r;
        p.setXYZ(i, x, y * Math.cos(n), y * Math.sin(n));
      }
      p.needsUpdate = true;
    }
    const ziel = sim.vollendet ? 1 : 0, v = this.eigen.uVollendet;
    v.value += (ziel - v.value) * 0.01;
    this.ring.visible = v.value > 0.01; this.ring.material.opacity = v.value * 0.8;
  }
}
