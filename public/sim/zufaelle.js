// Zufälle: Feuer, Unfälle, sinkende Schiffe, abstürzende Flugzeuge, aber auch Schätze, gerettete Kinder und fallende Torten.
// Jeder Zufall ist eine kleine Geschichte in vier Phasen (Anzeichen, Ereignis, Reaktion, Ausgang) mit wirklichen Bewohnern.
// Wie sie ausgeht, entscheiden die Helfer: wie viele kommen, was sie können, welches Gerät ihre Zeit kennt. Nichts davon schickt Gott,
// aber er kann eingreifen. Aller Zufall kommt aus einem eigenen, gespeicherten Strom, damit die übrige Welt ihren Lauf behält.
// Die Arten selbst stehen in zufallsarten.js, die Texte in zufallstexte.js, die Fahrten in fahrten.js.
import { Zufall, klemme } from './zufall.js';
import { G } from './gene.js';
import { merke } from './seele.js';
import { kann } from './volk.js';
import { TEXT, GOTT, HELFERRUF, LOESCHRUF, GAFFER, GERETTET, JUBEL, satz, reihung } from './zufallstexte.js';
import { MITTEL, begleite, fahrtOrt, planeFahrten, starteFahrt, uferBei } from './fahrten.js';
import { ZUFAELLE, ZUFALL_ARTEN } from './zufallsarten.js';
export { MITTEL, fahrtOrt, starteFahrt, ZUFAELLE, ZUFALL_ARTEN };
import { I, zug, erfahre } from './persoenlichkeit.js';
import { schlaeft } from './tagesablauf.js';
import { erlebnis, finde, retteZuerst, wert as verhaeltnis } from './beziehungen.js';
import { karte, schritt, tritHeraus } from './wege.js';
import { gehtempo } from './tempo.js';
import { bewerte } from './wahrnehmung.js';
export { sturzOrt } from './zufallsarten.js';
import { sturzOrt } from './zufallsarten.js';

const { hypot, cos, sin, atan2, min, max, abs, round, floor } = Math; export const r2 = (x) => round(x * 100) / 100;
export const stufe3 = (st) => (st < 1 ? 0 : st < 4 ? 1 : 2);
// Holz und Stroh brennen besser als Stein und Stahl
const BRENNBAR = [1.15, 1.1, 0.85, 1, 0.8, 0.7, 0.6, 0.5], GERAET = [1, 1, 1, 1.05, 1.1, 1.15, 1.25, 1.35], GROESSE = [1, 1, 1.1, 1.25, 1.5, 1.75, 2, 2];
export const NICHT_HAUS = new Set(['feld', 'feuer', 'vieh', 'park', 'hafen', 'markt', 'brunnen', 'windrad', 'startrampe', 'denkmal']);

// ---------- Zustand (wird mitgespeichert) ----------
// s: Stand des eigenen Stroms (zählt mit jeder Zahl weiter). klein, gross: frühester Takt des nächsten. zahl: Unglück, Glück, Komik bisher
// plan: großes Unglück, das auf eine passende Fahrt wartet. wunde: wer noch hinkt. aera: Buch über Tote je Zeitalter
const zustand = (sim) => (sim.zuf ||= { s: (Math.imul(sim.saat | 0, 0x9e3779b1) ^ Math.imul((sim.ort ?? -1) + 2, 0x392b5cfb)) >>> 0, n: 0, klein: sim.takt + 500, gross: sim.takt + 2400, zahl: [0, 0, 0], plan: null, piste: null, gleis: null, version: 0, letzte: [], wunde: [], aera: null, fahrtAb: 0, je: {} });
function mitStrom(sim, fn) { const q = zustand(sim), alt = sim.z, z = sim.z = new Zufall(q.s); try { return fn(z); } finally { q.s = z.s; sim.z = alt; } }
const GRUND = ['unfall', 'ertrunken', 'brand'];
export const zufallsTote = (sim) => GRUND.reduce((s, k) => s + (sim.zaehler.ursachen[k] || 0), 0);
// Durch Zufälle sterben in jedem Zeitalter weniger als 2 von 100 Menschen, die darin leben
function darfSterben(sim) { const a = sim.zuf.aera; return !sim.schutz && a.tote + 1 <= 0.016 * (a.menschen + (sim.zaehler.kinder || 0) - a.geb); }
function aera(sim) { const q = sim.zuf; if (!q.aera || q.aera.z !== sim.zeitalter) q.aera = { z: sim.zeitalter, menschen: sim.menschen, geb: sim.zaehler.kinder || 0, tote: 0 }; }

// ---------- Leute ----------
export const LEUTE = new Map(), BELEGT = new Set();
function sammle(sim) {
  laut = false;      // gilt nur für den Zufall, der gerade Leute sucht: sonst weckte das Feuer einer anderen Welt hier die Schläfer
  himmel = sim.goettlich || null; himmelTakt = sim.takt;
  LEUTE.clear(); BELEGT.clear(); for (const z of sim.zufaelle) for (const i in z.rollen) BELEGT.add(+i); for (const f of sim.fahrten) for (const i of f.an) BELEGT.add(i); for (const w of sim.zuf.wunde) BELEGT.add(w[0]);
  for (const i of BELEGT) { const w = finde(sim, i); if (w) LEUTE.set(i, w); }      // nachschlagen statt alle Wesen durchsehen
}
// laut: Feuer und große Unglücke wecken auch Schlafende. Bei allem anderen darf man liegen bleiben.
let laut = false;
// Wen der Himmel gerade führt (als Schaf, im Traum, im Schnee, auf der Reise), der hat keine Zeit für Zufälle
let himmel = null; const geleitet = (w) => { const p = himmel?.leute[w.id]; return !!p && !!(p.tier || p.schnee || p.zug || p.umzug || p.schlaf > himmelTakt); }; let himmelTakt = 0;
const frei = (w) => !w.tot && w.volk >= 0 && w.linie !== 1 && w.koennen && !w.krank && w.alter > 110 && !w.flieht && !w.schau && !BELEGT.has(w.id) && (laut || !schlaeft(w)) && !geleitet(w);
export function suche(sim, n, x, z, weit, ok = frei, vid = null) {
  const l = []; for (const w of sim.wesen) { if (!ok(w) || (vid !== null && w.volk !== vid)) continue; const d = (w.x - x) ** 2 + (w.z - z) ** 2; if (d < weit * weit) l.push([d, w]); }
  l.sort((a, b) => a[0] - b[0] || a[1].id - b[1].id); return l.slice(0, n).map((e) => e[1]);
}
// Ein paar Leute, die ohnehin in der Nähe sind: nicht immer die Allernächsten
export const nimm = (sim, v, n, x = v.x, z = v.z, weit = 60, ok = frei) => { const l = suche(sim, n * 3 + 2, x, z, weit, ok, v.id), a = []; while (a.length < n && l.length) a.push(l.splice(sim.z.ganz(min(l.length, n + 3)), 1)[0]); return a; };
export function rolle(z, w, r, mehr) { z.rollen[w.id] = { r, x: r2(w.x), z: r2(w.z), ab: z.takt, ...mehr }; BELEGT.add(w.id); LEUTE.set(w.id, w); w.posse = null; w.betet = false; const l = r === 'helfer' ? z.helfer : r === 'gaffer' ? null : z.opfer; if (l && !l.includes(w.id)) { l.push(w.id); z.namen[w.id] = w.name; } return z.rollen[w.id]; }
export function sage(sim, ro, text, dauer = 45) { if (!text || !ro) return; ro.t = text; ro.tb = sim.takt + dauer; }
// Ruhig stehen und in eine Richtung schauen. Nutzt die vorhandene Reaktion, deshalb braucht das Leben der Menschen keine Sonderregel
export function halte(sim, w, bx, bz, ro = null) {
  const d = hypot(bx - w.x, bz - w.z) || 1, e = w.re?.zufall ? w.re : (w.re = { art: 'herbei', x: 0, z: 0, ab: 0, rest: 0, text: '', zufall: 1 }); e.x = w.x + (bx - w.x) / d * 1.4; e.z = w.z + (bz - w.z) / d * 1.4; e.ab = sim.takt; e.rest = 4; e.text = ro?.t && sim.takt < ro.tb ? ro.t : ''; w.flieht = false; if (d > 0.1) w.r = atan2(bz - w.z, bx - w.x); w.tempo = 0;
}
const halteVorn = (sim, w, r) => halte(sim, w, w.x + cos(w.r), w.z + sin(w.r), r);
export function gehe(sim, w, x, z, eile = 0, nah = 0.4) {
  return schritt(sim, w, x, z, eile ? (0.2 + w.gene[G.MUSKEL] * 0.1) * 1.4 : gehtempo(w), nah) && hypot(x - w.x, z - w.z) < 3.8;      // bis an die Wand, wenn dort ein Haus steht; an der Ecke eines großen Baus ist die Mitte weiter weg
}
export function entlasse(sim, w) { if (!w || w.tot) return; if (sim.welt.h(w.x, w.z) < sim.welt.meer - 0.3) { const u = uferBei(sim, w.x, w.z, 70); if (u) { w.x = w.px = u[0]; w.z = w.pz = u[1]; } } w.re = null; w.tat = -1; w.tempo = 0; }
export function setzeHin(w, x, z) { w.x = w.px = klemme(x, -97, 97); w.z = w.pz = klemme(z, -97, 97); }

// ---------- Orte ----------
export const hausVon = (sim, id) => { if (id) for (const v of sim.voelker) for (const b of v.haeuser) if (b.id === id) return b; return null; };
const steht = (b) => b.bau >= 1 && !b.ruine;
export const haeuser = (v, fn = (b) => !NICHT_HAUS.has(b.typ)) => v.haeuser.filter((b) => steht(b) && fn(b));
export const hausAbstand = (sim, x, z) => { let d = 1e9; for (const v of sim.voelker) for (const b of v.haeuser) { const q = hypot(b.x - x, b.z - z); if (q < d && b.typ !== 'feld') d = q; } return d; };
export const wegFrei = (sim, x, z) => sim.welt.h(x, z) > sim.welt.meer + 0.4;
export function platz(sim, x, z, von, bis, abst = 1.8) {
  for (let i = 0; i < 70; i++) { const a = sim.z.bereich(0, 6.283), d = von + (bis - von + max(0, i - 25) * 0.8) * Math.sqrt(sim.z.zahl()), px = x + cos(a) * d, pz = z + sin(a) * d, h = sim.welt.h(px, pz) - sim.welt.meer; if (h > 0.6 && h < 11 && sim.welt.drin(px, pz) && sim.welt.neigung(px, pz) < 0.6 && hausAbstand(sim, px, pz) > abst && !sim.voelker.some((v) => v.haeuser.some((b) => b.typ === 'feld' && abs(b.x - px) < 2.4 && abs(b.z - pz) < 2.4))) return [r2(px), r2(pz)]; } return null;
}
const wasserstelle = (sim, x, z, weit = 30) => { let best = null, bd = weit; for (const v of sim.voelker) for (const b of v.haeuser) if (b.typ === 'brunnen' && steht(b)) { const d = hypot(b.x - x, b.z - z) || 1; if (d < bd) { bd = d; best = [b.x + (x - b.x) / d * 1.1, b.z + (z - b.z) / d * 1.1]; } } if (best) return best; const u = uferBei(sim, x, z, weit); return u && [u[0], u[1]]; };
export const kuestenAbstand = (sim, x, z) => { for (let d = 1; d < 46; d += 1.5) for (let a = 0; a < 6.28; a += 0.5) { const px = x + cos(a) * d, pz = z + sin(a) * d; if (abs(px) < 99 && abs(pz) < 99 && sim.welt.h(px, pz) > 0) return d; } return 46; };
const ortName = (sim, z) => { const v = sim.volk(z.v); if (!v) return 'auf der Insel'; const o = v.orte?.length ? v.orte.reduce((a, b) => (hypot(b.x - z.x, b.z - z.z) < hypot(a.x - z.x, a.z - z.z) ? b : a)) : null; return o && hypot(o.x - z.x, o.z - z.z) < 30 ? `in ${o.name}` : `bei den ${v.name}`; };

// ---------- Bausteine einer Geschichte ----------
const rufe = (z) => TEXT[z.art].ruf[stufe3(z.st)] || [];
export const ruftAus = (sim, z) => (rufe(z).length ? satz(sim.z.wahl(rufe(z)), { E: z.namen[z.opfer[0]] }) : '');
export function verletze(sim, z, w, not) { const n = r2(klemme(not, 0.15, 0.92)), r = rolle(z, w, 'verletzt', { not: n, pose: n > 0.42 ? 'liegt' : 'sitzt', schwer: !!z.gross && n > 0.5 && sim.z.chance(0.4) }); sage(sim, r, ruftAus(sim, z) || 'Au!', 50); w.angst = klemme(w.angst + 0.25); return r; }
export function brenne(z, b, f = 0.15) { if (!z.feuer.some((q) => q.b === b.id)) z.feuer.push({ b: b.id, x: b.x, z: b.z, f, s: 0, st: b.stufe || 0 }); }
export function brenneFrei(z, x, zz, f, st = 4, gr = 1) { z.feuer.push({ b: 0, x: r2(x), z: r2(zz), f, s: 0, st, gr }); }
export function sterbe(sim, z, w, grund) {
  if (z.rettung || !z.gross || !darfSterben(sim)) return false;      // Kleine Unglücke gehen glimpflich aus
  const n = sim.zaehler.tode; sim.stirb(w, grund); if (sim.zaehler.tode === n) return false;
  sim.zuf.aera.tote++; z.tote.push(w.name); delete z.rollen[w.id]; for (const o in z.rollen) { const q = LEUTE.get(+o); if (q?.erinnerung) merke(sim, q, `${w.name} ist bei dem Unglück gestorben. Ich war dabei.`, 0.7); } return true;
}
// Wie die Leute es wahrnehmen (REIZ in wahrnehmung.js)
const reizVon = (z) => { const E = ZUFAELLE[z.art]; return z.kl === 'g' ? 'schoen' : z.kl === 'k' ? 'streit' : /explosion|fehlstart|chemie/.test(z.art) ? 'explosion' : /absturz|luftschiff|notwasser/.test(z.art) ? 'absturz' : E.see ? 'schiffbruch' : E.feuer ? 'feuer' : 'unfall'; };
export function ruf(sim, z, r = 22, art = 'staunen', liste = null, zahl = 8) {
  if (sim.ereignisNahe) return sim.ereignisNahe(z.x, z.z, r, { art: reizVon(z), stark: z.gross ? 0.9 : z.kl === 'u' ? 0.45 : 0.4, wer: z.opfer[0], opfer: z.opfer, gut: z.kl === 'u' ? -1 : 1 });
  // Solange es die Wahrnehmung nicht gibt, schauen die Nächsten von selbst auf
  for (const w of suche(sim, zahl, z.x, z.z, r)) { if (w.re) continue; const d = hypot(w.x - z.x, w.z - z.z), text = sim.z.chance(0.6) ? (liste ? sim.z.wahl(liste) : ruftAus(sim, z)) : ''; w.re = { art: art === 'flucht' && d > 9 ? 'staunen' : art, x: z.x, z: z.z, ab: sim.takt + 1 + round(d / 7), rest: 20 + sim.z.ganz(20), text }; if (z.kl === 'u' && d < 12) w.angst = klemme(w.angst + 0.12); }
}
// Wer hilft, wer schaut nur? Mut, Güte und Nähe entscheiden, müde Leute bleiben sitzen
const MUT = (w) => (zug(w, I.MUT) + zug(w, I.GUETE)) * 0.01 - 0.5 + 0.5 + w.koennen[4] * 0.4 + w.koennen[1] * 0.2 - w.angst * 0.25 + (w.e - 0.5) * 0.2;
function hole(sim, z, n, weit = 34, gaffer = 3) {
  z.takt = sim.takt;      // Ein kleines Dorf kann nicht alle entbehren
  laut = z.gross || z.feuer.length > 0; const pop = sim.volk(z.v)?.pop || 20; n = min(n, max(2, round(pop * 0.22))); gaffer = min(gaffer, max(1, round(pop * 0.1)));
  const zahl = () => z.helfer.filter((i) => z.rollen[i]).length, fehlt = n - zahl(); if (z.gesucht > 30 || fehlt <= 0 && z.gesucht) return; z.gesucht = (z.gesucht || 0) + 1;
  for (const w of suche(sim, max(0, fehlt) * 2 + gaffer, z.x, z.z, weit, (w) => frei(w) && !z.fort?.[w.id])) {
    if (MUT(w) + sim.z.zahl() * 0.5 > 0.45 && zahl() < n) { const r = rolle(z, w, 'helfer', { wert: 0 }); if (z.kl === 'u' && sim.z.chance(0.5)) sage(sim, r, sim.z.wahl((z.feuer.length ? LOESCHRUF : HELFERRUF)[stufe3(z.st)]), 50); }
    else if (Object.values(z.rollen).filter((q) => q.r === 'gaffer').length < gaffer) { const a = atan2(w.z - z.z, w.x - z.x), d = (z.gross ? 6.5 : 3.8) + sim.z.zahl() * 2.5, r = rolle(z, w, 'gaffer', {}); r.x = r2(z.x + cos(a) * d); r.z = r2(z.z + sin(a) * d); r.sagt = sim.takt + 30 + sim.z.ganz(90); }
  }
}
export const kraft = (w, i) => 0.45 + w.koennen[i] * 0.7 + w.gene[G.MUSKEL] * 0.25 + (w.segen > 0 ? 0.3 : 0);

// Das Haus muss neu gebaut werden. Eine Hütte aus Ästen steht schneller wieder als ein Haus aus Stein
function niedergebrannt(sim, z, b) { b.bau = (b.stufe || 0) < 2 ? 0.3 : 0.06; sim.gebaeudeVersion++; z.haeuser++; }
// Feuer wächst, frisst Haus und Nachbarhaus, Wasser hält dagegen
function brennt(sim, z) {
  const nass = sim.nass > 0.25 ? sim.nass * 0.065 : 0, trocken = nass ? 0.6 : 1 + 0.9 * (sim.trocken || 0) + 0.5 * (sim.sturm || 0); let wasser = 0;
  const offen = z.feuer.filter((f) => !f.aus && f.f > 0); for (const i of z.helfer) { const r = z.rollen[i], q = LEUTE.get(i); if (q && r?.da && r.arbeit === 'löscht') { const k = kraft(q, 1); wasser += 0.0027 * k; r.wert += k * 0.01; } }
  wasser *= GERAET[z.st]; for (const q of z.wagen) if (q.da && q.art === 'feuerwehr') wasser += 0.0066; z.guss = r2(wasser * 100);
  for (const f of z.feuer) {
    if (f.aus) { f.f = max(0, f.f - 0.0035 - nass - wasser * 0.5); continue; } if (f.f <= 0) continue;
    const br = BRENNBAR[f.st]; f.f = min(1, f.f + 0.0165 * br * trocken * (1 - f.f * 0.35) - wasser / max(1, offen.length) / GROESSE[f.st] - nass); if (nass && sim.gottNah > 0.25 && z.gott !== 'zorn') z.gott ||= 'regen';
    if (f.f <= 0) { f.f = 0; continue; } f.s += f.f * 0.0048 * (0.5 + br * 0.5);
    const b = f.b ? hausVon(sim, f.b) : null; if (f.b && !b) { f.aus = true; continue; }
    if (f.s >= 1) { f.aus = true; f.f = 0.5; if (b) { niedergebrannt(sim, z, b); sim.signal('einsturz', b.x, b.z); } continue; }
    if (b && f.f > 0.7 && sim.takt % 10 === 0 && z.feuer.length < 5 && sim.z.chance(0.022 * trocken * br)) { let n = null, nd = 4.2; for (const v of sim.voelker) for (const o of v.haeuser) if (steht(o) && !NICHT_HAUS.has(o.typ) && !z.feuer.some((q) => q.b === o.id)) { const d = hypot(o.x - f.x, o.z - f.z); if (d < nd) { nd = d; n = o; } } if (n && sim.z.chance(BRENNBAR[n.stufe || 0])) { brenne(z, n, 0.12); sim.signal('zufall', n.x, n.z, { art: 'griff', id: z.id }); } }
  }
}
// Eimerkette vom Wasser zum Feuer. Ist der Weg zu lang für die Zahl der Hände, laufen sie mit dem Eimer hin und her
function loeschordnung(sim, z) {
  const f = z.feuer.reduce((a, b) => (b.aus || b.f <= 0 ? a : !a || b.f > a.f ? b : a), null), l = z.helfer.filter((i) => { const r = z.rollen[i]; return r && !r.pflegt && !r.held && !r.rudert; }); if (!f) { for (const i of l) z.rollen[i].lauf = false; z.kette = null; return; }
  if (z.quelle === undefined) { const q = wasserstelle(sim, f.x, f.z); z.quelle = q ? q.map(r2) : null; } const q = z.quelle;
  if (z.st >= 5 || !q) { l.forEach((i, j) => { const a = (j + 0.5) / l.length * 4.4 + (z.id % 6); Object.assign(z.rollen[i], { x: r2(f.x + cos(a) * 3.1), z: r2(f.z + sin(a) * 3.1), bx: f.x, bz: f.z, arbeit: 'löscht', pose: 'spritzt' }); }); z.kette = null; return; }
  const d = hypot(f.x - q[0], f.z - q[1]) || 1, ax = f.x + (q[0] - f.x) / d * 2.4, az = f.z + (q[1] - f.z) / d * 2.4, n = l.length, lauf = d / max(1, n) > 2.1; z.kette = { a: q, b: [r2(ax), r2(az)], lauf };
  l.forEach((i, j) => { const r = z.rollen[i]; Object.assign(r, { arbeit: 'löscht', bx: f.x, bz: f.z, lauf, pose: 'eimer', platz: j }); if (!lauf) { const t = n < 2 ? 1 : j / (n - 1); r.x = r2(q[0] + (ax - q[0]) * t); r.z = r2(q[1] + (az - q[1]) * t); } });
}
// Verletzte brauchen Pflege, sonst wird es ernst
function pflege(sim, z) {
  const v = sim.volk(z.v), heil = (v && kann(v, 'Medizin') ? 1.8 : 1) * (z.st >= 5 ? 1.3 : 1); for (const k in z.rollen) {
    const r = z.rollen[k]; if (r.r !== 'verletzt' || r.stabil) continue; const w = LEUTE.get(+k); if (!w) continue; let hilfe = 0;
    for (const i of z.helfer) { const h = z.rollen[i]; const o = LEUTE.get(i); if (o && h?.pflegt === +k && h.da) { const p = (0.5 + o.koennen[4] * 0.9 + (o.char?.rolle === 'heiler' ? 1 : 0)) * 0.005 * heil; hilfe += p; h.wert += p * 2; } } for (const q of z.wagen) if (q.da && q.art === 'rettung') hilfe += 0.006;
    r.not += (r.schwer ? 0.0052 : 0.0014) - hilfe; if (r.not <= 0) { Object.assign(r, { stabil: true, not: 0, pose: 'sitzt', gepflegt: true }); sage(sim, r, sim.z.wahl(GERETTET[stufe3(z.st)]), 70); z.gerettet++; }
    else if (!r.schwer && sim.takt - (r.ab ?? sim.takt) > 110) Object.assign(r, { stabil: true, not: 0, pose: 'sitzt' });      // Wer nicht schwer verletzt ist, verbindet sich irgendwann selbst
    else if (r.not >= 1 && !sterbe(sim, z, w, z.grund || 'unfall')) Object.assign(r, { stabil: true, not: 0.4, allein: true });
  }
}
function pflegeordnung(sim, z, hoch = 2) {
  const offen = Object.keys(z.rollen).filter((k) => z.rollen[k].r === 'verletzt' && !z.rollen[k].stabil).map(Number); for (const i of z.helfer) { const r = z.rollen[i]; if (r?.pflegt && !offen.includes(r.pflegt)) Object.assign(r, { pflegt: 0, pose: null, da: false }); }
  for (const o of offen.sort((a, b) => z.rollen[b].not - z.rollen[a].not)) for (let k = z.helfer.filter((i) => z.rollen[i]?.pflegt === o).length; k < hoch; k++) {
    let b = null, bd = 1e9; const op = LEUTE.get(o); if (op) for (const i of z.helfer) { const r = z.rollen[i]; if (!r || r.pflegt || r.held || r.rudert || r.graebt) continue; const w = LEUTE.get(i); if (!w) continue; const d = hypot(w.x - op.x, w.z - op.z) - (w.liebe === o ? 40 : max(0, verhaeltnis(w, o)) * 0.12); if (d < bd) { bd = d; b = r; } } if (!b) break; /* zuerst zu den eigenen Leuten */ Object.assign(b, { pflegt: o, pose: 'kniet', da: false, arbeit: 'pflegt', seite: k, lauf: false });
  }
}
// Schwimmer, Boote, Ufer
function rettungAusSee(sim, z) {
  const im = Object.keys(z.rollen).filter((k) => z.rollen[k].r === 'schwimmt').map(Number), u = z.ufer ||= (sim.takt - z.pt) % 30 < 2 ? uferBei(sim, z.x, z.z, 60) : null;      // die Suche ist teuer, deshalb nicht jeden Takt
  if (u && im.length) {
    const bereit = z.helfer.filter((i) => z.rollen[i] && !z.rollen[i].rudert && !z.rollen[i].pflegt); bereit.forEach((i, k) => { const q = (k % 5 - 2) * 0.75; Object.assign(z.rollen[i], { x: r2(u[0] - sin(u[2]) * q), z: r2(u[1] + cos(u[2]) * q), bx: z.x, bz: z.z, arbeit: 'ufer', pose: k % 3 ? null : 'winkt' }); });
    const da = bereit.filter((i) => z.rollen[i].da), je = z.st >= 5 ? 1 : 2; if (da.length >= je && z.boote.length < 4 && z.boote.filter((b) => b.mann.length).length < (im.length > 2 ? 2 : 1)) { const x = u[0] + cos(u[2]) * 1.6, zz = u[1] + sin(u[2]) * 1.6, mann = da.slice(0, je); z.boote.push({ x, z: zz, px: x, pz: zz, r: u[2], mann, an: [], st: z.st, voll: z.st >= 4 ? 6 : 4 }); for (const i of mann) Object.assign(z.rollen[i], { rudert: true, da: false, pose: 'rudert' }); }
  }
  for (const b of z.boote) {
    b.px = b.x; b.pz = b.z; if (b.fertig) continue; b.mann = b.mann.filter((i) => z.rollen[i]); b.an = b.an.filter((i) => z.rollen[i]); let ziel = null, bd = 1e9; if (b.an.length < b.voll) for (const k of im) { const w = LEUTE.get(k); if (!w || z.rollen[k]?.r !== 'schwimmt') continue; const d = hypot(w.x - b.x, w.z - b.z) + (z.boote.some((o) => o !== b && o.ziel === k) ? 14 : 0); if (d < bd) { bd = d; ziel = k; } } b.ziel = ziel;
    const w = ziel && LEUTE.get(ziel), zx = w ? w.x : u ? u[0] : b.x, zz = w ? w.z : u ? u[1] : b.z, d = hypot(zx - b.x, zz - b.z);
    if (w && d < 1.1) { z.rollen[ziel].r = 'bord'; b.an.push(ziel); for (const i of b.mann) z.rollen[i].wert += 1; sage(sim, z.rollen[ziel], sim.z.wahl(GERETTET[stufe3(z.st)]), 50); continue; }
    if (!w && !u) continue;      // weit und breit kein Ufer: Das Boot bleibt, wo es ist, bis die Geschichte zu Ende geht
    if (!w && d < 1.9) { for (const k of [...b.an, ...b.mann]) { const p = LEUTE.get(k), r = z.rollen[k]; if (!p || !r) continue; const s = sim.z.bereich(-1.6, 1.6), l = sim.z.bereich(0.2, 1.4); setzeHin(p, u[0] - sin(u[2]) * s - cos(u[2]) * l, u[1] + cos(u[2]) * s - sin(u[2]) * l); if (b.an.includes(k)) { z.gerettet++; Object.assign(r, { r: 'verletzt', stabil: true, not: 0, pose: 'sitzt', decke: true, geborgen: true, x: p.x, z: p.z }); } else Object.assign(r, { rudert: false, pose: 'jubel', da: true, x: p.x, z: p.z }); } b.an = []; b.mann = []; b.fertig = true; continue; }
    const t = min(d, b.st >= 5 ? 0.34 : b.st >= 4 ? 0.22 : 0.17), a = atan2(zz - b.z, zx - b.x); for (const q of [0, 0.5, -0.5, 1, -1, 1.6, -1.6, 2.3, -2.3]) { const nx = b.x + cos(a + q) * t, nz = b.z + sin(a + q) * t; if (sim.welt.h(nx, nz) < max(sim.welt.meer - (d < 4 ? -0.3 : 0.25), sim.welt.h(b.x, b.z) + 0.01)) { b.x = nx; b.z = nz; b.r += atan2(sin(a + q - b.r), cos(a + q - b.r)) * 0.3; break; } }
  }
  const sturm = 1 + (sim.sturm || 0) * 1.5 + (sim.eis || 0); for (const k of im) {
    const r = z.rollen[k], w = LEUTE.get(k); if (!w || r.r !== 'schwimmt') continue; const halt = !z.unter && hypot(w.x - z.x, w.z - z.z) < 3.2; r.kraft -= r.nixe ? 0 : 0.0026 * sturm * (halt ? 0.8 : 1);
    if (u) { const a = atan2(u[1] - w.z, u[0] - w.x); if (!halt || r.nixe || z.boote.length === 0 && sim.takt - z.pt > 220) { const t = (0.045 + w.gene[G.MUSKEL] * 0.025) * (z.rettung ? 2.4 : 1); w.x += cos(a) * t; w.z += sin(a) * t; } w.r = a; }
    if (sim.welt.h(w.x, w.z) > sim.welt.meer - 0.3) { Object.assign(r, { r: 'verletzt', stabil: true, not: 0, pose: 'sitzt', decke: true, selbst: !r.nixe, x: r2(w.x), z: r2(w.z) }); z.gerettet++; continue; }
    if (r.kraft <= 0 && !sterbe(sim, z, w, 'ertrunken')) { r.kraft = 0.5; if (u) setzeHin(w, w.x + (u[0] - w.x) * 0.4, w.z + (u[1] - w.z) * 0.4); }
  }
}
// Löschfahrzeug, Krankenwagen: fahren vom Ort her an und weichen Häusern aus
function schickeWagen(sim, z, art) {
  if (z.wagen.some((q) => q.art === art)) return; let best = null, bw = 1e9; for (const v of sim.voelker) for (const b of v.haeuser) if (steht(b)) { const d = hypot(b.x - z.x, b.z - z.z); if (d < 11 || d > 42) continue; const g = abs(d - 20) + (art === 'rettung' && b.typ === 'klinik' ? -30 : 0); if (g < bw && wegFrei(sim, b.x + sin(b.rot) * 1.9, b.z + cos(b.rot) * 1.9)) { bw = g; best = b; } }
  let x, zz; if (best) { x = best.x + sin(best.rot) * 1.9; zz = best.z + cos(best.rot) * 1.9; } else { const p = platz(sim, z.x, z.z, 14, 26, 1.5); if (!p) return; [x, zz] = p; } z.wagen.push({ art, x, z: zz, px: x, pz: zz, hx: r2(x), hz: r2(zz), r: atan2(z.z - zz, z.x - x), da: false, ab: sim.takt, st: z.st });
}
function fahre(sim, z, q, x, zz, nah = 3.4) {
  q.px = q.x; q.pz = q.z; const d = hypot(x - q.x, zz - q.z); if (d < nah) return true; const t = min(d, 0.52), a = atan2(zz - q.z, x - q.x); let bw = 1e9, b = null;
  for (const e of [0, 0.4, -0.4, 0.8, -0.8, 1.25, -1.25, 1.8, -1.8, 2.5, -2.5]) { const nx = q.x + cos(a + e) * t, nz = q.z + sin(a + e) * t, h = sim.welt.h(nx, nz) - sim.welt.meer; if (h < 0.3 || h > 13) continue; const m = hausAbstand(sim, q.x + cos(a + e) * 1.4, q.z + sin(a + e) * 1.4), g = abs(e) * 0.8 + (m < 1.5 ? (1.5 - m) * 4 : 0) + abs(atan2(sin(a + e - q.r), cos(a + e - q.r))) * 0.25; if (g < bw) { bw = g; b = [nx, nz, a + e]; } }
  if (b) { [q.x, q.z] = b; q.r += atan2(sin(b[2] - q.r), cos(b[2] - q.r)) * 0.35; } return sim.takt - q.ab > 200 && d < 12 || d < 2.2 && sim.takt - q.ab > 90;
}

// ---------- Ablösung ----------
// Niemand steht einen halben Tag an der Eimerkette: Nach 150 Takten kommt jemand anderes, wer nur schaut, hat nach 100 genug gesehen, und wer versorgt ist, darf nach Hause.
// Was sie getan haben, bleibt in z.fort, damit am Ende die Richtigen genannt werden
const SCHICHT = 140, GENUG = 90, VERSORGT = 50, lebtNoch = (sim, i) => LEUTE.get(i) || finde(sim, i);
function verabschiede(sim, z, k) { const r = z.rollen[k], w = LEUTE.get(+k); delete z.rollen[k]; if (r.r === 'verletzt') hinkt(sim, z, +k, r); const f = (z.fort ||= {})[k] = { r: r.r }; for (const i of ['wert', 'gepflegt', 'allein', 'selbst', 'geborgen', 'wund']) if (r[i]) f[i] = i === 'wert' ? r2(r[i]) : r[i]; BELEGT.delete(+k); entlasse(sim, w); }
function hinkt(sim, z, i, r) { if (z.kl !== 'u' || r.wund || !z.opfer.includes(i) || !(r.gepflegt || r.allein)) return; r.wund = 1; const v = sim.volk(z.v); sim.zuf.wunde.push([i, (r.allein ? 700 : 380) * (v && kann(v, 'Medizin') ? 0.5 : 1)]); }
function loeseAb(sim, z) {
  for (const k in z.rollen) {
    const r = z.rollen[k], seit = sim.takt - (r.ab ??= sim.takt), eigen = (+k * 7) % 24; if (r.r === 'helfer' ? seit > SCHICHT + eigen && !r.held && !r.rudert : r.r === 'gaffer' ? seit > GENUG + eigen : (r.r === 'steht' || r.r === 'verletzt' && r.stabil) && z.kl === 'u' && sim.takt - (r.gut ??= sim.takt) > VERSORGT + eigen) verabschiede(sim, z, k);
  }
}
// Ist alles vorbei, geht man nach einem Moment auseinander. Nur die Verletzten bleiben etwas länger sitzen
const geheHeim = (sim, z, t) => { for (const k in z.rollen) if (t > (z.rollen[k].r === 'verletzt' ? 60 : 30) + (+k * 7) % 20) verabschiede(sim, z, k); };

// ---------- Was die Beteiligten in jedem Takt tun ----------
export const drinnen = (z) => Object.keys(z.rollen).filter((k) => z.rollen[k].r === 'drin').map(Number);
function spiele(sim, z) {
  for (const k in z.rollen) {
    const r = z.rollen[k], w = LEUTE.get(+k); if (!w || w.tot) { delete z.rollen[k]; continue; } w.e = max(w.e, 0.5); w.posse = null; w.betet = false; w.schau = null;
    if (r.r === 'verletzt') { w.x = r.x; w.z = r.z; halteVorn(sim, w, r); }
    else if (r.r === 'schwimmt' || r.r === 'unterwegs') halteVorn(sim, w, r);
    else if (r.r === 'bord' || r.rudert) { const b = z.boote.find((q) => q.an.includes(+k) || q.mann.includes(+k)); if (b) { w.x = b.x; w.z = b.z; w.r = b.r; } halteVorn(sim, w, r); }
    else if (r.r === 'drin') { if (r.weg) { w.x = r.x; w.z = r.z; } else if (gehe(sim, w, r.x, r.z, 0, 0.9)) { r.weg = true; setzeHin(w, r.x, r.z); } halteVorn(sim, w, r); }
    else if (r.pflegt) { const o = LEUTE.get(r.pflegt); if (!o) { r.pflegt = 0; continue; } const a = r.seite * 2.6 + r.pflegt; r.da = gehe(sim, w, o.x + cos(a) * 0.75, o.z + sin(a) * 0.75, 1, 0.5) || hypot(w.x - o.x, w.z - o.z) < 1.1; if (r.da) halte(sim, w, o.x, o.z, r); else halteVorn(sim, w, r); }
    else if (r.held) heldentat(sim, z, r, w);
    else if (r.lauf && z.kette) { const hin = r.eimer, t = hin ? z.kette.b : z.kette.a, e = (r.platz - 1) * 0.5; if (gehe(sim, w, t[0] + e * 0.6, t[1] + e * 0.3, 1, 0.9)) { r.eimer = !hin; r.da = true; if (hin) r.wurf = sim.takt; } if (r.wurf && sim.takt - r.wurf < 5) halte(sim, w, r.bx, r.bz, r); else halteVorn(sim, w, r); }
    else { const stand = r.da; r.da = gehe(sim, w, r.x, r.z, r.r === 'helfer' || r.eile, r.r === 'gaffer' ? 0.8 : stand ? 0.6 : 0.45); if (!r.da) halteVorn(sim, w, r); else if (r.bx !== undefined) halte(sim, w, r.bx, r.bz, r); else halte(sim, w, z.x, z.z, r); if (r.r === 'gaffer' && sim.takt === r.sagt) sage(sim, r, z.kl === 'u' ? sim.z.wahl(GAFFER[stufe3(z.st)]) : ruftAus(sim, z), 60); }
  }
}
// Jemand ist noch im Haus: Der oder die Mutigste geht hinein
function heldentat(sim, z, r, w) {
  const o = LEUTE.get(r.held), q = z.rollen[r.held]; if (!o || !q || q.r !== 'drin') { Object.assign(r, { held: 0, pose: null, weg: false, drin: 0 }); return; }
  if (!r.drin) { if (gehe(sim, w, q.x, q.z, 1, 1.5)) { r.drin = sim.takt; r.weg = true; } halte(sim, w, q.x, q.z, r); return; } halte(sim, w, q.x, q.z, r);
  if (sim.takt - r.drin < 22) return; const a = atan2(w.z - q.z, w.x - q.x) || 0, x = q.x + cos(a) * 3.6, zz = q.z + sin(a) * 3.6; setzeHin(o, x, zz); setzeHin(w, x + 0.6, zz + 0.4); sage(sim, verletze(sim, z, o, 0.3 + 0.3 * sim.z.zahl()), sim.z.wahl(GERETTET[stufe3(z.st)]), 70); Object.assign(r, { held: 0, weg: false, pose: null, drin: 0 }); r.wert += 3; if (w.char) w.char.ruhm += 1;
}

// ---------- Ablauf ----------
// art: Name aus ZUFAELLE. ort: { x, z } oder leer. mehr.test: darf Nötiges stellen (Testen, Gottes Wort), sonst muss die Lage stimmen
function starte(sim, art, ort = null, v = null, mehr = {}) {
  const E = ZUFAELLE[art]; if (!E) return null; v ||= sim.voelker.length ? (ort ? sim.voelker.reduce((a, b) => (hypot(b.x - ort.x, b.z - ort.z) < hypot(a.x - ort.x, a.z - ort.z) ? b : a)) : sim.voelker.reduce((a, b) => (b.pop > a.pop ? b : a))) : null; if (!v && !E.tier) return null;
  const z = { id: ++sim.zuf.n, art, kl: E.kl, gross: !!E.gross, x: 0, z: 0, ab: sim.takt, bis: 0, phase: 0, pt: sim.takt, anz: E.anz, v: v?.id ?? null, st: v?.stufe || 0, rollen: {}, namen: {}, opfer: [], helfer: [], takt: sim.takt, feuer: [], boote: [], wagen: [], tote: [], gerettet: 0, haeuser: 0, hilf: E.hilf, gaffer: E.gaffer ?? 3, grund: E.grund, w0: v?.wissen || 0, ...mehr };
  sammle(sim); laut = !!E.feuer; if (!E.wo(sim, z, v, ort)) { for (const k in z.rollen) entlasse(sim, LEUTE.get(+k)); return null; } z.bis = sim.takt + z.anz + E.max + E.nach + 500; sim.zufaelle.push(z); sim.signal('zufall', z.x, z.z, { art: z.art, id: z.id, phase: 0, kl: z.kl, gross: z.gross }); const q = sim.zuf; q.letzte.push(art); if (q.letzte.length > 9) q.letzte.shift(); q.je[art] = (q.je[art] || 0) + 1;
  // Nicht immer ist gleich jemand da: Mal kommen weniger, mal merkt es lange keiner
  if (!z.test && z.kl === 'u' && z.hilf) { z.hilf = max(1, round(z.hilf * (0.4 + 0.6 * sim.z.zahl()))); z.spaet = sim.z.chance(0.22) ? 110 + sim.z.ganz(110) : 0; }
  // Während eines Unglücks hält das Volk keine Andacht
  if (E.gross && v && v.naechsteAndacht !== undefined) v.naechsteAndacht = max(v.naechsteAndacht, sim.takt + z.anz + 260);
  return z;
}
export function loeseZufall(sim, art, ort = null) { zustand(sim); aera(sim); return mitStrom(sim, () => { for (let i = 0; i < 4; i++) { const z = starte(sim, art, ort, null, { test: true }); if (z) return z; } return null; }); }      // Findet sich nicht gleich ein Platz oder jemand, der mitspielt, wird weitergesucht

function wechsle(sim, z, p) { z.phase = p; z.pt = sim.takt; sim.signal('zufall', z.x, z.z, { art: z.art, id: z.id, phase: p, kl: z.kl, gross: z.gross }); }
// Die Wucht großer Unglücke: Wer zufällig danebensteht, ist mit betroffen, und manche haben keine Chance. Wie viele, hängt an Schwere, Können und Zeit.
// [Umkreis, wie viele Umstehende je 100 Einwohner, Anteil, der sofort stirbt]
const WUCHT = { hausbrand: [0, 0, 0.5], kesselexplosion: [12, 2, 0.4], gasexplosion: [12, 2, 0.4], chemieunfall: [13, 2, 0.3], zugunglueck: [11, 1.8, 0.35], luftschiffbrand: [12, 1.8, 0.45], flugzeugabsturz: [12, 1.8, 0.45], raketenfehlstart: [16, 1.8, 0.4], grubenunglueck: [10, 1.2, 0.12], schiffbruch: [0, 0, 0.2], frachter: [0, 0, 0.2], notwasserung: [0, 0, 0.15] };
function wucht(sim, z) {
  const W = WUCHT[z.art]; if (!W || z.rettung) return; const pop = sim.volk(z.v)?.pop || 0, mild = (z.heil ? 0.3 : 1) * (z.st < 3 ? 1.4 : 1);      // Holzhütten und kleine Schiffe verzeihen wenig
  let n = round(min(18, 1 + pop / 100 * W[1] * (z.st >= 5 ? 2 : 1.3)) * (0.6 + sim.z.zahl() * 0.8));
  if (W[0] && n) { const alt = laut; laut = true; for (const w of suche(sim, n, z.x, z.z, W[0])) verletze(sim, z, w, sim.z.bereich(0.4, 0.85)); laut = alt; }
  for (const i of [...z.opfer]) { const w = LEUTE.get(i), r = z.rollen[i]; if (!w || !r || z.art === 'hausbrand' && r.r !== 'drin') continue; const geschick = 1.25 - (w.koennen[5] + w.koennen[4]) * 0.35 - (w.gene[G.MUSKEL] - 0.5) * 0.3; if (sim.z.chance(W[2] * mild * geschick * (r.r === 'bord' ? 0.1 : 1)) && sterbe(sim, z, w, z.grund || 'unfall')) sim.signal('tod', z.x, z.z, { grund: z.grund || 'unfall' }); }
}
const IM_FREIEN = new Set(['helfer', 'gaffer', 'verletzt', 'steht']);
function fuehre(sim, z) {
  // Wer eine Rolle spielt, steht, wo die Geschichte ihn hinstellt: Flucht vor dem Wasser oder ein Rempler gelten solange nicht
  for (const k in z.rollen) { const w = LEUTE.get(+k), r = z.rollen[k]; if (!w) delete z.rollen[k]; else if (r.lx !== undefined) { w.x = r.lx; w.z = r.lz; } }
  z.takt = sim.takt; erzaehle(sim, z);
  for (const k in z.rollen) { const w = LEUTE.get(+k), r = z.rollen[k]; if (!w) continue; if (!IM_FREIEN.has(r.r) || r.rudert || r.held && r.drin || r.weg || !tritHeraus(sim, w, 0.5)) { r.lx = w.x; r.lz = w.z; continue; } r.lx = w.x; r.lz = w.z; if (r.r === 'verletzt') { r.x = w.x; r.z = w.z; } }
}
function erzaehle(sim, z) {
  const E = ZUFAELLE[z.art], t = sim.takt - z.pt; gott(sim, z);
  if (z.phase === 0) {
    spiele(sim, z); if (z.flug || z.zug) folgeFahrzeug(sim, z); const bereit = !E.frueh || E.frueh(sim, z); if (E.frueh ? !bereit && t < z.anz : t < z.anz) return; if (!bereit && !z.test) return ende(sim, z);
    z.phase = 1; z.los = sim.takt; E.los(sim, z); wucht(sim, z); wechsle(sim, z, 1); return;
  }
  if (z.phase === 1) { z.phase = 2; z.pt = sim.takt; if (!E.laut) ruf(sim, z, z.gross ? 30 : 18, 'staunen', null, z.gross ? 10 : 5); return; }
  if (z.phase === 2) {
    if (t % 6 === 0) loeseAb(sim, z); if (t % 12 === 0 && (z.hilf || z.gaffer) && t >= (z.spaet || 0)) hole(sim, z, z.hilf || 0, z.gross ? 46 : 32, z.gaffer);
    if (E.wagen && t === 14 && (z.st >= 5 || z.st === 4 && E.feuer)) for (const a of E.wagen) if (z.st >= 5 || a === 'feuerwehr') schickeWagen(sim, z, a);
    z.wagen.forEach((q, i) => { const a = atan2(q.hz - z.z, q.hx - z.x) + i * 0.75, d = q.art === 'feuerwehr' ? 4.4 : 3.6; if (!q.da) q.da = fahre(sim, z, q, z.x + cos(a) * d, z.z + sin(a) * d, 0.7); else { q.px = q.x; q.pz = q.z; } });
    if (z.feuer.length) {
      // Wer noch drin ist, zuerst: Dafür braucht es jemanden mit Mut
      for (const i of drinnen(z)) if (z.rollen[i].weg && !z.helfer.some((h) => z.rollen[h]?.held === i)) { const h = z.helfer.filter((k) => z.rollen[k] && LEUTE.get(k) && !z.rollen[k].held && !z.rollen[k].rudert).sort((a, b) => MUT(LEUTE.get(b)) - MUT(LEUTE.get(a)))[0]; if (h) { Object.assign(z.rollen[h], { held: i, pflegt: 0, pose: null, lauf: false, drin: 0 }); sage(sim, z.rollen[h], ['Ich gehe rein!', 'Da ist noch jemand drin!', 'Haltet mir die Tür auf!'][z.id % 3], 60); } }
      if (t % 6 === 0) loeschordnung(sim, z); brennt(sim, z);
      for (const i of drinnen(z)) { const r = z.rollen[i], w = LEUTE.get(i), f = z.feuer[0]; if (!w || !r.weg || f.s < 1 && f.f > 0) continue; if (f.s >= 1 && sterbe(sim, z, w, 'brand')) continue; setzeHin(w, z.x + 3.2, z.z + 1.2); verletze(sim, z, w, f.s >= 1 ? 0.8 : 0.2).schwer = f.s >= 1; }
    }
    // Solange gegraben und gelöscht wird, baut niemand am selben Haus
    if (z.schutt && z.b && drinnen(z).length) { const b = hausVon(sim, z.b); if (b && b.bau > 0.3) b.bau = 0.3; } for (const f of z.feuer) if (f.aus && f.b) { const b = hausVon(sim, f.b); if (b && b.bau > 0.35) b.bau = 0.35; }
    if (t % 6 === 0) pflegeordnung(sim, z); pflege(sim, z); if (E.see) rettungAusSee(sim, z); E.lauf?.(sim, z, t); spiele(sim, z); if (z.schiff && t > 300 && z.schiff.art !== 'boot' && z.schiff.art !== 'floss') z.unter = true;
    const offen = z.feuer.some((f) => f.f > 0 && !f.aus) || z.boote.some((b) => !b.fertig && (b.an.length || b.mann.length)) || Object.values(z.rollen).some((r) => r.r === 'schwimmt' || r.r === 'bord' || r.r === 'verletzt' && !r.stabil) || z.feuer.length && drinnen(z).length;
    if (t > 30 && !offen && (!E.fertig || E.fertig(sim, z)) || t > E.max) { schliesse(sim, z); wechsle(sim, z, 3); } return;
  }
  for (const f of z.feuer) f.f = max(0, f.f - 0.002); for (const q of z.wagen) { if (t > 70) fahre(sim, z, q, q.hx, q.hz, 1); else { q.px = q.x; q.pz = q.z; } }
  for (const b of z.boote) { b.px = b.x; b.pz = b.z; } for (const k in z.rollen) if (z.rollen[k].pose === 'jubel' && t > 45) z.rollen[k].pose = null; geheHeim(sim, z, t); spiele(sim, z); if (t >= E.nach && !((z.schiff || z.flug?.see) && sim.takt - z.los < (z.schiff ? 480 : 580))) ende(sim, z);
}
const FO = {}, GLEIS = { art: 'bahn', ab: 0, an0: 0.001, dauer: 1e6, ganz: 3e6, pause: 0 };
// Ort des verunglückenden Zugs. Auch für die Darstellung, dann mit Bruchteilen eines Takts und einem Abstand je Wagen
export function zugOrt(sim, q, takt, hinten = 0, o = {}) { const k = klemme((takt - q.ab) / q.T), s = q.s0 + (q.s1 - q.s0) * k - hinten * q.dir; fahrtOrt(sim, Object.assign(GLEIS, { weg: q.p }), max(0, s) / MITTEL.bahn.tempo, o); if (q.dir < 0) o.r += Math.PI; return o; }
function folgeFahrzeug(sim, z) { const o = z.flug ? sturzOrt(z.flug, sim.takt, FO) : zugOrt(sim, z.zug, sim.takt, 0, FO); for (const i in z.rollen) if (z.rollen[i].r === 'unterwegs') { const w = LEUTE.get(+i); if (w) { w.x = klemme(o.x, -97, 97); w.z = klemme(o.z, -97, 97); } } }
// Gott greift ein: Regen löscht (in brennt), Heilung und Jungbrunnen heilen, Engel, Schutz und Licht retten
function gott(sim, z) {
  let hilf = null; for (const e of sim.effekte) { if (e.typ === 'heilung' && e.dauer - e.rest < 40 || e.typ === 'jungbrunnen' && hypot(e.x - z.x, e.z - z.z) < e.r + 6) hilf = 'heilung'; else if (e.typ === 'engel' && hypot(e.x - z.x, e.z - z.z) < e.r + 8 || e.typ === 'schutz') hilf = 'licht'; } if (!hilf && sim.stimme?.absicht === 'licht' && sim.stimme.kraft > 0.6) hilf = 'licht';
  if (!hilf) { z.rettung = false; return; } z.rettung = true; if (z.kl !== 'u' || z.phase < 2) return; z.gott ||= hilf; if (z.gott === 'zorn') z.gott = hilf;
  for (const k in z.rollen) { const r = z.rollen[k]; if (r.r === 'verletzt' && !r.stabil) r.not = min(r.not - 0.03, 0.9); if (r.r === 'schwimmt') r.kraft = max(r.kraft, 0.6); }
  for (const i of drinnen(z)) { const w = LEUTE.get(i), r = z.rollen[i]; if (!w || !r.weg) continue; setzeHin(w, z.x + 3.4, z.z + sim.z.bereich(-1, 1)); verletze(sim, z, w, 0.2); z.frei = (z.frei || 0) + 1; }
}
// Was bleibt: ein Satz in der Chronik, Erinnerungen, Freundschaften, hinkende Beine
function schliesse(sim, z) {
  const E = ZUFAELLE[z.art], X = TEXT[z.art], v = sim.volk(z.v); for (const f of z.feuer) if (!f.aus && f.f > 0.3 && f.b) { const b = hausVon(sim, f.b); if (b) { niedergebrannt(sim, z, b); f.aus = true; } }
  for (const k in z.rollen) { const r = z.rollen[k], w = LEUTE.get(+k); if (!w) continue; const sitz = (x, zz, decke) => { setzeHin(w, x, zz); Object.assign(r, { r: 'verletzt', stabil: true, not: 0, pose: 'sitzt', x: w.x, z: w.z, weg: false, decke }); }; if (r.r === 'schwimmt' || r.r === 'bord') { const u = z.ufer || uferBei(sim, w.x, w.z, 80) || [0, 0]; sitz(u[0], u[1], true); } else if (r.r === 'drin' || r.r === 'unterwegs') sitz(z.x + 2.4, z.z + 1.4, false); else if (r.r === 'verletzt' && !r.stabil) { r.stabil = true; r.pose = 'sitzt'; } if (r.rudert && z.ufer) { setzeHin(w, z.ufer[0], z.ufer[1]); } Object.assign(r, { held: 0, pflegt: 0, rudert: false, weg: false }); }
  E.ende?.(sim, z); const alle = { ...z.fort, ...z.rollen }, da = Object.values(alle), beste = z.helfer.filter((i) => alle[i] && lebtNoch(sim, i)).sort((a, b) => alle[b].wert - alle[a].wert), held = z.finder ?? (alle[beste[0]]?.wert > 0.02 ? beste[0] : undefined), n = max(held !== undefined ? 1 : 0, z.helfer.filter((i) => alle[i]?.wert > 0.05).length), wo = ortName(sim, z), o = z.opfer.map((i) => z.namen[i]).filter(Boolean), lebt = o.filter((q) => !z.tote.includes(q)); z.n = n; z.held = held;
  const schlimm = z.haeuser > 0 || z.weg || z.kl === 'u' && (da.some((r) => r.allein) || da.some((r) => r.selbst) && !da.some((r) => r.geborgen)) || n < 1 && z.hilf > 0 && !E.allein; z.ausgang = z.tote.length ? 'tot' : schlimm && X.teil.length ? 'teil' : 'gut';
  const passt = (l) => l.filter((s) => (n > 1 || !s.includes('{n}')) && (n || !s.includes('{H}')) && (o.length || !/\{[OE]\}/.test(s))); let l = passt(X[z.ausgang]); if (!l.length && z.ausgang === 'gut') { l = passt(X.teil); if (l.length) z.ausgang = 'teil'; } if (!l.length) l = X[z.ausgang];
  let t = l.length ? sim.z.wahl(l) : ''; if (z.tote.length) t = t.replace(/\{O\}/g, '{T}').replace(/\{E\}/g, '{T}');
  const A = E.feuer || !z.A ? (z.haeuser > 1 ? `${z.haeuser === 2 ? 'Zwei' : z.haeuser === 3 ? 'Drei' : 'Mehrere'} Häuser brennen nieder.` : z.haeuser === 1 ? 'Das Haus ist nicht mehr zu retten.' : '') : z.A, d = { O: reihung(o), OZ: o.length, E: lebt[0] || o[0] || 'Jemand', H: held !== undefined ? z.namen[held] : 'Ein Nachbar', n, wo, T: reihung(z.tote), TZ: z.tote.length, A, B: z.B || '' };
  if (z.gott && z.kl === 'u' && !z.tote.length && (z.gott !== 'regen' || !z.haeuser)) { const q = passt(GOTT[z.gott]); if (q.length) t = (z.gott === 'zorn' ? `${sim.z.wahl(q)} ` : sim.z.wahl(q)) + (z.gott === 'zorn' ? t : ''); if (v && z.gott !== 'zorn') { v.glaube = klemme(v.glaube + 0.02); v.gottesbild = klemme((v.gottesbild || 0) + 0.05, -1, 1); } }
  z.text = t ? satz(t, d) : ''; if (z.text && !(E.still && sim.zuf.je[z.art] % 3 !== 1)) sim.schreibe(z.text, z.kl === 'u' && (z.tote.length || z.haeuser || z.gross) ? (z.gott && z.gott !== 'zorn' && !z.tote.length ? 'segen' : 'zorn') : z.kl === 'g' ? 'segen' : 'volk');
  for (const k in alle) {
    const r = alle[k], w = lebtNoch(sim, +k); if (!w) continue; const opf = z.opfer.includes(+k), hilft = z.helfer.includes(+k) && r.wert > 0.02, s = opf ? X.o : hilft ? X.h : '';
    if (s && !(s.includes('{H}') && held === undefined) && !(s.includes('{n}') && n < 2)) { const m = satz(s, d); merke(sim, w, m, z.gross ? 0.75 : 0.6); if (w.char) { w.char.tagebuch.push({ jahr: sim.jahr, text: m }); if (w.char.tagebuch.length > 12) w.char.tagebuch.splice(1, 1); if (+k === held) w.char.ruhm += 1; } } if (opf && held !== undefined && held !== +k && z.kl === 'u') { w.freund = held; const h = lebtNoch(sim, held); if (h) erlebnis(sim, w, h, z.gross ? 'gerettet' : 'geholfen'); } if (hilft && z.kl === 'u') { bewerte(sim, w, 'helfen', z.tote.length ? (z.gerettet ? 0.2 : -0.5) : 0.7); erfahre(w, 'erfolg', z.tote.length ? 0.1 : 0.4); } if (opf && z.gross) erfahre(w, 'flucht', 0.5); if (z.gott && z.gott !== 'zorn' && z.kl === 'u' && w.glaube !== undefined) w.glaube = klemme(w.glaube + 0.15);
    hinkt(sim, z, +k, r);
    if (r.r === 'helfer' || r.r === 'gaffer') { const froh = !z.tote.length && (hilft || z.kl !== 'u'), ruf = froh && hilft && sim.z.chance(0.5) ? sim.z.wahl(JUBEL[stufe3(z.st)]) : ''; if (!z.rollen[k]) continue; Object.assign(r, { x: r2(w.x), z: r2(w.z), lauf: false, graebt: false, arbeit: null, pose: froh ? 'jubel' : null }); if (ruf) sage(sim, r, ruf, 60); }
  }
  if (v) { if (z.tote.length) v.stimmung = klemme(v.stimmung - 0.02); else if (z.ausgang === 'gut') { v.stimmung = klemme(v.stimmung + 0.01); v.liebe = min(3, (v.liebe || 0) + 0.06); } } if (z.kl === 'u' && z.gross) ruf(sim, z, 24, z.tote.length ? 'verneigen' : 'jubel', z.tote.length ? [''] : JUBEL[stufe3(z.st)], 6);
}
function ende(sim, z) {
  // Wer half, konnte nicht forschen: Das Volk lernt dafür aus dem Vorfall, sonst bliebe die Geschichte mit jedem Zufall zurück
  const v = sim.volk(z.v); if (v?.pop && v.wissen > z.w0) v.wissen += (v.wissen - z.w0) * min(0.5, (z.opfer.length + z.helfer.length) / v.pop);
  for (const k in z.rollen) { hinkt(sim, z, +k, z.rollen[k]); entlasse(sim, LEUTE.get(+k)); } sim.zufaelle.splice(sim.zufaelle.indexOf(z), 1); sim.signal('zufall', z.x, z.z, { art: z.art, id: z.id, phase: 4, kl: z.kl }); }

// ---------- Wann etwas geschieht ----------
const RUHE = new Set(['meteor', 'tsunami', 'vulkan']);
const ruhig = (sim) => !sim.effekte.some((e) => RUHE.has(e.typ)) && !sim.voelker.some((v) => v.andacht > 0);
// Lage statt reinem Würfel
function neigung(sim, k, v) {
  const E = ZUFAELLE[k], st = v?.stufe || 0, naechst = sim.zuf.letzte.lastIndexOf(k); let g = naechst < 0 ? 1 : 0.02 + 0.03 * (sim.zuf.letzte.length - 1 - naechst); const sturm = (sim.sturm || 0) + (sim.nass || 0) * 0.4 + (sim.hagel || 0);
  if (E.feuer) g *= 1 + 2 * (sim.trocken || 0) - 0.8 * (sim.nass || 0); if (k === 'hausbrand') g *= 0.6 + BRENNBAR[st] + haeuser(v, (b) => b.typ === 'werkstatt').length * 0.3; if (E.see) g *= 1 + sturm * 2 + (sim.effekte.some((e) => e.typ === 'nebel' || e.typ === 'mahlstrom') ? 2 : 0); if (E.mittel === 'flugzeug' || E.mittel === 'luftschiff') g *= 1 + sturm * 2; if (k === 'muehlenfluegel' || k === 'astbruch' || k === 'geruest') g *= 1 + sturm * 2; if (k === 'brunnen') g *= 1 + (sim.trocken || 0) * 2; if (E.mittel) g *= 1.5; return max(0, g);
}
function waehle(sim, kl, gross) {
  const l = [], v = sim.voelker.length ? (sim.z.chance(0.5) ? sim.voelker.reduce((a, b) => (b.pop > a.pop ? b : a)) : sim.z.wahl(sim.voelker)) : null, st = v?.stufe || 0; if (v && v.pop < 22) return null;      // Eine kleine Sippe hat genug mit dem Überleben zu tun
  for (const k of ZUFALL_ARTEN) { const E = ZUFAELLE[k]; if (!!E.gross !== gross || !gross && E.kl !== kl || st < E.ab || st > E.bis || !v && !E.tier) continue; if (E.kann && !E.kann(sim, v)) continue; const g = neigung(sim, k, v); if (g > 0) l.push([k, g]); }
  let s = l.reduce((a, b) => a + b[1], 0) * sim.z.zahl(); for (const [k, g] of l) if ((s -= g) <= 0) return [k, v]; return null;
}
const SOLL = [0.45, 0.3, 0.25], KL = ['u', 'g', 'k'];
// Solange in einer Welt, die fliegen kann, noch keine Maschine in Not geriet, ist die nächste große Geschichte eine am Himmel
const flugFaellig = (sim) => !(sim.zuf.je.flugzeugabsturz || sim.zuf.je.notwasserung) && sim.voelker.some((v) => v.pop >= 20 && (v.stufe || 0) >= 5 && v.stufe <= 6);
const LUFTNOT = { flugzeugabsturz: 'notwasserung', notwasserung: 'flugzeugabsturz' };      // keine freie Bahn: dann ins Wasser, kein Wasser: dann aufs Feld
function plane(sim) {
  const q = sim.zuf; if (!ruhig(sim) || !sim.wesen.length) return; const gross = sim.zufaelle.some((z) => z.gross), gelungen = () => { q.plan = null; q.zahl[0]++; q.gross = sim.takt + 450 + sim.z.ganz(450); };      // mit 600 Menschen geschieht mehr als mit 270
  // Gottes Blitz kann zünden
  if (!gross) for (const e of sim.effekte) if (e.typ === 'blitz' && !e.gezuendet) { e.gezuendet = true; let b = null, bv = null, bd = 7; for (const v of sim.voelker) for (const h of haeuser(v)) { const d = hypot(h.x - e.x, h.z - e.z); if (d < bd) { bd = d; b = h; bv = v; } } if (b && sim.z.chance(0.75 * BRENNBAR[b.stufe || 0] * (1 - (sim.nass || 0)))) { starte(sim, 'hausbrand', b, bv, { gott: 'zorn', blitz: true, anz: 6 }); return; } }
  // Die ersten Sippen lernen gerade erst zu leben: Vor der Sprache bleibt es bei wenigen Kleinigkeiten, sonst kippt ihre ganze Geschichte
  const jung = !sim.voelker.some((v) => v.wissen >= 60); if (sim.takt >= q.gross && !gross && !jung) {
    if (!q.plan && flugFaellig(sim)) q.plan = { art: sim.z.chance(0.6) ? 'flugzeugabsturz' : 'notwasserung', mittel: 'flugzeug', bis: sim.takt + 1500 };
    else if (!q.plan) { const k = waehle(sim, 'u', true), E = k && ZUFAELLE[k[0]]; if (E?.mittel) q.plan = { art: k[0], mittel: (k[1].stufe || 0) >= 4 && E.mittel4 || E.mittel, bis: sim.takt + 800 }; else if (k && starte(sim, k[0], null, k[1])) { gelungen(); return; } else q.gross = sim.takt + 120; }
    else if (sim.takt > q.plan.bis) { q.plan = null; let k = null; for (let i = 0; i < 6 && !k; i++) { const n = waehle(sim, 'u', true); if (n && !ZUFAELLE[n[0]].mittel) k = n; } if (k && starte(sim, k[0], null, k[1]) || starte(sim, 'hausbrand', null, sim.z.wahl(sim.voelker))) { gelungen(); return; } q.gross = sim.takt + 200; }
    else if (sim.fahrten.some((f) => !f.durch && sim.takt > f.ab && f.art === q.plan.mittel) && (starte(sim, q.plan.art) || LUFTNOT[q.plan.art] && sim.takt > q.plan.bis - 700 && starte(sim, LUFTNOT[q.plan.art]))) { gelungen(); return; }
  }
  if (sim.takt >= q.klein && !sim.zufaelle.some((z) => !z.gross)) {
    const n = q.zahl[0] + q.zahl[1] + q.zahl[2] + 1; let kl = 0, best = -1e9; for (let i = 0; i < 3; i++) { const d = SOLL[i] * n - q.zahl[i] + sim.z.zahl() * 0.35; if (d > best) { best = d; kl = i; } } if (!sim.voelker.length) kl = 0;
    for (let i = 0; i < 4; i++) { const k = waehle(sim, KL[kl], false); if (k && starte(sim, k[0], null, k[1])) { if (sim.voelker.length) q.zahl[kl]++; q.klein = sim.takt + (jung ? 1300 : 420) + sim.z.ganz(420); return; } } q.klein = sim.takt + 60;
  }
}

// Einmal je Takt, nachdem sich alle bewegt haben
export function zufallsTakt(sim) {
  const q = zustand(sim); if (!sim.zufaelle.length && !sim.fahrten.length && !q.wunde.length && sim.takt % 10) return;
  mitStrom(sim, () => {
    sammle(sim); if (sim.takt % 10 === 0) { aera(sim); plane(sim); sammle(sim); planeFahrten(sim, (v, n) => nimm(sim, v, n, v.x, v.z, 60, (w) => frei(w) && w.alter < 480)); sammle(sim); }
    if (sim.fahrten.length) begleite(sim, LEUTE, { gehe, halte });
    const aus = sim.haupt.takt < sim.haupt.netzAusBis;      // Im Sonnensturm tanzt auch kein Roboter
    for (const z of [...sim.zufaelle]) if (aus && z.art === 'roboter') ende(sim, z); else if (sim.takt > z.bis) { if (z.phase < 3) schliesse(sim, z); ende(sim, z); } else fuehre(sim, z);
    // Wer verletzt war, hinkt noch eine Weile. Heilung nimmt auch das
    if (q.wunde.length) { const heil = sim.effekte.some((e) => e.typ === 'heilung'); q.wunde = q.wunde.filter((e) => { const w = LEUTE.get(e[0]); if (!w || w.tot || heil || --e[1] <= 0) return false; if (!w.re?.zufall) { const x = w.px + (w.x - w.px) * 0.6, y = w.pz + (w.z - w.pz) * 0.6; if (!karte(sim).bei(x, y)) { w.x = x; w.z = y; } } return true; }); }
  });
}
// Kurze Überschrift für den Hinweis an Gott
export function zufallMeldung(sim, z) { return satz(TEXT[z.art].meld, { E: z.namen[z.opfer[0]] || 'Jemand', OZ: 1, n: 1, wo: ortName(sim, z) }); }
