// Wie Menschen und Tiere unmittelbar auf Gottes Taten und Worte reagieren.
// Dieselbe Tat löst bei jedem etwas anderes aus: Glaube, Angst, Nähe und das Bild, das ein Volk von Gott hat, entscheiden.
import { klemme } from './zufall.js';
import { AUSRUF } from './humor.js';
import { PHAENOMEN_RUF, PHAENOMEN_AUSRUF, PHAENOMEN_WEIT, HIMMELSBLICK } from './phaenomene.js';
import { WILLE_WEIT } from './willetexte.js';
import { WILLE_RUF, WILLE_AUSRUF } from './willesprueche.js';

// Ausrufe: Urzeit, Dorf bis Mittelalter, ab der Industrie
const RUF = {
  blitz: ['Himmel schlägt!', 'Er zürnt uns!', 'Das war kein Zufall!'], meteor: ['Zwei Sonnen! Zwei Sonnen!', 'Seht! Der Himmel stürzt ein!', 'Das Ding hält genau auf uns zu!'], vulkan: ['Berg böse!', 'Der Berg speit Feuer!', 'Der Vulkan! Alle raus hier!'],
  flut: ['Wasser kommt!', 'Das Meer holt uns!', 'Das Wasser steigt! Nach oben!'], tsunami: ['Großes Wasser!', 'Eine Welle! Lauft!', 'Tsunami! Auf den Berg!'], beben: ['Boden lebt!', 'Die Erde bebt!', 'Ein Beben! Raus aus den Häusern!'],
  erdrutsch: ['Berg fällt!', 'Der Hang kommt herunter!', 'Erdrutsch!'], seuche: ['Luft schlecht.', 'Eine Strafe! Haltet euch fern!', 'Bleibt zu Hause!'], duerre: ['Sonne zu viel.', 'Warum nimmst du uns den Regen?', 'So trocken war es noch nie.'],
  eiszeit: ['Kalt. So kalt.', 'Warum nimmst du uns die Wärme?', 'Die Temperatur fällt. Schnell.'], klimawandel: ['Heiß. Viel heiß.', 'Die Sonne brennt heißer als früher.', 'Das waren wir selbst. Oder du?'],
  regen: ['Wasser! Wasser!', 'Regen! Er hat uns gehört!', 'Endlich Regen!'], manna: ['Essen fällt! Essen!', 'Nahrung vom Himmel! Danke!', 'Das fällt einfach so vom Himmel!'], heilung: ['Nicht mehr weh!', 'Ich bin geheilt! Ein Wunder!', 'Die Werte sind normal. Alle.'],
  funke: ['Kopf hell!', 'Ich verstehe es! Ich verstehe alles!', 'Natürlich! So geht das!'], fruchtbarkeit: ['Viele Kleine! Gut!', 'Er segnet unsere Kinder!', 'Das gibt ein Kinderjahr.'], wandel: ['Himmel tanzt!', 'Seht die Farben am Himmel!', 'So ein Polarlicht gab es noch nie!'], leben: ['Was schwimmt da?', 'Neues Leben im Wasser!', 'Das ist keine bekannte Art.'],
  stimme: ['Wer ruft?', 'Hört! Die Stimme!', 'Habt ihr das auch gehört?'], trost: ['Stimme warm!', 'Er liebt uns!', 'Das tut gut.'], drohung: ['Nicht böse sein!', 'Verschone uns!', 'Er droht uns!'], kommt: ['Dahin! Zur Stimme!', 'Er ruft uns! Kommt alle!', 'Er will uns sehen. Los!'], licht: ['Hell!', 'Es wird Licht!', 'Wie schön.'], erhoert: ['Himmel hört!', 'Er hat uns erhört!', 'Er hat wirklich geantwortet!'],
};
Object.assign(RUF, {
  regenbogen: ['Himmel bunt!', 'Seht den Bogen! Frieden!', 'Ein Regenbogen. Genau jetzt.'], ernte: ['Essen überall!', 'So viel haben wir nie geerntet!', 'Die Lager quellen über!'], quelle: ['Wasser aus Stein!', 'Eine Quelle! Ein Geschenk!', 'Trinkwasser. Mitten in der Wiese.'], engel: ['Mensch aus Licht!', 'Ein Engel! Seht doch!', 'Seht ihr das auch?'],
  jungbrunnen: ['Rücken gerade!', 'Meine Hände! Sie sind wieder jung!', 'Medizinisch ist das unmöglich.'], sternschnuppen: ['Sterne fallen!', 'Wünsch dir was!', 'Ein Meteorschauer. Ein schöner.'], schutz: ['Warm im Rücken.', 'Jemand wacht über uns.', 'Ich fühle mich seltsam sicher.'], saurier: ['Großes Tier! Großes Tier!', 'Drachen! Es sind Drachen!', 'Das ist ein Dinosaurier. Das ist ein Dinosaurier!'],
  gewitter: ['Himmel kämpft!', 'Er schleudert Feuer!', 'Weg von den Bäumen!'], tornado: ['Wind frisst Haus!', 'Ein Rüssel aus Wind! Lauft!', 'Tornado! In den Keller!'], hurrikan: ['Wind zu groß!', 'Haltet die Dächer fest!', 'Hurrikan! Alle rein!'], hagel: ['Steine aus Eis!', 'Die Ernte! Meine Ernte!', 'Hagel! Das Auto steht draußen!'],
  heuschrecken: ['Viele Beine!', 'Sie fressen alles! Die Felder!', 'Heuschrecken. Millionen.'], waldbrand: ['Feuer läuft!', 'Der Wald brennt! Holt Wasser!', 'Feuer! Wo bleibt die Feuerwehr?'], erdfall: ['Boden weg!', 'Die Erde verschlingt uns!', 'Ein Krater! Zurück!'], finsternis: ['Sonne tot!', 'Die Sonne stirbt! Betet!', 'Eine Sonnenfinsternis. Brille auf!'], sonnensturm: ['Nacht bunt!', 'Der Himmel brennt, und es ist kalt!', 'Kein Strom. Kein Netz. Nichts.'],
});
const ZWEIFEL = ['', 'Das war nur der Wind.', 'Zufall. Sonst nichts.'];
const stufe3 = (v) => ((v?.stufe || 0) < 1 ? 0 : v.stufe < 4 ? 1 : 2);
const WEIT = { blitz: 34, erdrutsch: 34, manna: 40, funke: 40, seuche: 26, leben: 30, quelle: 34, jungbrunnen: 26, engel: 60, tornado: 45, waldbrand: 34, erdfall: 34, saurier: 60 };
Object.assign(RUF, PHAENOMEN_RUF); Object.assign(AUSRUF, PHAENOMEN_AUSRUF); Object.assign(WEIT, PHAENOMEN_WEIT);
Object.assign(RUF, WILLE_RUF); Object.assign(AUSRUF, WILLE_AUSRUF); Object.assign(WEIT, WILLE_WEIT);

// typ: Ereignis oder Art der Rede. gut: +1 Segen, -1 Zorn, 0 neutral
export function reagiere(sim, typ, gut, x, z, nurVolk = null, nurWesen = null) {
  const r = sim.z, weit = WEIT[typ] || 200;
  for (const w of sim.wesen) {
    if (w.tot) continue;
    const d = Math.hypot(w.x - x, w.z - z);
    if (d > weit) continue;
    const ab = sim.takt + 1 + Math.round(d / 7);      // die Nachricht braucht einen Moment bis zu den Fernen
    if (w.volk < 0) {
      // Tiere: Krach verscheucht, Sanftes lässt aufhorchen. Zellen und Fische wenden sich ab oder zu.
      if (d < (gut < 0 ? 30 : 14)) w.schreck = { x, z, gut, ab, rest: gut < 0 ? 22 : 12 };
      continue;
    }
    if (!w.talent || (nurVolk !== null && w.volk !== nurVolk)) continue;
    const v = sim.volk(w.volk), s = stufe3(v), gemeint = nurWesen === w.id, g = w.glaube, nah = klemme(1.2 - d / Math.min(weit, 45));
    let art, rest = 26 + r.ganz(16), text = RUF[typ]?.[s] || '';
    if (typ === 'kommt') { art = g + r.zahl() * 0.6 > 0.45 || gemeint ? 'herbei' : 'staunen'; rest = art === 'herbei' ? 130 : 20; }
    else if (gut < 0) {
      const furcht = nah * 0.7 + w.angst * 0.5 - v.gottesbild * 0.3 + r.zahl() * 0.4;
      if (typ === 'drohung') { const q = [Math.exp(3 * furcht - 1), Math.exp(2.4 * g - 0.4), Math.exp(1.2 * (1 - g) - 0.6 * w.angst)], u = r.zahl() * (q[0] + q[1] + q[2]); art = u < q[0] ? 'furcht' : u < q[0] + q[1] ? 'verneigen' : 'staunen'; }
      else if (typ === 'meteor') { art = 'staunen'; rest = 9 + r.ganz(8); }
      else art = d < 16 && WEIT[typ] ? 'flucht' : furcht > 0.8 ? 'furcht' : g > 0.55 ? 'verneigen' : 'staunen';
    } else if (gut > 0) art = g + nah * 0.3 + r.zahl() * 0.5 > 1 ? 'verneigen' : r.zahl() < 0.3 + nah * 0.6 ? 'jubel' : 'staunen';
    else art = g + r.zahl() * 0.5 > 0.75 || gemeint ? 'verneigen' : 'staunen';
    if (typ === 'manna') rest = 10 + r.ganz(8);      // Essen wird nicht bestaunt, sondern gegessen
    // Wer nicht glaubt, zuckt nur mit den Schultern, solange es ihn nicht trifft
    if (s > 0 && g < 0.22 && !gemeint && (gut >= 0 || d > 22) && typ !== 'kommt' && typ !== 'meteor') { if (r.chance(0.5)) continue; art = 'staunen'; rest = 14; text = ZWEIFEL[s]; }
    if (AUSRUF[typ] && !gemeint && text && r.chance(0.5)) { const t = r.wahl(AUSRUF[typ]); if (s > 1 || !/\b(Strom|Netz|Auto|Handy|Akku|Fernseher|Telefon)\b/.test(t)) text = t; }      // In der Antike fragt niemand nach dem Strom
    if (gemeint) { rest += 20; text = ['Ich? Du redest mit mir?', 'Du sprichst zu mir? Zu mir!', 'Du meinst wirklich mich? Ich habe gar nichts an!'][s]; }
    if (w.linie === 1) { if (art === 'verneigen' || art === 'furcht') art = 'staunen'; text = art === 'flucht' ? 'Gefahr erkannt. Ich gehe.' : 'Interessant. Ich speichere das.'; }
    w.re = { art, x, z, ab, rest, text }; if (typ === 'kommt' && art === 'herbei') w.re.ruf = 1;      // Wer weit weg ist, rennt (volk.js)
    if (HIMMELSBLICK[typ]) { w.re.x = w.x + HIMMELSBLICK[typ][0] * 50; w.re.z = w.z + HIMMELSBLICK[typ][1] * 50; w.re.rest += 14; }      // Alle sehen dorthin, wo es am Himmel steht
  }
}

// Das Bild, das sich ein Volk von Gott macht. Es wächst aus Taten und verblasst nur langsam.
export function urteile(sim, menge, x = null, z = null, r = 60) {
  for (const v of sim.voelker) {
    const nah = x === null ? 1 : klemme(1.15 - Math.hypot(v.x - x, v.z - z) / r);
    if (nah > 0) v.gottesbild = klemme((v.gottesbild || 0) + menge * nah, -1, 1);
  }
}
export const gottesbild = (v) => { const g = v.gottesbild || 0; return g > 0.5 ? 'gütig' : g > 0.15 ? 'wohlwollend' : g > -0.15 ? 'rätselhaft' : g > -0.5 ? 'streng' : 'grausam'; };

// Nach einer großen Tat kommt das Volk bald zusammen: zum Danken oder zum Bitten
export function deuteTat(sim, gut, x, z, r) {
  for (const v of sim.voelker) {
    if (Math.hypot(v.x - x, v.z - z) > (r ? r * 3 + 12 : 300)) continue;
    v.anlass = gut > 0 ? 'dank' : 'bitte'; if (gut > 0 && v.nahrung < v.pop) continue;      // Wer hungert, isst und sammelt erst. Gedankt wird zur gewohnten Stunde
    if (v.naechsteAndacht !== undefined) v.naechsteAndacht = Math.min(v.naechsteAndacht, sim.takt + (gut > 0 ? 70 : 130));
  }
}
