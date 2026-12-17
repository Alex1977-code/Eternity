// Die Insel: Höhenfeld und Nahrungsfeld. 1 Einheit Rasterabstand, Meeresspiegel = 0.
import { Zufall, fbm, klemme, mische, weich } from './zufall.js';

export const HALB = 100;            // die Welt reicht von -100 bis +100
export const HN = HALB * 2 + 1;     // Höhenpunkte je Achse
export const NZ = 2;                // Kantenlänge einer Nahrungszelle
export const NN = (HALB * 2) / NZ;  // Nahrungszellen je Achse
export const VULKAN = { x: -13, z: -16 };

export class Welt {
  // land: Beschreibung einer Festlandschaft, ohne sie entsteht die Insel
  constructor(saat, land = null) {
    this.saat = saat; this.land = land;
    this.hoehe = new Float32Array(HN * HN);
    this.nahrung = new Float32Array(NN * NN);
    this.grenze = new Float32Array(NN * NN);   // was eine Zelle höchstens trägt
    this.krater = []; this.quellen = [];
    this.meer = 0;                             // Anstieg bei Flut
    this._formen();
    this.grenzenNeu(0);
    for (let i = 0; i < this.nahrung.length; i++) this.nahrung[i] = this.grenze[i] * 0.8;
  }

  _land() {
    const s = this.saat, l = this.land;
    for (let j = 0; j < HN; j++) for (let i = 0; i < HN; i++) {
      const x = i - HALB, z = j - HALB, rand = Math.max(Math.abs(x), Math.abs(z)), sanft = weich(86, 62, rand);
      let h = 2.1 + (fbm(x * 0.028, z * 0.028, s, 5) - 0.42) * l.huegel * 2.4 * weich(4, 26, Math.hypot(x - 8, z - 12)) + (fbm(x * 0.09, z * 0.09, s + 7, 3) - 0.5) * 0.9;
      const v = Math.hypot(x - VULKAN.x - 6, z - VULKAN.z + 16) * (1 + (fbm(x * 0.06, z * 0.06, s + 5, 4) - 0.5) * 0.9); h += l.berg * (Math.exp(-v * v / 330) + 0.35 * Math.exp(-v * v / 1400) * fbm(x * 0.08, z * 0.08, s + 21, 4) * 2) + l.berg * 0.25 * weich(0.5, 0.75, fbm(x * 0.05 + 9, z * 0.05, s + 40, 4));
      h = Math.max(h, 0.95);
      const d = l.wasser === 'fluss' ? Math.abs(z - 40 - 11 * Math.sin(x * 0.045 + s) - 5 * Math.sin(x * 0.11)) - 6.5 : Math.hypot((x - 34) * 0.8, z - 44) * (1 + (fbm(x * 0.07, z * 0.07, s + 60, 3) - 0.5) * 0.6) - 17;
      h = mische(mische(-3.4, 0.5, weich(-7, 0, d)), h, weich(0, 8, d));
      this.hoehe[j * HN + i] = mische(0.5, h, sanft);
    }
  }
  _formen() {
    if (this.land) return this._land();
    const s = this.saat;
    for (let j = 0; j < HN; j++) for (let i = 0; i < HN; i++) {
      const x = i - HALB, z = j - HALB;
      const wx = x + (fbm(x * 0.03, z * 0.03, s + 91, 3) - 0.5) * 34;
      const wz = z + (fbm(x * 0.03, z * 0.03, s + 57, 3) - 0.5) * 34;
      let d = Math.hypot(wx * 0.92, wz * 1.08) / 62;
      // eine geschützte Bucht im Süden, in der das Leben beginnt
      const bucht = Math.exp(-((x - 12) ** 2 + (z - 52) ** 2) / 420);
      d += bucht * 0.34;
      const huegel = fbm(x * 0.045, z * 0.045, s, 5);
      let h;
      if (d < 1) h = (1 - d) * 7.5 + weich(1, 0.45, d) * (huegel - 0.35) * 13;
      else h = -(d - 1) * 17 - weich(1, 1.5, d) * 2 + (huegel - 0.5) * 1.6;
      // der Vulkan
      const v = Math.hypot(x - VULKAN.x, z - VULKAN.z) + (fbm(x * 0.12, z * 0.12, s + 5, 3) - 0.5) * 5;
      const kegel = 19 * Math.exp(-v * v / 190) + 4 * Math.exp(-v * v / 700);
      h += kegel - (v < 4.6 ? (1 - v / 4.6) * 7 : 0);
      h = Math.max(h, 0) * 1 + Math.min(h, 0);
      const rand = Math.max(Math.abs(x), Math.abs(z));
      h = mische(h, -16, weich(82, 99, rand));
      this.hoehe[j * HN + i] = h;
    }
  }

  h(x, z) {
    const fx = klemme(x + HALB, 0, HN - 1.001), fz = klemme(z + HALB, 0, HN - 1.001);
    const i = fx | 0, j = fz | 0, a = fx - i, b = fz - j, H = this.hoehe, k = j * HN + i;
    return (H[k] * (1 - a) + H[k + 1] * a) * (1 - b) + (H[k + HN] * (1 - a) + H[k + HN + 1] * a) * b;
  }
  // Auf dem Festland endet der Schauplatz nicht am Meer
  drin(x, z) { const r = this.land ? 76 : 98; return Math.abs(x) < r && Math.abs(z) < r; }
  neigung(x, z) {
    return Math.hypot(this.h(x + 1, z) - this.h(x - 1, z), this.h(x, z + 1) - this.h(x, z - 1)) / 2;
  }
  zelle(x, z) {
    const i = klemme(((x + HALB) / NZ) | 0, 0, NN - 1), j = klemme(((z + HALB) / NZ) | 0, 0, NN - 1);
    return j * NN + i;
  }
  essen(x, z) { return this.nahrung[this.zelle(x, z)]; }

  // Tragfähigkeit hängt von Wassertiefe, Höhe und der Besiedlung des Landes durch Pflanzen ab.
  grenzenNeu(gruen) {
    this.gruen = gruen;
    if (!this.feucht) { this.feucht = new Float64Array(NN * NN); for (let j = 0; j < NN; j++) for (let i = 0; i < NN; i++) this.feucht[j * NN + i] = fbm(((i + 0.5) * NZ - HALB) * 0.05 + 40, ((j + 0.5) * NZ - HALB) * 0.05 - 12, this.saat + 300, 3); }
    for (let j = 0; j < NN; j++) for (let i = 0; i < NN; i++) {
      const x = (i + 0.5) * NZ - HALB, z = (j + 0.5) * NZ - HALB, h = this.h(x, z);
      const feucht = this.feucht[j * NN + i];
      let g;
      if (h < 0) g = h > -9 ? (1 + h / 9) * (0.55 + feucht * 0.7) : 0;
      else {
        const steil = klemme(1.4 - this.neigung(x, z) * 0.9);
        g = 2 * gruen * (this.land ? this.land.gruen : 1) * steil * klemme(1.25 - h / 15) * (0.35 + feucht * 1.1) * weich(0.1, 0.8, h);
      }
      for (const k of this.krater) {
        for (const [bx, bz] of k.bahn || [[k.x, k.z]]) {
          const d = Math.hypot(x - bx, z - bz) / k.r;
          if (d < 1) g *= Math.max(0.1, d * d);
        }
      }
      if (h > 0.1) for (const q of this.quellen) { const d = Math.hypot(x - q.x, z - q.z) / q.r; if (d < 1) g = Math.max(g, 2.3 * (1 - d * d * 0.7)); }
      this.grenze[j * NN + i] = Math.max(0, g);
    }
  }

  wachse(faktor, schritt) {
    const n = this.nahrung, c = this.grenze, r = Math.min(1, 0.0036 * schritt);
    for (let i = 0; i < n.length; i++) {
      const ziel = c[i] * faktor;
      n[i] += (ziel - n[i]) * (ziel > n[i] ? r : r * 0.6);
    }
  }

  // Wo Bäume, Palmen, Büsche und Felsen stehen, folgt allein aus Saat und ursprünglichem Gelände: einmal je Welt, vor der ersten Narbe, damit es nach dem Laden dasselbe ist.
  // Die Insel zeichnet sie (welt/insel.js), die Simulation weicht den Felsen aus (wege.js). Wer sich die Listen holt, ändert sie nicht
  bewuchs() {
    if (this._bewuchs) return this._bewuchs;
    const w = this, r = new Zufall(w.saat + 4242), orte = [[], [], [], []], steine = [[], [], []], buesche = [];
    for (let i = 0; i < 12000; i++) {
      const x = r.bereich(-68, 68) * (w.land ? 1.18 : 1), z = r.bereich(-68, 68) * (w.land ? 1.18 : 1), dicht = fbm(x * 0.07 + 3, z * 0.07, w.saat + 71, 3), art = r.zahl(), dreh = r.zahl() * 6.28, gr = r.bereich(0.8, 1.6), h = w.h(x, z), l = orte[i % 3];
      if (w.land) {
        // Festland: Wald, Palmen und Büsche je nach Klima
        const l2 = w.land; if (h < 0.9 || Math.max(Math.abs(x), Math.abs(z)) > 80 || w.neigung(x, z) > 0.7) { if (h > 0.4 && steine[i % 3].length < 200 && (art > 0.9 || w.neigung(x, z) > 0.6)) steine[i % 3].push({ x, z, dreh, gr: 0.2 + r.zahl() ** 4 * 2 }); continue; }
        if (l2.palmen > 0 && art < 0.10 * l2.palmen && orte[3].length < 260) orte[3].push({ x, z, dreh, gr: gr * 0.85 + 0.2, s: 0 }); else if (dicht > 0.60 - l2.wald * 0.16 + art * 0.16 && l2.wald > 0 && h < 13 && l.length < 520) l.push({ x, z, dreh, gr, s: 0 }); else if (art > 0.6 && art < 0.8 && buesche.length < 420) buesche.push({ x, z, dreh, gr: gr * 0.8 }); else if (art > 0.97 && steine[i % 3].length < 200) steine[i % 3].push({ x, z, dreh, gr: 0.2 + r.zahl() ** 4 * 2 });
        continue;
      }
      if (h > 0.5 && h < 2.2 && art < 0.22 && orte[3].length < 260) orte[3].push({ x, z, dreh, gr: gr * 0.85 + 0.2, s: 0 });
      else if (h > 1.5 && h < 13 && dicht > 0.43 + art * 0.15 && l.length < 520) l.push({ x, z, dreh, gr, s: 0 });
      else if (h > 1.3 && h < 9 && dicht > 0.36 && art > 0.55 && art < 0.8 && buesche.length < 420 && w.neigung(x, z) < 0.6) buesche.push({ x, z, dreh, gr: gr * 0.8 });
      else if (h > -1.2 && h < 22 && steine[i % 3].length < 260 && (w.neigung(x, z) > 0.5 || art > 0.965 || (h < 0.9 && art > 0.86))) steine[i % 3].push({ x, z, dreh, gr: 0.2 + r.zahl() ** 4 * 1.9 });
    }
    return this._bewuchs = { orte, steine, buesche };
  }

  // Alle bleibenden Wunden der Insel in derselben Reihenfolge neu anwenden (beim Laden)
  narbe(k) {
    if (k.bahn) this.rutschen(k.bahn, k.r); else this.kraterSchlagen(k.x, k.z, k.r, false);
    this.krater.push(k);
  }

  // Sucht den steilsten Hang nahe der Stelle und verfolgt ihn bergab
  hangBahn(x, z) {
    let bx = x, bz = z, best = -1;
    for (let d = 0; d <= 16; d += 2) for (let a = 0; a < 6.28; a += 0.5) {
      const px = x + Math.cos(a) * d, pz = z + Math.sin(a) * d, h = this.h(px, pz);
      if (h < 2) continue;
      const wert = this.neigung(px, pz) - d * 0.02;
      if (wert > best) { best = wert; bx = px; bz = pz; }
    }
    if (best < 0.12) return null;
    const bahn = [[bx, bz]];
    for (let i = 0; i < 26; i++) {
      const gx = this.h(bx + 1, bz) - this.h(bx - 1, bz), gz = this.h(bx, bz + 1) - this.h(bx, bz - 1), l = Math.hypot(gx, gz);
      if (l < 0.1 || this.h(bx, bz) < -1.5) break;
      bx -= gx / l; bz -= gz / l;
      bahn.push([bx, bz]);
    }
    return bahn.length > 4 ? bahn : null;
  }
  // Oben wird abgetragen, unten aufgeschüttet
  rutschen(bahn, r) {
    this.bewuchs();      // vorher festhalten, wo Bäume und Felsen stehen
    const n = bahn.length - 1;
    const delta = new Map();
    bahn.forEach(([x, z], k) => {
      const t = k / n, menge = t < 0.5 ? -1.1 * Math.cos(t * Math.PI) : 1.0 * Math.sin((t - 0.5) * Math.PI);
      for (let j = Math.floor(z + HALB - r); j <= z + HALB + r; j++) for (let i = Math.floor(x + HALB - r); i <= x + HALB + r; i++) {
        if (i < 0 || j < 0 || i >= HN || j >= HN) continue;
        const d = Math.hypot(i - HALB - x, j - HALB - z) / r;
        if (d >= 1) continue;
        const w = menge * (1 - d * d), q = j * HN + i, alt = delta.get(q) || 0;
        if (Math.abs(w) > Math.abs(alt)) delta.set(q, w);
      }
    });
    for (const [q, w] of delta) this.hoehe[q] += w * 2;
  }

  kraterSchlagen(x, z, r, merken = true) {
    this.bewuchs();
    const tief = r * 0.42;
    const i0 = Math.max(0, Math.floor(x + HALB - r * 1.6)), i1 = Math.min(HN - 1, Math.ceil(x + HALB + r * 1.6));
    const j0 = Math.max(0, Math.floor(z + HALB - r * 1.6)), j1 = Math.min(HN - 1, Math.ceil(z + HALB + r * 1.6));
    for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) {
      const roh = Math.hypot(i - HALB - x, j - HALB - z) / r, gross = klemme((r - 6) / 5);
      const a = Math.atan2(j - HALB - z, i - HALB - x), d = roh * (1 + gross * (fbm(Math.cos(a) * 2 + 7, Math.sin(a) * 2 + 3, 77, 3) - 0.5) * 0.3);
      // große Krater: flacher Boden, Terrassen, Zentralberg und ein zerrissener Wall
      if (d < 1) this.hoehe[j * HN + i] -= tief * (gross ? mische(1 - d * d, weich(1, 0.5, d) * 0.92 + 0.08 * Math.sin(d * 22) * weich(0.4, 0.7, d) - 0.4 * Math.exp(-d * d * 60), gross) : 1 - d * d);
      else if (d < 1.6) this.hoehe[j * HN + i] += tief * 0.35 * Math.sin((d - 1) / 0.6 * Math.PI) * (1 + gross * (fbm(i * 0.5, j * 0.5, 31, 3) - 0.5));
    }
    if (merken) { this.krater.push({ x, z, r }); this.version = (this.version || 0) + 1; this.grenzenNeu(this.gruen); }
  }
}
