// Liste aller Bewohner der Insel: suchen, filtern, hinfliegen. Gezeichnet wird nur, was sich geändert hat, und nie mehr als eine Seite.
import { bewohner, zeile, FILTER } from './person.js';

const el = (t, k, text) => { const e = document.createElement(t); if (k) e.className = k; if (text !== undefined) e.textContent = text; return e; };
export class Bewohner {
  // zu(w): hinfliegen und Steckbrief öffnen
  constructor(zu) {
    this.zu = zu; this.filter = 'alle'; this.n = 40; this.el = el('div', 'bewohner'); this.suche = el('input'); this.suche.type = 'search'; this.suche.placeholder = 'Name, Beruf oder Volk'; this.suche.setAttribute('aria-label', 'Bewohner suchen'); this.suche.oninput = () => { this.n = 40; this.zeige(this.sim, this.haupt, true); };
    this.wahl = el('div', 'filter'); this.wahl.setAttribute('role', 'group'); this.wahl.setAttribute('aria-label', 'Bewohner filtern');
    for (const [k, [name]] of Object.entries(FILTER)) { const b = el('button', '', name); b.type = 'button'; b.dataset.f = k; b.setAttribute('aria-pressed', k === 'alle'); b.onclick = () => { this.filter = k; this.n = 40; for (const q of this.wahl.children) q.setAttribute('aria-pressed', q === b); this.zeige(this.sim, this.haupt, true); }; this.wahl.append(b); }
    this.zahl = el('p', 'leise'); this.zahl.setAttribute('aria-live', 'polite'); this.liste = el('div', 'reihen'); this.mehr = el('button', '', 'Mehr zeigen'); this.mehr.type = 'button'; this.mehr.onclick = () => { this.n += 60; this.zeige(this.sim, this.haupt, true); }; this.el.append(this.suche, this.wahl, this.zahl, this.liste, this.mehr); this.zeit = 0; this.zeilen = new Map();
  }
  zeige(sim, haupt, jetzt = false) {
    if (!sim) return; this.sim = sim; this.haupt = haupt; if (!jetzt && performance.now() - this.zeit < 1500) return; this.zeit = performance.now();
    const { liste, zahl } = bewohner(sim, haupt, this.filter, this.suche.value, this.n), t = zahl ? `${zahl.toLocaleString('de-DE')} ${zahl === 1 ? 'Wesen' : this.filter === 'tiere' ? 'Tiere' : this.filter === 'kinder' ? 'Kinder' : 'Menschen'}${this.suche.value.trim() ? ' gefunden' : ''}` : this.suche.value.trim() ? 'Niemand gefunden.' : 'Im Moment niemand.'; if (this.zahl.textContent !== t) this.zahl.textContent = t; this.mehr.hidden = zahl <= this.n;
    // Zeilen wiederverwenden, damit Fokus und Rollstand bleiben
    const da = new Set(); let vor = null; for (const { w, name } of liste) {
      da.add(w.id); let z = this.zeilen.get(w.id); if (!z) { const b = el('button', 'person'), k = el('span'), i = el('i'); b.type = 'button'; k.append(i, el('b'), el('em')); b.append(k, el('small')); b.onclick = () => { const o = this.sim.wesen.find((q) => q.id === w.id); if (o) this.zu(o); }; this.zeilen.set(w.id, z = { b, i, n: k.children[1], r: k.children[2], u: b.lastChild, t: '' }); }
      const q = zeile(sim, haupt, w), v = w.volk >= 0 ? sim.volk(w.volk) : w.zahm !== undefined ? sim.volk(w.zahm) : null, s = `${name}|${q.rechts}|${q.unten}|${v?.farbe}`; if (z.t !== s) { z.t = s; z.n.textContent = name; z.r.textContent = q.rechts; z.u.textContent = q.unten; z.i.style.background = v ? `hsl(${v.farbe * 360} 62% 55%)` : 'var(--leise)'; }
      const soll = vor ? vor.nextSibling : this.liste.firstChild; if (soll !== z.b) this.liste.insertBefore(z.b, soll); vor = z.b;
    }
    for (const [id, z] of this.zeilen) if (!da.has(id)) { z.b.remove(); this.zeilen.delete(id); }
  }
}
