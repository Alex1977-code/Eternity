// Siedlungen: Orte gründen, bauen, wachsen, zusammenwachsen, verlassen. Ein Volk hat mehrere Orte, jeder Mensch einen Heimatort.
// Wer auszieht, entscheidet sich selbst dazu: aus Neugier, Enge, Hunger oder weil ihm ein Platz gefällt.
import { klemme } from './zufall.js';
import { ERREICHBAR } from './tempo.js';
import { PLATZ, Raster, ACKER, r2, streu, legeStrassen, baulos, ackerlos, freilos, zieheMauer, setzeTore, innen, durchMauer, loseWege, wegsuche, gefaelle, uferNah, waldDichte, segAbstand, baugrund } from './grundriss.js';
import { kann, gruendeVolk } from './volk.js';
import { systemnaehe } from './politik.js';
import { merke } from './seele.js';
import { erfahre } from './persoenlichkeit.js';
import { ARTEN } from './saurier.js';
import { ART as BAND_ART, eintrag, finde as findeWesen } from './beziehungen.js';
import { gross, zahlwort, menschen } from './grammatik.js';

export const RANG = ['Lager', 'Weiler', 'Dorf', 'Kleinstadt', 'Stadt', 'Großstadt'];
const RANG_AB = [0, 9, 24, 48, 80, 122];
const PLAETZE = [4, 5, 6, 7, 8, 10, 14, 18];
const MAX_ORTE = [5, 6, 7, 8, 9, 9, 9, 9], MAX_WEGE = 560, ABSTAND = 18;

// ---------- Namen ----------
const NAMEN = {
  ufer: ['Muschelhafen', 'Nassfuß', 'Möwenärger', 'Salzhausen', 'Krabbenkrug', 'Ebbenau', 'Flutnix', 'Seegrund', 'Fischbüdchen', 'Wellenruh', 'Ankerplatz', 'Barfußbucht'],
  acker: ['Rübenruh', 'Suppenheim', 'Kornblick', 'Krautwinkel', 'Garbenfeld', 'Morgentau', 'Bohnenbach', 'Goldähren', 'Maulwurfshausen', 'Erntedank', 'Knollenberg', 'Sonnacker'],
  berg: ['Atemnot', 'Steilhausen', 'Gipfelglück', 'Ziegenblick', 'Hohenstein', 'Geröllheim', 'Adlershorst', 'Wadenkrampf', 'Felsenfest', 'Wolkenstein', 'Schiefental', 'Erzgrund'],
  wald: ['Moosbett', 'Wurzelbach', 'Eichengrund', 'Spechtlingen', 'Pilzweiler', 'Laubhausen', 'Holzweg', 'Tannenlohe', 'Dickichthofen', 'Eulenruf', 'Harzheim', 'Hirschsprung'],
  handel: ['Feilschdorf', 'Dreiwegen', 'Tauschhausen', 'Krämersruh', 'Zollnix', 'Marktbreit', 'Münzheim', 'Kreuzwegen', 'Wucherau', 'Brückenkopf', 'Wagenrast', 'Wechselburg'],
  heilig: ['Himmelsruh', 'Lobegott', 'Stillenberg', 'Engelsblick', 'Gnadenau', 'Sternenfels', 'Kniefall', 'Wunderlingen', 'Horchenau', 'Lichtental', 'Andachtsau', 'Ahnenhain'],
};
const HAUPT_A = ['heim', 'burg', 'stein', 'furt', 'hafen', 'quell', 'stadt', 'au'];
const ORTSWORT = { ufer: 'am Ufer', acker: 'auf gutem Ackerboden', berg: 'oben am Berg', wald: 'im Wald', handel: 'am Weg zwischen den Orten', heilig: 'an einem Platz, an dem der Himmel näher scheint' };
const GRUND = {
  enge: ['Daheim lag immer jemand auf der eigenen Decke.', 'Zu Hause wurde im Stehen geschlafen.', 'Der Nachbar schnarcht. Alle Nachbarn schnarchen.'],
  hunger: ['Der Suppentopf war schon wieder leer.', 'Dort drüben soll es Beeren geben.', 'Satt wird man woanders.'],
  karg: ['Der Boden daheim gibt nur noch Steine her.', 'Die letzte Rübe hat sich ergeben.', 'Hier wächst nichts mehr außer dem Ärger.'],
  neugier: ['Hinter dem Hügel muss doch auch etwas sein.', 'Es war nur ein Spaziergang. Dann gefiel es ihnen.', 'Jemand musste ja nachsehen.', 'Der Platz hat gerufen. Sagen sie.'],
};
const alleNamen = (sim) => new Set(sim.voelker.flatMap((v) => (v.orte || []).flatMap((o) => [o.name, ...o.teile])));
function ortsname(sim, art, wer) {
  const da = alleNamen(sim), z = sim.z;
  for (let i = 0; i < 14; i++) { const n = wer && i === 0 && z.chance(0.25) ? wer + z.wahl([' Rast', 'hausen', ' Ruh', 'lingen', ' Eck']).replace(/^ /, /[sxz]$/.test(wer) ? '’ ' : 's ') : z.wahl(NAMEN[art]); if (!da.has(n)) return n; }
  const b = z.wahl(NAMEN[art]); let n = `Neu-${b}`, k = 2; while (da.has(n)) n = `${b} ${k++}`; return n;
}

// ---------- Nachschlagen ----------
export const ortVon = (v, id) => { const l = v.orte; if (l) for (let i = 0; i < l.length; i++) if (l[i].id === id) return l[i]; return null; };
const belebt = (v) => v.orte.filter((o) => !o.ruine);
// Manche Nachbarorte wachsen aufeinander zu, die anderen halten einen grünen Streifen frei.
const WEITE = [9, 12, 15, 19, 23, 27], suchenSich = (a, b) => streu(Math.min(a.id, b.id), Math.max(a.id, b.id), 8) < 0.25;
const nachbarorte = (sim, o) => sim.voelker.flatMap((v) => (v.orte || []).filter((q) => q !== o && !q.ruine && abst(q, o) < o.r + 34 && !suchenSich(o, q)));
const abst = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
const naechsterOrt = (v, p) => { let b = null, bd = 1e9; for (const o of v.orte) { if (o.ruine) continue; const d = abst(o, p); if (d < bd) { bd = d; b = o; } } return b; };
export const heimat = (v, w) => ortVon(v, w.heim) || v.orte?.[0] || v;
// Wer zu einem Volk kommt, wohnt bei den Eltern oder im nächsten Ort
export function gibHeim(v, w, eltern) { if (!v.orte) return; w.heim = eltern && eltern.volk === v.id && ortVon(v, eltern.heim) ? eltern.heim : (naechsterOrt(v, w) || v.orte[0]).id; w.haus = 0; w.pfad = undefined; }
// Wo wird gerade gebaut? Zuerst daheim, sonst in Laufweite
export function baustelle(v, w = null) {
  let b = null, bd = 32 * 32; for (const h of v.haeuser) if (h.bau < 1 && !h.ruine) { if (!w || h.ort === w.heim) return h; const d = (h.x - w.x) ** 2 + (h.z - w.z) ** 2; if (d < bd) { bd = d; b = h; } }
  return b;
}
const bewohnbar = (h) => (h.ruine ? 0 : h.typ === 'haus' && (h.bau >= 1 || h.stufe > 0 && h.bau >= 0.35) ? PLAETZE[h.stufe] : h.typ === 'kuppel' && h.bau >= 1 ? 25 : 0);
export const wohnraum = (v) => v.haeuser.reduce((s, h) => s + bewohnbar(h), 4);
// Was zur Stadt gehört, im Unterschied zu Acker, Windrad, Hafen und Startrampe
const imOrt = (h) => !h.ruine && !ACKER.has(h.typ) && h.typ !== 'windrad' && h.typ !== 'hafen' && h.typ !== 'startrampe';

// Sucht im Umkreis eine freie Stelle, ohne sich um Straßen zu kümmern
export function bauplatz(sim, x, z, von, bis, abstand, ufer = false, flach = 0.62, ra = new Raster(sim)) {
  const r = sim.z, welt = sim.welt;
  for (let i = 0; i < 46; i++) {
    const a = r.bereich(0, 6.283), d = von + (bis - von) * Math.sqrt((i + r.zahl()) / 46), bx = r2(x + Math.cos(a) * d), bz = r2(z + Math.sin(a) * d), h = welt.h(bx, bz) - welt.meer;
    if (ufer ? h < -0.9 || h > 0.5 : h + welt.meer < baugrund(welt) || h > 11 || welt.neigung(bx, bz) > flach) continue;
    if (ra.hausNah(bx, bz, abstand + 2.8, (b) => Math.hypot(b.x - bx, b.z - bz) < Math.max(abstand, abstand / 2 + (PLATZ[b.typ] ?? 1.5)))) continue;
    if (ra.wegNah(bx, bz, abstand, (s) => segAbstand(bx, bz, s.a[0], s.a[1], s.b[0], s.b[1]) < abstand / 2 + 0.6)) continue;
    if (ra.mauerNah(bx, bz, abstand / 2 + 0.25)) continue;
    return { x: bx, z: bz };
  }
  return null;
}
// Platz für ein neues Volk: möglichst weit weg von den Orten, die es schon gibt
export function platzFuerVolk(sim, x, z, von, bis) {
  let best = null, bd = -1; const ra = new Raster(sim), orte = sim.voelker.flatMap((v) => v.orte || []);
  for (let i = 0; i < 6 && bd < ABSTAND; i++) { const p = bauplatz(sim, x, z, von, bis, 3, false, 0.62, ra); if (!p) break; let d = 1e3; for (const o of orte) d = Math.min(d, abst(o, p)); if (d > bd) { bd = d; best = p; } }
  return best;
}

// ---------- Was ein Platz zu bieten hat ----------
function merkmale(sim, x, z) {
  const w = sim.welt; let gut = 0, flach = 0, frucht = 0, nah = 0, kuppe = 0;
  for (let i = 0; i < 8; i++) {
    const a = i * 0.785, px = x + Math.cos(a) * 6, pz = z + Math.sin(a) * 6, h = w.h(px, pz); if (h > 1.2 && h < 11 && w.neigung(px, pz) < 0.6) { gut++; if (w.neigung(px, pz) < 0.35) flach++; }
    frucht += w.grenze[w.zelle(x + Math.cos(a + 0.4) * 7, z + Math.sin(a + 0.4) * 7)] / 8;
  }
  const h = w.h(x, z), u = uferNah(w, x, z, 9), wunder = (l, r) => l.some((q) => Math.hypot(q.x - x, q.z - z) < (q.r || 0) * r + 14);
  for (const v of sim.voelker) for (const o of v.orte || []) if (!o.ruine && Math.hypot(o.x - x, o.z - z) < 36) nah++;
  for (let i = 0; i < 6; i++) if (w.h(x + Math.cos(i) * 9, z + Math.sin(i) * 9) < h - 0.6) kuppe++;
  return {
    gut, ufer: u ? klemme(1.25 - u[1] / 12) : 0, acker: klemme(frucht / 1.15) * (0.4 + flach / 13), berg: klemme((h - 3.2) / 4.2), wald: klemme((waldDichte(w, x, z) - 0.44) * 7),
    handel: klemme((nah - 1) / 2.4), heilig: klemme(kuppe / 6 - 0.25 + (wunder(w.quellen, 0) || wunder(w.krater, 1) ? 0.7 : 0)),
  };
}
const ORTSARTEN = ['ufer', 'acker', 'berg', 'wald', 'handel', 'heilig'];
// Vorlieben eines Menschen folgen aus dem, was er kann
function vorliebe(w) {
  const c = w.char?.zug, f = (i) => w.talent[i] * 0.5 + w.koennen[i];
  return { ufer: 0.55 + f(0) * 0.35, acker: 0.5 + f(0) * 0.6, berg: 0.35 + f(1) * 0.5 + (c?.mut || 0) * 0.3, wald: 0.4 + f(5) * 0.6 + f(1) * 0.2, handel: 0.4 + f(4) * 0.6 + (c?.ehrgeiz || 0) * 0.2, heilig: 0.2 + w.glaube * 0.6 + f(3) * 0.4 };
}
function bewerte(m, lust) { let b = -1, art = 'acker'; for (const k of ORTSARTEN) { const x = m[k] * lust[k]; if (x > b) { b = x; art = k; } } return [b + m.gut * 0.05, art]; }

// ---------- Orte anlegen ----------
// Über den Plan hinaus: w Hauptrichtung, r Radius der Bebauung, muster des Kerns, viertel (spätere Muster), stil der Häuser,
// raum Schlafplätze, bauten Häuser ohne Äcker, drang Lust zum Auszug, stufe Zeit der Straßen, ruine verlassen
function neuerOrt(sim, v, x, z, art, name) {
  const [gx, gz, s] = gefaelle(sim.welt, x, z), id = sim.naechsteId++;
  const o = { id, name, x: r2(x), z: r2(z), rang: 0, von: sim.takt, zahl: 0, teile: [], art, w: r2(s > 0.12 ? Math.atan2(gz, gx) + 1.5708 : streu(id) * 3.14), r: 7, muster: null, viertel: [], stil: Math.floor(streu(id, 7) * 8), raum: 4, bauten: 0, hoechst: 0, drang: 0, gesund: 0, stufe: v.stufe || 0, ruine: false };
  v.orte.push(o); return o;
}
function feuer(sim, v, o) { v.haeuser.push({ id: sim.naechsteId++, typ: 'feuer', x: o.x, z: o.z, rot: 0, stufe: 0, bau: 1, ort: o.id, form: o.stil, hoch: 1 }); sim.gebaeudeVersion++; }
// Der erste Ort eines Volks an seiner Feuerstelle
export function ersterOrt(sim, v) {
  v.orte = []; v.wege = []; v.mauern = []; const [, art] = bewerte(merkmale(sim, v.x, v.z), { ufer: 0.8, acker: 1, berg: 0.7, wald: 0.8, handel: 0.6, heilig: 0.5 });
  let name = v.name.replace(/[^a-zäöüß].*$/i, '').replace(/(.{3,})[aeiou]$/, '$1') + sim.z.wahl(HAUPT_A); if (alleNamen(sim).has(name)) name = `Neu-${name}`;
  const o = neuerOrt(sim, v, v.x, v.z, art, name); feuer(sim, v, o); return o;
}
// Alte Spielstände kennen nur eine Mitte: daraus wird ein Ort mit allen Häusern
export function ergaenzeOrte(sim, v) {
  if (v.orte?.length) return; const alt = v.haeuser; v.haeuser = []; const o = ersterOrt(sim, v); v.haeuser = alt.some((b) => b.typ === 'feuer') ? alt : [...v.haeuser, ...alt];
  let weit = 7; for (const b of v.haeuser) { b.ort = o.id; b.form ??= form(o, b.id); b.hoch ??= 0.5; if (imOrt(b)) weit = Math.max(weit, Math.min(22, abst(b, o) * 0.8)); }
  o.r = r2(weit); for (const l of [sim.wesen, sim.geboren]) for (const w of l) if (w.volk === v.id) w.heim = o.id; zaehleOrte(sim, v); bestimmeRang(sim, v, o, true); hoehen(v, o); sim.gebaeudeVersion++;
}
// Jeder Ort hat seinen Baustil: zwei Formen überwiegen, der Rest ist bunt gemischt
const form = (o, id) => { const s = streu(o.id, id, 11); return s < 0.42 ? o.stil : s < 0.68 ? (o.stil + 3) % 8 : Math.floor(streu(id, o.id, 12) * 8); };
const hoehe = (o, x, z) => r2(klemme(1 - Math.hypot(x - o.x, z - o.z) / (o.r + 4)) ** 0.8 * [0.3, 0.42, 0.56, 0.72, 0.87, 1][o.rang]);
function hoehen(v, o) { for (const b of v.haeuser) if (b.ort === o.id) b.hoch = hoehe(o, b.x, b.z); }

// ---------- Grundriss ----------
function musterFuer(sim, o, st) {
  const welt = sim.welt, s = gefaelle(welt, o.x, o.z, 8)[2], u = uferNah(welt, o.x, o.z, 12), h = streu(o.id, o.viertel.length, 21);
  if (s > 0.36 && (st < 4 || h < 0.5)) return 'hang'; if (u && (o.art === 'ufer' || o.art === 'handel') && (st < 4 || h < 0.45)) return 'hafen';
  if (st < 2) return o.art === 'handel' ? 'strasse' : o.art === 'heilig' ? 'rundling' : o.art === 'wald' ? 'haufen' : ['rundling', 'strasse', 'haufen'][Math.floor(h * 3)];
  if (st === 2) return o.art === 'heilig' ? 'rundling' : h < 0.75 ? 'raster' : 'strasse';
  if (st === 3) return h < 0.75 ? 'kern' : 'haufen'; if (st === 4) return h < 0.6 ? 'ring' : h < 0.8 ? 'block' : 'strasse';
  if (st === 5) return h < 0.6 ? 'block' : h < 0.85 ? 'ring' : 'garten'; return h < 0.65 ? 'garten' : h < 0.85 ? 'ring' : 'block';
}
const netzVon = (v, o) => v.wege.filter((s) => s.ort === o.id || s.zu?.includes(o.id));
const wegeGesamt = (sim) => sim.voelker.reduce((n, v) => n + (v.wege?.length || 0), 0);
const wegStufe = (st, art) => (art === 'gasse' ? [0, 0, 1, 2, 2, 3, 3, 4] : [0, 1, 2, 2, 3, 3, 4, 4])[st];
// Wird es eng, wächst der Ort um ein Viertel im Geschmack der Zeit. Der alte Kern bleibt, wie er ist
function erweitere(sim, v, o, ra) {
  const st = v.stufe || 0, erst = !o.muster; if (!erst && (o.r > WEITE[o.rang] || (o.voll || 0) >= 3)) return false;
  const m = musterFuer(sim, o, st), r0 = erst ? 0 : o.r - 1.5, r1 = erst ? Math.max(7.5, Math.min(o.r, 16)) : o.r + 5.6, frei = MAX_WEGE - wegeGesamt(sim);
  const dreh = !erst && m !== o.muster && (m === 'raster' || m === 'block') && streu(o.id, st, 5) < 0.6 ? 0.5 : 0;
  const { neu, weg } = frei > 8 ? legeStrassen(sim.welt, ra, netzVon(v, o), o, m, r0, r1, o.w + dreh, 0, Math.min(frei, 60), nachbarorte(sim, o)) : { neu: [], weg: [] };
  for (const s of neu) s.stufe = wegStufe(st, s.art); v.wege.push(...trocken(sim, neu)); o.viertel.push(m); if (o.viertel.length > 8) o.viertel.shift(); o.muster ||= m; if (!erst) o.r = r2(r1); if (neu.length < 2) o.voll = (o.voll || 0) + 1;
  // Wo jetzt Straßen liegen, muss der Acker weichen: Er wird weiter draußen neu angelegt
  if (weg.length) {
    for (const q of sim.voelker) q.haeuser = q.haeuser.filter((b) => !weg.includes(b)); ra.h.clear(); for (const q of sim.voelker) for (const b of q.haeuser) ra.haus(b);
    for (const b of weg) { const p = ackerlos(sim, ra, o, v.haeuser.filter((f) => f.ort === o.id && ACKER.has(f.typ)), b.typ); if (p) { Object.assign(b, p, { bau: Math.min(b.bau, 0.97), ort: o.id }); v.haeuser.push(b); ra.haus(b); } }
  }
  stelleTore(sim);
  hoehen(v, o); sim.gebaeudeVersion++; return true;
}

// ---------- Bauen ----------
// ab: Technik, rang: ab welcher Größe (frueh: dieser Ortscharakter schon früher), lust: wer es besonders will, je: wie viele höchstens, volk: im ganzen Volk
const BEDARF = {
  brunnen: { ab: 'Ackerbau', rang: 1, lust: { acker: 1, berg: 0.9, heilig: 0.8, wald: 0.6, handel: 0.8, ufer: 0.4 }, je: (o) => 1 + (o.rang > 4) },
  markt: { ab: 'Rad', rang: 2, frueh: 'handel', lust: { handel: 1.2, ufer: 0.8, acker: 0.7, berg: 0.45, wald: 0.45, heilig: 0.4 }, je: (o) => 1 + (o.rang > 4) },
  muehle: { ab: 'Rad', rang: 2, frueh: 'acker', lust: { acker: 1.2, ufer: 0.5, wald: 0.5, handel: 0.4, berg: 0.3, heilig: 0.1 }, je: (o) => (o.art === 'acker' ? 2 : 1) },
  werkstatt: { ab: 'Bronze', rang: 2, frueh: 'berg', lust: { berg: 1.1, wald: 1, handel: 0.8, ufer: 0.5, acker: 0.4, heilig: 0.2 }, je: (o) => (o.art === 'berg' ? 2 : 1) + (o.rang > 4) },
  turm: { ab: 'Bronze', rang: 2, lust: { berg: 1, handel: 0.8, wald: 0.6, ufer: 0.6, acker: 0.3, heilig: 0.2 }, je: (o, v) => (v.stufe > 4 ? 1 : 1 + (o.rang > 2) + (v.imKrieg && o.rang > 2)) },
  denkmal: { ab: 'Schrift', rang: 2, frueh: 'heilig', lust: { heilig: 1.3, berg: 0.4, handel: 0.4, ufer: 0.4, acker: 0.3, wald: 0.4 }, je: (o) => 1 + (o.art === 'heilig' && o.rang > 2) },
  arena: { ab: 'Eisen und Mathematik', rang: 3, lust: { handel: 0.9, ufer: 0.7, acker: 0.5, berg: 0.6, wald: 0.4, heilig: 0.1 }, je: () => 1 },
  klinik: { ab: 'Medizin', rang: 3, lust: { heilig: 1, ufer: 0.7, handel: 0.8, acker: 0.6, berg: 0.6, wald: 0.6 }, je: (o) => 1 + (o.rang > 4) },
  bahnhof: { ab: 'Dampfmaschine', rang: 3, lust: { handel: 1.3, berg: 0.8, acker: 0.7, ufer: 0.7, wald: 0.5, heilig: 0.3 }, je: () => 1 },
  park: { ab: 'Dampfmaschine', rang: 2, lust: { wald: 1.2, heilig: 1, ufer: 0.9, handel: 0.7, acker: 0.4, berg: 0.5 }, je: (o, v) => 1 + (o.rang > 3) + (v.stufe > 5) },
  kraftwerk: { ab: 'Elektrizität', rang: 3, lust: { berg: 1.2, ufer: 0.9, handel: 0.6, acker: 0.3, wald: 0.2, heilig: 0 }, je: () => 1, volk: 2 },
};
// Wie viel Arbeit in einem Bau steckt, ohne Angabe 1
export const AUFWAND = { arena: 2.4, rathaus: 1.5, bahnhof: 1.6, kraftwerk: 1.8, klinik: 1.4, park: 0.8, brunnen: 0.6, turm: 0.8, denkmal: 0.9, haus: 0.8 };
const will = (o, typ) => BEDARF[typ].lust[o.art] + (streu(o.id, typ.length * 7 + typ.charCodeAt(1), 31) - 0.5) * 0.9 > 0.42;      // so gleicht kein Ort dem anderen
const JE_KOPF = [0.26, 0.27, 0.27, 0.27, 0.28, 0.29, 0.3, 0.31];      // eigene Häuser je Einwohner, wenn es allen gut geht
function wuensche(sim, v, o) {
  const st = v.stufe || 0, anz = {}, n = {}, e = o.zahl, haupt = v.orte[0] === o, orte = v.orte.length, l = [];
  for (const h of v.haeuser) { if (h.ruine) continue; anz[h.typ] = (anz[h.typ] || 0) + 1; if (h.ort === o.id) n[h.typ] = (n[h.typ] || 0) + 1; }
  const hier = (t) => n[t] || 0, alle = (t) => anz[t] || 0;
  if (o.neueMitte) l.push(o.neueMitte);
  if (e + 3 > o.raum) l.push('haus');
  if (kann(v, 'Ackerbau') && alle('feld') < Math.min(9 + orte * 2, 1 + v.pop / 6.5) && hier('feld') < (o.art === 'acker' ? 2 : o.art === 'berg' || o.art === 'heilig' ? 0.6 : 1.1) * (1 + e / 7)) l.push('feld');
  if (kann(v, 'Sprache') && v.glaube > 0.3 && (haupt ? hier('tempel') < 1 + (v.glaube > 0.7 && st > 2) : hier('tempel') < 1 && (o.art === 'heilig' ? o.rang > 0 : o.rang > 1 && v.glaube > 0.45 + streu(o.id, 3) * 0.4))) l.push('tempel');
  if (kann(v, 'Ackerbau') && (alle('speicher') < 1 + (st > 2) + (st > 4) && (haupt || hier('speicher') < 1) || hier('speicher') < 1 && o.rang > 1 && alle('speicher') < orte)) l.push('speicher');
  if (kann(v, 'Ackerbau') && alle('vieh') < Math.min(4 + orte, 1 + v.pop / 30 | 0) && hier('vieh') < 1 + e / 28) l.push('vieh');
  if (kann(v, 'Schrift') && alle('schule') < Math.min(4, 1 + st / 2 | 0) && hier('schule') < (haupt ? 2 : o.rang > 1 ? 1 : 0)) l.push('schule');
  if (kann(v, 'Seefahrt') && hier('hafen') < 1 && !(o.keinHafen > sim.takt) && (alle('hafen') < 1 || o.art === 'ufer' && o.rang > 0 && alle('hafen') < 3)) l.push('hafen');
  if (kann(v, 'Schrift') && hier('rathaus') < 1 && (haupt ? o.rang > 2 : o.rang > 3)) l.push('rathaus');
  if (kann(v, 'Dampfmaschine') && alle('fabrik') < (st > 5 ? 1 : 2) + (orte > 3) && hier('fabrik') < 1 + (o.art === 'berg') && o.rang > 1 && (o.art !== 'heilig' || orte < 2)) l.push('fabrik');
  if (kann(v, 'Elektrizität') && alle('windrad') < 4 + orte && hier('windrad') < (orte < 2 || o.art === 'ufer' || o.art === 'berg' ? 4 : 2)) l.push('windrad');
  if (kann(v, 'Raumfahrt') && alle('startrampe') < 1 && (haupt || o.art === 'acker')) l.push('startrampe');
  if (kann(v, 'Kernfusion') && alle('kuppel') < 1 + orte && hier('kuppel') < 2 && (haupt || o.rang > 1)) l.push('kuppel');
  const mehr = []; for (const t in BEDARF) { const B = BEDARF[t]; if (kann(v, B.ab) && o.rang >= (B.frueh === o.art ? 1 : B.rang) && hier(t) < B.je(o, v) && !(B.volk <= alle(t)) && will(o, t)) mehr.push([B.lust[o.art] + streu(o.id, t.length, 13) * 0.6 - hier(t), t]); }
  // Jede Familie hätte gern ein eigenes Haus: Wohlstand macht Städte groß
  const eigen = hier('haus') < e * JE_KOPF[st] && v.nahrung > v.pop * 0.35 && !v.hungersnot;
  if (mehr.length && (!eigen || sim.z.chance(0.4))) l.push(mehr.sort((a, b) => b[0] - a[0])[0][1]); if (eigen) l.push('haus*');
  return l;
}
function setze(sim, v, o, typ, p) { const b = { id: sim.naechsteId++, typ, x: p.x, z: p.z, rot: p.rot ?? 0, stufe: v.stufe || 0, bau: 0, ort: o.id, form: 0, hoch: hoehe(o, p.x, p.z) }; b.form = form(o, b.id); v.haeuser.push(b); sim.gebaeudeVersion++; return b; }
// Ein Feld auf Wunsch eines Menschen, gleich bestellt
export function legeFeldAn(sim, v, w) { const o = heimat(v, w), p = ackerlos(sim, new Raster(sim), o, v.haeuser.filter((b) => b.ort === o.id && ACKER.has(b.typ)), 'feld', 6); if (!p) return null; const b = setze(sim, v, o, 'feld', p); b.bau = 1; return b; }
function findeLos(sim, v, o, typ, ra) {
  if (typ === 'hafen') { const p = bauplatz(sim, o.x, o.z, 2, o.r + 14, 3.4, true, 0.62, ra) || (v.orte[0] === o && bauplatz(sim, o.x, o.z, 2, 46, 3.4, true, 0.62, ra)); if (p) p.rot = r2(uferrichtung(sim, p)); else o.keinHafen = sim.takt + 1500; return p; }
  if (ACKER.has(typ)) { const l = v.haeuser.filter((b) => b.ort === o.id && ACKER.has(b.typ)); return ackerlos(sim, ra, o, l, typ) || ackerlos(sim, ra, o, l, typ, 9); }
  if (typ === 'windrad') return freilos(sim, ra, o, typ, 5, o.r + 12); if (typ === 'startrampe') return freilos(sim, ra, o, typ, o.r + 2, o.r + 18);
  if (typ === 'brunnen') for (let i = 0; i < 12; i++) { const a = sim.z.bereich(0, 6.283), x = r2(o.x + Math.cos(a) * 2.2), z = r2(o.z + Math.sin(a) * 2.2); if (ra.boden(x, z, 0.9) && ra.frei(x, z, 0.9)) return { x, z, rot: r2(-a) }; }
  if (!o.muster) erweitere(sim, v, o, ra);
  let p = baulos(sim, ra, o, netzVon(v, o), typ, nachbarorte(sim, o)); if (!p && erweitere(sim, v, o, ra)) p = baulos(sim, ra, o, netzVon(v, o), typ, nachbarorte(sim, o));
  if (!p && typ === 'turm') p = freilos(sim, ra, o, typ, 4, o.r + 5);
  if (!p && typ !== 'haus') { p = bauplatz(sim, o.x, o.z, 4, o.r + 6, (PLATZ[typ] ?? 1.5) * 2, false, 0.62, ra); if (p && !ra.boden(p.x, p.z, PLATZ[typ] ?? 1.5, 0.66)) p = null; if (p) p.rot = zumWeg(v, o, p); }
  return p;
}
// Blick zur nächsten Straße, sonst zur Mitte
function zumWeg(v, o, p) {
  let b = null, bd = 9; for (const s of v.wege) { const d = segAbstand(p.x, p.z, s.a[0], s.a[1], s.b[0], s.b[1]); if (d < bd) { bd = d; b = s; } } if (!b) return r2(Math.atan2(o.x - p.x, o.z - p.z));
  const dx = b.b[0] - b.a[0], dz = b.b[1] - b.a[1], t = klemme(((p.x - b.a[0]) * dx + (p.z - b.a[1]) * dz) / (dx * dx + dz * dz || 1)); return r2(Math.atan2(b.a[0] + dx * t - p.x, b.a[1] + dz * t - p.z));
}
// Ein Schritt Planung für einen Ort: neuer Bau oder ein altes Haus auf den Stand der Zeit. Liefert den neuen Bau oder null
function planeOrt(sim, v, o, sofort = false) {
  const z = sim.z; let ra = null;
  for (let typ of wuensche(sim, v, o)) {
    if (typ === 'haus*') { typ = 'haus'; if (!sofort && z.chance(0.3) && saniere(sim, v, o)) return null; if ((o.voll || 0) >= 3 && z.chance(0.8)) continue; }
    ra ||= new Raster(sim); const p = findeLos(sim, v, o, typ, ra), mitte = typ === o.neueMitte; if (mitte) o.neueMitte = null; if (!p) continue;
    const b = setze(sim, v, o, typ, p); if (typ === 'hafen' || typ === 'startrampe') zufahrt(sim, v, o, b); return b;
  }
  if (!sofort) saniere(sim, v, o); return null;
}
function saniere(sim, v, o) {      // ein Teil der Altstadt bleibt stehen
  const st = v.stufe || 0; let alt = null; for (const h of v.haeuser) if (h.ort === o.id && h.stufe < st && !h.ruine && h.typ !== 'feld' && h.typ !== 'feuer' && !(h.typ === 'haus' && h.stufe >= 2 && h.stufe <= 4 && streu(h.id, 1) < 0.34) && (!alt || h.stufe < alt.stufe)) alt = h;
  if (!alt) return false; alt.stufe = st; alt.bau = 0.35; sim.gebaeudeVersion++; return true;
}
export function plane(sim, v) {
  if (!v.orte) ergaenzeOrte(sim, v); const offen = {}; for (const h of v.haeuser) if (h.bau < 1 && !h.ruine) offen[h.ort] = (offen[h.ort] || 0) + 1;
  for (const o of v.orte) if (!o.ruine && (offen[o.id] || 0) < 1 + (o.zahl > 26) + (o.zahl > 55)) planeOrt(sim, v, o);
}
export function uferrichtung(sim, o) {
  let b = 0, t = 1e9;
  for (let a = 0; a < 6.28; a += 0.4) { const h = sim.welt.h(o.x + Math.sin(a) * 5, o.z + Math.cos(a) * 5); if (h < t) { t = h; b = a; } }
  return b;
}
const ERSTER = {
  markt: 'hat jetzt einen Marktplatz. Das erste Angebot: drei Eier, zwei davon frisch.', rathaus: 'bekommt ein Rathaus. Die Sprechstunde ist dienstags, außer dienstags.', arena: 'eröffnet eine Arena. Der erste Wettkampf: wer am lautesten jubelt.',
  denkmal: 'stellt dir ein Denkmal auf. Die Nase ist etwas geraten.', bahnhof: 'hat jetzt einen Bahnhof. Der erste Zug kam pünktlich. Niemand war darauf vorbereitet.', klinik: 'eröffnet eine Klinik. Im Wartezimmer liegt schon die Zeitschrift von vorvorgestern.',
  kraftwerk: 'geht ans Netz. Erst brennt das Licht, dann die Frage nach der Rechnung.', park: 'legt einen Park an. Betreten des Rasens ist streng geduldet.',
};
export function fertig(sim, v, b) {
  sim.gebaeudeVersion++; const o = ortVon(v, b.ort); sim.ereignisNahe(b.x, b.z, 12, { art: 'gebaeude', stark: b.typ === 'haus' ? 0.3 : 0.55, gut: 1 });
  const erst = { tempel: 'weiht dir einen Tempel', schule: 'eröffnet eine Schule', hafen: 'baut einen Hafen', fabrik: 'nimmt eine Fabrik in Betrieb', startrampe: 'errichtet eine Startrampe', kuppel: 'baut eine Kuppelstadt' }[b.typ];
  if (erst && !v['erst_' + b.typ]) { v['erst_' + b.typ] = true; sim.schreibe(`Das Volk der ${v.name} ${erst}.`, 'volk'); return; }
  if (ERSTER[b.typ] && o && !(v.erstBau ||= []).includes(b.typ)) { v.erstBau.push(b.typ); sim.schreibe(`${o.name} ${ERSTER[b.typ]}`, 'volk'); }
}

// ---------- Wege zwischen den Orten ----------
// Stücke mit zu: [von, nach] gehören zu einer Landstraße und liegen in dieser Reihenfolge in v.wege
const strecke = (v, a, b) => v.wege.filter((s) => s.zu && s.zu.includes(a) && s.zu.includes(b));
// Was das gestiegene Meer schon bedeckt, wird keine Straße
function trocken(sim, l) { const p = sim.erwaermung * 1.7 + 0.06, nass = (x, z) => sim.welt.h(x, z) < p; return p < 0.2 ? l : l.filter((s) => s.art === 'bruecke' || !nass(...s.a) && !nass(...s.b) && !nass((s.a[0] + s.b[0]) / 2, (s.a[1] + s.b[1]) / 2)); }
function baueWeg(sim, v, p, mehr) {
  const bis = v.wege.length;
  const st = wegStufe(v.stufe || 0, 'strasse'); sim.gebaeudeVersion++;
  for (let i = 1; i < p.length; i++) if (Math.hypot(p[i][0] - p[i - 1][0], p[i][1] - p[i - 1][1]) > 0.3) v.wege.push({ a: [r2(p[i - 1][0]), r2(p[i - 1][1])], b: [r2(p[i][0]), r2(p[i][1])], stufe: p[i][2] ? Math.max(1, st) : st, art: p[i][2] ? 'bruecke' : 'strasse', ...mehr }); if (v.wege.length > bis) v.wege.push(...trocken(sim, v.wege.splice(bis)));
}
// Der Punkt im Straßennetz, von dem aus man am schnellsten dort ist
function knoten(v, o, zu) { let b = [o.x, o.z], bd = 1e9; for (const s of v.wege) if (s.ort === o.id && s.art !== 'bruecke') for (const p of [s.a, s.b]) { const d = Math.hypot(p[0] - zu.x, p[1] - zu.z) + Math.hypot(p[0] - o.x, p[1] - o.z) * 0.3; if (d < bd) { bd = d; b = p; } } return b; }
function verbinde(sim, v, a, vb, b) {
  if (wegeGesamt(sim) > MAX_WEGE + 8) return false; const p = knoten(v, a, b), q = knoten(vb, b, a), l = wegsuche(sim.welt, new Raster(sim), p[0], p[1], q[0], q[1], sim.ort === null ? 5 : 10); if (!l || l.length > 30) return false;
  baueWeg(sim, v, l, { zu: [a.id, b.id] }); stelleTore(sim); return true;
}
function zufahrt(sim, v, o, b) {
  const q = knoten(v, o, b), k = b.typ === 'hafen' ? -2.4 : 3.2, vx = b.x + Math.sin(b.rot) * k, vz = b.z + Math.cos(b.rot) * k; if (Math.hypot(vx - q[0], vz - q[1]) < 1.5 || sim.welt.h(vx, vz) < 0.4 || wegeGesamt(sim) > MAX_WEGE) return;
  const l = wegsuche(sim.welt, new Raster(sim), q[0], q[1], vx, vz, 0); if (l && l.length < 12) { baueWeg(sim, v, l, { ort: o.id }); stelleTore(sim); }
}
// Orte aus einer älteren Fassung kannten keine Straßen: Haus für Haus kommt ein Weg dazu, von der Mitte nach außen. o.nach merkt sich, wohin keiner führt, null heißt fertig
function legeNach(sim, v, o) {
  const l = v.haeuser.filter((b) => b.ort === o.id && !b.ruine && b.bau >= 1 && b.typ !== 'feld' && b.typ !== 'feuer' && !o.nach.includes(b.id)).sort((a, b) => Math.hypot(a.x - o.x, a.z - o.z) - Math.hypot(b.x - o.x, b.z - o.z) || a.id - b.id);
  for (const b of l) { if (v.wege.some((s) => segAbstand(b.x, b.z, ...s.a, ...s.b) < 4.2)) continue; const n = v.wege.length; zufahrt(sim, v, o, b); if (v.wege.length === n) { o.nach.push(b.id); continue; } return; }
  // Stehen die Häuser rund um die Mitte Wand an Wand, kommt von dort keine Straße hinaus. Dann beginnt das Netz weiter draußen, von einer Haustür zur nächsten
  const vor = l.filter((b) => b.typ !== 'hafen').map((b) => [b.x + Math.sin(b.rot) * 3.2, b.z + Math.cos(b.rot) * 3.2]).filter((p) => sim.welt.h(...p) > 0.4);
  if (!v.wege.some((s) => s.ort === o.id) && wegeGesamt(sim) <= MAX_WEGE) for (let i = 1; i < vor.length; i++) { const n = v.wege.length, w = wegsuche(sim.welt, new Raster(sim), ...vor[i - 1], ...vor[i], 0); if (w && w.length < 12) baueWeg(sim, v, w, { ort: o.id }); if (v.wege.length > n) { o.nach = []; stelleTore(sim); return; } }
  o.nach = null;
}
// Jeder Ort hängt am Wegenetz seines Volks
function netze(sim, v) {
  const l = belebt(v); if (l.length < 2) return; const da = new Set([l[0].id]);
  for (let neu = true; neu;) { neu = false; for (const s of v.wege) if (s.zu) { const [a, b] = s.zu; if (da.has(a) !== da.has(b) && ortVon(v, a) && ortVon(v, b)) { da.add(a); da.add(b); neu = true; } } }
  for (const o of l) { if (da.has(o.id) || o.ohneWeg > sim.takt) continue; const n = l.filter((q) => da.has(q.id)).sort((a, b) => abst(a, o) - abst(b, o)); if (n[0] && (verbinde(sim, v, o, v, n[0]) || n[1] && verbinde(sim, v, o, v, n[1]))) return; o.ohneWeg = sim.takt + 2500; }
}
// Wegpunkte [x, z, Brücke] für eine Reise über die Straßen von Ort zu Ort. undefined, wenn Start und Ziel im selben Ort liegen oder kein Weg hinführt
export function reiseweg(v, w, ziel) {
  const a = naechsterOrt(v, w), b = naechsterOrt(v, ziel); if (!a || !b || a === b) return undefined; const vor = new Map([[a.id, null]]), reihe = [a.id];
  for (let i = 0; i < reihe.length && !vor.has(b.id); i++) for (const s of v.wege) if (s.zu?.includes(reihe[i])) { const n = s.zu[0] === reihe[i] ? s.zu[1] : s.zu[0]; if (!vor.has(n) && ortVon(v, n)) { vor.set(n, reihe[i]); reihe.push(n); } }
  if (!vor.has(b.id)) return undefined; const orte = []; for (let k = b.id; k !== null; k = vor.get(k)) orte.unshift(k);
  const p = [], nimm = (q, nass) => { const e = p.at(-1); if (!e || nass || Math.hypot(e[0] - q[0], e[1] - q[1]) > 0.5) p.push([q[0], q[1], nass ? 1 : 0]); };
  for (let i = 1; i < orte.length; i++) { const l = strecke(v, orte[i - 1], orte[i]); if (l[0].zu[0] === orte[i - 1]) for (const s of l) { nimm(s.a); nimm(s.b, s.art === 'bruecke'); } else for (let k = l.length - 1; k >= 0; k--) { nimm(l[k].b); nimm(l[k].a, l[k].art === 'bruecke'); } }
  // Wer schon ein Stück des Wegs hinter sich hat, geht nicht zurück
  let k = 0, bd = 1e9; p.forEach((q, i) => { const d = Math.hypot(q[0] - w.x, q[1] - w.z); if (d < bd && !q[2]) { bd = d; k = i; } }); return p.length - k > 1 ? p.slice(k) : undefined;
}
// Wo noch keine Straße liegt: der günstigste Fußweg um Berg und Wasser herum
const LEER = { hausNah: () => false, wegNah: () => false };      // um Häuser geht jeder selbst herum (wege.js)
export const landweg = (sim, a, b) => wegsuche(sim.welt, LEER, a.x, a.z, b.x, b.z, 5) || [];
// Höhe der Brücke an dieser Stelle oder null, für die Darstellung der Figuren
export function brueckenHoehe(sim, x, z) { for (const v of sim.voelker) for (const s of v.wege || []) if (s.art === 'bruecke' && segAbstand(x, z, s.a[0], s.a[1], s.b[0], s.b[1]) < 0.9) return Math.max(0.5, Math.min(sim.welt.h(...s.a), sim.welt.h(...s.b))) + 0.25; return null; }

// ---------- Auszug ----------
const orteGesamt = (sim) => sim.voelker.reduce((n, v) => n + (v.orte ? belebt(v).length : 1), 0);
const obergrenze = (sim, v) => Math.min((sim.ort === null ? MAX_ORTE[v.stufe || 0] : 6) * Math.max(1, Math.sqrt(sim.maxMenschen / 270)), 1 + sim.menschen / 19);      // mehr Menschen, mehr Orte
function standort(sim, o, lust, v) {
  const z = sim.z, welt = sim.welt, alle = sim.voelker.flatMap((q) => (q.orte || []).map((p) => [p, q])), ra = new Raster(sim); let best = null, bw = 0.3;
  for (let i = 0; i < 70; i++) {
    const a = z.bereich(0, 6.283), d = ABSTAND + z.zahl() * (15 + i * 0.35 + (v.stufe || 0) * 3), x = o.x + Math.cos(a) * d, q = o.z + Math.sin(a) * d, h = welt.h(x, q); if (h < 1.5 || h > 9.5 || welt.neigung(x, q) > 0.42 || !welt.drin(x, q)) continue;
    if (alle.some(([p, u]) => Math.hypot(p.x - x, p.z - q) < (p.ruine && u === v ? 0 : Math.max(ABSTAND, p.r + 11))) || !ra.frei(x, q, 3)) continue; const m = merkmale(sim, x, q); if (m.gut < 6) continue;
    const [w, art] = bewerte(m, lust), wert = w - d * 0.004 + z.zahl() * 0.12; if (wert > bw) { bw = wert; best = { x, z: q, art }; }
  }
  // Leere Häuser sind schneller bezogen als neue gebaut: Eine Ruine in der Nähe lockt
  for (const p of v.orte) if (p.ruine && abst(p, o) < 48 && welt.h(p.x, p.z) > baugrund(welt) && v.haeuser.filter((b) => b.ort === p.id).length > 3 && !alle.some(([q]) => q !== p && !q.ruine && abst(q, p) < ABSTAND)) { const wert = bewerte(merkmale(sim, p.x, p.z), lust)[0] + 0.15 - abst(p, o) * 0.004; if (wert > bw) { bw = wert; best = { x: p.x, z: p.z, art: p.art }; } }
  return best;
}
// Wer hat am meisten Lust, fortzugehen? Neugier, Mut und der eigene Frust entscheiden
function anfuehrer(sim, o, v) {
  let best = null, bw = -9; for (const w of sim.wesen) {
    if (w.volk !== v.id || w.heim !== o.id || w.tot || !w.talent || w.linie === 1 || w.krank || w.alter < 180 || w.alter > 820 || w.char?.rolle === 'fuehrung') continue; const c = w.char?.zug;
    const l = (c ? c.neugier * 0.5 + c.mut * 0.35 + c.ehrgeiz * 0.25 : w.talent[2] * 0.25 + w.koennen[2] * 0.2 + 0.2) + (0.3 - (w.schnitt ?? 0.3)) * 0.6 - w.angst * 0.4 + (1 - Math.abs(w.alter - 420) / 500) * 0.2; if (l > bw) { bw = l; best = w; }
  }
  return best && [best, bw];
}
function auszug(sim, v, n) {
  const st = v.stufe || 0, grenz = obergrenze(sim, v), zahl = orteGesamt(sim); if (zahl + 0.5 > grenz || v.imKrieg || v.andacht > 0) return; const welt = sim.welt;
  for (const o of v.orte) {
    if (o.ruine || o.zahl < 11 || sim.takt - o.von < 350) continue; const a = anfuehrer(sim, o, v); if (!a) continue;
    let satt = 0; for (let i = 0; i < 10; i++) { const d = 6 + i % 3 * 4, k = welt.zelle(o.x + Math.cos(i * 0.628) * d, o.z + Math.sin(i * 0.628) * d); satt += welt.grenze[k] > 0.2 ? klemme(welt.nahrung[k] / welt.grenze[k]) / 10 : 0.05; }
    const g = { enge: klemme((o.zahl - o.raum) / 8) * 0.6 + klemme(o.zahl / (13 + st * 5) - 0.8) + (o.voll >= 3 ? 0.5 : 0), hunger: n.essen * 0.7, karg: klemme(0.62 - satt) * 1.6, neugier: klemme(a[1]) * 0.9 };
    o.drang = klemme(o.drang + (g.enge + g.hunger + g.karg + g.neugier - 0.75) * 0.055 * klemme((grenz - zahl) / 1.6, 0.2, 1), 0, 2); if (o.drang < 1) continue;
    o.drang = 0.35; const p = standort(sim, o, vorliebe(a[0]), v); if (!p) continue; o.drang = 0;
    return ziehAus(sim, v, o, a[0], p, Object.keys(g).sort((x, y) => g[y] - g[x])[0]);
  }
}
// Wer mit wem zieht: die Person, der angetraute Mensch und die eigenen Kinder aus demselben Haus
function haushalt(sim, w, v) { const p = verheiratet(w) ? findeWesen(sim, w.liebe) : null, l = p && p.volk === v.id && p.heim === w.heim && !p.char ? [w, p] : [w]; return [...l, ...kinderVon(sim, l).filter((k) => k.volk === v.id && k.heim === w.heim && l.some((q) => k.haus === q.haus))]; }
function familien(sim, v, w, leute, n) { const a = haushalt(sim, w, v).slice(1), da = new Set([w, ...a]); for (const q of leute) { if (a.length >= n) break; if (da.has(q)) continue; for (const k of haushalt(sim, q, v)) if (!da.has(k)) { da.add(k); a.push(k); } } return a; }
export function ziehAus(sim, v, o, w, p, grund = 'neugier') {
  const z = sim.z, ruine = v.orte.find((q) => q.ruine && abst(q, p) < 12); let neu;
  if (ruine) { neu = ruine; ruine.ruine = false; ruine.leer = 0; ruine.von = sim.takt; ruine.voll = 0; for (const b of v.haeuser) if (b.ort === ruine.id && b.ruine) { delete b.ruine; b.bau = Math.max(b.bau, 0.35); } if (!/^Neu-/.test(ruine.name)) { ruine.teile.push(ruine.name); ruine.name = `Neu-${ruine.name}`; } }
  else { neu = neuerOrt(sim, v, p.x, p.z, p.art, ortsname(sim, p.art, w.name)); if ((v.stufe || 0) < 4) feuer(sim, v, neu); }
  // Mit geht, wer den Anführer mag, wer verwandt ist und wer in der Nähe steht
  const leute = sim.wesen.filter((q) => q !== w && q.volk === v.id && q.heim === o.id && !q.tot && q.talent && (!q.char || q.liebe === w.id)), nah = new Map(leute.map((q) => [q, Math.hypot(q.x - w.x, q.z - w.z) - (q.mutter === w.id || w.mutter === q.id || q.freund === w.id || q.char ? 30 : 0) - (q.schnitt < 0.2 ? 6 : 0)]));
  const mit = familien(sim, v, w, leute.sort((a, b) => nah.get(a) - nah.get(b)), klemme(Math.round(o.zahl * 0.26), 4, 14)); for (const q of [w, ...mit]) { q.heim = neu.id; q.haus = 0; q.tat = -1; q.pfad = undefined; q.re = null; erfahre(q, 'umzug', 0.8); merke(sim, q, `Wir sind aus ${o.name} fortgezogen und haben ${neu.name} gegründet.`, 0.75); }
  w.sagt = { text: z.wahl(['Hier! Genau hier! Wer hat das Zelt?', 'Das wird unser Dorf. Ich nehme das Haus mit Aussicht.', 'Gefällt mir. Keine Schwiegermutter weit und breit.']), bis: sim.takt + 90 }; o.zahl -= mit.length + 1; neu.zahl = mit.length + 1; sim.zaehler.orte = (sim.zaehler.orte || 0) + 1;
  sim.schreibe(`${w.name} zieht ${mit.length ? `mit ${menschen(mit.length, 'dat')}` : 'allein'} aus ${o.name} fort und ${ruine ? `besiedelt die Ruine neu: ${neu.name}` : `gründet ${neu.name} ${ORTSWORT[neu.art]}`}. ${z.wahl(GRUND[grund])}`, 'zeit'); sim.signal('gruendung', neu.x, neu.z, { ort: neu.id });
  if (!ruine) erweitere(sim, v, neu, new Raster(sim)); netze(sim, v); return neu;
}

// ---------- Zusammenwachsen ----------
function beruehren(va, a, vb, b) {
  if (abst(a, b) > a.r + b.r + 4) return false; const genug = suchenSich(a, b) ? 2 : 6, lb = vb.haeuser.filter((h) => h.ort === b.id && imOrt(h)); let n = 0;
  for (const h of va.haeuser) if (h.ort === a.id && imOrt(h)) for (const q of lb) if ((h.x - q.x) ** 2 + (h.z - q.z) ** 2 < 33 && ++n >= genug) return true; return false;
}
function doppelname(a, b) {
  if (a.zahl > b.zahl * 1.7 || /[- ]/.test(a.name + b.name)) return a.name; if (a.name.length + b.name.length < 21) return `${a.name}-${b.name}`;
  return a.name.slice(0, Math.ceil(a.name.length / 2)) + b.name.slice(Math.floor(b.name.length / 2)).toLowerCase();
}
const FEST = ['Auf gute Nachbarschaft! Also, auf gute Mitte!', 'Wir sind jetzt eine Stadt! Wer zahlt das Bier?', 'Und wo ist jetzt das Rathaus? Noch nirgends? Prima!', 'Endlich! Ich wohne jetzt zentral, ohne umzuziehen.'];
function feiere(sim, v, o) {
  const z = sim.z; v.stimmung = klemme(v.stimmung + 0.07); v.fest = { x: o.x, z: o.z, ort: o.id, bis: sim.takt + 140 };
  for (const w of sim.wesen) if (w.volk === v.id && w.heim === o.id && w.talent && !w.tot && w.linie !== 1 && Math.hypot(w.x - o.x, w.z - o.z) < o.r + 14) w.re = { art: z.chance(0.35) ? 'herbei' : 'jubel', x: o.x, z: o.z, ab: sim.takt + 1 + z.ganz(8), rest: 50 + z.ganz(40), text: z.wahl(FEST) };
  sim.signal('vereinigung', o.x, o.z, { name: o.name, ort: o.id }); sim.signal('gruendung', o.x, o.z);
}
// Aus zwei Orten wird einer: b geht in a auf und lebt als Stadtteil weiter. Niemand geht dabei verloren
function verschmelze(sim, v, a, b) {
  const alt = [a.name, b.name], name = doppelname(a, b), haupt = v.orte[0] === a || v.orte[0] === b, t = Math.max(1, b.zahl) / Math.max(2, a.zahl + b.zahl);
  a.teile.push(...(name === a.name ? [] : [a.name]), b.name, ...b.teile); if (a.teile.length > 6) a.teile.splice(0, a.teile.length - 6); a.name = name;
  for (const h of v.haeuser) if (h.ort === b.id) h.ort = a.id; for (const l of [sim.wesen, sim.geboren]) for (const w of l) if (w.heim === b.id) w.heim = a.id; for (const m of v.mauern) if (m.ort === b.id) m.ort = a.id;
  for (const q of sim.voelker) for (const s of q.wege || []) { if (s.ort === b.id) s.ort = a.id; if (s.zu) { s.zu = s.zu.map((i) => (i === b.id ? a.id : i)); if (s.zu[0] === s.zu[1]) { delete s.zu; s.ort = a.id; } } }
  // Führten zwei Straßen zum selben Nachbarn, bleibt nur eine Landstraße übrig, die andere wird Stadtstraße
  for (const i of new Set(v.wege.filter((s) => s.zu?.includes(a.id)).map((s) => (s.zu[0] === a.id ? s.zu[1] : s.zu[0])))) { const l = strecke(v, a.id, i); let k = 1; while (k < l.length && Math.hypot(l[k].a[0] - l[k - 1].b[0], l[k].a[1] - l[k - 1].b[1]) < 0.6) k++; for (const s of l.slice(k)) { delete s.zu; s.ort = a.id; } }
  a.zahl += b.zahl; a.raum += b.raum; a.von = Math.min(a.von, b.von); a.viertel = [...a.viertel, ...b.viertel].slice(-8); a.muster ||= b.muster; a.voll = 0; a.ruhe = sim.takt + 700; delete a.geteilt; v.orte = v.orte.filter((o) => o !== b);
  // Die neue Mitte liegt zwischen den alten Plätzen. Dort entstehen Markt oder Rathaus
  const mx = a.x + (b.x - a.x) * t, mz = a.z + (b.z - a.z) * t, ra = new Raster(sim); let p = null; for (const weit of [3, 6, 9]) if ((p = bauplatz(sim, mx, mz, 0, weit, 3.2, false, 0.5, ra))) break; if (p) { a.x = p.x; a.z = p.z; }
  const weit = v.haeuser.filter((h) => h.ort === a.id && imOrt(h)).map((h) => abst(h, a)).sort((x, y) => x - y); a.r = r2(klemme(weit[Math.floor(weit.length * 0.85)] ?? 8, 8, 27));
  a.neueMitte = kann(v, 'Schrift') && !v.haeuser.some((h) => h.ort === a.id && h.typ === 'rathaus') ? 'rathaus' : kann(v, 'Rad') ? 'markt' : null;
  if (haupt) { v.orte = [a, ...v.orte.filter((o) => o !== a)]; v.x = a.x; v.z = a.z; } hoehen(v, a); sim.zaehler.vereint = (sim.zaehler.vereint || 0) + 1; sim.gebaeudeVersion++; feiere(sim, v, a); return alt;
}
export function wachseZusammen(sim, v) {
  const l = belebt(v).filter((o) => !(o.ruhe > sim.takt)); for (let i = 0; i < l.length; i++) for (let k = i + 1; k < l.length; k++) {
    if (!beruehren(v, l[i], v, l[k])) continue; const [a, b] = l[i].zahl >= l[k].zahl ? [l[i], l[k]] : [l[k], l[i]], [x, y] = verschmelze(sim, v, a, b); sim.ereignisNahe(a.x, a.z, 26, { art: 'fest', stark: 0.6, gut: 1 });
    sim.schreibe(`${x} und ${y} sind zusammengewachsen und jetzt eine Stadt: ${a.name}. ${sim.z.wahl([`Über den Namen wurde drei Tage gestritten, über das Buffet keine Minute.`, `In ${y} sagt man weiterhin, man wohne in ${y}.`, 'Beide Oberhäupter sind erschienen. Eines davon mit eigenem Stuhl.', 'Das Ortsschild wurde zweimal gestohlen, einmal von jeder Seite.'])}`, 'segen'); return true;
  }
  return false;
}
// Zwei Völker, deren Häuser sich berühren: Freunde werden ein Volk, Feinde teilen die Stadt
function nachbarvolk(sim, v) {
  for (const o of sim.voelker) {
    if (o.id <= v.id || !o.orte || !o.pop || !v.pop) continue; let paar = null; for (const a of belebt(v)) { for (const b of belebt(o)) if (beruehren(v, a, o, b)) { paar = [a, b]; break; } if (paar) break; }
    const e = (v.eintracht ||= {}), bez = v.beziehung[o.id] ?? 0, setzeBez = (x) => { v.beziehung[o.id] = o.beziehung[v.id] = klemme(x, -1, 1); }; 
    if (!paar) { if (e[o.id]) e[o.id] -= Math.sign(e[o.id]) * 25; if (bez < 0.1 && !v.krieg[o.id] && sim.enge < 1) setzeBez(bez + 0.008); continue; }      // Wer Platz zwischen sich hat, streitet seltener um Land
    const [a, b] = paar;
    if (bez < -0.15 || v.krieg[o.id]) { if (a.geteilt !== b.id && !(e[o.id] < 0)) sim.schreibe(`${a.name} und ${b.name} wachsen aneinander, aber nicht zusammen. Zwischen den ${v.name} und den ${o.name} verläuft jetzt eine Grenze, mitten durch eine Küche.`, 'zorn'); a.geteilt = b.id; b.geteilt = a.id; e[o.id] = -400; if (!v.krieg[o.id]) setzeBez(bez - 0.006); continue; }
    if (a.geteilt === b.id && bez > 0) { delete a.geteilt; delete b.geteilt; sim.schreibe(`Der Zaun zwischen ${a.name} und ${b.name} ist weg. Niemand weiß, wer ihn mitgenommen hat.`, 'segen'); }
    // Nachbarn lernen sich kennen. Wer lange gut auskommt, sieht irgendwann keinen Grund mehr für zwei Völker
    if (sim.enge < 1) setzeBez(bez + 0.003); const passt = bez > 0.22 && systemnaehe(v, o, v.stufe || 0) > -0.004 && v.stimmung > 0.4 && o.stimmung > 0.4; e[o.id] = Math.max(0, (e[o.id] || 0) + (passt ? 50 : -25));
    const viele = sim.voelker.filter((q) => q.pop > 4).length, genug = viele > 3 || viele > 2 && Math.max(v.stufe, o.stufe) >= 6 && bez > 0.75; if (e[o.id] < 700 || !genug || sim.takt < (sim.schonBis || 0)) continue;      // schonBis: Welten aus einer älteren Fassung behalten erst einmal ihre Völker
    const ersteBleibt = sim.ort !== null && sim.voelker[0] === v, g = ersteBleibt || v.pop >= o.pop ? v : o, k = g === v ? o : v; sim.ereignisNahe((a.x + b.x) / 2, (a.z + b.z) / 2, 40, { art: 'fest', stark: 0.8, gut: 1 }); vereineVoelker(sim, g, k, g === v ? a : b, g === v ? b : a); return true;
  }
  return false;
}
// Das kleinere Volk geht im größeren auf: alle Menschen, Häuser, Wege, Vorräte und Charaktere ziehen mit um
export function vereineVoelker(sim, g, k, a = null, b = null, still = false) {
  const alt = [g.name, k.name], n = k.pop, teil = n / (g.pop + n || 1);
  for (const l of [sim.wesen, sim.geboren]) for (const w of l) if (w.volk === k.id) {
    w.volk = g.id; if (w.talent) w.tat = -1; w.pfad = undefined;
    if (w.char?.rolle === 'fuehrung') { w.char.rolle = 'rebell'; w.char.ziel = null; w.char.tagebuch.push({ jahr: sim.jahr, text: 'Aus zwei Völkern wurde eins. Zwei Throne, ein Hintern zu viel. Meiner.' }); }
  }
  g.haeuser.push(...k.haeuser); g.orte.push(...k.orte); g.wege.push(...k.wege); g.mauern.push(...k.mauern); g.nahrung += k.nahrung; g.pop += n; g.betten = (g.betten || 0) + (k.betten || 0);
  g.wissen = Math.max(g.wissen, k.wissen); g.glaube += (k.glaube - g.glaube) * teil; g.stimmung = klemme(g.stimmung + (k.stimmung - g.stimmung) * teil + 0.08); g.gottesbild = (g.gottesbild || 0) + ((k.gottesbild || 0) - (g.gottesbild || 0)) * teil; g.rueckhalt = klemme((g.rueckhalt ?? 0.6) + 0.1);
  if (g.speise) for (const t in k.speise || {}) g.speise[t] += k.speise[t]; g.legenden = [...(g.legenden || []), ...(k.legenden || [])].sort((x, y) => y.ruhm - x.ruhm).slice(0, 4);
  for (const o of sim.voelker) {
    if (o !== k && o !== g) { const x = o.beziehung[g.id] ?? 0, y = o.beziehung[k.id] ?? 0; o.beziehung[g.id] = g.beziehung[o.id] = x + (y - x) * teil; g.krieg[o.id] = o.krieg[g.id] = !!o.krieg[g.id]; }
    delete o.krieg[k.id]; delete o.beziehung[k.id]; if (o.eintracht) delete o.eintracht[k.id];
  }
  k.pop = 0; k.haeuser = []; k.orte = []; k.wege = []; k.mauern = []; sim.voelker = sim.voelker.filter((o) => o !== k);
  for (const x of sim.gebete) if (x.volk === k.id) { x.volk = g.id; x.volkName = g.name; } if (sim.stimme?.volk === k.id) sim.stimme.volk = g.id; if (!still) sim.zaehler.voelkervereint = (sim.zaehler.voelkervereint || 0) + 1;
  if (sim.ort === null && !sim.erde.reiche.some((r) => r.volk === g.id)) { const r = sim.erde.reiche.find((x) => x.volk === k.id); if (r) r.volk = g.id; }
  let ort = null; if (a && b) { const [x, y] = a.zahl >= b.zahl ? [a, b] : [b, a]; verschmelze(sim, g, x, y); ort = x; } sim.gebaeudeVersion++; if (still) return g;
  sim.schreibe(`Die ${alt[0]} und die ${alt[1]} vereinigen sich zu einem Volk${ort ? ` und feiern in ${ort.name}` : ''}. ${sim.z.wahl([`Offiziell heißen jetzt alle ${g.name}. Beim Ballspiel nicht.`, 'Der Vertrag hat eine Seite. Das Menü hat vier.', 'Beide Seiten haben nachgegeben. Beide Seiten erzählen es anders.'])}`, 'segen'); return g;
}

// ---------- Verlassen und abspalten ----------
export function verlasse(sim, v, o, warum = '') {
  const l = belebt(v).filter((q) => q !== o); if (!l.length) return false; const nach = l.reduce((a, b) => (abst(b, o) < abst(a, o) ? b : a)); let n = 0;
  for (const g of [sim.wesen, sim.geboren]) for (const w of g) if (w.volk === v.id && w.heim === o.id) { w.heim = nach.id; w.haus = 0; w.tat = -1; w.pfad = undefined; n++; }
  nach.zahl += n; o.zahl = 0; o.ruine = true; o.verlassen = sim.takt; o.rang = 0; o.neueMitte = null; delete o.geteilt; v.mauern = v.mauern.filter((m) => m.ort !== o.id); v.wege = v.wege.filter((s) => !s.zu?.includes(o.id)); for (const s of v.wege) if (s.ort === o.id) s.stufe = 0;
  // Was noch steht, verfällt. Äcker und Feuer verschwinden gleich
  v.haeuser = v.haeuser.filter((b) => b.ort !== o.id || b.typ !== 'feuer' && !ACKER.has(b.typ)); for (const b of v.haeuser) if (b.ort === o.id) { b.ruine = true; b.bau = r2(0.12 + streu(b.id) * 0.2); }
  if (o.bauten > 2) sim.schreibe(`${o.name} ist verlassen. ${n > 1 ? `Die letzten ${n} ziehen nach ${nach.name}. ` : n ? `Der letzte Mensch zieht nach ${nach.name}. ` : ''}${warum || sim.z.wahl(['Jetzt wohnt dort der Wind. Er zahlt keine Miete.', 'Eine Ziege ist geblieben und nennt sich Bürgermeisterin.', 'In den Ruinen spielen bald die Kinder von nebenan.'])}`, 'zorn');
  if (v.orte[0] === o) { const h = l.reduce((a, b) => (b.zahl > a.zahl ? b : a)); v.orte = [h, ...v.orte.filter((q) => q !== h)]; v.x = h.x; v.z = h.z; sim.schreibe(`${h.name} ist jetzt der Hauptort der ${v.name}.`, 'zeit'); }
  sim.zaehler.verlassen = (sim.zaehler.verlassen || 0) + 1; sim.gebaeudeVersion++; return true;
}
// Erlischt ein Volk, bleiben seine Häuser stehen: Das nächste Volk hat nun Ruinen vor der Tür. Sie verfallen langsam, oder jemand zieht wieder ein (standort, ziehAus). Liefert den Erben oder null
export function vererbe(sim, tot) {
  const l = sim.voelker.filter((q) => q !== tot && q.pop && q.orte?.length); if (!l.length || !tot.orte?.length) return null;
  const weit = (q) => Math.min(...belebt(q).map((o) => abst(o, tot))), g = l.reduce((a, b) => (weit(b) < weit(a) ? b : a)), ids = new Set(tot.orte.map((o) => o.id));
  for (const o of tot.orte) { o.zahl = 0; o.rang = 0; o.neueMitte = null; delete o.geteilt; if (!o.ruine) { o.ruine = true; o.verlassen = sim.takt; } }
  for (const b of tot.haeuser) if (ids.has(b.ort) && b.typ !== 'feuer' && !ACKER.has(b.typ)) { if (!b.ruine) { b.ruine = true; b.bau = r2(0.12 + streu(b.id) * 0.2); } g.haeuser.push(b); }
  for (const s of tot.wege || []) if (!s.zu && ids.has(s.ort)) { s.stufe = 0; g.wege.push(s); } g.orte.push(...tot.orte); sim.gebaeudeVersion++; return g;
}
// Je weiter die Zeit, desto mehr Köpfe braucht ein Volk, um für sich allein zu bestehen. Wer lange darunter liegt, schließt sich dem Nachbarn an, mit dem es am besten geht.
// Häuser, Äcker und Wege bleiben, aus dem leeren Dorf wird ein Ort des Nachbarn, in den wieder junge Leute ziehen
// Das letzte zweite Volk gibt später auf: Zu zweit ist man wenigstens nicht allein
const ALLEIN_AB = [3, 3, 6, 8, 9, 10, 11, 12];
export function schliesseAn(sim, v) {
  const spitze = sim.voelker.reduce((m, o) => Math.max(m, o.stufe || 0), 0); if (v.pop >= Math.min(ALLEIN_AB[spitze], sim.voelker.length < 3 ? 7 : 99)) { v.kleinAb = undefined; return false; } v.kleinAb ??= sim.takt;
  if (sim.voelker.length < 2 || v.pop > 2 && sim.takt - v.kleinAb < 400 || !sim.z.chance(0.03)) return false;
  const l = sim.voelker.filter((q) => q !== v && q.pop > v.pop && q.orte?.length); if (!l.length) return false;
  const wert = (q) => abst(q, v) - (v.beziehung[q.id] ?? 0) * 20 + (v.krieg[q.id] ? 30 : 0), g = l.reduce((a, b) => (wert(b) < wert(a) ? b : a)), n = v.pop, ort = belebt(v)[0], erstes = sim.ort !== null && sim.voelker[0] === v, [a, b] = erstes ? [v, g] : [g, v];      // in einem Land bleibt das Volk des Reichs
  if (erstes) v.wissen = Math.max(v.wissen, g.wissen); vereineVoelker(sim, a, b, null, null, true); sim.zaehler.angeschlossen = (sim.zaehler.angeschlossen || 0) + 1;
  if (erstes) sim.schreibe(`Von den ${v.name} sind nur noch ${n} übrig. Die ${g.name} ziehen bei ihnen ein, und jetzt heißen alle ${v.name}. Das Türschild war schon da.`, 'volk'); else sim.schreibe(`Die letzten ${n > 1 ? `${n} ` : ''}${v.name} schließen sich den ${g.name} an. ${ort ? `${ort.name} ${sim.z.wahl(['behält seine Häuser und bekommt neue Nachbarn.', 'bleibt bewohnt. Das Wappen wird übermalt, die Suppe nicht.', 'ist zu groß für so wenige. Jetzt ist wieder Platz am Tisch knapp, und alle sind froh darüber.'])}` : ''}`, 'volk'); return true;
}
export function spalteAb(sim, v, o, w = null, fremd = false) {
  const haupt = v.orte[0], neu = gruendeVolk(sim, { x: o.x, z: o.z }), nimm = (l) => l.filter((x) => x.ort === o.id), hatFeuer = v.haeuser.some((b) => b.ort === o.id && b.typ === 'feuer'); let n = 0;
  neu.haeuser = [...(hatFeuer || (v.stufe || 0) > 3 ? [] : neu.haeuser), ...nimm(v.haeuser)]; for (const b of neu.haeuser) b.ort = o.id; neu.orte = [o]; neu.wege = nimm(v.wege); neu.mauern = nimm(v.mauern);
  v.orte = v.orte.filter((q) => q !== o); v.haeuser = v.haeuser.filter((b) => b.ort !== o.id); v.wege = v.wege.filter((s) => s.ort !== o.id && !s.zu?.includes(o.id)); v.mauern = v.mauern.filter((m) => m.ort !== o.id);
  for (const l of [sim.wesen, sim.geboren]) for (const q of l) if (q.volk === v.id && q.heim === o.id) { q.volk = neu.id; q.tat = -1; q.pfad = undefined; n++; } neu.pop = n; v.pop -= n; const teil = n / (n + v.pop || 1);
  for (const k of ['wissen', 'techniken', 'stufe', 'glaube', 'staat', 'gottesbild', 'dichte', 'naechsteAndacht', 'erntejahr', 'ernte', 'speicher']) if (v[k] !== undefined) neu[k] = v[k]; for (const k in v) if (k.startsWith('erst_')) neu[k] = v[k]; neu.erstBau = [...(v.erstBau || [])];
  neu.rueckhalt = 0.85; neu.ungleich = (v.ungleich ?? 0.15) * 0.6; neu.seitStaat = 0; neu.raum = wohnraum(neu); neu.nahrung = v.nahrung * teil; v.nahrung *= 1 - teil; v.rueckhalt = klemme((v.rueckhalt ?? 0.6) + 0.12); neu.beziehung[v.id] = v.beziehung[neu.id] = fremd ? 0.05 : -0.12;
  sim.zaehler.abspaltung = (sim.zaehler.abspaltung || 0) + 1; sim.gebaeudeVersion++; sim.schreibe(fremd ? `${o.name} liegt weit weg von ${haupt.name}, und irgendwann klang dort alles anders, sogar das Nein. ${n === 1 ? 'Ein Mensch nennt' : `${gross(zahlwort(n))} Menschen nennen`} sich jetzt ${neu.name}. Für Hochzeiten braucht es ab sofort einen Dolmetscher.` : `${o.name} hat genug von ${haupt.name} und geht eigene Wege: ${n === 1 ? 'Ein Mensch nennt' : `${gross(zahlwort(n))} Menschen nennen`} sich jetzt ${neu.name}. ${w ? `${w.name} hält die Rede. ` : ''}Den Schlüssel zum Speicher haben sie mitgenommen, den Speicher auch.`, 'zeit'); return neu;
}

// ---------- Zählen und Wirken (alle 10 Takte je Volk) ----------
function zaehleOrte(sim, v) {
  const l = v.orte, anz = {}; let id = -1, fund = null; const finde = (i) => (i === id ? fund : (id = i, fund = ortVon(v, i))); for (const o of l) { o.zahl = 0; o.bauten = 0; o.raum = 4; o.gesund = 0; }
  for (const g of [sim.wesen, sim.geboren]) for (const w of g) if (w.volk === v.id && !w.tot) { let o = finde(w.heim); if (!o || o.ruine) { gibHeim(v, w); o = finde(w.heim); } o.zahl++; }
  for (const b of v.haeuser) {
    if (b.ruine) continue; let o = finde(b.ort); if (!o) { o = naechsterOrt(v, b) || l[0]; b.ort = o.id; } if (b.bau >= 1) anz[b.typ] = (anz[b.typ] || 0) + 1; if (b.typ === 'feuer') continue; if (!ACKER.has(b.typ)) o.bauten++; o.raum += bewohnbar(b);
    if (b.bau >= 1) { if (b.typ === 'brunnen') o.gesund = Math.max(o.gesund, 0.45); else if (b.typ === 'klinik') o.gesund = 1; }
  }
  // hat: was von hier aus zu Fuß erreichbar ist. Danach richtet sich, welche Berufe es am Ort gibt
  for (const o of l) { const hat = []; for (const b of v.haeuser) if (b.bau >= 1 && !b.ruine && (b.ort === o.id || (b.x - o.x) ** 2 + (b.z - o.z) ** 2 < ERREICHBAR ** 2) && !hat.includes(b.typ)) hat.push(b.typ); o.hat = hat; }
  v.bauten = anz; for (const o of l) o.hoechst = Math.max(o.hoechst, o.bauten); gibHaeuser(sim, v);
}
// Jeder Mensch bekommt ein eigenes Dach: w.haus ist die id seines Wohngebäudes, 0 heißt: schläft am Feuer. Familien bleiben möglichst zusammen
function gibHaeuser(sim, v) {
  const da = new Map(), offen = []; for (const b of v.haeuser) { const n = bewohnbar(b); if (n) da.set(b.id, { b, n, w: 0 }); }
  for (const l of [sim.wesen, sim.geboren]) for (const w of l) if (w.volk === v.id && !w.tot) { const h = w.haus && da.get(w.haus); if (h && h.b.ort === w.heim && h.w < h.n + (minder(w) ? ENG : 0)) h.w++; else { w.haus = 0; offen.push(w); } }
  if (!da.size) return; const je = new Map(); for (const h of da.values()) { const l = je.get(h.b.ort); if (l) l.push(h); else je.set(h.b.ort, [h]); }
  const leute = offen.length && new Map(); if (leute) for (const l of [sim.wesen, sim.geboren]) for (const w of l) if (w.volk === v.id && !w.tot) leute.set(w.id, w);
  for (const w of offen) {
    const l = je.get(w.heim); if (!l) continue; let ziel = null; for (const id of [w.liebe, w.alter < 200 ? w.mutter : 0, w.alter < 200 && w.band ? w.band[1] : 0, w.freund, w.mutter]) { const q = id && leute.get(id), h = q && q.heim === w.heim && da.get(q.haus); if (h && h.w < h.n + (minder(w) ? ENG : 0)) { ziel = h; break; } }
    if (!ziel) for (const h of l) if (h.w < h.n && (!ziel || h.w < ziel.w)) ziel = h; if (ziel) { w.haus = ziel.b.id; ziel.w++; }
  }
  // Wer erwachsen ist und eng wohnt, zieht ins leere Haus nebenan
  if (sim.takt % 30 === 0) for (const l of je.values()) { const leer = l.find((h) => !h.w); if (!leer) continue; const voll = l.reduce((a, h) => (h.w > a.w ? h : a)); if (voll.w < 3) continue; let w = null; for (const q of sim.wesen) if (q.haus === voll.b.id && !q.tot && q.alter > 200 && q.alter < 600) { w = q; break; } if (w) { const p = w.liebe > 0 ? sim.wesen.find((q) => q.id === w.liebe && q.haus === voll.b.id) : null, mit = [w, ...(p ? [p] : []), ...kinderVon(sim, p ? [w, p] : [w], voll.b.id)]; for (const q of mit) q.haus = leer.b.id; } }
  // Verheiratete gehören unter ein Dach, auch in alten Ständen, nach einem Brand oder einem Umzug
  if (sim.takt % 30 === 0) vereineHaushalte(sim, v);
}

// ---------- Haushalte ----------
const ENG = 3, minder = (w) => w.alter < 200;      // Für die eigenen Kinder wird zusammengerückt: bis zu drei mehr, als das Haus Plätze hat
const istKind = (k, w) => k.mutter === w.id || !!k.band && (k.band[0] === w.id || k.band[1] === w.id);
function kinderVon(sim, eltern, haus = -1) { const a = []; for (const l of [sim.wesen, sim.geboren]) for (const k of l) if (k.volk >= 0 && !k.tot && minder(k) && !eltern.includes(k) && (haus < 0 || k.haus === haus) && eltern.some((w) => istKind(k, w))) a.push(k); return a; }
// Wer wohnt wo? id des Hauses: { b, n: Plätze, l: [Bewohner] }
function belegung(sim, v) { const H = new Map(); for (const b of v.haeuser) { const n = bewohnbar(b); if (n) H.set(b.id, { b, n, l: [] }); } for (const l of [sim.wesen, sim.geboren]) for (const w of l) if (w.volk === v.id && !w.tot && w.haus) H.get(w.haus)?.l.push(w); return H; }
const verheiratet = (w) => w.liebe > 0 && eintrag(w, w.liebe)?.[2] === BAND_ART.BUND;
function vereineHaushalte(sim, v) {
  let H = null; for (const w of sim.wesen) { if (w.volk !== v.id || w.tot || !(w.liebe > 0) || !verheiratet(w)) continue; const o = findeWesen(sim, w.liebe); if (!o || o.volk === v.id && (o.id < w.id || w.haus && w.haus === o.haus)) continue; H ||= belegung(sim, v); ziehZusammen(sim, w, o, o.volk === v.id ? H : null); }
}
// Wohnt ohne Partner, Eltern und Kinder im Haus: Wer so lebt, kann das Bett tauschen
const ledig = (q, h) => !(q.liebe > 0 && h.l.some((p) => p.id === q.liebe)) && !(minder(q) && h.l.some((p) => istKind(q, p))) && !h.l.some((k) => minder(k) && istKind(k, q));
const ziehUm = (w, v, haus, ort, H) => { if (H && w.haus) { const a = H.get(w.haus); if (a) a.l = a.l.filter((q) => q !== w); } if (w.volk !== v.id) { w.volk = v.id; v.pop++; } if (w.heim !== ort) { w.tat = -1; w.pfad = undefined; } w.heim = ort; w.drin = 0; w.haus = haus ? haus.b.id : 0; haus?.l.push(w); };
// Zwei werden ein Haushalt: eine Person zieht samt Kindern zur anderen. Ist es dort zu eng, beide ins nächste freie Haus, und wenn es keins gibt, tauscht jemand ohne Familie den Platz.
// Liebende aus zwei Völkern finden sich bei einem davon ein. Nur wer ein Volk führt, bleibt, wo er gebraucht wird. true: wohnen jetzt zusammen
export function ziehZusammen(sim, a, b, H = null) {
  let va = sim.volk(a.volk), vb = sim.volk(b.volk); if (!va?.orte || !vb?.orte || a.linie === 1 || b.linie === 1) return false; if (va === vb && a.haus && a.haus === b.haus) { b.heim = a.heim; return true; }
  const fuehrt = (w) => w.char?.rolle === 'fuehrung'; if (va !== vb && fuehrt(a) && fuehrt(b)) return false;
  // Wer zieht um? Nicht, wer führt; sonst zu dem, der mehr Platz und mehr Kinder hat
  const Ha = H || belegung(sim, va), Hb = va === vb ? Ha : belegung(sim, vb), ha = Ha.get(a.haus), hb = Hb.get(b.haus), ka = kinderVon(sim, [a]).filter((k) => k.haus === a.haus || !k.haus), kb = kinderVon(sim, [b]).filter((k) => (k.haus === b.haus || !k.haus) && !ka.includes(k));
  const wert = (w, h, k) => (fuehrt(w) ? 100 : 0) + (w.char ? 2 : 0) + (h ? 3 + Math.min(4, h.n - h.l.length) : 0) + k.length; let nachB = wert(b, hb, kb) > wert(a, ha, ka);
  // Ein kleines Volk soll sich nicht leerheiraten: Im Zweifel zieht man ins kleinere, und unter zwanzig geht niemand mehr fort
  if (va !== vb && !fuehrt(a) && !fuehrt(b)) { if (Math.min(va.pop, vb.pop) < Math.max(va.pop, vb.pop) * 0.6) nachB = vb.pop < va.pop; if ((nachB ? va : vb).pop < 20) { if ((nachB ? vb : va).pop < 20) return false; nachB = !nachB; } }
  if (nachB) return zieheZu(sim, b, a, vb, va, Hb, Ha, hb, kb, ka); return zieheZu(sim, a, b, va, vb, Ha, Hb, ha, ka, kb);
}
function zieheZu(sim, wirt, gast, v, vg, H, Hg, haus, kw, kg) {
  const alle = [wirt, gast, ...kw, ...kg], mit = [gast, ...kg], passt = (h, n) => h && h.l.length + n <= h.n + Math.min(ENG, kg.length); let ziel = passt(haus, mit.length) ? haus : null, wer = mit;
  if (!ziel) { let bd = 1e9; for (const h of H.values()) { if (h === haus || !passt(h, alle.length)) continue; const d = (h.b.ort === wirt.heim ? 0 : 1e4) + (h.b.x - wirt.x) ** 2 + (h.b.z - wirt.z) ** 2; if (d < bd) { bd = d; ziel = h; } } if (ziel) wer = alle; }
  if (!ziel && haus) {      // Untermieter ohne Familie im Haus machen Platz und nehmen das Bett, das frei wird
    const frei = haus.l.filter((q) => !alle.includes(q) && ledig(q, haus)), raus = haus.l.length + mit.length - haus.n - Math.min(ENG, kg.length), alt = vg === v ? Hg.get(gast.haus) : null;
    if (frei.length >= raus) { for (const q of frei.slice(0, raus)) ziehUm(q, v, alt && alt !== haus && alt.b.ort === q.heim ? alt : null, q.heim, H); ziel = haus; }
  }
  if (!ziel) { if (vg === v && gast.heim !== wirt.heim) for (const q of mit) ziehUm(q, v, null, wirt.heim, H); return false; }      // wenigstens in denselben Ort
  for (const q of wer) if (q.haus !== ziel.b.id || q.volk !== v.id) { if (q.volk !== v.id && q.band) q.band[11] = 0; ziehUm(q, v, ziel, ziel.b.ort, q.volk === v.id ? H : Hg); } return true;
}
// Nach der Trennung zieht aus, wer weniger Kinder im Haus hat. Die Kinder bleiben, wo sie wohnen
export function ziehAuseinander(sim, a, b) {
  if (!a.haus || a.haus !== b.haus) return; const v = sim.volk(a.volk); if (!v?.orte) return; const zahl = (w) => kinderVon(sim, [w], w.haus).length, g = zahl(a) < zahl(b) || zahl(a) === zahl(b) && a.id > b.id ? a : b, H = belegung(sim, v); let ziel = null;
  for (const h of H.values()) if (h.b.id !== g.haus && h.b.ort === g.heim && h.l.length < h.n && (!ziel || h.l.length < ziel.l.length)) ziel = h; if (ziel) return ziehUm(g, v, ziel, g.heim, H); const alt = H.get(g.haus);
  // Alles belegt: Jemand ohne Anhang tauscht das Bett. Findet sich niemand, geht es in den Nachbarort oder erst einmal ans Feuer
  for (const h of H.values()) if (h.b.id !== g.haus && h.b.ort === g.heim) { const q = h.l.find((q) => ledig(q, h)); if (q) { ziehUm(g, v, null, g.heim, H); ziehUm(q, v, alt, q.heim, H); return ziehUm(g, v, h, g.heim, H); } }
  for (const h of H.values()) if (h.b.id !== g.haus && h.l.length < h.n) return ziehUm(g, v, h, h.b.ort, H); ziehUm(g, v, null, g.heim, H);
}
// Wohnhaus eines Menschen oder null, wenn er keins hat oder es nicht mehr steht
export function hausVon(sim, w) { if (!w.haus) return null; const v = sim.volk(w.volk); if (v) for (const b of v.haeuser) if (b.id === w.haus) return b.ruine ? null : b; return null; }
// Nächstes fertiges Gebäude eines Typs im eigenen Ort, mit fern: true sonst im ganzen Volk. null, wenn es keines gibt
export function naechsterBau(sim, w, typ, fern = false) {
  const v = sim.volk(w.volk); if (!v) return null; let best = null, bd = 1e9, weit = null, wd = 1e9; for (const b of v.haeuser) { if (b.typ !== typ || b.bau < 1 || b.ruine) continue; const d = (b.x - w.x) ** 2 + (b.z - w.z) ** 2; if (b.ort === w.heim) { if (d < bd) { bd = d; best = b; } } else if (d < wd) { wd = d; weit = b; } }
  return best || (fern ? weit : null);
}
const WORT = [null, null, ['ist jetzt ein richtiges Dorf. Es gibt einen Dorftratsch und jemanden, der ihn leugnet.', 'nennt sich jetzt Dorf. Der erste Nachbarschaftsstreit ist auch schon da.'], ['ist zur Kleinstadt geworden. Man grüßt sich noch, aber nicht mehr alle.', 'ist jetzt eine Kleinstadt. Früher kannte man hier jede Ziege beim Namen.'], ['ist jetzt eine Stadt. Die Mieten haben es als Erste gemerkt.', 'darf sich Stadt nennen. Der Dorftrottel wurde befördert.'], ['ist zur Großstadt geworden. Niemand hat mehr Zeit, alle erzählen davon.', 'ist jetzt eine Großstadt. Wer da ist, will weg. Wer weg ist, will zurück.']];
function bestimmeRang(sim, v, o, still = false) {
  const p = o.zahl + o.bauten * 0.8, st = v.stufe || 0; let r = o.rang; while (r < 5 && p >= RANG_AB[r + 1] && (r < 2 || st >= r - 1)) r++; while (r > 0 && p < RANG_AB[r] * 0.8) r--; if (r === o.rang) return;
  if (r > o.rang && r > (o.besterRang || 1)) { o.besterRang = r; if (WORT[r] && !still) sim.schreibe(`${o.name} ${sim.z.wahl(WORT[r])}`, 'volk'); } o.rang = r; hoehen(v, o); sim.gebaeudeVersion++;
}
function wirkungen(sim, v) {
  const b = v.bauten, n = (t, max) => Math.min(b[t] || 0, max);
  v.stimmung = klemme(v.stimmung + Math.min(0.0011, n('markt', 3) * 0.00022 + n('arena', 2) * 0.00028 + n('park', 4) * 0.00012)); v.glaube = klemme(v.glaube + n('denkmal', 3) * 0.00012 * (1 - v.glaube)); if (b.rathaus) v.rueckhalt = klemme((v.rueckhalt ?? 0.6) + 0.0003 * n('rathaus', 2));
  if (v.imKrieg) v.muedigkeit += 0.003 * Math.min(3, v.orte.length - 1);      // Wer viele Orte hat, hat mehr zu verlieren und wird des Kriegs früher müde
  // Vom Turm aus sieht man Raubtiere und Feinde kommen
  if (b.turm && sim.takt % 20 === 0) for (const t of v.haeuser) if (t.typ === 'turm' && t.bau >= 1) sim.nachbarn(t.x, t.z, (w) => {
    if (w.tot || (w.x - t.x) ** 2 + (w.z - t.z) ** 2 > 90) return;
    if (w.volk < 0) { if (w.art && ARTEN[w.art]?.jagt && !w.schreck) w.schreck = { x: t.x, z: t.z, gut: -1, ab: sim.takt, rest: 22 }; }
    else if (v.krieg[w.volk] && w.volk !== v.id && !w.re && sim.z.chance(0.1)) w.re = { art: 'flucht', x: t.x, z: t.z, ab: sim.takt + 1, rest: 18, text: 'Die sehen uns! Zurück!' };
  }, 10);
}
// Bautempo und Ernte: kleine Vorteile, die sich nicht endlos stapeln
export const bautempo = (v) => 1 + Math.min(v.bauten?.werkstatt || 0, 3) * 0.07 + (v.bauten?.kraftwerk ? 0.06 : 0);
// Ein Acker trägt nur, wenn ihn jemand bestellt: Auf sechs Menschen kommt höchstens einer
export const feldertrag = (v, felder) => { const n = Math.min(felder, 1 + v.pop / 6); return (Math.min(n, 9) + Math.max(0, n - 9) * 0.35) * (1 + Math.min(v.bauten?.muehle || 0, 3) * 0.05); };

// Die Erde bewegt sich: Was im Krater, im Meer oder im Hangrutsch liegt, ist keine Straße und keine Mauer mehr
function pruefeNarben(sim, v) {
  const n = sim.welt.krater.length; if (v.narben === undefined) v.narben = n; if (v.narben === n) return; v.narben = n; const w = sim.welt, kaputt = new Set(), ok = (p) => w.h(p[0], p[1]) > 0.3 && w.neigung(p[0], p[1]) < 1.6, heil = (s) => s.art === 'bruecke' || ok(s.a) && ok(s.b);
  for (const s of v.wege) if (s.zu && !heil(s)) kaputt.add(s.zu.join()); v.wege = v.wege.filter((s) => heil(s) && !(s.zu && kaputt.has(s.zu.join()))); v.mauern = v.mauern.filter((m) => m.punkte.every(ok));
  for (const o of v.orte) { o.voll = 0; o.ohneWeg = 0; if (!o.ruine && w.h(o.x, o.z) < 0.7) versetze(sim, v, o, bauplatz(sim, o.x, o.z, 4, 30, 3)); } v.haeuser = v.haeuser.filter((b) => b.typ === 'hafen' || b.typ === 'feuer' || w.h(b.x, b.z) > 0.4); sim.gebaeudeVersion++;
}
// Steigt das Meer auf Dauer (nicht bei einer Flut), werden die untersten Häuser nach und nach aufgegeben. Neu gebaut wird weiter oben.
function ueberflutet(sim, v) {
  const pegel = sim.erwaermung * 1.7 + 0.06, w = sim.welt; if (pegel < 0.2) return; const nass = (x, z) => w.h(x, z) < pegel; let n = 0, was = null;
  for (const o of v.orte) if (!o.ruine && nass(o.x, o.z)) versetze(sim, v, o, bauplatz(sim, o.x, o.z, 3, 34, 3));
  v.haeuser = v.haeuser.filter((b) => { if (b.typ === 'hafen' || !nass(b.x, b.z)) return true; if (b.typ === 'feuer') return false; if (n > 3) return true; n++; if (!ACKER.has(b.typ)) was ||= b; return false; });
  const wege = v.wege.length + v.mauern.length; v.wege = trocken(sim, v.wege); v.mauern = v.mauern.filter((m) => !m.punkte.some((p) => nass(...p)));
  if (n || v.wege.length + v.mauern.length !== wege) sim.gebaeudeVersion++;
  if (was && !(v.nassAb > sim.takt)) { v.nassAb = sim.takt + 2500; const o = ortVon(v, was.ort); sim.schreibe(`Das Meer zieht ${o ? `in ${o.name}` : `bei den ${v.name}`} ein und zahlt keine Miete. Die untersten Häuser werden aufgegeben und weiter oben neu gebaut.`, 'zorn'); }
}
// In alten Ständen bekommt jedes Volk seine Orte erst, wenn es an der Reihe ist
// Nach Krater und Flut: Landstraßen mit einer Lücke werden ganz aufgegeben und neu gebaut (netze), lose Reste überwuchert
function raeumeWege(sim, v) {
  const l = new Map(), weg = new Set(); for (const s of v.wege) if (s.zu) { const k = s.zu.join(), e = l.get(k); if (e && Math.hypot(e.b[0] - s.a[0], e.b[1] - s.a[1]) > 1) weg.add(k); l.set(k, s); }
  const fort = loseWege(sim.voelker.flatMap((q) => (q.wege || []).filter((s) => !s.zu || !weg.has(s.zu.join()))), sim.voelker.flatMap((q) => [...(q.orte || []).map((o) => [o.x, o.z, 9]), ...q.haeuser.map((b) => [b.x, b.z, 3.4])])), n = v.wege.length;
  v.wege = v.wege.filter((s) => !fort.has(s) && !(s.zu && weg.has(s.zu.join()))); if (v.wege.length !== n) { for (const o of v.orte) o.ohneWeg = 0; stelleTore(sim); sim.gebaeudeVersion++; }
}
function versetze(sim, v, o, p) { if (!p) return; let da = false; v.haeuser = v.haeuser.filter((b) => { if (b.typ !== 'feuer' || b.ort !== o.id) return true; if (da) return false; da = true; b.x = p.x; b.z = p.z; return true; });      // Zusammengewachsene Orte haben zwei Feuerstellen, mit umgezogen wird eine
  o.x = p.x; o.z = p.z; if (v.orte[0] === o) { v.x = p.x; v.z = p.z; } sim.gebaeudeVersion++; }
// Ein Meteorit hat das Land umgepflügt: Orte, deren Mitte im Krater liegt, suchen sich einen neuen Platz
export function nachEinschlag(sim, x, z, r) {
  for (const v of sim.voelker) {
    if (!v.orte) ergaenzeOrte(sim, v); v.wege = v.wege.filter((s) => Math.hypot(s.a[0] - x, s.a[1] - z) > r && Math.hypot(s.b[0] - x, s.b[1] - z) > r); v.narben = -1;
    for (const o of v.orte) if (Math.hypot(o.x - x, o.z - z) <= r) for (let d = r + 2; d < r + 56; d += 5) { const a = sim.z.bereich(0, 6.283), px = r2(x + Math.cos(a) * d), pz = r2(z + Math.sin(a) * d), h = sim.welt.h(px, pz); if (h < 1 || h > 10 || !sim.welt.drin(px, pz) || v.orte.some((q) => q !== o && Math.hypot(q.x - px, q.z - pz) < 12) || !new Raster(sim).frei(px, pz, 1)) continue; versetze(sim, v, o, { x: px, z: pz }); o.r = 7; o.muster = null; break; }
  }
}

// Wo Straßen dazukommen oder verschwinden, wandern die Tore mit
function stelleTore(sim) { const wege = sim.voelker.flatMap((q) => q.wege || []); for (const q of sim.voelker) for (let i = 0; i < (q.mauern?.length || 0); i++) { const m = q.mauern[i], n = setzeTore(m, wege); if (n.punkte.length === m.punkte.length && n.tore.join() === m.tore.join() && n.punkte.every((p, k) => p[0] === m.punkte[k][0] && p[1] === m.punkte[k][1])) continue; q.mauern[i] = n; sim.gebaeudeVersion++; } }
function mauern(sim, v, o) {
  const st = v.stufe || 0, ringe = v.mauern.filter((m) => m.ort === o.id), steckt = ringe.some((m) => sim.voelker.some((q) => q.haeuser.some((b) => durchMauer(m, b)))), reisse = () => { v.mauern = v.mauern.filter((m) => m.ort !== o.id); sim.gebaeudeVersion++; };
  if (st === 2 || st === 3) {
    const lust = { handel: 0.75, berg: 0.85, ufer: 0.5, acker: 0.45, wald: 0.4, heilig: 0.35 }[o.art] + (v.imKrieg ? 0.4 : 0) + (st === 3 ? 0.2 : 0); if (!steckt && (o.rang < 2 || streu(o.id, 61) > lust || o.mauerAb > sim.takt)) return; const haeuser = v.haeuser.filter((b) => b.ort === o.id && imOrt(b));
    // Erst wenn viele vor den Toren wohnen, lohnt sich ein neuer Ring. Er ersetzt alle alten, auch die von Orten, die hier aufgegangen sind
    if (ringe.length && !steckt && haeuser.filter((b) => !ringe.some((m) => innen(m, b.x, b.z))).length < Math.max(6, o.bauten * 0.35)) { for (const m of ringe) if (m.stufe !== st) { m.stufe = st; sim.gebaeudeVersion++; } return; }
    o.mauerAb = sim.takt + 700; const neu = zieheMauer(sim.welt, o, haeuser, v, new Raster(sim), st); if (!neu) { o.mauerAb = sim.takt + 2500; if (steckt) reisse(); return; } reisse();
    if (neu.weg.length) v.haeuser = v.haeuser.filter((b) => !neu.weg.includes(b)); v.mauern.push(neu.ring);
    if (!v.erst_mauer) { v.erst_mauer = true; sim.schreibe(`${o.name} umgibt sich mit einer Mauer. Drinnen fühlt man sich sicher, draußen steht das Vieh und guckt.`, 'volk'); }
  } else if (steckt) reisse();      // alte Spielstände: lieber keine Mauer als eine durch die Schule
  else if (st > 3) for (const m of ringe) {
    // Die neue Zeit braucht Platz: Stück für Stück wird abgetragen. luecken: Kanten punkte[i] bis punkte[i + 1], die schon fehlen. Manche Orte behalten einen Rest
    m.luecken ||= []; m.seit ??= sim.takt; if (sim.takt - m.seit < 250) continue; m.seit = sim.takt; const n = m.punkte.length, ab = Math.floor(streu(o.id, m.luecken.length, 63) * n);
    if (m.luecken.length >= n * (st > 4 ? 0.65 : 0.4)) { if (st > 4 && streu(o.id, 62) < 0.5) { v.mauern = v.mauern.filter((q) => q !== m); sim.gebaeudeVersion++; } continue; } for (let k = 0; k < 3; k++) if (!m.luecken.includes((ab + k) % n)) m.luecken.push((ab + k) % n); sim.gebaeudeVersion++;
  }
}

// Alle 10 Takte je Volk. n: Bedürfnisse des Volks
export function lebeSiedlung(sim, v, n) {
  if (!v.orte?.length) ergaenzeOrte(sim, v); const z = sim.z, st = v.stufe || 0, t = sim.takt / 10 + v.id * 3 | 0; pruefeNarben(sim, v); if (t % 5 === 3) ueberflutet(sim, v); zaehleOrte(sim, v); for (const o of v.orte) if (!o.ruine) bestimmeRang(sim, v, o); wirkungen(sim, v);
  // Leere Häuser allein machen keine Kinder: Ein Volk wächst nur so schnell, wie es sich einrichtet und satt wird. Sonst frisst es sich in die Hungersnot
  v.betten = Math.max(v.betten ?? v.pop + 4, v.pop); if (v.betten - v.pop < 5 && n.essen < 0.75) v.betten += PLAETZE[st] * 0.085 * (0.8 + v.orte.length * 0.2);
  // Wo niemand mehr wohnt oder nach einer Katastrophe nichts mehr steht, bleibt eine Ruine
  for (const o of [...v.orte]) {
    if (o.ruine) { if (sim.takt - o.verlassen < 600 || !z.chance(0.05)) continue; const l = v.haeuser.filter((b) => b.ort === o.id); if (l.length) v.haeuser.splice(v.haeuser.indexOf(z.wahl(l)), 1); else { v.orte = v.orte.filter((q) => q !== o); v.wege = v.wege.filter((s) => s.ort !== o.id); } sim.gebaeudeVersion++; continue; }
    if (v.orte.length < 2) break; o.leer = o.zahl < 3 ? (o.leer || 0) + 10 : 0; const truemmer = o.hoechst >= 7 && o.bauten <= o.hoechst * 0.22;
    if (o.leer > 260 || truemmer && o.zahl < 12 && z.chance(0.03)) { if (verlasse(sim, v, o, truemmer ? 'Von den Häusern steht kaum noch eins.' : '')) return; } else if (truemmer && o.zahl >= 12) o.hoechst = o.bauten * 2;
  }
  // Umzug: Junge Leute zieht es aus der vollen Stadt in den kleinen Ort, in dem noch ein Bett frei ist
  if (v.orte.length > 1 && z.chance(0.2)) {
    const l = belebt(v), nach = l.filter((o) => o.raum > o.zahl && o.zahl < 26).sort((a, b) => a.zahl - b.zahl)[0], von = l.reduce((a, b) => (b.zahl > a.zahl ? b : a));
    if (nach && von.zahl > 18 && von.zahl > nach.zahl * 1.5) { const j = sim.wesen.filter((w) => w.volk === v.id && w.heim === von.id && !w.char && !w.tot && w.alter > 200 && w.alter < 420); if (j.length) haushalt(sim, z.wahl(j), v).forEach((w) => { w.heim = nach.id; w.haus = 0; w.tat = -1; w.pfad = undefined; }); }
  }
  if (t % 3 === 0) auszug(sim, v, n);
  if (t % 5 === 1 && (st >= 1 && wachseZusammen(sim, v) || nachbarvolk(sim, v))) return;
  if (t % 10 === 2) netze(sim, v); { const o = v.orte.find((q) => q.nach && !q.ruine); if (o) legeNach(sim, v, o); }
  if (t % 60 === 18) for (const o of v.orte) if (o.nach === undefined && !o.ruine) { const n = v.haeuser.reduce((a, b) => a + (b.ort === o.id), 0); if (n >= 12 && v.wege.reduce((a, s) => a + (s.ort === o.id), 0) < n * 0.12) o.nach = []; }
  if (t % 10 === 4) { for (const o of v.orte) if (!o.ruine) mauern(sim, v, o); stelleTore(sim); }
  // Straßen werden mit der Zeit besser: ein Ort nach dem anderen zieht nach
  if (t % 10 === 6) { const o = v.orte.find((q) => !q.ruine && q.stufe !== st); if (o) { o.stufe = st; for (const s of v.wege) if (s.ort === o.id || s.zu?.includes(o.id)) s.stufe = Math.max(s.stufe, wegStufe(st, s.art)); sim.gebaeudeVersion++; } }
  if (t % 60 === 48) raeumeWege(sim, v);
  if (t % 20 === 8) handelsweg(sim, v);
  if (t % 20 === 18) v.wege = v.wege.filter((s) => !s.zu || s.zu.every((i) => sim.voelker.some((q) => { const o = ortVon(q, i); return o && !o.ruine; })));
  // Sehr selten: Ein großer, ferner Ort fühlt sich nicht mehr vertreten
  if (v.orte.length > 2 && st >= 1 && sim.voelker.length < 5 && v.rueckhalt < 0.4 && v.stimmung < 0.42 && !v.imKrieg && z.chance(0.012)) { const o = belebt(v).slice(1).filter((q) => q.zahl >= 12 && abst(q, v) > 28).sort((a, b) => abst(b, v) - abst(a, v))[0]; if (o) spalteAb(sim, v, o, sim.wesen.find((q) => q.volk === v.id && q.heim === o.id && q.char && q.char.rolle !== 'fuehrung' && !q.tot)); }
  // Ohne Straßen und Schrift verliert man sich aus den Augen: Ein großes frühes Volk zerfällt in Stämme, und jeder ferne Ort spricht bald seine eigene Sprache
  if (sim.ort === null && st <= 3 && v.pop > 60 && v.orte.length > 1 && sim.voelker.length < 4 && !v.imKrieg && streu(v.id, sim.takt, 77) < [0.03, 0.03, 0.012, 0.006][st]) { const o = belebt(v).filter((q) => q !== v.orte[0] && q.zahl >= 12 && q.zahl < v.pop * 0.6 && abst(q, v) > 24 && sim.takt - q.von > 250).sort((a, b) => abst(b, v) - abst(a, v))[0]; if (o) spalteAb(sim, v, o, null, true); }
  if (v.fest && sim.takt > v.fest.bis) v.fest = null;
}
// Befreundete Völker mit Rad und Wagen legen eine Straße zueinander an
function handelsweg(sim, v) {
  if (!kann(v, 'Rad')) return;
  for (const o of sim.voelker) {
    if (o.id <= v.id || !o.orte || !kann(o, 'Rad') || (v.beziehung[o.id] ?? 0) < 0.12 || (v.handelAb ||= {})[o.id] > sim.takt || v.wege.some((s) => s.zu && (ortVon(o, s.zu[0]) || ortVon(o, s.zu[1])))) continue;
    let best = null, bd = 48; for (const a of belebt(v)) for (const b of belebt(o)) { const d = abst(a, b); if (d < bd) { bd = d; best = [a, b]; } } if (!best) continue; v.handelAb[o.id] = sim.takt + 3000; if (verbinde(sim, v, best[0], o, best[1])) return;
  }
}

// ---------- Altäre ----------
// Der Hauptaltar steht beim höchsten Tempel des Hauptorts. Wer weiter weg wohnt, betet daheim
export function stelleAltaere(v) {
  const l = belebt(v), tempel = v.haeuser.filter((h) => h.typ === 'tempel' && h.bau >= 1).sort((a, b) => b.stufe - a.stufe), bei = (o) => { const t = tempel.find((h) => h.ort === o.id) || v.haeuser.find((h) => h.ort === o.id && h.typ === 'denkmal' && h.bau >= 1); return t ? { x: t.x, z: t.z, r: t.typ === 'tempel' ? 3.5 : 2, ort: o.id } : { x: o.x, z: o.z, r: 2, ort: o.id }; };
  v.altaere = l.map(bei); if (tempel.length && !tempel.some((h) => h.ort === l[0].id)) { const i = v.altaere.findIndex((a) => a.ort === tempel[0].ort); if (i > 0 && abst(v.altaere[i], l[0]) < 22) v.altaere.unshift(v.altaere.splice(i, 1)[0]); }
  v.altar = v.altaere[0]; for (const h of v.haeuser) if (h.bau >= 1 && !h.ruine && BETPLATZ.has(h.typ) && !v.altaere.some((a) => abst(a, h) < 6)) v.altaere.push({ x: h.x, z: h.z, r: Math.max(2, PLATZ[h.typ] + 0.7), ort: h.ort, platz: 1 });
}
// Ein Volk wohnt über mehrere Tagesmärsche verstreut. Wem der Altar zu weit weg ist, der betet mit den Nachbarn am nächsten Heiligtum oder Platz: Zu einem Altar geht man bis zu ZUM_ALTAR weiter als zum Brunnen um die Ecke.
// Gewählt wird nach dem Standort. Auf dem Weg dorthin bleibt die Wahl dieselbe: Kein anderer Platz kommt schneller näher als der, auf den man zugeht
const BETPLATZ = new Set(['tempel', 'denkmal', 'feuer', 'markt', 'brunnen', 'park']), ZUM_ALTAR = 6;
export function altarFuer(v, w) {
  const l = v.altaere; let a = v.altar, m = Infinity; if (l) for (const q of l) { const d = Math.sqrt((q.x - w.x) ** 2 + (q.z - w.z) ** 2) + (q.platz ? ZUM_ALTAR : 0); if (d < m) { m = d; a = q; } } return a;
}

// ---------- Fertige Orte (Schauplätze auf den Kontinenten) ----------
// Legt Tochterorte an, verteilt die Leute und baut, bis alles so aussieht, als stünde es schon immer
export function errichte(sim, v, leute, viele) {
  const z = sim.z, st = v.stufe || 0, lust = { ufer: 0.9, acker: 1, berg: 0.8, wald: 0.8, handel: 0.8, heilig: 0.7 };
  for (let i = 1; i < viele; i++) { const p = standort(sim, v.orte[z.ganz(v.orte.length)], lust, v); if (!p) break; lust[p.art] *= 0.6; const o = neuerOrt(sim, v, p.x, p.z, p.art, ortsname(sim, p.art, null)); if (st < 4) feuer(sim, v, o); }
  const anteil = v.orte.map((_, i) => (i ? 0.55 + z.zahl() * 0.5 : 1.7)), summe = anteil.reduce((a, b) => a + b, 0);
  for (const w of leute) { let u = z.zahl() * summe, i = 0; while (i < anteil.length - 1 && (u -= anteil[i]) > 0) i++; const o = v.orte[i]; w.heim = o.id; if (!i) continue; w.x = o.x + z.bereich(-5, 5); w.z = o.z + z.bereich(-5, 5); if (sim.welt.h(w.x, w.z) < 0.4) { w.x = o.x; w.z = o.z; } w.px = w.x; w.pz = w.z; }
  // Der Kern stammt aus einer früheren Zeit, gebaut wurde seitdem immer weiter
  for (const [i, o] of v.orte.entries()) { v.stufe = Math.min(st, 1 + z.ganz(i ? 5 : 3)); o.r = 10; erweitere(sim, v, o, new Raster(sim)); } v.stufe = st; for (const s of v.wege) s.stufe = wegStufe(st, s.art);
  for (let m = 0, neu = 1; m < 90 && neu; m++) { neu = 0; zaehleOrte(sim, v); v.raum = wohnraum(v); for (const o of v.orte) { bestimmeRang(sim, v, o, true); const b = planeOrt(sim, v, o, true); if (!b) continue; neu++; b.bau = 1; if (b.typ === 'haus' && st > 2 && z.chance(0.45)) b.stufe = Math.max(Math.min(3, st - 1), st - 1 - z.ganz(2)); } }
  for (let i = 1; i < v.orte.length; i++) netze(sim, v);
  // Wer alt genug ist, hat noch eine Stadtmauer oder einen Rest davon
  for (const o of v.orte) { if (st > 3 && streu(o.id, 62) < 0.5) continue; v.stufe = st > 3 ? 3 : st; mauern(sim, v, o); v.stufe = st; const m = v.mauern.find((q) => q.ort === o.id); if (m && st > 3) { const n = m.punkte.length, ab = z.ganz(n); m.luecken = Array.from({ length: Math.floor(n * 0.45) }, (_, k) => (ab + k) % n); } }
  zaehleOrte(sim, v); v.raum = wohnraum(v); v.erst_mauer = true; v.erstBau = Object.keys(ERSTER);
}
