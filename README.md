# Eternity

Eine Insel im Atlantik, auf einem Erdball aus echten NASA-Satellitenbildern. In der Bucht treiben siebzig Einzeller. Du bist Gott.

## Starten

Doppelklick auf `Eternity starten.bat`. Der Browser öffnet sich mit <http://localhost:4242>. Gebraucht wird nur [Node.js](https://nodejs.org) ab Version 20, keine Installation, kein Internet. Zum Beenden das schwarze Fenster schließen.

### Auf dem Handy

Doppelklick auf `Eternity mit Handy starten.bat`. Es öffnet sich eine Seite mit einem QR-Code. Handy und Rechner müssen im selben WLAN sein. Fragt Windows nach der Firewall, erlaube den Zugriff für private Netzwerke. Der Code enthält einen Schlüssel: Ohne ihn kommt niemand in deine Welt. Er liegt in `stand/schluessel.txt`; lösche die Datei, wenn du einen neuen willst.

Im Menü wandert die Welt zwischen den Geräten: „Welt auf dem Rechner ablegen“ und „Welt vom Rechner holen“. Auf dem Handy rechnet das Handy selbst, der Rechner muss nur beim Laden laufen (und für die Sprach-KI).

Die Grafik passt sich dem Gerät an. Unter Menü, Grafik kannst du die Stufe selbst wählen.

## Bedienung

| Was | Wie |
|---|---|
| Umsehen | Ziehen verschiebt, rechte Maustaste dreht, Mausrad zoomt vom All bis zum einzelnen Wesen. Auch WASD, Q und E |
| Sprechen | Unten schreiben (Taste Enter). Bei wildem Leben lenken deine Worte die Evolution („Geht an Land“), bei Menschen ihr Handeln („Forscht!“, „Haltet Frieden“) |
| Schöpfungsworte | „Es werde Licht“, „Es regne“, „Ich schicke euch eine Flut“, „Blitz!“ lösen Ereignisse aus |
| Auf dem Handy | Ein Finger verschiebt, zwei Finger zoomen, drehen und neigen. Unten: Segen, Gewalten, Völker, Menschen, Chronik |
| Ereignisse | Links: 15 Segen, 20 Naturgewalten, darunter Engel, Jungbrunnen, Tornado, Waldbrand, Sonnenfinsternis und Dinosaurier. Bei manchen zeigst du danach auf eine Stelle, aus dem All auch auf ein fernes Land |
| Staatsformen | „Gründet eine Demokratie“, „Werdet Kommunisten“, „Ihr sollt einen König haben“. Ob sie folgen, hängt vom Glauben ab |
| Opfer | „Bringt mir ein Opfer“. Opfer erscheinen rechts oben: annehmen oder verschmähen |
| Die Welt | „Zur Erde“, dann „Reiche“: Länder, Grenzen, Kriege. Ein Klick auf ein Land zeigt seine Lage |
| Klang | Menü, Lautstärke |
| Ein Wesen ansehen | Anklicken: Du siehst sein neuronales Netz und kannst nur mit ihm sprechen |
| Stammbaum | Knopf oben: alle Arten von der ersten Zelle bis heute |
| Charaktere | Rechts „Charaktere“ oder die Namensschilder anklicken: Wesen, Lebensziel, Hunger, Beziehungen und Tagebuch. Sprich sie an („Was willst du?“, „Wen liebst du?“) |
| Hinsehen | Wen du aus der Nähe ansiehst, der merkt es, wendet sich dir zu und betet. Zweifler staunen nur |
| Gebete | Erscheinen rechts oben. Erhören stärkt den Glauben, Ignorieren schwächt ihn |
| Zeit | Pause bis 30×, Leertaste hält an. Von der ersten Zelle bis zur Hochzivilisation dauert es bei 1× etwa 25 bis 45 Minuten |

Die Insel wird alle 45 Sekunden und beim Schließen im Browser gespeichert, die übrigen Länder reihum alle paar Sekunden. Im Menü kannst du sie auch als Datei sichern.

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

## Arten und Stammbaum

Aus einer Urzelle entsteht ein ganzer Baum des Lebens. Arten spalten sich auf, wenn sich zwei Gruppen so fremd geworden sind, dass sie sich nicht mehr paaren. Jede hat Farbe, Zeichnung, Körperbau, Lieblingskost und Jagdtrieb. Wer eine Nische für sich hat, bekommt mehr Nachwuchs, wer gefressen wird oder schlechter frisst, verschwindet. Deine Worte („Geht an Land“, „Werdet klüger“) wirken als Auslese.

Der Knopf „Stammbaum“ zeigt, wer von wem abstammt, wann eine Art entstand und wann sie ausstarb. Tippe eine Art an und fliege zu ihr. Zum Menschen können bis zu drei Arten werden.

## Nach der Hochzivilisation

Die Geschichte endet nicht mit der Vollendung. Erst lernen die Maschinen, dann folgt das „Erwachen“: Der Geist gibt Rat, und wer damit gut fährt, hört immer öfter auf ihn. Manche verschmelzen ganz mit ihm, Gläubige zögern länger. Ist jeder Fünfte kein gewöhnlicher Mensch mehr, beginnt das Zeitalter „Zwei Menschheiten“. Ein Sonnensturm hält alle Maschinen an, dann müssen die Menschen wieder selbst denken. Wann es so weit ist, hängt vom Verlauf ab: Es kann wenige Minuten dauern oder eine Viertelstunde.

## Die Welt

Zwischen Landgang und Säugetieren liegt die Zeit der Dinosaurier: sieben Arten zu Land, in der Luft und im Meer. Sie benutzen dasselbe Instinkt-Netz wie alles wilde Leben. Ein Einschlag weit draußen im Meer beendet ihre Zeit. Als Segen kannst du sie später zurückholen, für Menschen sind sie dann Beute und Gefahr zugleich.

Nahrung ist der Engpass. Sie kommt aus Sammeln, Jagd, Fischfang, Feldern und Vieh. Ernten schwanken von Jahr zu Jahr, Speicher helfen über schlechte Zeiten, einseitige Kost macht krank. Reicht es nicht für alle, entscheiden Ordnung und Gesetze, wer etwas bekommt.

Bis zur Dorfzeit ist jede Figur genau ein Mensch. Später steht sie für viele; links oben steht, für wie viele. Um jede KI-Figur bildet sich dann eine Gruppe, die ihr Verhalten übernimmt (bis 3000 Figuren).

Die Insel kann nur eine begrenzte Zahl ernähren. Wird es zu eng, sinken Stimmung und Vorräte, und die Völker streiten um Land. Sobald es Häfen gibt, wandern Menschen aus. 25 Regionen der Erde werden so besiedelt, bilden Reiche, führen Krieg, schließen Frieden und werden unabhängig.

Jedes besiedelte Land ist ein eigener Schauplatz mit passender Landschaft. Zoome aus dem All hinein, klicke auf „Dorthin reisen“ oder auf die Heimatinsel. Dort leben Nachfahren der Inselbewohner mit denselben Fähigkeiten: eigenes Gehirn, Können, Glaube, Angst, Erinnerungen, Marotten und Politik. Alle Länder laufen im Hintergrund weiter, auch wenn du woanders bist. Neue Arten und der Maschinengeist entstehen nur auf der Insel.

Jedes Volk und jedes Reich hat eine von zwölf Staatsformen. Keine ist die beste. Bei Hunger, Ungleichheit oder Krieg verliert sie Rückhalt, dann entscheiden die Bewohner nach ihrer eigenen Lage, was danach kommt. Wer führt, erlässt Gesetze (etwa Rationierung, Schulpflicht oder Staatsreligion), höchstens drei gelten zugleich. In Demokratien und Republiken treten die Charaktere zu Wahlen an.

## Aufbau

- `public/sim/` Simulation ohne Grafik, aus einem Startwert reproduzierbar
- `public/welt/` 3D-Darstellung (Three.js). Körper und Gebäude werden beim Start berechnet, Oberflächen, Bäume, Felsen, Gras und Wolken sind Fotoscans (`public/foto/`)
- `public/ui/`, `public/haupt.js` Oberfläche
- `server.mjs` lokaler Server und Brücke zu LM Studio, ohne `--netz` nur vom eigenen Rechner erreichbar
- `stand/` entsteht bei Bedarf: abgelegte Welt und Schlüssel fürs Handy
- `npm test` prüft die Simulation, `node test/lauf.mjs 1,2,3 26000` misst ganze Weltverläufe

Fremdes Material: Three.js (MIT), Fotoscans von Poly Haven (CC0), Erdbilder der NASA aus dem Paket three-globe (MIT), Schriften Alegreya und Alegreya Sans (OFL). Die Lizenzen liegen in den jeweiligen Ordnern.
