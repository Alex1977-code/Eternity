// Wie oft wird gezeichnet? Volle Bildrate nur, wenn sich etwas bewegt oder jemand die Hand am Gerät hat. Das spart Wärme und Akku.
// Gezeichnet wird bei jedem n-ten Bild des Geräts, so bleibt die Bewegung auch bei 90 und 120 Hz gleichmäßig.
export class Bildtakt {
  constructor(finger) { this.finger = finger; this.letzt = -1e9; this.roh = 0; this.folge = []; this.geraet = 1000 / 60; this.wach = 0; }
  // Finger, Maus, Tasten: ab sofort und noch kurz danach läuft alles flüssig
  regung(t) { this.wach = t + 1500; }
  // Bildabstand des Geräts in ms, geschätzt aus dem schnellsten Viertel der letzten Abstände
  messe(t) { const d = t - this.roh; this.roh = t; if (d < 2 || d > 120) return; this.folge.push(d); if (this.folge.length < 40) return; this.geraet = this.folge.sort((a, b) => a - b)[10]; this.folge.length = 0; }
  // Gewünschte Bilder je Sekunde. s: { titel, pause, menue, flug }
  soll(t, s) { const voll = this.finger ? 60 : 1000; if (s.menue) return this.finger ? 10 : 20; if (t < this.wach || s.flug) return voll; if (s.titel) return this.finger ? 30 : 60; if (s.pause) return this.finger ? 15 : 30; return voll; }
  // Einmal je Bild des Geräts fragen. true: jetzt zeichnen. voll sagt danach, ob die volle Bildrate gilt
  darf(t, s) {
    this.messe(t); const f = this.soll(t, s), g = this.geraet, n = Math.max(1, Math.floor(1000 / f / g + 0.1)); this.voll = f >= 60;
    if (t - this.letzt < n * g - g / 2) return false; this.letzt = t; return true;
  }
}
