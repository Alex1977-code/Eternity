// Staatsformen, Parteiungen, Wahlen und Umstürze, für die Völker der Insel und für die Reiche der Welt.
// Keine Form ist die beste: Jede hilft bei etwas und kostet anderswo. Was sich durchsetzt, hängt von der Lage ab.
import { klemme } from './zufall.js';

// ab/bis: Entwicklungsstufe. wissen, nahrung, bauen: Faktoren. laune: Stimmung je Schritt. krieg: Neigung zum Streit.
// glaube: Zug des Glaubens je Schritt. gleich: verringert (+) oder vergrößert (-) die Ungleichheit. halt: wie fest das System sitzt.
export const STAATEN = {
  haeuptling: { name: 'Häuptlingsherrschaft', ab: 0, bis: 2, wissen: 1, nahrung: 1.04, bauen: 1, laune: 0, krieg: 0.2, glaube: 0, gleich: 0.2, halt: 0.5 },
  rat: { name: 'Ältestenrat', ab: 0, bis: 3, wissen: 1.04, nahrung: 1, bauen: 0.95, laune: 0.001, krieg: -0.2, glaube: 0.0002, gleich: 0.3, halt: 0.5 },
  monarchie: { name: 'Königreich', ab: 1, bis: 6, wissen: 0.98, nahrung: 1, bauen: 1.12, laune: 0, krieg: 0.25, glaube: 0.0001, gleich: -0.4, halt: 0.75 },
  gottesstaat: { name: 'Gottesstaat', ab: 1, bis: 6, wissen: 0.86, nahrung: 1, bauen: 1.08, laune: 0.001, krieg: 0.15, glaube: 0.0012, gleich: 0, halt: 0.8 },
  republik: { name: 'Republik', ab: 2, bis: 5, wissen: 1.08, nahrung: 1, bauen: 1, laune: 0.0006, krieg: 0.05, glaube: 0, gleich: -0.1, halt: 0.55 },
  feudal: { name: 'Feudalherrschaft', ab: 3, bis: 4, wissen: 0.92, nahrung: 1.1, bauen: 1.05, laune: -0.001, krieg: 0.3, glaube: 0.0003, gleich: -0.7, halt: 0.7 },
  demokratie: { name: 'Demokratie', ab: 4, bis: 7, wissen: 1.12, nahrung: 1, bauen: 0.94, laune: 0.0014, krieg: -0.3, glaube: -0.0001, gleich: -0.15, halt: 0.7 },
  kommunismus: { name: 'Kommunismus', ab: 4, bis: 7, wissen: 0.98, nahrung: 0.94, bauen: 1.16, laune: -0.0006, krieg: 0.1, glaube: -0.0009, gleich: 1, halt: 0.65 },
  kapitalismus: { name: 'Wirtschaftsoligarchie', ab: 4, bis: 7, wissen: 1.14, nahrung: 1.1, bauen: 1.1, laune: -0.0004, krieg: 0.05, glaube: -0.0002, gleich: -1, halt: 0.55 },
  militaer: { name: 'Militärdiktatur', ab: 3, bis: 6, wissen: 0.95, nahrung: 0.97, bauen: 1.06, laune: -0.0016, krieg: 0.6, glaube: 0, gleich: -0.3, halt: 0.6 },
  technokratie: { name: 'Technokratie', ab: 5, bis: 7, wissen: 1.2, nahrung: 1.05, bauen: 1.04, laune: -0.0003, krieg: -0.1, glaube: -0.0005, gleich: -0.2, halt: 0.65 },
  anarchie: { name: 'Anarchie', ab: 0, bis: 7, wissen: 0.8, nahrung: 0.88, bauen: 0.7, laune: -0.0015, krieg: 0.1, glaube: 0, gleich: 0.5, halt: 0.1 },
};
// Gesetze beschließt, wer gerade führt. Höchstens drei gelten zugleich.
export const GESETZE = {
  rationierung: { name: 'Rationierung', ab: 0, laune: -0.0005, gleich: 0.0006, lust: (v, z, h) => h * 1.3 + z.guete * 0.4 - 0.25 }, vorratspflicht: { name: 'Vorratspflicht', ab: 1, laune: -0.0002, lust: (v, z, h) => 0.35 + h * 0.4 },
  schulpflicht: { name: 'Schulpflicht', ab: 2, wissen: 1.1, nahrung: 0.97, lust: (v, z) => z.neugier }, landreform: { name: 'Landreform', ab: 1, gleich: 0.0022, nahrung: 1.04, lust: (v, z) => z.guete * 0.6 + (v.ungleich || 0) * 0.9 },
  wehrpflicht: { name: 'Wehrpflicht', ab: 1, laune: -0.0006, bauen: 0.95, lust: (v, z) => z.mut * 0.5 + (v.imKrieg ? 0.6 : 0) }, steuern: { name: 'Steuern', ab: 1, laune: -0.0005, bauen: 1.12, gleich: 0.0003, lust: (v, z) => z.ehrgeiz * 0.7 },
  staatsreligion: { name: 'Staatsreligion', ab: 1, glaube: 0.0007, gegen: 'glaubensfreiheit', lust: (v, z) => z.treue * 0.8 - 0.1 }, glaubensfreiheit: { name: 'Glaubensfreiheit', ab: 3, laune: 0.0006, glaube: -0.0002, gegen: 'staatsreligion', lust: (v, z) => z.guete * 0.4 + (1 - z.treue) * 0.6 },
  wahlrecht: { name: 'Wahlrecht für alle', ab: 4, laune: 0.0007, lust: (v, z) => z.guete * 0.7 - z.ehrgeiz * 0.3 + 0.2 }, klimaschutz: { name: 'Klimaschutz', ab: 5, klima: 0.0000035, bauen: 0.95, lust: (v, z, h, sim) => sim.erwaermung * 2.2 + z.neugier * 0.2 },
};
export const gilt = (v, g) => !!v.gesetze?.includes(g);
export const gesetz = (v, k) => (v.gesetze || []).reduce((a, g) => a * (GESETZE[g]?.[k] ?? 1), 1);
export const gesetzText = (v) => (v.gesetze || []).map((g) => GESETZE[g].name).join(', ');
export function besteGesetz(sim, v, z, h) { return Object.entries(GESETZE).filter(([k, g]) => (v.stufe || 0) >= g.ab && !gilt(v, k)).map(([k, g]) => [k, g.lust(v, z, h, sim)]).sort((a, b) => b[1] - a[1])[0] || null; }
export function erlasse(sim, v, g) { const l = (v.gesetze || []).filter((k) => k !== GESETZE[g].gegen); if (l.length >= 3) l.shift(); l.push(g); v.gesetze = l; }
export const staat = (x) => STAATEN[x?.staat] || STAATEN.haeuptling;
const moeglich = (st) => Object.keys(STAATEN).filter((k) => k !== 'anarchie' && STAATEN[k].ab <= st && st <= STAATEN[k].bis);

// Was sich ein einzelner Mensch wünscht, folgt aus seinem eigenen Leben
export function wunschStaat(w, v) {
  const u = v.ungleich || 0, arm = (w.id * 13 % 100) / 100, hunger = klemme(1 - v.nahrung / (v.pop * 1.2 + 4)), k = w.koennen, l = {};   // arm: wie schlecht es ihm im Vergleich geht
  for (const s of moeglich(v.stufe || 0)) l[s] = {
    haeuptling: 0.35 + w.angst * 0.3, rat: 0.4 + k[4] * 0.5, monarchie: 0.3 + w.angst * 0.5 + (1 - arm) * u * 0.7, gottesstaat: Math.max(0, w.glaube - 0.45) * 2.1 + w.angst * 0.2, republik: 0.35 + k[2] * 0.5 + k[4] * 0.3, feudal: 0.1 + (1 - arm) * u * 1.1,
    demokratie: 0.42 + k[4] * 0.5 + k[2] * 0.35 + v.stimmung * 0.2, kommunismus: 0.12 + arm * u * 1.5 + hunger * 0.7 + k[1] * 0.3, kapitalismus: 0.15 + (1 - arm) * 0.7 + k[0] * 0.2, militaer: w.angst * 0.8 + (v.imKrieg ? 0.55 : 0) + k[5] * 0.5, technokratie: 0.15 + k[2] * 1.15,
  }[s];
  let b = null; for (const s in l) if (b === null || l[s] > l[b]) b = s;
  return b;
}
function umfrage(sim, v) {
  const z = {}; let n = 0;
  for (const w of sim.wesen) if (w.volk === v.id && w.koennen && !w.tot) { const s = wunschStaat(w, v); z[s] = (z[s] || 0) + 1; n++; }
  return Object.entries(z).map(([s, x]) => [s, x / (n || 1)]).sort((a, b) => b[1] - a[1]);
}

// ---------- Ein Volk (alle 10 Takte) ----------
export function politik(sim, v) {
  const z = sim.z, st = v.stufe || 0;
  if (!v.staat) { v.staat = z.chance(0.6) ? 'haeuptling' : 'rat'; v.rueckhalt = 0.7; v.ungleich = 0.15; }
  v.ungleich ??= 0.15; v.rueckhalt ??= 0.7;
  const s = staat(v), hunger = klemme(1 - v.nahrung / (v.pop * 1.2 + 4));
  v.ungleich = klemme(v.ungleich + 0.0009 * (0.35 + st * 0.12) - s.gleich * 0.0016);
  v.stimmung = klemme(v.stimmung + s.laune - v.ungleich * 0.0012); v.glaube = klemme(v.glaube + s.glaube);
  for (const g of v.gesetze || []) { const q = GESETZE[g]; v.stimmung = klemme(v.stimmung + (q.laune || 0)); v.ungleich = klemme(v.ungleich - (q.gleich || 0)); v.glaube = klemme(v.glaube + (q.glaube || 0)); if (q.klima) sim.erwaermung = klemme(sim.erwaermung - q.klima * v.pop); }
  const zufrieden = klemme(0.25 + v.stimmung * 0.75 - hunger * 0.5 - v.ungleich * 0.35 - (v.imKrieg ? 0.12 : 0) - Math.max(0, sim.enge - 1) * 0.15);
  v.rueckhalt = klemme(v.rueckhalt + (zufrieden - v.rueckhalt) * 0.012 * (1.5 - s.halt));
  v.seitStaat = (v.seitStaat || 0) + 10;
  const ueberholt = st > s.bis || (v.staat === 'anarchie' && v.seitStaat > 250);
  if (st >= 1 && v.pop > 5 && v.seitStaat > 300 && (ueberholt || z.chance(0.0015 + Math.max(0, 0.5 - v.rueckhalt) * 0.06))) wandel(sim, v, ueberholt);
  else if (v.staat === 'demokratie' && v.seitStaat % 600 === 0) { const u = umfrage(sim, v); if (u[0] && u[0][0] !== 'demokratie' && u[0][1] > 0.5) wechsle(sim, v, u[0][0], 'wahl', u[0][1]); else v.rueckhalt = klemme(v.rueckhalt + 0.08); }
}
function wandel(sim, v, ueberholt) {
  const u = umfrage(sim, v).filter(([s]) => s !== v.staat); if (!u.length) return;
  const [neu, anteil] = u[0], wut = 1 - v.rueckhalt;
  if (!ueberholt && anteil < 0.22) return;
  if (!ueberholt && wut > 0.68 && sim.z.chance(0.35)) return wechsle(sim, v, 'anarchie', 'sturz', anteil);
  wechsle(sim, v, neu, ueberholt || wut < 0.42 ? 'reform' : 'revolution', anteil);
}
export function wechsle(sim, v, neu, art, anteil = 0) {
  const alt = staat(v).name; if (v.staat === neu || !STAATEN[neu]) return false;
  v.staat = neu; v.seitStaat = 0; v.rueckhalt = art === 'sturz' ? 0.3 : 0.72; const name = STAATEN[neu].name;
  if (art === 'revolution') {
    // Ein Umsturz kostet Menschen, Häuser und Vorräte
    let n = 0; for (const w of sim.wesen) if (w.volk === v.id && !w.tot) { w.angst = klemme((w.angst || 0) + 0.3); if (sim.z.chance(0.05)) { sim.stirb(w, 'aufstand'); n++; } }
    v.nahrung *= 0.6; v.stimmung = klemme(v.stimmung + 0.12); v.tote = n; sim.signal('aufstand', v.x, v.z);
  }
  if (art === 'revolution' || art === 'sturz') v.gesetze = [];
  if (neu === 'kommunismus') v.ungleich *= 0.45;
  const p = Math.round(anteil * 100);
  sim.schreibe({
    revolution: `Revolution bei den ${v.name}! Die alte Ordnung (${alt}) fällt, es beginnt: ${name}.`, reform: `Die ${v.name} ordnen sich neu: Aus ${alt} wird ${name}.`, wahl: `Die ${v.name} haben gewählt. ${p} % wollen ${name}.`,
    sturz: `Bei den ${v.name} bricht alles zusammen. Niemand regiert mehr: ${name}.`, gott: `Auf dein Wort hin führen die ${v.name} eine neue Ordnung ein: ${name}.`,
  }[art], art === 'revolution' || art === 'sturz' ? 'zorn' : 'zeit');
  return true;
}

// ---------- Gott befiehlt eine Staatsform ----------
const BEFEHL = { kommunismus: /kommunis|sozialis|gehoert allen|alles teilen|teilt alles/, demokratie: /demokrat|\bwahlen\b|\bwaehlt\b|abstimm/, monarchie: /\bkoenig|monarch|\bkrone/, gottesstaat: /gottesstaat|theokrat|priesterstaat/, republik: /republik|senat\b/, militaer: /diktat|militaer|junta/, technokratie: /technokrat/, kapitalismus: /kapitalis|freie\w* markt|marktwirtschaft|oligarch/, feudal: /feudal|lehns/, anarchie: /anarch|keine herrscher|ohne herrscher/, rat: /aeltestenrat|\brat der/, haeuptling: /haeuptling/ };
export const staatsbefehl = (t) => Object.keys(BEFEHL).find((k) => BEFEHL[k].test(t)) || null;
export function befiehlStaat(sim, wunsch, nurVolk = null) {
  const r = { ja: [], nein: [], frueh: [] }, S = STAATEN[wunsch];
  for (const v of sim.voelker) {
    if (nurVolk !== null && v.id !== nurVolk) continue; const st = v.stufe || 0;
    if (st < S.ab) r.frueh.push(v); else if (v.staat === wunsch) continue;
    else if (sim.z.chance(klemme(v.glaube * 1.25 + (0.5 - (v.rueckhalt ?? 0.6)) * 0.5))) { wechsle(sim, v, wunsch, 'gott'); r.ja.push(v); } else { r.nein.push(v); v.rueckhalt = klemme((v.rueckhalt ?? 0.6) - 0.2); }
  }
  for (const q of sim.erde.reiche) if (nurVolk === null && sim.ort === null && sim.erde.stufe >= S.ab && q.staat !== wunsch) { const l = sim.erde.regionen.filter((x) => x?.reich === q.id), g = l.reduce((a, x) => a + x.glaube, 0) / (l.length || 1); if (sim.z.chance(klemme(g * 0.8))) { q.staat = wunsch; q.seit = 0; q.halt = 0.7; sim.schreibe(`${q.name} folgt deinem Wort: ${S.name}.`, 'zeit'); } }
  return r;
}

// ---------- Reiche der Welt (alle 100 Takte) ----------
export function weltpolitik(sim, q, laender, st) {
  const z = sim.z, n = laender.length || 1, mittel = (f) => laender.reduce((a, r) => a + f(r), 0) / n, stimmung = mittel((r) => r.stimmung), glaube = mittel((r) => r.glaube), druck = mittel((r) => r.druck || 0), krieg = Object.values(q.krieg).some(Boolean);
  if (!q.staat) { const v = sim.voelker.find((o) => o.id === q.volk); q.staat = v?.staat && STAATEN[v.staat].bis >= st ? v.staat : z.wahl(moeglich(st)); q.halt = 0.7; q.ungleich = 0.35; q.seit = 0; }
  const s = staat(q); q.seit = (q.seit || 0) + 1; q.ungleich = klemme((q.ungleich ?? 0.35) + 0.012 - s.gleich * 0.022);
  q.halt = klemme(q.halt + (klemme(0.2 + stimmung * 0.9 - q.ungleich * 0.4 - Math.max(0, druck - 0.8) * 0.8 - (krieg ? 0.12 : 0)) - q.halt) * 0.14 * (1.4 - s.halt));
  for (const r of laender) { r.stimmung = klemme(r.stimmung + s.laune * 8 - q.ungleich * 0.008); r.glaube = klemme(r.glaube + s.glaube * 5); }
  const alt = st > s.bis || (q.staat === 'anarchie' && q.seit > 4); if (q.seit < 5 || !(alt || z.chance(Math.max(0, 0.52 - q.halt) * 0.5 + 0.004))) return;
  const g = { monarchie: 0.5, gottesstaat: Math.max(0, glaube - 0.4) * 2.4, republik: 0.8, feudal: 0.4, demokratie: 0.7 + stimmung * 0.7, kommunismus: q.ungleich * 1.3 + Math.max(0, druck - 0.7) * 1.2, kapitalismus: 0.35 + (1 - q.ungleich) * 0.6, militaer: (krieg ? 1.1 : 0.15) + (0.5 - stimmung) * 0.8, technokratie: st >= 5 ? 0.5 : 0, haeuptling: 0.2, rat: 0.3 };
  const l = moeglich(st).filter((k) => k !== q.staat).map((k) => [k, Math.max(0.02, g[k]) * z.bereich(0.5, 1.5)]).sort((a, b) => b[1] - a[1]); if (!l.length) return;
  const hart = !alt && q.halt < 0.4, vor = s.name; q.staat = hart && q.halt < 0.2 && z.chance(0.3) ? 'anarchie' : l[0][0]; q.seit = 0; q.halt = 0.68; if (q.staat === 'kommunismus') q.ungleich *= 0.45;
  if (hart) for (const r of laender) { r.ew *= 0.994; r.stimmung = klemme(r.stimmung + 0.1); }
  sim.schreibe(hart ? `Umsturz in ${q.name}: ${vor} wird gestürzt, nun herrscht ${staat(q).name}.` : `${q.name} wandelt sich friedlich: Aus ${vor} wird ${staat(q).name}.`, hart ? 'zorn' : 'zeit');
}
// Gleiche Ordnung verbindet, ab der Industriezeit trennen gegensätzliche Systeme ganze Blöcke
const GEGNER = [['kommunismus', 'kapitalismus'], ['kommunismus', 'monarchie'], ['demokratie', 'militaer'], ['gottesstaat', 'kommunismus'], ['demokratie', 'feudal'], ['kommunismus', 'demokratie']];
export function systemnaehe(a, b, st) {
  if (!a.staat || !b.staat) return 0; if (a.staat === b.staat) return 0.012;
  return (st >= 4 && GEGNER.some(([x, y]) => (a.staat === x && b.staat === y) || (a.staat === y && b.staat === x)) ? -0.016 : 0) - (staat(a).krieg + staat(b).krieg) * 0.008;
}
