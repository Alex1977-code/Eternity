// Beziehungen aller Wesen: Bekanntschaft, Freundschaft, Rivalität, Liebe, Bund, Streit, Versöhnung, Trennung, Trauer, gemeinsame Vorhaben.
// Sie entstehen aus Begegnungen, Wesensart, Erlebnissen und Meinungen und wirken als Neigung und Belohnung auf das Kultur-Netz zurück.
// Kein sim.z: gewürfelt wird mit einer Streuung über die beiden ids und den Takt. So bleibt der Zufallsstrom der Welt unberührt.
import { klemme } from './zufall.js';
import { gross, zahlwort } from './grammatik.js';
import { G } from './gene.js';
import { I, streu, zug, streitpunkt, erfahre, geschick } from './persoenlichkeit.js';
import { merke } from './seele.js';
import { schlaeft } from './tagesablauf.js';
import { DIALOGE, GEDANKEN, epocheVon } from './dialoge.js';
import { karte } from './wege.js';
import { gehtempo, WEGDAUER } from './tempo.js';
import { ziehZusammen, ziehAuseinander } from './siedlung.js';

// ---------- Zeitmaß ----------
// Alle Fristen zählen in Takten eines Lebens von 800 bis 1250 Takten. Altern die Menschen langsamer, werden sie gestreckt.
let T = 1; const Z = (x) => Math.round(x * T);
export function stelleTempo(lebenstempo = 1) { T = 1 / lebenstempo; }
export const ERWACHSEN = 300;      // Lebenseinheiten (w.alter). Volljährig ist man nach etwa 220, der Rest ist Abstand.
// Wie weit zwei im Alter auseinanderliegen dürfen: Je jünger der jüngere Mensch, desto weniger
export const abstandErlaubt = (a, b) => { const j = Math.min(a, b) * 0.5; return Math.abs(a - b) <= (j > 320 ? 320 : j); };
const SCHRITT = 16;      // so oft geht ein Mensch auf andere zu

// ---------- Daten je Wesen ----------
// w.bez = [[id, wert -100..100, art], …] höchstens 6 (bekannte Persönlichkeiten 10), w.liebe = id des Partners oder 0, w.seit = Takt, seit dem es so ist.
export const ART = { BEKANNT: 0, FREUND: 1, RIVALE: 2, VERLIEBT: 3, PAAR: 4, BUND: 5, EX: 6, FAMILIE: 7, FEIND: 8, KORB: 9, SPIEL: 10 };
// Der Rest steht in einem Feld aus Ganzzahlen: w.band
export const B = { AHN: 0, EX: 6, KIND: 7, ZANK: 8, ZANKBIS: 9, RUHE: 10, VOR: 11, TREFF: 12, TRAUER: 13, LERN: 14, SPRICHT: 19, MIT: 20, POSE: 21, GETRENNT: 22, MUSSE: 23, GEBOREN: 24,
  // nicht gespeichert: wie lange die laufende Tat dauert und wie lange eine ganze dauern würde, auf welcher Seite man gerade um ein Haus geht, wie lange schon (Hundertstel Takte im Laufschritt), wie weit es da noch war, die nächste Ecke und das Ziel; wann man zuletzt am Ziel einer Pause war, in welchem Haus, und welcher Stand der Karte da galt
  DAUER: 25, GANZ: 26, SEITE: 27, SEITE_ZEIT: 28, SEITE_D: 29, ECK_X: 30, ECK_Z: 31, ZIEL_X: 32, ZIEL_Z: 33, DA: 34, TUER: 35, TUER_BAU: 36 };
const BAND = 37, SCHUTZ = [0, 40, 26, 70, 1e4, 1e4, 4, 5, 30, 10, 0];
export const bekannteGrenze = (w) => (w.char ? 10 : 6);
export function stelleVor(w) {
  if (w.band) return w; w.band = new Int32Array(BAND); w.bez ||= []; w.liebe ||= 0; w.seit ||= 0; if (w.mutter) w.band[0] = w.mutter; return w;
}
export const eintrag = (w, id) => { const l = w.bez; if (l) for (let i = 0; i < l.length; i++) if (l[i][0] === id) return l[i]; return null; };
export const wert = (w, id) => eintrag(w, id)?.[1] ?? 0;
export const schwarm = (w) => { const l = w.bez; if (l) for (let i = 0; i < l.length; i++) if (l[i][2] === ART.VERLIEBT) return l[i][0]; return 0; };
export const istPaar = (w) => w.liebe > 0;
const runde = (x, u) => Math.floor(x + u);
const wurf = (sim, a, b, k) => streu(a.id * 8191 + (b ? b.id : 0), sim.takt, (sim.saat | 0) * 31 + k);

// Nachschlagen nach id. Das Verzeichnis wird nur neu gebaut, wenn jemand darin fehlt.
const VERZEICHNIS = new WeakMap(); let vSim = null, vR = null;      // fast immer fragt dieselbe Welt wie eben
export function finde(sim, id) {
  if (!(id > 0)) return null;
  let r = vR; if (sim !== vSim) { r = VERZEICHNIS.get(sim); if (!r) VERZEICHNIS.set(sim, r = { m: new Map(), takt: -1, n: -1, letzt: 0 }); vSim = sim; vR = r; }
  let w = r.m.get(id); if (w !== undefined) return w.tot ? null : w; const l = sim.wesen, letzt = l.length ? l[l.length - 1].id : 0;      // Stirbt einer und kommt einer dazu, bleibt die Zahl gleich, aber nicht der Letzte
  if ((r.takt !== sim.takt || r.n !== l.length || r.letzt !== letzt)) { r.takt = sim.takt; r.n = l.length; r.letzt = letzt; r.m.clear(); for (const o of sim.wesen) r.m.set(o.id, o); w = r.m.get(id); }
  return w && !w.tot ? w : null;
}

// Nimmt jemanden in den Kreis auf. Ist er voll, weicht, wer am wenigsten bedeutet. null: kein Platz im Leben.
function lerneKennen(w, id, x, art = 0, plus = 6) {
  const l = w.bez, e = eintrag(w, id); if (e) return e; const neu = [id, klemme(Math.round(x), -100, 100) + 0, art];
  // Höchstens drei Plätze für die Familie, sonst bleibt in großen Sippen keiner für Freunde. Verwandt bleibt man auch ohne Platz.
  if (art === ART.FAMILIE) { let n = 0, k = -1; for (let i = 0; i < l.length; i++) if (l[i][2] === ART.FAMILIE) { n++; if (k < 0 || l[i][1] < l[k][1]) k = i; } if (n >= 3) { if (l[k][1] >= neu[1]) return null; l[k] = neu; return neu; } }
  if (l.length < bekannteGrenze(w)) { l.push(neu); return neu; }
  let k = -1, m = Math.abs(neu[1]) + SCHUTZ[art] + plus; for (let i = 0; i < l.length; i++) { const s = Math.abs(l[i][1]) + SCHUTZ[l[i][2]]; if (s < m) { m = s; k = i; } }
  if (k < 0) return null; l[k] = neu; return neu;
}
const vergiss = (w, id) => { const l = w.bez; for (let i = l.length - 1; i >= 0; i--) if (l[i][0] === id) l.splice(i, 1); };
// Verändert ein Verhältnis auf beiden Seiten. Für Entschlüsse der Charaktere und für Erlebnisse von außen.
export function aendere(sim, a, b, d, zurueck = d) {
  if (a === b || a.tot || b.tot) return; stelleVor(a); stelleVor(b);
  const kA = eintrag(a, b.id), kB = eintrag(b, a.id), ea = lerneKennen(a, b.id, d), eb = lerneKennen(b, a.id, zurueck);      // Wer neu ist, beginnt schon mit diesem Wert
  if (kA) ea[1] = klemme(Math.round(ea[1] + d), -100, 100) + 0; if (kB) eb[1] = klemme(Math.round(eb[1] + zurueck), -100, 100) + 0;
  if (ea) ordne(sim, a, b, ea); if (eb) ordne(sim, b, a, eb);
}
const ERLEBT = { gerettet: [45, 25], geholfen: [16, 10], getroestet: [14, 8], betrogen: [-45, -10], bestohlen: [-35, -8], gehungert: [8, 8], gekaempft: [12, 12], gelacht: [6, 6], geschubst: [-12, -4] };
// a hat etwas erlebt, b hat es getan: erlebnis(sim, gerettete Person, rettende Person, 'gerettet')
export function erlebnis(sim, a, b, was) { const d = ERLEBT[was]; if (!d || !a || !b) return; aendere(sim, a, b, d[0], d[1]); if (was === 'gerettet') { sprich(sim, 'dank', a, b); zeichen(sim, 'gerettet', b, a); } }

// ---------- Verwandtschaft ----------
// Eltern und Großeltern stehen als ids im Feld, deshalb gilt sie über den Tod hinaus: Eltern, Geschwister, Großeltern, Onkel und Tanten, Vettern und Basen
export function verwandt(a, b) {
  if (a.mutter && (a.mutter === b.id || a.mutter === b.mutter) || b.mutter && b.mutter === a.id) return true; const p = a.band, q = b.band; if (!p || !q) return false;
  for (let i = 0; i < 6; i++) { const x = p[i]; if (q[i] && q[i] === a.id) return true; if (!x) continue; if (x === b.id) return true; for (let j = 0; j < 6; j++) if (q[j] === x) return true; }
  return false;
}
const verwandtArt = (w, o) => (w.band[0] === o.id || w.band[1] === o.id ? 'Elternteil' : o.band?.[0] === w.id || o.band?.[1] === w.id ? 'Kind' : w.band[0] && o.band && (w.band[0] === o.band[0] || w.band[0] === o.band[1] || w.band[1] && (w.band[1] === o.band[0] || w.band[1] === o.band[1])) ? 'Geschwister' : 'verwandt');

// ---------- Chemie ----------
// Dieselbe Streuung wie bei den Charakteren, damit Anrede und Neigung zusammenpassen
const weiblich = (w) => (w.id * 2654435761 >>> 0) % 2 === 1;
const mag = (sim, w, o) => { const k = streu(w.id, sim.saat | 0, 901); return k > 0.94 || (k < 0.88) === (weiblich(w) !== weiblich(o)); };
// Wie gut passen zwei zusammen? -100 bis 100. Ähnlichkeit in Güte, Humor, Ordnung und Schlaf, Ergänzung bei Mut, Reibung bei Ehrgeiz und Reizbarkeit, gemeinsame Interessen, Glaube, und das Unerklärliche.
export function passung(sim, a, b) {
  const p = a.ich, q = b.ich; if (!p || !q) return 0;
  let x = 34 - (Math.abs(zug(a, I.GUETE) - zug(b, I.GUETE)) + Math.abs(zug(a, I.FROHSINN) - zug(b, I.FROHSINN)) + Math.abs(p[I.ORDNUNG] - q[I.ORDNUNG]) + Math.abs(p[I.EULE] - q[I.EULE])) * 0.3;
  x += Math.min(18, Math.abs(zug(a, I.MUT) - zug(b, I.MUT)) * 0.25) - Math.max(0, zug(a, I.EHRGEIZ) + zug(b, I.EHRGEIZ) - 110) * 0.4 - Math.max(0, p[I.REIZBAR] + q[I.REIZBAR] - 90) * 0.4 + (zug(a, I.GUETE) + zug(b, I.GUETE) - 100) * 0.15;
  for (let i = I.INT; i < I.INT + 3; i++) for (let j = I.INT; j < I.INT + 3; j++) if (p[i] === q[j]) x += 14;
  if (a.glaube !== undefined && b.glaube !== undefined) x -= Math.abs(a.glaube - b.glaube) * 22;
  x += (streu(Math.min(a.id, b.id), Math.max(a.id, b.id), (sim.saat | 0) + 5) - 0.5) * 95; if (a.volk !== b.volk) x -= sim.volk(a.volk)?.krieg[b.volk] ? 26 : 6;
  return x < -100 ? -100 : x > 100 ? 100 : x;
}
// Darf zwischen diesen beiden Liebe sein? Nur Erwachsene, ähnlich alt, nicht verwandt.
export const koennten = (sim, a, b) => a.volk >= 0 && b.volk >= 0 && a.linie !== 1 && b.linie !== 1 && a.alter >= ERWACHSEN && b.alter >= ERWACHSEN && abstandErlaubt(a.alter, b.alter) && mag(sim, a, b) && mag(sim, b, a) && !verwandt(a, b);
// Wie sehr gefällt b dem a? 0 bis 1, einseitig: Daraus entsteht unerwiderte Liebe.
export const anziehung = (sim, a, b) => 0.42 * streu(Math.min(a.id, b.id), Math.max(a.id, b.id), (sim.saat | 0) + 6) + 0.36 * streu(a.id, b.id, (sim.saat | 0) + 7) + 0.22 * (passung(sim, a, b) + 100) / 200 - Math.abs(a.alter - b.alter) * 0.0004;
// Wer lange allein ist, wird weniger wählerisch
const schwelle = (w) => 0.42 - klemme((w.alter - ERWACHSEN) / 350) * 0.22;

// ---------- Art des Verhältnisses aus dem Wert ----------
const zeichen = (sim, art, a, b) => sim.signal('beziehung', (a.x + (b || a).x) / 2, (a.z + (b || a).z) / 2, { art, a: a.id, b: b ? b.id : 0 });
function ordne(sim, w, o, e) {
  const x = e[1], a = e[2];
  if (a === ART.PAAR || a === ART.BUND || a === ART.FAMILIE || a === ART.SPIEL) return; if (a === ART.VERLIEBT) { if (x < -10) e[2] = ART.BEKANNT; return; }
  if (a === ART.KORB || a === ART.EX) { if (x >= 55) e[2] = ART.FREUND; else if (x <= -45) e[2] = ART.RIVALE; return; }
  const neu = x >= 38 || a === ART.FREUND && x > 20 ? ART.FREUND : x <= -75 || a === ART.FEIND && x < -55 ? ART.FEIND : x <= -35 || (a === ART.RIVALE || a === ART.FEIND) && x < -18 ? ART.RIVALE : ART.BEKANNT;
  if (neu !== a) { e[2] = neu; if (neu === ART.FREUND && a === ART.BEKANNT) zeichen(sim, 'freund', w, o); else if (neu === ART.RIVALE && a === ART.BEKANNT) zeichen(sim, 'rivale', w, o); }
}
let CHRONIKPAUSE = 700;
function melde(sim, text, art, wichtig = false) { if (!wichtig && sim.takt < (sim.bezAb || 0)) return; sim.bezAb = sim.takt + Z(CHRONIKPAUSE); sim.schreibe(text, art); }

// ---------- Gespräche ----------
// sim.gespraeche = [{ a, b, k: Sorte, n: Nummer, c: dritte Person, z: Zeile, bis, t: eigene erste Sätze }], höchstens 8 im Stehen und 8 im Gehen
const WICHTIG = new Set(['liebe_ja', 'liebe_nein', 'antrag_ja', 'trennung', 'dank']), NEBENBEI = new Set(['gruss', 'fremd', 'rivale', 'freund', 'klatsch_gut', 'klatsch_schlecht', 'paar', 'arbeit', 'fuehrt', 'faul']);      // Wichtiges findet immer Platz, Nebensächliches sagt man im Gehen
const gewicht = (k) => (NEBENBEI.has(k) ? 16 : WICHTIG.has(k) || k.startsWith('streit') && k !== 'streit_meinung' ? 8 : 0);      // B.POSE: 1 bis 6 Haltung, +8 bleibt auf jeden Fall stehen, +16 im Gehen
function platzFuer(sim, k) { const neben = NEBENBEI.has(k); let n = 0; for (const g of sim.gespraeche) if (NEBENBEI.has(g.k) === neben) n++; return n < (WICHTIG.has(k) ? 8 : Math.min(8, 2 + (sim.menschen / (neben ? 45 : 70) | 0))); }
const POSEN = ['', 'reden', 'gestikulieren', 'ruecken', 'hand', 'umarmen', 'sitzen'];
const POSE_VON = { flirt: 4, liebe_ja: 5, antrag_ja: 5, paar: 4, trennung: 3, versoehnung: 5, trost: 5, dank: 5, kind: 4, eifersucht: 2, rivale: 2, grenze: 4 };
// Wer schläft oder schon auf dem Weg ins Bett ist (I.TUT 1), fängt kein Gespräch mehr an
const kannReden = (sim, w) => w.volk >= 0 && !w.tot && !w.flieht && !w.krank && w.linie !== 1 && w.alter > 60 && !w.drin && !(w.ich && w.ich[I.TUT] === 1) && w.band[B.SPRICHT] < sim.takt && !w.betet && !(w.re && sim.takt >= w.re.ab) && !(sim.volk(w.volk)?.andacht > 0);
export function sprich(sim, k, a, b, dritte = null, eigen = null) {
  const L = DIALOGE[k], G_ = sim.gespraeche ||= []; stelleVor(a); stelleVor(b); if (!L || !platzFuer(sim, k) || a.band[B.RUHE] > sim.takt && !WICHTIG.has(k) && k !== 'flirt' && k !== 'eifersucht' && k !== 'versoehnung' && !k.startsWith('streit') || (a.x - b.x) ** 2 + (a.z - b.z) ** 2 > 49 || !kannReden(sim, a) || !kannReden(sim, b)) return false;
  const ep = epocheVon(sim.volk(a.volk)?.stufe || 0); let n = -1, best = -1; const s = sim.saat | 0;
  for (let i = 0; i < L.length; i++) if (L[i][0] <= ep && L[i][1] >= ep) { const u = streu(a.id * 13 + b.id, sim.takt, s + i * 7 + 3); if (u > best) { best = u; n = i; } }
  if (n < 0) return false;
  const g = { a: a.id, b: b.id, k, n, c: dritte?.name || '', z: -1, bis: 0, t: eigen || undefined }; G_.push(g); const pose = k.startsWith('streit') ? 2 : POSE_VON[k] || 1;
  a.band[B.RUHE] = sim.takt + 260; b.band[B.RUHE] = sim.takt + 160; a.band[B.MIT] = b.id; b.band[B.MIT] = a.id; a.band[B.POSE] = b.band[B.POSE] = pose + gewicht(k); zeile(sim, g, a, b); return true;
}
const zeilen = (g) => (g.t ? g.t.length : 0) + DIALOGE[g.k][g.n].length - 2;
const satz = (g, i) => { const e = g.t ? g.t.length : 0; return i < e ? g.t[i] : DIALOGE[g.k][g.n][i - e + 2]; };
export const fuelle = (t, a, b, c) => (t.includes('{') ? t.replaceAll('{A}', a).replaceAll('{B}', b).replaceAll('{C}', c) : t);
function zeile(sim, g, a, b) {
  g.z++; const text = fuelle(satz(g, g.z), a.name, b.name, g.c), dauer = 18 + Math.round(text.length * 0.5), w = g.z % 2 ? b : a, o = w === a ? b : a;
  g.bis = sim.takt + dauer; w.sagt = { text, bis: g.bis + 6, rede: 1 }; if (o.sagt) o.sagt = null; a.band[B.SPRICHT] = b.band[B.SPRICHT] = g.bis;
}
function gespraechsTakt(sim) {
  const l = sim.gespraeche; if (!l) return;
  for (let i = l.length - 1; i >= 0; i--) {
    // Aus ist es, wenn jemand einschläft, wegläuft, außer Hörweite gerät, von etwas anderem gepackt wird oder etwas anderes sagt: Die Blase zeigt nur Sätze aus diesem Gespräch
    const g = l[i], a = finde(sim, g.a), b = finde(sim, g.b), w = g.z % 2 ? b : a, aus = !a || !b || a.flieht || b.flieht || (a.x - b.x) ** 2 + (a.z - b.z) ** 2 > HOERWEITE * HOERWEITE || stumm(sim, a) || stumm(sim, b) || !w.sagt?.rede;
    if (!aus && sim.takt < g.bis) continue; if (!aus && g.z + 1 < zeilen(g)) { zeile(sim, g, a, b); continue; }
    for (const q of [a, b]) if (q?.band) { q.band[B.SPRICHT] = 0; if (aus && q.sagt?.rede) q.sagt = null; } l.splice(i, 1);
  }
}
const HOERWEITE = 8, stumm = (sim, w) => schlaeft(w) || w.drin > 0 || !!w.re && sim.takt >= w.re.ab;
// Wer etwas Eigenes verkündet, redet nicht weiter mit
export function brichAb(sim, w) { const l = sim.gespraeche; if (!l || !(w.band?.[B.SPRICHT] > sim.takt)) return; for (let i = l.length - 1; i >= 0; i--) if (l[i].a === w.id || l[i].b === w.id) { for (const id of [l[i].a, l[i].b]) { const q = finde(sim, id); if (q?.band) { q.band[B.SPRICHT] = 0; if (q.sagt?.rede) q.sagt = null; } } l.splice(i, 1); } }
// Bleibt für ein Gespräch stehen und wendet sich zu. true: Dieser Takt gehört dem Gespräch.
export function imGespraech(sim, w) {
  const b = w.band; if (!b || b[B.SPRICHT] <= sim.takt) return false; const o = finde(sim, b[B.MIT]); if (!o) { b[B.SPRICHT] = 0; return false; }
  // Im Gehen redet man nebeneinander her. Trennen sich die Wege, bleibt man die letzten Sätze lang stehen
  if (b[B.POSE] > 15 && (w.x - o.x) ** 2 + (w.z - o.z) ** 2 < 20) return false; if (w.tat === 0 && knapp(sim.volk(w.volk)) > 0.4) return false;
  // Man kann reden und dabei weiterarbeiten. Wer auf dem Weg zur Arbeit ist, bleibt nur für Wichtiges stehen.
  if (w.tat >= 0) { if ((w.zx - w.x) ** 2 + (w.zz - w.z) ** 2 < 16) { if (w.rest > 1) w.rest--; } else if (w.tat !== 4 && b[B.POSE] < 8) return false; }
  const dx = o.x - w.x, dz = o.z - w.z, d = Math.hypot(dx, dz); if (d > 0.01) w.r = Math.atan2(dz, dx); w.tempo = 0;
  if (d > 1.25 && d < 15) { const t = Math.min(gehtempo(w), (d - 1.15) / 2), x = w.x + dx / d * t, z = w.z + dz / d * t, h = sim.welt.h(x, z) - sim.welt.meer; if (h > -0.35 && h < 15 && sim.welt.drin(x, z) && !karte(sim).bei(x, z)) { w.x = x; w.z = z; w.tempo = t; } }
  return true;
}
// Sichtbare Haltung zu jemandem: '' | 'reden' | 'gestikulieren' | 'ruecken' | 'hand' | 'umarmen' | 'sitzen'. Die andere Person steht in haltungMit(w).
export const haltungMit = (w) => (w.band && w.band[B.MIT]) || 0;
export function haltung(sim, w) {
  const b = w.band; if (!b || w.tot) return ''; if (b[B.SPRICHT] > sim.takt) return POSEN[b[B.POSE] & 7];
  if (b[B.ZANK]) { const o = finde(sim, b[B.ZANK]); if (o && (o.x - w.x) ** 2 + (o.z - w.z) ** 2 < 16) { b[B.MIT] = o.id; return 'ruecken'; } }
  if (w.liebe > 0 && !w.flieht) { const o = finde(sim, w.liebe); if (o && (o.x - w.x) ** 2 + (o.z - w.z) ** 2 < 5) { b[B.MIT] = o.id; return w.tempo > 0.02 && o.tempo > 0.02 ? 'hand' : w.tempo <= 0.02 && o.tempo <= 0.02 ? 'sitzen' : ''; } }
  return '';
}

// ---------- Liebe ----------
export function werdePaar(sim, a, b) {
  for (const [w, o] of [[a, b], [b, a]]) {
    w.liebe = o.id; w.seit = sim.takt; const e = lerneKennen(w, o.id, 60, ART.PAAR); if (e) { e[1] = Math.max(e[1], 55); e[2] = ART.PAAR; } w.band[B.ZANK] = 0; w.band[B.TRAUER] = 0; w.band[B.TREFF] = sim.takt;
    for (const q of w.bez) if (q[2] === ART.VERLIEBT) q[2] = ART.BEKANNT; if (w.angst !== undefined) w.angst *= 0.6; w.ich && erfahre(w, 'erfolg', 0.2);
  }
  zeichen(sim, 'paar', a, b); const v = sim.volk(a.volk), u = sim.volk(b.volk);
  if (u && v && u !== v) { const krieg = v.krieg[u.id]; v.beziehung[u.id] = u.beziehung[v.id] = klemme((v.beziehung[u.id] ?? 0) + 0.005, -1, 1); if (krieg || a.char || b.char) melde(sim, krieg ? `Mitten im Krieg finden ${a.name} von den ${v.name} und ${b.name} von den ${u.name} zueinander. Beide Seiten tun, als hätten sie nichts gesehen.` : `${a.name} von den ${v.name} und ${b.name} von den ${u.name} sind ein Paar.`, 'segen', krieg); }
  else if (a.char && b.char) melde(sim, `${a.name} und ${b.name} von den ${v.name} sind ein Paar. Überrascht waren nur die beiden.`, 'segen');
}
function schliesseBund(sim, a, b) {
  for (const [w, o] of [[a, b], [b, a]]) { const e = eintrag(w, o.id); if (e) { e[2] = ART.BUND; e[1] = klemme(e[1] + 12, -100, 100); } w.seit = sim.takt; if (w.erinnerung) merke(sim, w, `${o.name} und ich haben uns das Jawort gegeben.`, 0.75); }
  ziehZusammen(sim, a, b); zeichen(sim, 'bund', a, b); sim.ereignisNahe?.((a.x + b.x) / 2, (a.z + b.z) / 2, 10, { art: 'hochzeit', stark: 0.55, wer: a.id, gut: 1 }); const v = sim.volk(a.volk); if (v) v.stimmung = klemme(v.stimmung + 0.004);
  melde(sim, [`${a.name} und ${b.name} heiraten. Es gab Tränen, Tanz und zu wenig Stühle.`, `Hochzeit bei den ${v?.name}: ${a.name} und ${b.name} sagen Ja, und zwar gleichzeitig.`, `${a.name} und ${b.name} ziehen zusammen. Der zweite Topf wird feierlich weggeworfen.`][(a.id + b.id) % 3], 'segen', !!(a.char && b.char));
}
export function trenne(sim, a, b, still = false) {
  for (const [w, o] of [[a, b], [b, a]]) { if (w.liebe !== o.id) continue; const e = eintrag(w, o.id); if (e) { e[2] = ART.EX; e[1] = Math.min(e[1], 15) - 8; } w.liebe = 0; w.seit = 0; w.band[B.EX] = Math.min(60, w.band[B.EX] + 1); w.band[B.GETRENNT] = sim.takt + Z(60); if (w.band[B.ZANK] === o.id) w.band[B.ZANK] = 0; if (w.ich) erfahre(w, 'verlust', 0.35); if (w.erinnerung) merke(sim, w, `${o.name} und ich haben uns getrennt.`, 0.6); }
  ziehAuseinander(sim, a, b); if (still) return; sprich(sim, 'trennung', a, b); zeichen(sim, 'trennung', a, b);
  if (a.char && b.char) melde(sim, `${a.name} und ${b.name} trennen sich. Das Dorf wählt Seiten, die Ziege bleibt neutral.`, 'zorn');
}
const treue = (w) => { const e = w.liebe > 0 && eintrag(w, w.liebe); return e ? e[1] : -100; };
// Ein Partner erfährt, dass da jemand Drittes ist
function eifersucht(sim, p, w, dritte) {
  if (!p || p === dritte || p.linie === 1) return; const e = eintrag(p, w.id), x = 10 + p.ich[I.REIZBAR] * 0.18; if (e) e[1] = klemme(Math.round(e[1] - x), -100, 100) + 0;
  aendere(sim, p, dritte, -Math.round(x * 1.6), -4); zeichen(sim, 'eifersucht', p, w); if (!sprich(sim, 'eifersucht', p, w, dritte)) sprich(sim, 'rivale', p, dritte); zanke(sim, p, w);
}
function werbe(sim, a, b, ea, eb) {      // a ist verliebt in b und fasst sich ein Herz
  const ja = anziehung(sim, b, a) + (schwarm(b) === a.id ? 0.35 : 0) + eb[1] / 400, frei = b.liebe <= 0, partner = frei ? null : finde(sim, b.liebe);
  if (frei && b.band[B.TRAUER] <= sim.takt && ja > schwelle(b) - 0.03 || !frei && ja > 0.72 && treue(b) < 22) {
    if (partner) { trenne(sim, b, partner); eifersucht(sim, partner, b, a); } if (a.liebe > 0) { const q = finde(sim, a.liebe); if (q) trenne(sim, a, q); a.liebe = 0; }
    sprich(sim, 'liebe_ja', a, b); werdePaar(sim, a, b); return;
  }
  ea[2] = ART.KORB; ea[1] = klemme(ea[1] - 14, -100, 100); eb[1] = klemme(eb[1] - 3, -100, 100); a.band[B.GETRENNT] = sim.takt + Z(40); if (a.ich) erfahre(a, 'verlust', 0.15);
  sprich(sim, 'liebe_nein', a, b); zeichen(sim, 'korb', a, b); if (partner && wurf(sim, partner, b, 41) < 0.5) eifersucht(sim, partner, b, a);
}

// ---------- Streit ----------
function zanke(sim, a, b) { const bis = sim.takt + Z(40 + 90 * wurf(sim, a, b, 51)); a.band[B.ZANK] = b.id; b.band[B.ZANK] = a.id; a.band[B.ZANKBIS] = b.band[B.ZANKBIS] = bis; }
const knapp = (v) => (v ? (v.hungersnot ? 1 : klemme(0.9 - v.nahrung / (v.pop * 0.8 + 4))) : 0);
export function streite(sim, a, b, anlass = null) {
  stelleVor(a); stelleVor(b); const v = sim.volk(a.volk), e = eintrag(a, b.id), paar = a.liebe === b.id, reiz = (a.ich[I.REIZBAR] + b.ich[I.REIZBAR]) / 200; let eigen = null;
  if (!anlass) {
    const g = [knapp(v) * 1.8 + 0.2, 1, 0.3 + Math.abs(a.ich[I.EULE] - b.ich[I.EULE]) * 0.012, a.volk === b.volk ? 0.7 : 0.2, paar ? 2 : 0]; let u = wurf(sim, a, b, 52) * (g[0] + g[1] + g[2] + g[3] + g[4]), k = 0; while (k < 4 && (u -= g[k]) > 0) k++;
    anlass = ['essen', 'meinung', 'laerm', 'nachbar', 'haushalt'][k];
  }
  if (anlass === 'meinung') { const s = streitpunkt(sim, a, b), kurz = (m) => { const t = m.text.slice(0, m.text.length - m.grund.length).trim(); return t || m.text; }; if (s && s.thema !== 'ereignis' && (s.a.wert > 0.12) !== (s.b.wert > 0.12)) eigen = [kurz(s.a), kurz(s.b)]; else anlass = paar ? 'haushalt' : 'nachbar'; }
  const x = 7 + 15 * reiz + 8 * wurf(sim, a, b, 53);
  aendere(sim, a, b, -Math.round(x * (1.25 - zug(a, I.GUETE) * 0.005)), -Math.round(x * (1.25 - zug(b, I.GUETE) * 0.005)));
  zanke(sim, a, b); if (v) v.stimmung = klemme(v.stimmung - 0.0008); if (wurf(sim, a, b, 54) < 0.3) { erfahre(a, 'streit', 0.3); erfahre(b, 'streit', 0.3); }
  const laut = sprich(sim, `streit_${anlass}`, a, b, null, eigen); zeichen(sim, 'streit', a, b); if (laut && e && reiz > 0.45) sim.ereignisNahe?.((a.x + b.x) / 2, (a.z + b.z) / 2, 6, { art: 'streit', stark: Math.round(20 + reiz * 30) / 100, wer: a.id, gut: -1 });
  return anlass;
}
// Zwei, die sich gestritten haben, treffen sich wieder: versöhnen, weiter schmollen oder auseinandergehen
function klaere(sim, a, b, ea, eb) {
  const paar = a.liebe === b.id, t = sim.takt, reiz = (a.ich[I.REIZBAR] + b.ich[I.REIZBAR]) / 200, gut = (zug(a, I.GUETE) + zug(b, I.GUETE) + zug(a, I.FROHSINN)) / 300, p = 0.14 + gut * 0.5 - reiz * 0.3 + (paar ? 0.2 : 0) + ea[1] / 500;
  if (t > a.band[B.ZANKBIS] - Z(60) && wurf(sim, a, b, 61) < p) { a.band[B.ZANK] = b.band[B.ZANK] = 0; aendere(sim, a, b, 11 + Math.round(gut * 12), 11 + Math.round(gut * 12)); sprich(sim, 'versoehnung', a, b); zeichen(sim, 'versoehnt', a, b); return; }
  ea[1] = klemme(ea[1] - 2, -100, 100); eb[1] = klemme(eb[1] - 2, -100, 100);
  if (t > a.band[B.ZANKBIS]) { a.band[B.ZANK] = 0; if (b.band[B.ZANK] === a.id) b.band[B.ZANK] = 0; ea[1] = klemme(ea[1] - 3, -100, 100); ordne(sim, a, b, ea); ordne(sim, b, a, eb); }
  if (paar) pruefeBruch(sim, a, b, ea, eb);
}
// Gehen zwei auseinander? Wer noch frisch zusammen ist, geht leichter als wer ein Haus und Kinder teilt.
function pruefeBruch(sim, a, b, ea, eb) { const halt = ea[2] === ART.BUND ? 6 + Math.min(a.band[B.KIND], 3) * 5 : 24, x = Math.min(ea[1], eb[1]); if (x < halt && wurf(sim, a, b, 62) < 0.16 + (halt - x) * 0.008) { trenne(sim, a, b); return true; } return false; }

// ---------- Eine Begegnung ----------
export function begegne(sim, a, b, nah = true) {
  stelleVor(a); stelleVor(b); if (!a.ich || !b.ich) return; const p = passung(sim, a, b), fam = verwandt(a, b), neu = p * 0.2 + (fam ? 40 : 0), moegen = !fam && koennten(sim, a, b), plus = moegen && !(a.liebe > 0) && !(b.liebe > 0) ? 90 : 6;
  const ea = lerneKennen(a, b.id, neu, fam ? ART.FAMILIE : 0, plus), eb = lerneKennen(b, a.id, neu, fam ? ART.FAMILIE : 0, plus); if (!ea || !eb) return;
  const t = sim.takt, v = sim.volk(a.volk), u = wurf(sim, a, b, 1), paar = a.liebe === b.id, not = knapp(v), zank = a.band[B.ZANK] === b.id;
  if (paar) a.band[B.TREFF] = b.band[B.TREFF] = t;
  // Wohin dieses Verhältnis von allein strebt, und wie weit heute
  // Die erste Verliebtheit lässt nach, und jedes Paar hat seine guten und schlechten Zeiten
  const glut = paar ? 14 + 28 * klemme(1 - (t - a.seit) / Z(320)) : 34, lage = paar ? (streu(Math.min(a.id, b.id), Math.max(a.id, b.id), Math.floor(t / Z(130)) + 9) - 0.5) * 56 : 0;
  const f = paar ? 2 + p + lage : fam ? 42 + p * 0.5 : p + klemme(ea[1] * 0.92, -20, 34), zusammen = (a.tat >= 0 && a.tat === b.tat ? 1.2 : 0) + (a.band[B.VOR] && a.band[B.VOR] === b.band[B.VOR] ? 2 : 0) + (not > 0.6 ? (zug(a, I.GUETE) + zug(b, I.GUETE) - 100) * 0.03 : 0);
  if (!zank) for (let k = 0; k < 2; k++) { const e = k ? eb : ea, w = k ? b : a, o = k ? a : b, z = f + (paar || e[2] === ART.VERLIEBT ? anziehung(sim, w, o) * glut : 0); e[1] = klemme(runde(e[1] + (z - e[1]) * 0.15 + zusammen, wurf(sim, w, o, 2)), -100, 100); ordne(sim, w, o, e); }
  if (zank) return klaere(sim, a, b, ea, eb);
  // Streit liegt in der Luft, wenn es knapp ist, zwei Dickköpfe sich treffen oder man sich ohnehin nicht mag
  const reiz = (a.ich[I.REIZBAR] + b.ich[I.REIZBAR]) / 200, pS = 0.012 + reiz * 0.05 + not * 0.04 + (ea[1] < -20 ? 0.07 : 0) + (paar ? 0.03 + reiz * 0.12 : 0) + (fam ? -0.02 : 0);
  if (u < pS && a.alter > 100 && b.alter > 100) { streite(sim, a, b); if (paar) pruefeBruch(sim, a, b, ea, eb); return; }
  if (paar) {
    if (pruefeBruch(sim, a, b, ea, eb)) return;
    if (ea[2] === ART.PAAR && t - a.seit > Z(70) && ea[1] > 50 && u > 0.72) { if (eb[1] > 42) { sprich(sim, 'antrag_ja', a, b); schliesseBund(sim, a, b); } else { sprich(sim, 'antrag_nein', a, b); ea[1] -= 6; } return; }
    if (nah && u > 0.5) sprich(sim, 'paar', a, b); return;
  }
  const liebe = moegen && a.band[B.TRAUER] <= t && a.band[B.GETRENNT] <= t;
  if (liebe && ea[2] === ART.VERLIEBT) {
    const mut = 0.48 + zug(a, I.MUT) * 0.004 + (a.alter > 600 ? 0.1 : 0); if (ea[1] > 12 && u > 1 - mut && (!nah || wurf(sim, a, b, 12) > 0.6)) return werbe(sim, a, b, ea, eb);
    if (nah && u > 0.15) { const g = a.volk !== b.volk && v?.krieg[b.volk]; if (sprich(sim, g ? 'grenze' : 'flirt', a, b)) { eb[1] = klemme(eb[1] + 4, -100, 100); zeichen(sim, 'flirt', a, b); } if (b.liebe > 0 && u > 0.6) eifersucht(sim, finde(sim, b.liebe), b, a); } return;
  }
  if (liebe && ea[2] !== ART.KORB && ea[2] !== ART.EX && !schwarm(a) && ea[1] > -6 && anziehung(sim, a, b) > (a.liebe > 0 ? 0.74 : schwelle(a)) && (a.liebe <= 0 ? u > 0.35 : u > 0.93 && treue(a) < 30)) { ea[2] = ART.VERLIEBT; ea[1] = Math.max(ea[1], 28); zeichen(sim, 'verliebt', a, b); return; }
  if (!nah) return;
  if (b.band[B.TRAUER] > t && ea[1] > 15 && zug(a, I.GUETE) > 40 && u > 0.75) { if (sprich(sim, 'trost', a, b)) { aendere(sim, b, a, 8, 4); b.band[B.TRAUER] -= Z(25); b.angst *= 0.8; } return; }
  // Klatsch: Was a über jemanden denkt, färbt auf b ab
  if (u > 0.78 && u < 0.86 + zug(a, I.GESELLIG) * 0.0008 && ea[1] > 5) { const l = a.bez, q = l[Math.floor(wurf(sim, a, b, 3) * l.length)], c = q && q[0] !== b.id && Math.abs(q[1]) > 18 && finde(sim, q[0]); if (c && c.name) { const gut = q[1] > 0; if (sprich(sim, gut ? 'klatsch_gut' : 'klatsch_schlecht', a, b, c)) { const eC = lerneKennen(b, c.id, gut ? 6 : -6); if (eC && eC[2] !== ART.PAAR && eC[2] !== ART.BUND) eC[1] = klemme(eC[1] + (gut ? 3 : -4), -100, 100); } return; } }
  if (u > 0.93) sprich(sim, a.volk !== b.volk ? 'fremd' : ea[2] === ART.FREUND ? 'freund' : ea[2] === ART.RIVALE || ea[2] === ART.FEIND ? 'rivale' : 'gruss', a, b);
}

// ---------- Auf andere zugehen ----------
// Die Suche läuft über feste Variablen statt über eine neue Rückruffunktion je Aufruf: kein Speicheranfall
let sS = null, sW = null, sO = null, sSumme = 0, sFrei = false;
const pruefe = (o) => {
  const w = sW; if (o === w || o.tot || o.volk < 0 || !o.ich) return; const d = (o.x - w.x) ** 2 + (o.z - w.z) ** 2; if (d > 49) return;
  const e = eintrag(w, o.id); let g = 1; if (e) g = e[2] === ART.BUND || e[2] === ART.PAAR ? 4 : e[2] === ART.VERLIEBT ? 25 : e[2] === ART.FREUND ? 16 : e[2] === ART.RIVALE || e[2] === ART.FEIND ? 2.5 : 5 + Math.max(0, e[1]) * 0.35; if (w.band[B.ZANK] === o.id) g = 2; if (w.band[B.VOR] && o.band && o.band[B.VOR] === w.band[B.VOR]) g += 1;
  if (sFrei && !(e && e[2] > 2) && !(o.liebe > 0) && koennten(sS, w, o)) g += 16 * Math.max(0, anziehung(sS, w, o) - 0.25);      // Wer allein ist, stellt sich gern neben Leute, die gefallen
  sSumme += g; if (wurf(sS, w, o, 9) * sSumme < g) sO = o;
};
function sucheGesellschaft(sim, w) { sS = sim; sW = w; sO = null; sSumme = 0; sFrei = !(w.liebe > 0) && w.alter >= ERWACHSEN && w.band[B.TRAUER] <= sim.takt; sim.nachbarn(w.x, w.z, pruefe, 6); return sO; }
function lebeMitAnderen(sim, w) {
  stelleVor(w); if (!w.ich) return; const t = sim.takt, b = w.band, l = w.bez;
  for (let i = l.length - 1; i >= 0; i--) if (!finde(sim, l[i][0])) { if (w.liebe === l[i][0]) w.liebe = 0; l.splice(i, 1); }
  if (b[B.ZANK] && (t > b[B.ZANKBIS] || !finde(sim, b[B.ZANK]))) b[B.ZANK] = 0;      // Irgendwann hat man ausgeschmollt, auch ohne sich noch einmal zu begegnen
  if (w.liebe > 0) { const p = finde(sim, w.liebe); if (!p || p.liebe !== w.id) { w.liebe = 0; w.seit = 0; } else {
    // Wer zusammenwohnt, sieht sich auch, ohne sich tagsüber über den Weg zu laufen
    if (t - b[B.TREFF] > Z(24) && wurf(sim, w, p, 8) < 0.6) return begegne(sim, w, p, nahe(w, p, 7));
  } }
  if (w.alter < 60 || w.krank || w.flieht || schlaeft(w)) return;
  // Ungeteilte Schwärmerei verfliegt irgendwann
  const s = schwarm(w); if (s && wurf(sim, w, null, 7) < 0.012) { const e = eintrag(w, s); if (e) e[2] = ART.BEKANNT; }
  else if (s && wurf(sim, w, null, 5) < 0.6) { const o = finde(sim, s); if (o && nahe(w, o, 90)) return begegne(sim, w, o, nahe(w, o, 7)); }      // Verliebte kommen rein zufällig immer wieder vorbei
  // Wer allein ist, hält im ganzen Ort die Augen offen: Man kennt sich vom Markt, vom Feuer, vom Hörensagen
  if (!s && !(w.liebe > 0) && w.alter >= ERWACHSEN && b[B.TRAUER] <= t && w.linie !== 1) { const A = sim.wesen; const von = Math.floor(streu(w.id, t, 200) * A.length); let best = null, bw = schwelle(w); for (let k = 0; k < 50; k++) { const o = A[(von + k * 7) % A.length]; if (o.volk < 0 || o.alter < ERWACHSEN || o.liebe > 0 || o === w || o.tot || !o.ich || !koennten(sim, w, o)) continue; const e = eintrag(w, o.id); if (e && e[2] > 2) continue; const x = anziehung(sim, w, o) - (o.volk !== w.volk ? (sim.volk(w.volk)?.krieg[o.volk] ? 0.3 : 0.16) : 0); if (x > bw) { bw = x; best = o; } } if (best) return begegne(sim, w, best, nahe(w, best, 7)); }
  if (wurf(sim, w, null, 6) > (w.liebe > 0 ? 0.5 : 0.7) + zug(w, I.GESELLIG) * 0.004) return; const o = sucheGesellschaft(sim, w); if (o) begegne(sim, w, o);
}

// ---------- Tod ----------
// Vor trauere() aus seele.js aufrufen. Kein Verweis überlebt, worauf er zeigt.
export function verabschiede(sim, tot) {
  if (tot.volk < 0) { if (tot.liebe > 0) { const p = finde(sim, tot.liebe); if (p) { p.liebe = 0; p.seit = sim.takt; } } tot.liebe = 0; return; }
  for (let i = 0, n = sim.wesen.length; i < n + sim.geboren.length; i++) {
    const w = i < n ? sim.wesen[i] : sim.geboren[i - n]; if (w === tot || w.tot || !w.bez) continue; const e = eintrag(w, tot.id); if (!e) { if (w.liebe === tot.id) w.liebe = 0; continue; } const b = w.band, paar = w.liebe === tot.id;
    if (paar) { w.liebe = 0; w.seit = 0; if (w.ich) erfahre(w, 'verlust', 1); if (w.erinnerung) merke(sim, w, `${tot.name} war mir nah wie sonst niemand und ist tot.`, 1); if (w.freund === tot.id) w.freund = null; if (b) b[B.TRAUER] = sim.takt + Z(120); zeichen(sim, 'trauer', w); }
    else if (e[1] > 50 && b) { b[B.TRAUER] = Math.max(b[B.TRAUER], sim.takt + Z(55)); if (w.ich) erfahre(w, 'verlust', 0.4); }
    if (b && b[B.ZANK] === tot.id) b[B.ZANK] = 0; vergiss(w, tot.id);
  }
  tot.liebe = 0; if (sim.vorhaben) for (const h of sim.vorhaben) { const i = h.leute.indexOf(tot.id); if (i >= 0) h.leute.splice(i, 1); if (h.chef === tot.id) h.chef = h.leute[0] || 0; }
}

// ---------- Kinder ----------
// Wer bekommt das nächste Kind dieses Volks? [a, b] oder null, dann gilt der bisherige Weg. Ob eines kommt, entscheidet weiter das Volk: Die Geburtenrate bleibt gleich.
export function elternpaar(sim, v) {
  let a = null, b = null, summe = 0;
  for (const w of sim.wesen) {
    if (w.volk !== v.id || !(w.liebe > 0) || w.tot || w.linie === 1 || w.alter < ERWACHSEN || w.e < 0.35) continue; const o = finde(sim, w.liebe); if (!o || o.liebe !== w.id || o.linie === 1 || o.e < 0.35 || o.volk === w.volk && o.id < w.id || verwandt(w, o)) continue;
    const e = eintrag(w, o.id), kinder = w.band[B.KIND]; if (kinder > 5 || w.band[B.ZANK] === o.id || sim.takt - w.band[B.GEBOREN] < Z(70)) continue; const g = (0.4 + Math.max(0, e ? e[1] : 0) / 100) * (kinder ? 1 / (1 + kinder * 0.4) : 1.8) * (e && e[2] === ART.BUND ? 1.6 : 1) * Math.pow((w.gene[G.HIRN] + o.gene[G.HIRN]) / 1.4, 6);      // kluge Paare etwas öfter, so stark wie die bisherige Auswahl
    summe += g; if (wurf(sim, w, o, 71) * summe < g) { a = w; b = o; }
  }
  return a && [a, b];
}
// Nach jeder Geburt, auch ohne elternpaar: Abstammung eintragen, Familie knüpfen
export function wirdEltern(sim, kind, a, b = a) {
  stelleVor(kind); const k = kind.band, p = a && stelleVor(a), q = b && b !== a ? stelleVor(b) : null; if (!p) return;
  k[0] = p.id; k[1] = q ? q.id : 0; k[2] = p.band[0]; k[3] = p.band[1]; k[4] = q ? q.band[0] : 0; k[5] = q ? q.band[1] : 0;
  for (const w of q ? [p, q] : [p]) { w.band[B.KIND] = Math.min(60, w.band[B.KIND] + 1); w.band[B.GEBOREN] = sim.takt; const e = lerneKennen(w, kind.id, 72, ART.FAMILIE), f = lerneKennen(kind, w.id, 70, ART.FAMILIE); if (e) e[2] = ART.FAMILIE; if (f) f[2] = ART.FAMILIE; if (w.ich) erfahre(w, 'kind', 0.5); }
  if (q && p.liebe === q.id) { aendere(sim, p, q, 6); sprich(sim, 'kind', p, q); zeichen(sim, 'geburt', p, q); } sim.ereignisNahe?.(p.x, p.z, 5, { art: 'geburt', stark: 0.35, wer: p.id, gut: 1 });
}

// ---------- Gemeinsame Vorhaben ----------
// sim.vorhaben = [{ id, was, volk, x, z, haus, leute: [ids], chef, faul, fort 0..1, ab, bis }], höchstens 8 in der Welt
export const VORHABEN = {
  hausbau: { tat: 1, name: 'Hausbau', plan: 'baut gemeinsam', fertig: 'Das Haus steht.' }, feld: { tat: 0, name: 'Feldarbeit', plan: 'bestellt gemeinsam das Feld', fertig: 'Das Feld ist bestellt.' }, jagd: { tat: 5, name: 'Jagd', plan: 'geht gemeinsam jagen', fertig: 'Die Jagd war gut.' },
  forschung: { tat: 2, name: 'Forschung', plan: 'forscht gemeinsam', fertig: 'Etwas ist klarer geworden. Vieles nicht.' }, fest: { tat: 4, name: 'Fest', plan: 'bereitet ein Fest vor', fertig: 'Das Fest war laut und schön.' }, rettung: { tat: 4, name: 'Rettung', plan: 'hilft gemeinsam', fertig: 'Alle sind in Sicherheit.' },
};
const fuehrt = (w) => zug(w, I.EHRGEIZ) + zug(w, I.GESELLIG) * 0.5 + zug(w, I.MUT) * 0.5 + (w.char ? 25 : 0);
// Sagt ja, wer gern unter Leuten ist, die Person mag und nicht zu faul ist
export const sagtZu = (sim, w, chef) => { const p = 0.32 + (zug(w, I.GESELLIG) + zug(w, I.GUETE) + zug(w, I.FLEISS) - 150) / 320 + wert(w, chef.id) / 160 + (zug(chef, I.GESELLIG) - 50) / 250 + (w.liebe === chef.id ? 0.4 : 0) - (w.band?.[B.ZANK] === chef.id ? 0.9 : 0); return wurf(sim, w, chef, 81) < p; };
export function beginneVorhaben(sim, was, chef, ort, haus = 0) {
  const L = sim.vorhaben ||= [], W = VORHABEN[was]; if (!W || L.length >= 8) return null; stelleVor(chef); const leute = [chef.id];
  sim.nachbarn(chef.x, chef.z, (o) => { if (o === chef || o.tot || o.volk !== chef.volk || o.alter < 140 || o.krank || !o.ich || leute.length >= 7) return; stelleVor(o); if (o.band[B.VOR] || !sagtZu(sim, o, chef)) return; leute.push(o.id); }, 12);
  // Auch wer gerade woanders ist: Freunde und Partner werden geholt
  for (const e of chef.bez) if (e[1] > 35 && leute.length < 7 && !leute.includes(e[0])) { const o = finde(sim, e[0]); if (o && o.volk === chef.volk && o.alter >= 140 && !o.krank && !stelleVor(o).band[B.VOR] && sagtZu(sim, o, chef)) leute.push(o.id); }
  if (leute.length < 2) return null; let spitze = chef, faul = null;
  for (const id of leute) { const o = finde(sim, id); if (fuehrt(o) > fuehrt(spitze) + 12) spitze = o; if (o !== chef && zug(o, I.FLEISS) < 36 && (!faul || zug(o, I.FLEISS) < zug(faul, I.FLEISS))) faul = o; } if (faul === spitze) faul = null;
  const h = { id: sim.naechstesVorhaben = (sim.naechstesVorhaben || 0) + 1, was, volk: chef.volk, x: Math.round(ort.x * 10) / 10, z: Math.round(ort.z * 10) / 10, haus, leute, chef: spitze.id, faul: faul ? faul.id : 0, fort: 0, ab: sim.takt, bis: sim.takt + Z(was === 'hausbau' ? 900 : 480) }; if (was === 'hausbau') h.fort = bauVon(sim, haus)?.bau ?? 0;
  L.push(h); for (const id of leute) finde(sim, id).band[B.VOR] = h.id; const zweit = finde(sim, leute.find((id) => id !== spitze.id)); sprich(sim, wurf(sim, chef, zweit, 82) < 0.35 ? 'fuehrt' : 'arbeit', spitze, zweit); zeichen(sim, 'vorhaben', chef, zweit); return h;
}
export const vorhabenVon = (sim, w) => { const id = w.band?.[B.VOR]; if (!id || !sim.vorhaben) return null; for (const h of sim.vorhaben) if (h.id === id) return h; return null; };
const bauVon = (sim, id) => { for (const v of sim.voelker) for (const b of v.haeuser) if (b.id === id) return b.ruine ? null : b; return null; };
// gut: true geschafft, false gescheitert, null niemandes Schuld (die Baustelle ist weg)
function beende(sim, h, gut) {
  const l = []; for (const id of h.leute) { const w = finde(sim, id); if (w && w.band[B.VOR] === h.id) { w.band[B.VOR] = 0; l.push(w); } }
  for (let i = 0; i < l.length; i++) for (let k = i + 1; k < l.length; k++) { const f = l[i].id === h.faul || l[k].id === h.faul; aendere(sim, l[i], l[k], gut ? (f ? -3 : 7) : gut === null ? 0 : -2); }
  const v = sim.volk(h.volk), chef = finde(sim, h.chef); if (!gut) return; for (const w of l) if (w.id !== h.faul) erfahre(w, 'erfolg', 0.25); if (v) v.stimmung = klemme(v.stimmung + (h.was === 'fest' ? 0.02 : 0.006)); if (chef && l.length > 1) sprich(sim, 'fertig', chef, l[0] === chef ? l[1] : l[0]); if (chef) zeichen(sim, 'geschafft', chef, l.find((w) => w !== chef));
  if (h.was === 'fest' && chef) { sim.ereignisNahe?.(h.x, h.z, 16, { art: 'fest', stark: 0.6, wer: chef.id, gut: 1 }); melde(sim, `Die ${v?.name} feiern ein Fest. ${chef.name} hat es vorbereitet und vorab das Essen geprüft. Mehrmals.`, 'segen'); }
}
function vorhabenTakt(sim) {
  const L = sim.vorhaben ||= [];
  for (let i = L.length - 1; i >= 0; i--) {
    const h = L[i], W = VORHABEN[h.was]; let kraft = 0, n = 0, zank = 0;
    for (const id of h.leute) { const w = finde(sim, id); if (!w || w.band[B.VOR] !== h.id) continue; n++; if (id === h.faul || w.krank || w.flieht || (w.x - h.x) ** 2 + (w.z - h.z) ** 2 > 260 || w.tat >= 0 && w.tat !== W.tat) continue; kraft += (0.45 + (w.koennen ? w.koennen[W.tat] : 0.3)) * geschick(w, W.tat); if (w.band[B.ZANK] && h.leute.includes(w.band[B.ZANK])) zank++; }
    // Ein Haus ist fertig, wenn es steht, und nicht, wenn jemand lange genug danebengestanden hat
    const bau = h.was === 'hausbau' && h.haus ? bauVon(sim, h.haus) : undefined; if (bau === null) { beende(sim, h, null); L.splice(i, 1); continue; } if (bau) h.fort = Math.round(bau.bau * 1e4) / 1e4;
    if (n < 2 || sim.takt > h.bis && h.fort < 1) { beende(sim, h, false); L.splice(i, 1); continue; }
    // Gemeinsam geht es schneller, als jeder für sich rechnen würde. Streit im Trupp bremst alle.
    if (!bau) h.fort = Math.min(1, Math.round((h.fort + kraft * (1 + 0.12 * Math.min(n - 1, 5)) * (zank ? 0.4 : 1) * 0.024 / T) * 1e4) / 1e4);
    if (h.faul && h.fort > 0.4 && h.fort < 0.6) { const f = finde(sim, h.faul), c = finde(sim, h.chef); if (f && c && f !== c && sprich(sim, 'faul', c, f)) aendere(sim, c, f, -5, -2); }
    if (h.fort >= 1) { beende(sim, h, true); L.splice(i, 1); }
  }
  if (sim.takt % Z(60) !== 0 || L.length >= 8) return;
  for (const v of sim.voelker) {
    if (v.pop < 6 || v.andacht > 0) continue; let da = 0; for (const h of L) if (h.volk === v.id) da++; if (da >= 1 + Math.min(2, v.pop / 45 | 0)) continue;
    let chef = null, best = 0; for (const w of sim.wesen) if (w.volk === v.id && !w.tot && w.ich && w.alter > 200 && !w.krank && w.linie !== 1 && !(w.band && w.band[B.VOR])) { const x = fuehrt(w) * (0.5 + streu(w.id, sim.takt, 83)); if (x > best) { best = x; chef = w; } } if (!chef) continue;
    const u = streu(v.id, sim.takt, 84), bau = v.haeuser.find((b) => b.bau < 0.6 && !b.ruine), feld = v.haeuser.find((b) => b.typ === 'feld' && b.bau >= 1), schule = v.haeuser.find((b) => b.typ === 'schule' && b.bau >= 1), not = knapp(v);
    if (bau && u < 0.6) beginneVorhaben(sim, 'hausbau', chef, bau, bau.id); else if (not > 0.45 || u < 0.72) feld && u > 0.3 ? beginneVorhaben(sim, 'feld', chef, feld, feld.id) : beginneVorhaben(sim, 'jagd', chef, v); else if (u < 0.87) beginneVorhaben(sim, 'forschung', chef, schule || v, schule?.id || 0); else if (!v.imKrieg && !v.hungersnot) beginneVorhaben(sim, 'fest', chef, v);
  }
}

// ---------- Wirkung auf das Kultur-Netz ----------
// Schiebt die Ausgaben an: 0 Nahrung, 1 Bauen, 2 Forschen, 3 Beten, 4 Gemeinschaft, 5 Kämpfen. stunde: Uhr der Welt, wenn es sie gibt
export function beziehungsNeigung(sim, w, aus, stunde = -1) {
  const b = w.band; if (!b) return aus; const t = sim.takt, satt = 1 - knapp(sim.volk(w.volk));      // Mit leerem Speicher zählt erst das Essen, dann das Herz
  if (w.liebe > 0) { aus[4] += satt * ((stunde >= 17 && stunde < 21 ? 0.35 : 0) + Math.min(0.25, (t - b[B.TREFF]) / Z(400))); if (b[B.KIND]) aus[0] += 0.15; } else if (schwarm(w)) aus[4] += 0.2 * satt;
  if (b[B.VOR]) { const h = vorhabenVon(sim, w); if (!h) b[B.VOR] = 0; else if (h.faul !== w.id) { const k = VORHABEN[h.was].tat; aus[k] += (0.8 + w.ich[I.FLEISS] * 0.006) * (k ? satt : 1); } else aus[4] += 0.4 * satt; }
  if (b[B.ZANK]) { aus[4] += w.ich[I.GUETE] > 55 ? 0.15 * satt : -0.4; aus[5] += w.ich[I.REIZBAR] * 0.003; aus[2] -= 0.1; }
  if (b[B.TRAUER] > t) { aus[3] += 0.4 * satt; aus[4] += (w.ich[I.GESELLIG] - 45) * 0.008 * satt; aus[2] -= 0.2; }
  return aus;
}
const nahe = (w, o, r) => (o.x - w.x) ** 2 + (o.z - w.z) ** 2 < r * r;
// Zu wem zieht es w bei dieser Tätigkeit? null: zu niemand Bestimmtem
export function zielPerson(sim, w, tat) {
  const b = w.band; if (!b) return null; const t = sim.takt, weit = 60 / WEGDAUER;      // besucht wird, wer zu Fuß zu erreichen ist
  const h = vorhabenVon(sim, w); if (h && VORHABEN[h.was].tat === tat && h.faul !== w.id) { const c = finde(sim, h.chef === w.id ? h.leute.find((i) => i !== w.id) : h.chef); if (c && nahe(w, c, weit)) return c; }
  if (tat !== 4) { const p = w.liebe > 0 && finde(sim, w.liebe); return p && p.tat === tat && nahe(w, p, 30 / WEGDAUER) ? p : null; }
  let best = null, summe = 0;
  for (const e of w.bez) {
    const o = finde(sim, e[0]); if (!o || o.volk < 0 || !nahe(w, o, weit)) continue; const streit = b[B.ZANK] === o.id;
    const g = streit ? (t > b[B.ZANKBIS] - Z(60) ? zug(w, I.GUETE) * 0.03 : 0) : e[2] === ART.PAAR || e[2] === ART.BUND ? 4 : e[2] === ART.VERLIEBT ? 5 : e[2] === ART.FAMILIE ? 1 : e[1] > 20 ? e[1] * 0.03 + (o.band && o.band[B.TRAUER] > t ? zug(w, I.GUETE) * 0.04 : 0) : 0;
    if (!g) continue; summe += g; if (wurf(sim, w, o, 91) * summe < g) best = o;
  }
  return best;
}
// Steht jemand im Weg, dem w lieber ausweicht? Liefert die Person in der Nähe, sonst null
export function meide(sim, w, r = 5) { const b = w.band; if (!b) return null; for (const e of w.bez) if (e[2] === ART.RIVALE || e[2] === ART.FEIND || b[B.ZANK] === e[0]) { const o = finde(sim, e[0]); if (o && nahe(w, o, r)) return o; } return null; }
// Zusätzliche Belohnung nach einer Tat. Das Netz lernt daraus, mit wem und wann sich etwas lohnt.
export function lohnZuschlag(sim, w, tat) {
  const b = w.band; if (!b) return 0; let x = 0, gut = false, boese = false; const h = vorhabenVon(sim, w);
  for (const e of w.bez) { if (e[1] < 30 && e[1] > -30) continue; const o = finde(sim, e[0]); if (!o || !nahe(w, o, 8)) continue; if (e[0] === w.liebe) x += 0.08; else if (e[1] > 0) gut = true; else boese = true; }
  if (gut) x += 0.04; if (boese) x -= 0.08; if (h && VORHABEN[h.was].tat === tat) x += 0.12 + h.fort * 0.06; if (b[B.ZANK]) x -= 0.08; if (b[B.TRAUER] > sim.takt) x += tat === 4 || tat === 3 ? 0.08 : -0.05; return x;
}
// Wie gut geht die Arbeit heute? Nach Streit und in Trauer schlechter, im Trupp besser. Der Grundwert gleicht aus, was Gespräche und Streit an Arbeitszeit kosten.
export function arbeitsFaktor(sim, w) {
  const b = w.band; if (!b) return 1; let f = 1.06; if (b[B.ZANK]) f -= 0.14; if (b[B.TRAUER] > sim.takt) f -= 0.1; const h = vorhabenVon(sim, w);
  if (h) { if (h.faul === w.id) return 0.5; let n = 0; for (const id of h.leute) if (id !== w.id && id !== h.faul) { const o = finde(sim, id); if (o && nahe(w, o, 14)) n++; } f += 0.07 * Math.min(n, 4); } return f;
}
// Wen rettet w zuerst? Den Partner, dann Kinder und Eltern, dann Freunde, dann die Nächsten. ids: wer in Not ist
export function retteZuerst(sim, w, ids) {
  let best = null, bw = -1e9; for (const id of ids) { const o = finde(sim, id); if (!o || o === w) continue; const e = w.bez ? eintrag(w, id) : null, x = (w.liebe === id ? 400 : 0) + (e ? (e[2] === ART.FAMILIE ? 220 : 0) + e[1] : 0) + (o.volk >= 0 && o.alter < 180 ? 60 : 0) - Math.hypot(o.x - w.x, o.z - w.z) * 3; if (x > bw) { bw = x; best = o; } } return best;
}

// ---------- Tiere ----------
// Wie treu ist eine Art? Möwen, Adler und Wale bleiben ein Leben lang zusammen, Haie kennen sich nicht.
const TREU = { moewe: 0.95, adler: 1, urvogel: 0.7, wal: 0.8, trex: 0.45, raptor: 0.6, langhals: 0.3, dreihorn: 0.35, stachel: 0.2, flug: 0.75, echse: 0.15 };
const bindung = (w) => (w.art ? TREU[w.art] || 0 : w.form === 4 || w.form === 5 ? 0.3 : 0);
let suchW = null, suchO = null, suchD = 0, suchB = 0;
const sucheTier = (o) => { const w = suchW; if (o === w || o.tot || o.volk >= 0 || o.art !== w.art || !w.art && o.sippe !== w.sippe) return; const d = (o.x - w.x) ** 2 + (o.z - w.z) ** 2; suchB++; if (d < suchD) { suchD = d; suchO = o; } };
function tierBande(sim, w) {
  w.bez ||= []; w.liebe ||= 0; const l = w.bez, kind = w.alter < 110;
  for (let i = l.length - 1; i >= 0; i--) if (!finde(sim, l[i][0])) l.splice(i, 1);
  if (w.liebe && finde(sim, w.liebe)?.liebe !== w.id) w.liebe = 0;
  suchW = w; suchO = null; suchD = 196; suchB = 0; sim.nachbarn(w.x, w.z, sucheTier, 8); const o = suchO; if (!o) return; o.bez ||= []; o.liebe ||= 0; const u = wurf(sim, w, o, 101), e = eintrag(w, o.id);
  if (kind && o.alter < 130) { if (!e && l.length < 2 && u < 0.5) { l.push([o.id, 40, ART.SPIEL]); if (o.bez.length < 2) o.bez.push([w.id, 40, ART.SPIEL]); } return; }
  if (kind || o.alter < 110) return; if (e && e[2] === ART.SPIEL) { vergiss(w, o.id); return; }
  const treu = bindung(w); if (!w.liebe && !o.liebe && treu && u < treu * 0.5 && w.mutter !== o.id && o.mutter !== w.id && !(w.mutter && w.mutter === o.mutter)) { w.liebe = o.id; o.liebe = w.id; w.seit = o.seit = sim.takt; zeichen(sim, 'tierpaar', w, o); return; }
  // Zwei Platzhirsche: Der Schwächere merkt sich das und hält künftig Abstand
  if (o.id !== w.liebe && !e && l.length < 2 && w.ich && o.ich && w.ich[I.EHRGEIZ] + o.ich[I.EHRGEIZ] > 125 && u > 0.8) { l.push([o.id, -50, ART.RIVALE]); const stark = (q) => q.gene[G.GROESSE] + q.gene[G.MUSKEL] + q.ich[I.MUT] * 0.006; if (stark(w) < stark(o)) w.schreck = { x: o.x, z: o.z, gut: -1, ab: sim.takt + 1, rest: 12 }; else if (o.bez.length < 2) o.bez.push([w.id, -50, ART.RIVALE]); zeichen(sim, 'tierrivale', w, o); }
}
// Zu wem gehört dieses Tier gerade? Junge zur Mutter, Paare zueinander, Spielgefährten zueinander. Für die Herdenrichtung im Instinkt-Netz (Eingang 18 und 19)
export function gefaehrte(sim, w, r = 20) { const o = w.alter < 110 && w.mutter ? finde(sim, w.mutter) : null; if (o && nahe(w, o, r * 1.5)) return o; const p = w.liebe > 0 ? finde(sim, w.liebe) : null; if (p && nahe(w, p, r * 1.5)) return p; if (w.alter < 110 && w.bez) for (const e of w.bez) if (e[2] === ART.SPIEL) { const s = finde(sim, e[0]); if (s && nahe(w, s, r)) return s; } return null; }

// ---------- Ein Takt ----------
export function beziehungsTakt(sim) {
  const l = sim.wesen, t = sim.takt, n = Z(SCHRITT), m = n * 4;
  for (let i = 0; i < l.length; i++) { const w = l[i], q = t + w.id * 7; if (q % n !== 0 || w.tot) continue; if (w.volk >= 0) lebeMitAnderen(sim, w); else if (w.form >= 2 && q % m === 0) tierBande(sim, w); }
  gespraechsTakt(sim); if (t % 10 === 0) vorhabenTakt(sim);
}

// ---------- Anzeige ----------
const ART_NAME = ['kennt man', 'Freundschaft', 'Rivalität', 'heimlich verliebt', 'ein Paar', 'verheiratet', 'früher ein Paar', 'Familie', 'Feindschaft', 'unerwiderte Liebe', 'Spielgefährte'];
const artName = (e, st) => (e[2] === ART.BUND && st < 1 ? 'teilt die Höhle' : e[2] === ART.BEKANNT ? (e[1] > 20 ? 'mag man' : e[1] < -15 ? 'angespannt' : 'kennt man') : ART_NAME[e[2]]);
// Für den Steckbrief, das Wichtigste zuerst: [{ id, name, art, wert, gut }]
export function beziehungsBlatt(sim, w, n = 5) {
  if (!w.bez) return []; const st = sim.volk(w.volk)?.stufe || 0, rang = (e) => (e[0] === w.liebe ? 1000 : 0) + (e[2] === ART.VERLIEBT ? 500 : 0) + Math.abs(e[1]) + (e[2] === ART.BEKANNT ? 0 : 60);
  return w.bez.filter((e) => finde(sim, e[0]) && (e[2] !== ART.BEKANNT || Math.abs(e[1]) > 15)).sort((a, b) => rang(b) - rang(a) || a[0] - b[0]).slice(0, n).map((e) => { const o = finde(sim, e[0]); return { id: o.id, name: o.name || '', art: e[2] === ART.FAMILIE && w.band ? verwandtArt(w, o) : artName(e, st), wert: e[1], gut: e[1] >= 0 }; });
}
const JAHRE = 12;      // Takte je Lebensjahr, wenn ein Leben 1000 Takte hat
export function beziehungsStatus(sim, w) {
  if (w.volk < 0) { const p = w.liebe > 0 && finde(sim, w.liebe); return p ? 'Hat eine feste Bindung.' : ''; } if (!w.band || w.linie === 1) return ''; const t = sim.takt, st = sim.volk(w.volk)?.stufe || 0, o = w.liebe > 0 && finde(sim, w.liebe), k = w.band[B.KIND], kinder = k ? ` ${k === 1 ? 'Ein Kind' : `${gross(zahlwort(k, 's'))} Kinder`}.` : '';
  if (w.alter < ERWACHSEN) return w.alter < 160 ? 'Ein Kind.' : 'Noch jung.';
  if (o) { const e = eintrag(w, o.id), j = Math.max(0, Math.round((t - w.seit) / Z(JAHRE))), bund = e && e[2] === ART.BUND, zank = w.band[B.ZANK] === o.id; return `${bund ? (st < 1 ? `Teilt die Höhle mit ${o.name}` : `Verheiratet mit ${o.name}`) : `Mit ${o.name} zusammen`}${j > 1 ? `, seit ${j} Jahren` : j === 1 ? ', seit einem Jahr' : ', ganz frisch'}${zank ? '. Gerade reden sie nicht miteinander' : ''}.${kinder}`; }
  if (w.band[B.TRAUER] > t) return `In Trauer.${kinder}`; const s = finde(sim, schwarm(w)); if (s) return `Allein, aber verliebt in ${s.name}. Pst!${kinder}`; return `${w.band[B.EX] ? (w.band[B.EX] === 1 ? 'Getrennt.' : `${['', '', 'Zweimal', 'Dreimal', 'Viermal'][w.band[B.EX]] || 'Schon oft'} getrennt.`) : 'Allein lebend.'}${kinder}`;
}
export function vorhabenText(sim, w) { const h = vorhabenVon(sim, w); if (!h) return ''; const n = h.leute.length - 1, c = finde(sim, h.chef); return `${VORHABEN[h.was].name} mit ${n} ${n === 1 ? 'anderen Person' : 'anderen'}, ${Math.round(h.fort * 100)} % geschafft.${h.faul === w.id ? ' Hilft vor allem mit Blicken.' : h.chef === w.id ? ' Führt die Gruppe an.' : c ? ` Das Sagen hat ${c.name}.` : ''}`; }
// Ein Gedanke an die anderen, sonst ''. Wechselt langsam.
export function beziehungsGedanke(sim, w) {
  const b = w.band; if (!b || w.volk < 0) return ''; const t = sim.takt, wechsel = Math.floor(t / 160), s = finde(sim, schwarm(w)), nimm = (k, o) => { const l = GEDANKEN[k]; return fuelle(l[Math.floor(streu(w.id, wechsel, 111) * l.length)], w.name, o?.name || '', ''); };
  if (b[B.ZANK]) { const o = finde(sim, b[B.ZANK]); if (o) return nimm('zank', o); } if (b[B.TRAUER] > t) return nimm('trauer'); if (streu(w.id, wechsel, 112) > 0.45) return ''; if (s) return nimm('schwarm', s);
  if (w.liebe > 0) { const o = finde(sim, w.liebe), e = o && eintrag(w, o.id); return o ? nimm(e && e[2] === ART.BUND ? 'bund' : 'paar', o) : ''; } for (const e of w.bez) if (e[2] === ART.KORB && e[1] > 10) { const o = finde(sim, e[0]); if (o) return nimm('unerwidert', o); } return '';
}
// Für die Sprach-KI
export function beziehungsLage(sim, w) { if (w.volk < 0 || !w.bez) return ''; const l = beziehungsBlatt(sim, w, 4), h = vorhabenText(sim, w); return [beziehungsStatus(sim, w) && `Dein Leben mit anderen: ${beziehungsStatus(sim, w)}`, l.length ? `Menschen um dich: ${l.map((q) => `${q.name} (${q.art})`).join(', ')}.` : '', h && `Gerade gemeinsam: ${h}`].filter(Boolean).join('\n'); }

// ---------- Charaktere ----------
// Deren Beziehungen standen in w.char.bez ({ id: -1..1 }), w.char.liebe und w.char.schwarm. Alte Stände werden einmal übernommen, danach spiegelt w.char nur noch.
export function uebernimmChar(sim, w) {
  const c = w.char; if (!c || w.volk < 0) return; stelleVor(w); const l = Object.entries(c.bez || {}).map(([id, x]) => [+id, Math.round(x * 100)]).filter(([id]) => finde(sim, id)).sort((a, b) => Math.abs(b[1]) - Math.abs(a[1]));
  if (c.liebe) { const o = finde(sim, c.liebe); if (o && o.char?.liebe === w.id && w.liebe !== o.id) { stelleVor(o); for (const [p, q] of [[w, o], [o, w]]) { p.liebe = q.id; p.seit = sim.takt; const e = lerneKennen(p, q.id, 90, ART.BUND); if (e) e[2] = ART.BUND; } } }
  for (const [id, x] of l) { const e = lerneKennen(w, id, x); if (e && e[2] === 0) { e[1] = x; ordneStill(e); } } if (c.schwarm && !w.liebe) { const e = finde(sim, c.schwarm) && lerneKennen(w, c.schwarm, 40, ART.VERLIEBT); if (e) e[2] = ART.VERLIEBT; }
}
const ordneStill = (e) => { e[2] = e[1] >= 38 ? ART.FREUND : e[1] <= -75 ? ART.FEIND : e[1] <= -35 ? ART.RIVALE : ART.BEKANNT; };
// Hält w.char.bez, liebe und schwarm auf dem Stand von w.bez, ohne ein neues Objekt anzulegen. So laufen Entschlüsse, Wahl, Nachruf und Steckbrief unverändert weiter.
export function spiegleChar(w) { const c = w.char; if (!c || !w.bez) return; const m = c.bez ||= {}; for (const k in m) if (!eintrag(w, +k)) delete m[k]; for (const e of w.bez) m[e[0]] = e[1] / 100; c.liebe = w.liebe > 0 ? w.liebe : null; c.schwarm = schwarm(w) || null; }

// ---------- Speichern ----------
// Ein Text je Mensch aus 64 Zeichen Vorrat: ids als Abstand zur eigenen (3 Stellen), Wert und Art zusammen (2 Stellen), Fristen bezogen auf den Takt (2 Stellen)
const Z64 = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_', W64 = new Int8Array(128).fill(-1); for (let i = 0; i < 64; i++) W64[Z64.charCodeAt(i)] = i;
const zahl = (x, n) => { let t = ''; for (let i = 0; i < n; i++) { t = Z64[x & 63] + t; x = Math.floor(x / 64); } return t; }, lies = (t, p, n) => { let x = 0; for (let i = 0; i < n; i++) x = x * 64 + Math.max(0, W64[t.charCodeAt(p + i)]); return x; };
const ID0 = 131072, abId = (w, id) => (id && Math.abs(id - w.id) < ID0 ? id - w.id + ID0 : ID0), frist = (x, t) => klemme(x - t, 0, 4095), vorher = (x, t) => klemme(t - x, 0, 4095);
export function packe(w, takt) {
  const b = w.band; if (!b) return undefined; let t = ''; for (let i = 0; i < 6; i++) t += zahl(abId(w, b[i]), 3);
  t += zahl(w.seit, 4) + Z64[b[B.EX]] + Z64[b[B.KIND]]; for (let i = 0; i < 5; i++) t += Z64[b[B.LERN + i] + 31]; t += zahl(vorher(b[B.TREFF], takt), 2) + zahl(frist(b[B.TRAUER], takt), 2); const l = w.bez; t += Z64[l.length];
  for (const e of l) t += zahl(abId(w, e[0]), 3) + zahl((e[1] + 100) * 12 + e[2], 2); if (b[B.ZANK]) t += zahl(abId(w, b[B.ZANK]), 3) + zahl(frist(b[B.ZANKBIS], takt), 2); return t;
}
export function entpacke(w, t, takt) {
  w.band = null; w.bez = []; w.liebe = 0; w.seit = 0; stelleVor(w); if (typeof t !== 'string' || t.length < 34) return w; const b = w.band, id = (p) => { const d = lies(t, p, 3) - ID0; return d ? w.id + d : 0; }; for (let i = 0; i < 6; i++) b[i] = id(i * 3);
  w.seit = lies(t, 18, 4); b[B.EX] = lies(t, 22, 1); b[B.KIND] = lies(t, 23, 1); for (let i = 0; i < 5; i++) b[B.LERN + i] = lies(t, 24 + i, 1) - 31; b[B.TREFF] = takt - lies(t, 29, 2); { const x = lies(t, 31, 2); b[B.TRAUER] = x ? takt + x : 0; }
  const n = lies(t, 33, 1); let p = 34; for (let i = 0; i < n; i++, p += 5) { const x = lies(t, p + 3, 2), e = [id(p), Math.floor(x / 12) - 100, x % 12]; w.bez.push(e); if (e[2] === ART.PAAR || e[2] === ART.BUND) w.liebe = e[0]; } if (t.length >= p + 5) { b[B.ZANK] = id(p); b[B.ZANKBIS] = takt + lies(t, p + 3, 2); } return w;
}
// Nach dem Laden: Wer gerade an einem Vorhaben sitzt, steht in sim.vorhaben
export function nachLaden(sim) { for (const h of sim.vorhaben || []) for (const id of h.leute) { const w = finde(sim, id); if (w) stelleVor(w).band[B.VOR] = h.id; } for (const g of sim.gespraeche || []) for (const [i, o] of [[g.a, g.b], [g.b, g.a]]) { const w = finde(sim, i); if (w) { stelleVor(w); w.band[B.SPRICHT] = g.bis; w.band[B.MIT] = o; w.band[B.POSE] = (g.k.startsWith('streit') ? 2 : POSE_VON[g.k] || 1) + gewicht(g.k); } } }
