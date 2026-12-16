// Optionale Antworten durch ein Sprachmodell in LM Studio.
import { lage, WILLE } from '../sim/sprache.js';
import { EREIGNISSE } from '../sim/ereignisse.js';
import { ENTSCHLUESSE, moeglichkeiten } from '../sim/charakter.js';

const REGELN = `Du spielst einen Bewohner einer Insel in einer Simulation, in der sich Leben vom Einzeller bis zur Hochzivilisation entwickelt. Gott (der Spieler) spricht zu dir. Antworte auf Deutsch in höchstens zwei kurzen Sätzen, in der Ich- oder Wir-Form, ohne Anführungszeichen.
Sprich so, wie es zum Entwicklungsstand passt: Stamm = gebrochene, bildhafte Worte; Dorf bis Mittelalter = ehrfürchtig und konkret; Industrie und Moderne = nüchtern, auch zweifelnd; Raumfahrt und Hochzivilisation = klug, auf Augenhöhe. Bei wenig Glauben zweifelst du, bei Hunger, Krieg oder Krankheit sprichst du davon.
Sei dabei witzig: trockener Humor, kleine menschliche Schwächen, deine Marotte darf durchscheinen. Bleib nur ernst, wenn gerade Krieg ist oder Menschen gestorben sind.
Wenn du ein Wesen ohne Sprache bist, beschreibe stattdessen in einem Satz in der dritten Person, wie das Wesen körperlich reagiert.
Gib nur ein JSON-Objekt zurück: {"antwort": "...", "absicht": "..."}. "absicht" ist das, was Gott von euch will, eines von: ${Object.keys(WILLE).join(', ')}.`;

// Ein Charakter denkt für sich allein nach und entscheidet, was er tut
const DENKREGELN = `Du bist ein Mensch in einer Simulation und triffst eigene Entscheidungen. Bleib ganz in deiner Rolle: Handle so, wie es zu deinem Wesen, deinem Ziel, deinen Beziehungen und deiner Lage passt, nicht so, wie es vernünftig wäre. Ein ehrgeiziger, harter Mensch tut auch Böses, ein gütiger opfert sich auf.
Wähle genau eine der angebotenen Möglichkeiten. Schreib auf Deutsch, in der Ich-Form, passend zum Zeitalter und mit trockenem Humor, außer wenn gestorben oder gehungert wird.
Gib nur ein JSON-Objekt zurück: {"entschluss": "<Schlüssel>", "gedanke": "<ein Satz fürs Tagebuch, warum du das tust>", "rede": "<höchstens 12 Wörter, die du dabei laut sagst>"}`;

export class SprachKI {
  constructor() { this.modell = localStorage.getItem('eternity-modell') || ''; this.denken = localStorage.getItem('eternity-denken') !== 'aus'; this.verlauf = []; this.abbruch = null; }
  async modelle() {
    const a = await fetch('/api/ki/modelle'), d = await a.json();
    if (!a.ok) throw new Error(d.fehler);
    return d.modelle;
  }
  waehle(m) { this.modell = m; localStorage.setItem('eternity-modell', m); this.verlauf = []; }
  schalteDenken(an) { this.denken = an; localStorage.setItem('eternity-denken', an ? 'an' : 'aus'); if (!an) this.abbruch?.abort(); }
  async _hole(nachrichten, signal) {
    const a = await fetch('/api/ki/antwort', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ modell: this.modell, nachrichten }), signal }), d = await a.json();
    if (!a.ok) throw new Error(d.fehler); return d.text;
  }
  // Gibt { art, gedanke, rede } zurück oder null, wenn die Antwort nicht brauchbar war
  async entscheide(sim, w) {
    const m = moeglichkeiten(sim, w).slice(0, 7).map(([k]) => k); if (m.length < 2) return null; this.abbruch = new AbortController();
    try { return liesEntschluss(await this._hole([{ role: 'system', content: DENKREGELN }, { role: 'user', content: `Lage:\n${lage(sim, w)}\n\nDeine Möglichkeiten:\n${m.map((k) => `${k}: ${ENTSCHLUESSE[k].was}`).join('\n')}\n\nWas tust du?` }], this.abbruch.signal), m); } finally { this.abbruch = null; }
  }
  async frage(sim, wesen, text) {
    this.abbruch?.abort();      // Wenn Gott spricht, hat das Vorrang
    const verlauf = wesen.char ? (wesen.char.worte ||= []) : this.verlauf;      // Charaktere erinnern sich an jedes Gespräch
    const nachrichten = [{ role: 'system', content: REGELN }, ...verlauf.slice(-6), { role: 'user', content: `Lage:\n${lage(sim, wesen)}\n\nGott sagt: ${text}` }];
    const r = liesAntwort(await this._hole(nachrichten));
    if (verlauf.length > 10) verlauf.splice(0, 2);
    verlauf.push({ role: 'user', content: `Gott sagt: ${text}` }, { role: 'assistant', content: JSON.stringify(r) });
    return r;
  }
}

// Modelle halten sich nicht immer ans Format: JSON suchen, sonst den Text selbst nehmen
export function liesAntwort(t) {
  const m = t.match(/\{[\s\S]*\}/);
  if (m) try {
    const j = JSON.parse(m[0]);
    if (typeof j.antwort === 'string' && j.antwort.trim()) return { antwort: j.antwort.trim().slice(0, 400), absicht: Object.hasOwn(WILLE, j.absicht) ? j.absicht : 'rede' };
  } catch { /* kein gültiges JSON */ }
  return { antwort: t.replace(/```(json)?|[{}]/g, '').trim().slice(0, 400), absicht: 'rede' };
}
export function liesEntschluss(t, erlaubt) {
  const m = t.match(/\{[\s\S]*\}/); if (!m) return null;
  try { const j = JSON.parse(m[0]), kurz = (x, n) => (typeof x === 'string' && x.trim() ? x.trim().replace(/^["„]|["“]$/g, '').slice(0, n) : null); return erlaubt.includes(j.entschluss) ? { art: j.entschluss, gedanke: kurz(j.gedanke, 220), rede: kurz(j.rede, 110) } : null; } catch { return null; }
}
export { EREIGNISSE };
