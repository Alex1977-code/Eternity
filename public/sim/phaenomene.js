// Naturschauspiele: Nordlicht, Meeresleuchten, Geysire und was der Himmel sonst noch vorhat.
// Gott kann sie auslösen, sie kommen aber auch von selbst. Das selbständige Auftreten zieht seinen Zufall aus einem eigenen
// Strom (aus Saat und Takt), damit die übrigen Weltläufe so wenig wie möglich davon abweichen.
import { ortFall, ortMit, gross, stueck } from './grammatik.js';
import { Zufall, klemme, weich } from './zufall.js';

// art: wie die Bewohner es nehmen (Segen oder Zorn). gruppe: wo es in der Ereignisleiste steht. nachts: nur im Dunkeln zu sehen
const P = (name, art, dauer, hilfe, mehr) => ({ name, art, dauer, hilfe, gruppe: 'natur', ...mehr });
export const PHAENOMENE = {
  nordlicht: P('Nordlicht', 'segen', 620, 'Lichtvorhänge wehen über den Nachthimmel. Frühe Völker sehen darin dich, späte messen nach und lernen.', { nachts: true }),
  komet: P('Komet', 'segen', 520, 'Zieht tagelang mit Schweif über den Himmel. Jedes Volk liest etwas anderes darin.', { nachts: true }),
  blutmond: P('Blutmond', 'zorn', 620, 'Der Schatten der Erde färbt den Mond rot. Frühe Völker fürchten sich und beten.', { nachts: true }),
  halo: P('Nebensonnen', 'segen', 420, 'Eiskristalle zaubern Ring und Nebensonnen um die Sonne. Beendet eine Dürre.'),
  meeresleuchten: P('Meeresleuchten', 'segen', 600, 'Die Wellen leuchten nachts blau. Die Fischer füllen ihre Netze.', { nachts: true }),
  gluehwuermchen: P('Glühwürmchen', 'segen', 600, 'Eine warme Nacht voller Lichter. Sie vertreibt die Angst und macht verliebt.', { nachts: true }),
  nebel: P('Nebel', 'segen', 520, 'Zieht durch die Senken und tränkt den Boden. Im Nebel findet kein Feind den anderen.'),
  schnee: P('Schnee', 'segen', 460, 'Es schneit, und der Schnee bleibt eine Weile liegen. Das Wachstum ruht, die Kinder nicht.'),
  geysir: P('Geysir', 'segen', 260, 'Kochendes Wasser schießt aus dem Boden. Die warme Quelle bleibt eine Weile und heilt, wer darin badet.', { ziel: true, r: 5 }),
  sandsturm: P('Sandsturm', 'zorn', 440, 'Eine Wand aus Staub rollt über das Land. Sie erstickt die Felder und düngt sie danach.'),
  wasserhose: P('Wasserhose', 'zorn', 340, 'Ein Wirbel saugt das Meer in die Wolken. Erreicht er Land, regnet es Fische.', { ziel: true, r: 3 }),
  mahlstrom: P('Mahlstrom', 'zorn', 340, 'Ein Strudel im Meer verschlingt, was zu nah schwimmt.', { ziel: true, r: 14 }),
  kugelblitz: P('Kugelblitz', 'zorn', 210, 'Eine leuchtende Kugel schwebt neugierig durch die Siedlung und platzt am Ende.', { ziel: true, r: 4 }),
};
export const PHAENOMEN_TEXT = {
  nordlicht: 'Grüne und rote Schleier wehen über den Nachthimmel.', komet: 'Ein Komet steht am Himmel und zieht einen langen Schweif hinter sich her.', blutmond: 'Der Schatten der Erde schiebt sich über den Mond. Er wird rot.', halo: 'Ein Ring steht um die Sonne, und neben ihr stehen zwei weitere.',
  meeresleuchten: 'Das Meer leuchtet. Jede Welle bricht in blauem Licht.', gluehwuermchen: 'Tausend kleine Lichter steigen aus dem Gras.', nebel: 'Nebel kriecht durch die Senken.', schnee: 'Es schneit. Leise wird alles weiß.', geysir: 'Der Boden faucht, dann schießt kochendes Wasser in den Himmel.',
  sandsturm: 'Am Horizont steht eine Wand aus Staub. Sie kommt näher.', wasserhose: 'Das Meer steigt in einem schmalen Schlauch in die Wolken.', mahlstrom: 'Das Meer beginnt sich zu drehen.', kugelblitz: 'Eine leuchtende Kugel schwebt über den Boden und summt.',
};
// Bevor es Menschen gibt, schaut niemand hin
const NIEMAND = { nordlicht: 'Grüne Schleier wehen über die Insel. Niemand sieht sie, außer dir.', komet: 'Ein Komet zieht vorbei. Noch ist niemand da, der sich davor fürchten könnte.', blutmond: 'Der Mond wird rot. Es gibt noch niemanden, dem man die Schuld geben könnte.', halo: 'Drei Sonnen stehen am Himmel. Niemand zählt nach.' };
export const PHAENOMEN_RADIUS = Object.fromEntries(Object.entries(PHAENOMENE).filter(([, p]) => p.r).map(([k, p]) => [k, p.r]));
export const PHAENOMEN_WEIT = { geysir: 34, wasserhose: 70, mahlstrom: 60, kugelblitz: 26 };
// Wohin man dafür schaut (Osten, Süden). Die Darstellung hängt Mond und Komet an dieselbe Stelle.
export const HIMMELSBLICK = { nordlicht: [0.1, -1], komet: [-0.8, -0.6], blutmond: [0.92, 0.39], halo: [-1, -0.08] };
export const TODE = ['dampf', 'strudel'];

// ---------- Was die Leute dazu sagen ----------
// Urzeit, Dorf bis Mittelalter, ab der Industrie
export const PHAENOMEN_RUF = {
  nordlicht: ['Himmel brennt grün! Nicht heiß!', 'Seht! Die Große Stimme tanzt!', 'Polarlicht! So weit im Süden!'], komet: ['Stern hat Haare!', 'Ein Schweifstern! Was will er uns sagen?', 'Ein Komet! Mit bloßem Auge!'], blutmond: ['Mond blutet!', 'Der Mond ist rot! Betet!', 'Mondfinsternis. Wie aus dem Kalender.'], halo: ['Drei Sonnen! Viel zu viele!', 'Drei Sonnen am Himmel! Ein Zeichen!', 'Nebensonnen. Das sind Eiskristalle. Schön.'],
  meeresleuchten: ['Wasser hat Sterne!', 'Das Meer glüht! Wer hat es angezündet?', 'Biolumineszenz! Schuhe aus!'], gluehwuermchen: ['Feuer fliegt! Feuer beißt nicht!', 'Seht die kleinen Laternen!', 'Glühwürmchen! Macht das Licht aus!'], nebel: ['Wo ist Baum? Eben war Baum.', 'Man sieht die Hand vor Augen nicht!', 'Sichtweite: meine Nase.'], schnee: ['Himmel fällt! Himmel kalt!', 'Es schneit! Holt die Kinder raus! Nein, rein!', 'Schnee! Und keiner hat gestreut.'],
  geysir: ['Boden spuckt!', 'Die Erde kocht! Zurück!', 'Ein Geysir! Nicht so nah ran!'], sandsturm: ['Wand kommt! Wand läuft!', 'Staub! Deckt den Brunnen zu!', 'Sandsturm! Fenster zu!'], wasserhose: ['Meer trinkt sich selbst!', 'Ein Drache säuft das Meer leer!', 'Eine Wasserhose! Schiffe in den Hafen!'], mahlstrom: ['Wasser hat Loch!', 'Das Meer hat einen Schlund!', 'Ein Strudel! Alle Boote weg da!'], kugelblitz: ['Kleine Sonne! Kleine Sonne!', 'Ein Irrlicht! Nicht anfassen!', 'Ein Kugelblitz! Filmt das jemand?'],
};
export const PHAENOMEN_AUSRUF = {
  nordlicht: ['Der Himmel hat die Vorhänge gewaschen.', 'Wer wedelt da oben mit der Decke?', 'Ich habe grüne Füße. Ach so, alle haben grüne Füße.'], komet: ['Der hat es aber eilig. Seit drei Tagen.', 'Ein Stern mit offenen Haaren. Wie ich am Morgen.', 'Wenn der landet, dann bitte beim Nachbarn.'], blutmond: ['Der Mond schämt sich. Was hat er gesehen?', 'Wer hat in den Mond gebissen?', 'Ich war es nicht! Ich war die ganze Nacht hier unten!'], halo: ['Drei Sonnen, und ich habe trotzdem kalte Füße.', 'Eine Ersatzsonne. Endlich denkt mal jemand mit.', 'Welche davon ist jetzt Mittag?'],
  meeresleuchten: ['Ich habe ins Meer gepinkelt, und es hat geleuchtet!', 'Meine Beine leuchten. Ich bin jetzt ein Hafen.', 'Das Meer ist an. Wie macht man es aus?'], gluehwuermchen: ['Das eine zwinkert mir zu. Wir sind jetzt verlobt.', 'Sterne zum Anfassen! Ach nein, das war ein Käfer.', 'Ich habe eins verschluckt. Leuchtet mein Bauch?'], nebel: ['Ich grüße seit einer Stunde einen Busch.', 'Wer hat den Himmel auf den Boden gestellt?', 'Bist du das? Nein? Wer bist du dann?'], schnee: ['Ich habe einen Mann gebaut. Er hört besser zu als meiner.', 'Meine Suppe hat jetzt Flocken.', 'Wer hat geworfen? Wer war das?'],
  geysir: ['Die Erde hat Schluckauf!', 'Ich wollte baden, nicht fliegen!', 'Eier kochen ohne Feuer! Wir sind reich!'], sandsturm: ['Ich habe den Strand gegessen.', 'Heute gibt es Brot mit Biss.', 'Ich sehe nichts. Und das sieht auch noch staubig aus.'], wasserhose: ['Das Meer trinkt mit dem Strohhalm!', 'Mir ist ein Hering auf den Kopf gefallen!', 'Wer hat da den Stöpsel gezogen, und warum nach oben?'], mahlstrom: ['Jemand hat den Stöpsel gezogen!', 'Da dreht sich unser Abendessen weg!', 'Ich schwimme heute lieber im Sand.'], kugelblitz: ['Sie folgt mir! Warum folgt sie immer mir?', 'Nicht rennen! Sie mag das! Rennt!', 'Meine Haare stehen! Alle! Auch die auf dem Rücken!'],
};
// Erklärungen je Zeitstufe. Wer am neugierigsten ist, spricht sie aus und schreibt sie ins Tagebuch.
const DEUTUNG = {
  nordlicht: ['Oben wohnt einer und hängt Felle zum Trocknen auf. Grüne Felle.', 'Das sind die Ahnen. Sie tanzen, weil sie keine Steuern mehr zahlen.', 'Sonnenwind trifft Sauerstoff, hundert Kilometer über uns. Ich habe trotzdem geweint.'],
  komet: ['Stern ist weggelaufen. Mutter sucht ihn mit langem Arm.', 'Der Schweif zeigt auf unser Dorf. Oder weg davon. Beides bedeutet etwas.', 'Ein schmutziger Schneeball. Er kommt in 4000 Jahren wieder, ich habe es mir notiert.'],
  blutmond: ['Großer Wolf hat Mond gebissen. Mond hat gewonnen.', 'Der Mond wird rot, wenn jemand lügt. Alle sehen meinen Schwager an.', 'Auf dem Mond liegt das Licht aller Sonnenuntergänge zugleich. Das steht so im Lehrbuch, und es ist wahr.'],
  halo: ['Sonne hat Kinder bekommen. Zwei.', 'Drei Besucher werden kommen. Oder Regen. Der Älteste sagt Regen.', '22 Grad Abstand, Eiskristalle in großer Höhe. Morgen nehme ich einen Schirm mit.'],
  meeresleuchten: ['Sterne gehen nachts baden. Jetzt wissen wir, wo.', 'Unter dem Meer wohnt auch jemand, und der hat heute Besuch.', 'Winzige Algen, die leuchten, wenn man sie berührt. Ich kenne das.'],
  gluehwuermchen: ['Feuer hat Junge. Sehr klein. Beißen nicht.', 'Jedes Licht ist ein Wunsch, der noch einen Menschen sucht.', 'Sie blinken, um sich zu verlieben. Ich sollte das auch versuchen.'],
  nebel: ['Wolke müde. Wolke liegt.', 'Der Berg atmet aus. Er hat wohl schlecht geschlafen.', 'Kalte Luft über feuchtem Boden. Meine Haustür habe ich trotzdem nicht gefunden.'],
  schnee: ['Wolke hat Federn verloren.', 'Jemand schüttelt oben die Betten aus. Es wurde auch Zeit.', 'Keine zwei Flocken sind gleich. Ich habe bei elf aufgehört zu vergleichen.'],
  geysir: ['Riese unter Boden. Riese kocht Suppe.', 'Die Erde nimmt ein Bad und hat uns eingeladen.', 'Grundwasser, Magma, Druck. Und jetzt Handtücher.'],
  sandsturm: ['Wüste will sehen, wie wir wohnen.', 'Die Wüste ist zu Besuch gekommen und hat sich in mein Bett gelegt.', 'Der Staub ist tausende Kilometer gereist. Nun wohnt er in meinem Ohr.'],
  wasserhose: ['Himmel hat Durst.', 'Ein Drache trinkt das Meer, aber er verschluckt sich an den Fischen.', 'Ein Wirbel über warmem Wasser. Der Hering auf dem Dach steht in keinem Lehrbuch.'],
  mahlstrom: ['Meer hat Mund. Nicht füttern.', 'Dort unten mahlt eine Mühle das Salz. Darum ist das Meer salzig.', 'Zwei Strömungen streiten sich. Ich kenne das von zu Hause.'],
  kugelblitz: ['Kleine Sonne hat sich verlaufen.', 'Das war mein Großonkel. Er hat auch immer erst gesummt und dann geknallt.', 'Die Wissenschaft ist sich uneinig. Meine Augenbrauen nicht: Sie sind weg.'],
};
export const PHAENOMEN_ERLEBT = {
  nordlicht: 'In jener Nacht wehten grüne Schleier über den Himmel.', komet: 'Ein Stern mit Schweif stand tagelang über uns.', blutmond: 'Der Mond wurde rot wie Blut und dann wieder weiß.', halo: 'Einmal standen drei Sonnen am Himmel.', meeresleuchten: 'Ich bin nachts durch leuchtendes Wasser gelaufen.', gluehwuermchen: 'In einer warmen Nacht war die Wiese voller Lichter.', nebel: 'Der Nebel war so dicht, dass ich mich selbst verlaufen habe.',
  schnee: 'Einmal lag überall Schnee, und alle haben geworfen.', geysir: 'Wo der Boden kochte, haben wir später gebadet.', sandsturm: 'Eine Wand aus Staub hat den Tag verschluckt.', wasserhose: 'Das Meer stieg in den Himmel.', mahlstrom: 'Das Meer hat sich gedreht und ein Loch bekommen.', kugelblitz: 'Eine leuchtende Kugel schwebte an mir vorbei.',
};
const SCHNEEBALL = ['Treffer! Das war für gestern!', 'Ich war es nicht! Ich habe noch Schnee in beiden Händen, aber ich war es nicht!', 'Duck dich! Zu spät.', 'In den Kragen! Wer macht denn so was? Ich. Ich mache so was.'];
const BAD = ['Aaah. Ich gehe hier nie wieder raus.', 'Rutsch mal. Nein, weiter.', 'Mein Rücken sagt danke. Er sagt sonst nie was.', 'Riecht nach Ei. Fühlt sich an wie Himmel.'];

// ---------- Gottes Worte ----------
export const WORT = {
  nordlicht: /\b(nord|polar)\s?licht\w*|\baurora\w*|\bhimmelslicht\w*/, blutmond: /\bblutmond\w*|\bmondfinsternis\w*|\brote[rn]? mond\b|\bmond\w* (soll |wird |werde |faerbe )?(sich )?(blut)?rot( werden| faerben)?|\bmond\w* (soll )?blut\w*/, komet: /\bkomet\w*(?!.*(einschl|treff|zerst|vernicht))|\bschweifstern\w*/, halo: /\bnebensonnen?\b|\bhalos?\b|\bsonnenring\w*|\bring um die sonne|\bdrei sonnen\b/,
  meeresleuchten: /\bmeeresleucht\w*|\b(meer|wellen|wasser)\w* (soll\w* )?(\w+ )?(leucht\w*|glueh\w*|funkel\w*)|\bleuchtende\w* (meer|wellen)/, gluehwuermchen: /\bgluehw\w*|\bleuchtkaefer\w*/, nebel: /\bnebel(schwaden|bank|baenke|wand)?\b/, schnee: /\bschnee(fall|sturm|flocken|s)?\b|\bschnei(en|t|e)\b/, geysir: /\bgeysi?r\w*|\b(heisse|warme|kochende)\w* quellen?|\bthermen?\b|\bthermalquellen?/,
  sandsturm: /\bsandst(urm|uerme)\w*|\bstaubst(urm|uerme)\w*|\bsturm aus (sand|staub)/, wasserhose: /\bwasserhosen?\b/, mahlstrom: /\bmahlstr(om|oeme)\w*|\bstrudel\b/, kugelblitz: /\bkugelblitz\w*|\belmsfeuer|\birrlicht\w*/,
};
const BITTE = /\b(lass|lasst|zeig\w*|mach\w*|schick\w*|bring\w*|ich will|es gibt|schaut|erleb\w*)\b/;
// t: geglätteter Text aus sprache.js. gebot: ein Schöpfungswort oder nur ein, zwei Worte
export function naturwort(t, gebot) {
  if (t.includes('?') || (!gebot && !BITTE.test(t))) return null;
  for (const k in WORT) if (WORT[k].test(t)) return k;
  return null;
}

// ---------- Zustand, der über das Ereignis hinaus bleibt (wird mitgespeichert) ----------
// ab: frühester Takt für das nächste Schauspiel von selbst. decke: Schnee am Boden. thermen: warme Quellen.
// komet: so lange am Himmel. sturm, nass: wann zuletzt Sonnensturm und Regen waren
const zustand = (sim) => (sim.phaen ||= { ab: 900, decke: 0, thermen: [], komet: 0, sturm: -1e6, nass: -1e6, letztes: '' });
const streuung = (sim, salz) => new Zufall((Math.imul(sim.saat | 0, 1597334677) ^ Math.imul(sim.takt + 1, 812015623) ^ Math.imul(salz * 64 + (sim.ort ?? -1) + 2, 958689371)) >>> 0);
// Solange fn läuft, würfelt die Welt aus einem abgeleiteten Strom
function mitStrom(sim, salz, fn) { const z = sim.z; sim.z = streuung(sim, salz); try { return fn(); } finally { sim.z = z; } }

const stufe3 = (v) => ((v.stufe || 0) < 1 ? 0 : v.stufe < 4 ? 1 : 2);
const mensch = (w) => w.volk >= 0 && !w.tot && w.koennen && w.linie !== 1;
const nahe = (sim, x, z, r, fn) => { for (const w of sim.wesen) if (mensch(w) && Math.hypot(w.x - x, w.z - z) < r) fn(w); };
// Vom gewünschten Punkt aus in Ringen die nächste passende Stelle suchen
function suche(sim, x, z, passt, weit = 90) {
  for (let r = 0; r <= weit; r += 2) for (let i = 0, n = Math.max(1, Math.round(r * 2)); i < n; i++) {
    const a = (i / n) * 6.2832, px = x + Math.cos(a) * r, pz = z + Math.sin(a) * r;
    if (Math.abs(px) < 88 && Math.abs(pz) < 88 && sim.welt.drin(px, pz) && passt(px, pz)) return [px, pz];
  }
  return null;
}
// Den Ort des Schauspiels festlegen, bevor es beginnt. false: hier geht es nicht
export function richteEin(sim, e) {
  const w = sim.welt, h = (x, z) => w.h(x, z) - w.meer;
  let o = null;
  if (e.typ === 'geysir') for (const [steil, weit] of [[0.14, 14], [0.34, 30], [9, 90]]) { if (!(o = suche(sim, e.x, e.z, (x, z) => h(x, z) > 1 && h(x, z) < 14 && [0, 2.1, 4.2].every((a) => w.neigung(x + Math.cos(a) * 2.5, z + Math.sin(a) * 2.5) < steil) && !sim.voelker.some((v) => v.haeuser.some((b) => Math.hypot(b.x - x, b.z - z) < 4.5)), weit))) continue; break; }
  else if (e.typ === 'wasserhose') o = suche(sim, e.x, e.z, (x, z) => h(x, z) < -1.2);
  else if (e.typ === 'mahlstrom') o = suche(sim, e.x, e.z, (x, z) => h(x, z) < -5.5 && [0, 1.57, 3.14, 4.71].every((a) => h(x + Math.cos(a) * 9, z + Math.sin(a) * 9) < -2.2)) || suche(sim, e.x, e.z, (x, z) => h(x, z) < -1.8);
  else if (e.typ === 'sandsturm') { const a = sim.z.bereich(-0.5, 0.5); e.dx = Math.cos(a); e.dz = Math.sin(a); return true; }
  else return true;
  if (!o) { sim.schreibe(e.typ === 'geysir' ? 'Hier ist kein fester Boden für einen Geysir.' : `Hier ist nicht genug Wasser für ${e.typ === 'mahlstrom' ? 'einen Mahlstrom' : 'eine Wasserhose'}.`, ''); return false; }
  [e.x, e.z] = o;
  if (e.typ === 'mahlstrom') e.tief = Math.min(4, -h(e.x, e.z) * 0.62);
  return true;
}

// Jedes Volk macht sich seinen Reim darauf: Frühe Völker glauben danach mehr, moderne wissen mehr
function deuten(sim, typ) {
  const gut = PHAENOMENE[typ].art === 'segen', r = sim.z;
  for (const v of sim.voelker) {
    const s = stufe3(v), text = DEUTUNG[typ][s], leute = sim.wesen.filter((w) => w.volk === v.id && mensch(w)); if (!leute.length) continue;
    if (s < 2) v.glaube = klemme(v.glaube + 0.035 * (1 - v.glaube)); else v.wissen *= 1.004;
    v.stimmung = klemme(v.stimmung + (gut ? 0.03 : -0.02));
    for (const w of leute) if (s < 2) w.glaube = klemme(w.glaube + 0.03); else w.koennen[2] = klemme(w.koennen[2] + 0.008);
    const c = leute.filter((q) => q.char), w = c.length ? c.reduce((a, b) => (b.char.zug.neugier > a.char.zug.neugier ? b : a)) : r.wahl(leute);
    w.sagt = { text, bis: sim.takt + 150 };
    if (w.char) { const t = w.char.tagebuch; t.push({ jahr: sim.jahr, text }); if (t.length > 12) t.splice(1, 1); if (s < 2) w.char.zug.treue = klemme(w.char.zug.treue + 0.05); }
    if (w.erinnerung.length < 5 && !w.erinnerung.some((q) => q.text === text)) w.erinnerung.push({ text, gewicht: 0.4, von: null, jahr: sim.jahr });
  }
}
// Ein Schauspiel, das von selbst kommt: Man bleibt stehen, schaut und redet darüber, aber niemand dankt oder flieht
function staune(sim, e) {
  const b = HIMMELSBLICK[e.typ], weit = PHAENOMEN_WEIT[e.typ] || 1e9, r = sim.z;
  for (const w of sim.wesen) {
    if (!mensch(w) || w.re || w.flieht || Math.hypot(w.x - e.x, w.z - e.z) > weit || !r.chance(0.55)) continue;
    const v = sim.volk(w.volk); if (!v) continue;
    w.re = { art: r.chance(0.25) ? 'jubel' : 'staunen', x: b ? w.x + b[0] * 50 : e.x, z: b ? w.z + b[1] * 50 : e.z, ab: sim.takt + 1 + r.ganz(40), rest: 14 + r.ganz(16), text: r.chance(0.6) ? r.wahl(PHAENOMEN_AUSRUF[e.typ]) : PHAENOMEN_RUF[e.typ][stufe3(v)] };
  }
}

// ---------- Beginn ----------
export function beginnePhaenomen(sim, e, H) {
  const { typ, x, z } = e, welt = sim.welt, p = zustand(sim), r = sim.z;
  p.ab = Math.max(p.ab, sim.takt + e.dauer + 700); p.letztes = typ;
  deuten(sim, typ); if (sim.voelker.length) sim.ereignisNahe(x, z, Math.min(PHAENOMEN_WEIT[typ] || 90, 90), { art: PHAENOMENE[typ].art === 'segen' ? 'regenbogen' : 'gewitter', stark: 0.5 });
  if (typ === 'komet') {
    p.komet = sim.takt + 3400;
    // Was er bedeutet, entscheidet die Lage jedes Volkes
    const was = [];
    for (const v of sim.voelker) {
      if (v.imKrieg) { sim.friedenswille = Math.max(sim.friedenswille, 0.008); was.push(`Die ${v.name} lesen darin das Ende des Krieges.`); }
      else if (v.nahrung < v.pop * 0.6) { v.ernte = Math.max(v.ernte ?? 1, 1.35); was.push(`Die ${v.name} lesen darin eine gute Ernte und säen doppelt so viel.`); }
      else if (v.stimmung > 0.5) { v.stimmung = klemme(v.stimmung + 0.05); was.push(`Die ${v.name} lesen darin Glück und feiern vorsichtshalber schon mal.`); }
      else { for (const w of sim.wesen) if (w.volk === v.id && mensch(w)) w.angst = klemme(w.angst + 0.15); was.push(`Die ${v.name} lesen darin nichts Gutes und stellen die Betten unter die Tische.`); }
    }
    if (was.length) return `${PHAENOMEN_TEXT.komet} ${r.wahl(was)}`;
  }
  if (typ === 'blutmond') for (const v of sim.voelker) if (stufe3(v) < 2) for (const w of sim.wesen) if (w.volk === v.id && mensch(w)) w.angst = klemme(w.angst + 0.22);
  if (typ === 'meeresleuchten') {
    if (!e.natur) for (let j = -84; j <= 84; j += 2) for (let i = -84; i <= 84; i += 2) if (welt.h(i, j) < 0) { const c = welt.zelle(i, j); welt.nahrung[c] = Math.max(welt.nahrung[c], welt.grenze[c] * 1.05); }
    for (const v of sim.voelker) v.nahrung += 2 + v.pop * 0.12;
  }
  if (typ === 'gluehwuermchen') for (const w of sim.wesen) if (mensch(w)) w.angst *= 0.35;
  if (typ === 'geysir') {
    const n = H.schlage(sim, x, z, 2, 0.7, 'dampf');
    p.thermen = p.thermen.filter((t) => Math.hypot(t.x - x, t.z - z) > 6).slice(-3); p.thermen.push({ x, z, von: sim.takt, bis: sim.takt + 4200 });
    if (n) return `${PHAENOMEN_TEXT.geysir} ${n === 1 ? 'Einer stand' : `${n} standen`} genau darauf.`;
  }
  if (typ === 'sandsturm') for (const v of sim.voelker) v.ernte = Math.min(v.ernte ?? 1, 0.7);
  if (typ === 'wasserhose' || typ === 'kugelblitz') e.w = r.bereich(0, 6.283);
  return sim.voelker.length ? null : NIEMAND[typ] || null;
}

// Wo die Staubwand gerade steht, entlang ihrer Richtung (0 = Inselmitte)
export const STAUBTIEFE = 92;
export const staubfront = (t) => -118 + t * 262;
export function staubBei(e, t, x, z) { const d = staubfront(t) - (x * e.dx + z * e.dz); return weich(0, 7, d) * weich(STAUBTIEFE, STAUBTIEFE * 0.45, d); }
const richtung = (e, a, k) => { e.w += Math.atan2(Math.sin(a - e.w), Math.cos(a - e.w)) * k; };
const erschrick = (sim, w, art, x, z, rest, typ) => { if (!w.re) w.re = { art, x, z, ab: sim.takt + 1, rest, text: sim.z.wahl(PHAENOMEN_AUSRUF[typ]) }; };

// ---------- Was in jedem Takt geschieht ----------
export function waltePhaenomen(sim, e, t, rampe, H) { const fn = LAUF[e.typ]; if (!fn) return; if (e.natur) mitStrom(sim, 7, () => fn(sim, e, t, rampe, H)); else fn(sim, e, t, rampe, H); }
const LAUF = {
  nordlicht(sim, e, t, rampe) { sim.nordlicht = rampe; },
  gluehwuermchen(sim, e, t, rampe) { if (rampe > 0.5 && !e.natur) sim.fruchtbar = true; },
  meeresleuchten(sim) { if (sim.takt % 60 === 0) for (const v of sim.voelker) v.nahrung += v.pop * 0.02; },
  nebel(sim, e, t, rampe) { sim.nebel = rampe; if (!e.natur) sim.wuchs *= 1 + 0.3 * rampe; sim.friedenswille = Math.max(sim.friedenswille, 0.003 * rampe); },
  halo(sim, e) {
    // Nach einem Drittel der Zeit ziehen die Wolken auf, die der Ring ankündigt
    if (e.regen || e.rest > e.dauer * 0.67 || sim.trocken < 0.15) return; e.regen = true;
    for (const o of sim.effekte) if (o.typ === 'duerre') o.rest = Math.min(o.rest, 60);
    sim.schreibe('Der Ring um die Sonne hat nicht gelogen: Wolken ziehen auf, die Dürre geht zu Ende.', 'segen');
  },
  blutmond(sim, e) { if (e.rest === 1) for (const w of sim.wesen) if (mensch(w)) w.angst *= 0.5; },
  schnee(sim, e, t, rampe) {
    const p = zustand(sim), r = sim.z;
    sim.schneit = rampe; sim.wuchs *= 1 - 0.4 * rampe; sim.kaelte *= 1 + 0.06 * rampe; p.decke = klemme(p.decke + 0.007 * rampe);
    if (sim.takt % 14 || p.decke < 0.35) return;
    const leute = sim.wesen.filter(mensch); if (leute.length < 2) return;
    const a = r.wahl(leute), b = leute.find((o) => o !== a && Math.hypot(o.x - a.x, o.z - a.z) < 9); if (!b) return;
    a.r = Math.atan2(b.z - a.z, b.x - a.x); a.sagt = { text: r.wahl(SCHNEEBALL), bis: sim.takt + 40 }; const v = sim.volk(a.volk); if (v) v.stimmung = klemme(v.stimmung + 0.002);
    sim.signal('schneeball', a.x, a.z, { nx: b.x, nz: b.z });
  },
  // Stoßweise: kurz Ruhe, dann die Fontäne
  geysir(sim, e, t, rampe) {
    e.druck = rampe * weich(0.28, 0.4, (e.rest % 80) / 80);
    if (e.druck > 0.5 && sim.takt % 10 === 0) nahe(sim, e.x, e.z, 3, (w) => { w.angst = klemme(w.angst + 0.3); w.re = null; erschrick(sim, w, 'flucht', e.x, e.z, 16, 'geysir'); });
  },
  sandsturm(sim, e, t, rampe) {
    sim.sand = rampe; sim.wuchs *= 1 - 0.4 * rampe;
    if (sim.takt % 10 === 0) for (const w of sim.wesen) if (mensch(w) && staubBei(e, t, w.x, w.z) > 0.3 && sim.z.chance(0.12)) { w.angst = klemme(w.angst + 0.12); erschrick(sim, w, 'furcht', w.x - e.dx * 20, w.z - e.dz * 20, 18, 'sandsturm'); }
    if (sim.takt % 20 === 0) for (const v of sim.voelker) if (staubBei(e, t, v.x, v.z) > 0.3) { v.nahrung *= 0.985; v.stimmung = klemme(v.stimmung - 0.004); }
    if (e.rest === 1) { sim.dueng = Math.max(sim.dueng, 350); sim.schreibe('Der Staub legt sich. Er hat Salze aus der Wüste mitgebracht, die Felder werden es ihm danken.', 'segen'); }
  },
  // Über dem Meer zieht sie. An Land verhungert sie und lässt fallen, was sie getrunken hat
  wasserhose(sim, e, t, rampe, H) {
    const welt = sim.welt, r = sim.z, v = e.natur ? null : sim.voelker[0]; e.stark = rampe; sim.nass = Math.max(sim.nass, 0.3 * rampe);
    e.w += r.normal() * 0.08;
    if (Math.hypot(e.x, e.z) > 80) richtung(e, Math.atan2(-e.z, -e.x), 0.05); else if (v && t > 0.2) richtung(e, Math.atan2(v.z - e.z, v.x - e.x), 0.035);
    const nx = e.x + Math.cos(e.w) * 0.22, nz = e.z + Math.sin(e.w) * 0.22, land = welt.h(nx, nz) - welt.meer > -0.4;
    if (land && e.natur) e.w += 0.6; else { e.x = nx; e.z = nz; }
    if (land && !e.natur && !e.fische) {
      e.fische = true; e.rest = Math.min(e.rest, 70); let best = null, d0 = 45; for (const o of sim.voelker) { const d = Math.hypot(o.x - e.x, o.z - e.z); if (d < d0) { d0 = d; best = o; } }
      if (best) best.nahrung += 8 + best.pop * 0.25;
      for (let i = 0; i < 40; i++) { const b = r.bereich(0, 6.283), d = 9 * Math.sqrt(r.zahl()), c = welt.zelle(e.x + Math.cos(b) * d, e.z + Math.sin(b) * d); welt.nahrung[c] = Math.min(3, welt.nahrung[c] + 0.25); }
      sim.signal('fischregen', e.x, e.z); sim.schreibe(`Die Wasserhose stirbt am Strand. Es regnet Fische.${best ? ` Die ${best.name} halten die Körbe hoch.` : ''}`, 'zorn');
    }
    if (sim.takt % 6 === 0 && rampe > 0.3) { H.schlage(sim, e.x, e.z, 2.2, e.natur ? 0.02 : 0.16, 'sturm'); if (!e.natur) H.zerstoere(sim, e.x, e.z, 2.6, 0.18); }
    if (e.rest === 1 && !e.fische) sim.schreibe('Die Wasserhose reißt ab und fällt ins Meer zurück.', e.natur ? 'natur' : 'zorn');
  },
  mahlstrom(sim, e, t, rampe) {
    const welt = sim.welt, r = sim.z; e.stark = rampe;
    if (rampe > 0.15) for (const w of sim.wesen) {
      if (w.tot || w.volk >= 0) continue; const dx = e.x - w.x, dz = e.z - w.z, d = Math.hypot(dx, dz); if (d > e.r * 1.35 || d < 0.01) continue;
      const s = 0.42 * rampe * (1.2 - d / (e.r * 1.5)), nx = w.x + (dx / d) * s * 0.45 - (dz / d) * s, nz = w.z + (dz / d) * s * 0.45 + (dx / d) * s;
      if (welt.h(nx, nz) - welt.meer < -0.6 && welt.drin(nx, nz)) { w.x = nx; w.z = nz; }
      if (d < 2.4 && (e.tote || 0) < 10 && r.chance(0.06)) { sim.stirb(w, 'strudel'); e.tote = (e.tote || 0) + 1; }
    }
    if (sim.takt % 20 === 0) for (const v of sim.voelker) {
      const n = v.haeuser.length; v.haeuser = v.haeuser.filter((b) => { if (b.typ !== 'hafen' || Math.hypot(b.x - e.x, b.z - e.z) > e.r || !r.chance(0.3)) return true; sim.signal('einsturz', b.x, b.z); return false; });
      if (v.haeuser.length < n) sim.gebaeudeVersion++;
    }
    if (e.rest === 1) sim.schreibe(e.tote ? `Der Mahlstrom schließt sich. ${gross(stueck(e.tote, 'Wesen', 'Wesen', 's'))} hat er behalten.` : 'Der Mahlstrom schließt sich. Er hat nur Wasser geschluckt.', 'zorn');
  },
  // Neugierig: schwebt auf Menschen zu, biegt kurz vorher ab und platzt am Ende
  kugelblitz(sim, e, t, rampe, H) {
    const welt = sim.welt; e.w += sim.z.normal() * 0.22; let ziel = null, d0 = 16;
    nahe(sim, e.x, e.z, 16, (w) => { const d = Math.hypot(w.x - e.x, w.z - e.z); if (d < d0 && d > 2.2) { d0 = d; ziel = w; } }); if (ziel) richtung(e, Math.atan2(ziel.z - e.z, ziel.x - e.x), 0.12);
    const nx = e.x + Math.cos(e.w) * 0.13, nz = e.z + Math.sin(e.w) * 0.13; if (welt.drin(nx, nz)) { e.x = nx; e.z = nz; } else e.w += 1.5;
    if (sim.takt % 12 === 0) nahe(sim, e.x, e.z, 4, (w) => { w.angst = klemme(w.angst + 0.18); erschrick(sim, w, 'flucht', e.x, e.z, 14, 'kugelblitz'); });
    if (e.rest !== 2) return;
    const n = H.schlage(sim, e.x, e.z, 1.6, 0.5, 'blitz'), b = H.zerstoere(sim, e.x, e.z, 2, 0.35); nahe(sim, e.x, e.z, 9, (w) => { w.angst = klemme(w.angst + 0.3); }); sim.signal('kugelknall', e.x, e.z);
    sim.schreibe(n || b ? 'Der Kugelblitz platzt mit einem Knall. Er war nicht allein.' : 'Der Kugelblitz platzt mit einem Knall. Zurück bleiben ein Loch im Gras und sehr viele abstehende Haare.', 'zorn');
  },
};

// Was von selbst kommt, lässt Wuchs, Meeresnahrung und Nachwuchs in Ruhe. Sonst liefe die Evolution mit jedem Nebel einen anderen Weg.
// Vor und nach den Ereignissen eines Takts, auch wenn gerade nichts geschieht
export function vorTakt(sim) { sim.nordlicht = 0; sim.nebel = 0; sim.sand = 0; sim.schneit = 0; }
export function nachTakt(sim, loeseAus) {
  const p = zustand(sim);
  for (const e of sim.effekte) if (e.typ === 'sonnensturm') p.sturm = sim.takt;
  if (sim.nass > 0.3) p.nass = sim.takt;
  if (p.decke > 0) { if (!sim.schneit) p.decke = Math.max(0, p.decke - (p.tau > sim.takt ? 0.006 : 0.0014) * (1 + sim.erwaermung * 1.5 + sim.nass * 2) * (1 - 0.9 * sim.eis)); sim.wuchs *= 1 - 0.25 * p.decke; }
  if (p.thermen.length && sim.takt % 10 === 0) baden(sim, p);
  if (sim.takt >= p.ab && sim.takt % 50 === 0) naturlauf(sim, p, loeseAus);
}
// Wer nah genug an eine warme Quelle kommt, badet: gesund, warm und bester Laune
function baden(sim, p) {
  if (p.thermen.some((t) => t.bis <= sim.takt)) p.thermen = p.thermen.filter((t) => t.bis > sim.takt);
  for (const t of p.thermen) {
    if (sim.takt - t.von < 300) continue;
    nahe(sim, t.x, t.z, 4.5, (w) => { w.krank = 0; w.e = Math.max(w.e, 0.8); w.angst *= 0.8; const v = sim.volk(w.volk); if (v) v.stimmung = klemme(v.stimmung + 0.0006); if ((w.id + sim.takt / 10) % 23 === 0) w.sagt = { text: BAD[w.id % BAD.length], bis: sim.takt + 60 }; });
    if (sim.takt % 400 === 0) nahe(sim, t.x, t.z, 26, (w) => { if (!w.re && (w.krank || (w.id + sim.takt / 400) % 7 === 0)) w.re = { art: 'herbei', x: t.x, z: t.z, ab: sim.takt + 1 + (w.id % 30), rest: 120, text: BAD[w.id % BAD.length] }; });
  }
}

// ---------- Von selbst ----------
// Nie zwei große Schauspiele zugleich, und nie, solange die Welt andere Sorgen hat
const GROSS = new Set(['meteor', 'impaktwinter', 'tsunami', 'vulkan', 'hurrikan', 'tornado', 'gewitter', 'hagel', 'flut', 'beben', 'finsternis', 'sonnensturm', 'wandel', 'waldbrand', 'heuschrecken', 'saurier', 'engel', 'sternschnuppen', 'regenbogen']);
const NORDEN = new Set([2, 8, 9, 10, 18, 19]);      // Regionen, in denen es von allein schneit
// Wie gut passt was zu Wetter und Lage?
export function neigungen(sim) {
  const p = zustand(sim), land = sim.welt.land, kalt = sim.eis > 0.1, seit = (t) => sim.takt - t;
  const g = {
    nordlicht: seit(p.sturm) < 3200 ? 7 : kalt ? 1.8 : 1, komet: seit(p.komet) > 3000 ? 0.35 : 0, blutmond: 0.5, halo: sim.nass > 0.2 ? 0 : kalt ? 1.6 : 0.9,
    meeresleuchten: kalt ? 0 : 1 + sim.erwaermung, gluehwuermchen: kalt || sim.trocken > 0.3 || sim.welt.gruen < 0.4 || p.decke > 0.1 ? 0 : 1,
    nebel: seit(p.nass) < 900 ? 4 : sim.trocken > 0.2 ? 0 : 0.8, schnee: kalt ? 3.5 : NORDEN.has(sim.ort) && sim.erwaermung < 0.3 ? 1.2 : 0, sandsturm: sim.trocken > 0.3 ? 4 : land?.wueste > 0.6 ? 1.2 : 0,
    wasserhose: sim.nass > 0.15 && !land ? 0.8 : 0,
  };
  if (g[p.letztes]) g[p.letztes] *= 0.25;
  // Die Darstellung verrät, ob man gerade Tag oder Nacht sieht (sonst unbekannt, dann ist alles möglich)
  if (typeof sim.dunkelheit === 'number') for (const k in g) if (k !== 'schnee' && !!PHAENOMENE[k].nachts !== sim.dunkelheit >= 0.5) g[k] = 0;
  return g;
}
function naturlauf(sim, p, loeseAus) {
  if (sim.dunkel > 0.02 || sim.effekte.some((e) => GROSS.has(e.typ) || PHAENOMENE[e.typ])) { p.ab = sim.takt + 250; return; }
  mitStrom(sim, 3, () => {
    const r = sim.z, g = neigungen(sim); let s = 0; for (const k in g) s += g[k]; if (s <= 0) return;
    let u = r.zahl() * s, typ = null; for (const k in g) { if (!g[k]) continue; typ = k; if ((u -= g[k]) <= 0) break; }
    const e = loeseAus(sim, typ, r.bereich(-75, 75), r.bereich(-75, 75), true); if (e) staune(sim, e);
    p.ab = sim.takt + 1300 + r.ganz(1700);
  });
}

// Gott handelt an einem fernen Land
export function fernPhaenomen(sim, typ, name, r) {
  const gut = PHAENOMENE[typ].art === 'segen'; r.glaube = klemme(r.glaube + 0.1); r.stimmung = klemme(r.stimmung + (gut ? 0.12 : -0.04)); sim.gottNah = 1; sim.zaehler[PHAENOMENE[typ].art]++;
  sim.schreibe({ geysir: `${ortMit(name, 'In')} schießt ein Geysir aus dem Boden. Eine Stunde später gibt es Eintrittskarten.`, wasserhose: `${ortMit(name, 'Vor')} steigt das Meer in die Wolken. Im Landesinneren regnet es Heringe.`, mahlstrom: `${ortMit(name, 'Vor')} dreht sich das Meer. Die Fischer angeln heute lieber im Teich.`, kugelblitz: `${ortMit(name, 'In')} schwebt ein Kugelblitz durch ein Rathaus. Die Sitzung war noch nie so kurz.` }[typ] || `${ortFall(name, 'nom', true)}: ${PHAENOMEN_TEXT[typ]}`, PHAENOMENE[typ].art);
  return r;
}
