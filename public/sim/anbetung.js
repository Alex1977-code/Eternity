// Die Andacht zum Mitsprechen: Vorsänger und Chor im Wechselgesang. Reine Texte und Zeitplan, kein Ton, kein sim.z.
// Wahl nur aus sim.saat, v.id und v.andachtNr (eigene Streuung), damit die Weltläufe bitgleich bleiben.
// Bedingungen je Paar: s [von, bis] Zeitstufe (v.stufe 0 Stamm … 7 Hochzivilisation), b Gottesbild g/l/f (gütig, launisch, furchtbar),
// a Anlass lob/dank/bitte, t Tat Gottes, h Hunger, k Krieg, g Opfergabe da, x Staatsform, m Menschen mit Maschinengeist.
// Nichts ahmt echte Gebete nach; die Anrufe sind erfunden.

const P = (b, vor, chor) => ({ ...b, vor, chor });
const ALLE = [0, 7], FRUEH = [0, 2], SPAET = [5, 7];
export const DAUER = 14.5;      // Sekunden von Andacht und Nachklang bei 1× (ANDACHT 110 + NACHKLANG 40 Takte in volk.js, abzüglich einer halben Sekunde)

// ---------- Anrufe: das erste Paar ----------
const RUFE = [
  P({ s: [0, 0] }, 'Großer da oben!', 'Uga! Danke für Fleisch!'),
  P({ s: [0, 1] }, 'Seid still, er schaut!', 'Wir sind still! Das war schon leise!'),
  P({ s: [1, 2] }, 'Versammelt euch, Leute des Dorfes!', 'Wir sind da. Bis auf den mit den Ziegen!'),
  P({ s: [2, 3] }, 'Lasst uns sein Lob singen!', 'Wer kennt den Text? Egal, laut genug!'),
  P({ s: [3, 3] }, 'Zur Andacht, ihr guten Leute!', 'Wir kommen! Die Suppe kann warten!'),
  P({ s: [4, 4] }, 'Pfeift die Schicht ab, er schaut zu!', 'Wir kommen sofort. Nach dem Mittagessen!'),
  P({ s: [5, 6] }, 'Handys weg, er schaut zu!', 'Nur ein Foto! Für die Chronik!'),
  P({ s: [5, 6] }, 'Stellt euch auf, der Chor probt!', 'Wir proben nie. Das hört man!'),
  P({ s: [7, 7] }, 'Alle Systeme bereit zur Anbetung!', 'Bereit! Alle Kanäle offen, Ehrfurcht an!'),
  P({ s: [1, 7] }, 'Auf, ihr Lieben, er hört zu!', 'Er hört immer zu. Das ist das Unheimliche!'),
  P({ s: [1, 7], b: 'g' }, 'Er blickt freundlich auf uns!', 'Wir blicken freundlich zurück!'),
  P({ s: [1, 7], b: 'f' }, 'Seid still, er ist schlecht gelaunt!', 'Wir sind still! Wir atmen kaum!'),
  P({ s: [1, 7], b: 'l' }, 'Seid brav, man weiß nie!', 'Wir sind brav! Man weiß ja nie!'),
  P({ s: [1, 7], a: 'bitte' }, 'Auf die Knie, wir haben ihn geärgert!', 'Wir waren es alle. Der Nachbar besonders!'),
  P({ s: [1, 7], a: 'dank' }, 'Wir kommen, um Danke zu sagen!', 'Wir haben es dreimal geübt!'),
  P({ s: [0, 1], a: 'lob' }, 'Er ist da! Er ist da!', 'Wer ist da? Ach so, er!'),
  P({ s: [0, 0] }, 'Brüllt, damit er uns hört!', 'Wir brüllen! Der Hals brennt schon!'),
  P({ s: [0, 1] }, 'Hört ihr den Donner? Er will singen!', 'Wir singen mit! Der Donner ist tiefer!'),
  P({ s: [0, 1] }, 'Kommt ans Feuer, der Große sieht uns!', 'Wir kommen! Wer hat die Keule?'),
  P({ s: [1, 2] }, 'Stellt die Körbe ab, jetzt wird gesungen!', 'Wir singen! Die Körbe laufen nicht weg!'),
  P({ s: [1, 3] }, 'Die Ernte ist drin, jetzt gehört der Tag ihm!', 'Und der Abend. Die Nacht verhandeln wir!'),
  P({ s: [2, 3] }, 'Auf zum Altar, er wartet nicht ewig!', 'Er wartet ewig. Das ist das Schöne!'),
  P({ s: [3, 3] }, 'Stellt euch in Reihen auf!', 'Wir stehen! Die Reihen sind krumm!'),
  P({ s: [3, 4] }, 'Die Zünfte stehen, die Glocke läutet!', 'Wir stehen! Die Bäcker nah am Brot!'),
  P({ s: [4, 4] }, 'Pfeift ab, die Maschinen müssen schweigen!', 'Sie schweigen! Nur der Schornstein hustet!'),
  P({ s: [4, 5] }, 'Kommt vom Bahnsteig, der Chor beginnt!', 'Fast pünktlich! Der Zug war schuld!'),
  P({ s: [5, 6] }, 'Mikrofone an, er hört live zu!', 'Auf Sendung! Aber leise lächeln!'),
  P({ s: [5, 6] }, 'Schaltet die Meldungen aus, er schaut!', 'Wir sind offline! Für diese Strophe!'),
  P({ s: [6, 7] }, 'Alle Stationen: Andacht in zehn Sekunden!', 'Bereit! Der Funk rauscht vor Ehrfurcht!'),
  P({ s: [7, 7] }, 'Der Chor ist synchron, wir beginnen!', 'Perfekt im Takt! Nur der Dritte nicht!'),
  P({ s: [2, 7] }, 'Der Nachbar singt falsch, aber laut!', 'Das ist Teamgeist! Er passt zu uns!'),
  P({ s: [1, 7], b: 'g' }, 'Er lächelt auf uns herab, singt mit!', 'Wir singen schön. Fast!'),
  P({ s: [1, 7], b: 'l' }, 'Heute ist er gnädig, nutzt es!', 'Wir nutzen es! Ihr da hinten, lauter!'),
  P({ s: [1, 7], b: 'f' }, 'Singt, solange er zuhört, singt!', 'Wir singen! Auch wenn die Stimme zittert!'),
  P({ s: [1, 7], a: 'dank' }, 'Heute sagen wir einmal nur Danke!', 'Und noch einmal. Doppelt hält besser!'),
  P({ s: [1, 7], a: 'bitte' }, 'Kommt her, wir haben etwas zu klären!', 'Wir haben viel zu klären! Wer beginnt?'),
  P({ s: [1, 7], a: 'lob' }, 'Singt dem Großen ein schönes Lied!', 'Es wird ein schönes Lied. Ein langes auch!'),
  P({ s: [1, 7], h: 1 }, 'Mit leerem Magen betet es sich lauter!', 'Wir beten laut! Der Magen übernimmt!'),
  P({ s: [1, 7], k: 1 }, 'Waffen nieder, jetzt wird gebetet!', 'Wir legen sie nieder! Nur zum Singen!'),
  P({ g: 1 }, 'Wir bringen etwas mit, dann singen wir!', 'Zuerst das Geschenk, dann die Töne!'),
  P({ s: [5, 7] }, 'Wir sind alle da, bitte nicht winken!', 'Wir winken nur leise! Mit Gefühl!'),
];

// ---------- Mittelteil ----------
const MITTE = [
  // Stamm
  P({ s: [0, 2] }, 'Wer macht die Sonne an?', 'Du! Und den Mond auch! Danke!'),
  P({ s: [0, 3] }, 'Wer schickt den Regen?', 'Du! Nur manchmal ein bisschen viel!'),
  P({ s: [0, 2] }, 'Wer sieht alles?', 'Du! Auch die Beere von gestern. Tut uns leid!'),
  P({ s: [0, 2] }, 'Wo wohnt der Große?', 'Da oben! Zweite Wolke links!'),
  P({ s: [0, 1] }, 'Du hast uns zehn Finger gegeben!', 'Wir zählen bis drei. Danke trotzdem!'),
  P({ s: [0, 1] }, 'Das Feuer ist heiß!', 'Jetzt wissen wir es. Danke für die Lektion!'),
  P({ s: [0, 1] }, 'Du machst Blitz und Donner!', 'Aber bitte nicht auf uns, Uga!'),
  P({ s: [0, 2], h: 1 }, 'Der Bauch knurrt lauter als der Bär!', 'Großer da oben, schick Beeren!'),
  P({ s: [0, 2], k: 1 }, 'Die da drüben haben angefangen!', 'Aber wir haben den größeren Stock!'),
  // Dorf und Antike
  P({ s: [1, 2] }, 'Du ließest das Korn wachsen!', 'Und das Unkraut gleich dazu. Danke für alles!'),
  P({ s: [1, 3] }, 'Wir bauten dir ein Haus!', 'Es ist das schönste im Dorf. Gleich nach unseren!'),
  P({ s: [1, 2] }, 'Wir haben das Rad erfunden!', 'Es ist noch eckig. Wir arbeiten daran!'),
  P({ s: [2, 3] }, 'Wir schrieben dir ein Lied!', 'Es reimt sich nicht. Dafür ist es lang!'),
  P({ s: [2, 3] }, 'Wir stellten dir Säulen auf!', 'Eine steht schief. Das nennen wir Stil!'),
  P({ s: [2, 3] }, 'Du gabst uns Oliven!', 'Wir wissen nicht, warum. Aber wir essen sie!'),
  P({ s: [2, 3] }, 'Wer rechnet mit den Sternen?', 'Wir! Aber wir kommen immer woanders raus!'),
  P({ s: [2, 3], a: 'lob' }, 'Die Denker fragen, ob es dich gibt!', 'Ja! Du sitzt in der ersten Reihe!'),
  P({ s: [1, 6], x: 'monarchie' }, 'Unser König beugt das Knie!', 'Und zwar ohne zu murren. Fast!'),
  // Mittelalter
  P({ s: [3, 3] }, 'Wir bauten dir einen Turm!', 'Mit Fenstern! Der Wind soll auch mal beten!'),
  P({ s: [3, 3] }, 'Der Bader sagt, wir sind gesund!', 'Das sagt er immer. Hilf trotzdem!'),
  P({ s: [3, 3], x: 'feudal' }, 'Der Graf will unseren Zehnten!', 'Du bekommst Dank, er Rüben. Gerecht!'),
  P({ s: [3, 3] }, 'Wir bauten dir eine Halle aus Stein!', 'Es dauerte nur hundert Jahre. Schnell!'),
  P({ s: [3, 3] }, 'Der Pfeffer ist teuer, der Segen gratis!', 'Wir nehmen beides. Den Pfeffer auch!'),
  P({ s: [3, 3] }, 'Ritter, kniet nieder!', 'Klirr! Jetzt kommt keiner mehr hoch!'),
  P({ s: [3, 3] }, 'Der Winter ist lang!', 'Aber dein Wohlwollen ist länger. Hoffen wir!'),
  P({ s: [3, 5], t: 'seuche' }, 'Die Seuche ging vorüber!', 'Wir halten trotzdem Abstand. Nichts für ungut!'),
  // Industrie
  P({ s: [4, 4] }, 'Wir bauten Fabriken zu deinem Ruhm!', 'Sie rauchen für dich. Verzeih den Qualm!'),
  P({ s: [4, 5] }, 'Die Eisenbahn kam pünktlich!', 'Wir halten das für dein größtes Wunder!'),
  P({ s: [4, 4] }, 'Dampf zischt, Räder rollen!', 'Wir kommen kaum hinterher. Danke!'),
  P({ s: [4, 4], h: 1 }, 'Die Schicht war lang, die Suppe dünn!', 'Doch dein Segen macht sie satt. Fast!'),
  P({ s: [4, 4] }, 'Der Schornstein raucht für dich!', 'Der Nachbar hustet für dich auch!'),
  P({ s: [4, 5] }, 'Der Fortschritt ist da!', 'Wir wissen nur nicht, wohin!'),
  P({ s: [4, 6], x: 'kommunismus' }, 'Unser aller Gott …', '… gehört uns allen! Jedem ein Stück!'),
  P({ s: [4, 6], x: 'kommunismus' }, 'Der Fünfjahresplan sieht dich vor!', 'Auf Seite zwölf, gleich nach den Kartoffeln!'),
  P({ s: [4, 7], x: 'demokratie' }, 'Wir stimmten ab: Du bist toll!', 'Mit großer Mehrheit! Die anderen holten Kaffee!'),
  P({ s: [4, 7], x: 'kapitalismus' }, 'Wir investieren in dich!', 'Rendite bitte in Segen, steuerfrei!'),
  // Moderne und Raumfahrt
  P({ s: [5, 6] }, 'Dein Empfang schlägt unser WLAN!', 'Bei dir ruckelt nichts. Bei uns alles!'),
  P({ s: [5, 6] }, 'Wir bitten dich um Akku!', 'Hundert Prozent, nicht fünf!'),
  P({ s: [5, 6] }, 'Wir folgen dir überall!', 'Aber ohne Standortfreigabe, bitte!'),
  P({ s: [5, 6] }, 'Wir sind jederzeit erreichbar!', 'Du bist uns trotzdem lieber als der Chef!'),
  P({ s: SPAET, a: 'lob' }, 'Wir haben dein Bild geteilt!', 'Es gab viele Herzchen. Du bist beliebt!'),
  P({ s: SPAET }, 'Wir haben dich im Netz gesucht!', 'Unter Wunder, neben Katzenvideos!'),
  P({ s: [5, 6] }, 'Pizza kommt jetzt per Knopfdruck!', 'Das nennen wir Gnade. Mit extra Käse!'),
  P({ s: [5, 6], t: 'klima' }, 'Das Klima ist verrückt geworden!', 'Wir wissen, wer das war. Verzeih uns!'),
  P({ s: [6, 6] }, 'Wir fliegen zu den Sternen!', 'Du wohnst schon dort. Wir klingeln mal!'),
  P({ s: [6, 6] }, 'Die Rakete hob ab, ohne zu fragen!', 'Verzeih den Lärm, wir lernen noch!'),
  P({ s: [6, 7] }, 'Im All ist es still!', 'Dann singen wir lauter, damit du uns hörst!'),
  // Hochzivilisation und Technik
  P({ s: [7, 7] }, 'Wir bauten dir einen Himmel aus Glas!', 'Wir wischen ihn täglich. Er glänzt!'),
  P({ s: [7, 7] }, 'Wir haben alles, was man haben kann!', 'Nur ein Wunder fehlt. Dein nächstes?'),
  P({ s: [6, 7], b: 'g' }, 'Es gibt keine Not mehr!', 'Nur noch Besprechungen. Hilf uns!'),
  P({ s: [5, 7], m: 1 }, 'Unser Kopf ist jetzt eine Wolke!', 'Es regnet nur manchmal Fehlermeldungen!'),
  P({ s: [5, 7], m: 1 }, 'Wir haben alles aktualisiert!', 'Dich nicht. Du brauchst kein Update!'),
  P({ s: [5, 7], m: 1 }, 'Unser Prozessor betet schneller als wir!', 'Das Herz hält trotzdem den Takt!'),
  P({ s: [5, 7], m: 1 }, 'Ein Teil von uns ist Maschine!', 'Der Teil schläft nie. Der andere schnarcht!'),
  // Gottesbild
  P({ s: [1, 7], b: 'l' }, 'Mal gibst du Regen, mal Dürre!', 'Wir tippen auf Laune. Bitte sehr!'),
  P({ s: [1, 7], b: 'l' }, 'Du bist wie das Wetter!', 'Man weiß nie. Nimm Schirm und Segen mit!'),
  P({ s: [1, 7], b: 'l' }, 'Wir wissen nie, ob du lachst oder grollst!', 'Wir lachen sicherheitshalber mit!'),
  P({ s: [1, 7], b: 'l' }, 'Du bist rätselhaft!', 'Wir lieben Rätsel. Sag nur nicht die Lösung!'),
  P({ s: [1, 7], b: 'f' }, 'Du bist furchtbar mächtig!', 'Wir meinen es freundlich. Furchtbar freundlich!'),
  P({ s: [1, 7], b: 'f' }, 'Du bist streng, aber gerecht!', 'Streng schon! Gerecht klären wir später!'),
  P({ s: [1, 7], b: 'f' }, 'Wir zittern vor dir!', 'Das ist unser Tanz. Er kommt von Herzen!'),
  P({ s: [1, 7], b: 'f' }, 'Dein Zorn ist groß!', 'Unsere Entschuldigung auch. Sie ist gebastelt!'),
  P({ s: [0, 7], b: 'g' }, 'Du bist so gütig zu uns!', 'Wir wissen nicht, womit wir das verdient haben!'),
  P({ s: [1, 7], b: 'g' }, 'Du hast immer ein offenes Ohr!', 'Und wir immer ein offenes Mundwerk!'),
  // Anlass
  P({ a: 'bitte' }, 'Wir haben Unsinn gemacht!', 'Es war keine Absicht. Es war Dummheit!'),
  P({ a: 'bitte' }, 'Sei uns wieder gut!', 'Wir räumen auch auf. Diesmal wirklich!'),
  P({ a: 'bitte' }, 'Wir knien, so tief wir können!', 'Der Rücken sagt: Bitte nicht zu lange!'),
  P({ a: 'bitte' }, 'Ein Wort von dir genügt!', 'Ein kleines! Ein ganz leises!'),
  P({ a: 'bitte' }, 'Wir geloben Besserung!', 'Ab nächster Woche. Oder übernächster!'),
  P({ a: 'dank' }, 'Wir danken dir von Herzen!', 'Und vom Magen. Der dankt am lautesten!'),
  P({ a: 'dank' }, 'Du hast uns geholfen!', 'Wir vergessen es nie. Wir schreiben es sogar auf!'),
  P({ a: 'dank' }, 'Danke für diesen schönen Tag!', 'Und für den gestern. Der war ordentlich!'),
  P({ a: 'dank' }, 'Das haben wir dir zu verdanken!', 'Wir erzählen es weiter. Mit Übertreibung!'),
  P({ a: 'lob' }, 'Du bist der Größte!', 'Und der Einzige, der uns zuhört!'),
  P({ a: 'lob' }, 'Du siehst heute wieder fabelhaft aus!', 'Man sieht dich nicht. Aber trotzdem!'),
  P({ a: 'lob' }, 'Wir singen für dich!', 'Ganz schief, aber mit viel Gefühl!'),
  P({ a: 'lob' }, 'Du hörst alles!', 'Auch das, was wir gerade dachten? Verzeih!'),
  P({ a: 'lob', s: [1, 7] }, 'Wer ist der Beste?', 'Du! Die Wahl war einstimmig!'),
  // Lage
  P({ s: [1, 7], h: 1 }, 'Unsere Töpfe sind leer!', 'Dafür sind unsere Gebete voll!'),
  P({ s: [1, 7], h: 1 }, 'Der Magen ruft nach dir!', 'Er ruft sehr laut. Hörst du es?'),
  P({ s: [1, 7], h: 1 }, 'Wir könnten ein Wunder gebrauchen!', 'Mit Beilage, wenn es geht!'),
  P({ s: [1, 7], k: 1 }, 'Wir stritten mit den Nachbarn!', 'Dabei hätte Reden gereicht. Und Kuchen!'),
  P({ s: [1, 7], k: 1 }, 'Schütze unsere Leute!', 'Und sag den anderen, sie sollen aufhören!'),
  P({ s: [1, 7], k: 1 }, 'Der Krieg ist so müde wie wir!', 'Wir winken schon mit dem weißen Tuch!'),
  // Opfergabe
  P({ g: 1 }, 'Wir bringen dir {gabe}!', 'Es hat uns wehgetan. Aber gern!'),
  P({ g: 1 }, 'Alles für dich: {gabe}!', 'Wir haben Hunger. Aber du zuerst!'),
  P({ g: 1 }, 'Nimm {gabe}, Großer!', 'Und wenn nicht, nehmen wir es zurück!'),
  P({ g: 1, a: 'dank' }, 'Als Dank erhältst du {gabe}!', 'Mit Schleife! Die Schleife ist extra!'),
  P({ g: 1, a: 'bitte' }, 'Wir opfern {gabe}!', 'Bitte sei uns wieder gut!'),
  // Taten
  P({ t: 'regen' }, 'Du hast es regnen lassen!', 'Die Wiese dankt, wir auch. Nass, aber froh!'),
  P({ t: 'essen' }, 'Du ließest Essen vom Himmel fallen!', 'Wir haben den Mund aufgehalten!'),
  P({ t: 'heil' }, 'Du hast uns geheilt!', 'Der Husten ist weg. Der Mut ist da!'),
  P({ t: 'blitz' }, 'Du hast einen Blitz geschickt!', 'Wunderschön. Aus sicherer Entfernung!'),
  P({ t: 'flut' }, 'Das Wasser kam hoch!', 'Wir kamen mit. Aufs Dach!'),
  P({ t: 'duerre' }, 'Es ist so trocken, dass Gebete knistern!', 'Schick Tropfen! Wir fangen sie auf!'),
  P({ t: 'beben' }, 'Du hast die Erde wackeln lassen!', 'Wir wackelten gern mit. Ehrlich!'),
  P({ t: 'vulkan' }, 'Der Berg spuckte Feuer!', 'Wir schauten höflich zu. Aus dem nächsten Tal!'),
  P({ t: 'meteor' }, 'Ein Stein fiel vom Himmel!', 'Wir sammeln nur noch die Reste ein!'),
  P({ t: 'seuche' }, 'Uns kitzelt der Hals!', 'Wir niesen für dich. Aber leise!'),
  P({ t: 'sturm' }, 'Der Sturm hat uns die Dächer geklaut!', 'Bring sie bitte zurück. Samt Hühnern!'),
  P({ t: 'heuschrecken' }, 'Die Heuschrecken waren da!', 'Nur das Gebet hat keiner gefressen!'),
  P({ t: 'finsternis' }, 'Du hast die Sonne zugedreht!', 'Wir sahen nichts, aber wir ahnten dich!'),
  P({ t: 'himmel' }, 'Du hast Farben in den Himmel gemalt!', 'Wir wünschten uns Frieden. Und Suppe!'),
  P({ t: 'himmel' }, 'Sterne fielen für uns!', 'Wir wünschten uns alle dasselbe: Suppe!'),
  P({ t: 'ernte' }, 'Die Ernte war üppig!', 'Die Scheune platzt, wir auch!'),
  P({ t: 'saurier' }, 'Du hast Riesenechsen geschickt!', 'Wir lieben sie. Von hinter dem Zaun!'),
  P({ t: 'kaelte' }, 'Es wird kalt und kälter!', 'Wir kuscheln für dich. Das ist unser Opfer!'),
  P({ t: 'segen' }, 'Du warst in letzter Zeit so großzügig!', 'Mach weiter so! Wir sagen nichts!'),
  P({ t: 'zorn' }, 'Du hast kürzlich gewütet!', 'Eindrucksvoll! Beim nächsten Mal bitte kürzer!'),
  // allgemein
  P({ s: [1, 7] }, 'Du hast uns erschaffen!', 'Und wir geben uns Mühe, nicht aufzufallen!'),
  P({ s: [1, 7] }, 'Du siehst uns beim Singen zu!', 'Wir haben nicht geprobt. Wir hoffen auf Gnade!'),
  // mehr Abwechslung
  P({ s: [1, 7] }, 'Du hast uns das Lachen geschenkt!', 'Wir lachen oft. Meistens an der falschen Stelle!'),
  P({ s: [1, 7] }, 'Wir wollen heute nichts von dir!', 'Außer Frieden, Brot und gutem Wetter!'),
  P({ s: [1, 7] }, 'Du hast die Berge so schön gemacht!', 'Nur der Weg hinauf ist unfair!'),
  P({ s: [0, 7] }, 'Du hast das Meer so groß gemacht!', 'Unser Boot hat es gemerkt. Es ist klein!'),
  P({ s: [1, 7] }, 'Wir sind nicht perfekt!', 'Aber wir sind gut im Zuhören. Zeitweise!'),
  P({ s: [2, 7] }, 'Wir feiern dir zu Ehren!', 'Es gibt Kuchen. Du bekommst das erste Stück!'),
  P({ s: [1, 7] }, 'Schau, wie wir dir zu Ehren singen!', 'Wir haben vorher gegurgelt!'),
  P({ s: [3, 7] }, 'Unsere Kinder lernen deinen Namen!', 'Sie sagen Großer Dings. Verzeih ihnen!'),
  P({ s: [1, 7] }, 'Du bist so weise!', 'Und wir sind so, na ja, wir sind da!'),
  P({ s: [1, 7] }, 'Es ist ein guter Tag für Anbetung!', 'Wir haben sonst nichts vor!'),
  P({ s: [1, 7] }, 'Wir blicken zu dir auf!', 'Der Nacken schmerzt. Das ist uns die Sache wert!'),
  P({ s: [4, 6] }, 'Der Wecker klingelte, wir kamen zu dir!', 'Der Chef wartet. Er ist nicht so wichtig!'),
  P({ s: [3, 3] }, 'Die Glocken läuten für dich!', 'Und der Hund heult mit. Er singt tiefer!'),
  P({ s: [3, 4] }, 'Wir pflügen für dich das Feld!', 'Der Ochse schnauft dir zu Ehren. Laut!'),
  P({ s: [2, 3] }, 'Wir schenken dir Wein!', 'Wir haben vorher probiert. Gründlich!'),
  P({ s: [1, 2] }, 'Wir danken dir für den Fluss!', 'Und für die Fische. Besonders die dicken!'),
  P({ s: [0, 1] }, 'Du hast die Berge gemacht!', 'Wir fallen manchmal runter. Danke trotzdem!'),
  P({ s: [0, 0] }, 'Wir singen ganz laut!', 'Weil wir nur einen Ton kennen!'),
  P({ s: [0, 1] }, 'Wir tanzen für dich!', 'Ein Fuß links, ein Fuß rechts. Mehr haben wir nicht!'),
  P({ s: [5, 6] }, 'Wir haben dir einen Stern gegeben!', 'Fünf Sterne. Das ist die Höchstnote!'),
  P({ s: SPAET }, 'Wir haben alles digitalisiert!', 'Nur das Beten nicht. Das geht von Hand!'),
  P({ s: SPAET }, 'Wir haben dich abonniert!', 'Die Kündigungsfrist beträgt: niemals!'),
  P({ s: [4, 6] }, 'Wir erfanden das Licht, das nie ausgeht!', 'Die Rechnung ging auch nie aus!'),
  P({ s: [7, 7] }, 'Wir bauten dir eine Stadt aus Licht!', 'Die Stromrechnung zahlt der Himmel!'),
  P({ s: [6, 7] }, 'Wir haben den Mond besucht!', 'Er ist weniger gemütlich als erwartet!'),
  P({ s: [1, 7], b: 'g' }, 'Du bist so freundlich zu uns!', 'Wir sind freundlich zurück. Meistens!'),
  P({ s: [1, 7], b: 'l' }, 'Heute hast du gute Laune!', 'Wir nutzen das aus. Schnell, bitte!'),
  P({ s: [1, 7], b: 'f' }, 'Wir flüstern, damit du nicht erschrickst!', 'Wir erschrecken schon selbst!'),
  P({ a: 'dank' }, 'Dir gebührt unser Dank!', 'Und unser Kuchenrest!'),
  P({ a: 'bitte' }, 'Wir bitten um Gnade!', 'Zahlbar in bequemen Raten!'),
  P({ s: [1, 7], h: 1 }, 'Wir essen schon die Gebete auf!', 'Sie schmecken nach nichts. Hilf!'),
  P({ s: [1, 7], k: 1 }, 'Wir haben Streit mit denen im Tal!', 'Es ging um einen Zaun. Und Stolz!'),
  P({ s: [4, 7], x: 'demokratie' }, 'Wir wählen dich zum Gott des Jahres!', 'Mit einer Gegenstimme. Sie war müde!'),
  P({ s: [4, 7], x: 'kommunismus' }, 'Alles gehört allen!', 'Auch das Gebet. Und der Hut dazu!'),
  P({ s: [3, 4], x: 'feudal' }, 'Der Lehnsherr sieht uns zu!', 'Darum knien wir doppelt tief!'),
  P({ s: [3, 6], x: 'militaer' }, 'Der General befiehlt: Beten!', 'Rechts um! Zum Altar! Marsch, marsch!'),
  P({ s: [1, 6], x: 'gottesstaat' }, 'Unser Staat ist deiner!', 'Das Finanzamt hat es noch nicht gemerkt!'),
  P({ s: [5, 7], x: 'technokratie' }, 'Das Gremium prüft die Anbetung!', 'Ergebnis: ausreichend, Tendenz steigend!'),
  P({ s: [0, 7], x: 'anarchie' }, 'Wir haben keinen Chef, nur dich!', 'Und wir sind uns nicht einmal einig!'),
  P({ s: [2, 5], x: 'republik' }, 'Wir sind freie Bürger!', 'Aber wir knien trotzdem gern!'),
  P({ s: [1, 7], t: 'regen' }, 'Die Pilze danken dir für den Regen!', 'Wir auch. Sie schmecken!'),
  P({ s: [5, 6] }, 'Der Kaffee ist alle!', 'Das ist der Moment, in dem wir an dich glauben!'),
  P({ s: [5, 6] }, 'Wir stehen im Stau und beten dich an!', 'Der Stau bleibt lang, aber die Zeit vergeht!'),
  P({ s: SPAET }, 'Der Drucker streikt schon wieder!', 'Gegen dich ist er machtlos. Gnade!'),
  P({ s: SPAET }, 'Wir haben eine App für dich gebaut!', 'Sie stürzt ab. Du nicht!'),
  P({ s: [4, 5] }, 'Das Telefon klingelt für dich!', 'Ach nein, es ist wieder der Chef!'),
  P({ s: [4, 6] }, 'Wir fahren mit dem Auto zu dir!', 'Der Parkplatz ist die wahre Prüfung!'),
  P({ s: SPAET }, 'Unser Passwort lautet: Anbetung!', 'Wir haben es aufgeschrieben!'),
];

// ---------- Schluss: nur der Chor ----------
const SCHLUSS = [
  P({ s: [0, 0] }, '', 'Uga, uga, Großer!'),
  P({ a: 'lob' }, '', 'Das war es! Du bist der Beste, und zwar einstimmig!'),
  P({ a: 'dank' }, '', 'Danke, danke, tausendmal danke! Und noch eins!'),
  P({ a: 'bitte' }, '', 'Sei uns gnädig. Wir singen auch lauter!'),
  P({ b: 'f' }, '', 'Wir waren brav! Fast immer! Ein bisschen!'),
  P({ b: 'l' }, '', 'Lächle, wenn du magst. Grolle, wenn du musst!'),
  P({ s: SPAET }, '', 'Bitte bewerte uns mit fünf Sternen!'),
  P({ s: [7, 7] }, '', 'Anbetung abgeschlossen. Danke fürs Zuhören!'),
  P({ x: 'kommunismus' }, '', 'Wir danken dir im Namen aller. Besonders der Anwesenden!'),
  P({}, '', 'Wir waren laut, wir waren viele, wir waren da!'),
  P({ s: [3, 4] }, '', 'Wir kommen wieder. Mit noch mehr Chor!'),
  P({}, '', 'Das reicht für heute. Die Füße schlafen schon ein!'),
  P({ a: 'lob', b: 'g' }, '', 'Du bist gütig, wir sind laut. Das passt zusammen!'),
  P({ h: 1 }, '', 'Und nun bitte etwas zu essen!'),
  P({ k: 1 }, '', 'Und ein bisschen Frieden, bitte!'),
  P({ g: 1 }, '', 'Lass dir die Gabe schmecken!'),
  P({ s: [0, 1] }, '', 'Uga! Uga! Das war es für heute!'),
  P({ s: [0, 1] }, '', 'Der Große hat zugehört. Wir haben es gespürt!'),
  P({ s: [1, 3] }, '', 'Das war schön. Beim nächsten Mal besser!'),
  P({ s: [2, 3] }, '', 'Wir gehen satt an Klang und leer an Luft!'),
  P({ s: [3, 4] }, '', 'Die Glocke schweigt, der Chor auch. Fast!'),
  P({ s: [4, 6] }, '', 'Feierabend! Der Chor geht jetzt stempeln!'),
  P({ s: [5, 6] }, '', 'Das war live, ohne Netz und ohne Probe!'),
  P({ s: [6, 7] }, '', 'Ende der Übertragung. Du hast alles gehört!'),
  P({ s: [5, 7] }, '', 'Wir waren gut. Die Aufnahme schenken wir dir!'),
  P({ a: 'dank' }, '', 'Wir sagen es noch einmal: Danke, Großer!'),
  P({ a: 'bitte' }, '', 'Wir bessern uns. Ab sofort. Ab nächster Woche!'),
  P({ a: 'lob' }, '', 'Das war unser Lied. Es hat dir hoffentlich gefallen!'),
  P({ b: 'g' }, '', 'Du bist so gütig. Wir kommen gern wieder!'),
  P({ b: 'f' }, '', 'Wir gehen leise. Wir hoffen, es war genug!'),
  P({ b: 'l' }, '', 'Wir kommen wieder, bei Sonne oder Gewitter!'),
  P({ k: 1 }, '', 'Und lass die Streitenden zuerst nach Hause!'),
  P({ g: 1 }, '', 'Die Gabe ist abgegeben. Wir sind erleichtert!'),
  P({}, '', 'Mit dieser Strophe schließen wir. Die Zugabe fällt aus!'),
  P({}, '', 'So klingt Hingabe. Etwas schief, aber herzlich!'),
];
export const TEXTE = { RUFE, MITTE, SCHLUSS };

// ---------- Streuung ohne sim.z ----------
const streu = (...a) => { let h = 0x9e3779b9; for (const x of a) { h = Math.imul(h ^ (x | 0), 0x85ebca6b); h ^= h >>> 13; h = Math.imul(h, 0xc2b2ae35); h ^= h >>> 16; } return (h >>> 0) / 4294967296; };
const klemme = (x, a, b) => (x < a ? a : x > b ? b : x);

// ---------- Was Gott zuletzt tat ----------
const THEMEN = {
  regen: 'regen', manna: 'essen', ernte: 'ernte', quelle: 'essen', heilung: 'heil', jungbrunnen: 'heil', funke: 'segen', fruchtbarkeit: 'segen', wandel: 'segen', leben: 'segen',
  blitz: 'blitz', gewitter: 'blitz', duerre: 'duerre', flut: 'flut', tsunami: 'flut', beben: 'beben', erdrutsch: 'beben', erdfall: 'beben', vulkan: 'vulkan', meteor: 'meteor',
  seuche: 'seuche', klimawandel: 'klima', eiszeit: 'kaelte', tornado: 'sturm', hurrikan: 'sturm', hagel: 'sturm', heuschrecken: 'heuschrecken', waldbrand: 'zorn', finsternis: 'finsternis',
  sonnensturm: 'himmel', regenbogen: 'himmel', sternschnuppen: 'himmel', engel: 'himmel', schutz: 'himmel', saurier: 'saurier',
};
export function letzteTat(sim) {
  const e = sim.effekte?.[sim.effekte.length - 1]; if (e?.typ) return THEMEN[e.typ] || null;
  const c = [...(sim.chronik || [])].reverse().find((x) => (x.art === 'segen' || x.art === 'zorn') && sim.takt - x.takt < 900);
  return c ? c.art : null;
}

// ---------- Auswahl ----------
function lage(sim, v) {
  const st = klemme(v.stufe || 0, 0, 7), g = v.gottesbild || 0, art = v.andachtArt === 'dank' ? 'dank' : v.andachtArt === 'bitte' || v.andachtArt === 'gnade' || v.andachtArt === 'reue' ? 'bitte' : 'lob';
  let m = 0, n = 0; if (st >= 5) for (const w of sim.wesen || []) if (w.volk === v.id) { n++; if (w.linie === 2) m++; }
  return { st, art, b: g > 0.15 ? 'g' : g > -0.3 ? 'l' : 'f', h: !!v.hungersnot || (v.nahrung ?? 9) < (v.pop || 1) * 0.5 + 2, k: !!v.imKrieg, x: v.staat || '', g: v.gabe?.was || '', t: letzteTat(sim), m: n > 0 && m / n >= 0.05, g_: g };
}
function passt(p, L) {
  if (p.s && (L.st < p.s[0] || L.st > p.s[1])) return false;
  if (p.b && p.b !== L.b) return false;
  if (p.a && p.a !== L.art) return false;
  if (p.t && p.t !== L.t) return false;
  if (p.h && !L.h) return false; if (p.k && !L.k) return false; if (p.g && !L.g) return false; if (p.m && !L.m) return false;
  if (p.x && p.x !== L.x) return false;
  return true;
}
const spez = (p) => (p.b ? 1 : 0) + (p.a ? 1 : 0) + (p.t ? 2.5 : 0) + (p.h ? 1.5 : 0) + (p.k ? 1.5 : 0) + (p.g ? 1.2 : 0) + (p.m ? 2 : 0) + (p.x ? 2.5 : 0) + (p.s && p.s[1] - p.s[0] < 7 ? 0.6 : 0);
const mitId = (l, off) => l.map((p, i) => ({ ...p, id: off + i }));
const RUFLISTE = mitId(RUFE, 0), MITTELISTE = mitId(MITTE, 100), SCHLUSSLISTE = mitId(SCHLUSS, 300);
const fuell = (t, L) => t.replace('{gabe}', L.g);
export const silbenZahl = (text) => zerlege(text).filter((x) => x.silbe).length;
const sekunden = (text) => zeilenZeit(zerlege(text)) + 0.18;

// Wahl für die Andacht Nr. nr; die Kette läuft von Anfang an, damit zwei aufeinander folgende Andachten nie dieselben Paare haben
function runde(L, saat, vid, nr, vor, dauer = DAUER) {
  // Anruf und Schluss werden weniger streng nach Besonderheit gewählt (0,3 statt 0,9), damit nicht stets dieselben wenigen erscheinen
  const rang = (liste, k, aus, sp = 0.9) => liste.filter((p) => passt(p, L) && !aus.has(p.id)).map((p) => ({ p, w: (0.15 + streu(saat, vid, nr, p.id, k)) * (1 + spez(p) * sp) * (p.g && L.g ? 2 : 1) })).sort((a, b) => b.w - a.w || a.p.id - b.p.id);
  const ruf = rang(RUFLISTE, 1, vor, 0.3)[0]?.p || RUFLISTE[9];
  const mw = rang(MITTELISTE, 2, vor).slice(0, 12); for (const p of MITTELISTE) if (mw.length < 2 && !mw.some((x) => x.p === p)) mw.push({ p, w: 0 });      // Notfall: nie weniger als zwei Paare
  const budget = (dauer - 1.6) * 1.3, si = mw.map((x) => sekunden(fuell(x.p.vor, L)) + sekunden(fuell(x.p.chor, L)));
  const schluss = rang(SCHLUSSLISTE, 3, vor, 0.3)[0]?.p || SCHLUSSLISTE[9];
  let n = 3 + Math.floor(streu(saat, vid, nr, 77) * 3);                          // 3 bis 5 Paare, das Anrufpaar zählt mit
  let sek = sekunden(fuell(ruf.vor, L)) + sekunden(fuell(ruf.chor, L)) + sekunden(schluss.chor);
  // Zwei Paare aus der Mitte sind Pflicht: das höchstbewertete Paar, das mit dem Anruf und dem Schluss in die Zeit passt (so bleibt das Sprechtempo natürlich, ohne dass kurze Paare bevorzugt würden)
  let best = null; for (let i = 0; i < mw.length; i++) for (let j = i + 1; j < mw.length; j++) if (sek + si[i] + si[j] <= budget && (!best || mw[i].w + mw[j].w > best.w)) best = { i, j, w: mw[i].w + mw[j].w };
  if (!best) { const o = si.map((x, i) => [x, i]).sort((x, y) => x[0] - y[0]); best = { i: Math.min(o[0][1], o[1][1]), j: Math.max(o[0][1], o[1][1]) }; }
  const paare = [ruf, mw[best.i].p, mw[best.j].p]; sek += si[best.i] + si[best.j];
  for (let k = 0; k < mw.length && paare.length < n; k++) if (k !== best.i && k !== best.j && sek + si[k] <= budget) { paare.push(mw[k].p); sek += si[k]; }
  return { paare, schluss, ids: new Set([...paare.map((p) => p.id), schluss.id]) };
}

// anbetung(sim, v) -> { zeilen: [{ wer: 'vor' | 'chor', text }], laune, paare, schluss }; verändert nichts. vermeide: Paar-Nummern, die nicht wiederkommen sollen
export function anbetung(sim, v, vermeide = [], opt = {}) {
  const L = lage(sim, v), saat = (sim.saat | 0) >>> 0, nr = Math.max(1, v.andachtNr || 1), von = Math.max(1, nr - 400);
  let vor = new Set(vermeide), r = null;
  for (let k = von; k <= nr; k++) { r = runde(L, saat, v.id | 0, k, k === nr ? new Set([...vor, ...vermeide]) : vor, opt.dauer ?? DAUER); vor = r.ids; }
  const zeilen = [];
  for (const p of r.paare) zeilen.push({ wer: 'vor', text: fuell(p.vor, L) }, { wer: 'chor', text: fuell(p.chor, L) });
  zeilen.push({ wer: 'chor', text: fuell(r.schluss.chor, L), schluss: true });
  const laune = klemme((L.b === 'g' ? 0.4 : L.b === 'l' ? 0 : -0.45) + (L.art === 'bitte' ? -0.3 : L.art === 'dank' ? 0.2 : 0.15) + (L.h ? -0.15 : 0) + (L.k ? -0.2 : 0), -1, 1);
  return { zeilen, laune, paare: r.paare.map((p) => p.id), schluss: r.schluss.id, stufe: L.st, art: L.art, bild: L.b };
}

// ---------- Silben: Text -> singbare Teile ----------
const BUCHST = /[A-Za-zÄÖÜäöüß]+|[^A-Za-zÄÖÜäöüß]+/g, VOK = 'aeiouäöüy';
const KLEIN = new Set(['der', 'die', 'das', 'den', 'dem', 'des', 'ein', 'eine', 'einen', 'und', 'ist', 'wir', 'du', 'dir', 'dich', 'mit', 'von', 'zu', 'auf', 'in', 'an', 'im', 'am', 'es', 'er', 'sie', 'uns', 'ihr', 'so', 'ob', 'wo', 'oder', 'aber', 'auch', 'nur', 'bei', 'für']);
function kerne(w) {
  const k = []; let i = 0;
  while (i < w.length) {
    const c = w[i];
    if (!VOK.includes(c) || (c === 'u' && w[i - 1] === 'q')) { i++; continue; }
    const z = w.slice(i, i + 2); let len = 1, vok = c === 'y' ? 'ü' : c;
    if (z === 'ei' || z === 'ai' || z === 'ey' || z === 'ay') { len = 2; vok = 'ei'; }
    else if (z === 'au') { len = 2; vok = 'au'; }
    else if (z === 'eu' || z === 'äu') { len = 2; vok = 'eu'; }
    else if (z === 'ie') { len = 2; vok = 'i'; }
    else if (z === 'ee' || z === 'aa' || z === 'oo') { len = 2; vok = c; }
    k.push({ a: i, e: i + len, vok }); i += len;
  }
  return k;
}
// Konsonanten zwischen zwei Kernen: Wo wird getrennt?
function schnitt(luecke) {
  if (!luecke) return 0;
  const u = []; for (let i = 0; i < luecke.length;) { const m = /^(sch|ch|ck|ph|th|pf|qu)/.exec(luecke.slice(i)); const t = m ? m[1] : luecke[i]; u.push({ t, i }); i += t.length; }
  const l = u[u.length - 1];
  if (l.t === 'ck') return l.i + 1;
  if (u.length >= 2 && u[u.length - 2].t === 's' && 'tp'.includes(l.t)) return u[u.length - 2].i;
  return u.length === 1 ? 0 : l.i;
}
function wortSilben(w) {
  const l = w.toLowerCase(), k = kerne(l); if (!k.length) return [];
  const grenzen = [0];
  for (let j = 0; j < k.length - 1; j++) grenzen.push(k[j].e + schnitt(l.slice(k[j].e, k[j + 1].a)));
  grenzen.push(w.length);
  let vorsilbe = k.length >= 3 && /^(ge|be)/.test(l) && k[0].e === 2;
  const s = k.map((n, j) => {
    const a = grenzen[j], e = grenzen[j + 1], coda = l.slice(n.e, e); let vok = n.vok;
    const schwa = vok === 'e' && n.e - n.a === 1 && ((j > 0 && j === k.length - 1 && /^(n|r|l|s|m|t|st|nd|ns)?$/.test(coda)) || (j === 0 && vorsilbe));
    if (schwa) vok = 'ə';
    return { t: w.slice(a, e), vokal: vok, an: l.slice(a, n.a), ab: coda, betont: false };
  });
  const erste = s.findIndex((x) => x.vokal !== 'ə'); if (erste >= 0 && !(s.length === 1 && KLEIN.has(l))) s[erste].betont = true;
  return s;
}
// Zerlegt einen Satz in Silben (silbe: true) und Zwischenstücke; die Stücke ergeben zusammengesetzt wieder den Text
export function zerlege(text) {
  const aus = []; let wort = 0;
  for (const m of String(text).match(BUCHST) || []) {
    if (/^[A-Za-zÄÖÜäöüß]/.test(m)) {
      const s = wortSilben(m);
      if (!s.length) { aus.push({ t: m, silbe: false }); continue; }
      s.forEach((x, i) => aus.push({ ...x, silbe: true, wort, letzte: i === s.length - 1 })); wort++;
    } else {
      const lead = /^[^\sA-Za-zÄÖÜäöüß]*/.exec(m)[0], rest = m.slice(lead.length), vor = aus[aus.length - 1];
      if (lead && vor?.silbe) { vor.t += lead; vor.pause = /[.!?:]/.test(lead) ? 0.9 : /[,;]/.test(lead) || lead.includes('…') ? 0.5 : 0; } else if (lead) aus.push({ t: lead, silbe: false });
      if (rest) aus.push({ t: rest, silbe: false });
    }
  }
  return aus;
}
export const silben = (text) => zerlege(text).filter((x) => x.silbe);
export const vokale = (text) => silben(text).map((x) => x.vokal);

// ---------- Zeitplan ----------
// Die Figuren heben beim Zeitpunkt u = 0,045 die Arme und verneigen sich bei u = 0,52 (u = (Uhr * 0,22) mod 1, siehe welt/wesen.js): alle 2,27 s ein Schlag.
// Erster Schlag nach x Sekunden, wenn die Uhr zu Beginn takt0 zeigt
export const SCHLAG = 1 / (2 * 0.22);
export const schlagZeit = (takt0, x = 0) => { const u = (takt0 + x) * 0.22; return x + Math.min(...[0.02, 0.52].map((p) => (Math.ceil(u - p - 1e-9) + p - u) / 0.22)); };
// Gewicht einer Silbe: betont lang, Schwa kurz, letzte Silbe gehalten, nach Satzzeichen eine Atempause
export const gewicht = (s, ende) => (s.betont ? 1.25 : s.vokal === 'ə' ? 0.7 : 0.95) * (ende ? 1.5 : 1) + (s.pause || 0);
const SEK = 0.165, RAND = 0.3;
export const zeilenZeit = (teile) => { const q = teile.filter((x) => x.silbe); return q.reduce((a, x, i) => a + gewicht(x, i === q.length - 1), 0) * SEK + RAND; };
// Jede Zeile bekommt Beginn (ab) und Länge in Sekunden. Passt es nicht in die Dauer, werden die Zeilen schneller gesprochen, zuletzt entfallen Paare aus der Mitte.
// opt: dauer (Standard 15), vorlauf (Sekunden Einleitung), takt0 (Uhr der Verneigung U.uZeit zu Beginn: dann beginnen Zeilen, solange Luft bleibt, beim Armheben oder beim Verneigen der Figuren)
export function zeitplan(zeilen, opt = {}) {
  const dauer = opt.dauer ?? 15, vorlauf = opt.vorlauf ?? 1.0, nachlauf = opt.nachlauf ?? 0.6;
  let l = zeilen.map((z) => ({ ...z, teile: zerlege(z.text) }));
  const roh = (z) => zeilenZeit(z.teile);
  // Paare von hinten entfernen, bis es mit höchstens 1,3-facher Geschwindigkeit passt
  const summe = (a) => a.reduce((s, z) => s + roh(z) + 0.18, 0);
  // Bei voller Dauer bleiben immer Anruf, zwei Verspaare aus der Mitte und der Schluss (7 Zeilen); nur bei kurzer Dauer (Kamera kam spät) darf es weniger sein
  const mind = opt.mind ?? (dauer >= 13.5 ? 7 : 3);
  while (l.length > mind && summe(l) / 1.3 > dauer - vorlauf - nachlauf) { const i = l.length - 2; l.splice(i - 1, 2); }
  // Mit Takt: etwas straffer sprechen, damit Zeit zum Warten auf den nächsten Schlag bleibt
  const faktor = Math.max(0.7, Math.min(opt.takt0 !== undefined ? 0.86 : 1, (dauer - vorlauf - nachlauf) / summe(l)));
  let t = vorlauf; const aus = [], frei = dauer - nachlauf, rest = l.map((z) => (roh(z) + 0.18) * faktor);
  let luft = frei - vorlauf - rest.reduce((a, b) => a + b, 0);
  // Schläge der Verneigung: Armheben bei u = 0,045 und Verneigen bei u = 0,52, also alle 2,27 s einer
  const schlag = (x) => schlagZeit(opt.takt0, x) - x;
  for (const z of l) {
    const d = roh(z) * faktor;
    if (opt.takt0 !== undefined) { const w = schlag(t); if (w <= luft) { t += w; luft -= w; } }
    aus.push({ wer: z.wer, text: z.text, schluss: !!z.schluss, ab: +t.toFixed(3), dauer: +d.toFixed(3), teile: z.teile, tempo: +(roh(z) / d).toFixed(3) }); t += d + 0.18 * faktor;
  }
  return { zeilen: aus, ende: +(t).toFixed(3), faktor: +faktor.toFixed(3) };
}
