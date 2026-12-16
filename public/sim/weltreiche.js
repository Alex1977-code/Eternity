// Die übrige Welt: 25 Regionen mit eigener Bevölkerung, Reiche, Wanderung, Enge, Kriege und Frieden.
// Auf der Insel beginnt alles. Wird sie zu voll, entlädt sich die Enge in Streit um Land oder in Auswanderung.
import { klemme } from './zufall.js';
import { kann } from './volk.js';
import { weltpolitik, systemnaehe, staat } from './politik.js';

// Name, Breite, Länge, Tragfähigkeit in Millionen (mit moderner Technik)
export const REGIONEN = [
  ['Nordamerika Ost', 38, -84, 480], ['Nordamerika West', 41, -113, 240], ['Kanada', 54, -103, 80], ['Mittelamerika', 19, -99, 270], ['Anden', -10, -74, 190], ['Amazonien', -6, -60, 170], ['Brasilien', -15, -45, 310], ['Pampa', -34, -63, 200],
  ['Westeuropa', 47, 3, 400], ['Nordeuropa', 62, 16, 80], ['Osteuropa', 51, 33, 320], ['Mittelmeer', 41, 21, 200], ['Nordafrika', 27, 6, 180], ['Westafrika', 10, -3, 620], ['Zentralafrika', -1, 22, 450], ['Ostafrika', 7, 38, 500], ['Südliches Afrika', -24, 25, 250],
  ['Naher Osten', 31, 46, 350], ['Zentralasien', 46, 68, 180], ['Sibirien', 61, 100, 60], ['Indien', 22, 79, 1500], ['China', 32, 112, 1400], ['Japan und Korea', 37, 138, 240], ['Südostasien', 14, 102, 720], ['Australien', -25, 134, 90],
].map(([name, b, l, voll], i) => { const p = b * Math.PI / 180, q = l * Math.PI / 180; return { i, name, voll, breite: p, laenge: q, dir: [Math.cos(p) * Math.cos(q), Math.cos(p) * Math.sin(q), Math.sin(p)] }; });
const INSEL = (() => { const p = 27 * Math.PI / 180, q = -42 * Math.PI / 180; return [Math.cos(p) * Math.cos(q), Math.cos(p) * Math.sin(q), Math.sin(p)]; })();
const winkel = (a, b) => Math.acos(klemme(a[0] * b[0] + a[1] * b[1] + a[2] * b[2], -1, 1));
const ABSTAND = REGIONEN.map((a) => REGIONEN.map((b) => winkel(a.dir, b.dir))), VON_INSEL = REGIONEN.map((a) => winkel(INSEL, a.dir));
const ERTRAG = [0.0004, 0.002, 0.012, 0.035, 0.22, 0.72, 1, 1.08];     // welchen Anteil der Tragfähigkeit die Technik erschließt

// Insel: Menschen je Figur und wie viele die Insel ernähren kann
// Bis zur Dorfzeit ist jede Figur genau ein Mensch.
export const JE_FIGUR = [1, 1, 14, 100, 1500, 8500, 15000, 16500];
export const INSEL_VOLL = [130, 230, 5200, 38000, 520000, 2700000, 4700000, 5600000];
export const seelen = (v) => v.pop * JE_FIGUR[v.stufe || 0] * ((v.stufe || 0) < 2 ? 1 : v.dichte || 0.55);
// Wie viele Figuren die Insel zeigt: erst alle, später wächst die Menge gedämpft mit der Bevölkerung
export const sichtbar = (sim) => { let s = 0; if (sim.ort !== null) s = sim.inselbewohner; else for (const v of sim.voelker) s += seelen(v); return Math.round(Math.min(3000, Math.max(sim.menschen, sim.menschen * Math.pow(Math.max(1, s / Math.max(1, sim.menschen)), 0.27)))); };

export function neueWelt() { return { regionen: REGIONEN.map(() => null), reiche: [], naechstes: 1, enge: 0, gemeldet: {} }; }
const reich = (w, id) => w.reiche.find((r) => r.id === id);
const NAME_A = ['Al', 'Bor', 'Cal', 'Dra', 'Eri', 'Fal', 'Gal', 'Hes', 'Ira', 'Jor', 'Kar', 'Lor', 'Mar', 'Nov', 'Ost', 'Par', 'Ros', 'Sar', 'Tor', 'Ul', 'Ver', 'Zan'], NAME_B = ['andia', 'avien', 'enland', 'ia', 'istan', 'mark', 'onien', 'ora', 'essa', 'uria'];

function gruende(sim, w, name, farbe, volk) {
  const r = { id: w.naechstes++, name, farbe, volk, beziehung: {}, krieg: {}, muede: 0 };
  for (const o of w.reiche) r.beziehung[o.id] = o.beziehung[r.id] = sim.z.bereich(-0.1, 0.4);
  w.reiche.push(r); return r;
}
export function besiedle(sim, i, rid, ew) { sim.erde.regionen[i] = { reich: rid, ew, stimmung: 0.65, glaube: klemme(sim.voelker.reduce((a, v) => a + v.glaube, 0) / (sim.voelker.length || 1)), seit: sim.takt }; }
function reichVon(sim, v) {
  const w = sim.erde;
  return w.reiche.find((r) => r.volk === v.id) || gruende(sim, w, v.name, v.farbe, v.id);
}
export const grenze = (i, stufe) => REGIONEN[i].voll * ERTRAG[stufe];

// Alte Spielstände kannten nur eine einzige Zahl für die Ausbreitung
export function ausAltemStand(sim) {
  const w = sim.erde = neueWelt(); if (!(sim.ausbreitung > 0) || !sim.voelker.length) return;
  const st = weltstufe(sim), n = Math.ceil(sim.ausbreitung * REGIONEN.length), reihe = REGIONEN.map((r) => r.i).sort((a, b) => VON_INSEL[a] - VON_INSEL[b]).slice(0, n), gross = [...sim.voelker].sort((a, b) => b.wissen - a.wissen);
  reihe.forEach((i, k) => besiedle(sim, i, reichVon(sim, gross[Math.floor(k / 3) % Math.min(gross.length, 4)]).id, grenze(i, st) * sim.z.bereich(0.4, 0.8)));
}
export const weltstufe = (sim) => sim.voelker.reduce((m, v) => Math.max(m, v.stufe || 0), 0);

// ---------- Die Enge auf der Insel (alle 100 Takte) ----------
function inselEnge(sim) {
  const w = sim.erde; let menschen = 0, platz = 0, pop = 0;
  for (const v of sim.voelker) { v.dichte = (v.stufe || 0) < 2 ? 0.55 : Math.min(3.2, (v.dichte || 0.55) * 1.022 + 0.006); menschen += seelen(v); platz += v.pop * INSEL_VOLL[v.stufe || 0]; pop += v.pop; }
  w.insel = Math.round(menschen); w.enge = pop > 20 ? menschen / (platz / pop) : 0;
  const hafen = sim.voelker.filter((v) => kann(v, 'Seefahrt') && v.haeuser.some((h) => h.typ === 'hafen' && h.bau >= 1));
  if (w.enge > 1) {
    const zu = Math.min(1.5, w.enge - 1);
    // Enge macht Streit: Stimmung und Nachbarschaft leiden, Vorräte werden knapp
    for (const v of sim.voelker) { v.stimmung = klemme(v.stimmung - 0.05 * zu); v.nahrung *= 1 - 0.10 * zu; }
    for (const a of sim.voelker) for (const b of sim.voelker) if (a.id < b.id) a.beziehung[b.id] = b.beziehung[a.id] = klemme((a.beziehung[b.id] ?? 0) - 0.075 * zu, -1, 1);
    if (!(sim.takt < w.gemeldet.enge)) { w.gemeldet.enge = sim.takt + 1600; sim.schreibe(hafen.length ? `Die Insel ist überfüllt: ${zahl(menschen)} Menschen streiten um Land. Immer mehr wandern aus.` : `Die Insel ist überfüllt: ${zahl(menschen)} Menschen streiten um jedes Stück Land. Es gibt keinen Ausweg über das Meer.`, 'zorn'); }
  }
  // Auswandern nimmt Druck von der Insel
  if (hafen.length && (w.enge > 0.3 || hafen.some((v) => v.hungersnot))) {      // Enge und Hunger treiben aufs Meer
    const v = sim.z.wahl(hafen), st = v.stufe || 0, frei = REGIONEN.filter((r) => !w.regionen[r.i]).sort((a, b) => VON_INSEL[a.i] - VON_INSEL[b.i]);
    for (const q of hafen) q.dichte *= 1 - 0.035 * Math.min(2, w.enge);
    if (frei.length && sim.z.chance(0.34 + w.enge * 0.4)) {
      const r = frei[sim.z.ganz(Math.min(3, frei.length))], erst = !w.reiche.some((q) => q.volk === v.id), re = reichVon(sim, v);
      besiedle(sim, r.i, re.id, Math.max(0.002, grenze(r.i, st) * 0.04));
      sim.schreibe(erst ? `Schiffe der ${v.name} landen in ${r.name}. Sie gründen ihr erstes Land in der Ferne.` : `Siedler der ${v.name} erreichen ${r.name}.`, erst ? 'zeit' : 'volk');
      w.fahrt = { nach: r.i, takt: sim.takt };
    }
  }
}
const NF1 = new Intl.NumberFormat('de-DE', { maximumFractionDigits: 1 }), NF0 = new Intl.NumberFormat('de-DE');
const zahl = (x) => (x >= 1e6 ? `${NF1.format(x / 1e6)} Millionen` : NF0.format(Math.round(x)));

// ---------- Die Welt (alle 100 Takte) ----------
export function weltzeit(sim) {
  const w = sim.erde, z = sim.z;
  if (!sim.voelker.length && !w.reiche.length) return;
  inselEnge(sim);
  const spitze = weltstufe(sim); w.stufe = Math.max(w.stufe || 0, spitze); const st = w.stufe, leben = klemme(0.4 + 0.6 * sim.wuchs) * (1 - 0.25 * sim.erwaermung);
  const besetzt = REGIONEN.filter((r) => w.regionen[r.i]);
  for (const { i, name } of besetzt) {
    const r = w.regionen[i], voll = grenze(i, st) * leben, druck = r.ew / voll; r.druck = druck;
    const krieg = Object.values(reich(w, r.reich)?.krieg || {}).some(Boolean);
    r.ew = Math.max(0.0005, r.ew + r.ew * (druck < 1 ? 0.34 * (1 - druck * 0.80) : -0.035 * Math.min(2, druck)) * (krieg ? 0.3 : 1) + voll * 0.004);
    // Ernten schwanken. Länder im Frieden gleichen Mangel durch Handel aus, im Krieg bleibt jeder allein.
    r.ernte = klemme((r.ernte ?? 1) * 0.55 + 0.45 * (1 + z.normal() * 0.34 * (1 - st * 0.06)), 0.3, 1.7);
    const eigen = r.ernte * Math.min(1.25, sim.wuchs) * (1 - 0.3 * sim.erwaermung) / Math.max(0.35, druck), satt = eigen >= 0.95 || krieg ? eigen : eigen + (0.95 - eigen) * Math.min(0.75, 0.12 * st); r.satt = klemme(satt, 0, 1.2);
    r.hunger = klemme((0.86 - satt) / 0.5); if (r.hunger > 0) { const tote = r.ew * 0.055 * r.hunger; r.ew -= tote; r.stimmung = klemme(r.stimmung - 0.09 * r.hunger); r.druck = druck + r.hunger * 0.4; if (r.hunger > 0.28 && !(sim.takt < r.notGemeldet) && !(sim.takt < w.gemeldet.not)) { r.notGemeldet = sim.takt + 2500; w.gemeldet.not = sim.takt + 500; sim.schreibe(`Hungersnot in ${name}: Die Ernte ist ausgefallen, ${zahl(Math.max(1, tote * 1e6))} Menschen verhungern.`, 'zorn'); } }
    r.stimmung = klemme(r.stimmung + (druck > 0.92 ? -0.03 : 0.012) + (krieg ? -0.03 : 0) - (r.stimmung - 0.6) * 0.06);
    r.glaube = klemme(r.glaube * (st >= 4 ? 0.9975 : 1) + sim.gottNah * 0.004);
    if (r.seuche) { const tote = r.ew * 0.05 * (st >= 5 ? 0.35 : 1); r.ew -= tote; if (--r.seuche <= 0) r.seuche = 0; else if (z.chance(0.35)) { const n = nachbarn(i).filter((k) => w.regionen[k] && !w.regionen[k].seuche && !w.regionen[k].immun); if (n.length) { w.regionen[z.wahl(n)].seuche = 5; } } r.immun = true; } else if (r.immun && z.chance(0.03)) r.immun = false;
    // Von vollen in leere Länder ziehen
    if (druck > 0.36 && z.chance(0.42 * druck + r.hunger * 0.3)) { const n = nachbarn(i, st).filter((k) => !w.regionen[k]); if (n.length) { const k = n[z.ganz(Math.min(2, n.length))]; besiedle(sim, k, r.reich, Math.max(0.002, r.ew * 0.03)); r.ew *= 0.97; w.fahrt = { von: i, nach: k, takt: sim.takt }; if (!(sim.takt < w.gemeldet.zug)) { w.gemeldet.zug = sim.takt + 250; sim.schreibe(`Siedler aus ${name} ziehen nach ${REGIONEN[k].name}.`, 'volk'); } } }
    // Ferne, unzufriedene Länder sagen sich los
    const eig = besetzt.filter((q) => w.regionen[q.i].reich === r.reich).length;
    if (st >= 3 && st < 7 && eig > 2 && w.reiche.length < 14 && z.chance(0.012 * eig * (1.15 - r.stimmung) * (st >= 4 ? 1.5 : 0.8))) {
      let nn; do nn = z.wahl(NAME_A) + z.wahl(NAME_B); while (w.reiche.some((q) => q.name === nn));
      const alt = reich(w, r.reich), neu = gruende(sim, w, nn, (alt.farbe + z.bereich(0.2, 0.8)) % 1, null); neu.beziehung[alt.id] = alt.beziehung[neu.id] = -0.45; r.reich = neu.id; r.stimmung = 0.75;
      sim.schreibe(`${name} erklärt sich unabhängig von den ${alt.name} und nennt sich ${nn}.`, 'zeit');
    }
  }
  for (const q of w.reiche) weltpolitik(sim, q, w.regionen.filter((r) => r?.reich === q.id), st);
  reicheHandeln(sim, st);
  w.reiche = w.reiche.filter((q) => w.regionen.some((r) => r?.reich === q.id));
  for (const a of w.reiche) for (const k of Object.keys(a.krieg)) if (!reich(w, +k)) delete a.krieg[k];
  const voll = REGIONEN.reduce((s, r) => s + r.voll, 0), da = REGIONEN.reduce((s, r) => s + (w.regionen[r.i] ? r.voll : 0), 0);
  const vor = sim.ausbreitung; sim.ausbreitung = da / voll;
  if (vor < 0.999 && sim.ausbreitung >= 0.999) sim.schreibe('Kein Land ist mehr unbewohnt. Die ganze Erde gehört den Menschen.', 'zeit');
  const m = welt(sim); for (const g of [1, 2, 4, 8]) if (m >= g * 1000 && !w.gemeldet[`m${g}`]) { w.gemeldet[`m${g}`] = true; sim.schreibe(`${g === 1 ? 'Eine Milliarde' : `${g} Milliarden`} Menschen leben auf der Erde.`, 'zeit'); }
}
// Über Land bis etwa 4000 km, mit Schiffen weiter
export const nachbarn = (i, st = 0) => REGIONEN.filter((r) => r.i !== i && ABSTAND[i][r.i] < (st >= 4 ? 1.6 : st >= 3 ? 0.95 : 0.72)).sort((a, b) => ABSTAND[i][a.i] - ABSTAND[i][b.i]).map((r) => r.i);

function reicheHandeln(sim, st) {
  const w = sim.erde, z = sim.z, land = (id) => REGIONEN.filter((r) => w.regionen[r.i]?.reich === id).map((r) => r.i);
  const macht = (a) => land(a.id).reduce((s, i) => s + Math.pow(w.regionen[i].ew, 0.7) * (0.5 + w.regionen[i].stimmung), 0.01);
  for (const a of w.reiche) for (const b of w.reiche) {
    if (a.id >= b.id) continue;
    const la = land(a.id), lb = land(b.id); if (!la.length || !lb.length) continue;
    const grenzen = la.flatMap((i) => nachbarn(i, st).filter((k) => lb.includes(k)).map((k) => [i, k])); let q = a.beziehung[b.id] ?? 0;
    const druck = Math.max(...la.map((i) => w.regionen[i].druck || 0), ...lb.map((i) => w.regionen[i].druck || 0));
    if (!a.krieg[b.id]) {
      // Enge und gemeinsame Grenzen reiben, Handel und Reife verbinden
      q += z.normal() * 0.05 - (grenzen.length ? 0.028 * Math.max(0, druck - 0.55) * 2 : 0) + (st >= 6 ? 0.022 : 0.004) + (sim.friedenswille || 0) * 6 + systemnaehe(a, b, st) - q * 0.015;
      if (q < -0.55 && grenzen.length && st < 7) {
        a.krieg[b.id] = b.krieg[a.id] = true; a.muede = b.muede = 0; a.anlass = druck > 0.85 ? 'Land' : 'Macht';
        sim.schreibe(`Krieg! ${a.name} und ${b.name} kämpfen um ${druck > 0.85 ? `Land: In ${REGIONEN[[...la, ...lb].sort((x, y) => (w.regionen[y].druck || 0) - (w.regionen[x].druck || 0))[0]].name} ist kein Platz mehr` : systemnaehe(a, b, st) < -0.012 ? `die richtige Ordnung, ${staat(a).name} gegen ${staat(b).name}` : 'die Vorherrschaft'}.`, 'zorn');
        const kriege = w.reiche.filter((r) => Object.values(r.krieg).some(Boolean)).length; if (st >= 4 && kriege >= 4 && !(sim.takt < w.gemeldet.wk)) { w.gemeldet.wk = sim.takt + 3000; sim.schreibe('Die Welt steht in Flammen. Es ist ein Weltkrieg.', 'zorn'); }
      }
    } else {
      const ma = macht(a) * z.bereich(0.6, 1.4), mb = macht(b) * z.bereich(0.6, 1.4), schwer = 0.018 + 0.012 * Math.min(st, 5); let tote = 0;
      for (const [i, k] of grenzen) for (const r of [w.regionen[i], w.regionen[k]]) { const t = r.ew * schwer; r.ew -= t; tote += t; r.stimmung = klemme(r.stimmung - 0.03); }
      a.tote = (a.tote || 0) + tote; a.muede += 0.09; b.muede += 0.09;
      if (grenzen.length && z.chance(0.4)) { const [s, v] = ma > mb ? [a, b] : [b, a], [i, k] = z.wahl(grenzen), ziel = s === a ? k : i; if (z.chance(klemme(Math.max(ma, mb) / Math.min(ma, mb) / 4))) { w.regionen[ziel].reich = s.id; w.regionen[ziel].stimmung = 0.35; sim.schreibe(`${s.name} erobert ${REGIONEN[ziel].name} von ${v.name}.`, 'zorn'); } }
      q += 0.05 + (sim.friedenswille || 0) * 9 + (a.muede + b.muede) * 0.035;
      if (q > -0.1 || !grenzen.length) { a.krieg[b.id] = b.krieg[a.id] = false; q = Math.max(q, 0.08); sim.schreibe(`Frieden zwischen ${a.name} und ${b.name}. Der Krieg kostete ${zahl(Math.max(1, a.tote * 1e6))} Menschen das Leben.`, 'segen'); a.tote = 0; }
    }
    a.beziehung[b.id] = b.beziehung[a.id] = klemme(q, -1, 1);
  }
}
export const welt = (sim) => sim.erde.regionen.reduce((s, r) => s + (r ? r.ew : 0), 0);      // in Millionen
export const imKrieg = (sim, i) => { const r = sim.erde.regionen[i], q = r && reich(sim.erde, r.reich); return !!q && Object.values(q.krieg).some(Boolean); };
export const reichBei = (sim, i) => { const r = sim.erde.regionen[i]; return r ? reich(sim.erde, r.reich) : null; };

// ---------- Gott handelt fern der Insel ----------
export function weltEreignis(sim, typ, i) {
  const r = sim.erde.regionen[i], name = REGIONEN[i].name, vor = r?.ew || 0; if (!r) { sim.schreibe(`${name} ist unbewohnt. Niemand sieht, was du dort tust.`, ''); return null; }
  const tote = (x) => { r.ew *= 1 - x; return zahl(Math.max(1, (vor - r.ew) * 1e6)); }, s = w => sim.schreibe(w, 'zorn'), g = w => sim.schreibe(w, 'segen');
  const nah = (x) => { for (const k of nachbarn(i)) if (w2(k)) w2(k).ew *= 1 - x; }, w2 = (k) => sim.erde.regionen[k];
  if (typ === 'meteor') { const t = tote(0.72); nah(0.12); r.stimmung = 0.1; sim.effekte.push({ typ: 'impaktwinter', x: 0, z: 0, r: 0, rest: 800, dauer: 800 }); s(`Der Einschlag in ${name} löscht ${t} Menschen aus. Staub zieht um die ganze Erde.`); }
  else if (typ === 'seuche') { r.seuche = 7; r.stimmung = klemme(r.stimmung - 0.2); s(`In ${name} bricht eine Seuche aus. Sie wandert mit den Reisenden.`); }
  else if (typ === 'tsunami') s(`Eine Riesenwelle trifft ${name}: ${tote(0.07)} Tote.`); else if (typ === 'blitz') s(`Ein Blitz schlägt in ${name} ein. ${zahl(sim.z.bereich(1, 40))} Menschen sterben, Millionen reden davon.`); else if (typ === 'erdrutsch') s(`Ein Erdrutsch verschüttet Dörfer in ${name}: ${tote(0.0008)} Tote.`);
  else if (typ === 'manna') { r.ernte = 1.7; r.hunger = 0; r.ew *= 1.03; r.stimmung = klemme(r.stimmung + 0.3); g(`Nahrung fällt vom Himmel über ${name}.`); } else if (typ === 'funke') { r.stimmung = klemme(r.stimmung + 0.2); for (const v of sim.voelker) v.wissen *= 1.01; g(`Über ${name} steht ein Licht. Eine neue Schule des Denkens entsteht.`); }
  else if (typ === 'tornado') s(`Ein Tornado zieht durch ${name}: ${tote(0.0006)} Tote.`); else if (typ === 'waldbrand') { r.ernte = (r.ernte ?? 1) * 0.7; s(`In ${name} brennen die Wälder: ${tote(0.0005)} Tote.`); } else if (typ === 'erdfall') s(`In ${name} bricht der Boden ein: ${tote(0.0001)} Tote.`); else if (typ === 'saurier') s(`In ${name} laufen wieder Dinosaurier herum. ${tote(0.0004)} Menschen haben sie unterschätzt.`);
  else if (typ === 'quelle') { r.ernte = 1.5; r.hunger = 0; g(`In ${name} entspringt eine neue Quelle. Die Felder ergrünen.`); } else if (typ === 'engel') { r.glaube = klemme(r.glaube + 0.25); g(`Über ${name} erscheint ein Engel. Millionen haben ihn gesehen.`); } else if (typ === 'jungbrunnen') { r.seuche = 0; r.ew *= 1.01; r.stimmung = klemme(r.stimmung + 0.2); g(`In ${name} werden die Alten wieder jung.`); } else return null;
  r.glaube = klemme(r.glaube + 0.14); sim.gottNah = 1; sim.zaehler[['manna', 'funke', 'quelle', 'engel', 'jungbrunnen'].includes(typ) ? 'segen' : 'zorn']++; return r;
}
// Ereignisse, die die ganze Erde treffen
export function weltweit(sim, typ) {
  const x = { eiszeit: 0.04, duerre: 0.02, flut: 0.012, klimawandel: 0, beben: 0.002, vulkan: 0.0005, hurrikan: 0.001, hagel: 0.0002, heuschrecken: 0.0005, gewitter: 0.0001, finsternis: 0, sonnensturm: 0.0002 }[typ]; if (typ === 'hagel' || typ === 'heuschrecken') for (const r of sim.erde.regionen) if (r) r.ernte = (r.ernte ?? 1) * 0.75; if (typ === 'ernte') for (const r of sim.erde.regionen) if (r) { r.ernte = 1.6; r.hunger = 0; } if (x === undefined) { if (['regen', 'fruchtbarkeit', 'heilung', 'ernte', 'regenbogen', 'sternschnuppen'].includes(typ)) for (const r of sim.erde.regionen) if (r) { r.stimmung = klemme(r.stimmung + 0.08); if (typ === 'heilung') r.seuche = 0; } return; }
  for (const r of sim.erde.regionen) if (r) { r.ew *= 1 - x; r.stimmung = klemme(r.stimmung - 0.06); }
}
