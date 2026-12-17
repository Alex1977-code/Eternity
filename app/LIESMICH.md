# Eternity als App

Für den **Windows-Rechner** gibt es `Eternity.exe`: ein Programm mit eigenem Fenster, ohne Browser und ohne Installation. Doppelklick genügt. F11 schaltet auf Vollbild, beim Schließen wird gespeichert. Die Sprach-KI über LM Studio geht auch hier. Die Welten liegen in `%LOCALAPPDATA%\Eternity`, ein Austausch der Exe lässt sie unberührt. Gibst du die Exe weiter, warnt Windows beim ersten Start vor einem unbekannten Herausgeber: „Weitere Informationen“, dann „Trotzdem ausführen“. Gebaut wird sie unter Windows mit `node app/baue.mjs --exe`.

Der Rest dieser Anleitung gilt für das Handy.

Es gibt zwei Wege: eine richtige Android-App und eine Web-App für das iPhone. Die Web-App läuft auch auf jedem anderen Gerät.
Beide spielen ohne Rechner und ohne Internet. Alles bleibt auf dem Handy, es wird nichts verschickt.

## 1. Bauen

Doppelklick auf **Eternity Handy-App bauen.bat**. Das dauert unter einer Minute. Danach liegt in `app/fertig/`:

- `Eternity.exe` für Windows 10 und 11
- `Eternity.apk` für Android (ab Android 8)
- `web` für das iPhone und alle anderen Geräte

Nach jeder Änderung am Spiel einfach noch einmal bauen. Für die Android-App braucht der Rechner die Android-Werkzeuge. Sie stecken in Unity („Android Build Support“) oder in Android Studio und werden von selbst gefunden.

**Wichtig:** Beim ersten Mal entsteht der Ordner `app/schluessel/`. Mit diesem Schlüssel ist deine App unterschrieben. Kopiere den Ordner an einen sicheren Ort. Geht er verloren, kannst du die App auf dem Handy nicht mehr aktualisieren, sondern nur löschen und neu installieren.

## 2. Auf das Android-Handy bringen

Such dir einen Weg aus:

- **USB-Kabel:** Handy anschließen, auf dem Handy „Dateiübertragung“ wählen, `Eternity.apk` in den Ordner „Download“ kopieren.
- **WLAN vom eigenen Rechner:** „Eternity mit Handy starten.bat“ öffnen und den QR-Code mit dem Handy scannen. Unter dem Titel steht dann „Als Android-App herunterladen“.
- **Irgendwie schicken:** zum Beispiel über Quick Share oder einen USB-Stick.

Dann auf dem Handy die Datei antippen. Android fragt beim ersten Mal nach:

1. „Unbekannte Apps installieren“ für den Browser oder den Dateimanager erlauben. Das kannst du danach wieder ausschalten.
2. Meldet Play Protect eine unbekannte App, dann liegt das daran, dass sie nicht aus dem Play Store kommt. Tippe auf „Weitere Details“ und „Trotzdem installieren“. Je nach Handy heißen die Punkte etwas anders.

Die App darf nur vibrieren. Auf das Internet kann sie gar nicht zugreifen.

## 3. Auf das iPhone bringen

Apple erlaubt keine Apps aus eigener Hand ohne Entwicklerkonto. Deshalb läuft Eternity dort als Web-App. Dafür muss der Ordner `app/fertig/web` einmal unter einer **https-Adresse** liegen. Das WLAN zu Hause genügt nicht. Möglichkeiten sind zum Beispiel:

- eigener Webspace: den Inhalt von `web` hochladen, auch in einen Unterordner
- Dienste für einfache Webseiten wie GitHub Pages, Netlify oder Cloudflare Pages (siehe unten)

Wer die Adresse kennt, kann das Spiel dann öffnen. Deine Welt sieht niemand, sie liegt nur auf deinem Gerät. Das Bauen lädt nichts hoch, das entscheidest und machst du selbst.

Dann auf dem iPhone:

1. Die Adresse in **Safari** öffnen (ab iOS 15, besser iOS 17).
2. „Teilen“ antippen, dann „Zum Home-Bildschirm“.
3. Eternity über das neue Symbol starten und warten, bis im Menü unten „Spielt auch ohne Internet“ steht.

Beginne deine Welt erst in der App vom Home-Bildschirm. Das iPhone trennt ihren Speicher von dem in Safari. Hörst du nichts, schau nach dem Stummschalter.

### Mit Cloudflare: eine Adresse für iPhone, Android und Rechner

1. Auf <https://dash.cloudflare.com> anmelden (ein kostenloses Konto genügt).
2. „Workers & Pages“ öffnen, dort Pages wählen und Dateien direkt hochladen. Ein Name wie `eternity` ergibt die Adresse `eternity.pages.dev`, falls er noch frei ist.
3. Den **Ordner** `app/fertig/web` in das Feld ziehen und veröffentlichen.

Für eine neue Fassung neu bauen und den Ordner im **selben** Projekt noch einmal hochladen. Alle Geräte bieten dann „Neue Fassung laden“ an.

Auf dem **Rechner** die Adresse in Chrome oder Edge öffnen und „Als App installieren“ anklicken. Eternity bekommt ein eigenes Fenster und ein Symbol im Startmenü und läuft ohne Internet. Die Sprach-KI gibt es nur in der Fassung mit „Eternity starten.bat“. Die Welten der beiden Fassungen sind getrennt, Abschnitt 5 zeigt, wie du sie mitnimmst.

## 4. Aktualisieren, ohne die Welt zu verlieren

- **Android:** neu bauen und die neue `Eternity.apk` über die alte installieren. Nicht vorher löschen! Die Welt bleibt erhalten.
- **iPhone:** den neuen Inhalt von `web` an dieselbe Adresse hochladen. Beim nächsten Start mit Internet erscheint „Neue Fassung laden“. Bei einer anderen Adresse beginnt ein neuer, leerer Speicher.

Sichere vorher zur Vorsicht: Menü → „Als Datei sichern“. Löschst du die App, ist die Welt darin weg. Auch das iPhone räumt Web-Apps auf, wenn der Speicher knapp ist.

## 5. Die Welt zwischen Rechner und Handy mitnehmen

1. Wo die Welt jetzt ist: Menü → „Als Datei sichern“.
2. Die Datei `eternity-….json` übertragen (Kabel, Quick Share, AirDrop, iCloud Drive oder ein anderer Weg).
3. Am Ziel: Eternity starten, Menü → „Datei laden“.

Sprach-KI und der Austausch über den QR-Code brauchen den Rechner und fehlen deshalb in der App.

## Wenn etwas hakt

- **„Webansicht zu alt“:** im Play Store „Android System WebView“ und Chrome aktualisieren.
- **Ruckelt:** Menü → Grafik → „Sparsam“.
- **„App nicht installiert“:** Die alte App stammt von einem anderen Schlüssel. Welt als Datei sichern, App löschen, neu installieren, Welt laden.

## Für Neugierige

`node app/baue.mjs --web` baut nur die Web-App, `--apk` nur Android, `--exe` nur Windows. `node --test test/app.test.js` prüft beides.
Der Offline-Speicher der Web-App ist auf dem eigenen Rechner absichtlich aus. Zum Ausprobieren hilft `?sw=an` hinter der Adresse, `?sw=aus` schaltet ihn ab.
