// Persönlichkeit für jedes Wesen, vom Einzeller bis zum Maschinenkörper: Züge, Interessen, Stärken, Schwächen, Eigenheiten, Meinungen, Name.
// Alles Veränderliche steht in einem Feld aus 32 Ganzzahlen (w.ich), im Spielstand sind das 44 Zeichen. Sätze entstehen erst beim Ansehen.
// Kein sim.z: Anlagen kommen aus einer Streuung über Wesen-id und Saat. So bleibt der Zufallsstrom der Welt unberührt.
import { klemme } from './zufall.js';
import { G } from './gene.js';
import { STAATEN, staat, wunschStaat } from './politik.js';
import { FUELLE, MENSCH_ZUG, MENSCH_WORT, INTERESSEN, STAERKEN, SCHWAECHEN, EIGENHEITEN, AENGSTE, ABNEIGUNGEN, SPEISEN, TIER_ZUG, TIER_WORT, TIER_STAERKEN, TIER_SCHWAECHEN, TIER_PLAETZE, TIER_FUTTER, GRUPPEN, ENDUNG, VORSATZ, ZELL_ZUG, ZELL_WORT, TIER_SPIEL, MASCHINE_MEINUNG, MASCHINE_EIGEN, MASCHINE_ZUG } from './wesensart.js';

// Plätze in w.ich. 0 bis 11: Züge von 0 bis 100 (Reihenfolge wie MENSCH_ZUG, die ersten sechs sind ZUEGE aus charakter.js)
// Mann oder Frau: dieselbe Regel wie in den Texten (wille.js, charakter.js). Stimme (ui/naehe.js) und Aussehen (welt/aussehen.js) richten sich danach
export const weiblich = (w) => (w.char ? !!w.char.frau : (w.id * 2654435761 >>> 0) % 2 === 1);
export const I = { MUT: 0, GUETE: 1, NEUGIER: 2, EHRGEIZ: 3, FROHSINN: 4, TREUE: 5, FLEISS: 6, GESELLIG: 7, ORDNUNG: 8, REIZBAR: 9, GENUSS: 10, EULE: 11,
  INT: 12, STARK: 15, SCHWACH: 16, EIGEN: 17, ANGST: 18, ABNEIGUNG: 19, SPEISE: 20,
  ERL: 21, ERLW: 22, GOTT: 23, KRIEG: 24, NOT: 25,          // letztes Erlebnis und wie frisch es ist, Erfahrung mit Gott (50 = neutral), mit Krieg, mit Hunger
  MUEDE: 26, ALLEIN: 27, LANG: 28, HX: 29, HZ: 30, TUT: 31 };   // Müdigkeit, Bedarf an Gesellschaft, Langeweile; Schlafplatz (Raster 2); was es gerade tut
export const LAENGE = 32, ZUGZAHL = 12;
export const ZUG_NAME = ['Mut', 'Güte', 'Neugier', 'Ehrgeiz', 'Humor', 'Gottvertrauen', 'Fleiß', 'Geselligkeit', 'Ordnung', 'Reizbarkeit', 'Genuss', 'Nachteule'];
const ZK = ['mut', 'guete', 'neugier', 'ehrgeiz', 'frohsinn', 'treue'];

export function streu(a, b = 0, c = 0) {
  let h = Math.imul(a | 0, 374761393) ^ Math.imul(b | 0, 668265263) ^ Math.imul(c | 0, 1274126177);
  h = Math.imul(h ^ (h >>> 13), 1274126177); h = Math.imul(h ^ (h >>> 15), 2246822519);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}
const glocke = (a, b, c) => (streu(a, b, c) + streu(a, b, c + 101) + streu(a, b, c + 211) - 1.5) * 2;      // etwa normal, Streuung 1
const zahl = (a, b, c, n) => Math.floor(streu(a, b, c) * n);

// ---------- Gruppen ----------
const ART_GRUPPE = { trex: 'jaeger', raptor: 'jaeger', langhals: 'riese', dreihorn: 'riese', stachel: 'riese', flug: 'flieger', meer: 'raubfisch', echse: 'echse', qualle: 'qualle', krake: 'krake', hai: 'raubfisch', schildkroete: 'panzer', wal: 'wal', urvogel: 'flieger', moewe: 'flieger', adler: 'flieger', vieh: 'vieh', rind: 'vieh', schaf: 'vieh', ziege: 'vieh', schwein: 'vieh', pferd: 'vieh', huhn: 'vieh' };
const FORM_GRUPPE = ['zelle', 'kolonie', 'fisch', 'amphibie', 'saeuger', 'saeuger', 'saeuger'];
export const gruppe = (w) => (w.linie === 1 ? 'maschine' : w.volk >= 0 ? 'mensch' : w.art ? ART_GRUPPE[w.art] || 'saeuger' : FORM_GRUPPE[w.form]);
const stufeVon = (sim, w) => (w.volk >= 0 && sim.volk(w.volk)?.stufe) || 0;

// ---------- Geburt ----------
// Halb geerbt, halb Anlage. Die Gene geben die Richtung vor: Wer zum Rudel neigt, wird eher gesellig, wer jagt, eher kühn.
export function geburt(sim, w, a = null, b = a) {
  const s = sim.saat | 0, id = w.id, q = new Uint8Array(LAENGE), g = w.gene, A = a?.ich, B = b?.ich || A;
  for (let i = 0; i < ZUGZAHL; i++) {
    const hang = i === I.GESELLIG ? (g[G.SOZIAL] - 0.45) * 34 : i === I.MUT ? (g[G.JAGD] - 0.2) * 26 : i === I.FLEISS ? (g[G.MUSKEL] - 0.45) * 22 : i === I.NEUGIER ? (g[G.HIRN] - 0.35) * 18 : 0;
    const x = A ? (A[i] + B[i]) / 4 + (50 + hang + glocke(id, s, i) * 37) / 2 : 50 + hang + glocke(id, s, i) * 21;
    q[i] = klemme(Math.round(x), 2, 98);
  }
  for (let k = I.INT; k <= I.SPEISE; k++) q[k] = zahl(id, s, 40 + k, 200);
  // Stärke und Schwäche sollen nicht dasselbe treffen
  const n = TIER_STAERKEN.length; q[I.SCHWACH] %= n; while (TIER_STAERKEN[q[I.STARK] % n][1] === TIER_SCHWAECHEN[q[I.SCHWACH]][1]) q[I.SCHWACH] = (q[I.SCHWACH] + 1) % n;
  q[I.GOTT] = 50; q[I.MUEDE] = zahl(id, s, 61, 40); q[I.ALLEIN] = 20; q[I.LANG] = 20; w.ich = q; setzeHeim(w, w.x, w.z);
  if (w.volk >= 0) werdePerson(sim, w, a, b);
  return q;
}
export function setzeHeim(w, x, z) { w.ich[I.HX] = klemme(Math.round((x + 100) / 2), 0, 100); w.ich[I.HZ] = klemme(Math.round((z + 100) / 2), 0, 100); }
// Wer zu einem Volk gehört, bekommt menschliche Interessen. Ein Teil davon kommt von den Eltern, der Rest passt zu den Zügen und zur Zeit.
const ZUG_TAT = [I.GENUSS, I.ORDNUNG, I.NEUGIER, I.TREUE, I.GESELLIG, I.MUT];
export function werdePerson(sim, w, a = null, b = a) {
  if (!w.ich) geburt(sim, w, a, b); const q = w.ich, s = sim.saat | 0, id = w.id, st = stufeVon(sim, w); let n = 0;
  const nimm = (k) => { for (let i = 0; i < n; i++) if (q[I.INT + i] === k) return; q[I.INT + n++] = k; };
  if (a?.volk >= 0 && a.ich && streu(id, s, 71) < 0.4) nimm(a.ich[I.INT + zahl(id, s, 72, 3)] % INTERESSEN.length);
  if (b && b !== a && b.volk >= 0 && b.ich && streu(id, s, 73) < 0.3) nimm(b.ich[I.INT + zahl(id, s, 74, 3)] % INTERESSEN.length);
  for (let v = 0; n < 3 && v < 4; v++) {
    let best = 0, bw = -9;
    for (let k = 0; k < INTERESSEN.length; k++) { const p = INTERESSEN[k]; if (p[1] > st || p[2] < st) continue; let da = false; for (let i = 0; i < n; i++) if (q[I.INT + i] === k) da = true; if (da) continue; const x = streu(id, s, 300 + k) + (q[ZUG_TAT[p[3]]] - 50) * 0.006 + (p[1] === st ? 0.12 : 0); if (x > bw) { bw = x; best = k; } }
    nimm(best);
  }
  q[I.STARK] = zahl(id, s, 75, STAERKEN.length); q[I.SCHWACH] = zahl(id, s, 76, SCHWAECHEN.length);
  for (let v = 0; SCHWAECHEN[q[I.SCHWACH]][1] === STAERKEN[q[I.STARK]][1]; v++) q[I.SCHWACH] = zahl(id, s, 77 + v, SCHWAECHEN.length);
  q[I.EIGEN] = zahl(id, s, 95, EIGENHEITEN.length); q[I.ANGST] = zahl(id, s, 96, AENGSTE.length); q[I.ABNEIGUNG] = zahl(id, s, 97, ABNEIGUNGEN.length);
  { const m = SPEISEN.filter((p) => p[1] <= st && p[1] >= st - 3).length, l = SPEISEN.findIndex((p) => p[1] >= st - 3); q[I.SPEISE] = l + zahl(id, s, 98, m); }
  if (w.koennen && a?.volk < 0) q[I.TUT] = 0;
  return q;
}

// ---------- Lesen ----------
// Charaktere führen ihre sechs Züge selbst (w.char.zug), damit beide Bilder nie auseinanderlaufen
export const zug = (w, i) => (i < 6 && w.char ? w.char.zug[ZK[i]] * 100 : w.ich ? w.ich[i] : 50);
export const interessen = (w) => [0, 1, 2].map((i) => INTERESSEN[w.ich[I.INT + i] % INTERESSEN.length]);
export const staerke1 = (w) => STAERKEN[w.ich[I.STARK] % STAERKEN.length];
export const schwaeche1 = (w) => SCHWAECHEN[w.ich[I.SCHWACH] % SCHWAECHEN.length];
const tierStark = (w) => TIER_STAERKEN[w.ich[I.STARK] % TIER_STAERKEN.length], tierSchwach = (w) => TIER_SCHWAECHEN[w.ich[I.SCHWACH] % TIER_SCHWAECHEN.length];

// Wie gut geht diese Arbeit von der Hand? Im Mittel 1. Stärken, Schwächen, Fleiß, der passende Zug und Müdigkeit zählen.
export function geschick(w, tat) {
  const q = w.ich; if (!q || tat < 0) return 1; let f = 1 + (q[I.FLEISS] - 50) * 0.003 + (zug(w, ZUG_TAT[tat]) - 50) * 0.0025;
  if (STAERKEN[q[I.STARK] % STAERKEN.length][1] === tat) f += 0.25; if (SCHWAECHEN[q[I.SCHWACH] % SCHWAECHEN.length][1] === tat) f -= 0.25;
  if (w.linie !== 1 && q[I.MUEDE] > 75) f -= (q[I.MUEDE] - 75) * 0.012;
  return f < 0.5 ? 0.5 : f > 1.5 ? 1.5 : f;
}
// Wie schnell wächst das Können? Wirkt beim Lernen auf w.talent, ohne es zu verändern: Talent bleibt reine Erbsache
export function lernkraft(w, tat) {
  const q = w.ich; if (!q || tat < 0) return 1; let f = 1 + (q[I.NEUGIER] - 50) * 0.003;
  if (STAERKEN[q[I.STARK] % STAERKEN.length][1] === tat) f += 0.35; if (SCHWAECHEN[q[I.SCHWACH] % SCHWAECHEN.length][1] === tat) f -= 0.35;
  for (let i = 0; i < 3; i++) if (INTERESSEN[q[I.INT + i] % INTERESSEN.length][3] === tat) f += 0.08;
  return f < 0.5 ? 0.5 : f > 1.6 ? 1.6 : f;
}
// Tiere: ein Faktor um 1 für 'tempo', 'biss', 'sicht' oder 'sparsam'. Rege sind schneller, verbrauchen aber mehr: Kein Zug ist umsonst.
export const TEMPO = 0, BISS = 1, SICHT = 2, SPARSAM = 3; const WIRKT = { tempo: TEMPO, biss: BISS, sicht: SICHT, sparsam: SPARSAM };
const STARK_AUF = Uint8Array.from(TIER_STAERKEN, (s) => WIRKT[s[1]]), SCHWACH_AUF = Uint8Array.from(TIER_SCHWAECHEN, (s) => WIRKT[s[1]]);
export function tierwert(w, k) {
  const q = w.ich; if (!q) return 1; const i = k === TEMPO ? I.FLEISS : k === BISS ? I.GENUSS : k === SICHT ? I.NEUGIER : I.FLEISS;
  return 1 + (q[i] - 50) * (k === SPARSAM ? -0.0014 : 0.0012) + (STARK_AUF[q[I.STARK] % STARK_AUF.length] === k ? 0.07 : 0) - (SCHWACH_AUF[q[I.SCHWACH] % SCHWACH_AUF.length] === k ? 0.07 : 0);
}

// ---------- Was das Leben aus einem macht ----------
// [Name im Satz, Verschiebung der Züge, Erfahrung mit Gott, mit Krieg, mit Hunger, Zug, der die Meinung färbt, gute Sätze, schlechte Sätze]
export const ERLEBNISSE = [null,
  ['der Segen', { [I.TREUE]: 3, [I.FROHSINN]: 1 }, 14, 0, 0, I.TREUE, ['Das mit dem Segen war großartig. Gern wieder.', 'Da hat jemand gut aufgepasst, da oben.'], ['Ein Segen, schön. Und wer räumt hinterher auf?', 'Das war bestimmt nur gutes Wetter mit Beleuchtung.']],
  ['das Unglück', { [I.MUT]: -2, [I.TREUE]: -1, [I.REIZBAR]: 1 }, -14, 0, 0, I.TREUE, ['Es war schlimm, aber es wird einen Sinn haben. Einen großen. Bitte.', 'Wir haben es überstanden. Das ist mehr, als der Schuppen sagen kann.'], ['So geht man nicht mit Leuten um, auch nicht von oben.', 'Wer das geschickt hat, bekommt von mir keinen Kuchen mehr.']],
  ['der Krieg', { [I.GUETE]: -2, [I.MUT]: 2, [I.FROHSINN]: -2 }, 0, 18, 0, I.MUT, ['Im Krieg habe ich gelernt, wer wirklich bleibt, wenn es kracht.', 'Wir haben uns nichts gefallen lassen. Das war nötig.'], ['Dieser Krieg hat uns nichts gebracht außer Lücken am Tisch.', 'Ich habe im Krieg Dinge gesehen, die ich nicht erzähle.']],
  ['der Hunger', { [I.GENUSS]: 3, [I.GUETE]: -1, [I.ORDNUNG]: 2 }, -5, 0, 16, I.GUETE, ['Der Hunger hat uns das Teilen beigebracht. Den Rest hat er gegessen.', 'In der Not haben alle zusammengehalten. Fast alle. Ich habe Namen.'], ['Wer einmal gehungert hat, zählt die Rüben sein Leben lang.', 'In der Hungerzeit war jeder sich selbst der Nächste. Leider auch ich.']],
  ['die reiche Ernte', { [I.FROHSINN]: 2, [I.GUETE]: 1 }, 5, 0, -8, I.GENUSS, ['So eine Ernte! Ich habe Dinge gegessen, deren Namen ich nicht kenne.', 'Volle Speicher machen gute Nachbarn.'], ['Die Ernte war groß, aber wer musste sie tragen? Eben.', 'Zu viel Essen macht nur faul. Ich merke es schon.']],
  ['der Verlust', { [I.FROHSINN]: -3, [I.GUETE]: 2 }, -3, 0, 0, I.FROHSINN, ['Die Lücke bleibt. Aber ich lache schon wieder über die alten Geschichten.', 'Wer uns fehlt, ist trotzdem noch beim Essen dabei. Irgendwie.'], ['Seit dem Tod damals ist es im Haus zu leise.', 'Alle sagen, die Zeit heilt. Ich warte noch auf den Termin.']],
  ['der Streit', { [I.REIZBAR]: 2, [I.GESELLIG]: -1 }, 0, 0, 0, I.REIZBAR, ['Ein guter Streit reinigt die Luft. Und das halbe Dorf hat zugehört.', 'Ich hatte recht. Das wollte ich nur noch einmal sagen.'], ['Der Streit war unnötig. Ich weiß nicht einmal mehr, wie die Ziege hieß.', 'Ich gehe Streit jetzt aus dem Weg. Der Weg ist dadurch länger geworden.']],
  ['der Erfolg', { [I.EHRGEIZ]: 2, [I.FLEISS]: 2, [I.MUT]: 1 }, 0, 0, 0, I.EHRGEIZ, ['Das habe ich gut gemacht. Man darf das ruhig öfter erwähnen.', 'Wenn das einmal klappt, klappt es wieder. Ich übe schon den Jubel.'], ['Ein Erfolg, ja. Jetzt erwarten alle, dass ich das wieder schaffe.', 'Es war Glück, aber erzähl es nicht weiter.']],
  ['die Krankheit', { [I.MUT]: -1, [I.ORDNUNG]: 2 }, -3, 0, 0, I.ORDNUNG, ['Seit ich krank war, wasche ich mir die Hände. Alle zehn Finger, einzeln.', 'Krank sein hat auch Vorteile. Suppe ans Bett zum Beispiel.'], ['Das Fieber hat mir den halben Sommer gestohlen.', 'Seitdem niese ich nur noch mit schlechtem Gewissen.']],
  ['die Heilung', { [I.TREUE]: 3, [I.FROHSINN]: 2 }, 16, 0, 0, I.TREUE, ['Ich war so gut wie weg, und jetzt beschwere ich mich wieder über das Wetter. Herrlich.', 'Wer mich gesund gemacht hat, bekommt den besten Platz am Feuer.'], ['Gesund, ja. Aber das Knie war nicht dabei.', 'Vielleicht war es auch einfach der Tee.']],
  ['die Stimme', { [I.TREUE]: 5, [I.EHRGEIZ]: 1 }, 18, 0, 0, I.TREUE, ['Die Stimme hat gesprochen. Ich bekomme heute noch Gänsehaut und dazu Appetit.', 'Seit die Stimme gesprochen hat, sitze ich gerader.'], ['Eine Stimme vom Himmel. Und was genau soll ich jetzt damit anfangen?', 'Wer so laut spricht, will meistens etwas.']],
  ['das Wunder am Himmel', { [I.NEUGIER]: 3, [I.TREUE]: 1 }, 6, 0, 0, I.NEUGIER, ['So etwas am Himmel sieht man einmal im Leben. Ich hätte fast geblinzelt.', 'Ich habe mir das gemerkt und gleich drei Theorien dazu.'], ['Alle starren nach oben, und unten brennt die Suppe an.', 'Schön war es. Aber es hat mir Nackenschmerzen gemacht.']],
  ['der Umsturz', { [I.EHRGEIZ]: 1, [I.ORDNUNG]: -1, [I.TREUE]: -1 }, 0, 4, 0, I.ORDNUNG, ['Endlich hat jemand aufgeräumt. Mit der falschen Seite des Besens, aber immerhin.', 'Neue Ordnung, neues Glück. Die Formulare sehen besser aus.'], ['Erst rufen alle Freiheit, und am nächsten Tag fehlt das Brot.', 'Früher war nicht alles gut, aber man wusste, wo es stand.']],
  ['der Umzug', { [I.NEUGIER]: 2, [I.GESELLIG]: 1 }, 0, 0, 0, I.NEUGIER, ['Neuer Ort, neue Nachbarn, dieselben Geschichten. Für die neuen sind sie frisch.', 'Der Umzug war das Beste, was mir passieren konnte. Die Aussicht!'], ['Seit dem Umzug suche ich morgens die Tür auf der falschen Seite.', 'Hier riecht alles anders. Vor allem ich.']],
  ['die große Jagd', { [I.MUT]: 3, [I.GENUSS]: 1 }, 0, 2, -3, I.MUT, ['Die Jagd war ein Erfolg. Ich stand ganz vorn. Also hinten, aber vorne gefühlt.', 'So ein Tier vergisst man nicht. Es hat auch mich lange angesehen.'], ['Wir haben gewonnen, aber das Tier hatte das freundlichere Gesicht.', 'Nie wieder. Ich bin eher für Beeren.']],
  ['die Flucht', { [I.MUT]: -2, [I.FLEISS]: 1 }, -4, 2, 0, I.MUT, ['Ich bin gerannt wie noch nie. Meine Beine reden heute noch davon.', 'Weglaufen ist auch ein Plan, und zwar einer, der funktioniert.'], ['Seitdem schlafe ich mit den Schuhen in der Hand.', 'Ich zucke bei jedem Knall. Gestern war es ein Deckel.']],
  ['das Kind', { [I.GUETE]: 3, [I.ORDNUNG]: -2, [I.FLEISS]: 1 }, 3, 0, 0, I.GUETE, ['Das Kind hat meine Nase und zum Glück sonst eigene Ideen.', 'Ich schlafe nicht mehr, aber ich lächle dabei.'], ['Niemand hatte mir gesagt, dass so etwas Kleines so laut ist.', 'Das Kind fragt den ganzen Tag „Warum“. Ich weiß es doch auch nicht.']],
];
export const ERL = { segen: 1, zorn: 2, krieg: 3, hunger: 4, ernte: 5, verlust: 6, streit: 7, erfolg: 8, krankheit: 9, heilung: 10, stimme: 11, himmel: 12, umsturz: 13, umzug: 14, jagd: 15, flucht: 16, kind: 17 };
const PRAEGUNG = ERLEBNISSE.map((e) => (e ? Object.entries(e[1]).map(([k, d]) => [+k, d]) : []));
const bewege = (q, i, d) => { q[i] = klemme(q[i] + d, 0, 100); };
// was: Schlüssel aus ERL. stark: 0 bis 1. Kinder prägt ein Erlebnis doppelt, Alte kaum noch.
export function erfahre(w, was, stark = 1) {
  const q = w.ich, k = ERL[was], e = ERLEBNISSE[k]; if (!q || !e) return; const jung = w.alter < 160 ? 2 : w.alter > 700 ? 0.5 : 1;
  for (const [i, d] of PRAEGUNG[k]) { const x = Math.round(d * stark * jung); if (i < 6 && w.char) { const z = w.char.zug, n = ZK[i]; z[n] = klemme(z[n] + x / 100); } bewege(q, i, x); }
  bewege(q, I.GOTT, Math.round(e[2] * stark)); bewege(q, I.KRIEG, Math.round(e[3] * stark)); bewege(q, I.NOT, Math.round(e[4] * stark));
  const frisch = Math.round(40 + 60 * stark); if (frisch >= q[I.ERLW]) { q[I.ERL] = k; q[I.ERLW] = frisch; }
}
// Ein ganzes Volk macht dieselbe Erfahrung
export function erfahrenAlle(sim, v, was, stark = 1) { for (const w of sim.wesen) if (w.volk === v.id && !w.tot && w.linie !== 1) erfahre(w, was, stark); }
// Einmal je Tag: Erlebtes verblasst. Krieg und Hunger sitzen tiefer als Ärger mit dem Himmel.
export function verblasse(w) { const q = w.ich; if (!q) return; q[I.ERLW] = q[I.ERLW] > 12 ? q[I.ERLW] - 12 : 0; if (!q[I.ERLW]) q[I.ERL] = 0; const g = q[I.GOTT]; q[I.GOTT] = g > 52 ? g - 2 : g < 48 ? g + 2 : 50; if (q[I.KRIEG]) q[I.KRIEG]--; if (q[I.NOT]) q[I.NOT]--; }
// Wird jemand zum Charakter, gelten ab da dessen sechs Züge. Das Feld zieht nach, damit Kinder sie erben.
export function uebernimmCharakter(w) { if (w.ich && w.char) for (let i = 0; i < 6; i++) w.ich[i] = Math.round(klemme(w.char.zug[ZK[i]]) * 100); }

// ---------- Speichern: 32 Ganzzahlen in 44 Zeichen ----------
export const packe = (q) => (q ? btoa(String.fromCharCode.apply(null, q)) : undefined);
export function entpacke(t) { const b = atob(t), q = new Uint8Array(LAENGE); for (let i = 0; i < LAENGE && i < b.length; i++) q[i] = b.charCodeAt(i); return q; }

// ---------- Namen ----------
const gross = (t) => t[0].toUpperCase() + t.slice(1), EIGENE_ENDE = new Set(['zelle', 'kolonie', 'vieh', 'qualle', 'krake', 'panzer', 'wal']);
const NAMEN = Object.fromEntries(Object.entries(GRUPPEN).map(([k, g]) => [k, { vorn: g.vorn, hinten: EIGENE_ENDE.has(k) ? g.hinten : [...g.hinten, ...ENDUNG] }]));
// Alle Namen einer Gruppe stehen in einer Reihe, die id greift mit festem Sprung hinein: Geschwister heißen nie gleich. Der Vorsatz trennt, was trotzdem zusammenfällt
export function tiername(sim, w) {
  const N = NAMEN[gruppe(w)] || NAMEN.saeuger, nv = N.vorn.length, nh = N.hinten.length, n = nv * nh * VORSATZ.length, i = (w.id * 7919 + (sim.saat % 9973)) % n;
  const a = N.vorn[i % nv]; let k = Math.floor(i / nv) % nh, b = N.hinten[k]; while (a.toLowerCase().startsWith(b.slice(0, 4)) || b.startsWith(a.toLowerCase().slice(0, 4))) b = N.hinten[k = (k + 1) % nh];
  const v = VORSATZ[Math.floor(i / nv / nh)], t = a + (a.at(-1) === b[0] && b.length > 4 && a.length > 5 ? b.slice(1) : b); return v[0] === ' ' ? t + v : v + t;
}
export const rufname = (sim, w) => w.name || tiername(sim, w);

// ---------- Sätze ----------
const ab = (t) => (t[1] === '|' ? +t[0] : 0);
function fuelle(t, w, s, st, salz) {
  if (t[1] === '|') t = t.slice(2); if (!t.includes('{')) return t;
  return t.replace(/\{(\w+)\}/g, (_, k) => { const l = k === 'essen' && st < 1 ? FUELLE.essenFrueh : FUELLE[k]; return l[zahl(w.id, s, salz + k.length * 7, l.length)]; });
}
function satz(liste, w, s, st, salz, i = -1) { const n = liste.length; let k = i >= 0 ? i % n : zahl(w.id, s, salz, n); for (let v = 0; v < n && ab(liste[k]) > st; v++) k = (k + 1) % n; return fuelle(liste[k], w, s, st, salz); }
// Die Züge, die am weitesten von der Mitte liegen: [Nummer, hoch (0) oder tief (1)]
const ZELL_REIHE = [2, 6, 7, 10, 1], TIER_REIHE = [0, 1, 2, 4, 6, 7, 8, 9, 10, 11], MENSCH_REIHE = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11], MASCH_REIHE = [0, 1, 2, 3, 4, 5];
const reihe = (g) => (g === 'mensch' ? MENSCH_REIHE : g === 'maschine' ? MASCH_REIHE : g === 'zelle' || g === 'kolonie' ? ZELL_REIHE : TIER_REIHE);
const auffaellig = (w, g, n) => reihe(g).map((i) => [i, zug(w, i)]).sort((a, b) => Math.abs(b[1] - 50) - Math.abs(a[1] - 50) || a[0] - b[0]).slice(0, n).map(([i, x]) => [i, x >= 50 ? 0 : 1]);
const worte = (g) => (g === 'mensch' || g === 'maschine' ? MENSCH_WORT : g === 'zelle' || g === 'kolonie' ? ZELL_WORT : TIER_WORT);
export const eigenschaften = (w, n = 3) => { const g = gruppe(w), W = worte(g); return auffaellig(w, g, n).map(([i, t]) => W[i][t]); };
const zugSaetze = (g, i, t) => (g === 'mensch' ? MENSCH_ZUG : g === 'maschine' ? MASCHINE_ZUG : g === 'zelle' || g === 'kolonie' ? ZELL_ZUG : TIER_ZUG)[i][t];
export const lieblingsessen = (w) => (w.volk >= 0 ? SPEISEN[w.ich[I.SPEISE] % SPEISEN.length][0] : (() => { const l = TIER_FUTTER[GRUPPEN[gruppe(w)].futter]; return l[w.ich[I.SPEISE] % l.length]; })());
export const lieblingsplatz = (w) => { const l = TIER_PLAETZE[GRUPPEN[gruppe(w)].platz]; return l[w.ich[I.INT + 1] % l.length]; };
export const spielarten = (w) => { const g = gruppe(w), l = TIER_SPIEL[g === 'zelle' || g === 'kolonie' || g === 'qualle' ? 'zelle' : GRUPPEN[g].platz], a = w.ich[I.INT] % l.length, b = w.ich[I.INT + 2] % l.length; return [l[a], l[b === a ? (b + 1) % l.length : b]]; };
const angstVor = (w, s, st) => satz(AENGSTE, w, s, st, 0, w.ich[I.ANGST]), magNicht = (w, s, st) => satz(ABNEIGUNGEN, w, s, st, 0, w.ich[I.ABNEIGUNG]);

// Der Satz zu einer Lieblingsbeschäftigung, gerade jetzt
export const INTERESSE_SATZ = (sim, w, n) => fuelle(n[7], w, sim.saat | 0, stufeVon(sim, w), 590);
// Zwei bis drei Sätze über dieses eine Wesen
const DAZU = ['Außerdem', 'Nebenbei', 'Im Übrigen', 'Angeblich'];
export function beschreibung(sim, w) {
  const g = gruppe(w), s = sim.saat | 0, st = stufeVon(sim, w), id = w.id, n = rufname(sim, w), A = auffaellig(w, g, 2), u = zahl(id, s, 500, 12);
  const z1 = satz(zugSaetze(g, ...A[0]), w, s, st, 510), z2 = satz(zugSaetze(g, ...A[1]), w, s, st, 530 + A[1][0]);
  // Hinter „Außerdem“ rückt das Zeitwort vor den Namen: „Außerdem sammelt Kari Steine“
  const dazu = (p) => { if (streu(id, s, 501) > 0.32) return `${gross(p)}.`; const k = p.indexOf(' '), v = p.slice(0, k), ich = w.char ? (w.char.frau ? 'sie' : 'er') : n.split(' ')[0], komma = v.endsWith(','); return `${DAZU[zahl(id, s, 502, DAZU.length)]} ${komma ? v.slice(0, -1) : v} ${ich}${komma ? ',' : ''} ${p.slice(k + 1)}.`; };
  if (g === 'maschine') return `${n} ${z1}. ${dazu(satz(MASCHINE_EIGEN, w, s, st, 520))}${u % 2 ? ` ${gross(z2)}.` : ''}`;
  if (g !== 'mensch') {
    const B = GRUPPEN[g], eigen = satz(B.eigen, w, s, 9, 540), zelle = g === 'zelle' || g === 'kolonie';
    const schluss = zelle ? [`Mag ${lieblingsessen(w)}.`, `${gross(z2)}.`, `Frisst am liebsten ${lieblingsessen(w)}.`][u % 3] : [`Frisst am liebsten ${lieblingsessen(w)}.`, `${gross(tierStark(w)[2])}.`, `${gross(tierSchwach(w)[2])}.`, `Lieblingsplatz: ${lieblingsplatz(w)}.`][u % 4];
    return u < 6 ? `${n} ${eigen}. ${dazu(z1)} ${schluss}` : `${n} ${z1}. ${dazu(eigen)} ${schluss}`;
  }
  const P = interessen(w), hobby = fuelle(P[zahl(id, s, 503, 3)][6], w, s, st, 550), angst = angstVor(w, s, st), weg = magNicht(w, s, st);
  const schluss = [`${gross(satz(EIGENHEITEN, w, s, st, 560, w.ich[I.EIGEN]))}.`, `Hat Angst vor ${angst}.`, weg.includes(',') ? `Verabscheut ${weg}.` : `Kann ${weg} nicht ausstehen.`, `${gross(fuelle(staerke1(w)[2], w, s, st, 570))}.`, `${gross(fuelle(schwaeche1(w)[2], w, s, st, 580))}.`, `${gross(satz(EIGENHEITEN, w, s, st, 560, w.ich[I.EIGEN]))}.`];
  const mitte = u % 3 === 0 ? z2 : hobby;
  return u === 11 ? `${n} ${hobby}. ${dazu(z1)} ${schluss[zahl(id, s, 504, 6)]}` : `${n} ${z1}. ${dazu(mitte)} ${u === 7 ? `Isst am liebsten ${lieblingsessen(w)}.` : schluss[zahl(id, s, 504, 6)]}`;
}

// ---------- Meinungen ----------
// Jede Meinung ist eine Summe aus Gründen. Gesprochen wird der Grund, der am meisten gezogen hat. Ändert sich das Leben, ändert sich die Meinung.
const URTEIL = {
  gott: [['Wir beide werden in diesem Leben keine Freunde mehr.', 'Ich komme ohne dich zurecht, danke der Nachfrage.'], ['Von dir hätte ich mehr erwartet.', 'Ich habe da so meine Zweifel an dir.'], ['Ich weiß noch nicht, was ich von dir halten soll.', 'Du und ich, das ist kompliziert.'], ['Du machst das da oben ganz ordentlich.', 'Ich mag dich. Meistens.'], ['Auf dich lasse ich nichts kommen.', 'Du bist das Beste, was uns passieren konnte.']],
  staat: [['{S}? Gehört abgeschafft.', 'So wie wir regiert werden, kann man nicht einmal Ziegen regieren.'], ['Mit unserer Ordnung stimmt etwas nicht.', '{S}, ja. Auf dem Papier klang es besser.'], ['Regieren sollen ruhig die, die Zeit dafür haben.', 'Ob {S} oder etwas anderes: Den Abwasch mache trotzdem ich.'], ['Unsere Ordnung ist schon in Ordnung.', '{S}, dabei bleibe ich.'], ['{S}? Besseres kenne ich nicht.', 'Wer gegen unsere Ordnung ist, hat die der anderen noch nicht gesehen.']],
  fuehrung: [['{N} muss weg. Möglichst weit.', '{N} könnte nicht einmal eine Suppe führen.'], ['{N} macht es nicht gut.', 'Von {N} bin ich enttäuscht, und ich hatte wenig erwartet.'], ['{N}? Es gab Schlimmere. Es gab Bessere.', 'Über {N} sage ich lieber nichts. Und das ist schon viel.'], ['{N} macht das ganz gut.', 'Mit {N} könnten wir es schlechter treffen.'], ['{N} führt uns hervorragend.', 'Für {N} würde ich sogar früh aufstehen.']],
  nachbar: [['Die {N} können mir gestohlen bleiben.', 'Zu den {N} sage ich nur ein Wort, und das sagt man nicht.'], ['Den {N} traue ich nicht über den Weg.', 'Die {N} gucken komisch.'], ['Die {N}? Die gibt es eben auch.', 'Mit den {N} habe ich nichts zu schaffen.'], ['Gegen die {N} habe ich nichts.', 'Die {N} sind in Ordnung, wenn man langsam spricht.'], ['Die {N} sind feine Leute.', 'Bei den {N} würde ich sofort Urlaub machen, wenn ich wüsste, was das ist.']],
  krieg: [['Krieg ist das Dümmste, was uns je eingefallen ist.', 'Wer Krieg will, soll ihn allein führen.'], ['Krieg ist selten eine gute Idee.', 'Vom Krieg halte ich wenig und Abstand.'], ['Krieg? Da habe ich keine Meinung, nur schnelle Beine.', 'Krieg und Frieden, beides macht Arbeit.'], ['Manchmal muss man sich eben wehren.', 'Ein Kampf zur rechten Zeit spart zehn Reden.'], ['Wer uns angreift, soll es bereuen.', 'Ich bin bereit. Wo geht es zum Feld?']],
  essen: [['So kann das mit dem Essen nicht weitergehen.', 'Essen? Ich erinnere mich.'], ['Das Essen lässt zu wünschen übrig, vor allem Essen.', 'Satt ist anders.'], ['Das Essen geht so.', 'Man wird satt, wenn man sich Mühe gibt.'], ['Über das Essen kann ich nicht klagen.', 'Das Essen ist gut, ich gehe meistens zweimal.'], ['Wir essen wie die Könige.', 'Besser als bei uns isst man nirgends.']],
  maschine: [['Die Maschinen gehören ausgeschaltet.', 'Ich rede nicht mit Geräten, die besser zuhören als ich.'], ['Den Maschinen traue ich nicht.', 'Die Maschinen sind mir zu höflich.'], ['Die Maschinen machen ihre Sache, ich mache meine.', 'Maschinen? Solange sie nicht singen, ist es mir gleich.'], ['Die Maschinen sind ganz nützlich.', 'Mit den Maschinen komme ich gut aus.'], ['Ohne die Maschinen wüsste ich nicht, was ich tun soll.', 'Die Maschinen haben meistens recht. Es ist zum Heulen schön.']],
  mensch: [['Wenn {N} kommt, muss ich leider gerade gehen.', '{N}? Nur über meine Leiche. Oder die Ziege.'], ['Mit {N} werde ich nicht warm.', '{N} ist nicht mein Fall.'], ['{N}? Man grüßt sich.', 'Über {N} weiß ich nichts Schlechtes, aber ich suche noch.'], ['{N} ist schwer in Ordnung.', 'Mit {N} kann man gut reden.'], ['Auf {N} lasse ich nichts kommen.', '{N} ist mein Lieblingsmensch, gleich nach mir.']],
};
export const THEMEN = { gott: 'Gott', staat: 'Staatsform', fuehrung: 'Führung', nachbar: 'Nachbarvolk', krieg: 'Krieg', essen: 'Essen', maschine: 'Maschinen', ereignis: 'Aktuelles' };
const MIT = { haeuptling: 'ein Häuptling', rat: 'ein Ältestenrat', monarchie: 'ein Königreich', gottesstaat: 'ein Gottesstaat', republik: 'eine Republik', feudal: 'ein anständiger Burgherr', demokratie: 'eine Demokratie', kommunismus: 'der Kommunismus', kapitalismus: 'ein freier Markt', militaer: 'eine harte Hand', technokratie: 'eine Regierung mit Tabellen', anarchie: 'gar keine Regierung' };
const STRENG = new Set(['monarchie', 'gottesstaat', 'militaer', 'feudal', 'kommunismus']);
const m = (w, i) => (zug(w, i) - 50) / 50;
// l: Gründe als [Beitrag, Satz bei positivem, Satz bei negativem Beitrag]
function urteil(sim, w, thema, l, name = '', S = '') {
  let x = 0; for (const [b] of l) x += b; const wert = klemme(x, -1, 1), k = wert > 0.5 ? 4 : wert > 0.15 ? 3 : wert > -0.15 ? 2 : wert > -0.5 ? 1 : 0, saat = sim.saat | 0;
  const wahl = (x) => { if (!x.includes('|')) return x; const a = x.split('|'); return a[zahl(w.id, saat, 640 + thema.length, a.length)]; };
  const best = (v) => { let b = null; for (const g of l) if (g[0] * v > 0.02 && g[v > 0 ? 1 : 2] && (!b || g[0] * v > b[0] * v)) b = g; return b ? wahl(b[v > 0 ? 1 : 2]) : ''; };
  const ja = best(1), nein = best(-1), vor = wert >= 0 ? ja : nein, grund = k === 2 && ja && nein ? `${ja} Andererseits: ${nein}` : vor || (wert >= 0 ? nein : ja) || 'Ist so ein Gefühl.';
  const u = URTEIL[thema][k], t = u[zahl(w.id, saat, 600 + thema.length * 11 + thema.charCodeAt(0), u.length)].replace('{N}', name).replace(/^\{S\}/, S ? gross(S) : S).replace('{S}', S);
  return { thema, titel: THEMEN[thema] || name, wert: Math.round(wert * 100) / 100, text: `${t} ${fuelle(grund, w, saat, 3, 650)}`, grund: fuelle(grund, w, saat, 3, 650) };
}
// Verhältnis aus w.bez (beziehungen.js), -1 bis 1
const nahZu = (w, o) => { const l = w.bez; if (l) for (let i = 0; i < l.length; i++) if (l[i][0] === o.id) return l[i][1] / 100; return 0; };
export const anfuehrer = (sim, v) => { for (const o of sim.wesen) if (o.volk === v.id && o.char?.rolle === 'fuehrung' && !o.tot) return o; return null; };
const GRUND = {
  gott(sim, w, v) {
    const g = w.glaube ?? 0.3, q = w.ich; return [[(g - 0.5) * 1.1, 'Ich glaube an dich, seit ich denken kann.|Wenn ich nachts wach liege, rede ich mit dir. Das hilft, meistens beim Einschlafen.|Meine Großmutter hat auch schon mit dir geredet, und sie war wählerisch.', 'Mir hat aus den Wolken noch nie jemand geantwortet.|Ich habe gerufen, ich habe gewartet, und dann habe ich es selbst gemacht.|Wenn du alles siehst, hättest du das mit meinem Dach verhindern können.'], [(q[I.GOTT] - 50) / 50 * 0.9, 'Du hast mir einmal geholfen, das vergesse ich nicht.', 'Ich habe gesehen, was dein Zorn anrichtet.'],
      [(v.gottesbild || 0) * 0.5, 'Zuletzt kam von oben viel Gutes.', 'Zuletzt kam von oben vor allem Ärger.'], [v.hungersnot ? -0.35 : 0, '', 'Wer uns satt machen kann und es nicht tut, muss mir das erklären.'], [m(w, I.TREUE) * 0.35, 'Ich bin von Natur aus dankbar, sogar für Nebel.', 'Ich prüfe lieber selbst nach, und an dich komme ich nicht heran.|Ich glaube, was ich anfassen kann. Du bist immer gerade woanders.'],
      [(v.stufe || 0) >= 4 ? -Math.max(0, m(w, I.NEUGIER)) * 0.35 : 0, '', 'Ich habe alles nachgerechnet, und du kamst nicht vor.']];
  },
  staat(sim, w, v) {
    const s = v.staat, will = wunschStaat(w, v), arm = (w.id * 13 % 100) / 100, streng = STRENG.has(s), o = m(w, I.ORDNUNG); if (!s) return null;
    return [[will === s ? 0.45 : will ? -0.3 : 0, 'Genau so habe ich mir das gewünscht.|Ich war von Anfang an dafür, das kann ich belegen.|So weiß jeder, wo die Suppe steht.', `Mir wäre ${MIT[will]} lieber.`], [-(v.ungleich || 0) * (arm - 0.35) * 1.5, 'Mir geht es dabei gut, und mehr frage ich nicht.', 'Andere haben alles, und ich habe {ding}.'], [((v.rueckhalt ?? 0.6) - 0.5) * 0.7, 'Im Ort hört man wenig Klagen.', 'Alle schimpfen, da wird schon etwas dran sein.'],
      [o * (streng ? 0.35 : -0.25), streng ? 'Ich mag es, wenn jemand sagt, wo es langgeht.' : 'Mir redet hier wenigstens niemand hinein.', streng ? 'Zu viele Regeln. Ich wollte sie zählen, aber das ist verboten.' : 'Alle machen, was sie wollen, und niemand räumt auf.'], [v.hungersnot ? -0.3 : 0, '', 'Von schönen Reden ist noch kein Teller voll geworden.']];
  },
  fuehrung(sim, w, v) {
    const o = anfuehrer(sim, v); if (!o) return null; let d = 0, gl = 0, gd = 99, fr = 0, fd = 0; for (let i = 0; i < 10; i++) { const x = Math.abs(zug(o, i) - zug(w, i)); d += x; if (x < gd) { gd = x; gl = i; } if (x > fd) { fd = x; fr = i; } }
    const N = o.name; return [[(26 - d / 10) / 26 * 0.5, `Wir sind uns ähnlich, beide ${MENSCH_WORT[gl][zug(w, gl) >= 50 ? 0 : 1]}.`, `So ${MENSCH_WORT[fr][zug(o, fr) >= 50 ? 0 : 1]} darf man in dem Amt nicht sein.`], [((v.rueckhalt ?? 0.6) - 0.5) * 0.8, 'Seit einer Weile läuft es einfach.|Man hört selten etwas von oben, und das ist ein gutes Zeichen.', 'Es läuft schlecht, und irgendjemand muss ja schuld sein.|Versprochen wurde viel. Ich habe mitgeschrieben.'], [m(o, I.GUETE) * 0.3, `${N} hat ein Herz für kleine Leute. Ich bin klein genug.`, `${N} hilft vor allem ${N}.`],
      [v.hungersnot ? -0.4 : 0, '', 'Wir hungern, und oben wird beraten.'], [nahZu(w, o) * 0.6, 'Wir kennen uns gut.', 'Wir haben eine gemeinsame Vergangenheit. Keine schöne.']];
  },
  nachbar(sim, w, v) {
    let o = null; for (const q of sim.voelker) if (q !== v && q.pop && (!o || Math.abs(v.beziehung[q.id] ?? 0) > Math.abs(v.beziehung[o.id] ?? 0))) o = q; if (!o) return null; const krieg = !!v.krieg[o.id];
    return [[(v.beziehung[o.id] ?? 0) * 0.8, 'Wir haben uns noch jedes Mal wieder vertragen.|Sie grüßen zuerst, das zählt bei mir.|Wer so gut kocht, kann kein schlechter Nachbar sein.', 'Dafür ist zu viel passiert.|Sie haben angefangen. Womit, weiß ich nicht mehr, aber angefangen haben sie.|Sie lachen über andere Dinge als wir, nämlich über uns.'], [krieg ? -0.45 : 0, '', 'Wir liegen im Krieg, das drückt die Stimmung.'], [-w.ich[I.KRIEG] / 100 * 0.5, '', 'Ich habe im Krieg zu viel gesehen.'], [m(w, I.GESELLIG) * 0.2 + m(w, I.NEUGIER) * 0.2, 'Fremde bringen neue Geschichten mit.', 'Ich bleibe lieber unter Leuten, die ich kenne.'], [(streu(w.id, o.id, 7) - 0.5) * 0.4, 'Einer von denen hat mir einmal den Weg gezeigt. Sogar den richtigen.', 'Einer von denen hat mir einmal {ding} abgeschwatzt.'.replace('{ding}', 'einen kaputten Topf')]];
  },
  krieg: (sim, w, v) => [[-m(w, I.GUETE) * 0.45, 'Wer Frieden will, soll zuerst aufhören.', 'Am Ende weinen auf beiden Seiten dieselben Leute.|Ich habe Kinder schon besser streiten sehen.|Danach müssen wir doch wieder miteinander reden, nur mit weniger Zähnen.'], [m(w, I.MUT) * 0.4, 'Ich laufe vor niemandem weg.', 'Ich bin nicht zum Kämpfen gemacht, schau mich an.'], [m(w, I.EHRGEIZ) * 0.2, 'Große Namen entstehen auf großen Feldern.', 'Ich brauche kein fremdes Land, ich komme mit meinem nicht hinterher.'], [-w.ich[I.KRIEG] / 100 * 0.9, '', 'Ich war dabei. Es gab dort nichts zu gewinnen außer Husten.'], [v.imKrieg ? 0.12 : -0.12, 'Wir haben schließlich nicht angefangen.', 'Das kostet jedes Mal die guten Töpfe, leider.']],
  essen(sim, w, v) {
    const voll = klemme(v.nahrung / (v.pop * 0.9 + 1)); return [[v.hungersnot ? -0.8 : (voll - 0.5) * 0.8, 'Die Speicher sind voll, ich habe heimlich nachgesehen.|Es bleibt sogar etwas übrig, und ich weiß, wo.|Mein Gürtel sagt, es ist genug da.', v.hungersnot ? 'Seit Tagen gibt es nichts. Nicht einmal Ausreden.' : 'Im Speicher wohnt nur noch eine Maus, und sie packt.|Die Portionen werden kleiner und die Teller damit größer.|Gestern habe ich die Kelle gehört. Sie hat am Boden gekratzt.'], [((v.vielfalt ?? 0.5) - 0.5) * 0.6, 'Jeden Tag etwas anderes!', 'Jeden Tag dasselbe. Ich kenne die Rüben inzwischen persönlich.'], [-m(w, I.GENUSS) * 0.25, 'Mir schmeckt alles, ich merke es kaum.', 'Nach dem Essen habe ich meistens noch Hunger.'], [-w.ich[I.NOT] / 100 * 0.4, '', 'Ich habe einmal richtig gehungert. Seitdem zähle ich mit.'], [voll > 0.4 ? 0.14 : 0, `Neulich gab es sogar ${lieblingsessen(w)}.`, '']];
  },
  maschine(sim, w, v) {
    const geist = sim.haupt?.geist; if (!geist && (v.stufe || 0) < 5) return null; if (w.linie === 1) return null; const b = w.bund ?? 0.03;
    return [[geist ? (b - 0.3) * 1.1 : 0, 'Ich habe auf ihren Rat gehört und bin gut damit gefahren.', 'Ich frage lieber Menschen, die irren sich wenigstens mit Gefühl.'], [m(w, I.NEUGIER) * 0.35, 'Ich will wissen, wie sie denken. Sie wollen es auch wissen.', 'Früher ging es auch ohne, und da war mehr Platz im Keller.'], [-m(w, I.TREUE) * 0.2, 'Da weiß man wenigstens, wer es gebaut hat.', 'Man soll nichts bauen, das klüger ist als die Gebrauchsanweisung.'], [m(w, I.FLEISS) * -0.25, 'Sie nehmen mir die Arbeit ab. Mehr verlange ich von niemandem.', 'Was ich selbst tun kann, tue ich selbst. Auch falsch.'], [m(w, I.MUT) * 0.15, 'Angst habe ich jedenfalls keine.', 'Nachts blinken sie. Wozu blinken sie nachts?']];
  },
};
export function meinung(sim, w, thema) {
  const v = sim.volk(w.volk); if (!v || !w.ich) return null; if (w.linie === 1) return maschinenMeinungen(sim, w).find((x) => x.thema === thema) || null;
  if (thema === 'ereignis') {
    const k = w.ich[I.ERL], e = ERLEBNISSE[k]; if (!e) return null; const d = m(w, e[5]) * 0.8 + (streu(w.id, k, 9) - 0.5) * 0.8, l = d >= 0 ? e[6] : e[7], t = l[zahl(w.id, k, 10, l.length)];
    return { thema, titel: gross(e[0]), wert: Math.round(klemme(d, -1, 1) * 100) / 100, text: t, grund: t };
  }
  if (thema === 'fuehrung' && w.char?.rolle === 'fuehrung') return { thema, titel: THEMEN.fuehrung, wert: 0.9, text: 'Ich führe dieses Volk, und zwar hervorragend. Ich habe mich selbst gefragt.', grund: 'Ich habe mich selbst gefragt.' };
  const l = GRUND[thema]?.(sim, w, v); if (!l) return null; let N = '', S = '';
  if (thema === 'staat') S = staat(v).art; else if (thema === 'fuehrung') N = anfuehrer(sim, v).name; else if (thema === 'nachbar') { let o = null; for (const q of sim.voelker) if (q !== v && q.pop && (!o || Math.abs(v.beziehung[q.id] ?? 0) > Math.abs(v.beziehung[o.id] ?? 0))) o = q; N = o.name; }
  return urteil(sim, w, thema, l, N, S);
}
// Was hält ein Mensch von einem anderen? Ähnlichkeit, Vertrautheit und die Chemie, für die niemand etwas kann.
export function meinungUeber(sim, w, o) {
  if (!w.ich || !o?.ich) return null; let d = 0, fr = 0, fd = 0, gl = 0, gw = -1; for (let i = 0; i < 11; i++) { const a = zug(w, i), b = zug(o, i), x = Math.abs(a - b), s = (a - 50) * (b - 50); d += x; if (x > fd) { fd = x; fr = i; } if (s > gw) { gw = s; gl = i; } }
  const N = o.name || tiername(sim, o), W = MENSCH_WORT, freund = w.freund === o.id || w.liebe === o.id || w.char?.liebe === o.id, nah = nahZu(w, o), mutter = w.mutter === o.id, kind = o.mutter === w.id, c = streu(w.id * 3 + o.id, sim.saat | 0, 11) - 0.5;
  return { ...urteil(sim, w, 'mensch', [[(24 - d / 11) / 24 * 0.7, `So ${W[gl][zug(w, gl) >= 50 ? 0 : 1]} wie ich, das findet man selten.`, `Ein bisschen zu ${W[fr][zug(o, fr) >= 50 ? 0 : 1]} für meinen Geschmack.`], [c * 0.7, ['Irgendetwas an dem Gesicht gefällt mir. Vielleicht die Ohren.', 'Wir haben einmal über dieselbe Ziege gelacht.'][w.id % 2], ['Irgendetwas stört mich, vermutlich das Atmen.', 'Da war einmal etwas mit einem geliehenen Topf.'][o.id % 2]], [freund ? 0.5 : 0, 'Wir haben zusammen schon ganze Nächte verredet.', ''], [mutter ? 0.6 : kind ? 0.65 : 0, mutter ? 'Ohne diese Person gäbe es mich nicht, sagt sie täglich.' : 'Von mir großgezogen, man sieht es an der Haltung.', ''], [nah * 0.8, 'Auf das Wort ist Verlass.', 'Wir sind Rivalen, das ist fast so eng wie Freundschaft.']], N), ueber: o.id, titel: N };
}
// Alle Meinungen, die entschiedenste zuerst
export const meinungen = (sim, w, n = 9) => (w.linie === 1 ? maschinenMeinungen(sim, w) : w.volk < 0 ? tierMeinungen(sim, w) : Object.keys(THEMEN).map((t) => meinung(sim, w, t)).filter(Boolean).sort((a, b) => Math.abs(b.wert) - Math.abs(a.wert))).slice(0, n);
// Worüber würden sich diese beiden streiten? Auch Freunde sind selten einer Meinung.
export function streitpunkt(sim, a, b) {
  let best = null; for (const t of Object.keys(THEMEN)) { const x = meinung(sim, a, t), y = x && meinung(sim, b, t); if (!y) continue; const d = Math.abs(x.wert - y.wert); if (!best || d > best.abstand) best = { thema: t, titel: x.titel, abstand: d, a: x, b: y }; }
  return best && best.abstand > 0.35 ? best : null;
}
function maschinenMeinungen(sim, w) {
  const s = sim.saat | 0, l = [['gott', m(w, I.TREUE)], ['menschen', m(w, I.GUETE)], ['krieg', -0.5 + m(w, I.MUT) * 0.6]];
  return l.map(([t, x]) => { const wert = klemme(x, -1, 1), v = MASCHINE_MEINUNG[t][wert > 0.2 ? 2 : wert > -0.2 ? 1 : 0], text = v[zahl(w.id, s, 630 + t.length, v.length)]; return { thema: t, titel: THEMEN[t] || 'Menschen', wert: Math.round(wert * 100) / 100, text, grund: text }; }).sort((a, b) => Math.abs(b.wert) - Math.abs(a.wert));
}
// Tiere haben keine Meinung, aber eine Haltung
const HALTUNG = {
  Himmel: [['Duckt sich, sobald der Himmel grummelt. Aus Erfahrung.', 'Traut dem Himmel nicht. Da kam schon einmal etwas herunter.'], ['Hält den Himmel für die Decke.', 'Hat zum Himmel keine Haltung, nur einen steifen Nacken.'], ['Schaut gern nach oben. Von dort kam schon einmal Futter.', 'Findet den Himmel oben und damit genau richtig.']],
  Nachbarn: [['Findet alle anderen zu nah.', 'Hält die Nachbarn für ein vorübergehendes Problem.'], ['Nimmt die anderen zur Kenntnis.', 'Grüßt die Nachbarn durch Nichtbeißen.'], ['Mag die Herde, vor allem die Mitte davon.', 'Findet Gesellschaft schön warm.']],
  Futter: [['Ist mit dem Futter unzufrieden und frisst es deshalb schnell.', 'Hat Hunger und eine klare Meinung dazu.'], ['Findet das Futter in Ordnung. Es wehrt sich nicht.', 'Ist halb satt, hält das aber für halb hungrig.'], ['Ist satt und deshalb sehr ausgeglichen.', 'Hält diese Stelle für die beste der Welt. Andere sind nicht bekannt.']],
};
const ZELL_HALTUNG = { Licht: [['Findet das Licht aufdringlich.', 'Wartet, dass jemand die Sonne ausmacht.'], ['Nimmt das Licht, wie es kommt. Es kommt von oben.', 'Hat Licht bemerkt und nichts unternommen.'], ['Hält die Sonne für eine gute Idee.', 'Würde die Sonne sofort wieder wählen.']], Wasser: [['Hält das Wasser für zu nass, hat aber keinen Vergleich.', 'Findet das Wasser heute dünn.'], ['Schwimmt darin und denkt sich nichts dabei. Auch sonst nichts.', 'Findet Wasser normal.'], ['Ist vom Wasser begeistert, es ist überall.', 'Lobt die Temperatur.']] };
function tierMeinungen(sim, w) {
  const q = w.ich, s = sim.saat | 0, voll = klemme(w.e / (0.9 + w.gene[0] * 1.6 + w.gene[5] * 0.6)), zelle = gruppe(w) === 'zelle' || gruppe(w) === 'kolonie';
  const l = zelle ? [['Licht', m(w, I.NEUGIER)], ['Wasser', (streu(w.id, s, 13) - 0.5) * 2]] : [['Himmel', (q[I.GOTT] - 50) / 50 + m(w, I.MUT) * 0.2], ['Nachbarn', m(w, I.GESELLIG) * 0.8 - m(w, I.REIZBAR) * 0.4], ['Futter', voll * 2 - 1 - m(w, I.GENUSS) * 0.2]], T = zelle ? ZELL_HALTUNG : HALTUNG;
  return l.map(([t, x]) => { const wert = klemme(x, -1, 1), v = T[t][wert > 0.25 ? 2 : wert > -0.25 ? 1 : 0], text = v[zahl(w.id, s, 620 + t.length, v.length)]; return { thema: t.toLowerCase(), titel: t, wert: Math.round(wert * 100) / 100, text, grund: text }; }).sort((a, b) => Math.abs(b.wert) - Math.abs(a.wert));
}

// ---------- Alles auf einmal, für Steckbrief und Sprach-KI ----------
export function portrait(sim, w) {
  const g = gruppe(w), s = sim.saat | 0, st = stufeVon(sim, w), mensch = g === 'mensch', masch = g === 'maschine', L = mensch && interessen(w);
  return { name: rufname(sim, w), gruppe: g, text: beschreibung(sim, w), wesen: eigenschaften(w, 4), zuege: reihe(g).map((i) => [g === 'mensch' || masch ? ZUG_NAME[i] : gross(worte(g)[i][0]), Math.round(zug(w, i))]),
    staerken: masch ? ['ermüdet nie'] : [mensch ? staerke1(w)[0] : g === 'zelle' || g === 'kolonie' ? ['teilbar', 'anspruchslos', 'wasserdicht', 'beweglich'][w.ich[I.STARK] % 4] : tierStark(w)[0]], schwaechen: masch ? ['Sonnenstürme'] : [mensch ? schwaeche1(w)[0] : g === 'zelle' || g === 'kolonie' ? ['klein', 'gehirnlos', 'essbar', 'durchsichtig'][w.ich[I.SCHWACH] % 4] : tierSchwach(w)[0]],
    interessen: mensch ? L.map((p) => p[0]) : masch ? ['Menschen', 'Muster', 'Strom'] : spielarten(w), platz: mensch || masch ? '' : lieblingsplatz(w), speise: masch ? 'Gleichstrom' : lieblingsessen(w), angst: mensch ? angstVor(w, s, st) : '', abneigung: mensch ? magNicht(w, s, st) : '', eigenheit: mensch ? satz(EIGENHEITEN, w, s, st, 560, w.ich[I.EIGEN]) : '' };
}
// Für die Sprach-KI: So bleibt auch im Gespräch jeder Mensch er selbst
export function persoenlichLage(sim, w) {
  if (w.volk < 0 || !w.ich) return ''; const p = portrait(sim, w), M = meinungen(sim, w, 3);
  return [`Dein Charakter: ${p.wesen.join(', ')}. ${p.text}`, `Du kannst besonders gut: ${p.staerken[0]}. Deine Schwäche: ${p.schwaechen[0]}. Deine Interessen: ${p.interessen.join(', ')}. Lieblingsessen: ${p.speise}.${p.angst ? ` Du fürchtest dich vor ${p.angst}.` : ''}`, M.length ? `Deine Meinungen: ${M.map((x) => `${x.titel}: ${x.text}`).join(' ')}` : ''].filter(Boolean).join('\n');
}
