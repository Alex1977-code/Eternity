import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { Simulation, EREIGNISSE, ZEITALTER, gedanke, sichtbar, charaktere, rollenName, moeglichkeiten, entschliesse, ARTEN } from '../public/sim/simulation.js';
import { gesetz, erlasse } from '../public/sim/politik.js';
import { deute, lage } from '../public/sim/sprache.js';
import { liesEntschluss } from '../public/ui/sprachki.js';
import { lerne, denke, softmax, zufallsNetz, KULTUR, K_EIN, K_VERDECKT, INSTINKT } from '../public/sim/gehirn.js';
import { Zufall } from '../public/sim/zufall.js';
import { neuesWesen, lebe } from '../public/sim/leben.js';
import { artenTakt, artname } from '../public/sim/arten.js';
import { wirke } from '../public/sim/ereignisse.js';
import { altarFuer } from '../public/sim/siedlung.js';

const laufe = (sim, n) => { for (let i = 0; i < n; i++) sim.schritt(); return sim; };
const bis = (sim, zeitalter, max = 40000) => { while (sim.hoechstes < zeitalter && sim.takt < max) sim.schritt(); return sim; };
const gesund = (sim) => {
  for (const w of sim.wesen) {
    assert.ok(Number.isFinite(w.x) && Number.isFinite(w.z) && Number.isFinite(w.e), 'Wesen mit ungültigen Zahlen');
    assert.ok(Math.abs(w.x) <= 100 && Math.abs(w.z) <= 100, 'Wesen außerhalb der Welt');
    assert.ok(w.hirn.every(Number.isFinite) && w.kultur.every(Number.isFinite), 'Gehirn mit ungültigen Zahlen');
  }
  for (const v of sim.voelker) assert.ok([v.wissen, v.glaube, v.stimmung, v.nahrung].every(Number.isFinite), 'Volk mit ungültigen Zahlen');
};

// Ganze Weltläufe sind teuer. Jeder Startwert läuft deshalb nur einmal, unterwegs werden Stände abgelegt und Arten und Kriege beobachtet.
const ZIELE = { saeuger: (s) => s.hoechstes >= 4, antike: (s) => s.hoechstes >= 8, vollendet: (s) => s.vollendet, wach: (s) => s.geist?.wach };
const welten = new Map(), alle6 = [1, 2, 3, 4, 5, 6];
function welt(saat, ziel) {
  let c = welten.get(saat); if (!c) welten.set(saat, c = { sim: new Simulation(saat), stand: {}, wann: {}, lebend: [], aus9000: 0, stammbaum: new Set(), namen: new Set(), kriege: [], krieg: new Map() });
  const s = c.sim; while (!c.stand[ziel] && s.takt < 45000) { s.schritt(); beobachte(c, s); }
  return c;
}
function beobachte(c, s) {
  if (c.wann[s.hoechstes] === undefined) { c.wann[s.hoechstes] = s.takt; (c.voelker ||= {})[s.hoechstes] = s.voelker.length; }
  for (const z in ZIELE) if (!c.stand[z] && ZIELE[z](s)) { c.stand[z] = s.sichern(); c.wann[z] = s.takt; }
  if (s.takt % 10 === 0) {
    const da = new Set(); for (const v of s.voelker) for (const o of s.voelker) if (v.id < o.id && v.krieg[o.id]) { const k = `${v.id}-${o.id}`; da.add(k); if (!c.krieg.has(k)) c.krieg.set(k, s.takt); }
    for (const [k, von] of c.krieg) if (!da.has(k)) { c.kriege.push(s.takt - von); c.krieg.delete(k); }
  }
  if (s.takt % 100 === 0) {
    const m = new Map(s.arten.map((a) => [a.id, a])), namen = new Set();
    for (const a of s.arten) {
      if (a.mutter !== null && !(m.get(a.mutter)?.von <= a.von)) c.stammbaum.add(`Mutter von ${a.name} fehlt oder ist jünger`);
      if (!a.name || /undefined|NaN/.test(a.name)) c.namen.add(`Art ${a.id} ohne Namen`); if (namen.has(a.name)) c.namen.add(`${a.name} doppelt`); namen.add(a.name);
    }
    for (const w of s.wesen) if (w.volk >= 0 && !w.tot && !(m.get(w.sippe)?.bis === 0)) c.stammbaum.add(`Menschen leben, ihre Art ${w.sippe} fehlt oder gilt als ausgestorben`);
  }
  if (s.takt % 500 === 0 && s.takt >= 5000 && s.takt <= 9000) c.lebend.push(s.arten.filter((a) => !a.bis && a.n >= 5).length);
  if (s.takt === 9000) { c.aus9000 = s.arten.filter((a) => a.bis && !a.saurier).length; c.alle9000 = s.arten.filter((a) => a.bis).length; }
}
const schnitt = (l) => l.reduce((a, b) => a + b, 0) / l.length;

test('die Insel ist von Wasser umgeben und hat Land, Berg und Bucht', () => {
  for (const saat of [1, 7, 12345]) {
    const { welt } = new Simulation(saat);
    for (let i = -100; i <= 100; i++) for (const [x, z] of [[i, -100], [i, 100], [-100, i], [100, i]]) assert.ok(welt.h(x, z) < -5);
    const land = welt.hoehe.filter((h) => h > 0).length / welt.hoehe.length;
    assert.ok(land > 0.12 && land < 0.45, `Landanteil ${land}`);
    assert.ok(Math.max(...welt.hoehe) > 12);
  }
});

test('gleiche Saat ergibt dieselbe Geschichte', () => {
  const a = laufe(new Simulation(5), 800), b = laufe(new Simulation(5), 800);
  assert.equal(a.sichern(), b.sichern());
});

test('Evolution verbessert die Gehirne: entwickelte Einzeller finden mehr Nahrung als zufällige', () => {
  const ernte = (hirnVon) => {
    const s = new Simulation(99); s.wesen.length = 0;
    let summe = 0;
    for (let i = 0; i < 60; i++) {
      s.saeZelle(12, 56, 16);
      const w = s.wesen.at(-1); w.gene.set([0.03, 0.5, 0, 0, 0.1, 0.1, 0.05, 0.2, 0.5]); w.hirn = hirnVon(i, s.z); w.maxAlter = 1e9;
    }
    // gleicher Körper, gleiche Welt, keine Fortpflanzung: nur das Gehirn unterscheidet sich
    for (let t = 0; t < 500; t++) { s.platzWild = 0; if (t % 4 === 0) s.welt.wachse(1, 4); s.ordne(); for (const w of s.wesen) if (!w.tot) lebe(s, w); s.wesen = s.wesen.filter((w) => !w.tot); }
    for (const w of s.wesen) summe += w.e;
    return summe;
  };
  const alt = laufe(new Simulation(1), 4000).wesen;
  const zufall = [1, 2, 3].map((k) => { const z = new Zufall(k); return ernte(() => zufallsNetz(INSTINKT, z, 0.8)); }).reduce((a, b) => a + b) / 3;
  const entwickelt = ernte((i) => alt[(i * 4) % alt.length].hirn);
  assert.ok(entwickelt > zufall * 1.15, `entwickelt ${entwickelt.toFixed(1)}, zufällig ${zufall.toFixed(1)}`);
});

test('das Kultur-Netz lernt durch Belohnung', () => {
  const z = new Zufall(3), w = zufallsNetz(KULTUR, z, 0.35), ein = new Float32Array(K_EIN).fill(0.3), v = new Float32Array(K_VERDECKT), aus = new Float32Array(6), p = new Float32Array(6);
  softmax(denke(w, ein, v, aus), p);
  const vorher = p[2];
  for (let i = 0; i < 400; i++) {
    softmax(denke(w, ein, v, aus), p);
    let u = z.zahl(), a = 0; while (a < 5 && (u -= p[a]) > 0) a++;
    lerne(w, ein, v, p, a, a === 2 ? 0.7 : -0.2, 0.12);
  }
  softmax(denke(w, ein, v, aus), p);
  assert.ok(p[2] > 0.8 && p[2] > vorher, `vorher ${vorher}, nachher ${p[2]}`);
});

test('vom Einzeller zur Hochzivilisation, ohne dass Gott eingreift', { timeout: 300000 }, () => {
  for (const saat of [1, 2, 3, 4, 5, 6]) {
    const { sim } = welt(saat, 'vollendet');
    assert.ok(sim.vollendet, `Saat ${saat} bleibt bei ${ZEITALTER[sim.zeitalter]} stehen`);
    gesund(sim);
  }
});

test('jedes Ereignis läuft in jeder Epoche durch und lässt Überlebende', () => {
  for (const stufe of [0, 8]) {
    const stand = bis(new Simulation(2), stufe).sichern();
    for (const typ of Object.keys(EREIGNISSE)) {
      const sim = Simulation.laden(stand), v = sim.voelker[0];
      sim.ereignis(typ, v ? v.x : 12, v ? v.z : 56);
      laufe(sim, 1000);
      gesund(sim);
      assert.ok(sim.wesen.length > 0, `${typ} löscht alles aus`);
      assert.ok(!sim.effekte.some((e) => e.typ === typ), `${typ} endet nie`);
      assert.ok(sim.welt.meer < 1.8, `${typ}: Meer bleibt bei ${sim.welt.meer}`);
    }
  }
});

test('Ereignisse haben die versprochene Wirkung', () => {
  const stand = bis(new Simulation(2), 8).sichern(), leute = (s) => s.wesen.filter((w) => w.volk >= 0).length;      // gezählt werden Menschen: Wildtiere vermehren sich nach dem Einschlag sofort wieder
  const nach = (typ, n) => { const s = Simulation.laden(stand), v = s.voelker.reduce((a, b) => (a.pop > b.pop ? a : b)); const vor = { wissen: v.wissen, haeuser: v.haeuser.length, n: leute(s), h: s.welt.h(v.x, v.z) }; if (typ) s.ereignis(typ, v.x, v.z); laufe(s, n); return { s, v, vor }; };
  const funke = nach('funke', 1); assert.ok(funke.v.wissen > funke.vor.wissen + 14);
  const met = nach('meteor', 110); assert.ok(leute(met.s) < met.vor.n * 0.8, `der Einschlag ist zu schwach: ${met.vor.n} -> ${leute(met.s)}`); assert.ok(met.v.haeuser.length < met.vor.haeuser * 0.5); assert.ok(met.s.welt.krater.at(-1).r >= 12);
  const summe = (s) => s.welt.nahrung.reduce((a, b) => a + b, 0);
  assert.ok(summe(nach('duerre', 300).s) < summe(nach(null, 300).s) * 0.9);
  assert.ok(summe(nach('regen', 250).s) > summe(nach(null, 250).s) * 1.03);
  assert.ok(nach('seuche', 5).s.wesen.filter((w) => w.krank).length > 5);
  const kranke = nach('seuche', 5).s; kranke.ereignis('heilung'); assert.equal(kranke.wesen.filter((w) => w.krank).length, 0);
});

test('Tsunami, Erdrutsch und Klimawandel', () => {
  const stand = bis(new Simulation(2), 8).sichern();
  let s = Simulation.laden(stand), n = s.wesen.length;
  s.ereignis('tsunami', 0, 70); laufe(s, 131);
  assert.ok((s.zaehler.ursachen.tsunami || 0) > 0, 'der Tsunami trifft niemanden');
  assert.ok(s.wesen.some((w) => w.volk >= 0), 'Menschen im Hochland überleben');

  s = Simulation.laden(stand);
  const vor = Float32Array.from(s.welt.hoehe);
  assert.ok(s.ereignis('erdrutsch', -13, -5)); laufe(s, 50);
  const ab = s.welt.hoehe.filter((h, i) => h < vor[i] - 0.5).length, auf = s.welt.hoehe.filter((h, i) => h > vor[i] + 0.5).length;
  assert.ok(ab > 5 && auf > 5, `abgetragen ${ab}, aufgeschüttet ${auf}`);
  const geladen = Simulation.laden(s.sichern());
  assert.ok(geladen.welt.hoehe.every((h, i) => Math.abs(h - s.welt.hoehe[i]) < 1e-3), 'Erdrutsch übersteht das Speichern nicht');
  assert.equal(Simulation.laden(stand).ereignis('erdrutsch', 0, 95), null, 'im Meer gibt es keinen Erdrutsch');

  s = Simulation.laden(stand); s.ereignis('klimawandel'); laufe(s, 900);
  assert.ok(s.erwaermung > 0.4 && s.welt.meer > 0.6, `Erwärmung ${s.erwaermung}, Meer ${s.welt.meer}`);
  const warm = s.erwaermung; s.ereignis('eiszeit'); laufe(s, 700);
  assert.ok(s.erwaermung < warm * 0.3, 'die Eiszeit kühlt das Klima');
});

test('Menschen hören auf Gott, und zwar umso mehr, je mehr sie glauben', () => {
  const stand = bis(new Simulation(2), 8).sichern();
  const anteil = (glaube, wort) => {
    const s = Simulation.laden(stand);
    const setze = () => { for (const v of s.voelker) v.glaube = glaube; for (const w of s.wesen) if (w.volk >= 0) w.glaube = glaube; };
    for (const v of s.voelker) v.taten = [0, 0, 0, 0, 0, 0];
    if (wort) s.sprich(wort);
    setze();
    laufe(s, 250);
    const t = s.voelker.reduce((a, v) => a.map((x, i) => x + v.taten[i]), [0, 0, 0, 0, 0, 0]);
    return t[2] / t.reduce((a, b) => a + b, 0);
  };
  const ohne = anteil(0.9, null), glaeubig = anteil(0.9, 'Forscht und lernt!'), zweifelnd = anteil(0.05, 'Forscht und lernt!');
  assert.ok(glaeubig > ohne * 1.3, `${ohne} -> ${glaeubig}`);
  assert.ok(glaeubig > zweifelnd, `gläubig ${glaeubig}, zweifelnd ${zweifelnd}`);
});

test('Worte lenken auch die Evolution: "Geht an Land" bringt mehr Land-Gene', () => {
  const land = (wort) => { let s = 0; for (const saat of [1, 2, 3]) { const sim = laufe(new Simulation(saat), 2500); for (let i = 0; i < 6; i++) { if (wort) sim.sprich(wort); laufe(sim, 300); } s += sim.wesen.reduce((a, w) => a + w.gene[2], 0) / sim.wesen.length; } return s / 3; };
  const a = land(null), b = land('Geht an Land!');
  assert.ok(b > a + 0.05, `ohne ${a}, mit ${b}`);
});

test('Berufe entstehen von selbst: Menschen tun häufiger, was sie gut können', () => {
  let eigen = 0, fremd = 0, n = 0, meister = 0;
  for (const saat of [2, 3, 5]) {
    const sim = bis(new Simulation(saat), 9);
    for (let i = 0; i < 300; i++) {
      sim.schritt();
      for (const w of sim.wesen) {
        if (w.volk < 0 || w.alter < 300 || !w.p || w.gezaehlt) continue;
        w.gezaehlt = true;
        const rang = [0, 1, 2, 3, 4, 5].sort((a, b) => w.koennen[b] - w.koennen[a]);
        eigen += w.p[rang[0]]; fremd += (w.p[rang[3]] + w.p[rang[4]] + w.p[rang[5]]) / 3; n++;
        if (w.koennen[rang[0]] > 0.4 && w.koennen[rang[0]] > 2 * w.koennen[rang[2]]) meister++;
      }
    }
  }
  assert.ok(n > 100, `nur ${n} Menschen`);
  assert.ok(eigen > fremd * 2, `stärkstes Können ${(eigen / n).toFixed(2)}, schwache ${(fremd / n).toFixed(2)}`);
  assert.ok(meister / n > 0.1, `nur ${meister} von ${n} sind spezialisiert`);
});

test('Menschen fliehen vor Gefahr, wilde Tiere mit Gehirn auch', () => {
  const sim = bis(new Simulation(2), 8), v = sim.voelker.reduce((a, b) => (a.pop > b.pop ? a : b));
  const nah = sim.wesen.filter((w) => w.volk === v.id && Math.hypot(w.x - v.x, w.z - v.z) < 8), vor = new Map(nah.map((w) => [w.id, Math.hypot(w.x - v.x, w.z - v.z)]));
  sim.ereignis('meteor', v.x, v.z); laufe(sim, 25);
  const weiter = nah.filter((w) => !w.tot && Math.hypot(w.x - v.x, w.z - v.z) > vor.get(w.id) + 1.5).length;
  assert.ok(nah.length > 4 && weiter / nah.length > 0.7, `${weiter} von ${nah.length} fliehen`);
  assert.ok(nah.every((w) => w.angst > 0.1));
});

test('Menschen reagieren sofort und verschieden auf Gottes Taten', () => {
  const stand = bis(new Simulation(2), 8).sichern();
  const nach = (tu, n = 12) => { const s = Simulation.laden(stand), v = s.voelker.reduce((a, b) => (a.pop > b.pop ? a : b)); s.effekte = []; for (const w of s.wesen) w.re = null; const b0 = v.gottesbild || 0; tu(s, v); laufe(s, n); return { s, v, arten: s.wesen.filter((w) => w.volk === v.id && w.re).map((w) => w.re.art), b0 }; };
  const blitz = nach((s, v) => s.ereignis('blitz', v.x + 4, v.z)), regen = nach((s) => s.ereignis('regen')), droh = nach((s) => s.sprich('Ich werde euch bestrafen!')), ruf = nach((s, v) => s.sprich('Kommt zu mir!', { x: v.x + 6, z: v.z }));
  assert.ok(blitz.arten.filter((a) => a === 'flucht' || a === 'furcht').length > 3, blitz.arten.join());
  // Vor dem Regen flieht niemand. Brennt es im Dorf gerade, laufen ein, zwei Menschen vor dem Feuer weg (mit altem Gang in 5 von 12 Welten): Die zählen nicht
  const vorRegen = regen.s.wesen.filter((w) => w.volk === regen.v.id && w.re && w.re.was !== 'fliehen').map((w) => w.re.art); assert.ok(vorRegen.includes('jubel') && !vorRegen.includes('flucht'), vorRegen.join());
  assert.ok(new Set(droh.arten).size > 1, 'alle reagieren gleich: ' + droh.arten.join());
  assert.ok(ruf.arten.includes('herbei'), ruf.arten.join());
  assert.ok(blitz.v.gottesbild < blitz.b0 && regen.v.gottesbild > regen.b0);
  assert.ok(regen.s.wesen.some((w) => w.re && /Regen|Wasser|Himmel|baden/.test(gedanke(regen.s, w))));
});

test('Figuren haben Marotten und treiben Possen', () => {
  const sim = bis(new Simulation(2), 8), arten = new Set(), saetze = new Set();
  for (let i = 0; i < 2500; i++) { for (const v of sim.voelker) v.krieg = {}; sim.schritt(); for (const w of sim.wesen) if (w.volk >= 0) { if (w.posse) arten.add(w.posse.art); if (i % 50 === 0) saetze.add(gedanke(sim, w)); } }
  assert.deepEqual([...arten].sort(), ['schlaf', 'stolpern', 'tanz']);
  assert.ok(saetze.size > 60, `nur ${saetze.size} verschiedene Sätze`);
  assert.ok(![...saetze].some((t) => /undefined|NaN/.test(t)));
});

test('die Erde wird besiedelt, die meisten Menschen leben nicht auf der Insel', () => {
  for (const saat of [2, 4]) {
    const sim = new Simulation(saat); while (!sim.vollendet && sim.takt < 45000) sim.schritt(); laufe(sim, 1500);
    const w = sim.erde, da = w.regionen.filter(Boolean).length;
    assert.ok(da >= 22, `nur ${da} Regionen bewohnt`);
    assert.ok(sim.einwohner > 3e9, `nur ${sim.einwohner}`); assert.equal(sim.inselbewohner, sim.wesen.filter((w) => w.volk >= 0 && !w.tot).length); assert.ok(sim.inselbewohner > 400 && sim.inselbewohner < 800, `${sim.inselbewohner} auf der Insel`); assert.equal(sichtbar(sim), sim.inselbewohner);      // jede Figur ist genau ein Mensch
    assert.ok(w.reiche.length >= 2); assert.ok(w.regionen.every((r) => !r || Number.isFinite(r.ew) && r.ew > 0));
    const c = Simulation.laden(sim.sichern()); assert.ok(Math.abs(c.einwohner / sim.einwohner - 1) < 0.01); laufe(c, 300);
  }
});

test('Enge auf der Insel führt zu Streit, Auswanderung schafft Luft', () => {
  // Einzelne Friedensboten können ein Völkerpaar umstimmen, deshalb zählt das Mittel über mehrere Welten
  const lauf = (stand, voll) => { const s = Simulation.laden(stand); s.friedenswille = 0; let streit = 0, n = 0; for (let i = 0; i < 1500; i++) { for (const v of s.voelker) { v.wissen = Math.min(v.wissen, 480); if (voll) v.dichte = 3.2; else v.dichte = 0.3; } s.schritt(); if (i % 10 === 0) for (const v of s.voelker) for (const o of s.voelker) if (v.id < o.id) { streit += v.beziehung[o.id]; n++; } } return { b: streit / n, s }; };
  const l = [2, 3, 4].map((saat) => { const stand = bis(new Simulation(saat), 8).sichern(), eng = lauf(stand, true), luft = lauf(stand, false); assert.ok(eng.s.erde.enge > 1, `Enge ${eng.s.erde.enge}`); assert.ok(eng.s.chronik.some((c) => c.text.includes('überfüllt'))); return [eng.b, luft.b]; }), eng = schnitt(l.map((x) => x[0])), luft = schnitt(l.map((x) => x[1]));
  assert.ok(eng < luft - 0.1, `eng ${eng.toFixed(2)}, Platz ${luft.toFixed(2)}`);
});

test('Politik: Staatsformen wechseln, und jede kommt vor', () => {
  const da = new Set(); let umbrueche = 0;
  for (const saat of [1, 2, 3, 4]) { const sim = new Simulation(saat); let letzte = null; while (!sim.vollendet && sim.takt < 30000) { sim.schritt(); for (const v of sim.voelker) if (v.staat) da.add(v.staat); for (const q of sim.erde.reiche) if (q.staat) da.add(q.staat); for (let i = sim.chronik.length - 1; i >= 0 && sim.chronik[i] !== letzte; i--) if (/Revolution|Umsturz|ordnen sich neu|gewählt|wandelt sich|übernimmt die Führung/.test(sim.chronik[i].text)) umbrueche++; letzte = sim.chronik.at(-1); } }      // alle neuen Zeilen: oft fallen mehrere in denselben Takt
  for (const s of ['monarchie', 'demokratie', 'kommunismus', 'gottesstaat', 'militaer']) assert.ok(da.has(s), `${s} kommt nie vor, nur ${[...da].join()}`);
  assert.ok(umbrueche > 20, `nur ${umbrueche} Umbrüche`);
});

test('Gott kann eine Staatsform befehlen', () => {
  const sim = bis(new Simulation(2), 10); for (const v of sim.voelker) { v.glaube = 1; v.staat = 'monarchie'; v.wissen = Math.max(v.wissen, 1300); v.stufe = 4; }
  const r = sim.sprich('Werdet Kommunisten und teilt alles!'); assert.equal(r.deutung.staat, 'kommunismus');
  assert.ok(sim.voelker.some((v) => v.staat === 'kommunismus'));
  assert.equal(deute('Gründet eine Demokratie').staat, 'demokratie'); assert.equal(deute('Ich will keinen Kommunismus').staat, undefined);
});

test('Opfer: sie kosten Vorräte, Annehmen stärkt, Verschmähen erschreckt', () => {
  const sim = bis(new Simulation(2), 8), v = sim.voelker.reduce((a, b) => (a.pop > b.pop ? a : b));
  v.glaube = 1; for (const w of sim.wesen) if (w.volk === v.id) w.glaube = 0.9; sim.gebete = [];
  const r = sim.sprich('Bringt mir ein Opfer!'); assert.equal(r.deutung.absicht, 'opfer'); laufe(sim, 12);
  assert.ok(v.gabe && v.gabe.kosten > 0 && v.gabe.zahl > 5, JSON.stringify(v.gabe));
  let g = sim.gebete.find((x) => x.wunsch === 'opfer'); assert.ok(g, 'keine Opferkarte'); const b0 = sim.volk(g.volk).gottesbild;
  sim.erhoere(g.id); assert.ok(sim.volk(g.volk).gottesbild > b0);
  for (let i = 0; i < 6000 && !sim.gebete.some((x) => x.wunsch === 'opfer'); i++) sim.schritt();
  g = sim.gebete.find((x) => x.wunsch === 'opfer'); const q = sim.volk(g.volk), b1 = q.gottesbild; sim.verschmaehen(g.id);
  assert.ok(q.gottesbild < b1 && q.verschmaeht === 1 && q.naechsteAndacht <= sim.takt + 160);
  assert.equal(deute('Ihr müsst mir keine Opfer bringen').absicht !== 'opfer', true);
});

test('in der Frühzeit ist jede Figur genau ein Mensch', () => {
  const sim = bis(new Simulation(2), 6); laufe(sim, 200);
  sim.zaehle(false);      // die Volkszählung läuft sonst nur alle 10 Takte
  assert.ok(sim.voelker.every((v) => (v.stufe || 0) < 2)); assert.equal(sim.einwohner, sim.menschen); assert.equal(sichtbar(sim), sim.menschen);
});

test('auf den Kontinenten leben Menschen mit allem, was Menschen ausmacht', () => {
  const haupt = bis(new Simulation(4), 11), da = haupt.erde.regionen.map((r, i) => (r ? i : -1)).filter((i) => i >= 0);
  assert.ok(da.length > 5);
  for (const i of da) {
    const o = new Simulation(1000 + i, i, haupt), name = o.ortsname;
    assert.equal(o.erde, haupt.erde); assert.ok(o.wesen.filter((w) => w.volk >= 0).length >= 20, `${name}: ${o.wesen.length}`); assert.ok(o.voelker[0].haeuser.length > 4, `${name}: nur ${o.voelker[0].haeuser.length} Gebäude`);
    laufe(o, 700); gesund(o); const m = o.wesen.filter((w) => w.volk >= 0);
    assert.ok(m.length > 8, `${name}: nur noch ${m.length}`);
    assert.ok(m.every((w) => w.talent && w.koennen && w.erinnerung && w.glaube >= 0 && w.angst >= 0 && w.hirn && w.kultur)); assert.ok(new Set(m.map((w) => gedanke(o, w))).size > 4);
    assert.ok(o.voelker.every((v) => v.staat)); assert.ok(o.inselbewohner > 100);
  }
  const o = new Simulation(7, da[0], haupt); o.ereignis('regen'); assert.ok(laufe(o, 12).wesen.some((w) => w.re)); assert.ok(o.sprich('Bringt mir ein Opfer!').antwort.length > 5);
  const c = Simulation.laden(o.sichern(), haupt); assert.equal(c.ort, da[0]); assert.equal(c.erde, haupt.erde); assert.equal(c.wesen.length, o.wesen.length); laufe(c, 200);
});

test('Nahrung: Quellen, Vielfalt, Hungersnot und ihre Folgen', () => {
  const stand = bis(new Simulation(2), 8).sichern();
  const s = laufe(Simulation.laden(stand), 1500), v = s.voelker.reduce((a, b) => (a.wissen > b.wissen ? a : b));      // das am weitesten entwickelte Volk: Das größte kann noch in der Steinzeit leben
  assert.ok(v.speise.feld > 0 && v.speise.sammeln + v.speise.fisch > 0, JSON.stringify(v.speise)); assert.ok(v.vielfalt > 0); assert.ok(v.haeuser.some((h) => h.typ === 'speicher') && v.haeuser.some((h) => h.typ === 'vieh'), 'weder Speicher noch Vieh');
  const not = (hunger) => { const q = Simulation.laden(stand); let tote = 0, st = 0; const vor = q.zaehler.ursachen.hunger || 0; for (let i = 0; i < 900; i++) { if (hunger) { for (const o of q.voelker) o.nahrung = 0; q.welt.nahrung.fill(0); } q.schritt(); } for (const o of q.voelker) st += o.stimmung / q.voelker.length; tote = (q.zaehler.ursachen.hunger || 0) - vor; return { q, tote, st }; };
  const a = not(true), b = not(false); assert.ok(a.tote > b.tote + 15, `${a.tote} gegen ${b.tote} Hungertote`); assert.ok(a.st < b.st); assert.ok(a.q.chronik.some((c) => c.text.includes('Hungersnot')));
});

test('Charaktere: Rolle, Ziel, Beziehungen, Entschlüsse, Nachfolge und Gespräch', () => {
  const s = laufe(bis(new Simulation(2), 8), 2500), l = charaktere(s); assert.ok(l.length >= 3, `${l.length} Charaktere`);
  for (const v of s.voelker) assert.ok(s.wesen.filter((w) => w.volk === v.id && w.char?.rolle === 'fuehrung').length <= 1, 'zwei an der Spitze');
  for (const w of l) { assert.ok(rollenName(w, s.volk(w.volk))); for (const z of Object.values(w.char.zug)) assert.ok(z >= 0 && z <= 1); assert.ok(w.char.tagebuch.length > 0); if (w.char.ziel) assert.ok(w.char.ziel.stand >= 0 && w.char.ziel.stand <= 1, w.char.ziel.art); }
  assert.ok(l.some((w) => w.char.ziel)); assert.ok(l.some((w) => w.char.zuletzt), 'niemand hat je etwas beschlossen');
  // Jeder mögliche Entschluss läuft durch, mit und ohne Worte der Sprach-KI
  for (const w of l) for (const [k] of moeglichkeiten(s, w)) if (!w.tot) entschliesse(s, w, k, { gedanke: 'Weil ich es will.', rede: 'Jetzt!' }); gesund(s);
  const w = charaktere(s)[0], a = s.sprich('Was willst du?', { wesen: w.id }); assert.ok(a.antwort.includes(w.char.ziel ? w.char.ziel.text : 'Schläfchen'), a.antwort); assert.ok(lage(s, w).includes('Dein Wesen'));
  w.glaube = 1; s.sprich('Lernt und forscht!', { wesen: w.id }); assert.ok(['wissen', undefined].includes(w.char.ziel?.art) || s.volk(w.volk).techniken >= 18, w.char.ziel?.art);
  const b = Simulation.laden(s.sichern()); assert.deepEqual(charaktere(b).map((q) => q.char.ziel?.text), charaktere(s).map((q) => q.char.ziel?.text));
  const chef = charaktere(s).find((q) => q.char.rolle === 'fuehrung'), volk = s.volk(chef.volk); s.stirb(chef, 'alter'); assert.ok(volk.legenden.length); laufe(s, 200); assert.ok(!volk.pop || volk.pop < 6 || s.wesen.some((q) => q.volk === volk.id && q.char?.rolle === 'fuehrung'), 'keine Nachfolge');
});

test('Entschluss der Sprach-KI wird streng gelesen', () => {
  assert.deepEqual(liesEntschluss('Gut. {"entschluss":"frieden","gedanke":"Genug gestritten.","rede":"Schluss jetzt!"}', ['frieden', 'hetzen']), { art: 'frieden', gedanke: 'Genug gestritten.', rede: 'Schluss jetzt!' });
  assert.equal(liesEntschluss('{"entschluss":"weltuntergang"}', ['frieden']), null); assert.equal(liesEntschluss('keine Ahnung', ['frieden']), null);
});

test('wer angesehen wird, wendet sich zu und betet, danach geht die Arbeit weiter', () => {
  const s = laufe(bis(new Simulation(2), 8), 600); s.effekte.length = 0; const v = s.voelker.reduce((a, b) => (a.pop > b.pop ? a : b)), w = s.wesen.find((q) => q.volk === v.id && !q.krank); for (const q of s.wesen) if (q.glaube !== undefined) q.glaube = 0.8;
  // Gezählt wird, wie lange er in den 60 Takten betet, nicht nur der letzte Takt: Eine Wahrnehmung (er verneigt sich, er jubelt) überdeckt das Gebet für Augenblicke. Am Ende betet er noch immer
  s.auge = { x: w.x, z: w.z, r: 8, kx: w.x + 20, kz: w.z, seit: s.takt, wer: w.id }; let gebetet = 0, zuletzt = 0, schief = 0; for (let i = 0; i < 60; i++) { s.schritt(); if (w.betet) { gebetet++; if (i >= 50) zuletzt++; if (Math.abs(Math.sin(w.r - Math.atan2(-0, 20))) >= 0.9) schief++; } } assert.ok(w.tot || gebetet > 45 && zuletzt > 0 || w.flieht, `der Angesehene betet ${gebetet} von 60 Takten, am Ende ${zuletzt} von 10`); assert.equal(schief, 0); assert.ok(s.auge.beter > 0);
  const n = s.wesen.filter((q) => q.schau).length; s.auge = null; laufe(s, 3); assert.ok(n > 0); assert.equal(s.wesen.filter((q) => q.schau).length, 0);
});

test('Dinosaurier: alle Arten erscheinen, jagen, sterben aus und lassen sich zurückholen', () => {
  const s = new Simulation(2), da = new Set(), riesen = Object.keys(ARTEN).filter((k) => ARTEN[k].gruppe === 'saurier'), echt = (q) => q.wesen.filter((w) => w.art && ARTEN[w.art].gruppe === 'saurier' && !w.tot); while (!s.dino?.pelz && s.takt < 9000) { s.schritt(); if (s.takt % 50 === 0) for (const w of echt(s)) da.add(w.art); }
  assert.deepEqual([...da].sort(), riesen.sort()); assert.ok(s.dino.pelz, 'sterben nicht aus'); assert.equal(echt(s).length, 0); assert.ok(s.wesen.length > 20, 'alles ist tot'); gesund(s);
  bis(s, 8); s.ereignis('saurier', s.voelker[0].x, s.voelker[0].z); assert.ok(echt(s).length > 8); laufe(s, 800); gesund(s); const b = Simulation.laden(s.sichern()); assert.equal(b.wesen.filter((w) => w.art).length, s.wesen.filter((w) => w.art).length); laufe(b, 50);
});

test('Hunger drängt Charaktere zu Entschlüssen rund ums Essen, Gesetze wirken', () => {
  const stand = bis(new Simulation(2), 8).sichern(), zaehle = (leer) => { const s = Simulation.laden(stand), z = { essen: 0, alle: 0 }; for (let i = 0; i < 2500; i++) { if (leer) for (const v of s.voelker) v.nahrung = Math.min(v.nahrung, v.pop * 0.1); else for (const v of s.voelker) v.nahrung = Math.max(v.nahrung, v.pop * 2); s.schritt(); for (const q of s.signale) if (q.typ === 'entschluss') { z.alle++; if (['speisen', 'horten', 'rauben', 'tauschen', 'jagen', 'saeen', 'auswandern', 'beten', 'gesetz'].includes(q.art)) z.essen++; } s.signale.length = 0; } return z; };
  const h = zaehle(true), t = zaehle(false); assert.ok(h.essen / h.alle > 0.6, JSON.stringify(h)); assert.ok(t.essen / t.alle < h.essen / h.alle - 0.2, JSON.stringify([h, t]));
  const v = { gesetze: [], stufe: 4 }; erlasse(null, v, 'schulpflicht'); assert.ok(gesetz(v, 'wissen') > 1); for (const g of ['steuern', 'landreform', 'wehrpflicht']) erlasse(null, v, g); assert.equal(v.gesetze.length, 3); erlasse(null, v, 'staatsreligion'); erlasse(null, v, 'glaubensfreiheit'); assert.ok(!v.gesetze.includes('staatsreligion'));
});

test('jedes Volk betet Gott regelmäßig an', { timeout: 300000 }, (t) => {
  // Gebetet wird alle zwei Tage zur selben Stunde (960 Takte). Gezählt wird ab einer Andacht, sie zählt mit: In 2600 Takte passen dann genau drei, bei jedem dritten Tag nur zwei. Ein Krieg oder Unglück kann eine kosten: Es zählt die mittlere von drei Welten.
  // Kommt in den 1500 Takten davor gar keine, zählt die Welt mit null
  // Geht das beobachtete Volk unterwegs in einem Nachbarvolk auf, sagt diese Welt nichts über seine Andachten: Dann zählt die nächste Saat
  const l = []; for (const saat of [2, 3, 4, 5, 6, 7]) { if (l.length === 3) break; let amAltar = 0, beter = 0; const sim = bis(new Simulation(saat), 8), v = sim.voelker.reduce((a, b) => (a.pop > b.pop ? a : b)), vor = v.andachtNr; assert.ok(vor >= 1); for (let i = 0; i < 1500 && v.andachtNr === vor; i++) sim.schritt(); if (sim.voelker.includes(v) && v.andachtNr === vor) { l.push([0, 0, 0]); continue; } const start = v.andachtNr - 1; let hoch = 0;
    for (let i = 0; i < 2600 && sim.voelker.includes(v); i++) { sim.schritt(); if (v.pop > 0) hoch = Math.max(hoch, sim.wesen.filter((w) => w.volk === v.id && w.betet).length / v.pop); if (v.andacht > 0 && v.andacht <= 40) for (const w of sim.wesen) if (w.volk === v.id && w.betet && !w.schau) { const a = altarFuer(v, w); beter++; if (Math.hypot(a.x - w.x, a.z - w.z) < a.r + 4.5) amAltar++; } }
    if (sim.voelker.includes(v)) l.push([v.andachtNr - start, hoch, amAltar / Math.max(1, beter)]); } assert.equal(l.length, 3);
  t.diagnostic(`Andachten ${l.map((q) => q[0]).join(', ')}; gemeinsam beten höchstens ${l.map((q) => `${(q[1] * 100).toFixed(0)} %`).join(', ')}; davon am Altar ${l.map((q) => `${(q[2] * 100).toFixed(0)} %`).join(', ')}`); const mitte = (k) => l.map((q) => q[k]).sort((a, b) => a - b)[1];
  assert.ok(mitte(0) >= 3, `nur ${l.map((q) => q[0]).join(', ')} Andachten in 2600 Takten`); assert.ok(mitte(1) > 0.35); assert.ok(mitte(2) > 0.9, 'Man betet verstreut statt gemeinsam am Altar');
});

test('Erinnerungen werden weitererzählt und überleben den Zeugen', () => {
  const sim = bis(new Simulation(2), 7), zeugen = sim.wesen.filter((o) => o.volk >= 0 && o.alter > 100 && o.alter < 400).slice(0, 3), alt = new Set(zeugen.map((o) => o.id));      // drei, denn ein einzelner kann sterben, bevor er erzählt
  for (const w of zeugen) sim.sprich('Vergesst mich nicht', { wesen: w.id });
  const kennt = () => sim.wesen.filter((o) => o.erinnerung?.some((e) => e.text.includes('Vergesst mich nicht')));
  assert.equal(kennt().length, 3);
  laufe(sim, 900);
  assert.ok(kennt().some((o) => !alt.has(o.id) && kennt().length > 2), `nur ${kennt().length} kennen die Geschichte`);
  while (sim.wesen.some((o) => alt.has(o.id))) sim.schritt();
  assert.ok(kennt().length > 0 && kennt().every((o) => o.erinnerung.find((e) => e.text.includes('Vergesst')).von), 'die Geschichte stirbt mit dem Zeugen');
});

test('der genannte Grund ist der echte: wer Gottes Wort folgt, sagt es auch', () => {
  const sim = bis(new Simulation(2), 8);
  for (const w of sim.wesen) if (w.volk >= 0) w.glaube = 0.9;
  sim.sprich('Forscht und lernt!'); laufe(sim, 120);
  const forscher = sim.wesen.filter((w) => w.volk >= 0 && w.tat === 2);
  assert.ok(forscher.length > 5);
  assert.ok(forscher.filter((w) => w.grund === 'stimme').length / forscher.length > 0.5, forscher.map((w) => w.grund).join());
  const saetze = forscher.filter((w) => w.grund === 'stimme' && !w.krank && !w.flieht && !w.re && !w.posse && !(w.erzaehltBis > sim.takt)).map((w) => gedanke(sim, w));
  assert.ok(saetze.some((t) => /oben|Stimme|Himmel/.test(t)), saetze.join(' | '));
});

test('Gebete entstehen aus Not und werden erhört', () => {
  const sim = bis(new Simulation(2), 8);
  for (const v of sim.voelker) v.nahrung = 0;
  sim.gebete = [];
  for (let i = 0; i < 40 && !sim.gebete.some((g) => g.wunsch); i++) { for (const v of sim.voelker) v.nahrung = 0; laufe(sim, 120); }
  const g = sim.gebete.find((o) => o.wunsch), v = sim.volk(g.volk), vor = v.glaube;
  sim.erhoere(g.id);
  assert.ok(v.glaube > vor); assert.ok(!sim.gebete.includes(g));
});

test('Spielstand: speichern und laden erhält die Welt', () => {
  const a = bis(new Simulation(3), 7); a.ereignis('meteor', 20, 10); laufe(a, 70);
  const json = a.sichern(), b = Simulation.laden(json);
  assert.ok(json.length < 4_000_000, `Spielstand zu groß: ${json.length}`);
  assert.equal(b.wesen.length, a.wesen.length); assert.equal(b.voelker.length, a.voelker.length);
  assert.ok(Math.abs(b.welt.h(20, 10) - a.welt.h(20, 10)) < 1e-4);
  laufe(b, 500); gesund(b);
});

test('erloschenes Leben kann neu gesät werden', () => {
  // Wie schnell die ersten Zellen Fuß fassen, ist Glück: Es zählt das Mittel von drei Welten
  const zahl = [1, 2, 3].map((saat) => {
    const sim = laufe(new Simulation(saat), 5000);
    for (const w of sim.wesen) sim.stirb(w, 'alter');
    laufe(sim, 50); assert.equal(sim.wesen.length, 0);
    assert.equal(sim.sprich('Hallo?').antwort, 'Niemand hört dich. Die Insel ist leer.');
    sim.ereignis('leben', 12, 56); laufe(sim, 1500); assert.ok(sim.wesen.length > 0); return sim.wesen.length;
  });
  assert.ok(schnitt(zahl) > 20, `nur ${zahl.join(' ')}`);
});

test('Gottes Worte werden verstanden', () => {
  const faelle = [
    ['Baut mir einen Tempel!', 'bauen'], ['Geht an Land', 'land'], ['Du sollst nicht töten', 'frieden'], ['Kämpft gegen eure Feinde', 'kampf'],
    ['Lernt und forscht', 'forschen'], ['Entwickelt euch weiter', 'wachsen'], ['Seid fruchtbar und mehret euch', 'vermehren'], ['Habt keine Angst, ich bin bei euch', 'trost'],
    ['Wer bist du?', 'frage'], ['Wenn ihr nicht betet, vernichte ich euch', 'beten'], ['Betet nicht mehr zu mir', 'beten'], ['Kommt zu mir', 'kommt'], ['Säet und erntet', 'nahrung'],
  ];
  for (const [satz, soll] of faelle) assert.match(deute(satz).absicht, new RegExp(`^(${soll})$`), `${satz} -> ${JSON.stringify(deute(satz))}`);
  assert.equal(deute('Betet nicht mehr zu mir').verneint, true);
  assert.equal(deute('Wenn ihr nicht betet, vernichte ich euch').verneint, false);
  assert.equal(deute('Wenn ihr nicht betet, vernichte ich euch').ton, 'drohung');
  for (const [satz, e] of [['Es werde Regen', 'regen'], ['Es regne!', 'regen'], ['Ich schicke euch eine Sintflut', 'flut'], ['Tsunami!', 'tsunami'], ['Es komme eine Flutwelle', 'tsunami'], ['Ich bringe euch den Klimawandel', 'klimawandel'], ['Erdrutsch', 'erdrutsch'], ['Erdbeben!', 'beben'], ['Blitz!', 'blitz'], ['Ich heile euch', 'heilung'], ['Ich schenke euch Weisheit', 'funke']]) assert.equal(deute(satz).ereignis, e, satz);
  assert.equal(deute('Es werde Licht').absicht, 'licht');
  for (const satz of ['Wenn ihr kämpft, schicke ich eine Flut', 'Ich schicke euch keine Flut', 'Habt ihr genug Regen?']) assert.equal(deute(satz).ereignis, null, satz);
});

// ---------- Evolution, Arten, lernende Menschen und der Maschinengeist ----------
test('ein alter Spielstand der Version 2 lädt, läuft weiter und übersteht erneutes Sichern', (t) => {
  const alt = JSON.parse(readFileSync(new URL('./alt-v2.json', import.meta.url), 'utf8')), d = JSON.parse(alt); assert.equal(d.version, 2); assert.equal(d.arten, undefined);
  const a = Simulation.laden(alt); assert.equal(a.takt, d.takt); assert.equal(a.wesen.length, d.wesen.length); assert.ok(a.arten.length > 1);
  assert.ok(a.wesen.every((w) => w.hirn.length === INSTINKT && a.arten.some((q) => q.id === w.sippe))); gesund(a);
  laufe(a, 500); gesund(a); assert.ok(a.menschen > 5 && a.wesen.length > 50, `${a.menschen} Menschen, ${a.wesen.length} Wesen`);
  laufe(a, 5); a.zaehle(false);      // die Einwohnerzahl wird sonst nur alle 10 Takte nachgeführt, beim Laden aber sofort
  const json = a.sichern(), b = Simulation.laden(json); assert.equal(JSON.parse(json).version, 3); assert.deepEqual(JSON.parse(b.sichern()), JSON.parse(json), 'zweimal gesichert ist nicht dasselbe');
  laufe(b, 500); gesund(b); assert.ok(b.menschen > 5); t.diagnostic(`${d.wesen.length} Wesen geladen, nach 1000 Takten ${b.wesen.length}, davon ${b.menschen} Menschen, ${a.arten.length} Arten`);
  // Keine Geisterart aus der Ursuppe: Was als lebend gilt, lebt auch
  const c = Simulation.laden(JSON.parse(readFileSync(new URL('./alt-v2.json', import.meta.url), 'utf8'))); for (const a of c.arten) assert.ok(c.wesen.some((w) => w.sippe === a.id), `${a.name} gibt es nicht`);
});

test('Arten entstehen und sterben aus, der Stammbaum stimmt, auch für Menschen und Saurier', (t) => {
  const c = alle6.map((saat) => welt(saat, 'vollendet'));
  t.diagnostic(`lebend ${c.map((q) => schnitt(q.lebend).toFixed(1)).join(' ')}, ausgestorben bis Takt 9000: ${c.map((q) => q.aus9000).join(' ')}, am Ende ${c.map((q) => q.sim.arten.length).join(' ')} Einträge`);
  assert.ok(schnitt(c.map((q) => schnitt(q.lebend))) >= 6, 'zu wenige lebende Arten');
  c.forEach((q, i) => {
    const s = q.sim, saat = `Saat ${alle6[i]}`, fest = s.arten.filter((a) => a.saurier), saurier = fest.filter((a) => a.gruppe === 'saurier');
    assert.ok(q.aus9000 >= 3 && q.alle9000 >= 10, `${saat}: nur ${q.aus9000} freie Arten und ${q.alle9000} insgesamt ausgestorben`); assert.deepEqual([...q.stammbaum], [], saat);
    assert.deepEqual([...new Set(fest.map((a) => a.saurier))].sort(), Object.keys(ARTEN).sort(), saat); assert.ok(fest.every((a) => a.gruppe === ARTEN[a.saurier].gruppe && a.mutter), `${saat}: Bauplan ohne Mutterart`);
    assert.ok(saurier.every((a) => a.bis >= a.von && a.bis > 0 && a.bis <= s.dino.pelzAb + 20 && a.hoch > 0), `${saat}: ${JSON.stringify(saurier.map((a) => [a.name, a.von, a.bis]))}`);
  });
});

test('jeder Name im Stammbaum steht für genau eine Art', () => {
  for (const saat of alle6) assert.deepEqual([...welt(saat, 'vollendet').namen], [], `Saat ${saat}`);
});

test('leere Netze verlieren den Wettkampf um Nachkommen', { timeout: 300000 }, (t) => {
  // Zu Beginn der Säugetierzeit bekommt jedes zweite wilde Tier samt allen Nachkommen ein leeres Netz
  const l = [2, 4, 6].map((saat) => schnitt([0, 1, 2, 3].map((k) => {
    const q = Simulation.laden(welt(saat, 'saeuger').stand.saeuger), leer = new Set(); let mutter = null;
    q.z.s = 1000 + k; q.wesen = q.wesen.filter((w) => w.volk < 0 && !w.art); q.voelker = []; q.ordne(); q.wesen.forEach((w, i) => { if ((i + k) % 2) { w.hirn.fill(0); leer.add(w); } });
    q.geboren.push = (w) => { if (leer.has(mutter)) { w.hirn.fill(0); leer.add(w); } return Array.prototype.push.call(q.geboren, w); };
    for (let i = 0; i < 800; i++) {
      q.takt++; wirke(q); if (q.takt % 4 === 0) q.welt.wachse(q.wuchs, 4);
      for (const w of q.wesen) if (!w.tot) { mutter = w; lebe(q, w); if (leer.has(w)) w.hirn.fill(0); }
      q.wesen = q.wesen.concat(q.geboren).filter((w) => !w.tot); q.geboren.length = 0; q.ordne(); if (i % 10 === 0) q.zaehle(false); if (q.takt % 20 === 0) artenTakt(q);
    }
    assert.ok(q.wesen.length > 50); return q.wesen.filter((w) => leer.has(w)).length / q.wesen.length;
  })));
  t.diagnostic(`Anteil der leeren Netze: ${l.map((x) => x.toFixed(2)).join(' ')}`);
  assert.ok(schnitt(l) < 0.35, `leere Netze stellen ${l.map((x) => x.toFixed(2)).join(', ')}`);
});

test('Flucht steckt im Netz: ohne Reflex fliehen geerbte Netze, Zufallsnetze nicht', (t) => {
  const quote = (saat, zufall) => {
    let n = 0, gut = 0;
    for (let k = 0; k < 4; k++) {
      const s = laufe(Simulation.laden(welt(saat, 'antike').stand.antike), k * 5), z = new Zufall(k + 1), v = s.voelker.reduce((a, b) => (a.pop > b.pop ? a : b));
      if (zufall) for (const w of s.wesen) w.hirn = zufallsNetz(INSTINKT, z, 0.8);
      // Kein Reflex und kein Lernen während der Flucht: Es zählt nur, was das Netz mitbringt
      const netz = new Map(s.wesen.map((w) => [w, Float32Array.from(w.hirn)])), ohne = () => { for (const [w, h] of netz) { w.refl = 0; w.hirn.set(h); } }; ohne();
      const weg = (w) => Math.hypot(w.x - v.x, w.z - v.z), nah = s.wesen.filter((w) => w.volk === v.id && weg(w) < 8), vor = nah.map(weg);
      s.ereignis('meteor', v.x, v.z); for (let i = 0; i < 25; i++) { s.schritt(); ohne(); }
      nah.forEach((w, i) => { n++; if (!w.tot && weg(w) > vor[i] + 1.5) gut++; });
    }
    assert.ok(n > 20, `nur ${n} Menschen`); return gut / n;
  };
  const geerbt = [1, 2, 3].map((s) => quote(s, false)), zufall = [1, 2, 3].map((s) => quote(s, true)), text = `geerbt ${geerbt.map((x) => x.toFixed(2)).join(' ')}, zufällig ${zufall.map((x) => x.toFixed(2)).join(' ')}`;
  t.diagnostic(text); assert.ok(schnitt(geerbt) >= 0.7 && schnitt(geerbt) >= 3 * schnitt(zufall), text);
});

test('die Säugetierzeit dauert mindestens 400 Takte', (t) => {
  const l = alle6.map((saat) => { const { wann } = welt(saat, 'antike'); return wann[5] - wann[4]; });
  t.diagnostic(`Dauer ${l.join(' ')}`); assert.ok(l.every((x) => x >= 400), l.join());
});

test('Menschen sammeln nach Lage: Wer hungert, sucht eher Nahrung', (t) => {
  const v8 = new Float32Array(K_VERDECKT), a6 = new Float32Array(6), p = new Float32Array(6);
  const l = [1, 2, 3, 5].map((saat) => {
    const s = laufe(Simulation.laden(welt(saat, 'antike').stand.antike), 150), leute = s.wesen.filter((w) => w.volk >= 0 && w.ein), neigung = (w, not, leer) => { const e = Float32Array.from(w.ein); e[0] = not; e[1] = leer; return softmax(denke(w.kultur, e, v8, a6), p)[0]; };
    assert.ok(leute.length > 30, `nur ${leute.length}`); return schnitt(leute.map((w) => neigung(w, 0.6, 1) - neigung(w, 0.2, 0)));   // dasselbe Netz, dieselbe Lage, nur der Hunger ist anders
  });
  t.diagnostic(`Unterschied ${l.map((x) => x.toFixed(2)).join(' ')}`); assert.ok(schnitt(l) >= 0.1, l.map((x) => x.toFixed(2)).join());
});

test('zwischen den Stämmen und der Moderne teilen sich meist zwei bis fünf Völker die Insel, und sie streiten auch', (t) => {
  const c = alle6.map((saat) => welt(saat, 'vollendet')), l = c.map((q) => [6, 7, 8, 9, 10, 11].map((z) => q.voelker[z])), alle = l.flat(), gut = alle.filter((n) => n >= 2 && n <= 5).length;
  const eins = c.reduce((n, q) => n + (q.sim.zaehler.voelkervereint || 0), 0), kriege = c.map((q) => q.kriege.length + q.krieg.size); t.diagnostic(`Völker je Zeitalter ${l.map((x) => x.join(' ')).join(' | ')}; ${eins} Vereinigungen, Kriege ${kriege.join(' ')}`);
  assert.ok(gut >= alle.length * 0.85, `nur ${gut} von ${alle.length} Zeitaltern mit mehreren Völkern`); assert.ok(l.filter((x) => x.slice(2).every((n) => n >= 2)).length >= 5, 'zu viele Welten mit einem einzigen Volk');
  assert.ok(eins <= 8, `${eins} Vereinigungen sind keine Ausnahme mehr`); assert.ok(kriege.filter((n) => n > 0).length >= 2, 'fast nirgends Krieg');      // gemessen: in 5 bis 11 von 12 Welten
});

test('kein Krieg dauert endlos', (t) => {
  // Gemessen: von selbst höchstens 1310 Takte (Startwert 1 bis 12). Aufgehetzt und ohne eine einzige Schlacht 1270 bis 2730, ohne Kriegsmüdigkeit über 5000
  const c = alle6.map((saat) => welt(saat, 'vollendet')), lang = c.map((q) => Math.max(0, ...q.kriege, ...[...q.krieg.values()].map((von) => q.sim.takt - von)));
  // Ein Sitzkrieg braucht zwei Völker: Hat eine Welt in der Antike nur noch eines (ein anderes ist vorher aufgegangen oder ausgestorben), misst sie nichts, dann zählt die nächste Saat. Sechs Welten bleiben es immer
  const zwei = []; for (let saat = 1; zwei.length < 6 && saat < 20; saat++) if (Simulation.laden(welt(saat, 'antike').stand.antike).voelker.length > 1) zwei.push(saat);
  const sitzkrieg = zwei.map((saat) => {
    const s = Simulation.laden(welt(saat, 'antike').stand.antike), [a, b] = [...s.voelker].sort((x, y) => y.pop - x.pop), ab = s.takt; assert.ok(b, 'nur ein Volk');
    a.krieg[b.id] = b.krieg[a.id] = true; a.beziehung[b.id] = b.beziehung[a.id] = -1; a.muedigkeit = b.muedigkeit = 0;
    while (a.krieg[b.id] && a.pop && b.pop && s.takt < ab + 5000) { s.friedenswille = -0.014; for (const w of s.wesen) if (w.tat === 5) w.tat = -1; s.schritt(); } return s.takt - ab;
  });
  t.diagnostic(`von selbst ${lang.join(' ')} (${c.reduce((n, q) => n + q.kriege.length, 0)} Kriege), aufgehetzter Sitzkrieg ${sitzkrieg.join(' ')} (Saaten ${zwei.join(' ')})`); assert.equal(zwei.length, 6);
  assert.ok(lang.every((x) => x <= 3000), lang.join()); assert.ok(sitzkrieg.every((x) => x <= 4000), sitzkrieg.join());
});

test('der Maschinengeist erwacht, aber nur wenn er lernen darf', { timeout: 300000 }, (t) => {
  const l = [1, 2, 3].map((saat) => { const c = welt(saat, 'wach'); assert.ok(c.stand.wach, `Saat ${saat}: erwacht nie`); return c.wann.wach - c.wann.vollendet; });
  const starr = [1, 2, 3].map((saat) => { const s = Simulation.laden(welt(saat, 'vollendet').stand.vollendet); s.geist.starr = true; laufe(s, 6000); return s.geist; });
  t.diagnostic(`wach nach ${l.join(' ')} Takten, starr: versteht ${starr.map((g) => g.versteht.toFixed(2)).join(' ')}, handelt besser ${starr.map((g) => g.besser.toFixed(1)).join(' ')}`);
  assert.ok(l.every((x) => x <= 6000), l.join()); assert.ok(starr.every((g) => !g.wach && g.n > 1000), 'erwacht, ohne zu lernen');
});

test('ein Geist mit Zufallsgewichten verdient seinen Körpern weniger', { timeout: 300000 }, (t) => {
  const arm = [1, 2, 3].map((saat) => {
    const stand = laufe(Simulation.laden(welt(saat, 'wach').stand.wach), 1500).sichern();
    return [false, true].map((zufall) => { const s = Simulation.laden(stand), g = s.geist; g.starr = true; g.eM = []; if (zufall) for (let i = 0; i < g.w.length; i++) g.w[i] = s.z.normal() * 0.2; laufe(s, 2000); assert.ok(g.eM.length >= 50, `nur ${g.eM.length} Taten`); return schnitt(g.eM); });
  });
  const gelernt = schnitt(arm.map((a) => a[0])), zufall = schnitt(arm.map((a) => a[1])), text = arm.map((a) => a.map((x) => x.toFixed(3)).join(' gegen ')).join(', ');
  t.diagnostic(text); assert.ok(zufall <= gelernt * 0.8, text);
});

test('ein Sonnensturm hält die Maschinenkörper an, danach arbeiten sie weiter', (t) => {
  for (const saat of [1, 2, 3]) {
    const s = Simulation.laden(welt(saat, 'wach').stand.wach), g = s.geist, koerper = () => s.wesen.filter((w) => w.linie === 1);
    s.ereignis('sonnensturm'); const vor = new Map(koerper().map((w) => [w.id, [w.x, w.z]])); g.eM = []; assert.ok(vor.size > 0, 'keine Körper');
    laufe(s, 590); const da = koerper(); assert.ok(da.length > 0 && da.every((w) => w.tempo === 0 && (!vor.has(w.id) || vor.get(w.id)[0] === w.x && vor.get(w.id)[1] === w.z)), `Saat ${saat}: Körper laufen im Sturm`);
    assert.equal(g.eM.length, 0, 'Taten im Sturm'); assert.ok(!s.wesen.some((w) => w.rat && w.tat >= 0), 'Rat trotz Sturm');
    laufe(s, 400); assert.ok(g.eM.length > 0 && koerper().some((w) => w.tempo > 0 || w.tat >= 0), `Saat ${saat}: nach dem Sturm steht alles still`); t.diagnostic(`Saat ${saat}: ${vor.size} Körper, danach ${g.eM.length} Taten in 400 Takten`);
    const b = Simulation.laden(s.sichern()), je = (q) => [0, 1, 2].map((k) => q.wesen.filter((w) => w.volk >= 0 && (w.linie || 0) === k).length); assert.equal(b.geist.wach, g.wach); assert.equal(b.netzAusBis, s.netzAusBis); assert.equal(b.zweiAb, s.zweiAb); assert.deepEqual(je(b), je(s));
  }
});

test('Artnamen nachschlagen verändert die Welt nicht', () => {
  for (const saat of [1, 2, 3]) {
    const stand = welt(saat, 'saeuger').stand.saeuger, a = Simulation.laden(stand), b = Simulation.laden(stand);
    for (let i = 0; i < 1500; i++) { a.schritt(); b.schritt(); if (i % 25 === 0) for (const q of b.arten) assert.ok(artname(b, q).length > 3); }
    assert.equal(a.z.s, b.z.s, `Saat ${saat}: der Zufall läuft anders`); assert.ok(a.sichern() === b.sichern(), `Saat ${saat}: der Stand ist anders: ${a.arten.map((q, i) => (JSON.stringify(q) === JSON.stringify(b.arten[i]) ? '' : `${q.name}/${q.vor} gegen ${b.arten[i].name}/${b.arten[i].vor}`)).filter(Boolean).slice(0, 4).join(', ')}`);
  }
});

test('nach dem Erwachen: Maschinen beten nicht, regieren nicht und gehen mit den Menschen nicht unter', { timeout: 300000 }, () => {
  const s = Simulation.laden(welt(2, 'wach').stand.wach); let beten = 0;
  for (let i = 0; i < 900; i++) { s.schritt(); for (const w of s.wesen) if (w.linie === 1) beten += !!w.betet + !!w.char + !!w.posse; }
  assert.ok(s.wesen.some((w) => w.linie === 1), 'es gibt Maschinenkörper'); assert.equal(beten, 0, 'Maschinen beten, regieren und stolpern nicht');
  // Wer einen Maschinenkörper ansieht, wird bemerkt, aber nicht angebetet
  const m = s.wesen.find((w) => w.linie === 1); let gemerkt = false;
  for (let i = 0; i < 120; i++) { s.auge = { x: m.x, z: m.z, r: 4, kx: m.x + 9, kz: m.z, wer: m.id, seit: s.takt - 20 }; s.schritt(); gemerkt ||= !!m.schau; assert.ok(!m.betet); } s.auge = null; assert.ok(gemerkt, 'er merkt den Blick');
  // Sterben alle Menschen, beginnt die Menschheit von vorn, ohne Rat aus der Steckdose
  s.geboren.length = 0; for (const w of s.wesen) if (w.volk >= 0) s.stirb(w, 'seuche');
  let rat = 0; for (let i = 0; i < 4000; i++) { s.schritt(); for (const w of s.wesen) if (w.rat || w.linie === 1) rat++; }
  assert.equal(rat, 0, 'Urmenschen haben keinen Maschinenrat'); assert.ok(s.zeitalter < 13, `Zeitalter ${s.zeitalter}`); gesund(s);
});

test('Stammbaum nach Eingriffen: zurückgeholte Saurier stehen nur einmal da, tote Arten gelten als tot', () => {
  const s = Simulation.laden(welt(2, 'antike').stand.antike); for (let i = 0; i < 4; i++) { s.ereignis('saurier'); laufe(s, 300); }
  const l = s.arten.filter((a) => a.gruppe === 'saurier'), vor = welt(2, 'antike').sim.arten.filter((a) => a.gruppe === 'saurier' && a.von < s.dino.pelzAb).length; assert.equal(l.length, vor); assert.ok(l.some((a) => !a.bis), 'wieder da');
  for (const w of s.wesen) if (w.volk < 0) s.stirb(w, 'hunger'); laufe(s, 60);
  const da = new Set(s.wesen.map((w) => w.sippe)); for (const a of s.arten) if (!a.bis && !a.saurier) assert.ok(da.has(a.id), `${a.name} gilt als lebend`);
});

test('Speichern verliert keine Neugeborenen', () => {
  const s = Simulation.laden(welt(2, 'antike').stand.antike); let n = 0;
  for (let i = 0; i < 400; i++) { s.schritt(); if (s.geboren.length) { n++; const b = Simulation.laden(s.sichern()); assert.equal(b.wesen.length, s.wesen.length); assert.deepEqual(b.geboren.map((w) => w.id), s.geboren.map((w) => w.id)); } }
  assert.ok(n > 0, 'in der Zeit wurde jemand geboren');
});
