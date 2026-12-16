// Zwei kleine neuronale Netze:
//  1. Instinkt: steuert jede Bewegung der Tiere und die Flucht der Menschen. Lernt durch Auslese über Generationen
//     und im Leben: der angeborene Reflex ist Lehrer, Junge spielen Fangen, und alle schauen von Erfolgreicheren ab.
//  2. Kultur: wählt bei Menschen die Tätigkeit. Lernt IM LEBEN durch Belohnung (REINFORCE)
//     und durch Nachahmung erfolgreicher Nachbarn.
export const EIN = 24, VERDECKT = 16, AUS = 8;
export const INSTINKT = (EIN + 1) * VERDECKT + (VERDECKT + 1) * AUS;
export const K_EIN = 20, K_VERDECKT = 8, K_AUS = 6;
export const KULTUR = (K_EIN + 1) * K_VERDECKT + (K_VERDECKT + 1) * K_AUS;

export function zufallsNetz(n, z, staerke = 1) {
  const w = new Float32Array(n);
  for (let i = 0; i < n; i++) w[i] = z.normal() * staerke;
  return w;
}

// verdeckt und aus werden vom Aufrufer gestellt, damit pro Schritt kein Speicher anfällt
// In vier Spuren summiert: So rechnet der Prozessor vier Verbindungen zugleich
export function denke(w, ein, verdeckt, aus) {
  const nE = ein.length, nV = verdeckt.length, nA = aus.length;
  let k = 0;
  for (let v = 0; v < nV; v++) {
    let s = w[k++], a = 0, b = 0, c = 0, e = 0;
    for (; e + 3 < nE; e += 4, k += 4) { s += w[k] * ein[e]; a += w[k + 1] * ein[e + 1]; b += w[k + 2] * ein[e + 2]; c += w[k + 3] * ein[e + 3]; }
    for (; e < nE; e++) s += w[k++] * ein[e];
    verdeckt[v] = th(s + a + b + c);
  }
  for (let o = 0; o < nA; o++) {
    let s = w[k++], a = 0, b = 0, c = 0, v = 0;
    for (; v + 3 < nV; v += 4, k += 4) { s += w[k] * verdeckt[v]; a += w[k + 1] * verdeckt[v + 1]; b += w[k + 2] * verdeckt[v + 2]; c += w[k + 3] * verdeckt[v + 3]; }
    for (; v < nV; v++) s += w[k++] * verdeckt[v];
    aus[o] = s + a + b + c;
  }
  return aus;
}

export function softmax(werte, ziel) {
  let m = -Infinity, s = 0;
  for (const x of werte) if (x > m) m = x;
  for (let i = 0; i < werte.length; i++) s += (ziel[i] = Math.exp(werte[i] - m));
  for (let i = 0; i < werte.length; i++) ziel[i] /= s;
  return ziel;
}

// Ein Schritt Richtung höherer Belohnung: w += rate * vorteil * d log p(aktion) / d w
export function lerne(w, ein, verdeckt, p, aktion, vorteil, rate) {
  const nE = K_EIN, nV = K_VERDECKT, nA = K_AUS, aus0 = (nE + 1) * nV, g = rate * vorteil;
  const zurueck = new Float32Array(nV);
  for (let a = 0; a < nA; a++) {
    const d = (a === aktion ? 1 : 0) - p[a], b = aus0 + a * (nV + 1);
    for (let v = 0; v < nV; v++) zurueck[v] += d * w[b + 1 + v];
    w[b] += g * d;
    for (let v = 0; v < nV; v++) w[b + 1 + v] += g * d * verdeckt[v];
  }
  for (let v = 0; v < nV; v++) {
    const d = zurueck[v] * (1 - verdeckt[v] * verdeckt[v]), b = v * (nE + 1);
    w[b] += g * d;
    for (let e = 0; e < nE; e++) w[b + 1 + e] += g * d * ein[e];
  }
  for (let i = 0; i < w.length; i++) if (w[i] > 5) w[i] = 5; else if (w[i] < -5) w[i] = -5;
}

export function mutiere(w, z, rate, staerke) {
  for (let i = 0; i < w.length; i++) if (z.chance(rate)) w[i] += z.normal() * staerke;
  return w;
}

// Ein Schritt am Instinkt-Netz: d = Fehler je Ausgabe (Ziel minus Ist)
const zur = new Float32Array(VERDECKT);
export function lerneInstinkt(w, ein, verd, d, rate) {
  const b0 = (EIN + 1) * VERDECKT; zur.fill(0);
  for (let a = 0; a < AUS; a++) {
    const x = d[a]; if (x === 0) continue; const b = b0 + a * (VERDECKT + 1), g = rate * x;
    for (let v = 0; v < VERDECKT; v++) { zur[v] += x * w[b + 1 + v]; w[b + 1 + v] = Math.max(-5, Math.min(5, w[b + 1 + v] + g * verd[v])); }
    w[b] = Math.max(-5, Math.min(5, w[b] + g));
  }
  for (let v = 0; v < VERDECKT; v++) {
    const g = rate * Math.max(-1, Math.min(1, zur[v])) * (1 - verd[v] * verd[v]); if (Math.abs(g) < 1e-7) continue; const b = v * (EIN + 1);
    w[b] += g; for (let e = 0; e < EIN; e++) { const q = w[b + 1 + e] + g * ein[e]; w[b + 1 + e] = q > 5 ? 5 : q < -5 ? -5 : q; }
  }
}
// Ganze Nervenzellen erben: Eingänge und Ausgänge einer Zelle bleiben zusammen
export function kreuzeZellen(a, b, z) {
  const w = Float32Array.from(a), b0 = (EIN + 1) * VERDECKT;
  for (let v = 0; v < VERDECKT; v++) if (z.chance(0.5)) { for (let i = v * (EIN + 1); i < (v + 1) * (EIN + 1); i++) w[i] = b[i]; for (let o = 0; o < AUS; o++) w[b0 + o * (VERDECKT + 1) + 1 + v] = b[b0 + o * (VERDECKT + 1) + 1 + v]; }
  for (let o = 0; o < AUS; o++) if (z.chance(0.5)) w[b0 + o * (VERDECKT + 1)] = b[b0 + o * (VERDECKT + 1)];
  return w;
}

// Alter Spielstand: 16-8-5 (181 Gewichte) wird verhaltensgleich in 24-16-8 eingebettet. Die Plätze der alten Eingänge und Ausgänge sind geblieben.
export function bette(alt) {
  if (alt.length === INSTINKT) return Float32Array.from(alt);
  const w = new Float32Array(INSTINKT);
  for (let v = 0; v < 8; v++) for (let i = 0; i < 17; i++) w[v * (EIN + 1) + i] = alt[v * 17 + i];
  for (let a = 0; a < 5; a++) for (let v = 0; v < 9; v++) w[(EIN + 1) * VERDECKT + a * (VERDECKT + 1) + v] = alt[136 + a * 9 + v];
  for (let v = 8; v < VERDECKT; v++) for (let i = 0; i <= EIN; i++) w[v * (EIN + 1) + i] = Math.sin(v * 37.1 + i * 12.9) * 0.3;   // schlafende Zellen: Ausgang 0, Evolution und Lernen wecken sie
  return w;
}

// Eigene Näherung aus Grundrechenarten: schneller und auf jedem Gerät gleich
export function th(x) { if (x > 4.97) return 1; if (x < -4.97) return -1; const q = x * x; return x * (135135 + q * (17325 + q * (378 + q))) / (135135 + q * (62370 + q * (3150 + q * 28))); }
