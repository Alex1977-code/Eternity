// Baupläne: Echsen, Saurier, Meerestiere und Vögel. Niemand wird fertig in die Welt gesetzt. Jeder Bauplan ist eine Lebensweise
// mit einem Ziel für die Gene. Ist sie frei, zieht der Nachwuchs lebender Ahnen dorthin, und es überlebt, wer besser hineinpasst.
// Überschreitet ein Kind die Schwelle, gründet es die neue Art; danach wächst sie Generation um Generation in ihre Gestalt.
// Alle benutzen dasselbe Instinkt-Netz wie das übrige Leben. Nur Gott kann fertige Saurier zurückholen.
import { klemme } from './zufall.js';
import { G } from './gene.js';
import { neuesWesen } from './leben.js';
import { saurierArten, neueArt, freierName } from './arten.js';
import { bewohnbar } from './leben.js';
import { schlaeft } from './tagesablauf.js';
import { streu } from './persoenlichkeit.js';
import { RICHTUNG } from './willetexte.js';
import { karte as hindernisse } from './wege.js';

const gen = (o) => Object.entries(o).map(([k, x]) => [G[k], x]), L = { ZELL: 0.6, LAND: 0.5, HIRN: 0.3, SINN: 0.6, HALS: 0.15, PANZER: 0.15, FLUG: 0.02 }, M = { ...L, LAND: 0.05 };
// max: so viele leben höchstens. kraft: wie schwer sie zu besiegen sind. wende: größte Drehung je Takt. raum: Höhe über dem Meer, von bis.
// jagt: Weite, aus der sie Beute angehen (schreckt: davor fliehen andere). satt: Takte bis zur nächsten Jagd. rest: so viele überstehen den Winter nach dem Einschlag.
// ziel: Gene der fertigen Art. ab, unter: Schwelle zum neuen Bauplan. ahnen: woraus er entsteht, ersatz: woraus notfalls
export const ARTEN = {
  trex: { name: 'Tyrannosaurus', gruppe: 'saurier', form: 3, max: 4, kraft: 3.6, tempo: 1.2, wende: 0.09, jagt: 11, schreckt: true, beute: 'gross', satt: 90, raum: [0.05, 11.5], ziel: gen({ ...L, MUSKEL: 0.75, SOZIAL: 0.1, GROESSE: 1, JAGD: 0.95 }), ab: gen({ JAGD: 0.55, GROESSE: 0.5 }), ahnen: ['echse'], von: 0.12, ruf: 'Der Boden zittert: der erste Tyrannosaurus. Seine Großmutter war noch eine Eidechse.' },
  raptor: { name: 'Velociraptor', gruppe: 'saurier', form: 3, max: 9, kraft: 1.5, tempo: 1.7, wende: 0.18, jagt: 7, schreckt: true, beute: 'gross', satt: 110, raum: [0.05, 11.5], ziel: gen({ ...L, MUSKEL: 0.85, SOZIAL: 0.85, GROESSE: 0.35, JAGD: 0.85, SINN: 0.75, HALS: 0.25, PANZER: 0.05, FLUG: 0.15 }), ab: gen({ JAGD: 0.5, MUSKEL: 0.6 }), ahnen: ['echse'], von: 0, ruf: 'Ein Rudel Velociraptoren jagt durch das Unterholz. Einer gibt immer die Richtung vor, die anderen wissen es besser.' },
  langhals: { name: 'Brachiosaurus', gruppe: 'saurier', form: 3, max: 7, kraft: 4.2, tempo: 0.5, wende: 0.05, raum: [-0.7, 11.5], ziel: gen({ ...L, MUSKEL: 0.5, SOZIAL: 0.7, GROESSE: 1, JAGD: 0, HALS: 0.97 }), ab: gen({ HALS: 0.42, GROESSE: 0.42 }), ahnen: ['echse'], von: 0.02, ruf: 'Die Hälse werden länger, die Bäume kahler: der erste Brachiosaurus.' },
  dreihorn: { name: 'Triceratops', gruppe: 'saurier', form: 3, max: 9, kraft: 3, tempo: 0.75, wende: 0.08, raum: [0.05, 11.5], ziel: gen({ ...L, MUSKEL: 0.6, SOZIAL: 0.85, GROESSE: 0.8, JAGD: 0.02, PANZER: 0.7 }), ab: gen({ PANZER: 0.4, SOZIAL: 0.5, GROESSE: 0.4 }), ahnen: ['echse'], von: 0.06, ruf: 'Triceratops-Herden ziehen über die Wiesen. Wer drängelt, merkt es.' },
  stachel: { name: 'Stegosaurus', gruppe: 'saurier', form: 3, max: 7, kraft: 2.6, tempo: 0.55, wende: 0.07, raum: [0.05, 11.5], ziel: gen({ ...L, MUSKEL: 0.45, SOZIAL: 0.45, GROESSE: 0.75, JAGD: 0, HIRN: 0.2, PANZER: 0.97 }), ab: gen({ PANZER: 0.5, GROESSE: 0.38 }), ahnen: ['echse'], von: 0, ruf: 'Ein Stegosaurus trägt seine Platten spazieren. Wozu sie gut sind, weiß er auch nicht.' },
  flug: { name: 'Pteranodon', gruppe: 'saurier', form: 3, max: 13, kraft: 1, tempo: 2.6, wende: 0.12, fliegt: true, jagt: 9, beute: 'fisch', satt: 420, raum: [-12, 18], ziel: gen({ ...L, MUSKEL: 0.8, SOZIAL: 0.6, GROESSE: 0.3, JAGD: 0.35, SINN: 0.75, HALS: 0.35, PANZER: 0.02, FLUG: 0.92 }), ab: gen({ FLUG: 0.45 }), ahnen: ['echse'], von: 0.04, ruf: 'Eine Echse ist vom Felsen gefallen und einfach nicht unten angekommen: der erste Flugsaurier.' },
  meer: { name: 'Plesiosaurus', gruppe: 'saurier', form: 3, max: 6, kraft: 2.4, tempo: 1.4, wende: 0.08, wasser: true, jagt: 9, schreckt: true, beute: 'fisch', satt: 380, raum: [-11, -1.3], ziel: gen({ ...M, MUSKEL: 0.7, SOZIAL: 0.3, GROESSE: 0.8, JAGD: 0.6, HALS: 0.88 }), ab: gen({ HALS: 0.35 }), unter: gen({ LAND: 0.38 }), ahnen: ['echse'], von: 0.02, ruf: 'Einige Echsen sind baden gegangen und nie zurückgekommen. Jetzt taucht im Meer ein langer Hals auf: Plesiosaurus.' },
  echse: { name: 'Urechse', gruppe: 'echse', form: 3, max: 10, kraft: 0.5, tempo: 0.6, wende: 0.22, raum: [0.05, 10], rest: 3, ziel: gen({ ...L, MUSKEL: 0.5, SOZIAL: 0.35, GROESSE: 0.28, JAGD: 0.2, PANZER: 0.22 }), ab: gen({ PANZER: 0.12, LAND: 0.42 }), ahnen: ['amphibie'], ruf: 'Schuppen statt Schleim: Die erste Echse sonnt sich auf einem Stein und bereut nichts.' },
  qualle: { name: 'Ohrenqualle', gruppe: 'meer', form: 1, max: 12, kraft: 0.2, tempo: 0.5, wende: 0.05, wasser: true, treibt: true, raum: [-9, -0.7], rest: 4, ziel: gen({ ZELL: 0.36, MUSKEL: 0.12, LAND: 0, HIRN: 0.02, SOZIAL: 0.5, GROESSE: 0.42, JAGD: 0.1, SINN: 0.15, HALS: 0, PANZER: 0, FLUG: 0 }), ab: gen({ GROESSE: 0.27 }), unter: gen({ LAND: 0.2 }), ahnen: ['vielzeller'], ruf: 'Die erste Qualle schwebt durch die Bucht. Kein Gehirn, keine Termine.' },
  krake: { name: 'Krake', gruppe: 'meer', form: 2, max: 6, kraft: 0.5, tempo: 0.9, wende: 0.12, wasser: true, raum: [-8, -0.8], rest: 3, ziel: gen({ ZELL: 0.5, MUSKEL: 0.6, LAND: 0.02, HIRN: 0.44, SOZIAL: 0.05, GROESSE: 0.4, JAGD: 0.3, SINN: 0.85, HALS: 0, PANZER: 0, FLUG: 0 }), ab: gen({ SINN: 0.42, HIRN: 0.16, GROESSE: 0.2 }), unter: gen({ LAND: 0.3 }), ahnen: ['vielzeller'], ersatz: ['fisch'], ruf: 'Acht Arme, drei Herzen und kein einziger Knochen: Der erste Krake versteckt sich sofort wieder.' },
  hai: { name: 'Riffhai', gruppe: 'meer', form: 2, max: 5, kraft: 1.8, tempo: 1.3, wende: 0.12, wasser: true, jagt: 9, schreckt: true, beute: 'fisch', satt: 320, raum: [-11, -1.1], rest: 3, ziel: gen({ ...M, MUSKEL: 0.85, HIRN: 0.25, SOZIAL: 0.1, GROESSE: 0.75, JAGD: 0.95, SINN: 0.85, HALS: 0.02, PANZER: 0.1 }), ab: gen({ JAGD: 0.5, GROESSE: 0.4 }), unter: gen({ LAND: 0.34 }), ahnen: ['fisch'], ruf: 'Ein Fisch hat beschlossen, die anderen Fische zu essen. Der erste Hai zieht seine Kreise.' },
  schildkroete: { name: 'Meeresschildkröte', gruppe: 'meer', form: 3, max: 6, kraft: 0.9, tempo: 0.36, wende: 0.06, wasser: true, raum: [-8, -0.8], rest: 3, ziel: gen({ ...L, LAND: 0.2, MUSKEL: 0.35, SOZIAL: 0.2, GROESSE: 0.5, JAGD: 0.02, HALS: 0.25, PANZER: 0.95 }), ab: gen({ PANZER: 0.45 }), unter: gen({ LAND: 0.4 }), ahnen: ['echse'], von: 0.08, ruf: 'Eine Echse zieht ihr Haus an und geht damit schwimmen. Die erste Meeresschildkröte hat es nicht eilig.' },
  wal: { name: 'Buckelwal', gruppe: 'meer', form: 3, max: 5, kraft: 3.8, tempo: 1.2, wende: 0.04, wasser: true, raum: [-11, -2], rest: 2, ziel: gen({ ...M, ZELL: 0.75, MUSKEL: 0.7, HIRN: 0.42, SOZIAL: 0.9, GROESSE: 1, JAGD: 0.1, HALS: 0, PANZER: 0.02 }), ab: gen({ GROESSE: 0.45 }), unter: gen({ LAND: 0.5 }), ahnen: ['saeuger'], ruf: 'Ein Pelztier hat genug vom Land und geht zurück ins Meer. Es wird dort sehr, sehr groß: der erste Wal.' },
  urvogel: { name: 'Archäopteryx', gruppe: 'vogel', form: 3, max: 8, kraft: 0.4, tempo: 1.9, wende: 0.12, fliegt: true, raum: [-3, 16], rest: 4, ziel: gen({ ...L, MUSKEL: 0.65, SOZIAL: 0.45, GROESSE: 0.15, JAGD: 0.4, SINN: 0.75, HALS: 0.2, PANZER: 0.02, FLUG: 0.62 }), ab: gen({ FLUG: 0.4 }), unter: gen({ GROESSE: 0.32 }), ahnen: ['raptor'], ersatz: ['echse'], von: 0.66, ruf: 'Ein kleiner Raptor flattert mit den Armen und hebt ab. Der erste Vogel ist davon selbst am meisten überrascht.' },
  moewe: { name: 'Silbermöwe', gruppe: 'vogel', form: 3, max: 14, kraft: 0.3, tempo: 2, wende: 0.12, fliegt: true, jagt: 9, beute: 'fisch', satt: 600, raum: [-7, 6], rest: 4, ziel: gen({ ...L, MUSKEL: 0.7, SOZIAL: 0.9, GROESSE: 0.15, JAGD: 0.3, SINN: 0.75, HALS: 0.2, PANZER: 0.02, FLUG: 0.9 }), ab: gen({ FLUG: 0.7, SOZIAL: 0.62 }), ahnen: ['urvogel'], ersatz: ['adler'], ruf: 'Aus den Urvögeln sind Möwen geworden. Sie schreien, obwohl ihnen noch niemand ein Fischbrötchen gezeigt hat.' },
  adler: { name: 'Steinadler', gruppe: 'vogel', form: 3, max: 5, kraft: 0.9, tempo: 2.3, wende: 0.12, fliegt: true, jagt: 12, beute: 'klein', satt: 520, raum: [-2, 18], rest: 3, ziel: gen({ ...L, MUSKEL: 0.85, SOZIAL: 0.08, GROESSE: 0.4, JAGD: 0.95, SINN: 0.97, HALS: 0.15, PANZER: 0.02, FLUG: 0.95 }), ab: gen({ FLUG: 0.7, JAGD: 0.6 }), ahnen: ['urvogel'], ersatz: ['moewe'], ruf: 'Ganz oben kreist der erste Adler und sieht jede Maus. Die Mäuse sehen ihn nicht.' },
};
// Die Ahnen der Säugetiere leben unauffällig neben den Sauriern. Sie sind kein fester Bauplan, nur eine Lebensweise.
const PELZ = { max: 10, ziel: gen({ ZELL: 0.6, MUSKEL: 0.5, LAND: 0.67, HIRN: 0.3, SOZIAL: 0.45, GROESSE: 0.18, JAGD: 0.1, SINN: 0.65, HALS: 0.03, PANZER: 0.02, FLUG: 0.02 }), ab: gen({ LAND: 0.6 }), ahnen: ['amphibie'], von: 0.1 };
export const nische = (k) => (k === 'pelz' ? PELZ : ARTEN[k]);
const BAUPLAN = ['einzeller', 'vielzeller', 'fisch', 'amphibie', 'saeuger'], bauplan = (w) => w.art || BAUPLAN[w.form], SCHLUESSEL = [...Object.keys(ARTEN), 'pelz'];

export const SAURIERZEIT = 1700;     // Takte bis zum Einschlag
export const saurierzeit = (sim) => !!sim.dino && !sim.dino.ende;
// Wer so groß ist, dass zwei nicht ineinander stehen dürfen, und wie viel Platz (Abstand der Mitten, halb) jeder braucht
export const GROSS = { trex: true, langhals: true, dreihorn: true, stachel: true, meer: true, wal: true };
export const umfang = (w) => (w.alter > 150 ? 1 : 0.5 + w.alter / 300) * (0.5 + 0.75 * w.gene[G.GROESSE]);
export const riese = (art) => !!art && (ARTEN[art].gruppe === 'saurier' || art === 'wal');
export const selten = (sim, o) => !!o.art && !riese(o.art) && sim.bestand[o.art] <= 2;      // Wer kaum noch da ist, den findet auch kein Jäger
export const lebensraum = (w, o) => { const [a, b] = ARTEN[w.art].raum; return o >= a && o <= b; };
const fremd = ([a, b], o) => (o < a ? a - o : o > b ? o - b : 0);      // um wie viele Meter eine Stelle aus dem Lebensraum fällt

// Wen ein Jäger angeht. Kleine Pelztiere bemerkt neben den Sauriern niemand.
export function istBeute(sim, A, o) {
  if (A.beute === 'fisch') return o.volk < 0 && (o.art ? o.art === 'krake' && sim.bestand.krake > 3 : o.form === 2 && sim.formen[2] > 25);      // Sind Fische selten, lohnt die Suche nicht
  if (A.beute === 'klein') return o.volk < 0 && !o.art && !o.zug && o.form >= 2 && o.form <= 4 && sim.formen[o.form] > 15 && o.gene[G.GROESSE] < 0.55;
  if (o.art) { const B = ARTEN[o.art]; return !B.fliegt && !B.wasser && o.art !== 'langhals'; }
  return o.form >= 3 && !(o.form === 4 && saurierzeit(sim)) || o.form === 2;
}

// Hat Gott eine Art erwählt (wille.js), verschiebt sich, was die Auslese von ihr will. Das bleibt so, auch wenn er nicht mehr hinsieht.
const WUNSCH = 0.45;
export function zielVon(sim, k) {
  const N = nische(k), ri = sim.arten.find((a) => a.saurier === k && !a.bis)?.wunsch; if (!ri || !RICHTUNG[ri]) return N.ziel; const l = N.ziel.map(([i, x]) => [i, x]);
  for (const [gen, s] of Object.entries(RICHTUNG[ri].gene)) { let q = l.find(([i]) => i === G[gen]); if (!q) l.push(q = [G[gen], 0.15]); q[1] = klemme(q[1] + s * WUNSCH, 0.02, gen === 'HIRN' ? Math.max(0.46, q[1]) : 1); }
  return l;
}
// Wie gern jagt es, verglichen mit seinem Bauplan? Wer sanfter geworden ist, sucht seltener Beute und jagt anderen weniger Angst ein.
export const jagdlust = (w, A) => { const q = A.ziel.find(([i]) => i === G.JAGD); return q && q[1] > 0 ? klemme(w.gene[G.JAGD] / (q[1] * 0.75)) : 1; };

// ---------- Gelände ----------
// Zwei Felder im Raster von 2: wie weit es bis zum nächsten Gewässer ist und wie weit bis zur eigentlichen Insel (Sandbänke zählen nicht). Nicht gespeichert, entsteht aus der Landschaft.
const KN = 100, KARTEN = new WeakMap(), platzK = (x, z) => klemme(((z + 100) / 2) | 0, 0, KN - 1) * KN + klemme(((x + 100) / 2) | 0, 0, KN - 1);
export function karte(sim) {
  const t = sim.welt, pegel = Math.round(Math.min(t.meer, sim.erwaermung * 1.7) * 5) / 5; let k = KARTEN.get(t); if (k && k.pegel === pegel && k.n === t.krater.length) return k;
  const m = KN * KN, nass = new Uint8Array(m), teil = new Int32Array(m).fill(-1), zahl = [], keller = new Int32Array(m); for (let j = 0; j < KN; j++) for (let i = 0; i < KN; i++) nass[j * KN + i] = t.h(i * 2 - 99, j * 2 - 99) < pegel + 0.05 ? 1 : 0;
  for (let s = 0; s < m; s++) if (teil[s] < 0) { const nr = zahl.length; let n = 0, e = 1; keller[0] = s; teil[s] = nr; while (n < e) { const c = keller[n++], x = c % KN; for (const q of [x ? c - 1 : -1, x < KN - 1 ? c + 1 : -1, c - KN, c + KN]) if (q >= 0 && q < m && teil[q] < 0 && nass[q] === nass[s]) { teil[q] = nr; keller[e++] = q; } } zahl.push(n); }
  const gr = [1, 1]; for (let c = 0; c < m; c++) gr[nass[c]] = Math.max(gr[nass[c]], zahl[teil[c]]);      // größtes Stück Land, größtes Gewässer
  const fern = (was, mindest) => {
    const f = new Float32Array(m); for (let c = 0; c < m; c++) f[c] = nass[c] === was && zahl[teil[c]] >= mindest ? 0 : 999;
    const D = 2.828, sieh = (c, q, d) => { if (f[q] + d < f[c]) f[c] = f[q] + d; };
    for (let c = 0; c < m; c++) { const x = c % KN; if (x) sieh(c, c - 1, 2); if (c >= KN) { sieh(c, c - KN, 2); if (x) sieh(c, c - KN - 1, D); if (x < KN - 1) sieh(c, c - KN + 1, D); } }
    for (let c = m - 1; c >= 0; c--) { const x = c % KN; if (x < KN - 1) sieh(c, c + 1, 2); if (c < m - KN) { sieh(c, c + KN, 2); if (x < KN - 1) sieh(c, c + KN + 1, D); if (x) sieh(c, c + KN - 1, D); } } return f;
  };
  k = { pegel, n: t.krater.length, nass, wasser: fern(1, Math.min(12, gr[1])), land: fern(0, gr[0] * 0.25) }; KARTEN.set(t, k); return k;
}
// Richtung, in der ein Feld am schnellsten kleiner wird, oder null
function hinab(f, x, z) { const c = platzK(x, z), i = c % KN, a = f[i ? c - 1 : c] - f[i < KN - 1 ? c + 1 : c], b = f[c >= KN ? c - KN : c] - f[c < KN * KN - KN ? c + KN : c]; return a || b ? Math.atan2(b, a) : null; }
export const aufDerInsel = (sim, x, z) => karte(sim).land[platzK(x, z)] === 0;
const LURCH_WEIT = 9;      // weiter weg vom Wasser trocknet die Haut
export function zumWasser(sim, w) {
  const f = karte(sim).wasser, d = f[platzK(w.x, w.z)]; if (w.form === 3 ? d <= LURCH_WEIT : d === 0) { if (w.form === 3) return null; const t = sim.welt; return Math.atan2(t.h(w.x, w.z - 1) - t.h(w.x, w.z + 1), t.h(w.x - 1, w.z) - t.h(w.x + 1, w.z)); } return hinab(f, w.x, w.z);
}
export const zurInsel = (sim, w) => hinab(karte(sim).land, w.x, w.z);
export const trocknet = (sim, w) => karte(sim).wasser[platzK(w.x, w.z)] > 0;      // hier ist kein richtiges Gewässer mehr
// Die nächste Stelle im Wasser, an der ein Junges leben kann. Weiter als ein paar Schritte trägt niemand seinen Laich.
export function imWasserBei(sim, w, kind) { for (const s of [0, 1.5, 3, 5, 8]) for (let i = 0; i < 8; i++) { const x = w.x + Math.cos(i * 0.7854) * s, z = w.z + Math.sin(i * 0.7854) * s; if (sim.welt.drin(x, z) && bewohnbar(sim, kind, sim.welt.h(x, z))) return [x, z]; } return null; }
const landgaenger = (A) => !A.wasser && !A.fliegt;

// ---------- Zählen und Grenzen ----------
// fern: wie weit der am schlechtesten Angepasste eines Bauplans noch von der fertigen Gestalt entfernt ist
export function zaehleArten(sim) {
  const b = sim.bestand, z = sim.zuege, f = sim.fern, ziele = {}; for (const k of SCHLUESSEL) b[k] = z[k] = f[k] = 0;
  for (const l of [sim.wesen, sim.geboren]) for (const w of l) if (!w.tot && w.volk < 0) { if (w.zug) z[w.zug]++; else if (w.art) { b[w.art]++; f[w.art] = Math.max(f[w.art], abstandZiel(w.gene, ziele[w.art] ||= zielVon(sim, w.art))); } }
  sim.erwaehlt = {}; for (const a of sim.arten) if (a.wunsch && !a.bis) sim.erwaehlt[a.saurier] = true; return b;
}
// Eine Art, die Gott sanfter haben will, geht nur noch manchmal auf Jagd: je sanfter ihre Gene, desto seltener. Entschieden wird alle 200 Takte neu, ohne den Zufall der Welt.
export const jagdzeit = (sim, w, A) => { const l = jagdlust(w, A); return l >= 1 || streu(w.id, sim.takt / 200 | 0, 77) < l * l * 0.6; };
function grenze(sim, k) {
  const A = ARTEN[k], b = sim.bestand; if (!A) return PELZ.max;
  if (sim.ort !== null) return A.gruppe === 'saurier' ? A.max * 0.6 : Math.max(4, Math.ceil(A.max * 0.5));
  if (A.gruppe === 'saurier') return saurierzeit(sim) ? A.max : sim.dino && !sim.dino.pelz ? 0 : A.max * 0.6;      // Zurückgeholte vermehren sich sparsam
  if (k === 'echse') return saurierzeit(sim) ? A.max : 5;
  if (k === 'urvogel') return b.moewe >= 5 && b.adler >= 3 ? 0 : A.max;      // Die Nachfahren machen es besser
  return A.max;
}
// Ist die Nische voll, verdrängt ein besser angepasstes Junges den, der am wenigsten hineinpasst. So kommt die Auslese auch bei wenigen Tieren voran.
const ZUG_VOLL = 8, UNFERTIG = 0.06;
function verdraenge(sim, kind, ziel, passt) {
  let o = null, od = abstandZiel(kind.gene, ziel) + 0.01; for (const w of sim.wesen) if (!w.tot && passt(w)) { const d = abstandZiel(w.gene, ziel); if (d > od) { od = d; o = w; } }
  sim.stirb(o || kind, 'verdraengt');
}
// Wie wahrscheinlich ein Tier mit festem Platz in der Natur in diesem Takt Nachwuchs bekommt: viel, solange Platz ist
export function nachwuchs(sim, w) {
  const k = w.zug || w.art, g = w.gene, dunkel = 1 - 0.7 * Math.min(1, sim.dunkel || 0); if (w.alter < 34 + g[G.GROESSE] * 26 || w.krank) return 0;
  if (w.zug) { if (k !== 'pelz') return sim.bestand[k] >= grenze(sim, k) / 2 || ARTEN[k].gruppe === 'saurier' && !saurierzeit(sim) ? 0 : sim.zuege[k] < ZUG_VOLL ? 0.05 : 0.02; return (sim.zuege.pelz < PELZ.max ? 0.05 : 0.005) * dunkel; }
  const m = grenze(sim, k), n = sim.bestand[k]; if (!m || n > m) return 0;
  return Math.max(0.05 * (1 - n / m), sim.fern[k] > UNFERTIG ? 0.012 : 0) * klemme(w.e, 0.4, 1) * (ARTEN[k].rest && n <= ARTEN[k].rest ? 1 : dunkel) * (sim.fruchtbar ? 1.5 : 1);
}

// ---------- Freie Nischen ----------
function offen(sim, k) {
  const N = nische(k), alt = sim.dino ? (sim.takt - sim.dino.von) / SAURIERZEIT : -1, b = sim.bestand, d = sim.dino;
  if (b[k] || sim.zuege[k] >= 3) return false;
  if (k === 'pelz') return (d ? alt >= N.von : sim.hoechstes >= 4) && !sim.formen[4] && !sim.formen[5] && !sim.formen[6];
  if (N.gruppe === 'saurier') return saurierzeit(sim) && alt >= N.von;
  if (k === 'qualle') return sim.hoechstes >= 1;
  if (k === 'krake') return sim.hoechstes >= 1 && sim.sauerstoff > 0.3;
  if (k === 'hai') return sim.hoechstes >= 2 && sim.formen[2] > 14;
  if (k === 'echse') return sim.hoechstes >= 3;
  if (k === 'schildkroete') return d ? alt >= N.von : sim.hoechstes >= 4;
  if (k === 'urvogel') return (d ? alt >= N.von : sim.hoechstes >= 4) && !b.moewe && !b.adler;
  const spaet = sim.hoechstes >= 4 ? sim.takt - (d?.pelzAb ?? -1e9) : -1;      // Möwen, Adler und Wale gehören in die Säugetierzeit
  return spaet > (k === 'moewe' ? 150 : k === 'adler' ? 300 : 450) && (k !== 'wal' || sim.formen[4] > 25);
}
// Wohin zieht es ein Neugeborenes? Meist bleibt es, was seine Eltern sind. Ist eine Lebensweise frei, versucht es manches damit.
export function wohin(sim, eltern) {
  if (sim.ort !== null || !sim.frei?.length || eltern.volk >= 0) return undefined;
  const b = bauplan(eltern); let wahl, best = 3;
  for (const k of sim.frei) { const N = nische(k), z = sim.zuege[k]; if (z < best && (N.ahnen.includes(b) || N.ersatz?.includes(b) && !saurierzeit(sim) && !N.ahnen.some((a) => sim.bestand[a]))) { best = z; wahl = k; } }
  if (!wahl || !sim.z.chance(0.6)) return undefined;
  if (nische(wahl).wasser && (eltern.form < 3 ? sim.welt.h(eltern.x, eltern.z) > sim.welt.meer - 0.8 : wegInsMeer(sim, nische(wahl), eltern.x, eltern.z) === null)) return undefined;
  if (wahl !== 'pelz' && landgaenger(nische(wahl)) && !aufDerInsel(sim, eltern.x, eltern.z)) return undefined;      // Auf einer Sandbank im Meer beginnt keine Landart
  return wahl;
}
// Entfernung der Gene vom Ziel der Lebensweise: danach richtet sich, welches von mehreren Jungen durchkommt
export function abstandZiel(gene, ziel) { let s = 0; for (const [i, x] of ziel) { const d = gene[i] - x; s += d * d; } return s; }
const reif = (g, N) => N.ab.every(([i, x]) => g[i] >= x) && (!N.unter || N.unter.every(([i, x]) => g[i] <= x));

// Ein Neugeborenes bekommt seinen Platz im Stammbaum
export function ordneEin(sim, kind, eltern, zug) {
  if (zug) {
    const N = nische(zug); let neu = reif(kind.gene, N);
    // Ins Meer geht nur, wer schon am Ufer lebt. Wer in einem Tal ohne Weg zum Wasser geboren wird, gibt auf und bleibt, was seine Eltern sind
    if (neu && N.wasser) { if (wegInsMeer(sim, N, kind.x, kind.z) === null) return ordneEin(sim, kind, eltern); neu = sim.welt.h(kind.x, kind.z) < sim.welt.meer + 1; }
    if (neu && zug !== 'pelz' && landgaenger(N) && !aufDerInsel(sim, kind.x, kind.z)) return ordneEin(sim, kind, eltern);
    if (zug === 'pelz') { if (neu && eltern.form < 4) { let a = sim.arten.find((q) => q.pelz && !q.bis); if (!a) { const m = sim.arten.some((q) => q.id === eltern.sippe) ? eltern.sippe : null; a = neueArt(sim, kind.gene, 4, m, 1, { pelz: true, mutterForm: eltern.form }); sim.schreibe(`Zwischen den Füßen der Riesen huscht etwas Kleines mit Fell: ${a.name}. Niemand beachtet es. Ein Fehler.`, 'art'); } kind.sippe = a.id; } kind.form = neu || eltern.form === 4 ? 4 : 3; if (!sim.dino?.pelz || !neu) { kind.zug = zug; if (++sim.zuege.pelz > PELZ.max) verdraenge(sim, kind, PELZ.ziel, (w) => w.zug === 'pelz'); } return; }
    if (!neu) { kind.zug = zug; kind.art = eltern.art; kind.form = eltern.form; if (++sim.zuege[zug] > ZUG_VOLL) verdraenge(sim, kind, N.ziel, (w) => w.zug === zug); }
    else {
      kind.art = zug; let a = sim.arten.find((q) => q.saurier === zug && !q.bis);
      if (!a) { const erst = !sim.arten.some((q) => q.saurier === zug), m = sim.arten.some((q) => q.id === eltern.sippe) ? eltern.sippe : null; a = neueArt(sim, kind.gene, N.form, m, 1, { saurier: zug, gruppe: N.gruppe, mutterForm: eltern.form, name: erst ? N.name : freierName(sim, N.name) }); sim.schreibe(erst ? N.ruf : `Die Natur versucht es noch einmal: ${a.name}.`, erst ? 'volk' : 'art'); }
      kind.sippe = a.id;
    }
  } else if (eltern.art) kind.art = eltern.art;
  if (kind.art && !kind.zug) { kind.form = ARTEN[kind.art].form; if (++sim.bestand[kind.art] > grenze(sim, kind.art)) verdraenge(sim, kind, zielVon(sim, kind.art), (w) => w.art === kind.art && !w.zug); }
  // Kleine leben schnell, Große lange
  if (kind.art) kind.maxAlter = (240 + 760 * kind.gene[G.GROESSE]) * sim.z.bereich(0.8, 1.2);
}

// ---------- Bewegung ----------
const STELLEN = [0.7, 1.4, 2.2, 3];
// Auf dem großen Zug (Wille: tierzug) fliegen Vögel auch über Berge, in denen sie sonst nichts zu suchen haben
const FREI = [-60, 60]; export const raum = (sim, A) => (sim.zugzeit && A.fliegt ? FREI : A.raum);
const platzDa = (sim, A, x, z) => sim.welt.drin(x, z) && fremd(raum(sim, A), sim.welt.h(x, z) - sim.welt.meer) === 0 && !(landgaenger(A) && hindernisse(sim).bei(x, z, 0.3));      // vorausschauen: auch Häuser und Felsen
// Vorausschauen statt anstoßen: Ist der Weg zu Ende, dreht sich das Tier in eine Richtung weg, bis es wieder frei ist
export function weiche(sim, w, A, dr, tempo) {
  const W = A.wende, hier = fremd(raum(sim, A), sim.welt.h(w.x, w.z) - sim.welt.meer);
  // Landtiere, die es ins Meer oder auf eine Sandbank verschlagen hat, schwimmen zur Insel zurück
  if (landgaenger(A)) { const k = karte(sim), c = platzK(w.x, w.z), d = k.land[c]; if (d > 0 && d < 900 && (d > 5 || hier > 0.25 || !k.nass[c])) { const a = hinab(k.land, w.x, w.z); if (a !== null) { w.aus = 0; return klemme(Math.atan2(Math.sin(a - w.r), Math.cos(a - w.r)), -W, W); } } }
  if (hier > 0.25) {
    // Außerhalb des Lebensraums, etwa frisch geschlüpft am Strand oder bei Flut: dorthin, wo es besser wird
    let best = hier - 0.02, zu = null; if (A.wasser) { const a = wegInsMeer(sim, A, w.x, w.z); if (a !== null) zu = (((a - w.r) % 6.28319) + 6.28319) % 6.28319; }
    if (zu === null) for (const s of [2, 5, 11, 22, 40]) { for (let i = 0; i < 8; i++) { const a = w.r + i * 0.7854, x = w.x + Math.cos(a) * s, z = w.z + Math.sin(a) * s; if (!sim.welt.drin(x, z)) continue; const f = fremd(A.raum, sim.welt.h(x, z) - sim.welt.meer); if (f < best) { best = f; zu = i * 0.7854; } } if (zu !== null) break; }
    if (zu !== null) { w.aus = 0; return Math.abs(zu - Math.PI) < 0.1 ? W : klemme(zu > Math.PI ? zu - 6.28319 : zu, -W, W); }
  }
  const s = klemme(tempo * 1.7 / W, 1.2, 9), frei = platzDa(sim, A, w.x + Math.cos(w.r) * s, w.z + Math.sin(w.r) * s);
  if (frei) { if (!w.aus) return dr; w.aus -= Math.sign(w.aus); return w.aus ? Math.sign(w.aus) * W : dr; }
  if (!w.aus) {
    w.aus = w.dr < 0 ? -1 : w.dr > 0 ? 1 : w.id % 2 ? 1 : -1;
    for (const q of STELLEN) { const l = platzDa(sim, A, w.x + Math.cos(w.r - q) * s, w.z + Math.sin(w.r - q) * s), r = platzDa(sim, A, w.x + Math.cos(w.r + q) * s, w.z + Math.sin(w.r + q) * s); if (l !== r) { w.aus = r ? 1 : -1; break; } if (l) break; }
  }
  w.aus = Math.sign(w.aus) * 4; return Math.sign(w.aus) * W;
}
// Der kürzeste Weg ins tiefe Wasser, der nicht über einen Hügel führt: Richtung oder null
function wegInsMeer(sim, A, x, z) {
  const t = sim.welt, h0 = t.h(x, z) + 0.35; let best = null, bd = 46; for (let i = 0; i < 16; i++) { const a = i * 0.3927, c = Math.cos(a), s = Math.sin(a); for (let d = 2; d < bd; d += 2) { const h = t.h(x + c * d, z + s * d); if (h > h0) break; if (fremd(A.raum, h - t.meer) === 0) { bd = d; best = a; break; } } } return best;
}
export function suchKueste(sim, w) { const a = wegInsMeer(sim, nische(w.zug), w.x, w.z); if (a !== null) { w.zx = w.x + Math.cos(a) * 25; w.zz = w.z + Math.sin(a) * 25; } else { w.zx = w.x + sim.welt.h(w.x - 2, w.z) - sim.welt.h(w.x + 2, w.z); w.zz = w.z + sim.welt.h(w.x, w.z - 2) - sim.welt.h(w.x, w.z + 2); } }
// Ein Schritt darf ein wenig über den Rand hinaus (waten, flaches Wasser), aber nicht weiter hinaus, wenn man schon draußen ist. Wer feststeckt (fest), überwindet nach und nach auch eine kleine Schwelle.
export function darfHin(sim, w, A, x, z) {
  if (!sim.welt.drin(x, z)) return false; const f = fremd(raum(sim, A), sim.welt.h(x, z) - sim.welt.meer);
  const hier = fremd(A.raum, sim.welt.h(w.x, w.z) - sim.welt.meer); if (f < 0.45 || f <= hier + 1e-4 + w.fest * 0.05) return true;
  if (hier < 0.25 || !landgaenger(A)) return false; const k = karte(sim).land, d = k[platzK(w.x, w.z)]; return d > 0 && k[platzK(x, z)] <= d;      // wer schon schwimmt, darf auch durch tiefes Wasser, solange es der Insel näher kommt
}
// Was ein Tier tut, wenn nichts Besonderes ist: Flieger ziehen weite Kreise, Quallen treiben mit der Strömung, die anderen schlendern
export function schlendere(sim, w, A) {
  const t = sim.takt, W = A.wende;
  if (A.fliegt) return (w.id % 2 ? 1 : -1) * W * (0.3 + 0.22 * Math.sin(t * 0.009 + w.id * 1.7));
  if (A.treibt) { const a = Math.sin(w.x * 0.045 + t * 0.0016) * 1.9 + Math.cos(w.z * 0.05 - t * 0.0011) * 1.9 - w.r; return klemme(Math.atan2(Math.sin(a), Math.cos(a)) * 0.2, -W, W); }
  return W * 0.35 * Math.sin(t * 0.013 * (1 + (w.id % 5) * 0.17) + w.id * 2.4);
}

// ---------- Alle 10 Takte: Nischen, Blüte und Ende ----------
export function saurierTakt(sim) {
  const b = zaehleArten(sim), d = sim.dino;
  sim.raeuber = []; for (const w of sim.wesen) { const A = w.art && !w.tot && ARTEN[w.art]; if (A && A.schreckt && !schlaeft(w)) sim.raeuber.push({ x: w.x, z: w.z, r: A.jagt * (0.3 + 0.7 * jagdlust(w, A)), id: w.id, nass: !!A.wasser }); }
  if (sim.ort !== null) return; saurierArten(sim, ARTEN);
  for (const q of sim.goettlich?.auslese || []) if (q.art) { const a = sim.arten.find((o) => o.saurier === q.art && !o.bis); if (a) a.wunsch = q.ri; }
  sim.frei = SCHLUESSEL.filter((k) => offen(sim, k));
  if (!d) { if (sim.hoechstes === 3 && b.echse >= 4) { sim.dino = { von: sim.takt, ende: 0 }; sim.schreibe('Aus Echsen werden Riesen. Die Zeit der Dinosaurier beginnt.', 'zeit'); sim.signal('saurierzeit', 0, 0); } return; }
  // Ist vor dem Einschlag alles ausgestorben, was Saurier werden könnte, beginnt die Saurierzeit mit den nächsten Echsen von vorn
  if (!d.ende && !b.echse && SCHLUESSEL.every((k) => k !== 'echse' && ARTEN[k]?.gruppe !== 'saurier' || !b[k] && !sim.zuege[k])) { sim.dino = null; return; }
  if (sim.hoechstes === 4) d.saeugerAb ??= sim.takt;
  if (!d.ende) {
    // Der Einschlag wartet kurz, bis Vögel und Pelztiere da sind, aber nicht ewig
    const alt = (sim.takt - d.von) / SAURIERZEIT, fertig = b.urvogel >= 4 && sim.formen[4] >= 4 && SCHLUESSEL.every((k) => k === 'pelz' || nische(k).von === undefined || b[k]);
    if (alt >= (fertig ? 1 : 1.5) && !sim.effekte.some((e) => e.typ === 'meteor')) sim.unwetter('meteor', 190, -150);
    if (sim.effekte.some((e) => e.typ === 'impaktwinter')) { d.ende = sim.takt; sim.schreibe('Der große Einschlag. Staub verhüllt die Sonne, und die Riesen finden kein Futter mehr.', 'zorn'); }
    return;
  }
  if (sim.takt - d.ende > 520 && !d.pelz) {
    d.pelz = true; d.pelzAb = sim.takt; for (const w of sim.wesen) if (!w.tot && (w.art && ARTEN[w.art].gruppe === 'saurier' || w.zug && w.zug !== 'pelz' && ARTEN[w.zug].gruppe === 'saurier')) sim.stirb(w, 'hunger');
    sim.schreibe(sim.formen[4] ? 'Die Dinosaurier sind ausgestorben. Aus Erdhöhlen kriechen kleine Pelztiere und blinzeln ins Licht.' : 'Die Dinosaurier sind ausgestorben. Auf der Insel ist es sehr still.', 'zeit');
  }
}

// ---------- Gott holt sie zurück ----------
export function werde(sim, w, art) {
  const A = ARTEN[art], r = sim.z; w.art = art; w.form = A.form; w.zug = undefined; for (const [i, x] of A.ziel) w.gene[i] = klemme(x + r.normal() * 0.04);
  w.maxAlter = r.bereich(650, 1100); w.e = Math.max(w.e, 1); return w;
}
function platz(sim, art, x = 0, z = 0, weit = 62) {
  const r = sim.z, w = { art }; for (let i = 0; i < 60; i++) { const a = r.bereich(0, 6.283), d = weit * Math.sqrt(r.zahl()), px = x + Math.cos(a) * d, pz = z + Math.sin(a) * d; if (sim.welt.drin(px, pz) && Math.abs(px) < 98 && Math.abs(pz) < 98 && lebensraum(w, sim.welt.h(px, pz) - sim.welt.meer)) return { x: px, z: pz }; } return null;
}
export function erwecke(sim, x, z) {
  const b = zaehleArten(sim); let n = 0;
  for (const [art, zahl] of [['dreihorn', 3], ['langhals', 2], ['stachel', 2], ['raptor', 3], ['trex', 1], ['flug', 5], ['meer', 2]]) for (let i = 0; i < zahl; i++) { if (b[art] >= ARTEN[art].max) break; const p = platz(sim, art, x, z, art === 'meer' ? 80 : 16) || (art === 'meer' ? null : platz(sim, art)); if (!p) continue; const w = neuesWesen(sim, p.x, p.z); w.alter = 200; werde(sim, w, art); sim.wesen.push(w); b[art]++; n++; }
  return n;
}
