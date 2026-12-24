// Zufälle: Jede Art lässt sich auslösen, jede Geschichte endet, und wie sie endet, hängt von den Helfern ab.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { registerHooks } from 'node:module';
import { Simulation } from '../public/sim/simulation.js';
import { loeseZufall, ZUFAELLE, ZUFALL_ARTEN, zufallsTakt, zufallsTote, zufallMeldung, starteFahrt, fahrtOrt, sturzOrt, MITTEL } from '../public/sim/zufaelle.js';
import { TEXT } from '../public/sim/zufallstexte.js';

// Ein Weltlauf liefert die Stände aller Zeitstufen. Zufälle von selbst ruhen dabei, damit jede Prüfung nur ihren eigenen sieht
const stand = {};
{ const s = new Simulation(2); let warte = 0; while (Object.keys(stand).length < 8 && s.takt < 30000) { s.schritt(); s.zuf.klein = s.zuf.gross = 1e9; const st = s.voelker.reduce((m, v) => Math.max(m, v.stufe || 0), -1); if (st >= 0 && s.menschen >= 20 && !stand[st] && ++warte > 120) { warte = 0; stand[st] = s.sichern(); } } }
const lade = (st) => { const s = Simulation.laden(stand[st]); s.fahrten = []; s.zuf.fahrtAb = s.zuf.klein = s.zuf.gross = 1e9; return s; };
const gesund = (s, wo = '') => { for (const w of s.wesen) { assert.ok(Number.isFinite(w.x) && Number.isFinite(w.z) && Number.isFinite(w.e), `${wo}: ungültige Zahl`); assert.ok(Math.abs(w.x) <= 100 && Math.abs(w.z) <= 100, `${wo}: außerhalb der Welt`); } };
const bisEnde = (s, z, max = 2600, fn = null) => { const t0 = s.takt; while (s.zufaelle.includes(z) && s.takt < t0 + max) { s.schritt(); fn?.(); } assert.ok(!s.zufaelle.includes(z), `${z.art} endet nie`); return s.takt - t0; };
const saetze = (s) => s.chronik.map((c) => c.text);

test('mindestens 18 Arten, Unglück, Glück und Komik, jede mit vollständigen Texten', () => {
  assert.ok(ZUFALL_ARTEN.length >= 18); const n = { u: 0, g: 0, k: 0 }; for (const k of ZUFALL_ARTEN) { const E = ZUFAELLE[k], X = TEXT[k]; n[E.kl]++; assert.ok(X?.meld && X.gut.length, k); if (E.kl === 'u' && k !== 'tiersturz') assert.ok(X.teil.length && X.tot.length, `${k} ohne Ausgang`); if (E.kl !== 'u') assert.equal(X.tot.length, 0, `${k}: Glück und Komik kennen keine Toten`); }
  for (let st = 0; st < 8; st++) for (const kl of ['u', 'g', 'k']) assert.ok(ZUFALL_ARTEN.some((k) => ZUFAELLE[k].kl === kl && ZUFAELLE[k].ab <= st && ZUFAELLE[k].bis >= st), `Stufe ${st} ohne ${kl}`); assert.ok(n.u >= 12 && n.g >= 5 && n.k >= 5, JSON.stringify(n));
});

test('jede Art ist in ihrer Zeit auslösbar, endet, und alle Beteiligten sind gültig', (t) => {
  for (const art of ZUFALL_ARTEN) for (const st of new Set([ZUFAELLE[art].ab, ZUFAELLE[art].bis])) {
    let helfer = 0, dabei = 0; for (let versuch = 0; versuch < 3 && !(helfer && dabei); versuch++) { helfer = 0;      // Liegt das Unglück zufällig fern von allen, hilft niemand: Dann zählt ein zweiter Ort
    const s = lade(st), n = s.menschen, hunger = s.zaehler.ursachen.hunger || 0; s.zuf.s += versuch * 7919; const z = loeseZufall(s, art), wo = `${art} in Stufe ${st}`; assert.ok(z, `${wo} geht nicht`); assert.ok(!/undefined|NaN|\{/.test(zufallMeldung(s, z)), zufallMeldung(s, z));
    const dauer = bisEnde(s, z, 2600, () => { const ids = new Set(s.wesen.map((w) => w.id)); for (const k in z.rollen) assert.ok(ids.has(+k) || s.wesen.every((w) => w.id !== +k), wo); helfer = Math.max(helfer, z.helfer.length); assert.ok(z.phase >= 0 && z.phase <= 3); });
    gesund(s, wo); assert.ok(z.text && !/undefined|NaN|\{|  /.test(z.text), `${wo}: ${z.text}`); dabei = art === 'tiersturz' || z.opfer.length || ['hausbrand', 'raketenfehlstart'].includes(art); if (versuch === 2) assert.ok(dabei, `${wo} ohne Beteiligte`); if (!ZUFAELLE[art].hilf) helfer = 1; else if (versuch === 2) assert.ok(helfer > 0, `${wo} ohne Helfer`); assert.ok(dauer > 60 && dauer < 2000, `${wo} dauert ${dauer}`); assert.ok(s.menschen + (s.zaehler.ursachen.hunger || 0) - hunger > n * 0.8, `${wo}: ${n} -> ${s.menschen}`);
    for (let i = 0; i < 8; i++) s.schritt(); for (const w of s.wesen) assert.ok(!w.re?.zufall || s.takt <= w.re.ab + 12 || s.welt.h(w.x, w.z) - s.welt.meer <= 0.6, `${wo}: jemand bleibt hängen`);      // wer gerade vor dem Hochwasser flieht, vergisst den Rest später
  } }
  t.diagnostic(`${ZUFALL_ARTEN.length} Arten`);
});

test('der Ausgang hängt von den Helfern ab: Feuer, Verschüttete, Schiffbrüchige', (t) => {
  // Gleiches Unglück, einmal mit allen Nachbarn, einmal sind alle zu krank zum Helfen
  const brand = [0, 0], lauf = (art, st, allein) => { let aus = { tot: 0, teil: 0, gut: 0 }, haeuser = 0, dauer = 0, tote = 0; for (let i = 0; i < (art === 'hausbrand' ? 32 : 16); i++) { const s = lade(st); s.zuf.s += i * 7919; s.zuf.aera = { z: s.zeitalter, menschen: 1e5, geb: 0, tote: 0 }; const z = loeseZufall(s, art); if (allein) { z.hilf = 0; z.wagen.push({ art: 'feuerwehr', x: 90, z: 90, px: 90, pz: 90, hx: 90, hz: 90, r: 0, da: false, ab: 1e9, st: 0 }); } dauer += bisEnde(s, z); aus[z.ausgang]++; haeuser += z.haeuser; tote += z.tote.length; } return { aus, haeuser, dauer, tote }; };
  for (const [art, st] of [['hausbrand', 1], ['hausbrand', 3], ['grubenunglueck', 3], ['schiffbruch', 2], ['astbruch', 2]]) { const mit = lauf(art, st, false), ohne = lauf(art, st, true); t.diagnostic(`${art} (${st}): mit Helfern ${JSON.stringify(mit.aus)}, ${mit.haeuser} Häuser; ohne ${JSON.stringify(ohne.aus)}, ${ohne.haeuser} Häuser`); t.diagnostic(`Tote mit Helfern ${mit.tote}, ohne ${ohne.tote}`); assert.ok(mit.tote < ohne.tote || mit.tote === ohne.tote && mit.aus.gut > ohne.aus.gut, `${art}: Helfer ändern nichts`);      /* seit große Unglücke Opfer fordern, zählt, wie viele überleben */ if (art === 'hausbrand') { brand[0] += mit.haeuser; brand[1] += ohne.haeuser; } }
  // Beide Zeiten zusammen: Zwischen den Strohdächern eines Dorfs rettet das Löschen nur etwa jedes fünfte Haus (8 Welten, 128 Brände), das geht in 16 Würfen unter
  assert.ok(brand[1] > brand[0] * 1.2, `Ohne Löschen müssen mehr Häuser brennen: ${brand}`);
});

test('abgebrannte Häuser werden wieder aufgebaut', () => {
  const s = lade(2), z = loeseZufall(s, 'hausbrand'); z.hilf = 0; const id = z.b, b = () => s.voelker.flatMap((v) => v.haeuser).find((h) => h.id === id); let tief = 1; while (s.zufaelle.includes(z)) { s.schritt(); tief = Math.min(tief, b()?.bau ?? 1); } assert.ok(z.haeuser >= 1); assert.ok(tief < 0.5); for (let i = 0; i < 2500 && b() && b().bau < 1; i++) s.schritt(); assert.ok(b()?.bau >= 1, 'Das Haus bleibt eine Ruine');
});

test('Gott kann helfen: Regen löscht, Heilung heilt, Licht rettet, Blitz zündet', () => {
  { const ohne = lade(1), mit = lade(1); const f = (s, regen) => { const z = loeseZufall(s, 'hausbrand'); z.hilf = 0; while (z.phase < 2) s.schritt(); for (let i = 0; i < 60; i++) s.schritt(); if (regen) s.ereignis('regen'); bisEnde(s, z); return z; }; const a = f(ohne, false), b = f(mit, true); assert.ok(a.haeuser >= 1); assert.equal(b.haeuser, 0, 'Regen löscht nicht'); assert.equal(b.gott, 'regen'); }
  { const s = lade(3), z = loeseZufall(s, 'grubenunglueck'); z.hilf = 0; s.zuf.aera = { z: s.zeitalter, menschen: 1e5, geb: 0, tote: 0 }; while (z.phase < 2) s.schritt(); s.schritt(); const vorher = z.tote.length; s.ereignis('engel', z.x, z.z); bisEnde(s, z); assert.equal(z.tote.length, vorher, 'nach dem Licht stirbt noch jemand'); assert.equal(z.gott, 'licht'); }
  { const s = lade(2), z = loeseZufall(s, 'astbruch'); z.hilf = 0; while (z.phase < 2) s.schritt(); const i = z.opfer[0]; for (let k = 0; k < 20; k++) s.schritt(); assert.ok(z.rollen[i].not > 0); s.ereignis('heilung'); for (let k = 0; k < 40; k++) s.schritt(); assert.ok(z.phase === 3 || z.rollen[i].stabil); assert.equal(z.gott, 'heilung'); }
  { let n = 0; for (let i = 0; i < 8; i++) { const s = lade(1), v = s.voelker.reduce((a, b) => (b.pop > a.pop ? b : a)), h = v.haeuser.find((b) => b.typ === 'haus' && b.bau >= 1); for (const o of s.voelker) { o.andacht = 0; o.naechsteAndacht = s.takt + 500; } s.zuf.s += i * 104729; s.ereignis('blitz', h.x + 4.4, h.z); for (let k = 0; k < 12; k++) s.schritt(); if (s.zufaelle.some((z) => z.art === 'hausbrand')) n++; } assert.ok(n >= 2, `nur ${n} von 8 Blitzen zünden`); }
});

test('Speichern und Laden mitten im Unglück, gleiche Saat ergibt dieselbe Geschichte', () => {
  for (const [art, st, wann] of [['hausbrand', 3, 160], ['schiffbruch', 3, 110], ['flugzeugabsturz', 5, 60], ['grubenunglueck', 4, 60], ['kuhflucht', 2, 40], ['notwasserung', 5, 180]]) {
    const a = lade(st), z = loeseZufall(a, art); for (let i = 0; i < wann; i++) a.schritt(); const json = a.sichern(), b = Simulation.laden(json), y = b.zufaelle.find((q) => q.id === z.id); assert.ok(y, `${art} geht beim Laden verloren`); assert.equal(b.zuf.s, a.zuf.s); assert.equal(Simulation.laden(json).sichern(), b.sichern()); bisEnde(b, y); gesund(b, art); assert.ok(y.text); assert.ok(JSON.stringify(y).length < 9000, `${art} belegt ${JSON.stringify(y).length} Zeichen`);
  }
  const f = () => { const s = lade(3); s.zuf.klein = s.zuf.gross = s.zuf.fahrtAb = 0; for (let i = 0; i < 700; i++) s.schritt(); return s.sichern(); }; assert.equal(f(), f());
});

test('Zufälle würfeln aus einem eigenen Strom: Die Welt selbst zieht dieselben Zahlen', () => {
  const s = lade(2), vor = s.z.s; s.zuf.klein = 0; const q = s.zuf.s; s.takt = Math.ceil(s.takt / 10) * 10; for (const v of s.voelker) v.andacht = 0; zufallsTakt(s); assert.equal(s.z.s, vor); assert.notEqual(s.zuf.s, q);
});

test('alte Spielstände laden und laufen mit Zufällen weiter', () => {
  const s = Simulation.laden(JSON.parse(readFileSync(new URL('./alt-v2.json', import.meta.url), 'utf8'))); assert.deepEqual(s.zufaelle, []); for (let i = 0; i < 1500; i++) s.schritt(); gesund(s); assert.ok(s.zuf.n > 0, 'Es geschieht nichts');
  const d = JSON.parse(stand[3]); delete d.zufaelle; delete d.fahrten; delete d.zuf; const a = Simulation.laden(JSON.stringify(d)); for (let i = 0; i < 1500; i++) a.schritt(); gesund(a); assert.ok(a.zuf.n > 0);
});

test('Fahrten: echte Mitreisende steigen ein, reisen stetig und kommen zurück', (t) => {
  // Wächst zwischen Plan und Start ein Haus in die Flugbahn, sagt das Spiel den Flug ab („Dann eben morgen“). Das ist gewollt und hängt an der Welt: Dann zählt ein zweiter Versuch mit anderen Leuten
  for (const [art, st] of [['boot', 2], ['segler', 3], ['ballon', 4], ['luftschiff', 4], ['dampfer', 4], ['frachter', 5], ['flugzeug', 5], ['gleiter', 7], ['bahn', 5]]) for (let versuch = 0; versuch < 3; versuch++) {
    const s = lade(st), v = s.voelker.reduce((a, b) => (b.pop > a.pop ? b : a)); s.zuf.s += versuch * 7919; s.zuf.fahrtAb = 0; s.zuf.plan = { mittel: art, art: '', bis: 1e9 }; let f = null; for (let i = 0; i < 3000 && !f; i++) { s.zuf.gross = 1e9; s.schritt(); f = s.fahrten.find((q) => q.art === art && !q.durch) || null; } assert.ok(f, `${art} fährt nie`); s.zuf.fahrtAb = 1e9; assert.ok(f.an.length >= 1 && f.an.length <= MITTEL[art].plaetze); void v;
    const n = f.an.length, an0 = [...f.an]; let weg = 0, sprung = 0, a = null; const t0 = s.takt; while (s.fahrten.includes(f) && s.takt < t0 + 4000) { s.schritt(); for (let k = 0; k < 2; k++) { const o = fahrtOrt(s, f, s.takt + k / 2, {}); if (o.teil !== 'wartet' && a && a.teil === o.teil) sprung = Math.max(sprung, Math.hypot(o.x - a.x, o.z - a.z)); a = o; weg = Math.max(weg, Math.hypot(o.x, o.z)); } for (const i of f.an) { const w = s.wesen.find((q) => q.id === i); if (w && s.takt > f.ab + 5 && s.fahrten.includes(f)) assert.ok(w.tempo === 0 && w.e > 0.3, `${art}: ${w.tempo} ${w.e} ${s.takt - f.ab} ${JSON.stringify(w.re)}`); } }
    if (versuch < 2 && !s.fahrten.includes(f) && s.takt < f.ab + f.ganz && an0.some((i) => /Haus im Weg/.test(s.wesen.find((q) => q.id === i)?.sagt?.text || ''))) continue;
    assert.ok(!s.fahrten.includes(f), `${art} kommt nie an`); assert.ok(s.takt >= f.ab + f.ganz, `${art} fährt ohne die Leute nicht los`); if (['segler', 'dampfer', 'frachter', 'flugzeug', 'gleiter', 'luftschiff'].includes(art) && !f.rund) assert.ok(weg > 110, `${art} kommt nur ${weg} m weit`); assert.ok(sprung < MITTEL[art].tempo * 1.2, `${art} springt ${sprung}`); gesund(s, art); t.diagnostic(`${art}: ${n} an Bord, bis ${weg.toFixed(0)} m, ${f.ganz} Takte`); break;
  }
});

test('der Sinkflug ist stetig und endet dort, wo geholfen wird', () => {
  for (const art of ['flugzeugabsturz', 'notwasserung']) { const s = lade(5), z = loeseZufall(s, art); let a = null; for (let t = z.flug.ab; t <= z.flug.ab + z.flug.T + z.flug.Tr; t += 0.5) { const o = sturzOrt(z.flug, t, {}); if (a) assert.ok(Math.hypot(o.x - a.x, o.z - a.z) < 1.1 && Math.abs(o.y - a.y) < 0.6, `${art} springt`); a = o; } assert.ok(Math.hypot(a.x - z.x, a.z - z.z) < 0.1); }
});

// Ganze Weltläufe: Häufigkeit, Mischung, Todesanteil, Vollendung. Die Weltläufe sind empfindlich: Jede kleine Störung lässt Völker anders lernen,
// auch ohne Zufälle streut die Vollendung über die Startwerte 1 bis 12 von 16.400 bis 24.900 Takte.
// Neun statt sechs Startwerte: Wer bei einem Unglück gerade daneben steht, ist Zufall. Der mittlere Todesanteil einer Welt streut von 0,08 bis 0,7 % (alter Gang 0,18 bis 0,61 %), sechs Welten trafen die Grenze von 0,3 % nur mit Glück
test('Häufigkeit, Mischung, Todesanteil und Vollendung über die Startwerte 1 bis 9', { timeout: 1500000 }, (t) => {
  const zahl = { u: 0, g: 0, k: 0 }, fertig = [], anteile = [], takte = { klein: [], gross: [] }; for (const saat of [1, 2, 3, 4, 5, 6, 7, 8, 9]) {
    const s = new Simulation(saat), da = new Set(), aera = {}; let klein = null, gross = null; while (!s.vollendet && s.takt < 34000) {
      s.schritt(); const a = aera[s.zeitalter] ??= { tote: zufallsTote(s), geb: s.zaehler.kinder || 0, m: s.menschen }; a.anteil = (zufallsTote(s) - a.tote) / Math.max(1, (s.zaehler.kinder || 0) - a.geb + a.m); assert.ok(s.zufaelle.filter((z) => z.gross).length <= 1, 'zwei große Unglücke zugleich');
      if (s.hoechstes >= 6) for (const z of s.zufaelle) if (!da.has(z.id)) { da.add(z.id); zahl[z.kl]++; assert.ok(!s.effekte.some((e) => e.typ === 'meteor')); if (z.gross) { if (gross) takte.gross.push(z.ab - gross); gross = z.ab; } else { if (klein) takte.klein.push(z.ab - klein); klein = z.ab; } }
    } assert.ok(s.vollendet, `Saat ${saat} wird nicht fertig`); fertig.push(s.vollendet.takt); anteile.push(...Object.entries(aera).filter(([z]) => z >= 6 && z <= 12).map(([, a]) => a.anteil)); assert.ok(!saetze(s).some((c) => /undefined|NaN|\{/.test(c)));
  }
  const m = (l) => l.reduce((a, b) => a + b, 0) / l.length, n = zahl.u + zahl.g + zahl.k; t.diagnostic(`Vollendung ${fertig.join(' ')}; klein alle ${m(takte.klein).toFixed(0)} Takte, groß alle ${m(takte.gross).toFixed(0)}; Unglück ${(zahl.u / n * 100).toFixed(0)} %, Glück ${(zahl.g / n * 100).toFixed(0)} %, Komik ${(zahl.k / n * 100).toFixed(0)} % von ${n}; höchster Todesanteil je Zeitalter ${(Math.max(...anteile) * 100).toFixed(2)} %`);
  // Seit 600 statt 270 Menschen auf der Insel leben und jeder doppelt so alt wird, geschieht öfter etwas, und große Unglücke fordern Opfer: im Mittel je Zeitalter 0,3 bis 2 von 100 Menschen, nie mehr als 2
  const tage = m(anteile); assert.ok(m(takte.klein) > 450 && m(takte.klein) < 1300, `klein alle ${m(takte.klein)}`); assert.ok(m(takte.gross) > 700 && m(takte.gross) < 2400, `groß alle ${m(takte.gross)}`); assert.ok(Math.max(...anteile) < 0.02); assert.ok(tage > 0.003, `nur ${(tage * 100).toFixed(2)} % Tote durch Zufälle je Zeitalter`); assert.ok(Math.abs(zahl.u / n - 0.45) < 0.1 && Math.abs(zahl.g / n - 0.3) < 0.1 && Math.abs(zahl.k / n - 0.25) < 0.1, JSON.stringify(zahl)); assert.ok(Math.min(...fertig) > 15500 && Math.max(...fertig) < 28000, fertig.join(' '));
});

test('alle Formen lassen sich bauen', async () => {
  const DREI = new URL('../public/vendor/three.module.js', import.meta.url).href; registerHooks({ resolve: (s, k, weiter) => (s === 'three' ? { url: DREI, shortCircuit: true } : weiter(s, k)) }); globalThis.matchMedia ||= () => ({ matches: false, addEventListener() {} });
  const { DETAIL, fuege } = await import('../public/welt/formen.js'), { ZFORMEN } = await import('../public/welt/zufallsformen.js'); for (const [k, f] of Object.entries(ZFORMEN)) for (const fern of [false, true]) { Object.assign(DETAIL, { k: fern ? 0.45 : 1, fern }); const g = fuege(f()); Object.assign(DETAIL, { k: 1, fern: false }); assert.ok(g.index.count > 0, `${k} leer`); assert.ok(g.attributes.position.array.every(Number.isFinite), k); assert.ok(g.index.count / 3 < 4000, `${k}: ${g.index.count / 3} Dreiecke`); }
});
