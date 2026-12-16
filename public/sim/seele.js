// Das Innenleben der Menschen: Können, Erinnerung, Angst, eigener Glaube und der Grund jeder Entscheidung.
import { klemme } from './zufall.js';
import { denke, softmax, K_EIN, K_VERDECKT, K_AUS } from './gehirn.js';
import { witzigerGedanke } from './humor.js';
import { I, erfahre } from './persoenlichkeit.js';
import { beziehungsGedanke } from './beziehungen.js';
import { gedankeBeiPause } from './tagesablauf.js';
import { PHAENOMEN_ERLEBT } from './phaenomene.js';
import { WILLE_ERLEBT } from './willesprueche.js';

export const ERINNERUNGEN = 5;
const PRIVAT = /großgezogen|war mir nah/;     // Trauer um Nahestehende erzählt man nicht als eigene weiter

export function beseele(sim, w, eltern = null, partner = null) {
  const r = sim.z;
  // Talente sind erblich, Können nicht: Das muss jeder Mensch selbst erwerben. Ein wenig schaut er den Eltern ab.
  w.talent = Float32Array.from({ length: 6 }, (_, i) => klemme((eltern?.talent ? (eltern.talent[i] + (partner?.talent || eltern.talent)[i]) / 2 : 1) + r.normal() * 0.28, 0.3, 1.9));
  w.koennen = Float32Array.from({ length: 6 }, (_, i) => 0.06 + (eltern?.koennen ? Math.max(eltern.koennen[i], (partner?.koennen || eltern.koennen)[i]) * 0.16 : 0));
  w.angst = 0; w.freund = null; w.mutter = eltern ? eltern.id : null; w.grund = '';
  const v = sim.volk(w.volk);
  w.glaube = klemme((eltern?.glaube ?? v?.glaube ?? 0.25) + r.normal() * 0.12);
  // Geschichten der Eltern: So überdauern Erinnerungen den Tod derer, die dabei waren
  w.erinnerung = (eltern?.erinnerung || []).filter((e) => e.gewicht > 0.5 && !PRIVAT.test(e.text)).slice(0, 2).map((e) => ({ ...e, von: e.von || eltern.name, gewicht: e.gewicht * 0.85 }));
}

export function merke(sim, w, text, gewicht = 0.5, von = null) {
  if (!w.erinnerung || w.erinnerung.some((e) => e.text === text)) return false;
  w.erinnerung.push({ text, gewicht, von, jahr: sim.jahr });
  w.erinnerung.sort((a, b) => b.gewicht - a.gewicht);
  if (w.erinnerung.length > ERINNERUNGEN) w.erinnerung.length = ERINNERUNGEN;
  return w.erinnerung.some((e) => e.text === text);
}

const ERLEBT = {
  regenbogen: 'Ein Regenbogen kam, und der Streit war vorbei.', ernte: 'In einem Jahr konnten wir die Ernte kaum tragen.', quelle: 'Wo vorher Staub war, sprudelte Wasser.', engel: 'Ich habe eine Gestalt aus Licht gesehen.', jungbrunnen: 'Ein Licht nahm den Alten die Jahre ab.', sternschnuppen: 'In einer Nacht fielen die Sterne.', saurier: 'Die Riesen kamen zurück, und der Boden zitterte.',
  gewitter: 'Es blitzte die ganze Nacht.', tornado: 'Der Wind hob unsere Häuser in die Luft.', hurrikan: 'Der große Sturm nahm uns die Dächer.', hagel: 'Eis fiel vom Himmel und erschlug die Ernte.', heuschrecken: 'Die Heuschrecken fraßen alles, sogar die Vorräte.', waldbrand: 'Der Wald brannte, und wir rannten.', erdfall: 'Der Boden tat sich auf.', finsternis: 'Mitten am Tag starb die Sonne. Dann kam sie zurück.', sonnensturm: 'Der Himmel leuchtete, und nichts ging mehr.',
  blitz: 'Ein Blitz schlug ganz in meiner Nähe ein.', meteor: 'Der Himmel brannte. Dann kam die Welle aus Luft und Feuer.', vulkan: 'Der Berg spie Feuer.', flut: 'Das Wasser stieg bis zu unseren Häusern.', tsunami: 'Eine Wand aus Wasser kam über das Meer.',
  beben: 'Die Erde bebte, und Häuser fielen.', erdrutsch: 'Ein ganzer Hang kam herunter.', seuche: 'Das Fieber ging um.', duerre: 'Es regnete lange nicht mehr.', eiszeit: 'Alles war unter Schnee begraben.', klimawandel: 'Die Sommer wurden immer heißer.',
  regen: 'Der Regen kam, als wir ihn brauchten.', manna: 'Nahrung fiel vom Himmel.', heilung: 'Ein Licht machte die Kranken gesund.', funke: 'Ein Lichtstrahl stand über uns, und alles war klar.', fruchtbarkeit: 'Es war das Jahr der vielen Kinder.', wandel: 'Nachts tanzten Farben am Himmel.',
};
Object.assign(ERLEBT, PHAENOMEN_ERLEBT, WILLE_ERLEBT);
// Wer dabei war, vergisst es nicht. Segen stärkt den eigenen Glauben, Katastrophen machen Angst.
export function erlebe(sim, typ, art, x, z, r) {
  const text = ERLEBT[typ];
  if (!text) return;
  for (const w of sim.wesen) {
    if (w.volk < 0 || w.tot || !w.erinnerung) continue;
    const nah = r ? klemme(1.3 - Math.hypot(w.x - x, w.z - z) / (r * 3 + 4)) : 0.55;
    if (nah <= 0 || !sim.z.chance(0.35 + nah * 0.6)) continue;
    merke(sim, w, text, 0.45 + nah * 0.5); erfahre(w, art === 'segen' ? 'segen' : 'zorn', nah * 0.7);
    if (art === 'segen') { w.glaube = klemme(w.glaube + 0.16 * nah); w.angst *= 0.5; }
    else { w.angst = klemme(w.angst + 0.8 * nah); w.glaube = klemme(w.glaube + (w.glaube > 0.4 ? 0.07 : -0.05) * nah); }
  }
}
export function trauere(sim, tot) {
  for (const w of sim.wesen) {
    if (w.tot || !w.erinnerung || (w.mutter !== tot.id && w.freund !== tot.id)) continue;
    merke(sim, w, w.mutter === tot.id ? `${tot.name} hat mich großgezogen und ist tot.` : `${tot.name} war mir nah und ist tot.`, w.mutter === tot.id ? 0.9 : 0.65);
    if (w.freund === tot.id) w.freund = null; erfahre(w, 'verlust', 0.7);
  }
}

// Zwei Menschen reden: Sie werden vertrauter, gleichen ihren Glauben an und erzählen sich, was sie erlebt haben
export function rede(sim, a, b) {
  a.freund = b.id; if (b.freund === null) b.freund = a.id;
  const m = (b.glaube - a.glaube) * 0.18; a.glaube += m; b.glaube -= m;
  a.angst *= 0.6; b.angst *= 0.6;
  for (const [s, h] of [[a, b], [b, a]]) {
    const e = s.erinnerung.find((q) => q.gewicht > 0.35 && !PRIVAT.test(q.text) && !h.erinnerung.some((p) => p.text === q.text));
    if (e && merke(sim, h, e.text, e.gewicht * (e.text.startsWith('Die Stimme') ? 0.94 : 0.82), e.von || s.name)) { s.erzaehlt = e.text; s.erzaehltBis = sim.takt + 60; }
  }
}

// ---------- Warum hat das Netz so entschieden? ----------
// Jede Eingabe wird einzeln weggelassen. Die, ohne die der Entschluss am unwahrscheinlichsten würde, ist der Grund.
const GRUPPEN = { hunger: [0], vorrat: [1], haus: [2], glaube: [3], stimmung: [4], krieg: [5], stimme: [6, 7, 8, 9, 10, 11], angst: [12], alter: [13], koennen: [14, 15, 16, 17, 18, 19], ziel: [] };
const GRUPPE = Object.entries(GRUPPEN);
const probe = new Float32Array(K_EIN), v2 = new Float32Array(K_VERDECKT), a2 = new Float32Array(K_AUS), p2 = new Float32Array(K_AUS);
export function begruende(w, ein, tat, p, zusatz) {
  let grund = 'gewohnheit', best = 0.035;
  for (const [name, felder] of GRUPPE) {
    probe.set(ein);
    let leer = name !== 'ziel';
    if (felder.length) leer = true; for (const f of felder) { if (probe[f]) leer = false; probe[f] = 0; }
    if (leer) continue;
    denke(w.kultur, probe, v2, a2);
    for (let i = 0; i < K_AUS; i++) a2[i] += (name === 'stimme' ? 0 : zusatz.stimme[i]) + (name === 'hunger' || name === 'vorrat' ? 0 : zusatz.not[i]) + (name === 'ziel' ? 0 : zusatz.wesen[i]);
    softmax(a2, p2);
    const d = p[tat] - p2[tat];
    if (d > best) { best = d; grund = name === 'ziel' && !w.char ? 'wesen' : name; }      // Wesensart, Beruf und Tageszeit
  }
  return grund;
}
const ANBETUNG = [
  ['Himmel groß! Wir danken!', 'Große Stimme! Große Stimme!', 'Du machst die Sonne. Das ist gut!'],
  ['Wir preisen dich, Große Stimme!', 'Dir gehört unser Dank. Und mein Knie tut weh.', 'Wache über uns. Und über die Suppe.'],
  ['Wir denken an dich. Denkst du auch an uns?', 'Danke, dass es uns gibt!', 'Bleib bei uns. Wir haben Kuchen.'],
  ['Wir ehren den, der uns gerufen hat.', 'Aus siebzig Zellen wurden wir. Danke.', 'Hörst du uns singen?'],
];
const TAT = ['Ich suche Nahrung.', 'Ich baue.', 'Ich forsche.', 'Ich bete.', 'Ich gehe zu den anderen.', 'Ich gehe jagen.'];
export function gedanke(sim, w) {
  const v = sim.volk(w.volk);
  if (!v || !w.erinnerung) return '';
  if (w.re && sim.takt >= w.re.ab && w.re.text) return w.re.text;
  if (w.flieht) return ['Weg hier!', 'Lauft! Ich zuerst!', 'Beine, jetzt gilt es!', 'Ich wollte sowieso gehen!'][w.id % 4];
  if (w.sagt && w.sagt.bis > sim.takt) return `„${w.sagt.text}“`;
  if (w.posse) return w.posse.text;
  if (w.erzaehltBis > sim.takt) return `„${w.erzaehlt}“`;
  if (w.betet) return ANBETUNG[(v.stufe || 0) < 1 ? 0 : v.stufe < 4 ? 1 : v.stufe < 6 ? 2 : 3][(w.id + (sim.takt >> 6)) % 3];
  if (w.krank) return ['Mir ist heiß. Ich bin krank.', 'Hatschi. Das war ich nicht.', 'Ich sterbe! Oder es ist ein Schnupfen.'][w.id % 3];
  if (!w.drin && !(w.ich?.[I.TUT] === 1)) { const b = beziehungsGedanke(sim, w); if (b) return b; }
  if (w.ich?.[I.TUT]) return gedankeBeiPause(sim, w);
  if (w.tat < 0) return '';
  if (w.char?.ziel && w.grund === 'ziel') return `${w.char.ziel.text}! ${TAT[w.tat]}`;
  const g = {
    hunger: 'Ich habe Hunger.', vorrat: 'Unsere Vorräte schwinden.', haus: 'Uns fehlen Dächer.', glaube: w.glaube > 0.5 ? 'Mein Glaube führt mich.' : 'Ich verlasse mich auf mich selbst.', stimmung: v.stimmung > 0.55 ? 'Es geht uns gut.' : 'Alle sind bedrückt.',
    krieg: 'Es ist Krieg.', stimme: 'Die Stimme will es so.', angst: 'Ich habe noch Angst.', alter: w.alter < 320 ? 'Ich bin jung und will es wissen.' : 'Ich habe genug gesehen.', koennen: 'Das kann ich gut.', gewohnheit: 'So machen wir das hier.', maschine: 'Der Geist hat es mir geraten.', geist: 'Ich habe es berechnet.',
  }[w.grund] || '';
  if (w.tat !== 5 || !v.imKrieg) { const trauer = w.erinnerung[0] && PRIVAT.test(w.erinnerung[0].text) && sim.jahr - w.erinnerung[0].jahr < 3; if (!trauer) return witzigerGedanke(w, w.grund, v.stimmung, w.glaube, v.staat); }
  return `${g} ${w.tat === 5 && v.imKrieg ? 'Ich kämpfe.' : TAT[w.tat]}`.trim();
}
export const staerke = (w) => { let b = 0; for (let i = 1; i < 6; i++) if (w.koennen[i] > w.koennen[b]) b = i; return b; };
