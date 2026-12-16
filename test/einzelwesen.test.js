// Persönlichkeit und Tagesablauf einzelner Wesen: node --test test/einzelwesen.test.js
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { gunzipSync } from 'node:zlib';
import { Simulation } from '../public/sim/simulation.js';
import * as PE from '../public/sim/persoenlichkeit.js';
import * as TA from '../public/sim/tagesablauf.js';
import { INTERESSEN, STAERKEN, SCHWAECHEN } from '../public/sim/wesensart.js';
import { BERUFE } from '../public/sim/alltagstexte.js';

const { I } = PE, { P, T } = TA, STAND = JSON.parse(readFileSync(new URL('./alt-v2.json', import.meta.url), 'utf8'));
const hat = (w) => { if (!w.ich) w.ich = null; return !!w.ich; };
// Echter Zustand aus einem Spielstand, dazu bekommt jedes Wesen seine Persönlichkeit
function welt(stufe = null) {
  const s = Simulation.laden(STAND); if (stufe !== null) for (const v of s.voelker) v.stufe = stufe;
  for (const w of s.wesen) if (!hat(w)) PE.geburt(s, w); return s;
}
// Viele Menschen aus den vorhandenen: Kopien mit eigener id
function menschen(s, n) { const l = s.wesen.filter((w) => w.volk >= 0 && w.koennen), a = []; for (let i = 0; i < n; i++) { const q = l[i % l.length], w = { ...q, id: 50000 + i * 3, ich: null, char: i < l.length ? q.char : undefined, talent: q.talent.slice(), koennen: q.koennen.slice(), name: q.name, alter: 150 + (i * 37) % 500 }; PE.geburt(s, w); a.push(w); } return a; }
// Alle Baupläne und Formen, auch die künftigen
const TIERE = ['trex', 'raptor', 'langhals', 'dreihorn', 'stachel', 'flug', 'meer', 'echse', 'qualle', 'krake', 'hai', 'schildkroete', 'wal', 'urvogel', 'moewe', 'adler', 'vieh'];
function tiere(s, n) { const l = s.wesen.filter((w) => w.volk < 0), a = []; for (let i = 0; i < n; i++) { const q = l[i % l.length], w = { ...q, id: 90000 + i * 9 + Math.floor(PE.streu(i, 1, 2) * 9), ich: null, volk: -1, name: '', sippe: 1 + i % 9 }; const k = i % (TIERE.length + 5); if (k < 5) { w.form = k; w.art = undefined; } else { w.art = TIERE[k - 5]; w.form = 3; } PE.geburt(s, w); w.ich[I.TUT] = TA.waehle(s, w); a.push(w); } return a; }
const schlecht = /undefined|NaN|null|\{|\}|\[object|\d\||  |\.\.(?!\.)|,\.|\s[.,]/;
const pruefe = (t, wo) => { assert.ok(typeof t === 'string' && t.length > 3, `${wo}: leer`); assert.ok(!schlecht.test(t), `${wo}: ${t}`); };

test('500 Wesen, 500 Charakterbilder: kaum Wiederholungen, keine Lücken im Text', (t) => {
  for (const [name, l, s] of [0, 2, 4, 7].map((st) => { const s = welt(st); return [`Menschen Stufe ${st}`, menschen(s, 500), s]; }).concat([(() => { const s = welt(); return ['Tiere', tiere(s, 500), s]; })()])) {
    const texte = l.map((w) => PE.beschreibung(s, w)), saetze = new Map(); for (const x of texte) { pruefe(x, name); for (const q of x.split(/(?<=[.“]) (?=[A-ZÄÖÜ])/).slice(1)) saetze.set(q, (saetze.get(q) || 0) + 1); const n = x.split(/[.!?]/).length - 1; assert.ok(n >= 2 && n <= 4, x); }
    const einmalig = new Set(texte).size, oft = Math.max(...saetze.values()); t.diagnostic(`${name}: ${einmalig} verschiedene Texte, häufigster Einzelsatz ${oft}-mal`);
    assert.ok(einmalig >= 497, `${name}: ${einmalig}`); assert.ok(oft <= 40, `${name}: ${oft}`);
  }
});

test('Namen: kurz, je Gruppe passend, unter Nachbarn fast eindeutig, immer gleich', (t) => {
  const s = welt(), l = tiere(s, 600), je = new Map(); for (const w of l) { const n = PE.tiername(s, w); pruefe(n, 'Name'); assert.ok(n.length < 32, n); assert.equal(n, PE.tiername(s, w)); const g = PE.gruppe(w); je.set(g, [...(je.get(g) || []), n]); }
  for (const [g, n] of je) assert.ok(new Set(n).size >= n.length * 0.9, `${g}: ${new Set(n).size} von ${n.length}`);
  const z = []; for (let i = 0; i < 300; i++) z.push(PE.tiername(s, { id: 1000 + i * 4, form: 0, volk: -1 })); t.diagnostic(`300 Einzeller: ${new Set(z).size} verschiedene Namen, z. B. ${z.slice(0, 4).join(', ')}`); assert.ok(new Set(z).size >= 275);
});

test('Züge werden zur Hälfte geerbt, Interessen manchmal', () => {
  const s = welt(3), l = menschen(s, 1200), kinder = []; for (let i = 0; i < 1100; i++) { const a = l[i], b = l[i + 60], k = { ...a, id: 70000 + i, ich: null, char: undefined }; PE.geburt(s, k, a, b); kinder.push([k, a, b]); }
  for (const z of [I.MUT, I.FLEISS, I.GENUSS, I.EULE]) {
    const x = kinder.map(([, a, b]) => (a.ich[z] + b.ich[z]) / 2), y = kinder.map(([k]) => k.ich[z]), mx = x.reduce((a, b) => a + b) / x.length, my = y.reduce((a, b) => a + b) / y.length; let c = 0, vx = 0, vy = 0; for (let i = 0; i < x.length; i++) { c += (x[i] - mx) * (y[i] - my); vx += (x[i] - mx) ** 2; vy += (y[i] - my) ** 2; }
    const r = c / Math.sqrt(vx * vy), streuung = Math.sqrt(vy / y.length); assert.ok(r > 0.22 && r < 0.8, `Zug ${z}: ${r}`); assert.ok(streuung > 14, `Streuung bleibt erhalten: ${streuung}`);
  }
  const teilen = (k, a) => [0, 1, 2].some((i) => [0, 1, 2].some((j) => k.ich[I.INT + i] === a.ich[I.INT + j])); const n = kinder.filter(([k, a]) => teilen(k, a)).length / kinder.length, fremd = kinder.filter(([k], i) => teilen(k, l[(i + 500) % 1100])).length / kinder.length; assert.ok(n > fremd + 0.15, `${n} gegen ${fremd}`);
});

test('Interessen passen zur Zeit, mindestens 30 je Spätzeit, Stärke und Schwäche nie im selben Fach', () => {
  for (let st = 0; st < 8; st++) { const s = welt(st), l = menschen(s, 300); for (const w of l) { const p = PE.interessen(w); assert.equal(new Set(p).size, 3); for (const q of p) assert.ok(q[1] <= st && q[2] >= st, `${q[0]} in Stufe ${st}`); assert.notEqual(PE.staerke1(w)[1], PE.schwaeche1(w)[1]); } assert.ok(new Set(l.flatMap((w) => PE.interessen(w).map((p) => p[0]))).size >= 14); }
  assert.ok(INTERESSEN.length >= 50 && INTERESSEN.filter((p) => p[1] <= 5 && p[2] >= 5).length >= 30); assert.ok(STAERKEN.length >= 24 && SCHWAECHEN.length >= 24);
});

test('Züge, Stärken und Schwächen wirken: auf Arbeit, Lernen, Tiere', () => {
  const s = welt(3), l = menschen(s, 1500); for (let t = 0; t < 6; t++) {
    const m = (a, f) => a.reduce((x, w) => x + f(w, t), 0) / a.length, stark = l.filter((w) => PE.staerke1(w)[1] === t), schwach = l.filter((w) => PE.schwaeche1(w)[1] === t);
    assert.ok(Math.abs(m(l, PE.geschick) - 1) < 0.05, `im Mittel 1: ${m(l, PE.geschick)}`); assert.ok(m(stark, PE.geschick) > m(schwach, PE.geschick) + 0.35); assert.ok(m(stark, PE.lernkraft) > m(schwach, PE.lernkraft) + 0.5);
  }
  const w = l[0]; w.ich[I.MUEDE] = 10; const frisch = PE.geschick(w, 2); w.ich[I.MUEDE] = 100; assert.ok(PE.geschick(w, 2) < frisch - 0.2, 'Müde arbeiten schlechter');
  const a = tiere(s, 800), M = (f) => a.reduce((x, o) => x + f(o), 0) / a.length; for (const k of [PE.TEMPO, PE.BISS, PE.SICHT, PE.SPARSAM]) assert.ok(Math.abs(M((o) => PE.tierwert(o, k)) - 1) < 0.02);
  const rege = { ...a[0], ich: a[0].ich.slice() }, traege = { ...a[0], ich: a[0].ich.slice() }; rege.ich[I.FLEISS] = 95; traege.ich[I.FLEISS] = 5; assert.ok(PE.tierwert(rege, PE.TEMPO) > PE.tierwert(traege, PE.TEMPO)); assert.ok(PE.tierwert(rege, PE.SPARSAM) < PE.tierwert(traege, PE.SPARSAM), 'Regsamkeit kostet');
});

test('Erlebnisse formen: Kinder stärker als Alte, Meinungen folgen', () => {
  const s = welt(3), [a, b] = menschen(s, 60).slice(40); a.char = b.char = undefined; for (const w of [a, b]) { w.ich[I.MUT] = w.ich[I.TREUE] = 50; w.glaube = 0.5; } a.alter = 60; b.alter = 800;
  PE.erfahre(a, 'krieg'); PE.erfahre(b, 'krieg'); assert.ok(a.ich[I.MUT] - 50 > b.ich[I.MUT] - 50); assert.ok(a.ich[I.KRIEG] > 10);
  const vor = PE.meinung(s, a, 'gott').wert; for (let i = 0; i < 3; i++) PE.erfahre(a, 'segen'); const nach = PE.meinung(s, a, 'gott'); assert.ok(nach.wert > vor + 0.3, `${vor} → ${nach.wert}`); for (let i = 0; i < 7; i++) PE.erfahre(a, 'zorn'); assert.ok(PE.meinung(s, a, 'gott').wert < nach.wert - 0.3);
  const k0 = PE.meinung(s, b, 'krieg').wert; for (let i = 0; i < 4; i++) PE.erfahre(b, 'krieg'); assert.ok(PE.meinung(s, b, 'krieg').wert < k0, 'Wer den Krieg kennt, will ihn weniger'); const e = PE.meinung(s, b, 'ereignis'); assert.equal(e.titel, 'Der Krieg'); pruefe(e.text, 'Ereignis');
  const g = b.ich[I.GOTT]; for (let i = 0; i < 60; i++) PE.verblasse(b); assert.equal(b.ich[I.ERL], 0); assert.ok(Math.abs(b.ich[I.GOTT] - 50) <= Math.abs(g - 50)); assert.ok(b.ich[I.KRIEG] < 100);
  for (const was of Object.keys(PE.ERL)) for (const w of menschen(s, 12)) { PE.erfahre(w, was); pruefe(PE.meinung(s, w, 'ereignis').text, was); for (let i = 0; i < PE.ZUGZAHL; i++) assert.ok(w.ich[i] >= 0 && w.ich[i] <= 100); }
});

test('Meinungen: begründet, verschieden, auch Freunde streiten', (t) => {
  const s = welt(5); for (const v of s.voelker) { v.staat = 'demokratie'; v.imKrieg = false; } const l = menschen(s, 400), je = new Map();
  for (const w of l) for (const m of PE.meinungen(s, w)) { pruefe(m.text, m.thema); pruefe(m.grund, m.thema); assert.ok(Number.isFinite(m.wert) && Math.abs(m.wert) <= 1); assert.ok(m.text.includes(m.grund)); je.set(m.thema, [...(je.get(m.thema) || []), m]); }
  for (const th of ['gott', 'staat', 'krieg', 'maschine']) { const x = je.get(th); assert.ok(x?.length > 300, th); assert.ok(x.some((m) => m.wert > 0.1) && x.some((m) => m.wert < -0.1), `${th} ist nicht einstimmig`); assert.ok(new Set(x.map((m) => m.text)).size >= 6, th); }
  { const w = l[0], v = s.volk(w.volk); v.hungersnot = false; v.nahrung = 1e4; const voll = PE.meinung(s, w, 'essen'); v.nahrung = 0; const leer = PE.meinung(s, w, 'essen'); assert.ok(voll.wert > leer.wert + 0.4, 'Über das Essen entscheidet der Speicher'); assert.notEqual(voll.text, leer.text); }
  let streit = 0; for (let i = 0; i < 200; i++) { const d = PE.streitpunkt(s, l[i], l[i + 200]); if (d) { streit++; assert.notEqual(d.a.text, ''); assert.ok(d.abstand > 0.35); } const u = PE.meinungUeber(s, l[i], l[i + 200]); pruefe(u.text, 'über jemanden'); assert.equal(u.ueber, l[i + 200].id); } t.diagnostic(`${streit} von 200 Paaren haben ein Streitthema`); assert.ok(streit > 80);
  const [a, b] = l, f = PE.meinungUeber(s, a, b).wert; a.freund = b.id; assert.ok(PE.meinungUeber(s, a, b).wert >= f); a.bez = [[b.id, -90, 'Rivale']]; assert.ok(PE.meinungUeber(s, a, b).wert < f + 0.5, 'nimmt auch w.bez aus dem Baustein Beziehungen');
});

test('Speichern: kurz und ohne Verlust, gleiche Saat gleiches Wesen, sim.z bleibt unberührt', () => {
  const s = welt(4), z = s.z.s, l = [...menschen(s, 50), ...tiere(s, 50)]; for (const w of l) { const p = PE.packe(w.ich); assert.ok(`"ich":"${p}","haus":12345,`.length <= 120); assert.deepEqual(PE.entpacke(p), w.ich); const k = { ...w, ich: null }; PE.geburt(s, k); assert.deepEqual([...k.ich].slice(0, I.TUT), [...w.ich].slice(0, I.TUT)); PE.portrait(s, w); TA.beschaeftigung(s, w); TA.tagesplan(s, w); }
  assert.equal(s.z.s, z); for (const d of ['persoenlichkeit', 'tagesablauf', 'wesensart', 'alltagstexte']) { const q = readFileSync(new URL(`../public/sim/${d}.js`, import.meta.url), 'utf8').replace(/\/\/.*$/gm, ''); assert.ok(!/Math\.random|sim\.z\.|document|THREE/.test(q), d); }
});

test('Uhr: ein Leben umfasst drei bis fünf Tage, die Sonne geht richtig auf, Zeitraffer flackert nicht', () => {
  assert.ok(800 / TA.LEBENSTEMPO / TA.TAG >= 3); assert.ok(1025 / TA.LEBENSTEMPO / TA.TAG >= 4); const s = { takt: 0 }; assert.equal(TA.uhr(s), 8); const auf = []; let vor = null; for (; s.takt < TA.TAG; s.takt++) { const h = TA.sonnenhoehe(s) > 0; if (vor !== null && h !== vor) auf.push(TA.uhr(s)); vor = h; } assert.ok(auf.some((h) => Math.abs(h - 5.6) < 0.3) && auf.some((h) => Math.abs(h - 18.4) < 0.3), auf.join()); assert.equal(TA.uhrText({ takt: 10 }), '08:30');
  const land = { takt: 777 }; TA.stelleUhr(land, { takt: 100 }, 45); assert.ok(Math.abs(TA.uhr(land) - (TA.uhr({ takt: 100 }) + 3)) < 0.06);
  for (const tempo of [1, 3, 10, 30]) { const q = { takt: 0 }; let rest = 0, l = TA.stundenwinkel(8), max = 0, fehler = 0; for (let i = 0; i < 60 * 60; i++) { rest += tempo * 10 / 60; while (rest >= 1) { q.takt++; rest--; } const n = TA.lichtlauf(l, TA.uhr(q) + rest / TA.STUNDE, tempo, 1 / 60); max = Math.max(max, Math.abs(n - l) * 60); l = n; if (tempo <= 3) { const d = l - TA.stundenwinkel(TA.uhr(q)); fehler = Math.max(fehler, Math.abs(Math.atan2(Math.sin(d), Math.cos(d)))); } } assert.ok(max < 2.5, `Tempo ${tempo}: ${max}`); assert.ok(fehler < 0.1, `Tempo ${tempo}: ${fehler}`); if (tempo > 3) assert.ok(max < 0.3); }
});

test('Tagespläne: 24 Stunden, plausibel verteilt, mit Schichten, Kindern und Alten', (t) => {
  for (const st of [0, 1, 3, 5, 7]) {
    const s = welt(st), l = menschen(s, 400), summe = {}; for (const w of l) { const p = TA.tagesplan(s, w); assert.equal(p[0].von, 0); assert.equal(p.at(-1).bis, 24); let schlaf = 0, arbeit = 0, mahl = 0; for (let i = 0; i < p.length; i++) { if (i) assert.equal(p[i].von, p[i - 1].bis); pruefe(p[i].name, 'Plan'); const d = p[i].bis - p[i].von; summe[p[i].was] = (summe[p[i].was] || 0) + d / l.length; if (p[i].was === P.SCHLAF) schlaf += d; if (p[i].was === P.ARBEIT) arbeit += d; if (p[i].was === P.MAHL) mahl++; } assert.ok(schlaf >= 5 && schlaf <= 11.5, `Schlaf ${schlaf}`); assert.ok(arbeit >= 1.5 && arbeit <= 12, `Arbeit ${arbeit}`); assert.ok(mahl >= 3, 'drei Mahlzeiten'); }
    t.diagnostic(`Stufe ${st}: ${Object.entries(summe).sort((a, b) => b[1] - a[1]).map(([k, x]) => `${Object.keys(P).find((n) => P[n] === +k)} ${x.toFixed(1)} h`).join(', ')}`); assert.ok(summe[P.SCHLAF] > 6.5 && summe[P.SCHLAF] < 9); assert.ok(summe[P.ARBEIT] > 6 && summe[P.ARBEIT] < 9.5);
  }
  const s = welt(5), l = menschen(s, 900), v = (w) => s.volk(w.volk), um = (w, h) => TA.planStelle(w, v(w), h, 1), nacht = l.filter((w) => TA.beruf(w, v(w))?.[4] === 1), frueh = l.filter((w) => TA.beruf(w, v(w))?.[4] === 2), tagschicht = l.filter((w) => TA.beruf(w, v(w))?.[4] === 0); assert.ok(nacht.length > 10 && frueh.length > 10);
  const q = (a, h, c) => a.filter((w) => um(w, h) === c).length / a.length; assert.ok(q(nacht, 10, P.SCHLAF) > 0.9 && q(nacht, 22, P.ARBEIT) > 0.8, 'Nachtwache'); assert.ok(q(frueh, 5, P.ARBEIT) > 0.8, 'Bäcker und Fischer'); assert.ok(q(tagschicht, 2, P.SCHLAF) > 0.9 && q(tagschicht, 11, P.ARBEIT) > 0.7);
  const tagw = tagschicht[0], lerche = { ...tagw, ich: tagw.ich.slice() }, eule = { ...tagw, ich: tagw.ich.slice() }; lerche.ich[I.EULE] = 3; eule.ich[I.EULE] = 97; assert.notEqual(um(lerche, 6), P.SCHLAF); assert.equal(um(eule, 7.5), P.SCHLAF); assert.equal(um(lerche, 23), P.SCHLAF); assert.notEqual(um(eule, 23), P.SCHLAF);
  const kind = { ...tagw, alter: 70 }, alt = { ...tagw, alter: 800, maxAlter: 1000 }, pl = (w) => new Set(TA.tagesplan(s, w).map((p) => p.was)); assert.ok(pl(kind).has(P.SPIEL) && pl(kind).has(P.LERNEN) && !pl(kind).has(P.ARBEIT)); assert.ok(pl(alt).has(P.ERZAEHLEN)); assert.ok(TA.beruf(tagw, v(tagw))); assert.ok(BERUFE.length >= 45);
});

test('Ein Tag im Leben: Bedürfnisse und Plan verschieben die Taten, Gottes Wort und Not gehen vor', (t) => {
  const s = welt(3), v = s.voelker[0]; v.imKrieg = false; v.hungersnot = false; v.nahrung = 1e6; const l = menschen(s, 200); for (const w of l) { w.volk = v.id; w.char = undefined; w.tat = -1; w.ich[I.TUT] = 0; w.e = 0.8; w.tempo = 0; w.betet = w.flieht = false; w.re = w.schau = null; w.krank = 0; }
  const gehe = () => true, aus = new Float32Array(6), je = Array.from({ length: 24 }, () => ({})); let wahl = 0;
  for (let i = 0; i < TA.TAG * 3; i++) { s.takt++; for (const w of l) { TA.alltag(s, w); w.e = Math.max(0.1, w.e - 0.0042 * TA.verbrauch(w)); if (w.ich[I.TUT] && TA.raste(s, w, v, gehe)) { /* Pause */ } else if (w.tat >= 0) { if (--w.rest <= 0) w.tat = -1; } else { for (let k = 0; k < 6; k++) aus[k] = PE.streu(w.id, s.takt, k) - 0.5; TA.neigung(s, w, aus, v, 0); wahl++; if (!TA.pausiert(s, w, v, aus, 0)) { let b = 0; for (let k = 1; k < 6; k++) if (aus[k] > aus[b]) b = k; w.tat = b; w.rest = 45; } } if (i >= TA.TAG) { const h = Math.floor(TA.uhr(s)), k = w.ich[I.TUT] ? (TA.pauseVon(w.ich) === P.SCHLAF ? 'schlaf' : 'pause') : 'tat'; je[h][k] = (je[h][k] || 0) + 1; } } }
  const q = (h, k) => (je[h][k] || 0) / (je[h].schlaf + (je[h].pause || 0) + (je[h].tat || 0) || 1); t.diagnostic(`Schlaf um 3 Uhr ${(q(3, 'schlaf') * 100).toFixed(0)} %, um 12 Uhr ${(q(12, 'schlaf') * 100).toFixed(0)} %; Tat um 10 Uhr ${(q(10, 'tat') * 100).toFixed(0)} %`); assert.ok(q(3, 'schlaf') > 0.6); assert.ok(q(12, 'schlaf') < 0.25); assert.ok(q(10, 'tat') > 0.45);
  const m = l.reduce((a, w) => a + w.ich[I.MUEDE], 0) / l.length; assert.ok(m > 15 && m < 75, `Müdigkeit im Gleichgewicht: ${m}`); const satt = l.reduce((a, w) => a + w.e, 0) / l.length; assert.ok(satt > 0.5, `Allein von den Mahlzeiten satt: ${satt}`);
  // Lauter Ruf: kaum jemand macht weiter Pause. Hungersnot: Muße fällt aus.
  const zaehle = (laut, knapp, ruf = 0) => { const n = [0, 0]; for (let i = 0; i < 480; i += 7) { s.takt++; for (const w of l) { w.ich[I.TUT] = 0; aus.fill(0); aus[2] = laut; TA.neigung(s, w, aus, v, knapp); if (TA.pausiert(s, w, v, aus, knapp, ruf) && TA.pauseVon(w.ich) !== P.SCHLAF) n[TA.pauseVon(w.ich) === P.MAHL ? 0 : 1]++; } s.takt += 6; } return n; }; const still = zaehle(0, 0), ruf = zaehle(3, 0, 0.8), not = zaehle(0, 1); assert.ok(ruf[0] + ruf[1] < (still[0] + still[1]) * 0.3, `Gottes Ruf: ${ruf} gegen ${still}`); assert.ok(not[1] < still[1] * 0.4, `Not: ${not} gegen ${still}`);
  const fromm = l[0], aus1 = new Float32Array(6), aus2 = new Float32Array(6); fromm.ich[I.TREUE] = 95; TA.neigung(s, fromm, aus1, v, 0); fromm.ich[I.TREUE] = 5; TA.neigung(s, fromm, aus2, v, 0); assert.ok(aus1[3] > aus2[3] + 0.5);
});

test('Tiere: Tag, Nacht, Dämmerung, Licht und Tiefe', () => {
  const s = welt(); s.dino = null; const l = tiere(s, 900); for (const w of l) { w.e = 0.6 * (0.9 + w.gene[0] * 1.6 + w.gene[5] * 0.6); w.ich[I.MUEDE] = 60; }
  const anteil = (a, t, h) => a.filter((w, i) => TA.waehle(s, w, h, i * 13 + 1) === t).length / a.length, art = (...n) => l.filter((w) => n.includes(w.art)); const voegel = art('moewe', 'adler', 'urvogel'), riesen = art('langhals', 'dreihorn'), krake = art('krake'), zellen = l.filter((w) => !w.art && w.form < 2), echse = art('echse');
  assert.ok(anteil(riesen, T.SCHLAF, 1) > 0.5 && anteil(riesen, T.SCHLAF, 12) < 0.2); assert.ok(anteil(krake, T.SCHLAF, 12) > anteil(krake, T.SCHLAF, 1) + 0.3); assert.ok(anteil(voegel, T.RUFEN, 5) > anteil(voegel, T.RUFEN, 13) + 0.1, `Vögel rufen am Morgen: ${anteil(voegel, T.RUFEN, 5)}, mittags ${anteil(voegel, T.RUFEN, 13)}`); assert.ok(anteil(voegel, T.SCHLAF, 23) > 0.5);
  assert.ok(anteil(zellen, T.HOCH, 12) > 0.15 && anteil(zellen, T.HOCH, 0) === 0); assert.ok(anteil(zellen, T.TIEF, 0) > 0.2 && anteil(zellen, T.SCHLAF, 0) === 0); assert.ok(anteil(echse, T.SONNE, 10) > 0.25); s.dino = { von: 0, ende: 0 }; const pelz = l.filter((w) => !w.art && w.form === 4); assert.ok(anteil(pelz, T.SCHLAF, 12) > 0.4, 'kleine Säuger leben zur Saurierzeit nachts');
  for (const w of l) { const k = w.ich; for (let t = 0; t < 14; t++) { k[I.TUT] = t; const a = TA.trieb(s, w); assert.ok(Number.isFinite(a.dreh) && Math.abs(a.dreh) < 0.6 && a.schub >= 0 && a.schub <= 1.3); const b = TA.beschaeftigung(s, w); pruefe(b.text, w.art || w.form); assert.ok(b.pose); } const h = TA.hoehenlage(w); assert.ok(h >= 0 && h <= 1); }
  // Wer zum Schlafplatz will, kommt an und schläft dann
  const w = l.find((o) => o.art === 'langhals'); PE.setzeHeim(w, 10, 10); w.x = 0; w.z = 0; w.r = 3; w.ich[I.TUT] = T.SCHLAF; s.takt = 24000 - w.id % 20 + 1; let da = 0; for (let i = 0; i < 18 * 20 && !da; i++) { if ((s.takt + w.id) % 20 === 0) s.takt++; w.ich[I.TUT] = T.SCHLAF; const a = TA.trieb(s, w); if (a.schlaf) da = i; w.r += a.dreh; w.x += Math.cos(w.r) * 0.2 * a.schub; w.z += Math.sin(w.r) * 0.2 * a.schub; s.takt++; } assert.ok(da > 0, 'angekommen');
});

test('Besuch und Familie über zielPerson, ohne sie gilt der Freund', () => {
  const s = welt(2), v = s.voelker[0], l = s.wesen.filter((w) => w.volk === v.id), m = l[0], w = l.find((o) => o.alter > 130 && o !== m); let gefragt = null, n = 0;
  for (let i = 0; i < 1440 && !gefragt; i += 5) { s.takt += 5; const p = TA.planStelle(w, v, TA.uhr(s), TA.tag(s)); if (p === P.BESUCH || p === P.FAMILIE) TA.trefft(s, w, v, (a, b, c) => { gefragt = c; n++; return m; }); }
  assert.ok(n && ['besuch', 'familie'].includes(gefragt)); assert.ok(Number.isFinite(w.zx + w.zz)); assert.equal(typeof TA.trefft(s, w, v), 'boolean');
});

test('Was tut es gerade? Jede Tätigkeit hat Text und Haltung', () => {
  for (const st of [0, 2, 5, 7]) { const s = welt(st), l = menschen(s, 120); for (const w of l) { w.flieht = w.betet = false; w.schau = w.re = null; w.krank = 0; w.tempo = 0; const v = s.volk(w.volk); for (let h = 0; h < 480; h += 60) { s.takt += 60; for (const tut of [0, 1, 2, 11, 13, 14, 15, 40, 41, 42]) { w.ich[I.TUT] = tut; w.tat = (w.id + h / 60) % 7 - 1; w.tempo = h % 120 ? 0.2 : 0; const b = TA.beschaeftigung(s, w); pruefe(b.text, `${tut}`); pruefe(b.was, 'kurz'); assert.ok(TA.HALTUNG[b.pose], b.pose); } } const p = PE.portrait(s, w); for (const x of [p.text, p.speise, p.angst, p.abneigung, p.eigenheit, ...p.interessen, ...p.staerken]) pruefe(x, 'Steckbrief'); pruefe(PE.persoenlichLage(s, w), 'Sprach-KI'); } }
  const s = welt(7), w = menschen(s, 1)[0]; w.linie = 1; w.char = undefined; pruefe(PE.beschreibung(s, w), 'Maschine'); assert.equal(PE.gruppe(w), 'maschine'); const p = TA.tagesplan(s, w); assert.ok(!p.some((x) => x.was === P.SCHLAF) && p.some((x) => x.was === P.WARTUNG));
});

test('Laufzeit: unter 0,4 Mikrosekunden je Wesen und Takt', (t) => {
  const s = welt(4), T1 = tiere(s, 400), M = menschen(s, 400), aus = new Float32Array(6); for (const w of M) { w.tempo = 0; w.ich[I.TUT] = 0; } const miss = (l, f, n) => { let b = 1e9; for (let r = 0; r < 5; r++) { const a = performance.now(); for (let i = 0; i < n; i++) { s.takt++; for (const w of l) f(w); } b = Math.min(b, (performance.now() - a) / n / l.length * 1000); } return b; }; let x = 0;
  const tier = miss(T1, (w) => { const a = TA.trieb(s, w); x += a.dreh; }, 400), alltag = miss(M, (w) => TA.alltag(s, w), 400), wahl = miss(M, (w) => { aus.fill(0); w.ich[I.TUT] = 0; const v = s.volk(w.volk); TA.neigung(s, w, aus, v); TA.pausiert(s, w, v, aus); }, 40), rast = miss(M, (w) => { w.ich[I.TUT] = 1; w.rest = 99; TA.raste(s, w, s.volk(w.volk), () => true); }, 200), mensch = alltag + wahl / 35 + rast * 0.5;
  t.diagnostic(`Tier ${tier.toFixed(3)} µs, Mensch ${mensch.toFixed(3)} µs (alltag ${alltag.toFixed(3)}, Entscheidung ${wahl.toFixed(2)} alle 35 Takte, Pause ${rast.toFixed(3)})`); assert.ok(tier < 0.4, `${tier}`); assert.ok(mensch < 0.4, `${mensch}`); assert.ok(Number.isFinite(x));
});

// ---------- Eingebaut: dieselben Bausteine im laufenden Programm ----------
const laufe = (s, n, fn = null) => { for (let i = 0; i < n; i++) { s.schritt(); fn?.(s); } return s; };
test('Im laufenden Dorf: nachts schlafen die meisten, tags nicht, und jede Figur ist ein Mensch', { timeout: 300000 }, (t) => {
  const s = Simulation.laden(STAND); laufe(s, 2400); const je = Array.from({ length: 24 }, () => [0, 0, 0, 0]); let drin = 0, schlaf = 0;
  laufe(s, 1440, () => { const h = Math.floor(s.uhr); for (const w of s.wesen) if (w.volk >= 0 && w.linie !== 1) { const p = TA.pauseVon(w.ich); je[h][0]++; if (p === P.SCHLAF) { je[h][1]++; if (w.tempo < 0.05) { schlaf++; if (w.drin) drin++; } } else if (w.tat >= 0 && w.tat !== 4 || w.betet) je[h][2]++; else je[h][3]++; if (w.drin) assert.ok(s.volk(w.volk).haeuser.some((b) => b.id === w.drin)); } });
  const q = (a, b, k) => { let n = 0, m = 0; for (let h = a; h < b; h++) { n += je[h][0]; m += je[h][k]; } return m / n; }; t.diagnostic(`${s.menschen} Menschen. Schlaf 0 bis 5 Uhr ${(q(0, 5, 1) * 100).toFixed(0)} %, 10 bis 16 Uhr ${(q(10, 16, 1) * 100).toFixed(0)} %; bei der Arbeit 10 bis 16 Uhr ${(q(10, 16, 2) * 100).toFixed(0)} %; ${(drin / schlaf * 100).toFixed(0)} % der Schlafenden im eigenen Haus`);
  assert.ok(q(0, 5, 1) > 0.6 && q(0, 5, 1) < 0.9); assert.ok(q(10, 16, 1) < 0.2); assert.ok(q(10, 16, 2) > 0.45); assert.ok(drin / schlaf > 0.6);
  const n = s.wesen.filter((w) => w.volk >= 0).length; assert.equal(s.inselbewohner, n); assert.ok(s.wesen.every((w) => w.ich?.length === PE.LAENGE)); const kuehe = s.wesen.filter((w) => w.zahm !== undefined); for (const w of kuehe) { assert.equal(w.form, 4); assert.ok(w.volk < 0 && s.volk(w.zahm)); }
  const b = Simulation.laden(s.sichern()); assert.deepEqual(b.wesen.map((w) => [w.id, w.haus, w.zahm, PE.packe(w.ich)]), s.wesen.map((w) => [w.id, w.haus, w.zahm, PE.packe(w.ich)])); assert.equal(b.uhr, s.uhr); laufe(b, 60);
});
test('Der Charakter entscheidet mit: Fleißige arbeiten mehr, Nachteulen wachen nachts, Mutige helfen beim Feuer', { timeout: 300000 }, async (t) => {
  // Ein Dorf hat nur etwa 70 Leute je Drittel: drei Läufe zusammen
  let s = null; const L = [], d = new Map(); for (let lauf = 0; lauf < 3; lauf++) { s = Simulation.laden(STAND); s.z.s += lauf * 7919; laufe(s, 3000); const welt = s, neu = s.wesen.filter((w) => w.volk >= 0 && w.alter > 140 && w.alter < 900 && w.linie !== 1); for (const w of neu) d.set(w, [0, 0, 0, 0, welt]); L.push(...neu);
  laufe(s, 960, () => { const nacht = s.uhr >= 23 || s.uhr < 4; for (const w of neu) if (!w.tot) { const q = d.get(w), p = TA.pauseVon(w.ich); if (!p && w.tat >= 0 && w.tat !== 4) q[0]++; if (nacht) { q[1]++; if (p !== P.SCHLAF) q[2]++; } if (!p && w.tat === 4) q[3]++; } }); }
  const A = L.filter((w) => d.get(w)[1] > 60), teil = (z, f, nur = () => true) => { const l = A.filter(nur).sort((a, b) => PE.zug(a, z) - PE.zug(b, z)), n = Math.floor(l.length / 3), m = (x) => x.reduce((a, w) => a + f(d.get(w)), 0) / x.length; return [m(l.slice(0, n)), m(l.slice(-n))]; };
  const fl = teil(I.FLEISS, (q) => q[0]), eu = teil(I.EULE, (q) => q[2] / (q[1] || 1), (w) => !TA.beruf(w, d.get(w)[4].volk(w.volk))?.[4]), ge = teil(I.GESELLIG, (q) => q[3]); t.diagnostic(`${A.length} Erwachsene, oberes gegen unteres Drittel: Arbeit ${(fl[1] / fl[0]).toFixed(2)}, nachts wach ${(eu[1] / eu[0]).toFixed(2)}, unter Leuten ${(ge[1] / ge[0]).toFixed(2)}`);
  assert.ok(fl[1] > fl[0] * 1.04); assert.ok(eu[1] > eu[0] * 1.15); assert.ok(ge[1] > ge[0] * 1.1);
  const { waehleAntwort } = await import('../public/sim/wahrnehmung.js'), l = [...A].sort((a, b) => PE.zug(a, I.MUT) - PE.zug(b, I.MUT)), n = Math.floor(l.length / 3), helfer = (x) => { let k = 0; x.forEach((w, i) => { for (let r = 0; r < 8; r++) if (waehleAntwort(s, w, { art: 'feuer', nr: i * 9 + r, stark: 0.8, gut: -1, r: 16, x: w.x + 5, z: w.z, wer: 0 }, 5) === 'helfen') k++; }); return k / x.length / 8; };
  assert.ok(helfer(l.slice(-n)) > helfer(l.slice(0, n)) + 0.15, 'Mutige helfen');
});
test('ein Spielstand der Version 3 von vor dem Umbau bekommt Persönlichkeiten, Uhr und Beziehungen und läuft weiter', { timeout: 300000 }, (t) => {
  const alt = gunzipSync(readFileSync(new URL('./alt-v3.json.gz', import.meta.url))).toString(), d = JSON.parse(alt); assert.equal(d.version, 3); assert.ok(!d.wesen[0].ich && d.uhrAb === undefined);
  const s = Simulation.laden(alt); assert.equal(s.takt, d.takt); assert.equal(s.wesen.length + s.geboren.length, d.wesen.length); assert.ok(s.wesen.every((w) => w.ich?.length === PE.LAENGE)); assert.ok(s.uhr >= 0 && s.uhr < 24); const vor = s.menschen; laufe(s, 1500); for (const w of s.wesen) assert.ok(Number.isFinite(w.x + w.z + w.e + w.alter));
  assert.ok(s.menschen > vor * 0.7, `${vor} → ${s.menschen}`); assert.ok(s.wesen.some((w) => w.liebe > 0 && w.volk >= 0)); laufe(s, 5); s.zaehle(false); const j = s.sichern(); assert.deepEqual(JSON.parse(Simulation.laden(j).sichern()), JSON.parse(j)); t.diagnostic(`${vor} Menschen geladen, nach 1500 Takten ${s.menschen}`);
});
