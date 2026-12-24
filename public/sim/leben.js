// Wildes Leben: vom Einzeller bis zum Urmenschen. Jede Bewegung kommt aus dem Instinkt-Netz;
// angeborene Reflexe lehren es und treten zurück, sobald es die Sache selbst kann.
import { klemme } from './zufall.js';
import { ARTEN, nische, lebensraum, abstandZiel, istBeute, nachwuchs, wohin, ordneEin, weiche, darfHin, schlendere, suchKueste, zielVon, zumWasser, trocknet, zurInsel, imWasserBei, GROSS, umfang, jagdlust, jagdzeit } from './saurier.js';
import { denke, zufallsNetz, mutiere, lerneInstinkt, kreuzeZellen, INSTINKT, KULTUR, EIN, VERDECKT, AUS, th } from './gehirn.js';

import { G, GENE, SCHRITT } from './gene.js'; export { G, GENE };
import { waehlePartner } from './arten.js';
import { geburt, tierwert, TEMPO, BISS, SICHT, SPARSAM, I } from './persoenlichkeit.js';
import { trieb as tagtrieb, wecke, STUNDE } from './tagesablauf.js';
import { gefaehrte } from './beziehungen.js';
import { vorbei, WEG } from './wege.js';
export const GEN_NAMEN = ['Zellverband', 'Muskeln', 'Lunge und Beine', 'Gehirn', 'Gemeinsinn', 'Größe', 'Jagdtrieb', 'Sinne'];
export const FORMEN = ['Einzeller', 'Vielzeller', 'Fisch', 'Amphibie', 'Säugetier', 'Urmensch', 'Mensch'];

const soll = new Float32Array(AUS), verd2 = new Float32Array(VERDECKT), aus2 = new Float32Array(AUS);
const ein = new Float32Array(EIN), verd = new Float32Array(VERDECKT), aus = new Float32Array(AUS);

export function formVon(g) {
  if (g[G.ZELL] < 0.22) return 0;
  if (g[G.ZELL] < 0.42) return 1;
  if (g[G.LAND] < 0.35) return 2;
  if (g[G.LAND] < 0.58) return 3;
  if (g[G.HIRN] < 0.5) return 4;
  return g[G.HIRN] < 0.68 ? 5 : 6;
}

export function leeresWesen() { return { reflN: 1, sippe: 0, nische: 1, erfolg: 1, aufT: 0, linie: 0, bund: undefined, ratS: undefined, eigS: undefined, rat: false, mein: null, refl: 1, reflH: 1, reflJ: 1, auf: 0, m2: 0, m3: 0, lohn0: 0, id: 0, x: 0, z: 0, px: 0, pz: 0, r: 0, e: 0.6, alter: 0, gene: null, hirn: null, kultur: null, m0: 0, m1: 0, gen: 0, form: 0, volk: -1, name: '', tat: -1, rest: 0, zx: 0, zz: 0, krank: 0, gefeit: 0, segen: 0, tempo: 0, tot: false, maxAlter: 0, talent: undefined, koennen: undefined, angst: undefined, freund: undefined, mutter: undefined, grund: undefined, glaube: undefined, erinnerung: undefined, flieht: undefined, betet: undefined, ein: undefined, verd: undefined, p: undefined, eng: undefined, not: undefined, beute: undefined, schnitt: undefined, lohn: undefined, erzaehlt: undefined, erzaehltBis: undefined, andachtNr: undefined, kommt: undefined, char: undefined, sagt: undefined, posse: undefined, re: undefined, schau: undefined, schauAb: undefined, schreck: undefined, art: undefined, zug: undefined, von: 0, vonB: 0, dr: 0, hang: 0, aus: 0, fest: 0, satt: 0, verkuendet: undefined, heim: 0, haus: 0, pfad: undefined, ich: undefined, drin: 0, weit: undefined, zahm: undefined, stall: 0, bez: undefined, band: undefined, liebe: 0, seit: 0, wahr: 0, }; }
// Zeitfenster der Evolution: [höchstes Land-Gen, höchstes Gehirn-Gen] für Junge wilder Eltern
export function deckel(sim, eltern) {
  if (sim.ort !== null) return [1, 1];
  if (!sim.dino) return [sim.hoechstes < 4 ? 0.57 : 1, 1];
  if (!sim.dino.pelz) return [0.57, 0.3];
  const land = eltern.form >= 4 ? 1 : 0.57;      // Säugetiere stammen alle von der kleinen Linie ab, die neben den Sauriern lebte
  if (sim.takt < Math.max((sim.dino.pelzAb ?? -1e9) + 1200, (sim.dino.saeugerAb ?? -1e9) + 650)) return [land, 0.47];
  if (sim.voelker.length && sim.natur && !sim.menschenArt.includes(eltern.sippe) && (sim.menschenArt.length >= 3 || sim.takt > sim.menschAb + 1200)) return [land, 0.49];
  return [land, 1];
}
// Ein Gen des Kindes: von einem der Eltern, mit einem kleinen Schritt, nie mit einem Sprung
function erbeGen(sim, i, a, b, streu) {
  const r = sim.z, treib = sim.mutation; let g = (r.chance(0.5) ? a : b) + klemme(r.normal() * streu, -SCHRITT, SCHRITT) * treib + (sim.wille[i] || 0);
  return i === G.FARBE ? ((g % 1) + 1) % 1 : g;
}
const UFER = 0.01, VERBUND = 0.002, VARIANTEN = 8, probe = new Float32Array(GENE);
// zug: die Lebensweise, in die es dieses Kind zieht. Wer einen festen Platz in der Natur hat, steht unter Auslese: Von mehreren Jungen kommt durch, wer am besten hineinpasst.
export function neuesWesen(sim, x, z, eltern = null, partner = null, zug = undefined) {
  const r = sim.z;
  const w = {
    reflN: 1, sippe: 0, nische: 1, erfolg: 1, aufT: 0, linie: 0, bund: undefined, ratS: undefined, eigS: undefined, rat: false, mein: null, auf: 0, m2: 0, m3: 0, lohn0: 0, refl: 1, reflH: 1, reflJ: 1, id: sim.naechsteId++, x, z, px: x, pz: z, r: r.bereich(0, Math.PI * 2), e: 0.6, alter: 0,
    gene: new Float32Array(GENE), hirn: null, kultur: null, m0: 0, m1: 0, gen: 0, form: 0,
    volk: -1, name: '', tat: -1, rest: 0, zx: x, zz: z, krank: 0, gefeit: 0, segen: 0, tempo: 0, tot: false, maxAlter: 0,
    talent: undefined, koennen: undefined, angst: undefined, freund: undefined, mutter: undefined, grund: undefined, glaube: undefined, erinnerung: undefined, flieht: undefined, betet: undefined, ein: undefined, verd: undefined, p: undefined, eng: undefined, not: undefined, beute: undefined, schnitt: undefined, lohn: undefined, erzaehlt: undefined, erzaehltBis: undefined, andachtNr: undefined, kommt: undefined, char: undefined, sagt: undefined, posse: undefined, re: undefined, schau: undefined, schauAb: undefined, schreck: undefined, art: undefined, zug: undefined, von: 0, vonB: 0, dr: 0, hang: 0, aus: 0, fest: 0, satt: 0, verkuendet: undefined, heim: 0, haus: 0, pfad: undefined, ich: undefined, drin: 0, weit: undefined, zahm: undefined, stall: 0, bez: undefined, band: undefined, liebe: 0, seit: 0, wahr: 0,
  };
  if (eltern) {
    const p = partner || eltern, ziel = zug || eltern.art ? zielVon(sim, zug || eltern.art) : null, A = eltern.gene, B = p.gene; w.von = eltern.id; w.vonB = p.id;
    if (ziel) {
      let best = Infinity; const streu = abstandZiel(A, ziel) > 0.04 ? 0.06 : 0.03;
      for (let k = 0; k < VARIANTEN; k++) { for (let i = 0; i < GENE; i++) probe[i] = i === G.FARBE ? erbeGen(sim, i, A[i], B[i], 0.02) : klemme(erbeGen(sim, i, A[i], B[i], streu)); const d = abstandZiel(probe, ziel); if (d < best) { best = d; w.gene.set(probe); } }
    } else {
      const ufernah = eltern.form === 2 && sim.ort === null && sim.welt.h(x, z) > sim.welt.meer - 2; for (let i = 0; i < GENE; i++) {
        let g = erbeGen(sim, i, A[i], B[i], i < 11 ? 0.045 : 0.02);
        if (i < 4) g += 0.0045 * sim.mutation;             // Null-Kraft-Regel: Komplexität driftet leicht nach oben
        if (i === G.LAND && ufernah) g += UFER * sim.mutation;      // Im flachen Wasser kommt weiter, wer sich abstützen kann
        else if (i === G.ZELL && eltern.form === 1 && sim.ort === null) g += VERBUND * sim.mutation;      // Fische haben das Land nicht mehr als Ausweg: Dafür lohnt sich ein fester Körper im Wasser früher
        else if (i > 10) g -= Math.max(0, g - 0.03) * 0.12;      // Hals, Panzer und Flügel kosten nur, solange sie zu nichts gut sind
        w.gene[i] = i === G.FARBE ? g : klemme(g);
      }
      // Das Fenster drängt sacht zurück, auch hier springt kein Gen
      if (eltern.volk < 0 && eltern.form < 5) { const [l, h] = deckel(sim, eltern), zurueck = (i, m) => { if (w.gene[i] > m) w.gene[i] = Math.max(m, Math.min(w.gene[i], Math.min(A[i], B[i]) - 0.08)); }; zurueck(G.LAND, l); zurueck(G.HIRN, h); }
    }
    w.sippe = eltern.sippe; w.nische = eltern.nische;
    const kopf = Math.min(w.gene[G.HIRN], Math.max(0, (w.gene[G.ZELL] - 0.22) * 1.6));
    w.hirn = mutiere(p === eltern ? Float32Array.from(eltern.hirn) : kreuzeZellen(eltern.hirn, p.hirn, r), r, 0.07 * (1 - 0.8 * Math.min(1, kopf * 2)), 0.35 * sim.mutation);
    w.refl = (eltern.refl + p.refl) / 2; w.reflH = (eltern.reflH + p.reflH) / 2; w.reflJ = (eltern.reflJ + p.reflJ) / 2; w.reflN = (eltern.reflN + p.reflN) / 2;
    w.kultur = mutiere(Float32Array.from(eltern.kultur), r, 0.05, 0.15);
    w.gen = Math.max(eltern.gen, p.gen) + 1;
  } else {
    w.gene.set([0.03, 0.12, 0, 0, 0.1, 0.1, 0.05, 0.15, r.zahl(), 0.5, 0.08, 0.02, 0.02, 0.02]);
    for (let i = 0; i < GENE; i++) if (i !== G.FARBE) w.gene[i] = klemme(w.gene[i] + r.normal() * 0.03);
    w.hirn = zufallsNetz(INSTINKT, r, 0.8);
    w.kultur = zufallsNetz(KULTUR, r, 0.35);
  }
  w.form = formVon(w.gene);
  w.maxAlter = (210 + w.gene[G.ZELL] * 260) * r.bereich(0.75, 1.25) * (sim.voelker.length && !(eltern && eltern.volk >= 0) ? 2 : 1);      // Gibt es Menschen, drängt die Evolution nicht mehr: Dann erleben auch Tiere ganze Tage
  geburt(sim, w, eltern, partner || eltern);
  return w;
}

// Wer schon außerhalb seines Lebensraums sitzt, darf jeden Schritt tun, der ihn näher heranbringt: vom Land zum Wasser, aus der Tiefe ans Ufer
function gestrandet(sim, w, x, z) { const h = sim.welt.h(w.x, w.z), n = sim.welt.h(x, z); return (h > sim.welt.meer ? n < h : n > h) && !bewohnbar(sim, w, h); }

// Wie hoch ein Wesen an Land darf und wie tief ins Wasser
const FLACH = 0.15;      // so viel Wasser braucht ein Fisch unter sich
export function bewohnbar(sim, w, h) {
  const land = w.gene[G.LAND], o = h - sim.welt.meer;
  if (w.art) return sim.zugzeit && ARTEN[w.art].fliegt || lebensraum(w, o);
  if (w.form > 2 && w.zug && nische(w.zug).wasser) return o > -1.5 && o < 12;      // auf dem Weg zurück ins Meer: an Land zu Hause, bis sie das Ufer erreicht
  if (w.form < 2 && o > 0.3) return false;            // Zellen und Kolonien vertrocknen an Land
  if (w.form === 2) return o > -9 && h <= Math.min(sim.welt.meer, sim.erwaermung * 1.7) - FLACH;      // Fische bleiben im Wasser, auch überflutetes Land meiden sie: Es fällt wieder trocken
  if (o >= 0) return land > 0.04 && o < Math.pow(land, 1.4) * 26;
  return o > (land > 0.62 ? -0.7 - (1 - land) * 6 : -9);
}

// Kommen Lurche von hier fort? Ihnen genügt eine Richtung, in der es weitergeht
function kommtWeg(sim, w) {
  if (w.form !== 3 || w.art || sim.welt.h(w.x, w.z) < sim.welt.meer - 0.2) return true; const t = sim.welt;
  for (let i = 0; i < 8; i++) { const c = Math.cos(i * 0.7854) * 1.5, s = Math.sin(i * 0.7854) * 1.5; let k = 1; for (; k <= 10; k++) { const h = t.h(w.x + c * k, w.z + s * k); if (h < t.meer - 0.2) return true; if (!bewohnbar(sim, w, h)) break; } if (k > 10) return true; }
  return false;
}
// Richtung, in der das Gelände steigt, oder null auf einer Kuppe. Zwei Weiten, damit kleine Buckel nicht täuschen
function bergauf(t, w) { const h = t.h(w.x, w.z); for (const d of [2, 6]) { let best = null, bh = h + 0.04; for (let i = 0; i < 8; i++) { const a = i * 0.7854, x = w.x + Math.cos(a) * d, z = w.z + Math.sin(a) * d; if (t.drin(x, z) && t.h(x, z) > bh) { bh = t.h(x, z); best = a; } } if (best !== null) return best; } return null; }
// Häuser und Felsen: Wer an Land hineinliefe, geht an der Wand entlang (wege.js). Ergebnis in WEG, false: versperrt. Flieger, Wassertiere, Fische und Zellen kümmert das nicht, Riesen brauchen mehr Platz
const umgeht = (sim, w, A, x, z) => (A ? A.fliegt || A.wasser : w.form < 3) ? (WEG.x = x, WEG.z = z, true) : vorbei(sim, w, x, z, A && GROSS[w.art] === true ? 0.4 : 0);
// Tiere mit festem Bauplan entscheiden in jedem zweiten Takt. Dazwischen trägt sie der Schwung: gleiche Drehung, gleiches Tempo.
function gleite(sim, w, A) {
  w.r += w.dr; const x = w.x + Math.cos(w.r) * w.tempo, z = w.z + Math.sin(w.r) * w.tempo; if (umgeht(sim, w, A, x, z) && darfHin(sim, w, A, WEG.x, WEG.z)) { w.x = WEG.x; w.z = WEG.z; }
  w.alter++; if (w.segen > 0) w.segen--; if (w.krank > 0) { w.krank--; w.e -= 0.006; }
}

// Vieh denkt in jedem vierten Takt. Dazwischen trottet es weiter: Auf der Weide steht es dicht bei den Häusern, und jeder Blick in die Runde kostet.
function trotte(sim, w) {
  const r0 = w.r; w.r += w.dr * 0.25; const x = w.x + Math.cos(w.r) * w.tempo, z = w.z + Math.sin(w.r) * w.tempo; if (umgeht(sim, w, null, x, z) && sim.welt.drin(WEG.x, WEG.z) && (bewohnbar(sim, w, sim.welt.h(WEG.x, WEG.z)) || !bewohnbar(sim, w, sim.welt.h(w.x, w.z)))) { w.x = WEG.x; w.z = WEG.z; } else { w.tempo = 0; w.r = r0; }
  w.alter++; if (w.segen > 0) w.segen--; if (w.krank > 0) w.krank--;
}

const C8 = Math.cos(0.8), S8 = Math.sin(0.8);
export function lebe(sim, w) {
  const A = w.art ? ARTEN[w.art] : null; if (A && (sim.takt + w.id) & 1) return gleite(sim, w, A);
  if (w.zahm !== undefined && (sim.takt + w.id) & 3 && !w.schreck) return trotte(sim, w);
  const g = w.gene, welt = sim.welt, r = sim.z;
  const zell = Math.min(g[G.ZELL], sim.sauerstoff), hirn = Math.min(g[G.HIRN], Math.max(0, (g[G.ZELL] - 0.22) * 1.6));
  const sicht = (1.6 + g[G.SINN] * 7) * tierwert(w, SICHT);
  const kost = g[G.KOST], futter = (x, z) => { const i = welt.zelle(x, z); return welt.nahrung[i] * passung(kost, welt.grenze[i]); }, hier = futter(w.x, w.z);

  // --- Sinne ---
  const k = Math.cos(w.r), s = Math.sin(w.r), kl = k * C8 + s * S8, sl = s * C8 - k * S8, kr = k * C8 - s * S8, sr = s * C8 + k * S8;      // 0,8 rad nach links und rechts
  const vx = w.x + k * sicht, vz = w.z + s * sicht, lx = w.x + kl * sicht, lz = w.z + sl * sicht, rx = w.x + kr * sicht, rz = w.z + sr * sicht;
  ein[0] = (futter(lx, lz) - hier) * 3; ein[1] = (futter(vx, vz) - hier) * 3; ein[2] = (futter(rx, rz) - hier) * 3;
  ein[3] = hier * 2 - 1;
  ein[4] = bewohnbar(sim, w, welt.h(lx, lz)) ? 0 : 1; ein[5] = bewohnbar(sim, w, welt.h(rx, rz)) ? 0 : 1;
  let bezug = 0, nq = 64, nah = null, nd = A && A.jagt ? 144 : 64, freunde = 0, herde = null, hd = 1e9;
  const R = sim.raster, RX = R.x, RZ = R.z, ci = klemme(((w.x + 100) / 8) | 0, 0, 24), cj = klemme(((w.z + 100) / 8) | 0, 0, 24), i0 = ci > 0 ? ci - 1 : 0, i1 = ci < 24 ? ci + 2 : 25, b1 = cj < 24 ? cj + 1 : 24, X = w.x, Z = w.z, art = w.art, jagt = A ? (A.jagt && sim.erwaehlt[art] === true && !jagdzeit(sim, w, A) ? 0 : A.jagt) : 0;
  const gross = A !== null && GROSS[art] === true, mein = gross ? umfang(w) : 0; let enger = null, es = 1;      // es: Abstand zum Nächsten, gemessen an dem, was beide an Platz brauchen
  const kraft = g[G.GROESSE] + g[G.MUSKEL] * 0.7, ohne = w.zug ? -1 : g[G.JAGD], frei0 = !w.zug;      // Wer frisst wen: Jagdtrieb, und deutlich kräftiger als der andere
  for (let b = cj > 0 ? cj - 1 : 0; b <= b1; b++) for (let q = R.von[b * 25 + i0], bis = R.von[b * 25 + i1]; q < bis; q++) {
    const dx = RX[q] - X, dz = RZ[q] - Z, d = dx * dx + dz * dz;
    if (A) {
      const o = R.w[q]; if (o === w || o.tot) continue;
      if (gross && d < 25 && GROSS[o.art] === true) { const p = mein + umfang(o), e = d / (p * p * 2.56); if (e < es) { es = e; enger = o; } }
      if (o.art === art) { if (d < hd) { hd = d; herde = o; } if (jagt) continue; }
      if (d < nd && (!jagt || istBeute(sim, A, o))) { nd = d; nah = o; }
      continue;
    }
    if (d >= 64) continue; const o = R.w[q]; if (o === w || o.tot) continue;
    const eigen = R.sippe[q] === w.sippe, oj = R.jagd[q]; if (eigen && d < hd) { hd = d; herde = o; }
    let f = 0; if (!eigen && frei0 && oj >= 0) { if (oj > 0.35 && R.kraft[q] + oj > kraft + 0.3) f = 1; else if (ohne > 0.35 && kraft + ohne > R.kraft[q] + 0.3) f = -1; }
    const n = f ? d * 0.25 : d; if (n < nq) { nq = n; nd = d; nah = o; bezug = f; }
    if (d < 30 && R.form[q] === w.form) freunde++;
  }
  ein[6] = ein[7] = ein[8] = ein[9] = 0;
  if (nah) {
    const a = Math.atan2(nah.z - w.z, nah.x - w.x) - w.r;
    ein[6] = Math.sin(a); ein[7] = Math.cos(a); ein[8] = 1 - Math.sqrt(nd) / 8;
    ein[9] = A ? (nah.gene[G.GROESSE] + nah.gene[G.JAGD] - g[G.GROESSE] - g[G.JAGD]) * 2 : bezug * 2;
  }
  const eMax = 0.9 + g[G.ZELL] * 1.6 + g[G.GROESSE] * 0.6;
  ein[10] = (w.e / eMax) * 2 - 1;
  ein[11] = ein[12] = 0;
  const st = sim.stimme;
  let ruf = 0;
  if (st) {
    const a = Math.atan2(st.z - w.z, st.x - w.x) - w.r;
    ein[11] = Math.sin(a) * st.kraft; ein[12] = st.kraft;
    if (st.absicht === 'kommt') ruf = Math.sin(a) * st.kraft * (0.4 + g[G.SOZIAL]);
  }
  const gefahr = sim.gefahr(w.x, w.z, w);
  let gs = gefahr.staerke, gx = gefahr.x, gz = gefahr.z;
  // Gottes Schreck ist für das Netz eine Gefahr wie jede andere, sein Segen eine Stimme
  const ws = w.schreck && sim.takt >= w.schreck.ab ? w.schreck : null;
  if (ws) { const dx = w.x - ws.x, dz = w.z - ws.z, l = Math.hypot(dx, dz) || 1; if (ws.gut < 0 && gs < 0.7) { gs = 0.7; gx = dx / l; gz = dz / l; } else if (ws.gut > 0) { const a = Math.atan2(-dz, -dx) - w.r; ein[11] = Math.sin(a); ein[12] = 1; } if (--ws.rest <= 0) w.schreck = null; }
  ein[13] = gs; ein[14] = w.m0; ein[15] = w.m1; ein[22] = w.m2; ein[23] = w.m3;
  let fa = 0; ein[16] = ein[17] = ein[18] = ein[19] = 0;
  if (gs > 0.05) { fa = Math.atan2(gz, gx) - w.r; fa = Math.atan2(Math.sin(fa), Math.cos(fa)); ein[16] = Math.sin(fa); ein[17] = Math.cos(fa); }
  if (w.liebe || w.mutter && w.alter < 110 || w.bez && w.bez.length) { const o = gefaehrte(sim, w); if (o) { herde = o; hd = (o.x - w.x) ** 2 + (o.z - w.z) ** 2; } }      // Mutter, Partner und Spielgefährten gehen der übrigen Herde vor
  if (herde) { const a = Math.atan2(herde.z - w.z, herde.x - w.x) - w.r, d = Math.min(1, Math.sqrt(hd) / 8); ein[18] = Math.sin(a) * d; ein[19] = Math.cos(a) * d; }
  const beute = nah && (A ? jagt : bezug < 0); ein[20] = beute ? 1 : 0; ein[21] = Math.max(-1, Math.min(1, w.lohn0));

  // --- Denken und Handeln ---
  denke(w.hirn, ein, verd, aus);
  w.m0 = th(aus[3]); w.m1 = th(aus[4]); w.m2 = th(aus[5]); w.m3 = th(aus[6]);
  const dreh = th(aus[0]), lust = Math.min(1, hirn * 2.2), n1 = A ? 0 : r.normal(), n2 = r.normal();
  // W: größte Drehung je Takt. dr: gewünschte Drehung in diesem Takt. Tiere mit festem Bauplan gewöhnen sich an einen Dauerdrall ihres Netzes, sonst liefen sie im Kreis.
  const W = A ? A.wende : 0.6; let dr; if (A) { w.hang += (dreh - w.hang) * 0.03; dr = ((dreh - w.hang) * 0.5 + ruf * 0.5) * A.wende; } else dr = dreh * 0.38 + ruf * 0.3 + n1 * 0.04;
  let schub = 1 / (1 + Math.exp(-aus[1] - n2 * 0.5 * lust));
  if (lust > 0.02 && (sim.takt + w.id) % 4 === 0) {
    const o = herde; if (o && hd < 64 && o.alter > 60 && o.auf * (w.aufT + 1) > (w.alter > 60 ? w.auf * (o.aufT + 1) * 1.1 : 0)) {
      denke(o.hirn, ein, verd2, aus2); soll.fill(0); soll[0] = th(aus2[0]) - th(aus[0]); soll[1] = 1 / (1 + Math.exp(-aus2[1])) - 1 / (1 + Math.exp(-aus[1])); soll[2] = th(aus2[2]) - th(aus[2]); for (let i = 3; i < 7; i++) soll[i] = 0.5 * (th(aus2[i]) - th(aus[i]));
      lerneInstinkt(w.hirn, ein, verd, soll, 0.05 * lust);
    }
  }
  // Angeborener Reflex: Er lehrt das Netz und tritt zurück, je besser es selbst flieht
  if (gs > 0.1 && hirn > 0.12) {
    const ziel = klemme(fa / 0.38, -1, 1), f = Math.abs(fa) < 0.2 ? 0 : klemme(1 - dreh * Math.sign(fa) / 0.6);
    soll.fill(0); soll[0] = ziel - dreh; soll[1] = 1 - schub; lerneInstinkt(w.hirn, ein, verd, soll, 0.15 * Math.max(0.15, w.refl)); w.refl += (klemme(f * 1.2 - 0.1) - w.refl) * 0.02;
    dr += Math.atan2(Math.sin(fa - dreh * 0.38), Math.cos(fa - dreh * 0.38)) * 0.5 * w.refl; schub += (1 - schub) * w.refl;
  }
  if (w.alter < 120 && hirn > 0.12 && (sim.takt + w.id) % 6 === 0) spiele(sim, w);
  // Wer schläft, bemerkt die Gefahr erst, wenn sie nah ist. Der Tagesablauf ist eine Neigung auf Richtung und Schub des Netzes. Gefahr, Gottes Wort und eine hungrige Jagd gehen vor.
  const satt = !A || !jagt || !nah || w.satt > sim.takt, ruhig = gs <= (w.ich[I.TUT] === 1 && w.tempo < 0.05 ? 0.3 : 0.1) && !ws && !st && (satt || w.ich[I.TUT] === 1 || (sim.takt + w.id) % STUNDE === 0); let rast = false, schlaf = 0, zieht = 1, heim = 0;
  if (ruhig) { const t = tagtrieb(sim, w); if (t.heim && A) { const a = t.heim === 2 ? zurInsel(sim, w) : null; dr = klemme(a === null ? t.dreh * 2 : Math.atan2(Math.sin(a - w.r), Math.cos(a - w.r)), -W, W); } else dr += klemme(t.dreh, -W, W); schub *= t.schub; rast = t.schub < 0.2; schlaf = t.schlaf; heim = t.heim; if (t.herde) zieht = 1.8; } else wecke(w);
  if (rast && A && !A.fliegt && !A.wasser && welt.h(w.x, w.z) < welt.meer - 0.2) { rast = false; schlaf = 0; }      // Landtiere ruhen nicht im Wasser: erst ans Ufer
  if (enger !== null && es < 0.3 && rast) { rast = false; schlaf = 0; schub = Math.max(schub, 0.5); }      // Niemand legt sich auf einen anderen
  let tempo = schub * (0.07 + g[G.MUSKEL] * 0.27) * (w.krank ? 0.5 : 1) * tierwert(w, TEMPO);
  if (A) {
    tempo = (rast ? tempo : Math.max(tempo, 0.05)) * A.tempo; if (A.fliegt && !rast) tempo = Math.max(tempo, 0.3);      // Wer rastet, steht still, und Vögel sitzen
    const zu = (o) => { const a = Math.atan2(o.z - w.z, o.x - w.x) - w.r; return Math.atan2(Math.sin(a), Math.cos(a)); };
    if (jagt && nah && w.satt <= sim.takt && !schlaf) { const a = zu(nah), ziel = klemme(a / 0.38, -1, 1), f = Math.abs(a) < 0.2 ? 0 : klemme(1 - dreh * Math.sign(a) / 0.6); soll.fill(0); soll[0] = ziel - dreh; soll[1] = 0.8 - schub; soll[2] = nd < 3 + g[G.GROESSE] * 4 ? 1 - th(aus[2]) : 0; lerneInstinkt(w.hirn, ein, verd, soll, 0.15 * Math.max(0.15, w.reflJ)); w.reflJ += (klemme(f * 1.2 - 0.1) - w.reflJ) * 0.02; dr = klemme(a, -A.wende, A.wende) * (0.5 + 0.5 * w.reflJ) + dr * 0.5; tempo = Math.max(tempo, 0.2 * A.tempo * (0.5 + 0.5 * w.reflJ)); }
    else if (gs <= 0.1 && !rast) {
      if (herde && !heim && hd > (A.fliegt ? 50 : 16) && g[G.SOZIAL] > 0.4) { const a = zu(herde), ziel = klemme(a / 0.6, -1, 1), f = Math.abs(a) < 0.3 ? 0 : klemme(1 - dreh * Math.sign(a) / 0.4); if (Math.abs(a) > 0.3) { soll.fill(0); soll[0] = ziel - dreh; lerneInstinkt(w.hirn, ein, verd, soll, 0.06 * Math.max(0.15, w.reflH)); w.reflH += (klemme(f * 1.2 - 0.1) - w.reflH) * 0.01; } dr += klemme(a * 0.3, -A.wende, A.wende) * (0.4 + 0.6 * w.reflH) * zieht; }
      if (!heim) dr += schlendere(sim, w, A);
    }
    if (enger !== null && !schlaf) { const b = zu(enger), v = 1 - Math.sqrt(es); if (Math.abs(b) < 1.9) dr += (b > 0.15 || b > -0.15 && w.id < enger.id ? -1 : 1) * W * Math.min(1, v * 2.5); if (Math.abs(b) < 0.9 && es < 0.7) tempo *= 0.2 + es; else if (es < 0.39) tempo = Math.max(tempo, 0.12 * A.tempo); }      // Große Tiere gehen umeinander herum: wegdrehen, und wer dahinter steht, wartet
    if (A.gruppe === 'saurier' && sim.takt % 40 === w.id % 40 && r.chance(0.12) && !A.wasser) sim.signal('bruell', w.x, w.z, { art: w.art });
    tempo = w.tempo + (tempo - w.tempo) * (schlaf ? 0.6 : 0.25); dr = klemme(weiche(sim, w, A, dr, tempo), -W, W);
  }
  if (schlaf) dr = w.dr = 0;      // Wer schläft, liegt still und dreht sich nicht
  let nass = true;      // Lurche bleiben in der Nähe des Wassers, und ein Fisch, dem das Wasser wegläuft, schwimmt ihm nach
  const tief = !A && w.form > 2 && welt.h(w.x, w.z) < welt.meer - 0.7 && !bewohnbar(sim, w, welt.h(w.x, w.z)), insel = tief ? zurInsel(sim, w) ?? bergauf(welt, w) : null, harrt = tief && insel === null;      // Wer Beine hat und im tiefen Wasser gelandet ist, schwimmt zur Insel, bei Hochwasser bergauf ans Trockene
  if (harrt) { dr = w.dr = 0; schlaf = 0; tempo = 0; nass = false; }      // auf einer überspülten Kuppe: paddeln und abwarten
  else if (insel !== null) { dr = Math.atan2(Math.sin(insel - w.r), Math.cos(insel - w.r)); schlaf = 0; tempo = Math.max(tempo, 0.16); nass = false; }
  else if (!A && gs <= 0.1 && ((w.form === 2 || w.form < 2 && welt.meer > sim.erwaermung * 1.7 + 0.3) && !bewohnbar(sim, w, welt.h(w.x, w.z)) || w.form === 3 && !w.zug)) { const a = zumWasser(sim, w); if (a !== null) { const d = Math.atan2(Math.sin(a - w.r), Math.cos(a - w.r)); if (w.form < 3) { dr = d; schlaf = 0; tempo = Math.max(tempo, 0.16); nass = false; } else if (!schlaf) dr += klemme(d, -0.25, 0.25); } }
  // Wen es ins Meer zieht, der geht zur nächsten Küste
  if (w.zug && gs <= 0.1 && nische(w.zug).wasser && welt.h(w.x, w.z) > welt.meer + 0.2) { if (((sim.takt + w.id) & 14) === 0) suchKueste(sim, w); const a = Math.atan2(w.zz - w.z, w.zx - w.x) - w.r; if (!w.aus && w.zx !== w.x) dr = klemme(dr * 0.5 + klemme(Math.atan2(Math.sin(a), Math.cos(a)), -0.2, 0.2), -W, W); }
  if (w.zahm !== undefined && !tief) { const d2 = (w.x - w.zx) ** 2 + (w.z - w.zz) ** 2; if (d2 > 3.4 && gs <= 0.1) { const a = Math.atan2(w.zz - w.z, w.zx - w.x) - w.r; dr = klemme(Math.atan2(Math.sin(a), Math.cos(a)), -0.3, 0.3); } if (d2 < 9) tempo *= 0.45; }      // Vieh bleibt auf seiner Weide
  // Manches Netz will immer ein wenig in dieselbe Richtung. Damit niemand stundenlang auf der Stelle kreist, gewöhnt sich der Körper an einen Dauerdrall.
  if (!A && w.form > 1 && w.zahm === undefined && gs <= 0.1 && nass) { w.hang += (dr - w.hang) * 0.04; if (w.hang > 0.07) dr -= w.hang - 0.07; else if (w.hang < -0.07) dr -= w.hang + 0.07; }
  // Niemand reißt sich herum: Die Drehung hat Schwung. Nur wer flieht, schlägt Haken.
  w.dr += (dr - w.dr) * (A ? 0.4 : gs > 0.1 || !nass ? 1 : 0.5); w.r += w.dr;
  let prall = 0;
  const nx = w.x + Math.cos(w.r) * tempo, nz = w.z + Math.sin(w.r) * tempo;
  if (A) { if (umgeht(sim, w, A, nx, nz) && darfHin(sim, w, A, WEG.x, WEG.z)) { w.x = WEG.x; w.z = WEG.z; if (w.fest) w.fest--; } else { w.fest++; tempo = 0; prall = 1; } }
  else if (harrt) { /* bleibt, wo es ist */ } else if (!nass) { const h0 = tief || trocknet(sim, w) ? 99 : welt.h(w.x, w.z); let r0 = w.r; for (let i = 0; i < 9; i++) { r0 = w.r + (i & 1 ? 1 : -1) * ((i + 1) >> 1) * 0.5; const ax = w.x + Math.cos(r0) * tempo, az = w.z + Math.sin(r0) * tempo; if (welt.drin(ax, az) && welt.h(ax, az) < h0 + (i > 4 ? 0.03 : 0) && umgeht(sim, w, null, ax, az)) { w.x = WEG.x; w.z = WEG.z; w.r = r0; break; } } }      // bergab, notfalls über eine kleine Schwelle, aus einer abgeschnittenen Pfütze geradewegs zum Meer
  else if (welt.drin(nx, nz) && bewohnbar(sim, w, welt.h(nx, nz)) && umgeht(sim, w, null, nx, nz) && bewohnbar(sim, w, welt.h(WEG.x, WEG.z))) { w.x = WEG.x; w.z = WEG.z; if (w.aus) w.aus -= Math.sign(w.aus); }
  else {
    // An Küste und Hang in EINE Richtung wegdrehen und an ihr entlang weiter, nicht hin und her zappeln
    prall = 1; const seite = w.aus ? Math.sign(w.aus) : ein[4] !== ein[5] ? (ein[4] ? 1 : -1) : r.chance(0.5) ? 1 : -1; w.aus = seite * 8; w.r += seite * 0.6; w.dr = seite * 0.2;
    const ax = w.x + Math.cos(w.r) * tempo, az = w.z + Math.sin(w.r) * tempo; if (welt.drin(ax, az) && (bewohnbar(sim, w, welt.h(ax, az)) || gestrandet(sim, w, ax, az)) && umgeht(sim, w, null, ax, az)) { w.x = WEG.x; w.z = WEG.z; } else tempo = 0;
  }
  // Stehen zwei Riesen doch ineinander, rücken beide sacht auseinander, umso weniger, je näher sie dem rechten Abstand sind
  if (enger !== null && es < 0.6 && !schlaf) { const dx = w.x - enger.x, dz = w.z - enger.z, l = Math.hypot(dx, dz) || 1, s = 0.18 * (1 - Math.sqrt(es / 0.6)) / l, ax = w.x + dx * s, az = w.z + dz * s; if (darfHin(sim, w, A, ax, az) && umgeht(sim, w, A, ax, az) && WEG.x === ax) { w.x = ax; w.z = az; } }
  w.tempo = tempo;

  // --- Stoffwechsel ---
  // Im Schlaf wird verdaut, was am Tag gefressen wurde: Wer die halbe Zeit ruht, soll nicht schlechter leben als Zellen, die nie schlafen
  // Nach dem Einschlag gehört den Pelztieren die halb leere Insel: Warmes Blut holt aus jedem Bissen mehr heraus (sim.vorteil, siehe zaehle)
  const frei = A ? 1 : sim.vorteil[w.form];
  const zelle = welt.zelle(w.x, w.z);
  const biss = Math.min(welt.nahrung[zelle] * 0.14, 0.02 + g[G.GROESSE] * 0.02) * passung(kost, welt.grenze[zelle]) * (schlaf ? 0.75 : 1) * tierwert(w, BISS);
  welt.nahrung[zelle] -= biss;
  const gruppe = 1 + g[G.SOZIAL] * Math.min(freunde, 5) * 0.07;
  const nutzen = (frei > 2 ? 1.5 : 1) * (1 + zell * 1.5 + hirn * 1.9) * gruppe * (A ? 1 - 0.8 * g[G.JAGD] * g[G.JAGD] : 1 - 0.85 * klemme((g[G.JAGD] - 0.3) / 0.4));
  const atemnot = Math.max(0, g[G.ZELL] - sim.sauerstoff - 0.05) * 0.05;
  const kosten = 0.0062 * (1 + g[G.ZELL] * 0.75 + hirn * 0.8 + g[G.GROESSE] * 0.5 + g[G.SINN] * 0.25 + g[G.SOZIAL] * 0.1 + g[G.LAND] * 0.25 + g[G.ZIER] * 0.2)
    + schub * schub * g[G.MUSKEL] * 0.0035 + atemnot;
  w.auf += biss / (0.02 + g[G.GROESSE] * 0.02); w.aufT++; { const neu = futter(w.x, w.z); w.lohn0 = klemme((neu - hier) * 12 + (neu - 0.4) * 0.3 - prall * 0.6 - schub * schub * 0.08, -1, 1); }
  w.e = Math.min(eMax, w.e + biss * nutzen * (w.segen > 0 ? 1.5 : 1) - kosten * sim.kaelte * (schlaf ? 0.4 : 1) * (2 - tierwert(w, SPARSAM)));
  if (w.zahm !== undefined) w.e = Math.max(w.e, 0.5);      // Heu gibt es immer

  // Riesen kommen lange ohne Futter aus. Erst wenn die Sonne verschwindet, verhungern sie.
  // Von den anderen Bauplänen übersteht eine Handvoll auch das, ebenso die Pelztiere mit ihren Vorräten im Bau.
  if (A) w.e = sim.dunkel > 0.35 && !(A.rest && sim.bestand[w.art] <= A.rest) ? w.e - 0.02 - g[G.GROESSE] * 0.012 : Math.max(w.e, 0.5); else if (w.zug) w.e = Math.max(w.e, 0.4);
  // --- Jagd ---
  if (A) { if (jagt && nah && w.satt <= sim.takt && !schlaf && nd < 3 + g[G.GROESSE] * 4 && r.chance(0.28) && (aus[2] > 0 || r.chance(w.reflJ))) {
    const er = nah.art ? ARTEN[nah.art].kraft : nah.volk >= 0 ? 1 + (sim.volk(nah.volk)?.stufe || 0) * 0.45 + nah.koennen[5] : 0.6;
    if (A.beute !== 'gross' ? r.chance(0.5) : A.kraft * r.bereich(0.5, 1.2) + (hd < 40 ? 0.8 : 0) > er) { w.e = Math.min(eMax + 0.5, w.e + 0.9); w.satt = sim.takt + A.satt * (1 + 5 * (1 - jagdlust(w, A))); if (nah.volk >= 0 && !(sim.takt < sim.fressRuhe) && !sim.schutz) { sim.fressRuhe = sim.takt + 200; sim.schreibe(`Ein ${A.name} frisst ${nah.name} von den ${sim.volk(nah.volk)?.name}.`, 'zorn'); } sim.stirb(nah, 'gefressen'); if (A.gruppe === 'saurier') sim.signal('bruell', w.x, w.z, { art: w.art }); }
  } } else
  if (aus[2] > 0 && nah && !schlaf && w.zahm === undefined && g[G.JAGD] > 0.22 && nah.volk < 0 && !nah.art && !nah.zug && nah.zahm === undefined && !(sim.scheu && nah.form === 4) && nd < 1.3 + g[G.GROESSE] * 2 && nah.sippe !== w.sippe) {
    const ich = g[G.GROESSE] + g[G.MUSKEL] * 0.7 + g[G.JAGD] + r.zahl() * 0.6;
    const er = nah.gene[G.GROESSE] + nah.gene[G.MUSKEL] * 0.7 + nah.gene[G.SOZIAL] * 0.4 + r.zahl() * 0.6;
    w.e -= 0.012;
    if (ich > er + 0.25) { w.e = Math.min(eMax, w.e + nah.e * 0.75 * (0.4 + g[G.JAGD])); w.auf += 20; sim.stirb(nah, 'gefressen'); }
  }

  w.alter++;
  if (w.segen > 0) w.segen--;
  if (w.krank > 0) { w.krank--; w.e -= 0.006; if (nah && nd < 5 && !nah.krank && r.chance(0.015)) nah.krank = 220; }
  if (!bewohnbar(sim, w, welt.h(w.x, w.z))) w.e -= 0.02;
  if (w.e <= 0) return sim.stirb(w, w.krank ? 'seuche' : 'hunger');
  if (w.alter > w.maxAlter) return sim.stirb(w, 'alter');
  if (w.zahm !== undefined) return;      // Um den Nachwuchs im Stall kümmert sich das Volk (vieh.js)

  // --- Fortpflanzung ---
  const trieb = A || w.zug ? nachwuchs(sim, w) * (A ? 2 : 1) : w.e > eMax * (sim.fruchtbar ? 0.6 : 0.78) && w.alter > 30 + g[G.ZELL] * 45 ? 0.12 * Math.max(sim.platzWild, frei > 1 ? 0.25 : 0) * Math.min(2.5, w.nische * w.erfolg) * frei * (1 - 0.7 * Math.min(1, sim.dunkel || 0)) : 0;
  if (trieb > 0 && r.chance(trieb)) {
    const treu = w.liebe ? gefaehrte(sim, w, 30) : null, partner = treu && treu.id === w.liebe ? treu : g[G.ZELL] > 0.3 ? waehlePartner(sim, w) : null, zug = w.zug && (w.zug !== 'pelz' || !sim.dino?.pelz || sim.formen[4] < 8) ? w.zug : wohin(sim, w);
    const kind = neuesWesen(sim, w.x + r.bereich(-0.8, 0.8), w.z + r.bereich(-0.8, 0.8), w, partner, zug);
    ordneEin(sim, kind, w, zug);
    if (kind.form === 2 && !kind.art) { if (!bewohnbar(sim, kind, welt.h(kind.x, kind.z))) { const p = imWasserBei(sim, w, kind); if (!p) { w.e *= 0.9; return; } kind.x = p[0]; kind.z = p[1]; } }      // Fische kommen im Wasser zur Welt, auch wenn ihre Mutter schon an Land geht
    else if (!bewohnbar(sim, kind, welt.h(kind.x, kind.z)) || !kommtWeg(sim, kind)) { kind.x = w.x; kind.z = w.z; if (!kind.art && !kommtWeg(sim, kind)) { w.e *= 0.9; return; } }      // In einer Mulde ohne Ausweg wird nicht gelaicht
    kind.px = kind.x; kind.pz = kind.z;
    kind.e = w.e * 0.42; w.e *= 0.52;
    kind.mutter = w.id; sim.geboren.push(kind);
    sim.zaehler.geburten++;
  }
}

// Junge spielen Fangen: eine gedachte Gefahr aus zufälliger Richtung. So bleibt die Flucht im Netz, auch wenn lange keine Gefahr war.
const einS = new Float32Array(EIN), verdS = new Float32Array(VERDECKT), ausS = new Float32Array(AUS);
export function spiele(sim, w) {
  const fa = sim.z.bereich(-Math.PI, Math.PI); einS.fill(0); einS[10] = w.volk >= 0 ? w.e * 2 - 1 : 0.5; einS[13] = sim.z.bereich(0.15, 1); einS[16] = Math.sin(fa); einS[17] = Math.cos(fa);
  denke(w.hirn, einS, verdS, ausS); const dreh = Math.tanh(ausS[0]), ziel = klemme(fa / 0.38, -1, 1), f = Math.abs(fa) < 0.2 ? 0 : klemme(1 - dreh * Math.sign(fa) / 0.6);
  soll.fill(0); soll[0] = ziel - dreh; soll[1] = 1 - 1 / (1 + Math.exp(-ausS[1])); lerneInstinkt(w.hirn, einS, verdS, soll, 0.1); w.refl += (klemme(f * 1.2 - 0.1) - w.refl) * 0.02;
}
// Flucht der Menschen mit dem geerbten Instinkt-Netz ihrer tierischen Ahnen
export function fluchtnetz(sim, w, g) {
  ein.fill(0); const fa0 = Math.atan2(g.z, g.x) - w.r, fa = Math.atan2(Math.sin(fa0), Math.cos(fa0)); ein[10] = w.e * 2 - 1; ein[13] = g.staerke; ein[16] = Math.sin(fa); ein[17] = Math.cos(fa);
  denke(w.hirn, ein, verd, aus); const dreh = Math.tanh(aus[0]), schub = 1 / (1 + Math.exp(-aus[1])), ziel = klemme(fa / 0.38, -1, 1), f = Math.abs(fa) < 0.2 ? 0 : klemme(1 - dreh * Math.sign(fa) / 0.6);
  soll.fill(0); soll[0] = ziel - dreh; soll[1] = 1 - schub; lerneInstinkt(w.hirn, ein, verd, soll, 0.15 * Math.max(0.15, w.refl)); w.refl += (klemme(f * 1.2 - 0.1) - w.refl) * 0.02;
  w.r += dreh * 0.76 + Math.atan2(Math.sin(fa - dreh * 0.76), Math.cos(fa - dreh * 0.76)) * w.refl;
  return Math.max(schub, w.refl);
}

export const passung = (kost, grenze) => { const d = Math.abs(kost - (grenze > 1.5 ? 1 : grenze / 1.5)); return d > 0.6 ? 0.4 : 1.1 - d * 1.1667; };
