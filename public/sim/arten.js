// Arten: Wer paart sich mit wem, wann spaltet sich eine Art, wie voll ist ihre Nische. Alle 20 Takte.
import { klemme } from './zufall.js';
import { G } from './gene.js';
// Gewichte des Genabstands: Was beim Paaren auffällt, zählt mehr
const MASZ = [[G.ZELL, 0.8], [G.MUSKEL, 0.5], [G.LAND, 1.3], [G.SOZIAL, 0.4], [G.GROESSE, 1.2], [G.JAGD, 1.1], [G.KOST, 1.5]];
export function abstand(a, b) {
  let s = 0; for (const [i, k] of MASZ) { const d = (a[i] - b[i]) * k; s += d * d; }
  let f = Math.abs(a[G.FARBE] - b[G.FARBE]); if (f > 0.5) f = 1 - f; s += f * f * 0.7; return Math.sqrt(s);
}
export const PAAR = 0.42;
// Partnerwahl: gleiche Art, nicht zu fremd, und wer schmückt, gefällt dem, dessen Geschmack danach ist
export function waehlePartner(sim, w) {
  let best = null, bw = -1e9; const g = w.gene;
  sim.nachbarn(w.x, w.z, (o) => {
    if (o === w || o.tot || o.volk >= 0 || o.art !== w.art || o.sippe !== w.sippe || (o.x - w.x) ** 2 + (o.z - w.z) ** 2 > 81) return;
    const d = abstand(g, o.gene); if (d > PAAR) return;
    const wert = -d * 1.6 + 0.3 * o.gene[G.ZIER] + Math.min(1, o.e) * 0.2; if (wert > bw) { bw = wert; best = o; }
  });
  return best;
}
const S2 = 0.09, NISCHE = [[G.LAND, 1], [G.KOST, 1], [G.GROESSE, 0.8], [G.JAGD, 0.8]];
export function artenTakt(sim) {
  const wild = sim.wesen.filter((w) => w.volk < 0 && !w.tot && !w.art), n = wild.length; if (!n) { const da = new Map(); for (const w of sim.wesen) if (w.volk >= 0 && !w.tot) da.set(w.sippe, (da.get(w.sippe) || 0) + 1); for (const a of sim.arten) if (!a.saurier && !a.bis) { a.wild = 0; a.n = da.get(a.id) || 0; a.hoch = Math.max(a.hoch, a.n); if (!a.n) a.bis = sim.takt; } kunde(sim); return; }
  // Nischen: Wer viele Konkurrenten mit gleicher Lebensweise hat, kommt seltener zum Zug
  const u = wild.map((w) => NISCHE.map(([i, k]) => w.gene[i] * k)), last = new Float32Array(n);
  for (let i = 0; i < n; i++) { const a = u[i]; last[i] += 1; for (let j = i + 1; j < n; j++) { const b = u[j], d = ((a[0] - b[0]) ** 2 + (a[1] - b[1]) ** 2 + (a[2] - b[2]) ** 2 + (a[3] - b[3]) ** 2) / S2; if (d < 1) { const k = (1 - d) * (1 - d); last[i] += k; last[j] += k; } } }
  let m = 0; for (let i = 0; i < n; i++) m += last[i]; m /= n;
  for (let i = 0; i < n; i++) wild[i].nische = klemme(m / last[i], 0.25, 3);
  // Gottes Wort ist Auslese: Wer in die gewünschte Richtung abweicht, hat mehr Nachwuchs. Es wirkt schon, bevor die nächste Mutation kommt.
  if (sim.wille.some((x) => Math.abs(x) > 0.001)) { const mi = mittel(wild); for (const w of wild) { let z = 0; for (let i = 0; i < sim.wille.length; i++) if (i !== G.FARBE) z += sim.wille[i] * (w.gene[i] - mi[i]); w.nische = klemme(w.nische * Math.exp(klemme(z * 400, -2, 1.2)), 0.1, 3); } }
  // Zählen, Mittelwerte, Futtererfolg
  const nach = new Map(); for (const w of wild) { if (!nach.has(w.sippe)) nach.set(w.sippe, []); nach.get(w.sippe).push(w); }
  for (const [id, l] of nach) { const m = (w) => w.auf / (w.aufT + 1), alt = l.filter((w) => w.aufT > 30); let s = 0; for (const w of alt) s += m(w); s /= alt.length || 1; for (const w of l) w.erfolg = alt.length < 5 || !s || w.aufT <= 30 ? 1 : klemme(Math.pow(m(w) / s, 4), 0.02, 2.5);
    const a = sim.arten.find((q) => q.id === id); if (a) { a.wild = a.n = l.length; a.hoch = Math.max(a.hoch, a.n); a.gene = mittel(l); a.form = haeufig(l); if (a.form > a.stufe) wachse(sim, a, a.form); } }
  // Menschen zählen zu ihrer Art, auch wenn keiner mehr wild lebt
  const leute = new Map(); for (const w of sim.wesen) if (w.volk >= 0 && !w.tot) leute.set(w.sippe, (leute.get(w.sippe) || 0) + 1);
  for (const a of sim.arten) if (!a.saurier) {
    const m = leute.get(a.id) || 0; if (!nach.has(a.id)) a.wild = a.n = 0;
    if (m) { a.n += m; a.hoch = Math.max(a.hoch, a.n); a.form = 5; a.bis = 0; if (a.stufe < 5) wachse(sim, a, 5); } else if (!a.bis && !a.n) a.bis = sim.takt;
  }
  // Im Mittel bleibt die Geburtenrate, wie sie war: Nur wer sie bekommt, ändert sich
  let q = 0; for (const w of wild) q += w.nische * w.erfolg; q /= n; for (const w of wild) w.nische = Math.min(3, w.nische / q);
  if (sim.takt % 60 === 0) for (const [id, l] of nach) if (l.length >= 24) spalte(sim, id, l);
  kunde(sim);
}
export const mittel = (l) => { const m = new Array(l[0].gene.length).fill(0); for (const w of l) for (let i = 0; i < m.length; i++) m[i] += w.gene[i]; for (let i = 0; i < m.length; i++) m[i] = Math.round((m[i] / l.length) * 1000) / 1000; let c = 0, s = 0; for (const w of l) { c += Math.cos(w.gene[G.FARBE] * 6.28318); s += Math.sin(w.gene[G.FARBE] * 6.28318); } m[G.FARBE] = ((Math.atan2(s, c) / 6.28318) + 1) % 1; return m; };
const haeufig = (l) => { const z = [0, 0, 0, 0, 0, 0, 0]; for (const w of l) z[w.form]++; return z.indexOf(Math.max(...z)); };
// Eine Art ist, was sich über Zwischenstufen noch paaren kann. Reißt die Kette, sind es zwei Arten.
export function gruppen(l, t = 0.3) {
  const n = l.length, k = Int32Array.from({ length: n }, (_, i) => i), f = (i) => { while (k[i] !== i) i = k[i] = k[k[i]]; return i; };
  for (let i = 1; i < n; i++) for (let j = 0; j < i; j++) { const a = f(i), b = f(j); if (a !== b && abstand(l[i].gene, l[j].gene) < t) k[Math.max(a, b)] = Math.min(a, b); }
  const m = new Map(); for (let i = 0; i < n; i++) { const r = f(i); if (!m.has(r)) m.set(r, []); m.get(r).push(l[i]); } return [...m.values()].sort((a, b) => b.length - a.length);
}
function spalte(sim, id, l) {
  const g = gruppen(l).filter((q) => q.length >= 8); if (g.length < 2) return; if (sim.arten.filter((a) => !a.bis && !a.saurier && a.wild).length >= 14) return;
  const m = g.map(mittel), neu = g.map((q, i) => (i ? neueArt(sim, m[i], haeufig(q), id, q.length) : null));
  // Einzelgänger gehen zur nächsten Gruppe
  for (const w of l) { let b = 0, bd = 1e9; for (let i = 0; i < m.length; i++) { const d = abstand(w.gene, m[i]); if (d < bd) { bd = d; b = i; } } if (b) w.sippe = neu[b].id; }
}
export function neueArt(sim, gene, form, mutter = null, n = 1, mehr = {}) {
  const a = { id: sim.naechsteArt++, mutter, von: sim.takt, bis: 0, jahr: sim.jahr, form, stufe: form, anfang: form, n, wild: n, hoch: n, gene: Array.from(gene, (x) => Math.round(x * 1000) / 1000), name: '', ...mehr };
  a.name ||= artname(sim, a); sim.arten.push(a); return a;
}

// ---------- Namen und Nachrichten ----------
// Der Name folgt dem, was die Art von allen anderen unterscheidet. Den Zufall der Welt rührt er nicht an, und bei benannten Arten ändert er nichts.
const VORSATZ = [[G.GROESSE, 'Riesen', 'Zwerg'], [G.ZIER, 'Prunk', 'Schlicht'], [G.KOST, 'Wiesen', 'Kies'], [G.JAGD, 'Reiß', 'Sanft'], [G.SINN, 'Lausch', 'Maulwurfs'], [G.HIRN, 'Grübel', 'Dös'], [G.MUSKEL, 'Kraft', 'Schlender'], [G.SOZIAL, 'Plauder', 'Eigen']];
const FARBWORT = ['Rot', 'Kupfer', 'Gold', 'Moos', 'Grün', 'Türkis', 'Blau', 'Violett', 'Purpur', 'Rosen'];
const STAMM = [['wimperling', 'schwämmchen', 'tröpfling'], ['kugler', 'träubchen', 'perlling'], ['flosser', 'schupper', 'zappler'], ['lurch', 'watschler', 'molch'], ['traber', 'schnuffler', 'pelzling'], ['mensch', 'gänger', 'läufer']];
const BEINAME = ['Wander', 'Morgen', 'Ufer', 'Nebel', 'Stein', 'Sonnen', 'Wind', 'Abend'];
const kern = (sim, a) => Math.imul((sim.saat ^ (a.id * 0x9e3779b1)) >>> 0, 2654435761) >>> 7;
export function artname(sim, a) {
  const h = kern(sim, a), s = STAMM[Math.min(a.form, 5)], stamm = s[h % 3], da = new Set(sim.arten.filter((o) => o !== a).map((o) => o.name));
  const l = sim.arten.filter((o) => o !== a && !o.bis && !o.saurier), mi = (i) => (l.length ? l.reduce((q, o) => q + o.gene[i], 0) / l.length : a.gene[i]);
  const w = VORSATZ.map(([i, plus, minus]) => { const d = a.gene[i] - mi(i); return [Math.abs(d), d > 0 ? plus : minus]; }).filter(([d]) => d > 0.07).sort((x, y) => y[0] - x[0]).map(([, n]) => n);
  for (const v of [...(a.mutter ? [] : ['Ur']), ...w, FARBWORT[Math.floor(a.gene[G.FARBE] * 9.99)], ...BEINAME.map((_, i) => BEINAME[(i + h) % 8])]) if (!da.has(v + stamm)) { if (!a.name) a.vor = v; return v + stamm; }
  const v = BEINAME[h % 8]; if (!a.name) a.vor = v; return `${v}${stamm} ${a.id}`;
}
// Ändert sich der Körperbau, wächst der Name mit: Aus dem Lauschlurch wird der Lauschtraber
function wachse(sim, a, stufe) {
  a.stufe = stufe; const h = kern(sim, a), s = STAMM[Math.min(stufe, 5)];
  for (let i = 0; i < 3; i++) { const n = a.vor + s[(h + i) % 3]; if (!sim.arten.some((o) => o !== a && o.name === n)) { a.name = n; return; } }
}
const NEU = [(a, m) => `Eine neue Art löst sich von den ${m}: die ${a}.`, (a, m) => `Die ${a} paaren sich nicht mehr mit den ${m}. Man hat sich auseinandergelebt.`, (a, m) => `Aus den ${m} sind die ${a} geworden. Zumindest aus einigen.`];
const FORT = [(a) => `Die letzten ${a} sind gestorben. Diese Art kommt nicht wieder.`, (a) => `Die ${a} sind ausgestorben.`, (a) => `Niemand hat die ${a} verabschiedet. Es gibt sie nicht mehr.`];
export const mehrzahl = (n) => (/(ling|mensch|lurch|molch)$/.test(n) ? `${n}e${n.endsWith('mensch') ? 'n' : ''}` : n);
const dativ = (n) => { const m = mehrzahl(n); return m.endsWith('n') ? m : `${m}n`; };
// Die Chronik meldet nur Arten, die es zu etwas gebracht haben, und nie mehrere auf einmal
function kunde(sim) {
  if (sim.arten.length > 90) {
    const ahnen = new Set(sim.arten.map((a) => a.mutter)), l = sim.arten.filter((a) => a.bis && !a.saurier && !ahnen.has(a.id) && !sim.menschenArt.includes(a.id)).sort((a, b) => a.hoch - b.hoch || a.id - b.id).slice(0, sim.arten.length - 90);
    if (l.length) sim.arten = sim.arten.filter((a) => !l.includes(a));
  }
  if (sim.takt < (sim.artMeldung || 0) + (sim.voelker.length ? 1200 : 300)) return;
  for (const a of sim.arten) {
    if (a.saurier) continue; const m = a.mutter && sim.arten.find((q) => q.id === a.mutter);
    if (!a.kund && m && (m.bis || sim.takt - a.von > 1200)) a.kund = 1;      // alte Nachrichten sind keine mehr
    if (!a.kund && m && !a.bis && a.n >= 12) { a.kund = 1; sim.artMeldung = sim.takt; sim.schreibe(NEU[a.id % 3](mehrzahl(a.name), dativ(m.name)), 'art'); return; }
    if (a.kund !== 2 && a.bis && a.hoch >= 15) { a.kund = 2; if (sim.takt - a.bis > 400) continue; sim.artMeldung = sim.takt; sim.schreibe(FORT[a.id % 3](mehrzahl(a.name)), 'art'); return; }
  }
}
// Auch die Riesen gehören in den Stammbaum, Teil der Artenrechnung sind sie nicht
export function saurierArten(sim, ARTEN) {
  const n = {}; for (const w of sim.wesen) if (w.art && !w.tot) (n[w.art] ||= []).push(w);
  for (const a of sim.arten) if (a.saurier && !a.bis) { const l = n[a.saurier]; a.n = l ? l.length : 0; if (l) { a.hoch = Math.max(a.hoch, a.n); delete n[a.saurier]; } else a.bis = sim.takt; }
  for (const [art, l] of Object.entries(n)) { const alt = sim.arten.find((a) => a.saurier === art); if (alt) { alt.bis = 0; alt.n = l.length; continue; } neueArt(sim, l[0].gene, 3, sim.arten.some((a) => a.id === l[0].sippe) ? l[0].sippe : null, l.length, { saurier: art, name: ARTEN[art].name }); }
}
