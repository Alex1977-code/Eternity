// Wirkungen der Taten, die die Prüfung P4 bemängelt hat: Manna, Übernahme laufender Schauspiele, ein Impaktwinter, Nebensonnen, Fruchtbarkeit, Beenden.
import test from 'node:test';
import assert from 'node:assert/strict';
import { registerHooks } from 'node:module';
import { Simulation, EREIGNISSE } from '../public/sim/simulation.js';
import { loeseAus, beende } from '../public/sim/ereignisse.js';

// Drei Welten: Eine allein ist mal satt, mal voll, dann sagt der Vergleich mit und ohne Gott wenig
const WELTEN = [2, 1, 3].map((saat) => { const s = new Simulation(saat); while (s.hoechstes < 8 && s.takt < 25000) s.schritt(); return s.sichern(); });
const frisch = (k = 0, welt = 0) => { const s = Simulation.laden(WELTEN[welt]); s.effekte = []; s.phaen.ab = 1e9; if (s.goettlich) s.goettlich.ab = 1e9; s.zuf.klein = s.zuf.gross = s.zuf.fahrtAb = 1e9; s.zufaelle = []; s.fahrten = []; s.z.s = (s.z.s + k * 7919) >>> 0; return s; };
const gross = (s) => s.voelker.reduce((a, b) => (b.pop > a.pop ? b : a)), laufe = (s, n) => { for (let i = 0; i < n; i++) s.schritt(); return s; };

test('Manna macht ein hungerndes Volk satt und rettet Leben', (t) => {
  const erg = { ohne: [0, 0, 0], mit: [0, 0, 0] }; for (let k = 0; k < 6; k++) for (const was of ['ohne', 'mit']) {
    const s = frisch(k, k % 3), v = gross(s), L = () => s.wesen.filter((w) => w.volk === v.id && !w.tot && w.koennen); v.nahrung = 0; v.ernte = 0.1; for (const w of L()) w.e = 0.14 + (w.id % 10) * 0.012; const alt = s.stirb.bind(s); s.stirb = (w, g) => { if (w.volk === v.id && g === 'hunger') erg[was][0]++; return alt(w, g); };
    if (was === 'mit') s.ereignis('manna', v.x, v.z); laufe(s, 50); const satt = L().reduce((a, w) => a + w.e, 0) / L().length; erg[was][1] += satt / 6; laufe(s, 100); erg[was][2] += v.nahrung / 6;
  } t.diagnostic(`Hungertote ohne ${erg.ohne[0]}, mit ${erg.mit[0]}; satt nach 50 Takten ${erg.ohne[1].toFixed(2)} und ${erg.mit[1].toFixed(2)}`); assert.ok(erg.mit[0] < Math.max(1, erg.ohne[0] * 0.5), JSON.stringify(erg)); assert.ok(erg.mit[1] > erg.ohne[1] + 0.15, JSON.stringify(erg));
});

test('Läuft ein Schauspiel schon von selbst, macht Gott es zu seiner Tat', () => {
  for (const id of ['bluete', 'herbstlaub', 'gluehwuermchen', 'nebel', 'meeresleuchten', 'nordlicht', 'schnee', 'sandsturm']) {
    const s = frisch(); loeseAus(s, id, 0, 0, true); laufe(s, 160); const e0 = s.effekte.find((e) => e.typ === id), z = s.zaehler.segen + s.zaehler.zorn, n = s.chronik.length, rest = e0.rest; for (const w of s.wesen) w.re = null; const e = s.ereignis(id);
    assert.equal(e, e0, id); assert.equal(s.effekte.filter((q) => q.typ === id).length, 1, id); assert.ok(!e.natur, `${id} bleibt Natur`); assert.equal(s.zaehler.segen + s.zaehler.zorn, z + 1, `${id} zählt nicht`); assert.ok(s.chronik.length > n || s.chronik.at(-1).text, id); if (id !== 'sandsturm') assert.ok(e.rest > rest, `${id} wird nicht länger`); const rufen = s.wesen.filter((w) => w.volk >= 0 && w.re?.text).length; assert.ok(rufen > 5, `${id}: nur ${rufen} reagieren`);
  }
  { const s = frisch(), v = gross(s); loeseAus(s, 'bluete', 0, 0, true); laufe(s, 60); v.liebe = 0; s.ereignis('bluete'); assert.ok(v.liebe > 1); } { const s = frisch(); s.unwetter('duerre', 0, 0); laufe(s, 50); const z = s.zaehler.zorn; s.ereignis('duerre'); assert.equal(s.zaehler.zorn, z + 1); assert.ok(!s.effekte[0].wetter); }
});

test('Staub in der Luft gibt es nur einmal, auch nach zwei Einschlägen und aus alten Ständen', () => {
  const s = frisch(); for (let i = 0; i < 2; i++) s.effekte.push({ typ: 'impaktwinter', x: 0, z: 0, r: 0, rest: 800, dauer: 800 }); laufe(s, 200); assert.equal(s.effekte.filter((e) => e.typ === 'impaktwinter').length, 1); const a = s.wuchs; const q = frisch(); q.effekte.push({ typ: 'impaktwinter', x: 0, z: 0, r: 0, rest: 800, dauer: 800 }); laufe(q, 200); assert.ok(Math.abs(a - q.wuchs) < 0.02, `${a} gegen ${q.wuchs}`);
  const m = frisch(); m.ereignis('meteor', 70, 60); laufe(m, 100); m.ereignis('meteor', -70, -60); laufe(m, 100); assert.equal(m.effekte.filter((e) => e.typ === 'impaktwinter').length, 1);
});

test('Nebensonnen beenden eine Dürre vor ihrer Zeit', () => {
  const ende = (mit) => { const s = frisch(); s.ereignis('duerre'); laufe(s, 40); if (mit) s.ereignis('halo'); let n = 40; while (s.effekte.some((e) => e.typ === 'duerre') && n < 900) { s.schritt(); n++; } return n; }; const a = ende(true), b = ende(false); assert.ok(a < b - 120, `${a} statt ${b}`);
});

test('Fruchtbarkeit: deutlich mehr Kinder', (t) => {
  const n = [0, 0]; for (let k = 0; k < 6; k++) for (const i of [0, 1]) { const s = frisch(k, k % 3), a = s.zaehler.kinder || 0; if (i) s.ereignis('fruchtbarkeit'); laufe(s, 420); n[i] += (s.zaehler.kinder || 0) - a; } t.diagnostic(`Kinder in 420 Takten: ${n[0]} ohne, ${n[1]} mit`); assert.ok(n[1] > n[0] * 1.3, n.join(' '));
});

test('Gott beendet, was läuft, ohne Sprung und ohne neues Unglück', () => {
  for (const id of ['regen', 'duerre', 'eiszeit', 'hurrikan', 'hagel', 'heuschrecken', 'finsternis', 'froschplage', 'hitzewelle', 'nebel', 'sandsturm', 'flut']) { const s = frisch(); s.ereignis(id); laufe(s, 60); const n = s.effekte.length; assert.ok(beende(s, id), id); assert.ok(s.effekte.length <= n); const m0 = s.welt.meer; s.schritt(); assert.ok(Math.abs(s.welt.meer - m0) < 0.25, `${id}: Das Meer springt`); laufe(s, 130); assert.ok(!s.effekte.some((e) => e.typ === id), `${id} läuft weiter`); assert.equal(beende(s, id), false); }
  const s = frisch(); s.phaen.decke = 1; beende(s, 'schnee'); laufe(s, 260); assert.ok(s.phaen.decke < 0.1, 'Der Schnee bleibt liegen');
});

test('Das ganze Bild blitzt höchstens dreimal je Sekunde, egal wie viele Blitze fallen', async () => {
  const DREI = new URL('../public/vendor/three.module.js', import.meta.url).href; registerHooks({ resolve: (s, k, w) => (s === 'three' ? { url: DREI, shortCircuit: true } : w(s, k)) }); globalThis.matchMedia ||= () => ({ matches: false, addEventListener() {} });
  const { Effekte } = await import('../public/welt/effekte.js'), quelle = Effekte.prototype.bild.toString(), zeile = quelle.slice(quelle.indexOf('this.blitzLicht = Math.max('), quelle.indexOf('this.beben = Math.max(0, this.beben - dt')); assert.ok(zeile.includes('blitzSicht'));
  const U = { uBlitzL: { value: 0 } }, o = { blitzLicht: 0, blitzSicht: 0, blitzQuelle: {} }, schritt = new Function('U', 'dt', zeile), hell = []; for (let i = 0; i < 600; i++) { if (i % 4 === 0) o.blitzLicht = 1; schritt.call(o, U, 1 / 60); hell.push(o.blitzSicht); }      // 15 Blitze je Sekunde
  let best = 0; for (let a = 0; a + 60 <= hell.length; a++) { let n = 0, lo = hell[a], auf = false; for (let i = a; i < a + 60; i++) { if (!auf) { lo = Math.min(lo, hell[i]); if (hell[i] - lo > 0.15) { auf = true; n++; } } else if (hell[i] < hell[i - 1] - 1e-6) { auf = false; lo = hell[i]; } } best = Math.max(best, n); } assert.ok(best <= 3, `${best} Blitze je Sekunde`);
});

test('Regenbogen, Sternschnuppen und Finsternis holen den Blick', () => { for (const k of ['regenbogen', 'sternschnuppen', 'finsternis']) assert.equal(EREIGNISSE[k].schau, true, k); });

test('Leben säen aus dem All meldet sich mit einem eigenen Satz, und Texte passen zu Zeit und Ort', () => {
  for (const id of Object.keys(EREIGNISSE).filter((k) => EREIGNISSE[k].ziel)) { const s = frisch(); s.erde.regionen[3] ||= { ew: 4, glaube: 0.4, stimmung: 0.5, reich: 0, ernte: 1, hunger: 0, seuche: 0, druck: 0 }; const n = s.chronik.length; assert.ok(s.ereignis(id, 0, 0, 3), `${id} tut aus der Ferne nichts`); assert.ok(s.chronik.length > n || s.chronik.length >= 60, id); if (id === 'leben') assert.match(s.chronik.at(-1).text, /schwimmt etwas Kleines/); }
  const s = frisch(); s.ereignis('sonnensturm'); laufe(s, 20); assert.ok(!s.wesen.some((w) => /Strom/.test(w.re?.text || '')), 'In der Antike fragt jemand nach dem Strom');
});

test('Ein Meteorit kann überall einschlagen: im offenen Meer, auf leerem Land, auf dem Eis, und die Welle eines nahen Einschlags rollt zur Insel', async () => {
  const { fernerEinschlag, REGIONEN } = await import('../public/sim/weltreiche.js');
  const dir = (b, l) => { const p = b * Math.PI / 180, q = l * Math.PI / 180; return [Math.cos(p) * Math.cos(q), Math.cos(p) * Math.sin(q), Math.sin(p)]; };
  const s = frisch(); s.effekte = [];
  const pazifik = fernerEinschlag(s, dir(0, -150)); assert.ok(pazifik.meer && /in den Pazifik/.test(pazifik.text) && !pazifik.welle, pazifik.text);
  assert.equal(s.effekte.filter((e) => e.typ === 'impaktwinter').length, 1, 'Staub zieht um die Erde');
  const nah = fernerEinschlag(s, dir(27, -30)); assert.ok(nah.welle && nah.welle.x > 80 && Math.abs(nah.welle.z) < 15, `Der Einschlag liegt im Osten der Insel, die Welle muss von Osten kommen: ${JSON.stringify(nah.welle)}`);
  assert.ok(/Insel/.test(nah.text));
  assert.match(fernerEinschlag(s, dir(-80, 0)).text, /Antarktis/); assert.match(fernerEinschlag(s, dir(80, 100)).text, /ins Nordpolarmeer/);
  const leer = REGIONEN.findIndex((r, i) => !s.erde.regionen[i]); if (leer >= 0) assert.match(fernerEinschlag(s, REGIONEN[leer].dir, leer).text, /lebt niemand/);
  const bew = REGIONEN.findIndex((r, i) => s.erde.regionen[i]?.ew > 1);
  if (bew >= 0) { const vor = s.erde.regionen[bew].ew, d = REGIONEN[bew].dir, nebenan = [d[0] + 0.05, d[1] + 0.05, d[2]], l = Math.hypot(...nebenan); const f = fernerEinschlag(s, nebenan.map((x) => x / l)); assert.ok(s.erde.regionen[bew].ew < vor && f.tote > 0, 'Ein Einschlag gleich neben einem bewohnten Land trifft es'); }
  assert.equal(s.effekte.filter((e) => e.typ === 'impaktwinter').length, 1, 'Mehrere Einschläge türmen keine Winter übereinander');
});
