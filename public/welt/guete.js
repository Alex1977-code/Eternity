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
// iPhones verraten ihren Speicher nicht und melden wenige Kerne, auch wenn sie schnell sind: dort entscheidet der Regler unten.
const apfel = /iPhone|iPad|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
const schwach = (navigator.deviceMemory || 8) <= 3 || (navigator.hardwareConcurrency || 8) <= (apfel ? 2 : 4);
export const GUETE = STUFEN[wahl !== 'auto' ? (wahl === 'beste' && touch ? 'handy' : wahl) : touch ? (schwach ? 'sparsam' : 'handy') : 'beste'];
if (wahl === 'beste' && touch) Object.assign(GUETE, { foto: 1024, baumNah: 30, gras: 0.8, menge: 2000, ao: 1 });
export const merkeWahl = (w) => { try { localStorage.setItem('eternity-grafik', w); } catch { /* gesperrt */ } };

// Hält die Bildrate, indem die Auflösung nachgeregelt wird. Unscharf wird das Bild nur, wenn das wirklich hilft:
// Jede Senkung ist ein Versuch. Kommen die Bilder danach nicht schneller (Stromsparmodus mit festen 30 Bildern, Prozessor am Anschlag), gilt wieder die alte Auflösung.
export class Regler {
  constructor(setze, { max = Math.min(devicePixelRatio || 1, GUETE.px), start = touch ? Math.min(max, 1.5) : max } = {}) { this.max = max; this.px = start; this.min = Math.min(0.75, max); this.setze = setze; this.n = 0; this.zeit = 0; this.last = 0; this.ruhe = 3; this.versuch = null; this.sperre = 0; this.sperrZeit = 120; this.sperrBild = 0; this.decke = Infinity; this.deckenZeit = 0; this.deckenDauer = 60; this.gut = 0; this.eng = false; this.takt = 0; }
  leere() { this.n = this.zeit = this.last = 0; }
  stelle(px) { px = Math.max(this.min, Math.min(this.max, px)); if (Math.abs(px - this.px) < 0.02) return false; this.px = px; this.ruhe = 1; this.setze(px); return true; }
  // dt: Zeit seit dem letzten Bild, rechnen: davon auf dem Prozessor verbrachte Zeit, beides in Sekunden
  miss(dt, rechnen) {
    if (document.hidden || dt > 0.25) return this.leere(); this.sperre -= dt; this.deckenZeit -= dt; if ((this.ruhe -= dt) > 0) return;
    this.n++; this.zeit += dt; this.last += rechnen; if (this.zeit < 1.6 || this.n < 12) return;
    const bild = this.zeit / this.n, cpu = this.last / this.n, v = this.versuch; this.leere(); this.eng = cpu > 0.022;      // eng: Der Prozessor kommt nicht nach, dann hilft keine Auflösung, siehe haupt.js
    if (v) {
      this.versuch = null; if (bild < v.bild * 0.88) { this.decke = v.px * 0.97; this.deckenZeit = this.deckenDauer; this.deckenDauer = Math.min(600, this.deckenDauer * 2); return; }
      this.sperre = this.sperrZeit; this.sperrZeit = Math.min(900, this.sperrZeit * 2); this.sperrBild = v.bild; this.stelle(v.px); return;      // hat nichts gebracht: wieder scharf
    }
    // Langsam, obwohl der Prozessor Luft hat. Zeigt das Gerät selbst nicht mehr Bilder (takt, gemessen ohne Last), ist das kein Grund zu sparen
    if (bild > 1 / 37 && cpu < bild * 0.7 && !(this.takt && bild < this.takt * 1.2) && (this.sperre <= 0 || bild > this.sperrBild * 1.3)) { const px = this.px, g = this.gut; if (this.stelle(g < px && g > px * 0.8 ? g : px * (bild > 1 / 22 ? 0.66 : 0.74))) this.versuch = { px, bild }; }
    else if (bild < 1 / 54 && (this.gut = this.px) && (this.px * 1.07 < this.decke || this.deckenZeit <= 0)) this.stelle(this.px * 1.07);
  }
}
