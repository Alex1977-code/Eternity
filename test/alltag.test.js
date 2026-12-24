// Das sichtbare Leben stimmt mit den Daten überein: Wohnen, Schlafen, Arbeiten, Reden, Helfen, Wetter, Wege um Häuser. node --test test/alltag.test.js
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { gunzipSync } from 'node:zlib';
import { Simulation } from '../public/sim/simulation.js';
import * as TA from '../public/sim/tagesablauf.js';
import * as BZ from '../public/sim/beziehungen.js';
import { GERADE } from '../public/sim/alltagstexte.js';
import { DIALOGE } from '../public/sim/dialoge.js';
import { I, streu } from '../public/sim/persoenlichkeit.js';
import { PLATZ } from '../public/sim/grundriss.js';
import { fest, karte, schritt } from '../public/sim/wege.js';
import { loeseZufall } from '../public/sim/zufaelle.js';
import { registerHooks } from 'node:module';

const { P } = TA, { B, ART } = BZ, STAND = JSON.parse(readFileSync(new URL('./alt-v2.json', import.meta.url), 'utf8')), ALT3 = gunzipSync(readFileSync(new URL('./alt-v3.json.gz', import.meta.url))).toString();
const leute = (s) => s.wesen.filter((w) => w.volk >= 0 && !w.tot && w.linie !== 1), laufe = (s, n, fn = null) => { for (let i = 0; i < n; i++) { s.schritt(); fn?.(s); } return s; }, pz = (a, b) => `${(100 * a / Math.max(1, b)).toFixed(1)} %`;
// Ein Dorf, in dem sich das Leben eingespielt hat. Der Lauf ist teuer, deshalb nur einmal
let gewachsen = null; const dorf = () => Simulation.laden(gewachsen ||= laufe(Simulation.laden(STAND), 2600).sichern());
const ehe = (s) => { const id = new Map(s.wesen.map((w) => [w.id, w])); let n = 0, g = 0; for (const w of leute(s)) if (w.liebe > w.id && BZ.eintrag(w, w.liebe)?.[2] === ART.BUND) { const o = id.get(w.liebe); if (!o) continue; n++; if (w.haus && w.haus === o.haus) { g++; assert.equal(w.heim, o.heim); } } return [g, n]; };
const ZEIT = { timeout: 600000 };

test('Verheiratete wohnen zusammen, auch nach dem Laden und in alten Ständen, und nach der Trennung nicht mehr', ZEIT, (t) => {
  const s = dorf(); laufe(s, 60); const [g, n] = ehe(s); t.diagnostic(`${g} von ${n} Ehepaaren unter einem Dach`); assert.ok(n >= 8 && g / n > 0.8);
  const q = Simulation.laden(s.sichern()), [g2, n2] = ehe(q); assert.equal(g2, g); assert.equal(n2, n); const alt = laufe(Simulation.laden(ALT3), 1200), [a, m] = ehe(alt); t.diagnostic(`alter Stand: ${a} von ${m}`); assert.ok(m >= 3 && a / m > 0.8);
  // Kein Haus ist voller, als es Plätze und Kinder erlauben, und alle Kinder unter 200 mit Eltern im Ort wohnen bei ihnen oder in einem anderen Haus, aber nie allein
  const bel = new Map(); for (const w of leute(s)) if (w.haus) bel.set(w.haus, (bel.get(w.haus) || 0) + 1); for (const [id, k] of bel) { const b = s.voelker.flatMap((v) => v.haeuser).find((h) => h.id === id); assert.ok(b && k <= [4, 5, 6, 7, 8, 10, 14, 18][b.typ === 'kuppel' ? 7 : b.stufe] + 10, `${k} in einem Haus`); }
  const w = leute(s).find((x) => x.liebe > 0 && x.haus && BZ.finde(s, x.liebe)?.haus === x.haus), o = BZ.finde(s, w.liebe); BZ.trenne(s, w, o); assert.notEqual(w.haus, o.haus, 'Nach der Trennung zieht jemand aus'); assert.ok(!w.liebe && !o.liebe);
  const kinder = leute(s).filter((k) => k.alter < 200 && k.haus && [k.band[0], k.band[1]].some((e) => BZ.finde(s, e)?.heim === k.heim)), bei = kinder.filter((k) => [k.band[0], k.band[1]].some((e) => BZ.finde(s, e)?.haus === k.haus)); t.diagnostic(`${bei.length} von ${kinder.length} Kindern wohnen bei einem Elternteil`); assert.ok(bei.length > kinder.length * 0.6);
});

test('Wer ein Haus hat, schläft darin: nachts mindestens 85 % der Schlafenden', ZEIT, (t) => {
  const s = dorf(); let haus = 0, drau = 0, weg = 0; laufe(s, 960, () => { if (s.uhr >= 1 && s.uhr < 4) for (const w of leute(s)) if (w.haus && w.ich[I.TUT] === P.SCHLAF) { if (w.tempo > 0.05) weg++; else if (w.drin) haus++; else drau++; } }); t.diagnostic(`im Haus ${haus}, draußen ${drau} (${pz(haus, haus + drau)}), noch auf dem Heimweg ${weg}`); assert.ok(haus / (haus + drau) > 0.85);
});

test('„Gerade jetzt“ kennt Unglück, Reaktion, Gespräch und Posse', ZEIT, (t) => {
  for (const [k, g] of Object.entries(GERADE)) { assert.ok(g[0] && g[1].length >= 2, k); for (const x of [g[0], ...g[1]]) assert.ok(!/undefined|–|—| {2}/.test(x) && x.length < 130, x); for (const x of g[1]) assert.match(x, /[.!?]$/); }
  const s = dorf(), n = {}, falsch = {}; let f = 0; loeseZufall(s, 'hausbrand'); laufe(s, 900, () => { if (s.takt % 400 === 0) s.ereignisNahe(s.voelker[0].x, s.voelker[0].z, 30, { art: ['feuer', 'fest', 'tier'][s.takt / 400 % 3 | 0], stark: 0.8 }); for (const w of leute(s)) {
    const re = w.re && s.takt >= w.re.ab, z = s.zufaelle.find((q) => q.rollen[w.id]), k = z && re ? 'unglueck' : re ? 'reaktion' : w.flieht || w.betet || w.schau ? '' : w.band[B.SPRICHT] > s.takt && !TA.schlaeft(w) ? 'gespraech' : w.posse ? 'posse' : ''; if (!k) continue; const b = TA.beschaeftigung(s, w); n[k] = (n[k] || 0) + 1;
    const gut = k === 'gespraech' ? b.was.includes(BZ.finde(s, w.band[B.MIT]).name) : Object.values(GERADE).some((g) => g[0] === b.was); if (!gut) { f++; falsch[b.was] = 1; } assert.ok(!/undefined|\{/.test(b.text + b.was), b.text); } });
  const summe = Object.values(n).reduce((a, b) => a + b, 0); t.diagnostic(`${JSON.stringify(n)}, falsch ${f} ${Object.keys(falsch)}`); assert.ok(n.unglueck > 100 && n.reaktion > 100 && n.gespraech > 100); assert.ok(f / summe < 0.05);
});

test('Im Alltag geht man: Gerannt wird nur, wenn es eilt', ZEIT, (t) => {
  // Feste Zahlen statt der Werte aus tempo.js: Eine Figur ist 0,9 Einheiten groß, zügiges Gehen sind 0,08 bis 0,1 Einheiten je Takt, lange Schritte bis 0,15. Das alte Tempo (0,2 bis 0,3) sah aus wie geducktes Rennen
  const s = dorf(); let alle = 0, geht = 0, zuegig = 0, ruhig = 0, rennt = 0; const eilt = (w, v) => {
    const h = v.haeuser.find((b) => b.id === w.haus && !b.ruine) || v.orte.find((o) => o.id === w.heim) || v, l = s.goettlich?.leute?.[w.id]; if (w.flieht || w.tat === 5 || v.imKrieg || v.andacht > 0 && v.eilt || l?.zug || l?.umzug || s.fahrten.some((q) => q.an.includes(w.id))) return true;
    return !!w.re && (w.re.zufall || w.re.eilt || w.re.ruf || w.re.was === 'helfen' || w.re.was === 'fliehen') || Math.hypot(h.x - w.x, h.z - w.z) > 20; };
  laufe(s, 960, () => { for (const w of leute(s)) { const d = Math.hypot(w.x - w.px, w.z - w.pz), v = s.volk(w.volk); if (d < 0.03 || !v) continue; alle++; if (d < 0.105) geht++; if (d <= 0.15) zuegig++; if (eilt(w, v)) continue; ruhig++; if (d > 0.15) rennt++; } });
  t.diagnostic(`${pz(geht, alle)} aller Schritte im Gehen, ${pz(zuegig, alle)} im Gehen oder mit langen Schritten; ohne Grund zur Eile rennen ${pz(rennt, ruhig)} von ${ruhig}`); assert.ok(alle > 5000); assert.ok(geht / alle > 0.45 && zuegig / alle > 0.75, `nur ${pz(geht, alle)} gehen, ${pz(alle - zuegig, alle)} rennen`); assert.ok(rennt / ruhig < 0.02, `${pz(rennt, ruhig)} rennen ohne Grund`);
});

test('Nach dem Laden hat jeder denselben Beruf wie vorher', ZEIT, (t) => {
  // Ein, zwei Ausnahmen: Gespeichert wird das Können auf drei Stellen, wer genau auf der Schwelle steht, kippt beim Runden
  const s = laufe(dorf(), 200), q = Simulation.laden(s.sichern()), m = new Map(leute(q).map((w) => [w.id, w])), l = leute(s).filter((w) => w.alter > 130), b = (u, w) => TA.beruf(w, u.volk(w.volk))?.[0], weit = l.filter((w) => w.weit).length, n = l.filter((w) => b(s, w) !== b(q, m.get(w.id))).length;
  t.diagnostic(`${n} von ${l.length} haben einen anderen Beruf, ${weit} wohnen von einem Fach zu weit weg`); assert.ok(weit > 3); assert.ok(n <= Math.max(1, l.length * 0.01));
});

test('Gearbeitet wird am passenden Ort: Fisch am Wasser, Acker am Feld, Vieh an der Weide', ZEIT, (t) => {
  // Wird mitten in einer Tat die erste Weide fertig, heißt der Sammler im Wald von da an Hirte: Gezählt wird, wer schon beim Losgehen dieses Fach hatte
  const s = dorf(), M = { Fischfang: [0, 0], Feldarbeit: [0, 0], Viehhaltung: [0, 0] }, los = new Map(); laufe(s, 1440, () => { for (const w of leute(s)) { const l = los.get(w.id); if (l?.x !== w.zx || l.z !== w.zz) los.set(w.id, { x: w.zx, z: w.zz, b: TA.beruf(w, s.volk(w.volk))?.[0] }); } if (s.takt % 3) return; for (const w of leute(s)) { if (w.tat < 0 || w.tempo > 0.05 || w.re || w.ich[I.TUT]) continue; const v = s.volk(w.volk), b = TA.beruf(w, v)?.[0]; if (!M[b] || los.get(w.id).b !== b || TA.beschaeftigung(s, w).was !== b) continue; M[b][0]++; const nah = (typ) => v.haeuser.some((h) => h.typ === typ && (h.x - w.x) ** 2 + (h.z - w.z) ** 2 < 25); if (b === 'Fischfang' ? s.welt.h(w.x, w.z) - s.welt.meer < 1.2 : nah(b === 'Feldarbeit' ? 'feld' : 'vieh')) M[b][1]++; } });
  t.diagnostic(Object.entries(M).map(([k, [n, j]]) => `${k} ${pz(j, n)} von ${n}`).join(', ')); for (const [k, [n, j]] of Object.entries(M)) if (n > 20) assert.ok(j / n > 0.5, `${k}: ${j} von ${n}`); assert.ok(M.Fischfang[0] > 20);
});

test('Helfende werden abgelöst, und nach dem Ende stehen alle wieder im Leben', ZEIT, (t) => {
  let lang = 0, beteiligt = 0, zuletzt = 0; for (let i = 0; i < 4; i++) {
    const s = dorf(); s.zuf.klein = s.zuf.gross = 1e9; s.zuf.s += i * 7919; const z = loeseZufall(s, 'hausbrand'), da = new Map(); let t3 = 0; assert.ok(z); for (let k = 0; k < 1500 && s.zufaelle.includes(z); k++) { s.schritt(); if (z.phase === 3) t3 ||= s.takt; for (const id in z.rollen) if (['helfer', 'gaffer'].includes(z.rollen[id].r)) da.set(id, (da.get(id) || 0) + 1); if (t3 && s.takt > t3 + 90 && s.zufaelle.includes(z)) zuletzt = Math.max(zuletzt, Object.keys(z.rollen).length); }
    assert.ok(!s.zufaelle.includes(z)); for (const n of da.values()) { lang = Math.max(lang, n); beteiligt++; } assert.ok(z.text); for (const id of z.helfer) { const w = BZ.finde(s, id); assert.ok(!w?.re?.zufall || s.fahrten.some((f) => f.an.includes(id))); }
  } t.diagnostic(`${beteiligt} Beteiligte, am längsten ${lang} Takte`); assert.ok(beteiligt > 10 && lang <= 215, `${lang}`); assert.equal(zuletzt, 0, '90 Takte nach dem Ende ist niemand mehr gebunden');
});

test('Regen: ein Viertel reagiert sichtbar. Gewitter: man läuft zum nächsten Haus', ZEIT, (t) => {
  // An einzelnen Mittagen handeln nur 23 %, im alten wie im neuen Gang, an den übrigen 34 bis 61 %: Es zählt der mittlere von drei Mittagen
  const q = [0, 1, 2].map((tage) => { const s = laufe(dorf(), tage * 480); while (s.uhr < 12 || s.uhr > 13) s.schritt(); const frei = leute(s).filter((w) => !w.drin).length, re = new Set(); s.ereignisNahe(0, 0, 160, { art: 'regen', stark: 0.5 }); laufe(s, 60, () => { for (const w of leute(s)) if (w.re?.was) re.add(w.id); }); t.diagnostic(`Regen: ${pz(re.size, leute(s).length)} handeln, ${frei} waren draußen`); return re.size / leute(s).length; }).sort((a, b) => a - b); assert.ok(q[1] > 0.25);
  const g = dorf(); while (g.uhr < 12 || g.uhr > 13) g.schritt(); const ab = (w) => Math.min(...g.voelker.flatMap((v) => v.haeuser).filter(fest).map((h) => Math.hypot(h.x - w.x, h.z - w.z))), vor = new Map(); let n = 0, naeher = 0; g.unwetter('gewitter', 30, -20); laufe(g, 70, () => { for (const w of leute(g)) if (w.re?.was === 'fliehen' && w.re.dach && !vor.has(w.id)) vor.set(w.id, ab(w)); });
  for (const w of leute(g)) if (vor.get(w.id) > 2.5) { n++; if (ab(w) < vor.get(w.id)) naeher++; } t.diagnostic(`Gewitter: ${vor.size} fliehen, von ${n} weiter Entfernten sind ${naeher} näher am Haus`); assert.ok(vor.size > 5 && naeher >= n * 0.7);
});

test('Ein Hausbau gilt als geschafft, wenn das Haus steht, und die meisten Vorhaben gelingen', ZEIT, (t) => {
  let gut = 0, n = 0; for (const saat of [1, 2]) { const s = dorf(), V = new Map(); s.saat = saat; s.vorhaben = []; for (const w of leute(s)) w.band[B.VOR] = 0; const ge = new Set(), sig = s.signal.bind(s); s.signal = (typ, x, z, m) => { if (typ === 'beziehung' && m.art === 'geschafft') ge.add(m.a); sig(typ, x, z, m); }; laufe(s, 1500, () => { for (const h of s.vorhaben) V.set(h.id, h); for (const [id, h] of V) if (!s.vorhaben.includes(h)) { V.delete(id); n++; if (h.fort >= 1) gut++; const b = h.haus && s.voelker.flatMap((v) => v.haeuser).find((q) => q.id === h.haus); if (h.was === 'hausbau' && b?.bau >= 1 && h.leute.length > 1) assert.equal(h.fort, 1, 'Haus steht, Vorhaben gescheitert'); } s.signale.length = 0; }); assert.ok(ge.size > 0); }
  t.diagnostic(`${gut} von ${n} Vorhaben gelungen`); assert.ok(n > 6 && gut / n > 0.5);
});

test('Der Tagesplan ist eine Neigung, der man meistens folgt. Kinder spielen und lernen mehr, als sie arbeiten, und kämpfen nie', ZEIT, (t) => {
  const s = dorf(), M = {}; let n = 0, ja = 0, spiel = 0, arbeit = 0; const L = new Set([P.MARKT, P.BESUCH, P.FEUER, P.WIRTSHAUS, P.FAMILIE, P.ERZAEHLEN]); s.voelker.forEach((v) => (v.nahrung = v.pop * 2));
  laufe(s, 960, () => { for (const w of leute(s)) { const v = s.volk(w.volk), a = TA.pauseVon(w.ich); if (w.alter < 130) { assert.notEqual(w.tat, 5, 'Kind auf der Jagd'); if (!w.re) { if (a === P.SPIEL || !a && w.tat === 2) spiel++; else if (!a && (w.tat === 0 || w.tat === 1)) arbeit++; } } if (s.takt % 3) continue; const p = TA.planStelle(w, v, s.uhr, s.tag), b = TA.beruf(w, v), ok = [P.SCHLAF, P.MAHL, P.HOBBY, P.SPIEL, P.RUHE, P.WASCHEN].includes(p) ? a === p : p === P.ARBEIT ? w.tat >= 0 && (b ? w.tat === b[1] : w.tat !== 4) : L.has(p) ? w.tat === 4 : p === P.ANDACHT ? w.tat === 3 || w.betet : p === P.LERNEN ? w.tat === 2 : w.tat === 0 || w.tat === 1, m = M[p] ||= [0, 0]; n++; m[0]++; if (ok) { ja++; m[1]++; } } });
  t.diagnostic(`Plan befolgt ${pz(ja, n)}, Mahlzeiten ${pz(M[P.MAHL][1], M[P.MAHL][0])}, Besuche ${pz(M[P.BESUCH]?.[1], M[P.BESUCH]?.[0])}; Kinder: Spielen und Lernen ${spiel}, Arbeiten ${arbeit}`); assert.ok(ja / n > 0.5 && ja / n < 0.8); assert.ok(M[P.MAHL][1] / M[P.MAHL][0] > 0.3); assert.ok(spiel > arbeit);
  // Auch Gottes Wort schickt kein Kind in den Kampf
  const k = leute(s).filter((w) => w.alter < 50); s.wende({ absicht: 'kampf', ton: 'neutral' }); laufe(s, 150, () => { for (const w of k) assert.notEqual(w.tat, 5); });
});

test('Gespräche: nur eigene Sätze, nie im Schlaf, nie über große Entfernung', ZEIT, (t) => {
  const s = dorf(); let n = 0, weit = 0; laufe(s, 1200, () => { for (const g of s.gespraeche) { const a = BZ.finde(s, g.a), b = BZ.finde(s, g.b); if (!a || !b) continue; const w = g.z % 2 ? b : a, e = g.t ? g.t.length : 0, soll = BZ.fuelle(g.z < e ? g.t[g.z] : DIALOGE[g.k][g.n][g.z - e + 2], a.name, b.name, g.c); n++; assert.equal(w.sagt?.text, soll); assert.ok(!TA.schlaeft(a) && !TA.schlaeft(b)); weit = Math.max(weit, Math.hypot(a.x - b.x, a.z - b.z)); } }); t.diagnostic(`${n} Gesprächstakte, weitester Abstand ${weit.toFixed(1)}`); assert.ok(n > 300 && weit <= 8.01);
});

test('Streit endet nach der Frist, auch ohne Begegnung, und Werte ändern sich immer', ZEIT, (t) => {
  const s = dorf(); let ueber = 0, n = 0; laufe(s, 900, () => { for (const w of leute(s)) if (w.band[B.ZANK]) { n++; if (s.takt > w.band[B.ZANKBIS] + 40 && w.alter >= 60) ueber++; } }); t.diagnostic(`${ueber} von ${n} Streittakten jenseits der Frist`); assert.ok(n > 100 && ueber === 0);
  const [a, b] = leute(s); for (const x of [7, 10, -45, 0]) { a.bez = [[b.id, x, 0]]; b.bez = [[a.id, x, 0]]; BZ.aendere(s, a, b, 7); assert.equal(BZ.wert(a, b.id), x + 7); } a.bez = []; b.bez = []; BZ.aendere(s, a, b, 7); assert.equal(BZ.wert(a, b.id), 7); a.bez = [[b.id, -45, 2]]; BZ.erlebnis(s, a, b, 'betrogen'); assert.equal(BZ.wert(a, b.id), -90);
});

test('Züge wirken: Nachteulen stehen später auf, Genießer essen länger, Fromme wollen beten', ZEIT, (t) => {
  const s = dorf(), L = leute(s).filter((x) => x.alter > 250 && x.alter < 500 && !x.char && !TA.beruf(x, s.volk(x.volk))?.[4]).slice(0, 12); assert.ok(L.length > 5); const aus = new Float32Array(6);
  const mittel = (i, x, f) => { let r = 0; for (const w of L) { const alt = w.ich[i]; w.ich[i] = x; r += f(w, s.volk(w.volk)) / L.length; w.ich[i] = alt; } return r; }, auf = (w, v) => { let h = 3; while (h < 14 && TA.planStelle(w, v, h, 1) === P.SCHLAF) h += 0.1; return h; }, fromm = (w, v) => { aus.fill(0); TA.neigung(s, w, aus, v, 0); return aus[3]; };
  const mahl = (w, v) => { const t0 = s.takt, id = w.id; let r = 0; w.e = 1; v.nahrung = 1e4; while (TA.planStelle(w, v, s.uhr, s.tag) !== P.MAHL) s.takt++; for (let i = 0; i < 100; i++) { w.ich[I.TUT] = 0; s.takt += 480; aus.fill(0); if (TA.pausiert(s, w, v, aus, 0) && w.ich[I.TUT] === P.MAHL) r += w.rest; } w.ich[I.TUT] = 0; s.takt = t0; w.id = id; return r / 100; };
  const e = [mittel(I.EULE, 5, auf), mittel(I.EULE, 95, auf)], f = [mittel(I.TREUE, 5, fromm), mittel(I.TREUE, 95, fromm)], g = [mittel(I.GENUSS, 10, mahl), mittel(I.GENUSS, 90, mahl)]; t.diagnostic(`auf um ${e.map((x) => x.toFixed(1))}, Neigung zum Beten ${f.map((x) => x.toFixed(1))}, Takte am Tisch ${g.map((x) => x.toFixed(1))}`); assert.ok(e[1] > e[0] + 3); assert.ok(f[1] > f[0] + 2); assert.ok(g[1] > g[0] * 1.5);
});

test('Niemand steckt in einer Wand, und der Umweg um die Häuser bleibt klein', ZEIT, (t) => {
  const s = dorf(); let n = 0, drin = 0, weg = 0, luft = 0; const V = new Map(); laufe(s, 700, () => { const K = karte(s), rolle = new Map(); for (const z of s.zufaelle) for (const k in z.rollen) rolle.set(+k, z.rollen[k]); const an = new Set(s.fahrten.flatMap((f) => f.an)); for (const w of leute(s)) { const r = rolle.get(w.id); if (!w.drin && !an.has(w.id) && !(r && (['drin', 'unterwegs', 'bord'].includes(r.r) || r.drin || r.rudert))) { n++; if (K.bei(w.x, w.z)) drin++; } const e = V.get(w.id), d = e ? Math.hypot(w.x - e.x, w.z - e.z) : 0; if (e && d > 0.05 && d < 1) { e.s += d; e.x = w.x; e.z = w.z; } else { if (e?.s > 5) { weg += e.s; luft += Math.hypot(w.x - e.x0, w.z - e.z0); } V.set(w.id, { x: w.x, z: w.z, x0: w.x, z0: w.z, s: 0 }); } } });
  t.diagnostic(`im Grundriss ${pz(drin, n)}, Weg zu Luftlinie ${(weg / luft).toFixed(3)}`); assert.ok(drin / n < 0.01); assert.ok(weg / luft < 1.35);
  // Aus jeder Richtung an jedem Haus vorbei, ohne hängen zu bleiben und ohne es zu betreten. Wirklich an jedem: Bei nur 40 Häusern entschied ein einziger verbauter Hof (alter wie neuer Gang: 97 bis 99,6 %)
  const K = karte(s), v = s.voelker.reduce((a, b) => (b.haeuser.length > a.haeuser.length ? b : a)), w = leute(s).find((x) => x.alter > 200); let da = 0, alle = 0, mehr = 0; for (const h of s.voelker.flatMap((q) => q.haeuser).filter(fest)) for (let i = 0; i < 6; i++) { const a = i * 1.047 + streu(h.id, i), R = PLATZ[h.typ] + 4, x0 = h.x + Math.cos(a) * R, z0 = h.z + Math.sin(a) * R, zx = h.x - Math.cos(a) * R, zz = h.z - Math.sin(a) * R, ok = (x, z) => { const q = s.welt.h(x, z) - s.welt.meer; return q > 0 && q < 13 && !K.bei(x, z); }; if (!ok(x0, z0) || !ok(zx, zz)) continue; let nass = false; for (let u = 0; u <= 1; u += 0.1) if (s.welt.h(x0 + (zx - x0) * u, z0 + (zz - z0) * u) - s.welt.meer < 0.3) nass = true; if (nass) continue; w.x = x0; w.z = z0; w.band[B.SEITE] = 0; let k = 0, l = 0; for (; k < 400; k++) { s.takt++; const x = w.x, z = w.z; if (schritt(s, w, zx, zz, 0.25)) break; l += Math.hypot(w.x - x, w.z - z); assert.ok(!K.bei(w.x, w.z)); } alle++; if (Math.hypot(w.x - zx, w.z - zz) < 0.8) { da++; mehr += l / (2 * R); } }
  t.diagnostic(`${da} von ${alle} Wegen kommen an, im Mittel ${(mehr / da).toFixed(2)}-mal so lang wie die Luftlinie`); assert.ok(alle > 40 && da / alle > 0.97); assert.ok(mehr / da < 1.5);
});

// Im Browser löst eine Importkarte 'three' auf, hier dieser Haken. So lässt sich nachmessen, was man von einem Haus wirklich sieht
registerHooks({ resolve: (s, k, weiter) => (s === 'three' ? { url: new URL('../public/vendor/three.module.js', import.meta.url).href, shortCircuit: true } : weiter(s, k)) });
globalThis.matchMedia ||= () => ({ matches: false, addEventListener() {} });
test('Niemand läuft sichtbar durch eine Hauswand: gemessen an den Wänden, die das Bild zeichnet, nicht am Platzbedarf', ZEIT, async (t) => {
  const { DETAIL, fuege } = await import('../public/welt/formen.js'), { bauform, schluessel } = await import('../public/welt/bauten.js'), { massstab } = await import('../public/sim/umriss.js'); Object.assign(DETAIL, { k: 1, fern: false });
  const KASTEN = new Map(), kasten = (b) => { const k0 = schluessel(b); let k = KASTEN.get(k0); if (k) return k; const p = fuege(bauform({ ...b })).attributes.position.array; k = [1e9, 1e9, -1e9, -1e9]; for (let i = 0; i < p.length; i += 3) if (p[i + 1] > 0.08 && p[i + 1] < 1.7) k = [Math.min(k[0], p[i]), Math.min(k[1], p[i + 2]), Math.max(k[2], p[i]), Math.max(k[3], p[i + 2])]; KASTEN.set(k0, k); return k; };
  // Steht (x, z) mehr als eine Handbreit in den Wänden eines festen Baus, zwischen Knöchel und Kopf?
  const inWand = (s, x, z) => s.voelker.some((v) => v.haeuser.some((b) => { if (!fest(b) || (b.bau ?? 1) < 0.3 || (b.x - x) ** 2 + (b.z - z) ** 2 > 36) return false; const g = massstab(b), c = Math.cos(b.rot), n = Math.sin(b.rot), dx = x - b.x, dz = z - b.z, u = (dx * c - dz * n) / g, w = (dx * n + dz * c) / g, k = kasten(b); return u > k[0] + 0.12 && u < k[2] - 0.12 && w > k[1] + 0.12 && w < k[3] - 0.12; }));
  const s = dorf(); let n = 0, wand = 0; laufe(s, 450, () => { if (s.takt % 3) return; const an = new Set(s.fahrten.flatMap((f) => f.an)), rolle = new Set(); for (const z of s.zufaelle) for (const k in z.rollen) if (['drin', 'unterwegs', 'bord'].includes(z.rollen[k].r) || z.rollen[k].drin || z.rollen[k].rudert) rolle.add(+k); for (const w of leute(s)) { if (w.drin || an.has(w.id) || rolle.has(w.id)) continue; n++; if (inWand(s, w.x, w.z)) wand++; } });
  t.diagnostic(`in einer sichtbaren Wand ${pz(wand, n)} von ${n}`); assert.ok(n > 10000 && wand / n < 0.002, `${wand} von ${n}`);
});
test('Schiffbruch weitab jeder Küste: Ohne Ufer, Boot und Helfer geht die Geschichte trotzdem zu Ende', ZEIT, () => {
  for (const [boot, helfer] of [[true, true], [true, false], [false, true], [false, false]]) {
    const s = dorf(); s.zuf.klein = s.zuf.gross = s.zuf.fahrtAb = 1e9; s.fahrten = []; const z = loeseZufall(s, 'schiffbruch'); assert.ok(z); z.st = 3; z.phase = 1; z.x = 95; z.z = 95; z.ufer = null; let n = 0;
    for (const k in z.rollen) { const w = BZ.finde(s, +k); w.x = 95 + (n % 2); w.z = 95 - (n++ % 3); Object.assign(z.rollen[k], { r: 'schwimmt', weg: false, kraft: 0.6, lx: w.x, lz: w.z }); } if (!helfer) z.hilf = 0;
    if (boot) { const an = Object.keys(z.rollen).map(Number).slice(0, 1); z.boote = [{ x: 95, z: 95, px: 95, pz: 95, r: 0, mann: [], an, st: 2, voll: 2 }]; for (const i of an) z.rollen[i].r = 'bord'; }
    let k = 0; while (s.zufaelle.includes(z) && k++ < 2600) s.schritt(); assert.ok(!s.zufaelle.includes(z), 'endet nie'); assert.ok(z.text); for (const w of s.wesen) assert.ok(Number.isFinite(w.x + w.z + w.r)); for (const i of z.opfer) assert.ok(!BZ.finde(s, i)?.re?.zufall);
  }
});

test('Andere Welten im selben Programm ändern den Lauf nicht, auch nicht Takt für Takt im Wechsel', ZEIT, (t) => {
  const bild = (s) => `${s.z.s}:${s.zuf.s}|${s.wesen.map((w) => `${w.id}/${w.x}/${w.z}/${w.r}/${w.tat}/${w.drin}/${w.rest}/${w.ich ? w.ich.join('.') : ''}/${w.re ? w.re.art + w.re.rest : ''}`).join('|')}`;
  // Nachts, damit auffällt, wenn die Feuerglocke einer anderen Welt hier die Schläfer weckt, und mit einer Fahrt, die gerade Leute sucht
  const mach = () => { const s = dorf(); while (s.uhr < 1 || s.uhr > 1.1) s.schritt(); s.zuf.fahrtAb = 0; s.fahrten = []; return s; }, n = 500, allein = []; { const s = mach(); for (let i = 0; i < n; i++) { s.schritt(); allein.push(bild(s)); } }
  const feuer = dorf(), haupt = dorf(); haupt.erde.regionen[8] = { ew: 1, stimmung: 0.5, glaube: 0.6, ernte: 1, hunger: 0, seuche: 0, reich: 1 }; haupt.erde.reiche.push({ id: 1, name: 'Testreich', farbe: 0.2, volk: haupt.voelker[0].id, krieg: {}, beziehung: {} });
  const land = new Simulation(77, 8, haupt), alt = Simulation.laden(ALT3), s = mach(); loeseZufall(feuer, 'hausbrand'); feuer.ereignis('gewitter', 5, 5); for (let i = 0; i < n; i++) { for (const q of i % 2 ? [alt, feuer] : [land, feuer]) { q.schritt(); q.signale.length = 0; if (q === feuer && !q.zufaelle.length) loeseZufall(feuer, 'hausbrand'); } s.schritt(); assert.ok(bild(s) === allein[i], `weicht ab Takt ${i} ab`); }
  const nochmal = mach(); for (let i = 0; i < n; i++) nochmal.schritt(); assert.ok(bild(nochmal) === allein.at(-1)); t.diagnostic(`${n} Takte im Wechsel mit drei anderen Welten, jeder gleich`);
});
