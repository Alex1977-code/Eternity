// Schauplätze auf den Kontinenten: In jedem besiedelten Land lebt ein Ort mit denselben denkenden Menschen wie auf der Insel.
// Ihre Vorfahren kamen mit den Schiffen, deshalb erben sie Gene, Gehirne, Kultur und Geschichten der Inselbewohner.
import { klemme } from './zufall.js';
import { NN } from './welt.js';
import { neuesWesen, G, formVon } from './leben.js';
import { neuesVolk, trittBei, STUFE_AB, TECHNIK } from './volk.js';
import { errichte } from './siedlung.js';
import { REGIONEN, reichBei, imKrieg, weltstufe } from './weltreiche.js';
import { merke } from './seele.js';
import { lebensraum, ordneEin } from './saurier.js';
import { ortFall, ortMit, ortVerb, reichDat } from './grammatik.js';

// Landschaft je Region: gruen = Fruchtbarkeit, wueste = Anteil Sand, palmen, wald, berg = Höhe, huegel, wasser
const L = (gruen, wueste, palmen, wald, berg, huegel, wasser) => ({ gruen, wueste, palmen, wald, berg, huegel, wasser });
export const LANDSCHAFT = [
  L(1, 0, 0, 0.9, 7, 5, 'fluss'), L(0.55, 0.45, 0, 0.35, 22, 8, 'fluss'), L(0.7, 0, 0, 1, 12, 6, 'see'), L(1, 0.1, 0.8, 0.8, 18, 8, 'see'), L(0.7, 0.2, 0, 0.4, 26, 10, 'see'), L(1.25, 0, 0.9, 1.2, 5, 4, 'fluss'), L(0.95, 0.15, 0.7, 0.7, 9, 7, 'fluss'), L(0.85, 0.1, 0, 0.25, 4, 3, 'fluss'),
  L(1, 0, 0, 0.7, 6, 5, 'fluss'), L(0.75, 0, 0, 1.1, 12, 6, 'see'), L(0.9, 0, 0, 0.5, 3, 3, 'fluss'), L(0.7, 0.25, 0.3, 0.35, 15, 9, 'see'), L(0.22, 0.95, 1, 0, 8, 6, 'see'), L(0.85, 0.3, 0.8, 0.45, 5, 4, 'fluss'), L(1.2, 0, 0.8, 1.2, 8, 5, 'fluss'), L(0.7, 0.35, 0.4, 0.25, 25, 7, 'see'), L(0.65, 0.4, 0.2, 0.3, 14, 6, 'fluss'),
  L(0.3, 0.9, 1, 0, 10, 6, 'fluss'), L(0.5, 0.4, 0, 0.1, 20, 6, 'see'), L(0.6, 0, 0, 1.2, 8, 5, 'fluss'), L(1.1, 0.1, 0.8, 0.5, 10, 5, 'fluss'), L(1.05, 0, 0.1, 0.6, 18, 9, 'fluss'), L(1, 0, 0.1, 0.9, 25, 8, 'see'), L(1.25, 0, 1, 1.1, 14, 7, 'fluss'), L(0.35, 0.85, 0.3, 0.15, 8, 4, 'see'),
];

// Fische und Vögel kommen von der Insel, als Nachkommen derer, die jetzt dort leben (sonst von denen, die schon hier sind)
function siedleAn(sim, art, zahl) {
  const z = sim.z, fisch = art === 'fisch', passt = (w) => !w.tot && w.volk < 0 && (fisch ? w.form === 2 && !w.art && !w.zug : w.art === art && !w.zug); let l = sim.haupt.wesen.filter(passt); if (!l.length) l = sim.wesen.filter(passt); if (!l.length) return;
  for (let n = 0, k = 0; n < zahl && k < 3000; k++) {
    const x = z.bereich(-70, 70), q = z.bereich(-70, 70), h = sim.welt.h(x, q) - sim.welt.meer, a = z.wahl(l); if (!sim.welt.drin(x, q) || (fisch ? h > -0.8 : !lebensraum(a, h))) continue;
    const w = neuesWesen(sim, x, q, a, a); if (fisch) { w.form = formVon(w.gene); if (w.form !== 2) continue; w.sippe = -3; } else { ordneEin(sim, w, a); w.sippe = -10; } w.alter = fisch ? 80 : 120; w.e = 1; sim.wesen.push(w); n++;
  }
}
// Ist eine Art hier fast verschwunden, ziehen neue Tiere zu
const MINDEST = { fisch: 4, moewe: 2, adler: 2 };
function zuzug(sim) {
  const n = { fisch: 0, moewe: 0, adler: 0 }; for (const w of sim.wesen) if (!w.tot && w.volk < 0) { if (w.art) n[w.art]++; else if (w.form === 2) n.fisch++; }
  for (const k in MINDEST) if (n[k] < MINDEST[k]) siedleAn(sim, k, MINDEST[k] - n[k] + 1);
}

export function gruendeOrt(sim) {
  const h = sim.haupt, i = sim.ort, z = sim.z, re = reichBei(h, i), reg = h.erde.regionen[i], spitze = h.voelker.reduce((m, v) => Math.max(m, v.wissen), 0) || STUFE_AB[h.erde.stufe || 2];
  const quelle = h.wesen.filter((w) => w.volk >= 0 && w.talent), eigene = quelle.filter((w) => w.volk === re?.volk), ahnen = eigene.length > 5 ? eigene : quelle, tiere = h.wesen.filter((w) => w.form === 4 && !w.art && w.volk < 0);
  sim.jahr = h.jahr; sim.jahrNull = h.jahrNull; sim.zeitalter = sim.hoechstes = h.zeitalter; sim.erwaermung = h.erwaermung; sim.sauerstoff = 1;
  sim.welt.grenzenNeu(1); for (let k = 0; k < NN * NN; k++) sim.welt.nahrung[k] = sim.welt.grenze[k] * 0.8;
  const zahl = Math.round(klemme(46 + 34 * Math.log10(Math.max(1, reg.ew * 1000)), 40, 200));
  const orte = [[8, 12, 0.7], [-34, 30, 0.3]];
  orte.forEach(([x, q, anteil], k) => {
    const v = neuesVolk(sim, x, q, k ? null : re?.name, k ? (re.farbe + 0.37) % 1 : re?.farbe); if (!v) return;
    v.wissen = spitze * (k ? 0.82 : 0.96); let st = 0; while (st < 7 && v.wissen >= STUFE_AB[st + 1]) st++; v.stufe = st; while (v.techniken < TECHNIK.length && v.wissen >= TECHNIK[v.techniken][0]) v.techniken++;
    v.staat = k && st > 2 ? undefined : re?.staat; if (v.staat) { v.rueckhalt = 0.65; v.ungleich = re.ungleich ?? 0.3; } v.glaube = reg.glaube; v.stimmung = reg.stimmung; v.gottesbild = 0; v.nahrung = 60; v.dichte = 1;
    const n = Math.max(8, Math.round(zahl * anteil));
    for (let m = 0; m < n; m++) {
      const a = ahnen.length ? z.wahl(ahnen) : null, b = ahnen.length ? z.wahl(ahnen) : null, w = neuesWesen(sim, v.x + z.bereich(-6, 6), v.z + z.bereich(-6, 6), a, b);
      w.gene[G.HIRN] = Math.max(w.gene[G.HIRN], 0.55); w.gene[G.LAND] = Math.max(w.gene[G.LAND], 0.6); w.gene[G.ZELL] = Math.max(w.gene[G.ZELL], 0.5); w.form = formVon(w.gene); w.name = '';
      w.alter = Math.round(z.bereich(60, 800)); w.maxAlter = w.alter + z.bereich(200, 700); w.e = 0.8; w.mutter = null;
      trittBei(sim, w, v, a, b); w.mutter = null; w.volk = v.id;
      const gut = z.ganz(6); w.koennen[gut] = Math.max(w.koennen[gut], z.bereich(0.3, 0.75));
      if (m < 6) merke(sim, w, `Unsere Vorfahren kamen mit Schiffen von einer Insel ${ortFall(REGIONEN[i].name, 'nach')}.`, 0.8, 'den Ältesten');
      sim.wesen.push(w);
    }
    v.pop = n;
    // Die Orte stehen schon: gründen, bauen, bis alle wohnen und die wichtigsten Gebäude da sind
    errichte(sim, v, sim.wesen.filter((w) => w.volk === v.id), k ? 1 + (n > 14 && z.chance(0.65)) : 1 + klemme(Math.round(n / 15 + z.bereich(-1, 0.6)), 1, 4));
  });
  if (sim.voelker.length === 2) sim.voelker[0].beziehung[sim.voelker[1].id] = sim.voelker[1].beziehung[sim.voelker[0].id] = z.bereich(-0.1, 0.5);
  for (let k = 0, n = 0; k < 400 && n < 26; k++) {
    const x = z.bereich(-70, 70), q = z.bereich(-70, 70), hh = sim.welt.h(x, q); if (!tiere.length || hh < 0.8 || hh > 9) continue;
    const a = z.wahl(tiere), w = neuesWesen(sim, x, q, a, a); w.form = formVon(w.gene); w.sippe = -1 - w.form; w.alter = 80; w.e = 1; if (w.form >= 5) continue; sim.wesen.push(w); n++;
  }
  siedleAn(sim, 'fisch', 12);
  // Möwen und Adler sind den Schiffen gefolgt: Nachkommen der Vögel, die jetzt auf der Insel leben
  siedleAn(sim, 'moewe', 5); siedleAn(sim, 'adler', 4);
  sim.gebaeudeVersion++; sim.chronik.length = 0; sim.signale.length = 0; sim.takt = 1000; sim.stelleOrtszeit();
  sim.schreibe(`${ortMit(REGIONEN[i].name, 'In')} leben jetzt die Nachfahren der Inselbewohner.`, 'zeit');
}

// Alle 100 Takte: Die große Welt wirkt auf den Ort
export function ortzeit(sim) {
  const h = sim.haupt, i = sim.ort, reg = h.erde.regionen[i], re = reichBei(h, i), z = sim.z; if (!reg || !re) return;
  sim.zeitalter = sim.hoechstes = h.zeitalter; sim.jahrNull = h.jahrNull; sim.vollendet = h.vollendet; sim.ausbreitung = h.ausbreitung; sim.sauerstoff = 1;
  if (!sim.effekte.some((e) => e.typ === 'klimawandel' || e.typ === 'eiszeit')) sim.erwaermung = h.erwaermung;
  const spitze = h.voelker.reduce((m, v) => Math.max(m, v.wissen), 0);
  sim.voelker.forEach((v, k) => { v.wissen += Math.max(0, spitze * (k ? 0.86 : 0.97) - v.wissen) * 0.06; });
  const v = sim.voelker[0];
  if (v) {
    if (v.name !== re.name) { if (v.reich !== undefined && v.reich !== re.id) sim.schreibe(`${ortFall(REGIONEN[i].name, 'nom', true)} ${ortVerb(REGIONEN[i].name, 'gehört', 'gehören')} nun zu ${reichDat(re)}.`, 'zeit'); v.name = re.name; v.farbe = re.farbe; sim.gebaeudeVersion++; } v.reich = re.id;
    if (re.staat && v.staat !== re.staat && (v.seitStaat || 0) > 400) { v.staat = re.staat; v.seitStaat = 0; v.rueckhalt = 0.7; }
    // Stimmung und Glaube wandern zwischen dem Ort und seinem Land hin und her
    v.stimmung = klemme(v.stimmung + (reg.stimmung - v.stimmung) * 0.05); reg.glaube = klemme(reg.glaube + (v.glaube - reg.glaube) * 0.06); reg.stimmung = klemme(reg.stimmung + (v.stimmung - reg.stimmung) * 0.03);
  }
  zuzug(sim);
  // Krieg ist hier kein Zahlenspiel: Geschosse schlagen ein
  if (imKrieg(h, i) && z.chance(0.45)) sim.beschuss();
  if (reg.seuche && !sim.wesen.some((w) => w.krank)) for (const w of sim.wesen) if (w.volk >= 0 && z.chance(0.15)) w.krank = 240;
  // Sterben zu viele, ziehen Menschen aus dem Umland zu
  if (sim.menschen < 14 && sim.voelker[0]) { const q = sim.wesen.find((w) => w.volk >= 0) || h.wesen.find((w) => w.volk >= 0 && w.talent); if (q) for (let k = 0; k < 4; k++) { const a = neuesWesen(sim, v.x + z.bereich(-3, 3), v.z + z.bereich(-3, 3), q, q); a.form = formVon(a.gene); a.alter = 150; trittBei(sim, a, v, q, q); a.mutter = null; sim.wesen.push(a); } }
}
export { weltstufe };
