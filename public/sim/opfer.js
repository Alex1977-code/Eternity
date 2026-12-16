// Opfergaben: Zur Andacht bringen die Gläubigen mit, was ihnen wertvoll ist. Es fehlt ihnen danach wirklich.
import { klemme } from './zufall.js';

// je Entwicklungsstufe: [Gabe, Form auf dem Altar]
const GABEN = [
  [['die beste Keule der Jagd', 'krug'], ['einen Haufen Beeren, nur drei davon angebissen', 'korb'], ['den schönsten Stein des Strandes', 'krug']],
  [['die ersten Ähren der Ernte', 'garbe'], ['Körbe voller Früchte', 'korb'], ['einen Krug Honig und den Finger, der schon drin war', 'krug']],
  [['Öl und Wein', 'krug'], ['Brot, Feigen und Honig', 'korb'], ['eine Statue, die dir angeblich ähnlich sieht', 'krug']],
  [['Kerzen und Räucherwerk', 'kerze'], ['den zehnten Teil der Ernte', 'garbe'], ['einen Silberbecher', 'krug']],
  [['das erste Brot aus der neuen Fabrik', 'korb'], ['tausend Kerzen', 'kerze'], ['eine Glocke, die man bis zum Meer hört', 'krug']],
  [['ein Meer aus Blumen', 'korb'], ['ein Lichtermeer', 'kerze'], ['einen Kuchen mit sehr vielen Kerzen', 'kerze']],
  [['Früchte aus dem ersten Garten im All', 'korb'], ['Lichter, die man aus dem Weltraum sieht', 'kerze']],
  [['einen Stern, dem sie deinen Namen gegeben haben', 'kerze'], ['einen Tag, an dem niemand etwas braucht', 'korb']],
];
export const bitteText = { dank: ['Nimm es als Dank.', 'Du hast uns geholfen, jetzt sind wir dran.'], bitte: ['Nimm es und sei uns wieder gut.', 'Bitte, es ist alles, was wir noch haben.'], lob: ['Es ist das Beste, was wir haben.', 'Hoffentlich magst du es. Wir hätten es sonst gern selbst gegessen.', 'Es kommt von Herzen. Und aus dem Speicher.'] };

export function bringeOpfer(sim, v, viel = 0) {
  const z = sim.z, not = v.anlass === 'bitte', groesse = klemme(v.glaube * 0.55 + (not ? 0.35 : v.anlass === 'dank' ? 0.2 : 0) + Math.max(0, -(v.gottesbild || 0)) * 0.3 + viel + (v.verschmaeht || 0) * 0.15, 0.1, 1);
  const [was, form] = z.wahl(GABEN[v.stufe || 0]);
  const kosten = v.nahrung * (v.hungersnot ? 0.05 : 0.16) * groesse; v.nahrung -= kosten;
  v.gabe = { was, form, zahl: 3 + Math.round(groesse * 13), groesse, bis: sim.takt + 560, kosten }; sim.zaehler.opfer = (sim.zaehler.opfer || 0) + 1;
  const besonders = v.anlass || viel || v.andachtNr % 3 === 1;
  if (besonders) sim.schreibe(`Die ${v.name} opfern dir ${was}.`, 'segen');
  if (besonders && sim.gebete.filter((g) => g.wunsch === 'opfer').length < 1 && sim.gebete.length < 3) {
    const l = sim.wesen.filter((w) => w.volk === v.id && w.kommt !== false && w.linie !== 1 && !w.tot), w = l.length ? z.wahl(l) : null;
    if (w) sim.gebete.push({ id: sim.naechsteId++, volk: v.id, wesen: w.id, name: w.name, volkName: v.name, wunsch: 'opfer', text: `Wir opfern dir ${was}. ${z.wahl(bitteText[v.anlass || 'lob'])}`, frist: 600 });
  }
}
export function nimmAn(sim, v) {
  const g = v.gabe?.groesse || 0.4; v.verschmaeht = 0; v.gabe = null;
  v.glaube = klemme(v.glaube + 0.06 + g * 0.08); v.gottesbild = klemme((v.gottesbild || 0) + 0.12, -1, 1); v.stimmung = klemme(v.stimmung + 0.1);
  for (const w of sim.wesen) if (w.volk === v.id && w.glaube !== undefined) w.glaube = klemme(w.glaube + 0.1);
  sim.schreibe(`Du nimmst das Opfer der ${v.name} an.`, 'segen');
}
export function verschmaehe(sim, v) {
  v.verschmaeht = Math.min(3, (v.verschmaeht || 0) + 1); v.gottesbild = klemme((v.gottesbild || 0) - 0.14, -1, 1); v.stimmung = klemme(v.stimmung - 0.1);
  for (const w of sim.wesen) if (w.volk === v.id && w.glaube !== undefined) { w.angst = klemme(w.angst + 0.4); w.glaube = klemme(w.glaube + (w.glaube > 0.45 ? 0.05 : -0.1)); }
  v.anlass = 'bitte'; v.naechsteAndacht = Math.min(v.naechsteAndacht ?? 1e9, sim.takt + 160);
  sim.schreibe(`Du verschmähst das Opfer der ${v.name}. Sie beraten, was sie dir stattdessen bringen können.`, 'zorn');
}
// "Bringt mir ein Opfer!": Wer glaubt, kommt sofort
export function verlangeOpfer(sim, nurVolk = null) {
  const ja = [];
  for (const v of sim.voelker) if ((nurVolk === null || v.id === nurVolk) && v.wissen >= 12 && sim.z.chance(klemme(v.glaube * 1.5 + 0.2))) { v.naechsteAndacht = sim.takt; v.andacht = 0; v.verlangt = true; ja.push(v); }
  return ja;
}
