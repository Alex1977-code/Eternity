// Göttlicher Wille: Verzeichnis der Taten und Gebote. Reine Daten ohne Importe, damit jedes Modul sie früh lesen kann.
// Sätze der Bewohner: willesprueche.js. Regeln: wille.js. Bilder und Klänge: welt/wille.js. Auswahl der Ziele: ui/wille.js.

// wen: figur, zwei (zwei Figuren), volk, umzug (Ort, dann Ziel), tier (eine Art), tot (Liste), gebot (Liste), alle
const T = (name, art, wen, dauer, hilfe, mehr) => ({ name, art, wen, dauer, hilfe, gruppe: 'wille', ...mehr });
export const WILLE_TATEN = {
  gebot: T('Gebot erlassen', 'segen', 'gebot', 120, 'Eine Regel für alle, höchstens drei zugleich. Wer glaubt, hält sich daran. Andere legen sie aus oder brechen sie heimlich.'),
  freierwille: T('Freier Wille', 'segen', 'alle', 120, 'An: Du hältst dich zurück, Gebote ruhen, und jeder entfaltet, was in ihm steckt. Aus: Du lenkst wieder.', { schalter: true }),
  prophet: T('Prophet berufen', 'segen', 'figur', 150, 'Diese Figur hört dich ab jetzt deutlicher als alle anderen und erzählt es weiter, ob man will oder nicht.'),
  auserwaehlt: T('Erwählen', 'segen', 'figur', 160, 'Nur eine Figur zugleich: Nichts kann ihr etwas anhaben, sie lernt schneller und hat Großes vor. Manche werden neidisch.'),
  traum: T('Traum senden', 'segen', 'figur', 150, 'Die Figur schläft auf der Stelle ein und träumt deine Botschaft. Was sie daraus macht, ist ihre Sache.'),
  eingebung: T('Eingebung', 'segen', 'figur', 120, 'Eine Idee fällt vom Himmel: Erfindung, Kunstwerk, Lied oder Rezept, je nachdem, was die Figur kann.'),
  mut: T('Mut verleihen', 'segen', 'figur', 120, 'Die Angst verschwindet für lange Zeit, auch bei denen, die daneben stehen.'),
  verwandlung: T('Verwandlung', 'zorn', 'figur', 520, 'Für kurze Zeit läuft diese Figur als Schaf herum. Sie behält alles, auch ihre Meinung.'),
  auferwecken: T('Zurückrufen', 'segen', 'tot', 170, 'Jemand, der vor Kurzem gestorben ist, kehrt zurück und hat Fragen.'),
  liebe: T('Liebe stiften', 'segen', 'zwei', 260, 'Ein goldener Faden zwischen zwei Erwachsenen. Passt es nicht, wird daraus eine große Freundschaft.'),
  versoehnen: T('Versöhnen', 'segen', 'zwei', 220, 'Zwei vertragen sich. Kommen sie aus verschiedenen Völkern, schließen diese einen Bund: kein Krieg, und man hilft sich.'),
  zwietracht: T('Zwietracht säen', 'zorn', 'zwei', 220, 'Zwei geraten aneinander. Kommen sie aus verschiedenen Völkern, kippt die Stimmung zwischen beiden.'),
  gewissen: T('Gewissen regen', 'segen', 'volk', 200, 'Ein ganzes Volk schläft schlecht, bis alles auf dem Tisch liegt: Gehortetes kommt zurück, Reich und Arm rücken zusammen.'),
  sprachverwirrung: T('Wörterwirrwarr', 'zorn', 'alle', 620, 'Niemand versteht mehr den anderen. Baustellen stocken, Wissen wächst kaum, und dein Wort kommt auch nicht an.'),
  wanderung: T('Wanderung befehlen', 'segen', 'umzug', 240, 'Ein Ort zieht um, dorthin, wo du hinzeigst. Wer dir nicht glaubt, bleibt sitzen.'),
  arterwaehlen: T('Art erwählen', 'segen', 'tier', 200, 'Du lenkst die Evolution einer Tierart: klüger, größer, schneller, sanfter, wilder oder bunter.'),
};
// ---------- Ergänzungen in den alten Gruppen ----------
const M = (name, art, dauer, hilfe, mehr) => ({ name, art, dauer, hilfe, schau: true, ...mehr });
export const WILLE_MEHR = {
  meerteilen: M('Meer weichen lassen', 'segen', 420, 'Das Meer weicht auseinander, und die Neugierigen laufen über den Grund. Sie kommen mit Muscheln und Wissen zurück.', { ziel: true, r: 6 }),
  garten: M('Wundergarten', 'segen', 140, 'Ein Garten, der nie verblüht. Wer darin ausruht, wird ruhig und gesund, und niemand tut dort jemandem etwas. Er bleibt für immer.', { ziel: true, r: 9 }),
  goldregen: M('Goldregen', 'segen', 170, 'Gold fällt vom Himmel. Erst jubeln alle, dann will keiner mehr aufs Feld, und die Nachbarn schauen herüber.', { ziel: true, r: 10 }),
  lawine: M('Lawine', 'zorn', 90, 'Der Schnee am Berg löst sich. Verschüttete leben noch eine Weile. Sind andere in der Nähe, graben sie.', { ziel: true, r: 4.6 }),
  hitzewelle: M('Hitzewelle', 'zorn', 520, 'Alle werden langsam, Alte und Kranke leiden. Man trifft sich am Strand. Trockenes Gras fängt leicht Feuer.'),
  feuerregen: M('Feuerregen', 'zorn', 170, 'Glut fällt vom Himmel und setzt in Brand, was sie trifft. Holzhäuser zuerst.', { ziel: true, r: 13 }),
  froschplage: M('Froschjahr', 'zorn', 460, 'Frösche, überall. Im Bett, im Topf, im Rathaus. Immerhin fressen sie das Ungeziefer, die nächste Ernte dankt es.'),
  tierzug: M('Vogelzug und Wale', 'segen', 560, 'Die Vögel und Wale, die es wirklich gibt, sammeln sich und ziehen gemeinsam um die Insel.', { gruppe: 'natur' }),
  nachtwolken: M('Leuchtende Nachtwolken', 'segen', 560, 'Silberblaue Wellen aus Eis, höher als jede andere Wolke. Man sieht sie nur, wenn die Sonne schon fort ist.', { gruppe: 'natur', nachts: true }),
  bluete: M('Blütenzeit', 'segen', 640, 'Alle Bäume blühen zugleich. Es wird mehr geküsst, und später gibt es mehr Obst.', { gruppe: 'natur' }),
  herbstlaub: M('Goldener Herbst', 'segen', 640, 'Die Blätter färben sich und fallen. Es gibt Nüsse und Pilze, und alle werden nachdenklich.', { gruppe: 'natur' }),
  polartag: M('Mitternachtssonne', 'segen', 620, 'Die Sonne geht nicht unter. Alles wächst, alle arbeiten weiter, und irgendwann sind alle sehr müde.', { gruppe: 'natur' }),
};
export const WILLE_RADIUS = Object.fromEntries(Object.entries(WILLE_MEHR).filter(([, t]) => t.r).map(([k, t]) => [k, t.r]));
export const WILLE_TODE = ['lawine'];
export const WILLE_MEHR_TEXT = {
  meerteilen: 'Das Meer weicht auseinander. Zwischen zwei Wänden aus Wasser liegt ein Weg.', garten: 'Wo eben noch Gras war, blüht ein Garten. Er wird nie wieder aufhören.', goldregen: 'Es regnet Gold. Niemand denkt mehr an Regenjacken.',
  lawine: 'Oben am Berg löst sich der Schnee.', hitzewelle: 'Die Luft steht. Selbst der Schatten schwitzt.', feuerregen: 'Glut fällt aus einem roten Himmel.', froschplage: 'Es quakt. Erst hier, dann dort, dann überall.',
  tierzug: 'Ein Ruf geht durch die Luft und durch das Meer. Alles, was Flügel oder Flossen hat, bricht auf.', nachtwolken: 'Hoch über der Nacht leuchten silberne Wellen.', bluete: 'Über Nacht steht alles in Blüte.', herbstlaub: 'Die Blätter werden golden und lassen los.', polartag: 'Die Sonne überlegt es sich anders und bleibt.',
};
export const WILLE_WEIT = { meerteilen: 80, garten: 50, goldregen: 60, lawine: 60, feuerregen: 60 };

// ---------- Gebote ----------
// nein: so heißt es, wenn es fällt. auslegung: wer nur halb mitmacht. ausrede: wer heimlich bricht und erwischt wird
export const GEBOTE = {
  teilen: { satz: 'Teilt euer Essen.', hilfe: 'Wer satt ist, gibt ab. Weniger Hungertote, weniger Arm und Reich.', nein: 'niemand muss mehr teilen',
    auslegung: ['Teilen, ja. Ich nehme den Anfang, du das Ende.', 'Ich teile das Essen ein: in meins und nicht meins.', 'Es hieß teilen. Es hieß nicht, dass man es merken muss.'], ausrede: ['Das Brot? Das habe ich nur beschützt.', 'Ich habe mit mir selbst geteilt. Wir waren beide sehr hungrig.', 'Ich wollte gerade teilen, da war es alle.'] },
  ruhe: { satz: 'Gönnt euch jeden siebten Tag Ruhe.', hilfe: 'An jedem siebten Tag steht die Arbeit still. Alle erholen sich, gebaut und geforscht wird dafür etwas weniger.', nein: 'der Ruhetag entfällt',
    auslegung: ['Ich ruhe auch am sechsten. Zur Vorbereitung.', 'Es steht nirgends, dass die anderen sechs nicht zählen.', 'Ich ruhe gründlich. Das ist harte Arbeit.'], ausrede: ['Das ist keine Arbeit. Ich trage nur zufällig einen Balken.', 'Ich habe mich verzählt. Bei uns zu Hause ist noch Dienstag.', 'Ich ruhe doch! Im Laufen!'] },
  frieden: { satz: 'Führt keinen Krieg.', hilfe: 'Streit unter Völkern kühlt ab, bevor er zum Krieg wird. Wer glaubt, zieht nicht mehr mit.', nein: 'Krieg ist nicht länger verboten',
    auslegung: ['Das ist kein Krieg, das ist ein sehr lautes Gespräch.', 'Wir führen ihn nicht. Er ist einfach da.', 'Verteidigen ist erlaubt. Wir verteidigen deren Dorf.'], ausrede: ['Der Speer ist nur zum Anlehnen.', 'Ich bin hineingestolpert. In voller Rüstung.', 'Die haben angefangen. Ich habe nur früher angefangen.'] },
  tiere: { satz: 'Ehrt die Tiere.', hilfe: 'Es wird weniger gejagt. Die Herden erholen sich, der Speiseplan wird grüner.', nein: 'gejagt werden darf wieder',
    auslegung: ['Ich ehre sie. Besonders mit Zwiebeln.', 'Ich habe mich vorher bei ihm bedankt.', 'Fische sind keine Tiere. Fische sind Gemüse mit Augen.'], ausrede: ['Es ist von selbst in den Topf gefallen.', 'Das ist ein Pilz. Ein Pilz mit Beinen.', 'Ich wollte es nur streicheln. Mit dem Speer.'] },
  lernen: { satz: 'Lernt jeden Tag etwas Neues.', hilfe: 'Mehr Forschung, klügere Kinder. Dafür fehlt auf dem Feld manchmal eine Hand.', nein: 'man darf wieder alles schon wissen',
    auslegung: ['Heute gelernt: Man kann auch im Sitzen schlafen.', 'Ich lerne jeden Tag, wie wenig die anderen wissen.', 'Ich habe ein Wort gelernt. Es heißt „später“.'], ausrede: ['Ich wollte lernen, aber das Buch war zugeklappt.', 'Ich habe gestern zwei Dinge gelernt. Das gilt auch für heute.', 'Mein Kopf ist voll. Es läuft schon seitlich heraus.'] },
  wahrheit: { satz: 'Sagt die Wahrheit, auch über die Größe des Fisches.', hilfe: 'Schummeln lohnt sich nicht mehr, Arm und Reich rücken zusammen. Dafür fliegen ab und zu die Teller.', nein: 'Höflichkeit ist wieder erlaubt',
    auslegung: ['Ich sage immer die Wahrheit. Ich sage nur nicht, welche.', 'Deine Frisur ist mutig. Das ist wahr.', 'Der Fisch war SO groß. Gefühlt.'], ausrede: ['Das war keine Lüge. Das war eine Überraschung.', 'Ich habe die Wahrheit gesagt. Nur nicht heute.', 'Ich habe mich versprochen. Drei Stunden lang.'] },
  bauen: { satz: 'Baut euch gegenseitig die Häuser.', hilfe: 'Auf den Baustellen packen alle mit an. Es entstehen schneller Dächer für jeden.', nein: 'jeder baut wieder für sich',
    auslegung: ['Ich baue mit. Ich sage, wo es schief ist.', 'Ich habe dem Nachbarn eine Mauer gebaut. Vor sein Fenster.', 'Helfen heißt auch: zusehen und nicken.'], ausrede: ['Mein Rücken! Er war eben noch da.', 'Ich halte schon seit Stunden diese Wand fest. Welche Wand? Oh.', 'Ich habe den Hammer verlegt. Alle Hämmer. Überall.'] },
  lachen: { satz: 'Lacht wenigstens einmal am Tag.', hilfe: 'Bessere Laune, weniger Angst. Es wird getanzt, auch von Leuten, die es nicht können.', nein: 'man darf wieder ernst schauen',
    auslegung: ['Ich habe gelacht. Innerlich. Vor Jahren.', 'Ha. So. Erledigt für heute.', 'Ich lache immer, wenn andere stolpern. Zählt das doppelt?'], ausrede: ['Ich lache ja! Das Gesicht weiß nur noch nichts davon.', 'Ich hatte gestern Schluckauf. Das klang sehr ähnlich.', 'Erst muss mir jemand den Witz erklären.'] },
};

// ---------- Träume ----------
// tat: wozu der Traum drängt. richtig: gedeutet, wie er gemeint war
export const TRAEUME = {
  bauen: { name: 'Baue etwas Großes', tat: 1, bild: 'Ich stand auf einem Dach, und es reichte bis zu den Wolken.', richtig: 'Ich soll bauen. Größer als mein Bruder. Viel größer.' },
  frieden: { name: 'Geh auf die anderen zu', tat: 4, bild: 'Alle saßen an einem Tisch, und der Tisch hörte nicht auf.', richtig: 'Ich soll zu den anderen gehen. Auch zu denen, die singen.' },
  wissen: { name: 'Suche die Antwort', tat: 2, bild: 'Ein Vogel zeigte mir die Rückseite des Himmels. Da stand etwas geschrieben.', richtig: 'Es gibt eine Antwort. Ich muss nur noch die Frage finden.' },
  essen: { name: 'Füll die Speicher', tat: 0, bild: 'Dicke Rüben jagten dünne Rüben über ein Feld.', richtig: 'Sammeln! Wir sollen sammeln, bevor die Rüben dünn werden!' },
  glaube: { name: 'Vertrau mir', tat: 3, bild: 'Eine Hand aus Licht hielt mich fest, als ich vom Berg fiel.', richtig: 'Ich falle nicht. Oder falls doch, dann weich.' },
  mut: { name: 'Stell dich der Gefahr', tat: 5, bild: 'Ein Tier mit hundert Zähnen kam auf mich zu, und ich lachte.', richtig: 'Ich soll mich nicht mehr verstecken. Wo ist mein Speer?' },
};

// ---------- Eingebungen ----------
export const IDEEN = {
  erfindung: ['den Stuhl mit Rücken', 'einen Deckel für Dinge, die vorher offen standen', 'einen Eimer, der von allein voll wird, wenn es regnet', 'die Leiter für sehr kleine Höhen', 'ein Seil, das man an beiden Enden halten kann', 'den Griff am Topf, und zwar außen'],
  kunst: ['ein Bild von dir, auf dem du sehr viele Arme hast', 'eine Statue, die zugleich ein Schuhregal ist', 'ein Wandbild, vor dem drei Leute geweint haben, einer davon vor Rührung', 'ein Gedicht über eine Ziege, das eigentlich von der Einsamkeit handelt', 'ein Muster aus Muscheln, das man vom Himmel aus lesen kann'],
  lied: ['ein Lied mit sieben Strophen, von denen jeder nur die erste kennt', 'einen Tanz, bei dem man sich nur selten verletzt', 'ein Wiegenlied, bei dem der Sänger einschläft', 'einen Kanon, der nie aufhört, weil keiner weiß, wie'],
  rezept: ['eine Suppe, die auch am dritten Tag noch schmeckt', 'Brot mit Löchern, damit es leichter zu tragen ist', 'den Käse, und zwar aus Versehen', 'einen Eintopf, in den wirklich alles passt, auch der Hut'],
};

// ---------- Arten lenken ----------
export const RICHTUNG = {
  klug: { name: 'Klüger', gene: { HIRN: 1, SINN: 0.5 }, satz: 'Sie sollen klüger werden.' }, gross: { name: 'Größer', gene: { GROESSE: 1, MUSKEL: 0.3 }, satz: 'Sie sollen größer werden.' }, schnell: { name: 'Schneller', gene: { MUSKEL: 1, SINN: 0.4, GROESSE: -0.2 }, satz: 'Sie sollen schneller werden.' },
  sanft: { name: 'Sanfter', gene: { JAGD: -1, SOZIAL: 0.8 }, satz: 'Sie sollen einander suchen und niemanden jagen.' }, wild: { name: 'Wilder', gene: { JAGD: 1, MUSKEL: 0.4, SOZIAL: -0.2 }, satz: 'Sie sollen jagen.' }, bunt: { name: 'Bunter', gene: { ZIER: 1 }, satz: 'Sie sollen schöner werden, einfach so.' },
};
