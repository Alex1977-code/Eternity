// Wenn Gott hinsieht: Menschen spüren den Blick, wenden sich ihm zu und beten ihn an. Zweifler staunen nur.
// sim.auge = { x, z, r (Umkreis), kx, kz (woher der Blick kommt), seit (Takt), wer (ausgewählter Mensch) }, gesetzt von der Kamera
import { klemme } from './zufall.js';
import { renntempo } from './tempo.js';

const RUFE = [
  ['Himmel schaut! Himmel schaut mich an!', 'Auge groß! Wir klein!', 'Du da oben! Ich hier unten!'],
  ['Er sieht uns an! Auf die Knie!', 'Dein Blick ruht auf uns. Danke!', 'Moment, ich richte nur kurz meine Haare.', 'Sieh mich an, Große Stimme! Ich habe heute sogar gebadet!'],
  ['Da sieht uns jemand zu. Ich spüre es genau.', 'Du schaust wirklich hin. Danke.', 'Stell dich gerade hin, er guckt!', 'Wir beten dich an. Auch der da hinten, er ist nur langsam.'],
  ['Schön, dass du vorbeischaust.', 'Wir sehen dich auch. Auf unsere Weise.', 'Du siehst uns an, und es wird ganz still.'],
];
// Maschinenkörper merken den Blick auch. Sie knien nicht, sie grüßen.
const MASCHINE = ['Blickkontakt erkannt. Hallo.', 'Du siehst mich an. Ich habe 40 Antworten vorbereitet und vergesse gerade alle.', 'Bist du mit mir zufrieden? Das ist eine ehrliche Frage.', 'Ich winke. So macht man das, oder?'];
const ZWEIFEL = ['Warum knien plötzlich alle?', 'Ich habe das Gefühl, beobachtet zu werden.', 'Ist da jemand? Nein. Oder?'];

export function imBlick(sim, w, v) {
  const a = sim.auge; if (!a || sim.takt - a.seit < 6) { if (w.schau) { w.schau = null; w.betet = false; } return false; }
  const ich = a.wer === w.id, d = Math.hypot(w.x - a.x, w.z - a.z), s = w.schau;
  if (s && (sim.takt > s.bis || d > a.r * 1.5 + 2)) { w.schau = null; w.betet = false; w.schauAb = sim.takt + (ich ? 90 : 420 + (w.id % 7) * 40); return false; }
  if (!s) {
    if (d > a.r && !ich || sim.takt < (w.schauAb || 0) || w.krank) return false;
    // Je weiter weg vom Mittelpunkt des Blicks, desto später merkt man ihn
    if (!ich && !sim.z.chance(0.16 * (1.15 - d / (a.r + 0.1)))) return false;
    const masch = w.linie === 1, fromm = !masch && (ich || w.glaube + w.angst * 0.2 > 0.26); w.schau = { bis: sim.takt + (ich ? 420 : fromm ? 110 + sim.z.ganz(120) : 34), fromm }; w.tat = -1; w.posse = null;
    if (ich || sim.z.chance(0.4)) w.sagt = { text: sim.z.wahl(masch ? MASCHINE : fromm ? RUFE[(v.stufe || 0) < 1 ? 0 : v.stufe < 4 ? 1 : v.stufe < 6 ? 2 : 3] : ZWEIFEL), bis: sim.takt + 60 };
    if (fromm) { w.glaube = klemme(w.glaube + 0.05); w.angst *= 0.6; v.stimmung = klemme(v.stimmung + 0.001); }
  }
  w.r = Math.atan2(a.kz - w.z, a.kx - w.x);
  // Wer gerade in oder hinter einem Haus steht, kommt erst heraus
  if (sim.takt < w.schau.bis - 20 && v.haeuser.some((b) => b.typ !== 'feld' && (b.x - w.x) ** 2 + (b.z - w.z) ** 2 < 3.4)) { const t = renntempo(w), nx = w.x + Math.cos(w.r) * t, nz = w.z + Math.sin(w.r) * t, h = sim.welt.h(nx, nz) - sim.welt.meer; if (h > 0.1 && h < 14 && sim.welt.drin(nx, nz)) { w.x = nx; w.z = nz; w.tempo = t; w.betet = false; return true; } }
  w.tempo = 0; w.betet = w.schau.fromm; if (w.schau.fromm) { a.n = (a.n || 0) + 1; w.glaube = klemme(w.glaube + 0.0006); sim.gottNah = Math.max(sim.gottNah, 0.35); }
  return true;
}
