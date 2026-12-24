// Gangwerk: rechnet aus Knochenmaßen aus, wie sich Beine, Arme und Rumpf über einen Doppelschritt bewegen.
// Der Fuß gibt den Weg vor (am Boden gleichmäßig nach hinten, dann angehoben nach vorn), Hüfte und Knie folgen daraus.
// Das Ergebnis ist eine Tafel Phase × Ausschlag, die Shader UND Test lesen. Ohne Three.js, damit Node sie prüfen kann.
const { sin, cos, atan2, hypot, acos, min, max, PI } = Math, TAU = PI * 2;
const klemm = (x, a = 0, b = 1) => max(a, min(b, x)), weich = (a, b, x) => { const t = klemm((x - a) / (b - a)); return t * t * (3 - 2 * t); }, misch = (a, b, t) => a + (b - a) * t;
export const SPALTEN = 128, STUFEN = 16;      // Phasen je Doppelschritt, Stufen des Ausschlags

// Punkte [y, z] in Modellmetern: Hüfte, Knie, Knöchel (beim Zehengänger die Ferse), Ballen, Fersenpunkt der Sohle.
// knick 1 = Gelenk zeigt nach vorn (Knie), -1 = nach hinten (Ellbogen). Winkel im Bogenmaß:
// mit = Fuß kippt mit dem Bein, ab = Abrollen am Ende des Stands, klapp = Einklappen beim Vorschwingen, hacke = Aufsetzen mit der Ferse
const zweibein = { H: [3.15, -0.2], K: [1.85, 0.5], A: [0.85, -0.42], B: [0.1, 0.06], knick: 1, zehen: 1, mit: 0.55, ab: 0.42, klapp: 0.75 };
const saeule = (hoch, z, w = {}) => ({ H: [hoch, z], K: [hoch * 0.46, z + 0.04], A: [0.24, z], B: [0, z + 0.2], F: [0, z - 0.24], knick: 1, mit: 0, ab: 0.4, klapp: 0.6, ...w });
// S = Weg des Fußes im Stand bei vollem Ausschlag, stand = [Standanteil im Schritt, im Lauf], lauf = ab welchem Ausschlag gelaufen wird (2 = nie),
// takt = Doppelschritte je Sekunde bei vollem Ausschlag, hub = Fußhöhe beim Vorschwingen, wipp = Auf und Ab [Schritt, Lauf], schub = Gewichtsverlagerung zur Seite,
// ruhe = Anteil des Takts bei kleinstem Ausschlag (sonst 0,45), zurueck = der Fuß setzt um diesen Teil des Schritts weiter hinten auf und stößt weiter hinten ab
export const GANG = {
  trex: { S: 3.3, stand: [0.64, 0.46], lauf: [0.45, 1], takt: 1.2, hub: [0.35, 0.65], wipp: [0.07, 0.11], schub: [0.2, 0.08], nick: 0.035, schwanz: 0.6, rumpf: [3.2, -0.2, 1.7, 3.1, -0.9, -6.3], beine: { hinten: zweibein } },
  raptor: { S: 3.5, stand: [0.6, 0.32], lauf: [0.25, 0.8], takt: 2.9, hub: [0.4, 0.95], wipp: [0.06, 0.2], schub: [0.1, 0.03], nick: 0.05, schwanz: 0.42, rumpf: [3.2, -0.2, 1.7, 3.1, -0.9, -6.3], beine: { hinten: { ...zweibein, klapp: 0.95 } } },
  langhals: { S: 2.7, stand: [0.7, 0.64], lauf: [0.4, 2], takt: 0.75, hub: [0.28, 0.38], wipp: [0.05, 0.05], schub: [0.2, 0.16], nick: 0.012, schwanz: 0.62, rumpf: [4.1, -1.5, 2.2, 7, -2.6, -9.6], beine: { hinten: saeule(4.1, -1.5), vorn: saeule(4.1, 1.6, { vor: 1 }) } },
  dreihorn: { S: 1.2, stand: [0.66, 0.44], lauf: [0.5, 1], takt: 1.7, hub: [0.15, 0.2], wipp: [0.03, 0.05], schub: [0.08, 0.03], nick: 0.022, schwanz: 0.16, rumpf: [1.75, -1.15, 1.1, 2.4, -1.5, -3.3], beine: { hinten: saeule(1.75, -1.15, { A: [0.2, -1.15], B: [0, -1.02], F: [0, -1.36] }), vorn: saeule(1.75, 0.95, { A: [0.2, 0.95], B: [0, 1.08], F: [0, 0.74], vor: 1 }) } },
  stachel: { S: 1.25, stand: [0.68, 0.54], lauf: [0.6, 1.2], takt: 1.3, hub: [0.15, 0.25], wipp: [0.03, 0.035], schub: [0.08, 0.05], nick: 0.02, schwanz: 0.42, rumpf: [1.8, -0.95, 1.1, 2.8, -1.4, -5], beine: { hinten: saeule(1.8, -0.95, { A: [0.2, -0.95], B: [0, -0.83], F: [0, -1.15] }), vorn: saeule(1.8, 1.15, { A: [0.2, 1.15], B: [0, 1.27], F: [0, 0.95], vor: 1 }) } },
  saeuger: { S: 0.6, stand: [0.62, 0.36], lauf: [0.3, 0.8], takt: 2.8, hub: [0.06, 0.12], wipp: [0.008, 0.028], schub: [0.012, 0.004], nick: 0.03, schwanz: 0, rumpf: [0.8, -0.38, 0.45, 0.9, -1, -2], beine: {
    hinten: { H: [0.8, -0.37], K: [0.575, -0.26], A: [0.37, -0.49], B: [0, -0.4], knick: 1, mit: 0.8, ab: 0.2, klapp: 0.4 }, vorn: { H: [0.8, 0.37], K: [0.6, 0.3], A: [0.36, 0.37], B: [0, 0.39], knick: -1, mit: 0.9, ab: 0.1, klapp: 1.25, vor: 1 } } },
  // Der Mensch geht mit langen, ruhigen Schritten: bei 1,3 m/s gut 1,2 m je Doppelschritt und 125 Schritte in der Minute, das Knie im Stand fast gestreckt. Gelaufen wird erst ab 2 m/s.
  // Früher trippelte er (200 Schritte je Minute) und lief schon ab 1,26 m/s: Das passte zum alten Tempo der Simulation, nicht zum Gehen (sim/tempo.js)
  mensch: { S: 0.92, stand: [0.61, 0.36], lauf: [0.5, 0.9], takt: 1.9, ruhe: 0.3, bogen: 0.25, hub: [0.045, 0.14], wipp: [0.028, 0.045], schub: [0.022, 0.008], nick: 0.02, schwanz: 0.13, beuge: 0.12, rumpf: [0.95, 0, 9, 10, -9, -10], beine: {
    bein: { H: [0.95, 0], K: [0.51, 0.02], A: [0.085, -0.02], B: [0.003, 0.125], F: [0, -0.075], knick: 1, mit: 0, ab: 0.8, klapp: 0.85, hacke: 0.3, zurueck: 0.05 }, arm: { H: [1.42, 0], K: [1.15, -0.02], arm: 1 }, armUr: { H: [1.42, 0.05], K: [1.15, 0.03], arm: 1 } } },
  // Kurze, seitlich abgespreizte Beine: Die Hand wird geführt, der Arm zieht nach
  amphibie: { S: 0.42, stand: [0.64, 0.5], lauf: [0.1, 0.7], takt: 3.6, hub: [0.05, 0.085], wipp: [0, 0], schub: [0, 0], nick: 0, schwanz: 0, rumpf: [1, 0, 9, 10, -9, -10], beine: { hinten: { zug: 1 }, vorn: { zug: 1, vor: 1 } } },
  echse: { S: 0.23, stand: [0.62, 0.25], lauf: [0.1, 0.8], takt: 4, hub: [0.014, 0.034], wipp: [0, 0], schub: [0, 0], nick: 0, schwanz: 0, rumpf: [0.12, 0, 9, 10, -9, -10], beine: { hinten: { zug: 1 }, vorn: { zug: 1, vor: 1 } } },
};

// Wie weit der Fuß ausholt, hängt vom Ausschlag a ab: langsame Tiere machen kürzere und seltenere Schritte. bogen: Der Schritt ist schon im Gehen fast so lang wie im Lauf (Mensch)
const weite = (a, T) => (a <= 0 ? 0 : T && T.bogen ? (1 - Math.exp(-a / T.bogen)) / (1 - Math.exp(-1 / T.bogen)) : a ** 0.6), laufen = (T, a) => weich(T.lauf[0], T.lauf[1], a), standteil = (T, a) => misch(T.stand[0], T.stand[1], laufen(T, a));
// Weg des Körpers je vollem Doppelschritt in Modellmetern, ohne dass ein Fuß rutscht
export const schrittweite = (art, a) => GANG[art].S * weite(klemm(a), GANG[art]) / standteil(GANG[art], klemm(a));
const takt = (T, a) => { const c = T.ruhe ?? 0.45; return T.takt * (c + (1 - c) * a); };
// Ausschlag zu einer Geschwindigkeit (Modellmeter je Sekunde): Takt und Schrittweite wachsen gemeinsam. Kleine Tiere (eile > 1) trippeln schneller.
const KURVE = Object.fromEntries(Object.keys(GANG).map((k) => [k, Array.from({ length: 33 }, (_, i) => schrittweite(k, i / 32) * takt(GANG[k], i / 32))]));
export function ausschlag(art, v, eile = 1) { const K = KURVE[art], q = v / eile; if (q >= K[32]) return 1; let i = 0; while (K[i + 1] < q) i++; return (i + (q - K[i]) / (K[i + 1] - K[i])) / 32; }
export const hoechsttakt = (art, eile = 1) => GANG[art].takt * 1.7 * eile;

// Fußweg relativ zur Ruhelage: [z, y, Kippung], 0 bis stand am Boden, danach vor
function fussweg(T, B, a, phi) {
  const st = standteil(T, a), S = T.S * weite(a, T), r = laufen(T, a), w = weite(a, T), ver = (B.zurueck || 0) * S, hub = misch(T.hub[0], T.hub[1], r) * w, hoch = B.zug ? 1 : B.H[0];
  phi -= Math.floor(phi); const kipp = (z) => -B.mit * atan2(z, hoch), ab = (B.ab || 0) * w * misch(0.8, 1, r), hacke = (B.hacke || 0) * w * (1 - 0.75 * r);
  if (phi < st) { const u = phi / st, z = S * (0.5 - u) - ver; return [z, 0, (kipp(z) || 0) + ab * weich(0.62, 1, u) - hacke * (1 - weich(0, 0.2, u))]; }
  const u = (phi - st) / (1 - st), m = -S * (1 - st) / st * 0.45, u2 = u * u, u3 = u2 * u, z = (2 * u3 - 3 * u2 + 1) * -S / 2 + (u3 - 2 * u2 + u) * m + (3 * u2 - 2 * u3) * S / 2 + (u3 - u2) * m - ver;
  const q = u ** 0.85, heb = 16 * q * q * (1 - q) * (1 - q), k0 = (kipp(-S / 2 - ver) || 0) + ab, k1 = (kipp(S / 2 - ver) || 0) - hacke, e = weich(0, 0.85, u);
  return [z, hub * heb, misch(k0, k1, e) + (B.klapp || 0) * w * misch(0.7, 1, r) * sin(PI * u ** 0.75) ** 2];
}
const dreheum = (p, um, w) => { const y = p[0] - um[0], z = p[1] - um[1], c = cos(w), s = sin(w); return [y * c - z * s + um[0], y * s + z * c + um[1]]; };
// Ziel des Knöchels: Die Sohle rollt über Ferse oder Ballen ab, der jeweilige Auflagepunkt bleibt liegen
function knoechel(T, B, a, phi) { const [z, y, k] = fussweg(T, B, a, phi), um = k < 0 && B.F ? B.F : B.B, p = dreheum(B.A, um, k); return [p[0] + y, p[1] + z, k]; }
const phaseVon = (T, B, a, phi) => (B.vor ? phi - misch(0.25, 0.5, laufen(T, a)) : phi);      // Vorderbein: erst Viertakt, dann Diagonaltrab
const wippen = (T, a, phi) => { const r = laufen(T, a), w = weite(a, T); return cos(2 * TAU * (phi - standteil(T, a) / 2)) * w * misch(T.wipp[0], -T.wipp[1], r); };
// So tief muss der Körper gehen, damit die Beine am Ende des Schritts noch reichen
function senken(T, a) {
  let t = 0; if (a <= 0) return 0;
  for (const B of Object.values(T.beine)) if (B.A) { const l = (hypot(B.K[0] - B.H[0], B.K[1] - B.H[1]) + hypot(B.A[0] - B.K[0], B.A[1] - B.K[1])) * 0.997;
    for (let i = 0; i < 64; i++) { const f = phaseVon(T, B, a, i / 64); if (f - Math.floor(f) > standteil(T, a)) continue; const p = knoechel(T, B, a, f), dz = p[1] - B.H[1]; t = max(t, B.H[0] + wippen(T, a, i / 64) - p[0] - Math.sqrt(max(0, l * l - dz * dz))); } }
  return t;
}
function beinwinkel(T, B, a, phi, auf) {
  const f = phaseVon(T, B, a, phi);
  if (B.zug) { const [z, y] = fussweg(T, { ...B, mit: 0 }, a, f); return [z, y, 0, 0]; }
  // Arm: pendelt locker, der Unterarm schwingt etwas später als der Oberarm und beugt sich beim Vorschwingen
  if (B.arm) { const r = laufen(T, a), w = weite(a, T), s = cos(TAU * (f + 0.02)), e = cos(TAU * (f - 0.05)), weitA = misch(0.42, 0.72, r) * w; return [weitA * (s + 0.06), -w * (misch(0.22, 1.2, r) + misch(0.17, 0.2, r) * (1 - e)), 0, 0]; }
  const p = knoechel(T, B, a, f), H = [B.H[0] + auf, B.H[1]], l1 = hypot(B.K[0] - B.H[0], B.K[1] - B.H[1]), l2 = hypot(B.A[0] - B.K[0], B.A[1] - B.K[1]), dy = p[0] - H[0], dz = p[1] - H[1], d = klemm(hypot(dy, dz), Math.abs(l1 - l2) + 1e-4, l1 + l2 - 1e-5);
  const al = acos(klemm((l1 * l1 + d * d - l2 * l2) / (2 * l1 * d), -1, 1)), zu = atan2(dz, dy), t1 = zu - B.knick * al, ky = H[0] + l1 * cos(t1), kz = H[1] + l1 * sin(t1), norm = (w) => atan2(sin(w), cos(w));
  const w1 = norm(t1 - atan2(B.K[1] - B.H[1], B.K[0] - B.H[0])), w2 = norm(atan2(H[1] + d * sin(zu) - kz, H[0] + d * cos(zu) - ky) - atan2(B.A[1] - B.K[1], B.A[0] - B.K[0]) - w1);
  // Zehen liegen im Stand flach und hängen beim Vorschwingen nach
  const st = standteil(T, a), g = f - Math.floor(f), u = (g - st) / (1 - st), zeh = g < st ? 0 : 0.75 * p[2] * sin(PI * klemm(u)) ** 1.5;
  return [w1, w2, p[2] - w1 - w2, B.zehen ? zeh - p[2] : 0];
}

// Zeilen der Tafel: je Art zuerst der Rumpf, dann ihre Beine
export const ZEILE = {}, ZEILEN = [];
for (const [art, T] of Object.entries(GANG)) { const r = ZEILEN.length; ZEILE[art] = { rumpf: r }; ZEILEN.push({ art, T, rumpf: r }); for (const [n, B] of Object.entries(T.beine)) { ZEILE[art][n] = ZEILEN.length; ZEILEN.push({ art, T, B, rumpf: r }); } }
export const HOEHE = ZEILEN.length * STUFEN;
// Rumpf = (auf, seitlich, nicken, Schwanz oder Schulterdrehung), Bein = (Hüfte, Knie, Knöchel, Zehen)
export function tafel() {
  const aus = new Float32Array(SPALTEN * HOEHE * 4);
  for (let s = 0; s < STUFEN; s++) { const a = s / (STUFEN - 1), tief = new Map();
    ZEILEN.forEach(({ T, B }, z) => { if (!tief.has(T)) tief.set(T, senken(T, a)); const ab = tief.get(T), w = weite(a, T), r = laufen(T, a), st = standteil(T, a);
      for (let i = 0; i < SPALTEN; i++) { const phi = (i + 0.5) / SPALTEN, auf = wippen(T, a, phi) - ab;
        aus.set(B ? beinwinkel(T, B, a, phi, auf) : [auf, w * misch(T.schub[0], T.schub[1], r) * cos(TAU * (phi - st / 2)), w * T.nick * cos(2 * TAU * (phi - st / 2 - 0.1)) + (T.beuge || 0) * r, w * T.schwanz * (T.beuge ? cos(TAU * phi) : 1)], ((z * STUFEN + s) * SPALTEN + i) * 4); } }); }
  return aus;
}
// Knochenpunkte für den Shader: zwei vec4 je Zeile
export const KNOCHEN = new Float32Array(ZEILEN.length * 8);
ZEILEN.forEach(({ T, B, rumpf }, z) => KNOCHEN.set(B ? [...(B.A || [0, 0]), ...(B.zehen ? B.B : [0, 0]), T.rumpf[0], rumpf, B.arm ? 1 : 0, B.mit === 0 && B.hacke ? 1 : 0] : [...T.rumpf, 0, 0], z * 8));
// Liegen: Der Körper sinkt um ab, die Füße falten sich unter den Leib. dz = wo der Knöchel liegt (vom Hüftgelenk aus), hoch = seine Höhe,
// zeigt = wohin der Mittelfuß zeigt (1 nach vorn, -1 nach hinten, 0 bleibt flach). kopf = Winkel des Halses beim Grasen, um = Höhe des Halsansatzes
export const LIEGEN = {
  trex: { ab: 1.95, kopf: 0.95, um: 3.3, hinten: [-0.5, 0.2, 1] }, raptor: { ab: 2.2, kopf: 1.1, um: 3.3, hinten: [-0.5, 0.2, 1] }, langhals: { ab: 2.55, kopf: 1.25, um: 4.6, hinten: [0.75, 0.3, 0], vorn: [0.8, 0.3, 0] },
  dreihorn: { ab: 0.9, kopf: 0.32, um: 1.9, hinten: [0.3, 0.2, 0], vorn: [0.35, 0.2, 0] }, stachel: { ab: 0.92, kopf: 0.3, um: 1.6, hinten: [0.3, 0.2, 0], vorn: [0.35, 0.2, 0] }, saeuger: { ab: 0.47, kopf: 1.5, um: 0.93, hinten: [-0.06, 0.06, 1], vorn: [0.14, 0.06, -1] },
};
export const LIEGE = new Float32Array(ZEILEN.length * 4);
ZEILEN.forEach(({ art, T, B }, z) => {
  const L = LIEGEN[art]; if (!L) return; if (!B) { LIEGE.set([L.ab, L.kopf, L.um, 0], z * 4); return; } const n = Object.keys(T.beine).find((k) => T.beine[k] === B), [dz, hoch, zeigt] = L[n];
  const H = B.H, l1 = hypot(B.K[0] - H[0], B.K[1] - H[1]), l2 = hypot(B.A[0] - B.K[0], B.A[1] - B.K[1]), dy = L.ab + hoch - H[0], d = klemm(hypot(dy, dz), Math.abs(l1 - l2) + 1e-3, l1 + l2 - 1e-3), zu = atan2(dz, dy), t1 = zu - B.knick * acos(klemm((l1 * l1 + d * d - l2 * l2) / (2 * l1 * d), -1, 1)), norm = (w) => atan2(sin(w), cos(w));
  const w1 = norm(t1 - atan2(B.K[1] - H[1], B.K[0] - H[0])), w2 = norm(atan2(d * sin(zu) - l1 * sin(t1), d * cos(zu) - l1 * cos(t1)) - atan2(B.A[1] - B.K[1], B.A[0] - B.K[0]) - w1), fuss = zeigt ? norm(zeigt * (PI / 2 + 0.1) - atan2(B.B[1] - B.A[1], B.B[0] - B.A[0])) : 0;
  LIEGE.set([w1, w2, norm(fuss - w1 - w2), B.zehen ? -fuss : 0], z * 4);
});
// Tabellenwert wie im Shader: in beide Richtungen linear gemischt
export function lies(D, zeile, ph, a) {
  const x = (ph / TAU - Math.floor(ph / TAU)) * SPALTEN - 0.5, y = klemm(a) * (STUFEN - 1), i = Math.floor(x), j = min(STUFEN - 2, Math.floor(y)), u = x - i, v = y - j, q = (s, t, c) => D[((zeile * STUFEN + t) * SPALTEN + ((s + SPALTEN) % SPALTEN)) * 4 + c];
  return [0, 1, 2, 3].map((c) => misch(misch(q(i, j, c), q(i + 1, j, c), u), misch(q(i, j + 1, c), q(i + 1, j + 1, c), u), v));
}
// Ein Punkt [y, z] an Glied 1 bis 4 (Schenkel, Unterschenkel, Fuß, Zehen), bewegt wie im Shader
export function bewegt(D, art, bein, glied, p, ph, a, seite = 0) {
  const z = ZEILE[art][bein], B = GANG[art].beine[bein], w = lies(D, z, ph + seite, a), R = lies(D, ZEILE[art].rumpf, ph, a);
  if (glied > 3) p = dreheum(p, B.B, w[3]); if (glied > 2) p = dreheum(p, B.A, w[2]); if (glied > 1) p = dreheum(p, B.K, w[1]); p = dreheum(p, B.H, w[0]); return [p[0] + R[0], p[1]];
}
// Kennung eines Beins in aG1.w: 10 · (Zeile + 1) + Phasenversatz der Körperseite
export const kennung = (art, bein, versatz = 0) => 10 * (ZEILE[art][bein] + 1) + versatz;
// Gelenkwerte eines Teils, das ganz an einem Glied hängt (1 Schenkel, 2 Unterschenkel, 3 Fuß, 4 Zehen)
export function gelenke([art, bein, versatz, glied], g = [1, +(glied > 1), +(glied > 2), +(glied > 3)]) { const B = GANG[art].beine[bein]; return [[...B.H, g[0], kennung(art, bein, versatz)], [...B.K, g[1], Math.round(g[2] * 100) + g[3] * 0.98]]; }

const winkel = (a) => atan2(sin(a), cos(a));
// Eigener Takt der Tiere ohne Gangwerk: [seltenste, häufigste volle Phase je Sekunde]
const TAKTE = { lauf: [0, 3.2], flug: [0.8, 3.4], schwimm: [0.45, 3.4], wal: [0.16, 0.9], flosse: [0.22, 1.8], qualle: [0.3, 1.7], krake: [0.3, 3.2] };

// Schritt, Ausschlag und Blick folgen dem Weg, den der gezeichnete Körper wirklich zurücklegt, nicht der Uhr.
// art: Zeile im Gangwerk oder null, B: Bildangaben, k: Bildgröße, eile: kleine Tiere trippeln schneller, hoch: Schulterhöhe in der Welt, r: Blick im Stehen
export function gehe(st, x, z, r, art, B, k, eile, hoch, dt) {
  if (!dt) return st; const dx = x - st.x, dz = z - st.z, weg = hypot(dx, dz), v = weg / dt; st.x = x; st.z = z;
  if (weg > 40) { st.v = 0; st.r = r; return st; }      // versetzt, nicht gelaufen
  st.v += (v - st.v) * min(1, dt * 9);
  const geht = v > 0.06, vorher = st.r, satz = dt * (6.5 + 3 * v / k * (v / k > 6 ? 1 : 0));      // höchstens gut eine volle Drehung je Sekunde, nur im Zeitraffer schneller
  st.r += klemm(winkel((geht ? atan2(dz, dx) : r) - st.r) * (1 - Math.exp(-dt * (5 + 4 / max(0.35, hoch)) - (geht ? weg / (hoch + 0.2) : 0))), -satz, satz);
  const dr = winkel(st.r - vorher); st.w += (dr / dt - st.w) * min(1, dt * 5);
  // Wer sich auf der Stelle dreht, tritt um
  const lauf = !B || B.gang === 'lauf', schritt = lauf ? max(weg, Math.abs(dr) * hoch * 0.14) : weg, tempo = lauf ? max(st.v, Math.abs(st.w) * hoch * 0.14) : st.v, vm = tempo / k;
  let L, t0 = 0, t1, soll;
  if (art) { soll = vm < 0.04 ? 0 : max(0.06, ausschlag(art, vm, eile)); t1 = hoechsttakt(art, eile); }
  else { const [a, b] = TAKTE[B.gang] || TAKTE.schwimm, q = vm / (B.schritt || 1) / ((B.takt || b * 0.75) * eile); t0 = a * eile; t1 = b * eile; soll = lauf ? (vm < 0.04 ? 0 : klemm((Math.sqrt(0.2025 + 2.2 * q) - 0.45) / 1.1, 0.12, 1)) : klemm(0.4 + 0.6 * q, 0.4, 1); }
  st.g += (soll - st.g) * (1 - Math.exp(-dt * 7)); if (st.g < 0.002) st.g = 0;
  L = art ? schrittweite(art, max(0.05, st.g)) : (B.schritt || 1) * (lauf ? max(0.12, st.g) : 1);
  // Im Zeitraffer kommt kein Bein mehr mit: weit ausgreifen, aber ruhig schreiten statt flimmern
  t1 = min(6, t1); const n0 = schritt / (L * k); if (n0 > t1 * dt) t1 *= max(0.65, 1.15 - 0.15 * n0 / (t1 * dt)); const n = min(max(n0, t0 * dt), t1 * dt); st.ph = (st.ph + n * TAU) % (TAU * 20); st.lang += weg; st.tritt += n * L * k; return st;
}

// Haltung und Körperbau der Menschen. iPose = (Arm links, Arm rechts nach vorn gehoben, Ellbogen links, rechts), iGlied = (Arm links, rechts abgespreizt; negativ: vor den Leib, Hüfte, Knie),
// iBew.z = Rumpf nach vorn, iBew.w = Kopf: ganzzahlig das Nicken, dahinter das Drehen. fForm aus iKleid.w: Bauch, Kopfgröße, Schultern; Lidschlag und Mund stehen in derselben Zahl und wirken im Gesicht (kopf.js)
// Dazu die Eigenart des Gangs (figuren.js: gangzahl): iBew.z = Rumpf in 1/200 rad bis 1024, darüber Armschwung, Ellbogen, Hüfte, Drehung, Wippen; iBew.w über 256 Spur und Regung im Stand
export const HALTUNGSTEIL = /* glsl */`
varying vec3 vForm; vec3 fForm; float gVor, gArm, gEll, gHuefte, gDreh, gWipp, gSpur, gRuhe;
void eigenart(){ float z = iBew.z, b = floor(z / 1024.0), w = floor(floor(iBew.w) / 256.0); gVor = mod(z, 1024.0) / 200.0 - 1.5; gArm = 0.4 + 0.15 * mod(b, 8.0); gEll = 0.12 * mod(floor(b / 8.0), 4.0);
  gHuefte = 0.4 + 0.2 * mod(floor(b / 32.0), 8.0); gDreh = 0.4 + 0.2 * mod(floor(b / 256.0), 8.0); gWipp = 0.5 + 0.25 * floor(b / 2048.0); gSpur = mod(w, 8.0); gRuhe = floor(w / 8.0) / 3.0; }
void drehy(inout vec3 p, inout vec3 n, vec2 um, float w){ float c = cos(w), s = sin(w); p.xz -= um; p.xz = vec2(p.x * c + p.z * s, p.z * c - p.x * s) + um; n.xz = vec2(n.x * c + n.z * s, n.z * c - n.x * s); }
void drehz(inout vec3 p, inout vec3 n, vec2 um, float w){ float c = cos(w), s = sin(w); p.xy -= um; p.xy = vec2(p.x * c - p.y * s, p.x * s + p.y * c) + um; n.xy = vec2(n.x * c - n.y * s, n.x * s + n.y * c); }
void form(inout vec3 p, inout vec3 n){
  eigenart(); float f = iKleid.w; fForm = vec3(mod(f, 16.0), mod(floor(f / 16.0), 16.0), mod(floor(f / 256.0), 16.0)) / 15.0;
  if (aG2.w < -3.5) return;
  if (aG1.z == 0.0 || aG2.w < -0.5) { float q = exp(-pow((p.y - 1.07) / 0.12, 2.0)); p.xz += n.xz * vec2(0.5, n.z > 0.0 ? 1.25 : 0.2) * fForm.x * 0.085 * q; p.x *= 1.0 + (fForm.z - 0.5) * 0.24 * smoothstep(1.16, 1.4, p.y) * smoothstep(1.52, 1.46, p.y); }
  else if (aG1.x > 1.2) p.x += sign(p.x) * (fForm.z - 0.5) * 0.047;
  float k = smoothstep(1.47, 1.55, p.y); if (k > 0.0) { vec3 c = vec3(0.0, 1.5, 0.0); p = c + (p - c) * (1.0 + fForm.y * 0.5 * k); }
}
// Rock und Gewand sind eine Glocke um beide Beine: vorn schiebt das vordere Bein den Stoff, hinten hält ihn das hintere, auch wenn sich das Knie beugt.
// So entsteht kein Keil zwischen den Schenkeln, und kein Fuß sticht durch. Hüfte, Knie und Knöchel wie in GANG.mensch
uniform highp sampler2D uGang; vec4 gangwert(float zeile, float versatz);
float beinort(float versatz, float tief){ vec4 w = gangwert(ROCKZEILE, versatz); float k = 0.44 * cos(w.x), zk = -0.44 * sin(w.x), u = w.x + w.y, a = k + 0.425 * cos(u), d = min(tief, a); return d < k ? zk * d / max(k, 0.05) : zk - 0.425 * sin(u) * (d - k) / max(a - k, 0.05); }
void rockwurf(inout vec3 p, inout vec3 n, float stark){
  if (stark <= 0.0 || iBew.y <= 0.0) return; float tief = max(0.95 - position.y, 0.0); float l = beinort(0.0, tief), r = beinort(3.14159265, tief), s = clamp(position.x / 0.15, -1.0, 1.0), m = mix(r, l, 0.5 + 0.5 * s), v = position.z / max(length(position.xz), 0.01);
  float z = v > 0.0 ? mix(m, max(l, r) + 0.015, v * v) : mix(m, min(l, r) - 0.015, v * v); z = clamp(z, -0.46, 0.42) * smoothstep(0.02, 0.22, tief) * stark; p.z += z; p.y += z * z * 0.22; n.y += n.z * z / max(tief, 0.15);
}
void pose(inout vec3 p, inout vec3 n, inout vec4 w, float versatz, float arm){
  float geh = min(iBew.y * 4.0, 1.0); if (arm > 0.0) {
    // Eigener Armschwung; der Ellbogen bleibt auch im Stand locker gebeugt
    bool links = versatz < 1.0; float s = links ? 1.0 : -1.0, vor = links ? iPose.x : iPose.y, ell = links ? iPose.z : iPose.w, sp = links ? iGlied.x : iGlied.y; w.x *= gArm; w.y -= gEll * (0.6 + 0.4 * geh); w *= 1.0 - smoothstep(0.02, 0.5, abs(vor) + abs(ell)); w.x -= vor; w.y -= ell;
    // Erst Ellbogen, dann Unterarm vor den Leib, dann abspreizen; die Schulter hebt zuletzt den ganzen Arm
    if (aG2.z > 0.0) { dreh(p, n, aG2.xy, w.y * aG2.z); if (sp < 0.0) drehy(p, n, vec2(s * 0.247, aG2.y), s * sp * 2.2 * aG2.z); w.y = 0.0; }
    if (sp != 0.0) drehz(p, n, vec2(s * 0.195, aG1.x), s * sp * aG1.z);
  } else if (aG2.w < -0.5) { rockwurf(p, n, 1.0 - smoothstep(0.05, 0.5, max(iGlied.z, iGlied.w))); if (iGlied.z > 0.0) { p.z *= 1.0 - 0.62 * min(iGlied.z, 1.0) * smoothstep(0.98, 0.7, position.y); dreh(p, n, aG2.xy, iGlied.w * smoothstep(0.57, 0.43, position.y)); dreh(p, n, aG1.xy, -iGlied.z * smoothstep(0.98, 0.82, position.y)); } w = vec4(0.0); }
  else { float h = iGlied.z, k = iGlied.w, frei = 1.0 - smoothstep(0.05, 0.5, max(h, k)); w *= frei; w.x -= h; w.y += k; w.z += mix(k * 0.68, h - k, smoothstep(0.2, 0.7, h));
    // Spur und Fußstellung: Im Gehen setzt man die Füße näher zur Mitte, Schwere und Alte breiter; die Fußspitzen zeigen etwas nach außen. Feste Verschiebung, der Fuß rutscht nicht
    if (gSpur > 0.5) { float s = versatz < 1.0 ? 1.0 : -1.0, u = (gSpur - 1.0) / 6.0; p.x += s * mix((u - 0.5) * 0.02, (u - 0.8) * 0.05, geh) * frei * max(1.0 - position.y / 0.95, 0.0); if (aG2.w > 99.5) drehy(p, n, vec2(s * 0.1, -0.02), s * (0.03 + 0.17 * u) * frei); } }
}
void rumpfbeuge(inout vec3 p, inout vec3 n, float bein, float arm){
  float kopf = smoothstep(1.46, 1.57, position.y) * (1.0 - bein); if (kopf > 0.0) { float a = mod(floor(iBew.w), 256.0), b = fract(iBew.w); drehy(p, n, vec2(0.0), (b - 0.5) * 4.0 * kopf); dreh(p, n, vec2(1.5, 0.0), (a * 0.01 - 1.5) * kopf); }
  if (gVor != 0.0) dreh(p, n, vec2(0.95, 0.0), gVor * max(smoothstep(0.86, 1.12, position.y) * (1.0 - bein), arm));
}
// Leib im Gang: Das Becken dreht mit dem vorschwingenden Bein und sinkt zur Seite des Spielbeins, die Schultern drehen gegen, der Kopf gleicht das Nicken aus.
// Im Stand verlagert sich das Gewicht langsam von Bein zu Bein, und jeder atmet. Alles hängt an der Ruhelage (position), so wandern Hut, Haar und Geräte mit
void leib(inout vec3 p, inout vec3 n, vec4 R, float bein, float arm){
  float y = position.y, geh = min(iBew.y * 4.0, 1.0), a = clamp(iBew.y, 0.0, 1.0), r = smoothstep(LAUF_AB, LAUF_VOLL, a);
  float becken = smoothstep(0.62, 0.93, y) * (1.0 - smoothstep(0.98, 1.16, y)) * (1.0 - arm), schulter = arm > 0.0 ? 1.0 : smoothstep(1.02, 1.32, y) * smoothstep(1.62, 1.5, y), kopf = smoothstep(1.46, 1.57, y) * (1.0 - bein);
  float t = uUhr * 0.23 + iBew.x * 1.7 + gHuefte * 5.0, last = 0.017 * gRuhe * (1.0 - geh) * sin(t) * (0.65 + 0.35 * sin(t * 0.37 + 1.0));
  p.x += last * smoothstep(0.0, 0.95, y); p.y += (gWipp - 1.0) * WEITE_A * mix(WIPP_G, -WIPP_L, r) * cos(2.0 * iBew.x - 6.2832 * mix(STAND_G, STAND_L, r)) * smoothstep(0.0, 0.9, y);      // wie wippen() im Gangwerk, mit denselben Werten
  if (becken > 0.0) drehz(p, n, vec2(0.0, 0.95), (R.y * 2.0 + last * 2.4) * becken);
  float dr = R.w * (schulter - 0.6 * becken); p.z -= dr * p.x; p.x += dr * p.z;
  if (kopf > 0.0) dreh(p, n, vec2(1.5, 0.0), -R.z * 0.8 * kopf);
  float atem = sin(uUhr * 1.6 + iBew.x * 2.3 + gArm * 7.0) * (1.0 - 0.6 * geh); p.z += p.z * 0.03 * atem * smoothstep(1.02, 1.22, y) * smoothstep(1.5, 1.34, y) * (1.0 - arm); p.y += 0.003 * atem * smoothstep(1.15, 1.4, y) * (1.0 - kopf);
}`.replace('ROCKZEILE', `${ZEILE.mensch.bein}.0`).replace('LAUF_AB', GANG.mensch.lauf[0].toFixed(3)).replace('LAUF_VOLL', GANG.mensch.lauf[1].toFixed(3)).replace('WIPP_G', GANG.mensch.wipp[0].toFixed(4)).replace('WIPP_L', GANG.mensch.wipp[1].toFixed(4)).replace('STAND_G', GANG.mensch.stand[0].toFixed(3)).replace('STAND_L', GANG.mensch.stand[1].toFixed(3))
  .replace('WEITE_A', `((1.0 - exp(-a / ${GANG.mensch.bogen.toFixed(3)})) / ${(1 - Math.exp(-1 / GANG.mensch.bogen)).toFixed(5)})`);

// aG1 = (Hüfte y, z, Gewicht Schenkel, Kennung), aG2 = (Knie y, z, Gewicht Unterschenkel, Fuß · 100 + Zehen)
export const GANGTEIL = /* glsl */`
#ifndef MENSCH
uniform highp sampler2D uGang;
#endif
uniform vec4 uKnochen[${ZEILEN.length * 2}]; uniform vec4 uLiege[${ZEILEN.length}];
vec4 gangwert(float zeile, float versatz){ return textureLod(uGang, vec2((iBew.x + versatz) * ${(1 / TAU).toFixed(9)}, (zeile * ${STUFEN}.0 + 0.5 + clamp(iBew.y, 0.0, 1.0) * ${STUFEN - 1}.0) / ${HOEHE}.0), 0.0); }
void schreite(inout vec3 p, inout vec3 n){
  float zeile = floor(aG1.w * 0.1 + 0.0005) - 1.0, versatz = aG1.w - 10.0 * (zeile + 1.0), arm = 0.0, bein = 0.0; int z = int(zeile) * 2; vec4 k0 = uKnochen[z], k1 = uKnochen[z + 1]; int rz = aG1.z > 0.0 ? int(k1.y) : int(zeile);
  vec4 R = gangwert(float(rz), 0.0), r0 = uKnochen[rz * 2], r1 = uKnochen[rz * 2 + 1];
  #ifdef MENSCH
    form(p, n); R.y *= gHuefte; R.w *= gDreh;
  #endif
  if (aG1.z > 0.0) {
    vec4 w = gangwert(zeile, versatz); float fuss = floor(aG2.w + 0.0005) * 0.01, zehen = (aG2.w - floor(aG2.w + 0.0005)) / 0.98; bein = aG1.z; arm = k1.z * aG1.z;
    #ifdef MENSCH
      pose(p, n, w, versatz, arm);
    #else
      w = mix(w, uLiege[int(zeile)], iPose.y);
    #endif
    if (zehen > 0.0) dreh(p, n, k0.zw, w.w * zehen);
    if (fuss > 0.0) dreh(p, n, k0.xy, w.z * fuss);
    if (aG2.z > 0.0) dreh(p, n, aG2.xy, w.y * aG2.z);
    dreh(p, n, aG1.xy, w.x * aG1.z);
  }
  #ifdef MENSCH
    rumpfbeuge(p, n, bein, arm);
  #else
    if (iPose.x != 0.0) { vec4 L = uLiege[rz]; dreh(p, n, vec2(L.z, r0.z), L.y * iPose.x * smoothstep(r0.z, r0.w, position.z)); }
  #endif
  // Rumpf: nickt um die Hüfte, verlagert sein Gewicht auf das Standbein, der Kopf bleibt ruhig
  float frei = max(1.0 - bein, arm), hals = smoothstep(r0.z, r0.w, position.z);
  dreh(p, n, r0.xy, R.z * frei * (1.0 - 1.25 * hals));
  p.y += R.x * (1.0 - 0.7 * hals * frei); p.x += R.y * smoothstep(0.0, 0.75 * r0.x, position.y) * (1.0 - 0.6 * hals);
  #ifdef SAURIER
    float sw = smoothstep(-r1.x, -r1.y, -position.z), ruhe = 1.0 - clamp(iBew.y * 3.0, 0.0, 1.0);
    p.x += (R.w * sin(iBew.x + position.z * 2.6 / (r1.x - r1.y) - 0.6) + ruhe * 0.28 * R_RUHE * sin(uUhr * 0.8 + iBew.x * 3.0 + position.z * 1.6 / (r1.x - r1.y))) * sw * sw;
    p.x -= R.y * 0.5 * hals; p.x += ruhe * hals * 0.3 * R_RUHE * sin(uUhr * 0.43 + iBew.x * 5.0);
  #elif defined(MENSCH)
    leib(p, n, R, bein, arm);
  #else
    float dr = R.w * smoothstep(r0.x, r0.x + 0.35, position.y) * smoothstep(1.62, 1.5, position.y); p.z -= dr * p.x; p.x += dr * p.z;
  #endif
}`.replaceAll('R_RUHE', '(r1.x - r1.y) * 0.12');
