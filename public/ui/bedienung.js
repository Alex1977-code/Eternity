// Kleine Helfer der Bedienung: Tasten in Listen, Fokus nach dem Klick, freie Sicht auf eine Figur.

// Pfeiltasten, Pos1 und Ende wandern in Listen von Knopf zu Knopf, statt nebenbei die Karte zu verschieben
const LISTEN = '.reihen, .kacheln, #voelker > div, .filter, .tagleiste, .auswahl, .bez, .gebet, .reiter, .artwahl, #tempo, #steuer .gruppe';
export function schritt(knoepfe, i, taste, spalten = 1) { const n = knoepfe.length, z = { ArrowRight: i + 1, ArrowLeft: i - 1, ArrowDown: i + spalten, ArrowUp: i - spalten, Home: 0, End: n - 1 }[taste]; return z === undefined ? null : Math.max(0, Math.min(n - 1, z)); }
export function listenTasten(wurzel) {
  wurzel.addEventListener('keydown', (e) => {
    if (!/^(Arrow|Home$|End$)/.test(e.key) || e.ctrlKey || e.altKey || e.metaKey || !e.target.closest || e.target.tagName !== 'BUTTON') return; const l = e.target.closest(LISTEN); if (!l) return;
    const k = [...l.querySelectorAll('button')].filter((b) => b.offsetParent !== null), i = k.indexOf(e.target); if (i < 0) return; const oben = k[0].offsetTop, reihe = k.findIndex((b) => b.offsetTop !== oben), ziel = k[schritt(k, i, e.key, reihe > 0 ? reihe : k.length > 1 && reihe < 0 ? k.length : 1)];
    e.preventDefault(); e.stopPropagation(); ziel.focus(); ziel.scrollIntoView?.({ block: 'nearest', inline: 'nearest' });
  }, true);
}
// Waagerecht rollende Reihen: Am Ende angekommen, würde ein weiterer Wisch im Browser zur vorigen Seite zurückblättern, und das Spiel wäre weg
export function wischSchutz(reihe) {
  let x = 0, y = 0; reihe.addEventListener('touchstart', (e) => { x = e.touches[0].clientX; y = e.touches[0].clientY; }, { passive: false });
  reihe.addEventListener('touchmove', (e) => { const dx = e.touches[0].clientX - x, dy = e.touches[0].clientY - y; if (e.cancelable && Math.abs(dx) > Math.abs(dy) && (dx > 0 ? reihe.scrollLeft <= 0 : reihe.scrollLeft >= reihe.scrollWidth - reihe.clientWidth - 1)) e.preventDefault(); }, { passive: false });
}
// Schalter „Blitze und Wackeln dämpfen“. Ohne eigene Wahl gilt, was am Gerät eingestellt ist (wunsch: matchMedia „Weniger Bewegung“), danach bleibt die eigene Wahl
export function sanftSchalter(haken, sanft, wunsch, merke = globalThis.localStorage) {
  const KEY = 'eternity-sanft', stelle = () => { let w = null; try { w = merke.getItem(KEY); } catch { /* gesperrt */ } sanft.an = w ? w === 'an' : !!wunsch?.matches; haken.checked = sanft.an; };
  haken.onchange = () => { sanft.an = haken.checked; try { merke.setItem(KEY, haken.checked ? 'an' : 'aus'); } catch { /* gesperrt */ } }; wunsch?.addEventListener?.('change', stelle); stelle();
}
// Wer mit Maus oder Finger auf einen Knopf drückt, will danach mit der Leertaste die Zeit anhalten und nicht denselben Knopf noch einmal. detail ist nur bei echten Klicks größer als 0
export function knopfLos(wurzel) { wurzel.addEventListener('click', (e) => { const b = e.target.closest?.('button'); if (b && e.detail > 0 && b === wurzel.activeElement && !b.closest('dialog')) b.blur(); }, true); }

// Blickrichtung, aus der nichts im Weg steht und die Kamera in keiner Wand steckt.
// dinge: [x, z, Radius, Höhe, Gewicht] um die Person herum, d: Abstand der Kamera, n: Neigung, w0: am liebsten so wie jetzt, gelaende(x, z): Höhe über der Person
// Rückgabe: alle Richtungen als [Mängel, Winkel, Neigung], die beste zuerst
export function sichten(dinge, d, n, w0, gelaende = () => 0) {
  const weit = d * Math.cos(n), steil = Math.tan(n), l = [];
  for (let i = 0; i < 24; i++) {
    const w = w0 + (i % 2 ? -1 : 1) * Math.ceil(i / 2) * 0.262, cx = -Math.sin(w), cz = Math.cos(w); let s = i * 0.08;
    for (const [x, z, r, h, g] of dinge) {
      const t = x * cx + z * cz, q = Math.abs(x * cz - z * cx); if (Math.hypot(x, z) < r) continue;      // steht selbst darin oder direkt davor
      // Die Kamera steckt darin oder klebt an der Wand
      if (Math.hypot(x - cx * weit, z - cz * weit) < r + 1.2 && h + 0.5 > weit * steil) { s += 14; continue; }
      if (t < 0.4 || t > weit || q > r + 0.35) continue; const nah = Math.max(0, t - Math.sqrt(Math.max(0, r * r - q * q)));      // vordere Kante: Dort ist der Sehstrahl noch am tiefsten
      if (nah * steil + 0.6 < h) s += q > r ? g * 0.4 : g;
    }
    if (gelaende(cx * weit * 0.8, cz * weit * 0.8) > weit * 0.6 * steil) s += 4; l.push([s, w, n]);
  }
  return l.sort((a, b) => a[0] - b[0]);
}
export const freieSicht = (...a) => sichten(...a)[0][1];
