// Unterbau für Bauten am Hang. Ein Haus steht waagerecht auf Höhe seiner Tür, das Gelände fällt darunter weg. Damit nichts in der Luft hängt,
// reicht auf der Talseite eine begrünte Böschung (Stamm) oder Mauerwerk (ab dem Dorf, erst Feldsteine) bis in den Boden. Auf ebenem Grund kommt nichts dazu.
import * as THREE from 'three';
import { teil, M } from './formen.js';
import { PLATZ } from './stadtbauten.js';
import { umriss } from '../sim/umriss.js';

export const TIEFEN = [0.2, 0.4, 0.65, 0.95, 1.3, 1.75, 2.4, 3.2], OBEN = -0.025;      // Tiefen im Maß des Baus: wenige Stufen, damit wenige Formen genügen
const ECKEN = 32, EBEN = new Set(['feld', 'vieh', 'park', 'feuer', 'hafen', 'windrad']), stufeVon = (b) => Math.max(0, Math.min(7, b.stufe | 0));
// Rechteck des Baus im eigenen Maß [x0, z0, x1, z1]
export function flaeche(b) { const u = umriss(b); if (u) return u.map((q) => q / 20); const r = PLATZ[b.typ] ?? 1.1; return [-r, -r, r, r]; }
// Randpunkt i des Unterbaus, um t nach außen. Erde rundet die Ecken stark, Mauerwerk kaum
function rand(f, erde, i, t) {
  const a = (i + 0.5) / ECKEN * Math.PI * 2, c = Math.cos(a), s = Math.sin(a), e = erde ? 0.72 : 0.16, w = (q) => Math.sign(q) * Math.abs(q) ** e;
  return [(f[0] + f[2]) / 2 + w(c) * ((f[2] - f[0]) / 2 + t), (f[1] + f[3]) / 2 + w(s) * ((f[3] - f[1]) / 2 + t)];
}
const auslauf = (erde, tief) => (erde ? 0.16 + 0.75 * tief : 0.05 + 0.05 * tief);
const lagenErde = (T) => [[0, 0.03], [-0.03, 0.1], [-0.12 * T - 0.04, 0.15 + 0.12 * T], [-T * 0.5, 0.16 + 0.4 * T], [-T, auslauf(true, T)]];      // [Höhe, wie weit außen]
// Wie tief muss der Unterbau reichen, wenn der Bau in der Höhe y steht? -1: keiner nötig, sonst Nummer in TIEFEN
export function tiefe(welt, b, y, gr) {
  if (EBEN.has(b.typ)) return -1; const f = flaeche(b), erde = stufeVon(b) < 1, c = Math.cos(b.rot), s = Math.sin(b.rot);
  const luft = (t) => { let l = 0; for (let i = 0; i < ECKEN; i++) { const [u, v] = rand(f, erde, i, t), x = u * gr, z = v * gr; l = Math.max(l, y - welt.h(b.x + x * c + z * s, b.z + z * c - x * s)); } return l / gr; };
  if (luft(0) < 0.06) return -1; for (let k = 0; k < TIEFEN.length; k++) if (luft(auslauf(erde, TIEFEN[k])) + 0.06 < TIEFEN[k]) return k; return TIEFEN.length - 1;
}
// Auf der Böschung steht man, statt darin zu versinken: ihre Höhe über dem Gelände für Figuren, je 2-Meter-Zelle nachgeschlagen. Mauerwerk zählt nicht, daran geht man vorbei
const KARTE = new Map(), zelle = (x, z) => Math.floor(x / 2) * 512 + Math.floor(z / 2);
export function merke(liste) {
  KARTE.clear(); for (const [b, k, y, gr] of liste) { if (k < 0 || stufeVon(b) > 0) continue; const f = flaeche(b), e = { x: b.x, z: b.z, c: Math.cos(b.rot), s: Math.sin(b.rot), y, gr, f, T: TIEFEN[k] }, r = Math.hypot(Math.max(-f[0], f[2]), Math.max(-f[1], f[3])) * gr + auslauf(true, e.T) * gr + 0.1;
    for (let i = Math.floor((b.x - r) / 2); i <= Math.floor((b.x + r) / 2); i++) for (let j = Math.floor((b.z - r) / 2); j <= Math.floor((b.z + r) / 2); j++) { const q = i * 512 + j, l = KARTE.get(q); if (l) l.push(e); else KARTE.set(q, [e]); } }
}
export function hangHoehe(x, z) {
  const l = KARTE.get(zelle(x, z)); if (!l) return -99; let h = -99;
  for (const { x: bx, z: bz, c, s, y, gr, f, T } of l) {
    const dx = (x - bx) / gr, dz = (z - bz) / gr, u = dx * c - dz * s - (f[0] + f[2]) / 2, v = dx * s + dz * c - (f[1] + f[3]) / 2, a = (f[2] - f[0]) / 2, b = (f[3] - f[1]) / 2;
    // t: wie weit die Stelle außerhalb liegt, nach derselben Superellipse wie rand()
    let t0 = -0.5, t1 = auslauf(true, T) + 0.1; const drin = (t) => (Math.abs(u) / (a + t)) ** (2 / 0.72) + (Math.abs(v) / (b + t)) ** (2 / 0.72) <= 1; if (!drin(t1)) continue; for (let i = 0; i < 9; i++) { const m = (t0 + t1) / 2; if (drin(m)) t1 = m; else t0 = m; }
    const L = lagenErde(T); let i = 0; while (i < L.length - 1 && L[i + 1][1] < t1) i++; const [y0, r0] = L[i], [y1, r1] = L[Math.min(L.length - 1, i + 1)]; h = Math.max(h, y + (OBEN + (r1 > r0 ? y0 + (y1 - y0) * Math.max(0, Math.min(1, (t1 - r0) / (r1 - r0))) : y1)) * gr);
  }
  return h;
}
export const name = (b, k) => `unterbau${stufeVon(b) < 1 ? 'E' : 'M'}${Math.min(2, stufeVon(b) >> 1)}.${flaeche(b).map((q) => Math.round(q * 20)).join(',')}.${k}`;
export function form(b, k) {
  const erde = stufeVon(b) < 1, f = flaeche(b), T = TIEFEN[k], lagen = erde ? lagenErde(T) : [[0, 0.05], [-0.09, 0.05], [-0.09, 0.02], [-T, auslauf(false, T)]];
  const p = [], ix = [], n = ECKEN; lagen.forEach(([y, t], l) => { for (let i = 0; i < n; i++) { const w = erde && l ? 0.045 * Math.sin(i * 1.9 + f[0] * 9 + l * 2.3) + 0.03 * Math.sin(i * 3.7 + l) : 0, [x, z] = rand(f, erde, i, t + w); p.push(x, OBEN + y, z); } });
  const mitte = p.push((f[0] + f[2]) / 2, OBEN, (f[1] + f[3]) / 2) / 3 - 1, deckel = [];
  for (let i = 0; i < n; i++) { const j = (i + 1) % n; deckel.push(mitte, j, i); for (let l = 0; l < lagen.length - 1; l++) { const a = l * n + i, d = l * n + j; (erde && l < 1 ? deckel : ix).push(a, d, a + n, d, d + n, a + n); } }
  const netz = (nr) => { let g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array(p.length / 3 * 2), 2)); g.setIndex(nr); if (!erde) g = g.toNonIndexed(); g.computeVertexNormals(); return g; };
  if (erde) return [teil(netz(deckel), '#a59676', { m: M.erde, fest: true }), teil(netz(ix), '#8d8d7c', { m: M.rasen, fest: true })];
  return [teil(netz([...deckel, ...ix]), ['#9a8d74', '#978b77', '#8d8a83', '#8d8a83'][stufeVon(b) >> 1], { m: M.stein, fest: true })];
}
