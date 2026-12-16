// Grafikstufen: Jedes Gerät bekommt die schönste Darstellung, die es flüssig schafft.
// px: höchste Auflösung je CSS-Punkt, schatten: Kantenlänge der Schattenkarte, ao: Auflösung der Verschattung (0 = aus), foto: Kantenlänge der Fotos, netz: Geländeraster
const STUFEN = {
  beste: { px: 2, schatten: 4096, ao: 1, bloom: true, msaa: 4, foto: 1024, netz: 336, baumNah: 46, gras: 1, menge: 3000, aniso: 8, fein: 1 },
  ausgewogen: { px: 1.5, schatten: 2048, ao: 0.5, bloom: true, msaa: 4, foto: 1024, netz: 256, baumNah: 20, gras: 0.6, menge: 1500, aniso: 4, fein: 1.15 },
  handy: { px: 2, schatten: 2048, ao: 0.5, bloom: true, msaa: 4, foto: 512, netz: 240, baumNah: 14, gras: 0.55, menge: 1100, aniso: 4, fein: 1.3 },
  sparsam: { px: 1.1, schatten: 1024, ao: 0, bloom: false, msaa: 0, foto: 512, netz: 168, baumNah: 0, gras: 0.25, menge: 450, aniso: 2, fein: 1.6 },
};
export const WAHL = { auto: 'Automatisch', beste: 'Beste', ausgewogen: 'Ausgewogen', sparsam: 'Sparsam' };
export const touch = matchMedia('(pointer: coarse)').matches;
const gemerkt = () => { try { const w = localStorage.getItem('eternity-grafik'); return WAHL[w] ? w : 'auto'; } catch { return 'auto'; } };
export const wahl = gemerkt();
// Handys und Tablets bekommen ihre eigene Stufe. Schwache Geräte erkennt man an wenig Speicher oder wenigen Kernen.
const schwach = (navigator.deviceMemory || 8) <= 3 || (navigator.hardwareConcurrency || 8) <= 4;
export const GUETE = STUFEN[wahl !== 'auto' ? (wahl === 'beste' && touch ? 'handy' : wahl) : touch ? (schwach ? 'sparsam' : 'handy') : 'beste'];
if (wahl === 'beste' && touch) Object.assign(GUETE, { foto: 1024, baumNah: 30, gras: 0.8, menge: 2000, ao: 1 });
export const merkeWahl = (w) => { try { localStorage.setItem('eternity-grafik', w); } catch { /* gesperrt */ } };

// Hält die Bildrate, indem die Auflösung in kleinen Schritten nachgeregelt wird
export class Regler {
  constructor(setze) { this.max = Math.min(devicePixelRatio || 1, GUETE.px); this.px = touch ? Math.min(this.max, 1.5) : this.max; this.min = Math.min(0.75, this.max); this.setze = setze; this.n = 0; this.zeit = 0; this.last = 0; this.ruhe = 3; }
  // dt: Zeit seit dem letzten Bild, rechnen: davon auf dem Prozessor verbrachte Zeit, beides in Sekunden
  miss(dt, rechnen) {
    if (document.hidden || dt > 0.25) { this.n = this.zeit = this.last = 0; return; } if ((this.ruhe -= dt) > 0) return;
    this.n++; this.zeit += dt; this.last += rechnen; if (this.zeit < 1.6 || this.n < 12) return;
    const bild = this.zeit / this.n, cpu = this.last / this.n; this.n = this.zeit = this.last = 0; let px = this.px;
    if (bild > 1 / 37 && cpu < bild * 0.7) px *= bild > 1 / 22 ? 0.78 : 0.9; else if (bild < 1 / 54) px *= 1.07;
    px = Math.max(this.min, Math.min(this.max, px)); if (Math.abs(px - this.px) < 0.02) return; this.px = px; this.ruhe = 1; this.setze(px);
  }
}
