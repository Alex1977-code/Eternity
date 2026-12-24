// Uhr der Welt und Tagesablauf aller Wesen. Ein Plan ist hier eine Neigung, kein Drehbuch: Bei Menschen schiebt er die Ausgaben des
// Kultur-Netzes an, bei Tieren Richtung und Schub des Instinkt-Netzes. Not, Gefahr, Krieg und Gottes Wort wiegen schwerer.
// Kein sim.z und kein Speicher je Takt. Was ein Wesen gerade tut, steht als eine Zahl in w.ich[I.TUT].
import { klemme } from './zufall.js';
import { G } from './gene.js';
import { PLATZ } from './grundriss.js';
import { I, streu, gruppe, interessen, INTERESSE_SATZ, lernkraft, verblasse, setzeHeim, zug } from './persoenlichkeit.js';
import { B as BAND, finde } from './beziehungen.js';
import { karte } from './wege.js';
import { WEGDAUER, GEHEN, ERREICHBAR } from './tempo.js';
import { BERUFE, DENKT, FUEHRUNG, GERADE, PLAN_NAME, SAETZE, TIER_NAME, TIER_SAETZE, GRUPPEN_SAETZE } from './alltagstexte.js';

// ---------- Uhr ----------
// Ein Tag hat 480 Takte, eine Stunde 20. Bei 1× (10 Takte je Sekunde) sind das 48 s: Die Sonne wandert 7,5 Grad je Sekunde.
// Ein Menschenleben zählt 800 bis 1250 Lebenseinheiten. Altert ein Mensch um LEBENSTEMPO je Takt, sind das 1600 bis 2500 Takte,
// also 3,3 bis 5,2 Tage, mit Medizin bis 7. Alle Altersgrenzen im Programm (Kind unter 120, Auszug ab 180 …) bleiben dabei gültig.
export const TAG = 480, STUNDE = TAG / 24, LEBENSTEMPO = 0.5, UHR_AB = 160;      // Die Welt beginnt um acht Uhr morgens
const takte = (sim) => { const t = (sim.takt + (sim.uhrAb ?? UHR_AB)) % TAG; return t < 0 ? t + TAG : t; };
export const uhr = (sim) => takte(sim) / STUNDE;
export const tag = (sim) => Math.floor((sim.takt + (sim.uhrAb ?? UHR_AB)) / TAG);
export const uhrText = (sim) => { const m = Math.floor(takte(sim) * 60 / STUNDE); return `${String(Math.floor(m / 60)).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`; };
export const TAGESZEIT = (h) => (h < 5 ? 'Nacht' : h < 8 ? 'Morgen' : h < 11 ? 'Vormittag' : h < 14 ? 'Mittag' : h < 18 ? 'Nachmittag' : h < 22 ? 'Abend' : 'Nacht');
// Ein fernes Land hat seine eigene Ortszeit: 15 Grad Länge sind eine Stunde. Bei der Ankunft wird die Uhr gestellt.
export function stelleUhr(sim, haupt, laengengrade) { const soll = uhr(haupt) + laengengrade / 15; sim.uhrAb = (((Math.round(soll * STUNDE) - sim.takt) % TAG) + TAG) % TAG; }
// Sonnenhöhe (Sinus) je Takt des Tages, mit denselben Werten wie welt/erde.js: Deklination 0,2, Breite der Insel 27 Grad. Aufgang 5:36, Untergang 18:24
const HELL = Float32Array.from({ length: TAG }, (_, t) => Math.sin(0.471) * Math.sin(0.2) + Math.cos(0.471) * Math.cos(0.2) * Math.cos((t / TAG - 0.5) * 2 * Math.PI));
export const sonnenhoehe = (sim) => HELL[Math.floor(takte(sim))];
export const istNacht = (sim) => sonnenhoehe(sim) < -0.05;
// ---------- Licht der Darstellung ----------
// Stundenwinkel für erde.lauf. Bis 3× folgt die Sonne genau der Uhr. Darüber läuft sie höchstens einmal in LICHT_TAG Sekunden um,
// sonst würde es flackern; wird es wieder langsamer, holt sie auf dem kürzeren Weg auf. Rückgabe: der neue Winkel.
export const LICHT_TAG = 24, stundenwinkel = (h) => (h / 24 - 0.5) * 2 * Math.PI;
export function lichtlauf(lauf, h, tempo, dt) {
  const d = stundenwinkel(h) - lauf, w = Math.atan2(Math.sin(d), Math.cos(d));
  if (tempo > 3) return lauf + 2 * Math.PI / LICHT_TAG * dt;
  const hoechst = (Math.abs(w) > 0.35 ? 2.4 : 1.2) * dt; return lauf + klemme(w, -hoechst, hoechst);
}

// ---------- Tiere ----------
export const T = { FRESSEN: 0, SCHLAF: 1, RUHE: 2, TRINKEN: 3, SONNE: 4, PUTZEN: 5, SPIEL: 6, BRUT: 7, REVIER: 8, HERDE: 9, RUFEN: 10, HOCH: 11, TIEF: 12, KREISEN: 13 };
const ZAHL_T = 14;
// Wie wach ist man zu welcher Stunde? Tagtier, Nachttier, Dämmerungstier, Vogel, Meerestier, Zelle, Echse
const welle = (f) => Float32Array.from({ length: 24 }, (_, h) => klemme(f(h))), buckel = (h, m, b) => Math.exp(-(((h - m + 36) % 24 - 12) ** 2) / (b * b));
const WACH = [welle((h) => (h >= 7 && h < 19 ? 1 : h === 6 || h === 19 ? 0.6 : 0.08)), welle((h) => (h >= 20 || h < 5 ? 1 : h === 19 || h === 5 ? 0.6 : 0.12)), welle((h) => 0.22 + buckel(h, 6, 2.4) + buckel(h, 19, 2.6)), welle((h) => (h >= 5 && h < 20 ? 0.7 + 0.3 * (buckel(h, 6, 2) + buckel(h, 18, 2)) : 0.04)), welle((h) => 0.55 + 0.4 * (buckel(h, 5, 3) + buckel(h, 20, 4))), welle(() => 1), welle((h) => (h >= 8 && h < 18 ? 1 : h === 7 || h === 18 ? 0.5 : 0.03))];
const ART_RHYTHMUS = { trex: 0, raptor: 2, langhals: 0, dreihorn: 0, stachel: 2, flug: 3, meer: 4, echse: 6, qualle: 5, krake: 1, hai: 2, schildkroete: 0, wal: 4, urvogel: 3, moewe: 3, adler: 3 };
// Kleine Pelztiere sind Nachttiere, solange Saurier den Tag beherrschen. Danach hat jede Art ihre eigene Zeit.
export function rhythmus(sim, w) {
  if (w.art) return ART_RHYTHMUS[w.art] ?? 0; if (w.form < 2) return 5; if (w.form === 3) return 2; const s = streu(w.sippe, 5, 1); if (w.form === 2) return s < 0.6 ? 4 : s < 0.85 ? 0 : 1;
  if (sim.dino && !sim.dino.ende) return 1; return s < 0.35 ? 1 : s < 0.6 ? 2 : 0;
}
const GRUPPE_ZAHL = { zelle: 0, kolonie: 0, fisch: 1, amphibie: 2, saeuger: 3, vieh: 3, echse: 4, riese: 5, jaeger: 6, flieger: 7, raubfisch: 1, qualle: 0, krake: 1, panzer: 8, wal: 9 };
const gew = new Float32Array(ZAHL_T);
// Einmal je Stunde: Müdigkeit und die nächste Tätigkeit. Jede Neigung ist ein Gewicht, gewählt wird nach Streuung.
export function waehle(sim, w, h = uhr(sim), salz = sim.takt) {
  const q = w.ich, g = w.gene, gr = GRUPPE_ZAHL[gruppe(w)] ?? 3, ry = rhythmus(sim, w), eMax = 0.9 + g[G.ZELL] * 1.6 + g[G.GROESSE] * 0.6, satt = w.art ? Math.max(0.5, w.e / eMax) : w.e / eMax, nass = gr < 2 || gr > 7;
  const st = ((h - (q[I.EULE] - 50) * 0.03 + 24) % 24) | 0, wach = WACH[ry][st], m = q[I.MUEDE] / 100, jung = w.alter < w.maxAlter * 0.2, faul = (50 - q[I.FLEISS]) * 0.01, hell = HELL[(h * STUNDE | 0) % TAG] > 0.08;
  gew.fill(0); gew[T.FRESSEN] = 1.1 + (1 - satt) * 3 + (q[I.GENUSS] - 50) * 0.008 + (w.art && gr === 6 ? 0.5 : 0);
  if (gr === 0) {      // Einzeller, Kolonien und Quallen: Licht am Tag, Tiefe in der Nacht
    const licht = 1.3 + (q[I.NEUGIER] - 50) * 0.02; if (hell) gew[T.HOCH] = Math.max(0.2, licht); else gew[T.TIEF] = 1.6; gew[T.RUHE] = Math.max(0.1, 0.4 + faul); gew[T.HERDE] = Math.max(0, (q[I.GESELLIG] - 40) * 0.012);
  } else {
    gew[T.SCHLAF] = (1 - wach) * (1.2 + m * 4) + (m > 0.85 ? (m - 0.85) * 24 : 0); if (q[I.TUT] === T.SCHLAF && m > 0.12) gew[T.SCHLAF] = gew[T.SCHLAF] * 2.5 + (1 - wach) * 3; if (q[I.TUT] === T.SCHLAF && m > 0.2 && wach < 0.9) gew[T.SCHLAF] += 5; if (wach < 0.16) { gew[T.SCHLAF] += 4 + m * 4; if (satt > 0.35) gew[T.FRESSEN] *= 0.35; } if (satt < 0.3) gew[T.SCHLAF] *= 0.25;      // In der Zeit, in der die eigene Art ruht, frisst nur der Hungrige
    gew[T.RUHE] = Math.max(0.05, 0.3 + faul + (satt > 0.6 ? 0.5 : 0) + (ry === 0 && h > 11 && h < 15 ? 0.5 : 0));
    if (gr === 2 || gr === 3 || gr === 5 || gr === 6 || gr === 4) gew[T.TRINKEN] = buckel(st, 7, 2) * 0.7 + buckel(st, 18, 2) * 0.8 + 0.1;
    if (hell && h > 6.5 && h < 13) gew[T.SONNE] = gr === 4 ? 2.6 : gr === 5 || gr === 6 ? 0.9 : gr === 8 ? 1.2 : 0;
    if (!nass || gr === 7) gew[T.PUTZEN] = Math.max(0, 0.25 + (q[I.ORDNUNG] - 50) * 0.008);
    gew[T.SPIEL] = Math.max(0, jung ? 0.9 + (q[I.FROHSINN] - 50) * 0.015 : (q[I.FROHSINN] - 72) * 0.015); if (!jung && w.form >= 3) gew[T.BRUT] = Math.max(0, 0.2 + (q[I.GUETE] - 50) * 0.011);
    gew[T.REVIER] = Math.max(0, (62 - q[I.GESELLIG]) * 0.011 + (q[I.EHRGEIZ] - 50) * 0.006); gew[T.HERDE] = Math.max(0, (q[I.GESELLIG] - 30) * 0.014);
    if (gr === 7) { gew[T.RUFEN] = buckel(st, 5, 1.6) * 2.4 + buckel(st, 18, 1.5) * 0.9; gew[T.KREISEN] = hell ? 0.8 : 0; } else if (gr === 2) gew[T.RUFEN] = hell ? 0 : 0.8; else if (gr === 9) gew[T.RUFEN] = 0.6;
    if (nass && gr !== 8) { if (hell) gew[T.TIEF] = 0.7; else gew[T.HOCH] = 1; if (gr === 9) gew[T.HOCH] += 0.7; }
    for (let i = 2; i < ZAHL_T; i++) gew[i] *= 0.25 + 0.75 * wach; if (satt < 0.35) for (let i = 2; i < ZAHL_T; i++) gew[i] *= 0.3;
  }
  let s = 0; for (let i = 0; i < ZAHL_T; i++) s += gew[i]; let u = streu(w.id, salz, 17) * s, k = 0; while (k < ZAHL_T - 1 && (u -= gew[k]) > 0) k++;
  return k;
}
function stundeTier(sim, w) {
  const q = w.ich, t = q[I.TUT], m = q[I.MUEDE] + (t === T.SCHLAF && w.tempo < 0.05 ? -8 : t === T.SCHLAF || t === T.RUHE || t === T.SONNE ? 2 : 5); q[I.MUEDE] = m < 0 ? 0 : m > 100 ? 100 : m;
  q[I.TUT] = waehle(sim, w); if (t === T.SCHLAF && q[I.TUT] === T.SCHLAF && w.tempo >= 0.05 && lager(sim, w)) setzeHeim(w, w.x, w.z);      // Lange genug gesucht: Hier ist es auch schön
  if ((sim.takt + w.id) % TAG < STUNDE) verblasse(w);
}
// Schub je Tätigkeit und Art der Richtung: 0 keine, 1 heim, 2 bergab ans Wasser, 3 bergauf ins Flache, 4 Spiel, 5 Bogen, 6 Runde ums Revier
const SCHUB = Float32Array.from([1, 0.75, 0.05, 0.7, 0.04, 0.03, 1.25, 0.5, 0.9, 1, 0.1, 0.8, 0.7, 1]), WEISE = Uint8Array.from([0, 1, 0, 2, 0, 0, 4, 1, 6, 0, 0, 3, 2, 5]);
const AUS = { schlaf: 0, schub: 1, dreh: 0, ziel: 0, herde: 0, heim: 0 };
// Taugt diese Stelle zum Schlafen? Möwen und Flugsaurier schlafen auch auf dem Wasser, Adler und Urvögel brauchen festen Boden unter den Krallen. Vieh gehört auf seine Weide.
const BODEN = { urvogel: true, adler: true }, trocken = (sim, x, z) => sim.welt.h(x, z) > sim.welt.meer + 0.1;
const lager = (sim, w) => w.zahm === undefined && (BODEN[w.art] !== true || trocken(sim, w.x, w.z) && (w.tempo < 0.1 || trocken(sim, w.x + Math.cos(w.r) * w.tempo * 7, w.z + Math.sin(w.r) * w.tempo * 7)));      // Flieger landen nicht auf der Stelle
// Je Takt. Rückgabe (wird wiederverwendet): schlaf 0 oder 1; schub: Faktor auf den Schub des Netzes; dreh: Drehung in rad, dazuzählen;
// ziel: 1 = unterwegs zu einer Stelle; herde: wie stark es zur Gruppe zieht. Bei Gefahr, Jagd und Gottes Schreck gilt das Netz allein: wecke(w).
export function trieb(sim, w) {
  const A = AUS, q = w.ich; A.schlaf = 0; A.schub = 1; A.dreh = 0; A.ziel = 0; A.herde = 0; A.heim = 0; if (!q) return A;
  if ((sim.takt + w.id) % STUNDE === 0) stundeTier(sim, w); else if (q[I.TUT] === 0 && (sim.takt + w.id) % STUNDE === STUNDE / 2 && q[I.MUEDE] > 20 && w.zahm === undefined && waehle(sim, w) === T.SCHLAF) q[I.TUT] = T.SCHLAF;      // Wer aufgeschreckt wurde, legt sich bald wieder hin
  const t = q[I.TUT]; if (t === 0) return A;
  A.schub = SCHUB[t]; if (t === T.HERDE) { A.herde = 1; return A; } const a = WEISE[t];
  if (a === 1 || a === 6) {
    let dx = q[I.HX] * 2 - 100 - w.x, dz = q[I.HZ] * 2 - 100 - w.z, d2 = dx * dx + dz * dz;
    if (t === T.SCHLAF) {
      // Geschlafen wird am gewohnten Platz, wenn er gleich nebenan liegt, sonst hier. Wer schon langsam ist, legt sich hin, wer schwimmt oder fliegt, bleibt einfach da.
      const gut = lager(sim, w); if (gut ? d2 < 5 || d2 > 36 || w.tempo < 0.1 || w.form === 2 || imMeer(w) || ART_RHYTHMUS[w.art] === 3 : w.zahm !== undefined && (d2 < 5 || d2 > 900)) { if (gut && d2 > 5) setzeHeim(w, w.x, w.z); A.schub = 0; A.schlaf = 1; return A; }
      if (!gut && w.zahm === undefined && !trocken(sim, w.x + dx, w.z + dz)) { dx = -w.x; dz = -w.z; d2 = dx * dx + dz * dz + 1; }      // über dem Meer, und auch daheim ist Wasser: zur Inselmitte
      A.heim = gut ? 1 : 2;      // 2: braucht festen Boden, der nächste genügt
    } else if (a === 1) { if (d2 < 5 || d2 > 900) { A.schub = 0.1; return A; } A.heim = 1; }
    else if (d2 < 90) return A;      // Reviergrenze erst wieder aufsuchen, wenn man weit genug draußen ist
    const l = 1 / Math.sqrt(d2), c = Math.cos(w.r), s = Math.sin(w.r), quer = (c * dz - s * dx) * l, vor = (c * dx + s * dz) * l; A.ziel = 1; A.dreh = vor < 0 ? (quer < 0 ? -0.22 : 0.22) : quer * 0.22;
  } else if (a === 2 || a === 3) {
    // Nur jeden vierten Takt nach dem Gefälle sehen, das genügt
    if (((sim.takt + w.id) & 3) === 0) { const c = Math.cos(w.r) * 3, s = Math.sin(w.r) * 3, d = sim.welt.h(w.x - s, w.z + c) - sim.welt.h(w.x + s, w.z - c); A.dreh = klemme(a === 2 ? -d : d, -1, 1) * 0.4; } A.ziel = 1;
    if (t === T.TRINKEN && sim.welt.h(w.x, w.z) - sim.welt.meer < 0.7) { A.schub = 0.03; A.ziel = 0; }
  } else if (a === 4) A.dreh = Math.sin((sim.takt + w.id * 7) * 0.35) * 0.28; else if (a === 5) A.dreh = w.id % 2 ? 0.055 : -0.055;
  return A;
}
export const rastet = (w) => !!w.ich && w.volk < 0 && (SCHUB[w.ich[I.TUT]] < 0.2 || (w.ich[I.TUT] === T.SCHLAF || w.ich[I.TUT] === T.TRINKEN) && w.tempo < 0.05);      // liegt, sitzt, schläft am Schlafplatz, säuft oder döst mit Absicht
// Schläft, und zwar schon im Liegen: Wer noch auf dem Heimweg ist, hört und redet
export const schlaeft = (w) => !!w.ich && (w.volk >= 0 ? w.ich[I.TUT] === P.SCHLAF : w.ich[I.TUT] === T.SCHLAF) && w.tempo < 0.05;
// Gefahr, Gottes Wort oder Lärm: sofort wach. Müde bleibt man trotzdem.
export function wecke(w) { if (w.ich && w.ich[I.TUT]) w.ich[I.TUT] = 0; }
// Wie weit oben soll die Darstellung es zeigen? 0 am Boden, 1 ganz oben; Meerestiere: 0 am Grund, 1 an der Oberfläche
const HOCH_LUFT = Float32Array.from([0.45, 0, 0, 0, 0, 0, 0.6, 0, 0.75, 0.6, 0.05, 0.9, 0.4, 1]), HOCH_MEER = Float32Array.from([0.55, 0.15, 0.4, 0.5, 1, 0.5, 0.8, 0.3, 0.5, 0.55, 0.6, 1, 0.1, 0.8]);
// Wer noch einen Schlafplatz sucht, fliegt
export const hoehenlage = (w) => (w.ich && w.ich[I.TUT] === T.SCHLAF && w.tempo >= 0.05 ? 0.45 : w.ich ? (w.art && ART_RHYTHMUS[w.art] === 3 ? HOCH_LUFT : HOCH_MEER)[w.ich[I.TUT]] : 0.5);

// ---------- Menschen: der Tagesplan ----------
export const P = { ARBEIT: 0, SCHLAF: 1, MAHL: 2, HOBBY: 3, MARKT: 4, BESUCH: 5, FEUER: 6, WIRTSHAUS: 7, ANDACHT: 8, FAMILIE: 9, LERNEN: 10, SPIEL: 11, ERZAEHLEN: 12, RUHE: 13, WASCHEN: 14, WARTUNG: 15, HELFEN: 16 };
const GANG = 90, ABEND = 91, SPAET = 92;      // werden je Tag und Wesen aufgelöst
// Stunden ab dem Aufstehen. Was bis 24 fehlt, ist Schlaf.
const PLAENE = {
  tag: [[0.5, P.WASCHEN], [0.8, P.MAHL], [4.4, P.ARBEIT], [0.6, P.MAHL], [3.8, P.ARBEIT], [1.6, P.HOBBY], [1, GANG], [0.9, P.MAHL], [1.3, ABEND], [1.1, SPAET]],
  frueh: [[0.4, P.WASCHEN], [0.5, P.MAHL], [6.8, P.ARBEIT], [0.6, P.MAHL], [1.3, P.RUHE], [1.8, P.HOBBY], [1.5, GANG], [0.9, P.MAHL], [1.3, ABEND], [0.7, SPAET]],
  abend: [[0.5, P.WASCHEN], [0.8, P.MAHL], [2, P.HOBBY], [1.5, GANG], [0.9, P.MAHL], [0.8, P.RUHE], [3.8, P.ARBEIT], [0.6, P.MAHL], [4, P.ARBEIT], [0.8, P.FAMILIE]],
  nacht: [[0.5, P.WASCHEN], [0.8, P.MAHL], [1.5, P.FAMILIE], [1.6, P.HOBBY], [0.9, P.MAHL], [4.4, P.ARBEIT], [0.7, P.MAHL], [4, P.ARBEIT], [0.6, P.MAHL], [0.8, P.RUHE]],
  kind: [[0.3, P.WASCHEN], [0.8, P.MAHL], [1.7, P.SPIEL], [2.2, P.LERNEN], [0.9, P.MAHL], [1.5, P.SPIEL], [1.2, P.HELFEN], [1.8, P.SPIEL], [0.9, P.MAHL], [1.3, P.FEUER]],
  alt: [[0.7, P.WASCHEN], [1, P.MAHL], [3.5, P.ARBEIT], [0.5, P.RUHE], [0.6, P.MAHL], [0.7, P.RUHE], [2.3, P.ARBEIT], [1.6, P.HOBBY], [1.1, P.BESUCH], [0.9, P.MAHL], [1.4, P.ANDACHT], [1.9, P.ERZAEHLEN]],
  maschine: [[10, P.ARBEIT], [1, P.WARTUNG], [11, P.ARBEIT], [2, P.WARTUNG]],
};
const SCHICHT = [PLAENE.tag, PLAENE.nacht, PLAENE.frueh, PLAENE.abend], WECKER = [0, 14, 2.6, 8.2];
export const alterstufe = (w) => (w.linie === 1 ? 3 : w.alter < 130 ? 0 : w.alter > Math.max(700, w.maxAlter * 0.72) ? 2 : 1);      // Kind, Erwachsen, Alt, Maschine

// Beruf: was man am besten kann, dazu ein Fach, das zur Zeit passt
// w.weit: die Fächer, deren Arbeitsort von seinem Haus aus zu weit liegt, mit Haus und Alter bei der letzten Prüfung. Gespeichert, sonst hätte nach dem Laden mancher einen anderen Beruf.
// Nach einem Umzug und einmal am Tag (240 Lebenseinheiten) sieht arbeitsort neu nach, Fach für Fach: Inzwischen kann ein Feld in der Nähe entstanden sein. Bis dahin bleibt es beim Beruf
const zuWeit = (w, fach) => !!w.weit && w.weit.fach.includes(fach);
function zuWeitWeg(w, fach) { (w.weit ||= { haus: w.haus || 0, alter: w.alter, fach: [] }).fach.push(fach); return null; }
function pruefeWeit(sim, w, v) { const e = w.weit; if (!e || e.haus === (w.haus || 0) && w.alter >= e.alter && w.alter < e.alter + 240) return; const fach = e.fach.filter((f) => !platzFuers(sim, w, v, ARBEITSORT[f])); w.weit = fach.length ? { haus: w.haus || 0, alter: w.alter, fach } : undefined; }
const FACH = Array.from({ length: 6 }, (_, t) => Array.from({ length: 8 }, (_, s) => BERUFE.filter((b) => b[1] === t && b[2] <= s && b[3] >= s)));
const bestes = (w) => { const k = w.koennen; let b = 0; for (let i = 1; i < 6; i++) if (k[i] > k[b]) b = i; return b; };
export function beruf(w, v, ueberall = false) {
  if (!w.koennen || w.alter < 130 && w.linie !== 1) return null; if (w.char?.rolle === 'fuehrung') return FUEHRUNG; const t = bestes(w); if (w.koennen[t] < 0.18) return null;
  const l = FACH[t][v?.stufe || 0]; let k = Math.floor(streu(w.id, t, 23) * l.length); if (alterstufe(w) === 2) for (let i = 0; i < l.length && l[k][4]; i++) k = (k + 1) % l.length;      // Alte arbeiten nicht mehr nachts
  // Wo keine Werkstatt steht, schmiedet niemand: Dann gilt das nächste Fach, für das es einen Platz gibt
  const hat = v?.orte && heimatort(v, w).hat, fern = ueberall ? undefined : w.weit?.fach; let frei = !hat && !fern; if (!frei) for (let i = 0; i < l.length; i++) { const wo = ARBEITSORT[l[k][0]]; if (!(fern && fern.includes(l[k][0])) && (!wo || typeof wo === 'string' || !hat || wo.some((t) => hat.includes(t)))) { frei = true; break; } k = (k + 1) % l.length; }
  // Und wer zu weit vom Meer oder vom nächsten Feld wohnt, hat ein anderes Fach (arbeitsort merkt es). Liegt alles zu weit, hat er keins und tut, was anfällt, statt dem Namen nach Hirte zu sein und daheim Beeren zu suchen
  return frei || !fern ? l[k] || null : null;
}
const aufstehen = (w, schicht, kind, alt) => (kind ? 6.8 : alt ? 5.8 : schicht ? WECKER[schicht] + (w.ich[I.EULE] - 50) * 0.008 : 4.4 + w.ich[I.EULE] * 0.054);      // Lerchen um fünf, Nachteulen gegen neun
// Was steht zur Stunde h im eigenen Plan? Grobe Form aus Alter und Schicht, gedehnt durch Fleiß, gefüllt nach Zügen, Glaube und Zeitalter.
// Wie viele Stunden die Stelle im Plan noch dauert, steht danach in planRest.
// Im selben Takt wird dieselbe Person oft mehrmals gefragt, deshalb merkt sich planStelle die letzte Antwort.
let planRest = 0, planLang = 0, pL = 0, pW = null, pH = -1, pD = -1, pS = -1, pA = -1, pC = 0, pR = 0;
export function planStelle(w, v, h, d = 0) {
  const s = v?.stufe || 0; if (w === pW && h === pH && d === pD && s === pS && w.alter === pA) { planRest = pR; planLang = pL; return pC; }
  const c = stelleIm(w, v, h, d); pW = w; pH = h; pD = d; pS = s; pA = w.alter; pC = c; pR = planRest; pL = planLang; return c;
}
function stelleIm(w, v, h, d) {
  const q = w.ich, a = alterstufe(w), st = v?.stufe || 0; let plan, auf; const b = a === 1 ? beruf(w, v) : null, s = b ? b[4] : 0;
  if (a === 3) { plan = PLAENE.maschine; auf = 2 + (w.id % 7); } else { plan = a === 0 ? PLAENE.kind : a === 2 ? PLAENE.alt : SCHICHT[s]; auf = aufstehen(w, s, a === 0, a === 2); }
  let t = h - auf; while (t < 0) t += 24; const t0 = t, mehr = a === 1 || a === 2 ? (q[I.FLEISS] - 50) * 0.016 : 0;      // bis 48 Minuten je Arbeitsblock mehr oder weniger
  for (let i = 0; i < plan.length; i++) {
    const c = plan[i][1]; let l = plan[i][0]; if (c === P.ARBEIT) l += mehr; else if (c === P.HOBBY) l = Math.max(0.5, l - mehr * 1.5); if (t >= l) { t -= l; continue; } planRest = l - t; planLang = t;      // planLang: so lange läuft sie schon
    if (c < 90) return c === P.LERNEN && st < 2 ? P.HELFEN : c === P.ANDACHT && (w.glaube ?? 0) < 0.35 ? P.RUHE : c;
    const u = streu(w.id, d, c), ges = q[I.GESELLIG];
    if (c === GANG) return st >= 1 && u < 0.4 ? P.MARKT : u < 0.4 + ges * 0.004 ? P.BESUCH : u < 0.9 ? P.FAMILIE : P.HOBBY;
    const fromm = (w.glaube ?? 0) * 0.5 - (c === SPAET ? 0.15 : 0); if (u < fromm) return P.ANDACHT; if (u < fromm + ges * 0.005) return st >= 2 && streu(w.id, d, 94) < 0.55 ? P.WIRTSHAUS : P.FEUER; return u < 0.82 ? P.FAMILIE : P.HOBBY;
  }
  planRest = 24 - t0; planLang = t; return P.SCHLAF;
}
// Der ganze Tag für die Leiste im Steckbrief: [{ von, bis, was, name }], Stunden 0 bis 24, in halben Stunden
export function tagesplan(sim, w) {
  const v = w.volk >= 0 ? sim.volk(w.volk) : null, d = tag(sim), l = [];
  for (let i = 0; i < 48; i++) { const h = i / 2, c = v ? planStelle(w, v, h + 0.01, d) : waehle(sim, w, h, (d * 48 + (i >> 1)) | 0), e = l.at(-1); if (e && e.was === c) e.bis = h + 0.5; else l.push({ von: h, bis: h + 0.5, was: c, name: v ? (c === P.ARBEIT ? beruf(w, v)?.[0] || 'Mal sehen' : c === P.HOBBY ? interessen(w)[hobbyNr(w, d)][0] : PLAN_NAME[c]) : TIER_NAME[c] }); }
  return l;
}
const hobbyNr = (w, d) => Math.floor(streu(w.id, d, 31) * 3);
// Während einer Lieblingsbeschäftigung steht in I.TUT 40 bis 42: welche der drei es ist. pauseVon macht daraus wieder den Plan-Schlüssel.
const H0 = 40, pauseVon = (q) => (q[I.TUT] >= H0 ? P.HOBBY : q[I.TUT]), hobbyVon = (w) => interessen(w)[w.ich[I.TUT] - H0];
export { pauseVon };
const NAH = 13 / WEGDAUER, ZU_WEIT = (7 / WEGDAUER) ** 2, weit2 = (w) => (w.zx - w.x) ** 2 + (w.zz - w.z) ** 2, bleib = (w) => { w.zx = w.x; w.zz = w.z; };
const m50 = (x) => (x - 50) / 50;

// ---------- Die Neigung auf das Kultur-Netz ----------
// Zählt zu den sechs Ausgaben dazu, wie willenskraft in charakter.js. knapp: 0 satt bis 1 Hungersnot, dann tritt der Plan zurück.
// ruf: wie stark Gott gerade etwas will, dann zählt der eigene Plan weniger
export function neigung(sim, w, aus, v = sim.volk(w.volk), knapp = 0, ruf = 0) {
  const q = w.ich; if (!q || w.linie === 1) return; const d = tag(sim), p = planStelle(w, v, uhr(sim), d), k = (1 - 0.85 * klemme(knapp)) * (v.imKrieg ? 0.55 : 1) * (1 - 0.7 * klemme(ruf)), z = w.char ? 0.4 : 1;      // Charaktere färben ihr Netz schon selbst
  aus[0] += m50(q[I.GENUSS]) * 0.2; aus[1] += m50(q[I.ORDNUNG]) * 0.25 + m50(q[I.FLEISS]) * 0.35; aus[2] += m50(zug(w, I.NEUGIER)) * 0.6 * z; aus[3] += m50(zug(w, I.TREUE)) * 1.5 * z; aus[4] += m50(q[I.GESELLIG]) * 0.6 - m50(q[I.FLEISS]) * 0.2; aus[5] += m50(zug(w, I.MUT)) * (v.imKrieg ? 0.9 : 0.6) * z;
  if (q[I.ALLEIN] > 60) aus[4] += (q[I.ALLEIN] - 60) * 0.03 * k;
  if (p === P.ARBEIT) { const b = beruf(w, v); if (b) { aus[b[1]] += ((b[1] === 4 ? 1.2 : 2.4) + q[I.FLEISS] * 0.018) * k; if (b[1] !== 4) aus[4] -= 1.6 * k; } else aus[4] -= 0.8 * k; }      // Geplaudert wird nach Feierabend
  else if (p === P.HOBBY || p === P.SPIEL) aus[interessen(w)[hobbyNr(w, d)][3]] += 0.7 * k;
  else if (p === P.ANDACHT) aus[3] += 3 * k; else if (p === P.LERNEN) aus[2] += 3 * k; else if (p === P.HELFEN) { aus[0] += 1.1 * k; aus[1] += 0.9 * k; } else if (p === P.MARKT) aus[4] += 3.2 * k;
  else if (p === P.BESUCH || p === P.FEUER || p === P.WIRTSHAUS || p === P.FAMILIE || p === P.ERZAEHLEN) aus[4] += 3.4 * k;
  if (w.alter < KIND && p !== P.HELFEN) { aus[0] -= 1.2 * k; aus[1] -= 1.4 * k; }      // Kinder werden nicht zur Arbeit geschickt
}
export const KIND = 130;

// ---------- Pausen: Schlaf, Essen, Muße ----------
// Sie treten gegen die sechs Taten des Netzes an. Je lauter das Netz (oder Gottes Wort) eine Tat will, desto eher fällt die Pause aus.
const IM_HAUS = []; IM_HAUS[P.SCHLAF] = IM_HAUS[P.MAHL] = IM_HAUS[P.WASCHEN] = true;
const REST = []; REST[P.SCHLAF] = 260; REST[P.MAHL] = 16; REST[P.HOBBY] = 34; REST[P.SPIEL] = 30; REST[P.RUHE] = 24; REST[P.WASCHEN] = 8; REST[P.WARTUNG] = 30;
// Was im Plan steht, dauert so lange wie im Plan. [mindestens, höchstens]
const PLANREST = []; PLANREST[P.MAHL] = [6, 26]; PLANREST[P.HOBBY] = [16, 60]; PLANREST[P.SPIEL] = [16, 50]; PLANREST[P.RUHE] = [12, 44]; PLANREST[P.WASCHEN] = [5, 14];
// ruf: wie stark Gott gerade etwas von diesem Menschen will, 0 bis 1 (Kraft der Stimme mal Glaube). Dann bleibt der Löffel liegen.
export function pausiert(sim, w, v, aus, knapp = 0, ruf = 0) {
  const q = w.ich; if (!q) return false; const d = tag(sim), h = uhr(sim); let p = planStelle(w, v, h, d); const dauer = planRest * STUNDE, kind = w.alter < KIND; if (w.linie !== 1 && heimweg(sim, w, v, h, d, p)) p = P.SCHLAF;
  if (w.linie === 1) { if (p !== P.WARTUNG || streu(w.id, sim.takt, 41) > 0.7) return false; q[I.TUT] = P.WARTUNG; w.rest = REST[P.WARTUNG]; ortFuer(sim, w, v, 'haus'); return true; }
  const m = q[I.MUEDE], lang = q[I.LANG], not = klemme(knapp); let L = -9, was = 0; const nimm = (c, l) => { if (l > L) { L = l; was = c; } };
  nimm(P.SCHLAF, p === P.SCHLAF ? 1.7 + (m - 30) * 0.06 : p === P.RUHE ? (m - 40) * 0.05 : (m - 93) * 0.35);
  if (v.nahrung > v.pop * 0.08) nimm(P.MAHL, p === P.MAHL ? 4.4 + (1 - w.e) * 4 + (q[I.GENUSS] - 50) * 0.07 : (0.52 - w.e) * 20 + Math.max(0, q[I.GENUSS] - 60) * 0.03);
  if (p === P.HOBBY) nimm(P.HOBBY, 3.9 + (lang - 30) * 0.02 - not * 6 - m50(q[I.FLEISS]) * 1.2); else if (p === P.SPIEL) nimm(P.SPIEL, 5 + (q[I.FROHSINN] - 50) * 0.02 - not * 3); else if (kind && p !== P.SCHLAF && p !== P.MAHL && p !== P.LERNEN && p !== P.FEUER) nimm(P.SPIEL, (p === P.HELFEN ? 1.6 : 2.6) + (q[I.FROHSINN] - 50) * 0.02 - not * 3); else nimm(P.HOBBY, (lang - 88) * 0.12 - not * 4 - m50(q[I.FLEISS]));
  if (p === P.RUHE) nimm(P.RUHE, 3.4 + (50 - q[I.FLEISS]) * 0.04 - not * 5); else if (p === P.WASCHEN) nimm(P.WASCHEN, 3 + (q[I.ORDNUNG] - 50) * 0.07 - not * 4); if (v.imKrieg && was !== P.SCHLAF && was !== P.MAHL) L -= 1.2; L -= ruf * (was === P.SCHLAF ? 5 : 9);
  let a = aus[0]; for (let i = 1; i < 6; i++) if (aus[i] > a) a = aus[i]; let s = 0; for (let i = 0; i < 6; i++) s += Math.exp(aus[i] - a); a += Math.log(s);
  if (streu(w.id, sim.takt, 42) > 1 / (1 + Math.exp(a - L - 1.4))) return false;      // 1,4: Eine Pause konkurriert mit dem Schnitt der Taten, nicht mit ihrer Summe
  if (was === P.SCHLAF && w.band && w.band[BAND.SPRICHT] > sim.takt) return false;      // erst ausreden, dann schlafen
  const pr = was === p ? PLANREST[was] : null; q[I.TUT] = was; w.rest = pr ? klemme(Math.round(dauer * (was === P.MAHL ? 0.2 + q[I.GENUSS] * 0.012 : 1)), pr[0], pr[1]) : REST[was]; w.tat = -1; w.grund = 'plan';
  if (w.band) w.band[BAND.DA] = w.band[BAND.TUER] = 0;
  // Gegessen und gerastet wird, wo man gerade ist, wenn das Haus zu weit weg liegt: Wege kosten sonst den halben Tag
  if (was === P.HOBBY) {      // Liegt der Lieblingsort heute zu weit weg, kommt eine andere Liebhaberei dran
    const n = hobbyNr(w, d); let k = n; for (let i = 0; i < 3; i++) { k = (n + i) % 3; ortFuer(sim, w, v, interessen(w)[k][4]); if (weit2(w) < NAH * NAH) break; } if (weit2(w) > 4 * NAH * NAH) bleib(w); q[I.TUT] = H0 + k;      // Ist alles zu weit, tut man es, wo man ist
  } else if (was === P.SCHLAF) { ortFuer(sim, w, v, 'haus'); if (weit2(w) > 2500) bleib(w); }      // Nur wer wirklich weit weg ist, schläft unter freiem Himmel
  else { ortFuer(sim, w, v, was === P.SPIEL ? 'platz' : was === P.RUHE ? (v.stufe ? 'haus' : 'feuer') : was === P.MAHL && !(v.stufe > 0) ? 'feuer' : 'haus'); if (weit2(w) > ZU_WEIT) bleib(w); }
  return true;
}
// Ein Takt Pause. gehe: schreite aus volk.js. Rückgabe false, wenn sie vorbei ist.
export function raste(sim, w, v, gehe) {
  const q = w.ich, t = pauseVon(q); if (!t) return false; const b = w.band, da = !!b && b[BAND.DA] === sim.takt - 1 || gehe(sim, w, v), voll = (sim.takt + w.id) % STUNDE === 0;
  if (!da) { w.rest -= 0.15; if (w.rest > 0 && !((t === P.HOBBY || t === P.RUHE) && (sim.takt + w.id) % 8 === 0 && (neueStelle(sim, w, v) || heimweg(sim, w, v, uhr(sim), tag(sim), stelle)))) return true; q[I.TUT] = 0; return false; }
  if (b) b[BAND.DA] = sim.takt; w.rest--; w.tempo = 0; if (IM_HAUS[t] && w.haus) {      // Wer drinnen ist, wird nicht gezeichnet
    const K = karte(sim); if (b && b[BAND.TUER] === w.haus && b[BAND.TUER_BAU] === K.bau) w.drin = w.haus; else {      // schon drin, und am Ort hat sich nichts geändert
    const x = K.haus.get(w.haus), h = x && !x.ruine ? x : null, e = h ? (h.x - w.x) ** 2 + (h.z - w.z) ** 2 : 0; if (h && (K.nr.has(h.id) ? K.abstand(K.nr.get(h.id), w.x, w.z) < 0.75 : e < (PLATZ[h.typ] + 0.75) ** 2)) { w.drin = h.id; if (b) { b[BAND.TUER] = h.id; b[BAND.TUER_BAU] = K.bau; } } else if (h && voll && t === P.SCHLAF && e < 2500) { ortFuer(sim, w, v, 'haus'); if (b) b[BAND.DA] = 0; } }      // umgezogen oder unterwegs eingeschlafen: auf und heim
  }
  if (t === P.SCHLAF) {
    if ((sim.takt + w.id) % 5 === 0 && q[I.MUEDE] < 45) { const p = planStelle(w, v, uhr(sim), tag(sim)); if (p !== P.SCHLAF || voll && q[I.MUEDE] < 5 && planRest < 0.6 + q[I.FLEISS] * 0.026) w.rest = 0; }      // Ausgeschlafen: Wer fleißig ist, steht vor dem Wecker auf
  } else if (t === P.MAHL) { if (w.e < 0.95 && v.nahrung > 0.05) { const x = Math.min(0.05, v.nahrung, 1 - w.e); w.e += x; v.nahrung -= x; if (w.rest < 1 && w.e < 0.95 && v.nahrung > 1) w.rest = 1; } }      // Vom Tisch steht auf, wer satt ist
  else if ((t === P.HOBBY || t === P.RUHE) && (sim.takt + w.id) % 8 === 0 && (neueStelle(sim, w, v) || heimweg(sim, w, v, uhr(sim), tag(sim), stelle))) w.rest = 0;      // Im Plan steht jetzt etwas anderes, oder es ist Zeit für den Heimweg
  if (w.rest > 0) return true;
  if (t === P.HOBBY) { const n = hobbyVon(w); q[I.LANG] = Math.max(0, q[I.LANG] - 45); if (w.koennen) w.koennen[n[3]] = klemme(w.koennen[n[3]] + 0.012 * lernkraft(w, n[3]) * (1 - w.koennen[n[3]])); v.stimmung = klemme(v.stimmung + 0.0006); }
  else if (t === P.SPIEL) { q[I.LANG] = Math.max(0, q[I.LANG] - 30); q[I.ALLEIN] = Math.max(0, q[I.ALLEIN] - 20); } else if (t === P.MAHL) q[I.ALLEIN] = Math.max(0, q[I.ALLEIN] - 8); else if (t === P.RUHE) { q[I.MUEDE] = Math.max(0, q[I.MUEDE] - 6); q[I.LANG] = Math.min(100, q[I.LANG] + 4); }
  q[I.TUT] = 0; return false;
}
// Beginnt im Plan gerade etwas Neues? Dann lässt man die Arbeit liegen, die Ordentlichen eher als die anderen. Wird alle 8 Takte gefragt.
// true: w soll aufhören und neu wählen. Was bis dahin geschafft ist, zählt (siehe geschafft)
const WEICHT = []; for (const c of [P.SCHLAF, P.MAHL, P.HOBBY, P.BESUCH, P.MARKT, P.FEUER, P.WIRTSHAUS, P.ANDACHT, P.FAMILIE, P.LERNEN, P.SPIEL, P.ERZAEHLEN, P.RUHE, P.WASCHEN]) WEICHT[c] = true;
// Wer weit weg ist, geht so früh los, dass er zur Schlafenszeit daheim ist, höchstens eine Dreiviertelstunde vorher. h: Stunde
// Mehr nicht: Im Gehen dauert fast jeder Weg länger, und wer den ganzen anrechnet, liegt schon am Abend im Bett. Nachteulen verloren so ihre wachen Stunden vor Mitternacht
// Ist die Schlafenszeit da und er noch unterwegs, beeilt er sich (zuSpaet, für volk.js)
export const zuSpaet = (sim, w, v) => !!w.ich && w.ich[I.TUT] === P.SCHLAF && planStelle(w, v, uhr(sim), tag(sim)) === P.SCHLAF;
function heimweg(sim, w, v, h, d, p) { if (p === P.SCHLAF || planRest > 4 || w.ich[I.MUEDE] < 40) return false; const x = karte(sim).haus.get(w.haus); if (!x || x.ruine) return false; const z = h + Math.min(0.75, Math.hypot(x.x - w.x, x.z - w.z) / (GEHEN * STUNDE)); return planStelle(w, v, z % 24, z >= 24 ? d + 1 : d) === P.SCHLAF; }
let stelle = 0;
// Hat in den letzten acht Takten eine neue Stelle im Plan begonnen? Welche, steht in stelle
function neueStelle(sim, w, v) { const h = uhr(sim), d = tag(sim); stelle = planStelle(w, v, h, d); const rest = planRest; if (rest < 0.3) return false; const vor = h - 8 / STUNDE; if (planLang > 8 / STUNDE + 1e-6 && vor >= 0) return false; const p = stelleIm(w, v, vor < 0 ? vor + 24 : vor, vor < 0 ? d - 1 : d); planRest = rest; return p !== stelle; }
export function unterbrich(sim, w, v) {
  const q = w.ich; if (!q || w.linie === 1 || v.hungersnot || v.imKrieg && w.tat === 5) return false; if (!neueStelle(sim, w, v)) { if (heimweg(sim, w, v, uhr(sim), tag(sim), stelle)) return true; return false; } const p = stelle; if (!WEICHT[p]) return false;
  if (p === P.LERNEN && w.tat === 2 || p === P.ANDACHT && w.tat === 3 || PLAN_TAT[p] === 4 && w.tat === 4) return false;
  if (streu(w.id, sim.takt, 43) > 0.76 + m50(q[I.ORDNUNG]) * 0.16 - m50(q[I.FLEISS]) * 0.12 + (p === P.MAHL ? m50(q[I.GENUSS]) * 0.2 + 0.1 : 0)) return false;
  return true;
}
// Nach der Wahl einer Tat: Was der Plan befristet, dauert so lange wie dort. w.band merkt sich, wie lange die Tat dauern soll und wie lange eine ganze dauern würde
export function tatDauer(sim, w, v, a) {
  const b = w.band; if (b) b[BAND.GANZ] = Math.round(w.rest); if (a === 4 && w.ich) { const p = planStelle(w, v, uhr(sim), tag(sim)); if (PLAN_TAT[p] === 4) w.rest = klemme(Math.round(planRest * STUNDE), 16, 44); } if (b) b[BAND.DAUER] = Math.round(w.rest);
}
// Welcher Teil einer ganzen Tat ist getan? Eine halbe Schicht bringt den halben Ertrag
export const geschafft = (w) => { const b = w.band; return b && b[BAND.GANZ] > 0 ? klemme((b[BAND.DAUER] - Math.max(0, w.rest)) / b[BAND.GANZ], 0, 1.4) : 1; };
// Jeder Takt, ganz am Anfang von lebeMensch: Bedürfnisse wachsen einmal je Stunde
export function alltag(sim, w) {
  const q = w.ich; if (!q || (sim.takt + w.id) % STUNDE) return; const t = pauseVon(q), sch = t === P.SCHLAF && w.tempo < 0.05;
  if (w.linie !== 1) q[I.MUEDE] = klemme(q[I.MUEDE] + (sch ? -13 : w.alter < 130 ? 6 : 5), 0, 100);
  if (!sch) { q[I.ALLEIN] = klemme(q[I.ALLEIN] + (w.tat === 4 ? -22 : w.betet ? -8 : 1 + q[I.GESELLIG] * 0.05), 0, 100); q[I.LANG] = klemme(q[I.LANG] + (t === P.HOBBY || t === P.SPIEL ? -6 : 2 + (q[I.NEUGIER] + q[I.FROHSINN]) * 0.02), 0, 100); }
  if ((sim.takt + w.id) % TAG < STUNDE) verblasse(w);
}
// Schlafende brauchen nur die halbe Kraft
export const verbrauch = (w) => (w.ich && w.ich[I.TUT] === P.SCHLAF && w.tempo < 0.05 ? 0.5 : 1);

// ---------- Wohin? ----------
// Je Ort einmal gesucht und gemerkt, nicht gespeichert: nach dem Laden entsteht es gleich wieder
const STELLEN = new WeakMap();
function stellen(sim, v, o) {
  let s = STELLEN.get(o); if (s && s.x === o.x && s.z === o.z && s.n === v.haeuser.length) return s; s = { x: o.x, z: o.z, n: v.haeuser.length, ufer: null, berg: null, wald: null, feld: null, kueste: [] };
  const W = sim.welt; let bu = 9, bb = -9, bw = -9;
  for (let r = 4; r < 17; r += 2) for (let a = 0; a < 6.28; a += 0.45) { const x = o.x + Math.cos(a) * r, z = o.z + Math.sin(a) * r, h = W.h(x, z) - W.meer; if (h < 0.05 || h > 13 || !W.drin(x, z)) continue; const u = Math.abs(h - 0.35) + r * 0.03; if (h < 1.2 && u < bu) { bu = u; s.ufer = [x, z]; } if (h - r * 0.08 > bb) { bb = h - r * 0.08; s.berg = [x, z]; } const g = W.grenze[W.zelle(x, z)] - Math.abs(r - 11) * 0.03; if (h > 1 && g > bw) { bw = g; s.wald = [x, z]; } }
  // Anlegestellen rundum, auch etwas weiter weg: je Richtung die nächste
  for (let a = 0; a < 6.28; a += 0.3) for (let r = 3; r < 32; r += 1) { const x = o.x + Math.cos(a) * r, z = o.z + Math.sin(a) * r; if (!W.drin(x, z)) break; const h = W.h(x, z) - W.meer; if (h < -0.3) break; if (h < 0.9 && h > 0.12) { s.kueste.push([x, z, r]); break; } } s.kueste.sort((a, b) => a[2] - b[2]); if (s.kueste.length > 8) s.kueste.length = 8;
  for (const h of v.haeuser) if ((h.typ === 'feld' || h.typ === 'vieh') && h.bau >= 1 && (h.x - o.x) ** 2 + (h.z - o.z) ** 2 < 400) { s.feld = [h.x, h.z]; break; } STELLEN.set(o, s); return s;
}
// Wer geht, arbeitet in der Nähe: dieselben Plätze, aber rund ums eigene Haus gesucht und nur so weit, wie man an einem Morgen kommt.
// Je Haus einmal gesucht und gemerkt wie oben. kueste: die nächsten Uferstellen; gibt es keine, fischt hier niemand (siehe beruf)
const UMS_HAUS = new WeakMap(), REICH = 7.5;
function umsHaus(sim, h) {
  const K = karte(sim); let s = UMS_HAUS.get(h); if (s && s.x === h.x && s.z === h.z && s.bau === K.bau) return s; s = { x: h.x, z: h.z, bau: K.bau, berg: null, wald: null, ufer: null, kueste: [] };      // wo ein Haus oder Fels steht, arbeitet niemand
  const W = sim.welt; let bb = -9, bw = -9;
  for (let r = 1.5; r <= REICH; r += 1.5) for (let a = 0; a < 6.28; a += 0.45) { const x = h.x + Math.cos(a) * r, z = h.z + Math.sin(a) * r, q = W.h(x, z) - W.meer; if (q < 0.05 || q > 13 || !W.drin(x, z) || K.bei(x, z)) continue; if (q - r * 0.2 > bb) { bb = q - r * 0.2; s.berg = [x, z]; } const g = W.grenze[W.zelle(x, z)] - r * 0.05; if (q > 1 && g > bw) { bw = g; s.wald = [x, z]; } }
  for (let a = 0; a < 6.28; a += 0.3) for (let r = 0.5; r <= REICH; r += 0.5) { const x = h.x + Math.cos(a) * r, z = h.z + Math.sin(a) * r; if (!W.drin(x, z)) break; const q = W.h(x, z) - W.meer; if (q < -0.3) break; if (q < 0.9 && q > 0.12 && !K.bei(x, z)) { s.kueste.push([x, z, r]); break; } } s.kueste.sort((a, b) => a[2] - b[2]); if (s.kueste.length > 3) s.kueste.length = 3; s.ufer = s.kueste[0] || null;
  UMS_HAUS.set(h, s); return s;
}
const daheim = (sim, w) => { const h = w.haus ? karte(sim).haus.get(w.haus) : null; return h && !h.ruine ? h : null; };
// Die nächste Uferstelle vom eigenen Haus aus, [x, z, Abstand] oder null: Dort sammelt, wer am Wasser wohnt (volk.js)
export const uferDaheim = (sim, w) => { const h = daheim(sim, w); return h ? umsHaus(sim, h).ufer : null; };
export const hausVon = (w, v) => { if (w.haus) for (const h of v.haeuser) if (h.id === w.haus) return h.ruine ? null : h; return null; };
const heimatort = (v, w) => { if (v.orte) for (const o of v.orte) if (o.id === w.heim) return o; return v.orte?.[0] || v; };
export function ortFuer(sim, w, v, wo) {
  const o = heimatort(v, w); let x = o.x, z = o.z, r = 1.4 + (w.id % 5) * 0.45; const a = w.id * 2.39996 + tag(sim);
  // In einer großen Stadt ist die Ortsmitte zu weit: Feuer und Platz sind dann die im eigenen Viertel
  if (wo === 'feuer' || wo === 'platz') { const h = daheim(sim, w); if (h && (h.x - o.x) ** 2 + (h.z - o.z) ** 2 > ERREICHBAR ** 2) { x = h.x; z = h.z; } }
  const haus = wo === 'haus' ? hausVon(w, v) : null; if (haus) { x = haus.x; z = haus.z; r = 0.25 + (w.id % 4) * 0.18; }
  else if (wo === 'haus' || wo === 'feuer' || wo === 'platz') r = wo === 'platz' ? 3 + (w.id % 6) * 0.6 : 1.7 + (w.id % 4) * 0.5;
  else { const typ = wo === 'wirtshaus' ? 'markt' : wo === 'werkstatt' ? 'werkstatt' : null, s = stellen(sim, v, o), h0 = typ ? null : daheim(sim, w), p = typ ? null : h0 && umsHaus(sim, h0)[wo] || s[wo]; if (p) { x = p[0]; z = p[1]; r = 0.6 + (w.id % 7) * 0.6; } else if (typ) for (const h of v.haeuser) if (h.typ === typ && h.bau >= 1 && !h.ruine && (h.x - o.x) ** 2 + (h.z - o.z) ** 2 < ERREICHBAR ** 2) { x = h.x; z = h.z; r = 2; break; } }
  w.zx = x + Math.cos(a) * r; w.zz = z + Math.sin(a) * r; const h = sim.welt.h(w.zx, w.zz) - sim.welt.meer; if (h < -0.2 || h > 14) { w.zx = x; w.zz = z; }
}
// Wo arbeitet dieser Beruf? Ein Platz in der Landschaft oder die passenden Gebäude, das beste zuerst
const FELDER = ['feld'], BAUSTELLE = null, WERKSTATT = ['werkstatt', 'fabrik'], SCHULE = ['schule'], TEMPEL = ['tempel', 'denkmal'];
const ARBEITSORT = {
  Fischfang: 'kueste', Algenzucht: 'kueste', Werft: 'kueste', Seefahrt: 'kueste', Feldarbeit: FELDER, Landtechnik: FELDER, Gewächshaus: FELDER, Viehhaltung: ['vieh'], Müllerei: ['muehle'], Bäckerei: ['muehle', 'markt'], Obstgarten: 'wald', Sammeln: 'wald', Waldhut: 'wald', Kräuterkunde: 'wald',
  Hüttenbau: BAUSTELLE, Steinmetzarbeit: BAUSTELLE, Zimmerei: BAUSTELLE, Baustelle: BAUSTELLE, Töpferei: WERKSTATT, Schmiede: WERKSTATT, Ziegelei: WERKSTATT, Robotermontage: ['fabrik', 'werkstatt'], Fabrik: ['fabrik', 'werkstatt', 'kraftwerk'], 'Nachtschicht in der Fabrik': ['fabrik', 'werkstatt', 'kraftwerk'],
  Schule: SCHULE, Schreibstube: SCHULE, Bibliothek: SCHULE, Labor: SCHULE, Rechenzentrum: SCHULE, Erfinderwerkstatt: ['werkstatt', 'schule'], Sternwarte: 'berg', Raumfahrtzentrum: ['startrampe', 'schule'], Tempeldienst: TEMPEL, Nachtgebet: TEMPEL, Glockendienst: TEMPEL, Seelsorge: TEMPEL,
  Krankenpflege: ['klinik'], 'Klinik im Nachtdienst': ['klinik'], Markthandel: ['markt'], Wirtshaus: ['markt'], Rathaus: ['rathaus'], Regieren: ['rathaus'], Theater: ['arena', 'markt'], Post: ['rathaus', 'markt'], Wachdienst: ['turm'], Nachtwache: ['turm'], Feuerwehr: ['werkstatt'], Rettungsdienst: ['klinik'],
};
// Ist es die eigene Arbeit, geht man dorthin, wo sie getan wird. true: w.zx, w.zz sind gesetzt. Gibt es den Ort nicht, sucht volk.js selbst
export function arbeitsort(sim, w, v, a) {
  if (!w.ich || w.alter < KIND) return false; pruefeWeit(sim, w, v);
  for (let i = 0; i < 5; i++) { const da = ortDesFachs(sim, w, v, a); if (da !== null) return da; } return false;      // null: Dieses Fach liegt zu weit, das nächste ist dran
}
function ortDesFachs(sim, w, v, a) {
  const b = beruf(w, v); if (!b || b[1] !== a || a === 4 && b !== FUEHRUNG && planStelle(w, v, uhr(sim), tag(sim)) !== P.ARBEIT) return false; const wo = ARBEITSORT[b[0]]; if (!wo) return false;
  const p = platzFuers(sim, w, v, wo); if (!p) return p === null && !zuWeit(w, b[0]) ? zuWeitWeg(w, b[0]) : false;      // ab jetzt ein anderes Fach
  const { x, z, r0, r1, nah } = p, u = streu(w.id, tag(sim), 47);
  for (let i = 0; i < 6; i++) { const c = (u * 7 + i * 1.1 + w.id * 2.4) % 6.283, r = r0 + (r1 - r0) * streu(w.id, sim.takt + i, 49), px = x + Math.cos(c) * r, pz = z + Math.sin(c) * r, h = sim.welt.h(px, pz) - sim.welt.meer; if (h < 0.05 || h > 14 || wo === 'kueste' && h > 1.05 || nah && typeof wo === 'string' && karte(sim).bei(px, pz)) continue; w.zx = px; w.zz = pz; return true; }
  w.zx = x; w.zz = z; return true;
}
// Der Arbeitsplatz für wo aus ARBEITSORT: Mitte und Umkreis. null: vom eigenen Haus aus zu weit, false: gibt es im Ort nicht
function platzFuers(sim, w, v, wo) {
  const o = heimatort(v, w), u = streu(w.id, tag(sim), 47); let x, z, r0 = 0.3, r1 = 1.6, n = 0;
  const h0 = daheim(sim, w), n0 = h0 ? umsHaus(sim, h0) : null;
  if (typeof wo === 'string') { const s = stellen(sim, v, o); if (wo === 'kueste' && n0 && !n0.kueste.length) return null;
    const p = wo === 'kueste' ? (n0 ? n0.kueste[Math.floor(u * n0.kueste.length)] : s.kueste[Math.floor(u * Math.min(s.kueste.length, 5))]) : n0 && n0[wo] || s[wo]; if (!p) return false; x = p[0]; z = p[1]; if (wo === 'kueste') r1 = 1.1; else r1 = n0 && n0[wo] ? 2 : 3.5; }
  // Gebäude: das nächste vom eigenen Haus aus, mit etwas Eigensinn
  else { for (const typ of wo) { let best = null, bw = 1e9; for (const h of v.haeuser) { if (h.typ !== typ || h.bau < 1 || h.ruine) continue; const e = (h.x - o.x) ** 2 + (h.z - o.z) ** 2; if (h.ort !== w.heim && e > ERREICHBAR ** 2 || h0 && (h.x - h0.x) ** 2 + (h.z - h0.z) ** 2 > 4 * ERREICHBAR ** 2) continue; const g = (h0 ? Math.hypot(h.x - h0.x, h.z - h0.z) : Math.sqrt(e)) + (h.ort === w.heim ? 0 : 25) + streu(w.id, h.id, 48) * 14 / WEGDAUER; if (g < bw) { bw = g; best = h; } } if (best) { x = best.x; z = best.z; n = PLATZ[typ] ?? 1.5; if (wo !== FELDER) { r0 = n + 0.15; r1 = n + 1.1; } break; } } if (x === undefined) return h0 ? null : false; }
  return { x, z, r0, r1, nah: !!n0 };
}
// Wer am Wasser fischt, fischt, egal wie viel Gras dort wächst
// Gefragt ist das Fach ohne Rücksicht auf den Weg: Wohnt ein Fischer zu weit vom Meer, sucht er in der Nähe seines Hauses, angelt dabei in Bach und Tümpel und bringt weiter Fisch heim. Sonst fehlte den frühen Völkern der Fisch,
// der sie durch die Hungerjahre trägt (nahrung.js: ZEHRT)
export const fischt = (w, v) => { const b = beruf(w, v, true); return !!b && ARBEITSORT[b[0]] === 'kueste' && b[1] === 0; };
// Wohin mit der Tat „Gemeinschaft“? Der Plan kennt den Ort. Wen man besucht, weiß der Baustein Beziehungen:
// zielPerson(sim, w, tat) liefert ein Wesen oder null, tat ist 'besuch' oder 'familie'. Ohne diese Funktion gilt w.freund.
// Rückgabe false: Der Plan hat keinen Vorschlag, volk.js sucht selbst einen Platz.
export function trefft(sim, w, v, zielPerson = null) {
  if (!w.ich) return false; const p = planStelle(w, v, uhr(sim), tag(sim));
  if (p === P.BESUCH || p === P.FAMILIE) {
    let o = zielPerson?.(sim, w, p === P.BESUCH ? 'besuch' : 'familie') || null; if (!o && p === P.BESUCH && w.freund) sim.nachbarn(w.x, w.z, (x) => { if (x.id === w.freund && !x.tot) o = x; }, 24 / WEGDAUER);
    if (!o || o.tot || o.volk < 0) { if (p === P.BESUCH) return false; ortFuer(sim, w, v, 'haus'); return true; }
    const zv = o.volk === v.id ? v : sim.volk(o.volk), h = zv && hausVon(o, zv), a = w.id * 2.39996; if (h && (o.ich?.[I.TUT] || p === P.FAMILIE)) { w.zx = h.x + Math.cos(a) * 1.1; w.zz = h.z + Math.sin(a) * 1.1; } else { w.zx = o.x + Math.cos(a) * 0.9; w.zz = o.z + Math.sin(a) * 0.9; } return true;
  }
  const wo = p === P.FEUER || p === P.ERZAEHLEN ? 'feuer' : p === P.WIRTSHAUS || p === P.MARKT ? 'wirtshaus' : null; if (!wo) return false; ortFuer(sim, w, v, wo); return true;
}
// Die meisten Völker kommen am Nachmittag nach der Arbeit zur Andacht, manche gleich am Morgen. Was von Gott selbst ausgelöst ist, wartet nicht auf die Uhr.
// spaeter: gefragt ist die Zeit in so vielen Takten
export const andachtszeit = (sim, v = null, spaeter = 0) => { const h = (uhr(sim) + spaeter / STUNDE) % 24; return v && v.id % 4 === 3 ? h >= 6.5 && h < 8 : h >= 16 && h < 18; };

// ---------- Was tut es gerade? ----------
// Haltungen für die Darstellung: Arme 0 bis 1 gehoben, Knie 0 bis 1 gebeugt, Beugung des Rumpfs, Neigung des Körpers, dazu ein Takt: [was schwingt, Ausschlag, Tempo]
export const HALTUNG = {
  steht: { arme: 0, knie: 0, beug: 0, neig: 0 }, geht: { arme: 0, knie: 0, beug: 0, neig: 0 }, rennt: { arme: 0.1, knie: 0, beug: 0.12, neig: 0 }, schlaeft: { arme: 0.1, knie: 0, beug: 0.15, neig: -1.5, takt: ['hub', 0.012, 1.4] }, liegt: { arme: 0.75, knie: 0, beug: 0, neig: -1.5, takt: ['hub', 0.01, 1.2] },
  sitzt: { arme: 0, knie: 0.85, beug: 0.12, neig: 0, takt: ['beug', 0.04, 0.8] }, isst: { arme: 0.35, knie: 0.85, beug: 0.22, neig: 0, takt: ['arme', 0.14, 2.6] }, kniet: { arme: 0.3, knie: 1, beug: 0.4, neig: 0, takt: ['beug', 0.3, 1.3] }, redet: { arme: 0.16, knie: 0, beug: 0, neig: 0, takt: ['arme', 0.16, 3.1] },
  spielt: { arme: 0.5, knie: 0.1, beug: 0.1, neig: 0, takt: ['hub', 0.12, 6] }, tanzt: { arme: 0.55, knie: 0.1, beug: 0, neig: 0, takt: ['arme', 0.35, 5] }, hackt: { arme: 0.5, knie: 0.1, beug: 0.55, neig: 0, takt: ['beug', 0.35, 3.4] }, werkt: { arme: 0.3, knie: 0.1, beug: 0.4, neig: 0, takt: ['arme', 0.2, 5] }, bueckt: { arme: 0.1, knie: 0.3, beug: 0.85, neig: 0, takt: ['beug', 0.15, 1.8] },
  traegt: { arme: 0.42, knie: 0, beug: -0.08, neig: 0 }, angelt: { arme: 0.36, knie: 0.6, beug: 0.1, neig: 0, takt: ['arme', 0.03, 0.9] }, jagt: { arme: 0.25, knie: 0.35, beug: 0.3, neig: 0 }, klettert: { arme: 0.9, knie: 0.2, beug: -0.1, neig: 0, takt: ['arme', 0.1, 2.5] }, musiziert: { arme: 0.45, knie: 0, beug: 0, neig: 0, takt: ['beug', 0.08, 2.2] },
  trommelt: { arme: 0.3, knie: 0.85, beug: 0.2, neig: 0, takt: ['arme', 0.2, 9] }, malt: { arme: 0.6, knie: 0, beug: 0.05, neig: 0, takt: ['arme', 0.12, 2] }, schreibt: { arme: 0.28, knie: 0.85, beug: 0.35, neig: 0, takt: ['arme', 0.03, 6] }, liest: { arme: 0.36, knie: 0.85, beug: 0.22, neig: 0 }, kocht: { arme: 0.32, knie: 0, beug: 0.25, neig: 0, takt: ['arme', 0.08, 3] },
  dehnt: { arme: 0.95, knie: 0.15, beug: 0.5, neig: 0, takt: ['beug', 0.5, 0.5] }, bildschirm: { arme: 0.3, knie: 0.85, beug: 0.1, neig: 0 }, wacht: { arme: 0, knie: 0, beug: -0.05, neig: 0, takt: ['beug', 0.02, 0.6] }, waescht: { arme: 0.55, knie: 0.4, beug: 0.5, neig: 0, takt: ['arme', 0.15, 4] }, schaut: { arme: 0, knie: 0, beug: -0.22, neig: 0 }, laedt: { arme: 0, knie: 0, beug: 0.2, neig: 0 },
};
const TAT_HALTUNG = ['bueckt', 'werkt', 'liest', 'kniet', 'redet', 'jagt'], TIER_HALTUNG = ['frisst', 'schlaeft', 'ruht', 'trinkt', 'sonnt', 'putzt', 'spielt', 'ruht', 'geht', 'geht', 'ruft', 'steigt', 'sinkt', 'kreist'];
const PAUSE_HALTUNG = []; PAUSE_HALTUNG[P.SCHLAF] = 'schlaeft'; PAUSE_HALTUNG[P.MAHL] = 'isst'; PAUSE_HALTUNG[P.SPIEL] = 'spielt'; PAUSE_HALTUNG[P.RUHE] = 'sitzt'; PAUSE_HALTUNG[P.WASCHEN] = 'waescht'; PAUSE_HALTUNG[P.WARTUNG] = 'laedt';
// Nur die Haltung, ohne Text: für die Darstellung jeder Figur in jedem Bild
export function haltung(sim, w) {
  if (w.volk < 0) return w.ich ? (w.ich[I.TUT] === T.SCHLAF && w.tempo >= 0.05 ? 'geht' : TIER_HALTUNG[w.ich[I.TUT]]) : 'geht'; if (w.flieht) return 'rennt'; if (w.tempo > 0.05) return 'geht'; if (w.betet) return 'kniet'; if (w.schau || w.re) return 'schaut'; if (!w.ich) return 'steht'; const t = pauseVon(w.ich);
  if (t) return t === P.HOBBY ? hobbyVon(w)[5] : PAUSE_HALTUNG[t] || 'steht'; if (w.krank > 60) return 'liegt'; if (w.tat < 0) return 'steht'; const v = sim.volk(w.volk), p = planStelle(w, v, uhr(sim), tag(sim));
  if (p === P.ARBEIT) { const b = beruf(w, v); if (b && b[1] === w.tat) return b[5]; } if (w.tat === 4 && (p === P.FEUER || p === P.WIRTSHAUS || p === P.FAMILIE || p === P.ERZAEHLEN)) return 'sitzt'; return TAT_HALTUNG[w.tat];
}
const draussen = (w, v) => { const h = hausVon(w, v); return !!h && (h.x - w.x) ** 2 + (h.z - w.z) ** 2 > 9; };
const B = { was: '', text: '', pose: '' };
const SUCHT = { luft: ['Dreht noch eine Runde und sucht einen Platz für die Nacht.', 'Sucht einen Schlafplatz. Der erste war schon besetzt, der zweite zu hart.'], wasser: ['Sucht eine ruhige Stelle zum Schlafen, möglichst ohne Strömung und ohne Nachbarn.'], land: ['Sucht einen Schlafplatz und gähnt dabei jeden Busch an.', 'Dreht sich dreimal im Kreis. Gleich ist es der richtige Platz.'] };
const imMeer = (w) => { const g = gruppe(w); return g === 'raubfisch' || g === 'wal' || g === 'krake' || g === 'panzer'; };
const PLAN_SATZ = []; PLAN_SATZ[P.MARKT] = SAETZE.markt; PLAN_SATZ[P.BESUCH] = SAETZE.besuch; PLAN_SATZ[P.FEUER] = SAETZE.feuer; PLAN_SATZ[P.WIRTSHAUS] = SAETZE.wirtshaus; PLAN_SATZ[P.FAMILIE] = SAETZE.familie; PLAN_SATZ[P.ERZAEHLEN] = SAETZE.erzaehlen; PLAN_SATZ[P.ANDACHT] = SAETZE.andacht; PLAN_SATZ[P.LERNEN] = SAETZE.lernen; PLAN_SATZ[P.HELFEN] = SAETZE.helfen; PLAN_SATZ[P.RUHE] = SAETZE.ruhe; PLAN_SATZ[P.WASCHEN] = SAETZE.waschen;
const PLAN_TAT = []; PLAN_TAT[P.MARKT] = PLAN_TAT[P.BESUCH] = PLAN_TAT[P.FEUER] = PLAN_TAT[P.WIRTSHAUS] = PLAN_TAT[P.FAMILIE] = PLAN_TAT[P.ERZAEHLEN] = 4; PLAN_TAT[P.ANDACHT] = 3; PLAN_TAT[P.LERNEN] = 2;
const TAT_SATZ = [SAETZE.sucht, SAETZE.baut, SAETZE.forscht, SAETZE.betet, SAETZE.redet, SAETZE.jagt], TAT_WORT = ['Nahrung suchen', 'Bauen', 'Forschen', 'Beten', 'Unter Leuten', 'Auf der Jagd'];
// Was gerade geschieht, geht jedem Plan vor, in der Reihenfolge von lebeMensch: Unglück, Reise, Reaktion, Gespräch, Posse. Schlüssel in GERADE oder ''
const GESPRAECH = { flirt: 'flirt', liebe_ja: 'liebe', antrag_ja: 'liebe', paar: 'liebe', liebe_nein: 'rede', trennung: 'trennung', versoehnung: 'versoehnung', trost: 'trost', rivale: 'streit', eifersucht: 'streit' };
function rolleVon(z, r) {
  if (r.r === 'gaffer') return z.kl === 'u' ? 'gafft' : 'schautZu'; if (r.r === 'verletzt') return r.stabil ? 'versorgt' : 'verletzt'; if (r.r === 'drin') return z.phase < 2 && !z.feuer.length && !z.schutt ? 'mitten' : 'drin'; if (r.r === 'schwimmt') return r.nixe ? 'mitten' : 'schwimmt'; if (r.r === 'bord') return 'bord'; if (r.r === 'unterwegs') return 'bruch';
  if (r.r !== 'helfer') return 'mitten'; if (z.phase === 3) return z.kl === 'u' ? 'danach' : 'hilftMit'; if (r.held) return z.feuer.length ? 'rettetHaus' : 'hilft'; if (r.pflegt) return 'pflegt'; if (r.rudert) return 'rudert'; if (r.graebt) return 'graebt'; if (r.arbeit === 'löscht') return 'loescht'; if (r.arbeit === 'ufer') return 'ufer'; return z.kl === 'u' ? 'hilft' : 'hilftMit';
}
export function gerade(sim, w) {
  const re = w.re && sim.takt >= w.re.ab ? w.re : null;
  if (re?.zufall) { for (const z of sim.zufaelle || []) { const r = z.rollen[w.id]; if (r) return rolleVon(z, r); } for (const f of sim.fahrten || []) if (f.an.includes(w.id)) return sim.takt < f.ab ? 'einsteigen' : 'reise'; }
  if (re) { const k = re.was || re.art; return GERADE[k] ? k : 'staunen'; } if (w.flieht || w.betet || w.schau) return '';
  const b = w.band; if (b && b[BAND.SPRICHT] > sim.takt && !schlaeft(w)) { const g = sim.gespraeche?.find((q) => q.a === w.id || q.b === w.id); if (g) return g.k.startsWith('streit') ? 'streit' : GESPRAECH[g.k] || 'rede'; }
  if (w.posse) return GERADE[w.posse.art] ? w.posse.art : ''; return '';
}
// Was tut dieses Wesen gerade? { was: kurz, text: ganzer Satz, pose: Haltung }. Das Ergebnis wird wiederverwendet.
export function beschaeftigung(sim, w) {
  if (w.volk < 0 && w.ich && !w.schreck && w.ich[I.TUT] === T.SCHLAF && w.tempo >= 0.05) { const l = ART_RHYTHMUS[w.art] === 3 ? SUCHT.luft : w.form === 2 || imMeer(w) ? SUCHT.wasser : SUCHT.land; B.was = 'Sucht einen Schlafplatz'; B.text = l[Math.floor(streu(w.id, tag(sim), 52) * l.length)]; B.pose = haltung(sim, w); return B; }
  const d = tag(sim), h = uhr(sim), nimm = (l, salz) => l[Math.floor(streu(w.id, d * 31 + salz, 51) * l.length)], setze = (was, text) => { B.was = was; B.text = text; return B; }; B.pose = haltung(sim, w); const q = w.ich;
  if (!q) return setze('Unterwegs', SAETZE.weg[0]);
  if (w.volk < 0) { if (w.schreck) return setze('Erschrocken', nimm(SAETZE.flucht, 1)); const t = q[I.TUT], g = GRUPPEN_SAETZE[gruppe(w)], l = g?.[t] || (gruppe(w) === 'kolonie' && GRUPPEN_SAETZE.zelle[t]) || TIER_SAETZE[t]; return setze(TIER_NAME[t], nimm(l, t * 7 + (h / 4 | 0))); }
  const v = sim.volk(w.volk); { const k = gerade(sim, w); if (k) { const G_ = GERADE[k], o = G_[0].includes('{') ? finde(sim, w.band[BAND.MIT])?.name || 'jemandem' : '', s = nimm(G_[1], 60 + (h | 0)); return setze(o ? G_[0].replace('{B}', o) : G_[0], o ? s.replace('{B}', o) : s); } }
  if (w.flieht) return setze('Auf der Flucht', nimm(SAETZE.flucht, 2)); if (w.betet && !w.schau) return setze('Andacht', nimm(SAETZE.gebet, 3)); if (w.schau) return setze('Sieht dich an', nimm(SAETZE.schau, 4));
  const t = pauseVon(q), st = v?.stufe || 0;
  if (t) {
    const weg = w.tempo > 0.05;
    if (t === P.SCHLAF) return weg ? setze('Auf dem Weg ins Bett', 'Geht schlafen und gähnt dabei alle anderen an.') : h > 10 && h < 17 && planStelle(w, v, h, d) !== P.SCHLAF ? setze('Mittagsschlaf', nimm(SAETZE.tagschlaf, 5)) : setze('Schläft', nimm(w.haus && draussen(w, v) ? SAETZE.schlafMuede : w.haus ? SAETZE.schlaf : st < 1 ? SAETZE.schlafFrueh : SAETZE.schlafMuede, 6));
    if (t === P.MAHL) return setze(h < 10 ? 'Frühstück' : h < 16 ? 'Mittagessen' : 'Abendessen', weg ? 'Folgt der Nase zum Essen.' : nimm(h < 10 ? SAETZE.frueh : h < 16 ? SAETZE.mahl : SAETZE.abend, 7 + (h / 6 | 0)));
    if (t === P.HOBBY) { const n = hobbyVon(w); return setze(n[0], weg ? 'Ist auf dem Weg zur Lieblingsbeschäftigung und geht deshalb schneller als zur Arbeit.' : INTERESSE_SATZ(sim, w, n)); }
    if (t === P.SPIEL) return setze('Spielt', nimm(SAETZE.spielen, 8 + (h / 3 | 0))); if (t === P.WARTUNG) return setze('Wartung', nimm(SAETZE.wartung, 9)); return setze(PLAN_NAME[t], nimm(t === P.RUHE ? SAETZE.ruhe : SAETZE.waschen, 10));
  }
  if (w.tat < 0 && (v?.andacht > 0 || v?.ruf > 0) && w.kommt && w.tempo > 0.05) return setze(GERADE.zurAndacht[0], nimm(GERADE.zurAndacht[1], 21)); if (w.krank) return setze('Krank', nimm(SAETZE.krank, 11)); if (w.tat < 0) return w.tempo > 0.05 ? setze('Unterwegs', nimm(SAETZE.weg, 12)) : setze('Überlegt', nimm(SAETZE.ueberlegt, 12 + (h | 0))); const p = planStelle(w, v, h, d), b = beruf(w, v);
  if (w.tat === 5 && v.imKrieg) return setze('Im Kampf', nimm(SAETZE.kampf, 13));
  if (w.linie === 1) return setze('Arbeit', nimm(SAETZE.maschine, 14));
  if (b && b[1] === w.tat && (p === P.ARBEIT || b === FUEHRUNG)) return setze(b[0], w.tempo > 0.05 ? nimm(SAETZE.wegArbeit, 15) : nimm(b[6], 16 + (h / 4 | 0)));
  if (PLAN_TAT[p] === w.tat) return setze(PLAN_NAME[p], w.tempo > 0.05 ? nimm(SAETZE.weg, 17) : p === P.FAMILIE && !w.band?.[BAND.KIND] ? SAETZE.familie[0] : nimm(PLAN_SATZ[p], 18)); /* von Kindern erzählt nur, wer welche hat */ return setze(TAT_WORT[w.tat], w.tempo > 0.05 ? nimm(SAETZE.weg, 19) : nimm(TAT_SATZ[w.tat], 20 + (h / 4 | 0)));
}
const DENKT_PLAN = []; DENKT_PLAN[P.SCHLAF] = DENKT.schlaf; DENKT_PLAN[P.MAHL] = DENKT.mahl; DENKT_PLAN[P.HOBBY] = DENKT.hobby; DENKT_PLAN[P.SPIEL] = DENKT.spiel; DENKT_PLAN[P.RUHE] = DENKT.ruhe; DENKT_PLAN[P.WASCHEN] = DENKT.waschen; DENKT_PLAN[P.WARTUNG] = DENKT.wartung;
// Gedanke in einer Pause. Wer drinnen schläft, denkt nur leise.
export function gedankeBeiPause(sim, w) { const t = pauseVon(w.ich); if (w.drin) return t === P.SCHLAF ? DENKT.schlaf[0] : ''; const l = t === P.SCHLAF && w.tempo > 0.05 ? DENKT.weg : DENKT_PLAN[t]; return l ? l[Math.floor(streu(w.id, tag(sim), t + 60) * l.length)] : ''; }
// Wen trifft man am ehesten? Für Besuch und Gespräche: gemeinsame Interessen ziehen an
export function gemeinsam(a, b) { if (!a.ich || !b.ich) return 0; let n = 0; const A = interessen(a), C = interessen(b); for (const x of A) if (C.includes(x)) n++; return n; }
