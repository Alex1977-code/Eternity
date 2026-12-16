// Weitere Segen und Naturgewalten. beginne: was sofort geschieht. walte: was in jedem Takt geschieht.
import { klemme } from './zufall.js';
import { gross as gr, verluste, zahlwort } from './grammatik.js';
import { erwecke } from './saurier.js';
import { PHAENOMENE, PHAENOMEN_RADIUS, PHAENOMEN_TEXT, TODE, beginnePhaenomen, waltePhaenomen } from './phaenomene.js';
import { WILLE_MEHR, WILLE_RADIUS, WILLE_MEHR_TEXT, WILLE_TODE } from './willetexte.js';
import { beginneMehr, walteMehr } from './wille.js';
import { aendere, finde, spiegleChar } from './beziehungen.js';

export const WEITERE = {
  regenbogen: { name: 'Regenbogen', art: 'segen', dauer: 280, schau: true, hilfe: 'Versöhnung: Kriege enden, und alte Wut verblasst.' },
  ernte: { name: 'Reiche Ernte', art: 'segen', dauer: 320, hilfe: 'Felder, Bäume und Herden tragen im Überfluss. Hilft sofort gegen Hunger.' },
  quelle: { name: 'Quelle', art: 'segen', ziel: true, dauer: 70, hilfe: 'Süßwasser bricht hervor. Das Land ringsum bleibt für immer fruchtbar.' },
  engel: { name: 'Engel', art: 'segen', ziel: true, dauer: 170, hilfe: 'Eine Lichtgestalt steigt herab. Wer sie sieht, verliert die Angst und glaubt.' },
  jungbrunnen: { name: 'Jungbrunnen', art: 'segen', ziel: true, dauer: 100, hilfe: 'Wer in diesem Licht steht, wird wieder jung und gesund.' },
  sternschnuppen: { name: 'Sternschnuppen', art: 'segen', dauer: 240, schau: true, hilfe: 'Alle dürfen sich etwas wünschen. Charaktere kommen ihrem Lebensziel näher.' },
  schutz: { name: 'Schutzengel', art: 'segen', dauer: 600, hilfe: 'Eine Zeit lang kann keine Naturgewalt einen Menschen töten.' },
  saurier: { name: 'Dinosaurier', art: 'segen', ziel: true, dauer: 60, hilfe: 'Holt Dinosaurier und Flugsaurier zurück. Für Menschen sind sie Beute und Gefahr zugleich.' },
  gewitter: { name: 'Gewittersturm', art: 'zorn', dauer: 320, hilfe: 'Regen und viele Blitze, die sich ihre Ziele selbst suchen.' },
  tornado: { name: 'Tornado', art: 'zorn', ziel: true, dauer: 280, hilfe: 'Ein Wirbelsturm zieht über das Land und reißt Häuser mit.' },
  hurrikan: { name: 'Hurrikan', art: 'zorn', dauer: 420, hilfe: 'Orkan, Regen und Sturmflut über dem ganzen Land.' },
  hagel: { name: 'Hagelsturm', art: 'zorn', dauer: 150, hilfe: 'Zerschlägt die Ernte auf den Feldern.' },
  heuschrecken: { name: 'Heuschrecken', art: 'zorn', dauer: 340, hilfe: 'Ein Schwarm frisst Wiesen, Felder und Speicher leer.' },
  waldbrand: { name: 'Waldbrand', art: 'zorn', ziel: true, dauer: 420, hilfe: 'Das Feuer frisst sich mit dem Wind weiter. Regen löscht es.' },
  erdfall: { name: 'Erdfall', art: 'zorn', ziel: true, dauer: 40, hilfe: 'Der Boden bricht ein und verschluckt, was darauf steht.' },
  finsternis: { name: 'Sonnenfinsternis', art: 'zorn', dauer: 260, schau: true, hilfe: 'Der Mond schiebt sich vor die Sonne. Alle fürchten sich, viele fangen an zu glauben.' },
  sonnensturm: { name: 'Sonnensturm', art: 'zorn', dauer: 280, hilfe: 'Legt Stromnetze lahm. Trifft vor allem moderne Völker, Frühzeitmenschen sehen nur bunte Lichter.' },
};
export const WEITERE_RADIUS = { quelle: 13, engel: 22, jungbrunnen: 8, saurier: 12, tornado: 3.6, waldbrand: 5, erdfall: 4.2 };
export const WEITERE_TEXT = {
  regenbogen: 'Ein Regenbogen steht über dem Land.', ernte: 'Alles trägt Früchte, mehr, als man tragen kann.', quelle: 'Eine Quelle bricht aus dem Boden. Das Land ringsum ergrünt.', engel: 'Eine Gestalt aus Licht steigt herab.', jungbrunnen: 'Ein Licht nimmt den Alten die Jahre ab.', sternschnuppen: 'Sterne fallen. Jeder wünscht sich etwas.', schutz: 'Unsichtbare Flügel breiten sich über die Menschen.', saurier: 'Der Boden bebt unter schweren Schritten. Sie sind zurück.',
  gewitter: 'Schwarze Wolken türmen sich auf. Es blitzt.', tornado: 'Ein Rüssel aus Staub senkt sich aus den Wolken.', hurrikan: 'Der Wind dreht auf. Ein Hurrikan kommt.', hagel: 'Eis, groß wie Fäuste, fällt vom Himmel.', heuschrecken: 'Der Himmel verdunkelt sich. Es sind Heuschrecken.', waldbrand: 'Feuer! Der Wald brennt.', erdfall: 'Der Boden gibt nach.', finsternis: 'Mitten am Tag wird es Nacht.', sonnensturm: 'Die Sonne schleudert einen Sturm zur Erde. Der Himmel leuchtet.',
};
export const NATUR = new Set(['blitz', 'meteor', 'druckwelle', 'feuersturm', 'lava', 'tsunami', 'beben', 'erdrutsch', 'sturm', 'hagel', 'feuer', 'erdfall', 'seuche', 'gefressen']);

Object.assign(WEITERE, PHAENOMENE); Object.assign(WEITERE_RADIUS, PHAENOMEN_RADIUS); Object.assign(WEITERE_TEXT, PHAENOMEN_TEXT); for (const t of TODE) NATUR.add(t);
Object.assign(WEITERE, WILLE_MEHR); Object.assign(WEITERE_RADIUS, WILLE_RADIUS); Object.assign(WEITERE_TEXT, WILLE_MEHR_TEXT); for (const t of WILLE_TODE) NATUR.add(t);

const menschen = (sim, fn, x = 0, z = 0, r = 1e9) => { let n = 0; for (const w of sim.wesen) if (w.volk >= 0 && !w.tot && w.koennen && Math.hypot(w.x - x, w.z - z) < r) { fn(w); n++; } return n; };

export function beginne(sim, e, H) {
  const { typ, x, z } = e;
  if (PHAENOMENE[typ]) return beginnePhaenomen(sim, e, H);
  if (WILLE_MEHR[typ]) return beginneMehr(sim, e);
  if (typ === 'regenbogen') {
    let n = 0; for (const v of sim.voelker) for (const o of sim.voelker) if (v.id < o.id) { if (v.krieg[o.id]) { v.krieg[o.id] = o.krieg[v.id] = false; v.muedigkeit = o.muedigkeit = 0; n++; } v.beziehung[o.id] = o.beziehung[v.id] = klemme(Math.max(0.1, (v.beziehung[o.id] ?? 0) + 0.45), -1, 1); }
    for (const w of sim.wesen) if (w.bez && !w.tot) { for (const e of w.bez.slice()) if (e[1] < 0) { const o = finde(sim, e[0]); if (o) aendere(sim, w, o, 30, 0); } spiegleChar(w); }      // Groll verfliegt
    sim.friedenswille = 0.012; return n ? 'Ein Regenbogen steht über dem Land. Die Waffen schweigen.' : null;
  }
  if (typ === 'ernte') { for (const v of sim.voelker) { v.ernte = 1.75; v.nahrung += 6 + v.pop * 0.5; } for (let i = 0; i < sim.welt.nahrung.length; i++) sim.welt.nahrung[i] = Math.max(sim.welt.nahrung[i], sim.welt.grenze[i] * 1.1); }
  if (typ === 'quelle') { sim.welt.quellen.push({ x, z, r: e.r }); sim.welt.grenzenNeu(sim.welt.gruen); }
  if (typ === 'engel') { const n = menschen(sim, (w) => { w.angst = 0; w.glaube = klemme(w.glaube + 0.4); }, x, z, e.r); if (n) return `Eine Gestalt aus Licht steigt herab. ${n === 1 ? 'Ein Mensch sieht' : `${gr(zahlwort(n))} Menschen sehen`} sie und ${n === 1 ? 'wird' : 'werden'} es den Enkeln erzählen.`; }
  if (typ === 'jungbrunnen') { let n = 0; for (const w of sim.wesen) if (!w.tot && Math.hypot(w.x - x, w.z - z) < e.r) { w.alter = Math.min(w.alter, Math.max(160, w.alter - 450)); w.krank = 0; w.segen = 300; w.e = Math.max(w.e, 0.9); n++; } if (n) return `Ein Licht nimmt ${n === 1 ? 'einem Wesen' : `${zahlwort(n)} Wesen`} die Jahre ab. ${n === 1 ? 'Es sucht' : 'Einige suchen'} jetzt vergeblich ${n === 1 ? 'seine' : 'ihre'} Falten.`; }
  if (typ === 'sternschnuppen') { menschen(sim, (w) => { w.angst *= 0.4; }); for (const v of sim.voelker) v.stimmung = klemme(v.stimmung + 0.12); for (const w of sim.wesen) if (w.char) { w.char.ruhm += 1; w.char.tagebuch.push({ jahr: sim.jahr, text: 'Ich habe einen Stern fallen sehen und mir etwas gewünscht. Ich verrate nicht, was.' }); w.char.denkt = Math.min(w.char.denkt, sim.takt + 30 + sim.z.ganz(60)); } }
  if (typ === 'saurier') { const n = erwecke(sim, x, z); if (!n) return 'Für weitere Dinosaurier ist hier kein Platz mehr.'; }
  if (typ === 'hagel') for (const v of sim.voelker) v.ernte = Math.min(v.ernte ?? 1, 0.35);
  if (typ === 'heuschrecken') { const a = sim.z.bereich(0, 6.283); e.x = Math.cos(a) * 72; e.z = Math.sin(a) * 72; e.vx = -Math.cos(a) * 0.45; e.vz = -Math.sin(a) * 0.45; e.r = 17; for (const v of sim.voelker) v.ernte = Math.min(v.ernte ?? 1, 0.5); }
  if (typ === 'tornado') e.w = sim.z.bereich(0, 6.283);
  if (typ === 'waldbrand') { e.wind = sim.z.bereich(0, 6.283); e.feuer = [[x, z, 0]]; }
  if (typ === 'erdfall') { const n = H.schlage(sim, x, z, e.r, 1.4, 'erdfall'), b = H.zerstoere(sim, x, z, e.r, 1.6); sim.welt.kraterSchlagen(x, z, 3.6); if (n || b) return `Der Boden gibt nach und verschluckt ${verluste(n, b).text}.`; }
  if (typ === 'finsternis') menschen(sim, (w) => { w.angst = klemme(w.angst + 0.35); w.glaube = klemme(w.glaube + 0.12); });
  if (typ === 'sonnensturm') { let n = 0; if (sim.haupt.geist?.wach) sim.haupt.netzAusBis = sim.haupt.takt + 600; for (const v of sim.voelker) if ((v.stufe || 0) >= 5) { v.wissen *= 0.965; v.stimmung = klemme(v.stimmung - 0.12); v.nahrung *= 0.85; n++; } return n ? 'Ein Sonnensturm legt die Stromnetze lahm. Zum ersten Mal seit Langem sehen alle wieder die Sterne.' : 'Der Himmel leuchtet in allen Farben. Niemand ahnt, dass es ein Sturm war.'; }
  return null;
}

export function walte(sim, e, t, rampe, H) {
  if (PHAENOMENE[e.typ]) return waltePhaenomen(sim, e, t, rampe, H);
  if (WILLE_MEHR[e.typ]) return walteMehr(sim, e, t, rampe, H);
  const welt = sim.welt, r = sim.z, typ = e.typ;
  if (typ === 'schutz') sim.schutz = true;
  else if (typ === 'ernte') sim.wuchs *= 1 + 0.9 * rampe;
  else if (typ === 'regenbogen') sim.friedenswille = Math.max(sim.friedenswille, 0.005 * rampe);
  else if (typ === 'finsternis') { sim.finster = rampe; sim.wuchs *= 1 - 0.3 * rampe; }
  else if (typ === 'sonnensturm') sim.mutation = Math.max(sim.mutation, 1.4);
  else if (typ === 'gewitter') {
    sim.nass = Math.max(sim.nass, rampe * 0.8); sim.wuchs *= 1 + 0.4 * rampe;
    if (sim.takt % 9 === 0 && rampe > 0.5 && r.chance(0.5)) { const o = r.chance(0.5) && sim.voelker.length ? r.wahl(r.wahl(sim.voelker).haeuser) : r.chance(0.5) && sim.wesen.length ? r.wahl(sim.wesen) : null, x = (o ? o.x : r.bereich(-60, 60)) + r.bereich(-5, 5), z = (o ? o.z : r.bereich(-60, 60)) + r.bereich(-5, 5); H.schlage(sim, x, z, 2.2, 0.7, 'blitz'); H.zerstoere(sim, x, z, 2.4, 0.4); sim.signal('blitz', x, z); }
  } else if (typ === 'tornado') {
    // Zieht in Schlangenlinien, bleibt aber über dem Land
    e.w += r.normal() * 0.09; const weg = Math.hypot(e.x, e.z); if (weg > 52) { const a = Math.atan2(-e.z, -e.x); e.w += Math.atan2(Math.sin(a - e.w), Math.cos(a - e.w)) * 0.12; } e.x += Math.cos(e.w) * 0.24; e.z += Math.sin(e.w) * 0.24; e.stark = rampe;
    if (sim.takt % 4 === 0 && rampe > 0.3) { e.tote = (e.tote || 0) + H.schlage(sim, e.x, e.z, e.r, 0.3, 'sturm'); e.haeuser = (e.haeuser || 0) + H.zerstoere(sim, e.x, e.z, e.r, 0.42); welt.nahrung[welt.zelle(e.x, e.z)] *= 0.6; }
    if (e.rest === 1) sim.schreibe(e.tote || e.haeuser ? `Der Tornado löst sich auf. ${gr(verluste(e.tote || 0, e.haeuser || 0).text)} hat er mitgenommen.` : 'Der Tornado löst sich auf, ohne jemanden zu treffen.', 'zorn');
  } else if (typ === 'hurrikan') {
    sim.nass = Math.max(sim.nass, rampe); sim.sturm = rampe; welt.meer += 1.15 * rampe; sim.wuchs *= 1 - 0.25 * rampe;
    if (sim.takt % 13 === 0 && rampe > 0.4) { const v = sim.voelker.length && r.chance(0.6) ? r.wahl(sim.voelker) : null, x = (v ? v.x : 0) + r.bereich(-20, 20), z = (v ? v.z : 0) + r.bereich(-20, 20); H.zerstoere(sim, x, z, 5, 0.2); H.schlage(sim, x, z, 5, 0.07, 'sturm'); }
  } else if (typ === 'hagel') {
    sim.nass = Math.max(sim.nass, rampe * 0.45); sim.hagel = rampe; if (sim.takt % 10 === 0) { for (const v of sim.voelker) v.nahrung *= 1 - 0.012 * rampe; for (let i = 0; i < welt.nahrung.length; i++) welt.nahrung[i] *= 0.985; H.schlage(sim, r.bereich(-40, 40), r.bereich(-40, 40), 7, 0.12, 'hagel'); }
  } else if (typ === 'heuschrecken') {
    const v = sim.voelker.length ? sim.voelker.reduce((a, b) => (Math.hypot(a.x - e.x, a.z - e.z) < Math.hypot(b.x - e.x, b.z - e.z) ? a : b)) : null; if (v && t < 0.75) { const a = Math.atan2(v.z - e.z, v.x - e.x); e.vx += Math.cos(a) * 0.02; e.vz += Math.sin(a) * 0.02; } const l = Math.hypot(e.vx, e.vz) || 1; e.vx *= 0.42 / l; e.vz *= 0.42 / l; e.x += e.vx; e.z += e.vz;
    if (sim.takt % 5 === 0) { for (let i = 0; i < 26; i++) { const a = r.bereich(0, 6.283), d = e.r * Math.sqrt(r.zahl()); welt.nahrung[welt.zelle(e.x + Math.cos(a) * d, e.z + Math.sin(a) * d)] *= 0.72; } for (const o of sim.voelker) if (Math.hypot(o.x - e.x, o.z - e.z) < e.r) o.nahrung *= 0.977; }
  } else if (typ === 'waldbrand') {
    if (!e.feuer) return; for (const f of e.feuer) f[2]++; e.feuer = e.feuer.filter((f) => f[2] < 75 && !(sim.nass > 0.35 && r.chance(0.06)));
    if (sim.takt % 5 === 0) for (const f of e.feuer.slice()) {
      const c = welt.zelle(f[0], f[1]); if (f[2] > 12) welt.nahrung[c] *= 0.8; e.tote = (e.tote || 0) + H.schlage(sim, f[0], f[1], 1.9, 0.07, 'feuer'); e.haeuser = (e.haeuser || 0) + H.zerstoere(sim, f[0], f[1], 2.1, 0.05);
      if (f[2] < 55 && e.feuer.length < 80 && r.chance(0.2 * (1 + sim.trocken) * (1 - sim.nass))) { const a = e.wind + r.normal() * 1.1, d = r.bereich(1.6, 3.6), x = f[0] + Math.cos(a) * d, z = f[1] + Math.sin(a) * d; if (welt.drin(x, z) && welt.h(x, z) - welt.meer > 0.5 && welt.essen(x, z) > 0.16 && !e.feuer.some((q) => Math.hypot(q[0] - x, q[1] - z) < 1.3)) e.feuer.push([x, z, 0]); }
    }
    if (!e.feuer.length) e.rest = Math.min(e.rest, 1); if (e.rest === 1) { sim.schreibe(`Das Feuer ist aus.${e.tote || e.haeuser ? ` Es hat ${verluste(e.tote || 0, e.haeuser || 0).text} genommen.` : ''} Aus der Asche wächst bald neues Grün.`, 'zorn'); sim.dueng = Math.max(sim.dueng, 400); }
  }
}

// Wo es brennt oder stürmt, läuft man weg: liefert Stärke und Quelle der nächsten Gefahr
export function bedrohung(e, x, z) {
  if (e.typ === 'tornado') return [1 - Math.hypot(x - e.x, z - e.z) / 15, e.x, e.z];
  if (e.typ === 'waldbrand' && e.feuer) { let b = 1e9, f = null; for (const q of e.feuer) { const d = (q[0] - x) ** 2 + (q[1] - z) ** 2; if (d < b) { b = d; f = q; } } if (f) return [1 - Math.sqrt(b) / 8, f[0], f[1]]; }
  return null;
}
