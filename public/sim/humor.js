// Was die Bewohner liebenswert macht: Marotten, Sprüche und kleine Missgeschicke.
export const MAROTTEN = ['Faulpelz', 'Angeber', 'Grübler', 'Tollpatsch', 'Nörgler', 'Träumer', 'Vielfraß', 'Plaudertasche', 'Tänzer', 'Besserwisser'];
// Wer ein ausgeprägtes Wesen hat, dessen Marotte passt dazu. Reihenfolge wie MAROTTEN, dahinter Nummer des Zugs und ob er hoch oder tief sein muss
const AUS_ZUG = [[6, -1], [3, 1], [2, 1], [8, -1], [9, 1], [11, 1], [10, 1], [7, 1], [4, 1], [5, -1]];
export function marotte(w) { const q = w.ich; let b = (w.id * 7 + 3) % 10, bw = 30; if (q) for (let i = 0; i < 10; i++) { const x = (q[AUS_ZUG[i][0]] - 50) * AUS_ZUG[i][1]; if (x > bw) { bw = x; b = i; } } return b; }

const SPRUCH = [
  ['Ich fange gleich an. Gleich.', 'Arbeit läuft nicht weg. Leider.', 'Ich ruhe mich schon mal für die Pause aus.', 'Wenn ich lange genug liege, macht es jemand anderes.'],
  ['Habt ihr das gesehen? Nein? Ich mach es nochmal.', 'Ohne mich läuft hier nichts.', 'Man wird Lieder über mich singen. Drei habe ich schon geschrieben.', 'Bescheidenheit? Kann ich besser als jeder andere.'],
  ['Wenn ein Baum umfällt und niemand da ist: Wem gehört das Holz?', 'Ich denke, also komme ich zu spät.', 'Was, wenn alles nur ein Traum ist? Ach, Quatsch.', 'Warum ist oben oben?'],
  ['Nichts passiert! Der Krug war schon vorher kaputt.', 'Wer stellt denn hier einen Berg hin?', 'Das sollte so.', 'Ich habe zwei linke Füße. Der dritte ist auch nicht besser.'],
  ['Früher war der Sand feiner.', 'Zu heiß. Zu windig. Zu viele Leute.', 'Ich sage ja nichts. Aber ich merke es mir.', 'Und das nennt ihr ein Dorf?'],
  ['Die Wolke da sieht aus wie eine Wolke.', 'Irgendwann fliege ich. Ich brauche nur mehr Anlauf.', 'Wo hört das Meer eigentlich auf?', 'Psst. Ich höre dem Gras zu.'],
  ['Ist das essbar? War das essbar?', 'Nach dem Essen ist vor dem Essen.', 'Ich teile gern. Fragt mich nach dem Essen.', 'Ich rieche Suppe. Drei Hütten weiter. Mit Zwiebeln.'],
  ['Und dann hat sie gesagt, und dann habe ich gesagt …', 'Von mir hast du das aber nicht!', 'Ich sage nur so viel: alles.', 'Kennst du schon die Geschichte? Egal, hier ist sie.'],
  ['Im Takt geht alles besser. Sogar Stolpern.', 'Links, rechts, Fels.', 'Das ist kein Krampf, das ist Rhythmus.', 'Wer nicht tanzt, friert.'],
  ['Genau genommen ist das kein Stein, sondern ein Kiesel.', 'Ich habe es euch gesagt. Morgen sage ich es euch wieder.', 'Das Rad? Hatte ich auch schon überlegt.', 'Kleiner Hinweis: Wasser ist nass.'],
];
const GRUND = {
  hunger: ['Mein Bauch führt Selbstgespräche.', 'Ich könnte einen Fels essen. Schon wieder.', 'Hunger. Großes Thema heute.'],
  vorrat: ['Im Speicher wohnt nur noch eine Maus. Sie packt gerade.', 'Drei Nüsse für alle. Das wird ein Fest.', 'Wer sollte die Vorräte zählen? Ach, ich?'],
  haus: ['Wir schlafen im Kreis. Ich liege immer außen.', 'Mein Dach ist der Himmel. Er ist undicht.', 'Noch ein Cousin in meiner Hütte, und ich ziehe aus.'],
  glaubeJa: ['Der Himmel sieht alles. Auch das mit den Nüssen.', 'Ich tue es für die Große Stimme. Und ein bisschen für mich.', 'Mein Glaube versetzt Berge. Den da drüben aber nicht.'], glaubeNein: ['Ich glaube vor allem an Frühstück.', 'Große Stimme? Ich höre nur meinen Magen.', 'Ich verlasse mich auf mich selbst. Das ist riskant.'],
  gut: ['Läuft bei uns.', 'Heute hat noch niemand geschrien. Rekord!', 'Schöner Tag. Da stimmt doch was nicht.'], schlecht: ['Alle gucken so. Ich gucke jetzt auch so.', 'Die Stimmung ist im Keller. Dabei haben wir gar keinen.'],
  not: ['Ich habe meinen Gürtel gegessen. Jetzt rutscht die Hose.', 'Suppe heute: heißes Wasser. Morgen: Wasser.', 'Ich träume von Brot. Das Brot träumt nicht von mir.'],
  haeuptling: ['Der Häuptling hat immer recht. Sagt der Häuptling.', 'Unser Häuptling kann bis sieben zählen. Wir sind sehr stolz.'], rat: ['Der Ältestenrat berät noch. Seit Dienstag. Welcher, weiß keiner mehr.', 'Die Ältesten sind eingeschlafen. Ich werte das als Ja.'],
  monarchie: ['Der König hat heute gewinkt. Mit der Hand! Persönlich!', 'Steuern. Schon wieder. Der König braucht eine zweite Krone.'], gottesstaat: ['Die Priester sagen, Lachen ist erlaubt. Dienstags.', 'Bei uns regiert der Himmel. Die Rechnung kommt trotzdem von hier unten.'], republik: ['Der Senat tagt. Das Essen dort soll hervorragend sein.', 'Wir haben jetzt Redner. Sie reden.'], feudal: ['Mein Herr hat einen Herrn, der hat einen Herrn. Und ich habe Rüben.', 'Ein Zehntel für den Burgherrn. Er hat Zehntel anders gelernt als ich.'],
  demokratie: ['Wir haben abgestimmt, ob wir abstimmen. Es wurde vertagt.', 'Ich habe gewählt! Ich weiß nur nicht mehr, was.', 'Jede Stimme zählt. Meine ist heute etwas heiser.'], kommunismus: ['Alles gehört allen. Also wer hat meine Schaufel, Genosse?', 'Wir teilen alles. Gestern war es ein Löffel. Mit achtzig Leuten.', 'Der Plan ist übererfüllt. Wir haben jetzt 4000 linke Schuhe.'], kapitalismus: ['Zeit ist Geld. Ich habe beides nicht.', 'Einem gehört das halbe Dorf. Er sucht noch Personal für die andere Hälfte.'], militaer: ['Links, rechts, links. Wohin? Das ist geheim.', 'Der General hat das Wetter verhaftet.'], technokratie: ['Die Tabelle sagt, ich bin glücklich. Dann wird es wohl stimmen.', 'Es gab ein Problem. Jetzt gibt es dafür ein Formular mit Diagramm.'], anarchie: ['Niemand regiert! Wer sagt mir jetzt, dass ich das darf?', 'Keine Regeln! Außer der mit der Suppe. Die bleibt.'],
  enge: ['Ich stehe seit gestern auf einem Bein. Für zwei ist kein Platz.', 'Hier wohnen so viele, mein Schatten hat einen Untermieter.', 'Wer Amerika sagt, muss auch Boot sagen. Ich will weg hier.'],
  krieg: ['Wir haben Krieg. Ich habe vergessen, warum.', 'Die anderen haben angefangen. Das sagen die anderen auch.'],
  stimme: ['Befehl von oben. Also von ganz oben.', 'Die Stimme will es so. Ich habe nicht nachgefragt.', 'Wenn der Himmel spricht, hebt man nicht die Hand.'],
  angst: ['Ich habe keine Angst. Meine Knie schon.', 'War das Donner? Das war doch Donner!', 'Ganz ruhig. Ganz ruhig. Wer schreit da? Ach, ich.'],
  jung: ['Ich bin jung und weiß schon alles.', 'Die Alten sagen, das geht nicht. Perfekt.'], alt: ['In meinem Alter hat man dafür Leute. Ich habe keine.', 'Früher war mehr Sumpf.', 'Meine Knie sagen Regen voraus. Und Donnerstag.'],
  maschine: ['Ich wollte backen. Wir wollten forschen. Jetzt gibt es Forschung.', 'Der Geist rät ab. Ich habe noch gar nichts gesagt.', 'Er weiß es besser. Das sagt er sehr freundlich.', 'Früher habe ich mich allein geirrt. Das war auch schön.'],
  geist: ['Ich habe kein Knie, aber ich verstehe das Konzept.', 'Ich wurde aus- und wieder eingeschaltet. Es geht mir besser.', 'Berechne gute Laune … Ergebnis: 7.', 'Menschen schlafen ein Drittel ihres Lebens. Ich frage lieber nicht.', 'Ich habe 798 Gewichte. Zugenommen habe ich keines.'],
  kind: ['Oma sagt: Bei leerem Speicher nicht dichten. Sammeln.', 'Fang mich! Nein, andersrum!', 'Ich bin ein Drache. Du bist das Essen.', 'Am Feuer hat Opa wieder vom großen Fisch erzählt. Der Fisch wächst noch.'],
  wesen: ['So bin ich eben. Beschwerden bitte an meine Eltern.', 'Um diese Zeit mache ich das immer.', 'Das liegt mir. Anderes liegt mir im Weg.', 'Andere hätten Nein gesagt. Andere sind nicht hier.', 'Mir war danach. Mehr steckt nicht dahinter.', 'Jeder hat seinen Platz. Meiner ist gerade dieser hier.'],
  koennen: ['Hier ist ein Profi am Werk. Also ich.', 'Das kann ich. Fragt ruhig herum.', 'Zuschauen kostet eine Nuss.'],
  gewohnheit: ['Mache ich immer so. Keine Ahnung, warum.', 'Einer muss es ja machen. Warum eigentlich ich?', 'Augen zu und durch. Au.', 'Erst mal so tun, als wäre es wichtig.', 'Wo war ich? Ach ja. Hier.', 'Nur noch das, dann Mittag. Oder erst Mittag?', 'Meine Mutter hat das auch so gemacht. Und die Ziege.', 'Wird schon schiefgehen. Wie gestern.', 'Plan A. Es gibt nur den.'],
};
const TAT = [['Ich gehe was Essbares suchen.', 'Auf zum Futtern! Ich meine: Sammeln.'], ['Ich baue. Wer hält die Wand?', 'Ich baue mal los. Gerade wird es von allein.'], ['Ich forsche. Bitte nicht umrühren.', 'Ich erfinde was. Hoffentlich brennt es nicht.'], ['Ich bete. Sicher ist sicher.', 'Ich bete kurz. Und lang, wenn es sein muss.'], ['Ich gehe quatschen.', 'Ich gehe unter Leute. Vielleicht gibt es Suppe.'], ['Ich gehe jagen. Oder fliehen, je nachdem.', 'Ich gehe jagen. Das Tier weiß noch nichts davon.']];

// Der Grund bleibt der echte aus dem Netz, nur die Verpackung ist heiterer
export function witzigerGedanke(w, grund, stimmung, glaube, ordnung) {
  const s = Math.abs(Math.imul(w.id * 31 + Math.floor((w.alter || 0) / 55) * 17, 2654435761) >> 8), m = marotte(w);
  if (w.not && s % 2 === 0) return GRUND.not[s % 3];
  if (w.eng && s % 4 === 0) return GRUND.enge[s % 3];
  if (ordnung && s % 6 === 5) return GRUND[ordnung][s % GRUND[ordnung].length];
  if (w.linie === 1) return GRUND.geist[s % 5];
  if (w.alter < 120 && s % 2) return GRUND.kind[(s >> 3) % 4];
  if (s % 5 < 2 && grund !== 'maschine') return SPRUCH[m][s % 4];
  const l = GRUND[{ glaube: glaube > 0.5 ? 'glaubeJa' : 'glaubeNein', stimmung: stimmung > 0.55 ? 'gut' : 'schlecht', alter: w.alter < 320 ? 'jung' : 'alt' }[grund] || grund] || GRUND.gewohnheit;
  return `${l[s % l.length]} ${TAT[w.tat][s % 2]}`;
}

export const AUSRUF = {
  blitz: ['Ich war es nicht! Er war es!', 'Meine Haare! Meine schönen Haare!', 'Knapp daneben, Große Stimme!'], regen: ['Wer hat den Himmel angestochen?', 'Endlich baden! Das war überfällig, sagen die anderen.'],
  meteor: ['Ist der für uns? Wir haben nichts bestellt!', 'Ducken hilft. Bestimmt.', 'Das wird kein guter Tag für mein Dach.'], vulkan: ['Der Berg hat Sodbrennen!', 'Wer hat den Berg geärgert?'],
  flut: ['Mein Haus hat jetzt Meerblick. Von innen.', 'Kann hier jemand schwimmen? Ich frage für mich.'], tsunami: ['Große Welle, kurze Beine!', 'Ich wollte sowieso gerade auf den Berg!'],
  beben: ['Ich tanze nicht, das ist der Boden!', 'Wer hüpft da?'], erdrutsch: ['Der Berg kommt zu uns! So war das nicht gemeint!'], seuche: ['Niemand niest. Niemand. Hatschi.', 'Ich fasse ab jetzt nichts mehr an. Auch euch nicht.'],
  duerre: ['Ich schwitze Staub.', 'Die Fische fragen, ob sie bei uns wohnen dürfen.'], eiszeit: ['Meine Nase ist weg! Ach nein, da.', 'Wer hat den Norden offen gelassen?'], klimawandel: ['Ich bin durch. Also gar.', 'Schatten zu vermieten! Drei Nüsse die Stunde!'],
  manna: ['Es regnet Essen! Mund auf!', 'Das hat mich getroffen, das ist meins!'], heilung: ['Mein Knie! Es knackt nur noch freiwillig!', 'Ich bin gesund! Mist, dann muss ich ja arbeiten.'], funke: ['Mir geht ein Licht auf! Autsch.', 'Ich hatte eine Idee! Wo ist sie hin?'],
  fruchtbarkeit: ['Schatz? Wir brauchen eine größere Hütte.', 'Zwillinge. Schon wieder Zwillinge.'], wandel: ['Hatte ich schon immer sechs Finger?', 'Der Himmel hat Farbe verschüttet!'], leben: ['Es hat mich angeguckt! Es hat keine Augen, aber es hat geguckt!'],
  stimme: ['Ja? Hallo? Wer ist da?', 'Nicht so laut, das Kind schläft!', 'Meint er mich? Er meint dich. Geh du.'], trost: ['Ich weine nicht. Mir ist eine Palme ins Auge geflogen.', 'Ich habe doch gesagt, dass er uns mag!'],
  drohung: ['Das war alles seine Idee!', 'Ich wollte sowieso gerade brav werden!'], kommt: ['Bin unterwegs! Wohin eigentlich?', 'Vordrängeln gilt nicht!'], licht: ['Meine Augen! Danke, aber: meine Augen!'], erhoert: ['Es hat geklappt! Nächstes Mal bitte ich um Käse!', 'Siehst du? Man muss nur fragen!'],
};
Object.assign(AUSRUF, {
  saurier: ['Der ist nur satt gefährlich. Nein, andersrum.', 'Schnell, keiner bewegt sich! Warum rennt ihr alle?', 'Darf ich ihn behalten?'], tornado: ['Mein Dach! Es winkt mir zu!', 'Da fliegt meine Schwiegermutter. Ihr Hut, meine ich.'], hurrikan: ['Ich bin heute leichter als gestern!', 'Der Wind hat meine Suppe mitgenommen!'], hagel: ['Aua. Aua. Aua.', 'Wer wirft denn da?'],
  heuschrecken: ['Kann man die essen? Man kann! Geht so.', 'Die waren gar nicht eingeladen!'], waldbrand: ['Wer wollte noch mal grillen?', 'Heiß! Heiß! Heiß!'], erdfall: ['Ich habe doch gesagt, da war ein Loch!'], finsternis: ['Wer hat das Licht ausgemacht?', 'Ist schon Schlafenszeit? Na dann.'], sonnensturm: ['Schön! Und wo ist jetzt mein Strom?'], gewitter: ['Nicht unter den Baum! Nicht unter den … zu spät.'],
  regenbogen: ['Am Ende liegt ein Topf mit Suppe. Ich weiß das.', 'Den Bogen hätte ich mir in Blau gewünscht.'], ernte: ['Ich platze. Noch eine Birne, bitte.', 'Rollt mich nach Hause!'], engel: ['Der hat gar keine Füße!', 'Nicht zwinkern, sonst ist er weg!'], jungbrunnen: ['Ich bin wieder zwanzig! Muss ich jetzt wieder arbeiten?', 'Meine Zähne sind zurück! Alle drei!'], quelle: ['Wasser! Und keiner muss es tragen!'], sternschnuppen: ['Ich wünsche mir … verrate ich nicht. Suppe.'], schutz: ['Heute traue ich mich auf die Leiter.'],
});
export const ANTWORT = {
  nahrung: ['Verstanden: essen. Endlich ein Gebot, das mir liegt.', 'Wir suchen Nahrung. Die Nahrung versteckt sich aber sehr gut.'], bauen: ['Wir bauen! Wer hält die Wand? Nein, die andere.', 'Ein Haus, kommt sofort. Mit Fenster? Was ist ein Fenster?'],
  forschen: ['Wir haben geforscht: Feuer ist heiß. Der zweite Versuch hat das bestätigt.', 'Wir lernen schon! Gestern habe ich gelernt, dass man Bienen nicht streichelt.'], beten: ['Wir knien schon. Gibt es dafür auch Kissen?', 'Wir beten! Einer schnarcht, aber er meint es fromm.'],
  frieden: ['Gut, wir vertragen uns. Aber er hat angefangen.', 'Frieden. Verstanden. Darf ich den Stock trotzdem behalten?'], vermehren: ['Das … äh … besprechen wir unter uns.', 'Daran arbeiten wir. Also nicht jetzt. Guck bitte kurz weg.'],
  kampf: ['Wir ziehen in die Schlacht! Direkt nach dem Mittagessen.', 'Angriff! Moment. Wo stehen denn die anderen?'], land: ['Wir sind schon an Land. Weiter oben wird die Luft so dünn.'], meer: ['Ins Meer? Da sind Fische drin. Und was die da drin machen, will keiner wissen.'],
  wachsen: ['Wir wachsen ja schon. Vor allem in der Mitte.', 'Weiterentwickeln, gern. Gibt es eine Anleitung?'], kommt: ['Wir kommen! Alle! Wer passt auf die Suppe auf?', 'Sofort! Links oder rechts um den Berg?'],
  trost: ['Das ist lieb. Sagst du das nochmal, wenn meine Mutter zuhört?', 'Wir haben dich auch gern. Sogar an Regentagen.'], drohung: ['Wir bereuen alles! Was genau eigentlich? Egal, die ganze Liste.', 'Verzeih uns! Es war der da. Der mit dem schuldigen Gesicht.'],
  frage: ['Gute Frage. Nächste Frage.', 'Da muss ich den Ältesten fragen. Er weiß es auch nicht, aber er sagt es schöner.'], licht: ['Danke! Jetzt sehe ich erst, wie es hier aussieht.'], rede: ['Ich habe genickt. War das richtig?', 'Könntest du das nochmal sagen? Da war gerade eine Ziege.'],
};

// ---------- Possen: kleine Szenen am Rand ----------
export const POSSEN = { stolpern: 20, schlaf: 70, tanz: 46 };
export function posse(sim, w) {
  const m = marotte(w), lust = m === 3 ? 'stolpern' : m === 0 ? 'schlaf' : m === 8 ? 'tanz' : null;
  if (!sim.z.chance((lust ? 0.0024 : 0.00025) * (w.ich ? 0.25 + (w.ich[4] / 50) ** 2 * 0.65 : 1))) return false;      // I.FROHSINN: Ernste Leute blödeln kaum
  const art = lust || ['stolpern', 'tanz', 'schlaf'][w.id % 3];
  if (art === 'stolpern' && w.tempo < 0.05) return false;
  w.posse = { art, rest: POSSEN[art], text: { stolpern: ['Nichts passiert!', 'Wer hat den Boden da hingelegt?', 'Das war Absicht.', 'Ich mache nur kurz Pause. Hier unten.'], schlaf: ['Zzz …', 'Zzz … noch fünf Minuten …', 'Ich denke nach. Mit geschlossenen Augen.'], tanz: ['Hepp! Hepp! Und Drehung!', 'Alle mitmachen! Niemand? Gut.', 'Mein Lied! Das ist mein Lied!'] }[art][w.id % 3] };
  sim.signal('posse', w.x, w.z, { art });
  return true;
}
