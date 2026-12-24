// Kopf und Gesicht der Menschen: eine gerechnete Fläche statt verschmolzener Volumen. Umriss von vorn (BREIT) und von der Seite (VORN, HINTEN)
// sind als Kurven über der Höhe gegeben, jeder waagerechte Schnitt ist ein gerundetes Oval; darauf liegt das Relief des Gesichts (Augenhöhlen, Lider, Nase, Lippen, Kinn).
// Das Netz ist im Gesicht dicht und am Hinterkopf grob. Augen, Brauen, Lippenrot und alle feinen Linien malt der Stoff in denselben Maßen (GESICHT_F), die Unterschiede
// zwischen den Menschen, Miene, Lidschlag und Sprechen verschieben nur Punkte (GESICHT_V). Maße in Metern wie in menschen.js: Blick nach +z, Scheitel bei y = 1,81.
import * as THREE from 'three';

const { sin, cos, exp, abs, min, max, sqrt, pow, PI, hypot } = Math, weich = (a, b, x) => { const t = max(0, min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); }, glocke = (x, s) => exp(-(x / s) * (x / s));
// Glatte Kurve durch Stützpunkte [y, Wert], y fallend
const kurve = (P) => { const n = P.length, m = P.map((p, i) => { const a = P[max(0, i - 1)], b = P[min(n - 1, i + 1)]; return (b[1] - a[1]) / (b[0] - a[0]); }); return (y) => { if (y >= P[0][0]) return P[0][1]; if (y <= P[n - 1][0]) return P[n - 1][1]; let i = 0; while (P[i + 1][0] > y) i++; const h = P[i + 1][0] - P[i][0], t = (y - P[i][0]) / h, t2 = t * t, t3 = t2 * t; return (2 * t3 - 3 * t2 + 1) * P[i][1] + (t3 - 2 * t2 + t) * h * m[i] + (3 * t2 - 2 * t3) * P[i + 1][1] + (t3 - t2) * h * m[i + 1]; }; };
// Der Schädel über der Augenlinie bleibt das alte Ellipsoid: Darauf sitzen Frisuren und Hüte (zubehoer.js)
const Y0 = 1.708, EA = 0.0813, EB = 0.102, EC = 0.1, EZ = -0.006, ell = (y) => sqrt(max(0, 1 - ((max(y, Y0) - Y0) / EB) ** 2));
// Seitenlinie vorn (Abstand vom Ellipsoid, darunter von z = 0,094): hohe Stirn, Nasenwurzel, Oberkiefer, Kinn. Ohne Nase und Lippen, die kommen als Relief
const VORN = kurve([[1.80, 0], [1.79, 0.001], [1.775, 0.004], [1.76, 0.0075], [1.745, 0.0073], [1.73, 0.006], [1.715, 0.0047], [1.70, 0.003], [1.688, 0], [1.67, -0.0005], [1.652, 0.002], [1.638, 0.0062], [1.626, 0.0082], [1.618, 0.008], [1.607, 0.0072], [1.597, 0.0042], [1.586, 0.0082], [1.579, 0.0068]]);
const HINTEN = kurve([[1.708, -0.106], [1.69, -0.1045], [1.67, -0.0995], [1.65, -0.091], [1.63, -0.078], [1.61, -0.058], [1.595, -0.035], [1.579, -0.008]]);
// Umriss von vorn als Anteil der Schädelbreite: Schläfe, Jochbein, Wange, Kieferwinkel, Kinn
const BREIT = kurve([[1.708, 1], [1.69, 0.985], [1.67, 0.93], [1.65, 0.88], [1.63, 0.825], [1.612, 0.75], [1.596, 0.675], [1.586, 0.59], [1.579, 0.5]]);
const MITTE = kurve([[1.66, -0.006], [1.63, -0.002], [1.60, 0.008], [1.579, 0.03]]), KANTE = kurve([[1.80, 2], [1.76, 2.25], [1.72, 2.5], [1.69, 2.5], [1.65, 2.4], [1.62, 2.25], [1.59, 2.1], [1.57, 2]]);
const UNTEN = 1.579, RUND = 0.014, halsZ = -0.014, achse = (y) => (y > 1.7 ? EZ : y > 1.6 ? halsZ + (EZ - halsZ) * (y - 1.6) / 0.1 : halsZ);      // unter UNTEN schließt das Kinn mit einer Rundung
function schaedel(x, y, z) {
  const tief = max(0, UNTEN - y); y = max(y, UNTEN); const e = ell(y), W = max(0.001, EA * e * BREIT(y)), zm = MITTE(y), vorn = z > zm, D = max(0.002, vorn ? (y >= Y0 ? EZ + EC * e : 0.094) + VORN(y) - zm : zm - (y >= Y0 ? EZ - EC * e : HINTEN(y))), p = vorn ? KANTE(y) : 2;
  const d = (pow(pow(abs(x) / W, p) + pow(abs(z - zm) / D, p), 1 / p) - 1) * min(W, D); return tief ? hypot(max(d + RUND, 0), tief) - RUND : d;
}
const hals = (x, y, z) => hypot(x, z - halsZ) - max(0.049, 0.056 - (y - 1.44) * 0.05) + max(0, y - 1.6) * 0.5;
// Mundboden: das Weiche zwischen Kinn und Kehle
function boden(x, y, z) { x /= 1.5; const py = y - 1.578, pz = z - 0.066, by = -0.03, bz = -0.044, h = max(0, min(1, (py * by + pz * bz) / (by * by + bz * bz))); return hypot(x, py - by * h, pz - bz * h) - 0.0145; }
const vereint = (a, b, k) => { const h = max(k - abs(a - b), 0) / k; return min(a, b) - h * h * k * 0.25; };
const leib = (x, y, z) => vereint(vereint(schaedel(x, y, z), hals(x, y, z), 0.017), boden(x, y, z), 0.016);

// ---------- Relief des Gesichts: Höhe über der Grundform, als Funktion von |x| und y ----------
// Dieselben Maße nutzt der Stoff zum Malen; sie stehen deshalb als Zahlen in M und werden in den Shader eingesetzt
export const M = {
  augeX: 0.0305, augeY: 1.688, augeZ: 0.0782, augeR: 0.0138,      // Augapfel: Mitte und Halbmesser
  mundY: 1.6178, mundB: 0.0262,      // Mundlinie und halbe Mundbreite (Mundwinkel unter den Pupillen)
  naseY: 1.6515, naseZ: 0.1285, nasenB: 0.0172,      // Nasenspitze, halbe Breite an den Flügeln
  braueY: 1.7052, kinnY: 1.585,
};
const RUECKEN = kurve([[1.705, 0], [1.697, 0.0008], [1.688, 0.0045], [1.676, 0.0108], [1.666, 0.0175], [1.659, 0.0235], [1.655, 0.0276], [1.651, 0.0294], [1.6475, 0.0288], [1.6445, 0.0255], [1.642, 0.0195], [1.6398, 0.0105], [1.6378, 0.004], [1.634, 0]]);      // Nasenrücken über der Grundform
const NASENBREITE = kurve([[1.705, 0.0075], [1.697, 0.008], [1.685, 0.0092], [1.672, 0.0108], [1.662, 0.013], [1.654, 0.0158], [1.647, 0.0176], [1.641, 0.0142], [1.636, 0.009]]);
export const lippeOben = (ax) => { const t = min(1, ax / M.mundB); return M.mundY + 0.0082 * pow(max(0, 1 - t * t), 0.62) - 0.0014 * glocke(ax, 0.0042) + 0.0006 * glocke(ax - 0.0072, 0.004); },      // Lippenrand oben mit Amorbogen
  lippeUnten = (ax) => { const t = min(1, ax / (M.mundB * 0.94)); return M.mundY - 0.0108 * pow(max(0, 1 - t * t), 0.7); };
function relief(ax, y) {
  let h = 0; const A = M;
  // Brauenwulst und Glabella, Augenhöhle (innen am tiefsten), Jochbein, Wange neben der Nase, Hohlwange
  h += 0.0027 * glocke(y - (1.7105 + 0.0028 * sin(min(1, ax / 0.05) * 2.6)), 0.0088) * (0.5 + 0.5 * weich(0.004, 0.022, ax)) * weich(0.066, 0.046, ax);
  h -= 0.0054 * exp(-(((ax - 0.031) / 0.0185) ** 2) - ((y - 1.6905) / 0.0125) ** 2) + 0.0032 * exp(-(((ax - 0.0165) / 0.007) ** 2) - ((y - 1.6895) / 0.0085) ** 2);
  h += 0.0030 * exp(-(((ax - 0.048) / 0.017) ** 2) - ((y - 1.667) / 0.0125) ** 2) + 0.0034 * exp(-(((ax - 0.032) / 0.018) ** 2) - ((y - 1.646) / 0.018) ** 2) - 0.0008 * exp(-(((ax - 0.052) / 0.014) ** 2) - ((y - 1.628) / 0.016) ** 2) - 0.0012 * exp(-(((ax - 0.021) / 0.007) ** 2) - ((y - 1.674) / 0.006) ** 2);
  // Nase: Rücken, Spitze, Flügel, Nasenlöcher von unten
  const nb = NASENBREITE(y), t = ax / nb; h += RUECKEN(y) * exp(-pow(t / 0.62, 2.3));
  h += 0.0078 * exp(-(((ax - 0.0128) / 0.0050) ** 2) - ((y - 1.6475) / 0.0060) ** 2) - 0.0016 * exp(-(((ax - 0.0062) / 0.0034) ** 2) - ((y - 1.6418) / 0.0022) ** 2) - 0.0012 * exp(-(((ax - 0.0205) / 0.003) ** 2) - ((y - 1.6485) / 0.007) ** 2);
  // Philtrum, Lippen mit Volumen, Mundspalt, Mundwinkel
  h -= 0.0011 * glocke(ax, 0.0034) * weich(1.6405, 1.636, y) * weich(1.6235, 1.6275, y);
  const lo = lippeOben(ax), lu = lippeUnten(ax), my = A.mundY, tm = min(1, ax / A.mundB), voll = pow(max(0, 1 - tm * tm), 0.75);
  if (y > my) { const u = (y - my) / max(1e-4, lo - my); h += 0.0040 * voll * (u < 1 ? pow(sin(PI * pow(u, 0.72)), 0.8) * (1 - 0.35 * u) + 0.25 * (1 - u) : 0.0) + 0.0009 * voll * glocke(y - lo, 0.0018); }      // Oberlippe: am freien Rand am vollsten, darüber der helle Saum
  else { const u = (my - y) / max(1e-4, my - lu); h += 0.0050 * voll * (u < 1 ? pow(sin(PI * pow(u, 0.62)), 0.85) + 0.2 * (1 - u) : 0.0); }
  h -= 0.0034 * glocke(y - my, 0.0011) * weich(A.mundB + 0.003, A.mundB - 0.004, ax) + 0.0016 * exp(-(((ax - A.mundB - 0.001) / 0.0045) ** 2) - ((y - my) / 0.004) ** 2);
  // Kinn und die Falte unter der Unterlippe
  h += 0.0022 * exp(-((ax / 0.017) ** 2) - ((y - A.kinnY) / 0.011) ** 2) - 0.0012 * exp(-((ax / 0.02) ** 2) - ((y - 1.5975) / 0.005) ** 2);
  return h;
}
// Über den Augapfel wölben sich die Lider: Die Kugel schaut aus der Höhle
function gesichtZ(x, y, z) { const ax = abs(x), A = M, d2 = (ax - A.augeX) ** 2 + (y - A.augeY) ** 2, R = A.augeR + 0.0008; z += relief(ax, y); if (d2 >= R * R) return z; const k = A.augeZ + sqrt(R * R - d2), w = 0.003, q = max(w - abs(z - k), 0) / w; return max(z, k) + q * q * w * 0.25; }

// ---------- Netz ----------
// fein: 1 nah, kleiner = dichter (Porträt), größer = gröber (mittlere Entfernung). dicke(|x|, y, z): statt des Kopfes eine Schale darüber, so dick wie verlangt, etwa ein Bart; voll(|x|, y, z) gibt ihr je Punkt die Eigenschaft dichte mit
const zeilenweite = (y) => (y > 1.79 ? 0.0085 : y > 1.762 ? 0.0125 : y > 1.722 ? 0.009 : y > 1.672 ? 0.0048 : y > 1.646 ? 0.0038 : y > 1.602 ? 0.0033 : y > 1.552 ? 0.0052 : y > 1.53 ? 0.011 : 0.03);
const spaltenweite = (a) => { const x = 0.1 * sin(a); return a < 0.78 ? (x < 0.02 ? 0.0033 : x < 0.05 ? 0.0047 : 0.0068) / (0.1 * cos(a)) : 0.15 + 0.08 * (a - 0.78); };
export function kopfnetz(fein = 1, dicke = null, voll = null) {
  const ys = [], as = [0], my = M.mundY, spalt = fein <= 1.01 && !dicke ? 0.0006 : 0;
  for (let y = 1.8055; y > 1.42;) { ys.push(y); y -= zeilenweite(y) * fein; } ys.push(1.42);
  if (spalt) { for (let i = ys.length - 1; i >= 0; i--) if (abs(ys[i] - my) < 0.0017 * fein) ys.splice(i, 1); ys.push(my + spalt, my - spalt); ys.sort((a, b) => b - a); }      // zwei Zeilen dicht an der Mundlinie: Dazwischen öffnet sich der Mund
  for (let a = 0; ;) { a += spaltenweite(a) * fein; if (a > PI - 0.09 * fein) break; as.push(a); }
  const hw = as.length, spalten = [...as.slice(1).reverse().map((a) => -a), ...as, PI], N = spalten.length, Z = ys.length, P = new Float64Array(N * Z * 3), ix = (i, j) => (j * N + ((i % N) + N) % N) * 3;
  for (let j = 0; j < Z; j++) { const y = ys[j], za = achse(y); for (let i = 0; i < N; i++) {
    const a = spalten[i], sx = sin(a), cz = cos(a); let r = 0.15, d = leib(r * sx, y, za + r * cz); while (d > 0 && r > 0.004) { r -= 0.004; d = leib(r * sx, y, za + r * cz); } let lo = r, hi = r + 0.004; for (let k = 0; k < 13; k++) { const m = (lo + hi) / 2; if (leib(m * sx, y, za + m * cz) < 0) lo = m; else hi = m; }
    const x = lo * sx; let z = za + lo * cz; const w = weich(0.2, 0.5, cz); if (w > 0) z += (gesichtZ(x, y, z) - z) * w; P.set([x, y, z], ix(i, j));
  } }
  // Am Hinterkopf genügen wenige Zeilen: Dort fallen benachbarte Zeilen auf eine zusammen
  const halt = [0]; for (let j = 1; j < Z; j++) if (j === Z - 1 || ys[halt[halt.length - 1]] - ys[j] >= 0.0125 * max(1, fein)) halt.push(j); const naechste = ys.map((y) => halt.reduce((b, j) => (abs(ys[j] - y) < abs(ys[b] - y) ? j : b), 0));
  const T = dicke && Float64Array.from({ length: N * Z }, (_, k) => dicke(abs(P[k * 3]), P[k * 3 + 1], P[k * 3 + 2])), V = voll && Float64Array.from({ length: N * Z }, (_, k) => voll(abs(P[k * 3]), P[k * 3 + 1], P[k * 3 + 2])), grob = (i) => !dicke && abs(spalten[i]) > 1.02, nr = new Map(), pos = [], nor = [], dichte = [], idx = [], v = new THREE.Vector3(), u = new THREE.Vector3(), n = new THREE.Vector3();
  const punkt = (i, j) => { i = ((i % N) + N) % N; if (grob(i)) j = naechste[j]; const k = j * N + i; let q = nr.get(k); if (q !== undefined) return q; q = pos.length / 3; nr.set(k, q); const o = ix(i, j), a = ix(i + 1, j), b = ix(i - 1, j), c = ix(i, max(0, j - 1)), e = ix(i, min(Z - 1, j + 1));
    u.set(P[a] - P[b], P[a + 1] - P[b + 1], P[a + 2] - P[b + 2]); v.set(P[c] - P[e], P[c + 1] - P[e + 1], P[c + 2] - P[e + 2]); n.crossVectors(u, v).normalize(); if (n.x * P[o] + n.z * (P[o + 2] - achse(P[o + 1])) < 0 && abs(n.y) < 0.9) n.negate(); const t = T ? T[k] + 0.0004 : 0; if (V) dichte.push(V[k]); pos.push(P[o] + n.x * t, P[o + 1] + n.y * t, P[o + 2] + n.z * t); nor.push(n.x, n.y, n.z); return q; };
  const scheitel = pos.length / 3; if (!T) { pos.push(0, 1.81, EZ); nor.push(0, 1, 0); }
  const drei = (a, b, c) => { if (a !== b && b !== c && a !== c) idx.push(a, b, c); };
  for (let i = 0; i < N; i++) { if (!T) drei(scheitel, punkt(i, 0), punkt(i + 1, 0)); for (let j = 0; j < Z - 1; j++) { if (T && !(T[j * N + i] + T[j * N + (i + 1) % N] + T[(j + 1) * N + i] + T[(j + 1) * N + (i + 1) % N] > 0)) continue; const a = punkt(i, j), b = punkt(i + 1, j), c = punkt(i + 1, j + 1), d = punkt(i, j + 1); if (spalten[i] < 0) { drei(a, d, c); drei(a, c, b); } else { drei(a, d, b); drei(b, d, c); } } }      // Vierecke links und rechts spiegelbildlich teilen
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(pos), 3)); g.setAttribute('normal', new THREE.BufferAttribute(new Float32Array(nor), 3)); if (V) g.setAttribute('dichte', new THREE.BufferAttribute(new Float32Array(dichte), 1)); g.setIndex(idx);
  // Drehsinn nach den Normalen
  const I = g.index.array, p = pos; for (let k = 0; k < I.length; k += 3) { const a = I[k] * 3, b = I[k + 1] * 3, c = I[k + 2] * 3; u.set(p[b] - p[a], p[b + 1] - p[a + 1], p[b + 2] - p[a + 2]); v.set(p[c] - p[a], p[c + 1] - p[a + 1], p[c + 2] - p[a + 2]); n.crossVectors(u, v); if (n.x * (nor[a] + nor[b] + nor[c]) + n.y * (nor[a + 1] + nor[b + 1] + nor[c + 1]) + n.z * (nor[a + 2] + nor[b + 2] + nor[c + 2]) < 0) { const t = I[k + 1]; I[k + 1] = I[k + 2]; I[k + 2] = t; } }
  return g;
}
// Bärte als Schale über Kinn, Kiefer, Wangen und Oberlippe: Sie liegen auf jedem Gesicht an und folgen ihm.
// dichte (0–1 je Punkt) sagt, wie voll der Bart dort steht: Am Rand läuft er in die Haut aus. Zu den Lippen hin wird die Schale dünn, die Lippen selbst spart der Stoff aus (LIPPEN)
export function bartschale(stark, fein = 1.15) {
  const voll = (ax, y, z) => (z < -0.008 || y > 1.675 || y < 1.535 ? 0 : weich(0, 0.015, (ax > 0.034 ? 1.634 + (ax - 0.034) * 0.95 : 1.6385 - 0.0045 * weich(0.02, 0.034, ax)) - y) * weich(1.538, 1.562, y) * weich(-0.008, 0.016, z));
  return kopfnetz(fein, (ax, y, z) => { const m = voll(ax, y, z), frei = weich(M.mundB + 0.011, M.mundB + 0.002, ax), duenn = frei > 0 ? 1 - frei * (1 - max(weich(-0.002, 0.009, y - lippeOben(ax)), weich(-0.002, 0.009, lippeUnten(ax) - y))) : 1; return m > 0 ? max(1e-6, stark * m * (0.1 + 0.9 * duenn) * (1 + 0.5 * glocke(ax, 0.03) * weich(1.61, 1.585, y))) : 0; }, voll);
}
// Kopf mit Ohren als fertiges Teil in der Hautzone (Eigenschaften wie eigen in menschen.js). stufe 'P' Porträt, 0 nah, 1 mittel
export function kopf(stufe) {
  const f = stufe === 'P' ? 0.66 : stufe ? 2.8 : 1, l = [kopfnetz(f), ...ohren(f)]; let n = 0, k = 0; for (const g of l) { n += g.attributes.position.count; k += g.index.count; } const pos = new Float32Array(n * 3), nor = new Float32Array(n * 3), art = new Float32Array(n * 4), idx = new Uint32Array(k); let o = 0, q = 0;
  for (const g of l) { pos.set(g.attributes.position.array, o * 3); nor.set(g.attributes.normal.array, o * 3); for (const i of g.index.array) idx[q++] = i + o; o += g.attributes.position.count; } for (let i = 0; i < n; i++) art[i * 4 + 2] = 1;
  const g = new THREE.BufferGeometry(); for (const [name, d, s] of [['position', pos, 3], ['normal', nor, 3], ['color', new Float32Array(n * 3), 3], ['aArt', art, 4], ['aG1', new Float32Array(n * 4), 4], ['aG2', new Float32Array(n * 4), 4]]) g.setAttribute(name, new THREE.BufferAttribute(d, s)); g.setIndex(new THREE.BufferAttribute(idx, 1)); return g;
}
// Ohrmuschel: flache Schale mit Rand und Mulde, hinten abstehend, oben auf Brauenhöhe, unten auf Höhe der Nasenunterkante
export function ohren(fein = 1) {
  return [1, -1].map((s) => { const g = new THREE.SphereGeometry(1, fein > 2 ? 5 : fein < 0.9 ? 14 : 10, fein > 2 ? 4 : fein < 0.9 ? 10 : 8), p = g.attributes.position; for (let i = 0; i < p.count; i++) {
    let x = p.getX(i), y = p.getY(i), z = p.getZ(i); const aussen = max(0, x), b = 1 - 0.34 * weich(0.1, -1, y) + 0.1 * weich(0, 1, y); x = x * (x > 0 ? 0.0055 : 0.0125) - aussen * 0.0030 * exp(-(((y + 0.1) / 0.55) ** 2) - ((z - 0.12) / 0.5) ** 2) + aussen * 0.0016 * weich(0.55, 0.95, hypot(y * 0.95, z)); y *= 0.0305; z = z * 0.0172 * b - 0.004 * y / 0.03;
    const c = cos(0.22), w = sin(0.22), x2 = x * c + (z + 0.014) * w, z2 = -x * w + (z + 0.014) * c - 0.014; p.setXYZ(i, s * (0.0835 + x2), 1.6785 + y, -0.0085 - z2); } g.deleteAttribute('uv'); g.deleteAttribute('normal'); const h = g.toNonIndexed ? g : g; if (s < 0) { const I = h.index.array; for (let k = 0; k < I.length; k += 3) { const t = I[k + 1]; I[k + 1] = I[k + 2]; I[k + 2] = t; } } h.computeVertexNormals(); return h; });
}

// ---------- Shader ----------
const Z = (x) => x.toFixed(5), AX = Z(M.augeX), AY = Z(M.augeY), MY = Z(M.mundY), MB = Z(M.mundB);
// Punkte verschieben, in der Ruhelage und nur im Gesicht (Schädel, Scheitel und Hals bleiben, damit Hüte und Frisuren sitzen).
// g = Altersstufe + 4·Mann + 8·Miene (0 ruhig, 1 zufrieden, 2 besorgt, 3 zornig, 4 traurig); a, b = Anlagen 0–255: Nase, Kiefer, Lippen, Augen je 16 Stufen, dazu vier Züge aus beiden gewürfelt.
// Lidschlag, Mund und Kindskopf stehen in iKleid.w (siehe form in gang.js). vZug trägt Lid, Kind und zwei Zufallswerte in den Stoff
export const GESICHT_V = /* glsl */`
varying float vGesicht; varying vec4 vZug;
void gesichtsform(inout vec3 p, float g, float a, float b){
  float f = iKleid.w, mund = mod(floor(f / 65536.0), 4.0) / 3.0, kind = smoothstep(0.15, 0.75, mod(floor(f / 16.0), 16.0) / 15.0);
  vZug = vec4(max(mod(floor(f / 4096.0), 16.0) / 15.0, smoothstep(0.985, 0.995, sin(uUhr * 0.9 + iKleid.z * 0.37 + a * 1.7) * 0.5 + 0.5)), kind, fract(a * 0.618 + b * 0.137), fract(a * 0.271 + b * 0.733));
  if (p.y < 1.5 || p.y > 1.745) return;
  float alt = mod(g, 4.0) / 3.0, mann = mod(floor(g / 4.0), 2.0) * (1.0 - kind), miene = mod(floor(g / 8.0), 5.0), nase = mod(a, 16.0) / 7.5 - 1.0, kiefer = floor(a / 16.0) / 7.5 - 1.0, lippe = mod(b, 16.0) / 7.5 - 1.0, auge = floor(b / 16.0) / 7.5 - 1.0;
  vec4 z = fract(sin(a * 12.9898 + b * 78.233 + vec4(0.0, 1.7, 3.1, 4.9)) * 43758.5453) * 2.0 - 1.0; vec3 d = vec3(0.0); float ax = abs(p.x), s = sign(p.x), vorn = smoothstep(0.0, 0.05, p.z), my = ${MY};
  float uk = max(1.69 - p.y, 0.0); d.y += kind * 0.125 * uk * uk / (uk + 0.03) * smoothstep(1.50, 1.57, p.y);      // Kinder: kurzes Untergesicht
  d.x += p.x * smoothstep(1.672, 1.605, p.y) * smoothstep(1.545, 1.578, p.y) * (0.05 * kiefer + 0.07 * mann + 0.02 * alt - 0.05 * kind - 0.035);      // Kiefer schmal oder breit
  float wc = exp(-pow((p.y - 1.580) / 0.017, 2.0)) * smoothstep(0.03, 0.075, p.z) * smoothstep(0.042, 0.016, ax); d.z += wc * (0.0022 * mann + 0.0022 * z.x - 0.002 * kind); d.y -= wc * (0.0028 * mann + 0.0025 * z.x);      // Kinn
  d.z += exp(-pow((p.y - 1.711) / 0.010, 2.0)) * smoothstep(0.066, 0.046, ax) * smoothstep(0.06, 0.085, p.z) * (0.0026 * mann - 0.0014 - 0.0015 * kind);      // Brauenwulst
  // Nase: groß oder klein, schmal oder breit, Spitze höher oder tiefer, Höcker oder Sattel
  float wn = smoothstep(0.026, 0.014, ax) * smoothstep(1.632, 1.641, p.y) * smoothstep(1.706, 1.692, p.y); d.z += wn * max(p.z - 0.099, 0.0) * (0.16 * z.y + 0.10 * mann + 0.06 * alt - 0.30 * kind - 0.07);
  d.x += p.x * wn * smoothstep(1.680, 1.655, p.y) * smoothstep(0.094, 0.102, p.z) * (0.17 * nase + 0.05 * mann - 0.05 * kind); d.y += smoothstep(0.03, 0.016, ax) * smoothstep(1.626, 1.640, p.y) * step(p.y, 1.70) * smoothstep(0.092, 0.099, p.z) * (1.70 - p.y) * smoothstep(1.70, 1.68, p.y) * (0.07 * (1.0 - mann) + 0.045 * z.x + 0.07 * kind); d.y += wn * smoothstep(0.108, 0.126, p.z) * (0.0022 * z.z + 0.001 * kind);      // kurz oder lang, Spitze höher oder tiefer
  d.z += smoothstep(0.012, 0.004, ax) * exp(-pow((p.y - 1.676) / 0.012, 2.0)) * smoothstep(0.095, 0.105, p.z) * 0.0016 * z.w;
  // Lippen voll oder schmal, Mund breit oder klein
  float wl = smoothstep(0.034, 0.02, ax) * exp(-pow((p.y - my) / 0.0095, 2.0)) * smoothstep(0.08, 0.095, p.z), voll = 0.24 * lippe - 0.14 * mann - 0.16 * alt + 0.10; d.y += (p.y - my) * wl * voll; d.z += wl * 0.005 * voll;
  d.x += p.x * smoothstep(0.05, 0.03, ax) * exp(-pow((p.y - my) / 0.013, 2.0)) * vorn * (0.07 * z.x - 0.05 * kind);
  // Augen: Abstand, Größe, Neigung der Lidspalte
  vec2 e = vec2(ax - ${AX}, p.y - ${AY}); float we = exp(-(e.x * e.x / 0.00040 + e.y * e.y / 0.00019)) * vorn, gr = 0.07 * auge + 0.17 * kind - 0.05 * mann - 0.03 * alt + 0.04; d.x += s * we * (0.0017 * z.z + e.x * gr); d.y += we * (e.y * gr + e.x * 0.11 * z.w);
  // Wangen voll oder flach, im Alter hängen sie
  float ww = exp(-(pow((ax - 0.044) / 0.021, 2.0) + pow((p.y - 1.652) / 0.021, 2.0))) * smoothstep(0.02, 0.06, p.z), rund = 0.6 * z.y + kind - 0.5 * alt + 0.3 * (1.0 - mann); d.z += ww * 0.0020 * rund; d.x += s * ww * 0.0014 * rund;
  float wh = exp(-(pow((ax - 0.036) / 0.015, 2.0) + pow((p.y - 1.590) / 0.012, 2.0))) * vorn; d.y -= wh * 0.0032 * alt; d.z += wh * 0.0012 * alt;
  // Miene: Mundwinkel und Wangen, Brauen innen hoch (besorgt, traurig) oder tief (zornig)
  float mu = miene < 0.5 ? 0.15 : miene < 1.5 ? 1.0 : miene < 2.5 ? -0.45 : miene < 3.5 ? -0.35 : -0.8, br = miene < 0.5 ? 0.0 : miene < 1.5 ? 0.25 : miene < 2.5 ? 0.9 : miene < 3.5 ? -1.0 : 0.9;
  float wm = smoothstep(0.004, 0.027, ax) * smoothstep(0.05, 0.03, ax) * exp(-pow((p.y - my) / 0.011, 2.0)) * vorn; d.y += wm * mu * 0.0040 + ww * max(mu, 0.0) * 0.0015; d.x += s * wm * max(mu, 0.0) * 0.0016; d.z += ww * max(mu, 0.0) * 0.0012;
  d.y += exp(-pow((p.y - 1.711) / 0.009, 2.0)) * smoothstep(0.064, 0.05, ax) * smoothstep(0.065, 0.085, p.z) * (smoothstep(0.042, 0.012, ax) * br * 0.0034 + max(mu, 0.0) * 0.0008);
  // Sprechen: Unterlippe und Kinn senken sich, die Mundwinkel bleiben
  if (mund > 0.0 && p.y < my) d.y -= mund * 0.0075 * mix(pow(max(0.0, 1.0 - pow(ax / 0.0245, 2.0)), 0.6), smoothstep(0.056, 0.02, ax), smoothstep(my, my - 0.022, p.y)) * smoothstep(1.535, 1.56, p.y) * vorn;
  p += d;
}`;
// Lippenrand oben und unten bei |x|, wie lippeOben und lippeUnten: Der Stoff malt danach, und ein Bart spart die Lippen aus
export const LIPPEN = /* glsl */`vec2 lippen(float ax){ float tl = min(1.0, ax / ${MB}), tu = min(1.0, ax / (${MB} * 0.94)); return vec2(${MY} + 0.0082 * pow(max(0.0, 1.0 - tl * tl), 0.62) - 0.0014 * exp(-pow(ax / 0.0042, 2.0)) + 0.0006 * exp(-pow((ax - 0.0072) / 0.004, 2.0)), ${MY} - 0.0108 * pow(max(0.0, 1.0 - tu * tu), 0.7)); }`;
// Malt ins Gesicht, in Ruhemaßen: Augen (Weiß, Iris, Pupille, Glanz, Lidrand, Wimpern, Lidfalte), Brauen, Lippen, Nasenlöcher, Röte, Bartschatten, Falten.
// Erwartet c (Hautfarbe), px (Größe eines Bildpunkts), nahm, falte, rauh, hautRot; alles läuft weich aus und verschwimmt in der Ferne
export const GESICHT_F = /* glsl */`{
  float ax = abs(vObj.x), y = vObj.y, alt = mod(vGesicht, 4.0) / 3.0, kind = vZug.y, mann = mod(floor(vGesicht / 4.0), 2.0) * (1.0 - kind), hell = dot(vColor.rgb, vec3(0.3, 0.5, 0.2)), dunkel = 1.0 - smoothstep(0.03, 0.28, hell), aa = max(px * 0.55, 0.00012), vorn = smoothstep(0.005, 0.045, vObj.z);
  #define FLECK(mx, my, rx, ry) exp(-(pow((ax - (mx)) / (rx), 2.0) + pow((y - (my)) / (ry), 2.0)))
  // Durchblutung: Wangen, Nasenspitze, Kinn; die Augenhöhle etwas dunkler, unter dem Auge ein Schatten
  c = mix(c, c * vec3(1.06, 0.80, 0.78), vorn * (1.0 - 0.55 * dunkel) * ((0.5 + 0.3 * kind - 0.14 * mann) * FLECK(0.043, 1.652, 0.024, 0.019) + 0.30 * FLECK(0.0, 1.653, 0.013, 0.011) + 0.14 * FLECK(0.0, 1.582, 0.02, 0.013)));
  c *= 1.0 - vorn * (0.10 * FLECK(${AX}, 1.693, 0.023, 0.013) + 0.08 * FLECK(0.017, 1.690, 0.007, 0.010) + (0.04 + 0.08 * alt) * FLECK(0.030, 1.6762, 0.014, 0.0042) + 0.10 * FLECK(0.0, 1.6355, 0.012, 0.0045) + 0.09 * FLECK(0.0, 1.5985, 0.018, 0.0045) - 0.035 * FLECK(0.0, 1.742, 0.04, 0.022));
  c *= 1.0 - 0.24 * vorn * smoothstep(1.578, 1.556, y) * smoothstep(1.47, 1.545, y) * smoothstep(0.065, 0.03, ax);      // Schatten unter dem Kinn
  if (vObj.z > 0.04 && ax < 0.07) {
    // Lippen: eigener Ton, oben dunkler, feine Längsrillen; der Spalt dazwischen ist beim Sprechen das Mundinnere
    vec2 lr = lippen(ax); float lippe = smoothstep(-0.0010 - aa, 0.0006, min(lr.x - y, y - lr.y)) * smoothstep(${MB} + 0.0015, ${MB} - 0.002, ax), obenl = step(${MY}, y), sp = abs(y - ${MY}), mw = smoothstep(${MB} + 0.0025, ${MB} - 0.003, ax);
    c = mix(c, c * mix(vec3(0.94, 0.56, 0.57), vec3(0.92, 0.66, 0.65), max(mann, kind * 0.5)) * (1.0 - 0.10 * obenl) * (1.0 - 0.05 * nahm * n2(vec2(vObj.x * 1500.0, y * 130.0))), lippe * 0.9); rauh = mix(rauh, 0.42, lippe * (1.0 - obenl));
    c *= 1.0 - 0.45 * smoothstep(0.0028, 0.0004, sp) * mw; { float sm = smoothstep(0.0006 + aa, 0.0003, sp) * mw; c = mix(c, vec3(0.030, 0.010, 0.010), sm); rauh = mix(rauh, 1.0, sm); hautRot *= 1.0 - sm; } c *= 1.0 - 0.22 * FLECK(${MB} + 0.001, ${MY}, 0.0035, 0.003);
    // Nase: Nasenlöcher, Furche um den Flügel, Falte zum Mundwinkel
    c *= 1.0 - smoothstep(0.098, 0.103, vObj.z) * (0.5 * FLECK(0.0064, 1.6414, 0.0036, 0.0019) + 0.14 * smoothstep(1.6462, 1.6435, y) * smoothstep(0.019, 0.012, ax)) - 0.20 * smoothstep(0.0024, 0.0, abs(length(vec2(ax - 0.0128, (y - 1.6478) * 0.92)) - 0.0079)) * step(0.0135, ax) * smoothstep(1.6405, 1.645, y) * smoothstep(1.657, 1.652, y);
    c *= 1.0 - (0.04 + 0.13 * alt) * smoothstep(0.0045, 0.0, abs(ax - 0.0195 - (1.646 - y) * 0.375)) * smoothstep(1.610, 1.618, y) * smoothstep(1.650, 1.642, y);
    // Bartschatten
    c = mix(c, c * vec3(0.80, 0.82, 0.87), mann * 0.26 * (1.0 - lippe) * smoothstep(1.645, 1.636, y) * smoothstep(1.548, 1.572, y) * smoothstep(0.066, 0.048, ax) * (0.85 + 0.3 * n2(vObj.xy * 2600.0) * nahm));
    // Auge: Lidspalte aus zwei Bögen, außen etwas höher. Das Oberlid senkt sich beim Lidschlag
    vec2 e = vec2(ax - ${AX}, y - ${AY}) / 1.09; float t = clamp((e.x + 0.0150) / 0.0296, 0.0, 1.0), bog = 4.0 * t * (1.0 - t), neig = 0.0005 + e.x * 0.085, ob0 = neig + 0.0048 * pow(bog, 0.62) * (1.0 + 0.3 * (0.5 - t)), un = neig - 0.0047 * pow(bog, 0.85) * (1.0 - 0.3 * (0.5 - t)), ob = mix(ob0, un + 0.0003, vZug.x);
    float offen = min(ob - e.y, e.y - un), innen = smoothstep(-aa, aa, offen) * step(0.001, bog), seite = sign(vObj.x);
    if (abs(e.x) < 0.022 && abs(e.y) < 0.016) {
      float falt = smoothstep(0.0009 + aa, 0.0002, abs(e.y - ob0 - 0.0031 + 0.0009 * alt)) * smoothstep(0.02, 0.2, bog) * (1.0 - vZug.x); c *= 1.0 - (0.30 + 0.12 * alt) * falt; falte -= falt * 0.0003;      // Lidfalte
      c = mix(c, c * vec3(1.08, 0.94, 0.92), 0.5 * smoothstep(0.0, 0.0012, un - e.y) * smoothstep(0.0022, 0.0012, un - e.y) * step(0.001, bog));      // Unterlid: heller Rand
      float wimper = smoothstep(0.0013 * (0.75 + 0.7 * t) * (1.0 - 0.3 * mann) + aa, 0.0001, e.y - ob) * step(-aa, e.y - ob) * smoothstep(0.0, 0.12, bog); c = mix(c, vec3(0.022, 0.016, 0.013), wimper * (0.9 - 0.2 * mann));
      c *= 1.0 - 0.22 * smoothstep(0.0009 + aa, 0.0, un - e.y) * step(0.0, un - e.y) * smoothstep(0.25, 0.7, t) * step(0.001, bog);
      if (innen > 0.0) {
        vec2 q = e - vec2(0.0003, neig + 0.0002); float dq = length(q), zf = vZug.z; vec3 iris = zf < 0.56 + 0.5 * (1.0 - smoothstep(0.10, 0.40, hell)) ? vec3(0.062, 0.028, 0.012) : zf < 0.74 ? vec3(0.090, 0.055, 0.022) : zf < 0.9 ? vec3(0.070, 0.115, 0.165) : vec3(0.068, 0.098, 0.052);
        iris *= (0.55 + 0.75 * smoothstep(0.0018, 0.0048, dq)) * (0.8 + 0.4 * n2(vec2(atan(q.y, q.x) * 11.0, dq * 300.0))); iris = mix(iris, iris * 0.28, smoothstep(0.0043, 0.0057, dq));
        vec3 a0 = mix(vec3(0.56, 0.54, 0.51), vec3(0.50, 0.33, 0.30), smoothstep(0.0105, 0.0145, -e.x) * 0.7) * (1.0 - 0.3 * smoothstep(0.005, 0.015, abs(e.x)));
        a0 = mix(a0, iris, smoothstep(0.0060, 0.0054, dq)); a0 = mix(a0, vec3(0.004), smoothstep(0.0022, 0.0017, dq)); a0 *= (0.42 + 0.58 * smoothstep(0.0, 0.0034, ob - e.y)) * (0.86 + 0.14 * smoothstep(0.0, 0.0014, e.y - un));
        a0 += vec3(0.75) * smoothstep(0.0011, 0.0004, length(q - vec2(-0.0019 * seite, 0.0020))) * smoothstep(0.001, 0.003, ob - e.y - 0.0018);
        c = mix(c, a0, innen); rauh = mix(rauh, 0.10, innen); hautRot *= 1.0 - innen; falte -= innen * 0.0009;
      }
    }
    // Brauen: Bogen aus Härchen, zum Ende schmaler, im Alter grau
    float bs = (ax - 0.0095) / 0.0465, bq = (y - ${Z(M.braueY)} + 0.0014 * mann - (0.0048 - 0.0014 * mann) * sin(clamp(bs, 0.0, 1.0) * 2.45) + 0.0050 * bs * bs * bs) / (mix(0.0044, 0.0013, smoothstep(0.2, 1.0, bs)) * (0.88 + 0.3 * mann - 0.15 * kind));
    if (abs(bq) < 1.6 && bs > -0.2 && bs < 1.15) { float br = smoothstep(1.0 + aa * 300.0, 0.3, abs(bq)) * smoothstep(-0.1, 0.08, bs) * smoothstep(1.04, 0.86, bs) * mix(0.9, 0.55 + 0.9 * n2(vec2((ax - y * 0.8) * 2100.0, y * 330.0)), nahm);
      vec3 bf = mix(dunkel > 0.3 || vZug.w < 0.6 ? vec3(0.030, 0.020, 0.014) : vZug.w < 0.85 ? vec3(0.085, 0.052, 0.030) : vec3(0.16, 0.115, 0.065), vec3(0.30, 0.29, 0.27), smoothstep(0.4, 1.0, alt) * 0.7); c = mix(c, bf, clamp(br, 0.0, 1.0) * (0.92 - 0.25 * kind - 0.12 * (1.0 - mann))); }
    // Alter: Stirnfalten, weich und nur aus der Nähe
    float st = (alt - 0.3) * nahm; if (st > 0.0) { float stirn = smoothstep(0.55, 1.0, sin((y - 1.722) * 560.0 + ax * 30.0 + n2(vObj.xy * 55.0) * 5.0)) * smoothstep(1.722, 1.73, y) * smoothstep(1.765, 1.752, y) * smoothstep(0.05, 0.025, ax); c *= 1.0 - stirn * 0.07 * st; falte -= stirn * 0.0003 * st; }
  }
}`;
