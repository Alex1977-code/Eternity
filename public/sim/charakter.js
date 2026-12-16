// Charaktere: einzelne Menschen mit Wesen, Lebensziel, Beziehungen und Tagebuch, die eigene Entschlüsse fassen.
// Sie sind ganz normale Bewohner mit Gehirn. Dazu kommt ein Wille, der ihr Netz färbt und der die Welt um sie verändert.
// Mit Sprach-KI wählt das Modell den Entschluss, ohne sie entscheidet ihr Wesen.
import { klemme } from './zufall.js';
import { gross, zahlwort, stueck, menschen, beinameFall, beinameImText, besitz, waehle } from './grammatik.js';
import { merke } from './seele.js';
import { STAATEN, GESETZE, staat, wunschStaat, wechsle, besteGesetz, erlasse } from './politik.js';
import { liefere, vorratGrenze, hungerVon } from './nahrung.js';
import { uebernimmCharakter } from './persoenlichkeit.js';
import { TECHNIK, kann, neuesVolk, trittBei } from './volk.js';
import { baustelle, legeFeldAn } from './siedlung.js';
import { ARTEN, riese, selten } from './saurier.js';

import { aendere as verhaeltnis, werdePaar, koennten, spiegleChar, finde, brichAb } from './beziehungen.js';
export const ZUEGE = ['mut', 'guete', 'neugier', 'ehrgeiz', 'frohsinn', 'treue'];
export const ZUG_NAMEN = ['Mut', 'Güte', 'Neugier', 'Ehrgeiz', 'Humor', 'Gottvertrauen'];
const HOCH = ['mutig', 'gütig', 'neugierig', 'ehrgeizig', 'heiter', 'fromm'], TIEF = ['vorsichtig', 'hart', 'engstirnig', 'bescheiden', 'ernst', 'gottlos'];
const BEINAME = [['der Kühne', 'die Kühne'], ['der Gütige', 'die Gütige'], ['der Weise', 'die Weise'], ['der Große', 'die Große'], ['der Heitere', 'die Heitere'], ['der Fromme', 'die Fromme']];
const JAHR = 700;

// tat: die Tätigkeit, die zu dieser Rolle gehört. name je Epoche (Urzeit, bis Mittelalter, Industrie und Moderne, Raumfahrt): [er, sie]
export const ROLLEN = {
  fuehrung: { tat: 4, name: null },
  prophet: { tat: 3, name: [['Schamane', 'Schamanin'], ['Prophet', 'Prophetin'], ['Prediger', 'Predigerin'], ['Seelsorger', 'Seelsorgerin']] },
  denker: { tat: 2, name: [['Feuerhüter', 'Feuerhüterin'], ['Gelehrter', 'Gelehrte'], ['Erfinder', 'Erfinderin'], ['Forscher', 'Forscherin']] },
  krieger: { tat: 5, name: [['Jäger', 'Jägerin'], ['Feldherr', 'Feldherrin'], ['Offizier', 'Offizierin'], ['Wächter', 'Wächterin']] },
  baumeister: { tat: 1, name: [['Hüttenbauer', 'Hüttenbauerin'], ['Baumeister', 'Baumeisterin'], ['Ingenieur', 'Ingenieurin'], ['Architekt', 'Architektin']] },
  versorger: { tat: 0, name: [['Sammler', 'Sammlerin'], ['Kornmeister', 'Kornmeisterin'], ['Landwirt', 'Landwirtin'], ['Gärtner', 'Gärtnerin']] },
  heiler: { tat: 4, name: [['Kräuterkundiger', 'Kräuterkundige'], ['Heiler', 'Heilerin'], ['Arzt', 'Ärztin'], ['Arzt', 'Ärztin']] },
  rebell: { tat: 4, name: [['Querkopf', 'Querkopf'], ['Aufrührer', 'Aufrührerin'], ['Revolutionär', 'Revolutionärin'], ['Freidenker', 'Freidenkerin']] },
};
const FUEHRUNG = {
  haeuptling: ['Häuptling', 'Häuptling'], rat: ['Sprecher des Ältestenrats', 'Sprecherin des Ältestenrats'], monarchie: ['König', 'Königin'], gottesstaat: ['Hohepriester', 'Hohepriesterin'], republik: ['Konsul', 'Konsulin'], feudal: ['Fürst', 'Fürstin'],
  demokratie: ['Präsident', 'Präsidentin'], kommunismus: ['Generalsekretär', 'Generalsekretärin'], kapitalismus: ['Konzernchef', 'Konzernchefin'], militaer: ['General', 'Generalin'], technokratie: ['Chefplaner', 'Chefplanerin'], anarchie: ['Stimme der Straße', 'Stimme der Straße'],
};
const epoche = (v) => { const s = v.stufe || 0; return s < 1 ? 0 : s < 4 ? 1 : s < 6 ? 2 : 3; };
export const rollenName = (w, v) => { const c = w.char, g = c.frau ? 1 : 0; return c.rolle === 'fuehrung' ? (FUEHRUNG[v?.staat] || FUEHRUNG.haeuptling)[g] : ROLLEN[c.rolle].name[epoche(v || {})][g]; };
// Name mit Beinamen im richtigen Fall: voller(w) nominal, voller(w, 'akk') = Arivi den Gütigen, voller(w, 'dat') = Arivi dem Gütigen
export const voller = (w, fall = 'nom') => w.name + (w.char?.beiname ? ` ${beinameFall(w.char.beiname, fall)}` : '');
export const wesenText = (c) => { const l = ZUEGE.map((z, i) => [c.zug[z], i]).sort((a, b) => Math.abs(b[0] - 0.5) - Math.abs(a[0] - 0.5)).slice(0, 3); return l.map(([x, i]) => (x >= 0.5 ? HOCH : TIEF)[i]).join(', '); };
export const charaktere = (sim) => sim.wesen.filter((w) => w.char && !w.tot && w.volk >= 0);
const er = (c) => (c.frau ? 'sie' : 'er');
const leute = (sim, v) => sim.wesen.filter((w) => w.volk === v.id && !w.tot && w.koennen);

function notiere(sim, w, text) { const t = w.char.tagebuch; if (t.at(-1)?.text === text) return; t.push({ jahr: sim.jahr, text }); if (t.length > 12) t.splice(1, 1); }
function melde(sim, w, text, art = 'volk', pause = 220) {       // Nicht jeder Entschluss gehört in die Chronik
  notiere(sim, w, text.ich);
  if (sim.takt < (sim.charRuhe || 0) && !text.wichtig) return; sim.charRuhe = sim.takt + pause; sim.schreibe(text.alle, art);
}
function sage(sim, w, text, dauer = 70) { brichAb(sim, w); w.sagt = { text, bis: sim.takt + dauer }; }

// ---------- Berufung ----------
export function berufe(sim, w, v, rolle, erbe = null) {
  const r = sim.z, k = w.koennen, zug = {}, n = (x) => klemme(x + r.normal() * 0.2, 0.03, 0.97);
  zug.mut = n(0.35 + w.gene[2] * 0.1 + k[5] * 0.5 - w.angst * 0.3 + (rolle === 'krieger' ? 0.25 : 0)); zug.guete = n(0.42 + k[4] * 0.3 + (rolle === 'heiler' || rolle === 'versorger' ? 0.22 : rolle === 'krieger' ? -0.15 : 0));
  zug.neugier = n(0.35 + k[2] * 0.5 + (rolle === 'denker' ? 0.22 : 0)); zug.ehrgeiz = n(0.42 + (rolle === 'fuehrung' || rolle === 'rebell' ? 0.22 : 0)); zug.frohsinn = n(0.5); zug.treue = n(0.12 + w.glaube * 0.5 + (rolle === 'prophet' ? 0.25 : rolle === 'rebell' ? -0.2 : 0));
  if (erbe) for (const z of ZUEGE) zug[z] = klemme(zug[z] * 0.6 + erbe.zug[z] * 0.4);
  // Was jemand schon ist, zählt mehr als das Amt
  if (w.ich) ZUEGE.forEach((q, i) => { zug[q] = klemme(zug[q] * 0.4 + w.ich[i] / 100 * 0.6, 0.03, 0.97); });
  w.char = { rolle, frau: (w.id * 2654435761 >>> 0) % 2 === 1, zug, ziel: null, bez: {}, tagebuch: [], ruhm: 0, seit: sim.takt, denkt: sim.takt + 60 + r.ganz(240), worte: [], beiname: null, erbeVon: erbe?.wer || null };
  w.maxAlter = Math.max(w.maxAlter, 1150) * 1.35; w.glaube = klemme(w.glaube * 0.5 + zug.treue * 0.5);
  spiegleChar(w);
  notiere(sim, w, erbe ? `Ich trete an die Stelle von ${beinameImText(erbe.wer, 'dat')}.` : `Die ${v.name} sehen jetzt auf mich. Ich bin ${rollenName(w, v)}.`);
  neuesZiel(sim, w, v, erbe?.ziel);
  return w;
}
const PLATZ = (pop) => (pop < 6 ? 0 : pop < 18 ? 1 : pop < 34 ? 2 : pop < 60 ? 3 : pop < 95 ? 4 : 5);
function besetze(sim, v, alle) {
  const da = alle.filter((w) => w.char), soll = Math.min(PLATZ(v.pop), sim.ort === null ? 5 : 3), hat = (r) => da.some((w) => w.char.rolle === r); if (da.length >= soll && (!soll || hat('fuehrung'))) return;      // An die Spitze tritt immer jemand, auch wenn ein Prophet den einzigen Platz hat
  const frei = alle.filter((w) => !w.char && w.linie !== 1 && w.alter > 140 && w.alter < 800 && !w.krank); if (!frei.length) return;
  const beste = (f) => frei.reduce((a, b) => (f(b) > f(a) ? b : a));
  let rolle, w;
  if (!hat('fuehrung')) { rolle = 'fuehrung'; w = beste((o) => o.koennen[4] + o.talent[4] * 0.2 + o.alter * 0.0004 + (o.mutter === v.letzteFuehrung ? 0.5 : 0)); }
  else {
    // Wen das Volk gerade braucht, der tritt hervor
    const st = v.stufe || 0, not = { prophet: 0.5 + v.glaube * 0.5, denker: 0.55 + st * 0.05, krieger: v.imKrieg ? 1.3 : 0.3, baumeister: 0.45, versorger: v.hungersnot ? 1.4 : 0.4, heiler: alle.filter((o) => o.krank).length > 3 ? 1.5 : st > 2 ? 0.35 : 0.2, rebell: st > 0 ? Math.max(0, 0.62 - (v.rueckhalt ?? 0.6)) * 3 + (v.ungleich || 0) * 0.5 : 0 };
    rolle = Object.keys(not).filter((r) => !hat(r)).sort((a, b) => not[b] - not[a])[0]; if (!rolle) return; const t = ROLLEN[rolle].tat;
    w = beste((o) => o.koennen[t] + o.talent[t] * 0.25 + (rolle === 'prophet' ? o.glaube : rolle === 'rebell' ? 1 - o.glaube : 0) * 0.6);
  }
  const e = v.erbe?.[rolle]; berufe(sim, w, v, rolle, e && sim.takt - e.takt < 900 ? e : null); if (v.erbe) delete v.erbe[rolle];
  const n = rollenName(w, v), neu = !v.hatteRolle?.[rolle]; (v.hatteRolle ||= {})[rolle] = true;
  if (neu || rolle === 'fuehrung') sim.schreibe(`${w.name} tritt hervor: ${n} der ${v.name}, ${wesenText(w.char)}. ${w.char.ziel ? `Das Ziel: ${w.char.ziel.text}.` : ''}`, 'zeit');
}

// ---------- Lebensziele ----------
const gegner = (sim, v) => sim.voelker.filter((o) => o !== v && o.pop).sort((a, b) => (v.beziehung[a.id] ?? 0) - (v.beziehung[b.id] ?? 0))[0];
// lust: wie sehr dieses Wesen es will (0: geht nicht). mass: Fortschritt 0 bis 1. tat: was es dafür vor allem tut
export const ZIELE = {
  satt: { tat: 0, text: (s, w, v) => `Bei den ${v.name} soll niemand mehr hungern`, lust: (s, w, v, z) => z.guete * 0.6 + (v.hungersnot ? 0.9 : 0) + (w.char.rolle === 'versorger' ? 0.6 : 0), start: () => ({ gut: 0 }), mass: (s, w, v, g) => { g.gut = klemme(g.gut + (v.hungersnot ? -60 : v.nahrung > vorratGrenze(v) * 0.5 ? 10 : 0), 0, 900); return g.gut / 900; } },
  frieden: { tat: 4, text: (s, w, v) => `Frieden mit den ${gegner(s, v)?.name}`, lust: (s, w, v, z) => { const o = gegner(s, v); return o && (v.beziehung[o.id] ?? 0) < 0.05 ? z.guete * 0.9 + (v.imKrieg ? 0.5 : 0) - z.ehrgeiz * 0.3 : 0; }, start: (s, w, v) => ({ volk: gegner(s, v).id }), mass: (s, w, v, g) => (s.volk(g.volk) ? (v.krieg[g.volk] ? 0 : klemme(((v.beziehung[g.volk] ?? 0) + 0.6) / 1)) : 1) },
  sieg: { tat: 5, text: (s, w, v) => `Die ${gegner(s, v)?.name} sollen uns fürchten`, lust: (s, w, v, z) => { const o = gegner(s, v); return o ? z.ehrgeiz * 0.5 + z.mut * 0.5 - z.guete * 0.6 + (v.krieg[o.id] ? 0.5 : 0) + (w.char.rolle === 'krieger' ? 0.4 : 0) : 0; }, start: (s, w, v) => ({ volk: gegner(s, v).id, pop: gegner(s, v).pop }), mass: (s, w, v, g) => { const o = s.volk(g.volk); return o ? klemme((g.pop - o.pop) / (g.pop * 0.3 + 1)) : 1; } },
  haus: { tat: 1, text: (s, w, v) => `Eine Siedlung, die man vom Himmel aus sieht`, lust: (s, w, v, z) => z.ehrgeiz * 0.5 + z.neugier * 0.2 + (w.char.rolle === 'baumeister' ? 0.9 : 0), start: (s, w, v) => ({ von: v.haeuser.length, bis: v.haeuser.length + 8 }), mass: (s, w, v, g) => klemme((v.haeuser.filter((h) => h.bau >= 1).length - g.von) / (g.bis - g.von)) },
  wissen: { tat: 2, text: (s, w, v) => `Das Geheimnis lüften, Stichwort ${(TECHNIK[v.techniken] || ['', 'der letzte Grund aller Dinge'])[1]}`, lust: (s, w, v, z) => (TECHNIK[v.techniken] ? z.neugier + (w.char.rolle === 'denker' ? 0.7 : 0) : 0), start: (s, w, v) => ({ von: v.wissen, bis: TECHNIK[v.techniken][0] }), mass: (s, w, v, g) => klemme((v.wissen - g.von) / Math.max(1, g.bis - g.von)) },
  glaube: { tat: 3, text: () => 'Alle sollen die Große Stimme hören', lust: (s, w, v, z) => (v.glaube < 0.8 ? z.treue * 1.1 - 0.2 + (w.char.rolle === 'prophet' ? 0.7 : 0) : 0), start: (s, w, v) => ({ von: v.glaube }), mass: (s, w, v, g) => klemme((v.glaube - g.von) / Math.max(0.08, 0.88 - g.von)) },
  freiheit: { tat: 2, text: () => 'Die Menschen sollen ohne Gott auskommen', lust: (s, w, v, z) => ((v.stufe || 0) >= 1 && v.glaube > 0.25 ? (1 - z.treue) * 1.2 - 0.3 : 0), start: (s, w, v) => ({ von: v.glaube }), mass: (s, w, v, g) => klemme((g.von - v.glaube) / Math.max(0.08, g.von - 0.2)) },
  macht: { tat: 4, text: (s, w, v) => `Selbst an der Spitze der ${v.name} stehen`, lust: (s, w, v, z) => (w.char.rolle === 'fuehrung' ? 0 : z.ehrgeiz * 1.1 - 0.15 + (w.char.rolle === 'rebell' ? 0.3 : 0)), start: () => ({}), mass: (s, w, v) => (w.char.rolle === 'fuehrung' ? 1 : klemme(w.char.ruhm / 10 + 0.5 - (v.rueckhalt ?? 0.6) * 0.5, 0, 0.95)) },
  ordnung: { tat: 4, text: (s, w, v) => `Eine neue Ordnung: ${STAATEN[wunschStaat(w, v)]?.name}`, lust: (s, w, v, z) => ((v.stufe || 0) >= 1 && wunschStaat(w, v) !== v.staat ? 0.3 + (w.char.rolle === 'rebell' ? 1 : 0) + (v.ungleich || 0) * 0.5 : 0), start: (s, w, v) => ({ staat: wunschStaat(w, v) }), mass: (s, w, v, g) => (v.staat === g.staat ? 1 : klemme(0.9 - (v.rueckhalt ?? 0.6))) },
  liebe: { tat: 4, text: (s, w) => `Das Herz von ${finde(s, w.char.schwarm)?.name || 'jemandem'} gewinnen`, lust: (s, w, v, z) => (w.char.liebe || !w.char.schwarm || !finde(s, w.char.schwarm) ? 0 : 0.5 + z.frohsinn * 0.5), start: (s, w) => ({ wen: w.char.schwarm }), mass: (s, w, v, g) => (w.char.liebe === g.wen ? 1 : klemme((w.char.bez[g.wen] || 0) * 0.9, 0, 0.95)) },
};
function neuesZiel(sim, w, v, erbe = null, vorgabe = null) {
  const c = w.char, alt = c.ziel?.art; let art = vorgabe;
  if (!art && erbe && ZIELE[erbe] && ZIELE[erbe].lust(sim, w, v, c.zug) > 0.25) art = erbe;
  if (!art) { let b = 0.05; for (const k in ZIELE) { const l = ZIELE[k].lust(sim, w, v, c.zug); if (l <= 0) continue; const x = l * (k === alt ? 0.4 : 1) + sim.z.zahl() * 0.35; if (x > b) { b = x; art = k; } } }
  if (!art) { c.ziel = null; return; }
  c.ziel = { art, text: ZIELE[art].text(sim, w, v), seit: sim.takt, stand: 0, ...ZIELE[art].start(sim, w, v) };
  notiere(sim, w, `Mein Ziel: ${c.ziel.text}.`);
}
function verfolge(sim, w, v) {
  const c = w.char, g = c.ziel; if (!g) { if (sim.z.chance(0.02)) neuesZiel(sim, w, v); return; }
  if (g.text.startsWith('Das Geheimnis lüften: ')) g.text = g.text.replace('Das Geheimnis lüften: ', 'Das Geheimnis lüften, Stichwort ');      // alte Stände trugen zwei Doppelpunkte
  if ((g.art === 'frieden' || g.art === 'sieg') && !sim.volk(g.volk)) g.stand = 1; else g.stand = ZIELE[g.art].mass(sim, w, v, g);
  if (g.stand >= 1) {
    c.ruhm += 2; w.glaube = klemme(w.glaube + (c.zug.treue - 0.5) * 0.1); v.stimmung = klemme(v.stimmung + 0.05);
    const i = ZUEGE.map((z, k) => [c.zug[z], k]).sort((a, b) => b[0] - a[0])[0][1], neu = !c.beiname && c.ruhm >= 4; if (neu) c.beiname = BEINAME[i][c.frau ? 1 : 0];
    melde(sim, w, { ich: `Geschafft: ${g.text}.`, alle: `${neu ? w.name : voller(w)}, ${rollenName(w, v)} der ${v.name}, erreicht das große Ziel: ${g.text}.${neu ? ` Man nennt ${c.frau ? 'sie' : 'ihn'} nun ${beinameFall(c.beiname, 'akk')}.` : ''}` }, 'segen');
    sage(sim, w, w.glaube > 0.5 ? 'Geschafft! Danke, da oben!' : 'Geschafft! Und zwar ganz ohne Hilfe.'); neuesZiel(sim, w, v);
  } else if (sim.takt - g.seit > 2 * JAHR && g.stand < 0.5) { c.zug.ehrgeiz = klemme(c.zug.ehrgeiz - 0.05); notiere(sim, w, `Ich gebe es auf: ${g.text}.`); neuesZiel(sim, w, v); }
}

// ---------- Der Wille färbt das Netz ----------
// Zieht die Entscheidung in Richtung Ziel und Wesen. Das Netz bestimmt weiter mit, deshalb bleiben Charaktere überraschend.
export function willenskraft(w, v, zug) {
  const c = w.char; if (!c) return; const z = c.zug, t = c.ziel ? ZIELE[c.ziel.art].tat : -1;
  if (t >= 0) zug[t] += 1.3; zug[ROLLEN[c.rolle].tat] += 0.5;
  zug[3] += (z.treue - 0.5) * 1.2; zug[2] += (z.neugier - 0.5) * 1.2; zug[5] += (z.mut - 0.5) * (v.imKrieg ? 1.6 : 0.6); zug[4] += (z.guete - 0.5) * 0.8;
}

// ---------- Entschlüsse ----------
const reicher = (sim, v) => sim.voelker.filter((o) => o !== v && o.pop && o.nahrung / o.pop > Math.max(0.5, v.nahrung / v.pop * 1.4)).sort((a, b) => b.nahrung / b.pop - a.nahrung / a.pop)[0];
const wild = (sim, v) => sim.wesen.find((o) => o.volk < 0 && !o.tot && o.zahm === undefined && o.form >= 2 && Math.hypot(o.x - v.x, o.z - v.z) < 40);
const umkreis = (sim, w, r, fn) => { let n = 0; for (const o of sim.wesen) if (o !== w && !o.tot && o.koennen && (o.x - w.x) ** 2 + (o.z - w.z) ** 2 < r * r) { fn(o); n++; } return n; };
const andere = (sim, w, f) => charaktere(sim).filter((o) => o !== w).sort((a, b) => f(b) - f(a))[0];
// Die Beziehungen stehen in w.bez (beziehungen.js), char.bez ist ihr Spiegel für Ziele und Entschlüsse
function aendere(sim, a, b, d) { verhaeltnis(sim, a, b, d * 100); spiegleChar(a); spiegleChar(b); }
const nehmeFuehrung = (sim, w, v) => { const alt = leute(sim, v).find((o) => o.char?.rolle === 'fuehrung' && o !== w); if (alt) { alt.char.rolle = 'rebell'; alt.char.zug.ehrgeiz = klemme(alt.char.zug.ehrgeiz + 0.1); aendere(sim, w, alt, -0.6); notiere(sim, alt, `${w.name} hat mich gestürzt. Das vergesse ich nicht.`); if (alt.char.ziel) neuesZiel(sim, alt, v); } w.char.rolle = 'fuehrung'; v.rueckhalt = klemme(0.55 + w.char.zug.guete * 0.3); return alt; };

// was: so wird die Möglichkeit der Sprach-KI erklärt. lust: Neigung ohne Sprach-KI, 0 = gerade nicht möglich. tue: verändert die Welt und liefert den Text
export const ENTSCHLUESSE = {
  speisen: { not: true, was: 'Die Vorräte gerecht verteilen und selbst auf Nahrungssuche gehen', lust: (s, w, v, z) => (v.nahrung < v.pop * 0.7 ? 0.3 + z.guete * 1.2 + (v.hungersnot ? 0.6 : 0) : 0), tue: (s, w, v) => { const m = 2 + v.pop * 0.08; liefere(v, 'sammeln', m); v.ungleich = klemme((v.ungleich || 0) - 0.06); v.stimmung = klemme(v.stimmung + 0.05); return [`Ich habe geteilt, was da war, und neues Essen geholt.`, `${voller(w)} teilt die letzten Vorräte der ${v.name} gerecht auf und führt alle zur Nahrungssuche.`, 'segen', 'Erst die Kinder! Dann die Alten! Dann ich. Na gut, ich zuletzt.']; } },
  horten: { not: true, was: 'Vorräte für sich und die eigenen Freunde beiseiteschaffen', lust: (s, w, v, z) => (v.nahrung < v.pop * 0.9 && v.nahrung > 1 ? Math.max(0, z.ehrgeiz * 0.8 - z.guete * 1.1) : 0), tue: (s, w, v) => { v.nahrung *= 0.85; w.e = 1; v.ungleich = klemme((v.ungleich || 0) + 0.08); v.rueckhalt = klemme((v.rueckhalt ?? 0.6) - 0.08); w.char.ruhm -= 1; return ['Ich habe mir etwas zurückgelegt. Man weiß ja nie.', `${voller(w)} schafft heimlich Vorräte der ${v.name} beiseite, während andere hungern.`, 'zorn', 'Welche Vorräte? Ich sehe keine Vorräte.']; } },
  rauben: { not: true, was: 'Nachts die Speicher des Nachbarvolks plündern', lust: (s, w, v, z) => { const o = reicher(s, v); return o && hungerVon(w, v) > 0.35 ? Math.max(0, z.mut * 0.6 + z.ehrgeiz * 0.5 - z.guete * 0.8) : 0; }, tue: (s, w, v) => { const o = reicher(s, v), m = Math.min(o.nahrung * 0.3, 4 + v.pop * 0.25); o.nahrung -= m; v.nahrung += m; v.beziehung[o.id] = o.beziehung[v.id] = klemme((v.beziehung[o.id] ?? 0) - 0.3, -1, 1); return [`Wir haben den ${o.name} die Vorräte genommen. Meine Kinder haben heute gegessen. Fragt mich nicht, ob ich schlafen kann.`, `Aus Hunger plündert ${voller(w)} mit den ${v.name} die Speicher der ${o.name}.`, 'zorn', 'Leise! Und wer niest, trägt den schweren Sack!', true]; } },
  tauschen: { not: true, was: 'Beim Nachbarvolk Werkzeug und Wissen gegen Essen tauschen', lust: (s, w, v, z) => { const o = reicher(s, v); return o && (v.beziehung[o.id] ?? 0) > -0.3 && !v.krieg[o.id] && hungerVon(w, v) > 0.25 ? 0.2 + z.guete * 0.4 + z.neugier * 0.4 : 0; }, tue: (s, w, v) => { const o = reicher(s, v), m = Math.min(o.nahrung * 0.22, 3 + v.pop * 0.18); o.nahrung -= m; v.nahrung += m; o.wissen += Math.max(1, (v.wissen - o.wissen) * 0.04); v.beziehung[o.id] = o.beziehung[v.id] = klemme((v.beziehung[o.id] ?? 0) + 0.12, -1, 1); return [`Die ${o.name} wollten drei Messer für einen Korb Brot. Wir haben uns auf zwei und ein Lied geeinigt.`, `${voller(w)} tauscht bei den ${o.name} Werkzeug gegen Essen.`, 'segen', 'Ein gutes Messer! Fast neu! Schneidet sogar Brot, wenn man welches hätte.']; } },
  jagen: { not: true, was: 'Eine große Jagd anführen', lust: (s, w, v, z) => (hungerVon(w, v) > 0.25 && wild(s, v) ? z.mut * 0.8 + w.koennen[5] * 0.5 : 0), tue: (s, w, v) => { const t = wild(s, v), A = t.art; let m = 0, n = 0; for (const o of s.wesen) if (o.volk < 0 && !o.tot && o.zahm === undefined && o.form >= 2 && n < 5 && !selten(s, o) && Math.hypot(o.x - v.x, o.z - v.z) < 40 && (!riese(o.art) || (v.stufe || 0) > 0 || s.z.chance(0.3))) { liefere(v, o.form === 2 || o.art && ARTEN[o.art].wasser ? 'fisch' : 'jagd', riese(o.art) ? 14 : o.art ? 3 : 2.2); m++; n++; s.stirb(o, 'gejagt'); } return [`Große Jagd, ${stueck(m, 'Tier', 'Tiere', 's')}. Ich war ganz vorn. Beim Essen auch.`, `Der Hunger treibt die ${v.name} auf die Jagd. ${voller(w)} geht voran${riese(A) ? `, sogar auf ${A === 'wal' ? 'Wale' : 'Dinosaurier'}` : ''}.`, 'volk', 'Wer zuletzt kommt, isst den Schwanz!']; } },
  saeen: { not: true, was: 'Ein neues Feld anlegen, damit nie wieder gehungert wird', lust: (s, w, v, z) => (kann(v, 'Ackerbau') && hungerVon(w, v) > 0.2 && v.haeuser.filter((h) => h.typ === 'feld').length < 12 + v.orte.length * 2 ? 0.2 + z.neugier * 0.5 + w.koennen[0] * 0.5 + w.koennen[1] * 0.2 : 0), tue: (s, w, v) => { if (!legeFeldAn(s, v, w)) return null; return ['Ich habe ein Feld angelegt. Essen kann man es erst nach der Ernte. Das habe ich den Leuten dreimal erklärt.', `${voller(w)} lässt die ${v.name} ein neues Feld anlegen, damit niemand mehr hungert.`, 'volk', 'Nein, die Samen isst man nicht. Nein. Spuck das aus.']; } },
  auswandern: { not: true, was: 'Mit einem Teil des Volkes fortziehen und anderswo neu anfangen', lust: (s, w, v, z) => (hungerVon(w, v) > 0.5 && v.pop > 18 && s.voelker.length < 5 ? z.mut * 0.6 + z.ehrgeiz * 0.5 - 0.25 : 0), tue: (s, w, v) => {
    const a = s.z.bereich(0, 6.283), o = neuesVolk(s, klemme(v.x + Math.cos(a) * 34, -56, 56), klemme(v.z + Math.sin(a) * 34, -56, 56)); if (!o) return null; const mit = leute(s, v).filter((p) => p !== w && !p.char).sort((p, q) => Math.hypot(p.x - w.x, p.z - w.z) - Math.hypot(q.x - w.x, q.z - w.z)).slice(0, Math.round(v.pop * 0.28));
    for (const p of [w, ...mit]) { trittBei(s, p, o); merke(s, p, `Der Hunger trieb uns fort von den ${v.name}.`, 0.9); } o.wissen = v.wissen; o.techniken = v.techniken; o.stufe = v.stufe; o.glaube = v.glaube; o.staat = v.staat; o.rueckhalt = 0.8; o.ungleich = (v.ungleich ?? 0.15) * 0.5; o.nahrung = v.nahrung * 0.3 + 8; v.nahrung *= 0.7; o.beziehung[v.id] = v.beziehung[o.id] = 0.2; w.char.rolle = 'fuehrung'; return [`Wir sind gegangen. Hinter uns der Hunger, vor uns auch, aber mit Aussicht.`, `Der Hunger zerreißt die ${v.name}: ${voller(w)} zieht ${mit.length ? `mit ${menschen(mit.length, 'dat')}` : 'allein'} fort und gründet das Volk der ${o.name}.`, 'zeit', 'Packt nur das Nötigste! Nein, nicht den Schrank!', true]; } },
  gesetz: { was: 'Als Oberhaupt ein neues Gesetz erlassen', lust: (s, w, v, z) => { if (w.char.rolle !== 'fuehrung' || s.takt < (v.gesetzAb || 0)) return 0; const g = besteGesetz(s, v, z, hungerVon(w, v)); return g && g[1] > 0.3 ? 0.35 + g[1] * 0.7 : 0; }, tue: (s, w, v) => { const g = besteGesetz(s, v, w.char.zug, hungerVon(w, v))[0]; erlasse(s, v, g); v.gesetzAb = s.takt + 700; const n = GESETZE[g].name; return [`Neues Gesetz: ${n}. Ich habe es selbst geschrieben. Ohne einen einzigen Rechtschreibfehler.`, waehle(GESETZ_SATZ, s.saat, w.id, s.takt).replace(/\{(\w+)\}/g, (m, k) => ({ W: voller(w), Wd: voller(w, 'dat'), R: rollenName(w, v), V: v.name, G: n })[k] ?? m), 'zeit', g === 'rationierung' ? 'Jeder bekommt gleich viel. Ja, auch ich. Leider.' : `Ab sofort gilt: ${n}. Fragen? Nein? Gut.`, true]; } },
  frieden: { was: 'Als Bote zu den Gegnern gehen und Frieden anbieten', lust: (s, w, v, z) => { const o = gegner(s, v); return o && (v.beziehung[o.id] ?? 0) < -0.1 ? z.guete * 1.1 + z.mut * 0.2 - z.ehrgeiz * 0.3 : 0; }, tue: (s, w, v) => { const o = gegner(s, v), b = klemme((v.beziehung[o.id] ?? 0) + 0.22 + w.koennen[4] * 0.3, -1, 1); v.beziehung[o.id] = o.beziehung[v.id] = b; return [`Ich war bei den ${o.name}. Sie sind wie wir, nur mit anderen Hüten.`, `${voller(w)} geht unbewaffnet zu den ${o.name} und spricht von Frieden.`, 'segen', `Wir könnten uns auch einfach vertragen. Nur so eine Idee.`]; } },
  hetzen: { satt: true, was: 'Gegen das Nachbarvolk aufwiegeln', lust: (s, w, v, z) => { const o = gegner(s, v); return o && !v.krieg[o.id] ? Math.max(0, z.ehrgeiz * 0.7 + z.mut * 0.4 - z.guete * 1.1) : 0; }, tue: (s, w, v) => { const o = gegner(s, v); v.beziehung[o.id] = o.beziehung[v.id] = klemme((v.beziehung[o.id] ?? 0) - 0.28, -1, 1); return [`Ich habe den Leuten gesagt, was die ${o.name} wirklich sind.`, `${voller(w)} hält eine flammende Rede gegen die ${o.name}.`, 'zorn', `Die ${o.name} gucken schon wieder so!`]; } },
  predigen: { satt: true, was: 'Den Menschen von Gott erzählen', lust: (s, w, v, z) => (w.glaube > 0.45 ? z.treue * 0.9 - v.glaube * 0.3 + (w.char.rolle === 'prophet' ? 0.3 : 0) : 0), tue: (s, w, v) => { const n = umkreis(s, w, 12, (o) => { o.glaube = klemme(o.glaube + 0.12); }); return [n > 2 ? `Ich habe gepredigt. ${n} haben zugehört, zwei davon wach.` : 'Ich habe gepredigt. Einer Ziege. Sie wirkte nachdenklich.', `${voller(w)} predigt den ${v.name} von der Großen Stimme.`, 'segen', 'Hört ihr es? Nein? Dann seid doch mal leise!']; } },
  zweifeln: { satt: true, was: 'Öffentlich bezweifeln, dass es Gott gibt', lust: (s, w, v, z) => ((v.stufe || 0) >= 1 && w.glaube < 0.45 ? (1 - z.treue) * 0.8 + z.neugier * 0.2 : 0), tue: (s, w, v) => { umkreis(s, w, 12, (o) => { o.glaube = klemme(o.glaube - 0.1); }); v.wissen += 1 + v.wissen * 0.002; return ['Ich habe laut gefragt, ob da oben überhaupt jemand ist. Es blieb still. Fast schade.', `${voller(w)} fragt die ${v.name} offen, ob es Gott überhaupt gibt.`, 'zorn', 'Wenn du da oben bist: Räusper dich mal.']; } },
  erfinden: { satt: true, was: 'Tag und Nacht an einer Erfindung arbeiten', lust: (s, w, v, z) => (TECHNIK[v.techniken] ? z.neugier * 0.9 + w.koennen[2] * 0.3 - (v.hungersnot ? 0.5 : 0) : 0), tue: (s, w, v) => { v.wissen += 2 + v.wissen * 0.008 * (0.5 + w.koennen[2]); w.koennen[2] = klemme(w.koennen[2] + 0.05); const t = TECHNIK[v.techniken]; return [s.z.wahl([`${t[1]}: Ich bin ein Stück weiter. Meine Augenbrauen wachsen nach.`, `${t[1]}: Heute hat es fast geklappt. Das Dach hatten wir ohnehin satt.`, `${t[1]}: Ich habe hundert Wege gefunden, wie es nicht geht.`]), `${voller(w)} kommt einer Entdeckung näher: ${t[1]}.`, 'technik', 'Nicht anfassen! Das ist entweder genial oder heiß.']; } },
  bauen: { satt: true, was: 'Alle zum Bauen zusammenrufen', lust: (s, w, v, z) => (baustelle(v, w) ? 0.25 + z.ehrgeiz * 0.4 + w.koennen[1] * 0.6 : 0), tue: (s, w, v) => { const b = baustelle(v, w); b.bau = Math.max(b.bau, 0.97); v.stimmung = klemme(v.stimmung + 0.02); s.gebaeudeVersion++; return ['Wir haben gebaut, bis die Sterne kamen. Es steht. Es wackelt, aber es steht.', `${voller(w)} ruft die ${v.name} zusammen, und in einer Nacht wächst ein Haus.`, 'volk', 'Anpacken! Nein, nicht mich!']; } },
  machtkampf: { was: 'Nach der Macht greifen', lust: (s, w, v, z) => (w.char.rolle !== 'fuehrung' && (v.rueckhalt ?? 0.6) < 0.62 && v.pop > 12 ? z.ehrgeiz * 1.1 + z.mut * 0.4 + (w.char.rolle === 'rebell' ? 0.35 : 0) + (w.char.ziel?.art === 'macht' ? 0.3 : 0) - (v.rueckhalt ?? 0.6) : 0), tue: (s, w, v) => {
    const wunsch = wunschStaat(w, v), chance = klemme(0.75 - (v.rueckhalt ?? 0.6) * 0.8 + w.char.ruhm * 0.04); if (!s.z.chance(chance)) { w.char.ruhm -= 1; w.angst = klemme(w.angst + 0.4); v.rueckhalt = klemme((v.rueckhalt ?? 0.6) + 0.06); return ['Es ist schiefgegangen. Ich sage, ich war gar nicht dabei.', `${voller(w)} greift nach der Macht bei den ${v.name} und scheitert.`, 'zorn', 'Das war ein Missverständnis. Ich wollte nur den Stuhl geraderücken.']; }
    const wut = (v.rueckhalt ?? 0.6) < 0.4, alt = nehmeFuehrung(s, w, v); if (wut && wunsch !== v.staat && (v.stufe || 0) >= 1) wechsle(s, v, wunsch, 'revolution'); w.char.ruhm += 2; return [`Ich führe jetzt die ${v.name}.${alt ? ` ${alt.name} hat sehr laut geschwiegen.` : ''}`, `${voller(w)} übernimmt die Führung der ${v.name}${alt ? ` und verdrängt ${voller(alt, 'akk')}` : ''}.`, 'zeit', 'Ab heute wird alles besser! Wer macht mit? Das war keine Frage.', true]; } },
  heilen: { was: 'Die Kranken pflegen', lust: (s, w, v, z) => (leute(s, v).some((o) => o.krank) ? z.guete * 1.1 + (w.char.rolle === 'heiler' ? 0.6 : 0) : 0), tue: (s, w, v) => { let n = 0; for (const o of leute(s, v)) if (o.krank && n < 6) { o.krank = 0; n++; merke(s, o, `${w.name} hat mich gesund gepflegt.`, 0.7); } return [`${n === 1 ? 'Ein Mensch ist' : `${gross(zahlwort(n))} Menschen sind`} wieder auf den Beinen. Der Tee war schrecklich, aber er wirkt.`, `${voller(w)} pflegt die Kranken der ${v.name} gesund.`, 'segen', 'Mund auf. Ja, das schmeckt so. Ja, das muss so.']; } },
  umwerben: { satt: true, was: 'Jemandem die Liebe gestehen', lust: (s, w, v, z) => { const o = finde(s, w.char.schwarm); return o?.char && !(w.liebe > 0) && !(o.liebe > 0) && koennten(s, w, o) ? 0.3 + z.frohsinn * 0.4 + z.mut * 0.3 + (w.char.bez[o.id] || 0) * 0.4 : 0; }, tue: (s, w, v) => { const o = finde(s, w.char.schwarm); aendere(s, w, o, 0.2); if ((w.char.bez[o.id] || 0) < 0.45) return [`Ich habe ${o.name} ein Lied gesungen. ${o.name} hat höflich gehustet.`, `${voller(w)} gesteht ${voller(o, 'dat')} die Liebe. Die Antwort lautet: vielleicht.`, 'volk', `${o.name}, deine Augen sind wie … wie zwei Augen!`]; werdePaar(s, w, o); spiegleChar(w); spiegleChar(o); v.stimmung = klemme(v.stimmung + 0.04); notiere(s, o, `${w.name} und ich gehören zusammen.`); const p = s.volk(o.volk); if (p && p !== v) { v.beziehung[p.id] = p.beziehung[v.id] = klemme((v.beziehung[p.id] ?? 0) + 0.3, -1, 1); } return [`${o.name} hat Ja gesagt! Ich habe vor Schreck nochmal gefragt.`, `${voller(w)} und ${voller(o)} werden ein Paar.${p && p !== v ? ` Das bringt auch die ${v.name} und die ${p.name} einander näher.` : ''}`, 'segen', 'Ja! Sie hören richtig! Ja!', true]; } },
  streiten: { satt: true, was: 'Einen Rivalen öffentlich herausfordern', lust: (s, w, v, z) => { const o = andere(s, w, (q) => -(w.char.bez[q.id] || 0)); return o && (w.char.bez[o.id] || 0) < -0.3 ? z.mut * 0.6 + z.ehrgeiz * 0.4 - z.guete * 0.5 : 0; }, tue: (s, w, v) => { const o = andere(s, w, (q) => -(w.char.bez[q.id] || 0)), ich = w.char.zug.mut + w.koennen[5] * 0.5 + s.z.zahl(), du = o.char.zug.mut + o.koennen[5] * 0.5 + s.z.zahl(), sieg = ich > du; aendere(s, w, o, -0.15); (sieg ? w : o).char.ruhm += 1; (sieg ? o : w).char.ruhm -= 1; notiere(s, o, sieg ? `${w.name} hat mich vor allen blamiert.` : `${w.name} wollte Streit. Den hat ${er(w.char)} bekommen.`); return [sieg ? `Ich habe ${o.name} die Meinung gesagt. Alle haben geklatscht.` : `Streit mit ${o.name}. Ich hatte recht, aber ${o.name} war lauter.`, `${voller(w)} fordert ${voller(o, 'akk')} heraus und ${sieg ? 'gewinnt' : 'zieht den Kürzeren'}.`, 'zorn', `${o.name}! Komm raus! Oder morgen, wenn es dir besser passt!`]; } },
  versoehnen: { satt: true, was: 'Sich mit einem Rivalen versöhnen', lust: (s, w, v, z) => { const o = andere(s, w, (q) => -(w.char.bez[q.id] || 0)); return o && (w.char.bez[o.id] || 0) < -0.25 ? z.guete * 0.7 + z.frohsinn * 0.3 - 0.1 : 0; }, tue: (s, w, v) => { const o = andere(s, w, (q) => -(w.char.bez[q.id] || 0)); aendere(s, w, o, 0.45); notiere(s, o, `${w.name} hat mir die Hand gereicht. Sie war klebrig, aber ich habe sie genommen.`); return [`Ich habe mich mit ${o.name} vertragen. Keiner wusste mehr, worum es ging.`, `${voller(w)} reicht ${voller(o, 'dat')} die Hand.`, 'segen', `${o.name}, es tut mir leid. Also, dass du so bist. Nein, warte.`]; } },
  lehren: { satt: true, was: 'Einen jungen Menschen in die Lehre nehmen', lust: (s, w, v, z) => (!finde(s, w.char.schueler) && w.alter > 450 ? z.guete * 0.5 + z.neugier * 0.3 + 0.1 : 0), tue: (s, w, v) => { const t = ROLLEN[w.char.rolle].tat, j = leute(s, v).filter((o) => !o.char && o.linie !== 1 && o.alter < 420 && o.alter > 40).sort((a, b) => b.talent[t] - a.talent[t])[0]; if (!j) return null; w.char.schueler = j.id; j.koennen[t] = klemme(j.koennen[t] + 0.3); merke(s, j, `${w.name} hat mich unterrichtet.`, 0.8); return [s.z.wahl([`${j.name} lernt jetzt bei mir. Begabt! Hört nur nie zu.`, `Ich bilde ${j.name} aus. Bald weiß ${j.name} alles, was ich weiß. Also nächste Woche.`]), `${voller(w)} nimmt ${j.name} in die Lehre.`, 'volk', 'Schau genau zu. Nein, hierher. Das da ist ein Vogel.']; } },
  beten: { was: 'Gott selbst um Hilfe oder ein Zeichen bitten', lust: (s, w, v, z) => (w.glaube > 0.4 && s.gebete.length < 2 && !s.gebete.some((g) => g.wesen === w.id) ? z.treue * 0.6 + (v.hungersnot || v.imKrieg ? 0.4 : 0) : 0), tue: (s, w, v) => {
    const wunsch = v.hungersnot || v.nahrung < v.pop * 0.4 ? 'manna' : leute(s, v).filter((o) => o.krank).length > 2 ? 'heilung' : v.imKrieg && w.char.zug.guete > 0.4 ? 'frieden' : w.char.ziel?.art === 'wissen' ? 'funke' : null, name = voller(w);
    const text = { manna: 'Ich bitte nicht für mich. Gib den Kindern zu essen.', heilung: 'Sie sterben mir unter den Händen. Hilf mir.', frieden: 'Ich habe alles versucht. Beende du diesen Krieg.', funke: 'Ich bin so nah dran. Nur ein kleiner Hinweis.' }[wunsch] || (w.char.ziel ? `Ich habe ein Ziel: ${w.char.ziel.text}. Schaust du mir dabei zu?` : 'Ich wollte nur mal fragen, wie es dir geht.');
    s.gebete.push({ id: s.naechsteId++, volk: v.id, wesen: w.id, name, volkName: v.name, wunsch, text, frist: 900, char: true }); w.tat = -1; return ['Ich habe mit der Großen Stimme gesprochen. Jetzt heißt es warten.', `${name} steigt auf einen Hügel und spricht mit dir.`, 'segen', 'Hallo? Hier unten! Der mit dem Anliegen!']; } },
};
export function moeglichkeiten(sim, w) {
  const v = sim.volk(w.volk); if (!v || !w.char) return []; const l = [], h = hungerVon(w, v);
  for (const [k, e] of Object.entries(ENTSCHLUESSE)) { const lust = e.lust(sim, w, v, w.char.zug); if (lust > 0.05) l.push([k, (e.not ? lust + h * 0.7 : lust * (e.satt ? 1 - 0.85 * h : 1 - 0.3 * h)) * (w.char.zuletzt === k ? 0.35 : 1)]); }      // Mit leerem Bauch zählt fast nur noch das Essen
  return l.sort((a, b) => b[1] - a[1]);
}
// Führt einen Entschluss aus. Worte der Sprach-KI ersetzen die festen Sätze.
export function entschliesse(sim, w, art, ki = null) {
  const v = sim.volk(w.volk); if (!v || w.tot || !w.char || !ENTSCHLUESSE[art] || ENTSCHLUESSE[art].lust(sim, w, v, w.char.zug) <= 0) return false;
  const e = ENTSCHLUESSE[art].tue(sim, w, v); if (!e) return false; const c = w.char; c.zuletzt = art; c.ruhm += 0.5; c.denkt = sim.takt + 260 + sim.z.ganz(320);
  melde(sim, w, { ich: ki?.gedanke || e[0], alle: e[1], wichtig: !!e[4] }, e[2]); sage(sim, w, ki?.rede || e[3], ki?.rede ? 130 : 70); if (ki) c.ki = (c.ki || 0) + 1;
  sim.signal('entschluss', w.x, w.z, { art, id: w.id }); return true;
}

// ---------- Alle 10 Takte je Volk ----------
export function lebeCharaktere(sim, v) {
  const alle = leute(sim, v); if (!alle.length) return; if (sim.takt % 480 === 0) for (const w of alle) if (w.char) uebernimmCharakter(w);      // Kinder erben, was aus ihren Eltern geworden ist
  if (sim.takt % 40 === 0) besetze(sim, v, alle);
  const da = alle.filter((w) => w.char), ruhig = !v.andacht && !sim.effekte.some((e) => e.typ === 'meteor');
  if ((v.staat === 'demokratie' || v.staat === 'republik') && sim.takt >= (v.naechsteWahl ?? sim.takt + 1) && !v.imKrieg) wahl(sim, v, alle, da); v.naechsteWahl ??= sim.takt + 400;
  const chefs = da.filter((w) => w.char.rolle === 'fuehrung').sort((a, b) => b.char.ruhm - a.char.ruhm); for (const w of chefs.slice(1)) w.char.rolle = 'rebell';
  for (const w of da) {
    spiegleChar(w); const c = w.char, z = c.zug; c.hunger = hungerVon(w, v); if (c.hunger > 0.55) c.denkt = Math.min(c.denkt, sim.takt + 90);      // Hunger drängt
    if (w.sagt && sim.takt > w.sagt.bis) w.sagt = null;
    verfolge(sim, w, v);
    // Dauernde Wirkung auf das Volk
    if (c.rolle === 'fuehrung') { v.rueckhalt = klemme((v.rueckhalt ?? 0.6) + (z.guete - 0.45) * 0.0016); v.stimmung = klemme(v.stimmung + (z.frohsinn - 0.5) * 0.0008); }
    else if (c.rolle === 'denker') v.wissen += 0.02 + v.wissen * 0.00002; else if (c.rolle === 'rebell') v.rueckhalt = klemme((v.rueckhalt ?? 0.6) - z.ehrgeiz * 0.0026 - (c.hunger || 0) * 0.002);
    // Wer dasselbe will, findet zusammen. Wer das Gegenteil will, gerät aneinander.
    const o = sim.z.wahl(charaktere(sim)); if (o !== w && c.ziel && o.char.ziel && sim.z.chance(0.12)) { const a = c.ziel.art, b = o.char.ziel.art, gegen = a === 'glaube' && b === 'freiheit' || a === 'frieden' && b === 'sieg' || a === 'macht' && o.char.rolle === 'fuehrung' && o.volk === w.volk; if (gegen || a === b) aendere(sim, w, o, gegen ? -0.06 : 0.03); }
    // Entschluss. Denkt gerade die Sprach-KI für diesen Menschen, hat sie Vorrang.
    if (sim.takt >= c.denkt && ruhig && !(c.wartet > sim.takt)) { const m = moeglichkeiten(sim, w); if (m.length) { const k = m.slice(0, 4).map(([a, l]) => [a, l + sim.z.zahl() * 0.45]).sort((a, b) => b[1] - a[1])[0][0]; if (!entschliesse(sim, w, k)) c.denkt = sim.takt + 120; } else c.denkt = sim.takt + 150; }
  }
}
// Wahl: Jeder Mensch wählt, wer ihm am ähnlichsten ist. Hunger und Krieg lassen die Regierung schlecht aussehen.
function wahl(sim, v, alle, da) {
  v.naechsteWahl = sim.takt + 900; const amt = da.find((w) => w.char.rolle === 'fuehrung'), l = da.filter((w) => w.char.zug.ehrgeiz > 0.25 || w === amt).sort((a, b) => b.char.ruhm - a.char.ruhm).slice(0, 3); if (amt && !l.includes(amt)) l[l.length - 1] = amt; if (l.length < 2) return;
  const st = new Map(l.map((k) => [k, 0])), lage = v.stimmung * 0.5 - (v.hungersnot ? 0.6 : 0) - klemme(1 - v.nahrung / (v.pop + 1)) * 0.3 + (v.rueckhalt ?? 0.6) * 0.3 - 0.35;
  for (const b of alle) { let best = null, bw = -9; for (const k of l) { const z = k.char.zug, x = 0.5 - Math.abs(z.treue - b.glaube) * 0.8 + z.guete * 0.35 + z.frohsinn * 0.2 + k.char.ruhm * 0.02 + (b.freund === k.id ? 0.4 : 0) + (k === amt ? lage : 0) + sim.z.zahl() * 0.5; if (x > bw) { bw = x; best = k; } } st.set(best, st.get(best) + 1); }
  const r = [...st].sort((a, b) => b[1] - a[1]), [s, n] = r[0], p = (x) => Math.round(x / alle.length * 100); for (const w of da) if (w.char.rolle === 'fuehrung') w.char.rolle = 'rebell'; if (amt && amt !== s) { amt.char.zug.ehrgeiz = klemme(amt.char.zug.ehrgeiz + 0.05); notiere(sim, amt, `Abgewählt. ${s.name} hat ein besseres Lächeln. Und mehr Stimmen.`); aendere(sim, amt, s, -0.25); }
  s.char.rolle = 'fuehrung'; s.char.ruhm += 1; v.rueckhalt = klemme(0.5 + n / alle.length * 0.4); notiere(sim, s, `Gewählt mit ${p(n)} %. Die anderen haben sich bestimmt verzählt.`);
  const o2 = r[1][0], vorl = { V: v.name, S: voller(s), Sakk: voller(s, 'akk'), W: amt === s ? 'bleibt im Amt' : 'gewinnt', P: p(n), Q: p(r[1][1]), G: voller(o2, 'dat'), Gakk: voller(o2, 'akk'), Gnom: voller(o2) };
  sim.schreibe(waehle(p(r[1][1]) < 1 ? WAHL_OHNE : WAHL_MIT, sim.saat, s.id, sim.takt).replace(/\{(\w+)\}/g, (m, k) => vorl[k] ?? m), 'zeit');
}

// Gesetzesmeldung in mehreren Fassungen (ohne sim.z gewählt). W Name, R Rolle, V Volk, G Gesetz
const GESETZ_SATZ = ['{W}, {R} der {V}, erlässt ein Gesetz: {G}.', '{W} setzt bei den {V} ein neues Gesetz durch: {G}.', 'Neues Recht bei den {V}: {W}, {R}, verkündet {G}.', '{W} lässt für die {V} ausrufen: {G}.', 'Die {V} bekommen ein neues Gesetz, verkündet von {Wd}: {G}.', '{W} setzt für die {V} ein Gesetz in Kraft: {G}.', 'Bei den {V} gilt von nun an {G}. {W} hat es so entschieden.', '{W} erlässt bei den {V} ein Gesetz. Es heißt schlicht: {G}.', 'Ein neues Gesetz bei den {V}: {G}. Erlassen hat es {W}.', '{W}, {R} der {V}, gibt ein Gesetz bekannt: {G}.', 'Die {V} lernen ein neues Wort: {G}. {W} hat es eingeführt.', '{W} schreibt für die {V} ein Gesetz auf: {G}.'];
// Wahlmeldung in mehreren Fassungen (ohne sim.z gewählt). V Volk, S Sieger (nom), Sakk, W Verb, P und Q Prozent, G Zweiter (dat), Gakk, Gnom
const WAHL_MIT = ['Wahl bei den {V}: {S} {W} mit {P} % vor {G} ({Q} %).', 'Die {V} haben gewählt: {S} {W}, {P} % gegen {Q} % für {Gakk}.', 'Wahltag bei den {V}: {S} {W} mit {P} %. {Gnom} holt {Q} %.', 'Bei den {V} werden die Stimmen gezählt: {S} {W} mit {P} %, {Gnom} folgt mit {Q} %.', '{S} {W} bei den {V}, mit {P} % der Stimmen. {Gnom} erreicht {Q} %.', 'Die Wahl bei den {V} ist entschieden: {S} {W} ({P} %), {Gnom} bleibt bei {Q} %.', 'Die {V} wählen: {P} % für {Sakk}, {Q} % für {Gakk}. {S} {W}.', 'Stimmzettel gezählt bei den {V}: {S} {W} mit {P} % vor {G} ({Q} %). Es gab Kuchen.', 'Die {V} haben abgestimmt, und {S} {W}: {P} % zu {Q} % gegen {Gakk}.', 'Wahlergebnis bei den {V}: {S}, {P} %; {Gnom}, {Q} %. {S} {W}.', 'Je nachdem, wen man fragt, war es deutlich: {S} {W} bei den {V} mit {P} % vor {G} ({Q} %).', 'Bei den {V} steht das Ergebnis fest. {S} {W} mit {P} %, {Gnom} kommt auf {Q} %.'];
const WAHL_OHNE = ['Wahl bei den {V}: {S} {W}, ohne eine einzige Gegenstimme.', 'Die {V} haben gewählt: {S} {W}. Eine andere Wahl gab es nicht.', 'Wahltag bei den {V}: {S} {W} mit allen Stimmen, die es gab.', 'Bei den {V} zählt niemand lange: {S} {W}, ohne Gegenkandidaten.', '{S} {W} bei den {V}, einstimmig und etwas verlegen.', 'Die Wahl bei den {V} ist schnell entschieden: {S} {W}, ohne Widerspruch.', 'Die {V} wählen {Sakk}. Die Gegenseite holt Kaffee, {S} {W}.', 'Stimmzettel gezählt bei den {V}: nur ein Name steht darauf. {S} {W}.', 'Die {V} haben abgestimmt, und {S} {W} ohne Gegenwind.', 'Wahlergebnis bei den {V}: {S} {W}, alle Stimmen, kein Streit.', 'Es war nicht spannend: {S} {W} bei den {V}, ganz allein auf weiter Flur.', 'Bei den {V} steht das Ergebnis fest. {S} {W}, einstimmig.'];
// ---------- Tod und Nachfolge ----------
// Mehrere Fassungen je Todesart, gewählt ohne sim.z (aus Saat und Nummer), damit die Chronik nicht immer gleich klingt
const NACHRUF_WIE = {
  alter: ['stirbt in hohem Alter', 'schläft nach einem langen Leben für immer ein', 'stirbt, begleitet von drei Ziegen und zu vielen Reden', 'verabschiedet sich nach vielen Jahren leise', 'stirbt friedlich, mit dem letzten Wort im Mund', 'stirbt, umringt von Enkeln und Ratschlägen', 'geht heim, mit Fältchen und Geschichten für drei Leben', 'stirbt hochbetagt und hat bis zuletzt recht behalten', 'schließt die Augen, nachdem alles gesagt ist, und das war einiges', 'stirbt im Kreis der Familie, die noch über den Nachlass streitet', 'stirbt in hohem Alter und lässt eine Lücke im Dorfklatsch', 'legt sich zur Ruhe und steht nicht wieder auf', 'wird nach einem erfüllten Leben still', 'stirbt, so alt, dass keiner mehr nachzählen kann'],
  hunger: ['verhungert', 'stirbt an Hunger, den das Volk nicht mehr ertragen konnte', 'verhungert, während andere noch Ausreden suchen'],
  seuche: ['erliegt dem Fieber', 'stirbt an der Seuche', 'wird von der Krankheit dahingerafft'],
  krieg: ['fällt im Krieg', 'stirbt im Krieg, den keiner gewollt hat', 'kehrt aus dem Kampf nicht zurück'],
  blitz: ['wird vom Blitz erschlagen', 'stirbt im Gewitter durch einen Blitz', 'wird vom Blitz getroffen'],
  aufstand: ['stirbt im Aufstand', 'fällt bei den Unruhen', 'kommt bei den Aufständen ums Leben'],
  gefressen: ['wird von einem Dinosaurier gefressen', 'endet im Maul einer Riesenechse', 'wird von einem Saurier erwischt'],
  feuer: ['kommt im Feuer um', 'stirbt in den Flammen', 'verbrennt im großen Feuer'],
  sturm: ['wird vom Sturm fortgerissen', 'stirbt im Unwetter', 'kommt im Sturm um'],
  lava: ['stirbt in der Lava', 'wird vom Feuerstrom des Berges verschlungen', 'kommt in der glühenden Lava um'],
  tsunami: ['ertrinkt in der Flutwelle', 'wird von der Riesenwelle mitgerissen', 'stirbt in den Wassermassen'],
  erdfall: ['verschwindet in einem Erdloch', 'stürzt in einen Erdspalt', 'versinkt mit dem Boden unter den Füßen'],
  sonst: ['kommt ums Leben', 'stirbt unerwartet', 'findet ein plötzliches Ende'],
};
const NACHRUF_TRAUER = ['Das ganze Volk trauert.', 'Das ganze Volk steht still und trauert.', 'Alle trauern, sogar die, die nie einer Meinung mit {ihm} waren.', 'Das Volk trauert und erzählt sich noch lange Geschichten.', 'Das Volk gedenkt {seiner} mit einem Lied, das niemand ganz kann.', 'Am Abend brennt in jedem Haus ein Licht.', 'Selbst die Kinder sind für einen Tag still.', 'Alle trauern, und die Ziegen schauen betreten.', 'Das Volk begräbt {ihn}, mit allen Ehren und zu vielen Reden.', 'Die Leute schweigen eine Weile. Dann erzählen sie.', 'Das Volk trauert, und der Wind geht leise.', 'Alle erinnern sich an {sein}e besten Sprüche. Die schlechtesten auch.', 'Man hat selten so viele Menschen so ruhig gesehen.'];
const NACHRUF_ZIEL = ['{Sein} Ziel blieb offen: {Z}.', '{Sein} größtes Vorhaben blieb unvollendet: {Z}.', 'Offen blieb {sein} Plan: {Z}.', 'Was {er} noch wollte: {Z}. Es muss nun ein anderer tun.', '{Sein} Lebensziel erbt jetzt wer auch immer: {Z}.', 'Unvollendet bleibt: {Z}.', '{Er} wollte noch etwas erreichen: {Z}.', '{Sein} letzter Wunsch war: {Z}. Er bleibt offen.', 'Ein Ziel nahm {er} mit: {Z}.', 'Liegen blieb wie ein halb gegessenes Brot: {Z}.', 'Vieles blieb ungetan, vor allem: {Z}.', 'Aus {sein}em Plan wurde nichts mehr: {Z}.'];
export function nachruf(sim, w, grund) {
  const c = w.char, v = sim.volk(w.volk); if (!c || !v) return; const rolle = rollenName(w, v);
  const wie = waehle(NACHRUF_WIE[grund] || NACHRUF_WIE.sonst, sim.saat, w.id, 'wie'), P = c.frau ? { Er: 'Sie', er: 'sie', ihm: 'ihr', ihn: 'sie', Sein: 'Ihr', sein: 'ihr', seiner: 'ihrer' } : { Er: 'Er', er: 'er', ihm: 'ihm', ihn: 'ihn', Sein: 'Sein', sein: 'sein', seiner: 'seiner' };
  const schluss = c.ruhm >= 4 ? waehle(NACHRUF_TRAUER, sim.saat, w.id, 'trauer') : c.ziel ? waehle(NACHRUF_ZIEL, sim.saat, w.id, 'ziel').replace('{Z}', c.ziel.text) : '';
  sim.schreibe(`${voller(w)}, ${rolle} der ${v.name}, ${wie}.${schluss ? ` ${schluss.replace(/\{(\w+)\}/g, (m, k) => P[k] ?? m)}` : ''}`, grund === 'alter' ? 'volk' : 'zorn');
  (v.erbe ||= {})[c.rolle] = { wer: voller(w), zug: c.zug, ziel: c.ziel?.art || null, takt: sim.takt }; if (c.rolle === 'fuehrung') v.letzteFuehrung = w.id;
  (v.legenden ||= []).push({ name: voller(w), rolle, ruhm: Math.round(c.ruhm), jahr: sim.jahr }); v.legenden.sort((a, b) => b.ruhm - a.ruhm); if (v.legenden.length > 4) v.legenden.length = 4;
  for (const o of charaktere(sim)) { if (o === w) continue; const b = o.char.bez[w.id] || 0; if (o.char.liebe === w.id) { o.char.liebe = null; o.char.zug.frohsinn = klemme(o.char.zug.frohsinn - 0.2); notiere(sim, o, `${w.name} ist tot. Ich rede trotzdem weiter mit ${c.frau ? 'ihr' : 'ihm'}.`); merke(sim, o, `${w.name}, meine große Liebe, ist tot.`, 1); } else if (b > 0.45) notiere(sim, o, sim.z.wahl([`${w.name} ist tot. ${c.frau ? 'Sie' : 'Er'} schuldet mir noch drei Nüsse. Ich würde auf alle verzichten.`, `${w.name} ist tot. Ich habe heute für zwei gedeckt, aus Gewohnheit.`, `${w.name} ist tot. Es ist sehr still ohne ${c.frau ? 'sie' : 'ihn'}.`])); else if (b < -0.45) notiere(sim, o, `${w.name} ist tot. Mit wem soll ich jetzt streiten?`); }
}

// ---------- Gott spricht mit einem Charakter ----------
const WUNSCHZIEL = { nahrung: 'satt', bauen: 'haus', forschen: 'wissen', beten: 'glaube', frieden: 'frieden', kampf: 'sieg', politik: 'ordnung' };
// Folgt jemand Gottes Wort? Das hängt von Glaube, Wesen und der Größe der Bitte ab
export function hoereGott(sim, w, d) {
  const c = w.char, v = sim.volk(w.volk); if (!c || !v) return null; c.zug.treue = klemme(c.zug.treue + (d.ton === 'drohung' ? 0.03 : 0.07)); c.ruhm += 1; notiere(sim, w, 'Die Große Stimme hat mit mir gesprochen. Mit mir!');
  const art = WUNSCHZIEL[d.absicht]; if (!art || d.verneint) return null;
  const g = ZIELE[art]; let geht = true; try { g.start(sim, w, v); } catch { geht = false; }
  const gern = art === 'sieg' ? c.zug.mut * 0.4 - c.zug.guete * 0.7 : art === 'frieden' ? c.zug.guete * 0.5 : 0.2;
  if (geht && c.ziel?.art === art) return 'schon'; if (!geht || w.glaube * 0.9 + gern + (d.ton === 'drohung' ? w.angst * 0.3 : 0) < 0.5) { notiere(sim, w, 'Ich soll etwas für die Große Stimme tun. Ich will aber nicht.'); return 'nein'; }
  neuesZiel(sim, w, v, null, art); return 'ja';
}

// Antworten ohne Sprachmodell: aus dem, was dieser Mensch wirklich ist und erlebt hat
const FRAGEN = [
  ['ich', /\b(wer bist|wie heisst|dein name|erzaehl\w* (mir )?von dir|stell dich vor|was bist du)/], ['ziel', /\b(was willst|dein ziel|was hast du vor|wovon traeumst|dein traum|wuensch\w* du|was moechtest)/], ['liebe', /\b(lieb\w* du|verliebt|deine liebe|partner|herz)/], ['feind', /\b(feind|rival|hass|wen magst du nicht|streit)/], ['freund', /\b(freund|wen magst)/],
  ['angst', /\b(angst|fuercht|sorge)/], ['glaube', /\b(glaubst du|an mich|gibt es (mich|gott)|was haeltst du von mir)/], ['essen', /\b(gegessen|hungrig|hunger|essen|schmeckt)/], ['tagebuch', /\b(was hast du (erlebt|getan|gemacht)|tagebuch|was ist passiert|neues|wie war)/], ['befinden', /\b(wie geht|geht es dir|bist du (gluecklich|traurig|zufrieden))/], ['volk', /\b(dein volk|eure ordnung|regier|politik|anfuehrer|koenig)/],
];
export function charakterAntwort(sim, w, d, folge) {
  const c = w.char, v = sim.volk(w.volk), t = ` ${(d.text || '').toLowerCase().replace(/ä/g, 'ae').replace(/ö/g, 'oe').replace(/ü/g, 'ue').replace(/ß/g, 'ss')} `, z = c.zug, r = sim.z;
  if (folge === 'ja') return r.wahl([`Wenn du es sagst, dann ist das jetzt mein Ziel: ${c.ziel.text}.`, `${c.ziel.text}? Ich fange sofort an. Also gleich.`]);
  if (folge === 'schon') return `Daran arbeite ich doch längst: ${c.ziel.text}. Schön, dass es dir auffällt.`;
  if (folge === 'nein') return r.wahl([`Nein. Ich bin ${wesenText(c)}, so hast du mich gemacht. Frag jemand anderen.`, 'Das kann ich nicht tun. Und falls doch ein Blitz kommt: Es war schön mit dir.']);
  if (!t.includes('?') && !/\b(erzaehl|sag mir|stell dich)/.test(t)) return null; const f = FRAGEN.find(([, re]) => re.test(t))?.[0]; if (!f) return null;
  const nach = (vor) => Object.entries(c.bez).map(([id, b]) => [finde(sim, +id), b]).filter(([o]) => o).sort((a, b) => (b[1] - a[1]) * vor)[0], fr = nach(1), fe = nach(-1);
  return {
    ich: `${voller(w)}, ${rollenName(w, v)} der ${v.name}. Man sagt, ich sei ${wesenText(c)}. ${c.erbeVon ? `Ich bin ${c.erbeVon} nachgefolgt.` : 'Das mit dem Bescheidensein übe ich noch.'}`,
    ziel: c.ziel ? `${c.ziel.text}. ${c.ziel.stand > 0.6 ? 'Es fehlt nicht mehr viel.' : c.ziel.stand > 0.2 ? 'Ein Stück habe ich schon geschafft.' : 'Ich stehe noch ganz am Anfang. Genau genommen davor.'}` : 'Im Moment nur ein Schläfchen.',
    liebe: c.liebe && finde(sim, c.liebe) ? `${finde(sim, c.liebe).name}. Seit ich ${finde(sim, c.liebe).char?.frau ? 'sie' : 'ihn'} kenne, schmeckt sogar die Suppe.` : c.schwarm && finde(sim, c.schwarm) ? `Es gibt da jemanden: ${finde(sim, c.schwarm).name}. Bitte nichts sagen!` : 'Mein Herz ist frei. Mein Terminkalender nicht.',
    feind: fe && fe[1] < -0.2 ? `${voller(fe[0])}. Wir reden nicht darüber. Wir reden überhaupt nicht.` : 'Feinde? Höchstens den Nachbarn, wenn er singt.', freund: fr && fr[1] > 0.2 ? `Auf ${voller(fr[0], 'akk')} kann ich mich verlassen. Meistens. Mittwochs nicht.` : 'Ich habe viele Bekannte. Freunde sind in Arbeit.',
    angst: w.angst > 0.4 ? 'Im Moment? Sehr. Ich lächle nur, damit die anderen es nicht merken.' : z.mut > 0.6 ? 'Angst? Nur vor dem Tag, an dem ich nichts mehr vorhabe.' : 'Vor dem Vergessenwerden. Und vor Gänsen.',
    glaube: w.glaube > 0.7 ? 'Ich habe nie an dir gezweifelt. Na ja, einmal, kurz, beim Hagel.' : w.glaube > 0.35 ? 'Ich höre dich ja. Ob ich dir glaube, entscheide ich jeden Morgen neu.' : 'Ich rede mit einer Stimme im Himmel. Das sagt mehr über mich als über dich.',
    essen: v.hungersnot ? 'Wir haben seit Tagen nichts. Ich sage den Kindern, es kommt bald etwas. Kommt etwas?' : v.nahrung < v.pop * 0.6 ? 'Es reicht gerade so. Ich nehme mir immer als Letztes.' : 'Ich bin satt, danke. Die Speicher sind gut gefüllt.',
    tagebuch: c.tagebuch.length ? `Zuletzt? ${c.tagebuch.filter((e) => !e.text.startsWith('Die Große Stimme hat')).slice(-2).map((e) => e.text).join(' ')}` : 'Noch nichts, was man einem Gott erzählen müsste.',
    befinden: w.krank ? 'Schlecht. Ich bin krank. Aber es ist schön, dass jemand fragt.' : v.hungersnot ? 'Wir hungern. Wie soll es mir da gehen?' : v.imKrieg ? 'Es ist Krieg. Frag mich, wenn er vorbei ist.' : z.frohsinn > 0.55 ? 'Prächtig! Das Knie zwickt, aber das gehört inzwischen zur Familie.' : 'Es geht. Mehr verlange ich auch nicht.',
    volk: `Bei uns gilt ${staat(v).art}. ${c.rolle === 'fuehrung' ? 'Und zwar durch mich. Es ist anstrengender, als es aussieht.' : (v.rueckhalt ?? 0.6) > 0.55 ? 'Es könnte schlimmer sein.' : 'Lange geht das nicht mehr gut.'}`,
  }[f];
}

// Beschreibung für die Sprach-KI
export function charakterLage(sim, w) {
  const c = w.char, v = sim.volk(w.volk); if (!c || !v) return ''; const b = Object.entries(c.bez).map(([id, x]) => [finde(sim, +id), x]).filter(([o, x]) => o && Math.abs(x) > 0.25).sort((p, q) => Math.abs(q[1]) - Math.abs(p[1])).slice(0, 4);
  return [`Du bist eine bekannte Persönlichkeit: ${voller(w)}, ${rollenName(w, v)} der ${v.name} (${c.frau ? 'Frau' : 'Mann'}). Dein Wesen: ${wesenText(c)}. Werte von 0 bis 100: ${ZUEGE.map((z, i) => `${ZUG_NAMEN[i]} ${Math.round(c.zug[z] * 100)}`).join(', ')}.`,
    `Dein Hunger: ${Math.round(hungerVon(w, v) * 100)} von 100. ${hungerVon(w, v) > 0.55 ? 'Der Hunger bestimmt jeden deiner Gedanken. Entscheide zuerst danach, wie du und deine Leute zu essen bekommen.' : hungerVon(w, v) > 0.3 ? 'Essen ist knapp, du machst dir Sorgen.' : 'Du bist satt.'}`,
    c.ziel ? `Dein Lebensziel: ${c.ziel.text} (zu ${Math.round(c.ziel.stand * 100)} % erreicht).` : 'Du suchst noch nach einem Lebensziel.',
    b.length ? `Deine Beziehungen: ${b.map(([o, x]) => `${o.char ? `${voller(o)}, ${rollenName(o, sim.volk(o.volk))} der` : `${o.name} von den`} ${sim.volk(o.volk)?.name}: ${c.liebe === o.id ? 'deine große Liebe' : x > 0.55 ? 'ihr seid eng befreundet' : x > 0 ? 'ihr mögt euch' : x > -0.5 ? 'ihr geht euch auf die Nerven' : 'ihr seid Rivalen'}`).join('; ')}.` : '',
    c.tagebuch.length ? `Dein Tagebuch: ${c.tagebuch.slice(-6).map((e) => e.text).join(' ')}` : '', v.legenden?.length ? `Legenden deines Volkes: ${v.legenden.map((l) => `${l.name} (${l.rolle})`).join(', ')}.` : ''].filter(Boolean).join('\n');
}
export const beziehungen = (sim, w) => { const c = w.char; return Object.entries(c.bez).map(([id, x]) => ({ o: finde(sim, +id), x })).filter(({ o, x }) => o?.char && (Math.abs(x) > 0.3 || c.liebe === o.id)).sort((a, b) => (c.liebe === b.o.id) - (c.liebe === a.o.id) || Math.abs(b.x) - Math.abs(a.x)).slice(0, 3).map(({ o, x }) => ({ id: o.id, name: voller(o), art: c.liebe === o.id ? 'große Liebe' : x > 0.55 ? 'Freundschaft' : x > 0 ? 'mag man' : x > -0.55 ? 'Spannung' : 'Rivalität', gut: x > 0 })); };
