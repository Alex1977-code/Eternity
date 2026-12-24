import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { Simulation } from '../public/sim/simulation.js';
import { PLATZ, segAbstand, wegsuche, Raster } from '../public/sim/grundriss.js';
import { wachseZusammen, verlasse, spalteAb, hausVon, naechsterBau, ortVon, baustelle, reiseweg, brueckenHoehe } from '../public/sim/siedlung.js';

const laufe = (sim, n) => { for (let i = 0; i < n; i++) sim.schritt(); return sim; };
const ACKER = new Set(['feld', 'vieh']), gross = (s) => s.voelker.reduce((a, b) => (b.pop > a.pop ? b : a));
// Alles, was an einer Siedlung stimmen muss
function pruefe(sim, wo = '') {
  const ids = new Set(), W = sim.welt, alle = sim.voelker.flatMap((v) => v.haeuser);
  for (const v of sim.voelker) {
    const o = new Set(v.orte.map((q) => q.id)); assert.ok(v.orte.length > 0, `${wo}: ${v.name} ohne Ort`); assert.ok(v.orte[0].x === v.x && v.orte[0].z === v.z, `${wo}: Mitte von ${v.name}`);
    for (const q of v.orte) { assert.ok(!ids.has(q.id), `${wo}: Ort doppelt`); ids.add(q.id); assert.ok(q.name && !/undefined|NaN/.test(q.name), `${wo}: ${q.name}`); assert.ok(q.rang >= 0 && q.rang <= 5 && Number.isInteger(q.rang)); assert.ok(['ufer', 'acker', 'berg', 'wald', 'handel', 'heilig'].includes(q.art)); assert.ok(Array.isArray(q.teile)); }
    for (const b of v.haeuser) { assert.ok(o.has(b.ort), `${wo}: ${b.typ} in keinem Ort`); assert.ok(b.typ === 'hafen' || W.h(b.x, b.z) > 0.4, `${wo}: ${b.typ} im Wasser`); assert.ok(b.form >= 0 && b.form < 8 && b.hoch >= 0 && b.hoch <= 1 && Number.isFinite(b.rot), `${wo}: ${JSON.stringify(b)}`); }
    for (const s of v.wege) {
      assert.ok([...s.a, ...s.b].every(Number.isFinite) && s.stufe >= 0 && s.stufe <= 4 && ['gasse', 'strasse', 'bruecke'].includes(s.art), `${wo}: ${JSON.stringify(s)}`); assert.ok(s.zu || o.has(s.ort), `${wo}: Weg ohne Ort`);
      if (s.art !== 'bruecke') assert.ok(W.h((s.a[0] + s.b[0]) / 2, (s.a[1] + s.b[1]) / 2) > 0.25, `${wo}: Weg im Wasser`); for (const b of v.haeuser) if (!b.ruine) assert.ok(segAbstand(b.x, b.z, ...s.a, ...s.b) > PLATZ[b.typ] * 0.5, `${wo}: Weg durch ${b.typ}`);
    }
    for (const m of v.mauern) { assert.ok(o.has(m.ort) && m.punkte.length > 8 && m.tore.every((i) => m.punkte[i]), `${wo}: Mauer`); assert.ok(m.punkte.every((p) => W.h(...p) > 0.2), `${wo}: Mauer im Wasser`); }
  }
  for (const w of sim.wesen) if (w.volk >= 0) { const v = sim.volk(w.volk); assert.ok(v && ortVon(v, w.heim), `${wo}: ${w.name} ohne Heimatort`); if (w.haus) { const b = v.haeuser.find((h) => h.id === w.haus); assert.ok(b && b.ort === w.heim, `${wo}: ${w.name} wohnt in einem Haus, das es nicht gibt`); } }
  for (let i = 0; i < alle.length; i++) for (let k = i + 1; k < alle.length; k++) { const a = alle[i], b = alle[k]; assert.ok(Math.hypot(a.x - b.x, a.z - b.z) > (PLATZ[a.typ] + PLATZ[b.typ]) * 0.9, `${wo}: ${a.typ} steht in ${b.typ}`); }
  assert.ok(sim.voelker.reduce((n, v) => n + v.wege.length, 0) < 600, `${wo}: zu viele Wege`);
}
const zehn = (sim) => { while (sim.takt % 10 || sim.takt % 100 === 0) sim.schritt(); return sim; };      // Wohnhäuser werden alle 10 Takte neu verteilt, Geschosse fallen alle 100 danach
// Ein Lauf je Startwert, unterwegs werden Stände abgelegt
const welten = new Map(), AB = { antike: 8, industrie: 10, moderne: 11 };
function welt(saat, ziel) {
  let c = welten.get(saat); if (!c) welten.set(saat, c = { sim: new Simulation(saat), stand: {}, ab: {} });
  const s = c.sim; while (c.stand[ziel] === undefined && s.takt < 34000) { s.schritt(); if (s.takt % 200 === 10 && s.voelker.length) pruefe(s, `Saat ${saat}, Takt ${s.takt}`); for (const z in AB) if (!c.stand[z] && s.hoechstes >= AB[z] && s.takt % 10 === 0) { c.stand[z] = s.sichern(); c.ab[z] = s.takt; } }
  return c;
}
const lade = (saat, ziel) => Simulation.laden(welt(saat, ziel).stand[ziel]);

test('aus einer Feuerstelle werden mehrere Orte mit Rang, Namen und eigenem Grundriss', { timeout: 300000 }, (t) => {
  for (const saat of [1, 2, 3]) {
    const a = lade(saat, 'antike'), m = lade(saat, 'moderne'), orte = (s) => s.voelker.flatMap((v) => v.orte.filter((o) => !o.ruine)), haeuser = (s) => s.voelker.reduce((n, v) => n + v.haeuser.length, 0);
    assert.ok(orte(a).length >= 2 && orte(a).length <= 9, `Saat ${saat}: ${orte(a).length} Orte in der Antike`); assert.ok(orte(m).length >= 3 && orte(m).length <= 11, `Saat ${saat}: ${orte(m).length} Orte in der Moderne`);
    assert.ok(Math.max(...orte(m).map((o) => o.rang)) >= 3, 'keine Stadt'); assert.ok(haeuser(m) > 120 && haeuser(m) > haeuser(a), `${haeuser(a)} -> ${haeuser(m)} Gebäude`);
    assert.ok(new Set(orte(m).map((o) => o.name)).size === orte(m).length); assert.ok(new Set(orte(m).flatMap((o) => o.viertel)).size >= 4, `Muster ${orte(m).flatMap((o) => o.viertel)}`);
    // Die größeren Orte haben verschiedene Bauten. Bei sieben bis zehn davon je Welt darf ein Paar zufällig gleich sein
    const bild = orte(m).filter((o) => o.rang > 1).map((o) => JSON.stringify(m.voelker.flatMap((v) => v.haeuser).filter((b) => b.ort === o.id && b.typ !== 'haus' && !ACKER.has(b.typ)).map((b) => b.typ).sort())); assert.ok(new Set(bild).size >= bild.length - 1, `nur ${new Set(bild).size} verschiedene unter ${bild.length} Orten`);
    t.diagnostic(`Saat ${saat}: ${orte(a).length} Orte und ${haeuser(a)} Gebäude in der Antike, ${orte(m).length} und ${haeuser(m)} in der Moderne: ${orte(m).map((o) => `${o.name} (${o.rang})`).join(', ')}`);
  }
});

test('Häuser stehen an Wegen und blicken zum Weg', () => {
  const s = lade(2, 'moderne'); let n = 0, nah = 0, blick = 0;
  for (const v of s.voelker) for (const b of v.haeuser) if (b.typ === 'haus') {
    n++; let best = null, bd = 99; for (const w of v.wege) { const d = segAbstand(b.x, b.z, ...w.a, ...w.b); if (d < bd) { bd = d; best = w; } } if (bd > 2.6) continue; nah++;
    const vorn = segAbstand(b.x + Math.sin(b.rot) * 0.8, b.z + Math.cos(b.rot) * 0.8, ...best.a, ...best.b); if (vorn < bd) blick++;
  }
  assert.ok(nah / n > 0.85, `${nah} von ${n} Häusern an einem Weg`); assert.ok(blick / nah > 0.85, `${blick} von ${nah} blicken zum Weg`);
});

test('zwei Orte desselben Volks wachsen zusammen, niemand geht verloren', () => {
  let n = 0; for (const saat of [1, 2, 3]) {
    const s = lade(saat, 'antike'), v = s.voelker.filter((q) => q.orte.filter((o) => !o.ruine && !(o.ruhe > s.takt)).length > 1).sort((x, y) => y.pop - x.pop)[0]; if (!v) continue; const l = v.orte.filter((o) => !o.ruine && !(o.ruhe > s.takt)), [a, b] = l.flatMap((p, i) => l.slice(i + 1).map((q) => [p, q])).sort((p, q) => Math.hypot(p[0].x - p[1].x, p[0].z - p[1].z) - Math.hypot(q[0].x - q[1].x, q[0].z - q[1].z))[0];      // die nächsten Nachbarn: Orte an entgegengesetzten Ufern wachsen nie zusammen
    const mx = (a.x + b.x) / 2, mz = (a.z + b.z) / 2; a.r = b.r = 30;
    for (let i = 0; i < 8; i++) { const w = { typ: 'haus', rot: 0, stufe: 2, bau: 1, form: 0, hoch: 0.5 }; v.haeuser.push({ ...w, id: s.naechsteId++, ort: a.id, x: mx + i * 0.1, z: mz }, { ...w, id: s.naechsteId++, ort: b.id, x: mx + i * 0.1, z: mz + 3 }); }
    const leute = s.wesen.filter((w) => w.volk === v.id).map((w) => w.id), orte = v.orte.length, namen = [a.name, b.name], haeuser = v.haeuser.length; assert.ok(wachseZusammen(s, v)); n++;
    assert.equal(v.orte.length, orte - 1); assert.equal(v.haeuser.length, haeuser); assert.deepEqual(s.wesen.filter((w) => w.volk === v.id).map((w) => w.id), leute);
    const neu = v.orte.find((o) => [a.id, b.id].includes(o.id)); for (const x of namen) assert.ok(neu.name === x || neu.teile.includes(x), `${x} ist vergessen: ${JSON.stringify(neu)}`); assert.ok(s.wesen.some((w) => w.re?.art === 'jubel' || w.re?.art === 'herbei'), 'kein Fest');
    assert.match(s.chronik.at(-1).text, /zusammengewachsen/); for (const b of v.haeuser) assert.ok(ortVon(v, b.ort)); for (const w of s.wesen) if (w.volk === v.id) assert.ok(ortVon(v, w.heim)); v.haeuser.splice(-16); laufe(s, 400); zehn(s); pruefe(s, 'nach der Vereinigung');
  }
  assert.ok(n > 0); assert.ok([1, 2, 3].some((saat) => welt(saat, 'moderne').sim.zaehler.vereint > 0), 'von selbst wächst nie etwas zusammen');
});

// Zwei Völker, deren Orte sich berühren. Kleinstvölker zählen nicht, die schließen sich von selbst an. Niemand von den Charakteren ist alt: Geprüft wird, ob sie eine Vereinigung überstehen
// Genommen wird die erste Welt mit zwei großen und einem dritten Volk, denn die letzten zwei Völker bleiben absichtlich getrennt (siedlung.js nachbarvolk)
function nachbarn(bez) {
  const viele = (s, n) => s.voelker.filter((v) => v.pop > n).length; let s; for (const saat of [2, 3, 1]) { s = lade(saat, 'antike'); if (viele(s, 14) > 1 && viele(s, 4) > 2) break; }
  for (const w of s.wesen) if (w.char) w.alter = Math.min(w.alter, 400); while (s.voelker.filter((v) => v.pop > 14).length < 2 && s.takt < 30000) laufe(s, 10); let a = null, b = null, bd = 1e9; for (const v of s.voelker) for (const o of s.voelker) if (v.id < o.id && v.pop > 14 && o.pop > 14) for (const p of v.orte) for (const q of o.orte) { const d = Math.hypot(p.x - q.x, p.z - q.z); if (!p.ruine && !q.ruine && d < bd) { bd = d; a = [v, p]; b = [o, q]; } }
  const mx = (a[1].x + b[1].x) / 2, mz = (a[1].z + b[1].z) / 2, setze = () => { a[1].r = b[1].r = Math.max(30, bd); for (const [k, [v, o]] of [a, b].entries()) for (let i = 0; i < 8; i++) if (!v.haeuser.some((h) => h.id === -1 - i - k * 10)) v.haeuser.push({ id: -1 - i - k * 10, typ: 'schule', rot: 0, stufe: 7, bau: 1, form: 0, hoch: 0.5, ort: o.id, x: mx + i * 0.1, z: mz + k * 3 }); a[0].beziehung[b[0].id] = b[0].beziehung[a[0].id] = bez; a[0].staat = b[0].staat = 'rat'; a[0].stimmung = b[0].stimmung = 0.8; if (bez > 0) a[0].krieg[b[0].id] = b[0].krieg[a[0].id] = false;
    // Geprüft wird dieses Paar: Kein anderes vereinigt sich vorher, sonst geht einer der beiden in einem dritten Volk auf, mit dem er schon länger zusammenwächst
    for (const v of s.voelker) for (const k in v.eintracht) if (v !== a[0] || +k !== b[0].id) v.eintracht[k] = Math.min(0, v.eintracht[k]); };
  setze(); return { s, a: a[0], b: b[0], oa: a[1], ob: b[1], setze };
}
test('zwei Völker, die sich lange gut vertragen, vereinigen sich friedlich', () => {
  const { s, a, b, setze } = nachbarn(0.8); if (s.voelker.filter((v) => v.pop > 4).length < 4) { a.stufe = b.stufe = 6; a.wissen = b.wissen = 3100; } const namen = [a.name, b.name], chefs = s.wesen.filter((w) => w.char && [a.id, b.id].includes(w.volk)).map((w) => w.id);
  for (const w of s.wesen) if (chefs.includes(w.id)) w.alter = Math.min(w.alter, 400);      // geprüft wird, ob sie die Vereinigung überstehen, nicht ihr hohes Alter
  let vor = null, tode = 0; for (let i = 0; i < 3000 && s.voelker.includes(a) && s.voelker.includes(b); i++) { setze(); vor = new Set(s.wesen.filter((w) => [a.id, b.id].includes(w.volk)).map((w) => w.id)); tode = s.zaehler.tode; s.schritt(); }
  const da = s.voelker.filter((v) => v === a || v === b); assert.equal(da.length, 1, 'sie bleiben getrennt'); const v = da[0], nach = s.wesen.filter((w) => w.volk === v.id); assert.ok(nach.length >= vor.size - (s.zaehler.tode - tode), `${vor.size} Menschen vorher, ${nach.length} nachher`);
  for (const w of s.wesen) if (w.volk >= 0) assert.ok(s.volk(w.volk) && ortVon(s.volk(w.volk), w.heim)); assert.ok(chefs.some((id) => nach.some((w) => w.id === id && w.char)), 'Charaktere fehlen'); assert.ok(nach.filter((w) => w.char?.rolle === 'fuehrung').length <= 1);
  assert.ok(s.chronik.some((c) => c.text.includes('vereinigen sich') && namen.every((n) => c.text.includes(n)))); for (const o of s.voelker) assert.ok(!Object.keys(o.beziehung).some((k) => !s.volk(+k)), 'Beziehung zu einem Volk, das es nicht mehr gibt');
  v.haeuser = v.haeuser.filter((h) => h.id > 0); laufe(s, 400); zehn(s); pruefe(s, 'nach der Vereinigung zweier Völker'); assert.doesNotThrow(() => Simulation.laden(s.sichern()));
});
test('verfeindete Völker teilen sich die Stadt', () => {
  const { s, a, b, oa, ob, setze } = nachbarn(-0.4); for (let i = 0; i < 200; i++) { setze(); s.schritt(); } assert.ok(s.voelker.includes(a) && s.voelker.includes(b)); assert.ok(a.orte.concat(b.orte).some((o) => o.geteilt)); assert.ok(s.chronik.some((c) => c.text.includes('Grenze')), 'keine Grenze'); assert.ok(oa && ob);
});

test('ein Ort wird zur Ruine oder macht sich selbstständig, seine Menschen bleiben', () => {
  const s = lade(3, 'industrie'), v = s.voelker.find((q) => q.orte.filter((o) => !o.ruine).length > 1), o = v.orte.filter((q) => !q.ruine)[1], n = v.pop, leute = s.wesen.filter((w) => w.volk === v.id).length; assert.ok(verlasse(s, v, o)); assert.ok(o.ruine);
  assert.equal(s.wesen.filter((w) => w.volk === v.id).length, leute); assert.ok(s.wesen.every((w) => w.volk !== v.id || w.heim !== o.id)); zehn(laufe(s, 20)); pruefe(s, 'mit Ruine'); laufe(s, 3000); zehn(s); pruefe(s, 'lange nach der Ruine'); assert.ok(n > 0);
  const t = lade(3, 'industrie'), w = t.voelker.find((q) => q.orte.filter((x) => !x.ruine).length > 1), p = w.orte.filter((x) => !x.ruine)[1], weg = t.wesen.filter((x) => x.volk === w.id && x.heim === p.id).length, alle = t.wesen.filter((x) => x.volk === w.id).length, neu = spalteAb(t, w, p);
  assert.equal(t.wesen.filter((x) => x.volk === neu.id).length, weg); assert.equal(t.wesen.filter((x) => x.volk === w.id).length, alle - weg); laufe(t, 300); zehn(t); pruefe(t, 'nach der Abspaltung');
});

test('jeder Mensch hat ein Zuhause: Haus, Familie, nächster Markt', (t) => {
  const s = lade(1, 'moderne'); zehn(laufe(s, 100)); const m = s.wesen.filter((w) => w.volk >= 0), mit = m.filter((w) => hausVon(s, w)); t.diagnostic(`${mit.length} von ${m.length} Menschen wohnen in einem Haus`); assert.ok(mit.length / m.length > 0.9);
  for (const w of mit) assert.equal(hausVon(s, w).ort, w.heim); const v = gross(s), b = s.voelker.flatMap((q) => q.haeuser).find((h) => h.typ === 'haus' && m.some((w) => w.haus === h.id)), bewohner = m.filter((w) => w.haus === b.id);
  for (const q of s.voelker) q.haeuser = q.haeuser.filter((h) => h !== b); assert.equal(hausVon(s, bewohner[0]), null); zehn(laufe(s, 1)); for (const w of bewohner) if (!w.tot) assert.ok(w.haus !== b.id);
  for (const typ of ['schule', 'markt', 'tempel', 'brunnen']) for (const w of m.slice(0, 40)) { const h = naechsterBau(s, w, typ), f = naechsterBau(s, w, typ, true); if (h) assert.ok(h.typ === typ && h.ort === w.heim && h.bau >= 1); if (f) assert.equal(f.typ, typ); } assert.ok(v.haeuser.some((h) => h.typ === 'schule')); const q = baustelle(v); if (q) assert.ok(q.bau < 1);
});

test('Wege verbinden die Orte, und Reisende nehmen sie', () => {
  const s = lade(1, 'moderne'); let reisen = 0, paare = 0, da = 0; for (const v of [s, lade(2, 'moderne'), lade(3, 'moderne')].flatMap((q) => q.voelker)) {      // mehrere Welten, denn seit mehrere Völker die Insel teilen, hat jedes nur noch wenige Orte
    const l = v.orte.filter((o) => !o.ruine); for (const o of l.slice(1)) { paare++; const p = reiseweg(v, l[0], o); if (p) { da++; const e = p.at(-1); assert.ok(Math.hypot(e[0] - o.x, e[1] - o.z) < Math.hypot(l[0].x - o.x, l[0].z - o.z)); } } }
  assert.ok(da / paare >= 0.6, `${da} von ${paare} Orten am Wegenetz`); for (let i = 0; i < 600; i++) { s.schritt(); reisen += s.wesen.filter((w) => w.pfad).length; } assert.ok(reisen > 100, `${reisen} Schritte auf Reisen`);
  // Über einen Fluss führt eine Brücke
  // Steht am Ziel gerade ein Haus oder endet dort der Schauplatz, gibt es keinen Weg: drei Welten
  const [o, l] = [1, 2, 3].map((saat) => { const q = new Simulation(1000, 0, lade(saat, 'moderne')); return [q, wegsuche(q.welt, new Raster(q), 0, 24, 0, 64, 12)]; }).find(([, w]) => w?.some((p) => p[2])) || []; assert.ok(l, 'keine Brücke über den Fluss'); const v = o.voelker[0], i = l.findIndex((p) => p[2]); v.wege.push({ a: [l[i - 1][0], l[i - 1][1]], b: [l[i][0], l[i][1]], stufe: 1, art: 'bruecke', ort: v.orte[0].id }); assert.ok(brueckenHoehe(o, (l[i - 1][0] + l[i][0]) / 2, (l[i - 1][1] + l[i][1]) / 2) > 0); assert.equal(brueckenHoehe(o, v.x, v.z), null);
});

test('Andacht: Ferne Orte haben ihren eigenen Altar', () => {
  const s = lade(1, 'moderne'), v = s.voelker.reduce((a, b) => (b.orte.length > a.orte.length ? b : a)); assert.ok(v.orte.length > 1); v.naechsteAndacht = s.takt; v.andacht = 0; s.effekte.length = 0; for (const w of s.wesen) if (w.volk === v.id) w.glaube = 1; s.zuf.gross = s.zuf.klein = 1e9; s.zufaelle = []; for (let i = 0; i < 520 && !(v.andacht > 0); i++) s.schritt();      // gebetet wird einmal am Tag (480 Takte) zur festen Stunde, nur ein Unglück verschiebt sie. Gemessen wird die Andacht, deshalb auch kein kleines Unglück, das sie zufällig gerade verschiebt
  assert.ok(v.andacht > 0, 'keine Andacht'); assert.equal(v.altar.x, v.altaere[0].x); assert.equal(v.altar.ort, v.altaere[0].ort); const wo = new Set(); let hoch = 0; for (let i = 0; i < 120; i++) { s.schritt(); let n = 0; for (const w of s.wesen) if (w.volk === v.id && w.betet) { n++; const a = v.altaere.reduce((p, q) => (Math.hypot(q.x - w.x, q.z - w.z) < Math.hypot(p.x - w.x, p.z - w.z) ? q : p)); wo.add(a.ort); } hoch = Math.max(hoch, n); }
  assert.ok(hoch / v.pop > 0.3, `${hoch} von ${v.pop} beten`); assert.ok(wo.size > 1, 'alle beten am selben Altar');
});

test('Katastrophen: Häuser, Wege und Mauern bleiben in Ordnung, das Leben geht weiter', { timeout: 300000 }, () => {
  for (const typ of ['meteor', 'beben', 'tsunami', 'vulkan', 'flut', 'erdrutsch', 'tornado', 'erdfall']) { const s = lade(2, 'industrie'), v = gross(s); s.ereignis(typ, v.x, v.z); laufe(s, 400); zehn(s); pruefe(s, typ); laufe(s, 1200); zehn(s); pruefe(s, `${typ} danach`); assert.ok(s.menschen > 0, typ); }
});

test('steigt das Meer, steht außer Hafen und Brücken nichts darin; Überflutetes wird aufgegeben und höher neu gebaut', () => {
  const nass = (s) => { const p = s.erwaermung * 1.7, h = (q) => s.welt.h(q[0], q[1]) < p, l = []; for (const v of s.voelker) { for (const b of v.haeuser) if (b.typ !== 'hafen' && h([b.x, b.z])) l.push(b.typ); for (const w of v.wege) if (w.art !== 'bruecke' && (h(w.a) || h(w.b))) l.push('Weg'); for (const m of v.mauern) if (m.punkte.some(h)) l.push('Mauer'); } return l; };
  for (const saat of [1, 2, 3]) { const c = welt(saat, 'moderne'), s = Simulation.laden(c.stand.moderne); assert.deepEqual(nass(s), [], `Saat ${saat}, zu Beginn der Moderne`); laufe(s, 1500); zehn(s); assert.deepEqual(nass(s), [], `Saat ${saat}, 1500 Takte später`); pruefe(s, `Saat ${saat}, warm`); }
  // Mehr Wärme, als die Zeit von selbst bringt: Gott schickt einen Klimawandel
  const s = lade(2, 'moderne'), n = s.voelker.reduce((a, v) => a + v.haeuser.length, 0); for (let i = 0; i < 1500; i++) { s.erwaermung = 1; s.schritt(); } zehn(s); assert.deepEqual(nass(s), []); pruefe(s, 'nach dem Anstieg'); assert.ok(s.voelker.reduce((a, v) => a + v.haeuser.length, 0) > n * 0.7, 'nicht wieder aufgebaut'); assert.ok(s.chronik.some((c) => c.text.includes('zahlt keine Miete')) || s.voelker.every((v) => !v.nassAb), 'keine Chronikzeile');
});
test('Speichern und Laden erhält die Siedlungen, alte Stände bekommen ihren ersten Ort', () => {
  const s = lade(3, 'moderne'), json = s.sichern(), b = Simulation.laden(json); assert.deepEqual(JSON.parse(b.sichern()), JSON.parse(json)); for (const [i, v] of s.voelker.entries()) { assert.deepEqual(b.voelker[i].orte, v.orte); assert.deepEqual(b.voelker[i].wege, v.wege); assert.deepEqual(b.voelker[i].mauern, v.mauern); } zehn(laufe(b, 300)); pruefe(b, 'geladen');
  // Version 3 ohne Orte
  const d = JSON.parse(json); for (const v of d.voelker) { for (const k of ['orte', 'wege', 'mauern', 'altaere', 'bauten', 'betten', 'eintracht', 'narben', 'fest']) delete v[k]; for (const h of v.haeuser) { delete h.ort; delete h.form; delete h.hoch; } } for (const w of d.wesen) { delete w.heim; delete w.haus; delete w.pfad; }
  for (let k = 0; k < 60; k++) laufe(Simulation.laden(JSON.stringify({ ...d, takt: d.takt - d.takt % 600 + k * 10 - 1 })), 2);      // in jeder Phase der Siedlungspflege
  const a = Simulation.laden(JSON.stringify(d)), bauten = (v) => v.haeuser.filter((b) => b.typ !== 'feld' && b.typ !== 'vieh').length, n = new Map(a.voelker.map((v) => [v.id, bauten(v)]));      /* Äcker weichen Straßen und Mauern */ laufe(a, 10); a.voelker.forEach((v) => { assert.ok(v.orte.length === 1 && bauten(v) >= (n.get(v.id) ?? 0) - 2, `${n.get(v.id)} -> ${bauten(v)}`); }); laufe(a, 1500); zehn(a); for (const v of a.voelker) { assert.ok(v.orte.length >= 1 && (v.wege.length > 0 || v.pop < 15), `${v.name}: ${v.pop} Menschen ohne Weg`); for (const b of v.haeuser) assert.ok(ortVon(v, b.ort)); } assert.ok(a.menschen > 50);
  const alt = Simulation.laden(JSON.parse(readFileSync(new URL('./alt-v2.json', import.meta.url), 'utf8'))), vor = alt.voelker.reduce((x, v) => x + v.haeuser.length, 0); zehn(laufe(alt, 2500)); assert.ok(alt.voelker.every((v) => v.orte.length) && alt.voelker.reduce((x, v) => x + v.haeuser.length, 0) >= vor); for (const w of alt.wesen) if (w.volk >= 0) assert.ok(ortVon(alt.volk(w.volk), w.heim));
});

test('auf den Kontinenten stehen gleich gewachsene Städte mit mehreren Orten', { timeout: 300000 }, (t) => {
  const h = welt(1, 'moderne').sim, da = h.erde.regionen.map((r, i) => (r ? i : -1)).filter((i) => i >= 0), orte = [], ms = [];
  for (const i of da) { const t0 = performance.now(), o = new Simulation(1000 + i, i, h); ms.push(performance.now() - t0); pruefe(o, o.ortsname); orte.push(o.voelker.reduce((n, v) => n + v.orte.length, 0)); assert.ok(o.voelker.every((v) => v.staat || v.stufe < 1 || v !== o.voelker[0])); if (i % 4 === 0) { laufe(o, 400); zehn(o); pruefe(o, `${o.ortsname} später`); const c = Simulation.laden(o.sichern(), h); assert.deepEqual(c.voelker[0].orte, o.voelker[0].orte); } }
  t.diagnostic(`${da.length} Länder, Orte ${orte.join(' ')}, Aufbau im Mittel ${(ms.reduce((a, b) => a + b, 0) / ms.length).toFixed(0)} ms, höchstens ${Math.max(...ms).toFixed(0)} ms`); assert.ok(orte.filter((n) => n > 2).length > da.length * 0.6);
});

test('auch 600 Menschen finden auf der Insel Platz', { timeout: 300000 }, (t) => {
  const s = lade(2, 'moderne'); s.maxMenschen = 600; laufe(s, 5000); zehn(s); pruefe(s, '600'); const m = s.wesen.filter((w) => w.volk >= 0), mit = m.filter((w) => hausVon(s, w)).length;
  t.diagnostic(`${m.length} Menschen, ${s.voelker.reduce((n, v) => n + v.haeuser.length, 0)} Gebäude, ${s.voelker.reduce((n, v) => n + v.orte.length, 0)} Orte, ${mit} mit Haus`); assert.ok(m.length > 400, `${m.length}`); assert.ok(mit / m.length > 0.9);
});
