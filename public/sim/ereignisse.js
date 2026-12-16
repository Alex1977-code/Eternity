// Was Gott geschehen lassen kann.
import { nachEinschlag } from './siedlung.js';
import { klemme, weich } from './zufall.js';
import { gross, stueck, verluste, waehle } from './grammatik.js';
import { VULKAN, NN, NZ, HALB } from './welt.js';
import { WEITERE, WEITERE_RADIUS, WEITERE_TEXT, beginne, walte } from './gewalten.js';
import { PHAENOMENE, richteEin, vorTakt, nachTakt } from './phaenomene.js';
import { WILLE_TATEN, WILLE_MEHR } from './willetexte.js';
import { wirkeWille, richteMehr, vorWille, willeTakt, kindersegen } from './wille.js';

export const EREIGNISSE = {
  // Segen
  regen: { name: 'Regen', art: 'segen', dauer: 320, hilfe: 'Alles wächst schneller. Beendet eine Dürre.' },
  manna: { name: 'Manna', art: 'segen', ziel: true, dauer: 60, hilfe: 'Nahrung fällt auf eine Stelle deiner Wahl.' },
  heilung: { name: 'Heilung', art: 'segen', dauer: 50, hilfe: 'Alle Kranken genesen, alle Wesen schöpfen Kraft.' },
  funke: { name: 'Göttlicher Funke', art: 'segen', ziel: true, dauer: 60, hilfe: 'Wer im Lichtkegel steht, wird erleuchtet. Völker machen einen Wissenssprung.' },
  fruchtbarkeit: { name: 'Fruchtbarkeit', art: 'segen', dauer: 400, hilfe: 'Mehr Nachwuchs für alles, was lebt.' },
  wandel: { name: 'Wandel', art: 'segen', dauer: 450, hilfe: 'Strahlung aus dem All: größere Mutationen. Schnellerer Fortschritt, aber auch mehr Fehlschläge.' },
  leben: { name: 'Leben säen', art: 'segen', ziel: true, dauer: 40, hilfe: 'Setzt 24 neue Einzeller ins Wasser.' },
  // Zorn
  blitz: { name: 'Blitz', art: 'zorn', ziel: true, dauer: 14, hilfe: 'Trifft genau dort, wo du hinzeigst.' },
  duerre: { name: 'Dürre', art: 'zorn', dauer: 420, hilfe: 'Kaum noch Wachstum. Vorräte schwinden.' },
  flut: { name: 'Überschwemmung', art: 'zorn', dauer: 300, hilfe: 'Das Meer steigt langsam und verschlingt die Küste.' },
  tsunami: { name: 'Tsunami', art: 'zorn', ziel: true, dauer: 130, hilfe: 'Eine Riesenwelle rollt von der Seite an, auf die du zeigst.' },
  erdrutsch: { name: 'Erdrutsch', art: 'zorn', ziel: true, dauer: 46, hilfe: 'Der steilste Hang in der Nähe bricht ab. Das Gelände bleibt verändert.' },
  beben: { name: 'Erdbeben', art: 'zorn', dauer: 70, hilfe: 'Gebäude stürzen ein.' },
  vulkan: { name: 'Vulkanausbruch', art: 'zorn', dauer: 320, hilfe: 'Lava und Asche am Berg. Danach ist der Boden fruchtbarer.' },
  meteor: { name: 'Meteorit', art: 'zorn', ziel: true, dauer: 240, hilfe: 'Ein Berg aus dem All: Krater, Druckwelle, Feuersturm, Flutwelle und lange Dunkelheit. Kann ganze Völker auslöschen.' },
  seuche: { name: 'Seuche', art: 'zorn', ziel: true, dauer: 60, hilfe: 'Steckt alle in der Nähe an und breitet sich aus.' },
  klimawandel: { name: 'Klimawandel', art: 'zorn', dauer: 900, hilfe: 'Die Erde erwärmt sich: Pole schmelzen, das Meer steigt, Dürren und Stürme häufen sich. Klingt nur sehr langsam ab.' },
  eiszeit: { name: 'Eiszeit', art: 'zorn', dauer: 700, hilfe: 'Kälte, Schnee und Eis bis weit in den Süden. Kühlt auch ein überhitztes Klima.' },
};
Object.assign(EREIGNISSE, WEITERE, WILLE_TATEN);
export const TSUNAMI_HOEHE = 7;
const RADIUS = { tsunami: 0, erdrutsch: 4.4, manna: 11, funke: 9, blitz: 3.4, meteor: 15, seuche: 10, leben: 8, vulkan: 17, ...WEITERE_RADIUS };
const TEXT = {
  ...WEITERE_TEXT,
  regen: 'Regen fällt auf die Insel.', manna: 'Nahrung fällt vom Himmel.', heilung: 'Ein warmes Licht heilt alles Lebendige.',
  funke: 'Ein Lichtstrahl berührt die Erde.', fruchtbarkeit: 'Alles Lebendige will sich vermehren.', wandel: 'Strahlung aus dem All verändert das Erbgut.',
  leben: 'Neues Leben treibt im Wasser.', blitz: ['Ein Blitz fährt herab.', 'Ein Blitz zuckt vom Himmel.', 'Ein greller Blitz zerreißt die Wolken.', 'Ein Blitz schlägt ein, und der Donner kommt hinterher.', 'Der Himmel schleudert einen Blitz.', 'Ein Blitz fährt in die Erde. Es riecht nach Funken.', 'Ein gleißender Blitz, dann Stille.', 'Ein Blitz teilt die Nacht, auch am Tag.', 'Ein Blitz kracht herab, und alle ziehen den Kopf ein.', 'Es blitzt, und gleich darauf knallt es.', 'Ein Blitz fährt herab und lässt die Luft knistern.', 'Wolkenlos oder nicht: Ein Blitz schlägt ein.'], duerre: 'Der Regen bleibt aus.', flut: 'Das Wasser steigt und steigt.', tsunami: 'Das Meer zieht sich zurück. Dann kommt die Welle.', erdrutsch: 'Ein Hang gerät ins Rutschen.', klimawandel: 'Die Erde erwärmt sich. Die Pole beginnen zu schmelzen.',
  beben: 'Die Erde bebt.', vulkan: 'Der Berg bricht aus.', meteor: 'Ein zweiter Mond steht am Himmel. Er wird schnell größer.', seuche: 'Eine Seuche geht um.', eiszeit: 'Die Kälte kommt.',
};

function schlage(sim, x, z, r, chance, grund) {
  let n = 0;
  for (const w of sim.wesen) {
    if (w.tot) continue;
    const d = Math.hypot(w.x - x, w.z - z);
    if (d < r && sim.z.chance(chance * (1 - (0.6 * d) / r))) { sim.stirb(w, grund); n++; }
  }
  return n;
}

function zerstoere(sim, x, z, r, chance) {
  let n = 0;
  for (const v of sim.voelker) {
    v.haeuser = v.haeuser.filter((b) => {
      const d = Math.hypot(b.x - x, b.z - z);
      if (b.typ === 'feuer' || d > r || !sim.z.chance(chance * (1 - (0.5 * d) / r))) return true;
      sim.signal('einsturz', b.x, b.z);
      n++;
      return false;
    });
  }
  if (n) sim.gebaeudeVersion++;
  return n;
}

function gefuehl(sim, glaube, stimmung) {
  for (const v of sim.voelker) {
    v.glaube = klemme(v.glaube + glaube * (1 - v.glaube));
    v.stimmung = klemme(v.stimmung + stimmung);
  }
}

// natur: kommt von selbst und zählt nicht als Gottes Tat
export function loeseAus(sim, typ, x, z, natur = false, ziel = null) {
  const E = EREIGNISSE[typ];
  if (!E) return null;
  if (WILLE_TATEN[typ]) return wirkeWille(sim, typ, x, z, ziel);
  if (!E.ziel) { x = 0; z = 0; }
  if (typ === 'vulkan') { x = VULKAN.x; z = VULKAN.z; }
  const alt = sim.effekte.find((e) => e.typ === typ && !E.ziel);
  // Was von selbst kam (Natur, Klima), macht Gott zu seiner Tat: Es wirkt ab jetzt voll, zählt, hält länger an und alle reagieren
  const meins = alt && !natur && (alt.natur || alt.wetter);
  if (alt && !meins) {
    if (!natur && alt.rest < E.dauer * 0.55) sim.schreibe(`Auf deinen Wunsch noch länger: ${E.name}.`, E.art);
    alt.rest = Math.max(alt.rest, Math.round(E.dauer * 0.75)); return alt;
  }
  if (meins) { delete alt.natur; delete alt.wetter; if (typ !== 'sandsturm' && alt.rest < alt.dauer * 0.86) alt.rest = Math.round(alt.dauer * 0.86); }      // ohne neues Anschwellen; die Staubwand behält ihren Ort
  const e = meins ? alt : { typ, x, z, rest: E.dauer, dauer: E.dauer, r: RADIUS[typ] || 0 };
  if (typ === 'erdrutsch') {
    e.bahn = sim.welt.hangBahn(x, z);
    if (!e.bahn) { sim.schreibe('Hier ist es zu flach für einen Erdrutsch. Zeig auf einen Hang.', ''); return null; }
    [e.x, e.z] = e.bahn[0];
  }
  if (typ === 'tsunami') {
    // die Welle kommt von der Seite, auf die gezeigt wurde, und läuft zur Gegenseite
    const l = Math.hypot(x, z) || 1;
    e.dx = -x / l || 0; e.dz = -z / l || (x ? 0 : -1);
  }
  if (natur) e.natur = true;
  if (!meins && PHAENOMENE[typ] && !richteEin(sim, e)) return null;
  if (!meins && WILLE_MEHR[typ] && !richteMehr(sim, e)) return null;
  if (typ === 'regen') sim.effekte = sim.effekte.filter((o) => o.typ !== 'duerre' && o.typ !== 'waldbrand');
  if (typ === 'duerre') sim.effekte = sim.effekte.filter((o) => o.typ !== 'regen');
  // Das Meer kann sich nur an einer Stelle drehen oder teilen: Das ältere Schauspiel geht zu Ende, das neue beginnt
  if (typ === 'mahlstrom' || typ === 'meerteilen') for (const o of sim.effekte) if (o.typ === typ) o.rest = Math.min(o.rest, 2);
  if (!meins) sim.effekte.push(e);
  if (!natur) { sim.gottNah = 1; sim.zaehler[E.art]++; }
  sim.signal(typ, e.x, e.z, { r: e.r, dauer: e.dauer, bahn: e.bahn, dx: e.dx, dz: e.dz });
  let text = Array.isArray(TEXT[typ]) ? waehle(TEXT[typ], sim.saat, sim.takt, typ) : TEXT[typ];
  if (natur) { /* niemand ist es gewesen */ }
  else if (E.art === 'segen') gefuehl(sim, 0.07, 0.05);
  else gefuehl(sim, 0.06, -0.1);

  if (typ === 'manna') {
    // Gemeint ist, wer in der Nähe wohnt, sonst das nächste Volk. Wer hungert, isst sofort
    const fern = (v) => Math.min(...(v.orte?.length ? v.orte : [v]).map((o) => Math.hypot(o.x - x, o.z - z))); let l = sim.voelker.filter((v) => fern(v) < 26); if (!l.length) l = sim.voelker.filter((v) => fern(v) < 60).sort((a, b) => fern(a) - fern(b)).slice(0, 1);
    e.fuer = l.map((v) => v.id); for (const v of l) { v.nahrung += 4 + v.pop * 0.35; v.leerSeit = 0; }
    for (const w of sim.wesen) if (w.volk >= 0 ? e.fuer.includes(w.volk) : Math.hypot(w.x - x, w.z - z) < e.r) w.e = Math.max(w.e, 0.72);
  }
  if (typ === 'heilung') for (const w of sim.wesen) { w.krank = 0; w.e = Math.max(w.e, 0.75); w.segen = Math.max(w.segen, 120); }
  if (typ === 'leben') { for (let i = 0; i < 24; i++) sim.saeZelle(x, z); sim.ursuppeBis = sim.takt + 2500; }
  if (typ === 'seuche') for (const w of sim.wesen) if (Math.hypot(w.x - x, w.z - z) < e.r && sim.z.chance(0.7)) w.krank = 260;
  if (typ === 'funke') {
    for (const w of sim.wesen) {
      if (Math.hypot(w.x - x, w.z - z) >= e.r) continue;
      w.segen = 500;
      if (w.volk < 0) { w.gene[3] = klemme(w.gene[3] + 0.07); w.gene[0] = klemme(w.gene[0] + 0.05); w.e += 0.4; }
    }
    let v = null, d0 = 30;
    for (const o of sim.voelker) for (const q of o.orte || [o]) { const d = Math.hypot(q.x - x, q.z - z); if (d < d0) { d0 = d; v = o; } }
    if (v) { v.wissen += 14 + v.wissen * 0.05; v.glaube = klemme(v.glaube + 0.12); text = `Ein Lichtstrahl erleuchtet die ${v.name}.`; }
  }
  if (typ === 'blitz') {
    const n = schlage(sim, x, z, e.r, 1, 'blitz'), b = zerstoere(sim, x, z, e.r, 0.8);
    if (n || b) text = waehle(['Ein Blitz fährt herab und trifft {X}.', 'Ein Blitz schlägt ein und trifft {X}.', 'Der Blitz erwischt {X}.', 'Ein Blitz zuckt vom Himmel und trifft {X}.', 'Mit einem Knall trifft der Blitz {X}.', 'Der Blitz sucht sich {X} aus.', 'Ein Blitz kracht herab. Er trifft {X}.', 'Der Himmel schlägt zu und trifft {X}.', 'Ein greller Blitz, ein Donnerschlag, und er hat {X} getroffen.', 'Ein Blitz teilt die Luft und erwischt {X}.', 'Ein Blitz fährt herab und streift {X}.', 'Der Blitz kommt aus heiterem Himmel und trifft {X}.'], sim.saat, sim.takt, 'bt').replace('{X}', [n && stueck(n, 'Wesen', 'Wesen', 's'), b && stueck(b, 'Gebäude', 'Gebäude', 's')].filter(Boolean).join(' und '));
  }
  if (typ === 'beben') {
    const n = zerstoere(sim, 0, 0, 200, 0.3);
    for (const v of sim.voelker) if (v.haeuser.length > 3) for (const o of v.orte || [v]) schlage(sim, o.x, o.z, 14, 0.1, 'beben');
    if (n) text = `Die Erde bebt. ${gross(stueck(n, 'Gebäude', 'Gebäude', 's'))} ${n === 1 ? 'stürzt' : 'stürzen'} ein.`;
  }
  if (WEITERE[typ]) text = beginne(sim, e, { schlage, zerstoere }) || text;
  if (typ === 'finsternis' && (sim.uhr < 6 || sim.uhr > 19)) text = 'Mitten in der Nacht geht die Sonne noch einmal auf, nur um sich zu verfinstern.';
  if (sim.ort !== null && text) text = text.replace(/\bdie Insel\b/g, 'das Land');
  sim.schreibe(text, natur ? 'natur' : E.art);
  return e;
}

// ---------- Gott beendet, was läuft: „Genug Regen!“ ----------
const ENDET = { regen: ['regen', 'gewitter'], hurrikan: ['hurrikan', 'tornado', 'gewitter'], gewitter: ['gewitter', 'hurrikan'], blitz: ['gewitter'], tornado: ['tornado', 'hurrikan'], hitzewelle: ['hitzewelle', 'duerre'], flut: ['flut'], meteor: ['meteor', 'impaktwinter'], finsternis: ['finsternis', 'impaktwinter'] };
const ENDET_TEXT = { regen: 'Der Regen hört auf. Auf dein Wort.', gewitter: 'Ein letztes Grollen, dann zieht das Gewitter ab.', duerre: 'Die Dürre ist zu Ende. Es riecht nach Regen.', flut: 'Das Wasser steigt nicht mehr. Es zieht sich zurück.', tsunami: 'Die Welle bricht in sich zusammen, lange bevor sie jemanden erreicht.', meteor: 'Der Brocken zerspringt am Himmel. Was herunterkommt, ist nur noch Glitzern.', vulkan: 'Der Berg schluckt seine Lava wieder hinunter.', beben: 'Die Erde hält still.', seuche: 'Die Seuche verliert ihre Kraft.', eiszeit: 'Es taut. Überall tropft es.', schnee: 'Es hört auf zu schneien, und der Schnee schmilzt.', nebel: 'Der Nebel hebt sich.', waldbrand: 'Das Feuer fällt in sich zusammen.', klimawandel: 'Die Erde kühlt sich langsam ab.', impaktwinter: 'Der Staub sinkt. Man sieht die Sonne wieder.', finsternis: 'Der Mond gibt die Sonne frei.', sandsturm: 'Der Wind lässt los, der Staub sinkt zu Boden.', froschplage: 'Die Frösche hören auf dich und hüpfen davon.', heuschrecken: 'Der Schwarm dreht ab und verschwindet über dem Meer.' };
export function beende(sim, typ) {
  const was = ENDET[typ] || [typ], l = sim.effekte.filter((e) => was.includes(e.typ) && !e.beendet), p = sim.phaen; let n = 0;
  for (const e of l) {
    if (e.typ === 'meteor' && e.dauer - e.rest >= ANFLUG || e.typ === 'erdrutsch' || e.typ === 'lawine' || e.typ === 'erdfall') continue;      // zu spät
    n++; e.beendet = true; const t = 1 - e.rest / e.dauer;
    if (e.typ === 'meteor' || e.typ === 'tsunami') { e.rest = 0; sim.signal('verglueht', e.x, e.z, { was: e.typ }); } else if (e.typ === 'flut') { if (t < 0.5) e.rest = Math.max(2, Math.round(t * e.dauer)); } else if (e.typ === 'waldbrand') { if (e.feuer) for (const f of e.feuer) f[2] = Math.max(f[2], 66 + (f[0] * 7 & 7)); e.rest = Math.min(e.rest, 24); } else if (e.typ === 'klimawandel') e.rest = 160; else e.rest = Math.min(e.rest, Math.max(6, Math.round(e.dauer * 0.13)));
    if (n === 1) sim.schreibe(ENDET_TEXT[e.typ] || `Auf dein Wort geht es zu Ende: ${EREIGNISSE[e.typ]?.name || 'die Dunkelheit'}.`, 'segen');
  }
  if ((typ === 'schnee' || typ === 'eiszeit') && p?.decke > 0.04) { p.tau = sim.takt + 260; if (!n) sim.schreibe('Der Schnee schmilzt, als hätte er einen Termin.', 'segen'); n++; }
  if (typ === 'komet' && p?.komet > sim.takt + 300) { p.komet = sim.takt + 300; n++; }
  if (n) { sim.effekte = sim.effekte.filter((e) => e.rest > 0); sim.gottNah = 1; } return n > 0;
}

// Wo die Wellenfront gerade steht (entlang ihrer Laufrichtung, 0 = Inselmitte) und wie hoch sie ist
export function wellenfront(t) {
  const s = -105 + t * 190;
  return { s, hoehe: TSUNAMI_HOEHE * weich(0, 0.2, t) * weich(1, 0.72, t) };
}
function welle(sim, e, t) {
  const { s, hoehe } = wellenfront(t), welt = sim.welt;
  let tote = 0;
  for (const w of sim.wesen) {
    if (w.tot) continue;
    const d = w.x * e.dx + w.z * e.dz - s;
    if (d < -3 || d > 1) continue;
    const h = welt.h(w.x, w.z);
    if (h > hoehe) continue;
    if (h < 0 && w.volk < 0) { w.x += e.dx * 0.5; w.z += e.dz * 0.5; if (welt.h(w.x, w.z) < -8.5 || !welt.drin(w.x, w.z)) { w.x -= e.dx * 0.5; w.z -= e.dz * 0.5; } continue; }
    if (sim.z.chance(0.3)) { sim.stirb(w, 'tsunami'); tote++; }
  }
  let haeuser = 0;
  for (const v of sim.voelker) v.haeuser = v.haeuser.filter((b) => {
    const d = b.x * e.dx + b.z * e.dz - s;
    if (b.typ === 'feuer' || d < -3 || d > 1 || welt.h(b.x, b.z) > hoehe || !sim.z.chance(0.32 - (b.stufe || 0) * 0.03)) return true;
    sim.signal('einsturz', b.x, b.z); haeuser++; return false;
  });
  if (haeuser) sim.gebaeudeVersion++;
  e.tote = (e.tote || 0) + tote; e.haeuser = (e.haeuser || 0) + haeuser;
  if (e.rest === 1) sim.schreibe(e.tote || e.haeuser ? `Das Wasser läuft ab. ${gross(verluste(e.tote, e.haeuser).text)} ${verluste(e.tote, e.haeuser).mz ? 'sind' : 'ist'} fort.` : 'Das Wasser läuft ab. Es hat niemanden getroffen.', 'zorn');
}
// ---------- Meteorit ----------
export const ANFLUG = 60, WELLE_DAUER = 40;     // Takte bis zum Einschlag, Laufzeit der Druckwelle
export const druckfront = (seit) => 24 + (seit / WELLE_DAUER) * 72;
function versenge(sim, x, z, r, rest) {
  const n = sim.welt.nahrung;
  for (let j = 0; j < NN; j++) for (let i = 0; i < NN; i++) {
    const d = Math.hypot((i + 0.5) * NZ - HALB - x, (j + 0.5) * NZ - HALB - z) / r;
    if (d < 1) n[j * NN + i] *= rest + (1 - rest) * d * d;
  }
}
// Staub in der Luft gibt es nur einmal: Ein zweiter Einschlag verlängert die Dunkelheit, statt sie zu verdoppeln
export function impaktwinter(sim) { const e = sim.effekte.find((o) => o.typ === 'impaktwinter'); if (!e) sim.effekte.push({ typ: 'impaktwinter', x: 0, z: 0, r: 0, rest: 800, dauer: 800 }); else if (e.rest < e.dauer * 0.88) e.rest = Math.round(e.dauer * 0.88); }
function impakt(sim, e) {
  const welt = sim.welt, seit = e.dauer - e.rest - ANFLUG;
  if (seit < 0) return;
  if (seit === 0) {
    const h = welt.h(e.x, e.z);
    e.tote = schlage(sim, e.x, e.z, e.r * 1.75, 3, 'meteor'); e.haeuser = zerstoere(sim, e.x, e.z, e.r * 1.9, 3);
    welt.kraterSchlagen(e.x, e.z, e.r * 0.8);
    versenge(sim, e.x, e.z, 46, 0);
    sim.signal('einschlag', e.x, e.z, { r: e.r, wasser: h < 0 });
    impaktwinter(sim);
    if (h < 1.5) sim.unwetter('tsunami', e.x, e.z);
    nachEinschlag(sim, e.x, e.z, e.r * 1.1);      // Orte, deren Mitte im Krater liegt, müssen sich einen neuen Platz suchen
  } else if (seit <= WELLE_DAUER) {
    const s = druckfront(seit), s0 = druckfront(seit - 1), kraft = klemme(1.35 - s / 78);
    for (const w of sim.wesen) {
      const d = Math.hypot(w.x - e.x, w.z - e.z);
      if (w.tot || d < s0 || d >= s) continue;
      const nass = welt.h(w.x, w.z) < -0.5;
      if (sim.z.chance(kraft * (nass ? 0.4 : 0.92))) { sim.stirb(w, 'druckwelle'); e.tote++; } else if (w.angst !== undefined) w.angst = 1;
    }
    for (const v of sim.voelker) v.haeuser = v.haeuser.filter((b) => {
      const d = Math.hypot(b.x - e.x, b.z - e.z);
      if (b.typ === 'feuer' || d < s0 || d >= s || !sim.z.chance(kraft * 1.2)) return true;
      sim.signal('einsturz', b.x, b.z); e.haeuser++; sim.gebaeudeVersion++; return false;
    });
  } else if (e.rest > 20 && sim.takt % 10 === 0) {
    e.tote += schlage(sim, e.x, e.z, 48, 0.05, 'feuersturm');
    versenge(sim, e.x, e.z, 42, 0.8);
  }
  if (seit === WELLE_DAUER + 2) sim.schreibe(Math.hypot(e.x, e.z) > 120 ? 'Der Einschlag liegt weit draußen im Meer. Staub verdunkelt die Sonne.' : `Der Einschlag und seine Druckwelle fordern ${stueck(e.tote, 'Leben', 'Leben', 's')}${e.haeuser ? ` und ${stueck(e.haeuser, 'Gebäude', 'Gebäude', 's')}` : ''}. Staub verdunkelt die Sonne.`, 'zorn');
}
function rutsch(sim, e, t) {
  const i = Math.min(e.bahn.length - 1, Math.floor(t * 1.3 * e.bahn.length)), [x, z] = e.bahn[i];
  if (t < 0.8) { e.tote = (e.tote || 0) + schlage(sim, x, z, e.r, 0.5, 'erdrutsch'); e.haeuser = (e.haeuser || 0) + zerstoere(sim, x, z, e.r, 0.6); }
  if (e.rest === 12) {
    const k = { x: e.x, z: e.z, r: e.r, bahn: e.bahn };
    sim.welt.narbe(k); sim.welt.version = (sim.welt.version || 0) + 1; sim.welt.grenzenNeu(sim.welt.gruen);
    sim.schreibe(e.tote || e.haeuser ? `Der Erdrutsch begräbt ${verluste(e.tote, e.haeuser).text}.` : 'Der Hang ist abgerutscht. Niemand kam zu Schaden.', 'zorn');
  }
}

// Läuft in jedem Takt und setzt die Weltfaktoren
export function wirke(sim) {
  const welt = sim.welt, r = sim.z; let staub = null;
  sim.wuchs = 1; sim.kaelte = 1; sim.mutation = 1; sim.fruchtbar = false; sim.eis = 0; sim.trocken = 0; sim.nass = 0; sim.dunkel = 0; sim.schutz = false; sim.finster = 0; sim.sturm = 0; sim.hagel = 0;
  vorTakt(sim); vorWille(sim);
  // Klima: Erwärmung bleibt lange im System und wirkt, auch wenn das Ereignis vorbei ist
  const w = sim.erwaermung;
  sim.erwaermung = klemme(w - 0.00004);
  welt.meer = w * 1.7;
  sim.wuchs *= 1 - 0.35 * w;
  if (w > 0.25 && sim.takt % 150 === 0 && r.chance(w * 0.5)) {
    if (r.chance(0.2) && !sim.effekte.some((e) => e.typ === 'duerre' || e.typ === 'regen')) sim.unwetter('duerre', 0, 0);
    else { const a = r.bereich(0, 6.283), d = r.bereich(0, 50); sim.unwetter('blitz', Math.cos(a) * d, Math.sin(a) * d); }
  }
  for (const e of sim.effekte) {
    if (e.typ === 'impaktwinter') { if (staub) { staub.rest = Math.max(staub.rest, e.rest); e.rest = 0; continue; } staub = e; }      // alte Stände und Einschläge in der Ferne
    const t = 1 - e.rest / e.dauer, rampe = weich(0, 0.12, t) * weich(1, 0.85, t);
    if (e.typ === 'regen') { sim.wuchs *= 1 + 1.2 * rampe; sim.nass = rampe; }
    else if (e.typ === 'duerre') { sim.wuchs *= 1 - 0.82 * rampe; sim.trocken = rampe; }
    else if (e.typ === 'eiszeit') { sim.wuchs *= 1 - 0.5 * rampe; sim.kaelte *= 1 + 0.3 * rampe; sim.eis = rampe; sim.erwaermung = klemme(sim.erwaermung - 0.0016 * rampe); }
    else if (e.typ === 'klimawandel') sim.erwaermung = klemme(sim.erwaermung + (e.beendet ? -0.0022 : 0.6 / e.dauer));
    else if (e.typ === 'tsunami') welle(sim, e, t);
    else if (e.typ === 'erdrutsch') rutsch(sim, e, t);
    else if (e.typ === 'fruchtbarkeit') { sim.fruchtbar = true; if (sim.takt % 25 === 0) kindersegen(sim); }
    else if (e.typ === 'wandel') sim.mutation = 2.3;
    else if (e.typ === 'flut') {
      welt.meer += 3.6 * Math.pow(Math.max(0, Math.sin(Math.PI * t)), 0.8);
    } else if (e.typ === 'manna') {
      if (e.rest % 4 === 0) {
        for (let i = 0; i < 14; i++) {
          const a = r.bereich(0, 6.283), d = e.r * Math.sqrt(r.zahl()), c = welt.zelle(e.x + Math.cos(a) * d, e.z + Math.sin(a) * d);
          welt.nahrung[c] = Math.min(3, welt.nahrung[c] + 0.45);
        }
        for (const v of sim.voelker) if (e.fuer ? e.fuer.includes(v.id) : (v.orte || [v]).some((o) => Math.hypot(o.x - e.x, o.z - e.z) < 18)) v.nahrung += 0.4 + v.pop * 0.045;
      }
    } else if (e.typ === 'vulkan') {
      if (sim.takt % 12 === 0) {
        schlage(sim, e.x, e.z, e.r * Math.min(1, t * 3) + 0.1, 0.13, 'lava');
        zerstoere(sim, e.x, e.z, e.r, 0.14);
        for (const v of sim.voelker) v.stimmung = klemme(v.stimmung - 0.003);
      }
      if (e.rest === 1) { sim.dueng = 900; sim.schreibe('Der Berg kommt zur Ruhe. Seine Asche düngt die Insel.', 'segen'); }
    } else if (e.typ === 'meteor') impakt(sim, e);
    else if (e.typ === 'impaktwinter') { sim.dunkel = rampe; sim.wuchs *= 1 - 0.65 * rampe; sim.kaelte *= 1 + 0.2 * rampe; }
    else if (WEITERE[e.typ]) walte(sim, e, t, rampe, { schlage, zerstoere });
    e.rest--;
  }
  if (welt.meer > 0.3 && sim.takt % 20 === 0) for (const v of sim.voelker) {
    const n = v.haeuser.length;
    v.haeuser = v.haeuser.filter((b) => b.typ === 'feuer' || b.typ === 'hafen' || welt.h(b.x, b.z) > welt.meer - 0.8 || !r.chance(0.3 - (v.stufe || 0) * 0.03));
    if (v.haeuser.length < n) sim.gebaeudeVersion++;
  }
  if (sim.dueng > 0) { sim.dueng--; sim.wuchs *= 1.35; }
  if (sim.effekte.some((e) => e.rest <= 0)) sim.effekte = sim.effekte.filter((e) => e.rest > 0);
  nachTakt(sim, loeseAus);
  willeTakt(sim, loeseAus);
}
