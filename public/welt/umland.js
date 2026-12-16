// Das Land hinter dem Schauplatz. Die Simulation kennt auf dem Festland nur ein Quadrat bis 76 m, hier geht es weiter:
// Hügel, Wald und der Fluss laufen nach außen aus und gehen weich in die Erdkugel über. Reine Rechnung, dieselbe Formel in JS und im Shader.
import { fbm, mische, weich } from '../sim/zufall.js';
import { kruemmung } from './gemeinsam.js';

const { sin, abs, max, hypot, cos, PI } = Math;
export const KANTE = 84, WEITE = 470, FEST = 235;      // Rand des feinen Geländes, Ende des Umlands, bis hierher deckend
// Wo der Fluss fließt: innen genau wie in sim/welt.js, weiter draußen mit großen Schleifen
export const flussmitte = (x, s) => 40 + 11 * sin(x * 0.045 + s) + 5 * sin(x * 0.11) + 46 * sin(x * 0.0071 + s * 2) * weich(84, 420, abs(x));
const bett = (d) => mische(-3.4, 0.5, weich(-7, 0, d));
// Wie dicht dort Wald steht, 0 bis 1. Boden und Bäume benutzen dieselbe Karte
export function waldkarte(w, x, z) { const l = w.land; if (!l.wald) return 0; return weich(0.60 - l.wald * 0.13, 0.70 - l.wald * 0.13, fbm(x * 0.022 + 3, z * 0.022, w.saat + 71, 4)) * weich(KANTE - 2, KANTE + 10, max(abs(x), abs(z))); }
export function umland(w, x, z) {
  const l = w.land, s = w.saat, rand = max(abs(x), abs(z)), r = hypot(x, z), auf = weich(KANTE, 150, rand) * weich(WEITE - 10, FEST, r);
  let h = 0.5; if (auf > 0) h += auf * max(0.25, 1.9 + (fbm(x * 0.024, z * 0.024, s, 4) - 0.42) * l.huegel * 2.2 + l.berg * 0.75 * weich(0.48, 0.72, fbm(x * 0.0085 + 9, z * 0.0085, s + 40, 3)) * (0.45 + fbm(x * 0.05, z * 0.05, s + 21, 4)) * weich(110, 210, r));
  if (l.wasser === 'fluss') { const d = abs(z - flussmitte(x, s)) - 6.5; if (d < 22) h = mische(bett(d), h, weich(0, 22, d)); } return h;
}
// Höhe des gezeichneten Bodens: auf dem Schauplatz die der Simulation, dahinter das Umland
export function gelaende(w, x, z) { if (!w.land) return w.h(x, z); const rand = max(abs(x), abs(z)); if (rand <= 76) return w.h(x, z); const u = umland(w, x, z); return rand >= 83 ? u : mische(w.h(x, z), u, weich(76, 83, rand)); }

// Wasserstand im Bild. Im Binnenland steigt mit der Erwärmung nicht das Meer: Ohne Abzug stünde die flache Randwiese jedes Landes unter Brandung
export const pegel = (sim) => (sim.welt.land ? sim.welt.meer - max(0, sim.erwaermung * 1.7 - 0.22) : sim.welt.meer);

// Gitter vom Quadrat der Insel-Kachel nach außen zum Kreis, innen fein, außen grob. Liefert Punkte und Dreiecke
export function umlandNetz(seg) {
  const ringe = Math.round(seg / 8), n = (ringe + 1) * (seg + 1), p = new Float32Array(n * 3), idx = []; let k = 0;
  for (let i = 0; i <= ringe; i++) { const t = (i / ringe) ** 1.7; for (let j = 0; j <= seg; j++) {
    const a = (j / seg) * PI * 2 + PI / 4, c = cos(a), s = sin(a), q = (KANTE - 0.25) / max(abs(c), abs(s)), r = mische(q, WEITE, t); p[k++] = c * r; p[k++] = 0; p[k++] = s * r; } }
  for (let i = 0; i < ringe; i++) for (let j = 0; j < seg; j++) { const a = i * (seg + 1) + j, b = a + seg + 1; idx.push(a, a + 1, b, b, a + 1, b + 1); }
  return { p, idx };
}
// Höhen und Wald eintragen. Die innerste Reihe liegt eine Spur tiefer und schiebt sich unter den Rand des feinen Geländes
export function umlandFormen(w, p, wald, seg) {
  for (let i = 0; i < p.length / 3; i++) { const x = p[i * 3], z = p[i * 3 + 2]; p[i * 3 + 1] = (i <= seg ? gelaende(w, x, z) - 0.06 : umland(w, x, z)) + kruemmung(x, z); wald[i] = waldkarte(w, x, z); }
}

// uFluss = (Phase, Phase · 2, 1 wenn es einen Fluss gibt, frei). flussab: Abstand zum Ufer, negativ im Wasser
export const FLUSS = /* glsl */`
uniform vec4 uFluss;
float flussab(vec2 q){ if (uFluss.z < 0.5) return 1e3; float w = smoothstep(84.0, 420.0, abs(q.x)); return abs(q.y - (40.0 + 11.0 * sin(q.x * 0.045 + uFluss.x) + 5.0 * sin(q.x * 0.11) + 46.0 * sin(q.x * 0.0071 + uFluss.y) * w)) - 6.5; }
float flussbett(float d){ return mix(-3.4, 0.5, smoothstep(-7.0, 0.0, d)); }`;

// Felder in der Ferne: unregelmäßige Streifen aus Korn, Brache und Klee, dazwischen Wiese. rgb Farbe, a Deckung
export const FLUR = /* glsl */`
vec4 flurfarbe(vec2 q){ float gr = n2(q * 0.011 + 5.0); vec2 p = mat2(0.866, -0.5, 0.5, 0.866) * q + (vec2(n2(q * 0.02), n2(q * 0.02 + 9.0)) - 0.5) * 14.0; vec2 z = vec2(17.0, 34.0), id = floor(p / z); p.y += mod(id.x, 2.0) * 13.0; id = floor(p / z); vec2 f = abs(fract(p / z) - 0.5) * z; float a = h21(id + 3.7), rand = min(z.x * 0.5 - f.x, z.y * 0.5 - f.y), breit = fwidth(q.x) + fwidth(q.y);
  vec3 c = a < 0.3 ? vec3(0.34, 0.25, 0.085) : a < 0.5 ? vec3(0.15, 0.105, 0.062) : a < 0.75 ? vec3(0.085, 0.125, 0.030) : vec3(0.21, 0.20, 0.060); c *= 1.0 + 0.14 * sin(p.x * 5.2) * smoothstep(0.6, 0.2, breit);
  return vec4(c, smoothstep(0.3, 0.9 + breit, rand) * step(0.42, h21(id + 11.3)) * smoothstep(0.42, 0.54, gr)); }`;
