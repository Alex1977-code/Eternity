// Ernährung: woher das Essen kommt, wie es reicht, wer es bekommt und was geschieht, wenn es fehlt.
import { klemme } from './zufall.js';
import { staat, gesetz, gilt } from './politik.js';

export const QUELLEN = { sammeln: 'Gesammeltes', jagd: 'Wild', fisch: 'Fisch', feld: 'Getreide', vieh: 'Milch und Fleisch' };
const KNAPP = 0.44;    // Nahrung ist der Engpass: mehr macht satt und sorglos, weniger lässt jede Zivilisation verhungern
const JAHR = 700;      // Takte von Ernte zu Ernte

export const vorratGrenze = (v) => (v.pop * 1.6 + 10) * (1 + 0.75 * (v.speicher || 0));
export function liefere(v, quelle, menge) { menge *= KNAPP; v.nahrung += menge; const s = (v.speise ||= { sammeln: 0, jagd: 0, fisch: 0, feld: 0, vieh: 0 }); s[quelle] += menge; }

// Alle 10 Takte je Volk
export function ernaehrung(sim, v, st) {
  const z = sim.z, s = (v.speise ||= { sammeln: 1, jagd: 0, fisch: 0, feld: 0, vieh: 0 }), zahl = (t) => v.haeuser.reduce((a, h) => a + (h.typ === t && h.bau >= 1), 0);
  const jahr = Math.floor(sim.takt / JAHR), felder = zahl('feld'), vieh = zahl('vieh'); v.speicher = zahl('speicher');
  // Jede Ernte fällt anders aus. Technik macht unabhängiger vom Wetter.
  if (v.erntejahr !== jahr) {
    const erst = v.erntejahr === undefined; v.erntejahr = jahr; const schwank = 0.62 * (1 - st * 0.075); v.ernte = klemme(1 + z.normal() * schwank * 0.62, 0.22, 1.75) * (1 - 0.25 * sim.erwaermung);
    // Dürre, Schädlinge, Hagel: manche Jahre fallen fast ganz aus
    if (!erst && z.chance(0.16 * (1 - st * 0.07))) v.ernte = 0.08 + z.zahl() * 0.22;
    if (!erst && felder > 1) { if (v.ernte < 0.55) sim.schreibe(`Missernte bei den ${v.name}. Auf den Feldern steht kaum etwas.`, 'zorn'); else if (v.ernte > 1.45) { sim.schreibe(`Die ${v.name} bringen eine reiche Ernte ein.`, 'segen'); v.stimmung = klemme(v.stimmung + 0.08); } }
  }
  const saison = 1 + (0.75 - st * 0.08) * Math.sin((sim.takt / JAHR) * 6.2832);
  liefere(v, 'feld', felder * 0.165 * (1 + st * 0.45) * sim.wuchs * saison * (v.ernte ?? 1) * staat(v).nahrung * gesetz(v, 'nahrung'));
  liefere(v, 'vieh', vieh * 0.14 * (1 + st * 0.32) * (0.45 + 0.55 * Math.min(1, sim.wuchs)));
  // Ohne Speicher verdirbt viel
  v.nahrung *= 1 - 0.0065 / (1 + v.speicher * 1.5 + (gilt(v, 'vorratspflicht') ? 1 : 0)) * (1 - st * 0.08); v.nahrung = Math.min(v.nahrung, vorratGrenze(v));
  for (const k in s) s[k] *= 0.985;
  const summe = Object.values(s).reduce((a, b) => a + b, 0.01); v.vielfalt = klemme(Object.values(s).filter((x) => x / summe > 0.07).length / 4 + (st >= 5 ? 0.25 : 0));
  v.stimmung = klemme(v.stimmung + (v.vielfalt - 0.45) * 0.0016);
  // Einseitige Kost macht krank
  if (v.vielfalt < 0.3 && z.chance(0.012)) { const l = sim.wesen.filter((w) => w.volk === v.id && !w.krank && w.linie !== 1 && !w.tot); if (l.length) { z.wahl(l).krank = 130; if (!(sim.takt < v.mangelGemeldet)) { v.mangelGemeldet = sim.takt + 2500; sim.schreibe(`Bei den ${v.name} gibt es immer nur dasselbe zu essen. Die ersten werden davon krank.`, ''); } } }
  // Hungersnot: wenn über längere Zeit fast nichts da ist
  const leer = v.nahrung < v.pop * 0.12; v.leerSeit = leer ? (v.leerSeit || 0) + 10 : Math.max(0, (v.leerSeit || 0) - 20);
  if (!v.hungersnot && v.leerSeit > 70) { v.hungersnot = true; v.hungertote = 0; v.hungerAb = sim.takt; if (!(sim.takt < v.notGemeldet)) { v.notGemeldet = sim.takt + 900; sim.schreibe(`Hungersnot! Die ${v.name} haben nichts mehr zu essen.`, 'zorn'); } }
  if (v.hungersnot) {
    v.stimmung = klemme(v.stimmung - 0.006); v.rueckhalt = klemme((v.rueckhalt ?? 0.6) - 0.004);
    if (v.leerSeit === 0) { v.hungersnot = false; if (sim.takt - v.hungerAb > 150 || v.hungertote) sim.schreibe(`Die Hungersnot der ${v.name} ist vorbei.${v.hungertote ? ` Sie hat ${v.hungertote} Menschen das Leben gekostet.` : ''}`, 'segen'); }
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
  return sim.z.chance(klemme(genug * (gerecht + (1 - gerecht) * (arm < 0.35 ? 2.2 : arm < 0.7 ? 0.8 : 0.25)) + 0.04));
}
export const ernaehrungText = (v) => { const s = v.speise; if (!s) return ''; const g = Object.values(s).reduce((a, b) => a + b, 0.01), l = Object.entries(s).filter(([, x]) => x / g > 0.09).sort((a, b) => b[1] - a[1]).map(([k]) => QUELLEN[k]); return l.length ? (l.length > 1 ? `${l.slice(0, -1).join(', ')} und ${l.at(-1)}` : `nur ${l[0]}`) : 'fast nichts'; };
