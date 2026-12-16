// Dezenter Hinweis auf Zufälle mit dem Knopf „Hinsehen“. Er fliegt die Kamera hin und bleibt an dem, was sich bewegt.
// Große Unglücke melden sich immer, Kleinigkeiten nur ab und zu und nur, wenn man nicht ohnehin zusieht. Abschaltbar im Menü.
const DAUER = 15, RUHE = 50, SCHLUESSEL = 'eternity-zufaelle';

export class Zufallmeldung {
  // meldung(sim, z): Überschrift. ort(z): Ort des Geschehens. winkel(p, d, n): Blickrichtung, aus der weder Haus noch Baum im Weg steht
  constructor(el, haken, { meldung, ort, blick, vorher, handy, winkel }) {
    Object.assign(this, { el, meldung, ort, blick, vorher, handy, winkel }); this.an = localStorage.getItem(SCHLUESSEL) !== 'aus'; this.id = null; this.folgt = null; this.rest = 0; this.ruhe = 0;
    const b = (text, k, fn) => { const e = document.createElement('button'); e.type = 'button'; e.textContent = text; if (k) e.className = k; e.onclick = fn; return e; };
    this.text = document.createElement('span'); this.knopf = b('Hinsehen', 'haupt', () => this.hinsehen()); this.zu = b('×', 'zu', () => this.weg()); this.zu.setAttribute('aria-label', 'Hinweis schließen'); el.replaceChildren(this.text, this.knopf, this.zu); el.hidden = true;
    haken.checked = this.an; haken.onchange = () => { this.an = haken.checked; try { localStorage.setItem(SCHLUESSEL, this.an ? 'an' : 'aus'); } catch { /* gesperrt */ } if (!this.an) this.weg(); };
  }
  signal(sim, s) {
    if (s.typ !== 'zufall') return; if (s.phase === 4 && s.id === this.id) return this.weg(); if (!this.an || s.phase > 1 || s.phase === undefined) return; const z = sim.zufaelle.find((q) => q.id === s.id); if (!z || s.id === this.gezeigt) return;
    // Was sich ankündigt, wird schon vorher gemeldet: brennendes Triebwerk, Rakete, Schiff in Not. Alles andere erst, wenn es geschieht
    if (s.phase === 0 && !(z.flug || z.rakete || z.schiff && z.gross)) return; const o = this.blick.ort, sieht = !o.fern && this.blick.dist < 60 && Math.hypot(o.x - z.x, o.z - z.z) < this.blick.dist * 0.5; if (!z.gross && (sieht || this.ruhe > 0 || z.art === 'tiersturz')) return;
    this.gezeigt = this.id = z.id; this.rest = DAUER; this.ruhe = RUHE; this.sim = sim; this.text.textContent = this.meldung(sim, z); this.el.className = z.kl === 'u' ? (z.gross ? 'gross' : 'klein') : 'heiter'; this.el.hidden = false;
  }
  weg() { this.el.hidden = true; this.id = null; }
  hinsehen() {
    const z = this.sim?.zufaelle.find((q) => q.id === this.id); this.weg(); if (!z) return; this.vorher(); const p = this.ort(z), weit = (z.flug && z.phase === 0 ? 44 : z.gross ? 24 : 13) * (this.handy() ? 1.15 : 1), n = z.flug && z.phase === 0 ? 0.42 : this.neigung(p); this.folgt = z.id;
    // Während der Kameraflug läuft, kann sich das Ziel weiterbewegen: danach zieht bild() nach
    this.blick.folge = null; this.blick.zu(p.x, p.z, weit, 1.8, { neigung: n, winkel: z.flug && z.phase === 0 ? this.blick.winkel : this.winkel(p, weit, n) });
  }
  // Zwischen Häusern schaut man steiler von oben, im Freien flacher
  neigung(p) { let n = 0; for (const v of this.sim.voelker) for (const b of v.haeuser) if (b.typ !== 'feld' && Math.hypot(b.x - p.x, b.z - p.z) < 6) n++; return Math.min(0.92, 0.46 + n * 0.07); }
  // Auf dem Handy rückt der Hinweis über das Gespräch, solange jemand antwortet
  weiche() {
    const g = document.getElementById('gespraech'), r = g && !g.classList.contains('alt') && g.childElementCount ? g.getBoundingClientRect() : null, u = r?.height ? `${Math.round(innerHeight - r.top + 8)}px` : '';
    if (u === this.unten) return; this.unten = u; if (u) this.el.style.setProperty('--zufallunten', u); else this.el.style.removeProperty('--zufallunten');
  }
  bild(dt, sim) {
    this.ruhe -= dt; if (this.id !== null && ((this.rest -= dt) <= 0 || sim !== this.sim)) this.weg(); if (this.id !== null && this.handy()) this.weiche(); if (this.folgt === null) return; const b = this.blick, z = sim.zufaelle.find((q) => q.id === this.folgt);
    if (!z || b.zeiger.size || b.tasten.size || b.folge !== null) { this.folgt = null; return; } const p = this.ort(z); if (z.phase === 0 && (z.flug || z.rakete && p.y) || z.vogel) b.hoch = (b.hoch ?? 0) + (p.y - (b.hoch ?? 0)) * Math.min(1, dt * 12); if (b.flug) return; const R = 3000, y = Math.sqrt(R * R - p.x * p.x - p.z * p.z), k = Math.min(1, dt * 2.6); b.fokus.x += (p.x / R - b.fokus.x) * k; b.fokus.z += (p.z / R - b.fokus.z) * k; b.fokus.y += (y / R - b.fokus.y) * k; b.fokus.normalize();
  }
}
