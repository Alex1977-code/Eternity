// Sprech- und Gedankenblasen. Gespräche zeigen beide Seiten in der richtigen Reihenfolge: Die neue Zeile steht über der Person, die gerade spricht,
// die vorige bleibt blasser darüber stehen, so liest man von oben nach unten. Gedanken füllen die freien Stellen und verdecken nie ein Gespräch.
const REDEN = 4, DENKEN = 3, BREIT = 226;      // Mehr als drei Gedanken zugleich verdecken die Stadt

export class Blasen {
  // ort(id) -> [x, y] über dem Kopf oder null, gedanke(w) -> Text
  constructor(wurzel, ort, gedanke) {
    const neu = () => { const e = document.createElement('div'); e.className = 'gedanke'; wurzel.append(e); return { el: e, id: 0, rest: 0, x: 0, y: 0, h: 30, b: 0, text: '', schluessel: '' }; };
    this.ort = ort; this.gedanke = gedanke; this.reden = Array.from({ length: REDEN }, neu); this.denken = Array.from({ length: DENKEN }, neu); this.uhr = 0; this.zahl = 0; this.stimme = null; this.alt = new Map(); this.bis = 0;
  }
  // Auf eine Tat Gottes hin melden sich sofort die, die es miterleben
  leeren() { for (const b of this.denken) b.rest = 0; this.uhr = 0; }
  _text(b, text, klasse) { if (b.text !== text) { b.text = text; b.el.textContent = text; b.h = 0; } if (b.klasse !== klasse) { b.klasse = klasse; b.el.className = `gedanke ${klasse}`; } if (!b.h) { b.h = b.el.offsetHeight || 30; b.b = b.el.offsetWidth || 200; } }
  _setze(b, x, y) { b.x = x; b.y = y; b.el.style.transform = `translate(${x.toFixed(1)}px, ${y.toFixed(1)}px) translate(-50%, -100%)`; }
  // Platz neben Tafeln und Karten: rückt ein Stück zur Seite oder nach unten und nie über den Rand. null: hier ist die Bedienung im Weg
  _platz(b, x, y) {
    const R = this.rand, h = b.h || 30, w = Math.min(b.b || 200, 222) / 2; if (!R?.sperren) return [x, y]; x = Math.max(w + 4, Math.min(this.B - w - 4, x)); const x0 = x, y0 = y;
    for (let n = 0; n < 3; n++) { const q = R.sperren.find(([l, o, r, u]) => x - w < r + 3 && x + w > l - 3 && y - h < u + 3 && y + 5 > o); if (!q) return [x, y]; const links = q[0] - 4 - w, rechts = q[2] + 4 + w;
      if (Math.abs(links - x0) < 50 && links > w) x = links; else if (Math.abs(rechts - x0) < 50 && rechts < this.B - w) x = rechts; else { y = q[3] + h + 5; if (y - y0 > 46) return null; } } return null;
  }
  // Höhe einer Stelle über dem Boden: überdeckt die Blase eine andere?
  _frei(x, y, h, b, ohne = null) { for (const l of [this.reden, this.denken]) for (const o of l) if (o !== ohne && o.rest > 0 && Math.abs(o.x - x) < (o.b + b) / 2 + 8 && y - h < o.y + 6 && y > o.y - o.h - 10) return false; return true; }
  bild(dt, sim, nah, B, H, rd) {
    this.rand = rd; this.B = B;
    const t = sim.takt, drin = (p, u = 0) => p && p[0] > rd.l - u && p[0] < B - rd.r + u && p[1] > rd.o - u && p[1] < H - rd.u + u; this.uhr -= dt; let i = 0; const beteiligt = this.dabei ||= new Set(); beteiligt.clear();
    // ---- Gespräche: höchstens zwei zugleich, die nächsten am Bildrand zuletzt ----
    if (nah && sim.gespraeche) {
      for (const g of sim.gespraeche) {
        if (i >= REDEN) break; const jetzt = g.z % 2 ? g.b : g.a, andere = g.z % 2 ? g.a : g.b, p = this.ort(jetzt); if (!drin(p, 20) || g.bis < t) continue; const w = sim.wesen.find((q) => q.id === jetzt), text = w?.sagt?.text; if (!text) continue;
        let m = this.alt.get(g); if (!m) this.alt.set(g, m = { z: -1, vor: '', text: '' }); if (m.z !== g.z) { m.vor = m.z >= 0 ? m.text : ''; m.z = g.z; m.text = text; m.bis = 0; } m.bis = t + 400;
        const a = this.reden[i]; this._text(a, text, 'rede da'); const pa = this._platz(a, p[0], p[1]); if (!pa) { a.rest = 0; this._text(a, text, 'rede'); continue; } i++; a.id = jetzt; a.rest = 0.3; this._setze(a, pa[0], pa[1]); beteiligt.add(jetzt); beteiligt.add(andere); const q = m.vor && i < REDEN ? this.ort(andere) : null;
        if (q) { const b = this.reden[i]; this._text(b, m.vor, 'rede vorher da'); const eng = Math.abs(q[0] - pa[0]) < (a.b + b.b) / 2 + 10, yb = eng ? Math.min(q[1], pa[1] - a.h - 9) : q[1], pb = this._platz(b, q[0], yb); if (pb && pb[1] - yb < 4) { i++; b.id = andere; b.rest = 0.3; this._setze(b, pb[0], pb[1]); } else { b.rest = 0; this._text(b, m.vor, 'rede'); } }
      }
      if (this.alt.size > 24) for (const [g, m] of this.alt) if (m.bis < t) this.alt.delete(g);
    }
    for (; i < REDEN; i++) { const b = this.reden[i]; b.rest = 0; if (b.klasse !== 'rede') this._text(b, b.text, 'rede'); }
    // ---- Gedanken und Ausrufe ----
    if (sim.stimme !== this.stimme || sim.effekte.length > this.zahl) { if (sim.stimme || sim.effekte.length) { this.leeren(); this.tat = true; } this.stimme = sim.stimme; } this.zahl = sim.effekte.length;
    for (const b of this.denken) {
      b.rest -= dt; let p = nah && b.id && b.rest > 0 && !beteiligt.has(b.id) ? this.ort(b.id) : null; if (p && (!drin(p, 40) || !this._frei(p[0], p[1], b.h, b.b, b))) p = null;
      if (!p) { b.rest = 0; if (nah && this.uhr < 0) p = this._suche(sim, b, drin, beteiligt); }
      if (p) { p = this._platz(b, p[0], p[1]); if (!p) b.rest = 0; }
      const an = p && b.rest > 0.35 ? 'da' : '', k = `${b.text[0] === '„' ? 'rede ' : ''}${an}`; if (b.klasse !== k) this._text(b, b.text, k); if (p) this._setze(b, p[0], p[1]);
    }
  }
  // Jemanden suchen, der im Bild ist und keinem anderen im Weg steht. Wer gerade etwas ruft, kommt zuerst
  _suche(sim, b, drin, beteiligt) {
    const laut = this.laut ||= []; laut.length = 0; for (const q of sim.wesen) if (q.re && sim.takt >= q.re.ab && q.re.text || q.sagt && q.sagt.bis > sim.takt) laut.push(q); this.uhr = 0.12;
    for (let i = 0; i < 14; i++) {
      const w = laut.length && i < 10 ? laut[Math.floor(Math.random() * laut.length)] : sim.wesen[Math.floor(Math.random() * sim.wesen.length)]; if (!w || w.volk < 0 || beteiligt.has(w.id) || this.denken.some((q) => q.rest > 0 && q.id === w.id)) continue;
      const p = this.ort(w.id); if (!drin(p)) continue; const text = this.gedanke(w); if (!text || !this._frei(p[0], p[1], 46, BREIT) || this.denken.some((q) => q.rest > 0 && q.text === text)) continue;
      b.id = w.id; b.rest = 3.4 + text.length * 0.02 + Math.random() * 1.2; this._text(b, text, b.klasse || ''); this.uhr = w.re ? 0.16 : 0.5; return p;
    } return null;
  }
}
