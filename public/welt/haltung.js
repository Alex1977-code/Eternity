// Was tut diese Figur gerade, und wie sieht das aus? Ordnet jeder Beschäftigung eine Haltung, eine Bewegung und Geräte zu.
// Reine Rechnung ohne Three.js, damit Node sie prüfen kann. Je Bild und Figur fällt hier kein Speicher an.
import { haltung as tagHaltung, beruf, pauseVon, P, T, hausVon } from '../sim/tagesablauf.js';
import { haltung as paarHaltung, haltungMit } from '../sim/beziehungen.js';
import { I, streu } from '../sim/persoenlichkeit.js';
import { INTERESSEN } from '../sim/wesensart.js';

// ---------- Werte einer Haltung ----------
// Arm nach vorn gehoben (links, rechts), Ellbogen, abgespreizt (negativ: vor den Leib), Hüfte, Knie, Rumpf, Kopf nicken und drehen, auf dem Rücken (-) oder Bauch (+) liegen, auf der Seite liegen, Hub, Hüfthöhe frei
export const W = { AL: 0, AR: 1, EL: 2, ER: 3, SL: 4, SR: 5, H: 6, K: 7, B: 8, KN: 9, KD: 10, N: 11, S: 12, Y: 13 }, WERTE = 14;
const { sin, cos, abs, max, min, PI } = Math, klemm = (x, a, b) => (x < a ? a : x > b ? b : x), weich = (a, b, x) => { const t = klemm((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
const h = (w) => { const a = new Float32Array(WERTE); for (const k in w) if (k in W) a[W[k]] = w[k]; return a; };
const SITZ = { H: 1.5, K: 1.5 }, HOCKE = { H: 2.1, K: 1.18, B: 0.12 }, LANG = { H: 1.5, K: 0.05, B: -0.12 }, KNIE = { K: 1.62 };
const beide = (a, e, s = 0) => ({ AL: a, AR: a, EL: e, ER: e, SL: s, SR: s });
// Schlagen: schnell herunter, langsam herauf
const schlag = (t) => { const x = t - Math.floor(t); return x < 0.28 ? weich(0, 0.28, x) : 1 - weich(0.28, 1, x); };

// w: Ruhewerte, b(p, t, s): Bewegung dazu (t Sekunden, s Streuwert 0 bis 1), g: Geräte, rund: wendet sich zur Runde (Feuer, Gruppe), fest: geht auch im Gehen
export const POSE = {
  steht: { w: h({ KN: 0.02 }), b: (p, t, s) => { p[W.KD] += sin(t * 0.43 + s * 9) * 0.5 * sin(t * 0.17 + s * 5); p[W.KN] += sin(t * 0.31 + s * 3) * 0.06; p[W.B] += sin(t * 1.3) * 0.012; p[W.SL] += 0.04; p[W.SR] += 0.04; } },
  geht: { w: h({}), b: (p, t, s) => { p[W.KD] += sin(t * 0.37 + s * 9) * 0.25; } },
  rennt: { w: h({ B: 0.16 }) },
  flieht: { w: h({ AL: 2.5, AR: 2.5, EL: 0.5, ER: 0.5, SL: 0.35, SR: 0.35, B: 0.1 }), b: (p, t) => { p[W.AL] += sin(t * 15) * 0.35; p[W.AR] -= sin(t * 15) * 0.35; p[W.KN] -= 0.12; } },
  schlaeft: { w: h({ S: 1.5, H: 0.75, K: 1.0, ...beide(0.9, 1.75, -0.25), KN: 0.25 }), b: (p, t) => { p[W.B] += sin(t * 1.4) * 0.018; }, zu: 1 },
  schlaeftB: { w: h({ S: -1.5, H: 1.1, K: 1.45, AL: 1.2, AR: 0.5, EL: 2.0, ER: 1.2, SL: -0.1, SR: -0.1, KN: 0.3 }), b: (p, t) => { p[W.B] += sin(t * 1.25) * 0.018; }, zu: 1 },
  schlaeftC: { w: h({ N: -1.5, AL: 0.2, AR: 0.12, EL: 1.9, ER: 0.2, SL: -0.5, SR: 0.5, H: 0.1, K: 0.15, KD: 0.4 }), b: (p, t) => { p[W.Y] += sin(t * 1.3) * 0.006; }, zu: 1 },
  liegt: { w: h({ N: -1.45, AL: 2.75, AR: 2.75, EL: 1.9, ER: 1.9, SL: 0.5, SR: 0.5, H: 0.85, K: 1.35, KN: 0.1 }), b: (p, t, s) => { p[W.KD] += sin(t * 0.3 + s * 8) * 0.25; p[W.Y] += sin(t * 1.2) * 0.005; } },
  krank: { w: h({ S: 1.45, H: 1.3, K: 1.7, ...beide(0.5, 2.0, -0.42), KN: 0.35 }), b: (p, t) => { p[W.B] += sin(t * 2.1) * 0.03; } },
  kraenkelt: { w: h({ ...HOCKE, AL: 1.0, EL: 0.5, SL: -0.3, AR: 1.55, ER: 1.75, SR: -0.2, B: 0.3, KN: 0.4 }), b: (p, t) => { p[W.B] += 0.05 * sin(t * 1.1) + 0.16 * weich(0.9, 1, sin(t * 0.8)) * abs(sin(t * 12)); }, zu: 1 },
  sitzt: { w: h({ ...HOCKE, ...beide(0.95, 0.5, -0.12) }), b: (p, t, s) => { p[W.B] += sin(t * 0.7) * 0.03; p[W.KD] += sin(t * 0.33 + s * 9) * 0.45; }, rund: 1 },
  sitztHoch: { w: h({ ...SITZ, ...beide(0.62, 0.72, -0.05), B: 0.1 }), b: (p, t, s) => { p[W.B] += sin(t * 0.7) * 0.03; p[W.KD] += sin(t * 0.33 + s * 9) * 0.45; }, g: ['klotz'], hoch: 0.41, rund: 1 },
  sitztLang: { w: h({ ...LANG, AL: -0.55, AR: -0.55, EL: 0.05, ER: 0.05, SL: 0.2, SR: 0.2, KN: -0.05 }), b: (p, t, s) => { p[W.KD] += sin(t * 0.3 + s * 7) * 0.5; } },
  isst: { w: h({ ...HOCKE, AL: 0.65, EL: 1.25, SL: -0.2, AR: 0.55, ER: 1.2, SR: -0.15, KN: 0.12 }), b: (p, t, s) => { const x = weich(0.55, 0.8, sin(t * 1.5 + s * 6)); p[W.AR] += 0.35 * x; p[W.ER] += 1.0 * x; p[W.SR] -= 0.1 * x; p[W.KN] += 0.1 * (1 - x); }, g: ['schale', 'brot'], rund: 1 },
  trinkt: { w: h({ ...SITZ, AL: 0.6, EL: 0.75, SL: -0.05, AR: 0.5, ER: 1.3, SR: -0.12 }), b: (p, t, s) => { const x = weich(0.6, 0.85, sin(t * 0.9 + s * 6)); p[W.AR] += 0.6 * x; p[W.ER] += 0.75 * x; p[W.KN] -= 0.22 * x; p[W.KD] += (1 - x) * sin(t * 0.4 + s * 9) * 0.5; }, g: ['klotz', 'krug'], hoch: 0.41, rund: 1 },
  kniet: { w: h({ ...KNIE, ...beide(0.95, 1.35, -0.4), B: 0.2, KN: 0.28 }), b: (p, t) => { p[W.B] += 0.1 + sin(t * 1.1) * 0.1; } },
  redet: { w: h({ AL: 0.45, AR: 0.5, EL: 1.1, ER: 1.15, SL: 0.06, SR: 0.06 }), b: (p, t, s) => { p[W.AR] += 0.4 * max(0, sin(t * 2.3 + s * 4)); p[W.ER] += 0.35 * sin(t * 4.1); p[W.AL] += 0.3 * max(0, sin(t * 1.7 + s * 8)); p[W.EL] += 0.3 * sin(t * 3.3 + 1); p[W.SR] += 0.18 * sin(t * 2.3); p[W.KN] += sin(t * 5.1) * 0.06; p[W.KD] += sin(t * 0.9 + s * 5) * 0.12; }, mund: 1 },
  hoertZu: { w: h({ AL: 0.12, EL: 0.15, AR: 0.35, ER: 1.95, SR: -0.5 }), b: (p, t, s) => { const n = sin(t * 0.8 + s * 6) > 0.1 ? 1 : 0; p[W.KN] += n * sin(t * 4.4) * 0.09; p[W.KD] += 0.06 * sin(t * 0.5); } },
  gestikuliert: { w: h({ AL: 0.9, AR: 0.9, EL: 0.9, ER: 0.9, SL: 0.28, SR: 0.28, B: 0.1 }), b: (p, t, s) => { p[W.AL] += 0.75 * sin(t * 5.2); p[W.AR] -= 0.75 * sin(t * 5.2 + 0.4); p[W.EL] += 0.4 * cos(t * 6.1); p[W.ER] -= 0.4 * cos(t * 5.7); p[W.KN] += sin(t * 7.3) * 0.1; p[W.KD] += sin(t * 3.1) * 0.15; p[W.B] += 0.07 * sin(t * 2.6 + s); }, mund: 1, schritt: 0.12 },
  streitet: { w: h({ AL: 0.3, AR: 0.3, EL: 1.6, ER: 1.6, SL: 0.65, SR: 0.65, B: -0.05, KN: -0.08 }), b: (p, t) => { p[W.KD] += sin(t * 1.6) * 0.22; p[W.B] += sin(t * 2) * 0.02; } },
  ruecken: { w: h({ AL: 0.55, AR: 0.62, EL: 1.75, ER: 1.75, SL: -0.48, SR: -0.48, B: -0.04, KN: -0.16 }), b: (p, t, s) => { p[W.KD] += weich(0.9, 1, sin(t * 0.5 + s * 6)) * 0.9; p[W.Y] += abs(sin(t * 5)) * 0.008; } },
  hand: { w: h({}), innen: 1, b: (p, t, s) => { p[W.KD] += 0.0 * t * s; } },
  umarmt: { w: h({ AL: 1.35, AR: 1.2, EL: 0.85, ER: 0.95, SL: -0.34, SR: -0.34, B: 0.06, KN: 0.18, KD: 0.45 }), b: (p, t) => { p[W.B] += sin(t * 1.3) * 0.025; p[W.S] += sin(t * 0.9) * 0.02; }, zu: 1 },
  spielt: { w: h({ ...beide(1.0, 0.7, 0.35) }), b: (p, t, s) => { const q = t * 5.5; p[W.Y] += abs(sin(q)) * 0.16; p[W.AL] += 0.7 * sin(q * 0.7 + s); p[W.AR] += 0.7 * cos(q * 0.8); p[W.H] += 0.35 * max(0, sin(q * 0.5)); p[W.K] += 0.5 * max(0, sin(q * 0.5)); p[W.KD] += 0.3 * sin(t * 1.1); }, kreis: 1.6, g: [] },
  ball: { w: h({ ...beide(0.4, 0.8, 0.3) }), b: (p, t) => { const x = weich(0.75, 0.95, sin(t * 2.1)); p[W.B] -= 0.12 * x; p[W.AL] += 0.5 * x; p[W.AR] -= 0.3 * x; p[W.Y] += 0.03 * x; p[W.KN] += 0.25; }, g: ['ball'], kreis: 1 },
  ringt: { w: h({ AL: 1.2, AR: 1.2, EL: 0.6, ER: 0.6, SL: 0.12, SR: 0.12, H: 0.5, K: 0.7, B: 0.42, KN: -0.2 }), b: (p, t) => { p[W.AL] += 0.25 * sin(t * 3.1); p[W.AR] -= 0.25 * sin(t * 2.7); p[W.B] += 0.07 * sin(t * 2.2); }, schritt: 0.15 },
  tanzt: { w: h({ ...beide(1.5, 0.8, 0.5) }), b: (p, t, s) => { const q = t * 4.6 + s * 6; p[W.AL] += 0.9 * sin(q); p[W.AR] -= 0.9 * sin(q); p[W.SL] += 0.2 * cos(q); p[W.Y] += abs(sin(q)) * 0.07; p[W.S] += 0.1 * sin(q); p[W.B] += 0.06 * cos(q * 2); p[W.KD] += 0.25 * sin(q); p[W.H] += 0.18 + 0.18 * sin(q); p[W.K] += 0.3 + 0.3 * sin(q); }, dreht: 1.1 },
  hackt: { w: h({ AL: 1.0, AR: 0.95, EL: 0.55, ER: 0.5, SL: -0.22, SR: -0.1, H: 0.22, K: 0.3, B: 0.35, KN: 0.15 }), b: (p, t, s) => { const x = schlag(t * 0.62 + s); p[W.AL] += 0.85 * (1 - x) - 0.15; p[W.AR] += 0.85 * (1 - x) - 0.15; p[W.ER] += 0.5 * (1 - x); p[W.EL] += 0.5 * (1 - x); p[W.B] += 0.3 * x; }, g: ['hacke'] },
  haemmert: { w: h({ AL: 0.75, EL: 0.75, SL: -0.2, AR: 0.65, ER: 0.95, SR: 0.02, B: 0.32, KN: 0.2, H: 0.15, K: 0.2 }), b: (p, t, s) => { const x = schlag(t * 1.5 + s); p[W.AR] += 0.9 * (1 - x); p[W.ER] += 0.7 * (1 - x); p[W.B] += 0.06 * x; }, g: ['hammer', 'werkstueck'] },
  werkt: { w: h({ AL: 0.75, EL: 1.0, SL: -0.25, AR: 0.75, ER: 1.0, SR: -0.2, B: 0.28, KN: 0.28 }), b: (p, t, s) => { p[W.AR] += 0.16 * sin(t * 5 + s * 6); p[W.ER] += 0.25 * cos(t * 5 + s * 6); p[W.AL] += 0.08 * sin(t * 3.1); p[W.KD] += 0.1 * sin(t * 0.6); }, g: ['werkstueck'] },
  bueckt: { w: h({ AL: 1.25, AR: 1.2, EL: 0.25, ER: 0.25, H: 0.65, K: 0.85, B: 0.95, KN: -0.15 }), b: (p, t, s) => { const x = sin(t * 1.6 + s * 6); p[W.AR] += 0.28 * x; p[W.SR] += 0.2 * max(0, -x); p[W.AL] -= 0.2 * x; p[W.B] -= 0.14 * max(0, -x); }, g: ['bodenkorb'] },
  traegt: { w: h({ ...beide(0.5, 1.12, -0.06), B: -0.08 }), g: ['kiste'], fest: 1 }, traegtKorb: { w: h({ ...beide(0.42, 1.15, -0.08), B: -0.05 }), g: ['korb'], fest: 1 }, traegtSack: { w: h({ AR: 1.9, ER: 2.1, SR: -0.05, AL: 0, EL: 0, B: 0.16, KN: -0.12 }), g: ['sack'], fest: 1 }, traegtKind: { w: h({ ...beide(0.6, 1.5, -0.3), B: -0.05, KN: 0.25 }), b: (p, t) => { p[W.S] += 0.05 * sin(t * 1.5); }, g: ['kind'], fest: 1 },
  angelt: { w: h({ ...HOCKE, AL: 0.85, EL: 0.75, SL: -0.2, AR: 0.5, ER: 1.0, SR: -0.05 }), b: (p, t, s) => { const x = weich(0.97, 1, sin(t * 0.5 + s * 6)); p[W.AR] += 0.5 * x + 0.02 * sin(t * 0.9); p[W.ER] += 0.3 * x; p[W.KD] += 0.12 * sin(t * 0.3); }, g: ['angel'] },
  jagt: { w: h({ AR: 0.3, ER: 1.75, SR: 0.12, AL: 0.85, EL: 0.45, SL: 0.1, H: 0.75, K: 1.05, B: 0.42, KN: -0.3 }), b: (p, t) => { p[W.KD] += 0.5 * sin(t * 0.6); p[W.B] += 0.03 * sin(t * 1.1); }, g: ['speer'] },
  kaempft: { w: h({ AR: 1.1, ER: 0.9, SR: 0.1, AL: 0.9, EL: 1.1, SL: -0.1, H: 0.35, K: 0.45, B: 0.22 }), b: (p, t, s) => { const x = schlag(t * 1.3 + s); p[W.AR] += 1.0 * (1 - x) - 0.3 * x; p[W.ER] -= 0.5 * x; p[W.B] += 0.15 * x; }, g: ['speer'], schritt: 0.2 },
  klettert: { w: h({ AL: 2.5, AR: 2.5, EL: 0.5, ER: 0.5, KN: -0.35 }), b: (p, t) => { p[W.AL] += 0.35 * sin(t * 2.5); p[W.AR] -= 0.35 * sin(t * 2.5); p[W.Y] += 0.05 * max(0, sin(t * 2.5)); }, g: ['bodenkorb'] },
  musiziert: { w: h({ AL: 0.75, AR: 0.95, EL: 1.75, ER: 1.45, SL: -0.38, SR: -0.34, KN: 0.1 }), b: (p, t, s) => { p[W.B] += 0.06 * sin(t * 2.2); p[W.S] += 0.05 * sin(t * 1.1 + s); p[W.EL] += 0.05 * sin(t * 9); p[W.ER] += 0.05 * cos(t * 8); }, g: ['floete'], rund: 1 },
  trommelt: { w: h({ ...SITZ, AL: 0.62, AR: 0.62, EL: 1.0, ER: 1.0, SL: -0.12, SR: -0.12, B: 0.14 }), b: (p, t) => { p[W.ER] += 0.4 * max(0, sin(t * 9)); p[W.EL] += 0.4 * max(0, -sin(t * 9)); p[W.KN] += 0.12 * sin(t * 4.5); }, g: ['klotz', 'trommel'], hoch: 0.41, rund: 1 },
  malt: { w: h({ AR: 1.15, ER: 0.45, SR: -0.1, AL: 0.25, EL: 1.3, SL: -0.1 }), b: (p, t, s) => { p[W.AR] += 0.16 * sin(t * 2 + s * 5); p[W.SR] += 0.14 * sin(t * 1.3); p[W.KD] += 0.1 * sin(t * 0.7); }, g: ['pinsel', 'staffelei'] },
  schreibt: { w: h({ ...HOCKE, AL: 0.45, EL: 1.35, SL: -0.15, AR: 0.6, ER: 1.3, SR: -0.22, B: 0.2, KN: 0.4 }), b: (p, t, s) => { p[W.SR] += 0.06 * sin(t * 1.4 + s * 5); p[W.ER] += 0.03 * sin(t * 11); p[W.KN] -= 0.3 * weich(0.9, 1, sin(t * 0.4 + s * 6)); }, g: ['feder', 'tafel'] },
  liest: { w: h({ ...HOCKE, ...beide(0.55, 1.38, -0.16), B: 0.08, KN: 0.3 }), b: (p, t, s) => { p[W.KD] += 0.1 * sin(t * 0.8 + s * 5); const x = weich(0.96, 1, sin(t * 0.55 + s * 6)); p[W.SR] -= 0.25 * x; }, g: ['buch'] },
  forscht: { w: h({ ...beide(0.55, 1.38, -0.16), KN: 0.28 }), b: (p, t, s) => { const x = weich(0.75, 0.95, sin(t * 0.45 + s * 6)); p[W.KN] -= 0.42 * x; p[W.AR] += 0.2 * x; p[W.KD] += 0.3 * x * sin(t * 0.8); }, g: ['tafel'] },
  kocht: { w: h({ AR: 0.75, ER: 0.6, SR: -0.12, AL: 0.2, EL: 1.5, SL: 0.5, B: 0.22, KN: 0.3 }), b: (p, t) => { p[W.AR] += 0.1 * sin(t * 2.6); p[W.SR] += 0.16 * cos(t * 2.6); }, g: ['kelle', 'topf'] },
  dehnt: { w: h({ ...beide(2.95, 0.05, 0.1), H: 0, K: 0 }), b: (p, t, s) => { const x = 0.5 - 0.5 * cos(t * 0.55 + s * 6); p[W.B] += 1.25 * x * x; p[W.AL] -= 0.3 * x; p[W.AR] -= 0.3 * x; } },
  bildschirm: { w: h({ ...SITZ, ...beide(0.5, 1.1, -0.1), B: 0.1, KN: 0.2 }), b: (p, t) => { p[W.EL] += 0.04 * sin(t * 12); p[W.ER] += 0.04 * cos(t * 13); }, g: ['klotz', 'rechner', 'bildfeld'], hoch: 0.41 },
  wacht: { w: h({ AR: 0.25, ER: 1.3, SR: 0.1, B: -0.05, KN: -0.04 }), b: (p, t, s) => { p[W.KD] += 0.75 * sin(t * 0.45 + s * 6); }, g: ['speer'], fest: 1 },
  waescht: { w: h({ H: 0.5, K: 0.62, AL: 0.95, AR: 0.95, EL: 0.9, ER: 0.9, SL: -0.28, SR: -0.28, B: 0.55, KN: 0.15 }), b: (p, t) => { const x = weich(0.1, 0.5, sin(t * 0.9)); p[W.AL] += 0.12 * sin(t * 5) + 0.35 * x; p[W.AR] += 0.12 * cos(t * 5) + 0.35 * x; p[W.EL] += 0.75 * x; p[W.ER] += 0.75 * x; } },
  schaut: { w: h({ KN: -0.3, B: -0.08, AR: 0.0 }), b: (p, t, s) => { p[W.KD] += 0.14 * sin(t * 0.4 + s * 7); } },
  spaeht: { w: h({ AR: 1.55, ER: 2.05, SR: -0.12, KN: -0.06 }), b: (p, t, s) => { p[W.KD] += 0.5 * sin(t * 0.4 + s * 7); } },
  laedt: { w: h({ B: 0.16, KN: 0.35 }), zu: 1 },
  winkt: { w: h({ AR: 2.85, ER: 0.35, SR: 0.3 }), b: (p, t) => { p[W.SR] += 0.34 * sin(t * 7); p[W.ER] += 0.25 * sin(t * 7 + 0.8); } },
  zeigt: { w: h({ AR: 1.95, ER: 0.04, SR: 0.06, AL: 0.1, EL: 0.3, KN: -0.28, B: -0.06 }), b: (p, t, s) => { p[W.AR] += 0.05 * sin(t * 1.9); p[W.KD] += weich(0.75, 0.95, sin(t * 0.7 + s * 6)) * 0.9; } },
  staunt: { w: h({ AL: 0.55, AR: 0.6, EL: 1.95, ER: 1.95, SL: -0.2, SR: -0.2, KN: -0.28, B: -0.1 }), b: (p, t, s) => { p[W.KD] += 0.16 * sin(t * 0.5 + s * 7); }, mund: 1 },
  jubelt: { w: h({ ...beide(2.75, 0.3, 0.32), KN: -0.18 }), b: (p, t, s) => { p[W.Y] += abs(sin(t * 7.5 + s * 3)) * 0.2; p[W.AL] += 0.22 * sin(t * 13); p[W.AR] += 0.22 * cos(t * 13); }, mund: 1 },
  fuerchtet: { w: h({ ...KNIE, ...beide(2.5, 2.0, -0.1), B: 1.15, KN: 0.4 }), b: (p, t) => { p[W.B] += 0.03 * sin(t * 22); }, zu: 1 },
  verneigt: { w: h({ ...KNIE, ...beide(1.75, 0.2, 0.06), B: 0.7, KN: 0.2 }), b: (p, t) => { p[W.B] += 0.55 * sin(t * 2.2); p[W.AL] += 0.5 * sin(t * 2.2); p[W.AR] += 0.5 * sin(t * 2.2); } },
  trauert: { w: h({ ...beide(0.35, 1.5, -0.5), B: 0.2, KN: 0.5 }), b: (p, t) => { p[W.B] += 0.03 * sin(t * 1.1); }, zu: 1 },
  filmt: { w: h({ AR: 1.3, ER: 0.62, SR: -0.1, AL: 1.15, EL: 0.85, SL: -0.13, KN: -0.04 }), b: (p, t, s) => { p[W.KD] += 0.08 * sin(t * 0.6 + s * 4); p[W.AR] += 0.04 * sin(t * 1.1); p[W.AL] += 0.04 * sin(t * 1.1); }, g: ['handy', 'schirm'] },
  lacht: { w: h({ AL: 0.55, EL: 1.75, SL: -0.42, AR: 0.35, ER: 0.9, B: 0.12, KN: -0.1 }), b: (p, t) => { const x = abs(sin(t * 8)); p[W.B] += 0.22 * (0.5 + 0.5 * sin(t * 1.3)) + 0.05 * x; p[W.Y] += 0.012 * x; p[W.KN] -= 0.15 * x; }, mund: 2 },
  unterstellt: { w: h({ ...beide(2.35, 2.1, -0.12), B: 0.22, KN: 0.28, H: 0.12, K: 0.18 }), b: (p, t) => { p[W.KD] += 0.3 * sin(t * 1.1); }, fest: 1 },
  licht: { w: h({ AR: 0.75, ER: 0.95, SR: 0.12 }), b: (p, t, s) => { p[W.AR] += 0.03 * sin(t * 1.7); p[W.KD] += 0.3 * sin(t * 0.5 + s * 6); }, fest: 1 },
  geniesst: { w: h({ ...LANG, AL: -0.55, AR: -0.55, SL: 0.2, SR: 0.2, KN: -0.22 }), b: (p, t, s) => { p[W.KD] += 0.2 * sin(t * 0.3 + s * 7); }, zu: 1 },
  verletzt: { w: h({ H: 1.75, K: 0.8, B: 0.35, AL: 1.0, EL: 0.55, SL: -0.22, AR: 1.0, ER: 0.6, SR: -0.3, KN: 0.25 }), b: (p, t) => { p[W.B] += 0.05 * sin(t * 2.4); p[W.KN] -= 0.35 * weich(0.8, 0.95, sin(t * 0.9)); } },
  hilft: { w: h({ ...KNIE, AL: 1.1, AR: 1.1, EL: 0.5, ER: 0.5, B: 0.5, KN: 0.2 }), b: (p, t) => { p[W.AL] += 0.15 * sin(t * 2.8); p[W.AR] -= 0.15 * sin(t * 2.8); } },
  schimpft: { w: h({ AR: 2.3, ER: 1.1, SR: 0.2, AL: 0.3, EL: 1.6, SL: 0.6, B: 0.05 }), b: (p, t) => { p[W.ER] += 0.45 * sin(t * 8); p[W.AR] += 0.12 * sin(t * 4); p[W.B] += 0.06 * sin(t * 3); }, mund: 1 },
  stolpert: { w: h({ N: 1.45, ...beide(2.7, 0.3, 0.3), KN: -0.4, H: 0.1, K: 0.35 }), b: (p, t) => { p[W.AL] += 0.2 * sin(t * 9); p[W.AR] -= 0.2 * sin(t * 9); p[W.K] += 0.25 * max(0, sin(t * 5)); } },
  schwimmt: { w: h({ N: 1.15, KN: -0.75, ...beide(2.4, 0.4, 0.25) }), b: (p, t) => { const x = 0.5 + 0.5 * sin(t * 2.6); p[W.SL] += 0.9 * x; p[W.SR] += 0.9 * x; p[W.AL] -= 0.9 * x; p[W.AR] -= 0.9 * x; p[W.H] += 0.5 * x; p[W.K] += 0.9 * x; } },
  // Rund um Zufälle: löschen, retten, rudern, jammern
  eimer: { w: h({ AL: 0.55, AR: 0.55, EL: 0.75, ER: 0.75, SL: -0.2, SR: -0.2, B: 0.2 }), b: (p, t, s) => { const x = sin(t * 2.6 + s * 9); p[W.KD] += 0.5 * x; p[W.B] += 0.14 * sin(t * 3); p[W.SL] += 0.2 * x; p[W.SR] -= 0.2 * x; }, fest: 1 }, spritzt: { w: h({ AL: 1.0, AR: 0.85, EL: 0.5, ER: 0.75, SL: -0.25, SR: -0.2, B: 0.1, H: 0.2, K: 0.28 }), b: (p, t) => { p[W.AL] += 0.03 * sin(t * 9); p[W.AR] += 0.03 * sin(t * 9); } },
  zieht: { w: h({ AL: 1.15, AR: 1.15, EL: 0.35, ER: 0.35, SL: -0.15, SR: -0.15, H: 0.35, K: 0.45, B: -0.1 }), b: (p, t) => { const x = max(0, sin(t * 3)); p[W.B] -= 0.35 * x; p[W.EL] += 0.8 * x; p[W.ER] += 0.8 * x; p[W.AL] -= 0.4 * x; p[W.AR] -= 0.4 * x; }, fest: 1 }, schiebt: { w: h({ ...beide(1.35, 0.35, -0.05), B: 0.45, KN: -0.3 }), fest: 1 }, haelt: { w: h({ ...beide(1.75, 0.6, 0.05), KN: -0.3 }), b: (p, t) => { p[W.AL] += 0.12 * sin(t * 2); p[W.AR] += 0.12 * sin(t * 2); }, fest: 1 },
  rudert: { w: h({ ...SITZ, ...beide(1.15, 0.4, -0.05), B: 0.25 }), b: (p, t) => { const x = sin(t * 3.4); p[W.B] -= 0.38 * x; p[W.EL] += 0.5 + 0.5 * x; p[W.ER] += 0.5 + 0.5 * x; p[W.AL] -= 0.3 * x; p[W.AR] -= 0.3 * x; } }, grube: { w: h({ ...beide(2.8, 0.25, 0.2), KN: -0.4 }), b: (p, t) => { p[W.Y] += -1.05 + abs(sin(t * 4)) * 0.22; p[W.AL] += 0.2 * sin(t * 8); p[W.AR] -= 0.2 * sin(t * 8); }, mund: 1 },
  jammert: { w: h({ ...beide(2.45, 2.05, 0.05), B: 0.22, KN: 0.1 }), b: (p, t) => { p[W.B] += 0.16 * sin(t * 2); p[W.KD] += 0.35 * sin(t * 3.1); }, mund: 1 }, liegtWund: { w: h({ N: -1.48, AL: 0.15, AR: 0.9, EL: 0.2, ER: 1.6, SL: 0.3, SR: -0.35, H: 0.1, K: 0.15 }), b: (p, t) => { p[W.Y] += 0.008 * sin(t * 1.6); p[W.KD] += 0.3 * sin(t * 0.7); } }, reckt: { w: h({ ...beide(2.9, 0.1, 0.25), B: -0.12, KN: -0.35 }), b: (p, t) => { p[W.SL] += 0.05 * sin(t * 2); p[W.SR] += 0.05 * sin(t * 2.3); } },
  opfert: { w: h({ ...beide(0.95, 0.75, -0.08), B: 0.02 }), fest: 1 }, altGeht: { w: h({ AR: 0.22, ER: 1.3, SR: 0.06, B: 0.12 }), g: ['stock'], fest: 1 },
};
for (const k in POSE) { const q = POSE[k]; q.name = k; q.g ||= []; q.b ||= null; q.hoch ||= 0; q.mund ||= 0; q.zu ||= 0; }

// Hüfthöhe über dem Boden in Modellmetern, so dass immer etwas aufliegt: Füße, Knie oder Gesäß
export function hueftHoehe(H, K) { const knie = 0.44 * cos(H); return max(0.13, knie + 0.05, knie + 0.425 * cos(H - K) + (H < 0.35 && K > 0.9 ? 0.06 : 0.085)); }

// ---------- Zuordnung der Namen aus der Simulation ----------
// Haltungen aus tagesablauf.js
export const AUS_TAG = { steht: 'steht', geht: 'geht', rennt: 'rennt', schlaeft: 'schlaeft', liegt: 'liegt', sitzt: 'sitzt', isst: 'isst', kniet: 'kniet', redet: 'redet', spielt: 'spielt', tanzt: 'tanzt', hackt: 'hackt', werkt: 'werkt', bueckt: 'bueckt', traegt: 'traegt', angelt: 'angelt', jagt: 'jagt', klettert: 'klettert', musiziert: 'musiziert', trommelt: 'trommelt', malt: 'malt', schreibt: 'schreibt', liest: 'liest', kocht: 'kocht', dehnt: 'dehnt', bildschirm: 'bildschirm', wacht: 'wacht', waescht: 'waescht', schaut: 'spaeht', laedt: 'laedt' };
// Antworten auf die Umwelt aus wahrnehmung.js (w.re.was). Auf dem Weg dorthin wird gegangen, die Haltung gilt im Stehen
export const AUS_ANTWORT = { helfen: 'hilft', fliehen: 'flieht', gaffen: 'zeigt', filmen: 'filmt', beten: 'verneigt', lachen: 'lacht', troesten: 'umarmt', schlichten: 'gestikuliert', schimpfen: 'schimpft', davonstehlen: 'geht', ignorieren: 'steht', warnen: 'winkt', staunen: 'staunt', freuen: 'jubelt', tanzen: 'tanzt', naehern: 'steht', misstrauen: 'ruecken', ausweichen: 'geht', unterstellen: 'unterstellt', schatten: 'sitzt', heim: 'steht', licht: 'licht', essen: 'isst', geniessen: 'geniesst', trauern: 'trauert' };
// Reaktionen auf Gottes Taten (w.re.art, wenn w.re.was fehlt)
export const AUS_REAKTION = { jubel: 'jubelt', furcht: 'fuerchtet', verneigen: 'verneigt', staunen: 'staunt', flucht: 'flieht', herbei: 'steht' };
export const AUS_PAAR = { reden: 'redet', gestikulieren: 'gestikuliert', ruecken: 'ruecken', hand: 'hand', umarmen: 'umarmt', sitzen: 'sitzt' };
// Rollen bei Zufällen (welt/zufaelle.js). Wer im Boot sitzt, hockt; wer an Land sitzt, ist verletzt
export const AUS_ZUFALL = { liegt: 'liegtWund', 'schläft': 'schlaeftC', sitzt: 'verletzt', kniet: 'hilft', graebt: 'hackt', eimer: 'eimer', spritzt: 'spritzt', winkt: 'winkt', schwimmt: 'steht', zieht: 'zieht', schiebt: 'schiebt', traegt: 'opfert', haelt: 'haelt', hebt: 'bueckt', jammert: 'jammert', reckt: 'reckt', jubel: 'jubelt', flieht: 'flieht', tanzt: 'tanzt', grube: 'grube', rudert: 'rudert' };
// Feinere Haltung je Beruf. Wo nichts steht, gilt die Haltung des Tagesablaufs. [Haltung, Geräte], Geräte ab Stufe: name@stufe
export const AUS_BERUF = {
  Sammeln: ['bueckt'], Müllerei: ['traegtSack'], Bäckerei: ['werkt'], Obstgarten: ['klettert'], Landtechnik: ['haemmert'], Hüttenbau: ['haemmert'], Steinmetzarbeit: ['haemmert'], Zimmerei: ['haemmert'], Schmiede: ['haemmert'], Werft: ['haemmert'], Ziegelei: ['traegt'], Baustelle: ['traegt'], Fabrik: ['werkt'], 'Nachtschicht in der Fabrik': ['werkt'], Werkzeugmachen: ['haemmert'],
  Feuerhüten: ['sitzt'], Kräuterkunde: ['bueckt'], Schreibstube: ['schreibt'], Schule: ['redet', ['tafel']], Sternwarte: ['spaeht'], Bibliothek: ['liest'], Erfinderwerkstatt: ['haemmert'], Labor: ['forscht'], Ahnenkult: ['kniet'], Tempeldienst: ['kniet'], Glockendienst: ['klettert', []], Seelsorge: ['redet'], Kinderhüten: ['traegtKind'], Geburtshilfe: ['hilft'], Krankenpflege: ['hilft'], Markthandel: ['redet', ['bodenkorb']], Wirtshaus: ['trinkt'], Rathaus: ['schreibt'], Post: ['traegt'], Jagd: ['jagt'], Seefahrt: ['traegtSack'], Regieren: ['redet'],
};
// Liebhabereien mit eigenem Gerät oder eigener Haltung
export const AUS_INTERESSE = { Fotografieren: ['filmt'], Raketenstarts: ['zeigt'], Fußball: ['ball'], Ringkampf: ['ringt'], 'Bier brauen': ['kocht'], Würfeln: ['trinkt'], Blasmusik: ['musiziert', ['tuba']], Höhlenmalerei: ['malt', ['pinsel']], Falknerei: ['winkt'], 'Feuer hüten': ['sitzt'], 'Sterne gucken': ['liegt'], Segeln: ['spaeht'], 'Vögel nachahmen': ['winkt'], Schmetterlinge: ['spielt'], Schwimmen: ['waescht'], Schnitzen: ['werkt', ['hammer']], Uhren: ['werkt'], Katzenbilder: ['filmt'] };
const LEER = [], NACHTS = new Set(['geht', 'steht', 'redet', 'wacht', 'licht', 'hand', 'altGeht']), KEINE = { pose: POSE.steht, g: LEER, mit: 0, drin: 0 };
const nimm = (o, name, g) => { o.pose = POSE[name] || POSE.steht; o.g = g || o.pose.g; return o; };

// Liest aus der Simulation, was die Figur tut. o wird wiederverwendet: { pose, g: Geräte, mit: id der anderen Person, drin }
// nacht: 0 bis 1, wie dunkel es ist. Teure Teile laufen nur alle paar Bilder (siehe wesen.js)
export function tun(sim, w, v, o, nacht = 0) {
  o.mit = 0; const re = w.re && sim.takt >= w.re.ab ? w.re : null, geht = w.tempo > 0.05, st = v?.stufe || 0, kind = w.alter < 130 && w.linie !== 1;
  if (re) { const n = re.was ? AUS_ANTWORT[re.was] : AUS_REAKTION[re.art]; if (re.art === 'flucht' || n === 'flieht') return nimm(o, geht || !re.was ? 'flieht' : 'fuerchtet'); if (re.was === 'licht') return nimm(o, 'licht', lampe(st)); if (n && !(geht && (re.art === 'herbei' || n === 'geht'))) { if (re.was === 'troesten') { const p = paarHaltung(sim, w); o.mit = p === 'umarmen' ? haltungMit(w) : 0; return nimm(o, o.mit ? 'umarmt' : 'trauert'); } return nimm(o, !re.was && re.art === 'staunen' && w.id % 3 === 0 ? 'zeigt' : n === 'zeigt' && w.id % 2 ? 'staunt' : n, n === 'filmt' && st < 5 ? LEER : undefined); } }
  if (w.verletzt) return nimm(o, geht ? 'geht' : 'verletzt'); if (w.flieht) return nimm(o, 'flieht');
  if (w.posse && !re) { const a = w.posse.art; return nimm(o, a === 'schlaf' ? 'schlaeft' : a === 'stolpern' ? 'stolpert' : 'tanzt'); }
  if (w.linie === 1 && w.ich && pauseVon(w.ich) === P.WARTUNG && !geht) return nimm(o, 'laedt');
  const paar = w.band ? paarHaltung(sim, w) : '', tag = w.ich ? tagHaltung(sim, w) : w.tat === 0 ? 'bueckt' : w.tat === 1 ? 'werkt' : w.tat === 3 ? 'kniet' : w.tat === 4 ? 'redet' : 'steht';
  if (paar && tag !== 'schlaeft' && tag !== 'isst') {
    o.mit = haltungMit(w); const spricht = w.sagt && w.sagt.bis > sim.takt;
    if (paar === 'reden') return nimm(o, geht ? 'geht' : spricht ? 'redet' : 'hoertZu'); if (paar === 'gestikulieren') return nimm(o, spricht ? 'gestikuliert' : 'streitet'); if (paar === 'umarmen') return nimm(o, 'umarmt'); if (paar === 'hand') return nimm(o, 'hand');
    if (paar === 'ruecken' && !geht) return nimm(o, 'ruecken'); if (paar === 'sitzen' && !geht && (tag === 'steht' || tag === 'sitzt' || tag === 'redet' || tag === 'schaut')) return nimm(o, w.alter % 400 < 200 ? 'sitzt' : 'sitztLang'); o.mit = 0;
  }
  if (geht) return nachts(o, w, st, nacht, unterwegs(o, w, v, sim, kind));
  if (tag === 'schlaeft') { const s = w.id % 5; return nimm(o, s < 2 ? 'schlaeft' : s < 4 ? 'schlaeftB' : 'schlaeftC'); }
  if (w.krank > 60 && tag !== 'isst') return nimm(o, w.id % 2 ? 'krank' : 'kraenkelt');
  const t = w.ich ? pauseVon(w.ich) : 0; let n = AUS_TAG[tag] || 'steht', g;
  if (t === P.HOBBY) { const e = AUS_INTERESSE[hobby(w)]; if (e) { n = e[0]; g = e[1]; } if (n === 'filmt' && st < 4) n = 'spaeht'; }
  else if (!t && w.tat >= 0 && w.ich) { const b = beruf(w, v), e = b && b[1] === w.tat && AUS_BERUF[b[0]]; if (e && tag === b[5]) { n = e[0]; g = e[1]; } else if (w.tat === 5 && v?.imKrieg) n = 'kaempft'; else if (w.tat === 2 && tag === 'liest') n = st < 1 ? 'werkt' : 'forscht'; }
  if (kind && (n === 'haemmert' || n === 'werkt' || n === 'traegt')) { n = 'traegtKorb'; g = undefined; } if (n === 'spielt' && w.id % 3 === 0) n = 'ball';
  if (n === 'sitzt' && st > 0) n = w.id % 3 === 0 ? 'sitzt' : w.id % 3 === 1 ? 'sitztHoch' : 'sitztLang'; if (n === 'liest' && st < 2) n = 'werkt'; if (n === 'wacht' && st > 3) g = nacht > 0.4 ? lampe(st) : LEER; if (n === 'bildschirm' && st < 5) n = 'schreibt';
  if (n === 'schreibt' && st < 2) n = 'werkt'; nimm(o, n, g); return nachts(o, w, st, nacht, o);
}
const lampe = (st) => (st < 4 ? FACKEL : st < 6 ? LATERNE : HANDLICHT), FACKEL = ['fackel', 'flamme'], LATERNE = ['laterne', 'docht'], HANDLICHT = ['handy', 'schirm'];
function nachts(o, w, st, nacht) { if (nacht > 0.45 && w.linie !== 1 && w.alter > 130 && streu(w.id, 7, 7) < 0.55 && NACHTS.has(o.pose.name) && (!o.g.length || o.pose.name === 'wacht')) { const hand = o.pose.name === 'hand'; if (!hand) nimm(o, 'licht', lampe(st)); } return o; }
// Unterwegs trägt man, was man zum Arbeiten braucht
function unterwegs(o, w, v, sim, kind) {
  if (w.linie === 1) return nimm(o, 'geht'); if (!kind && w.alter > max(760, w.maxAlter * 0.78)) return nimm(o, 'altGeht');
  if (w.beute || w.tat === 0 && w.id % 2 === 0) return nimm(o, 'traegtKorb'); if (w.tat === 1 && w.id % 3 === 0) return nimm(o, w.id % 2 ? 'traegt' : 'traegtSack'); if (w.tat === 5 && (v?.stufe || 0) < 4) return nimm(o, 'wacht'); return nimm(o, 'geht');
}
const hobby = (w) => { const k = w.ich[I.TUT] - 40; return k < 0 ? '' : INTERESSEN[w.ich[I.INT + k] % INTERESSEN.length][0]; };
export const ruhig = () => ({ ...KEINE });

// Im Haus ist niemand zu sehen. Die Simulation sagt es mit w.drin; ohne das Feld gilt: wer daheim schläft, isst oder bastelt, ist drinnen
export function imHaus(sim, w, v) {
  if (w.drin !== undefined) return w.drin > 0; if (!w.haus || !w.ich || w.volk < 0 || w.tempo > 0.05 || w.flieht || w.re) return false; const t = pauseVon(w.ich); if (t !== P.SCHLAF && t !== P.MAHL && t !== P.RUHE && t !== P.HOBBY) return false;
  const b = hausVon(w, v); return !!b && (b.x - w.x) ** 2 + (b.z - w.z) ** 2 < 1.7;
}

// ---------- Tiere ----------
// Wie stark liegt, senkt den Kopf, sitzt am Boden: [liegen, Kopf (1 ganz unten, negativ hoch), Regung]
const TIER = []; TIER[T.FRESSEN] = [0, 1, 1]; TIER[T.SCHLAF] = [1, 0.35, 0]; TIER[T.RUHE] = [1, -0.1, 0.3]; TIER[T.TRINKEN] = [0, 1.15, 0.6]; TIER[T.SONNE] = [1, 0.1, 0.1]; TIER[T.PUTZEN] = [0, 0.45, 2]; TIER[T.SPIEL] = [0, -0.1, 3]; TIER[T.BRUT] = [0.8, 0.2, 0.2]; TIER[T.RUFEN] = [0, -0.4, 1]; const FREI = [0, 0, 0.5];
export const tierLage = (w) => (w.ich && w.tempo < 0.05 ? TIER[w.ich[I.TUT]] || FREI : w.ich && w.ich[I.TUT] === T.FRESSEN && w.tempo < 0.16 ? TIER[T.FRESSEN] : FREI);
export const tierSchlaeft = (w) => !!w.ich && w.ich[I.TUT] === T.SCHLAF && w.tempo < 0.05;

// ---------- Detailstufe ----------
// hoch: Höhe der Figur auf dem Bildschirm in Bildpunkten, alt: bisherige Stufe (0 nah, 1 mittel, 2 fern), g: { nah, mittel } Grenzen. Mit Nachlauf, damit nichts flimmert
export function stufe(hoch, alt, g) { const a = alt === 0 ? 0.86 : 1.06, b = alt === 2 ? 1.06 : 0.9; return hoch > g.nah * a ? 0 : hoch > g.mittel * b ? 1 : 2; }

export { FREI };
