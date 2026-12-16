// Gottes Worte: Über 800 Sätze, darunter Tippfehler, Umgangssprache, Verneinung, Fragen, Erzähltes, Hilfe und Schutz. Ein Stichwort allein darf nie ein Unglück auslösen.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { Simulation, EREIGNISSE } from '../public/sim/simulation.js';
import { deute } from '../public/sim/sprache.js';
import { WORTE, WEITERE, DRITTE, lies } from './worte.liste.js';

const alle = [...WORTE, ...WEITERE, ...DRITTE];
let stand; const welt = () => { if (!stand) { const s = new Simulation(2); for (let i = 0; i < 25000 && s.hoechstes < 8; i++) s.schritt(); stand = s.sichern(); } return Simulation.laden(stand); };

test('über 800 Sätze: Jeder löst aus, was gemeint ist', () => {
  const falsch = alle.filter(([satz, soll]) => !soll.split('|').includes(lies(deute(satz)))).map(([satz, soll]) => `${satz} => ${lies(deute(satz))}, erwartet ${soll}`);
  assert.ok(alle.length > 800, `${alle.length} Sätze`); assert.deepEqual(falsch, []);
});

test('Hilfe, Schutz, Heilung, Ende, Verneinung, Frage, Vergangenes und Wünsche bringen nie ein Unglück', () => {
  const uebel = ['Regen:regen', 'Seuche:seuche', 'Flut:flut', 'Dürre:duerre', 'Lawine:lawine', 'Eiszeit:eiszeit', 'Hitzewelle:hitzewelle', 'Froschplage:froschplage'].map((x) => x.split(':')), er = ['Meteor:meteor', 'Vulkan:vulkan', 'Tsunami:tsunami', 'Hurrikan:hurrikan', 'Sandsturm:sandsturm', 'Tornado:tornado', 'Blitz:blitz', 'Hagel:hagel', 'Waldbrand:waldbrand'].map((x) => x.split(':'));
  const bauplan = [(n, der, den, dem) => [`Ich beschütze euch vor ${dem} ${n}`, `Schutz vor ${dem} ${n}!`, `Ich gebe euch Schutz vor ${dem} ${n}`, `Ich schicke euch Hilfe gegen ${den} ${n}`, `Es soll Hilfe gegen ${den} ${n} kommen`, `Ich beende ${den} ${n}`, `Genug von ${dem} ${n}`, `Schluss mit ${dem} ${n}`, `Ich lasse ${den} ${n} verschwinden`, `${der[0].toUpperCase()}${der.slice(1)} ${n} soll aufhören`, `Wer hat ${den} ${n} geschickt?`, `Warum kam ${der} ${n}?`, `Habt ihr ${den} ${n} gesehen?`, `Ich habe ${den} ${n} nicht geschickt`, `Fürchtet euch nicht vor ${dem} ${n}`, `Ihr wollt ${den} ${n} nicht`, `Nach ${dem} ${n} kommt die Sonne`, `${der[0].toUpperCase()}${der.slice(1)} ${n} war schlimm`, `Betet, sonst kommt ${der} ${n}`, `Helft einander nach ${dem} ${n}`, `Hütet euch vor ${dem} ${n}`, `Ich heile euch nach ${dem} ${n}`]][0];
  const falsch = []; let zahl = 0; for (const [l, a] of [[uebel, ['die', 'die', 'der']], [er, ['der', 'den', 'dem']]]) for (const [n, typ] of l) for (const s of bauplan(n, ...(n === 'Regen' ? ['der', 'den', 'dem'] : a))) { zahl++; const d = deute(s); if (d.ereignis === typ || d.ereignis && EREIGNISSE[d.ereignis].art === 'zorn') falsch.push(`${s} => ${d.ereignis}`); }
  assert.ok(zahl > 350); assert.deepEqual(falsch, []);
});

test('Klare Befehle mit jeder Tat: mindestens 95 von 100 lösen genau sie aus', () => {
  const namen = { ernte: 'reiche Ernte', funke: 'Göttlicher Funke', duerre: 'Dürre', flut: 'Überschwemmung', beben: 'Erdbeben', vulkan: 'Vulkanausbruch', meteor: 'Meteorit', garten: 'Paradiesgarten', meerteilen: null, leben: null, halo: 'Nebensonnen', tierzug: 'Vogelzug', polartag: 'Mitternachtssonne' }; let gut = 0, n = 0; const falsch = [];
  for (const [typ, E] of Object.entries(EREIGNISSE)) { if (E.gruppe === 'wille' || namen[typ] === null) continue; const name = namen[typ] || E.name; for (const s of [`${name}!`, `Ich schicke euch ${name}`, `Es werde ${name}`, `Ich will ${name}`, `${name} bitte`, `${name} soll kommen`]) { n++; if (deute(s).ereignis === typ) gut++; else falsch.push(`${s} => ${deute(s).ereignis}`); } }
  assert.ok(gut / n >= 0.95, `${gut} von ${n}: ${falsch.join(' | ')}`);
});

test('Gott heilt, beendet und ruft wirklich: im laufenden Spiel', () => {
  let s = welt(); const krank = () => s.wesen.filter((w) => w.krank > 0).length; s.ereignis('seuche', s.voelker[0].x, s.voelker[0].z); assert.ok(krank() > 0); const zorn = s.zaehler.zorn;
  s.sprich('Ich heile eure Krankheit'); assert.equal(krank(), 0); assert.equal(s.zaehler.zorn, zorn);
  s = welt(); s.ereignis('regen'); for (let i = 0; i < 80; i++) s.schritt(); assert.ok(s.nass > 0.9); const a = s.sprich('Genug Regen!'); assert.ok(a.antwort.length > 5); for (let i = 0; i < 50; i++) s.schritt(); assert.equal(s.effekte.some((e) => e.typ === 'regen'), false); assert.ok(s.chronik.some((c) => /Der Regen hört auf/.test(c.text)));
  s = welt(); s.ereignis('meteor', 20, 10); for (let i = 0; i < 20; i++) s.schritt(); const n = s.menschen; s.sprich('Ich halte den Meteor auf!'); for (let i = 0; i < 80; i++) s.schritt(); assert.equal(s.effekte.some((e) => e.typ === 'impaktwinter'), false); assert.ok(s.menschen > n * 0.9);
  s = welt(); s.sprich('Ich gebe euch Schutz vor dem Meteor'); s.schritt(); assert.ok(s.schutz); assert.equal(s.effekte.some((e) => e.typ === 'meteor'), false);
  s = welt(); assert.match(s.sprich('Ich schicke euch ein Gewixxer').antwort, /Meintest du|meinen/);
  // Namen gelten nur, wenn jemand so heißt, gewöhnliche Wörter nie
  s = welt(); const z = { ...s.zaehler }; for (const satz of ['Männer und Frauen sollen zusammen arbeiten', 'Hört auf den Propheten', 'Ich hatte einen Traum', 'Es gibt Frösche im Teich', 'Ihr habt ein gutes Gewissen']) { const r = s.sprich(satz); assert.equal(r.deutung.ereignis, null, satz); assert.doesNotMatch(r.antwort, /Niemand hier heißt/); } assert.deepEqual([s.zaehler.segen, s.zaehler.zorn], [z.segen, z.zorn]);
  if (s.voelker.length > 1) { const [p, q] = s.voelker; assert.equal(deute(`Die ${p.name} und die ${q.name} sollen Frieden schließen`, s).ereignis, 'versoehnen'); s.sprich(`Die ${p.name} und die ${q.name} sollen Frieden schließen`); assert.ok(s.goettlich.bund.length > 0); }
});
