// Wie sieht dieser Mensch aus? Körperbau, Haut, Haar, Kleidung und Hut aus Anlagen, Alter, Beruf, Zeit, Wohlstand und Geschmack.
// Reine Rechnung ohne Three.js und ohne Zufall: derselbe Mensch sieht immer gleich aus. Neu bestimmt wird nur, wenn sich sein Leben ändert.
import { G } from '../sim/gene.js';
import { I, streu, weiblich } from '../sim/persoenlichkeit.js';
import { beruf } from '../sim/tagesablauf.js';

const klemm = (x, a = 0, b = 1) => (x < a ? a : x > b ? b : x), lin = (c) => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4);
// Farben in linearem Licht, wie der Shader rechnet
const hex = (h) => [1, 3, 5].map((i) => lin(parseInt(h.slice(i, i + 2), 16) / 255));
const hsl = (h, s, l) => { const f = (n) => { const k = (n + h * 12) % 12; return lin(l - s * Math.min(l, 1 - l) * Math.max(-1, Math.min(k - 3, 9 - k, 1))); }; return [f(0), f(8), f(4)]; };
const misch = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t], mal = (a, f) => [a[0] * f, a[1] * f, a[2] * f];
// Drei Farbwerte in einer Zahl, mit Wurzel gespeichert, damit dunkle Töne genau bleiben
export const packe = (c) => Math.round(Math.sqrt(klemm(c[0])) * 255) * 65536 + Math.round(Math.sqrt(klemm(c[1])) * 255) * 256 + Math.round(Math.sqrt(klemm(c[2])) * 255);

const HAUT = ['#ecd2bd', '#dfb898', '#cc9f7d', '#b78765', '#9f7153', '#835b45', '#644332', '#452e23'].map((f) => mal(hex(f), 1)),      // von hell bis dunkel und bewusst blass: Tonwertkurve und Farbsättigung des Bildes (bildwerk.js, Film) machen daraus kräftige Hauttöne, aus satten Farben würde Orange
  HAAR = { schwarz: '#15100d', dunkel: '#2b1b12', braun: '#4a2d1a', kastanie: '#6a3a1c', blond: '#b68a4c', hell: '#d3b070', rot: '#9c4318' }, GRAU = hex('#b9b4ac'), WEISS = hex('#e9e6df');
for (const k in HAAR) HAAR[k] = hex(HAAR[k]);
const FELLE = ['#6b4a2e', '#8a6238', '#4e3826', '#9c7a4e', '#5c4a3a', '#7a4a2a'].map(hex);
// Pflanzenfarben der frühen Zeit, Stoffe der Industrie, alles Mögliche in der Moderne
const ERDE = ['#cdbf9f', '#b49a6a', '#8a5a36', '#a8683c', '#6f7a48', '#7d6e58', '#d8cdb4', '#94452e', '#5a6a72', '#a88a3c', '#6a4a5a', '#3f5a6a'].map(hex), REICH = ['#7a2440', '#2c4a86', '#c9a13c', '#efe9dc', '#4a2a66', '#1f6a5a'].map(hex), ARM = ['#8a7a60', '#6e604c', '#9a8a6c', '#5c5040', '#7c6a54'].map(hex);
const TUCH = ['#3a3f48', '#4a3a30', '#2c3a4e', '#5a2e2a', '#2f4636', '#7a6a50', '#8a8478', '#1f2226', '#6a4a3a', '#54586a'].map(hex), BUNT = ['#c9c3b6', '#2b3444', '#6e7f8f', '#a83b2e', '#3f6a44', '#d0a84b', '#4a4a4f', '#e6e3dc', '#4f7fa8', '#8a4a70', '#1f2226', '#c4662f', '#7fb0a0', '#d98a9a', '#5b4a8a', '#e0c84a'].map(hex), KUENFTIG = ['#dfe4e8', '#aab4bd', '#39424c', '#cfd9d2', '#e6dccb', '#5a6876', '#22282f', '#b8c8d8'].map(hex);
const JEANS = ['#2f4a6e', '#22304a', '#4a5a74', '#3a3a40', '#6a5a44', '#8a8270', '#1d2026', '#54402f'].map(hex), HOSEN = ['#5a4630', '#4a4a44', '#6e5c40', '#3a3028', '#7a6a4c', '#3f4a3a'].map(hex), DUNKELBLAU = hex('#1f2c48'), SCHWARZ = hex('#17171a'), LEDER = hex('#4a3524'), FEUERROT = hex('#b02a1c'), WARNUNG = hex('#e8761c'), GELB = hex('#e8b51c'), BLAUMANN = hex('#34567c');

// Kleiderschrank je Stufe: [Tracht, Gewicht, neigt zu (0 schmal, 1 breit gebaut, 0.5 egal)]
const SCHRANK = [
  [['fell', 1, 0.5]], [['kittel', 0.6, 0.5], ['gewand', 0.22, 0.3], ['rock', 0.18, 0]], [['kittel', 0.42, 0.7], ['gewand', 0.4, 0.3], ['rock', 0.12, 0], ['hemd', 0.1, 1]], [['hemd', 0.45, 1], ['rock', 0.35, 0], ['gewand', 0.14, 0.4], ['kittel', 0.1, 0.5]],
  [['jacke', 0.35, 1], ['rock', 0.28, 0], ['hemd', 0.2, 1], ['mantel', 0.2, 0.5]], [['pulli', 0.28, 0.5], ['shirt', 0.28, 0.6], ['bluse', 0.18, 0], ['jacke', 0.14, 0.9], ['mantel', 0.12, 0.4]], [['anzug', 0.35, 0.5], ['pulli', 0.2, 0.5], ['shirt', 0.2, 0.6], ['bluse', 0.1, 0], ['jacke', 0.1, 0.9], ['mantel', 0.05, 0.4]], [['anzug', 0.62, 0.5], ['gewand', 0.16, 0.3], ['mantel', 0.12, 0.5], ['shirt', 0.1, 0.5]],
];
// Arbeitskleidung: s = ab Stufe, t = Tracht, o = Oberteil, h = Hose, hut. Wo etwas fehlt, entscheidet der Geschmack
const DIENST = {
  Tempeldienst: { t: 'gewand', o: WEISS }, Ahnenkult: {}, Nachtgebet: { t: 'gewand', o: mal(LEDER, 1.1) }, Glockendienst: { t: 'gewand', o: mal(LEDER, 1.4) }, Seelsorge: { t: 'jacke', o: SCHWARZ }, Schmiede: { t: 'hemd', o: LEDER, h: mal(LEDER, 0.6), hut: 'stirnband' }, Bäckerei: { o: WEISS, hut: 'haube' }, Müllerei: { o: mal(WEISS, 0.8), hut: 'muetze' },
  Krankenpflege: { o: WEISS, hut: 'haube' }, Geburtshilfe: { hut: 'kopftuch' }, 'Klinik im Nachtdienst': { t: 'shirt', o: hex('#7fb8b0'), h: hex('#7fb8b0') }, Rettungsdienst: { t: 'jacke', o: WARNUNG, h: DUNKELBLAU }, Feuerwehr: { t: 'mantel', o: FEUERROT, h: SCHWARZ, hut: 'schutzhelm', hf: FEUERROT }, Baustelle: { t: 'shirt', o: WARNUNG, hut: 'schutzhelm', hf: GELB }, Robotermontage: { hut: 'schutzhelm', hf: WEISS },
  Fabrik: { t: 'hemd', o: BLAUMANN, h: BLAUMANN, hut: 'schirmmuetze', hf: BLAUMANN }, 'Nachtschicht in der Fabrik': { t: 'hemd', o: BLAUMANN, h: BLAUMANN }, Werft: { hut: 'muetze' }, Labor: { t: 'mantel', o: WEISS }, Erfinderwerkstatt: { t: 'mantel', o: mal(LEDER, 1.6) }, Post: { t: 'jacke', o: DUNKELBLAU, h: DUNKELBLAU, hut: 'schirmmuetze', hf: DUNKELBLAU },
  Wachdienst: { o: DUNKELBLAU, h: DUNKELBLAU, hut: 'wache' }, Nachtwache: { hut: 'wache' }, Raumfahrtzentrum: { t: 'jacke', o: WEISS }, Rathaus: { hut: 'amt' }, Regieren: {}, Schule: { hut: 'amt' }, Schreibstube: { t: 'gewand' }, Sternwarte: { t: 'mantel', hut: 'filzhut' }, Wirtshaus: { o: WEISS }, Seefahrt: { muster: 1, o: WEISS, h: DUNKELBLAU, hut: 'muetze' },
  Feldarbeit: { hut: 'strohhut' }, Viehhaltung: { hut: 'strohhut' }, Obstgarten: { hut: 'strohhut' }, Sammeln: { hut: 'sonne' }, Fischfang: { hut: 'strohhut' }, Landtechnik: { o: BLAUMANN, h: BLAUMANN, hut: 'schirmmuetze' }, Waldhut: { o: hex('#3f5230'), hut: 'filzhut', hf: hex('#3f5230') }, Jagd: { o: mal(LEDER, 1.3), hut: 'stirnband' },
};
const FRISUR_S = ['kurz', 'kurz', 'wirr', 'locken', 'kamm', 'zopf', 'wolke'], FRISUR_L = ['lang', 'zopf', 'dutt', 'zoepfe', 'locken', 'wolke', 'lang', 'kurz'];

const wahl = (l, u) => l[Math.min(l.length - 1, Math.floor(u * l.length))];
export const volksfarbe = (v) => hsl(v.farbe === 0.03 ? 0.985 : v.farbe, 0.72, 0.4);
// Woran man merkt, dass jemand sich umzieht. Alter zählt in Zehnteln, damit Haare nach und nach grau werden
export function schluessel(w, v) { const b = w.volk >= 0 && w.ich ? beruf(w, v) : null; return `${v ? v.id : -1}.${v ? v.stufe || 0 : 0}.${v && v.wissen < 60 ? 1 : 0}.${b ? b[0] : ''}.${Math.min(12, Math.floor(w.alter / Math.max(1, w.maxAlter) * 10))}.${w.alter < 130 ? 1 : 0}.${w.linie}.${w.char ? w.char.rolle || 1 : 0}`; }

// Füllt o: tracht, haar, bart, hut (Namen oder ''), oben/haarf/hutf (lineares RGB), hose/akz/haut/haarp (gepackt), breit, tief, hoch, bauch, schulter, muster, krumm (Alter), kopf, gesicht, zug1, zug2
export function kleide(w, v, o = {}) {
  const u = (k) => streu(w.id, k, 90), st = v ? v.stufe || 0 : 0, b = v && w.ich ? beruf(w, v) : null, g = w.gene, ich = w.ich, z = (i) => (ich ? ich[i] / 100 : 0.5), alt = klemm((w.alter / Math.max(1, w.maxAlter) - 0.55) / 0.35), kind = w.alter < 130, VF = v ? volksfarbe(v) : hex('#8a6a4a'), arm = ((w.id * 13) % 100) / 100, reich = klemm((0.35 - arm) / 0.35), notig = klemm((arm - 0.7) / 0.3) * (st > 0 ? 1 : 0);
  const breitGebaut = !weiblich(w), bau = u(1) > 0.5 === breitGebaut ? u(1) : 1 - u(1), frueh = !v || v.wissen < 60;
  o.maschine = w.linie === 1; o.schluessel = schluessel(w, v);
  // Körperbau: Größe, Schultern, Bauch. Arbeit und gute Küche sieht man
  o.hoch = 0.94 + u(2) * 0.09 + (breitGebaut ? 0.025 : -0.015) - alt * 0.03; o.breit = 0.9 + 0.13 * g[G.MUSKEL] + u(3) * 0.08 + (z(I.GENUSS) - 0.5) * 0.1 + alt * 0.02; o.tief = 0.92 + u(4) * 0.12 + (z(I.GENUSS) - 0.5) * 0.12;
  o.bauch = kind ? 0 : klemm((z(I.GENUSS) - 0.45) * 1.1 + alt * 0.25 + reich * 0.25 - notig * 0.5 + (u(5) - 0.6) * 0.7); o.schulter = klemm((breitGebaut ? 0.62 : 0.34) + (z(I.FLEISS) - 0.5) * 0.3 + (u(6) - 0.5) * 0.3); o.krumm = alt * 0.2 + (z(I.FROHSINN) < 0.3 ? 0.05 : 0); o.kopf = 0.1 + u(7) * 0.12;
  // Gang (figuren.js, gang.js): halb geerbt, halb eigen wie die Gesichtszüge, dazu Alter, Körperbau und Geschlecht. Kinder trippeln und hüpfen, Alte gehen gebeugt mit kleinen Schritten,
  // Schwere stapfen breitbeinig und schwingen weniger, Frauen setzen die Füße enger und schwingen mehr in der Hüfte. takt > 1: kürzere, häufigere Schritte bei gleichem Tempo
  // Das Geerbte: die Hälfte des Eigenen kommt von der Mutter (ihr eigener Zufallswert), dazu kleine Unterschiede der Gene, über eine Dreieckswelle auf die ganze Spanne gezogen
  { const e = (k) => (w.mutter ? (u(k) + streu(w.mutter, k, 90)) / 2 : u(k)), gz = (k, gen) => klemm(0.5 + (e(k) - 0.5) * 0.7 + (Math.abs((((g[gen] ?? 0.5) * 1.6 + k * 0.37) % 1) - 0.5) * 2 - 0.5) * 0.8) - 0.5, jung = klemm(1 - w.alter / 230), schwer = klemm(o.bauch * 0.7 + (o.breit - 0.97) * 3 + (o.tief - 0.98) * 2), mann = breitGebaut && !kind ? 1 : 0, q = o.gang ||= {};
    q.takt = 1 + gz(36, G.ZELL) * 0.22 + jung * 0.2 + alt * 0.24 + (mann ? -0.03 : 0.04); q.arm = 1.05 + gz(37, G.SOZIAL) * 0.6 + jung * 0.3 - alt * 0.4 - schwer * 0.2 + mann * 0.08; q.ell = 0.1 + (gz(38, G.MUSKEL) + 0.5) * 0.14 + alt * 0.18 + schwer * 0.08;
    q.huefte = 1 + gz(39, G.ZIER) * 0.8 + (mann ? -0.25 : 0.3) + schwer * 0.45 - jung * 0.15; q.dreh = 1 + gz(40, G.JAGD) * 0.6 + mann * 0.15 - alt * 0.3 + jung * 0.1; q.wipp = 1.08 + gz(41, G.SINN) * 0.7 + jung * 0.9 - alt * 0.35 - schwer * 0.3;
    q.spur = klemm(0.4 + gz(42, G.FARBE) * 0.5 + schwer * 0.45 + alt * 0.35 + mann * 0.15 - jung * 0.1); q.vor = alt * 0.16 + gz(43, G.KOST) * 0.08 - (z(I.MUT) - 0.5) * 0.06; q.kopf = alt * 0.12 + gz(44, G.GROESSE) * 0.14; q.ruhe = 0.55 + (z(I.REIZBAR) - 0.5) * 0.5 + jung * 0.3; }
  if (o.maschine) { const f = [WEISS, hex('#c9d2d8'), hex('#e4d8c2'), hex('#8e9aa6')][w.id % 4]; Object.assign(o, { tracht: 'maschine', haar: '', bart: '', hut: '', oben: f, hose: 0, akz: packe(misch(mal(VF, 1.6), [0.3, 0.9, 1], 0.5)), haut: 0, fahl: 0, haarp: packe(f), haarf: f, hutf: f, muster: 0, krumm: 0, bauch: 0, breit: 1, tief: 1, hoch: 1 + u(2) * 0.04, schulter: 0.5 }); Object.assign(o.gang, { takt: 1, arm: 0.6, ell: 0.12, huefte: 0.4, dreh: 0.4, wipp: 0.5, spur: 0.5, vor: 0, kopf: 0, ruhe: 0 }); return o; }      // Maschinen gehen steif
  // Haut: Jedes Volk hat eine breite Spanne, Verwandte liegen näher beieinander
  const ton = klemm(0.5 + ((v ? streu(v.id, 3, 91) : 0.5) - 0.5) * 0.45 + (u(8) - 0.5) * 0.85 + (g[G.FARBE] - 0.5) * 0.2), hi = ton * (HAUT.length - 1), h0 = Math.floor(hi), haut = misch(HAUT[h0], HAUT[Math.min(HAUT.length - 1, h0 + 1)], hi - h0);
  // Haar: dunkle Haut meist dunkles Haar, später wird auch gefärbt, im Alter grau
  const hu = u(9); let haarf = ton > 0.6 ? (hu < 0.75 ? HAAR.schwarz : HAAR.dunkel) : ton > 0.3 ? (hu < 0.3 ? HAAR.schwarz : hu < 0.62 ? HAAR.dunkel : hu < 0.86 ? HAAR.braun : HAAR.kastanie) : hu < 0.22 ? HAAR.dunkel : hu < 0.48 ? HAAR.braun : hu < 0.62 ? HAAR.kastanie : hu < 0.78 ? HAAR.blond : hu < 0.9 ? HAAR.hell : HAAR.rot;
  if (st >= 5 && u(10) < 0.07 + z(I.NEUGIER) * 0.08) haarf = wahl([[0.5, 0.05, 0.2], [0.04, 0.25, 0.5], [0.3, 0.08, 0.5], [0.05, 0.4, 0.2]], u(11)); haarf = misch(haarf, u(12) < 0.4 ? WEISS : GRAU, klemm(alt * 1.5 - 0.1) * (u(13) < 0.12 ? 0.3 : 1));
  o.haar = breitGebaut ? wahl(FRISUR_S, u(14)) : wahl(FRISUR_L, u(14)); if (o.haar === 'kamm' && st > 0 && st < 5) o.haar = 'wirr'; if (breitGebaut && alt > 0.15 && u(15) < 0.4) o.haar = alt > 0.6 && u(16) < 0.4 ? '' : 'kranz'; if (frueh && o.haar !== 'kranz' && o.haar !== '') o.haar = u(14) < 0.45 ? 'wirr' : u(14) < 0.7 ? 'lang' : 'wolke';
  o.bart = breitGebaut && w.alter > 190 ? (frueh || u(17) < 0.24 + alt * 0.3 + (st === 4 ? 0.15 : 0) ? 'vollbart' : u(17) < 0.5 ? 'stoppel' : u(17) < 0.62 && st > 1 ? 'schnurr' : '') : '';
  // Kleidung
  const D = (b && DIENST[b[0]]) || {}, gern = z(I.FROHSINN), l = frueh ? SCHRANK[0] : SCHRANK[Math.min(7, st === 0 ? (u(18) < 0.5 ? 0 : 1) : st)]; let best = -1e9, tr = l[0][0]; for (let i = 0; i < l.length; i++) { const x = Math.log(streu(w.id, i, 92) + 1e-6) / (l[i][1] * (1.15 - Math.abs(l[i][2] - bau))); if (x > best) { best = x; tr = l[i][0]; } }
  if (kind && (tr === 'mantel' || tr === 'jacke')) tr = st === 4 ? 'hemd' : 'shirt'; if (D.t && st > 1 && (st > 3 || D.t === 'gewand' || D.t === 'hemd' || D.t === 'mantel')) tr = D.t; if (st < 4 && (tr === 'jacke' || tr === 'mantel' || tr === 'shirt')) tr = 'hemd';
  let oben, hose, akz = mal(VF, 1.05), muster = 0; const mu = u(19), fu = u(20);
  if (tr === 'fell') { oben = wahl(FELLE, fu); hose = oben; }
  else if (st < 4) { const eigenfarbe = u(21) < 0.36 + (z(I.TREUE) - 0.5) * 0.2; oben = reich > 0.35 && u(22) < 0.6 ? wahl(REICH, fu) : notig > 0.3 ? wahl(ARM, fu) : eigenfarbe ? misch(VF, wahl(ERDE, fu), 0.25) : wahl(ERDE, fu); hose = wahl(tr === 'rock' ? ERDE : HOSEN, u(23)); if (reich > 0.5) akz = misch(akz, GELB, 0.5); if (eigenfarbe && reich < 0.3) akz = wahl(ERDE, u(24)); if (mu < 0.16 + gern * 0.14) muster = 1 + Math.floor(u(25) * 3); }
  else if (st === 4) { oben = u(21) < 0.2 ? misch(VF, TUCH[0], 0.35) : wahl(TUCH, fu); hose = wahl(tr === 'rock' ? TUCH : TUCH, u(23)); if (mu < 0.2 + gern * 0.1) muster = 1 + Math.floor(u(25) * 4); if (tr === 'hemd') oben = wahl([...ERDE.slice(0, 3), WEISS, BUNT[0]], fu); }
  else if (st < 7) { const P = st === 6 && u(26) < 0.6 ? KUENFTIG : BUNT; oben = u(21) < 0.16 ? mal(VF, 1.1) : wahl(gern < 0.35 ? [BUNT[1], BUNT[6], BUNT[10], BUNT[2], BUNT[7]] : P, fu); hose = tr === 'anzug' ? mal(oben, 0.6) : wahl(tr === 'bluse' ? BUNT : JEANS, u(23)); akz = u(27) < 0.45 ? mal(VF, 1.2) : wahl(BUNT, u(24)); if (mu < 0.3 + gern * 0.25) muster = 1 + Math.floor(u(25) * 5); }
  else { oben = wahl(KUENFTIG, fu); hose = mal(wahl(KUENFTIG, u(23)), 0.8); akz = mal(VF, 1.5); if (u(21) < 0.2) oben = misch(VF, oben, 0.4); }
  if (D.o && st > 0 && tr !== 'fell') oben = D.o; if (D.h && st > 2) hose = D.h; if (D.muster) muster = D.muster; if (D.o) muster = D.muster || 0;
  const frisch = 0.82 + u(28) * 0.3; oben = mal(oben, frisch * (1 - notig * 0.2)); hose = mal(hose, 0.85 + u(29) * 0.3);
  // Hut: vom Beruf, sonst nach Zeit und Laune
  let hut = D.hut || '', hutf = D.hf || null; const hk = u(30); if (hut === 'wache') hut = st < 1 ? 'stirnband' : st < 4 ? 'helm' : 'schirmmuetze'; if (hut === 'amt') hut = st === 4 ? 'zylinder' : st === 3 ? 'filzhut' : ''; if (hut === 'sonne') hut = st > 0 && hk < 0.2 ? 'strohhut' : ''; if (hut === 'strohhut' && (st < 1 || st > 5 || hk > 0.4)) hut = ''; if ((hut === 'schutzhelm' || hut === 'schirmmuetze') && st < 4) hut = 'muetze'; if (hut === 'haube' && (st < 2 || st > 5)) hut = '';
  if (!hut && !D.hut && !kind) { if (st === 0) hut = hk < 0.28 ? 'stirnband' : ''; else if (st < 4) hut = !breitGebaut && hk < 0.22 ? 'kopftuch' : !breitGebaut && st === 3 && hk < 0.42 ? 'haube' : breitGebaut && st > 1 && hk < 0.2 ? 'muetze' : breitGebaut && st === 3 && hk < 0.38 ? 'filzhut' : hk > 0.94 ? 'stirnband' : ''; else if (st === 4) hut = breitGebaut ? (reich > 0.3 && hk < 0.6 ? 'zylinder' : hk < 0.35 ? 'filzhut' : hk < 0.5 ? 'schirmmuetze' : '') : hk < 0.2 ? 'haube' : ''; else if (st < 7) hut = hk < 0.1 ? 'schirmmuetze' : hk < 0.15 ? 'muetze' : hk < 0.18 ? 'filzhut' : ''; } else if (kind && hk < 0.12 && st > 1) hut = 'muetze';
  if (w.char) { if (w.char.rolle === 'fuehrung') { hut = st < 1 ? 'stirnband' : st < 5 ? 'krone' : 'reif'; if (st > 0) { tr = st < 4 ? 'gewand' : st < 7 ? 'jacke' : 'gewand'; oben = st < 4 ? mal(VF, 1.15) : st < 7 ? DUNKELBLAU : WEISS; akz = st < 4 ? GELB : mal(VF, 1.4); muster = 0; } o.umhang = st > 0 && st < 5; } else { o.umhang = false; if (tr !== 'fell' && !D.o) { oben = misch(mal(VF, 1.2), oben, 0.25); akz = GELB; } } } else o.umhang = false;
  if (hut && !hutf) hutf = hut === 'kopftuch' ? misch(oben, wahl(st < 4 ? ERDE : BUNT, u(31)), 0.8) : hut === 'zylinder' ? SCHWARZ : wahl(st < 4 ? ERDE : st === 4 ? TUCH : BUNT, u(31)); if (w.linie === 2) { akz = [0.05, 0.75, 0.8]; hose = misch(hose, [0.03, 0.3, 0.32], 0.5); }
  // Unter großen Hüten bleibt nur flaches Haar
  if (hut === 'kopftuch' || hut === 'haube' || hut === 'helm' || hut === 'schutzhelm') o.haar = hut === 'helm' || hut === 'schutzhelm' ? (breitGebaut || !o.haar ? '' : 'lang') : ''; else if (hut && hut !== 'stirnband' && hut !== 'reif' && hut !== 'krone' && (o.haar === 'wolke' || o.haar === 'kamm' || o.haar === 'dutt' || o.haar === 'locken' || o.haar === 'wirr')) o.haar = breitGebaut ? 'kurz' : 'lang';
  // Gesicht (kopf.js): Altersstufe 0–3 und Mann (breit gebaut); dazu vier Anlagen in je 16 Stufen, halb geerbt, halb eigen: Nase und Kiefer in zug1, Lippen und Augen in zug2. Verwandte sehen sich ähnlich
  const zug = (k, gen) => Math.floor(klemm(0.5 + (u(k) - 0.5) * 0.85 + ((g[gen] ?? 0.5) - 0.5) * 0.5) * 15.99);
  o.gesicht = (alt > 0.66 ? 3 : alt > 0.33 ? 2 : alt > 0 || w.alter > 420 ? 1 : 0) + (breitGebaut && !kind ? 4 : 0); o.zug1 = zug(32, G.SINN) + 16 * zug(33, G.MUSKEL); o.zug2 = zug(34, G.ZIER) + 16 * zug(35, G.SOZIAL);
  return Object.assign(o, { tracht: tr, hut, hutf: hutf || oben, oben, haarf, muster: kind && st > 4 && u(19) < 0.5 ? 1 + Math.floor(u(25) * 5) : muster, hose: packe(hose), akz: packe(akz), haut: packe(haut), fahl: packe(misch(haut, [0.36, 0.36, 0.27], 0.36)), haarp: packe(o.haar === '' && !hut ? haut : hut && o.haar === '' ? hutf || oben : haarf) });
}
// Wachstum: ein Neugeborenes reicht einem Erwachsenen bis zur Hüfte, der Kopf ist dabei fast schon groß
export const wuchs = (alter) => 0.46 + 0.54 * Math.min(1, Math.max(0, alter) / 230) ** 0.8, kindskopf = (alter) => Math.max(0, 1 - Math.max(0, alter) / 230);
