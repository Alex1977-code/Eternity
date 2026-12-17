// Echte Fahrten: Boote, Schiffe, Ballone, Flugzeuge, Gleiter und die Bahn. An Bord sind wirkliche Bewohner.
// Der Ort ist eine reine Funktion der Zeit: Die Simulation setzt damit die Mitreisenden, die Darstellung zeichnet dazwischen flüssig.
import { klemme, weich } from './zufall.js';
import { liste, ortFall, ortMit } from './grammatik.js';
import { REGIONEN, weltstufe } from './weltreiche.js';
import { merke } from './seele.js';
import { sturzOrt } from './zufallsarten.js';

// wo: Wasser, Luft oder Schiene. tempo: Meter je Takt. plaetze: wie viele Bewohner mitfahren. ab/bis: Zeitstufen. hoch: Reiseflughöhe
export const MITTEL = {
  floss: { name: 'Floß', wo: 'wasser', tempo: 0.10, plaetze: 2, ab: 0, bis: 0 }, boot: { name: 'Fischerboot', wo: 'wasser', tempo: 0.15, plaetze: 2, ab: 1, bis: 7 },
  segler: { name: 'Segler', wo: 'wasser', tempo: 0.34, plaetze: 4, ab: 2, bis: 4, fern: true }, dampfer: { name: 'Dampfer', wo: 'wasser', tempo: 0.42, plaetze: 5, ab: 4, bis: 4, fern: true }, frachter: { name: 'Frachter', wo: 'wasser', tempo: 0.42, plaetze: 4, ab: 5, bis: 7, fern: true },
  ballon: { name: 'Ballon', wo: 'luft', tempo: 0.14, plaetze: 2, ab: 3, bis: 4, hoch: 14 }, luftschiff: { name: 'Luftschiff', wo: 'luft', tempo: 0.44, plaetze: 4, ab: 4, bis: 4, hoch: 18, fern: true },
  flugzeug: { name: 'Flugzeug', wo: 'luft', tempo: 1.2, plaetze: 4, ab: 5, bis: 6, hoch: 34, fern: true }, gleiter: { name: 'Gleiter', wo: 'luft', tempo: 1.6, plaetze: 3, ab: 6, bis: 7, hoch: 26, fern: true },
  bahn: { name: 'Zug', wo: 'schiene', tempo: 0.42, plaetze: 4, ab: 4, bis: 6 },
};
export const WEIT_SEE = 185, WEIT_LUFT = 320;      // so weit draußen verschwindet ein Schiff oder Flugzeug im Dunst. Weiter lohnt nicht: Ein Leben dauert nur rund 1000 Takte
const PISTE = 17, r2 = (x) => Math.round(x * 100) / 100;
export const anzahlFahrten = (st, menschen = 0) => (st < 1 ? 1 : st < 3 ? 2 : st < 5 ? 3 : 4) + (menschen > 260 ? 1 : 0);

// ---------- Freier Luftraum ----------
// Dachhöhen im Bild (höchste Form je Typ samt Streckung; test/fahrten.test.js vergleicht sie mit den echten Formen). Häuser nach Zeitstufe und Lage: Rand, Mitte, Kern
const HAUSDACH = [[2.5, 2.5, 2.5], [2.9, 2.9, 2.9], [2.5, 4.4, 5.2], [3.7, 4.8, 5.9], [4.6, 6.7, 7.7], [5.5, 10, 12.8], [7, 12.1, 14.7], [8.5, 13.7, 17]], DACH = { feuer: 0.7, feld: 1, vieh: 1.5, park: 2.1, markt: 3.2, brunnen: 2.2, tempel: 7.5, schule: 4.7, speicher: 3.6, hafen: 4.3, fabrik: 5.2, windrad: 7.5, startrampe: 6.2, kuppel: 2.5, muehle: 5.5, werkstatt: 3.1, turm: 8, rathaus: 6.6, arena: 3.2, bahnhof: 2.9, klinik: 3.8, kraftwerk: 5, denkmal: 6.6 };
export const dachHoehe = (b) => { if (b.typ !== 'haus') return DACH[b.typ] ?? 6; const h = b.hoch ?? 0.5; return HAUSDACH[klemme(b.stufe | 0, 0, 7)][h < 0.34 ? 0 : h < 0.68 ? 1 : 2]; };
// Höhenkarte aus Gelände und Dächern, Zellen von 2 m. Sie wird nur gerechnet, wenn jemand fliegen will und sich seither etwas geändert hat
const KARTEN = new WeakMap(), KN = 100;
function luftkarte(sim) {
  let k = KARTEN.get(sim); if (!k) KARTEN.set(sim, k = { boden: new Float32Array(KN * KN), dach: new Float32Array(KN * KN), v: null, w: null }); const w = sim.welt, wv = `${w.version || 0}|${w.krater?.length || 0}|${Math.floor(sim.takt / 1500)}`;
  if (k.w !== wv) { k.w = wv; k.v = null; for (let j = 0; j < KN; j++) for (let i = 0; i < KN; i++) { const x = i * 2 - 99, z = j * 2 - 99; k.boden[j * KN + i] = Math.max(w.h(x, z), w.h(x - 0.7, z - 0.7), w.h(x + 0.7, z + 0.7), w.h(x - 0.7, z + 0.7), w.h(x + 0.7, z - 0.7)); } }
  if (k.v !== sim.gebaeudeVersion) { k.v = sim.gebaeudeVersion; k.dach.fill(-99); for (const v of sim.voelker) for (const b of v.haeuser) { const t = w.h(b.x, b.z) + 0.35 + dachHoehe(b), r = 1.7; for (let j = Math.floor((b.z - r + 100) / 2); j <= (b.z + r + 100) / 2; j++) for (let i = Math.floor((b.x - r + 100) / 2); i <= (b.x + r + 100) / 2; i++) if (i >= 0 && j >= 0 && i < KN && j < KN) k.dach[j * KN + i] = Math.max(k.dach[j * KN + i], t); } }
  return k;
}
const hoechste = (K, x, z, r) => { let m = -99; for (let j = Math.max(0, Math.floor((z - r + 100) / 2)); j <= Math.min(KN - 1, (z + r + 100) / 2); j++) for (let i = Math.max(0, Math.floor((x - r + 100) / 2)); i <= Math.min(KN - 1, (x + r + 100) / 2); i++) if (K[j * KN + i] > m) m = K[j * KN + i]; return m; };
// Wie hoch ist dort das höchste Dach oder der höchste Boden im Umkreis r? -99: nichts
export const dachUeber = (sim, x, z, r) => hoechste(luftkarte(sim).dach, x, z, r), bodenUeber = (sim, x, z, r) => hoechste(luftkarte(sim).boden, x, z, r);
const BREIT = { ballon: 1.3, luftschiff: 3.4, flugzeug: 2.8, gleiter: 2.2 }, ABSTAND = 1.6, STEIG = { ballon: [34, 26, 20, 15, 11, 8, 5.5], luftschiff: [70, 52, 38, 28, 20, 14], flugzeug: [130, 105, 80, 62], gleiter: [130, 95, 70, 52] };
// Schneller als 1 m je Takt steigt und sinkt nichts, sonst schießt ein Ballon hinter einem Hochhaus in die Höhe wie eine Rakete
const STEILST = 1;
// Sucht zu einem Weg Steigflug und Reisehöhe, die überall Abstand zu Berg und Dächern halten. Liefert die Mühe (0: wie üblich) oder null
function steigflug(sim, f) {
  const M = MITTEL[f.art], b = bahn(f), P = [], y0 = f.y0 || 0, R = BREIT[f.art], jet = f.art === 'flugzeug' || f.art === 'gleiter', ab = jet ? (f.piste || PISTE) * 0.82 : 0; let spitze = -99; const o = {};
  for (let s = jet ? ab : 0.5; s < b.l; s += 1.5) { aufBahn(b, s, o); if (Math.abs(o.x) > 100 || Math.abs(o.z) > 100) continue; const d = dachUeber(sim, o.x, o.z, R), g = sim.welt.h(o.x, o.z), h = Math.max(bodenUeber(sim, o.x, o.z, R), d); spitze = Math.max(spitze, h); P.push([s, d, g, h]); }
  const hoch = Math.max(M.hoch, Math.round(spitze - y0 + ABSTAND + 1.2)); if (hoch > 40) return null;
  for (let i = 0; i < STEIG[f.art].length; i++) {
    f.hoch = hoch; f.steig = STEIG[f.art][i]; let ok = true; if (hoch * 1.5 / f.steig * M.tempo > STEILST) break;
    for (const [s, d, g, h] of P) { const y = flughoehe(f, s, b.l), auf = y - y0; if (y < d + ABSTAND || y < g + Math.min(ABSTAND, auf * 0.6) - 0.1 || auf > 4 && y < h + ABSTAND) { ok = false; break; } }
    if (ok) return i + (hoch - M.hoch) * 0.12;
  }
  return null;
}
// Kommt diese Fahrt, wenn sie bei ab beginnt, jemandem in der Luft zu nahe? Wer noch wartet, schaut später selbst
const in3 = (a, b) => (a.x - b.x) ** 2 + (a.z - b.z) ** 2 < 81 && Math.abs(a.y - b.y) < 6;
export function luftFrei(sim, f, ab, dauer = f.ganz, ort = null) {
  const andere = sim.fahrten.filter((g) => g !== f && MITTEL[g.art].wo === 'luft' && (g.durch || sim.takt >= g.ab)), not = sim.zufaelle.filter((z) => z !== f && z.flug && z.phase === 0 && z.flug !== f); if (!andere.length && !not.length) return true; const a = {}, b = {}, g0 = ort ? null : { ...f, ab };
  for (let t = ab; t <= ab + dauer; t += 2) { if (ort) ort(t, a); else { fahrtOrt(sim, g0, t, a); if (a.teil === 'fort' || a.teil === 'da') continue; } for (const g of andere) if (t < g.ab + g.ganz) { fahrtOrt(sim, g, t, b); if (b.teil !== 'fort' && b.teil !== 'da' && in3(a, b)) return false; } for (const z of not) if (t < z.flug.ab + z.flug.T + z.flug.Tr + 60 && in3(a, sturzOrt(z.flug, t, b))) return false; }
  return true;
}
// Start- und Landeplätze von Ballonen und Luftschiffen samt den ersten Metern ihres Weges
export function landeplaetze(sim) { const l = [], o = {}; for (const f of sim.fahrten || []) if (!f.durch && (f.art === 'ballon' || f.art === 'luftschiff')) { const b = bahn(f); for (const s of f.rund ? [0, 3, 6, b.l - 6, b.l - 3] : [0, 3, 6, 9]) { aufBahn(b, s, o); l.push([o.x, o.z]); } } return l; }
// Höhe eines eigenen Fluges nach s Metern, ohne das Rollen auf der Piste
function flughoehe(f, s, l) {
  const y0 = f.y0 || 0, H = f.hoch ?? MITTEL[f.art].hoch;
  return f.art === 'ballon' || f.art === 'luftschiff' ? y0 + H * weich(0, f.steig ?? (f.rund ? 34 : 70), f.rund ? Math.min(s, l - s) : s) + 0.1 : y0 + H * weich(0, f.steig ?? 130, Math.max(0, s - (f.piste || PISTE) * 0.82));
}

// ---------- Ort als Funktion der Zeit ----------
// Geglättete Bahn durch die Wegpunkte mit Längentafel. Sie hängt nur am Weg und wird einmal je Fahrt gerechnet
const BAHN = new WeakMap();
function bahn(f) {
  let b = BAHN.get(f.weg); if (b) return b; const p = f.weg, n = p.length, X = [], Z = [], S = [0], an = (i) => p[Math.max(0, Math.min(n - 1, i))];
  for (let i = 0; i < n - 1; i++) { const [a, q, c, d] = [an(i - 1), an(i), an(i + 1), an(i + 2)], je = Math.max(4, Math.min(40, Math.round(Math.hypot(c[0] - q[0], c[1] - q[1]) / 2))); for (let k = 0; k < je; k++) { const t = k / je, t2 = t * t, t3 = t2 * t, h = (e) => 0.5 * (2 * q[e] + (c[e] - a[e]) * t + (2 * a[e] - 5 * q[e] + 4 * c[e] - d[e]) * t2 + (3 * q[e] - a[e] - 3 * c[e] + d[e]) * t3); X.push(h(0)); Z.push(h(1)); } }
  X.push(p[n - 1][0]); Z.push(p[n - 1][1]); for (let i = 1; i < X.length; i++) S.push(S[i - 1] + Math.hypot(X[i] - X[i - 1], Z[i] - Z[i - 1]));
  BAHN.set(f.weg, b = { X, Z, S, l: S[S.length - 1] }); return b;
}
// Ort und Richtung nach s Metern Weg
function aufBahn(b, s, o) {
  const S = b.S; let a = 0, e = S.length - 1; while (e - a > 1) { const m = (a + e) >> 1; if (S[m] <= s) a = m; else e = m; }
  const d = S[e] - S[a] || 1, t = klemme((s - S[a]) / d), dx = b.X[e] - b.X[a], dz = b.Z[e] - b.Z[a]; o.x = b.X[a] + dx * t; o.z = b.Z[a] + dz * t; o.r = Math.atan2(dz, dx); return o;
}
export const wegLaenge = (f) => bahn(f).l;
// Zurückgelegter Weg nach t Takten: anfahren, reisen, am Ziel der Hafenseite wieder langsam werden
const ANLAUF = { wasser: 40, luft: 32, schiene: 45 };
const strecke = (t, v, an) => (t < an ? v * t * t / (2 * an) : v * (t - an / 2));
export const fahrzeit = (f) => { const M = MITTEL[f.art], an = f.an0 ?? ANLAUF[M.wo]; return Math.ceil(bahn(f).l / M.tempo + an / 2 * (f.rund ? 2 : 1)); };
// Liefert { x, z, y (über dem Meer), r, neig, roll, s (Weg), hin, sicht 0..1, rad (Fahrwerk 0..1), teil: 'wartet' | 'hin' | 'fort' | 'zurück' | 'da' }
export function fahrtOrt(sim, f, takt = sim.takt, o = {}) {
  const M = MITTEL[f.art], b = bahn(f), an = f.an0 ?? ANLAUF[M.wo], t = takt - f.ab, D = f.dauer; let s, dir = 1; o.rad = 0; o.neig = o.roll = 0;
  if (t < 0) { o.teil = 'wartet'; s = 0; } else if (t >= f.ganz) { o.teil = 'da'; s = f.rund || f.durch ? b.l : 0; dir = f.rund || f.durch ? 1 : -1; }
  else if (f.rund) { o.teil = 'hin'; s = t < D / 2 ? strecke(t, M.tempo, an) : b.l - strecke(D - t, M.tempo, an); }
  else if (f.durch) { o.teil = 'hin'; s = M.tempo * t; }
  else if (t < D) { o.teil = 'hin'; s = strecke(t, M.tempo, an); } else if (t < D + f.pause) { o.teil = 'fort'; s = b.l; } else { o.teil = 'zurück'; s = strecke(f.ganz - t, M.tempo, an); dir = -1; }
  s = klemme(s, 0, b.l); aufBahn(b, s, o); o.s = s; o.hin = dir > 0;
  if (M.wo !== 'schiene') { const p = P1, q = P2; aufBahn(b, Math.max(0, s - 3), p); aufBahn(b, Math.min(b.l, s + 3), q); let d = q.r - p.r; d = Math.atan2(Math.sin(d), Math.cos(d)); o.r = p.r + d / 2; o.roll = klemme(d * dir * (M.wo === 'luft' ? f.art === 'ballon' || f.art === 'luftschiff' ? 0.5 : 4.5 : -0.35), -0.7, 0.7); }
  const weit = Math.hypot(o.x, o.z); o.sicht = M.wo === 'luft' ? weich(f.art === 'luftschiff' && !f.durch ? 190 : WEIT_LUFT, f.art === 'luftschiff' && !f.durch ? 130 : WEIT_LUFT - 60, weit) : weich(WEIT_SEE, WEIT_SEE - 34, weit); if (o.teil === 'fort') o.sicht = 0;
  o.y = sim.welt.meer;
  if (M.wo === 'luft') {
    const y0 = f.y0 || 0;
    if (f.durch) o.y = Math.max(36, M.hoch + 16);
    else if (f.art === 'ballon' || f.art === 'luftschiff') o.y = flughoehe(f, s, b.l); else {
      // Rollen, abheben, steigen: Die Höhe folgt dem Weg, deshalb sinkt das Flugzeug bei der Rückkehr genauso sanft
      const l = f.piste || PISTE, d = Math.max(0, s - l * 0.82), weit2 = f.steig ?? 130, H = f.hoch ?? M.hoch; const linie = flughoehe(f, s, b.l), am = weich(l * 0.95, l * 0.7, s); o.y = f.land && am > 0 ? linie + (sim.welt.h(o.x, o.z) + 0.03 - linie) * am : linie; const steil = H * (weich(0, weit2, d + 2) - weich(0, weit2, d - 0.01)) / 2; o.neig = Math.atan(steil) * dir + (s < l && s > l * 0.55 ? 0.10 * weich(l * 0.55, l * 0.8, s) : 0); o.rad = f.land ? weich(34, 20, s) : 0;
    }
    if (!f.durch) o.roll *= weich(4, 15, o.y - y0);      // dicht über dem Boden keine Schräglage
  } else if (M.wo === 'schiene') o.y = 0;
  if (dir < 0) { o.r += Math.PI; }
  return o;
}
const P1 = {}, P2 = {};

// ---------- Wege suchen ----------
const nass = (sim, x, z, tief = -0.55) => (Math.abs(x) > 98 || Math.abs(z) > 98 ? sim.ort === null : sim.welt.h(x, z) < tief);
function freieBahn(sim, p, tief) { for (let i = 1; i < p.length; i++) { const [ax, az] = p[i - 1], [bx, bz] = p[i], l = Math.hypot(bx - ax, bz - az), n = Math.ceil(l / 1.5); for (let k = i === 1 ? 2 : 0; k <= n; k++) { const x = ax + (bx - ax) * k / n, z = az + (bz - az) * k / n; if (Math.hypot(x, z) < 105 && !nass(sim, x, z, tief)) return false; } } return true; }
// Nächste Uferstelle, von der aus Wasser erreichbar ist: [x, z, Richtung zum Wasser]
export function uferBei(sim, x, z, weit = 60) {
  const a = ufer(sim, x, z, weit, 0.42, 3.6, -0.4); if (a && a[3] < 14) return a.slice(0, 3); const b = ufer(sim, x, z, weit, 1, 5, -0.55); return (a && (!b || a[3] < b[3] + 12) ? a : b)?.slice(0, 3) || null;
}
// hoch: höchste Stelle, die noch als Ufer gilt. tief: so tief muss es l Meter weiter draußen sein
function ufer(sim, x, z, weit, hoch, l, tief) {
  const w = sim.welt, m = w.meer; let best = null, bd = 1e9;
  for (let d = 0; d <= weit && !best; d += 1) for (let a = 0; a < 6.28; a += Math.max(0.1, 1.2 / (d + 1))) {
    const px = x + Math.cos(a) * d, pz = z + Math.sin(a) * d; if (Math.abs(px) > 94 || Math.abs(pz) > 94) continue; const h = w.h(px, pz) - m; if (h < 0.06 || h > hoch) continue;
    let t = 1e9, r = 0; for (let k = 0; k < 8; k++) { const q = k * 0.785, e = w.h(px + Math.cos(q) * l, pz + Math.sin(q) * l); if (e < t) { t = e; r = q; } } if (t > m + tief) continue; if (d < bd) { bd = d; best = [r2(px), r2(pz), r2(r), d]; }
  }
  return best;
}
export function anleger(sim, v) {
  const b = v.haeuser.find((h) => h.typ === 'hafen' && h.bau >= 1 && !h.ruine); if (b) { const sx = Math.sin(b.rot), sz = Math.cos(b.rot); let land = null; for (let l = 0; l < 9 && !land; l += 0.5) for (const q of [0, 1.5, -1.5]) if (!land && sim.welt.h(b.x - sx * l + sz * q, b.z - sz * l - sx * q) > sim.welt.meer + 0.12) land = [b.x - sx * l + sz * q, b.z - sz * l - sx * q]; if (land) for (const [l, q] of [[4.4, 1.9], [4.4, -1.9], [6, 0], [8, 0]]) { const x = b.x + sx * l + sz * q, z = b.z + sz * l - sx * q; if (nass(sim, x, z, -0.35)) return { x, z, r: Math.atan2(sz, sx), land, hafen: b.id }; } }
  const u = uferBei(sim, v.x, v.z, 55); if (!u) return null; for (const l of [2, 3, 4, 5, 6.5]) { const x = u[0] + Math.cos(u[2]) * l, z = u[1] + Math.sin(u[2]) * l; if (nass(sim, x, z, -0.4)) return { x, z, r: u[2], land: [u[0], u[1]] }; } return null;
}
function seeweg(sim, a) {
  const z = sim.z, w0 = Math.atan2(a.z, a.x), p1 = [a.x + Math.cos(a.r) * 6, a.z + Math.sin(a.r) * 6];
  for (let i = 0; i < 26; i++) { const w = w0 + z.normal() * (0.25 + i * 0.07), d = z.wahl([-1, 1]) * z.bereich(0.25, 0.6), p = [[a.x, a.z], p1, [Math.cos(w) * 84, Math.sin(w) * 84], [Math.cos(w + d * 0.5) * 130, Math.sin(w + d * 0.5) * 130], [Math.cos(w + d) * (WEIT_SEE + 6), Math.sin(w + d) * (WEIT_SEE + 6)]]; if (freieBahn(sim, p.slice(0, 3), -0.5)) return p.map((q) => q.map(r2)); }
  return null;
}
// Runde zum Fischen: hinaus, ein Bogen, zurück an denselben Steg
function rundweg(sim, a, weit) {
  const z = sim.z; for (let i = 0; i < 30; i++) { const w = a.r + z.normal() * 0.7, d = z.bereich(weit * 0.5, weit) * (1 - i * 0.022), o = z.wahl([-1, 1]) * z.bereich(0.35, 0.8), p = [[a.x, a.z], [a.x + Math.cos(w) * d, a.z + Math.sin(w) * d], [a.x + Math.cos(w + o) * d * 1.05, a.z + Math.sin(w + o) * d * 1.05], [a.x, a.z]]; if (p.every(([x, q]) => Math.abs(x) < 95 && Math.abs(q) < 95) && freieBahn(sim, p, -0.45)) return p.map((q) => q.map(r2)); } return null;
}
const hausNah = (sim, x, z, r) => { for (const v of sim.voelker) for (const b of v.haeuser) if (Math.abs(b.x - x) < r && Math.abs(b.z - z) < r) return true; return false; };
export const wegNah = (sim, x, z, r) => { for (const v of sim.voelker) for (const s of v.wege || []) if (amWeg(s, x, z, r)) return true; return false; };
const amWeg = (s, x, z, r) => { const dx = s.b[0] - s.a[0], dz = s.b[1] - s.a[1], l = dx * dx + dz * dz || 1, t = klemme(((x - s.a[0]) * dx + (z - s.a[1]) * dz) / l); return Math.hypot(s.a[0] + dx * t - x, s.a[1] + dz * t - z) < r; };
// Für lange Suchen: Häuser und Wege einmal in Zellen zu 4 Einheiten legen. nah und wegNah liefern dasselbe wie hausNah und wegNah, nur ohne jedes Mal alle durchzugehen. weit: größter gefragter Abstand
function umgebung(sim, weit) {
  const H = new Map(), W = new Map(), lege = (M, x0, x1, z0, z1, o) => { for (let j = Math.floor((z0 - weit) / 4); j <= Math.floor((z1 + weit) / 4); j++) for (let i = Math.floor((x0 - weit) / 4); i <= Math.floor((x1 + weit) / 4); i++) { const k = (j + 500) * 1000 + i + 500, l = M.get(k); if (l) l.push(o); else M.set(k, [o]); } };
  for (const v of sim.voelker) { for (const b of v.haeuser) lege(H, b.x, b.x, b.z, b.z, b); for (const s of v.wege || []) lege(W, Math.min(s.a[0], s.b[0]), Math.max(s.a[0], s.b[0]), Math.min(s.a[1], s.b[1]), Math.max(s.a[1], s.b[1]), s); }
  const zelle = (M, x, z) => M.get((Math.floor(z / 4) + 500) * 1000 + Math.floor(x / 4) + 500);
  return { nah(x, z, r) { const l = zelle(H, x, z); if (l) for (const b of l) if (Math.abs(b.x - x) < r && Math.abs(b.z - z) < r) return true; return false; }, weg(x, z, r) { const l = zelle(W, x, z); if (l) for (const s of l) if (amWeg(s, x, z, r)) return true; return false; } };
}
// Eine ebene Bahn am Ortsrand: fest, frei von Häusern und Wegen, mit freiem Himmel in Startrichtung
export function suchePiste(sim, v) {
  const z = sim.z, w = sim.welt, da = umgebung(sim, 2.7); let best = null, bw = 0.4;
  for (let i = 0; i < 1400; i++) {
    const a = z.bereich(0, 6.283), d = z.bereich(13, 46 + i * 0.03), x = v.x + Math.cos(a) * d, q = v.z + Math.sin(a) * d, r = z.bereich(0, 6.283), c = Math.cos(r), s = Math.sin(r), h0 = w.h(x - c * PISTE / 2, q - s * PISTE / 2), h1 = w.h(x + c * PISTE / 2, q + s * PISTE / 2); if (Math.min(h0, h1) < 1 || Math.abs(h1 - h0) > 1.3) continue;
    let schief = Math.abs(h1 - h0) * 0.2 + i * 0.0001, ok = true;
    for (let k = -5; k <= 5 && ok; k++) { const t = k / 10, px = x + c * t * PISTE, pz = q + s * t * PISTE, soll = h0 + (h1 - h0) * (t + 0.5); for (const e of [-1, 0, 1]) { const h = w.h(px - s * e * 0.9, pz + c * e * 0.9); schief = Math.max(schief, Math.abs(h - soll)); if (h < 0.8) ok = false; } if (ok && (da.nah(px, pz, 2.7) || da.weg(px, pz, 1.9))) ok = false; } if (!ok || schief > bw) continue;
    for (let k = 1; k < 12 && ok; k++) { const l = PISTE / 2 + k * 7; if (Math.hypot(x + c * l, q + s * l) < 98 && w.h(x + c * l, q + s * l) > h1 + 0.4 + 34 * weich(0, 130, l - PISTE * 0.3) * 0.8) ok = false; } if (!ok) continue; bw = schief; best = { v: v.id, x: r2(x), z: r2(q), r: r2(r), l: PISTE, y0: r2(h0), y1: r2(h1) };
  }
  return best;
}
export const pisteFrei = (sim, p) => { for (let k = -4; k <= 4; k++) if (hausNah(sim, p.x + Math.cos(p.r) * p.l * k / 8, p.z + Math.sin(p.r) * p.l * k / 8, 1.9)) return false; return true; };
// Bahnlinie vom Ortsrand hinaus ins Land, möglichst eben
export function sucheGleis(sim, v) {
  const z = sim.z, w = sim.welt, da = umgebung(sim, 2); let best = null, bw = 1e9;
  for (let i = 0; i < 700; i++) {      // in einer großen Stadt liegt der Bahnhof weiter draußen
    const weit = 30 + i * 0.08; let a = z.bereich(0, 6.283), r = a + z.wahl([-1, 1]) * z.bereich(0.9, 1.9), x = v.x + Math.cos(a) * z.bereich(8, weit), q = v.z + Math.sin(a) * z.bereich(8, weit), h = w.h(x, q), last = 0; const p = [[r2(x), r2(q)]]; if (h < 1 || da.nah(x, q, 2)) continue;
    for (let k = 0; k < 9; k++) { let b = null, bb = 1.25; for (const e of [0, 0.22, -0.22, 0.42, -0.42]) { const nx = x + Math.cos(r + e) * 5, nz = q + Math.sin(r + e) * 5, nh = w.h(nx, nz); if (nh < 0.9 || nh > 9 || !w.drin(nx, nz) || da.nah(nx, nz, 2) || da.nah((x + nx) / 2, (q + nz) / 2, 2)) continue; const m = Math.abs(nh - h) + Math.abs(e) * 0.3; if (m < bb) { bb = m; b = [nx, nz, nh, r + e]; } } if (!b) break; last = Math.max(last, bb); [x, q, h, r] = b; p.push([r2(x), r2(q)]); }
    if (p.length >= 5 && last - p.length * 0.06 < bw) { bw = last - p.length * 0.06; best = p; if (p.length > 8 && last < 0.5) break; }
  }
  return best && { v: v.id, p: best };
}

// ---------- Fahrten planen und begleiten ----------
const FORT = ['Ich war {in}. Dort ist der Sand ganz anders.', '{In} essen sie dasselbe, nur lauter.', 'Ich habe {akk} gesehen. Mein Bett war trotzdem besser.', '{In} hat mich niemand verstanden. Wie zu Hause.', 'Das Meer hört wirklich nicht auf. Ich habe nachgesehen.'];
const ZIEL = { nah: 'zum Fischen', rund: 'eine Runde' };
// Viele Wege versuchen und den bequemsten nehmen, der nirgends einem Berg, einem Dach oder dem Nachbarhaus zu nahe kommt
// nass: vom Wasser aus, auch wenn es eine Piste gibt
function flugweg(sim, f, v, nass = false) {
  const z = sim.z, w = sim.welt, p = nass ? null : sim.zuf.piste, art = f.art, leicht = art === 'ballon' || art === 'luftschiff'; let best = null, bw = 1e9; const a = leicht || p ? null : anleger(sim, v); if (!leicht && !p && (!a || sim.ort !== null)) return null; f.rund = art === 'ballon' || undefined; if (f.rund) f.nach = ZIEL.rund; else delete f.rund;
  for (let i = 0; i < 220 && bw > 0.05 && !(best && i > 40); i++) {
    const r0 = z.bereich(0, 6.283), u = z.wahl([-1, 1]), k = z.bereich(0.35, 0.9 + Math.min(i, 60) * 0.012), q = z.bereich(7, 20 + i * 0.3); let r = r0, weg, neu;
    if (leicht) {
      const c = z.bereich(0, 6.283), x = v.x + Math.cos(c) * q, y = v.z + Math.sin(c) * q, h = w.h(x, y), gr = f.rund ? 1 - Math.min(0.45, i * 0.008) : 1; if (h < w.meer + 0.9 || h > 12 || hausNah(sim, x, y, f.rund ? 3 : 5)) continue; neu = { y0: r2(h), steg: [r2(x + 1.4), r2(y)] };
      weg = [[x, y], [x + Math.cos(r) * 22 * gr, y + Math.sin(r) * 22 * gr]]; if (f.rund) { const b = r + 1.9 * u; weg.push([x + (Math.cos(r) * 38 + Math.cos(b) * 26) * gr, y + (Math.sin(r) * 38 + Math.sin(b) * 26) * gr], [x + Math.cos(b) * 30 * gr, y + Math.sin(b) * 30 * gr], [x, y]); }
    } else if (p) { const d = i % 2 ? Math.PI : 0, c = Math.cos(p.r + d), s = Math.sin(p.r + d), x = p.x - c * p.l / 2, y = p.z - s * p.l / 2; r = p.r + d; neu = { land: true, y0: r2((p.y0 + p.y1) / 2 + 0.05), piste: p.l, steg: [r2(x - s * 1.9 + c * 1.5), r2(y + c * 1.9 + s * 1.5)] }; weg = [[x, y], [x + c * p.l, y + s * p.l], [x + c * (p.l + 22), y + s * (p.l + 22)]]; }
    else { const e = a.r + (i % 2 ? 1 : -1) * (i >> 1) * 0.07, c = Math.cos(e), s = Math.sin(e), l = i < 40 ? 60 : 44; weg = [[a.x, a.z], [a.x + c * 24, a.z + s * 24], [a.x + c * l, a.z + s * l]]; if (!freieBahn(sim, weg, -0.5)) continue; r = e; neu = { y0: r2(w.meer), piste: 24, steg: a.land.map(r2) }; }
    if (!f.rund) { const b = r + u * k, o = weg[weg.length - 1], l = art === 'luftschiff' ? 150 : WEIT_LUFT; weg.push([o[0] + Math.cos(r * 0.5 + b * 0.5) * l * 0.4, o[1] + Math.sin(r * 0.5 + b * 0.5) * l * 0.4], [o[0] + Math.cos(b) * l, o[1] + Math.sin(b) * l]); }
    weg = weg.map((o) => o.map(r2)); const g = Object.assign({ art, weg }, neu, f.rund && { rund: true }), m = steigflug(sim, g); if (m === null || m >= bw) continue; bw = m; best = Object.assign(neu, { hoch: g.hoch, steig: g.steig }); best.weg = weg;
  }
  if (!best) return null; const { weg, ...neu } = best; Object.assign(f, neu); return weg;
}
// Alles, was eine neue Fahrt braucht. leute: Mitreisende, ab: Takt der Abfahrt
export function starteFahrt(sim, art, v, leute, ab, mehr = {}) {
  const M = MITTEL[art], q = sim.zuf; let weg, f = { id: ++q.n, art, v: v?.id ?? null, von: sim.ortsname, nach: '', ab, w0: v?.wissen || 0, dauer: 0, pause: 0, ganz: 0, an: leute.map((w) => w.id), da: [], weg: null };
  const ziele = sim.erde.regionen.map((r, i) => (r && i !== sim.ort ? i : -1)).filter((i) => i >= 0), fern = M.fern && (ziele.length || mehr.fern) && !mehr.rund; if (fern) f.nach = ziele.length ? REGIONEN[sim.z.wahl(ziele)].name : 'ferne Küsten';
  if (M.wo === 'wasser') {
    const a = anleger(sim, v); if (!a) return null; f.steg = a.land.map(r2); weg = fern && sim.ort === null ? seeweg(sim, a) : null; if (!weg) { weg = rundweg(sim, a, art === 'floss' ? 14 : 26); if (!weg) return null; f.rund = true; f.nach = ZIEL.nah; }
  } else if (M.wo === 'luft') {
    weg = flugweg(sim, f, v) || (art === 'flugzeug' || art === 'gleiter') && q.piste && flugweg(sim, f, v, true); if (!weg) return null;      // Ist die Piste zugebaut oder der Berg davor, starten sie vom Wasser
  } else { if (!q.gleis) return null; weg = q.gleis.p; f.steg = [r2(weg[0][0] + 0.9), r2(weg[0][1] + 0.9)]; f.nach = 'die Außenstrecke'; }
  f.weg = weg.map((p) => p.map(r2)); f.dauer = fahrzeit(f); f.pause = f.rund ? 0 : art === 'bahn' ? 60 : Math.round(sim.z.bereich(70, 150)); f.ganz = f.rund ? f.dauer : f.dauer * 2 + f.pause; sim.fahrten.push(f); return f;
}
// Fremde Schiffe und Flugzeuge ziehen draußen vorbei. Sie gehören anderen Ländern und haben keine Inselbewohner an Bord
function durchfahrt(sim, art) {
  const z = sim.z, luft = MITTEL[art].wo === 'luft', R = luft ? WEIT_LUFT : WEIT_SEE, a = z.bereich(0, 6.283), n = luft ? z.bereich(10, 90) : z.bereich(88, 135), h = Math.sqrt(R * R - n * n) * z.wahl([-1, 1]), c = Math.cos(a), s = Math.sin(a);
  const l = sim.erde.regionen.map((r, i) => (r ? i : -1)).filter((i) => i >= 0); if (l.length < 2) return; const von = z.wahl(l), nach = z.wahl(l.filter((i) => i !== von)), f = { id: ++sim.zuf.n, art, v: null, von: REGIONEN[von].name, nach: REGIONEN[nach].name, ab: sim.takt, dauer: 0, pause: 0, ganz: 0, an: [], da: [], durch: true, weg: [[r2(c * n - s * h), r2(s * n + c * h)], [r2(c * n * 1.02), r2(s * n * 1.02)], [r2(c * n + s * h), r2(s * n - c * h)]] };
  f.dauer = f.ganz = Math.ceil(wegLaenge(f) / MITTEL[art].tempo); if (luft && !luftFrei(sim, f, f.ab)) return; sim.fahrten.push(f); return f;
}
const passend = (st) => Object.keys(MITTEL).filter((k) => st >= MITTEL[k].ab && st <= MITTEL[k].bis);
// Alle 10 Takte: Muss eine neue Fahrt los? frei(v, n): freie Bewohner
export function planeFahrten(sim, frei) {
  const q = sim.zuf; if (sim.takt < (q.fahrtAb || 0)) return; const eigene = sim.fahrten.filter((f) => !f.durch), fremde = sim.fahrten.length - eigene.length, st = weltstufe(sim); q.fahrtAb = sim.takt + 40 + sim.z.ganz(50);
  if (!sim.voelker.length) return;
  if (sim.ort === null && st >= 2 && sim.ausbreitung > 0.06 && fremde < Math.min(4, 1 + sim.ausbreitung * 4) && sim.z.chance(0.3)) { const l = passend(st).filter((k) => MITTEL[k].fern && k !== 'ballon' && k !== 'gleiter' && (MITTEL[k].wo === 'wasser' || sim.z.chance(0.6))); if (l.length) durchfahrt(sim, sim.z.wahl(l)); }
  // Ist für ein Unglück eine bestimmte Fahrt vorgesehen, hat sie Vorrang
  const soll = q.plan?.mittel && !eigene.some((f) => f.art === q.plan.mittel); if (eigene.length >= anzahlFahrten(st, sim.menschen) + (soll ? 1 : 0) || !soll && !sim.z.chance(0.5)) return;
  // Piste und Gleis entstehen einmal und werden nachgesehen, bevor wieder jemand startet
  const gross = sim.voelker.reduce((a, b) => (b.pop > a.pop ? b : a)), vst = gross.stufe || 0;
  if (q.piste && (!pisteFrei(sim, q.piste) || !sim.voelker.some((v) => v.id === q.piste.v))) { if (!sim.fahrten.some((f) => f.land)) { q.piste = null; q.version++; } } if (vst >= 5 && !q.piste && sim.takt > (q.pisteAb || 0)) { q.piste = suchePiste(sim, gross); q.pisteAb = sim.takt + 900; if (q.piste) q.version++; }
  if (q.gleis && sim.takt > (q.gleisPruef || 0)) { q.gleisPruef = sim.takt + 400; if (q.gleis.p.some(([x, z]) => hausNah(sim, x, z, 1.3)) || !sim.voelker.some((v) => v.id === q.gleis.v)) { if (!sim.fahrten.some((f) => f.art === 'bahn') && !sim.zufaelle.some((z) => z.zug)) { q.gleis = null; q.version++; } } } if (vst >= 4 && vst <= 6 && !q.gleis && sim.takt > (q.gleisAb || 0)) { q.gleis = sucheGleis(sim, gross); q.gleisAb = sim.takt + 900; if (q.gleis) q.version++; }
  // Das größte Volk kann rückständig sein oder weitab vom Wasser wohnen, oder es betet gerade: Gefahren wird bei denen, die es können
  const S = soll && MITTEL[q.plan.mittel], ufer = S && (S.wo === 'wasser' || S.wo === 'luft' && S.ab >= 5 && !q.piste), v = S ? sim.voelker.filter((o) => (o.stufe || 0) >= S.ab && (o.stufe || 0) <= S.bis && !(o.andacht > 0) && (!ufer || o.pop >= 20 && anleger(sim, o))).reduce((a, b) => (!a || b.pop > a.pop ? b : a), null) || gross : sim.z.chance(0.6) ? gross : sim.z.wahl(sim.voelker); if (v.pop < (soll ? 20 : 40) || v.andacht > 0 || eigene.reduce((n, f) => n + f.an.length, 0) > sim.menschen * 0.05) return; const s = v.stufe || 0, l = passend(s).filter((k) => !eigene.some((f) => f.art === k) && (k !== 'bahn' || q.gleis?.v === v.id)); if (!l.length) return;
  const wunsch = q.plan && l.includes(q.plan.mittel) ? q.plan.mittel : sim.z.wahl(l), n = Math.min(MITTEL[wunsch].plaetze, Math.max(1, Math.floor(v.pop / 9)), 1 + sim.z.ganz(MITTEL[wunsch].plaetze)); const leute = frei(v, q.plan?.mittel === wunsch ? Math.max(2, n) : n); if (!leute.length) return;
  const f = starteFahrt(sim, wunsch, v, leute, sim.takt + 130); if (!f) return; f.ab = sim.takt + 50 + Math.round(Math.min(420, Math.max(...leute.map((w) => Math.hypot(w.x - f.steg[0], w.z - f.steg[1]))) / 0.22)); if (sim.takt > (q.fahrtMeld || 0) && f.nach && !f.rund && f.art !== 'bahn') { q.fahrtMeld = sim.takt + 2600; sim.schreibe(`${liste(leute.map((w) => w.name))} ${leute.length > 1 ? 'brechen' : 'bricht'} auf: mit dem ${MITTEL[wunsch].name} ${ortFall(f.nach, 'nach')}.`, 'volk'); }
}
// In jedem Takt: einsteigen, mitreisen, aussteigen. H.gehe, H.halte: Bewegung aus zufaelle.js
const ORT = {};
export function begleite(sim, leute, H) {
  for (const f of [...sim.fahrten]) {
    f.an = f.an.filter((i) => leute.get(i)); if (f.durch) { if (sim.takt >= f.ab + f.ganz) sim.fahrten.splice(sim.fahrten.indexOf(f), 1); continue; }
    if (sim.takt < f.ab) {
      // gang: wo sie zuletzt standen. Die Flucht vor dem steigenden Wasser gilt am Steg nicht
      f.gang ||= {}; f.da ||= []; for (const i of f.an) { const w = leute.get(i), g = f.gang[i]; if (g) [w.x, w.z] = g; if (H.gehe(sim, w, f.steg[0] + (i % 3 - 1) * 0.5, f.steg[1] + (i % 2) * 0.5, 1)) { H.halte(sim, w, f.weg[0][0], f.weg[0][1]); if (!f.da.includes(i)) f.da.push(i); } else H.halte(sim, w, w.x + Math.cos(w.r), w.z + Math.sin(w.r)); f.gang[i] = [w.x, w.z]; }
      if (f.da.length >= f.an.length && f.an.length && f.ab - sim.takt > 12) { f.ab = sim.takt + 12; } if (f.ab - sim.takt === 1 && MITTEL[f.art].wo === 'luft') { if (f.gv !== sim.gebaeudeVersion && steigflug(sim, f) === null) { sim.fahrten.splice(sim.fahrten.indexOf(f), 1); for (const i of f.an) { const w = leute.get(i); w.re = null; w.tat = -1; w.sagt = { text: 'Da steht jetzt ein Haus im Weg. Dann eben morgen.', bis: sim.takt + 60 }; } continue; } f.gv = sim.gebaeudeVersion; if (!luftFrei(sim, f, f.ab)) f.ab += 14; } continue;      // Start erst, wenn der Himmel auf der ganzen Reise frei ist
    }
    // Wer nicht da ist, bleibt zurück
    if (f.da) { for (const i of f.an) if (!f.da.includes(i)) { const w = leute.get(i); w.re = null; w.tat = -1; w.sagt = { text: 'Halt! Ich bin noch gar nicht … Na gut. Dann eben nicht.', bis: sim.takt + 60 }; } f.an = f.da.filter((i) => f.an.includes(i)); f.da = null; delete f.gang; if (!f.an.length) { sim.fahrten.splice(sim.fahrten.indexOf(f), 1); continue; } }
    if (MITTEL[f.art].wo === 'luft' && f.hoch === undefined && steigflug(sim, f) === null) { f.hoch = 34; f.steig = STEIG[f.art].at(-1); }      // Flüge aus alten Ständen kennen ihre Höhe nicht
    const o = fahrtOrt(sim, f, sim.takt, ORT);
    // Unterwegs kann unten ein Haus gewachsen sein: Solange es noch nicht sinkt, wird der Abstieg neu geplant
    if (MITTEL[f.art].wo === 'luft' && f.gv !== sim.gebaeudeVersion && sim.takt % 10 === 0) { f.gv = sim.gebaeudeVersion; const weg = wegLaenge(f), jet = f.art === 'flugzeug' || f.art === 'gleiter', oben = o.teil === 'fort' || !jet && o.s > f.steig && (!f.rund || weg - o.s > f.steig); if (oben) { const g = { ...f }; if (steigflug(sim, g) !== null && (o.teil === 'fort' || g.hoch === f.hoch && g.steig <= f.steig)) { f.hoch = g.hoch; f.steig = g.steig; } } }
    if (o.teil === 'da') {
      sim.fahrten.splice(sim.fahrten.indexOf(f), 1); f.an.forEach((i, k) => { const w = leute.get(i); w.x = w.px = f.steg[0] + (k % 3 - 1) * 0.7; w.z = w.pz = f.steg[1] + (k % 2) * 0.7; w.re = null; w.tat = -1; if (!f.rund && f.art !== 'bahn') merke(sim, w, sim.z.wahl(FORT).replace('{in}', ortMit(f.nach, 'in')).replace('{In}', ortMit(f.nach, 'In')).replace('{akk}', ortFall(f.nach, 'akk')), 0.5); });
      const v = sim.volk(f.v); if (v) { if (f.rund && MITTEL[f.art].wo === 'wasser') v.nahrung += 0.6 * f.an.length; if (v.wissen > f.w0) v.wissen += (v.wissen - f.w0) * Math.min(0.2, f.an.length / v.pop); } continue;
    }
    f.an.forEach((i) => { const w = leute.get(i); w.x = klemme(o.x, -97, 97); w.z = klemme(o.z, -97, 97); w.r = o.r; w.tempo = 0; w.e = Math.max(w.e, 0.55); w.angst *= 0.95; H.halte(sim, w, w.x + Math.cos(o.r), w.z + Math.sin(o.r)); });
  }
}
