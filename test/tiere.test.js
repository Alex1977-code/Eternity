// Tiere, wie man sie sieht: Fische bleiben im Wasser, wer schläft, liegt still, Riesen stehen nicht ineinander, und der Stammbaum nennt die richtigen Vorfahren.
import test from 'node:test';
import assert from 'node:assert/strict';
import { registerHooks } from 'node:module';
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

// Im Browser löst eine Importkarte 'three' auf, hier dieser Haken
registerHooks({ resolve: (s, k, weiter) => (s === 'three' ? { url: new URL('../public/vendor/three.module.js', import.meta.url).href, shortCircuit: true } : weiter(s, k)) });
globalThis.matchMedia ||= () => ({ matches: false, addEventListener() {} }); globalThis.innerHeight ||= 900; globalThis.innerWidth ||= 1400;
test('Fische und Meerestiere bleiben im Bild ganz unter der Wasserfläche, auch im Seegang, bei Tsunami und Strudel; gestrandet liegen sie am Boden', { timeout: 300000 }, async (t) => {
  const THREE = await import('three'), { WesenBild } = await import('../public/welt/wesen.js'), { U, kruemmung } = await import('../public/welt/gemeinsam.js'), { N } = await import('../public/welt/phaenomene.js');
  // Die Wasserfläche, wie sie ERDE_V in erde.js zeichnet
  const glatt = (a, b, x) => { const q = Math.min(1, Math.max(0, (x - a) / (b - a))); return q * q * (3 - 2 * q); };
  const spiegel = (x, z) => { const w = U.uWelle.value, d = x * w.x + z * w.y - w.z, nah = 1 - glatt(130, 420, Math.hypot(x, z)), q = (z * w.x - x * w.y) / 120, u = U.uZeit.value, S = N.uStrudel.value; let h = U.uMeer.value * nah + w.w * (d > 0 ? Math.exp(-d * d * 0.16) : Math.exp(d * 0.055)) * Math.exp(-q * q) * nah + nah * (1 - 0.75 * U.uLandOrt.value) * (Math.sin(x * 0.35 + u * 0.9) * 0.05 + Math.sin(z * 0.28 - u * 0.7) * 0.05); if (S.w > 0) { const k = Math.hypot(x - S.x, z - S.y) / S.z; h -= S.w * Math.exp(-k * k * 9) * nah - 0.16 * glatt(1.3, 0.8, k) * glatt(0.3, 0.7, k) * nah; } return h; };
  const s = stand(2, 4), b = new WesenBild(new THREE.Scene()), kam = new THREE.PerspectiveCamera(42, 1.5, 0.5, 9000), punkte = new Map(), z = {}; let zaehlt = false, land = 0, liegt = 0;
  kam.position.set(0, 200, 120); kam.lookAt(0, 0, 0); kam.updateMatrixWorld();
  const oben = (name) => { let l = punkte.get(name); if (!l) punkte.set(name, l = [...b.netze[name].g.attributes.position.array]); return l; };
  const setze = b._setze.bind(b); b._setze = function (name, ...r) {
    setze(name, ...r); const art = name.replace('Fern', ''); if (!zaehlt || !['fisch', 'hai', 'qualle', 'krake', 'schildkroete', 'meer'].includes(art)) return;
    const e = this.m.elements, x = e[12], y = e[13] - kruemmung(x, e[14]), h = s.welt.h(x, e[14]), k = Math.hypot(e[0], e[1], e[2]); if (h > U.uMeer.value + 0.05) { if (art === 'fisch') { land++; if (y - h < 0.25 * k) liegt++; } return; } if (h > U.uMeer.value - 0.05) return;
    const p = oben(name); let top = -1e9; for (let i = 0; i < p.length; i += 3) top = Math.max(top, e[1] * p[i] + e[5] * p[i + 1] + e[9] * p[i + 2]); const q = z[art] ||= { n: 0, ueber: 0, max: -9 }; q.n++; const d = y + top - spiegel(x, e[14]); if (d > 0.005) q.ueber++; q.max = Math.max(q.max, d);
  };
  let u = 0; for (let i = 0; i < 1200; i++) {
    u += 1 / 30; U.uZeit.value = u; const schritt = i % 3 === 0; if (schritt) { s.schritt(); s.signale.length = 0; } zaehlt = i > 30; U.uMeer.value = s.welt.meer + (i > 600 && i < 900 ? 0.8 : 0);      // dazu eine Flut
    U.uWelle.value.set(0.8, 0.6, -110 + (i - 300) * 0.5, i > 300 && i < 700 ? 2.5 : 0); N.uStrudel.value.set(-40, 30, 14, i > 800 ? 3 : 0);
    if (i === 900) for (const w of s.wesen.filter(fisch).slice(0, 6)) { let x = w.x; while (s.welt.h(x, w.z) < 0.6 && x > -80) x -= 0.5; w.x = w.px = x; }      // ein paar Fische an den Strand werfen
    b.bild(s, schritt ? 0 : (i % 3) / 3, u, 200, null, kam);
  }
  U.uWelle.value.w = 0; N.uStrudel.value.w = 0; U.uMeer.value = 0;
  t.diagnostic(Object.entries(z).map(([k, q]) => `${k}: ${q.ueber} von ${q.n} ragen heraus, höchstens ${q.max.toFixed(2)}`).join('; ') + `; gestrandete Fische am Boden ${liegt} von ${land}`);
  assert.ok(z.fisch?.n > 5000 && Object.keys(z).length >= 4); for (const k in z) assert.equal(z[k].ueber, 0, `${k} ragt aus dem Wasser, bis ${z[k].max.toFixed(2)}`); assert.equal(liegt, land);
});
test('Tiere laufen weder durch Häuser noch durch Felsen, die man sieht, und die Felsen stehen nach Einschlag und Laden, wo sie standen', { timeout: 900000 }, async (t) => {
  const { DETAIL, fuege } = await import('../public/welt/formen.js'), { bauform, schluessel } = await import('../public/welt/bauten.js'), { netz } = await import('../public/welt/stadt.js'), { massstab } = await import('../public/sim/umriss.js'), { fest } = await import('../public/sim/wege.js'); Object.assign(DETAIL, { k: 1, fern: false });
  const KASTEN = new Map(), kasten = (b) => { const k0 = schluessel(b); let k = KASTEN.get(k0); if (k) return k; const p = fuege(bauform({ ...b })).attributes.position.array; k = [1e9, 1e9, -1e9, -1e9]; for (let i = 0; i < p.length; i += 3) if (p[i + 1] > 0.08 && p[i + 1] < 1.7) k = [Math.min(k[0], p[i]), Math.min(k[1], p[i + 2]), Math.max(k[2], p[i]), Math.max(k[3], p[i + 2])]; KASTEN.set(k0, k); return k; };
  const inHaus = (s, x, z) => s.voelker.some((v) => v.haeuser.some((b) => { if (!fest(b) || (b.bau ?? 1) < 0.3 || (b.x - x) ** 2 + (b.z - z) ** 2 > 36) return false; const g = massstab(b), c = Math.cos(b.rot), n = Math.sin(b.rot), dx = x - b.x, dz = z - b.z, u = (dx * c - dz * n) / g, w = (dx * n + dz * c) / g, k = kasten(b); return u > k[0] + 0.12 && u < k[2] - 0.12 && w > k[1] + 0.12 && w < k[3] - 0.12; }));
  // Felsen, wie welt/insel.js sie zeichnet: nicht dort, wo gebaut ist, und nur die, die höher sind als eine Handbreit (die Netze fels0 und fels1, gr ab 0,6)
  const inFels = (F, x, z) => F.some((o) => (o.x - x) ** 2 + (o.z - z) ** 2 < (o.gr * 0.45) ** 2 && netz.frei(o.x, o.z) >= 0.5 + o.gr * 0.6);
  // Drei Welten zusammen: Klemmt ein einziges Tier eine Weile an einem Fels, sind das in einer Welt schon 0,1 %. Einzelne Welten streuen mit altem Gang von 0,00 bis 0,36 %, mit neuem bis 0,42 %, im Mittel 0,11 und 0,12 %
  const z = { tier: [0, 0, 0], vieh: [0, 0, 0] }; for (const saat of [2, 3, 7]) {
    const s = stand(saat, 8), F = s.welt.bewuchs().steine.flatMap((l, i) => (i < 2 ? l.filter((o) => o.gr >= 0.6) : [])); netz.pruefe(s);
    laufe(s, 1000, (s) => { if (s.takt % 4) return; if (s.takt % 100 === 0) netz.pruefe(s); for (const w of s.wesen) { if (w.tot || w.volk >= 0 || w.art || w.form < 3 || s.welt.h(w.x, w.z) < s.welt.meer) continue; const q = z[w.zahm !== undefined ? 'vieh' : 'tier']; q[0]++; if (inHaus(s, w.x, w.z)) q[1]++; if (inFels(F, w.x, w.z)) q[2]++; } }); }
  t.diagnostic(Object.entries(z).map(([k, [n, h, f]]) => `${k}: ${n} Proben, im Haus ${(100 * h / n).toFixed(2)} %, im Fels ${(100 * f / n).toFixed(2)} %`).join('; '));
  for (const [k, [n, h, f]] of Object.entries(z)) { assert.ok(n > 2000, k); assert.ok(h / n < 0.003, `${k} im Haus: ${h} von ${n}`); assert.ok(f / n < 0.003, `${k} im Fels: ${f} von ${n}`); }
  // Wo die Felsen liegen, hängt am ursprünglichen Gelände: Ein Einschlag verschiebt sie nicht, und nach dem Laden liegen sie genauso
  const a = new Simulation(31), vor = JSON.stringify(a.welt.bewuchs().steine); a.welt.kraterSchlagen(10, 10, 9); assert.equal(JSON.stringify(a.welt.bewuchs().steine), vor); const b = new Simulation(31); b.welt.kraterSchlagen(10, 10, 9); assert.equal(JSON.stringify(Simulation.laden(b.sichern()).welt.bewuchs().steine), vor);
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
