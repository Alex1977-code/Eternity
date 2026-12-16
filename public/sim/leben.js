// Wildes Leben: vom Einzeller bis zum Urmenschen. Jede Bewegung kommt aus dem Instinkt-Netz;
// angeborene Reflexe lehren es und treten zurück, sobald es die Sache selbst kann.
import { klemme } from './zufall.js';
import { ARTEN, lebensraum, erbe, riesenDa } from './saurier.js';
import { denke, zufallsNetz, mutiere, lerneInstinkt, kreuzeZellen, INSTINKT, KULTUR, EIN, VERDECKT, AUS } from './gehirn.js';

import { G, GENE } from './gene.js'; export { G, GENE };
import { waehlePartner, neueArt } from './arten.js';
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

export function leeresWesen() { return { reflN: 1, sippe: 0, nische: 1, erfolg: 1, aufT: 0, linie: 0, bund: undefined, ratS: undefined, eigS: undefined, rat: false, mein: null, refl: 1, reflH: 1, reflJ: 1, auf: 0, m2: 0, m3: 0, lohn0: 0, id: 0, x: 0, z: 0, px: 0, pz: 0, r: 0, e: 0.6, alter: 0, gene: null, hirn: null, kultur: null, m0: 0, m1: 0, gen: 0, form: 0, volk: -1, name: '', tat: -1, rest: 0, zx: 0, zz: 0, krank: 0, segen: 0, tempo: 0, tot: false, maxAlter: 0, talent: undefined, koennen: undefined, angst: undefined, freund: undefined, mutter: undefined, grund: undefined, glaube: undefined, erinnerung: undefined, flieht: undefined, betet: undefined, ein: undefined, verd: undefined, p: undefined, eng: undefined, not: undefined, beute: undefined, schnitt: undefined, lohn: undefined, erzaehlt: undefined, erzaehltBis: undefined, andachtNr: undefined, kommt: undefined, char: undefined, sagt: undefined, posse: undefined, re: undefined, schau: undefined, schauAb: undefined, schreck: undefined, art: undefined, verkuendet: undefined, }; }
// Zeitfenster der Evolution: [höchstes Land-Gen, höchstes Gehirn-Gen] für Junge wilder Eltern
export function deckel(sim, sippe) {
  if (sim.ort !== null) return [1, 1];
  if (!sim.dino) return [sim.hoechstes < 4 ? 0.57 : 1, 1];
  if (!sim.dino.pelz) return [0.57, 0.3];
  if (sim.takt < (sim.dino.pelzAb ?? -1e9) + 1200) return [1, 0.47];
  if (sim.voelker.length && sim.natur && !sim.menschenArt.includes(sippe) && (sim.menschenArt.length >= 3 || sim.takt > sim.menschAb + 2500)) return [1, 0.49];
  return [1, 1];
}
export function neuesWesen(sim, x, z, eltern = null, partner = null) {
  const r = sim.z;
  const w = {
    reflN: 1, sippe: 0, nische: 1, erfolg: 1, aufT: 0, linie: 0, bund: undefined, ratS: undefined, eigS: undefined, rat: false, mein: null, auf: 0, m2: 0, m3: 0, lohn0: 0, refl: 1, reflH: 1, reflJ: 1, id: sim.naechsteId++, x, z, px: x, pz: z, r: r.bereich(0, Math.PI * 2), e: 0.6, alter: 0,
    gene: new Float32Array(GENE), hirn: null, kultur: null, m0: 0, m1: 0, gen: 0, form: 0,
    volk: -1, name: '', tat: -1, rest: 0, zx: x, zz: z, krank: 0, segen: 0, tempo: 0, tot: false, maxAlter: 0,
    talent: undefined, koennen: undefined, angst: undefined, freund: undefined, mutter: undefined, grund: undefined, glaube: undefined, erinnerung: undefined, flieht: undefined, betet: undefined, ein: undefined, verd: undefined, p: undefined, eng: undefined, not: undefined, beute: undefined, schnitt: undefined, lohn: undefined, erzaehlt: undefined, erzaehltBis: undefined, andachtNr: undefined, kommt: undefined, char: undefined, sagt: undefined, posse: undefined, re: undefined, schau: undefined, schauAb: undefined, schreck: undefined, art: undefined, verkuendet: undefined,
  };
  if (eltern) {
    const p = partner || eltern;
    for (let i = 0; i < GENE; i++) {
      let g = r.chance(0.5) ? eltern.gene[i] : p.gene[i];
      const treib = sim.mutation;
      g += r.normal() * 0.045 * treib + (sim.wille[i] || 0);
      if (i < 4) g += 0.0045 * treib;             // Null-Kraft-Regel: Komplexität driftet leicht nach oben
      w.gene[i] = i === G.FARBE ? ((g % 1) + 1) % 1 : klemme(g);
    }
    if (eltern.volk < 0 && !eltern.art && eltern.form < 5) { const [l, h] = deckel(sim, eltern.sippe); if (w.gene[G.LAND] > l) w.gene[G.LAND] = l; if (w.gene[G.HIRN] > h) w.gene[G.HIRN] = h; } else if (riesenDa(sim) && eltern.form < 5) w.gene[G.LAND] = Math.min(w.gene[G.LAND], 0.57);
    w.sippe = eltern.sippe; w.nische = eltern.nische;
    const kopf = Math.min(w.gene[G.HIRN], Math.max(0, (w.gene[G.ZELL] - 0.22) * 1.6));
    w.hirn = mutiere(p === eltern ? Float32Array.from(eltern.hirn) : kreuzeZellen(eltern.hirn, p.hirn, r), r, 0.07 * (1 - 0.8 * Math.min(1, kopf * 2)), 0.35 * sim.mutation);
    w.refl = (eltern.refl + p.refl) / 2; w.reflH = (eltern.reflH + p.reflH) / 2; w.reflJ = (eltern.reflJ + p.reflJ) / 2; w.reflN = (eltern.reflN + p.reflN) / 2;
    w.kultur = mutiere(Float32Array.from(eltern.kultur), r, 0.05, 0.15);
    w.gen = Math.max(eltern.gen, p.gen) + 1;
  } else {
    w.gene.set([0.03, 0.12, 0, 0, 0.1, 0.1, 0.05, 0.15, r.zahl(), 0.5, 0.08]);
    for (let i = 0; i < GENE; i++) if (i !== G.FARBE) w.gene[i] = klemme(w.gene[i] + r.normal() * 0.03);
    w.hirn = zufallsNetz(INSTINKT, r, 0.8);
    w.kultur = zufallsNetz(KULTUR, r, 0.35);
  }
  w.form = formVon(w.gene);
  w.maxAlter = (210 + w.gene[G.ZELL] * 260) * r.bereich(0.75, 1.25);
  return w;
}

// Wie hoch ein Wesen an Land darf und wie tief ins Wasser
export function bewohnbar(sim, w, h) {
  const land = w.gene[G.LAND], o = h - sim.welt.meer;
  if (w.art) return lebensraum(w, o);
  if (w.form < 2 && o > 0.3) return false;            // Zellen und Kolonien vertrocknen an Land
  if (o >= 0) return land > 0.04 && o < Math.pow(land, 1.4) * 26;
  return o > (land > 0.62 ? -0.7 - (1 - land) * 6 : -9);
}

export function lebe(sim, w) {
  const g = w.gene, welt = sim.welt, r = sim.z, A = w.art ? ARTEN[w.art] : null;
  const zell = Math.min(g[G.ZELL], sim.sauerstoff), hirn = Math.min(g[G.HIRN], Math.max(0, (g[G.ZELL] - 0.22) * 1.6));
  const sicht = 1.6 + g[G.SINN] * 7;
  const kost = g[G.KOST], futter = (x, z) => { const i = welt.zelle(x, z); return welt.nahrung[i] * passung(kost, welt.grenze[i]); }, hier = futter(w.x, w.z);

  // --- Sinne ---
  const k = Math.cos(w.r), s = Math.sin(w.r), kl = Math.cos(w.r - 0.8), sl = Math.sin(w.r - 0.8), kr = Math.cos(w.r + 0.8), sr = Math.sin(w.r + 0.8);
  const vx = w.x + k * sicht, vz = w.z + s * sicht, lx = w.x + kl * sicht, lz = w.z + sl * sicht, rx = w.x + kr * sicht, rz = w.z + sr * sicht;
  ein[0] = (futter(lx, lz) - hier) * 3; ein[1] = (futter(vx, vz) - hier) * 3; ein[2] = (futter(rx, rz) - hier) * 3;
  ein[3] = hier * 2 - 1;
  ein[4] = bewohnbar(sim, w, welt.h(lx, lz)) ? 0 : 1; ein[5] = bewohnbar(sim, w, welt.h(rx, rz)) ? 0 : 1;
  let bezug = 0, nq = 64, nah = null, nd = 64, freunde = 0, herde = null, hd = 1e9;
  const GI = sim.gitter, ci = klemme(((w.x + 100) / 8) | 0, 0, 24), cj = klemme(((w.z + 100) / 8) | 0, 0, 24), b1 = cj < 24 ? cj + 1 : 24, a1 = ci < 24 ? ci + 1 : 24, X = w.x, Z = w.z, art = w.art, jagt = A ? A.jagt : 0;
  for (let b = cj > 0 ? cj - 1 : 0; b <= b1; b++) for (let a = ci > 0 ? ci - 1 : 0; a <= a1; a++) {
    const l = GI[b * 25 + a];
    for (let q = 0; q < l.length; q++) {
      const o = l[q], dx = o.x - X, dz = o.z - Z, d = dx * dx + dz * dz;
      if (d >= 64 && !A || o === w || o.tot) continue;
      if (A ? o.art === art : o.sippe === w.sippe && o.volk < 0 && !o.art) { if (d < hd) { hd = d; herde = o; } if (jagt) continue; }
      if (A) { if (d < nd) { nd = d; nah = o; } } else { const f = frisst(o, w) ? 1 : frisst(w, o) ? -1 : 0, q = f ? d * 0.25 : d; if (q < nq) { nq = q; nd = d; nah = o; bezug = f; } }
      if (d < 30 && o.form === w.form && o.gene[G.SOZIAL] > 0.25) freunde++;
    }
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
  if (herde) { const a = Math.atan2(herde.z - w.z, herde.x - w.x) - w.r, d = Math.min(1, Math.sqrt(hd) / 8); ein[18] = Math.sin(a) * d; ein[19] = Math.cos(a) * d; }
  const beute = nah && (A ? A.jagt && !nah.art?.startsWith('langhals') : bezug < 0); ein[20] = beute ? 1 : 0; ein[21] = Math.max(-1, Math.min(1, w.lohn0));

  // --- Denken und Handeln ---
  denke(w.hirn, ein, verd, aus);
  w.m0 = Math.tanh(aus[3]); w.m1 = Math.tanh(aus[4]); w.m2 = Math.tanh(aus[5]); w.m3 = Math.tanh(aus[6]);
  const dreh = Math.tanh(aus[0]), lust = Math.min(1, hirn * 2.2), n1 = r.normal(), n2 = r.normal();
  w.r += dreh * 0.38 + ruf * 0.3 + n1 * 0.04;
  let schub = 1 / (1 + Math.exp(-aus[1] - n2 * 0.5 * lust));
  if (lust > 0.02 && (sim.takt + w.id) % 4 === 0) {
    const o = herde; if (o && hd < 64 && o.alter > 60 && o.auf * (w.aufT + 1) > (w.alter > 60 ? w.auf * (o.aufT + 1) * 1.1 : 0)) {
      denke(o.hirn, ein, verd2, aus2); denke(w.hirn, ein, verd, aus); soll.fill(0); soll[0] = Math.tanh(aus2[0]) - Math.tanh(aus[0]); soll[1] = 1 / (1 + Math.exp(-aus2[1])) - 1 / (1 + Math.exp(-aus[1])); soll[2] = Math.tanh(aus2[2]) - Math.tanh(aus[2]); for (let i = 3; i < 7; i++) soll[i] = 0.5 * (Math.tanh(aus2[i]) - Math.tanh(aus[i]));
      lerneInstinkt(w.hirn, ein, verd, soll, 0.05 * lust);
    }
  }
  // Angeborener Reflex: Er lehrt das Netz und tritt zurück, je besser es selbst flieht
  if (gs > 0.1 && hirn > 0.12) {
    const ziel = klemme(fa / 0.38, -1, 1), f = Math.abs(fa) < 0.2 ? 0 : klemme(1 - dreh * Math.sign(fa) / 0.6);
    soll.fill(0); soll[0] = ziel - dreh; soll[1] = 1 - schub; lerneInstinkt(w.hirn, ein, verd, soll, 0.15 * Math.max(0.15, w.refl)); w.refl += (klemme(f * 1.2 - 0.1) - w.refl) * 0.02;
    w.r += Math.atan2(Math.sin(fa - dreh * 0.38), Math.cos(fa - dreh * 0.38)) * 0.5 * w.refl; schub += (1 - schub) * w.refl;
  }
  if (w.alter < 120 && hirn > 0.12 && (sim.takt + w.id) % 6 === 0) spiele(sim, w);
  let tempo = schub * (0.07 + g[G.MUSKEL] * 0.27) * (w.krank ? 0.5 : 1);
  if (A) {
    tempo = Math.max(tempo, 0.05) * A.tempo; if (A.fliegt) tempo = Math.max(tempo, 0.3);
    const zu = (o, k) => { const a = Math.atan2(o.z - w.z, o.x - w.x) - w.r; w.r += Math.atan2(Math.sin(a), Math.cos(a)) * k; };
    if (A.jagt && nah && !nah.art?.startsWith('langhals') && w.e < 1.5 && nd < 50) { const a = Math.atan2(Math.sin(Math.atan2(nah.z - w.z, nah.x - w.x) - w.r), Math.cos(Math.atan2(nah.z - w.z, nah.x - w.x) - w.r)), ziel = klemme(a / 0.38, -1, 1), f = Math.abs(a) < 0.2 ? 0 : klemme(1 - dreh * Math.sign(a) / 0.6); soll.fill(0); soll[0] = ziel - dreh; soll[1] = 0.8 - schub; soll[2] = nd < 3 + g[G.GROESSE] * 4 ? 1 - Math.tanh(aus[2]) : 0; lerneInstinkt(w.hirn, ein, verd, soll, 0.15 * Math.max(0.15, w.reflJ)); w.reflJ += (klemme(f * 1.2 - 0.1) - w.reflJ) * 0.02; zu(nah, 0.22 * w.reflJ); tempo = Math.max(tempo, 0.2 * A.tempo * w.reflJ); } else if (herde && hd > (A.fliegt ? 30 : 16) && g[G.SOZIAL] > 0.4) { const b = Math.atan2(herde.z - w.z, herde.x - w.x) - w.r, a = Math.atan2(Math.sin(b), Math.cos(b)), ziel = klemme(a / 0.6, -1, 1), f = Math.abs(a) < 0.3 ? 0 : klemme(1 - dreh * Math.sign(a) / 0.4); if (Math.abs(a) > 0.3) { soll.fill(0); soll[0] = ziel - dreh; lerneInstinkt(w.hirn, ein, verd, soll, 0.06 * Math.max(0.15, w.reflH)); w.reflH += (klemme(f * 1.2 - 0.1) - w.reflH) * 0.01; } zu(herde, 0.06 * w.reflH); }
    if (sim.takt % 40 === w.id % 40 && r.chance(0.12) && !A.wasser) sim.signal('bruell', w.x, w.z, { art: w.art });
  }
  let prall = 0;
  const nx = w.x + Math.cos(w.r) * tempo, nz = w.z + Math.sin(w.r) * tempo;
  if (welt.drin(nx, nz) && bewohnbar(sim, w, welt.h(nx, nz))) { w.x = nx; w.z = nz; }
  else { w.r += r.bereich(1.2, 2.4) * (r.chance(0.5) ? 1 : -1); tempo = 0; prall = 1; }
  w.tempo = tempo;

  // --- Stoffwechsel ---
  const zelle = welt.zelle(w.x, w.z);
  const biss = Math.min(welt.nahrung[zelle] * 0.14, 0.02 + g[G.GROESSE] * 0.02) * passung(kost, welt.grenze[zelle]);
  welt.nahrung[zelle] -= biss;
  const gruppe = 1 + g[G.SOZIAL] * Math.min(freunde, 5) * 0.07;
  const nutzen = (1 + zell * 1.5 + hirn * 1.9) * gruppe * (A ? 1 - 0.8 * g[G.JAGD] * g[G.JAGD] : 1 - 0.85 * klemme((g[G.JAGD] - 0.3) / 0.4));
  const atemnot = Math.max(0, g[G.ZELL] - sim.sauerstoff - 0.05) * 0.05;
  const kosten = 0.0062 * (1 + g[G.ZELL] * 0.75 + hirn * 0.8 + g[G.GROESSE] * 0.5 + g[G.SINN] * 0.25 + g[G.SOZIAL] * 0.1 + g[G.LAND] * 0.25 + g[G.ZIER] * 0.2)
    + schub * schub * g[G.MUSKEL] * 0.0035 + atemnot;
  w.auf += biss / (0.02 + g[G.GROESSE] * 0.02); w.aufT++; { const neu = futter(w.x, w.z); w.lohn0 = klemme((neu - hier) * 12 + (neu - 0.4) * 0.3 - prall * 0.6 - schub * schub * 0.08, -1, 1); }
  w.e = Math.min(eMax, w.e + biss * nutzen * (w.segen > 0 ? 1.5 : 1) - kosten * sim.kaelte);

  // Riesen kommen lange ohne Futter aus. Erst wenn die Sonne verschwindet, verhungern sie.
  if (A) w.e = sim.dunkel > 0.35 ? w.e - 0.004 - g[G.GROESSE] * 0.006 : Math.max(w.e, 0.5);
  // --- Jagd ---
  if (A?.jagt && nah && nd < 3 + g[G.GROESSE] * 4 && nah.form >= 2 && !(nah.art && ARTEN[nah.art].fliegt) && r.chance(0.14) && (aus[2] > 0 || r.chance(w.reflJ))) {
    const er = nah.art ? ARTEN[nah.art].kraft : nah.volk >= 0 ? 1 + (sim.volk(nah.volk)?.stufe || 0) * 0.45 + nah.koennen[5] : 0.6;
    if (A.kraft * r.bereich(0.5, 1.2) + (hd < 40 ? 0.8 : 0) > er) { w.e = Math.min(eMax + 0.5, w.e + 0.9); if (nah.volk >= 0 && !(sim.takt < sim.fressRuhe) && !sim.schutz) { sim.fressRuhe = sim.takt + 200; sim.schreibe(`Ein ${A.name} frisst ${nah.name} von den ${sim.volk(nah.volk)?.name}.`, 'zorn'); } sim.stirb(nah, 'gefressen'); sim.signal('bruell', w.x, w.z, { art: w.art }); }
  } else
  if (aus[2] > 0 && nah && g[G.JAGD] > 0.22 && nah.volk < 0 && nd < 1.3 + g[G.GROESSE] * 2 && (A ? nah.art !== w.art : nah.sippe !== w.sippe)) {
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

  // --- Fortpflanzung ---
  if (w.e > eMax * (sim.fruchtbar ? 0.6 : 0.78) && w.alter > 30 + g[G.ZELL] * 45 && r.chance(A ? 0.02 * sim.platzWild : 0.12 * sim.platzWild * Math.min(2.5, w.nische * w.erfolg) * (1 - 0.7 * Math.min(1, sim.dunkel || 0)))) {
    const partner = g[G.ZELL] > 0.3 ? waehlePartner(sim, w) : null;
    const kind = neuesWesen(sim, w.x + r.bereich(-0.8, 0.8), w.z + r.bereich(-0.8, 0.8), w, partner);
    // Ein Junges zurückgeholter Saurier, für das kein Platz mehr ist, begründet notfalls eine eigene Art
    if (A && !erbe(sim, kind, w) && sim.ort === null && !sim.arten.some((a) => a.id === kind.sippe)) { const alt = kind.sippe; kind.sippe = neueArt(sim, kind.gene, kind.form).id; for (const o of sim.wesen) if (o.sippe === alt) o.sippe = kind.sippe; }
    if (!bewohnbar(sim, kind, welt.h(kind.x, kind.z))) { kind.x = w.x; kind.z = w.z; }
    kind.px = kind.x; kind.pz = kind.z;
    kind.e = w.e * 0.42; w.e *= 0.52;
    sim.geboren.push(kind);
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
export const frisst = (a, b) => a.sippe !== b.sippe && b.volk < 0 && a.volk < 0 && !b.art && !a.art && a.gene[G.JAGD] > 0.35 && a.gene[G.GROESSE] + a.gene[G.MUSKEL] * 0.7 + a.gene[G.JAGD] > b.gene[G.GROESSE] + b.gene[G.MUSKEL] * 0.7 + 0.3;
