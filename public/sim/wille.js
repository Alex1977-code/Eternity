// Göttlicher Wille: Taten, die Menschen, Völker, Tiere und Schicksale lenken statt das Wetter. Dazu Ergänzungen für Segen, Gewalten und Natur.
// Wer gehorcht, entscheidet jeder selbst: Glaube, Wesen, Lage und der Überdruss an zu viel Lenkung. Nichts davon ist nur Text, alles färbt
// Entscheidung (neigung) und Belohnung (lohn) des Kultur-Netzes, deshalb bleiben Gewohnheiten auch nach dem Gebot.
// Gottes Taten würfeln mit sim.z. Alles Selbständige zieht aus einem eigenen Strom (Saat und Takt), damit die Welt ohne Taten genau so läuft wie zuvor.
import { schritt } from './wege.js';
import { gehtempo, renntempo, WEGDAUER } from './tempo.js';
import { Zufall, klemme, weich } from './zufall.js';
import { gross, verluste, ortFall, ortMit, menschen, stueck } from './grammatik.js';
import { G } from './gene.js';
import { neuesWesen } from './leben.js';
import { trittBei } from './volk.js';
import { ziehAus, baustelle, reiseweg, landweg } from './siedlung.js';
import { berufe, hoereGott, voller } from './charakter.js';
import { ARTEN } from './saurier.js';
import { merke, staerke } from './seele.js';
import { I, streu, zug, erfahre } from './persoenlichkeit.js';
import { wecke } from './tagesablauf.js';
import { B as BAND, koennten, verwandt, werdePaar, trenne, streite, aendere, erlebnis, finde, ERWACHSEN } from './beziehungen.js';
import { WILLE_TATEN, WILLE_MEHR, WILLE_MEHR_TEXT, GEBOTE, TRAEUME, IDEEN, RICHTUNG } from './willetexte.js';
import { WILLE_SPRUCH, WILLE_ANDERE, WILLE_NACHWORT, WILLE_MERKE, GEBOT_LOB, MURREN, ENTFALTET, TIERISCH, ZURUECK, VERWIRRT, GOLDGIER, GARTENRUHE, BADEWETTER, DEUTUNGEN, WILLE_ANTWORT, WILLE_AUSRUF } from './willesprueche.js';

export const MAX_GEBOTE = 3, MAX_GAERTEN = 3, TOTE = 16, TAG = 100;      // TAG: Takte je Tag, nach denen der siebte gezählt wird
const VERGESSEN = 4500;                                                  // so lange lässt sich jemand zurückholen

// ---------- Zustand (wird mitgespeichert) ----------
// gebote, frei und lenk gelten für die ganze Erde und stehen bei der Insel (sim.haupt), alles andere je Schauplatz.
// leute: was einzelne Figuren gerade tragen, nach id. So bleiben die Felder der Wesen, wie sie sind.
const zustand = (sim) => (sim.goettlich ||= { nr: 0, gebote: [], frei: false, lenk: 0, worte: 0, leute: {}, auser: 0, prophet: {}, bund: [], tote: [], gaerten: [], gier: {}, reue: {}, auslese: [], verwirrt: 0, wissen: {}, ab: 2600, letzte: null });
const oben = (sim) => zustand(sim.haupt);
const bei = (g, id) => (g.leute[id] ||= {});
const stufe3 = (v) => ((v?.stufe || 0) < 1 ? 0 : v.stufe < 4 ? 1 : 2);
const stufe4 = (v) => { const s = v?.stufe || 0; return s < 1 ? 0 : s < 4 ? 1 : s < 6 ? 2 : 3; };
const mensch = (w) => w.volk >= 0 && !w.tot && w.koennen && w.linie !== 1;
const strom = (sim, salz) => new Zufall((Math.imul(sim.saat | 0, 1597334677) ^ Math.imul(sim.takt + 7, 812015623) ^ Math.imul(salz * 64 + (sim.ort ?? -1) + 2, 958689371)) >>> 0);
const weiblich = (w) => (w.char ? !!w.char.frau : (w.id * 2654435761 >>> 0) % 2 === 1);
const fuelle = (t, w) => (w && t.includes('{') ? t.replaceAll('{N}', w.name).replaceAll('{er}', weiblich(w) ? 'sie' : 'er').replaceAll('{Er}', weiblich(w) ? 'Sie' : 'Er').replaceAll('{ihn}', weiblich(w) ? 'sie' : 'ihn').replaceAll('{sein}', weiblich(w) ? 'ihr' : 'sein') : t);
const sage = (sim, w, text, dauer = 90) => { w.sagt = { text, bis: sim.takt + dauer }; };
const abst = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
const aufzaehlung = (l) => (l.length > 1 ? `${l.slice(0, -1).join(', ')} und ${l.at(-1)}` : l[0] || '');
const glatt = (t) => t.toLowerCase().replace(/ä/g, 'ae').replace(/ö/g, 'oe').replace(/ü/g, 'ue').replace(/ß/g, 'ss');
const tagebuch = (sim, w, text) => { if (!w.char) return; const t = w.char.tagebuch; t.push({ jahr: sim.jahr, text }); if (t.length > 12) t.splice(1, 1); };
const paar = (sim, v, o, b) => { v.beziehung[o.id] = o.beziehung[v.id] = klemme(b, -1, 1); };

// ---------- Für Oberfläche und Darstellung ----------
export const geltende = (sim) => oben(sim).gebote.map((q) => ({ ...q, ...GEBOTE[q.art] }));
export const istFrei = (sim) => oben(sim).frei;
export const murren = (sim) => murrt(oben(sim));
const murrt = (h) => (h.frei ? 0 : weich(0.45, 1.6, h.lenk));
export const verstorbene = (sim) => zustand(sim).tote.filter((t) => sim.takt - t.takt < VERGESSEN).slice().reverse();
export const schicksal = (sim, w) => { const g = sim.goettlich, p = g?.leute[w.id]; return { auserwaehlt: !!g && g.auser === w.id, prophet: !!p?.prophet, tier: p?.tier || null, mutig: !!p?.mut, zurueck: !!p?.zurueck, traum: !!p?.traum, idee: !!p?.idee }; };
export const alsTier = (sim, w) => (w.volk >= 0 && sim.goettlich?.leute[w.id]?.tier) || null;
const TOD = { alter: 'starb in hohem Alter', hunger: 'verhungerte', seuche: 'starb am Fieber', krieg: 'fiel im Krieg', blitz: 'wurde vom Blitz getroffen', gefressen: 'wurde gefressen', feuer: 'kam im Feuer um', lawine: 'wurde vom Schnee begraben', tsunami: 'ertrank in der Welle', sturm: 'nahm der Sturm mit', aufstand: 'starb im Aufstand', brand: 'kam im Feuer um', ertrunken: 'ertrank', unfall: 'starb bei einem Unglück' };
export const todesart = (t) => TOD[t.grund] || 'kam ums Leben';
// Wie viele halten sich daran? [folgen, legen aus, brechen heimlich, kümmern sich nicht]
export function befolgung(sim, art) {
  const z = [0, 0, 0, 0], q = oben(sim).gebote.find((o) => o.art === art); if (!q) return z;
  for (const w of sim.wesen) if (mensch(w)) { const v = sim.volk(w.volk); if (v) z[[3, 2, 1, 0][haltung(sim, w, v, q) + 1]]++; }
  return z;
}

// ---------- Gehorsam ----------
// Wie sehr hört dieser Mensch auf den Himmel? 0 bis 0,97
export function gehorsam(sim, w, v) {
  const g = zustand(sim), h = oben(sim);
  return klemme(0.04 + w.glaube * 0.8 + (w.angst || 0) * 0.1 + (zug(w, I.TREUE) - 50) * 0.003 + (v.gottesbild || 0) * 0.12 - murrt(h) * 0.45 + (g.prophet[v.id] ? 0.08 : 0) + (g.reue[v.id] > sim.takt ? 0.15 : 0), 0, 0.97);
}
// Was dagegen spricht: Lage und Wesen
const SCHWER = {
  teilen: (w, v) => (100 - zug(w, I.GUETE)) * 0.002 + (w.e < 0.35 ? 0.1 : 0), ruhe: (w) => (zug(w, I.FLEISS) - 50) * 0.004 + (w.char ? zug(w, I.EHRGEIZ) * 0.001 : 0), frieden: (w, v) => w.koennen[5] * 0.3 + (v.imKrieg ? 0.08 : 0) - (zug(w, I.GUETE) - 50) * 0.003, tiere: (w, v) => w.koennen[5] * 0.35 + (v.hungersnot ? 0.4 : 0),
  lernen: (w) => w.alter > 800 ? 0.18 : 0.02, wahrheit: (w) => 0.12 + zug(w, I.EHRGEIZ) * 0.0015, bauen: (w) => (50 - zug(w, I.FLEISS)) * 0.003, lachen: (w) => (50 - zug(w, I.FROHSINN)) * 0.004,
};
// 2 folgt, 1 legt es aus, 0 bricht es heimlich, -1 kümmert sich nicht. Jeder Mensch bleibt bei einem Gebot derselbe, solange sich an Glaube und Lage nichts ändert.
export function haltung(sim, w, v, q) {
  const u = streu(w.id, q.nr * 97 + 13, sim.haupt.saat | 0), x = gehorsam(sim, w, v) - SCHWER[q.art](w, v);
  return u < x * 0.88 ? 2 : u < x * 0.88 + 0.1 ? 1 : w.glaube > 0.28 || w.angst > 0.5 ? 0 : -1;
}
const MASZ = [0, 0, 0.45, 1], mass = (sim, w, v, q) => MASZ[haltung(sim, w, v, q) + 1];
export const siebterTag = (sim) => Math.floor(sim.takt / TAG) % 7 === 6;

// Neigung je Tätigkeit: Nahrung, Bauen, Forschen, Beten, Gemeinschaft, Kämpfen und Jagen
const GEBOT_TAT = { teilen: [0.5, 0, 0, 0, 0.35, 0], ruhe: null, frieden: [0.1, 0.1, 0, 0, 0.5, 0], tiere: [0.3, 0, 0, 0, 0, 0], lernen: [0, 0, 1.15, 0, 0, 0], wahrheit: [0, 0, 0.15, 0, 0.2, 0], bauen: [0, 1.0, 0, 0, 0.1, 0], lachen: [0, 0, 0, 0, 0.7, 0] };
const N = new Float32Array(6);
// Aus waehle() in volk.js: Was schiebt der Himmel gerade in diesen Menschen? null: nichts
export function neigung(sim, w, v) {
  const g = sim.goettlich, h = sim.haupt.goettlich; if (!g || !h) return null; let an = false; N.fill(0);
  if (!h.frei) for (const q of h.gebote) {
    const f = mass(sim, w, v, q); if (!f) continue; an = true;
    if (q.art === 'ruhe') { if (siebterTag(sim)) { N[4] += 4.2 * f; N[3] += 0.4 * f; N[0] -= 0.6 * f; N[1] -= 3.4 * f; N[2] -= 3 * f; N[5] -= 3.4 * f; } continue; }
    const t = GEBOT_TAT[q.art]; for (let i = 0; i < 6; i++) N[i] += t[i] * f; if (q.art === 'frieden' && v.imKrieg) N[5] -= 3.2 * f; else if (q.art === 'tiere' && !v.imKrieg) N[5] -= 2.6 * f;
  } else { N[staerke(w)] += 0.55; an = true; }
  const p = g.leute[w.id];
  if (p) { an = true; if (p.traum && p.traum.bis > sim.takt && !(p.schlaf > sim.takt)) N[p.traum.tat] += 3.2; if (p.idee > sim.takt) N[2] += 1.6; if (p.mut > sim.takt) { N[5] += 0.5; N[1] += 0.3; } if (p.prophet) N[3] += 0.8; }
  if (g.gier[v.id] > sim.takt) { an = true; N[0] -= 2; N[1] -= 0.4; N[4] += 0.9; }
  if (sim.hitze > 0.2) { an = true; N[1] -= 2.2 * sim.hitze; N[5] -= 1.2 * sim.hitze; N[4] += 0.9 * sim.hitze; }
  if (sim.laub > 0.2) { an = true; N[2] += 0.4; N[0] += 0.2; } if (sim.mittsommer > 0.2) { an = true; N[1] += 0.45; N[2] += 0.25; }
  return an ? N : null;
}
// Aus lebeMensch(): Wer sich nach dem Gebot richtet, hat ein gutes Gefühl dabei. Daraus lernt das Netz, und es behält es.
export function lohn(sim, w, v, tat) {
  const h = sim.haupt.goettlich; if (!h) return 0; let x = 0;
  if (h.frei) return w.koennen[tat] > 0.35 ? 0.12 : 0.03;
  for (const q of h.gebote) {
    const f = mass(sim, w, v, q); if (!f) continue; const a = q.art;
    if (a === 'lernen') x += tat === 2 ? 0.3 * f : 0; else if (a === 'bauen') x += tat === 1 ? 0.25 * f : 0; else if (a === 'teilen') x += tat === 0 || tat === 4 ? 0.12 * f : 0;
    else if (a === 'frieden') x += tat === 5 && v.imKrieg ? -0.8 * f : tat === 4 ? 0.12 * f : 0; else if (a === 'tiere') x += tat === 5 && !v.imKrieg ? -0.6 * f : 0; else if (a === 'lachen') x += tat === 4 ? 0.15 * f : 0; else if (a === 'ruhe') x += siebterTag(sim) && tat === 4 ? 0.2 * f : 0;
  }
  const p = sim.goettlich?.leute[w.id]; if (p) { if (p.idee > sim.takt && tat === 2) x += 0.4; if (p.traum?.bis > sim.takt && p.traum.tat === tat) x += 0.35; }
  return x;
}

// ---------- Tod und Schutz ----------
// Aus stirb() in simulation.js, nur für Menschen. true: Dieser Mensch stirbt jetzt nicht
export function bewahre(sim, w, grund) {
  const g = zustand(sim);
  if (g.auser === w.id && grund !== 'alter') {
    w.e = Math.max(w.e, 0.6); w.krank = 0; w.angst = 0; const p = bei(g, w.id);
    if (!(p.gerettet > sim.takt)) { p.gerettet = sim.takt + 400; sim.schreibe(`${voller(w)} ${{ hunger: 'findet im letzten Moment einen Korb Brot. Er stand einfach da.', krieg: 'stolpert, und der Speer fliegt darüber hinweg.', blitz: 'steht mitten im Blitz und riecht nur leicht nach Toast.', gefressen: 'wird verschluckt und wieder ausgespuckt. Kommentar des Tiers: keiner.', seuche: 'niest zweimal und ist gesund.' }[grund] || 'kommt davon. Alle anderen fragen sich, wie.'}`, 'wille'); sage(sim, w, WILLE_SPRUCH.auserwaehlt[stufe3(sim.volk(w.volk))][2]); sim.signal('bewahrt', w.x, w.z, { id: w.id }); }
    return true;
  }
  if ((grund === 'krieg' || grund === 'gefressen') && g.gaerten.length && g.gaerten.some((q) => abst(q, w) < q.r)) { w.angst = 0; return true; }      // Im Garten tut niemand jemandem etwas
  if (g.leute[w.id]?.zug && (grund === 'hunger' || grund === 'tsunami')) { w.e = 0.4; return true; }
  if (w.linie === 1 || !w.koennen) return false;
  if (g.auser === w.id) g.auser = 0;
  const r2 = (a, n = 1000) => Array.from(a, (x) => Math.round(x * n) / n);
  g.tote.push({ id: w.id, name: w.name, volk: w.volk, x: +w.x.toFixed(2), z: +w.z.toFixed(2), grund, takt: sim.takt, alter: w.alter, maxAlter: w.maxAlter, gene: r2(w.gene), talent: r2(w.talent), koennen: r2(w.koennen), glaube: +(w.glaube || 0).toFixed(3), erinnerung: (w.erinnerung || []).map((e) => ({ ...e })), kultur: r2(w.kultur), sippe: w.sippe, gen: w.gen, mutter: w.mutter, char: w.char ? JSON.parse(JSON.stringify(w.char)) : null, ich: w.ich ? Array.from(w.ich) : null });
  // Die letzten fünf in jedem Fall, dahinter bleiben bekannte Gesichter länger im Gedächtnis als andere
  if (g.tote.length > TOTE) { const i = g.tote.slice(0, -5).findIndex((t) => !t.char || sim.takt - t.takt > VERGESSEN); g.tote.splice(i < 0 ? 0 : i, 1); }
  return false;
}

// ---------- Geführte Figuren ----------
// Aus lebeMensch(): Wer schläft und träumt, als Schaf grast, im Schnee steckt oder über den Meeresgrund läuft, entscheidet gerade nichts selbst
export function gefuehrt(sim, w) {
  const g = sim.goettlich, p = g && g.leute[w.id]; if (!p) return false;
  if (p.mut > sim.takt && w.angst > 0.12) w.angst = 0.12;
  if (p.schnee) { w.tempo = 0; w.tat = -1; w.re = null; w.betet = false; w.posse = null; return true; }
  if (p.schlaf > sim.takt) { w.tempo = 0; w.tat = -1; w.re = null; w.betet = false; if (!w.posse) w.posse = { art: 'schlaf', rest: 9999, text: 'Zzz …' }; return true; }
  if (p.tier) { weide(sim, w, p); return true; }
  if (p.zug) return pilgere(sim, g, w, p);
  if (p.umzug) return zieheUm(sim, w, p);
  return false;
}
// Mit Sack und Pack in die neue Heimat, über die Straße, wenn es eine gibt
function zieheUm(sim, w, p) {
  const u = p.umzug, z = u.weg[0]; if (!z || sim.takt > u.bis) { delete p.umzug; return false; } if (sim.gefahr(w.x, w.z, w).staerke > 0.12) return false;
  w.tat = -1; w.betet = w.flieht = false; w.re = w.posse = null; const da = gehe(sim, w, z[0], z[1], gehtempo(w) * 1.15, !!z[2]); if (da || Math.hypot(z[0] - w.x, z[1] - w.z) < 1.2) { u.weg.shift(); if (!u.weg.length) { delete p.umzug; sage(sim, w, ['Sind wir da? Wir sind da! Wo ist das Bett?', 'Hier ist ja gar nichts! Herrlich!', 'Ich nehme das Zimmer mit Meerblick. Alles ist Meerblick.'][w.id % 3], 80); } } return true;
}
const begehbar = (sim, x, z) => { const h = sim.welt.h(x, z) - sim.welt.meer; return h > 0.1 && h < 14 && sim.welt.drin(x, z); };
function weide(sim, w, p) {
  w.tat = -1; w.betet = w.flieht = false; w.re = w.posse = null; w.e = Math.max(w.e, 0.7); w.angst = 0; const k = sim.takt + w.id * 13, u = Math.floor(k / 46);
  if (k % 46 > 20) { w.tempo = 0; return; } const a = streu(w.id, u, 5) * 6.283; w.r += Math.atan2(Math.sin(a - w.r), Math.cos(a - w.r)) * 0.12;
  const x = w.x + Math.cos(w.r) * 0.09, z = w.z + Math.sin(w.r) * 0.09; if (begehbar(sim, x, z)) { w.x = x; w.z = z; w.tempo = 0.09; } else { w.r += 0.6; w.tempo = 0; }
}
// Ein Schritt zum Ziel, frei: der Weg führt über trockenen Meeresgrund
function gehe(sim, w, x, z, t, frei) {
  if (!frei) return schritt(sim, w, x, z, t, 0.4);
  const dx = x - w.x, dz = z - w.z, d = Math.hypot(dx, dz); if (d < 0.4) { w.tempo = 0; return true; } const s = Math.min(d, t);
  w.x += dx / d * s; w.z += dz / d * s; w.r = Math.atan2(dz, dx); w.tempo = s; return false;
}
// Hin bis ans Ende des Wegs, schauen, sammeln, zurück
function pilgere(sim, g, w, p) {
  const e = sim.effekte.find((o) => o.typ === 'meerteilen'), q = p.zug; w.tat = -1; w.re = null; w.betet = w.flieht = false; w.posse = null;
  if (!e) { fertig(sim, w, p, q.s > 0 && sim.welt.h(w.x, w.z) < sim.welt.meer); return false; }
  const s0 = (w.x - e.x) * e.dx + (w.z - e.z) * e.dz, eilig = e.rest < 80, quer = q.quer, punkt = (s) => [e.x + e.dx * s - e.dz * quer, e.z + e.dz * s + e.dx * quer];
  if (s0 > 0.5) w.e = Math.max(w.e, 0.5);      // Der Grund ist trocken
  // Das Meer steht nur kurz offen: Jeder geht so schnell, wie es für den Weg bis ans Ende und zurück nötig ist, die mit dem weiten Weg rennen. 110: Dann ist es wieder zu, dazu die Zeit zum Schauen
  const auf = e.dauer - e.rest < 34, eile = (weg) => klemme(weg * 1.15 / Math.max(1, e.rest - 110), gehtempo(w), renntempo(w) * 1.1);
  if (q.s === 0) { const [x, z] = punkt(-1.5); if (eilig || sim.takt > q.bis) { delete p.zug; return false; } if (gehe(sim, w, x, z, eile(Math.hypot(x - w.x, z - w.z) + 2 * q.weit + 4), false) && !auf) q.s = 1; }
  else if (q.s === 1) { const [x, z] = punkt(q.weit); if (gehe(sim, w, x, z, eile(2 * q.weit - s0 + 2.5), true)) { q.s = 2; q.warte = 24; } if (eilig) q.s = 3; }
  else if (q.s === 2) { w.tempo = 0; w.r = Math.atan2(e.dx * (quer > 0 ? 1 : -1), -e.dz * (quer > 0 ? 1 : -1)); if (--q.warte <= 0 || eilig) q.s = 3; }
  else { const [x, z] = punkt(-2.5); if (gehe(sim, w, x, z, eilig ? 0.5 : klemme((s0 + 2.5) / Math.max(1, e.rest - 80), gehtempo(w), renntempo(w)), true)) fertig(sim, w, p, false); }      // Kommt das Wasser zurück, wird gerannt
  return true;
}
function fertig(sim, w, p, nass) {
  const v = sim.volk(w.volk), q = p.zug; delete p.zug; if (nass) { w.x = q.x; w.z = q.z; w.px = w.x; w.pz = w.z; sage(sim, w, 'Ich bin ein bisschen nass. Von allen Seiten.'); }
  if (q.s > 1 && v) { v.nahrung += 0.6; v.wissen += 1.5 + v.wissen * 0.0006; w.koennen[2] = klemme(w.koennen[2] + 0.05); if (w.ich) erfahre(w, 'himmel', 0.8); if (!nass) sage(sim, w, ['Ich habe Muscheln! Und diesen Schuh!', 'Da unten wohnt jemand. Er hat geguckt.', 'Ich war am Grund. Er ist matschig und wunderschön.'][w.id % 3]); }
}

// ---------- Ziele finden ----------
const nah = (sim, x, z, weit, f) => { let b = null, bd = weit; for (const w of sim.wesen) if (!w.tot && f(w)) { const d = Math.hypot(w.x - x, w.z - z); if (d < bd) { bd = d; b = w; } } return b; };
const benannt = (sim, name) => { const n = glatt(name); return sim.wesen.find((w) => w.name && !w.tot && glatt(w.name) === n) || null; };
const volkNamens = (sim, name) => { const n = glatt(name).replace(/^die /, ''); return sim.voelker.find((v) => { const k = glatt(v.name); return k === n || `${k}n` === n || `${k}s` === n; }) || null; };
const NIEMAND = 'Es gibt noch keine Menschen. Dein Wille findet niemanden, der ihn hören könnte.';
// Eine Figur: ausgewählt, beim Namen genannt, angetippt oder die nächste. Text: so geht es nicht
function figur(sim, x, z, ziel) {
  if (!sim.wesen.some(mensch)) return NIEMAND;
  let w = ziel.wesen ? sim.wesen.find((o) => o.id === ziel.wesen && !o.tot) : null; if (!w && ziel.namen?.[0]) { w = benannt(sim, ziel.namen[0]); if (!w) return `Niemand hier heißt ${ziel.namen[0][0].toUpperCase()}${ziel.namen[0].slice(1)}.`; }
  if (ziel.wesen && !w) return 'Diese Figur lebt nicht mehr.'; w ||= nah(sim, x, z, 1e9, ziel.erwachsen ? (o) => mensch(o) && o.alter >= ERWACHSEN : mensch) || nah(sim, x, z, 1e9, mensch);
  if (w.volk < 0) return 'Das geht nur bei Menschen. Das Tier schaut dich ratlos an.'; if (w.linie === 1) return `${w.name} ist ein Maschinenkörper. Dein Wille prallt freundlich ab.`; return w;
}
function zwei(sim, x, z, ziel) {
  if (ziel.namen?.length > 1 && !ziel.wesen) { const l = ziel.namen.map((n) => benannt(sim, n)); const i = l.indexOf(null); if (i >= 0) return `Niemand hier heißt ${ziel.namen[i][0].toUpperCase()}${ziel.namen[i].slice(1)}.`; ziel = { wesen: l[0].id, zweites: l[1].id }; }
  const a = figur(sim, x, z, ziel); if (typeof a === 'string') return a;
  let b = ziel.zweites ? sim.wesen.find((o) => o.id === ziel.zweites && !o.tot) : null; if (ziel.zweites && !b) return 'Die zweite Figur lebt nicht mehr.';
  b ||= nah(sim, a.x, a.z, 1e9, (o) => o !== a && mensch(o) && (!ziel.erwachsen || o.alter >= ERWACHSEN && !verwandt(a, o))); if (!b) return `${a.name} ist allein. Dafür braucht es zwei.`;
  if (a === b) return 'Dafür braucht es zwei verschiedene Figuren.'; if (b.volk < 0) return 'Das geht nur zwischen Menschen.'; if (b.linie === 1) return `${b.name} ist ein Maschinenkörper. Dein Wille prallt freundlich ab.`; return [a, b];
}
function volkBei(sim, x, z, ziel) {
  if (!sim.voelker.length) return NIEMAND; if (ziel.volk !== undefined && ziel.volk !== null) return sim.volk(ziel.volk) || 'Dieses Volk gibt es nicht mehr.';
  if (ziel.wesen) { const w = sim.wesen.find((o) => o.id === ziel.wesen); if (w?.volk >= 0) return sim.volk(w.volk); } if (ziel.namen?.[0]) { const v = volkNamens(sim, ziel.namen[0]); if (v) return v; }
  let b = null, bd = 1e9; for (const v of sim.voelker) for (const o of v.orte || [v]) { const d = Math.hypot(o.x - x, o.z - z); if (d < bd) { bd = d; b = v; } } return b;
}
// Vom gewünschten Punkt aus in Ringen die nächste passende Stelle
function suche(sim, x, z, weit, passt) {
  for (let r = 0; r <= weit; r += 1.5) for (let i = 0, n = Math.max(1, Math.round(r * 2)); i < n; i++) { const a = (i / n) * 6.2832, px = x + Math.cos(a) * r, pz = z + Math.sin(a) * r; if (sim.welt.drin(px, pz) && passt(px, pz)) return [px, pz]; } return null;
}

// ---------- Die Taten ----------
// Jede liefert { x, z, text, wer: [Figuren], … } oder einen Satz, warum es gerade nicht geht. gut: wie das Volk darüber denkt, lenk: wie sehr es sich gelenkt fühlt
const TAT = {
  gebot(sim, x, z, ziel) {
    const h = oben(sim); if (ziel.weg) { const l = ziel.gebot ? h.gebote.filter((q) => q.art === ziel.gebot) : h.gebote.slice(); if (!l.length) return 'Auf der Tafel steht nichts, was du streichen könntest.'; h.gebote = h.gebote.filter((q) => !l.includes(q)); return { ...mitte(sim), text: `Du wischst die Tafel ab: ${l.length > 1 ? 'alle Gebote sind aufgehoben' : GEBOTE[l[0].art].nein}. Einige atmen auf, andere haben sich gerade erst daran gewöhnt.`, gut: 0.02, lenk: 0, weg: l.map((q) => q.art) }; }
    if (!sim.voelker.length) return 'Es gibt noch niemanden, dem man etwas gebieten könnte. Die Steine halten sich schon an alles.';
    const art = GEBOTE[ziel.gebot] ? ziel.gebot : passendesGebot(sim, h); if (h.gebote.some((q) => q.art === art)) return `Das steht schon auf der Tafel: „${GEBOTE[art].satz}“`;
    let fort = ''; if (h.gebote.length >= MAX_GEBOTE) { const alt = h.gebote.shift(); fort = ` Für das alte ist kein Platz mehr: ${GEBOTE[alt.art].nein}.`; }
    h.nr++; h.gebote.push({ art, nr: h.nr, seit: sim.haupt.takt }); const z4 = befolgung(sim, art), n = Math.max(1, z4[0] + z4[1] + z4[2] + z4[3]);
    return { ...mitte(sim), gebot: art, alle: true, text: `Du gebietest: „${GEBOTE[art].satz}“ ${z4[0] > n * 0.6 ? 'Die meisten nicken und meinen es ernst.' : z4[0] > n * 0.3 ? `${z4[0]} von ${n} wollen sich daran halten, ${z4[1]} haben schon Fragen zur Auslegung.` : `Nur ${z4[0]} von ${n} wollen sich daran halten. Der Rest hat heute leider keine Zeit.`}${fort}`, gut: art === 'ruhe' || art === 'lachen' ? 0.06 : 0.02, lenk: 0.16 };
  },
  freierwille(sim, x, z, ziel) {
    const h = oben(sim), an = ziel.an ?? !h.frei; if (an === h.frei) return an ? 'Sie entscheiden längst selbst.' : 'Du lenkst doch schon.'; h.frei = an; if (an) h.lenk *= 0.5;
    return { ...mitte(sim), an, alle: true, spruch: an ? 'freierwille' : 'gelenkt', text: !sim.voelker.length ? (an ? 'Du lässt los. Die Zellen merken davon nichts, aber es ist ein guter Anfang.' : 'Du greifst wieder ein. Die Zellen merken davon nichts.') : an ? 'Du trittst einen Schritt zurück. Ab jetzt entscheiden sie selbst. Es ist kurz still, dann reden alle durcheinander.' : 'Du nimmst die Fäden wieder auf. Manche sind erleichtert, manche hatten gerade etwas vor.', gut: an ? 0.2 : -0.08, lenk: 0 };
  },
  prophet(sim, x, z, ziel, g) {
    const w = figur(sim, x, z, ziel); if (typeof w === 'string') return w; const v = sim.volk(w.volk), p = bei(g, w.id); if (p.prophet) return `${voller(w)} verkündet dich schon seit Langem. Mit großer Ausdauer.`;
    if (!w.char) berufe(sim, w, v, 'prophet'); else if (w.char.rolle !== 'fuehrung') w.char.rolle = 'prophet';
    w.char.zug.treue = Math.max(w.char.zug.treue, 0.95); w.glaube = 1; w.angst = 0; w.verkuendet = 10; w.char.ruhm += 2; hoereGott(sim, w, { absicht: 'beten', ton: 'trost' }); p.prophet = sim.takt; g.prophet[v.id] = w.id;
    return { x: w.x, z: w.z, wer: [w], text: `Du berufst ${voller(w, 'akk')} von den ${v.name}. ${weiblich(w) ? 'Sie' : 'Er'} hört dich jetzt laut und deutlich, und bald hören es auch die Nachbarn.`, gut: 0.06, lenk: 0.1 };
  },
  auserwaehlt(sim, x, z, ziel, g) {
    const w = figur(sim, x, z, ziel); if (typeof w === 'string') return w; if (g.auser === w.id) return `${voller(w)} ist schon erwählt und erwähnt es bei jeder Gelegenheit.`;
    const v = sim.volk(w.volk), alt = g.auser && sim.wesen.find((o) => o.id === g.auser && !o.tot); if (alt) { if (/rwählte$/.test(alt.char?.beiname || '')) alt.char.beiname = null; tagebuch(sim, alt, 'Das Licht ist weitergezogen. Ich fege wieder.'); sage(sim, alt, 'Und ich? War ich nicht gut genug? Ich habe sogar gefegt!'); }
    g.auser = w.id; if (!w.char) berufe(sim, w, v, ['versorger', 'baumeister', 'denker', 'prophet', 'heiler', 'krieger'][staerke(w)]); w.char.ruhm += 4; w.char.beiname ||= weiblich(w) ? 'die Erwählte' : 'der Erwählte'; w.char.zug.ehrgeiz = klemme(w.char.zug.ehrgeiz + 0.2); w.char.zug.mut = klemme(w.char.zug.mut + 0.25);
    for (let i = 0; i < 6; i++) { w.talent[i] = Math.min(1.9, w.talent[i] * 1.35); w.koennen[i] = klemme(w.koennen[i] + 0.1); } w.maxAlter *= 1.35; w.krank = 0; w.e = 1; w.angst = 0; w.segen = Math.max(w.segen, 600); if (v.rueckhalt !== undefined) v.rueckhalt = klemme(v.rueckhalt - 0.04);
    return { x: w.x, z: w.z, wer: [w], text: `Dein Licht fällt auf ${w.name} von den ${v.name}.${w.char.ziel ? ` Das große Vorhaben: ${w.char.ziel.text}.` : ''}${alt ? ` ${alt.name} steht wieder im Schatten und findet das zugig.` : ' Nichts kann dieser Figur noch etwas anhaben, außer der Zeit.'}`, gut: 0.03, lenk: 0.1 };
  },
  traum(sim, x, z, ziel, g) {
    const w = figur(sim, x, z, ziel); if (typeof w === 'string') return w; const p = bei(g, w.id), r = sim.z; if (p.schlaf > sim.takt) return `${w.name} träumt schon.`; const art = TRAEUME[ziel.thema] ? ziel.thema : r.wahl(Object.keys(TRAEUME)), T = TRAEUME[art];
    // Wer dir glaubt, versteht dich eher. Die anderen hören, was sie ohnehin vorhatten.
    const recht = r.chance(0.3 + w.glaube * 0.5), eigen = staerke(w); let tat = T.tat; if (!recht) { tat = eigen !== T.tat ? eigen : (T.tat + 1 + r.ganz(5)) % 6; } const s = stufe3(sim.volk(w.volk));
    p.schlaf = sim.takt + 70; p.traum = { art, tat, recht, bis: sim.takt + 1300, text: recht ? T.richtig : r.wahl(DEUTUNGEN[s]), bild: T.bild }; w.posse = { art: 'schlaf', rest: 80, text: 'Zzz …' }; w.tat = -1; w.re = null;
    return { x: w.x, z: w.z, wer: [w], still: true, thema: art, text: `${voller(w)} schläft mitten im Satz ein. Dein Traum: „${T.name}“.`, gut: 0.02, lenk: 0.05 };
  },
  eingebung(sim, x, z, ziel, g) {
    const w = figur(sim, x, z, ziel); if (typeof w === 'string') return w; const v = sim.volk(w.volk), art = IDEEN[ziel.idee] ? ziel.idee : ['rezept', 'erfindung', 'erfindung', 'lied', 'kunst', 'kunst'][staerke(w)], was = sim.z.wahl(IDEEN[art]), p = bei(g, w.id);
    p.idee = sim.takt + 900; w.koennen[2] = klemme(w.koennen[2] + 0.2); w.verkuendet = Math.max(w.verkuendet || 0, 2); if (w.char) w.char.ruhm += 1;
    if (art === 'erfindung') v.wissen += 8 + v.wissen * 0.03; else if (art === 'rezept') { v.nahrung += 3 + v.pop * 0.45; v.vielfalt = klemme((v.vielfalt || 0) + 0.2); v.wissen += 2; } else { v.stimmung = klemme(v.stimmung + 0.14); v.wissen += 3 + v.wissen * 0.008; v.liebe = Math.min(3, (v.liebe || 0) + (art === 'lied' ? 0.8 : 0.3)); if (v.rueckhalt !== undefined) v.rueckhalt = klemme(v.rueckhalt + 0.05); }
    const text = art === 'erfindung' ? `${voller(w)} von den ${v.name} erfindet ${was}.` : art === 'rezept' ? `${voller(w)} von den ${v.name} erfindet ${was}. Alle wollen das Rezept.` : `${voller(w)} von den ${v.name} schafft ${was}.`; (v.werke ||= []).push({ wer: w.name, was, jahr: sim.jahr }); if (v.werke.length > 6) v.werke.shift(); tagebuch(sim, w, `Heute kam mir ${was} in den Sinn. Einfach so. Von oben, glaube ich.`);
    return { x: w.x, z: w.z, wer: [w], idee: art, text, gut: 0.05, lenk: 0.04 };
  },
  mut(sim, x, z, ziel, g) {
    const w = figur(sim, x, z, ziel); if (typeof w === 'string') return w; const v = sim.volk(w.volk); let n = 0;
    for (const o of sim.wesen) if (mensch(o) && (o === w || abst(o, w) < 7)) { const p = bei(g, o.id); p.mut = sim.takt + (o === w ? 2600 : 900); o.angst = 0; n++; } if (w.char) w.char.zug.mut = klemme(w.char.zug.mut + 0.35); if (w.ich) w.ich[I.MUT] = klemme(w.ich[I.MUT] + 25, 0, 100); w.koennen[5] = klemme(w.koennen[5] + 0.1);
    return { x: w.x, z: w.z, wer: [w], text: `${voller(w)} von den ${v.name} richtet sich auf und hat plötzlich vor nichts mehr Angst.${n > 2 ? ` Das steckt an: ${n - 1} andere stehen auch gerader.` : ''}`, gut: 0.05, lenk: 0.03 };
  },
  verwandlung(sim, x, z, ziel, g) {
    const w = figur(sim, x, z, ziel); if (typeof w === 'string') return w; const p = bei(g, w.id); if (p.tier) return `${w.name} ist schon ein Schaf. Mehr Schaf geht nicht.`; const v = sim.volk(w.volk); delete p.zug; p.tier = 'schaf'; p.tierBis = sim.takt + WILLE_TATEN.verwandlung.dauer; w.re = w.posse = null; w.tat = -1;
    return { x: w.x, z: w.z, wer: [w], text: `${voller(w)} von den ${v.name} ist jetzt ein Schaf.${w.char?.rolle === 'fuehrung' ? ' Regiert wird trotzdem weiter. Bisher hat es keiner gemerkt.' : ' Nur für eine Weile. Das weiß aber noch niemand.'}`, gut: -0.02, lenk: 0.08 };
  },
  auferwecken(sim, x, z, ziel, g) {
    const l = verstorbene(sim); if (!l.length) return sim.voelker.length ? 'In letzter Zeit ist niemand gestorben, den du zurückrufen könntest. Freu dich darüber.' : NIEMAND;
    const t = ziel.toter ? l.find((o) => o.id === ziel.toter) : ziel.namen?.[0] ? l.find((o) => glatt(o.name) === glatt(ziel.namen[0])) : l[0]; if (!t) return 'Diese Seele ist schon zu weit fort.';
    let v = sim.volk(t.volk); const fremd = !v; if (!v) { v = volkBei(sim, t.x, t.z, {}); if (typeof v === 'string') return 'Es gibt kein Volk mehr, zu dem jemand zurückkehren könnte.'; }
    const ort = suche(sim, t.x, t.z, 40, (a, b) => begehbar(sim, a, b)) || [v.x, v.z], w = neuesWesen(sim, ort[0], ort[1]), vorbild = nah(sim, v.x, v.z, 1e9, (o) => o.volk === v.id && mensch(o));
    if (!sim.wesen.some((o) => o.id === t.id)) w.id = t.id; w.name = t.name; w.gene.set(t.gene); w.form = w.gene[G.HIRN] < 0.68 ? 5 : 6; w.sippe = t.sippe; w.gen = t.gen; w.kultur = Float32Array.from(t.kultur); if (vorbild) w.hirn = Float32Array.from(vorbild.hirn); w.alter = Math.min(t.alter, t.maxAlter * 0.45); trittBei(sim, w, v); w.maxAlter = Math.max(w.maxAlter, t.maxAlter);
    w.talent = Float32Array.from(t.talent); w.koennen = Float32Array.from(t.koennen); w.mutter = t.mutter; w.erinnerung = t.erinnerung; w.glaube = 1; w.angst = 0; w.e = 1; if (t.char) { w.char = t.char; w.char.denkt = sim.takt + 120; w.char.ruhm += 3; } if (t.ich && w.ich) w.ich = Uint8Array.from(t.ich);
    sim.wesen.push(w); g.tote = g.tote.filter((o) => o !== t); const p = bei(g, w.id); p.zurueck = sim.takt + 1200;
    // Wer getrauert hat, darf damit aufhören
    for (const o of sim.wesen) if (o.erinnerung && o !== w) { const i = o.erinnerung.findIndex((e) => e.text.startsWith(t.name) && /tot\.$/.test(e.text)); if (i >= 0) { o.erinnerung[i] = { text: `${t.name} war tot und stand dann einfach wieder vor der Tür.`, gewicht: 0.9, von: null, jahr: sim.jahr }; o.glaube = klemme(o.glaube + 0.25); o.angst = klemme(o.angst + 0.1); } }
    for (const o of sim.wesen) if (mensch(o) && o !== w && abst(o, w) < 30) o.glaube = klemme(o.glaube + 0.12); v.glaube = klemme(v.glaube + 0.08); tagebuch(sim, w, 'Ich war tot. Jetzt bin ich es nicht mehr. Niemand hat meine Suppe warm gehalten.');
    return { x: w.x, z: w.z, wer: [w], text: `${voller(w)} ${todesart(t)} und steht jetzt wieder da, zupft sich Gras von der Schulter und hat Fragen.${fremd ? ` Das eigene Volk gibt es nicht mehr. Die ${v.name} rücken zusammen.` : ''}`, gut: 0.12, lenk: 0.05 };
  },
  liebe(sim, x, z, ziel, g) {
    const l = zwei(sim, x, z, { ...ziel, erwachsen: true }); if (typeof l === 'string') return l; const [a, b] = l;
    for (const w of l) if (w.alter < ERWACHSEN) return `${w.name} ist noch zu jung dafür. Der Faden rollt sich wieder auf.`;
    if (verwandt(a, b)) return `${a.name} und ${b.name} sind verwandt. Der Faden reißt von allein, und das ist gut so.`; if (a.liebe > 0 && a.liebe === b.id || a.char?.liebe === b.id) return `${a.name} und ${b.name} sind längst ein Paar. Sie haben es nur noch niemandem gesagt.`;
    const va = sim.volk(a.volk), vb = sim.volk(b.volk), fremd = va !== vb, passt = koennten(sim, a, b);
    if (!passt) { a.freund = b.id; b.freund = a.id; if (a.band && b.band) aendere(sim, a, b, 60, 60); charBez(a, b, 0.7); va.stimmung = klemme(va.stimmung + 0.02); for (const [w, o] of [[a, b], [b, a]]) merke(sim, w, `${o.name} und ich sind Freunde, seit der Himmel uns angestupst hat.`, 0.7); return { x: (a.x + b.x) / 2, z: (a.z + b.z) / 2, wer: l, spruch: 'freundschaft', freunde: true, text: `${a.name} und ${b.name} schauen sich tief in die Augen und beschließen, beste Freunde zu sein. Herzen lassen sich anstupsen, nicht befehlen.`, gut: 0.03, lenk: 0.05 }; }
    for (const w of l) { if (w.liebe > 0 && w.band) { const q = finde(sim, w.liebe); if (q) trenne(sim, w, q, true); } if (w.char?.liebe) { const q = sim.wesen.find((o) => o.id === w.char.liebe); if (q?.char) { q.char.liebe = null; tagebuch(sim, q, `${w.name} ist fort. Da war ein goldener Faden, und er ging nicht zu mir.`); } w.char.liebe = null; } }
    if (a.band && b.band) werdePaar(sim, a, b); a.freund = b.id; b.freund = a.id; if (a.char && b.char) { a.char.liebe = b.id; b.char.liebe = a.id; } charBez(a, b, 0.95); for (const [w, o] of [[a, b], [b, a]]) { const p = bei(g, w.id); p.faden = o.id; p.fadenBis = sim.takt + 1600; merke(sim, w, `Ein goldener Faden hat mich zu ${o.name} geführt.`, 0.95); tagebuch(sim, w, `${o.name}. Mehr steht heute nicht in diesem Tagebuch.`); w.angst *= 0.4; }
    for (const v of new Set([va, vb])) { v.liebe = Math.min(3, (v.liebe || 0) + 1.4); v.stimmung = klemme(v.stimmung + 0.04); } if (fremd) { paar(sim, va, vb, (va.beziehung[vb.id] ?? 0) + 0.25); }
    return { x: (a.x + b.x) / 2, z: (a.z + b.z) / 2, wer: l, text: `${a.name}${fremd ? ` von den ${va.name}` : ''} und ${b.name}${fremd ? ` von den ${vb.name}` : ''} sehen sich an, als hätten sie sich noch nie gesehen.${fremd ? ' Ihre Völker sehen sich auch an, aber freundlicher als gestern.' : ''}`, gut: 0.06, lenk: 0.06 };
  },
  versoehnen(sim, x, z, ziel, g) {
    let a, b, va, vb; if (ziel.namen?.length > 1) { va = volkNamens(sim, ziel.namen[0]); vb = volkNamens(sim, ziel.namen[1]); } if (ziel.voelker) [va, vb] = ziel.voelker.map((i) => sim.volk(i));
    if (va && vb && va !== vb) { a = nah(sim, va.x, va.z, 1e9, (o) => o.volk === va.id && mensch(o)); b = nah(sim, vb.x, vb.z, 1e9, (o) => o.volk === vb.id && mensch(o)); if (!a || !b) return 'Von einem dieser Völker ist niemand da.'; } else { const l = zwei(sim, x, z, ziel); if (typeof l === 'string') return l; [a, b] = l; va = sim.volk(a.volk); vb = sim.volk(b.volk); }
    if (a.band && b.band) aendere(sim, a, b, 45, 45); charBez(a, b, 0.6); for (const w of [a, b]) w.angst *= 0.4; const o = { x: (a.x + b.x) / 2, z: (a.z + b.z) / 2, wer: [a, b], gut: 0.08, lenk: 0.05 };
    if (va === vb) { va.stimmung = klemme(va.stimmung + 0.05); if (va.rueckhalt !== undefined) va.rueckhalt = klemme(va.rueckhalt + 0.05); return { ...o, text: `${a.name} und ${b.name} vertragen sich wieder. Worum es ging, weiß im Dorf der ${va.name} jeder außer ihnen.` }; }
    const krieg = va.krieg[vb.id]; if (krieg) { va.krieg[vb.id] = vb.krieg[va.id] = false; for (const v of [va, vb]) { v.imKrieg = Object.values(v.krieg).some(Boolean); if (!v.imKrieg) v.muedigkeit = 0; } } paar(sim, va, vb, Math.max(0.6, va.beziehung[vb.id] ?? 0)); g.bund = g.bund.filter((q) => !(q.a === va.id && q.b === vb.id || q.a === vb.id && q.b === va.id)); g.bund.push({ a: va.id, b: vb.id, bis: sim.takt + 6000 });
    return { ...o, bund: [va.id, vb.id], text: `${a.name} und ${b.name} reichen sich die Hand, und hinter ihnen tun es die ${va.name} und die ${vb.name}. ${krieg ? 'Der Krieg ist vorbei. Beide Seiten erklären sich zum Sieger.' : 'Sie schließen einen Bund und wissen schon jetzt nicht mehr, wer die Getränke mitbringt.'}` };
  },
  zwietracht(sim, x, z, ziel, g) {
    const l = zwei(sim, x, z, ziel); if (typeof l === 'string') return l; const [a, b] = l, va = sim.volk(a.volk), vb = sim.volk(b.volk), o = { x: (a.x + b.x) / 2, z: (a.z + b.z) / 2, wer: l, gut: -0.06, lenk: 0.08 };
    if (a.band && b.band && a.ich && b.ich) streite(sim, a, b); if (a.band && b.band) aendere(sim, a, b, -50, -50); charBez(a, b, -0.75); for (const w of l) { const p = bei(g, w.id); delete p.faden; w.freund = null; }
    if (va === vb) { va.stimmung = klemme(va.stimmung - 0.06); if (va.rueckhalt !== undefined) va.rueckhalt = klemme(va.rueckhalt - 0.14); return { ...o, text: `${a.name} und ${b.name} geraten aneinander. Bei den ${va.name} bilden sich zwei Lager und ein drittes, das Nüsse verkauft.` }; }
    g.bund = g.bund.filter((q) => !(q.a === va.id && q.b === vb.id || q.a === vb.id && q.b === va.id)); paar(sim, va, vb, (va.beziehung[vb.id] ?? 0) - 0.4); return { ...o, text: `${a.name} von den ${va.name} sagt etwas über die Suppe der ${vb.name}. ${b.name} sagt etwas zurück. Jetzt sagen es alle.` };
  },
  gewissen(sim, x, z, ziel, g) {
    const v = volkBei(sim, x, z, ziel); if (typeof v === 'string') return v; const l = sim.wesen.filter((w) => w.volk === v.id && mensch(w)); if (!l.length) return 'Hier ist niemand, der ein Gewissen hätte.';
    const gut = 2 + v.pop * (0.18 + (v.ungleich || 0) * 0.5); v.nahrung += gut; v.ungleich = klemme((v.ungleich || 0) - 0.28); if (v.rueckhalt !== undefined) v.rueckhalt = klemme(v.rueckhalt + 0.1); g.reue[v.id] = sim.takt + 1500; delete g.gier[v.id];
    for (const o of sim.voelker) if (o !== v) paar(sim, v, o, (v.beziehung[o.id] ?? 0) + (v.krieg[o.id] ? 0.25 : 0.08)); for (const w of l) { if (w.char && w.char.zug.guete < 0.55) w.char.zug.guete = klemme(w.char.zug.guete + 0.18); if (w.ich && w.ich[I.GUETE] < 55) w.ich[I.GUETE] += 12; }
    const wer = l.slice().sort((p, q) => zug(p, I.GUETE) - zug(q, I.GUETE) || p.id - q.id).slice(0, 5), o = v.orte?.[0] || v; return { x: o.x, z: o.z, wer, volk: v.id, text: `Die ${v.name} schlafen schlecht. Am Morgen stehen ${Math.round(gut)} Körbe vor dem Speicher, und niemand will sie gebracht haben.`, gut: -0.01, lenk: 0.06 };
  },
  sprachverwirrung(sim, x, z, ziel, g) {
    if (!sim.voelker.length) return 'Noch spricht hier niemand. Du müsstest das Blubbern verwirren.'; g.verwirrt = sim.takt + WILLE_TATEN.sprachverwirrung.dauer; g.wissen = {}; return { ...mitte(sim), alle: true, text: 'Über Nacht spricht jeder etwas anderes. Auf den Baustellen reicht man Hühner statt Hämmer.', gut: -0.08, lenk: 0.1 };
  },
  wanderung(sim, x, z, ziel, g) {
    const v = volkBei(sim, x, z, ziel); if (typeof v === 'string') return v; if (!v.orte?.length) return `Die ${v.name} haben noch keinen Ort, aus dem sie fortziehen könnten.`; const r = sim.z, wer = ziel.wesen && sim.wesen.find((o) => o.id === ziel.wesen);
    const belebt = v.orte.filter((o) => !o.ruine), o = wer && belebt.find((q) => q.id === wer.heim) || belebt.reduce((a, b) => (Math.hypot(b.x - x, b.z - z) < Math.hypot(a.x - x, a.z - z) ? b : a), belebt[0]); if (!o) return 'Hier wohnt niemand mehr.';
    const l = sim.wesen.filter((w) => w.volk === v.id && w.heim === o.id && mensch(w)); if (l.length < 2) return `In ${o.name} wohnt kaum jemand. Für einen Umzug fehlt das Volk.`;
    const orte = sim.voelker.flatMap((q) => (q.orte || []).filter((p) => !p.ruine)), passt = (a, b) => { const h = sim.welt.h(a, b) - sim.welt.meer; return h > 0.9 && h < 9.5 && sim.welt.neigung(a, b) < 0.42 && orte.every((q) => Math.hypot(q.x - a, q.z - b) > 15); };
    let p = null; if (ziel.zu) p = suche(sim, ziel.zu[0], ziel.zu[1], 16, passt); else for (let i = 0; i < 24 && !p; i++) { const a = r.bereich(0, 6.283), d = r.bereich(24, 46); p = suche(sim, o.x + Math.cos(a) * d, o.z + Math.sin(a) * d, 8, passt); } if (!p) return ziel.zu ? 'Dort ist kein Platz für ein Dorf. Zu nass, zu steil oder schon bewohnt.' : 'Es gibt keinen freien Platz, an den sie ziehen könnten.';
    const w = l.slice().sort((a, b) => (!!b.char - !!a.char) || gehorsam(sim, b, v) - gehorsam(sim, a, v) || a.id - b.id).find((q) => q.char?.rolle !== 'fuehrung' || l.length < 4) || l[0], ufer = [0, 1.57, 3.14, 4.71].some((a) => sim.welt.h(p[0] + Math.cos(a) * 9, p[1] + Math.sin(a) * 9) < sim.welt.meer), h = sim.welt.h(p[0], p[1]);
    const neu = ziehAus(sim, v, o, w, { x: p[0], z: p[1], art: ufer ? 'ufer' : h > 5 ? 'berg' : 'acker' }); if (sim.chronik.at(-1)?.takt === sim.takt) sim.chronik.pop(); let n = 0, rest = 0;
    for (const q of l) { if (q.heim === neu.id) { n++; continue; } if (streu(q.id, sim.takt, 77) < gehorsam(sim, q, v) + 0.12) { q.heim = neu.id; q.haus = 0; q.pfad = undefined; merke(sim, q, `Der Himmel zeigte, und wir zogen von ${o.name} nach ${neu.name}.`, 0.75); n++; } else { rest++; if (rest < 4) sage(sim, q, ['Ich bleibe. Meine Suppe steht auf dem Feuer.', 'Geht ihr mal vor. Ich komme nach. Vielleicht nie.', 'Ich ziehe nicht um. Ich habe gerade erst gefegt.'][q.id % 3]); } }
    const land = landweg(sim, o, neu), ab = (q) => { let k = 0, bd = 1e9; land.forEach((p, i) => { const d = Math.hypot(p[0] - q.x, p[1] - q.z); if (d < bd) { bd = d; k = i; } }); return land.slice(k); };      // geradeaus endet mancher Zug am Berg
    for (const q of l) if (q.heim === neu.id) { q.tat = -1; q.posse = q.re = null; const p = bei(g, q.id), ende = [neu.x + (q.id % 7) - 3, neu.z + (q.id % 5) - 2, 0]; delete p.zug; p.umzug = { weg: [...(reiseweg(v, q, neu) || ab(q)).map(([x, z, b]) => [+x.toFixed(1), +z.toFixed(1), b]), ende], bis: sim.takt + Math.round(klemme(abst(q, neu) * 9, 120, 700) * WEGDAUER) }; if (q.id % 3 === 0) sage(sim, q, WILLE_SPRUCH.wanderung[stufe3(v)][(q.id / 3 | 0) % 3], 60 + q.id % 60); } o.zahl = rest; neu.zahl = n;
    return { x: o.x, z: o.z, zx: neu.x, zz: neu.z, wer: [w], volk: v.id, still: true, text: `Du zeigst, und ${voller(w)} führt ${menschen(n, 'akk')} von ${o.name} nach ${neu.name}.${rest ? ` ${rest} ${rest === 1 ? 'bleibt' : 'bleiben'} sitzen und ${rest === 1 ? 'nennt' : 'nennen'} es Heimatliebe.` : ` In ${o.name} brennt nur noch eine vergessene Kerze.`}`, gut: -0.02, lenk: 0.14 };
  },
  arterwaehlen(sim, x, z, ziel, g) {
    const wild = (o) => o.volk < 0; let w = ziel.wesen ? sim.wesen.find((o) => o.id === ziel.wesen && !o.tot) : null; if (w && w.volk >= 0) return 'Menschen lenkst du besser mit Worten. Wähle ein Tier.';
    if (!w && ziel.artname) { const n = ziel.artname.replace(/(en|n|e|s)$/, ''), a = n.length > 2 && sim.arten.find((q) => !q.bis && q.n && glatt(q.name).includes(n)) || null, k = Object.keys(ARTEN).find((k2) => glatt(ARTEN[k2].name).includes(n) || k2.startsWith(n)); w = sim.wesen.find((o) => wild(o) && !o.tot && (a ? o.sippe === a.id : k && o.art === k)); if (!w) return `Eine Art namens „${ziel.artname}“ lebt hier gerade nicht.`; }
    w ||= nah(sim, x, z, 1e9, wild); if (!w) return 'Hier lebt kein Tier, das du erwählen könntest.'; const ri = RICHTUNG[ziel.richtung] ? ziel.richtung : 'klug', a = sim.haupt.arten.find((q) => q.id === w.sippe), name = w.art ? ARTEN[w.art].name : a?.name || 'Tiere', schluessel = w.art || null;
    g.auslese = g.auslese.filter((q) => !(q.art === schluessel && (schluessel || q.sippe === w.sippe))); g.auslese.push({ art: schluessel, sippe: w.sippe, ri, ab: sim.takt, bis: sim.takt + 3000, name }); if (g.auslese.length > 3) g.auslese.shift(); let n = 0; for (const o of sim.wesen) if (gehoert(o, g.auslese.at(-1))) { n++; o.segen = Math.max(o.segen, 200); lenkeGene(o, ri, 0.035, sim); }
    return { x: w.x, z: w.z, wer: [w], art: schluessel, sippe: w.sippe, tier: true, text: `Du erwählst eine Art: ${name}. ${RICHTUNG[ri].satz} ${n > 1 ? `${n} von ihnen heben kurz den Kopf.` : 'Es gibt nur noch ein einziges Exemplar. Es fühlt sich sehr gemeint.'}`, gut: 0, lenk: 0.02 };
  },
};
const mitte = (sim) => { const v = sim.voelker.reduce((a, b) => (b.pop > (a?.pop || 0) ? b : a), null); return v ? { x: v.altar?.x ?? v.x, z: v.altar?.z ?? v.z } : { x: 0, z: 0 }; };
const charBez = (a, b, x) => { if (a.char && b.char) { a.char.bez[b.id] = x; b.char.bez[a.id] = x; } };
// Ohne Auswahl (aus Worten oder von fern) das Gebot, das die Lage nahelegt
function passendesGebot(sim, h) {
  const frei = (a) => !h.gebote.some((q) => q.art === a); if (sim.voelker.some((v) => v.hungersnot || v.nahrung < v.pop * 0.4) && frei('teilen')) return 'teilen'; if (sim.voelker.some((v) => v.imKrieg) && frei('frieden')) return 'frieden'; return Object.keys(GEBOTE).find(frei) || 'teilen';
}
export const gehoertZu = (o, q) => gehoert(o, q);
const gehoert = (o, q) => !o.tot && o.volk < 0 && (q.art ? o.art === q.art : !o.art && o.sippe === q.sippe);
// Verschiebt Gene ein Stück in die gewünschte Richtung. Grenzen des Körperbaus bleiben: Ein Fisch wird ein kluger Fisch, kein Fahrradfahrer.
function lenkeGene(w, ri, menge, sim) {
  for (const [k, s] of Object.entries(RICHTUNG[ri].gene)) { const i = G[k], max = k === 'HIRN' && !w.art && w.form === 4 && sim.voelker.length ? 0.48 : k === 'HIRN' && w.form < 5 ? Math.max(0.46, w.gene[i]) : 1; w.gene[i] = klemme(w.gene[i] + s * menge, 0, Math.max(max, 0)); }
}

// ---------- Auslösen ----------
// Aus loeseAus() in ereignisse.js. Liefert den Eintrag für sim.effekte oder null (dann steht der Grund in der Chronik und in letzte)
export function wirkeWille(sim, typ, x = 0, z = 0, ziel = null) {
  const E = WILLE_TATEN[typ], g = zustand(sim), h = oben(sim), r = TAT[typ](sim, x, z, ziel || {}, g);
  if (typeof r === 'string') { g.letzte = { typ, ok: false, text: r, takt: sim.takt }; sim.schreibe(r, ''); return null; }
  const { text, wer = [], gut = 0, lenk = 0, still, alle, spruch, ...mehr } = r, e = { typ, rest: E.dauer, dauer: E.dauer, r: 0, wille: true, wer: wer.map((w) => w.id), ...mehr }; e.x = +e.x.toFixed(2); e.z = +e.z.toFixed(2);
  const alt = sim.effekte.filter((o) => o.typ === typ); if (alt.length > 2) sim.effekte.splice(sim.effekte.indexOf(alt[0]), 1); sim.effekte.push(e);
  sim.gottNah = 1; sim.zaehler.wille = (sim.zaehler.wille || 0) + 1; if (h.frei && typ !== 'freierwille' && sim.voelker.length) { h.lenk += lenk * 1.5; for (const v of sim.voelker) v.gottesbild = klemme((v.gottesbild || 0) - 0.04, -1, 1); } else h.lenk += lenk; h.worte = sim.haupt.zaehler.worte;
  sim.signal(typ, e.x, e.z, { wer: e.wer, zx: e.zx, zz: e.zz, art: e.art, sippe: e.sippe, gebot: e.gebot, idee: e.idee, an: e.an, bund: e.bund, freunde: e.freunde }); sim.schreibe(text, 'wille'); g.letzte = { typ, ok: true, text, takt: sim.takt };
  reagieren(sim, g, typ, spruch || typ, wer, e, { gut, still, alle }); return e;
}
const LAUNE = { dankbar: 1, schlau: 0.6, schuechtern: 0.2, empoert: -1 };
// Wie nimmt es dieser Mensch, dass der Himmel sich einmischt?
export function wesensart(w) {
  const d = { dankbar: w.glaube * 1.1 + (zug(w, I.GUETE) - 50) * 0.008, empoert: (1 - w.glaube) * 0.9 + (zug(w, I.REIZBAR) - 50) * 0.008 + (50 - zug(w, I.TREUE)) * 0.004, schuechtern: (w.angst || 0) * 0.8 + 0.35 + (50 - zug(w, I.MUT)) * 0.012, schlau: 0.3 + (zug(w, I.EHRGEIZ) - 50) * 0.012 + (zug(w, I.NEUGIER) - 50) * 0.004 };
  for (const k in d) d[k] += streu(w.id, k.length * 31 + 5, 3) * 0.35; return Object.keys(d).reduce((a, b) => (d[b] > d[a] ? b : a));
}
function reagieren(sim, g, typ, spruch, wer, e, { gut, still, alle }) {
  const r = sim.z, T = e.tier ? null : WILLE_SPRUCH[spruch];
  for (const w of e.tier ? [] : wer) {
    const v = sim.volk(w.volk), s = stufe3(v), art = wesensart(w), p = bei(g, w.id); sage(sim, w, r.wahl(T[s]), still ? 60 : 110); if (!p.schlaf && !p.tier && typ !== 'wanderung') w.re = { art: LAUNE[art] > 0.5 ? 'jubel' : art === 'schuechtern' ? 'verneigen' : 'staunen', x: w.x + 3, z: w.z - 30, ab: sim.takt + 1, rest: 34, text: w.sagt.text };
    p.nach = { ab: sim.takt + (still ? 130 : 120), text: r.wahl(WILLE_NACHWORT[art][s]) }; const l = LAUNE[art]; if (typ !== 'verwandlung' && typ !== 'zwietracht') w.glaube = klemme(w.glaube + (l > 0 ? 0.1 : -0.03)); v.gottesbild = klemme((v.gottesbild || 0) + l * 0.015, -1, 1);
    if (WILLE_MERKE[typ]) merke(sim, w, WILLE_MERKE[typ], 0.95); if (w.ich) erfahre(w, 'stimme', 0.5); if (!/traum|verwandlung|eingebung|liebe/.test(typ)) tagebuch(sim, w, { prophet: 'Ich wurde berufen. Ich habe gefragt, ob es auch halbtags geht.', auserwaehlt: 'Licht. Auf mir. Alle haben es gesehen. Ich habe so getan, als wäre das normal.', mut: 'Heute habe ich der Gans in die Augen gesehen. Sie ist gegangen.', versoehnen: 'Wir haben uns vertragen. Es war leichter als das Streiten und dauerte nicht so lange.', zwietracht: 'Ich rede nicht mehr mit dieser Person. Das habe ich ihr viermal gesagt.', gewissen: 'Ich habe alles gestanden. Auch Dinge, die ich gar nicht war.' }[typ] || 'Der Himmel hatte heute etwas mit mir vor.');
  }
  const A = alle ? null : WILLE_ANDERE[typ], o = wer[0]; let n = 0;
  for (const w of sim.wesen) {
    if (!mensch(w) || wer.includes(w)) continue; const p = g.leute[w.id]; if (p && (p.schlaf || p.tier || p.zug || p.schnee || p.umzug)) continue; const v = sim.volk(w.volk), d = Math.hypot(w.x - e.x, w.z - e.z);
    if (alle) { if (!r.chance(0.5)) continue; const l = wesensart(w); w.re = { art: LAUNE[l] > 0.5 ? (w.glaube > 0.6 ? 'verneigen' : 'jubel') : l === 'schuechtern' ? 'verneigen' : 'staunen', x: e.x, z: e.z, ab: sim.takt + 1 + Math.round(d / 7), rest: 24 + r.ganz(16), text: r.wahl(WILLE_SPRUCH[spruch][stufe3(v)]) }; if (w.glaube > 0.3 && WILLE_MERKE[typ] && r.chance(0.4)) merke(sim, w, WILLE_MERKE[typ], 0.6); }
    else if (A && d < 17 && n < 14 && r.chance(0.75)) { n++; w.re ||= { art: r.chance(0.3) ? 'jubel' : 'staunen', x: e.x, z: e.z, ab: sim.takt + 4 + r.ganz(30), rest: 26 + r.ganz(14), text: fuelle(r.wahl(A), o) }; w.glaube = klemme(w.glaube + 0.03); }
  }
  for (const v of sim.voelker) { const nahe = alle ? 1 : wer.some((w) => w.volk === v.id) || e.volk === v.id || e.bund?.includes(v.id) ? 1 : 0.2; v.gottesbild = klemme((v.gottesbild || 0) + gut * nahe, -1, 1); v.glaube = klemme(v.glaube + 0.04 * nahe * (1 - v.glaube)); }
}

// ---------- In jedem Takt ----------
// Vor den Ereignissen: Werte, die nur gelten, solange etwas geschieht
export function vorWille(sim) { sim.hitze = 0; sim.froesche = 0; sim.zugzeit = false; sim.laub = 0; sim.mittsommer = 0; }
// Nach den Ereignissen eines Takts
export function willeTakt(sim, loeseAus) {
  const g = zustand(sim); if (sim === sim.haupt && sim.takt % 10 === 0) lenkung(sim, g); if (sim.takt % 10 || !sim.voelker.length) return;
  zehn(sim, g, oben(sim)); if (sim.takt % 50 === 0 && sim.takt >= g.ab) vonSelbst(sim, g, loeseAus);
}
// Jedes Wort und jede Tat ist Lenkung. Sie verfliegt langsam, beim Freien Willen schnell.
function lenkung(sim, g) {
  const z = sim.zaehler, worte = z.worte - (g.worte || 0), taten = (z.segen || 0) + (z.zorn || 0) - (g.taten ?? (z.segen || 0) + (z.zorn || 0)); g.worte = z.worte; g.taten = (z.segen || 0) + (z.zorn || 0); g.lenk = Math.max(0, Math.min(2, g.lenk + Math.max(0, worte) * 0.025 + Math.max(0, taten) * 0.025) * (g.frei ? 0.992 : 0.9984));
  const m = murrt(g); if (m > 0.5 && !g.gemurrt) { g.gemurrt = true; if (sim.voelker.length) sim.schreibe('Es wird gemurrt. Der Himmel mischt sich für den Geschmack vieler zu oft ein. Ein wenig Ruhe oder freier Wille würde helfen.', 'wille'); } else if (m < 0.1) g.gemurrt = false;
}
function zehn(sim, g, h) {
  const t = sim.takt, geb = h.frei ? [] : h.gebote, m = murrt(h), je = new Map(sim.voelker.map((v) => [v.id, { v, n: 0, f: geb.map(() => 0), hunger: [], geber: [] }])), ruhe = siebterTag(sim), heiss = sim.hitze || 0, einzel = Object.keys(g.leute).length > 0; let bricht = null, deutet = null, zahlB = 0, zahlD = 0;
  const teilt = geb.findIndex((q) => q.art === 'teilen'), wurf = strom(sim, 1);
  for (const w of sim.wesen) {
    if (!mensch(w)) continue; const q = je.get(w.volk); if (!q) continue; q.n++;
    for (let i = 0; i < geb.length; i++) {
      const s = haltung(sim, w, q.v, geb[i]), f = MASZ[s + 1]; q.f[i] += f; if (s === 0) { zahlB++; if (wurf.zahl() * zahlB < 1) bricht = [w, geb[i]]; } else if (s === 1) { zahlD++; if (wurf.zahl() * zahlD < 1) deutet = [w, geb[i]]; } if (!f) continue; const a = geb[i].art;
      if (a === 'lernen') { w.koennen[2] = klemme(w.koennen[2] + 0.0016 * f * (1 - w.koennen[2])); if (w.alter < 260) w.koennen[(t / 10) % 6 | 0] += 0.0012 * f; } else if (a === 'ruhe' && ruhe) { w.e = Math.min(1, w.e + 0.02 * f); w.angst *= 0.94; if (w.krank) w.krank = Math.max(0, w.krank - 8 * f); } else if (a === 'lachen') w.angst *= 1 - 0.03 * f;
    }
    if (teilt >= 0) { if (w.e < 0.42) q.hunger.push(w); else if (w.e > 0.5) { const s = haltung(sim, w, q.v, geb[teilt]); if (s === 2 || s === 1 && w.e > 0.8) q.geber.push(w); } }
    if (h.frei) { const b = staerke(w); w.koennen[b] = klemme(w.koennen[b] + 0.0014 * (1 - w.koennen[b])); }
    if (heiss > 0.3) { if (w.alter > 700 || w.krank) w.e -= 0.004 * heiss; if (w.alter > 700 && !w.krank && sim.z.chance(0.0012 * heiss)) w.krank = 90; }
    const p = einzel && g.leute[w.id]; if (p) lebeSchicksal(sim, g, w, q.v, p, wurf);
  }
  for (const q of je.values()) {
    const v = q.v, n = q.n || 1; q.f = q.f.map((x) => x / n); if (m > 0) { v.stimmung = klemme(v.stimmung - 0.0014 * m); v.gottesbild = klemme((v.gottesbild || 0) - 0.0006 * m, -1, 1); }
    if (h.frei) { v.stimmung = klemme(v.stimmung + 0.0012); v.wissen *= 1.0003; v.gottesbild = klemme((v.gottesbild || 0) + 0.0003, -1, 1); if ((v.stufe || 0) > 2) v.glaube = klemme(v.glaube - 0.0001); }
    geb.forEach((gb, i) => {
      const f = q.f[i], a = gb.art;
      if (a === 'lernen') v.wissen *= 1 + 0.00012 * f;
      if (a === 'teilen') {
        v.ungleich = klemme((v.ungleich || 0) - 0.0012 * f); const suppe = 0.055 * f * Math.min(1, f * 2); for (const w of q.hunger) w.e += suppe;      // Die Suppe wird gestreckt, bis sie für alle reicht. Dafür müssen genug in den Topf geben
        q.hunger.sort((x, y) => x.e - y.e); let k = 0; for (const w of q.hunger) for (let j = 0; j < 3 && k < q.geber.length; j++, k++) { const o = q.geber[k]; if (o.e <= w.e + 0.1) continue; const x = Math.min(0.06, (o.e - w.e) / 2); o.e -= x; w.e += x * 1.35; if (x > 0.05 && wurf.chance(0.02)) sage(sim, o, 'Hier, die größere Hälfte. Ja, ich weiß, dass Hälften gleich groß sind.', 60); }      // Geteiltes Essen verdirbt nicht: Was sonst übrig bliebe, macht jemanden satt
        if (f > 0.3) for (const o of sim.voelker) if (o !== v && o.pop && !v.krieg[o.id] && o.nahrung < o.pop * 0.35 && v.nahrung > v.pop * 0.7) { const x = Math.min(v.nahrung * 0.05, 1.4) * f; v.nahrung -= x; o.nahrung += x; paar(sim, v, o, (v.beziehung[o.id] ?? 0) + 0.006); }
        v.nahrung += v.pop * 0.0035 * f;
      } else if (a === 'ruhe') { if (ruhe) v.stimmung = klemme(v.stimmung + 0.006 * f); if (t % 700 === 600 && f > 0.35) sim.signal('ruhetag', v.x, v.z); }
      else if (a === 'frieden') for (const o of sim.voelker) { if (o.id <= v.id || !je.get(o.id)) continue; const k = (f + (je.get(o.id).n ? je.get(o.id).f[i] / (je.get(o.id).rund ? 1 : je.get(o.id).n) : 0)) / 2; let b = v.beziehung[o.id] ?? 0; b += 0.011 * k; if (!v.krieg[o.id] && k > 0.35) b = Math.max(b, -0.6 + k * 0.1); paar(sim, v, o, b); }
      else if (a === 'wahrheit') { v.ungleich = klemme((v.ungleich || 0) - 0.0011 * f); v.wissen *= 1 + 0.00008 * f; if (v.rueckhalt !== undefined) v.rueckhalt = klemme(v.rueckhalt + ((v.ungleich || 0) < 0.25 ? 0.0012 : -0.0012) * f); if (wurf.chance(0.02 * f)) { v.stimmung = klemme(v.stimmung - 0.008); } }
      else if (a === 'bauen') { let n = 1 + Math.floor(v.pop / 50); if (f > 0.05) for (const b of v.haeuser) if (b.bau < 0.99 && !b.ruine && n-- > 0) b.bau = Math.min(0.99, b.bau + 0.016 * f);      // große Völker bauen an mehreren Stellen zugleich
        v.stimmung = klemme(v.stimmung + 0.0004 * f); }
      else if (a === 'lachen') v.stimmung = klemme(v.stimmung + 0.0019 * f);
      else if (a === 'tiere') v.stimmung = klemme(v.stimmung + 0.0003 * f);
    }); q.rund = true;
    if (g.gier[v.id]) { if (g.gier[v.id] <= t) { delete g.gier[v.id]; sim.schreibe(`Bei den ${v.name} merkt man langsam, dass man Gold nicht essen kann. Die ersten gehen wieder aufs Feld.`, 'wille'); } else { v.ungleich = klemme((v.ungleich || 0) + 0.0016); if (wurf.chance(0.12)) spricht(sim, v, wurf, GOLDGIER); } }
    if (g.reue[v.id] <= t) delete g.reue[v.id]; if (g.prophet[v.id] && !sim.wesen.some((w) => w.id === g.prophet[v.id] && !w.tot && w.volk === v.id)) delete g.prophet[v.id];
    if (m > 0.25 && wurf.chance(0.05 * m)) spricht(sim, v, wurf, MURREN[stufe3(v)]); else if (h.frei && wurf.chance(0.05)) spricht(sim, v, wurf, ENTFALTET[stufe3(v)]);
  }
  // Ab und zu fällt jemand auf: Einer bricht das Gebot heimlich und wird erwischt, einer legt es sehr frei aus
  if (geb.length && t % 130 === 0) { const x = wurf.chance(0.6) ? bricht : deutet, wer = x || bricht || deutet; if (wer) { const [w, q] = wer, B = GEBOTE[q.art], b = wer === bricht, satz = wurf.wahl(b ? B.ausrede : B.auslegung); sage(sim, w, satz, 110); if (b) w.angst = klemme(w.angst + 0.15); if (t >= (g.meldAb || 0)) { g.meldAb = t + 900; sim.schreibe(b ? `„${B.satz}“ ${voller(w)} von den ${sim.volk(w.volk).name} wird beim Gegenteil erwischt. Die Ausrede: „${satz}“` : `${voller(w)} von den ${sim.volk(w.volk).name} legt dein Gebot auf eigene Weise aus: „${satz}“`, 'wille'); } } else { const l = sim.wesen.filter(mensch); if (l.length) sage(sim, wurf.wahl(l), wurf.wahl(GEBOT_LOB), 90); } }
  if (g.bund.length) g.bund = g.bund.filter((b) => { const v = sim.volk(b.a), o = sim.volk(b.b); if (!v || !o || b.bis <= t) return false; if ((v.beziehung[o.id] ?? 0) < 0.25) paar(sim, v, o, 0.25); for (const [p, q] of [[v, o], [o, v]]) if (q.nahrung < q.pop * 0.35 && p.nahrung > p.pop * 0.7) { const x = Math.min(1.5 + q.pop * 0.08, p.nahrung * 0.08); p.nahrung -= x; q.nahrung += x; } return true; });
  if (g.verwirrt) verwirren(sim, g, wurf); if (g.gaerten.length) hege(sim, g, wurf); if (g.auslese.length && t % 20 === 0) zuechte(sim, g);
  if (t % 100 === 0) { g.tote = g.tote.filter((q) => t - q.takt < VERGESSEN); const da = new Set(sim.wesen.map((w) => w.id)); for (const id of Object.keys(g.leute)) { const p = g.leute[id]; if (!da.has(+id) || !Object.keys(p).length) delete g.leute[id]; } if (g.auser && !da.has(g.auser)) g.auser = 0; }
}
function spricht(sim, v, r, saetze) { const l = sim.wesen.filter((w) => w.volk === v.id && mensch(w)); if (l.length) sage(sim, r.wahl(l), r.wahl(saetze), 80); }
// Was eine einzelne Figur gerade trägt
function lebeSchicksal(sim, g, w, v, p, r) {
  const t = sim.takt;
  if (p.nach && t >= p.nach.ab) { if (!p.tier) sage(sim, w, p.nach.text, 120); delete p.nach; }
  if (p.mut) { if (p.mut > t) { w.angst = 0; if (w.flieht && r.chance(0.2)) sage(sim, w, 'Ich laufe nicht weg. Ich nehme Anlauf!', 50); } else delete p.mut; }
  if (p.schlaf && p.schlaf <= t) { delete p.schlaf; w.posse = null; const q = p.traum; if (q) { sage(sim, w, q.bild, 80); p.nach = { ab: t + 80, text: q.text }; merke(sim, w, `Ich habe geträumt: ${q.bild}`, 0.9); tagebuch(sim, w, `Traum: ${q.bild} ${q.text}`); sim.schreibe(`${voller(w)} von den ${v.name} wacht auf und weiß, was zu tun ist: „${q.text}“`, 'wille'); if (w.char && q.recht) hoereGott(sim, w, { absicht: ['nahrung', 'bauen', 'forschen', 'beten', 'frieden', 'kampf'][q.tat], ton: 'trost' }); w.verkuendet = Math.max(w.verkuendet || 0, 2); } }
  if (p.traum && p.traum.bis <= t) delete p.traum; if (p.idee && p.idee <= t) delete p.idee;
  if (p.tier) { if (p.tierBis <= t) { delete p.tier; delete p.tierBis; sage(sim, w, ['Ich habe alles gesehen. Und ich habe alles gehört. Mäh. Verzeihung.', 'Ich bin wieder ich. Warum kaue ich noch?', 'Wer hat mir eine Glocke umgehängt?'][w.id % 3], 120); sim.schreibe(`${voller(w)} von den ${v.name} ist kein Schaf mehr. Das Gras vermisst ${weiblich(w) ? 'sie' : 'ihn'}.`, 'wille'); sim.signal('rueckwandlung', w.x, w.z, { id: w.id }); } else if (r.chance(0.09)) sage(sim, w, r.wahl(TIERISCH), 60); }
  if (p.zurueck) { if (p.zurueck <= t) delete p.zurueck; else if (r.chance(0.035)) sage(sim, w, r.wahl(ZURUECK), 100); }
  if (p.faden) { const o = sim.wesen.find((q) => q.id === p.faden); if (!o || p.fadenBis <= t) { delete p.faden; delete p.fadenBis; } else if (w.tat === 4 && abst(w, o) > 3) { w.zx = o.x + 1; w.zz = o.z; } }
  if (p.prophet && t % 40 === 0) {
    let n = 0; for (const o of sim.wesen) if (mensch(o) && o !== w && abst(o, w) < 16) { o.glaube = klemme(o.glaube + 0.06 * (1 - o.glaube)); n++; } v.glaube = klemme(v.glaube + 0.006 * (1 - v.glaube)); w.glaube = Math.max(w.glaube, 0.95);
    if (n > 2 && r.chance(0.16)) { const q = oben(sim).gebote; sage(sim, w, q.length && r.chance(0.6) ? `Hört, was gilt: ${GEBOTE[r.wahl(q).art].satz} Das ist von oben! Ich bin nur die Leitung!` : r.wahl(['Ich habe heute wieder mit dem Himmel gesprochen. Er war gut gelaunt.', 'Setzt euch. Nein, nicht so weit hinten.', 'Der Himmel sagt: Ihr sollt einander zuhören. Besonders mir.', 'Es folgt Teil drei von zwölf.']), 110); }
  }
  if (g.auser === w.id) { w.segen = Math.max(w.segen, 60); if (t % 100 === 0 && w.char) w.char.ruhm += 0.25; }
  if (p.schnee) {      // Unter der Lawine: Wer Helfer in der Nähe hat, wird ausgegraben
    const helfer = sim.wesen.find((o) => mensch(o) && o !== w && !g.leute[o.id]?.schnee && abst(o, w) < 11);
    if (helfer && sim.z.chance(0.3)) { delete p.schnee; w.e = Math.max(w.e, 0.4); if (w.band && helfer.band) erlebnis(sim, w, helfer, 'gerettet'); merke(sim, w, `${helfer.name} hat mich aus dem Schnee gegraben.`, 1); sage(sim, w, 'Kalt! So kalt! Danke! Wo ist mein linker Schuh?', 100); sage(sim, helfer, 'Hier ist noch jemand! Zieht! Nicht am Ohr!', 80); const e = sim.effekte.find((o) => o.typ === 'lawine'); if (e) e.gerettet = (e.gerettet || 0) + 1; else sim.schreibe(`${helfer.name} gräbt ${w.name} aus dem Schnee.`, 'segen'); sim.signal('ausgegraben', w.x, w.z); }
    else if (t >= p.schnee) { delete p.schnee; if (sim.z.chance(0.65)) { sim.stirb(w, 'lawine'); } else { w.e = Math.max(0.25, w.e - 0.2); sage(sim, w, 'Ich habe mich selbst ausgegraben. Mit dem Löffel.', 100); } }
  }
}
function verwirren(sim, g, r) {
  if (sim.takt >= g.verwirrt) { g.verwirrt = 0; g.wissen = {}; for (const v of sim.voelker) { v.wissen *= 1.012; v.stimmung = klemme(v.stimmung + 0.06); } sim.schreibe('Die Wörter kommen zurück. Einige sind neu und bleiben: Seitdem heißt ein Hammer überall „Splonk“.', 'wille'); return; }
  if (sim.stimme) sim.stimme.kraft *= 0.86;
  for (const v of sim.voelker) {
    const vor = g.wissen[v.id]; if (vor !== undefined && v.wissen > vor) v.wissen = vor + (v.wissen - vor) * 0.3; g.wissen[v.id] = v.wissen; v.stimmung = klemme(v.stimmung - 0.0016); for (const b of v.haeuser) if (b.bau < 1 && b.bau > 0.02) b.bau -= 0.006;
    for (const o of sim.voelker) if (o.id > v.id && !v.krieg[o.id]) paar(sim, v, o, (v.beziehung[o.id] ?? 0) * 0.993); if (r.chance(0.35)) spricht(sim, v, r, r.chance(0.75) ? VERWIRRT : WILLE_SPRUCH.sprachverwirrung[stufe3(v)]);
  }
}
function hege(sim, g, r) {
  for (const q of g.gaerten) {
    for (const w of sim.wesen) if (!w.tot && abst(w, q) < q.r) { if (w.volk < 0) { w.e += 0.01; continue; } if (!mensch(w)) continue; w.angst *= 0.75; w.e = Math.min(1, Math.max(w.e, 0.55) + 0.004); if (w.krank) w.krank = Math.max(0, w.krank - 12); const v = sim.volk(w.volk); if (v) v.stimmung = klemme(v.stimmung + 0.0005); if (r.chance(0.02)) sage(sim, w, r.wahl(GARTENRUHE), 90); }
    if (sim.takt % 250 === 0) for (const w of sim.wesen) if (mensch(w) && !w.re && !w.flieht && !g.leute[w.id]?.tier && abst(w, q) < 34 && (w.krank || w.angst > 0.35 || streu(w.id, sim.takt, 9) < 0.1)) w.re = { art: 'herbei', x: q.x + (w.id % 9) - 4, z: q.z + (w.id % 7) - 3, ab: sim.takt + 1 + (w.id % 40), rest: 150, text: GARTENRUHE[w.id % GARTENRUHE.length] };
  }
}
// Die erwählte Art: Ihre Jungen kommen ein Stück weiter in deine Richtung zur Welt und finden leichter ihren Platz
function zuechte(sim, g) {
  for (const q of g.auslese) for (const w of sim.wesen) if (gehoert(w, q)) { w.nische = Math.min(3, (w.nische || 1) * 1.12); if (w.alter < 20) lenkeGene(w, q.ri, 0.036, sim); }
  g.auslese = g.auslese.filter((q) => { if (q.bis > sim.takt) return true; const n = sim.wesen.filter((w) => gehoert(w, q)).length; sim.schreibe(n ? `${q.name}: Was du begonnen hast, trägt die Art nun allein weiter. ${n} leben davon.` : `${q.name}: Die erwählte Art hat dein Geschenk nicht überlebt. Es war gut gemeint.`, 'wille'); return false; });
}
// Blüte, Herbst und Nachtwolken kommen auch von selbst. Dann sind sie nur schön und verändern nichts.
function vonSelbst(sim, g, loeseAus) {
  const r = strom(sim, 5); g.ab = sim.takt + 4600 + r.ganz(4200); if (sim.eis > 0.05 || sim.dunkel > 0.02 || sim.trocken > 0.3 || sim.effekte.length) { g.ab = sim.takt + 400; return; }
  const e = loeseAus(sim, r.wahl(['bluete', 'herbstlaub', 'nachtwolken']), 0, 0, true); if (!e) return; for (const w of sim.wesen) if (mensch(w) && !w.char && r.chance(0.2) && !(w.band?.[BAND.SPRICHT] > sim.takt)) w.sagt = { text: r.wahl(WILLE_AUSRUF[e.typ]), bis: sim.takt + 60 + r.ganz(160) };
}

// ---------- Ergänzungen in Segen, Gewalten und Natur ----------
// Den Ort festlegen, bevor es beginnt. false: hier geht es nicht (der Grund steht dann in der Chronik)
export function richteMehr(sim, e) {
  const w = sim.welt, g = zustand(sim), nein = (t) => { g.letzte = { typ: e.typ, ok: false, text: t, takt: sim.takt }; sim.schreibe(t, ''); return false; };
  if (e.typ === 'meerteilen') {
    // Vom nächsten Strand aus schauen, in welche Richtung es am schnellsten tief wird
    let best = null, bw = 1e9; for (let r = 0; r <= 46; r += 2) for (let i = 0, n = Math.max(1, Math.round(r * 1.2)); i < n && r < bw + 4; i++) {
      const a = (i / n) * 6.2832, x = e.x + Math.cos(a) * r, z = e.z + Math.sin(a) * r, h = w.h(x, z) - w.meer; if (!w.drin(x, z) || h < 0.2 || h > 1.6) continue;
      for (let k = 0; k < 24; k++) { const b = k * 0.2618, c = Math.cos(b), s = Math.sin(b), t = (d) => w.h(x + c * d, z + s * d) - w.meer; if (t(5) > -0.5 || t(9) > -1.1) continue; let l = 9; while (l < 34 && Math.max(Math.abs(x + c * (l + 2)), Math.abs(z + s * (l + 2))) < (w.land ? 74 : 82) && t(l + 1) < -0.35) l++; if (l < 10) continue; const wert = r - l * 0.35 + (t(2) > 0.3 ? 2 : 0); if (wert < bw) { bw = wert; best = { x, z, dx: c, dz: s, l }; } }
    }
    if (!best) return nein('Hier ist kein Meer, das sich teilen ließe. Zeig auf die Küste.'); Object.assign(e, best); e.b = 2.5; return true;
  }
  if (e.typ === 'garten') {
    const hausnah = (x, z) => sim.voelker.some((v) => v.haeuser.some((b) => Math.hypot(b.x - x, b.z - z) < 5)), o = suche(sim, e.x, e.z, 34, (x, z) => { const h = w.h(x, z) - w.meer; return h > 0.9 && h < 9 && w.neigung(x, z) < 0.34 && !hausnah(x, z) && !g.gaerten.some((q) => Math.hypot(q.x - x, q.z - z) < 14); }); if (!o) return nein('Hier findet kein Garten Platz. Er braucht flaches, freies Land.'); [e.x, e.z] = o; return true;
  }
  if (e.typ === 'lawine') {
    let best = null, bw = 5.2; for (let r = 0; r <= 38; r += 2) for (let a = 0; a < 6.28; a += 0.4) { const x = e.x + Math.cos(a) * r, z = e.z + Math.sin(a) * r, h = w.h(x, z); if (h > 10 && w.neigung(x, z) > 0.3) { const k = Math.min(h, 24) - r * 0.2; if (k > bw) { const b = bahnHinab(w, x, z); if (b) { bw = k + Math.min(2, b.length * 0.05); best = b; } } } } const bahn = best; if (!bahn) return nein('Hier liegt kein Schnee am Hang. Zeig auf einen hohen Berg.'); e.bahn = bahn; [e.x, e.z] = bahn[0]; return true;
  }
  if (e.typ === 'tierzug') { e.arten = sim.wesen.filter(zieht).length; return e.arten ? true : nein('Noch gibt es weder Vögel noch Wale. Der Himmel ist sehr aufgeräumt.'); }
  return true;
}
const zieht = (w) => !w.tot && w.art && (ARTEN[w.art].fliegt || w.art === 'wal');
function bahnHinab(w, x, z) { const b = [[x, z]]; for (let i = 0; i < 30; i++) { const gx = w.h(x + 1, z) - w.h(x - 1, z), gz = w.h(x, z + 1) - w.h(x, z - 1), l = Math.hypot(gx, gz); const nx = x - gx / l * 1.1, nz = z - gz / l * 1.1; if (l < 0.12 || w.h(x, z) < w.meer + 1.9 || w.h(nx, nz) > w.h(x, z) - 0.02) break;      /* bis an den Strand kommt kein Schnee, und in einer Mulde bleibt er liegen */ x = nx; z = nz; b.push([x, z]); } return b.length > 6 && w.h(...b[0]) - w.h(x, z) > 3 ? b : null; }

export function beginneMehr(sim, e) {
  const { typ, x, z } = e, g = zustand(sim), r = sim.z, gott = !e.natur; if (gott) g.ab = Math.max(g.ab, sim.takt + 2400);
  if (typ === 'meerteilen') {
    const l = sim.wesen.filter((w) => mensch(w) && abst(w, e) < 46 && !w.krank && w.alter > 90).sort((a, b) => abst(a, e) - abst(b, e)); let n = 0;
    for (const w of l) { if (n >= 16) break; if (!r.chance(0.35 + zug(w, I.MUT) * 0.003 + w.glaube * 0.25)) continue; const p = bei(g, w.id); if (p.tier || p.schlaf || p.schnee) continue; p.zug = { s: 0, quer: +r.bereich(-1.6, 1.6).toFixed(2), weit: +(e.l * r.bereich(0.5, 0.92)).toFixed(1), bis: sim.takt + 250, x: +w.x.toFixed(2), z: +w.z.toFixed(2) }; n++; } e.leute = n;
    return n ? `${WILLE_MEHR_TEXT.meerteilen} ${n === 1 ? 'Eine Figur läuft' : `${n} laufen`} los, um nachzusehen, was da unten liegt.` : null;
  }
  if (typ === 'garten') { g.gaerten.push({ x: +x.toFixed(2), z: +z.toFixed(2), r: e.r, seit: sim.takt, art: r.ganz(1000) }); if (g.gaerten.length > MAX_GAERTEN) g.gaerten.shift(); sim.welt.quellen.push({ x, z, r: e.r, garten: true }); sim.welt.grenzenNeu(sim.welt.gruen); const c = sim.welt; for (let a = 0; a < 6.28; a += 0.3) for (let d = 0; d < e.r; d += 2) { const k = c.zelle(x + Math.cos(a) * d, z + Math.sin(a) * d); c.nahrung[k] = Math.max(c.nahrung[k], c.grenze[k]); } for (const v of sim.voelker) v.stimmung = klemme(v.stimmung + 0.04); return null; }
  if (typ === 'goldregen') {
    let v = null, d0 = 34; for (const o of sim.voelker) for (const q of o.orte || [o]) { const d = Math.hypot(q.x - x, q.z - z); if (d < d0) { d0 = d; v = o; } } if (!v) return sim.voelker.length ? 'Es regnet Gold, wo niemand wohnt. Ein Schaf probiert ein Stück und spuckt es aus.' : 'Es regnet Gold. Niemand hebt es auf. Es hat noch keinen Wert.';
    v.stimmung = klemme(v.stimmung + 0.22); v.ungleich = klemme((v.ungleich || 0) + 0.2); g.gier[v.id] = sim.takt + 600; for (const b of v.haeuser) if (b.bau < 1) b.bau = Math.min(0.99, b.bau + 0.4); for (const o of sim.voelker) if (o !== v) paar(sim, v, o, (v.beziehung[o.id] ?? 0) - 0.14); e.volk = v.id; return `Es regnet Gold auf die ${v.name}. Alle sind reich. Wer jetzt noch das Feld bestellt, ist unklar.`;
  }
  if (typ === 'nachtwolken' && gott) for (const v of sim.voelker) { if (stufe4(v) < 2) v.glaube = klemme(v.glaube + 0.03 * (1 - v.glaube)); else v.wissen *= 1.005; v.stimmung = klemme(v.stimmung + 0.04); }
  if (typ === 'bluete' && gott) for (const v of sim.voelker) { v.liebe = Math.min(3, (v.liebe || 0) + 1.3); v.stimmung = klemme(v.stimmung + 0.1); }
  if (typ === 'herbstlaub' && gott) for (const v of sim.voelker) { v.nahrung += 2 + v.pop * 0.3; v.stimmung = klemme(v.stimmung + 0.04); }
  if (typ === 'tierzug') { for (const w of sim.wesen) if (zieht(w)) w.e += 0.3; for (const v of sim.voelker) { v.stimmung = klemme(v.stimmung + 0.06); v.wissen *= 1.002; } const wal = sim.bestand?.wal, n = e.arten - (wal || 0); return `${WILLE_MEHR_TEXT.tierzug} ${aufzaehlung([n && `${n} in der Luft`, wal && `${wal} im Meer`].filter(Boolean))}.`; }
  return null;
}
const richtung = (w, a, k) => { w.r += klemme(Math.atan2(Math.sin(a - w.r), Math.cos(a - w.r)), -k, k); };
export function walteMehr(sim, e, t, rampe, H) {
  const welt = sim.welt, r = sim.z, typ = e.typ, g = zustand(sim), zehntel = sim.takt % 10 === 0;
  if (typ === 'meerteilen') { e.offen = weich(0.02, 0.12, t) * weich(0.99, 0.9, t); if (e.rest === 1) sim.schreibe(e.leute ? `Das Meer schließt sich wieder. ${e.leute === 1 ? 'Wer unten war, erzählt' : 'Die unten waren, erzählen'} bis ans Lebensende davon, jedes Jahr mit mehr Fischen.` : 'Das Meer schließt sich wieder. Niemand hat sich hineingetraut.', 'segen'); }
  else if (typ === 'goldregen') { if (zehntel && rampe > 0.4) for (const w of sim.wesen) if (mensch(w) && !w.re && abst(w, e) < 26 && r.chance(0.08)) w.re = { art: 'jubel', x: e.x, z: e.z, ab: sim.takt + 1, rest: 24, text: r.wahl(WILLE_AUSRUF.goldregen) }; }
  else if (typ === 'lawine') {
    const i = Math.min(e.bahn.length - 1, Math.floor(Math.min(1, t * 1.9) * e.bahn.length)), [x, z] = e.bahn[i]; e.i = i;
    if (t < 0.56) { for (const w of sim.wesen) { if (w.tot || Math.hypot(w.x - x, w.z - z) > e.r || e.getroffen?.includes(w.id)) continue; (e.getroffen ||= []).push(w.id); if (!mensch(w)) { if (!(w.art && ARTEN[w.art].fliegt) && r.chance(0.3)) { sim.stirb(w, 'lawine'); e.tote = (e.tote || 0) + 1; } } else if (sim.schutz) continue; else { const p = bei(g, w.id); p.schnee = sim.takt + 90; e.begraben = (e.begraben || 0) + 1; w.angst = 1; } } if (sim.takt % 3 === 0) e.haeuser = (e.haeuser || 0) + H.zerstoere(sim, x, z, e.r * 0.8, 0.5); }
    if (e.rest === 1) sim.schreibe(e.begraben || e.haeuser || e.tote ? `Der Schnee kommt zur Ruhe.${e.begraben ? ` ${e.begraben} ${e.begraben === 1 ? 'Mensch wurde' : 'Menschen wurden'} verschüttet, ${e.gerettet || 0} davon schon ausgegraben.` : ''}${e.haeuser ? ` ${gross(stueck(e.haeuser, 'Gebäude', 'Gebäude', 's'))} ${e.haeuser === 1 ? 'ist' : 'sind'} fort.` : ''}` : 'Der Schnee kommt zur Ruhe. Getroffen hat er nur einen Busch, und der hat es verdient.', 'zorn');
  } else if (typ === 'hitzewelle') {
    sim.hitze = rampe; sim.wuchs *= 1 - 0.3 * rampe; sim.trocken = Math.max(sim.trocken, 0.28 * rampe); sim.kaelte *= 1 - 0.05 * rampe;
    if (sim.takt % 60 === 0 && rampe > 0.5) for (const v of sim.voelker) { const s = e[`u${v.id}`] ??= suche(sim, v.x, v.z, 60, (x, z) => { const h = welt.h(x, z) - welt.meer; return h > 0.05 && h < 0.5; }) || 0; if (s) for (const w of sim.wesen) if (w.volk === v.id && mensch(w) && !w.re && !g.leute[w.id]?.tier && r.chance(0.13)) w.re = { art: 'herbei', x: s[0] + r.bereich(-4, 4), z: s[1] + r.bereich(-4, 4), ab: sim.takt + 1 + r.ganz(30), rest: 130, text: r.wahl(BADEWETTER) }; v.stimmung = klemme(v.stimmung - 0.01); }
    if (sim.takt % 100 === 0 && rampe > 0.6 && !sim.effekte.some((o) => o.typ === 'waldbrand') && r.chance(0.3)) { const o = suche(sim, r.bereich(-45, 45), r.bereich(-45, 45), 20, (x, z) => welt.h(x, z) > 1 && welt.essen(x, z) > 0.3); if (o) sim.unwetter('waldbrand', o[0], o[1]); }
    if (e.rest === 1) sim.schreibe('Ein kühler Wind. Die Hitze ist vorbei, und alle tun so, als hätten sie nie im Brunnen gesessen.', 'segen');
  } else if (typ === 'feuerregen') {
    if (sim.takt % 4 === 0 && rampe > 0.2) { const a = r.bereich(0, 6.283), d = e.r * Math.sqrt(r.zahl()), x = e.x + Math.cos(a) * d, z = e.z + Math.sin(a) * d; e.tote = (e.tote || 0) + H.schlage(sim, x, z, 1.5, 0.55, 'feuer'); const holz = sim.voelker.some((v) => (v.stufe || 0) < 3 && Math.hypot(v.x - x, v.z - z) < 40); e.haeuser = (e.haeuser || 0) + H.zerstoere(sim, x, z, 2, holz ? 0.5 : 0.25); sim.signal('glut', x, z); for (const w of sim.wesen) if (mensch(w) && !w.re && Math.hypot(w.x - x, w.z - z) < 7) { w.angst = klemme(w.angst + 0.3); w.re = { art: 'flucht', x: e.x, z: e.z, ab: sim.takt + 1, rest: 26, text: r.wahl(WILLE_AUSRUF.feuerregen) }; } if (welt.h(x, z) > 0.5) welt.nahrung[welt.zelle(x, z)] *= 0.5; }
    if ((e.rest === Math.round(e.dauer * 0.6) || e.rest === Math.round(e.dauer * 0.35)) && sim.nass < 0.35) { const o = suche(sim, e.x + r.bereich(-e.r, e.r), e.z + r.bereich(-e.r, e.r), 12, (x, z) => welt.h(x, z) > 0.8 && welt.essen(x, z) > 0.18); if (o) sim.unwetter('waldbrand', o[0], o[1]); }
    if (e.rest === 1) { sim.dueng = Math.max(sim.dueng, 200); sim.schreibe(e.tote || e.haeuser ? `Die letzte Glut verlischt. ${gross(verluste(e.tote || 0, e.haeuser || 0).text)} hat das Feuer genommen.` : 'Die letzte Glut verlischt. Gebrannt hat nur der Boden.', 'zorn'); }
  } else if (typ === 'froschplage') {
    sim.froesche = rampe; if (zehntel) for (const v of sim.voelker) { v.stimmung = klemme(v.stimmung - 0.0016 * rampe); v.nahrung += v.pop * 0.0012; }
    if (sim.takt % 20 === 0 && rampe > 0.4) for (const w of sim.wesen) if (mensch(w) && !w.re && r.chance(0.05)) { w.angst = klemme(w.angst + 0.1); w.re = { art: zug(w, I.MUT) < 42 ? 'furcht' : r.chance(0.4) ? 'jubel' : 'staunen', x: w.x + r.bereich(-1, 1), z: w.z + r.bereich(-1, 1), ab: sim.takt + 1, rest: 18, text: r.wahl(WILLE_AUSRUF.froschplage) }; }
    if (e.rest === 1) { for (const v of sim.voelker) v.ernte = Math.max(v.ernte ?? 1, 1.3); sim.schreibe(sim.voelker.length ? 'Die Frösche hüpfen davon. Mit ihnen ist auch alles Ungeziefer fort, die Felder waren noch nie so sauber.' : 'Die Frösche hüpfen davon. Niemand war da, den sie hätten stören können.', 'zorn'); }
  } else if (typ === 'tierzug') {
    // Ein gedachter Leitvogel zieht über der Küste seine Bahn, die Vögel sammeln sich hinter ihm. Die Wale ziehen draußen im tiefen Wasser im selben Umlaufsinn.
    const vogel = sim.wesen.filter((w) => zieht(w) && w.art !== 'wal'); if (e.phi === undefined) { let c = 0, s = 0; for (const w of vogel) { c += w.x; s += w.z; } e.phi = Math.atan2(s, c); } e.phi = +(e.phi + 0.0072 * rampe).toFixed(5); const px = Math.cos(e.phi) * 42, pz = Math.sin(e.phi) * 42, tang = e.phi + 1.5708;
    sim.zugzeit = rampe > 0.1; if (sim.zugzeit) for (const w of sim.wesen) if (zieht(w)) wecke(w);      // Auf dem Zug wird nicht geschlafen
    for (const w of vogel) { const ox = px + Math.cos(tang + 2.6 * (w.id % 2 ? 1 : -1)) * (2 + w.id % 5 * 1.6), oz = pz + Math.sin(tang + 2.6 * (w.id % 2 ? 1 : -1)) * (2 + w.id % 5 * 1.6), d = Math.hypot(ox - w.x, oz - w.z), a = Math.atan2(oz - w.z, ox - w.x), fern = klemme((d - 3) / 9); richtung(w, tang + Math.atan2(Math.sin(a - tang), Math.cos(a - tang)) * (d > 12 ? 1 : fern), ARTEN[w.art].wende * 0.95 * rampe); }
    for (const w of sim.wesen) if (w.art === 'wal' && !w.tot) { const l = Math.hypot(w.x, w.z) || 1, a = Math.atan2(w.z, w.x) + 1.5708 + klemme((l - 76) / 22, -1.1, 1.1), x = w.x + Math.cos(a) * 7, z = w.z + Math.sin(a) * 7; if (welt.h(x, z) < welt.meer - 2.4 && welt.drin(x, z)) richtung(w, a, ARTEN.wal.wende * 0.9 * rampe); }
    if (e.rest === 1) sim.schreibe('Der Zug löst sich auf. Jedes Tier findet heim, nur eines fragt noch nach dem Weg.', 'segen');
  } else if (typ === 'bluete') { if (!e.natur) { sim.wuchs *= 1 + 0.15 * rampe; if (e.rest === 1) for (const v of sim.voelker) v.ernte = Math.max(v.ernte ?? 1, 1.3); } }
  else if (typ === 'herbstlaub') { if (!e.natur) { sim.laub = rampe; sim.wuchs *= 1 - 0.15 * rampe; } }
  else if (typ === 'polartag') {
    sim.mittsommer = rampe; sim.wuchs *= 1 + 0.28 * rampe; if (zehntel && t > 0.55) for (const v of sim.voelker) v.stimmung = klemme(v.stimmung - 0.0022 * rampe);
    if (zehntel && t > 0.3) for (const w of sim.wesen) if (mensch(w)) { if (w.ich) w.ich[I.MUEDE] = Math.min(100, w.ich[I.MUEDE] + 1); w.e -= 0.002; }
    if (e.rest === 1) { for (const w of sim.wesen) if (mensch(w) && !w.posse && !w.flieht && r.chance(0.35)) w.posse = { art: 'schlaf', rest: 90, text: 'Dunkel. Endlich dunkel. Zzz …' }; sim.schreibe('Die Sonne geht endlich unter. Ein Drittel der Leute schläft auf der Stelle ein, der Rest im Gehen.', 'segen'); }
  }
}

// Fruchtbarkeit: ein Kinderjahr. Zu den gewöhnlichen Geburten kommen zusätzliche, solange auf der Insel Platz ist
export function kindersegen(sim) {
  const r = sim.z; for (const v of sim.voelker) {
    if (v.hungersnot || sim.menschen + sim.geboren.length > (sim.maxMenschen || 600) * 1.06) continue; const l = sim.wesen.filter((w) => w.volk === v.id && mensch(w) && w.alter > ERWACHSEN && w.alter < 900), paare = l.filter((w) => w.liebe > w.id); if (l.length < 2) continue;
    for (let m = v.pop * 0.011 + 0.25; m > 0; m--) { if (!r.chance(Math.min(1, m))) break; let a, b; if (paare.length) { a = r.wahl(paare); b = finde(sim, a.liebe); } if (!b) { a = r.wahl(l); b = r.wahl(l); if (a === b || verwandt(a, b)) continue; } const k = neuesWesen(sim, a.x, a.z, a, b); k.gene[G.HIRN] = Math.max(k.gene[G.HIRN], 0.52); k.gene[G.LAND] = Math.max(k.gene[G.LAND], 0.6); k.gene[G.ZELL] = Math.max(k.gene[G.ZELL], 0.45); k.form = k.gene[G.HIRN] < 0.68 ? 5 : 6; k.e = 0.7; trittBei(sim, k, v, a, b); sim.geboren.push(k); sim.zaehler.geburten++; sim.zaehler.kinder = (sim.zaehler.kinder || 0) + 1; }
  }
}

// ---------- Aus der Ferne ----------
export const istWille = (typ) => !!(WILLE_TATEN[typ] || WILLE_MEHR[typ]);
export function fernWille(sim, typ, name, r) {
  const E = WILLE_TATEN[typ] || WILLE_MEHR[typ], gut = E.art === 'segen'; r.glaube = klemme(r.glaube + 0.1); r.stimmung = klemme(r.stimmung + (gut ? 0.1 : -0.06)); sim.gottNah = 1; sim.zaehler[E.art]++;
  if (typ === 'goldregen') r.ernte = (r.ernte ?? 1) * 0.85; if (typ === 'garten') { r.stimmung = klemme(r.stimmung + 0.1); r.seuche = 0; } if (typ === 'lawine') r.ew *= 0.9998; if (typ === 'feuerregen') { r.ew *= 0.9995; r.ernte = (r.ernte ?? 1) * 0.85; }
  sim.schreibe({ meerteilen: `${ortMit(name, 'Vor')} steht das Meer in zwei Wänden. Die Fischer laufen hinaus und sammeln den Fang zu Fuß ein.`, garten: `${ortMit(name, 'In')} blüht über Nacht ein Garten, der nicht mehr aufhört. Der Eintritt ist frei, die Schlange lang.`, goldregen: `${ortMit(name, 'In')} regnet es Gold. Am nächsten Morgen kostet ein Brot einen Eimer davon.`, lawine: `${ortMit(name, 'In')} löst sich eine Lawine. Die Suchhunde bekommen alle eine Wurst.`, feuerregen: `${ortMit(name, 'Über')} fällt Glut vom Himmel. Die Feuerwehr hört auf zu zählen.` }[typ] || `${ortFall(name, 'nom', true)}: ${E.name}. Man spricht dort noch lange davon.`, E.art); return r;
}

// ---------- Gottes Worte ----------
// t: geglätteter Text aus sprache.js (klein, ohne Umlaute). kurz: ein Schöpfungswort oder nur ein, zwei Worte
const THEMA = {
  teilen: /teil\w* (euer|das|jedes|euch das|eure) (essen|brot|speise|vorraet)|teilt (alles )?mit (den|euren)|gebt (den|dem) hungr/, ruhe: /ruht|ruhe\w* .*tag|siebte\w* tag|ruhetag|feiertag/, frieden: /kein\w* krieg|nie wieder krieg|legt die waffen|haltet frieden|frieden halten|nicht (mehr )?(kaempfen|toeten)/, tiere: /(ehrt|achtet|schont|schuetzt|ehren|achten|schonen) .*(tier|geschoepf)|kein\w* tier|jagt nicht/,
  lernen: /lern\w* (jeden tag|taeglich|immer|etwas)|jeden tag (etwas )?(neues )?lern|lernt\b.*\btag/, wahrheit: /(sagt|sprecht|sagen) .*wahrheit|luegt nicht|nicht (mehr )?luegen|seid ehrlich|kein\w* luege/, bauen: /baut (euch|fuer|einander).*(gegenseitig|einander|alle|haeus)|helft .*bauen|baut fuer(einander| )/, lachen: /lacht|lachen|seid froehlich|habt spass/,
};
const ABSICHT = { teilen: 'frieden', ruhe: 'frieden', frieden: 'frieden', tiere: 'frieden', lernen: 'forschen', wahrheit: 'frieden', bauen: 'bauen', lachen: 'trost' };
const GEBIETE = /\b(ich gebiete|ich befehle|mein (neues |erstes |zweites |drittes )?gebot|(es gilt|gilt) (ab|von)|ab (heute|jetzt|sofort) gilt|von nun an|fuer immer gilt|neues gebot)/, DIREKT = { teilen: /^ teilt euer (essen|brot)/, ruhe: /^ ruhe?t (euch )?(aus )?(am|an jedem|jeden) siebten/, frieden: /^ (kein krieg( mehr)?|fuehrt kein\w* krieg|nie wieder krieg)/, tiere: /^ (ehrt|achtet) die tiere/, lernen: /^ lernt jeden tag/, wahrheit: /^ sagt (immer )?die wahrheit/, bauen: /^ baut euch gegenseitig/, lachen: /^ lacht (wenigstens |mindestens )?(einmal|jeden tag)/ };
// Zwei Namen mit „und“, auch „die Norani und die Suldor“. Gewöhnliche Hauptwörter sind keine Namen: „Männer und Frauen sollen zusammen arbeiten“ stiftet keine Liebe
const DUO = '(die |der )?(\\w{2,})(?: (?:der|die) \\w+)? und (die |der )?(\\w{2,})(?: (?:der|die) \\w+)?', duo = (ende) => new RegExp(`\\b${DUO},? ${ende}`);
const LIEBE = duo('(sollen|sollt|moegen|moegt|werden|werdet|seid) (?!.*arbeit)(.*(lieb|paar\\b|heirat|verlieb|kuess)|ein paar|zusammen ?(sein|gehoeren|kommen|leben)? ?[.!,]? ?$)'), FRIEDE = duo('(sollen|sollt|moegen|moegt|vertragt|versoehnt|schliesst|schliessen|gebt|reicht) ?.*(vertrag|versoehn|frieden|bund\\b|verbuend|hand\\b|euch)'), FRIEDE2 = new RegExp(`(?:vertragt|versoehnt) euch( wieder)?,? ${DUO}`), STREIT = duo('(sollen|sollt|moegen|streitet|zankt) ?.*(streit|zank|hass|euch)');
const KEIN_NAME = new Set('ich du er sie es wir ihr alle manner maenner mann frauen frau kinder kind mutter vater eltern bruder brueder schwester schwestern jung junge alt alte arme arm reiche reich himmel erde sonne mond meer land berg wald tag nacht menschen mensch tiere tier leute volk voelker koenig bauern feinde freunde nachbarn stadt dorf gott glaube liebe hoffnung regen schnee blitz donner feuer wasser eure euren unsere eurer einer andere anderen jeder jede heute morgen hier dort gut boese maschinen roboter saurier schafe ziegen wolf woelfe schaf fische voegel hunde katzen nord sued ost west beide betet arbeitet kommt geht seht hoert'.split(' '));
function zweiNamen(sim, m, i = 1) {
  const [A, a, B, b] = m.slice(i, i + 4), kennt = (n, volk) => !sim || (volk || n.length > 2) && (volkNamens(sim, n) || !volk && benannt(sim, n)); if (KEIN_NAME.has(a) || KEIN_NAME.has(b) || a === b) return null;
  return (A || B) && !(kennt(a, A) && kennt(b, B)) ? null : [a, b];      // mit Artikel sind Völker gemeint, dann muss es beide geben
}
const TRAUMTHEMA = { bauen: /bau|haus|stadt|turm/, frieden: /fried|freund|andere|zusammen/, wissen: /wiss|antwort|stern|lern|frage/, essen: /ess|brot|ernte|speicher|nahrung/, glaube: /vertrau|glaub|licht|mir\b/, mut: /mut|gefahr|kampf|drache|tier/ };
const PERSON = ' dich euch mich ihn sie es das dies alle mein ein eine der die den ', name = (n) => (n && !PERSON.includes(` ${n} `) ? [n] : undefined);
// Wer nur erzählt oder fragt, befiehlt nichts: „Ich hatte einen Traum“, „Der Prophet hat recht“, „Wo ist der Prophet“
const ERZAEHLT = /\b(hatte\w*|hat|habe|habt|war|waren|gab|kam|ist (tot|da|fort|krank))\b|^ (wer|was|warum|wo|wann|wie|wovon|woher) /;
export function willewort(t, sim = null) {
  if (t.includes('?') || /\b(wenn|falls|sonst|oder ich)\b/.test(t)) return null; let m, n;
  const T = (ereignis, ziel = {}, absicht) => ({ ereignis, ziel, ...(absicht && { absicht }) }), nackt = (re) => re.test(t.replace(/[^a-z ]/g, '').trim()), nein = /\b(nicht|kein\w*|nie|niemals|niemand|weder)\b/.test(t), erzaehlt = ERZAEHLT.test(t);
  // Gebote: „Ich gebiete euch: …“ oder der Satz selbst
  if (/gebot\w*/.test(t) && /\b(aufheb|hebe|aufgehoben|streiche|vergesst|vergiss|gilt nicht mehr|faellt|loesche)/.test(t)) { const k = Object.keys(THEMA).find((q) => THEMA[q].test(t)); return T('gebot', { weg: true, gebot: k }); }
  for (const k in DIREKT) if (DIREKT[k].test(t)) return T('gebot', { gebot: k }, ABSICHT[k]);
  if (GEBIETE.test(t)) { const k = Object.keys(THEMA).find((q) => THEMA[q].test(t)); if (k) return T('gebot', { gebot: k }, ABSICHT[k]); }
  if (/kein\w* freie\w* wille|ich lenke (euch )?(wieder|ab jetzt)/.test(t)) return T('freierwille', { an: false });
  if (/freie[rn]? wille|entscheidet (ab jetzt |von nun an )?selbst|ihr seid frei\b|(macht|tut|lebt),? (was|wie) ihr wollt|ich lasse euch (los|frei)/.test(t)) return nein || erzaehlt && !/ihr habt/.test(t) ? null : T('freierwille', { an: true });
  if ((m = t.match(LIEBE)) && !nein && (n = zweiNamen(sim, m))) return T('liebe', { namen: n });
  if ((m = t.match(STREIT)) && !/hand|bund/.test(t) && (n = zweiNamen(sim, m))) return T(nein ? 'versoehnen' : 'zwietracht', { namen: n });      // „sollen sich nicht streiten“
  if (!nein && ((m = t.match(FRIEDE)) && (n = zweiNamen(sim, m)) || (m = t.match(FRIEDE2)) && (n = zweiNamen(sim, m, 2)))) return T('versoehnen', { namen: n });
  if (!nein && !/saurier|\bdino/.test(t) && /steh\w* (wieder )?auf\w*( und leb|, leb| von den toten)|(kehr|komm)\w* (zurueck )?(ins|zum|zu den) leb|von den toten|ich (erwecke|auferwecke)|auferst/.test(t)) { m = t.match(/\b(\w{2,}),? steh/) || t.match(/ich (?:erwecke|auferwecke) (\w+)/); return erzaehlt ? null : T('auferwecken', { namen: name(m?.[1]) }); }
  if (nein || erzaehlt) return null;
  if (/\bprophet/.test(t)) { if (!/\b(sei|seid|werde|wirst|berufe|ernenne|erwaehle|mache|du bist (jetzt |nun |ab jetzt )?(mein|der|ein)|ich (schicke|sende|brauche|will|gebe))\b|\bsoll\w* (mein|der|unser|ein|euer) (\w+ )?prophet|\bprophet\w* (sein|werden)\b/.test(t) && !nackt(/^((ein|mein|neuer) )*prophet( berufen)?$/)) return null; m = t.match(/\b(\w{2,}),? (?:sei|ist|werde|wird|soll|du bist)\b/) || t.match(/ich (?:berufe|ernenne|mache) (\w+)/); return T('prophet', { namen: name(m?.[1]) }); }
  if ((m = t.match(/ich (?:erwaehle|waehle) (dich|die|den|das)? ?(\w+)?/)) && !/staat|koenig/.test(t)) return m[1] === 'dich' || !m[2] ? T('auserwaehlt') : m[1] ? T('arterwaehlen', { artname: m[2], richtung: Object.keys(RICHTUNG).find((k) => t.includes(glatt(RICHTUNG[k].name))) }) : T('auserwaehlt', { namen: name(m[2]) }); if (/auserwaehlt/.test(t)) { m = t.match(/\b(\w{2,}),? (?:du )?(?:ist|bist|sei|wird)\b/); return /\b(bist|sei|ist|wird|soll)\b/.test(t) || nackt(/^auserwaehlt$/) ? T('auserwaehlt', { namen: name(m?.[1]) }) : null; }
  if (/\b(schick\w*|send\w*|schenk\w*|geb\w*|bring\w*|lass\w*) .*\btraum\b|\btraum (von|fuer|senden|schicken)\b|\b(sollst|soll|sollt|wirst) .*traeum\w*|^ (?!ich )(\w+ )?traeumt?e? (von|davon|dass|vom)\b/.test(t) || nackt(/^(einen? )?(schoenen? )?traum$/)) return T('traum', { thema: Object.keys(TRAUMTHEMA).find((k) => TRAUMTHEMA[k].test(t.replace(/traeum\w*|traum/g, ''))) });
  if (/\b(sei|seid|werde|werdet) (mutig|tapfer|furchtlos)|hab\w* mut|(gebe|schenke|verleihe) (dir|euch|ihm|ihr|\w+) mut/.test(t)) return T('mut');
  if (/(gebe|schenke|schicke|sende) (dir|euch|ihm|ihr|\w+) (eine|die|deine) (idee|eingebung|inspiration)|^ (eingebung|inspiration) /.test(t)) return T('eingebung');
  if (/schaf\b/.test(t) && /\b(werde|wirst|wird|sei|bist|verwandl\w*|verwandel\w*|mache|soll)\b/.test(t) || /ich verwand(le|el)e? (dich|\w+)/.test(t)) { m = t.match(/(?:verwandle|verwandele) (\w+)/) || t.match(/\b(\w{2,}) (?:wird|werde|soll|ist) (?:jetzt |nun )?(?:ein|zum|zu)/); return T('verwandlung', { namen: name(m?.[1]) }); }
  if (/schaemt euch|gesteht (alles|es|eure)|gebt (es |alles )?zurueck|\b(wecke|ruehre|rege|ruettle|plage|schaerfe) .*\bgewissen\b|\bgewissen\b.*\b(soll\w*|moege) .*(plagen|quaelen|regen|erwachen|beissen|druecken)|hoert auf (euer|eure?s?|das) gewissen/.test(t) || nackt(/^(schlechtes )?gewissen( regen)?$/)) return T('gewissen'); if (/sprachverwirrung|verwirre (eure|ihre|die) (sprache|zunge)/.test(t)) return T('sprachverwirrung');
  if (/\b(zieht|wandert) (fort|weg|um|weiter)\b|brecht auf\b|sucht (euch )?(ein )?neues? land|verlasst (diesen|euren) ort|packt eure sachen/.test(t)) return T('wanderung');
  return null;
}
// Antwort auf ein Wort, das eine Tat ausgelöst hat. null: dann gilt der übliche Satz
export function willeAntwort(sim, d, w, v) {
  const g = sim.goettlich, l = g?.letzte; if (!l || l.typ !== d.ereignis || l.takt !== sim.takt) return null; if (!l.ok) return l.text; if (g.leute[w.id]?.tier && d.ereignis !== 'verwandlung') return 'Mäh.';
  const A = WILLE_ANTWORT[d.ereignis]; return A ? sim.z.wahl(A[stufe4(v)]) : null;
}
// Welche Taten passen zu dieser Figur? Für die Schaltfläche im Steckbrief
export const tatenFuer = (w) => (w.linie === 1 ? [] : w.volk >= 0 ? ['auserwaehlt', 'prophet', 'traum', 'eingebung', 'mut', 'liebe', 'versoehnen', 'zwietracht', 'verwandlung', 'gewissen', 'wanderung'] : ['arterwaehlen']);
