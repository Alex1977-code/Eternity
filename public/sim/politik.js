// Staatsformen, Parteiungen, Wahlen und Umstürze, für die Völker der Insel und für die Reiche der Welt.
// Keine Form ist die beste: Jede hilft bei etwas und kostet anderswo. Was sich durchsetzt, hängt von der Lage ab.
import { klemme } from './zufall.js';
import { I } from './persoenlichkeit.js';
import { gross, fallVonArtikel, reichWo, reichNom, reichVerb } from './grammatik.js';

// ab/bis: Entwicklungsstufe. wissen, nahrung, bauen: Faktoren. laune: Stimmung je Schritt. krieg: Neigung zum Streit.
// glaube: Zug des Glaubens je Schritt. gleich: verringert (+) oder vergrößert (-) die Ungleichheit. halt: wie fest das System sitzt.
export const STAATEN = {
  haeuptling: { name: 'Häuptlingsherrschaft', art: 'die Häuptlingsherrschaft', ab: 0, bis: 2, wissen: 1, nahrung: 1.04, bauen: 1, laune: 0, krieg: 0.2, glaube: 0, gleich: 0.2, halt: 0.5 },
  rat: { name: 'Ältestenrat', art: 'der Ältestenrat', ab: 0, bis: 3, wissen: 1.04, nahrung: 1, bauen: 0.95, laune: 0.001, krieg: -0.2, glaube: 0.0002, gleich: 0.3, halt: 0.5 },
  monarchie: { name: 'Königreich', art: 'das Königreich', ab: 1, bis: 6, wissen: 0.98, nahrung: 1, bauen: 1.12, laune: 0, krieg: 0.25, glaube: 0.0001, gleich: -0.4, halt: 0.75 },
  gottesstaat: { name: 'Gottesstaat', art: 'der Gottesstaat', ab: 1, bis: 6, wissen: 0.86, nahrung: 1, bauen: 1.08, laune: 0.001, krieg: 0.15, glaube: 0.0012, gleich: 0, halt: 0.8 },
  republik: { name: 'Republik', art: 'die Republik', ab: 2, bis: 5, wissen: 1.08, nahrung: 1, bauen: 1, laune: 0.0006, krieg: 0.05, glaube: 0, gleich: -0.1, halt: 0.55 },
  feudal: { name: 'Feudalherrschaft', art: 'die Feudalherrschaft', ab: 3, bis: 4, wissen: 0.92, nahrung: 1.1, bauen: 1.05, laune: -0.001, krieg: 0.3, glaube: 0.0003, gleich: -0.7, halt: 0.7 },
  demokratie: { name: 'Demokratie', art: 'die Demokratie', ab: 4, bis: 7, wissen: 1.12, nahrung: 1, bauen: 0.94, laune: 0.0014, krieg: -0.3, glaube: -0.0001, gleich: -0.15, halt: 0.7 },
  kommunismus: { name: 'Kommunismus', art: 'der Kommunismus', ab: 4, bis: 7, wissen: 1.05, nahrung: 0.94, bauen: 1.16, laune: -0.0006, krieg: 0.1, glaube: -0.0009, gleich: 1, halt: 0.65 },
  kapitalismus: { name: 'Wirtschaftsoligarchie', art: 'die Wirtschaftsoligarchie', ab: 4, bis: 7, wissen: 1.14, nahrung: 1.1, bauen: 1.1, laune: -0.0004, krieg: 0.05, glaube: -0.0002, gleich: -1, halt: 0.55 },
  militaer: { name: 'Militärdiktatur', art: 'die Militärdiktatur', ab: 3, bis: 6, wissen: 0.98, nahrung: 0.97, bauen: 1.06, laune: -0.0016, krieg: 0.6, glaube: 0, gleich: -0.3, halt: 0.6 },
  technokratie: { name: 'Technokratie', art: 'die Technokratie', ab: 5, bis: 7, wissen: 1.2, nahrung: 1.05, bauen: 1.04, laune: -0.0003, krieg: -0.1, glaube: -0.0005, gleich: -0.2, halt: 0.65 },
  anarchie: { name: 'Anarchie', art: 'die Anarchie', ab: 0, bis: 7, wissen: 0.8, nahrung: 0.88, bauen: 0.7, laune: -0.0015, krieg: 0.1, glaube: 0, gleich: 0.5, halt: 0.1 },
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
// Schere zwischen Reich und Arm, der eine Zeit von sich aus zustrebt
const SCHERE = [0.06, 0.16, 0.32, 0.46, 0.66, 0.58, 0.48, 0.4];
const moeglich = (st) => Object.keys(STAATEN).filter((k) => k !== 'anarchie' && STAATEN[k].ab <= st && st <= STAATEN[k].bis);

// Was sich ein einzelner Mensch wünscht, folgt aus seinem eigenen Leben und aus seinem Wesen: Wer Ordnung liebt, will eine Krone, wer neugierig ist, will mitreden
export function wunschStaat(w, v) {
  const u = v.ungleich || 0, arm = (w.id * 13 % 100) / 100, hunger = klemme(1 - v.nahrung / (v.pop * 1.2 + 4)), k = w.koennen, l = {}, Z = (i) => (w.ich ? (w.ich[i] - 50) / 50 : 0);   // arm: wie schlecht es ihm im Vergleich geht
  for (const s of moeglich(v.stufe || 0)) l[s] = {
    haeuptling: 0.35 + w.angst * 0.3 + Z(I.MUT) * 0.15, rat: 0.4 + k[4] * 0.5 + Z(I.GESELLIG) * 0.2, monarchie: 0.41 + w.angst * 0.5 + (1 - arm) * u * 0.5 + Z(I.ORDNUNG) * 0.3, gottesstaat: 0.05 + Math.max(0, w.glaube - 0.45) * 1.6 + w.angst * 0.2 + Z(I.TREUE) * 0.3,
    republik: 0.42 + k[2] * 0.5 + k[4] * 0.3 + Z(I.NEUGIER) * 0.3, feudal: 0.3 + (1 - arm) * u * 1.5 + k[5] * 0.3 + Z(I.EHRGEIZ) * 0.3, demokratie: 0.36 + k[4] * 0.5 + k[2] * 0.35 + v.stimmung * 0.2 + Z(I.GUETE) * 0.25, kommunismus: 0.12 + arm * u * 1.5 + hunger * 0.7 + k[1] * 0.3 + Z(I.GESELLIG) * 0.2,
    kapitalismus: 0.3 + (1 - arm) * 0.55 + k[0] * 0.2 + Z(I.EHRGEIZ) * 0.3, militaer: 0.28 + w.angst * 0.8 + (v.imKrieg ? 0.5 : 0) + k[5] * 0.6 + Z(I.ORDNUNG) * 0.2 + Z(I.MUT) * 0.2, technokratie: 0.32 + k[2] * 1.1 + Z(I.NEUGIER) * 0.15 + Z(I.FLEISS) * 0.15,
  }[s];
  let b = null; for (const s in l) if (b === null || l[s] > l[b]) b = s;
  return b;
}
// wut: Bei einem Umsturz zählt, wer auf die Straße geht, und das sind vor allem die, denen es schlecht geht
function umfrage(sim, v, wut = false) {
  const z = {}; let n = 0;
  for (const w of sim.wesen) if (w.volk === v.id && w.koennen && !w.tot) { const s = wunschStaat(w, v), g = wut ? 0.3 + (w.id * 13 % 100) / 70 : 1; z[s] = (z[s] || 0) + g; n += g; }
  return Object.entries(z).map(([s, x]) => [s, x / (n || 1)]).sort((a, b) => b[1] - a[1]);
}

// ---------- Ein Volk (alle 10 Takte) ----------
export function politik(sim, v) {
  const z = sim.z, st = v.stufe || 0;
  // Ein junges Volk folgt einem Häuptling oder den Alten. Wer als Volk erst in einer späteren Zeit entsteht, gibt sich eine Ordnung seiner Zeit
  if (!v.staat) { v.staat = st > 2 ? losen(z, umfrage(sim, v)) || z.wahl(moeglich(st)) : z.chance(0.6) ? 'haeuptling' : 'rat'; v.rueckhalt = 0.7; v.ungleich = SCHERE[st] * 0.8; }
  v.ungleich ??= 0.15; v.rueckhalt ??= 0.7;
  const s = staat(v), hunger = klemme(1 - v.nahrung / (v.pop * 1.2 + 4));
  // Wie weit Reich und Arm auseinanderliegen, strebt einem Wert zu, den Zeit, Ordnung und Gesetze bestimmen. Die ersten Fabriken reißen die Schere am weitesten auf
  const gleich = (v.gesetze || []).reduce((a, g) => a + (GESETZE[g].gleich || 0), 0), ehrlich = (sim.goettlich?.gebote || []).filter((g) => g.art === 'wahrheit' || g.art === 'teilen').length * 0.1 * v.glaube;      // wer Gottes Gebot hält, bunkert weniger
  v.ungleich = klemme(v.ungleich + (klemme(SCHERE[st] - s.gleich * 0.3 - gleich * 50 - ehrlich) - v.ungleich) * 0.012);
  v.stimmung = klemme(v.stimmung + s.laune - v.ungleich * 0.0012); v.glaube = klemme(v.glaube + s.glaube);
  for (const g of v.gesetze || []) { const q = GESETZE[g]; v.stimmung = klemme(v.stimmung + (q.laune || 0)); v.glaube = klemme(v.glaube + (q.glaube || 0)); if (q.klima) sim.erwaermung = klemme(sim.erwaermung - q.klima * v.pop); }
  const zufrieden = klemme(0.25 + v.stimmung * 0.75 - hunger * 0.5 - v.ungleich * 0.62 - (v.imKrieg ? 0.12 : 0) - Math.max(0, sim.enge - 1) * 0.15);
  v.rueckhalt = klemme(v.rueckhalt + (zufrieden - v.rueckhalt) * 0.012 * (1.5 - s.halt));
  v.seitStaat = (v.seitStaat || 0) + 10;
  // Wer mitreden darf, hat den Krieg schneller satt als der, dem man ihn befiehlt
  if (v.imKrieg) v.muedigkeit = (v.muedigkeit || 0) + 0.005 * (1 - s.krieg);
  // Wehrpflicht: Kommt der Krieg, lernt reihum jeder, ein Schwert zu halten (kaempfe in volk.js fragt nach dem Können). Im Frieden nicht, sonst will bald jeder nur noch jagen
  if (v.imKrieg && gilt(v, 'wehrpflicht')) for (const w of sim.wesen) if (w.volk === v.id && w.koennen && w.koennen[5] < 0.32 && w.alter > 180 && w.alter < 700 && (w.id + sim.takt / 10) % 5 < 1) w.koennen[5] = Math.min(0.32, w.koennen[5] + 0.05);
  const ueberholt = st > s.bis || (v.staat === 'anarchie' && v.seitStaat > 250);
  // Im Krieg steht auch die Ordnung eher zur Frage: Dann rufen viele nach einer harten Hand
  if (st >= 1 && v.pop > 5 && v.seitStaat > (ueberholt || v.staat === 'anarchie' ? 300 : 500) && (ueberholt || z.chance(0.0025 + (v.imKrieg && st > 2 ? 0.006 : 0) + Math.max(0, 0.55 - v.rueckhalt) * 0.06))) wandel(sim, v, ueberholt);
  else if (v.staat === 'demokratie' && v.seitStaat % 600 === 0) { const u = umfrage(sim, v); if (u[0] && u[0][0] !== 'demokratie' && u[0][1] > 0.5) wechsle(sim, v, u[0][0], 'wahl', u[0][1]); else v.rueckhalt = klemme(v.rueckhalt + 0.08); }
}
// Wer Anhänger hat, hat eine Chance, wer viele hat, eine große. Splittergruppen unter vier Prozent kommen nicht zum Zug
function losen(z, u) { const l = u.filter(([, x]) => x >= 0.04).map(([s, x]) => [s, Math.pow(x, 1.3)]); let q = z.zahl() * l.reduce((a, [, x]) => a + x, 0); for (const [s, x] of l) if ((q -= x) <= 0) return s; return l[0]?.[0]; }
function wandel(sim, v, ueberholt) {
  const wut = 1 - v.rueckhalt, u = umfrage(sim, v, wut >= 0.42), treu = u.find(([s]) => s === v.staat)?.[1] || 0, rest = u.filter(([s]) => s !== v.staat); if (!rest.length) return;
  if (!ueberholt && wut < 0.42 && sim.z.chance(treu)) return;      // Reformen scheitern an denen, die zufrieden sind
  if (!ueberholt && wut > 0.45 && v.staat !== 'anarchie' && sim.z.chance((wut - 0.35) * 1.6)) return wechsle(sim, v, 'anarchie', 'sturz', 0);
  const neu = losen(sim.z, rest); if (neu) wechsle(sim, v, neu, ueberholt || wut < 0.42 ? 'reform' : 'revolution', rest.find(([s]) => s === neu)[1]);
}
// Ein Satz dazu, warum es gerade diese Ordnung wurde: was im Volk los ist, nicht was im Programm steht
function grund(sim, v, neu) {
  const not = v.hungersnot || v.nahrung < v.pop * 0.5, u = (v.ungleich || 0) > 0.35, K = v.imKrieg;
  return sim.z.wahl({
    haeuptling: ['Einer ist lauter als alle anderen.'], rat: ['Die Alten haben sowieso schon alles entschieden.', 'Zu viele Meinungen, zu wenig Feuerstellen: Jetzt entscheiden die Ältesten.'],
    monarchie: [K ? 'In unruhigen Zeiten soll einer das Sagen haben.' : 'Das Volk ist zu groß geworden, um sich noch beim Namen zu rufen.', 'Jemand hatte eine Krone übrig.'], gottesstaat: ['Wer am lautesten betet, hat die meisten Zuhörer.', 'Der Glaube ist stark, also regiert er auch.'],
    republik: ['Die Gebildeten wollen mitreden.', 'Ab jetzt wird geredet, bis alle müde sind.'], feudal: ['Wem das Land gehört, der hat nun auch die Leute.', 'Schutz gegen Korn: Die Burgherren nehmen beides.'],
    demokratie: ['Alle sollen eine Stimme haben, auch der Nachbar.', 'Man kennt sich, man traut sich, man zählt jetzt Stimmen.'], kommunismus: [not ? 'Die Speicher waren leer, nur die der Reichen nicht.' : u ? 'Wenige hatten alles, und die vielen haben nachgezählt.' : 'Die Werkstätten sollen denen gehören, die darin schwitzen.'],
    kapitalismus: ['Wer die Fabriken hat, hat jetzt auch das Rathaus.', 'Die Reichen haben das beste Angebot gemacht.'], militaer: [K ? 'Im Krieg hat man sich an Befehle gewöhnt.' : 'Die Angst war groß, die Stiefel waren es auch.'], technokratie: ['Seitdem die Maschinen rechnen, sollen die regieren, die sie verstehen.', 'Es gab eine Tabelle, und niemand konnte widersprechen.'],
    anarchie: [not ? 'Wer hungert, hört auf niemanden mehr.' : K ? 'Der Krieg hat mehr zerstört als Mauern.' : u ? 'Den einen gehörte alles, den anderen reichte es.' : 'Am Ende hat einfach keiner mehr Befehle befolgt.'],
  }[neu]);
}
export function wechsle(sim, v, neu, art, anteil = 0) {
  const alt = staat(v).art; if (v.staat === neu || !STAATEN[neu]) return false; const warum = art === 'gott' ? '' : ` ${grund(sim, v, neu)}`;
  v.staat = neu; v.seitStaat = 0; v.rueckhalt = art === 'sturz' ? 0.3 : 0.72; const name = STAATEN[neu].art;
  if (art === 'revolution') {
    // Ein Umsturz kostet Menschen, Häuser und Vorräte
    let n = 0; for (const w of sim.wesen) if (w.volk === v.id && !w.tot) { w.angst = klemme((w.angst || 0) + 0.3); if (sim.z.chance(0.05)) { sim.stirb(w, 'aufstand'); n++; } }
    v.nahrung *= 0.6; v.stimmung = klemme(v.stimmung + 0.12); v.tote = n; sim.signal('aufstand', v.x, v.z);
  }
  if (art === 'revolution' || art === 'sturz') v.gesetze = [];
  if (neu === 'kommunismus') v.ungleich = (v.ungleich || 0) * 0.45;
  const p = Math.round(anteil * 100);
  sim.schreibe({
    revolution: `Revolution bei den ${v.name}! Die alte Ordnung (${alt}) fällt, es beginnt: ${name}.${warum}`, reform: `Die ${v.name} ordnen sich neu: Aus ${fallVonArtikel(alt, 'dat')} wird ${name}.${warum}`, wahl: `Die ${v.name} haben gewählt. ${p} % wollen ${fallVonArtikel(name, 'akk')}.${warum}`,
    sturz: `Bei den ${v.name} bricht alles zusammen. Niemand regiert mehr: ${name}.${warum}`, gott: `Auf dein Wort hin führen die ${v.name} eine neue Ordnung ein: ${name}.`,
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
  for (const q of sim.erde.reiche) if (nurVolk === null && sim.ort === null && sim.erde.stufe >= S.ab && q.staat !== wunsch) { const l = sim.erde.regionen.filter((x) => x?.reich === q.id), g = l.reduce((a, x) => a + x.glaube, 0) / (l.length || 1); if (sim.z.chance(klemme(g * 0.8))) { q.staat = wunsch; q.seit = 0; q.halt = 0.7; sim.schreibe(`${gross(reichNom(q))} ${reichVerb(q, 'folgt', 'folgen')} deinem Wort: ${S.name}.`, 'zeit'); } }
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
  const hart = !alt && q.halt < 0.4, vor = s.art; q.staat = hart && q.halt < 0.2 && z.chance(0.3) ? 'anarchie' : l[0][0]; q.seit = 0; q.halt = 0.68; if (q.staat === 'kommunismus') q.ungleich *= 0.45;
  if (hart) for (const r of laender) { r.ew *= 0.994; r.stimmung = klemme(r.stimmung + 0.1); }
  sim.schreibe(hart ? `Umsturz ${reichWo(q)}: ${gross(vor)} wird gestürzt, nun herrscht ${staat(q).art}.` : `${gross(reichNom(q))} ${reichVerb(q, 'wandelt', 'wandeln')} sich friedlich: Aus ${fallVonArtikel(vor, 'dat')} wird ${staat(q).art}.`, hart ? 'zorn' : 'zeit');
}
// Gleiche Ordnung verbindet, ab der Industriezeit trennen gegensätzliche Systeme ganze Blöcke. Auf der Insel (Völker mit Orten) kennt man sich, dort trennt die Ordnung weniger
const GEGNER = [['kommunismus', 'kapitalismus'], ['kommunismus', 'monarchie'], ['demokratie', 'militaer'], ['gottesstaat', 'kommunismus'], ['demokratie', 'feudal'], ['kommunismus', 'demokratie']];
export function systemnaehe(a, b, st) {
  if (!a.staat || !b.staat) return 0; if (a.staat === b.staat) return 0.012;
  return (st >= 4 && GEGNER.some(([x, y]) => (a.staat === x && b.staat === y) || (a.staat === y && b.staat === x)) ? (a.orte ? -0.006 : -0.011) : 0) - (staat(a).krieg + staat(b).krieg) * 0.007;
}
