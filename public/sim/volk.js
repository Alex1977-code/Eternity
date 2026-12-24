// Menschen, Völker, Siedlungen und Technik.
import { klemme } from './zufall.js';
import { bereinigeName } from './grammatik.js';
import { denke, softmax, lerne, K_EIN, K_VERDECKT, K_AUS } from './gehirn.js';
import { G, neuesWesen, fluchtnetz, spiele } from './leben.js';
const einK = new Float32Array(K_EIN), verdK = new Float32Array(K_VERDECKT), ausK = new Float32Array(K_AUS), pK = new Float32Array(K_AUS);
const schaetze = (v, e) => { const q = v.wert ||= Array(K_EIN + 1).fill(0); let s = q[K_EIN]; for (let i = 0; i < K_EIN; i++) s += q[i] * e[i]; return s; };
import { beseele, begruende, rede } from './seele.js';
import { posse } from './humor.js';
import { bringeOpfer } from './opfer.js';
import { ernaehrung, liefere, bekommtEssen } from './nahrung.js';
import { politik, staat, systemnaehe, gesetz } from './politik.js';
import { ARTEN, riese, selten } from './saurier.js';
import { imBlick } from './blick.js';
import { lebeCharaktere, willenskraft } from './charakter.js';
import { sinne, lehre, frage, baueKoerper, bund } from './nachher.js';
import { I, geschick, lernkraft, werdePerson, erfahrenAlle } from './persoenlichkeit.js';
import { alltag, neigung, pausiert, raste, trefft, wecke, verbrauch, schlaeft, andachtszeit, unterbrich, tatDauer, geschafft, arbeitsort, fischt, beruf, zuSpaet, uferDaheim, KIND, LEBENSTEMPO } from './tagesablauf.js';
import { B, imGespraech, beziehungsNeigung, zielPerson, lohnZuschlag, arbeitsFaktor, elternpaar, wirdEltern, vorhabenVon, VORHABEN, stelleVor, verwandt, finde, ERWACHSEN } from './beziehungen.js';
import { wahrnehmungsNeigung } from './wahrnehmung.js';
import { AUFWAND, altarFuer, baustelle, bautempo, bauplatz, ersterOrt, ergaenzeOrte, fertig, gibHeim, heimat, lebeSiedlung, ortVon, plane, platzFuerVolk, naechsterBau, reiseweg, stelleAltaere, wohnraum } from './siedlung.js';
import { schritt, tritHeraus, vorbei, WEG, karte } from './wege.js';
import { gehtempo, eiltempo, renntempo, WEGDAUER, ERREICHBAR } from './tempo.js';
import { neigung as himmelsneigung, lohn as himmelslohn, gefuehrt } from './wille.js';
export { bauplatz, plane };
import { schliesseAn } from './siedlung.js';
// Ein Mensch schläft, isst und feiert: Für die sechs Taten bleibt gut die halbe Zeit. Dafür schafft er in dieser Zeit mehr.
// Ein fröhlicher Abend hebt die Laune eines Dorfs spürbar, die einer Stadt nur wenig
const teilhabe = (v) => Math.min(1, 60 / Math.max(1, v.pop));
const WERKTAG = 3.8;
// Doppelt so viele Köpfe denken nicht doppelt so schnell: Vieles wird zweimal erfunden
// Wer lange auf der Stelle tritt, wird erfinderisch: Nach zweieinhalb Tagen in derselben Zeit geht es zunehmend schneller voran
const KOEPFE = 265, denken = (sim, v) => Math.min(1, Math.pow(KOEPFE / Math.max(1, (sim.menschen + v.pop) / 2), 0.85)) * (1 + klemme((sim.takt - (v.stufeAb ??= sim.takt) - 1000) / 1600) * 2);
// Ohne Acker und Dach trägt die Insel noch keine volle Bevölkerung
const TRAGT = [0.38, 0.5, 0.66, 0.78, 0.9, 1, 1, 1], traegt = (sim) => sim.maxMenschen * (sim.ort === null ? TRAGT[sim.voelker.reduce((m, o) => Math.max(m, o.stufe || 0), 0)] : 1);
const zaehleTat = (v, a) => { v.taten[a]++; v.lauf ||= [1/6,1/6,1/6,1/6,1/6,1/6]; for (let i = 0; i < 6; i++) v.lauf[i] += ((i === a) - v.lauf[i]) * 0.01; };
const ziehe = (sim, p) => { let u = sim.z.zahl(), a = 0; while (a < 5 && (u -= p[a]) > 0) a++; return a; };

export const TATEN = ['Nahrung suchen', 'Bauen', 'Forschen', 'Beten', 'Gemeinschaft', 'Kämpfen und Jagen'];
export const STUFEN = ['Stamm', 'Dorf', 'Antike', 'Mittelalter', 'Industrie', 'Moderne', 'Raumfahrt', 'Hochzivilisation'];
export const STUFE_AB = [0, 120, 280, 700, 1200, 1800, 3000, 4600];
export const TECHNIK = [
  [12, 'Feuer', 'hütet zum ersten Mal ein Feuer'],
  [30, 'Steinwerkzeug', 'schlägt Klingen aus Stein'],
  [60, 'Sprache', 'gibt den Dingen Namen'],
  [120, 'Ackerbau', 'sät und erntet'],
  [190, 'Rad', 'erfindet das Rad'],
  [280, 'Schrift', 'schreibt seine Geschichte auf'],
  [380, 'Bronze', 'gießt Bronze'],
  [500, 'Seefahrt', 'sticht in See'],
  [700, 'Eisen und Mathematik', 'schmiedet Eisen und rechnet mit Sternen'],
  [950, 'Buchdruck', 'druckt die ersten Bücher'],
  [1200, 'Dampfmaschine', 'lässt Maschinen arbeiten'],
  [1500, 'Medizin', 'besiegt die ersten Krankheiten'],
  [1800, 'Elektrizität', 'erhellt die Nacht'],
  [2200, 'Luftfahrt', 'erhebt sich in die Luft'],
  [2600, 'Computer', 'baut denkende Maschinen'],
  [3000, 'Raumfahrt', 'verlässt die Erde'],
  [3700, 'Kernfusion', 'entzündet eine eigene Sonne'],
  [4600, 'Weltgemeinschaft', 'lebt ohne Not und ohne Krieg'],
];
const AB = Object.fromEntries(TECHNIK.map((t) => [t[1], t[0]]));
export const kann = (v, name) => v.wissen >= AB[name];

const SILBEN = ['a', 'ka', 'ri', 'mo', 'ten', 'su', 'lo', 'na', 'vi', 'sha', 'or', 'el', 'tu', 'mi', 'ra', 'be', 'jo', 'in', 'ha', 'ke'];
const VOLK_A = ['Ora', 'Tan', 'Mer', 'Kel', 'Is', 'Vau', 'Nor', 'Sul', 'Are', 'Lum'], VOLK_B = ['ni', 'dor', 'ani', 'esh', 'uri', 'ven', 'aki', 'ost'];
const FARBEN = [0.03, 0.55, 0.13, 0.82, 0.4];
export function personenName(r) {
  let n = r.wahl(SILBEN) + r.wahl(SILBEN); if (r.chance(0.4)) n += r.wahl(SILBEN);
  return bereinigeName(n[0].toUpperCase() + n.slice(1));
}

const ein = new Float32Array(K_EIN), verd = new Float32Array(K_VERDECKT), aus = new Float32Array(K_AUS), p = new Float32Array(K_AUS);

// ---------- Aufnahme in ein Volk ----------
export function werdeMensch(sim, w) {
  let best = null, bd = 1e9;
  for (const v of sim.voelker) for (const o of v.orte || [v]) { const d = Math.hypot(o.x - w.x, o.z - w.z); if (d < bd) { bd = d; best = v; } }
  if (best && (bd < 34 || sim.voelker.length >= 4)) return trittBei(sim, w, best);
  const ort = platzFuerVolk(sim, w.x, w.z, 3, 26);
  if (!ort) { if (best) trittBei(sim, w, best); return; }
  const v = gruendeVolk(sim, ort);
  sim.schreibe(`Das Volk der ${v.name} entzündet seine Feuerstelle.`, 'volk');
  sim.signal('gruendung', v.x, v.z);
  trittBei(sim, w, v);
}
export function neuesVolk(sim, x, z, name, farbe) { const ort = platzFuerVolk(sim, x, z, 0, 30); return ort && gruendeVolk(sim, ort, name, farbe); }
export function gruendeVolk(sim, ort, name = null, farbe) {
  const r = sim.z;
  if (!name) do name = bereinigeName(r.wahl(VOLK_A) + r.wahl(VOLK_B)); while (sim.voelker.some((v) => v.name === name));
  const id = sim.naechstesVolk++;
  const v = {
    id, name, farbe: farbe ?? FARBEN[id % FARBEN.length], x: ort.x, z: ort.z, nahrung: 8, wissen: 0, glaube: 0.25, stimmung: 0.6,
    haeuser: [], techniken: 0, krieg: {}, beziehung: {}, pop: 1, raum: 0, taten: [1, 1, 1, 1, 1, 1], muedigkeit: 0,
  };
  ersterOrt(sim, v);
  for (const o of sim.voelker) { o.beziehung[id] = v.beziehung[o.id] = r.bereich(-0.1, 0.35); }
  sim.voelker.push(v);
  sim.gebaeudeVersion++;
  return v;
}
export function trittBei(sim, w, v, eltern, partner) {
  w.volk = v.id; w.name = w.name || personenName(sim.z); w.tat = -1; w.rest = 0; w.drin = 0; v.pop++; gibHeim(v, w, eltern);
  if (!w.talent) { beseele(sim, w, eltern, partner); werdePerson(sim, w, eltern || null, partner || eltern || null); w.ich[I.TUT] = 0; }
  stelleVor(w); if (eltern && w.linie !== 1 && finde(sim, eltern.id) === eltern) wirdEltern(sim, w, eltern, partner);      // In ferne Länder wandern nur die Ahnen aus, nicht die Familie
  w.maxAlter = Math.max(w.maxAlter, sim.z.bereich(800, 1250));
}

// ---------- Ein Mensch ----------
function beduerfnisse(sim, v) {
  const essen = klemme(1 - v.nahrung / (v.pop * 1.2 + 4));
  const haus = klemme((v.pop + 3 - v.raum) / (v.pop * 0.35 + 3));
  return { essen, haus };
}
function waehle(sim, w, v) {
  const n = beduerfnisse(sim, v), b = sim.befehlFuer(w, v);
  ein[0] = 1 - w.e; ein[1] = n.essen; ein[2] = n.haus; ein[3] = w.glaube * 2 - 1; ein[4] = v.stimmung * 2 - 1;
  ein[5] = v.imKrieg ? 1 : 0;
  for (let i = 0; i < 6; i++) ein[6 + i] = b.tat === i ? b.kraft : 0;
  ein[12] = w.angst; ein[13] = Math.min(1, w.alter / 900);
  for (let i = 0; i < 6; i++) ein[14 + i] = w.koennen[i];
  const geist = sim.haupt.geist; w.rat = false; if (geist) w.mein = sinne(v, ein);
  if (geist && w.linie === 1) { if (pausiert(sim, w, v, null)) return; const m = frage(sim, v, ein); m[3] = 0; { let s = 0; for (const x of m) s += x; for (let i = 0; i < 6; i++) m[i] /= s; } const a = ziehe(sim, m); w.tat = a; w.p = Float32Array.from(m); w.ein = w.verd = null; w.grund = 'geist'; w.eng = false; w.not = false; zaehleTat(v, a); return zielFuer(sim, w, v, a); }
  denke(w.kultur, ein, verd, aus);
  const zusatz = { stimme: [0, 0, 0, 0, 0, 0], not: [0, 0, 0, 0, 0, 0], wesen: [0, 0, 0, 0, 0, 0] };
  // Wesensart, Beruf und Tageszeit neigen das Netz. Charaktere haben dazu ein Lebensziel.
  const knapp = Math.max(0, n.essen - 0.4) / 0.6; if (w.char) willenskraft(w, v, zusatz.wesen); const ruf = b.tat >= 0 ? Math.max(0, b.kraft) * w.glaube : 0; neigung(sim, w, zusatz.wesen, v, knapp, ruf); beziehungsNeigung(sim, w, zusatz.wesen, sim.uhr); wahrnehmungsNeigung(sim, w, zusatz.wesen); for (let i = 0; i < 6; i++) aus[i] += zusatz.wesen[i];
  // Wer glaubt, hört hin. Wer nicht glaubt, entscheidet selbst.
  if (b.tat >= 0) aus[b.tat] += zusatz.stimme[b.tat] = b.kraft * (0.4 + w.glaube * 2.8);
  // Gebote, Träume und andere Taten des göttlichen Willens
  { const n_ = himmelsneigung(sim, w, v); if (n_) for (let i = 0; i < 6; i++) { aus[i] += n_[i]; zusatz.wesen[i] += n_[i]; } }
  // Wen Gott angesprochen hat, der geht unter die Leute und erzählt davon
  if (w.verkuendet > 0) { w.verkuendet--; aus[4] += 3.2; }
  if (n.essen > 0.75) { softmax(aus, pK); w.reflN += (klemme(1.15 - pK[0] * 2) - w.reflN) * 0.12; }
  if (n.essen > 0.75) aus[0] += zusatz.not[0] = 2.2 * w.reflN;             // Hunger überstimmt alles andere
  if (w.alter < KIND) aus[5] = -99;      // Kinder jagen und kämpfen nie, auch nicht auf Gottes Wort
  // Schlaf, Essen und Muße treten gegen die sechs Taten an
  if (pausiert(sim, w, v, aus, knapp, ruf)) return ueberLand(v, w);
  softmax(aus, p);
  let u = sim.z.zahl(), a = 0;
  while (a < 5 && (u -= p[a]) > 0) a++;
  if (geist?.wach && kann(v, 'Computer') && sim.haupt.takt >= sim.haupt.netzAusBis && sim.z.chance((w.bund ?? 0.03) + 0.06)) { a = ziehe(sim, frage(sim, v, ein)); w.rat = true; if (a === 5 && w.alter < KIND) a = 4; }
  w.tat = a;
  w.ein = Float32Array.from(ein); w.verd = Float32Array.from(verd); w.p = Float32Array.from(p);
  w.grund = w.rat ? 'maschine' : begruende(w, ein, a, p, zusatz); w.eng = sim.enge > 1; w.not = !!v.hungersnot;
  zaehleTat(v, a);
  if (n.essen > 0.6 && a === 0) { softmax(denke(w.kultur, ein, verd, ausK), pK); lerne(w.kultur, ein, verd, pK, 0, 0.6 * n.essen * Math.max(0.2, w.reflN), 0.3); }
  zielFuer(sim, w, v, a); tatDauer(sim, w, v, a);
}
const besuchVon = (sim, w) => zielPerson(sim, w, 4);
function zielFuer(sim, w, v, a) {
  const r = sim.z, welt = sim.welt, o = heimat(v, w); let zu = null; w.pfad = undefined;
  // Wer geht, bleibt in seinem Viertel: Gesammelt, gebaut und gelernt wird rund ums eigene Haus, nicht irgendwo im Ort
  const eigen = w.haus && karte(sim).haus.get(w.haus), daheim = eigen && !eigen.ruine ? eigen : o;
  // In einer großen Stadt ist die Ortsmitte zu weit: Dann trifft man sich im eigenen Viertel, und Schule oder Tempel am anderen Ende der Stadt sind nicht die eigenen
  const viertel = (daheim.x - o.x) ** 2 + (daheim.z - o.z) ** 2 < ERREICHBAR ** 2 ? o : daheim;
  // Wer schon dort ist, sucht sich keinen neuen Platz am anderen Ende, sondern rückt nur ein Stück: Im Gehen kostete jeder Platzwechsel sonst die halbe Arbeit
  const bei = (o, d) => { const q = r.bereich(0, 6.283), e = Math.hypot(w.x - o.x, w.z - o.z); if (e < d * 1.15 && e > 0.3) { const k = Math.min(1, d / e); w.zx = o.x + (w.x - o.x) * k + Math.cos(q) * 0.3; w.zz = o.z + (w.z - o.z) * k + Math.sin(q) * 0.3; } else { w.zx = o.x + Math.cos(q) * d; w.zz = o.z + Math.sin(q) * d; } };
  // Das nächste Haus zuerst: In einen anderen Ort geht nur, wer dort etwas findet, was es zu Hause nicht gibt
  const haus = (typ) => { const h = naechsterBau(sim, w, typ, true); return h && (h.ort === w.heim || Math.hypot(h.x - o.x, h.z - o.z) < ERREICHBAR) && (h.x - daheim.x) ** 2 + (h.z - daheim.z) ** 2 < FERN * FERN ? h : null; };
  w.rest = 34;
  // Wer bei einem gemeinsamen Vorhaben dabei ist, geht dorthin
  const vh = vorhabenVon(sim, w); if (vh && vh.faul !== w.id && VORHABEN[vh.was].tat === a && !(a === 5 && v.imKrieg)) { bei(vh, a === 5 ? 6 : 2); if (a === 5) w.rest = 60; return ueberLand(v, w); }
  if (arbeitsort(sim, w, v, a)) return ueberLand(v, w);      // Jeder Beruf hat seinen Ort
  if (a === 0) {
    let bw = -1;
    for (let i = 0; i < 9; i++) {
      const q = r.bereich(0, 6.283), d = r.bereich(2, i < 6 ? 15 : 24) / WEGDAUER, x = daheim.x + Math.cos(q) * d, z = daheim.z + Math.sin(q) * d, h = welt.h(x, z) - welt.meer;
      if (h < -0.3 || h > 13) continue;
      const wert = welt.essen(x, z) - Math.hypot(x - w.x, z - w.z) * 0.015 * WEGDAUER;
      if (wert > bw) { bw = wert; w.zx = x; w.zz = z; }
    }
    // Wer am Wasser wohnt, sucht auch dort: Muscheln, Krebse, Fisch. Früher führte der weite Weg von selbst oft ans Ufer
    const u = uferDaheim(sim, w); if (u && welt.essen(u[0], u[1]) + UFER - Math.hypot(u[0] - w.x, u[1] - w.z) * 0.015 * WEGDAUER > bw) { w.zx = u[0]; w.zz = u[1]; }
  } else if (a === 1) { let eigene = baustelle(v, w) || r.wahl(v.haeuser.filter((h) => h.ort === w.heim)) || o; if (eigene.bau >= 1 && (eigene.x - w.x) ** 2 + (eigene.z - w.z) ** 2 > 64) eigene = daheim; bei(eigene, 1.5); }      // ausgebessert wird in der Nachbarschaft
  else if (a === 2) bei(haus('schule') || daheim, 2.4);
  else if (a === 3) bei(haus('tempel') || haus('denkmal') || viertel, 2.6);
  else if (a === 4 && trefft(sim, w, v, besuchVon)) ;      // Feuer, Wirtshaus, Markt oder Besuch, je nach Tagesplan
  else if (a === 4 && (zu = zielPerson(sim, w, 4)) && !zu.drin) bei(zu, 1.2);
  else if (a === 4) {
    // Markt und Platz ziehen an, ab und zu besucht man Verwandte im Nachbarort
    const fern = v.orte?.length > 1 && r.chance(0.08 / WEGDAUER) ? r.wahl(v.orte) : o; if (fern !== o && !fern.ruine) bei(fern, r.bereich(1.5, 5)); else bei(r.chance(0.35) && haus('markt') || viertel, r.bereich(1.5, 6));
  } else {
    const f = v.imKrieg && sim.voelker.find((o) => v.krieg[o.id]);
    if (f) bei(f.orte?.length ? f.orte.reduce((a, b) => (Math.hypot(b.x - w.x, b.z - w.z) < Math.hypot(a.x - w.x, a.z - w.z) ? b : a)) : f, 4); else bei(o, r.bereich(10, 24));
    w.rest = 60;
  }
  ueberLand(v, w);
}
// Weite Wege führen über die Straße
function ueberLand(v, w) { const weit = Math.hypot(w.zx - w.x, w.zz - w.z); w.pfad = weit > 15 && v.orte?.length > 1 ? reiseweg(v, w, { x: w.zx, z: w.zz }) : undefined; if (weit > 22) w.rest += weit * 1.2; }
const gehe = (sim, w, v) => (w.pfad ? reise(sim, w, v) : schreite(sim, w));
// Auf der Straße geht es von Wegpunkt zu Wegpunkt, auch über Brücken
function reise(sim, w, v) {
  const p = w.pfad[0], zx = w.zx, zz = w.zz, dx = p[0] - w.x, dz = p[1] - w.z, d = Math.hypot(dx, dz); if (d < 1) { w.pfad.shift(); if (!w.pfad.length) w.pfad = undefined; return false; }
  if (p[2]) { const t = Math.min(d, tempo(sim, w) * 1.15); w.x += dx / d * t; w.z += dz / d * t; w.r = Math.atan2(dz, dx); w.tempo = t; return false; }
  w.zx = p[0]; w.zz = p[1]; const da = schreite(sim, w); if (!da && v.bauten?.bahnhof) schreite(sim, w); w.zx = zx; w.zz = zz; if (da) w.pfad = undefined; return false;
}
// So viel zählt ein Takt unterwegs zur Arbeit (1: wie Arbeit), auf geradem Weg und auf einem Umweg um Häuser und Felsen. Seit der Alltag nah am eigenen Haus liegt, sind die Menschen im Gehen
// so viele Takte unterwegs wie früher im Laufschritt, deshalb gelten die alten Werte. Abgeglichen an der Vollendung über 14 Startwerte, damit die Zeitalter so lange dauern wie zu der Zeit, als alle rannten
const WEGZEIT = 0.28, UMWEG = 0.56;
const UFER = 0.3;      // so viel lieber als auf die Wiese geht ans Ufer, wer am Wasser wohnt
// Gerannt wird auf der Flucht, im Kampf und auf der Jagd, sonst geht man (tempo.js). Zwei Ausnahmen, sonst käme mancher nie mehr heim:
// Wer weit von zu Hause ist, weiter als man an einem Tag geht (heimkehrende Krieger und Jäger, Reisende zwischen den Orten), eilt im Laufschritt,
// und wer zur Schlafenszeit noch nicht daheim ist, schreitet schneller aus
const FERN = 2 * ERREICHBAR;
function tempo(sim, w) {
  if (w.flieht || w.tat === 5) return renntempo(w); const v = sim.volk(w.volk), h = w.haus && karte(sim).haus.get(w.haus), o = h && !h.ruine ? h : heimat(v, w);
  return (o.x - w.x) ** 2 + (o.z - w.z) ** 2 > FERN * FERN ? renntempo(w) : zuSpaet(sim, w, v) ? eiltempo(w) : gehtempo(w);
}
// Wer schon am Ziel steht (näher als 0,7, siehe schritt), braucht kein Tempo
const schreite = (sim, w) => schritt(sim, w, w.zx, w.zz, (w.zx - w.x) ** 2 + (w.zz - w.z) ** 2 < 0.48 ? 0 : tempo(sim, w));
// Wie schnell läuft man zu dem, was man bemerkt hat? Gerannt wird zu Hilfe, vor dem Gewitter unters Dach und, wer weit weg ist, auf Gottes Ruf. Zu Fest, Taufe und Neubau geht man mit langen Schritten
const reaktionstempo = (w, e, d) => (e.eilt || e.was === 'helfen' || e.was === 'fliehen' ? renntempo(w) : e.ruf ? klemme(d / Math.max(1, e.rest * 0.7), gehtempo(w), renntempo(w)) : eiltempo(w));

// Innehalten und zeigen, was Gottes Tat auslöst
function zeigeReaktion(sim, w) {
  const e = w.re;
  if (sim.takt < e.ab) return false;
  if (--e.rest <= 0) { w.re = null; return false; }
  const dx = e.x - w.x, dz = e.z - w.z, d = Math.hypot(dx, dz) || 1;
  w.tat = -1; w.betet = false;
  if (e.art === 'flucht') { w.flieht = true; w.zx = w.x - dx / d * 5; w.zz = w.z - dz / d * 5; schreite(sim, w); if (sim.takt % 2) schreite(sim, w); return true; }
  w.flieht = false;
  if (e.art === 'herbei' && d > (e.dach ? 0.5 : 1.6 + (w.id % 5) * 0.7)) { w.zx = e.x; w.zz = e.z; const t = reaktionstempo(w, e, d); if (!schritt(sim, w, e.x, e.z, t)) { if (e.eilt) schritt(sim, w, e.x, e.z, t); return true; } }
  w.tempo = 0;
  if (d > 1) w.r = Math.atan2(dz, dx);
  return true;
}

// ---------- Andacht: Das Volk kommt regelmäßig zusammen und betet Gott an ----------
const ANDACHT = 110;      // 11 Sekunden bei 1×. Gebetet wird so lang wie immer: Längere Andachten nähmen den Fleißigen zu viel Arbeitszeit (test/einzelwesen, test/beziehungen) und verschöben die ganze Welt
export const NACHKLANG = 40;      // 4 Sekunden danach klingen Schlusszeile, Schlussakkord und Ausklang nur für die Ohren aus: v.nachklang zählt herunter, die Welt rechnet damit nicht. Anruf, zwei Verspaare, Schluss und Melodie brauchen zusammen 15 Sekunden
// Zu Fuß dauert der Weg zum Altar oft länger als früher die ganze Andacht. Deshalb weiß jeder vorher, wann sie beginnt: v.ruf ist der Takt des Anfangs, 0, wenn in den nächsten RUFZEIT Takten keine ansteht
// Wie früher kommen die Letzten HINEIN Takte nach dem Anfang an, die Gaben in der Hand; wer aufgehalten wird, spätestens nach ZU_SPAET. Wer es im Eilschritt bis dahin nicht schafft, wohnt am anderen Ende des Landes: Er bleibt bei seiner Arbeit
const RUFZEIT = 40, HINEIN = 45, ZU_SPAET = 70;
function naechsterRuf(sim, v) { let n = Math.max(10, Math.ceil((v.naechsteAndacht - sim.takt) / 10) * 10); if (!v.anlass) while (n <= RUFZEIT && !andachtszeit(sim, v, n)) n += 10; return n <= RUFZEIT ? sim.takt + n : 0; }
function andacht(sim, v) {
  const gerufen = v.ruf > 0; v.ruf = 0; if (!kann(v, 'Feuer')) return;
  if (v.gabe && sim.takt > v.gabe.bis) v.gabe = null;
  if (v.nachklang > 0) v.nachklang -= 10;
  if (v.andacht > 0) {
    v.andacht -= 10;
    if (v.andacht <= 0) { v.glaube = klemme(v.glaube + 0.02); v.stimmung = klemme(v.stimmung + 0.03); v.nachklang = NACHKLANG; }
    return;
  }
  v.naechsteAndacht ??= sim.takt + 50;
  if (v.anlass === 'dank' && (v.mager || 0) > 0.3) return;      // Wer hungert, dankt erst, wenn die Not vorbei ist. Bis dahin wird gesammelt
  if (sim.takt + RUFZEIT < v.naechsteAndacht || sim.welt.meer > 1.9) return;
  const jetzt = sim.takt >= v.naechsteAndacht && (v.anlass || v.verlangt || andachtszeit(sim, v)), bald = jetzt ? 0 : naechsterRuf(sim, v); if (!jetzt && !bald || sim.gefahr(v.x, v.z).staerke > 0.1) return; if (!jetzt) { v.ruf = bald; stelleAltaere(v); return; }
  v.eilt = !gerufen; v.andacht = ANDACHT; v.andachtNr = (v.andachtNr || 0) + 1; stelleAltaere(v);
  // Je stärker der Glaube, desto öfter
  v.naechsteAndacht = sim.takt + ANDACHT + 380 + Math.round((1 - v.glaube) * 420);
  bringeOpfer(sim, v, v.verlangt ? 0.45 : 0); v.verlangt = false;
  if (v.andachtNr === 1) sim.schreibe(`Die ${v.name} versammeln sich zum ersten Mal, um dich anzubeten.`, 'segen');
  else if (v.anlass) sim.schreibe(v.anlass === 'dank' ? `Die ${v.name} kommen zusammen, um dir zu danken.` : `Die ${v.name} werfen sich nieder und bitten dich um Gnade.`, v.anlass === 'dank' ? 'segen' : 'zorn');
  else if (v.andachtNr % 10 === 0) sim.schreibe(`Die ${v.name} feiern dir zu Ehren ein großes Fest.`, 'segen');
  v.andachtArt = v.anlass || 'lob'; v.anlass = null;
  sim.signal('andacht', v.altar.x, v.altar.z); sim.ereignisNahe(v.altar.x, v.altar.z, 14, { art: 'musik', stark: 0.45, gut: 1 });      // der Chor ist zu hören
}
let feierabend = null;      // wer in diesem Takt die Arbeit niederlegt
function betetAn(sim, w, v) {
  let neu = false; const laeuft = v.andacht > 0, nr = (v.andachtNr || 0) + (laeuft ? 0 : 1); if (w.andachtNr !== nr) { w.andachtNr = nr; w.kommt = !w.krank && sim.z.chance(klemme(0.4 + w.glaube * 0.9 + (w.ich[I.TREUE] - 50) * 0.008)); neu = true; }
  if (!w.kommt) return false;
  // Jeder hat seinen festen Platz in den Reihen rund um den Altar
  const altar = altarFuer(v, w), a = (w.id * 2.39996) % 6.2832, r = altar.r + (w.id % 4) * 0.85, x = altar.x + Math.cos(a) * r, z = altar.z + Math.sin(a) * r;
  // Losgegangen wird so spät wie möglich, mit etwas Zeit für Umwege. Bis dahin tut jeder weiter, was er tut. Wer zu früh da ist, wartet. Beginnt die Andacht ohne Ankündigung (Gott verlangt sie), wird gerannt
  const d = Math.hypot(x - w.x, z - w.z), bis = laeuft ? v.andacht - ANDACHT : v.ruf - sim.takt; if (neu) { w.kommt = d < (bis + ZU_SPAET) * (laeuft ? renntempo(w) : eiltempo(w)) * 0.9 && !(v.hungersnot && d > (bis + HINEIN) * gehtempo(w)); if (!w.kommt) return false; }
  if (!laeuft && d * 1.25 < (bis + HINEIN - 10) * gehtempo(w)) return false;
  if (w.tat >= 0 && w.tat !== 5 && !w.posse && w.band[B.SPRICHT] <= sim.takt) { feierabend = w; return false; }      // erst zu Ende bringen, was angefangen ist (siehe geschafft)
  w.zx = x; w.zz = z; w.tat = -1; w.pfad = undefined;
  const da = schritt(sim, w, x, z, klemme(d * 1.1 / Math.max(1, bis + HINEIN), gehtempo(w), v.eilt ? renntempo(w) : eiltempo(w))); w.betet = laeuft && da;
  if (da && !laeuft) { w.tempo = 0; w.r = Math.atan2(altar.z - w.z, altar.x - w.x); }
  if (w.betet) { w.r = Math.atan2(altar.z - w.z, altar.x - w.x); w.tempo = 0; w.glaube = klemme(w.glaube + 0.0007); w.angst *= 0.98; w.koennen[3] = klemme(w.koennen[3] + 0.0004); }
  return true;
}

// Gefahr schlägt jeden Plan: weglaufen, und zwar von ihr weg
// Auf der Flucht wird nicht geplant: geradeaus, und wo eine Wand im Weg steht, an ihr entlang (vorbei in wege.js)
function renne(sim, w) {
  const t = renntempo(w), x = w.x + Math.cos(w.r) * t, z = w.z + Math.sin(w.r) * t, W = sim.welt;
  if (!vorbei(sim, w, x, z)) { w.tempo = 0; return; } const h = W.h(WEG.x, WEG.z) - W.meer; if (h < -0.35 || h > 15 || !W.drin(WEG.x, WEG.z)) return schreite(sim, w);      // ins Wasser nicht, dann doch mit Plan
  w.x = WEG.x; w.z = WEG.z; w.tempo = t;
}
function rette(sim, w) {
  const g = sim.gefahr(w.x, w.z, w);
  if (g.staerke < 0.12) { w.flieht = false; return false; }
  w.flieht = true; w.angst = Math.max(w.angst, g.staerke); w.tat = -1;
  const s = fluchtnetz(sim, w, g);
  w.zx = w.x + Math.cos(w.r) * 5; w.zz = w.z + Math.sin(w.r) * 5;
  renne(sim, w); if (s > 0.5 && sim.takt % 2) renne(sim, w);
  return true;
}
// Steigt das Wasser, zählt nur noch der Weg bergauf
function fliehe(sim, w) {
  const welt = sim.welt, h = welt.h(w.x, w.z) - welt.meer;
  if (h > 0.5) return false;
  const gx = welt.h(w.x + 1.5, w.z) - welt.h(w.x - 1.5, w.z), gz = welt.h(w.x, w.z + 1.5) - welt.h(w.x, w.z - 1.5), l = Math.hypot(gx, gz);
  const a = l > 0.02 ? Math.atan2(gz, gx) : Math.atan2(-w.z, -w.x), t = (0.2 + w.gene[G.MUSKEL] * 0.1) * (h < -0.3 ? 0.6 : 1.2);
  if (sim.welt.drin(w.x + Math.cos(a) * t, w.z + Math.sin(a) * t)) { w.x += Math.cos(a) * t; w.z += Math.sin(a) * t; } else { const l = Math.hypot(w.x, w.z) || 1; w.x -= w.x / l * t; w.z -= w.z / l * t; } w.r = a; w.tempo = t; w.tat = -1; w.flieht = true; w.angst = klemme(w.angst + 0.02);      // Am Rand der Welt geht es nur nach innen
  return true;
}

const SPART = 0.5, HUNGERTOD = 0.03, MAGERKOST = 0.7;      // Wer kaum noch Kraft hat, verbraucht weniger. In mageren Jahren macht auch Selbstgesuchtes kaum satt
// Alte, Kranke und, wo ungleich verteilt wird, Arme trifft es zuerst. Mit den Kindern teilen die Eltern das Letzte
const schwach = (w, v) => (w.krank ? 2.5 : 1) * (w.alter > w.maxAlter * 0.75 ? 2.2 : w.alter < ERWACHSEN ? 0.2 : 0.6) * (1 + (v.ungleich || 0) * ((w.id * 13 % 100) < 35 ? -0.8 : 1.2));
export function lebeMensch(sim, w) {
  const v = sim.volk(w.volk), r = sim.z;
  if (!v) { w.volk = -1; return; }
  w.alter += LEBENSTEMPO; w.drin = 0; alltag(sim, w); if (((sim.takt + w.id) & 3) === 0) tritHeraus(sim, w, 0.9);
  if (w.segen > 0) w.segen--;
  w.e -= 0.0042 * sim.kaelte * verbrauch(w) * (v.hungersnot && w.e < (w.alter < ERWACHSEN ? 0.4 : 0.22) ? SPART : 1); if (w.linie === 1) { w.e = 1; w.krank = 0; if (sim.haupt.takt < sim.haupt.netzAusBis) { w.tempo = 0; w.betet = w.flieht = false; w.re = w.posse = null; return; } }
  if (w.e < 0.6 && v.nahrung > 0.05 && bekommtEssen(sim, w, v)) { const t = Math.min(0.05, v.nahrung); v.nahrung -= t; w.e += t; }
  if (w.krank > 0) {
    const heil = ortVon(v, w.heim)?.gesund || 0; w.krank = Math.max(0, w.krank - 1 - heil * 0.5); if (!w.krank) w.gefeit = sim.takt + 1500;      // Überstanden: eine Zeit lang steckt man sich nicht wieder an
    w.e -= (kann(v, 'Medizin') ? 0.001 : 0.0062) * (1 - heil * 0.35);      // Brunnen und Klinik
    sim.nachbarn(w.x, w.z, (o) => { if (!o.krank && o !== w && !(o.gefeit > sim.takt) && (o.x - w.x) ** 2 + (o.z - w.z) ** 2 < 6 && r.chance(kann(v, 'Medizin') ? 0.001 : 0.006)) o.krank = 220; }, 2.5);
  }
  if (sim.welt.h(w.x, w.z) < sim.welt.meer - 0.6 && !w.pfad?.[0]?.[2]) w.e -= 0.03;
  // In der Hungersnot sterben zuerst die Schwachen. Das Volk schrumpft, bis es wieder reicht oder niemand mehr da ist. Auch das letzte Volk kann verhungern: Dann richtet sich irgendwann ein Tier neu auf
  if (v.hungersnot && w.e < 0.55 && (sim.takt + w.id) % 10 === 0 && r.chance(HUNGERTOD * schwach(w, v) * (0.6 - w.e) * 2)) w.e = 0;
  if (w.e <= 0) { if (!w.krank && v.hungersnot) v.hungertote = (v.hungertote || 0) + 1; return sim.stirb(w, w.krank ? 'seuche' : 'hunger'); }
  if (w.alter > w.maxAlter * (kann(v, 'Medizin') ? 1.35 : 1)) return sim.stirb(w, 'alter');

  w.angst *= 0.996; if (w.schau && !sim.auge) w.schau = null;      // Niemand schaut mehr her, auch wenn gerade etwas anderes ihn packt
  if (gefuehrt(sim, w)) return;
  if (w.alter < 120 && (sim.takt + w.id) % 6 === 0) spiele(sim, w);
  if (sim.welt.meer > 0.2 && fliehe(sim, w)) return;
  if (w.re && sim.takt >= w.re.ab) w.posse = null;      // Gott weckt auch Schläfer
  if (w.re && zeigeReaktion(sim, w)) { wecke(w); return; }
  if (rette(sim, w)) { wecke(w); return; }
  feierabend = null; const ruht = schlaeft(w); if ((!ruht || w.schau || sim.auge?.wer === w.id) && imBlick(sim, w, v)) { wecke(w); return; }
  const mensch = w.linie !== 1;      // Maschinenkörper beten, schlafen und stolpern nicht
  if (mensch && (v.andacht > 0 || v.ruf > 0) && !ruht && betetAn(sim, w, v)) { wecke(w); return; }
  w.betet = false;
  if (!ruht && imGespraech(sim, w)) return;
  if (w.posse) { w.tempo = 0; if (--w.posse.rest <= 0) w.posse = null; return; }
  if (w.ich[I.TUT]) { if (raste(sim, w, v, gehe)) return; w.pfad = undefined; }
  if (mensch && !v.imKrieg && posse(sim, w)) return;
  if (w.tat < 0) return waehle(sim, w, v);
  const da = gehe(sim, w, v);
  if (w.tat === 5) kaempfe(sim, w, v);
  if (w.tot) return;
  if (da) w.rest--; else w.rest -= w.band && w.band[B.SEITE] ? UMWEG : WEGZEIT;      // Wer um Häuser und Felsen herum muss, dem zählt der Umweg mit: Die Wege sind länger, seit Häuser so groß sind, wie man sie sieht
  // Ruft der Tagesplan, ist Feierabend, und es zählt, was bis dahin geschafft ist
  if (w.rest > 0 && feierabend !== w && !((sim.takt + w.id) % 8 === 0 && unterbrich(sim, w, v))) return;
  const teil = geschafft(w); if (teil < 0.12) { w.tat = -1; w.beute = false; return; }

  // --- Tat vollbracht: Wirkung, Belohnung, Lernen ---
  const n = beduerfnisse(sim, v), hirn = w.gene[G.HIRN], st = v.stufe || 0, kann_ = w.koennen[w.tat], gut = (0.62 + kann_ * 1.05) * geschick(w, w.tat) * arbeitsFaktor(sim, w) * WERKTAG * teil;
  let lohn = 0;
  if (w.tat === 0) {
    // Geerntet wird rundum: Sonst wäre die eine Stelle nach zwei Tagen leer. Wer davon lebt, steht an Feld, Weide oder Ufer. Die anderen gingen früher selbst
    // bis zu den reichen Stellen weit draußen; im Gehen bleiben sie in der Nähe und bringen mit, was die Gegend hergibt
    const Wt = sim.welt; let zelle = Wt.zelle(w.x, w.z);
    { const o = heimat(v, w); for (let i = 0; i < 8; i++) { const q = r.bereich(0, 6.283), d = r.bereich(2, i < 6 ? 15 : 24), x = o.x + Math.cos(q) * d, z = o.z + Math.sin(q) * d, h = Wt.h(x, z) - Wt.meer; if (h < -0.3 || h > 13) continue; const k = Wt.zelle(x, z); if (Wt.nahrung[k] > Wt.nahrung[zelle]) zelle = k; } }
    const m = Math.min(Wt.nahrung[zelle] * 0.8, 1.1);
    Wt.nahrung[zelle] -= m * Math.min(1, teil);
    const amWasser = Wt.h(w.x, w.z) - Wt.meer < 0.75 || fischt(w, v);
    liefere(v, amWasser ? 'fisch' : 'sammeln', (m * (1 + hirn) * (1.1 + st * 0.5) + 0.12) * gut * (amWasser ? 1.35 : 1));
    w.e = Math.min(1, w.e + 0.2 * teil * (1 - (v.mager || 0) * MAGERKOST));
    lohn = n.essen * 1.6 * klemme(m * 2, 0.25, 1);
  } else if (w.tat === 1) {
    const vh = vorhabenVon(sim, w), b = vh?.was === 'hausbau' && v.haeuser.find((h) => h.id === vh.haus && h.bau < 1 && !h.ruine) || baustelle(v, w);
    if (b) { b.bau = Math.min(1, b.bau + (0.14 + hirn * 0.12) * (1 + st * 0.35) * gut * staat(v).bauen * gesetz(v, 'bauen') * bautempo(v) / (AUFWAND[b.typ] || 1)); if (b.bau >= 1) fertig(sim, v, b); lohn = 0.45 + n.haus; } else lohn = sim.haupt.geist && kann(v, 'Computer') ? baueKoerper(sim, w, v, gut, trittBei) : 0.02;
  } else if (w.tat === 2) {
    const schulen = v.haeuser.filter((h) => h.typ === 'schule' && h.bau >= 1).length;
    v.wissen += 0.36 * denken(sim, v) * hirn * (1 + Math.min(schulen, 4) * 0.3 + st * 0.07) * (0.6 + v.stimmung * 0.7) * (w.segen > 0 ? 2 : 1) * gut * staat(v).wissen * gesetz(v, 'wissen');
    lohn = 0.55 * (1 - n.essen);
  } else if (w.tat === 3) {
    w.glaube = klemme(w.glaube + 0.03 * teil * (0.3 + 0.7 * sim.gottNah)); w.angst *= 0.5;
    v.glaube = klemme(v.glaube + 0.003 * gut * (0.2 + 0.8 * sim.gottNah) * (1 - v.glaube)); v.stimmung = klemme(v.stimmung + 0.002 * teilhabe(v));
    lohn = 0.1 + sim.gottNah * 0.6 * w.glaube + w.angst * 0.35 + (1 - v.stimmung) * 0.3;
  } else if (w.tat === 4) {
    let g = null; sim.nachbarn(w.x, w.z, (o) => { if (o.volk === w.volk && o !== w && !o.tot && o.erinnerung && (o.x - w.x) ** 2 + (o.z - w.z) ** 2 < 12 && (!g || o.tat === 4)) g = o; }, 3.5);
    if (g) rede(sim, w, g);
    v.stimmung = klemme(v.stimmung + 0.003 * gut * teilhabe(v)); v.liebe = Math.min(3, (v.liebe || 0) + 0.12 * teil);
    lohn = 0.75 * (1 - v.stimmung) + (v.pop < 14 ? 0.35 : 0.08);
  } else lohn = v.imKrieg ? 0.7 : w.beute ? 0.5 * n.essen + 0.1 : -0.15;
  w.beute = false; lohn += lohnZuschlag(sim, w, w.tat);
  // Wer etwas gut kann, hat mehr davon. So entstehen Berufe, ohne dass sie jemand vorgibt.
  if (lohn > 0) lohn *= 0.55 + kann_ * 1.3;
  for (let i = 0; i < 6; i++) w.koennen[i] = i === w.tat ? klemme(kann_ + 0.085 * Math.min(1, teil) * w.talent[i] * lernkraft(w, i) * (1 - kann_)) : w.koennen[i] * (1 - 0.008 * Math.min(1, teil));
  w.glaube += (v.glaube - w.glaube) * 0.02;
  // Was schon viele tun, bringt dem Nächsten weniger
  if (lohn > 0 && v.lauf && !(w.tat === 0 && n.essen > 0.4)) lohn *= klemme(1.35 - 2.4 * Math.max(0, v.lauf[w.tat] - 0.12), 0.15, 1.35);
  const b = sim.befehlFuer(w, v);
  if (b.tat === w.tat) lohn += b.kraft * w.glaube * 0.8;
  lohn += himmelslohn(sim, w, v, w.tat);
  if (sim.haupt.geist) { lehre(sim, w, lohn); bund(w, lohn, v); }
  w.schnitt = (w.schnitt ?? 0.3) * 0.9 + lohn * 0.1;
  if (w.linie === 1) { w.lohn = lohn; w.tat = -1; return; }
  const vorteil = lohn - schaetze(v, w.ein), lern = 0.03 * klemme(vorteil, -1, 1);
  for (let i = 0; i < K_EIN; i++) v.wert[i] = klemme(v.wert[i] + lern * w.ein[i], -3, 3);
  v.wert[K_EIN] += lern;
  const ganz = Math.min(1, teil); lerne(w.kultur, w.ein, w.verd, w.p, w.tat, vorteil, 0.3 * ganz * (w.alter < 350 ? 1.3 : w.alter > 800 ? 0.6 : 1));      // Eine halbe Schicht lehrt halb so viel
  w.lohn = lohn;
  if (vorteil > 0.1) { const l = (v.lehren ||= [[], [], [], [], [], []])[w.tat], k = Math.round(lohn * 100) / 100; if (l.length < 4 || k > l.at(-1).k) { l.push({ k, e: Array.from(w.ein, (x) => Math.round(x * 100) / 100) }); l.sort((a, b) => b.k - a.k); if (l.length > 4) l.length = 4; } if (r.chance(0.02)) for (const q of l) q.k *= 0.95; }
  if (v.lehren && (w.tat === 4 || w.alter < 300 || r.chance(0.25))) for (let m = 0; m < (teil > 0.7 ? 2 : 1); m++) { const a = r.ganz(6), l = v.lehren[a]; if (!l.length) continue; const q = r.wahl(l); einK.set(q.e); softmax(denke(w.kultur, einK, verdK, ausK), pK); const vt = q.k - schaetze(v, einK); if (vt > 0) lerne(w.kultur, einK, verdK, pK, a, Math.min(0.8, vt), 0.3 * 0.7); }

  // Nachahmung: wer erfolgreicher ist, wird zum Vorbild
  if (r.chance(0.12 * ganz)) {
    let vorbild = null;
    sim.nachbarn(w.x, w.z, (o) => { if (o.volk === w.volk && o !== w && (o.schnitt || 0) > (w.schnitt || 0) + 0.04 && (!vorbild || o.schnitt > vorbild.schnitt)) vorbild = o; });
    if (vorbild?.ein && vorbild.tat >= 0) { softmax(denke(w.kultur, vorbild.ein, verdK, ausK), pK); lerne(w.kultur, vorbild.ein, verdK, pK, vorbild.tat, 0.5, 0.3); }
  }
  w.tat = -1;
}

function kaempfe(sim, w, v) {
  let opfer = null, d0 = v.imKrieg ? 7 : 4;
  sim.nachbarn(w.x, w.z, (o) => {
    if (o.tot || o === w) return;
    if (v.imKrieg ? !(o.volk >= 0 && v.krieg[o.volk]) || o.alter < KIND : o.volk >= 0 || o.form < 2 || o.zahm !== undefined) return;      // Vieh ist niemandes Jagdbeute
    const d = (o.x - w.x) ** 2 + (o.z - w.z) ** 2; if (d < d0) { d0 = d; opfer = o; }
  }, 2.7);
  if (!opfer || !sim.z.chance(0.12)) return;
  if (opfer.volk >= 0) {
    const ich = w.gene[G.MUSKEL] + w.koennen[5] * 0.6 + (v.stufe || 0) * 0.3 + sim.z.zahl(), er = opfer.gene[G.MUSKEL] + (sim.volk(opfer.volk)?.stufe || 0) * 0.3 + sim.z.zahl();
    const tot = ich > er ? opfer : w, tv = sim.volk(tot.volk);
    sim.signal('kampf', opfer.x, opfer.z);
    if (tv) tv.muedigkeit += 0.09;
    const sieger = tot === opfer ? v : sim.volk(opfer.volk), verlierer = tot === opfer ? sim.volk(opfer.volk) : v; if (sieger && verlierer) { const beute = Math.min(2.5, verlierer.nahrung * 0.06); verlierer.nahrung -= beute; sieger.nahrung += beute; }
    sim.stirb(tot, 'krieg');
  } else if (riese(opfer.art)) {
    // Einen Riesen erlegt niemand allein
    let n = 0; sim.nachbarn(w.x, w.z, (o) => { if (o.volk === w.volk && o !== w && !o.tot && (o.x - w.x) ** 2 + (o.z - w.z) ** 2 < 40) n++; });
    const A = ARTEN[opfer.art]; if (0.6 + w.koennen[5] * 1.6 + (v.stufe || 0) * 0.75 + Math.min(n, 5) * 0.35 + sim.z.zahl() > A.kraft) { liefere(v, 'jagd', A.kraft * 6); w.beute = true; w.koennen[5] = Math.min(1, w.koennen[5] + 0.1); if (w.char) w.char.ruhm += 1; sim.stirb(opfer, 'gejagt'); sim.schreibe(`Die ${v.name} erlegen einen ${A.name}. Das reicht für sehr viel Suppe.`, 'volk'); }
    else if (A.jagt && A.gruppe === 'saurier' && sim.z.chance(0.4)) sim.stirb(w, 'gefressen');
  } else if (opfer.art) {
    // Kleinere Beute: Nur der erste Fang jeder Art ist eine Nachricht, und was fliegt, fliegt oft davon
    const A = ARTEN[opfer.art]; if (selten(sim, opfer) || A.fliegt && sim.z.chance(0.6) || 0.6 + w.koennen[5] * 1.6 + (v.stufe || 0) * 0.4 + sim.z.zahl() < A.kraft) return;
    liefere(v, A.wasser ? 'fisch' : 'jagd', 1.2 + A.kraft * 2); w.beute = true; sim.stirb(opfer, 'gejagt');
    if (!(v.gefangen ||= {})[opfer.art]) { v.gefangen[opfer.art] = 1; sim.schreibe(`Die ${v.name} ${A.wasser ? 'ziehen zum ersten Mal diese Beute an Land' : 'bringen zum ersten Mal diese Beute heim'}: ${A.name}. Alle reden über die Größe. Sie wächst mit jeder Erzählung.`, 'volk'); }
  } else { liefere(v, opfer.form === 2 ? 'fisch' : 'jagd', 1.1 + opfer.e * 1.0 + w.koennen[5]); w.beute = true; sim.stirb(opfer, 'gejagt'); }
}

export { kann as kannTechnik };

// ---------- Ein Volk (alle 10 Takte) ----------
export function lebeVolk(sim, v) {
  const r = sim.z;
  v.imKrieg = Object.values(v.krieg).some(Boolean);
  let st = 0; while (st < 7 && v.wissen >= STUFE_AB[st + 1]) st++;
  if (st !== v.stufe) { if (v.stufe !== undefined && st > v.stufe && st < 7) sim.schreibe(`Für die ${v.name} beginnt eine neue Zeit: ${STUFEN[st]}.`, 'zeit'); v.stufe = st; v.stufeAb = sim.takt; }
  if (!v.orte?.length) ergaenzeOrte(sim, v); v.raum = wohnraum(v);
  while (v.techniken < TECHNIK.length && v.wissen >= TECHNIK[v.techniken][0]) {
    const t = TECHNIK[v.techniken++];
    sim.schreibe(`Das Volk der ${v.name} ${t[2]}.`, 'technik', t[1]);
    sim.signal('technik', v.x, v.z, { name: t[1] });
    v.stimmung = klemme(v.stimmung + 0.08);
  }
  ernaehrung(sim, v, st);
  const n = beduerfnisse(sim, v);
  v.stimmung = klemme(v.stimmung + (n.essen < 0.5 ? 0.0012 : -0.005) + (n.haus > 0.6 ? -0.0018 : 0.0005) + (v.imKrieg ? -0.004 : 0) - (v.stimmung - 0.55) * 0.02);
  // Wissen zehrt am blinden Glauben, sichtbare Zeichen Gottes nähren ihn
  v.glaube = klemme(v.glaube - 0.0006 * (1 + st * 0.4) * (1 - sim.gottNah) * v.glaube + sim.gottNah * 0.0004);
  // Was ein Volk glaubt, ist am Ende das, was seine Menschen glauben
  let gl = 0, gn = 0; for (const w of sim.wesen) if (w.volk === v.id && w.glaube !== undefined) { gl += w.glaube; gn++; }
  if (gn) v.glaube = klemme(v.glaube + (gl / gn - v.glaube) * 0.03);
  politik(sim, v);
  lebeCharaktere(sim, v);
  andacht(sim, v);
  // Vor einem grausamen Gott wenden sich aufgeklärte Völker ab, einem gütigen vertrauen sie
  v.gottesbild = (v.gottesbild || 0) * 0.9993;
  if (st >= 4) v.glaube = klemme(v.glaube + v.gottesbild * 0.0012);
  lebeSiedlung(sim, v, n); if (!v.pop) return;      // im Nachbarvolk aufgegangen
  plane(sim, v);

  const platz = klemme(1.15 - sim.menschen / traegt(sim)), eng = v.pop < Math.min(v.raum, v.betten) ? 1 : 0.12;
  const rate = 0.016 * Math.max(v.pop, 16) * platz * eng * klemme(1.15 - n.essen) * (0.5 + v.stimmung) * (1 + (v.liebe || 0) * 0.4) * (0.7 + 0.55 * (v.vielfalt ?? 0.5)) * (v.hungersnot ? 0.1 : 1) * (sim.fruchtbar ? 2.4 : 1);
  v.liebe = (v.liebe || 0) * 0.97;
  // Ein Volk allein füllt die Insel, viele teilen sie sich
  for (let m = Math.min(0.9 * Math.max(1, 2.5 / sim.voelker.length) * Math.max(1, sim.maxMenschen / 270) * (sim.fruchtbar ? 1.5 : 1), rate); m > 0; m -= 0.9) if (r.chance(Math.min(0.9, m))) {
    // Kinder bekommt, wer zusammengehört. Nur wo es kein Paar gibt, hilft der Zufall nach.
    const paar = elternpaar(sim, v), eltern = paar || sim.wesen.filter((w) => w.volk === v.id && w.alter > ERWACHSEN - 60 && w.e > 0.35 && w.linie !== 1);
    if (eltern.length > 1 || (eltern.length === 1 && r.chance(0.3))) {
      const klug = () => { const m = r.wahl(eltern), n2 = r.wahl(eltern); return m.gene[G.HIRN] > n2.gene[G.HIRN] ? m : n2; };
      const a = paar ? paar[0] : klug(); let b = paar ? paar[1] : klug(); for (let i = 0; i < 6 && !paar && (b === a || verwandt(a, b)); i++) b = klug(); const see = sim.welt.h(a.x, a.z) < sim.welt.meer, ort = see ? heimat(v, a) : a, k = neuesWesen(sim, ort.x, ort.z, a, b);      // Ist ein Elternteil auf See, kommt das Kind trotzdem daheim zur Welt
      k.gene[G.HIRN] = Math.max(k.gene[G.HIRN], 0.52); k.gene[G.LAND] = Math.max(k.gene[G.LAND], 0.6); k.gene[G.ZELL] = Math.max(k.gene[G.ZELL], 0.45);
      k.form = k.gene[G.HIRN] < 0.68 ? 5 : 6; k.e = 0.7;
      trittBei(sim, k, v, a, b); if (a.bund !== undefined) k.bund = klemme((a.bund + (b.bund ?? 0.03)) / 2 + r.normal() * 0.03, 0.01, 0.97); sim.geboren.push(k); sim.zaehler.geburten++; sim.zaehler.kinder = (sim.zaehler.kinder || 0) + 1;
    }
  }

  // Wer zu wenige ist, schließt sich anderen an
  if (schliesseAn(sim, v)) return;

  // --- Beziehungen zu anderen Völkern ---
  for (const o of sim.voelker) {
    if (o.id <= v.id) continue;
    let b = v.beziehung[o.id] ?? 0;
    const not = beduerfnisse(sim, o).essen + n.essen;
    const art = (t) => t.taten[5] / t.taten.reduce((a, c) => a + c, 0);
    b += r.normal() * 0.012 - not * 0.004 - (art(v) + art(o)) * 0.006 + (kann(v, 'Rad') && kann(o, 'Rad') ? 0.0016 : 0) + Math.max(st, 2) * 0.0005 - 0.0004 + (sim.friedenswille || 0) - klemme(sim.menschen / traegt(sim) - 0.5) * 0.0155;      // Wo es voll wird, reiben sich die Nachbarn
    b += systemnaehe(v, o, st) * 0.22;
    const krieg = !!v.krieg[o.id];
    if (krieg) {
      v.muedigkeit += 0.012; o.muedigkeit += 0.012;
      b += (v.muedigkeit + o.muedigkeit) * 0.006;
      // Nach zweieinhalb Tagen will niemand mehr, auch wenn nie eine Schlacht war und Gott weiter hetzt
      const ab = (v.kriegSeit ||= {})[o.id] ??= sim.takt; b += klemme((sim.takt - ab - 1200) / 1000, 0, 4) * 0.025;
      if (b > -0.25) {
        v.krieg[o.id] = o.krieg[v.id] = false; delete v.kriegSeit[o.id]; b = Math.max(b, 0.05); for (const q of [v, o]) if (!Object.values(q.krieg).some(Boolean)) q.muedigkeit = 0;      // wer noch andere Kriege führt, bleibt müde
        sim.schreibe(`Frieden zwischen den ${v.name} und den ${o.name}.`, 'segen'); erfahrenAlle(sim, v, 'krieg', 0.7); erfahrenAlle(sim, o, 'krieg', 0.7);
      }
    } else if (b < -0.62 && v.pop > 5 && o.pop > 5) {
      for (const q of [v, o]) if (!Object.values(q.krieg).some(Boolean)) q.muedigkeit = 0; v.krieg[o.id] = o.krieg[v.id] = true;
      sim.schreibe(`Krieg zwischen den ${v.name} und den ${o.name}!`, 'zorn');
    }
    b = klemme(b, -1, 1);
    v.beziehung[o.id] = o.beziehung[v.id] = b;
    // Wissen wandert zwischen Völkern, die sich mögen
    if (b > 0) { const [hi, lo] = v.wissen > o.wissen ? [v, o] : [o, v]; lo.wissen += (hi.wissen - lo.wissen) * 0.0022 * b; }
  }
}
