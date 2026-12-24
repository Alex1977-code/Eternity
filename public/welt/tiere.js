// Echse, Meerestiere und Vögel. In Metern, Blick nach +z; Laufende stehen auf y = 0, Schwimmende und Fliegende liegen um y = 0.
// Glatte Leiber entstehen aus gespannten Ringen (Spanten wie beim Schiffsbau): Das gibt scharfe Flossen, einzelne Federn und echte
// Mäuler mit wenigen Dreiecken. Wo Glieder weich ineinander fließen (Echse, Krake), werden Volumen verschmolzen wie in koerper.js.
import * as THREE from 'three';
import { verbinde } from './koerper.js';
import { GUETE } from './guete.js';
import { U } from './gemeinsam.js';

const { sin, cos, abs, min, max, PI, hypot, sqrt, exp, atan2, round, floor, ceil } = Math;
const zahl = (n, klein = 3) => max(klein, round(n / GUETE.fein)), stufe = (a, b, x) => { const t = max(0, min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); }, mix = (a, b, t) => a + (b - a) * t;
const F = new THREE.Color(), LIN = new Map();
const L = (h) => { if (!LIN.has(h)) { F.set(h); LIN.set(h, [F.r, F.g, F.b]); } return LIN.get(h); };
const fmix = (a, b, t) => [mix(a[0], b[0], t), mix(a[1], b[1], t), mix(a[2], b[2], t)];
const plus = (a, b, s = 1) => [a[0] + b[0] * s, a[1] + b[1] * s, a[2] + b[2] * s], minus = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], zwischen = (a, b, t) => fmix(a, b, t);
const kreuz = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], punkt = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const norm = (a) => { const l = hypot(a[0], a[1], a[2]) || 1; return [a[0] / l, a[1] / l, a[2] / l]; };
// Glatte Kurve durch Stützwerte [x, a, b, …], die nie über sie hinausschießt
function kurve(st) {
  const r = [...st].sort((a, b) => a[0] - b[0]), n = r.length, m = r[0].length - 1, st1 = (i, k) => (r[i + 1][k] - r[i][k]) / (r[i + 1][0] - r[i][0] || 1e-9);
  const T = r.map((_, i) => Array.from({ length: m }, (_, k) => { if (!i) return st1(0, k + 1); if (i === n - 1) return st1(n - 2, k + 1); const a = st1(i - 1, k + 1), b = st1(i, k + 1); return a * b <= 0 ? 0 : 2 * a * b / (a + b); }));
  return (x) => {
    let i = 0; while (i < n - 2 && x > r[i + 1][0]) i++;
    const h = r[i + 1][0] - r[i][0] || 1e-9, t = max(0, min(1, (x - r[i][0]) / h)), t2 = t * t, t3 = t2 * t;
    return T[i].map((_, k) => (2 * t3 - 3 * t2 + 1) * r[i][k + 1] + (t3 - 2 * t2 + t) * h * T[i][k] + (3 * t2 - 2 * t3) * r[i + 1][k + 1] + (t3 - t2) * h * T[i + 1][k]);
  };
}

// Sammelt alle Flächen eines Tiers. aG2 = (u, v, Zone, frei) geht an die Hautzeichnung weiter, aG1 an die Bewegung.
// Die Zone muss in einer Hülle gleich bleiben, weil sie zwischen den Ecken gemittelt wird; weiche Übergänge laufen über u, v und frei.
const HAUT = 0, AUGE = 1, FLOSSE = 2, HORN = 3, FEDER = 4, GEFIEDER = 5, NAPF = 7, PANZER = 8, BAUCH = 9;
class Stapel {
  constructor() { this.p = []; this.n = []; this.c = []; this.a = []; this.g = []; this.h = []; this.i = []; }
  // eig.f(Punkt) -> { f: Farbe, ton: Anteil der Instanzfarbe, hell: deren Helligkeit (sonst wie f), z: Zone, a, b, w: Flächenwerte, g2: ersetzt aG2, art: aArt.y }
  huelle(ringe, eig) {
    const { offen = false, kappen = offen ? [0, 0] : [1, 1], g1 = [0, 0, 29, 0], oben = null } = eig, R = ringe.length, M = ringe[0].length, P = [], uv = [], I = [], J = offen ? M - 1 : M, von = this.p.length / 3;
    for (let i = 0; i < R; i++) for (let j = 0; j < M; j++) { P.push(ringe[i][j]); uv.push([i / (R - 1), j / J]); }
    for (let i = 0; i < R - 1; i++) for (let j = 0; j < J; j++) { const a = i * M + j, b = i * M + (j + 1) % M, c = a + M, d = b + M; if ((i + j) & 1) I.push(a, b, d, a, d, c); else I.push(a, b, c, b, d, c); }
    for (const [k, i] of [[0, 0], [1, R - 1]]) if (kappen[k]) { const r = ringe[i], m = [0, 0, 0]; for (const q of r) { m[0] += q[0] / M; m[1] += q[1] / M; m[2] += q[2] / M; } P.push(m); uv.push([k, 0.5]); for (let j = 0; j < J; j++) { const a = i * M + j, b = i * M + (j + 1) % M; if (k) I.push(a, b, P.length - 1); else I.push(b, a, P.length - 1); } }
    const N = P.map(() => [0, 0, 0]), o0 = P[0], voll = []; let vol = 0;
    for (let t = 0; t < I.length; t += 3) { const a = P[I[t]], b = P[I[t + 1]], c = P[I[t + 2]], k = kreuz(minus(b, a), minus(c, a)); if (abs(k[0]) + abs(k[1]) + abs(k[2]) < 1e-12) continue; voll.push(I[t], I[t + 1], I[t + 2]);      // zusammengefallene Dreiecke an Spitzen entfallen
      vol += oben ? punkt(k, oben) : punkt(k, minus(a, o0)); for (let e = 0; e < 3; e++) { const q = N[I[t + e]]; q[0] += k[0]; q[1] += k[1]; q[2] += k[2]; } }
    // Punkte am selben Ort teilen sich die Außenrichtung, sonst stünde dort eine Kante
    if (eig.schweiss) { const m = new Map(); P.forEach((q, i) => { const k = q.map((w) => round(w * 1e4)).join(); if (m.has(k)) { const a = m.get(k), b = N[i]; a[0] += b[0]; a[1] += b[1]; a[2] += b[2]; N[i] = a; } else m.set(k, N[i]); }); }
    const um = vol < 0 ? -1 : 1;
    for (let q = 0; q < P.length; q++) {
      if (!N[q][0] && !N[q][1] && !N[q][2]) N[q] = [0, um, 0]; const [x, y, z] = P[q], l = hypot(...N[q]) * um, e = { x, y, z, nx: N[q][0] / l, ny: N[q][1] / l, nz: N[q][2] / l, u: uv[q][0], v: uv[q][1], nr: q }, o = typeof eig.f === 'function' ? eig.f(e) : eig.f, ton = o.ton || 0, g = typeof g1 === 'function' ? g1(e) : g1;
      this.p.push(x, y, z); this.n.push(e.nx, e.ny, e.nz); this.c.push(o.f[0] * (1 - ton), o.f[1] * (1 - ton), o.f[2] * (1 - ton)); this.a.push(ton * (o.hell ?? max(...o.f)), o.art || 0, 0); this.g.push(g[0], g[1], g[2], g[3]);
      if (o.g2) this.h.push(...o.g2); else this.h.push(o.a ?? e.u, o.b ?? e.v, o.z || 0, o.w || 0);
    }
    for (let t = 0; t < voll.length; t += 3) this.i.push(von + voll[t], von + voll[t + (um > 0 ? 1 : 2)], von + voll[t + (um > 0 ? 2 : 1)]);
    return this;
  }
  netz() {
    const g = new THREE.BufferGeometry(), s = (k, a, n) => g.setAttribute(k, new THREE.BufferAttribute(new Float32Array(a), n));
    s('position', this.p, 3); s('normal', this.n, 3); s('color', this.c, 3); s('aArt', this.a, 3); s('aG1', this.g, 4); s('aG2', this.h, 4); g.setIndex(this.i); return g;
  }
}
// Ringe eines Leibs längs der z-Achse. Spanten [z, Mitte y, halbe Breite, Höhe oben, Höhe unten]; wo Spanten dicht stehen, wird das Netz fein.
const eck = (w, e) => (w < 0 ? -1 : 1) * abs(w) ** e;
function leib(st, n, m, e = 1) {
  const s = [...st].sort((a, b) => b[0] - a[0]), k = kurve(s); n = zahl(n, 6); m = zahl(m, 8); m += m % 2;
  return Array.from({ length: n + 1 }, (_, i) => { const t = i / n * (s.length - 1), a = min(s.length - 2, floor(t)), z = mix(s[a][0], s[a + 1][0], t - a), [y, w, ho, hu] = k(z); return Array.from({ length: m }, (_, j) => { const a = j / m * 2 * PI, c = eck(cos(a), e), q = eck(sin(a), e); return [w * c, y + (q > 0 ? ho : hu) * q, z]; }); });
}
// Rohr längs eines Pfads (Punktliste), Halbmesser r(t) oder [quer, hoch]; gibt Ringe und mitgeführte Achsen zurück
function rohr(pfad, r, m, hoch = [0, 1, 0]) {
  const achsen = []; let o = hoch;
  const ringe = pfad.map((p, i) => {
    const t = norm(minus(pfad[min(i + 1, pfad.length - 1)], pfad[max(i - 1, 0)])); o = norm(plus(o, t, -punkt(o, t))); const q = kreuz(t, o), w = r(i / (pfad.length - 1)), [a, b] = Array.isArray(w) ? w : [w, w];
    achsen.push({ p, t, o, q });
    return Array.from({ length: m }, (_, j) => { const w = j / m * 2 * PI; return plus(plus(p, q, cos(w) * a), o, sin(w) * b); });
  });
  return { ringe, achsen };
}
const bahn = (st, n) => { const k = kurve(st.map((p, i) => [i, ...p])); return Array.from({ length: n + 1 }, (_, i) => k(i / n * (st.length - 1))); };
// Flosse oder Flügelarm mit Tragflächenprofil. Schnitte [s, Vorderkante xyz, Hinterkante xyz, halbe Dicke]
function flosse(st, n, K, x = 1, formung = null) {
  const k = kurve(st); n = zahl(n, 4); K = zahl(K, 3);
  const s = Array.from({ length: n + 1 }, (_, i) => { const t = 1 - (1 - i / n) ** 1.35; return { t, w: k(t) }; });
  return s.map(({ t, w }, i) => {
    const v = [w[0] * x, w[1], w[2]], h = [w[3] * x, w[4], w[5]], a = s[max(0, i - 1)].w, b = s[min(n, i + 1)].w; if (formung) formung(v, h, t);
    const sp = [(b[0] + b[3] - a[0] - a[3]) * x, b[1] + b[4] - a[1] - a[4], b[2] + b[5] - a[2] - a[5]], N = norm(kreuz(sp, minus(h, v))), r = [];
    const ecke = (c, seite) => { const d = w[6] * 10 * (0.2969 * sqrt(c) - 0.126 * c - 0.3516 * c * c + 0.2843 * c ** 3 - 0.1036 * c ** 4) * seite; r.push(plus(zwischen(v, h, c), N, d)); };
    for (let q = 0; q <= K; q++) ecke((1 - cos(PI * q / K)) / 2, 1); for (let q = K - 1; q > 0; q--) ecke((1 - cos(PI * q / K)) / 2, -1);
    return r;
  });
}
const misch = (f, t) => ({ f, ton: 1 - t, hell: 1 });      // t = Anteil der festen Farbe, der Rest ist Instanzfarbe
const tiefeVon = (v) => 1 - abs(1 - 2 * v);      // Lage zwischen Vorder- und Hinterkante aus dem Umlauf des Profils
// Halbkugel als Auge; die Zeichnung malt Pupille und Iris, schlitz = 1: waagerechte Pupille
function auge(S, p, hin, r, farbe, { schlitz = 0, lid = null, lidR = 0.2, g1, flach = 0.8 } = {}) {
  const d = norm(hin), q = norm(kreuz([0, 1, 0], d)), o = kreuz(d, q), n = zahl(5, 4), m = zahl(14, 8), ringe = [];
  for (let i = 0; i <= n; i++) { const w = 0.06 + i / n * 1.55; ringe.push(Array.from({ length: m }, (_, j) => { const a = j / m * 2 * PI; return plus(plus(plus(p, q, sin(w) * cos(a) * r), o, sin(w) * sin(a) * r), d, (cos(w) - 0.25) * r * flach); })); }
  S.huelle(ringe, { kappen: [1, 0], oben: d, g1, f: (e) => { const l = minus([e.x, e.y, e.z], p); return { f: L(farbe), a: punkt(l, q) / r, b: punkt(l, o) / r, z: AUGE, w: schlitz, art: 1 }; } });
  if (!lid) return;
  const m2 = zahl(16, 8), kr = Array.from({ length: m2 }, (_, j) => { const a = j / m2 * 2 * PI, mi = plus(plus(p, q, cos(a) * r * 1.02), o, sin(a) * r * 0.94), raus = plus([q[0] * cos(a), q[1] * cos(a), q[2] * cos(a)], o, sin(a)); return Array.from({ length: 5 }, (_, i) => { const w = i / 5 * 2 * PI; return plus(plus(mi, raus, cos(w) * r * lidR), d, sin(w) * r * lidR * 1.3); }); }); kr.push(kr[0]); S.huelle(kr, { kappen: [0, 0], g1, f: lid });
}
// Zahn, Kralle, Stachel
function spitze(S, a, b, r, farbe, { m = 5, g1, flach = 1, quer = [1, 0, 0], ton = 0, z = HORN, g2 = null, krumm = 0, art = 3 } = {}) {
  const t = norm(minus(b, a)), q = norm(plus(quer, t, -punkt(quer, t))), o = kreuz(t, q), ringe = (krumm ? [0, 0.4, 0.75] : [0]).map((s) => { const c = plus(zwischen(a, b, s), [0, 1, 0], krumm * sin(s * PI)); return Array.from({ length: m }, (_, j) => { const w = j / m * 2 * PI; return plus(plus(c, q, cos(w) * r * (1 - s * 0.8)), o, sin(w) * r * flach * (1 - s * 0.8)); }); });
  ringe.push(Array.from({ length: m }, () => b)); S.huelle(ringe, { kappen: [0, 0], g1, f: { f: L(farbe), ton, z, art, g2 } });
}
// Einzelne Feder: dünne gewölbte Fahne um einen Schaft. p Ansatz, d Richtung, q Querrichtung, o oben
function feder(S, { p, d, q, o, l, b, f, g1, saat = 0, hebt = 0, krumm = 0.02, woelb = 0.12, spitz = 0.22, n = 5, m = 1, schmal = 0, roll = 0 }) {
  n = zahl(n, 3); const ringe = [], qq = plus([q[0] * cos(roll), q[1] * cos(roll), q[2] * cos(roll)], o, sin(roll));
  for (let i = 0; i <= n; i++) {
    const u = 1 - (1 - i / n) ** 1.25, sp = u > 1 - spitz ? sqrt(max(0, 1 - ((u - 1 + spitz) / spitz) ** 2)) * 0.92 + 0.08 : 1, w = b * 0.5 * mix(0.45, 1, stufe(0, 0.3, u)) * sp * (1 - schmal * stufe(0.45, 0.7, u)), c = plus(plus(p, d, l * u), o, l * (hebt * u * u + krumm * sin(u * PI)));
    ringe.push(Array.from({ length: 2 * m + 1 }, (_, j) => { const v = j / m - 1; return plus(plus(c, qq, v * w), o, -v * v * w * woelb); }));
  }
  S.huelle(ringe, { offen: true, oben: o, g1, f: (e) => { const v = e.v * 2 - 1, u = 1 - (1 - e.u) ** 1.25, r = f(u, v); return { ...r, a: u, b: v, z: FEDER, w: saat }; } });
}

// Weich verschmolzene Volumen wie netzAus, aber jedes Volumen prägt nur seine Umgebung. Das ist um ein Vielfaches schneller, deshalb sind feine Zellen bezahlbar.
function abstand(t, x, y, z) {
  const s = t.s; let px = x - t.a[0], py = y - t.a[1], pz = z - t.a[2], bx = t.b[0] - t.a[0], by = t.b[1] - t.a[1], bz = t.b[2] - t.a[2], m = 1;
  if (s) { px /= s[0]; py /= s[1]; pz /= s[2]; bx /= s[0]; by /= s[1]; bz /= s[2]; m = min(s[0], s[1], s[2]); }
  const bb = bx * bx + by * by + bz * bz, h = bb ? max(0, min(1, (px * bx + py * by + pz * bz) / bb)) : 0, dx = px - bx * h, dy = py - by * h, dz = pz - bz * h;
  return (sqrt(dx * dx + dy * dy + dz * dz) - (t.r + (t.r2 - t.r) * h)) * m;
}
const feld = (x, y, z, nah) => { let d = 1e3; for (const t of nah) { const e = abstand(t, x, y, z), h = t.k - abs(d - e); d = min(d, e) - (h > 0 ? h * h * 0.25 / t.k : 0); } return d; };
const ganz = (t) => ({ b: t.a, r2: t.r, k: 0.03, f: '#ffffff', ton: 0, ...t });
// Tastet von p aus in Richtung d die Haut ab: So sitzen Augen und Kämme genau auf der Fläche
const taste = (roh) => { const T = roh.map(ganz); return (p, d) => { const n = norm(d); let q = p; for (let i = 0; i < 40; i++) { const w = feld(...q, T); if (abs(w) < 1e-5) break; q = plus(q, n, -w * 0.8); } return q; }; };
function masse(roh, zelle, { zMin = -1e9, zMax = 1e9 } = {}) {
  zelle *= GUETE.fein;
  const alle = roh.map((t) => { const q = ganz(t), rand = q.k + zelle * 4, r = (i) => max(q.r, q.r2) * (q.s ? q.s[i] : 1) + rand; q.rgb = L(q.f); q.lo = [0, 1, 2].map((i) => min(q.a[i], q.b[i]) - r(i)); q.hi = [0, 1, 2].map((i) => max(q.a[i], q.b[i]) + r(i)); return q; });
  const teile = alle.filter((t) => t.hi[2] > zMin && t.lo[2] < zMax), lo = [0, 1, 2].map((i) => min(...teile.map((t) => t.lo[i] + t.k))), hi = [0, 1, 2].map((i) => max(...teile.map((t) => t.hi[i] - t.k))); lo[2] = max(lo[2], zMin); hi[2] = min(hi[2], zMax);
  const G = [0, 1, 2].map((i) => ceil((hi[i] - lo[i]) / zelle) + 1), [nx, ny, nz] = G, s1 = nx, s2 = nx * ny, W = new Float32Array(nx * ny * nz).fill(1e3);
  for (const t of teile) {
    const v = [0, 1, 2].map((i) => max(0, floor((t.lo[i] - lo[i]) / zelle))), b = [0, 1, 2].map((i) => min(G[i] - 1, ceil((t.hi[i] - lo[i]) / zelle))), k4 = 0.25 / t.k;
    for (let k = v[2]; k <= b[2]; k++) for (let j = v[1]; j <= b[1]; j++) for (let i = v[0], q = k * s2 + j * s1 + i; i <= b[0]; i++, q++) { const e = abstand(t, lo[0] + i * zelle, lo[1] + j * zelle, lo[2] + k * zelle), d = W[q], h = t.k - abs(d - e); W[q] = min(d, e) - (h > 0 ? h * h * k4 : 0); }
  }
  const nr = new Int32Array(W.length).fill(-1), P = [], idx = [], schritt = [1, s1, s2], KA = [];
  for (let a = 0; a < 3; a++) for (let u = 0; u < 2; u++) for (let v = 0; v < 2; v++) { const p = a === 0 ? [0, u, v] : a === 1 ? [u, 0, v] : [u, v, 0]; KA.push({ a, p, o: p[0] + p[1] * s1 + p[2] * s2, s: schritt[a] }); }
  for (let k = 0; k < nz - 1; k++) for (let j = 0; j < ny - 1; j++) for (let i = 0; i < nx - 1; i++) {
    const q = k * s2 + j * s1 + i, w0 = W[q] < 0;
    if (W[q + 1] < 0 === w0 && W[q + s1] < 0 === w0 && W[q + s1 + 1] < 0 === w0 && W[q + s2] < 0 === w0 && W[q + s2 + 1] < 0 === w0 && W[q + s2 + s1] < 0 === w0 && W[q + s2 + s1 + 1] < 0 === w0) continue;
    const s = [0, 0, 0]; let m = 0; for (const e of KA) { const wa = W[q + e.o], wb = W[q + e.o + e.s]; if (wa < 0 === wb < 0) continue; s[0] += e.p[0]; s[1] += e.p[1]; s[2] += e.p[2]; s[e.a] += wa / (wa - wb); m++; }
    nr[q] = P.length / 3; P.push(lo[0] + (i + s[0] / m) * zelle, lo[1] + (j + s[1] / m) * zelle, lo[2] + (k + s[2] / m) * zelle);
  }
  const vier = (a, b, c, d) => { if (a >= 0 && b >= 0 && c >= 0 && d >= 0) idx.push(a, b, c, a, c, d); };
  for (let k = 0; k < nz - 1; k++) for (let j = 0; j < ny - 1; j++) for (let i = 0; i < nx - 1; i++) {
    const q = k * s2 + j * s1 + i, w = W[q] < 0;
    if (j && k && w !== W[q + 1] < 0) vier(nr[q - s1 - s2], nr[q - s2], nr[q], nr[q - s1]); if (i && k && w !== W[q + s1] < 0) vier(nr[q - 1 - s2], nr[q - 1], nr[q], nr[q - s2]); if (i && j && w !== W[q + s2] < 0) vier(nr[q - 1 - s1], nr[q - s1], nr[q], nr[q - 1]);
  }
  const N = P.length / 3, nor = new Float32Array(N * 3), col = new Float32Array(N * 3), art = new Float32Array(N * 3), g1 = new Float32Array(N * 4), g2 = new Float32Array(N * 4), e = zelle * 0.5;
  for (let q = 0; q < N; q++) {
    let x = P[q * 3], y = P[q * 3 + 1], z = P[q * 3 + 2], gx, gy, gz; const nah = teile.filter((t) => x > t.lo[0] && x < t.hi[0] && y > t.lo[1] && y < t.hi[1] && z > t.lo[2] && z < t.hi[2]);
    // Erst auf die wahre Fläche rücken, dann die Außenrichtung dort messen: So bleibt das Netz auch bei groben Zellen glatt
    for (let u = 0; u < 2; u++) { gx = feld(x + e, y, z, nah) - feld(x - e, y, z, nah); gy = feld(x, y + e, z, nah) - feld(x, y - e, z, nah); gz = feld(x, y, z + e, nah) - feld(x, y, z - e, nah); const l = hypot(gx, gy, gz) || 1; gx /= l; gy /= l; gz /= l; if (!u) { const d = max(-zelle * 0.4, min(zelle * 0.4, feld(x, y, z, nah))); x -= gx * d; y -= gy * d; z -= gz * d; } }
    P[q * 3] = x; P[q * 3 + 1] = y; P[q * 3 + 2] = z; nor[q * 3] = gx; nor[q * 3 + 1] = gy; nor[q * 3 + 2] = gz;
    let s = 1e-12, r = 0, gr = 0, bl = 0, ton = 0, b1 = 0, b2 = 0, h1 = null, h2 = null, w1 = 0, w2 = 0;
    for (const t of nah) { const w = exp(-abs(abstand(t, x, y, z)) / (zelle * 0.6)), fest = w * (1 - t.ton); s += w; r += t.rgb[0] * fest; gr += t.rgb[1] * fest; bl += t.rgb[2] * fest; ton += t.ton * w * max(...t.rgb); if (t.g1) { w1 += w; if (w > b1) { b1 = w; h1 = t.g1; } } if (t.g2) { w2 += w; if (w > b2) { b2 = w; h2 = t.g2; } } }
    const tief = max(0.5, min(1, 0.5 + feld(x + gx * zelle * 3.5, y + gy * zelle * 3.5, z + gz * zelle * 3.5, nah) / (zelle * 3.5) * 0.5));
    col.set([r / s * tief, gr / s * tief, bl / s * tief], q * 3); art[q * 3] = ton / s * tief;
    if (h1) g1.set([h1[0], h1[1], h1[2] * w1 / s, h1[3]], q * 4); if (h2) g2.set([h2[0], h2[1], h2[2] * w2 / s, h2[3]], q * 4);
  }
  for (let i = 0; i < idx.length; i += 3) { const a = idx[i] * 3, b = idx[i + 1] * 3, c = idx[i + 2] * 3, ux = P[b] - P[a], uy = P[b + 1] - P[a + 1], uz = P[b + 2] - P[a + 2], vx = P[c] - P[a], vy = P[c + 1] - P[a + 1], vz = P[c + 2] - P[a + 2]; if ((uy * vz - uz * vy) * (nor[a] + nor[b] + nor[c]) + (uz * vx - ux * vz) * (nor[a + 1] + nor[b + 1] + nor[c + 1]) + (ux * vy - uy * vx) * (nor[a + 2] + nor[b + 2] + nor[c + 2]) < 0) { const t = idx[i + 1]; idx[i + 1] = idx[i + 2]; idx[i + 2] = t; } }
  const g = new THREE.BufferGeometry(), setze = (n, a, b) => g.setAttribute(n, new THREE.BufferAttribute(a, b));
  setze('position', new Float32Array(P), 3); setze('normal', nor, 3); setze('color', col, 3); setze('aArt', art, 3); setze('aG1', g1, 4); setze('aG2', g2, 4); g.setIndex(idx); return g;
}
const WEISS1 = [1, 1, 1];

// ---------- Weißer Hai, 4,2 m ----------
function hai() {
  const S = new Stapel(), g1 = [0, 0, 23, 0];
  const st = [[2.06, 0.03, 0.012, 0.012, 0.012], [2.03, 0.03, 0.062, 0.045, 0.04], [1.95, 0.03, 0.118, 0.088, 0.075], [1.82, 0.03, 0.18, 0.14, 0.118], [1.66, 0.028, 0.238, 0.195, 0.165], [1.5, 0.025, 0.288, 0.245, 0.215], [1.34, 0.02, 0.328, 0.29, 0.262], [1.16, 0.015, 0.362, 0.33, 0.31], [0.95, 0.01, 0.395, 0.37, 0.36], [0.7, 0, 0.425, 0.412, 0.41], [0.35, 0, 0.445, 0.45, 0.455], [0, 0, 0.43, 0.45, 0.455], [-0.4, 0, 0.375, 0.4, 0.405], [-0.8, 0.005, 0.285, 0.31, 0.31], [-1.15, 0.01, 0.192, 0.21, 0.205], [-1.42, 0.015, 0.135, 0.13, 0.125], [-1.62, 0.02, 0.118, 0.085, 0.08], [-1.78, 0.02, 0.085, 0.08, 0.072], [-1.92, 0.025, 0.03, 0.06, 0.05]];
  // Maulhöhle unter der Schnauze: Haut nach innen gezogen, darunter hängt der Unterkiefer. w = Anteil Maul
  const maul = (x, z) => stufe(0, 0.45, max(0, 1 - hypot((z - 1.36) / (z > 1.36 ? 0.27 : 0.12), x / 0.232)));
  const tiefe = new Map(), ringe = leib(st, 74, 36).map((r) => r.map(([x, y, z]) => { const m = y < 0.02 ? maul(x, z) : 0, p = [x, y + m * 0.17, z]; tiefe.set(p, m); return p; })), flach = ringe.flat();
  S.huelle(ringe, { g1, f: (e) => { const m = tiefe.get(flach[e.nr]) || 0; return { ...misch(L('#5a1c17'), m), z: HAUT, w: m }; } });
  const spant = kurve(st), boden = (x, z) => { const [y, w, , u] = spant(z); return y - u * sqrt(max(0, 1 - (x / w) ** 2)); };
  S.huelle(leib([[1.575, -0.246, 0.012, 0.01, 0.01], [1.555, -0.248, 0.07, 0.028, 0.03], [1.5, -0.253, 0.13, 0.036, 0.05], [1.42, -0.258, 0.182, 0.042, 0.068], [1.32, -0.256, 0.218, 0.056, 0.085], [1.2, -0.25, 0.236, 0.075, 0.1], [1.06, -0.25, 0.215, 0.08, 0.09], [0.9, -0.24, 0.12, 0.06, 0.06]], 16, 20), { g1, f: (e) => { const m = stufe(0.2, 0.6, e.ny) * stufe(1.1, 1.2, e.z); return { ...misch(L('#7a3a33'), m), z: HAUT, w: m }; } });
  for (let r = 0; r < 2; r++) for (let i = 0; i < 17 - r; i++) { // obere Zahnreihen, breit und dreieckig
    const a = (i + r * 0.5) / 16 * 2.7 - 1.35, x = sin(a) * (0.205 - r * 0.03), z = 1.345 + cos(a) * (0.235 - r * 0.03), y = boden(x, z) + 0.03 + r * 0.035, h = (r ? 0.045 : 0.06) * (1 - 0.5 * abs(a) / 1.35); spitze(S, [x, y, z], [x * 0.96, y - h, z - 0.012], h * 0.42, '#f3eee2', { m: 4, g1, flach: 0.35, quer: [cos(a), 0, -sin(a)] });
  }
  for (let i = 0; i < 14; i++) { const a = i / 13 * 2.5 - 1.25, x = sin(a) * 0.178, z = 1.325 + cos(a) * 0.215, y = -0.225; spitze(S, [x, y, z], [x * 0.97, y + 0.048, z + 0.004], 0.015, '#f3eee2', { m: 4, g1, flach: 0.5, quer: [cos(a), 0, -sin(a)] }); }
  // Flossen: w = helle Unterseite
  const haut = (unten) => (e) => ({ f: WEISS1, ton: 1, z: FLOSSE, w: unten ? stufe(0.1, -0.2, e.ny) : 0, a: tiefeVon(e.v), b: e.u }), setz = (st, n, K, x = 1, u = 0) => S.huelle(flosse(st, n, K, x), { g1, f: haut(u) });
  setz([[0, 0, 0.36, 0.5, 0, 0.36, -0.34, 0.052], [0.12, 0, 0.45, 0.36, 0, 0.45, -0.27, 0.036], [0.45, 0, 0.68, 0.06, 0, 0.665, -0.28, 0.024], [0.8, 0, 0.88, -0.2, 0, 0.845, -0.375, 0.013], [0.95, 0, 0.945, -0.315, 0, 0.915, -0.42, 0.007], [1, 0, 0.955, -0.375, 0, 0.94, -0.425, 0.002]], 12, 7);
  setz([[0, 0, 0.2, -1.0, 0, 0.17, -1.14, 0.016], [0.6, 0, 0.275, -1.09, 0, 0.26, -1.2, 0.008], [1, 0, 0.29, -1.18, 0, 0.275, -1.25, 0.002]], 5, 4);
  setz([[0, 0, -0.17, -1.12, 0, -0.15, -1.24, 0.016], [0.6, 0, -0.25, -1.2, 0, -0.235, -1.3, 0.008], [1, 0, -0.27, -1.29, 0, -0.25, -1.35, 0.002]], 5, 4);
  // Schwanzflosse als eine Sichel von der unteren zur oberen Spitze
  setz([[0, 0, -0.6, -2.23, 0, -0.585, -2.27, 0.002], [0.08, 0, -0.53, -2.13, 0, -0.495, -2.235, 0.008], [0.24, 0, -0.3, -1.91, 0, -0.25, -2.1, 0.02], [0.36, 0, -0.1, -1.72, 0, -0.06, -1.99, 0.036], [0.44, 0, 0.02, -1.6, 0, 0.02, -1.96, 0.05], [0.52, 0, 0.14, -1.72, 0, 0.1, -1.985, 0.036], [0.7, 0, 0.42, -1.98, 0, 0.36, -2.165, 0.02], [0.88, 0, 0.67, -2.235, 0, 0.61, -2.35, 0.01], [0.92, 0, 0.71, -2.285, 0, 0.65, -2.42, 0.008], [1, 0, 0.76, -2.4, 0, 0.745, -2.44, 0.002]], 26, 6);
  for (const x of [1, -1]) {
    setz([[0, 0.3, -0.17, 0.66, 0.3, -0.2, 0.13, 0.06], [0.12, 0.42, -0.23, 0.56, 0.42, -0.245, 0.13, 0.042], [0.45, 0.76, -0.36, 0.27, 0.72, -0.37, -0.07, 0.026], [0.8, 1.08, -0.47, -0.06, 1.0, -0.475, -0.25, 0.014], [0.95, 1.19, -0.505, -0.21, 1.14, -0.508, -0.32, 0.007], [1, 1.215, -0.515, -0.29, 1.19, -0.515, -0.335, 0.002]], 12, 7, x, 1);
    setz([[0, 0.12, -0.27, -0.52, 0.1, -0.25, -0.78, 0.028], [0.6, 0.25, -0.36, -0.68, 0.2, -0.35, -0.86, 0.013], [1, 0.3, -0.39, -0.83, 0.26, -0.385, -0.92, 0.002]], 6, 5, x, 1);
    auge(S, [x * 0.232, 0.105, 1.6], [x, 0.12, 0.28], 0.034, '#14161a', { g1, lid: { f: L('#6d747a'), z: HAUT }, lidR: 0.16 });
    spitze(S, [x * 0.085, -0.04, 1.935], [x * 0.068, -0.055, 1.9], 0.016, '#14100f', { m: 6, g1, flach: 0.4 });
  }
  return S.netz();
}

// ---------- Buckelwal, 12 m ----------
function wal() {
  const S = new Stapel(), g1 = [0, 0, 24, 0], W = WEISS1;
  // Die Mitte y liegt im Kopf auf der Maulspalte: Darüber der flache Oberkiefer, darunter der breite Kehlsack
  const st = [[6.05, -0.3, 0.1, 0.04, 0.08], [5.98, -0.3, 0.34, 0.12, 0.2], [5.75, -0.27, 0.6, 0.2, 0.36], [5.3, -0.2, 0.86, 0.3, 0.6], [4.7, -0.1, 1.06, 0.42, 0.86], [4.0, 0.0, 1.2, 0.56, 1.1], [3.4, 0.02, 1.28, 0.72, 1.26], [2.95, -0.06, 1.32, 0.94, 1.28], [2.5, -0.12, 1.35, 1.12, 1.28], [1.8, -0.08, 1.38, 1.2, 1.32], [0.8, 0, 1.38, 1.22, 1.32], [-0.4, 0, 1.28, 1.2, 1.18], [-1.7, 0.02, 1.02, 1.04, 0.9], [-2.9, 0.06, 0.7, 0.8, 0.66], [-3.9, 0.08, 0.44, 0.6, 0.5], [-4.7, 0.08, 0.27, 0.43, 0.38], [-5.3, 0.06, 0.19, 0.28, 0.26], [-5.75, 0.04, 0.16, 0.14, 0.13], [-6.0, 0.03, 0.1, 0.05, 0.05]];
  const k = kurve(st), n = zahl(60, 30), mo = zahl(18, 10), mu = zahl(26, 14), spalt = (z) => 0.085 * stufe(2.95, 3.7, z) * (1 - stufe(5.85, 6.05, z) * 0.7), tief = (z) => stufe(2.9, 3.5, z) * (1 - stufe(5.7, 6.0, z)), schmal = (z) => 1 - 0.17 * stufe(2.7, 4.2, z);
  const punktAn = (z, w, oben = sin(w) >= 0) => { const [y, b, ho, hu] = k(z), c = cos(w), s = sin(w); return [b * (oben ? schmal(z) : 1) * eck(c, oben ? 0.82 : 0.9), y + (oben ? spalt(z) + ho * s : -spalt(z) * 0.6 + hu * s), z]; };
  // Flächenwerte: a = Lage quer (unten 0 bis 1, oben -0.3), w = Barten im Maulspalt
  const ringe = [], werte = [];
  for (let i = 0; i <= n; i++) {
    const t = i / n * (st.length - 1), a = min(st.length - 2, floor(t)), z = mix(st[a][0], st[a + 1][0], t - a), [y, b] = k(z), r = [], g = spalt(z), T = tief(z), ecke = (p, a, w) => { r.push(p); werte.push([a, w * T]); };
    for (let j = 0; j <= mo; j++) ecke(punktAn(z, j / mo * PI, true), -0.3, 0);
    const innen = (x, q, a) => ecke([x * b * schmal(z) * (1 - 0.2 * T), y + q, z], a, 1);
    innen(-1, g * 0.7, -0.3); innen(-1, -g * 0.5, 0); for (let j = 0; j <= mu; j++) ecke(punktAn(z, PI * (1 + j / mu), false), j / mu, 0); innen(1, -g * 0.5, 1); innen(1, g * 0.7, 1.3);
    ringe.push(r);
  }
  S.huelle(ringe, { g1, schweiss: true, f: (e) => { const q = werte[e.nr] || [-0.3, 0]; return { ...misch(L('#4a4238'), q[1]), z: HAUT, a: q[0], b: e.y, w: q[1] }; } });
  // Die typischen Knollen auf Oberkiefer und Kinn
  const knolle = (z, w, r) => {
    const p = punktAn(z, w), N0 = norm(kreuz(minus(punktAn(z, w + 0.02), p), minus(punktAn(z - 0.03, w), p))), N1 = punkt(N0, [p[0], p[1] - k(z)[0], 0]) < 0 ? N0.map((q) => -q) : N0, q = norm(kreuz(N1, [0.1, 0.2, 1])), o = kreuz(N1, q), m = zahl(8, 6);
    S.huelle([0, 1, 2].map((i) => Array.from({ length: m }, (_, j) => { const a = j / m * 2 * PI, s = [1.15, 0.8, 0.35][i] * r; return plus(plus(plus(p, q, cos(a) * s), o, sin(a) * s), N1, [-0.25, 0.3, 0.5][i] * r); })), { kappen: [0, 1], oben: N1, g1, f: { f: W, ton: 1, z: HAUT, a: -0.3, b: p[1], w: 0 } });
  };
  for (let i = 0; i < 7; i++) knolle(5.75 - i * 0.36, PI / 2, 0.075 - i * 0.003);
  for (const x of [1, -1]) {
    for (let i = 0; i < 8; i++) knolle(5.72 - i * 0.34, PI / 2 + x * (1.02 - i * 0.015), 0.07); for (let i = 0; i < 5; i++) knolle(5.5 - i * 0.5, PI / 2 + x * 0.5, 0.055); for (let i = 0; i < 7; i++) knolle(5.8 - i * 0.3, 1.5 * PI - x * (1.2 + (i % 2) * 0.1), 0.062);
    const haut = (a) => (e) => ({ f: W, ton: 1, z: FLOSSE, w: a + stufe(0.15, -0.25, e.ny), a: tiefeVon(e.v), b: e.u });   // w: 0 bis 1 Brustflosse, 2 bis 3 Fluke, jeweils oben nach unten
    // Brustflosse: ein Drittel der Körperlänge, Vorderkante mit Höckern
    S.huelle(flosse([[0, 1.05, -0.6, 2.75, 1.0, -0.66, 1.75, 0.2], [0.1, 1.4, -0.78, 2.6, 1.34, -0.8, 1.72, 0.14], [0.35, 2.4, -1.12, 2.12, 2.28, -1.14, 1.2, 0.1], [0.65, 3.5, -1.4, 1.35, 3.32, -1.42, 0.55, 0.07], [0.9, 4.35, -1.58, 0.5, 4.2, -1.6, 0.02, 0.035], [1, 4.62, -1.64, -0.02, 4.55, -1.64, -0.16, 0.006]], 30, 7, x, (v, h, t) => { const b = max(0, sin(t * 34)) ** 0.7 * 0.085 * stufe(0.06, 0.2, t) * (1 - t * 0.4); v[2] += b; v[0] += x * b * 0.4; h[2] -= max(0, sin(t * 27 + 1)) * 0.035; }), { g1: [1.1, -0.62, 24.4, 2.2], f: haut(0) });
    // Fluke: waagerecht, gezackte Hinterkante, Kerbe in der Mitte
    S.huelle(flosse([[0, 0.0, 0.03, -5.35, 0.0, 0.03, -6.12, 0.13], [0.1, 0.22, 0.03, -5.48, 0.12, 0.03, -6.3, 0.1], [0.4, 0.95, 0.05, -5.8, 0.8, 0.05, -6.52, 0.06], [0.75, 1.75, 0.08, -6.28, 1.6, 0.08, -6.66, 0.032], [0.93, 2.12, 0.1, -6.62, 2.04, 0.1, -6.8, 0.014], [1, 2.24, 0.11, -6.82, 2.2, 0.11, -6.88, 0.003]], 20, 7, x, (v, h, t) => { h[2] += max(0, sin(t * 40)) * 0.035 * stufe(0.1, 0.25, t); }), { g1, f: haut(2) });
    auge(S, [x * 1.262, -0.13, 2.98], [x, -0.06, 0.18], 0.062, '#1b130d', { g1, lid: { f: W, ton: 1, z: HAUT, a: -0.3, b: 0 }, lidR: 0.42 });
    // Blasloch mit Wulst
    S.huelle(rohr(bahn([[x * 0.05, 0.64, 3.5], [x * 0.12, 0.765, 3.25], [x * 0.11, 0.85, 3.0], [x * 0.04, 0.87, 2.75]], zahl(7)), (u) => 0.055 * sin(PI * min(0.96, u * 0.9 + 0.08)) + 0.006, 6).ringe, { g1, f: { f: W, ton: 1, z: HAUT, a: -0.3, b: 1 } });
  }
  S.huelle(flosse([[0, 0, 1.0, -0.85, 0, 0.98, -2.25, 0.14], [0.3, 0, 1.2, -1.2, 0, 1.12, -2.1, 0.08], [0.75, 0, 1.4, -1.6, 0, 1.33, -2.02, 0.035], [1, 0, 1.46, -1.92, 0, 1.43, -2.06, 0.006]], 8, 6), { g1, f: { f: W, ton: 1, z: HAUT, a: -0.3, b: 1 } });
  return S.netz();
}

// ---------- Meeresschildkröte, Panzer 0,8 m ----------
function schildkroete() {
  const S = new Stapel(), g1 = [0, 0, 25.4, 0], W = WEISS1, n = zahl(15, 8), m = zahl(48, 24);
  const umriss = (a) => { const c = cos(a), s = sin(a), h = c < 0 ? 1 : 0; return [0.325 * s * (1 - 0.2 * h * c * c), c * (h ? 0.46 : 0.37)]; };
  const ring = (r, y) => Array.from({ length: m }, (_, j) => { const a = j / m * 2 * PI, [x, z] = umriss(a), zack = r > 0.97 ? 1 + 0.022 * max(0, 0.35 - cos(a)) * abs(sin(a * 12.5)) : 1; return [x * r * zack, y(r, a), z * r * zack]; });
  const kuppe = (r, a) => 0.165 * max(0, 1 - r ** 2.15) ** 0.78 + 0.012 * stufe(0.8, 1, r) + 0.012 * exp(-((sin(a) * r * 6) ** 2)) * (1 - r);
  S.huelle(Array.from({ length: n + 1 }, (_, i) => ring(max(0.02, sin(i / n * PI / 2) ** 0.92), kuppe)), { kappen: [1, 0], oben: [0, 1, 0], g1, f: (e) => ({ f: W, ton: 1, z: PANZER, a: e.x / 0.325, b: e.z / 0.42, w: hypot(e.x / 0.325, e.z / (e.z < 0 ? 0.46 : 0.37)) }) });
  S.huelle([1, 0.985, 0.92, 0.87, 0.82, 0.74, 0.55, 0.3, 0.03].map((r, i) => ring(r, () => [0.012, 0.0, -0.004, -0.02, -0.045, -0.066, -0.078, -0.08, -0.08][i])), { kappen: [0, 1], oben: [0, -1, 0], g1, f: (e) => ({ f: L('#c9ab5e'), z: BAUCH, a: e.x / 0.325, b: e.z / 0.42 }) });
  // Hals und Kopf, der Hornschnabel kommt aus der Zeichnung (w = 1)
  S.huelle(leib([[0.655, 0.012, 0.006, 0.008, 0.012], [0.65, 0.014, 0.021, 0.018, 0.022], [0.63, 0.02, 0.037, 0.031, 0.034], [0.595, 0.028, 0.053, 0.046, 0.044], [0.55, 0.034, 0.066, 0.057, 0.051], [0.5, 0.034, 0.07, 0.056, 0.052], [0.455, 0.026, 0.063, 0.047, 0.048], [0.41, 0.012, 0.062, 0.046, 0.05], [0.35, 0.0, 0.074, 0.052, 0.056], [0.27, -0.005, 0.09, 0.06, 0.062], [0.18, -0.01, 0.09, 0.05, 0.05]], 26, 24), { g1, f: (e) => ({ f: W, ton: 1, z: HAUT, a: abs(e.v - 0.25) * 13, b: e.z * 32, w: 1 }) });
  for (const x of [1, -1]) {
    auge(S, [x * 0.0555, 0.05, 0.575], [x, 0.2, 0.42], 0.0145, '#2a1c10', { g1, lid: { f: L('#3b3a28'), z: HAUT, a: 0.5, b: 0.5, w: 0 }, lidR: 0.34 });
    // Vorderflosse: lange Schwinge mit verstärkter Vorderkante, Hinterflosse: kurzes Ruder
    const v1 = [0.17, 0.24, 25, -0.03];
    S.huelle(flosse([[0, 0.1, -0.03, 0.31, 0.1, -0.035, 0.12, 0.03], [0.12, 0.2, -0.03, 0.335, 0.2, -0.034, 0.165, 0.034], [0.26, 0.31, -0.024, 0.35, 0.315, -0.026, 0.2, 0.025], [0.42, 0.43, -0.018, 0.338, 0.415, -0.02, 0.2, 0.018], [0.58, 0.54, -0.01, 0.285, 0.5, -0.012, 0.155, 0.014], [0.76, 0.655, -0.004, 0.185, 0.6, -0.006, 0.08, 0.01], [0.92, 0.755, 0, 0.05, 0.71, 0, -0.01, 0.0055], [1, 0.8, 0, -0.045, 0.785, 0, -0.06, 0.0015]], 24, 7, x), { g1: v1, f: (e) => ({ f: W, ton: 1, z: FLOSSE, a: tiefeVon(e.v), b: e.u, w: stufe(0.1, -0.2, e.ny) }) });
    S.huelle(flosse([[0, 0.12, -0.035, -0.24, 0.07, -0.035, -0.36, 0.026], [0.35, 0.215, -0.035, -0.345, 0.12, -0.035, -0.45, 0.017], [0.75, 0.275, -0.035, -0.47, 0.16, -0.035, -0.565, 0.01], [1, 0.265, -0.035, -0.58, 0.21, -0.035, -0.605, 0.002]], 10, 6, x), { g1: [0.1, -0.28, 25.2, -0.035], f: (e) => ({ f: W, ton: 1, z: FLOSSE, a: tiefeVon(e.v), b: e.u * 0.6, w: stufe(0.1, -0.2, e.ny) }) });
    spitze(S, [x * 0.5, -0.013, 0.3], [x * 0.508, -0.013, 0.318], 0.006, '#2c2418', { g1: v1 });
  }
  spitze(S, [0, -0.03, -0.38], [0, -0.04, -0.53], 0.026, '#ffffff', { m: 7, g1, ton: 1, z: HAUT, krumm: 0.004 });
  return S.netz();
}

// ---------- Kompassqualle mit 24 Randtentakeln und vier gerüschten Mundarmen. Inneres zuerst, damit sich das Durchscheinen richtig schichtet ----------
function qualle() {
  const S = new Stapel(), R = 0.17, H = 0.125, n = zahl(13, 7), m = zahl(64, 32);
  // Mundarme: breite, gerüschte Bänder
  for (let a = 0; a < 4; a++) {
    const w = a * PI / 2 + 0.4, nl = zahl(52, 24), e = [sin(w), 0, cos(w)], q = [cos(w), 0, -sin(w)], ringe = [];
    for (let i = 0; i <= nl; i++) {
      const u = i / nl, b = 0.034 * sin(PI * min(1, u * 0.82 + 0.16)) ** 0.8 + 0.004, dreh = u * 2.2, qq = norm(plus([q[0] * cos(dreh), 0, q[2] * cos(dreh)], e, sin(dreh))), nn = norm(plus([e[0] * cos(dreh), 0, e[2] * cos(dreh)], q, -sin(dreh))), mi = plus([0, 0.005 - u * 0.62, 0], e, 0.018 + 0.018 * sin(u * 3));
      ringe.push([-1, -0.5, 0, 0.5, 1].map((v) => plus(plus(plus(mi, qq, v * b), nn, v * v * 0.016 * sin(u * 40 + v * 2 + a)), [0, 1, 0], abs(v) * 0.008 * sin(u * 37 + a))));
    }
    S.huelle(ringe, { offen: true, oben: e, g1: (p) => [0.02, w, 27, max(0, -p.y)], f: (p) => ({ f: L('#f3d9c4'), ton: 0.25, z: HAUT, a: p.u, b: p.v * 2 - 1, w: 1 }) });
  }
  // Magenstiel und die vier Keimdrüsen
  S.huelle(rohr(bahn([[0, 0.075, 0], [0, 0.035, 0], [0, 0.0, 0], [0, -0.03, 0]], zahl(6)), (u) => 0.05 - 0.032 * stufe(0, 0.7, u), zahl(12, 8), [0, 0, 1]).ringe, { g1: [0.25, 0, 26, 0.3], f: { f: L('#f2cfb4'), ton: 0.2, z: HAUT, w: 2 } });
  for (let a = 0; a < 4; a++) { const w = a * PI / 2 + PI / 4, nn = zahl(12, 8), p = Array.from({ length: nn + 1 }, (_, i) => { const t = -2.3 + i / nn * 4.6 + w; return [sin(w) * 0.062 + sin(t) * 0.032, 0.073 + 0.004 * cos(i * 1.3), cos(w) * 0.062 + cos(t) * 0.032]; }); S.huelle(rohr(p, (u) => 0.0085 * sin(PI * (u * 0.9 + 0.05)) + 0.0015, 6).ringe, { g1: [0.35, 0, 26, 0.4], f: { f: L('#b8502c'), ton: 0.1, z: HAUT, w: 3 } }); }
  // Randtentakel: lang, fein, ungleich
  for (let a = 0; a < 24; a++) {
    const w = (a + 0.5) / 24 * 2 * PI, l = 0.62 + 0.3 * abs(sin(a * 2.4)), nl = zahl(18, 9), x = sin(w), z = cos(w), p = Array.from({ length: nl + 1 }, (_, i) => { const u = i / nl, r = R * 0.97 * (1 - 0.25 * u) + 0.012 * sin(u * 7 + a) * u; return [x * r + cos(a * 5 + u * 9) * 0.006 * u, -0.012 - u * l, z * r + sin(a * 3 + u * 8) * 0.006 * u]; });
    S.huelle(rohr(p, (u) => 0.0032 * (1 - u * 0.7) + 0.0006, 4, [x, 0, z]).ringe, { kappen: [0, 0], g1: (e) => [R, w, 27, max(0, -e.y)], f: (e) => ({ f: L('#c9744e'), ton: 0.15, z: HAUT, a: e.u, b: 0, w: 4 }) });
  }
  // Glocke: außen gewölbt, Rand in Lappen, innen zurück zum Magen
  const ring = (r, y, lapp) => Array.from({ length: m }, (_, j) => { const a = j / m * 2 * PI; return [sin(a) * r, y - lapp * 0.017 * abs(cos(a * 8)) ** 0.6, cos(a) * r]; }), g = (e) => [min(1, hypot(e.x, e.z) / R), 0, 26, 1], k = zahl(7, 4);
  S.huelle(Array.from({ length: k + 1 }, (_, i) => { const t = i / k; return ring(mix(R * 0.975, 0.04, t), mix(-0.008, 0.07, stufe(0, 1, t) ** 0.8), 1 - stufe(0, 0.25, t)); }), { kappen: [0, 1], oben: [0, -1, 0], g1: g, f: (e) => ({ f: L('#f7e2cf'), ton: 0.3, z: HAUT, a: hypot(e.x, e.z) / R, w: 5 }) });
  S.huelle(Array.from({ length: n + 1 }, (_, i) => { const t = i / n * 1.62; return ring(max(0.003, R * sin(min(t, PI / 2)) * (t > PI / 2 ? 0.985 : 1)), H * cos(t), stufe(0.82, 1, i / n)); }), { kappen: [1, 0], oben: [0, 1, 0], g1: g, f: (e) => ({ f: L('#fff3e6'), ton: 0.3, z: HAUT, a: hypot(e.x, e.z) / R, w: 6 }) });
  return S.netz();
}

// ---------- Krake ----------
function krake() {
  const W = { f: '#ffffff', ton: 1, k: 0.05 }, S = new Stapel(), arme = [], teile = [
    { a: [0, 0.075, -0.1], b: [0, 0.15, -0.27], r: 0.098, r2: 0.118, s: [0.94, 0.9, 1], ...W, k: 0.07 }, { a: [0, 0.16, -0.3], b: [0, 0.17, -0.36], r: 0.1, r2: 0.07, s: [0.95, 0.9, 1], ...W, k: 0.06 },
    { a: [0, 0.06, -0.06], b: [0, 0.05, 0.03], r: 0.075, r2: 0.07, s: [1.05, 0.95, 1], ...W }, { a: [0, 0.0, 0.0], r: 0.075, s: [1.15, 0.7, 1.15], ...W, k: 0.06 },
    ...[1, -1].flatMap((x) => [{ a: [x * 0.058, 0.115, 0.015], b: [x * 0.056, 0.108, -0.01], r: 0.034, r2: 0.03, ...W, k: 0.03 }, { a: [x * 0.07, 0.045, -0.06], b: [x * 0.085, 0.03, -0.02], r: 0.02, r2: 0.012, ...W, k: 0.02 }]),
  ];
  for (let i = 0; i < 8; i++) {
    // Jeder Arm läuft nach außen, hebt sich und rollt zur Spitze hin ein
    const w = (i + 0.5) / 8 * 2 * PI, e = [sin(w), 0, cos(w)], q = [cos(w), 0, -sin(w)], l = 0.66 + 0.1 * sin(i * 2.7), n = zahl(30, 16), p = [], dr = (i % 2 ? 1 : -1) * (1.2 + 0.7 * sin(i * 4.1)), hebt = [0.5, 0.85, 0.3, 0.65, 0.4, 0.8, 0.25, 0.7][i];
    let r = 0.045, y = 0.0, v = 0;
    for (let s = 0; s <= n; s++) { const u = s / n, d = l / n, kr = dr * u ** 2.2 * 2.4, nei = -0.42 + 0.5 * stufe(0, 0.4, u) + hebt * stufe(0.35, 0.8, u) + 1.9 * hebt * u ** 5; p.push(plus(plus([0, y, 0], e, r), q, v)); r += cos(kr) * cos(nei) * d; v += sin(kr) * cos(nei) * d; y += sin(nei) * d; }
    const rad = (u) => 0.037 * (1 - u) ** 1.1 + 0.0026, A = rohr(p, rad, zahl(9, 6)), g = (u) => [w, u * l, 28, i * 2.4], f = (z) => min(n, round(z / 30 * n)); arme.push(p);
    S.huelle(A.ringe, { kappen: [0, 1], g1: (a) => g(a.u), f: (a) => ({ f: WEISS1, ton: 1, z: HAUT, a: a.u, b: sin(a.v * 2 * PI), w: 1 }) });
    for (const [a, b, r1, r2] of [[0, 3, 0.04, 0.036], [3, 6, 0.034, 0.024]]) teile.push({ a: p[f(a)], b: p[f(b)], r: r1, r2, ...W, k: 0.045 });
    // Saugnäpfe in zwei Reihen auf der Unterseite
    const N = zahl(14, 8) * 2, m = 6;
    for (let s = 0; s < N; s++) {
      const u = 0.07 + 0.8 * (s / N) ** 0.92, a = min(n - 1, floor(u * n)), X = A.achsen[a], c = zwischen(X.p, A.achsen[a + 1].p, u * n - a), h = rad(u), sr = h * 0.33 + 0.001, seite = s % 2 ? 1 : -1, ax = norm(plus(X.o.map((k) => -k), X.q, seite * 0.35)), mi = plus(plus(c, X.o, -h * 0.9), X.q, seite * h * 0.45), q1 = norm(kreuz(ax, X.t)), q2 = kreuz(ax, q1);
      S.huelle([[1.0, -0.3], [0.8, 0.32]].map(([rr, hh]) => Array.from({ length: m }, (_, j) => { const b = j / m * 2 * PI; return plus(plus(plus(mi, q1, cos(b) * sr * rr), q2, sin(b) * sr * rr), ax, hh * sr); })), { kappen: [0, 1], oben: ax, g1: g(u), f: (p) => ({ f: L(p.u === 1 && p.v === 0.5 && p.nr === 2 * m ? '#6e4238' : '#c9a08e'), z: NAPF, a: p.u }) });
    }
  }
  // Spannhaut zwischen den Armen
  for (let i = 0; i < 8; i++) {
    const A = arme[i], B = arme[(i + 1) % 8], bis = round((A.length - 1) * 0.3), nn = zahl(6, 4);
    S.huelle(Array.from({ length: nn + 1 }, (_, s) => { const u = s / nn, a = A[round(u * bis)], b = B[round(u * bis)]; return Array.from({ length: 7 }, (_, j) => { const c = sin(j / 6 * PI), m = zwischen(a, b, j / 6); return [m[0] * (1 - 0.26 * c * u), m[1] + 0.012 - 0.02 * c * u, m[2] * (1 - 0.26 * c * u)]; }); }), { offen: true, oben: [0, 1, 0], g1: [0, 0, 28, 0], f: { f: WEISS1, ton: 1, z: HAUT, a: 0.2, b: 1, w: 2 } });
  }
  const koerper = [0, 0, 28.4, 0];
  for (const x of [1, -1]) auge(S, [x * 0.083, 0.124, 0.02], [x, 0.22, 0.35], 0.0185, '#c9953a', { schlitz: 1, g1: koerper, lid: { f: WEISS1, ton: 1, z: HAUT, a: 0, b: 1 }, lidR: 0.3 });
  const g = masse(teile, 0.0186), a1 = g.attributes.aG1, a2 = g.attributes.aG2, po = g.attributes.position;
  for (let i = 0; i < a1.count; i++) { a1.setXYZW(i, 0, 0, 28.4, stufe(-0.03, -0.2, po.getZ(i))); a2.setXYZW(i, 0, 1, HAUT, 0); }
  return verbinde([g, S.netz()]);
}

// ---------- Vögel ----------
// Flügel: gefiederter Arm und darauf einzelne Schwung- und Deckfedern. aG1 = (Schulter x, Handgelenk, 20 + Art, Schulter y)
// Reihe = [Name, von, bis (Lage am Arm), Zahl, { l Länge, b Breite, w0/w1 Winkel innen/außen, sitz (Lage auf der Armtiefe), hoch, … }]
function schwinge(S, x, o) {
  const g1 = [o.x0, o.hand - o.x0, 20 + o.art, o.y0], arm = kurve(o.arm), wert = (w, t) => (typeof w === 'function' ? w(t) : w);
  S.huelle(flosse(o.arm, 16, 6, x), { g1, f: (e) => ({ ...o.farbe('arm', e.u, tiefeVon(e.v), e.ny), z: GEFIEDER, a: tiefeVon(e.v) * o.reihen, b: e.u * 13, w: 1 }) });
  for (const [name, von, bis, n, r] of o.federn) for (let i = 0; i < n; i++) {
    const t = i / (n - 1), a = arm(mix(von, bis, t)), w = mix(r.w0, r.w1, t ** o.faecher), l = wert(r.l, t), p = zwischen([a[0] * x, a[1], a[2]], [a[3] * x, a[4], a[5]], r.sitz), unten = name === 'unten', hoch = r.lage ? r.lage * (a[6] + 0.0008) : 0; p[1] += hoch;   // Deckfedern liegen auf dem Arm auf und senken sich zur Spitze auf die Schwungfedern
    feder(S, { p, d: [sin(w) * x, 0, -cos(w)], q: [cos(w) * x, 0, sin(w)], o: [0, 1, 0], l, b: wert(r.b, t), g1, saat: i + (unten ? 50 : 0), n: r.ns ?? 5, krumm: r.krumm ?? 0.02, hebt: r.lage ? (Math.sign(r.lage) * 0.0028 * o.dick - hoch) / l : wert(r.hebt ?? -0.02, t), spitz: r.spitz ?? 0.2, schmal: wert(r.schmal ?? 0, t), roll: unten ? -0.09 : 0.09, woelb: r.woelb, f: (u, v) => o.farbe(name, u, v, t) });
  }
}
// Schwanzfächer aus einzelnen Steuerfedern
function faecher(S, { n, z, y, l, b, weit, farbe, g1, keil = 0, decke = null }) {
  if (decke) for (const s of [1, -1]) for (let i = 0; i < 7; i++) { const t = i / 3 - 1, w = t * weit * 0.8; feder(S, { p: [t * b * 0.75, y + s * b * (0.24 - abs(t) * 0.14), z + l * 0.16], d: [sin(w), 0, -cos(w)], q: [cos(w), 0, sin(w)], o: [0, 1, 0], l: l * 0.55, b: b * 1.05, g1, saat: i + 20, n: 4, spitz: 0.4, hebt: -s * b * 0.36 / l, krumm: s * 0.03, roll: -t * 0.25 * s, f: () => decke }); }
  for (let i = 0; i < n; i++) { const t = i / (n - 1) * 2 - 1, w = t * weit; feder(S, { p: [t * b * 0.9, y - abs(t) * 0.004 + 0.002, z], d: [sin(w), 0, -cos(w)], q: [cos(w), 0, sin(w)], o: [0, 1, 0], l: l * (1 - keil * abs(t)), b, g1, saat: i, n: 6, spitz: 0.18, hebt: -0.03, roll: -t * 0.08, f: (u, v) => farbe(u, v, t) }); }
}
// Angelegte Füße: Lauf, vier Zehen, Krallen, bei der Möwe Schwimmhäute
function fuss(S, x, { hueft, ferse, ballen, r, zehe, kralle, farbe, g1, haut = 0, breit = 0.5 }) {
  const f = { f: L(farbe), z: HORN, w: 1 }, B = [ballen[0] * x, ballen[1], ballen[2]], d = norm(minus(ballen, ferse)), enden = [];
  S.huelle(rohr(bahn([hueft, ferse, ballen].map(([a, b, c]) => [a * x, b, c]), zahl(6, 4)), (u) => r * mix(1.25, 0.8, u), zahl(7, 5)).ringe, { g1, f });
  for (const [i, w] of [[0, -breit], [1, 0], [2, breit], [3, PI]]) {
    const dir = norm([sin(w) * 0.9, d[1] * 0.4 - 0.12, d[2] * cos(w) + (i === 3 ? 0.5 : 0)]), b = plus(B, dir, zehe * (i === 3 ? 0.6 : 1 - abs(w) * 0.12)), c = plus(zwischen(B, b, 0.55), [0, 1, 0], r * 0.5); if (i < 3) enden.push(b);
    S.huelle(rohr(bahn([B, c, b], zahl(5, 4)), (u) => r * mix(0.8, 0.5, u), 6).ringe, { g1, f }); spitze(S, b, plus(plus(b, dir, kralle), [0, -1, 0], kralle * 0.7), r * 0.5, '#17130f', { m: 5, g1, krumm: kralle * 0.18 });
  }
  if (haut) for (let i = 0; i < 2; i++) S.huelle([0.05, 0.5, 0.92].map((s) => [0, 0.5, 1].map((t) => zwischen(B, zwischen(enden[i], enden[i + 1], t), s * (1 - 0.14 * sin(t * PI))))), { offen: true, oben: [0, 1, 0], g1, f });
}
const vogelleib = (S, st, n, m, g1, farbe, reihen) => S.huelle(leib(st, n, m), { g1, f: (e) => ({ ...farbe(e), z: GEFIEDER, a: (st[0][0] - e.z) * reihen, b: e.v * 22, w: 0 }) });

function moewe() {
  const S = new Stapel(), g1 = [0, 0, 21.2, 0], WEISS = L('#f4f3ef'), GRAU = L('#83909e'), SCHWARZ = L('#14151a');
  vogelleib(S, [[0.262, 0.052, 0.012, 0.011, 0.011], [0.252, 0.053, 0.021, 0.02, 0.019], [0.232, 0.055, 0.031, 0.03, 0.028], [0.205, 0.056, 0.036, 0.035, 0.034], [0.178, 0.049, 0.036, 0.036, 0.036], [0.145, 0.034, 0.042, 0.042, 0.046], [0.095, 0.013, 0.056, 0.052, 0.062], [0.03, 0, 0.065, 0.058, 0.071], [-0.045, 0, 0.06, 0.053, 0.062], [-0.11, 0.006, 0.044, 0.038, 0.043], [-0.165, 0.011, 0.027, 0.021, 0.024], [-0.21, 0.012, 0.013, 0.009, 0.01]], 34, 24, g1, (e) => ({ f: fmix(WEISS, GRAU, stufe(0.3, 0.75, e.ny) * stufe(0.14, 0.08, e.z) * stufe(-0.15, -0.09, e.z)) }), 60);
  // Schnabel: gelb, roter Fleck am Unterschnabel, sanfter Haken
  S.huelle(leib([[0.327, 0.034, 0.0018, 0.002, 0.004], [0.322, 0.04, 0.0035, 0.005, 0.006], [0.31, 0.045, 0.0052, 0.008, 0.005], [0.29, 0.048, 0.0065, 0.0085, 0.004], [0.265, 0.051, 0.0095, 0.01, 0.005], [0.245, 0.052, 0.014, 0.012, 0.008]], 12, 10), { g1, f: { f: L('#eab02c'), z: HORN } });
  S.huelle(leib([[0.315, 0.0365, 0.002, 0.002, 0.002], [0.305, 0.0375, 0.0045, 0.002, 0.006], [0.29, 0.039, 0.0055, 0.002, 0.0055], [0.265, 0.041, 0.008, 0.003, 0.005], [0.245, 0.042, 0.012, 0.004, 0.006]], 10, 8), { g1, f: (e) => ({ f: fmix(L('#e5a827'), L('#c23a1c'), stufe(0.012, 0.005, abs(e.z - 0.303))), z: HORN }) });
  const farbe = (teil, u, v, t) => {
    if (teil === 'hand') return { f: u > 0.955 || (t > 0.75 && u > 0.82 && u < 0.91) ? WEISS : fmix(fmix(GRAU, WEISS, 0.25), SCHWARZ, stufe(0.62 - t * 0.42, 0.7 - t * 0.38, u)) };
    if (teil === 'armf') return { f: fmix(GRAU, WEISS, stufe(0.8, 0.88, u)) }; if (teil === 'unten') return { f: WEISS };
    if (teil === 'arm') return { f: fmix(GRAU, WEISS, t < 0 ? 1 : stufe(0.12, 0.03, v)) }; return { f: fmix(GRAU, WEISS, u > 0.9 ? 0.25 : 0) };
  };
  for (const x of [1, -1]) {
    schwinge(S, x, {
      art: 0.2, x0: 0.042, y0: 0.03, hand: 0.345, dick: 0.7, reihen: 5, farbe, faecher: 1.25,
      arm: [[0, 0.02, 0.026, 0.1, 0.02, 0.022, -0.05, 0.019], [0.14, 0.08, 0.034, 0.1, 0.08, 0.03, -0.045, 0.014], [0.35, 0.18, 0.036, 0.115, 0.18, 0.032, -0.015, 0.011], [0.6, 0.3, 0.034, 0.135, 0.3, 0.032, 0.035, 0.009], [0.72, 0.352, 0.033, 0.128, 0.35, 0.031, 0.058, 0.0075], [0.88, 0.43, 0.031, 0.078, 0.42, 0.03, 0.03, 0.0045], [1, 0.485, 0.03, 0.028, 0.478, 0.03, 0.012, 0.0012]],
      federn: [
        ['armf', 0.06, 0.66, 13, { l: (t) => 0.15 - 0.012 * t, b: 0.048, w0: -0.06, w1: 0.2, sitz: 0.62, krumm: 0.012, spitz: 0.2 }],
        ['hand', 0.68, 0.985, 10, { l: (t) => 0.148 + 0.135 * t ** 0.9, b: (t) => 0.036 - 0.009 * t, w0: 0.28, w1: 1.16, sitz: 0.55, hebt: (t) => 0.03 * t, krumm: 0.012, spitz: 0.2, schmal: 0.2, ns: 7 }],
        ['deck', 0.08, 0.66, 13, { l: 0.075, b: 0.04, w0: -0.05, w1: 0.2, sitz: 0.45, lage: 1.02, ns: 3, krumm: 0.03 }], ['deck', 0.68, 0.96, 8, { l: (t) => 0.07 + 0.03 * t, b: 0.028, w0: 0.28, w1: 1.1, sitz: 0.4, lage: 1.02, ns: 3 }],
        ['unten', 0.08, 0.66, 12, { l: 0.08, b: 0.042, w0: -0.05, w1: 0.2, sitz: 0.45, lage: -1.02, ns: 3 }], ['unten', 0.68, 0.95, 7, { l: (t) => 0.075 + 0.02 * t, b: 0.03, w0: 0.28, w1: 1.1, sitz: 0.4, lage: -1.02, ns: 3 }],
      ],
    });
    auge(S, [x * 0.0305, 0.067, 0.231], [x, 0.12, 0.42], 0.0057, '#d9c060', { g1, lid: { f: L('#a8442a'), z: HORN }, lidR: 0.11 });
    fuss(S, x, { hueft: [0.022, -0.035, -0.08], ferse: [0.022, -0.036, -0.14], ballen: [0.02, -0.026, -0.2], r: 0.0042, zehe: 0.045, kralle: 0.006, farbe: '#d99a94', g1, haut: 1, breit: 0.42 });
  }
  faecher(S, { n: 12, z: -0.155, y: 0.012, l: 0.135, b: 0.034, weit: 0.34, g1: [0, 0.012, 22.2, -0.15], farbe: () => ({ f: WEISS }), decke: { f: WEISS } });
  return S.netz();
}

function adler() {
  const S = new Stapel(), g1 = [0, 0, 21.4, 0], GOLD = L('#8f5c2a'), HELL = L('#b9a68c');
  vogelleib(S, [[0.4, 0.084, 0.016, 0.018, 0.02], [0.385, 0.086, 0.03, 0.034, 0.032], [0.355, 0.088, 0.043, 0.044, 0.044], [0.315, 0.086, 0.05, 0.048, 0.052], [0.27, 0.072, 0.056, 0.054, 0.062], [0.215, 0.046, 0.072, 0.07, 0.08], [0.14, 0.018, 0.096, 0.088, 0.1], [0.04, 0, 0.11, 0.096, 0.113], [-0.07, 0, 0.1, 0.086, 0.1], [-0.17, 0.01, 0.076, 0.064, 0.076], [-0.25, 0.018, 0.05, 0.038, 0.05], [-0.32, 0.02, 0.024, 0.016, 0.02]], 38, 26, g1, (e) => { const g = stufe(0.16, 0.3, e.z) * stufe(-0.5, 0.3, e.ny); return misch(GOLD, g * 0.75); }, 34);
  // Lose Nackenfedern in Gold
  const nacken = kurve([[0.4, 0.084, 0.02, 0.02], [0.355, 0.088, 0.043, 0.044], [0.27, 0.072, 0.056, 0.054], [0.2, 0.04, 0.076, 0.074]]);
  for (let i = 0; i < 46; i++) { const a = -0.35 + (i % 8) / 7 * (PI + 0.7), z = 0.36 - floor(i / 8) * 0.028 - (i % 2) * 0.012, q = nacken(z), n = norm([cos(a) * q[2], sin(a) * q[1], 0]), d = norm([n[0] * 0.16, n[1] * 0.16 - 0.14, -1]); feder(S, { p: [cos(a) * q[1] * 0.97, q[0] + sin(a) * q[2] * 0.97, z], d, q: norm(kreuz(d, n)), o: n, l: 0.052, b: 0.02, g1, saat: i, n: 3, spitz: 0.6, woelb: 0.35, f: (u) => ({ f: fmix(L('#4f2f14'), L('#a06c34'), u) }) }); }
  // Hakenschnabel mit gelber Wachshaut
  S.huelle(rohr(bahn([[0, 0.093, 0.368], [0, 0.096, 0.4], [0, 0.0935, 0.43], [0, 0.083, 0.453], [0, 0.065, 0.464], [0, 0.046, 0.461]], zahl(18, 10)), (u) => [0.0178 * (1 - u) ** 0.6 + 0.001, 0.0215 * (1 - u) ** 0.55 + 0.001], zahl(12, 8)).ringe, { g1, f: (e) => ({ f: fmix(L('#e0a81e'), fmix(L('#3b4148'), L('#101216'), stufe(0.35, 0.8, e.u)), stufe(0.402, 0.41, e.z + (e.u > 0.45 ? 1 : 0))), z: HORN }) });
  S.huelle(leib([[0.434, 0.067, 0.003, 0.002, 0.003], [0.425, 0.068, 0.0085, 0.004, 0.008], [0.405, 0.071, 0.0125, 0.005, 0.01], [0.375, 0.075, 0.0185, 0.007, 0.011]], 8, 10), { g1, f: (e) => ({ f: fmix(L('#d89e1c'), L('#2a2f35'), stufe(0.395, 0.405, e.z)), z: HORN }) });
  const farbe = (teil, u, v, t) => {
    if (teil === 'hand') return misch(L('#8c7d6a'), 0.1 * stufe(0.6, 0.15, u)); if (teil === 'armf') return misch(HELL, 0.05 * stufe(0.75, 0.5, u));
    if (teil === 'deck') return misch(GOLD, 0.05 + 0.3 * stufe(0.55, 1, u)); if (teil === 'unten') return misch(GOLD, 0.04); return misch(GOLD, t > 0 ? 0.16 : 0.05);
  };
  for (const x of [1, -1]) {
    schwinge(S, x, {
      art: 0.4, x0: 0.07, y0: 0.045, hand: 0.5, dick: 1.2, reihen: 6, farbe, faecher: 1,
      arm: [[0, 0.03, 0.036, 0.155, 0.03, 0.03, -0.1, 0.032], [0.15, 0.13, 0.05, 0.15, 0.13, 0.046, -0.09, 0.024], [0.38, 0.28, 0.054, 0.175, 0.28, 0.05, -0.04, 0.019], [0.62, 0.45, 0.052, 0.205, 0.45, 0.05, 0.03, 0.015], [0.74, 0.515, 0.05, 0.19, 0.51, 0.048, 0.06, 0.012], [0.89, 0.6, 0.048, 0.125, 0.588, 0.047, 0.045, 0.008], [1, 0.66, 0.046, 0.062, 0.65, 0.046, 0.035, 0.002]],
      federn: [
        ['armf', 0.05, 0.68, 14, { l: (t) => 0.275 - 0.02 * t + 0.03 * sin(t * PI), b: 0.072, w0: -0.06, w1: 0.16, sitz: 0.6, krumm: 0.012, spitz: 0.15, ns: 6 }],
        ['hand', 0.7, 0.985, 10, { l: (t) => 0.29 + 0.16 * sin(min(1, t * 1.1) * PI * 0.62), b: (t) => 0.066 - 0.008 * t, w0: 0.22, w1: 1.36, sitz: 0.5, hebt: (t) => 0.05 + 0.17 * t, krumm: 0, spitz: 0.16, schmal: (t) => 0.5 * stufe(0.2, 0.55, t), ns: 9, woelb: 0.08 }],
        ['deck', 0.07, 0.68, 14, { l: 0.14, b: 0.07, w0: -0.05, w1: 0.16, sitz: 0.42, lage: 1.02, ns: 4, krumm: 0.03 }], ['deck', 0.7, 0.97, 9, { l: (t) => 0.13 + 0.03 * t, b: 0.05, w0: 0.22, w1: 1.26, sitz: 0.38, lage: 1.02, ns: 4 }], ['deck', 0.08, 0.7, 13, { l: 0.085, b: 0.062, w0: -0.05, w1: 0.16, sitz: 0.26, lage: 1.05, ns: 3, krumm: 0.09 }],
        ['unten', 0.08, 0.68, 12, { l: 0.15, b: 0.078, w0: -0.05, w1: 0.16, sitz: 0.42, lage: -1.02, ns: 3 }], ['unten', 0.7, 0.96, 7, { l: 0.14, b: 0.055, w0: 0.22, w1: 1.2, sitz: 0.4, lage: -1.02, ns: 3 }],
      ],
    });
    auge(S, [x * 0.0375, 0.1, 0.376], [x, 0.0, 0.62], 0.0098, '#c9781c', { g1, lid: { f: L('#1a1410'), z: HORN }, lidR: 0.16 });
    // Überaugenwulst gibt den strengen Blick
    S.huelle(rohr(bahn([[x * 0.022, 0.112, 0.398], [x * 0.04, 0.114, 0.382], [x * 0.045, 0.113, 0.358], [x * 0.042, 0.107, 0.33]], zahl(6, 4)), (u) => 0.0065 * sin(PI * (u * 0.8 + 0.12)), 7).ringe, { g1, f: (e) => ({ f: L('#4a2c14'), z: GEFIEDER, a: e.u * 3, b: e.v * 3, w: 0 }) });
    // Befiederte Hosen, gelbe Fänge
    S.huelle(rohr(bahn([[x * 0.04, -0.05, -0.02], [x * 0.047, -0.092, -0.075], [x * 0.045, -0.1, -0.14], [x * 0.04, -0.088, -0.19]], zahl(9, 6)), (u) => 0.042 * (1 - u) ** 0.6 + 0.01, zahl(10, 7)).ringe, { g1, f: (e) => ({ f: WEISS1, ton: 1, z: GEFIEDER, a: e.u * 5, b: e.v * 9, w: 0 }) });
    fuss(S, x, { hueft: [0.041, -0.09, -0.17], ferse: [0.04, -0.084, -0.21], ballen: [0.039, -0.074, -0.255], r: 0.0105, zehe: 0.068, kralle: 0.03, farbe: '#d9a321', g1, breit: 0.5 });
  }
  faecher(S, { n: 12, z: -0.24, y: 0.02, l: 0.29, b: 0.068, weit: 0.42, keil: 0.1, g1: [0, 0.02, 22.4, -0.23], farbe: (u) => misch(HELL, 0.3 * stufe(0.6, 0.25, u)), decke: misch(GOLD, 0.05) });
  return S.netz();
}

function urvogel() {
  const S = new Stapel(), g1 = [0, 0, 21, 0], sg = [0, 0.01, 22, -0.09], NACHT = L('#15120f'), ROST = L('#7d431d'), ROT = L('#6b2f2a');
  // Rumpf, Hals und der lange Knochenschwanz in einem Zug
  vogelleib(S, [[0.262, 0.094, 0.013, 0.014, 0.012], [0.246, 0.097, 0.02, 0.021, 0.018], [0.226, 0.098, 0.0235, 0.023, 0.022], [0.204, 0.092, 0.0185, 0.02, 0.02], [0.18, 0.078, 0.017, 0.02, 0.02], [0.15, 0.053, 0.0215, 0.026, 0.026], [0.11, 0.023, 0.034, 0.036, 0.038], [0.05, 0.003, 0.044, 0.042, 0.048], [-0.015, 0, 0.042, 0.038, 0.044], [-0.07, 0.006, 0.033, 0.03, 0.034], [-0.115, 0.01, 0.02, 0.018, 0.02], [-0.18, 0.011, 0.0115, 0.011, 0.011], [-0.28, 0.01, 0.0075, 0.0065, 0.0065], [-0.385, 0.008, 0.003, 0.003, 0.003]], 42, 22, (e) => (e.z < -0.09 ? sg : g1), (e) => { const b = 1 - stufe(-0.6, 0.2, e.ny); return misch(ROST, 0.06 + b * 0.5); }, 62);
  // Eidechsenschnauze mit Zähnen, Maul leicht offen
  S.huelle(leib([[0.327, 0.087, 0.0025, 0.003, 0.002], [0.321, 0.088, 0.006, 0.006, 0.003], [0.305, 0.091, 0.0085, 0.0085, 0.004], [0.28, 0.094, 0.0115, 0.0115, 0.005], [0.255, 0.096, 0.016, 0.016, 0.008], [0.235, 0.096, 0.019, 0.018, 0.01]], 14, 12), { g1, f: (e) => ({ f: fmix(L('#43352b'), ROT, stufe(-0.6, -0.85, e.ny)), z: HAUT }) });
  S.huelle(leib([[0.317, 0.0735, 0.002, 0.002, 0.002], [0.31, 0.074, 0.005, 0.0025, 0.004], [0.29, 0.0765, 0.0075, 0.003, 0.005], [0.262, 0.081, 0.011, 0.004, 0.006], [0.235, 0.085, 0.016, 0.005, 0.008]], 12, 10), { g1, f: (e) => ({ f: fmix(L('#3f3229'), ROT, stufe(0.5, 0.75, e.ny)), z: HAUT }) });
  const kiefer = kurve([[0.26, 0.0118], [0.3, 0.0078], [0.318, 0.0052]]);
  for (const x of [1, -1]) for (let i = 0; i < 9; i++) { const z = 0.317 - i * 0.0058, w = x * kiefer(z)[0]; spitze(S, [w, 0.0865 + i * 0.0003, z], [w, 0.0832 + i * 0.0003, z - 0.001], 0.0009, '#f1ead6', { m: 4, g1 }); if (i < 7) spitze(S, [w * 0.82, 0.0762 + i * 0.0005, z - 0.007], [w * 0.84, 0.079 + i * 0.0005, z - 0.0075], 0.0008, '#f1ead6', { m: 4, g1 }); }
  const farbe = (teil, u, v, t) => {
    if (teil === 'hand' || teil === 'armf') return { f: fmix(NACHT, L('#5a4632'), stufe(0.88, 0.95, u)) }; if (teil === 'deck') return { f: fmix(fmix(NACHT, L('#2e2820'), 0.5), L('#a08a68'), stufe(0.8, 0.95, u)) }; if (teil === 'unten') return { f: L('#4a3a2e') };
    return misch(ROST, t > 0 ? 0.1 : 0.3);
  };
  for (const x of [1, -1]) {
    schwinge(S, x, {
      art: 0, x0: 0.034, y0: 0.026, hand: 0.205, dick: 0.55, reihen: 5, farbe, faecher: 1.1,
      arm: [[0, 0.015, 0.02, 0.1, 0.015, 0.018, 0.0, 0.018], [0.18, 0.065, 0.027, 0.092, 0.065, 0.025, 0.005, 0.013], [0.42, 0.125, 0.029, 0.1, 0.125, 0.027, 0.03, 0.0095], [0.68, 0.2, 0.028, 0.114, 0.198, 0.027, 0.066, 0.008], [0.85, 0.245, 0.027, 0.084, 0.24, 0.026, 0.054, 0.005], [1, 0.28, 0.026, 0.05, 0.274, 0.026, 0.038, 0.0012]],
      federn: [
        ['armf', 0.08, 0.66, 12, { l: (t) => 0.115 + 0.012 * t, b: 0.031, w0: -0.04, w1: 0.2, sitz: 0.6, krumm: 0.012, spitz: 0.2 }],
        ['hand', 0.68, 0.985, 11, { l: (t) => 0.13 + 0.04 * sin(min(1, t * 1.15) * PI * 0.7), b: (t) => 0.028 - 0.005 * t, w0: 0.26, w1: 1.2, sitz: 0.5, hebt: (t) => 0.03 * t, krumm: 0.02, spitz: 0.24, ns: 7 }],
        ['deck', 0.1, 0.68, 12, { l: 0.06, b: 0.03, w0: -0.04, w1: 0.2, sitz: 0.42, lage: 1.02, ns: 3, krumm: 0.03 }], ['deck', 0.7, 0.96, 8, { l: 0.056, b: 0.023, w0: 0.26, w1: 1.1, sitz: 0.36, lage: 1.02, ns: 3 }], ['unten', 0.1, 0.94, 14, { l: 0.06, b: 0.034, w0: -0.04, w1: 0.9, sitz: 0.45, lage: -1.02, ns: 3 }],
      ],
    });
    // Drei freie Finger mit Krallen am Flügelbug
    const gf = [0.034, 0.171, 20, 0.026]; for (const [i, w, l] of [[0, -0.15, 0.024], [1, 0.35, 0.034], [2, 0.8, 0.028]]) { const a = [x * (0.196 + i * 0.012), 0.029, 0.106 - i * 0.004], d = [sin(w) * x, -0.12, cos(w)], b = plus(a, d, l); S.huelle(rohr(bahn([a, plus(plus(a, d, l * 0.5), [0, 1, 0], 0.003), b], zahl(5, 4)), (u) => 0.0032 * (1 - u * 0.35), 6).ringe, { g1: gf, f: { f: L('#57422f'), z: HAUT } }); spitze(S, b, plus(plus(b, d, 0.011), [0, -1, 0], 0.009), 0.0026, '#120e0b', { g1: gf, krumm: 0.0025 }); }
    auge(S, [x * 0.0205, 0.105, 0.244], [x, 0.12, 0.35], 0.0058, '#b8701c', { g1, lid: { f: L('#1c1612'), z: HAUT }, lidR: 0.2 });
    S.huelle(rohr(bahn([[x * 0.026, -0.02, -0.01], [x * 0.032, -0.052, -0.02], [x * 0.032, -0.062, -0.06], [x * 0.03, -0.05, -0.095]], zahl(8, 6)), (u) => 0.021 * (1 - u) ** 0.7 + 0.0045, zahl(9, 6)).ringe, { g1, f: (e) => ({ ...misch(ROST, 0.3), z: GEFIEDER, a: e.u * 6, b: e.v * 8, w: 0 }) });
    for (let i = 0; i < 6; i++) feder(S, { p: [x * 0.033, -0.058 + i * 0.001, -0.02 - i * 0.012], d: norm([x * 0.35, -0.2, -1]), q: norm([1, 0, x * 0.35]), o: [0, 1, 0], l: 0.045, b: 0.016, g1, saat: i, n: 3, f: () => ({ f: L('#2b2622') }) });
    fuss(S, x, { hueft: [0.03, -0.05, -0.09], ferse: [0.029, -0.046, -0.115], ballen: [0.028, -0.036, -0.155], r: 0.0034, zehe: 0.032, kralle: 0.01, farbe: '#5d4a38', g1, breit: 0.4 });
  }
  // Federschwanz: rechts und links der Wirbel je 15 Federn, nach hinten länger und spitzer angelegt
  for (let i = 0; i < 15; i++) for (const x of [1, -1]) { const t = i / 14, w = mix(1.0, 0.16, t ** 0.8); feder(S, { p: [x * 0.003, 0.011 - t * 0.002, -0.125 - t * 0.255], d: [sin(w) * x, 0, -cos(w)], q: [cos(w) * x, 0, sin(w)], o: [0, 1, 0], l: 0.055 + 0.06 * stufe(0, 0.8, t), b: 0.024, g1: sg, saat: i, n: 5, spitz: 0.3, roll: 0.1, hebt: 0.04, f: (u) => ({ f: fmix(fmix(NACHT, L('#2b2620'), u), L('#a8946e'), stufe(0.84, 0.95, u)) }) }); }
  return S.netz();
}

// ---------- Urechse, 1,2 m, vier Beine mit denselben Gelenken wie die Saurier ----------
function echse() {
  const W = { f: '#ffffff', ton: 1, k: 0.03 }, B = { f: '#cdbf95', ton: 0.35, k: 0.025 }, S = new Stapel(), teile = [
    { a: [0, 0.112, 0.1], b: [0, 0.11, -0.03], r: 0.05, r2: 0.056, s: [1.12, 0.84, 1], ...W, k: 0.04 }, { a: [0, 0.11, -0.03], b: [0, 0.11, -0.16], r: 0.056, r2: 0.045, s: [1.1, 0.84, 1], ...W, k: 0.04 }, { a: [0, 0.084, 0.1], b: [0, 0.08, -0.13], r: 0.036, r2: 0.036, s: [1.2, 0.7, 1], ...B },
    { a: [0, 0.118, 0.13], b: [0, 0.136, 0.215], r: 0.037, r2: 0.028, s: [1.05, 0.95, 1], ...W }, { a: [0, 0.106, 0.14], b: [0, 0.12, 0.205], r: 0.028, r2: 0.022, s: [1.1, 0.8, 1], ...B },
    { a: [0, 0.14, 0.24], b: [0, 0.141, 0.275], r: 0.033, r2: 0.031, s: [1.08, 0.78, 1], ...W, k: 0.018 }, { a: [0, 0.139, 0.28], b: [0, 0.131, 0.345], r: 0.029, r2: 0.0125, s: [1, 0.72, 1], ...W, k: 0.014 }, { a: [0, 0.126, 0.24], b: [0, 0.124, 0.336], r: 0.027, r2: 0.0105, s: [1.12, 0.5, 1], ...B, k: 0.01 },
    ...[1, -1].flatMap((x) => [{ a: [x * 0.024, 0.155, 0.272], b: [x * 0.019, 0.152, 0.302], r: 0.0085, r2: 0.005, ...W, k: 0.012 }, { a: [x * 0.026, 0.134, 0.236], r: 0.014, ...W, k: 0.014 }]),
    { a: [0, 0.108, -0.17], b: [0, 0.098, -0.34], r: 0.042, r2: 0.027, s: [1, 0.95, 1], ...W, k: 0.03 }, { a: [0, 0.098, -0.34], b: [0, 0.062, -0.62], r: 0.027, r2: 0.013, ...W, k: 0.02 }, { a: [0, 0.062, -0.62], b: [0, 0.057, -0.67], r: 0.0128, r2: 0.0105, ...W, k: 0.015 },
  ];
  for (const [x, v, ph] of [[1, 1, 0], [-1, 1, PI], [1, 0, PI], [-1, 0, 0]]) {
    const hz = v ? 0.115 : -0.155, kz = v ? 0.085 : -0.11, g1 = [0.11, hz, v ? 0.42 : 0.5, ph], g2 = [0.115, kz, 0.45, ph + 1.9], K = [x * (v ? 0.118 : 0.128), v ? 0.112 : 0.122, kz], A = v ? [x * 0.134, 0.026, 0.128] : [x * 0.142, 0.028, -0.172], M = v ? [x * 0.14, 0.014, 0.146] : [x * 0.148, 0.014, -0.145];
    teile.push({ a: [x * 0.034, 0.112, hz], b: K, r: v ? 0.025 : 0.032, r2: v ? 0.016 : 0.02, ...W, k: 0.024, g1 }, { a: K, b: A, r: v ? 0.017 : 0.021, r2: 0.0105, ...W, k: 0.016, g1, g2 }, { a: A, b: M, r: 0.0125, s: [1.2, 0.8, 1], ...W, k: 0.012, g1, g2 });
    // Fünf schlanke Zehen, die vierte am längsten
    for (let i = 0; i < 5; i++) { const w = x * (i * 0.4 - 0.5), l = (v ? [0.026, 0.036, 0.042, 0.04, 0.028] : [0.026, 0.038, 0.05, 0.058, 0.036])[i], d = [sin(w), 0, cos(w)], a = plus(M, d, 0.006), b = plus(a, d, l); b[1] = 0.0065; S.huelle(rohr(bahn([a, plus(zwischen(a, b, 0.5), [0, 1, 0], 0.007), b], zahl(6, 4)), (u) => mix(0.0068, 0.0046, u) * (1 + 0.14 * sin(u * 14)), 7).ringe, { g1, f: { f: WEISS1, ton: 1, g2 } }); spitze(S, b, plus(plus(b, d, 0.0105), [0, -1, 0], 0.0035), 0.003, '#1c1611', { g1, g2, krumm: 0.003 }); }
  }
  // Kopf mit feinen, Rumpf mit gröberen Zellen: Beide folgen derselben Fläche, die Naht am Hals bleibt unsichtbar
  const naht = 0.185, kopf = masse(teile, 0.0072, { zMin: naht - 0.004 }), rumpf = masse(teile, 0.0122, { zMax: naht + 0.006 }), sw = [0, -0.21, 29, 1], ruhig = [0, 0, 29, 0];
  // Schwanz schwingt seitlich nach (Kennung 29), am Becken ohne Ausschlag
  const a1 = rumpf.attributes.aG1, po = rumpf.attributes.position, a2 = rumpf.attributes.aG2; for (let i = 0; i < a1.count; i++) if (po.getZ(i) < -0.21 && abs(a1.getZ(i)) < 0.03 && abs(po.getX(i)) < 0.06) { a1.setXYZW(i, ...sw); a2.setXYZW(i, 0, 0, 0, 0); }
  S.huelle(rohr(bahn([[0, 0.0745, -0.53], [0, 0.0625, -0.62], [0, 0.053, -0.7], [0, 0.041, -0.8], [0, 0.031, -0.9], [0, 0.024, -0.99]], zahl(20, 12)), (u) => 0.0168 * (1 - u) ** 0.92 + 0.0004 - 0.004 * stufe(0.08, 0, u), zahl(9, 6)).ringe, { g1: sw, f: { f: WEISS1, ton: 1, g2: [0, 0, 0, 0] } });
  const haut = taste(teile);
  for (let i = 0; i < 50; i++) { const z = 0.2 - i * 0.0155, p = haut([0, 0.2, z], [0, 1, 0]); spitze(S, plus(p, [0, -0.003, 0]), plus(p, [0, 0.0095 * (1 - 0.5 * abs(i - 16) / 34), -0.009]), 0.0052, '#ffffff', { m: 4, ton: 1, flach: 0.3, quer: [0, 0, 1], g1: z < -0.21 ? sw : ruhig, z: HAUT, art: 0 }); }
  for (const x of [1, -1]) { const d = norm([x, 0.28, 0.22]), a = haut([x * 0.06, 0.162, 0.3], d), n = haut([x * 0.012, 0.1385, 0.37], [x * 0.5, 0.3, 1]); auge(S, plus(a, d, -0.0022), d, 0.0072, '#c98a24', { g1: ruhig, lid: { f: WEISS1, ton: 1, z: HAUT }, lidR: 0.3 }); spitze(S, plus(n, [0, 0, 0.0006]), plus(n, [-x * 0.0016, -0.0004, -0.002]), 0.0018, '#120d0a', { m: 6, g1: ruhig }); }
  return verbinde([rumpf, kopf, S.netz()]);
}

export const MODELLE = { echse, qualle, krake, hai, schildkroete, wal, urvogel, moewe, adler };

// masz: Bildgröße je Meter, ton: [Farbton, Sättigung, Helligkeit], schritt: Weg in Modellmetern je voller Phase bei vollem Ausschlag,
// hoehe: Flughöhe über Grund, tiefe: Lage der Körpermitte unter dem Wasserspiegel (Bildeinheiten)
export const BILD = {
  echse: { masz: 1.1, ton: [0.125, 0.45, 0.085], gang: 'lauf', schritt: 0.24 },
  qualle: { masz: 1.5, ton: [0.05, 0.55, 0.62], gang: 'qualle', schritt: 0.22, tiefe: 0.3 },
  krake: { masz: 1.15, ton: [0.015, 0.75, 0.06], gang: 'krake', schritt: 0.45, tiefe: 0.32 },
  hai: { masz: 0.5, ton: [0.57, 0.16, 0.1], gang: 'schwimm', schritt: 2.6, tiefe: 0.16 },
  schildkroete: { masz: 0.95, ton: [0.15, 0.4, 0.055], gang: 'flosse', schritt: 0.85, tiefe: 0.1 },
  wal: { masz: 0.45, ton: [0.6, 0.18, 0.026], gang: 'wal', schritt: 7.5, tiefe: 0.28 },
  urvogel: { masz: 1.6, ton: [0.06, 0.5, 0.04], gang: 'flug', schritt: 1.0, hoehe: 3 },
  moewe: { masz: 1.25, ton: [0.58, 0.08, 0.7], gang: 'flug', schritt: 2.4, hoehe: 4 },
  adler: { masz: 1.2, ton: [0.06, 0.55, 0.028], gang: 'flug', schritt: 4.2, hoehe: 10 },
};

// ---------- Bewegung ----------
// iBew = (Phase, Ausschlag 0..1, Beugung, Wellenstärke). Die Phase läuft vorwärts (wachsend).
// Kennungen in aG1.z: 20 Flügel, 21 Vogelrumpf, 22 Vogelschwanz (Nachkomma .0 Urvogel, .2 Möwe, .4 Adler), 23 Hai, 24 Wal (24.4 Brustflosse),
// 25 Schildkröte (25.2 Hinterflosse, 25.4 Leib), 26 Quallenglocke, 27 Tentakel, 28 Krakenarm (28.4 Mantel), 29 Echsenschwanz
export const TIERGELENKE = /* glsl */`
varying vec4 tg_v;   // Flächenwerte für die Hautzeichnung: u, v, Zone, frei
void tg_dreh(inout vec2 p, inout vec2 n, vec2 um, float w){ float c = cos(w), s = sin(w); p -= um; p = vec2(p.x * c - p.y * s, p.x * s + p.y * c) + um; n = vec2(n.x * c - n.y * s, n.x * s + n.y * c); }
// Schwinge mit Schulter und Handgelenk: o = Schulter (x, y, z), w1 = Winkel des Arms, w2 = Winkel der Hand, dr = Verwindung je Meter, pf = Hand nach hinten gelegt
void tg_schwinge(inout vec3 p, inout vec3 n, vec3 o, float dw, float br, float w1, float w2, float dr, float pf){
  float s = p.x < 0.0 ? -1.0 : 1.0; p.x *= s; n.x *= s;
  float d = p.x - o.x, t = smoothstep(dw - br, dw + br, d), wi = mix(w1, w2, t) * smoothstep(0.0, br * 1.5, d); if (d <= 0.0) { p.x *= s; n.x *= s; return; }
  tg_dreh(p.xz, n.xz, vec2(o.x + dw, o.z), -pf * t); d = max(p.x - o.x, 0.0);
  tg_dreh(p.zy, n.zy, o.zy, dr * d);
  float innen = min(d, dw), aussen = max(d - dw, 0.0), h = p.y - o.y, c = cos(wi), q = sin(wi);
  p.x = o.x + cos(w1) * innen + cos(w2) * aussen - q * h; p.y = o.y + sin(w1) * innen + sin(w2) * aussen + c * h; n.xy = vec2(n.x * c - n.y * q, n.x * q + n.y * c);
  p.x *= s; n.x *= s;
}
// Glocke: schnell zusammenziehen, langsam öffnen
float tg_puls(float ph){ float x = fract(ph / 6.2831853); return smoothstep(0.0, 0.24, x) * (1.0 - smoothstep(0.26, 1.0, x)); }
bool bewegeTier(inout vec3 p, inout vec3 n){
  float k = aG1.z, ph = iBew.x, g = clamp(iBew.y, 0.0, 1.0), f = 0.35 + 0.65 * g; tg_v = aG2;
  if (k < 22.9) {                                                  // Vögel
    float a = fract(k), hub, innen, hand, a1, a2, br;
    if (a < 0.1) { hub = 0.016; innen = 0.13; hand = 0.02; a1 = 0.68; a2 = 0.50; br = 0.035; } else if (a < 0.3) { hub = 0.024; innen = 0.24; hand = -0.13; a1 = 0.56; a2 = 0.46; br = 0.06; } else { hub = 0.040; innen = 0.10; hand = 0.13; a1 = 0.48; a2 = 0.44; br = 0.09; }
    float s1 = sin(ph) * g, auf = max(cos(ph), 0.0) * g;
    if (k < 20.9) tg_schwinge(p, n, vec3(aG1.x, aG1.w, a < 0.1 ? 0.08 : a < 0.3 ? 0.08 : 0.13), aG1.y, br, innen + a1 * s1 + 0.10 * auf, hand + a1 * s1 * 0.75 + a2 * sin(ph - 1.15) * g, cos(ph) * g * (a < 0.1 ? 0.9 : a < 0.3 ? 0.55 : 0.32), 0.42 * auf);
    // Sitzend (iPose.x): Der Flügel klappt nach hinten und liegt am Rumpf an
    if (k < 20.9 && iPose.x > 0.0) { float s = p.x < 0.0 ? -1.0 : 1.0, d = max(abs(p.x) - aG1.x, 0.0), q = iPose.x * smoothstep(0.0, 0.06, d), oz = a < 0.3 ? 0.08 : 0.13, w = -1.36 * q, cw = cos(w), sw = sin(w), x = abs(p.x) - aG1.x, z = p.z - oz; p.x = s * ((x * cw - z * sw) * mix(1.0, 0.55, q) + aG1.x + 0.012 * q); p.z = (x * sw + z * cw) * mix(1.0, 0.72, q) + oz; p.y = mix(p.y, aG1.w + 0.02 - 0.22 * max(abs(p.x) - aG1.x, 0.0), q); }
    else if (k > 21.9) { float d = max(aG1.w - p.z, 0.0); tg_dreh(p.zy, n.zy, aG1.wy, -0.07 * sin(ph - 0.9) * g - 0.02); if (a < 0.1) p.y += sin(ph - 1.2 - d * 5.0) * d * d * 0.32 * (0.25 + g); }
    p.y -= hub * sin(ph - 0.35) * g; return true;
  }
  if (k < 23.9) {                                                  // Hai: die Welle wächst von den Kiemen zum Schwanz
    float t = clamp((0.9 - p.z) / 2.9, -0.4, 1.2), w = ph - t * 4.4, A = 0.36 * f, e = t < 0.0 ? 0.10 * t * t : t * t * 0.85 + t * 0.06, de = t < 0.0 ? 0.2 * t : 1.7 * t + 0.06;
    float X = A * e * sin(w), m = -A * (de * sin(w) - e * 4.4 * cos(w)) / 2.9 + 0.10 * f * smoothstep(1.02, 1.15, t) * cos(w), wi = atan(m), c = cos(wi), s = sin(wi);
    float q = p.x; p.x = X + q * c; p.z -= q * s; n.xz = vec2(n.x * c + n.z * s, n.z * c - n.x * s); return true;
  }
  if (k < 24.9) {                                                  // Wal: Schlag auf und ab, die Fluke folgt verzögert
    if (k > 24.2) tg_schwinge(p, n, vec3(aG1.x, aG1.y, aG1.w), 1.6, 0.8, 0.13 * sin(ph + 0.8) * f, 0.24 * sin(ph) * f, 0.05 * cos(ph) * f, 0.0);
    float t = clamp((3.2 - p.z) / 9.6, -0.35, 1.1), w = ph - t * 2.6; tg_dreh(p.zy, n.zy, vec2(-5.3, 0.03), 0.42 * f * cos(ph - 2.9) * smoothstep(-5.1, -5.7, p.z));
    float A = 1.15 * f, Y = A * t * t * sin(w), m = -A * (2.0 * t * sin(w) - t * t * 2.6 * cos(w)) / 9.6, wi = atan(m), c = cos(wi), s = sin(wi), q = p.y;
    p.y = Y + q * c; p.z -= q * s; n.zy = vec2(n.z * c - n.y * s, n.y * c + n.z * s); return true;
  }
  if (k < 25.9) {                                                  // Meeresschildkröte: fliegt unter Wasser
    if (k < 25.1) tg_schwinge(p, n, vec3(aG1.x, aG1.w, aG1.y), 0.22, 0.12, 0.10 + 0.50 * sin(ph) * f, 0.05 + 0.50 * sin(ph) * f + 0.40 * sin(ph - 1.0) * f, 1.15 * cos(ph) * f, -0.20 * sin(ph) * f + 0.06);
    else if (k < 25.3) tg_schwinge(p, n, vec3(aG1.x, aG1.w, aG1.y), 0.10, 0.06, 0.16 * sin(ph - 1.4) * f, 0.26 * sin(ph - 1.9) * f, 0.6 * cos(ph - 1.4) * f, 0.0);
    else if (p.z > 0.3) { float d = p.z - 0.3; p.y += d * d * 0.5 * sin(ph - 0.6) * f; }
    p.y -= 0.018 * sin(ph - 0.3) * f; return true;
  }
  if (k < 27.9) {                                                  // Qualle
    if (k < 26.9) { float q = aG1.x, z = tg_puls(ph - q * 0.55) * f, s = 1.0 - 0.36 * z * q * q; p.xz *= s; p.y = p.y * (1.0 + 0.30 * z) - 0.022 * z * q; n = normalize(vec3(n.x / s, n.y / (1.0 + 0.30 * z) + 0.25 * z * q * length(n.xz), n.z / s)); }
    else {
      float s = aG1.w, z = tg_puls(ph - 0.55 - s * 3.2) * f, w = aG1.y, r = length(p.xz); vec3 e = vec3(sin(w), 0.0, cos(w)), q = vec3(cos(w), 0.0, -sin(w));
      p -= e * (aG1.x * 0.36 * z * exp(-s * 1.1)); p.y += 0.035 * z - 0.02 * z * exp(-s * 8.0);
      float b = s * s * 0.20 / (0.35 + s), w1 = ph - s * 7.0 + w * 2.0, w2 = ph * 2.0 - s * 11.0 + w * 3.0; p += q * b * sin(w1) + e * b * (0.8 * cos(w1 - 0.7) + 0.35 * sin(w2)); float st = -b * 7.0 * cos(w1); n.y += st * dot(n, q); n = normalize(n);
    }
    p.y += 0.05 * tg_puls(ph - 0.5) * f; tg_dreh(p.yz, n.yz, vec2(0.0), 0.42); return true;
  }
  if (k < 28.9) {                                                  // Krake: Wellen laufen durch die Arme zur Spitze
    if (k < 28.2) { float s = max(aG1.y - 0.10, 0.0), w = aG1.x; vec3 e = vec3(sin(w), 0.0, cos(w)), q = vec3(cos(w), 0.0, -sin(w)); float b = 0.34 * s * s / (0.12 + s) * f, w1 = ph - s * 9.0 + aG1.w, w2 = ph - s * 7.0 + aG1.w * 1.7 + 1.5;
      p += q * b * sin(w1) + vec3(0.0, b * 0.8 * sin(w2), 0.0); n -= e * (b * 9.0 * -cos(w1) * dot(n, q) + b * 5.6 * -cos(w2) * n.y); n = normalize(n); }
    else { float at = 1.0 + 0.075 * sin(ph) * aG1.w * f; vec3 m = vec3(0.0, 0.11, -0.16); p = m + (p - m) * vec3(at, at, 1.0 + (1.0 - at) * 0.5); }
    p.y += 0.016 * sin(ph - 0.8) * f; return true;
  }
  { float d = max(aG1.y - p.z, 0.0) * aG1.w, w = ph - d * 7.0, A = 0.30 * f, e = d * d / (d + 0.12); p.x += A * e * sin(w); float m = -A * (1.1 * sin(w) - e * 7.0 * cos(w)) * step(0.0001, d) * smoothstep(0.0, 0.1, d); n = normalize(vec3(n.x, n.y, n.z - n.x * m)); }
  return true;
}`;

// ---------- Hautzeichnung ----------
// Läuft im selben Rahmen wie MUSTER in wesen.js: c, falte, rauh, vObj, vArt, n3 stehen bereit, dazu tg_v aus der Bewegung.
const KOPF = /* glsl */`
varying vec4 tg_v;
float tg_fein(float x){ return smoothstep(0.9, 0.25, fwidth(x)); }        // blendet Muster aus, die feiner wären als ein Bildpunkt
float tg_hub(float h){ return min(h, 0.7 * length(fwidth(vObj))); }          // begrenzt die Steilheit von Kanten, sonst flimmern einzelne Bildpunkte
float tg_rau(vec3 p){ vec3 q = vec3(p.x * 0.8 + p.z * 0.6, p.y, p.z * 0.8 - p.x * 0.6); q = vec3(q.x, q.y * 0.8 + q.z * 0.6, q.z * 0.8 - q.y * 0.6); return n3(q + 0.6 * n3(q * 1.7 + 5.0)) * 0.62 + n3(q.zxy * 2.3 + 9.0) * 0.38; }   // Flecken ohne das Kästchenmuster des einfachen Rauschens
float tg_h(vec2 p){ p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
// Unregelmäßige Schilde: x = Abstand zur Fuge, y = Zufallswert des Schilds
vec2 tg_schild(vec2 p){ vec2 i = floor(p), f = fract(p); float a = 9.0, b = 9.0, id = 0.0; for (int y = -1; y <= 1; y++) for (int x = -1; x <= 1; x++) { vec2 o = vec2(float(x), float(y)), q = o + 0.5 + 0.34 * (vec2(tg_h(i + o), tg_h(i + o + 37.7)) * 2.0 - 1.0) - f; float d = length(q); if (d < a) { b = a; a = d; id = tg_h(i + o + 11.3); } else if (d < b) b = d; } return vec2(b - a, id); }
// Schuppen im Raum, für verzweigte Körper ohne Abwicklung
vec2 tg_schuppe(vec3 p){ vec3 i = floor(p - 0.5), f = p - i; float a = 9.0, b = 9.0, id = 0.0; for (int k = 0; k < 8; k++) { vec3 o = vec3(float(k & 1), float((k >> 1) & 1), float((k >> 2) & 1)), z = i + o; float h = h31(z + 3.7); vec3 q = o + 0.5 + 0.30 * (vec3(h, fract(h * 17.3), fract(h * 91.7)) * 2.0 - 1.0) - f; float d = dot(q, q); if (d < a) { b = a; a = d; id = h; } else if (d < b) b = d; } return vec2(sqrt(b) - sqrt(a), id); }
// Dachziegelartig liegende Deckfedern: x = Lage in der Feder (0 Ansatz, 1 Spitze), y = quer, z = Zufallswert
vec3 tg_ziegel(vec2 p){ float r = floor(p.y); for (int k = 1; k >= 0; k--) { float rr = r - float(k), v = mod(rr, 2.0) * 0.5, s = floor(p.x + v), dx = fract(p.x + v) - 0.5, l = (p.y - rr) / (1.55 - 1.7 * dx * dx); if (l < 1.0) return vec3(l, dx, tg_h(vec2(s, rr) + 3.1)); } float v = mod(r + 1.0, 2.0) * 0.5; return vec3(0.1, fract(p.x + v) - 0.5, 0.5); }
// Augen, Schnäbel, Zähne, Krallen: bei allen Tieren gleich. true, wenn die Fläche fertig gemalt ist
bool tg_teil(inout vec3 c, inout float falte, inout float rauh, float zone){
  if (zone > 0.5 && zone < 1.5) { vec2 q = tg_v.xy; float r = length(q), w = atan(q.y, q.x), pu = tg_v.w > 0.5 ? length(q * vec2(0.62, 1.9)) : r * 0.92; vec3 iris = c * (0.35 + 0.7 * n3(vec3(w * 5.0, r * 2.0, 3.0))) * mix(1.25, 0.55, smoothstep(0.35, 0.72, r));
    c = mix(iris, vec3(0.004), smoothstep(0.47, 0.41, pu)); c = mix(c, vec3(0.015, 0.012, 0.010), smoothstep(0.70, 0.82, r)); falte = 0.0; rauh = 0.04; return true; }
  if (zone > 2.5 && zone < 3.5) { float g = n3(vObj * 160.0); c *= 0.86 + 0.28 * g; falte = 0.0; rauh = 0.34 + 0.2 * g; return true; }
  return false;
}
// Gefieder der Vögel. unten: Farbe der Flügelunterseite und Stärke, schiller: metallischer Glanz
void tg_vogel(inout vec3 c, inout float falte, inout float rauh, vec4 unten, float schiller){
  flaum = 0.6;
  if (tg_v.z < 4.5 && tg_v.z > 3.5) {                              // einzelne Feder
    float u = tg_v.x, v = abs(tg_v.y); if (!gl_FrontFacing) c = mix(c, unten.rgb * (0.35 + 0.65 * smoothstep(0.02, 0.2, max(c.r, max(c.g, c.b)))), unten.a);
    float ast = (u * 34.0 - v * 5.0), barb = sin(ast * 6.2831853) * tg_fein(ast), wolke = n3(vec3(u * 9.0, v * 3.0, tg_v.w * 7.0)), riss = smoothstep(0.62, 0.75, n3(vec3((u * 9.0 - v * 1.4), tg_v.w * 3.7, 1.0))) * smoothstep(0.45, 1.0, v);
    c *= (0.86 + 0.07 * barb + 0.22 * wolke) * (0.86 + 0.24 * tg_h(vec2(tg_v.w, 2.0))) * (1.0 - 0.45 * riss) * (1.0 - 0.28 * smoothstep(0.72, 1.0, v)); float kiel = smoothstep(0.11, 0.03, v) * (1.0 - 0.7 * u); c = mix(c, c * 0.5 + 0.06, kiel * 0.7);
    c += schiller * vec3(0.002, 0.012, 0.017) * smoothstep(0.3, 0.8, wolke) * (1.0 - v); falte = 0.0; rauh = mix(0.9, 0.7, schiller); return;
  }
  vec3 z = tg_ziegel(tg_v.yx); float nah = tg_fein(tg_v.x) * tg_fein(tg_v.y), rand = smoothstep(0.72, 0.98, z.x), b = sin((z.y * 9.0 + z.x * 5.0 * sign(z.y)) * 6.2831853) * tg_fein(tg_v.y * 9.0);
  c *= mix(1.0, (0.72 + 0.34 * z.x - 0.22 * rand + 0.24 * z.z + 0.05 * b), nah) * (0.86 + 0.28 * n3(vObj * 22.0)); c += schiller * vec3(0.001, 0.005, 0.007) * z.x * nah; falte = smoothstep(0.35, 0.65, z.x) * (1.0 - smoothstep(0.72, 1.0, z.x)) * tg_hub(0.0012) * nah; rauh = mix(0.95, 0.8, schiller);
}
`;

const BAUCHWEISS = 'vec3(0.74, 0.73, 0.68)';
export const MUSTER = {
  echse: /* glsl */`if (vArt.y > 0.5) { tg_teil(c, falte, rauh, vArt.y < 1.5 ? 1.0 : 3.0); } else {
    vec2 s = tg_schuppe(vObj * 165.0); float nah = smoothstep(0.9, 0.25, length(fwidth(vObj)) * 110.0), fuge = smoothstep(0.02, 0.24, s.x);
    float hoch = smoothstep(0.07, 0.15, vObj.y), gr = n3(vObj * 11.0), fleck = smoothstep(0.52, 0.60, tg_rau(vObj * 26.0 + 5.0)), band = smoothstep(0.35, 0.75, sin(vObj.z * 62.0 + n3(vObj * 14.0) * 5.0) * 0.5 + 0.5) * smoothstep(0.09, 0.13, vObj.y);
    c *= 0.72 + 0.62 * gr; c = mix(c, c * vec3(0.26, 0.24, 0.22), band * 0.75 * vArt.x); c = mix(c, c * vec3(1.9, 1.75, 1.1) + 0.01, fleck * (1.0 - band) * 0.55 * vArt.x); c = mix(c, c * vec3(0.8, 1.15, 1.05), smoothstep(0.16, 0.24, vObj.z) * 0.6);
    c *= 1.0 - 0.22 * smoothstep(0.12, 0.16, vObj.y) * vArt.x; c = mix(c, c * vec3(1.45, 1.4, 1.15) + 0.01, smoothstep(0.085, 0.062, vObj.y) * smoothstep(0.02, 0.04, vObj.y) * 0.5); flaum = 0.12;      // Rücken dunkler, Kehle und Bauch heller, ein Hauch Glanz am Umriss
    float maul = smoothstep(0.0016, 0.0004, abs(vObj.y - 0.1235 - 0.035 * max(0.27 - vObj.z, 0.0))) * smoothstep(0.245, 0.26, vObj.z), ohr = smoothstep(0.0075, 0.006, length(vObj.yz - vec2(0.137, 0.231))) * step(0.02, abs(vObj.x));
    c *= mix(1.0, (0.45 + 0.62 * fuge) * (0.86 + 0.28 * s.y), nah); c = mix(c, c * 0.18, max(maul, ohr * 0.75)); falte = smoothstep(0.0, 0.4, s.x) * tg_hub(0.0008) * nah - maul * 0.0006; rauh = 0.58 - 0.12 * fuge; }`,

  qualle: /* glsl */`{ float w = tg_v.w, r = tg_v.x, rand = 1.0 - abs(dot(normalize(vNormal), normalize(vViewPosition))), a = 0.5; rauh = 0.12; falte = 0.0; vec3 ocker = vec3(0.17, 0.030, 0.006);
    if (w > 4.5) { float an = atan(vObj.x, vObj.z) * 2.5464791, t = abs(fract(an) - 0.5) * 2.0, strahl = smoothstep(0.30, 0.16, abs(t - smoothstep(0.26, 0.95, r) * 0.66)) * smoothstep(0.22, 0.34, r) * smoothstep(1.0, 0.86, r), mitte = smoothstep(0.17, 0.13, r), rk = fract(an * 4.0), kanal = smoothstep(0.10, 0.0, abs(rk - 0.5)) * smoothstep(0.35, 0.8, r) * tg_fein(an * 4.0), saum = smoothstep(0.90, 1.0, r), korn = n3(vObj * 260.0);
      float aussen = step(5.5, w); strahl *= aussen; mitte *= aussen; c = mix(c * vec3(1.0, 0.93, 0.86), ocker, clamp(strahl * 0.9 + mitte * 0.85, 0.0, 1.0)); c = mix(c, vec3(0.42, 0.14, 0.05), saum * 0.5); c *= 0.85 + 0.3 * korn;
      a = mix(0.10, 0.15, aussen) + 0.55 * pow(rand, 1.8) + 0.80 * strahl + 0.7 * mitte + 0.12 * kanal + 0.30 * saum; falte = kanal * 0.0012 + korn * 0.0004; }
    else if (w > 3.5) a = 0.80 - 0.35 * r; else if (w > 2.5) { a = 0.9; c *= 0.8 + 0.4 * n3(vObj * 220.0); } else if (w > 1.5) a = 0.45 + 0.3 * rand; else { float k = abs(tg_v.y); c *= 0.8 + 0.4 * n3(vObj * vec3(90.0, 40.0, 90.0)); c = mix(c, vec3(0.62, 0.20, 0.10), smoothstep(0.35, 1.0, k) * 0.6); a = 0.42 + 0.35 * k + 0.2 * rand - 0.25 * r; }
    diffuseColor.a = clamp(a, 0.0, 0.95); }`,

  krake: /* glsl */`if (!tg_teil(c, falte, rauh, tg_v.z)) { if (tg_v.z > 6.5) { c *= 0.85 + 0.3 * n3(vObj * 200.0); falte = 0.0; rauh = 0.3; } else {
    float gr = tg_rau(vObj * 8.0), fl = tg_rau(vObj * 21.0 + 4.0), korn = n3(vObj * 95.0), pa = smoothstep(0.60, 0.80, tg_rau(vObj * 34.0 + 9.0)), unten = tg_v.w > 0.5 && tg_v.w < 1.5 ? smoothstep(-0.25, -0.8, tg_v.y) : 0.0;
    c *= 0.55 + 0.85 * gr; c = mix(c, c * vec3(0.38, 0.30, 0.30), smoothstep(0.48, 0.66, fl) * 0.75); c = mix(c, c * vec3(1.5, 1.8, 1.8) + 0.012, smoothstep(0.50, 0.78, tg_rau(vObj * 12.0 + 21.0)) * 0.6); c = mix(c, vec3(0.50, 0.33, 0.25), pa * 0.16 + unten * 0.66); c *= 0.78 + 0.44 * korn;
    falte = pa * tg_hub(0.003) + korn * 0.0012 + gr * 0.003; rauh = 0.34 + 0.16 * korn; } }`,

  hai: /* glsl */`if (!tg_teil(c, falte, rauh, tg_v.z)) { float flo = step(1.5, tg_v.z), korn = n3(vObj * 70.0), gr = n3(vObj * vec3(2.6, 3.4, 1.9) + 3.0), wolke = n3(vObj * 8.0);
    float grenze = -0.075 + 0.11 * (n3(vObj * vec3(2.0, 0.5, 3.4)) - 0.5) + 0.05 * (n3(vObj * 13.0) - 0.5) - 0.05 * smoothstep(1.2, 1.9, vObj.z) + 0.05 * smoothstep(-0.6, -1.4, vObj.z), bauch = mix(1.0 - smoothstep(grenze - 0.02, grenze + 0.022, vObj.y), smoothstep(0.25, 0.75, tg_v.w), flo), maul = (1.0 - flo) * tg_v.w;
    vec3 ruecken = c * (0.74 + 0.36 * gr + 0.20 * wolke) * mix(1.0, 0.62, smoothstep(0.1, 0.45, vObj.y)); vec3 b = ${BAUCHWEISS} * (0.9 + 0.14 * wolke); if (flo > 0.5) b = mix(b, vec3(0.06, 0.065, 0.07), smoothstep(0.83, 0.9, tg_v.y + 0.05 * wolke)); else b = mix(b, b * vec3(1.02, 0.86, 0.80), smoothstep(0.35, 0.0, abs(vObj.z - 1.35)) * 0.6);
    if (maul < 0.03) c = mix(ruecken, b, bauch); else c = mix(mix(ruecken, b, bauch) * vec3(0.95, 0.72, 0.68), c, smoothstep(0.03, 0.35, maul));
    float kieme = 0.0; if (flo < 0.5) for (int i = 0; i < 5; i++) { float z0 = 1.02 - 0.078 * float(i), hk = 0.21 - 0.012 * float(i), y0 = vObj.y + 0.045, x = vObj.z - z0 - 0.35 * y0 * y0 + 0.10 * y0; kieme = max(kieme, smoothstep(0.014, 0.004, abs(x)) * smoothstep(hk, hk - 0.03, abs(y0)) + 0.35 * smoothstep(0.035, 0.0, abs(x - 0.016)) * smoothstep(hk, hk - 0.06, abs(y0))); }
    kieme *= step(0.2, abs(vObj.x)); c = mix(c, vec3(0.035, 0.030, 0.032), clamp(kieme, 0.0, 1.0) * 0.92);
    float narbe = smoothstep(0.018, 0.0, abs(n3(vObj * vec3(3.0, 9.0, 2.2) + 17.0) - 0.5)) * smoothstep(0.62, 0.72, n3(vObj * 2.1 + 31.0)); c = mix(c, c * 1.5 + 0.03, narbe * 0.45 * (1.0 - maul)); falte = korn * 0.0012 - clamp(kieme, 0.0, 1.0) * tg_hub(0.006); rauh = mix(0.46 + 0.16 * korn, 0.22, maul); }`,

  schildkroete: /* glsl */`if (!tg_teil(c, falte, rauh, tg_v.z)) { float korn = n3(vObj * 120.0);
    if (tg_v.z > 7.5 && tg_v.z < 8.5) {                            // Rückenpanzer: fünf Wirbelschilde, vier Paar Rippenschilde, Randschilde
      float X = abs(tg_v.x), Z = tg_v.y, r = tg_v.w, zv = Z * 2.75 + 0.08, hw = 0.25 + 0.13 * (1.0 - abs(fract(zv + 0.5) * 2.0 - 1.0)) - 0.10 * smoothstep(0.5, 0.9, abs(Z)), fuge = 9.0; vec2 m; float id;
      float kante = 0.845 - 0.02 * sin(Z * 9.0); if (r > kante) { float an = atan(tg_v.x, Z) * 3.9789 + 0.5, fa = abs(fract(an) - 0.5); fuge = min((0.5 - fa) * 0.22, r - kante); id = floor(an) + 40.0; m = vec2(fa * 0.5, r - 0.92); }
      else if (X < hw) { float fz = abs(fract(zv + 0.5) - 0.5); fuge = min(min((0.5 - fz) / 2.75, hw - X), kante - r); id = floor(zv + 0.5); m = vec2(X, (fract(zv + 0.5) - 0.5) * 0.36 + 0.10); }
      else { float zc = zv * (1.0 - 0.10 * X) + 0.0, fz = abs(fract(zc) - 0.5); fuge = min(min((0.5 - fz) / 2.75, X - hw), kante - r); id = floor(zc) + 20.0; m = vec2(X - 0.36, (fract(zc) - 0.5) * 0.36 + 0.10); }
      float w = atan(m.x, m.y), strahl = n3(vec3(w * 4.2, id * 5.3, length(m) * 1.6)) * 0.62 + n3(vec3(w * 11.0, id * 3.1, length(m) * 3.0)) * 0.38; vec3 bern = vec3(0.21, 0.080, 0.016), dunkel = vec3(0.026, 0.013, 0.006);
      c = mix(dunkel, bern, smoothstep(0.40, 0.62, strahl)) * (0.75 + 0.5 * tg_h(vec2(id, 1.0))) + c * 0.35; float ringe = sin(fuge * 260.0) * smoothstep(0.10, 0.0, fuge) * tg_fein(fuge * 41.0); c *= 0.95 + 0.07 * ringe; c = mix(c, vec3(0.016, 0.011, 0.007), smoothstep(0.012, 0.003, fuge) * 0.85); c = mix(c, c * vec3(0.62, 0.80, 0.50) + 0.004, smoothstep(0.52, 0.74, n3(vObj * 9.0 + 5.0)) * 0.55); falte = smoothstep(0.0, 0.035, fuge) * tg_hub(0.0035) + ringe * 0.0002 + korn * 0.0004; rauh = 0.42 + 0.22 * n3(vObj * 18.0);
    } else if (tg_v.z > 8.5) { float X = abs(tg_v.x), f1 = min(X, min(abs(X - 0.48), abs(fract(tg_v.y * 2.6 + 0.2) - 0.5) / 2.6)); c *= (0.8 + 0.3 * korn); c = mix(c, c * 0.35, smoothstep(0.014, 0.003, f1)); falte = smoothstep(0.0, 0.03, f1) * 0.003; rauh = 0.42; }
    else {                                                         // beschilderte Haut mit hellen Fugen
      float flo = step(1.5, tg_v.z); vec2 q = flo > 0.5 ? vec2(tg_v.x * 5.0, tg_v.y * 17.0) : tg_v.w > 0.5 ? tg_v.xy * vec2(1.0, 0.85) : vObj.xz * 60.0; vec2 s = tg_schild(q); float nah = tg_fein(q.x) * tg_fein(q.y), fl = smoothstep(0.03, 0.20, s.x), hell = flo > 0.5 ? smoothstep(0.3, 0.8, tg_v.w) : smoothstep(0.005, -0.035, vObj.y), schn = flo < 0.5 ? smoothstep(0.632, 0.645, vObj.z + 0.4 * abs(vObj.y - 0.014) + 0.012 * (korn - 0.5)) : 0.0;
      vec3 schild = c * (0.5 + 0.6 * s.y), fuge = vec3(0.26, 0.21, 0.10); c = mix(mix(fuge, schild, 0.62), mix(fuge, schild, fl), nah); c = mix(c, vec3(0.60, 0.50, 0.28) * (0.85 + 0.3 * korn), hell * 0.8); c = mix(c, vec3(0.085, 0.060, 0.030) * (0.7 + 0.8 * n3(vObj * vec3(90.0, 30.0, 90.0))), schn);
      float maul = flo < 0.5 ? smoothstep(0.0028, 0.0008, abs(vObj.y - 0.012 + 0.012 * smoothstep(0.64, 0.60, vObj.z) - 0.10 * max(0.58 - vObj.z, 0.0))) * smoothstep(0.545, 0.56, vObj.z) : 0.0; c = mix(c, c * 0.15, maul); falte = fl * tg_hub(0.0012) * nah * (1.0 - schn) + korn * 0.0004 - maul * 0.002; rauh = 0.5; } }`,

  wal: /* glsl */`if (!tg_teil(c, falte, rauh, tg_v.z)) { float korn = n3(vObj * 26.0), gr = n3(vObj * vec3(0.9, 1.1, 0.5) + 2.0), wolke = n3(vObj * 3.1);
    c *= 0.62 + 0.75 * gr * (0.7 + 0.6 * wolke); float narbe = smoothstep(0.022, 0.0, abs(n3(vObj * vec3(1.3, 4.0, 0.8) + 17.0) - 0.5)) * smoothstep(0.50, 0.66, n3(vObj * 0.9 + 31.0)), pocke = smoothstep(0.66, 0.70, tg_rau(vObj * 7.0)) * smoothstep(0.55, 0.7, n3(vObj * 1.7 + 8.0)); falte = korn * 0.004;
    if (tg_v.z > 1.5) { float fluke = step(1.5, tg_v.w), unten = tg_v.w - fluke * 2.0, sp = tg_rau(vec3(tg_v.x * 1.6, tg_v.y * (fluke > 0.5 ? 4.0 : 7.0), 4.0 + fluke * 9.0)), hell = fluke > 0.5 ? smoothstep(0.38, 0.5, sp + unten * 0.34 - 0.42 * smoothstep(0.72, 1.0, tg_v.x) - 0.2 * smoothstep(0.8, 1.0, tg_v.y)) * unten : smoothstep(0.46, 0.56, sp * 0.75 + unten * 0.55 + 0.18 * smoothstep(0.35, 0.0, tg_v.x)); c = mix(c, ${BAUCHWEISS} * (0.82 + 0.3 * wolke), hell * 0.93); pocke *= smoothstep(0.3, 0.0, tg_v.x); }
    else { float x = tg_v.x, unter = smoothstep(-0.15, 0.0, x) * smoothstep(1.15, 1.0, x), bart = smoothstep(0.35, 0.7, tg_v.w), mi = sin(clamp(x, 0.0, 1.0) * 3.14159265);
      float ende = mix(2.9, -0.7, smoothstep(0.1, 0.75, mi)), nahR = unter * smoothstep(ende, ende + 0.5, vObj.z) * smoothstep(5.95, 5.6, vObj.z) * smoothstep(0.02, 0.10, mi), q = x * 29.0, ri = abs(fract(q) - 0.5) * 2.0, furche = smoothstep(0.34, 0.10, ri) * nahR * tg_fein(q);
      float weiss = unter * smoothstep(0.50, 0.60, mi * 0.62 + (tg_rau(vObj * vec3(1.6, 1.2, 0.9) + 12.0) - 0.5) * 0.9 + 0.08 * smoothstep(1.0, 4.0, vObj.z) - 0.35 * smoothstep(-0.2, -2.2, vObj.z)); c = mix(c, ${BAUCHWEISS} * (0.8 + 0.3 * wolke), weiss * 0.92); c = mix(c, mix(vec3(0.020, 0.020, 0.024), vec3(0.30, 0.19, 0.17), weiss), furche * 0.85); falte += smoothstep(0.0, 0.6, ri) * tg_hub(0.02) * nahR * tg_fein(q);
      if (bart > 0.0) { float b = vObj.z * 34.0, st = abs(fract(b) - 0.5) * 2.0; vec3 bc = mix(vec3(0.035, 0.030, 0.026), vec3(0.27, 0.22, 0.14), smoothstep(0.25, 0.8, st)); c = mix(c, mix(vec3(0.12, 0.10, 0.075), bc, tg_fein(b)), bart); falte *= 1.0 - bart; pocke *= 1.0 - bart; }
      pocke *= smoothstep(1.5, 4.5, vObj.z); float auge = length(vObj.yz - vec2(-0.13, 2.98)); falte += 0.012 * sin(auge * 30.0) * smoothstep(0.34, 0.1, auge) * step(1.0, abs(vObj.x)); }
    c = mix(c, c * 1.8 + 0.06, narbe * 0.5); c = mix(c, vec3(0.55, 0.53, 0.46), pocke * 0.8); falte += pocke * tg_hub(0.012); rauh = 0.40 + 0.22 * korn + 0.4 * pocke; }`,

  urvogel: /* glsl */`if (!tg_teil(c, falte, rauh, tg_v.z)) { if (tg_v.z < 0.5) { vec2 s = tg_schild(vObj.zy * 420.0 + vObj.x * 200.0); float nah = tg_fein(vObj.z * 420.0); c *= mix(1.0, 0.55 + 0.6 * smoothstep(0.02, 0.25, s.x), nah) * (0.8 + 0.4 * s.y); falte = s.x * 0.0004 * nah; rauh = 0.5; float nl = smoothstep(0.0016, 0.0008, length(vObj.yz - vec2(0.0925, 0.318))); c = mix(c, vec3(0.01), nl); } else tg_vogel(c, falte, rauh, vec4(0.14, 0.11, 0.085, 0.45), 1.0); }`,
  moewe: /* glsl */`if (!tg_teil(c, falte, rauh, tg_v.z)) tg_vogel(c, falte, rauh, vec4(0.72, 0.73, 0.74, 0.62), 0.0); else if (tg_v.z > 2.5 && tg_v.w < 0.5) { float nl = smoothstep(0.0022, 0.0012, length((vObj.yz - vec2(0.0525, 0.283)) * vec2(1.0, 0.35))); c = mix(c, vec3(0.05, 0.03, 0.01), nl); }`,
  adler: /* glsl */`if (!tg_teil(c, falte, rauh, tg_v.z)) { tg_vogel(c, falte, rauh, vec4(0.17, 0.135, 0.10, 0.6), 0.0); if (tg_v.z < 4.5) { float b = n3(vec3(tg_v.x * 13.0, tg_v.y * 1.5, tg_v.w)); c *= 1.0 - 0.28 * smoothstep(0.52, 0.66, b) * (gl_FrontFacing ? 0.5 : 1.0); } } else if (tg_v.z > 2.5 && tg_v.w < 0.5) { float nl = smoothstep(0.0034, 0.002, length((vObj.yz - vec2(0.103, 0.397)) * vec2(1.0, 0.8))); c = mix(c, vec3(0.03, 0.015, 0.0), nl); }`,
};
// 'durchsichtig': halbdurchlässiges Material (die Zeichnung setzt diffuseColor.a), 'beidseitig': dünne Flächen wie Federn
export const MATERIAL = { qualle: 'durchsichtig', krake: 'beidseitig', fisch: 'beidseitig', urvogel: 'beidseitig', moewe: 'beidseitig', adler: 'beidseitig' };
const GLANZ = { urvogel: 0.45, moewe: 0.35, adler: 0.3, echse: 0.6, krake: 0.7, schildkroete: 0.7, hai: 0.8 };       // Federn und trockene Haut spiegeln schwächer als Wasser, sonst werden dunkle Tiere grau
const IM_WASSER = new Set(['qualle', 'krake', 'hai', 'schildkroete', 'wal', 'meer', 'fisch']);      // fisch: die Fische aus wesen.js, ganz getaucht

// Ergänzt das Material aus wesen.js um Kopf, Seiten und Wasser. Das Meer ist undurchsichtig gezeichnet, deshalb wären getauchte Tiere unsichtbar:
// Was unter dem Spiegel liegt, rückt im Tiefenpuffer gestaffelt bis knapp über die Wasserfläche (Nahes bleibt vor Fernem, deshalb rückt auch der Teil über Wasser etwas mit) und wird so verschluckt und überstrahlt, wie es das Meer mit seinem Grund tut.
export function tierMaterial(m, art) {
  const vorher = m.onBeforeCompile, nass = IM_WASSER.has(art);
  m.side = MATERIAL[art] ? THREE.DoubleSide : THREE.FrontSide; if (MATERIAL[art] === 'durchsichtig') { m.transparent = true; m.depthWrite = false; }
  m.customProgramCacheKey = () => `tier-${art}`;        // sonst hält Three.js die Programme aller Wesen für dasselbe, weil der Quelltext von onBeforeCompile gleich ist
  m.onBeforeCompile = (s, r) => {
    vorher.call(m, s, r); s.fragmentShader = s.fragmentShader.replace('void main() {', `${KOPF}${nass ? 'varying vec4 tg_welt; uniform vec3 uSonne;' : ''}\nvoid main() {`);
    if (GLANZ[art]) s.fragmentShader = s.fragmentShader.replace('#include <lights_physical_fragment>', `#include <lights_physical_fragment>\n{ float g = rauh < 0.1 ? 1.0 : ${GLANZ[art].toFixed(2)}; material.specularColor *= g; material.specularColorBlended *= g; material.specularF90 *= g; }`);
    if (art === 'qualle') s.fragmentShader = s.fragmentShader.replace('#include <opaque_fragment>', 'outgoingLight += diffuseColor.rgb * (0.05 + 0.30 * (1.0 - uNacht));\n#include <opaque_fragment>');
    if (!nass) return;
    s.uniforms.uMeer = U.uMeer; s.uniforms.uNacht = U.uNacht; s.uniforms.uSonne = U.uSonne;
    s.vertexShader = s.vertexShader.replace('void main() {', 'varying vec4 tg_welt; uniform float uMeer;\nvoid main() {').replace('#include <project_vertex>', `#include <project_vertex>
      { vec4 w = vec4(transformed, 1.0);
        #ifdef USE_INSTANCING
          w = instanceMatrix * w;
        #endif
        w = modelMatrix * w; vec3 v = cameraPosition - w.xyz; float weit = length(v), tief = uMeer - dot(w.xz, w.xz) / 6000.0 - w.y; v /= weit; tg_welt = vec4(v, tief);
        if (v.y > 0.0) { float weg = max(tief / v.y, 0.0), t = min(weg + min(0.3 / max(v.y, 0.25), weit * 0.15) / (1.0 + weg * 0.5), weit * 0.9) * smoothstep(0.0, 0.08, v.y);      // bei streifendem Blick läuft die Verschiebung weich aus
          vec4 q = projectionMatrix * viewMatrix * vec4(w.xyz + v * t, 1.0); gl_Position.z = q.z / q.w * gl_Position.w; } }`);
    s.fragmentShader = s.fragmentShader.replace('#include <opaque_fragment>', `{ float t = tg_welt.w; if (t > 0.0) { vec3 v = normalize(tg_welt.xyz); float hell = 0.04 + 0.96 * (1.0 - uNacht), hoch = max(v.y, 0.05); vec3 weg = exp(-t * (1.0 + 0.6 / max(hoch, 0.25)) * vec3(0.62, 0.135, 0.105) * 1.15);
        outgoingLight = outgoingLight * 0.8 * weg + vec3(0.010, 0.115, 0.135) * (1.0 - weg) * hell; float fr = 0.02 + 0.98 * pow(1.0 - hoch, 5.0); outgoingLight = mix(outgoingLight, vec3(0.30, 0.46, 0.62) * hell, fr * 0.9); }
        outgoingLight = mix(outgoingLight, vec3(0.80, 0.86, 0.88) * (0.04 + 0.8 * (1.0 - uNacht)), (1.0 - smoothstep(0.0, 1.0, abs(t) / (fwidth(t) * 2.0 + 0.002))) * 0.3 * n3(vObj * 9.0)); }
      #include <opaque_fragment>`);
  };
  return m;
}
