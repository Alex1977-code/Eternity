// Göttlicher Wille: Jede Tat wirkt messbar, endet oder bleibt gespeichert, versteht Worte und stürzt nirgends ab.
import test from 'node:test';
import assert from 'node:assert/strict';
import { Simulation, EREIGNISSE, gedanke, G } from '../public/sim/simulation.js';
import { WILLE_TATEN, WILLE_MEHR, WILLE_MEHR_TEXT, GEBOTE, TRAEUME, RICHTUNG } from '../public/sim/willetexte.js';
import { WILLE_RUF, WILLE_AUSRUF, WILLE_ERLEBT, WILLE_SPRUCH, WILLE_ANDERE, WILLE_NACHWORT } from '../public/sim/willesprueche.js';
import { befolgung, gehorsam, murren, istFrei, verstorbene, schicksal, siebterTag, MAX_GEBOTE } from '../public/sim/wille.js';
import { deute } from '../public/sim/sprache.js';
import { SYMBOLE } from '../public/ui/symbole.js';

const laufe = (sim, n, je = null) => { for (let i = 0; i < n; i++) { sim.schritt(); je?.(sim); } return sim; };
const bis = (sim, zeitalter, max = 40000) => { while (sim.hoechstes < zeitalter && sim.takt < max) sim.schritt(); return sim; };
const TATEN = Object.keys(WILLE_TATEN), MEHR = Object.keys(WILLE_MEHR), ALLE = [...TATEN, ...MEHR];
// Gemessen wird an einer gewöhnlichen Antike mit mehreren Völkern. Stellt eines fast alle Menschen, sagen die Vergleiche wenig: In einem Riesenvolk reichen schon wenige Gläubige für alle
const antike = (() => { let s; for (const saat of [1, 2, 7, 5, 3]) { s = bis(new Simulation(saat), 8); const p = s.voelker.map((v) => v.pop).sort((a, b) => b - a); if (p.length > 1 && p[0] < s.menschen * 0.6 && p[1] > 30) break; } return s.sichern(); })();
const ruhig = (s) => { s.effekte = []; s.phaen.ab = 1e9; if (s.goettlich) s.goettlich.ab = 1e9; if (s.zuf) s.zuf.klein = s.zuf.gross = s.zuf.fahrtAb = 1e9; s.zufaelle = []; s.fahrten = []; for (const w of s.wesen) { w.re = null; w.posse = null; w.sagt = null; } for (const v of s.voelker) v.seitStaat = -1e9; return s; };      // auch die Politik ruht: Ein Umsturz in nur einem der beiden Läufe verdeckt jede Wirkung
const frisch = (stand = antike) => ruhig(Simulation.laden(stand));
// Ein Stand mit zwei Völkern: Die Hälfte der Menschen gründet ein zweites
const zweiVoelker = (() => {
  const s = frisch(), v = s.voelker[0]; if (s.voelker.length < 2) { const o = JSON.parse(JSON.stringify({ ...v, haeuser: [], orte: undefined, wege: [], mauern: [], altaere: undefined, altar: undefined })); o.id = s.naechstesVolk++; o.name = 'Tandor'; o.x = v.x + 8; o.z = v.z + 8; delete o.orte; const l = s.wesen.filter((w) => w.volk === v.id); l.forEach((w, i) => { if (i % 2) w.volk = o.id; }); s.voelker.push(o); v.beziehung = { [o.id]: 0 }; o.beziehung = { [v.id]: 0 }; v.krieg = {}; o.krieg = {}; laufe(s, 20); }
  for (const a of s.voelker) for (const b of s.voelker) if (a !== b) { a.beziehung[b.id] = 0; a.krieg[b.id] = false; } return s.sichern();
})();
const gesund = (sim) => {
  for (const w of sim.wesen) assert.ok([w.x, w.z, w.e, w.r].every(Number.isFinite) && Math.abs(w.x) <= 100 && Math.abs(w.z) <= 100 && w.kultur.every(Number.isFinite) && w.gene.every((g) => g >= 0 && g <= 1), 'Wesen kaputt');
  for (const v of sim.voelker) assert.ok([v.wissen, v.glaube, v.stimmung, v.nahrung, v.ungleich ?? 0, v.gottesbild ?? 0].every(Number.isFinite), 'Volk kaputt');
};
const leute = (s, v = null) => s.wesen.filter((w) => w.volk >= 0 && !w.tot && w.koennen && w.linie !== 1 && (!v || w.volk === v.id));
const gross = (s) => s.voelker.reduce((a, b) => (a.pop > b.pop ? a : b));
const glaube = (s, x) => { for (const v of s.voelker) v.glaube = x; for (const w of leute(s)) w.glaube = x; };
const erwachsen = (s, v = null) => leute(s, v).filter((w) => w.alter >= 320 && w.alter < 560).sort((a, b) => (b.maxAlter - b.alter) - (a.maxAlter - a.alter) || a.id - b.id);
const taten = (s, id = gross(s).id) => (s.volk(id) || gross(s)).taten.slice();      // nur das größte Volk: Stirbt ein kleines aus, fehlten sonst dessen Taten. id: dasselbe Volk wie zu Beginn, auch wenn inzwischen ein anderes größer ist
const anteil = (vor, nach, i) => { const d = nach.map((x, k) => x - vor[k]); return d[i] / d.reduce((a, b) => a + b, 0); };

test('Verzeichnis: 16 Taten im Reiter Wille, zwölf Ergänzungen, alles mit Symbol, Hilfe und eigenen Sprüchen', () => {
  assert.ok(TATEN.length >= 12 && TATEN.length <= 16, `${TATEN.length}`); assert.ok(TATEN.every((t) => WILLE_TATEN[t].gruppe === 'wille'));
  const z = { segen: 0, zorn: 0, natur: 0 }; for (const t of MEHR) z[WILLE_MEHR[t].gruppe || WILLE_MEHR[t].art]++; for (const k in z) assert.ok(z[k] >= 2 && z[k] <= 5, `${k}: ${z[k]}`);
  for (const t of ALLE) { const E = EREIGNISSE[t]; assert.ok(E && ['segen', 'zorn'].includes(E.art) && E.hilfe.length > 30 && SYMBOLE[t], t); }
  for (const t of TATEN) assert.ok(WILLE_SPRUCH[t].length === 3 && WILLE_SPRUCH[t].every((l) => l.length >= 3), `${t}: Sprüche je Zeitstufe`);
  for (const t of MEHR) assert.ok(WILLE_RUF[t].length === 3 && WILLE_AUSRUF[t].length >= 3 && WILLE_ERLEBT[t] && WILLE_MEHR_TEXT[t], t);
  const alle = [...TATEN.flatMap((t) => WILLE_SPRUCH[t].flat()), ...Object.values(WILLE_ANDERE).flat(), ...MEHR.flatMap((t) => [...WILLE_RUF[t], ...WILLE_AUSRUF[t]]), ...Object.values(GEBOTE).flatMap((g) => [...g.auslegung, ...g.ausrede])]; assert.equal(new Set(alle).size, alle.length, 'doppelte Sprüche');
});

test('jede Tat läuft in jeder Lage durch: Einzeller, Urzeit, Antike, zwei Völker, leere Welt', () => {
  const zelle = laufe(new Simulation(3), 300).sichern(), urzeit = bis(new Simulation(2), 5).sichern(), leer = new Simulation(4); leer.wesen = []; leer.ursuppeBis = -1; leer.ordne();
  for (const stand of [zelle, urzeit, antike, zweiVoelker, leer.sichern()]) for (const t of ALLE) {
    const s = frisch(stand), koepfe = leute(s).length, v = s.voelker[0], vor = s.chronik.at(-1); let e = s.ereignis(t, v ? v.x : 12, v ? v.z : 56); if (!e && stand === antike) for (const w of erwachsen(s).slice(0, 3)) e ||= s.ereignis(t, w.x, w.z);      /* trifft es zufällig ein Kind, gilt der nächste Versuch */ const text = s.chronik.at(-1).text;
    assert.ok(s.chronik.at(-1) !== vor && text.length > 15 && !/undefined|null|NaN|\{/.test(text), `${t}: ${text}`); if (!e) assert.equal(s.goettlich.letzte.ok, false);
    laufe(s, EREIGNISSE[t].dauer + 30); gesund(s); assert.ok(!s.effekte.some((o) => o.typ === t), `${t} endet nie`); if (stand === antike) { assert.ok(e || t === 'lawine' || t === 'liebe' && /zu jung/.test(text), `${t}: ${text}`); assert.ok(leute(s).length > koepfe * 0.6, `${t}: ${koepfe} -> ${leute(s).length}`); }
  }
});

test('wer betroffen ist, sagt etwas dazu, erinnert sich, und das Volk denkt danach anders über dich', () => {
  for (const t of ['prophet', 'auserwaehlt', 'eingebung', 'mut', 'versoehnen', 'zwietracht']) {
    const s = frisch(), [a, b] = erwachsen(s); const v = s.volk(a.volk), vor = v.gottesbild || 0; s.ereignis(t, 0, 0, null, { wesen: a.id, zweites: b.id }); assert.ok(WILLE_SPRUCH[t].flat().includes(a.sagt.text), t); assert.ok(gedanke(s, a).length > 3); assert.ok(a.erinnerung.some((e) => /Himmel|Licht|Idee|gestritten/.test(e.text)), t); assert.notEqual(v.gottesbild, vor, t); const reden = new Set(); laufe(s, 135, () => { if (a.sagt) reden.add(a.sagt.text); }); if (!a.tot) assert.ok(Object.values(WILLE_NACHWORT).flat(2).some((x) => reden.has(x)), `${t}: kein Nachwort`);      // inzwischen redet man auch über anderes
  }
});

// ---------- Gebote ----------
test('Gebote: höchstens drei zugleich, bleiben stehen, werden gespeichert und lassen sich streichen', () => {
  const s = frisch(); for (const g of ['teilen', 'lernen', 'tiere', 'lachen']) assert.ok(s.ereignis('gebot', 0, 0, null, { gebot: g })); assert.deepEqual(s.goettlich.gebote.map((g) => g.art), ['lernen', 'tiere', 'lachen']); assert.equal(MAX_GEBOTE, 3);
  assert.equal(s.ereignis('gebot', 0, 0, null, { gebot: 'lernen' }), null); laufe(s, 400); const k = Simulation.laden(s.sichern()); assert.deepEqual(k.goettlich.gebote, s.goettlich.gebote);
  s.ereignis('gebot', 0, 0, null, { gebot: 'tiere', weg: true }); assert.equal(s.goettlich.gebote.length, 2); s.ereignis('gebot', 0, 0, null, { weg: true }); assert.equal(s.goettlich.gebote.length, 0);
});

test('wer wenig glaubt, hält sich seltener daran; manche legen aus, manche brechen heimlich und werden erwischt', () => {
  const folgen = (x) => { const s = frisch(); glaube(s, x); s.ereignis('gebot', 0, 0, null, { gebot: 'lernen' }); glaube(s, x); const z = befolgung(s, 'lernen'), n = z.reduce((a, b) => a + b); return z.map((q) => q / n); };
  const viel = folgen(0.9), wenig = folgen(0.15); assert.ok(viel[0] > 0.5 && wenig[0] < 0.2, `gläubig ${viel[0].toFixed(2)}, ungläubig ${wenig[0].toFixed(2)}`); assert.ok(viel[1] > 0.03 && viel[2] > 0.03, 'niemand legt aus oder bricht heimlich'); assert.ok(wenig[3] > 0.5);
  const s = frisch(); s.ereignis('gebot', 0, 0, null, { gebot: 'wahrheit' }); laufe(s, 900); assert.ok(s.chronik.some((c) => c.art === 'wille' && /erwischt|legt dein Gebot/.test(c.text)));
});

test('„Teilt euer Essen“ senkt die Hungertoten, wenn genug daran glauben', () => {      // Leere Speicher, und die Hälfte der Leute ist schon fast verhungert, die andere satt
  const welt = { 11: antike, 22: bis(new Simulation(3), 8).sichern(), 33: bis(new Simulation(5), 8).sichern() }, lauf = (g, x, saat) => {      /* drei Welten: Wie oft Ungläubige trotzdem teilen, hängt an den Leuten einer Welt */ const s = frisch(welt[saat]); s.z.s = saat; if (g) s.ereignis('gebot', 0, 0, null, { gebot: 'teilen' }); glaube(s, x); leute(s).forEach((w, i) => { w.krank = 0; w.re = null; w.e = i % 2 ? 1 : 0.1; }); const vor = s.zaehler.ursachen.hunger || 0; laufe(s, 170, () => { for (const v of s.voelker) v.nahrung = 0; }); return (s.zaehler.ursachen.hunger || 0) - vor; };
  let mit = 0, ohne = 0, lau = 0; for (const q of [11, 22, 33]) { mit += lauf(true, 0.85, q); ohne += lauf(false, 0.85, q); lau += lauf(true, 0.1, q); } assert.ok(ohne >= 100, `zu wenig Hunger für den Vergleich: ${ohne}`); assert.ok(mit < ohne * 0.2, `Hungertote mit Gebot ${mit}, ohne ${ohne}`); assert.ok(lau > ohne * 0.6, `Ungläubige teilen nicht: ${lau}`);
});

test('„Führt keinen Krieg“ verhindert Kriege, und zwar nur, wenn genug daran glauben', () => {
  const lauf = (g, x) => { const s = frisch(zweiVoelker); let krieg = 0; glaube(s, x); if (g) s.ereignis('gebot', 0, 0, null, { gebot: 'frieden' }); laufe(s, 1500, () => { if (s.takt % 50 === 0) glaube(s, x); if (s.takt % 10 === 0) for (const v of s.voelker) for (const o of s.voelker) if (v.id < o.id) v.beziehung[o.id] = o.beziehung[v.id] = Math.max(-1, v.beziehung[o.id] - 0.025); if (s.voelker.some((v) => v.imKrieg)) krieg++; }); return krieg; };
  const ohne = lauf(false, 0.9), mit = lauf(true, 0.9), lau = lauf(true, 0.1); assert.ok(ohne > 300, `ohne Gebot nur ${ohne} Takte Krieg`); assert.ok(mit < ohne * 0.06, `Takte im Krieg mit Gebot ${mit}, ohne ${ohne}`); assert.ok(lau > ohne * 0.5, `Ungläubige: ${lau}`);
});

test('die übrigen Gebote: gelernt wird mehr, gejagt weniger, gebaut schneller, gelacht öfter, am siebten Tag geruht', () => {
  const lauf = (g, n, je, saat = 5) => { const s = frisch(); for (const v of s.voelker) { v.stimmung = 0.4; v.ungleich = 0.6; } glaube(s, 0.9); s.z.s = saat; if (g) s.ereignis('gebot', 0, 0, null, { gebot: g }); const id = gross(s).id, vor = taten(s, id), start = { wissen: gross(s).wissen, jagd: s.zaehler.ursachen.gejagt || 0, ungleich: gross(s).ungleich }; let sum = 0, z = 0; laufe(s, n, () => { if (je) { const x = je(s); if (x !== null) { sum += x; z++; } } }); return { s, v: s.volk(id) || gross(s), vor, nach: taten(s, id), start, mittel: sum / z }; };
  // Das Wissen wird über acht Zufallsfolgen zusammengezählt: Es kommt schubweise mit jeder Erfindung, im einzelnen Lauf bringt dasselbe Gebot im alten wie im neuen Gehtempo mal 2 %, mal 116 % mehr
  const folgen = [5, 6, 7, 8, 9, 10, 11, 12], ohne = folgen.map((z) => lauf(null, 900, (s) => gross(s).stimmung, z)), lern = folgen.map((z) => lauf('lernen', 900, null, z)), o = ohne[0], l = lern[0], zuwachs = (q) => q.reduce((a, x) => a + x.v.wissen - x.start.wissen, 0); assert.ok(anteil(l.vor, l.nach, 2) > anteil(o.vor, o.nach, 2) * 1.25, `Forschen ${anteil(o.vor, o.nach, 2).toFixed(3)} -> ${anteil(l.vor, l.nach, 2).toFixed(3)}`); assert.ok(zuwachs(lern) > zuwachs(ohne) * 1.1, `Wissen ${zuwachs(ohne).toFixed(0)} -> ${zuwachs(lern).toFixed(0)}`);
  { const k = (s) => leute(s).reduce((a, w) => a + w.koennen[2], 0) / leute(s).length; assert.ok(k(l.s) > k(o.s) * 1.15, `Können im Forschen ${k(o.s).toFixed(3)} -> ${k(l.s).toFixed(3)}`); }
  const t = lauf('tiere', 900), ot = anteil(o.vor, o.nach, 5); assert.ok(anteil(t.vor, t.nach, 5) < ot * 0.7, `Jagd ${ot.toFixed(3)} -> ${anteil(t.vor, t.nach, 5).toFixed(3)}`);
  { const m = (l) => l.reduce((a, q) => a + q.mittel / 8, 0), a = m(ohne), b = m(folgen.map((z) => lauf('lachen', 900, (s) => gross(s).stimmung, z))); assert.ok(b > a + 0.02, `Stimmung ${a.toFixed(3)} -> ${b.toFixed(3)}`); }      // Feste und Hochzeiten lassen die Laune eines einzelnen Laufs schwanken: Mittel über acht
  { const m = (l) => l.reduce((a, q) => a + q.v.ungleich / 6, 0), a = m(ohne.slice(0, 6)), b = m(folgen.slice(0, 6).map((z) => lauf('wahrheit', 900, null, z))); assert.ok(b < a - 0.02, `Ungleichheit ${a.toFixed(3)} -> ${b.toFixed(3)}`); }      // Umstürze verschieben sie stark: Mittel über sechs
  const einBau = (g, z) => { const s = frisch(); s.z.s += z; glaube(s, 0.9); if (g) s.ereignis('gebot', 0, 0, null, { gebot: 'bauen' }); const n = s.voelker.reduce((a, v) => a + v.haeuser.filter((h) => h.bau >= 1).length, 0); laufe(s, 700); return s.voelker.reduce((a, v) => a + v.haeuser.filter((h) => h.bau >= 1).length, 0) - n; }; const bau = (g) => einBau(g, 0) + einBau(g, 1) + einBau(g, 2), bm = bau(true), bo = bau(false); assert.ok(bm > bo, `Bauten ${bo} -> ${bm}`);
  const tat4 = (s) => (siebterTag(s) ? leute(s).filter((w) => w.tat === 4).length / leute(s).length : null), r = lauf('ruhe', 1400, tat4), or = lauf(null, 1400, tat4); assert.ok(r.mittel > or.mittel * 1.8, `am siebten Tag beisammen: ${or.mittel.toFixed(2)} -> ${r.mittel.toFixed(2)}`);
});

// ---------- Einzelne Figuren ----------
test('Prophet: Das Volk glaubt danach stärker', () => {
  const lauf = (p, k) => { const s = frisch(), v = gross(s), w = erwachsen(s, v)[0]; s.z.s = (s.z.s + k * 7919) >>> 0; glaube(s, 0.4); if (p) s.ereignis('prophet', 0, 0, null, { wesen: w.id }); laufe(s, 800); return [s, w, v]; }, je = [], da = (l) => l[0].voelker.includes(l[2]); for (let k = 0; je.length < 3 && k < 9; k++) { const p = [lauf(true, k), lauf(false, k)]; if (da(p[0]) && da(p[1])) je.push(p); } const [s, w] = je[0][0];      // Geht das Volk in einem Lauf in einem Nachbarvolk auf, misst dieser Lauf nichts mehr über seinen Glauben: dann zählt der nächste. Drei Paare bleiben es immer      // gefragt ist sein eigenes Volk, im Mittel über drei Läufe
  assert.equal(je.length, 3); assert.ok(w.char && schicksal(s, w).prophet && w.glaube > 0.9); const m = (i) => je.reduce((a, l) => { const [q, , v] = l[i], da = leute(q, v); return a + da.reduce((b, x) => b + x.glaube, 0) / da.length / 3; }, 0); assert.ok(m(0) > m(1) + 0.02, `${m(1).toFixed(3)} -> ${m(0).toFixed(3)}`);
});
test('Auserwählte überleben alles außer dem Alter, und es gibt immer nur eine', () => {
  const s = frisch(), [a, b] = erwachsen(s), t0 = a.talent[0]; s.ereignis('auserwaehlt', 0, 0, null, { wesen: a.id }); assert.ok(a.char && a.talent[0] >= t0); for (const g of ['blitz', 'hunger', 'krieg', 'gefressen', 'seuche', 'meteor']) { a.e = 0; s.stirb(a, g); assert.equal(a.tot, false, g); } assert.ok(a.e > 0.5);
  s.ereignis('auserwaehlt', 0, 0, null, { wesen: b.id }); assert.equal(s.goettlich.auser, b.id); s.stirb(a, 'blitz'); assert.equal(a.tot, true); s.stirb(b, 'alter'); assert.equal(b.tot, true);
});
test('Traum: Sie schläft ein, deutet ihn und folgt ihm. Wer glaubt, versteht ihn öfter richtig', () => {
  let recht = 0, schief = 0; for (let i = 0; i < 40; i++) { const s = frisch(), l = erwachsen(s), w = l[i % l.length]; w.glaube = i % 2 ? 0.95 : 0.05; s.z.s = i * 991; s.ereignis('traum', 0, 0, null, { wesen: w.id, thema: 'wissen' }); const p = s.goettlich.leute[w.id]; assert.equal(p.traum.recht, p.traum.tat === TRAEUME.wissen.tat); if (p.traum.recht) (i % 2 ? recht++ : schief++); } assert.ok(recht > schief + 2, `gläubig ${recht}, ungläubig ${schief}`);
  let n = 0, f = 0, zahl = 0; for (let i = 0; i < 40 && zahl < 8; i++) { const q = frisch(), l = erwachsen(q), w = l[i % l.length]; w.glaube = 1; q.z.s = i * 7; const x = q.wesen.find((o) => o.id === w.id); q.ereignis('traum', 0, 0, null, { wesen: x.id, thema: 'wissen' }); if (!q.goettlich.leute[x.id].traum.recht) continue; laufe(q, 20); assert.equal(x.posse?.art, 'schlaf'); assert.equal(x.tempo, 0); zahl++; laufe(q, 900, () => { if (x.tat >= 0 && !x.tot) { n++; if (x.tat === 2) f++; } }); assert.ok(x.tot || x.erinnerung.some((e) => /geträumt/.test(e.text))); } assert.ok(zahl >= 5, 'kaum richtig gedeutete Träume'); assert.ok(f / n > 0.3, `forscht nur ${f}/${n}`);      // Mittel über mehrere Träumer: Wer gerade Nachtwache oder Feldarbeit hat, folgt ihm seltener
});
test('Eingebung bringt Wissen, Vorräte oder gute Laune, je nachdem, was die Figur kann', () => {
  for (const [i, idee] of [[0, 'rezept'], [2, 'erfindung'], [4, 'kunst']]) { const s = frisch(), w = erwachsen(s)[0], v = s.volk(w.volk); w.koennen.fill(0.1); w.koennen[1] = 0.1; w.koennen[i] = 0.9; const vor = { ...v, stimmung: v.stimmung = 0.4 }, e = s.ereignis('eingebung', 0, 0, null, { wesen: w.id }); if (i) assert.equal(e.idee, idee); if (idee === 'erfindung') assert.ok(v.wissen > vor.wissen + 8); else if (idee === 'kunst') assert.ok(v.stimmung > 0.5); assert.ok(v.werke.length === 1); }
});
test('Mut nimmt die Angst für lange Zeit', () => { const s = frisch(), w = erwachsen(s)[0]; w.angst = 1; s.ereignis('mut', 0, 0, null, { wesen: w.id }); let m = 0; laufe(s, 600, () => { w.angst = Math.min(1, w.angst + 0.02); if (!w.tot) m = Math.max(m, w.angst); }); assert.ok(m < 0.35, `${m}`); });
test('Verwandlung: ein Schaf auf Zeit, das weder arbeitet noch betet, dann wieder ein Mensch', () => {
  const s = frisch(), w = erwachsen(s)[0]; s.ereignis('verwandlung', 0, 0, null, { wesen: w.id }); let n = 0, saetze = new Set(); laufe(s, 500, () => { if (w.tat >= 0 || w.betet) n++; if (w.sagt) saetze.add(w.sagt.text); }); assert.equal(n, 0); assert.ok([...saetze].some((t) => /[Mm]äh/.test(t))); assert.equal(schicksal(s, w).tier, 'schaf'); laufe(s, 60); assert.equal(schicksal(s, w).tier, null); laufe(s, 60); assert.ok(w.tot || w.tat >= -1);
});
test('Auferwecken: dieselbe Figur kehrt zurück, mit Können und Erinnerung, auch nach dem Laden', () => {
  const s = frisch(), w = erwachsen(s).find((q) => q.char) || erwachsen(s)[0], k = Array.from(w.koennen), kind = leute(s).find((q) => q !== w); kind.mutter = w.id; s.stirb(w, 'blitz'); laufe(s, 5); assert.ok(!s.wesen.includes(w)); assert.ok(verstorbene(s).some((t) => t.id === w.id));
  const q = Simulation.laden(s.sichern()), n = leute(q).length, e = q.ereignis('auferwecken', 0, 0, null, { toter: w.id }); assert.ok(e); const x = q.wesen.find((o) => o.id === w.id); assert.ok(x && x.name === w.name && x.volk === w.volk && leute(q).length === n + 1); x.koennen.forEach((c, i) => assert.ok(Math.abs(c - k[i]) < 0.01)); assert.equal(!!x.char, !!w.char);
  const ki = q.wesen.find((o) => o.id === kind.id); assert.ok(ki.erinnerung.some((m) => /stand dann einfach wieder/.test(m.text))); laufe(q, 300); gesund(q); assert.equal(q.ereignis('auferwecken', 0, 0, null, { toter: w.id }), null);
});

// ---------- Zwei Figuren, Völker, Arten ----------
test('Liebe: nur unter Erwachsenen, die nicht verwandt sind; sonst bleibt es bei Freundschaft oder einer freundlichen Absage', () => {
  const s = frisch(), [a] = erwachsen(s), kind = leute(s).find((w) => w.alter < 150); if (kind) { assert.equal(s.ereignis('liebe', 0, 0, null, { wesen: a.id, zweites: kind.id }), null); assert.match(s.chronik.at(-1).text, /zu jung/); }
  const b0 = erwachsen(s)[1]; b0.mutter = a.id; assert.equal(s.ereignis('liebe', 0, 0, null, { wesen: a.id, zweites: b0.id }), null); assert.match(s.chronik.at(-1).text, /verwandt/); b0.mutter = null;
  let paar = 0, freunde = 0; for (const b of erwachsen(s).filter((w) => w !== a).slice(0, 14)) { const q = Simulation.laden(s.sichern()), v = q.volk(a.volk); v.liebe = 0; const e = q.ereignis('liebe', 0, 0, null, { wesen: a.id, zweites: b.id }); if (!e) continue; const x = q.wesen.find((w) => w.id === a.id), y = q.wesen.find((w) => w.id === b.id); assert.equal(x.freund, y.id); if (e.freunde) freunde++; else { paar++; assert.ok(v.liebe > 1); assert.equal(q.goettlich.leute[x.id].faden, y.id); } } assert.ok(paar > 0, `${paar} Paare, ${freunde} Freundschaften`);
});
test('Versöhnen beendet einen Krieg und stiftet einen Bund, der hält; Zwietracht bricht ihn', () => {
  // Geprüft wird der Bund: Wer sich 800 Takte so gut verträgt, vereinigt sich sonst mitunter zu einem Volk (siedlung.js), und dann gibt es keine zwei mehr, die einander helfen
  const s = frisch(zweiVoelker), [v, o] = s.voelker.slice().sort((x, y) => y.pop - x.pop).slice(0, 2).reverse(), a = leute(s, v)[0], b = leute(s, o)[0]; v.krieg[o.id] = o.krieg[v.id] = true; v.imKrieg = o.imKrieg = true; v.beziehung[o.id] = o.beziehung[v.id] = -0.9; assert.ok(s.ereignis('versoehnen', 0, 0, null, { wesen: a.id, zweites: b.id })); assert.ok(!v.krieg[o.id] && v.beziehung[o.id] >= 0.6); let krieg = 0; laufe(s, 800, () => { v.beziehung[o.id] -= 0.004; o.beziehung[v.id] = v.beziehung[o.id]; for (const q of s.voelker) q.eintracht = {}; if (v.imKrieg) krieg++; }); assert.equal(krieg, 0);
  for (const w of leute(s)) w.e = 1; /* satt, sonst ist die Hilfe im selben Takt aufgegessen */ o.nahrung = 0; v.nahrung = v.pop * 1.5; const q = s.sichern(), zehn = (mit) => { const t = Simulation.laden(q); if (!mit) t.goettlich.bund = []; laufe(t, 1); while (t.takt % 10) t.schritt(); return [t.volk(o.id).nahrung, t.volk(v.id).nahrung]; }, mit = zehn(true), ohne = zehn(false);      // dieselben Takte ohne Bund: Was beide nebenher sammeln, zählt nicht mit
  assert.ok(mit[0] > ohne[0] + 5 && mit[1] < ohne[1] - 5, `der Bund hilft nicht: ${mit} gegen ${ohne}`);
  const x = leute(s, v)[0], y = leute(s, o)[0], vor = v.beziehung[o.id]; s.ereignis('zwietracht', 0, 0, null, { wesen: x.id, zweites: y.id }); assert.ok(v.beziehung[o.id] < vor - 0.3); assert.equal(s.goettlich.bund.length, 0);
});
test('Gewissen: Gehortetes kommt zurück, Reich und Arm rücken zusammen', () => { const s = frisch(), v = gross(s); v.ungleich = 0.7; const n = v.nahrung; s.ereignis('gewissen', 0, 0, null, { volk: v.id }); assert.ok(v.nahrung > n + 10 && v.ungleich < 0.45); const w = leute(s, v)[0], mit = gehorsam(s, w, v); s.goettlich.reue = {}; assert.ok(mit > gehorsam(s, w, v)); });
test('Sprachverwirrung bremst das Wissen und lässt dein Wort verhallen, danach ist alles wieder da', () => {
  const lauf = (an) => { const s = frisch(), v = gross(s), w0 = v.wissen; if (an) s.ereignis('sprachverwirrung'); s.sprich('Forscht und lernt!'); laufe(s, 500); return [s, v.wissen - w0]; }; const [s, mit] = lauf(true), [o, ohne] = lauf(false); assert.ok(mit < ohne * 0.55, `Wissen ${ohne.toFixed(1)} -> ${mit.toFixed(1)}`); assert.ok(!s.stimme && o.stimme); laufe(s, 160); assert.equal(s.goettlich.verwirrt, 0);
});
test('Wanderung: Der Ort zieht dorthin, wo du hinzeigst, und die Zweifler bleiben sitzen', () => {
  const s = frisch(), v = gross(s), o = v.orte[0]; for (const w of leute(s, v)) w.glaube = 0.6; let e = null; for (const [x, z] of [[30, 20], [-30, 20], [20, -30], [-25, -25], [40, 0], [0, 35]]) { if (Math.hypot(x - o.x, z - o.z) < 24) continue; e = s.ereignis('wanderung', 0, 0, null, { volk: v.id, x: o.x, z: o.z, zu: [x, z] }); if (e) { assert.ok(Math.hypot(e.zx - x, e.zz - z) < 20); break; } } assert.ok(e, 'kein Platz gefunden');
  // zu Fuß mit Sack und Pack: Seit die Menschen gehen statt rennen (sim/tempo.js), dauert derselbe Zug dreimal so lang
  const neu = v.orte.at(-1), da = leute(s, v).filter((w) => w.heim === neu.id); assert.ok(da.length >= 5); const an = new Set(); laufe(s, 1800, () => { for (const w of da) if (Math.hypot(w.x - neu.x, w.z - neu.z) < 14) an.add(w.id); }); const nah = an.size; assert.ok(nah > da.length * 0.6, `${nah} von ${da.length} angekommen`); gesund(s);
});
test('Art erwählen: Die Gene der Art wandern in die gewählte Richtung', () => {
  // Gemittelt über sechs Zufallsfolgen und die drei größten Sippen, alle zugleich erwählt. Ihre Tiere beginnen gleich, jedes mit dem Mittel seiner Sippe: Eine Sippe zählt in dieser Zeit oft nur 30 Tiere mit sehr verschiedenen Genen.
  // Wer davon zufällig überlebt, verschob das Mittel im einzelnen Lauf um bis zu 0,08, so weit wie die Wahl selbst, im alten wie im neuen Gehtempo. Gemessen wird die Änderung gegen den eigenen Anfang
  const GE = ['GROESSE', 'ZIER', 'JAGD'], wild = (s) => s.wesen.filter((q) => q.volk < 0 && !q.art && !q.tot);
  const einmal = (ri, z) => {
    const s = frisch(), je = new Map(), an = new Map(); s.z.s += z; for (const q of wild(s)) if (!q.zug) je.set(q.sippe, [...(je.get(q.sippe) || []), q]);
    for (const [k, l] of [...je].sort((a, b) => b[1].length - a[1].length || a[0] - b[0]).slice(0, 3)) { an.set(k, {}); for (const g of GE) { const m = an.get(k)[g] = l.reduce((a, q) => a + q.gene[G[g]], 0) / l.length; for (const q of l) q.gene[G[g]] = m; } if (ri) assert.ok(s.ereignis('arterwaehlen', 0, 0, null, { wesen: l[0].id, richtung: ri })); }
    laufe(s, 700); const l = wild(s).filter((q) => an.has(q.sippe)); assert.ok(l.length > 0); return (g) => l.reduce((a, q) => a + q.gene[G[g]] - an.get(q.sippe)[g], 0) / l.length;
  };
  const lauf = (ri) => { const l = [0, 1, 2, 3, 4, 5].map((z) => einmal(ri, z)); return (g) => l.reduce((a, f) => a + f(g) / 6, 0); };
  const o = lauf(null); for (const [ri, g, s] of [['gross', 'GROESSE', 1], ['bunt', 'ZIER', 1], ['sanft', 'JAGD', -1]]) { const m = lauf(ri); assert.ok((m(g) - o(g)) * s > (g === 'ZIER' ? 0.05 : 0.02), `${ri}: ${o(g).toFixed(3)} -> ${m(g).toFixed(3)}`); } assert.equal(Object.keys(RICHTUNG).length, 6);
});
test('Freier Wille: Zu viel Lenkung macht Murren, Loslassen lässt sie aufblühen', () => {
  const s = frisch(), [a, b, c] = erwachsen(s); assert.ok(murren(s) < 0.05); for (let i = 0; i < 9; i++) { s.ereignis(['mut', 'traum', 'verwandlung'][i % 3], 0, 0, null, { wesen: [a, b, c][i % 3].id }); s.ereignis('gebot', 0, 0, null, { gebot: Object.keys(GEBOTE)[i % 8] }); } laufe(s, 10); const m = murren(s); assert.ok(m > 0.5, `Murren ${m}`); const w = leute(s)[9], v = s.volk(w.volk), x = gehorsam(s, w, v); s.goettlich.lenk = 0; assert.ok(gehorsam(s, w, v) > x + 0.1 || x > 0.8); s.goettlich.lenk = 2; assert.ok(s.chronik.some((q) => /gemurrt/.test(q.text)));
  // Sechs Zufallsfolgen und alle Völker nach Köpfen: Ein einzelnes Volk schwankt von Lauf zu Lauf (Krieg, Erfindungen, erreichte Lebensziele) so stark, wie der freie Wille hebt, in dieser Welt entschied im alten wie im neuen Tempo in jedem vierten bis fünften Lauf der Zufall
  const lauf = (frei, folge) => { const q = Simulation.laden(s.sichern()); q.z.s = folge; q.goettlich.gebote = []; if (frei) { q.ereignis('freierwille'); assert.ok(istFrei(q)); } let st = 0; for (const v of q.voelker) v.stimmung = 0.6;      /* nicht schon fast am Anschlag */ laufe(q, 900, () => { let sum = 0, pop = 0; for (const v of q.voelker) { sum += v.stimmung * v.pop; pop += v.pop; } st += sum / pop / 900; }); if (frei) assert.equal(murren(q), 0); return st; };
  let f = 0, l = 0; for (let folge = 4; folge < 10; folge++) { f += lauf(true, folge) / 6; l += lauf(false, folge) / 6; } assert.ok(f > l + 0.02, `Stimmung ${l.toFixed(3)} -> ${f.toFixed(3)}`);
  const q = frisch(); q.ereignis('gebot', 0, 0, null, { gebot: 'lernen' }); q.ereignis('freierwille'); q.ereignis('freierwille'); assert.equal(istFrei(q), false);
});

// ---------- Ergänzungen ----------
test('Segen: Meer teilen, Paradiesgarten, Goldregen', () => {
  // Meer: Kein Zug mehr offen, das gilt unter den Lebenden: Wer unterwegs an Altersschwäche stirbt, wird erst beim nächsten Aufräumen (alle 100 Takte) ausgetragen, und der Zug zu Fuß dauert jetzt bis zum Schluss
  // Garten: Dort steht jemand, der die nächsten Tage noch erlebt: Der Erste der Liste war in einer Welt so alt, dass er nach sechs Takten an Altersschwäche starb, bevor der Garten ihn heilen konnte
  { const s = frisch(), v = gross(s), w0 = v.wissen, e = s.ereignis('meerteilen', v.x, v.z); assert.ok(s.welt.h(e.x, e.z) > 0 && s.welt.h(e.x + e.dx * 9, e.z + e.dz * 9) < -0.9); let unten = 0, ids = new Set(), ende = new Set(); const los = Object.keys(s.goettlich.leute).length; laufe(s, 440, () => { for (const k in s.goettlich.leute) if (s.goettlich.leute[k].zug?.s === 2) ende.add(+k); for (const w of leute(s)) if (s.goettlich.leute[w.id]?.zug && s.welt.h(w.x, w.z) < -0.8 && Math.abs(-(w.x - e.x) * e.dz + (w.z - e.z) * e.dx) < e.b) { unten++; ids.add(w.id); } }); assert.ok(los >= 4 && ids.size >= 3, `${ids.size} von ${los} waren unten`); assert.ok(ende.size >= ids.size * 0.7, `nur ${ende.size} von ${ids.size} kamen bis ans Ende des Wegs`); assert.ok(v.wissen > w0); assert.ok(!leute(s).some((w) => s.goettlich.leute[w.id]?.zug)); for (const w of leute(s)) if (ids.has(w.id)) assert.ok(s.welt.h(w.x, w.z) > -0.9, 'jemand ist noch im Meer'); }
  { const s = frisch(), v = gross(s), e = s.ereignis('garten', v.x + 12, v.z), w = leute(s).find((q) => q.alter < q.maxAlter - 100); w.x = e.x; w.z = e.z; w.krank = 200; w.angst = 1; laufe(s, 20); assert.ok(w.krank < 180 && w.angst < 0.7); s.stirb(w, 'krieg'); assert.equal(w.tot, false); const k = Simulation.laden(s.sichern()); assert.equal(k.goettlich.gaerten.length, 1); assert.ok(k.welt.grenze[k.welt.zelle(e.x, e.z)] > 1.5); }
  { const lauf = (an) => { const s = frisch(), v = gross(s); const u = v.ungleich, st = v.stimmung; if (an) { s.ereignis('goldregen', v.x, v.z); assert.ok(v.stimmung > Math.min(0.99, st + 0.1) && v.ungleich > u + 0.15); } const vor = taten(s, v.id); laufe(s, 400, () => { v.nahrung = Math.max(v.nahrung, v.pop * 1.2); }); return anteil(vor, taten(s, v.id), 0); }; const mit = lauf(true), ohne = lauf(false); assert.ok(mit < ohne * 0.9, `Nahrungssuche ${ohne.toFixed(3)} -> ${mit.toFixed(3)}`); }
});
test('Gewalten: Lawine mit Rettung, Hitzewelle, Feuerregen, Froschplage', () => {
  { const s = frisch(); let e = null; for (const [x, z] of [[-18, -12], [0, 0], [-25, -20], [10, -10], [-30, 0]]) if ((e = s.ereignis('lawine', x, z))) break; assert.ok(e && s.welt.h(e.x, e.z) > 5); const p = e.bahn[Math.floor(e.bahn.length * 0.7)], l = leute(s).slice(0, 8); for (const w of l.slice(0, 5)) { w.x = p[0]; w.z = p[1]; } for (const w of l.slice(5)) { w.x = p[0] + 7; w.z = p[1]; w.re = null; } let gr = 0; laufe(s, 200, () => { gr = Math.max(gr, l.filter((w) => s.goettlich.leute[w.id]?.schnee).length); }); assert.ok(gr >= 2, `${gr} verschüttet`); assert.ok(!Object.values(s.goettlich.leute).some((q) => q.schnee)); assert.match(s.chronik.map((c) => c.text).join(' '), /verschüttet/); }
  { const tat = (an) => { const s = frisch(); if (an) s.ereignis('hitzewelle'); laufe(s, 60); const id = gross(s).id, vor = taten(s, id); laufe(s, 380); assert.ok(!an || s.hitze > 0.4); return anteil(vor, taten(s, id), 1); }; const mit = tat(true), ohne = tat(false); assert.ok(mit < ohne * 0.8, `Bauen ${ohne.toFixed(3)} -> ${mit.toFixed(3)}`); }
  { const s = frisch(), v = gross(s), alt = new Set(v.haeuser.map((b) => b.id)); s.ereignis('feuerregen', v.x, v.z); laufe(s, 175); for (const b of v.haeuser) alt.delete(b.id); assert.ok(alt.size > 0, 'nichts brennt');      /* Neubauten in der Zwischenzeit zählen nicht */ assert.ok(leute(s).length > 120); }
  { const s = frisch(), v = gross(s); s.ereignis('froschplage'); let m = 0; laufe(s, 465, () => { m = Math.max(m, s.froesche || 0); }); assert.ok(m > 0.9 && v.ernte >= 1.3); assert.equal(s.froesche, 0); }
});
test('Natur: echte Vögel und Wale ziehen, Blüte und Herbst bringen Ertrag, in der Mitternachtssonne wächst alles', () => {
  { const s = frisch(), z = s.wesen.filter((w) => w.art && (w.art === 'wal' || ['moewe', 'adler', 'urvogel', 'flug'].includes(w.art))); assert.ok(z.length > 3, 'die Welt hat keine Zugtiere'); const n = s.wesen.length, e = s.ereignis('tierzug'); assert.equal(e.arten, z.length); assert.equal(s.wesen.length, n, 'es sind neue Tiere dazugekommen'); const dreh = (q, k) => { let a = 0, m = 0; for (const w of q.wesen) if (['moewe', 'adler', 'urvogel'].includes(w.art)) { a += Math.sign(w.x * Math.sin(w.r) - w.z * Math.cos(w.r)); m++; } return a / m; }; let d = 0; for (const k of [0, 1, 2]) { const q = k ? frisch() : s; if (k) { q.z.s += k; q.ereignis('tierzug'); } laufe(q, 220); laufe(q, 100, () => { d += dreh(q) / 300; }); } assert.ok(d > 0.6, `nur ${d.toFixed(2)} fliegen gemeinsam`); }
  { const s = frisch(), v = gross(s); v.liebe = 0; s.ereignis('bluete'); assert.ok(v.liebe > 1); laufe(s, 642); assert.ok(v.ernte >= 1.3); } { const s = frisch(), v = gross(s), n = v.nahrung; s.ereignis('herbstlaub'); assert.ok(v.nahrung > n + 5); } { const s = frisch(); s.ereignis('polartag'); laufe(s, 300); assert.ok(s.wuchs > 1.2 && s.mittsommer > 0.9); } { const s = frisch(), v = gross(s); v.glaube = 0.4; s.ereignis('nachtwolken'); assert.ok(v.glaube > 0.4); }
});
test('geht es nicht, kommt eine freundliche, knappe Antwort statt einer Wirkung', () => {
  const s = frisch(), tier = s.wesen.find((w) => w.volk < 0), mensch = leute(s)[0]; for (const [t, x, z, ziel, re] of [['lawine', 70, 70, null, /kein Schnee/], ['prophet', 0, 0, { wesen: tier.id }, /nur bei Menschen/], ['arterwaehlen', 0, 0, { wesen: mensch.id }, /Wähle ein Tier/], ['mut', 0, 0, { namen: ['xaverius'] }, /Niemand hier heißt Xaverius/], ['wanderung', 0, 0, { volk: gross(s).id, zu: [93, 93] }, /kein Platz/], ['auserwaehlt', 0, 0, { wesen: 99999999 }, /lebt nicht mehr/], ['liebe', 0, 0, { wesen: mensch.id, zweites: mensch.id }, /jung|verschiedene/]]) { const n = s.zaehler.wille || 0, g = s.zaehler.segen + s.zaehler.zorn; assert.equal(s.ereignis(t, x, z, null, ziel), null, t); assert.match(s.goettlich.letzte.text, re); assert.ok(s.goettlich.letzte.text.length < 120); assert.equal(s.zaehler.wille || 0, n); assert.equal(s.zaehler.segen + s.zaehler.zorn, g); }
});

// ---------- Worte, Spielstand, Zufall, Länder ----------
test('Gottes Worte lösen die Taten aus, und nur sie', () => {
  for (const [satz, e, ziel] of [['Ich gebiete euch: Teilt euer Brot mit allen!', 'gebot', 'teilen'], ['Teilt euer Essen!', 'gebot', 'teilen'], ['Kein Krieg!', 'gebot', 'frieden'], ['Ab heute gilt: Ihr sollt nicht mehr lügen', 'gebot', 'wahrheit'], ['Ruht am siebten Tag', 'gebot', 'ruhe'], ['Ehrt die Tiere', 'gebot', 'tiere'], ['Lernt jeden Tag', 'gebot', 'lernen'], ['Steh auf und lebe', 'auferwecken'], ['Kasu, steh auf und lebe!', 'auferwecken'], ['Kasu und Miro sollen sich lieben', 'liebe'], ['Kasu und Miro sollen sich vertragen', 'versoehnen'], ['Kasu und Miro sollen sich streiten', 'zwietracht'], ['Ihr habt einen freien Willen', 'freierwille'], ['Entscheidet selbst', 'freierwille'], ['Kasu, sei mein Prophet', 'prophet'], ['Sei mutig!', 'mut'], ['Ich schenke dir eine Idee', 'eingebung'], ['Werde zum Schaf', 'verwandlung'], ['Ich verwandle Kasu in ein Schaf', 'verwandlung'], ['Ich erwähle dich', 'auserwaehlt'], ['Schämt euch!', 'gewissen'], ['Sprachverwirrung!', 'sprachverwirrung'], ['Zieht fort von hier', 'wanderung'], ['Ich sende dir einen Traum vom Bauen', 'traum'], ['Teile dich, Meer!', 'meerteilen'], ['Das Meer soll sich teilen', 'meerteilen'], ['Es regne Gold', 'goldregen'], ['Lawine!', 'lawine'], ['Hitzewelle', 'hitzewelle'], ['Es regne Feuer!', 'feuerregen'], ['Ich schicke euch Frösche', 'froschplage'], ['Vogelzug!', 'tierzug'], ['Nachtwolken', 'nachtwolken'], ['Kirschblüte!', 'bluete'], ['Es werde Herbst', 'herbstlaub'], ['Mitternachtssonne', 'polartag'], ['Es soll ein Paradies entstehen', 'garten']]) { const d = deute(satz); assert.equal(d.ereignis, e, satz); if (ziel) assert.equal(d.ziel.gebot, ziel, satz); }
  assert.deepEqual(deute('Kasu und Miro sollen sich lieben').ziel.namen, ['kasu', 'miro']); assert.equal(deute('Streiche das Gebot zu teilen: Teilt euer Essen gilt nicht mehr').ziel.weg, true);
  // Was es schon gab, bleibt, wie es war
  for (const [satz, e] of [['Es werde Regen', 'regen'], ['Schnee!', 'schnee'], ['Ich schicke euch einen Meteor', 'meteor'], ['Ich schenke euch Weisheit', 'funke'], ['Quelle!', 'quelle'], ['Regenbogen', 'regenbogen']]) assert.equal(deute(satz).ereignis, e, satz); for (const satz of ['Wer bist du?', 'Du sollst nicht töten', 'Lernt und forscht', 'Kommt zu mir', 'Habt keine Angst, ich bin bei euch', 'Wenn ihr streitet, schicke ich Frösche', 'Liebt einander', 'Baut mir einen Tempel!', 'Gründet eine Demokratie', 'Geht an Land', 'Entwickelt euch weiter', 'Wovon träumst du?']) assert.equal(deute(satz).ereignis, null, satz);
});
test('gesprochen wirkt es wirklich, mit passender Antwort', () => {
  const s = frisch(), [a, b] = erwachsen(s); let r = s.sprich('Teilt euer Essen!'); assert.equal(s.goettlich.gebote[0].art, 'teilen'); assert.ok(r.antwort.length > 10); r = s.sprich('Sei mutig!', { wesen: a.id }); assert.ok(schicksal(s, a).mutig); r = s.sprich('Ich verwandle dich in ein Schaf', { wesen: b.id }); assert.equal(schicksal(s, b).tier, 'schaf'); assert.match(r.antwort, /Mäh/); r = s.sprich('Xandria und Yorick sollen sich lieben'); assert.match(r.antwort, /Niemand hier heißt Xandria/);
  s.stirb(a, 'blitz'); laufe(s, 2); r = s.sprich(`${a.name}, steh auf und lebe!`); assert.ok(s.wesen.some((w) => w.id === a.id)); assert.ok(r.antwort.length > 10); const z = laufe(new Simulation(3), 200); assert.match(z.sprich('Steh auf und lebe!').antwort, /./); gesund(z);
});
test('Spielstand: Alles überlebt das Speichern, alte Stände laden', () => {
  const s = frisch(), l = erwachsen(s), v = gross(s); s.ereignis('gebot', 0, 0, null, { gebot: 'teilen' }); s.ereignis('auserwaehlt', 0, 0, null, { wesen: l[0].id }); s.ereignis('traum', 0, 0, null, { wesen: l[1].id, thema: 'bauen' }); s.ereignis('verwandlung', 0, 0, null, { wesen: l[2].id }); s.ereignis('garten', v.x + 10, v.z); s.ereignis('meerteilen', v.x, v.z); laufe(s, 50);
  const k = Simulation.laden(s.sichern()); assert.deepEqual(k.goettlich, JSON.parse(JSON.stringify(s.goettlich))); assert.equal(k.effekte.length, s.effekte.length); laufe(k, 700); gesund(k); assert.equal(k.goettlich.auser, l[0].id);
  const d = JSON.parse(antike); delete d.goettlich; const alt = Simulation.laden(JSON.stringify(d)); laufe(alt, 300); gesund(alt); assert.deepEqual(alt.goettlich.gebote, []);
});
test('gleiche Saat, gleiche Geschichte; ohne Taten bleibt der Zufall der Welt unberührt', () => {
  const lauf = () => { const s = frisch(), [a, b] = erwachsen(s); s.ereignis('gebot', 0, 0, null, { gebot: 'lachen' }); s.ereignis('liebe', 0, 0, null, { wesen: a.id, zweites: b.id }); s.ereignis('froschplage'); laufe(s, 600); return s.z.s + s.chronik.map((c) => c.text).join('|') + s.wesen.length; }; assert.equal(lauf(), lauf());
  // Blüte, Herbst und Nachtwolken kommen auch von selbst, zählen aber nicht als deine Tat und ändern den Lauf der Welt nicht
  const mit = frisch(), ohne = frisch(); mit.goettlich.ab = 0; laufe(mit, 500); laufe(ohne, 500); assert.ok(mit.effekte.some((e) => e.natur && WILLE_MEHR[e.typ])); assert.equal(mit.z.s, ohne.z.s); assert.equal(mit.wesen.length, ohne.wesen.length); assert.equal(mit.zaehler.segen, ohne.zaehler.segen);
});
test('auch in den Ländern: dort wirken dieselben Taten, Gebote gelten auf der ganzen Erde', () => {
  const s = frisch(); s.erde.regionen[8] = { ew: 1, stimmung: 0.5, glaube: 0.6, ernte: 1, hunger: 0, seuche: 0, reich: 1 }; s.erde.reiche.push({ id: 1, name: 'Testreich', farbe: 0.2, volk: s.voelker[0].id, krieg: {}, beziehung: {} }); const l = new Simulation(77, 8, s); laufe(l, 20); assert.ok(l.voelker.length); s.ereignis('gebot', 0, 0, null, { gebot: 'lernen' }); assert.ok(befolgung(l, 'lernen').reduce((a, b) => a + b) > 5);
  for (const t of ALLE) { const n = l.chronik.length; l.ereignis(t, l.voelker[0].x, l.voelker[0].z); assert.ok(l.chronik.length > n || l.chronik.length === 160, t); laufe(l, 60); gesund(l); } l.ereignis('gebot', 0, 0, null, { gebot: 'tiere' }); assert.ok(s.goettlich.gebote.some((g) => g.art === 'tiere'));
  for (const t of MEHR.filter((q) => WILLE_MEHR[q].ziel)) { assert.ok(s.ereignis(t, 0, 0, 8), t); assert.match(s.chronik.at(-1).text, /Westeuropa/); }
});
