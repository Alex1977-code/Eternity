// Reproduzierbarer Zufall: gleicher Startwert, gleiche Welt. Der Zustand ist speicherbar.
export class Zufall {
  constructor(saat = 1) { this.s = saat >>> 0; }
  zahl() {
    let t = (this.s = (this.s + 0x6d2b79f5) >>> 0);
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  }
  bereich(a, b) { return a + (b - a) * this.zahl(); }
  ganz(n) { return Math.floor(this.zahl() * n); }
  wahl(liste) { return liste[this.ganz(liste.length)]; }
  chance(p) { return this.zahl() < p; }
  normal() {
    const u = 1 - this.zahl();
    return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * this.zahl());
  }
}

export const klemme = (x, a = 0, b = 1) => (x < a ? a : x > b ? b : x);
export const mische = (a, b, t) => a + (b - a) * t;
export const weich = (a, b, x) => { const t = klemme((x - a) / (b - a)); return t * t * (3 - 2 * t); };

function hash2(ix, iz, saat) {
  let h = Math.imul(ix, 374761393) ^ Math.imul(iz, 668265263) ^ Math.imul(saat, 1274126177);
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}
export function rauschen(x, z, saat) {
  const ix = Math.floor(x), iz = Math.floor(z);
  let fx = x - ix, fz = z - iz;
  fx = fx * fx * fx * (fx * (fx * 6 - 15) + 10);
  fz = fz * fz * fz * (fz * (fz * 6 - 15) + 10);
  return mische(
    mische(hash2(ix, iz, saat), hash2(ix + 1, iz, saat), fx),
    mische(hash2(ix, iz + 1, saat), hash2(ix + 1, iz + 1, saat), fx), fz);
}
export function fbm(x, z, saat, oktaven = 5) {
  let s = 0, a = 0.5, n = 0;
  for (let i = 0; i < oktaven; i++) { s += a * rauschen(x, z, saat + i * 17); n += a; a *= 0.5; x *= 2.03; z *= 2.03; }
  return s / n;
}
