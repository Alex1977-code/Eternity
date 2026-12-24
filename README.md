# Eternity

Eine Insel im Atlantik, auf einem Erdball aus echten NASA-Satellitenbildern. In der Bucht treiben siebzig Einzeller. Du bist Gott.

## Starten

Doppelklick auf `Eternity starten.bat`. Der Browser öffnet sich mit <http://localhost:4242>. Gebraucht wird nur [Node.js](https://nodejs.org) ab Version 20, keine Installation, kein Internet. Zum Beenden das schwarze Fenster schließen.

### Als Programm

`Eternity.exe` hat ein eigenes Fenster und braucht weder Browser noch Node.js. `node app/baue.mjs --exe` baut sie nach `app/fertig/`.

### Als Handy-App

`Eternity Handy-App bauen.bat` erzeugt eine Android-App, die ohne Rechner und ohne Internet läuft, und eine Web-App für das iPhone. Die Web-App lässt sich auch am Rechner als eigenes Programm installieren, wenn sie unter einer https-Adresse liegt. Die Anleitung steht in [app/LIESMICH.md](app/LIESMICH.md).

### Im Browser des Handys

Doppelklick auf `Eternity mit Handy starten.bat`. Es öffnet sich eine Seite mit einem QR-Code. Handy und Rechner müssen im selben WLAN sein. Fragt Windows nach der Firewall, erlaube den Zugriff für private Netzwerke. Der Code enthält einen Schlüssel: Ohne ihn kommt niemand in deine Welt. Er liegt in `stand/schluessel.txt`; lösche die Datei, wenn du einen neuen willst.

Im Menü wandert die Welt zwischen den Geräten: „Welt auf dem Rechner ablegen“ und „Welt vom Rechner holen“. Auf dem Handy rechnet das Handy selbst, der Rechner muss nur beim Laden laufen (und für die Sprach-KI).

Die Grafik passt sich dem Gerät an. Unter Menü, Grafik kannst du die Stufe selbst wählen und Blitze und Wackeln dämpfen. Beim allerersten Start bereitet das Gerät die Grafik vor, das dauert etwas länger.

## Bedienung

| Was | Wie |
|---|---|
| Umsehen | Ziehen verschiebt, rechte Maustaste dreht, Mausrad zoomt vom All bis zum einzelnen Wesen. Auch WASD, Q und E |
| Sprechen | Unten schreiben (Taste Enter). Bei wildem Leben lenken deine Worte die Evolution („Geht an Land“), bei Menschen ihr Handeln („Forscht!“, „Haltet Frieden“) |
| Schöpfungsworte | „Es werde Licht“, „Es regne“, „Ich schicke euch eine Flut“, „Blitz!“ lösen Ereignisse aus. „Genug Regen!“ beendet sie, „Ich heile euch“ hilft |
| Auf dem Handy | Ein Finger verschiebt, zwei Finger zoomen, drehen und neigen. Unten: Taten, Völker, Menschen, Chronik |
| Taten | Links in vier Gruppen: Segen, Gewalten, Natur und Wille. Bei manchen zeigst du danach auf eine Stelle, eine Figur oder ein Volk. Viele gehen auch mit Worten („Nordlicht!“, „Ich gebiete euch: Teilt euer Essen“) |
| Göttlicher Wille | Gebote, Propheten, Träume, Liebe, Wanderungen, eine Tierart erwählen. Wer dir glaubt, folgt; andere legen es aus oder brechen es heimlich. Zu viel Lenkung macht Murren, der Freie Wille lässt sie aufblühen |
| Staatsformen | „Gründet eine Demokratie“, „Werdet Kommunisten“, „Ihr sollt einen König haben“. Ob sie folgen, hängt vom Glauben ab |
| Opfer | „Bringt mir ein Opfer“. Opfer erscheinen rechts oben: annehmen oder verschmähen |
| Die Welt | „Zur Erde“, dann „Reiche“: Länder, Grenzen, Kriege. Ein Klick auf ein Land zeigt seine Lage |
| Klang | Menü, Lautstärke. Der Schalter „Gesprochener Chor“ gilt für die Andacht, „Bewohner sprechen“ für die Sprechblasen, „Erhabene Musik“ für das Heranzoomen |
| Ein Wesen ansehen | Anklicken: Du siehst, was es gerade tut, seinen Tagesplan, Charakter, Stärken, Schwächen, Vorlieben, Meinungen, Beziehungen und sein neuronales Netz. Du kannst auch nur mit ihm sprechen |
| Stammbaum | Knopf oben: alle Arten von der ersten Zelle bis heute |
| Bewohner | Rechts „Bewohner“: alle Figuren mit Suche und Filtern, zum Beispiel Verliebte, Zerstrittene oder Nachteulen. Berühmte Charaktere tragen Namensschilder und haben ein Lebensziel und ein Tagebuch |
| Zufälle | Brennt es oder geht ein Schiff unter, fliegt „Hinsehen“ dich hin. Abschaltbar im Menü |
| Hinsehen | Wen du aus der Nähe ansiehst, der merkt es, wendet sich dir zu und betet. Zweifler staunen nur |
| Gebete | Erscheinen rechts oben. Erhören stärkt den Glauben, Ignorieren schwächt ihn |
| Zeit | Pause bis 30×, Leertaste hält an. Schafft das Gerät ein Tempo nicht ganz, steht darunter, wie viel es schafft. Von der ersten Zelle bis zur Hochzivilisation dauert es bei 1× etwa 30 bis 45 Minuten. Ein Tag auf der Insel dauert 48 Sekunden |

Die Insel wird alle 45 Sekunden und beim Schließen im Browser gespeichert, die übrigen Länder reihum alle paar Sekunden. Im Menü kannst du sie auch als Datei sichern. Beginnst du eine neue Welt, bleibt die vorige erhalten: Im Menü holst du sie zurück. Eine Welt aus einer älteren Fassung zieht um, eine unveränderte Kopie davon lässt sich dort als Datei sichern. Solange das Menü offen ist, steht die Zeit.

## Die KI

1. **Instinkt-Netz:** Jedes Wesen hat ein eigenes neuronales Netz (536 Gewichte). Bei Tieren und Sauriern steuert es jede Bewegung, bei Menschen die Flucht vor Gefahr. Es lernt auf drei Wegen:
   - Auslese: Wer gut frisst und entkommt, vererbt sein Netz mit kleinen Mutationen.
   - Reflex als Lehrer: Der angeborene Fluchtreflex zeigt dem Netz, was richtig wäre, und tritt zurück, sobald es das selbst kann. Junge üben beim Fangenspielen. Der Balken „Flieht selbst“ im Steckbrief zeigt, wie weit ein Wesen ist.
   - Abschauen: Tiere mit Gehirn lernen von Artgenossen, die besser satt werden. Einzeller haben nur die Auslese.
2. **Kultur-Netz:** Menschen wählen damit, was sie tun. Es lernt im Leben durch Erfolg (REINFORCE), durch Nachahmung und durch Geschichten am Feuer, in denen das Volk seine besten Erfahrungen weitergibt.
   Jeder Mensch hat eigene Talente, Können, das durch Übung wächst, eigenen Glauben, Angst und Erinnerungen, die er weitererzählt. Berufe entstehen so von selbst.
   Die Gedankenblasen zeigen den echten Grund einer Entscheidung: Das Programm lässt jede Eingabe des Netzes einmal weg und prüft, welche den Ausschlag gab.
3. **Charaktere:** Aus der Menge treten einzelne Menschen hervor: Anführer, Propheten, Forscher, Krieger, Heiler, Rebellen. Sie haben sechs Wesenszüge, ein Lebensziel, Freunde, Rivalen, große Lieben und ein Tagebuch. Ihr Wille färbt ihr Kultur-Netz, und sie fassen Entschlüsse, die ihr Volk verändern: Frieden stiften, predigen, erfinden, nach der Macht greifen. Stirbt jemand, führt ein Nachfolger das Werk fort.
   Hunger hat Vorrang: Mit leerem Bauch entscheiden sie fast nur noch über Essen. Je nach Wesen teilen, horten, jagen, tauschen, plündern sie oder wandern aus.
4. **Maschinengeist:** Nach der Vollendung bauen die Menschen denkende Maschinen. Ein einziges Netz (798 Gewichte) steuert alle Maschinenkörper und lernt aus jeder Tat auf der Insel. Es erwacht erst, wenn es nachweislich vorhersagen kann, was sich lohnt, und besser handelt als die Menschen.
5. **Sprach-KI (freiwillig):** Läuft in LM Studio ein lokales Modell, wähle es im Menü aus. Dann formuliert es die Antworten der Bewohner, und die Charaktere entscheiden damit selbst, was sie tun und warum (im Menü abschaltbar). Ohne Modell gibt es feste Sätze. Andere Adresse als `http://127.0.0.1:1234`: Umgebungsvariable `LMSTUDIO_URL`.

Was feste Regeln bleiben: der Weg zu einem gewählten Ziel, Andacht und Blickkontakt, Wetter, Wirtschaft und Kriege. Die Entschlüsse der Charaktere folgen einer Formel aus Wesen und Lage, außer du schaltest die Sprach-KI ein.

## Jedes Wesen ist eines

Jede Figur, die du siehst, ist genau ein Lebewesen mit eigenem Netz, eigenem Namen und eigenem Charakter. Auf der Insel leben bis zu etwa 660 Menschen, in jedem Land bis zu etwa 240, dazu die Tiere. Die Weltbevölkerung ist die Statistik der Kontinente.

- **Tagesablauf:** Menschen stehen auf, essen, arbeiten, gehen ihren Vorlieben nach, besuchen Freunde und schlafen im eigenen Haus. Tiere sind je nach Art am Tag, in der Nacht oder in der Dämmerung wach. Der Plan ist nur eine Neigung, das Netz entscheidet. Not, Gefahr und deine Worte gehen vor.
- **Charakter:** teils geerbt, teils erlebt. Er verändert, wie fleißig, mutig oder gesellig jemand ist, was gut gelingt und welche Meinung jemand über dich, die Führung oder die Nachbarn hat.
- **Beziehungen:** Figuren befreunden, verlieben, streiten, versöhnen und trennen sich. Kinder stammen meist von Paaren. Für Hausbau, Jagd oder ein Fest tun sich Gruppen zusammen.
- **Umwelt:** Auf dasselbe Feuer hin hilft die eine Figur, die nächste flieht, die dritte schaut zu. Wer mit dem Helfen gute Erfahrungen macht, hilft öfter.

## Zufälle und Naturschauspiele

Überall geschehen Zufälle: Hausbrände, Schiffbrüche, Unfälle, Flugzeugabstürze, aber auch Schatzfunde, verlorene Kinder und fallende Torten. Wie es ausgeht, hängt davon ab, wer hilft. Du kannst eingreifen: Regen löscht, Heilung und Engel retten.

Am Himmel und auf der Insel zeigen sich Naturschauspiele wie Nordlicht, Komet, Meeresleuchten oder Geysire, alle paar Minuten eines von selbst, passend zu Wetter und Tageszeit.

Wenn ein Volk dich anbetet, erklingt eine eigene Melodie, je nach Zeit mit Flöte und Trommel, Leier, Harfe und Orgel, Orchester, E-Piano und Gitarre, Synthesizern mit Echo oder Glasklängen. Die Gebete dauern bei 1× 11 Sekunden, der Chor singt gut vier Sekunden länger: Ein Vorsänger ruft, der Chor antwortet, zwei Verspaare aus der Mitte folgen (manchmal mehr), und alle singen den Schluss über dem Schlussakkord, bevor die Musik weich ausklingt. Der Text steht im Bild. Die Worte sprechen die deutschen Stimmen deines Geräts.

Auch außerhalb der Andacht wird es von Nahem feierlich: Chor ohne Worte, Streicher, Harfe und eine Leitstimme, die zum Zeitalter passt. Die Weisen rechnet das Spiel selbst, jede einmal im Hintergrund, danach spielt es sie nur noch ab. Was in den Sprechblasen steht, sagen die Bewohner hörbar, immer nur einer auf einmal, bei einfachem Tempo. Umgebung, Musik und Chor treten dann zurück.

## Arten und Stammbaum

Aus einer Urzelle entsteht ein ganzer Baum des Lebens. Niemand wird fertig in die Welt gesetzt: Quallen, Kraken, Haie, Saurier, Vögel und Wale stammen durch Geburt, Mutation und Auslese von den ersten Einzellern ab. Ist eine Lebensweise frei, zieht es den Nachwuchs lebender Verwandter dorthin, und es überlebt, wer besser hineinpasst. Arten spalten sich auf, wenn sich zwei Gruppen so fremd geworden sind, dass sie sich nicht mehr paaren. Jede hat Farbe, Zeichnung, Körperbau, Lieblingskost und Jagdtrieb. Wer eine Nische für sich hat, bekommt mehr Nachwuchs, wer gefressen wird oder schlechter frisst, verschwindet. Deine Worte („Geht an Land“, „Werdet klüger“) wirken als Auslese.

Der Knopf „Stammbaum“ zeigt, wer von wem abstammt, wann eine Art entstand und wann sie ausstarb. Tippe eine Art an und fliege zu ihr. Zum Menschen können bis zu drei Arten werden.

## Nach der Hochzivilisation

Die Geschichte endet nicht mit der Vollendung. Erst lernen die Maschinen, dann folgt das „Erwachen“: Der Geist gibt Rat, und wer damit gut fährt, hört immer öfter auf ihn. Manche verschmelzen ganz mit ihm, Gläubige zögern länger. Ist jeder Fünfte kein gewöhnlicher Mensch mehr, beginnt das Zeitalter „Zwei Menschheiten“. Ein Sonnensturm hält alle Maschinen an, dann müssen die Menschen wieder selbst denken. Wann es so weit ist, hängt vom Verlauf ab: Es kann wenige Minuten dauern oder eine Viertelstunde.

## Die Welt

Zwischen Landgang und Säugetieren liegt die Zeit der Dinosaurier: Aus Echsen werden über Generationen Riesen zu Land, in der Luft und im Meer, aus kleinen Raptoren die ersten Vögel. Ein Einschlag weit draußen im Meer beendet ihre Zeit. Vögel, Haie, Kraken, Quallen und Schildkröten überleben, und aus einer kleinen Pelztierlinie werden die Säugetiere, von denen einige als Wale ins Meer zurückgehen. Als Segen kannst du fertige Saurier später zurückholen, für Menschen sind sie dann Beute und Gefahr zugleich.

Nahrung ist der Engpass. Sie kommt aus Sammeln, Jagd, Fischfang, Feldern und Vieh. Ernten schwanken von Jahr zu Jahr, Speicher helfen über schlechte Zeiten, einseitige Kost macht krank. Ab dem Ackerbau kommt immer mehr vom Feld und aus dem Stall, ab der Moderne auch aus dem Gewächshaus. In Hungerjahren trägt das Feld kaum, das Wild zieht fort, und manchmal folgt ein zweites mageres Jahr. Dann sterben Menschen, zuerst die Alten und Kranken. Regen mildert die Not, Manna füllt die Vorräte, und eine reiche Ernte beendet das Hungerjahr. Hilft niemand, kann ein Volk ganz aussterben, auch das letzte der Insel. Dann wird es still, bis sich aus den Tieren eine neue Menschheit aufrichtet und die Ruinen findet. Reicht es nicht für alle, entscheiden Ordnung und Gesetze, wer etwas bekommt.

Jedes Volk gründet mehrere Orte: Wen Neugier, Enge oder Hunger packt, der zieht mit Freunden los und sucht sich Ufer, Acker, Wald, Berg, Handelsweg oder heiligen Ort. Jeder Ort wächst nach eigenem Grundriss und behält seinen alten Kern. Nachbarorte können zu einer Stadt zusammenwachsen, ferne Orte selten eigenständig werden. Wer zu wenige ist, schließt sich den Nachbarn an. Erlischt ein Volk, stehen seine Häuser als Ruinen da.

Die Insel kann nur eine begrenzte Zahl ernähren. Wird es zu eng, sinken Stimmung und Vorräte, und die Völker streiten um Land. Sobald es Häfen gibt, wandern Menschen aus. 25 Regionen der Erde werden so besiedelt, bilden Reiche, führen Krieg, schließen Frieden und werden unabhängig. Jeder Krieg zählt seine eigenen Toten. Die Weltbevölkerung wächst bis auf gut zehn Milliarden, mehr gibt die Erde nicht her.

Jedes besiedelte Land ist ein eigener Schauplatz mit passender Landschaft. Zoome aus dem All hinein, klicke auf „Dorthin reisen“ oder auf die Heimatinsel. Dort leben Nachfahren der Inselbewohner mit denselben Fähigkeiten: eigenes Gehirn, Können, Glaube, Angst, Erinnerungen, Marotten und Politik. Alle Länder laufen im Hintergrund weiter, auch wenn du woanders bist. Neue Arten und der Maschinengeist entstehen nur auf der Insel.

Jedes Volk und jedes Reich hat eine von zwölf Staatsformen. Keine ist die beste. Bei Hunger, Ungleichheit oder Krieg verliert sie Rückhalt, dann entscheiden die Bewohner nach ihrer eigenen Lage, was danach kommt. Wer führt, erlässt Gesetze (etwa Rationierung, Schulpflicht oder Staatsreligion), höchstens drei gelten zugleich. In Demokratien und Republiken treten die Charaktere zu Wahlen an.

## Aufbau

- `public/sim/` Simulation ohne Grafik, aus einem Startwert reproduzierbar
- `public/welt/` 3D-Darstellung (Three.js). Körper und Gebäude werden beim Start berechnet, Oberflächen, Bäume, Felsen, Gras und Wolken sind Fotoscans (`public/foto/`)
- `public/ui/`, `public/haupt.js` Oberfläche
- `server.mjs` lokaler Server und Brücke zu LM Studio, ohne `--netz` nur vom eigenen Rechner erreichbar
- `stand/` entsteht bei Bedarf: abgelegte Welt und Schlüssel fürs Handy
- `app/` baut die Handy-App, `app/LIESMICH.md` erklärt sie
- `npm test` prüft Simulation und Darstellung (dauert eine Weile), `node test/lauf.mjs 1,2,3 26000` misst ganze Weltverläufe

Fremdes Material: Three.js (MIT), Fotoscans von Poly Haven (CC0), Erdbilder der NASA aus dem Paket three-globe (MIT), Schriften Alegreya und Alegreya Sans (OFL). Die Lizenzen liegen in den jeweiligen Ordnern.
