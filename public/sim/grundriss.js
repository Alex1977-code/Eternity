// Grundrisse: Straßennetze, Bauplätze an den Straßen, Mauern und Wege von Ort zu Ort. Reine Geometrie, kennt weder Völker noch Politik.
import { klemme, fbm } from './zufall.js';
import { HALB } from './welt.js';
import { landeplaetze } from './fahrten.js';

// Platzbedarf als Radius. Zwei Gebäude stehen nie enger als die Summe ihrer Radien
export const PLATZ = {
  feuer: 0.9, haus: 1.2, tempel: 2.1, schule: 1.9, feld: 1.75, speicher: 1.4, vieh: 1.75, hafen: 1.9, fabrik: 2, windrad: 0.9, startrampe: 2.7, kuppel: 2.6,
  markt: 2.1, brunnen: 0.9, muehle: 1.4, werkstatt: 1.5, turm: 1, rathaus: 2, arena: 2.6, park: 2.3, bahnhof: 2.3, klinik: 1.8, kraftwerk: 2.1, denkmal: 1.1,
};
const radius = (typ) => PLATZ[typ] ?? 1.5;
// Höher steigt das Meer von selbst nie (UFER), und so hoch muss ein Haus stehen
export const UFER = 1.3, trocken = (welt) => Math.max(UFER, welt.meer + 0.1), baugrund = (welt) => Math.max(1.4, welt.meer + 0.4);
export const ACKER = new Set(['feld', 'vieh']);
const BREIT = { strasse: 0.8, gasse: 0.5, bruecke: 0.8 }, breite = (s) => BREIT[s.art] ?? 0.5;
export const r2 = (x) => Math.round(x * 100) / 100 + 0;      // + 0: aus minus null wird null, sonst ändert Speichern den Wert
// Streuung ohne sim.z: hängt nur an Ort und Nummer, damit ein Ort beim Nachrechnen gleich bleibt
export const streu = (a, b = 0, c = 0) => { let h = Math.imul(a | 0, 374761393) ^ Math.imul(b + 17 | 0, 668265263) ^ Math.imul(c + 5 | 0, 1274126177); h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };

export function segAbstand(px, pz, ax, az, bx, bz) {
  const dx = bx - ax, dz = bz - az, l = dx * dx + dz * dz, t = l ? klemme(((px - ax) * dx + (pz - az) * dz) / l) : 0;
  return Math.hypot(px - ax - dx * t, pz - az - dz * t);
}
function naechster(px, pz, s) { const [ax, az] = s.a, dx = s.b[0] - ax, dz = s.b[1] - az, l = dx * dx + dz * dz, t = l ? klemme(((px - ax) * dx + (pz - az) * dz) / l) : 0; return [ax + dx * t, az + dz * t]; }
const schneiden = (a, b, c, d) => { const k = (p, q, r) => (q[0] - p[0]) * (r[1] - p[1]) - (q[1] - p[1]) * (r[0] - p[0]); return k(a, b, c) * k(a, b, d) < 0 && k(c, d, a) * k(c, d, b) < 0; };

// ---------- Nachbarschaft: was steht wo ----------
const ZELLE = 4, RN = (HALB * 2) / ZELLE, GROESSTER = 2.8;
const spalte = (x) => klemme((x + HALB) / ZELLE | 0, 0, RN - 1);
export class Raster {
  constructor(sim) {
    this.welt = sim.welt; this.h = new Map(); this.w = new Map(); this.m = [];
    for (const v of sim.voelker) { for (const b of v.haeuser) this.haus(b); for (const s of v.wege || []) this.weg(s); for (const m of v.mauern || []) this.m.push(m); }
    for (const [x, z] of landeplaetze(sim)) this.haus({ typ: 'arena', x, z });      // wo gleich ein Ballon landet, wird nicht gebaut
  }
  haus(b) { const k = spalte(b.z) * RN + spalte(b.x), l = this.h.get(k); if (l) l.push(b); else this.h.set(k, [b]); }
  weg(s) {
    const i0 = spalte(Math.min(s.a[0], s.b[0])), i1 = spalte(Math.max(s.a[0], s.b[0])), j0 = spalte(Math.min(s.a[1], s.b[1])), j1 = spalte(Math.max(s.a[1], s.b[1]));
    for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) { const k = j * RN + i, l = this.w.get(k); if (l) l.push(s); else this.w.set(k, [s]); }
  }
  // Ruft fn für alles in der Nähe auf, bis fn true liefert
  suche(karte, x, z, r, fn) {
    const i0 = spalte(x - r), i1 = spalte(x + r), j0 = spalte(z - r), j1 = spalte(z + r);
    for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) { const l = karte.get(j * RN + i); if (l) for (const o of l) if (fn(o)) return true; }
    return false;
  }
  hausNah(x, z, r, fn) { return this.suche(this.h, x, z, r, fn); }
  wegNah(x, z, r, fn) { return this.suche(this.w, x, z, r, fn); }
  // Passt ein Bau mit Radius R hierher? Kein Haus, kein Weg und keine Mauer im Weg
  frei(x, z, R, luft = 0.05) {
    return !this.hausNah(x, z, R + GROESSTER, (b) => { const d = R + radius(b.typ) + luft; return (b.x - x) ** 2 + (b.z - z) ** 2 < d * d; })
      && !this.wegNah(x, z, R + 1, (s) => segAbstand(x, z, s.a[0], s.a[1], s.b[0], s.b[1]) < R * 0.94 + breite(s) - 0.08)
      && !this.mauerNah(x, z, R + 0.25);
  }
  mauerNah(x, z, r) { return this.m.some((m) => m.punkte.some((p, i) => { const q = m.punkte[(i + 1) % m.punkte.length]; return Math.abs(p[0] - x) < 12 && Math.abs(p[1] - z) < 12 && segAbstand(x, z, p[0], p[1], q[0], q[1]) < r; })); }
  // Trägt der Boden? Auch die Ecken müssen trocken stehen, und zwar noch dann, wenn das Meer durch die Wärme der Industriezeit um gut einen Meter gestiegen ist
  boden(x, z, R, flach = 0.62, hoch = 11) {
    const w = this.welt, m = baugrund(w) - 0.55, h = w.h(x, z); if (h < baugrund(w) || h - w.meer > hoch || w.neigung(x, z) > flach || !w.drin(x, z)) return false;
    const q = R * 0.8; return w.h(x + q, z) - m > 0.4 && w.h(x - q, z) - m > 0.4 && w.h(x, z + q) - m > 0.4 && w.h(x, z - q) - m > 0.4;
  }
}

// ---------- Straßenmuster ----------
// Jedes liefert Linienzüge { art, p: [[x, z], …] } um die Mitte o, gedreht um w, von Radius r0 bis r1
const punkt = (o, a, r) => [o.x + Math.cos(a) * r, o.z + Math.sin(a) * r];
function gitter(o, w, r0, r1, a, b, haupt) {
  const l = [], c = Math.cos(w), s = Math.sin(w), P = (u, v) => [o.x + u * c - v * s, o.z + u * s + v * c];
  for (const [weit, quer, dreh] of [[a, b, false], [b, a, true]]) for (let i = -Math.floor(r1 / weit); i <= r1 / weit; i++) {
    const u = i * weit, lang = Math.floor(Math.sqrt(Math.max(0, r1 * r1 - u * u)) / quer + 0.35), art = haupt(i, dreh) ? 'strasse' : 'gasse';
    for (let k = -lang; k < lang; k++) { if (i === 0 && (k === 0 || k === -1)) { const v0 = k < 0 ? -quer : 3.1, v1 = k < 0 ? -3.1 : quer; l.push({ art, p: dreh ? [P(v0, u), P(v1, u)] : [P(u, v0), P(u, v1)] }); continue; } l.push({ art, p: dreh ? [P(k * quer, u), P((k + 1) * quer, u)] : [P(u, k * quer), P(u, (k + 1) * quer)] }); }
  }
  if (r0 < 1) l.push({ art: 'gasse', p: [0, 1, 2, 3, 4].map((i) => punkt(o, w + i * Math.PI / 2, 3.1)) });
  return l;
}
const kreis = (o, r, n, von, bis, wackel = () => 0) => Array.from({ length: n + 1 }, (_, i) => punkt(o, von + (bis - von) * (i / n), r + wackel(i % n)));
function strahlen(o, w, n, von, bis, art, krumm) {
  const l = []; for (let i = 0; i < n; i++) { const p = []; let a = w + i * 6.2832 / n + (krumm ? (streu(o.id, i, 3) - 0.5) * 0.5 : 0); for (let r = Math.max(von, 0.1); r < bis + 0.1; r += 4) { p.push(punkt(o, a + krumm * (streu(o.id, i, Math.round(r)) - 0.5) * 2.4 / Math.max(r, 4), r)); } if (p.length > 1) l.push({ art: typeof art === 'function' ? art(i) : art, p }); } return l;
}
// Folgt der Höhenlinie durch (x, z) in eine Richtung
function hoehenlinie(welt, x, z, sinn, weit) {
  const p = [[x, z]], h0 = welt.h(x, z); let px = x, pz = z, vx = 0, vz = 0;
  for (let d = 0; d < weit; d += 3.6) {
    let gx = welt.h(px + 1.2, pz) - welt.h(px - 1.2, pz), gz = welt.h(px, pz + 1.2) - welt.h(px, pz - 1.2); const l = Math.hypot(gx, gz) || 1e-3; gx /= l; gz /= l;
    let dx = -gz * sinn, dz = gx * sinn; if (vx || vz) { if (dx * vx + dz * vz < 0.2) { dx = vx; dz = vz; } else { dx = dx * 0.6 + vx * 0.4; dz = dz * 0.6 + vz * 0.4; const q = Math.hypot(dx, dz); dx /= q; dz /= q; } }
    let nx = px + dx * 3.6, nz = pz + dz * 3.6; const k = klemme((h0 - welt.h(nx, nz)) / (l / 2.4 + 0.05), -1.3, 1.3); nx += gx * k; nz += gz * k;
    vx = dx; vz = dz; px = nx; pz = nz; p.push([nx, nz]);
  }
  return p;
}
function terrassen(welt, o, r0, r1, start, gx, gz, stufen) {
  const l = [], nah = [];
  for (const k of stufen) { const x = start[0] + gx * k * 5.6, z = start[1] + gz * k * 5.6; if (Math.hypot(x - o.x, z - o.z) > r1 + 2) continue; const a = hoehenlinie(welt, x, z, 1, r1), b = hoehenlinie(welt, x, z, -1, r1); l.push({ art: k ? 'gasse' : 'strasse', p: [...b.slice(1).reverse(), ...a] }); nah.push([a, b]); }
  // Treppen und Quergassen verbinden die Reihen
  for (const t of [0, 2, 4, 6]) for (const seite of t ? [0, 1] : [0]) for (let i = 1; i < nah.length; i++) { const p = nah[i - 1][seite][t], q = nah[i][seite][t]; if (p && q && Math.hypot(p[0] - q[0], p[1] - q[1]) < 10) l.push({ art: t === 0 ? 'strasse' : 'gasse', p: [p, q] }); }
  return l;
}
export function gefaelle(welt, x, z, d = 5) { const gx = welt.h(x + d, z) - welt.h(x - d, z), gz = welt.h(x, z + d) - welt.h(x, z - d), l = Math.hypot(gx, gz); return [gx / (l || 1), gz / (l || 1), l / (2 * d)]; }
export function uferNah(welt, x, z, weit = 16) { let b = null; for (let a = 0; a < 6.28; a += 0.26) for (let d = 2; d <= weit; d += 1) if (welt.h(x + Math.cos(a) * d, z + Math.sin(a) * d) < 0.7) { if (!b || d < b[1]) b = [a, d]; break; } return b; }

const MUSTER = {
  rundling: (welt, o, r0, r1, w) => [...[4.8, 11, 17.5, 24].filter((r) => r > r0 - 1 && r <= r1 + 0.5).map((r, k) => ({ art: 'gasse', p: kreis(o, r, Math.round(r * 1.6), w, w + (k ? 4.4 + streu(o.id, k) * 1.8 : 6.2832)) })), ...strahlen(o, w, 4 + (o.id % 2), Math.max(4.8, r0 - 1), r1, (i) => (i < 2 ? 'strasse' : 'gasse'), 0.5)],
  strasse: (welt, o, r0, r1, w) => {
    const c = Math.cos(w), s = Math.sin(w), ph = streu(o.id, 1) * 6, biegung = (u) => 2.8 + (Math.sin(u * 0.16 + ph) - Math.sin(ph)) * 1.8, P = (u, v) => [o.x + u * c - (v + biegung(u)) * s, o.z + u * s + (v + biegung(u)) * c], l = [];      // die Straße führt am Feuer vorbei, nicht hindurch
    for (const g of [1, -1]) { const p = []; for (let u = r0 < 1 ? 0 : r0 - 1; u <= r1 + 3; u += 4) p.push(P(g * u, 0)); l.push({ art: 'strasse', p }); for (let u = 6, k = 0; u < r1; u += 6.2, k++) { const q = (k + (g > 0 ? 1 : 0)) % 2 ? 1 : -1; l.push({ art: 'gasse', p: [P(g * u, 0), P(g * u, q * 3.6), P(g * u, q * 7)] }); if (r1 > 12) l.push({ art: 'gasse', p: [P(g * u, 0), P(g * u, -q * 3.6), P(g * u, -q * 7)] }); } if (r1 > 12) for (const q of [1, -1]) { const b = []; for (let u = 0; u <= r1 - 2; u += 4) b.push(P(g * u, q * 7)); l.push({ art: 'gasse', p: b }); } }
    return l;
  },
  haufen: (welt, o, r0, r1, w) => {
    const l = []; let nr = 0; const ast = (x, z, a, r, art) => { const p = [[x, z]], zweige = []; for (let k = 0; k < 9; k++) { a += (streu(o.id, nr, k) - 0.5) * 0.95; x += Math.cos(a) * 3.7; z += Math.sin(a) * 3.7; p.push([x, z]); if (Math.hypot(x - o.x, z - o.z) > r) break; if (k % 2 === 1) zweige.push([x, z, a]); } l.push({ art, p }); nr++; return zweige; };
    const n = 4 + o.id % 2; for (let i = 0; i < n; i++) { const a = w + i * 6.2832 / n + (streu(o.id, i, 9) - 0.5) * 0.6, s = punkt(o, a, 3); for (const [x, z, b] of ast(s[0], s[1], a, r1, i ? 'gasse' : 'strasse')) ast(x, z, b + (streu(o.id, nr, 77) < 0.5 ? 1.25 : -1.25), r1, 'gasse'); }
    l.push({ art: 'gasse', p: kreis(o, 3.2, 8, w, w + 6.2832) }); return l;
  },
  hang: (welt, o, r0, r1, w) => { const [gx, gz, s] = gefaelle(welt, o.x, o.z); if (s < 0.08) return MUSTER.haufen(welt, o, r0, r1, w); const n = Math.ceil(r1 / 5.6), st = []; for (let k = -n; k <= n; k++) st.push(k); return terrassen(welt, o, r0, r1, [o.x + gx * 3, o.z + gz * 3], gx, gz, st); },
  hafen: (welt, o, r0, r1, w) => {
    const u = uferNah(welt, o.x, o.z, r1 + 8); if (!u) return MUSTER.strasse(welt, o, r0, r1, w); let d = u[1] - 1; while (d > 0 && welt.h(o.x + Math.cos(u[0]) * d, o.z + Math.sin(u[0]) * d) < 1.25) d -= 0.5;
    const st = []; for (let k = 0; k <= Math.ceil((r1 + d) / 5.6); k++) st.push(k); return terrassen(welt, o, r0, r1 + 3, punkt(o, u[0], Math.max(0, d)), -Math.cos(u[0]), -Math.sin(u[0]), st);
  },
  raster: (welt, o, r0, r1, w) => gitter(o, w, r0, r1, 6.5, 6.5, (i) => i === 0),
  kern: (welt, o, r0, r1, w) => [...[5, 11.2, 17.6, 24].filter((r) => r > r0 - 1 && r <= r1 + 0.5).map((r, k) => ({ art: 'gasse', p: kreis(o, r, Math.round(r * 1.5), w, w + 6.2832, (i) => (streu(o.id, i, k + 40) - 0.5) * 2) })), ...strahlen(o, w, 5 + (o.id % 2), Math.max(5, r0 - 1), r1, (i) => (i % 2 ? 'gasse' : 'strasse'), 1)],
  ring: (welt, o, r0, r1, w) => [...[5, 11.6, 18.2, 24.8].filter((r) => r > r0 - 1 && r <= r1 + 0.5).map((r, k) => ({ art: k % 2 ? 'strasse' : 'gasse', p: kreis(o, r, Math.round(r * 1.5), w, w + 6.2832) })), ...strahlen(o, w, 6, Math.max(5, r0 - 1), r1, 'strasse', 0), ...(r1 > 14 ? strahlen(o, w + 0.5236, 6, Math.max(11.6, r0 - 1), r1, 'gasse', 0) : [])],
  block: (welt, o, r0, r1, w) => gitter(o, w, r0, r1, 8.4, 6.6, (i, d) => !d || i % 2 === 0),
  garten: (welt, o, r0, r1, w) => { const l = []; for (let i = 0; i < 4; i++) { const p = []; for (let r = Math.max(4.2, r0 - 1); r <= r1; r += 2.6) p.push(punkt(o, w + i * 1.5708 + Math.log(r / 4) * 1.15, r)); l.push({ art: i % 2 ? 'gasse' : 'strasse', p }); } for (const [r, k] of [[4.2, 0], [10.5, 1], [17, 2], [23.5, 3]]) if (r > r0 - 1 && r <= r1) for (let i = 0; i < (k ? 4 : 1); i++) { const a = w + i * 1.5708 + Math.log(r / 4) * 1.15; l.push({ art: 'gasse', p: kreis(o, r, Math.max(8, Math.round(r * 0.55)), a, a + (k ? 1.0 : 6.2832)) }); } return l; },
};
export const MUSTERNAMEN = Object.keys(MUSTER);

const begehbar = (welt, x, z) => { const h = welt.h(x, z); return h > trocken(welt) && h < 12.5 && welt.drin(x, z) && welt.neigung(x, z) < 0.95; };
// Legt die Straßen eines Viertels an. Nur was trocken liegt, nicht durch Häuser führt und am Netz hängt, wird gebaut.
// Äcker weichen der Stadt: Sie kommen in die Liste weg
export function legeStrassen(welt, ra, netz, o, muster, r0, r1, w, stufe, hoechstens, nachbarn = []) {
  const vorrat = [], neu = [], weg = new Set(), start = netz.length === 0;
  for (const { art, p } of MUSTER[muster](welt, o, r0, r1, w)) for (let i = 1; i < p.length; i++) {
    const n = Math.max(1, Math.ceil(Math.hypot(p[i][0] - p[i - 1][0], p[i][1] - p[i - 1][1]) / 5.2));
    for (let k = 0; k < n; k++) {
      const a = [p[i - 1][0] + (p[i][0] - p[i - 1][0]) * k / n, p[i - 1][1] + (p[i][1] - p[i - 1][1]) * k / n], b = [p[i - 1][0] + (p[i][0] - p[i - 1][0]) * (k + 1) / n, p[i - 1][1] + (p[i][1] - p[i - 1][1]) * (k + 1) / n];
      const da = Math.hypot(a[0] - o.x, a[1] - o.z), db = Math.hypot(b[0] - o.x, b[1] - o.z); if (Math.max(da, db) < r0 - 1 || Math.min(da, db) > r1 + 3.5) continue;
      vorrat.push({ a, b, art });
    }
  }
  // Von innen nach außen, damit das erste Stück nahe der Mitte liegt
  const fern = (s) => Math.hypot((s.a[0] + s.b[0]) / 2 - o.x, (s.a[1] + s.b[1]) / 2 - o.z), da = [...netz]; vorrat.sort((s, t) => fern(s) - fern(t)); let offen = vorrat, los = true, stege = 0;
  while (los && neu.length < hoechstens) {
    los = false; const rest = [];
    for (const s of offen) {
      if (neu.length >= hoechstens) break;
      const an = (p) => { if (start && !da.length) return p; let b = null, bd = 1.35; for (const q of da) { const d = segAbstand(p[0], p[1], q.a[0], q.a[1], q.b[0], q.b[1]); if (d < bd) { bd = d; b = q; } } return b ? naechster(p[0], p[1], b) : null; };
      const pa = an(s.a), pb = an(s.b); if (!pa && !pb) { rest.push(s); continue; }
      const t = { a: (pa || s.a).map(r2), b: (pb || s.b).map(r2), stufe, art: s.art, ort: o.id }, l = Math.hypot(t.a[0] - t.b[0], t.a[1] - t.b[1]); if (l < 1.2) continue;
      const mx = (t.a[0] + t.b[0]) / 2, mz = (t.a[1] + t.b[1]) / 2; if (!begehbar(welt, mx, mz) || !begehbar(welt, ...t.a) || !begehbar(welt, ...t.b)) continue;
      const grenz = Math.min(1.7, l * 0.42); if (da.some((q) => segAbstand(mx, mz, q.a[0], q.a[1], q.b[0], q.b[1]) < grenz)) continue;      // dort verläuft schon eine
      if (nachbarn.some((n) => Math.hypot(n.x - mx, n.z - mz) < Math.hypot(o.x - mx, o.z - mz) + 6)) continue;      // der grüne Streifen bleibt frei
      const aecker = []; if (ra.hausNah(mx, mz, l / 2 + GROESSTER + 1, (b) => { if (segAbstand(b.x, b.z, t.a[0], t.a[1], t.b[0], t.b[1]) > radius(b.typ) * 0.94 + breite(t) - 0.08) return false; if (ACKER.has(b.typ)) { aecker.push(b); return false; } return true; })) continue;
      if (ra.m.some((m) => m.punkte.some((p, i) => { const q = m.punkte[(i + 1) % m.punkte.length]; if (schneiden(t.a, t.b, p, q)) return m.ort !== o.id || Math.abs((q[0] - p[0]) * (t.b[1] - t.a[1]) - (q[1] - p[1]) * (t.b[0] - t.a[0])) < 0.35 * l * Math.hypot(q[0] - p[0], q[1] - p[1]); return segAbstand(mx, mz, p[0], p[1], q[0], q[1]) < breite(t) + 0.15; }))) continue;      // durch die eigene Mauer nur durchs Tor, nie an ihr entlang
      for (const b of aecker) weg.add(b); da.push(t); neu.push(t); ra.weg(t); los = true;
    }
    offen = rest;
    // Hängt ein Teil des Musters in der Luft, verbindet ihn ein kurzes Stück mit dem Netz
    if (!los && stege++ < 10 && da.length) {
      let best = null, bd = 7.5; for (const s of offen) for (const p of [s.a, s.b]) for (const q of da) { const n = naechster(p[0], p[1], q), d = Math.hypot(n[0] - p[0], n[1] - p[1]); if (d < bd && begehbar(welt, ...p) && begehbar(welt, (n[0] + p[0]) / 2, (n[1] + p[1]) / 2)) { bd = d; best = [s, p, n]; } }
      if (best) { offen = offen.filter((s) => s !== best[0]); offen.unshift({ a: best[2], b: best[1], art: 'gasse' }, best[0]); los = true; }
    }
  }
  return { neu, weg: [...weg] };
}

// ---------- Bauplätze an der Straße ----------
// Jeder Bau hat seinen Ort in der Stadt: Rathaus und Markt in die Mitte, Fabrik und Bahnhof an den Rand, der Turm nach oben
const LAGE = { haus: 0, markt: 0, rathaus: 0, tempel: 0.1, denkmal: 0.1, schule: 0.35, speicher: 0.5, werkstatt: 0.6, klinik: 0.5, park: 0.45, arena: 0.7, bahnhof: 0.8, fabrik: 1, kraftwerk: 1.1, muehle: 1, kuppel: 1, turm: 1 };
export function baulos(sim, ra, o, strassen, typ, nachbarn = [], innen = 3.2) {
  const z = sim.z, welt = sim.welt, R = radius(typ), soll = (LAGE[typ] ?? 0.5) * o.r, mitte = ['markt', 'rathaus', 'denkmal', 'tempel'].includes(typ), unruhe = typ === 'haus' ? 4.5 : 1.5; let best = null, bw = 1e9;
  for (const s of strassen) {
    const [ax, az] = s.a, dx = s.b[0] - ax, dz = s.b[1] - az, l = Math.hypot(dx, dz), ux = dx / l, uz = dz / l, ab = breite(s) + R + 0.04; if (s.art === 'bruecke') continue;
    if (Math.abs(ax - o.x) > o.r + 12 || Math.abs(az - o.z) > o.r + 12) continue;
    for (let t = 0.3 + z.zahl() * 0.6; t < l; t += 1.3) for (const g of [1, -1]) {
      const x = ax + ux * t - uz * ab * g, q = az + uz * t + ux * ab * g, d = Math.hypot(x - o.x, q - o.z); if (d < innen + (mitte ? R * 0.7 : R) || d > o.r + 2.5) continue;
      const wert = Math.abs(d - soll) + z.zahl() * unruhe - (s.art === 'strasse' ? 1 : 0) - (typ === 'turm' || typ === 'muehle' ? welt.h(x, q) * 0.8 : 0); if (wert >= bw || nachbarn.some((n) => Math.hypot(n.x - x, n.z - q) < d + 8)) continue;
      if (!ra.boden(x, q, R, 0.66) || !ra.frei(x, q, R)) continue;
      bw = wert; best = { x: r2(x), z: r2(q), rot: r2(Math.atan2(uz * g, -ux * g)) };
    }
  }
  return best;
}
// Felder und Weiden: Streifen an Streifen rings um den Ort, auf gutem, flachem Boden
export function ackerlos(sim, ra, o, felder, typ, weit = 0) {
  const z = sim.z, welt = sim.welt, R = radius(typ), c = Math.cos(o.w), s = Math.sin(o.w); let best = null, bw = 1e9; const pruefe = (x, q, reihe) => {
    const d = Math.hypot(x - o.x, q - o.z); if (d < 5.5 + R || d > o.r + 17 + weit) return; const wert = Math.max(0, d - o.r) * 0.28 + Math.max(0, o.r * 0.8 - d) * 0.5 - welt.grenze[welt.zelle(x, q)] * 2.2 - reihe + z.zahl() * 1.5; if (wert >= bw) return;
    if (!ra.boden(x, q, R, typ === 'feld' ? 0.45 : 0.55) || !ra.frei(x, q, R, -0.1)) return; bw = wert; best = { x: r2(x), z: r2(q), rot: r2(-o.w) };
  };
  for (const f of felder) for (const [u, v] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) pruefe(f.x + (u * c - v * s) * 3.45, f.z + (u * s + v * c) * 3.45, 2.2);
  for (let i = 0; i < 34; i++) { const a = z.bereich(0, 6.283), d = o.r * 0.7 + 2.5 + z.zahl() * (10 + weit); pruefe(o.x + Math.cos(a) * d, o.z + Math.sin(a) * d, 0); }
  return best;
}
// Was weder Straße noch Acker braucht: Windräder auf die Höhe, die Startrampe weit hinaus
export function freilos(sim, ra, o, typ, von, bis) {
  const z = sim.z, welt = sim.welt, R = radius(typ); let best = null, bw = 1e9;
  for (let i = 0; i < 46; i++) { const a = z.bereich(0, 6.283), d = von + z.zahl() * (bis - von), x = o.x + Math.cos(a) * d, q = o.z + Math.sin(a) * d, wert = d * 0.12 - (typ === 'windrad' || typ === 'turm' ? welt.h(x, q) : 0); if (wert >= bw || !ra.boden(x, q, R, 0.62) || !ra.frei(x, q, R)) continue; bw = wert; best = { x: r2(x), z: r2(q), rot: r2(Math.atan2(o.x - x, o.z - q)) }; }
  return best;
}

// ---------- Mauern ----------
// Ein Ring um die Häuser: der günstigste geschlossene Weg um die Mitte. Aus jeder der ECKEN Richtungen kommt ein Punkt, je Richtung stehen Abstände im Schritt STUFE zur Wahl.
// Verboten ist jede Kante durch ein Gebäude (auch eines Nachbarn), an einer anderen Mauer oder im Wasser. Teuer sind ausgesperrte Häuser, weite Umwege, Zacken,
// Äcker im Weg (sie weichen, Liste weg) und Straßen, die nicht sauber durch ein Tor führen. Findet sich kein Ring, gibt es keine Mauer
const ECKEN = 26, SCHRITT = 0.7, SPRUNG = 7, INNEN = 2.2;
// Die Ortsmitte liegt oft am Strand. Gezogen wird von dort aus, wo ringsum am meisten Land ist: Ortsmitte, Schwerpunkt der Häuser oder dazwischen
function pol(welt, o, haeuser) {
  const n = haeuser.length || 1, x = haeuser.reduce((a, b) => a + b.x, 0) / n, z = haeuser.reduce((a, b) => a + b.z, 0) / n; let best = { x: o.x, z: o.z }, bw = -1;      // steht der Ort auf allen Seiten am Wasser, bleibt es bei seiner Mitte
  for (const t of [0, 0.5, 1, 1.5]) { const p = { x: o.x + (x - o.x) * t, z: o.z + (z - o.z) * t }; let w = 9; for (let i = 0; i < 13; i++) { let d = 0; while (d < 9) { const q = punkt(p, i * 0.4833, d + 1); if (welt.h(q[0], q[1]) < trocken(welt)) break; d++; } w = Math.min(w, d); } if (w > bw + 1) { bw = w; best = p; } }
  return { ...best, id: o.id, r: o.r + Math.hypot(best.x - o.x, best.z - o.z) * 0.5 };
}
export function zieheMauer(welt, ort, haeuser, v, ra, stufe) {
  const o = pol(welt, ort, haeuser), weit = o.r + 9, J = Math.floor((weit - INNEN) / SCHRITT) + 1, W = 6.2832 / ECKEN, eigen = new Set(v.haeuser), mauern = ra.m.filter((m) => m.ort !== o.id), bau = [], wege = new Set(), kanten = [];
  ra.hausNah(o.x, o.z, weit + GROESSTER, (b) => { if (Math.hypot(b.x - o.x, b.z - o.z) < weit + 4) bau.push(b); return false; }); ra.wegNah(o.x, o.z, weit, (s) => { wege.add(s); return false; });
  for (const m of mauern) m.punkte.forEach((p, i) => { const q = m.punkte[(i + 1) % m.punkte.length]; if (segAbstand(o.x, o.z, p[0], p[1], q[0], q[1]) < weit + 1) kanten.push([p, q]); });
  // Was ein Segment der Torte berührt: Abstand zum Mittelstrahl und die Nähe der Mitte entscheiden grob vor
  const nahe = (i, punkte, r) => { const a = (i + 0.5) * W, c = Math.cos(a), s = Math.sin(a); return punkte.some(([x, z]) => { const dx = x - o.x, dz = z - o.z, l = dx * c + dz * s, q = Math.abs(dz * c - dx * s); return l > -r && q < Math.max(0, l) * 0.125 + r + 0.4; }); };
  const P = Array.from({ length: ECKEN }, (_, i) => Array.from({ length: J }, (_, j) => punkt(o, i * W, INNEN + j * SCHRITT))), gut = P.map((l) => l.map(([x, z]) => welt.h(x, z) > trocken(welt) && welt.neigung(x, z) < 1.5 && welt.drin(x, z)));
  const knoten = P.map((_, i) => { const da = haeuser.filter((b) => { const a = Math.atan2(b.z - o.z, b.x - o.x) - i * W; return Math.abs(Math.atan2(Math.sin(a), Math.cos(a))) <= W / 2; }).map((b) => [Math.hypot(b.x - o.x, b.z - o.z) + radius(b.typ) * 0.5, b]); return Array.from({ length: J }, (_, j) => { const d = INNEN + j * SCHRITT; let k = d * 0.16; for (const [x] of da) if (x > d) k += x > o.r + 3.5 ? 1 : 3.2; return k; }); });
  const kante = P.map((_, i) => {
    const n = (i + 1) % ECKEN, hier = bau.filter((b) => nahe(i, [[b.x, b.z]], radius(b.typ) + 0.4)), strassen = [...wege].filter((s) => nahe(i, [s.a, s.b, [(s.a[0] + s.b[0]) / 2, (s.a[1] + s.b[1]) / 2]], 1.6)), zaun = kanten.filter(([p, q]) => nahe(i, [p, q, [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2]], 2.2)), l = new Float64Array(J * (2 * SPRUNG + 1)).fill(Infinity);
    for (let j = 0; j < J; j++) if (gut[i][j]) for (let d = -SPRUNG; d <= SPRUNG; d++) {
      const k = j + d; if (k < 0 || k >= J || !gut[n][k]) continue; const a = P[i][j], b = P[n][k], mx = (a[0] + b[0]) / 2, mz = (a[1] + b[1]) / 2; let w = Math.abs(d) * 0.3 + d * d * 0.07, tore = 0;
      for (const h of hier) { const e = segAbstand(h.x, h.z, a[0], a[1], b[0], b[1]), R = radius(h.typ); if (e >= R + 0.4) continue; if (ACKER.has(h.typ) && eigen.has(h)) w += 2; else if (e >= R + 0.1) w += 0.7; else { w = Infinity; break; } } if (w === Infinity) continue;
      if (zaun.some(([p, q]) => schneiden(a, b, p, q) || segAbstand(p[0], p[1], a[0], a[1], b[0], b[1]) < 1.2 || segAbstand(a[0], a[1], p[0], p[1], q[0], q[1]) < 1.2)) continue;
      if (welt.h(mx, mz) < trocken(welt)) continue;
      for (const s of strassen) {
        if (schneiden(a, b, s.a, s.b)) { const x1 = b[0] - a[0], y1 = b[1] - a[1], x2 = s.b[0] - s.a[0], y2 = s.b[1] - s.a[1], q = x1 * y2 - y1 * x2, t = ((s.a[0] - a[0]) * y2 - (s.a[1] - a[1]) * x2) / q; w += 0.5 + (t < 0.15 || t > 0.85 ? 0.8 : 0) + (Math.abs(q) < 0.45 * Math.hypot(x1, y1) * Math.hypot(x2, y2) ? 2.5 : 0) + tore++ * 1.2; }
        else if (segAbstand((s.a[0] + s.b[0]) / 2, (s.a[1] + s.b[1]) / 2, a[0], a[1], b[0], b[1]) < breite(s) + 0.3) w += 3; else if (Math.min(segAbstand(s.a[0], s.a[1], a[0], a[1], b[0], b[1]), segAbstand(s.b[0], s.b[1], a[0], a[1], b[0], b[1])) < breite(s) + 0.2) w += 1;
      }
      l[j * (2 * SPRUNG + 1) + d + SPRUNG] = w + knoten[n][k];
    }
    return l;
  });
  // Von jedem Anfang einmal herum: Am Ende muss der Ring sich schließen
  let best = null, bw = Infinity; const vor = Array.from({ length: ECKEN }, () => new Int8Array(J));
  for (let j0 = 0; j0 < J; j0++) {
    if (!gut[0][j0]) continue; let w = new Float64Array(J).fill(Infinity); w[j0] = 0;
    for (let i = 0; i < ECKEN; i++) { const n = new Float64Array(J).fill(Infinity), k = kante[i], von = vor[i]; for (let j = 0; j < J; j++) { if (w[j] >= bw) continue; for (let d = Math.max(-SPRUNG, -j), e = Math.min(SPRUNG, J - 1 - j); d <= e; d++) { const x = w[j] + k[j * (2 * SPRUNG + 1) + d + SPRUNG]; if (x < n[j + d]) { n[j + d] = x; von[j + d] = d; } } } w = n; }
    if (w[j0] < bw) { bw = w[j0]; best = []; for (let i = ECKEN - 1, j = j0; i >= 0; i--) { j -= vor[i][j]; best.unshift(P[i][j].map(r2)); } }
  }
  if (!best) return null; const m = { ort: o.id, punkte: best, tore: [], stufe }; if (haeuser.filter((b) => !innen(m, b.x, b.z)).length > haeuser.length * 0.4) return null;
  return { ring: setzeTore(m, [...wege]), weg: bau.filter((b) => ACKER.has(b.typ) && durchMauer(m, b)) };
}
// Liegt der Punkt innerhalb des Rings?
export function innen(m, x, z) { const p = m.punkte; let in_ = false; for (let i = 0, j = p.length - 1; i < p.length; j = i++) if (p[i][1] > z !== p[j][1] > z && x < (p[j][0] - p[i][0]) * (z - p[i][1]) / (p[j][1] - p[i][1]) + p[i][0]) in_ = !in_; return in_; }
// Steht der Bau in einem Stück Mauer, das es noch gibt?
export const durchMauer = (m, b) => m.punkte.some((p, i) => { const q = m.punkte[(i + 1) % m.punkte.length]; return Math.abs(p[0] - b.x) < 12 && Math.abs(p[1] - b.z) < 12 && !m.luecken?.includes(i) && segAbstand(b.x, b.z, p[0], p[1], q[0], q[1]) < radius(b.typ) + 0.05; });
// Wo eine Straße den Ring kreuzt, steht ein Tor, und nur dort. Wird nach jedem Umbau der Straßen neu bestimmt. extra: Tore, für die ein Punkt in den Ring eingefügt wurde
export function setzeTore(m, strassen) {
  const alt = m.punkte, N = alt.length, extra = new Set(m.extra), p = alt.filter((_, i) => !extra.has(i)), aus = [], tore = [], neu = [], da = [], ecken = new Set(), n = p.length, versorgt = (s) => da.some((q) => segAbstand(q[0], q[1], s.a[0], s.a[1], s.b[0], s.b[1]) < 0.9);
  const einsatz = p.map((a, i) => {
    const b = p[(i + 1) % n], l = Math.hypot(b[0] - a[0], b[1] - a[1]), t = []; if (l < 0.1) return t; const x0 = Math.min(a[0], b[0]) - 2, x1 = Math.max(a[0], b[0]) + 2, z0 = Math.min(a[1], b[1]) - 2, z1 = Math.max(a[1], b[1]) + 2, nimm = (s, k) => {
      if (versorgt(s)) return; const q = k * l < 0.9 ? i : (1 - k) * l < 0.9 ? (i + 1) % n : -1; if (q >= 0 && segAbstand(p[q][0], p[q][1], s.a[0], s.a[1], s.b[0], s.b[1]) < 1.1) { ecken.add(q); da.push(p[q]); } else { const e = [r2(a[0] + (b[0] - a[0]) * k), r2(a[1] + (b[1] - a[1]) * k)]; t.push([k, e]); da.push(e); } };
    for (const s of strassen) { if (Math.max(s.a[0], s.b[0]) < x0 || Math.min(s.a[0], s.b[0]) > x1 || Math.max(s.a[1], s.b[1]) < z0 || Math.min(s.a[1], s.b[1]) > z1) continue; if (schneiden(a, b, s.a, s.b)) { const u = b[0] - a[0], w = b[1] - a[1], x2 = s.b[0] - s.a[0], y2 = s.b[1] - s.a[1]; nimm(s, ((s.a[0] - a[0]) * y2 - (s.a[1] - a[1]) * x2) / (u * y2 - w * x2)); } }
    return t;
  });
  // Straßen, die knapp vor der Mauer enden, bekommen auch eins
  p.forEach((a, i) => { const b = p[(i + 1) % n], l = (b[0] - a[0]) ** 2 + (b[1] - a[1]) ** 2; if (l < 4) return; for (const s of strassen) if (s.art === 'strasse') for (const e of [s.a, s.b]) { if (segAbstand(e[0], e[1], a[0], a[1], b[0], b[1]) >= 1.5 || versorgt(s)) continue; const k = ((e[0] - a[0]) * (b[0] - a[0]) + (e[1] - a[1]) * (b[1] - a[1])) / l, q = [r2(a[0] + (b[0] - a[0]) * k), r2(a[1] + (b[1] - a[1]) * k)]; if (k < 0.2 || k > 0.8 || da.some((t) => Math.hypot(t[0] - q[0], t[1] - q[1]) < 3)) continue; einsatz[i].push([k, q]); da.push(q); } });
  p.forEach((a, i) => { if (ecken.has(i)) tore.push(aus.length); aus.push(a); for (const [, q] of einsatz[i].sort((x, y) => x[0] - y[0])) { tore.push(aus.length); neu.push(aus.length); aus.push(q); } });
  const ring = { ...m, punkte: aus, tore, extra: neu };
  // Lücken gehören zu Stellen, nicht zu Nummern: Nach dem Einfügen von Toren zählen die Kanten anders
  if (m.luecken) ring.luecken = aus.flatMap((a, i) => { const b = aus[(i + 1) % aus.length], x = (a[0] + b[0]) / 2, z = (a[1] + b[1]) / 2; return m.luecken.some((k) => { const c = alt[k % N], d = alt[(k + 1) % N]; return segAbstand(x, z, c[0], c[1], d[0], d[1]) < 0.06; }) ? [i] : []; });
  return ring;
}

// ---------- Wege von Ort zu Ort ----------
const WZ = 2, WN = (HALB * 2) / WZ, kosten = new Float32Array(WN * WN), vorg = new Int32Array(WN * WN), boden = new Float32Array(WN * WN);
const wz = (x) => klemme((x + HALB) / WZ | 0, 0, WN - 1), wx = (i) => (i + 0.5) * WZ - HALB;
// Günstigster Weg übers Gelände: meidet Steilhang, Häuser und Wasser, nimmt gern, was schon getreten ist. Liefert Punkte [x, z, nass]
export function wegsuche(welt, ra, ax, az, bx, bz, nass = 9) {
  const ziel = wz(bz) * WN + wz(bx), start = wz(az) * WN + wz(ax); kosten.fill(Infinity); boden.fill(-1); vorg.fill(-1);
  const grund = (k) => {
    if (boden[k] >= 0) return boden[k]; const x = wx(k % WN), z = wx(k / WN | 0), h = welt.h(x, z); let f = 1;
    if (!welt.drin(x, z) || h > 13 || h < -4.6) f = Infinity; else if (h < 0.45) f = 11; else if (h < trocken(welt)) f = 4; else { f += welt.neigung(x, z) ** 2 * 7; if (h > 9) f += (h - 9) * 0.6; }
    if (f < Infinity && k !== ziel && k !== start) { ra.hausNah(x, z, GROESSTER + 1, (b) => { if (Math.hypot(b.x - x, b.z - z) < radius(b.typ) + 0.9) { f = ACKER.has(b.typ) ? f + 3 : f + 90; } return false; }); if (ra.wegNah(x, z, 1.2, (s) => segAbstand(x, z, s.a[0], s.a[1], s.b[0], s.b[1]) < 1.2)) f = Math.min(f, 1) * 0.5; }
    return boden[k] = f;
  };
  const halde = [[0, start]]; kosten[start] = 0;
  const rein = (e) => { let i = halde.push(e) - 1; while (i) { const p = i - 1 >> 1; if (halde[p][0] <= halde[i][0]) break; [halde[p], halde[i]] = [halde[i], halde[p]]; i = p; } };
  const raus = () => { const e = halde[0], l = halde.pop(); if (halde.length) { halde[0] = l; let i = 0; for (;;) { let k = 2 * i + 1; if (k >= halde.length) break; if (k + 1 < halde.length && halde[k + 1][0] < halde[k][0]) k++; if (halde[i][0] <= halde[k][0]) break; [halde[i], halde[k]] = [halde[k], halde[i]]; i = k; } } return e; };
  while (halde.length) {
    const [f, k] = raus(); if (k === ziel) break; const i = k % WN, j = k / WN | 0, x = wx(i), z = wx(j); if (f > kosten[k] + Math.hypot(x - bx, z - bz) * 0.5 + 0.01) continue;
    for (let b = -1; b <= 1; b++) for (let a = -1; a <= 1; a++) {
      if (!a && !b || i + a < 0 || j + b < 0 || i + a >= WN || j + b >= WN) continue; const n = (j + b) * WN + i + a, g = grund(n); if (g === Infinity) continue;
      const c = kosten[k] + Math.hypot(a, b) * WZ * g; if (c < kosten[n]) { kosten[n] = c; vorg[n] = k; rein([c + Math.hypot(wx(i + a) - bx, wx(j + b) - bz) * 0.5, n]); }
    }
  }
  if (kosten[ziel] === Infinity || kosten[ziel] > 600) return null;
  const roh = []; for (let k = ziel; k >= 0; k = vorg[k]) roh.push([wx(k % WN), wx(k / WN | 0), welt.h(wx(k % WN), wx(k / WN | 0)) < trocken(welt), welt.h(wx(k % WN), wx(k / WN | 0)) < 0.45]); roh.reverse();
  // Wo schon eine Straße liegt, läuft der neue Weg genau auf ihr
  for (const p of roh) { if (p[2]) continue; let b = null, bd = 1.3; ra.wegNah(p[0], p[1], 1.3, (s) => { const d = segAbstand(p[0], p[1], s.a[0], s.a[1], s.b[0], s.b[1]); if (d < bd && s.art !== 'bruecke') { bd = d; b = s; } return false; }); if (b) [p[0], p[1]] = naechster(p[0], p[1], b); }
  roh[0] = [ax, az, false]; roh[roh.length - 1] = [bx, bz, false];
  let lauf = 0; for (const p of roh) { lauf = p[3] ? lauf + 1 : 0; if (lauf > nass) return null; }
  // Glätten: so weit geradeaus, wie Boden und Häuser es zulassen. Über Wasser schnurgerade
  const glatt = (p, q) => { const l = Math.hypot(q[0] - p[0], q[1] - p[1]), n = Math.ceil(l); if (l > 7.5) return false; for (let i = 0; i <= n; i++) { const x = p[0] + (q[0] - p[0]) * i / n, z = p[1] + (q[1] - p[1]) * i / n; if (!begehbar(welt, x, z) && i && i < n) return false; if (i && i < n && ra.hausNah(x, z, GROESSTER + 1, (b) => Math.hypot(b.x - x, b.z - z) < radius(b.typ) + 0.75)) return false; } return true; };
  const aus = [roh[0]];
  for (let i = 0; i < roh.length - 1;) {
    let j = i + 1; if (roh[j][2]) { while (j < roh.length - 1 && roh[j][2]) j++; aus.push([roh[j][0], roh[j][1], true]); i = j; continue; }
    for (let k = j + 1; k < roh.length && !roh[k][2] && k - i < 6; k++) if (glatt(roh[i], roh[k])) j = k;
    aus.push([roh[j][0], roh[j][1], false]); i = j;
  }
  const durch = (p, q) => ra.hausNah((p[0] + q[0]) / 2, (p[1] + q[1]) / 2, Math.hypot(p[0] - q[0], p[1] - q[1]) / 2 + GROESSTER, (b) => segAbstand(b.x, b.z, p[0], p[1], q[0], q[1]) < radius(b.typ) * 0.6); for (let i = 1; i < aus.length; i++) if (durch(aus[i - 1], aus[i])) return null;
  return aus;      // [x, z, führt das Stück HIERHER über Wasser?]
}

// Straßenstücke, die nach einer Katastrophe nirgends mehr hinführen: Ihr Teil des Netzes berührt weder eine Ortsmitte noch ein Haus. stellen: [[x, z, Reichweite], …]
export function loseWege(wege, stellen) {
  const n = wege.length, f = Array.from({ length: n }, (_, i) => i), wurzel = (i) => { while (f[i] !== i) i = f[i] = f[f[i]]; return i; }, nah = (p, s) => segAbstand(p[0], p[1], s.a[0], s.a[1], s.b[0], s.b[1]) < 0.9, halt = new Set();
  for (let i = 0; i < n; i++) for (let k = i + 1; k < n; k++) { const a = wege[i], b = wege[k]; if (Math.abs(a.a[0] - b.a[0]) > 17 || Math.abs(a.a[1] - b.a[1]) > 17 || wurzel(i) === wurzel(k)) continue; if (nah(a.a, b) || nah(a.b, b) || nah(b.a, a) || nah(b.b, a)) f[wurzel(i)] = wurzel(k); }
  wege.forEach((s, i) => { const k = wurzel(i); if (!halt.has(k) && stellen.some(([x, z, r]) => Math.abs(s.a[0] - x) < r + 8 && segAbstand(x, z, s.a[0], s.a[1], s.b[0], s.b[1]) < r)) halt.add(k); }); return new Set(wege.filter((_, i) => !halt.has(wurzel(i))));
}
// Wie dicht der Wald steht: dieselbe Formel, mit der die Darstellung die Bäume setzt
export const waldDichte = (welt, x, z) => fbm(x * 0.07 + 3, z * 0.07, welt.saat + 71, 3);
