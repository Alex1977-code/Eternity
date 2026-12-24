// Tempo der Menschen, Einheiten je Takt. Ohne weitere Abhängigkeit, damit jeder Baustein es lesen kann.
import { G } from './gene.js';

// Gehen ist am Gangwerk bemessen (welt/gang.js): Eine Figur ist aus der Nähe 0,9 Einheiten groß, zügiges Gehen sind 0,9 Körperlängen je Sekunde,
// also 0,08 je Takt. Aus der Ferne zeichnet das Bild die Figuren größer, dann ist dasselbe Tempo ein gemütlicher Gang. Gerannt wird nur, wenn es eilt:
// auf der Flucht, zu Hilfe, im Kampf, auf der Jagd und auf dem Heimweg aus der Ferne (volk.js). Rennen ist so schnell wie früher alles Gehen, damit jeder
// einer Gefahr entkommt wie zuvor. Weil Gehen dreimal so lange dauert, liegt der Alltag jetzt nah am eigenen Haus (tagesablauf.js: umsHaus, volk.js: zielFuer)
export const GEHEN = 0.08, RENNEN = 0.2;
export const gehtempo = (w) => (GEHEN + w.gene[G.MUSKEL] * 0.012) * (w.krank ? 0.7 : 1);
export const renntempo = (w) => (RENNEN + w.gene[G.MUSKEL] * 0.1) * (w.krank ? 0.5 : 1);
// Wer es eilig hat, aber nicht rennt (zu spät auf dem Heimweg), geht mit langen Schritten: aus der Nähe ein leichter Trab, aus Spielentfernung zügiges Gehen
export const eiltempo = (w) => gehtempo(w) * 1.5;
// So viel länger als im Laufschritt dauert ein Weg im Gehen. Damit rechnet, wer Wegzeit anrechnet oder fragt, ob ein Ziel zu weit ist
export const WEGDAUER = (RENNEN + 0.05) / (GEHEN + 0.006);
// So weit liegt, was vom Ort aus zu Fuß erreichbar ist: Werkstatt, Schule oder Tempel des Nachbarorts. Wer weiter weg wohnt, hat einen anderen Beruf
export const ERREICHBAR = 30 / WEGDAUER;
