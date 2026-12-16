// Alles, was die Oberfläche über ein einzelnes Wesen sagt, als reine Daten: Pole, Tagesleiste, Zeile in der Liste, Filter.
// Ohne Dom, damit Node es prüfen kann.
import { I, rufname, portrait, gruppe, ZUG_NAME } from '../sim/persoenlichkeit.js';
import { MENSCH_WORT, TIER_WORT, ZELL_WORT } from '../sim/wesensart.js';
import { beruf, beschaeftigung, P, T, TAG } from '../sim/tagesablauf.js';
import { ART, B, schwarm } from '../sim/beziehungen.js';
import { FORMEN } from '../sim/leben.js';
import { ARTEN } from '../sim/saurier.js';

const gross = (t) => t.charAt(0).toUpperCase() + t.slice(1);
// Ein Zug steht zwischen zwei Polen: [links, rechts, 0 bis 100]. 100 heißt ganz rechts. Das Auffälligste zuerst
export function pole(b) {
  const W = b.gruppe === 'mensch' || b.gruppe === 'maschine' ? MENSCH_WORT : b.gruppe === 'zelle' || b.gruppe === 'kolonie' ? ZELL_WORT : TIER_WORT;
  return b.zuege.map(([name, x]) => { const p = W === MENSCH_WORT ? W[ZUG_NAME.indexOf(name)] : Object.values(W).find((q) => q && gross(q[0]) === name); return p ? [p[1], p[0], x] : null; }).filter(Boolean).sort((a, c) => Math.abs(c[2] - 50) - Math.abs(a[2] - 50));
}

// ---------- Tagesleiste ----------
// Farbe je Art der Beschäftigung, für Menschen und Tiere. Jede Farbe hat eine Bedeutung, der Name steht immer dabei
export const FARBEN = { schlaf: '#34466e', essen: '#d9a24a', arbeit: '#c06a45', frei: '#7fa65a', leute: '#c58aa8', glaube: '#eec987', lernen: '#5f9bb8', ruhe: '#8a93a6', pflege: '#79b8ad' };
const MENSCH_FARBE = []; for (const [k, l] of Object.entries({ schlaf: ['SCHLAF'], essen: ['MAHL'], arbeit: ['ARBEIT', 'HELFEN'], frei: ['HOBBY', 'SPIEL'], leute: ['MARKT', 'BESUCH', 'FEUER', 'WIRTSHAUS', 'FAMILIE', 'ERZAEHLEN'], glaube: ['ANDACHT'], lernen: ['LERNEN'], ruhe: ['RUHE'], pflege: ['WASCHEN', 'WARTUNG'] })) for (const n of l) MENSCH_FARBE[P[n]] = k;
const TIER_FARBE = []; for (const [k, l] of Object.entries({ schlaf: ['SCHLAF'], essen: ['FRESSEN', 'TRINKEN'], arbeit: ['REVIER', 'BRUT'], frei: ['SPIEL', 'SONNE', 'KREISEN'], leute: ['HERDE', 'RUFEN'], ruhe: ['RUHE'], pflege: ['PUTZEN'], lernen: ['HOCH', 'TIEF'] })) for (const n of l) TIER_FARBE[T[n]] = k;
export const farbeFuer = (mensch, was) => (mensch ? MENSCH_FARBE : TIER_FARBE)[was] || 'ruhe';
const zeit = (h) => `${Math.floor(h) % 24}:${h % 1 ? '30' : '00'}`;
// Aus dem Plan wird eine Leiste: gleiche Nachbarn zusammengefasst, [{ von, bis, name, farbe }]
export function leiste(plan, mensch) { const l = []; for (const e of plan) { const f = farbeFuer(mensch, e.was), v = l.at(-1); if (v && v.name === e.name) v.bis = e.bis; else l.push({ von: e.von, bis: e.bis, name: e.name, farbe: f }); } return l; }
export const spanne = (e) => `${zeit(e.von)} bis ${zeit(e.bis)}: ${e.name}`;
export const stelle = (l, h) => l.find((e) => h >= e.von && h < e.bis) || l[0];
// Was kommt als Nächstes? Um Mitternacht geht es vorn weiter
export function danach(l, h) { if (l.length < 2) return ''; const i = l.indexOf(stelle(l, h)); let n = l[(i + 1) % l.length]; if (n.name === l[i].name) n = l[(i + 2) % l.length]; return n && n !== l[i] ? `Danach ab ${zeit(n.von)}: ${n.name}` : ''; }

// ---------- Kopfzeile eines Wesens ----------
export function artName(sim, haupt, w) {
  if (w.linie === 1) return 'Maschinenkörper'; const v = w.volk >= 0 ? sim.volk(w.volk) : null, sippe = haupt.arten.find((a) => a.id === w.sippe);
  if (v) return `${w.linie === 2 ? 'Mit dem Geist verschmolzen' : v.wissen < 60 ? 'Urmensch' : 'Mensch'}${sippe && haupt.menschenArt?.length > 1 ? ` (${sippe.name})` : ''}`;
  if (w.zahm !== undefined && w.zahm !== null) { const b = sim.volk(w.zahm); return `Vieh${b ? ` der ${b.name}` : ''}`; } if (w.art) return ARTEN[w.art]?.name || 'Tier'; return sippe?.name || FORMEN[Math.min(w.form, 5)];
}
export const alterText = (w) => { const a = w.alter / Math.max(1, w.maxAlter); return w.volk >= 0 ? (w.linie === 1 ? '' : w.alter < 60 ? 'Kleinkind' : w.alter < 130 ? 'Kind' : w.alter < 230 ? 'jung' : a > 0.85 ? 'sehr alt' : a > 0.68 ? 'alt' : 'erwachsen') : w.alter < w.maxAlter * 0.2 ? 'Jungtier' : a > 0.8 ? 'alt' : 'ausgewachsen'; };
export const taetig = (sim, w) => { const v = w.volk >= 0 ? sim.volk(w.volk) : null; return v && w.ich ? beruf(w, v)?.[0] || '' : ''; };

// ---------- Liste der Bewohner ----------
const hat = (w, a) => { if (w.bez) for (const e of w.bez) if (e[2] === a) return true; return false; }, mensch = (w) => w.volk >= 0;
export const FILTER = {
  alle: ['Menschen', mensch], bekannt: ['Berühmt', (w) => mensch(w) && !!w.char], verliebt: ['Verliebt', (w) => mensch(w) && !!w.band && (schwarm(w) > 0 || w.liebe > 0 && hat(w, ART.PAAR))], zerstritten: ['Zerstritten', (w) => mensch(w) && !!w.band && (!!w.band[B.ZANK] || hat(w, ART.FEIND))],
  einsam: ['Einsam', (w) => mensch(w) && w.linie !== 1 && w.alter > 230 && !(w.liebe > 0) && !hat(w, ART.FREUND) && !!w.ich && w.ich[I.ALLEIN] > 45], krank: ['Krank', (w) => mensch(w) && w.krank > 0], eulen: ['Nachteulen', (w) => mensch(w) && !!w.ich && w.ich[I.EULE] >= 72], kinder: ['Kinder', (w) => mensch(w) && w.alter < 130 && w.linie !== 1], tiere: ['Tiere', (w) => w.volk < 0],
};
const glatt = (t) => t.toLocaleLowerCase('de').normalize('NFD').replace(/[̀-ͯ]/g, '');
// Wer passt? Rückgabe { liste, zahl }: die ersten n, Berühmte zuerst, dann nach Namen. Gesucht wird in Name, Beruf und Volk
export function bewohner(sim, haupt, filter = 'alle', suche = '', n = 60) {
  const f = (FILTER[filter] || FILTER.alle)[1], s = glatt(suche.trim()), l = [];
  for (const w of sim.wesen) { if (w.tot || !f(w)) continue; const name = w.ich || w.name ? rufname(sim, w) : FORMEN[Math.min(w.form, 5)]; if (s && !glatt(name).includes(s) && !glatt(`${taetig(sim, w)} ${w.volk >= 0 ? sim.volk(w.volk)?.name : artName(sim, haupt, w)}`).includes(s)) continue; l.push({ w, name, rang: w.char ? (w.char.rolle === 'fuehrung' ? 0 : 1) : 2 }); }
  l.sort((a, b) => a.rang - b.rang || (a.name < b.name ? -1 : a.name > b.name ? 1 : a.w.id - b.w.id)); return { zahl: l.length, liste: l.slice(0, n) };
}
export const zeile = (sim, haupt, w) => ({ rechts: w.volk >= 0 ? taetig(sim, w) || alterText(w) : artName(sim, haupt, w), unten: w.ich ? `${beschaeftigung(sim, w).was}${w.drin ? ', im Haus' : ''}` : '' });
export { portrait, gruppe, TAG };
