// Darstellung und Oberfläche der Einzelwesen, soweit es ohne Browser geht: Jede Beschäftigung hat eine Haltung, jedes Gerät ein Netz,
// kein Text fehlt, niemand sieht aus wie alle anderen, und die Sonne folgt der Uhr.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { registerHooks } from 'node:module';

const DREI = new URL('../public/vendor/three.module.js', import.meta.url).href;
registerHooks({ resolve: (s, k, weiter) => (s === 'three' ? { url: DREI, shortCircuit: true } : weiter(s, k)) });
globalThis.matchMedia ||= () => ({ matches: false, addEventListener() {} }); globalThis.innerHeight ||= 900; globalThis.innerWidth ||= 1400;
const THREE = await import('three');
const H = await import('../public/welt/haltung.js'), A = await import('../public/welt/aussehen.js'), M = await import('../public/welt/menschen.js'), Z = await import('../public/welt/zubehoer.js'), K = await import('../public/welt/koerper.js');
const { GANG, LIEGEN, LIEGE, ZEILEN, GANGTEIL, HALTUNGSTEIL } = await import('../public/welt/gang.js'), { WesenBild } = await import('../public/welt/wesen.js'), { Erde } = await import('../public/welt/erde.js'), { U } = await import('../public/welt/gemeinsam.js');
const T = await import('../public/sim/tagesablauf.js'), { REAKTION } = await import('../public/sim/wahrnehmung.js'), { BERUFE, FUEHRUNG } = await import('../public/sim/alltagstexte.js'), { INTERESSEN } = await import('../public/sim/wesensart.js'), Pe = await import('../public/sim/persoenlichkeit.js');
const { Simulation } = await import('../public/sim/simulation.js'), P = await import('../public/ui/person.js');

const stand = JSON.parse(readFileSync(new URL('./alt-v2.json', import.meta.url), 'utf8')), dorf = () => { const s = Simulation.laden(stand); for (const w of s.wesen) if (!w.ich) Pe.geburt(s, w); return s; };
const endlich = (g, wo) => { for (const k in g.attributes) for (const x of g.attributes[k].array) if (!Number.isFinite(x)) assert.fail(`${wo}: ungültige Zahl in ${k}`); const n = g.attributes.position.count; for (const i of g.index.array) assert.ok(i < n, `${wo}: Index`); return g.index.count / 3; };

test('Jede Beschäftigung, Antwort und Beziehung hat eine Haltung', () => {
  for (const k of Object.keys(T.HALTUNG)) assert.ok(H.POSE[H.AUS_TAG[k]], `Tagesablauf: ${k}`);
  for (const b of [...BERUFE, FUEHRUNG]) assert.ok(H.AUS_TAG[b[5]], `Beruf ${b[0]}: ${b[5]}`); for (const n of INTERESSEN) assert.ok(H.AUS_TAG[n[5]], `Interesse ${n[0]}: ${n[5]}`);
  for (const k of Object.keys(REAKTION)) assert.ok(H.POSE[H.AUS_ANTWORT[k]], `Antwort: ${k}`); for (const k of ['jubel', 'furcht', 'verneigen', 'staunen', 'flucht', 'herbei']) assert.ok(H.POSE[H.AUS_REAKTION[k]], k); for (const k of ['reden', 'gestikulieren', 'ruecken', 'hand', 'umarmen', 'sitzen']) assert.ok(H.POSE[H.AUS_PAAR[k]], k);
  for (const k in H.AUS_ZUFALL) assert.ok(H.POSE[H.AUS_ZUFALL[k]], `Zufall: ${k}`); { const t = ['../public/sim/zufaelle.js', '../public/sim/zufallsarten.js', '../public/welt/zufaelle.js'].map((f) => readFileSync(new URL(f, import.meta.url), 'utf8')).join('\n'); for (const m of t.matchAll(/pose: '([a-zäöüß]+)'/g)) if (m[1] !== 'stürzt' && m[1] !== 'hinkt') assert.ok(H.AUS_ZUFALL[m[1]], `Rolle ohne Haltung: ${m[1]}`); }
  const berufe = new Set([...BERUFE.map((b) => b[0]), FUEHRUNG[0]]), interessen = new Set(INTERESSEN.map((n) => n[0]));
  for (const k in H.AUS_BERUF) { assert.ok(berufe.has(k), `Beruf gibt es nicht: ${k}`); assert.ok(H.POSE[H.AUS_BERUF[k][0]], k); } for (const k in H.AUS_INTERESSE) { assert.ok(interessen.has(k), `Interesse gibt es nicht: ${k}`); assert.ok(H.POSE[H.AUS_INTERESSE[k][0]], k); }
  const g = new Set([...Object.values(H.POSE).flatMap((q) => q.g), ...Object.values(H.AUS_BERUF).flatMap((q) => q[1] || []), ...Object.values(H.AUS_INTERESSE).flatMap((q) => q[1] || [])]); for (const n of g) assert.ok(Z.GERAET[n], `Gerät fehlt: ${n}`);
});
test('Haltungen bleiben in natürlichen Grenzen, immer liegt etwas auf', () => {
  const p = new Float32Array(H.WERTE), W = H.W; for (const [name, q] of Object.entries(H.POSE)) for (let t = 0; t < 40; t += 0.13) {
    p.set(q.w); q.b?.(p, t, 0.37); assert.ok(p.every(Number.isFinite), name); for (const i of [W.AL, W.AR]) assert.ok(p[i] > -1 && p[i] < 3.9, `${name}: Arm ${p[i]}`); for (const i of [W.EL, W.ER]) assert.ok(p[i] > -0.6 && p[i] < 2.8, `${name}: Ellbogen ${p[i]}`);
    assert.ok(p[W.H] > -0.1 && p[W.H] < 2.4 && p[W.K] > -0.1 && p[W.K] < 2.4, `${name}: Beine`); assert.ok(Math.abs(p[W.KD]) < 1.6, `${name}: Kopf`); const h = H.hueftHoehe(p[W.H], p[W.K]); assert.ok(h >= 0.13 && h <= 0.97, `${name}: Hüfte ${h}`);
  }
  assert.ok(Math.abs(H.hueftHoehe(0, 0) - 0.95) < 1e-6); assert.ok(H.hueftHoehe(0, 1.62) < 0.52 && H.hueftHoehe(2.1, 1.18) === 0.13);
});
test('Alle Trachten, Frisuren, Hüte und Geräte bauen fehlerfrei, fern mit wenigen Dreiecken', () => {
  for (const t of M.TRACHTEN) { const n = [0, 1, 2].map((d) => endlich(M.tracht(t, d), t + d)); assert.ok(n[0] < 16000 && n[0] > 6000, `${t} nah ${n[0]}`); assert.ok(n[1] < 4200, `${t} mittel ${n[1]}`); assert.ok(n[2] < 800, `${t} fern ${n[2]}`); }
  for (const l of [Z.HAAR, Z.HUT]) for (const k in l) assert.ok(endlich(l[k](), k) < 4000, k); for (const k in Z.GERAET) assert.ok(endlich(Z.geraet(k), k) < 700, k); for (const k of ['saeuger', 'rind', 'schaf', 'amphibie', 'fisch']) { const a = endlich(K[k](), k), b = endlich(K[k](2.4), k); assert.ok(b < a * 0.3, `${k} fern ${b} von ${a}`); }
});
test('Niemand sieht aus wie alle anderen, und jeder bleibt sich gleich', () => {
  const s = dorf(), l = s.wesen.filter((w) => w.volk >= 0), bild = (w) => { const o = A.kleide(w, s.volk(w.volk)); return [o.tracht, o.haar, o.hut, o.bart, A.packe(o.oben), o.hose, o.haut].join(); }, b = new Set(l.map(bild)); assert.ok(b.size > l.length * 0.9, `${b.size} von ${l.length}`); for (const w of l.slice(0, 20)) assert.equal(bild(w), bild(w));
  for (const v of s.voelker) for (let stufe = 0; stufe < 8; stufe++) { const q = Object.assign(Object.create(v), { stufe, wissen: 5000 }), T2 = new Set(), F = new Set(); for (const w of l) { const o = A.kleide(w, q); assert.ok(M.TRACHTEN.includes(o.tracht), o.tracht); assert.ok(!o.haar || Z.HAAR[o.haar], o.haar); assert.ok(!o.bart || Z.HAAR[o.bart], o.bart); assert.ok(!o.hut || Z.HUT[o.hut], o.hut); for (const x of [...o.oben, ...o.hutf, ...o.haarf, o.hose, o.akz, o.haut, o.haarp, o.breit, o.tief, o.hoch, o.bauch, o.schulter, o.krumm]) assert.ok(Number.isFinite(x)); T2.add(o.tracht); F.add(A.packe(o.oben)); } if (stufe) assert.ok(T2.size > 2, `Stufe ${stufe}: ${[...T2]}`); assert.ok(F.size > 10, `Stufe ${stufe}: ${F.size} Farben`); }
  assert.ok(A.wuchs(10) < 0.6 && A.wuchs(400) === 1 && A.kindskopf(400) === 0);
});
test('Detailstufe: groß im Bild ist fein, und an der Grenze flimmert nichts', () => {
  const g = { nah: 74, mittel: 25 }; assert.equal(H.stufe(200, 2, g), 0); assert.equal(H.stufe(40, 0, g), 1); assert.equal(H.stufe(8, 0, g), 2); for (const x of [72, 74, 76, 24, 25, 26]) for (const alt of [0, 1, 2]) { const a = H.stufe(x, alt, g); assert.equal(H.stufe(x, a, g), a, `${x} von ${alt}`); }
});
test('Liegende Tiere falten die Beine unter den Leib, kein Fuß steckt im Boden', () => {
  const um = (p, m, w) => { const y = p[0] - m[0], z = p[1] - m[1], c = Math.cos(w), s = Math.sin(w); return [y * c - z * s + m[0], y * s + z * c + m[1]]; };
  ZEILEN.forEach(({ art, B }, z) => { const L = LIEGEN[art]; if (!L || !B) return; const w = LIEGE.subarray(z * 4, z * 4 + 4); for (const [n, p] of [['Ballen', B.B], ['Knöchel', B.A]]) { let q = n === 'Ballen' ? um(p, B.A, w[2]) : p; q = um(um(q, B.K, w[1]), B.H, w[0]); const h = q[0] - L.ab; assert.ok(h > -0.1 * B.H[0] && h < 0.3 * B.H[0], `${art} ${n}: ${h.toFixed(2)} über dem Boden`); } });
});
test('Der Shader kennt alle Werte der Haltung', () => { for (const n of ['iPose.x', 'iPose.w', 'iGlied.z', 'iGlied.w', 'iKleid.w', 'iBew.w']) assert.ok(HALTUNGSTEIL.includes(n), n); assert.ok(GANGTEIL.includes(`uLiege[${ZEILEN.length}]`) && LIEGE.every(Number.isFinite)); assert.ok(GANG.mensch.beine.bein.H[0] === 0.95); });

test('Gezeigt wird jeder lebende Mensch genau einmal, wer im Haus ist, bleibt unsichtbar', () => {
  const s = dorf(), b = new WesenBild(new THREE.Scene()), k = new THREE.PerspectiveCamera(42, 1.5, 0.5, 9000); k.position.set(0, 160, 120); k.lookAt(0, 0, 0); k.updateMatrixWorld(); let t = 0; const bild = (schritt) => { t += 1 / 30; if (schritt) s.schritt(); b.bild(s, schritt ? 0 : (t * 10) % 1, t, 200, null, k); };
  for (let i = 0; i < 90; i++) bild(i % 3 === 0); assert.equal(b.gezeigt, s.menschen); assert.equal(b.orte.size, s.wesen.length); assert.ok([...b.orte.values()].every((o) => Number.isFinite(o.x + o.y + o.z)));
  const innen = [...b.gang.values()].filter((q) => q.ort.innen).length; for (const w of s.wesen) if (w.volk >= 0 && w.drin) assert.ok(b.gang.get(w.id).ort.innen, 'Wer im Haus ist, wird nicht gezeichnet'); assert.ok(innen <= s.menschen);
  // Nah heran: feine Netze entstehen Schritt für Schritt, ohne Fehler
  const w = s.wesen.find((q) => q.volk >= 0 && !q.drin); k.position.set(w.x, s.welt.h(w.x, w.z) + 4, w.z + 7); k.lookAt(w.x, s.welt.h(w.x, w.z), w.z); k.updateMatrixWorld(); for (let i = 0; i < 400; i++) bild(i % 6 === 0); assert.ok(b.menschen.zahlen[0] > 0, `${b.menschen.zahlen}`);
});

test('Wer ruht und beiseite rückt, dreht sich nicht und steht nicht auf; nach einem Schwenk in der Pause steht niemand im anderen', () => {
  const s = dorf(), b = new WesenBild(new THREE.Scene()), k = new THREE.PerspectiveCamera(42, 1.5, 0.5, 9000), l = s.wesen.filter((q) => q.volk >= 0 && !q.drin).slice(0, 6), w = l[0]; let t = 0, uhr = 1; const auf = (o) => { k.position.set(o.x, s.welt.h(o.x, o.z) + 12, o.z + 14); k.lookAt(o.x, s.welt.h(o.x, o.z), o.z); k.updateMatrixWorld(); };
  l.forEach((o, i) => { o.x = o.px = w.x + i * 0.04; o.z = o.pz = w.z; o.r = i; o.tempo = 0; o.drin = null; }); s.wesen = l; auf(w); let a = 0; const bild = (dt) => { uhr += dt; if (dt) a = a ? 0 : 0.3; b.bild(s, a, uhr, 20, null, k); };      // dt = 0: angehalten
  const weit = () => { let d = 9; for (const p of l) for (const q of l) if (p !== q && !b.gang.get(p.id).mensch.tu.mit && !b.gang.get(q.id).mensch.tu.mit) d = Math.min(d, Math.hypot(b.gang.get(p.id).ort.x - b.gang.get(q.id).ort.x, b.gang.get(p.id).ort.z - b.gang.get(q.id).ort.z)); return d; };
  const geher = l[5]; geher.tempo = 1; geher.r = 0; let dreh = 0, g = 0; for (let i = 0; i < 150; i++) { geher.px = w.x - 2.2 + i * 0.03; geher.x = geher.px + 0.02; bild(1 / 30); if (i > 2) for (const o of l) { if (o === geher) continue; const st = b.gang.get(o.id), M = st.mensch; if (M.tu.mit || M.blick === M.blick) continue; t++; dreh = Math.max(dreh, Math.abs(Math.atan2(Math.sin(st.r - o.r), Math.cos(st.r - o.r)))); g = Math.max(g, st.g); } }
  assert.ok(t > 100, `${t} geprüft`); assert.ok(l.some((o) => Math.hypot(b.gang.get(o.id).mensch.ox, b.gang.get(o.id).mensch.oz) > 0.1), 'sie rücken auseinander'); assert.ok(dreh < 0.3, `dreht sich um ${dreh.toFixed(2)}`); assert.ok(g < 0.12, `geht ${g.toFixed(2)}`);
  const vor = weit(); assert.ok(vor > 0.15, `${vor}`); for (let i = 0; i < 3; i++) bild(0); auf({ x: w.x + 400, z: w.z + 400 }); for (let i = 0; i < 3; i++) bild(0); auf(w); for (let i = 0; i < 4; i++) bild(0); assert.ok(weit() > vor * 0.6, `nach dem Schwenk ${weit().toFixed(2)} statt ${vor.toFixed(2)}`);
});
test('Gesicht, Bart und Stimme passen zu Mann und Frau', async () => {
  const { kleide } = await import('../public/welt/aussehen.js'), { weiblich } = await import('../public/sim/persoenlichkeit.js'), { Sprecher } = await import('../public/ui/naehe.js'), s = dorf(); let m = 0, f = 0, bart = 0;
  for (const w of s.wesen) { if (w.volk < 0) continue; const q = Object.assign(Object.create(w), { alter: 500, linie: 0 }), v = s.voelker.find((x) => x.id === w.volk); for (const char of [null, { frau: true }, { frau: false }]) { q.char = char; const o = kleide(q, v, {}), frau = weiblich(q), p = Sprecher.klang(q).pitch; assert.equal(o.gesicht >= 4, !frau, `${w.id}: Gesicht`); assert.ok(!(frau && o.bart), `${w.id}: Bart`); assert.equal(p > 0.92, frau, `${w.id}: Stimme ${p}`); frau ? f++ : m++; if (o.bart) bart++; } }
  assert.ok(m > 20 && f > 20 && bart > 5, `${m} ${f} ${bart}`);
});
test('Der Schatten unter den Füßen liegt auf der Böschung, nicht im Hang darunter', () => { const t = readFileSync(new URL('../public/welt/wesen.js', import.meta.url), 'utf8'); assert.ok(/F\.anfang\(B, kamera \? this\.grund\(sim\.welt\) : null\)/.test(t)); });
test('Jedes Wesen hat einen vollständigen Steckbrief', () => {
  const alle = [[dorf(), 0]]; { const s = new Simulation(5); for (let i = 0; i < 300; i++) s.schritt(); for (const w of s.wesen) if (!w.ich) Pe.geburt(s, w); alle.push([s, 0]); }
  for (const [s] of alle) for (const w of s.wesen) {
    const b = P.portrait(s, w), name = P.artName(s, s, w), B = T.beschaeftigung(s, w), z = P.zeile(s, s, w), q = P.pole(b), texte = [b.name, b.text, name, B.was, B.text, P.alterText(w), b.speise, ...b.staerken, ...b.schwaechen, ...b.interessen, z.rechts, ...Pe.meinungen(s, w, 3).flatMap((m) => [m.titel, m.text])];
    for (const t of texte) if (t !== '' || t === undefined) assert.ok(typeof t === 'string' && !/undefined|null|NaN|\{|\[object/.test(t), `${b.name}: ${t}`); assert.ok(b.name && b.text && B.was && name, `${w.id}`); assert.ok(q.length >= (b.gruppe === 'zelle' || b.gruppe === 'kolonie' ? 3 : 6), `${b.gruppe}: ${q.length} Pole`); for (const [l, r, x] of q) assert.ok(l && r && x >= 0 && x <= 100);
    const l = P.leiste(T.tagesplan(s, w), w.volk >= 0); assert.equal(l[0].von, 0); assert.equal(l.at(-1).bis, 24); for (let i = 1; i < l.length; i++) assert.equal(l[i].von, l[i - 1].bis); for (const e of l) assert.ok(P.FARBEN[e.farbe] && e.name && P.spanne(e).includes('bis'), JSON.stringify(e)); assert.ok(!/undefined/.test(P.danach(l, 13.2)));
  }
  for (const [mensch, A2] of [[true, T.P], [false, T.T]]) for (const k in A2) assert.ok(P.FARBEN[P.farbeFuer(mensch, A2[k])], k);
});
test('Bewohnerliste: Filter und Suche finden die Richtigen', () => {
  const s = dorf(), n = (f, t = '') => P.bewohner(s, s, f, t, 1e4); assert.equal(n('alle').zahl, s.menschen); assert.equal(n('tiere').zahl, s.wesen.length - s.menschen); assert.ok(n('kinder').liste.every(({ w }) => w.alter < 130)); assert.ok(n('eulen').zahl < s.menschen); for (const f in P.FILTER) assert.ok(n(f).zahl <= s.wesen.length);
  const w = n('alle').liste[5]; assert.ok(n('alle', w.name.toUpperCase()).liste.some((q) => q.w === w.w)); assert.equal(n('alle', 'gibtesnicht').zahl, 0); assert.equal(P.bewohner(s, s, 'alle', '', 10).liste.length, 10);
});
test('Nirgends steht mehr, eine Figur stünde für viele', () => { for (const f of ['haupt.js', 'index.html', 'ui/steckbrief.js', 'ui/bewohner.js', 'welt/wesen.js']) { const t = readFileSync(new URL(`../public/${f}`, import.meta.url), 'utf8'); assert.ok(!/steht für rund|jede steht für|Figur steht für|JE_FIGUR|antikMenge/.test(t), f); } });

test('Die Sonne folgt der Uhr, steht in der Pause und flackert nicht im Zeitraffer', () => {
  const E = (h) => Object.assign(Object.create(Erde.prototype), { modus: 'lauf', lauf: T.stundenwinkel(h), wunsch: null, himmelU: { uSternDreh: { value: 0 } } }), dt = 1 / 60, K2 = Math.PI * 2, fehler = (e, h) => Math.abs(Math.atan2(Math.sin(e.lauf - T.stundenwinkel(h)), Math.cos(e.lauf - T.stundenwinkel(h))));
  for (const tempo of [1, 3]) { const e = E(8); let h = 8; for (let i = 0; i < 60 * 60; i++) { h = (h + dt * 10 * tempo / T.STUNDE) % 24; const a = e.lauf; e.sonne(dt, h, tempo); assert.ok(e.lauf >= a && e.lauf - a < 0.05); assert.ok(fehler(e, h) < 0.02, `${tempo}×: ${fehler(e, h)}`); } }
  { const e = E(8), a = e.lauf; for (let i = 0; i < 100; i++) e.sonne(dt, 8, 0); assert.equal(e.lauf, a, 'Pause'); }
  for (const tempo of [10, 30]) { const e = E(8); let h = 8; const a = e.lauf; for (let i = 0; i < 60 * 24; i++) { h = (h + dt * 10 * tempo / T.STUNDE) % 24; e.sonne(dt, h, tempo); } assert.ok(e.lauf - a <= K2 + 0.01, `${tempo}×: ${(e.lauf - a) / K2} Umläufe in 24 s`); for (let i = 0; i < 60 * 4; i++) { h = (h + dt * 10 / T.STUNDE) % 24; const v = e.lauf; e.sonne(dt, h, 1); assert.ok(e.lauf >= v); } assert.ok(fehler(e, h) < 0.05, 'holt danach auf'); }
  // Ein gerufenes Nordlicht bekommt seine Nacht, auch am Mittag. Danach stimmt die Sonne wieder. Was von selbst kommt, hält den Tag nicht auf
  { const e = E(12); let h = 12; e.wunsch = { fenster: [[1.95, 4.28]], zwang: true }; for (let i = 0; i < 60 * 20; i++) { h = (h + dt * 10 / T.STUNDE) % 24; e.sonne(dt, h, 1); if (i > 60 * 6) assert.ok(U.uSonne.value.y < -0.1, `Nacht bei ${i}`); } e.wunsch = null; for (let i = 0; i < 60 * 5; i++) { h = (h + dt * 10 / T.STUNDE) % 24; e.sonne(dt, h, 1); } assert.ok(fehler(e, h) < 0.05); }
  { const e = E(3); let h = 3; e.wunsch = { fenster: [[1.95, 4.28]], zwang: false }; for (let i = 0; i < 60 * 14; i++) { h = (h + dt * 10 / T.STUNDE) % 24; e.sonne(dt, h, 1); } assert.ok(fehler(e, h) < 0.05, 'der Morgen kommt trotzdem'); }
  { const e = E(0); e.modus = 'tag'; for (let i = 0; i < 600; i++) e.sonne(dt, 0, 1); assert.ok(U.uSonne.value.y > 0.5, 'Immer Tag'); }
});
