// Prüft das Gangwerk: dieselbe Tafel, die der Shader liest, und dieselbe Schrittsteuerung wie im Bild.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { GANG, ZEILE, ZEILEN, KNOCHEN, SPALTEN, STUFEN, HOEHE, GANGTEIL, tafel, lies, bewegt, schrittweite, gehe, gelenke } from '../public/welt/gang.js';

const D = tafel(), TAU = Math.PI * 2, N = 240, laufbeine = Object.entries(GANG).flatMap(([art, T]) => Object.entries(T.beine).filter(([, B]) => B.A).map(([n, B]) => [art, n, B]));
const mittel = (l) => l.reduce((a, b) => a + b, 0) / l.length;
// Auflagepunkt der Sohle: Ballen oder Ferse, je nachdem was tiefer liegt
function sohle(art, n, B, ph, a) { const b = bewegt(D, art, n, 3, B.B, ph, a), f = B.F && bewegt(D, art, n, 3, B.F, ph, a); b[0] -= B.B[0]; b.push(0, B.B[1]); return f && f[0] - B.F[0] < b[0] ? [f[0] - B.F[0], f[1], 1, B.F[1]] : b; }

test('Füße heben beim Vorschwingen, stehen im Stand und rutschen nicht', () => {
  for (const [art, n, B] of laufbeine) for (const a of [0.2, 0.4, 0.6, 0.8, 1]) {
    const L = schrittweite(art, a), vor = [], stand = [], boden = []; let tief = 9;
    for (let i = 0; i < N; i++) {
      const ph = (i / N) * TAU, p = sohle(art, n, B, ph, a), q = bewegt(D, art, n, 3, B.B, ph + 0.01, a), ballen = bewegt(D, art, n, 3, B.B, ph, a);
      tief = Math.min(tief, p[0]); (q[1] > ballen[1] ? vor : stand).push(ballen[0] - B.B[0]);
      boden.push({ auf: p[0] < 0.003 * B.H[0], x: p[1] - p[3] + (L * i) / N });
    }
    assert.ok(mittel(vor) > mittel(stand) + 0.01 * B.H[0], `${art}/${n} bei ${a}: Fuß vorn ${mittel(vor)} gegen Stand ${mittel(stand)}`);
    assert.ok(tief > -0.06, `${art}/${n} bei ${a}: Sohle ${tief} unter dem Boden`);
    // Längster zusammenhängender Stand: So weit verschiebt sich der Auflagepunkt gegen den Boden
    let best = [], lauf = []; for (let i = 0; i < 2 * N; i++) { const b = boden[i % N]; if (b.auf) lauf.push(b.x + (i >= N ? L : 0)); else { if (lauf.length > best.length) best = lauf; lauf = []; } } if (lauf.length > best.length) best = lauf;
    const rutsch = Math.max(...best) - Math.min(...best); assert.ok(best.length > N * 0.2, `${art}/${n} bei ${a}: kaum Stand`); assert.ok(rutsch < 0.15 * L, `${art}/${n} bei ${a}: rutscht ${rutsch} auf ${L}`);
  }
});
// Vorn beim Säugetier klappt die Handwurzel (Glied 3), sonst das Knie (Glied 2) nach hinten ein
test('Gelenke beugen in die richtige Richtung und springen nicht', () => {
  for (const [art, n, B] of laufbeine) for (const a of [0.3, 0.7, 1]) {
    const z = ZEILE[art][n], W = Array.from({ length: N }, (_, i) => lies(D, z, (i / N) * TAU, a)), knie = W.map((w) => (B.knick > 0 ? w[1] : w[2])), vorn = W.map((w, i) => bewegt(D, art, n, 3, B.A, (i / N) * TAU, a)[0]), oben = vorn.indexOf(Math.max(...vorn));
    assert.ok(Math.max(...knie) > 0.1 && knie[oben] > 0.3 * Math.max(...knie), `${art}/${n}: Das Gelenk ist beim Vorschwingen nicht gebeugt`);
    assert.ok(W.every((w) => Math.abs(w[1]) < 2.3), `${art}/${n}: überbeugt`);
    for (let i = 0; i < N; i++) for (let c = 0; c < 3; c++) assert.ok(Math.abs(W[i][c] - W[(i + 1) % N][c]) < 0.3, `${art}/${n}: Sprung in Gelenk ${c}`);
  }
  for (const a of [0.4, 1]) { const arm = ZEILE.mensch.arm, l = []; for (let i = 0; i < N; i++) { const ph = (i / N) * TAU; l.push(lies(D, arm, ph, a)[0] * (bewegt(D, 'mensch', 'bein', 3, GANG.mensch.beine.bein.B, ph, a)[1] - 0.125)); } assert.ok(mittel(l) > 0, 'Arme schwingen nicht gegengleich'); }
});
test('Amphibien setzen die Beine über Kreuz', () => {
  let gleich = 0, kreuz = 0; for (let i = 0; i < N; i++) { const ph = (i / N) * TAU, v = lies(D, ZEILE.amphibie.vorn, ph, 1), h = lies(D, ZEILE.amphibie.hinten, ph, 1), g = lies(D, ZEILE.amphibie.hinten, ph + Math.PI, 1); gleich += v[0] * h[0]; kreuz += v[0] * g[0]; } assert.ok(kreuz > 0 && gleich < 0);
});
test('Der Shader liest genau diese Tafel', () => {
  assert.equal(D.length, SPALTEN * HOEHE * 4); assert.equal(KNOCHEN.length, ZEILEN.length * 8); assert.ok(D.every(Number.isFinite));
  assert.ok(GANGTEIL.includes(`zeile * ${STUFEN}.0 + 0.5 + clamp(iBew.y, 0.0, 1.0) * ${STUFEN - 1}.0) / ${HOEHE}.0`) && GANGTEIL.includes(`uKnochen[${ZEILEN.length * 2}]`));
  const reihe = ['k0.zw, w.w', 'k0.xy, w.z', 'aG2.xy, w.y', 'aG1.xy, w.x'].map((t) => GANGTEIL.indexOf(t)); assert.ok(reihe.every((x, i) => x > 0 && (!i || x > reihe[i - 1])), 'Zehen, Fuß, Unterschenkel, Schenkel: von außen nach innen');
  const w = readFileSync(new URL('../public/welt/wesen.js', import.meta.url), 'utf8'); assert.ok(w.includes('p.yz = vec2(p.y*c - p.z*s, p.y*s + p.z*c) + um'), 'gleicher Drehsinn wie hier gerechnet');
  assert.deepEqual(gelenke(['trex', 'hinten', 0, 3])[1], [1.85, 0.5, 1, 100]);
});

const neu = () => ({ ph: 1, g: 0, r: 0, x: 0, z: 0, v: 0, w: 0, lang: 0, tritt: 0 });
// Geschwindigkeit in Welteinheiten je Sekunde, Bildgröße: so schnell sind die Arten in der Simulation bei einfachem Tempo
const FAELLE = { trex: [2.7, 0.49], raptor: [4.3, 0.2], langhals: [0.95, 0.46], dreihorn: [1.7, 0.46], stachel: [0.95, 0.5], saeuger: [2.4, 0.6], mensch: [1.6, 0.5], amphibie: [1.6, 0.8], echse: [1.5, 0.5] };
test('Körperweg und Schrittweg stimmen überein', () => {
  for (const [art, [v, k]] of Object.entries(FAELLE)) for (const f of [0.35, 1, 1.3]) {
    const st = neu(); for (let i = 1; i <= 600; i++) gehe(st, (i / 60) * v * f, 0, 0, art, null, k, 1, 1, 1 / 60); const q = st.tritt / st.lang; assert.ok(q > 0.85 && q < 1.15, `${art} bei ${v * f}: ${q}`);
  }
});
test('Pause steht still, Zeitraffer flimmert nicht, Versetzen springt nicht, der Blick folgt dem Weg', () => {
  for (const [art, [v, k]] of Object.entries(FAELLE)) {
    const st = neu(); for (let i = 1; i <= 120; i++) gehe(st, 0, (i / 60) * v, 0, art, null, k, 1, 1, 1 / 60); assert.ok(Math.abs(st.r - Math.PI / 2) < 0.02, `${art} läuft seitwärts`);
    const ph = st.ph, g = st.g, r = st.r; gehe(st, 0, 2 * v, 0, art, null, k, 1, 1, 0); assert.deepEqual([st.ph, st.g, st.r], [ph, g, r]);
    gehe(st, 90, -90, 0, art, null, k, 1, 1, 1 / 60); assert.equal(st.ph, ph, 'Phasensprung beim Versetzen');
    for (let i = 1; i <= 120; i++) { const alt = st.ph; gehe(st, 90 + i * v / 2, -90, 0, art, null, k, 1.9, 1, 1 / 60); assert.ok((((st.ph - alt) % TAU) + TAU) % TAU <= (TAU * 6) / 60 + 1e-9, `${art} flimmert`); }
    for (let i = 0; i < 120; i++) gehe(st, st.x, -90, st.r, art, null, k, 1, 1, 1 / 60); assert.equal(st.g, 0, 'steht ruhig');
  }
});
