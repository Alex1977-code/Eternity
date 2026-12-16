// Der Browserspeicher: alte Welten bleiben erhalten, Welten mischen sich nie, beschädigte Kopien schaden nicht
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

// Kleinste Nachbildung von IndexedDB: ein Speicher je Datenbank, Vorgänge ganz oder gar nicht
const datenbanken = new Map(); let kaputt = false;
globalThis.indexedDB = { open(name) {
  const a = {}; setTimeout(() => {
    if (!datenbanken.has(name)) datenbanken.set(name, new Map());
    a.result = { createObjectStore() {}, transaction: (_, art) => { const t = {}, vorher = new Map(datenbanken.get(name)), neu = new Map(vorher), anfrage = (w) => ({ result: w }); t.objectStore = () => ({ get: (k) => anfrage(neu.get(k)), getKey: (k) => anfrage(neu.has(k) ? k : undefined), getAllKeys: () => anfrage([...neu.keys()]), put: (w, k) => { neu.set(k, structuredClone(w)); }, clear: () => { neu.clear(); } });
      setTimeout(() => { if (kaputt && art === 'readwrite') { t.error = new Error('Speicher voll'); t.onabort?.(); } else { datenbanken.set(name, neu); t.oncomplete?.(); } }, 1); return t; } };
    a.onupgradeneeded?.(); a.onsuccess(); }, 1); return a; } };
const S = await import('../public/ui/speicher.js');
const insel = (saat, takt, neu = false) => JSON.stringify({ saat, takt, wesen: [], ...(neu && { vorhaben: [] }) });
const land = (saat, i, takt = 5) => JSON.stringify({ saat: S.landSaat(saat, i), takt, wesen: [], ort: i });

test('die jüngste heile Kopie zählt, beschädigte werden übergangen', () => {
  const alt = insel(1, 100), jung = insel(1, 200); assert.equal(S.reihe([alt, jung])[0].text, jung); assert.equal(S.reihe([jung.slice(0, 20), alt])[0].text, alt); assert.equal(S.reihe([null, alt]).length, 1); assert.equal(S.reihe(['{}', null])[0].k, null);
});
test('eine Welt aus der alten Fassung bleibt unverändert liegen und wird nie überschrieben', async () => {
  const h = insel(7, 69500); await S.ersetze([['haupt', h], ['laender', [2, 5, 9]], ['ort2', land(7, 2)], ['ort5', land(7, 5)], ['ort9', land(8, 9)]]);
  assert.equal(await S.bewahreAlt(h), true); assert.deepEqual(await S.alteWelten(), ['7@69500']); const d = JSON.parse(await S.alteWelt('7@69500')); assert.equal(d.haupt, h); assert.deepEqual(d.orte, [land(7, 2), land(7, 5)], 'das Land einer fremden Welt gehört nicht dazu');
  await S.ersetze([['haupt', insel(7, 69500)], ['laender', []]]); await S.bewahreAlt(h); assert.equal(JSON.parse(await S.alteWelt('7@69500')).orte.length, 2, 'nie überschreiben'); await S.loesche(); assert.deepEqual(await S.alteWelten(), ['7@69500']);
});
test('neue Stände brauchen keine Sicherung, und ohne Platz wird nichts verändert', async () => {
  const vor = (await S.alteWelten()).length; assert.equal(await S.bewahreAlt(insel(3, 10, true)), false); assert.equal((await S.alteWelten()).length, vor);
  kaputt = true; await assert.rejects(S.bewahreAlt(insel(4, 10)), /voll/); kaputt = false; assert.equal((await S.alteWelten()).length, vor);
});
test('eine andere Welt ersetzt die bisherige ganz oder gar nicht', async () => {
  await S.ersetze([['haupt', insel(1, 9, true)], ['laender', [3]], ['ort3', land(1, 3)]]); await S.ersetze([['haupt', insel(2, 5, true)], ['laender', []]]); assert.equal(await S.lies('ort3'), undefined); assert.equal(S.kopf(await S.lies('haupt')).saat, 2);
  kaputt = true; await assert.rejects(S.ersetze([['haupt', insel(9, 1, true)]])); kaputt = false; assert.equal(S.kopf(await S.lies('haupt')).saat, 2, 'die alte Welt steht noch');
});
test('ein alter Spielstand behält nach dem Laden eine Schonfrist für seine Völker', async () => {
  const { Simulation } = await import('../public/sim/simulation.js'); const t = JSON.parse(readFileSync(new URL('alt-v2.json', import.meta.url), 'utf8')), s = Simulation.laden(t); assert.equal(S.kopf(t).alt, true); assert.equal(s.schonBis, s.takt + 5000); const b = Simulation.laden(s.sichern()); assert.equal(b.schonBis, s.schonBis); assert.equal(S.kopf(s.sichern()).alt, false);
});
test('die ersetzte Welt liegt als „vorige“ bereit', async () => { await S.bewahreVorige('a'); await S.bewahreVorige('b'); assert.equal(await S.alteWelt('vorige'), 'b'); assert.ok((await S.alteWelten()).includes('7@69500')); });
