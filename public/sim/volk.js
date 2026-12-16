// Menschen, Völker, Siedlungen und Technik.
import { klemme } from './zufall.js';
import { denke, softmax, lerne, K_EIN, K_VERDECKT, K_AUS } from './gehirn.js';
import { G, neuesWesen, fluchtnetz, spiele } from './leben.js';
const einK = new Float32Array(K_EIN), verdK = new Float32Array(K_VERDECKT), ausK = new Float32Array(K_AUS), pK = new Float32Array(K_AUS);
const schaetze = (v, e) => { const q = v.wert ||= Array(K_EIN + 1).fill(0); let s = q[K_EIN]; for (let i = 0; i < K_EIN; i++) s += q[i] * e[i]; return s; };
import { beseele, begruende, rede } from './seele.js';
import { posse } from './humor.js';
import { bringeOpfer } from './opfer.js';
import { ernaehrung, liefere, bekommtEssen } from './nahrung.js';
import { politik, staat, systemnaehe, gesetz } from './politik.js';
import { ARTEN } from './saurier.js';
import { imBlick } from './blick.js';
import { lebeCharaktere, willenskraft } from './charakter.js';
import { sinne, lehre, frage, baueKoerper, bund } from './nachher.js';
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
  return n[0].toUpperCase() + n.slice(1);
}

const ein = new Float32Array(K_EIN), verd = new Float32Array(K_VERDECKT), aus = new Float32Array(K_AUS), p = new Float32Array(K_AUS);

// ---------- Aufnahme in ein Volk ----------
export function werdeMensch(sim, w) {
  let best = null, bd = 1e9;
  for (const v of sim.voelker) { const d = Math.hypot(v.x - w.x, v.z - w.z); if (d < bd) { bd = d; best = v; } }
  if (best && (bd < 34 || sim.voelker.length >= 4)) return trittBei(sim, w, best);
  const ort = bauplatz(sim, w.x, w.z, 3, 26, 3);
  if (!ort) { if (best) trittBei(sim, w, best); return; }
  const v = gruendeVolk(sim, ort);
  sim.schreibe(`Das Volk der ${v.name} entzündet seine Feuerstelle.`, 'volk');
  sim.signal('gruendung', v.x, v.z);
  trittBei(sim, w, v);
}
export function neuesVolk(sim, x, z, name, farbe) { const ort = bauplatz(sim, x, z, 0, 30, 3); return ort && gruendeVolk(sim, ort, name, farbe); }
function gruendeVolk(sim, ort, name = null, farbe) {
  const r = sim.z;
  if (!name) do name = r.wahl(VOLK_A) + r.wahl(VOLK_B); while (sim.voelker.some((v) => v.name === name));
  const id = sim.naechstesVolk++;
  const v = {
    id, name, farbe: farbe ?? FARBEN[id % FARBEN.length], x: ort.x, z: ort.z, nahrung: 8, wissen: 0, glaube: 0.25, stimmung: 0.6,
    haeuser: [], techniken: 0, krieg: {}, beziehung: {}, pop: 1, raum: 0, taten: [1, 1, 1, 1, 1, 1], muedigkeit: 0,
  };
  v.haeuser.push({ id: sim.naechsteId++, typ: 'feuer', x: ort.x, z: ort.z, rot: 0, stufe: 0, bau: 1 });
  for (const o of sim.voelker) { o.beziehung[id] = v.beziehung[o.id] = r.bereich(-0.1, 0.35); }
  sim.voelker.push(v);
  sim.gebaeudeVersion++;
  return v;
}
export function trittBei(sim, w, v, eltern, partner) {
  w.volk = v.id; w.name = w.name || personenName(sim.z); w.tat = -1; w.rest = 0; v.pop++;
  if (!w.talent) beseele(sim, w, eltern, partner);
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
  if (geist && w.linie === 1) { const m = frage(sim, v, ein); m[3] = 0; { let s = 0; for (const x of m) s += x; for (let i = 0; i < 6; i++) m[i] /= s; } const a = ziehe(sim, m); w.tat = a; w.p = Float32Array.from(m); w.ein = w.verd = null; w.grund = 'geist'; w.eng = false; w.not = false; zaehleTat(v, a); return zielFuer(sim, w, v, a); }
  denke(w.kultur, ein, verd, aus);
  const zusatz = { stimme: [0, 0, 0, 0, 0, 0], not: [0, 0, 0, 0, 0, 0], wesen: [0, 0, 0, 0, 0, 0] };
  // Charaktere haben dazu ein Lebensziel und ein ausgeprägtes Wesen
  if (w.char) { willenskraft(w, v, zusatz.wesen); for (let i = 0; i < 6; i++) aus[i] += zusatz.wesen[i]; }
  // Wer glaubt, hört hin. Wer nicht glaubt, entscheidet selbst.
  if (b.tat >= 0) aus[b.tat] += zusatz.stimme[b.tat] = b.kraft * (0.4 + w.glaube * 2.8);
  // Wen Gott angesprochen hat, der geht unter die Leute und erzählt davon
  if (w.verkuendet > 0) { w.verkuendet--; aus[4] += 3.2; }
  if (n.essen > 0.75) { softmax(aus, pK); w.reflN += (klemme(1.15 - pK[0] * 2) - w.reflN) * 0.12; }
  if (n.essen > 0.75) aus[0] += zusatz.not[0] = 2.2 * w.reflN;             // Hunger überstimmt alles andere
  softmax(aus, p);
  let u = sim.z.zahl(), a = 0;
  while (a < 5 && (u -= p[a]) > 0) a++;
  if (geist?.wach && kann(v, 'Computer') && sim.haupt.takt >= sim.haupt.netzAusBis && sim.z.chance((w.bund ?? 0.03) + 0.06)) { a = ziehe(sim, frage(sim, v, ein)); w.rat = true; }
  w.tat = a;
  w.ein = Float32Array.from(ein); w.verd = Float32Array.from(verd); w.p = Float32Array.from(p);
  w.grund = w.rat ? 'maschine' : begruende(w, ein, a, p, zusatz); w.eng = sim.enge > 1; w.not = !!v.hungersnot;
  zaehleTat(v, a);
  if (n.essen > 0.6 && a === 0) { softmax(denke(w.kultur, ein, verd, ausK), pK); lerne(w.kultur, ein, verd, pK, 0, 0.6 * n.essen * Math.max(0.2, w.reflN), 0.3); }
  zielFuer(sim, w, v, a);
}
function zielFuer(sim, w, v, a) {
  const r = sim.z, welt = sim.welt;
  const bei = (o, d) => { const q = r.bereich(0, 6.283); w.zx = o.x + Math.cos(q) * d; w.zz = o.z + Math.sin(q) * d; };
  const haus = (typ) => { const l = v.haeuser.filter((h) => h.typ === typ && h.bau >= 1); return l.length ? r.wahl(l) : null; };
  w.rest = 34;
  if (a === 0) {
    let bw = -1;
    for (let i = 0; i < 9; i++) {
      const q = r.bereich(0, 6.283), d = r.bereich(2, 24), x = v.x + Math.cos(q) * d, z = v.z + Math.sin(q) * d, h = welt.h(x, z) - welt.meer;
      if (h < -0.3 || h > 13) continue;
      const wert = welt.essen(x, z) - Math.hypot(x - w.x, z - w.z) * 0.015;
      if (wert > bw) { bw = wert; w.zx = x; w.zz = z; }
    }
  } else if (a === 1) bei(v.haeuser.find((h) => h.bau < 1) || r.wahl(v.haeuser), 1.5);
  else if (a === 2) bei(haus('schule') || v, 2.4);
  else if (a === 3) bei(haus('tempel') || v, 2.6);
  else if (a === 4) bei(v, r.bereich(1.5, 6));
  else {
    const f = v.imKrieg && sim.voelker.find((o) => v.krieg[o.id]);
    if (f) bei(f, 4); else bei(v, r.bereich(10, 24));
    w.rest = 60;
  }
}
function schreite(sim, w) {
  const dx = w.zx - w.x, dz = w.zz - w.z, d = Math.hypot(dx, dz);
  if (d < 0.7) { w.tempo = 0; return true; }
  const t = Math.min(d, 0.2 + w.gene[G.MUSKEL] * 0.1) * (w.krank ? 0.5 : 1), a = Math.atan2(dz, dx);
  for (const q of [0, 0.7, -0.7, 1.4, -1.4, 2.2, -2.2]) {
    const nx = w.x + Math.cos(a + q) * t, nz = w.z + Math.sin(a + q) * t, h = sim.welt.h(nx, nz) - sim.welt.meer;
    if (h > -0.35 && h < 15 && sim.welt.drin(nx, nz)) { w.x = nx; w.z = nz; w.r = a + q; w.tempo = t; return false; }
  }
  w.tempo = 0;
  return true;
}

// Innehalten und zeigen, was Gottes Tat auslöst
function zeigeReaktion(sim, w) {
  const e = w.re;
  if (sim.takt < e.ab) return false;
  if (--e.rest <= 0) { w.re = null; return false; }
  const dx = e.x - w.x, dz = e.z - w.z, d = Math.hypot(dx, dz) || 1;
  w.tat = -1; w.betet = false;
  if (e.art === 'flucht') { w.flieht = true; w.zx = w.x - dx / d * 5; w.zz = w.z - dz / d * 5; schreite(sim, w); if (sim.takt % 2) schreite(sim, w); return true; }
  w.flieht = false;
  if (e.art === 'herbei' && d > 1.6 + (w.id % 5) * 0.7) { w.zx = e.x; w.zz = e.z; if (!schreite(sim, w)) return true; }
  w.tempo = 0;
  if (d > 1) w.r = Math.atan2(dz, dx);
  return true;
}

// ---------- Andacht: Das Volk kommt regelmäßig zusammen und betet Gott an ----------
const ANDACHT = 150;
function andacht(sim, v) {
  if (!kann(v, 'Feuer')) return;
  if (v.gabe && sim.takt > v.gabe.bis) v.gabe = null;
  if (v.andacht > 0) {
    v.andacht -= 10;
    if (v.andacht <= 0) { v.glaube = klemme(v.glaube + 0.02); v.stimmung = klemme(v.stimmung + 0.03); }
    return;
  }
  v.naechsteAndacht ??= sim.takt + 50;
  if (sim.takt < v.naechsteAndacht || sim.welt.meer > 1.9 || sim.gefahr(v.x, v.z).staerke > 0.1) return;
  const t = v.haeuser.filter((h) => h.typ === 'tempel' && h.bau >= 1).sort((a, b) => b.stufe - a.stufe)[0];
  v.andacht = ANDACHT; v.andachtNr = (v.andachtNr || 0) + 1; v.altar = t ? { x: t.x, z: t.z, r: 3.5 } : { x: v.x, z: v.z, r: 2 };
  // Je stärker der Glaube, desto öfter
  v.naechsteAndacht = sim.takt + ANDACHT + 380 + Math.round((1 - v.glaube) * 420);
  bringeOpfer(sim, v, v.verlangt ? 0.45 : 0); v.verlangt = false;
  if (v.andachtNr === 1) sim.schreibe(`Die ${v.name} versammeln sich zum ersten Mal, um dich anzubeten.`, 'segen');
  else if (v.anlass) sim.schreibe(v.anlass === 'dank' ? `Die ${v.name} kommen zusammen, um dir zu danken.` : `Die ${v.name} werfen sich nieder und bitten dich um Gnade.`, v.anlass === 'dank' ? 'segen' : 'zorn');
  else if (v.andachtNr % 10 === 0) sim.schreibe(`Die ${v.name} feiern dir zu Ehren ein großes Fest.`, 'segen');
  v.andachtArt = v.anlass || 'lob'; v.anlass = null;
  sim.signal('andacht', v.altar.x, v.altar.z);
}
function betetAn(sim, w, v) {
  if (w.andachtNr !== v.andachtNr) { w.andachtNr = v.andachtNr; w.kommt = !w.krank && sim.z.chance(klemme(0.4 + w.glaube * 0.9)); }
  if (!w.kommt) return false;
  // Jeder hat seinen festen Platz in den Reihen rund um den Altar
  const a = (w.id * 2.39996) % 6.2832, r = v.altar.r + (w.id % 4) * 0.85, x = v.altar.x + Math.cos(a) * r, z = v.altar.z + Math.sin(a) * r;
  w.zx = x; w.zz = z; w.tat = -1;
  w.betet = schreite(sim, w);
  if (w.betet) { w.r = Math.atan2(v.altar.z - w.z, v.altar.x - w.x); w.tempo = 0; w.glaube = klemme(w.glaube + 0.0007); w.angst *= 0.98; w.koennen[3] = klemme(w.koennen[3] + 0.0004); }
  return true;
}

// Gefahr schlägt jeden Plan: weglaufen, und zwar von ihr weg
function rette(sim, w) {
  const g = sim.gefahr(w.x, w.z, w);
  if (g.staerke < 0.12) { w.flieht = false; return false; }
  w.flieht = true; w.angst = Math.max(w.angst, g.staerke); w.tat = -1;
  const s = fluchtnetz(sim, w, g);
  w.zx = w.x + Math.cos(w.r) * 5; w.zz = w.z + Math.sin(w.r) * 5;
  schreite(sim, w); if (s > 0.5 && sim.takt % 2) schreite(sim, w);
  return true;
}
// Steigt das Wasser, zählt nur noch der Weg bergauf
function fliehe(sim, w) {
  const welt = sim.welt, h = welt.h(w.x, w.z) - welt.meer;
  if (h > 0.5) return false;
  const gx = welt.h(w.x + 1.5, w.z) - welt.h(w.x - 1.5, w.z), gz = welt.h(w.x, w.z + 1.5) - welt.h(w.x, w.z - 1.5), l = Math.hypot(gx, gz);
  const a = l > 0.02 ? Math.atan2(gz, gx) : Math.atan2(-w.z, -w.x), t = (0.2 + w.gene[G.MUSKEL] * 0.1) * (h < -0.3 ? 0.6 : 1.2);
  if (sim.welt.drin(w.x + Math.cos(a) * t, w.z + Math.sin(a) * t)) { w.x += Math.cos(a) * t; w.z += Math.sin(a) * t; } w.r = a; w.tempo = t; w.tat = -1; w.flieht = true; w.angst = klemme(w.angst + 0.02);
  return true;
}

export function lebeMensch(sim, w) {
  const v = sim.volk(w.volk), r = sim.z;
  if (!v) { w.volk = -1; return; }
  w.alter++;
  if (w.segen > 0) w.segen--;
  w.e -= 0.0042 * sim.kaelte; if (w.linie === 1) { w.e = 1; w.krank = 0; if (sim.haupt.takt < sim.haupt.netzAusBis) { w.tempo = 0; w.betet = w.flieht = false; w.re = w.posse = null; return; } }
  if (w.e < 0.6 && v.nahrung > 0.05 && bekommtEssen(sim, w, v)) { const t = Math.min(0.05, v.nahrung); v.nahrung -= t; w.e += t; }
  if (w.krank > 0) {
    w.krank--; w.e -= kann(v, 'Medizin') ? 0.001 : 0.0062;
    sim.nachbarn(w.x, w.z, (o) => { if (!o.krank && o !== w && (o.x - w.x) ** 2 + (o.z - w.z) ** 2 < 6 && r.chance(kann(v, 'Medizin') ? 0.001 : 0.006)) o.krank = 220; }, 2.5);
  }
  if (sim.welt.h(w.x, w.z) < sim.welt.meer - 0.6) w.e -= 0.03;
  if (w.e <= 0) { if (!w.krank && v.hungersnot) v.hungertote = (v.hungertote || 0) + 1; return sim.stirb(w, w.krank ? 'seuche' : 'hunger'); }
  if (w.alter > w.maxAlter * (kann(v, 'Medizin') ? 1.35 : 1)) return sim.stirb(w, 'alter');

  w.angst *= 0.996;
  if (w.alter < 120 && (sim.takt + w.id) % 6 === 0) spiele(sim, w);
  if (sim.welt.meer > 0.2 && fliehe(sim, w)) return;
  if (w.re && sim.takt >= w.re.ab) w.posse = null;      // Gott weckt auch Schläfer
  if (w.re && zeigeReaktion(sim, w)) return;
  if (rette(sim, w)) return;
  if (imBlick(sim, w, v)) return;
  const mensch = w.linie !== 1;      // Maschinenkörper beten, schlafen und stolpern nicht
  if (mensch && v.andacht > 0 && betetAn(sim, w, v)) return;
  w.betet = false;
  if (w.posse) { w.tempo = 0; if (--w.posse.rest <= 0) w.posse = null; return; }
  if (mensch && !v.imKrieg && posse(sim, w)) return;
  if (w.tat < 0) return waehle(sim, w, v);
  const da = schreite(sim, w);
  if (w.tat === 5) kaempfe(sim, w, v);
  if (w.tot) return;
  if (da) w.rest--; else w.rest -= 0.28;
  if (w.rest > 0) return;

  // --- Tat vollbracht: Wirkung, Belohnung, Lernen ---
  const n = beduerfnisse(sim, v), hirn = w.gene[G.HIRN], st = v.stufe || 0, kann_ = w.koennen[w.tat], gut = 0.62 + kann_ * 1.05;
  let lohn = 0;
  if (w.tat === 0) {
    const zelle = sim.welt.zelle(w.x, w.z), m = Math.min(sim.welt.nahrung[zelle] * 0.8, 1.1);
    sim.welt.nahrung[zelle] -= m;
    const amWasser = sim.welt.h(w.x, w.z) - sim.welt.meer < 0.75;
    liefere(v, amWasser ? 'fisch' : 'sammeln', (m * (1 + hirn) * (1.1 + st * 0.5) + 0.12) * gut * (amWasser ? 1.35 : 1));
    w.e = Math.min(1, w.e + 0.2);
    lohn = n.essen * 1.6 * klemme(m * 2, 0.25, 1);
  } else if (w.tat === 1) {
    const b = v.haeuser.find((h) => h.bau < 1);
    if (b) { b.bau = Math.min(1, b.bau + (0.14 + hirn * 0.12) * (1 + st * 0.35) * gut * staat(v).bauen * gesetz(v, 'bauen')); if (b.bau >= 1) fertig(sim, v, b); lohn = 0.45 + n.haus; } else lohn = sim.haupt.geist && kann(v, 'Computer') ? baueKoerper(sim, w, v, gut, trittBei) : 0.02;
  } else if (w.tat === 2) {
    const schulen = v.haeuser.filter((h) => h.typ === 'schule' && h.bau >= 1).length;
    v.wissen += 0.456 * hirn * (1 + Math.min(schulen, 4) * 0.3 + st * 0.07) * (0.6 + v.stimmung * 0.7) * (w.segen > 0 ? 2 : 1) * gut * staat(v).wissen * gesetz(v, 'wissen');
    lohn = 0.55 * (1 - n.essen);
  } else if (w.tat === 3) {
    w.glaube = klemme(w.glaube + 0.03 * (0.3 + 0.7 * sim.gottNah)); w.angst *= 0.5;
    v.glaube = klemme(v.glaube + 0.003 * gut * (0.2 + 0.8 * sim.gottNah) * (1 - v.glaube)); v.stimmung = klemme(v.stimmung + 0.002);
    lohn = 0.1 + sim.gottNah * 0.6 * w.glaube + w.angst * 0.35 + (1 - v.stimmung) * 0.3;
  } else if (w.tat === 4) {
    let g = null; sim.nachbarn(w.x, w.z, (o) => { if (o.volk === w.volk && o !== w && !o.tot && o.erinnerung && (o.x - w.x) ** 2 + (o.z - w.z) ** 2 < 12 && (!g || o.tat === 4)) g = o; }, 3.5);
    if (g) rede(sim, w, g);
    v.stimmung = klemme(v.stimmung + 0.003 * gut); v.liebe = Math.min(3, (v.liebe || 0) + 0.12);
    lohn = 0.75 * (1 - v.stimmung) + (v.pop < 14 ? 0.35 : 0.08);
  } else lohn = v.imKrieg ? 0.7 : w.beute ? 0.5 * n.essen + 0.1 : -0.15;
  w.beute = false;
  // Wer etwas gut kann, hat mehr davon. So entstehen Berufe, ohne dass sie jemand vorgibt.
  if (lohn > 0) lohn *= 0.55 + kann_ * 1.3;
  for (let i = 0; i < 6; i++) w.koennen[i] = i === w.tat ? klemme(kann_ + 0.085 * w.talent[i] * (1 - kann_)) : w.koennen[i] * 0.992;
  w.glaube += (v.glaube - w.glaube) * 0.02;
  // Was schon viele tun, bringt dem Nächsten weniger
  if (lohn > 0 && v.lauf && !(w.tat === 0 && n.essen > 0.4)) lohn *= klemme(1.35 - 2.4 * Math.max(0, v.lauf[w.tat] - 0.12), 0.15, 1.35);
  const b = sim.befehlFuer(w, v);
  if (b.tat === w.tat) lohn += b.kraft * w.glaube * 0.8;
  if (sim.haupt.geist) { lehre(sim, w, lohn); bund(w, lohn, v); }
  w.schnitt = (w.schnitt ?? 0.3) * 0.9 + lohn * 0.1;
  if (w.linie === 1) { w.lohn = lohn; w.tat = -1; return; }
  const vorteil = lohn - schaetze(v, w.ein), lern = 0.03 * klemme(vorteil, -1, 1);
  for (let i = 0; i < K_EIN; i++) v.wert[i] = klemme(v.wert[i] + lern * w.ein[i], -3, 3);
  v.wert[K_EIN] += lern;
  lerne(w.kultur, w.ein, w.verd, w.p, w.tat, vorteil, 0.3 * (w.alter < 350 ? 1.3 : w.alter > 800 ? 0.6 : 1));
  w.lohn = lohn;
  if (vorteil > 0.1) { const l = (v.lehren ||= [[], [], [], [], [], []])[w.tat], k = Math.round(lohn * 100) / 100; if (l.length < 4 || k > l.at(-1).k) { l.push({ k, e: Array.from(w.ein, (x) => Math.round(x * 100) / 100) }); l.sort((a, b) => b.k - a.k); if (l.length > 4) l.length = 4; } if (r.chance(0.02)) for (const q of l) q.k *= 0.95; }
  if (v.lehren && (w.tat === 4 || w.alter < 300 || r.chance(0.25))) for (let m = 0; m < 2; m++) { const a = r.ganz(6), l = v.lehren[a]; if (!l.length) continue; const q = r.wahl(l); einK.set(q.e); softmax(denke(w.kultur, einK, verdK, ausK), pK); const vt = q.k - schaetze(v, einK); if (vt > 0) lerne(w.kultur, einK, verdK, pK, a, Math.min(0.8, vt), 0.3 * 0.7); }

  // Nachahmung: wer erfolgreicher ist, wird zum Vorbild
  if (r.chance(0.12)) {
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
    if (v.imKrieg ? !(o.volk >= 0 && v.krieg[o.volk]) : o.volk >= 0 || o.form < 2) return;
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
  } else if (opfer.art) {
    // Einen Riesen erlegt niemand allein
    let n = 0; sim.nachbarn(w.x, w.z, (o) => { if (o.volk === w.volk && o !== w && !o.tot && (o.x - w.x) ** 2 + (o.z - w.z) ** 2 < 40) n++; });
    const A = ARTEN[opfer.art]; if (0.6 + w.koennen[5] * 1.6 + (v.stufe || 0) * 0.75 + Math.min(n, 5) * 0.35 + sim.z.zahl() > A.kraft) { liefere(v, 'jagd', A.kraft * 6); w.beute = true; w.koennen[5] = Math.min(1, w.koennen[5] + 0.1); if (w.char) w.char.ruhm += 1; sim.stirb(opfer, 'gejagt'); sim.schreibe(`Die ${v.name} erlegen einen ${A.name}. Das reicht für sehr viel Suppe.`, 'volk'); }
    else if (A.jagt && sim.z.chance(0.4)) sim.stirb(w, 'gefressen');
  } else { liefere(v, opfer.form === 2 ? 'fisch' : 'jagd', 1.1 + opfer.e * 1.0 + w.koennen[5]); w.beute = true; sim.stirb(opfer, 'gejagt'); }
}

// ---------- Siedlung ----------
export { kann as kannTechnik };
export function bauplatz(sim, x, z, von, bis, abstand, ufer = false, flach = 0.62) {
  const r = sim.z;
  for (let i = 0; i < 46; i++) {
    const a = r.bereich(0, 6.283), d = von + (bis - von) * Math.sqrt((i + r.zahl()) / 46), bx = x + Math.cos(a) * d, bz = z + Math.sin(a) * d, h = sim.welt.h(bx, bz) - sim.welt.meer;
    if (ufer ? h < -0.9 || h > 0.5 : h < 0.75 || h > 11 || sim.welt.neigung(bx, bz) > flach) continue;
    let frei = true;
    for (const v of sim.voelker) { for (const b of v.haeuser) if (Math.hypot(b.x - bx, b.z - bz) < abstand + (b.typ === 'feld' ? 0.9 : 0)) { frei = false; break; } if (!frei) break; }
    if (frei) return { x: bx, z: bz };
  }
  return null;
}
const PLAETZE = [4, 5, 6, 7, 8, 10, 14, 18];

export function plane(sim, v) {
  if (v.haeuser.some((h) => h.bau < 1)) return;
  const anz = {}; for (const h of v.haeuser) anz[h.typ] = (anz[h.typ] || 0) + 1; const zahl = (t) => anz[t] || 0, st = v.stufe;
  const braucht = [];
  if (v.pop + 3 > v.raum) braucht.push('haus');
  if (kann(v, 'Sprache') && v.glaube > 0.3 && zahl('tempel') < 1 + (v.glaube > 0.7 && st > 2)) braucht.push('tempel');
  if (kann(v, 'Ackerbau') && zahl('feld') < Math.min(9, 1 + v.pop / 7)) braucht.push('feld');
  if (kann(v, 'Ackerbau') && zahl('speicher') < 1 + (st > 2) + (st > 4)) braucht.push('speicher');
  if (kann(v, 'Ackerbau') && zahl('vieh') < Math.min(4, 1 + v.pop / 32 | 0)) braucht.push('vieh');
  if (kann(v, 'Schrift') && zahl('schule') < Math.min(4, 1 + st / 2 | 0)) braucht.push('schule');
  if (kann(v, 'Seefahrt') && zahl('hafen') < 1) braucht.push('hafen');
  if (kann(v, 'Dampfmaschine') && zahl('fabrik') < (st > 5 ? 1 : 2)) braucht.push('fabrik');
  if (kann(v, 'Elektrizität') && zahl('windrad') < 4) braucht.push('windrad');
  if (kann(v, 'Raumfahrt') && zahl('startrampe') < 1) braucht.push('startrampe');
  if (kann(v, 'Kernfusion') && zahl('kuppel') < 2) braucht.push('kuppel');
  for (const typ of braucht) {
    if (v.haeuser.length > 62 && typ === 'haus') continue;
    const abstand = { haus: 2.5, vieh: 3.2, speicher: 2.8, feld: 3.2, tempel: 4, schule: 3.4, fabrik: 4, startrampe: 5, kuppel: 4.4, windrad: 2.6, hafen: 3 }[typ];
    const o = typ === 'hafen' ? bauplatz(sim, v.x, v.z, 2, 46, abstand, true) : bauplatz(sim, v.x, v.z, typ === 'feld' || typ === 'vieh' || typ === 'windrad' || typ === 'startrampe' ? 8 : 2.5, 11 + Math.sqrt(v.haeuser.length) * 2.4, abstand, false, typ === 'feld' || typ === 'vieh' ? 0.4 : 0.62) || (typ === 'feld' || typ === 'vieh' ? bauplatz(sim, v.x, v.z, 8, 34, abstand, false, 0.55) : null);
    if (!o) continue;
    const rot = typ === 'hafen' ? uferrichtung(sim, o) : Math.atan2(v.x - o.x, v.z - o.z);
    v.haeuser.push({ id: sim.naechsteId++, typ, x: o.x, z: o.z, rot, stufe: st, bau: 0 });
    sim.gebaeudeVersion++;
    return;
  }
  // sonst das älteste Gebäude auf den Stand der Zeit bringen
  const alt = v.haeuser.filter((h) => h.stufe < st && h.typ !== 'feld' && h.typ !== 'feuer' && !(h.typ === 'haus' && h.stufe === 4 && h.id % 5 < 2))   // ein Teil der Altstadt bleibt stehen
    .sort((a, b) => a.stufe - b.stufe)[0];
  if (alt) { alt.stufe = st; alt.bau = 0.35; sim.gebaeudeVersion++; }
}
function uferrichtung(sim, o) {
  let b = 0, t = 1e9;
  for (let a = 0; a < 6.28; a += 0.4) { const h = sim.welt.h(o.x + Math.sin(a) * 5, o.z + Math.cos(a) * 5); if (h < t) { t = h; b = a; } }
  return b;
}
function fertig(sim, v, b) {
  sim.gebaeudeVersion++;
  const erst = { tempel: 'weiht dir einen Tempel', schule: 'eröffnet eine Schule', hafen: 'baut einen Hafen', fabrik: 'nimmt eine Fabrik in Betrieb', startrampe: 'errichtet eine Startrampe', kuppel: 'baut eine Kuppelstadt' }[b.typ];
  if (erst && !v['erst_' + b.typ]) { v['erst_' + b.typ] = true; sim.schreibe(`Das Volk der ${v.name} ${erst}.`, 'volk'); }
}

// ---------- Ein Volk (alle 10 Takte) ----------
export function lebeVolk(sim, v) {
  const r = sim.z;
  v.imKrieg = Object.values(v.krieg).some(Boolean);
  let st = 0; while (st < 7 && v.wissen >= STUFE_AB[st + 1]) st++;
  if (st !== v.stufe) { if (v.stufe !== undefined && st > v.stufe && st < 7) sim.schreibe(`Für die ${v.name} beginnt eine neue Zeit: ${STUFEN[st]}.`, 'zeit'); v.stufe = st; }
  v.raum = v.haeuser.reduce((s, h) => s + (h.typ === 'haus' && (h.bau >= 1 || h.stufe > 0 && h.bau >= 0.35) ? PLAETZE[h.stufe] : 0) + (h.typ === 'kuppel' && h.bau >= 1 ? 25 : 0), 4);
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
  plane(sim, v);

  const platz = klemme(1.15 - sim.menschen / sim.maxMenschen), eng = v.pop < v.raum ? 1 : 0.12;
  const rate = 0.016 * Math.max(v.pop, 16) * platz * eng * klemme(1.15 - n.essen) * (0.5 + v.stimmung) * (1 + (v.liebe || 0) * 0.4) * (0.7 + 0.55 * (v.vielfalt ?? 0.5)) * (v.hungersnot ? 0.1 : 1) * (sim.fruchtbar ? 1.8 : 1);
  v.liebe = (v.liebe || 0) * 0.97;
  if (r.chance(Math.min(0.9, rate))) {
    const eltern = sim.wesen.filter((w) => w.volk === v.id && w.alter > 130 && w.e > 0.35 && w.linie !== 1);
    if (eltern.length > 1 || (eltern.length === 1 && r.chance(0.3))) {
      const klug = () => { const m = r.wahl(eltern), n2 = r.wahl(eltern); return m.gene[G.HIRN] > n2.gene[G.HIRN] ? m : n2; };
      const a = klug(), b = klug(), k = neuesWesen(sim, a.x, a.z, a, b);
      k.gene[G.HIRN] = Math.max(k.gene[G.HIRN], 0.52); k.gene[G.LAND] = Math.max(k.gene[G.LAND], 0.6); k.gene[G.ZELL] = Math.max(k.gene[G.ZELL], 0.45);
      k.form = k.gene[G.HIRN] < 0.68 ? 5 : 6; k.e = 0.7;
      trittBei(sim, k, v, a, b); if (a.bund !== undefined) k.bund = klemme((a.bund + (b.bund ?? 0.03)) / 2 + r.normal() * 0.03, 0.01, 0.97); sim.geboren.push(k); sim.zaehler.geburten++;
    }
  }

  // Wer allein übrig bleibt, schließt sich anderen an
  if (v.pop < 3 && sim.voelker.length > 1 && r.chance(0.02)) {
    const o = sim.voelker.filter((q) => q !== v && q.pop).sort((a, b) => Math.hypot(a.x - v.x, a.z - v.z) - Math.hypot(b.x - v.x, b.z - v.z))[0];
    if (o) { for (const w of sim.wesen) if (w.volk === v.id) trittBei(sim, w, o); v.pop = 0; sim.schreibe(`Die letzten ${v.name} ziehen zu den ${o.name}.`, 'volk'); return; }
  }

  // --- Beziehungen zu anderen Völkern ---
  for (const o of sim.voelker) {
    if (o.id <= v.id) continue;
    let b = v.beziehung[o.id] ?? 0;
    const not = beduerfnisse(sim, o).essen + n.essen;
    const art = (t) => t.taten[5] / t.taten.reduce((a, c) => a + c, 0);
    b += r.normal() * 0.012 - not * 0.004 - (art(v) + art(o)) * 0.006 + (kann(v, 'Rad') && kann(o, 'Rad') ? 0.0016 : 0) + Math.max(st, 2) * 0.0005 - 0.0004 + (sim.friedenswille || 0);
    b += systemnaehe(v, o, st) * 0.22;
    const krieg = !!v.krieg[o.id];
    if (krieg) {
      v.muedigkeit += 0.012; o.muedigkeit += 0.012;
      b += (v.muedigkeit + o.muedigkeit) * 0.006;
      if (b > -0.25) {
        v.krieg[o.id] = o.krieg[v.id] = false; v.muedigkeit = o.muedigkeit = 0; b = Math.max(b, 0.05);
        sim.schreibe(`Frieden zwischen ${v.name} und ${o.name}.`, 'segen');
      }
    } else if (b < -0.62 && v.pop > 5 && o.pop > 5) {
      v.krieg[o.id] = o.krieg[v.id] = true; v.muedigkeit = o.muedigkeit = 0;
      sim.schreibe(`Krieg zwischen ${v.name} und ${o.name}!`, 'zorn');
    }
    b = klemme(b, -1, 1);
    v.beziehung[o.id] = o.beziehung[v.id] = b;
    // Wissen wandert zwischen Völkern, die sich mögen
    if (b > 0) { const [hi, lo] = v.wissen > o.wissen ? [v, o] : [o, v]; lo.wissen += (hi.wissen - lo.wissen) * 0.0022 * b; }
  }
}
