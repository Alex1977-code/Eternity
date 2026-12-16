import test from 'node:test';
import assert from 'node:assert/strict';
import { dorf, stunde } from './dorf.mjs';
import { Simulation } from '../public/sim/simulation.js';
import { DIALOGE, GEDANKEN } from '../public/sim/dialoge.js';
import { geburt, I } from '../public/sim/persoenlichkeit.js';
import * as bz from '../public/sim/beziehungen.js';
import { REIZ, REAKTION, ereignisNahe, waehleAntwort, antworte, bewerte, wahrnehmungsTakt, wahrnehmungsNeigung, REIZSAETZE, abschied } from '../public/sim/wahrnehmung.js';

const { ART, B, ERWACHSEN, finde, eintrag } = bz, leute = (s) => s.wesen.filter((w) => w.volk >= 0 && !w.tot), erwachsen = (s) => leute(s).filter((w) => w.alter >= ERWACHSEN && w.linie !== 1), schnitt = (l) => l.reduce((a, b) => a + b, 0) / l.length;
// Teure Dorfläufe nur einmal je Saat
const DAUER = 4000, laeufe = new Map();
function lauf(saat) {
  if (laeufe.has(saat)) return laeufe.get(saat); const d = dorf(saat), s = d.sim, c = { d, s, anteil: [], freunde: [], rivalen: [], fehler: new Set(), texte: new Set(), reden: 0, n: 0, kinder: 0, gemeinsam: 0, verliebt: new Set(), fertig: 0 }; laeufe.set(saat, c); let k = 0; const kennt = new Set(s.wesen.map((w) => w.id));
  for (let i = 0; i < DAUER; i++) {
    d.takt();
    for (; k < s.verlauf.length; k++) {
      const v = s.verlauf[k], a = finde(s, v.a), b = finde(s, v.b); if (v.art === 'verliebt') c.verliebt.add(v.a); if (v.art === 'geschafft') c.fertig++;
      if (v.art !== 'paar' && v.art !== 'bund' || !a || !b) continue; if (a.alter < ERWACHSEN || b.alter < ERWACHSEN) c.fehler.add(`Paar mit ${a.alter} und ${b.alter}`); if (bz.verwandt(a, b)) c.fehler.add('Verwandte als Paar'); if (Math.abs(a.alter - b.alter) > 321) c.fehler.add('Altersabstand');
    }
    for (const w of s.wesen) if (w.volk >= 0 && w.band && !kennt.has(w.id)) { kennt.add(w.id); if (w.band[0]) { c.kinder++; const m = finde(s, w.band[0]), p = finde(s, w.band[1]); if (m && p && m.liebe === p.id) c.gemeinsam++; } }
    if (i % 25 === 0) for (const w of leute(s)) {
      c.n++; if (w.band?.[B.SPRICHT] > s.takt && w.band[B.POSE] < 16) c.reden++; if (!w.bez) continue; if (w.bez.length > bz.bekannteGrenze(w)) c.fehler.add('zu viele Bekannte'); if (w.liebe && finde(s, w.liebe)?.liebe !== w.id) c.fehler.add('einseitiger Partner'); if (w.liebe && w.alter < ERWACHSEN) c.fehler.add('Kind mit Partner');
      for (const e of w.bez) { if (!finde(s, e[0]) && !s.geboren.some((q) => q.id === e[0])) c.fehler.add('Verweis auf Tote'); if (!Number.isInteger(e[1]) || Math.abs(e[1]) > 100 || !(e[2] >= 0 && e[2] <= 10)) c.fehler.add(`Eintrag ${e}`); if (e[0] === w.id) c.fehler.add('kennt sich selbst'); } if (w.sagt) c.texte.add(w.sagt.text); if (w.re?.text) c.texte.add(w.re.text);
    }
    if (i > 1200 && i % 100 === 0) { const e = erwachsen(s); c.anteil.push(e.filter((w) => w.liebe > 0).length / e.length); c.freunde.push(schnitt(e.map((w) => w.bez.filter((x) => x[2] === ART.FREUND).length))); c.rivalen.push(schnitt(e.map((w) => w.bez.filter((x) => x[2] === ART.RIVALE || x[2] === ART.FEIND).length))); }
  }
  return c;
}
const zaehle = (s, art) => s.verlauf.filter((v) => v.art === art).length;

test('Wortwechsel: mindestens 150 verschiedene Satzpaare, für jede Zeit, ohne Lücken', () => {
  let paare = 0; const gesehen = new Set();
  for (const [k, l] of Object.entries(DIALOGE)) {
    for (let ep = 0; ep < 4; ep++) assert.ok(l.some((d) => d[0] <= ep && d[1] >= ep), `${k} schweigt in Epoche ${ep}`);
    for (const d of l) {
      const t = d.slice(2); assert.ok(d[0] >= 0 && d[1] <= 3 && d[0] <= d[1] && t.length >= 2 && t.length <= 4, `${k}: ${t}`); for (let i = 0; i + 1 < t.length; i += 2) { const p = `${t[i]}|${t[i + 1]}`; assert.ok(!gesehen.has(p), `doppelt: ${p}`); gesehen.add(p); paare++; }
      for (const q of t) { assert.ok(q.length <= 90 && /[.!?…“]$/.test(q), `${k}: ${q}`); const f = bz.fuelle(q, 'Kari', 'Momo', 'Tenlo'); assert.ok(!/[{}]|undefined/.test(f), f); assert.ok(!/ {2}|–|—/.test(q), q); } if (/\{C\}/.test(t.join()) && !/klatsch|eifersucht/.test(k)) assert.fail(`${k} nennt eine dritte Person`);
    }
  }
  assert.ok(paare >= 150, `${paare} Satzpaare`); for (const l of Object.values(GEDANKEN)) assert.ok(l.length >= 3);
});

test('Dorfalltag: Paare finden sich, einige trennen sich, es gibt Freunde und Rivalen', () => {
  const R = []; for (const saat of [1, 2]) {
    const { s, anteil, freunde, rivalen, fehler, n, reden, verliebt } = lauf(saat), a = schnitt(anteil), q = zaehle(s, 'trennung') / zaehle(s, 'paar');
    assert.deepEqual([...fehler], [], 'verletzte Regeln'); assert.ok(a > 0.45 && a < 0.78, `${(a * 100).toFixed(0)} % der Erwachsenen in einer Beziehung`); assert.ok(q > 0.1 && q < 0.35, `${(q * 100).toFixed(0)} % Trennungen`);
    assert.ok(schnitt(freunde) > 0.25 && schnitt(freunde) < 3, `${schnitt(freunde).toFixed(2)} Freunde`); R.push(schnitt(rivalen)); assert.ok(schnitt(rivalen) < 1.2); if (R.length === 2) assert.ok(schnitt(R) > 0.1, `${R.map((x) => x.toFixed(2))} Rivalen`);
    for (const art of ['verliebt', 'korb', 'bund', 'streit', 'versoehnt', 'eifersucht', 'trauer', 'geburt', 'vorhaben']) assert.ok(zaehle(s, art) > 0, `nie: ${art}`); assert.ok(zaehle(s, 'versoehnt') < zaehle(s, 'streit') && zaehle(s, 'korb') < verliebt.size); assert.ok(reden / n < 0.06, `${(reden / n * 100).toFixed(1)} % der Zeit im Gespräch stehen geblieben`);
  }
});

test('Paare bekommen die meisten Kinder, Verwandte und Kinder kommen nie infrage', () => {
  const { s, kinder, gemeinsam } = lauf(1); assert.ok(kinder > 100 && gemeinsam / kinder > 0.4, `${gemeinsam} von ${kinder} Kindern haben ein Paar als Eltern`);
  for (const v of s.voelker) for (let i = 0; i < 20; i++) { s.takt++; const p = bz.elternpaar(s, v); if (!p) continue; const [a, b] = p; assert.ok(a.volk === v.id && a.liebe === b.id && b.liebe === a.id && !bz.verwandt(a, b) && a.alter >= ERWACHSEN && b.alter >= ERWACHSEN); }
  const l = leute(s), kind = l.find((w) => w.alter < 200), gross = l.find((w) => w.alter > 400); assert.equal(bz.koennten(s, kind, gross), false); const e = l.filter((w) => w.band[0]); for (const w of e.slice(0, 40)) for (const o of e.slice(0, 40)) if (w !== o && w.band[0] === o.band[0]) assert.ok(bz.verwandt(w, o) && !bz.koennten(s, w, o), 'Geschwister');
  assert.ok(!bz.abstandErlaubt(300, 460) && bz.abstandErlaubt(300, 440) && !bz.abstandErlaubt(600, 1000));
});

test('Texte über Menschen sind vollständig', () => {
  const { s, texte } = lauf(1); for (const t of texte) assert.ok(t && !/undefined|NaN|[{}]|null/.test(t), t); assert.ok(texte.size > 60, `${texte.size} verschiedene Sätze gehört`); const stand = new Set(), art = new Set();
  for (const w of leute(s)) { const t = [bz.beziehungsStatus(s, w), bz.beziehungsLage(s, w), bz.beziehungsGedanke(s, w), bz.vorhabenText(s, w), ...bz.beziehungsBlatt(s, w).map((q) => { art.add(q.art); return `${q.name} ${q.art}`; })].join(' '); assert.ok(!/undefined|NaN|[{}]|null/.test(t), t); stand.add(bz.beziehungsStatus(s, w).split(' ')[0]); }
  assert.ok(stand.size >= 3, [...stand].join()); assert.ok(art.size >= 5, [...art].join());
});

test('Dasselbe Feuer, viele Antworten', () => {
  const { sim: s, takt } = dorf(3); for (let i = 0; i < 60; i++) takt(); const v = s.voelker.reduce((a, b) => (a.pop > b.pop ? a : b)); for (const w of leute(s)) w.re = w.posse = null; for (const w of s.wesen) w.band && (w.band[B.MUSSE] = 0);
  const e = ereignisNahe(s, v.x, v.z, 22, { art: 'feuer', stark: 0.8, gut: -1 }), was = {}; for (const w of leute(s)) if (Math.hypot(w.x - v.x, w.z - v.z) < 22) { const a = waehleAntwort(s, w, e); was[a] = (was[a] || 0) + 1; } assert.ok(Object.keys(was).length >= 4, JSON.stringify(was)); assert.ok(Math.max(...Object.values(was)) < Object.values(was).reduce((a, b) => a + b) * 0.75, JSON.stringify(was));
  for (let i = 0; i < 14; i++) takt(); const re = leute(s).filter((w) => w.re?.was).map((w) => w.re.was); assert.ok(new Set(re).size >= 3, re.join()); assert.ok(leute(s).some((w) => w.re?.was && w.re.text));
  // Mut und Güte helfen, Angst läuft davon
  const w = leute(s).find((q) => q.alter > 350 && !q.char && q.linie !== 1), oft = (f, was2) => { const a = w.ich, an = w.angst; w.ich = Uint8Array.from(a); f(w); let n = 0; for (let i = 0; i < 200; i++) if (waehleAntwort(s, w, { ...e, nr: 9000 + i }, 6) === was2) n++; w.ich = a; w.angst = an; return n; };
  const held = (q) => { q.ich[I.MUT] = 92; q.ich[I.GUETE] = 92; q.angst = 0; }, hase = (q) => { q.ich[I.MUT] = 6; q.ich[I.GUETE] = 30; q.angst = 0.6; }; assert.ok(oft(held, 'helfen') > oft(hase, 'helfen') * 3 + 20); assert.ok(oft(hase, 'fliehen') > oft(held, 'fliehen') * 3 + 20);
});

test('Wer die Liebsten in Not sieht, hilft zuerst ihnen', () => {
  // Mehrere Paare nacheinander: Wer ohnehin fast jedem hilft, taugt nicht für den Vergleich
  const { s } = lauf(1); let geprueft = 0; for (const w of leute(s)) { const p = finde(s, w.liebe); if (!p || w.linie === 1 || w.krank || w.char || geprueft > 2) continue; const andere = leute(s).filter((q) => q !== w && q !== p && !eintrag(w, q.id)).slice(0, 4); assert.equal(bz.retteZuerst(s, w, [...andere.map((q) => q.id), p.id]), p); const ich = w.ich; w.ich = Uint8Array.from(ich); w.ich[I.MUT] = w.ich[I.GUETE] = 35; w.band[B.LERN] = 0;
  const e = (wer, nr) => ({ nr, art: 'unfall', x: w.x + 4, z: w.z, r: 14, stark: 0.7, gut: -1, wer }), zahl = (wer) => { let n = 0; for (let i = 0; i < 300; i++) { const a = waehleAntwort(s, w, e(wer, 5000 + i)); if (a === 'helfen' || a === 'troesten') n++; } return n; }, fremd = zahl(andere[0].id); if (fremd < 230) { geprueft++; assert.ok(zahl(p.id) > fremd * 1.15, `${zahl(p.id)} gegen ${fremd}`); } w.ich = ich; } assert.ok(geprueft > 0);
});

test('Aus Erfahrung wird Gewohnheit: Gelungene Hilfe macht hilfsbereiter', () => {
  const { s } = lauf(2); let w = null; const zahl = () => { let n = 0; for (let i = 0; i < 300; i++) if (waehleAntwort(s, w, { nr: 7000 + i, art: 'unfall', x: w.x + 5, z: w.z, r: 14, stark: 0.5, gut: -1, wer: 0 }) === 'helfen') n++; return n; };
  for (const q of leute(s)) if (q.alter > 350 && q.linie !== 1) { w = q; const l = w.band[B.LERN]; w.band[B.LERN] = 0; const n = zahl(); w.band[B.LERN] = l; if (n > 60 && n < 220) break; }      // jemand, der weder immer noch nie hilft: Sonst ist nach oben oder unten kein Platz
  const alt = w.band[B.LERN]; w.band[B.LERN] = 0; const vorher = zahl(); for (let i = 0; i < 5; i++) bewerte(s, w, 'helfen', 0.7); const gut = zahl(); w.band[B.LERN] = 0; for (let i = 0; i < 5; i++) bewerte(s, w, 'helfen', -0.7); const schlecht = zahl(); w.band[B.LERN] = alt; assert.ok(gut > vorher + 10 && schlecht < vorher - 10, `${schlecht} < ${vorher} < ${gut}`); assert.ok([...w.kultur].every(Number.isFinite));
});

test('Beziehungen färben das Kultur-Netz und die Belohnung', () => {
  const { s } = lauf(1); for (const u of s.voelker) { u.nahrung = u.pop * 2; u.hungersnot = false; } const w = leute(s).find((q) => q.liebe > 0 && finde(s, q.liebe) && q.linie !== 1), p = finde(s, w.liebe), leer = () => new Array(6).fill(0);
  w.band[B.VOR] = w.band[B.ZANK] = w.band[B.TRAUER] = 0; assert.ok(bz.beziehungsNeigung(s, w, leer(), 19)[4] > bz.beziehungsNeigung(s, w, leer(), 10)[4], 'abends zieht es Paare zueinander'); p.x = w.x + 1; p.z = w.z; s.ordne(); const froh = bz.lohnZuschlag(s, w, 4); const f0 = bz.arbeitsFaktor(s, w); w.band[B.ZANK] = p.id; w.band[B.ZANKBIS] = s.takt + 50; assert.ok(bz.lohnZuschlag(s, w, 4) < froh); assert.ok(bz.arbeitsFaktor(s, w) < f0 - 0.1, 'nach Streit geht die Arbeit schlechter'); w.band[B.ZANK] = 0;
  let n = 0; for (let i = 0; i < 200; i++) { s.takt++; if (bz.zielPerson(s, w, 4) === p) n++; } assert.ok(n > 60, `${n} von 200 Wegen führen zum Partner`); const r = leute(s).find((q) => q !== w && q !== p); const alle = w.bez; w.bez = [[r.id, -60, ART.RIVALE]]; r.x = w.x + 2; r.z = w.z; assert.equal(bz.meide(s, w), r); w.bez = alle;
});

test('Gemeinsame Vorhaben: Eine Gruppe findet sich, jemand führt, Streit bremst', () => {
  const { sim: s, takt } = dorf(5); for (let i = 0; i < 200; i++) takt(); s.vorhaben.length = 0; for (const w of leute(s)) w.band[B.VOR] = 0; const v = s.voelker.reduce((a, b) => (a.pop > b.pop ? a : b)); let h = null; for (const w of leute(s)) if (w.volk === v.id && w.alter > 250 && w.linie !== 1 && !w.krank && (h = bz.beginneVorhaben(s, 'forschung', w, v))) break;
  assert.ok(h && h.leute.length >= 2 && h.leute.length <= 7 && h.leute.includes(h.chef) && h.faul !== h.chef); assert.equal(new Set(h.leute).size, h.leute.length); for (const id of h.leute) assert.equal(bz.vorhabenVon(s, finde(s, id)), h); assert.ok(!/undefined/.test(bz.vorhabenText(s, finde(s, h.leute[1]))));
  const schnell = (zank) => { const g = structuredClone(h), l = h.leute.map((id) => finde(s, id)).filter(Boolean); s.vorhaben = [g]; for (const w of l) { w.band[B.VOR] = g.id; w.tat = 2; w.x = v.x; w.z = v.z; w.band[B.ZANK] = 0; } if (zank) l[0].band[B.ZANK] = l[1].id; s.takt = Math.floor(s.takt / 10) * 10 + 10; if (s.takt % 60 === 0) s.takt += 10; const t = s.wesen; s.wesen = []; bz.beziehungsTakt(s); s.wesen = t; return g.fort; }, ruhig = schnell(false), streit = schnell(true); assert.ok(ruhig > 0 && streit < ruhig * 0.6, `${ruhig} und ${streit}`); assert.ok(lauf(1).fertig + lauf(2).fertig > 5, 'Vorhaben gelingen auch');
});

test('Tod löst alle Bande und hinterlässt Trauer', () => {
  const { sim: s, takt } = dorf(4); for (let i = 0; i < 500; i++) takt(); const w = leute(s).find((q) => q.liebe > 0 && finde(s, q.liebe)), p = finde(s, w.liebe); s.schutz = false; s.stirb(w, 'alter'); assert.equal(p.liebe, 0); assert.ok(p.band[B.TRAUER] > s.takt); assert.ok(p.erinnerung.some((e) => e.text.includes(w.name) && e.text.includes('ist tot'))); for (const q of s.wesen) if (!q.tot) assert.ok(!q.bez || !eintrag(q, w.id)); assert.ok(bz.beziehungsStatus(s, p).startsWith('In Trauer')); for (let i = 0; i < 5; i++) takt();
});

test('Speicherbedarf: unter 80 Zeichen je Mensch, und nichts geht verloren', () => {
  const { s } = lauf(1); let summe = 0, n = 0; for (const w of leute(s)) { const t = bz.packe(w, s.takt), q = { id: w.id, bez: null, char: w.char }; if (!w.char) { assert.ok(`"bez":"${t}",`.length <= 80, `${t.length} Zeichen`); summe += t.length; n++; } bz.entpacke(q, t, s.takt); assert.deepEqual(q.bez, w.bez); assert.equal(q.liebe, w.liebe); if (w.liebe) assert.equal(q.seit, w.seit); for (const i of [0, 1, 2, 3, 4, 5, B.EX, B.KIND, B.ZANK, B.LERN, B.LERN + 1]) assert.equal(q.band[i], w.band[i], `Platz ${i}`); if (w.band[B.TRAUER] > s.takt) assert.equal(q.band[B.TRAUER], w.band[B.TRAUER]); }
  assert.ok(summe / n < 72, `im Mittel ${(summe / n).toFixed(1)}`); assert.ok(JSON.stringify(s.reize).length + JSON.stringify(s.vorhaben).length + JSON.stringify(s.gespraeche).length < 9000);
});

test('Gleicher Anfang, gleiche Geschichte, und der Zufallsstrom der Welt bleibt unberührt', () => {
  const bild = (d) => JSON.stringify(leute(d.sim).map((w) => [w.id, w.bez, w.liebe, w.re?.was])) + d.sim.verlauf.length, a = dorf(7), b = dorf(7); for (let i = 0; i < 400; i++) { a.takt(); b.takt(); } assert.equal(bild(a), bild(b)); const s = a.sim, z = s.z.s; for (let i = 0; i < 200; i++) { s.takt++; wahrnehmungsTakt(s, stunde(s)); bz.beziehungsTakt(s); } assert.equal(s.z.s, z, 'sim.z wurde benutzt');
});

test('Bekannte Persönlichkeiten: alte Beziehungen werden übernommen, Entschlüsse laufen weiter', async () => {
  const { charaktere, beziehungen, voller } = await import('../public/sim/charakter.js'); const { sim: s, takt } = dorf(6); for (let i = 0; i < 300; i++) takt(); const c = charaktere(s); assert.ok(c.length >= 2); const [a, b] = c; for (const w of [a, b]) { if (w.liebe > 0) { const p = finde(s, w.liebe); bz.trenne(s, w, p, true); } w.bez.length = 0; w.char.bez = {}; w.char.schwarm = null; w.char.liebe = null; }
  a.char.bez = { [b.id]: 0.95, 999999: 0.5 }; b.char.bez = { [a.id]: 0.95 }; a.char.liebe = b.id; b.char.liebe = a.id; bz.uebernimmChar(s, a); bz.uebernimmChar(s, b); assert.ok(a.liebe === b.id && b.liebe === a.id && eintrag(a, b.id)[2] === ART.BUND && !eintrag(a, 999999)); bz.spiegleChar(a); assert.equal(a.char.liebe, b.id); assert.ok(a.char.bez[b.id] > 0.8); assert.ok(beziehungen(s, a).some((q) => q.name === voller(b) && q.art === 'große Liebe'));
});

test('Tiere: Paare, Junge bei der Mutter, Flucht vor dem Feuer, Warnrufe nur für die eigene Art', () => {
  const { s } = lauf(2), t = s.wesen.filter((w) => w.volk < 0 && w.form >= 2 && !w.tot); assert.ok(zaehle(s, 'tierpaar') > 5); const p = t.find((w) => w.liebe > 0 && finde(s, w.liebe)); if (p) assert.equal(finde(s, p.liebe).liebe, p.id); const [m, k] = t; k.mutter = m.id; k.alter = 20; k.x = m.x + 6; k.z = m.z; assert.equal(bz.gefaehrte(s, k), m);
  const { sim: q } = dorf(9), land = q.wesen.filter((w) => w.volk < 0 && w.form >= 3 && !w.art); assert.ok(land.length > 3); const o = land[0]; for (const w of land) { w.schreck = null; w.x = o.x + (w.id % 5); w.z = o.z + (w.id % 3); w.wahr = 0; } q.ordne(); ereignisNahe(q, o.x, o.z, 20, { art: 'feuer', stark: 1 }); for (let i = 0; i < 4; i++) { q.takt++; wahrnehmungsTakt(q); } const weg = land.filter((w) => w.schreck?.gut < 0).length; assert.ok(weg > land.length * 0.4, `${weg} von ${land.length} fliehen`);
});

test('Häufige Reize haben je Antwort mindestens acht Sätze, und stirbt jemand an Altersschwäche, reagieren fast nur Angehörige und Bekannte', () => {
  for (const art of ['tod', 'geburt', 'gebaeude', 'streit', 'regen', 'nacht', 'hochzeit']) for (const [was, l] of Object.entries(REIZSAETZE[art])) { assert.ok(new Set(l).size >= 8, `${art}/${was}: ${l.length}`); for (const q of l) assert.ok(q.length <= 90 && /[.!?…]$/.test(q) && !/ {2}|–|—/.test(q), q); }
  const { s } = lauf(1), l = leute(s), kennt = (w, t) => w.liebe === t.id || w.mutter === t.id || t.mutter === w.id || bz.verwandt(w, t) || Math.abs(eintrag(w, t.id)?.[1] ?? 0) >= 20; let fremd = 0, nah = 0, da = 0;
  for (const t of l.slice(0, 60)) { for (const w of l) { w.re = null; w.sagt = null; } abschied(s, t); for (const w of l) if (w !== t && (w.x - t.x) ** 2 + (w.z - t.z) ** 2 < 81) { const r = !!(w.re || w.sagt); if (kennt(w, t)) nah += r; else { da++; fremd += r; } } }
  assert.ok(nah > 0 && fremd < da * 0.04, `${fremd} von ${da} Fremden, ${nah} Bekannte`);
});

test('Reize: feste Liste, die sich selbst leert, und jede Antwort hat Worte und Haltung', () => {
  const { sim: s, takt } = dorf(8); for (let i = 0; i < 20; i++) takt(); for (let i = 0; i < 90; i++) ereignisNahe(s, (i * 37) % 80 - 40, (i * 53) % 80 - 40, 12, { art: Object.keys(REIZ)[i % 24], stark: (i % 10) / 10 }); assert.ok(s.reize.length <= 32); ereignisNahe(s, 0, 0, 10, { art: 'unbekanntes Ding', gut: -1 }); assert.ok(s.reize.some((e) => e?.art === 'unglueck')); const n = new Array(6).fill(0); wahrnehmungsNeigung(s, leute(s)[0], n); assert.ok(n.every(Number.isFinite));
  for (const [art, R] of Object.entries(REIZ)) { let stumm = 0; for (const [was, A] of R.k) { assert.equal(A, REAKTION[was]); if (art === 'warnruf') continue; const w = leute(s).find((q) => q.alter > 350 && q.linie !== 1 && !q.betet); w.re = null; w.sagt = null; w.band[B.MUSSE] = 0; for (let i = 0; i < 40 && !w.re; i++) { w.band[B.MUSSE] = 0; antworte(s, w, { nr: i * 7 + 1, art, x: w.x + 3, z: w.z, r: 12, stark: 1, gut: R.gut, wer: 0 }, was); } if (A.re) { assert.equal(w.re.art, A.re); if (!w.re.text) stumm++; } w.re = null; } assert.ok(stumm <= 2, `${art}: ${stumm} Antworten ohne Worte`); }
  for (let i = 0; i < 260; i++) takt(); assert.ok(s.reize.filter((e) => e && e.bis <= s.takt).length === 0);
});

test('Laufzeit: Wahrnehmung unter 0,5 Mikrosekunden je Wesen und Takt', () => {
  const { s } = lauf(1); const N = 1500; let tw = 0, tb = 0; for (let i = 0; i < N; i++) { s.takt++; if (i % 90 === 0) ereignisNahe(s, s.voelker[0].x, s.voelker[0].z, 18, { art: 'feuer', stark: 0.7 }); const a = performance.now(); wahrnehmungsTakt(s, stunde(s)); const b = performance.now(); bz.beziehungsTakt(s); tb += performance.now() - b; tw += b - a; }
  const w = tw * 1000 / N / s.wesen.length, m = tb * 1000 / N / leute(s).length; console.log(`    ${s.wesen.length} Wesen, ${leute(s).length} Menschen: Wahrnehmung ${w.toFixed(3)} µs je Wesen und Takt, Beziehungen ${m.toFixed(3)} µs je Mensch und Takt`); assert.ok(w < 0.5, `${w}`); assert.ok(m < 3, `${m}`);
});
