// Stammbaum des Lebens: eine Zeile je Art, die Zeit läuft nach rechts. Liest nur, ändert nichts an der Welt.
import { mehrzahl, dativ } from '../sim/arten.js';
import { G } from '../sim/gene.js';
import { ARTEN } from '../sim/saurier.js';

// Zeilen zum Antippen: auf dem Handy höher
const KOPF = 26, hoehe = (b) => (b < 560 || globalThis.matchMedia?.('(pointer: coarse)').matches ? 36 : 25), EINS = new Intl.NumberFormat('de-DE');
// Feste Baupläne haben je Gruppe eine eigene Farbe
const GRUPPE = { saurier: ['#f08a5d', 'Dinosaurier'], echse: ['#b7c65a', 'Echsen'], meer: ['#5fc3d6', 'Meerestiere'], vogel: ['#b9a4f0', 'Vögel'] }, gruppe = (a) => GRUPPE[a.gruppe || ARTEN[a.saurier]?.gruppe] || GRUPPE.saurier;
const FORM = ['Einzeller', 'Vielzeller', 'Fische', 'Amphibien', 'Säugetiere', 'Aufrechte'], AUS = ['Einzellern', 'Vielzellern', 'Fischen', 'Amphibien', 'Säugetieren', 'Aufrechten'];
const AHNFORM = { vielzeller: 1, fisch: 2, amphibie: 3, saeuger: 4 };
// Woher kommt die Art? Genannt wird die Mutterart, wie sie damals hieß und aussah. Alte Spielstände kennen den Namen nicht, die Gestalt folgt dort aus dem Bauplan.
export function herkunft(sim, a) {
  const m = sim.arten.find((o) => o.id === a.mutter), f = a.mutterForm ?? (a.saurier ? AHNFORM[ARTEN[a.saurier]?.ahnen[0]] : a.anfang ?? a.form);
  if (!a.mutter) return a.saurier ? ', von dir selbst erschaffen' : ', von Anfang an dabei'; if (m?.saurier) return `, hervorgegangen aus ${m.name}`; if (!m && !a.mutterName) return ', die Mutterart ist vergessen';
  const aus = AUS[Math.min(f ?? 4, 5)]; if (!a.mutterName) return `, hervorgegangen aus ${aus}, den Vorfahren der ${mehrzahl(m.name)}`;
  return `, hervorgegangen aus ${dativ(a.mutterName)} (${FORM[Math.min(f ?? 4, 5)]})${m && m.name !== a.mutterName ? `, den Vorfahren der ${m.bis ? 'späteren' : 'heutigen'} ${mehrzahl(m.name)}` : ''}`;
}
// Gestalt am Anfang und was daraus wurde
export function gestalt(sim, a) {
  if (a.saurier) return `${a.saurier === 'flug' ? 'Flugsaurier' : a.saurier === 'meer' ? 'Meeressaurier' : gruppe(a)[1]}${herkunft(sim, a)}.`;
  const ab = Math.min(a.anfang ?? a.form, 5), zu = Math.min(a.form, 5); return `${FORM[ab]}${herkunft(sim, a)}.${ab === zu ? '' : ` Daraus wurden mit der Zeit ${FORM[zu]}.`}`;
}

// Gezeigt wird, wer es zu etwas gebracht hat oder Nachfahren hinterließ
function ordne(sim, wahl) {
  const alle = new Map(sim.arten.map((a) => [a.id, { a, kinder: [] }])), wurzeln = [];
  for (const k of alle.values()) { const m = alle.get(k.a.mutter); if (m) m.kinder.push(k); else wurzeln.push(k); }
  const zeigen = (k) => { k.kinder = k.kinder.filter(zeigen); return k.a.hoch >= 12 || k.a.saurier || !k.a.bis && k.a.n >= 5 || k.kinder.length > 0 || sim.menschenArt.includes(k.a.id) || k.a.id === wahl; };
  const l = []; const gehe = (k) => { k.zeile = l.length; l.push(k); for (const n of k.kinder.sort((x, y) => y.a.von - x.a.von)) { n.eltern = k; gehe(n); } };
  wurzeln.filter(zeigen).forEach(gehe); return l;
}

export class Stammbaum {
  constructor(dialog, { hin }) {
    this.d = dialog; this.c = dialog.querySelector('canvas'); this.info = dialog.querySelector('.artinfo'); this.hin = hin; this.wahl = null; this.uhr = 0; this.l = []; this.hoch = 25;
    this.c.addEventListener('click', (e) => { const r = this.c.getBoundingClientRect(), k = this.l[Math.floor((e.clientY - r.top - KOPF) / this.hoch)]; if (k) { this.wahl = k.a.id; this.male(); } });
    this.c.addEventListener('keydown', (e) => { const s = e.key === 'ArrowDown' ? 1 : e.key === 'ArrowUp' ? -1 : 0; if (!s || !this.l.length) return; e.preventDefault(); const i = this.l.findIndex((k) => k.a.id === this.wahl); this.wahl = this.l[Math.max(0, Math.min(this.l.length - 1, i + s))].a.id; this.male(); this.sichtbar(); });
    new ResizeObserver(() => { if (this.d.open) this.male(); }).observe(this.d);
  }
  zeige(sim, art = null) { this.sim = sim; this.stand = this.knopf = null; this.wahl = art ?? this.wahl ?? null; if (!this.d.open) this.d.showModal(); this.male(); this.sichtbar(); }
  sichtbar() { const i = this.l.findIndex((k) => k.a.id === this.wahl); if (i >= 0) { const r = this.c.parentElement; r.scrollTop = KOPF + i * this.hoch - r.clientHeight / 2; } }
  bild(sim, dt) { if (!this.d.open || (this.uhr -= dt) > 0) return; this.uhr = 2; this.sim = sim; this.male(); }

  // Die Achse dehnt Zeiten, in denen viele Arten kamen und gingen
  achse(l, b) {
    const t1 = this.sim.takt, t0 = Math.min(t1 - 200, this.sim.dino?.von ?? t1, ...l.map((k) => k.a.von)), e = [t0, ...l.flatMap(({ a }) => (a.bis ? [a.von, a.bis] : [a.von])), t1].sort((x, y) => x - y);
    return (t) => { let lo = 0, hi = e.length - 1; while (lo < hi - 1) { const m = (lo + hi) >> 1; if (e[m] <= t) lo = m; else hi = m; } const q = (lo + (e[hi] > e[lo] ? Math.min(1, (t - e[lo]) / (e[hi] - e[lo])) : 0)) / (e.length - 1); return 10 + b * (0.3 * (t - t0) / (t1 - t0) + 0.7 * q); };
  }
  male() {
    const sim = this.sim, l = this.l = ordne(sim, this.wahl), c = this.c, B = c.parentElement.clientWidth, ZEILE = this.hoch = hoehe(B), H = KOPF + l.length * ZEILE + 8, px = Math.min(2, devicePixelRatio || 1);
    if (c.width !== Math.round(B * px) || c.height !== Math.round(H * px)) { c.width = Math.round(B * px); c.height = Math.round(H * px); c.style.height = `${H}px`; }
    const k = c.getContext('2d'); k.setTransform(px, 0, 0, px, 0, 0); k.clearRect(0, 0, B, H); if (!l.length) return;
    const platz = B < 560 ? 118 : 190, x = this.achse(l, B - 20 - platz), y = (z) => KOPF + (z + 0.5) * ZEILE, jetzt = x(sim.takt);
    k.textBaseline = 'middle'; k.font = "500 14px 'Alegreya Sans'";
    if (sim.dino) { const a = x(sim.dino.von), e = sim.dino.ende ? x(sim.dino.ende) : jetzt; k.fillStyle = 'rgba(240,138,93,.10)'; k.fillRect(a, 0, Math.max(2, e - a), H); k.fillStyle = '#f7ac8a'; k.textAlign = 'center'; k.fillText(B < 560 ? 'Saurier' : 'Zeit der Saurier', Math.max(60, (a + e) / 2), 12); if (sim.dino.ende) { k.strokeStyle = 'rgba(240,138,93,.8)'; k.lineWidth = 1.5; k.beginPath(); k.moveTo(e, KOPF - 4); k.lineTo(e, H); k.stroke(); } }
    k.textAlign = 'left'; k.fillStyle = '#b9bfb6'; k.fillText('heute', jetzt + 9, 12);
    k.strokeStyle = 'rgba(255,244,220,.28)'; k.lineWidth = 1; k.beginPath(); k.moveTo(jetzt + 0.5, KOPF - 4); k.lineTo(jetzt + 0.5, H); k.stroke();
    for (const q of l) {
      const a = q.a, yy = y(q.zeile), xa = x(a.von), xe = a.bis ? x(a.bis) : jetzt, mensch = sim.menschenArt.includes(a.id), an = a.id === this.wahl;
      if (an) { k.fillStyle = 'rgba(255,244,220,.12)'; k.fillRect(0, yy - ZEILE / 2, B, ZEILE); }
      const farbe = mensch ? '#eec987' : a.saurier ? gruppe(a)[0] : `hsl(${a.gene[G.FARBE] * 360} 55% 62%)`;
      k.globalAlpha = a.bis && !an ? 0.62 : 1; k.strokeStyle = k.fillStyle = farbe; k.lineCap = 'round';
      if (q.eltern) { k.lineWidth = 1.2; k.beginPath(); k.moveTo(xa, y(q.eltern.zeile)); k.lineTo(xa, yy); k.stroke(); }
      k.lineWidth = 1.5 + 6 * Math.sqrt(Math.min(1, a.hoch / 300)); k.beginPath(); k.moveTo(xa, yy); k.lineTo(Math.max(xa + 1, xe), yy); k.stroke();
      if (a.bis) { k.lineWidth = 1.8; k.beginPath(); k.moveTo(xe - 4, yy - 5); k.lineTo(xe + 4, yy + 5); k.moveTo(xe - 4, yy + 5); k.lineTo(xe + 4, yy - 5); k.stroke(); }
      k.globalAlpha = 1; if (a.bis) { k.fillStyle = an ? '#31424a' : '#10232b'; k.fillRect(xe + 7, yy - 9, Math.min(k.measureText(a.name).width, B - xe - 12) + 6, 18); }      // Unterlage, damit Linien den Namen nicht durchstreichen
      k.globalAlpha = a.bis && !an ? 0.75 : 1; k.fillStyle = a.bis && !an ? '#b9bfb6' : '#f4ecdb'; k.fillText(a.name, xe + 10, yy, B - xe - 12); k.globalAlpha = 1;
    }
    c.setAttribute('aria-label', `Stammbaum mit ${sim.arten.length} Arten. Mit den Pfeiltasten wählst du eine aus.`); this.text();
  }
  text() {
    const sim = this.sim, a = sim.arten.find((o) => o.id === this.wahl), lebt = sim.arten.filter((o) => !o.bis).length, el = this.info, neu = (t, k, s) => { const e = document.createElement(t); if (k) e.className = k; e.textContent = s; return e; };
    if (!a) { const alt = sim.arten[0]?.von > 0 && !sim.arten[0].mutter ? ' Diese Welt ist älter als der Stammbaum. Er beginnt mit den Arten, die damals lebten.' : ''; const s = `${EINS.format(lebt)} ${lebt === 1 ? 'Art lebt' : 'Arten leben'}, ${EINS.format(sim.arten.length - lebt)} sind ausgestorben.${alt} Wähle eine aus, um sie kennenzulernen.`; if (s !== this.stand) { this.stand = s; this.knopf = null; el.replaceChildren(neu('p', '', s)); } return; }
    const g = a.gene, kinder = sim.arten.filter((o) => o.mutter === a.id).length, mensch = sim.menschenArt.includes(a.id), viele = mehrzahl(a.name);
    const jagt = a.saurier ? !!ARTEN[a.saurier]?.jagt : g[G.JAGD] > 0.35, kost = g[G.KOST] > 0.62 ? 'frisst am liebsten auf satten Wiesen' : g[G.KOST] < 0.38 ? 'kommt mit kargem Boden zurecht' : 'frisst, was gerade da ist';
    const satz = [gestalt(sim, a),
      a.bis ? `Ausgestorben. In der besten Zeit waren es ${EINS.format(a.hoch)}.` : `${EINS.format(a.n)} leben heute, höchstens waren es ${EINS.format(a.hoch)}.`,
      mensch ? 'Aus dieser Art wurden Menschen.' : `${jagt ? 'Jagt andere Arten' : g[G.JAGD] > 0.2 && !a.saurier ? 'Schnappt gelegentlich zu' : 'Lässt andere in Ruhe'}${a.saurier ? '' : ` und ${kost}`}.`,
      g[G.ZIER] > 0.35 && !a.saurier ? 'Trägt auffälligen Schmuck. Das kostet Kraft und gefällt den anderen.' : '', kinder ? `${kinder} ${kinder === 1 ? 'Art ist' : 'Arten sind'} daraus entstanden.` : ''].filter(Boolean).join(' ');
    // Nur bei Änderung neu bauen, sonst verliert der Knopf Fokus und Klick
    const stand = `${a.id}|${satz}`, knopf = `${a.id}|${a.name}|${!a.bis && a.n > 0}`; if (stand === this.stand && knopf === this.knopf) return;
    const gleich = knopf === this.knopf; this.stand = stand; this.knopf = knopf; if (gleich) { el.querySelector('p').textContent = satz; return; }
    const teile = [neu('h3', '', a.name), neu('p', '', satz)];
    if (!a.bis && a.n) { const b = neu('button', 'haupt', a.saurier ? `${a.name}: hinfliegen` : `Zu den ${/n$/.test(viele) ? viele : `${viele}n`} fliegen`); b.type = 'button'; b.onclick = () => { this.d.close(); this.hin(a); }; teile.push(b); }
    el.replaceChildren(...teile);
  }
}
