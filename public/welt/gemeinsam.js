// Gemeinsame Maße, Uniforms und Shader-Bausteine.
// Der Ursprung der Szene liegt auf Meereshöhe in der Inselmitte, der Erdmittelpunkt bei (0, -R, 0).
// So bleibt nah an der Insel die Rechengenauigkeit hoch, und trotzdem ist es ein durchgehender Globus.
import * as THREE from 'three';

export const R = 3000;
export const BREITE = 27 * Math.PI / 180;   // Lage der Insel: 27° N, 42° W, mitten im Atlantik
export const LAENGE = -42 * Math.PI / 180;

export const kruemmung = (x, z) => -(x * x + z * z) / (R + Math.sqrt(R * R - x * x - z * z));

// lokale Richtung -> erdfeste Richtung. Lokal: x = Osten, y = oben, -z = Norden
export const ERDMATRIX = new THREE.Matrix3(), ERDMATRIX_INV = new THREE.Matrix3();
// Der Ursprung lässt sich an jeden Punkt der Erde legen. Aus großer Höhe umgesetzt, merkt man davon nichts.
export const mitte = { breite: BREITE, laenge: LAENGE };
export function ursprung(breite, laenge) {
  mitte.breite = breite; mitte.laenge = laenge;
  const sb = Math.sin(breite), cb = Math.cos(breite), sl = Math.sin(laenge), cl = Math.cos(laenge);
  ERDMATRIX.set(-sl, cb * cl, sb * cl, cl, cb * sl, sb * sl, 0, sb, -cb); ERDMATRIX_INV.copy(ERDMATRIX).transpose();
}
ursprung(BREITE, LAENGE);
export const INSELRICHTUNG = new THREE.Vector3(Math.cos(BREITE) * Math.cos(LAENGE), Math.cos(BREITE) * Math.sin(LAENGE), Math.sin(BREITE));

export const U = {
  uZeit: { value: 0 }, uVerkehr: { value: 0 },            // uVerkehr: Uhr der Wagen und Räder, steht in der Pause
  uSonne: { value: new THREE.Vector3(0.4, 0.8, 0.2) },
  uMeer: { value: 0 },
  uEis: { value: 0 },
  uWarm: { value: 0 },
  uNass: { value: 0 },
  uLava: { value: 0 },
  uNacht: { value: 0 },
  uAusbreitung: { value: 0 },
  uWelle: { value: new THREE.Vector4(0, 1, -200, 0) },   // Richtung x, z, Front, Höhe
  uStimme: { value: new THREE.Vector4(0, 0, -1, 0) },     // x, z, Radius, Stärke
  uStimmeFarbe: { value: new THREE.Color(1, 0.85, 0.55) },
  uHoehe: { value: null },
  uNahrung: { value: null },
  uKamHoehe: { value: 100 },
  uBodenF: { value: null }, uBodenN: { value: null }, uBauF: { value: null }, uBauN: { value: null }, uWolken: { value: null },
  uFluss: { value: new THREE.Vector4(0, 0, 0, 0) },       // Fluss im Umland eines Landes (welt/umland.js)
  uLandOrt: { value: 0 }, uWueste: { value: 0 }, uGruen: { value: 1 },          // 1, wenn der Schauplatz auf dem Festland liegt; Anteil Sand
  uFinster: { value: 0 },                                 // Sonnenfinsternis
  uDunkel: { value: 0 },                                  // Staub in der Luft nach einem Einschlag
  uBrand: { value: new THREE.Vector4(0, 0, 0, 0) },       // Feuersturm: x, z, Radius, Stärke
  uDruck: { value: new THREE.Vector4(0, 0, -100, 0) },    // Druckwelle: x, z, Radius, Stärke
  uAsche: { value: 0 }, uBlitzL: { value: 0 },
  // Göttlicher Wille (welt/wille.js): geteiltes Meer (x, z, Richtung; Länge, Breite, offen), Laub (Blüte, Herbst), Gärten (x, z, Radius, Stärke)
  uTeil: { value: new THREE.Vector4(0, 0, 1, 0) }, uTeilB: { value: new THREE.Vector4(20, 2.5, 0, 0) }, uJahr: { value: new THREE.Vector2(0, 0) }, uGarten: { value: [0, 1, 2].map(() => new THREE.Vector4(0, 0, 1, 0)) },
  // Sturm: Stärke 0..1, Windrichtung x, z; Tornado: x, z, Reichweite, Stärke. Bäume biegen sich danach (welt/pflanzen.js)
  uSturm: { value: new THREE.Vector4(0, 0.97, 0.24, 0) }, uWirbel: { value: new THREE.Vector4(0, 0, 16, 0) },
  uStrom: { value: 1 },                                   // T11 Zufälle: 0 bei Stromausfall
};

// Die Erdkugel kann seltene Meereffekte erst zeigen, wenn ihre volle Fassung übersetzt ist (welt/erde.js). will: Jemand braucht sie bald
export const MEER = { voll: true, will: false };

export const RAUSCHEN = /* glsl */`
float h21(vec2 p){ p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
float h31(vec3 p){ p = fract(p * vec3(0.1031, 0.1030, 0.0973)); p += dot(p, p.yxz + 33.33); return fract((p.x + p.y) * p.z); }
float n2(vec2 p){ vec2 i = floor(p), f = fract(p); f = f*f*(3.0-2.0*f);
  return mix(mix(h21(i), h21(i+vec2(1,0)), f.x), mix(h21(i+vec2(0,1)), h21(i+vec2(1,1)), f.x), f.y); }
float n3(vec3 p){ vec3 i = floor(p), f = fract(p); f = f*f*(3.0-2.0*f);
  return mix(mix(mix(h31(i), h31(i+vec3(1,0,0)), f.x), mix(h31(i+vec3(0,1,0)), h31(i+vec3(1,1,0)), f.x), f.y),
             mix(mix(h31(i+vec3(0,0,1)), h31(i+vec3(1,0,1)), f.x), mix(h31(i+vec3(0,1,1)), h31(i+vec3(1,1,1)), f.x), f.y), f.z); }
float f2(vec2 p){ float s = 0.0, a = 0.5; for (int i = 0; i < 4; i++){ s += a * n2(p); p = p * 2.03 + 17.1; a *= 0.5; } return s; }
float f3(vec3 p){ float s = 0.0, a = 0.5; for (int i = 0; i < 5; i++){ s += a * n3(p); p = p * 2.03 + 9.7; a *= 0.5; } return s; }
`;

// Verbiegt die Normale nach einem Höhenwert, ohne dass eine Textur nötig ist. Mit der Entfernung blendet es aus.
export const BEULE = /* glsl */`
vec3 beule(vec3 N, float h, float st){
  vec3 px = dFdx(vViewPosition), py = dFdy(vViewPosition), r1 = cross(py, N), r2 = cross(N, px); float det = dot(px, r1);
  vec3 g = sign(det) * (dFdx(h) * r1 + dFdy(h) * r2); return normalize(abs(det) * N - st * g * smoothstep(60.0, 12.0, length(vViewPosition)) * 0.5);
}`;

// Ring, der sich mit Gottes Stimme ausbreitet
export const STIMMRING = /* glsl */`
float stimmring(vec2 p){ float d = length(p - uStimme.xy) - uStimme.z; return uStimme.w * (exp(-d*d*0.35) + 0.35 * exp(-(d+5.0)*(d+5.0)*0.12)); }
`;

// Ein Himmel für alles: Himmelskuppel, Spiegelung im Wasser, Dunst und Umgebungslicht rechnen damit.
// Die Wolken sind fotografiert (R = Deckung, G = Helligkeit), ihre Farbe folgt der Sonne.
export const HIMMEL = /* glsl */`
uniform sampler2D uWolken; uniform float uDunkel, uAsche, uBlitzL, uFinster;
vec3 horizontFarbe(float sh){ float tag = smoothstep(-0.14, 0.22, sh);
  return mix(vec3(0.010, 0.014, 0.026), mix(vec3(0.92, 0.40, 0.17), vec3(0.34, 0.54, 0.80), smoothstep(0.02, 0.40, sh)), tag); }
vec3 himmelFarbe(vec3 d, vec3 oben, float wolkig){
  float hoch = dot(d, oben), sh = dot(uSonne, oben), ds = max(dot(d, uSonne), 0.0), tag = smoothstep(-0.14, 0.22, sh), tief = 1.0 - smoothstep(0.04, 0.42, sh);
  vec3 zenit = mix(vec3(0.004, 0.007, 0.018), mix(vec3(0.09, 0.15, 0.36), vec3(0.030, 0.125, 0.42), 1.0 - tief), tag), horiz = horizontFarbe(sh);
  float y = clamp(hoch, 0.0, 1.0); vec3 c = mix(horiz, zenit, 1.0 - exp(-y * 3.4));
  c += vec3(1.0, 0.36, 0.10) * tief * tag * pow(ds, 3.0) * 1.1 * exp(-y * 3.0);
  c += mix(vec3(1.0, 0.55, 0.28), vec3(1.0, 0.94, 0.84), 1.0 - tief) * (pow(ds, 14.0) * 0.16 + pow(ds, 180.0) * 0.35) * tag;
  if (wolkig > 0.0 && hoch > 0.0) {
    vec2 uv = vec2(atan(d.x, -d.z) / 6.2831853 + uZeit * 0.00035, 1.0 - acos(min(hoch, 1.0)) / 1.5707963);
    vec2 w = textureGrad(uWolken, uv, vec2(0.0005, 0.0), vec2(0.0, 0.001)).rg; float b = w.r * wolkig;
    vec3 licht = mix(vec3(1.0, 0.50, 0.28), vec3(1.0, 0.97, 0.92), 1.0 - tief) * tag, schatten = mix(horiz * 0.62, vec3(0.36, 0.42, 0.52), 0.5 * tag) * (0.12 + 0.88 * tag);
    vec3 wf = mix(schatten, licht * 1.5, smoothstep(0.25, 0.85, w.g)) + vec3(1.0, 0.82, 0.6) * pow(ds, 24.0) * (1.0 - w.r * 0.6) * 0.9 * tag + vec3(0.010, 0.013, 0.022);
    c = mix(c, wf, b * smoothstep(0.0, 0.06, hoch));
  }
  float grau = dot(c, vec3(0.33)); c = mix(c, vec3(grau) * vec3(0.74, 0.80, 0.86) * 0.66, uNass * 0.88); c = mix(c, c * vec3(1.16, 0.98, 0.78), uWarm * 0.7);
  c = mix(c, vec3(0.16, 0.11, 0.09) * (0.15 + tag), uAsche * 0.7);
  vec3 staub = mix(vec3(0.050, 0.026, 0.014), vec3(0.15, 0.066, 0.026), exp(-y * 4.0)) * (0.25 + 0.75 * tag) + vec3(0.55, 0.16, 0.03) * pow(ds, 30.0) * 0.35 * tag;
  c = mix(c, c * vec3(0.06, 0.08, 0.14) + vec3(0.55, 0.26, 0.10) * exp(-y * 9.0) * 0.20 * tag, uFinster);
  return mix(c, staub, uDunkel * 0.97) + vec3(0.55, 0.62, 0.85) * uBlitzL * 0.5;
}`;
