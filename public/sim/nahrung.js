// Ernährung: woher das Essen kommt, wie es reicht, wer es bekommt und was geschieht, wenn es fehlt.
import { klemme } from './zufall.js';
import { staat, gesetz, gilt } from './politik.js';
import { erfahrenAlle } from './persoenlichkeit.js';
import { feldertrag } from './siedlung.js';
import { viehzucht, viehVon, JE_WEIDE } from './vieh.js';
import { waehle, menschen } from './grammatik.js';
// Meldungen zur Ernte in mehreren Fassungen (ohne sim.z gewählt, damit die Läufe bitgleich bleiben)
const MISSERNTE = ['Missernte bei den {V}. Auf den Feldern steht kaum etwas.', 'Die {V} haben ein schlechtes Erntejahr: Die Halme sind dünn, die Scheunen leer.', 'Bei den {V} bleibt die Ernte aus. Man zählt die Körner einzeln.', 'Auf den Feldern der {V} wächst weniger, als man gesät hat.', 'Ein mageres Jahr für die {V}: Das Korn hat sich versteckt.', 'Die {V} blicken auf kahle Felder. Die Spatzen auch.', 'Missernte: Bei den {V} reicht es kaum für die Suppe.', 'Die Ernte der {V} fällt fast aus. Der Winter wird lang.', 'Die {V} ernten wenig. Der Bauer sagt, es lag am Wetter, der Wetterfrosch sagt: an ihm.', 'Bei den {V} bleiben die Körbe halb leer, und die Gesichter lang.', 'Dürre Halme und lange Gesichter bei den {V}: Das Jahr gibt wenig her.', 'Die {V} haben viel gesät und wenig geerntet. Man spricht von Pech.'];
const HUNGERJAHR = ['Bei den {V} bleiben die Beeren aus, und das Wild ist fortgezogen.', 'Die {V} suchen den ganzen Tag und finden kaum Wurzeln.', 'Ein Hungerjahr für die {V}: Der Wald gibt nichts her.', 'Die Jäger der {V} kommen mit leeren Händen heim. Einer bringt einen Stein mit.', 'Die {V} haben alle Büsche abgesucht. Zweimal.', 'Das Wild der {V} ist klüger geworden oder weg.'];
const REICHE_ERNTE = ['Die {V} bringen eine reiche Ernte ein.', 'Bei den {V} biegen sich die Halme: Es gibt Korn im Überfluss.', 'Die Scheunen der {V} platzen fast. Ein gutes Jahr.', 'Reiche Ernte bei den {V}: Selbst die Mäuse werden dick.', 'Die {V} ernten mehr, als sie essen können. Das gab es noch nie. Doch, zweimal.', 'Ein Erntejahr nach Wunsch bei den {V}: Alle Körbe sind voll.', 'Bei den {V} wird gefeiert: Das Feld hat geliefert.', 'Die {V} fahren die Ernte ein und kommen kaum hinterher.', 'Segen auf den Feldern der {V}: Wohin man sieht, steht Getreide.', 'Die {V} haben gut gesät und noch besser geerntet.', 'Bei den {V} klappern die Sensen von früh bis spät: Die Ernte ist üppig.', 'Ein volles Jahr für die {V}: Brot für alle, Kuchen für manche.'];

export const QUELLEN = { sammeln: 'Gesammeltes', jagd: 'Wild', fisch: 'Fisch', feld: 'Getreide', vieh: 'Milch und Fleisch', technik: 'Ernte aus dem Gewächshaus' };
const KNAPP = 0.44;    // Nahrung ist der Engpass: mehr macht satt und sorglos, weniger lässt jede Zivilisation verhungern
const JAHR = 700;      // Takte von Ernte zu Ernte

// Ein Hungerjahr trifft nicht nur das Feld: Wild zieht fort, Beeren verdorren, das Vieh gibt weniger. Am sichersten sind Fisch und Gewächshaus
const ZWEITES = 0.25;      // um so viel schlimmer trifft es ein Volk im zweiten Hungerjahr, wenn die Speicher schon leer sind
const ZEHRT = { sammeln: 1, jagd: 0.8, fisch: 0.35, feld: 0, vieh: 0.7, technik: 0 };
export const vorratGrenze = (v) => (v.pop * 1.6 + 10) * (1 + 0.75 * (v.speicher || 0));
const LEER = () => ({ sammeln: 0, jagd: 0, fisch: 0, feld: 0, vieh: 0, technik: 0 });
// Wer Nahrung sucht, geht seit dem Ackerbau immer seltener in den Wald und immer öfter aufs Feld oder in den Stall. v.arbeit sagt, welcher Teil der Mühe wohin geht (bestelle)
export function liefere(v, quelle, menge) {
  menge *= KNAPP * (v.mager ? 1 - v.mager * ZEHRT[quelle] : 1); const s = (v.speise ||= LEER()), a = quelle === 'sammeln' && v.arbeit; if (!a) { v.nahrung += menge; s[quelle] += menge; return; }
  for (const k in a) { const m = menge * a[k][0] * a[k][1]; v.nahrung += m; s[k] = (s[k] || 0) + m; }
}
// Welcher Teil der Nahrungssuche Feldarbeit und Viehzucht ist: Das wächst mit der Zeit, solange es genug Felder und Tiere dafür gibt. Auf dem Feld entscheidet die Ernte, im Stall das Futter, im Gewächshaus die Technik
const FELDARBEIT = [0, 0.3, 0.45, 0.55, 0.66, 0.72, 0.76, 0.8], JE_FELD = [0, 8, 10, 13, 17, 23, 30, 38], GLAS = [0, 0, 0, 0, 0, 0.06, 0.3, 0.5];
function bestelle(sim, v, st, felder, herde, saison) {
  const n = v.pop || 1, feld = FELDARBEIT[st] * Math.min(1, felder * JE_FELD[st] / n), vieh = Math.min(0.06 + st * 0.02, herde * (0.5 + st * 0.35) / n), glas = feld * GLAS[st], wetter = Math.min(1.15, sim.wuchs), gut = staat(v).nahrung * gesetz(v, 'nahrung') * (v.imKrieg ? 0.75 : 1);      // im Krieg bleiben Äcker liegen
  v.arbeit = { sammeln: [Math.max(0, 1 - feld - vieh), 1], feld: [feld - glas, 1.12 * wetter * (0.16 + st * 0.02 + (0.84 - st * 0.02) * (v.ernte ?? 1)) * (0.6 + 0.4 * saison) * gut], vieh: [vieh, 0.45 + 0.55 * wetter], technik: [glas, 1] };
}

// Alle 10 Takte je Volk
export function ernaehrung(sim, v, st) {
  const z = sim.z, s = (v.speise ||= { ...LEER(), sammeln: 1 }), zahl = (t) => v.haeuser.reduce((a, h) => a + (h.typ === t && h.bau >= 1), 0);
  const jahr = Math.floor(sim.takt / JAHR), felder = zahl('feld'); if (sim.takt % 100 === 0) viehzucht(sim, v, klemme(1 - v.nahrung / (v.pop * 1.2 + 4))); const herde = viehVon(sim, v), vieh = Math.min(zahl('vieh'), herde / JE_WEIDE); s.technik ??= 0;      // Milch gibt nur, wer da ist
  v.speicher = zahl('speicher');
  // Jede Ernte fällt anders aus. Technik macht unabhängiger vom Wetter.
  if (v.erntejahr !== jahr) {
    const erst = v.erntejahr === undefined; v.erntejahr = jahr; const schwank = 0.62 * (1 - st * 0.075); v.ernte = klemme(1 + z.normal() * schwank * 0.62, 0.22, 1.75) * (1 - 0.25 * sim.erwaermung);
    // Dürre, Schädlinge, Hagel: manche Jahre fallen fast ganz aus
    // v.mager: wie schwer das Hungerjahr ist. Manchmal folgt ein zweites. Je weiter die Technik, desto besser kommt man durch
    const schlimm = !erst && z.chance(v.mager ? 0.45 : 0.28 * (1 - st * 0.05)); if (schlimm) v.ernte = 0.08 + z.zahl() * 0.22; v.mager = schlimm ? Math.min(0.97, (0.7 + z.zahl() * 0.2) * (1 - st * 0.09) + (v.mager ? ZWEITES : 0)) : 0;
    if (schlimm && felder <= 1) sim.schreibe(waehle(HUNGERJAHR, sim.saat, v.id, jahr).replace('{V}', v.name), 'zorn');
    if (!erst && felder > 1) { if (v.ernte < 0.55) sim.schreibe(waehle(MISSERNTE, sim.saat, v.id, jahr).replace('{V}', v.name), 'zorn'); else if (v.ernte > 1.45) { sim.schreibe(waehle(REICHE_ERNTE, sim.saat, v.id, jahr).replace('{V}', v.name), 'segen'); erfahrenAlle(sim, v, 'ernte', 0.5); v.stimmung = klemme(v.stimmung + 0.08); } }
  }
  // Deine Hilfe zählt: Eine gesegnete Ernte beendet das Hungerjahr, Regen mildert es
  if (v.mager) v.mager = v.ernte >= 1.3 ? 0 : sim.effekte.some((e) => e.typ === 'regen') ? Math.max(0, v.mager - 0.02) : v.mager;
  const saison = 1 + (0.75 - st * 0.08) * Math.sin((sim.takt / JAHR) * 6.2832);
  bestelle(sim, v, st, felder, herde, saison); liefere(v, 'feld', feldertrag(v, felder) * 0.165 * (1 + st * 0.45) * sim.wuchs * saison * (v.ernte ?? 1) * staat(v).nahrung * gesetz(v, 'nahrung'));
  liefere(v, 'vieh', (Math.min(vieh, 4) + Math.max(0, vieh - 4) * 0.25) * 0.14 * (1 + st * 0.32) * (0.45 + 0.55 * Math.min(1, sim.wuchs)));
  // Ohne Speicher verdirbt viel
  v.nahrung *= 1 - 0.0065 / (1 + v.speicher * 1.5 + (gilt(v, 'vorratspflicht') ? 1 : 0)) * (1 - st * 0.08); v.nahrung = Math.min(v.nahrung, vorratGrenze(v));
  for (const k in s) s[k] *= 0.985;
  const summe = Object.values(s).reduce((a, b) => a + b, 0.01); v.vielfalt = klemme(Object.values(s).filter((x) => x / summe > 0.07).length / 4 + (st >= 5 ? 0.25 : 0));
  v.stimmung = klemme(v.stimmung + (v.vielfalt - 0.45) * 0.0016);
  // Einseitige Kost macht krank
  if (v.vielfalt < 0.3 && z.chance(0.012)) { const l = sim.wesen.filter((w) => w.volk === v.id && !w.krank && w.linie !== 1 && !w.tot); if (l.length) { z.wahl(l).krank = 130; if (!(sim.takt < v.mangelGemeldet)) { v.mangelGemeldet = sim.takt + 2500; sim.schreibe(`Bei den ${v.name} gibt es immer nur dasselbe zu essen. Die ersten werden davon krank.`, ''); } } }
  // Hungersnot: wenn über längere Zeit fast nichts da ist
  const leer = v.nahrung < v.pop * 0.12; v.leerSeit = leer ? (v.leerSeit || 0) + 10 : Math.max(0, (v.leerSeit || 0) - 20);
  if (!v.hungersnot && v.leerSeit > 70) { v.hungersnot = true; v.hungertote = 0; v.hungerAb = sim.takt; v.hungerPop = v.pop; if (!(sim.takt < v.notGemeldet)) { v.notGemeldet = sim.takt + 900; sim.schreibe(`Hungersnot! Die ${v.name} haben nichts mehr zu essen.`, 'zorn'); } }
  if (v.hungersnot) {
    v.stimmung = klemme(v.stimmung - 0.006); v.rueckhalt = klemme((v.rueckhalt ?? 0.6) - 0.004);
    if (v.leerSeit === 0) { v.hungersnot = false; erfahrenAlle(sim, v, 'hunger', klemme((sim.takt - v.hungerAb) / 400)); if (sim.takt - v.hungerAb > 150 || v.hungertote) sim.schreibe(`Die Hungersnot der ${v.name} ist vorbei.${v.hungertote ? ` Sie hat ${menschen(v.hungertote, 'dat')} das Leben gekostet.` : ''}`, 'segen'); }
  }
  handel(sim, v);
}
// Wie sehr der Hunger einen Menschen gerade im Griff hat, 0 bis 1: der eigene Bauch, die leeren Speicher und die Not aller
export const hungerVon = (w, v) => klemme(klemme(1 - v.nahrung / (v.pop * 1.1 + 4)) * 0.65 + (v.hungersnot ? 0.3 : 0) + Math.max(0, 0.55 - w.e) * 0.9);
// Befreundete Völker helfen sich, verfeindete schauen neidisch auf volle Speicher
function handel(sim, v) {
  for (const o of sim.voelker) {
    if (o === v || !o.pop) continue; const b = v.beziehung[o.id] ?? 0, ich = v.nahrung / (v.pop + 1), er = o.nahrung / (o.pop + 1);
    if (b > 0.1 && ich > 0.9 && er < 0.5) { const t = Math.min(v.nahrung * 0.04, 1.6) * (0.4 + b); v.nahrung -= t; o.nahrung += t * 0.95; v.beziehung[o.id] = o.beziehung[v.id] = klemme(b + 0.004, -1, 1); if (o.hungersnot && !(sim.takt < o.hilfeGemeldet)) { o.hilfeGemeldet = sim.takt + 1500; sim.schreibe(`Die ${v.name} teilen ihre Vorräte mit den hungernden ${o.name}.`, 'segen'); } }
    else if (v.hungersnot && er > 0.8 && b < 0.25) v.beziehung[o.id] = o.beziehung[v.id] = klemme(b - 0.012, -1, 1);
  }
}
// Wer bekommt etwas, wenn es nicht für alle reicht? Das hängt von der Ordnung und der eigenen Stellung ab.
export function bekommtEssen(sim, w, v) {
  const genug = v.nahrung / (v.pop * 0.4 + 1); if (genug >= 1) return true;
  const arm = (w.id * 13 % 100) / 100, gerecht = klemme(1 - (v.ungleich || 0) * 1.5 + Math.max(0, staat(v).gleich) * 0.6 + (gilt(v, 'rationierung') ? 0.6 : 0));
  return sim.z.chance(klemme(genug * (gerecht + (1 - gerecht) * (arm < 0.35 ? 2.2 : arm < 0.7 ? 0.8 : 0.25)) + 0.04 + Math.min(v.bauten?.markt || 0, 2) * 0.04));      // Märkte bringen Essen auch in die fernen Orte
}
export const ernaehrungText = (v) => { const s = v.speise; if (!s) return ''; const g = Object.values(s).reduce((a, b) => a + b, 0.01), l = Object.entries(s).filter(([, x]) => x / g > 0.09).sort((a, b) => b[1] - a[1]).map(([k]) => QUELLEN[k]); return l.length ? (l.length > 1 ? `${l.slice(0, -1).join(', ')} und ${l.at(-1)}` : `nur ${l[0]}`) : 'fast nichts'; };
