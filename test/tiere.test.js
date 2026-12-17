// Tiere, wie man sie sieht: Fische bleiben im Wasser, wer schläft, liegt still, Riesen stehen nicht ineinander, und der Stammbaum nennt die richtigen Vorfahren.
import test from 'node:test';
import assert from 'node:assert/strict';
import { Simulation, ARTEN, G } from '../public/sim/simulation.js';
import { neueArt, artenTakt } from '../public/sim/arten.js';
import { I } from '../public/sim/persoenlichkeit.js';
import { T, rastet, schlaeft, rhythmus, beschaeftigung, hoehenlage, haltung } from '../public/sim/tagesablauf.js';
import { erwecke, jagdzeit } from '../public/sim/saurier.js';
import { herkunft, gestalt } from '../public/ui/stammbaum.js';

const laufe = (s, n, je = null) => { for (let i = 0; i < n; i++) { s.schritt(); s.signale.length = 0; je?.(s); } return s; };
const bis = (s, zeitalter) => { while (s.hoechstes < zeitalter && s.takt < 30000) s.schritt(); return s; };
const hoch = (s, w) => s.welt.h(w.x, w.z) - s.welt.meer, fisch = (w) => w.form === 2 && !w.art && w.volk < 0, ahnen = new Map();
const stand = (saat, z) => { const k = `${saat}-${z}`; if (!ahnen.has(k)) ahnen.set(k, bis(new Simulation(saat), z).sichern()); return Simulation.laden(ahnen.get(k)); };

test('Fische bleiben im Wasser, Lurche in seiner Nähe, und niemand kreist stundenlang auf der Stelle', { timeout: 600000 }, (t) => {
  for (const saat of [2, 13]) {
    const s = new Simulation(saat), st = new Map(); let n = 0, land = 0, lurche = 0, weit = 0, fest = 0;
    while (s.takt < 7500) {
      s.schritt(); s.signale.length = 0; const welle = s.effekte.some((e) => e.typ === 'tsunami' || e.typ === 'meteor' || e.typ === 'impaktwinter');
      for (const w of s.wesen) if (w.volk < 0 && !w.art && (w.form === 2 || w.form === 3)) {
        if (fisch(w)) { n++; if (hoch(s, w) > 0 && !welle) land++; }      // Eine Welle darf einen Fisch an den Strand werfen
        else if (!w.zug && s.takt % 20 === 0) { lurche++; let d = hoch(s, w) <= 0 ? 0 : 99; for (let r = 2; r < 18 && d; r += 2) for (let a = 0; a < 6.28; a += 0.4) if (s.welt.h(w.x + Math.cos(a) * r, w.z + Math.sin(a) * r) < s.welt.meer) d = 0; if (d) weit++; }
        if (rastet(w)) { st.delete(w.id); continue; } let e = st.get(w.id); if (!e) st.set(w.id, e = [w.x, w.z, 0]); if (Math.hypot(w.x - e[0], w.z - e[1]) > 1.5) { e[0] = w.x; e[1] = w.z; e[2] = 0; } else if (++e[2] === 150) fest++;
      }
    }
    t.diagnostic(`Saat ${saat}: Fische ${n} Takte, an Land ${land}; Lurche weiter als 16 vom Wasser ${(100 * weit / lurche).toFixed(1)} %; über 150 Takte auf der Stelle ${fest}`);
    assert.ok(n > 50000 && s.hoechstes >= 3, `Saat ${saat}: kein Landgang`); assert.equal(land, 0, `Saat ${saat}`); assert.ok(weit / lurche < 0.1, `Saat ${saat}: ${weit} von ${lurche}`); assert.ok(fest <= 1, `Saat ${saat}: ${fest}`);
  }
});

test('Geht das Meer zurück, schwimmen die Fische mit', () => {
  const s = stand(2, 4); s.erwaermung = 0.4; laufe(s, 400); const da = new Set(s.wesen.filter(fisch).map((w) => w.id)); s.erwaermung = 0.1; laufe(s, 40);
  const l = s.wesen.filter((w) => da.has(w.id)); assert.ok(l.length > 5); assert.deepEqual(l.filter((w) => hoch(s, w) > 0).map((w) => hoch(s, w).toFixed(2)), []);
});

test('Wer schläft, liegt still; nachts schlafen die Tagtiere, und Vögel sitzen dabei', { timeout: 600000 }, (t) => {
  const z = {}, zaehle = (s) => {
    const h = s.uhr, nacht = h >= 22 || h < 4; for (const w of s.wesen) if (w.volk < 0 && !w.tot && w.form > 1) {
      const ry = rhythmus(s, w), k = w.art || 'f' + w.form, q = z[k + ry] ||= { k, ry, n: 0, will: 0, still: 0, nacht: 0, ruht: 0 }, will = w.ich[I.TUT] === T.SCHLAF, still = will && schlaeft(w); q.n++; if (will) { q.will++; if (still) q.still++; } if (nacht) { q.nacht++; if (still) q.ruht++; }
      if (will && !w.schreck && s.takt % 16 === 0) { const b = beschaeftigung(s, w); if (still) { assert.notEqual(b.was, 'Sucht einen Schlafplatz'); if (w.art === 'adler' || w.art === 'urvogel') assert.ok(hoch(s, w) > 0, `${w.art} schläft auf dem Meer`); if (ry === 3) assert.equal(hoehenlage(w), 0); } else { assert.equal(b.was, 'Sucht einen Schlafplatz'); assert.equal(haltung(s, w), 'geht'); assert.ok(hoehenlage(w) > 0.1); } }
    }
  };
  for (const [saat, zeit] of [[2, 4], [7, 6]]) { const s = stand(saat, zeit); laufe(s, 120); laufe(s, 1440, zaehle); }
  const dino = new Simulation(7); while (!dino.dino) dino.schritt(); laufe(dino, 750); laufe(dino, 960, zaehle);
  for (const q of Object.values(z).filter((q) => q.will > 400)) { const still = q.still / q.will, ruht = q.ruht / q.nacht; t.diagnostic(`${q.k} Rhythmus ${q.ry}: still ${(100 * still).toFixed(0)} %, nachts schlafend ${(100 * ruht).toFixed(0)} %`); assert.ok(still >= 0.75, `${q.k}: nur ${(100 * still).toFixed(0)} % der Schlafzeit still`); if ([0, 3, 6].includes(q.ry)) assert.ok(ruht > 0.5, `${q.k}: nachts schlafen nur ${(100 * ruht).toFixed(0)} %`); }
});

test('große Saurier gehen umeinander herum', { timeout: 300000 }, (t) => {
  let n = 0, eng = 0; for (const saat of [2, 7]) { const s = new Simulation(saat); while (!s.dino?.ende) { s.schritt(); if (!s.dino || s.takt % 5) continue; const l = s.wesen.filter((w) => ['trex', 'langhals', 'dreihorn', 'stachel'].includes(w.art) && !w.tot && w.alter > 150 && w.gene[G.GROESSE] > 0.6); n += l.length; for (const w of l) if (l.some((o) => o !== w && Math.hypot(o.x - w.x, o.z - w.z) < 1.5)) eng++; } }
  t.diagnostic(`${(100 * eng / n).toFixed(2)} % der Zeit näher als 1,5 m`); assert.ok(n > 1000 && eng / n < 0.02);
});

test('die Saurierzeit findet an Land statt, auch wenn die ersten Echsen von einer Sandbank kommen könnten', { timeout: 600000 }, () => {
  const L = ['echse', 'raptor', 'trex', 'dreihorn', 'stachel']; for (const saat of [90210, 3]) { const s = new Simulation(saat); let n = 0, nass = 0; while (!s.dino?.ende) { s.schritt(); if (s.takt % 10 === 0) for (const w of s.wesen) if (L.includes(w.art)) { n++; if (hoch(s, w) < -0.45) nass++; } } assert.ok(n > 2000 && nass / n < 0.02, `Saat ${saat}: ${nass} von ${n} im Wasser`); }
  // Wen es ins Meer verschlägt, der schwimmt zurück
  const s = stand(7, 4); erwecke(s, 0, 0); const w = s.wesen.find((o) => o.art === 'dreihorn'); let x = 0; while (s.welt.h(x, 0) > -3.5) x++; w.x = x; w.z = 0; let da = 0; for (let i = 0; i < 900 && !da && !w.tot; i++) { s.schritt(); if (hoch(s, w) > 0) da = i; } assert.ok(da > 0, `bleibt bei ${hoch(s, w).toFixed(1)} m`);
});

test('stirbt vor dem Einschlag alles aus, beginnt die Saurierzeit nach dem Säen neu', () => {
  const s = new Simulation(606); while (!s.dino) s.schritt(); for (const w of s.wesen) s.stirb(w, 'hunger'); laufe(s, 20); assert.equal(s.dino, null);
});

test('der Stammbaum nennt die Mutterart mit Namen und Gestalt von damals', { timeout: 300000 }, () => {
  const s = stand(2, 8), wal = s.arten.find((a) => a.saurier === 'wal'), qualle = s.arten.find((a) => a.saurier === 'qualle'), ur = s.arten.find((a) => !a.mutter && !a.saurier);
  assert.match(gestalt(s, wal), /hervorgegangen aus .+ \(Säugetiere\)/); assert.match(gestalt(s, qualle), /\(Vielzeller\)/); assert.match(gestalt(s, ur), /^Einzeller, von Anfang an dabei\./); assert.doesNotMatch(gestalt(s, wal), /aus \S*(mensch|gänger|läufer)/);
  for (const a of s.arten) if (a.mutter) { const m = s.arten.find((o) => o.id === a.mutter); assert.ok(a.mutterName && a.mutterForm !== undefined, a.name); if (!a.saurier && !a.pelz) assert.ok(m.form >= 0); assert.doesNotMatch(herkunft(s, a), /undefined|null/); }
  const m = neueArt(s, s.wesen[0].gene, 4), k = neueArt(s, s.wesen[0].gene, 4, m.id), alt = m.name; m.name = 'Wiesenläufer'; m.form = 5; assert.match(herkunft(s, k), /den Vorfahren der heutigen Wiesenläufer/); assert.ok(herkunft(s, k).includes(alt));
  delete k.mutterName; delete k.mutterForm; assert.match(herkunft(s, k), /aus Säugetieren, den Vorfahren der Wiesenläufer/);      // alter Spielstand
  const t = new Set(Simulation.laden(s.sichern()).arten.map((a) => a.mutterName)); assert.ok(t.size > 2);
});

test('Arten, die nur noch als Vieh leben, gelten als lebend, auch wenn sie wieder frei kommen', () => {
  const s = stand(2, 8), vieh = s.wesen.find((w) => w.volk < 0 && w.form === 4 && !w.art), a = s.arten.find((q) => q.id === vieh.sippe); for (const w of s.wesen) if (w !== vieh && w.volk < 0 && !w.art && w.sippe === a.id) s.stirb(w, 'alter'); vieh.zahm = s.voelker[0].id; vieh.ich ||= null;
  artenTakt(s); assert.equal(a.bis, 0); assert.ok(a.n >= 1); assert.equal(a.wild, 0); vieh.zahm = undefined; a.bis = 5; artenTakt(s); assert.equal(a.bis, 0); assert.equal(a.wild, 1);
});

test('die Zahlen im Stammbaum stimmen auch gleich nach dem Aufspalten, und Namen passen zur Gestalt', { timeout: 300000 }, () => {
  const s = new Simulation(4); let arten = 0, falsch = 0, n = 0; const STAMM = [/wimperling|schwämmchen|tröpfling/, /kugler|träubchen|perlling/, /flosser|schupper|zappler/, /lurch|watschler|molch/, /traber|schnuffler|pelzling/, /mensch|gänger|läufer/];
  while (s.takt < 8000) { s.schritt(); if (s.takt % 60) continue; if (s.arten.length > arten) { arten = s.arten.length; for (const a of s.arten) if (!a.saurier && !a.bis) assert.equal(a.wild, s.wesen.filter((w) => w.volk < 0 && !w.art && !w.tot && w.zahm === undefined && w.sippe === a.id).length, a.name); } for (const a of s.arten) if (!a.saurier && !a.bis && a.n >= 8) { n++; if (!STAMM[Math.min(a.form, 5)].test(a.name)) falsch++; } }
  assert.ok(arten > 12 && falsch / n < 0.12, `${falsch} von ${n} Namen passen nicht`);
});

test('in den Ländern bleiben Fische und Adler', { timeout: 300000 }, (t) => {
  const h = stand(7, 11); for (const i of h.erde.regionen.map((r, k) => (r ? k : -1)).filter((k) => k >= 0).slice(0, 3)) { const o = new Simulation(1000 + i, i, h), weg = { fisch: 0, adler: 0 }; const zahl = (f) => o.wesen.filter((w) => !w.tot && f(w)).length, f0 = zahl(fisch); assert.ok(f0 >= 10 && zahl((w) => w.art === 'adler') >= 3, `${o.ortsname}: ${f0} Fische`); laufe(o, 2400, () => { if (o.takt % 50 === 0) { if (!zahl(fisch)) weg.fisch += 50; if (!zahl((w) => w.art === 'adler')) weg.adler += 50; } }); t.diagnostic(`${o.ortsname}: ${zahl(fisch)} Fische, ${zahl((w) => w.art === 'adler')} Adler`); assert.ok(weg.fisch <= 100 && weg.adler <= 100, JSON.stringify(weg)); assert.ok(zahl((w) => w.art) <= 12); }
});

test('wechselt das Vieh die Weide, geht es zu Fuß', { timeout: 300000 }, () => {
  const s = stand(2, 8); let neu = 0, sprung = 0; laufe(s, 800); const lage = new Map(); for (let i = 0; i < 2500; i++) { for (const w of s.wesen) if (w.zahm !== undefined) lage.set(w.id, [w.x, w.z, w.stall]); if (i % 700 === 350) { const v = s.voelker.find((v) => s.wesen.some((w) => w.zahm === v.id)), b = v?.haeuser.find((b) => b.typ === 'vieh' && s.wesen.some((w) => w.stall === b.id)); if (b) b.id = s.naechsteId++; } s.schritt(); s.signale.length = 0; for (const w of s.wesen) { const a = lage.get(w.id); if (a && w.zahm !== undefined) { if (w.stall !== a[2]) neu++; if (Math.hypot(w.x - a[0], w.z - a[1]) > 2) sprung++; } } }
  assert.ok(neu > 0, 'kein Wechsel'); assert.equal(sprung, 0);
});

test('„Art erwählen: sanfter“ macht Haie wirklich sanfter: Sie ändern sich und gehen seltener auf Jagd', { timeout: 300000 }, (t) => {
  const t0 = stand(2, 4); while (t0.bestand.hai < 3) t0.schritt(); const text = t0.sichern(), lauf = (ri) => { let jagd = 0, bereit = 0, n = 0; for (const z of [0, 7]) {
    const s = Simulation.laden(text), w = s.wesen.find((o) => o.art === 'hai'); s.z.s += z; if (ri) assert.ok(s.ereignis('arterwaehlen', w.x, w.z, null, { wesen: w.id, richtung: ri })); laufe(s, 3000); assert.equal(!!s.erwaehlt.hai, !!ri); assert.equal(!!Simulation.laden(s.sichern()).erwaehlt.hai, !!ri);
    const l = s.wesen.filter((o) => o.art === 'hai' && !o.tot); assert.ok(l.length, 'keine Haie mehr'); for (const o of l) { jagd += o.gene[G.JAGD]; n++; for (let k = 0; k < 100; k++) if (!s.erwaehlt.hai || jagdzeit({ takt: k * 200 }, o, ARTEN.hai)) bereit += 0.01; } } return [jagd / n, bereit / n]; };
  // Wie viele Fische das rettet, schwankt stark: in 32 Läufen waren es 178 Fänge ohne und 36 mit dem Wunsch
  const [a, ba] = lauf(null), [b, bb] = lauf('sanft'); t.diagnostic(`Jagdtrieb ${a.toFixed(2)} -> ${b.toFixed(2)}, auf Jagd ${(100 * ba).toFixed(0)} % -> ${(100 * bb).toFixed(0)} % der Zeit`); assert.ok(a - b > 0.25 && a > 0.75); assert.ok(bb < 0.5);
});

test('der Regenbogen versöhnt: Krieg aus, Meldung, Friedenswille, weniger Groll', () => {
  const s = stand(2, 8); if (s.voelker.length < 2) { const v = s.voelker[0]; s.voelker.push({ ...v, id: s.naechstesVolk++, name: 'Tandor', haeuser: [], orte: [], wege: [], mauern: [], beziehung: {}, krieg: {} }); }
  const [a, b] = s.voelker; a.krieg[b.id] = b.krieg[a.id] = true; s.friedenswille = 0; const e = s.ereignis('regenbogen', 0, 0); assert.ok(e); assert.equal(a.krieg[b.id], false); assert.ok(s.friedenswille > 0.01); assert.ok(s.chronik.slice(-6).some((c) => /Die Waffen schweigen/.test(c.text)));
});

test('in keiner Programmzeile ist Code hinter einem Kommentar verschluckt', async () => {
  const { readdirSync, readFileSync } = await import('node:fs'), ordner = (u) => readdirSync(u, { withFileTypes: true }).flatMap((f) => (f.isDirectory() ? (f.name === 'vendor' ? [] : ordner(new URL(`${f.name}/`, u))) : /\.js$/.test(f.name) ? [new URL(f.name, u)] : []));
  for (const u of ordner(new URL('../public/', import.meta.url))) readFileSync(u, 'utf8').split('\n').forEach((z, i) => { const m = z.match(/\S.*?(?<![:'"`\\/])\/\/ (.*)$/); if (m) assert.doesNotMatch(m[1], /;\s*(return|const|let|if|for)\b|\w\.\w+ [+*-]?= [\w'"[{(].*;|\)\s*;\s*\w+\(/, `${u.pathname.split('/').slice(-2).join('/')}:${i + 1}`); });
});

test('Bei Hochwasser schwimmen Landtiere und Vieh ans Trockene, statt sich auf der Stelle zu drehen', () => {
  const s = new Simulation(2); while (s.hoechstes < 9 || s.wesen.filter((w) => w.volk < 0 && w.form === 4).length < 20) s.schritt(); s.ereignis('flut', 0, 0); for (let i = 0; i < 60; i++) s.schritt();
  let n = 0, kreisel = 0; for (let b = 0; b < 8; b++) { const A = new Map(s.wesen.filter((w) => w.volk < 0 && w.form === 4 && !w.art).map((w) => [w.id, { x: w.x, z: w.z, r: w.r, s: 0 }])); for (let i = 0; i < 40; i++) { s.schritt(); for (const w of s.wesen) { const a = A.get(w.id); if (a) { a.s += Math.abs(Math.atan2(Math.sin(w.r - a.r), Math.cos(w.r - a.r))); a.r = w.r; } } } for (const w of s.wesen) { const a = A.get(w.id); if (!a || s.welt.h(w.x, w.z) > s.welt.meer - 0.3) continue; n++; if (a.s > 7 && Math.hypot(w.x - a.x, w.z - a.z) < 1) kreisel++; } }
  assert.ok(n === 0 || kreisel / n < 0.12, `${kreisel} von ${n} kreiseln im Wasser`);
});
