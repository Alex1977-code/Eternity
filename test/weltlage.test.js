import test from 'node:test';
import assert from 'node:assert/strict';
import { Simulation } from '../public/sim/simulation.js';
import { Raster, segAbstand, zieheMauer, setzeTore, innen, durchMauer, loseWege } from '../public/sim/grundriss.js';
import { bauplatz, vererbe } from '../public/sim/siedlung.js';
import { weltzeit, welt, besiedle, REGIONEN, ohneNamensvetter } from '../public/sim/weltreiche.js';
import { politik, STAATEN } from '../public/sim/politik.js';
import { QUELLEN } from '../public/sim/nahrung.js';

const laufe = (s, n) => { for (let i = 0; i < n; i++) s.schritt(); return s; };
const staende = new Map(), lauf = new Map();
// Stand eines Startwerts beim Eintritt in ein Zeitalter (10 Industrie, 12 Raumfahrt), jeder Lauf wird nur einmal gerechnet
function stand(saat, z) {
  let s = lauf.get(saat); if (!s) lauf.set(saat, s = new Simulation(saat));
  for (const q of [8, 9, 10, 12]) { if (q > z) break; if (staende.has(`${saat}-${q}`)) continue; while (s.hoechstes < q && s.takt < 34000) s.schritt(); while (s.takt % 10) s.schritt(); staende.set(`${saat}-${q}`, s.sichern()); }
  return Simulation.laden(staende.get(`${saat}-${z}`));
}
const kreuzt = (a, b, c, d) => { const k = (p, q, r) => (q[0] - p[0]) * (r[1] - p[1]) - (q[1] - p[1]) * (r[0] - p[0]); return k(a, b, c) * k(a, b, d) < 0 && k(c, d, a) * k(c, d, b) < 0; };

// ---------- Weltkriege ----------
// Eine Welt nur aus Reichen: jedes mit drei Ländern, alle miteinander im Krieg
function weltkrieg() {
  const s = new Simulation(3); s.voelker.length = 0; const w = s.erde; w.stufe = 5; w.naechstes = 9;
  for (let id = 1; id <= 8; id++) w.reiche.push({ id, name: `Reich${id}`, farbe: 0, volk: null, beziehung: {}, krieg: {}, muede: 0, staat: 'demokratie', halt: 0.9, ungleich: 0.2, seit: 0 });
  REGIONEN.forEach((r) => besiedle(s, r.i, 1 + r.i % 8, r.voll * 0.5)); for (const a of w.reiche) for (const b of w.reiche) if (a !== b) { a.krieg[b.id] = true; a.beziehung[b.id] = -1; } return s;
}
test('Weltkrieg: Jedes Land verliert je Schritt höchstens einmal gut ein Prozent, die Menschheit schrumpft nicht', () => {
  const s = weltkrieg(), vor = welt(s), summe = () => s.erde.reiche.reduce((n, a) => n + Object.values(a.kriegstote || {}).reduce((x, y) => x + y, 0), 0) / 2; weltzeit(s); const t = summe();
  assert.ok(t > 0, 'niemand fällt'); assert.ok(t / vor < 0.013, `${(100 * t / vor).toFixed(1)} % Tote in einem Schritt`); for (let i = 0; i < 5; i++) weltzeit(s); assert.ok(welt(s) > vor * 0.97, `${vor.toFixed(0)} -> ${welt(s).toFixed(0)} Mio.`);
});
test('Tote zählen für den Krieg, in dem sie gefallen sind', () => {
  const s = weltkrieg(), [a, b, c] = s.erde.reiche; weltzeit(s); for (const q of s.erde.reiche) for (const k in q.krieg) q.krieg[k] = false; a.krieg[b.id] = b.krieg[a.id] = a.krieg[c.id] = c.krieg[a.id] = true; a.kriegstote = { [b.id]: 2, [c.id]: 500 }; b.kriegstote = { [a.id]: 2 }; c.kriegstote = { [a.id]: 500 };
  a.beziehung[b.id] = b.beziehung[a.id] = 0.5; a.beziehung[c.id] = c.beziehung[a.id] = -1; s.chronik.length = 0; weltzeit(s); const z = s.chronik.find((q) => q.text.startsWith(`Frieden zwischen ${a.name} und ${b.name}`)); assert.ok(z, 'kein Frieden');
  const n = parseFloat(z.text.match(/kostete ([\d,.]+) Millionen/)[1].replace('.', '').replace(',', '.')); assert.ok(n >= 2 && n < 30, z.text); assert.equal(a.kriegstote[b.id], undefined); assert.ok(a.krieg[c.id] && a.kriegstote[c.id] >= 500);
  // Wer untergeht, wird mit seinen Toten gemeldet
  for (const r of s.erde.regionen) if (r.reich === c.id) r.reich = a.id; s.chronik.length = 0; weltzeit(s); assert.ok(s.chronik.some((q) => /verliert im Krieg gegen .* sein letztes Land.*Millionen/.test(q.text)), s.chronik.map((q) => q.text).join('|'));
});

// ---------- Mauern ----------
function mauernHeil(s, wo) {
  const H = s.voelker.flatMap((v) => v.haeuser), W = s.voelker.flatMap((v) => v.wege), M = s.voelker.flatMap((v) => v.mauern);
  for (const m of M) {
    for (const b of H) assert.ok(!durchMauer(m, b), `${wo}: Mauer durch ${b.typ} bei ${b.x}/${b.z}`); const da = m.punkte.map((p, i) => [p, m.punkte[(i + 1) % m.punkte.length], i]).filter(([, , i]) => !m.luecken?.includes(i));
    for (const [a, b] of da) { for (const w of W) if (kreuzt(a, b, w.a, w.b)) assert.ok(m.tore.some((j) => segAbstand(...m.punkte[j], ...w.a, ...w.b) < 1.2), `${wo}: Straße ohne Tor`); for (const n of M) if (n !== m) n.punkte.forEach((c, i) => assert.ok(!kreuzt(a, b, c, n.punkte[(i + 1) % n.punkte.length]), `${wo}: zwei Mauern kreuzen sich`)); }
    for (const j of m.tore) assert.ok(W.some((w) => segAbstand(...m.punkte[j], ...w.a, ...w.b) < 1.7), `${wo}: Tor ohne Straße`);
  }
  return M.length;
}
test('Stadtmauern laufen um alle Häuser herum, auch um die der Nachbarn, Tore stehen an Straßen', { timeout: 600000 }, (t) => {
  let n = 0; for (const saat of [1, 2, 7]) for (const z of [9, 10]) { const s = stand(saat, z); n += mauernHeil(s, `Saat ${saat}, Zeitalter ${z}`); for (let i = 0; i < 10; i++) { laufe(s, 100); mauernHeil(s, `Saat ${saat}, Takt ${s.takt}`); } }
  t.diagnostic(`${n} Ringe geprüft`); assert.ok(n > 5, `nur ${n} Ringe`);
});
test('Ein neuer Ring und ein neuer Bauplatz halten Abstand, eine Mauer aus alten Ständen mitten durch ein Haus verschwindet', () => {
  const s = stand(7, 9); let n = 0; for (const v of s.voelker) for (const o of v.orte) { if (o.ruine || o.zahl < 10) continue; const h = v.haeuser.filter((b) => b.ort === o.id && b.typ !== 'feld' && b.typ !== 'vieh' && b.typ !== 'hafen' && !b.ruine), r = zieheMauer(s.welt, o, h, v, new Raster(s), 3); if (!r) continue; n++; for (const b of s.voelker.flatMap((q) => q.haeuser)) if (!r.weg.includes(b)) assert.ok(!durchMauer(r.ring, b), `${o.name}: ${b.typ}`); assert.ok(h.filter((b) => innen(r.ring, b.x, b.z)).length >= h.length * 0.6, o.name); }
  assert.ok(n > 1, `nur ${n} Orte mit Ring`);
  const v = s.voelker.reduce((a, b) => (b.haeuser.length > a.haeuser.length ? b : a)), o = v.orte[0], b = v.haeuser.find((q) => q.ort === o.id && q.typ === 'haus'); v.mauern = [{ ort: o.id, punkte: Array.from({ length: 12 }, (_, i) => [b.x + Math.cos(i * 0.5236) * 9 + 9, b.z + Math.sin(i * 0.5236) * 9]), tore: [], stufe: 3 }]; laufe(s, 110); mauernHeil(s, 'alter Stand');
  const m = { ort: o.id, punkte: Array.from({ length: 16 }, (_, i) => [Math.round(Math.cos(i * 0.3927) * 800) / 100 + o.x, Math.round(Math.sin(i * 0.3927) * 800) / 100 + o.z]), tore: [], stufe: 2 }; v.mauern = [m]; const ra = new Raster(s);
  for (let i = 0; i < 80; i++) { const p = bauplatz(s, o.x, o.z, 4, 14, 3, false, 0.62, ra); if (p) assert.ok(!ra.mauerNah(p.x, p.z, 1.5), 'Bauplatz in der Mauer'); }
});
test('Lücken einer alten Mauer bleiben, wo sie sind, wenn ein Tor dazukommt', () => {
  const m = { ort: 1, punkte: Array.from({ length: 12 }, (_, i) => [Math.cos(i * 0.5236) * 10, Math.sin(i * 0.5236) * 10]), tore: [], stufe: 3, luecken: [5, 6] }, r = setzeTore(m, [{ a: [6, 2.4], b: [13, 2.4], art: 'strasse' }]); assert.equal(r.tore.length, 1); assert.equal(r.punkte.length, 13); assert.deepEqual(r.luecken, [6, 7]);
  const z = setzeTore(r, []); assert.equal(z.tore.length, 0); assert.deepEqual(z.luecken, [5, 6]); assert.equal(z.punkte.length, 12);
});

test('Straßenreste ohne Anschluss verschwinden, das Netz am Ort bleibt', () => {
  const w = (x, z, u, v) => ({ a: [x, z], b: [u, v], art: 'gasse' }), netz = [w(0, 0, 5, 0), w(5, 0, 10, 0), w(40, 40, 45, 40), w(45, 40, 45, 46), w(80, 0, 84, 0)], l = loseWege(netz, [[0, 3, 9], [82, 2, 3.4]]); assert.deepEqual([...l], [netz[2], netz[3]]);
});

// ---------- Länder ----------
test('In den Ländern wird kein Wildtier zum Menschen, und das zweite Volk heißt nicht wie ein fremdes Reich', () => {
  const h = stand(2, 12), da = h.erde.regionen.map((r, i) => (r ? i : -1)).filter((i) => i >= 0).slice(0, 4); let neu = 0;
  for (const i of da) { const o = new Simulation(700 + i, i, h), start = new Set(o.voelker.map((v) => v.id)); for (const v of o.voelker.slice(1)) assert.ok(!h.erde.reiche.some((r) => r.name === v.name)); for (let k = 0; k < 1200; k++) { if (k % 300 === 0) for (const w of o.wesen.filter((q) => q.volk < 0 && !q.art && q.zahm === undefined).slice(0, 3)) w.form = 5; o.schritt(); } for (const c of o.chronik) if (/entzündet seine Feuerstelle|hütet zum ersten Mal/.test(c.text)) neu++; assert.ok(o.voelker.filter((v) => !start.has(v.id)).every((v) => v.stufe > 2), 'Steinzeit im Land'); }
  assert.equal(neu, 0);
  const o = new Simulation(5, da[0], h); o.voelker[1].name = h.erde.reiche.find((r) => r.name !== o.voelker[0].name)?.name || 'X'; ohneNamensvetter(o); assert.ok(!h.erde.reiche.some((r) => r.name === o.voelker[1].name));
  // Stirbt ein Land aus, kommen Siedler
  for (const w of [...o.wesen]) if (w.volk >= 0) o.stirb(w, 'alter'); laufe(o, 400); assert.ok(o.menschen > 5, 'das Land bleibt leer'); assert.ok(o.voelker.every((v) => v.stufe > 3));
});
test('Wer in einer späten Zeit ein Volk wird, beginnt mit einer Ordnung dieser Zeit', () => {
  const s = stand(1, 12), v = s.voelker[0]; for (let i = 0; i < 20; i++) { v.staat = undefined; politik(s, v); assert.ok(STAATEN[v.staat].ab <= v.stufe && STAATEN[v.staat].bis >= v.stufe, v.staat); }
});

// ---------- Ruinen und Kleinstvölker ----------
const zwei = () => { for (const saat of [7, 1, 2]) { const s = stand(saat, 9); if (s.voelker.filter((v) => v.pop > 12).length > 1) return s; } assert.fail('nur ein Volk'); };
test('Erlischt ein Volk, stehen seine Häuser als Ruinen beim Nachbarn und verfallen langsam', () => {
  const s = laufe(zwei(), 1), gross = s.voelker.reduce((a, b) => (b.pop > a.pop ? b : a)), v = s.voelker.filter((q) => q !== gross).reduce((a, b) => (b.haeuser.length > a.haeuser.length ? b : a)), n = v.haeuser.filter((b) => b.typ !== 'feuer' && b.typ !== 'feld' && b.typ !== 'vieh').length, ids = new Set(v.haeuser.map((b) => b.id)), da = () => s.voelker.flatMap((q) => q.haeuser).filter((b) => ids.has(b.id)).length;
  for (const w of s.wesen) if (w.volk === v.id) s.stirb(w, 'alter'); laufe(s, 20);      // nach einem Takt: Neugeborene des letzten Schritts stehen dann schon in der Liste
  assert.ok(!s.voelker.includes(v)); assert.equal(da(), n); assert.ok(s.voelker.flatMap((q) => q.haeuser).filter((b) => ids.has(b.id)).every((b) => b.ruine)); assert.ok(s.chronik.some((c) => c.text.includes(`Die ${v.name} sind erloschen`)));
  for (const q of s.voelker) { const o = new Set(q.orte.map((x) => x.id)); for (const b of q.haeuser) assert.ok(o.has(b.ort)); assert.ok(!q.orte[0].ruine); } laufe(s, 1500); assert.ok(da() > n * 0.4, `${n} -> ${da()} nach 1500 Takten`); assert.doesNotThrow(() => laufe(Simulation.laden(s.sichern()), 20));
  const z = new Simulation(1); assert.equal(vererbe(z, v), null);
});
test('Ein Kleinstvolk schließt sich ab dem Mittelalter dem Nachbarn an, sein Dorf bleibt stehen', () => {
  const s = zwei(), v = s.voelker.reduce((a, b) => (b.pop < a.pop ? b : a)), bauten = v.haeuser.length; let k = 0; for (const w of s.wesen) if (w.volk === v.id && k++ > 5) s.stirb(w, 'alter'); const ids = new Set(v.haeuser.map((b) => b.id)); for (const o of s.voelker) { o.stufe = 3; o.wissen = Math.max(o.wissen, 720); }
  s.chronik.length = 0; for (let i = 0; i < 2500 && s.voelker.includes(v); i++) { const l = s.wesen.filter((w) => w.volk === v.id && !w.tot); if (l.length > 8) l.slice(8).forEach((w) => s.stirb(w, 'alter')); s.schritt(); } assert.ok(!s.voelker.includes(v), `${v.pop} Menschen bleiben allein`);
  assert.ok(s.chronik.some((c) => c.text.includes('schließen sich den')), s.chronik.map((c) => c.text).join('|')); assert.ok(!s.chronik.some((c) => c.text.includes(`Die ${v.name} sind erloschen`)), 'zwei widersprüchliche Meldungen'); const da = s.voelker.flatMap((q) => q.haeuser).filter((b) => ids.has(b.id)); assert.ok(da.length > bauten * 0.6 && da.some((b) => !b.ruine), `${bauten} -> ${da.length}`);
  for (const w of s.wesen) if (w.volk >= 0) assert.ok(s.volk(w.volk)?.orte.some((o) => o.id === w.heim));
});

// ---------- Politik ----------
// Dieselbe Lage, viele Würfe: Welche Ordnung entsteht daraus?
function wege(json, lage, n = 60) {
  const z = {}; for (let i = 0; i < n; i++) { const s = i % 10 ? null : Simulation.laden(json); if (s) wege.s = s; const q = wege.s, v = q.voelker.reduce((a, b) => (b.pop > a.pop ? b : a)); q.z.s = 1000 + i * 77; v.staat = 'demokratie'; v.gesetze = []; lage(v, q); v.seitStaat = 1000; const t = q.stirb; q.stirb = () => {}; for (let k = 0; k < 4000 && v.staat === 'demokratie'; k++) { lage(v, q); v.seitStaat = 1001; politik(q, v); } q.stirb = t; z[v.staat] = (z[v.staat] || 0) + 1; } return z;
}
test('Aus der Lage folgt die Ordnung: Not und Ungleichheit, Krieg, Glaube, Wissen', () => {
  const j = stand(2, 12); j.voelker.forEach((v) => { v.stufe = 5; }); const json = j.sichern(), ruhig = (v, s) => { v.ungleich = 0.1; v.nahrung = v.pop * 3; v.rueckhalt = 0.75; v.imKrieg = false; v.stimmung = 0.6; for (const w of s.wesen) if (w.volk === v.id && w.koennen) { w.angst = 0; w.glaube = 0.3; } };
  const R = wege(json, ruhig), N = wege(json, (v, s) => { ruhig(v, s); v.ungleich = 0.8; v.nahrung = 1; v.rueckhalt = 0.45; }), K = wege(json, (v, s) => { ruhig(v, s); v.imKrieg = true; v.rueckhalt = 0.5; for (const w of s.wesen) if (w.volk === v.id && w.koennen) w.angst = 0.7; }), G = wege(json, (v, s) => { ruhig(v, s); for (const w of s.wesen) if (w.volk === v.id && w.koennen) w.glaube = 0.95; }), A = wege(json, (v, s) => { ruhig(v, s); v.rueckhalt = 0.1; });
  const t = JSON.stringify({ R, N, K, G, A }), x = (z, k) => z[k] || 0; assert.ok(x(N, 'kommunismus') > 25 && x(N, 'kommunismus') > x(R, 'kommunismus') + 10, t); assert.ok(x(K, 'militaer') > 15 && x(K, 'militaer') > x(R, 'militaer') + 10, t); assert.ok(x(G, 'gottesstaat') > 25 && x(G, 'gottesstaat') > x(R, 'gottesstaat') + 10, t); assert.ok(x(A, 'anarchie') > 10 && !x(R, 'anarchie'), t);
});
test('Die Industrie reißt die Schere zwischen Reich und Arm auf, Gesetze und Kommunismus schließen sie', () => {
  const j = stand(2, 12), u = (staat, gesetze) => { const s = Simulation.laden(j.sichern()), v = s.voelker[0]; v.stufe = 4; v.staat = staat; v.gesetze = gesetze; v.ungleich = 0.3; v.rueckhalt = 1; v.seitStaat = 0; for (let i = 0; i < 25; i++) politik(s, v); for (let i = 0; i < 500; i++) { v.seitStaat = 0; politik(s, v); } return v.ungleich; };
  const d = u('demokratie', []), k = u('kommunismus', []), l = u('demokratie', ['landreform']), w = u('kapitalismus', []); assert.ok(d > 0.45 && w > d + 0.1 && k < d - 0.2 && l < d - 0.05 && l > 0.25, [d, k, l, w].join(' '));
});
test('Wehrpflicht bringt das Volk ans Schwert', () => {
  const s = stand(2, 9), v = s.voelker[0], k = () => { const l = s.wesen.filter((w) => w.volk === v.id && w.koennen && w.alter > 180 && w.alter < 700); return l.reduce((a, w) => a + w.koennen[5], 0) / l.length; }; v.seitStaat = 0; for (const w of s.wesen) if (w.koennen) w.koennen[5] = 0.1; v.gesetze = []; for (let i = 0; i < 60; i++) { v.seitStaat = 0; s.takt += 10; politik(s, v); } assert.ok(k() < 0.11); v.gesetze = ['wehrpflicht']; v.imKrieg = true; for (let i = 0; i < 60; i++) { v.seitStaat = 0; s.takt += 10; politik(s, v); } assert.ok(k() > 0.28, `${k()}`);
});

// ---------- Nahrung ----------
test('Ab der Industrie lebt man von Feldern, Vieh und Technik, und eine Missernte tut weiter weh', (t) => {
  const anteil = (s) => { let a = 0, n = 0; for (const v of s.voelker) if (v.pop >= 20) { const g = Object.values(v.speise).reduce((x, y) => x + y, 0.01); a += v.pop * ((v.speise.feld || 0) + (v.speise.vieh || 0) + (v.speise.technik || 0)) / g; n += v.pop; for (const k in v.speise) assert.ok(QUELLEN[k] && Number.isFinite(v.speise[k]), k); } return a / n; };
  const a = anteil(laufe(stand(2, 8), 600)), i = anteil(laufe(stand(2, 10), 600)), r = anteil(laufe(stand(2, 12), 600)); t.diagnostic(`Antike ${(a * 100).toFixed(0)} %, Industrie ${(i * 100).toFixed(0)} %, Raumfahrt ${(r * 100).toFixed(0)} %`); assert.ok(i > 0.5 && r > 0.5 && r >= a, `${a} ${i} ${r}`);
  // Wer wenig erntet, sucht mehr und hat trotzdem weniger. Ein einzelner Lauf schwankt, deshalb zählt das Mittel über drei Welten
  const vorrat = (ernte) => [1, 2, 7].reduce((a, saat) => { const s = stand(saat, 10); let n = 0, m = 0; for (let k = 0; k < 700; k++) { for (const v of s.voelker) { v.ernte = ernte; v.erntejahr = Math.floor((s.takt + 1) / 700); } s.schritt(); if (k > 200) for (const v of s.voelker) { n += v.nahrung / (v.pop + 1); m++; } } return a + n / m / 3; }, 0), gut = vorrat(1.2), schlecht = vorrat(0.1); t.diagnostic(`Vorrat je Kopf ${gut.toFixed(2)} nach guter, ${schlecht.toFixed(2)} nach schlechter Ernte`); assert.ok(schlecht < gut * 0.9, `${gut} gegen ${schlecht}`);
});
test('Auch zu den Sternen fliegt niemand mit leerem Magen: Leere Speicher und eine Missernte machen in jeder Zeit Hunger', (t) => {
  const not = (z, ernte) => [1, 2, 7].reduce((a, saat) => { const s = stand(saat, z); let n = 0, m = 0; for (const v of s.voelker) v.nahrung = 0; for (let k = 0; k < 700; k++) { for (const v of s.voelker) { v.ernte = ernte; v.erntejahr = Math.floor((s.takt + 1) / 700); } s.schritt(); for (const v of s.voelker) { m += v.pop; if (v.hungersnot || v.nahrung < v.pop * 0.4) n += v.pop; } } assert.ok(s.menschen > 200, `${s.menschen} Menschen`); return a + n / m / 3; }, 0);
  for (const z of [9, 12]) { const b = not(z, 0.08), g = not(z, 1.3); t.diagnostic(`Zeitalter ${z}: Mangel in ${(b * 100).toFixed(0)} % der Zeit nach einer Missernte, ${(g * 100).toFixed(0)} % nach guter Ernte`); assert.ok(b > 0.04 && b > g * 1.25, `Zeitalter ${z}: ${b} gegen ${g}`); }
});

test('Ein Ort, der ringsum am Wasser liegt, bekommt keine Mauer, aber auch keinen Absturz', () => {
  const s = new Simulation(3), insel = { ...s.welt, meer: 0, h: () => -1, neigung: () => 0, drin: () => true }, o = { id: 1, x: 0, z: 0, r: 6 }, v = { haeuser: [{ id: 1, x: 1, z: 1, typ: 'huette', ort: 1 }], wege: [] };
  assert.ok(!zieheMauer(insel, o, v.haeuser, v, new Raster(s), 3));
});

test('Hungerjahr: Schwache sterben zuerst, das Volk überlebt, Regen und Segen beenden die Not', { timeout: 600000 }, (t) => {
  // Wie viele verhungern, hängt stark vom Dorf ab (0 bis 60), weniger von der Zufallsfolge: Deshalb zählt die Summe über drei Welten mit je drei Folgen. Dass das Volk überlebt, gilt in jedem einzelnen Lauf
  const basen = [2, 1, 7].map((saat) => stand(saat, 8).sichern()), LAEUFE = 9, not = (tat) => Array.from({ length: LAEUFE }, (_, k) => {
    const s = Simulation.laden(basen[k % 3]); s.z.s = (s.z.s + 7919 * Math.floor(k / 3)) >>> 0; const v = s.voelker.slice().sort((a, b) => b.pop - a.pop)[0], id = v.id, erst = [], da = s.wesen.filter((w) => w.volk === id), alle = da.length, alte = da.filter((w) => w.alter / w.maxAlter > 0.75).length, st = s.stirb.bind(s); let mager = 0;
    s.stirb = (w, g) => { const vor = w.tot; st(w, g); if (g === 'hunger' && w.volk === id && w.tot && !vor) erst.push(w.alter / w.maxAlter); };
    for (let i = 0; i < 400; i++) { const jahr = Math.floor((s.takt + 1) / 700); if (i === 0) { v.erntejahr = jahr; v.ernte = 0.1; v.mager = 0.9; v.nahrung = 0; if (tat) s.ereignis(tat, v.x, v.z); } v.erntejahr = jahr; if (!tat) v.nahrung = Math.min(v.nahrung, v.pop * 0.1); s.schritt(); mager = v.mager; }
    if (!tat) assert.ok(erst.length < alle * 0.5, `Lauf ${k}: ${erst.length} von ${alle} verhungert`);
    return { tote: erst.length, alt: erst.filter((q) => q > 0.75).length, uebrig: s.wesen.filter((w) => w.volk === id).length, alle, alte, mager };
  }).reduce((a, b) => ({ tote: a.tote + b.tote, alt: a.alt + b.alt, uebrig: a.uebrig + b.uebrig, alle: a.alle + b.alle, alte: a.alte + b.alte, mager: Math.max(a.mager, b.mager) }));
  const ohne = not(null), regen = not('regen'), ernte = not('ernte'); t.diagnostic(JSON.stringify({ ohne, regen, ernte }));
  assert.ok(ohne.tote >= 3 * LAEUFE, `nur ${ohne.tote} Hungertote`); assert.ok(ohne.alt / ohne.tote > ohne.alte / ohne.alle * 1.2, `Alte: ${ohne.alt} von ${ohne.tote} Toten, ${ohne.alte} von ${ohne.alle} Menschen`);
  assert.ok(regen.mager < 0.5, `Regen: noch ${regen.mager}`); assert.equal(ernte.mager, 0); assert.ok(regen.tote < ohne.tote && ernte.tote <= regen.tote, JSON.stringify({ ohne, regen, ernte }));
});

test('Auch das letzte Volk kann aussterben: Danach richtet sich eine neue Menschheit auf und fängt von vorn an', () => {
  const s = stand(2, 8), leute = () => s.wesen.filter((w) => w.volk >= 0 && !w.tot), alt = new Set(s.voelker.map((v) => v.id));
  for (let k = 0; k < 30; k++) { for (const w of [...s.wesen, ...s.geboren]) if (w.volk >= 0 && !w.tot && alt.has(w.volk)) s.stirb(w, 'hunger'); s.schritt(); }
  assert.ok(!s.voelker.some((v) => alt.has(v.id))); let n = 0; while (leute().length < 2 && n++ < 8000) s.schritt(); laufe(s, 20);
  assert.ok(leute().length >= 2, 'niemand richtet sich auf'); assert.ok(s.voelker.every((v) => !alt.has(v.id) && !(v.stufe > 0)), 'das neue Volk kann schon alles'); assert.ok(s.chronik.some((c) => c.text.includes('Der letzte Mensch der Insel')) || n < 2, 'keine Chronikzeile'); Simulation.laden(s.sichern()).schritt();
});
