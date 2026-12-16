// Bedienung und Handy, soweit es ohne Browser geht: Zwei-Finger-Geste, Auflösungsregler, Bildtakt, Wecken des Tons, freie Sicht, Nachrüstung für iOS 15.
import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import { readFileSync } from 'node:fs';
import { registerHooks } from 'node:module';

const DREI = new URL('../public/vendor/three.module.js', import.meta.url).href;
registerHooks({ resolve: (s, k, weiter) => (s === 'three' ? { url: DREI, shortCircuit: true } : weiter(s, k)) });
globalThis.matchMedia ||= () => ({ matches: false, addEventListener() {} }); globalThis.devicePixelRatio ||= 2; globalThis.document ||= { hidden: false, querySelector: () => null }; globalThis.addEventListener ||= () => {};
const { Regler } = await import('../public/welt/guete.js'), { Bildtakt } = await import('../public/ui/bildtakt.js'), { freieSicht, schritt } = await import('../public/ui/bedienung.js');
const THREE = await import('three'), { Blick } = await import('../public/welt/kamera.js');

// ---------- Zwei Finger ----------
function welt() {
  const hoerer = {}, f = { clientWidth: 390, clientHeight: 844, addEventListener: (a, fn) => { (hoerer[a] ||= []).push(fn); }, setPointerCapture() {} }, k = new THREE.PerspectiveCamera(62, 390 / 844, 1, 30000), b = new Blick(k, f, { h: () => 0 });
  const tu = (a, id, x, y) => { for (const fn of hoerer[a]) fn({ pointerId: id, pointerType: 'touch', clientX: x, clientY: y, button: 0, preventDefault() {} }); };
  const stelle = (dist, neigung) => { Object.assign(b, { dist, distZ: dist, neigung, neigungZ: neigung, winkel: 0, winkelZ: 0 }); b.fokus.set(0, 1, 0); for (let i = 0; i < 3; i++) b.bild(0.016, 0, new Map()); };
  const schirm = (p) => { const v = new THREE.Vector3(p.x, p.y, p.z).project(k); return [(v.x + 1) / 2 * 390, (1 - v.y) / 2 * 844]; };
  // Beide Finger in kleinen Schritten von a nach b, abwechselnd gemeldet wie vom Gerät. Rückgabe: wie weit die Bodenpunkte am Ende neben den Fingern liegen
  const finger = (a1, b1, a2, b2, n = 24) => { tu('pointerdown', 1, ...a1); tu('pointerdown', 2, ...b1); const A = b.treffer(...a1), B = b.treffer(...b1), m = (p, q, t) => [p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t]; for (let i = 1; i <= n; i++) { tu('pointermove', 1, ...m(a1, a2, i / n)); tu('pointermove', 2, ...m(b1, b2, i / n)); b.bild(0.016, 0, new Map()); } tu('pointerup', 1, ...a2); tu('pointerup', 2, ...b2); for (let i = 0; i < 60; i++) b.bild(0.016, 0, new Map()); const s = (P, q) => { const p = schirm(P); return Math.hypot(p[0] - q[0], p[1] - q[1]); }; return [s(A, a2), s(B, b2)]; };
  return { b, stelle, finger };
}
test('Zwei Finger: Die Welt dreht sich mit den Fingern, in beide Richtungen', () => {
  const { b, stelle, finger } = welt();
  stelle(60, 1.45); let d = finger([125, 422], [265, 422], [195, 352], [195, 492]); assert.ok(Math.max(...d) < 12, `90° im Uhrzeigersinn: ${d}`); assert.ok(Math.abs(b.winkelZ + Math.PI / 2) < 0.02);
  stelle(60, 1.45); d = finger([125, 422], [265, 422], [195, 492], [195, 352]); assert.ok(Math.max(...d) < 12, `90° dagegen: ${d}`);
  stelle(60, 0.8); d = finger([125, 422], [265, 422], [146, 373], [244, 471]); assert.ok(Math.max(...d) < 30, `45° schräg: ${d}`);
});
test('Zwei Finger: Beim Spreizen bleibt liegen, was zwischen den Fingern ist. Neigen nur, wenn beide gemeinsam gleiten', () => {
  const { b, stelle, finger } = welt();
  stelle(60, 0.9); let d = finger([250, 300], [310, 300], [220, 300], [340, 300]); assert.ok(Math.max(...d) < 25, `abseits der Mitte: ${d}`); assert.ok(Math.abs(b.distZ - 30) < 0.5); assert.ok(Math.abs(b.neigungZ - 0.9) < 1e-6);
  stelle(60, 0.9); d = finger([150, 520], [200, 440], [150, 520], [250, 360]); assert.ok(Math.max(...d) < 35, `Daumen ruht: ${d}`); assert.ok(Math.abs(b.neigungZ - 0.9) < 1e-6, 'Ein ruhender Daumen kippt den Blick nicht');
  stelle(60, 0.8); finger([145, 480], [245, 480], [145, 380], [245, 380]); assert.ok(b.neigungZ < 0.3, 'hoch: flacher'); assert.ok(Math.abs(b.distZ - 60) < 0.5 && Math.abs(b.winkelZ) < 0.01); assert.ok(Math.hypot(b.ort.x, b.ort.z) < 6, 'Neigen verschiebt die Welt nicht');
  stelle(9000, 1.2); finger([100, 422], [290, 422], [150, 422], [240, 422]); assert.ok(b.distZ > 12000 && Number.isFinite(b.fokus.x));
});

// ---------- Auflösung ----------
// Nachgestelltes Gerät: Grafikzeit wächst mit der Pixelzahl, das Bild erscheint erst mit dem nächsten Takt des Schirms
function laeuft(regler, sek, { hz = 60, gpu = 0, fest = 0, cpu = 0.006, kappe = 0 }) { const s = []; for (let t = 0; t < sek;) { const z = Math.max(cpu, fest + gpu * regler.px ** 2, kappe ? 1 / kappe : 0), dt = Math.ceil(z * hz - 1e-6) / hz; regler.miss(dt, cpu); t += dt; s.push([t, regler.px, dt]); } return s; }
const regler = (max = 2, start = 1.5) => new Regler(() => {}, { max, start });
test('Feste 30 Bilder im Stromsparmodus machen das Bild nicht unscharf', () => {
  const r = regler(), s = laeuft(r, 600, { kappe: 30 }), unscharf = s.reduce((a, [, px, dt]) => a + (px < 1.45 ? dt : 0), 0); assert.ok(unscharf < 15, `${unscharf.toFixed(1)} von 600 s unscharf`); assert.equal(r.px, 1.5);
  // Ist der Takt des Geräts schon ohne Last gemessen, gibt es nicht einmal einen Versuch
  const q = regler(); q.takt = 1 / 30; assert.ok(laeuft(q, 300, { kappe: 30 }).every(([, px]) => px === 1.5));
});
test('Braucht die Grafik wirklich zu lange, sinkt die Auflösung und bleibt ruhig', () => {
  const r = regler(), s = laeuft(r, 240, { gpu: 0.016 }); assert.ok(r.px < 1.05 && r.px >= 0.75, `px ${r.px}`); const spaet = s.filter(([t]) => t > 60), fps = spaet.length / 180; assert.ok(fps > 52, `${fps.toFixed(0)} Bilder/s`); let w = 0; for (let i = 1; i < spaet.length; i++) if (spaet[i][1] !== spaet[i - 1][1]) w++; assert.ok(w < 14, `${w} Wechsel in 3 Minuten`);
  const schnell = regler(); laeuft(schnell, 60, { gpu: 0.002 }); assert.equal(schnell.px, 2, 'Ein schnelles Gerät bekommt die volle Schärfe');
});
test('Bremst der Prozessor, bleibt das Bild scharf und die Entlastung springt an', () => { const r = regler(); laeuft(r, 60, { cpu: 0.05 }); assert.equal(r.px, 1.5); assert.ok(r.eng); laeuft(r, 10, { cpu: 0.005 }); assert.ok(!r.eng); });

// ---------- Bildtakt ----------
function bilder(hz, finger, s, sek = 4, regung = -1) { const t = new Bildtakt(finger); let n = 0, vor = 0, schritte = new Set(); for (let i = 0; i < hz * (sek + 2); i++) { const z = i * 1000 / hz; if (regung >= 0 && z >= regung) { t.regung(z); regung = Infinity; } if (t.darf(z, s) && z > 2000) { n++; if (vor) schritte.add(Math.round(z - vor)); vor = z; } } return { fps: n / sek, gleich: [...schritte] }; }
test('Gezeichnet wird nur, so oft es nötig ist, und immer gleichmäßig', () => {
  const spiel = {}; for (const [hz, soll] of [[60, 60], [120, 60], [90, 90], [30, 30]]) { const b = bilder(hz, true, spiel); assert.ok(Math.abs(b.fps - soll) < 2, `${hz} Hz: ${b.fps}`); assert.ok(Math.max(...b.gleich) - Math.min(...b.gleich) <= 1, `ungleich: ${b.gleich}`); }
  assert.ok(Math.abs(bilder(144, false, spiel).fps - 144) < 3, 'Am Rechner keine Grenze'); assert.ok(bilder(60, true, { pause: true }).fps <= 16); assert.ok(bilder(60, true, { menue: true }).fps <= 11); assert.ok(bilder(60, true, { titel: true }).fps <= 31); assert.ok(bilder(60, true, { pause: true, flug: true }).fps > 58, 'Ein Kameraflug bleibt flüssig');
  const t = new Bildtakt(true); for (let i = 0; i < 100; i++) t.darf(i * 16.7, { pause: true }); t.regung(1700); let n = 0; for (let i = 102; i < 162; i++) if (t.darf(i * 16.7, { pause: true })) n++; assert.ok(n > 57, 'Berühren weckt sofort die volle Bildrate');
});

// ---------- Ton ----------
// Safari: resume() wirkt nur innerhalb einer Berührung, und pointerdown zählt nicht
async function safari(fn) {
  const alt = globalThis.AudioContext, hoerer = {}; let darf = false, jetzt = 0; const echt = performance.now; class K { constructor() { K.da = this; this.state = darf ? 'running' : 'suspended'; this.lauf = true; this.n = 0; } get currentTime() { return this.t || 0; } async resume() { this.n++; if (!darf) throw new Error('nicht erlaubt'); this.state = 'running'; this.lauf = true; } async suspend() { this.state = 'suspended'; } createBuffer() { return {}; } createBufferSource() { return { connect() {}, start() {} }; } get destination() { return {}; } }
  globalThis.AudioContext = K; performance.now = () => jetzt; globalThis.localStorage ||= { getItem: () => null, setItem() {} };
  const tipp = async () => { for (const z of ['pointerdown', 'touchend', 'pointerup', 'click']) { darf = z !== 'pointerdown'; for (const f of hoerer[z] || []) f({ type: z }); darf = false; } await null; await null; await null; }, weiter = (ms) => { jetzt += ms; if (K.da?.state === 'running' && K.da.lauf) K.da.t = (K.da.t || 0) + ms / 1000; };
  try { const w = await import(`../public/ui/weck.js?${Math.random()}`); w.lausche({ addEventListener: (z, f) => { (hoerer[z] ||= []).push(f); } }); await fn({ K, tipp, weiter, w }); } finally { globalThis.AudioContext = alt; performance.now = echt; }
}
test('iPhone: Der Ton läuft nach „Welt fortsetzen“, nach einem Anruf und wenn seine Uhr stehen bleibt', async () => {
  await safari(async ({ K, tipp, weiter, w }) => {
    await tipp(); assert.equal(K.da.state, 'running', 'die erste Berührung auf der Startseite genügt'); weiter(4000); assert.equal(w.kontext(), K.da, 'der Ton des Spiels hängt am selben Kontext');
    K.da.state = 'interrupted'; await tipp(); assert.equal(K.da.state, 'running', 'nach der Unterbrechung genügt eine Berührung');
    weiter(2000); await tipp(); weiter(2000); await tipp(); const n = K.da.n; assert.equal(K.da.state, 'running'); K.da.lauf = false; weiter(2000); await tipp(); weiter(2000); K.da.resume = async () => { K.da.state = 'running'; K.da.lauf = true; K.da.n++; }; await tipp(); await new Promise((r) => setImmediate(r)); assert.ok(K.da.n > n && K.da.lauf, 'Meldet iOS „running“, obwohl die Uhr steht, wird neu gestartet');
  });
});

// ---------- Sicht und Tasten ----------
test('Freie Sicht: kein Turm davor, Kamera nie in der Wand', () => {
  const d = 12, n = 0.4, weit = d * Math.cos(n), bei = (w) => [-Math.sin(w) * weit, Math.cos(w) * weit], frei = (w, l) => l.every(([x, z, r]) => { const cx = -Math.sin(w), cz = Math.cos(w), t = x * cx + z * cz; return Math.hypot(x - cx * weit, z - cz * weit) > r && !(t > 0 && t < weit && Math.abs(x * cz - z * cx) < r); });
  assert.equal(freieSicht([], d, n, 0.7), 0.7); const turm = [[0, 6, 2.6, 14, 3]]; assert.ok(frei(freieSicht(turm, d, n, 0), turm)); const [x, z] = bei(0); assert.ok(frei(freieSicht([[x, z, 2, 9, 3]], d, n, 0), [[x, z, 2]]), 'nicht im Haus');
  const huette = [[0, 8, 1.2, 1.2, 3]]; assert.equal(freieSicht(huette, d, n, 0), 0, 'Über eine niedrige Hütte schaut man hinweg'); const ring = []; for (let i = 0; i < 9; i++) if (i !== 4) ring.push([Math.sin(i * 0.7) * 5, Math.cos(i * 0.7) * 5, 1.3, 12, 3]); assert.ok(frei(freieSicht(ring, d, n, 0), ring), 'Durch die einzige Lücke');
});
test('Pfeiltasten wandern in Listen und Rastern und bleiben am Rand stehen', () => { const k = Array(7); assert.equal(schritt(k, 2, 'ArrowDown', 2), 4); assert.equal(schritt(k, 1, 'ArrowUp', 2), 0); assert.equal(schritt(k, 6, 'ArrowRight'), 6); assert.equal(schritt(k, 3, 'Home'), 0); assert.equal(schritt(k, 3, 'End'), 6); assert.equal(schritt(k, 3, 'a'), null); });

// ---------- Nachrüstung ----------
test('alt.js ergänzt at, findLast und hasOwn, ohne Vorhandenes anzufassen', () => {
  const q = readFileSync(new URL('../public/alt.js', import.meta.url), 'utf8'), lauf = (vorher) => vm.runInNewContext(`${vorher};${q};[[1,2,3].at(-1), 'abc'.at(-2), new Uint8Array([4,5]).at(1), [1,2,3,4].findLast((x) => x % 2), [].findLast(() => true), [1,2].findLastIndex((x) => x === 9), Object.hasOwn({ a: 1 }, 'a'), Object.keys([1]).length].join()`);
  const soll = '3,b,5,3,,-1,true,1'; assert.equal(lauf('for (const K of [Array, String, Object.getPrototypeOf(Int8Array)]) delete K.prototype.at; delete Array.prototype.findLast; delete Array.prototype.findLastIndex; delete Object.hasOwn'), soll); assert.equal(lauf(''), soll);
});
test('Kein Knopf der Oberfläche wird zugleich von Chronikeinträgen gestaltet', () => { const css = readFileSync(new URL('../public/stil.css', import.meta.url), 'utf8'); assert.ok(!/\.handy \.volk\s*[,{]/.test(css), 'Mindesthöhe nur für button.volk, sonst überlappt die Chronik'); });
const { lage } = await import('../public/ui/chor.js'), { Blasen } = await import('../public/ui/blasen.js');
test('Andachtstext liegt über Tableiste, Blatt und Gespräch, ein Blatt an der Seite stört nicht', () => {
  const k = (left, top, right, bottom) => ({ left, top, right, bottom }), q = { left: 8, right: 382, height: 56 }, leiste = k(0, 788, 390, 844), rede = k(8, 730, 382, 782), knoepfe = k(0, 678, 390, 726);
  assert.equal(lage(q, [leiste, rede, knoepfe], 844, 110), 668); assert.equal(lage(q, [leiste, k(0, 392, 390, 789)], 844, 110), 382); assert.equal(lage(q, [leiste, k(0, 333, 390, 789)], 844, 110), 323, 'Steckbrief');
  const quer = { left: 8, right: 430, height: 56 }; assert.equal(lage(quer, [k(0, 345, 844, 390), k(8, 290, 430, 340), k(444, 0, 844, 345), k(400, 8, 840, 52)], 390, 110), 280); assert.equal(lage(quer, [k(0, 345, 844, 390), k(8, 20, 430, 340)], 390, 110), 335, 'Passt sie nirgends, bleibt sie wenigstens über der Leiste');
});
test('Sprechblasen weichen Tafeln aus oder verschwinden, statt sie zu überdecken', () => {
  const p = (b, x, y, R, B = 390) => Blasen.prototype._platz.call({ rand: { sperren: R }, B }, b, x, y), b = { h: 40, b: 180 }, zeit = [8, 8, 218, 109];
  assert.deepEqual(p(b, 200, 300, [zeit]), [200, 300]); const q = p(b, 120, 130, [zeit]); assert.ok(q && q[1] - 40 > 109, 'rückt unter die Zeittafel'); assert.equal(p(b, 120, 80, [zeit]), null); assert.deepEqual(p(b, 360, 60, [[8, 8, 196, 109]]), [296, 60], 'bleibt im Bild'); assert.equal(p(b, 200, 170, [zeit, [8, 121, 382, 260]]), null);
});
const { Vorwaermer } = await import('../public/ui/vorwaermen.js');
test('Vorwärmer: Ein Netz wird neu übersetzt, wenn es Farben bekommt oder sein Material sich ändert, sonst nicht', () => {
  const v = Object.assign(Object.create(Vorwaermer.prototype), { kennt: new WeakMap(), tiefen: new Map() }), m = new THREE.MeshStandardMaterial(), o = new THREE.InstancedMesh(new THREE.BufferGeometry(), m, 2); assert.ok(v.neu(o)); assert.ok(!v.neu(o)); o.setColorAt(0, new THREE.Color()); assert.ok(v.neu(o)); assert.ok(!v.neu(o)); m.needsUpdate = true; assert.ok(v.neu(o)); assert.ok(!v.neu(o));
  assert.equal(v.tiefe(o).side, THREE.BackSide); assert.equal(v.tiefe(o), v.tiefe(o)); o.customDepthMaterial = new THREE.MeshDepthMaterial(); m.side = THREE.DoubleSide; assert.equal(v.tiefe(o), o.customDepthMaterial); assert.equal(o.customDepthMaterial.side, THREE.DoubleSide, 'Seite wie im Schattendurchgang des Renderers');
});

const { sanftSchalter } = await import('../public/ui/bedienung.js');
test('Blitze und Wackeln dämpfen: folgt dem Gerät, bis man selbst wählt, und merkt sich die Wahl', () => {
  const ablage = new Map(), merke = { getItem: (k) => ablage.get(k) ?? null, setItem: (k, w) => ablage.set(k, w) }, neu = (matches) => { const h = {}, s = { an: false }, w = { matches, addEventListener: (a, f) => { w.ruf = f; } }; sanftSchalter(h, s, w, merke); return { h, s, w }; };
  const a = neu(true); assert.ok(a.s.an && a.h.checked); a.w.matches = false; a.s.an = false; a.w.ruf(); assert.ok(!a.s.an && !a.h.checked, 'folgt dem Gerät'); assert.equal(ablage.size, 0, 'Ohne eigene Wahl wird nichts gemerkt');
  a.h.checked = true; a.h.onchange(); assert.ok(a.s.an); a.s.an = false; a.w.ruf(); assert.ok(a.s.an && a.h.checked, 'die eigene Wahl gilt weiter, auch wenn das Gerät umstellt'); assert.ok(neu(false).s.an, 'und nach dem Neustart'); const b = neu(true); b.h.checked = false; b.h.onchange(); assert.ok(!neu(true).s.an);
  const c = { an: false }, h = {}; sanftSchalter(h, c, { matches: true }, { getItem() { throw new Error('gesperrt'); }, setItem() { throw new Error('gesperrt'); } }); h.checked = false; h.onchange(); assert.equal(c.an, false, 'ohne Speicher geht es trotzdem');
  assert.match(readFileSync(new URL('../public/index.html', import.meta.url), 'utf8'), /id="sanft"> Blitze und Wackeln dämpfen/);
});
const { netzAus, inSchritten, arbeite } = await import('../public/welt/koerper.js'), { MODELLE } = await import('../public/welt/saurier.js');
test('In Schritten gebaute Körper sind Zahl für Zahl dieselben, und kein Schritt dauert lange', () => {
  const wie = (a, b) => { for (const k in a.attributes) assert.deepEqual(a.attributes[k].array, b.attributes[k].array, k); assert.deepEqual(a.index.array, b.index.array); }, lauf = (g) => { let n = 0, q; do { q = g.next(); n++; } while (!q.done); return [q.value, n]; };
  const bau = () => { const a = netzAus([{ a: [0, 0, 0], b: [0, 0, 1], r: 0.3 }], 0.1), b = netzAus([{ a: [0, 1, 0], r: 0.4 }], 0.12); a.translate(1, 0, 0); a.userData.zweites = b; return a; }, [g, n] = lauf(inSchritten(bau)); wie(bau(), g); wie(bau().userData.zweites, g.userData.zweites); assert.ok(n > 20, `${n} Schritte`);
  const [f, m] = lauf(inSchritten(MODELLE.flug)); wie(MODELLE.flug(), f); assert.ok(m > 100); assert.throws(() => lauf(inSchritten(() => { netzAus([{ a: [0, 0, 0], r: 0.3 }], 0.1); throw new Error('echt'); })), /echt/); assert.ok(netzAus([{ a: [0, 0, 0], r: 0.3 }], 0.1).index.count > 0, 'Danach baut netzAus wieder am Stück');
  assert.ok(!arbeite(inSchritten(MODELLE.flug), 0).done, 'hört auf, wenn die Zeit um ist');
});
test('Erdkugel: knappe Fassung auf der Insel, LAND auf dem Festland, die volle nur bei seltenen Meereffekten und erst, wenn sie übersetzt ist', async () => {
  const { Erde } = await import('../public/welt/erde.js'), { U, MEER } = await import('../public/welt/gemeinsam.js'), { N } = await import('../public/welt/phaenomene.js'), F = ['insel', 'land', 'voll'], da = new Set(F), e = Object.assign(Object.create(Erde.prototype), { fassungen: F, kugel: { material: 'insel' }, eigen: { uSelten: { value: 1 } }, bereit: (m) => da.has(m) }), lauf = (s = 1) => { for (let t = 0; t < s; t += 0.05) e.waehleFassung(0.05); return e.kugel.material; };
  try { assert.equal(lauf(), 'insel'); U.uLandOrt.value = 1; assert.equal(lauf(), 'land'); U.uLandOrt.value = 0; assert.equal(lauf(), 'insel');
    N.uLeuchten.value = 0.02; assert.equal(lauf(0.1), 'voll'); assert.equal(e.eigen.uSelten.value, 1, 'Beginnt der Effekt erst, braucht er keine eigene Blende'); N.uLeuchten.value = 0; assert.equal(lauf(1), 'voll', 'nicht hin und her'); assert.equal(lauf(5), 'insel');
    da.delete('voll'); N.uStrudel.value.w = 1; assert.equal(lauf(), 'insel', 'Noch nicht übersetzt: Das Meer bleibt, wie es ist'); assert.equal(MEER.voll, false); da.add('voll'); e.waehleFassung(0.05); assert.equal(e.kugel.material, 'voll'); assert.ok(e.eigen.uSelten.value < 0.1, 'Kommt die Fassung zu spät, blendet der Effekt ein'); lauf(2); assert.equal(e.eigen.uSelten.value, 1);
  } finally { N.uStrudel.value.w = 0; N.uLeuchten.value = 0; U.uLandOrt.value = 0; MEER.voll = true; }
});
