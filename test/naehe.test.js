// Klang von Nahem: Musik beim Heranzoomen, hörbare Bewohner, Zeilen des Chors sprechen aus
import test from 'node:test'; import assert from 'node:assert/strict';
import { weise, WEISEN, SCHLAG, Naehemusik, Sprecher, NAHE } from '../public/ui/naehe.js'; import { Chor } from '../public/ui/chor.js'; import { Ton } from '../public/ui/ton.js';
globalThis.OfflineAudioContext ||= class {}; globalThis.localStorage ||= { getItem: () => null, setItem() {} };
const param = () => ({ value: 0, ziele: [], setTargetAtTime(x) { this.value = x; this.ziele.push(x); }, cancelScheduledValues() {}, setValueAtTime(x) { this.value = x; } }), knoten = (z = {}) => ({ gain: param(), connect(x) { return x; }, disconnect() {}, start() {}, stop() { this.aus = true; }, ...z });
const ktx = () => ({ state: 'running', currentTime: 0, quellen: [], createGain: () => knoten(), createBufferSource() { const q = knoten(); this.quellen.push(q); return q; } });
const volk = { id: 1, stufe: 3, stimmung: 0.6 }, lage = (z) => ({ laeuft: true, tempo: 1, fern: false, dist: 20, volk, unheil: 0, handy: false, ...z });
const warte = () => new Promise((r) => setTimeout(r, 0));

test('Weisen: acht Takte, lange Töne gehören zum Akkord, Lage nie schrill, Schluss auf dem Grundton', () => {
  for (const modus of ['dur', 'dorisch', 'moll']) for (const wurzel of [48, 50, 52, 53, 55, 57]) for (let variante = 0; variante < WEISEN.length; variante++) {
    const s = weise({ variante, modus, wurzel }), mel = s.noten.filter((n) => n.rolle === 'melodie'), akk = s.noten.filter((n) => n.rolle === 'akkord'); assert.equal(akk.length, 8);
    for (const n of mel) { assert.ok(n.m >= 57 && n.m <= 83, `${modus} ${wurzel} ${variante}: Ton ${n.m}`); if (n.dauer > 2 * SCHLAG) assert.ok(akk[n.bar].ton.some((m) => (m - n.m) % 12 === 0), `Ton ${n.m} passt nicht in Takt ${n.bar}`); }
    assert.equal((mel.at(-1).m - wurzel) % 12, 0); assert.ok(s.ende > 25 && s.ende < 33);
  }
});
test('Musik beim Heranzoomen: setzt nah ein, schweigt fern, bei der Andacht, bei Unheil und wenn sie aus ist', async () => {
  const c = ktx(), ton = { an: true, laut: 1, c, aus: {} }, chor = { plan: null }; let n = 0; const m = new Naehemusik(ton, chor, async () => { n++; return { duration: 33 }; });
  assert.equal(m.soll(lage()), 1); assert.equal(m.soll(lage({ dist: NAHE[1] + 1 })), 0); assert.equal(m.soll(lage({ fern: true })), 0); assert.ok(m.soll(lage({ unheil: 1 })) < 0.1); chor.plan = {}; assert.equal(m.soll(lage()), 0); chor.plan = null;
  m.bild(0.1, lage({ dist: 400 })); assert.equal(m.rechnet, null, 'rechnet schon von Weitem'); m.bild(0.1, lage()); await warte(); m.bild(0.1, lage()); assert.equal(c.quellen.length, 1, 'keine Musik'); assert.ok(m.bus.gain.value > 1);
  for (let i = 0; i < 90; i++) { m.bild(0.1, lage()); await warte(); } assert.equal(n, 1, 'rechnet auf Vorrat'); c.currentTime = 20; for (let i = 0; i < 90; i++) { m.bild(0.1, lage()); await warte(); } assert.equal(n, 2, 'nur die nächste Weise wird vorgerechnet'); assert.equal(c.quellen.length, 1, 'spielt doppelt');
  c.currentTime = 31; m.bild(0.1, lage()); assert.equal(c.quellen.length, 2, 'die nächste Weise schließt nicht an');
  for (let i = 0; i < 60; i++) m.bild(0.1, lage({ dist: 200 })); assert.equal(m.laeuft, null); assert.equal(m.bus.gain.value, 0); assert.ok(c.quellen[1].aus);
  m.bild(0.1, lage()); assert.ok(m.laeuft); m.schalte(false); assert.equal(m.laeuft, null); m.bild(0.1, lage()); assert.equal(m.laeuft, null);
});
const stimme = () => ({ speaking: false, pending: false, reihe: [], weg: 0, speak(u) { this.reihe.push(u); if (this.speaking) this.pending = true; this.speaking = true; if (!this.tonlos) u.onstart?.(); }, fertig() { const u = this.reihe.at(-1); this.speaking = this.pending = false; u.onend?.(); }, cancel() { this.weg++; this.speaking = this.pending = false; } });
globalThis.SpeechSynthesisUtterance ||= class { constructor(t) { this.text = t; } };
const V = [{ name: 'Hedda', lang: 'de-DE', localService: true }], blase = (id, text, x, z = {}) => ({ id, text, x, y: 300, rest: 2, klasse: 'rede da', ...z });
test('Bewohner sprechen, was in der Blase steht: einer nach dem anderen, jeder Satz einmal, Kinder und Männer verschieden', () => {
  const s = stimme(), ton = { an: true, laut: 0.8 }, chor = { sprachKI: s, stimmen: V, lokalStimmen: V, plan: null }, p = new Sprecher(ton, chor);
  const sim = { wesen: [{ id: 1, alter: 500, char: { frau: false } }, { id: 2, alter: 500, char: { frau: true } }, { id: 3, alter: 90, char: { frau: true } }], gespraeche: [{ a: 1, b: 2 }] };
  const blasen = { reden: [blase(1, 'Du schuldest mir drei Nüsse.', 620), blase(2, 'Zwei. Eine war hohl.', 500, { klasse: 'rede vorher da' })], denken: [blase(3, '„Hunger!“', 400)] }, o = { laeuft: true, tempo: 1, fern: false, dist: 15, sim, blasen, B: 1200, H: 600 };
  for (let i = 0; i < 20; i++) p.bild(0.1, o); assert.equal(s.reihe.length, 1); assert.equal(s.reihe[0].text, 'Du schuldest mir drei Nüsse.'); assert.ok(ton.rede > 0.9, 'die Umgebung tritt nicht zurück'); assert.equal(s.reihe[0].volume, 1);
  s.fertig(); for (let i = 0; i < 30; i++) p.bild(0.1, o); assert.equal(s.reihe.length, 2); assert.equal(s.reihe[1].text, 'Hunger!', 'verblasste Blase oder Wiederholung'); s.fertig(); for (let i = 0; i < 40; i++) p.bild(0.1, o); assert.equal(s.reihe.length, 2); assert.ok(ton.rede < 0.05);
  sim.wesen[1].betet = 1; blasen.denken.push(blase(2, 'Danke, dass es uns gibt!', 600, { klasse: 'da' }), blase(1, 'Hoffentlich merkt das keiner.', 600, { klasse: 'da' })); p.bild(3, o); p.bild(0.1, o); assert.equal(s.reihe.length, 3); assert.equal(s.reihe[2].text, 'Danke, dass es uns gibt!'); s.fertig(); for (let i = 0; i < 30; i++) p.bild(0.1, o); assert.equal(s.reihe.length, 3, 'stille Gedanken bleiben still');
  const k = sim.wesen.map((w) => Sprecher.klang(w).pitch); assert.ok(k[0] < k[1] && k[1] < k[2]);
  blasen.reden[0].text = 'Neuer Satz.'; for (const z of [{ dist: 60 }, { fern: true }, { tempo: 0 }, { tempo: 10 }]) { p.bild(3, { ...o, ...z }); assert.equal(s.reihe.length, 3); }
  p.bild(3, o); assert.equal(s.reihe.length, 4); p.bild(0.1, { ...o, dist: 90 }); assert.equal(s.weg, 1, 'spricht nach dem Wegzoomen weiter');
  const netz = new Sprecher(ton, { ...chor, lokalStimmen: [] }); assert.equal(netz.an, false, 'Netzstimme ohne Wahl'); netz.schalte(true); assert.equal(netz.an, true); netz.schalte(false); assert.equal(netz.an, false);
  const da = { ...chor }, frueher = new Sprecher(ton, da); frueher.schalte(true); assert.equal(frueher.an, true); da.lokalStimmen = []; assert.equal(frueher.an, false, 'die Wahl für die eigene Stimme gilt nicht für Netzstimmen');
});
test('Musik: Ist kurz niemand im Bild oder wechselt das Volk hin und her, wird nicht ständig neu gerechnet', async () => {
  for (const handy of [true, false]) {
    const c = ktx(), sim = {}; let n = 0; const m = new Naehemusik({ an: true, laut: 1, c, aus: {} }, { plan: null }, async () => { n++; return { duration: 33.8 }; }), zwei = { id: 2, stufe: 1, stimmung: 0.6 };
    for (let i = 0; i < 3000; i++) { c.currentTime = i * 0.1; m.bild(0.1, lage({ sim, handy, volk: [volk, null, zwei][Math.floor(i / 120) % 3] })); await null; await null; await null; }
    assert.ok(n <= 11, `${n} Berechnungen in fünf Minuten`); assert.ok(c.quellen.length >= 9, 'Lücken in der Musik');
  }
  const m = new Naehemusik({ an: true, c: null }, { plan: {}, dist: 200 }); assert.equal(m.soll(lage()), 1, 'eine ferne Andacht stört nicht'); m.chor.dist = 50; assert.equal(m.soll(lage()), 0);
});
test('Stumme oder hängende Sprachausgabe: nichts wird dauerhaft leiser, niemand bleibt ausgesperrt', () => {
  const echt = performance.now, sim = { wesen: [{ id: 1, alter: 500, char: { frau: false } }], gespraeche: [] }; let zeit = 1000; performance.now = () => zeit;
  try {
    const s = stimme(), ton = { an: true, laut: 0.8 }, blasen = { reden: [], denken: [] }, p = new Sprecher(ton, { sprachKI: s, stimmen: V, lokalStimmen: V, plan: null }), o = { laeuft: true, tempo: 1, fern: false, dist: 15, sim, blasen, B: 1200, H: 600 };
    s.tonlos = true; let hoch = 0; for (let i = 0; i < 600; i++) { zeit += 100; blasen.reden = [blase(1, `Satz ${i >> 5}`, 600)]; p.bild(0.1, o); hoch = Math.max(hoch, ton.rede); } assert.equal(hoch, 0, 'abgesenkt, obwohl niemand zu hören ist'); assert.ok(s.reihe.length <= 3, `${s.reihe.length} vergebliche Versuche`);
    const f = stimme(), q = new Sprecher(ton, { sprachKI: f, stimmen: V, lokalStimmen: V, plan: null }); f.speaking = true; for (let i = 0; i < 80; i++) { zeit += 100; q.bild(0.1, o); } assert.equal(f.weg, 1); assert.equal(f.reihe.length, 1, 'eine fremde Rede sperrt die Bewohner aus');
  } finally { performance.now = echt; }
});
test('Der Chor spricht seine Zeilen aus: Die nächste Zeile bricht die laufende nicht ab', () => {
  const s = stimme(), ch = new Chor({ an: true, laut: 1, uhr: {} }); ch.sprachKI = s; ch.stimmen = V; const z = (t) => ({ wer: 'chor', text: t, dauer: 1.5, tempo: 1 });
  s.speaking = true; ch.sprich(z('Erste Zeile für dich!'), 0, 1); assert.equal(s.weg, 1, 'fremde Rede bleibt'); ch.sprich(z('Zweite Zeile für dich!'), 1, 1); assert.equal(s.weg, 1, 'eigene Zeile abgebrochen'); assert.equal(s.reihe.length, 2); ch.sprich(z('Dritte Zeile!'), 2, 1); assert.equal(s.reihe.length, 2); for (const u of s.reihe) assert.ok(u.rate >= 0.95 && u.rate <= 1.4);
});
test('Das Gemurmel tritt zurück, wenn jemand spricht oder die Weise erklingt', () => {
  const t = new Ton(), g = {}; t.an = true; t.c = { currentTime: 0 }; t.lagen = new Proxy({}, { get: (_, k) => ({ g: { gain: { setTargetAtTime: (x) => { g[k] = x; } } } }) }); t.uhr = {}; const o = { hoehe: 8, kueste: 40, wald: 0.2, dorf: 1, leute: 1, stufe: 3, nass: 0, eis: 0, nacht: 0, lava: 0, beben: 0, brand: 0, dunkel: 0 };
  t.umgebung(0, o); const a = g.volk; t.rede = 1; t.umgebung(0, o); assert.ok(g.volk < a * 0.45); t.rede = 0; t.musik = 1; t.umgebung(0, o); assert.ok(g.volk < a * 0.7);
});
