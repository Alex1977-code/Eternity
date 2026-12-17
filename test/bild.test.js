// Was die Grafikprüfung gefunden hat und sich ohne Browser nachstellen lässt.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { registerHooks } from 'node:module';

const DREI = new URL('../public/vendor/three.module.js', import.meta.url).href;
registerHooks({ resolve: (s, k, weiter) => (s === 'three' ? { url: DREI, shortCircuit: true } : weiter(s, k)) });
globalThis.matchMedia ||= () => ({ matches: false, addEventListener() {} }); globalThis.innerHeight ||= 900; globalThis.innerWidth ||= 1400;
const THREE = await import('three');
const { Schatten } = await import('../public/welt/bildwerk.js');

// Zeichner zum Mitschreiben: Welche Textur stand beim letzten Zeichnen im Mischer?
const schreiber = () => { const l = []; return { l, setRenderTarget() {}, getRenderTarget: () => null, render: (netz) => l.push(netz.material) }; };
const bild = (tiefe = true) => ({ texture: new THREE.Texture(), depthTexture: tiefe ? new THREE.DepthTexture(4, 4) : null });

test('Ohne Umgebungsverschattung bleibt das Bild hell: Der Mischer nimmt nie eine leere Verschattung', () => {
  const kam = new THREE.PerspectiveCamera(); for (const [teil, stark, tiefe, gilt] of [[0, 1, true, false], [0.5, 1, true, true], [1, 0, true, false], [1, 1, false, false]]) {
    const s = new Schatten(kam, teil); s.setSize(64, 64); s.u.uStark.value = stark; const r = schreiber(), lies = bild(tiefe); if (s.enabled) s.render(r, {}, lies);
    const misch = r.l.at(-1); if (teil === 0 || !stark) assert.equal(s.enabled, false, 'ohne Verschattung läuft der Durchgang gar nicht erst');
    if (misch) assert.ok(gilt ? misch.uniforms.uDa.value === 1 && misch.uniforms.tAo.value === s.ziel.texture : misch.uniforms.uDa.value === 0, `teil ${teil}, stark ${stark}, Tiefe ${tiefe}`);
  }
});

test('Länder enden nicht an einer Kante: Das Gelände läuft ohne Stufe in die Erdkugel aus, der Fluss fließt weiter', async () => {
  const { gelaende, umlandNetz, umlandFormen, flussmitte, pegel, WEITE } = await import('../public/welt/umland.js'), { Welt } = await import('../public/sim/welt.js'), { LANDSCHAFT } = await import('../public/sim/ort.js'), { kruemmung } = await import('../public/welt/gemeinsam.js');
  for (const i of [0, 4, 5, 12, 19, 22]) {
    const land = LANDSCHAFT[i], w = new Welt(1000 + i * 977, land); let sprung = 0, aussen = 0;
    for (let a = 0; a < 6.28; a += 0.05) { const c = Math.cos(a), s = Math.sin(a); let alt = null; for (let r = 60; r < WEITE; r += 0.5) { const h = gelaende(w, c * r, s * r); if (alt !== null && r > 76) sprung = Math.max(sprung, Math.abs(h - alt)); alt = h; } aussen = Math.max(aussen, Math.abs(gelaende(w, c * (WEITE - 1), s * (WEITE - 1)) - 0.5) * (land.wasser === 'fluss' && Math.abs(s) < 0.4 ? 0 : 1)); }
    assert.ok(sprung < 1.3, `Land ${i}: Stufe ${sprung}`); assert.ok(aussen < 0.02, `Land ${i}: außen nicht flach (${aussen})`);
    if (land.wasser === 'fluss') for (const x of [-300, -120, -90, -80, 80, 90, 120, 300]) assert.ok(gelaende(w, x, flussmitte(x, w.saat)) < -1, `Land ${i}: Fluss versiegt bei x ${x}`);
    const { p, idx } = umlandNetz(96), wald = new Float32Array(p.length / 3); umlandFormen(w, p, wald, 96); assert.ok(p.every(Number.isFinite) && wald.every((v) => v >= 0 && v <= 1) && Math.max(...idx) < wald.length);
    for (let k = 0; k <= 96; k++) assert.ok(Math.abs(p[k * 3 + 1] - kruemmung(p[k * 3], p[k * 3 + 2]) - gelaende(w, p[k * 3], p[k * 3 + 2])) < 0.07, 'innere Reihe schließt an');
  }
  // Erwärmung hebt das Meer, aber keinen Wasserspiegel im Binnenland; eine Flut schon
  const w = { land: LANDSCHAFT[0], meer: 1.0 }; assert.ok(pegel({ welt: w, erwaermung: 1 / 1.7 }) < 0.45); w.meer = 3.6; assert.ok(pegel({ welt: w, erwaermung: 0 }) === 3.6); assert.equal(pegel({ welt: { meer: 0.8 }, erwaermung: 0.5 }), 0.8);
});

test('Feuerschein: Lichter landen in der Karte, und jeder Stoff behält sein eigenes Programm', async () => {
  const { schein, mitSchein, SCHEIN } = await import('../public/welt/schein.js'); schein.leer(); schein.licht(3, 2, -4, 5, 2, 'flamme'); schein.licht(0, 0, 0, 1, 0, 'flamme'); schein.licht(1, 1, 1, 2, 1, 'laterne'); assert.equal(schein.n, 2); assert.deepEqual([...schein.ort.slice(0, 4)], [3, 2, -4, 5]); assert.equal(schein.art[3], 1);
  const a = new THREE.MeshStandardMaterial(), b = new THREE.MeshStandardMaterial(); a.onBeforeCompile = (s) => { s.x = 1; }; b.onBeforeCompile = (s) => { s.y = 2; }; mitSchein(a); mitSchein(b); assert.notEqual(a.customProgramCacheKey(), b.customProgramCacheKey());
  const s = { uniforms: {}, fragmentShader: 'void main() {\n#include <opaque_fragment>\n}' }; a.onBeforeCompile(s); assert.equal(s.x, 1); assert.ok(s.fragmentShader.includes('scheinlicht(') && s.uniforms.uSchein && SCHEIN.length);
  const bauten = readFileSync(new URL('../public/welt/figuren.js', import.meta.url), 'utf8'); assert.ok(!/CircleGeometry/.test(bauten), 'keine ebene Lichtscheibe mehr, die in den Hang taucht');
});

test('Freie Sicht: Was zwischen Auge und Blickpunkt steht, weicht. Was man ansieht, bleibt', async () => {
  const { verdeckt } = await import('../public/welt/stapel.js'); const f = (px, pz, H = 3, folgt = false, nah = true) => { const dx = 0, dz = 12, dy = -5; return verdeckt(px, pz, -6, 1, H, dx, dy, dz, dx * dx + dz * dz, folgt, nah); };      // Auge 6 m über dem Boden, Ziel 12 m voraus
  assert.equal(f(0, 7, 4), 1, 'Haus im Weg'); assert.equal(f(0, 12, 4), 0, 'angesehenes Haus bleibt'); assert.equal(f(4, 7, 4), 0, 'daneben'); assert.equal(f(0, 7, 1), 0, 'zu niedrig'); assert.equal(f(0, 16, 4), 0, 'dahinter'); assert.equal(f(0, 0.5, 7), 1, 'Auge im Haus'); assert.equal(f(0, 7, 4, false, false), 0, 'aus der Ferne bleibt alles stehen');
});

test('Karren und Kutschen tragen keine Person, die es nicht gibt, und warten auf echte Hände', async () => {
  const { FAHRZEUGE } = await import('../public/welt/stadt.js'), quelle = readFileSync(new URL('../public/welt/stadt.js', import.meta.url), 'utf8'); assert.ok(!/\bmensch\(/.test(quelle)); for (const n of ['handkarren', 'schlitten', 'ochsenkarren']) assert.ok(FAHRZEUGE.find((f) => f.name === n).zieht > 0.4, n);
});

test('Wer im Haus ist, wird nicht weitergezeichnet', () => { const q = readFileSync(new URL('../public/welt/figuren.js', import.meta.url), 'utf8'); assert.match(q, /if \(M\.innen\) \{ M\.netz = null;/); });

test('Kleine Tiere wenden statt herumzufahren, große Sprünge im Zeitraffer bleiben erlaubt', async () => {
  const { gehe } = await import('../public/welt/gang.js'), B = { gang: 'schwimm', schritt: 1.25 }, neu = () => ({ ph: 0, g: 0, r: 0, x: 0, z: 0, v: 0, w: 0, lang: 0, tritt: 0 }); const st = neu(); let x = 0, hoechst = 0; for (let i = 0; i < 60; i++) { x += i < 20 ? 0.05 : -0.05; const vor = st.r; gehe(st, x, 0.001 * i, 0, null, B, 1, 1, 0.3, 1 / 30); hoechst = Math.max(hoechst, Math.abs(Math.atan2(Math.sin(st.r - vor), Math.cos(st.r - vor))) * 30); }
  assert.ok(hoechst > 2 && hoechst < 7.5, `Drehung ${hoechst} rad/s`); assert.ok(Math.abs(Math.cos(st.r) + 1) < 0.05, 'am Ende schaut es in Laufrichtung');
});

test('Feldfrüchte haben genug Halme und bleiben im Budget, nah wie fern', async () => {
  const { DETAIL, fuege } = await import('../public/welt/formen.js'), F = await import('../public/welt/feldfrucht.js'); for (const [k, fern, lo, hi] of [[1, false, 1400, 7000], [0.5, false, 700, 5200], [0.45, true, 100, 700]]) { Object.assign(DETAIL, { k, fern }); for (const n of ['weizen', 'kohl', 'mais', 'lavendel', 'reis']) { const g = fuege(F[n]()), d = g.index.count / 3; assert.ok(d > lo * (n === 'reis' && !fern ? 0.6 : 1) && d < hi, `${n} ${k}: ${d}`); assert.ok(g.attributes.position.array.every(Number.isFinite)); } } Object.assign(DETAIL, { k: 1, fern: false });
});

test('Porträtfassung: feiner als die nahe, gleiche Farbzonen, keine ungültigen Zahlen', async () => {
  const M = await import('../public/welt/menschen.js'); for (const t of ['gewand', 'hemd', 'pulli']) { const p = M.tracht(t, 'P'), n = M.tracht(t, 0), a = p.index.count / 3, b = n.index.count / 3; assert.ok(a > b * 1.15 && a < 34000, `${t}: ${a} zu ${b}`); for (const k in p.attributes) assert.ok(p.attributes[k].array.every(Number.isFinite), `${t} ${k}`); }
});

test('Verschattung und Bildpuffer sind bei krummen Auflösungen gleich groß, sonst läuft ein Strich durch die Bildmitte', async () => {
  const { Schatten } = await import('../public/welt/bildwerk.js'), THREE = await import('three');
  for (const [b, h] of [[1921.15, 1080.648], [2401.15, 1350.648], [1599.6, 900.9], [2560, 964]]) { const s = new Schatten(new THREE.PerspectiveCamera(), 1); s.setSize(b, h); assert.deepEqual([s.ziel.width, s.ziel.height], [Math.floor(b), Math.floor(h)]); assert.equal(s.u.uPx.value.y, 1 / Math.floor(h)); }
});
